// 모든 그래픽을 부팅 시 코드로 생성한다 (이미지 파일 없음)
import { makeSheet, type Sheet } from '../engine/draw';
import { mulberry32 } from '../engine/util';
import { LOOKS, characterFrames, catFrames, chestFrames, signFrame, altarFrames, springFrames, treantMap, lanternFrame, iconFrame, sparkleFrames, boardFrame, sealFrames, lighthouseFrames, lunaCrystalFrame, barrierFrames } from './sprites';
import { MONSTER_ART } from './monsterArt';

export const ART = {
  chars: {} as Record<string, Sheet>,
  monsters: {} as Record<string, Sheet>,
  icons: {} as Record<string, Sheet>,
  cat: null as unknown as Sheet,
  chest: null as unknown as Sheet,
  sign: null as unknown as Sheet,
  altar: null as unknown as Sheet,
  spring: null as unknown as Sheet,
  treantMap: null as unknown as Sheet,
  lantern: null as unknown as Sheet,
  sparkle: null as unknown as Sheet,
  board: null as unknown as Sheet,
  seal: null as unknown as Sheet,
  lighthouse: null as unknown as Sheet,
  lunaCrystal: null as unknown as Sheet,
  barrier: null as unknown as Sheet,
  bg: {} as Record<string, HTMLCanvasElement>,
};

export function buildAssets() {
  for (const [id, look] of Object.entries(LOOKS)) ART.chars[id] = makeSheet(characterFrames(look).map((p) => p.toCanvas()));
  for (const [id, fn] of Object.entries(MONSTER_ART)) ART.monsters[id] = makeSheet([fn().toCanvas()]);
  const icons = ['herb', 'potion', 'hipotion', 'flower', 'leaf', 'feather', 'dew', 'smoke', 'wing', 'bomb', 'sword', 'staff', 'axe', 'bow', 'armor', 'robe', 'vest', 'ring', 'amulet', 'charm', 'clover', 'coin', 'lens', 'letter', 'pendant', 'mushroom', 'ore', 'gem'];
  for (const k of icons) ART.icons[k] = makeSheet([iconFrame(k).toCanvas()]);
  ART.cat = makeSheet(catFrames().map((p) => p.toCanvas()));
  ART.chest = makeSheet(chestFrames().map((p) => p.toCanvas()));
  ART.sign = makeSheet([signFrame().toCanvas()]);
  ART.altar = makeSheet(altarFrames().map((p) => p.toCanvas()));
  ART.spring = makeSheet(springFrames().map((p) => p.toCanvas()));
  ART.treantMap = makeSheet([treantMap().toCanvas()]);
  ART.lantern = makeSheet([lanternFrame().toCanvas()]);
  ART.sparkle = makeSheet(sparkleFrames().map((p) => p.toCanvas()));
  ART.board = makeSheet([boardFrame().toCanvas()]);
  ART.seal = makeSheet(sealFrames().map((p) => p.toCanvas()));
  ART.lighthouse = makeSheet(lighthouseFrames().map((p) => p.toCanvas()));
  ART.lunaCrystal = makeSheet([lunaCrystalFrame().toCanvas()]);
  ART.barrier = makeSheet(barrierFrames().map((p) => p.toCanvas()));
  ART.bg.forest = forestBg();
  ART.bg.cave = caveBg();
  ART.bg.lair = lairBg();
  ART.bg.marsh = marshBg();
  ART.bg.temple = templeBg();
  ART.bg.void = voidBg();
  ART.bg.title = titleBg();
}

// ───────── 전투 배경 (320x240 도트, 화면에선 2배) ─────────
type Ctx = CanvasRenderingContext2D;
function canvas320(): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 240;
  return [c, c.getContext('2d')!];
}

