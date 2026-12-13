// 엔딩: 별등불이 돌아온 마을 + 스태프롤
import { Scene, W, H } from '../../engine/game';
import { audio } from '../../engine/audio';
import { input, type InputHandler } from '../../engine/input';
import { text, drawFrame, UI } from '../../engine/draw';
import { formatTime } from '../../engine/util';
import { ART } from '../assets';
import { G, setFlag, questState } from '../state';
import { HEROES } from '../data/party';
import { QUESTS } from '../data/quests';
import { TitleScene } from './title';
import { L } from '../../engine/i18n';
import { platform } from '../../engine/platform';

const LINES: [string, number, string?][] = [
  [L('그림자 움브라가 흩어지고, 녹스의 동생 루나가 눈을 떴다.', 'Umbra scattered into nothing, and Nox\'s sister Luna awoke.'), 18],
  ['', 10],
  [L('루나의 손끝에서 피어난 빛이 동굴을 지나', 'Light bloomed from Luna\'s fingertips and flowed'), 17],
  [L('호수와 늪, 숲 끝까지 번져 나갔다.', 'through the cave, the lake, the marsh and the woods.'), 17],
  [L('별등불은 다시 언덕 위에서 빛나기 시작했다.', 'Once again, the Star Lantern shone upon the hill.'), 17],
  ['', 16],
  [L('녹스는 동생 곁에 남아 남은 생을 속죄하기로 했다.', 'Nox stayed by his sister\'s side to atone for what he\'d done.'), 17],
  [L('"이번엔… 빛을 지키는 쪽에 서 보겠습니다."', '"This time... I will stand on the side of the light."'), 17, '#c9b8ff'],
  ['', 16],
  [L('카이는 은물결 마을로 돌아가 노을 할머니 앞에 무릎을 꿇었다.', 'Kai returned to Silverwave and knelt before Grandma Noeul.'), 17],
  [L('리나는 한참을 울다가 오빠의 등을 세게 한 대 때렸다.', 'Rina wept for a while, then thumped her brother on the back.'), 17],
  [L('그 밤, 등대 불빛은 유난히 밝았다.', 'That night, the lighthouse shone brighter than ever.'), 17],
  ['', 16],
  [L('브람은 수정 골렘이 남긴 조각으로', 'From the shards the Crystal Golem left behind,'), 17],
  [L('마을에 새 종을 하나 만들어 걸었다.', 'Bram forged a new bell for the village.'), 17],
  [L('세라는 마법 학교로 돌아가 그림자 마법의 위험을 알렸고,', 'Sera returned to the academy to warn of shadow magic,'), 17],
  [L('고목 수호자는 다시 숲의 오래된 꿈을 꾸기 시작했다.', 'and the Elder Treant returned to its ancient dreams.'), 17],
  ['', 16],
  [L('그리고 한 달 뒤, 새벽마을에서 별등불 축제가 열렸다.', 'A month later, Dawnvale held a Star Lantern Festival.'), 17],
  [L('촌장은 아렌에게 정식 수호기사의 검을 건넸고,', 'The Elder gave Aren the sword of a true Guardian Knight,'), 17],
  [L('아렌은 그 검을 높이 들어 동료들에게 돌렸다.', 'and Aren held it high and turned to the others.'), 17],
  [L('"우리 넷이 함께 지킨 빛이니까."', '"We protected this light together, all four of us."'), 17, '#ffe3a0'],
  ['', 34],
  [L('별등불 수호자', 'Keeper of the Star Lantern'), 30, '#ffe3a0'],
  [L('KEEPER OF THE STAR LANTERN', 'THANK YOU FOR PLAYING'), 13, '#bfe3d6'],
  ['', 20],
  [L('기획 · 프로그램 · 도트 · 음악', 'Design · Programming · Pixel Art · Music'), 14, '#8fa29d'],
  ['Claude Code', 18],
  ['', 10],
  [L('글꼴', 'Font'), 14, '#8fa29d'],
  ['Galmuri — Lee Minseo (SIL Open Font License)', 15],
  ['', 10],
  [L('엔진', 'Engine'), 14, '#8fa29d'],
  [L('TypeScript + Canvas 2D + Web Audio (직접 제작)', 'TypeScript + Canvas 2D + Web Audio (handmade)'), 15],
  ['', 30],
];

export class EndingScene extends Scene {
  private t = 0;
  private scroll = 0;
  private sparks: { x: number; y: number; v: number; p: number }[] = [];
  private canExit = false;
  private handler: InputHandler;
  private total = 0;

  constructor() {
    super();
    this.handler = {
      onPress: (a) => {
        if (a === 'confirm' && this.canExit) this.exitToTitle();
      },
      tapConfirms: true,
    };
  }

