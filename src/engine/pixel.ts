// 절차적 도트(픽셀아트) 생성기: 안티앨리어싱 없는 정수 격자 위에 도형을 찍는다.

export type Pal = Record<string, string>;

export class Px {
  data: (string | null)[];
  constructor(public w: number, public h: number) {
    this.data = new Array(w * h).fill(null);
  }

  set(x: number, y: number, c: string | null): this {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    this.data[y * this.w + x] = c;
    return this;
  }
  get(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.data[y * this.w + x];
  }

  fill(c: string) {
    this.data.fill(c);
    return this;
  }

  rect(x: number, y: number, w: number, h: number, c: string | null) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: string | null) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, c);
      }
    return this;
  }
  circle(cx: number, cy: number, r: number, c: string | null) {
    return this.ellipse(cx, cy, r, r, c);
  }

  /** 왼쪽 위에서 빛이 오는 입체 타원 */
  shade(cx: number, cy: number, rx: number, ry: number, base: string, light: string, dark: string, hi?: string) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const d = -(nx * 0.65 + ny * 0.76);
        let c = base;
        if (d > 0.42) c = light;
        if (hi && d > 0.62 && r2 < 0.55) c = hi;
        if (d < -0.38 || (r2 > 0.78 && ny > 0.25)) c = dark;
        this.set(x, y, c);
      }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string | null, thick = 1) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (thick <= 1) this.set(x0, y0, c);
      else this.rect(x0 - Math.floor((thick - 1) / 2), y0 - Math.floor((thick - 1) / 2), thick, thick, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
    return this;
  }

  /** 다각형 채우기 (픽셀 중심 기준 포함 판정) */
  poly(pts: [number, number][], c: string | null) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (let y = Math.floor(minY); y <= maxY; y++)
      for (let x = Math.floor(minX); x <= maxX; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.set(x, y, c);
      }
    return this;
  }

  /** 문자 템플릿 찍기 ('.' 또는 ' ' = 투명) */
  tpl(rows: string[], pal: Pal, ox = 0, oy = 0, flip = false) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const c = pal[ch];
        if (c === undefined) continue;
        const tx = flip ? ox + (row.length - 1 - x) : ox + x;
        this.set(tx, oy + y, c);
      }
    });
    return this;
  }

  /** 불투명 영역 바깥쪽 1px 테두리 */
  outline(c: string, diagonal = false) {
    const snap = this.data.slice();
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= this.w || y >= this.h ? null : snap[y * this.w + x]);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (at(x, y)) continue;
        let n = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
        if (!n && diagonal) n = at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1);
        if (n) this.data[y * this.w + x] = c;
      }
    return this;
  }

  /** 특정 색 픽셀에 무작위 점 */
  speckle(target: string, c: string, prob: number, rnd: () => number) {
    for (let i = 0; i < this.data.length; i++) if (this.data[i] === target && rnd() < prob) this.data[i] = c;
    return this;
  }

  /** 왼쪽 절반을 오른쪽에 거울 복사 */
  mirror() {
    const half = Math.floor(this.w / 2);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < half; x++) this.data[y * this.w + (this.w - 1 - x)] = this.data[y * this.w + x];
    return this;
  }

  flipped() {
    const p = new Px(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.data[y * this.w + x] = this.data[y * this.w + (this.w - 1 - x)];
    return p;
  }

  clone() {
    const p = new Px(this.w, this.h);
    p.data = this.data.slice();
    return p;
  }

  /** 다른 Px를 위에 겹쳐 찍기 */
  stamp(src: Px, ox: number, oy: number) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const c = src.data[y * src.w + x];
        if (c) this.set(ox + x, oy + y, c);
      }
    return this;
  }

  toCanvas(scale = 1) {
    const c = document.createElement('canvas');
    c.width = this.w * scale;
    c.height = this.h * scale;
    const g = c.getContext('2d')!;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const col = this.data[y * this.w + x];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x * scale, y * scale, scale, scale);
      }
    return c;
  }
}
