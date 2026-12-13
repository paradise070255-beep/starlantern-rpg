// 아이템 & 장비 데이터
import type { MemberId } from './party';
import type { Element } from './skills';
import { L } from '../../engine/i18n';

export type ItemKind = 'use' | 'weapon' | 'armor' | 'acc' | 'key';
export type EquipSlot = 'weapon' | 'armor' | 'acc';
export type UseEffect =
  | { type: 'heal'; amount: number }
  | { type: 'mp'; amount: number }
  | { type: 'cure' }
  | { type: 'revive'; ratio: number }
  | { type: 'full' }
  | { type: 'escape' }
  | { type: 'return' }
  | { type: 'bomb'; amount: number; element: Element };

/** 장비의 특수 효과 */
export interface EquipFx {
  crit?: number;
  regen?: number;
  mpRegen?: number;
  poisonImmune?: boolean;
  sleepImmune?: boolean;
  goldUp?: number;
  expUp?: number;
}

export type IconKind =
  | 'herb' | 'potion' | 'hipotion' | 'flower' | 'leaf' | 'feather' | 'dew' | 'smoke' | 'wing' | 'bomb'
  | 'sword' | 'staff' | 'axe' | 'bow' | 'armor' | 'robe' | 'vest'
  | 'ring' | 'amulet' | 'charm' | 'clover' | 'coin' | 'lens'
  | 'letter' | 'pendant' | 'mushroom' | 'ore' | 'gem';

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  kind: ItemKind;
  price: number;
  effect?: UseEffect;
  /** 전투 중 사용 가능 */
  battle?: boolean;
  /** 필드(메뉴)에서 사용 가능 */
  field?: boolean;
  atk?: number;
  def?: number;
  mag?: number;
  spd?: number;
  hp?: number;
  mp?: number;
  /** 무기 속성 (일반 공격에 적용) */
  element?: Element;
  fx?: EquipFx;
  who?: MemberId[];
  icon: IconKind;
}

const I = (d: ItemDef) => d;
const ALL: MemberId[] = ['aren', 'sera', 'bram', 'rina'];
const HEAVY: MemberId[] = ['aren', 'bram'];