  enter() {
    setFlag('cleared');
    platform.happytime();
    input.push(this.handler);
    audio.play('ending', true);
    this.game.fade.a = 1;
    this.game.fadeTo(0, 1500);
    for (let i = 0; i < 40; i++) this.sparks.push({ x: Math.random() * W, y: Math.random() * H, v: 10 + Math.random() * 25, p: Math.random() * 6 });
    this.total = LINES.reduce((s, [, sz]) => s + sz + 14, 0);
  }

  exit() {
    input.remove(this.handler);
  }

  private exiting = false;
  private async exitToTitle() {
    if (this.exiting) return;
    this.exiting = true;
    audio.sfx('confirm');
    await this.game.fadeTo(1, 900);
    this.game.replace(new TitleScene());
  }

  update(dt: number) {
    this.t += dt;
    const speed = input.isHeld('confirm') ? 90 : 26;
    if (this.t > 2) this.scroll += dt * speed;
    if (this.scroll > this.total + 220) this.canExit = true;
    for (const s of this.sparks) {
      s.y -= s.v * dt;
      if (s.y < -10) {
        s.y = H + 10;
        s.x = Math.random() * W;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.drawImage(ART.bg.title, 0, 0, 320, 240, 0, 0, W, H);
    // 하늘을 따뜻하게
    ctx.fillStyle = 'rgba(255,190,90,0.07)';
    ctx.fillRect(0, 0, W, H);
    // 별등불의 빛
    const lx = 410;
    const ly = 238;
    const pulse = 1 + Math.sin(this.t * 2) * 0.05;
    const gr = ctx.createRadialGradient(lx, ly, 4, lx, ly, 220 * pulse);
    gr.addColorStop(0, 'rgba(255,226,140,0.75)');
    gr.addColorStop(0.25, 'rgba(255,200,110,0.25)');
    gr.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    drawFrame(ctx, ART.lantern, 0, lx, ly + 6, { scale: 2, anchor: 'bottom' });
    for (const s of this.sparks) {
      ctx.fillStyle = `rgba(255,230,150,${0.4 + 0.5 * Math.abs(Math.sin(this.t * 2 + s.p))})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
    }
    // 동료들
    const xs = [340, 384, 428, 472];
    G.d.party.forEach((m, i) => {
      drawFrame(ctx, ART.chars[m.id], 3, xs[i] ?? 340 + i * 44, 300 + (i % 2) * 4, { scale: 3, anchor: 'bottom' });
    });
    // 스크롤 텍스트
    ctx.fillStyle = 'rgba(4,10,12,0.35)';
    ctx.fillRect(0, 0, W, H);
    let y = H + 10 - this.scroll;
    for (const [s, size, col] of LINES) {
      if (s && y > -40 && y < H + 40) {
        const a = Math.min(1, Math.min(y, H - y) / 70);
        text(ctx, s, W / 2, y, { size, align: 'center', color: col ?? UI.text, bold: size >= 30, outline: '#081214', outlineWidth: 4, alpha: Math.max(0, a) });
      }
      y += size + 14;
    }
    if (y < H - 60) {
      const cy = Math.max(84, y + 40);
      text(ctx, L('플레이해 주셔서 감사합니다!', 'Thank you for playing!'), W / 2, cy, { size: 22, align: 'center', color: UI.gold, outline: '#081214', outlineWidth: 4 });
      const lv = G.d.party.map((m) => `${HEROES[m.id].name} Lv ${m.level}`).join(' · ');
      const killed = Object.values(G.d.kills).reduce((a, b) => a + b, 0);
      const done = QUESTS.filter((q) => questState(q.id) === 2).length;
      text(ctx, lv, W / 2, cy + 36, { size: 14, align: 'center', outline: '#081214' });
      text(ctx, L(`플레이 시간 ${formatTime(G.d.time)} · 전투 ${G.d.battles}회 · 쓰러뜨린 적 ${killed}`, `Play time ${formatTime(G.d.time)} · Battles ${G.d.battles} · Enemies defeated ${killed}`), W / 2, cy + 58, { size: 14, align: 'center', outline: '#081214' });
      text(ctx, L(`완료한 의뢰 ${done} / ${QUESTS.length} · 걸음 ${G.d.steps}`, `Quests completed ${done} / ${QUESTS.length} · Steps ${G.d.steps}`), W / 2, cy + 80, { size: 14, align: 'center', outline: '#081214', color: done === QUESTS.length ? UI.gold : UI.text });
      if (this.canExit) text(ctx, L('결정 키를 누르면 타이틀로 돌아갑니다', 'Press the confirm key to return to the title'), W / 2, cy + 116, { size: 14, align: 'center', color: UI.dim, alpha: 0.6 + 0.4 * Math.sin(this.t * 3), outline: '#081214' });
    }
  }
}
