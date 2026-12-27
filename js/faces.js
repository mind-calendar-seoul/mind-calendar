// 감정 이모지 그림. 얼굴 = 눈 + 입 + 눈썹 + 장식의 조합입니다.

// ▼ 나중에 받은 이모지 이미지는 여기에 한 줄씩 추가하면 앱의 "모양" 선택 목록에 나타납니다.
//   파일은 emoji 폴더에 넣습니다. circle: true 이면 감정 색 동그라미 위에 그림을 얹습니다.
//   예: { id: 'my_happy', src: 'emoji/happy.png', circle: true },
const CUSTOM_FACES = [
];

const PART = {
  eyes: {
    dot: '<circle class="f" cx="38" cy="51" r="3"/><circle class="f" cx="62" cy="51" r="3"/>',
    up: '<path d="M31 53q6-9 13 0M56 53q6-9 13 0"/>',
    down: '<path d="M31 50q6 7 13 0M56 50q6 7 13 0"/>',
    flat: '<path d="M31 51h13M56 51h13"/>',
    lid: '<path d="M30 48h14M56 48h14"/><circle class="f" cx="39" cy="51.5" r="3"/><circle class="f" cx="65" cy="51.5" r="3"/>',
    wide: '<circle class="w" cx="37" cy="50" r="6"/><circle class="w" cx="63" cy="50" r="6"/><circle class="f" cx="37" cy="51" r="2"/><circle class="f" cx="63" cy="51" r="2"/>',
    big: '<circle class="f" cx="37" cy="50" r="7"/><circle class="f" cx="63" cy="50" r="7"/><circle class="h" cx="39.5" cy="47.5" r="2.4"/><circle class="h" cx="65.5" cy="47.5" r="2.4"/><circle class="h" cx="35" cy="53" r="1.3"/><circle class="h" cx="61" cy="53" r="1.3"/>',
    heart: '<path class="r" d="M37 57c-13-8-6-17 0-11 6-6 13 3 0 11zM63 57c-13-8-6-17 0-11 6-6 13 3 0 11z"/>',
    squeeze: '<path d="M31 45l11 5.5-11 5.5M69 45l-11 5.5 11 5.5"/>',
    wink: '<circle class="f" cx="38" cy="51" r="3"/><path d="M56 53q6-9 13 0"/>',
  },
  mouth: {
    smile: '<path d="M37 65q13 13 26 0"/>',
    small: '<path d="M44 67q6 5 12 0"/>',
    laugh: '<path class="w" d="M35 62h30q-2 18-15 18t-15-18z"/>',
    grin: '<path class="w" d="M33 61q17 6 34 0-1 17-17 17t-17-17z"/><path d="M35 69q15 5 30 0M43 63v14M50 64v14M57 63v14"/>',
    open: '<ellipse class="w" cx="50" cy="71" rx="7" ry="8"/>',
    frown: '<path d="M38 73q12-12 24 0"/>',
    tiny: '<path d="M45 71q5-5 10 0"/>',
    flat: '<path d="M41 69h18"/>',
    slant: '<path d="M41 72l18-5"/>',
    wavy: '<path d="M35 70q4-6 8 0t8 0 8 0 6-1"/>',
    teeth: '<path class="w" d="M36 64h28v11h-28z"/><path d="M36 69.500h28M43 64v11M50 64v11M57 64v11"/>',
    wail: '<path class="w" d="M36 77q0-14 14-14t14 14q-14-5-28 0z"/>',
  },
  brow: {
    angry: '<path d="M28 37l16 8M72 37l-16 8"/>',
    sad: '<path d="M29 45l13-7M71 45l-13-7"/>',
    up: '<path d="M30 40q7-6 13-1M57 39q6-5 13 1"/>',
    one: '<path d="M30 37q7-6 13-1M57 43h13"/>',
    low: '<path d="M30 43h14M56 43h14"/>',
  },
  deco: {
    puff: '<path d="M16 80q-7 0-6 6 2 5 7 3 4 4 8-1 1-6-4-7"/>',
    tear: '<path class="b" d="M66 58q-6 9 0 11 6-2 0-11z"/>',
    tears: '<path class="b" d="M35 57q-5 9 0 11 5-2 0-11zM65 57q-5 9 0 11 5-2 0-11z"/>',
    sweat: '<path class="b" d="M80 28q-7 10 0 13 7-3 0-13z"/>',
    drops: '<path class="b" d="M14 66q-5 8 0 10 5-2 0-10zM86 66q-5 8 0 10 5-2 0-10zM9 80q-4 6 0 8 4-2 0-8zM91 80q-4 6 0 8 4-2 0-8z"/>',
    swirl: '<path d="M11 40q-7-2-4-8 6-5 10 1 1 8-7 8M88 40q7-2 4-8-6-5-10 1-1 8 7 8"/>',
    vein: '<path d="M73 18l1 8 8-1M88 32l-8-1 1-8"/>',
    star: '<path d="M85 17q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9z"/>',
    heart: '<path class="r" d="M86 30c-13-8-6-17 0-11 6-6 13 3 0 11z"/>',
    note: '<path d="M83 31V14l10-3v14"/><circle class="f" cx="80" cy="31" r="3"/><circle class="f" cx="90" cy="26" r="3"/>',
    rays: '<path d="M10 40l-7-4M8 52H1M11 64l-7 4"/>',
    bow: '<path class="w" d="M50 91l-13-7v14zM50 91l13-7v14z"/>',
    blush: '<path class="p" d="M25 64l3-5M30 64l3-5M67 64l3-5M72 64l3-5"/>',
    dots: '<circle class="f" cx="82" cy="24" r="1.800"/><circle class="f" cx="88" cy="24" r="1.800"/><circle class="f" cx="94" cy="24" r="1.800"/>',
  },
};

