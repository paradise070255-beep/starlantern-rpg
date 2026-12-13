// 몬스터 & 인카운터 데이터
import type { Element, StatusId } from './skills';
import { L } from '../../engine/i18n';

export interface EnemyAction {
  w: number;
  name?: string; // 없으면 일반 공격
  kind: 'phys' | 'magic' | 'heal' | 'drain' | 'flee' | 'buff';
  power: number;
  target: 'one' | 'all' | 'self' | 'ally';
  element?: Element;
  /** 맞은 대상에게 거는 상태 */
  status?: { id: StatusId; chance: number; turns: number };
  /** 자신에게 거는 강화 */
  buffs?: { id: StatusId; turns: number }[];
  cond?: 'lowHp' | 'phase2';
  /** 예고 메시지. 한 턴 동안 힘을 모은 뒤 다음 턴에 발동한다 */
  charge?: string;
  fx?: string;
}

export interface MonsterDef {
  id: string;
  name: string;
  hp: number;
  atk: number;
  def: number;
  mag: number;
  spd: number;
  exp: number;
  gold: number;
  weak?: Element[];
  resist?: Element[];
  drops?: { item: string; chance: number }[];
  /** 훔칠 수 있는 물건 */
  steal?: string;
  actions: EnemyAction[];
  boss?: boolean;
  /** 체력이 at 비율 아래로 내려가면 2단계 (acts 번 행동) */
  phase?: { at: number; msg: string; acts: number };
  /** 전투 화면 표시 배율 */
  scale: number;
  /** 둥실둥실 떠 있는지 */
  float?: boolean;
}

const atk = (w: number, fx = 'claw'): EnemyAction => ({ w, kind: 'phys', power: 1, target: 'one', fx });
const M = (d: MonsterDef) => d;

