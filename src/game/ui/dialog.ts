// 대화창: 타자기 효과, 페이지 넘김, 선택지
import { input, type Action, type InputHandler } from '../../engine/input';
import { audio } from '../../engine/audio';
import { H, W } from '../../engine/game';
import { panel, text, wrap, downArrow, UI, roundRect, measure } from '../../engine/draw';
import { Menu } from './menu';

const BOX = { x: 14, y: H - 134, w: W - 28, h: 120 };
const LINE_H = 27;
const SIZE = 17;
const LINES_PER_PAGE = 3;

export class DialogBox {
  visible = false;
  name = '';
  private pages: string[][] = [];
  private page = 0;
  private shown = 0;
  private resolve: (() => void) | null = null;
  private handler: InputHandler;
  private measureCtx: CanvasRenderingContext2D;
  private choice: Menu | null = null;
  private blipAcc = 0;
  /** 맨 위(상단)에 표시할지 */
  top = false;

  constructor() {
    this.handler = { onPress: (a) => this.onPress(a), tapConfirms: true };
    this.measureCtx = document.createElement('canvas').getContext('2d')!;
  }

  private get box() {
    return this.top ? { ...BOX, y: 14 } : BOX;
  }

  private layout(s: string) {
    const lines = wrap(this.measureCtx, s, BOX.w - 44, SIZE);
    const pages: string[][] = [];
    for (let i = 0; i < lines.length; i += LINES_PER_PAGE) pages.push(lines.slice(i, i + LINES_PER_PAGE));
    return pages.length ? pages : [['']];
  }

  private get pageLen() {
    return this.pages[this.page]?.reduce((n, l) => n + [...l].length, 0) ?? 0;
  }

  say(s: string, name = ''): Promise<void> {
    this.visible = true;
    this.name = name;
    this.pages = this.layout(s);
    this.page = 0;
    this.shown = 0;
    input.push(this.handler);
    return new Promise((r) => (this.resolve = r));
  }

  /** 대사를 보여 준 뒤 선택지를 띄운다 */
  async ask(s: string, options: string[], name = '', cancelIndex = -1): Promise<number> {
    this.visible = true;
    this.name = name;
    this.pages = this.layout(s);
    this.page = this.pages.length - 1;
    this.shown = this.pageLen;
    const w = Math.max(...options.map((o) => measure(this.measureCtx, o, 16))) + 64;
    const itemH = 30;
    const h = options.length * itemH + 24;
    const b = this.box;
    this.choice = new Menu(
      options.map((label) => ({ label })),
      { x: b.x + b.w - w - 4, y: this.top ? b.y + b.h + 8 : b.y - h - 8, w, itemH, cancelable: cancelIndex >= 0 },
    );
    let r = await this.choice.choose();
    if (r < 0) r = cancelIndex;
    this.choice = null;
    return r;
  }

  close() {
    this.visible = false;
    this.choice = null;
  }

  private onPress(a: Action) {
    if (a !== 'confirm' && a !== 'cancel') return;
    if (this.shown < this.pageLen) {
      this.shown = this.pageLen;
      return;
    }
    if (this.page < this.pages.length - 1) {
      this.page++;
      this.shown = 0;
      audio.sfx('cursor');
      return;
    }
    input.remove(this.handler);
    audio.sfx('cursor');
    const r = this.resolve;
    this.resolve = null;
    r?.();
  }

  update(dt: number) {
    if (!this.visible) return;
    if (this.shown < this.pageLen) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(this.pageLen, this.shown + dt * 48);
      this.blipAcc += Math.floor(this.shown) - before;
      if (this.blipAcc >= 3) {
        this.blipAcc = 0;
        audio.sfx('talk');
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, t: number) {
    if (!this.visible) return;
    const b = this.box;
    panel(ctx, b.x, b.y, b.w, b.h);
    if (this.name) {
      const nw = measure(ctx, this.name, 15) + 26;
      ctx.fillStyle = UI.winBottom;
      roundRect(ctx, b.x + 16, b.y - 13, nw, 24, 5);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = UI.gold;
      roundRect(ctx, b.x + 16, b.y - 13, nw, 24, 5);
      ctx.stroke();
      text(ctx, this.name, b.x + 29, b.y - 8, { size: 15, color: UI.gold });
    }
    const lines = this.pages[this.page] ?? [];
    let left = Math.floor(this.shown);
    lines.forEach((ln, i) => {
      const chars = [...ln];
      const part = chars.slice(0, Math.max(0, left)).join('');
      left -= chars.length;
      text(ctx, part, b.x + 22, b.y + 20 + i * LINE_H, { size: SIZE });
    });
    if (this.shown >= this.pageLen && !this.choice) downArrow(ctx, b.x + b.w - 26, b.y + b.h - 22, t);
    this.choice?.render(ctx, t);
  }
}
