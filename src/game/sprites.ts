// 캐릭터 도트 템플릿(16x16) + 맵 오브젝트 + 아이템 아이콘
import { Px, type Pal } from '../engine/pixel';

const OUT = '#1a1420';

// 프레임: 아래(정지,걸음A,걸음B) 위(정지,A,B) 왼쪽(정지,걸음) 오른쪽(정지,걸음)
const DOWN = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '...hhhhhhhhhh...',
  '...hHhhhhhhHh...',
  '...hssssssssh...',
  '...hsessssesh...',
  '....ssssssss....',
  '....cccssccc....',
  '...cccccccccc...',
  '...cCccccccCc...',
  '...saaaaaaaas...',
  '....pppppppp....',
  '....ppp..ppp....',
  '....bbb..bbb....',
  '................',
];
const UP = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '...hhhhhhhhhh...',
  '...hhhhhhhhhh...',
  '...hhhhhhhhhh...',
  '...hHhhhhhhHh...',
  '....hhhhhhhh....',
  '....cccccccc....',
  '...cccccccccc...',
  '...cCccccccCc...',
  '...saaaaaaaas...',
  '....pppppppp....',
  '....ppp..ppp....',
  '....bbb..bbb....',
  '................',
];
const LEFT = [
  '................',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '...hhhhhhhhhh...',
  '...hhhhhhhhhh...',
  '...hsssshhhhh...',
  '...sesssHhhhh...',
  '....sssssHhh....',
  '.....ccsscc.....',
  '.....cccccc.....',
  '.....cccccC.....',
  '.....aasaaa.....',
  '.....pppppp.....',
  '......pppp......',
  '.....bbbbb......',
  '................',
];
const STEP_FRONT_A = ['....ppp..bbb....', '....bbb.........'];
const STEP_SIDE = ['.....pp..pp.....', '....bb....bb....'];

export interface Look {
  hair: [string, string];
  skin?: string;
  clothes: [string, string];
  belt: string;
  pants?: string;
  boots?: string;
  longHair?: boolean;
  /** true면 흰 수염, 문자열이면 그 색 */
  beard?: boolean | string;
  robe?: boolean;
  eye?: string;
  /** 모자/투구 [윗부분, 챙] */
  hat?: [string, string];
  /** 투구 이마의 등불 (광부) */
  lamp?: boolean;
  ponytail?: boolean;
  /** 두건 (얼굴 둘레까지 덮음) */
  hood?: boolean;
}

function palette(l: Look): Pal {
  const skin = l.skin ?? '#f2c9a0';
  return {
    h: l.hair[0],
    H: l.hair[1],
    s: skin,
    e: l.eye ?? '#2a1a1a',
    c: l.clothes[0],
    C: l.clothes[1],
    a: l.belt,
    p: l.robe ? l.clothes[1] : l.pants ?? '#5b4a3a',
    b: l.boots ?? '#4a3326',
    w: '#f4f4f4',
  };
}

function withRows(base: string[], rows13: string[] | null) {
  const r = base.slice();
  if (rows13) {
    r[13] = rows13[0];
    r[14] = rows13[1];
  }
  return r;
}