/** 색 띠를 디더링으로 이어 붙인 그라데이션 */
function bands(g: Ctx, y0: number, y1: number, cols: string[]) {
  const h = (y1 - y0) / cols.length;
  cols.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(0, Math.floor(y0 + i * h), 320, Math.ceil(h));
    if (i > 0) {
      g.fillStyle = cols[i - 1];
      const yy = Math.floor(y0 + i * h);
      for (let x = 0; x < 320; x += 2) g.fillRect(x + ((yy / 1) % 2), yy, 1, 1);
      for (let x = 0; x < 320; x += 4) g.fillRect(x, yy + 1, 1, 1);
    }
  });
}

function blobRow(g: Ctx, rnd: () => number, y: number, color: string, rMin: number, rMax: number, step: number) {
  g.fillStyle = color;
  for (let x = -10; x < 330; x += step) {
    const r = rMin + rnd() * (rMax - rMin);
    const cy = y + rnd() * 8;
    for (let yy = -r; yy <= r; yy++) {
      const w = Math.floor(Math.sqrt(r * r - yy * yy));
      g.fillRect(Math.floor(x - w), Math.floor(cy + yy), w * 2, 1);
    }
    g.fillRect(Math.floor(x - r), Math.floor(cy), Math.floor(r * 2), 240);
  }
}

function forestBg() {
  const [c, g] = canvas320();
  const rnd = mulberry32(42);
  bands(g, 0, 120, ['#1f4a44', '#2a5e50', '#3a7660', '#4f8f6c', '#6caa7a', '#8fc48a']);
  // 빛줄기
  g.fillStyle = 'rgba(255,250,200,0.07)';
  for (const x of [60, 150, 240]) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 30, 0);
    g.lineTo(x + 90, 160);
    g.lineTo(x + 40, 160);
    g.fill();
  }
  blobRow(g, rnd, 92, '#3d7a58', 14, 22, 26);
  blobRow(g, rnd, 112, '#2a5e40', 16, 26, 30);
  // 나무 기둥
  g.fillStyle = '#1e3a24';
  for (let x = 8; x < 320; x += 46) g.fillRect(x + Math.floor(rnd() * 10), 118, 6, 40);
  blobRow(g, rnd, 132, '#1d4a2c', 18, 28, 36);
  // 땅
  bands(g, 150, 240, ['#3f7a3a', '#4a8a40', '#55974a', '#5fa452', '#69ad5a']);
  g.fillStyle = '#8f7a4e';
  for (let y = 0; y < 50; y++) {
    const w = 60 + y * 3.2;
    g.fillRect(Math.floor(160 - w), 168 + y, Math.floor(w * 2), 1);
  }
  g.fillStyle = '#a58c5a';
  for (let y = 0; y < 50; y += 3) g.fillRect(Math.floor(140 - y * 2 + rnd() * 30), 170 + y, 4, 1);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = rnd() < 0.5 ? '#2f6a33' : '#7cc35e';
    g.fillRect(Math.floor(rnd() * 320), Math.floor(152 + rnd() * 88), 2, 1);
  }
  return c;
}

function caveBg() {
  const [c, g] = canvas320();
  const rnd = mulberry32(7);
  bands(g, 0, 150, ['#0e0b16', '#151020', '#1c1630', '#241d3c', '#2c2448', '#352c55']);
  // 수정 빛
  for (const [x, y, r] of [[40, 110, 40], [270, 100, 50], [160, 90, 30]] as const) {
    const gr = g.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, 'rgba(110,240,224,0.35)');
    gr.addColorStop(1, 'rgba(110,240,224,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 종유석
  for (let x = 0; x < 320; x += 14 + Math.floor(rnd() * 12)) {
    const h = 12 + Math.floor(rnd() * 40);
    const w = 6 + Math.floor(rnd() * 8);
    for (let y = 0; y < h; y++) {
      const ww = Math.max(1, Math.floor(w * (1 - y / h)));
      g.fillStyle = y < 2 ? '#0a0810' : '#2a2340';
      g.fillRect(x - Math.floor(ww / 2), y, ww, 1);
      g.fillStyle = '#3e3460';
      g.fillRect(x - Math.floor(ww / 2), y, 1, 1);
    }
  }
  // 뒷벽 수정
  const crystal = (x: number, y: number, h: number) => {
    for (let i = 0; i < h; i++) {
      const w = Math.max(1, Math.floor(4 * Math.min(1, i / 4)));
      g.fillStyle = i < 3 ? '#c8fff6' : '#5fe3d6';
      g.fillRect(x - w, y - h + i, w, 1);
      g.fillStyle = '#2fa8b8';
      g.fillRect(x, y - h + i, w, 1);
    }
  };
  for (const [x, y, h] of [[36, 150, 26], [48, 150, 16], [262, 150, 30], [278, 150, 18], [160, 140, 14], [120, 150, 10], [210, 150, 12]] as const) crystal(x, y, h);
  bands(g, 150, 240, ['#3a3350', '#423a5a', '#4a4264', '#524a6e', '#5a5276']);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = rnd() < 0.5 ? '#2c2640' : '#6a6290';
    g.fillRect(Math.floor(rnd() * 320), Math.floor(152 + rnd() * 88), 2 + Math.floor(rnd() * 3), 1);
  }
  return c;
}

