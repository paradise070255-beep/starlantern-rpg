// 턴제 전투 씬: 최대 4인 파티, 상태 이상·강화, 보스 패턴(차지·2단계), 훔치기, 장비 특수 효과
import { Scene, W, H } from '../../engine/game';
import { input, type InputHandler } from '../../engine/input';
import { audio } from '../../engine/audio';
import { tween, wait, Ease } from '../../engine/tween';
import { panel, text, bar, drawFrame, downArrow, wrap, UI, type Sheet } from '../../engine/draw';
import { rand, weightedPick, josa, pick, clamp } from '../../engine/util';
import { ART } from '../assets';
import { MONSTERS, type MonsterDef, type EnemyAction } from '../data/monsters';
import { SKILLS, STATUS_INFO, type SkillDef, type Element, type StatusId } from '../data/skills';
import { ITEMS } from '../data/items';
import { G, stats, equipFx, skillsOf, gainExp, addItem, removeItem, itemCount, inventoryList, memberName, skillName, type Member } from '../state';
import { Menu, type MenuItem } from '../ui/menu';
import { L } from '../../engine/i18n';

export type BattleResult = 'win' | 'lose' | 'flee';
export interface BattleOpts {
  enemies: string[];
  bg: string;
  boss: boolean;
  canFlee: boolean;
  /** 도망 성공 확률을 고정할 때 (예: 고목 0.5) */
  fleeChance?: number;
  music: string;
}

type Fx = ReturnType<typeof equipFx>;

interface Fighter {
  side: 'party' | 'enemy';
  name: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  def: number;
  mag: number;
  spd: number;
  m?: Member;
  mon?: MonsterDef;
  fx?: Fx;
  sheet: Sheet;
  x: number;
  y: number;
  ox: number;
  oy: number;
  flash: number;
  alpha: number;
  scaleY: number;
  guard: boolean;
  st: Partial<Record<StatusId, number>>;
  phase2?: boolean;
  regenCd?: number;
  charging?: EnemyAction | null;
  stolen?: boolean;
  fled?: boolean;
}

type Act =
  | { kind: 'attack'; actor: Fighter; target: Fighter }
  | { kind: 'skill'; actor: Fighter; skill: SkillDef; target: Fighter | null }
  | { kind: 'guard'; actor: Fighter }
  | { kind: 'item'; actor: Fighter; item: string; target: Fighter }
  | { kind: 'sleep'; actor: Fighter }
  | { kind: 'enemy'; actor: Fighter; action: EnemyAction; target: Fighter | null; release?: boolean };

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; grav: number }
interface Popup { x: number; y: number; text: string; color: string; t: number; size: number }
interface Bolt { x: number; y: number; t: number; color: string; segs: [number, number][] }
interface Ring { x: number; y: number; r: number; a: number; color: string }
interface Slash { x: number; y: number; t: number; color: string; kind: 'slash' | 'claw' | 'star' | 'cross' }
interface Streak { x0: number; y0: number; x1: number; y1: number; t: number; dur: number; color: string; width: number }

const alive = (f: Fighter) => f.hp > 0 && !f.fled;
const has = (f: Fighter, s: StatusId) => (f.st[s] ?? 0) > 0;

export class BattleScene extends Scene {
  gameplay = true;
  party: Fighter[] = [];
  enemies: Fighter[] = [];
  message = '';
  private t = 0;
  private particles: Particle[] = [];
  private popups: Popup[] = [];
  private bolts: Bolt[] = [];
  private rings: Ring[] = [];
  private slashes: Slash[] = [];
  private streaks: Streak[] = [];
  private flashScreen = { a: 0, c: '255,255,255' };
  private cmdMenu: Menu | null = null;
  private subMenu: Menu | null = null;
  private targetMarks: Fighter[] = [];
  private activeMember: Fighter | null = null;
  private skipFn: (() => void) | null = null;
  private waitingConfirm = false;
  private handler: InputHandler;
  private ended = false;
  private fleeByItem = false;

  constructor(private o: BattleOpts, private done: (r: BattleResult) => void) {
    super();
    this.handler = {
      onPress: (a) => {
        if (a === 'confirm' || a === 'cancel') this.skipFn?.();
      },
      tapConfirms: true,
    };
  }

  enter() {
    input.push(this.handler);
    audio.play(this.o.music, true);
    G.d.battles++;
    this.setup();
    this.game.fade.a = 1;
    this.game.fadeTo(0, 300);
    this.run();
  }

  exit() {
    input.remove(this.handler);
    this.cmdMenu?.close();
    this.subMenu?.close();
  }

  // ───────── 준비 ─────────
  private setup() {
    const n = G.d.party.length;
    const off = (4 - n) * 24;
    G.d.party.forEach((m, i) => {
      const s = stats(m);
      const fx = equipFx(m);
      this.party.push({
        side: 'party', name: memberName(m), hp: m.hp, maxHp: s.maxHp, mp: m.mp, maxMp: s.maxMp,
        atk: s.atk, def: s.def, mag: s.mag, spd: s.spd, m, fx, sheet: ART.chars[m.id],
        x: 504 + i * 30, y: 196 + off + i * 48, ox: 160, oy: 0, flash: 0, alpha: 1, scaleY: 1, guard: false,
        st: m.poison && m.hp > 0 && !fx.poisonImmune ? { poison: 99 } : {},
      });
    });
    const ne = this.o.enemies.length;
    const xs = ne === 1 ? [210] : ne === 2 ? [150, 300] : [100, 215, 330];
    const counts: Record<string, number> = {};
    const totals: Record<string, number> = {};
    for (const id of this.o.enemies) totals[id] = (totals[id] ?? 0) + 1;
    this.o.enemies.forEach((id, i) => {
      const mon = MONSTERS[id];
      counts[id] = (counts[id] ?? 0) + 1;
      const suffix = totals[id] > 1 ? ' ' + 'ABC'[counts[id] - 1] : '';
      this.enemies.push({
        side: 'enemy', name: mon.name + suffix, hp: mon.hp, maxHp: mon.hp, mp: 0, maxMp: 0,
        atk: mon.atk, def: mon.def, mag: mon.mag, spd: mon.spd, mon, sheet: ART.monsters[id],
        x: xs[i], y: mon.boss ? 322 : 300 + (ne === 3 && i === 1 ? 14 : 0), ox: -200, oy: 0, flash: 0, alpha: 0, scaleY: 1,
        guard: false, st: {}, regenCd: 0, charging: null,
      });
    });
  }

  // ───────── 연출 도구 ─────────
  private waitSkip(ms: number) {
    return new Promise<void>((res) => {
      let fin = false;
      const f = () => {
        if (fin) return;
        fin = true;
        if (this.skipFn === f) this.skipFn = null;
        res();
      };
      this.skipFn = f;
      wait(ms).then(f);
    });
  }

  private waitConfirm() {
    this.waitingConfirm = true;
    return new Promise<void>((res) => {
      this.skipFn = () => {
        this.skipFn = null;
        this.waitingConfirm = false;
        res();
      };
    });
  }

  private async msg(s: string, ms = 750) {
    this.message = s;
    await this.waitSkip(ms);
  }

  private popup(f: Fighter, s: string, color: string, size = 22) {
    const top = this.spriteTop(f);
    const stack = this.popups.filter((p) => p.t < 0.25 && Math.abs(p.x - (f.x + f.ox)) < 4).length;
    this.popups.push({ x: f.x + f.ox, y: top + 10 + stack * 18, text: s, color, t: 0, size });
  }

