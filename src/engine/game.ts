// 아주 작은 2D 캔버스 엔진: 씬 스택, 고해상도(DPR) 렌더링, 페이드/흔들림, 게임 루프

import { input } from './input';
import { tweens } from './tween';
import { L } from './i18n';
import { platform } from './platform';

export const W = 640;
export const H = 480;

export abstract class Scene {
  game!: Game;
  /** true면 아래 씬을 그리지 않는다 */
  opaque = true;
  /** true면 이 씬이 위에 있어도 바로 아래 씬이 계속 update 된다 */
  passUpdate = false;
  /** true면 이 씬이 맨 위에 있는 동안 '플레이 중'으로 본다 (포털에 알림) */
  gameplay = false;
  enter(): void {}
  exit(): void {}
  update(_dt: number): void {}
  abstract render(ctx: CanvasRenderingContext2D): void;
}

export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  k = 1;
  stack: Scene[] = [];
  /** 누적 게임 시간(초) */
  time = 0;
  fade = { a: 0, r: 0, g: 0, b: 0 };
  private shakeT = 0;
  private shakeMag = 0;
  private last = 0;

  constructor(private host: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('aria-label', L('게임 화면', 'Game screen'));
    host.appendChild(this.canvas);
    const ctx = this.canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error(L('Canvas 2D를 사용할 수 없습니다', 'Canvas 2D is not available'));
    this.ctx = ctx;
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(host);
    window.addEventListener('resize', () => this.resize());
    this.resize();
    input.attach(this.canvas, (cx, cy) => this.toLogical(cx, cy));
  }

  resize() {
    const r = this.host.getBoundingClientRect();
    const availW = Math.max(160, r.width);
    const availH = Math.max(120, r.height);
    const w = Math.floor(Math.min(availW, (availH * W) / H));
    const h = Math.floor((w * H) / W);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.k = this.canvas.width / W;
    this.ctx.imageSmoothingEnabled = false;
  }

  toLogical(cx: number, cy: number): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [(cx / r.width) * W, (cy / r.height) * H];
  }

  /** 기기 픽셀에 맞춰 좌표를 스냅 (도트가 번지지 않게) */
  snap(v: number) {
    return Math.round(v * this.k) / this.k;
  }

  push(s: Scene) {
    s.game = this;
    this.stack.push(s);
    s.enter();
    return s;
  }
  pop() {
    const s = this.stack.pop();
    s?.exit();
    return s;
  }
  remove(s: Scene) {
    const i = this.stack.indexOf(s);
    if (i >= 0) {
      this.stack.splice(i, 1);
      s.exit();
    }
  }
  replace(s: Scene) {
    while (this.stack.length) this.pop();
    return this.push(s);
  }
  get top() {
    return this.stack[this.stack.length - 1];
  }

  fadeTo(a: number, ms: number, color: [number, number, number] = [0, 0, 0]) {
    this.fade.r = color[0];
    this.fade.g = color[1];
    this.fade.b = color[2];
    return tweens.to(this.fade, { a }, ms, (t) => t);
  }

  shake(mag: number, ms: number) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeT = Math.max(this.shakeT, ms);
  }

  start() {
    const frame = (now: number) => {
      const dtMs = this.last ? Math.min(50, now - this.last) : 16;
      this.last = now;
      this.step(dtMs);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  private step(dtMs: number) {
    const dt = dtMs / 1000;
    this.time += dt;
    tweens.update(dtMs);
    // 위에서부터: 맨 위 씬은 항상 update, passUpdate면 아래로 전파
    for (let i = this.stack.length - 1; i >= 0; i--) {
      const s = this.stack[i];
      s.update(dt);
      if (!s.passUpdate) break;
    }
    this.render(dtMs);
    platform.setPlaying(!!this.top?.gameplay && !document.hidden);
  }

  private render(dtMs: number) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05090a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    let ox = 0;
    let oy = 0;
    if (this.shakeT > 0) {
      this.shakeT -= dtMs;
      ox = (Math.random() * 2 - 1) * this.shakeMag;
      oy = (Math.random() * 2 - 1) * this.shakeMag;
      if (this.shakeT <= 0) this.shakeMag = 0;
    }
    ctx.setTransform(this.k, 0, 0, this.k, Math.round(ox * this.k), Math.round(oy * this.k));
    ctx.imageSmoothingEnabled = false;
    let first = this.stack.length - 1;
    while (first > 0 && !this.stack[first].opaque) first--;
    for (let i = Math.max(0, first); i < this.stack.length; i++) {
      ctx.save();
      this.stack[i].render(ctx);
      ctx.restore();
    }
    if (this.fade.a > 0.001) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(${this.fade.r},${this.fade.g},${this.fade.b},${this.fade.a})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
