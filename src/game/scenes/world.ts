// 필드 씬: 타일 이동, NPC, 상호작용, 랜덤 인카운터, 맵 이동, 이벤트 실행
import { Scene, W, H } from '../../engine/game';
import { input, type Action, type InputHandler } from '../../engine/input';
import { audio } from '../../engine/audio';
import { tween, wait, Ease } from '../../engine/tween';
import { drawFrame, panel, text, setFont, UI, type Sheet } from '../../engine/draw';
import { randInt, weightedPick, josa } from '../../engine/util';
import { MAPS, type MapDef, type EntityDef, type NpcDef, type ChestDef, type ObjDef } from '../data/maps';
import { ENCOUNTERS } from '../data/monsters';
import { ITEMS } from '../data/items';
import { renderMap, SOLID, ENCOUNTER_TILES, TILE, BOG_TILE } from '../tiles';
import { ART } from '../assets';
import { G, type Dir, addItem, setFlag, flag, fullRestore, addMember, stats, equipFx, memberName, saveGame } from '../state';
import type { MemberId } from '../data/party';
import { MONSTERS } from '../data/monsters';
import { DialogBox } from '../ui/dialog';
import { SCRIPTS } from '../events';
import { BattleScene, type BattleResult, type BattleOpts } from './battle';
import { MenuScene, type WarpRequest } from './menu';
import { ShopScene } from './shop';
import { L } from '../../engine/i18n';
import { platform } from '../../engine/platform';
import { mainObjective } from '../data/quests';

const TS = TILE * 2; // 화면상의 타일 크기(32)
const DX: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export interface Actor {
  id: string;
  kind: 'player' | 'follower' | 'npc' | 'obj' | 'chest' | 'sign';
  def?: EntityDef;
  x: number;
  y: number;
  px: number;
  py: number;
  dir: Dir;
  sheet: Sheet | null;
  solid: boolean;
  w: number;
  h: number;
  moving: boolean;
  moveT: number;
  stepAlt: boolean;
  homeX: number;
  homeY: number;
  wander: number;
  nextWander: number;
  alpha: number;
  frameOverride?: number;
  hidden?: boolean;
  placed?: boolean;
  /** 그리기 배율 (기본 2) */
  scale?: number;
  /** 둥실둥실 */
  float?: boolean;
}

/** 쓰러졌을 때/날개로 돌아가는 마을 위치 */
export const TOWNS: Record<string, { name: string; map: string; x: number; y: number; dir: Dir; flag?: string }> = {
  village: { name: L('새벽마을', 'Dawnvale'), map: 'village', x: 26, y: 6, dir: 'up' },
  lake: { name: L('은물결 마을', 'Silverwave'), map: 'lake', x: 5, y: 7, dir: 'up', flag: 'arrivedLake' },
};

function makeActor(p: Partial<Actor> & { id: string; kind: Actor['kind']; x: number; y: number }): Actor {
  return {
    dir: 'down', sheet: null, solid: true, w: 1, h: 1, moving: false, moveT: 0, stepAlt: false,
    homeX: p.x, homeY: p.y, wander: 0, nextWander: 2 + Math.random() * 3, alpha: 1,
    px: p.x * TS, py: p.y * TS,
    ...p,
  };
}

export interface WorldStart {
  map: string;
  x: number;
  y: number;
  dir: Dir;
  opening?: boolean;
}

export class WorldScene extends Scene {
  gameplay = true;
  map!: MapDef;
  rows: string[] = [];
  frames: HTMLCanvasElement[] = [];
  player!: Actor;
  followers: Actor[] = [];
  actors: Actor[] = [];
  cam = { x: 0, y: 0 };
  busy = false;
  private queuedDir: Dir | null = null;
  dialog = new DialogBox();
  banner = { text: '', a: 0 };
  /** 대화창 아래에 깔리는 검은 막 (오프닝 내레이션용) */
  curtain = { a: 0 };
  private encounterSteps = 20;
  private t = 0;
  private waterT = 0;
  private waterFrame = 0;
  private handler: InputHandler;
  private bumpCooldown = 0;
  private poisonFlash = { a: 0 };
  private fromX = -1;
  private fromY = -1;
  private hintT = 0;
  chapter = { title: '', sub: '', a: 0 };
  private toastMsg = { text: '', a: 0 };

  constructor(private start: WorldStart) {
    super();
    this.handler = { onPress: (a) => this.onPress(a) };
  }

