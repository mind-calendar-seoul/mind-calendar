// 목표 반복 규칙과 기상·취침 시간 (계산만, 화면은 app.js)
// 서버 표가 받는 종류(kind)를 늘리지 않으려고 기존 종류에 담습니다.
//   반복 목표 = plan { goal, note, c, from, to, rep: { f, days, dates, n, start } }
//   기상/취침 = check { done: false, t: 'HH:MM' }, id는 wk_날짜 / bd_날짜
//   기능 숨김 = check { done: true }, id는 set_hide_sleep(기상·취침), set_hide_calemo(달력 감정 얼굴, 색은 남음), set_hide_calgoal(달력 목표 그림)

/* ---------- 반복 규칙 ---------- */
// [이름, 간격]. 간격은 2주/4주는 주, m*는 달 수
const FREQ = {
  daily: ['매일'], weekday: ['주중'], weekend: ['주말'], week: ['매주 요일'], count: ['매주 몇 번'],
  w2: ['2주마다', 2], w4: ['4주마다', 4], month: ['매월 날짜'], eom: ['매월 말'],
  m2: ['2개월마다', 2], m3: ['3개월마다', 3], m4: ['4개월마다', 4], m6: ['6개월마다', 6], m12: ['1년마다', 12],
};
const usesDays = f => f === 'week' || f === 'w2' || f === 'w4';
const byMonths = f => /^m\d+$/.test(f);
const lastDay = s => new Date(+s.slice(0, 4), +s.slice(5, 7), 0).getDate();
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const maxDate = (a, b) => a > b ? a : b;
const cleanN = n => Number.isInteger(n) && n >= 1 && n <= 7 ? n : 0;
const pickNums = (l, from, to) => Array.isArray(l) ? [...new Set(l)].filter(x => Number.isInteger(x) && x >= from && x <= to).sort((a, b) => a - b) : [];

// 규칙에 필요한 값만 남깁니다. 잘못된 규칙은 null. dates의 0은 '말일'
function cleanRep(r) {
  if (!r || !Object.hasOwn(FREQ, r.f) || !validDate(r.start)) return null;
  const out = { f: r.f, days: usesDays(r.f) ? pickNums(r.days, 0, 6) : [], dates: r.f === 'month' ? pickNums(r.dates, 0, 31) : [], n: r.f === 'count' ? cleanN(r.n) : 0, start: r.start };
  if ((usesDays(r.f) && !out.days.length) || (r.f === 'month' && !out.dates.length) || (r.f === 'count' && !out.n)) return null;
  return out;
}
// 그 달에 없는 날짜(예: 2월 31일)는 그 달의 마지막 날로 봅니다.
function repHits(r, date) {
  const w = dow(date), day = +date.slice(8), last = lastDay(date);
  switch (r.f) {
    case 'daily': return true;
    case 'weekday': return w > 0 && w < 6;
    case 'weekend': return w === 0 || w === 6;
    case 'week': return r.days.includes(w);
    case 'w2': case 'w4': return r.days.includes(w) && daysBetween(weekStart(r.start), weekStart(date)) / 7 % FREQ[r.f][1] === 0;
    case 'month': return r.dates.includes(day) || (day === last && r.dates.some(x => x === 0 || x > last));
    case 'eom': return day === last;
    case 'count': return false;
  }
  const months = (+date.slice(0, 4) - +r.start.slice(0, 4)) * 12 + +date.slice(5, 7) - +r.start.slice(5, 7);
  return months % FREQ[r.f][1] === 0 && day === Math.min(+r.start.slice(8), last);
}
const ruleOn = (p, date) => date >= p.from && (!p.to || date <= p.to) && repHits(p.rep, date);
function repText(r) {
  const d = r.days.map(x => DOW[x]).join('·');
  if (r.f === 'week') return `매주 ${d}`;
  if (r.f === 'count') return `매주 ${r.n}번`;
  if (r.f === 'w2' || r.f === 'w4') return `${FREQ[r.f][0]} ${d}`;
  if (r.f === 'month') return `매월 ${[...r.dates.filter(Boolean).map(x => x + '일'), ...(r.dates.includes(0) ? ['말일'] : [])].join('·')}`;
  if (r.f === 'm12') return `해마다 ${+r.start.slice(5, 7)}월 ${+r.start.slice(8)}일`;
  if (byMonths(r.f)) return `${FREQ[r.f][0]} ${+r.start.slice(8)}일`;
  return { daily: '매일', weekday: '주중 (월~금)', weekend: '주말 (토·일)', eom: '매월 말일' }[r.f];
}
function nextDates(p, n) {
  const out = [];
  if (p.rep.f === 'count') return out;
  for (let d = maxDate(today(), p.from), i = 0; i < 1500 && out.length < n; i++, d = addDays(d, 1)) if (ruleOn(p, d)) out.push(d);
  return out;
}

