// 절차적 타일 생성 (16x16 도트). 맵 문자 하나 = 타일 하나.
import { Px } from '../engine/pixel';
import { mulberry32, hash2 } from '../engine/util';

export const TILE = 16;

export const SOLID = new Set('TYBr~FRQGWwDapMXlK#*v%Isjuh'.split(''));
export const ENCOUNTER_TILES = new Set('.,":m_oq'.split(''));
/** 밟으면 독에 걸리는 늪 */
export const BOG_TILE = 'q';

export type Theme = 'village' | 'forest' | 'cave' | 'depths' | 'lake' | 'marsh' | 'temple';

const C = {
  grass: ['#5aa24a', '#74bd5c', '#468a3e', '#3a7535'],
  dgrass: ['#3f7a3e', '#55944d', '#346a35', '#2a5a2e'],
  dirt: ['#c79f68', '#dcb880', '#a9824f', '#8d6a3e'],
  water: ['#3d83c8', '#74b8ec', '#2d65a6', '#d4ecff'],
  leaf: ['#2f7a3a', '#4fa04a', '#24592f', '#7cc35e', '#163d22'],
  pine: ['#2a6640', '#3f8a52', '#1d4a30', '#123222'],
  trunk: ['#7a4c2a', '#5a3620', '#3e2414'],
  rock: ['#8e929c', '#b8bcc6', '#62666f', '#44474e'],
  wood: ['#b07a44', '#d09a5c', '#7d5430', '#56381e'],
  roofR: ['#b5483c', '#d6654f', '#86302a', '#5e1f1c'],
  roofQ: ['#3f6fa8', '#5b8fc9', '#2c4f80', '#1d3559'],
  wall: ['#eadbbb', '#f7ecd2', '#c9b690', '#8a6a44'],
  stone: ['#b9b1a1', '#d3ccbd', '#8f877a', '#6e675c'],
  cave: ['#4c4660', '#5f5876', '#3a354b', '#2a2638', '#706892'],
  deep: ['#46384f', '#594863', '#33283c', '#221a29', '#6c5677'],
  crystal: ['#5fe3d6', '#b9fff6', '#2fa8b8', '#1c6f85'],
  rune: ['#2d2436', '#3a2f45', '#211a29', '#b06cff', '#e0b6ff'],
  starRune: ['#2a3a5a', '#3a4a70', '#1e2a44', '#6ab0ff', '#d0e8ff'],
  mgrass: ['#5a6a3a', '#6e7e48', '#46542e', '#38442a'],
  bog: ['#4a3a4a', '#5e4a5a', '#36283a', '#8a6a9a'],
  mwater: ['#3a5a4a', '#5a7a62', '#2a4438', '#8aa890'],
  marble: ['#c4c6d6', '#dcdeea', '#9a9cb4', '#7a7c96'],
  twall: ['#8a8ca8', '#a8aac4', '#6a6c88', '#3e3e5a', '#c8cae0'],
  sand: ['#e2cf98', '#f0e2b4', '#c8b47c', '#a8945e'],
  roofG: ['#3f8a7a', '#5aaa96', '#2c6a5c', '#1d4a40'],
  out: '#14201a',
};

type N = (dx: number, dy: number) => string;

function groundFor(theme: Theme) {
  return theme === 'forest' || theme === 'marsh' ? '"' : theme === 'village' || theme === 'lake' ? '.' : '_';
}
/** 동굴형 테마의 바닥/벽 팔레트 */
function caveePal(theme: Theme) {
  return theme === 'depths' ? C.deep : theme === 'temple' ? C.twall : C.cave;
}
const dgrassFor = (theme: Theme) => (theme === 'marsh' ? C.mgrass : C.dgrass);

function grassBase(p: Px, rnd: () => number, pal: string[], dense = 1) {
  p.fill(pal[0]);
  for (let i = 0; i < 14 * dense; i++) p.set(rnd() * 16, rnd() * 16, pal[2]);
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(rnd() * 14) + 1;
    const y = Math.floor(rnd() * 13) + 2;
    p.set(x, y, pal[3]);
    p.set(x - 1, y - 1, pal[3]);
    p.set(x + 1, y - 1, pal[3]);
  }
  for (let i = 0; i < 6; i++) p.set(rnd() * 16, rnd() * 16, pal[1]);
}

function caveBase(p: Px, rnd: () => number, pal: string[]) {
  p.fill(pal[0]);
  for (let i = 0; i < 18; i++) p.set(rnd() * 16, rnd() * 16, rnd() < 0.5 ? pal[2] : pal[1]);
  // 갈라진 금
  if (rnd() < 0.6) {
    let x = Math.floor(rnd() * 12) + 2;
    let y = Math.floor(rnd() * 12) + 2;
    for (let i = 0; i < 5; i++) {
      p.set(x, y, pal[2]);
      x += rnd() < 0.5 ? 1 : 0;
      y += 1;
    }
  }
}

