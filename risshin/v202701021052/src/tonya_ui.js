// 問屋（K598・docs/home_economy_1121.md の頭の修正版）。ホームから直に入る店（城下町の施設ではない）。出陣の前の支度（hub.js preCard）からも［問屋へ］。
//   openTonya(G, { onClose, tab }) で画面の上に開く。閉じたら onClose()（開いた画面はそのまま残る）。
//   銭は筋書きの G.kan（貫）を文の数で「銭 4,850」と書く。小判はオンラインの箱（online/house.js の toyo.kin）。銭そのものは現金で売らない（小判から替えるだけ）。
//   品は今の作りをそのまま使う：鎧と槍・刀は state.js の ITEMS（着けた物が戦の姿と強さに効く）、筒の違いは gun_kinds.js、馬は HORSES、兵は choku.js（直属兵＝組の名簿）。
//   課金だけの最強の品は作らない。おすすめは今の位と次の戦から3〜5品（攻略に要る物としては出さない）。
import { isDaimyo } from './kabuto_jisaku.js';
import { bun } from './k1916v.js';
import { openKabuto, kabutoMark } from './kabuto_ui.js';
import { ITEMS, HORSES, BATTLES, RANKS, ladderStep, addKan, save } from './state.js';
import { ZENI1 } from './zeni1.js';   // K2011 ?zeni1=1：問屋の値は zeni1.js が品の表を書き換える。小判から銭へ替える口は出さない（見える数は銭だけ。小判を 100 枚より多く持つ人にだけ残す＝持ち分を失わせない・K1929 と同じ）
import { horsePrice } from './horse_price.js';
import { GUN_KINDS, gunKindOf } from './gun_kinds.js';
import { CHOKU_KINDS, chokuCap, chokuAlive, chokuNeed, chokuAdd, refillPlan, zeniOf, kanOfZeni, nanSen } from './choku.js';
import { sfx } from './audio.js';
import { itemShot, itemShotCached, K1860 } from './item_shots.js';   // K608 ⑤：品の絵はゲームの3D の本物を撮った物
import { addEn, isEn } from './i18n.js';
import { kinNum, kinFix, giveBackKoban } from './continue_koban.js';
import { zeniOnly } from './paywall.js';   // K0101ZENI：アプリは銭だけ（持っている小判が 100 枚以上の人にだけ、銭に替える口を残す＝持ち分を失わせない）
import { S } from './settings.js';
import { saveKey } from './save_guard.js';
import { tryOn, closeTry, canTry, inlineView, K1476, K1483, grabHere, dropHere } from './toiya_try.js';   // K1310：品を押すと弥五郎が着た姿（3D）・全部を一周
const K1310 = typeof location === 'undefined' || !/[?&]k1310=0/.test(location.search);
// K1430（kaito 12/24「全方向から見えるようにしてほしい」）：問屋の左の大きな品の絵を押すと、品だけの3D（toiya_try の品だけを見る）を開き、なぞって全方向に回す。絵の右上に回す印。?k1430=0 で前
const K1430 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1430') : /[?&]k1430=0/.test(location.search));

// K1707（あいみ 12/27「右上の全方向見れるマークは削除、商品を選んだらすぐに全方向見れるように」）：回す印をやめ、左の大きな枠を最初から3Dに。?k1707=0 で前
const K1707 = typeof location !== 'undefined' && !/[?&]k1707=0(&|$)/.test(location.search);
const CSS1707 = '.k14h .im canvas.k1707{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;opacity:0}.k14h .im.live canvas.k1707{opacity:1}.k14h .im.live .tny-shot *,.k14h .im.live>svg{visibility:hidden}.k14h .im .tny-stamp{z-index:2;pointer-events:none}';

// K1860 Y15・Y16（aimi 12/30）：品の絵は切らずに全体・説明は「…」で切らず全部・知らせは押しボタン無しの細い一行・左の分け方は六つとも画面の内。?k1860=0 で前
// K1414-a（1/02 kaito2 F1）：案B の右の札の絵が名前を隠す。根＝K1860 の「絵は枠いっぱい（position:absolute）」が案B の札の絵にも掛かり、枠（.k14c .tny-shot）が基準でないので札の全部に広がる→枠を基準に。?k1414a=0 で前
const CSS1414A = typeof location !== 'undefined' && /[?&]k1414a=0(&|$)/.test(location.search) ? '' : '.k14c .tny-shot{position:relative}';
const CSS1860 = `.tny.k1860 .tny-shot img{object-fit:contain!important;transform:none!important}
.tny.k2.k1860 .tny-note{display:block;-webkit-line-clamp:unset;overflow:visible;line-height:1.35}
.tny.k2.k1860 .tny-c>.tny-b{flex:0 0 auto}
.tny.k1860 .tny-first.k1482{min-height:0;height:auto;flex:none;padding:3px 10px!important;font-size:13px;justify-content:center}
.tny.k2.k1860 .tny-tabs{gap:4px;padding-top:0}
.tny.k2.k1860 .tny-tabs button{min-height:44px;flex:none}
.tny.k2.k1860:not(.k62) .tny-c>.tny-shot{position:relative;flex:1 1 0;height:auto!important;min-height:70px}
.tny.k2.k1860:not(.k62) .tny-shot img{position:absolute;inset:3px;width:calc(100% - 6px);height:calc(100% - 6px)}
.tny.k2.k1860:not(.k62) .tny-ttl{position:relative}
.tny.k2.k1860:not(.k62) .tny-ttl .tny-stamp{position:absolute;display:block;left:6px;right:auto;top:50%;transform:translateY(-50%) rotate(-8deg);font-size:12px;padding:0 3px;line-height:1.3}
.tny.k2.k1860:not(.k62) .tny-foot{display:flex;align-items:stretch;flex:none;margin-top:auto}
.tny.k2.k1860:not(.k62) .tny-foot .tny-try{position:static;flex:none;min-width:60px;min-height:44px;border-radius:0 0 0 4px;font-size:15px;top:auto;right:auto}
.tny.k2.k1860:not(.k62) .tny-foot .tny-bar2{flex:1 1 0;min-width:0;margin:0;flex-wrap:wrap;column-gap:6px}
@media (min-height:431px) and (min-width:601px){.tny.k2.k1860:not(.k62) .tny-c{flex-basis:292px;max-height:430px}.tny.k2.k1860:not(.k62) .tny-note{font-size:16px}.tny.k2.k1860:not(.k62) .tny-pips,.tny.k2.k1860:not(.k62) .tny-pips small{font-size:16px}.tny.k2.k1860:not(.k62) .tny-ttl{font-size:18px}}
@media (max-height:430px){.tny.k2.k1860 .tny-ttl{min-height:0;padding-top:2px;padding-bottom:2px;margin-top:2px;margin-bottom:0}.tny.k2.k1860 .tny-note{font-size:12px;line-height:1.2}.tny.k2.k1860 .tny-pips{gap:0 8px;line-height:1.15}.tny.k2.k1860 .tny-bar2{min-height:44px;padding-top:0;padding-bottom:0}.tny.k2.k1860:not(.k62) .tny-first.k1482{display:none}.tny.k2.k1860 .tny-main .tny-list{padding-top:4px;padding-bottom:4px}.tny.k2.k1860:not(.k62) .tny-c{flex-basis:262px}}
@media (max-width:600px){.tny.k2.k1860:not(.k62) .tny-c{flex-basis:280px;max-height:430px}.tny.k2.k1860 .tny-tabs{width:auto;flex-wrap:wrap;overflow:visible}.tny.k1860 .tny-top .tny-why{display:none}.tny.k1860 .tny-top .tny-all{white-space:nowrap;padding:0 8px;font-size:14px}.tny.k1860 .tny-top h1{white-space:nowrap;font-size:18px}.tny.k1860 .tny-top{flex-wrap:wrap}}
`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (n) => Math.round(n).toLocaleString('ja-JP');
// K1886 Y23（長 12/30）：足りない銭を、額でなく「あと何戦か」の絵で：交わる刀を戦の数だけ（四つまで。それより多い時は刀一つと数）。一戦の銭は戦の後の銭と同じ payLines（ふつうの勝ち）で数える。?k1886=0 で前（額）
const K1886 = !/[?&]k1886=0/.test(globalThis.location?.search || '');
const IKUSA = (G, tari) => { if (!K1886) return num(tari); const n = nanSen(G, tari), k = '<svg class="tny-sen" style="width:19px;height:19px;margin:0 1px;vertical-align:-4px;fill:none;stroke:#ffd9cc;stroke-width:2;stroke-linecap:round" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3 18 18M20 3 6 18M14 20l6-6M10 20l-6-6"/></svg>'; return n > 4 ? k + n : k.repeat(n); };
const OKEY = 'risshin_online_v1';
// K1302（kaito 12/21「問屋の部分こういう感じに、見やすいように買いたくなるような」）：横へ流れる掛け軸の札・黒い筆の題・大きな品の絵・下の値の帯。?k1302=0 で前の並び
const K1302 = typeof location === 'undefined' || !/[?&]k1302=0/.test(location.search);
// K1414（kaito 12/24「案Bで作る」・K1413 の案B）：上に部類の札、左に選んだ品を大きく（絵・名・値・説明・強さの棒・［試着する］［〜文で買う］）、右に品の並び（押すと左に出す）。
//   兵の部類は前の並びのまま。?k1414=0 で前
// K1482 kaito 12/25「余白が多すぎるから直して」：問屋の初めの知らせの札が品の札の大きさ（高さ 200px 余り）で画面を塞いでいた。一行の細い帯に収める（?k1482=0 で前のまま）
const K1482 = typeof location === 'undefined' || !(globalThis.__k71off ? globalThis.__k71off('k1482') : /[?&]k1482=0/.test(location.search));
const K1414 = typeof location === 'undefined' || !(globalThis.__k71off ? globalThis.__k71off('k1414') : /[?&]k1414=0/.test(location.search));
const CSS14 = `.tny.k14{background:radial-gradient(ellipse at 28% 55%,var(--iro-sumi-3,#3a2414),var(--iro-sumi-0,#0d0805) 72%)}
.tny.k14 .tny-main{display:flex;flex-direction:column;gap:10px;min-height:0;flex:1}
.tny.k14 .tny-tabs{display:flex;flex-direction:row;gap:8px;flex:none;width:auto;overflow-x:auto}
.tny.k14 .tny-tabs button{min-height:44px;padding:0 22px;font:inherit;font-size:17px;color:var(--iro-washi,#efe6d2);background:var(--iro-sumi,#1a110a);border:1px solid var(--iro-sumi-4,#4a3820);border-radius:0;box-shadow:none;white-space:nowrap;cursor:pointer}
.tny.k14 .tny-tabs button[aria-selected=true]{color:var(--iro-kin-2,#f3d68a);border-color:var(--iro-kin-2,#f3d68a);background:linear-gradient(var(--iro-shu-5,#5a1f17),var(--iro-shu-6,#2a0e0a));box-shadow:0 0 12px rgba(var(--iro-kin-2-c,243,214,138),0.2)}
.tny.k14 .k14b{flex:1;min-height:0;display:flex;gap:16px}
.k14h{flex:0 0 47%;display:flex;flex-direction:column;gap:6px;padding:14px;background:linear-gradient(160deg,var(--iro-sumi-2,#2a1a0e),var(--iro-sumi-0,#120a06));border:1px solid var(--iro-kin,#c9a24a);box-shadow:0 0 0 3px var(--iro-sumi-0,#0d0805),0 0 0 4px var(--iro-sumi-4,#4a3820);min-height:0;overflow:auto}
.k14h .im{position:relative;flex:1 1 auto;min-height:120px;display:grid;place-items:center;background:radial-gradient(circle,var(--iro-sumi-4,#4a3220),var(--iro-sumi-0,#120a06) 72%);overflow:hidden}
.k14h .im img{width:min(72%,380px);height:auto;max-height:92%;object-fit:contain;filter:drop-shadow(0 16px 16px #000)}
.k14h .im svg{width:30%;height:auto;opacity:.8}
.k14h .im .tny-stamp{position:absolute;top:12px;left:12px;right:auto;transform:rotate(-8deg)}
.k14h .hd{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}
.k14h h2{margin:0;font-size:clamp(22px,3.4vw,36px);color:var(--iro-kin-2,#f3d68a);letter-spacing:.12em}
.k14h .pr{margin-left:auto;font-size:clamp(18px,2.6vw,28px);color:var(--iro-kin-2,#f3d68a);display:flex;align-items:center;gap:6px}.k14h .pr svg{width:.9em;height:.9em}
.k14h .nt{font-size:15px;line-height:1.6;color:var(--iro-washi,#e8dcc4)}
.k14h .tny-pips{display:flex;flex-wrap:wrap;justify-content:flex-start;gap:4px 18px;font-size:15px}.k14h .tny-pip i{color:var(--iro-washi-2,#d8c49a);font-style:normal;margin-right:6px}
.k14h .tny-pip b{width:22px;height:8px;background:var(--iro-sumi-3,#3a2a18);border:0;border-radius:0}.k14h .tny-pip b.on{background:linear-gradient(90deg,var(--iro-kin,#c9a24a),var(--iro-kin-2,#f3d68a))}
.k14h .k14row{display:flex;gap:12px}
.k14h .k14row button{flex:1;min-height:50px;font:inherit;font-size:18px;letter-spacing:.15em;cursor:pointer;border-radius:0}
.k14h .k14tr{background:var(--iro-sumi,#1a110a);border:1px solid var(--iro-kin,#c9a24a);color:var(--iro-kin-2,#f3d68a)}
.k14h .im.k1430{cursor:pointer;position:relative}.k14h .im.k1430 .k1430i{position:absolute;right:12px;top:12px;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:rgba(var(--iro-sumi-c,26,17,10),0.8);border:2px solid var(--iro-kin-2,#f3d68a);color:var(--iro-kin-2,#f3d68a);box-shadow:0 0 14px rgba(var(--iro-kin-2-c,243,214,138),0.333);z-index:2;animation:k1430p 2.4s ease-in-out infinite}.k14h .im.k1430 .k1430i svg{width:28px;height:28px}@keyframes k1430p{50%{transform:rotate(180deg)}}@media (prefers-reduced-motion:reduce){.k14h .im.k1430 .k1430i{animation:none}}
.k14h .im.k76{touch-action:pan-y}.k14h .im.k76 img{position:absolute;inset:0;margin:auto;width:92%;height:94%;max-width:none;max-height:none;-webkit-user-drag:none}
.k14h .k14by{background:linear-gradient(var(--iro-shu,#b0301e),var(--iro-shu-5,#6a160e));border:1px solid var(--iro-kin-2,#f3d68a);color:var(--iro-washi-0,#fff2dc);box-shadow:0 0 16px rgba(var(--iro-shu-c,224,80,42),0.333)}
.k14h .k14by[disabled]{filter:grayscale(.7) brightness(.7);box-shadow:none}
.k14h .k14ok{background:var(--iro-moegi-6,#2a3a22);border:1px solid var(--iro-moegi,#7aa860);color:var(--iro-moegi-1,#e8f4d8)}
.k14h .why{font-size:14px;color:var(--iro-washi-2,#d8c49a)}
.k14g{flex:1;min-width:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));grid-auto-rows:min-content;gap:12px;align-content:start;padding:2px}
.k14g .tny-troop{grid-column:1/-1}
.k14c{position:relative;display:flex;flex-direction:column;text-align:left;padding:8px;min-height:44px;background:linear-gradient(var(--iro-sumi-2,#2a1a0e),var(--iro-sumi,#160d07));border:1px solid var(--iro-sumi-4,#4a3820);color:var(--iro-washi,#efe6d2);font:inherit;cursor:pointer}
.k14c .tny-shot,.k14c>svg{display:grid;place-items:center;width:100%!important;height:auto!important;aspect-ratio:4/3;margin:0!important;background:var(--iro-washi,#e9e0cc);overflow:hidden}.k14c .tny-shot img{width:100%;height:100%;object-fit:cover}.k14c .tny-shot svg,.k14c>svg{width:40%;height:auto}
.k14c b{font-size:17px;margin-top:6px}.k14c span.p{font-size:15px;color:var(--iro-kin-2,#f3d68a)}
.k14c.on{border-color:var(--iro-kin-2,#f3d68a);box-shadow:0 0 0 2px rgba(var(--iro-kin-2-c,243,214,138),0.333),0 0 20px rgba(var(--iro-kin-2-c,243,214,138),0.267)}
.k14c .own{position:absolute;top:6px;left:6px;padding:1px 8px;background:var(--iro-moegi-5,#2a6a3a);color:var(--iro-washi-0,#fff);font-size:13px}
.k14c.lock{opacity:.6}.k14c .lk{font-size:13px;color:var(--iro-washi-2,#d8c49a)}
@media (max-height:500px){.k14h .k14row button{min-height:44px;font-size:16px}.k14h .nt{display:none}.k14h{padding:8px;gap:4px}.k14h .k14row button{min-height:44px;font-size:16px}.k14g{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}.k14c b{font-size:15px}}`;
const spendLog = (G, n, kan) => { (G.spend = G.spend || []).push({ n, kan: Math.round(kan * 1000) / 1000 }); };   // toiya.js と同じ帳（重い城下の部品を読まない）   // online/house.js の箱（小判はここの toyo.kin）