function charFrame(base: string[], l: Look, dir: 'down' | 'up' | 'left', step: string[] | null, flip = false): Px {
  const p = new Px(16, 16);
  const pal = palette(l);
  p.tpl(withRows(base, step), pal);
  if (l.robe) {
    // 로브: 다리 윗부분까지 옷 색으로
    for (let x = 0; x < 16; x++) if (p.get(x, 12)) p.set(x, 12, pal.C);
  }
  if (l.longHair) {
    if (dir === 'down') {
      for (const y of [6, 7, 8, 9]) {
        p.set(3, y, y > 7 ? pal.H : pal.h);
        p.set(12, y, y > 7 ? pal.H : pal.h);
      }
    } else if (dir === 'up') {
      p.rect(4, 8, 8, 2, pal.h).rect(5, 10, 6, 1, pal.H);
    } else {
      p.rect(9, 7, 3, 3, pal.h).rect(10, 10, 2, 1, pal.H);
    }
  }
  if (l.beard) {
    const bc = typeof l.beard === 'string' ? l.beard : pal.w;
    if (dir === 'down') p.rect(5, 7, 6, 1, bc).rect(6, 8, 4, 2, bc);
    else if (dir === 'left') p.rect(3, 7, 4, 1, bc).rect(4, 8, 3, 1, bc);
  }
  if (l.ponytail) {
    if (dir === 'down') p.rect(12, 3, 1, 3, pal.h).set(13, 4, pal.h).set(13, 5, pal.H).set(12, 6, pal.H);
    else if (dir === 'up') p.rect(7, 7, 2, 3, pal.h).rect(7, 10, 2, 1, pal.H);
    else p.rect(12, 4, 2, 2, pal.h).rect(13, 6, 1, 3, pal.H).set(12, 6, pal.h);
  }
  if (l.hood) {
    if (dir === 'down') {
      for (const y of [5, 6, 7]) p.set(3, y, pal.h).set(12, y, pal.h);
      p.rect(4, 4, 8, 1, pal.H);
    } else if (dir === 'left') {
      p.rect(3, 4, 4, 1, pal.H);
    }
  }
  if (l.hat) {
    const [top, brim] = l.hat;
    for (let y = 1; y <= 3; y++) for (let x = 0; x < 16; x++) if (p.get(x, y)) p.set(x, y, top);
    if (dir === 'left') p.rect(1, 4, 10, 1, brim);
    else p.rect(2, 4, 12, 1, brim);
    if (l.lamp && dir === 'down') p.rect(7, 2, 2, 2, '#fff6a0').set(7, 2, '#ffffff');
    if (l.lamp && dir === 'left') p.rect(3, 2, 2, 2, '#fff6a0');
  }
  p.outline(OUT);
  return flip ? p.flipped() : p;
}

/** 10프레임 캐릭터 시트 */
export function characterFrames(l: Look): Px[] {
  const dA = charFrame(DOWN, l, 'down', STEP_FRONT_A);
  const uA = charFrame(UP, l, 'up', STEP_FRONT_A);
  return [
    charFrame(DOWN, l, 'down', null),
    dA,
    dA.flipped(),
    charFrame(UP, l, 'up', null),
    uA,
    uA.flipped(),
    charFrame(LEFT, l, 'left', null),
    charFrame(LEFT, l, 'left', STEP_SIDE),
    charFrame(LEFT, l, 'left', null, true),
    charFrame(LEFT, l, 'left', STEP_SIDE, true),
  ];
}