export const MONSTERS: Record<string, MonsterDef> = {
  // ───────── 속삭이는 숲 ─────────
  jelly: M({
    id: 'jelly', name: L('젤리방울', 'Jelly Drop'), hp: 10, atk: 7, def: 2, mag: 2, spd: 4, exp: 4, gold: 3, weak: ['fire'], scale: 3, steal: 'herb',
    drops: [{ item: 'herb', chance: 0.12 }],
    actions: [atk(4), { w: 1, name: L('몸통 박치기', 'Body Slam'), kind: 'phys', power: 1.3, target: 'one', fx: 'smash' }],
  }),
  sporecap: M({
    id: 'sporecap', name: L('가시버섯', 'Spikecap'), hp: 18, atk: 9, def: 3, mag: 6, spd: 3, exp: 6, gold: 5, weak: ['fire'], scale: 3, steal: 'antidote',
    drops: [{ item: 'antidote', chance: 0.2 }],
    actions: [atk(3), { w: 2, name: L('독 포자', 'Poison Spores'), kind: 'magic', power: 0.8, target: 'one', status: { id: 'poison', chance: 0.6, turns: 99 }, fx: 'spore' }],
  }),
  wolf: M({
    id: 'wolf', name: L('숲늑대', 'Forest Wolf'), hp: 22, atk: 12, def: 4, mag: 2, spd: 11, exp: 9, gold: 7, weak: ['fire'], scale: 3, steal: 'herb',
    drops: [{ item: 'herb', chance: 0.15 }],
    actions: [atk(3, 'bite'), { w: 1, name: L('물어뜯기', 'Maul'), kind: 'phys', power: 1.3, target: 'one', fx: 'bite' }],
  }),
  treant: M({
    id: 'treant', name: L('고목 수호자', 'Elder Treant'), hp: 240, atk: 21, def: 8, mag: 10, spd: 5, exp: 80, gold: 120, weak: ['fire'], scale: 3, boss: true,
    actions: [
      atk(3, 'smash'),
      { w: 2, name: L('뿌리 조이기', 'Root Bind'), kind: 'phys', power: 1.55, target: 'one', fx: 'smash' },
      { w: 1, name: L('낙엽 폭풍', 'Leaf Storm'), kind: 'magic', power: 1.3, target: 'all', fx: 'leaf' },
      { w: 3, name: L('수액 재생', 'Sap Renewal'), kind: 'heal', power: 32, target: 'self', cond: 'lowHp', fx: 'regen' },
    ],
  }),
  golden_jelly: M({
    id: 'golden_jelly', name: L('황금 젤리', 'Golden Jelly'), hp: 520, atk: 30, def: 100, mag: 20, spd: 24, exp: 500, gold: 1000, weak: ['fire', 'ice'], scale: 3, boss: true, steal: 'merchant_coin',
    actions: [
      atk(3, 'smash'),
      { w: 2, name: L('반짝반짝 섬광', 'Dazzling Flash'), kind: 'magic', power: 0.8, target: 'all', status: { id: 'sleep', chance: 0.25, turns: 2 }, fx: 'sparkle' },
      { w: 1, name: L('도망치기', 'Flee'), kind: 'flee', power: 0, target: 'self' },
    ],
  }),

  // ───────── 수정 동굴 ─────────
  bat: M({
    id: 'bat', name: L('동굴박쥐', 'Cave Bat'), hp: 32, atk: 19, def: 6, mag: 4, spd: 16, exp: 11, gold: 7, weak: ['thunder'], scale: 3, float: true, steal: 'manaflower',
    drops: [{ item: 'manaflower', chance: 0.08 }],
    actions: [atk(3, 'bite'), { w: 1, name: L('흡혈', 'Blood Drain'), kind: 'drain', power: 1.0, target: 'one', fx: 'drain' }],
  }),
  spider: M({
    id: 'spider', name: L('수정거미', 'Crystal Spider'), hp: 46, atk: 22, def: 10, mag: 8, spd: 10, exp: 16, gold: 10, weak: ['fire'], scale: 3, steal: 'antidote',
    drops: [{ item: 'crystal_ore', chance: 0.2 }, { item: 'antidote', chance: 0.25 }],
    actions: [atk(2, 'bite'), { w: 1, name: L('독니', 'Venom Fang'), kind: 'phys', power: 1.1, target: 'one', status: { id: 'poison', chance: 0.7, turns: 99 }, fx: 'bite' }],
  }),
  golem: M({
    id: 'golem', name: L('돌골렘', 'Stone Golem'), hp: 80, atk: 27, def: 22, mag: 2, spd: 3, exp: 26, gold: 16, weak: ['thunder'], resist: ['earth'], scale: 3, steal: 'potion',
    drops: [{ item: 'crystal_ore', chance: 0.3 }, { item: 'potion', chance: 0.15 }],
    actions: [atk(2, 'smash'), { w: 1, name: L('바위 내려찍기', 'Boulder Crush'), kind: 'phys', power: 1.6, target: 'one', fx: 'smash' }],
  }),
  skeleton: M({
    id: 'skeleton', name: L('해골병사', 'Skeleton'), hp: 58, atk: 25, def: 12, mag: 4, spd: 9, exp: 22, gold: 14, weak: ['fire', 'holy'], scale: 3, steal: 'potion',
    drops: [{ item: 'herb', chance: 0.2 }],
    actions: [atk(3), { w: 1, name: L('녹슨 베기', 'Rusty Slash'), kind: 'phys', power: 1.4, target: 'one', fx: 'claw' }],
  }),
  crystal_golem: M({
    id: 'crystal_golem', name: L('수정 골렘', 'Crystal Golem'), hp: 1000, atk: 42, def: 16, mag: 34, spd: 6, exp: 220, gold: 300, weak: ['thunder'], resist: ['earth', 'ice'], scale: 3, boss: true,
    drops: [{ item: 'crystal_ore', chance: 1 }],
    actions: [
      atk(3, 'smash'),
      { w: 2, name: L('바위 내려찍기', 'Boulder Crush'), kind: 'phys', power: 1.6, target: 'one', fx: 'smash' },
      { w: 2, name: L('수정 파편', 'Crystal Shards'), kind: 'magic', power: 1.0, target: 'all', fx: 'shard' },
      { w: 1, name: L('수정 광선', 'Crystal Beam'), kind: 'magic', power: 2.1, target: 'all', charge: L('수정 골렘의 가슴에 빛이 모여든다...!', 'Light gathers in the Crystal Golem\'s chest...!'), fx: 'beam' },
    ],
  }),
  queen_spider: M({
    id: 'queen_spider', name: L('여왕 수정거미', 'Crystal Spider Queen'), hp: 3200, atk: 72, def: 22, mag: 50, spd: 18, exp: 400, gold: 700, weak: ['fire'], scale: 4, boss: true, steal: 'clover',
    actions: [
      atk(2, 'bite'),
      { w: 2, name: L('맹독니', 'Deadly Fang'), kind: 'phys', power: 1.3, target: 'one', status: { id: 'poison', chance: 0.8, turns: 99 }, fx: 'bite' },
      { w: 2, name: L('수정 거미줄', 'Crystal Web'), kind: 'magic', power: 0.7, target: 'all', status: { id: 'sleep', chance: 0.3, turns: 2 }, fx: 'web' },
      { w: 1, name: L('새끼 거미 떼', 'Spiderling Swarm'), kind: 'phys', power: 1.0, target: 'all', fx: 'claw' },
    ],
  }),

  // ───────── 안개 늪 ─────────
  toad: M({
    id: 'toad', name: L('늪두꺼비', 'Bog Toad'), hp: 150, atk: 50, def: 14, mag: 15, spd: 8, exp: 20, gold: 18, weak: ['ice'], scale: 3, steal: 'antidote',
    drops: [{ item: 'antidote', chance: 0.25 }],
    actions: [atk(3, 'smash'), { w: 1, name: L('독 혀', 'Toxic Tongue'), kind: 'phys', power: 1.2, target: 'one', status: { id: 'poison', chance: 0.5, turns: 99 }, fx: 'tongue' }],
  }),
  leech: M({
    id: 'leech', name: L('늪거머리', 'Marsh Leech'), hp: 120, atk: 48, def: 10, mag: 5, spd: 10, exp: 18, gold: 15, weak: ['fire'], scale: 3, steal: 'potion',
    drops: [{ item: 'potion', chance: 0.15 }],
    actions: [atk(2, 'bite'), { w: 2, name: L('흡혈', 'Blood Drain'), kind: 'drain', power: 1.1, target: 'one', fx: 'drain' }],
  }),
  mire_cap: M({
    id: 'mire_cap', name: L('잠버섯', 'Sleepcap'), hp: 125, atk: 38, def: 12, mag: 38, spd: 6, exp: 19, gold: 16, weak: ['fire'], scale: 3, steal: 'antidote',
    drops: [{ item: 'antidote', chance: 0.3 }],
    actions: [
      atk(2),
      { w: 2, name: L('잠 포자', 'Sleep Spores'), kind: 'magic', power: 0.4, target: 'all', status: { id: 'sleep', chance: 0.35, turns: 2 }, fx: 'spore' },
      { w: 1, name: L('독 포자', 'Poison Spores'), kind: 'magic', power: 0.9, target: 'one', status: { id: 'poison', chance: 0.6, turns: 99 }, fx: 'spore' },
    ],
  }),
  lizardman: M({
    id: 'lizardman', name: L('늪 도마뱀 전사', 'Lizardman'), hp: 175, atk: 58, def: 20, mag: 8, spd: 13, exp: 26, gold: 24, weak: ['ice'], scale: 3, steal: 'hi_potion',
    drops: [{ item: 'potion', chance: 0.2 }],
    actions: [atk(3), { w: 1, name: L('창 찌르기', 'Spear Thrust'), kind: 'phys', power: 1.5, target: 'one', fx: 'claw' }],
  }),
  marsh_wisp: M({
    id: 'marsh_wisp', name: L('도깨비불', 'Will-o\'-Wisp'), hp: 112, atk: 25, def: 12, mag: 48, spd: 18, exp: 23, gold: 20, weak: ['ice'], resist: ['fire'], scale: 3, float: true, steal: 'manaflower',
    drops: [{ item: 'manaflower', chance: 0.25 }],
    actions: [atk(1), { w: 2, name: L('도깨비 불꽃', 'Wisp Flame'), kind: 'magic', power: 1.2, target: 'one', element: 'fire', fx: 'fire' }],
  }),
  toad_king: M({
    id: 'toad_king', name: L('가마왕두꺼비', 'Toad King'), hp: 4000, atk: 70, def: 18, mag: 54, spd: 9, exp: 350, gold: 500, weak: ['ice'], scale: 3, boss: true, steal: 'hi_potion',
    drops: [{ item: 'lighthouse_gem', chance: 1 }],
    actions: [
      atk(2, 'smash'),
      { w: 2, name: L('혀 채찍', 'Tongue Lash'), kind: 'phys', power: 1.5, target: 'one', fx: 'tongue' },
      { w: 2, name: L('독액 분사', 'Venom Spray'), kind: 'magic', power: 0.9, target: 'all', status: { id: 'poison', chance: 0.45, turns: 99 }, fx: 'spore' },
      { w: 1, name: L('대해일', 'Tidal Wave'), kind: 'magic', power: 1.8, target: 'all', charge: L('가마왕두꺼비가 배를 한껏 부풀린다...!', 'The Toad King puffs up its enormous belly...!'), fx: 'wave' },
      { w: 3, name: L('진흙 목욕', 'Mud Bath'), kind: 'heal', power: 160, target: 'self', cond: 'lowHp', fx: 'regen' },
    ],
  }),

  // ───────── 별의 신전 ─────────
  cultist: M({
    id: 'cultist', name: L('그림자 신도', 'Shadow Cultist'), hp: 180, atk: 41, def: 18, mag: 55, spd: 14, exp: 30, gold: 30, weak: ['holy'], scale: 3, steal: 'mana_dew',
    drops: [{ item: 'manaflower', chance: 0.3 }],
    actions: [
      atk(1),
      { w: 3, name: L('그림자 화살', 'Shadow Bolt'), kind: 'magic', power: 1.15, target: 'one', element: 'dark', fx: 'shadow' },
      { w: 2, name: L('어둠의 치유', 'Dark Mending'), kind: 'heal', power: 110, target: 'ally', fx: 'regen' },
    ],
  }),
  gargoyle: M({
    id: 'gargoyle', name: L('가고일', 'Gargoyle'), hp: 240, atk: 70, def: 38, mag: 14, spd: 10, exp: 35, gold: 28, weak: ['thunder'], resist: ['earth'], scale: 3, float: true, steal: 'hi_potion',
    drops: [{ item: 'potion', chance: 0.25 }],
    actions: [atk(3), { w: 1, name: L('돌 발톱', 'Stone Claw'), kind: 'phys', power: 1.4, target: 'one', fx: 'claw' }],
  }),
  skel_knight: M({
    id: 'skel_knight', name: L('해골 기사', 'Skeleton Knight'), hp: 276, atk: 72, def: 30, mag: 10, spd: 12, exp: 38, gold: 34, weak: ['fire', 'holy'], scale: 3, steal: 'hi_potion',
    drops: [{ item: 'hi_potion', chance: 0.12 }],
    actions: [atk(3), { w: 1, name: L('저주받은 검', 'Cursed Blade'), kind: 'phys', power: 1.35, target: 'one', status: { id: 'atkDown', chance: 0.4, turns: 3 }, fx: 'slash' }],
  }),
  wisp: M({
    id: 'wisp', name: L('그림자불', 'Shadow Wisp'), hp: 144, atk: 29, def: 14, mag: 58, spd: 18, exp: 28, gold: 24, weak: ['holy', 'thunder'], resist: ['dark'], scale: 3, float: true, steal: 'manaflower',
    drops: [{ item: 'manaflower', chance: 0.2 }],
    actions: [atk(1), { w: 2, name: L('그림자 화살', 'Shadow Bolt'), kind: 'magic', power: 1.15, target: 'one', element: 'dark', fx: 'shadow' }],
  }),
  mimic: M({
    id: 'mimic', name: L('미믹', 'Mimic'), hp: 3000, atk: 96, def: 28, mag: 56, spd: 16, exp: 250, gold: 500, weak: ['thunder'], scale: 3, boss: true, steal: 'stardew',
    drops: [{ item: 'stardew', chance: 1 }],
    actions: [
      atk(2, 'bite'),
      { w: 2, name: L('덥석 물기', 'Chomp'), kind: 'phys', power: 1.7, target: 'one', fx: 'bite' },
      { w: 1, name: L('혀 핥기', 'Lick'), kind: 'magic', power: 0.6, target: 'one', status: { id: 'sleep', chance: 0.6, turns: 2 }, fx: 'tongue' },
    ],
  }),
  shadow_knight: M({
    id: 'shadow_knight', name: L('그림자 기사 카이', 'Kai the Shadow Knight'), hp: 6800, atk: 82, def: 30, mag: 60, spd: 16, exp: 600, gold: 800, weak: ['holy'], resist: ['dark'], scale: 3, boss: true, steal: 'stardew',
    phase: { at: 0.5, msg: L('카이의 눈동자가 흔들린다... 그러나 그림자가 더욱 거세게 그를 휘감는다! (카이가 한 턴에 두 번 행동한다)', 'Kai\'s eyes waver... but the shadows coil around him even tighter! (Kai now acts twice per turn)'), acts: 2 },
    actions: [
      atk(2, 'slash'),
      { w: 3, name: L('암흑 참격', 'Dark Slash'), kind: 'phys', power: 1.45, target: 'one', element: 'dark', fx: 'darkslash' },
      { w: 2, name: L('흑염', 'Black Flame'), kind: 'magic', power: 0.95, target: 'all', element: 'dark', fx: 'wave' },
      { w: 1, name: L('그림자 폭풍', 'Shadow Storm'), kind: 'phys', power: 1.5, target: 'all', element: 'dark', charge: L('카이가 검을 높이 치켜든다. 주위의 그림자가 칼날로 빨려 든다...!', 'Kai raises his sword high. The shadows around him are drawn into the blade...!'), fx: 'darkslash' },
    ],
  }),
  ancient_golem: M({
    id: 'ancient_golem', name: L('고대 골렘', 'Ancient Golem'), hp: 8000, atk: 135, def: 50, mag: 76, spd: 6, exp: 900, gold: 1500, weak: ['thunder'], resist: ['earth', 'fire'], scale: 4, boss: true, steal: 'guard_brooch',
    drops: [{ item: 'sage_staff', chance: 1 }],
    actions: [
      atk(2, 'smash'),
      { w: 2, name: L('대지 진동', 'Earthquake'), kind: 'phys', power: 0.9, target: 'all', fx: 'quake' },
      { w: 1, name: L('고대 광선', 'Ancient Beam'), kind: 'magic', power: 2.0, target: 'all', charge: L('고대 골렘의 눈에 붉은 빛이 차오른다...!', 'A red light fills the Ancient Golem\'s eyes...!'), fx: 'beam' },
    ],
  }),

  // ───────── 그림자 심연 ─────────
  shadow_beast: M({
    id: 'shadow_beast', name: L('그림자 짐승', 'Shadow Beast'), hp: 273, atk: 86, def: 28, mag: 13, spd: 22, exp: 42, gold: 34, weak: ['holy'], resist: ['dark'], scale: 3, steal: 'hi_potion',
    drops: [{ item: 'hi_potion', chance: 0.12 }],
    actions: [atk(3, 'bite'), { w: 1, name: L('그림자 송곳니', 'Shadow Fang'), kind: 'phys', power: 1.4, target: 'one', fx: 'bite' }],
  }),
  void_eye: M({
    id: 'void_eye', name: L('공허의 눈', 'Void Eye'), hp: 234, atk: 31, def: 26, mag: 73, spd: 15, exp: 45, gold: 40, weak: ['holy', 'thunder'], resist: ['dark'], scale: 3, float: true, steal: 'mana_dew',
    drops: [{ item: 'mana_dew', chance: 0.12 }],
    actions: [
      atk(1),
      { w: 3, name: L('공허 광선', 'Void Beam'), kind: 'magic', power: 1.2, target: 'one', element: 'dark', fx: 'beam' },
      { w: 1, name: L('최면의 시선', 'Hypnotic Gaze'), kind: 'magic', power: 0.4, target: 'all', status: { id: 'sleep', chance: 0.3, turns: 2 }, fx: 'sparkle' },
    ],
  }),
  nox: M({
    id: 'nox', name: L('그림자 마법사 녹스', 'Nox the Shadow Mage'), hp: 6800, atk: 50, def: 26, mag: 61, spd: 18, exp: 0, gold: 0, weak: ['holy'], resist: ['dark'], scale: 3, boss: true, float: true, steal: 'stardew',
    phase: { at: 0.5, msg: L('녹스의 그림자가 거세게 일렁인다! (녹스가 한 턴에 두 번 행동한다)', 'Nox\'s shadow surges violently! (Nox now acts twice per turn)'), acts: 2 },
    actions: [
      atk(1),
      { w: 3, name: L('그림자 창', 'Shadow Lance'), kind: 'magic', power: 1.4, target: 'one', element: 'dark', fx: 'shadow' },
      { w: 2, name: L('어둠의 파동', 'Dark Pulse'), kind: 'magic', power: 0.95, target: 'all', element: 'dark', fx: 'wave' },
      { w: 1, name: L('저주의 안개', 'Cursed Mist'), kind: 'magic', power: 0.55, target: 'all', status: { id: 'poison', chance: 0.5, turns: 99 }, fx: 'spore' },
      { w: 2, name: L('심연의 낙뢰', 'Abyssal Lightning'), kind: 'magic', power: 1.2, target: 'all', element: 'dark', cond: 'phase2', fx: 'bolt' },
      { w: 1, name: L('별을 삼키는 어둠', 'Star-Devouring Dark'), kind: 'magic', power: 1.9, target: 'all', element: 'dark', charge: L('녹스가 별등불의 빛을 뒤집어 어둠을 끌어모은다...!', 'Nox inverts the Star Lantern\'s light and gathers darkness...!'), fx: 'wave' },
    ],
  }),
  umbra: M({
    id: 'umbra', name: L('그림자 군주 움브라', 'Umbra, Lord of Shadow'), hp: 9000, atk: 72, def: 32, mag: 62, spd: 20, exp: 0, gold: 0, weak: ['holy'], resist: ['dark', 'ice', 'fire'], scale: 3, boss: true, float: true,
    phase: { at: 0.5, msg: L('움브라의 몸이 끝없이 부풀어 오른다. "빛 따위... 삼켜 주마!" (움브라가 한 턴에 두 번 행동한다)', 'Umbra swells without end. "Light? I will swallow it whole!" (Umbra now acts twice per turn)'), acts: 2 },
    actions: [
      atk(1, 'claw'),
      { w: 3, name: L('공허의 손톱', 'Void Talons'), kind: 'phys', power: 1.45, target: 'one', element: 'dark', fx: 'claw' },
      { w: 2, name: L('어둠의 파도', 'Wave of Darkness'), kind: 'magic', power: 1.0, target: 'all', element: 'dark', fx: 'wave' },
      { w: 1, name: L('절망의 속삭임', 'Whisper of Despair'), kind: 'magic', power: 0.5, target: 'all', status: { id: 'atkDown', chance: 0.5, turns: 3 }, fx: 'sparkle' },
      { w: 1, name: L('영원한 밤', 'Eternal Night'), kind: 'magic', power: 2.2, target: 'all', element: 'dark', charge: L('세상의 빛이 움브라에게 빨려 든다... 거대한 어둠이 몰려온다!', 'The world\'s light is pulled into Umbra... a vast darkness is coming!'), fx: 'eclipse' },
    ],
  }),
};

