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
  edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>',
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const emoFace = (e, size) => faceSvg(e.face, e.color, size);
const ib = (act, name, label, attrs = '') => `<button class="ib" data-act="${act}" aria-label="${label}" title="${label}" ${attrs}>${icon(name)}</button>`;
const labelDate = s => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`; };
const labelFull = s => `${s.slice(0, 4)}년 ${labelDate(s)}`;
const labelWeek = s => { const a = weekStart(s), b = addDays(a, 6); return `${+a.slice(5, 7)}월 ${+a.slice(8)}일 ~ ${+b.slice(5, 7)}월 ${+b.slice(8)}일`; };
const dayText = p => p.days.length === 7 ? '매일' : p.days.map(d => DOW[d]).join('·');

// 그날의 목표 이름. 앞의 동그라미가 달성하면 칠해집니다.
function goalMarks(todos) {
  if (!todos.length) return '';
  return `<span class="marks">${todos.map(t => `<span class="${t.done ? 'on' : ''}"><i></i>${esc(goal(t.goal).name)}</span>`).join('')}</span>`;
}
// 달력 칸에는 그림만. 달성하면 색이 칠해집니다.
const goalDots = todos => todos.length ? `<span class="gdots">${todos.map(t => `<span class="${t.done ? 'on' : ''}">${goalSvg(goal(t.goal).icon)}</span>`).join('')}</span>` : '';
const CROWN = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 18.500L2.500 7.500l5.200 4L12 4.500l4.300 7 5.200-4-1 11z"/></svg>';
// 기록 수, 목표 달성 횟수, 많이 느낀 감정 요약 (달력·주·일 공통)
function sumBar(from, to, extra = '') {
  const list = entriesIn(from, to), gs = goalStats(from, to), top = emotionStats(list)[0];
  const total = gs.reduce((a, g) => a + g.total, 0), done = gs.reduce((a, g) => a + g.done, 0);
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
    ${S.view === 'month' ? monthView(d) : S.view === 'week' ? weekView(d) : `<div class="pad">${dayContent(d)}</div>`}
    <button class="fab" data-act="newEntry" data-date="${S.view === 'day' ? d : today()}" aria-label="${S.view === 'day' ? '이 날' : '오늘'} 기록 추가">${icon('plus')}</button>`;
}

function monthView(date) {
  const [from, to] = rangeOf('month', date);
  let rows = '';
  for (let w = weekStart(from); w <= to; w = addDays(w, 7)) {
    const plans = plansOf(w), won = weekCleared(w);
    rows += `<button class="goalcell${won ? ' won' : ''}" data-act="week" data-date="${w}" aria-label="${labelWeek(w)} 주간 목표 ${plans.length}개${won ? ', 모두 달성' : ''}">
      ${won ? CROWN : ''}${plans.length ? plans.slice(0, 3).map(p => { const g = goal(p.goal); return `<span class="gname">${goalSvg(g.icon)}<b>${esc(g.name)}</b></span>`; }).join('') + (plans.length > 3 ? `<span class="more">+${plans.length - 3}</span>` : '') : `<span class="add">${icon('plus')}</span>`}</button>`;
    for (let i = 0; i < 7; i++) {
      const d = addDays(w, i), m = mainEmotion(d), todos = todosOf(d), out = d < from || d > to;
      const say = [labelDate(d), m && '주요 감정 ' + m.name, todos.length && `목표 ${todos.length}개 중 ${todos.filter(t => t.done).length}개 완료`].filter(Boolean).join(', ');
      rows += `<button class="cell d${i}${out ? ' out' : ''}${d === today() ? ' now' : ''}" data-act="day" data-date="${d}" aria-label="${esc(say)}"${m ? ` style="--c:${safeColor(m.color)}"` : ''}>
        <span class="num">${+d.slice(8)}</span><span class="mid">${m ? emoFace(m) : ''}</span>${goalDots(todos)}</button>`;
    }
  }
  return `<div class="grid head"><span class="gh">목표</span>${DOW.map((n, i) => `<span class="d${i}">${n}</span>`).join('')}</div><div class="grid body">${rows}</div>`;
}