export const ITEMS: Record<string, ItemDef> = {
  // ───────── 소비 ─────────
  herb: I({ id: 'herb', name: L('약초', 'Herb'), desc: L('HP를 35 회복한다.', 'Restores 35 HP.'), kind: 'use', price: 8, effect: { type: 'heal', amount: 35 }, battle: true, field: true, icon: 'herb' }),
  potion: I({ id: 'potion', name: L('회복 물약', 'Potion'), desc: L('HP를 100 회복한다.', 'Restores 100 HP.'), kind: 'use', price: 30, effect: { type: 'heal', amount: 100 }, battle: true, field: true, icon: 'potion' }),
  hi_potion: I({ id: 'hi_potion', name: L('고급 물약', 'Hi-Potion'), desc: L('HP를 260 회복한다.', 'Restores 260 HP.'), kind: 'use', price: 95, effect: { type: 'heal', amount: 260 }, battle: true, field: true, icon: 'hipotion' }),
  manaflower: I({ id: 'manaflower', name: L('마나꽃', 'Mana Flower'), desc: L('MP를 20 회복한다.', 'Restores 20 MP.'), kind: 'use', price: 18, effect: { type: 'mp', amount: 20 }, battle: true, field: true, icon: 'flower' }),
  mana_dew: I({ id: 'mana_dew', name: L('마나 이슬', 'Mana Dew'), desc: L('MP를 60 회복한다.', 'Restores 60 MP.'), kind: 'use', price: 70, effect: { type: 'mp', amount: 60 }, battle: true, field: true, icon: 'dew' }),
  antidote: I({ id: 'antidote', name: L('해독초', 'Antidote'), desc: L('독과 잠을 깨끗이 없앤다.', 'Cures poison and sleep.'), kind: 'use', price: 6, effect: { type: 'cure' }, battle: true, field: true, icon: 'leaf' }),
  feather: I({ id: 'feather', name: L('생명의 깃털', 'Phoenix Feather'), desc: L('쓰러진 동료를 HP 절반으로 되살린다.', 'Revives a fallen ally with half HP.'), kind: 'use', price: 60, effect: { type: 'revive', ratio: 0.5 }, battle: true, field: true, icon: 'feather' }),
  stardew: I({ id: 'stardew', name: L('별이슬', 'Stardew'), desc: L('HP와 MP를 모두 회복한다. 상점에서는 거의 팔지 않는다.', 'Fully restores HP and MP. Almost never sold in shops.'), kind: 'use', price: 0, effect: { type: 'full' }, battle: true, field: true, icon: 'dew' }),
  smoke: I({ id: 'smoke', name: L('연막탄', 'Smoke Bomb'), desc: L('전투에서 반드시 도망친다. (보스 제외)', 'Guarantees escape from battle. (Not bosses)'), kind: 'use', price: 12, effect: { type: 'escape' }, battle: true, icon: 'smoke' }),
  wing: I({ id: 'wing', name: L('귀환의 날개', 'Return Wing'), desc: L('가 본 마을 중 한 곳을 골라 순식간에 돌아간다. (필드 전용)', 'Instantly return to a town you have visited. (Field only)'), kind: 'use', price: 25, effect: { type: 'return' }, field: true, icon: 'wing' }),
  fire_bomb: I({ id: 'fire_bomb', name: L('화염 폭탄', 'Fire Bomb'), desc: L('모든 적에게 불 속성 피해를 80 준다.', 'Deals 80 fire damage to all enemies.'), kind: 'use', price: 45, effect: { type: 'bomb', amount: 80, element: 'fire' }, battle: true, icon: 'bomb' }),

  // ───────── 무기: 아렌 (검) ─────────
  wood_sword: I({ id: 'wood_sword', name: L('나무검', 'Wooden Sword'), desc: L('훈련용 나무검.', 'A wooden practice sword.'), kind: 'weapon', price: 10, atk: 2, who: ['aren'], icon: 'sword' }),
  bronze_sword: I({ id: 'bronze_sword', name: L('청동검', 'Bronze Sword'), desc: L('가볍고 다루기 쉬운 검.', 'A light, easy-to-handle sword.'), kind: 'weapon', price: 60, atk: 6, who: ['aren'], icon: 'sword' }),
  iron_sword: I({ id: 'iron_sword', name: L('철검', 'Iron Sword'), desc: L('대장장이가 정성껏 벼린 검.', 'A sword carefully forged by the smith.'), kind: 'weapon', price: 180, atk: 12, who: ['aren'], icon: 'sword' }),
  crystal_sword: I({ id: 'crystal_sword', name: L('수정검', 'Crystal Sword'), desc: L('수정 원석을 녹여 만든 돌쇠의 걸작. 마력도 조금 오른다.', 'Dolsoe\'s masterpiece, forged from crystal ore. Also raises magic a little.'), kind: 'weapon', price: 0, atk: 17, mag: 3, who: ['aren'], icon: 'sword' }),
  silver_sword: I({ id: 'silver_sword', name: L('은빛검', 'Silver Sword'), desc: L('달빛처럼 빛나는 날카로운 검.', 'A keen blade that gleams like moonlight.'), kind: 'weapon', price: 520, atk: 21, who: ['aren'], icon: 'sword' }),
  flame_sword: I({ id: 'flame_sword', name: L('화염검', 'Flame Sword'), desc: L('칼날에 불꽃이 깃든 검. 일반 공격이 불 속성이 된다.', 'A blade wreathed in fire. Normal attacks become fire element.'), kind: 'weapon', price: 980, atk: 25, element: 'fire', who: ['aren'], icon: 'sword' }),
  star_blade: I({ id: 'star_blade', name: L('별조각 검', 'Starshard Sword'), desc: L('별의 파편으로 만든 전설의 검. 빠르기도 오른다.', 'A legendary sword made from a fallen star. Also raises speed.'), kind: 'weapon', price: 0, atk: 30, spd: 3, who: ['aren'], icon: 'sword' }),
  dawn_blade: I({ id: 'dawn_blade', name: L('새벽검', 'Dawn Blade'), desc: L('첫 수호기사가 지녔다는 검. 일반 공격이 빛 속성이 된다.', 'The sword of the first Guardian Knight. Normal attacks become holy element.'), kind: 'weapon', price: 0, atk: 37, spd: 2, element: 'holy', who: ['aren'], icon: 'sword' }),

  // ───────── 무기: 세라 (지팡이) ─────────
  apprentice_staff: I({ id: 'apprentice_staff', name: L('견습 지팡이', 'Apprentice Staff'), desc: L('마법 학교의 졸업 기념 지팡이.', 'A graduation gift from the magic academy.'), kind: 'weapon', price: 12, atk: 1, mag: 3, who: ['sera'], icon: 'staff' }),
  oak_staff: I({ id: 'oak_staff', name: L('참나무 지팡이', 'Oak Staff'), desc: L('마력이 깃든 오래된 참나무.', 'Old oak steeped in magic.'), kind: 'weapon', price: 150, atk: 3, mag: 8, who: ['sera'], icon: 'staff' }),
  moon_staff: I({ id: 'moon_staff', name: L('월광 지팡이', 'Moonlight Staff'), desc: L('달의 힘을 모으는 지팡이.', 'A staff that gathers the power of the moon.'), kind: 'weapon', price: 400, atk: 5, mag: 14, who: ['sera'], icon: 'staff' }),
  coral_staff: I({ id: 'coral_staff', name: L('산호 지팡이', 'Coral Staff'), desc: L('호수 깊은 곳의 산호로 깎은 지팡이. 최대 MP도 오른다.', 'Carved from coral deep in the lake. Also raises max MP.'), kind: 'weapon', price: 760, atk: 6, mag: 19, mp: 10, who: ['sera'], icon: 'staff' }),
  star_staff: I({ id: 'star_staff', name: L('별의 지팡이', 'Star Staff'), desc: L('별빛 신전에 잠들어 있던 지팡이.', 'A staff that slept in the Star Temple.'), kind: 'weapon', price: 0, atk: 8, mag: 25, mp: 15, who: ['sera'], icon: 'staff' }),
  sage_staff: I({ id: 'sage_staff', name: L('현자의 지팡이', 'Sage\'s Staff'), desc: L('전설의 대현자가 쓰던 지팡이. 싸울수록 MP가 차오른다.', 'Wielded by a legendary archsage. Restores MP as you fight.'), kind: 'weapon', price: 0, atk: 10, mag: 31, fx: { mpRegen: 3 }, who: ['sera'], icon: 'staff' }),

  // ───────── 무기: 브람 (도끼·망치) ─────────
  pickaxe: I({ id: 'pickaxe', name: L('낡은 곡괭이', 'Old Pickaxe'), desc: L('브람이 수십 년 써 온 곡괭이. 손에 익어 꽤 아프다.', 'Bram\'s pickaxe of many decades. It hits harder than it looks.'), kind: 'weapon', price: 40, atk: 10, who: ['bram'], icon: 'axe' }),
  battle_axe: I({ id: 'battle_axe', name: L('전투 도끼', 'Battle Axe'), desc: L('양날이 묵직한 도끼.', 'A heavy double-bladed axe.'), kind: 'weapon', price: 330, atk: 16, who: ['bram'], icon: 'axe' }),
  steel_hammer: I({ id: 'steel_hammer', name: L('강철 망치', 'Steel Hammer'), desc: L('강철 덩어리를 그대로 박아 넣은 망치.', 'A hammer with a solid lump of steel for a head.'), kind: 'weapon', price: 680, atk: 22, def: 2, who: ['bram'], icon: 'axe' }),
  earth_hammer: I({ id: 'earth_hammer', name: L('대지의 망치', 'Earth Hammer'), desc: L('휘두르면 땅이 울린다. 방어력도 오른다.', 'The ground shakes when it swings. Also raises defense.'), kind: 'weapon', price: 0, atk: 29, def: 4, who: ['bram'], icon: 'axe' }),
  titan_axe: I({ id: 'titan_axe', name: L('거인의 도끼', 'Titan Axe'), desc: L('거인족이 썼다는 거대한 도끼. 최대 HP도 오른다.', 'A huge axe said to belong to giants. Also raises max HP.'), kind: 'weapon', price: 0, atk: 35, hp: 40, who: ['bram'], icon: 'axe' }),

  // ───────── 무기: 리나 (활) ─────────
  short_bow: I({ id: 'short_bow', name: L('단궁', 'Short Bow'), desc: L('손에 익은 사냥용 단궁.', 'A trusty hunting bow.'), kind: 'weapon', price: 50, atk: 9, who: ['rina'], icon: 'bow' }),
  hunter_bow: I({ id: 'hunter_bow', name: L('사냥꾼의 활', 'Hunter\'s Bow'), desc: L('시위가 팽팽한 장궁.', 'A longbow with a taut string.'), kind: 'weapon', price: 380, atk: 15, spd: 1, who: ['rina'], icon: 'bow' }),
  silver_bow: I({ id: 'silver_bow', name: L('은빛 활', 'Silver Bow'), desc: L('은으로 장식한 우아한 활.', 'An elegant bow inlaid with silver.'), kind: 'weapon', price: 720, atk: 21, spd: 2, who: ['rina'], icon: 'bow' }),
  wind_bow: I({ id: 'wind_bow', name: L('바람의 활', 'Wind Bow'), desc: L('바람의 정령이 깃든 활. 빠르기가 크게 오른다.', 'Home to a wind spirit. Greatly raises speed.'), kind: 'weapon', price: 0, atk: 27, spd: 5, who: ['rina'], icon: 'bow' }),
  star_bow: I({ id: 'star_bow', name: L('유성궁', 'Meteor Bow'), desc: L('쏘는 순간 별똥별처럼 빛나는 활. 회심률이 오른다.', 'Flashes like a shooting star when fired. Raises critical rate.'), kind: 'weapon', price: 0, atk: 33, spd: 3, fx: { crit: 0.08 }, who: ['rina'], icon: 'bow' }),

  // ───────── 방어구 ─────────
  cloth: I({ id: 'cloth', name: L('천옷', 'Cloth Tunic'), desc: L('평범한 여행용 옷.', 'Plain traveling clothes.'), kind: 'armor', price: 6, def: 1, who: ALL, icon: 'vest' }),
  leather: I({ id: 'leather', name: L('가죽갑옷', 'Leather Armor'), desc: L('질긴 가죽으로 만든 갑옷.', 'Armor made of tough leather.'), kind: 'armor', price: 50, def: 4, who: HEAVY, icon: 'armor' }),
  chainmail: I({ id: 'chainmail', name: L('사슬갑옷', 'Chainmail'), desc: L('쇠고리를 엮은 튼튼한 갑옷.', 'Sturdy armor of linked iron rings.'), kind: 'armor', price: 170, def: 9, who: HEAVY, icon: 'armor' }),
  steel_armor: I({ id: 'steel_armor', name: L('강철갑옷', 'Steel Armor'), desc: L('무겁지만 믿음직한 갑옷.', 'Heavy but dependable armor.'), kind: 'armor', price: 420, def: 15, who: HEAVY, icon: 'armor' }),
  mithril_armor: I({ id: 'mithril_armor', name: L('미스릴 갑옷', 'Mithril Armor'), desc: L('가볍고 단단한 은빛 금속 갑옷.', 'Light, hard armor of silvery metal.'), kind: 'armor', price: 1100, def: 21, spd: 1, who: HEAVY, icon: 'armor' }),
  guardian_armor: I({ id: 'guardian_armor', name: L('수호자의 갑옷', 'Guardian Armor'), desc: L('옛 별의 수호자들이 입었던 갑옷. 최대 HP도 오른다.', 'Worn by the star guardians of old. Also raises max HP.'), kind: 'armor', price: 0, def: 28, hp: 30, who: HEAVY, icon: 'armor' }),
  travel_robe: I({ id: 'travel_robe', name: L('여행자 로브', 'Traveler\'s Robe'), desc: L('바람을 막아 주는 로브.', 'A robe that keeps out the wind.'), kind: 'armor', price: 20, def: 3, who: ['sera', 'rina'], icon: 'robe' }),
  mage_robe: I({ id: 'mage_robe', name: L('마법사 로브', 'Mage Robe'), desc: L('마력을 높여 주는 로브.', 'A robe that boosts magic.'), kind: 'armor', price: 160, def: 7, mag: 3, who: ['sera'], icon: 'robe' }),
  crystal_robe: I({ id: 'crystal_robe', name: L('수정 로브', 'Crystal Robe'), desc: L('수정 실로 짠 로브. 상점에서는 팔지 않는다.', 'Woven from crystal thread. Not sold in shops.'), kind: 'armor', price: 0, def: 11, mag: 6, who: ['sera'], icon: 'robe' }),
  sage_robe: I({ id: 'sage_robe', name: L('현자의 로브', 'Sage\'s Robe'), desc: L('별자리가 수놓인 로브.', 'A robe embroidered with constellations.'), kind: 'armor', price: 900, def: 16, mag: 9, who: ['sera'], icon: 'robe' }),
  star_robe: I({ id: 'star_robe', name: L('별빛 로브', 'Starlight Robe'), desc: L('밤하늘을 그대로 옮긴 듯한 로브.', 'A robe like a piece of the night sky.'), kind: 'armor', price: 0, def: 21, mag: 12, mp: 15, who: ['sera'], icon: 'robe' }),
  hunter_vest: I({ id: 'hunter_vest', name: L('사냥꾼 조끼', 'Hunter\'s Vest'), desc: L('움직이기 편한 가죽 조끼.', 'A leather vest that\'s easy to move in.'), kind: 'armor', price: 120, def: 6, spd: 2, who: ['rina'], icon: 'vest' }),
  shadow_cloak: I({ id: 'shadow_cloak', name: L('그림자 망토', 'Shadow Cloak'), desc: L('어둠에 녹아드는 망토.', 'A cloak that melts into darkness.'), kind: 'armor', price: 640, def: 13, spd: 4, who: ['rina'], icon: 'vest' }),
  wind_cloak: I({ id: 'wind_cloak', name: L('질풍의 망토', 'Gale Cloak'), desc: L('바람처럼 가벼운 망토.', 'A cloak as light as the wind.'), kind: 'armor', price: 0, def: 19, spd: 6, who: ['rina'], icon: 'vest' }),

  // ───────── 장신구 ─────────
  clover: I({ id: 'clover', name: L('행운의 클로버', 'Lucky Clover'), desc: L('네잎클로버를 수정에 가둔 부적. 회심률 +8%', 'A four-leaf clover sealed in crystal. Critical rate +8%'), kind: 'acc', price: 420, fx: { crit: 0.08 }, who: ALL, icon: 'clover' }),
  antidote_charm: I({ id: 'antidote_charm', name: L('해독 부적', 'Antidote Charm'), desc: L('독에 걸리지 않게 된다.', 'Prevents poison.'), kind: 'acc', price: 0, fx: { poisonImmune: true }, who: ALL, icon: 'charm' }),
  power_band: I({ id: 'power_band', name: L('힘의 팔찌', 'Power Band'), desc: L('공격력 +6', 'Attack +6'), kind: 'acc', price: 450, atk: 6, who: ALL, icon: 'ring' }),
  guard_brooch: I({ id: 'guard_brooch', name: L('수호의 브로치', 'Guard Brooch'), desc: L('방어력 +7', 'Defense +7'), kind: 'acc', price: 450, def: 7, who: ALL, icon: 'amulet' }),
  wind_charm: I({ id: 'wind_charm', name: L('바람 깃털 장식', 'Wind Feather'), desc: L('빠르기 +7', 'Speed +7'), kind: 'acc', price: 0, spd: 7, who: ALL, icon: 'feather' }),
  mana_pendant: I({ id: 'mana_pendant', name: L('마나 펜던트', 'Mana Pendant'), desc: L('마력 +4. 매 턴 MP가 3씩 회복된다.', 'Magic +4. Restores 3 MP every turn.'), kind: 'acc', price: 600, mag: 4, fx: { mpRegen: 3 }, who: ALL, icon: 'amulet' }),
  life_ring: I({ id: 'life_ring', name: L('생명의 반지', 'Ring of Life'), desc: L('매 턴 최대 HP의 6%씩 회복된다.', 'Restores 6% of max HP every turn.'), kind: 'acc', price: 0, fx: { regen: 0.06 }, who: ALL, icon: 'ring' }),
  awake_charm: I({ id: 'awake_charm', name: L('각성의 방울', 'Wakeful Bell'), desc: L('잠들지 않게 된다. 빠르기 +2', 'Prevents sleep. Speed +2'), kind: 'acc', price: 0, spd: 2, fx: { sleepImmune: true }, who: ALL, icon: 'charm' }),
  merchant_coin: I({ id: 'merchant_coin', name: L('상인의 금화', 'Merchant\'s Coin'), desc: L('장착하면 전투에서 얻는 골드가 50% 늘어난다.', 'Gold earned from battles +50%.'), kind: 'acc', price: 0, fx: { goldUp: 0.5 }, who: ALL, icon: 'coin' }),
  scholar_lens: I({ id: 'scholar_lens', name: L('학자의 외알안경', 'Scholar\'s Monocle'), desc: L('장착한 사람이 얻는 경험치가 30% 늘어난다.', 'The wearer gains 30% more EXP.'), kind: 'acc', price: 800, fx: { expUp: 0.3 }, who: ALL, icon: 'lens' }),
  star_necklace: I({ id: 'star_necklace', name: L('별빛 목걸이', 'Starlight Necklace'), desc: L('모든 능력치 +4, 최대 HP +20. 현상금 사냥의 증표.', 'All stats +4, max HP +20. Proof of a master bounty hunter.'), kind: 'acc', price: 0, atk: 4, def: 4, mag: 4, spd: 4, hp: 20, who: ALL, icon: 'amulet' }),

  // ───────── 소중한 물건 ─────────
  letter: I({ id: 'letter', name: L('어머니의 편지', 'Mother\'s Letter'), desc: L('수다쟁이 아주머니가 은물결 마을의 아들 한결에게 보내는 편지.', 'A letter from the chatty auntie to her son Hangyeol in Silverwave.'), kind: 'key', price: 0, icon: 'letter' }),
  pendant: I({ id: 'pendant', name: L('낡은 펜던트', 'Old Pendant'), desc: L('브람의 옛 동료 토르가 지니던 펜던트. 안에 가족의 초상이 들어 있다.', 'A pendant that belonged to Bram\'s old partner Tor. It holds a family portrait.'), kind: 'key', price: 0, icon: 'pendant' }),
  moon_mushroom: I({ id: 'moon_mushroom', name: L('달빛 버섯', 'Moonlight Mushroom'), desc: L('어둠 속에서 은은하게 빛나는 버섯. 보리 할머니가 찾고 있다.', 'A mushroom that glows softly in the dark. Granny Bori is looking for these.'), kind: 'key', price: 0, icon: 'mushroom' }),
  crystal_ore: I({ id: 'crystal_ore', name: L('수정 원석', 'Crystal Ore'), desc: L('수정 동굴의 몬스터에게서 얻은 맑은 원석. 대장장이 돌쇠가 탐낸다.', 'Clear ore from the monsters of the Crystal Cave. Dolsoe the smith wants it.'), kind: 'key', price: 0, icon: 'ore' }),
  lighthouse_gem: I({ id: 'lighthouse_gem', name: L('등대 수정', 'Lighthouse Crystal'), desc: L('은물결 등대의 불을 밝히던 커다란 수정.', 'The great crystal that once lit the Silverwave Lighthouse.'), kind: 'key', price: 0, icon: 'gem' }),
};