  // ───────── 자동 저장 ─────────
  // 플레이어가 자유롭게 움직일 수 있을 때(이벤트·전투·메뉴 밖)만, 바뀐 게 있으면 저장한다.
  // 걸음마다 위치가 바뀌므로 창을 닫았다 다시 열면 마지막으로 서 있던 칸에서 이어진다.
  private saveT = 0;
  private lastSnap = '';
  private onHide = () => {
    if (document.visibilityState === 'hidden') this.autosave(true);
  };
  private onPageHide = () => this.autosave(true);
  autosave(force = false) {
    if (this.busy || this.game.top !== this) return;
    // 걷는 중에는 좌표가 이미 도착할 칸이다. 평소엔 다 걸을 때까지 기다리고,
    // 창을 닫는 순간(force)이라면 방금 떠난 칸(이벤트·워프가 이미 처리된 칸)으로 저장한다
    if (this.player.moving && !force) return;
    G.d.map = this.map.id;
    G.d.x = this.player.moving ? this.fromX : this.player.x;
    G.d.y = this.player.moving ? this.fromY : this.player.y;
    G.d.dir = this.player.dir;
    const snap = JSON.stringify({ ...G.d, time: 0, savedAt: 0 });
    if (!force && snap === this.lastSnap) return;
    if (saveGame()) this.lastSnap = snap;
  }

  enter() {
    input.push(this.handler);
    document.addEventListener('visibilitychange', this.onHide);
    window.addEventListener('pagehide', this.onPageHide);
    this.loadMap(this.start.map, this.start.x, this.start.y, this.start.dir);
    if (this.start.opening) {
      this.game.fade.a = 0;
      this.curtain.a = 1;
      this.runEvent(async () => {
        await SCRIPTS.opening(this);
      });
    } else {
      this.game.fade.a = 1;
      this.game.fadeTo(0, 500);
      this.showBanner();
    }
  }

  exit() {
    input.remove(this.handler);
    document.removeEventListener('visibilitychange', this.onHide);
    window.removeEventListener('pagehide', this.onPageHide);
  }

  // ───────── 맵 ─────────
  loadMap(id: string, x: number, y: number, dir: Dir) {
    this.map = MAPS[id];
    this.rows = this.map.rows;
    this.frames = renderMap(this.rows, this.map.theme);
    G.d.map = id;
    G.d.x = x;
    G.d.y = y;
    G.d.dir = dir;
    this.player = makeActor({ id: 'player', kind: 'player', x, y, dir, sheet: ART.chars.aren, solid: true });
    this.followers = G.d.party.slice(1).map((m) => makeActor({ id: 'follower:' + m.id, kind: 'follower', x, y, dir, sheet: ART.chars[m.id], solid: false }));
    this.actors = [];
    for (const e of this.map.entities) {
      if (e.kind === 'npc') {
        if (e.cond && !e.cond()) continue;
        this.actors.push(makeActor({ id: e.id, kind: 'npc', def: e, x: e.x, y: e.y, dir: e.dir ?? 'down', sheet: ART.chars[e.look], wander: e.wander ?? 0 }));
      } else if (e.kind === 'chest') {
        this.actors.push(makeActor({ id: e.id, kind: 'chest', def: e, x: e.x, y: e.y, sheet: ART.chest }));
      } else if (e.kind === 'sign') {
        this.actors.push(makeActor({ id: e.id, kind: 'sign', def: e, x: e.x, y: e.y, sheet: ART.sign }));
      } else if (e.kind === 'obj') {
        if (e.cond && !e.cond()) continue;
        this.actors.push(this.objActor(e));
      }
    }
    this.placeFollowers();
    // 아직 한 번도 싸워 보지 않았다면 첫 전투를 일찍 만나게 한다
    this.encounterSteps = G.d.battles === 0 ? randInt(4, 7) : randInt(14, 30);
    this.updateCamera(true);
    audio.play(this.map.music);
  }

  objActor(e: ObjDef): Actor {
    const sp = e.sprite;
    let sheet: Sheet | null = null;
    let scale: number | undefined;
    let float = false;
    if (sp.startsWith('mon:')) {
      const id = sp.slice(4);
      sheet = ART.monsters[id];
      scale = e.scale ?? 1;
      float = !!MONSTERS[id]?.float;
    } else if (sp.startsWith('char:')) sheet = ART.chars[sp.slice(5)];
    else {
      const map: Record<string, Sheet> = {
        altar: ART.altar, altarLit: ART.altar, spring: ART.spring, cat: ART.cat, treant: ART.treantMap, nox: ART.chars.nox,
        sparkle: ART.sparkle, board: ART.board, seal: ART.seal, lighthouse: ART.lighthouse, luna: ART.lunaCrystal, barrier: ART.barrier, chest: ART.chest,
      };
      sheet = map[sp] ?? null;
      if (sp === 'nox') float = true;
    }
    return makeActor({ id: e.id, kind: 'obj', def: e, x: e.x, y: e.y, w: e.w ?? 1, h: e.h ?? 1, sheet, dir: 'down', scale, float, solid: e.solid ?? true });
  }