// 이름: [눈, 입, 눈썹, ...장식]
const FACES = {
  r1: ['flat', 'teeth', 'angry'], r2: ['lid', 'slant', 'angry'], r3: ['dot', 'frown', 'one'],
  r4: ['wide', 'open', 'sad'], r5: ['dot', 'frown', 'angry', 'vein'], r6: ['lid', 'tiny', 'angry'],
  r7: ['dot', 'open', 'sad', 'sweat'], r8: ['lid', 'slant', 'low'], r9: ['wide', 'wavy', 'sad', 'swirl'],
  y1: ['up', 'small', '', 'blush'], y2: ['up', 'laugh', 'up', 'note'], y3: ['big', 'laugh', 'up'],
  y4: ['dot', 'smile', 'low', 'star'], y5: ['up', 'grin', '', 'blush'], y6: ['big', 'smile', 'up', 'blush'],
  y7: ['down', 'smile', 'up', 'star'], y8: ['squeeze', 'laugh', '', 'rays'], y9: ['heart', 'smile', '', 'blush'],
  b1: ['dot', 'tiny', 'sad'], b2: ['lid', 'tiny', 'up'], b3: ['flat', 'flat', '', 'dots'],
  b4: ['down', 'tiny', 'sad'], b5: ['dot', 'frown', 'sad', 'tear'], b6: ['lid', 'open', 'sad'],
  b7: ['squeeze', 'wail', 'sad', 'puff'], b8: ['down', 'frown', 'sad', 'tears'], b9: ['flat', 'wavy', 'sad'],
  g1: ['dot', 'wavy', 'sad', 'drops'], g2: ['up', 'smile', ''], g3: ['big', 'smile', '', 'heart', 'blush'],
  g4: ['dot', 'small', ''], g5: ['down', 'small', ''], g6: ['up', 'laugh', '', 'rays', 'bow'],
  g7: ['down', 'smile', 'up', 'blush'], g8: ['up', 'small', 'up'], g9: ['wink', 'smile', 'up'],
  n1: ['dot', 'flat', ''], n2: ['flat', 'flat', ''],
};