function paintGround(p: Px, ch: string, rnd: () => number, theme: Theme) {
  if (theme === 'temple' && (ch === '_' || ch === 'o')) templeFloor(p, rnd);
  else if (ch === '_' || ch === 'o') caveBase(p, rnd, caveePal(theme));
  else if (ch === '"') grassBase(p, rnd, dgrassFor(theme), 1.3);
  else if (ch === 'n') runeFloor(p, rnd, theme === 'temple' ? C.starRune : C.rune);
  else if (ch === 'P') plaza(p);
  else grassBase(p, rnd, C.grass);
}

function plaza(p: Px) {
  p.fill(C.stone[0]);
  p.rect(0, 7, 16, 1, C.stone[2]).rect(7, 0, 1, 7, C.stone[2]).rect(15, 8, 1, 8, C.stone[2]);
  p.rect(0, 0, 7, 1, C.stone[1]).rect(8, 8, 7, 1, C.stone[1]).rect(0, 15, 16, 1, C.stone[2]);
  p.set(3, 3, C.stone[1]).set(11, 12, C.stone[1]).set(12, 3, C.stone[3]).set(4, 11, C.stone[3]);
}

function templeFloor(p: Px, rnd: () => number) {
  const M = C.marble;
  p.fill(M[0]);
  p.rect(0, 0, 16, 1, M[2]).rect(0, 8, 16, 1, M[2]).rect(0, 0, 1, 16, M[2]).rect(8, 0, 1, 8, M[2]).rect(4, 8, 1, 8, M[2]).rect(12, 8, 1, 8, M[2]);
  p.rect(1, 1, 7, 1, M[1]).rect(9, 1, 7, 1, M[1]).rect(1, 9, 3, 1, M[1]).rect(5, 9, 7, 1, M[1]);
  for (let i = 0; i < 5; i++) p.set(rnd() * 16, rnd() * 16, rnd() < 0.5 ? M[3] : M[1]);
  if (rnd() < 0.25) {
    let x = 2 + Math.floor(rnd() * 10);
    for (let y = 2; y < 7; y++) {
      p.set(x, y + (rnd() < 0.5 ? 8 : 0), M[3]);
      x += rnd() < 0.5 ? 1 : -1;
    }
  }
}

function bog(p: Px, rnd: () => number, frame: number) {
  const B = C.bog;
  p.fill(B[0]);
  for (let i = 0; i < 16; i++) p.set(rnd() * 16, rnd() * 16, rnd() < 0.5 ? B[1] : B[2]);
  const bx = 3 + Math.floor(rnd() * 9);
  const by = 3 + Math.floor(rnd() * 9);
  if (frame) p.circle(bx, by, 1.6, B[3]).set(bx - 1, by - 1, '#c8a8d8');
  else p.set(bx, by, B[3]);
  p.set(bx + 4 - frame * 2, by + 3, B[3]);
}

function reeds(p: Px, rnd: () => number) {
  const t = new Px(16, 16);
  for (let i = 0; i < 6; i++) {
    const x = 1 + Math.floor(rnd() * 14);
    const top = 2 + Math.floor(rnd() * 5);
    t.line(x, 15, x + (rnd() < 0.5 ? -1 : 1), top, i % 2 ? '#7a9a4a' : '#5a7a34');
    if (rnd() < 0.6) t.rect(x, top, 2, 3, '#7a4a2a').set(x, top, '#a06a3a');
  }
  t.outline('#22301a');
  p.stamp(t, 0, 0);
}

function deadTree(p: Px, rnd: () => number) {
  const t = new Px(16, 16);
  const c = ['#6a5a4a', '#8a7a64', '#4a3e32'];
  t.rect(6, 6, 4, 10, c[0]).rect(6, 6, 1, 10, c[1]).rect(9, 6, 1, 10, c[2]);
  t.line(7, 8, 2, 3, c[0], 2).line(3, 4, 1, 1, c[0]).line(9, 7, 14, 2, c[0], 2).line(12, 4, 15, 5, c[0]);
  t.line(8, 6, 8, 1, c[0]);
  if (rnd() < 0.5) t.rect(4, 13, 3, 2, '#4a5a2e');
  t.set(8, 10, '#2a2018').set(7, 11, '#2a2018');
  t.outline('#1e1812');
  p.stamp(t, 0, 0);
}

