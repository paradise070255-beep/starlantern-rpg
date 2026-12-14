// 부팅: 글꼴 로드 → 그래픽 생성 → 게임 시작
import './style.css';
import { Game } from './engine/game';
import { input, type Action } from './engine/input';
import { audio } from './engine/audio';
import { SONGS } from './game/data/music';
import { buildAssets } from './game/assets';
import { TitleScene } from './game/scenes/title';
import { G } from './game/state';
import { L, LANG } from './engine/i18n';
import { platform } from './engine/platform';

async function loadFonts() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load("16px 'Galmuri11'"), document.fonts.load("16px 'Galmuri11 Bold'")]),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
  } catch {
    /* 시스템 글꼴로 대체 */
  }
}

function setupPad() {
  const dpad = document.getElementById('dpad');
  if (dpad) {
    const parts: Record<string, Element | null> = {
      up: dpad.querySelector('.u'), down: dpad.querySelector('.d'), left: dpad.querySelector('.l'), right: dpad.querySelector('.r'),
    };
    let cur: Action | null = null;
    const set = (a: Action | null) => {
      if (a === cur) return;
      if (cur) {
        input.release('pad:dir', cur);
        parts[cur]?.classList.remove('on');
      }
      cur = a;
      if (a) {
        input.press('pad:dir', a);
        parts[a]?.classList.add('on');
      }
    };
    const fromEvent = (e: PointerEvent): Action | null => {
      const r = dpad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < 12) return cur;
      return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    };
    dpad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dpad.setPointerCapture(e.pointerId);
      set(fromEvent(e));
    });
    dpad.addEventListener('pointermove', (e) => {
      if (cur) set(fromEvent(e));
    });
    const up = () => set(null);
    dpad.addEventListener('pointerup', up);
    dpad.addEventListener('pointercancel', up);
    dpad.addEventListener('lostpointercapture', up);
  }
  document.querySelectorAll<HTMLButtonElement>('.ab button').forEach((b) => {
    const a = b.dataset.a as Action;
    const src = 'pad:' + a;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add('on');
      input.press(src, a);
    });
    const up = () => {
      b.classList.remove('on');
      input.release(src, a);
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
  });
  document.getElementById('pad')?.addEventListener('contextmenu', (e) => e.preventDefault());
}

function setupMute() {
  const btn = document.getElementById('mute');
  if (!btn) return;
  const sync = (m: boolean) => {
    btn.textContent = m ? L('소리 꺼짐', 'Sound off') : L('소리 켜짐', 'Sound on');
    btn.setAttribute('aria-pressed', String(m));
  };
  audio.onMute(sync);
  btn.addEventListener('click', () => {
    audio.unlock();
    audio.toggleMute();
    (document.querySelector('#game canvas') as HTMLCanvasElement | null)?.focus();
  });
  sync(audio.muted);
}

// 페이지 바깥 글자(제목, 키 안내)도 언어에 맞춘다
function localizePage() {
  document.documentElement.lang = LANG;
  const name = L('별등불 수호자', 'Keeper of the Star Lantern');
  document.title = name;
  const h1 = document.querySelector('header h1');
  if (h1?.lastChild) h1.lastChild.textContent = name;
  const rotate = document.getElementById('rotate');
  if (rotate) rotate.textContent = L('휴대폰을 가로로 돌리면 화면이 더 커져요', 'Turn your phone sideways for a bigger screen');
  const loading = document.getElementById('loading');
  if (loading) loading.textContent = L('불러오는 중…', 'Loading…');
  const keys = document.querySelector('footer .keys');
  if (keys) {
    const k = (s: string) => `<kbd>${s}</kbd>`;
    keys.innerHTML = [
      `${L('이동', 'Move')} ${k('←↑↓→')}`,
      `${L('결정', 'Confirm')} ${k('Z')}`,
      `${L('메뉴/취소', 'Menu/Cancel')} ${k('X')}`,
      `${L('달리기', 'Run')} ${k('Shift')}`,
      `${L('소리', 'Sound')} ${k('M')}`,
    ].join(' · ');
  }
}

async function boot() {
  localizePage();
  // 포털 SDK를 먼저 준비한다 (저장 데이터를 읽기 전에 끝나야 함)
  await platform.init();
  platform.loadingStart();
  await loadFonts();
  buildAssets();
  audio.register(SONGS);
  platform.loadingStop();
  const host = document.getElementById('game')!;
  document.getElementById('loading')?.remove();
  const game = new Game(host);
  input.onAnyInput(() => audio.unlock());
  input.hotkey('KeyM', () => {
    audio.unlock();
    audio.toggleMute();
  });
  setupPad();
  setupMute();
  game.push(new TitleScene());
  game.start();
  game.canvas.focus();
  // 디버그/테스트용 핸들 (게임 진행에는 영향 없음)
  (window as unknown as { __game: Game; __G: typeof G }).__game = game;
  (window as unknown as { __G: typeof G }).__G = G;
}

boot();
