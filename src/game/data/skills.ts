import { L } from '../../engine/i18n';
// 기술(스킬) 데이터
export type Element = 'fire' | 'ice' | 'thunder' | 'holy' | 'earth' | 'dark';
export type SkillTarget = 'enemy' | 'allEnemies' | 'ally' | 'allAllies' | 'self' | 'deadAlly';
export type SkillKind = 'phys' | 'magic' | 'heal' | 'cure' | 'revive' | 'buff' | 'debuff' | 'steal';

/** 전투 중 상태 (남은 턴 수로 관리) */
export type StatusId = 'poison' | 'sleep' | 'defDown' | 'atkDown' | 'atkUp' | 'defUp' | 'evade' | 'taunt' | 'regen' | 'barrier';

export const STATUS_INFO: Record<StatusId, { name: string; color: string; bad: boolean }> = {
  poison: { name: L('독', 'Poison'), color: '#d08aff', bad: true },
  sleep: { name: L('수면', 'Sleep'), color: '#9cb8ff', bad: true },
  defDown: { name: L('방↓', 'DEF↓'), color: '#ff9a7a', bad: true },
  atkDown: { name: L('공↓', 'ATK↓'), color: '#ff9a7a', bad: true },
  atkUp: { name: L('공↑', 'ATK↑'), color: '#ffcf5a', bad: false },
  defUp: { name: L('철벽', 'Iron Wall'), color: '#ffcf5a', bad: false },
  evade: { name: L('회피', 'Evade'), color: '#a8f0d0', bad: false },
  taunt: { name: L('도발', 'Taunt'), color: '#ffb070', bad: false },
  regen: { name: L('재생', 'Regen'), color: '#8ff0a0', bad: false },
  barrier: { name: L('보호', 'Barrier'), color: '#9cd0ff', bad: false },
};

export interface SkillDef {
  id: string;
  name: string;
  desc: string;
  mp: number;
  target: SkillTarget;
  kind: SkillKind;
  power: number;
  element?: Element;
  /** 방어력 무시 비율 (0~1) */
  pierce?: number;
  /** 여러 번 때리기 */
  hits?: number;
  /** 회심 확률 보정 (1 = 반드시 회심) */
  crit?: number;
  /** 최대 HP 비례 회복 */
  pct?: number;
  /** 대상에게 거는 상태 */
  status?: { id: StatusId; chance: number; turns: number };
  /** 아군(또는 자신)에게 거는 강화 */
  buffs?: { id: StatusId; turns: number }[];
  field?: boolean;
  fx: string;
}

const S = (d: SkillDef) => d;