  private burst(x: number, y: number, colors: string[], n: number, speed = 120, grav = 0, size = 4, life = 0.6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.6), max: life, color: pick(colors), size, grav });
    }
  }

  private spriteTop(f: Fighter) {
    const h = f.side === 'party' ? 64 : f.sheet.fh * (f.mon?.scale ?? 3);
    return f.y - h;
  }
  private center(f: Fighter): [number, number] {
    const top = this.spriteTop(f);
    return [f.x + f.ox, (top + f.y) / 2];
  }

  private async hitFx(f: Fighter, crit = false) {
    f.flash = 1;
    tween(f, { flash: 0 }, 220);
    const ox = f.ox;
    for (let i = 0; i < 4; i++) {
      f.ox = ox + (i % 2 ? -5 : 5);
      await wait(35);
    }
    f.ox = ox;
    if (crit) this.game.shake(5, 200);
  }

  private screenFlash(c: string, a: number, ms: number) {
    this.flashScreen.c = c;
    this.flashScreen.a = a;
    tween(this.flashScreen, { a: 0 }, ms);
  }

  private shoot(from: Fighter | undefined, to: Fighter, color: string, dur = 0.16, width = 3) {
    const [x1, y1] = this.center(to);
    const [x0, y0] = from ? this.center(from) : [x1 + 200, y1 - 40];
    this.streaks.push({ x0, y0, x1, y1, t: 0, dur, color, width });
  }

  private async fx(kind: string, targets: Fighter[], from?: Fighter) {
    switch (kind) {
      case 'slash':
      case 'star':
      case 'claw':
      case 'bite':
      case 'darkslash': {
        audio.sfx(kind === 'star' ? 'crit' : kind === 'darkslash' ? 'dark' : 'slash');
        for (const t of targets) {
          const [x, y] = this.center(t);
          const color = kind === 'star' ? '#ffe680' : kind === 'darkslash' ? '#c07cff' : kind === 'claw' || kind === 'bite' ? '#ff6a5a' : '#ffffff';
          this.slashes.push({ x, y, t: 0, color, kind: kind === 'star' ? 'star' : kind === 'slash' ? 'slash' : kind === 'darkslash' ? 'cross' : 'claw' });
          if (kind === 'star') this.burst(x, y, ['#ffe680', '#ffffff', '#9cd0ff'], 26, 180);
          if (kind === 'darkslash') this.burst(x, y, ['#7a3ab0', '#ff5ad0', '#2a1040'], 16, 160);
        }
        await wait(kind === 'star' ? 320 : 220);
        break;
      }
      case 'dawn': {
        audio.sfx('crit');
        this.screenFlash('255,250,220', 0.8, 500);
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.slashes.push({ x, y, t: 0, color: '#fff6c0', kind: 'star' });
          this.slashes.push({ x, y, t: 0, color: '#ffffff', kind: 'cross' });
          this.burst(x, y, ['#fff6c0', '#ffffff', '#ffd75e'], 46, 260, 0, 5, 0.8);
        }
        this.game.shake(7, 300);
        await wait(450);
        break;
      }
      case 'whirl':
        audio.sfx('slash');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.slashes.push({ x, y, t: 0, color: '#c8fff0', kind: 'slash' });
          this.burst(x, y, ['#c8fff0', '#ffffff'], 10, 160);
          await wait(90);
        }
        await wait(150);
        break;
      case 'arrow':
        audio.sfx('miss');
        for (const t of targets) this.shoot(from, t, '#f0e0b0', 0.14, 3);
        await wait(170);
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.burst(x, y, ['#ffffff', '#f0e0b0'], 8, 120);
        }
        break;
      case 'arrowRain':
        audio.sfx('miss');
        for (let i = 0; i < 18; i++) {
          const t = pick(targets);
          const [x, y] = this.center(t);
          const sx = x + rand(-30, 30);
          this.streaks.push({ x0: sx + 60, y0: -20 - rand(0, 80), x1: sx, y1: y + rand(-20, 20), t: -i * 0.025, dur: 0.22, color: '#f0e0b0', width: 2 });
        }
        await wait(500);
        break;
      case 'meteor':
        audio.sfx('thunder');
        for (let i = 0; i < 14; i++) {
          const t = pick(targets);
          const [x, y] = this.center(t);
          this.streaks.push({ x0: x + 160 + rand(-40, 40), y0: -30 - rand(0, 60), x1: x + rand(-20, 20), y1: y + rand(-16, 16), t: -i * 0.035, dur: 0.25, color: '#ffe680', width: 4 });
        }
        await wait(380);
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.burst(x, y, ['#ffe680', '#ffffff', '#9cd0ff'], 22, 200);
        }
        this.screenFlash('255,240,200', 0.4, 300);
        this.game.shake(5, 250);
        await wait(250);
        break;
      case 'fire':
      case 'bomb':
        audio.sfx('fire');
        for (const t of targets) {
          const [x, y] = this.center(t);
          for (let i = 0; i < 40; i++)
            this.particles.push({ x: x + rand(-26, 26), y: y + rand(0, 34), vx: rand(-20, 20), vy: rand(-170, -60), life: rand(0.3, 0.7), max: 0.7, color: pick(['#ff9a3a', '#ffd23a', '#ff5a2a', '#fff2a0']), size: rand(3, 7), grav: -40 });
        }
        if (kind === 'bomb') this.game.shake(5, 250);
        await wait(450);
        break;
      case 'ice':
        audio.sfx('ice');
        for (const t of targets) {
          const [x, y] = this.center(t);
          for (let i = 0; i < 30; i++)
            this.particles.push({ x: x + rand(-30, 30), y: y + rand(-40, 30), vx: rand(-30, 30), vy: rand(-40, 40), life: rand(0.4, 0.8), max: 0.8, color: pick(['#c8f0ff', '#ffffff', '#7ac8ff', '#a8e0ff']), size: rand(2, 6), grav: 60 });
          this.rings.push({ x, y, r: 6, a: 1, color: '#c8f0ff' });
        }
        this.screenFlash('200,235,255', 0.35, 350);
        await wait(480);
        break;
      case 'thunder':
      case 'bolt':
        audio.sfx('thunder');
        for (const t of targets) {
          const [x, y] = this.center(t);
          const segs: [number, number][] = [];
          let cx = x + rand(-20, 20);
          for (let yy = 0; yy <= y; yy += 26) {
            segs.push([cx, yy]);
            cx = x + rand(-22, 22);
          }
          segs.push([x, y]);
          this.bolts.push({ x, y, t: 0, color: kind === 'bolt' ? '#ff7ae0' : '#fff27a', segs });
          this.burst(x, y, kind === 'bolt' ? ['#ff7ae0', '#ffffff'] : ['#fff27a', '#ffffff'], 16, 200);
        }
        this.screenFlash(kind === 'bolt' ? '255,120,230' : '255,255,220', 0.55, 300);
        this.game.shake(4, 250);
        await wait(420);
        break;
      case 'heal':
      case 'regen':
      case 'revive':
        audio.sfx('heal');
        for (const t of targets) {
          const [x, y] = this.center(t);
          for (let i = 0; i < 22; i++)
            this.particles.push({ x: x + rand(-24, 24), y: y + rand(-10, 30), vx: 0, vy: rand(-90, -40), life: rand(0.4, 0.8), max: 0.8, color: pick(['#8ff0a0', '#d8ffd8', '#ffffff', '#6fe08a']), size: rand(2, 5), grav: 0 });
        }
        await wait(450);
        break;
      case 'song':
        audio.sfx('levelup');
        for (const t of targets) {
          const [x, y] = this.center(t);
          for (let i = 0; i < 10; i++) this.particles.push({ x: x + rand(-30, 30), y: y + rand(0, 30), vx: rand(-20, 20), vy: rand(-80, -40), life: rand(0.6, 1), max: 1, color: pick(['#8ff0a0', '#ffe680']), size: 4, grav: 0 });
        }
        await wait(550);
        break;
      case 'cure':
        audio.sfx('heal');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.rings.push({ x, y, r: 6, a: 1, color: '#9cf0ff' });
        }
        await wait(350);
        break;
      case 'barrier':
        audio.sfx('shield');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.rings.push({ x, y, r: 8, a: 1, color: '#9cd0ff' });
          this.rings.push({ x, y, r: 2, a: 1, color: '#ffffff' });
        }
        await wait(400);
        break;
      case 'buff':
        audio.sfx('shield');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.rings.push({ x, y: y + 20, r: 4, a: 1, color: '#ffcf5a' });
          for (let i = 0; i < 12; i++) this.particles.push({ x: x + rand(-20, 20), y: y + rand(0, 30), vx: 0, vy: rand(-120, -60), life: 0.6, max: 0.6, color: pick(['#ffcf5a', '#fff2b0']), size: 3, grav: 0 });
        }
        await wait(420);
        break;
      case 'taunt':
        audio.sfx('bump');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.rings.push({ x, y, r: 10, a: 1, color: '#ff8a5a' });
          this.popup(t, '!', '#ff8a5a', 28);
        }
        await wait(380);
        break;
      case 'sleep':
        audio.sfx('miss');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.burst(x, y, ['#9cb8ff', '#d8c8ff', '#ffffff'], 14, 60, -30, 4, 1);
        }
        await wait(450);
        break;
      case 'steal':
        audio.sfx('run');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.burst(x, y, ['#ffe680', '#ffffff'], 10, 100);
        }
        await wait(250);
        break;
      case 'smash':
        audio.sfx('hit');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.burst(x, y, ['#d8c8a8', '#ffffff', '#8a7a6a'], 18, 220, 300);
        }
        this.game.shake(6, 250);
        await wait(250);
        break;
      case 'quake':
        audio.sfx('hit');
        this.game.shake(9, 450);
        for (const t of targets) {
          const x = t.x + t.ox;
          for (let i = 0; i < 18; i++) this.particles.push({ x: x + rand(-40, 40), y: t.y - rand(0, 8), vx: rand(-60, 60), vy: rand(-220, -90), life: rand(0.4, 0.7), max: 0.7, color: pick(['#a8845a', '#7a5a3a', '#d8c8a8']), size: rand(3, 7), grav: 600 });
        }
        await wait(450);
        break;
      case 'shard':
        audio.sfx('ice');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.shoot(from, t, '#8ff6ff', 0.18, 4);
          this.burst(x, y, ['#5fe3d6', '#b9fff6', '#2fa8b8'], 16, 180);
        }
        await wait(420);
        break;
      case 'beam':
        audio.sfx('thunder');
        for (const t of targets) this.shoot(from, t, from?.mon?.id === 'ancient_golem' ? '#ff6a4a' : from?.mon?.id === 'void_eye' ? '#c07cff' : '#9ff6ff', 0.35, 9);
        this.screenFlash('200,255,255', 0.4, 400);
        this.game.shake(5, 300);
        await wait(450);
        break;
      case 'tongue':
        audio.sfx('slash');
        for (const t of targets) this.shoot(from, t, '#ff8aa8', 0.18, 6);
        await wait(240);
        break;
      case 'web':
        audio.sfx('poison');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.rings.push({ x, y, r: 4, a: 1, color: '#ffffff' });
          this.rings.push({ x, y, r: 14, a: 1, color: '#c8fff6' });
        }
        await wait(400);
        break;
      case 'sparkle':
        audio.sfx('item');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.burst(x, y, ['#fff27a', '#ffffff', '#ffb0f0'], 18, 140, 0, 3, 0.7);
        }
        this.screenFlash('255,250,200', 0.3, 300);
        await wait(420);
        break;
      case 'leaf':
        audio.sfx('miss');
        for (let i = 0; i < 50; i++)
          this.particles.push({ x: rand(250, 420), y: rand(120, 340), vx: rand(220, 420), vy: rand(-40, 40), life: rand(0.5, 0.9), max: 0.9, color: pick(['#6cb65a', '#9ad86a', '#3f8a3a', '#b88aff']), size: rand(3, 6), grav: 30 });
        await wait(500);
        break;
      case 'spore':
        audio.sfx('poison');
        for (const t of targets) {
          const [x, y] = this.center(t);
          this.burst(x, y, ['#b06cff', '#e0a0ff', '#7a3ab0'], 24, 70, -20, 5, 0.9);
        }
        await wait(450);
        break;
      case 'shadow':
        audio.sfx('dark');
        for (const t of targets) {
          const [x, y] = this.center(t);
          const [fx, fy] = from ? this.center(from) : [x - 200, y];
          for (let i = 0; i < 26; i++) {
            const k = i / 26;
            this.particles.push({ x: fx + (x - fx) * k * 0.2, y: fy + (y - fy) * k * 0.2, vx: (x - fx) * 1.9, vy: (y - fy) * 1.9 + rand(-30, 30), life: 0.5, max: 0.5, color: pick(['#7a3ab0', '#ff5ad0', '#2a1040']), size: rand(4, 7), grav: 0 });
          }
        }
        await wait(500);
        break;
      case 'wave':
        audio.sfx('dark');
        this.rings.push({ x: 200, y: 240, r: 20, a: 1, color: '#b06cff' });
        this.rings.push({ x: 200, y: 240, r: 4, a: 1, color: '#ff5ad0' });
        this.screenFlash('120,40,180', 0.35, 500);
        await wait(500);
        break;
      case 'eclipse':
        audio.sfx('dark');
        this.screenFlash('10,0,20', 0.92, 1100);
        for (let i = 0; i < 4; i++) this.rings.push({ x: 210, y: 220, r: 6 + i * 16, a: 1, color: i % 2 ? '#ff5ad0' : '#b06cff' });
        this.game.shake(8, 700);
        await wait(800);
        break;
      case 'drain':
        audio.sfx('poison');
        for (const t of targets) {
          const [x, y] = this.center(t);
          const [fx, fy] = from ? this.center(from) : [200, 240];
          for (let i = 0; i < 16; i++) this.particles.push({ x: x + rand(-10, 10), y: y + rand(-10, 10), vx: (fx - x) * 1.6, vy: (fy - y) * 1.6, life: 0.55, max: 0.55, color: pick(['#ff4a6a', '#ff9aa8']), size: 4, grav: 0 });
        }
        await wait(450);
        break;
      default:
        await wait(200);
    }
  }

  // ───────── 계산 ─────────
  private atkOf(f: Fighter) {
    return f.atk * (has(f, 'atkUp') ? 1.3 : 1) * (has(f, 'atkDown') ? 0.75 : 1);
  }
  private defOf(f: Fighter) {
    return f.def * (has(f, 'defUp') ? 1.8 : 1) * (has(f, 'defDown') ? 0.6 : 1);
  }

  private calcDamage(att: Fighter, tgt: Fighter, kind: 'phys' | 'magic', power: number, element?: Element | null, pierce = 0, critBonus = 0) {
    let base: number;
    if (kind === 'phys') {
      const a = this.atkOf(att) * power;
      base = Math.max(a - this.defOf(tgt) * 0.5 * (1 - pierce), a * 0.12);
    } else {
      const m = att.mag * power * 1.1;
      base = Math.max(m - this.defOf(tgt) * 0.25, m * 0.15);
    }
    let dmg = base * rand(0.88, 1.12);
    let crit = false;
    if (kind === 'phys') {
      const chance = att.side === 'party' ? 0.07 + (att.fx?.crit ?? 0) + critBonus : 0.03;
      if (Math.random() < chance) {
        crit = true;
        dmg *= att.side === 'party' ? 1.5 : 1.3;
      }
    }
    const weak = !!(element && tgt.mon?.weak?.includes(element));
    const resist = !!(element && tgt.mon?.resist?.includes(element));
    if (weak) dmg *= 1.5;
    if (resist) dmg *= 0.5;
    if (tgt.guard) dmg *= 0.5;
    if (has(tgt, 'barrier')) dmg *= 0.6;
    return { dmg: Math.max(1, Math.round(dmg)), crit, weak, resist };
  }

  private missed(att: Fighter, tgt: Fighter) {
    if (has(tgt, 'sleep')) return false;
    let p = 0.04 + Math.max(0, tgt.spd - att.spd) * 0.005;
    p = Math.min(0.15, p);
    if (has(tgt, 'evade')) p += 0.5;
    return Math.random() < p;
  }

  private async damage(tgt: Fighter, r: { dmg: number; crit: boolean; weak: boolean; resist?: boolean }) {
    tgt.hp = Math.max(0, tgt.hp - r.dmg);
    if (tgt.m) tgt.m.hp = tgt.hp;
    audio.sfx(tgt.side === 'party' ? 'hurt' : r.crit ? 'crit' : 'hit');
    this.popup(tgt, String(r.dmg), tgt.side === 'party' ? '#ff9a8a' : r.crit ? '#ffe066' : '#ffffff');
    if (r.weak) this.popup(tgt, L('약점!', 'Weak!'), '#ffcf5a', 16);
    if (r.resist) this.popup(tgt, L('저항', 'Resist'), '#a0b0b8', 16);
    if (has(tgt, 'sleep') && tgt.hp > 0) {
      delete tgt.st.sleep;
      this.popup(tgt, L('깨어남', 'Awake'), '#9cb8ff', 14);
    }
    await this.hitFx(tgt, r.crit);
    if (tgt.side === 'party' && r.dmg > tgt.maxHp * 0.3) this.game.shake(4, 180);
  }

  private heal(tgt: Fighter, amount: number) {
    const before = tgt.hp;
    tgt.hp = Math.min(tgt.maxHp, tgt.hp + Math.round(amount));
    if (tgt.m) tgt.m.hp = tgt.hp;
    this.popup(tgt, '+' + (tgt.hp - before), '#8ff0a0');
    return tgt.hp - before;
  }

  private setMp(f: Fighter, v: number) {
    f.mp = clamp(Math.round(v), 0, f.maxMp);
    if (f.m) f.m.mp = f.mp;
  }

  /** 상태 걸기. 성공하면 true */
  private applyStatus(t: Fighter, id: StatusId, turns: number, chance = 1): boolean {
    if (!alive(t)) return false;
    if (t.fx?.poisonImmune && id === 'poison') return false;
    if (t.fx?.sleepImmune && id === 'sleep') return false;
    let c = chance;
    if (t.mon?.boss && id === 'sleep') c *= 0.2;
    if (Math.random() >= c) return false;
    const fresh = !has(t, id);
    t.st[id] = Math.max(t.st[id] ?? 0, turns);
    const info = STATUS_INFO[id];
    if (fresh || !info.bad) this.popup(t, info.name, info.color, 15);
    if (id === 'poison') audio.sfx('poison');
    return true;
  }

  private async checkDeath(f: Fighter) {
    if (f.hp > 0 || f.fled) return;
    if (f.side === 'enemy') {
      if (f.alpha < 0.05) return;
      audio.sfx('die');
      f.flash = 1;
      f.charging = null;
      G.d.kills[f.mon!.id] = (G.d.kills[f.mon!.id] ?? 0) + 1;
      await this.msg(L(`${josa(f.name, '을/를')} 쓰러뜨렸다!`, `Defeated ${f.name}!`), 420);
      tween(f, { alpha: 0, scaleY: 0.2 }, 400, Ease.quadIn);
      const [x, y] = this.center(f);
      this.burst(x, y, ['#ffffff', '#d8d0ff', '#a090c0'], 22, 140);
      await wait(250);
    } else {
      if (f.alpha === 0.999) return;
      f.st = {};
      await this.msg(L(`${josa(f.name, '이/가')} 쓰러졌다!`, `${f.name} fell!`), 650);
    }
  }

  // ───────── 전투 흐름 ─────────
  private async run() {
    this.enemies.forEach((e, i) => {
      tween(e, { ox: 0, alpha: 1 }, 450 + i * 80, Ease.quadOut);
    });
    this.party.forEach((p, i) => tween(p, { ox: 0 }, 450 + i * 80, Ease.quadOut));
    await wait(500);
    const names = [...new Set(this.enemies.map((e) => e.mon!.name))];
    const first = names.length === 1 && this.enemies.length > 1 ? L(`${names[0]} 무리가`, `${names[0]} ×${this.enemies.length}`) : names.length === 1 ? L(josa(names[0], '이/가'), names[0]) : L(`${names.join(', ')} 일행이`, `${names.join(', ')}`);
    await this.msg(this.o.boss ? L(`${josa(this.enemies[0].name, '이/가')} 앞을 가로막았다!`, `${this.enemies[0].name} blocks the way!`) : L(`${first} 나타났다!`, `${first} appeared!`), 1000);

    let round = 0;
    for (;;) {
      round++;
      const acts = await this.collectCommands();
      if (acts === 'flee') {
        const ok = await this.tryFlee();
        if (ok) return this.finish('flee');
        await this.enemyOnlyRound();
      } else {
        await this.executeRound(acts);
        if (this.fleeByItem) return this.finish('flee');
      }
      if (this.enemies.every((e) => !alive(e))) {
        if (this.enemies.some((e) => e.hp <= 0)) return this.victory();
        return this.finish('flee');
      }
      if (this.party.every((p) => !alive(p))) return this.defeat();
      await this.endOfRound();
      if (this.enemies.every((e) => !alive(e))) return this.victory();
      if (this.party.every((p) => !alive(p))) return this.defeat();
      if (round > 999) break;
    }
  }

  private async collectCommands(): Promise<Act[] | 'flee'> {
    const acts: Act[] = [];
    const members = this.party.filter(alive);
    const sleepers = members.filter((f) => has(f, 'sleep'));
    const awake = members.filter((f) => !has(f, 'sleep'));
    for (const f of members) f.guard = false;
    const chosen: (Act | null)[] = [];
    let i = 0;
    while (i < awake.length) {
      const f = awake[i];
      this.activeMember = f;
      tween(f, { ox: -14 }, 120);
      const r = await this.chooseFor(f, i > 0);
      tween(f, { ox: 0 }, 120);
      if (r === 'back') {
        i--;
        const prev = chosen.pop();
        if (prev && prev.kind === 'guard') prev.actor.guard = false;
        continue;
      }
      if (r === 'flee') {
        this.activeMember = null;
        return 'flee';
      }
      if (r === 'auto') {
        for (let k = i; k < awake.length; k++) {
          const a = this.autoAct(awake[k]);
          if (a) chosen.push(a);
        }
        break;
      }
      if (r.kind === 'guard') f.guard = true;
      chosen.push(r);
      i++;
    }
    this.activeMember = null;
    this.message = '';
    for (const c of chosen) if (c) acts.push(c);
    for (const s of sleepers) acts.push({ kind: 'sleep', actor: s });
    return acts;
  }

  /** 자동: HP가 위험한 동료가 있으면 치유, 적의 약점 속성 기술이 있으면 그 기술, 아니면 일반 공격 */
  private autoAct(f: Fighter): Act | null {
    const t = this.weakestEnemy();
    if (!t) return null;
    if (f.m) {
      const usable = skillsOf(f.m).map((id) => SKILLS[id]).filter((s) => s && s.mp <= f.mp);
      const heal = usable.find((s) => s.kind === 'heal' && s.target === 'ally');
      const low = this.party.filter((p) => alive(p) && p.hp < p.maxHp * 0.4).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (heal && low) return { kind: 'skill', actor: f, skill: heal, target: low };
      const weak = usable.find((s) => s.target === 'enemy' && s.element && t.mon?.weak?.includes(s.element));
      if (weak) return { kind: 'skill', actor: f, skill: weak, target: t };
    }
    return { kind: 'attack', actor: f, target: t };
  }

  private weakestEnemy() {
    const list = this.enemies.filter(alive);
    return list.sort((a, b) => a.hp - b.hp)[0] ?? null;
  }

  private async chooseFor(f: Fighter, canBack: boolean): Promise<Act | 'back' | 'flee' | 'auto'> {
    const cmdItems: MenuItem[] = [
      { label: L('공격', 'Attack') },
      { label: L('기술', 'Skills'), disabled: skillsOf(f.m!).length === 0 },
      { label: L('방어', 'Guard') },
      { label: L('아이템', 'Items') },
      { label: L('도망', 'Flee'), disabled: !this.o.canFlee },
      { label: L('자동', 'Auto') },
    ];
    let start = 0;
    for (;;) {
      this.message = L(`${f.name}, 무엇을 할까?`, `What will ${f.name} do?`) + (canBack ? L('  (취소: 이전 동료)', '  (Cancel: previous ally)') : '');
      this.cmdMenu = new Menu(cmdItems, { x: 12, y: 352, w: 152, itemH: 32, cols: 2, rows: 3, padY: 7, padX: 10, size: 15, start, cancelable: true });
      const c = await this.cmdMenu.choose();
      start = Math.max(0, c);
      if (c === -1) {
        if (canBack) {
          this.cmdMenu = null;
          return 'back';
        }
        continue;
      }
      if (c === 0) {
        const t = await this.pickTarget('enemy', f);
        if (t) {
          this.cmdMenu = null;
          return { kind: 'attack', actor: f, target: t };
        }
      } else if (c === 1) {
        const r = await this.pickSkill(f);
        if (r) {
          this.cmdMenu = null;
          return r;
        }
      } else if (c === 2) {
        this.cmdMenu = null;
        return { kind: 'guard', actor: f };
      } else if (c === 3) {
        const r = await this.pickItem(f);
        if (r) {
          this.cmdMenu = null;
          return r;
        }
      } else if (c === 4) {
        this.cmdMenu = null;
        return 'flee';
      } else if (c === 5) {
        this.cmdMenu = null;
        return 'auto';
      }
    }
  }

  private async pickSkill(f: Fighter): Promise<Act | null> {
    const ids = skillsOf(f.m!);
    const items = (): MenuItem[] => ids.map((id) => ({ label: SKILLS[id].name, right: `${SKILLS[id].mp} MP`, disabled: SKILLS[id].mp > f.mp }));
    let start = 0;
    for (;;) {
      this.subMenu = new Menu(items(), {
        x: 172, y: 96, w: 300, rows: Math.min(8, ids.length), itemH: 25, padY: 8, size: 15, start, title: L(`${f.name}의 기술 (MP ${f.mp}/${f.maxMp})`, `${f.name}'s skills (MP ${f.mp}/${f.maxMp})`),
        onChange: (i) => (this.message = SKILLS[ids[i]].desc),
      });
      const c = await this.subMenu.choose();
      this.subMenu = null;
      if (c < 0) return null;
      start = c;
      const sk = SKILLS[ids[c]];
      const tgtKind = sk.target;
      if (tgtKind === 'enemy') {
        const t = await this.pickTarget('enemy', f);
        if (t) return { kind: 'skill', actor: f, skill: sk, target: t };
      } else if (tgtKind === 'ally') {
        const t = await this.pickTarget('ally', f);
        if (t) return { kind: 'skill', actor: f, skill: sk, target: t };
      } else if (tgtKind === 'deadAlly') {
        if (!this.party.some((p) => !alive(p))) {
          audio.sfx('buzz');
          this.message = L('쓰러진 동료가 없다.', 'No one has fallen.');
          await wait(600);
          continue;
        }
        const t = await this.pickTarget('dead', f);
        if (t) return { kind: 'skill', actor: f, skill: sk, target: t };
      } else if (tgtKind === 'self') {
        return { kind: 'skill', actor: f, skill: sk, target: f };
      } else {
        return { kind: 'skill', actor: f, skill: sk, target: null };
      }
    }
  }

  private async pickItem(f: Fighter): Promise<Act | null> {
    let start = 0;
    for (;;) {
      const ids = inventoryList((id) => !!ITEMS[id].battle);
      if (!ids.length) {
        audio.sfx('buzz');
        this.message = L('전투에서 쓸 수 있는 아이템이 없다.', 'You have no items usable in battle.');
        await wait(700);
        return null;
      }
      this.subMenu = new Menu(
        ids.map((id) => ({ label: ITEMS[id].name, right: `×${itemCount(id)}`, icon: ART.icons[ITEMS[id].icon], disabled: ITEMS[id].effect?.type === 'escape' && !this.o.canFlee })),
        { x: 172, y: 96, w: 300, rows: Math.min(7, ids.length), itemH: 27, padY: 8, size: 15, start, title: L('아이템', 'Items'), onChange: (i) => (this.message = ITEMS[ids[i]].desc) },
      );
      const c = await this.subMenu.choose();
      this.subMenu = null;
      if (c < 0) return null;
      start = c;
      const it = ITEMS[ids[c]];
      const eff = it.effect!;
      if (eff.type === 'escape' || eff.type === 'bomb') return { kind: 'item', actor: f, item: it.id, target: f };
      const kind = eff.type === 'revive' ? 'dead' : 'ally';
      if (kind === 'dead' && !this.party.some((p) => !alive(p))) {
        audio.sfx('buzz');
        this.message = L('쓰러진 동료가 없다.', 'No one has fallen.');
        await wait(600);
        continue;
      }
      const t = await this.pickTarget(kind, f);
      if (t) return { kind: 'item', actor: f, item: it.id, target: t };
    }
  }

  /** 대상 선택: 좌우/상하로 고르고 결정 */
  private pickTarget(kind: 'enemy' | 'ally' | 'dead', f: Fighter): Promise<Fighter | null> {
    const list = kind === 'enemy' ? this.enemies.filter(alive) : kind === 'ally' ? this.party.filter(alive) : this.party.filter((p) => !alive(p));
    if (!list.length) return Promise.resolve(null);
    let i = kind === 'ally' ? Math.max(0, list.indexOf(f)) : 0;
    return new Promise((res) => {
      const show = () => {
        this.targetMarks = [list[i]];
        const t = list[i];
        const tags = Object.keys(t.st)
          .filter((k) => has(t, k as StatusId))
          .map((k) => STATUS_INFO[k as StatusId].name)
          .join(' ');
        this.message = kind === 'enemy' ? `▶ ${t.name}${tags ? `  [${tags}]` : ''}` : `▶ ${t.name}  HP ${t.hp}/${t.maxHp}  MP ${t.mp}/${t.maxMp}${tags ? `  [${tags}]` : ''}`;
      };
      show();
      const h: InputHandler = {
        onPress: (a) => {
          if (a === 'left' || a === 'up') {
            i = (i - 1 + list.length) % list.length;
            audio.sfx('cursor');
            show();
          } else if (a === 'right' || a === 'down') {
            i = (i + 1) % list.length;
            audio.sfx('cursor');
            show();
          } else if (a === 'confirm') {
            audio.sfx('confirm');
            end(list[i]);
          } else if (a === 'cancel') {
            audio.sfx('cancel');
            end(null);
          }
        },
        onTap: (x, y) => {
          for (let k = 0; k < list.length; k++) {
            const t = list[k];
            const top = this.spriteTop(t);
            const half = t.side === 'party' ? 30 : (t.sheet.fw * (t.mon?.scale ?? 3)) / 2;
            if (x > t.x - half && x < t.x + half && y > top - 10 && y < t.y + 10) {
              audio.sfx('confirm');
              end(t);
              return true;
            }
          }
          return false;
        },
      };
      const end = (r: Fighter | null) => {
        input.remove(h);
        this.targetMarks = [];
        res(r);
      };
      input.push(h);
    });
  }

  private async tryFlee() {
    const ps = this.party.filter(alive).reduce((s, p) => s + p.spd, 0) / Math.max(1, this.party.filter(alive).length);
    const es = this.enemies.filter(alive).reduce((s, e) => s + e.spd, 0) / Math.max(1, this.enemies.filter(alive).length);
    const chance = this.o.fleeChance ?? Math.max(0.3, Math.min(0.92, 0.55 + (ps - es) * 0.03));
    await this.msg(L(`${this.party[0].name} 일행은 도망쳤다!`, `${this.party[0].name} and party try to flee!`), 500);
    if (Math.random() < chance) {
      audio.sfx('run');
      this.party.forEach((p) => tween(p, { ox: 200 }, 400, Ease.quadIn));
      await wait(450);
      return true;
    }
    await this.msg(L('하지만 앞을 가로막혔다!', 'But the way is blocked!'), 700);
    return false;
  }

  /** 적의 공격 대상: 도발 중인 동료가 있으면 그쪽으로 몰린다 */
  private enemyTarget(): Fighter | null {
    const targets = this.party.filter(alive);
    if (!targets.length) return null;
    const taunters = targets.filter((p) => has(p, 'taunt'));
    if (taunters.length && Math.random() < 0.75) return pick(taunters);
    return pick(targets);
  }

  private enemyActions(): Act[] {
    const acts: Act[] = [];
    for (const e of this.enemies.filter(alive)) {
      const times = e.phase2 ? e.mon!.phase?.acts ?? 1 : 1;
      for (let k = 0; k < times; k++) {
        if (k === 0 && e.charging) {
          const a = e.charging;
          acts.push({ kind: 'enemy', actor: e, action: a, target: a.target === 'one' ? this.enemyTarget() : null, release: true });
          continue;
        }
        const opts = e.mon!.actions.filter((a) => {
          if (a.cond === 'lowHp') return e.hp < e.maxHp * 0.45 && (e.regenCd ?? 0) <= 0;
          if (a.cond === 'phase2') return !!e.phase2;
          if (a.charge && k > 0) return false;
          return true;
        });
        const a = weightedPick(opts, (x) => x.w);
        if (a.cond === 'lowHp') e.regenCd = 3;
        let target: Fighter | null = null;
        if (a.target === 'one') target = this.enemyTarget();
        else if (a.target === 'self') target = e;
        else if (a.target === 'ally') target = this.enemies.filter(alive).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0] ?? e;
        acts.push({ kind: 'enemy', actor: e, action: a, target });
      }
    }
    return acts;
  }

  private async enemyOnlyRound() {
    for (const a of this.enemyActions()) {
      if (!alive(a.actor)) continue;
      await this.execute(a);
      if (this.party.every((p) => !alive(p))) return;
    }
  }

  private async executeRound(partyActs: Act[]) {
    const all = [...partyActs, ...this.enemyActions()];
    const prio = (a: Act) => (a.kind === 'guard' ? 1000 : 0) + a.actor.spd * rand(0.75, 1.25);
    const order = all.map((a) => ({ a, p: prio(a) })).sort((x, y) => y.p - x.p).map((x) => x.a);
    for (const a of order) {
      if (!alive(a.actor)) continue;
      await this.execute(a);
      if (this.fleeByItem) return;
      if (this.enemies.every((e) => !alive(e)) || this.party.every((p) => !alive(p))) return;
    }
  }

  private retarget(t: Fighter | null, side: 'party' | 'enemy'): Fighter | null {
    if (t && alive(t)) return t;
    const list = (side === 'party' ? this.party : this.enemies).filter(alive);
    return list.length ? pick(list) : null;
  }

  private async execute(a: Act) {
    const actor = a.actor;
    if (has(actor, 'sleep') && a.kind !== 'guard') {
      this.message = L(`${josa(actor.name, '은/는')} 쿨쿨 잠들어 있다...`, `${actor.name} is fast asleep...`);
      this.popup(actor, 'Zz', '#9cb8ff', 18);
      await this.waitSkip(500);
      return;
    }
    if (a.kind === 'sleep') return;
    if (a.kind === 'guard') {
      await this.msg(L(`${josa(actor.name, '은/는')} 몸을 단단히 지키고 있다.`, `${actor.name} is guarding.`), 500);
      return;
    }
    if (a.kind === 'attack') return this.doAttack(actor, a.target);
    if (a.kind === 'skill') return this.doSkill(actor, a.skill, a.target);
    if (a.kind === 'item') return this.doItem(actor, a.item, a.target);
    return this.doEnemy(a.actor, a.action, a.target, !!a.release);
  }

  private async doAttack(actor: Fighter, target: Fighter) {
    const t = this.retarget(target, 'enemy');
    if (!t) return;
    const el = actor.fx?.element ?? null;
    this.message = L(`${actor.name}의 공격!`, `${actor.name} attacks!`);
    await this.lunge(actor);
    const bow = actor.m?.id === 'rina';
    await this.fx(bow ? 'arrow' : el === 'fire' ? 'fire' : el === 'holy' ? 'star' : 'slash', [t], actor);
    if (this.missed(actor, t)) {
      audio.sfx('miss');
      this.popup(t, 'MISS', '#c0c8d0');
      await this.msg(L(`${josa(t.name, '은/는')} 재빨리 피했다!`, `${t.name} dodged!`), 500);
    } else {
      const r = this.calcDamage(actor, t, 'phys', 1, el);
      await this.damage(t, r);
      await this.msg(r.crit ? L(`회심의 일격! ${t.name}에게 ${r.dmg}의 피해!`, `Critical hit! ${r.dmg} damage to ${t.name}!`) : L(`${t.name}에게 ${r.dmg}의 피해!${r.weak ? ' 약점을 찔렀다!' : ''}`, `${r.dmg} damage to ${t.name}!${r.weak ? ' A weak spot!' : ''}`), 450);
      await this.checkDeath(t);
    }
    await this.lungeBack(actor);
  }

  private async doSkill(actor: Fighter, sk: SkillDef, target: Fighter | null) {
    if (actor.mp < sk.mp) {
      await this.msg(L(`${josa(actor.name, '은/는')} ${josa(sk.name, '을/를')} 쓰려 했지만 MP가 모자랐다!`, `${actor.name} tried to use ${sk.name}, but didn't have enough MP!`), 700);
      return;
    }
    this.setMp(actor, actor.mp - sk.mp);
    this.message = L(`${josa(actor.name, '은/는')} ${josa(sk.name, '을/를')} 사용했다!`, `${actor.name} used ${sk.name}!`);
    await this.lunge(actor, sk.kind === 'phys' || sk.kind === 'steal' ? 36 : 12);

    if (sk.kind === 'phys' || sk.kind === 'magic') {
      const single = sk.target !== 'allEnemies';
      let targets = single ? [this.retarget(target, 'enemy')].filter((x): x is Fighter => !!x) : this.enemies.filter(alive);
      if (!targets.length) return this.lungeBack(actor);
      await this.fx(sk.fx, targets, actor);
      const hits = sk.hits ?? 1;
      let total = 0;
      for (let h = 0; h < hits; h++) {
        if (h > 0) {
          if (single) targets = [this.retarget(targets[0], 'enemy')].filter((x): x is Fighter => !!x);
          else targets = targets.filter(alive);
          if (!targets.length) break;
          if (sk.fx === 'arrow') await this.fx('arrow', targets, actor);
          else await wait(140);
        }
        for (const t of targets) {
          if (!alive(t)) continue;
          if (sk.kind === 'phys' && !sk.crit && this.missed(actor, t)) {
            audio.sfx('miss');
            this.popup(t, 'MISS', '#c0c8d0');
            continue;
          }
          const r = this.calcDamage(actor, t, sk.kind, sk.power, sk.element, sk.pierce ?? 0, sk.crit ?? 0);
          await this.damage(t, r);
          total += r.dmg;
          this.message = L(`${r.crit ? '회심! ' : ''}${t.name}에게 ${r.dmg}의 피해!${r.weak ? ' 약점을 찔렀다!' : ''}${r.resist ? ' 그다지 효과가 없다...' : ''}`, `${r.crit ? 'Critical! ' : ''}${r.dmg} damage to ${t.name}!${r.weak ? ' A weak spot!' : ''}${r.resist ? ' It barely worked...' : ''}`);
          if (sk.status && t.hp > 0 && this.applyStatus(t, sk.status.id, sk.status.turns, sk.status.chance)) {
            this.message += L(` ${josa(t.name, '은/는')} ${STATUS_INFO[sk.status.id].name} 상태가 되었다!`, ` ${t.name} is afflicted with ${STATUS_INFO[sk.status.id].name}!`);
          }
        }
        if (single && hits > 1 && total) this.message = L(`${targets[0]?.name ?? ''}에게 총 ${total}의 피해!`, `${total} total damage to ${targets[0]?.name ?? ''}!`);
      }
      await this.waitSkip(450);
      for (const t of this.enemies) await this.checkDeath(t);
    } else if (sk.kind === 'heal') {
      const targets = sk.target === 'allAllies' ? this.party.filter(alive) : [target && alive(target) ? target : actor];
      await this.fx(sk.fx, targets);
      for (const t of targets) {
        const amt = sk.pct ? t.maxHp * sk.pct + 10 : actor.mag * sk.power + (sk.target === 'allAllies' ? 10 : 12);
        const got = this.heal(t, amt * rand(0.95, 1.05));
        this.message = L(`${t.name}의 HP가 ${got} 회복되었다!`, `${t.name} recovered ${got} HP!`);
        for (const b of sk.buffs ?? []) this.applyStatus(t, b.id, b.turns);
      }
      await this.waitSkip(650);
    } else if (sk.kind === 'buff') {
      const targets = sk.target === 'allAllies' ? this.party.filter(alive) : [target && alive(target) ? target : actor];
      await this.fx(sk.fx, targets, actor);
      for (const t of targets) for (const b of sk.buffs ?? []) this.applyStatus(t, b.id, b.turns);
      const desc: Record<string, string> = {
        atkUp: L('일행의 공격력이 올랐다!', 'The party\'s attack rose!'),
        barrier: L('빛의 장막이 일행을 감쌌다! (받는 피해 감소)', 'A veil of light surrounds the party! (Less damage taken)'),
        taunt: L(`${josa(actor.name, '이/가')} 적의 시선을 끌어모은다!`, `${actor.name} draws the enemy's attention!`),
        defUp: L(`${josa(actor.name, '이/가')} 방패처럼 버티고 섰다! (방어↑·도발)`, `${actor.name} stands firm like a shield! (DEF↑ · Taunt)`),
        evade: L(`${josa(actor.name, '은/는')} 그림자처럼 몸을 감췄다! (회피↑)`, `${actor.name} melts into the shadows! (Evasion↑)`),
        regen: L('흥겨운 노래에 기운이 솟는다! (매 턴 회복)', 'A cheerful song lifts everyone\'s spirits! (Heal every turn)'),
      };
      await this.msg(desc[sk.buffs?.[0]?.id ?? ''] ?? L('힘이 솟는다!', 'Power surges!'), 750);
    } else if (sk.kind === 'debuff') {
      const targets = sk.target === 'allEnemies' ? this.enemies.filter(alive) : [this.retarget(target, 'enemy')].filter((x): x is Fighter => !!x);
      await this.fx(sk.fx, targets, actor);
      const hit: string[] = [];
      for (const t of targets) if (sk.status && this.applyStatus(t, sk.status.id, sk.status.turns, sk.status.chance)) hit.push(t.name);
      await this.msg(hit.length ? L(`${hit.join(', ')}${josa(hit[hit.length - 1], '이/가').slice(hit[hit.length - 1].length)} ${STATUS_INFO[sk.status!.id].name} 상태가 되었다!`, `${hit.join(', ')} ${hit.length > 1 ? 'were' : 'was'} afflicted with ${STATUS_INFO[sk.status!.id].name}!`) : L('하지만 아무에게도 통하지 않았다...', 'But it didn\'t work on anyone...'), 800);
    } else if (sk.kind === 'cure') {
      const t = target && alive(target) ? target : actor;
      await this.fx('cure', [t]);
      const had = has(t, 'poison') || has(t, 'sleep');
      delete t.st.poison;
      delete t.st.sleep;
      await this.msg(had ? L(`${t.name}의 몸이 개운해졌다!`, `${t.name} feels refreshed!`) : L('하지만 아무 일도 일어나지 않았다.', 'But nothing happened.'), 650);
    } else if (sk.kind === 'revive') {
      const t = target;
      if (t && !alive(t)) {
        await this.fx('revive', [t]);
        t.hp = Math.round(t.maxHp * sk.power);
        if (t.m) t.m.hp = t.hp;
        await this.msg(L(`${josa(t.name, '이/가')} 다시 일어섰다!`, `${t.name} got back up!`), 750);
      } else await this.msg(L('하지만 아무 일도 일어나지 않았다.', 'But nothing happened.'), 600);
    } else if (sk.kind === 'steal') {
      const t = this.retarget(target, 'enemy');
      if (t) {
        await this.fx('steal', [t], actor);
        const item = t.mon?.steal;
        if (!item || t.stolen) {
          await this.msg(L(`${t.name}에게서는 훔칠 물건이 없다.`, `${t.name} has nothing to steal.`), 700);
        } else {
          let chance = clamp(0.5 + (actor.spd - t.spd) * 0.02, 0.25, 0.9);
          if (t.mon?.boss) chance *= 0.6;
          if (Math.random() < chance) {
            t.stolen = true;
            addItem(item);
            audio.sfx('item');
            this.popup(t, L('훔쳤다!', 'Stolen!'), '#ffe680', 16);
            await this.msg(L(`${t.name}에게서 ${josa(ITEMS[item].name, '을/를')} 훔쳤다!`, `Stole ${ITEMS[item].name} from ${t.name}!`), 900);
          } else {
            audio.sfx('miss');
            await this.msg(L('훔치기에 실패했다!', 'The steal failed!'), 600);
          }
        }
      }
    }
    await this.lungeBack(actor);
  }

  private async doItem(actor: Fighter, id: string, target: Fighter) {
    const it = ITEMS[id];
    if (itemCount(it.id) <= 0) {
      await this.msg(L(`${it.name}이(가) 더 이상 없다!`, `No ${it.name} left!`), 600);
      return;
    }
    removeItem(it.id);
    this.message = L(`${josa(actor.name, '은/는')} ${josa(it.name, '을/를')} 사용했다!`, `${actor.name} used ${it.name}!`);
    await this.waitSkip(400);
    const t = target;
    const eff = it.effect!;
    if (eff.type === 'escape') {
      audio.sfx('run');
      this.screenFlash('200,200,210', 0.8, 600);
      await this.msg(L('연기가 자욱하게 퍼졌다! 그 틈에 도망쳤다!', 'Thick smoke fills the air! The party slips away!'), 800);
      this.fleeByItem = true;
      return;
    }
    if (eff.type === 'bomb') {
      const targets = this.enemies.filter(alive);
      await this.fx('bomb', targets);
      for (const e of targets) {
        let d = eff.amount * rand(0.9, 1.1);
        if (e.mon?.weak?.includes(eff.element)) d *= 1.5;
        if (e.mon?.resist?.includes(eff.element)) d *= 0.5;
        await this.damage(e, { dmg: Math.round(d), crit: false, weak: !!e.mon?.weak?.includes(eff.element), resist: !!e.mon?.resist?.includes(eff.element) });
      }
      await this.waitSkip(400);
      for (const e of targets) await this.checkDeath(e);
      return;
    }
    if (eff.type === 'revive') {
      if (!alive(t)) {
        await this.fx('revive', [t]);
        t.hp = Math.round(t.maxHp * eff.ratio);
        if (t.m) t.m.hp = t.hp;
        await this.msg(L(`${josa(t.name, '이/가')} 다시 일어섰다!`, `${t.name} got back up!`), 700);
      } else await this.msg(L('하지만 아무 일도 일어나지 않았다.', 'But nothing happened.'), 600);
      return;
    }
    if (!alive(t)) {
      await this.msg(L('하지만 아무 일도 일어나지 않았다.', 'But nothing happened.'), 600);
      return;
    }
    if (eff.type === 'heal') {
      await this.fx('heal', [t]);
      const got = this.heal(t, eff.amount);
      await this.msg(L(`${t.name}의 HP가 ${got} 회복되었다!`, `${t.name} recovered ${got} HP!`), 650);
    } else if (eff.type === 'mp') {
      await this.fx('heal', [t]);
      const before = t.mp;
      this.setMp(t, t.mp + eff.amount);
      this.popup(t, `+${t.mp - before} MP`, '#9cd0ff');
      await this.msg(L(`${t.name}의 MP가 ${t.mp - before} 회복되었다!`, `${t.name} recovered ${t.mp - before} MP!`), 650);
    } else if (eff.type === 'cure') {
      await this.fx('cure', [t]);
      delete t.st.poison;
      delete t.st.sleep;
      await this.msg(L(`${t.name}의 몸이 개운해졌다!`, `${t.name} feels refreshed!`), 600);
    } else if (eff.type === 'full') {
      await this.fx('heal', [t]);
      this.heal(t, t.maxHp);
      this.setMp(t, t.maxMp);
      await this.msg(L(`${t.name}의 HP와 MP가 모두 회복되었다!`, `${t.name}'s HP and MP were fully restored!`), 750);
    }
  }

  private async doEnemy(e: Fighter, act: EnemyAction, target: Fighter | null, release: boolean) {
    // 2단계 돌입
    if (e.mon?.phase && !e.phase2 && e.hp < e.maxHp * e.mon.phase.at) {
      e.phase2 = true;
      audio.sfx('dark');
      this.screenFlash('140,40,200', 0.6, 700);
      this.game.shake(6, 500);
      await this.msg(e.mon.phase.msg, 1500);
    }
    // 힘 모으기 (예고)
    if (act.charge && !release) {
      e.charging = act;
      audio.sfx('warp');
      this.screenFlash('255,255,255', 0.25, 300);
      const [x, y] = this.center(e);
      this.rings.push({ x, y, r: 60, a: 1, color: '#ffffff' });
      this.popup(e, '!!', '#ff8a5a', 26);
      await this.msg(act.charge + L('  (방어나 보호막으로 대비하자!)', '  (Guard or use a barrier to brace yourself!)'), 1300);
      return;
    }
    if (release) e.charging = null;
    if (act.kind === 'flee') {
      audio.sfx('run');
      await this.msg(L(`${josa(e.name, '은/는')} 쏜살같이 도망쳤다!`, `${e.name} ran away in a flash!`), 800);
      e.fled = true;
      tween(e, { ox: -260, alpha: 0 }, 400, Ease.quadIn);
      await wait(400);
      return;
    }
    const label = act.name ? L(`${josa(e.name, '은/는')} ${josa(act.name, '을/를')} 썼다!`, `${e.name} used ${act.name}!`) : L(`${e.name}의 공격!`, `${e.name} attacks!`);
    this.message = label;
    await this.lungeEnemy(e);
    if (act.kind === 'heal') {
      const t = target && alive(target) ? target : e;
      await this.fx(act.fx ?? 'regen', [t]);
      const got = this.heal(t, act.power);
      await this.msg(L(`${t.name}의 HP가 ${got} 회복되었다!`, `${t.name} recovered ${got} HP!`), 650);
      return;
    }
    if (act.kind === 'buff') {
      await this.fx('buff', [e]);
      for (const b of act.buffs ?? []) this.applyStatus(e, b.id, b.turns);
      await this.waitSkip(500);
      return;
    }
    const targets = act.target === 'all' ? this.party.filter(alive) : [this.retarget(target, 'party')].filter((x): x is Fighter => !!x);
    if (!targets.length) return;
    await this.fx(act.fx ?? 'claw', targets, e);
    for (const t of targets) {
      if (act.kind !== 'magic' && this.missed(e, t)) {
        audio.sfx('miss');
        this.popup(t, 'MISS', '#c0c8d0');
        this.message = L(`${josa(t.name, '은/는')} 재빨리 피했다!`, `${t.name} dodged!`);
        continue;
      }
      const r = this.calcDamage(e, t, act.kind === 'magic' ? 'magic' : 'phys', act.power, act.element);
      await this.damage(t, r);
      this.message = L(`${t.name}에게 ${r.dmg}의 피해!`, `${r.dmg} damage to ${t.name}!`);
      if (act.kind === 'drain') {
        const got = this.heal(e, Math.round(r.dmg * 0.6));
        if (got > 0) this.message += L(` ${e.name}의 HP가 ${got} 회복!`, ` ${e.name} recovered ${got} HP!`);
      }
      if (act.status && t.hp > 0 && this.applyStatus(t, act.status.id, act.status.turns, act.status.chance)) {
        this.message += L(` ${josa(t.name, '은/는')} ${STATUS_INFO[act.status.id].name} 상태가 되었다!`, ` ${t.name} is afflicted with ${STATUS_INFO[act.status.id].name}!`);
      }
    }
    await this.waitSkip(600);
    for (const t of targets) await this.checkDeath(t);
  }

  private async lunge(f: Fighter, dist = 36) {
    await tween(f, { ox: -dist }, 130, Ease.quadOut);
  }
  private async lungeBack(f: Fighter) {
    await tween(f, { ox: 0 }, 150, Ease.quadOut);
  }
  private async lungeEnemy(e: Fighter) {
    e.flash = 0.6;
    tween(e, { flash: 0 }, 200);
    await tween(e, { ox: 22 }, 110, Ease.quadOut);
    await tween(e, { ox: 0 }, 140, Ease.quadOut);
  }

  private async endOfRound() {
    if (this.fleeByItem) return;
    for (const f of [...this.party, ...this.enemies]) {
      f.guard = false;
      if (f.regenCd) f.regenCd--;
      if (!alive(f)) continue;
      for (const k of Object.keys(f.st) as StatusId[]) {
        if (k === 'poison') continue;
        const v = (f.st[k] ?? 0) - 1;
        if (v <= 0) {
          delete f.st[k];
          if (k === 'sleep') this.popup(f, L('깨어남', 'Awake'), '#9cb8ff', 14);
          else if (f.side === 'party' && !STATUS_INFO[k].bad) this.popup(f, L(`${STATUS_INFO[k].name} 끝`, `${STATUS_INFO[k].name} ended`), '#8fa29d', 13);
        } else f.st[k] = v;
      }
    }
    // 재생 · MP 회복 (장비/상태)
    for (const f of this.party.filter(alive)) {
      let pct = f.fx?.regen ?? 0;
      if (has(f, 'regen')) pct += 0.08;
      if (pct > 0 && f.hp < f.maxHp) this.heal(f, Math.max(4, f.maxHp * pct));
      const mpr = f.fx?.mpRegen ?? 0;
      if (mpr > 0 && f.mp < f.maxMp) {
        this.setMp(f, f.mp + mpr);
        this.popup(f, `+${mpr} MP`, '#9cd0ff', 13);
      }
    }
    // 독
    const poisoned = [...this.party, ...this.enemies].filter((f) => alive(f) && has(f, 'poison'));
    for (const f of poisoned) {
      const d = f.side === 'party' ? Math.max(1, Math.round(f.maxHp * 0.08)) : Math.max(1, Math.round(f.mon?.boss ? Math.min(f.maxHp * 0.025, 150) : f.maxHp * 0.1));
      f.hp = Math.max(0, f.hp - d);
      if (f.m) f.m.hp = f.hp;
      audio.sfx('poison');
      this.popup(f, String(d), '#d08aff');
      f.flash = 0.5;
      tween(f, { flash: 0 }, 300);
      await this.msg(L(`${josa(f.name, '은/는')} 독으로 ${d}의 피해를 입었다!`, `${f.name} took ${d} poison damage!`), 450);
      await this.checkDeath(f);
    }
  }

  // ───────── 종료 ─────────
  private async victory() {
    audio.play('victory', true);
    const beaten = this.enemies.filter((e) => e.hp <= 0 && !e.fled);
    const exp = beaten.reduce((s, e) => s + e.mon!.exp, 0);
    const goldUp = Math.max(0, ...this.party.filter(alive).map((p) => p.fx?.goldUp ?? 0));
    const gold = Math.round(beaten.reduce((s, e) => s + e.mon!.gold, 0) * (1 + goldUp));
    this.party.forEach((p) => tween(p, { ox: 0 }, 200));
    await this.msg(L('적을 모두 물리쳤다!', 'All enemies defeated!'), 900);
    G.d.gold += gold;
    if (exp > 0 || gold > 0) {
      this.message = L(`경험치 ${exp}, ${gold} 골드를 얻었다!${goldUp > 0 ? ' (상인의 금화 효과)' : ''}`, `Gained ${exp} EXP and ${gold} gold!${goldUp > 0 ? " (Merchant's Coin bonus)" : ''}`);
      audio.sfx('coin');
      await this.waitSkip(1100);
    }
    for (const e of beaten) {
      for (const d of e.mon!.drops ?? []) {
        if (Math.random() < d.chance) {
          addItem(d.item);
          audio.sfx('item');
          await this.msg(L(`${josa(e.mon!.name, '이/가')} ${josa(ITEMS[d.item].name, '을/를')} 떨어뜨렸다!`, `${e.mon!.name} dropped ${ITEMS[d.item].name}!`), 1000);
          break;
        }
      }
    }
    for (const p of this.party) {
      if (!alive(p) || !p.m) continue;
      const bonus = p.fx?.expUp ?? 0;
      const ups = gainExp(p.m, Math.round(exp * (1 + bonus)));
      for (const u of ups) {
        audio.sfx('levelup');
        const d = u.after;
        const b = u.before;
        const [x, y] = this.center(p);
        this.burst(x, y, ['#ffe680', '#ffffff'], 24, 150);
        this.message = L(`${p.name}의 레벨이 ${josa(String(u.level), '으로/로')} 올랐다!  최대HP +${d.maxHp - b.maxHp} · 최대MP +${d.maxMp - b.maxMp} · 공격 +${d.atk - b.atk} · 방어 +${d.def - b.def} · 마력 +${d.mag - b.mag}`, `${p.name} reached level ${u.level}!  Max HP +${d.maxHp - b.maxHp} · Max MP +${d.maxMp - b.maxMp} · ATK +${d.atk - b.atk} · DEF +${d.def - b.def} · MAG +${d.mag - b.mag}`);
        p.maxHp = d.maxHp;
        p.maxMp = d.maxMp;
        p.hp = p.m.hp;
        p.mp = p.m.mp;
        await this.waitConfirm();
        for (const s of u.learned) {
          audio.sfx('item');
          this.message = L(`${josa(p.name, '은/는')} 새 기술 「${skillName(s)}」${josa(skillName(s), '을/를').slice(skillName(s).length)} 익혔다!  — ${SKILLS[s].desc}`, `${p.name} learned ${skillName(s)}!  — ${SKILLS[s].desc}`);
          await this.waitConfirm();
        }
      }
    }
    // 쓰러진 동료는 HP 1로 일어난다
    for (const p of this.party) if (p.m && p.m.hp <= 0) p.m.hp = 1;
    await this.finish('win');
  }

  private async defeat() {
    audio.stopMusic();
    audio.sfx('gameover');
    await this.msg(L(`${this.party[0].name} 일행은 모두 쓰러지고 말았다...`, `${this.party[0].name} and party have all fallen...`), 2200);
    await this.finish('lose');
  }

  private async finish(r: BattleResult) {
    if (this.ended) return;
    this.ended = true;
    for (const p of this.party) {
      if (!p.m) continue;
      p.m.mp = Math.max(0, Math.min(stats(p.m).maxMp, p.m.mp));
      p.m.poison = has(p, 'poison') && p.m.hp > 0;
    }
    await this.game.fadeTo(1, 350);
    this.game.remove(this);
    this.done(r);
  }

  // ───────── 업데이트/그리기 ─────────
  update(dt: number) {
    this.t += dt;
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.grav * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) p.t += dt;
    this.popups = this.popups.filter((p) => p.t < 1.1);
    for (const b of this.bolts) b.t += dt;
    this.bolts = this.bolts.filter((b) => b.t < 0.35);
    for (const r of this.rings) {
      r.r += 260 * dt;
      r.a -= 1.6 * dt;
    }
    this.rings = this.rings.filter((r) => r.a > 0);
    for (const s of this.slashes) s.t += dt;
    this.slashes = this.slashes.filter((s) => s.t < 0.3);
    for (const s of this.streaks) s.t += dt;
    this.streaks = this.streaks.filter((s) => s.t < s.dur + 0.12);
  }

  render(ctx: CanvasRenderingContext2D) {
    const bg = ART.bg[this.o.bg] ?? ART.bg.forest;
    ctx.drawImage(bg, 0, 0, 320, 240, 0, 0, W, H);
    // 적
    for (const e of this.enemies) {
      if (e.alpha <= 0.01) continue;
      const sc = e.mon!.scale;
      const bob = e.mon!.float ? Math.sin(this.t * 3 + e.x) * 5 : e.mon!.id.includes('jelly') ? Math.abs(Math.sin(this.t * 4 + e.x)) * -3 : 0;
      ctx.globalAlpha = e.alpha * 0.35;
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(e.x + e.ox, e.y - 2, (e.sheet.fw * sc) / 2.6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      const asleep = has(e, 'sleep') && alive(e);
      const fl = e.charging && alive(e) ? Math.max(e.flash, 0.25 + Math.sin(this.t * 12) * 0.25) : e.flash;
      drawFrame(ctx, e.sheet, 0, this.game.snap(e.x + e.ox), this.game.snap(e.y + e.oy + (asleep ? 0 : bob) - (bob ? 8 : 0)), { scale: sc, anchor: 'bottom', flash: fl, alpha: e.alpha, scaleY: e.scaleY });
      if (e.phase2 && alive(e)) {
        ctx.globalAlpha = 0.22 + Math.sin(this.t * 6) * 0.1;
        drawFrame(ctx, e.sheet, 0, e.x + e.ox + Math.sin(this.t * 5) * 4, e.y + bob - 8, { scale: sc, anchor: 'bottom', flash: 1 });
        ctx.globalAlpha = 1;
      }
      if (asleep) text(ctx, 'Zz', e.x + e.ox + 30, this.spriteTop(e) + 10 + Math.sin(this.t * 3) * 4, { size: 18, color: '#9cb8ff', outline: '#101830' });
      if (has(e, 'poison') && alive(e) && Math.random() < 0.15) {
        const [x, y] = this.center(e);
        this.particles.push({ x: x + rand(-20, 20), y: y + rand(-10, 20), vx: 0, vy: -30, life: 0.5, max: 0.5, color: '#b06cff', size: 3, grav: 0 });
      }
    }
    // 파티
    for (const p of this.party) {
      const x = this.game.snap(p.x + p.ox);
      const y = this.game.snap(p.y + p.oy);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(x, y - 3, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!alive(p)) {
        ctx.save();
        ctx.translate(x, y - 12);
        ctx.rotate(-Math.PI / 2);
        drawFrame(ctx, p.sheet, 6, 0, 0, { scale: 4, alpha: 0.6 });
        ctx.restore();
        continue;
      }
      const acting = this.activeMember === p;
      const frame = acting ? 6 + (Math.floor(this.t * 4) % 2) : p.hp < p.maxHp * 0.25 || has(p, 'sleep') ? 7 : 6;
      drawFrame(ctx, p.sheet, frame, x, y, { scale: 4, anchor: 'bottom', flash: p.flash, alpha: has(p, 'evade') ? 0.6 + Math.sin(this.t * 8) * 0.15 : 1 });
      if (has(p, 'barrier')) {
        ctx.strokeStyle = `rgba(156,208,255,${0.45 + Math.sin(this.t * 5) * 0.15})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y - 32, 34, 40, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (has(p, 'taunt')) {
        ctx.strokeStyle = `rgba(255,138,90,${0.35 + Math.sin(this.t * 6) * 0.15})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y - 4, 26, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (has(p, 'sleep')) text(ctx, 'Zz', x + 18, y - 76 + Math.sin(this.t * 3) * 3, { size: 16, color: '#9cb8ff', outline: '#101830' });
      if (p.guard) text(ctx, L('방어', 'Guard'), x, y - 84, { size: 13, align: 'center', color: UI.blue, outline: '#0a1a2a' });
    }
    // 효과
    for (const s of this.slashes) {
      const k = s.t / 0.3;
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = s.kind === 'star' || s.kind === 'cross' ? 6 : 4;
      ctx.beginPath();
      if (s.kind === 'claw') {
        for (let i = -1; i <= 1; i++) {
          ctx.moveTo(s.x - 24 + i * 12, s.y - 26);
          ctx.lineTo(s.x - 24 + i * 12 + 40 * Math.min(1, k * 3), s.y - 26 + 52 * Math.min(1, k * 3));
        }
      } else {
        const L = 70 * Math.min(1, k * 3);
        ctx.moveTo(s.x + 35, s.y - 35);
        ctx.lineTo(s.x + 35 - L, s.y - 35 + L);
        if (s.kind === 'star' || s.kind === 'cross') {
          ctx.moveTo(s.x - 35, s.y - 35);
          ctx.lineTo(s.x - 35 + L, s.y - 35 + L);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const s of this.streaks) {
      if (s.t < 0) continue;
      const k = Math.min(1, s.t / s.dur);
      const tail = Math.max(0, k - 0.35);
      ctx.globalAlpha = s.t > s.dur ? Math.max(0, 1 - (s.t - s.dur) / 0.12) : 1;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x0 + (s.x1 - s.x0) * tail, s.y0 + (s.y1 - s.y0) * tail);
      ctx.lineTo(s.x0 + (s.x1 - s.x0) * k, s.y0 + (s.y1 - s.y0) * k);
      ctx.stroke();
      if (s.width >= 6) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = s.width / 3;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (const b of this.bolts) {
      ctx.globalAlpha = 1 - b.t / 0.35;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      b.segs.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const r of this.rings) {
      ctx.globalAlpha = Math.max(0, r.a);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.75, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const p of this.popups) {
      const k = p.t;
      const yy = p.y - Math.sin(Math.min(1, k * 2.2) * Math.PI) * 18 - k * 14;
      text(ctx, p.text, p.x, yy, { size: p.size, align: 'center', color: p.color, outline: '#1a0e14', outlineWidth: 4, alpha: k > 0.8 ? (1.1 - k) / 0.3 : 1 });
    }
    // 대상 표시
    for (const t of this.targetMarks) {
      const top = this.spriteTop(t);
      downArrow(ctx, t.x + t.ox, top - 18, this.t);
    }
    if (this.flashScreen.a > 0.01) {
      ctx.fillStyle = `rgba(${this.flashScreen.c},${this.flashScreen.a})`;
      ctx.fillRect(0, 0, W, H);
    }
    this.renderUI(ctx);
  }

  private statusTags(f: Fighter): [string, string][] {
    const tags: [string, string][] = [];
    for (const k of Object.keys(f.st) as StatusId[]) if (has(f, k)) tags.push([STATUS_INFO[k].name, STATUS_INFO[k].color]);
    return tags;
  }

  private renderUI(ctx: CanvasRenderingContext2D) {
    // 메시지 창
    if (this.message) {
      const lines = wrap(ctx, this.message, W - 76, 16);
      const mh = 26 + lines.length * 22;
      panel(ctx, 12, 10, W - 24, mh);
      lines.forEach((ln, i) => text(ctx, ln, 30, 22 + i * 22, { size: 16 }));
      if (this.waitingConfirm) downArrow(ctx, W - 40, mh - 12, this.t);
    }
    // 적 목록 (명령 선택 중이 아닐 때)
    if (!this.cmdMenu) {
      panel(ctx, 12, 352, 152, 116);
      this.enemies.filter(alive).slice(0, 3).forEach((e, i) => {
        const y = 364 + i * 34;
        const nameCol = e.phase2 ? '#ff9ae8' : e.charging ? '#ffb070' : UI.text;
        text(ctx, e.name, 24, y, { size: 13, color: nameCol });
        bar(ctx, 24, y + 18, 124, 4, e.hp / e.maxHp, e.mon?.boss ? '#e07a5a' : '#c9b07a');
        this.statusTags(e).slice(0, 3).forEach(([s, c], k) => text(ctx, s, 26 + k * 30, y + 24, { size: 10, color: c }));
      });
    }
    // 파티 상태
    const sx = 172;
    const sw = W - sx - 12;
    panel(ctx, sx, 352, sw, 116, { highlight: false });
    const n = this.party.length;
    const big = n <= 2;
    const rowH = big ? 48 : 26;
    const y0 = big ? 368 : 362;
    this.party.forEach((p, i) => {
      const y = y0 + i * rowH;
      const active = this.activeMember === p;
      if (active) {
        ctx.fillStyle = 'rgba(255,207,90,0.12)';
        ctx.fillRect(sx + 8, y - (big ? 6 : 3), sw - 16, big ? 42 : 24);
      }
      const nameCol = !alive(p) ? UI.red : active ? UI.gold : UI.text;
      const tags = this.statusTags(p);
      if (!alive(p)) tags.unshift([L('전투불능', 'KO'), UI.red]);
      const low = p.hp < p.maxHp * 0.25;
      if (big) {
        text(ctx, p.name, sx + 18, y, { size: 17, color: nameCol });
        text(ctx, `Lv ${p.m?.level ?? 1}`, sx + 18, y + 20, { size: 12, color: UI.dim });
        tags.slice(0, 3).forEach(([s, c], k) => text(ctx, s, sx + 66 + k * 30, y + 20, { size: 11, color: c }));
        const hx = sx + 170;
        const bw = 110;
        text(ctx, 'HP', hx, y + 1, { size: 13, color: UI.dim });
        text(ctx, `${p.hp}/${p.maxHp}`, hx + bw + 28, y, { size: 15, align: 'right', color: low ? UI.red : UI.text });
        bar(ctx, hx + 26, y + 20, bw, 6, p.hp / p.maxHp, low ? UI.hpLow : UI.hp);
        const mx = hx + bw + 44;
        text(ctx, 'MP', mx, y + 1, { size: 13, color: UI.dim });
        text(ctx, `${p.mp}`, sx + sw - 18, y, { size: 15, align: 'right' });
        bar(ctx, mx + 26, y + 20, sx + sw - 18 - (mx + 26), 6, p.maxMp ? p.mp / p.maxMp : 0, UI.mp);
      } else {
        text(ctx, p.name, sx + 16, y, { size: 14, color: nameCol });
        text(ctx, `${p.m?.level ?? 1}`, sx + 52, y + 2, { size: 11, color: UI.dim });
        tags.slice(0, 3).forEach(([s, c], k) => text(ctx, s, sx + 74 + k * 30, y + 2, { size: 11, color: c }));
        const hx = sx + 172;
        text(ctx, 'HP', hx, y + 1, { size: 11, color: UI.dim });
        text(ctx, `${p.hp}/${p.maxHp}`, hx + 128, y - 1, { size: 14, align: 'right', color: low ? UI.red : UI.text });
        bar(ctx, hx + 22, y + 16, 106, 3, p.hp / p.maxHp, low ? UI.hpLow : UI.hp);
        const mx = hx + 142;
        text(ctx, 'MP', mx, y + 1, { size: 11, color: UI.dim });
        text(ctx, `${p.mp}`, sx + sw - 16, y - 1, { size: 14, align: 'right' });
        bar(ctx, mx + 22, y + 16, sx + sw - 16 - (mx + 22), 3, p.maxMp ? p.mp / p.maxMp : 0, UI.mp);
      }
    });
    this.cmdMenu?.render(ctx, this.t);
    this.subMenu?.render(ctx, this.t);
  }
}