export const LOOKS: Record<string, Look> = {
  aren: { hair: ['#8a4b2a', '#5e301b'], clothes: ['#3d6fb6', '#2a4d85'], belt: '#d8b24a', pants: '#5b4a3a' },
  sera: { hair: ['#f0d37a', '#c9a24a'], clothes: ['#4fae8f', '#2f7a64'], belt: '#f0e8c8', boots: '#6b4a3a', longHair: true, robe: true },
  elder: { hair: ['#ececec', '#b8b8b8'], clothes: ['#8a6a4a', '#6a4a30'], belt: '#d8b24a', robe: true, beard: true },
  innkeeper: { hair: ['#c0503a', '#8a3020'], clothes: ['#d07a8a', '#a85a6a'], belt: '#fff6e0', pants: '#5a4a5a', longHair: true },
  grocer: { hair: ['#d8d8d8', '#a8a8a8'], clothes: ['#5f9a4a', '#3f7a30'], belt: '#f0e0b0', robe: true },
  smith: { hair: ['#2a2a2a', '#111111'], skin: '#d9a070', clothes: ['#5a5a6a', '#3a3a4a'], belt: '#a05a2a', pants: '#3a3030' },
  kid: { hair: ['#3a2a1a', '#20140a'], clothes: ['#e8c04a', '#c09a2a'], belt: '#ffffff', robe: true, longHair: true },
  farmer: { hair: ['#6a4a2a', '#4a3018'], clothes: ['#8a6a3a', '#6a4a2a'], belt: '#3a2a1a', pants: '#4a5a7a' },
  auntie: { hair: ['#5a3a2a', '#3a2418'], clothes: ['#c06a9a', '#9a4a7a'], belt: '#ffe0f0', robe: true, longHair: true },
  guard: { hair: ['#a0a8b0', '#70787f'], clothes: ['#7a3a3a', '#5a2a2a'], belt: '#c9a04a', pants: '#4a4a5a' },
  oldman: { hair: ['#bbbbbb', '#8a8a8a'], clothes: ['#5a6a8a', '#3a4a6a'], belt: '#c9a04a', robe: true, beard: true },
  merchant: { hair: ['#6a4a8a', '#4a2a6a'], clothes: ['#a07a3a', '#7a5a2a'], belt: '#e8c04a', pants: '#4a3a2a' },
  nox: { hair: ['#3a2a5a', '#241838'], skin: '#140c1c', eye: '#ff5ad0', clothes: ['#3a2a5a', '#241838'], belt: '#c9a04a', robe: true, hood: true },
  // ── 2장 이후
  bram: { hair: ['#7a4a2a', '#4e2e18'], skin: '#e0b088', clothes: ['#a0603a', '#7a4428'], belt: '#3a2a1a', pants: '#4a4a5a', boots: '#3a2a1e', beard: '#7a4a2a', hat: ['#e8c04a', '#a07a20'], lamp: true },
  rina: { hair: ['#c0443a', '#86281e'], clothes: ['#3f7a4a', '#2a5434'], belt: '#8a5a2e', pants: '#4a3a2a', boots: '#3a2a1e', ponytail: true },
  kai: { hair: ['#c0443a', '#86281e'], clothes: ['#3a3450', '#221e34'], belt: '#c9a04a', pants: '#2a2440', boots: '#1e1a2a' },
  kai_dark: { hair: ['#3a3450', '#221e34'], skin: '#3a3048', eye: '#ff5ad0', clothes: ['#3a3450', '#221e34'], belt: '#b06cff', pants: '#2a2440', boots: '#1e1a2a', hat: ['#5a5478', '#3a3450'] },
  luna: { hair: ['#d0b8f4', '#a088d4'], clothes: ['#f4f2ff', '#c8c4e8'], belt: '#b06cff', longHair: true, robe: true, eye: '#5a3a8a' },
  nox_free: { hair: ['#6a5a9a', '#4a3a7a'], clothes: ['#3a2a5a', '#241838'], belt: '#c9a04a', robe: true, eye: '#5a3a8a' },
  hanna: { hair: ['#8a6a4a', '#6a4a2a'], clothes: ['#7a8aa0', '#5a6a80'], belt: '#f0e8c8', longHair: true, robe: true },
  hangyeol: { hair: ['#2a2a2a', '#111111'], skin: '#e0b088', clothes: ['#4a7ab0', '#2a5a90'], belt: '#c9a04a', pants: '#5a5a4a', hat: ['#e0c878', '#b0984a'] },
  noeul: { hair: ['#e8e8e8', '#b8b8b8'], clothes: ['#3a5a8a', '#2a4070'], belt: '#e8c04a', longHair: true, robe: true },
  mayor: { hair: ['#b0b0b0', '#808080'], clothes: ['#3a7a8a', '#2a5a6a'], belt: '#e8c04a', robe: true, beard: true },
  barkeep: { hair: ['#5a3a1a', '#3a2410'], clothes: ['#f0e8d8', '#c8c0b0'], belt: '#5a3a2a', pants: '#3a3a3a', beard: '#5a3a1a' },
  lake_grocer: { hair: ['#e09a4a', '#b0702a'], clothes: ['#d8a04a', '#b07a2a'], belt: '#fff6e0', longHair: true, robe: true },
  lake_smith: { hair: ['#cfcfcf', '#9a9a9a'], skin: '#d9a070', clothes: ['#4a4a5a', '#2a2a3a'], belt: '#a05a2a', pants: '#3a3030' },
  jeweler: { hair: ['#3a2a5a', '#241838'], clothes: ['#9a4ab0', '#7a2a90'], belt: '#e8c04a', longHair: true, robe: true },
  sailor: { hair: ['#5a3a1a', '#3a2410'], skin: '#d9a070', clothes: ['#f4f4f4', '#3a5aa0'], belt: '#3a5aa0', pants: '#3a5aa0' },
  lake_kid: { hair: ['#e8d070', '#c0a040'], clothes: ['#e86a4a', '#c04a2a'], belt: '#ffffff', robe: true },
  cultist: { hair: ['#3a2a5a', '#241838'], skin: '#3a3048', eye: '#ff5ad0', clothes: ['#3a2a5a', '#241838'], belt: '#c9a04a', robe: true, hood: true },
  spirit: { hair: ['#c8f0ff', '#9ad0e8'], skin: '#e0f8ff', clothes: ['#d8f4ff', '#a8d8f0'], belt: '#6ab0ff', robe: true, longHair: true, eye: '#3a6a9a' },
  lake_inn: { hair: ['#6a7a9a', '#4a5a7a'], clothes: ['#5aa0a0', '#3a7a7a'], belt: '#fff6e0', robe: true, beard: true },
  hunter: { hair: ['#6a6a6a', '#4a4a4a'], skin: '#d9a070', clothes: ['#6a5a3a', '#4a3a24'], belt: '#2a2a2a', pants: '#3a3a2a', beard: '#6a6a6a' },
};

