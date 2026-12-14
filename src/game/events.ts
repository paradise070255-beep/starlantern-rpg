// 이야기 & NPC 대사 스크립트 (async 함수)
import type { WorldScene, Actor } from './scenes/world';
import { audio } from '../engine/audio';
import { wait, tween } from '../engine/tween';
import { G, flag, setFlag, addItem, removeItem, itemCount, saveGame, fullRestore, questState, startQuest, finishQuest, kills } from './state';
import { MUSH_GOAL, mushProgress, sealCount } from './data/quests';
import { MAPS, type ObjDef } from './data/maps';
import { ITEMS } from './data/items';
import { josa } from '../engine/util';
import { EndingScene } from './scenes/ending';
import { L } from '../engine/i18n';

type Script = (w: WorldScene, self?: Actor) => Promise<void>;

const ARE = L('아렌', 'Aren');
const SERA = L('세라', 'Sera');
const BRAM = L('브람', 'Bram');
const RINA = L('리나', 'Rina');
const KAI = L('카이', 'Kai');
const NOX = L('녹스', 'Nox');
const UMBRA = L('움브라', 'Umbra');
const LUNA = L('루나', 'Luna');

async function offerSave(w: WorldScene) {
  const r = await w.ask(L('모험 기록을 남길까요?', 'Save your adventure?'), [L('기록한다', 'Save'), L('그만둔다', 'Not now')], '', 1);
  if (r === 0) {
    if (saveGame()) {
      audio.sfx('item');
      await w.say(L('모험을 기록했습니다.', 'Your adventure has been saved.'));
    } else await w.say(L('이 환경에서는 기록할 수 없는 것 같습니다...', 'Saving doesn\'t seem to be possible here...'));
  }
}

async function cycle(w: WorldScene, key: string, name: string, lines: string[]) {
  const i = flag(key) % lines.length;
  setFlag(key, flag(key) + 1);
  await w.say(lines[i], name);
}

async function getItem(w: WorldScene, id: string, n = 1) {
  addItem(id, n);
  audio.sfx('chest');
  const name = ITEMS[id].name;
  await w.say(L(`${n > 1 ? `${name} ${n}개를` : josa(name, '을/를')} 받았다!`, `Received ${n > 1 ? `${n} × ${name}` : name}!`));
}

async function getGold(w: WorldScene, n: number) {
  G.d.gold += n;
  audio.sfx('coin');
  await w.say(L(`${n} 골드를 받았다!`, `Received ${n} gold!`));
}

async function questStart(w: WorldScene, id: string, title: string) {
  startQuest(id);
  audio.sfx('item');
  w.toast(L(`퀘스트 「${title}」 시작! (메뉴 → 퀘스트)`, `Quest started: ${title}! (Menu → Quests)`));
  await wait(200);
}

async function questDone(w: WorldScene, id: string, title: string) {
  finishQuest(id);
  audio.sfx('levelup');
  w.toast(L(`퀘스트 「${title}」 완료!`, `Quest complete: ${title}!`));
  await wait(200);
}

async function inn(w: WorldScene, town: 'village' | 'lake', name: string, perHead: number, greet: string, morning: string) {
  const price = perHead * G.d.party.length;
  const r = await w.ask(L(`${greet} 하룻밤에 ${price} 골드예요. 쉬어 가실래요?`, `${greet} It's ${price} gold for the night. Would you like to rest?`), [L('쉰다', 'Rest'), L('그만둔다', 'Not now')], name, 1);
  if (r !== 0) {
    await w.say(L('언제든 들러 주세요!', 'Come back anytime!'), name);
    return;
  }
  if (G.d.gold < price) {
    await w.say(L('어머, 돈이 조금 모자라네요... 몬스터를 물리치면 골드를 얻을 수 있대요.', 'Oh dear, you\'re a little short... They say you can earn gold by defeating monsters.'), name);
    return;
  }
  G.d.gold -= price;
  G.d.lastInn = town;
  w.dialog.close();
  await w.fadeOut(500);
  audio.stopMusic();
  audio.sfx('inn');
  fullRestore();
  await wait(1400);
  audio.play(w.map.music, true);
  await w.fadeIn(500);
  await w.say(L('푹 쉬었다! HP와 MP가 모두 회복되었다.', 'You slept soundly! HP and MP fully restored.'));
  await w.say(morning, name);
  await offerSave(w);
}

async function spring(w: WorldScene) {
  const r = await w.ask(L('맑은 샘물이 별빛처럼 반짝이고 있다. 마셔 볼까?', 'The clear spring sparkles like starlight. Take a drink?'), [L('마신다', 'Drink'), L('그만둔다', 'Not now')], '', 1);
  if (r !== 0) return;
  audio.sfx('spring');
  fullRestore();
  await w.game.fadeTo(0.6, 200, [200, 240, 255]);
  await w.game.fadeTo(0, 400, [200, 240, 255]);
  await w.say(L('몸과 마음이 맑아졌다! HP와 MP가 모두 회복되었다.', 'Body and mind feel refreshed! HP and MP fully restored.'));
  await offerSave(w);
}

/** 반짝이는 지점에서 물건 줍기 */
async function pickUp(w: WorldScene, spotId: string, flagKey: string, item: string, line: string) {
  setFlag(flagKey);
  w.removeActor(spotId);
  addItem(item);
  audio.sfx('item');
  await w.say(line);
}

/** 맵 위의 강적 (현상금 대상) */
async function bountyFight(w: WorldScene, actorId: string, group: string[], flagKey: string, intro: string) {
  await w.say(intro);
  const r = await w.ask(L('싸울까?', 'Fight?'), [L('싸운다', 'Fight'), L('그만둔다', 'Not now')], '', 1);
  if (r !== 0) return;
  const res = await w.battle(group, { boss: true, canFlee: true });
  if (res === 'win') {
    setFlag(flagKey);
    w.removeActor(actorId);
    audio.sfx('item');
    await w.say(L('현상수배 대상을 쓰러뜨렸다! 은물결 마을의 게시판에 보고하자.', 'You defeated a wanted monster! Report it at the Silverwave bounty board.'));
  } else if (res === 'flee') {
    await w.say(actorId === 'golden_jelly' ? L('황금 젤리는 아직 근처를 맴돌고 있다. 다시 도전해 보자.', 'The Golden Jelly is still lurking nearby. Try again.') : L('일단 물러났다.', 'You withdrew for now.'));
  }
}

/** 봉인석이 모두 켜졌는지 확인 */
async function checkSeals(w: WorldScene) {
  await w.say(L(`봉인석이 푸른 빛을 뿜어낸다! (${sealCount()}/3)`, `The seal stone blazes with blue light! (${sealCount()}/3)`));
  if (sealCount() >= 3 && !flag('templeGate')) {
    setFlag('templeGate');
    w.removeActor('gate_l');
    w.removeActor('gate_r');
    audio.sfx('warp');
    w.game.shake(4, 600);
    await w.say(L('세 봉인석이 모두 빛나자, 신전 한가운데에서 무언가 열리는 소리가 울려 퍼졌다!', 'As all three seal stones shine, the sound of something opening echoes from the heart of the temple!'));
    if (w.hasMember('rina')) await w.say(L('안쪽 문이 열렸어. ...오빠, 기다려.', 'The inner gate is open. ...Hang on, big brother.'), RINA);
  }
}

function objDef(map: string, id: string) {
  return MAPS[map].entities.find((e) => e.kind === 'obj' && e.id === id) as ObjDef;
}

