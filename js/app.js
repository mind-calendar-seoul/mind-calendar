// 화면과 동작. S = 화면 상태, OV = 위에 겹쳐 뜬 창들, A = 버튼 동작 모음
const $ = (q, el = document) => el.querySelector(q);
const S = {
  screen: 'load', tab: 'cal', view: 'month', date: today(), seenToday: today(),
  stat: { kind: 'month', date: today(), open: null, word: null, tip: null },
  auth: { mode: 'in', email: '', msg: '', err: '', busy: false },
};
const OV = [];
const isGuest = () => Store.acct === 'guest';

/* ---------- 작은 그림 조각 ---------- */
const ICON = {
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8 3v4M16 3v4"/>', chart: '<path d="M4 20h16M7 16v-4M12 16V7M17 16v-7"/>',
  more: '<circle cx="5.500" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="18.500" cy="12" r="1.300"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  user: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20q1-6 7.500-6t7.500 6"/>', save: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14"/>',
  smile: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14q3.500 3.500 7 0M9 9.500v.5M15 9.500v.5"/>', flag: '<path d="M6 21V4h11l-2.500 4L17 12H6"/>',
  help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.500q.3-2.500 2.600-2.500 2.400 0 2.400 2.200 0 1.500-2.500 2.800v1.500M12 16.500v.3"/>',
  repeat: '<path d="M5 11V9.500a3 3 0 0 1 3-3h10M15 3.500l3 3-3 3M19 13v1.500a3 3 0 0 1-3 3H6M9 20.500l-3-3 3-3"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', tool: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  store: '<path d="M5 11v8.500h14V11M4 8l1.500-4h13L20 8v1a2.700 2.700 0 0 1-5.300 0 2.700 2.700 0 0 1-5.400 0A2.700 2.700 0 0 1 4 9zM10 19.500V15h4v4.500"/>',
  edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>',
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const emoFace = (e, size) => faceSvg(e.face, e.color, size);
const ib = (act, name, label, attrs = '') => `<button class="ib" data-act="${act}" aria-label="${label}" title="${label}" ${attrs}>${icon(name)}</button>`;
const labelDate = s => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`; };
const labelFull = s => `${s.slice(0, 4)}년 ${labelDate(s)}`;
const labelWeek = s => { const a = weekStart(s), b = addDays(a, 6); return `${+a.slice(5, 7)}월 ${+a.slice(8)}일 ~ ${+b.slice(5, 7)}월 ${+b.slice(8)}일`; };
const dayText = p => p.rep ? repText(p.rep) : p.n ? `이 주에 ${p.n}번` : p.days.length === 7 ? '매일' : p.days.map(d => DOW[d]).join('·');

// 그날의 목표 이름. 앞의 동그라미가 달성하면 칠해집니다.
function goalMarks(todos) {
  if (!todos.length) return '';
  return `<span class="marks">${todos.map(t => `<span class="${t.done ? 'on' : ''}"><i></i>${esc(goal(t.goal).name)}</span>`).join('')}</span>`;
}
// 달력 칸에는 그림만. 달성하면 색이 칠해집니다.
const featOn = k => k === 'period' ? periodOn() : !isHidden(k);
const goalDots = todos => todos.length ? `<span class="gdots">${todos.map(t => `<span class="${t.done ? 'on' : ''}">${goalSvg(goal(t.goal).icon)}</span>`).join('')}</span>` : '';
const CROWN = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 18.500L2.500 7.500l5.200 4L12 4.500l4.300 7 5.200-4-1 11z"/></svg>';
// 기록 수, 목표 달성 횟수, 많이 느낀 감정 요약 (달력·주·일 공통)
function sumBar(from, to, extra = '') {
  const list = entriesIn(from, to), gs = goalStats(from, to), top = emotionStats(list)[0];
  const total = gs.reduce((a, g) => a + g.total, 0), done = gs.reduce((a, g) => a + g.ok, 0);
  return `<div class="sum${extra ? ' cal' : ''}"><div><span>기록</span><b>${list.length}개</b></div><div><span>목표 달성</span><b>${total ? `${done}/${total}회` : '-'}</b></div>
    <div><span>많이 느낀 감정</span><b class="sume">${top ? `${emoFace(top.emo, 20)}${esc(top.emo.name)} <small>${top.n}회</small>` : '-'}</b></div>${extra}</div>`;
}
const segs = (act, items, cur) => `<div class="tabs" role="tablist">${items.map(([k, n]) => `<button role="tab" aria-selected="${k === cur}" data-act="${act}" data-v="${k}">${n}</button>`).join('')}</div>`;

/* ---------- 캘린더 탭 ---------- */
function calPage() {
  const d = S.date;
  const label = S.view === 'month' ? `${+d.slice(0, 4)}년 ${+d.slice(5, 7)}월` : S.view === 'week' ? labelWeek(d) : labelFull(d);
  const unit = { month: '달', week: '주', day: '날' }[S.view];
  return `<div class="nav cal">${ib('move', 'left', '이전 ' + unit, 'data-n="-1"')}<h2 aria-live="polite">${label}</h2>${ib('move', 'right', '다음 ' + unit, 'data-n="1"')}</div>
    ${segs('view', [['month', '달력'], ['week', '주'], ['day', '일']], S.view)}
    ${sumBar(...(S.view === 'day' ? [d, d] : rangeOf(S.view, d)), '<button class="today-btn" data-act="goToday">오늘</button>')}
    ${S.view === 'month' ? monthView(d) : S.view === 'week' ? weekView(d) : `<div class="pad">${dayContent(d)}</div>`}`;
}

// 감정 구슬처럼 두 색이 섞인 무늬. 바탕(칸의 색)은 많이 느낀 감정, 물결은 나머지 감정의 색이고 날짜마다 방향이 다릅니다.
// 바탕색 위에 섞이는 색 한두 가지
const marble = (colors, date) => { const [a, b = a] = colors.map(safeColor); return `<svg class="marble" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="color:${a}"><g transform="rotate(${+date.slice(8) * 67 % 360} 50 50)">
  <path d="M-40 18C-8 -6 14 40 46 22S92 -8 142 20V52C104 34 92 66 58 54S10 28 -40 58Z"/><path style="color:${b}" d="M-40 84C-6 62 22 104 54 82S100 74 142 92V122H-40Z"/><path class="thin" style="color:${b}" d="M-40 70C2 46 30 86 62 66S112 58 142 74"/><path class="lite" d="M-40 8C0 -14 18 30 50 12S100 -14 142 8M-40 64C0 40 26 78 60 60S108 48 142 64"/></g></svg>`; };
function monthView(date) {
  const [from, to] = rangeOf('month', date);
  const max = innerWidth < 360 ? 2 : 3, noEmo = isHidden('calemo'), noGoal = isHidden('calgoal');
  let cells = '';
  for (let d = weekStart(from), end = addDays(weekStart(to), 6); d <= end; d = addDays(d, 1)) {
    const f = dayFaces(d, max), n = f?.emos.length, marks = marksOf(d), won = dayWon(d), out = d < from || d > to, all = eventsOn(d), sp = spanOn(d);
    // 여러 날 이벤트는 날짜 숫자 위에 노란 형광펜 줄로 잇고, 그림은 첫날과 줄이 바뀌는 일요일에만
    const long = all.filter(isLong), evs = all.filter(p => p.span.start === d || dow(d) === 0);
    const mix = f ? [...new Set(f.emos.map(e => e.color))].filter(c => c !== f.base.color) : [];
    const say = [labelDate(d), f && '감정 ' + f.emos.map(e => e.name).join(', '), marks.length && `목표 ${marks.length}개 중 ${marks.filter(t => t.done).length}개 완료`, won && '모두 달성', ...all.map(p => eventText(p, d)), sp && periodText(d)].filter(Boolean).join(', ');
    cells += `<button class="cell d${dow(d)}${out ? ' out' : ''}${d === today() ? ' now' : ''}${evs.length ? ' hasev' : ''}" data-act="day" data-date="${d}" aria-label="${esc(say)}"${f ? ` style="--c:${safeColor(f.base.color)}"` : ''}>
      ${mix.length ? marble(mix, d) : ''}${long.length ? `<span class="hline${long.every(p => p.span.start === d) ? ' first' : ''}${long.every(p => p.span.end === d) ? ' last' : ''}"></span>` : ''}${sp ? `<span class="pline ${sp.k}${sp.soon ? ' soon' : ''}${sp.start === d ? ' first' : ''}${sp.end === d ? ' last' : ''}${sp.day === d ? ' ovul' : ''}"></span>` : ''}<span class="num">${+d.slice(8)}</span>${evs.length ? `<span class="evs">${evs.slice(0, max - 1).map(p => evSvg(p.ev.icon)).join('')}</span>` : ''}${won ? CROWN : ''}<span class="mid${n > 1 ? ' two' : ''}${n > 2 ? ' three' : ''}">${f && !noEmo ? f.emos.map(e => emoFace(e)).join('') : ''}</span>${noGoal ? '' : goalDots(marks)}</button>`;
  }
  return `<div class="grid head">${DOW.map((n, i) => `<span class="d${i}">${n}</span>`).join('')}</div><div class="grid body">${cells}</div>`;
}
function weekGoalCard(w, date = w) {
  const plans = plansOf(w), prev = plansOf(addDays(w, -7)).filter(p => !p.rep);
  return `<section class="card"><div class="row"><h3>이 주의 목표</h3><button class="txt" data-act="planNew" data-date="${date}">+ 목표 추가</button></div>
    ${plans.map(p => {
      const g = goal(p.goal);
      return `<div class="delrow"><button class="item" data-act="planEdit" data-id="${p.id}" data-date="${date}"><span class="gi">${goalSvg(g.icon)}</span><span class="grow"><b>${esc(g.name)}</b>${p.note ? `<span>${esc(p.note)}</span>` : ''}<small>${p.rep ? icon('repeat') : ''}${dayText(p)}</small></span><span class="cnt">${timesDone(p)}/${p.n || p.days.length}</span></button>${ib('planDel', 'trash', `${esc(g.name)} 목표 삭제`, `data-id="${p.id}"`)}</div>`;
    }).join('') || '<p class="empty">아직 정한 목표가 없어요.</p>'}${prev.length && plans.every(p => p.rep) ? `<button class="btn sub" data-act="planCopy" data-week="${w}">지난주 목표 그대로 가져오기</button>` : ''}</section>`;
}
function weekView(date) {
  const w = weekStart(date);
  return `<div class="pad">${weekGoalCard(w, date)}${[0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = addDays(w, i), es = entriesOf(d), hours = new Map();
    for (const e of es) for (const x of e.emos.map(emo).filter(Boolean)) { const h = clockOf(e); hours.set(h, [...(hours.get(h) || []), x]); }
    const slots = [...hours].sort((a, b) => a[0] < b[0] ? -1 : 1);
    const say = [labelDate(d), ...slots.map(([h, l]) => `${clockName(h)} ${l.map(x => x.name).join(' ')}`), ...eventsOn(d).map(p => eventText(p, d))].join(', ');
    return `<button class="wday${d === today() ? ' now' : ''}" data-act="day" data-date="${d}" aria-label="${esc(say)}">
      <span class="wd d${i}"><small>${DOW[i]}</small><b>${+d.slice(8)}</b>${eventsOn(d).slice(0, 2).map(p => evSvg(p.ev.icon)).join('')}</span>
      <span class="slots">${slots.map(([h, l]) => `<span class="slot"><small>${clockName(h)}</small><span>${l.map(x => emoFace(x, 32)).join('')}</span></span>`).join('') || `<small>${es.length ? '감정 없이 쓴 기록만 있어요' : '기록 없음'}</small>`}</span>${goalMarks(marksOf(d))}</button>`;
  }).join('')}</div>`;
}

const emoChips = ids => ids.map(emo).filter(Boolean).map(e => `<span class="echip" style="--c:${safeColor(e.color)}">${emoFace(e, 22)}${esc(e.name)}</span>`).join('');

// 하루 기록의 접히는 칸. 이름을 누르면 한 줄 요약(sum)만 남습니다. 접은 상태는 이 기기에 기억합니다.
const folds = () => { try { return JSON.parse(localStorage.getItem('mc_fold')) || {}; } catch { return {}; } };
function foldCard(k, title, sum, body, extra = '') {
  const shut = !!folds()[k];
  return `<section class="card${shut ? ' shut' : ''}"><div class="row"><h3><button class="fold" data-act="fold" data-v="${k}" aria-expanded="${!shut}">${icon('down')}<span>${title}</span>${shut ? `<small>${sum}</small>` : ''}</button></h3>${shut ? '' : extra}</div>${shut ? '' : body}</section>`;
}
function todoSum(d, todos) {
  const s = periodOn() && spanOn(d);
  return [todos.length ? `목표 ${todos.filter(t => t.done).length}/${todos.length}` : '목표 없음', ...eventsOn(d).map(p => esc(eventText(p, d))), ...(s ? [periodText(d)] : [])].join(' · ');
}
function entrySum(es) {
  const st = [...new Set(es.flatMap(e => e.emos))].map(emo).filter(Boolean);
  return es.length ? `${es.length}개 ${st.slice(0, 5).map(e => emoFace(e, 20)).join('')}${st.length > 5 ? ` +${st.length - 5}` : ''}` : '기록 없음';
}
// 할 일 칸 아래의 얇은 줄: 이벤트, 월경 주기 (기능에서 켠 것만)
function slimRows(d) {
  const a = periodOn() && periodAct(d), own = periodOn() && periodList().find(p => d >= p.start && d <= p.end);
  return (isHidden('event') ? '' : `<div class="slim">${evSvg('star')}<b>이벤트</b><span class="grow chips">${eventsOn(d).map(p => `<button class="act" data-act="evEdit" data-id="${p.id}" aria-label="${esc(p.ev.name)} 이벤트 수정">${evSvg(p.ev.icon)}${esc(eventText(p, d))}</button>`).join('')}</span><button class="txt" data-act="evNew" data-date="${d}">+ 추가</button></div>`)
    + (periodOn() ? `<div class="slim pd"><svg class="gic" viewBox="0 0 24 24" aria-hidden="true">${GOAL_ICONS.drop}</svg><span class="grow">${periodText(d)}</span>${a ? `<button class="txt" data-act="pdMark" data-date="${d}">${{ start: '이날 시작', end: '이날 끝', extend: '이날까지' }[a.act]}</button>` : ''}${own ? ib('pdEdit', 'edit', '월경 기록 수정', `data-id="${own.id}"`) : ib('pdSet', 'tool', '주기 설정')}</div>` : '');
}
function dayContent(d) {
  const todos = todosOf(d), es = entriesOf(d), past = otherYears(d);
  return foldCard('todo', d === today() ? '오늘 할 일' : '이날 할 일', todoSum(d, todos), `${todos.length ? todos.map(t => { const g = goal(t.goal); return `<div class="delrow"><button class="todo" role="checkbox" aria-checked="${t.done}" data-act="toggle" data-id="${t.id}" data-date="${d}"><span class="box">${icon('check')}</span><span class="gi">${goalSvg(g.icon)}</span><span class="grow"><b>${esc(g.name)}</b>${t.note ? `<span>${esc(t.note)}</span>` : ''}${t.n ? `<small>이 주에 ${timesDone(t)}/${t.n}번</small>` : ''}</span></button>${ib('planEdit', 'edit', `${esc(g.name)} 목표 수정`, `data-id="${t.id}" data-date="${d}"`)}</div>`; }).join('')
      : '<p class="empty">정해 둔 목표가 없어요. 목표 추가를 눌러 정해 보세요.</p>'}
    ${slimRows(d)}<button class="txt sub" data-act="week" data-date="${d}">이 주의 목표 모두 보기</button>`, `<button class="txt" data-act="planNew" data-date="${d}">+ 목표 추가</button>`) + sleepCard(d)
    + foldCard('entry', '나의 행동과 감정', entrySum(es), `${es.map(e => `<div class="delrow"><button class="entry" data-act="entryEdit" data-id="${e.id}"><time>${entryTime(e)}</time><span class="grow">${e.text ? `<span class="body">${esc(e.text)}</span>` : ''}<span class="chips">${actChips(e)}${emoChips(e.emos)}</span></span></button>${ib('entryDel', 'trash', `${entryTime(e)} 기록 삭제`, `data-id="${e.id}"`)}</div>`).join('') || '<p class="empty">아직 기록이 없어요. 지금 어떤 일이 있었나요?</p>'}
    <button class="addline" data-act="newEntry" data-date="${d}">${icon('plus')} 기록 추가</button>`)
    + foldCard('past', `다른 해의 ${+d.slice(5, 7)}월 ${+d.slice(8)}일`, past.length ? past.map(p => p.slice(0, 4) + '년').join(' · ') : '기록 없음', past.map(p => { const m = mainEmotion(p); return `<div class="year"><div class="yh">${m ? emoFace(m, 30) : ''}<b>${p.slice(0, 4)}년</b><small>${DOW[dow(p)]}요일${m ? ' · ' + esc(m.name) : ''}</small></div>
      ${entriesOf(p).map(e => `<div class="old"><time>${entryTime(e)}</time><div class="grow">${e.text ? `<div class="body">${esc(e.text)}</div>` : ''}<div class="chips">${actChips(e)}${emoChips(e.emos)}</div></div></div>`).join('')}</div>`; }).join('') || '<p class="empty">해가 바뀌면 같은 날의 내가 여기에 나타나요.</p>');
}

// 기상·취침 시각. 숫자만 적으면 되고, 휴대폰에서는 숫자 자판이 뜹니다.
function sleepCard(d) {
  if (sleepHidden()) return '';
  const sum = Object.keys(SLEEP).filter(k => sleepAt(k, d)).map(k => `${SLEEP[k][1]} ${clockText(sleepAt(k, d))}`).join(' · ') || '기록 없음';
  return foldCard('sleep', '기상 · 취침', sum, `<div class="sleep">${Object.keys(SLEEP).map(k => {
    const t = sleepAt(k, d);
    return `<div><label>${SLEEP[k][1]} 시간<input data-sleep="${k}" data-date="${d}" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" maxlength="5" placeholder="${k === 'wake' ? '0630' : '2330'}" value="${t}"></label><button class="ampm" data-act="ampm" data-v="${k}" data-date="${d}" ${t ? '' : 'hidden'}>${t ? ampmText(t) : ''}</button></div>`;
  }).join('')}</div>`);
}
const ampmText = t => `<b>${clockText(t)}</b> <span>오전/오후 바꾸기</span>`;

/* ---------- 통계 탭 ---------- */
function statPage() {
  const s = S.stat, [from, to] = rangeOf(s.kind, s.date), list = entriesIn(from, to), es = emotionStats(list), gs = goalStats(from, to), z = zoneCounts(list);
  const label = s.kind === 'year' ? s.date.slice(0, 4) + '년' : s.kind === 'month' ? `${s.date.slice(0, 4)}년 ${+s.date.slice(5, 7)}월` : labelWeek(s.date);
  const sum = es.reduce((a, e) => a + e.n, 0), max = es[0]?.n || 1;
  return `<header class="top"><span></span><h1>통계</h1><span></span></header>
    ${segs('statKind', [['week', '주간'], ['month', '월간'], ['year', '연간']], s.kind)}
    <div class="nav">${ib('statMove', 'left', '이전 기간', 'data-n="-1"')}<h2 aria-live="polite">${label}</h2>${ib('statMove', 'right', '다음 기간', 'data-n="1"')}</div>
    <div class="pad"><section class="card"><h3>감정의 흐름</h3>${sum ? trend(from, to, s.kind) + `<div class="legend">${ZONE_KEYS.filter(k => z[k]).map(k => `<span><i style="background:${ZONES[k].mark}"></i>${ZONES[k].name} <b>${z[k]}회</b></span>`).join('')}</div>` : '<p class="empty">이 기간에는 감정 기록이 없어요.</p>'}</section>
    ${sum ? `<section class="card"><h3>내 감정</h3><p class="hint">감정을 누르면 그때 있었던 일을 볼 수 있어요.</p>${es.map(({ emo: e, n }) => `
      <button class="bar" data-act="statOpen" data-id="${e.id}" aria-expanded="${s.open === e.id}">${emoFace(e, 32)}<span class="bn">${esc(e.name)}</span><span class="track"><i style="width:${n / max * 100}%;background:${safeColor(e.color)}"></i></span><b>${n}회</b></button>
      ${s.open === e.id ? statDetail(e, list.filter(x => x.emos.includes(e.id))) : ''}`).join('')}</section>` : ''}
    <section class="card"><h3>목표 달성 횟수</h3>${gs.length ? `<p class="hint">한 칸이 한 번이에요. 달성하면 칸이 칠해져요.${gs.some(g => Math.max(g.total, g.done) > 62) ? ' 횟수가 많으면 막대로 보여요.' : ''}${to > today() ? ' 앞으로 남은 목표도 들어 있어요.' : ''}</p>` + gs.map(goalRow).join('') : '<p class="empty">이 기간에는 확인할 목표가 없어요.</p>'}</section>${sleepHidden() ? '' : `<section class="card"><h3>수면 시간</h3>${sleepChart(from, to, s.kind)}</section>`}</div>`;
}
// 목표 한 줄: 막대 길이는 늘 같고, 횟수만큼 똑같이 나눈 칸을 달성한 만큼 칠합니다. 너무 많으면(연간 등) 나누지 않은 막대로 보여 줍니다.
function goalRow({ goal: g, total, done }) {
  const n = Math.max(total, done);
  return `<div class="grow-row"><div class="gh"><span class="gi">${goalSvg(g.icon)}</span><span class="grow">${esc(g.name)}</span><b>${done}/${total}회</b></div>
    ${n > 62 ? `<span class="gline"><i style="width:${done / n * 100}%"></i></span>` : `<span class="gcells${n > 31 ? ' many' : ''}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</span>`}</div>`;
}
// 수면 그래프. 막대의 위 끝이 기상, 아래 끝이 취침이라(아래에서 위로 시간이 흐름) 길이가 수면 시간입니다. 점선은 평균, 연간은 달마다의 평균입니다.
function sleepChart(from, to, kind) {
  const all = sleepStats(from, to), year = kind === 'year';
  if (all.bed === null && all.wake === null) return '<p class="empty">이 기간에 적은 기상·취침 시간이 없어요.</p>';
  const pts = periods(from, to, kind).map(([a, b, l, t]) => {
    const x = sleepStats(a, b), at = (k, name) => `${name} ${x[k] === null ? '기록 없음' : minText(x[k])}`.replaceAll(' ', '\u00a0');   // 줄은 항목 사이에서만 바뀝니다.
    return { ...x, l, say: `${t}${year ? ' 평균' : ''}\n` + (x.bed === null && x.wake === null ? '기록 없음' : `${at('bed', '취침')} · ${at('wake', '기상')}${x.span === null ? '' : ` · 수면\u00a0${spanText(x.span).replaceAll(' ', '\u00a0')}`}`) };
  });
  const vs = pts.flatMap(p => [p.bed, p.wake]).filter(v => v !== null), min = Math.min(...vs), max = Math.max(...vs);
  const step = [60, 120, 180, 240, 360].find(s => (Math.ceil((max + 10) / s) - Math.floor((min - 10) / s)) <= 5) || 480;
  const lo = Math.floor((min - 10) / step) * step, hi = Math.ceil((max + 10) / step) * step, y = v => ((hi - v) / (hi - lo) * 100).toFixed(2);
  const ticks = Array.from({ length: (hi - lo) / step + 1 }, (_, i) => lo + i * step);
  const line = k => all[k] === null ? '' : `<path class="a ${k}" d="M0 ${y(all[k])}H100"/>`;
  const head = (k, name, v) => `<div class="${k}"><span>${name}</span><b>${v}</b></div>`;
  return `<div class="tchart"><div class="th">${head('wake', '평균 기상', all.wake === null ? '-' : minText(all.wake))}${head('bed', '평균 취침', all.bed === null ? '-' : minText(all.bed))}${head('span', '평균 수면', all.span === null ? '-' : spanText(all.span))}</div>
    <div class="tbox"><div class="ty">${ticks.map(v => `<small style="top:${y(v)}%">${minText((v + 2880) % 1440).replace(':00', '시')}</small>`).join('')}</div>
    <div class="tp"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="${ticks.map(v => `M0 ${y(v)}H100`).join('')}"/></svg>
    ${pts.map((p, i) => `<button data-act="tip" data-tip="${p.say}" aria-label="${p.say}" style="left:${i / pts.length * 100}%;width:${100 / pts.length}%">${p.bed !== null && p.wake !== null && p.wake > p.bed ? `<i class="span" style="top:${y(p.wake)}%;height:${y(p.bed) - y(p.wake)}%"></i>` : ''}${['bed', 'wake'].map(k => p[k] === null ? '' : `<i class="${k}" style="top:${y(p[k])}%"></i>`).join('')}<small>${p.l}</small></button>`).join('')}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line('bed')}${line('wake')}</svg></div></div>
    <p class="tip">${year ? '막대가 길수록 오래 잔 달이에요.' : '막대가 길수록 오래 잔 날이에요. 아래 끝이 전날 밤의 취침, 위 끝이 그날 아침의 기상이에요.'} 누르면 자세히 보여요.</p></div>`;
}
// 그래프의 칸 나누기: [시작, 끝, 아래 글자, 읽는 이름]
function periods(from, to, kind) {
  const cols = [];
  if (kind === 'year') for (let m = 0; m < 12; m++) { const [a, b] = rangeOf('month', addMonths(from, m)); cols.push([a, b, `${m + 1}`, `${m + 1}월`]); }
  else for (let d = from; d <= to; d = addDays(d, 1)) { const n = +d.slice(8); cols.push([d, d, kind === 'week' ? DOW[dow(d)] : n === 1 || n % 5 === 0 ? `${n}` : '', labelDate(d)]); }
  return cols;
}
function statDetail(e, list) {
  const w = S.stat.word, ks = keywords(list), show = (w ? list.filter(x => hasKeyword(x, w)) : list).slice().reverse();
  return `<div class="detail" style="--c:${safeColor(e.color)}">${ks.length ? `<div class="chips">${ks.map(([k, n]) => `<button class="kw" aria-pressed="${k === w}" data-act="statWord" data-v="${esc(k)}">${esc(k)}<small>${n}</small></button>`).join('')}</div>` : ''}
    ${show.slice(0, 30).map(x => `<button class="hit" data-act="day" data-date="${x.date}"><small>${labelFull(x.date)} ${entryTime(x)}</small><span>${esc(x.text) || actsOf(x).map(k => ACTS[k][0]).join(', ') || '(내용 없음)'}</span></button>`).join('')}${show.length > 30 ? `<p class="hint">최근 30개만 보여요. 전체 ${show.length}개</p>` : ''}</div>`;
}
function trend(from, to, kind) {
  const cols = periods(from, to, kind);
  const data = cols.map(([a, b, l, t]) => { const z = zoneCounts(entriesIn(a, b)); return { z, l, t, n: Object.values(z).reduce((x, y) => x + y, 0) }; });
  const max = Math.max(...data.map(d => d.n)), say = d => `${d.t} · ` + (d.n ? ZONE_KEYS.filter(k => d.z[k]).map(k => `${ZONES[k].name} ${d.z[k]}회`).join(', ') : '기록 없음');
  return `<div class="trend" data-n="${data.length}">${data.map(d => `<button data-tip="${say(d)}" data-act="tip" aria-label="${say(d)}"><span class="col">${ZONE_KEYS.filter(k => d.z[k]).map(k => `<i style="height:${d.z[k] / max * 100}%;background:${ZONES[k].mark}"></i>`).join('')}</span><small>${d.l}</small></button>`).join('')}</div>
    <p class="tip" id="tip">${S.stat.tip ? esc(S.stat.tip) : `막대를 누르면 자세히 보여요. 가장 많은 때 ${max}회`}</p>`;
}

/* ---------- 스토어 탭 (준비 중. 이 자리에 무엇을 넣을지는 아직 정하지 않음) ---------- */
function storePage() {
  return `<header class="top"><span></span><h1>스토어</h1><span></span></header><div class="pad"><section class="card comingbox">${icon('store')}<b>준비 중이에요</b><p>테마처럼 앱을 꾸밀 수 있는 것들을 준비하고 있어요.</p></section></div>`;
}

/* ---------- 아래 메뉴: 아이콘 네 개와 가운데 + ---------- */
const TABS = [['cal', 'cal', '캘린더'], ['stat', 'chart', '통계'], ['store', 'store', '스토어'], ['more', 'more', '더보기']];
function tabBar() {
  const tab = ([k, i, n]) => `<button data-act="tab" data-v="${k}" aria-label="${n}" title="${n}" ${S.tab === k ? 'aria-current="page"' : ''}>${icon(i)}</button>`;
  const other = S.tab === 'cal' && S.view === 'day' && S.date !== today();
  return TABS.slice(0, 2).map(tab).join('') + `<span class="mid"><button class="fab" aria-expanded="${quickOn()}" data-act="quick" data-date="${other ? S.date : ''}" aria-label="${other ? labelDate(S.date) : '오늘'} 기록 추가">${icon('plus')}</button></span>` + TABS.slice(2).map(tab).join('');
}
/* ---------- 더보기 탭 ---------- */
const SYNC_TEXT = { idle: '', syncing: '연동하는 중…', ok: '연동됨', offline: '인터넷 연결 없음 · 연결되면 자동으로 연동해요', auth: '다시 로그인해야 연동돼요', error: '연동하지 못했어요. 잠시 뒤 다시 시도해 주세요' };
function morePage() {
  const row = (act, ic, name, sub) => `<button class="mrow" data-act="${act}">${icon(ic)}<span class="grow"><b>${name}</b><small>${sub}</small></span>${icon('right')}</button>`;
  return `<header class="top"><span></span><h1>더보기</h1><span></span></header><div class="pad"><section class="card list">
    ${row('open', 'user', '계정 관리', isGuest() ? '로그인하지 않고 쓰는 중' : esc(Cloud.session?.email || '')).replace('data-act="open"', 'data-act="open" data-v="account"')}
    ${row('open" data-v="backup', 'save', '데이터 백업', '파일로 저장하고 다시 불러오기')}
    ${row('open" data-v="emotions', 'smile', '감정 추가·변경', '이모지 모양, 색, 이름, 영역 바꾸기')}
    ${row('open" data-v="goals', 'flag', '목표 리스트 추가·변경', '목표로 고를 항목 관리')}
    ${row('open" data-v="rules', 'repeat', '목표 반복 관리', '매주, 매월, 몇 달마다 되풀이할 목표')}
    ${row('open" data-v="features', 'tool', '기능', '이벤트, 월경 주기, 달력 표시 켜고 끄기')}
    ${row('open" data-v="help', 'help', '사용 도움말', '처음이라면 읽어 보세요')}</section><p class="hint ver">버전 ${MC_VERSION}</p></div>`;
}

/* ---------- 그림 사용법 (guide/1~5.jpg, 최대 5쪽) ---------- */
// marks: [그림 위 번호의 가로 %, 세로 %, 설명]. 화면이 바뀌면 그림을 다시 캡처합니다(크기 750x1120).
const GUIDE = [
  { t: '달력에서 한 달의 마음 보기', marks: [[35, 57, '<b>날짜</b>를 누르면 그날의 기록과 목표가 열려요.'], [96, 51, '왼쪽 얼굴은 <b>많이 느낀 감정</b>, 오른쪽 끝은 <b>마지막 감정</b>이에요.'], [12, 78.4, '아래 그림은 <b>목표</b>예요. 그날 모두 달성하면 왕관이 붙어요.']] },
  { t: '행동과 감정 기록하기', marks: [[58, 14, '날짜를 열고 <b>기록 추가</b>를 누르면 시간은 자동으로 들어가요.'], [94, 26, '한 일을 <b>눌러서</b> 골라요. 글은 쓰고 싶을 때만 적어요.'], [50, 85, '느낀 <b>감정</b>을 골라요. 여러 개도 괜찮아요.']], tail: '급할 때는 화면 아래 <b>+</b>에서 감정만 눌러도 저장돼요.' },
  { t: '목표 정하기', marks: [[95, 18, '날짜를 열고 <b>목표 추가</b>를 누른 뒤 목표를 골라요.'], [35, 70, '오늘만, 요일마다, 몇 번, 이 주 내내 중에서 골라요.'], [59, 85, '계속할 목표는 <b>매주</b>, 매월 등으로 반복해요.']] },
  { t: '통계로 돌아보기', marks: [[86, 22, '감정이 어떻게 흘러갔는지 색으로 보여요.'], [40, 84, '<b>감정</b>을 누르면 그때 있었던 일을 볼 수 있어요.']], tail: '아래로 내리면 목표 달성 횟수와 수면 시간도 있어요.' },
  { t: '내게 맞게 바꾸기', marks: [[78, 43, '감정과 목표의 이름, 그림을 바꿔요.'], [78, 68, '반복하는 목표를 한곳에서 관리해요.'], [78, 80, '이벤트, 월경 주기 같은 <b>기능</b>을 켜고 꺼요.']], tail: '이 사용법은 <b>사용 도움말</b>에서 다시 볼 수 있어요.' },
];
function firstGuide() {
  if (localStorage.getItem('mc_guide')) return;
  localStorage.setItem('mc_guide', '1');
  A.guide();
}

/* ---------- 겹쳐 뜨는 창 ---------- */
// page = 전체 화면, sheet = 아래에서 올라오는 창
const V = {
  day: { page: true, title: () => '하루 기록', body: o => `<div class="nav in">${ib('dayMove', 'left', '이전 날', 'data-n="-1"')}<h2>${labelFull(o.date)}</h2>${ib('dayMove', 'right', '다음 날', 'data-n="1"')}</div>${sumBar(o.date, o.date)}${dayContent(o.date)}` },
  week: { title: o => labelWeek(o.week), body: o => weekGoalCard(o.week, o.date) },
  plan: {
    title: o => o.id ? '목표 수정' : '목표 추가',
    body: o => `${goalPicker(o)}
      <p class="lab">언제 할까요?</p><div class="chips">${[['one', o.date === today() ? '오늘' : labelDate(o.date)], ['days', '특정 요일만'], ['count', '요일 상관없이 몇 번'], ['all', '이 주 내내']].map(([k, n]) => `<button class="pick" aria-pressed="${o.mode === k}" data-act="planMode" data-v="${k}">${n}</button>`).join('')}</div>
      ${o.mode === 'days' ? dayPicker(o) : o.mode === 'count' ? countPicker(o) : ''}
      <p class="lab">반복할까요?</p><div class="chips">${[['', '반복 안 함'], ['1', '매주 계속']].map(([k, n]) => `<button class="pick" aria-pressed="${!!o.repeat === !!k}" data-act="planRepeat" data-v="${k}">${n}</button>`).join('')}<button class="pick new" data-act="planToRule">매월·격주 등 다른 반복</button></div>
      <p class="hint">${o.repeat ? `${o.mode === 'one' ? `매주 ${DOW[dow(o.date)]}요일마다` : '다음 주에도, 다음 달에도 같은 규칙으로'} 계속 나와요. 더보기의 목표 반복 관리에서 바꾸거나 멈출 수 있어요.` : o.mode === 'one' ? `${labelDate(o.date)}에만 나와요.` : `${labelWeek(o.week)} 주에만 나와요.`}</p>`,
    foot: o => `${o.id ? '<button class="btn del" data-act="planDel">삭제</button>' : ''}<button class="btn" data-act="planSave">저장</button>`,
  },
  rule: {
    title: o => o.id ? '반복 목표 수정' : '반복 목표 추가',
    body: o => {
      const rep = cleanRep(o), next = rep ? nextDates({ rep, from: rep.start, to: '' }, 3) : [];
      return `${goalPicker(o)}
      <p class="lab">얼마나 자주 할까요?</p><div class="chips">${Object.keys(FREQ).map(k => `<button class="pick" aria-pressed="${o.f === k}" data-act="ruleFreq" data-v="${k}">${FREQ[k][0]}</button>`).join('')}</div>
      ${usesDays(o.f) ? '<p class="lab">무슨 요일에 할까요?</p>' + dayPicker(o) : o.f === 'count' ? '<p class="lab">일주일에 몇 번 할까요?</p>' + countPicker(o)
        : o.f === 'month' ? `<p class="lab">며칠에 할까요? <small>여러 날을 골라도 돼요</small></p><div class="dates">${[...Array.from({ length: 31 }, (_, i) => i + 1), 0].map(n => `<button class="dayb${n ? '' : ' wide'}" aria-pressed="${o.dates.includes(n)}" data-act="ruleDate" data-n="${n}">${n || '말일'}</button>`).join('')}</div>` : ''}
      <label class="lab" for="rstart">시작하는 날</label><input id="rstart" type="date" data-bind="start" data-redraw value="${esc(o.start)}">
      <p class="hint">${!rep ? '빠진 내용을 골라 주세요.' : `<b>${repText(rep)}</b>${next.length ? ` · 다음 날짜: ${next.map(d => (d.slice(0, 4) === today().slice(0, 4) ? '' : d.slice(0, 4) + '년 ') + labelDate(d)).join(', ')}` : ''}`}${rep && ((byMonths(o.f) && +o.start.slice(8) > 28) || o.dates.some(x => x > 28 && o.f === 'month')) ? '<br>그 날짜가 없는 달에는 마지막 날에 나와요.' : ''}${o.id ? '<br>바꾼 규칙은 이제부터 적용되고, 지난 기록은 그대로 남아요.' : ''}</p>`;
    },
    foot: o => `${o.id ? '<button class="btn del" data-act="planDel">멈추기·삭제</button>' : ''}<button class="btn" data-act="ruleSave">저장</button>`,
  },
  rules: {
    page: true, title: () => '목표 반복 관리',
    body: () => `<section class="card"><div class="row"><h3>반복하는 목표</h3><button class="txt" data-act="ruleNew">+ 반복 추가</button></div><p class="hint">정해 두면 해당하는 날의 할 일과 달력에 저절로 나타나요.</p>${rules().map(p => {
      const g = goal(p.goal), next = nextDates(p, 1)[0];
      return `<div class="delrow"><button class="item" data-act="planEdit" data-id="${p.id}"><span class="gi">${goalSvg(g.icon)}</span><span class="grow"><b>${esc(g.name)}</b>${p.note ? `<span>${esc(p.note)}</span>` : ''}<small>${repText(p.rep)}${p.to ? ` · ${labelDate(p.to)}까지` : next ? ` · 다음 ${labelDate(next)}` : ''}</small></span>${icon('edit')}</button>${ib('planDel', 'trash', `${esc(g.name)} 반복 멈추기·삭제`, `data-id="${p.id}"`)}</div>`;
    }).join('') || '<p class="empty">아직 반복하는 목표가 없어요.</p>'}</section>`,
  },
  features: {
    page: true, title: () => '기능',
    body: () => `<section class="card">${[
      ['calemo', 'smile', '달력 감정 얼굴', '달력의 날짜 칸에 감정 얼굴을 보여요. 칸의 색은 꺼도 남아요'],
      ['calgoal', 'flag', '달력 목표 그림', '달력의 날짜 칸에 목표 그림을 보여요. 왕관은 꺼도 남아요'],
      ['event', 'cal', '이벤트', '생일, 기념일 등을 하루 기록에서 추가하고 달력에 보여요'],
      ['sleep', 'clock', '기상 · 취침', '하루 기록에 시간을 적고, 통계에서 평균과 그래프를 봐요'],
      ['period', 'repeat', '월경 · 배란 주기', '시작한 날을 표시하면 다음 예정일과 배란기를 계산해 달력에 줄로 보여요'],
    ].map(([k, i, name, about]) => `<button class="item switch" role="switch" aria-checked="${featOn(k)}" data-act="featShow" data-v="${k}">${icon(i)}<span class="grow"><b>${name}</b><small>${about}</small></span><i></i></button>`).join('')}${periodOn() ? '<button class="btn sub" data-act="pdSet">월경 주기 설정</button>' : ''}<p class="hint">꺼도 이미 적은 기록은 지워지지 않아요. 다시 켜면 그대로 보여요.</p></section>`,
  },
  // 가운데 + 를 누르면 뜨는 작은 창
  quick: {
    title: o => labelDate(o.date),
    body: () => `${sleepHidden() ? '' : `<div class="q2">${[['wake', 'sun', '기상'], ['bed', 'moon', '취침']].map(([k, i, n]) => `<button data-act="quickGo" data-v="${k}" aria-label="${n} 시간을 지금으로 저장">${goalSvg(i)}${n}</button>`).join('')}</div>`}${emoBoard({ emos: [], act: 'quickMood' })}`,
  },
  // 다른 날을 보고 있을 때만 뜨는 창. 오늘은 누르는 즉시 지금 시각으로 저장합니다.
  sleepOne: {
    title: o => `${labelDate(o.date)} ${SLEEP[o.k][1]}`,
    body: o => `<label class="lab" for="stime">${SLEEP[o.k][1]} 시간</label><input id="stime" type="time" data-bind="t" value="${esc(o.t)}">`,
    foot: () => '<button class="btn" data-act="sleepSave">저장</button>',
  },
  event: {
    title: o => o.id ? '이벤트 수정' : '이벤트 추가',
    body: o => `<p class="lab">어떤 날인가요?</p><div class="acts">${Object.keys(EVENT_ICONS).map(k => `<button data-act="evIcon" data-v="${k}" aria-pressed="${o.icon === k}">${evSvg(k)}<span>${EVENT_ICONS[k][0]}</span></button>`).join('')}</div>
      <label class="lab" for="evname">이름 <small>비워 두면 '${EVENT_ICONS[evKey(o.icon)][0]}'(으)로 저장돼요</small></label><input id="evname" data-bind="name" maxlength="30" placeholder="예: 엄마 생신" value="${esc(o.name)}">
      <div class="two-in"><div><label class="lab" for="evdate">시작하는 날</label><input id="evdate" type="date" data-bind="date" value="${esc(o.date)}"></div><div><label class="lab" for="evend">끝나는 날 <small>하루면 비워 두세요</small></label><input id="evend" type="date" data-bind="end" value="${esc(o.end || '')}"></div></div>
      <p class="lab">반복할까요?</p><div class="chips">${[['', '한 번만'], ['1', '해마다']].map(([k, n]) => `<button class="pick" aria-pressed="${o.year === !!k}" data-act="evYear" data-v="${k}">${n}</button>`).join('')}</div>`,
    foot: o => `${o.id ? '<button class="btn del" data-act="evDel">삭제</button>' : ''}<button class="btn" data-act="evSave">저장</button>`,
  },
  period: {
    title: () => '월경 기록 수정',
    body: o => `<label class="lab" for="pdstart">시작한 날</label><input id="pdstart" type="date" data-bind="start" value="${esc(o.start)}"><label class="lab" for="pdend">끝난 날</label><input id="pdend" type="date" data-bind="end" value="${esc(o.end)}">`,
    foot: () => '<button class="btn del" data-act="pdDel">삭제</button><button class="btn" data-act="pdSave">저장</button>',
  },
  periodSet: {
    title: () => '월경 주기 설정',
    body: o => { const c = cycleInfo(), n = periodList().length; return `<button class="item switch" role="switch" aria-checked="${o.auto}" data-act="pdAuto">${icon('repeat')}<span class="grow"><b>기록으로 자동 계산</b><small>최근 6번의 평균으로 주기와 기간을 맞춰요</small></span><i></i></button>
      <p class="hint">${!o.auto ? '아래에 적은 값으로만 계산해요.' : c.n ? `지금 평균: <b>${c.cycle}일 주기, ${c.days}일 동안</b>` : `월경을 두 번 이상 기록하면 평균을 계산해요. 그 전에는 아래 값을 써요.${n ? ` 지금 ${n}번 기록했어요.` : ''}`}</p>
      <label class="lab" for="pdcycle">주기 <small>시작한 날부터 다음 시작 전날까지, ${CYCLE.join('~')}일</small></label><input id="pdcycle" data-bind="cycle" type="text" inputmode="numeric" maxlength="2" value="${esc(o.cycle)}">
      <label class="lab" for="pddays">월경 기간 <small>${BLEED.join('~')}일</small></label><input id="pddays" data-bind="days" type="text" inputmode="numeric" maxlength="2" value="${esc(o.days)}">
      <p class="hint">예상일과 배란기는 평균으로 어림한 값이라 실제와 다를 수 있어요. 피임이나 진단에는 쓰지 마세요.</p>`; },
    foot: () => '<button class="btn" data-act="pdSetSave">저장</button>',
  },
  entry: {
    title: o => `${labelDate(o.date)} 기록`,
    body: o => `<div class="timeline"><label for="etime">기록 시간</label><input id="etime" type="time" data-bind="time" value="${esc(o.time)}"></div>
      <div class="dawn"${o.time && o.time < NIGHT ? '' : ' hidden'}><p class="lab">언제의 새벽인가요?</p><div class="chips">${[['', o.date, '이날'], ['1', addDays(o.date, 1), '다음 날']].map(([k, d, n]) => `<button class="pick" aria-pressed="${isNext({ ...o, time: '00:00', c: o.c || Date.now() }) === !!k}" data-act="entryNext" data-v="${k}">${n} 새벽 <small>${labelDate(d)}</small></button>`).join('')}</div></div>
      <p class="lab">무엇을 했나요? <small>여러 개 고를 수 있어요</small></p><div class="acts">${Object.keys(ACTS).map(k => `<button data-act="actPick" data-id="${k}" aria-pressed="${o.acts.includes(k)}">${actSvg(k)}<span>${ACTS[k][0]}</span></button>`).join('')}</div>
      <label class="lab" for="etext">어떤 상황이었나요? <small>쓰고 싶을 때만 적어요</small></label><textarea id="etext" data-bind="text" rows="2" maxlength="5000" placeholder="예: 친구와 산책하면서 이야기를 나눴다">${esc(o.text)}</textarea>
      <p class="lab">어떤 감정이었나요? <small>여러 개 고를 수 있어요</small></p>${o.emos.length ? `<div class="chips picked">${o.emos.map(emo).filter(Boolean).map(e => `<button class="echip" style="--c:${safeColor(e.color)}" data-act="emoPick" data-id="${e.id}" aria-label="${esc(e.name)} 빼기">${emoFace(e, 22)}${esc(e.name)}${icon('x')}</button>`).join('')}</div>` : ''}
      ${emoBoard(o)}`,
    foot: o => `${o.id ? '<button class="btn del" data-act="entryDel">삭제</button>' : ''}<button class="btn" data-act="entrySave">저장</button>`,
  },
  emotions: {
    page: true, title: () => '감정 추가·변경',
    body: () => ZONE_KEYS.map(z => `<section class="card" style="background:${ZONES[z].bg}"><div class="row"><h3 style="color:${ZONES[z].ink}">${ZONES[z].name}</h3><button class="txt" data-act="emoNew" data-v="${z}">+ 감정 추가</button></div><div class="emos">${emotions(z).map(e => `<button data-act="emoEdit" data-id="${e.id}">${emoFace(e)}<span>${esc(e.name)}</span></button>`).join('') || '<p class="empty">감정이 없어요.</p>'}</div></section>`).join(''),
  },
  emoEdit: {
    title: o => o.id ? '감정 수정' : '감정 추가',
    body: o => `<div class="preview">${faceSvg(o.face, o.color, 96)}</div><label class="lab" for="ename">이름</label><input id="ename" data-bind="name" maxlength="20" value="${esc(o.name)}" placeholder="예: 설렘">
      <p class="lab">영역</p><div class="chips">${ZONE_KEYS.map(z => `<button class="pick" data-act="emoZone" data-v="${z}" aria-pressed="${o.zone === z}"><i class="sw" style="background:${ZONES[z].mark}"></i>${ZONES[z].name}</button>`).join('')}</div>
      <p class="lab">색</p><div class="colors">${PALETTE[o.zone].map(c => `<button data-act="emoColor" data-v="${c}" aria-pressed="${o.color === c}" aria-label="색 ${c}" style="background:${c}"></button>`).join('')}<label class="free" title="직접 고르기"><input type="color" data-color value="${safeColor(o.color)}" aria-label="색 직접 고르기"></label></div>
      <p class="lab">모양</p><div class="shapes">${[...CUSTOM_FACES.map(f => f.id), ...Object.keys(FACES)].map(f => `<button data-act="emoFace" data-v="${esc(f)}" aria-pressed="${o.face === f}" aria-label="모양 ${esc(f)}">${faceSvg(f, o.color)}</button>`).join('')}</div>`,
    foot: o => `${o.id ? '<button class="btn del" data-act="emoDel">삭제</button>' : ''}<button class="btn" data-act="emoSave">저장</button>`,
  },
  goals: {
    page: true, title: () => '목표 리스트',
    body: () => `<section class="card"><div class="row"><h3>내 목표 리스트</h3><button class="txt" data-act="goalNew">+ 목표 추가</button></div><p class="hint">여기 있는 목표를 주간 목표에서 고르고, 통계도 이 이름으로 모아 보여 줘요. 화살표를 누르면 순서가 바뀌고, 달력에도 이 순서로 나와요.</p>${goals().map((g, i, all) => `<div class="delrow"><button class="item" data-act="goalEdit" data-id="${g.id}"><span class="gi">${goalSvg(g.icon)}</span><span class="grow"><b>${esc(g.name)}</b></span>${icon('edit')}</button>${ib('goalMove', 'up', `${esc(g.name)} 위로`, `data-id="${g.id}" data-n="-1" ${i ? '' : 'disabled'}`)}${ib('goalMove', 'down', `${esc(g.name)} 아래로`, `data-id="${g.id}" data-n="1" ${i < all.length - 1 ? '' : 'disabled'}`)}</div>`).join('') || '<p class="empty">목표가 없어요.</p>'}</section>`,
  },
  goalEdit: {
    title: o => o.id ? '목표 수정' : '목표 추가',
    body: o => `<label class="lab" for="gname">이름</label><input id="gname" data-bind="name" maxlength="20" value="${esc(o.name)}" placeholder="예: 독서"><p class="lab">그림</p>
      <div class="chips icons">${Object.keys(GOAL_ICONS).filter(k => !HIDDEN_GOAL_ICONS.includes(k)).map(k => `<button class="pick" data-act="goalIcon" data-v="${k}" aria-pressed="${o.icon === k}" aria-label="그림 ${k}">${goalSvg(k)}</button>`).join('')}</div>`,
    foot: o => `${o.id ? '<button class="btn del" data-act="goalDel">삭제</button>' : ''}<button class="btn" data-act="goalSave">저장</button>`,
  },
  account: {
    page: true, title: () => '계정 관리',
    body: () => isGuest() ? `<section class="card"><h3>로그인하지 않고 쓰는 중</h3><p>기록이 이 기기에만 저장돼요. 이메일로 가입하면 다른 기기에서도 이어서 쓸 수 있어요.</p><button class="btn" data-act="toLogin">로그인 · 가입하기</button></section>`
      : `<section class="card"><h3>${esc(Cloud.session?.email || '')}</h3><p>${SYNC_TEXT[Cloud.state] || '연동 대기 중'}${Cloud.last ? `<br><small>마지막 연동 ${new Date(Cloud.last).toLocaleString('ko-KR')}</small>` : ''}</p>
        <button class="btn sub" data-act="syncNow">지금 연동하기</button><button class="btn del" data-act="logout">로그아웃</button><p class="hint">로그아웃해도 기록은 지워지지 않아요. 다시 로그인하면 그대로 보여요.</p></section>`,
  },
  backup: {
    page: true, title: () => '데이터 백업',
    body: () => `<section class="card"><h3>파일로 저장하기</h3><p>기록, 목표, 감정 설정을 파일 하나에 담아요. 일기 내용이 그대로 들어 있으니 안전한 곳에 보관하세요.</p><button class="btn" data-act="export">백업 파일 만들기</button></section>
      <section class="card"><h3>백업 불러오기</h3><p>기기를 바꿨거나 기록을 되살리고 싶을 때, 저장해 둔 파일을 고르세요.</p><button class="btn sub" data-act="importPick">백업 파일 고르기</button><input type="file" id="importFile" accept=".json,application/json" hidden></section>`,
  },
  guide: {
    page: true, title: o => `사용법 ${o.i + 1}/${GUIDE.length}`,
    body: o => { const g = GUIDE[o.i]; return `<div class="guide"><h2>${g.t}</h2><div class="gshot"><img src="guide/${o.i + 1}.jpg" width="750" height="1120" alt="${g.t} 화면">${g.marks.map(([x, y], n) => `<i style="left:${x}%;top:${y}%" aria-hidden="true">${n + 1}</i>`).join('')}</div>
      <ol>${g.marks.map(m => `<li><span>${m[2]}</span></li>`).join('')}</ol>${g.tail ? `<p class="hint">${g.tail}</p>` : ''}</div>`; },
    foot: o => `<button class="btn sub" data-act="guideMove" data-n="-1">${o.i ? '이전' : '건너뛰기'}</button><span class="pages" aria-hidden="true">${GUIDE.map((_, i) => `<i class="${i === o.i ? 'on' : ''}"></i>`).join('')}</span><button class="btn" data-act="guideMove" data-n="1">${o.i < GUIDE.length - 1 ? '다음' : '시작하기'}</button>`,
  },
  help: {
    page: true, title: () => '사용 도움말',
    body: () => '<section class="card"><h3>그림으로 보기</h3><p>화면 그림을 넘기면서 5쪽으로 볼 수 있어요.</p><button class="btn" data-act="guide">그림 사용법 열기</button></section>' + [
      ['하루 기록하기', '달력에서 날짜를 누르고 <b>기록 추가</b>를 누르세요. 시간은 지금 시각으로 자동으로 적히고, 눌러서 분까지 바꿀 수 있어요. 자정을 넘겨 적을 때는 <b>다음 날 새벽</b>을 고르면 그날의 맨 마지막 기록이 돼요. 무엇을 했는지와 감정은 눌러서 고르고, 글은 쓰고 싶을 때만 적으면 돼요. 감정은 여러 개 골라도 돼요. 적은 기록을 누르면 고칠 수 있고, 옆의 휴지통을 누르면 지울 수 있어요.'],
      ['감정 고르기', '네 가지 색으로 나뉜 감정이 한 화면에 모두 보여요. 느낀 감정을 여러 개 눌러도 되고, 아무 느낌이 없을 때는 가운데 회색 얼굴을 누르세요.'],
      ['목표 정하기', '날짜를 열고 <b>목표 추가</b>를 누르세요. 처음에는 그날만으로 되어 있고, 특정 요일, 요일 상관없이 몇 번, 이 주 내내로 바꿀 수 있어요. 매주 계속하게 할 수도 있어요. 목표 옆의 연필을 누르면 바꾸거나 지울 수 있어요.'],
      ['목표 반복하기', '<b>더보기 → 목표 반복 관리</b>에서 매월 정한 날짜, 말일, 주중, 주말, 2주·4주마다, 몇 달마다처럼 되풀이할 목표를 정해 두세요. 규칙을 바꾸거나 멈춰도 지난 기록은 남아요.'],
      ['달력 읽는 법', '왼쪽 얼굴은 그날 가장 많이 느낀 감정, 오른쪽 끝 얼굴은 시간상 가장 마지막 감정이에요. 둘이 같으면 하나만 보여요. 같은 횟수로 느낀 감정이 여럿이면 세 개까지 보여요(좁은 화면은 두 개). 칸의 색은 가장 많이 느낀 감정의 색이고, 다른 감정의 색이 구슬처럼 섞여요. 아래의 작은 그림은 그날의 목표이고, 달성하면 색이 칠해져요. 그날 목표를 모두 달성하면 오른쪽 위에 왕관이 붙어요.'],
      ['기상·취침 시간', '일어났을 때와 잠들기 전에 <b>+</b>에서 누르면 지금 시각이 저장돼요. 자정을 넘겨 누른 취침은 전날에 들어가요. 고칠 때는 날짜를 열고 0630, 2330처럼 숫자만 적어요. 통계에서 평균과 수면 시간을 볼 수 있어요. 필요 없으면 <b>더보기 → 기능</b>에서 숨기세요.'],
      ['+ 버튼', '화면 아래 가운데의 <b>+</b>는 빠르게 적을 때 써요. <b>기상</b>, <b>취침</b>이나 <b>감정</b>을 누르면 지금 시각으로 바로 저장돼요. 잘못 눌렀으면 아래에 뜨는 <b>취소</b>를 누르세요. 한 일과 자세한 이야기는 날짜를 열어 그 기록에 더해요. 자정이 지났어도 아직 취침을 누르지 않았으면 감정은 전날의 마지막 기록이 돼요.'],
      ['칸 접기', '하루 기록에서 <b>오늘 할 일</b>, <b>기상 · 취침</b> 같은 이름을 누르면 한 줄 요약으로 접혀요. 다시 누르면 펴지고, 접은 상태는 이 기기에 기억돼요.'],
      ['이벤트', '날짜를 열고 할 일 칸 아래의 <b>이벤트 + 추가</b>를 누르세요. 생일과 기념일은 해마다 나오게 할 수 있고, 여행처럼 여러 날이면 <b>끝나는 날</b>도 정하세요. 달력에서 날짜 숫자 위에 노란 형광펜 줄로 이어져요. 달력에서는 날짜 칸 오른쪽 위에 작은 그림으로 보여요.'],
      ['월경 · 배란 주기', '<b>더보기 → 기능</b>에서 켜면 할 일 칸 아래에 얇은 줄이 생겨요. 시작한 날에 <b>이날 시작</b>, 끝난 날에 <b>이날 끝</b>을 누르세요. 달력의 붉은 줄은 월경, 붉은 점선은 예상 월경, 연한 회색 줄은 배란기, 그 위의 진한 회색 점은 배란 예상일이에요. 배란 예상일은 다음 월경 예정일 14일 전, 배란기는 그 5일 전부터 3일 뒤까지로 계산해요. 주기는 기록으로 자동 계산하거나 직접 정할 수 있어요. 어림한 값이라 피임이나 진단에는 쓰지 마세요.'],
      ['이동하기', '화면을 옆으로 밀거나 &lt; &gt; 를 누르면 이전·다음으로 넘어가요. 키보드 ← → 도 돼요.'],
      ['다른 해의 오늘', '날짜 화면 맨 아래에서 다른 해 같은 날의 기록을 볼 수 있어요.'],
      ['통계 보기', '감정 이름을 누르면 그때 자주 적은 낱말과 기록이 나와요. 낱말을 누르면 그 낱말이 든 기록만 보여요.'],
      ['기록 지키기', '로그인하지 않고 쓸 때는 기록이 이 기기에만 있어요. 브라우저 데이터를 지우면 함께 사라지니 <b>더보기 → 데이터 백업</b>을 가끔 해 주세요.'],
    ].map(([t, b]) => `<section class="card"><h3>${t}</h3><p>${b}</p></section>`).join(''),
  },
  confirm: { title: o => o.title, body: o => `<p class="ask">${esc(o.text)}</p>`, foot: o => o.buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-act="answer" data-n="${i}">${esc(b.t)}</button>`).join('') },
};

