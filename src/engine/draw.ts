// 그리기 도우미: 텍스트(한글 줄바꿈), UI 창, 게이지, 커서, 스프라이트 시트
import { LANG } from './i18n';

export const FONT_FAMILY = "'Galmuri11', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";
export const FONT_BOLD = "'Galmuri11 Bold', 'Galmuri11', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

export const UI = {
  winTop: '#173238',
  winBottom: '#0c1c20',
  border: '#ead9ae',
  borderDark: '#04100f',
  text: '#f6efdc',
  dim: '#8fa29d',
  disabled: '#5d6e6a',
  gold: '#ffcf5a',
  goldDark: '#b5862a',
  hp: '#7bd66a',
  hpLow: '#ec6a4f',
  mp: '#62aef5',
  exp: '#e8b64c',
  red: '#ff7a66',
  green: '#8ff0a0',
  blue: '#9cd0ff',
  shadow: 'rgba(0,0,0,0.55)',
};

export function setFont(ctx: CanvasRenderingContext2D, size: number, bold = false) {
  ctx.font = `${size}px ${bold ? FONT_BOLD : FONT_FAMILY}`;
}

export interface TextOpts {
  size?: number;
  color?: string;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  bold?: boolean;
  shadow?: string | false;
  outline?: string;
  outlineWidth?: number;
  alpha?: number;
}

export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TextOpts = {}) {
  if (import.meta.env.DEV && LANG === 'en' && /[가-힣]/.test(s)) {
    const seen = ((window as unknown as { __hangul?: Set<string> }).__hangul ??= new Set());
    if (!seen.has(s)) {
      seen.add(s);
      console.warn('[i18n] Hangul drawn in English mode:', s);
    }
  }
  const size = o.size ?? 16;
  setFont(ctx, size, o.bold);
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = o.baseline ?? 'top';
  const prevAlpha = ctx.globalAlpha;
  if (o.alpha !== undefined) ctx.globalAlpha = prevAlpha * o.alpha;
  if (o.outline) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.outlineWidth ?? Math.max(2, size / 5);
    ctx.strokeStyle = o.outline;
    ctx.strokeText(s, x, y);
  } else if (o.shadow !== false) {
    ctx.fillStyle = o.shadow ?? UI.shadow;
    ctx.fillText(s, x + 1, y + 1);
  }
  ctx.fillStyle = o.color ?? UI.text;
  ctx.fillText(s, x, y);
  ctx.globalAlpha = prevAlpha;
}

export function measure(ctx: CanvasRenderingContext2D, s: string, size = 16, bold = false) {
  setFont(ctx, size, bold);
  return ctx.measureText(s).width;
}

/** 공백 단위로 줄바꿈하되, 너무 긴 단어는 글자 단위로 자른다 */
export function wrap(ctx: CanvasRenderingContext2D, s: string, maxW: number, size = 16): string[] {
  setFont(ctx, size);
  const out: string[] = [];
  for (const para of s.split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const cand = line ? line + ' ' + w : w;
      if (ctx.measureText(cand).width <= maxW) {
        line = cand;
        continue;
      }
      if (line) out.push(line);
      if (ctx.measureText(w).width <= maxW) {
        line = w;
      } else {
        let cur = '';
        for (const ch of w) {
          if (ctx.measureText(cur + ch).width > maxW) {
            out.push(cur);
            cur = ch;
          } else cur += ch;
        }
        line = cur;
      }
    }
    out.push(line);
  }
  return out;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export interface PanelOpts {
  alpha?: number;
  title?: string;
  highlight?: boolean;
}

/** 게임 UI 창: 짙은 청록 바탕 + 크림색 이중 테두리 */
export function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, o: PanelOpts = {}) {
  const a = o.alpha ?? 0.95;
  ctx.save();
  ctx.globalAlpha *= a;
  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, x + 3, y + 4, w, h, 7);
  ctx.fill();
  // 바탕
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, UI.winTop);
  g.addColorStop(1, UI.winBottom);
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.restore();
  // 테두리
  ctx.lineWidth = 3;
  ctx.strokeStyle = UI.borderDark;
  roundRect(ctx, x, y, w, h, 7);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = o.highlight ? UI.gold : UI.border;
  roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 5);
  ctx.stroke();
  // 모서리 장식 리벳
  ctx.fillStyle = o.highlight ? UI.gold : UI.border;
  for (const [px, py] of [
    [x + 6, y + 6],
    [x + w - 8, y + 6],
    [x + 6, y + h - 8],
    [x + w - 8, y + h - 8],
  ])
    ctx.fillRect(px, py, 2, 2);
  if (o.title) {
    const tw = measure(ctx, o.title, 13) + 16;
    ctx.fillStyle = UI.winBottom;
    roundRect(ctx, x + 12, y - 9, tw, 18, 4);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = UI.border;
    roundRect(ctx, x + 12, y - 9, tw, 18, 4);
    ctx.stroke();
    text(ctx, o.title, x + 20, y - 7, { size: 13, color: UI.gold });
  }
}