function lairBg() {
  const [c, g] = canvas320();
  const rnd = mulberry32(99);
  bands(g, 0, 150, ['#0a0610', '#120a1a', '#1a0e24', '#24122e', '#2e1638', '#381a42']);
  for (const x of [30, 100, 220, 290]) {
    g.fillStyle = '#1a1022';
    g.fillRect(x - 12, 20, 24, 135);
    g.fillStyle = '#2a1a36';
    g.fillRect(x - 12, 20, 5, 135);
    g.fillStyle = '#120a18';
    g.fillRect(x - 15, 14, 30, 8);
    g.fillStyle = '#b06cff';
    g.fillRect(x - 2, 60, 4, 6);
  }
  const gr = g.createRadialGradient(160, 120, 5, 160, 120, 120);
  gr.addColorStop(0, 'rgba(176,108,255,0.25)');
  gr.addColorStop(1, 'rgba(176,108,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 320, 240);
  bands(g, 150, 240, ['#2a1a30', '#301e38', '#362240', '#3c2648', '#422a50']);
  // 마법진
  g.strokeStyle = 'rgba(200,130,255,0.55)';
  g.lineWidth = 1;
  for (const [rx, ry] of [[110, 26], [86, 20]]) {
    g.beginPath();
    g.ellipse(160, 196, rx, ry, 0, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.moveTo(160 + Math.cos(a) * 86, 196 + Math.sin(a) * 20);
    g.lineTo(160 + Math.cos(a + Math.PI * 0.66) * 86, 196 + Math.sin(a + Math.PI * 0.66) * 20);
    g.stroke();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,90,208,0.5)' : 'rgba(176,108,255,0.5)';
    g.fillRect(Math.floor(rnd() * 320), Math.floor(rnd() * 150), 1, 1);
  }
  return c;
}

function marshBg() {
  const [c, g] = canvas320();
  const rnd = mulberry32(31);
  bands(g, 0, 130, ['#2a3438', '#34403e', '#3e4c44', '#4a584a', '#566450', '#627056']);
  // 먼 고목 실루엣
  g.fillStyle = '#3a463c';
  for (let x = 10; x < 320; x += 38 + Math.floor(rnd() * 20)) {
    const h = 40 + rnd() * 40;
    g.fillRect(x, 130 - h, 4, h);
    g.fillRect(x - 8, 130 - h + 10, 8, 2);
    g.fillRect(x + 4, 130 - h + 18, 10, 2);
  }
  blobRow(g, rnd, 118, '#46523e', 12, 18, 24);
  // 늪 물
  bands(g, 135, 240, ['#3a4a3e', '#3e5042', '#425646', '#465c4a', '#4a604e']);
  g.fillStyle = '#5a7058';
  for (let i = 0; i < 26; i++) g.fillRect(Math.floor(rnd() * 320), Math.floor(140 + rnd() * 100), 8 + Math.floor(rnd() * 14), 1);
  // 진흙 섬
  g.fillStyle = '#5a5038';
  for (let y = 0; y < 44; y++) {
    const w = 90 + y * 3;
    g.fillRect(Math.floor(165 - w), 175 + y, Math.floor(w * 2), 1);
  }
  g.fillStyle = '#6e6446';
  for (let i = 0; i < 40; i++) g.fillRect(Math.floor(60 + rnd() * 200), Math.floor(178 + rnd() * 40), 3, 1);
  // 갈대
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * 320);
    const y = 150 + Math.floor(rnd() * 80);
    g.fillStyle = '#6a7a3e';
    g.fillRect(x, y - 14, 1, 14);
    g.fillStyle = '#6a4a2a';
    g.fillRect(x, y - 16, 2, 4);
  }
  // 안개
  for (let i = 0; i < 6; i++) {
    g.fillStyle = 'rgba(220,230,220,0.08)';
    g.fillRect(0, 90 + i * 22 + Math.floor(rnd() * 8), 320, 10);
  }
  return c;
}

