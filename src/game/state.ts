// 게임 진행 상태: 파티, 소지품, 골드, 플래그, 퀘스트, 위치 + 저장/불러오기
import { HEROES, EXP_TABLE, MAX_LEVEL, type MemberId, type BaseStats } from './data/party';
import { ITEMS, type EquipSlot, type EquipFx } from './data/items';
import { SKILLS, type Element } from './data/skills';
import { platform } from '../engine/platform';

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Member {
  id: MemberId;
  level: number;
  exp: number;
  hp: number;
  mp: number;
  weapon: string | null;
  armor: string | null;
  acc: string | null;
  poison: boolean;
}

export interface SaveData {
  v: 2;
  party: Member[];
  gold: number;
  items: Record<string, number>;
  flags: Record<string, number>;
  /** 1 = 진행 중, 2 = 완료 */
  quests: Record<string, number>;
  kills: Record<string, number>;
  battles: number;
  /** 쓰러졌을 때 돌아갈 마을 */
  lastInn: string;
  map: string;
  x: number;
  y: number;
  dir: Dir;
  time: number;
  steps: number;
  savedAt?: number;
}

const SAVE_KEY = 'starlantern-rpg-save-v2';

function makeMember(id: MemberId, level: number): Member {
  const h = HEROES[id];
  const m: Member = { id, level, exp: EXP_TABLE[level], hp: 1, mp: 0, weapon: h.start.weapon, armor: h.start.armor, acc: null, poison: false };
  const s = stats(m);
  m.hp = s.maxHp;
  m.mp = s.maxMp;
  return m;
}

export function newGameData(): SaveData {
  return {
    v: 2,
    party: [makeMember('aren', 1)],
    gold: 40,
    items: { herb: 3 },
    flags: {},
    quests: {},
    kills: {},
    battles: 0,
    lastInn: 'village',
    map: 'village',
    x: 16,
    y: 5,
    dir: 'up',
    time: 0,
    steps: 0,
  };
}

export const G = {
  d: newGameData(),
};

// ───────── 능력치 ─────────
export interface Stats {
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  mag: number;
  spd: number;
}

export function baseAt(id: MemberId, level: number): BaseStats {
  const h = HEROES[id];
  const L = level - 1;
  return {
    hp: Math.floor(h.base.hp + h.growth.hp * L),
    mp: Math.floor(h.base.mp + h.growth.mp * L),
    atk: Math.floor(h.base.atk + h.growth.atk * L),
    def: Math.floor(h.base.def + h.growth.def * L),
    mag: Math.floor(h.base.mag + h.growth.mag * L),
    spd: Math.floor(h.base.spd + h.growth.spd * L),
  };
}

export type EquipOverride = Partial<Record<EquipSlot, string | null>>;

function equipped(m: Member, override?: EquipOverride) {
  const pick = (slot: EquipSlot) => (override && slot in override ? override[slot]! : m[slot]);
  return [pick('weapon'), pick('armor'), pick('acc')];
}

export function stats(m: Member, override?: EquipOverride): Stats {
  const b = baseAt(m.id, m.level);
  const s: Stats = { maxHp: b.hp, maxMp: b.mp, atk: b.atk, def: b.def, mag: b.mag, spd: b.spd };
  for (const id of equipped(m, override)) {
    const it = id ? ITEMS[id] : null;
    if (!it) continue;
    s.atk += it.atk ?? 0;
    s.def += it.def ?? 0;
    s.mag += it.mag ?? 0;
    s.spd += it.spd ?? 0;
    s.maxHp += it.hp ?? 0;
    s.maxMp += it.mp ?? 0;
  }
  return s;
}

/** 장비 특수 효과 합산 */
export function equipFx(m: Member): Required<EquipFx> & { element: Element | null } {
  const r = { crit: 0, regen: 0, mpRegen: 0, poisonImmune: false, sleepImmune: false, goldUp: 0, expUp: 0, element: null as Element | null };
  for (const id of equipped(m)) {
    const it = id ? ITEMS[id] : null;
    if (!it) continue;
    const f = it.fx;
    if (f) {
      r.crit += f.crit ?? 0;
      r.regen += f.regen ?? 0;
      r.mpRegen += f.mpRegen ?? 0;
      r.goldUp += f.goldUp ?? 0;
      r.expUp += f.expUp ?? 0;
      r.poisonImmune ||= !!f.poisonImmune;
      r.sleepImmune ||= !!f.sleepImmune;
    }
    if (it.kind === 'weapon' && it.element) r.element = it.element;
  }
  return r;
}

export const memberName = (m: Member | MemberId) => HEROES[typeof m === 'string' ? m : m.id].name;

