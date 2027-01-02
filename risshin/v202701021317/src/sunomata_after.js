import { hideScreen } from './screens.js';
import { showPaywall, bundleOfferOk, TENKA1 } from './paywall.js';

// 12/30 K1990（?k1230uri=1・既定切）：墨俣に勝った後だけ読み込む一枚。無料の戦の終わりを「続きが気になる」所にする。
//   絵＝墨俣から稲葉山城へ向かう矢印と、霧の奥の稲葉山（assets/thumbs/inabayama.webp）。字は題と台詞の一行だけ。
//   買える場で、まだ持っていなければ、その場でまとめ買いの札（paywall.js の showPaywall・旗入でまとめ買いが一番上）を開く。
//   出所：墨俣の築城は永禄九年（1566）、稲葉山城の落城は永禄十年（1567）八月（『信長公記』首巻）。弥五郎はまだ足軽の組の者なので、絵に本人の姿は描かない。
export const SUNOMATA_AFTER = {
  title: '次の戦　稲葉山城',
  who: '木下藤吉郎', line: '墨俣に城は立った。次は稲葉山、斎藤の城じゃ。',
};

export function sunomataAfterScene(onNext) {
  let done = false;
  hideScreen();
  const root = document.getElementById('screen');
  root.hidden = false; root.className = '';
  const s = SUNOMATA_AFTER;
  const offer = !TENKA1 && bundleOfferOk();   // 天下布武期（?tenka1=1）は稲葉山も無料：ここでは買う札を出さず、予告だけ
  // K1993：買う札を出す勝ちでは、城下へ戻った時の評価の窓（review_ask.js）を出さない（勝った直後の一番気分の良い所を買う札に譲る）
  if (offer) import('./review_ask.js').then((m) => m.holdForBuy()).catch(() => {});
  const pic = new URL('../assets/thumbs/inabayama.webp', import.meta.url).href;
  root.innerHTML = `<style>
      .suno-after{box-sizing:border-box;width:min(960px,100%);margin:auto;padding:16px;color:var(--washi)}
      .suno-after h2{font-size:24px;margin:4px 0 10px;color:var(--iro-kin-2,#e7c873)}
      .suno-after-layout{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:22px;align-items:center}
      .suno-after .pic{position:relative;border-radius:8px;overflow:hidden;border:1px solid var(--iro-kin-4,#8a7348);aspect-ratio:16/9;background:var(--iro-sumi-3,#24291f)}
      .suno-after .pic img{display:block;width:100%;height:100%;object-fit:cover;filter:brightness(.72) saturate(.85);animation:suno-zoom 9s ease-out forwards}
      .suno-after .pic::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 62% 40%,transparent 30%,rgba(8,6,4,.78) 100%)}
      .suno-after .pic svg{position:absolute;inset:0;width:100%;height:100%;z-index:1}
      .suno-after blockquote{margin:0 0 12px;padding:8px 12px;border-left:3px solid var(--iro-kin,#c2a25a);background:var(--iro-sumi-2,#242018);font-size:17px;line-height:1.7}
      .suno-after button{min-height:48px;width:100%;font-size:17px;margin-top:8px}
      .suno-after button:focus-visible{outline:3px solid var(--iro-kin-2,#e6c578);outline-offset:3px}
      @keyframes suno-zoom{from{transform:scale(1.0)}to{transform:scale(1.08)}}
      @media (prefers-reduced-motion:reduce){.suno-after .pic img{animation:none}}
      @media(max-height:520px) and (min-width:650px){.suno-after{padding:8px 16px}.suno-after h2{font-size:20px;margin:2px 0 6px}.suno-after-layout{gap:16px}}
      @media(max-width:649px){.suno-after-layout{grid-template-columns:1fr;gap:12px}}
    </style><section class="suno-after" aria-label="次の戦の予告">
      <div class="suno-after-layout">
      <div class="pic"><img src="${pic}" alt="" decoding="async">
        <svg viewBox="0 0 160 90" role="img" aria-label="墨俣から稲葉山城へ。">
          <g fill="none" stroke="var(--iro-kin-2,#f0d085)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="4 3">
            <path d="M22 76 Q60 70 92 40"/></g>
          <path d="M86 40 L94 37 L92 46 Z" fill="var(--iro-kin-2,#f0d085)"/>
          <circle cx="20" cy="77" r="3.2" fill="var(--iro-washi-0,#fff3d7)"/>
          <g transform="translate(100 26)" fill="var(--iro-shu,#c8553d)" stroke="var(--iro-washi-0,#fff3d7)" stroke-width=".8">
            <path d="M0 10 L7 0 L14 10 Z"/><rect x="2" y="10" width="10" height="6"/></g>
        </svg></div>
      <div><h2></h2>
        <blockquote><b></b><br><span></span></blockquote>
        <button type="button" class="btn primary" id="b-next">${offer ? '続きを遊ぶ' : '戦功の評定へ進む'}</button>
        ${offer ? '<button type="button" class="btn" id="b-later">あとで</button>' : ''}
      </div></div></section>`;
  root.querySelector('h2').textContent = s.title;
  document.title = `${s.title}｜戦国立身`;
  root.querySelector('b').textContent = s.who;
  root.querySelector('blockquote span').textContent = `「${s.line}」`;
  const go = () => { if (done) return; done = true; hideScreen(); onNext(); };
  const button = root.querySelector('#b-next');
  // 買える時は、その場でまとめ買いの札。買えても閉じても、そのまま戦功の評定へ（出口を無くさない）
  button.onclick = () => { if (done) return; if (offer) showPaywall(go, go, 'oda'); else go(); };
  const later = root.querySelector('#b-later');
  if (later) later.onclick = go;
  button.focus({ preventScroll: true });
}
