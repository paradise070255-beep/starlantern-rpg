// 몬스터 도트 (절차적 도형 + 자동 외곽선). 모두 오른쪽(파티 쪽)을 바라본다.
import { Px } from '../engine/pixel';

const OUT = '#170f1c';

function jelly(): Px {
  const p = new Px(32, 32);
  const [b, l, d, h] = ['#5fd16a', '#a8f0a0', '#2f9a4a', '#eaffe4'];
  p.poly([[16, 4], [21, 13], [11, 13]], b);
  p.shade(16, 20.5, 12.5, 9, b, l, d, h);
  p.rect(5, 28, 22, 1, d);
  p.rect(11, 17, 2, 4, '#173018').rect(19, 17, 2, 4, '#173018').set(11, 17, '#ffffff').set(19, 17, '#ffffff');
  p.rect(9, 22, 2, 1, '#ff9aa8').rect(21, 22, 2, 1, '#ff9aa8');
  p.rect(14, 23, 4, 1, '#173018').set(14, 22, '#173018').set(17, 22, '#173018');
  p.rect(10, 11, 3, 2, h);
  return p.outline(OUT);
}

function sporecap(): Px {
  const p = new Px(32, 32);
  p.ellipse(11, 29, 3.5, 1.6, '#b59f7a').ellipse(21, 29, 3.5, 1.6, '#b59f7a');
  p.shade(16, 22, 6.5, 7.5, '#efe0c0', '#fff6e0', '#c9b48e');
  const cap = new Px(32, 32);
  cap.shade(16, 14, 14.5, 10, '#d0453a', '#f07060', '#922a24', '#ffb0a0');
  for (let y = 17; y < 32; y++) for (let x = 0; x < 32; x++) cap.set(x, y, null);
  for (const [x, y, rx, ry] of [[10, 8, 2.2, 1.6], [20, 7, 2.8, 2], [15, 12, 1.6, 1.2], [25, 12, 1.6, 1.3], [6, 13, 1.4, 1.1]]) cap.ellipse(x, y, rx, ry, '#fff4ea');
  p.stamp(cap, 0, 0);
  p.rect(3, 16, 26, 1, '#7a4a3a');
  p.rect(12, 19, 2, 3, '#2a1010').rect(18, 19, 2, 3, '#2a1010');
  p.line(11, 18, 14, 19, '#2a1010').line(21, 18, 18, 19, '#2a1010');
  p.rect(14, 24, 4, 1, '#2a1010');
  return p.outline(OUT);
}

function wolf(): Px {
  const p = new Px(32, 32);
  const [b, l, d] = ['#8a8f99', '#b8bdc8', '#5a5f69'];
  p.poly([[1, 12], [8, 16], [9, 20], [3, 18]], d);
  p.poly([[1, 12], [4, 14], [3, 16]], l);
  p.rect(6, 22, 3, 7, d).rect(11, 23, 3, 6, d);
  p.shade(14, 19, 9, 6, b, l, d);
  p.rect(17, 22, 3, 7, b).rect(22, 23, 3, 6, d);
  p.rect(5, 28, 4, 1, d).rect(16, 28, 5, 1, b);
  p.shade(23, 13, 6, 5.5, b, l, d);
  p.poly([[25, 11], [31, 14], [31, 17], [24, 18]], b);
  p.poly([[25, 16], [31, 17], [30, 19], [25, 19]], d);
  p.rect(30, 14, 2, 2, '#141414');
  p.poly([[18, 10], [20, 3], [23, 9]], d);
  p.poly([[22, 8], [25, 2], [27, 9]], d);
  p.set(20, 6, '#e8a0a0').set(25, 5, '#e8a0a0');
  p.rect(25, 11, 2, 2, '#ffd23a').set(26, 12, '#141414');
  p.set(27, 19, '#ffffff').set(29, 19, '#ffffff');
  p.ellipse(21, 19, 2.5, 3, l);
  p.line(8, 15, 13, 14, d).line(10, 17, 15, 16, d);
  return p.outline(OUT);
}

function bat(): Px {
  const p = new Px(32, 32);
  const [w, wd, b, bl, bd] = ['#5a3a7a', '#3e2458', '#6a4a8a', '#8f70b0', '#4a2a6a'];
  p.poly([[15, 13], [3, 5], [5, 11], [1, 15], [6, 16], [4, 21], [14, 19]], w);
  p.line(14, 14, 4, 7, wd).line(14, 16, 2, 15, wd).line(14, 18, 5, 20, wd);
  p.poly([[12, 12], [12, 5], [15, 11]], bd);
  p.shade(16, 17, 5, 6.5, b, bl, bd);
  p.rect(13, 15, 2, 2, '#ff4a4a').set(13, 15, '#ffc0c0');
  p.set(14, 21, '#ffffff');
  p.mirror();
  return p.outline(OUT);
}

