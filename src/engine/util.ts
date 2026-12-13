// 공용 유틸리티: 난수, 보간, 한국어 조사 처리 등

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 결정적(seeded) 난수 — 타일/스프라이트 생성에 사용 */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
export const randInt = (lo: number, hi: number) => Math.floor(lo + Math.random() * (hi - lo + 1));
export const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export function weightedPick<T>(items: readonly T[], weight: (t: T) => number): T {
  const total = items.reduce((s, it) => s + weight(it), 0);
  let r = Math.random() * total;
  for (const it of items) {
    r -= weight(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

export function hash2(x: number, y: number, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ───────── 한국어 조사 ─────────
function hasBatchim(word: string): boolean | null {
  const ch = word.trim().slice(-1);
  if (!ch) return null;
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(ch)) return '013678'.includes(ch); // 영,일,삼,육,칠,팔
  if (/[A-Za-z]/.test(ch)) return 'LMNR'.includes(ch.toUpperCase()); // 엘,엠,엔,알
  return null;
}
function rieulBatchim(word: string) {
  const ch = word.trim().slice(-1);
  if ('178'.includes(ch) && /[0-9]/.test(ch)) return true; // 일, 칠, 팔
  const code = ch.charCodeAt(0);
  return code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 === 8;
}

/** josa('젤리', '이/가') → '젤리가' */
export function josa(word: string, pair: '이/가' | '을/를' | '은/는' | '와/과' | '으로/로' | '이에요/예요' | '아/야'): string {
  const b = hasBatchim(word);
  const [withB, withoutB] = pair.split('/');
  if (pair === '으로/로') {
    if (b === null) return word + '(으)로';
    return word + (b && !rieulBatchim(word) ? '으로' : '로');
  }
  if (b === null) return `${word}${withB}(${withoutB})`;
  return word + (b ? withB : withoutB);
}

export function formatTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