// ───────── 고양이 ─────────
export function catFrames(): Px[] {
  const base = [
    '................',
    '................',
    '................',
    '................',
    '......o....o....',
    '......oo..oo....',
    '......oooooo....',
    '......oeooeo....',
    '......oowwoo....',
    '.......oooo.....',
    '......oOooOo....',
    '......oooooo.t..',
    '......oooooo..t.',
    '......oOooOo..t.',
    '......owoowottt.',
    '................',
  ];
  const pal: Pal = { o: '#e8a04a', O: '#c0782a', e: '#2a1a10', w: '#fff2dc', t: '#e8a04a' };
  const f1 = new Px(16, 16).tpl(base, pal).outline(OUT);
  const b2 = base.slice();
  b2[11] = '......oooooo....';
  b2[12] = '......oooooo.tt.';
  b2[13] = '......oOooOo.t..';
  b2[14] = '......owoowott..';
  const f2 = new Px(16, 16).tpl(b2, pal).outline(OUT);
  return [f1, f2];
}

// ───────── 오브젝트 ─────────
export function chestFrames(): Px[] {
  const make = (open: boolean) => {
    const p = new Px(16, 16);
    p.rect(2, 7, 12, 8, '#9a6232').rect(2, 7, 12, 1, '#c48a4c').rect(2, 13, 12, 2, '#6e4222');
    p.rect(2, 10, 12, 1, '#e8b84a');
    if (open) {
      p.rect(2, 3, 12, 4, '#6e4222').rect(3, 4, 10, 3, '#2a1608');
      p.set(5, 6, '#ffe680').set(9, 5, '#ffe680');
    } else {
      p.rect(2, 4, 12, 3, '#b07440').rect(2, 4, 12, 1, '#d8a060').rect(7, 8, 2, 3, '#ffd75e').set(7, 9, '#8a6a20');
    }
    p.rect(2, 4, 1, 11, '#e8b84a').rect(13, 4, 1, 11, '#e8b84a');
    return p.outline(OUT);
  };
  return [make(false), make(true)];
}

export function signFrame(): Px {
  const p = new Px(16, 16);
  p.rect(7, 9, 2, 6, '#6e4222');
  p.rect(2, 3, 12, 7, '#c48a4c').rect(2, 3, 12, 1, '#e0aa6a').rect(2, 9, 12, 1, '#8a5a2e');
  p.rect(4, 5, 8, 1, '#6e4222').rect(4, 7, 6, 1, '#6e4222');
  return p.outline(OUT);
}

/** 별등불 제단: 0 = 비어 있음, 1 = 등불이 돌아옴 */
export function altarFrames(): Px[] {
  const make = (lit: boolean) => {
    const p = new Px(16, 24);
    p.rect(3, 18, 10, 5, '#8f877a').rect(3, 18, 10, 1, '#d3ccbd').rect(5, 13, 6, 5, '#b9b1a1').rect(5, 13, 6, 1, '#e0d8c8');
    if (lit) {
      p.rect(6, 6, 4, 6, '#c9a04a').rect(7, 7, 2, 4, '#fff4b0').rect(5, 5, 6, 1, '#8a6a20').rect(5, 12, 6, 1, '#8a6a20');
      p.rect(7, 3, 2, 2, '#8a6a20');
    } else {
      p.rect(6, 11, 4, 2, '#6e675c');
    }
    return p.outline(OUT);
  };
  return [make(false), make(true)];
}

