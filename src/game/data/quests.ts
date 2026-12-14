// 퀘스트 데이터: 진행 상황 문구는 상태(플래그·소지품·처치 수)에서 계산한다
import { flag, itemCount, kills, questState } from '../state';
import { L } from '../../engine/i18n';

export interface QuestDef {
  id: string;
  title: string;
  giver: string;
  where: string;
  desc: string;
  reward: string;
  /** 목표 줄들 (완료한 줄은 앞에 ✔) */
  goals: () => string[];
}

const chk = (done: boolean, s: string) => (done ? '✔ ' : '· ') + s;

export const MUSH_GOAL = 6;
export const mushProgress = () => Math.min(MUSH_GOAL, kills('sporecap') - flag('mushStart'));
export const sealCount = () => ['seal1', 'seal2', 'seal3'].filter((k) => flag(k)).length;

export const QUESTS: QuestDef[] = [
  {
    id: 'q_cat',
    title: L('잃어버린 고양이', 'The Lost Cat'),
    giver: L('미나', 'Mina'),
    where: L('새벽마을', 'Dawnvale'),
    desc: L('미나의 고양이 「나비」가 숲으로 도망갔다. 숲 북서쪽 구석의 조용한 곳을 좋아한다고 한다.', 'Mina\'s cat Nabi ran off into the woods. She says Nabi likes quiet spots in the northwest corner of the forest.'),
    reward: L('별이슬, 생명의 깃털', 'Stardew, Phoenix Feather'),
    goals: () => [chk(!!flag('catFound'), L('속삭이는 숲 북서쪽에서 나비 찾기', 'Find Nabi in the northwest of the Whispering Woods')), chk(false, L('미나에게 데려다주기', 'Bring Nabi back to Mina'))],
  },
  {
    id: 'q_mushroom',
    title: L('버섯 소동', 'Mushroom Mayhem'),
    giver: L('농부 덕배', 'Farmer Deokbae'),
    where: L('새벽마을', 'Dawnvale'),
    desc: L('숲의 가시버섯이 포자를 날려 덕배의 양배추가 시들고 있다. 가시버섯을 물리쳐 달라고 한다.', 'Spores from the forest Spikecaps are withering Deokbae\'s cabbages. He asks you to drive them off.'),
    reward: L('해독 부적, 60 골드', 'Antidote Charm, 60 Gold'),
    goals: () => [chk(mushProgress() >= MUSH_GOAL, L(`가시버섯 처치 ${mushProgress()}/${MUSH_GOAL}`, `Defeat Spikecaps ${mushProgress()}/${MUSH_GOAL}`)), chk(false, L('덕배에게 알리기', 'Report to Deokbae'))],
  },
  {
    id: 'q_herbs',
    title: L('할머니의 약초 상자', 'Granny\'s Medicine Box'),
    giver: L('보리 할머니', 'Granny Bori'),
    where: L('새벽마을', 'Dawnvale'),
    desc: L('보리 할머니가 약을 지을 「달빛 버섯」을 찾고 있다. 숲과 동굴의 반짝이는 곳을 살펴보자.', 'Granny Bori needs Moonlight Mushrooms for her medicine. Search the sparkling spots in the forest and the cave.'),
    reward: L('힘의 팔찌', 'Power Band'),
    goals: () => [chk(itemCount('moon_mushroom') >= 3, L(`달빛 버섯 ${Math.min(3, itemCount('moon_mushroom'))}/3`, `Moonlight Mushrooms ${Math.min(3, itemCount('moon_mushroom'))}/3`)), chk(false, L('보리 할머니에게 가져가기', 'Bring them to Granny Bori'))],
  },
  {
    id: 'q_crystal',
    title: L('대장장이의 꿈', 'The Smith\'s Dream'),
    giver: L('대장장이 돌쇠', 'Dolsoe the Smith'),
    where: L('새벽마을', 'Dawnvale'),
    desc: L('돌쇠는 수정 원석으로 평생의 걸작을 벼려 보고 싶어 한다. 수정 동굴의 거미와 골렘이 원석을 지니고 있다고 한다.', 'Dolsoe dreams of forging his life\'s masterpiece from crystal ore. The spiders and golems of the Crystal Cave are said to carry it.'),
    reward: L('수정검 (아렌 전용)', 'Crystal Sword (Aren only)'),
    goals: () => [chk(itemCount('crystal_ore') >= 3, L(`수정 원석 ${Math.min(3, itemCount('crystal_ore'))}/3`, `Crystal Ore ${Math.min(3, itemCount('crystal_ore'))}/3`)), chk(false, L('돌쇠에게 가져가기', 'Bring it to Dolsoe'))],
  },
  {
    id: 'q_letter',
    title: L('어머니의 편지', 'A Mother\'s Letter'),
    giver: L('수다쟁이 아주머니', 'Chatty Auntie'),
    where: L('새벽마을 → 은물결 마을', 'Dawnvale → Silverwave'),
    desc: L('아주머니의 아들 한결은 호숫가 은물결 마을에서 어부로 일한다. 소식이 끊긴 아들에게 편지를 전해 달라고 한다.', 'Auntie\'s son Hangyeol works as a fisherman in the lakeside town of Silverwave. She hasn\'t heard from him and asks you to deliver a letter.'),
    reward: '???',
    goals: () => [chk(false, L('은물결 마을의 어부 한결에게 편지 전하기', 'Deliver the letter to Hangyeol the fisherman in Silverwave'))],
  },
  {
    id: 'q_pendant',
    title: L('광부의 약속', 'A Miner\'s Promise'),
    giver: L('브람', 'Bram'),
    where: L('수정 동굴 → 은물결 마을', 'Crystal Cave → Silverwave'),
    desc: L('브람의 옛 동료 토르는 동굴 붕괴 사고로 세상을 떠났다. 토르가 지니던 펜던트를 찾아 은물결 마을의 아내 해나에게 전해 주고 싶다고 한다.', 'Bram\'s old partner Tor died in a cave-in. Bram wants to find Tor\'s pendant and give it to his wife Hanna in Silverwave.'),
    reward: '???',
    goals: () => [chk(itemCount('pendant') > 0, L('수정 동굴 서쪽 막다른 굴에서 펜던트 찾기', 'Find the pendant in a dead-end tunnel in the west of the Crystal Cave')), chk(false, L('은물결 마을의 해나에게 전하기', 'Give it to Hanna in Silverwave'))],
  },
  {
    id: 'q_lighthouse',
    title: L('꺼진 등대', 'The Dark Lighthouse'),
    giver: L('등대지기 노을', 'Noeul the Lighthouse Keeper'),
    where: L('은물결 마을', 'Silverwave'),
    desc: L('등대의 불을 밝히던 수정이 사라져 호수가 안개에 잠겼다. 안개 늪의 주인이 삼켜 버렸다는 소문이 있다.', 'The crystal that lit the lighthouse is gone, and the lake has sunk into fog. Rumor says the lord of the Misty Marsh swallowed it.'),
    reward: L('각성의 방울, 500 골드', 'Wakeful Bell, 500 Gold'),
    goals: () => [chk(itemCount('lighthouse_gem') > 0, L('안개 늪의 주인에게서 등대 수정 되찾기', 'Take the Lighthouse Crystal back from the lord of the Misty Marsh')), chk(false, L('등대지기 노을에게 돌려주기', 'Return it to Noeul the lighthouse keeper'))],
  },
  {
    id: 'q_bounty',
    title: L('현상수배: 세 괴물', 'Wanted: Three Monsters'),
    giver: L('현상금 게시판', 'Bounty Board'),
    where: L('은물결 마을', 'Silverwave'),
    desc: L('은물결 마을 게시판의 현상수배서. 세 괴물을 모두 처치하고 게시판에 보고하면 큰 보상을 준다고 한다.', 'A wanted poster on the Silverwave bounty board. Defeat all three monsters and report back for a big reward.'),
    reward: L('1500 골드, 별빛 목걸이', '1500 Gold, Starlight Necklace'),
    goals: () => [
      chk(!!flag('bounty_jelly'), L('황금 젤리 — 속삭이는 숲 (반짝이는 무언가가 숲을 돌아다닌다)', 'Golden Jelly — Whispering Woods (something shiny roams the forest)')),
      chk(!!flag('bounty_queen'), L('여왕 수정거미 — 수정 동굴 남동쪽 깊은 굴', 'Crystal Spider Queen — deep tunnel, southeast Crystal Cave')),
      chk(!!flag('bounty_golem'), L('고대 골렘 — 별의 신전 서쪽 방', 'Ancient Golem — west chamber, Star Temple')),
      chk(false, L('게시판에 보고하기', 'Report to the bounty board')),
    ],
  },
];

