import { HIST_OUTCOME, outcomeLines } from './battle_outcome.js';
import { F84LEAK } from './f84_leak.js';
import { K1756C4, OWARI } from './k1756c4.js';
import { tr } from './i18n.js';
// 12/25 F24（K564・?f24leak=1 の時だけ）：勝ちの札の待ち（討ち取ったりの字の後・12 秒で外す）を ?f84leak と同じく、戦の片付けで切る（題へ戻った後に前の戦を持たない）
const F24LEAK = typeof location !== 'undefined' && /[?&]f24leak=1(&|$)/.test(location.search);
// 12/23 F84（K727・?f84leak=1 の時だけ）：「討ち取ったり」の字を待つ時間待ちが rt を閉じ込め、戦を出た後も前の戦（Battle）が残った（稲葉山を終わりまで遊んで題へ戻した後のヒープの写し）。
//   待ちは弱い参照（WeakRef）だけを持つ別の関数で立てる（閉じ包みに rt を入れない）。戦が手放されていれば何もしない
function waitVictoryWeak(ref, wait) { setTimeout(() => { const r = ref.deref(); if (!r) return; r._victoryWaiting = false; if (!r.ended) showVictory(r); }, wait); }
// 勝った時の大きな札（kaito 11/2 P「合戦に勝利・この戦を攻略をはっきり」「終わった後の待ちを短く」）。
// 戦が決まった瞬間に画面の真ん中へ金の題字を出し、少し後に結果の画面へ進む。押せばすぐ結果へ。
const CSS = `
#victory-card { position:fixed; inset:0; z-index:21; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; cursor:pointer;
  background:radial-gradient(ellipse at 50% 50%, rgba(var(--iro-sumi-0-c,10,8,6),.62) 0%, rgba(var(--iro-sumi-0-c,10,8,6),.35) 45%, rgba(var(--iro-sumi-0-c,10,8,6),0) 75%); animation:vc-in .5s ease-out both; }
#victory-card h2 { margin:0; font-family:var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif; font-weight:800; letter-spacing:.16em; font-size:clamp(40px, 11vh, 84px); line-height:1.1;
  background:linear-gradient(180deg,var(--iro-kin-1,#fff1c4) 0%,var(--iro-kin-2,#e6bf62) 45%,var(--iro-kin-4,#a87a2c) 100%); -webkit-background-clip:text; background-clip:text; color:transparent; filter:drop-shadow(0 3px 4px rgba(0,0,0,.9)); }
#victory-card p { margin:0; padding:6px 22px; font-family:var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif; font-size:clamp(18px, 4.4vh, 28px); font-weight:700; letter-spacing:.2em; color:var(--iro-washi-0,#fff3e2);
  background:linear-gradient(90deg, rgba(var(--iro-shu-4-c,142,42,29),0), rgba(var(--iro-shu-4-c,142,42,29),.92) 18%, rgba(var(--iro-shu-4-c,142,42,29),.92) 82%, rgba(var(--iro-shu-4-c,142,42,29),0)); text-shadow:0 1px 2px #000; animation:vc-in .5s ease-out .5s both; }
@keyframes vc-in { from { opacity:0; transform:scale(1.06); } to { opacity:1; transform:none; } }
body.rm #victory-card, body.rm #victory-card p { animation:none; }
/* 勝ちの札の間は右上の任務の行を隠す（勝った後も「遠藤直経を止めよ」「木戸で寄せ手を防ぐ」が残った。姉川・志賀の写真 owner-3 11/15）。両軍の人数は残す */
body:has(#victory-card) #hud #h-prog .pg-goals li { visibility:hidden !important; }
/* 11/17 K358（手取川・信貴山の写真）：行だけ隠すと「目標」の見出しと空の枠が残った。見出しも隠し、両軍の人数が無い時は枠ごと隠す */
html:root body:has(#victory-card) #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog .pg-goals h3 { display:none !important; }   /* 戦ごとの札の見出しの指定（#hud#hud#hud…）より強く */
html:root body:has(#victory-card) #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog:not(:has(#armybar:not([hidden]))) { visibility:hidden !important; }
/* 11/27 クラウドか（窓口の写真 k722/d09 高天神（一））：armybar が [hidden] でなく CSS で見えないだけの戦では、行を隠した後に中身の無い黒い枠が右上に残った。枠ごと隠し、両軍の人数だけは見える時に残す（visibility は子で戻せる） */
html:root body:has(#victory-card) #hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog#h-prog { visibility:hidden !important; }
html:root body:has(#victory-card) #hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog#h-prog #armybar:not([hidden]) { visibility:visible !important; }
/* 11/18 クラウドす（真田丸 874×402 の写真）：勝ちの札の真ん中に、近くの将の名札（本多政重）が重なっていた。札の間は野の名札を隠す */
body:has(#victory-card) .field-names { visibility:hidden !important; }
@media (prefers-reduced-motion:reduce) { #victory-card, #victory-card p { animation:none; } }
`;
// 退き口を果たす戦は「勝利」と言わない
export const DUTY = new Set(['kanegasaki', 'mikatagahara', 'honnoji', 'shiga', 'tedorigawa', 'saika', 'k11_sanadamaru', 'sanadamaru', 't06_hetsugi', 't03b_nagakute', 'k05_ueda', 'k04_kuisegawa', 'okawachi']);   // 11/8 critic60：大河内の夜攻めは押し返された戦（城は一月後の和睦で受け取る）。「合戦に勝利」と呼ばない   // 雑賀は川を越えられず和議で終わる・真田丸は寄せ手が撃ち崩されて退く・戸次川は大敗の退き口（勝ちと呼ばない）   // 長久手は羽柴方の大負け（池田・森が討たれる）   // 第二次上田は徳川の先手が押し返されて退いた小競り合い

