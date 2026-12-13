// 필드 메뉴: 아이템 / 기술 / 장비 / 상태 / 퀘스트 / 기록
import { Scene, W, H } from '../../engine/game';
import { audio } from '../../engine/audio';
import { input, type InputHandler } from '../../engine/input';
import { panel, text, bar, drawFrame, UI, wrap } from '../../engine/draw';
import { formatTime, josa } from '../../engine/util';
import { ART } from '../assets';
import { ITEMS, type EquipSlot } from '../data/items';
import { SKILLS, ELEMENT_NAME } from '../data/skills';
import { HEROES } from '../data/party';
import { QUESTS, mainObjective, type QuestDef } from '../data/quests';
import { G, stats, equipFx, skillsOf, expToNext, inventoryList, itemCount, removeItem, equip, saveGame, memberName, questState, flag, type Member } from '../state';
import { Menu, type MenuItem } from '../ui/menu';
import { TOWNS, type WorldScene } from './world';
import { L, LANG } from '../../engine/i18n';

export interface WarpRequest {
  town: string;
}

const SLOT_NAME: Record<EquipSlot, string> = { weapon: L('무기', 'Weapon'), armor: L('방어구', 'Armor'), acc: L('장신구', 'Accessory') };

export class MenuScene extends Scene {
  opaque = false;
  private t = 0;
  private root!: Menu;
  private sub: Menu | null = null;
  private sub2: Menu | null = null;
  private help = '';
  private detail: Member | null = null;
  private equipPreview: { m: Member; slot: EquipSlot; id: string | null } | null = null;
  private questView: { q: QuestDef | null } | null = null;
  private warp: WarpRequest | null = null;

  constructor(private world: WorldScene, private done: (warp: WarpRequest | null) => void) {
    super();
  }

  enter() {
    this.root = new Menu(
      [L('아이템', 'Items'), L('기술', 'Skills'), L('장비', 'Equip'), L('상태', 'Status'), L('퀘스트', 'Quests'), L('기록', 'Save'), L('닫기', 'Close')].map((label) => ({ label })),
      { x: 16, y: 16, w: 148, itemH: 30, size: 17, keepVisible: true },
    );
    this.loop();
  }

  private async loop() {
    for (;;) {
      this.help = '';
      const c = await this.root.choose();
      if (c === -1 || c === 6) break;
      if (c === 0) {
        await this.items();
        if (this.warp) break;
      } else if (c === 1) await this.skills();
      else if (c === 2) await this.equipment();
      else if (c === 3) await this.status();
      else if (c === 4) await this.quests();
      else if (c === 5) {
        const ok = saveGame();
        this.help = ok ? L('모험을 기록했습니다. 타이틀 화면의 「이어하기」로 불러올 수 있어요.', 'Your adventure has been saved. Load it with "Continue" on the title screen.') : L('이 환경에서는 기록할 수 없는 것 같습니다.', 'Saving doesn\'t seem to be possible here.');
        if (ok) audio.sfx('item');
        await this.pause(1400);
      }
    }
    this.game.remove(this);
    this.done(this.warp);
  }

  private pause(ms: number) {
    return new Promise<void>((res) => {
      const h: InputHandler = { onPress: () => end(), tapConfirms: true };
      const tm = setTimeout(() => end(), ms);
      const end = () => {
        clearTimeout(tm);
        input.remove(h);
        res();
      };
      input.push(h);
    });
  }

  private async pickMember(title: string, filter?: (m: Member) => boolean, start = 0): Promise<Member | null> {
    if (G.d.party.length === 1 && (!filter || filter(G.d.party[0]))) return G.d.party[0];
    const items: MenuItem[] = G.d.party.map((m) => {
      const s = stats(m);
      return { label: memberName(m), right: `HP ${m.hp}/${s.maxHp}  MP ${m.mp}/${s.maxMp}`, disabled: filter ? !filter(m) : false };
    });
    this.sub2 = new Menu(items, { x: 196, y: 130, w: 400, itemH: 32, title, start });
    const c = await this.sub2.choose();
    this.sub2 = null;
    return c < 0 ? null : G.d.party[c];
  }