function weekGoalCard(w) {
  const plans = plansOf(w), prev = plansOf(addDays(w, -7));
  return `<section class="card"><div class="row"><h3>이 주의 목표</h3><button class="txt" data-act="planNew" data-week="${w}">+ 목표 추가</button></div>
    ${plans.length ? plans.map(p => {
      const g = goal(p.goal), n = p.days.filter(d => isDone(p.id, addDays(p.week, d))).length;
      return `<div class="delrow"><button class="item" data-act="planEdit" data-id="${p.id}"><span class="gi">${goalSvg(g.icon)}</span><span class="grow"><b>${esc(g.name)}</b>${p.note ? `<span>${esc(p.note)}</span>` : ''}<small>${dayText(p)}</small></span><span class="cnt">${n}/${p.days.length}</span></button>${ib('planDel', 'trash', `${esc(g.name)} 목표 삭제`, `data-id="${p.id}"`)}</div>`;
    }).join('') : `<p class="empty">아직 정한 목표가 없어요.</p>${prev.length ? `<button class="btn sub" data-act="planCopy" data-week="${w}">지난주 목표 그대로 가져오기</button>` : ''}`}</section>`;
}

function weekView(date) {
  const w = weekStart(date);
  return `<div class="pad">${weekGoalCard(w)}${[0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = addDays(w, i), es = entriesOf(d), hours = new Map();
    for (const e of es) for (const x of e.emos.map(emo).filter(Boolean)) { const h = toHour(e.time); hours.set(h, [...(hours.get(h) || []), x]); }
    const slots = [...hours].sort((a, b) => a[0] < b[0] ? -1 : 1);
    const say = [labelDate(d), ...slots.map(([h, l]) => `${hourText(h)} ${l.map(x => x.name).join(' ')}`)].join(', ');
    return `<button class="wday${d === today() ? ' now' : ''}" data-act="day" data-date="${d}" aria-label="${esc(say)}">
      <span class="wd d${i}"><small>${DOW[i]}</small><b>${+d.slice(8)}</b></span>
      <span class="slots">${slots.map(([h, l]) => `<span class="slot"><small>${hourText(h)}</small><span>${l.map(x => emoFace(x, 32)).join('')}</span></span>`).join('') || `<small>${es.length ? '감정 없이 쓴 기록만 있어요' : '기록 없음'}</small>`}</span>${goalMarks(todosOf(d))}</button>`;
  }).join('')}</div>`;
}

const emoChips = ids => ids.map(emo).filter(Boolean).map(e => `<span class="echip" style="--c:${safeColor(e.color)}">${emoFace(e, 22)}${esc(e.name)}</span>`).join('');

function dayContent(d) {
  const todos = todosOf(d), es = entriesOf(d), past = otherYears(d);
  return `<section class="card"><div class="row"><h3>${d === today() ? '오늘 할 일' : '이날 할 일'}</h3><button class="txt" data-act="week" data-date="${weekStart(d)}">주간 목표</button></div>
    ${todos.length ? todos.map(t => { const g = goal(t.goal); return `<button class="todo" role="checkbox" aria-checked="${t.done}" data-act="toggle" data-id="${t.id}" data-date="${d}"><span class="box">${icon('check')}</span><span class="gi">${goalSvg(g.icon)}</span><span class="grow"><b>${esc(g.name)}</b>${t.note ? `<span>${esc(t.note)}</span>` : ''}</span></button>`; }).join('')
      : '<p class="empty">정해 둔 목표가 없어요.</p>'}</section>
    <section class="card"><h3>나의 행동과 감정</h3>
    ${es.map(e => `<div class="delrow"><button class="entry" data-act="entryEdit" data-id="${e.id}"><time>${hourText(e.time)}</time><span class="grow">${e.text ? `<span class="body">${esc(e.text)}</span>` : ''}<span class="chips">${emoChips(e.emos)}</span></span></button>${ib('entryDel', 'trash', `${hourText(e.time)} 기록 삭제`, `data-id="${e.id}"`)}</div>`).join('') || '<p class="empty">아직 기록이 없어요. 지금 어떤 일이 있었나요?</p>'}
    <button class="addline" data-act="newEntry" data-date="${d}">${icon('plus')} 기록 추가</button></section>
    <section class="card"><h3>다른 해의 ${+d.slice(5, 7)}월 ${+d.slice(8)}일</h3>
    ${past.map(p => { const m = mainEmotion(p); return `<div class="year"><div class="yh">${m ? emoFace(m, 30) : ''}<b>${p.slice(0, 4)}년</b><small>${DOW[dow(p)]}요일${m ? ' · ' + esc(m.name) : ''}</small></div>
      ${entriesOf(p).map(e => `<div class="old"><time>${hourText(e.time)}</time><div class="grow">${e.text ? `<div class="body">${esc(e.text)}</div>` : ''}<div class="chips">${emoChips(e.emos)}</div></div></div>`).join('')}</div>`; }).join('') || '<p class="empty">해가 바뀌면 같은 날의 내가 여기에 나타나요.</p>'}</section>`;
}