function spider(): Px {
  const p = new Px(32, 32);
  const [b, l, d] = ['#3e3e60', '#5c5c84', '#24243e'];
  for (let i = 0; i < 4; i++) {
    const sy = 15 + i * 2;
    const kx = 7 - i;
    const ky = 9 + i * 3;
    p.line(14, sy, kx, ky, d, 2);
    p.line(kx, ky, 2 + i * 2, 24 + i * 2, d, 1);
  }
  p.shade(16, 14, 8, 7, b, l, d);
  p.poly([[11, 9], [13, 2], [15, 9]], '#6ff0e0');
  p.poly([[13, 2], [13, 9], [11, 9]], '#c8fff6');
  p.poly([[6, 12], [7, 6], [10, 11]], '#39b7c9');
  p.shade(16, 22, 5.5, 4, b, l, d);
  p.set(13, 21, '#ff4040').set(14, 23, '#ff4040').set(15, 21, '#ff7070');
  p.line(15, 25, 14, 28, '#d8d8e8');
  p.mirror();
  // 비대칭 수정 하나 더
  p.poly([[19, 8], [22, 1], [24, 8]], '#6ff0e0');
  p.poly([[22, 1], [22, 8], [24, 8]], '#2fa8b8');
  return p.outline(OUT);
}

function golem(): Px {
  const p = new Px(32, 32);
  const [b, l, d] = ['#8a8478', '#aca698', '#5e584e'];
  p.rect(9, 24, 6, 7, d).rect(9, 24, 6, 1, b);
  p.shade(5, 17, 4, 7, b, l, d);
  p.shade(5, 25, 4.5, 3.5, b, l, d);
  p.shade(16, 17, 10, 9, b, l, d);
  p.shade(16, 6.5, 5, 4.5, b, l, d);
  p.rect(12, 6, 3, 2, '#5ff0ff').set(12, 6, '#d8ffff');
  p.ellipse(16, 17, 2.6, 2.6, '#3fc8e0').set(15, 16, '#d8ffff').set(16, 17, '#9ff6ff');
  p.line(10, 12, 13, 15, d).line(9, 20, 12, 22, d);
  p.rect(3, 12, 3, 2, '#5aa24a').rect(10, 9, 2, 1, '#5aa24a');
  p.mirror();
  p.rect(26, 11, 2, 2, '#6cb65a');
  return p.outline(OUT);
}

function skeleton(): Px {
  const p = new Px(32, 32);
  const [b, l, d] = ['#e8e4d4', '#ffffff', '#b8b2a0'];
  p.line(12, 24, 11, 30, d, 2).line(16, 24, 17, 30, d, 2);
  p.rect(9, 30, 4, 1, d).rect(16, 30, 4, 1, d);
  p.ellipse(14, 23, 4.5, 2, d);
  p.rect(13, 13, 2, 10, d);
  for (let y = 14; y <= 20; y += 2) p.rect(9 + (y > 18 ? 1 : 0), y, 11 - (y > 18 ? 2 : 0), 1, b);
  p.line(9, 14, 6, 20, d, 2);
  p.shade(5, 21, 4, 5, '#6a5a4a', '#8a7a6a', '#4a3a2a');
  p.ellipse(5, 21, 1.4, 1.6, '#c9a04a');
  p.line(19, 14, 23, 19, d, 2);
  p.line(23, 19, 29, 4, '#9aa0a8', 2);
  p.line(24, 18, 29, 5, '#d8dde6');
  p.set(27, 9, '#a0603a').set(26, 12, '#a0603a');
  p.rect(21, 18, 5, 2, '#6a4a2a');
  p.shade(14, 7, 5.5, 5, b, l, d);
  p.rect(11, 6, 2, 3, '#1a1010').rect(15, 6, 2, 3, '#1a1010').set(12, 7, '#ff4a4a').set(16, 7, '#ff4a4a');
  p.rect(13, 9, 1, 1, '#1a1010');
  p.rect(11, 11, 7, 2, d).set(12, 11, '#1a1010').set(14, 11, '#1a1010').set(16, 11, '#1a1010');
  return p.outline(OUT);
}