  // ───────── 아이템 ─────────
  private async items() {
    let start = 0;
    for (;;) {
      const ids = inventoryList();
      if (!ids.length) {
        this.help = L('가진 물건이 없다.', 'You have nothing.');
        await this.pause(1000);
        return;
      }
      const color = (id: string) => (ITEMS[id].kind === 'key' ? UI.gold : ITEMS[id].kind !== 'use' ? UI.blue : undefined);
      this.sub = new Menu(
        ids.map((id) => ({ label: ITEMS[id].name, right: ITEMS[id].kind === 'key' ? L('중요', 'Key') : `×${itemCount(id)}`, icon: ART.icons[ITEMS[id].icon], color: color(id) })),
        { x: 180, y: 16, w: 444, rows: 10, itemH: 30, title: L('아이템', 'Items'), start, onChange: (i) => (this.help = ITEMS[ids[i]].desc) },
      );
      const c = await this.sub.choose();
      this.sub = null;
      if (c < 0) return;
      start = c;
      const it = ITEMS[ids[c]];
      if (it.kind === 'key') {
        this.help = L('소중한 물건이다. 누군가에게 전해 주자.', 'Something precious. Deliver it to its owner.');
        audio.sfx('buzz');
        await this.pause(1000);
        continue;
      }
      if (it.kind !== 'use') {
        this.help = L('장비는 「장비」 메뉴에서 바꿔 낄 수 있다.', 'Change equipment from the Equip menu.');
        audio.sfx('buzz');
        await this.pause(1000);
        continue;
      }
      if (!it.field) {
        this.help = L('전투 중에만 쓸 수 있다.', 'Can only be used in battle.');
        audio.sfx('buzz');
        await this.pause(1000);
        continue;
      }
      const eff = it.effect!;
      if (eff.type === 'return') {
        const towns = Object.entries(TOWNS).filter(([, t]) => !t.flag || flag(t.flag));
        this.sub2 = new Menu(
          towns.map(([, t]) => ({ label: t.name })),
          { x: 196, y: 130, w: 260, itemH: 32, title: L('어디로 돌아갈까?', 'Return where?') },
        );
        const k = await this.sub2.choose();
        this.sub2 = null;
        if (k < 0) continue;
        removeItem(it.id);
        audio.sfx('warp');
        this.warp = { town: towns[k][0] };
        return;
      }
      const m = await this.pickMember(L(`${it.name} — 누구에게?`, `${it.name} — on whom?`), (mm) => (eff.type === 'revive' ? mm.hp <= 0 : mm.hp > 0));
      if (!m) continue;
      const s = stats(m);
      let msg = '';
      if (eff.type === 'heal') {
        const b = m.hp;
        m.hp = Math.min(s.maxHp, m.hp + eff.amount);
        msg = L(`${memberName(m)}의 HP가 ${m.hp - b} 회복되었다.`, `${memberName(m)} recovered ${m.hp - b} HP.`);
      } else if (eff.type === 'mp') {
        const b = m.mp;
        m.mp = Math.min(s.maxMp, m.mp + eff.amount);
        msg = L(`${memberName(m)}의 MP가 ${m.mp - b} 회복되었다.`, `${memberName(m)} recovered ${m.mp - b} MP.`);
      } else if (eff.type === 'cure') {
        msg = m.poison ? L(`${memberName(m)}의 독이 사라졌다.`, `${memberName(m)} is no longer poisoned.`) : L('아무 일도 일어나지 않았다.', 'Nothing happened.');
        m.poison = false;
      } else if (eff.type === 'revive') {
        m.hp = Math.round(s.maxHp * eff.ratio);
        msg = L(`${josa(memberName(m), '이/가')} 다시 일어섰다!`, `${memberName(m)} got back up!`);
      } else if (eff.type === 'full') {
        m.hp = s.maxHp;
        m.mp = s.maxMp;
        msg = L(`${memberName(m)}의 HP와 MP가 모두 회복되었다!`, `${memberName(m)}'s HP and MP were fully restored!`);
      }
      removeItem(it.id);
      audio.sfx('heal');
      this.help = msg;
      await this.pause(1100);
    }
  }