export function showVictory(rt) {
  if (document.getElementById('victory-card') || rt.def.dojo || rt.def.town) return;
  // 「討ち取ったり」の大きな字が消えてから勝利の札を出す（二つが重ならないように）
  const wait = (rt.flags?.killWordRealUntil || 0) - performance.now();
  if (wait > 0 && !rt._victoryWaiting) {
    rt._victoryWaiting = true;
    if (F84LEAK || F24LEAK) waitVictoryWeak(new WeakRef(rt), wait);
    else setTimeout(() => { rt._victoryWaiting = false; if (!rt.ended) showVictory(rt); }, wait);
    return;
  }
  if (!document.getElementById('victory-style')) {
    const st = document.createElement('style'); st.id = 'victory-style'; st.textContent = CSS; document.head.appendChild(st);
  }
  const el = document.createElement('div');
  el.id = 'victory-card';
  el.setAttribute('role', 'status');
  const F = rt._fall?.F;   // 落城の戦は「勝利」と言わず、城ごとの言葉（castle_fall_data.js）
  // 落城の筆の字がもう出ていれば、同じ言葉を札で重ねない（11/16 owner-1）。
  if (F && rt._fall?.word) return;
  el.innerHTML = F ? `<h2>${F.word}</h2>${F.sub ? `<p>${F.sub}</p>` : ''}` : `<h2>${rt.def.victoryTitle || rt.def.winWord || (DUTY.has(rt.def.key) || HIST_OUTCOME[rt.def.key] ? '務めを果たした' : '合戦に勝利')}</h2><p>${HIST_OUTCOME[rt.def.key] ? outcomeLines(rt.def.key, true).join('<br>') : rt.def.victoryCaption || (DUTY.has(rt.def.key) ? '生きて戦を終えた' : '敵を退けた')}</p>`;   // 歴史で負ける戦は合戦と任務を分けて（battle_outcome.js）
  const ow = K1756C4 && !F && !rt.def.winWord && !rt.def.victoryTitle && !rt.def.victoryCaption && OWARI[rt.def.key];
  if (ow) el.innerHTML = `<h2>${tr(ow[0])}</h2><p>${tr(ow[1])}</p>`;
  el.addEventListener('click', (e) => { e.stopPropagation(); if (rt.over && !rt.ended) rt.endT = Math.min(rt.endT ?? 0.01, 0.01); });
  document.body.appendChild(el);
  const off = () => el.remove();
  rt.cleanupTasks?.add(off);
  const offT = setTimeout(off, 12000);
  // 12/23 F84（?f84leak=1 の時だけ）：勝ちで締めて題へ戻った後も、12 秒の待ちが off を持ち、同じ閉じ包みの rt（札を押す口が掴む）から前の戦（Battle）が丸ごと残った
  //   （F51 の十戦続けの勝ちで締めた d11・小谷・稲葉山・一回ずつの流しのヒープの写しの根からの道はこれ一本）。戦の片付けで待ちも消す（札は off が外す）
  if (F84LEAK || F24LEAK) rt.cleanupTasks?.add(() => clearTimeout(offT));
}
