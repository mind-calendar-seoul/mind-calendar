// 이메일 계정(가입·인증·로그인)과 기기 간 연동. Supabase의 공개 REST API만 사용합니다.
const SESSION_KEY = 'mc_session';

const Cloud = {
  session: null, state: 'idle', last: 0, busy: false, again: false, timer: 0, refreshing: null, onState: null, onPulled: null,

  ready() { return /^https?:\/\//.test(MC_CONFIG.supabaseUrl) && !!MC_CONFIG.supabaseKey; },
  load() { try { this.session = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { this.session = null; } return this.session; },
  setSession(r) {
    this.session = { uid: r.user.id, email: r.user.email, access: r.access_token, refresh: r.refresh_token, exp: Date.now() + r.expires_in * 1000 };
    localStorage.setItem(SESSION_KEY, JSON.stringify(this.session));
  },
  setState(s) { this.state = s; this.onState?.(); },

  async req(path, { method = 'POST', body, token, headers = {} } = {}) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    let res, text;
    try {
      res = await fetch(MC_CONFIG.supabaseUrl.replace(/\/+$/, '') + path, {
        method, signal: ctl.signal, body: body === undefined ? undefined : JSON.stringify(body),
        headers: { apikey: MC_CONFIG.supabaseKey, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers },
      });
      text = await res.text();
    } catch { throw Object.assign(new Error('인터넷 연결을 확인해 주세요.'), { offline: true }); } finally { clearTimeout(t); }
    let j = null;
    try { j = text ? JSON.parse(text) : null; } catch { /* JSON이 아닌 응답 */ }
    if (!res.ok) throw Object.assign(new Error(koError(j, res.status)), { status: res.status, code: j?.error_code || j?.code });
    return j;
  },

  /* ----- 계정 ----- */
  async signUp(email, password) {
    const r = await this.req('/auth/v1/signup', { body: { email, password } });
    if (r?.access_token) { this.setSession(r); return 'in'; }          // 서버에서 이메일 인증을 꺼 둔 경우
    const user = r?.user || r;
    if (user?.identities && !user.identities.length) throw new Error('이미 가입된 이메일이에요. 로그인해 주세요.');
    return 'verify';
  },
  async signIn(email, password) { this.setSession(await this.req('/auth/v1/token?grant_type=password', { body: { email, password } })); },
  async verify(type, email, token) { this.setSession(await this.req('/auth/v1/verify', { body: { type, email, token } })); },
  resend(email) { return this.req('/auth/v1/resend', { body: { type: 'signup', email } }); },
  recover(email) { return this.req('/auth/v1/recover', { body: { email } }); },
  // token: 비밀번호 찾기 메일의 링크로 들어온 경우 그 링크의 일회용 토큰
  async setPassword(password, token) { return this.req('/auth/v1/user', { method: 'PUT', body: { password }, token: token || await this.token() }); },
  async signOut() {
    const s = this.session;
    this.session = null; clearTimeout(this.timer);
    localStorage.removeItem(SESSION_KEY);
    this.setState('idle');
    if (s) try { await this.req('/auth/v1/logout?scope=local', { token: s.access }); } catch { /* 오프라인이어도 이 기기에서는 로그아웃 */ }
  },
  async token() {
    const s = this.load();
    if (!s) throw Object.assign(new Error('로그인이 필요해요.'), { auth: true });
    if (s.exp - Date.now() > 60000) return s.access;
    this.refreshing ||= this.req('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.refresh } })
      .then(r => { if (this.session?.uid === s.uid) this.setSession(r); return r.access_token; })
      .catch(e => { if ([400, 401, 403].includes(e.status)) e.auth = true; throw e; })
      .finally(() => { this.refreshing = null; });
    return this.refreshing;
  },

  /* ----- 연동: 받기 → 보내기 ----- */
  schedule(ms = 1500) { if (!this.session) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), ms); },
  async sync() {
    if (!this.session || !this.ready() || Store.acct !== this.session.uid) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true; this.again = false;
    const id = this.session.uid, same = () => this.session?.uid === id && Store.acct === id;
    this.setState('syncing');
    try {
      await this.pull(same);
      await this.push(id, same);
      if (same()) { this.last = Date.now(); this.setState('ok'); }
    } catch (e) {
      if (same()) this.setState(e.offline ? 'offline' : e.auth || e.status === 401 ? 'auth' : 'error');
      if (!e.offline) console.error('연동 실패', e);
    } finally {
      this.busy = false;
      if (this.again) this.schedule(300);
    }
  },
  async pull(same) {
    const saved = await Store.meta('cursor');
    // 거의 동시에 저장된 내용을 놓치지 않도록 1분 겹쳐서 받습니다.
    let cursor = saved ? new Date(Date.parse(saved) - 60000).toISOString() : null, changed = 0;
    for (;;) {
      const q = cursor ? '&synced_at=gte.' + encodeURIComponent(cursor) : '';
      const rows = await this.req(`/rest/v1/items?select=id,kind,data,u,deleted,synced_at&order=synced_at.asc,id.asc&limit=500${q}`, { method: 'GET', token: await this.token() });
      if (!same()) return;
      changed += await Store.applyRemote(rows);
      const next = rows.at(-1)?.synced_at;
      if (next) await Store.setMeta('cursor', next);
      if (rows.length < 500 || next === cursor) break;
      cursor = next;
    }
    if (changed) this.onPulled?.();
  },
  async push(id, same) {
    const all = Store.dirty();
    for (let i = 0; i < all.length; i += 200) {
      const part = all.slice(i, i + 200);
      const body = part.map(x => ({ user_id: id, id: x.id, kind: x.kind, data: x.data, u: x.u, deleted: x.deleted }));
      const token = await this.token();
      if (!same()) return;
      await this.req('/rest/v1/items?on_conflict=user_id,id', { body, token, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
      if (!same()) return;
      await Store.markClean(part);
    }
  },
};

function koError(j, status) {
  const code = j?.error_code || j?.code || '', msg = j?.msg || j?.message || j?.error_description || '';
  const map = {
    invalid_credentials: '이메일 또는 비밀번호가 맞지 않아요.',
    email_not_confirmed: '아직 이메일 인증이 끝나지 않았어요. 메일함을 확인해 주세요.',
    user_already_exists: '이미 가입된 이메일이에요. 로그인해 주세요.',
    email_exists: '이미 가입된 이메일이에요. 로그인해 주세요.',
    weak_password: '비밀번호가 너무 쉬워요. 더 길고 복잡하게 만들어 주세요.',
    same_password: '지금 쓰는 비밀번호와 다른 비밀번호를 넣어 주세요.',
    otp_expired: '인증 번호가 맞지 않거나 시간이 지났어요.',
    over_email_send_rate_limit: '메일을 너무 자주 보냈어요. 잠시 뒤에 다시 시도해 주세요.',
    email_address_not_authorized: '아직 이 주소로는 인증 메일을 보낼 수 없어요. 서버의 메일 발송(SMTP) 설정이 필요해요.',
    email_address_invalid: '이메일 주소를 다시 확인해 주세요.',
    signup_disabled: '지금은 새로 가입할 수 없어요.',
  };
  if (map[code]) return map[code];
  if (status === 429) return '요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.';
  return `요청을 처리하지 못했어요. (${status}${msg ? ' · ' + msg : ''})`;
}