function statue(p: Px) {
  const t = new Px(16, 16);
  const S = ['#b8bace', '#dcdeea', '#8a8ca4'];
  t.rect(3, 12, 10, 4, S[2]).rect(3, 12, 10, 1, S[1]);
  t.poly([[8, 3], [12, 12], [4, 12]], S[0]);
  t.poly([[8, 3], [8, 12], [4, 12]], S[1]);
  t.circle(8, 3, 2.2, S[0]).set(7, 2, S[1]);
  t.poly([[5, 6], [1, 2], [3, 8]], S[1]).poly([[11, 6], [15, 2], [13, 8]], S[0]);
  t.rect(7, 7, 2, 2, '#6ab0ff');
  t.outline('#3e3e5a');
  p.stamp(t, 0, 0);
}

function carpet(p: Px, n: N) {
  p.fill('#2a4a8a');
  for (let y = 2; y < 16; y += 4) for (let x = (y / 2) % 4; x < 16; x += 4) p.set(x, y, '#4a6aaa');
  const c = (ch: string) => ch === 'y';
  if (!c(n(-1, 0))) p.rect(0, 0, 2, 16, '#e8c04a').rect(2, 0, 1, 16, '#a07a20');
  if (!c(n(1, 0))) p.rect(14, 0, 2, 16, '#e8c04a').rect(13, 0, 1, 16, '#a07a20');
  if (!c(n(0, -1))) p.rect(0, 0, 16, 2, '#e8c04a');
  if (!c(n(0, 1))) p.rect(0, 14, 16, 2, '#e8c04a');
}

/** 신전 외벽(h)과 정문(H) */
function templeFacade(p: Px, n: N, gate: boolean) {
  const M = C.marble;
  p.fill(M[0]);
  for (let y = 0; y < 16; y += 4) {
    const off = (y / 4) % 2 ? 4 : 0;
    p.rect(0, y + 3, 16, 1, M[2]);
    for (let x = off; x < 16; x += 8) p.rect(x, y, 1, 3, M[2]);
    p.rect(0, y, 16, 1, M[1]);
  }
  if (n(0, -1) !== 'h' && n(0, -1) !== 'H') p.rect(0, 0, 16, 2, '#e8c04a').rect(0, 2, 16, 1, '#a07a20');
  if (gate) {
    p.rect(3, 3, 10, 13, '#1a1a30').ellipse(8, 4, 5, 3, '#1a1a30');
    p.rect(4, 6, 8, 10, '#0e0e1e');
    p.rect(2, 3, 1, 13, '#e8c04a').rect(13, 3, 1, 13, '#e8c04a');
    p.set(8, 2, '#6ab0ff').set(7, 2, '#d0e8ff');
  }
}

function sand(p: Px, rnd: () => number) {
  const S = C.sand;
  p.fill(S[0]);
  for (let i = 0; i < 12; i++) p.set(rnd() * 16, rnd() * 16, rnd() < 0.5 ? S[1] : S[2]);
  if (rnd() < 0.2) p.rect(rnd() * 12, rnd() * 12, 3, 2, '#f4e8d0').set(rnd() * 16, rnd() * 16, '#e88a7a');
}

function runeFloor(p: Px, rnd: () => number, r = C.rune) {
  p.fill(r[0]);
  p.rect(0, 0, 16, 1, r[2]).rect(0, 0, 1, 16, r[2]).rect(1, 1, 14, 1, r[1]);
  for (let i = 0; i < 8; i++) p.set(rnd() * 16, rnd() * 16, r[1]);
  if (rnd() < 0.25) {
    p.rect(5, 5, 6, 1, r[3]).rect(5, 10, 6, 1, r[3]).rect(5, 5, 1, 6, r[3]).rect(10, 5, 1, 6, r[3]);
    p.set(7, 7, r[4]).set(8, 8, r[4]);
  }
}

function tree(p: Px, rnd: () => number) {
  const L = C.leaf;
  const t = new Px(16, 16);
  t.rect(6, 10, 4, 6, C.trunk[0]).rect(9, 10, 1, 6, C.trunk[1]).set(6, 15, C.trunk[1]);
  const ox = rnd() < 0.5 ? 0 : 1;
  t.shade(8 + ox * 0.5, 6.5, 7.2, 6.5, L[0], L[1], L[2], L[3]);
  for (let i = 0; i < 6; i++) t.set(3 + rnd() * 10, 2 + rnd() * 9, rnd() < 0.5 ? L[2] : L[1]);
  t.outline(L[4]);
  p.stamp(t, 0, 0);
}

