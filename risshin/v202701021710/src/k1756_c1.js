// K1756 C1（kaito 12/28「文句表のまとめに優先度をつけて全部直して」・まとめ 1-1 画面と案内）：
//   文句表で何十戦にも出た「画面をふさぐ札・印・手ほどき」を、戦ごとでなく皆が通るこの一か所で削る（CLAUDE.md 2 章 Simple is the best）。
//   字や印は足さない。出す時間を短くする・小さくする・透かす・消す、の四つだけ。
//   12/29 K1794（kaito「普段にも入れて」「許す」）で既定は入。?k1756c1=0 で前に戻る。紙：docs/specs/k1756_c1_1228.md
export const K1756C1 = typeof location !== 'undefined' && !/[?&]k1756c1=0(&|$)/.test(location.search);
// カメラの旗（12/29 K1794 で既定は入・?k1756c1cam=0 で前）と、カメラと本人の間の木を透かすための入れ物（本人の x・z・効くか）。player_camera.js が毎コマ書き、world_vegetation.js の木の材質が読む
export const K1756CAM = typeof location !== 'undefined' && !/[?&]k1756c1cam=0(&|$)/.test(location.search);
// K1825（kaito 12/29「地図とミッションが幅取りすぎて右上が見づらい」）：右上の地図と任務の札を、携帯でもパソコンでも画面の丈に合わせた大きさへ。?k1825=0 で前。紙：docs/specs/k1825_migiue_1229.md
export const K1825 = K1756C1 && !/[?&]k1825=0(&|$)/.test(location.search);
export const K56SEG = { value: new Float32Array([0, 0, 0, 0]) };

