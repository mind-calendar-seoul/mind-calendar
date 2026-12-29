// 이벤트(생일, 기념일 등)와 월경·배란 주기 (계산만, 화면은 app.js)
// 서버 표가 받는 종류(kind)를 늘리지 않으려고 모두 plan에 담습니다. 예전 버전은 이 항목을 모른 척합니다.
//   이벤트 = plan { ev: { name, icon, date, year, end }, c }     year = 해마다 반복, end = 여러 날일 때만 끝나는 날
//   월경   = plan { pd: { start, end }, c }
//   주기 설정 = plan { pset: { cycle, days, auto }, c }, id는 set_period
//   켜고 끄기 = check set_hide_event(기본 켜짐), set_show_period(기본 꺼짐)

/* ---------- 이벤트 ---------- */
// [이름, 그림, 처음부터 해마다 반복인지]. 영어 이름은 저장되므로 바꾸거나 지우지 않습니다.
const EVENT_ICONS = {
  cake: ['생일', '<path d="M4 20h16M5 20v-7.500h14V20M5 16q2.300 2 4.700 0 2.300 2 4.600 0 2.400 2 4.700 0M12 12.500V9.500"/><path d="M12 3.500q2.200 2.300 0 4.200-2.200-1.900 0-4.200z"/>', true],
  heart: ['기념일', GOAL_ICONS.heart, true],
  ring: ['결혼', '<circle cx="12" cy="15" r="5.500"/><path d="M9 3.500h6l2 2.500-5 3.500L7 6z"/>', true],
  gift: ['선물', '<path d="M4 9h16v4H4zM5.500 13v7h13v-7M12 9v11M12 9C7 9 7 4 9.500 4S12 7 12 9zM12 9c5 0 5-5 2.500-5S12 7 12 9z"/>'],
  balloon: ['파티', '<path d="M12 15.500C8 15.500 6 11.500 6 9a6 6 0 0 1 12 0c0 2.500-2 6.500-6 6.500zM12 15.500l-1.300 2h2.600zM12 17.500q-2 2 0 4"/>'],
  cup: ['모임', '<path d="M5 8h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h1.500a2.500 2.500 0 0 1 0 5H16M8.500 3v2.500M12.500 3v2.500"/>'],
  plane: ['여행', '<path d="M10.500 13.500L3.500 11 5 9.500l7 .5 4-4.500q2-2 3.500-1 1 1.500-1 3.500l-4.500 4 .5 7-1.500 1.500z"/><path d="M8 13.500l-3 3"/>'],
  cross: ['병원', '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>'],
  exam: ['시험', '<path d="M6 3.500h9L18.500 7v13.500H6zM9 11.500l2 2 4-4M9 17h6"/>'],
  star: ['중요한 날', '<path d="M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17.100 6.700 20l1.100-6-4.400-4.200 6-.8z"/>'],
};
const evKey = k => Object.hasOwn(EVENT_ICONS, k) ? k : 'star';
const evSvg = k => `<svg class="gic" viewBox="0 0 24 24" aria-hidden="true">${EVENT_ICONS[evKey(k)][1]}</svg>`;
const EVENT_MAX = 365;   // 해마다 반복해도 다음 해와 겹치지 않는 길이
const cleanEvent = e => e && typeof e === 'object' && validDate(e.date) ? { name: typeof e.name === 'string' ? e.name.slice(0, 30) : '', icon: /^\w{1,12}$/.test(e.icon) ? e.icon : 'star', date: e.date, year: !!e.year, ...(validDate(e.end) && e.end > e.date && daysBetween(e.date, e.end) < EVENT_MAX ? { end: e.end } : {}) } : null;
// 이 날이 들어 있는 이벤트의 { start, end }. 해마다 반복은 정한 날짜부터이고, 2월 29일은 29일이 없는 해에 28일로 봅니다.
function eventSpan(e, date) {
  const len = e.end ? daysBetween(e.date, e.end) : 0, y = +date.slice(0, 4);
  for (const n of e.year ? [y, y - 1] : [+e.date.slice(0, 4)]) {   // 해를 넘기는 이벤트는 지난해에 시작한 것도 살핍니다.
    const md = e.date.slice(5), own = `${n}-${md}`, start = md === '02-29' && !validDate(own) ? `${n}-02-28` : own;
    if (start >= e.date && date >= start && date <= addDays(start, len)) return { start, end: addDays(start, len) };
  }
  return null;
}
const eventsOn = date => isHidden('event') ? [] : Store.memo('events', () => Store.live('plan').filter(p => p.ev).sort((a, b) => a.c - b.c)).map(p => ({ ...p, span: eventSpan(p.ev, date) })).filter(p => p.span);
const isLong = p => p.span.start !== p.span.end;
// 여러 날이면 며칠째인지 함께: 여행 (2/4일)
const eventText = (p, date) => p.ev.name + (isLong(p) ? ` (${daysBetween(p.span.start, date) + 1}/${daysBetween(p.span.start, p.span.end) + 1}일)` : '');
/* ---------- 월경 · 배란 주기 ---------- */
const CYCLE = [15, 60], BLEED = [1, 14];
const inRange = (n, [a, b], or) => Number.isInteger(n) && n >= a && n <= b ? n : or;
const cleanPeriod = p => p && typeof p === 'object' && validDate(p.start) && validDate(p.end) && p.end >= p.start && daysBetween(p.start, p.end) < 31 ? { start: p.start, end: p.end } : null;
const cleanPeriodSet = p => p && typeof p === 'object' ? { cycle: inRange(p.cycle, CYCLE, 28), days: inRange(p.days, BLEED, 5), auto: p.auto !== false } : null;
const periodOn = () => !!Store.items.get('set_show_period')?.data.done;
const periodSet = () => { const i = Store.items.get('set_period'); return (i && !i.deleted && i.data.pset) || { cycle: 28, days: 5, auto: true }; };
// 기록한 월경을 날짜순으로. 두 기기에서 겹치게 적었으면 하나로 봅니다.
const periodList = () => Store.memo('periodList', () => {
  const out = [];
  for (const { id, pd } of Store.live('plan').filter(p => p.pd).sort((a, b) => a.pd.start < b.pd.start ? -1 : 1)) {
    const l = out.at(-1);
    if (l && pd.start <= l.end) { if (pd.end > l.end) l.end = pd.end; } else out.push({ id, ...pd });
  }
  return out;
});
// 계산에 쓸 주기와 기간. 자동이면 최근 6번의 평균, 기록이 모자라면 정해 둔 값. n = 평균에 쓴 주기 수
function cycleInfo() {
  const set = periodSet(), l = periodList(), avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  const gaps = l.slice(1).map((p, i) => daysBetween(l[i].start, p.start)).filter(g => g >= CYCLE[0] && g <= CYCLE[1]).slice(-6);
  if (!set.auto || !gaps.length) return { cycle: set.cycle, days: set.days, n: 0 };
  return { cycle: avg(gaps), days: Math.min(BLEED[1], avg(l.slice(-6).map(p => daysBetween(p.start, p.end) + 1))), n: gaps.length };
}
// 예정일에서 지난 날 수. 음수면 아직 남은 날, 기록이 없으면 null
const periodLate = () => { const p = periodList().at(-1); return p ? daysBetween(addDays(p.start, cycleInfo().cycle), today()) : null; };
const LATE_MAX = 45, AHEAD = 6;
// 달력에 그을 줄: 기록한 월경, 앞으로의 예상 월경 6번, 배란기.
// 배란 예상일(day)은 다음 월경 14일 전(28일 주기면 시작일 14일 뒤와 같은 날), 배란기는 그 5일 전 ~ 3일 뒤입니다(국민건강보험공단 안내 기준).
const periodSpans = () => Store.memo('periodSpans_' + today(), () => {
  const l = periodList(), { cycle, days } = cycleInfo(), out = [];
  if (!l.length) return out;
  const fertile = (after, next) => {
    const day = addDays(next, -14), start = maxDate(addDays(day, -5), addDays(after, 1)), end = addDays(day, 3);
    if (start <= end) out.push({ k: 'fertile', start, end, day });
  };
  l.forEach((p, i) => {
    const next = l[i + 1];
    out.push({ k: 'period', start: p.start, end: p.end, id: p.id });
    fertile(p.end, next && daysBetween(p.start, next.start) <= CYCLE[1] ? next.start : addDays(p.start, cycle));
  });
  const late = periodLate();
  if (late > LATE_MAX) return out;   // 오래 적지 않았으면 예상하지 않습니다.
  // 예정일이 지났는데 아직 적지 않았으면 오늘부터로 미룹니다.
  let start = late > 0 ? today() : addDays(l.at(-1).start, cycle);
  if (start <= l.at(-1).end) return out;
  for (let i = 0; i < AHEAD; i++, start = addDays(start, cycle)) {
    const end = addDays(start, days - 1);
    out.push({ k: 'period', soon: true, start, end });
    if (i < AHEAD - 1) fertile(end, addDays(start, cycle));
  }
  return out;
});
function spanOn(date) {
  if (!periodOn()) return null;
  const hit = periodSpans().filter(s => date >= s.start && date <= s.end);
  return hit.find(s => s.k === 'period') || hit[0] || null;
}
function periodText(date) {
  const s = spanOn(date), late = periodLate();
  if (late === null) return '시작한 날에 표시해 주세요';
  if (s?.k === 'period' && !s.soon) return `월경 ${daysBetween(s.start, date) + 1}일째`;
  if (date === today() && late > 0) return late > LATE_MAX ? '새로 시작한 날에 표시해 주세요' : `예정일이 ${late}일 지났어요`;
  if (s) return s.k === 'period' ? `월경 예상 ${daysBetween(s.start, date) + 1}일째` : date === s.day ? '배란 예상일' : date < s.day ? `배란기 · 배란 예상일까지 ${daysBetween(date, s.day)}일` : '배란기 (예상)';
  const next = periodSpans().find(x => x.soon && x.start > date);
  return next && date >= today() ? `월경 예정일까지 ${daysBetween(date, next.start)}일` : '월경 · 배란 주기';
}
// 이 날에 할 수 있는 일: end = 이날 끝, extend = 이날까지 늘리기, start = 이날 시작
function periodAct(date) {
  if (date > today()) return null;
  const l = periodList(), own = l.find(p => date >= p.start && date <= p.end);
  if (own) return own.end === date ? null : { act: 'end', p: own };
  const prev = l.filter(p => p.end < date).at(-1);
  return prev && daysBetween(prev.start, date) < BLEED[1] ? { act: 'extend', p: prev } : { act: 'start' };
}
const savePeriod = (id, start, end) => Store.put('plan', id || uid('pd'), { pd: { start, end }, c: Store.items.get(id)?.data.c || Date.now() });
// 시작을 표시하면 평소 기간만큼 줄을 긋습니다. 며칠 뒤에 이미 적은 월경이 있으면 그 시작일을 당깁니다.
function startPeriod(date) {
  const next = periodList().find(p => p.start > date);
  if (next && daysBetween(date, next.start) <= 7) return savePeriod(next.id, date, next.end);
  return savePeriod(null, date, addDays(date, cycleInfo().days - 1));
}