export function springFrames(): Px[] {
  return [0, 1].map((f) => {
    const p = new Px(16, 16);
    p.ellipse(8, 9, 7.5, 5.5, '#8f877a');
    p.ellipse(8, 9, 6, 4, '#3a9ad8');
    p.ellipse(8, 9, 4, 2.5, '#7fd0ff');
    p.set(5 + f * 3, 8, '#ffffff').set(10 - f * 2, 10, '#e0f6ff').set(8, 7 + f, '#ffffff');
    return p.outline(OUT);
  });
}

/** 맵 위의 고목 수호자 (32x32) */
export function treantMap(): Px {
  const p = new Px(32, 32);
  for (const [x0, x1] of [[6, 2], [12, 9], [20, 22], [26, 30]]) p.poly([[x0, 24], [x0 + 3, 24], [x1 + 1, 31], [x1, 31]], '#5a3a20');
  p.rect(9, 12, 14, 16, '#6b4a2e').rect(9, 12, 4, 16, '#8a6440').rect(19, 12, 4, 16, '#4a3220');
  p.line(14, 14, 13, 26, '#4a3220').line(18, 15, 19, 27, '#4a3220');
  p.rect(11, 17, 3, 2, '#ffe04a').rect(18, 17, 3, 2, '#ffe04a');
  p.line(10, 15, 14, 16, '#2a1a0e').line(22, 15, 18, 16, '#2a1a0e');
  p.ellipse(16, 23, 3.5, 2, '#1a0e08');
  p.line(9, 16, 2, 10, '#6b4a2e', 2).line(23, 16, 30, 9, '#6b4a2e', 2);
  p.shade(16, 7, 12, 6.5, '#2f6a3a', '#4f8a4a', '#1d4a2a', '#7ab060');
  p.shade(5, 9, 4.5, 4, '#2f6a3a', '#4f8a4a', '#1d4a2a');
  p.shade(27, 8, 4.5, 4, '#2f6a3a', '#4f8a4a', '#1d4a2a');
  for (const [x, y] of [[10, 5], [20, 4], [15, 9], [25, 8], [6, 10]]) p.set(x, y, '#8a4aaa').set(x + 1, y, '#6a3a8a');
  return p.outline(OUT);
}

/** 별등불 (엔딩/보스방) */
export function lanternFrame(): Px {
  const p = new Px(12, 16);
  p.rect(4, 0, 4, 2, '#8a6a20').rect(2, 2, 8, 1, '#c9a04a');
  p.rect(2, 3, 8, 10, '#c9a04a').rect(3, 4, 6, 8, '#fff2a0').rect(4, 5, 4, 6, '#ffffff');
  p.rect(2, 13, 8, 2, '#8a6a20');
  return p.outline(OUT);
}

/** 반짝이는 조사 지점 (2프레임) */
export function sparkleFrames(): Px[] {
  return [0, 1].map((f) => {
    const p = new Px(16, 16);
    const c = '#fff6a0';
    const star = (x: number, y: number, r: number) => {
      p.set(x, y, '#ffffff');
      for (let i = 1; i <= r; i++) p.set(x + i, y, c).set(x - i, y, c).set(x, y + i, c).set(x, y - i, c);
    };
    if (f === 0) {
      star(8, 9, 3);
      p.set(3, 4, c).set(13, 12, c);
    } else {
      star(5, 6, 2);
      star(11, 11, 2);
      p.set(12, 3, '#ffffff');
    }
    return p;
  });
}

/** 현상금 게시판 */
export function boardFrame(): Px {
  const p = new Px(16, 16);
  p.rect(2, 9, 2, 7, '#6e4222').rect(12, 9, 2, 7, '#6e4222');
  p.rect(1, 2, 14, 9, '#8a5a2e').rect(1, 2, 14, 1, '#b07a44').rect(1, 10, 14, 1, '#56381e');
  p.rect(3, 3, 4, 5, '#f4ecd8').rect(8, 4, 5, 4, '#f4ecd8').rect(4, 4, 2, 1, '#c0443a').rect(9, 5, 3, 1, '#3a3030').rect(4, 6, 2, 1, '#3a3030');
  p.set(5, 3, '#e8c04a').set(10, 4, '#e8c04a');
  return p.outline(OUT);
}