export function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ratio: number, color: string) {
  ratio = Math.max(0, Math.min(1, ratio));
  ctx.fillStyle = '#04100f';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#24393c';
  ctx.fillRect(x, y, w, h);
  if (ratio > 0) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(1, Math.round(w * ratio)), h);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x, y, Math.max(1, Math.round(w * ratio)), Math.max(1, Math.floor(h / 3)));
  }
}

/** 오른쪽을 가리키는 금색 커서 (살짝 흔들림) */
export function cursor(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const bob = Math.round(Math.sin(t * 8) * 2);
  const px = x + bob;
  ctx.fillStyle = UI.borderDark;
  ctx.beginPath();
  ctx.moveTo(px - 1, y - 7);
  ctx.lineTo(px + 10, y);
  ctx.lineTo(px - 1, y + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = UI.gold;
  ctx.beginPath();
  ctx.moveTo(px, y - 5);
  ctx.lineTo(px + 8, y);
  ctx.lineTo(px, y + 5);
  ctx.closePath();
  ctx.fill();
}

/** 아래를 가리키는 화살표 (대화 진행 표시, 대상 선택) */
export function downArrow(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, color = UI.gold) {
  const bob = Math.round(Math.sin(t * 7) * 2.5);
  ctx.fillStyle = UI.borderDark;
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 1 + bob);
  ctx.lineTo(x + 7, y - 1 + bob);
  ctx.lineTo(x, y + 9 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + bob);
  ctx.lineTo(x + 5, y + bob);
  ctx.lineTo(x, y + 7 + bob);
  ctx.closePath();
  ctx.fill();
}

// ───────── 스프라이트 시트 ─────────
export interface Sheet {
  canvas: HTMLCanvasElement;
  /** 흰색 실루엣 (피격 번쩍임용) */
  flash: HTMLCanvasElement;
  fw: number;
  fh: number;
  count: number;
}

export function makeSheet(frames: HTMLCanvasElement[]): Sheet {
  const fw = frames[0].width;
  const fh = frames[0].height;
  const c = document.createElement('canvas');
  c.width = fw * frames.length;
  c.height = fh;
  const g = c.getContext('2d')!;
  frames.forEach((f, i) => g.drawImage(f, i * fw, 0));
  return { canvas: c, flash: silhouette(c, '#ffffff'), fw, fh, count: frames.length };
}

export function silhouette(src: HTMLCanvasElement, color: string) {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

export interface DrawOpts {
  scale?: number;
  flipX?: boolean;
  alpha?: number;
  /** 0~1 흰색 번쩍임 */
  flash?: number;
  /** 기준점: 'center' | 'bottom' (발밑) */
  anchor?: 'center' | 'bottom' | 'topleft';
  scaleY?: number;
}

export function drawFrame(ctx: CanvasRenderingContext2D, sh: Sheet, frame: number, x: number, y: number, o: DrawOpts = {}) {
  const s = o.scale ?? 1;
  const sy = o.scaleY ?? 1;
  const dw = sh.fw * s;
  const dh = sh.fh * s * sy;
  let dx = x - dw / 2;
  let dy = y - dh / 2;
  if (o.anchor === 'bottom') dy = y - dh;
  if (o.anchor === 'topleft') {
    dx = x;
    dy = y;
  }
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  if (o.flipX) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    dx = 0;
    dy = 0;
  }
  const fx = (frame % sh.count) * sh.fw;
  ctx.drawImage(sh.canvas, fx, 0, sh.fw, sh.fh, dx, dy, dw, dh);
  if (o.flash && o.flash > 0) {
    ctx.globalAlpha *= Math.min(1, o.flash);
    ctx.drawImage(sh.flash, fx, 0, sh.fw, sh.fh, dx, dy, dw, dh);
  }
  ctx.restore();
}