/** 화면에 화살표로 가리킬 자리 (맵 id → 타일 좌표, 소수는 두 칸짜리 입구의 가운데) */
export type Mark = [number, number];
const TO_LAKE: Record<string, Mark> = { village: [31, 11.5], forest: [19.5, 2], cave: [31, 2] };
const TO_MARSH: Record<string, Mark> = { ...TO_LAKE, lake: [4.5, 27] };
const TO_TEMPLE: Record<string, Mark> = { ...TO_MARSH, marsh: [19.5, 31] };
const TO_DEPTHS: Record<string, Mark> = { ...TO_TEMPLE, temple: [17, 2] };

export interface Objective {
  chapter: string;
  goal: string;
  /** 화면 왼쪽 위에 늘 보이는 짧은 목표 */
  short: string;
  marks: Record<string, Mark>;
}

/** 봉인석 중 아직 안 밝힌 첫 번째로 가는 자리 (동쪽은 영혼, 서쪽은 상자, 북쪽은 봉인석) */
function nextSeal(): Mark {
  if (!flag('seal1')) return [30, 19];
  if (!flag('seal2')) return [6, 20];
  return [29, 4];
}

/** 메인 퀘스트: 현재 목표 */
export function mainObjective(): Objective {
  const ch1 = L('제1장 · 사라진 별등불', 'Chapter 1 · The Vanished Lantern');
  const ch2 = L('제2장 · 수정 동굴의 광부', 'Chapter 2 · The Miner of Crystal Cave');
  const ch3 = L('제3장 · 안개 속의 호수', 'Chapter 3 · The Lake in the Mist');
  const ch4 = L('제4장 · 별의 신전', 'Chapter 4 · The Star Temple');
  if (!flag('treantDown') && flag('seraJoined'))
    return { chapter: ch1, goal: L('세라와 힘을 합쳐 어둠에 홀린 고목 수호자를 쓰러뜨리자. 고목은 불에 약하다.', 'Team up with Sera and defeat the possessed Elder Treant. It is weak to fire.'), short: L('세라와 함께 고목을 쓰러뜨리자', 'Defeat the Elder Treant with Sera'), marks: { village: [31, 11.5], forest: [19.5, 4] } };
  if (!flag('treantDown'))
    return { chapter: ch1, goal: L('동쪽 「속삭이는 숲」으로 가서 검은 로브의 마법사를 쫓자.', 'Head east into the Whispering Woods and chase the mage in the black robe.'), short: L('동쪽 속삭이는 숲으로 가자', 'Go east to the Whispering Woods'), marks: { village: [31, 11.5], forest: [19.5, 4] } };
  if (!flag('golemDown'))
    return { chapter: ch2, goal: L('숲 북쪽 절벽의 「수정 동굴」로 들어가 녹스의 뒤를 쫓자.', 'Enter the Crystal Cave in the cliffs north of the woods and follow Nox.'), short: L('숲 북쪽 수정 동굴로 가자', 'Enter the Crystal Cave north of the woods'), marks: { village: [31, 11.5], forest: [19.5, 2], cave: [20, 6] } };
  if (!flag('arrivedLake'))
    return { chapter: ch2, goal: L('수정 동굴 북동쪽 출구를 지나 호숫가 마을로 가자.', 'Take the Crystal Cave\'s northeast exit to the lakeside town.'), short: L('동굴 북동쪽 출구로 나가자', "Take the cave's northeast exit"), marks: TO_LAKE };
  if (!flag('rinaJoined'))
    return { chapter: ch3, goal: L('은물결 마을에서 그림자 교단의 소문을 모으자. 주점에 현상금 사냥꾼이 있다는데...', 'Gather rumors about the Shadow Cult in Silverwave. They say there\'s a bounty hunter at the tavern...'), short: L('주점의 사냥꾼을 찾아가자', 'Find the hunter at the tavern'), marks: { ...TO_LAKE, lake: [15, 6] } };
  if (!flag('toadDown'))
    return { chapter: ch3, goal: L('마을 남쪽 「안개 늪」을 건너 별의 신전으로 가자. 늪의 주인이 다리를 막고 있다고 한다.', 'Cross the Misty Marsh south of town to reach the Star Temple. They say the lord of the marsh blocks the bridge.'), short: L('남쪽 안개 늪을 건너자', 'Cross the Misty Marsh to the south'), marks: { ...TO_MARSH, marsh: [19.5, 23] } };
  if (!flag('templeGate'))
    return { chapter: ch4, goal: L(`「별의 신전」의 봉인석을 모두 밝혀 안쪽 문을 열자. (${sealCount()}/3)`, `Light every seal stone in the Star Temple to open the inner gate. (${sealCount()}/3)`), short: L(`봉인석을 모두 밝히자 (${sealCount()}/3)`, `Light the seal stones (${sealCount()}/3)`), marks: { ...TO_TEMPLE, temple: nextSeal() } };
  if (!flag('kaiDown'))
    return { chapter: ch4, goal: L('신전 가장 깊은 곳에서 그림자 기사를 막자.', 'Stop the Shadow Knight in the deepest part of the temple.'), short: L('신전 안쪽의 그림자 기사를 막자', 'Stop the Shadow Knight'), marks: { ...TO_TEMPLE, temple: [17.5, 5] } };
  return {
    chapter: L('종장 · 그림자 심연', 'Finale · The Shadow Abyss'),
    goal: L('신전 아래 「그림자 심연」으로 내려가 녹스를 막고 별등불을 되찾자.', 'Descend into the Shadow Abyss beneath the temple, stop Nox and take back the Star Lantern.'),
    short: flag('noxDown') ? L('움브라를 쓰러뜨리자', 'Defeat Umbra') : L('그림자 심연의 녹스를 막자', 'Stop Nox in the Shadow Abyss'),
    marks: { ...TO_DEPTHS, depths: flag('noxDown') ? [15.5, 3] : [15, 4] },
  };
}

export const activeQuests = () => QUESTS.filter((q) => questState(q.id) === 1);
export const doneQuests = () => QUESTS.filter((q) => questState(q.id) === 2);