export const SCRIPTS: Record<string, Script> = {
  // ═════════ 제1장 : 새벽마을 · 속삭이는 숲 ═════════
  async opening(w) {
    const elder = w.npc('elder');
    w.dialog.top = true;
    await w.say(L('어젯밤, 새벽마을을 지켜 오던 「별등불」이 사라졌다. 그날부터 마을 밖에 몬스터가 들끓기 시작했다.', 'Last night, the Star Lantern that protected Dawnvale vanished. Since then, monsters have been swarming outside the village.'));
    w.dialog.top = false;
    w.dialog.close();
    await tween(w.curtain, { a: 0 }, 1000);
    w.showBanner();
    await wait(300);
    if (elder) elder.dir = 'right';
    await w.say(L('아렌, 왔구나. 검은 로브를 쓴 자가 별등불을 들고 동쪽 숲으로 달아났다네.', 'Aren, you came. A figure in a black robe ran off into the eastern woods with the Star Lantern.'), L('촌장', 'Elder'));
    await w.say(L('걱정 마세요, 촌장님. 제가 꼭 되찾아 오겠습니다!', "Don't worry, Elder. I'll bring it back!"), ARE);
    await w.say(L('고맙다. 여비로 60 골드를 주마. 부디 조심하거라!', 'Thank you. Take these 60 gold for the road. Be careful!'), L('촌장', 'Elder'));
    audio.sfx('coin');
    G.d.gold += 60;
    w.dialog.close();
    setFlag('opening');
    await w.chapterCard(L('제1장', 'Chapter 1'), L('사라진 별등불', 'The Vanished Lantern'));
    w.toast(L('60 골드를 받았다!', 'Received 60 gold!'));
  },

  async elder(w) {
    if (flag('umbraDown')) {
      await w.say(L('별등불이 돌아오니 밤하늘도 다시 반짝이는구나. 고맙다, 아렌.', 'With the Star Lantern back, even the night sky sparkles again. Thank you, Aren.'), L('촌장', 'Elder'));
    } else if (flag('arrivedLake')) {
      await w.say(L('호숫가 은물결 마을까지 다녀왔다고? 허허, 그 꼬마가 이렇게 듬직해지다니.', 'You made it all the way to Silverwave by the lake? Ho ho, the little one\'s grown so dependable.'), L('촌장', 'Elder'));
      await w.say(L('남쪽 신전은 별을 섬기던 옛사람들의 성지라 들었다. 어둠이 그곳을 노리는 데는 이유가 있을 게야.', 'They say the temple to the south was a holy place for those who served the stars. The darkness must want it for a reason.'), L('촌장', 'Elder'));
    } else if (flag('treantDown')) {
      await w.say(L('그 아가씨가 세라로구나. 마법사가 함께라니 마음이 놓이는구먼.', 'So this young lady is Sera. Knowing a mage is with you puts my mind at ease.'), L('촌장', 'Elder'));
      await w.say(L('숲 북쪽 절벽의 동굴... 옛날엔 광부들이 수정을 캐던 곳이었지. 부디 조심하거라.', 'The cave in the cliffs north of the woods... miners used to dig crystal there. Please be careful.'), L('촌장', 'Elder'));
    } else {
      await w.say(L('동쪽 숲을 지나 북쪽으로 가면 절벽에 동굴이 있다고 하더구나. 그자는 아마 그쪽으로 갔을 게야.', 'Past the eastern woods and to the north, there\'s a cave in the cliffs. The thief likely went that way.'), L('촌장', 'Elder'));
      await w.say(L('숲의 몬스터들도 만만치 않다. 마을 근처에서 충분히 단련한 뒤에 깊이 들어가거라.', 'The forest monsters are no pushovers. Train near the village before you venture deep.'), L('촌장', 'Elder'));
    }
  },

  async altar(w) {
    await w.say(L('별등불이 놓여 있던 돌 제단이다. 지금은 차갑게 식어 있다.', 'The stone altar where the Star Lantern once stood. It\'s cold now.'));
  },

  async innkeeper(w) {
    await inn(w, 'village', L('여관 주인 마리', 'Mari'), 6, L('어서 오세요, 별빛 여관이에요!', 'Welcome to the Starlight Inn!'), L('잘 주무셨어요? 오늘도 힘내세요!', 'Did you sleep well? Good luck out there today!'));
  },

  async grocer(w) {
    const q = questState('q_herbs');
    if (q === 1 && itemCount('moon_mushroom') >= 3) {
      await w.say(L('어머나, 달빛 버섯을 세 개나! 이걸로 마을 아이들 감기약을 넉넉히 지을 수 있겠구나.', 'My, three Moonlight Mushrooms! That\'s enough cold medicine for every child in the village.'), L('보리 할머니', 'Granny Bori'));
      removeItem('moon_mushroom', 3);
      await w.say(L('이건 내가 젊을 적 쓰던 팔찌란다. 힘이 불끈 솟을 게야.', 'Here\'s a bracelet I wore when I was young. It\'ll give you a burst of strength.'), L('보리 할머니', 'Granny Bori'));
      await getItem(w, 'power_band');
      await questDone(w, 'q_herbs', L('할머니의 약초 상자', 'Granny\'s Medicine Box'));
    } else if (q === 0 && flag('treantDown')) {
      await w.say(L('얘야, 혹시 숲이나 동굴에 가거든 부탁 하나 들어주겠니?', 'Dearie, if you\'re heading to the woods or the cave, would you do me a favor?'), L('보리 할머니', 'Granny Bori'));
      await w.say(L('「달빛 버섯」이라고, 어두운 곳에서 반짝반짝 빛나는 버섯이 있단다. 세 개만 구해다 주렴.', 'There\'s a mushroom called the Moonlight Mushroom that twinkles in dark places. Could you bring me three?'), L('보리 할머니', 'Granny Bori'));
      await questStart(w, 'q_herbs', L('할머니의 약초 상자', 'Granny\'s Medicine Box'));
      await w.say(L('숲 서쪽 바위 근처와 동쪽 길가, 그리고 동굴 북서쪽 구석에서 본 사람이 있다더구나.', 'Folks have seen them near the rocks in the west of the woods, by the eastern road, and in the northwest corner of the cave.'), L('보리 할머니', 'Granny Bori'));
    } else {
      await w.say(flag('treantDown') ? L('숲의 고목을 달랬다고? 장하구나. 새로 들어온 회복 물약도 있단다.', 'You calmed the old tree in the woods? Good for you. I\'ve got fresh potions in stock, too.') : L('어서 오렴. 약초랑 해독초는 늘 넉넉히 챙기는 게 좋단다.', 'Welcome, dearie. Always carry plenty of herbs and antidotes.'), L('보리 할머니', 'Granny Bori'));
    }
    w.dialog.close();
    await w.openShop('items');
    await w.say(L('조심히 다녀오렴.', 'Take care out there.'), L('보리 할머니', 'Granny Bori'));
  },

  async smith(w) {
    const q = questState('q_crystal');
    if (q === 1 && itemCount('crystal_ore') >= 3) {
      await w.say(L('오오오! 이 투명한 빛깔... 진짜 수정 원석이잖아! 잠깐만 기다려 봐!', 'Ooooh! Look at that clarity... it\'s real crystal ore! Wait right there!'), L('대장장이 돌쇠', 'Dolsoe'));
      removeItem('crystal_ore', 3);
      w.dialog.close();
      await w.fadeOut(400);
      for (let i = 0; i < 3; i++) {
        audio.sfx('hit');
        await wait(350);
      }
      await w.fadeIn(400);
      await w.say(L('완성이다! 평생 꿈꾸던 걸작, 「수정검」이야. 아렌, 네가 써 줘!', 'It\'s done! The masterpiece I\'ve dreamed of all my life: the Crystal Sword. Aren, it\'s yours!'), L('대장장이 돌쇠', 'Dolsoe'));
      await getItem(w, 'crystal_sword');
      await questDone(w, 'q_crystal', L('대장장이의 꿈', 'The Smith\'s Dream'));
    } else if (q === 0 && flag('treantDown')) {
      await w.say(L('이봐, 북쪽 동굴에 간다며? 거긴 수정이 나는 곳이야.', 'Hey, I hear you\'re heading to the northern cave? That\'s where crystal comes from.'), L('대장장이 돌쇠', 'Dolsoe'));
      await w.say(L('수정 원석 세 개만 구해 오면 내가 평생의 걸작을 벼려 주지! 수정거미나 돌골렘이 가끔 품고 있다더라고.', 'Bring me three Crystal Ores and I\'ll forge you the masterpiece of my life! Crystal spiders and stone golems carry them sometimes.'), L('대장장이 돌쇠', 'Dolsoe'));
      await questStart(w, 'q_crystal', L('대장장이의 꿈', 'The Smith\'s Dream'));
    } else {
      await w.say(flag('treantDown') ? L('고목을 쓰러뜨렸다며? 덕분에 좋은 재료가 들어왔지. 새 물건도 구경해 봐!', 'You beat the old tree? Thanks to you, good materials are coming in again. Check out my new stock!') : L('어이, 젊은 기사 양반! 장비는 목숨이랑 같은 거야. 아끼지 말라고!', 'Hey there, young knight! Your gear is your life. Don\'t skimp on it!'), L('대장장이 돌쇠', 'Dolsoe'));
    }
    w.dialog.close();
    await w.openShop('arms');
    await w.say(L('산 장비는 메뉴의 「장비」에서 바꿔 낄 수 있어. 장신구도 하나씩 낄 수 있다고!', 'You can change gear under "Equip" in the menu. Everyone can wear one accessory, too!'), L('대장장이 돌쇠', 'Dolsoe'));
  },

  async kid(w) {
    if (questState('q_cat') === 2) {
      await w.say(L('나비랑 다시 놀 수 있어서 너무 행복해요! 고마워요!', 'I\'m so happy I can play with Nabi again! Thank you!'), L('미나', 'Mina'));
      return;
    }
    if (flag('catFound')) {
      await w.say(L('앗! 나비야!! 어디 갔었어!', 'Ah! Nabi!! Where did you go?!'), L('미나', 'Mina'));
      audio.sfx('item');
      await w.say(L('고마워요! 이건... 할머니가 아끼시던 별이슬인데, 꼭 드리고 싶어요!', 'Thank you! This is... Grandma\'s precious Stardew. I really want you to have it!'), L('미나', 'Mina'));
      addItem('stardew', 1);
      addItem('feather', 1);
      setFlag('catReturned');
      audio.sfx('chest');
      await w.say(L('별이슬과 생명의 깃털을 받았다!', 'Received Stardew and a Phoenix Feather!'));
      if (questState('q_cat') === 0) startQuest('q_cat');
      await questDone(w, 'q_cat', L('잃어버린 고양이', 'The Lost Cat'));
      return;
    }
    await w.say(L('흑흑... 우리 고양이 나비가 숲으로 도망갔어요.', '*sniff*... My cat Nabi ran away into the woods.'), L('미나', 'Mina'));
    await w.say(L('나비는 숲 북서쪽 구석의 조용한 곳을 좋아해요... 혹시 보면 데려다주실 수 있어요?', 'Nabi likes quiet places in the northwest corner of the woods... If you see Nabi, could you bring her home?'), L('미나', 'Mina'));
    if (questState('q_cat') === 0) await questStart(w, 'q_cat', L('잃어버린 고양이', 'The Lost Cat'));
  },

  async farmer(w) {
    const q = questState('q_mushroom');
    if (q === 1 && mushProgress() >= MUSH_GOAL) {
      await w.say(L('오! 가시버섯들이 싹 사라졌다고? 이제 양배추가 쑥쑥 자라겠구먼!', 'Oh! The Spikecaps are all gone? Now my cabbages will grow big and strong!'), L('농부 덕배', 'Deokbae'));
      await w.say(L('약소하지만 받아 주게. 우리 할멈이 만든 부적이라 독 따위는 얼씬도 못 할 걸세.', 'It\'s not much, but take this. My wife made this charm. No poison will dare come near you.'), L('농부 덕배', 'Deokbae'));
      await getItem(w, 'antidote_charm');
      await getGold(w, 60);
      await questDone(w, 'q_mushroom', L('버섯 소동', 'Mushroom Mayhem'));
    } else if (q === 1) {
      await w.say(L(`가시버섯은 아직 멀었나? (처치 ${mushProgress()}/${MUSH_GOAL}) 숲 곳곳에 돋아 있다네.`, `Still more Spikecaps out there? (Defeated ${mushProgress()}/${MUSH_GOAL}) They sprout all over the woods.`), L('농부 덕배', 'Deokbae'));
    } else if (q === 0) {
      await w.say(L('젊은이, 마침 잘 왔네. 숲의 가시버섯 녀석들이 포자를 날려서 우리 양배추가 시들시들해.', 'Ah, youngster, good timing. Those Spikecaps in the woods are blowing spores, and my cabbages are wilting.'), L('농부 덕배', 'Deokbae'));
      const r = await w.ask(L(`가시버섯을 ${MUSH_GOAL}마리만 혼내 주지 않겠나?`, `Would you teach ${MUSH_GOAL} of those Spikecaps a lesson?`), [L('맡겨 주세요', 'Leave it to me'), L('나중에요', 'Maybe later')], L('농부 덕배', 'Deokbae'), 1);
      if (r === 0) {
        setFlag('mushStart', kills('sporecap'));
        await questStart(w, 'q_mushroom', L('버섯 소동', 'Mushroom Mayhem'));
        await w.say(L('고맙네! 녀석들은 불에 약하다더군.', 'Thank you! I hear they\'re weak to fire.'), L('농부 덕배', 'Deokbae'));
      }
    } else {
      await cycle(w, 'farmerTalk', L('농부 덕배', 'Deokbae'), [
        L('올해 양배추 농사는 풍년이야. 별등불만 돌아오면 축제를 열 텐데 말이지!', 'It\'s a bumper year for cabbages. If only the Star Lantern came back, we\'d have a festival!'),
        L('숲에서 젤리방울을 만나면 겁먹지 말게. 생긴 것보다 약하거든.', 'Don\'t be scared of Jelly Drops in the woods. They\'re weaker than they look.'),
      ]);
    }
  },

  async auntie(w) {
    const q = questState('q_letter');
    if (q === 0 && flag('golemDown')) {
      await w.say(L('아렌! 동굴 너머 호숫가로 간다며? 부탁 하나만 들어줘.', 'Aren! I hear you\'re going past the cave to the lake? Please do me a favor.'), L('수다쟁이 아주머니', 'Auntie'));
      await w.say(L('우리 아들 한결이가 은물결 마을에서 어부로 일하는데, 몇 달째 소식이 없어. 이 편지 좀 전해 줄래?', 'My son Hangyeol works as a fisherman in Silverwave, but I haven\'t heard from him in months. Would you deliver this letter?'), L('수다쟁이 아주머니', 'Auntie'));
      addItem('letter');
      audio.sfx('item');
      await w.say(L('「어머니의 편지」를 받았다.', 'Received Mother\'s Letter.'));
      await questStart(w, 'q_letter', L('어머니의 편지', 'A Mother\'s Letter'));
      return;
    }
    if (q === 2 && !flag('auntieThanks')) {
      setFlag('auntieThanks');
      await w.say(L('한결이한테서 답장이 왔어! 잘 지낸다고, 등대가 다시 켜지면 꼭 들르겠대. 정말 고마워!', 'Hangyeol wrote back! He\'s doing fine, and he\'ll visit once the lighthouse is lit again. Thank you so much!'), L('수다쟁이 아주머니', 'Auntie'));
      return;
    }
    await cycle(w, 'auntieTalk', L('수다쟁이 아주머니', 'Auntie'), [
      L('여관 마리네 버섯 수프는 정말 일품이야! 쉬어 갈 땐 꼭 먹어 봐.', 'Mari\'s mushroom soup at the inn is the best! Try it when you stay there.'),
      L('숲 어딘가의 보물상자엔 생명의 깃털이 들어 있다는 소문이 있어.', 'Rumor has it there\'s a Phoenix Feather in a chest somewhere in the woods.'),
      L('요즘 밤이 너무 어두워서 잠이 안 와... 별등불이 그리워.', 'The nights are so dark lately I can\'t sleep... I miss the Star Lantern.'),
      L('경비병 로이가 그러는데, 그 검은 로브 녀석은 원래 마법 학교 사람이었대!', 'Roy the guard says that fellow in the black robe used to be from the magic academy!'),
    ]);
  },

  async guard(w) {
    if (flag('golemDown')) {
      await w.say(L('호숫가 남쪽 늪엔 잠을 부르는 버섯이 있다더군. 잠들면 맞기 전까지 꼼짝도 못 한다고.', 'They say the marsh south of the lake has mushrooms that put you to sleep. Once you\'re out, you can\'t move until something hits you.'), L('경비병 로이', 'Roy'));
      await w.say(L('각성의 방울 같은 장신구가 있으면 잠을 막을 수 있다던데. 은물결 마을 등대지기가 하나 갖고 있다는 소문이야.', 'An accessory like the Wakeful Bell can prevent sleep. Rumor says the Silverwave lighthouse keeper has one.'), L('경비병 로이', 'Roy'));
    } else if (flag('treantDown')) {
      await w.say(L('북쪽 동굴엔 박쥐가 득시글하대. 박쥐랑 골렘은 번개에 약하다더군.', 'The northern cave is crawling with bats. I hear bats and golems are weak to thunder.'), L('경비병 로이', 'Roy'));
      await w.say(L('동굴 북서쪽 방엔 맑은 샘이 있다는 전설도 있어. 지치면 찾아보라고.', 'Legend says there\'s a clear spring in the cave\'s northwest chamber. Look for it if you get tired.'), L('경비병 로이', 'Roy'));
    } else {
      await w.say(L('어젯밤 검은 로브를 쓴 녀석이 숲 쪽으로 도망쳤어. 쫓아갔지만 놓치고 말았지...', 'Last night a figure in a black robe fled toward the woods. I gave chase, but lost them...'), L('경비병 로이', 'Roy'));
      await w.say(L('숲 속 버섯이나 젤리는 불에 약해. 마법사라도 있으면 좋을 텐데 말이야.', 'The mushrooms and jellies in the woods are weak to fire. If only you had a mage with you.'), L('경비병 로이', 'Roy'));
    }
  },

  async oldman(w) {
    await cycle(w, 'oldmanTalk', L('우물가 할아버지', 'Old Man by the Well'), [
      L('젊은이, 전투에서 「방어」를 하면 받는 피해가 절반이 된다네. 강한 적이 힘을 모을 때 요긴하지.', 'Youngster, choosing "Guard" in battle halves the damage you take. Handy when a strong foe is gathering power.'),
      L('독에 걸리면 걸을 때마다 기운이 빠진다네. 해독초를 꼭 챙기게.', 'When you\'re poisoned, every step drains you. Always carry antidotes.'),
      L('도망치는 것도 용기라네. 상대가 너무 강하면 물러나 힘을 기르게나.', 'Running away takes courage too. If a foe is too strong, retreat and grow stronger.'),
      L('레벨이 오르면 새로운 기술을 익히지. 메뉴의 「기술」에서 확인할 수 있다네.', 'You learn new skills as you level up. Check them under "Skills" in the menu.'),
      L('전투 중 「자동」을 고르면 모두가 가장 약한 적을 노린다네. 잡몹 상대론 편하지.', 'Pick "Auto" in battle and everyone targets the weakest foe. Handy against small fry.'),
      L('장신구는 저마다 숨은 힘이 있다네. 회심, 재생, 독 막기... 상대에 맞춰 바꿔 끼게.', 'Every accessory has a hidden power: critical hits, regeneration, poison ward... Swap them to suit the foe.'),
    ]);
  },

  // ───────── 숲 ─────────
  async cat(w) {
    audio.sfx('talk');
    await w.say(L('주황색 줄무늬 고양이가 웅크리고 있다. "냐옹~"', 'An orange tabby cat is curled up here. "Meow~"'));
    audio.sfx('item');
    setFlag('catFound');
    w.removeActor('cat');
    await w.say(questState('q_cat') === 1 ? L('나비를 안아 들었다! 미나에게 데려다주자.', 'You picked up Nabi! Let\'s take her back to Mina.') : L('고양이를 안아 들었다. 목걸이에 「나비」라고 적혀 있다. 마을에 주인이 있을지도 모른다.', 'You picked up the cat. Its collar reads "Nabi." Maybe its owner is in the village.'));
  },

  async sera_forest(w) {
    await w.say(L('거기 누구 있어요?! 이 나무가 갑자기 움직여서 꼼짝도 못 하겠어요!', 'Is someone there?! This tree suddenly started moving and I can\'t get away!'), SERA);
  },

  async treant(w) {
    await w.say(L('거대한 고목이 길을 막고 있다. 나무껍질 사이로 노란 눈빛이 번뜩인다...', 'A giant old tree blocks the path. Yellow eyes glint between the cracks in its bark...'));
  },

  async treantEvent(w) {
    const sera = w.npc('sera_forest');
    const treant = w.npc('treant');
    w.player.dir = 'up';
    if (!flag('seraJoined')) {
      if (sera) sera.dir = 'down';
      await w.say(L('거기 누구 있어요?! 도와주세요! 이 나무가 갑자기 살아 움직이기 시작했어요!', 'Is someone there?! Help! This tree suddenly came to life!'), SERA);
      audio.sfx('dark');
      w.game.shake(4, 400);
      await w.say(L('크으으... 어둠이... 속삭인다... 숲에 들어온 자를... 몰아내라...', 'Grrrr... the darkness... whispers... drive out... all who enter the woods...'), L('고목 수호자', 'Treant Guardian'));
      await w.say(L('물러서 있어요! 제가 상대하겠습니다!', 'Stand back! I\'ll handle this!'), ARE);
      await w.say(L('혼자서는 무리예요! 저도 같이 싸울게요. 나무는 불에 약해요. 제 불꽃 마법에 맡겨요!', 'You can\'t take it alone! I\'ll fight with you. Trees are weak to fire, so leave it to my Fire spell!'), SERA);
      if (sera) {
        await w.walk(sera, ['left'], 160);
        w.removeActor('sera_forest');
      }
      setFlag('seraJoined');
      w.join('sera');
      audio.sfx('levelup');
      await w.say(L('세라가 동료가 되었다!', 'Sera joined the party!'));
      w.dialog.top = true;
      await w.say(L('(도움말) 세라의 차례에 「기술」 → 「불꽃」을 고르세요.\n고목은 불에 약해서 큰 피해를 줍니다.', '(Tip) On Sera\'s turn, choose Skills → Fire.\nThe treant is weak to fire, so it takes big damage.'));
      await w.say(L('(도움말) HP가 줄어들면 세라의 「치유」로 회복하세요.\n「자동」을 고르면 약점 공격과 회복을 알아서 해 줍니다.', '(Tip) When HP runs low, use Sera\'s Heal.\nChoose Auto and your party will hit weaknesses and heal on its own.'));
      w.dialog.top = false;
    } else {
      // 졌다가 다시 왔을 때
      audio.sfx('dark');
      w.game.shake(4, 400);
      await w.say(L('크으으... 또... 왔느냐...', 'Grrrr... you... again...'), L('고목 수호자', 'Treant Guardian'));
      await w.say(L('이번엔 꼭 이겨요! 제 「불꽃」이랑 「치유」를 잊지 말아요!', 'This time we win! Don\'t forget my Fire and Heal!'), SERA);
    }
    const r = await w.battle(['treant'], { boss: true, canFlee: true, fleeChance: 0.5 });
    if (r === 'flee') {
      // 고목이 닿지 않는 곳(다리 건너편)으로 물러난다
      await w.game.fadeTo(1, 200);
      w.loadMap('forest', 28, 12, 'right');
      await w.game.fadeTo(0, 300);
      return;
    }
    if (r !== 'win') return;
    setFlag('treantDown');
    w.busy = true;
    if (treant) {
      audio.sfx('heal');
      await tween(treant, { alpha: 0 }, 1200);
      w.removeActor('treant');
    }
    await w.say(L('...빛이... 보이는구나... 고맙다, 젊은 기사여...', '...I see... the light... Thank you, young knight...'), L('고목 수호자', 'Treant Guardian'));
    await w.say(L('검은 로브의 마법사가... 별의 빛을 들고... 북쪽 동굴로 들어갔다... 그자의 그림자에... 더 깊은 어둠이... 붙어 있었다...', 'A mage in a black robe... carrying the light of the stars... went into the northern cave... and clinging to their shadow... was a deeper darkness...'), L('고목 수호자', 'Treant Guardian'));
    await w.say(L('휴우... 해냈다! 정말 고마워요. 저는 세라, 숲 너머 별빛 마법 학교의 견습 마법사예요.', 'Phew... we did it! Thank you so much. I\'m Sera, an apprentice at the Starlight Academy of Magic beyond the woods.'), SERA);
    await w.say(L('별등불을 쫓고 있다고요? 그 마법사는 녹스... 우리 학교 최고의 천재였는데, 금지된 그림자 마법에 손을 대서 쫓겨났어요.', 'You\'re after the Star Lantern? That mage is Nox... the greatest genius our academy ever had, until Nox was expelled for dabbling in forbidden shadow magic.'), SERA);
    await w.say(L('저도 녹스를 막으러 왔어요. 앞으로도 같이 가요!', 'I came to stop Nox too. Let\'s keep going together!'), SERA);
    // 튜토리얼 마무리: 장비·회복약·메뉴를 알려 주고, 이후로는 화살표 없이 자유롭게
    const menuKey = window.matchMedia?.('(pointer: coarse)').matches ? 'B' : 'X';
    w.dialog.top = true;
    await w.say(L('(도움말) 마을 대장간에서 더 좋은 무기와 방어구를 살 수 있어요.\n산 장비는 메뉴의 「장비」에서 바꿔 낄 수 있습니다.', '(Tip) You can buy better weapons and armor at the village smithy.\nEquip what you buy from the menu under Equip.'));
    await w.say(L('(도움말) 보리 할머니의 잡화점에서 약초와 회복 물약을 넉넉히 사 두세요.\n전투 중에는 「아이템」으로 쓸 수 있습니다.', '(Tip) Stock up on herbs and potions at Granny Bori\'s General Store.\nUse them in battle with Items.'));
    await w.say(L(`(도움말) ${menuKey} 버튼으로 메뉴를 엽니다. 아이템·기술·장비·상태를 확인하고,\n「퀘스트」에서 지금 목표를, 「기록」에서 저장을 할 수 있어요.`, `(Tip) Press ${menuKey} to open the menu: Items, Skills, Equip and Status.\nQuests shows your current goal, and Save saves your game.`));
    await w.say(L('(도움말) 튜토리얼은 여기까지! 이제부터는 화살표 없이 자유롭게 모험하세요.\n어디로 갈지 모르겠으면 메뉴의 「퀘스트」를 보세요.', '(Tip) That\'s the end of the tutorial! Explore freely from here.\nNot sure where to go? Check Quests in the menu.'));
    w.dialog.top = false;
    await w.chapterCard(L('제2장', 'Chapter 2'), L('수정 동굴의 광부', 'The Miner of Crystal Cave'));
  },

  async mush1(w) {
    await pickUp(w, 'mush1', 'mush1', 'moon_mushroom', L(`바위 그늘에서 푸르게 빛나는 버섯을 찾았다! 「달빛 버섯」을 얻었다. (${itemCount('moon_mushroom') + 1}/3)`, `You found a mushroom glowing blue in the shade of a rock! Got a Moonlight Mushroom. (${itemCount('moon_mushroom') + 1}/3)`));
  },
  async mush2(w) {
    await pickUp(w, 'mush2', 'mush2', 'moon_mushroom', L(`풀숲 사이에서 은은하게 빛나는 버섯을 찾았다! 「달빛 버섯」을 얻었다. (${itemCount('moon_mushroom') + 1}/3)`, `You found a softly glowing mushroom in the grass! Got a Moonlight Mushroom. (${itemCount('moon_mushroom') + 1}/3)`));
  },
  async mush3(w) {
    await pickUp(w, 'mush3', 'mush3', 'moon_mushroom', L(`동굴 구석에서 달빛처럼 빛나는 버섯을 찾았다! 「달빛 버섯」을 얻었다. (${itemCount('moon_mushroom') + 1}/3)`, `You found a mushroom shining like moonlight in a corner of the cave! Got a Moonlight Mushroom. (${itemCount('moon_mushroom') + 1}/3)`));
  },

  async golden_jelly(w) {
    await bountyFight(w, 'golden_jelly', ['golden_jelly'], 'bounty_jelly', L('온몸이 금빛으로 번쩍이는 젤리가 통통 튀고 있다! 현상수배서의 「황금 젤리」다. 무척 단단하고 재빠르다... 도망치기 전에 쓰러뜨려야 한다!', 'A jelly gleaming gold from head to toe is bouncing around! It\'s the Golden Jelly from the bounty poster. Very tough and very quick... Beat it before it runs!'));
  },

  // ═════════ 제2장 : 수정 동굴 ═════════
  async spring_cave(w) {
    await spring(w);
  },

  async merchant(w) {
    await w.say(flag('golemDown') ? L('광부 양반을 구했다며? 대단하구먼! 물건도 넉넉히 들여놨으니 구경하라고.', 'You saved the miner? Impressive! I\'ve restocked plenty, so take a look.') : L('이런 곳에서 손님이라니! 동쪽 통로엔 수정 덩어리 괴물이 버티고 있어. 단단히 준비해 가라고.', 'A customer, down here! There\'s a crystal monster guarding the eastern tunnel. Get well prepared.'), L('떠돌이 상인', 'Wandering Merchant'));
    w.dialog.close();
    await w.openShop('wanderer');
    await w.say(L('행운을 빌지!', 'Good luck!'), L('떠돌이 상인', 'Wandering Merchant'));
  },

  async golem_boss(w) {
    await w.say(L('거대한 수정 골렘이 통로를 막고 있다. 가슴의 수정이 보랏빛으로 맥동한다...', 'A giant crystal golem blocks the tunnel. The crystal in its chest pulses violet...'));
  },

  async bram_cave(w) {
    await w.say(L('이봐, 거기! 그 수정 덩어리를 어떻게 좀 해 주시오!', 'Hey, you there! Do something about that hunk of crystal!'), '???');
  },

  async golemEvent(w) {
    const golem = w.npc('golem_boss');
    const bram = w.npc('bram_cave');
    w.player.dir = 'right';
    await w.say(L('거기 누구 있소?! 이쪽으로 오면 안 되오! 그 수정 덩어리가 깨어났단 말이오!', 'Who\'s there?! Don\'t come this way! That hunk of crystal has woken up!'), '???');
    audio.sfx('dark');
    w.game.shake(4, 500);
    await w.say(L('(수정 골렘이 웅웅 울리며 몸을 일으킨다...)', '(The crystal golem rises with a deep hum...)'));
    await w.say(L('골렘 가슴의 수정이 보라색으로 물들었어요. 녹스가 지나가면서 그림자를 심어 놓은 거예요!', 'The crystal in the golem\'s chest has turned purple. Nox must have planted a shadow in it on the way through!'), SERA);
    await w.say(L('저 안에 사람이 갇혀 있어. 세라, 가자!', 'Someone\'s trapped in there. Sera, let\'s go!'), ARE);
    const r = await w.battle(['crystal_golem'], { boss: true });
    if (r !== 'win') return;
    setFlag('golemDown');
    w.busy = true;
    if (golem) {
      audio.sfx('die');
      w.game.shake(5, 500);
      await tween(golem, { alpha: 0 }, 1000);
      w.removeActor('golem_boss');
    }
    if (bram) {
      await w.walk(bram, ['left', 'left', 'left'], 220);
      bram.dir = 'left';
    }
    await w.say(L('허허, 살았다! 사흘이나 갇혀 있었더니 배가 등가죽에 붙었구먼.', 'Ha ha, I\'m saved! Three days trapped in there, and my stomach\'s stuck to my spine.'), BRAM);
    await w.say(L('나는 브람. 이 동굴에서 삼십 년을 판 광부라오. 덕분에 목숨을 건졌소.', 'The name\'s Bram. I\'ve mined this cave for thirty years. You saved my life.'), BRAM);
    await w.say(L('검은 망토 녀석? 봤지. 별처럼 빛나는 등불을 들고 옛 광부의 길로 빠져나가더군. 그 길 끝엔 호숫가 「은물결 마을」이 있소.', 'The one in the black cloak? I saw them. They slipped out down the old miners\' road with a lantern shining like a star. At the end of that road is Silverwave, by the lake.'), BRAM);
    await w.say(L('녀석이 지나간 뒤로 수정들이 미쳐 날뛰는 바람에 길이 무너져 이 꼴이 났지.', 'After they passed, the crystals went wild, the tunnel collapsed, and I ended up like this.'), BRAM);
    await w.say(L('젊은이 둘만 보내기엔 영 마음이 놓이질 않는군. 이 늙은 곡괭이도 데려가시게. 단단하기로는 동굴 바위 못지않으니!', 'I can\'t let you two youngsters go alone. Take this old pickaxe along. I\'m as tough as the cave rock!'), BRAM);
    w.removeActor('bram_cave');
    w.join('bram');
    audio.sfx('levelup');
    await w.say(L('브람이 동료가 되었다!', 'Bram joined the party!'));
    await w.say(L('아, 그리고... 염치없지만 부탁이 하나 있소.', 'Oh, and... I hate to ask, but I have a favor.'), BRAM);
    await w.say(L('십 년 전 이 동굴이 무너졌을 때, 내 친구 토르가 나를 구하고... 돌아오지 못했소.', 'Ten years ago, when this cave collapsed, my friend Tor saved me... and never made it out.'), BRAM);
    await w.say(L('녀석이 늘 걸고 다니던 펜던트가 동굴 서쪽 막다른 굴 어딘가에 있을 게요. 그걸 은물결 마을에 사는 녀석의 아내, 해나에게 전해 주고 싶소.', 'The pendant Tor always wore should be somewhere in the dead-end tunnel on the west side of the cave. I want to give it to Tor\'s wife, Hanna, in Silverwave.'), BRAM);
    await questStart(w, 'q_pendant', L('광부의 약속', 'The Miner\'s Promise'));
    w.dialog.top = true;
    await w.say(L('(도움말) 브람은 「도발」로 적의 공격을 끌어오고, 「갑옷 부수기」로 적의 방어를 떨어뜨립니다. 동굴 북동쪽 출구로 나가면 은물결 마을입니다.', '(Tip) Bram can draw enemy attacks with Taunt and lower enemy defense with Armor Break. Silverwave is out the cave\'s northeast exit.'));
    w.dialog.top = false;
  },

  async pendant_spot(w) {
    await pickUp(w, 'pendant_spot', 'pendantFound', 'pendant', L('무너진 돌 틈에서 낡은 은 펜던트를 찾았다. 뒷면에 「토르 ♥ 해나」라고 새겨져 있다.', 'You found an old silver pendant among the fallen rocks. "Tor ♥ Hanna" is engraved on the back.'));
    if (w.hasMember('bram')) await w.say(L('...토르 녀석. 이걸 십 년이나 여기 두었구먼. 이제 집에 가자, 친구.', '...Tor, you old fool. Left this here for ten years. Let\'s go home, friend.'), BRAM);
  },

  async ore_spot(w) {
    await pickUp(w, 'ore_spot', 'oreFound', 'crystal_ore', L(`벽에 박힌 커다란 수정 원석을 캐냈다! (${itemCount('crystal_ore') + 1}/3)`, `You dug a large Crystal Ore out of the wall! (${itemCount('crystal_ore') + 1}/3)`));
    if (w.hasMember('bram')) await w.say(L('흠, 결이 아주 좋은 원석이오. 이 정도면 명검이 나오겠어.', 'Hmm, ore with a fine grain. This could make a legendary blade.'), BRAM);
  },

  async queen_spider(w) {
    await bountyFight(w, 'queen_spider', ['spider', 'queen_spider', 'spider'], 'bounty_queen', L('수정으로 뒤덮인 거대한 거미가 둥지를 지키고 있다! 현상수배서의 「여왕 수정거미」다. 새끼들까지 거느리고 있다...', 'A giant spider covered in crystal guards its nest! It\'s the Crystal Spider Queen from the bounty poster, and it has its brood with it...'));
  },

  // ═════════ 제3장 : 은물결 마을 · 안개 늪 ═════════
  async lakeArrive(w) {
    setFlag('arrivedLake');
    w.player.dir = 'down';
    await w.say(L('동굴을 빠져나오자, 넓은 호수와 작은 마을이 눈앞에 펼쳐졌다. 하지만 마을은 짙은 안개에 잠겨 있었다.', 'Leaving the cave, you see a wide lake and a small village spread out before you. But the village is shrouded in thick mist.'));
    await w.say(L('안개가... 한낮인데도 앞이 잘 안 보여요.', 'This mist... it\'s midday and I can barely see.'), SERA);
    await w.say(L('은물결 마을이 원래 이렇지 않은데. 등대 불빛이 호수 끝까지 비추던 곳이라오.', 'Silverwave was never like this. The lighthouse used to light up the whole lake.'), BRAM);
    await w.say(L('녹스의 흔적을 찾아보자. 마을 사람들에게 이야기를 들어 봐야겠어.', 'Let\'s look for traces of Nox. We should talk to the villagers.'), ARE);
    await w.chapterCard(L('제3장', 'Chapter 3'), L('안개 속의 호수', 'The Lake in the Mist'));
    w.dialog.top = true;
    await w.say(L('(도움말) 은물결 마을에는 여관·상점·주점이 있습니다. 여관에서 쉬면 그곳이 쓰러졌을 때 돌아오는 장소가 됩니다.', '(Tip) Silverwave has an inn, shops and a tavern. Resting at an inn makes it the place you return to if your party falls.'));
    w.dialog.top = false;
  },

  async lake_inn(w) {
    await inn(w, 'lake', L('여관 주인 해오라기', 'Heron'), 10, L('물새 여관에 어서 오게.', 'Welcome to the Waterbird Inn.'), L('잘 잤나? 오늘도 호수 바람이 시원하구먼.', 'Sleep well? The lake breeze is lovely again today.'));
  },

  async barkeep(w) {
    if (!flag('rinaJoined')) {
      await w.say(L('어서 오게, 은비늘 주점일세. 검은 로브의 마법사? 흠...', 'Welcome to the Silver Scale Tavern. A mage in a black robe? Hmm...'), L('주점 주인 고래', 'Whale'));
      await w.say(L('그런 건 저기 붉은 머리 아가씨한테 물어보게. 요 몇 달 내내 그림자 교단 뒤만 쫓는 사냥꾼이니까.', 'Ask the red-haired young lady over there. She\'s a hunter who\'s been tailing the Shadow Cult for months.'), L('주점 주인 고래', 'Whale'));
      return;
    }
    await cycle(w, 'barkeepTalk', L('주점 주인 고래', 'Whale'), [
      L('늪의 잠버섯 포자를 마시면 그대로 곯아떨어진다네. 맞으면 깨긴 하지만... 조심하게.', 'Breathe in the spores of a marsh Sleepcap and you\'ll drop like a stone. A hit wakes you up, but... be careful.'),
      L('가마왕두꺼비는 얼음에 약하다지. 몸이 차가워지면 굼떠지거든.', 'They say the Toad King is weak to ice. The cold makes it sluggish.'),
      L('신전의 가고일은 돌덩이라 번개가 잘 먹힌다더군. 대지 기술은 흘려보내고 말이야.', 'The temple gargoyles are stone, so thunder works well on them. Earth skills just roll off, though.'),
      L('현상금 게시판 봤나? 황금 젤리는 눈 깜짝할 새 도망친다네. 한 방에 크게 때려야 해.', 'Seen the bounty board? The Golden Jelly runs off in the blink of an eye. You need to hit it hard and fast.'),
      L('여기 생선 스튜가 일품인데, 안개 때문에 고기가 안 잡혀서 원...', 'Our fish stew is the best around, but with this mist, nobody can catch any fish...'),
    ]);
  },

  async rina_tavern(w) {
    const rina = w.npc('rina_tavern');
    await w.say(L('...뭘 봐? 구경났어?', '...What are you looking at? Enjoying the show?'), L('붉은 머리 사냥꾼', 'Red-Haired Hunter'));
    await w.say(L('검은 로브를 쓴 마법사를 찾고 있어요. 별등불을 들고 이쪽으로 왔다고 들었는데...', 'We\'re looking for a mage in a black robe. We heard they came this way with the Star Lantern...'), ARE);
    await w.say(L('...그 녀석이라면 며칠 전 그림자 교단 놈들이랑 남쪽 늪을 건너갔어. 별의 신전 쪽으로.', '...That one crossed the southern marsh with the Shadow Cult a few days ago. Toward the Star Temple.'), L('붉은 머리 사냥꾼', 'Red-Haired Hunter'));
    await w.say(L('난 리나. 현상금 사냥꾼이야. 그 교단을 쫓고 있지.', 'I\'m Rina. A bounty hunter. I\'m after that cult.'), RINA);
    await w.say(L('교단을요? 왜...?', 'The cult? Why...?'), SERA);
    await w.say(L('...교단에 내 오빠가 있어. 카이. 1년 전에 신전 조사를 나갔다가 돌아오지 않았지.', '...My brother is in that cult. Kai. A year ago he went to investigate the temple and never came back.'), RINA);
    await w.say(L('그리고 얼마 전, 늪 근처에서 교단의 검은 갑옷을 입은 오빠를 봤어. 날 보고도... 못 알아보더라.', 'Then recently, I saw him near the marsh in the cult\'s black armor. He looked right at me... and didn\'t recognize me.'), RINA);
    await w.say(L('우리도 녹스를 쫓고 있어요. 목적지가 같다면, 함께 가요!', 'We\'re chasing Nox too. If we\'re headed the same way, let\'s go together!'), ARE);
    await w.say(L('...흥. 짐만 되지 마. 활 솜씨는 이 호숫가에서 내가 최고니까.', '...Hmph. Don\'t slow me down. I\'m the best archer on this lake.'), RINA);
    if (rina) {
      await w.walk(rina, ['down'], 200);
      w.removeActor('rina_tavern');
    }
    setFlag('rinaJoined');
    w.join('rina');
    audio.sfx('levelup');
    await w.say(L('리나가 동료가 되었다!', 'Rina joined the party!'));
    await w.say(L('늪을 건너려면 다리를 지나야 하는데, 요즘 늪의 주인 「가마왕두꺼비」가 다리를 막고 앉아 있어.', 'To cross the marsh we have to take the bridge, but the marsh\'s master, the Toad King, has been squatting on it lately.'), RINA);
    await w.say(L('녀석이 등대의 수정을 삼켰다는 소문도 있고. 등대지기 노을 할머니가 무척 속상해하셔.', 'Rumor says it swallowed the lighthouse crystal, too. Grandma Noeul, the lighthouse keeper, is heartbroken.'), RINA);
    await w.say(L('그리고 광장의 현상금 게시판도 한번 봐 둬. 짭짤한 일거리가 붙어 있으니까.', 'And check the bounty board in the square. There\'s good money posted there.'), RINA);
    w.dialog.top = true;
    await w.say(L('(도움말) 리나는 「훔치기」로 적의 물건을 빼앗고, 「연속 사격」으로 두 번 공격합니다. 파티는 최대 4명입니다.', '(Tip) Rina can take items from enemies with Steal and attack twice with Double Shot. Your party can have up to 4 members.'));
    w.dialog.top = false;
  },

  async mayor(w) {
    if (flag('kaiDown')) {
      await w.say(L('카이가 돌아왔다니! 신전의 수호기사 집안에 다시 빛이 드는구먼.', 'Kai has returned! Light shines once more on the family of the temple\'s Guardian Knights.'), L('은물결 촌장', 'Mayor of Silverwave'));
      return;
    }
    if (flag('toadDown')) {
      await w.say(L('늪의 두꺼비를 물리쳤다고? 대단하네! 신전은 원래 우리 마을이 대대로 지켜 온 곳이라네.', 'You beat the toad in the marsh? Incredible! Our village has guarded that temple for generations.'), L('은물결 촌장', 'Mayor of Silverwave'));
      await w.say(L('신전 안쪽 문은 세 개의 봉인석으로 잠겨 있다고 전해지지. 봉인석은 동, 서, 북쪽 방에 있다더군.', 'They say the temple\'s inner door is locked by three seal stones, in the east, west and north chambers.'), L('은물결 촌장', 'Mayor of Silverwave'));
      return;
    }
    await w.say(L('외지인이로군. 보다시피 마을이 이 모양이라 대접이 변변찮네.', 'An outsider, eh? As you can see, the village is in a sorry state, so I can\'t offer much.'), L('은물결 촌장', 'Mayor of Silverwave'));
    await w.say(L('한 달 전쯤 그림자 교단이라는 무리가 남쪽 별의 신전에 둥지를 틀었네. 그 뒤로 등대 수정이 사라지고 안개가 걷히질 않아.', 'About a month ago, a group called the Shadow Cult made its nest in the Star Temple to the south. Since then the lighthouse crystal has gone missing and the mist won\'t lift.'), L('은물결 촌장', 'Mayor of Silverwave'));
    await w.say(L('늪으로 가는 길은 마을 남쪽 끝일세. 늪은 독기가 강하니 해독초를 넉넉히 챙기게.', 'The road to the marsh is at the south end of the village. The marsh air is poisonous, so bring plenty of antidotes.'), L('은물결 촌장', 'Mayor of Silverwave'));
  },

  async hanna(w) {
    if (questState('q_pendant') === 1 && itemCount('pendant') > 0) {
      await w.say(L('네? 토르의... 펜던트를요?', 'What? Tor\'s... pendant?'), L('해나', 'Hanna'));
      removeItem('pendant');
      if (w.hasMember('bram')) {
        await w.say(L('...해나. 미안하오. 십 년이나 걸렸구려.', '...Hanna. I\'m sorry. It took me ten years.'), BRAM);
        await w.say(L('브람 씨...! 그이가 마지막까지 브람 씨를 구했다는 이야기, 전해 들었어요.', 'Bram...! I heard that he saved you, right to the very end.'), L('해나', 'Hanna'));
        await w.say(L('저는 한 번도 브람 씨를 원망한 적 없어요. 그이가 지키고 싶었던 사람이 무사하니까요.', 'I\'ve never once blamed you. The person he wanted to protect is safe.'), L('해나', 'Hanna'));
        await w.say(L('......고맙소. 정말로.', '......Thank you. Truly.'), BRAM);
      } else {
        await w.say(L('그이가 늘 걸고 다니던 거예요... 찾아 주셔서 정말 고마워요.', 'He always wore this... Thank you so much for finding it.'), L('해나', 'Hanna'));
      }
      await w.say(L('이건 그이가 저를 지켜 달라며 준 반지예요. 이제 여러분을 지켜 줄 거예요.', 'He gave me this ring to keep me safe. Now it will protect you.'), L('해나', 'Hanna'));
      await getItem(w, 'life_ring');
      await questDone(w, 'q_pendant', L('광부의 약속', 'The Miner\'s Promise'));
      return;
    }
    if (questState('q_pendant') === 2) {
      await w.say(L('펜던트를 창가에 걸어 두었어요. 햇살이 비치면 그이가 웃는 것 같아요.', 'I hung the pendant by the window. When the sun shines on it, it\'s like he\'s smiling.'), L('해나', 'Hanna'));
      return;
    }
    await w.say(L('남편은 광부였어요. 십 년 전 동굴이 무너졌을 때... 돌아오지 못했죠.', 'My husband was a miner. When the cave collapsed ten years ago... he never came back.'), L('해나', 'Hanna'));
    await w.say(L('그래도 이 호숫가가 좋아요. 그이가 좋아하던 곳이거든요.', 'Still, I love this lakeside. It was his favorite place.'), L('해나', 'Hanna'));
  },

  async lake_grocer(w) {
    await w.say(flag('lighthouseLit') ? L('등대가 켜지니 배가 다시 드나들어요! 물건도 잔뜩 들어왔답니다.', 'With the lighthouse lit, the boats are coming and going again! We\'ve got lots of new stock.') : L('어서 오세요~ 안개 때문에 배가 안 들어와서 물건이 조금 비싸요. 미안해요!', 'Welcome~ The mist is keeping the boats away, so prices are a bit high. Sorry!'), L('잡화점 주인 소라', 'Sora the Grocer'));
    w.dialog.close();
    await w.openShop('lake_items');
  },

  async lake_smith(w) {
    await w.say(flag('toadDown') ? L('늪이 뚫렸다고? 덕분에 좋은 광석이 들어왔지. 새로 벼린 무기들을 구경해!', 'The marsh is clear? Thanks to you, good ore is coming in. Take a look at my freshly forged weapons!') : L('물결 무기점이다. 늪이나 신전에 간다면 이 정도 무기는 있어야지.', 'Welcome to Ripple Arms. If you\'re heading to the marsh or the temple, you\'ll need weapons like these.'), L('무기점 주인 강철', 'Steele'));
    w.dialog.close();
    await w.openShop('lake_arms');
  },

  async jeweler(w) {
    await w.say(L('진주 보석상에 어서 오세요. 장신구는 한 사람당 하나씩, 숨은 힘을 지니고 있답니다.', 'Welcome to Pearl Jewelers. Each person can wear one accessory, and each has a hidden power.'), L('보석상 진주', 'Pearl'));
    w.dialog.close();
    await w.openShop('lake_acc');
  },

  async hangyeol(w) {
    if (questState('q_letter') === 1 && itemCount('letter') > 0) {
      await w.say(L('새벽마을에서 오셨다고요? 어머니가... 편지를요?', 'You came from Dawnvale? My mother... sent a letter?'), L('어부 한결', 'Hangyeol'));
      removeItem('letter');
      await w.say(L('(한결은 편지를 읽으며 코끝을 훌쩍였다.)', '(Hangyeol sniffles while reading the letter.)'));
      await w.say(L('안개 때문에 배가 끊겨서 소식을 못 전했어요. 어머니 걱정이 많으셨겠네...', 'The mist stopped the boats, so I couldn\'t send word. She must have been so worried...'), L('어부 한결', 'Hangyeol'));
      await w.say(L('답장은 제가 바로 보낼게요. 이건 고마움의 표시예요. 바람을 타는 부적이라 몸이 가벼워질 거예요.', 'I\'ll write back right away. Here\'s a token of thanks. It\'s a charm that rides the wind. It\'ll make you feel light on your feet.'), L('어부 한결', 'Hangyeol'));
      await getItem(w, 'wind_charm');
      await questDone(w, 'q_letter', L('어머니의 편지', 'A Mother\'s Letter'));
      return;
    }
    if (flag('lighthouseLit')) await w.say(L('등대가 다시 켜지니 은빛 물고기들이 돌아왔어요! 오늘은 만선이에요!', 'With the lighthouse lit, the silver fish are back! A full catch today!'), L('어부 한결', 'Hangyeol'));
    else await w.say(L('안개 때문에 물고기가 영 안 잡히네요... 등대 불빛이 있어야 물고기들이 모이거든요.', 'I can\'t catch a thing in this mist... The fish only gather when the lighthouse is shining.'), L('어부 한결', 'Hangyeol'));
  },

  async noeul(w) {
    const q = questState('q_lighthouse');
    if (q === 1 && itemCount('lighthouse_gem') > 0) {
      await w.say(L('이 빛은... 등대 수정! 정말 찾아 왔구나!', 'This light... the lighthouse crystal! You really found it!'), L('등대지기 노을', 'Noeul'));
      removeItem('lighthouse_gem');
      w.dialog.close();
      await w.fadeOut(500);
      audio.sfx('warp');
      setFlag('lighthouseLit');
      await wait(700);
      await w.fadeIn(800);
      audio.sfx('levelup');
      await w.say(L('등대 꼭대기에 다시 불이 켜졌다! 따스한 빛줄기가 호수를 가로지르자, 마을을 뒤덮었던 안개가 걷혀 간다.', 'The light atop the lighthouse shines again! As its warm beam sweeps across the lake, the mist that covered the village begins to lift.'));
      await w.say(L('고맙다, 얘들아. 이 할미가 평생 지켜 온 빛이란다.', 'Thank you, children. I\'ve tended this light all my life.'), L('등대지기 노을', 'Noeul'));
      if (w.hasMember('rina')) {
        await w.say(L('...할머니. 오빠는 꼭 데려올게요.', '...Grandma. I\'ll bring my brother home, I promise.'), RINA);
        await w.say(L('리나야... 그래, 너라면 할 수 있어. 카이가 돌아오면 등대 아래서 셋이 저녁을 먹자꾸나.', 'Rina... Yes, you can do it. When Kai comes home, the three of us will have dinner under the lighthouse.'), L('등대지기 노을', 'Noeul'));
      }
      await w.say(L('이건 내가 등대를 지키며 밤을 지새울 때 쓰던 방울이란다. 졸음 따위는 싹 달아나지.', 'This is the bell I used to stay awake on my night watches. It chases away any drowsiness.'), L('등대지기 노을', 'Noeul'));
      await getItem(w, 'awake_charm');
      await getGold(w, 500);
      await questDone(w, 'q_lighthouse', L('꺼진 등대', 'The Dark Lighthouse'));
      return;
    }
    if (q === 2) {
      await w.say(flag('kaiDown') ? L('카이가 돌아왔단다. 등대도, 우리 집도 다시 환해졌구나.', 'Kai has come home. The lighthouse and our home are bright again.') : L('등대가 다시 빛나니 마음이 놓이는구나. 리나와 카이도 저 빛을 보고 있겠지.', 'With the lighthouse shining again, I can rest easy. I\'m sure Rina and Kai can see its light, too.'), L('등대지기 노을', 'Noeul'));
      return;
    }
    await w.say(L('이 등대는 오십 년 동안 한 번도 꺼진 적이 없었단다. 그런데 한 달 전, 그림자 교단 놈들이 등대 수정을 훔쳐 갔어.', 'This lighthouse never went dark once in fifty years. But a month ago, the Shadow Cult stole its crystal.'), L('등대지기 노을', 'Noeul'));
    if (w.hasMember('rina')) await w.say(L('할머니, 이분들이 도와주기로 했어요.', 'Grandma, these folks are going to help us.'), RINA);
    await w.say(L('늪의 가마왕두꺼비가 그 수정을 삼켰다는구나. 혹시 되찾게 되면 꼭 가져다주렴.', 'They say the Toad King in the marsh swallowed it. If you get it back, please bring it to me.'), L('등대지기 노을', 'Noeul'));
    if (q === 0) await questStart(w, 'q_lighthouse', L('꺼진 등대', 'The Dark Lighthouse'));
  },

  async lighthouse(w) {
    await w.say(flag('lighthouseLit') ? L('등대 꼭대기에서 따스한 빛이 호수 멀리까지 퍼져 나간다.', 'A warm light spreads far across the lake from the top of the lighthouse.') : L('붉은 줄무늬 등대다. 꼭대기의 등불은 차갑게 꺼져 있다.', 'A red-striped lighthouse. The lamp at the top is cold and dark.'));
  },

  async sailor(w) {
    await cycle(w, 'sailorTalk', L('뱃사람 파도', 'Wade the Sailor'), [
      flag('lighthouseLit') ? L('안개가 걷혔으니 다시 바다... 아니 호수로 나갈 수 있겠어! 고맙다고!', 'The mist is gone, so I can head back out to sea... er, lake! Thanks!') : L('이런 안개 속에서 배를 띄웠다간 호수 귀신이 된다고.', 'Set sail in this mist and you\'ll end up a lake ghost.'),
      L('돌아가는 날개 알지? 그걸 쓰면 한 번 가 본 마을로 순식간에 돌아갈 수 있다고. 뱃사람의 필수품이지.', 'Know about Return Wings? Use one to fly back to any village you\'ve visited. A sailor\'s must-have.'),
    ]);
  },

  async lake_kid(w) {
    await cycle(w, 'lakeKidTalk', L('꼬마 조약돌', 'Little Pebble'), [
      L('형아, 누나! 현상금 게시판에 그려진 황금 젤리 봤어? 진짜 금으로 만들어졌을까?', 'Hey! Did you see the Golden Jelly on the bounty board? Do you think it\'s made of real gold?'),
      L('등대 할머니네 리나 누나는 활로 날아가는 새도 맞힌대!', 'They say Rina, the lighthouse granny\'s girl, can shoot a bird in flight!'),
      L('신전에는 별을 지키는 영혼이 산대. 할머니가 그랬어!', 'A spirit that guards the stars lives in the temple. Grandma said so!'),
    ]);
  },

  async old_hunter(w) {
    await cycle(w, 'hunterTalk', L('늙은 사냥꾼', 'Old Hunter'), [
      L('늪에 간다고? 보랏빛 진창은 밟지 말게. 독이 오르지. 해독 부적이 있으면 걱정 없고.', 'Going to the marsh? Don\'t step in the purple mud. It\'s poisonous. With an Antidote Charm, you\'ve nothing to worry about.'),
      L('가마왕두꺼비는 몸이 상하면 늪의 진흙으로 상처를 메운다네. 몰아칠 때 한꺼번에 몰아쳐야 해.', 'When the Toad King gets hurt, it patches its wounds with marsh mud. When you attack, give it everything at once.'),
      L('그 두꺼비가 「대해일」을 준비하면 다들 방어 자세를 잡게. 정면으로 맞으면 뼈도 못 추리네.', 'When that toad readies its Tidal Wave, everyone should Guard. Take it head-on and there won\'t be anything left of you.'),
    ]);
  },

  async kai_lake(w) {
    if (flag('umbraDown')) {
      await w.say(L('리나를 지켜 줘서 고맙다. 이 은혜는 신전 수호기사의 이름으로 꼭 갚겠다.', 'Thank you for protecting Rina. I\'ll repay this debt on my honor as a Guardian Knight of the temple.'), KAI);
      return;
    }
    await w.say(L('할머니께서... 아무 말 없이 안아 주셨다. 나는 용서받을 자격도 없는데.', 'Grandma... just held me without a word. I don\'t even deserve forgiveness.'), KAI);
    await w.say(L('움브라는 사람 마음의 가장 깊은 소원을 미끼로 쓴다. 너희는 흔들리지 마라.', 'Umbra uses the deepest wishes of the heart as bait. Don\'t let it shake you.'), KAI);
  },

  async bounty_board(w) {
    const q = questState('q_bounty');
    const done = ['bounty_jelly', 'bounty_queen', 'bounty_golem'].filter((k) => flag(k)).length;
    if (q === 2) {
      await w.say(L('게시판에 「현상금 지급 완료 — 은물결 사냥꾼 조합」이라는 도장이 찍혀 있다.', 'The board is stamped "Bounty Paid — Silverwave Hunters\' Guild."'));
      return;
    }
    if (q === 1 && done >= 3) {
      await w.say(L('세 괴물을 모두 쓰러뜨렸다! 게시판 옆 상자에 보고서를 넣자, 사냥꾼 조합의 보상이 나왔다.', 'All three monsters defeated! You drop your report in the box beside the board, and the Hunters\' Guild\'s reward comes out.'));
      await getGold(w, 1500);
      await getItem(w, 'star_necklace');
      if (w.hasMember('rina')) await w.say(L('...이 정도면 호숫가 최고의 사냥꾼 자리는 너희한테 양보해야겠네. 조금만.', '...Guess I\'ll have to hand you the title of best hunter on the lake. Just a little.'), RINA);
      await questDone(w, 'q_bounty', L('현상수배: 세 괴물', 'Wanted: Three Monsters'));
      return;
    }
    if (q === 1) {
      await w.say(L(`현상수배 진행 상황: ${done}/3 처치. (메뉴 → 퀘스트에서 위치를 확인하자)`, `Bounty progress: ${done}/3 defeated. (Check locations under Menu → Quests.)`));
      return;
    }
    await w.say(L('「현상수배」 — 은물결 사냥꾼 조합\n① 황금 젤리 (속삭이는 숲)  ② 여왕 수정거미 (수정 동굴)  ③ 고대 골렘 (별의 신전)', 'WANTED — Silverwave Hunters\' Guild\n1. Golden Jelly (Whispering Woods)  2. Crystal Spider Queen (Crystal Cave)  3. Ancient Golem (Star Temple)'));
    await w.say(L('"셋 모두 처치 시 1500 골드와 조합의 보물 「별빛 목걸이」를 지급함. 매우 위험하니 실력에 자신 있는 자만 도전할 것."', '"Defeat all three for 1500 gold and the Guild\'s treasure, the Starlight Necklace. Extremely dangerous. Only the truly skilled need apply."'));
    const r = await w.ask(L('현상수배를 받을까?', 'Take the bounty?'), [L('받는다', 'Accept'), L('그만둔다', 'Not now')], '', 1);
    if (r === 0) await questStart(w, 'q_bounty', L('현상수배: 세 괴물', 'Wanted: Three Monsters'));
  },

  async marshEnter(w) {
    setFlag('marshTalk');
    if (w.hasMember('rina')) {
      await w.say(L('여기서부터 안개 늪이야. 보랏빛 진창은 밟지 마. 독이 오르니까.', 'This is where the Misty Marsh begins. Don\'t step in the purple mud. It\'s poisonous.'), RINA);
      await w.say(L('길 위에도 몬스터가 나와. 특히 잠버섯 포자는 조심해. 한번 잠들면 맞기 전엔 안 깨.', 'Monsters show up on the path too. Watch out for Sleepcap spores. Once you fall asleep, you won\'t wake up until something hits you.'), RINA);
    } else {
      await w.say(L('축축한 안개가 피부에 달라붙는다. 보랏빛 진창에서 독한 냄새가 올라온다...', 'Damp mist clings to your skin. A foul smell rises from the purple mud...'));
    }
  },

  async toad_boss(w) {
    await w.say(L('거대한 두꺼비가 다리 앞을 떡하니 막고 있다. 불룩한 배 속에서 푸른 빛이 새어 나온다.', 'A huge toad squats in front of the bridge, blocking the way. A blue light leaks from its bulging belly.'));
  },

  async toadEvent(w) {
    const toad = w.npc('toad_boss');
    w.player.dir = 'down';
    audio.sfx('bump');
    w.game.shake(3, 300);
    await w.say(L('개굴... 이 다리는... 교단 님들의 것... 아무도... 못 지나간다... 개굴.', 'Croak... this bridge... belongs to the cult... no one... shall pass... croak.'), L('가마왕두꺼비', 'Toad King'));
    if (w.hasMember('rina')) await w.say(L('저 녀석 배 속에서 빛이 새어 나와. 등대 수정이 틀림없어!', 'Light is leaking from its belly. That has to be the lighthouse crystal!'), RINA);
    if (w.hasMember('bram')) await w.say(L('두꺼비 주제에 말은 잘하는구먼. 한번 혼쭐을 내 줍시다!', 'Quite the talker, for a toad. Let\'s teach it a lesson!'), BRAM);
    const r = await w.battle(['toad_king'], { boss: true });
    if (r !== 'win') return;
    setFlag('toadDown');
    w.busy = true;
    if (toad) {
      audio.sfx('die');
      await tween(toad, { alpha: 0 }, 900);
      w.removeActor('toad_boss');
    }
    if (itemCount('lighthouse_gem') === 0) addItem('lighthouse_gem');
    audio.sfx('item');
    await w.say(L('가마왕두꺼비가 「등대 수정」을 토해 내고 늪 속으로 달아났다!', 'The Toad King spat out the Lighthouse Crystal and fled into the marsh!'));
    if (w.hasMember('rina')) await w.say(L('이걸 노을 할머니께 가져다드리면 등대를 다시 켤 수 있을 거야. ...급한 건 아니니까, 먼저 신전부터 가도 돼.', 'If we bring this to Grandma Noeul, she can light the lighthouse again. ...It\'s not urgent, so we can go to the temple first.'), RINA);
    await w.say(L('다리 너머로 별의 신전이 보인다. 신전 앞에는 작은 야영지가 있는 것 같다.', 'You can see the Star Temple beyond the bridge. There seems to be a small camp in front of it.'));
  },

  async spring_marsh(w) {
    await spring(w);
  },

  async temple_merchant(w) {
    await w.say(L('또 만났구먼! 신전 앞까지 장사하러 온 상인은 나밖에 없을걸? 대신 값은 좀 받겠네.', 'We meet again! I bet I\'m the only merchant who\'d sell right at the temple\'s doorstep. Prices are a bit steeper, though.'), L('떠돌이 상인', 'Wandering Merchant'));
    w.dialog.close();
    await w.openShop('temple_merchant');
  },

  // ═════════ 제4장 : 별의 신전 ═════════
  async templeArrive(w) {
    setFlag('templeArrive');
    w.player.dir = 'up';
    await w.chapterCard(L('제4장', 'Chapter 4'), L('별의 신전', 'The Star Temple'));
    await w.say(L('여기가 별의 신전... 공기가 차갑고 맑아요. 그런데 그 사이로 그림자 기운이 스며 있어요.', 'So this is the Star Temple... The air is cold and clear. But there\'s a shadowy presence seeping through it.'), SERA);
    if (w.hasMember('rina')) await w.say(L('안쪽에 기척이 있어. 오빠도... 분명 여기 있어.', 'I can sense someone inside. My brother... he\'s definitely here.'), RINA);
    if (w.hasMember('bram')) await w.say(L('천장이 이렇게 높은 건 처음 보오. 옛사람들은 별에 닿고 싶었나 보구먼.', 'I\'ve never seen a ceiling this high. The ancients must have wanted to touch the stars.'), BRAM);
    w.dialog.top = true;
    await w.say(L('(도움말) 북쪽 안쪽 문은 빛의 장막으로 막혀 있습니다. 동·서·북쪽 방의 봉인석을 모두 밝히세요.', '(Tip) The inner door to the north is blocked by a curtain of light. Light up the seal stones in the east, west and north chambers.'));
    w.dialog.top = false;
  },

  async gate_l(w) {
    await w.say(L(`빛의 장막이 길을 막고 있다. 봉인석이 모두 빛나야 열릴 것 같다. (${sealCount()}/3)`, `A curtain of light blocks the way. It looks like every seal stone must shine for it to open. (${sealCount()}/3)`));
  },
  async gate_r(w) {
    await w.say(L(`빛의 장막이 길을 막고 있다. 봉인석이 모두 빛나야 열릴 것 같다. (${sealCount()}/3)`, `A curtain of light blocks the way. It looks like every seal stone must shine for it to open. (${sealCount()}/3)`));
  },

  async seal1(w) {
    if (flag('seal1')) {
      await w.say(L('동쪽 봉인석이 푸르게 빛나고 있다.', 'The east seal stone is glowing blue.'));
      return;
    }
    await w.say(L('봉인석에 손을 대 보았지만 아무 반응이 없다. 옆에 서 있는 희미한 영혼이 이쪽을 바라보고 있다...', 'You touch the seal stone, but nothing happens. A faint spirit standing beside it is watching you...'));
  },

  async spirit(w) {
    if (flag('seal1')) {
      await w.say(L('별을 섬기는 자들이여. 그림자는 빛을 이길 수 없다. 빛이 서로를 비추는 한.', 'You who serve the stars: shadow cannot defeat light, so long as lights shine upon one another.'), L('신전의 영혼', 'Temple Spirit'));
      return;
    }
    await w.say(L('......별의 길을 걷는 자들이여. 봉인을 풀려면 마음을 보여라. 세 가지를 묻겠다.', '......You who walk the path of stars. To break the seal, show me your hearts. I will ask three questions.'), L('신전의 영혼', 'Temple Spirit'));
    const qs: [string, string[], number][] = [
      [L('그대들이 지나온 숲. 그 숲을 지키던 이는 누구였는가?', 'The woods you passed through. Who was it that guarded them?'), [L('숲늑대의 왕', 'King of the Wolves'), L('고목 수호자', 'Treant Guardian'), L('황금 젤리', 'Golden Jelly')], 1],
      [L('그림자를 가장 크게 상처 입히는 힘은 무엇인가?', 'What power wounds shadow most deeply?'), [L('어둠', 'Darkness'), L('대지', 'Earth'), L('빛', 'Light')], 2],
      [L('별의 길을 끝까지 걷는 자에게 가장 필요한 것은?', 'What does one who walks the path of stars to its end need most?'), [L('함께 걷는 동료', 'Companions to walk with'), L('끝없는 힘', 'Endless power'), L('산더미 같은 황금', 'Mountains of gold')], 0],
    ];
    for (const [q, opts, ans] of qs) {
      const r = await w.ask(q, opts, L('신전의 영혼', 'Temple Spirit'), -1);
      if (r !== ans) {
        audio.sfx('buzz');
        await w.say(L('......틀렸다. 마음이 흐려져 있구나. 그림자를 이겨 내고 다시 오라!', '......Wrong. Your heart is clouded. Overcome the shadows and return!'), L('신전의 영혼', 'Temple Spirit'));
        await w.battle(['wisp', 'wisp']);
        return;
      }
      audio.sfx('confirm');
    }
    await w.say(L('......좋다. 그대들의 마음은 별처럼 맑구나.', '......Good. Your hearts are as clear as the stars.'), L('신전의 영혼', 'Temple Spirit'));
    setFlag('seal1');
    audio.sfx('spring');
    await checkSeals(w);
  },

  async seal2(w) {
    if (flag('seal2')) {
      await w.say(L('서쪽 봉인석이 푸르게 빛나고 있다.', 'The west seal stone is glowing blue.'));
      return;
    }
    await w.say(L('봉인석 한가운데 별 모양 홈이 비어 있다. 무언가 끼워져 있었던 것 같다... 방 안을 살펴보자.', 'There\'s an empty star-shaped slot in the middle of the seal stone. Something must have fit here... Let\'s search the room.'));
  },

  async mimic_chest(w, self) {
    await w.say(L('봉인석 앞에 낡은 보물상자가 놓여 있다.', 'An old treasure chest sits in front of the seal stone.'));
    const r = await w.ask(L('열어 볼까?', 'Open it?'), [L('연다', 'Open'), L('그만둔다', 'Not now')], '', 1);
    if (r !== 0) return;
    if (self) self.frameOverride = 1;
    audio.sfx('dark');
    w.game.shake(4, 400);
    await w.say(L('상자가 날카로운 이빨을 드러냈다! 미믹이다!', 'The chest bares its sharp teeth! It\'s a Mimic!'));
    const res = await w.battle(['mimic'], { boss: true });
    if (res !== 'win') {
      if (self) self.frameOverride = undefined;
      return;
    }
    w.removeActor('mimic_chest');
    await w.say(L('미믹이 쓰러지며 별 모양의 조각을 뱉어 냈다. 봉인석의 홈에 꼭 맞을 것 같다!', 'The Mimic collapses and spits out a star-shaped shard. It looks like a perfect fit for the seal stone\'s slot!'));
    setFlag('seal2');
    audio.sfx('spring');
    await checkSeals(w);
  },

  async cultAmbush(w) {
    w.player.dir = 'up';
    audio.sfx('dark');
    await w.say(L('봉인석에 손대지 마라! 움브라 님의 잠을 방해하는 자들이여!', 'Hands off the seal stone! You dare disturb Lord Umbra\'s slumber?!'), L('그림자 신도', 'Shadow Cultist'));
    if (w.hasMember('rina')) await w.say(L('움브라...? 녹스가 교단의 우두머리가 아니었어?', 'Umbra...? Wasn\'t Nox the leader of the cult?'), RINA);
    await w.say(L('어리석은 것들. 녹스 따위는 움브라 님의 손발에 불과하다. 그림자에 삼켜져라!', 'Fools. Nox is nothing but Lord Umbra\'s puppet. Be swallowed by shadow!'), L('그림자 신도', 'Shadow Cultist'));
    const r = await w.battle(['cultist', 'skel_knight', 'cultist'], { canFlee: false });
    if (r !== 'win') return;
    setFlag('cultBeaten');
    await w.say(L('신도들이 검은 연기가 되어 흩어졌다. 방 안쪽의 봉인석을 밝히자.', 'The cultists scatter into black smoke. Let\'s light the seal stone at the back of the room.'));
  },

  async seal3(w) {
    if (flag('seal3')) {
      await w.say(L('북쪽 봉인석이 푸르게 빛나고 있다.', 'The north seal stone is glowing blue.'));
      return;
    }
    await w.say(L('봉인석에 손을 얹자, 별빛이 손끝을 타고 흘러 들어간다...', 'As you lay a hand on the seal stone, starlight flows in through your fingertips...'));
    setFlag('seal3');
    audio.sfx('spring');
    await checkSeals(w);
  },

  async ancient_golem(w) {
    await bountyFight(w, 'ancient_golem', ['ancient_golem'], 'bounty_golem', L('이끼 낀 거대한 골렘이 눈을 붉게 빛내며 움직이기 시작한다! 현상수배서의 「고대 골렘」이다. 불과 대지에는 끄떡도 하지 않을 것 같다...', 'A giant mossy golem begins to move, its eyes glowing red! It\'s the Ancient Golem from the bounty poster. Fire and earth don\'t look like they\'ll even scratch it...'));
  },

  async kai_boss(w) {
    await w.say(L('검은 갑옷의 기사가 제단 앞을 지키고 서 있다.', 'A knight in black armor stands guard before the altar.'));
  },

  async kaiEvent(w) {
    const kaiObj = w.npc('kai_boss');
    w.player.dir = 'up';
    for (const f of w.followers) f.dir = 'up';
    audio.stopMusic();
    await wait(300);
    if (w.hasMember('rina')) await w.say(L('오빠!!', 'Kai!!'), RINA);
    await w.say(L('......리나. 아니, 그 이름은 버렸다. 나는 움브라 님의 검.', '......Rina. No, I have cast that name aside. I am Lord Umbra\'s sword.'), L('그림자 기사', 'Shadow Knight'));
    if (w.hasMember('rina')) await w.say(L('정신 차려! 할머니가 매일 등대 아래서 오빠를 기다리셔!', 'Snap out of it! Grandma waits for you under the lighthouse every single day!'), RINA);
    audio.sfx('dark');
    w.game.shake(3, 400);
    await w.say(L('크윽... 머리가... 물러서라, 리나! 그림자가... 너를 베라고 속삭인다!', 'Ngh... my head... Get back, Rina! The shadow... is whispering for me to cut you down!'), L('그림자 기사', 'Shadow Knight'));
    await w.say(L('카이 씨 가슴의 검은 수정... 저게 카이 씨를 조종하고 있어요!', 'The black crystal on Kai\'s chest... that\'s what\'s controlling him!'), SERA);
    await w.say(L('리나, 저 수정을 부수면 카이 씨를 되찾을 수 있어!', 'Rina, if we break that crystal, we can get Kai back!'), ARE);
    if (w.hasMember('rina')) await w.say(L('...알았어. 오빠, 조금 아프더라도 참아!', '...Got it. Hang in there, Kai, this might hurt a little!'), RINA);
    const r = await w.battle(['shadow_knight'], { boss: true });
    if (r !== 'win') return;
    setFlag('kaiDown');
    w.busy = true;
    if (kaiObj) {
      audio.sfx('warp');
      await tween(kaiObj, { alpha: 0 }, 900);
      w.removeActor('kai_boss');
    }
    const kai = w.spawn('kai_temple', 'kai', 17, 5, 'down');
    kai.alpha = 0;
    await tween(kai, { alpha: 1 }, 700);
    await w.say(L('검은 수정이 산산이 부서지며, 갑옷 속에서 붉은 머리의 청년이 무릎을 꿇었다.', 'The black crystal shatters, and a red-haired young man falls to his knees inside the armor.'));
    await w.say(L('...리나...? 네가... 왜 여기에...', '...Rina...? Why... are you here...'), KAI);
    if (w.hasMember('rina')) await w.say(L('바보 오빠...! 1년이나... 얼마나 찾았는지 알아?!', 'You idiot...! A whole year... Do you know how hard I looked for you?!'), RINA);
    await w.say(L('...미안하다. 들어 줘. 시간이 없어.', '...I\'m sorry. Listen. There\'s no time.'), KAI);
    await w.say(L('1년 전, 신전 지하에서 「움브라」라는 그림자를 만났다. 놈은 별이 태어나기 전부터 있던 밤... 사람 마음속 가장 깊은 소원을 파고들지.', 'A year ago, beneath the temple, I met a shadow called Umbra. It is the night that existed before the stars were born... It worms into the deepest wishes of the heart.'), KAI);
    await w.say(L('녹스라는 마법사도 놈에게 홀렸어. 십 년째 그림자 잠에 빠진 여동생 「루나」를 깨워 주겠다는 말에 넘어가서... 별등불의 빛을 뒤집는 의식을 하고 있다.', 'The mage Nox fell under its spell too. Umbra promised to wake Nox\'s little sister Luna, who has been trapped in shadow-sleep for ten years... Now Nox is performing a ritual to invert the Star Lantern\'s light.'), KAI);
    await w.say(L('녹스에게... 동생이...?', 'Nox... has a sister...?'), SERA);
    await w.say(L('하지만 그건 거짓이야. 뒤집힌 별빛은 움브라를 깨울 뿐이다. 놈은 이 세상을 영원한 밤으로 덮을 생각이야.', 'But it\'s a lie. Inverted starlight will only awaken Umbra. It means to cover this world in eternal night.'), KAI);
    await w.say(L('그럼 서둘러야겠군. 그 의식이 끝나기 전에!', 'Then we have to hurry, before the ritual is complete!'), ARE);
    await w.say(L('이 검을 가져가라. 신전 수호기사에게 대대로 전해지던 「새벽검」이다. 그림자에 물든 내 손에는 더는 어울리지 않아.', 'Take this sword. It\'s the Dawn Blade, passed down through generations of the temple\'s Guardian Knights. My shadow-stained hands no longer deserve it.'), KAI);
    await getItem(w, 'dawn_blade');
    await w.say(L('나는 할머니께 돌아가 용서를 빌겠다. 리나... 반드시 살아서 돌아와.', 'I\'ll go back to Grandma and beg her forgiveness. Rina... come back alive, no matter what.'), KAI);
    if (w.hasMember('rina')) await w.say(L('...당연하지. 오빠야말로 할머니한테 혼날 각오나 해 둬.', '...Obviously. You\'d better get ready for the scolding Grandma\'s going to give you.'), RINA);
    await tween(kai, { alpha: 0 }, 900);
    w.removeActor('kai_temple');
    audio.play(w.map.music, true);
    await w.say(L('제단 뒤의 계단이 그림자 심연으로 이어져 있다. 차가운 바람이 아래에서 불어온다...', 'The stairs behind the altar lead down into the Shadow Abyss. A cold wind blows up from below...'));
    await w.chapterCard(L('종장', 'Finale'), L('그림자 심연', 'The Shadow Abyss'));
  },

  // ═════════ 종장 : 그림자 심연 ═════════
  async spring_depths(w) {
    await spring(w);
  },

  async depthsVoice(w) {
    setFlag('depthsVoice');
    audio.sfx('dark');
    w.game.shake(3, 600);
    await w.say(L('......누구냐. 빛이 닿지 않는 이곳까지 기어 들어온 자는.', '......Who is it? Who has crawled all the way down here, where no light reaches?'), L('어둠 속의 목소리', 'Voice in the Dark'));
    await w.say(L('녹스의 목소리예요...! 이 앞부터는 정말 조심해야 해요.', 'That\'s Nox\'s voice...! We need to be really careful from here on.'), SERA);
    if (w.hasMember('bram')) await w.say(L('북쪽 방에 샘이 보이는구먼. 저기서 숨을 고르고 가세.', 'There\'s a spring in the north room. Let\'s catch our breath there first.'), BRAM);
  },

  async nox(w) {
    await w.say('......', L('그림자 마법사 녹스', 'Nox, Shadow Mage'));
  },

  async lantern_altar(w) {
    await w.say(flag('noxDown') ? L('별등불이 제단 위에서 눈부시게 타오르며 일행을 지켜 주고 있다.', 'The Star Lantern blazes brilliantly on the altar, watching over the party.') : L('별등불이 차가운 제단 위에서 보랏빛으로 일렁이고 있다.', 'The Star Lantern flickers violet on the cold altar.'));
  },

  async luna_crystal(w) {
    await w.say(L('보랏빛 수정 속에 흰 옷을 입은 소녀가 잠들어 있다. 숨결조차 느껴지지 않는다...', 'A girl in white sleeps inside a violet crystal. You can\'t even sense her breathing...'));
  },

  async nox_free(w) {
    await w.say(L('......부탁한다. 녀석을 쓰러뜨려 줘. 등불의 빛은 내가 끝까지 붙잡고 있겠다.', '......Please. Defeat that thing. I\'ll hold on to the lantern\'s light until the very end.'), NOX);
  },

  async umbra_map(w) {
    await w.say(L('거대한 그림자가 수정 위에서 일렁이고 있다...', 'A giant shadow wavers above the crystal...'));
  },

  async noxEvent(w) {
    w.player.dir = 'up';
    for (const f of w.followers) f.dir = 'up';
    audio.stopMusic();
    await wait(300);
    await w.say(L('...여기까지 왔나. 별등불을 되찾으러 왔겠지, 꼬마 기사.', '...So you made it this far. You\'ve come to take back the Star Lantern, I suppose, little knight.'), L('그림자 마법사 녹스', 'Nox, Shadow Mage'));
    await w.say(L('하지만 돌려줄 수 없다. 이 빛을 뒤집으면 루나가... 내 동생이 깨어난다. 움브라가 약속했어.', 'But I can\'t give it back. If I invert this light, Luna... my sister will wake up. Umbra promised.'), L('그림자 마법사 녹스', 'Nox, Shadow Mage'));
    await w.say(L('녹스! 카이 씨에게 들었어요. 움브라는 당신을 속이고 있어요! 뒤집힌 별빛은 그림자를 깨울 뿐이에요!', 'Nox! Kai told us everything. Umbra is deceiving you! Inverted starlight will only awaken the shadow!'), SERA);
    await w.say(L('닥쳐라! 십 년이다... 십 년 동안 루나는 저 수정 속에서 한 번도 눈을 뜨지 않았어!', 'Silence! Ten years... For ten years, Luna hasn\'t opened her eyes once inside that crystal!'), L('그림자 마법사 녹스', 'Nox, Shadow Mage'));
    await w.say(L('마법 학교도, 별의 신전도, 아무도 루나를 구하지 못했다. 그림자 마법만이 유일한 길이었어!', 'Not the academy, not the Star Temple. No one could save Luna. Shadow magic was the only way!'), L('그림자 마법사 녹스', 'Nox, Shadow Mage'));
    await w.say(L('그래서 마을 사람들이 어둠에 떨어도 괜찮다는 건가요? 루나가 깨어나서 그런 세상을 보면... 기뻐할까요?', 'So it\'s fine if the villagers tremble in the dark? If Luna woke up and saw a world like that... would she be happy?'), ARE);
    if (w.hasMember('rina')) await w.say(L('나도 오빠를 잃었었어. 그래도 다른 사람을 희생시킬 생각은 안 해!', 'I lost my brother too. But I\'d never sacrifice other people!'), RINA);
    await w.say(L('......시끄럽다. 너희가 뭘 알아! 방해한다면 모두 어둠 속에 잠들게 해 주마!', '......Shut up. What do you know?! If you stand in my way, I\'ll put you all to sleep in the dark!'), L('그림자 마법사 녹스', 'Nox, Shadow Mage'));
    audio.sfx('dark');
    w.game.shake(6, 600);
    const r = await w.battle(['nox'], { boss: true, music: 'boss' });
    if (r !== 'win') return;
    setFlag('noxDown');
    w.busy = true;
    const nox = w.npc('nox');
    await w.say(L('...왜... 별빛이 이렇게 따뜻한 거지... 루나가 좋아하던 빛이었는데......', '...Why... is the starlight so warm... It was the light Luna loved......'), L('그림자 마법사 녹스', 'Nox, Shadow Mage'));
    if (nox) {
      audio.sfx('warp');
      await tween(nox, { alpha: 0 }, 900);
      w.removeActor('nox');
    }
    const freed = w.spawn('nox_free', 'nox_free', 13, 5, 'right');
    freed.alpha = 0;
    await tween(freed, { alpha: 1 }, 600);
    await wait(300);
    // 움브라 등장
    audio.sfx('dark');
    w.game.shake(8, 1200);
    await w.say(L('크크크... 수고했다, 녹스. 별의 힘을 충분히 뒤집어 주었구나.', 'Heh heh heh... Well done, Nox. You\'ve inverted more than enough of the stars\' power.'), '???');
    const umbra = w.spawnObj(objDef('depths', 'umbra_map'));
    umbra.alpha = 0;
    await tween(umbra, { alpha: 1 }, 1400);
    await w.say(L('나는 움브라. 별이 태어나기 전부터 있던 밤. 네 동생의 꿈속에 숨어 십 년 동안 힘을 모았지.', 'I am Umbra, the night that was before the stars were born. I hid in your sister\'s dreams and gathered strength for ten years.'), UMBRA);
    await w.say(L('......뭐라고? 루나를... 루나를 가둔 게 네놈이었나!', '......What? It was you... You were the one who trapped Luna?!'), NOX);
    await w.say(L('이제 별등불만 삼키면 나는 완전해진다. 영원한 밤의 시작이다!', 'Now I need only swallow the Star Lantern to become whole. Eternal night begins!'), UMBRA);
    await umbraBattle(w, true);
  },

  async umbraEvent(w) {
    w.player.dir = 'up';
    for (const f of w.followers) f.dir = 'up';
    await w.say(L('돌아왔나, 별의 아이들. 몇 번을 와도 밤은 끝나지 않는다.', 'You\'ve returned, children of the stars. Come as many times as you like. The night will not end.'), UMBRA);
    await umbraBattle(w, false);
  },
};