function wisp(): Px {
  const p = new Px(32, 32);
  p.poly([[16, 1], [25, 13], [25, 21], [16, 28], [7, 21], [7, 13]], '#3a2a5a');
  p.poly([[9, 23], [12, 31], [14, 25], [17, 31], [19, 25], [22, 31], [23, 23]], '#3a2a5a');
  p.poly([[16, 6], [22, 15], [21, 21], [16, 25], [11, 21], [10, 15]], '#6a4aaa');
  p.poly([[16, 11], [19, 17], [16, 21], [13, 17]], '#c07cff');
  p.set(15, 15, '#f0d0ff').set(16, 16, '#ffffff');
  p.rect(11, 13, 3, 1, '#ff5ad0').rect(18, 13, 3, 1, '#ff5ad0').set(12, 12, '#ffb0f0').set(19, 12, '#ffb0f0');
  return p.outline(OUT);
}

function treant(): Px {
  const p = new Px(48, 48);
  const bark = ['#6b4a2e', '#8a6440', '#4a3220', '#2a1a0e'];
  for (const [x0, x1] of [[13, 3], [18, 12], [27, 32], [32, 44]]) p.poly([[x0, 38], [x0 + 4, 38], [x1 + 2, 47], [x1, 47]], '#5a3a20');
  p.rect(14, 18, 20, 25, bark[0]).rect(14, 18, 6, 25, bark[1]).rect(28, 18, 6, 25, bark[2]);
  for (const x of [18, 23, 27, 31]) p.line(x, 20, x + (x % 2 ? 1 : -1), 41, bark[2]);
  p.line(14, 26, 3, 16, bark[0], 3).line(5, 18, 1, 12, bark[0], 2).line(5, 18, 2, 22, bark[2], 2);
  p.line(34, 26, 45, 15, bark[0], 3).line(43, 17, 47, 12, bark[0], 2).line(43, 17, 47, 21, bark[2], 2);
  p.ellipse(19, 27, 2.8, 2.2, '#ffe04a').ellipse(29, 27, 2.8, 2.2, '#ffe04a').set(19, 27, '#ffffff').set(29, 27, '#ffffff');
  p.line(15, 23, 21, 25, bark[3], 2).line(33, 23, 27, 25, bark[3], 2);
  p.ellipse(24, 35, 5.5, 3.2, bark[3]);
  p.set(21, 33, '#d8b880').set(24, 33, '#d8b880').set(27, 33, '#d8b880').set(22, 37, '#d8b880').set(26, 37, '#d8b880');
  const L = ['#2f6a3a', '#4f8a4a', '#1d4a2a', '#7ab060'];
  p.shade(24, 10, 17, 9.5, L[0], L[1], L[2], L[3]);
  p.shade(8, 13, 7.5, 6, L[0], L[1], L[2]);
  p.shade(40, 12, 7.5, 6, L[0], L[1], L[2]);
  for (const [x, y] of [[14, 6], [30, 5], [22, 12], [36, 11], [7, 13], [41, 14], [26, 4]]) p.ellipse(x, y, 1.6, 1.2, '#8a4aaa').set(x, y - 1, '#c08ae0');
  return p.outline(OUT);
}

function nox(): Px {
  const p = new Px(48, 48);
  for (const [x, y, r] of [[14, 45, 3], [22, 46, 3.5], [31, 45, 3], [38, 44, 2.5], [9, 43, 2]]) p.ellipse(x, y, r, 1.6, '#24183a');
  p.poly([[24, 12], [39, 44], [9, 44]], '#3a2a5a');
  p.poly([[24, 12], [24, 44], [9, 44]], '#4c3a72');
  p.poly([[24, 18], [36, 44], [30, 44]], '#241838');
  p.poly([[14, 18], [34, 18], [40, 30], [8, 30]], '#3a2a5a');
  p.poly([[14, 18], [24, 18], [24, 30], [8, 30]], '#4c3a72');
  p.line(9, 44, 39, 44, '#c9a04a').line(24, 20, 24, 43, '#6a5a9a');
  p.line(10, 29, 38, 29, '#c9a04a');
  p.shade(24, 12, 8.5, 8.5, '#3a2a5a', '#5a4a8a', '#241838');
  p.poly([[24, 1], [28, 6], [20, 6]], '#3a2a5a');
  p.ellipse(24, 14, 5.2, 4.6, '#0a0610');
  p.rect(20, 13, 3, 1, '#ff5ad0').rect(26, 13, 3, 1, '#ff5ad0').set(21, 12, '#ffb0f0').set(27, 12, '#ffb0f0');
  p.line(8, 6, 11, 46, '#5a3a2a', 2);
  p.poly([[8, 0], [12, 5], [9, 11], [5, 5]], '#ff5ad0');
  p.poly([[8, 0], [9, 11], [5, 5]], '#ffb0f0');
  p.ellipse(10, 26, 2.2, 2, '#2a1a3a');
  p.ellipse(38, 25, 2.2, 2, '#2a1a3a');
  p.shade(41, 20, 4.5, 4.5, '#b05ae8', '#f0d0ff', '#6a2aa0');
  return p.outline(OUT);
}

