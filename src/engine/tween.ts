// 게임 시간 기반 트윈 & 타이머 (Promise 기반 → async 이벤트 스크립트에 사용)

export type EaseFn = (t: number) => number;

export const Ease = {
  linear: (t: number) => t,
  quadIn: (t: number) => t * t,
  quadOut: (t: number) => 1 - (1 - t) * (1 - t),
  quadInOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  sineInOut: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  backOut: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  },
  bounceOut: (t: number) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};

interface ActiveTween {
  target: Record<string, number>;
  from: Record<string, number>;
  to: Record<string, number>;
  dur: number;
  t: number;
  ease: EaseFn;
  resolve: () => void;
  onUpdate?: (k: number) => void;
}
interface ActiveTimer {
  left: number;
  resolve: () => void;
  cancelled?: boolean;
}

class TweenManager {
  private tweens: ActiveTween[] = [];
  private timers: ActiveTimer[] = [];

  update(dtMs: number) {
    if (this.tweens.length) {
      const done: ActiveTween[] = [];
      for (const tw of this.tweens) {
        tw.t += dtMs;
        const k = Math.min(1, tw.t / tw.dur);
        const e = tw.ease(k);
        for (const key in tw.to) tw.target[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * e;
        tw.onUpdate?.(k);
        if (k >= 1) done.push(tw);
      }
      if (done.length) {
        this.tweens = this.tweens.filter((t) => !done.includes(t));
        done.forEach((t) => t.resolve());
      }
    }
    if (this.timers.length) {
      const fired: ActiveTimer[] = [];
      for (const tm of this.timers) {
        tm.left -= dtMs;
        if (tm.left <= 0) fired.push(tm);
      }
      if (fired.length) {
        this.timers = this.timers.filter((t) => !fired.includes(t));
        fired.forEach((t) => t.resolve());
      }
    }
  }

  /** target의 숫자 속성을 ms 동안 to 값으로 보간 */
  to<T extends object>(target: T, to: Partial<Record<keyof T, number>>, ms: number, ease: EaseFn = Ease.quadOut, onUpdate?: (k: number) => void): Promise<void> {
    const tgt = target as unknown as Record<string, number>;
    // 같은 대상/속성에 걸린 기존 트윈은 제거 (충돌 방지)
    const keys = Object.keys(to);
    this.tweens = this.tweens.filter((t) => {
      if (t.target !== tgt) return true;
      for (const k of keys) delete t.to[k];
      if (Object.keys(t.to).length > 0) return true;
      t.resolve(); // 대체된 트윈을 기다리던 쪽이 멈추지 않도록
      return false;
    });
    return new Promise((resolve) => {
      const from: Record<string, number> = {};
      for (const k of keys) from[k] = tgt[k];
      if (ms <= 0) {
        for (const k of keys) tgt[k] = (to as Record<string, number>)[k];
        resolve();
        return;
      }
      this.tweens.push({ target: tgt, from, to: { ...(to as Record<string, number>) }, dur: ms, t: 0, ease, resolve, onUpdate });
    });
  }

  wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      if (ms <= 0) return resolve();
      this.timers.push({ left: ms, resolve });
    });
  }

  /** 대상에 걸린 모든 트윈 중지 (기다리던 Promise는 즉시 완료) */
  kill(target: object) {
    this.tweens = this.tweens.filter((t) => {
      if (t.target !== (target as unknown)) return true;
      t.resolve();
      return false;
    });
  }
}

export const tweens = new TweenManager();
export const wait = (ms: number) => tweens.wait(ms);
export const tween = tweens.to.bind(tweens);