// ---- 小判 → 銭（例 小判100 → 銭1,000）。小判の箱はオンラインの保存。家を選ぶ前でも小判だけは持てる ----
export const KOBAN_TO_ZENI = [{ koban: 100, zeni: 1000 }, { koban: 500, zeni: 5000 }, { koban: 1000, zeni: 10000 }];
function onlineBox() { try { return JSON.parse(localStorage.getItem(OKEY) || 'null') || {}; } catch (e) { return {}; } }
const kobanNow = () => kinNum(kinFix(onlineBox().toyo)?.kin);
export const kobanOf = () => { giveBackKoban(); return kobanNow(); };
// 書けたら true（満杯は false）。H は online/house.js（読めない時は直に書く）
function saveBox(H, o) {
  try { if (H) return H.saveOnline(o); localStorage.setItem(OKEY, JSON.stringify(o)); return true; } catch (e) { return false; }
}
// save(G) は失敗を黙るので、今の G が保存に載ったかを字で確かめる（practice は元々書かない）
function zeniStored(G) {
  if (G.practice) return true;
  try { return localStorage.getItem(saveKey(G.slot ?? S.slot)) === JSON.stringify(G); } catch (e) { return false; }
}
let trading = false;   // 両替の最中（二度呼びは一度だけ）
export const kobanBusy = () => trading;
// 小判を銭に替える。足りない・保存できない・二度呼びなら false（小判も銭も元のまま）
export async function kobanToZeni(G, opt) {
  if (trading || !G || !opt) return false;
  trading = true;
  try {
    let H = null; try { H = await import('./online/house.js'); } catch (e) { /* saveBox が直に書く */ }
    // ここから先は await を挟まない（箱の読みから書きまでに、ほかの所が割り込まない）
    giveBackKoban();
    const o = onlineBox(), have = kinNum(kinFix(o.toyo)?.kin);
    if (have < opt.koban) return false;
    const raw = localStorage.getItem(OKEY);
    o.toyo = { ...(o.toyo || {}), kin: have - opt.koban };
    o.toyo.kobanLog = [...(o.toyo.kobanLog || []).slice(-30), { t: Date.now(), koban: opt.koban, zeni: opt.zeni }];
    if (!saveBox(H, o)) return false;
    const wrote = JSON.stringify(o);
    if (kobanNow() === have - opt.koban) {
      const kan = G.kan, spend = G.spend;
      addKan(G, kanOfZeni(opt.zeni)); spendLog(G, `小判${opt.koban}を銭に`, -kanOfZeni(opt.zeni)); save(G);
      if (zeniStored(G)) return true;
      G.kan = kan; if (spend) spend.pop(); else delete G.spend;
    }
    // 銭が残らないので小判を戻す。箱が自分の書いたままなら元の字を書き戻し、ほかの所が変えていたら枚数だけ足す
    const cur = localStorage.getItem(OKEY);
    if (cur === wrote) saveBox(H, JSON.parse(raw));
    else if (cur !== raw) { const x = onlineBox(); kinFix(x.toyo); x.toyo = { ...(x.toyo || {}), kin: kinNum(x.toyo?.kin) + opt.koban }; saveBox(H, x); }
    return false;
  } finally { trading = false; }
}

// ---- 品の並び ----
const TABS = [['rec', 'おすすめ'], ['armor', '鎧'], ['blade', '刀・槍'], ['ranged', '弓・鉄砲'], ['horse', '馬'], ['troop', '兵']];
const TAG = { body0: '軽装', body1: '標準', body2: '重装', spear5: '短槍', spear0: '標準', spear1: '標準', spear3: '長槍', spear2: '大身', spear4: '十文字', katana: '刀' };
const ARMOR = ['body0', 'body1', 'body2', 'hat2', 'hat3', 'kote', 'haidate', 'suneate', 'haori'];
const BLADE = ['spear5', 'spear1', 'spear3', 'spear2', 'spear4', 'katana', 'spear0'];
const GUN_BATTLE = /nagashino|shitara|nodafuku|saika|kizu|negoro|kishu|sekigahara|tennoji|sanadamaru|osaka|kashii|nagashima/;
const SIEGE_BATTLE = /odani|inabayama|miki|tottori|arioka|takatenjin|odawara|oshi|honjo|nanao|takato|ueda|shigisan|minowa|gifu|fushimi/;
// K1267（kaito 12/20「全部のこりも直して」・全65戦の遊び H2）：銭0で問屋に入ると、9,000銭の品が並ぶだけで、どうすれば買えるか分からなかった → 銭が0の時だけ、銭の横に「戦に出ると銭が入る」の一行（?k1267zero=0 で前）
const K1267ZERO = typeof location === 'undefined' || !/[?&]k1267zero=0\b/.test(location.search);
const priceZ = (kan) => Math.round((kan || 0) * 1000);
const rank = (G) => G.rank || 0;

