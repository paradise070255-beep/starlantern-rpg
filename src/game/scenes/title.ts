// 타이틀 화면
import { Scene, W, H } from '../../engine/game';
import { audio } from '../../engine/audio';
import { input, type InputHandler } from '../../engine/input';
import { panel, text, UI } from '../../engine/draw';
import { formatTime } from '../../engine/util';
import { mulberry32 } from '../../engine/util';
import { ART } from '../assets';
import { MAPS } from '../data/maps';
import { G, newGameData, readSave, loadGame } from '../state';
import { Menu } from '../ui/menu';
import { WorldScene } from './world';
import { L, LANG, setLang } from '../../engine/i18n';

export class TitleScene extends Scene {
  private t = 0;
  private menu!: Menu;
  private stars: { x: number; y: number; p: number; s: number }[] = [];
  private shoot = { x: -100, y: 0, t: 99 };
  private help = false;

  enter() {
    const rnd = mulberry32(5);
    for (let i = 0; i < 40; i++) this.stars.push({ x: rnd() * W, y: rnd() * 290, p: rnd() * 6, s: rnd() < 0.2 ? 2 : 1 });
    audio.play('title');
    this.game.fade.a = 1;
    this.game.fadeTo(0, 700);
    this.run();
  }

  private async run() {
    for (;;) {
      const save = readSave();
      const info = save ? `Lv ${save.party[0].level} · ${MAPS[save.map]?.name ?? ''} · ${formatTime(save.time)}` : L('기록 없음', 'No save');
      this.menu = new Menu(
        [
          { label: L('새로 시작', 'New Game') },
          { label: L('이어하기', 'Continue'), right: info, disabled: !save },
          { label: L('조작 방법', 'Controls') },
          { label: L('언어', 'Language'), right: LANG === 'ko' ? '한국어 ▸ English' : 'English ▸ 한국어' },
        ],
        { x: W / 2 - 205, y: 280, w: 410, itemH: 32, size: 18, cancelable: false, start: save ? 1 : 0 },
      );
      const c = await this.menu.choose();
      if (c === 0) {
        // 자동 저장이라 새로 시작하면 기존 기록을 덮어쓴다: 한 번 묻는다
        if (save && !(await this.confirmNew())) continue;
        G.d = newGameData();
        await this.go({ map: 'village', x: 16, y: 5, dir: 'up', opening: true });
        return;
      }
      if (c === 1 && loadGame()) {
        await this.go({ map: G.d.map, x: G.d.x, y: G.d.y, dir: G.d.dir });
        return;
      }
      if (c === 2) await this.showHelp();
      if (c === 3) {
        audio.stopMusic();
        await this.game.fadeTo(1, 300);
        setLang(LANG === 'ko' ? 'en' : 'ko');
        return;
      }
    }
  }

  private async confirmNew() {
    this.menu = new Menu([{ label: L('지우고 새로 시작', 'Erase and start over') }, { label: L('그만둔다', 'Cancel') }], {
      x: W / 2 - 220, y: 280, w: 440, itemH: 32, size: 18, start: 1,
      title: L('저장된 모험이 지워져요. 새로 시작할까요?', 'Your saved adventure will be erased. Start over?'),
    });
    return (await this.menu.choose()) === 0;
  }

  private async go(start: ConstructorParameters<typeof WorldScene>[0]) {
    audio.stopMusic();
    await this.game.fadeTo(1, 600);
    this.game.replace(new WorldScene(start));
  }

  private showHelp() {
    this.help = true;
    return new Promise<void>((res) => {
      const h: InputHandler = {
        onPress: (a) => {
          if (a === 'confirm' || a === 'cancel') end();
        },
        tapConfirms: true,
      };
      const end = () => {
        audio.sfx('cancel');
        input.remove(h);
        this.help = false;
        res();
      };
      input.push(h);
    });
  }