// ───────── 2장 이후 몬스터 ─────────

function crystalGolem(): Px {
  const p = new Px(48, 48);
  const [b, l, d] = ['#4fb8c0', '#9ff0f0', '#2a7a8a'];
  const rock = ['#6a6878', '#8a889a', '#46445a'];
  // 다리
  p.rect(14, 36, 8, 11, rock[2]).rect(26, 36, 8, 11, rock[2]).rect(14, 36, 8, 2, rock[0]).rect(26, 36, 8, 2, rock[0]);
  p.rect(12, 45, 12, 2, rock[2]).rect(24, 45, 12, 2, rock[2]);
  // 팔
  p.shade(7, 24, 5, 9, rock[0], rock[1], rock[2]);
  p.shade(7, 35, 6, 5, b, l, d, '#e8ffff');
  p.shade(41, 24, 5, 9, rock[0], rock[1], rock[2]);
  p.shade(41, 35, 6, 5, b, l, d, '#e8ffff');
  // 몸통
  p.shade(24, 26, 14, 12, rock[0], rock[1], rock[2]);
  p.poly([[17, 20], [24, 14], [31, 20], [28, 33], [20, 33]], d);
  p.poly([[19, 21], [24, 16], [29, 21], [27, 31], [21, 31]], b);
  p.poly([[21, 21], [24, 17], [26, 22], [24, 29]], l);
  p.ellipse(24, 25, 3, 3, '#e8ffff').set(23, 24, '#ffffff');
  // 머리
  p.shade(24, 10, 6, 5, rock[0], rock[1], rock[2]);
  p.rect(20, 9, 3, 2, '#7affff').rect(26, 9, 3, 2, '#7affff').set(20, 9, '#ffffff').set(26, 9, '#ffffff');
  // 어깨 수정
  for (const [x, h, w] of [[10, 14, 3], [14, 10, 2], [34, 10, 2], [38, 14, 3], [6, 9, 2], [42, 8, 2]] as const) {
    p.poly([[x - w, 18], [x, 18 - h], [x + w, 18]], b);
    p.line(x, 18 - h + 1, x, 17, l);
  }
  p.poly([[22, 5], [24, 0], [26, 5]], l);
  p.line(13, 30, 17, 33, rock[2]).line(31, 34, 35, 30, rock[2]);
  return p.outline(OUT);
}

function toad(): Px {
  const p = new Px(32, 32);
  const [b, l, d] = ['#6a9a4a', '#9ac86a', '#3e6a2e'];
  p.shade(9, 26, 6, 4, d, b, '#2a4a1e');
  p.shade(15, 21, 13, 9, b, l, d, '#c8f0a0');
  p.ellipse(18, 25, 9, 4, '#e8dca0');
  p.shade(23, 14, 6, 5, b, l, d);
  p.shade(15, 13, 4, 4, b, l, d);
  p.ellipse(24, 11, 2.6, 2.6, '#ffd23a').rect(24, 10, 2, 3, '#1a1a10');
  p.ellipse(16, 11, 2.2, 2.2, '#ffd23a').rect(16, 10, 1, 3, '#1a1a10');
  p.line(19, 18, 30, 17, '#2a4a1e').line(19, 19, 29, 19, '#c86a6a');
  for (const [x, y] of [[8, 18], [12, 15], [6, 22], [11, 21]]) p.ellipse(x, y, 1.3, 1.1, '#4e7a3a').set(x - 1, y - 1, '#b8e090');
  p.rect(20, 28, 4, 2, d).rect(26, 28, 3, 2, d).rect(19, 30, 11, 1, '#2a4a1e');
  return p.outline(OUT);
}