  /** 맵에 들어설 때 동료들을 주인공 뒤에 줄줄이 세운다 */
  private placeFollowers() {
    const back: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
    const side: Record<Dir, Dir[]> = { up: ['left', 'right'], down: ['left', 'right'], left: ['up', 'down'], right: ['up', 'down'] };
    let lead = this.player;
    const taken = (x: number, y: number) => this.followers.some((f) => f.placed && f.x === x && f.y === y);
    for (const f of this.followers) {
      f.placed = false;
      f.x = lead.x;
      f.y = lead.y;
      for (const d of [back[this.player.dir], ...side[this.player.dir], this.player.dir]) {
        const [dx, dy] = DX[d];
        const nx = lead.x + dx;
        const ny = lead.y + dy;
        if (this.blocked(nx, ny, this.player) || (nx === this.player.x && ny === this.player.y) || taken(nx, ny)) continue;
        f.x = nx;
        f.y = ny;
        break;
      }
      f.placed = true;
      f.px = f.x * TS;
      f.py = f.y * TS;
      f.dir = this.player.dir;
      lead = f;
    }
  }

  async changeMap(id: string, x: number, y: number, dir: Dir, adBreak = false) {
    audio.sfx('warp');
    await this.game.fadeTo(1, 260);
    // 플레이어가 직접 걸어서 맵을 옮길 때만, 화면이 어두운 사이에 중간 광고 (간격 제한은 platform이 지킨다)
    if (adBreak) await platform.midgameAd();
    this.loadMap(id, x, y, dir);
    await wait(80);
    await this.game.fadeTo(0, 320);
    this.showBanner();
  }

  showBanner() {
    this.banner.text = this.map.name;
    this.banner.a = 0;
    tween(this.banner, { a: 1 }, 300).then(() => wait(1600)).then(() => tween(this.banner, { a: 0 }, 500));
  }

  toast(s: string) {
    this.toastMsg.text = s;
    this.toastMsg.a = 1;
    tween(this.toastMsg, { a: 1 }, 1400).then(() => tween(this.toastMsg, { a: 0 }, 500));
  }

  /** 장 시작 카드 */
  async chapterCard(title: string, sub: string) {
    this.chapter.title = title;
    this.chapter.sub = sub;
    audio.sfx('levelup');
    await tween(this.chapter, { a: 1 }, 600);
    await wait(2200);
    await tween(this.chapter, { a: 0 }, 700);
  }

  /** 다른 맵의 특정 위치로 (날개, 연출) */
  async warpTo(id: string, x: number, y: number, dir: Dir) {
    await this.changeMap(id, x, y, dir);
  }

  tileAt(x: number, y: number) {
    return this.rows[y]?.[x] ?? '#';
  }

  actorAt(x: number, y: number, exclude?: Actor): Actor | undefined {
    return this.actors.find((a) => a !== exclude && !a.hidden && x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h);
  }

  blocked(x: number, y: number, self: Actor) {
    if (x < 0 || y < 0 || y >= this.rows.length || x >= this.rows[0].length) return true;
    if (SOLID.has(this.tileAt(x, y))) return true;
    const a = this.actorAt(x, y, self);
    if (a && a.solid) return true;
    if (self !== this.player && ((this.player.x === x && this.player.y === y) || (this.fromX === x && this.fromY === y))) return true;
    return false;
  }