function safeColor(c) { return /^#[0-9a-fA-F]{6}$/.test(c) ? c : '#CFCFD6'; }

function faceSvg(faceId, color, size) {
  const c = safeColor(color);
  const custom = CUSTOM_FACES.find(f => f.id === faceId);
  const sizeAttr = size ? ` style="width:${size}px;height:${size}px"` : '';
  if (custom) {
    return `<span class="face face-img"${sizeAttr}>${custom.circle ? `<i style="background:${c}"></i>` : ''}<img src="${esc(custom.src)}" alt=""></span>`;
  }
  const [eyes, mouth, brow, ...deco] = FACES[faceId] || FACES.n1;
  return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"${sizeAttr}>` +
    `<path d="M50 18c23-1 37 14 36 37 0 22-14 36-37 36S14 77 14 55c0-23 14-36 36-37z" fill="${c}" stroke="none"/>` +
    PART.eyes[eyes] + PART.mouth[mouth] + (PART.brow[brow] || '') + deco.map(d => PART.deco[d]).join('') + '</svg>';
}

/* ---------- 목표 그림: 한 가지 색의 선 그림 ---------- */
const GOAL_ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>',
  moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',
  book: '<path d="M12 6.500Q8.500 4.500 4 5v13q4.500-.5 8 1.500 3.500-2 8-1.500V5q-4.500-.5-8 1.500zM12 6.500v13"/>',
  run: '<circle cx="15" cy="4.500" r="1.800"/><path d="M6.500 10l3-2.500 4 1-2.500 5 3.500 2.500-.5 5M11 13.500l-2 3.500H5M13.500 8.500l2 3h3"/>',
  sofa: '<path d="M5.500 11V8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3M3 12.500a1.500 1.500 0 0 1 3 0V14h12v-1.500a1.500 1.500 0 0 1 3 0V18H3zM5.500 18v2M18.500 18v2"/>',
  film: '<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="M10 9.200v5.600l4.800-2.800z"/>',
  drop: '<path d="M12 3.500q6 7 6 11a6 6 0 0 1-12 0q0-4 6-11z"/>',
  bowl: '<path d="M3.500 11.500h17q-.5 7.500-8.500 7.500t-8.500-7.500zM8 11.500q0-5 4.500-6.500 1.500 4-1 6.500M13.500 9q2-2.500 4.500-2-.2 2.500-1.500 4.500"/>',
  pill: '<rect x="2.800" y="8.300" width="18.400" height="7.400" rx="3.700" transform="rotate(-45 12 12)"/><path d="M9.400 9.400l5.200 5.200"/>',
  yoga: '<circle cx="12" cy="5" r="2"/><path d="M12 9v5M12 9.500l-5 5.500M12 9.500l5 5.500M4 19q4-4.500 8-4.500t8 4.500q-4 1-8-1.500Q8 20 4 19z"/>',
  broom: '<path d="M19 4l-7.500 8M9 10l5 5-3 5.500-7.500-7.500zM7.500 13.500l-1.500 2M10.500 16l-1.500 2"/>',
  pen: '<path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3"/>',
  palette: '<path d="M12 4a8.300 8.300 0 0 0 0 16.500q2 0 1.700-1.800-.5-2.700 2-2.700h2.300q2.500 0 2.500-3.500Q20 4 12 4z"/><circle cx="8" cy="11" r=".9"/><circle cx="11.500" cy="8" r=".9"/><circle cx="15.800" cy="9.500" r=".9"/>',
  music: '<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',
  leaf: '<path d="M5 19q-1-13 14.500-14Q20 19 7.500 17.500M5 20.500q2-6 8.500-9.500"/>',
  coin: '<circle cx="12" cy="12" r="8.500"/><path d="M7.500 9l2 6.500L12 9l2.500 6.500 2-6.500M7 12h10"/>',
  hammer: '<g transform="rotate(38 12 12)"><path d="M6 3.500h8.500q3.500 0 5 4H15v2H6zM9 9.500V20a1.700 1.700 0 0 0 3.400 0V9.500"/></g>',
  wrench: '<path d="M20 7.500l-3 3h-3.500V7l3-3a5 5 0 0 0-6.500 6.500L4 16.500A2.450 2.450 0 0 0 7.500 20l6-6A5 5 0 0 0 20 7.500z"/>',
  scissors: '<circle cx="6.500" cy="17.500" r="2.700"/><circle cx="17.500" cy="17.500" r="2.700"/><path d="M8 15.200L16.500 3.500M16 15.200L7.500 3.500"/>',
  car: '<path d="M3.500 16.500v-3.300q0-1.500 1.500-1.800l1.300-.3 1.800-3.700q.5-.9 1.500-.9h5q1 0 1.600.8l2.700 3.700 1 .3q1.100.3 1.100 1.500v3.700h-2M9.200 16.500h5.600M3.500 16.500h1.700M6.300 11.100h12.600M12 6.500v4.600"/><circle cx="7.200" cy="16.800" r="2"/><circle cx="16.800" cy="16.800" r="2"/>',
  friends: '<circle cx="8" cy="7.500" r="2.800"/><circle cx="16" cy="7.500" r="2.800"/><path d="M2.800 19v-1.500a5.200 5.200 0 0 1 9.200-3.300 5.200 5.200 0 0 1 9.200 3.300V19M12 14.200V19"/>',
  group: '<circle cx="5.500" cy="8" r="2.200"/><circle cx="18.500" cy="8" r="2.200"/><circle cx="12" cy="5.500" r="2.400"/><path d="M2.500 18v-1.800a3.200 3.200 0 0 1 4.700-2.800M21.500 18v-1.800a3.200 3.200 0 0 0-4.700-2.800M7.200 19v-3.200a4.800 4.800 0 0 1 9.600 0V19"/>',
  chat: '<path d="M4 5h10a1.500 1.500 0 0 1 1.500 1.500v5A1.500 1.500 0 0 1 14 13H8.500L5.500 15.500V13H4a1.500 1.500 0 0 1-1.500-1.500v-5A1.500 1.500 0 0 1 4 5z"/><path d="M18.500 9H20a1.500 1.500 0 0 1 1.500 1.500v5A1.500 1.500 0 0 1 20 17h-1.500v2.500l-3-2.500H11a1.500 1.500 0 0 1-1.500-1.300"/>',
  heart: '<path d="M12 19.500C1 13 5 4.500 12 8.500c7-4 11 4.500 0 11z"/>',
  flag: '<path d="M6 21V4h11l-2.500 4L17 12H6"/>',
};
// 고르는 목록에서 뺀 그림. 이미 이 그림을 쓰는 목표에는 그대로 보입니다.
const HIDDEN_GOAL_ICONS = ['drop', 'yoga'];
// 첫 버전에서 쓰던 컬러 이모지를 선 그림으로 바꿔 줍니다. 짝이 없으면 깃발로 보입니다.
const OLD_GOAL_ICONS = { '☀️': 'sun', '🌙': 'moon', '📚': 'book', '📖': 'book', '🏃': 'run', '🛋️': 'sofa', '🎬': 'film', '💧': 'drop', '🥗': 'bowl', '💊': 'pill', '🧘': 'yoga', '🧹': 'broom', '✍️': 'pen', '🎨': 'palette', '🎵': 'music', '🌿': 'leaf', '💰': 'coin' };
const goalKey = k => Object.hasOwn(GOAL_ICONS, k) ? k : OLD_GOAL_ICONS[k] || 'flag';
const goalSvg = k => `<svg class="gic" viewBox="0 0 24 24" aria-hidden="true">${GOAL_ICONS[goalKey(k)]}</svg>`;