  // ───────── 기술 ─────────
  private async skills() {
    const m = await this.pickMember(L('누구의 기술?', 'Whose skills?'));
    if (!m) return;
    let start = 0;
    for (;;) {
      const ids = skillsOf(m);
      if (!ids.length) {
        this.help = L('아직 익힌 기술이 없다.', 'No skills learned yet.');
        await this.pause(900);
        return;
      }
      this.sub = new Menu(
        ids.map((id) => ({ label: SKILLS[id].name, right: `${SKILLS[id].mp} MP`, color: SKILLS[id].field ? undefined : UI.dim })),
        { x: 180, y: 16, w: 444, rows: 8, itemH: 30, title: L(`${memberName(m)}의 기술 · MP ${m.mp}/${stats(m).maxMp}`, `${memberName(m)}'s skills · MP ${m.mp}/${stats(m).maxMp}`), start, onChange: (i) => (this.help = SKILLS[ids[i]].desc + (SKILLS[ids[i]].field ? '' : L(' (전투 전용)', ' (Battle only)'))) },
      );
      const c = await this.sub.choose();
      this.sub = null;
      if (c < 0) return;
      start = c;
      const sk = SKILLS[ids[c]];
      if (!sk.field) {
        this.help = L('전투 중에만 쓸 수 있는 기술이다.', 'This skill can only be used in battle.');
        audio.sfx('buzz');
        await this.pause(1000);
        continue;
      }
      if (m.mp < sk.mp) {
        this.help = L('MP가 모자란다.', 'Not enough MP.');
        audio.sfx('buzz');
        await this.pause(900);
        continue;
      }
      const ms = stats(m);
      let targets: Member[] = [];
      if (sk.target === 'self') targets = [m];
      else if (sk.target === 'allAllies') targets = G.d.party.filter((p) => p.hp > 0);
      else {
        const t = await this.pickMember(L(`${sk.name} — 누구에게?`, `${sk.name} — on whom?`), (p) => (sk.target === 'deadAlly' ? p.hp <= 0 : p.hp > 0));
        if (!t) continue;
        targets = [t];
      }
      m.mp -= sk.mp;
      const msgs: string[] = [];
      for (const t of targets) {
        const ts = stats(t);
        if (sk.kind === 'heal') {
          const amt = sk.pct ? ts.maxHp * sk.pct + 10 : ms.mag * sk.power + (sk.target === 'allAllies' ? 10 : 12);
          const b = t.hp;
          t.hp = Math.min(ts.maxHp, Math.round(t.hp + amt));
          msgs.push(`${memberName(t)} HP +${t.hp - b}`);
        } else if (sk.kind === 'cure') {
          msgs.push(t.poison ? L(`${memberName(t)}의 독이 사라졌다.`, `${memberName(t)} is no longer poisoned.`) : L('아무 일도 일어나지 않았다.', 'Nothing happened.'));
          t.poison = false;
        } else if (sk.kind === 'revive') {
          t.hp = Math.round(ts.maxHp * sk.power);
          msgs.push(L(`${josa(memberName(t), '이/가')} 다시 일어섰다!`, `${memberName(t)} got back up!`));
        }
      }
      audio.sfx('heal');
      this.help = `${sk.name}! ` + msgs.join(' · ');
      await this.pause(1200);
    }
  }