function pine(p: Px, rnd: () => number) {
  const L = C.pine;
  const t = new Px(16, 16);
  t.rect(7, 12, 2, 4, C.trunk[1]);
  t.poly([[8, 0], [14, 7], [2, 7]], L[0]);
  t.poly([[8, 3], [15, 12], [1, 12]], L[0]);
  t.poly([[8, 3], [8, 12], [1, 12]], L[1]);
  t.poly([[8, 0], [8, 7], [2, 7]], L[1]);
  t.rect(9, 9, 5, 3, L[2]);
  if (rnd() < 0.5) t.set(5, 9, L[2]);
  t.outline(L[3]);
  p.stamp(t, 0, 0);
}

function bush(p: Px, rnd: () => number) {
  const L = C.leaf;
  const t = new Px(16, 16);
  t.shade(8, 10, 6.5, 5, L[0], L[1], L[2], L[3]);
  if (rnd() < 0.6) t.set(5, 9, '#e24b5a').set(10, 11, '#e24b5a').set(8, 8, '#e24b5a');
  t.outline(L[4]);
  p.stamp(t, 0, 0);
}

function rock(p: Px, rnd: () => number) {
  const R = C.rock;
  const t = new Px(16, 16);
  t.shade(8, 10, 6.5, 4.8, R[0], R[1], R[2]);
  t.line(5, 9, 8, 11, R[2]);
  if (rnd() < 0.5) t.rect(3, 12, 3, 1, '#4f9a45');
  t.outline(R[3]);
  p.stamp(t, 0, 0);
}

function water(p: Px, x: number, y: number, frame: number, n: N, theme: Theme) {
  const W = theme === 'cave' || theme === 'depths' ? ['#2b4f86', '#4c7dbd', '#1f3a66', '#9cc8ff'] : theme === 'marsh' ? C.mwater : theme === 'temple' ? ['#3a7ac8', '#7ac0f0', '#2a5aa0', '#e0f4ff'] : C.water;
  p.fill(W[0]);
  for (let i = 0; i < 3; i++) {
    const yy = (i * 5 + 2 + (frame ? 1 : 0) + (x % 2)) % 16;
    const xx = ((i * 7 + x * 5 + y * 3 + frame * 3) % 12) + 1;
    p.rect(xx, yy, 3, 1, W[1]);
    p.set(xx + 1, yy - 1, W[3]);
  }
  const isW = (c: string) => c === '~' || c === '%' || c === '=';
  if (!isW(n(0, -1))) p.rect(0, 0, 16, 2, W[3]).rect(0, 2, 16, 1, W[1]);
  if (!isW(n(0, 1))) p.rect(0, 14, 16, 2, W[2]);
  if (!isW(n(-1, 0))) p.rect(0, 0, 1, 16, W[2]);
  if (!isW(n(1, 0))) p.rect(15, 0, 1, 16, W[2]);
}

function bridge(p: Px, n: N) {
  const Wd = C.wood;
  const horizontal = n(-1, 0) === '=' || n(1, 0) === '=';
  p.fill(Wd[0]);
  if (horizontal) {
    for (let x = 0; x < 16; x += 4) p.rect(x, 1, 1, 14, Wd[2]).rect(x + 1, 1, 1, 14, Wd[1]);
    p.rect(0, 0, 16, 2, Wd[3]).rect(0, 14, 16, 2, Wd[3]).rect(0, 2, 16, 1, Wd[2]);
  } else {
    for (let y = 0; y < 16; y += 4) p.rect(1, y, 14, 1, Wd[2]).rect(1, y + 1, 14, 1, Wd[1]);
    p.rect(0, 0, 2, 16, Wd[3]).rect(14, 0, 2, 16, Wd[3]);
  }
}

function fence(p: Px, n: N) {
  const Wd = C.wood;
  const t = new Px(16, 16);
  const l = n(-1, 0) === 'F';
  const r = n(1, 0) === 'F';
  t.rect(l ? 0 : 5, 6, (l ? 5 : 0) + 6 + (r ? 5 : 0), 2, Wd[0]);
  t.rect(l ? 0 : 5, 11, (l ? 5 : 0) + 6 + (r ? 5 : 0), 2, Wd[0]);
  t.rect(6, 3, 4, 12, Wd[1]).rect(9, 3, 1, 12, Wd[2]);
  t.outline(Wd[3]);
  p.stamp(t, 0, 0);
}

