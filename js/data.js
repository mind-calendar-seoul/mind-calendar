// 날짜 도구, 기본 감정/목표, 기기 저장소(IndexedDB), 통계 계산

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + '_' + [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---------- 날짜 (모두 'YYYY-MM-DD' 문자열, 기기 현지 시간) ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
// 기록 시간은 분까지 남깁니다('17:05'). 정각은 '오후 5시', 나머지는 '오후 5:05'로 보입니다.
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const timeText = t => { const h = +t.slice(0, 2), m = t.slice(3); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}${m === '00' ? '시' : ':' + m}`; };
// 잠들기 전에 자정을 넘겨 그날에 적은 기록은 '다음 날 오전 1시'로 보고 그날의 맨 뒤에 놓습니다.
// nx = 다음 날 새벽인지(쓰는 사람이 고름). 고르지 않은 예전 기록은 그날이 지난 뒤에 적었으면 다음 날 새벽으로 봅니다.
const NIGHT = '06:00';
const isNext = e => e.time < NIGHT && (e.nx ?? ymd(new Date(e.c)) > e.date);
const clockOf = e => (isNext(e) ? '1' : '0') + e.time;   // 하루 안의 순서. '0' + 그날, '1' + 다음 날 새벽
const clockName = k => (k[0] === '1' ? '다음 날 ' : '') + timeText(k.slice(1));
const entryTime = e => clockName(clockOf(e));
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
const addMonths = (s, n) => {
  const d = toDate(s), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return ymd(d);
};
const dow = s => toDate(s).getDay();
const weekStart = s => addDays(s, -dow(s));
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(toDate(s)) === s;

/* ---------- 기본 감정과 목표 ---------- */
const ZONES = {
  red: { name: '불편 · 흥분', bg: '#FEF5F3', ink: '#A8413A', mark: '#DB8473' },
  yellow: { name: '긍정적 · 활발', bg: '#FFFAEE', ink: '#80600F', mark: '#F7C07D' },
  blue: { name: '부정적 · 침체', bg: '#F3F6FD', ink: '#3E5F99', mark: '#98BDDD' },
  green: { name: '평안 · 온화', bg: '#F3F9F1', ink: '#3A7040', mark: '#BBC890' },
  gray: { name: '무감정', bg: '#F5F5F7', ink: '#5C5C66', mark: '#B9BAC3' },
};
const ZONE_KEYS = Object.keys(ZONES);
// 사용자가 준 파스텔 색상표에서 뽑은 색. 같은 영역 안에서 잘 구분되는 9개입니다. (첫 번째 표에서 노랑 열을 뺀 색만 사용)
const PALETTE = {
  red: ['#DB8473', '#D89B98', '#B78EB6', '#CBA6C8', '#EEA79B', '#DCBDD7', '#E6CDE0', '#F5BFB5', '#F9D2CB'],
  yellow: ['#E6996B', '#EBAE63', '#F4AD83', '#F7C07D', '#F8C09F', '#FCCF98', '#FCD0B7', '#FDDFBC', '#EDECCF'],
  blue: ['#A99DC5', '#8FAECD', '#B3A9CF', '#98BDDD', '#C6BDDC', '#B4D0E8', '#D6CEE6', '#C9DCED', '#DBE5F0'],
  green: ['#87BCC0', '#91C2AD', '#BBC890', '#A4CED0', '#BADBCA', '#D0D9AA', '#C9E2DF', '#DEE3BB', '#DFEBDD'],
  gray: ['#CACBD2', '#B3B5BF', '#E1DED7'],
};
// 예전 기본 색으로 저장된 감정은 새 기본 색으로 바꿔 보여 줍니다. (직접 고른 색은 그대로)
const OLD_PALETTE = {
  red: ['#E99595', '#EEA19C', '#F0A99F', '#EDA0A0', '#F1AC9B', '#F4B6A6', '#EFA5AC', '#F3B1AB', '#F7C2AB'],
  yellow: ['#F8EDA6', '#F9E69B', '#FAE09A', '#F6E4A2', '#F9DF93', '#F8D79B', '#F7DC98', '#F9D793', '#F8CF97'],
  blue: ['#A9B9E9', '#AFC7F0', '#B6D8F6', '#AFB3E6', '#A8BBEA', '#ACC9F2', '#B3ADDD', '#AAB6E6', '#AFC3EE'],
  green: ['#D3E6A7', '#C4E1A8', '#B5DFAE', '#CBE4A7', '#BFE1A7', '#AFDCB5', '#C5E0A4', '#B4DCAA', '#AADAB3'],
  gray: ['#D2D2D8', '#C4C6CE', '#DEDCD6'],
};
const OLD_PALETTE_2 = {
  red: ['#E56969', '#DF7333', '#E0678E', '#F59693', '#F09D72', '#F194AE', '#FCC4C1', '#F9C8B0', '#FAC3D1'],
  yellow: ['#F7AC55', '#F3C63F', '#E3D84A', '#FFC582', '#FAD766', '#EBE678', '#FFDDB0', '#FFEBA6', '#F6F4B4'],
  blue: ['#379ECC', '#6B91D9', '#9783D1', '#73BBE1', '#92B2EB', '#B5A6E5', '#B1DBF3', '#C1D5F9', '#D6CEF5'],
  green: ['#91AB47', '#60B46F', '#0FB89A', '#B2C97B', '#8ED197', '#6CD4BA', '#D6E6B6', '#C2EBC6', '#B1EDDB'],
  gray: ['#C9CAD1', '#AEB0BA', '#E0DDD6'],
};
const OLD_PALETTE_3 = {
  red: ['#C6807E', '#E38D7E', '#CF989D', '#EEA174', '#E0A9A6', '#F4B6AB', '#E9C6C9', '#FAC8AA', '#FADBD6'],
  yellow: ['#EB9C59', '#E4B155', '#D5BF73', '#F5B172', '#E7CE7A', '#F9C78A', '#FBD4AD', '#F2DB95', '#FCEDCE'],
  blue: ['#9987B0', '#8CA0B8', '#A896BE', '#A2ACC7', '#98BDDD', '#BDB3D6', '#B6CAD5', '#D6CEE6', '#DBE5F0'],
  green: ['#8CA48C', '#A6B388', '#87BCC0', '#9FCCB8', '#BBC890', '#B2D6D7', '#D0D9AA', '#D0E4E2', '#EDECCF'],
  gray: ['#CACBD2', '#B3B5BF', '#E1DED7'],
};
const NEW_COLOR = {};
const NOW_COLORS = new Set(Object.values(PALETTE).flat());   // 지금도 쓰는 색은 바꾸지 않습니다.
for (const old of [OLD_PALETTE, OLD_PALETTE_2, OLD_PALETTE_3]) for (const z of ZONE_KEYS) old[z].forEach((c, i) => { if (!NOW_COLORS.has(c)) NEW_COLOR[c] = PALETTE[z][i]; });
// 저장된 기본 감정의 예전 색과 이름을 새것으로 바꿔 보여 줍니다. 직접 고친 색과 이름은 그대로 둡니다.
function freshen(i) {
  if (i.kind !== 'emotion') return i;
  const [, z, n] = i.id.match(/^emo_([a-z]+)(\d)$/) || [], { color, name } = i.data;
  return { ...i, data: { ...i.data, color: NEW_COLOR[color] || color, name: name && name === OLD_NAMES[z]?.[n - 1] ? NAMES[z][n - 1] : name } };
}
const NAMES = {
  red: ['분노', '스트레스', '신경질', '두려움', '화남', '미움', '걱정', '짜증', '불안'],
  yellow: ['들뜸', '신남', '벅참', '용기', '기쁨', '감격', '자부심', '재미', '행복'],
  blue: ['서운함', '부러움', '지루함', '외로움', '슬픔', '지침', '절망', '우울', '무기력'],
  green: ['미안함', '만족', '사랑', '차분함', '편안함', '감사', '흐뭇함', '평화', '안도'],
  gray: ['무덤덤'],
};
const OLD_NAMES = {
  red: ['분노하다', '스트레스 받다', '신경질을 내다', '겁나다', '화나다', '밉다', '걱정하다', '짜증 나다', '불안하다'],
  yellow: ['들뜨다', '신나다', '벅차오르다', '용감하다', '기쁘다', '감격스럽다', '자랑스럽다', '재미있다', '행복하다'],
  blue: ['서운하다', '부럽다', '지루하다', '외롭다', '슬프다', '지치다', '절망하다', '우울하다', '기운 빠지다'],
  green: ['미안하다', '만족하다', '사랑하다', '차분하다', '편안하다', '감사하다', '흐뭇하다', '평화롭다', '안도하다'],
  gray: ['무덤덤하다'],
};
const DEFAULT_GOALS = [['기상', 'sun'], ['취침', 'moon'], ['공부', 'book'], ['운동', 'run'], ['휴식', 'sofa'], ['문화', 'film']];

function defaultItems() {
  const out = [];
  for (const z of ZONE_KEYS) NAMES[z].forEach((name, i) => out.push({
    id: `emo_${z}${i + 1}`, kind: 'emotion', u: 0, deleted: false, dirty: false,
    data: { name, zone: z, color: PALETTE[z][i], face: (z === 'gray' ? 'n' : z[0]) + (i + 1), o: i },
  }));
  DEFAULT_GOALS.forEach(([name, icon], i) => out.push({
    id: `goal_${i + 1}`, kind: 'goal', u: 0, deleted: false, dirty: false, data: { name, icon, o: i },
  }));
  return out;
}

/* 외부(백업 파일, 서버)에서 온 자료의 모양 검사. 잘못된 항목은 null */
function cleanItem(r) {
  if (!r || typeof r.id !== 'string' || !/^[\w-]{1,120}$/.test(r.id)) return null;
  const d = r.data && typeof r.data === 'object' ? r.data : {};
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const num = v => Number.isFinite(v) ? v : 0;
  const deleted = !!r.deleted;
  let data;
  if (r.kind === 'entry') {
    if (!deleted && !validDate(d.date)) return null;
    data = deleted ? {} : {
      date: d.date, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(d.time) ? d.time : '00:00', text: str(d.text, 5000),
      emos: Array.isArray(d.emos) ? [...new Set(d.emos.filter(x => typeof x === 'string'))].slice(0, 50) : [],
      acts: Array.isArray(d.acts) ? [...new Set(d.acts.filter(x => typeof x === 'string' && /^\w{1,20}$/.test(x)))].slice(0, 30) : [], c: num(d.c), ...(typeof d.nx === 'boolean' && d.time < NIGHT ? { nx: d.nx } : {}),   // nx는 다음 날 새벽. acts는 행동 아이콘(ACTS)
    };
  } else if (r.kind === 'plan') {
    // rep가 있으면 반복 목표(rules.js), 없으면 한 주의 목표. n은 요일 없이 '주 몇 번'
    const rep = cleanRep(d.rep), base = { goal: str(d.goal, 120), note: str(d.note, 200), c: num(d.c) };
    const ev = cleanEvent(d.ev), pd = cleanPeriod(d.pd), pset = cleanPeriodSet(d.pset);   // extras.js
    if (!deleted && !rep && !ev && !pd && !pset && !validDate(d.week)) return null;
    data = deleted ? {} : ev ? { ev, c: num(d.c) } : pd ? { pd, c: num(d.c) } : pset ? { pset, c: num(d.c) } : rep ? { ...base, from: validDate(d.from) ? d.from : rep.start, to: validDate(d.to) ? d.to : '', rep } : {
      week: d.week, ...base, n: cleanN(d.n), days: cleanN(d.n) ? [] : pickNums(d.days, 0, 6),
    };
  } else if (r.kind === 'check') {
    data = cleanTime(d.t) ? { done: false, t: d.t } : { done: !!d.done };   // t는 기상·취침 시각
  } else if (r.kind === 'emotion') {
    data = { name: str(d.name, 20) || '이름 없음', zone: Object.hasOwn(ZONES, d.zone) ? d.zone : 'gray', color: safeColor(d.color), face: str(d.face, 60), o: num(d.o) };
  } else if (r.kind === 'goal') {
    data = { name: str(d.name, 20) || '이름 없음', icon: str(d.icon, 8), o: num(d.o) };
  } else return null;
  return freshen({ id: r.id, kind: r.kind, u: num(r.u), deleted, data });
}

/* ---------- 저장소: 메모리 + IndexedDB. 계정마다 저장 공간이 따로 있습니다 ---------- */
const Store = {
  acct: null, db: null, items: new Map(), cache: {},
  onChange: null, onError: null,

  async open(acct) {
    if (this.db) this.db.close();
    this.acct = null;
    this.db = await openDb('mindcal_' + acct);
    this.acct = acct;
    await this.reload();
    // 예전 버전이 모르는 내용을 빼고 저장했을 수 있어, 형식이 바뀌면 서버에서 처음부터 한 번 다시 받습니다.
    if (await this.meta('fmt') !== 6) { await this.setMeta('cursor', null); await this.setMeta('fmt', 6); }
  },
  async reload() {
    const db = this.db;
    const rows = await idb(db.transaction('items').objectStore('items').getAll());
    if (db !== this.db) return;
    this.items = new Map([...defaultItems(), ...rows.map(freshen)].map(i => [i.id, i]));
    this.cache = {};
  },
  async writeAll(items) {
    const tx = this.db.transaction('items', 'readwrite');
    items.forEach(i => tx.objectStore('items').put(i));
    try {
      await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); });
    } catch (e) { this.onError?.(e); throw e; }
  },
  // 사용자가 바꾼 내용 저장. changes: [{id, kind, data, deleted?}]
  async save(changes) {
    const items = changes.map(c => ({
      id: c.id, kind: c.kind, data: c.data, deleted: !!c.deleted, dirty: true,
      u: Math.max(Date.now(), (this.items.get(c.id)?.u || 0) + 1),
    }));
    items.forEach(i => this.items.set(i.id, i));
    this.cache = {};
    const done = this.writeAll(items);
    this.onChange?.();
    await done;
  },
  put(kind, id, data) { return this.save([{ id, kind, data }]); },
  remove(id) {
    const i = this.items.get(id);
    if (!i) return;
    // 감정/목표는 지워도 지난 기록에 이름과 그림이 남도록 내용을 보관합니다.
    const keep = i.kind === 'emotion' || i.kind === 'goal';
    return this.save([{ id, kind: i.kind, data: keep ? i.data : {}, deleted: true }]);
  },
  // 서버에서 받은 내용: 더 최근에 고친 쪽이 이깁니다.
  async applyRemote(rows) {
    const win = rows.map(cleanItem).filter(r => {
      if (!r) return false;
      const cur = this.items.get(r.id), u = cur?.u || 0;
      return r.u > u || (u > 0 && r.u === u && !cur.dirty && !r.deleted && JSON.stringify(r.data) !== JSON.stringify(cur.data));
    }).map(r => ({ ...r, dirty: false }));
    if (!win.length) return 0;
    win.forEach(i => this.items.set(i.id, i));
    this.cache = {};
    await this.writeAll(win);
    return win.length;
  },
  async markClean(sent) {
    const ok = sent.map(s => this.items.get(s.id)).filter((i, n) => i && i.u === sent[n].u).map(i => ({ ...i, dirty: false }));
    ok.forEach(i => this.items.set(i.id, i));
    if (ok.length) await this.writeAll(ok);
  },
  dirty() { return [...this.items.values()].filter(i => i.dirty); },
  meta(k) { return idb(this.db.transaction('meta').objectStore('meta').get(k)); },
  setMeta(k, v) { return idb(this.db.transaction('meta', 'readwrite').objectStore('meta').put(v, k)); },

  memo(key, fn) { return key in this.cache ? this.cache[key] : (this.cache[key] = fn()); },
  live(kind) {
    return this.memo('live_' + kind, () => [...this.items.values()].filter(i => i.kind === kind && !i.deleted).map(i => ({ id: i.id, ...i.data })));
  },
};
const idb = req => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
const openDb = name => {
  const r = indexedDB.open(name, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('items', { keyPath: 'id' }); r.result.createObjectStore('meta'); };
  return idb(r);
};

/* ---------- 조회 ---------- */
const byOrder = (a, b) => a.o - b.o || (a.id < b.id ? -1 : 1);
const emotions = zone => Store.live('emotion').filter(e => !zone || e.zone === zone).sort(byOrder);
const goals = () => [...Store.live('goal')].sort(byOrder);
const emo = id => { const i = Store.items.get(id); return i && i.kind === 'emotion' ? { id, deleted: i.deleted, ...i.data } : null; };
const goal = id => { const i = Store.items.get(id); return i && i.kind === 'goal' ? { id, ...i.data } : { id, name: '알 수 없는 목표', icon: '' }; };

function groupBy(kind, key) {
  return Store.memo('by_' + kind, () => {
    const m = new Map();
    for (const x of Store.live(kind)) (m.get(x[key]) || m.set(x[key], []).get(x[key])).push(x);
    m.forEach(l => l.sort((a, b) => a.c - b.c || (a.id < b.id ? -1 : 1)));
    return m;
  });
}
// 하루의 기록은 기록 시간 순서로, 같은 시각이면 먼저 적은 것부터 보여 줍니다.
const byTime = (a, b) => clockOf(a) < clockOf(b) ? -1 : clockOf(a) > clockOf(b) ? 1 : a.c - b.c || (a.id < b.id ? -1 : 1);
const entriesOf = date => Store.memo('entries_' + date, () => [...(groupBy('entry', 'date').get(date) || [])].sort(byTime));
// 한 주의 목표(그 주에만 정한 것 + 반복 목표)를 목표 리스트의 순서대로 보여 줍니다.
const plansOf = date => { const w = weekStart(date); return Store.memo('plans_' + w, () => [...(groupBy('plan', 'week').get(w) || []), ...rulesInWeek(w)].sort((a, b) => (goal(a.goal).o || 0) - (goal(b.goal).o || 0))); };
const checkId = (planId, date) => `ck_${planId}_${date}`;
const isDone = (planId, date) => !!Store.items.get(checkId(planId, date))?.data.done;
const timesDone = p => [0, 1, 2, 3, 4, 5, 6].filter(i => isDone(p.id, addDays(p.week, i))).length;
// 그날 할 일. '주 몇 번' 목표(n)는 그 주의 모든 날에 나옵니다.
const todosOf = date => plansOf(date).filter(p => p.n || p.days.includes(dow(date))).map(p => ({ ...p, done: isDone(p.id, date) }));
// 달력에 보일 목표: '주 몇 번' 목표는 실제로 한 날에만. 모두 달성하면 그날 왕관
const marksOf = date => todosOf(date).filter(t => !t.n || t.done);
const dayWon = date => { const l = marksOf(date); return l.length > 0 && l.every(t => t.done); };

// 하루의 대표 감정: 가장 많이 고른 감정, 같으면 그중 시간상 가장 마지막 감정
const mainEmotion = date => emotionStats(entriesOf(date))[0]?.emo || null;
// 달력 칸에 보일 감정(최대 3개). 가장 많이 느낀 감정 + 마지막 감정이고, 가장 많은 횟수가 여럿이면 그 감정들도 넣습니다.
// 시간 순서대로 놓아 오른쪽 끝이 늘 마지막 감정입니다. 칸이 좁으면(max 2) 셋 중 처음과 마지막 감정만. base는 칸의 바탕색이 되는 감정
function dayFaces(date, max = 3) {
  const st = emotionStats(entriesOf(date));
  if (!st.length) return null;
  const end = st.reduce((a, b) => b.last > a.last ? b : a);
  let pick = [...new Set([st[0], end, ...st.filter(s => s.n === st[0].n)])].slice(0, 3).sort((a, b) => a.last - b.last);
  if (pick.length > max) pick = [pick.filter(s => s !== end).reduce((a, b) => b.first < a.first ? b : a), end];
  return { base: (pick.includes(st[0]) ? st[0] : pick[0]).emo, emos: pick.map(s => s.emo) };
}
function otherYears(date) {
  const md = date.slice(4), years = new Set();
  for (const d of groupBy('entry', 'date').keys()) if (d.slice(4) === md && d !== date) years.add(d);
  return [...years].sort().reverse();
}

/* ---------- 통계 ---------- */
function rangeOf(kind, date) {
  if (kind === 'week') { const s = weekStart(date); return [s, addDays(s, 6)]; }
  if (kind === 'year') return [date.slice(0, 4) + '-01-01', date.slice(0, 4) + '-12-31'];
  const s = date.slice(0, 8) + '01';
  return [s, addDays(addMonths(s, 1), -1)];
}
const entriesIn = (from, to) => [...groupBy('entry', 'date')].filter(([d]) => d >= from && d <= to).sort((a, b) => a[0] < b[0] ? -1 : 1).flatMap(x => entriesOf(x[0]));

// 많이 고른 순서. 횟수가 같으면 마지막에 느낀 감정이 앞에 옵니다(달력, 요약, 통계가 모두 이 순서를 씁니다).
// 순서 = 날짜, 기록 시간(다음 날 새벽은 맨 뒤), 같은 시각이면 먼저 적은 기록부터, 한 기록 안에서는 고른 순서. 기록을 고쳐도 이 순서로 다시 셉니다.
function emotionStats(list) {
  const m = new Map();
  let i = 0;
  for (const e of [...list].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : byTime(a, b))) for (const id of e.emos) if (emo(id)) { const s = m.get(id); i++; m.set(id, { n: (s?.n || 0) + 1, first: s?.first || i, last: i }); }
  return [...m].map(([id, x]) => ({ emo: emo(id), ...x })).sort((a, b) => b.n - a.n || b.last - a.last);
}
const zoneCounts = list => { const z = {}; emotionStats(list).forEach(s => z[s.emo.zone] = (z[s.emo.zone] || 0) + s.n); return z; };

// 목표 달성: 그 기간에 정한 목표를 아직 오지 않은 날까지 모두 셉니다(이틀 정했으면 목표 2회). done = 달성한 횟수, ok = 목표 횟수를 넘지 않게 센 것
// '주 몇 번' 목표는 그 주가 시작한 날이 든 기간에 한 주치를 셉니다. 하루만 볼 때는 한 날에만 셉니다.
function goalStats(from, to) {
  const m = new Map();
  const add = (p, total, done) => {
    const s = m.get(p.goal) || m.set(p.goal, { goal: goal(p.goal), total: 0, done: 0, ok: 0 }).get(p.goal);
    s.total += total; s.done += done; s.ok += Math.min(done, total);
  };
  for (let w = weekStart(from); w <= to; w = addDays(w, 7)) for (const p of plansOf(w)) {
    if (p.n) { if (from === to) { if (isDone(p.id, from)) add(p, 1, 1); } else if (w >= from) add(p, p.n, timesDone(p)); continue; }
    for (const i of p.days) { const d = addDays(w, i); if (d >= from && d <= to) add(p, 1, isDone(p.id, d) ? 1 : 0); }
  }
  return [...m.values()].sort((a, b) => byOrder({ o: 0, ...a.goal }, { o: 0, ...b.goal }));
}
/* ---------- 키워드: 조사를 떼고 자주 나온 낱말을 셉니다 (간이 방식) ---------- */
const STOP = new Set(('그리고 그래서 그런데 하지만 근데 그냥 너무 정말 진짜 아주 매우 조금 많이 다시 계속 오늘 어제 내일 지금 이제 나는 내가 나를 나의 나도 우리 저는 제가 ' +
  '이런 그런 저런 이거 그거 이것 그것 했다 하고 해서 하는 하다 했는데 했지만 한다 있다 있는 있어서 있었다 없다 없는 없어서 되다 됐다 되어 된다 같다 같은 같이 때문에 위해 대해 통해 ' +
  '때 것 수 좀 더 또 잘 안 못 다 왜 및 등 그 이 저 나 내 후 전 중').split(' '));
const JOSA = ['에서는', '에서도', '으로는', '이라는', '에게서', '한테서', '에서', '으로', '에게', '한테', '이랑', '하고', '까지', '부터', '보다', '처럼', '마다', '에는', '에도'];
const JOSA1_BATCHIM = '은을과', JOSA1_OPEN = '는를가와랑로', JOSA1_ANY = '에의도만';
const hasBatchim = ch => { const c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 && c % 28 !== 0; };
function stem(w) {
  for (const j of JOSA) if (w.endsWith(j) && w.length - j.length >= 2) return w.slice(0, -j.length);
  if (w.length >= 3 && /[가-힣]$/.test(w)) {
    const last = w.at(-1), rest = w.slice(0, -1), b = hasBatchim(rest.at(-1));
    if (JOSA1_ANY.includes(last) || (b ? JOSA1_BATCHIM : JOSA1_OPEN).includes(last)) return rest;
  }
  return w;
}
function entryWords(text) {
  return new Set((text.toLowerCase().match(/[가-힣a-z0-9]+/g) || []).filter(w => !STOP.has(w)).map(stem).filter(w => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w)));
}
function keywords(list, max = 12) {
  const m = new Map();
  list.forEach(e => entryWords(e.text).forEach(w => m.set(w, (m.get(w) || 0) + 1)));
  // "이"는 "고양이"처럼 낱말의 일부일 수 있어, 뗀 형태가 따로 쓰였을 때만 합칩니다.
  for (const [w, n] of [...m]) if (w.length >= 3 && w.endsWith('이') && m.has(w.slice(0, -1))) { m.set(w.slice(0, -1), m.get(w.slice(0, -1)) + n); m.delete(w); }
  return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, max);
}
const hasKeyword = (e, w) => { const s = entryWords(e.text); return s.has(w) || s.has(w + '이'); };

/* ---------- 백업 ---------- */
function makeBackup() {
  const items = [...Store.items.values()].filter(i => i.u > 0).map(({ id, kind, data, u, deleted }) => ({ id, kind, data, u, deleted }));
  return { app: 'mind-calendar', version: 6, exportedAt: new Date().toISOString(), items };
}
function readBackup(text) {
  let j;
  try { j = JSON.parse(text); } catch { throw new Error('백업 파일을 읽을 수 없어요. 파일이 손상되었거나 다른 형식이에요.'); }
  if (j?.app !== 'mind-calendar' || !Array.isArray(j.items)) throw new Error('마음 캘린더 백업 파일이 아니에요.');
  if (j.version > 6) throw new Error('더 새로운 버전의 앱에서 만든 백업이에요. 앱을 업데이트해 주세요.');
  const items = j.items.map(cleanItem);
  return { exportedAt: j.exportedAt, items: items.filter(Boolean), bad: items.filter(i => !i).length };
}
// merge: 없는 것(지운 것 포함)은 되살리고, 둘 다 있으면 최근 것을 남김. replace: 백업 시점으로 되돌림.
async function restoreBackup(items, mode) {
  const out = [], inFile = new Set(items.map(i => i.id));
  for (const b of items) {
    const cur = Store.items.get(b.id);
    if (mode === 'replace' ? true : !b.deleted && (!cur || cur.deleted || b.u > cur.u)) out.push(b);
  }
  if (mode === 'replace') {
    const defaults = new Map(defaultItems().map(i => [i.id, i]));
    for (const i of Store.items.values()) {
      if (inFile.has(i.id) || i.u === 0) continue;
      if (defaults.has(i.id)) out.push(defaults.get(i.id));
      else if (!i.deleted) out.push({ ...i, data: i.kind === 'emotion' || i.kind === 'goal' ? i.data : {}, deleted: true });
    }
  }
  if (out.length) await Store.save(out);
  return out.length;
}