/* ---------- 통계 탭 ---------- */
function statPage() {
  const s = S.stat, [from, to] = rangeOf(s.kind, s.date), list = entriesIn(from, to), es = emotionStats(list), gs = goalStats(from, to), z = zoneCounts(list), most = Math.max(1, ...gs.map(g => g.total));
  const label = s.kind === 'year' ? s.date.slice(0, 4) + '년' : s.kind === 'month' ? `${s.date.slice(0, 4)}년 ${+s.date.slice(5, 7)}월` : labelWeek(s.date);
  const sum = es.reduce((a, e) => a + e.n, 0), max = es[0]?.n || 1;
  return `<header class="top"><span></span><h1>통계</h1><span></span></header>
    ${segs('statKind', [['week', '주간'], ['month', '월간'], ['year', '연간']], s.kind)}
    <div class="nav">${ib('statMove', 'left', '이전 기간', 'data-n="-1"')}<h2 aria-live="polite">${label}</h2>${ib('statMove', 'right', '다음 기간', 'data-n="1"')}</div>
    <div class="pad"><section class="card"><h3>감정의 흐름</h3>${sum ? trend(from, to, s.kind) + `<div class="legend">${ZONE_KEYS.filter(k => z[k]).map(k => `<span><i style="background:${ZONES[k].mark}"></i>${ZONES[k].name} <b>${z[k]}회</b></span>`).join('')}</div>` : '<p class="empty">이 기간에는 감정 기록이 없어요.</p>'}</section>
    ${sum ? `<section class="card"><h3>내 감정</h3><p class="hint">감정을 누르면 그때 있었던 일을 볼 수 있어요.</p>${es.map(({ emo: e, n }) => `
      <button class="bar" data-act="statOpen" data-id="${e.id}" aria-expanded="${s.open === e.id}">${emoFace(e, 32)}<span class="bn">${esc(e.name)}</span><span class="track"><i style="width:${n / max * 100}%;background:${safeColor(e.color)}"></i></span><b>${n}회</b></button>
      ${s.open === e.id ? statDetail(e, list.filter(x => x.emos.includes(e.id))) : ''}`).join('')}</section>` : ''}
    <section class="card"><h3>목표 달성 횟수</h3>${gs.length ? `<p class="hint">칠해진 막대는 달성한 횟수, 옅은 막대는 목표로 정한 횟수예요.${from <= today() && to > today() ? ' 오늘까지만 세었어요.' : ''}</p>` + gs.map(({ goal: g, total, done }) => `
      <div class="bar"><span class="gi">${goalSvg(g.icon)}</span><span class="bn">${esc(g.name)}</span><span class="track"><span class="plan" style="width:${total / most * 100}%"><i style="width:${done / total * 100}%"></i></span></span><b>${done}회<small>목표 ${total}회</small></b></div>`).join('') : '<p class="empty">이 기간에는 확인할 목표가 없어요.</p>'}</section></div>`;
}
function statDetail(e, list) {
  const w = S.stat.word, ks = keywords(list), show = (w ? list.filter(x => hasKeyword(x, w)) : list).slice().reverse();
  return `<div class="detail" style="--c:${safeColor(e.color)}">${ks.length ? `<div class="chips">${ks.map(([k, n]) => `<button class="kw" aria-pressed="${k === w}" data-act="statWord" data-v="${esc(k)}">${esc(k)}<small>${n}</small></button>`).join('')}</div>` : ''}
    ${show.slice(0, 30).map(x => `<button class="hit" data-act="day" data-date="${x.date}"><small>${labelFull(x.date)} ${hourText(x.time)}</small><span>${esc(x.text) || '(내용 없음)'}</span></button>`).join('')}${show.length > 30 ? `<p class="hint">최근 30개만 보여요. 전체 ${show.length}개</p>` : ''}</div>`;
}
function trend(from, to, kind) {
  const cols = [];
  if (kind === 'year') for (let m = 0; m < 12; m++) { const [a, b] = rangeOf('month', addMonths(from, m)); cols.push([a, b, `${m + 1}`, `${m + 1}월`]); }
  else for (let d = from; d <= to; d = addDays(d, 1)) { const n = +d.slice(8); cols.push([d, d, kind === 'week' ? DOW[dow(d)] : n === 1 || n % 5 === 0 ? `${n}` : '', labelDate(d)]); }
  const data = cols.map(([a, b, l, t]) => { const z = zoneCounts(entriesIn(a, b)); return { z, l, t, n: Object.values(z).reduce((x, y) => x + y, 0) }; });
  const max = Math.max(...data.map(d => d.n)), say = d => `${d.t} · ` + (d.n ? ZONE_KEYS.filter(k => d.z[k]).map(k => `${ZONES[k].name} ${d.z[k]}회`).join(', ') : '기록 없음');
  return `<div class="trend" data-n="${data.length}">${data.map(d => `<button data-tip="${say(d)}" data-act="tip" aria-label="${say(d)}"><span class="col">${ZONE_KEYS.filter(k => d.z[k]).map(k => `<i style="height:${d.z[k] / max * 100}%;background:${ZONES[k].mark}"></i>`).join('')}</span><small>${d.l}</small></button>`).join('')}</div>
    <p class="tip" id="tip">${S.stat.tip ? esc(S.stat.tip) : `막대를 누르면 자세히 보여요. 가장 많은 때 ${max}회`}</p>`;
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
    ${row('open" data-v="help', 'help', '사용 도움말', '처음이라면 읽어 보세요')}</section><p class="hint ver">버전 ${MC_VERSION}</p></div>`;
}

/* ---------- 겹쳐 뜨는 창 ---------- */
// page = 전체 화면, sheet = 아래에서 올라오는 창
const V = {
  day: { page: true, title: () => '하루 기록', body: o => `<div class="nav in">${ib('dayMove', 'left', '이전 날', 'data-n="-1"')}<h2>${labelFull(o.date)}</h2>${ib('dayMove', 'right', '다음 날', 'data-n="1"')}</div>${sumBar(o.date, o.date)}${dayContent(o.date)}` },
  week: { title: o => labelWeek(o.week), body: o => weekGoalCard(o.week) },
  plan: {
    title: o => o.id ? '목표 수정' : '목표 추가',
    body: o => `<p class="lab">어떤 목표인가요?</p><div class="chips">${goals().map(g => `<button class="pick" aria-pressed="${o.goal === g.id}" data-act="planGoal" data-id="${g.id}">${goalSvg(g.icon)}${esc(g.name)}</button>`).join('')}<button class="pick new" data-act="open" data-v="goals">목록 관리</button></div>
      <label class="lab" for="pnote">자세한 내용 <small>(선택)</small></label><input id="pnote" data-bind="note" maxlength="200" value="${esc(o.note)}" placeholder="예: 7시에 일어나기">
      <p class="lab">언제 할까요?</p><div class="days"><button class="pick" aria-pressed="${o.days.length === 7}" data-act="planAll">매일</button>${DOW.map((n, i) => `<button class="dayb" aria-pressed="${o.days.includes(i)}" aria-label="${n}요일" data-act="planDay" data-n="${i}">${n}</button>`).join('')}</div>`,
    foot: o => `${o.id ? '<button class="btn del" data-act="planDel">삭제</button>' : ''}<button class="btn" data-act="planSave">저장</button>`,
  },
  entry: {
    title: o => `${labelDate(o.date)} 기록`,
    body: o => `<div class="timeline"><label for="etime">기록 시간</label><select id="etime" data-bind="time">${Array.from({ length: 24 }, (_, h) => pad(h) + ':00').map(t => `<option value="${t}" ${t === o.time ? 'selected' : ''}>${hourText(t)}</option>`).join('')}</select></div>
      <label class="lab" for="etext">어떤 상황이었고, 무엇을 했나요?</label><textarea id="etext" data-bind="text" rows="4" maxlength="5000" placeholder="예: 친구와 산책하면서 이야기를 나눴다">${esc(o.text)}</textarea>
      <p class="lab">어떤 감정이었나요? <small>여러 개 고를 수 있어요</small></p>${o.emos.length ? `<div class="chips picked">${o.emos.map(emo).filter(Boolean).map(e => `<button class="echip" style="--c:${safeColor(e.color)}" data-act="emoPick" data-id="${e.id}" aria-label="${esc(e.name)} 빼기">${emoFace(e, 22)}${esc(e.name)}${icon('x')}</button>`).join('')}</div>` : ''}
      <div class="board">${['red', 'yellow', 'gray', 'blue', 'green'].map(z => `<section class="zone ${z}" style="background:${ZONES[z].bg}"><h4 style="color:${ZONES[z].ink}">${ZONES[z].name}</h4><div>${emotions(z).map(e => `<button data-act="emoPick" data-id="${e.id}" aria-pressed="${o.emos.includes(e.id)}">${emoFace(e)}<span>${esc(e.name)}</span></button>`).join('')}</div></section>`).join('')}</div>`,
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
  help: {
    page: true, title: () => '사용 도움말',
    body: () => [
      ['하루 기록하기', '달력에서 날짜를 누르고 <b>기록 추가</b>를 누르세요. 시간은 자동으로 적히고, 상황과 감정을 남길 수 있어요. 감정은 여러 개 골라도 돼요. 적은 기록을 누르면 고칠 수 있고, 옆의 휴지통을 누르면 지울 수 있어요.'],
      ['감정 고르기', '네 가지 색으로 나뉜 감정이 한 화면에 모두 보여요. 느낀 감정을 여러 개 눌러도 되고, 아무 느낌이 없을 때는 가운데 회색 얼굴을 누르세요.'],
      ['이번 주 목표 정하기', '달력의 가장 왼쪽 <b>목표</b> 칸을 누르세요. 목표 리스트에서 고르고, 매일 할지 특정 요일에 할지 정하면 해당 날짜의 할 일에 나타나요. 목표 옆의 휴지통을 누르면 그 주에서 지워져요.'],
      ['달력 읽는 법', '칸의 색과 얼굴은 그날 가장 많이 고른 감정이에요. 횟수가 같으면 마지막에 입력한 감정이 보여요. 아래의 작은 그림은 그날의 목표이고, 달성하면 색이 칠해져요. 어떤 목표인지는 왼쪽 목표 칸에서 볼 수 있어요. 한 주의 목표를 모두 달성하면 그 주 목표 칸에 노란 왕관이 붙어요.'],
      ['이동하기', '화면을 옆으로 밀거나 &lt; &gt; 를 누르면 이전·다음으로 넘어가요. 키보드 ← → 도 돼요.'],
      ['다른 해의 오늘', '날짜 화면 맨 아래에서 다른 해 같은 날의 기록을 볼 수 있어요.'],
      ['통계 보기', '감정 이름을 누르면 그때 자주 적은 낱말과 기록이 나와요. 낱말을 누르면 그 낱말이 든 기록만 보여요.'],
      ['기록 지키기', '로그인하지 않고 쓸 때는 기록이 이 기기에만 있어요. 브라우저 데이터를 지우면 함께 사라지니 <b>더보기 → 데이터 백업</b>을 가끔 해 주세요.'],
    ].map(([t, b]) => `<section class="card"><h3>${t}</h3><p>${b}</p></section>`).join(''),
  },
  confirm: { title: o => o.title, body: o => `<p class="ask">${esc(o.text)}</p>`, foot: o => o.buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-act="answer" data-n="${i}">${esc(b.t)}</button>`).join('') },
};