function roof(p: Px, n: N, ch: string) {
  const R = ch === 'Q' ? C.roofQ : ch === 'G' ? C.roofG : C.roofR;
  p.fill(R[0]);
  for (let y = 1; y < 16; y += 4) {
    p.rect(0, y + 2, 16, 1, R[2]);
    const off = (y >> 2) % 2 ? 0 : 4;
    for (let x = off; x < 16; x += 8) p.rect(x, y - 1, 1, 3, R[2]);
    p.rect(0, y - 1, 16, 1, R[1]);
  }
  if (n(0, -1) !== ch) p.rect(0, 0, 16, 2, R[3]).rect(0, 2, 16, 1, R[1]);
  if (n(0, 1) !== ch) p.rect(0, 13, 16, 3, R[3]).rect(0, 12, 16, 1, R[2]);
  if (n(-1, 0) !== ch) p.rect(0, 0, 2, 16, R[3]);
  if (n(1, 0) !== ch) p.rect(14, 0, 2, 16, R[3]);
}

function wallBase(p: Px, n: N) {
  const Wl = C.wall;
  p.fill(Wl[0]);
  p.rect(0, 0, 16, 2, Wl[2]);
  p.rect(0, 13, 16, 3, C.stone[2]).rect(0, 13, 16, 1, C.stone[3]);
  for (let x = 2; x < 16; x += 5) p.set(x, 14, C.stone[1]);
  const isWall = (c: string) => c === 'W' || c === 'w' || c === 'D';
  if (!isWall(n(-1, 0))) p.rect(0, 0, 2, 13, Wl[3]);
  if (!isWall(n(1, 0))) p.rect(14, 0, 2, 13, Wl[3]);
}

function windowTile(p: Px, n: N) {
  wallBase(p, n);
  p.rect(4, 3, 8, 8, C.wood[3]);
  p.rect(5, 4, 6, 6, '#86c3e6').rect(5, 4, 3, 3, '#cdeeff');
  p.rect(7, 4, 1, 6, C.wood[2]).rect(5, 6, 6, 1, C.wood[2]);
  p.rect(3, 11, 10, 1, C.wood[1]);
}

function door(p: Px, n: N) {
  wallBase(p, n);
  p.rect(4, 2, 8, 14, C.wood[3]);
  p.rect(5, 3, 6, 13, C.wood[0]).rect(5, 3, 6, 1, C.wood[1]);
  p.rect(7, 4, 1, 12, C.wood[2]);
  p.set(9, 9, '#ffd75e');
}

function awning(p: Px, x: number) {
  for (let i = 0; i < 16; i++) {
    const red = Math.floor((x * 16 + i) / 4) % 2 === 0;
    p.rect(i, 0, 1, 13, red ? '#cf4a3c' : '#f4e7cf');
  }
  p.rect(0, 0, 16, 2, '#8a2d25');
  for (let i = 0; i < 16; i += 4) p.rect(i + 1, 13, 2, 2, Math.floor((x * 16 + i) / 4) % 2 === 0 ? '#cf4a3c' : '#f4e7cf');
  p.rect(0, 12, 16, 1, 'rgba(0,0,0,0)');
}

function post(p: Px) {
  plaza(p);
  p.rect(6, 0, 4, 16, C.wood[0]).rect(9, 0, 1, 16, C.wood[2]).rect(6, 0, 1, 16, C.wood[1]);
}

function counter(p: Px, x: number) {
  plaza(p);
  p.rect(0, 3, 16, 13, C.wood[2]).rect(0, 3, 16, 3, C.wood[1]).rect(0, 6, 16, 1, C.wood[3]);
  for (let i = 1; i < 16; i += 5) p.rect(i, 8, 1, 7, C.wood[3]);
  const goods = [['#e2453a', '#ff8a6a'], ['#7cc35e', '#b6ef8a'], ['#6aa8ff', '#c4e2ff'], ['#e8c04a', '#fff0a0']];
  const g = goods[x % goods.length];
  p.ellipse(5, 2.5, 2.5, 2, g[0]).set(4, 1, g[1]);
  p.ellipse(11, 2.5, 2.5, 2, goods[(x + 1) % 4][0]).set(10, 1, goods[(x + 1) % 4][1]);
}

function well(p: Px) {
  const t = new Px(16, 16);
  t.ellipse(8, 9, 7, 5.5, C.stone[0]);
  t.ellipse(8, 8.5, 4.5, 3.2, '#1d3a5e');
  t.ellipse(8, 9.5, 3.4, 1.8, '#3d6fa8');
  t.rect(1, 11, 14, 2, C.stone[2]);
  t.outline(C.stone[3]);
  p.stamp(t, 0, 0);
}

function stoneLantern(p: Px) {
  const t = new Px(16, 16);
  t.rect(5, 12, 6, 3, C.stone[2]).rect(6, 9, 4, 3, C.stone[0]);
  t.rect(4, 4, 8, 5, C.stone[0]).rect(6, 5, 4, 3, '#ffd36a').set(7, 6, '#fff4c0');
  t.poly([[8, 0], [14, 4], [2, 4]], C.stone[1]);
  t.outline(C.stone[3]);
  p.stamp(t, 0, 0);
}