export function skillsOf(m: Member): string[] {
  return HEROES[m.id].learn.filter((l) => l.lv <= m.level).map((l) => l.skill);
}

export function getMember(id: MemberId) {
  return G.d.party.find((m) => m.id === id);
}

/** 동료 합류: 파티 최고 레벨에 맞춰 들어온다 */
export function addMember(id: MemberId, minLevel = 4) {
  if (getMember(id)) return;
  const top = Math.max(...G.d.party.map((m) => m.level));
  G.d.party.push(makeMember(id, Math.max(minLevel, top)));
}

export function fullRestore() {
  for (const m of G.d.party) {
    const s = stats(m);
    m.hp = s.maxHp;
    m.mp = s.maxMp;
    m.poison = false;
  }
}

/** 경험치 획득 → 오른 레벨마다 결과 반환 */
export function gainExp(m: Member, amount: number) {
  const ups: { level: number; learned: string[]; before: Stats; after: Stats }[] = [];
  m.exp += amount;
  while (m.level < MAX_LEVEL && m.exp >= EXP_TABLE[m.level + 1]) {
    const before = stats(m);
    const known = new Set(skillsOf(m));
    m.level++;
    const after = stats(m);
    m.hp += after.maxHp - before.maxHp;
    m.mp += after.maxMp - before.maxMp;
    const learned = skillsOf(m).filter((s) => !known.has(s));
    ups.push({ level: m.level, learned, before, after });
  }
  return ups;
}

export function expToNext(m: Member) {
  if (m.level >= MAX_LEVEL) return 0;
  return EXP_TABLE[m.level + 1] - m.exp;
}

// ───────── 소지품 ─────────
export const itemCount = (id: string) => G.d.items[id] ?? 0;
export function addItem(id: string, n = 1) {
  G.d.items[id] = (G.d.items[id] ?? 0) + n;
}
export function removeItem(id: string, n = 1) {
  const c = (G.d.items[id] ?? 0) - n;
  if (c <= 0) delete G.d.items[id];
  else G.d.items[id] = c;
}
/** 소지품 목록 (사용 아이템 → 장비 → 소중한 물건 순) */
export function inventoryList(filter?: (id: string) => boolean) {
  const order = Object.keys(ITEMS);
  const kindRank = { use: 0, weapon: 1, armor: 2, acc: 3, key: 4 } as const;
  return Object.keys(G.d.items)
    .filter((id) => G.d.items[id] > 0 && ITEMS[id] && (!filter || filter(id)))
    .sort((a, b) => kindRank[ITEMS[a].kind] - kindRank[ITEMS[b].kind] || order.indexOf(a) - order.indexOf(b));
}

export function equip(m: Member, slot: EquipSlot, id: string | null) {
  const old = m[slot];
  if (old) addItem(old);
  if (id) removeItem(id);
  m[slot] = id;
  const s = stats(m);
  m.hp = Math.min(m.hp, s.maxHp);
  m.mp = Math.min(m.mp, s.maxMp);
  if (equipFx(m).poisonImmune) m.poison = false;
}

export const slotOfKind = (kind: string): EquipSlot | null => (kind === 'weapon' ? 'weapon' : kind === 'armor' ? 'armor' : kind === 'acc' ? 'acc' : null);

// ───────── 플래그 ─────────
export const flag = (k: string) => G.d.flags[k] ?? 0;
export function setFlag(k: string, v = 1) {
  G.d.flags[k] = v;
}

// ───────── 퀘스트 ─────────
export const questState = (id: string) => G.d.quests[id] ?? 0;
export function startQuest(id: string) {
  if (!G.d.quests[id]) G.d.quests[id] = 1;
}
export function finishQuest(id: string) {
  G.d.quests[id] = 2;
}
export const kills = (id: string) => G.d.kills[id] ?? 0;

// ───────── 저장 ─────────
export function saveGame(): boolean {
  try {
    G.d.savedAt = Date.now();
    return platform.setItem(SAVE_KEY, JSON.stringify(G.d));
  } catch {
    return false;
  }
}

export function readSave(): SaveData | null {
  try {
    const raw = platform.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as SaveData;
    if (d && d.v === 2 && Array.isArray(d.party) && d.party.length) return d;
  } catch {
    /* 저장소 사용 불가 */
  }
  return null;
}

export function loadGame(): boolean {
  const d = readSave();
  if (!d) return false;
  const base = newGameData();
  G.d = { ...base, ...d, quests: d.quests ?? {}, kills: d.kills ?? {} };
  for (const m of G.d.party) if (m.acc === undefined) m.acc = null;
  return true;
}

export function skillName(id: string) {
  return SKILLS[id]?.name ?? id;
}
