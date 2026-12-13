// 게임 포털 연동 (CrazyGames HTML5 SDK v3)
// SDK 스크립트가 없거나 CrazyGames 밖(일반 웹, 아티팩트)이면 모든 호출이 조용히 아무 일도 하지 않는다.
import { audio } from './audio';

type Env = 'local' | 'crazygames' | 'disabled';
interface Settings {
  muteAudio?: boolean;
}
interface AdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (e: unknown) => void;
}
interface CrazySDK {
  init(): Promise<void>;
  environment: Env;
  game: {
    loadingStart(): void;
    loadingStop(): void;
    gameplayStart(): void;
    gameplayStop(): void;
    happytime(): void;
    settings?: Settings;
    addSettingsChangeListener?(f: (s: Settings) => void): void;
  };
  ad: { requestAd(type: 'midgame' | 'rewarded', cb: AdCallbacks): void };
  data?: { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
}

declare global {
  interface Window {
    CrazyGames?: { SDK: CrazySDK };
  }
}

/** 중간 광고 사이의 최소 간격 */
const AD_GAP_MS = 5 * 60_000;
/** 처음 광고까지 최소 플레이 시간 */
const FIRST_AD_MS = 3 * 60_000;
/** SDK가 광고 콜백을 끝내 부르지 않을 때를 대비한 안전 장치 */
const AD_TIMEOUT_MS = 90_000;

let sdk: CrazySDK | null = null;
let playing = false;
let adBusy = false;
let lastAd = 0;

function call(f: (s: CrazySDK) => void) {
  if (!sdk) return;
  try {
    f(sdk);
  } catch (e) {
    console.warn('[platform]', e);
  }
}

export const platform = {
  /** CrazyGames 안에서 돌고 있는지 */
  get active() {
    return sdk !== null;
  },

  /** SDK 초기화. 저장 데이터를 읽기 전에 끝나야 한다 */
  async init() {
    const s = window.CrazyGames?.SDK;
    if (!s) return;
    try {
      await Promise.race([
        s.init(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('SDK init timeout')), 6000)),
      ]);
    } catch (e) {
      console.warn('[platform] SDK를 쓸 수 없음', e);
      return;
    }
    if (s.environment !== 'crazygames' && s.environment !== 'local') return;
    sdk = s;
    lastAd = performance.now() - AD_GAP_MS + FIRST_AD_MS;
    // 포털 설정의 "소리 끄기"를 따른다
    const apply = (st?: Settings) => audio.hold('portal', !!st?.muteAudio);
    call((x) => {
      apply(x.game.settings);
      x.game.addSettingsChangeListener?.(apply);
    });
  },

  loadingStart() {
    call((s) => s.game.loadingStart());
  },
  loadingStop() {
    call((s) => s.game.loadingStop());
  },

  /** 플레이 중인지 알린다 (매 프레임 불러도 바뀔 때만 전달) */
  setPlaying(p: boolean) {
    if (adBusy) p = false;
    if (p === playing || !sdk) return;
    playing = p;
    call((s) => (p ? s.game.gameplayStart() : s.game.gameplayStop()));
  },

  /** 보스 처치·엔딩 같은 기쁜 순간 */
  happytime() {
    call((s) => s.game.happytime());
  },

  /**
   * 자연스러운 쉬는 지점(맵 이동 암전, 쓰러진 뒤)에서 중간 광고를 요청한다.
   * 간격이 덜 찼거나 SDK가 없으면 바로 끝난다. 광고 동안 소리를 끈다.
   */
  midgameAd(minGapMs = AD_GAP_MS): Promise<void> {
    if (!sdk || adBusy || performance.now() - lastAd < minGapMs) return Promise.resolve();
    const s = sdk;
    this.setPlaying(false);
    adBusy = true;
    return new Promise<void>((res) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        adBusy = false;
        lastAd = performance.now();
        audio.hold('ad', false);
        res();
      };
      setTimeout(finish, AD_TIMEOUT_MS);
      try {
        s.ad.requestAd('midgame', {
          adStarted: () => audio.hold('ad', true),
          adFinished: finish,
          adError: finish,
        });
      } catch {
        finish();
      }
    });
  },

  // ───────── 저장소: CrazyGames 안에서는 SDK 데이터(계정 동기화), 밖에서는 localStorage ─────────
  getItem(key: string): string | null {
    if (sdk?.data) {
      try {
        const v = sdk.data.getItem(key);
        if (v !== null && v !== undefined) return v;
      } catch {
        /* 데이터 모듈을 쓸 수 없으면 localStorage로 */
      }
    }
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): boolean {
    let ok = false;
    if (sdk?.data) {
      try {
        sdk.data.setItem(key, value);
        ok = true;
      } catch {
        /* 무시하고 localStorage에도 쓴다 */
      }
    }
    try {
      localStorage.setItem(key, value);
      ok = true;
    } catch {
      /* 저장소 사용 불가 */
    }
    return ok;
  },
};
