import { defineConfig, type Plugin } from 'vite';

// CrazyGames용 빌드(`vite build --mode crazygames`)에서만 SDK 스크립트를 넣고,
// 포털 화면에 맞게 제목줄·키 안내를 숨기는 cg 클래스를 붙인다.
function crazyGames(on: boolean): Plugin {
  return {
    name: 'crazygames-sdk',
    transformIndexHtml(html) {
      if (!on) return html;
      return html
        .replace('<html lang="en">', '<html lang="en" class="cg">')
        .replace(/<meta name="claude:search"[^>]*>\n?/, '')
        .replace('</head>', '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n</head>');
    },
  };
}

// base './' → 빌드 결과를 어느 폴더(또는 하위 경로)에 올려도 동작하도록 상대 경로 사용
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [crazyGames(mode === 'crazygames')],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    outDir: mode === 'crazygames' ? 'dist-crazygames' : 'dist',
  },
}));