function leech(): Px {
  const p = new Px(32, 32);
  const segs: [number, number, number][] = [[5, 25, 4], [9, 22, 5], [14, 20, 5.5], [19, 19, 5.5], [24, 17, 5]];
  for (const [x, y, r] of segs) p.shade(x, y, r, r * 0.9, '#7a3a5a', '#a85a7a', '#4a1a3a');
  for (const [x, y, r] of segs) p.line(x - 1, y - r + 1, x - 2, y + r - 1, '#4a1a3a');
  p.shade(27, 14, 4, 4.5, '#8a4a6a', '#b86a8a', '#4a1a3a');
  p.ellipse(29, 14, 2.4, 3, '#2a0a1a');
  for (const [x, y] of [[29, 11], [31, 13], [31, 16], [29, 17]]) p.set(x, y, '#f0e0e0');
  p.set(25, 11, '#ffe04a').set(23, 12, '#ffe04a');
  for (const [x, y] of [[8, 19], [13, 17], [18, 16], [22, 14]]) p.set(x, y, '#e8a0c0');
  return p.outline(OUT);
}

function lizardman(): Px {
  const p = new Px(32, 32);
  const [b, l, d] = ['#4a8a6a', '#7ab890', '#2a5a44'];
  p.poly([[2, 27], [8, 22], [11, 24], [6, 28]], d);
  p.rect(11, 23, 3, 7, d).rect(16, 23, 3, 7, b).rect(10, 29, 5, 2, d).rect(16, 29, 5, 2, b);
  p.shade(14, 18, 6, 7, b, l, d);
  p.ellipse(15, 19, 3, 5, '#d8d0a0');
  p.rect(9, 21, 10, 2, '#8a5a2a');
  // 머리
  p.shade(17, 8, 5, 4.5, b, l, d);
  p.poly([[19, 6], [27, 8], [27, 11], [19, 12]], b);
  p.line(20, 11, 26, 11, d);
  p.rect(19, 7, 2, 2, '#ffd23a').set(20, 8, '#1a1a10');
  p.poly([[12, 4], [15, 2], [14, 7]], '#c84a3a').poly([[11, 7], [13, 5], [13, 9]], '#c84a3a');
  // 창
  p.line(24, 30, 27, 0, '#8a6440', 1);
  p.poly([[26, 0], [29, 4], [27, 6]], '#d8dde6');
  p.line(20, 16, 25, 17, b, 2);
  // 방패
  p.shade(8, 17, 4, 6, '#8a6440', '#aa8460', '#5a3a20');
  p.ellipse(8, 17, 1.5, 2, '#c9a04a');
  return p.outline(OUT);
}

function cultist(): Px {
  const p = new Px(32, 32);
  const [b, l, d] = ['#3a2a5a', '#5a4a8a', '#1e1434'];
  p.poly([[16, 3], [26, 30], [6, 30]], b);
  p.poly([[16, 3], [16, 30], [6, 30]], l);
  p.poly([[17, 12], [24, 30], [20, 30]], d);
  p.rect(8, 29, 17, 1, d);
  p.shade(16, 9, 5.5, 5.5, b, l, d);
  p.poly([[16, 1], [19, 5], [13, 5]], b);
  p.ellipse(17, 10, 3.6, 3.2, '#0a0610');
  p.rect(15, 9, 1, 1, '#ff5ad0').rect(18, 9, 1, 1, '#ff5ad0');
  p.line(10, 18, 22, 18, '#c9a04a');
  // 손에 든 그림자 수정
  p.line(22, 18, 26, 20, b, 2);
  p.ellipse(27, 18, 2.5, 3, '#b06cff').set(26, 17, '#f0d0ff');
  p.rect(14, 20, 4, 4, '#c9a04a').rect(15, 21, 2, 2, '#ff5ad0');
  return p.outline(OUT);
}

function gargoyle(): Px {
  const p = new Px(32, 32);
  const [b, l, d] = ['#7a7a8a', '#a0a0b0', '#4e4e5e'];
  // 날개
  p.poly([[12, 12], [1, 3], [3, 10], [0, 14], [4, 15], [2, 20], [11, 18]], d);
  p.line(11, 13, 3, 5, '#3a3a4a').line(11, 15, 1, 14, '#3a3a4a').line(11, 17, 3, 19, '#3a3a4a');
  p.shade(17, 19, 6, 7, b, l, d);
  p.rect(13, 25, 3, 5, d).rect(19, 25, 3, 5, b).rect(12, 29, 5, 2, d).rect(18, 29, 6, 2, b);
  p.line(22, 17, 27, 22, b, 2).line(27, 22, 29, 21, '#e8e8f0');
  p.shade(20, 9, 5, 4.5, b, l, d);
  p.poly([[16, 6], [14, 0], [18, 5]], '#c8c0b0').poly([[22, 5], [24, 0], [24, 6]], '#c8c0b0');
  p.rect(20, 8, 2, 1, '#ff4a2a').rect(23, 8, 2, 1, '#ff4a2a');
  p.rect(21, 11, 4, 1, '#2a2a3a').set(22, 12, '#ffffff').set(24, 12, '#ffffff');
  p.poly([[11, 22], [5, 26], [7, 27]], d);
  return p.outline(OUT);
}