const planById = id => Store.live('plan').find(p => p.id === id);
const rules = () => Store.live('plan').filter(p => p.rep && (!p.to || p.to >= today())).sort((a, b) => (goal(a.goal).o || 0) - (goal(b.goal).o || 0) || a.c - b.c);
// 반복 목표를 그 주의 목표 모양 { week, days, n }으로 바꿉니다.
function rulesInWeek(w) {
  const end = addDays(w, 6), out = [];
  for (const p of Store.live('plan')) {
    if (!p.rep || p.from > end || (p.to && p.to < w)) continue;
    const days = [0, 1, 2, 3, 4, 5, 6].filter(i => ruleOn(p, addDays(w, i)));
    if (days.length || p.rep.n) out.push({ ...p, week: w, days, n: p.rep.n });
  }
  return out;
}
// 목표 id를 바꿀 때, cut 날짜부터의 달성 표시를 새 목표로 옮깁니다.
function moveChecks(oldId, newId, cut) {
  const head = `ck_${oldId}_`, out = [];
  for (const i of Store.items.values()) if (i.id.startsWith(head) && i.data.done && i.id.slice(head.length) >= cut) out.push({ id: checkId(newId, i.id.slice(head.length)), kind: 'check', data: { done: true } });
  return out;
}
// 규칙 저장. 이미 지난 날이 있는 규칙을 바꾸면 예전 규칙은 거기서 끝내고 오늘부터 새 규칙을 시작해, 지난 기록을 지킵니다.
function saveRule({ id, planId, goal: g, note, c, rep }) {
  const old = id && planById(id), week = planId && planById(planId);
  const make = (rid, from) => ({ id: rid, kind: 'plan', data: { goal: g, note, c: c || Date.now(), from, to: '', rep } });
  if (!old) {
    const rid = uid('rp');
    return Store.save([make(rid, rep.start), ...(week ? [...moveChecks(week.id, rid, week.week), { id: week.id, kind: 'plan', data: {}, deleted: true }] : [])]);
  }
  if (old.goal === g && JSON.stringify(cleanRep(old.rep)) === JSON.stringify(rep)) return Store.save([make(id, old.from)]);
  const cut = old.rep.n || rep.n ? weekStart(today()) : today();
  if (old.from >= cut) return Store.save([make(id, old.from === old.rep.start ? rep.start : maxDate(rep.start, old.from))]);
  const rid = uid('rp'), { id: _, ...data } = old;
  return Store.save([{ id, kind: 'plan', data: { ...data, to: addDays(cut, -1) } }, make(rid, maxDate(cut, rep.start)), ...moveChecks(id, rid, cut)]);
}
// 앞으로만 멈춤: 지난 기록과 통계는 남습니다. 횟수 목표는 이번 주까지, 나머지는 어제(오늘 이미 달성했으면 오늘)까지.
function stopRule(p) {
  const { id, ...data } = p, to = p.rep.n ? addDays(weekStart(today()), 6) : isDone(id, today()) ? today() : addDays(today(), -1);
  return to < p.from ? Store.remove(id) : Store.save([{ id, kind: 'plan', data: { ...data, to } }]);
}