  // ───────── 장비 ─────────
  private async equipment() {
    let who = 0;
    const m0 = await this.pickMember(L('누구의 장비?', 'Whose equipment?'));
    if (!m0) return;
    who = G.d.party.indexOf(m0);
    const m = G.d.party[who];
    let slotStart = 0;
    for (;;) {
      const nm = (id: string | null) => (id ? ITEMS[id].name : L('(없음)', '(None)'));
      const slots: EquipSlot[] = ['weapon', 'armor', 'acc'];
      this.sub = new Menu(
        slots.map((sl) => ({ label: SLOT_NAME[sl], right: nm(m[sl]) })),
        {
          x: 180, y: 16, w: 444, itemH: 30, title: L(`${memberName(m)}의 장비`, `${memberName(m)}'s equipment`), start: slotStart,
          onChange: (i) => {
            const id = m[slots[i]];
            this.help = id ? ITEMS[id].desc : L('아무것도 장비하지 않았다.', 'Nothing equipped.');
          },
        },
      );
      this.detail = m;
      const c = await this.sub.choose();
      this.sub = null;
      if (c < 0) {
        this.detail = null;
        return;
      }
      slotStart = c;
      const slot = slots[c];
      const cands = inventoryList((id) => ITEMS[id].kind === slot && (!ITEMS[id].who || ITEMS[id].who!.includes(m.id)));
      const list: (string | null)[] = [...cands, null];
      this.sub2 = new Menu(
        list.map((id) => (id ? { label: ITEMS[id].name, icon: ART.icons[ITEMS[id].icon], right: `×${itemCount(id)}` } : { label: L('(벗는다)', '(Remove)') })),
        {
          x: 196, y: 140, w: 300, rows: 6, itemH: 30, title: L(`${SLOT_NAME[slot]} 선택`, `Choose ${SLOT_NAME[slot]}`),
          onChange: (i) => {
            this.equipPreview = { m, slot, id: list[i] };
            this.help = list[i] ? ITEMS[list[i]!].desc : L('장비를 벗는다.', 'Remove the equipment.');
          },
        },
      );
      const k = await this.sub2.choose();
      this.sub2 = null;
      this.equipPreview = null;
      if (k < 0) continue;
      equip(m, slot, list[k]);
      audio.sfx('item');
      this.help = list[k] ? L(`${josa(ITEMS[list[k]!].name, '을/를')} 장착했다.`, `Equipped ${ITEMS[list[k]!].name}.`) : L('장비를 벗었다.', 'Removed the equipment.');
    }
  }

  // ───────── 상태 ─────────
  private async status() {
    let start = 0;
    for (;;) {
      const m = await this.pickMember(L('누구의 상태?', 'Whose status?'), undefined, start);
      if (!m) return;
      start = G.d.party.indexOf(m);
      this.detail = m;
      this.help = HEROES[m.id].bio;
      await this.pause(60000);
      this.detail = null;
      if (G.d.party.length === 1) return;
    }
  }

  // ───────── 퀘스트 ─────────
  private async quests() {
    const active = QUESTS.filter((q) => questState(q.id) === 1);
    const done = QUESTS.filter((q) => questState(q.id) === 2);
    const list: (QuestDef | null)[] = [null, ...active, ...done];
    const main = mainObjective();
    this.questView = { q: null };
    this.sub = new Menu(
      list.map((q) => (q ? { label: (questState(q.id) === 2 ? '✔ ' : '· ') + q.title, color: questState(q.id) === 2 ? UI.dim : undefined, right: L(q.where.split(' ')[0], q.where.split(' → ')[0]) } : { label: '★ ' + main.chapter, color: UI.gold })),
      {
        x: 180, y: 16, w: 444, rows: 6, itemH: 28, title: L(`퀘스트 (진행 ${active.length} · 완료 ${done.length})`, `Quests (Active ${active.length} · Done ${done.length})`),
        onChange: (i) => {
          this.questView = { q: list[i] };
          this.help = list[i] ? L(`의뢰인: ${list[i]!.giver} · ${list[i]!.where}`, `From: ${list[i]!.giver} · ${list[i]!.where}`) : L('이야기의 다음 목적지입니다.', 'Your next story destination.');
        },
      },
    );
    await this.sub.choose();
    this.sub = null;
    this.questView = null;
  }