let guard = false; // 휴대폰의 뒤로 가기 버튼으로 창을 닫기 위한 표시
function open(type, props = {}) {
  const o = { type, ...props, from: document.activeElement, el: document.createElement('div') };
  o.el.className = 'ov ' + (V[type].page ? 'page' : 'sheet');
  o.el.setAttribute('role', 'dialog'); o.el.setAttribute('aria-modal', 'true'); o.el.tabIndex = -1;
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
function layer() { $('#app').inert = OV.length > 0; OV.forEach((o, i) => { o.el.inert = i < OV.length - 1; }); }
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
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }

/* ---------- 그리기 ---------- */
function refresh() {
  const main = $('#main');
  document.body.dataset.screen = S.screen;
  if (S.screen === 'app') {
    main.innerHTML = { cal: calPage, stat: statPage, more: morePage }[S.tab]();
    $('#tabs').innerHTML = [['cal', 'cal', '캘린더'], ['stat', 'chart', '통계'], ['more', 'more', '더보기']].map(([k, i, n]) => `<button data-act="tab" data-v="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${icon(i)}<span>${n}</span></button>`).join('');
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
  tab(b) { S.tab = b.dataset.v; refresh(); $('#main').scrollTop = 0; },
  view(b) { S.view = b.dataset.v; const t = today(); if (S.view !== 'month' && S.date.slice(0, 7) === t.slice(0, 7)) S.date = t; refresh(); },
  move(b) { moveCal(+b.dataset.n); },
  goToday() { S.date = today(); refresh(); },
  day(b) { open('day', { date: b.dataset.date }); },
  dayMove(b) { top_().date = addDays(top_().date, +b.dataset.n); draw(top_()); },
  back: tryClose,
  answer(b) { const o = top_(), d = o.done; o.done = null; const v = o.buttons[+b.dataset.n].v; close(o); d(v); },
  open(b) { open(b.dataset.v); },

  week(b) { open('week', { week: b.dataset.date }); },
  planNew(b) { open('plan', { week: b.dataset.week, goal: null, note: '', days: [0, 1, 2, 3, 4, 5, 6] }); },
  planEdit(b) { const p = Store.live('plan').find(x => x.id === b.dataset.id); if (p) open('plan', { ...p, days: [...p.days] }); },
  async planCopy(b) { const w = b.dataset.week; await Store.save(plansOf(addDays(w, -7)).map((p, i) => ({ id: uid('pl'), kind: 'plan', data: { week: w, goal: p.goal, note: p.note, days: p.days, c: Date.now() + i } }))); refresh(); },
  planGoal(b) { const o = top_(); o.goal = b.dataset.id; touch(o); },
  planAll() { const o = top_(); o.days = o.days.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6]; touch(o); },
  planDay(b) { const o = top_(), n = +b.dataset.n; o.days = o.days.includes(n) ? o.days.filter(x => x !== n) : [...o.days, n].sort(); touch(o); },
  async planSave() {
    const o = top_();
    if (!o.goal) return toast('목표를 하나 골라 주세요.');
    if (!o.days.length) return toast('요일을 하나 이상 골라 주세요.');
    await Store.put('plan', o.id || uid('pl'), { week: o.week, goal: o.goal, note: o.note.trim(), days: o.days, c: o.c || Date.now() });
    close(o);
  },
  // 삭제: 목록의 휴지통(data-id 있음)과 수정 창의 삭제 버튼이 함께 씁니다.
  async planDel(b) {
    const id = b.dataset.id || top_().id, p = Store.live('plan').find(x => x.id === id);
    if (p) await removeItem(id, `'${goal(p.goal).name}' 목표를 지울까요?`, `${labelWeek(p.week)} 주에서만 지워져요. 이 주에 체크한 기록도 통계에서 빠져요.`, !b.dataset.id);
  },
  async toggle(b) { const { id, date } = b.dataset; await Store.put('check', checkId(id, date), { done: !isDone(id, date) }); refresh(); $(`[data-act=toggle][data-id="${id}"]`, top_()?.el || $('#main'))?.focus({ preventScroll: true }); },

  newEntry(b) { open('entry', { date: b.dataset.date, time: nowTime(), text: '', emos: [] }); },
  entryEdit(b) { const e = Store.live('entry').find(x => x.id === b.dataset.id); if (e) open('entry', { ...e, time: toHour(e.time), emos: [...e.emos] }); },
  emoPick(b) { const o = top_(), id = b.dataset.id; o.emos = o.emos.includes(id) ? o.emos.filter(x => x !== id) : [...o.emos, id]; touch(o); },
  async entrySave() {
    const o = top_();
    if (!o.text.trim() && !o.emos.length) return toast('상황을 적거나 감정을 골라 주세요.');
    if (o.saving) return;
    o.saving = true;
    try { await Store.put('entry', o.id || uid('en'), { date: o.date, time: o.time || nowTime(), text: o.text.trim(), emos: o.emos, c: o.c || Date.now() }); } catch { o.saving = false; return; }
    navigator.storage?.persist?.().catch(() => {});
    close(o);
  },
  async entryDel(b) {
    const id = b.dataset.id || top_().id, e = Store.live('entry').find(x => x.id === id);
    if (e) await removeItem(id, '이 기록을 지울까요?', `${labelDate(e.date)} ${hourText(e.time)}의 행동과 감정 기록이에요. 지운 기록은 백업 파일이 있어야 되살릴 수 있어요.`, !b.dataset.id);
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
  tip(b) { S.stat.tip = b.dataset.tip; $('#tip').textContent = b.dataset.tip; },

  async guest() { await Store.open('guest'); localStorage.setItem('mc_guest', '1'); S.screen = 'app'; refresh(); },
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
  const b = e.target.closest('[data-act]');
  if (b) { Promise.resolve(A[b.dataset.act](b)).catch(err => { console.error(err); toast('문제가 생겼어요. 다시 시도해 주세요.'); }); return; }
  if (e.target.classList.contains('sheet')) tryClose();
});
document.addEventListener('input', e => {
  const o = top_(), t = e.target;
  if (o && t.dataset.bind) { o[t.dataset.bind] = t.value; o.touched = true; }
  if (o && 'color' in t.dataset) { o.color = t.value; o.touched = true; $('.preview', o.el).innerHTML = faceSvg(o.face, o.color, 96); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'importFile' && e.target.files[0]) { const f = e.target.files[0]; e.target.value = ''; importFile(f); }
  if ('color' in e.target.dataset) { e.target.blur(); draw(top_()); }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'auth') submitAuth(e.target); });
document.addEventListener('pointerover', e => { const b = e.target.closest?.('[data-tip]'); if (b && e.pointerType === 'mouse') A.tip(b); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && OV.length && !e.isComposing) { e.preventDefault(); tryClose(); }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.matches('input,textarea,select') && !e.altKey && !e.ctrlKey && !e.metaKey) slide(e.key === 'ArrowLeft' ? -1 : 1);
});
function slide(n) {
  if (S.screen !== 'app') return;
  const o = top_(), b = { dataset: { n } };
  if (o) { if (o.type === 'day') A.dayMove(b); } else if (S.tab === 'cal') moveCal(n); else if (S.tab === 'stat') A.statMove(b);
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