/* ---------- 기상 · 취침 ---------- */
const SLEEP = { wake: ['wk_', '기상'], bed: ['bd_', '취침'] };
const cleanTime = t => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : '';
const sleepAt = (k, date) => Store.items.get(SLEEP[k][0] + date)?.data.t || '';
const setSleep = (k, date, t) => Store.put('check', SLEEP[k][0] + date, { done: false, t });
const isHidden = k => !!Store.items.get('set_hide_' + k)?.data.done;
const sleepHidden = () => isHidden('sleep');
// 지금 누른 기상·취침이 들어갈 날짜. 낮 12시 전의 취침은 전날 밤에 잠든 것으로 봅니다.
const sleepDate = (k, day, time) => k === 'bed' && time < '12:00' ? addDays(day, -1) : day;
// 지금 누른 감정이 들어갈 날짜. 자정을 넘겼어도 전날에 기상만 있고 취침이 없으면 아직 잠들기 전이라 전날로 봅니다.
function moodDate() {
  const d = today(), y = addDays(d, -1);
  return nowTime() < NIGHT && !sleepHidden() && sleepAt('wake', y) && !sleepAt('bed', y) && !sleepAt('wake', d) ? y : d;
}
// 숫자만 적어도 시각으로 읽습니다: 7 → 07:00, 630 → 06:30, 2330 → 23:30
function readTime(s) {
  const n = s.replace(/\D/g, '');
  if (!n || n.length > 4) return '';
  const h = +(n.length < 3 ? n : n.slice(0, -2)), m = n.length < 3 ? 0 : +n.slice(-2);
  return h > 24 || m > 59 ? '' : `${pad(h % 24)}:${pad(m)}`;
}
const minText = m => { m = Math.round(m) % 1440; const h = Math.floor(m / 60); return `${h === 0 ? '밤' : h === 12 ? '낮' : h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${pad(m % 60)}`; };
const clockText = t => minText(+t.slice(0, 2) * 60 + +t.slice(3));
// 취침은 자정을 넘기기 쉬우므로 낮 12시 전이면 다음 날 새벽으로 계산합니다(23:30과 00:30의 평균이 0시가 되도록).
function sleepMin(k, date) {
  const t = sleepAt(k, date);
  if (!t) return null;
  const m = +t.slice(0, 2) * 60 + +t.slice(3);
  return k === 'bed' && m < 720 ? m + 1440 : m;
}
// 하룻밤 = 전날 밤의 취침 ~ 그날 아침의 기상. 아침 날짜로 묶습니다. 시각은 전날 0시부터 센 분이라 wake - bed가 수면 시간입니다.
function nightOf(date) {
  const bed = sleepMin('bed', addDays(date, -1)), w = sleepMin('wake', date), wake = w === null ? null : w + 1440;
  return { bed, wake, span: bed !== null && wake !== null && wake > bed ? wake - bed : null };
}
// 기간의 평균. 오늘 밤의 취침은 내일 칸에 들어가므로 내일까지 셉니다.
function sleepStats(from, to) {
  const sum = { bed: 0, wake: 0, span: 0 }, n = { bed: 0, wake: 0, span: 0 }, last = addDays(today(), 1);
  for (let d = from; d <= to && d <= last; d = addDays(d, 1)) { const x = nightOf(d); for (const k in sum) if (x[k] !== null) { sum[k] += x[k]; n[k]++; } }
  const avg = k => n[k] ? sum[k] / n[k] : null;
  return { bed: avg('bed'), wake: avg('wake'), span: avg('span'), n };
}
const spanText = m => { m = Math.round(m); return [Math.floor(m / 60) ? `${Math.floor(m / 60)}시간` : '', m % 60 ? `${m % 60}분` : ''].filter(Boolean).join(' '); };