export const SKILLS: Record<string, SkillDef> = {
  // ── 아렌
  power_strike: S({ id: 'power_strike', name: L('강타', 'Power Strike'), desc: L('온 힘을 실어 적 하나를 벤다.', 'Strike one enemy with all your might.'), mp: 3, target: 'enemy', kind: 'phys', power: 1.7, fx: 'slash' }),
  wind_slash: S({ id: 'wind_slash', name: L('바람베기', 'Wind Slash'), desc: L('검풍으로 모든 적을 벤다.', 'A sweeping gust of steel hits all enemies.'), mp: 5, target: 'allEnemies', kind: 'phys', power: 1.0, fx: 'whirl' }),
  first_aid: S({ id: 'first_aid', name: L('응급처치', 'First Aid'), desc: L('자신의 HP를 크게 회복한다.', 'Restores a large amount of your own HP.'), mp: 4, target: 'self', kind: 'heal', power: 0, pct: 0.4, field: true, fx: 'heal' }),
  star_slash: S({ id: 'star_slash', name: L('별빛일섬', 'Star Slash'), desc: L('별의 힘을 담은 일격. 어둠에 특히 강하다. (빛 속성)', 'A strike filled with starlight. Deadly against darkness. (Holy)'), mp: 10, target: 'enemy', kind: 'phys', power: 1.9, pierce: 0.5, element: 'holy', fx: 'star' }),
  battle_cry: S({ id: 'battle_cry', name: L('용기의 함성', 'Battle Cry'), desc: L('3턴 동안 아군 모두의 공격력을 높인다.', 'Raises the whole party\'s attack for 3 turns.'), mp: 8, target: 'allAllies', kind: 'buff', power: 0, buffs: [{ id: 'atkUp', turns: 3 }], fx: 'buff' }),
  meteor_blade: S({ id: 'meteor_blade', name: L('유성검', 'Meteor Blade'), desc: L('쏟아지는 별똥별로 모든 적을 벤다. (빛 속성)', 'A rain of shooting stars cuts down all enemies. (Holy)'), mp: 16, target: 'allEnemies', kind: 'phys', power: 1.45, element: 'holy', fx: 'meteor' }),
  dawn_sword: S({ id: 'dawn_sword', name: L('새벽의 검', 'Dawn Sword'), desc: L('어둠을 가르는 수호기사의 오의. 방어를 크게 무시한다. (빛 속성)', 'The Guardian Knight\'s secret art. Mostly ignores defense. (Holy)'), mp: 22, target: 'enemy', kind: 'phys', power: 3.1, pierce: 0.7, element: 'holy', fx: 'dawn' }),

  // ── 세라
  heal: S({ id: 'heal', name: L('치유', 'Heal'), desc: L('동료 하나의 HP를 회복한다.', 'Restores one ally\'s HP.'), mp: 4, target: 'ally', kind: 'heal', power: 1.3, field: true, fx: 'heal' }),
  fire: S({ id: 'fire', name: L('불꽃', 'Fire'), desc: L('적 하나를 불태운다. (불 속성)', 'Burns one enemy. (Fire)'), mp: 3, target: 'enemy', kind: 'magic', power: 1.5, element: 'fire', fx: 'fire' }),
  cure: S({ id: 'cure', name: L('해독', 'Cure'), desc: L('동료 하나의 독과 잠을 깨끗이 없앤다.', 'Cures one ally of poison and sleep.'), mp: 2, target: 'ally', kind: 'cure', power: 0, field: true, fx: 'cure' }),
  thunder: S({ id: 'thunder', name: L('번개', 'Thunder'), desc: L('모든 적에게 벼락을 떨어뜨린다. (번개 속성)', 'Calls lightning down on all enemies. (Thunder)'), mp: 7, target: 'allEnemies', kind: 'magic', power: 1.15, element: 'thunder', fx: 'thunder' }),
  barrier: S({ id: 'barrier', name: L('보호막', 'Barrier'), desc: L('3턴 동안 아군이 받는 피해를 줄인다.', 'Reduces damage the party takes for 3 turns.'), mp: 6, target: 'allAllies', kind: 'buff', power: 0, buffs: [{ id: 'barrier', turns: 3 }], fx: 'barrier' }),
  revive: S({ id: 'revive', name: L('소생', 'Revive'), desc: L('쓰러진 동료를 HP 절반으로 되살린다.', 'Revives a fallen ally with half HP.'), mp: 10, target: 'deadAlly', kind: 'revive', power: 0.5, field: true, fx: 'revive' }),
  heal_rain: S({ id: 'heal_rain', name: L('치유의 비', 'Healing Rain'), desc: L('아군 모두의 HP를 회복한다.', 'Restores the whole party\'s HP.'), mp: 11, target: 'allAllies', kind: 'heal', power: 1.0, field: true, fx: 'heal' }),
  slumber: S({ id: 'slumber', name: L('잠의 노래', 'Lullaby'), desc: L('모든 적을 잠재운다. 잠든 적은 맞으면 깨어난다. (보스에게는 잘 듣지 않는다)', 'Puts all enemies to sleep. Sleepers wake when hit. (Rarely works on bosses)'), mp: 6, target: 'allEnemies', kind: 'debuff', power: 0, status: { id: 'sleep', chance: 0.6, turns: 3 }, fx: 'sleep' }),
  blizzard: S({ id: 'blizzard', name: L('눈보라', 'Blizzard'), desc: L('얼음 폭풍이 모든 적을 덮친다. (얼음 속성)', 'An icy storm engulfs all enemies. (Ice)'), mp: 12, target: 'allEnemies', kind: 'magic', power: 1.45, element: 'ice', fx: 'ice' }),
  starfall: S({ id: 'starfall', name: L('별비', 'Starfall'), desc: L('하늘의 별을 불러 모든 적에게 내린다. (빛 속성)', 'Calls the stars down upon all enemies. (Holy)'), mp: 20, target: 'allEnemies', kind: 'magic', power: 1.9, element: 'holy', fx: 'meteor' }),

  // ── 브람
  taunt: S({ id: 'taunt', name: L('도발', 'Taunt'), desc: L('3턴 동안 적의 공격을 자신에게 끌어온다.', 'Draws enemy attacks to yourself for 3 turns.'), mp: 2, target: 'self', kind: 'buff', power: 0, buffs: [{ id: 'taunt', turns: 3 }], fx: 'taunt' }),
  armor_break: S({ id: 'armor_break', name: L('갑옷 부수기', 'Armor Break'), desc: L('곡괭이로 내리쳐 적의 방어력을 3턴 동안 떨어뜨린다.', 'A pickaxe blow that lowers an enemy\'s defense for 3 turns.'), mp: 4, target: 'enemy', kind: 'phys', power: 1.2, status: { id: 'defDown', chance: 1, turns: 3 }, fx: 'smash' }),
  quake: S({ id: 'quake', name: L('대지 가르기', 'Earthsplitter'), desc: L('땅을 내리쳐 모든 적에게 피해를 준다. (대지 속성)', 'Smashes the ground to hit all enemies. (Earth)'), mp: 8, target: 'allEnemies', kind: 'phys', power: 1.1, element: 'earth', fx: 'quake' }),
  iron_wall: S({ id: 'iron_wall', name: L('철벽', 'Iron Wall'), desc: L('3턴 동안 방어를 크게 높이고 적의 공격을 끌어온다.', 'Greatly raises defense and draws enemy attacks for 3 turns.'), mp: 6, target: 'self', kind: 'buff', power: 0, buffs: [{ id: 'defUp', turns: 3 }, { id: 'taunt', turns: 3 }], fx: 'barrier' }),
  grit: S({ id: 'grit', name: L('광부의 근성', 'Miner\'s Grit'), desc: L('HP를 회복하고 3턴 동안 조금씩 회복한다.', 'Restores HP, then a little more each turn for 3 turns.'), mp: 5, target: 'self', kind: 'heal', power: 0, pct: 0.3, buffs: [{ id: 'regen', turns: 3 }], field: true, fx: 'heal' }),
  miners_song: S({ id: 'miners_song', name: L('광부의 노래', 'Miner\'s Song'), desc: L('흥겨운 노래로 4턴 동안 아군 모두를 조금씩 회복시킨다.', 'A cheerful song that heals the party a little each turn for 4 turns.'), mp: 12, target: 'allAllies', kind: 'buff', power: 0, buffs: [{ id: 'regen', turns: 4 }], fx: 'song' }),
  titan_smash: S({ id: 'titan_smash', name: L('거인의 일격', 'Titan Smash'), desc: L('산도 쪼갠다는 일격. 방어력도 떨어뜨린다. (대지 속성)', 'A blow that could split a mountain. Also lowers defense. (Earth)'), mp: 16, target: 'enemy', kind: 'phys', power: 3.0, element: 'earth', status: { id: 'defDown', chance: 1, turns: 3 }, fx: 'smash' }),

  // ── 리나
  double_shot: S({ id: 'double_shot', name: L('연속 사격', 'Double Shot'), desc: L('화살 두 발을 연달아 쏜다.', 'Fires two arrows in a row.'), mp: 3, target: 'enemy', kind: 'phys', power: 0.85, hits: 2, fx: 'arrow' }),
  poison_arrow: S({ id: 'poison_arrow', name: L('독화살', 'Poison Arrow'), desc: L('독을 바른 화살. 맞은 적을 중독시킨다.', 'A poison-tipped arrow that poisons its target.'), mp: 4, target: 'enemy', kind: 'phys', power: 1.0, status: { id: 'poison', chance: 0.85, turns: 99 }, fx: 'arrow' }),
  steal: S({ id: 'steal', name: L('훔치기', 'Steal'), desc: L('적이 가진 물건을 슬쩍한다. 빠를수록 성공하기 쉽다.', 'Swipes an item from an enemy. Faster thieves succeed more often.'), mp: 0, target: 'enemy', kind: 'steal', power: 0, fx: 'steal' }),
  shadow_step: S({ id: 'shadow_step', name: L('그림자 걸음', 'Shadow Step'), desc: L('3턴 동안 적의 공격을 잘 피하게 된다.', 'Makes you hard to hit for 3 turns.'), mp: 5, target: 'self', kind: 'buff', power: 0, buffs: [{ id: 'evade', turns: 3 }], fx: 'buff' }),
  snipe: S({ id: 'snipe', name: L('급소 사격', 'Snipe'), desc: L('숨을 고르고 급소를 노린다. 반드시 회심의 일격이 된다.', 'Steady your breath and aim for a weak spot. Always a critical hit.'), mp: 8, target: 'enemy', kind: 'phys', power: 1.6, crit: 1, fx: 'arrow' }),
  arrow_rain: S({ id: 'arrow_rain', name: L('화살비', 'Arrow Rain'), desc: L('하늘 높이 쏜 화살이 모든 적에게 두 번씩 쏟아진다.', 'Arrows shot skyward rain down twice on all enemies.'), mp: 12, target: 'allEnemies', kind: 'phys', power: 0.7, hits: 2, fx: 'arrowRain' }),
  gale_arrow: S({ id: 'gale_arrow', name: L('질풍의 화살', 'Gale Arrows'), desc: L('바람을 두른 화살 세 발을 순식간에 쏜다. (번개 속성)', 'Fires three wind-wrapped arrows in a flash. (Thunder)'), mp: 15, target: 'enemy', kind: 'phys', power: 0.95, hits: 3, element: 'thunder', fx: 'arrow' }),
};

export const ELEMENT_NAME: Record<Element, string> = { fire: L('불', 'Fire'), ice: L('얼음', 'Ice'), thunder: L('번개', 'Thunder'), holy: L('빛', 'Holy'), earth: L('대지', 'Earth'), dark: L('어둠', 'Dark') };
