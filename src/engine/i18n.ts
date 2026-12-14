// 언어 설정: 한국어 / 영어
// 언어는 부팅할 때 한 번 정해진다. 바꾸면 페이지를 다시 불러와서 모든 문장(모듈 상수 포함)을 새 언어로 만든다.
export type Lang = 'ko' | 'en';

const KEY = 'starlantern.lang';

function detect(): Lang {
  const m = /lang=(ko|en)/.exec(location.hash);
  if (m) return m[1] as Lang;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'ko' || saved === 'en') return saved;
  } catch {
    /* 저장소 사용 불가 */
  }
  // CrazyGames 판은 포털 규칙에 따라 항상 영어로 시작한다 (한국어는 타이틀의 Language에서)
  if (document.documentElement.classList.contains('cg')) return 'en';
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  return langs.some((l) => l?.toLowerCase().startsWith('ko')) ? 'ko' : 'en';
}

export const LANG: Lang = detect();

/** 현재 언어에 맞는 문장을 고른다 */
export function L(ko: string, en: string): string {
  return LANG === 'en' ? en : ko;
}

/** 언어를 바꾸고 다시 불러온다 */
export function setLang(l: Lang) {
  if (l === LANG) return;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* 저장소 사용 불가: 주소의 #lang= 으로 대신한다 */
  }
  location.hash = 'lang=' + l;
  location.reload();
}