  // ───────── 입력 ─────────
  private onPress(a: Action) {
    if (this.busy) return;
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') {
      // 아주 짧게 톡 누른 입력도 한 칸 이동으로 처리
      if (this.player.moving) this.queuedDir = a;
      else this.tryMove(a);
      return;
    }
    if (this.player.moving) return;
    if (a === 'confirm') this.interact();
    else if (a === 'cancel') this.openMenu();
  }

  async openMenu() {
    this.busy = true;
    audio.sfx('confirm');
    const warp = await new Promise<WarpRequest | null>((res) => this.game.push(new MenuScene(this, res)));
    if (warp) {
      const t = TOWNS[warp.town];
      await this.changeMap(t.map, t.x, t.y, t.dir);
    }
    this.busy = false;
  }

  async openShop(id: string) {
    await new Promise<void>((res) => this.game.push(new ShopScene(id, res)));
  }

  private interact() {
    const [dx, dy] = DX[this.player.dir];
    let fx = this.player.x + dx;
    let fy = this.player.y + dy;
    let target = this.actorAt(fx, fy);
    // 계산대 너머의 상인과 대화
    if (!target && 'M'.includes(this.tileAt(fx, fy))) {
      fx += dx;
      fy += dy;
      target = this.actorAt(fx, fy);
    }
    if (!target) {
      const tile = this.tileAt(fx, fy);
      if (tile === '~' || tile === '%') {
        const line = this.map.theme === 'marsh' ? L('탁한 늪물에서 시큼한 냄새가 올라온다.', 'A sour smell rises from the murky bog water.') : this.map.theme === 'lake' ? (flag('lighthouseLit') ? L('은빛 물결이 햇살에 반짝인다.', 'Silver ripples sparkle in the sunlight.') : L('안개 낀 호수가 잿빛으로 가라앉아 있다.', 'The misty lake lies gray and still.')) : L('물이 맑게 일렁이고 있다.', 'The clear water ripples gently.');
        this.runEvent(() => this.say(line));
      }
      return;
    }
    const tgt = target;
    this.runEvent(async () => {
      if (tgt.kind === 'npc') {
        tgt.dir = OPP[this.player.dir];
        const fn = SCRIPTS[tgt.id];
        if (fn) await fn(this, tgt);
        else await this.say('...', (tgt.def as NpcDef).name);
      } else if (tgt.kind === 'chest') {
        await this.openChest(tgt);
      } else if (tgt.kind === 'sign') {
        await this.say((tgt.def as { text: string }).text);
      } else if (tgt.kind === 'obj') {
        const fn = SCRIPTS[tgt.id];
        if (fn) await fn(this, tgt);
      }
    });
  }

  private async openChest(a: Actor) {
    const def = a.def as ChestDef;
    if (flag('chest:' + def.id)) {
      await this.say(L('빈 상자다.', 'It\'s empty.'));
      return;
    }
    setFlag('chest:' + def.id);
    audio.sfx('chest');
    if (def.gold) {
      G.d.gold += def.gold;
      await this.say(L(`보물상자를 열었다! ${def.gold} 골드를 손에 넣었다.`, `You opened the chest! Found ${def.gold} gold.`));
    } else if (def.item) {
      const n = def.n ?? 1;
      addItem(def.item, n);
      const name = ITEMS[def.item].name;
      await this.say(L(`보물상자를 열었다! ${n > 1 ? `${name} ${n}개를` : josa(name, '을/를')} 손에 넣었다.`, `You opened the chest! Found ${n > 1 ? `${n} × ${name}` : name}.`));
    }
  }

  // ───────── 이벤트 도구 ─────────
  async runEvent(fn: () => Promise<void>) {
    this.busy = true;
    try {
      await fn();
    } finally {
      this.dialog.close();
      this.busy = false;
    }
  }

  say(s: string, name = '') {
    return this.dialog.say(s, name);
  }
  ask(s: string, options: string[], name = '', cancelIndex = options.length - 1) {
    return this.dialog.ask(s, options, name, cancelIndex);
  }
  npc(id: string) {
    return this.actors.find((a) => a.id === id);
  }
  removeActor(id: string) {
    this.actors = this.actors.filter((a) => a.id !== id);
  }
  async fadeOut(ms = 400) {
    await this.game.fadeTo(1, ms);
  }
  async fadeIn(ms = 400) {
    await this.game.fadeTo(0, ms);
  }
  restoreAll() {
    fullRestore();
  }
  join(id: MemberId) {
    addMember(id);
    if (this.followers.some((f) => f.id === 'follower:' + id)) return;
    const last = this.followers[this.followers.length - 1] ?? this.player;
    this.followers.push(makeActor({ id: 'follower:' + id, kind: 'follower', x: last.x, y: last.y, dir: last.dir, sheet: ART.chars[id], solid: false }));
  }
  /** 이벤트용: 동료 액터 */
  member(id: MemberId) {
    return this.followers.find((f) => f.id === 'follower:' + id);
  }
  hasMember(id: MemberId) {
    return G.d.party.some((m) => m.id === id);
  }
  /** 장면에 새 액터(NPC 모양) 추가 */
  spawn(id: string, look: string, x: number, y: number, dir: Dir = 'down') {
    const a = makeActor({ id, kind: 'npc', x, y, dir, sheet: ART.chars[look] });
    this.actors.push(a);
    return a;
  }
  spawnObj(e: ObjDef) {
    const a = this.objActor(e);
    this.actors.push(a);
    return a;
  }

  /** 액터를 한 칸씩 걷게 한다 (연출용) */
  async walk(a: Actor, dirs: Dir[], ms = 220) {
    for (const d of dirs) {
      a.dir = d;
      const [dx, dy] = DX[d];
      a.x += dx;
      a.y += dy;
      a.moving = true;
      a.moveT = 0;
      a.stepAlt = !a.stepAlt;
      await tween(a, { px: a.x * TS, py: a.y * TS, moveT: 1 }, ms, Ease.linear);
      a.moving = false;
    }
  }

  async battle(group: string[], opts: Partial<BattleOpts> = {}): Promise<BattleResult> {
    const boss = opts.boss ?? false;
    audio.stopMusic();
    audio.sfx('encounter');
    for (let i = 0; i < 2; i++) {
      await this.game.fadeTo(0.85, 70, [255, 255, 255]);
      await this.game.fadeTo(0, 70, [255, 255, 255]);
    }
    await this.game.fadeTo(1, 260);
    const result = await new Promise<BattleResult>((res) => {
      this.game.push(new BattleScene({ enemies: group, bg: opts.bg ?? this.map.battleBg, boss, canFlee: opts.canFlee ?? !boss, fleeChance: opts.fleeChance, music: opts.music ?? (boss ? 'boss' : 'battle') }, res));
    });
    if (result === 'lose') {
      await this.defeat();
    } else {
      if (result === 'win' && boss) platform.happytime();
      audio.play(this.map.music, true);
      this.game.fade.a = 1;
      await this.game.fadeTo(0, 300);
    }
    return result;
  }

  private async defeat() {
    G.d.gold = Math.floor(G.d.gold / 2);
    fullRestore();
    const town = TOWNS[G.d.lastInn] ?? TOWNS.village;
    this.loadMap(town.map, town.x, town.y, town.dir);
    this.game.fade.a = 1;
    await platform.midgameAd(3 * 60_000);
    await wait(400);
    await this.game.fadeTo(0, 700);
    if (town.map === 'lake') {
      await this.say(L('...깨어났구먼! 쓰러져 있던 걸 지나가던 어부들이 배에 태워 데려왔다네.', '...You\'re awake! Some passing fishermen found you collapsed and brought you here by boat.'), L('여관 주인 해오라기', 'Heron the Innkeeper'));
      await this.say(L('가진 돈의 절반은 잃어버린 모양이야... 목숨이 붙어 있는 게 어딘가. 무리하지 말게.', 'Looks like you lost half your money... but you\'re alive, and that\'s what counts. Don\'t push yourself.'), L('여관 주인 해오라기', 'Heron the Innkeeper'));
    } else {
      await this.say(L('...정신이 드세요? 쓰러져 있는 걸 경비병 로이가 업고 왔어요.', '...Are you awake? Roy the guard carried you here on his back.'), L('여관 주인 마리', 'Mari the Innkeeper'));
      await this.say(L('가진 돈의 절반을 잃어버리신 것 같아요... 그래도 무사해서 다행이에요. 무리하지 마세요!', 'I\'m afraid you lost half your money... but I\'m so glad you\'re safe. Please don\'t push yourself!'), L('여관 주인 마리', 'Mari the Innkeeper'));
    }
  }

  // ───────── 업데이트 ─────────
  update(dt: number) {
    this.t += dt;
    G.d.time += dt;
    this.saveT += dt;
    if (this.saveT >= 0.5) {
      this.saveT = 0;
      this.autosave();
    }
    // 조작 힌트는 플레이어가 직접 움직일 수 있을 때부터 센다
    if (!this.busy) this.hintT += dt;
    this.waterT += dt;
    if (this.waterT > 0.55) {
      this.waterT = 0;
      this.waterFrame ^= 1;
    }
    this.bumpCooldown -= dt;
    this.dialog.update(dt);
    if (!this.busy) this.updateNpcs(dt);
    if (this.busy) this.queuedDir = null;
    if (!this.busy && !this.player.moving && input.top === this.handler) {
      const d = (input.dir as Dir | null) ?? this.queuedDir;
      this.queuedDir = null;
      if (d) this.tryMove(d);
    }
    this.updateCamera(false);
  }

  private updateNpcs(dt: number) {
    for (const a of this.actors) {
      if (a.kind !== 'npc' || !a.wander || a.moving) continue;
      a.nextWander -= dt;
      if (a.nextWander > 0) continue;
      a.nextWander = 1.5 + Math.random() * 3;
      const dirs: Dir[] = ['up', 'down', 'left', 'right'];
      const d = dirs[Math.floor(Math.random() * 4)];
      const [dx, dy] = DX[d];
      const nx = a.x + dx;
      const ny = a.y + dy;
      a.dir = d;
      if (Math.abs(nx - a.homeX) > a.wander || Math.abs(ny - a.homeY) > a.wander) continue;
      if (this.blocked(nx, ny, a)) continue;
      this.walk(a, [d], 320);
    }
  }

  private tryMove(d: Dir) {
    const p = this.player;
    p.dir = d;
    const [dx, dy] = DX[d];
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (this.blocked(nx, ny, p)) {
      if (this.bumpCooldown <= 0) {
        audio.sfx('bump');
        this.bumpCooldown = 0.35;
      }
      return;
    }
    const ms = input.isHeld('run') ? 95 : 150;
    this.fromX = p.x;
    this.fromY = p.y;
    const ox = p.x;
    const oy = p.y;
    p.x = nx;
    p.y = ny;
    p.moving = true;
    p.moveT = 0;
    p.stepAlt = !p.stepAlt;
    let tx = ox;
    let ty = oy;
    for (const f of this.followers) {
      if (f.x === tx && f.y === ty) break;
      const fx = f.x;
      const fy = f.y;
      const fdx = tx - f.x;
      const fdy = ty - f.y;
      f.dir = fdx > 0 ? 'right' : fdx < 0 ? 'left' : fdy > 0 ? 'down' : 'up';
      f.x = tx;
      f.y = ty;
      f.moving = true;
      f.moveT = 0;
      f.stepAlt = !f.stepAlt;
      tween(f, { px: tx * TS, py: ty * TS, moveT: 1 }, ms, Ease.linear, (k) => {
        if (k >= 1) f.moving = false;
      });
      tx = fx;
      ty = fy;
    }
    // 완료 처리를 동기 콜백에서 해야 연속 이동 시 프레임 끊김이 없다
    tween(p, { px: nx * TS, py: ny * TS, moveT: 1 }, ms, Ease.linear, (k) => {
      if (k < 1) return;
      p.moving = false;
      this.fromX = this.fromY = -1;
      this.onStep();
    });
  }

  private triggerAt(x: number, y: number) {
    for (const e of this.map.entities) {
      if (e.kind !== 'trigger') continue;
      if (e.cond && !e.cond()) continue;
      if (x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h) {
        const fn = SCRIPTS[e.id];
        if (fn) return fn;
      }
    }
    return null;
  }

  private onStep() {
    const p = this.player;
    G.d.steps++;
    G.d.x = p.x;
    G.d.y = p.y;
    G.d.dir = p.dir;
    // 이동 지점
    for (const e of this.map.entities) {
      if (e.kind !== 'warp') continue;
      if (p.x >= e.x && p.x < e.x + (e.w ?? 1) && p.y >= e.y && p.y < e.y + (e.h ?? 1)) {
        const tx = e.tx + (e.w ? p.x - e.x : 0);
        const ty = e.ty + (e.h ? p.y - e.y : 0);
        this.runEvent(async () => {
          await this.changeMap(e.to, tx, ty, e.dir, true);
          // 도착한 자리에 이벤트가 있으면 바로 실행 (도착 연출을 옆으로 피해 가지 않도록)
          const arrive = this.triggerAt(this.player.x, this.player.y);
          if (arrive) await arrive(this);
        });
        return;
      }
    }
    // 이벤트 트리거
    const fn = this.triggerAt(p.x, p.y);
    if (fn) {
      this.runEvent(() => fn(this));
      return;
    }
    // 늪: 밟으면 독에 걸릴 수 있다
    if (this.tileAt(p.x, p.y) === BOG_TILE && Math.random() < 0.3) {
      const cands = G.d.party.filter((m) => m.hp > 0 && !m.poison && !equipFx(m).poisonImmune);
      if (cands.length) {
        const m = cands[Math.floor(Math.random() * cands.length)];
        m.poison = true;
        audio.sfx('poison');
        this.toast(L(`${josa(memberName(m), '이/가')} 늪의 독기에 중독되었다!`, `${memberName(m)} was poisoned by the bog's fumes!`));
      }
    }
    // 독
    if (G.d.party.some((m) => m.poison && m.hp > 0) && G.d.steps % 3 === 0) {
      for (const m of G.d.party) if (m.poison && m.hp > 1) m.hp -= 1;
      this.poisonFlash.a = 0.35;
      tween(this.poisonFlash, { a: 0 }, 250);
    }
    // 랜덤 인카운터
    const table = this.map.encounter?.(p.x, p.y);
    const tile = this.tileAt(p.x, p.y);
    if (table && (ENCOUNTER_TILES.has(tile) || (this.map.theme === 'marsh' && tile === ':'))) {
      this.encounterSteps--;
      if (this.encounterSteps <= 0) {
        this.encounterSteps = randInt(16, 32);
        // 첫 전투는 가장 작은 무리로 (전투에 익숙해지도록)
        const tbl = ENCOUNTERS[table];
        const group = G.d.battles === 0 ? [...tbl].sort((a, b) => a.group.length - b.group.length)[0].group : weightedPick(tbl, (g) => g.w).group;
        this.runEvent(async () => {
          await this.battle(group);
        });
      }
    }
  }

  private updateCamera(snap: boolean) {
    const mw = this.rows[0].length * TS;
    const mh = this.rows.length * TS;
    const tx = Math.max(0, Math.min(mw - W, this.player.px + TS / 2 - W / 2));
    const ty = Math.max(0, Math.min(mh - H, this.player.py + TS / 2 - H / 2));
    if (snap) {
      this.cam.x = tx;
      this.cam.y = ty;
    } else {
      this.cam.x = tx;
      this.cam.y = ty;
    }
  }

  // ───────── 그리기 ─────────
  private frameOf(a: Actor): number {
    if (a.frameOverride !== undefined) return a.frameOverride;
    if (a.kind === 'chest') return flag('chest:' + a.id) ? 1 : 0;
    if (a.kind === 'obj') {
      const def = a.def as ObjDef;
      const sp = def.sprite;
      if (sp === 'altarLit') return 1;
      if (sp === 'spring' || sp === 'cat' || sp === 'sparkle' || sp === 'barrier') return Math.floor(this.t * 2) % 2;
      if (sp === 'seal') return flag(def.id) ? 1 : 0;
      if (sp === 'lighthouse') return flag('lighthouseLit') ? 1 + (Math.floor(this.t * 1.2) % 2) : 0;
      if (sp.startsWith('char:') && a.sheet && a.sheet.count >= 10) {
        return a.dir === 'down' ? 0 : a.dir === 'up' ? 3 : a.dir === 'left' ? 6 : 8;
      }
      return 0;
    }
    if (a.kind === 'sign' || !a.sheet || a.sheet.count < 10) return 0;
    const first = a.moving && a.moveT < 0.5;
    switch (a.dir) {
      case 'down': return first ? (a.stepAlt ? 1 : 2) : 0;
      case 'up': return first ? (a.stepAlt ? 4 : 5) : 3;
      case 'left': return first ? 7 : 6;
      case 'right': return first ? 9 : 8;
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    const g = this.game;
    const cx = g.snap(this.cam.x);
    const cy = g.snap(this.cam.y);
    // 맵
    const frame = this.frames[this.waterFrame];
    const sx = cx / 2;
    const sy = cy / 2;
    ctx.drawImage(frame, sx, sy, W / 2, H / 2, 0, 0, W, H);
    // 액터 (y 정렬)
    const list = [...this.actors, this.player, ...this.followers];
    list.sort((a, b) => a.py + a.h * TS - (b.py + b.h * TS) || (a.kind === 'follower' ? -1 : 0));
    for (const a of list) {
      if (a.hidden || !a.sheet) continue;
      const x = g.snap(a.px - cx);
      const y = g.snap(a.py - cy);
      if (x < -TS * 3 || y < -TS * 3 || x > W + TS || y > H + TS * 2) continue;
      const footX = x + (a.w * TS) / 2;
      const footY = y + a.h * TS;
      const isMon = a.kind === 'obj' && (a.def as ObjDef).sprite.startsWith('mon:');
      if (a.kind === 'player' || a.kind === 'npc' || a.kind === 'follower' || isMon || (a.kind === 'obj' && (a.def as ObjDef).sprite.startsWith('char:'))) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(footX, footY - 3, isMon ? (a.sheet.fw * (a.scale ?? 1)) / 3 : 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const bob = a.float ? Math.sin(this.t * 2.5 + a.x) * 3 - 4 : 0;
      drawFrame(ctx, a.sheet, this.frameOf(a), footX, footY + bob, { scale: a.scale ?? 2, anchor: 'bottom', alpha: a.alpha });
    }
    // 분위기 조명
    const theme = this.map.theme;
    if (theme === 'cave' || theme === 'depths') {
      const px = this.player.px - cx + TS / 2;
      const py = this.player.py - cy + TS / 2;
      const r = theme === 'depths' ? 210 : 260;
      const gr = ctx.createRadialGradient(px, py, 50, px, py, r);
      gr.addColorStop(0, 'rgba(6,3,14,0)');
      gr.addColorStop(1, theme === 'depths' ? 'rgba(8,2,14,0.78)' : 'rgba(6,4,16,0.62)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    } else if (theme === 'forest') {
      const gr = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 420);
      gr.addColorStop(0, 'rgba(10,30,20,0)');
      gr.addColorStop(1, 'rgba(10,30,20,0.45)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    } else if (theme === 'village' && !flag('umbraDown')) {
      ctx.fillStyle = 'rgba(30,40,90,0.16)';
      ctx.fillRect(0, 0, W, H);
    } else if ((theme === 'lake' && !flag('lighthouseLit')) || theme === 'marsh') {
      // 안개
      const dense = theme === 'marsh' ? 0.2 : 0.26;
      ctx.fillStyle = `rgba(200,210,215,${dense})`;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 5; i++) {
        const yy = ((i * 113 + this.t * 9) % (H + 80)) - 40;
        const xx = ((i * 197 - this.t * (14 + i * 3)) % (W + 300)) + W;
        ctx.fillStyle = 'rgba(230,236,240,0.12)';
        ctx.beginPath();
        ctx.ellipse((xx % (W + 300)) - 150, yy, 180, 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'temple') {
      const px = this.player.px - cx + TS / 2;
      const py = this.player.py - cy + TS / 2;
      const gr = ctx.createRadialGradient(px, py, 90, px, py, 380);
      gr.addColorStop(0, 'rgba(20,30,70,0)');
      gr.addColorStop(1, 'rgba(20,30,70,0.4)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.poisonFlash.a > 0) {
      ctx.fillStyle = `rgba(150,40,180,${this.poisonFlash.a})`;
      ctx.fillRect(0, 0, W, H);
    }
    // 지역 이름
    if (this.banner.a > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.banner.a;
      const bw = 220;
      panel(ctx, W / 2 - bw / 2, 18, bw, 44);
      text(ctx, this.banner.text, W / 2, 30, { size: 19, align: 'center', color: UI.gold });
      ctx.restore();
    }
    // 첫 화면 조작 힌트
    if (!this.busy && this.hintT < 12 && G.d.steps < 40 && this.map.id === 'village') {
      const a = Math.min(1, (12 - this.hintT) / 1.5);
      const touch = window.matchMedia?.('(pointer: coarse)').matches;
      const hint = touch ? L('이동: 십자 패드 · 대화/조사: A · 메뉴: B', 'Move: D-pad · Talk/Examine: A · Menu: B') : L('이동: 방향키 · 조사/대화: Z · 메뉴: X', 'Move: arrows · Talk/Examine: Z · Menu: X');
      text(ctx, hint, W / 2, H - 26, { size: 14, align: 'center', alpha: a, color: UI.text });
    }
    // 지금 목표: 왼쪽 위 한 줄 + 갈 곳을 가리키는 화살표 (지역 이름 패널보다 위에 그린다)
    // 목표 표시와 화살표는 튜토리얼(고목 수호자까지)에서만. 그 뒤로는 메뉴의 「퀘스트」에서 확인
    if (!this.busy && !flag('treantDown')) this.drawObjective(ctx, cx, cy);
    if (this.toastMsg.a > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.toastMsg.a;
      panel(ctx, 60, H - 70, W - 120, 40);
      text(ctx, this.toastMsg.text, W / 2, H - 59, { size: 15, align: 'center', color: '#e0b6ff' });
      ctx.restore();
    }
    if (this.chapter.a > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.chapter.a;
      ctx.fillStyle = 'rgba(6,8,14,0.72)';
      ctx.fillRect(0, H / 2 - 64, W, 128);
      ctx.fillStyle = UI.gold;
      ctx.fillRect(W / 2 - 150, H / 2 - 40, 300, 1);
      ctx.fillRect(W / 2 - 150, H / 2 + 40, 300, 1);
      text(ctx, this.chapter.title, W / 2, H / 2 - 30, { size: 15, align: 'center', color: UI.dim });
      text(ctx, this.chapter.sub, W / 2, H / 2 - 6, { size: 26, align: 'center', color: UI.gold });
      ctx.restore();
    }
    if (this.curtain.a > 0.001) {
      ctx.fillStyle = `rgba(4,8,10,${this.curtain.a})`;
      ctx.fillRect(0, 0, W, H);
    }
    this.dialog.render(ctx, this.t);
  }

  private drawObjective(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    const ob = mainObjective();
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 4);
    // 왼쪽 위 목표 (지역 이름이 뜨는 동안은 비켜 준다)
    if (this.banner.a < 0.05) {
      const label = '▶ ' + ob.short;
      setFont(ctx, 14);
      const w = Math.ceil(ctx.measureText(label).width) + 20;
      ctx.fillStyle = 'rgba(6,14,16,0.72)';
      ctx.fillRect(8, 8, w, 26);
      ctx.fillStyle = 'rgba(255,207,90,0.55)';
      ctx.fillRect(8, 8, 2, 26);
      text(ctx, label, 18, 13, { size: 14, color: UI.gold });
    }
    const mk = ob.marks[this.map.id];
    if (!mk) return;
    const x = mk[0] * TS + TS / 2 - cx;
    const y = mk[1] * TS - cy;
    const m = 26;
    const inView = x > m && x < W - m && y > m + 30 && y < H - m;
    ctx.save();
    ctx.lineJoin = 'round';
    if (inView) {
      // 목표 위에서 통통 튀는 아래 화살표
      const by = y - 6 - Math.abs(Math.sin(this.t * 3.2)) * 10;
      this.arrow(ctx, x, by, Math.PI / 2, 0.8 + 0.2 * pulse);
    } else {
      // 화면 가장자리에서 목표 쪽을 가리키는 화살표
      const ox = W / 2;
      const oy = H / 2;
      const dx = x - ox;
      const dy = y - oy;
      // 위쪽은 목표 글자 줄(높이 34)을 피한다
      const k = Math.min((W / 2 - m) / Math.max(1, Math.abs(dx)), (dy < 0 ? H / 2 - 56 : H / 2 - m) / Math.max(1, Math.abs(dy)));
      this.arrow(ctx, ox + dx * k, oy + dy * k, Math.atan2(dy, dx), 0.55 + 0.45 * pulse);
    }
    ctx.restore();
  }

  /** 끝이 (x, y)를 향하는 금색 화살표 */
  private arrow(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, alpha: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-22, -15);
    ctx.lineTo(-15, 0);
    ctx.lineTo(-22, 15);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#2a1a08';
    ctx.stroke();
    ctx.fillStyle = '#ffcf5a';
    ctx.fill();
    ctx.restore();
  }

  /** 체력 비율 (이벤트용) */
  partyHpRatio() {
    const tot = G.d.party.reduce((s, m) => s + stats(m).maxHp, 0);
    return G.d.party.reduce((s, m) => s + m.hp, 0) / tot;
  }
}