// 指の端末で鍵の名を出さない（城下の問屋 toiya.js の tnote と同じ考え）。弓・刀・鉄砲は短い言い方に
const NOTE = { yumi: '遠くの敵を射る。山なりにも飛び、矢は二十四本', katana: '腰の打刀。速く斬れ、受け流しやすい', teppo: '六匁玉の並の火縄銃' };
function itemState(G, id) {
  const it = ITEMS[id]; if (!it) return null;
  const own = (G.owned || []).includes(id), worn = G.equip && G.equip[it.slot] === id;
  const cost = priceZ(it.cost);
  const lock = it.minRank && rank(G) < it.minRank ? `${RANKS[it.minRank].name}から` : '';
  return { kind: 'item', id, it, own, worn, cost, lock, name: it.name, note: NOTE[id] || it.note, tag: TAG[id] || '' };
}
function gunState(G, k) {
  const id = k.item, own = k.id === 'nami' ? (G.owned || []).includes('teppo') : (G.owned || []).includes(id);
  const cost = priceZ(k.id === 'nami' ? ITEMS.teppo.cost : k.cost);
  const lock = k.minRank && rank(G) < k.minRank ? `${RANKS[k.minRank].name}から` : '';
  return { kind: 'gun', id: k.id, k, own, worn: own && gunKindOf(G).id === k.id, cost, lock, name: k.name, note: k.note, tag: '鉄砲' };
}
function horseState(G, id) {
  const h = HORSES[id]; if (!h || h.spoil) return null;
  const own = id === 'tsukikage' ? ladderStep(G) >= 2 : (G.horses || []).includes(id);
  const lock = ladderStep(G) < 2 ? '足軽大将から' : '';
  return { kind: 'horse', id, h, own, worn: own && ((G.horse || {}).id || 'tsukikage') === id, cost: priceZ(horsePrice(G, h)), lock, name: h.name, note: h.note, tag: h.grade || '' };
}
// K1310：試着の鍵（鉄砲は種によらず火縄銃の形）
const tryKey = (s) => (s.kind === 'item' ? `it:${s.id}` : s.kind === 'gun' ? 'it:teppo' : s.kind === 'horse' ? `h:${s.id}` : '');
// 全部の品（鎧→刀・槍→弓・鉄砲→馬）の並び
function allStates(G) {
  return [...ARMOR.map((id) => itemState(G, id)), ...BLADE.map((id) => itemState(G, id)).filter((s) => s && (s.cost || s.own)), itemState(G, 'yumi'), ...Object.values(GUN_KINDS).map((k) => gunState(G, k)),
    ...['tsukikage', 'daba', 'hayate', 'iwane'].map((id) => horseState(G, id))].filter((s) => s && canTry(tryKey(s)));
}
// K1886 丙12（12/30）：大名で着ている具足より守りの低い品（胴丸など）が先頭に並んでいた。下の品は（持っていても）後ろへ（品と値段は変えない）。?k1886t=0 で前
const K1886T = !(typeof location !== 'undefined' && /[?&]k1886t=0(&|$)/.test(location.search));
const isLower = (G, s) => { if (!K1886T || !s || s.kind !== 'item') return 0; const w = ITEMS[(G.equip || {})[s.it.slot]]; return w && s.it.def != null && (w.def || 0) > s.it.def ? 1 : 0; };
const lowerLast = (G, list) => list.sort((a, b) => isLower(G, a) - isLower(G, b));
// おすすめ：今の位と次の戦に合わせて3〜5品（補充が要れば一番上）
function recommend(G) {
  const b = BATTLES[G.battle] || {}, id = String(b.id || '');
  const out = [];
  const add = (s) => { if (s && !s.own && !s.lock && !out.some((q) => q.kind === s.kind && q.id === s.id)) out.push(s); };
  if (chokuNeed(G) > 0) out.push({ kind: 'refill' });
  if (GUN_BATTLE.test(id)) { add(gunState(G, GUN_KINDS.nami)); add(gunState(G, GUN_KINDS.tan)); add(itemState(G, 'body0')); }
  if (SIEGE_BATTLE.test(id)) { add(itemState(G, 'body2')); add(itemState(G, 'hat2')); }
  add(itemState(G, 'body1'));
  add(itemState(G, rank(G) >= 2 ? 'spear3' : 'spear5'));
  add(itemState(G, 'hat2'));
  if (ladderStep(G) >= 2 && !(G.horses || []).some((h) => h !== 'tsukikage')) add(horseState(G, 'hayate'));
  for (const x of ['kote', 'katana', 'haidate', 'suneate', 'spear1', 'yumi']) if (out.length < 3) add(itemState(G, x));
  // K1860（長 12/30）：どれにも銭が届かない人には、一番安い品を先に足し、安い順に並べる（値段と品は変えない）。?k1860=0 で前
  const zeni = Math.round((G.kan || 0) * 1000), goods = out.filter((s) => s.kind !== 'refill');
  if (K1860 && goods.length && goods.every((s) => s.cost > zeni)) {
    const c = ['suneate', 'haidate', 'kote', 'yumi', 'katana', 'spear1'].map((x) => itemState(G, x)).filter((s) => s && !s.own && !s.lock).sort((a, b) => a.cost - b.cost)[0];
    if (c) add(c);
    out.sort((a, b) => (a.kind === 'refill' ? -1 : b.kind === 'refill' ? 1 : a.cost - b.cost));
  }
  return lowerLast(G, out).slice(0, 5);
}