  update(dt: number) {
    this.t += dt;
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(4,10,12,0.55)';
    ctx.fillRect(0, 0, W, H);
    this.root.render(ctx, this.t);
    // 골드/시간
    panel(ctx, 16, 264, 148, 86);
    text(ctx, L('골드', 'Gold'), 30, 276, { size: 13, color: UI.dim });
    text(ctx, `${G.d.gold} G`, 150, 292, { size: 17, color: UI.gold, align: 'right' });
    text(ctx, L('플레이 시간', 'Play Time'), 30, 314, { size: 13, color: UI.dim });
    text(ctx, formatTime(G.d.time), 150, 330, { size: 15, align: 'right' });
    // 본문
    if (this.questView) this.renderQuest(ctx, this.questView.q);
    else if (this.detail && this.equipPreview) this.renderDetail(ctx, this.detail);
    else if (this.detail && !this.sub2) this.renderDetail(ctx, this.detail);
    else if (!this.sub) this.renderParty(ctx);
    this.sub?.render(ctx, this.t);
    this.sub2?.render(ctx, this.t);
    // 도움말
    panel(ctx, 16, H - 70, W - 32, 56);
    const lines = wrap(ctx, this.help || `${this.world.map.name} — ${mainObjective().goal}`, W - 72, 15);
    lines.slice(0, 2).forEach((ln, i) => text(ctx, ln, 34, H - 58 + i * 21, { size: 15, color: this.help ? UI.text : UI.dim }));
  }

  private renderQuest(ctx: CanvasRenderingContext2D, q: QuestDef | null) {
    const x = 180;
    const y = 16 + 6 * 28 + 24 + 34;
    const h = H - 80 - y;
    panel(ctx, x, y, 444, h);
    if (!q) {
      const m = mainObjective();
      text(ctx, m.chapter, x + 18, y + 14, { size: 17, color: UI.gold });
      wrap(ctx, m.goal, 404, 15).slice(0, 4).forEach((ln, i) => text(ctx, ln, x + 18, y + 42 + i * 21, { size: 15 }));
      return;
    }
    const st = questState(q.id);
    text(ctx, q.title, x + 18, y + 12, { size: 17, color: st === 2 ? UI.green : UI.gold });
    text(ctx, st === 2 ? L('완료', 'Done') : L('진행 중', 'Active'), x + 426, y + 14, { size: 13, align: 'right', color: st === 2 ? UI.green : UI.blue });
    let yy = y + 38;
    for (const ln of wrap(ctx, q.desc, 404, 14).slice(0, 2)) {
      text(ctx, ln, x + 18, yy, { size: 14, color: UI.dim });
      yy += 19;
    }
    yy += 4;
    const goals = st === 2 ? q.goals().map((g) => '✔ ' + g.slice(2)) : q.goals();
    for (const g of goals.slice(0, 4)) {
      text(ctx, g, x + 18, yy, { size: 14, color: g.startsWith('✔') ? UI.green : UI.text });
      yy += 19;
    }
    text(ctx, L(`보상: ${q.reward}`, `Reward: ${q.reward}`), x + 18, y + h - 24, { size: 13, color: UI.gold });
  }

