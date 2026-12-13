// 선택 메뉴 위젯: 키보드/터치/마우스로 고르고, Promise로 결과를 돌려준다.
import { input, type Action, type InputHandler } from '../../engine/input';
import { audio } from '../../engine/audio';
import { panel, text, cursor, drawFrame, UI, type Sheet } from '../../engine/draw';

export interface MenuItem {
  label: string;
  right?: string;
  disabled?: boolean;
  icon?: Sheet;
  color?: string;
}

export interface MenuOpts {
  x: number;
  y: number;
  w: number;
  rows?: number;
  cols?: number;
  itemH?: number;
  title?: string;
  size?: number;
  cancelable?: boolean;
  start?: number;
  onChange?: (i: number) => void;
  /** 비활성 상태여도 그릴지 */
  keepVisible?: boolean;
  padX?: number;
  padY?: number;
}

export class Menu {
  index = 0;
  scroll = 0;
  active = false;
  visible = true;
  private resolve: ((i: number) => void) | null = null;
  private handler: InputHandler;

  constructor(public items: MenuItem[], public o: MenuOpts) {
    this.index = Math.min(o.start ?? 0, Math.max(0, items.length - 1));
    this.handler = {
      onPress: (a) => this.onPress(a),
      onTap: (x, y) => this.onTap(x, y),
    };
    this.ensureVisible();
  }

  get cols() {
    return this.o.cols ?? 1;
  }
  get itemH() {
    return this.o.itemH ?? 28;
  }
  get visRows() {
    return this.o.rows ?? Math.ceil(this.items.length / this.cols);
  }
  get padY() {
    return this.o.padY ?? 12;
  }
  get height() {
    return this.visRows * this.itemH + this.padY * 2;
  }

  setItems(items: MenuItem[]) {
    this.items = items;
    this.index = Math.min(this.index, Math.max(0, items.length - 1));
    this.ensureVisible();
  }

  choose(): Promise<number> {
    this.active = true;
    this.visible = true;
    input.push(this.handler);
    this.o.onChange?.(this.index);
    return new Promise((r) => (this.resolve = r));
  }

  private finish(i: number) {
    this.active = false;
    input.remove(this.handler);
    const r = this.resolve;
    this.resolve = null;
    r?.(i);
  }

  close() {
    if (this.active) this.finish(-1);
    this.visible = false;
  }

  private move(d: number) {
    const n = this.items.length;
    if (!n) return;
    this.index = (this.index + d + n) % n;
    this.ensureVisible();
    audio.sfx('cursor');
    this.o.onChange?.(this.index);
  }

  private ensureVisible() {
    const row = Math.floor(this.index / this.cols);
    if (row < this.scroll) this.scroll = row;
    if (row >= this.scroll + this.visRows) this.scroll = row - this.visRows + 1;
  }

  private onPress(a: Action) {
    if (!this.active) return;
    const c = this.cols;
    if (a === 'up') this.move(-c);
    else if (a === 'down') this.move(c);
    else if (a === 'left' && c > 1) this.move(-1);
    else if (a === 'right' && c > 1) this.move(1);
    else if (a === 'confirm') this.pick(this.index);
    else if (a === 'cancel' && this.o.cancelable !== false) {
      audio.sfx('cancel');
      this.finish(-1);
    }
  }

  private pick(i: number) {
    const it = this.items[i];
    if (!it) return;
    if (it.disabled) {
      audio.sfx('buzz');
      return;
    }
    audio.sfx('confirm');
    this.finish(i);
  }

  private itemRect(i: number) {
    const c = this.cols;
    const row = Math.floor(i / c) - this.scroll;
    const col = i % c;
    const padX = this.o.padX ?? 14;
    const cw = (this.o.w - padX * 2) / c;
    return { x: this.o.x + padX + col * cw, y: this.o.y + this.padY + row * this.itemH, w: cw, h: this.itemH };
  }

  private onTap(x: number, y: number) {
    if (!this.active) return false;
    for (let i = 0; i < this.items.length; i++) {
      const row = Math.floor(i / this.cols);
      if (row < this.scroll || row >= this.scroll + this.visRows) continue;
      const r = this.itemRect(i);
      if (x >= r.x - 10 && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        if (this.index !== i) {
          this.index = i;
          this.o.onChange?.(i);
        }
        this.pick(i);
        return true;
      }
    }
    return false;
  }

  render(ctx: CanvasRenderingContext2D, t: number) {
    if (!this.visible && !this.o.keepVisible) return;
    const o = this.o;
    panel(ctx, o.x, o.y, o.w, this.height, { title: o.title, highlight: this.active });
    const size = o.size ?? 16;
    for (let i = 0; i < this.items.length; i++) {
      const row = Math.floor(i / this.cols);
      if (row < this.scroll || row >= this.scroll + this.visRows) continue;
      const it = this.items[i];
      const r = this.itemRect(i);
      const cy = r.y + r.h / 2;
      if (i === this.index && this.active) {
        ctx.fillStyle = 'rgba(255,207,90,0.12)';
        ctx.fillRect(r.x + 2, r.y + 2, r.w - 6, r.h - 4);
      }
      let tx = r.x + 16;
      if (it.icon) {
        drawFrame(ctx, it.icon, 0, tx + 6, cy, { scale: 2 });
        tx += 30;
      }
      const col = it.disabled ? UI.disabled : it.color ?? UI.text;
      text(ctx, it.label, tx, cy - size / 2 - 1, { size, color: col });
      if (it.right) text(ctx, it.right, r.x + r.w - 10, cy - size / 2 - 1, { size, color: it.disabled ? UI.disabled : UI.dim, align: 'right' });
      if (i === this.index && (this.active || o.keepVisible)) cursor(ctx, r.x - 4, cy, this.active ? t : 0);
    }
    // 스크롤 표시
    const totalRows = Math.ceil(this.items.length / this.cols);
    if (this.scroll > 0) tri(ctx, o.x + o.w - 18, o.y + 10, true);
    if (this.scroll + this.visRows < totalRows) tri(ctx, o.x + o.w - 18, o.y + this.height - 14, false);
  }
}

function tri(ctx: CanvasRenderingContext2D, x: number, y: number, up: boolean) {
  ctx.fillStyle = UI.gold;
  ctx.beginPath();
  if (up) {
    ctx.moveTo(x - 5, y + 4);
    ctx.lineTo(x + 5, y + 4);
    ctx.lineTo(x, y - 2);
  } else {
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x, y + 6);
  }
  ctx.closePath();
  ctx.fill();
}