/** 봉인석: 0 = 꺼짐, 1 = 밝혀짐 */
export function sealFrames(): Px[] {
  const make = (lit: boolean) => {
    const p = new Px(16, 24);
    const S = ['#8a8ca8', '#a8aac4', '#5a5c78'];
    p.rect(2, 19, 12, 4, S[2]).rect(2, 19, 12, 1, S[1]);
    p.poly([[4, 19], [5, 5], [8, 1], [11, 5], [12, 19]], S[0]);
    p.poly([[4, 19], [5, 5], [8, 1], [8, 19]], S[1]);
    const rc = lit ? '#8ad0ff' : '#4a4c64';
    p.rect(7, 7, 2, 7, rc).rect(5, 9, 6, 2, rc);
    if (lit) p.set(7, 8, '#ffffff').set(8, 10, '#ffffff').rect(7, 2, 2, 2, '#d0f0ff');
    return p.outline(OUT);
  };
  return [make(false), make(true)];
}

/** 등대 (32x48): 0 = 꺼짐, 1·2 = 불빛 */
export function lighthouseFrames(): Px[] {
  return [0, 1, 2].map((f) => {
    const p = new Px(32, 48);
    p.rect(6, 42, 20, 6, '#8f877a').rect(6, 42, 20, 1, '#d3ccbd');
    p.poly([[9, 42], [11, 14], [21, 14], [23, 42]], '#f0ece0');
    for (const y of [20, 30, 38]) p.poly([[9 + (42 - y) * 0.07, y], [23 - (42 - y) * 0.07, y], [23 - (42 - y + 4) * 0.07, y + 4], [9 + (42 - y + 4) * 0.07, y + 4]], '#c0443a');
    p.rect(14, 36, 4, 6, '#56381e');
    p.rect(9, 12, 14, 2, '#3a3a4a').rect(11, 5, 10, 7, '#3a3a4a');
    p.rect(12, 6, 8, 5, f ? '#fff2a0' : '#4a5a6a');
    if (f) p.rect(14, 7, 4, 3, '#ffffff');
    p.poly([[10, 5], [16, 0], [22, 5]], '#c0443a');
    p.outline(OUT);
    if (f) {
      const dir = f === 1 ? 1 : -1;
      for (let i = 0; i < 9; i++) {
        const x = 16 + dir * (6 + i);
        for (let y = 8 - Math.floor(i / 3); y <= 8 + Math.floor(i / 3); y++) if (!p.get(x, y)) p.set(x, y, 'rgba(255,240,160,0.5)');
      }
    }
    return p;
  });
}

/** 신전 안쪽 문의 빛 장막 (2프레임) */
export function barrierFrames(): Px[] {
  return [0, 1].map((f) => {
    const p = new Px(16, 16);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const v = (x + y + f * 2) % 6;
        p.set(x, y, v < 2 ? 'rgba(140,200,255,0.75)' : 'rgba(90,150,240,0.5)');
      }
    p.rect(7, 3, 2, 10, '#e0f4ff').rect(4, 7, 8, 2, '#e0f4ff');
    p.rect(0, 0, 16, 1, '#e8c04a').rect(0, 15, 16, 1, '#e8c04a');
    return p;
  });
}

/** 그림자 수정에 갇힌 루나 */
export function lunaCrystalFrame(): Px {
  const p = new Px(16, 24);
  p.poly([[8, 0], [15, 6], [14, 22], [2, 22], [1, 6]], '#4a2a6a');
  p.poly([[8, 0], [8, 22], [2, 22], [1, 6]], '#6a4a9a');
  p.rect(5, 6, 6, 4, '#d0b8f4').rect(6, 7, 4, 3, '#f2c9a0').rect(5, 10, 6, 9, '#f4f2ff').rect(5, 10, 6, 1, '#b06cff');
  p.set(6, 8, '#3a2a4a').set(9, 8, '#3a2a4a');
  for (const [x, y] of [[3, 4], [12, 9], [4, 16], [13, 18]]) p.set(x, y, '#ff9ae8');
  p.rect(1, 22, 14, 2, '#24123a');
  return p.outline(OUT);
}

