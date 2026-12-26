// K1479（kaito 12/25「画質が悪すぎる、高画質にして正式なタイトル画面にしたいから」・写真 docs/kaito_refs_all/k1479_title_gashitsu_1225.webp）：
//   K1446 の題の画面の作り（置き場・釦の働き）はそのまま、ぼけていた物だけを差し替える。
//   字：絵に焼かず、本物の字（Shippori Mincho B1 太さ800・この画面の字だけに絞った同梱の字 約7KB）を金の色で重ねる＝どの倍率の画面でも縁がくっきり。
//   背：見本の絵の拡大でなく、ゲームの本物の戦場を 7680×4320 で描いて 3840×2160 に縮めた一枚（携帯は 2796×1290＝iPhone 3倍の画面の実寸）。
//   K1500（kaito 12/25「タイトル名をまっすぐにして」）：題と添え字は傾けず水平に
//   ?try=1 の裏・?k1479=0 で K1446 のまま
const BG = new URL('../assets/story/title_k1479.webp', import.meta.url).href;
const BG_SP = new URL('../assets/story/title_k1479_sp.webp', import.meta.url).href;
const FONT = new URL('../assets/fonts/shippori_b1_800_k1479.woff2', import.meta.url).href;

export const K1479 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1479') : true);

const H = 'html.k1446.k1479';
const CSS = `
@font-face{font-family:"Risshin K1479";src:url("${FONT}") format("woff2");font-weight:100 900;font-display:block}
${H} #k31bg .bg{background:#07090a url("${BG}") 64% 40%/cover;filter:none}
${H} #k31bg .bg::after{background:radial-gradient(ellipse 34% 20% at 20% 91%,#07090ab0,transparent 100%)}
@media (max-height:500px){${H} #k31bg .bg{background-image:url("${BG_SP}")}}
#k79t{display:none}
${H} #k79t{--fs:min(12.4vw,27vh);display:block;position:absolute;left:max(6.2vw,env(safe-area-inset-left,0px));top:10vh;font-family:"Risshin K1479",var(--title);font-weight:800;white-space:nowrap}
${H} #k79t .t{position:relative;display:block;font-size:var(--fs);line-height:1.12;letter-spacing:.01em;filter:drop-shadow(0 .03em .02em #000c) drop-shadow(0 .05em .16em #000)}
${H} #k79t .t i{font-style:normal;display:block}
${H} #k79t .t i+i{position:absolute;left:0;top:0}
${H} #k79t .e{color:#4a2c08;-webkit-text-stroke:.03em #4a2c08}
${H} #k79t .h{color:#fff4c4;transform:translate(-.006em,-.009em)}
${H} #k79t .g{color:transparent;background:linear-gradient(180deg,#fbe9ac 14%,#e8c263 30%,#b67d22 45%,#94601a 50%,#f6dc8c 53%,#e2b551 66%,#a86f1c 80%,#6f430e 92%);-webkit-background-clip:text;background-clip:text}
${H} #k79t .s{display:block;margin:calc(var(--fs)*.10) 0 0 .2em;font-size:calc(var(--fs)*.235);line-height:1.3;letter-spacing:.3em;color:#f8f3e6;text-shadow:0 .04em .06em #000,0 0 .5em #000,0 0 .2em #000}
${H}.k1446 #screen #tt-home .title-act>.btn,${H}.k1446 #screen #tt-home .title-act>.btn.primary.primary{font-family:"Risshin K1479",var(--title)!important}
`;

// k1446Title の後に一度呼ぶ。scr＝#screen の中身
export function k1479Title(scr) {
  const root = document.documentElement;
  if (!K1479 || !scr || !root.classList.contains('k1446')) return;   // K1446 の画面の上にだけ重ねる（英語・K1446 が切の時は前のまま）
  const bg = document.getElementById('k31bg'); if (!bg) return;
  if (!document.getElementById('k1479-css')) { const st = document.createElement('style'); st.id = 'k1479-css'; st.textContent = CSS; document.head.appendChild(st); }
  root.classList.add('k1479');
  if (!document.getElementById('k79t')) {   // 見た目だけの字（読み上げは元の h1 が持つ。#k31bg は aria-hidden で、題を離れる時に K1431 が外す）
    const t = document.createElement('div'); t.id = 'k79t';
    t.innerHTML = '<span class="t"><i class="e">戦国立身</i><i class="h">戦国立身</i><i class="g">戦国立身</i></span><span class="s">乱戦を、斬り抜けろ。</span>';
    bg.appendChild(t);
  }
}
