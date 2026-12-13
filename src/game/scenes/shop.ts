// 상점: 사기 / 팔기 (수량 선택, 장비 비교, 바로 장착)
import { Scene, W, H } from '../../engine/game';
import { audio } from '../../engine/audio';
import { input, type InputHandler } from '../../engine/input';
import { panel, text, UI, wrap, cursor } from '../../engine/draw';
import { josa } from '../../engine/util';
import { ART } from '../assets';
import { ITEMS, SHOPS, sellPrice } from '../data/items';
import { G, stats, addItem, removeItem, itemCount, inventoryList, equip, flag, memberName, slotOfKind } from '../state';
import { HEROES } from '../data/party';
import { Menu } from '../ui/menu';
import { L } from '../../engine/i18n';

export class ShopScene extends Scene {
  opaque = false;
  private t = 0;
  private root!: Menu;
  private sub: Menu | null = null;
  private help = '';
  private qty: { id: string; n: number; price: number; sell: boolean } | null = null;

  constructor(private shopId: string, private done: () => void) {
    super();
  }

  enter() {
    this.root = new Menu([{ label: L('사기', 'Buy') }, { label: L('팔기', 'Sell') }, { label: L('나가기', 'Leave') }], { x: 16, y: 72, w: 140, itemH: 32, size: 17, keepVisible: true });
    this.loop();
  }

  private get stock() {
    const s = SHOPS[this.shopId];
    return [...s.base, ...(s.laterFlag && flag(s.laterFlag) ? s.later : [])];
  }

  private async loop() {
    for (;;) {
      this.help = L('무엇을 하시겠어요?', 'What can I do for you?');
      const c = await this.root.choose();
      if (c < 0 || c === 2) break;
      if (c === 0) await this.buy();
      else await this.sell();
    }
    this.game.remove(this);
    this.done();
  }

  private compare(id: string) {
    const it = ITEMS[id];
    const slot = slotOfKind(it.kind);
    if (!slot) return it.desc;
    const parts: string[] = [];
    for (const m of G.d.party) {
      if (it.who && !it.who.includes(m.id)) continue;
      const a = stats(m);
      const b = stats(m, { [slot]: id });
      const diffs: string[] = [];
      const add = (n: string, x: number, y: number) => {
        if (y !== x) diffs.push(`${n} ${x}→${y}${y > x ? '▲' : '▼'}`);
      };
      add('HP', a.maxHp, b.maxHp);
      add('MP', a.maxMp, b.maxMp);
      add(L('공격', 'ATK'), a.atk, b.atk);
      add(L('방어', 'DEF'), a.def, b.def);
      add(L('마력', 'MAG'), a.mag, b.mag);
      add(L('빠르기', 'SPD'), a.spd, b.spd);
      parts.push(L(`${memberName(m)}: ${diffs.join(', ') || (slot === 'acc' ? '특수 효과' : '변화 없음')}${m[slot] === id ? ' (장착 중)' : ''}`, `${memberName(m)}: ${diffs.join(', ') || (slot === 'acc' ? 'special effect' : 'no change')}${m[slot] === id ? ' (equipped)' : ''}`));
    }
    const all = !it.who || it.who.length >= 4;
    const who = all ? L('모두', 'Everyone') : it.who!.map((w) => HEROES[w].name).join('·') + L(' 전용', ' only');
    const nobody = parts.length === 0 ? L('  (지금 파티에는 장비할 수 있는 동료가 없다)', '  (No one in the party can equip this right now)') : '';
    return `${it.desc} [${who}]  ${parts.join(' / ')}${nobody}`;
  }

  private async buy() {
    let start = 0;
    for (;;) {
      const ids = this.stock;
      this.sub = new Menu(
        ids.map((id) => ({ label: ITEMS[id].name, right: `${ITEMS[id].price} G`, icon: ART.icons[ITEMS[id].icon], disabled: ITEMS[id].price > G.d.gold })),
        { x: 170, y: 72, w: 454, rows: 8, itemH: 30, title: L('사기', 'Buy'), start, onChange: (i) => (this.help = this.compare(ids[i])) },
      );
      const c = await this.sub.choose();
      this.sub = null;
      if (c < 0) return;
      start = c;
      const it = ITEMS[ids[c]];
      const max = Math.min(99, Math.floor(G.d.gold / it.price));
      const n = it.kind === 'use' ? await this.askQty(it.id, it.price, max, false) : 1;
      if (n <= 0) continue;
      G.d.gold -= it.price * n;
      addItem(it.id, n);
      audio.sfx('coin');
      this.help = L(`${n > 1 ? `${it.name} ${n}개를` : josa(it.name, '을/를')} 샀다! 고맙습니다!`, `Bought ${n > 1 ? `${n} × ${it.name}` : it.name}! Thank you!`);
      const slot = slotOfKind(it.kind);
      if (slot) {
        const m = G.d.party.find((p) => (!it.who || it.who.includes(p.id)) && (slot !== 'acc' || !p.acc));
        if (m) {
          const yes = await this.yesNo(L(`지금 ${memberName(m)}에게 장착할까요?`, `Equip it on ${memberName(m)} now?`));
          if (yes) {
            equip(m, slot, it.id);
            audio.sfx('item');
            this.help = L(`${memberName(m)}${josa(memberName(m), '은/는').slice(memberName(m).length)} ${josa(it.name, '을/를')} 장착했다!`, `${memberName(m)} equipped ${it.name}!`);
          }
        }
      }
    }
  }