function templeBg() {
  const [c, g] = canvas320();
  const rnd = mulberry32(55);
  bands(g, 0, 150, ['#1a2240', '#202a4c', '#263258', '#2c3a64', '#324270', '#384a7c']);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = rnd() < 0.3 ? '#ffe9a8' : '#cfe6ff';
    g.fillRect(Math.floor(rnd() * 320), Math.floor(rnd() * 70), 1, 1);
  }
  // 기둥들
  for (const x of [24, 88, 232, 296]) {
    g.fillStyle = '#9a9cb4';
    g.fillRect(x - 11, 30, 22, 125);
    g.fillStyle = '#c4c6d6';
    g.fillRect(x - 11, 30, 6, 125);
    g.fillStyle = '#7a7c96';
    g.fillRect(x + 6, 30, 5, 125);
    g.fillStyle = '#dcdeea';
    g.fillRect(x - 14, 24, 28, 7);
    g.fillRect(x - 14, 150, 28, 6);
    g.fillStyle = '#6ab0ff';
    g.fillRect(x - 2, 70, 4, 4);
  }
  // 별 창
  const gr = g.createRadialGradient(160, 60, 4, 160, 60, 70);
  gr.addColorStop(0, 'rgba(160,210,255,0.45)');
  gr.addColorStop(1, 'rgba(160,210,255,0)');
  g.fillStyle = gr;
  g.fillRect(80, 0, 160, 150);
  g.strokeStyle = '#e8c04a';
  g.beginPath();
  g.arc(160, 62, 26, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#d0e8ff';
  g.fillRect(159, 40, 2, 44);
  g.fillRect(138, 61, 44, 2);
  bands(g, 150, 240, ['#8a8ca8', '#9294b0', '#9a9cb8', '#a2a4c0', '#aaacc8']);
  g.fillStyle = '#7a7c96';
  for (let y = 156; y < 240; y += 14) g.fillRect(0, y, 320, 1);
  for (let y = 156; y < 240; y += 14) for (let x = (y / 14) % 2 ? 0 : 20; x < 320; x += 40) g.fillRect(x, y, 1, 14);
  // 카펫
  g.fillStyle = '#2a4a8a';
  for (let y = 150; y < 240; y++) {
    const w = 26 + (y - 150) * 0.8;
    g.fillRect(Math.floor(160 - w), y, Math.floor(w * 2), 1);
  }
  g.fillStyle = '#e8c04a';
  for (let y = 150; y < 240; y++) {
    const w = 26 + (y - 150) * 0.8;
    g.fillRect(Math.floor(160 - w), y, 2, 1);
    g.fillRect(Math.floor(160 + w) - 2, y, 2, 1);
  }
  return c;
}