async function umbraBattle(w: WorldScene, first: boolean) {
  audio.sfx('levelup');
  await w.game.fadeTo(0.7, 300, [255, 240, 190]);
  await w.game.fadeTo(0, 700, [255, 240, 190]);
  fullRestore();
  await w.say(first ? L('그때, 제단 위의 별등불이 눈부시게 타올랐다! 따스한 별빛이 일행을 감싼다. HP와 MP가 모두 회복되었다!', 'Just then, the Star Lantern on the altar blazes brilliantly! Warm starlight surrounds the party. HP and MP fully restored!') : L('별등불이 다시 타오르며 일행을 감싼다. HP와 MP가 모두 회복되었다!', 'The Star Lantern blazes again and surrounds the party. HP and MP fully restored!'));
  if (first) {
    await w.say(L('......꼬마 기사. 부탁이다. 녀석을 쓰러뜨려 줘. 루나를... 되찾아 줘. 남은 마력으로 등불의 빛을 지키겠다.', '......Little knight. I\'m begging you. Defeat that thing. Bring Luna... back to me. I\'ll protect the lantern\'s light with what magic I have left.'), NOX);
    await w.say(L('맡겨 주세요. 모두, 가자!', 'Leave it to me. Everyone, let\'s go!'), ARE);
  }
  const r = await w.battle(['umbra'], { boss: true, bg: 'void', music: 'final' });
  if (r !== 'win') return;
  setFlag('umbraDown');
  w.busy = true;
  const umbra = w.npc('umbra_map');
  await w.say(L('말도 안 돼... 고작 별빛 따위에... 이 밤이... 끝난다고......', 'Impossible... Mere starlight... ending... this night......'), UMBRA);
  if (umbra) {
    audio.sfx('die');
    w.game.shake(8, 1000);
    await tween(umbra, { alpha: 0 }, 1500);
    w.removeActor('umbra_map');
  }
  await w.game.fadeTo(1, 900, [255, 255, 255]);
  const crystal = w.npc('luna_crystal');
  if (crystal) w.removeActor('luna_crystal');
  w.spawn('luna', 'luna', 17, 3, 'down');
  const nox = w.npc('nox_free');
  if (nox) {
    nox.x = 16;
    nox.y = 4;
    nox.px = 16 * 32;
    nox.py = 4 * 32;
    nox.dir = 'up';
  }
  await w.game.fadeTo(0, 1200, [255, 255, 255]);
  audio.play('ending', true);
  await w.say(L('그림자의 수정이 부서지고, 그 안에서 잠들어 있던 소녀가 천천히 눈을 떴다.', 'The crystal of shadow shatters, and the girl sleeping inside slowly opens her eyes.'));
  await w.say(L('......오빠...? 긴 꿈을 꿨어. 깜깜한 곳이었는데... 누군가 계속 별빛을 비춰 줬어.', '......Big brother...? I had a long dream. It was so dark... but someone kept shining starlight on me.'), LUNA);
  await w.say(L('루나......! 루나...!', 'Luna......! Luna...!'), NOX);
  await w.say(L('...미안하다. 나는 용서받지 못할 짓을 했다. 마을 사람들에게도... 무릎 꿇고 사과하겠다.', '...I\'m sorry. What I did is unforgivable. I\'ll get on my knees and apologize to the villagers, too.'), NOX);
  await w.say(L('함께 돌아가요. 별등불을 제자리에 돌려놓으러. 사과는... 촌장님이 받아 주실 거예요.', 'Let\'s go back together and return the Star Lantern to its place. As for the apology... I\'m sure the Elder will accept it.'), ARE);
  if (w.hasMember('bram')) await w.say(L('허허, 잘됐구먼. 오늘 같은 날은 다 같이 한 잔 해야지!', 'Ha ha, wonderful. A day like this calls for a drink together!'), BRAM);
  if (w.hasMember('rina')) await w.say(L('...해피엔딩은 질색인데. 오늘만큼은 봐줄게.', '...I hate happy endings. But I\'ll let it slide, just for today.'), RINA);
  await w.say(L('해냈어요, 아렌! 어서 마을로 돌아가요. 모두 기다리고 있을 거예요!', 'We did it, Aren! Let\'s hurry back to the village. Everyone will be waiting!'), SERA);
  await w.fadeOut(1400);
  w.game.replace(new EndingScene());
}