function mimic(): Px {
  const p = new Px(32, 32);
  // 상자 몸통
  p.rect(5, 17, 22, 12, '#9a6232').rect(5, 17, 22, 1, '#c48a4c').rect(5, 26, 22, 3, '#6e4222');
  p.rect(5, 21, 22, 1, '#e8b84a').rect(5, 17, 1, 12, '#e8b84a').rect(26, 17, 1, 12, '#e8b84a');
  // 열린 뚜껑
  p.poly([[5, 13], [27, 5], [28, 9], [6, 16]], '#b07440');
  p.poly([[5, 13], [27, 5], [27, 6], [5, 14]], '#d8a060');
  // 입 안
  p.poly([[6, 16], [28, 9], [27, 17], [6, 17]], '#3a0a14');
  for (let x = 7; x < 27; x += 3) {
    p.poly([[x, 17], [x + 2, 17], [x + 1, 14]], '#f4f0e0');
    const ty = 16 - Math.floor((x - 6) * 0.32);
    p.poly([[x, ty - 1], [x + 2, ty - 1], [x + 1, ty + 2]], '#f4f0e0');
  }
  // 혀
  p.poly([[14, 16], [22, 15], [27, 22], [24, 24], [21, 19]], '#e0507a');
  p.line(16, 16, 24, 21, '#a02a50');
  p.rect(11, 10, 2, 2, '#ffe04a').rect(18, 7, 2, 2, '#ffe04a').set(12, 11, '#ff2a2a').set(19, 8, '#ff2a2a');
  p.rect(14, 22, 4, 3, '#ffd75e').set(15, 23, '#8a6a20');
  return p.outline(OUT);
}

function voidEye(): Px {
  const p = new Px(32, 32);
  for (const [x0, x1, y1] of [[10, 5, 31], [14, 12, 30], [18, 20, 31], [22, 27, 29]] as const) {
    p.line(x0, 22, (x0 + x1) / 2 + 2, 26, '#3a1a4a', 2);
    p.line((x0 + x1) / 2 + 2, 26, x1, y1, '#5a2a6a', 1);
  }
  p.shade(16, 15, 11, 10, '#5a2a6a', '#8a4a9a', '#2a0a3a');
  p.ellipse(18, 15, 7.5, 7, '#f0e8f0');
  p.ellipse(19, 15, 4.5, 4.5, '#c07cff');
  p.ellipse(20, 15, 2.2, 3.2, '#0a0010');
  p.set(17, 13, '#ffffff').set(18, 12, '#ffffff');
  p.line(11, 12, 13, 15, '#ff4a6a').line(12, 18, 14, 17, '#ff4a6a');
  p.poly([[8, 7], [10, 2], [12, 7]], '#3a1a4a').poly([[20, 5], [23, 0], [24, 6]], '#3a1a4a');
  return p.outline(OUT);
}

function toadKing(): Px {
  const p = new Px(48, 48);
  const [b, l, d] = ['#5a7a3a', '#8aaa5a', '#344a22'];
  p.shade(11, 39, 9, 6, d, b, '#22321a');
  p.shade(23, 31, 21, 14, b, l, d, '#b8d890');
  p.ellipse(27, 37, 14, 7, '#e0d498');
  p.ellipse(27, 37, 10, 4, '#f0e8b8');
  p.shade(34, 20, 10, 8, b, l, d);
  p.shade(21, 19, 7, 6, b, l, d);
  p.ellipse(36, 16, 4, 4, '#ff8a2a').rect(36, 14, 2, 5, '#1a1008').set(35, 15, '#fff0a0');
  p.ellipse(22, 16, 3.4, 3.4, '#ff8a2a').rect(22, 14, 1, 5, '#1a1008');
  p.line(25, 26, 46, 24, '#22321a', 1).line(26, 27, 45, 27, '#c84a5a');
  p.line(27, 28, 44, 28, '#22321a');
  for (const [x, y, r] of [[10, 25, 2], [15, 21, 1.6], [7, 32, 1.8], [16, 29, 1.5], [12, 36, 1.4], [28, 24, 1.2]] as const) p.ellipse(x, y, r, r * 0.8, '#445e2e').set(x - 1, y - 1, '#aad080');
  // 왕관
  p.rect(23, 7, 13, 4, '#e8c04a').rect(23, 10, 13, 1, '#a07a20');
  for (const x of [23, 27, 31, 35]) p.poly([[x, 7], [x + 1, 2], [x + 2, 7]], '#e8c04a');
  p.set(29, 8, '#ff4a6a').set(25, 8, '#5ab0ff').set(33, 8, '#5ab0ff');
  // 등대 수정 (삼킨 것이 배에서 빛난다)
  p.ellipse(24, 37, 2.2, 2.2, '#9ff6ff').set(23, 36, '#ffffff');
  p.rect(28, 43, 6, 3, d).rect(36, 43, 5, 3, d).rect(27, 46, 16, 1, '#22321a');
  return p.outline(OUT);
}