  private async sell() {
    let start = 0;
    for (;;) {
      const ids = inventoryList((id) => ITEMS[id].kind !== 'key' && sellPrice(id) > 0);
      if (!ids.length) {
        this.help = L('팔 물건이 없다.', 'You have nothing to sell.');
        audio.sfx('buzz');
        return;
      }
      this.sub = new Menu(
        ids.map((id) => ({ label: ITEMS[id].name, right: `${sellPrice(id)} G  ×${itemCount(id)}`, icon: ART.icons[ITEMS[id].icon] })),
        { x: 170, y: 72, w: 454, rows: 8, itemH: 30, title: L('팔기', 'Sell'), start, onChange: (i) => (this.help = L(`${ITEMS[ids[i]].desc} (판매가 ${sellPrice(ids[i])} G)`, `${ITEMS[ids[i]].desc} (Sells for ${sellPrice(ids[i])} G)`)) },
      );
      const c = await this.sub.choose();
      this.sub = null;
      if (c < 0) return;
      start = c;
      const id = ids[c];
      const n = await this.askQty(id, sellPrice(id), itemCount(id), true);
      if (n <= 0) continue;
      removeItem(id, n);
      G.d.gold += sellPrice(id) * n;
      audio.sfx('coin');
      this.help = L(`${ITEMS[id].name} ${n}개를 팔았다.`, `Sold ${n} × ${ITEMS[id].name}.`);
    }
  }

  /** 좌우/상하로 수량 고르기 */
  private askQty(id: string, price: number, max: number, sell: boolean): Promise<number> {
    if (max <= 1) return Promise.resolve(max);
    this.qty = { id, n: 1, price, sell };
    return new Promise((res) => {
      const q = this.qty!;
      const h: InputHandler = {
        onPress: (a) => {
          const prev = q.n;
          if (a === 'right') q.n = Math.min(max, q.n + 1);
          else if (a === 'left') q.n = Math.max(1, q.n - 1);
          else if (a === 'up') q.n = Math.min(max, q.n + 5);
          else if (a === 'down') q.n = Math.max(1, q.n - 5);
          else if (a === 'confirm') {
            audio.sfx('confirm');
            end(q.n);
            return;
          } else if (a === 'cancel') {
            audio.sfx('cancel');
            end(0);
            return;
          }
          if (q.n !== prev) audio.sfx('cursor');
        },
        onTap: (x, y) => {
          if (y < 220 || y > 300) return false;
          if (x < 250) q.n = Math.max(1, q.n - 1);
          else if (x > 390) q.n = Math.min(max, q.n + 1);
          else {
            end(q.n);
            return true;
          }
          audio.sfx('cursor');
          return true;
        },
      };
      const end = (v: number) => {
        input.remove(h);
        this.qty = null;
        res(v);
      };
      input.push(h);
    });
  }

  private async yesNo(q: string) {
    this.help = q;
    this.sub = new Menu([{ label: L('예', 'Yes') }, { label: L('아니요', 'No') }], { x: 470, y: H - 170, w: 140, itemH: 30 });
    const c = await this.sub.choose();
    this.sub = null;
    return c === 0;
  }

  update(dt: number) {
    this.t += dt;
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(4,10,12,0.5)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 16, 14, W - 32, 46);
    text(ctx, SHOPS[this.shopId].title, 34, 27, { size: 18, color: UI.gold });
    text(ctx, L(`소지금 ${G.d.gold} G`, `Gold ${G.d.gold} G`), W - 34, 28, { size: 16, align: 'right' });
    this.root.render(ctx, this.t);
    this.sub?.render(ctx, this.t);
    if (this.qty) {
      const q = this.qty;
      panel(ctx, 200, 210, 240, 96, { title: q.sell ? L('몇 개 팔까요?', 'How many to sell?') : L('몇 개 살까요?', 'How many to buy?'), highlight: true });
      text(ctx, ITEMS[q.id].name, 320, 228, { size: 15, align: 'center', color: UI.dim });
      text(ctx, `◀  ${q.n}  ▶`, 320, 250, { size: 20, align: 'center' });
      text(ctx, L(`${q.sell ? '받을 돈' : '합계'} ${q.price * q.n} G`, `${q.sell ? 'You get' : 'Total'} ${q.price * q.n} G`), 320, 280, { size: 14, align: 'center', color: UI.gold });
      cursor(ctx, 214, 260, this.t);
    }
    panel(ctx, 16, H - 92, W - 32, 78);
    wrap(ctx, this.help, W - 72, 15)
      .slice(0, 3)
      .forEach((ln, i) => text(ctx, ln, 34, H - 78 + i * 21, { size: 15 }));
  }
}