  private renderParty(ctx: CanvasRenderingContext2D) {
    panel(ctx, 180, 16, 444, 334);
    const n = G.d.party.length;
    const rowH = n <= 2 ? 150 : 80;
    G.d.party.forEach((m, i) => {
      const s = stats(m);
      const y = 28 + i * rowH;
      if (n <= 2) {
        drawFrame(ctx, ART.chars[m.id], 0, 230, y + 76, { scale: 4, anchor: 'bottom' });
        text(ctx, memberName(m), 286, y + 10, { size: 20, color: UI.gold });
        text(ctx, `${HEROES[m.id].job} · Lv ${m.level}`, 286, y + 36, { size: 14, color: UI.dim });
        if (m.poison) text(ctx, L('독', 'Poison'), 600, y + 12, { size: 14, color: '#d08aff', align: 'right' });
        if (m.hp <= 0) text(ctx, L('전투불능', 'KO'), 600, y + 12, { size: 14, color: UI.red, align: 'right' });
        text(ctx, 'HP', 286, y + 62, { size: 13, color: UI.dim });
        text(ctx, `${m.hp}/${s.maxHp}`, 600, y + 60, { size: 15, align: 'right' });
        bar(ctx, 316, y + 82, 284, 6, m.hp / s.maxHp, m.hp < s.maxHp * 0.25 ? UI.hpLow : UI.hp);
        text(ctx, 'MP', 286, y + 94, { size: 13, color: UI.dim });
        text(ctx, `${m.mp}/${s.maxMp}`, 600, y + 92, { size: 15, align: 'right' });
        bar(ctx, 316, y + 114, 284, 6, s.maxMp ? m.mp / s.maxMp : 0, UI.mp);
        text(ctx, L(`다음 레벨까지 ${expToNext(m)} EXP`, `Next level: ${expToNext(m)} EXP`), 286, y + 126, { size: 13, color: UI.dim });
      } else {
        drawFrame(ctx, ART.chars[m.id], 0, 218, y + 60, { scale: 3, anchor: 'bottom' });
        text(ctx, memberName(m), 250, y + 6, { size: 17, color: UI.gold });
        text(ctx, `Lv ${m.level}`, 250, y + 30, { size: 13, color: UI.dim });
        text(ctx, HEROES[m.id].job, 250, y + 50, { size: 12, color: UI.dim });
        const tag = m.hp <= 0 ? [L('전투불능', 'KO'), UI.red] : m.poison ? [L('독', 'Poison'), '#d08aff'] : null;
        if (tag) text(ctx, tag[0], 360, y + 8, { size: 13, color: tag[1] });
        text(ctx, 'HP', 400, y + 8, { size: 12, color: UI.dim });
        text(ctx, `${m.hp}/${s.maxHp}`, 606, y + 6, { size: 15, align: 'right' });
        bar(ctx, 424, y + 26, 182, 5, m.hp / s.maxHp, m.hp < s.maxHp * 0.25 ? UI.hpLow : UI.hp);
        text(ctx, 'MP', 400, y + 36, { size: 12, color: UI.dim });
        text(ctx, `${m.mp}/${s.maxMp}`, 606, y + 34, { size: 15, align: 'right' });
        bar(ctx, 424, y + 54, 182, 5, s.maxMp ? m.mp / s.maxMp : 0, UI.mp);
      }
    });
    if (n === 1) text(ctx, L('— 빈 자리 —', '— Empty —'), 400, 250, { size: 14, color: UI.disabled, align: 'center' });
  }