// ---- 絵（字に頼らない小さな形） ----
const IC = {
  body: '<path d="M7 4h10l3 4-2 3v9H6v-9L4 8z"/><path d="M6 12h12M6 16h12"/>',
  hat: '<path d="M3 15c2-7 16-7 18 0z"/><path d="M12 5v4"/>',
  arm: '<path d="M6 4h6l2 8-3 8H7l1-8z"/>', leg: '<path d="M8 3h8l-1 18h-6z"/>', coat: '<path d="M6 3h12l2 18H4z"/><path d="M12 3v18"/>',
  spear: '<path d="M4 20 18 6"/><path d="m18 6 2-3-3 1z"/>', katana: '<path d="M5 19c6-4 11-9 14-15"/><path d="M6 15l3 3"/>',
  gun: '<path d="M2 12h15l4-2v3l-4 1H9l-2 4H5l1-4H2z"/>', bow: '<path d="M7 3c8 4 8 14 0 18"/><path d="M7 3v18"/>',
  horse: '<path d="M5 20v-7l3-6 5-2 3 3h3l-1 3-3 1-1 8"/><path d="M8 13h8"/>', troop: '<circle cx="8" cy="7" r="3"/><circle cx="16" cy="7" r="3"/><path d="M3 20c0-5 3-7 5-7s5 2 5 7M11 20c0-5 3-7 5-7s5 2 5 7"/>',
  coin: '<circle cx="12" cy="12" r="9"/><rect x="9.5" y="9.5" width="5" height="5"/>',
};
const SLOT_IC = { body: 'body', hat: 'hat', arm: 'arm', thigh: 'leg', shin: 'leg', coat: 'coat', side: 'katana', weapon: 'spear', bow: 'bow', gun: 'gun' };
// 撮る品の鍵（item_shots.js）。兵は撮らない（今の小さな絵のまま）
const SPEAR_SHOT = { spear0: 'spear:su', spear1: 'spear:su', spear2: 'spear:omi', spear3: 'spear:naga', spear4: 'spear:jumonji', spear5: 'spear:short' };
function shotKey(s) {
  if (s.kind === 'gun') return 'gun:' + s.id;
  if (s.kind === 'horse') return 'horse:' + s.id;
  if (s.kind !== 'item') return null;
  if (SPEAR_SHOT[s.id]) return SPEAR_SHOT[s.id];
  if (s.id === 'katana') return 'sword';
  if (s.id === 'yumi') return 'bow';
  if (s.id === 'teppo') return 'gun:nami';
  return 'armor:' + s.id;
}
const svg = (k, cls = 'tny-ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[k] || IC.troop}</svg>`;
const icOf = (s) => s.kind === 'gun' ? 'gun' : s.kind === 'horse' ? 'horse' : SLOT_IC[s.it?.slot] || 'spear';
// 鎧・槍の効き目を短い棒で（守り・動き／間合い・速さ）。鉄砲は 命中・重さ・装填・取り回し の五段
function bars(s) {
  const pip = (label, v) => `<span class="tny-pip" aria-label="${label} ${v}／5"><i>${label}</i>${[1, 2, 3, 4, 5].map((n) => `<b class="${n <= v ? 'on' : ''}"></b>`).join('')}</span>`;
  if (s.kind === 'gun') { const t = s.k.stars; return pip('命中', t.aim) + pip('軽さ', t.weight) + pip('装填', t.load) + pip('取り回し', t.handle) + `<small>${s.k.kg}kg・威力は同じ</small>`; }
  if (s.kind === 'horse') return pip('速さ', Math.round(s.h.speed * 5 - 0.6)) + pip('体力', Math.min(5, Math.round(s.h.hp * 3.6 - 0.6))) + pip('息', Math.min(5, Math.round(s.h.breath * 3.6 - 0.6)));
  const it = s.it || {};
  // 11/22 K618 M：兜・陣笠・籠手・佩楯・脛当にも守りと動きの印（守り＝def の大きさ・これらは動きを落とさないので動きは五つ）
  if (/^(hat|arm|thigh|shin)$/.test(it.slot)) return pip('守り', Math.max(1, Math.min(5, Math.round((it.def || 0) * 40)))) + pip('動き', 5);
  if (it.slot === 'body') { const d = { body0: [1, 5], body1: [3, 3], body2: [5, 1] }[s.id] || [2, 3]; return pip('守り', d[0]) + pip('動き', d[1]); }
  if (it.slot === 'weapon') { const d = { spear5: [2, 5, 3], spear0: [3, 3, 2], spear1: [3, 3, 3], spear3: [5, 2, 3], spear2: [4, 1, 5], spear4: [3, 3, 4] }[s.id] || [3, 3, 3]; return pip('間合い', d[0]) + pip('速さ', d[1]) + pip('威力', d[2]); }
  return '';
}
// K1886 乙14：大きい画面で品の札の下が半分空いていた＝札の上限を丈に合わせて広げる（絵が伸びる。字は足さない・?k1886=0 で前）
const K1886T14 = !/[?&]k1886=0/.test(globalThis.location?.search || '');
const CSS1886 = `@media (min-height:700px) and (min-width:1100px){.tny.k2.k1860:not(.k62) .tny-list:has(.tny-shot img){flex-wrap:wrap;align-content:flex-start;overflow:auto}.tny.k2.k1860:not(.k62) .tny-list:has(.tny-shot img) .tny-c{flex:0 0 calc(50% - 10px);height:calc(50% - 8px);min-height:340px;max-height:none}}`;
const CSS = `.tny .tny-try{position:absolute;right:8px;top:44px;z-index:2;min-height:44px;min-width:64px;border-radius:22px;border:1px solid var(--iro-kin-2,#e8c77a);background:rgba(var(--iro-sumi-c,26,21,16),0.902);color:var(--iro-washi,#f4e3b0);font:inherit;font-size:15px;cursor:pointer}
.tny .tny-c{position:relative}
.tny .tny-all{min-height:44px;padding:0 14px;border-radius:4px;border:1px solid var(--iro-kin,#c9a95a);background:var(--iro-sumi-2,#2a2016);color:var(--iro-washi,#f4e3b0);font:inherit;font-size:15px;cursor:pointer;margin-left:8px}

.tny{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;color:var(--iro-washi,#efe6d2);font:15px/1.45 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif;
  background:linear-gradient(180deg,var(--iro-sumi-2,#1d1710) 0%,var(--iro-sumi,#120e0a) 100%);padding:max(6px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));box-sizing:border-box}
.tny *{box-sizing:border-box}.tny button{font:inherit;color:inherit;min-height:44px;cursor:pointer;border-radius:4px}
.tny-top{display:flex;align-items:center;gap:8px;flex:none;min-height:50px}
.tny-top h1{margin:0 auto 0 4px;font-size:20px;letter-spacing:.3em;color:var(--iro-kin-2,#e8c77a);font-weight:600}
.tny-back{min-width:44px;padding:0 12px;background:#0007;border:1px solid var(--iro-kin-4,#8a7350)}
.tny-zeni{display:flex;align-items:center;gap:6px;padding:0 12px;min-height:44px;border:1px solid var(--iro-kin-4,#8a7350);border-radius:22px;background:#0007;white-space:nowrap}
.tny-zeni b{font-size:18px;color:var(--iro-kin-2,#f3d68a);font-variant-numeric:tabular-nums}.tny-zeni .tny-ic{width:20px;height:20px}
.tny-add{padding:0 12px;background:var(--iro-shu-5,#5a1f17);border:1px solid var(--iro-kin-2,#e8c77a);white-space:nowrap}
.tny-first{flex:1 1 100%;margin:0;padding:0 0 0 12px;border-left:3px solid var(--iro-kin-2,#e8c77a);background:rgba(var(--iro-kin-2-c,232,199,122),0.102);font-size:14px;display:flex;align-items:center;gap:8px}
.tny-first button{margin-left:auto;padding:0 12px;background:#0006;border:1px solid var(--iro-kin-4,#8a7350)}
.tny .tny-first.k1482{flex:0 0 auto!important;align-self:flex-start!important;width:100%!important;box-sizing:border-box!important;max-width:none!important;min-height:0!important;height:auto!important;flex-direction:row!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;padding:6px 8px 6px 14px!important;margin:0!important;text-align:left!important;font-size:15px!important;border-left:3px solid var(--iro-kin-2,#e8c77a)!important;border-radius:4px!important}
.tny .tny-first.k1482::before{display:none!important}
.tny .tny-first.k1482 button{flex:0 0 auto!important;width:auto!important;min-height:44px!important;padding:0 22px!important;margin:0!important}
.tny .tny-first.k1482~.tny-main{margin-top:0}
@media (max-height:430px){.tny .tny-first.k1482{padding-top:2px!important;padding-bottom:2px!important}.tny.k2 .tny-first.k1482~.tny-main .tny-list{padding-top:12px}.tny.k2 .tny-first.k1482~.tny-main .tny-shot{height:68px}.tny.k2 .tny-first.k1482~.tny-main .tny-shot img{height:100%;width:100%;object-fit:contain;transform:none}.tny.k2 .tny-first.k1482~.tny-main .tny-stamp{display:none}}
.tny-main{flex:1;display:flex;gap:10px;min-height:0;margin-top:6px}
.tny-tabs{flex:none;display:flex;flex-direction:column;gap:5px;width:112px;overflow-y:auto}
.tny-tabs button{text-align:left;padding:0 10px;background:#0006;border:1px solid var(--iro-kin-5,#5a4a32)}
.tny-tabs button[aria-selected=true]{background:var(--iro-shu-5,#5a1f17);border-color:var(--iro-kin-2,#e8c77a);color:var(--iro-washi-0,#fff3d4)}
.tny-list{flex:1;overflow-y:auto;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;align-items:stretch;padding-bottom:12px;-webkit-overflow-scrolling:touch}
.tny-c{flex:1 1 250px;max-width:100%;display:flex;gap:10px;padding:8px 10px;border:1px solid var(--iro-kin-5,#5a4a32);background:#00000059;border-radius:4px;min-height:96px}
.tny-c.worn{border-color:var(--iro-moegi-2,#9fc08a)}.tny-c.lock{opacity:.55}
.tny-shot{width:104px;height:70px;flex:none;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 60%,var(--iro-sumi-3,#3a2c1c),var(--iro-sumi,#120e0a));border-radius:4px;overflow:hidden}.tny-shot img{width:100%;height:100%;object-fit:cover;display:block}
.tny-ic{width:34px;height:34px;flex:none;fill:none;stroke:var(--iro-kin-2,#e8c77a);stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.tny-b{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.tny-n{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.tny-n b{font-size:16px}
.tny-tag{font-size:12px;padding:0 6px;border:1px solid var(--iro-kin-4,#8a7350);border-radius:10px;color:var(--iro-washi-2,#e8d6a8)}
.tny-b>*{flex-shrink:0}
.tny-note{font-size:12.5px;color:var(--iro-washi-2,#cbbd9c);line-height:1.4}
.tny-pips{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:center;font-size:12px}.tny-pips small{color:var(--iro-washi-2,#cbbd9c);font-size:12px}
.tny-pip{display:inline-flex;align-items:center;gap:2px}.tny-pip i{font-style:normal;color:var(--iro-washi-2,#cbbd9c);margin-right:3px}
.tny-pip b{width:8px;height:8px;border:1px solid var(--iro-kin-4,#8a7350);display:inline-block}.tny-pip b.on{background:var(--iro-kin-2,#e8c77a);border-color:var(--iro-kin-2,#e8c77a)}
.tny-act{display:flex;align-items:center;gap:8px;margin-top:auto;flex-wrap:wrap}
.tny-pr{font-variant-numeric:tabular-nums;color:var(--iro-kin-2,#f3d68a);font-size:14px}.tny-why{font-size:12.5px;color:var(--iro-shu-1,#e3a08c)}
.tny-act button{margin-left:auto;padding:0 14px;background:var(--iro-shu-5,#5a1f17);border:1px solid var(--iro-kin-2,#e8c77a)}
.tny-act button.sub{background:var(--iro-moegi-6,#24402a);border-color:var(--iro-moegi-2,#9fc08a)}.tny-act button:disabled{opacity:.45;cursor:default}
.tny-ok{margin-left:auto;font-size:13px;color:var(--iro-moegi-2,#b8d8a0)}
.tny-troop{flex:1 1 100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:8px 12px;border:1px solid var(--iro-kin-4,#8a7350);background:rgba(var(--iro-sumi-2-c,42,28,16),0.667);border-radius:4px}
.tny-troop .tny-cnt{font-size:20px;color:var(--iro-kin-2,#f3d68a);font-variant-numeric:tabular-nums}
.tny-bar{width:140px;height:8px;background:#0008;border:1px solid var(--iro-kin-4,#8a7350);position:relative}.tny-bar b{position:absolute;inset:0;right:auto;background:var(--iro-moegi-2,#9fc08a)}
.tny-troop button{margin-left:auto;padding:0 14px;background:var(--iro-shu-5,#5a1f17);border:1px solid var(--iro-kin-2,#e8c77a)}
.tny-row2{display:flex;gap:6px;margin-top:auto}.tny-row2 button{flex:1;padding:0 6px;background:var(--iro-shu-5,#5a1f17);border:1px solid var(--iro-kin-2,#e8c77a);font-size:14px}
.tny-row2 button small{display:block;font-size:12px;color:var(--iro-kin-2,#f3d68a);line-height:1.2}
.tny-row2 button:disabled{opacity:.45;cursor:default}
.tny-empty{flex:1 1 100%;padding:18px;text-align:center;color:var(--iro-washi-2,#cbbd9c)}
.tny-ov{position:absolute;inset:0;z-index:9;background:#000a;display:flex;align-items:center;justify-content:center;padding:16px}
.tny-ov:empty{display:none}
.tny-box{width:min(460px,100%);max-height:100%;overflow-y:auto;background:var(--iro-sumi-2,#1d1710);border:1px solid var(--iro-kin-2,#e8c77a);border-radius:6px;padding:12px 16px;display:flex;flex-direction:column;gap:8px}
.tny-box h2{margin:0;font-size:17px;color:var(--iro-kin-2,#e8c77a)}.tny-box p{margin:0;font-size:14px;color:var(--iro-washi-2,#ddd0b2)}
.tny-box .tny-btns{display:flex;gap:8px;flex-wrap:wrap}.tny-box .tny-btns button{flex:1;min-width:120px;padding:0 10px;background:#0007;border:1px solid var(--iro-kin-4,#8a7350)}
.tny-box .tny-btns button.go{background:var(--iro-shu-5,#5a1f17);border-color:var(--iro-kin-2,#e8c77a)}
.tny-box .tny-btns button small{display:block;font-size:12px;color:var(--iro-kin-2,#f3d68a);line-height:1.2}
.tny-box .tny-btns button:disabled{opacity:.45}
.tny-toast{position:absolute;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:6px 14px;background:rgba(var(--iro-moegi-6-c,36,64,42),0.933);border:1px solid var(--iro-moegi-2,#9fc08a);border-radius:4px;font-size:14px;pointer-events:none}
.tny-toast:empty{display:none}
.tny.k2{background:radial-gradient(ellipse at 50% 35%,var(--iro-sumi-4,#4a4036) 0%,var(--iro-sumi-2,#241e18) 55%,var(--iro-sumi,#120e0b) 100%)}
.tny.k2 .tny-top{background:rgba(var(--iro-sumi-c,13,20,32),0.902);margin:calc(-1*max(6px,env(safe-area-inset-top))) calc(-1*max(16px,env(safe-area-inset-right))) 0 calc(-1*max(16px,env(safe-area-inset-left)));padding:max(4px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) 4px max(16px,env(safe-area-inset-left));border-bottom:1px solid #000}
.tny.k2 .tny-top h1{color:var(--iro-washi-0,#f2ede2);letter-spacing:.25em}
.tny.k2 .tny-back{border-radius:50%;width:44px;padding:0;border:3px solid var(--iro-washi-0,#f2ede2);background:var(--iro-sumi,#0d1420);font-size:18px}
.tny.k2 .tny-tabs{width:124px;gap:8px;padding-top:4px}
.tny.k2 .tny-tabs button{min-height:52px;border:0;border-radius:2px;font-size:16px;font-weight:600;color:var(--iro-washi-0,#f2ede2);letter-spacing:.1em;text-shadow:0 1px 2px #000;
  background:radial-gradient(circle at 100% 150%,#0000 24%,rgba(var(--iro-washi-0-c,255,255,255),0.078) 25%,rgba(var(--iro-washi-0-c,255,255,255),0.078) 28%,#0000 29%,#0000 36%,rgba(var(--iro-washi-0-c,255,255,255),0.071) 37%,rgba(var(--iro-washi-0-c,255,255,255),0.071) 40%,#0000 41%) 0 0/28px 14px,linear-gradient(var(--iro-ai-5,#3d5170),var(--iro-ai-5,#2c3b55));box-shadow:0 3px 6px #0009}
.tny.k2 .tny-tabs button[aria-selected=true]{background:radial-gradient(circle at 100% 150%,#0000 24%,rgba(var(--iro-washi-0-c,255,255,255),0.133) 25%,rgba(var(--iro-washi-0-c,255,255,255),0.133) 28%,#0000 29%,#0000 36%,rgba(var(--iro-washi-0-c,255,255,255),0.11) 37%,rgba(var(--iro-washi-0-c,255,255,255),0.11) 40%,#0000 41%) 0 0/28px 14px,linear-gradient(var(--iro-kin,#e9a33a),var(--iro-kin,#cf7f16));color:var(--iro-washi-0,#fff);border:0}
.tny.k2 .tny-list{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;align-items:stretch;align-content:stretch;gap:18px;padding:16px 8px 14px;scroll-snap-type:x proximity}
.tny.k2 .tny-c,.tny.k2 .tny-troop,.tny.k2 .tny-first{flex:0 0 212px;max-width:none;flex-direction:column;align-items:stretch;gap:0;padding:0;border:0;border-radius:0;position:relative;scroll-snap-align:start;
  background:linear-gradient(var(--iro-washi-0,#f4efe3),var(--iro-washi,#e6dfcd));color:var(--iro-sumi-3,#2a2218);box-shadow:0 8px 18px #000a;min-height:0}
.tny.k2 .tny-c::before,.tny.k2 .tny-troop::before,.tny.k2 .tny-first::before{content:"";position:absolute;left:-5px;right:-5px;top:-10px;height:12px;background:linear-gradient(var(--iro-ai,#5b6b86),var(--iro-ai-5,#36435a));border-radius:2px;box-shadow:0 2px 3px #0008}
.tny.k2 .tny-c.worn::before{background:linear-gradient(var(--iro-kin-4,#8a6a2a),var(--iro-kin-5,#5c4416))}
.tny.k2 .tny-ttl{margin:10px 6px 4px;padding:6px 10px;background:var(--iro-sumi,#141210);color:var(--iro-washi-0,#f4efe3);font-size:17px;font-weight:700;letter-spacing:.08em;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  clip-path:polygon(2% 12%,10% 0,30% 6%,55% 0,80% 5%,97% 0,100% 40%,97% 70%,100% 100%,75% 92%,50% 100%,25% 93%,4% 100%,0 60%)}
.tny.k2 .tny-shot{width:auto;height:118px;margin:4px 10px 0;background:radial-gradient(ellipse at 50% 60%,var(--iro-washi-0,#fffdf6),var(--iro-washi-2,#ddd4bf));border:1px solid var(--iro-washi-3,#b8ab8c);border-radius:0}
.tny.k2 .tny-c>.tny-ic,.tny.k2 .tny-troop>.tny-ic{width:auto;height:96px;margin:6px 10px 0;stroke:var(--iro-sumi-3,#3a2e20);stroke-width:1.2}
.tny.k2 .tny-stamp{position:absolute;right:8px;top:118px;transform:rotate(-12deg);padding:2px 6px;border:2px solid var(--iro-shu,#b3261e);color:var(--iro-shu,#b3261e);font-weight:800;font-size:14px;background:rgba(var(--iro-washi-0-c,244,239,227),0.8);line-height:1.15;text-align:center}
.tny.k2 .tny-b{padding:6px 10px 0;gap:4px;flex:1}
.tny.k2 .tny-pips{color:var(--iro-sumi-3,#2a2218);justify-content:center}.tny.k2 .tny-pip i,.tny.k2 .tny-pips small{color:var(--iro-kin-5,#5a4b36)}
.tny.k2 .tny-pip b{border-color:var(--iro-sumi-5,#6b5a3e)}.tny.k2 .tny-pip b.on{background:var(--iro-shu-4,#8a1f17);border-color:var(--iro-shu-4,#8a1f17)}
.tny.k2 .tny-note{color:var(--iro-sumi-4,#4a3d2c);text-align:center;font-size:13px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.tny.k2 .tny-ttl,.tny.k2 .tny-shot,.tny.k2 .tny-bar2,.tny.k2 .tny-c>.tny-ic{flex:none}.tny.k2 .tny-tabs button{outline:none}.tny.k2 .tny-tabs button:focus-visible{box-shadow:0 0 0 2px var(--iro-washi-0,#fff)}
.tny.k2 .tny-why{color:var(--iro-shu-4,#a3271c);font-weight:600}
.tny.k2 .tny-bar2{margin-top:auto;display:flex;align-items:center;justify-content:center;gap:6px;min-height:50px;width:100%;border:0;border-radius:0;background:linear-gradient(var(--iro-ai-5,#34445f),var(--iro-ai-5,#26334a));color:var(--iro-washi-0,#fff);font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
.tny.k2 .tny-bar2 .tny-ic{width:22px;height:22px;stroke:var(--iro-kin-2,#f3d68a)}
.tny.k2 .tny-bar2:disabled{opacity:1;background:linear-gradient(var(--iro-sumi-5,#5a5a5a),var(--iro-sumi-4,#444));color:var(--iro-washi,#ddd)}.tny.k2 .tny-bar2 small{font-size:12px;font-weight:500;color:var(--iro-shu-1,#f3c0b0)}
.tny.k2 .tny-bar2.sub{background:linear-gradient(var(--iro-kin-4,#a57b25),var(--iro-kin-4,#7d5b17))}.tny.k2 .tny-bar2.ok{background:linear-gradient(var(--iro-moegi-5,#3e5f39),var(--iro-moegi-5,#2c4528));cursor:default}
.tny.k2 .tny-row2{padding:0 10px 10px}.tny.k2 .tny-row2 button{background:linear-gradient(var(--iro-ai-5,#34445f),var(--iro-ai-5,#26334a));border:0;color:var(--iro-washi-0,#fff)}
.tny.k2 .tny-troop{padding-bottom:10px;gap:6px;justify-content:flex-start}.tny.k2 .tny-troop>span{padding:0 10px;text-align:center}
.tny.k2 .tny-troop .tny-cnt{color:var(--iro-shu-4,#8a1f17)}.tny.k2 .tny-troop button{margin:auto 10px 0;background:linear-gradient(var(--iro-ai-5,#34445f),var(--iro-ai-5,#26334a));border:0;color:var(--iro-washi-0,#fff)}
.tny.k2 .tny-troop .tny-ok{margin:auto 10px 0;color:var(--iro-moegi-5,#2c4528);text-align:center}
.tny.k2 .tny-bar{margin:0 auto}
.tny.k2 .tny-first{padding:16px 12px;justify-content:center;gap:12px;font-size:15px;text-align:center}.tny.k2 .tny-first button{margin:0;background:var(--iro-ai-5,#26334a);color:var(--iro-washi-0,#fff);border:0}
.tny.k2 .tny-empty{color:var(--iro-washi,#e8dcc0)}
.tny.k2.k62 .tny-shot{height:210px;margin:4px 6px 0}.tny.k2.k62 .tny-shot img{object-fit:contain;transform:scale(1.18)}.tny.k2.k62 .tny-stamp{top:200px}
.tny.k2.k62 .tny-c,.tny.k2.k62 .tny-troop,.tny.k2.k62 .tny-first{flex-basis:260px}
/* K1372（kaito 12/23「試着の項目をもっとデカく、下に項目を出した方がわかりやすい」）：［試着］を絵の上に重ねず、絵のすぐ下に横いっぱいの大きな釦で */
.tny.k2.k62 .tny-try{position:static;display:flex;align-items:center;justify-content:center;gap:8px;margin:8px 10px 0;min-height:52px;width:auto;border-radius:6px;border:2px solid var(--iro-kin,#c9a95a);background:linear-gradient(var(--iro-sumi-2,#2a2016),var(--iro-sumi,#16110b));color:var(--iro-washi,#f4e3b0);font-size:20px;font-weight:700;letter-spacing:.3em;box-shadow:0 3px 8px #0006}
.tny.k2.k62 .tny-try::before{content:'';width:20px;height:20px;background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23e8c77a' stroke-width='2'%3E%3Cpath d='M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z'/%3E%3Ccircle cx='12' cy='12' r='3'/%3E%3C/svg%3E")}
@media (max-height:430px){.tny.k2.k62 .tny-try{min-height:46px;font-size:18px;margin-top:6px}.tny.k2.k62 .tny-shot{height:132px}.tny.k2.k62 .tny-stamp{top:128px}.tny.k2.k62 .tny-c,.tny.k2.k62 .tny-troop,.tny.k2.k62 .tny-first{flex-basis:220px}}
@media (max-height:430px){.tny.k2 .tny-shot{height:92px}.tny.k2 .tny-stamp{top:96px}.tny.k2 .tny-c,.tny.k2 .tny-troop,.tny.k2 .tny-first{flex-basis:196px}.tny.k2 .tny-list{padding-top:14px;gap:16px}.tny.k2 .tny-tabs{width:108px}.tny.k2 .tny-tabs button{min-height:46px;font-size:15px}.tny.k2 .tny-ttl{font-size:16px;margin-top:8px}.tny.k2 .tny-bar2{min-height:46px}}
/* 1/2 kaito2 V2（?k1362 の中だけ）：背の低い画面で、初めての知らせの札の指定（絵の枠 68px）が k62 にだけ効いて品の絵が帯に切れた。既定の問屋と同じく知らせは隠し、絵は札の空きの高さに全体を入れる */
@media (max-height:430px){.tny.k2.k62 .tny-first.k1482{display:none}.tny.k2.k62 .tny-first.k1482~.tny-main .tny-list{padding-top:4px}.tny.k2.k62 .tny-c>.tny-shot{position:relative;flex:1 1 0;height:auto!important;min-height:70px}.tny.k2.k62 .tny-c>.tny-shot img{position:absolute;inset:3px;width:calc(100% - 6px)!important;height:calc(100% - 6px)!important;transform:none}.tny.k2.k62 .tny-stamp{display:none}}
@media (max-height:430px){.tny-tabs{width:96px}.tny-tabs button{min-height:44px;font-size:14px;padding:0 8px}.tny-c{min-height:88px;padding:6px 8px}.tny-c{flex-basis:230px}}
@media (max-width:600px){.tny-main{flex-direction:column}.tny-tabs{flex-direction:row;width:auto;overflow-x:auto;flex:none}.tny-tabs button{white-space:nowrap}}
`;

let EN_DONE = false;
function en() {
  if (EN_DONE) return; EN_DONE = true;
  addEn([['問屋', 'Merchant'], ['おすすめ', 'Picks'], ['鎧', 'Armor'], ['刀・槍', 'Spears & swords'], ['弓・鉄砲', 'Bows & guns'], ['馬', 'Horses'], ['兵', 'Troops'],
    ['銭を追加', 'Add coins'], ['戻る', 'Back'], ['買う', 'Buy'], ['着ける', 'Equip'], ['使う', 'Use'], ['乗る', 'Ride'], ['着用中', 'Equipped'], ['使用中', 'In use'], ['騎乗中', 'Riding'],
    ['ここで購入した装備・兵は出陣時に使用できます', 'Gear and troops bought here are used when you march out.'], ['分かった', 'Got it'],
    ['直属兵', 'Your troops'], ['不足分を一括補充', 'Refill all missing'], ['兵を雇う', 'Hire troops'], ['兵を補充', 'Refill troops'],
    ['小判が不足しています', 'Not enough koban'], ['小判を購入', 'Buy koban'], ['小判を銭に替える', 'Exchange koban for coin'], ['やめる', 'Cancel'], ['保存できず、替えませんでした', 'Could not save, so nothing was exchanged'],
    ['軽装', 'Light'], ['標準', 'Standard'], ['重装', 'Heavy'], ['短槍', 'Short spear'], ['長槍', 'Long spear'], ['命中', 'Aim'], ['軽さ', 'Light'], ['装填', 'Reload'], ['取り回し', 'Handling'],
    ['守り', 'Guard'], ['動き', 'Move'], ['間合い', 'Reach'], ['速さ', 'Speed'], ['威力', 'Power'], ['体力', 'Stamina'], ['息', 'Breath']]);
}

// ---- 開く ----
export function openTonya(G, o = {}) {
  if (!G) return () => {};
  en();
  if (!document.getElementById('tny-css')) { const st = document.createElement('style'); st.id = 'tny-css'; st.textContent = CSS + (K1414 ? CSS14 : '') + (K1707 ? CSS1707 : '') + (K1414 ? CSS1414A : '') + (K1860 ? CSS1860 : '') + (K1886T14 ? CSS1886 : ''); document.head.appendChild(st); }
  const el = document.createElement('div');
  // K1362（kaito 12/23「三つのセクションのままでいいから、武器とかを大きくして」）：札の品の絵を大きく。?k1362=0 で前
  el.className = K1302 ? ('tny k2' + ((globalThis.__k71off ? globalThis.__k71off('k1362') : /[?&]k1362=0/.test(location.search)) ? '' : ' k62')) : 'tny'; if (K1860) el.classList.add('k1860'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '問屋'); if (K1414) el.classList.add('k14');
  document.body.appendChild(el);
  let tab = TABS.some(([k]) => k === o.tab) ? o.tab : 'rec';
  let toastT = 0;
  const view = K1707 ? inlineView() : null;
  const close = () => { if (!el.isConnected) return; if (K1860) G.tonyaSeen = true; view?.dispose(); dropHere(); el.remove(); document.removeEventListener('keydown', onKey, true); save(G); o.onClose?.(); };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const ov = el.querySelector('.tny-ov'); if (ov && ov.innerHTML) ov.innerHTML = ''; else close(); } };
  document.addEventListener('keydown', onKey, true);
  const toast = (t) => { const x = el.querySelector('.tny-toast'); if (!x) return; x.textContent = t; clearTimeout(toastT); toastT = setTimeout(() => { if (x.isConnected) x.textContent = ''; }, 2400); };
  const z = () => zeniOf(G);

  // K1302：掛け軸の札。題・大きな絵・判・効き目・下の値の帯（押すと買う）
  const card2 = (s) => {
    const cls = `tny-c${s.worn ? ' worn' : ''}${s.lock ? ' lock' : ''}`;
    let act;
    if (s.lock) act = `<div class="tny-bar2 ok" style="background:linear-gradient(var(--iro-sumi-5,#5a5a5a),var(--iro-sumi-4,#444))">🔒 <small style="color:var(--iro-washi-0,#eee)">${esc(s.lock)}</small></div>`;
    else if (s.worn) act = `<div class="tny-bar2 ok">${s.kind === 'horse' ? '騎乗中' : s.kind === 'gun' ? '使用中' : '着用中'}</div>`;
    else if (s.own) act = (s.kind === 'item' && (s.it.slot === 'gun' || s.it.slot === 'bow')) ? '<div class="tny-bar2 ok">持っている</div>' : `<button class="tny-bar2 sub" data-eq="${s.kind}:${s.id}">${s.kind === 'horse' ? '乗る' : s.kind === 'gun' ? '使う' : '着ける'}</button>`;
    else act = `<button class="tny-bar2" data-buy="${s.kind}:${s.id}"${s.cost > z() ? ' disabled' : ''} aria-label="銭 ${num(s.cost)}で買う">${svg('coin')}${num(s.cost)}${s.cost > z() ? `<small>あと${IKUSA(G, s.cost - z())}</small>` : ''}</button>`;
    const k = shotKey(s), u = k && itemShotCached(k);
    const tb = K1310 && s.kind !== 'troop' && canTry(tryKey(s)) ? `<button class="tny-try" data-try="${s.kind}:${s.id}" aria-label="${esc(s.name)}を試着する">試着</button>` : '';
    const pic = k ? `<span class="tny-shot" data-shot="${k}">${u ? `<img src="${u}" alt="">` : svg(icOf(s))}</span>` : svg(icOf(s));
    const stamp = s.tag && !s.own ? `<span class="tny-stamp">${esc(s.tag)}</span>` : (tab === 'rec' && !s.own && !s.lock ? '<span class="tny-stamp">おすすめ</span>' : '');
    // K1860（長 12/30）：試着の釦は値段の帯の横、判は名の札の左。絵の上には何も重ねない。絵は札の空きの高さを使う
    if (K1860 && !el.classList.contains('k62')) return `<div class="${cls}"><div class="tny-ttl">${stamp}${esc(s.name)}</div>${pic}<div class="tny-b"><div class="tny-pips">${bars(s)}</div><div class="tny-note">${bun(s.note || '')}</div></div><div class="tny-foot">${tb}${act}</div></div>`;
    return `<div class="${cls}"><div class="tny-ttl">${esc(s.name)}</div>${pic}${tb}${stamp}<div class="tny-b"><div class="tny-pips">${bars(s)}</div><div class="tny-note">${bun(s.note || '')}</div></div>${act}</div>`;
  };
  const card = (s) => {
    if (K1302) return card2(s);
    const cls = `tny-c${s.worn ? ' worn' : ''}${s.lock ? ' lock' : ''}`;
    let act;
    if (s.lock) act = `<span class="tny-why">${esc(s.lock)}</span>`;
    else if (s.worn) act = `<span class="tny-ok">${s.kind === 'horse' ? '騎乗中' : s.kind === 'gun' ? '使用中' : '着用中'}</span>`;
    else if (s.own) act = (s.kind === 'item' && (s.it.slot === 'gun' || s.it.slot === 'bow')) ? '<span class="tny-ok">持っている</span>' : `<button class="sub" data-eq="${s.kind}:${s.id}">${s.kind === 'horse' ? '乗る' : s.kind === 'gun' ? '使う' : '着ける'}</button>`;
    else act = `<span class="tny-pr">銭 ${num(s.cost)}</span>${s.cost > z() && z() > 0 ? `<span class="tny-why">あと ${num(s.cost - z())}</span>` : ''}<button data-buy="${s.kind}:${s.id}"${s.cost > z() ? ' disabled' : ''}>買う</button>`;
    return `<div class="${cls}">${(() => { const k = shotKey(s), u = k && itemShotCached(k); return k ? `<span class="tny-shot" data-shot="${k}">${u ? `<img src="${u}" alt="">` : svg(icOf(s))}</span>` : svg(icOf(s)); })()}<div class="tny-b"><div class="tny-n"><b>${esc(s.name)}</b>${s.tag ? `<span class="tny-tag">${esc(s.tag)}</span>` : ''}</div>
      <div class="tny-pips">${bars(s)}</div><div class="tny-note">${bun(s.note || '')}</div><div class="tny-act">${act}</div></div></div>`;
  };
  const troopHead = () => {
    const cap = chokuCap(G), alive = chokuAlive(G), need = chokuNeed(G), plan = refillPlan(G);
    if (!cap) return `<div class="tny-troop">${svg('troop')}<span>${'足軽に上がると直属兵を持てます'}</span></div>`;
    return `<div class="tny-troop">${svg('troop')}<span>直属兵 <b class="tny-cnt">${alive}/${cap}</b></span><span class="tny-bar" aria-hidden="true"><b style="width:${Math.min(100, alive / cap * 100)}%"></b></span>
      ${need ? `<button data-refill="1"${plan.cost > z() ? ' disabled' : ''}>不足分を一括補充（${need}人・銭 ${num(plan.cost)}）</button>` : '<span class="tny-ok">揃っている</span>'}</div>`;
  };
  const troopCard = (kind) => {
    const d = CHOKU_KINDS[kind], need = chokuNeed(G);
    const lock = rank(G) < d.minRank ? `${RANKS[d.minRank].name}から` : '';
    const nPack = Math.min(d.pack, need), packCost = nPack === d.pack ? d.packCost : nPack * d.one;
    if (K1302) return `<div class="tny-c${lock ? ' lock' : ''}"><div class="tny-ttl">${esc(d.name)}</div>${svg(kind === 'gun' ? 'gun' : kind === 'bow' ? 'bow' : kind === 'cavalry' ? 'horse' : 'spear')}<div class="tny-b"><div class="tny-note">1人 銭${d.one}・${d.pack}人 銭${num(d.packCost)}</div></div>
      ${lock ? `<div class="tny-bar2 ok" style="background:linear-gradient(var(--iro-sumi-5,#5a5a5a),var(--iro-sumi-4,#444))">🔒 <small style="color:var(--iro-washi-0,#eee)">${esc(lock)}</small></div>` : `<div class="tny-row2"><button data-hire="${kind}:1"${!need || d.one > z() ? ' disabled' : ''}>1人<small>銭 ${d.one}</small></button>
      <button data-hire="${kind}:${nPack || d.pack}"${!nPack || packCost > z() ? ' disabled' : ''}>${nPack || d.pack}人<small>銭 ${num(nPack ? packCost : d.packCost)}</small></button></div>`}</div>`;
    return `<div class="tny-c${lock ? ' lock' : ''}">${svg(kind === 'gun' ? 'gun' : kind === 'bow' ? 'bow' : kind === 'cavalry' ? 'horse' : 'spear')}<div class="tny-b"><div class="tny-n"><b>${esc(d.name)}</b><span class="tny-tag">1人 銭${d.one}</span></div>
      <div class="tny-note">${d.pack}人 銭${num(d.packCost)}</div>
      ${lock ? `<div class="tny-act"><span class="tny-why">${esc(lock)}</span></div>` : `<div class="tny-row2"><button data-hire="${kind}:1"${!need || d.one > z() ? ' disabled' : ''}>1人<small>銭 ${d.one}</small></button>
      <button data-hire="${kind}:${nPack || d.pack}"${!nPack || packCost > z() ? ' disabled' : ''}>${nPack || d.pack}人<small>銭 ${num(nPack ? packCost : d.packCost)}</small></button></div>`}</div></div>`;
  };
  const listHtml = () => {
    if (tab === 'rec') {
      const r = recommend(G);
      return r.map((s) => (s.kind === 'refill' ? troopHead() : card(s))).join('') || '<div class="tny-empty">いまは揃っている</div>';
    }
    if (tab === 'armor') return lowerLast(G, ARMOR.map((id) => itemState(G, id)).filter(Boolean)).map(card).join('');
    if (tab === 'blade') return BLADE.map((id) => itemState(G, id)).filter((s) => s && (s.cost || s.own)).map(card).join('');
    if (tab === 'ranged') return [itemState(G, 'yumi'), ...Object.values(GUN_KINDS).map((k) => gunState(G, k))].filter(Boolean).map(card).join('');
    if (tab === 'horse') return ['tsukikage', 'daba', 'hayate', 'iwane'].map((id) => horseState(G, id)).filter(Boolean).map(card).join('');
    return troopHead() + Object.keys(CHOKU_KINDS).map(troopCard).join('');
  };
  // K1414：部類の品の並び（兵は除く）と、選んだ品
  let pick = '';
  const statesOf = () => {
    if (tab === 'rec') return recommend(G);
    if (tab === 'armor') return lowerLast(G, ARMOR.map((id) => itemState(G, id)).filter(Boolean));
    if (tab === 'blade') return BLADE.map((id) => itemState(G, id)).filter((s) => s && (s.cost || s.own));
    if (tab === 'ranged') return [itemState(G, 'yumi'), ...Object.values(GUN_KINDS).map((k) => gunState(G, k))].filter(Boolean);
    if (tab === 'horse') return ['tsukikage', 'daba', 'hayate', 'iwane'].map((id) => horseState(G, id)).filter(Boolean);
    return [];
  };
  const keyOf = (s) => `${s.kind}:${s.id}`;
  const picHtml = (s) => { const k = shotKey(s), u = k && itemShotCached(k); return k ? `<span class="tny-shot" data-shot="${k}">${u ? `<img src="${u}" alt="">` : svg(icOf(s))}</span>` : svg(icOf(s)); };
  const heroHtml = (s) => {
    if (!s) return '<div class="k14h"><div class="im"></div><div class="nt">いまは揃っている</div></div>';
    let act;
    if (s.lock) act = `<button class="k14by" disabled>🔒 ${esc(s.lock)}</button>`;
    else if (s.worn) act = `<button class="k14ok" disabled>${s.kind === 'horse' ? '騎乗中' : s.kind === 'gun' ? '使用中' : '身に着けている'}</button>`;
    else if (s.own) act = (s.kind === 'item' && (s.it.slot === 'gun' || s.it.slot === 'bow')) ? '<button class="k14ok" disabled>持っている</button>' : `<button class="k14by" data-eq="${keyOf(s)}">${s.kind === 'horse' ? '乗る' : s.kind === 'gun' ? '使う' : '着ける'}</button>`;
    else act = `<button class="k14by" data-buy="${keyOf(s)}"${s.cost > z() ? ' disabled' : ''}>${num(s.cost)} 文で買う</button>`;
    const tb = K1310 && s.kind !== 'troop' && canTry(tryKey(s)) ? `<button class="k14tr" data-try="${keyOf(s)}">試着する</button>` : '';
    const stamp = s.tag && !s.own ? `<span class="tny-stamp">${esc(s.tag)}</span>` : (tab === 'rec' && !s.own && !s.lock ? '<span class="tny-stamp">おすすめ</span>' : '');
    const short = !s.own && !s.lock && s.cost > z() ? `<div class="why">あと ${num(s.cost - z())} 文。戦に出ると銭が入る</div>` : '';
    const k = shotKey(s), u = k && itemShotCached(k);
    const live = K1707 && canTry(tryKey(s)) ? ` data-k7="${keyOf(s)}" data-k7t="${tryKey(s)}"` : '';
    const spin = !K1707 && K1430 && tb ? ` data-try="${keyOf(s)}" role="button" aria-label="${esc(s.name)}を回して見る"` : '';   // K1430：大きな絵を押すと品だけを3Dで全方向に回して見る
    return `<div class="k14h"><div class="im${spin ? ' k1430' : ''}${K1476 && s.kind === 'horse' ? ' k76' : ''}"${spin}${live}>${spin ? '<span class="k1430i"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M18 2.5v4.5h-4.5M6 21.5V17h4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' : ''}${k ? `<span class="tny-shot" data-shot="${k}" style="display:contents">${u ? `<img src="${u}" alt="">` : svg(icOf(s))}</span>` : svg(icOf(s))}${stamp}</div>
      <div class="hd"><h2>${esc(s.name)}</h2>${s.own || s.lock ? '' : `<span class="pr">${svg('coin')}${num(s.cost)}</span>`}</div>
      <div class="nt">${esc(s.note || '')}</div><div class="tny-pips">${bars(s)}</div>${short}<div class="k14row">${tb}${act}</div></div>`;
  };
  const gridCard = (s) => `<button type="button" class="k14c${keyOf(s) === pick ? ' on' : ''}${s.lock ? ' lock' : ''}" data-sel="${keyOf(s)}" aria-label="${esc(s.name)}">${picHtml(s)}${s.worn ? '<span class="own">身に着けている</span>' : s.own ? '<span class="own">持っている</span>' : ''}<b>${esc(s.name)}</b>${s.lock ? `<span class="lk">🔒 ${esc(s.lock)}</span>` : s.own ? '' : `<span class="p">◎ ${num(s.cost)}</span>`}</button>`;
  const bodyB = () => {
    const all = statesOf(), L = all.filter((x) => x.kind !== 'refill');
    if (!L.some((x) => keyOf(x) === pick)) pick = L[0] ? keyOf(L[0]) : '';
    const cur = L.find((x) => keyOf(x) === pick);
    return `<div class="k14b">${heroHtml(cur)}<div class="k14g">${all.some((x) => x.kind === 'refill') ? troopHead() : ''}${L.map(gridCard).join('')}</div></div>`;
  };
  const draw = () => {
    dropHere();
    const first = !G.tonyaSeen;
    // 12/27 kwatch残（K1482 の直しの戻り）：帯を横に流す品の列の中に置くと、幅いっぱいの帯が品の札を全部画面の外へ押し出す（874×402 で品 0 枚）。列の外（見出しの下）に置く。?k1482=0 は前の列の中の札
    const firstHtml = first ? '<div class="tny-first' + (K1482 ? ' k1482' : '') + '" role="status">ここで購入した装備・兵は出陣時に使用できます' + (K1860 ? '' : '<button data-a="seen">分かった</button>') + '</div>' : '';
    const scroll = el.querySelector('.tny-list')?.scrollTop || 0; const scrollX = el.querySelector('.tny-list')?.scrollLeft || 0;
    el.innerHTML = `<div class="tny-top"><button class="tny-back" data-a="close" aria-label="戻る">${K1302 ? "←" : "✕ 戻る"}</button><h1>問屋</h1>${K1310 ? '<button class="tny-all" data-a="all">全部を見る・試着</button>' : ''}
      <span class="tny-zeni" aria-label="銭 ${num(z())}">${svg('coin')}<span>銭</span><b>${num(z())}</b></span>${K1267ZERO && z() <= 0 ? '<span class="tny-why" style="align-self:center">戦に出ると銭が入る</span>' : ''}${(ZENI1 || zeniOnly()) && kobanOf() < 100 ? '' : '<button class="tny-add" data-a="add">銭を追加</button>'}</div>
      ${K1482 && !(K1414 && tab !== 'troop') ? firstHtml : ''}<div class="tny-main"><div class="tny-tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
      ${K1414 && tab !== 'troop' ? `${firstHtml}<div class="tny-list" role="tabpanel" style="display:contents">${bodyB()}</div>` : `<div class="tny-list" role="tabpanel">${K1482 ? '' : firstHtml}${listHtml()}</div>`}</div><div class="tny-ov"></div><div class="tny-toast" role="status"></div>`;
    el.querySelector('.tny-list').scrollTop = scroll; el.querySelector('.tny-list').scrollLeft = scrollX;
    bind();
    if (view) { const im = el.querySelector('.k14h .im[data-k7]'); if (im) view.show(im, G, im.dataset.k7t, im.dataset.k7); else view.dispose(); }
    // 撮った絵を順に差し込む（撮れなければ小さな絵のまま）
    for (const sp of el.querySelectorAll('.tny-shot[data-shot]')) {
      if (sp.querySelector('img')) continue;
      itemShot(sp.dataset.shot).then((u) => { if (u && sp.isConnected) sp.innerHTML = `<img src="${u}" alt="">`; });
    }
  };
  const done = (msg) => { save(G); sfx('merit'); draw(); toast(msg); };
  // 取り消せない買い物：所持の半分を超える時だけ、その場で確かめる
  const sure = (cost, label, go) => {
    if (cost <= z() / 2) return go();
    ask(`${label}`, `銭 ${num(cost)}（買うと残り ${num(z() - cost)}）。元に戻せません。`, [[`銭 ${num(cost)}で買う`, go, true], ['やめる', null]]);
  };
  const ask = (title, body, btns) => {
    const ov = el.querySelector('.tny-ov');
    ov.innerHTML = `<div class="tny-box" role="alertdialog" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${body ? `<p>${esc(body)}</p>` : ''}<div class="tny-btns">${btns.map(([l, , go, dis], i) => `<button data-i="${i}" class="${go ? 'go' : ''}"${dis ? ' disabled' : ''}>${l}</button>`).join('')}</div></div>`;
    ov.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => { const f = btns[+b.dataset.i][1]; ov.innerHTML = ''; f?.(); });
    ov.querySelector('button.go:not([disabled]), button')?.focus({ preventScroll: true });
  };
  const buy = (kind, id) => {
    if (kind === 'item') {
      const s = itemState(G, id); if (!s || s.own || s.lock || s.cost > z()) return;
      sure(s.cost, `${s.name}を買う`, () => {
        if ((G.owned || []).includes(id) || s.cost > z()) return;
        addKan(G, -kanOfZeni(s.cost)); spendLog(G, s.name, kanOfZeni(s.cost)); G.owned.push(id);
        if (G.equip && s.it.slot in G.equip && s.it.slot !== 'side') G.equip[s.it.slot] = id;
        if (s.it.slot === 'body' || s.it.slot === 'hat') G.wearPick = { ...(G.wearPick || {}), [s.it.slot]: id };   // K608 ⑤：自分で選んだ胴・兜は戦の姿にも出す（player.js shopWear）
        if (s.it.slot === 'gun' && !G.gunKind) G.gunKind = 'nami';
        done(`${s.name}を買った`);
      });
    } else if (kind === 'gun') {
      const k = GUN_KINDS[id], s = gunState(G, k); if (s.own || s.lock || s.cost > z()) return;
      sure(s.cost, `${s.name}を買う`, () => {
        addKan(G, -kanOfZeni(s.cost)); spendLog(G, s.name, kanOfZeni(s.cost));
        G.owned.push(k.id === 'nami' ? 'teppo' : k.item); G.gunKind = k.id;
        done(`${s.name}を買った`);
      });
    } else if (kind === 'horse') {
      const s = horseState(G, id); if (!s || s.own || s.lock || s.cost > z()) return;
      sure(s.cost, `${s.name}を買う`, () => {
        addKan(G, -kanOfZeni(s.cost)); spendLog(G, s.name, kanOfZeni(s.cost));
        G.horses = [...(G.horses || ['tsukikage']), id];
        G.horseBonds = { ...(G.horseBonds || {}), [id]: (G.horseBonds || {})[id] || { id, bond: 0 } };
        done(`${s.name}を買った`);
      });
    }
  };
  const equip = (kind, id) => {
    if (kind === 'item') { const it = ITEMS[id]; if (it && G.owned.includes(id) && G.equip && it.slot in G.equip) { G.equip[it.slot] = id; if (it.slot === 'body' || it.slot === 'hat') G.wearPick = { ...(G.wearPick || {}), [it.slot]: id }; } }
    else if (kind === 'gun') G.gunKind = id;
    else if (kind === 'horse') G.horse = { ...((G.horseBonds || {})[id] || { id, bond: 0 }), id };
    save(G); sfx('ui'); draw();
  };
  const hire = (kind, n) => {
    const d = CHOKU_KINDS[kind]; n = Math.min(n, chokuNeed(G)); if (!d || n <= 0 || rank(G) < d.minRank) return;
    const cost = n === d.pack ? d.packCost : n * d.one; if (cost > z()) return;
    sure(cost, `${d.name}を${n}人雇う`, () => {
      if (chokuNeed(G) < n || cost > z()) return;
      addKan(G, -kanOfZeni(cost)); spendLog(G, `${d.name}${n}人`, kanOfZeni(cost)); chokuAdd(G, kind, n);
      done(`${d.name}を${n}人雇った（直属兵 ${chokuAlive(G)}/${chokuCap(G)}）`);
    });
  };
  const refill = () => {
    const need = chokuNeed(G), p = refillPlan(G, need); if (!need || p.cost > z()) return;
    sure(p.cost, `不足分を一括補充（${need}人）`, () => {
      if (chokuNeed(G) !== need) return;
      addKan(G, -kanOfZeni(p.cost)); spendLog(G, `直属兵の補充${need}人`, kanOfZeni(p.cost));
      chokuAdd(G, 'bow', p.bow); chokuAdd(G, 'spear', p.spear);
      done(`直属兵を${need}人補充した（${chokuAlive(G)}/${chokuCap(G)}）`);
    });
  };
  // 銭を追加：小判から替える。足りなければ「小判が不足しています［小判を購入］［戻る］」
  const addZeni = () => {
    const kb = kobanOf();
    ask('小判を銭に替える', `いまの小判 ${num(kb)}`, [...KOBAN_TO_ZENI.map((x) => [`小判 ${num(x.koban)}<small>銭 ${num(x.zeni)}</small>`, () => {
      if (kobanBusy()) return;
      if (kobanOf() < x.koban) return short(x.koban - kobanOf());
      kobanToZeni(G, x).then((ok) => {
        if (ok) return done(`小判${num(x.koban)}を銭${num(x.zeni)}に替えた`);
        const have = kobanOf();
        if (have < x.koban) short(x.koban - have); else toast('保存できず、替えませんでした');
      });
    }, true]), ['戻る', null]]);
  };
  const short = (need) => ask('小判が不足しています', `あと ${num(need)} 必要です`, [['小判を購入', buyKoban, true], ['戻る', null]]);
  const buyKoban = async () => {
    if (o.buyKoban) return o.buyKoban(() => { if (el.isConnected) draw(); });
    try { const I = await import('./online/index.js'); if (I.openKinShop) return I.openKinShop(() => { if (el.isConnected) draw(); }); } catch (e) { /* 買い場がまだ無い */ }
    toast('小判の購入はアプリで行えます');
  };
  const openTry = (kind, id, back) => {
    const L = allStates(G), i = Math.max(0, L.findIndex((x) => x.kind === kind && x.id === id));
    const list = L.map((x) => ({ key: tryKey(x), name: x.name,
      info: `${esc(x.note || '')}<br>${x.worn ? '<b>着けている</b>' : x.own ? '<b>持っている</b>' : x.lock ? `<b>🔒 ${esc(x.lock)}</b>` : `<b>銭 ${num(x.cost)}</b>${x.cost > z() ? `（あと ${num(x.cost - z())}）` : ''}`}`,
      buy: !x.own && !x.lock && x.cost <= z() ? `銭 ${num(x.cost)}で買う` : x.own && !x.worn && x.kind !== 'gun' && !(x.kind === 'item' && (x.it.slot === 'gun' || x.it.slot === 'bow')) ? (x.kind === 'horse' ? '乗る' : '着ける') : '' }));
    tryOn(G, list[i].key, list[i].name, back, { list, i, onBuy: (j) => { const x = L[j]; closeTry(); if (x.own) equip(x.kind, x.id); else buy(x.kind, x.id); } });
  };
  const bind = () => {
    el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'close') { sfx('ui'); close(); } else if (a === 'add') { sfx('ui'); addZeni(); } else if (a === 'seen') { G.tonyaSeen = true; save(G); draw(); }
    });
    el.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { if (tab === b.dataset.tab) return; tab = b.dataset.tab; sfx('ui'); el.querySelector('.tny-list').scrollTop = 0; el.querySelector('.tny-list').scrollLeft = 0; draw(); });
    el.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => { const [k, id] = b.dataset.buy.split(':'); buy(k, id); });
    el.querySelectorAll('[data-eq]').forEach((b) => b.onclick = () => { const [k, id] = b.dataset.eq.split(':'); equip(k, id); });
    el.querySelectorAll('[data-hire]').forEach((b) => b.onclick = () => { const [k, n] = b.dataset.hire.split(':'); hire(k, +n); });
    el.querySelectorAll('[data-refill]').forEach((b) => b.onclick = refill);
    el.querySelectorAll('[data-sel]').forEach((b) => b.onclick = () => { if (pick === b.dataset.sel) return; pick = b.dataset.sel; sfx('ui'); const g = el.querySelector('.k14g'), y = g ? g.scrollTop : 0; draw(); const g2 = el.querySelector('.k14g'); if (g2) g2.scrollTop = y; });
    if (K1483) el.querySelectorAll('.im.k1430[data-try]').forEach((b) => { const [k, id] = b.dataset.try.split(':'), s = allStates(G).find((q) => q.kind === k && q.id === id); if (s) grabHere(G, tryKey(s), b); });   // K1483：全部の品を、この絵の中でつかんで回す
    // K1476：馬の大きな絵は、押すだけでなく横になぞっても回す窓を開く
    else el.querySelectorAll('.im.k76[data-try]').forEach((b) => { let x = null; b.addEventListener('pointerdown', (e) => { x = e.clientX; }); b.addEventListener('pointermove', (e) => { if (x != null && Math.abs(e.clientX - x) > 14) { x = null; b.click(); } }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { x = null; }); });
    // K1310：試着（その品から全部の品を一周）
    el.querySelectorAll('[data-try]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); sfx('ui'); const [k, id] = b.dataset.try.split(':'); openTry(k, id, b); });
    el.querySelectorAll('[data-a="all"]').forEach((b) => b.onclick = () => { sfx('ui'); const L = allStates(G); if (L[0]) openTry(L[0].kind, L[0].id, b); });
  };
  if (K1302) el.addEventListener('wheel', (e) => { const L = e.target.closest?.('.tny-list'); if (!L || (K1414 && e.target.closest?.('.k14b')) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; L.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
  draw();
  el.querySelector('.tny-tabs [aria-selected=true]')?.focus({ preventScroll: true });
  return close;
}

// ---- 出陣の前の支度の一行（hub.js preCard）：主武器・副武器・遠く・鎧・直属兵 と［問屋へ］ ----
let kitG = null;
const kitHorse = (G) => (HORSES[(G.horse || {}).id || 'tsukikage'] || HORSES.tsukikage).name;
// 出陣の前の支度で持ち物を選ぶ（K608 ⑤）：押すたびに持っている物の中で次へ。戦は G.equip（槍・鎧）・G.gunKind（筒）・G.horse（馬）をそのまま使う
const KIT = {
  weapon: (G) => (G.owned || []).filter((x) => ITEMS[x]?.slot === 'weapon'),
  body: (G) => ['', ...(G.owned || []).filter((x) => ITEMS[x]?.slot === 'body')],   // '' ＝既定の姿（9月の甲冑・守りは今の胴のまま）
  far: (G) => Object.values(GUN_KINDS).filter((k) => (k.id === 'nami' ? (G.owned || []).includes('teppo') : (G.owned || []).includes(k.item))).map((k) => k.id),
  horse: (G) => (ladderStep(G) >= 2 ? ['tsukikage', ...(G.horses || []).filter((h) => h !== 'tsukikage' && HORSES[h])] : []),
};
const kitText = (G, k) => k === 'weapon' ? (ITEMS[(G.equip || {}).weapon] || {}).name : k === 'body' ? (G.wearPick?.body ? (ITEMS[(G.equip || {}).body] || {}).name : (G.rank || 0) <= 2 && !/[?&]k1886=0(&|$)/.test(globalThis.location?.search || '') ? 'お貸し胴' : '九月の甲冑') : k === 'far' ? (KIT.far(G).length ? gunKindOf(G).name : (G.owned || []).includes('yumi') ? '弓' : '') : k === 'horse' ? kitHorse(G) : '';
// K1840：位が大名の本人だけ、支度の行に兜の釦（自分の兜を作る画面 kabuto_ui.js）
const kbIn = () => kabutoMark(42);
const kitKabuto = (G) => (isDaimyo(G) ? `<button type="button" data-kabuto style="min-width:52px;height:46px;padding:0 4px;border:1px solid var(--iro-kin,#c9a24a);border-radius:4px;background:rgba(var(--iro-washi-c,236,228,210),.14);display:inline-grid;place-items:center;cursor:pointer" aria-label="${isEn() ? 'Make your helmet' : '兜を作る'}">${kbIn()}</button>` : '');
if (typeof document !== 'undefined') document.addEventListener('click', (e) => {
  const kb = e.target.closest?.('.pc-kit [data-kabuto]');
  if (kb && kitG) { sfx('ui'); openKabuto(kitG, () => { if (kb.isConnected) kb.innerHTML = kbIn(); }); return; }
  const b = e.target.closest?.('.pc-kit [data-kit]'); const G = kitG; if (!b || !G) return;
  const k = b.dataset.kit, list = KIT[k]?.(G) || []; if (list.length < 2) return;
  const cur = k === 'weapon' ? G.equip.weapon : k === 'body' ? (G.wearPick?.body ? G.equip.body : '') : k === 'far' ? gunKindOf(G).id : (G.horse || {}).id || 'tsukikage';
  const next = list[(list.indexOf(cur) + 1) % list.length];
  if (k === 'weapon') G.equip.weapon = next; else if (k === 'body') { if (next) { G.equip.body = next; G.wearPick = { ...(G.wearPick || {}), body: next }; } else G.wearPick = null; } else if (k === 'far') G.gunKind = next;
  else G.horse = { ...((G.horseBonds || {})[next] || { id: next, bond: 0 }), id: next };
  save(G); sfx('ui');
  const v = b.querySelector('b'); if (v) v.textContent = kitText(G, k);
});
export function tonyaKitHtml(G) {
  if (!G || G.lord) return '';
  kitG = G;
  const cap = chokuCap(G);
  const cell = (k, label) => { const v = kitText(G, k); if (!v) return ''; const many = (KIT[k]?.(G) || []).length > 1;
    return many ? `<button type="button" data-kit="${k}" style="min-height:44px;padding:0 8px;border:1px solid var(--line,var(--iro-kin-5,#5a4a32));border-radius:4px;background:transparent;color:inherit;font:inherit" aria-label="${label}を替える"><small style="color:var(--washi-dim,var(--iro-washi-2,#cbbd9c));margin-right:4px">${label}</small><b style="font-weight:500">${esc(v)}</b> ↻</button>`
      : `<span><small style="color:var(--washi-dim,var(--iro-washi-2,#cbbd9c));margin-right:4px">${label}</small><b style="font-weight:500">${esc(v)}</b></span>`; };
  const side = (G.owned || []).includes('katana') ? `<span><small style="color:var(--washi-dim,var(--iro-washi-2,#cbbd9c));margin-right:4px">副武器</small>打刀</span>` : '';
  return `<div class="pc-kit" style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:6px 0;font-size:14px">${cell('weapon', '主武器')}${side}${cell('far', '遠く')}${cell('body', '鎧')}${kitKabuto(G)}${''/* K1231 kaito 12/20「馬の名」を外す：支度の一行に馬の名を出さない */}${cap ? `<span><small style="color:var(--washi-dim,var(--iro-washi-2,#cbbd9c));margin-right:4px">直属兵</small>${chokuAlive(G)}/${cap}</span>` : ''}
    <button type="button" class="btn" id="pc-tonya" style="min-height:44px;margin-left:auto">問屋へ</button></div>`;
}