  update(dt: number) {
    this.t += dt;
    this.shoot.t += dt;
    if (this.shoot.t > 6 + Math.random() * 4) {
      this.shoot = { x: 120 + Math.random() * 400, y: 20 + Math.random() * 80, t: 0 };
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.drawImage(ART.bg.title, 0, 0, 320, 240, 0, 0, W, H);
    for (const s of this.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(this.t * 1.3 + s.p));
      ctx.fillStyle = `rgba(255,240,200,${a})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s * 2, s.s * 2);
    }
    if (this.shoot.t < 0.8) {
      const k = this.shoot.t / 0.8;
      const x = this.shoot.x + k * 160;
      const y = this.shoot.y + k * 70;
      const g = ctx.createLinearGradient(x - 60, y - 26, x, y);
      g.addColorStop(0, 'rgba(255,240,190,0)');
      g.addColorStop(1, `rgba(255,240,190,${1 - k})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 60, y - 26);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    // 언덕 위 빈 제단에서 희미하게 빛나는 별 하나
    const gx = 410;
    const gy = 214 + Math.sin(this.t * 1.5) * 4;
    const gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, 46);
    gr.addColorStop(0, 'rgba(255,214,110,0.55)');
    gr.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(gx - 50, gy - 50, 100, 100);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(gx - 2, gy - 2, 4, 4);
    ctx.fillRect(gx - 6, gy, 12, 1);
    ctx.fillRect(gx, gy - 6, 1, 12);

    // 제목
    const ty = 86 + Math.sin(this.t * 1.2) * 2;
    if (LANG === 'ko') {
      text(ctx, '별등불 수호자', W / 2, ty, { size: 52, align: 'center', bold: true, color: '#ffe3a0', outline: '#2a1a08', outlineWidth: 8 });
      text(ctx, 'KEEPER OF THE STAR LANTERN', W / 2, ty + 66, { size: 13, align: 'center', color: '#bfe3d6', shadow: '#0a1a1a' });
    } else {
      text(ctx, 'KEEPER OF THE', W / 2, ty - 6, { size: 18, align: 'center', bold: true, color: '#bfe3d6', outline: '#0a1a1a', outlineWidth: 5 });
      text(ctx, 'Star Lantern', W / 2, ty + 18, { size: 52, align: 'center', bold: true, color: '#ffe3a0', outline: '#2a1a08', outlineWidth: 8 });
    }
    this.menu?.render(ctx, this.t);
    text(ctx, L('글꼴: Galmuri (SIL OFL) · TypeScript + Canvas 2D', 'Font: Galmuri (SIL OFL) · TypeScript + Canvas 2D'), W / 2, H - 22, { size: 12, align: 'center', color: 'rgba(200,220,210,0.55)', shadow: false });

    if (this.help) {
      ctx.fillStyle = 'rgba(4,10,12,0.6)';
      ctx.fillRect(0, 0, W, H);
      panel(ctx, 70, 70, W - 140, 330, { title: L('조작 방법', 'Controls'), highlight: true });
      const rows: [string, string][] = [
        [L('이동', 'Move'), L('방향키 / WASD  (터치: 십자 패드)', 'Arrow keys / WASD  (Touch: D-pad)')],
        [L('달리기', 'Run'), L('Shift 누른 채 이동', 'Hold Shift while moving')],
        [L('결정 · 대화 · 조사', 'Confirm / Talk'), L('Z / Space / Enter  (터치: A)', 'Z / Space / Enter  (Touch: A)')],
        [L('취소 · 메뉴', 'Cancel / Menu'), L('X / Esc  (터치: B)', 'X / Esc  (Touch: B)')],
        [L('소리 켜기/끄기', 'Sound on/off'), 'M'],
        [L('전투', 'Battle'), L('「자동」은 회복과 약점 공격을 알아서', '"Auto": heals and hits weaknesses for you')],
        [L('의뢰', 'Quests'), L('메뉴의 「퀘스트」에서 목표와 진행 확인', 'Goals and progress under "Quests"')],
        [L('기록', 'Saving'), L('자동 저장 (끈 자리에서 이어하기)', 'Automatic (resume where you left off)')],
      ];
      rows.forEach(([k, v], i) => {
        text(ctx, k, 100, 100 + i * 33, { size: 15, color: UI.gold });
        text(ctx, v, LANG === 'en' ? 236 : 250, 100 + i * 33, { size: 15 });
      });
      text(ctx, L('결정 키를 누르면 돌아갑니다', 'Press the confirm key to go back'), W / 2, 372, { size: 13, align: 'center', color: UI.dim });
    }
  }
}