  private renderDetail(ctx: CanvasRenderingContext2D, m: Member) {
    const s = stats(m);
    const x = 180;
    if (this.equipPreview) {
      const prev = stats(m, { [this.equipPreview.slot]: this.equipPreview.id });
      panel(ctx, 504, 140, 120, 210, { title: L('변화', 'Change') });
      const rows: [string, number, number][] = [
        [L('최대HP', 'Max HP'), s.maxHp, prev.maxHp],
        [L('최대MP', 'Max MP'), s.maxMp, prev.maxMp],
        [L('공격', 'Attack'), s.atk, prev.atk],
        [L('방어', 'Defense'), s.def, prev.def],
        [L('마력', 'Magic'), s.mag, prev.mag],
        [L('빠르기', 'Speed'), s.spd, prev.spd],
      ];
      rows.forEach(([n, a, b], i) => {
        const yy = 158 + i * 31;
        text(ctx, n, 516, yy, { size: 12, color: UI.dim });
        const d = b - a;
        text(ctx, `${b}`, 576, yy + 13, { size: 15, align: 'right' });
        text(ctx, d === 0 ? '' : d > 0 ? `▲${d}` : `▼${-d}`, 616, yy + 14, { size: 12, align: 'right', color: d > 0 ? UI.green : UI.red });
      });
      return;
    }
    const y = this.sub ? 136 : 16;
    const h = this.sub ? 214 : 334;
    panel(ctx, x, y, 444, h);
    drawFrame(ctx, ART.chars[m.id], 0, x + 48, y + 84, { scale: 4, anchor: 'bottom' });
    text(ctx, memberName(m), x + 96, y + 18, { size: 20, color: UI.gold });
    text(ctx, `${HEROES[m.id].job} · Lv ${m.level}`, x + 96, y + 44, { size: 14, color: UI.dim });
    text(ctx, L(`다음 레벨까지 ${expToNext(m)} EXP · 누적 ${m.exp}`, `Next level: ${expToNext(m)} EXP · Total ${m.exp}`), x + 96, y + 66, { size: 13, color: UI.dim });
    const st: [string, string][] = [
      ['HP', `${m.hp}/${s.maxHp}`],
      ['MP', `${m.mp}/${s.maxMp}`],
      [L('공격', 'Attack'), String(s.atk)],
      [L('방어', 'Defense'), String(s.def)],
      [L('마력', 'Magic'), String(s.mag)],
      [L('빠르기', 'Speed'), String(s.spd)],
    ];
    st.forEach(([k, v], i) => {
      const cx = x + 24 + (i % 2) * 210;
      const cy = y + 100 + Math.floor(i / 2) * 24;
      text(ctx, k, cx, cy, { size: 14, color: UI.dim });
      text(ctx, v, cx + 180, cy, { size: 15, align: 'right' });
    });
    if (h > 240) {
      const fx = equipFx(m);
      const eq: [string, string | null][] = [
        [L('무기', 'Weapon'), m.weapon],
        [L('방어구', 'Armor'), m.armor],
        [L('장신구', 'Accessory'), m.acc],
      ];
      eq.forEach(([k, id], i) => {
        text(ctx, k, x + 24, y + 182 + i * 23, { size: 14, color: UI.dim });
        text(ctx, id ? ITEMS[id].name : L('(없음)', '(None)'), x + (LANG === 'en' ? 114 : 100), y + 182 + i * 23, { size: 15 });
      });
      const tags: string[] = [];
      if (fx.element) tags.push(L(`${ELEMENT_NAME[fx.element]} 속성 공격`, `${ELEMENT_NAME[fx.element]} attacks`));
      if (fx.crit) tags.push(L(`회심 +${Math.round(fx.crit * 100)}%`, `Crit +${Math.round(fx.crit * 100)}%`));
      if (fx.regen) tags.push(L('턴마다 HP 재생', 'HP regen each turn'));
      if (fx.mpRegen) tags.push(L(`턴마다 MP +${fx.mpRegen}`, `MP +${fx.mpRegen} each turn`));
      if (fx.poisonImmune) tags.push(L('독 무효', 'Poison immune'));
      if (fx.sleepImmune) tags.push(L('수면 무효', 'Sleep immune'));
      if (fx.goldUp) tags.push(L(`골드 +${Math.round(fx.goldUp * 100)}%`, `Gold +${Math.round(fx.goldUp * 100)}%`));
      if (fx.expUp) tags.push(L(`경험치 +${Math.round(fx.expUp * 100)}%`, `EXP +${Math.round(fx.expUp * 100)}%`));
      if (tags.length) text(ctx, tags.join(' · '), x + 24, y + 254, { size: 13, color: UI.blue });
      text(ctx, L('기술', 'Skills'), x + 24, y + 278, { size: 14, color: UI.dim });
      const sk = skillsOf(m).map((id) => SKILLS[id].name.replace(/ /g, '\u00a0')).join(' · ') || L('없음', 'None');
      wrap(ctx, sk, 330, 13).slice(0, 2).forEach((ln, i) => text(ctx, ln, x + (LANG === 'en' ? 114 : 100), y + 278 + i * 19, { size: 13 }));
    }
  }
}