function shadowKnight(): Px {
  const p = new Px(48, 48);
  const arm = ['#3a3450', '#5a5478', '#221e34'];
  // 망토
  p.poly([[16, 12], [8, 46], [30, 46], [28, 14]], '#4a1a3a');
  p.poly([[16, 12], [8, 46], [14, 46], [20, 14]], '#6a2a52');
  // 다리
  p.rect(17, 34, 5, 12, arm[2]).rect(25, 34, 5, 12, arm[0]).rect(15, 45, 8, 2, arm[2]).rect(24, 45, 8, 2, arm[0]);
  // 몸통
  p.shade(23, 25, 9, 11, arm[0], arm[1], arm[2]);
  p.rect(16, 31, 15, 2, '#c9a04a');
  p.poly([[20, 18], [27, 18], [23, 26]], '#b06cff');
  p.set(23, 20, '#f0d0ff');
  // 어깨
  p.shade(14, 17, 5, 4, arm[0], arm[1], arm[2]).shade(32, 17, 5, 4, arm[0], arm[1], arm[2]);
  p.poly([[11, 15], [9, 10], [14, 14]], arm[1]).poly([[35, 15], [37, 10], [32, 14]], arm[1]);
  // 투구
  p.shade(23, 9, 6, 6, arm[0], arm[1], arm[2]);
  p.rect(20, 9, 9, 2, '#0a0610');
  p.rect(24, 9, 4, 1, '#ff5ad0').set(26, 10, '#ffb0f0');
  p.poly([[18, 6], [14, 1], [19, 4]], arm[1]).poly([[28, 4], [33, 0], [29, 7]], arm[1]);
  p.line(22, 3, 23, 6, '#c9a04a');
  // 대검 (오른쪽, 파티 쪽으로 기울임)
  p.line(33, 28, 46, 3, '#2a2440', 4);
  p.line(34, 27, 46, 4, '#7a6aa8', 1);
  p.line(35, 26, 47, 3, '#c07cff', 1);
  p.line(30, 26, 37, 31, '#c9a04a', 2);
  p.rect(30, 29, 3, 3, arm[1]);
  // 그림자 기운
  for (const [x, y] of [[6, 30], [9, 22], [40, 36], [38, 18], [12, 40]]) p.set(x, y, '#c07cff');
  return p.outline(OUT);
}

function umbra(): Px {
  const p = new Px(64, 64);
  // 아래로 흘러내리는 어둠
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 6;
    const len = 6 + ((i * 7) % 5) * 2;
    p.poly([[x - 4, 50], [x + 4, 50], [x + 1, 50 + len], [x - 1, 50 + len]], i % 2 ? '#1a0e2a' : '#24123a');
  }
  p.shade(32, 40, 26, 14, '#2a1640', '#3e2460', '#160a24');
  // 팔과 발톱
  p.poly([[10, 30], [1, 44], [4, 50], [14, 40]], '#2a1640');
  for (const dx of [0, 3, 6]) p.poly([[1 + dx, 48], [3 + dx, 48], [1 + dx, 55]], '#d8c8f0');
  p.poly([[54, 30], [63, 42], [60, 49], [50, 40]], '#2a1640');
  for (const dx of [0, 3, 6]) p.poly([[54 + dx, 47], [56 + dx, 47], [58 + dx, 54]], '#d8c8f0');
  // 상체
  p.shade(32, 28, 17, 15, '#2a1640', '#46286a', '#160a24');
  p.poly([[24, 20], [32, 16], [40, 20], [38, 34], [26, 34]], '#160a24');
  p.ellipse(32, 26, 4, 4, '#ff3ac8').ellipse(32, 26, 2, 2, '#ffd0f4');
  // 머리
  p.shade(32, 13, 9, 8, '#2a1640', '#46286a', '#160a24');
  p.ellipse(32, 14, 6.5, 5, '#06020c');
  p.rect(27, 12, 3, 2, '#ff5ad0').rect(34, 12, 3, 2, '#ff5ad0').set(28, 12, '#ffffff').set(35, 12, '#ffffff');
  p.rect(30, 16, 4, 1, '#ff5ad0');
  // 뿔 왕관
  for (const [x0, x1, top] of [[24, 18, 0], [27, 25, 2], [37, 39, 2], [40, 46, 0]] as const) p.poly([[x0, 8], [x0 + 3, 8], [x1, top]], '#d8c8f0');
  p.poly([[30, 6], [32, 0], [34, 6]], '#ffd75e');
  // 몸 곳곳의 눈
  for (const [x, y] of [[18, 38], [46, 38], [24, 44], [40, 45], [32, 48]]) {
    p.ellipse(x, y, 2, 1.3, '#ff9ae8');
    p.set(x, y, '#2a0010');
  }
  return p.outline(OUT);
}

