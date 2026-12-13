// 입력 관리자: 키보드 + 터치 패드 + 포인터 탭을 하나의 "액션"으로 통합한다.
// 눌림(press) 이벤트는 핸들러 스택의 맨 위에만 전달된다 → 메뉴/대화창이 겹쳐도 안전.

export type Action = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'cancel' | 'run';
export const DIRS: Action[] = ['up', 'down', 'left', 'right'];

export interface InputHandler {
  onPress?(a: Action): void;
  /** 논리 좌표(640x480)의 탭. true를 반환하면 처리된 것으로 본다 */
  onTap?(x: number, y: number): boolean | void;
  /** onTap이 처리하지 않은 탭을 '결정'으로 취급 */
  tapConfirms?: boolean;
}

const KEYMAP: Record<string, Action> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Enter: 'confirm', NumpadEnter: 'confirm', Space: 'confirm', KeyZ: 'confirm', KeyJ: 'confirm',
  Escape: 'cancel', KeyX: 'cancel', Backspace: 'cancel', KeyK: 'cancel',
  ShiftLeft: 'run', ShiftRight: 'run',
};

class InputManager {
  private stack: InputHandler[] = [];
  private holders = new Map<Action, Set<string>>();
  private dirOrder: Action[] = [];
  private repeatTimer = new Map<Action, number>();
  running = false;
  private anyListeners: (() => void)[] = [];
  private hotkeys = new Map<string, () => void>();

  push(h: InputHandler) {
    this.stack.push(h);
    return h;
  }
  remove(h: InputHandler) {
    const i = this.stack.lastIndexOf(h);
    if (i >= 0) this.stack.splice(i, 1);
  }
  get top(): InputHandler | undefined {
    return this.stack[this.stack.length - 1];
  }

  isHeld(a: Action) {
    return (this.holders.get(a)?.size ?? 0) > 0;
  }
  /** 가장 최근에 누른 방향 (유지 중인 것만) */
  get dir(): Action | null {
    for (let i = this.dirOrder.length - 1; i >= 0; i--) if (this.isHeld(this.dirOrder[i])) return this.dirOrder[i];
    return null;
  }

  onAnyInput(fn: () => void) {
    this.anyListeners.push(fn);
  }
  hotkey(code: string, fn: () => void) {
    this.hotkeys.set(code, fn);
  }

  press(source: string, a: Action) {
    this.anyListeners.forEach((f) => f());
    let set = this.holders.get(a);
    if (!set) this.holders.set(a, (set = new Set()));
    const wasHeld = set.size > 0;
    set.add(source);
    if (wasHeld) return;
    if (DIRS.includes(a)) {
      this.dirOrder = this.dirOrder.filter((d) => d !== a);
      this.dirOrder.push(a);
      // 메뉴용 자동 반복
      const t = window.setTimeout(() => {
        const iv = window.setInterval(() => {
          if (this.isHeld(a)) this.dispatch(a);
        }, 85);
        this.repeatTimer.set(a, iv);
      }, 270);
      this.repeatTimer.set(a, t);
    }
    if (a !== 'run') this.dispatch(a);
  }

  release(source: string, a: Action) {
    const set = this.holders.get(a);
    if (!set) return;
    set.delete(source);
    if (set.size === 0) {
      const t = this.repeatTimer.get(a);
      if (t !== undefined) {
        clearTimeout(t);
        clearInterval(t);
      }
      this.repeatTimer.delete(a);
    }
  }

  releaseAll() {
    for (const [a, set] of this.holders) for (const s of [...set]) this.release(s, a);
  }

  dispatch(a: Action) {
    this.top?.onPress?.(a);
  }

  tap(x: number, y: number) {
    this.anyListeners.forEach((f) => f());
    const h = this.top;
    if (!h) return;
    if (h.onTap && h.onTap(x, y)) return;
    if (h.tapConfirms) h.onPress?.('confirm');
  }

  attach(canvas: HTMLCanvasElement, toLogical: (cx: number, cy: number) => [number, number]) {
    window.addEventListener('keydown', (e) => {
      const hk = this.hotkeys.get(e.code);
      if (hk && !e.repeat) {
        hk();
        e.preventDefault();
        return;
      }
      const a = KEYMAP[e.code];
      if (!a) return;
      e.preventDefault();
      if (e.repeat) return;
      this.press('k:' + e.code, a);
    });
    window.addEventListener('keyup', (e) => {
      const a = KEYMAP[e.code];
      if (a) this.release('k:' + e.code, a);
    });
    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAll();
    });
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      canvas.focus?.();
      const r = canvas.getBoundingClientRect();
      const [x, y] = toLogical(e.clientX - r.left, e.clientY - r.top);
      this.tap(x, y);
    });
  }

}

export const input = new InputManager();