function farm(p: Px, rnd: () => number) {
  p.fill('#7a5232');
  for (let y = 1; y < 16; y += 5) {
    p.rect(0, y + 3, 16, 1, '#5e3c22');
    for (let x = 2; x < 16; x += 5) {
      p.rect(x, y, 3, 2, '#5fb04a').set(x + 1, y - 1, '#8fd86a');
      if (rnd() < 0.3) p.set(x + 1, y + 1, '#e8c04a');
    }
  }
}

function mushrooms(p: Px, rnd: () => number) {
  const spots = [[4 + rnd() * 3, 9 + rnd() * 3], [10 + rnd() * 3, 5 + rnd() * 4]];
  for (const [x, y] of spots) {
    const t = new Px(16, 16);
    t.rect(x, y + 1, 2, 3, '#f0e2c4');
    t.ellipse(x + 1, y + 0.5, 2.6, 1.8, '#d9443a');
    t.set(x, y, '#ffffff');
    t.outline('#3a1a14');
    p.stamp(t, 0, 0);
  }
}

function flowers(p: Px, rnd: () => number) {
  const cols = ['#f48fb1', '#ffe066', '#ffffff', '#b39dff'];
  for (let i = 0; i < 3; i++) {
    const x = 2 + Math.floor(rnd() * 12);
    const y = 2 + Math.floor(rnd() * 12);
    const c = cols[Math.floor(rnd() * cols.length)];
    p.set(x, y - 1, c).set(x - 1, y, c).set(x + 1, y, c).set(x, y + 1, c).set(x, y, '#ffcf3a');
  }
}

function cliff(p: Px, n: N, rnd: () => number) {
  const R = ['#7c6a58', '#9c8670', '#5a4b3e', '#3c3129'];
  p.fill(R[0]);
  for (let y = 0; y < 16; y += 5) {
    const off = (y / 5) % 2 ? 3 : 0;
    for (let x = -off; x < 16; x += 7) {
      p.rect(x + 1, y + 1, 5, 3, R[1]);
      p.rect(x + 1, y + 4, 6, 1, R[2]);
      p.rect(x + 6, y + 1, 1, 3, R[2]);
    }
  }
  for (let i = 0; i < 6; i++) p.set(rnd() * 16, rnd() * 16, R[3]);
  if (n(0, 1) !== 'K' && n(0, 1) !== '^') p.rect(0, 14, 16, 2, R[3]);
  if (n(0, -1) === null || n(0, -1) === '') p.rect(0, 0, 16, 2, '#2f6a33');
}

function caveMouth(p: Px, theme: Theme) {
  if (theme === 'forest') {
    cliff(p, () => 'K', mulberry32(9));
    p.ellipse(8, 12, 6.5, 10, '#100c14').ellipse(8, 13, 4.5, 8, '#05040a');
  } else {
    caveBase(p, mulberry32(4), C.cave);
    p.rect(3, 0, 10, 16, 'rgba(255,240,180,0.0)');
    for (let y = 0; y < 16; y++) p.rect(4, y, 8, 1, y > 10 ? '#cfe8a8' : y > 5 ? '#a8c890' : '#8aa878');
  }
}

function caveWall(p: Px, n: N, rnd: () => number, theme: Theme) {
  const P = caveePal(theme);
  const below = n(0, 1);
  const face = below !== '#' && below !== '';
  if (face) {
    p.fill(P[1]);
    for (let y = 0; y < 16; y += 4) {
      const off = (y / 4) % 2 ? 4 : 0;
      p.rect(0, y + 3, 16, 1, P[2]);
      for (let x = off; x < 16; x += 8) p.rect(x, y, 1, 3, P[2]);
      p.rect(0, y, 16, 1, P[4]);
    }
    p.rect(0, 14, 16, 2, P[3]);
  } else {
    p.fill(P[3]);
    for (let i = 0; i < 10; i++) p.set(rnd() * 16, rnd() * 16, P[2]);
    const isWall = (c: string) => c === '#' || c === '';
    if (!isWall(n(0, -1))) p.rect(0, 0, 16, 2, P[2]);
    if (!isWall(n(-1, 0))) p.rect(0, 0, 1, 16, P[2]);
    if (!isWall(n(1, 0))) p.rect(15, 0, 1, 16, P[2]);
  }
}