// K1916（12/31）：名札を小さくする CSS の scale は、位置を書く transform の translate にも掛かる（400,200 と書いた札が 289,146 に出た）。全戦の将の名が頭から左上へ離れていた。
//   小ささは field_signs.js の placeName の倍率へ移す。?k1916h=0 で前
export const NA7 = K1756C1 && !/[?&]k1916h=0(&|$)/.test(location.search);
const CSS = `
/* 01 戦の名の札（下の真ん中）：出て 5 秒で消す */
html.k1756c1 #k1297-name { animation: k56-out 5s forwards !important; }
@keyframes k56-out { 0%, 80% { opacity: 1; } 100% { opacity: 0; visibility: hidden; } }
/* 02・11 右上の人数と任務の札・小地図：小さく・透かし、人数は一行に */
html.k1756c1:root body #hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog.goal-mode, html.k1756c1:root body #hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog { max-width: 206px !important; min-width: 0 !important; width: auto !important; padding: 4px 8px !important; background: rgba(14,12,10,.5) !important; }
html.k1756c1 body #hud #h-prog #armybar { width: 100% !important; }
html.k1756c1 body #hud #armybar .n { white-space: nowrap !important; font-size: 13px !important; letter-spacing: 0 !important; }
html.k1756c1 body #hud #battle-goal-list { font-size: 13px !important; line-height: 1.3 !important; }
html.k1756c1 body #jk-map { scale: .74; transform-origin: top right; opacity: .85; }
/* K1825 右上：地図は画面の丈の 14%（56〜126px）で角に、札はそのすぐ左に字の幅だけ。戦ごとの札の形（#hud を五つ重ねた物まで在る）より強くするため重ねて書く */
html.k1825 { --k1825-map: clamp(56px, 14vh, 126px); --k1825-hashi: 8px; }
html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #jk-map#jk-map { scale: none; box-sizing: border-box !important; width: var(--k1825-map) !important; height: var(--k1825-map) !important; border-width: 1px !important; top: calc(8px + env(safe-area-inset-top, 0px)) !important; right: calc(var(--k1825-hashi) + env(safe-area-inset-right, 0px)) !important; }
html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog { width: max-content !important; min-width: 0 !important; max-width: min(212px, 26vw) !important; top: calc(8px + env(safe-area-inset-top, 0px)) !important; right: calc(var(--k1825-hashi) + var(--k1825-map) + 6px + env(safe-area-inset-right, 0px)) !important; padding: 1px 6px !important; background: rgba(14,12,10,.38) !important; border: 0 !important; box-shadow: none !important; text-shadow: 0 1px 2px #000, 0 0 3px #000; }
html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog :is(.pg-goals, .pg-goals ul, .pg-goals li) { min-height: 0 !important; margin: 0 !important; padding: 0 !important; }
html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog .pg-goals li, html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog .pg-goals li :is(span, b, i, em) { font-size: 12px !important; line-height: 1.2 !important; letter-spacing: 0 !important; }
/* パソコン（丈 501px 以上）：二行の任務の字が札の下の縁に寄って見えた（余り 2px）。上下の余白を広げ、地を濃く */
@media (min-height: 501px) { html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog { padding: 5px 8px 6px !important; background: rgba(14,12,10,.5) !important; } }
@media (min-height: 700px) { html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog .pg-goals li, html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog .pg-goals li :is(span, b, i, em) { font-size: 15px !important; } html.k1825.k1756c1:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog { max-width: 270px !important; } }
/* 04 始まりの手ほどきの絵（目・手・左右の矢印）：出さない。飛ばすの釦は小さく */
html.k1756c1 #v18-coach { display: none !important; }
html.k1756c1 #tc .march-skip { scale: .78; transform-origin: right center; opacity: .85; }
/* 06 指図・刀へ・降りるなどの小さい釦：透かし、押した時だけはっきり */
html.k1756c1 #tc .tb:not(.big):not(.sq):not(.side-btn) { filter: opacity(.55); }
html.k1756c1 #tc .tb:not(.big):active, html.k1756c1 #tc .tb.glow { filter: none; }
/* 08 上の真ん中の大きな丸い印（行き先の向き）：小さく・透かす */
html.k1756c1 #k1268-arrow { scale: .62; transform-origin: top center; opacity: .7; }
/* 09 走る時の橙の移動の丸（116px の橙の縁・橙の玉・走る人の印）：縁は生成りのまま透かし、玉だけ淡い橙、走る人の印は出さない */
html.k1756c1 #tc .stick.run { border-color: rgba(236,228,210,.55) !important; opacity: .6; }
html.k1756c1 #tc .stick.run i { background: rgba(240,150,90,.45) !important; }
html.k1756c1 #tc .stick .runico { display: none !important; }
/* 10 任務の札の下の砂時計と白い棒：出さない（何を量るか分からない） */
html.k1756c1 #k1491 { display: none !important; }
/* 07 大きな名札：小さく。12 赤い▼：小さく、一度に六つまで */
html.k1756c1 #hud #markers .mk { scale: .72; }
html.k1756c1 #hud #markers .mk b { font-size: 12px !important; }
${NA7 ? '' : 'html.k1756c1 #hud .field-name { scale: .7; }'}
html.k1756c1 #hud .enemy-tris span { font-size: 17px !important; }
html.k1756c1 #hud .enemy-tris span:nth-child(n+7):not(.tn) { display: none !important; }
html.k1756c1 #hud #foe-marks > div { scale: .8; }
/* 13 大きな✓と段の印の帯：帯は出さず、✓は小さく */
html.k1756c1 #g18-stamp .mi-row { display: none !important; }
html.k1756c1 #g18-stamp { scale: .6; }
/* 12/29 同じ 13 の残り：行き先に着いた「済み」の印（96px）は真ん中の兵を隠さない大きさに。07 の残り：将に出会った時の名の大字（44px・真ん中）は残して小さく、体より上へ */
html.k1756c1 #hud #cp-clear { scale: .62; }
html.k1756c1 #hud .enc-name { font-size: clamp(20px, 2.8vw, 26px) !important; top: 25% !important; }
/* 14 台詞の帯：真ん中（主人公の体）から外し、左上の釦の下へ細く */
html.k1756c1 body #k782sub { left: calc(12px + env(safe-area-inset-left, 0px)) !important; right: auto !important; top: calc(58px + env(safe-area-inset-top, 0px)) !important; bottom: auto !important;
  transform: none !important; max-width: min(300px, 36vw) !important; font-size: 13px !important; line-height: 1.35 !important; padding: 4px 8px !important; text-align: left !important; }
/* 15 戦の中の字の手ほどき（移動の丸の「ここまで倒すと走る」など）：出さない */
html.k1756c1 #tc-stick > :first-child { display: none !important; }
html.k1756c1 #tc-hint { display: none !important; }
`;

export function installK1756C1() {
  if (!K1756C1 || typeof document === 'undefined' || document.getElementById('k1756c1-css')) return;
  document.documentElement.classList.add('k1756c1'); if (K1825) document.documentElement.classList.add('k1825');
  const st = document.createElement('style'); st.id = 'k1756c1-css'; st.textContent = CSS;
  document.head.appendChild(st);
}
installK1756C1();
