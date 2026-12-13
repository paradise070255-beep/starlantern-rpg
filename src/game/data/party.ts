import { L } from '../../engine/i18n';
// 파티 캐릭터 성장 데이터

export type MemberId = 'aren' | 'sera' | 'bram' | 'rina';

export interface BaseStats {
  hp: number;
  mp: number;
  atk: number;
  def: number;
  mag: number;
  spd: number;
}

export interface HeroDef {
  id: MemberId;
  name: string;
  job: string;
  /** 한 줄 소개 (상태 화면) */
  bio: string;
  base: BaseStats;
  growth: BaseStats;
  learn: { lv: number; skill: string }[];
  start: { weapon: string; armor: string };
}

export const HEROES: Record<MemberId, HeroDef> = {
  aren: {
    id: 'aren',
    name: L('아렌', 'Aren'),
    job: L('견습 수호기사', 'Squire'),
    bio: L('새벽마을의 견습 수호기사. 고지식할 만큼 정직하다.', 'A squire of Dawnvale\'s Guardian Knights. Honest to a fault.'),
    base: { hp: 42, mp: 10, atk: 10, def: 6, mag: 4, spd: 8 },
    growth: { hp: 9, mp: 3, atk: 3, def: 2, mag: 1, spd: 1 },
    learn: [
      { lv: 1, skill: 'power_strike' },
      { lv: 4, skill: 'wind_slash' },
      { lv: 6, skill: 'first_aid' },
      { lv: 9, skill: 'star_slash' },
      { lv: 12, skill: 'battle_cry' },
      { lv: 16, skill: 'meteor_blade' },
      { lv: 20, skill: 'dawn_sword' },
    ],
    start: { weapon: 'wood_sword', armor: 'cloth' },
  },
  sera: {
    id: 'sera',
    name: L('세라', 'Sera'),
    job: L('숲의 마법사', 'Forest Mage'),
    bio: L('별빛 마법 학교의 견습 마법사. 겁이 많지만 누구보다 끈질기다.', 'An apprentice at the Starlight Academy of Magic. Timid, but more stubborn than anyone.'),
    base: { hp: 30, mp: 18, atk: 5, def: 4, mag: 9, spd: 9 },
    growth: { hp: 6, mp: 5, atk: 1, def: 1.5, mag: 3, spd: 1.4 },
    learn: [
      { lv: 1, skill: 'heal' },
      { lv: 1, skill: 'fire' },
      { lv: 1, skill: 'cure' },
      { lv: 7, skill: 'thunder' },
      { lv: 8, skill: 'barrier' },
      { lv: 9, skill: 'revive' },
      { lv: 11, skill: 'heal_rain' },
      { lv: 13, skill: 'slumber' },
      { lv: 15, skill: 'blizzard' },
      { lv: 19, skill: 'starfall' },
    ],
    start: { weapon: 'apprentice_staff', armor: 'travel_robe' },
  },
  bram: {
    id: 'bram',
    name: L('브람', 'Bram'),
    job: L('광부 수호자', 'Miner Guardian'),
    bio: L('전직 경비대장이자 수정 동굴의 광부. 말수는 적지만 동료는 끝까지 지킨다.', 'A former guard captain turned Crystal Cave miner. Few words, but he never abandons a friend.'),
    base: { hp: 60, mp: 8, atk: 12, def: 10, mag: 2, spd: 4 },
    growth: { hp: 11, mp: 2, atk: 2.6, def: 2.6, mag: 0.6, spd: 0.7 },
    learn: [
      { lv: 1, skill: 'taunt' },
      { lv: 1, skill: 'armor_break' },
      { lv: 9, skill: 'quake' },
      { lv: 11, skill: 'iron_wall' },
      { lv: 13, skill: 'grit' },
      { lv: 16, skill: 'miners_song' },
      { lv: 20, skill: 'titan_smash' },
    ],
    start: { weapon: 'pickaxe', armor: 'leather' },
  },
  rina: {
    id: 'rina',
    name: L('리나', 'Rina'),
    job: L('현상금 사냥꾼', 'Bounty Hunter'),
    bio: L('은물결 마을의 명궁. 그림자 교단에 들어간 오빠를 찾고 있다.', 'Silverwave\'s finest archer. Searching for her brother, who joined the Shadow Cult.'),
    base: { hp: 38, mp: 12, atk: 11, def: 5, mag: 5, spd: 13 },
    growth: { hp: 7, mp: 3, atk: 2.8, def: 1.6, mag: 1.2, spd: 1.8 },
    learn: [
      { lv: 1, skill: 'double_shot' },
      { lv: 1, skill: 'poison_arrow' },
      { lv: 1, skill: 'steal' },
      { lv: 12, skill: 'shadow_step' },
      { lv: 14, skill: 'snipe' },
      { lv: 16, skill: 'arrow_rain' },
      { lv: 19, skill: 'gale_arrow' },
    ],
    start: { weapon: 'short_bow', armor: 'hunter_vest' },
  },
};

/** 레벨 L에 도달하기 위한 누적 경험치 (index = 레벨) */
export const EXP_TABLE = [
  0, 0, 12, 30, 58, 98, 152, 222, 312, 425, 565, 735, 940, 1185, 1475, 1815, 2205, 2650, 3155, 3725, 4365, 5080, 5875, 6755, 7725, 8790,
];
export const MAX_LEVEL = EXP_TABLE.length - 1;