// 목표 고르기, 요일, 횟수: 주간 목표와 반복 목표 창이 함께 씁니다.
const goalPicker = o => `<p class="lab">어떤 목표인가요?</p><div class="chips">${goals().map(g => `<button class="pick" aria-pressed="${o.goal === g.id}" data-act="planGoal" data-id="${g.id}">${goalSvg(g.icon)}${esc(g.name)}</button>`).join('')}<button class="pick new" data-act="open" data-v="goals">목록 관리</button></div>
  <label class="lab" for="pnote">자세한 내용 <small>(선택)</small></label><input id="pnote" data-bind="note" maxlength="200" value="${esc(o.note)}" placeholder="예: 7시에 일어나기">`;
const dayPicker = o => `<div class="days">${DOW.map((n, i) => `<button class="dayb" aria-pressed="${o.days.includes(i)}" aria-label="${n}요일" data-act="planDay" data-n="${i}">${n}</button>`).join('')}</div>`;
const countPicker = o => `<div class="days">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="dayb" aria-pressed="${o.n === n}" aria-label="${n}번" data-act="planCount" data-n="${n}">${n}</button>`).join('')}<span>번</span></div>`;

// 감정 고르는 판: 가운데 다이아몬드(무감정)를 네 영역이 감쌉니다.
// 가운데에 가까운 줄부터 1개, 2개, 3개, 3개…씩 두어 안쪽 모서리를 다이아몬드 자리로 비웁니다.
function emoBoard(o) {
  const btn = e => `<button data-act="${o.act || 'emoPick'}" data-id="${e.id}" ${o.act ? '' : `aria-pressed="${o.emos.includes(e.id)}"`}>${emoFace(e)}<span>${esc(e.name)}</span></button>`;
  const name = z => `<h4 style="color:${ZONES[z].ink}">${ZONES[z].name}</h4>`;
  const zone = z => {
    const list = emotions(z).map(btn), top = z === 'red' || z === 'yellow', caps = [];
    for (let room = 0; room < list.length; room += caps.at(-1)) caps.push(Math.min(caps.length + 1, 3));
    if (top) caps.reverse();
    const rows = caps.map(n => `<div>${list.splice(0, n).join('')}</div>`).join('');
    return `<section class="zone ${z}" style="background:${ZONES[z].bg}">${top ? name(z) + rows : rows + name(z)}</section>`;
  };
  // 다이아몬드에는 3개까지. 더 추가한 무감정 감정은 판 아래에 둡니다.
  const gray = emotions('gray').map(btn), more = gray.splice(3);
  return `<div class="board">${zone('red')}${zone('yellow')}<section class="gem"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="edge" d="M50 3L97 50 50 97 3 50Z"/><path style="fill:${ZONES.gray.bg};stroke:${ZONES.gray.bg}" d="M50 3L97 50 50 97 3 50Z"/></svg><div class="zone n${gray.length}">${name('gray')}<div>${gray.join('')}</div></div></section>${zone('blue')}${zone('green')}</div>${more.length ? `<div class="zone more"><div>${more.join('')}</div></div>` : ''}`;
}

let guard = false; // 휴대폰의 뒤로 가기 버튼으로 창을 닫기 위한 표시
function open(type, props = {}) {
  const o = { type, ...props, from: document.activeElement, el: document.createElement('div') };
  o.el.className = 'ov ' + (V[type].page ? 'page' : 'sheet') + (type === 'quick' ? ' quick' : '');
  o.el.setAttribute('role', 'dialog'); o.el.setAttribute('aria-modal', String(type !== 'quick')); o.el.tabIndex = -1;
  OV.push(o); $('#ov').append(o.el); draw(o); layer();
  o.el.focus({ preventScroll: true });
  if (!guard) { history.pushState({ mc: 1 }, ''); guard = true; }
  return o;
}
function close(o = OV.at(-1)) {
  if (!o) return;
  OV.splice(OV.indexOf(o), 1); o.el.remove(); layer();
  o.done?.(null);
  refresh();
  if (o.from?.isConnected) o.from.focus({ preventScroll: true }); else (OV.at(-1)?.el || $('#main')).focus({ preventScroll: true });
}
// + 창만 열려 있을 때는 아래 메뉴를 그대로 쓸 수 있습니다. + 를 다시 누르면 닫힙니다.
const quickOn = () => OV.length === 1 && OV[0].type === 'quick';
function layer() {
  const q = quickOn();
  $('#app').inert = OV.length > 0 && !q; $('#main').inert = q; document.body.classList.toggle('quick-on', q); $('.fab')?.setAttribute('aria-expanded', q);
  OV.forEach((o, i) => { o.el.inert = i < OV.length - 1; });
}
function draw(o) {
  const v = V[o.type], y = $('.ovb', o.el)?.scrollTop || 0;
  o.el.innerHTML = `<div class="panel"><header class="top">${v.page ? ib('back', 'left', '뒤로') : '<span></span>'}<h1>${esc(v.title(o))}</h1>${v.page ? '<span></span>' : ib('back', 'x', '닫기')}</header><div class="ovb">${v.body(o)}</div>${v.foot ? `<footer>${v.foot(o)}</footer>` : ''}</div>`;
  o.el.setAttribute('aria-label', v.title(o));
  $('.ovb', o.el).scrollTop = y;
}
// 작성하던 내용이 있으면 물어본 뒤 닫습니다.
async function tryClose() {
  const o = OV.at(-1);
  if (o?.touched && !await ask('저장하지 않고 닫을까요?', '작성하던 내용이 사라져요.', [{ t: '계속 쓰기', v: false, cls: 'sub' }, { t: '닫기', v: true, cls: 'del' }])) return;
  if (OV.includes(o)) close(o);
}
function ask(title, text, buttons) { return new Promise(done => open('confirm', { title, text, buttons, done })); }
let toastT;
// undo를 주면 옆에 취소 버튼이 붙습니다.
let undoFn = null;
function toast(t, undo) {
  const el = $('#toast'); el.innerHTML = esc(t) + (undo ? '<button data-act="undo">취소</button>' : ''); undoFn = undo || null;
  el.classList.toggle('act', !!undo); el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(hideToast, undo ? 5000 : 3200);
}
function hideToast() { undoFn = null; $('#toast').classList.remove('on', 'act'); }

/* ---------- 그리기 ---------- */
function refresh() {
  const main = $('#main');
  document.body.dataset.screen = S.screen;
  if (S.screen === 'app') {
    // 기상·취침 시각을 적는 중에는 다시 그리지 않습니다.
    if (!document.activeElement?.matches('#main [data-sleep]')) main.innerHTML = { cal: calPage, stat: statPage, store: storePage, more: morePage }[S.tab]();
    $('#tabs').innerHTML = tabBar();
  } else main.innerHTML = S.screen === 'login' ? loginPage() : '';
  // 글을 쓰고 있는 창은 다시 그리지 않습니다(한글 입력이 끊기지 않게).
  OV.forEach(o => { if (!(o.el.contains(document.activeElement) && document.activeElement.matches('input,textarea,select'))) draw(o); });
}

function loginPage() {
  const a = S.auth, m = a.mode;
  const title = { in: '로그인', up: '이메일로 가입', verify: '이메일 인증', forgot: '비밀번호 찾기', reset: '새 비밀번호 정하기', newpw: '새 비밀번호 정하기' }[m];
  const email = `<label class="lab" for="aemail">이메일</label><input id="aemail" name="email" type="email" autocomplete="email" required value="${esc(a.email)}">`;
  const pw = (l, ac) => `<label class="lab" for="apw">${l}</label><input id="apw" name="pw" type="password" autocomplete="${ac}" required ${ac === 'new-password' ? 'minlength="8" placeholder="8자 이상"' : ''}>`;
  const code = '<label class="lab" for="acode">메일로 받은 인증 번호</label><input id="acode" name="code" inputmode="numeric" autocomplete="one-time-code" required maxlength="12">';
  const link = (v, t) => `<button type="button" class="txt" data-act="authMode" data-v="${v}">${t}</button>`;
  const mail = MC_CONFIG.useMail, noMail = m === 'forgot' && !mail;
  return `<div class="login"><img class="logo" src="icons/logo.png" width="489" height="600" alt="Mind Calendar"><p class="lead">오늘의 마음을 색으로 남겨요</p>
    ${Cloud.ready() ? `<form id="auth" class="card"><h3>${title}</h3>
      ${m === 'in' ? email + pw('비밀번호', 'current-password') : m === 'up' ? email + pw('비밀번호', 'new-password') + (mail ? '' : '<p class="hint">비밀번호를 잊으면 다시 찾기 어려워요. 꼭 따로 적어 두세요.</p>') : noMail ? '<p>지금은 메일로 비밀번호를 찾을 수 없어요. 앱을 만든 사람에게 알려 주세요.</p><p class="hint">이미 로그인된 기기가 있다면 그 기기에서는 계속 쓸 수 있어요.</p>' : m === 'verify' ? `<p><b>${esc(a.email)}</b> 주소로 인증 메일을 보냈어요. 메일이 안 보이면 스팸함도 확인해 주세요.</p>
        <p class="hint">메일에 <b>링크</b>가 있으면 누른 뒤 여기로 돌아와 아래 버튼을 누르세요.</p><button type="button" class="btn" data-act="linkDone" ${a.busy ? 'disabled' : ''}>메일의 링크를 눌렀어요</button>
        <p class="hint">메일에 <b>번호</b>가 있으면 여기에 입력하세요.</p>${code}` : m === 'forgot' ? email : m === 'newpw' ? pw('새 비밀번호', 'new-password') : `<p><b>${esc(a.email)}</b> 주소로 메일을 보냈어요. 메일에 링크가 있으면 링크를 누르고, 번호가 있으면 아래에 입력하세요.</p>${code}${pw('새 비밀번호', 'new-password')}`}
      <p class="err" role="alert">${esc(a.err)}</p>${a.msg ? `<p class="hint" role="status">${esc(a.msg)}</p>` : ''}
      ${noMail ? '' : `<button class="btn" ${a.busy ? 'disabled' : ''}>${a.busy ? '잠시만요…' : { in: '로그인', up: mail ? '가입하고 인증 메일 받기' : '가입하기', verify: '번호로 인증하기', forgot: '비밀번호 찾기 메일 받기', reset: '비밀번호 바꾸기', newpw: '비밀번호 바꾸기' }[m]}</button>`}
      <div class="links">${m === 'in' ? link('up', '가입하기') + link('forgot', '비밀번호 찾기') : m === 'verify' ? '<button type="button" class="txt" data-act="resend">메일 다시 받기</button>' + link('in', '로그인하기') : link('in', '로그인으로 돌아가기')}</div></form>`
    : '<div class="card"><h3>로그인 준비 중</h3><p>아직 로그인 서버를 연결하지 않았어요. 먼저 이 기기에서 써 보고, 나중에 가입하면 기록을 계정으로 옮길 수 있어요.</p></div>'}
    <button class="btn sub" data-act="guest">로그인 없이 이 기기에서 쓰기</button></div>`;
}

async function submitAuth(f) {
  const a = S.auth, v = Object.fromEntries(new FormData(f)), m = a.mode;
  if (a.busy) return;
  if (v.email) a.email = v.email.trim();
  const code = (v.code || '').replace(/\s/g, '');
  Object.assign(a, { busy: true, err: '', msg: '' }); refresh();
  let inNow = false;
  try {
    if (m === 'in') { await Cloud.signIn(a.email, v.pw); inNow = true; }
    if (m === 'up') { if (await Cloud.signUp(a.email, v.pw) === 'in') inNow = true; else { a.mode = 'verify'; a.pw = v.pw; } }
    if (m === 'verify') { await Cloud.verify('signup', a.email, code); inNow = true; }
    if (m === 'newpw') { await Cloud.setPassword(v.pw, a.linkToken); a.linkToken = null; a.mode = 'in'; a.msg = '비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.'; }
    if (m === 'forgot') { await Cloud.recover(a.email); a.mode = 'reset'; }
    if (m === 'reset') {
      // 인증 번호는 한 번만 쓸 수 있으므로, 비밀번호 단계에서 실패하면 번호 확인은 건너뜁니다.
      if (a.verified !== a.email) { await Cloud.verify('recovery', a.email, code); a.verified = a.email; }
      await Cloud.setPassword(v.pw); a.verified = null; inNow = true;
    }
  } catch (e) { a.err = e.message; if (e.code === 'email_not_confirmed') { a.mode = 'verify'; a.pw = v.pw; } }
  a.busy = false;
  if (inNow) { a.pw = null; await enterAccount(true); } else refresh();
}

/* ---------- 버튼 동작 ---------- */
const top_ = () => OV.at(-1);
const touch = o => { o.touched = true; draw(o); };
const nextOrder = l => Math.max(-1, ...l.map(x => x.o)) + 1;
const removeAsk = (t, x) => ask(t, x, [{ t: '취소', v: false, cls: 'sub' }, { t: '삭제', v: true, cls: 'del' }]);
async function removeItem(id, title, text, inEditor) {
  const o = top_();
  if (!await removeAsk(title, text)) return;
  await Store.remove(id);
  if (inEditor) close(o); else refresh();
  toast('지웠어요.');
}
function moveCal(n) { S.date = S.view === 'month' ? addMonths(S.date.slice(0, 8) + '01', n) : addDays(S.date, S.view === 'week' ? 7 * n : n); refresh(); $('#main').scrollTop = 0; }

const A = {
  tab(b) { if (quickOn()) close(); S.tab = b.dataset.v; refresh(); $('#main').scrollTop = 0; },
  view(b) { S.view = b.dataset.v; const t = today(); if (S.view !== 'month' && S.date.slice(0, 7) === t.slice(0, 7)) S.date = t; refresh(); },
  move(b) { moveCal(+b.dataset.n); },
  goToday() { S.date = today(); refresh(); },
  day(b) { open('day', { date: b.dataset.date }); },
  dayMove(b) { top_().date = addDays(top_().date, +b.dataset.n); draw(top_()); },
  back: tryClose,
  answer(b) { const o = top_(), d = o.done; o.done = null; const v = o.buttons[+b.dataset.n].v; close(o); d(v); },
  open(b) { open(b.dataset.v); },
  guide() { GUIDE.forEach((_, i) => { new Image().src = `guide/${i + 1}.jpg`; }); open('guide', { i: 0 }); },
  guideMove(b) { const o = top_(), i = o.i + +b.dataset.n; if (!GUIDE[i]) return close(o); o.i = i; draw(o); $('.ovb', o.el).scrollTop = 0; $(`[data-act=guideMove][data-n="${b.dataset.n}"]`, o.el)?.focus({ preventScroll: true }); },

  week(b) { const d = b.dataset.date; open('week', { week: weekStart(d), date: d }); },
  planNew(b) { const d = b.dataset.date; open('plan', { week: weekStart(d), date: d, goal: null, note: '', mode: 'one', days: [dow(d)], n: 3, repeat: false }); },
  planEdit(b) {
    const p = planById(b.dataset.id), d = b.dataset.date;
    if (p?.rep) open('rule', { id: p.id, goal: p.goal, note: p.note, c: p.c, ...p.rep, days: p.rep.days.length ? p.rep.days : [dow(p.rep.start)], dates: p.rep.dates.length ? p.rep.dates : [+p.rep.start.slice(8)], n: p.rep.n || 3 });
    else if (p) open('plan', { ...p, date: d || p.week, mode: p.n ? 'count' : p.days.length === 7 ? 'all' : p.days.length === 1 && p.days[0] === dow(d || p.week) ? 'one' : 'days', days: p.days.length ? p.days : [dow(d || p.week)], n: p.n || 3, repeat: false });
  },
  async planCopy(b) { const w = b.dataset.week; await Store.save(plansOf(addDays(w, -7)).filter(p => !p.rep).map((p, i) => ({ id: uid('pl'), kind: 'plan', data: { week: w, goal: p.goal, note: p.note, n: p.n || 0, days: p.days, c: Date.now() + i } }))); refresh(); },
  planGoal(b) { const o = top_(); o.goal = b.dataset.id; touch(o); },
  planMode(b) { const o = top_(); o.mode = b.dataset.v; touch(o); },
  planRepeat(b) { const o = top_(); o.repeat = !!b.dataset.v; touch(o); },
  planDay(b) { const o = top_(), n = +b.dataset.n; o.days = o.days.includes(n) ? o.days.filter(x => x !== n) : [...o.days, n].sort(); touch(o); },
  planCount(b) { const o = top_(); o.n = +b.dataset.n; touch(o); },
  async planSave() {
    const o = top_(), days = o.mode === 'all' ? [0, 1, 2, 3, 4, 5, 6] : o.mode === 'days' ? o.days : o.mode === 'one' ? [dow(o.date)] : [], n = o.mode === 'count' ? o.n : 0;
    if (!o.goal) return toast('목표를 하나 골라 주세요.');
    if (!n && !days.length) return toast('요일을 하나 이상 골라 주세요.');
    if (o.saving) return;
    o.saving = true;
    try {
      if (o.repeat) await saveRule({ planId: o.id, goal: o.goal, note: o.note.trim(), rep: cleanRep({ f: n ? 'count' : days.length === 7 ? 'daily' : 'week', days, n, start: o.week }) });
      else await Store.put('plan', o.id || uid('pl'), { week: o.week, goal: o.goal, note: o.note.trim(), n, days, c: o.c || Date.now() });
    } catch { o.saving = false; return; }
    close(o);
  },
  // 주간 목표를 쓰다가 다른 반복을 고르면, 적은 내용을 그대로 들고 반복 창으로 옮깁니다.
  planToRule() {
    const o = top_(), f = o.mode === 'count' ? 'count' : o.mode === 'all' ? 'daily' : 'week';
    close(o);
    open('rule', { planId: o.id, goal: o.goal, note: o.note, f, days: o.mode === 'one' ? [dow(o.date)] : o.days, dates: [+o.date.slice(8)], n: o.n, start: o.id ? o.week : o.date, touched: true });
  },
  ruleNew() { const d = today(); open('rule', { goal: null, note: '', f: 'daily', days: [dow(d)], dates: [+d.slice(8)], n: 3, start: d }); },
  ruleFreq(b) { const o = top_(); o.f = b.dataset.v; touch(o); },
  ruleDate(b) { const o = top_(), n = +b.dataset.n; o.dates = o.dates.includes(n) ? o.dates.filter(x => x !== n) : [...o.dates, n]; touch(o); },
  async ruleSave() {
    const o = top_(), rep = cleanRep(o);
    if (!o.goal) return toast('목표를 하나 골라 주세요.');
    if (!rep) return toast(!validDate(o.start) ? '시작하는 날을 골라 주세요.' : usesDays(o.f) ? '요일을 하나 이상 골라 주세요.' : '날짜를 하나 이상 골라 주세요.');
    if (o.saving) return;
    o.saving = true;
    try { await saveRule({ id: o.id, planId: o.planId, goal: o.goal, note: o.note.trim(), c: o.c, rep }); } catch { o.saving = false; return; }
    close(o); toast('반복 목표를 저장했어요.');
  },
  // 삭제: 목록의 휴지통(data-id 있음)과 수정 창의 삭제 버튼이 함께 씁니다.
  async planDel(b) {
    const o = top_(), id = b.dataset.id || o.id, p = planById(id);
    if (!p) return;
    const name = goal(p.goal).name;
    if (!p.rep) return removeItem(id, `'${name}' 목표를 지울까요?`, `${labelWeek(p.week)} 주에서만 지워져요. 이 주에 체크한 기록도 통계에서 빠져요.`, !b.dataset.id);
    const how = await ask(`'${name}' 반복을 멈출까요?`, `${repText(p.rep)} 반복하는 목표예요. '앞으로 멈추기'는 지난 기록을 남겨 두고${p.rep.n ? ' 다음 주부터' : ''} 더 나오지 않게 해요. '모두 삭제'는 지난 날의 달성 기록도 달력과 통계에서 빼요.`,
      [{ t: '취소', v: null, cls: 'sub' }, { t: '모두 삭제', v: 'all', cls: 'del' }, { t: '앞으로 멈추기', v: 'stop' }]);
    if (!how) return;
    if (how === 'all') await Store.remove(id); else await stopRule(p);
    if (!b.dataset.id) close(o); else refresh();
    toast(how === 'all' ? '지웠어요.' : '반복을 멈췄어요.');
  },
  async toggle(b) { const { id, date } = b.dataset; await Store.put('check', checkId(id, date), { done: !isDone(id, date) }); refresh(); $(`[data-act=toggle][data-id="${id}"]`, top_()?.el || $('#main'))?.focus({ preventScroll: true }); },
  async ampm(b) {
    const { v, date } = b.dataset, t = sleepAt(v, date);
    if (!t) return;
    const n = `${pad((+t.slice(0, 2) + 12) % 24)}:${t.slice(3)}`;
    await setSleep(v, date, n);
    b.previousElementSibling.querySelector('input').value = n; b.innerHTML = ampmText(n);
  },
  fold(b) {
    const k = b.dataset.v, f = folds();
    document.activeElement?.blur?.();   // 적던 시각을 먼저 저장
    f[k] = !f[k]; localStorage.setItem('mc_fold', JSON.stringify(f));
    refresh(); $(`[data-act=fold][data-v="${k}"]`, top_()?.el || $('#main'))?.focus({ preventScroll: true });
  },
  evNew(b) { open('event', { name: '', icon: 'cake', date: b.dataset.date, year: true }); },
  evEdit(b) { const p = Store.live('plan').find(x => x.id === b.dataset.id); if (p?.ev) open('event', { id: p.id, c: p.c, ...p.ev, picked: true }); },
  evIcon(b) { const o = top_(); o.icon = b.dataset.v; if (!o.picked) o.year = !!EVENT_ICONS[o.icon][2]; touch(o); },
  evYear(b) { const o = top_(); o.year = !!b.dataset.v; o.picked = true; touch(o); },
  async evSave() {
    const o = top_(), ev = cleanEvent({ ...o, name: o.name.trim() || EVENT_ICONS[evKey(o.icon)][0] });
    if (!ev) return toast('시작하는 날을 골라 주세요.');
    if (o.end && o.end < o.date) return toast('끝나는 날이 시작하는 날보다 빨라요.');
    if (o.end && o.end > o.date && !ev.end) return toast(`기간은 ${EVENT_MAX}일까지 정할 수 있어요.`);
    if (o.saving) return;
    o.saving = true;
    try { await Store.put('plan', o.id || uid('ev'), { ev, c: o.c || Date.now() }); } catch { o.saving = false; return; }
    close(o);
  },
  async evDel() { const o = top_(); await removeItem(o.id, '이 이벤트를 지울까요?', o.year ? '해마다 나오던 이벤트가 지난 해와 앞으로의 달력에서 모두 사라져요.' : '달력에서 사라져요.', true); },
  async pdMark(b) {
    const d = b.dataset.date, a = periodAct(d);
    if (!a) return;
    if (a.act === 'start') { await startPeriod(d); toast(`시작을 표시했어요. 끝난 날에 '이날 끝'을 눌러 주세요.`); }
    else await savePeriod(a.p.id, a.p.start, d);
    refresh();
  },
  pdEdit(b) { const p = periodList().find(x => x.id === b.dataset.id); if (p) open('period', { ...p }); },
  async pdSave() {
    const o = top_(), p = cleanPeriod(o);
    if (!p || daysBetween(p.start, p.end) >= BLEED[1]) return toast(`시작한 날부터 끝난 날까지 ${BLEED[1]}일 안으로 골라 주세요.`);
    if (periodList().some(x => x.id !== o.id && x.start <= p.end && x.end >= p.start)) return toast('다른 월경 기록과 날짜가 겹쳐요.');
    await savePeriod(o.id, p.start, p.end); close(o);
  },
  async pdDel() { const o = top_(); await removeItem(o.id, '이 월경 기록을 지울까요?', `${labelDate(o.start)}에 시작한 기록이에요. 예정일도 다시 계산돼요.`, true); },
  pdSet() { open('periodSet', { ...periodSet() }); },
  pdAuto() { const o = top_(); o.auto = !o.auto; touch(o); },
  async pdSetSave() {
    const o = top_(), cycle = inRange(+o.cycle, CYCLE, 0), days = inRange(+o.days, BLEED, 0);
    if (!cycle || !days) return toast(`주기는 ${CYCLE.join('~')}일, 기간은 ${BLEED.join('~')}일 사이로 적어 주세요.`);
    await Store.put('plan', 'set_period', { pset: { cycle, days, auto: o.auto }, c: 0 }); close(o);
  },
  async featShow(b) { const k = b.dataset.v, on = featOn(k); await (k === 'period' ? Store.put('check', 'set_show_period', { done: !on }) : Store.put('check', 'set_hide_' + k, { done: on })); refresh(); $(`[data-act=featShow][data-v="${k}"]`, top_()?.el)?.focus({ preventScroll: true }); },
  quick(b) { if (quickOn()) return close(); hideToast(); open('quick', { date: b.dataset.date || moodDate() }); },
  async undo() { const f = undoFn; hideToast(); if (f) { await f(); refresh(); toast('취소했어요.'); } },
  // 감정을 누르면 지금 시각으로 바로 저장합니다. 다른 날을 보고 있으면 시간을 고를 수 있게 기록 창을 엽니다.
  async quickMood(b) {
    const { date } = top_(), e = emo(b.dataset.id), time = nowTime();
    close();
    if (date !== today() && date !== moodDate()) { A.newEntry({ dataset: { date } }); top_().emos = [e.id]; return touch(top_()); }
    const id = uid('en'), x = { date, time, text: '', emos: [e.id], acts: [], c: Date.now() };
    if (time < NIGHT) x.nx = isNext(x);
    await Store.put('entry', id, x); refresh();
    toast(`${labelDate(date)} ${entryTime(x)} ${e.name}`, () => Store.remove(id));
  },
  async quickGo(b) {
    const { date } = top_(), k = b.dataset.v;
    close();
    const t = nowTime(), d = sleepDate(k, today(), t), old = sleepAt(k, d), name = SLEEP[k][1];
    if (date !== today() && date !== moodDate() && date !== d) return open('sleepOne', { k, date, t: sleepAt(k, date) });
    if (old && old !== t && !await ask(`${name} 시간을 바꿀까요?`, `${labelDate(d)} ${name}: ${clockText(old)} → ${clockText(t)}`, [{ t: '그대로 두기', v: false, cls: 'sub' }, { t: '바꾸기', v: true }])) return;
    await setSleep(k, d, t); refresh(); toast(`${labelDate(d)} ${name} ${clockText(t)}`, () => setSleep(k, d, old));
  },
  async sleepSave() {
    const o = top_();
    if (!o.t) return toast('시간을 골라 주세요.');
    await setSleep(o.k, o.date, o.t); close(o); toast(`${labelDate(o.date)} ${SLEEP[o.k][1]} ${clockText(o.t)}`);
  },
  newEntry(b) { open('entry', { date: b.dataset.date, time: nowTime(), text: '', emos: [], acts: [] }); },
  entryEdit(b) { const e = Store.live('entry').find(x => x.id === b.dataset.id); if (e) open('entry', { ...e, emos: [...e.emos], acts: [...(e.acts || [])] }); },
  actPick(b) { const o = top_(), id = b.dataset.id; o.acts = o.acts.includes(id) ? o.acts.filter(x => x !== id) : [...o.acts, id]; touch(o); },
  emoPick(b) { const o = top_(), id = b.dataset.id; o.emos = o.emos.includes(id) ? o.emos.filter(x => x !== id) : [...o.emos, id]; touch(o); },
  entryNext(b) { const o = top_(); o.nx = !!b.dataset.v; touch(o); },
  async entrySave() {
    const o = top_();
    if (!o.text.trim() && !o.emos.length && !o.acts.length) return toast('행동이나 감정을 고르거나 상황을 적어 주세요.');
    if (o.saving) return;
    o.saving = true;
    try { const e = { date: o.date, time: o.time || nowTime(), text: o.text.trim(), emos: o.emos, acts: o.acts, c: o.c || Date.now() }; if (e.time < NIGHT) e.nx = isNext({ ...e, nx: o.nx }); await Store.put('entry', o.id || uid('en'), e); } catch { o.saving = false; return; }
    navigator.storage?.persist?.().catch(() => {});
    close(o);
  },
  async entryDel(b) {
    const id = b.dataset.id || top_().id, e = Store.live('entry').find(x => x.id === id);
    if (e) await removeItem(id, '이 기록을 지울까요?', `${labelDate(e.date)} ${entryTime(e)}의 행동과 감정 기록이에요. 지운 기록은 백업 파일이 있어야 되살릴 수 있어요.`, !b.dataset.id);
  },

  emoNew(b) { const z = b.dataset.v; open('emoEdit', { name: '', zone: z, color: PALETTE[z][0], face: (z === 'gray' ? 'n' : z[0]) + 1 }); },
  emoEdit(b) { const e = emo(b.dataset.id); if (e) open('emoEdit', e); },
  emoZone(b) { const o = top_(), z = b.dataset.v, i = PALETTE[o.zone].indexOf(o.color); if (i >= 0) o.color = PALETTE[z][i % PALETTE[z].length]; o.zone = z; touch(o); },
  emoColor(b) { const o = top_(); o.color = b.dataset.v; touch(o); },
  emoFace(b) { const o = top_(); o.face = b.dataset.v; touch(o); },
  async emoSave() {
    const o = top_(), name = o.name.trim();
    if (!name) return toast('감정 이름을 적어 주세요.');
    const moved = !o.id || emo(o.id).zone !== o.zone;
    await Store.put('emotion', o.id || uid('emo'), { name, zone: o.zone, color: safeColor(o.color), face: o.face, o: moved ? nextOrder(emotions(o.zone)) : o.o });
    close(o);
  },
  async emoDel() { const o = top_(); if (await removeAsk(`'${o.name}' 감정을 지울까요?`, '고르는 목록에서만 사라지고, 이미 남긴 기록에는 그대로 보여요.')) { await Store.remove(o.id); close(o); } },

  goalNew() { open('goalEdit', { name: '', icon: 'flag' }); },
  goalEdit(b) { const g = goal(b.dataset.id); open('goalEdit', { ...g, icon: goalKey(g.icon) }); },
  goalIcon(b) { const o = top_(); o.icon = b.dataset.v; touch(o); },
  async goalMove(b) {
    const { id, n } = b.dataset, l = goals(), i = l.findIndex(g => g.id === id), j = i + +n;
    if (i < 0 || !l[j]) return;
    [l[i], l[j]] = [l[j], l[i]];
    // 순서 번호가 달라진 목표만 저장합니다.
    await Store.save(l.map(({ id, ...data }, o) => ({ id, kind: 'goal', data: { ...data, o }, same: data.o === o })).filter(x => !x.same));
    refresh();
    const at = m => $(`[data-act=goalMove][data-id="${id}"][data-n="${m}"]:not(:disabled)`, top_()?.el);
    (at(n) || at(-n))?.focus({ preventScroll: true });
  },
  async goalSave() {
    const o = top_(), name = o.name.trim();
    if (!name) return toast('목표 이름을 적어 주세요.');
    await Store.put('goal', o.id || uid('goal'), { name, icon: goalKey(o.icon), o: o.id ? o.o : nextOrder(goals()) });
    close(o);
  },
  async goalDel() { const o = top_(); if (await removeAsk(`'${o.name}' 목표를 지울까요?`, '리스트에서만 사라지고, 지난 목표와 통계는 남아요.')) { await Store.remove(o.id); close(o); } },

  statKind(b) { Object.assign(S.stat, { kind: b.dataset.v, open: null, word: null, tip: null }); refresh(); },
  statMove(b) { const s = S.stat, n = +b.dataset.n; Object.assign(s, { date: s.kind === 'week' ? addDays(s.date, 7 * n) : addMonths(s.date.slice(0, 8) + '01', s.kind === 'year' ? 12 * n : n), open: null, word: null, tip: null }); refresh(); },
  statOpen(b) { const s = S.stat; s.open = s.open === b.dataset.id ? null : b.dataset.id; s.word = null; refresh(); },
  statWord(b) { const s = S.stat; s.word = s.word === b.dataset.v ? null : b.dataset.v; refresh(); },
  tip(b) { const own = b.closest('.tchart'); if (own) { const p = $('.tip', own); p.textContent = b.dataset.tip; p.classList.add('on'); return; } S.stat.tip = b.dataset.tip; $('#tip').textContent = b.dataset.tip; },

  async guest() { const first = !localStorage.getItem('mc_guest'); await Store.open('guest'); localStorage.setItem('mc_guest', '1'); S.screen = 'app'; refresh(); if (first) firstGuide(); },
  toLogin() { while (OV.length) close(); Object.assign(S.auth, { mode: 'in', err: '', msg: '' }); S.screen = 'login'; refresh(); },
  authMode(b) { Object.assign(S.auth, { mode: b.dataset.v, err: '', msg: '', verified: null, pw: null, linkToken: null }); refresh(); },
  // 인증 메일의 링크를 누른 뒤: 방금 적은 비밀번호로 바로 로그인합니다(비밀번호는 이 화면에 있는 동안만 기억).
  async linkDone() {
    const a = S.auth;
    if (!a.pw) { a.mode = 'in'; a.msg = '인증을 마쳤다면 로그인해 주세요.'; return refresh(); }
    Object.assign(a, { busy: true, err: '', msg: '' }); refresh();
    try { await Cloud.signIn(a.email, a.pw); } catch (e) { a.err = e.code === 'email_not_confirmed' ? '아직 인증이 확인되지 않았어요. 메일의 링크를 눌렀는지 확인해 주세요.' : e.message; a.busy = false; return refresh(); }
    a.busy = false; a.pw = null;
    await enterAccount(true);
  },
  async resend() { const a = S.auth; a.err = a.msg = ''; try { await Cloud.resend(a.email); a.msg = '메일을 다시 보냈어요.'; } catch (e) { a.err = e.message; } refresh(); },
  syncNow() { if (Cloud.state === 'auth') A.toLogin(); else Cloud.sync(); },
  async logout() {
    await Cloud.sync();
    const left = Store.dirty().length;
    if (!await ask('로그아웃할까요?', left ? `아직 서버에 올리지 못한 변경 ${left}개가 있어요. 이 기기에는 남아 있고, 다시 로그인하면 올라가요.` : '다음에 쓸 때 다시 로그인해야 해요.', [{ t: '취소', v: false, cls: 'sub' }, { t: '로그아웃', v: true, cls: 'del' }])) return;
    localStorage.removeItem('mc_guest');
    await Cloud.signOut();
    A.toLogin();
  },

  async export() {
    const name = `마음캘린더_백업_${today()}.json`, file = new File([JSON.stringify(makeBackup())], name, { type: 'application/json' });
    // 아이폰·안드로이드는 공유 창에서 "파일에 저장"을 고르는 방식이 가장 확실합니다.
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast('백업 파일을 만들었어요. 다운로드 폴더를 확인해 주세요.');
  },
  importPick() { $('#importFile').click(); },
};

async function importFile(file) {
  try {
    const b = readBackup(await file.text()), n = b.items.filter(i => i.kind === 'entry' && !i.deleted).length;
    const when = Number.isFinite(Date.parse(b.exportedAt)) ? new Date(b.exportedAt).toLocaleString('ko-KR') + '에 만든 백업이에요. ' : '';
    const mode = await ask('어떻게 불러올까요?', `${when}기록 ${n}개가 들어 있어요.${b.bad ? ` 읽을 수 없는 항목 ${b.bad}개는 건너뛰어요.` : ''} '합치기'는 지금 기록에 더하고, '되돌리기'는 백업 이후에 쓴 기록을 지워요.`,
      [{ t: '취소', v: null, cls: 'sub' }, { t: '되돌리기', v: 'replace', cls: 'del' }, { t: '합치기', v: 'merge' }]);
    if (!mode) return;
    await restoreBackup(b.items, mode); refresh(); toast('백업을 불러왔어요.');
  } catch (e) { toast(e.message); }
}

/* ---------- 입력 받기 ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'), typing = document.activeElement;
  // 시각을 적다가 다른 버튼을 누르면 먼저 저장합니다(아이폰은 버튼을 눌러도 입력 칸이 그대로 있음).
  if (typing?.matches('[data-sleep]') && typing !== e.target) typing.blur();
  if (b) { Promise.resolve(A[b.dataset.act](b)).catch(err => { console.error(err); toast('문제가 생겼어요. 다시 시도해 주세요.'); }); return; }
  if (e.target.classList.contains('sheet')) tryClose();
});
document.addEventListener('input', e => {
  const o = top_(), t = e.target;
  if (t.dataset.sleep) {
    const n = t.value.replace(/\D/g, '').slice(0, 4);
    if (n.length === 4 && readTime(n) && e.inputType !== 'deleteContentBackward') { t.value = readTime(n); keepSleep(t); }
  }
  if (o && t.dataset.bind) { o[t.dataset.bind] = t.value; o.touched = true; }
  if (o && 'color' in t.dataset) { o.color = t.value; o.touched = true; $('.preview', o.el).innerHTML = faceSvg(o.face, o.color, 96); }
});
// 적은 시각을 저장하고 옆의 오전/오후 글자만 고칩니다. 비우면 지우고, 시각이 아니면 이전 값으로 돌립니다.
function keepSleep(t) {
  const { sleep: k, date } = t.dataset, v = readTime(t.value), now = sleepAt(k, date);
  if (!v && t.value.trim()) { toast('시각을 다시 확인해 주세요. 예: 0630, 2330'); t.value = now; return; }
  t.value = v;
  const b = t.closest('label').nextElementSibling;
  b.hidden = !v; b.innerHTML = v ? ampmText(v) : '';
  if (v !== now) setSleep(k, date, v).catch(() => {});
}
document.addEventListener('change', e => {
  if (e.target.dataset.sleep) keepSleep(e.target);
  if ('redraw' in e.target.dataset) draw(top_());
  if (e.target.id === 'importFile' && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ''; importFile(f); }
  if ('color' in e.target.dataset) { e.target.blur(); draw(top_()); }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'auth') submitAuth(e.target); });
document.addEventListener('input', e => { if (e.target.id === 'etime') { const d = $('.dawn', top_().el); if (d) d.hidden = !(e.target.value && e.target.value < NIGHT); } });
document.addEventListener('pointerover', e => { const b = e.target.closest?.('[data-tip]'); if (b && e.pointerType === 'mouse') A.tip(b); });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset?.sleep) e.target.blur();
  if (e.key === 'Escape' && OV.length && !e.isComposing) { e.preventDefault(); tryClose(); }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.matches('input,textarea,select') && !e.altKey && !e.ctrlKey && !e.metaKey) slide(e.key === 'ArrowLeft' ? -1 : 1);
});
function slide(n) {
  if (S.screen !== 'app') return;
  const o = top_(), b = { dataset: { n } };
  if (o) { if (o.type === 'day') A.dayMove(b); else if (o.type === 'guide' && GUIDE[o.i + n]) A.guideMove(b); } else if (S.tab === 'cal') moveCal(n); else if (S.tab === 'stat') A.statMove(b);
}
let sw = null;
document.addEventListener('touchstart', e => { sw = e.touches.length === 1 && !e.target.closest('input,textarea,select') ? [e.touches[0].clientX, e.touches[0].clientY, Date.now()] : null; }, { passive: true });
document.addEventListener('touchend', e => {
  if (!sw) return;
  const dx = e.changedTouches[0].clientX - sw[0], dy = e.changedTouches[0].clientY - sw[1], quick = Date.now() - sw[2] < 800;
  sw = null;
  if (quick && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) slide(dx < 0 ? 1 : -1);
}, { passive: true });
addEventListener('popstate', () => { guard = false; if (OV.length) { history.pushState({ mc: 1 }, ''); guard = true; tryClose(); } });

/* ---------- 시작 ---------- */
async function enterAccount(fresh) {
  await Store.open(Cloud.session.uid);
  S.screen = 'app'; S.tab = 'cal'; refresh();
  if (fresh) await offerGuestMove();
  Cloud.sync();
  if (fresh) firstGuide();
}
// 로그인 없이 쓰던 기록이 있으면 계정으로 옮길지 물어봅니다.
async function offerGuestMove() {
  const key = 'mc_guest_moved_' + Cloud.session.uid;
  if (!localStorage.getItem('mc_guest') || localStorage.getItem(key)) return;
  const db = await openDb('mindcal_guest'), rows = (await idb(db.transaction('items').objectStore('items').getAll())).map(cleanItem).filter(Boolean);
  db.close();
  const n = rows.filter(i => i.kind === 'entry' && !i.deleted).length;
  if (!rows.length) return;
  if (await ask('이 기기의 기록을 옮길까요?', `로그인 전에 남긴 기록 ${n}개와 목표, 감정 설정을 이 계정에 더해요.`, [{ t: '나중에', v: false, cls: 'sub' }, { t: '옮기기', v: true }])) {
    await Cloud.sync();                       // 서버의 최신 내용을 먼저 받은 뒤 합칩니다.
    await restoreBackup(rows, 'merge');
    localStorage.setItem(key, '1'); refresh(); toast('기록을 계정으로 옮겼어요.');
  }
}
async function boot() {
  Store.onChange = () => Cloud.schedule();
  Store.onError = () => toast('기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.');
  Cloud.onState = () => { const o = top_(); if (o?.type === 'account') draw(o); };
  Cloud.onPulled = refresh;
  // 메일의 링크로 돌아온 경우. 주소에 붙은 값은 바로 지웁니다.
  let fromMail = false;
  if (/access_token=|error_description=/.test(location.hash)) {
    fromMail = !Cloud.load();
    const h = new URLSearchParams(location.hash.slice(1)), au = S.auth;
    history.replaceState(null, '', location.pathname);
    if (h.get('error_description')) au.err = '메일의 링크가 만료되었거나 이미 사용되었어요. 메일을 다시 받아 주세요.';
    else if (h.get('type') === 'recovery') { fromMail = true; au.mode = 'newpw'; au.linkToken = h.get('access_token'); }
    else au.msg = '이메일 인증이 끝났어요. 이제 로그인할 수 있어요.';
  }
  if (fromMail && Cloud.ready()) { S.screen = 'login'; refresh(); return; }
  if (Cloud.ready() && Cloud.load()) await enterAccount(false);
  else if (localStorage.getItem('mc_guest')) await A.guest();
  else { S.screen = 'login'; refresh(); }
}
/* ---------- 자동 업데이트: 서버에 올라온 버전 번호가 다르면 새로 엽니다 ---------- */
async function checkUpdate() {
  if (!location.protocol.startsWith('http') || !navigator.onLine) return;
  try {
    const v = (await (await fetch('js/version.js', { cache: 'no-store' })).text()).match(/MC_VERSION = '([\w.-]+)'/)?.[1];
    const [tried, at] = (sessionStorage.getItem('mc_reload') || '').split('|');
    if (!v || v === MC_VERSION || (tried === v && Date.now() - at < 5 * 60000)) return;   // 실패했으면 5분 뒤에 다시
    // 쓰는 중이면 건드리지 않고 다음 확인 때 바꿉니다.
    if (OV.length || document.activeElement?.matches('input,textarea,select')) return;
    // 브라우저가 보관해 둔 예전 파일로 열리지 않도록, 화면에 쓰는 파일을 모두 새로 받은 뒤 다시 엽니다.
    const files = ['./', ...[...document.querySelectorAll('script[src],link[rel=stylesheet],link[rel=manifest]')].map(x => x.src || x.href)];
    const got = await Promise.all(files.map(f => fetch(f, { cache: 'reload' })));
    if (got.some(x => !x.ok) || OV.length || document.activeElement?.matches('input,textarea,select')) return;
    sessionStorage.setItem('mc_reload', v + '|' + Date.now());
    location.reload();
  } catch { /* 다음에 다시 확인 */ }
}
function noticeUpdate() {
  const old = localStorage.getItem('mc_version');
  localStorage.setItem('mc_version', MC_VERSION);
  if (old && old !== MC_VERSION) toast(`새 버전 ${MC_VERSION}으로 업데이트했어요.`);
}
setInterval(() => { if (!document.hidden) checkUpdate(); }, 10 * 60000);
addEventListener('online', () => Cloud.sync());
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || S.screen !== 'app') return;
  await Store.reload();
  if (S.seenToday !== today()) { S.seenToday = today(); S.date = today(); }
  refresh(); Cloud.sync(); checkUpdate();
});
setInterval(() => { if (!document.hidden) Cloud.sync(); }, 60000);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));
boot().then(noticeUpdate).then(checkUpdate).catch(e => { console.error(e); $('#main').innerHTML = '<div class="login"><h1>앱을 열지 못했어요</h1><p>브라우저의 비공개 모드이거나 저장 공간이 막혀 있을 수 있어요. 일반 창에서 다시 열어 주세요.</p></div>'; document.body.dataset.screen = 'login'; });