function crystal(p: Px, rnd: () => number) {
  const K = C.crystal;
  const t = new Px(16, 16);
  const big = rnd() < 0.5;
  t.poly([[8, big ? 1 : 3], [11, 6], [10, 15], [6, 15], [5, 6]], K[0]);
  t.poly([[8, big ? 1 : 3], [8, 15], [6, 15], [5, 6]], K[1]);
  t.poly([[3, 8], [6, 11], [5, 15], [2, 15], [1, 11]], K[2]);
  t.poly([[13, 7], [15, 11], [14, 15], [11, 15], [11, 10]], K[0]);
  t.outline(K[3]);
  p.stamp(t, 0, 0);
}

function stalagmite(p: Px, theme: Theme) {
  const P = caveePal(theme);
  const t = new Px(16, 16);
  t.poly([[8, 1], [12, 15], [4, 15]], P[1]);
  t.poly([[8, 1], [8, 15], [4, 15]], P[4]);
  t.rect(3, 14, 10, 2, P[2]);
  t.outline(P[3]);
  p.stamp(t, 0, 0);
}

function pillar(p: Px, theme: Theme) {
  const t = new Px(16, 16);
  if (theme === 'temple') {
    const M = C.marble;
    t.rect(3, 13, 10, 3, M[2]).rect(4, 2, 8, 11, M[0]).rect(4, 2, 2, 11, M[1]).rect(10, 2, 2, 11, M[2]);
    t.rect(3, 0, 10, 2, M[2]).rect(3, 0, 10, 1, M[1]);
    for (const x of [6, 8]) t.rect(x, 3, 1, 9, M[2]);
    t.rect(6, 6, 4, 2, '#e8c04a').set(7, 6, '#6ab0ff').set(8, 6, '#6ab0ff');
    t.outline('#3e3e5a');
    p.stamp(t, 0, 0);
    return;
  }
  t.rect(3, 13, 10, 3, '#4a3d55').rect(4, 2, 8, 11, '#6a5a78').rect(4, 2, 2, 11, '#8a78a0').rect(10, 2, 2, 11, '#4a3d55');
  t.rect(3, 0, 10, 2, '#4a3d55');
  t.ellipse(8, 7, 1.6, 2, '#c07cff').set(7, 6, '#f0d0ff');
  t.outline('#1a1222');
  p.stamp(t, 0, 0);
}

function stairs(p: Px, down: boolean, theme: Theme) {
  const P = caveePal(theme);
  if (down) {
    p.fill(P[3]);
    for (let i = 0; i < 4; i++) p.rect(1 + i, 2 + i * 3, 14 - i * 2, 2, i % 2 ? P[2] : P[1]);
    p.rect(0, 0, 16, 1, P[4]);
  } else {
    if (theme === 'temple') templeFloor(p, mulberry32(77));
    else caveBase(p, mulberry32(77), P);
    for (let i = 0; i < 4; i++) p.rect(2, 2 + i * 3, 12, 2, i % 2 ? P[4] : P[1]).rect(2, 4 + i * 3, 12, 1, P[2]);
  }
}

/** 타일 하나 그리기 */
export function paintTile(ch: string, x: number, y: number, n: N, theme: Theme, frame: number): Px {
  const p = new Px(16, 16);
  const rnd = mulberry32(Math.floor(hash2(x, y, ch.charCodeAt(0)) * 1e9));
  const ground = groundFor(theme);
  switch (ch) {
    case '.': grassBase(p, rnd, C.grass); break;
    case ',': grassBase(p, rnd, theme === 'forest' || theme === 'marsh' ? dgrassFor(theme) : C.grass); flowers(p, rnd); break;
    case '"': grassBase(p, rnd, dgrassFor(theme), 1.3); break;
    case 'm': grassBase(p, rnd, dgrassFor(theme), 1.3); mushrooms(p, rnd); break;
    case 'q': bog(p, rnd, frame); break;
    case 'j': paintGround(p, ground, rnd, theme); reeds(p, rnd); break;
    case 'u': paintGround(p, ground, rnd, theme); statue(p); break;
    case 'y': carpet(p, n); break;
    case 'z': sand(p, rnd); break;
    case 'h': templeFacade(p, n, false); break;
    case 'H': templeFacade(p, n, true); break;
    case ':': dirtPath(p, rnd, n, theme); break;
    case 'f': farm(p, rnd); break;
    case 'T': paintGround(p, ground, rnd, theme); if (theme === 'marsh') deadTree(p, rnd); else tree(p, rnd); break;
    case 'Y': paintGround(p, ground, rnd, theme); pine(p, rnd); break;
    case 'B': paintGround(p, ground, rnd, theme); bush(p, rnd); break;
    case 'r': paintGround(p, ground, rnd, theme); rock(p, rnd); break;
    case 's': paintGround(p, ground, rnd, theme); break;
    case '~': case '%': water(p, x, y, frame, n, theme); break;
    case '=': bridge(p, n); break;
    case 'F': paintGround(p, ground, rnd, theme); fence(p, n); break;
    case 'R': case 'Q': case 'G': roof(p, n, ch); break;
    case 'W': wallBase(p, n); break;
    case 'w': windowTile(p, n); break;
    case 'D': door(p, n); break;
    case 'P': plaza(p); break;
    case 'a': awning(p, x); break;
    case 'p': post(p); break;
    case 'M': counter(p, x); break;
    case 'X': grassBase(p, rnd, C.grass); well(p); break;
    case 'l': plaza(p); stoneLantern(p); break;
    case 'K': cliff(p, n, rnd); break;
    case '^': caveMouth(p, theme); break;
    case '_': paintGround(p, '_', rnd, theme); break;
    case 'o': {
      const P = caveePal(theme);
      paintGround(p, '_', rnd, theme);
      for (let i = 0; i < 3; i++) {
        const px = 2 + rnd() * 11;
        const py = 3 + rnd() * 10;
        p.rect(px, py, 2, 2, P[4]).set(px + 1, py + 1, P[2]);
      }
      break;
    }
    case '#': caveWall(p, n, rnd, theme); break;
    case '*': paintGround(p, '_', rnd, theme); crystal(p, rnd); break;
    case 'v': paintGround(p, '_', rnd, theme); stalagmite(p, theme); break;
    case 'n': paintGround(p, 'n', rnd, theme); break;
    case 'I': if (theme === 'temple') templeFloor(p, rnd); else runeFloor(p, rnd); pillar(p, theme); break;
    case '>': stairs(p, true, theme); break;
    case '<': stairs(p, false, theme); break;
    default: p.fill('#ff00ff');
  }
  return p;
}