export const sellPrice = (id: string) => {
  const it = ITEMS[id];
  if (!it || it.kind === 'key') return 0;
  if (it.price === 0) return 120; // 비매품은 고정가
  return Math.floor(it.price / 2);
};

export interface ShopDef {
  title: string;
  base: string[];
  later: string[];
  /** 이 플래그가 서면 later 품목이 추가된다 */
  laterFlag: string;
}

export const SHOPS: Record<string, ShopDef> = {
  items: { title: L('보리 할머니의 잡화점', 'Granny Bori\'s General Store'), base: ['herb', 'antidote', 'manaflower', 'smoke', 'wing', 'feather'], later: ['potion'], laterFlag: 'treantDown' },
  arms: {
    title: L('돌쇠의 대장간', 'Dolsoe\'s Smithy'),
    base: ['bronze_sword', 'leather', 'oak_staff', 'mage_robe'],
    later: ['iron_sword', 'chainmail', 'moon_staff', 'steel_armor'],
    laterFlag: 'treantDown',
  },
  wanderer: { title: L('떠돌이 상인', 'Wandering Merchant'), base: ['herb', 'potion', 'manaflower', 'antidote', 'feather', 'smoke', 'wing', 'mana_pendant'], later: [], laterFlag: '' },
  lake_items: {
    title: L('은물결 잡화점', 'Silverwave General Store'),
    base: ['potion', 'hi_potion', 'manaflower', 'antidote', 'feather', 'smoke', 'wing', 'fire_bomb'],
    later: ['mana_dew'],
    laterFlag: 'toadDown',
  },
  lake_arms: {
    title: L('물결 무기점', 'Ripple Arms'),
    base: ['silver_sword', 'coral_staff', 'battle_axe', 'hunter_bow', 'steel_armor', 'hunter_vest', 'shadow_cloak'],
    later: ['flame_sword', 'steel_hammer', 'silver_bow', 'mithril_armor', 'sage_robe'],
    laterFlag: 'toadDown',
  },
  lake_acc: { title: L('진주 보석상', 'Pearl Jewelers'), base: ['clover', 'power_band', 'guard_brooch', 'scholar_lens'], later: [], laterFlag: '' },
  temple_merchant: {
    title: L('떠돌이 상인 (신전 앞)', 'Wandering Merchant (Temple)'),
    base: ['potion', 'hi_potion', 'mana_dew', 'antidote', 'feather', 'wing', 'fire_bomb'],
    later: [],
    laterFlag: '',
  },
};