/** 최종전: 별이 꺼져 가는 허공 */
function voidBg() {
  const [c, g] = canvas320();
  const rnd = mulberry32(777);
  bands(g, 0, 240, ['#05020a', '#0a0414', '#10061e', '#160828', '#1c0a32', '#200c3a', '#240e40']);
  for (let i = 0; i < 140; i++) {
    const b = rnd();
    g.fillStyle = b < 0.1 ? '#ffe9a8' : b < 0.4 ? '#cfe6ff' : '#5a4a7a';
    g.fillRect(Math.floor(rnd() * 320), Math.floor(rnd() * 240), 1, 1);
  }
  // 소용돌이
  for (let k = 0; k < 3; k++) {
    g.strokeStyle = ['rgba(176,108,255,0.35)', 'rgba(255,90,208,0.25)', 'rgba(120,80,200,0.3)'][k];
    g.beginPath();
    for (let a = 0; a < Math.PI * 6; a += 0.1) {
      const r = 8 + a * 9 + k * 6;
      const x = 160 + Math.cos(a + k * 2) * r * 1.6;
      const y = 100 + Math.sin(a + k * 2) * r * 0.6;
      if (a === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  // 떠 있는 바닥 조각
  g.fillStyle = '#2a1a40';
  for (let y = 0; y < 50; y++) {
    const w = 100 + y * 2.6;
    g.fillRect(Math.floor(160 - w), 180 + y, Math.floor(w * 2), 1);
  }
  g.fillStyle = '#3e2a5a';
  g.fillRect(60, 180, 200, 2);
  g.strokeStyle = 'rgba(255,230,160,0.5)';
  g.beginPath();
  g.ellipse(160, 205, 100, 16, 0, 0, Math.PI * 2);
  g.stroke();
  return c;
}

/** 타이틀: 밤하늘 아래 언덕 위 마을 */
function titleBg() {
  const [c, g] = canvas320();
  const rnd = mulberry32(2026);
  bands(g, 0, 240, ['#081418', '#0b1d22', '#10282c', '#163538', '#1d4244', '#26504e', '#2f5e58']);
  for (let i = 0; i < 90; i++) {
    const b = rnd();
    g.fillStyle = b < 0.15 ? '#ffe9a8' : b < 0.5 ? '#cfe6ff' : '#6f8fa0';
    g.fillRect(Math.floor(rnd() * 320), Math.floor(rnd() * 150), 1, 1);
  }
  // 먼 언덕
  g.fillStyle = '#123034';
  for (let x = 0; x < 320; x++) {
    const h = 165 + Math.sin(x / 40) * 10 + Math.sin(x / 13) * 3;
    g.fillRect(x, Math.floor(h), 1, 240);
  }
  // 신전 언덕
  g.fillStyle = '#0c2226';
  for (let x = 0; x < 320; x++) {
    const d = (x - 205) / 90;
    const h = 150 + d * d * 50 + Math.sin(x / 9) * 1.5;
    g.fillRect(x, Math.floor(Math.min(240, h)), 1, 240);
  }
  // 신전 (빈 제단)
  g.fillStyle = '#081a1c';
  g.fillRect(193, 128, 24, 22);
  g.fillRect(189, 124, 32, 5);
  g.fillRect(203, 116, 4, 8);
  // 마을 집들
  const house = (x: number, y: number, w: number, lit: boolean) => {
    g.fillStyle = '#071618';
    g.fillRect(x, y, w, 14);
    for (let i = 0; i < w / 2 + 2; i++) g.fillRect(x - 2 + i, y - i * 0.8, w + 4 - i * 2, 1);
    if (lit) {
      g.fillStyle = '#ffcf5a';
      g.fillRect(x + 3, y + 5, 3, 3);
    }
  };
  house(40, 196, 20, true);
  house(72, 204, 16, false);
  house(100, 198, 22, true);
  house(256, 200, 18, true);
  house(284, 206, 14, false);
  // 나무
  g.fillStyle = '#06120f';
  for (const [x, y, r] of [[14, 200, 10], [130, 206, 8], [238, 204, 9], [306, 198, 11], [170, 210, 7]] as const) {
    for (let yy = -r; yy <= r; yy++) {
      const w = Math.floor(Math.sqrt(r * r - yy * yy));
      g.fillRect(x - w, y + yy, w * 2, 1);
    }
    g.fillRect(x - 1, y, 3, 30);
  }
  g.fillStyle = '#050e0c';
  g.fillRect(0, 222, 320, 18);
  return c;
}