/* ---------- 행동 아이콘 (기록 창에서 눌러서 고름) ---------- */
// 저장되는 것은 앞의 영어 이름입니다. 지난 기록이 가리키므로 바꾸거나 지우지 않습니다.
const ACTS = {
  work: ['일', '<rect x="3.500" y="7.500" width="17" height="12" rx="2"/><path d="M9 7.500V6a1.500 1.500 0 0 1 1.500-1.500h3A1.500 1.500 0 0 1 15 6v1.500M3.500 12.500q8.500 3.500 17 0M12 13v2"/>'],
  study: ['공부', GOAL_ICONS.book],
  exercise: ['운동', '<path d="M8.500 12h7M6 7.500h2.500v9H6zM15.500 7.500H18v9h-2.500zM3.500 9.500H6v5H3.500zM18 9.500h2.500v5H18z"/>'],
  walk: ['산책', '<circle cx="13" cy="4.500" r="1.800"/><path d="M12.500 8.500l-1 5.500 3 2.500 1 4M11.500 14l-1 3L8 20.500M12.500 8.500L9 10.500l-.5 3M12.500 8.500l2 3 2.500 1"/>'],
  meal: ['식사', '<path d="M7 3.500v17M4.500 3.500V8Q4.500 10.500 7 10.500T9.500 8V3.500M17 20.500v-17q-3.500 2-3.500 7 0 2.500 3.500 2.500"/>'],
  friend: ['친구', GOAL_ICONS.friends],
  family: ['가족', '<path d="M3.500 11.500L12 4l8.500 7.500M5.500 10v10h13V10M12 17.500c-5-3-3-6.500 0-4.500 3-2 5 1.500 0 4.500z"/>'],
  rest: ['휴식', GOAL_ICONS.sofa],
  hobby: ['취미', GOAL_ICONS.palette],
  chore: ['집안일', GOAL_ICONS.broom],
};
const actsOf = e => (e.acts || []).filter(k => Object.hasOwn(ACTS, k));
const actSvg = k => `<svg class="gic" viewBox="0 0 24 24" aria-hidden="true">${ACTS[k][1]}</svg>`;
const actChips = e => actsOf(e).map(k => `<span class="act">${actSvg(k)}${ACTS[k][0]}</span>`).join('');