function dirtPath(p: Px, rnd: () => number, n: N, theme: Theme) {
  const D = C.dirt;
  p.fill(D[0]);
  for (let i = 0; i < 10; i++) p.set(rnd() * 16, rnd() * 16, D[2]);
  for (let i = 0; i < 5; i++) p.set(rnd() * 16, rnd() * 16, D[1]);
  for (let i = 0; i < 2; i++) p.rect(rnd() * 14, rnd() * 14, 2, 1, D[3]);
  const G = theme === 'forest' || theme === 'marsh' ? dgrassFor(theme) : C.grass;
  const pathy = (c: string) => c === ':' || c === '=' || c === 'P' || c === '^' || c === '' || c === 'D';
  const edge = (horizontal: boolean, at: number) => {
    for (let i = 0; i < 16; i++) {
      const d = 1 + Math.floor(rnd() * 2.2);
      for (let k = 0; k < d; k++) {
        const pos = at === 0 ? k : 15 - k;
        if (horizontal) p.set(i, pos, k === d - 1 ? G[2] : G[0]);
        else p.set(pos, i, k === d - 1 ? G[2] : G[0]);
      }
    }
  };
  if (!pathy(n(0, -1))) edge(true, 0);
  if (!pathy(n(0, 1))) edge(true, 15);
  if (!pathy(n(-1, 0))) edge(false, 0);
  if (!pathy(n(1, 0))) edge(false, 15);
}

/** 맵 전체를 1배율 캔버스로 미리 그린다 (물 애니메이션용 2프레임) */
export function renderMap(rows: string[], theme: Theme): HTMLCanvasElement[] {
  const h = rows.length;
  const w = rows[0].length;
  const cache = new Map<string, HTMLCanvasElement>();
  const frames: HTMLCanvasElement[] = [];
  for (let f = 0; f < 2; f++) {
    const c = document.createElement('canvas');
    c.width = w * TILE;
    c.height = h * TILE;
    const g = c.getContext('2d')!;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        const n: N = (dx, dy) => rows[y + dy]?.[x + dx] ?? '';
        const animated = ch === '~' || ch === '%' || ch === 'q';
        if (f === 1 && !animated) {
          g.drawImage(frames[0], x * TILE, y * TILE, TILE, TILE, x * TILE, y * TILE, TILE, TILE);
          continue;
        }
        // 이웃 의존 타일은 캐시하지 않음 (변형이 많아서)
        const key = 'TYBrsXlmf*vIo_.,"jzu'.includes(ch) ? `${ch}:${Math.floor(hash2(x, y, 3) * 4)}:${theme}` : '';
        let tc = key ? cache.get(key) : undefined;
        if (!tc) {
          tc = paintTile(ch, key ? Math.floor(hash2(x, y, 3) * 4) : x, key ? 0 : y, n, theme, f).toCanvas();
          if (key) cache.set(key, tc);
        }
        g.drawImage(tc, x * TILE, y * TILE);
      }
    frames.push(c);
  }
  return frames;
}