// ───────── 아이템 아이콘 (12x12) ─────────
export function iconFrame(kind: string): Px {
  const p = new Px(12, 12);
  switch (kind) {
    case 'herb':
      p.line(6, 11, 6, 5, '#3f7a30').ellipse(4, 5, 2.5, 1.6, '#6cc04a').ellipse(8, 4, 2.5, 1.6, '#8fd86a').ellipse(6, 2.5, 1.5, 2, '#6cc04a');
      break;
    case 'potion':
      p.rect(5, 1, 2, 2, '#c8b090').ellipse(6, 7.5, 4, 3.8, '#e2453a').ellipse(5, 6.5, 1.2, 1.2, '#ffb0a0').rect(4, 3, 4, 1, '#ffffff');
      break;
    case 'flower':
      p.line(6, 11, 6, 6, '#3f7a30').circle(6, 4.5, 3.2, '#62aef5').circle(6, 4.5, 1.3, '#ffe066');
      break;
    case 'leaf':
      p.poly([[2, 10], [10, 2], [9, 8]], '#8ad05a').line(2, 10, 9, 3, '#4a8a30');
      break;
    case 'feather':
      p.poly([[2, 11], [9, 1], [11, 3], [4, 10]], '#ffd6e0').line(2, 11, 10, 2, '#e08aa0');
      break;
    case 'dew':
      p.poly([[6, 1], [10, 7], [6, 11], [2, 7]], '#9ce8ff').set(5, 5, '#ffffff').set(4, 6, '#ffffff');
      break;
    case 'smoke':
      p.circle(6, 7, 4, '#5a5a6a').circle(5, 6, 1.5, '#8a8a9a').rect(5, 1, 2, 2, '#c9a04a').set(7, 1, '#ff8a3a');
      break;
    case 'sword':
      p.line(3, 9, 10, 2, '#d8dde6', 2).line(4, 9, 10, 3, '#9aa0a8').line(2, 7, 5, 10, '#c9a04a', 2).set(2, 10, '#6e4222');
      break;
    case 'staff':
      p.line(3, 11, 8, 4, '#8a5a2e', 2).circle(9, 3, 2.2, '#b07cff').set(8, 2, '#ffffff');
      break;
    case 'armor':
      p.rect(2, 3, 8, 7, '#8a9aaa').rect(1, 3, 2, 3, '#6a7a8a').rect(9, 3, 2, 3, '#6a7a8a').rect(4, 2, 4, 2, '#5a6a7a').rect(3, 4, 3, 2, '#c0ccd8');
      break;
    case 'robe':
      p.poly([[6, 1], [10, 11], [2, 11]], '#4fae8f').rect(5, 1, 2, 3, '#f0e8c8').line(6, 4, 6, 10, '#2f7a64');
      break;
    case 'hipotion':
      p.rect(5, 0, 2, 2, '#c8b090').ellipse(6, 7, 4.5, 4.5, '#ff8a2a').ellipse(5, 6, 1.4, 1.4, '#ffd8a0').rect(4, 2, 4, 1, '#ffffff').set(8, 9, '#fff2a0');
      break;
    case 'wing':
      p.poly([[1, 10], [4, 3], [11, 1], [9, 5], [11, 6], [8, 8], [9, 10]], '#f4f4ff').line(1, 10, 10, 2, '#a8b8d8').line(4, 9, 9, 6, '#c8d4ec');
      break;
    case 'bomb':
      p.circle(5.5, 7, 4.2, '#2a2a3a').set(4, 5, '#6a6a7a').set(3, 6, '#5a5a6a').line(7, 3, 9, 1, '#a08060').set(10, 0, '#ffd23a').set(10, 1, '#ff6a2a').set(11, 1, '#ffd23a');
      break;
    case 'axe':
      p.line(3, 11, 8, 2, '#8a5a2e', 2).poly([[6, 1], [11, 2], [11, 7], [8, 5]], '#c0c8d0').line(10, 2, 11, 6, '#ffffff');
      break;
    case 'bow':
      p.line(3, 1, 1, 6, '#8a5a2e').line(1, 6, 3, 11, '#8a5a2e').line(3, 1, 3, 11, '#e8e8e8').line(4, 6, 11, 6, '#c8a878').poly([[11, 6], [9, 4], [9, 8]], '#d8dde6').line(4, 5, 4, 7, '#ffffff');
      break;
    case 'vest':
      p.rect(2, 2, 8, 9, '#4a7a4a').rect(5, 2, 2, 5, '#2a3a2a').rect(1, 2, 2, 3, '#3a6a3a').rect(9, 2, 2, 3, '#3a6a3a').set(4, 7, '#c9a04a').set(7, 7, '#c9a04a').rect(2, 10, 8, 1, '#8a5a2e');
      break;
    case 'ring':
      p.circle(6, 7, 4, '#e8c04a').circle(6, 7, 2.4, null).set(4, 4, '#fff0a0').rect(5, 1, 3, 3, '#ff4a6a').set(5, 1, '#ffd0d8');
      break;
    case 'amulet':
      p.line(2, 1, 6, 6, '#c8c8d8').line(10, 1, 6, 6, '#c8c8d8').poly([[6, 5], [9, 8], [6, 11], [3, 8]], '#5ab0ff').set(5, 7, '#d0f0ff');
      break;
    case 'charm':
      p.rect(5, 0, 2, 2, '#c84a3a').rect(3, 2, 6, 8, '#f4ecd8').rect(4, 3, 4, 1, '#c84a3a').rect(4, 5, 4, 1, '#c84a3a').rect(4, 7, 3, 1, '#c84a3a').line(5, 10, 4, 11, '#c84a3a').line(6, 10, 7, 11, '#c84a3a');
      break;
    case 'clover':
      p.circle(4, 4, 2, '#4ab04a').circle(8, 4, 2, '#4ab04a').circle(4, 8, 2, '#5ac05a').circle(8, 8, 2, '#5ac05a').set(6, 6, '#2a7a2a').line(7, 9, 9, 11, '#2a7a2a').set(3, 3, '#a8f0a0');
      break;
    case 'coin':
      p.circle(6, 6, 4.6, '#e8c04a').circle(6, 6, 3, '#f8d860').rect(5, 4, 2, 5, '#a07a20').set(4, 3, '#ffffff');
      break;
    case 'lens':
      p.circle(5, 5, 4, '#c9a04a').circle(5, 5, 2.8, '#a8e0ff').set(4, 3, '#ffffff').line(8, 8, 11, 11, '#6e4222', 2);
      break;
    case 'letter':
      p.rect(1, 3, 10, 7, '#f4ecd8').line(1, 3, 6, 7, '#b8a888').line(10, 3, 6, 7, '#b8a888').rect(5, 6, 2, 2, '#c0443a');
      break;
    case 'pendant':
      p.line(3, 1, 6, 4, '#c8c8d8').line(9, 1, 6, 4, '#c8c8d8').circle(6, 7, 3.4, '#c8c8d8').circle(6, 7, 2, '#8a8aa8').set(5, 6, '#ffffff');
      break;
    case 'mushroom':
      p.rect(5, 6, 2, 5, '#e0e8f4').ellipse(6, 5, 5, 3.4, '#6a8aff').set(4, 3, '#d0e0ff').set(8, 4, '#d0e0ff').set(6, 2, '#ffffff');
      break;
    case 'ore':
      p.poly([[1, 10], [3, 5], [7, 6], [11, 9], [9, 11], [2, 11]], '#6a6878').poly([[4, 6], [6, 1], [8, 6]], '#5fe3d6').poly([[6, 1], [6, 6], [4, 6]], '#b9fff6').poly([[8, 7], [10, 3], [11, 8]], '#2fa8b8');
      break;
    case 'gem':
      p.poly([[6, 0], [11, 5], [6, 11], [1, 5]], '#7af0ff').poly([[6, 0], [6, 11], [1, 5]], '#c8ffff').line(1, 5, 11, 5, '#3ac0e0').set(4, 3, '#ffffff');
      break;
  }
  return p.outline(OUT);
}