export type EncounterTable = { w: number; group: string[] }[];

export const ENCOUNTERS: Record<string, EncounterTable> = {
  forest: [
    { w: 4, group: ['jelly'] },
    { w: 3, group: ['jelly', 'jelly'] },
    { w: 2, group: ['sporecap'] },
    { w: 1, group: ['sporecap', 'jelly'] },
    { w: 1, group: ['wolf'] },
  ],
  forestMid: [
    { w: 3, group: ['jelly', 'jelly'] },
    { w: 1, group: ['jelly', 'jelly', 'jelly'] },
    { w: 2, group: ['sporecap'] },
    { w: 2, group: ['sporecap', 'jelly'] },
    { w: 2, group: ['wolf'] },
    { w: 1, group: ['wolf', 'jelly'] },
    { w: 1, group: ['sporecap', 'sporecap'] },
  ],
  forestDeep: [
    { w: 2, group: ['wolf', 'wolf'] },
    { w: 2, group: ['wolf', 'sporecap'] },
    { w: 2, group: ['sporecap', 'sporecap', 'jelly'] },
    { w: 1, group: ['jelly', 'jelly', 'jelly'] },
    { w: 1, group: ['wolf'] },
  ],
  cave: [
    { w: 3, group: ['bat', 'bat'] },
    { w: 1, group: ['bat', 'bat', 'bat'] },
    { w: 2, group: ['spider'] },
    { w: 2, group: ['spider', 'bat'] },
    { w: 2, group: ['golem'] },
    { w: 2, group: ['skeleton'] },
    { w: 1, group: ['skeleton', 'bat'] },
    { w: 1, group: ['spider', 'spider'] },
  ],
  marsh: [
    { w: 3, group: ['toad', 'leech'] },
    { w: 2, group: ['toad', 'toad'] },
    { w: 2, group: ['leech', 'leech', 'mire_cap'] },
    { w: 2, group: ['mire_cap', 'toad'] },
    { w: 1, group: ['marsh_wisp'] },
  ],
  marshDeep: [
    { w: 3, group: ['lizardman', 'toad'] },
    { w: 2, group: ['lizardman', 'marsh_wisp'] },
    { w: 2, group: ['marsh_wisp', 'marsh_wisp'] },
    { w: 2, group: ['mire_cap', 'lizardman', 'leech'] },
    { w: 1, group: ['lizardman', 'lizardman'] },
  ],
  temple: [
    { w: 3, group: ['cultist', 'gargoyle'] },
    { w: 2, group: ['skel_knight', 'cultist'] },
    { w: 2, group: ['gargoyle', 'gargoyle'] },
    { w: 2, group: ['wisp', 'wisp', 'cultist'] },
    { w: 1, group: ['skel_knight', 'wisp'] },
  ],
  depths: [
    { w: 3, group: ['shadow_beast', 'void_eye'] },
    { w: 2, group: ['shadow_beast', 'shadow_beast'] },
    { w: 2, group: ['void_eye', 'wisp', 'wisp'] },
    { w: 2, group: ['skel_knight', 'void_eye'] },
    { w: 1, group: ['gargoyle', 'shadow_beast', 'wisp'] },
  ],
};