// ───────── 색 바꾸기 (변종 몬스터) ─────────
function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}
function hslToHex(h: number, s: number, l: number) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + to(r) + to(g) + to(b);
}
/** 모든 색의 색조를 바꾼다. keep 목록의 색과 외곽선은 그대로 */
function recolor(p: Px, fn: (h: number, s: number, l: number) => [number, number, number], keep: string[] = []) {
  const cache = new Map<string, string>();
  for (let i = 0; i < p.data.length; i++) {
    const c = p.data[i];
    if (!c || c === OUT || keep.includes(c)) continue;
    let o = cache.get(c);
    if (!o) {
      const [h, s, l] = hexToHsl(c);
      o = hslToHex(...fn(h, s, l));
      cache.set(c, o);
    }
    p.data[i] = o;
  }
  return p;
}

const goldenJelly = () => {
  const p = recolor(jelly(), (h, s, l) => [h - 82, Math.min(1, s * 1.2), l + 0.04], ['#ffffff', '#ff9aa8', '#173018']);
  p.set(16, 2, '#ffffff').set(15, 3, '#fff6c0').set(17, 3, '#fff6c0');
  return p;
};
const queenSpider = () => {
  const p = recolor(spider(), (h, s, l) => [h + 70, s * 1.1, l], ['#ff4040', '#ff7070', '#d8d8e8']);
  p.rect(12, 5, 8, 2, '#e8c04a').set(12, 4, '#e8c04a').set(15, 3, '#e8c04a').set(16, 3, '#e8c04a').set(19, 4, '#e8c04a').set(15, 5, '#ff4a6a');
  return p;
};
const mireCap = () => recolor(sporecap(), (h, s, l) => (s > 0.3 && l < 0.85 ? [h + 230, s, l] : [h + 200, s * 0.6, l]), ['#2a1010']);
const marshWisp = () => recolor(wisp(), (h, s, l) => [h - 120, s, l + 0.05]);
const skelKnight = () => {
  const p = recolor(skeleton(), (h, s, l) => [h + 200, s * 0.4, l * 0.82], ['#ff4a4a', '#1a1010']);
  p.shade(14, 5, 6, 3.5, '#5a6278', '#8a92a8', '#3a4258').rect(9, 6, 11, 1, '#3a4258');
  p.rect(13, 1, 2, 3, '#c84a4a');
  return p.outline(OUT);
};
const shadowBeast = () => recolor(wolf(), (h, s, l) => [270, Math.max(0.35, s + 0.3), l * 0.6], ['#ffd23a', '#ffffff']);
const ancientGolem = () => recolor(golem(), (h, s, l) => (h > 150 && h < 210 ? [8, 0.9, l] : [h + 10, Math.max(0.25, s + 0.2), l * 0.85]));

export const MONSTER_ART: Record<string, () => Px> = {
  jelly, sporecap, wolf, bat, spider, golem, skeleton, wisp, treant, nox,
  golden_jelly: goldenJelly, crystal_golem: crystalGolem, queen_spider: queenSpider,
  toad, leech, mire_cap: mireCap, lizardman, marsh_wisp: marshWisp, toad_king: toadKing,
  cultist, gargoyle, skel_knight: skelKnight, mimic, shadow_knight: shadowKnight, ancient_golem: ancientGolem,
  shadow_beast: shadowBeast, void_eye: voidEye, umbra,
};
