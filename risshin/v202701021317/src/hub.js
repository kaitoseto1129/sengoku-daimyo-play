// 本陣（家）と、戦を選ぶ（サムネの並び）・戦の前の一枚（docs/app_structure_1031.md の①②）
// 解禁・評定・次の戦は絵で示し、初めて迷う出世の条件と押した先は短い日本語で添える。
// K1411（kaito 12/24「一ヶ月以上前に作った天下の地図を出して」）：12/20 K1230 でホームから外した天下の地図（japan.js・内政・評定・武将・城攻め）へ、問屋の下から入れるように戻す。?k1411=0 で前
const K1411 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1411') : /[?&]k1411=0/.test(location.search));
// K1417：［出陣］でまず天下の地図（main.js sortieMap）。?k1417=0 で前
// K1422（kaito 12/24「出陣する押して、その後に戦いの選択肢として地図を用いて選べるようにしたい、この天下の地図はいらない」）：
//   ホームの［天下の地図］の札（K1411）と、出陣の前に挟んだ天下の地図（K1417）をやめ、［出陣］はいつも日本地図の戦選び（K1274 の地図）へ。
//   次の戦が稲生でも、地図で選んでから出陣する。?k1422=0 で前（K1411・K1417 の時の形）
const K1422 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1422') : /[?&]k1422=0/.test(location.search));
const K1417 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1417') : /[?&]k1417=0/.test(location.search));
import './k1408_select.js';   // K1408：どの選び窓も黒漆に金の縁の一覧に
import { Y17 } from './pre_info.js';
import { showScreen, topBack, RM, notice } from './screens.js';
import { clearedIds, passedIds, markLost } from './cleared.js';
import { lostLine, giftLine } from './manpai.js';   // 廿九⑭ 勝った印が残らない端末では、戦を選ぶ画面で一度だけ一行（?manpai=0 で前）
import { versusHtml } from './battle_mon.js';   // K660 札の下の家紋 対 家紋
import { ODA_LINE, lineOf, LADDER, ladderStep, rankLabel, SCENARIOS, SCENARIO_PICK, RANK_CEIL } from './state.js';
import { TEGARA_LADDER, tegaraSeed, tegaraStep, miseruStep, tsugi } from './merit.js';
import { rankDisp } from './mibun.js';   // K1977 ?mibun=1：十五人の組の足軽は組頭
import { K1480, growthHtml, openTegara } from './k1480_tegara.js';   // K1480 点の取り方と位の表
import { isDaimyo, myKabuto, homePic, keepHomePic } from './kabuto_jisaku.js';   // K1840 大名の兜
import { openKabuto, kabutoMark } from './kabuto_ui.js';
import { K1843 } from './k1843_daimyo.js';
import { sfx } from './audio.js';
import { dailyView, STREAK, refCheck } from './daily.js';   // 11/19 クラウド kaito2（battle_queue 1.8 最優先④・K318 決め4）
import { offerNoAds, buyNoAds } from './ads.js';
import { ZENI1 } from './zeni1.js';   // K2011 ?zeni1=1：Web でもホームの金の数は銭だけ（アプリは K0101ZENI の zeniOnly で既に銭だけ）
import { isBattleLocked, isWebOpen, zeniOnly, isFull, showPaywall, NOADS, FULL_NAME } from './paywall.js';
import { TOYOTOMI_LINE } from './toyotomi_line.js';
import { TOKUGAWA_LINE } from './tokugawa_line.js';
import { TOKUGAWA_PLAN } from './tokugawa_plan.js';
import { secretOpen, secretLeft, tokuWon } from './tokugawa_secret.js';
import { addEn, isEn } from './i18n.js';   // isEn：英語では元号の年を出さない（訳すと西暦になり「1566 — 1566」と重なった。K729 12/05）
import { myId, copyId, dispName, setDispName } from './net_invite.js';   // K740 ホームの足軽の上の自分の ID（押すと写す）・戦の札の［友達を招待する］
import { K1220UI } from './settings.js';   // 12/20 kaito（UI-B・K1225 K1226）：ホームの［友達］・自分の ID を外す（?k1220ui=0 で前）
// K1526（kaito 12/25「友達とプレイの枠がなくなってるから復活させて」）：12/20 の K1226 で外した二人遊びの入口を、右の列の四つ目の札で戻す（押すと部屋の待合）。?k1526=0 で前
const K1526 = typeof location === 'undefined' || !/[?&]k1526=0(&|$)/.test(location.search);
// K1270（kaito 12/21「武将図鑑と設定を消して欲しいのと、弥五郎を画像のように真ん中に置いて欲しい」・手本＝ほかの遊びのホーム：真ん中に本人の全身、左右に札）：
//   ホームを三つの列に。左＝出陣・問屋・友達、真ん中＝弥五郎の全身（枠と下地を外して大きく）と位・出世の階段、右＝オンライン軍団（登用・対戦・軍団）。
//   右上の設定の歯車は出さない（設定は戦の中の「止める」から開ける）。武将図鑑は 12/20 に外したまま。?k1270=0 で前
const K1270 = !/[?&]k1270=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '');
const K1270CSS = `<style>
  .hub.k1270 { grid-template-columns: minmax(0, .9fr) minmax(0, 1.25fr) minmax(0, .9fr); max-width: 1400px; }
  .hub.k1270 > .hub-col { grid-template-columns: minmax(0, 1fr); grid-template-rows: 1.7fr 1fr 1fr; }
  .hub.k1270 > .hub-col > * { grid-column: 1 / -1 !important; }
  .hub.k1270 > .hub-col.k1270r { grid-template-rows: auto 1fr 1fr 1fr; }
  .hub.k1270 .hub-me { border: 0; --stair-h: 58px; background: radial-gradient(ellipse at 50% 55%, rgba(var(--iro-washi-c,236,228,210),.10), transparent 62%); }
  .hub.k1270 .hub-me canvas { top: 0; height: calc(100% - var(--stair-h) - 34px); }
  .hub.k1270 .hub-rank { left: 8px; top: 2px; white-space: nowrap; }
  .hub.k1270 .hub-id { top: 4px; right: 4px; min-height: 44px; padding: 2px 8px; }
  .hub.k1270 .hub-id b { font-size: 13px; letter-spacing: .06em; }
  .hub.k1270 .hub-growth { bottom: calc(var(--stair-h) + 4px); text-align: center; background: rgba(var(--iro-sumi-c,20,18,15),.7); }
  .hub.k1270 .hub-bar { display: none; }
  .hub.k1270 .hub-stairs i { height: calc(40px + var(--n) * 2px); padding-top: 4px; }
  .hub.k1270 .hub-stairs i.now::before { top: -12px; border-width: 5px; border-top-width: 8px; }
  .hub.first.k1270 > .hub-col.k1270r { visibility: hidden; }
  #hub-gear.k1270-off { display: none !important; }
  .hub.k1270.k1220 > .hub-col.hub-l { grid-template-rows: 1.7fr 1fr; }
  @media (max-width: 640px) and (orientation: portrait) { .hub.k1270 { grid-template-columns: 1fr; } }
  /* 12/28 あいみ「スマホでのホーム画面変えて、ウェブと同じにして」：横＝人物の足が札の三行に隠れた→札を二行にして足まで見せる。
     縦＝出陣の札が 68px に潰れ字が切れ、銭と小判が［タイトルへ］に重なった→ウェブと同じ絵が見える高さにし、右の四枚は二列に。狭いウェブの「武将登用ガ…」の字切れも直す */
  @media (max-height: 500px) { .hub.k1480.k1270.k1227hm .hub-growth { font: 600 12px/1.6 var(--ui); padding: 2px; } .hub.k1480.k1270.k1227hm .hub-growth .t8r { flex-wrap: nowrap; letter-spacing: -.03em; } }
  @media (min-height: 501px) and (min-width: 641px) {
    .hub.k1670.k1227hm .hub-col > .hub-c.art > span:not(.hub-art), .hub.k1670.k1227hm .hub-col > .hub-c.art .tx { font-size: max(20px, min(34px, 3vw)); }
  }
  @media (max-width: 640px) and (orientation: portrait) {
    #screen:has(> .hub.k1227hm) > .hub-purse, body:has(.k76b) #screen > .hub-purse, .hub.k1227hm ~ .hub-purse { top: calc(max(8px, env(safe-area-inset-top, 0px)) + 52px) !important; right: 12px !important; }
    .hub.k1480.k1270.k1227hm { display: flex; flex-direction: column; height: auto; gap: 12px; margin-top: 50px; padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px)); }
    .hub.k1480.k1270.k1227hm > .hub-me { order: 0; flex: none; height: 300px; min-height: 0; }
    .hub.k1480.k1270.k1227hm > .hub-col { display: grid; gap: 10px; flex: none; }
    .hub.k1480.k1270.k1227hm > .hub-col.hub-l { order: -1; grid-template-columns: 1.6fr 1fr; grid-template-rows: 150px; }
    .hub.k1480.k1270.k1227hm > .hub-col.k1270r { order: 1; grid-template-columns: 1fr 1fr; grid-template-rows: auto 84px 84px; }
    .hub.k1480.k1270.k1227hm > .hub-col > * { grid-column: auto !important; }
    .hub.k1480.k1270.k1227hm > .hub-col > .hub-ol { grid-column: 1 / -1 !important; }
    .hub.k1480.k1270.k1227hm .hub-go { height: 100%; }
    .hub.k1480.k1270.k1227hm .hub-go .nm { font-size: 40px; }
    .hub.k1670.k1227hm .hub-col > .hub-c.art > span:not(.hub-art), .hub.k1670.k1227hm .hub-col > .hub-c.art .tx { font-size: 20px; padding: 0 8px 6px; letter-spacing: 0; }
    .hub.k1480.k1270.k1227hm .hub-growth { font-size: 14px; padding: 4px 6px; }
    .hub.k1480.k1270.k1227hm .hub-stairs i { font-size: 13px; letter-spacing: -.04em; }
  }
</style>`;
// 12/28 あいみ「ホームの ui が一生治らない」：意味の分からない印（出陣の札のピンと旗）を出さない・位の札は同じ高さで一列にそろえ「足軽大将」を折らず鍵と重ねない。
//   数（1000×545）：位の札の高さ 46〜56px の階段・足軽大将は二行で鍵に重なり。?k1228hub=0 で前
if (typeof document !== 'undefined' && !/[?&]k1228hub=0(&|$)/.test(location.search)) document.head.insertAdjacentHTML('beforeend', `<style id="k1228hub-css">
#screen .hub.k1227hm .hub-c.art .hub-art img[src*="k1228hm_"] { object-position: 50% 0; }   /* 顔と交わる刀を字の上に */
#screen .hub .hub-go .departure-pin, #screen .hub .hub-go .hub-merit { display: none !important; }
html:not([lang=en]) #screen .hub .hub-stairs { align-items: stretch !important; }
html:not([lang=en]) #screen .hub .hub-stairs i { box-sizing: border-box; height: 100% !important; min-height: 0; padding: 7px 0 22px !important; white-space: nowrap; letter-spacing: -.04em; line-height: 1.2; font-size: clamp(12px, 1.35vw, 20px); }
html:not([lang=en]) #screen .hub .hub-stairs i.now { padding: 0 !important; display: flex; align-items: center !important; justify-content: center !important; }
</style>`);
const K1211_27 = !/[?&]k1211_27=0/.test(typeof location !== 'undefined' ? location.search : '');
addEn([['友達を招待する', 'Invite a friend'], ['ID（押すと写す）', 'ID (tap to copy)'], ['自分の ID・押すと写す', 'Your ID. Tap to copy'], ['ID で仲間を招く', 'Invite a friend by ID'], ['二人で出陣・ID で仲間を招く', 'Play together. Invite a friend by ID'], ['二人で出陣', 'Play together'], ['名前で仲間を招く', 'Invite a friend by name'], ['二人で出陣・名前で仲間を招く', 'Play together. Invite a friend by name'], ['友達', 'Friends'], ['足して一緒に出陣', 'Add and play together'], ['友達・足して一緒に出陣', 'Friends. Add and play together']]);   // K735

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 同じ戦の絵がある家の戦は、自前の絵ができるまでその絵を使う（K652・kaito 11/25 サムネが無い）
const HOUSE_THUMB = {};   // K652（11/25）：家の編の全戦に自前のサムネ（assets/thumbs/<id>.webp）を入れたので、仮に当てる表は空
// k1228hm（あいみ 12/28「六枚送るから順番に全部当てはめていって」）：五枚は k1227hm と同じ絵・友達とプレイだけ新しい絵（assets/home/k1228hm_tomodachi.webp・?k1228hm=0 で前）
// k1227hm（あいみ 12/27「ホーム画面の六つの画像を変えたい。出陣、問屋、ガチャ、オンライン対戦、友達とプレイ、軍団の順番」）：あいみ提供の六枚（assets/home/k1227hm_*.webp）。?k1227hm=0 で前の k1670
const K1227HM = typeof location === 'undefined' || !/[?&]k1227hm=0(&|$)/.test(location.search);
// k1227ok（あいみ 12/27「攻略済み、っていう文字を大きくして、フォントやデザインも統一して」）：緑の小さな札をやめ、番号の札と同じ黒地に金の縁・金の太い明朝で、絵の左下に大きく。?k1227ok=0 で前
const K1227OK = typeof location === 'undefined' || !/[?&]k1227ok=0(&|$)/.test(location.search);
const homeArt = (k) => new URL(`../assets/home/${k}.webp`, import.meta.url).href;
const K1274 = typeof location === 'undefined' || !/[?&]k1274=0/.test(location.search);
const SHOP_MAP = typeof location !== 'undefined' && /[?&]shop_map=1(&|$)/.test(location.search);   // K1274・K1291 日本地図から選ぶ・札に場所
export const thumbURL = (id) => new URL(`../assets/thumbs/${id}.webp`, import.meta.url).href;
// あらすじ（二行・一文を短く）。screens.js の LORE に無い二戦だけここに
const battleName = (b) => b.id === 'inou' ? '稲生の戦い' : b.name;
const MORE = {
  inou: ['信長と弟の信勝が、兵を集めて争った', 'あなたは信長の兵。せめてくる敵を倒す'],
  okawachi: ['伊勢の北畠氏が、大河内城にこもった', '城を囲み、夜の攻め口で木戸へ寄せる'],
  echizen_ikko: ['府中が落ち、越前の一向一揆が山の寺へ逃げ込んだ', '十六日の昼から十七日の朝まで、門と堂を破り奥の院まで狩る'],
};
const yearNum = (b) => typeof b.year === 'number' ? String(b.year) : (String(b.year || '').match(/（(\d{4})）/) || [])[1] || '';
// K1886 乙（12/30）：year が数だけの戦（徳川編ほか）は札の頭が「1600　1600」と二度出ていた。元号の字が年と同じなら書かない（地図の一覧 yearOf と同じ決め）。?k1886=0 で前
const K1886_Y = typeof location !== 'undefined' && !/[?&]k1886=0(&|$)/.test(location.search);
const eraHead = (b) => { const a = String(b.year || '').replace(/（\d+）.*$/, ''); return K1886_Y && (!a || a === yearNum(b)) ? '' : `${esc(a)}　`; };
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
// 出陣と次に遊ぶ戦を同じ行き先のピンで結ぶ。字や動く案内は増やさない。
const NEXT_PIN = '<svg class="departure-pin" viewBox="0 0 40 52" aria-hidden="true"><path d="M20 49C16 42 3 29 3 20a17 17 0 1 1 34 0c0 9-13 22-17 29Z" fill="var(--iro-kin-2,#e6c77a)" stroke="var(--iro-sumi,#14120f)" stroke-width="3"/><circle cx="20" cy="20" r="6" fill="var(--iro-sumi,#14120f)"/></svg>';
// 攻略済みの印：朱の丸に白い印（字は使わない）

// 絵の印（本陣の札）
const ICON = {
  shop: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 52 46 12M18 52 52 12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M44 10l8-2-2 8z" fill="currentColor"/><path d="M20 40c0-9 6-15 12-15s12 6 12 15H20z" fill="currentColor" opacity=".85"/><path d="M16 40h32" stroke="currentColor" stroke-width="3"/><path d="M26 25l-8-9M38 25l8-9" stroke="currentColor" stroke-width="2.5"/></svg>',
  train: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="40" cy="26" r="14" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="40" cy="26" r="7" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="40" cy="26" r="2.5" fill="currentColor"/><path d="M40 40v16M32 56h16" stroke="currentColor" stroke-width="3"/><path d="M8 52 33 30" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  ladder: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 58V10M38 58V10" stroke="currentColor" stroke-width="3"/><path d="M18 50h20M18 40h20M18 30h20M18 20h20" stroke="currentColor" stroke-width="3"/><path d="M46 8v26" stroke="currentColor" stroke-width="2.5"/><path d="M46 9h12l-3 5 3 5H46z" fill="currentColor"/></svg>',
  set: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 20a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm0 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" fill="currentColor"/><path d="M29 6h6l1 7 5 2 6-4 4 4-4 6 2 5 7 1v6l-7 1-2 5 4 6-4 4-6-4-5 2-1 7h-6l-1-7-5-2-6 4-4-4 4-6-2-5-7-1v-6l7-1 2-5-4-6 4-4 6 4 5-2z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>',
  town: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 30 22 18l16 12M40 30l10-8 10 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M10 28v24h24V28M43 28v24h14V28" fill="none" stroke="currentColor" stroke-width="3"/><path d="M18 52V40h8v12" fill="currentColor"/></svg>',
  map: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 14l16-6 16 6 16-6v42l-16 6-16-6-16 6z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M24 8v42M40 14v42" stroke="currentColor" stroke-width="2"/><circle cx="32" cy="30" r="4" fill="currentColor"/></svg>',
  realm: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 50h52M10 50V30h44v20" fill="none" stroke="currentColor" stroke-width="3"/><path d="M4 30 32 12l28 18z" fill="currentColor"/><path d="M16 50V38h8v12M40 50V38h8v12" fill="currentColor" opacity=".8"/><path d="M10 58c6-4 12-4 18 0s12 4 18 0 8-3 10-2" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>',
  toiya: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 22c0-6 8-10 18-10s18 4 18 10v22c0 6-8 10-18 10s-18-4-18-10z" fill="currentColor" opacity=".85"/><path d="M14 30c4 4 32 4 36 0M14 40c4 4 32 4 36 0" fill="none" stroke="var(--iro-sumi-2,#1d1a16)" stroke-width="2.5"/><path d="M26 12l6-6 6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  zukan: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 8h40v48H12z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="26" r="8" fill="currentColor"/><path d="M18 52c0-10 6-15 14-15s14 5 14 15z" fill="currentColor"/></svg>',
  log: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 8h30l8 8v40H14z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M22 26h22M22 36h22M22 46h14" stroke="currentColor" stroke-width="3"/></svg>',
  ask: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="16" width="48" height="34" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M8 18l24 18 24-18" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  // K595・K598：オンライン軍団の二つ（登用＝書状と印・対戦＝交えた槍）
  toyo: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 10h32v44H16z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M23 22h18M23 31h18M23 40h10" stroke="currentColor" stroke-width="3"/><circle cx="42" cy="46" r="6" fill="var(--iro-shu,#b8302a)"/></svg>',
  gundan: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 8v48" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M18 10h26l-6 9 6 9H18z" fill="var(--iro-shu,#b8302a)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="40" cy="44" r="5" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="52" cy="44" r="5" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="46" cy="54" r="5" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
  tomo: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="22" cy="20" r="8" fill="currentColor"/><circle cx="42" cy="20" r="8" fill="currentColor" opacity=".75"/><path d="M8 54c0-11 6-20 14-20s14 9 14 20zM28 54c0-11 6-20 14-20s14 9 14 20z" fill="currentColor"/></svg>',
  match: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 54 50 12M52 54 14 12" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M50 12l4-6-7 2zM14 12l-4-6 7 2z" fill="currentColor"/><path d="M22 46l-6 6M42 46l6 6" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>',
  merit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18" stroke="currentColor" stroke-width="2"/><path d="M7 4h12l-3 4 3 4H7z" fill="currentColor"/></svg>',
};

const CSS = `<style>
  .hub, .pk, .pc { --gap: 10px; color: var(--washi); }
  /* ホーム（kaito 11/1）：横画面で、左に入口のボタン、右に今の自分の姿と出世の階段 */
  .hub { display: grid; grid-template-columns: minmax(0, .82fr) minmax(0, 1.18fr); gap: 14px; max-width: 1200px; margin: 0 auto; align-items: stretch; }
  .hub-col { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); grid-template-rows: 2.2fr auto minmax(60px, 1fr) minmax(48px, .7fr) minmax(52px, .85fr); gap: var(--gap); }
  /* K595・K598（11/21 home_economy の修正版）：出陣／── オンライン軍団 ──［武将登用］［オンライン対戦］／［問屋］／［城下町］［武将図鑑］［設定］ */
  .hub-col > .hub-c { grid-column: span 2; }
  .hub-col > .hub-c.on2 { grid-column: span 2; }
  .hub-col > .hub-c.wide { grid-column: 1 / -1; }
  .hub-col > .hub-c.half { grid-column: span 3; }
  /* 12/18 kaito「友達を招待する UI が分かりづらい」：待合（K836）の時、出陣の横に大きな［友達と出陣］を一つだけ（押せば部屋と招く札） */
  .hub-col .hub-go.tw { grid-column: span 4; }
  .hub-col > .hub-c.hub-tomo { grid-column: span 2; flex-direction: column; justify-content: center; gap: 6px; text-align: center; background: linear-gradient(180deg, var(--iro-moegi,#2f7d43), var(--iro-moegi-5,#1f5a2f)); border-color: var(--iro-moegi-2,#7fd18f); color: var(--iro-washi-0,#fff); font-size: max(18px, calc(20px * var(--text-scale, 1))); font-weight: 800; }
  .hub-col > .hub-c.hub-tomo svg { width: 46px; height: 46px; }
  .hub-col > .hub-c.hub-tomo small { color: var(--iro-moegi-1,#e6ffe9); }   /* K735：［問屋］［二人で出陣］を一つの段に半分ずつ */
  .hub-col > .hub-c.lowrow { grid-column: span 3; flex-direction: column; justify-content: center; gap: 2px; padding: 4px; text-align: center; letter-spacing: 0; }
  .hub-ol { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; margin: 2px 0 -2px; color: var(--kin); font: 600 max(12px, calc(13px * var(--text-scale, 1))) var(--ui); letter-spacing: .16em; }
  .hub-ol::before, .hub-ol::after { content: ''; flex: 1; height: 1px; background: rgba(var(--iro-kin-2-c,230,199,122),.5); }
  .hub-c.on2 { border-color: rgba(var(--iro-kin-2-c,230,199,122),.55); }
  /* 12/16 UI 照らし：パソコンで三つ並び（登用・対戦・軍団）の名が「ガ／チャ」「オンライン／対戦」と途中で折れていた。どの大きさでも絵の下に名を一行で、添えの字は出さない（携帯と同じ） */
  .hub-col > .hub-c.on2 { flex-direction: column; justify-content: center; gap: 4px; text-align: center; }
  .hub-col > .hub-c.on2 .tx { align-items: center; white-space: nowrap; }
  .hub-col > .hub-c.on2 .tx small { display: none; }
  .hub-c .tx { display: flex; flex-direction: column; min-width: 0; }
  .hub-c .tx small { font: 500 max(12px, calc(12px * var(--text-scale, 1))) var(--ui); letter-spacing: 0; color: var(--washi-dim, var(--iro-washi-2,#c9bfa9)); line-height: 1.3; }
  .hub-free { position: absolute; top: -8px; right: -5px; z-index: 1; padding: 1px 7px; border-radius: 10px; background: var(--iro-shu,#b8302a); border: 1px solid var(--iro-kin-2,#f4d98a); color: var(--iro-washi-0,#fff); font: 700 12px var(--ui); letter-spacing: 0; line-height: 18px; }
  .hub-free[hidden] { display: none; }
  .hub-purse { position: fixed; z-index: 20; top: max(8px, env(safe-area-inset-top, 0px)); right: max(12px, env(safe-area-inset-right, 0px)); display: flex; gap: 8px; }
  .hub-purse > span { display: flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 12px; border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); border-radius: 4px; background: rgba(var(--iro-sumi-c,20,18,15),.82); font: 600 15px var(--ui); color: var(--washi); }
  .hub-purse b { font-variant-numeric: tabular-nums; font-size: 16px; }
  .hub-purse i { width: 16px; height: 16px; border-radius: 50%; flex: none; }
  .hub-purse .zeni i { background: radial-gradient(circle at 35% 35%, var(--iro-kin,#e0a070), var(--iro-kin-4,#9a5a2a)); box-shadow: inset 0 0 0 2px var(--iro-kin-5,#6a3a1a); display: inline-flex; align-items: center; justify-content: center; }
  .hub-purse .zeni i::after { content: ''; width: 5px; height: 5px; background: var(--iro-sumi,#14120f); }
  .hub-purse .koban i { width: 12px; height: 18px; border-radius: 50% / 50%; background: radial-gradient(ellipse at 40% 35%, var(--iro-kin-2,#f4d98a), var(--iro-kin,#b8913a)); box-shadow: inset 0 0 0 1.5px var(--iro-kin-4,#8a6a2a); }
  a.hub-c { text-decoration: none; box-sizing: border-box; }
  #hub-ask span { white-space: nowrap; letter-spacing: 0; }
  .hub-col .hub-go { grid-column: 1 / -1; }
  /* K637 #3（11/24）：戦を一度もしていない初めてのホームは、出陣を大きく見せ、登用・オンライン・軍団・問屋・図鑑は稲生に勝つまで出さない（字は足さない） */
  .hub.first .hub-ol, .hub.first .hub-c.on2, .hub.first .hub-c.wide, .hub.first .hub-c.half, .hub.first .hub-c[data-k="zukan"] { display: none; }
  .hub.first .hub-col { grid-template-rows: 1fr minmax(44px, 56px); }
  .hub.first .hub-col > .hub-c.lowrow { grid-column: span 3; }
  @media (min-height: 501px) { .hub { height: min(720px, calc(100dvh - 120px)); margin-top: 8px; } .hub-c svg { width: 44px; height: 44px; } .hub-c { font-size: max(16px, calc(17px * var(--text-scale, 1))); } }
  .hub-me { position: relative; display: flex; flex-direction: column; justify-content: flex-end; min-height: 300px; overflow: hidden; background: radial-gradient(ellipse at 50% 40%, rgba(var(--iro-washi-c,236,228,210),.07), transparent 70%); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.14); }
  /* 11/19 クラウド kaito2（battle_queue 1.8 最優先④「翌日また開く理由」・K318 の決め4「家の画面に今日の飾りと次の飾りの影。字は付けない」）：
     開いた日の褒美の旗五つ（もらった物はその色・次は影）と、今日のお題三つ（果たした物は金の点）を、今の姿の右上に絵だけで置く。押すと今日のお題 */
  .hub-daily { position: absolute; z-index: 2; top: 6px; right: 6px; min-width: 44px; min-height: 44px; display: flex; flex-direction: column; align-items: flex-end; justify-content: center; gap: 5px; padding: 6px 8px; background: rgba(var(--iro-sumi-c,20,18,15),.55); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.22); cursor: pointer; }
  .hub-daily .fl { display: flex; gap: 3px; } .hub-daily .fl i { width: 9px; height: 13px; background: rgba(var(--iro-washi-c,236,228,210),.12); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.32); }
  .hub-daily .fl i.on { background: var(--c); border-color: var(--iro-kin-2,#e6c77a); } .hub-daily .fl i.nx { background: var(--c); opacity: .45; border: 1px dashed var(--c); }
  .hub-daily .qd { display: flex; gap: 5px; } .hub-daily .qd i { width: 9px; height: 9px; border-radius: 50%; border: 1px solid var(--iro-kin-2,#e6c77a); } .hub-daily .qd i.done { background: var(--iro-kin-2,#e6c77a); }
  .hub-daily:focus-visible, .hub-daily:hover { border-color: var(--iro-kin-2,#e6c77a); outline: none; }
  .hub-me canvas { position: absolute; left: 0; top: 0; width: 100%; height: calc(100% - var(--stair-h, 92px)); touch-action: pan-y; cursor: grab; }
  .hub-rank { position: absolute; z-index: 1; left: 12px; top: 8px; display: flex; flex-direction: column; pointer-events: none; font: 800 max(18px, calc(28px * var(--text-scale, 1))) var(--display); letter-spacing: .14em; line-height: 1.25; text-shadow: 0 1px 4px #000; }
  .hub-id { position: absolute; z-index: 2; top: 6px; right: 6px; min-height: 44px; padding: 4px 10px; display: flex; flex-direction: column; align-items: flex-end; justify-content: center; background: rgba(var(--iro-sumi-c,20,18,15),.72); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.3); border-radius: 6px; color: var(--iro-washi,#f1e9d8); font: 600 12px var(--ui); cursor: pointer; }
  .hub-id b { font: 800 16px var(--ui); letter-spacing: .12em; color: var(--kin); }
  .hub-id:focus-visible, .hub-id:hover { border-color: var(--iro-kin-2,#e6c77a); outline: none; }
  .hub-rank small { font: 700 max(13px, calc(15px * var(--text-scale, 1))) var(--ui); letter-spacing: .12em; color: var(--kin); }
  .hub-stairs { position: relative; z-index: 1; display: flex; align-items: flex-end; gap: 0; height: var(--stair-h, 92px); padding: 0 6px 4px; pointer-events: none; }
  .hub-stairs i { position: relative; flex: 1; min-width: 0; height: calc(54px + var(--n) * 4px); background: var(--iro-sumi-3,#2b2620); border-top: 2px solid rgba(var(--iro-washi-c,236,228,210),.35); display: flex; justify-content: center; align-items: flex-start; padding-top: 6px; font: 700 max(12px, calc(13px * var(--text-scale, 1))) var(--ui); font-style: normal; color: rgba(var(--iro-washi-c,236,228,210),.62); writing-mode: horizontal-tb; letter-spacing: 0; overflow: hidden; white-space: normal; text-align: center; line-height: 1.15; }   /* K516 英語：段の名（Ashigaru captain など）が一行で切れていた。二行まで折る */
  html[lang=en].engamen .hub .hub-stairs i,
  html[lang=en].k1444en .hub .hub-stairs i { flex: 1 1 auto; min-width: min-content; font-size: 12px; padding-left: 1px; padding-right: 1px; overflow-wrap: normal; word-break: normal; }   /* K1444 英語（?try=1・?k1444en=0 で前）：Samurai commander が語の途中で折れて鍵に重なった */
  html[lang=en].k1444en .hub .hub-stairs i { padding-bottom: 18px; box-sizing: border-box; }
  html[lang=en].k1444en.ui18 #screen .hub-stairs i:not(.past):not(.now) { padding-bottom: 22px; min-height: 62px; }
  html[lang=en].k1444en.ui18 #screen .hub-stairs i:not(.past):not(.now)::after { bottom: 5px; }
  html[lang=en].k1444en .hub-go .hub-merit { left: auto; right: 10px; top: 10px; bottom: auto; }   /* F91 英語（?try=1）：Sortie の字が長く、旗の印が「e」に重なる。英語だけ印を右上へ */   /* F91 英語（?try=1）：段の名が二行になると下の鍵に重なる。英語だけ下を空ける */
  html[lang=en].k1444en .hub-c.art > span:not(.hub-art), html[lang=en].k1444en .hub-col > .hub-c.art .tx { white-space: normal; line-height: 1.1; padding-right: 30px; text-overflow: clip; }   /* F91 英語（?try=1）：Play with friends が … で切れ、Sortie が旗に重なる。英語だけ折り返し・右を空ける */
  /* 12/25 英語の低い横画面（667×375）：段の名が語の途中で折れる・右端の段が押し出される。真ん中の列を段の名の幅（約300px）まで広げる（?engamen=0 で前） */
  @media (max-width: 740px) and (orientation: landscape) { html[lang=en].engamen .hub.k1270 { grid-template-columns: minmax(0, 1fr) 304px minmax(0, 1fr); } }
  .hub-stairs i.past { background: var(--iro-sumi-4,#4a3d26); border-top-color: var(--iro-kin-4,#a8843c); color: var(--iro-washi,#e4dccb); }
  .hub-stairs i.now { background: linear-gradient(180deg, var(--iro-kin-4,#8a6b2c), var(--iro-sumi-4,#4a3d26)); border-top-color: var(--iro-kin-2,#e6c77a); color: var(--iro-washi-0,#fff); overflow: visible; }
  .hub-stairs i.now::before { content: ''; position: absolute; left: 50%; top: -16px; transform: translateX(-50%); border: 7px solid transparent; border-top: 10px solid var(--iro-kin-2,#e6c77a); }
  .hub-merit { position:absolute; z-index:1; right:12px; bottom:10px; color:var(--kin); }
  .hub-merit svg { width:24px; height:24px; }
  .hub-bar { position: absolute; z-index: 1; left: 12px; right: 12px; bottom:calc(var(--stair-h, 92px) + 12px); display: flex; align-items: center; gap: 8px; width: auto; max-width: 260px; font: 700 max(13px, calc(14px * var(--text-scale, 1))) var(--ui); text-shadow: 0 1px 3px #000; }
  .hub-bar i { flex: 1; height: 10px; background: rgba(var(--iro-washi-c,236,228,210),.18); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.35); overflow: hidden; }
  .hub-bar i b { display: block; height: 100%; background: linear-gradient(90deg, var(--iro-kin-4,#a8843c), var(--iro-kin-2,#e6c77a)); }
  .hub-bar svg { width: 18px; height: 18px; color: var(--kin); }
  .hub-growth { position: absolute; z-index: 1; left: 12px; right: 12px; bottom: calc(var(--stair-h, 92px) + 38px); margin: 0; padding: 4px 6px; background: rgba(var(--iro-sumi-c,20,18,15),.9); font: 600 max(12px, calc(13px * var(--text-scale, 1))) var(--ui); line-height: 1.5; pointer-events: none; }
  .hub-growth b { display: block; color: var(--kin); }
  .hub-go { position: relative; display: block; width: 100%; min-height: 110px; padding: 0; border: 2px solid var(--kin); background: #000; cursor: pointer; overflow: hidden; color: var(--iro-washi-0,#fff); }
  .hub-go img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .hub-go::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,.75)); }
  #screen .hub .hub-go:has(.hub-yubi) { animation: k1860go 1.8s ease-in-out infinite; }
  #screen .hub .hub-go .hub-yubi { position: absolute; inset: auto; left: 58%; top: 46%; width: 56px; height: auto; z-index: 2; filter: drop-shadow(0 3px 4px #000); pointer-events: none; animation: k1860yubi 1.8s ease-in-out infinite; }
  @keyframes k1860go { 50% { box-shadow: 0 0 0 3px var(--iro-kin-2,#f3d68a), 0 0 26px rgba(255,215,122,.75); } }
  @keyframes k1860yubi { 50% { transform: translate(-6px,-10px); } }
  @media (prefers-reduced-motion: reduce) { #screen .hub .hub-go:has(.hub-yubi), #screen .hub .hub-go .hub-yubi { animation: none; } }
  .hub-go .nm { position: absolute; z-index: 1; left: 12px; bottom: 10px; display: flex; align-items: center; gap: 8px; font: 800 max(18px, calc(24px * var(--text-scale, 1))) var(--display); letter-spacing: .16em; text-shadow: 0 1px 4px #000; }
  .hub-go .nm::before { content: ''; border: 9px solid transparent; border-left: 14px solid var(--kin); border-right: 0; }
  .hub-go .departure-pin, .pk-c .departure-pin { position: absolute; z-index: 2; top: 8px; left: calc(50% - 18px); width: 36px; height: 46px; pointer-events: none; }
  .hub-c { position: relative; display: flex; flex-direction: row; align-items: center; justify-content: flex-start; gap: 8px; min-height: 48px; padding: 4px 10px; background: rgba(var(--iro-sumi-c,20,18,15),.82); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); color: var(--washi); cursor: pointer; font: 600 max(14px, calc(15px * var(--text-scale, 1))) var(--ui); letter-spacing: .06em; text-align: left; }
  .hub-c svg { flex: none; width: 32px; height: 32px; color: var(--kin); }
  .hub-c.lock { opacity: .45; cursor: default; }
  .hub-c.lock::after { content: ''; position: absolute; right: 8px; top: 8px; width: 16px; height: 16px; background: currentColor; -webkit-mask: var(--lk) center/contain no-repeat; mask: var(--lk) center/contain no-repeat; }
  .hub-set { position: fixed; z-index: 21; top: max(8px, env(safe-area-inset-top, 0px)); right: max(12px, env(safe-area-inset-right, 0px)); width: 44px; height: 44px; padding: 6px; background: rgba(var(--iro-sumi-c,20,18,15),.82); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); color: var(--kin); cursor: pointer; }
  .hub-noads { position: fixed; z-index: 3; right: max(12px, env(safe-area-inset-right, 0px)); bottom: max(8px, env(safe-area-inset-bottom, 0px)); min-height: 44px; padding: 6px 12px; font-size: 14px; background: rgba(var(--iro-sumi-c,20,18,15),.82); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); color: var(--kin); cursor: pointer; }
  .hub-set svg { width: 100%; height: 100%; }
  .hub-c:hover, .hub-c:focus-visible, .hub-go:hover, .hub-go:focus-visible, .hub-set:focus-visible { border-color: var(--iro-kin-2,#e6c77a); outline: none; }
  .pk { margin: 0 calc(-1 * max(12px, env(safe-area-inset-left, 0px))); }
  /* 戦の並び（kaito 11/2 R）：縦に流れる格子。見出し（織田家編・豊臣編・徳川編）の下に並べ、最後に秘密の一枚 */
  .pk-ch { margin-bottom: 10px; }
  .pk-chn { margin: 6px max(14px, env(safe-area-inset-left, 0px)) 4px; font: 800 max(17px, calc(20px * var(--text-scale, 1))) var(--display); color: var(--kin); letter-spacing: .1em; }
  .pk-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; padding: 4px max(14px, env(safe-area-inset-right, 0px)) 10px max(14px, env(safe-area-inset-left, 0px)); }
  .pk-no { position: absolute; left: 8px; top: 6px; z-index: 1; min-width: 22px; padding: 1px 5px; font: 800 max(12px, calc(13px * var(--text-scale, 1))) var(--ui); text-align: center; background: rgba(var(--iro-sumi-c,20,18,15),.82); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.45); }
  .pk-why { position: fixed; z-index: 4; left: 50%; bottom: max(12px, env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); display: flex; align-items: center; gap: 12px; width: min(560px, calc(100vw - 32px)); box-sizing: border-box; padding: 10px 12px; background: rgba(var(--iro-sumi-c,20,18,15),.96); border: 1px solid var(--iro-kin-2,#e6c77a); color: var(--washi); font: 600 max(15px, calc(15px * var(--text-scale, 1))) var(--ui); line-height: 1.5; }
  .pk-why img { flex: none; width: 96px; height: 54px; object-fit: cover; border: 1px solid rgba(var(--iro-washi-c,236,228,210),.4); }
  .pk-why svg { flex: none; width: 22px; height: 22px; fill: var(--iro-kin-2,#e6c77a); }
  .pk-why span { flex: 1; }
  .pk-why button { flex: none; min-height: 44px; }
  .pk-c { position: relative; display: block; width: 100%; aspect-ratio: 16/9; padding: 0; border: 2px solid rgba(var(--iro-washi-c,236,228,210),.22); background: var(--iro-sumi-2,#1d1a16); overflow: hidden; cursor: pointer; color: var(--iro-washi-0,#fff); text-align: left; }
  .pk-c img, .pc-art img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .pk-c::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.35) 0, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 52%, rgba(0,0,0,.78) 100%); pointer-events: none; }
  .pk-c > span, .pk-c > i { z-index: 1; }
  .pk-nm { position: absolute; left: 10px; right: 10px; bottom: 37px; font: 700 max(16px, calc(16px * var(--text-scale, 1))) var(--ui); letter-spacing: .06em; line-height: 1.25; text-shadow: 0 1px 3px #000, 0 0 10px rgba(0,0,0,.9); overflow: hidden; white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
  /* 11/17 クラウド25：長い戦の名（越前・大滝寺の山狩り（伝承）など）が横の携帯の四つ並びで「…」に切れていた。二行まで折り返す */
  /* 伊賀の長い戦名も場所まで省かず、札の中で折り返す。 */
  .pk-nm:has(wbr) { word-break: keep-all; overflow-wrap: anywhere; }   /* K1916：二行になる名は「・」で折る */
  .pk-c.iga .pk-nm { white-space: normal; overflow: visible; overflow-wrap: anywhere; }
  .pk-pl { position: absolute; right: 8px; top: 24px; max-width: 70%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font: 600 max(12px, calc(12px * var(--text-scale, 1))) var(--ui); text-shadow: 0 1px 3px #000, 0 0 6px #000; color: var(--iro-washi,#f3e3b8); }
  .pk-yr { position: absolute; right: 8px; top: 6px; font: 600 max(12px, calc(12px * var(--text-scale, 1))) var(--ui); text-shadow: 0 1px 3px #000; opacity: .95; }
  .pk-st { position: absolute; left: 9px; bottom: 7px; display: flex; gap: 1px; }
  .pk-st svg, .pc-st svg { width: 14px; height: 14px; fill: var(--kin); stroke: rgba(0,0,0,.6); stroke-width: 1; }
  .pk-st svg.off, .pc-st svg.off { fill: rgba(var(--iro-washi-c,236,228,210),.25); }
  .pk-vs { position: absolute; left: 10px; bottom: 6px; display: flex; align-items: center; gap: 6px; height: 28px; color: var(--iro-washi,#f4ecd8); text-shadow: 0 1px 3px #000; }
  .pk-c .pk-vs img, .pc .pk-vs img { position: static; width: 26px; height: 26px; object-fit: contain; filter: drop-shadow(0 1px 2px #000); }
  .pk-vs em { font: 700 max(12px, calc(12px * var(--text-scale, 1))) var(--ui); font-style: normal; }
  .pk-vs b { font: 700 max(12px, calc(13px * var(--text-scale, 1))) var(--ui); padding: 1px 5px; border: 1px solid rgba(var(--iro-washi-c,244,236,216),.7); border-radius: 3px; white-space: nowrap; }
  .pc .pk-vs { position: static; margin: 4px 0; }
  .pk-action { position: absolute; left: 108px; bottom: 6px; font: 700 max(12px, calc(12px * var(--text-scale, 1))) var(--ui); text-shadow: 0 1px 3px #000; }
  .pk-best { position: absolute; right: 8px; bottom: 6px; display: flex; align-items: center; gap: 3px; font: 700 max(12px, calc(14px * var(--text-scale, 1))) var(--ui); text-shadow: 0 1px 3px #000; }
  .pk-best svg { width: 14px; height: 14px; color: var(--kin); }
  .pk-c.recommended { border-color: var(--iro-kin-2,#e6c77a); }
  .pk-pin { position:absolute; top:12px; left:calc(50% - 14px); width:28px; height:36px; color:var(--iro-kin-2,#e6c77a); filter:drop-shadow(0 2px 3px #000); }
  .pk-c.done { border: 3px solid rgba(var(--iro-washi-c,236,228,210),.28); }
  .pk-c.recommended .pk-no { color: var(--iro-sumi,#14120f); background: var(--iro-kin-2,#e6c77a); border-color: var(--iro-kin-2,#e6c77a); }
  .pk-ok { position: absolute; z-index: 1; left: 40px; top: 6px; padding: 2px 7px; border-radius: 3px; background: rgba(var(--iro-shu-4-c,176,38,30),.92); color: var(--iro-washi-0,#fff); font: 800 max(12px, calc(13px * var(--text-scale, 1))) var(--display); letter-spacing: .08em; text-shadow: 0 1px 2px #000; }
  /* 12/20 遊んだ人の声 P32：攻略済みをもっと目立たせる（金の縁・札を大きく。字は今のまま） */
  .pk-c.done { border-color: var(--iro-kin-2,#d9b45a); }
  .pk-c.done .pk-ok { font-size: max(14px, calc(15px * var(--text-scale, 1))); padding: 3px 9px; box-shadow: 0 0 0 2px var(--iro-kin-2,#d9b45a); }
  #screen .pk.k1227ok .pk-c { gap: 3px; }   /* 戦の画面の .next（index.html）のすき間が未攻略の札にだけ効き、攻略済みの名が 3px 上へずれていた。皆同じに */
  #screen .pk.k1227ok .pk-c .pk-ok { position: relative; left: auto; top: auto; grid-column: 1 / -1; grid-row: 1; align-self: end; justify-self: start; margin: 0 0 8px 8px; padding: 3px 12px 5px;
    font: 800 max(19px, calc(25px * var(--text-scale, 1)))/1.25 var(--ds-font-title); letter-spacing: .1em; white-space: nowrap; color: #e6c77a; background: rgba(20,18,15,.88); border: 1px solid #e6c77a; border-radius: var(--ds-radius); box-shadow: 0 2px 8px rgba(0,0,0,.5); text-shadow: none; }
  @media (max-height: 500px) { #screen.has-back .pk.k1227ok .pk-c .pk-ok { font-size: max(19px, calc(19px * var(--text-scale, 1))); margin: 0 0 6px 6px; padding: 2px 9px 3px; } }
  .pk-c:not(.lock):active { transform: scale(.98); }
  .pk-c.lock { cursor: default; }
  /* 錠の戦もサムネは見せる。影は薄く、錠の印は小さく右下の端に（kaito 11/2） */
  .pk-c.lock { border-color: rgba(var(--iro-washi-c,236,228,210),.16); }
  .pk-c.lock img { filter: brightness(.78) saturate(.8); }
  .pk-lk { position: absolute; z-index: 1; right: 6px; bottom: 6px; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: rgba(var(--iro-sumi-c,20,18,15),.78); color: var(--iro-washi,#e4dccb); }
  .pk-lk > svg { width: 14px; height: 14px; fill: currentColor; }
  /* 徳川編の秘密の戦：虹色の縁（kaito 11/1 夜） */
  .pk-c.secret, .pk-c.secret.lock { border: 3px solid transparent; background: linear-gradient(var(--iro-sumi-2,#1d1a16), var(--iro-sumi-2,#1d1a16)) padding-box, linear-gradient(120deg, var(--iro-shu-2,#e0473c), var(--iro-kin,#e8a93a), var(--iro-kin-2,#e6d65a), var(--iro-moegi-2,#5fbf6a), var(--iro-ai,#4a8fd8), var(--iro-ai,#8a5ad0), var(--iro-shu-2,#e0473c)) border-box; }
  .pk-c.flash { border-color: var(--iro-kin-2,#e6c77a); box-shadow: 0 0 0 3px rgba(var(--iro-kin-2-c,230,199,122),.7); }
  .pk-c:focus-visible { outline: 3px solid var(--iro-kin-2,#e6c77a); outline-offset: 2px; }
  .pc { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 18px; max-width: 1200px; margin: 0 auto; align-items: center; }
  .pc-art { position: relative; aspect-ratio: 16/9; border: 1px solid rgba(var(--iro-washi-c,236,228,210),.3); overflow: hidden; background: var(--iro-sumi-2,#1d1a16); }
  .pc h2 { margin: 0 0 4px; font: 800 max(18px, calc(28px * var(--text-scale, 1))) var(--display); letter-spacing: .1em; }
  .pc .yr { font: 500 max(12px, calc(14px * var(--text-scale, 1))) var(--ui); color: var(--washi-dim, var(--iro-washi-2,#c9bfa9)); letter-spacing: .06em; }
  .pc-st { display: flex; gap: 2px; margin: 8px 0; align-items: center; }
  .pc-st .pk-best { position: static; margin-left: 12px; }
  .pc p { margin: 6px 0; font-size: max(15px, calc(16px * var(--text-scale, 1))); line-height: 1.6; }
  .pc-sum { display: block; width: 100%; text-align: left; margin: 6px 0; padding: 8px 10px; min-height: 44px; background: rgba(var(--iro-washi-c,236,228,210),.05); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); border-radius: 4px; color: inherit; font: inherit; cursor: pointer; }
  .pc-sum:hover, .pc-sum:focus-visible { border-color: var(--iro-kin-2,#e6c77a); outline: none; }
  .pc-sum-t { display: block; font-size: max(15px, calc(16px * var(--text-scale, 1))); line-height: 1.6; }
  .pc-sum-go { display: block; margin-top: 4px; color: var(--iro-kin-2,#e6c77a); font: 700 14px var(--ui); letter-spacing: .06em; }
  .pc .go { margin-top: 12px; min-height: 52px; width: 100%; font-size: max(16px, calc(18px * var(--text-scale, 1))); }
  @media (max-height: 500px) {
    #screen.has-back:has(> .pk) { padding-top: calc(52px + env(safe-area-inset-top, 0px)); }
    .pk-row { grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; padding-bottom: 6px; }
    .pk-why img { width: 80px; height: 45px; }
    .hub { gap: 10px; height: calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)); }
    .hub-col { gap: 8px; grid-template-rows: 1.3fr auto minmax(48px, 1fr) repeat(2, minmax(44px, 1fr)); }
    .hub-col > .hub-c.lowrow svg { width: 22px; height: 22px; }
    .hub-col > .hub-c.lowrow { font-size: 13px; }
    .hub-c .tx small { font-size: 12px; }
    .hub-col > .hub-c.on2 { flex-direction: column; justify-content: center; gap: 2px; padding: 4px; }   /* 長 11/21：三つ並び（登用・対戦・軍団）を携帯の横で一行の名に */
    .hub-col > .hub-c.on2 svg { width: 24px; height: 24px; }
    .hub-col > .hub-c.on2 .tx { align-items: center; font-size: 13px; letter-spacing: 0; line-height: 1.15; text-align: center; white-space: normal; }
    .hub-col > .hub-c.on2 .tx small { display: none; }
    .hub-col { min-height: 0; }
    .hub-col > .hub-c { min-height: 0; }
    .hub-col > .hub-c:not(.on2) { overflow: hidden; }   /* 英語の長い字で段が伸びて下の段がはみ出さないように（874×402） */
    .hub-me { min-height: 0; --stair-h: 78px; }
    .hub-stairs i { height: calc(50px + var(--n) * 2.6px); }
    .hub-rank { font-size: 20px; }
    .hub-rank small { font-size: 13px; }
    .hub-go { min-height: 0; }
    .hub-c { min-height: 44px; padding: 2px 8px; gap: 6px; }
    .hub-c svg { width: 26px; height: 26px; }
    .pc { gap: 14px; }
    .pc h2 { font-size: 20px; }
    .pc p { margin: 3px 0; line-height: 1.5; font-size: 15px; }
    .pc .go { margin-top: 8px; min-height: 48px; }
    .pc-sum { margin: 4px 0; padding: 6px 8px; }
    .pc-sum-t { font-size: 14px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .pc-sum-go { margin-top: 2px; font-size: 13px; }
  }
  @media (max-width: 640px) and (orientation: portrait) {
    .hub, .pc { grid-template-columns: 1fr; }
    .hub { height: auto; }
    .hub-me { min-height: 300px; order: -1; }
    .pk-row { grid-template-columns: repeat(2, 1fr); }
  }
  /* 12/20 kaito（ホームの札の写真「おかしいでしょ」）：黒い札の真ん中に小さな線の絵と字だけで、中が空に見えた。札を絵で埋める。
     登用・軍団・友達は武将の肖像、対戦は合戦の絵、問屋はゲームの 3D の具足と槍・鉄砲を撮った絵。名は絵の下に一行 */
  .hub-c.art { overflow: hidden; padding: 0; flex-direction: column; justify-content: flex-end; align-items: stretch; border-color: rgba(var(--iro-kin-2-c,230,199,122),.6); background: var(--iro-sumi,#14120f); }
  .hub-col > .hub-c.art { flex-direction: column; justify-content: flex-end; align-items: stretch; padding: 0; gap: 0; }
  .hub-c.art > svg { display: none; }
  .hub-art { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
  .hub-art img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 22%; display: block; transition: transform .25s; }
  .hub-c.art[data-k="tonya"] .hub-art img { object-position: 50% 45%; }
  .hub-c.art::before { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(180deg, rgba(var(--iro-sumi-0-c,10,8,6),0) 38%, rgba(var(--iro-sumi-0-c,10,8,6),.82)); }
  .hub-c.art > span:not(.hub-art), .hub-col > .hub-c.art .tx { position: relative; z-index: 2; display: block; padding: 0 10px 6px; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 800; letter-spacing: .08em; text-shadow: 0 1px 3px #000, 0 0 8px rgba(0,0,0,.6); }
  .hub-c.art .tx small { display: none; }
  .hub-c.art .hub-free { z-index: 3; top: 4px; right: 4px; }
  .hub-c.art.lock::after { z-index: 3; }
  .hub-c.art:hover .hub-art img, .hub-c.art:focus-visible .hub-art img { transform: scale(1.04); }
  /* 12/20 kaito「武将図鑑消して」「設定は右上に」：下の段（図鑑・設定）を外し、残りの札で詰める。設定は右上の銭・小判の横の歯車（44px） */
  .hub-col { grid-template-rows: 2.2fr auto minmax(60px, 1fr) minmax(52px, .85fr); }
  .hub.first .hub-col { grid-template-rows: 1fr; }
  .hub-gear { display: grid; place-items: center; width: 44px; height: 44px; margin-top: -4px; padding: 0; border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); border-radius: 4px; background: rgba(var(--iro-sumi-c,20,18,15),.82); color: var(--kin); cursor: pointer; }
  .hub-gear svg { width: 26px; height: 26px; }
  .hub-gear:hover, .hub-gear:focus-visible { border-color: var(--iro-kin-2,#e6c77a); outline: none; }
  .hub.k1670 .hub-col > .hub-c.art .tx, .hub.k1670 .hub-col > .hub-c.art > span:not(.hub-art) { font-family: var(--title); font-weight: 800; letter-spacing: .02em; color: var(--iro-washi-0,#fbf6ea); text-shadow: 0 2px 2px #000, 0 0 6px #000c, 0 0 12px #0008; }
  .hub.k1670 .hub-go .nm { font-family: var(--title); font-weight: 800; color: var(--iro-washi-0,#fff); text-shadow: 0 2px 2px #000, 0 0 8px #000c; }
  .hub.k1670 .hub-col > .hub-c.art > span:not(.hub-art), .hub.k1670 .hub-col > .hub-c.art .tx { font-size: max(19px, calc(22px * var(--text-scale, 1))); line-height: 1.2; }
  .hub.k1670 .hub-go .nm { font-size: max(30px, calc(46px * var(--text-scale, 1))); }
  .hub.k1670 .hub-c.art[data-k] .hub-art img { object-position: 50% 50%; }
  .hub.k1670 .hub-c.art[data-k="toyo"] .hub-art img { object-position: 68% 30%; }
  .hub.k1227hm .hub-c.art[data-k="toyo"] .hub-art img { object-position: 50% 0; }
  .hub.k1227hm .hub-c.art[data-k="match"] .hub-art img { object-position: 50% 36%; }
  .hub.k1227hm .hub-c.art[data-k="coop"] .hub-art img, .hub.k1227hm .hub-c.art[data-k="tomo"] .hub-art img { object-position: 50% 34%; }
  .hub.k1227hm .hub-c.art[data-k="tonya"] .hub-art img { object-position: 60% 40%; }
  .hub.k1670 .hub-c.art::before { background: linear-gradient(180deg, rgba(var(--iro-sumi-0-c,10,8,6),0) 45%, rgba(var(--iro-sumi-0-c,10,8,6),.8)); }
  @media (min-height: 501px) {
    .hub.k1670 .hub-col > .hub-c.art > span:not(.hub-art), .hub.k1670 .hub-col > .hub-c.art .tx { font-size: max(24px, calc(34px * var(--text-scale, 1))); padding: 0 16px 8px; }
    .hub.k1670 .hub-go .nm { font-size: 66px; }
  }
  @media (max-height: 500px) {
    .hub.k1670 .hub-col > .hub-c.art > span:not(.hub-art), .hub.k1670 .hub-col > .hub-c.art .tx { font-size: 18px; padding: 0 7px 2px; letter-spacing: 0; }
    .hub.k1670 .hub-go .nm { font-size: 30px; }
  }
  @media (prefers-reduced-motion: reduce) { .hub-art img { transition: none; } }
  @media (max-height: 500px) { .hub-col { grid-template-rows: 1.3fr auto minmax(48px, 1fr) minmax(44px, 1fr); } .hub.first .hub-col { grid-template-rows: 1fr; } .hub-c.art > span:not(.hub-art), .hub-col > .hub-c.art .tx { padding: 0 5px 3px; font-size: 13px; letter-spacing: 0; text-overflow: clip; } }
  /* 12/21 kaito「UIこんな感じにして」（docs/feedback/home_ui_kaito_1221.webp）：三列。左に大きい出陣・問屋・友達、真ん中に位と名前と立ち姿と位の帯、右にオンライン軍団の三枚 */
  .hub { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 1fr); max-width: 1480px; gap: 18px; }
  .hub.first { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); }
  .hub-col, .hub.first .hub-col { display: flex; flex-direction: column; gap: var(--gap); min-height: 0; }
  .hub-col > * { flex: 1 1 0; min-height: 0; }
  .hub-col > .hub-go { flex: 1.75 1 0; min-height: 0; }
  .hub-col > .hub-ol { flex: none; margin: 0; font: 800 max(14px, calc(17px * var(--text-scale, 1))) var(--display); letter-spacing: .2em; }
  .hub-col > .hub-c, .hub-col > .hub-c.on2 { grid-column: auto; }
  .hub-c.art, .hub-go { border-radius: 4px; }
  .hub-col > .hub-c.art > span:not(.hub-art), .hub-col > .hub-c.art .tx { font-size: max(15px, calc(18px * var(--text-scale, 1))); }
  .hub-go .nm { font-size: max(24px, calc(38px * var(--text-scale, 1))); left: 16px; bottom: 12px; }
  .hub-go .departure-pin { top: 14%; width: 44px; height: 56px; left: calc(50% - 22px); }
  .hub.first .hub-r, .hub.first .hub-l > .hub-c { display: none; }
  .hub-me { background: radial-gradient(ellipse at 50% 45%, rgba(var(--iro-washi-c,236,228,210),.08), transparent 65%); border: 0; --stair-h: 76px; }
  .hub-rank { left: 4px; top: 2px; font-size: max(22px, calc(36px * var(--text-scale, 1))); }
  .hub-rank small { font: 800 max(16px, calc(24px * var(--text-scale, 1))) var(--display); }
  .hub-bar { display: none; }
  .hub-growth { left: 0; right: 0; bottom: calc(var(--stair-h) + 4px); background: linear-gradient(90deg, transparent, rgba(var(--iro-sumi-c,20,18,15),.85) 20%, rgba(var(--iro-sumi-c,20,18,15),.85) 80%, transparent); text-align: center; font-size: max(13px, calc(16px * var(--text-scale, 1))); }
  .hub-stairs { padding: 18px 0 0; align-items: stretch; gap: 1px; }
  .hub-stairs i { height: auto; align-items: center; flex-direction: column; justify-content: flex-start; gap: 6px; padding-top: 10px; background: var(--iro-sumi-3,#2b2620); font-size: max(12px, calc(15px * var(--text-scale, 1))); }
  .hub-stairs i.now::before { top: -16px; }
  @media (min-height: 501px) {
    .hub { height: min(860px, calc(100dvh - 96px)); margin-top: 14px; }
    .hub-col > .hub-c.art > span:not(.hub-art), .hub-col > .hub-c.art .tx { font-size: max(18px, calc(24px * var(--text-scale, 1))); padding: 0 14px 10px; }
    .hub-col > .hub-ol { font-size: 20px; }
    .hub-go .nm { font-size: 46px; }
    .hub-me { --stair-h: 96px; }
    .hub-growth { font-size: 19px; }
    .hub-stairs i { font-size: 18px; padding-top: 14px; }
    .hub-c.art .hub-free { font-size: 15px; line-height: 24px; padding: 1px 10px; border-radius: 12px; }
  }
  @media (max-height: 500px) {
    .hub { gap: 10px; }
    .hub-col > .hub-go { flex-grow: 1.5; }
    .hub-col > .hub-ol { font-size: 13px; }
    .hub-go .nm { font-size: 24px; left: 10px; bottom: 6px; }
    .hub-go .departure-pin { width: 30px; height: 38px; left: calc(50% - 15px); top: 8%; }
    .hub-me { --stair-h: 58px; }
    .hub-rank { font-size: 20px; } .hub-rank small { font-size: 15px; }
   
    .hub-growth { font-size: 12px; padding: 2px 4px; }
    .hub-stairs { padding-top: 14px; } .hub-stairs i { padding-top: 5px; gap: 3px; font-size: 12px; letter-spacing: -.04em; }
      .hub-col > .hub-c.art > span:not(.hub-art), .hub-col > .hub-c.art .tx { font-size: 13px; }
  }
</style>`;

// 画面を出る時に、サムネの画像を手放す（記憶を増やさない）
let held = null;
function release(el = held) {
  if (!el) return;
  for (const im of el.querySelectorAll('img')) { im.removeAttribute('srcset'); im.src = ''; }
  if (el === held) held = null;
}
// K627：オンライン対戦・登用などはホームの上に重ねて出す。その間ホームの絵を手放すと［出陣］が壊れた絵の印になる。
// 画面が本当に入れ替わった（ホームが外れた）時だけ手放す
const leave = (f) => () => { const h = held; sfx('ui'); f(); setTimeout(() => { if (h && !h.isConnected) release(h); }, 1500); };

// 12/30 K1860 Y7：初めての人が九つの釦の並ぶホームで次に何を押すか迷った。一度も勝っていない間だけ、手ほどきと同じ指の絵で［出陣］を指し、縁を光らせる（字は足さない）。?k1860=0 で前
const K1860 = !/[?&]k1860=0(&|$)/.test(globalThis.location?.search || '');
// 勝った戦か（保存の値を読むだけ）。戦の記録の won（kiroku.js）を先に、無ければ評定（丙は負け）で見る
export function battleWon(G, j) {
  const h = G?.history?.[j], g = (G?.grades || [])[j];
  return h?.won === true || (h?.won !== false && !!g && g !== '丙');
}
// 本編で次に出陣する戦の番号：前の戦に勝って初めて開く（kaito 11/2 W）。負けても G.battle は先へ進むので、ここで勝っていない一番前の戦へ戻す
// 11/27 K728（iPad の遊び手：稲葉山に勝っても次の戦の表示が墨俣城から変わらない）：一度勝った戦を本編で「もう一度」遊んで負けると、
//   history の won が false に上書きされ、ここだけが墨俣を「まだ勝っていない」と見て、勝った後も墨俣へ戻し続けた。
//   戦の格子（battleRows）と同じく、勝った戦の印（cleared.js）がある戦も済みと数える
export function openIndex(G) {
  const n = G.battle | 0;
  const line = lineOf(G), cl = new Set(clearedIds());
  const ps = new Set(passedIds());   // 12/10 負けても次へ進んだ戦（cleared.js markPassed）
  for (let j = 0; j < n; j++) if (!battleWon(G, j) && !cl.has(line[j]?.id) && !ps.has(line[j]?.id)) return j;
  // 格子から試しで勝った戦（本編の記録に残らない）も越えて、格子のピンの付く戦と同じ所を本編の次にする（試しの輪から本編へ戻れなかった）
  let k = n;
  while (n > 0 && k < line.length - 1 && cl.has(line[k]?.id)) k++;   // 新しい保存（n＝0）は必ず最初の戦から
  return k;
}
// 12/14 kaito「今一つの戦を攻略しないと次へ行けないようになってるけど、それなくそう」：前の戦に勝たなくても、どの戦も選べる（?k1214open=0 で前の解禁）
const OPEN1214 = typeof location === 'undefined' || !/[?&]k1214open=0(&|$)/.test(location.search);
const unlockAll = () => OPEN1214 || (typeof window !== 'undefined' && !!window.__autoplayUnlock);
// 豊臣編の勝ち（試しの出陣で遊ぶので、保存と別の鍵に覚える。徳川編の tokuWon と同じ形）
const TOYO_KEY = 'risshin_toyo_won';
export function toyoWon() {
  try { const a = JSON.parse(localStorage.getItem(TOYO_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
export function markToyoWon(id) {
  if (!id || !TOYOTOMI_LINE.some((b) => b.id === id)) return;
  const a = toyoWon();
  if (a.includes(id)) return;
  a.push(id);
  try { localStorage.setItem(TOYO_KEY, JSON.stringify(a)); } catch (e) { /* 書けなくても遊びは止めない */ }
}

// 戦の並び：ODA_LINE の32戦。保存の並び（lineOf）での番号と、解禁（前の戦に勝って初めて開く。kaito 11/2 W）
// state：done＝攻略済み・next＝開いていてまだ勝っていない・lock＝まだ。won は攻略済みの印
export function battleRows(G) {
  const line = lineOf(G);
  const cl = new Set(clearedIds());   // 本陣の試しで勝った戦も攻略済み・次の解禁に数える
  const ps = new Set(passedIds());   // 12/10 負けても次へ進んだ戦は、次の戦の解禁にだけ数える
  return ODA_LINE.map((b, k) => {
    const j = line.findIndex((x) => x.id === b.id);
    // 前の保存（尾張統一戦が並びに無い）の稲生は、いつも遊べる
    const doneAt = (n) => battleWon(G, n) || cl.has(line[n]?.id);
    const won = j < 0 || doneAt(j);
    const open = j <= 0 || doneAt(j - 1) || ps.has(line[j - 1]?.id) || unlockAll() || isWebOpen() || isFull();   // Web は全部開く（kaito 11/2 Y）。買った人もクリアに縛らず全部選べる（kaito 12/11）
    const state = won ? 'done' : open ? 'next' : 'lock';
    return { b, k, j, state, won: j >= 0 && won, grade: j >= 0 ? (G.grades || [])[j] : null, best: j >= 0 ? (G.best || [])[j] || 0 : 0, pay: isBattleLocked('oda', b.id) };
  });
}
// 豊臣編・徳川編は買えば最初から全部遊べる（順番も織田家編の攻略も縛らない。kaito 11/2 X）。Web は全部無料で開く（Y）。攻略済みの印だけ付ける
const chain = (rows) => { for (const r of rows) { if (r.soon) continue; r.state = r.won ? 'done' : 'next'; } return rows; };
// 第二章「豊臣編」の行（kaito 11/1）：サムネは見せ、アプリで買った人だけ開く（Web は全部開く）。開いた戦は侍大将で出陣と同じ試し
export function toyoRows(from) {
  const won = new Set(toyoWon());
  return chain(TOYOTOMI_LINE.map((b, n) => ({ b, k: from + n, j: -1, state: 'next', won: won.has(b.id), grade: null, best: 0, pay: isBattleLocked('toyotomi', b.id), scn: 'toyotomi' })));
}
// 第三章「徳川編」の行（kaito 11/1）：15戦ぜんぶのサムネを見せる。まだできていない戦は買った後も錠（soon）、できた戦はアプリで買った人だけ開く
// IF の最後の戦は、織田家編・豊臣編・徳川編の戦にすべて勝つと開く（kaito 11/8）。otherLeft は織田・豊臣のまだ勝っていない戦の数
export function tokuRows(from, otherLeft = 0) {
  const won = new Set(tokuWon().map((id) => id.slice(0, 3)));
  return chain(TOKUGAWA_PLAN.map((p, n) => {
    const made = TOKUGAWA_LINE.find((e) => e.id.slice(0, 3) === p.id.slice(0, 3));
    const b = made ? { cap: 240, place: '', ...made } : p;
    return { b, k: from + n, j: -1, state: made ? 'next' : 'lock', soon: !made, won: !!made && won.has(p.id.slice(0, 3)), grade: null, best: 0, pay: made ? isBattleLocked('tokugawa', b.id) : false, scn: 'tokugawa' };
  })).concat(TOKUGAWA_LINE.filter((e) => e.secret).map((e, n) => {
    // 秘密の最後の戦：三つの編の戦すべてに勝つと開く（tokugawa_secret.js。?secret は今までどおり開く）
    const open = secretOpen(otherLeft);
    return { b: { cap: 240, place: '', ...e }, left: otherLeft + secretLeft(), k: from + TOKUGAWA_PLAN.length + n, j: -1, state: open || isWebOpen() || isFull() ? 'next' : 'lock', secret: true, won: tokuWon().includes(e.id), grade: null, best: 0, pay: open || isWebOpen() || isFull() ? isBattleLocked('tokugawa', e.id) : false, scn: 'tokugawa' };
    })).concat(TOKUGAWA_LINE.filter((e) => e.bangai).map((e, n) => ({ b: { cap: 240, place: '', ...e }, k: from + TOKUGAWA_PLAN.length + TOKUGAWA_LINE.filter((x) => x.secret).length + n, j: -1, state: 'next', won: tokuWon().includes(e.id), grade: null, best: 0, pay: false, scn: 'tokugawa' })));   // 番外（K295）：いつでも選べる・並びの一番下
}

// ---------------- ホーム（真ん中に今の自分・周りに入口） ----------------
let pv = null;
const freePv = () => { if (pv) { try { pv.dispose(); } catch (e) { /* 捨てられなくてもよい */ } pv = null; } };
const K76_CSS = `.k76b{position:fixed;z-index:22;top:max(8px,env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));min-height:44px;padding:0 14px 0 10px;display:flex;align-items:center;gap:6px;background:rgba(var(--iro-sumi-c,20,18,15),.86);border:1px solid var(--iro-kin,#c9a95a);border-radius:22px;color:var(--iro-washi,#f4e3b0);font:700 15px var(--iro-ji,) system-ui,sans-serif;cursor:pointer}
.k76b svg{width:22px;height:22px}
body:has(.k76b) .hub-purse{right:calc(max(12px,env(safe-area-inset-right,0px)) + 104px)}
.k76s{position:fixed;inset:0;z-index:9990;display:flex;align-items:center;justify-content:center;background:rgba(var(--iro-sumi-0-c,8,6,4),.9)}
.k76s .bx{width:min(520px,calc(100vw - 24px));max-height:calc(100vh - 20px);overflow:auto;box-sizing:border-box;background:var(--iro-sumi-2,#1b1813);border:1px solid var(--iro-kin,#b8963e);border-radius:12px;padding:18px 22px;color:var(--iro-washi,#f1e9d8);display:flex;flex-direction:column;gap:12px}
.k76s h2{margin:0;font-size:20px;color:var(--iro-kin-2,#e8c77a);letter-spacing:.2em}
.k76s label{font-size:14px;color:var(--iro-washi-2,#cfc4ad)}
.k76s .row{display:flex;gap:10px}
.k76s input{flex:1;min-width:0;min-height:48px;box-sizing:border-box;border-radius:8px;border:1px solid var(--iro-kin-4,#8a7444);background:var(--iro-sumi-0,#0f0d0a);color:var(--iro-washi,#f1e9d8);font:700 20px var(--iro-ji,) system-ui,sans-serif;padding:0 12px}
.k76s button{min-height:48px;border-radius:8px;border:1px solid var(--iro-kin,#b8963e);background:var(--iro-sumi-3,#2a241b);color:var(--iro-washi,#f1e9d8);font:700 16px var(--iro-ji,) system-ui,sans-serif;padding:0 16px;cursor:pointer}
.k76s button.go{background:var(--iro-shu-4,#8a1f17);border-color:var(--iro-kin-2,#e8c77a);color:var(--iro-washi-0,#fff)}
.k76s .id{font-size:13px;color:var(--iro-washi-4,#a89c84)}
.k76s .ok{font-size:14px;color:var(--iro-moegi-2,#9fd08a);min-height:18px}`;
const K76_GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="var(--iro-kin-2,#e8c77a)" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>';
// K1457（12/25 テスターC 9）：低い画面（844×390）で「負け」の行が「戦いを始める」の下に隠れた。札の題・家紋・年を一段に寄せ、あらましを二行にして、勝ち負けの二行まで見せる（全文は［両軍と布陣を見る］）
const PC1457 = `<style>@media (max-height: 430px) and (orientation: landscape) {
  .pc > div:last-child > h2 { display: inline-block; margin: 0 10px 0 0; vertical-align: middle; }
  .pc > div:last-child > .pk-vs { display: inline-flex; vertical-align: middle; margin: 0; }
  .pc > div:last-child > .yr { margin-top: 0; }
  .pc-sum-t { -webkit-line-clamp: 2; }
  .pc-sum { padding: 4px 8px; }
}</style>`;
// K1811（あいみ 12/29「画面をもっと余白なく目一杯使って欲しい」）：出陣の前の一枚は、幅 1200px までの二つ並びで、1600×900 では画面の三割しか絵に使っていなかった。
//   絵（動画）を画面いっぱいに敷き、右の端に札を上から下まで通す。［戦いを始める］は札の一番下に留める。縦長の画面は上に絵・下に札。?k1229pre=0 で前
const PRE1229 = typeof location === 'undefined' || !/[?&]k1229pre=0(&|$)/.test(location.search);
const PC1229 = `<style>
#screen:has(> .pc.k18p){padding:0!important;overflow:hidden}#screen:has(> .pc.k18p)::before{content:none!important}
.pc.k18p{--fw:clamp(345px,38vw,720px);display:block;position:absolute;inset:0;max-width:none;margin:0}
.pc.k18p .pc-art.pc-art{position:absolute;inset:0;width:auto;height:auto;max-width:none;max-height:none;aspect-ratio:auto;border:0;border-radius:0;margin:0}
.pc.k18p .pc-art::after{content:'';position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(270deg,#0009 0,#0006 var(--fw),transparent calc(var(--fw) + 90px)),linear-gradient(#0007,transparent 90px)}
.pc.k18p > div:last-child{position:absolute;z-index:4;top:0;right:0;bottom:0;width:var(--fw);height:auto;max-height:none;margin:0;box-sizing:border-box;display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;
  padding:clamp(12px,3vh,34px) calc(clamp(14px,1.8vw,34px) + env(safe-area-inset-right,0px)) 0 clamp(14px,1.8vw,34px);border:0;border-left:1px solid #c9ad6b88;border-radius:0;background:linear-gradient(90deg,#17130eeb,#17130ef5)}
.pc.k18p > div:last-child > *{flex:none}
.pc.k18p > div:last-child > div:last-child{position:sticky;bottom:0;z-index:2;margin:auto calc(-1*clamp(14px,1.8vw,34px)) 0!important;padding:10px clamp(14px,1.8vw,34px) calc(clamp(10px,2vh,22px) + env(safe-area-inset-bottom,0px))!important;background:#17130e;border-top:1px solid #c9ad6b66}
.pc.k18p .go{margin-top:0}
/* 任務の丸は一行に収める・下の釦の段は札の下の縁まで塗る（字がのぞかない） */
#screen .pc.k18p .pi .pi-winrow .mi-row{flex-wrap:nowrap;gap:1px}
.pc.k18p > div:last-child > div:last-child::after{content:'';position:absolute;left:0;right:0;top:100%;height:60px;background:#17130e}
@media (min-height:700px){.pc.k18p h2{font-size:max(28px,calc(clamp(28px,4.6vh,48px) * var(--text-scale,1)))}.pc.k18p > div:last-child{gap:clamp(4px,1vh,12px)}.pc.k18p .go{min-height:clamp(56px,8vh,84px);font-size:max(20px,calc(clamp(20px,2.6vh,28px) * var(--text-scale,1)))}
  .pc.k18p :is(.pc-sum-t,.pc p,.pi){font-size:max(16px,calc(clamp(16px,2vh,21px) * var(--text-scale,1)))}}
@media (orientation:portrait){.pc.k18p .pc-art.pc-art{bottom:auto;height:42vh}.pc.k18p .pc-art::after{background:linear-gradient(#0007,transparent 90px)}.pc.k18p > div:last-child{top:42vh;left:0;width:auto;border-left:0;border-top:1px solid #c9ad6b88}}
</style>`;
// K1859（あいみ 12/30「スクロールせずに書かれているとこ全部見れるようにして、戦いの名前は動画の上に大きく。動画はもっと大きく、全部の戦いにも」）：
//   左＝戦の名（大きく）→ 動画（空いた所いっぱい・16:9 を切らない）→ あらまし・支度、右＝勝ち負け・任務の全部・［戦いを始める］。
//   字の大きさと右の幅は、書いてある事が全部入る一番大きい組を fit59 が選ぶ（どの戦もこの一枚を通る）。?k1859=0 で前
const K1859 = typeof location === 'undefined' || !/[?&]k1859=0(&|$)/.test(location.search);
const PC1859 = `<style>
#screen:has(> .pc.k59){padding:0!important;overflow:hidden}#screen:has(> .pc.k59)::before{content:none!important}
.pc.k59{--fw:36%;--f:16px;--g:clamp(8px,1.4vw,24px);position:absolute;inset:0;width:100%;height:100%;align-self:stretch;justify-self:stretch;max-width:none;margin:0;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,var(--fw));grid-template-rows:minmax(0,1fr);gap:var(--g);align-items:stretch;align-content:stretch;
  padding:max(8px,env(safe-area-inset-top,0px)) max(var(--g),env(safe-area-inset-right,0px)) max(8px,env(safe-area-inset-bottom,0px)) max(var(--g),env(safe-area-inset-left,0px))}
#screen .pc.k59{align-items:stretch}#screen .pc.k59>.k59r.k59r{border:0;border-left:1px solid #c9ad6b66;border-radius:0;background:none;padding:0 0 0 var(--g)}
.k59 .k59l,.k59 .k59r{display:flex;flex-direction:column;min-width:0;min-height:0}
.k59 .k59t{flex:none;display:flex;align-items:center;gap:2px 16px;white-space:nowrap;overflow:hidden;min-height:clamp(46px,9.4vh,84px);padding-left:var(--bk,130px)}
#screen .pc.k59 h2.k59h{margin:0;line-height:1.1;font-size:var(--h,clamp(28px,8.6vh,76px));letter-spacing:.08em;color:var(--iro-washi-0,#fff6e0);text-shadow:0 2px 10px #000}
.k59.k59n .k59t{flex-wrap:nowrap}#screen .pc.k59.k59n h2.k59h{white-space:normal;line-height:1.08;min-width:0}.k59 .k59s{display:flex;align-items:center;gap:2px 16px}.k59 .k59t .yr{margin:0}#screen .pc.k59 .k59go{margin:0;border:0;background:none;box-shadow:none;position:static}#screen .pc.k59 .k59go::before,#screen .pc.k59 .k59go::after{content:none}.k59 .k59t .pk-vs{margin:0}
.k59 .k59a{flex:1 1 0;min-height:0;container-type:size;display:flex;align-items:center;justify-content:center;margin:4px 0}
.k59 .pc-art.pc-art{flex:none;width:min(100cqw,177.78cqh);height:auto;aspect-ratio:16/9;max-width:none;max-height:none;margin:0;border:1px solid #c9ad6b88}
.k59 #pc-sum{flex:none}.k59 #pc-sum p{margin:2px 0;font-size:var(--f);line-height:1.45}
.k59 .pc-sum{margin:2px 0;padding:4px 10px}.k59 .pc-sum-t{display:block;-webkit-line-clamp:none;overflow:visible;font-size:var(--f);line-height:1.45}.k59 .pc-sum-go{margin-top:0;font-size:max(12px,calc(var(--f) - 2px))}
.k59 .pc-kit{flex:none;margin:4px 0 0!important}
.k59 .k59i{flex:1 1 0;min-height:0;overflow-y:auto;display:flex;flex-direction:column}
.k59 .k59i::before,.k59 .k59i::after{content:'';flex:1 1 0}
.k59 .pc-st{margin:0 0 4px}
#screen .pc.k59 .pi{flex:none;margin:0;padding:0;border:0;font-size:var(--f);line-height:1.35}
#screen .pc.k59 .pi .pi-row{margin:0 0 var(--rg,6px)}#screen .pc.k59 .pi .pi-row:last-child{margin-bottom:0}
#screen .pc.k59 .pi .pi-winrow .mi-row{flex-wrap:nowrap;gap:1px}
#screen .pc.k59 .pi .pi-steps.k1348{margin:0}#screen .pc.k59 .pi .pi-steps.k1348 li{margin:0 0 var(--lg,5px);font-size:var(--f);line-height:var(--lh,1.3)}
#screen .pc.k59 .pi .pi-steps.k1348 li>i{width:calc(var(--f) * 1.25);height:calc(var(--f) * 1.25)}
.k59 #pc-play{flex:none;margin:6px 0 0!important}
.k59 .k59go{flex:none;display:flex;gap:8px;align-items:flex-end;padding-top:8px}.k59 .go{margin-top:0;min-height:clamp(48px,9vh,84px);font-size:clamp(18px,3vh,28px)}
@media (max-height:500px){.k59 .yr{font-size:12px}.k59 .k59t{gap:0 10px}.k59 .k59t .pk-vs img{width:20px;height:20px}.k59 #pc-play{display:none!important}.k59 .pc-kit{font-size:13px!important;gap:2px 8px!important;margin:2px 0 0!important}.k59 .k59go{padding-top:2px!important}.k59 .go{min-height:46px}
  .k59 .k59t{min-height:46px}
  /* 家紋・年・所は動画の右上に重ね、戦の名に一行を丸ごと使う */
  .k59 .k59l{position:relative}.k59 .k59s{position:absolute;top:54px;right:8px;z-index:4;gap:8px;padding:2px 8px;border-radius:4px;background:rgba(12,10,7,.72)}}
/* 低い画面（携帯の横）：あらましは動画の下の縁に重ね、動画を左の列いっぱいに */
@media (max-height:500px) and (orientation:landscape){.k59 .k59l{display:grid;grid-template-rows:auto minmax(0,1fr) auto}.k59 .k59a{grid-row:2;grid-column:1;margin:2px 0}.k59 #pc-sum{grid-row:2;grid-column:1;align-self:end;z-index:4;margin:0 0 2px}.k59 .pc-sum{margin:0;background:rgba(12,10,7,.8);border-color:#c9ad6b66}.k59 .pc-sum :is(.pc-sum-t,.pc-sum-go){display:inline;font-size:min(var(--f),14px)}.k59 .pc-kit{grid-row:3}}
@media (orientation:portrait){.pc.k59{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}.k59 .k59a{flex:none;aspect-ratio:16/9;container-type:inline-size}.k59 .pc-art.pc-art{width:100%}#screen .pc.k59>.k59r.k59r{border-left:0;padding-left:0}.k59 .k59t{padding-left:0;padding-top:52px}}
</style>`;
// K1860 Y17：字の下限は 1100px 以上で 18、800px 以上で 14、それより狭いと 13（--m）。任務は初めの一つを大きく、残りは二列。?y17=0 で前
const Y17CSS = `<style>
#screen .pc.k59.y17 :is(.yr,.pc-sum-t,.pc-sum-go,.pc-kit,.pc-kit *,.pk-vs *,#pc-play *,.k59go .btn:not(.go)){font-size:var(--m)!important}
#screen .pc.k59.y17 .pi{display:flex;flex-wrap:wrap;column-gap:14px;align-items:center;width:100%;min-width:0}
#screen .pc.k59.y17 .pi .pi-row.pi-top,.k59.y17 .y17-sides{flex:1 0 100%}
#screen .pc.k59.y17 .pi .pi-row{display:flex;gap:8px;align-items:center;min-width:0}
#screen .pc.k59.y17 .pi .pi-steps.k1348 li{min-width:0;gap:6px}#screen .pc.k59.y17 .pi .pi-steps.k1348 li>span{min-width:0}
#screen .pc.k59.y17 .pi .pi-row :is(.pi-k,.pi-k *){font-size:var(--m)}
#screen .pc.k59.y17 .pi .pi-steps.k1348 li.y17-1{font-size:calc(var(--f) + 4px);font-weight:900;color:var(--iro-washi-0,#fff6e0)}
#screen .pc.k59.y17 .pi .pi-steps.k1348 li>b{font-size:var(--m)}
#screen .pc.k59.y17 .pi .pi-row.pi-top{display:block}
#screen .pc.k59.y17 .pi .pi-row.pi-winrow{display:none}
#screen .pc.k59.y17 .pi .pi-row{margin:0 0 3px}
.k59.y17 .y17-sides{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px;grid-column:1/-1}
.k59.y17 .y17-h{display:flex;align-items:center;gap:6px;border-top:3px solid var(--iro-shu,#d8392b);padding-top:4px}.k59.y17 .y17-s1 .y17-h{border-color:#45b4c8}
.k59.y17 .y17-h img{width:calc(var(--f) * 2.4);height:calc(var(--f) * 2.4);object-fit:contain;flex:none}
.k59.y17 .y17-h span{display:flex;flex-direction:column;min-width:0;line-height:1.15}.k59.y17 .y17-h small{font-size:var(--m)}
.k59.y17 .y17-h b{font-size:calc(var(--f) + 5px);line-height:1.2}
.k59.y17 .y17-s{min-width:0}#screen .pc.k59.y17 small,#screen .pc.k59.y17 em{font-size:var(--m)!important}
.k59.y17 .y17-s p{margin:2px 0 0;font-size:var(--m);line-height:1.25;opacity:.85}
#screen .pc.k59.y17 .pi{position:relative}#screen .pc.k59.y17 .pi .pi-row.pi-top>.pi-k{position:absolute;right:0;top:0}
/* 携帯の横：武将の名は［両軍と布陣を見る］で見られるので行を消し、家紋・家・兵の数を一段に */
@media (max-height:500px) and (orientation:landscape){.k59.y17 .y17-s p{display:none}.k59.y17 .y17-h{gap:4px;padding-top:2px}.k59.y17 .y17-h span{flex-direction:row;flex-wrap:wrap;align-items:baseline;column-gap:6px}.k59.y17 .y17-h img{width:calc(var(--f) * 2);height:calc(var(--f) * 2)}.k59.y17 .y17-sides{margin-top:0;gap:6px}.k59.y17 .y17-h b{line-height:1.1}
  #screen .pc.k59.y17 .pi .pi-steps.k1348 li{margin-bottom:0;line-height:1.16;letter-spacing:0;gap:4px}#screen .pc.k59.y17 .pi .pi-steps.k1348 li>i{width:var(--f);height:var(--f)}#screen .pc.k59.y17 .pi .pi-row{margin-bottom:0}#screen .pc.k59.y17 .go{min-height:46px!important}#screen .pc.k59.y17 .k59r .pc-st{display:none}
  #screen .pc.k59.y17 .pi .pi-life{width:40px;margin-right:4px}.k59.y17 .y17-h b{overflow-wrap:normal;min-width:0}
  #screen .pc.k59.y17.many .pi .pi-steps.k1348 li{line-height:1.08}#screen .pc.k59.y17.many .y17-sides{margin-top:0}#screen .pc.k59.y17.many .y17-h{padding-top:0}#screen .pc.k59.y17.many .y17-h b{font-size:calc(var(--f) + 1px);line-height:1.1}#screen .pc.k59.y17.many .y17-h small{display:none}#screen .pc.k59.y17.many .y17-h img{width:var(--f);height:var(--f)}#screen .pc.k59.y17 .k59go{padding-top:4px}}
/* 広い画面：動画の下の字を 18px にした分、行の間と余白を詰めて動画を小さくしない */
@media (min-width:1100px){.k59.y17 .pc-sum{padding:0 10px;margin:0}.k59.y17 .pc-sum-t,.k59.y17 #pc-sum p{line-height:1.3}.k59.y17 .pc-sum-go{line-height:1.15}.k59.y17 .k59a{margin:2px 0}.k59.y17 .pc-kit{margin-top:0!important}.k59.y17 .k59go{padding-top:2px}}
/* 667 幅：家紋を小さくして兵の数を一行に */
@media (max-width:760px){.k59.y17 .y17-h{gap:3px}.k59.y17 .y17-h img{width:calc(var(--f) * 1.3);height:calc(var(--f) * 1.3)}.k59.y17 .y17-h b{font-size:calc(var(--f) + 2px)}}
#screen .pc.k59.y17 .go{font-size:clamp(20px,4.2vh,34px)!important;min-height:clamp(52px,10vh,92px)}
</style>`;
// K1862：いつも見える物だけの形（.k62）。［くわしく］で .k62 を外すと今の札がそのまま出る（動画は同じ物）
const K1862 = typeof location === 'undefined' || !/[?&]k1862=0(&|$)/.test(location.search);
const K62CSS = `<style>
.k62x,.k59 #pc-more62,.k59 #pc-close62{display:none}
#screen .pc.k59.y17.k62 .k59go #pc-more62,#screen .pc.k59.y17.k62 .k62v em{font-size:18px!important}
#screen:has(> .pc.k59.k62)>.topback,#screen:has(> .pc.k59.k62)>.topback *{font-size:18px!important}
#screen .pc.k59.k62{grid-template-columns:minmax(0,1fr) clamp(214px,29vw,440px)}
.pc.k59.k62 :is(.k59s,#pc-sum,.pc-kit,.k59i,#pc-play,#pc-tomo){display:none!important}
.pc.k59.k62 .k62x{display:flex;flex:1 1 0;min-height:0;flex-direction:column;justify-content:center;gap:clamp(12px,5vh,44px);text-align:center}
#screen .pc.k59.k62 p.k62g{margin:0;font-size:clamp(22px,7vh,44px);line-height:1.35;font-weight:900;color:var(--iro-washi-0,#fff6e0);word-break:auto-phrase;text-wrap:balance}
.k62v{display:flex;align-items:center;justify-content:center;gap:clamp(6px,1.4vw,18px)}
.k62v em{font-style:normal;font-size:max(18px,2.6vh)}
.k62s{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.k62s i{font-style:normal;font-size:18px;border:1px solid rgba(var(--iro-washi-c,236,228,210),.5);padding:4px 8px}
.k62s img{width:clamp(44px,13vh,96px);height:clamp(44px,13vh,96px);object-fit:contain}
.k62s b{font-size:clamp(20px,6vh,40px);line-height:1.1;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.pc.k59.k62 .k59go{flex-direction:column;align-items:stretch}
.pc.k59.k62 .k59go #pc-go{flex:none!important}
#screen .pc.k59.k62 #pc-more62{display:block;min-height:46px;font-size:max(18px,2.6vh)}
#screen .pc.k59.y17:not(.k62) #pc-close62{display:block;flex:none;min-height:46px;font-size:var(--m)}
</style>`;
// 全部入る一番大きい組を選ぶ：字は 20px から 12px まで、入らない時だけ右の幅を広げる（広げるほど動画が小さくなるので、幅は最後）
export function fit59(el) {
  const info = el?.querySelector('.k59i'); if (!info || !el.isConnected) return;
  const bk = document.querySelector('#screen > .topback'); if (bk) el.style.setProperty('--bk', `${Math.round(bk.getBoundingClientRect().right - el.getBoundingClientRect().left + 14 - parseFloat(getComputedStyle(el).paddingLeft))}px`);
  const row = info.querySelector('.mi-row'), n = row ? row.querySelectorAll('.mi').length : 0, low = innerHeight < 500, port = innerHeight > innerWidth;
  const put = (fw, f) => { const st = el.style; st.setProperty('--fw', fw + '%'); st.setProperty('--f', f + 'px'); st.setProperty('--lh', f < 13 ? 1.16 : 1.3); st.setProperty('--lg', `${Math.max(0, Math.round((f - 12) * 0.9))}px`); st.setProperty('--rg', `${Math.max(2, Math.round((f - 10) * 0.9))}px`);
    if (n) row.style.setProperty('--mi', `${Math.max(12, Math.min(30, Math.floor((info.clientWidth - f * 3 - 46 - n) / (n + 0.6))))}px`);
    // Y17：初めの任務が三行に折れる時は、その一つだけ字を少し戻す
    const one = big && info.querySelector('.y17-1');
    if (one) { const t = one.querySelector('span'); for (let z = f + 4; z >= f; z--) { one.style.setProperty('font-size', `${z}px`, 'important'); if (t.getBoundingClientRect().height <= parseFloat(getComputedStyle(t).lineHeight) * 2.5) break; } }
    return info.scrollHeight <= info.clientHeight + 1 && info.scrollWidth <= info.clientWidth + 1
      && !(big && [...info.querySelectorAll('.pi-steps li>span')].some((x) => x.getBoundingClientRect().height > parseFloat(getComputedStyle(x).lineHeight) * 2.5)); };
  const m = innerWidth >= 1100 ? 18 : innerWidth >= 800 ? 14 : 13;
  const big = Y17 && el.classList.contains('y17'); if (big) el.style.setProperty('--m', `${m}px`);
  const short62 = el.classList.contains('k62');   // K1862：いつも見える形は戦の名の位置と大きさだけ決める
  if (big) el.classList.toggle('many', info.querySelectorAll('.pi-steps li').length >= 12);   // 任務が 12 以上の戦は行を詰める
  const good = big ? m : low ? 13 : 16, top = big ? m + 4 : low ? 16 : 21, W = port ? [100] : low ? [36, 40, 44, 48, 52, 56, 60, 64] : [34, 37, 40, 43, 46, 50];
  // 戦の名は、家紋・年・所と一行に並ぶ一番大きい字
  const T = el.querySelector('.k59t'), N = T.firstElementChild, name = () => { el.style.removeProperty('--h'); el.classList.remove('k59n'); N.style.letterSpacing = ''; let z = parseFloat(getComputedStyle(N).fontSize);
    while (z > 19 && T.scrollWidth > T.clientWidth + 1) { el.style.setProperty('--h', `${--z}px`); if (z < 26) N.style.setProperty('letter-spacing', '0', 'important'); }
    if (T.scrollWidth > T.clientWidth + 1) el.classList.add('k59n'); };   // それでも長い名は二行に
  if (short62) { name(); return; }
  for (const min of big ? [good] : [good, 12]) for (const fw of W) for (let f = top; f >= min; f--) if (put(fw, f)) { name(); return; }
  if (big) put(W[0], good);   // それでも入らない時は、動画を縮めず右の欄を巻く
  name();
}
const K1457 = !(globalThis.__k71off ? globalThis.__k71off('k1457') : true);
function k1376(s, game, out) {
  if (!document.getElementById('k76-css')) { const st = document.createElement('style'); st.id = 'k76-css'; st.textContent = K76_CSS; document.head.appendChild(st); }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'k76b'; b.innerHTML = `${K76_GEAR}<span>${isEn() ? 'Settings' : '設定'}</span>`;
  s.appendChild(b);
  const purse = s.querySelector('.hub-purse'); if (document.documentElement.classList.contains('k1444en') && purse && b.offsetWidth) purse.style.right = `calc(${b.offsetWidth + 8}px + max(12px, env(safe-area-inset-right, 0px)))`;   // K1444：右上の［設定］が小判の数を隠していた
  b.onclick = () => {
    sfx('ui');
    const el = document.createElement('div'); el.className = 'k76s'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'k76h');
    const cur = dispName();
    el.innerHTML = `<div class="bx"><h2 id="k76h">${isEn() ? 'Settings' : '設定'}</h2>
      <label for="k76n">${isEn() ? 'Your name (shown to friends and in rooms)' : '自分の名前（友の部屋や戦で出る名）'}</label>
      <div class="row"><input id="k76n" maxlength="8" value="${esc(cur)}" placeholder="${esc(myId())}" autocomplete="off" spellcheck="false" enterkeyhint="done"><button type="button" class="go" data-k="save">${isEn() ? 'Save' : '決める'}</button></div>
      <div class="ok" aria-live="polite"></div>
      <div class="id">${isEn() ? 'Friend ID (does not change)' : '友を探す ID（変わりません）'}：${esc(myId())}</div>
      ${game.k1336?.() ? `<button type="button" data-k="snd" aria-pressed="${game.soundOn() ? 'true' : 'false'}"></button>` : `<button type="button" data-k="more">${isEn() ? 'Sound, graphics and other settings' : '音・画質などの設定'}</button>`}
      <button type="button" data-k="x">${isEn() ? 'Close' : '閉じる'}</button></div>`;
    document.body.appendChild(el);
    const inp = el.querySelector('#k76n'), msg = el.querySelector('.ok');
    const save = () => { const v = setDispName(inp.value); inp.value = v; msg.textContent = v ? (isEn() ? `Saved: ${v}` : `「${v}」に決めました`) : (isEn() ? 'Using your ID as your name' : '名前を空にしました（ID を名前に使います）'); sfx('ui'); };
    el.querySelector('[data-k=save]').onclick = save;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); inp.blur(); } });
    el.querySelector('[data-k=x]').onclick = () => el.remove();
    el.addEventListener('click', (e) => { if (e.target === el) el.remove(); });
    const snd = el.querySelector('[data-k=snd]');
    if (snd) {
      const lab = () => { const on = game.soundOn(); snd.textContent = isEn() ? (on ? 'Sound: On (tap to mute)' : 'Sound: Off (tap to turn on)') : (on ? '音：入（押すと消す）' : '音：切（押すと鳴らす）'); snd.setAttribute('aria-pressed', on ? 'true' : 'false'); };
      lab(); snd.onclick = () => { game.toggleSound(); lab(); if (game.soundOn()) sfx('ui'); };
    }
    const more = el.querySelector('[data-k=more]');
    if (more) more.onclick = () => { el.remove(); out(() => game.openSettings?.(() => game.hub?.()))(); };
  };
}

export function hubScreen(G, game, o) {
  release(); freePv();
  const rows = battleRows(G);
  // 12/04 クラウドせ（renraku 6587 iPad の遊び手「豊臣編に入ってから次の戦の表示がなくなった」）：織田家編を全部勝つと、ここは織田の行しか見ず
  //   出陣の絵が本能寺（済み）のまま止まった。織田に次が無い時は、戦の格子のピンと同じ豊臣編・徳川編の次の戦を出陣の絵にする
  const later = () => { const p = pickRows(G).rows.slice(rows.length).filter((r) => r.state === 'next' && !r.soon && !r.b.bangai && !r.secret); return p.find((r) => !r.pay) || p[0]; };
  const nx = rows.find((r) => r.state === 'next' && !r.b.bangai) || later() || rows.filter((r) => !r.b.bangai).pop() || rows[rows.length - 1];
  // 稲生そのものが操作を覚える初陣。先に訓練所へ寄る二択を作らない。
  const first = rows[0]?.b.id === 'inou' && !rows[0].won && !G.practice && !G.lord;
  const R = o.ranks, cur = R[G.rank] || R[0];
  const card = (k, icon, label, open = true) => `<button type="button" class="hub-c${open ? '' : ' lock'}" data-k="${k}" ${open ? '' : 'aria-disabled="true"'}>${ICON[icon]}<span>${label}</span></button>`;
  // 出世の階段：段の名を下から上へ（今の段に金の印）
  const st = ladderStep(G);
  const points = tegaraSeed(G), pointStep = miseruStep(G, ladderStep(G)), { now: pointNow, nx: pointNext, need: pointNeed, enough: pointOk } = tsugi(pointStep, points);
  const fill = pointNext ? Math.max(0, Math.min(1, (points - pointNow.pt) / (pointNext.pt - pointNow.pt))) : 1;
  const K1670 = !(globalThis.__k71off ? globalThis.__k71off('k1670') : /[?&]k1670=0/.test(location.search));
  const t8 = K1480 || K1670 ? { step: st, ceil: RANK_CEIL, at: openIndex(G) } : null;
  const stairs = LADDER.map((L, i) => `<i class="${i < st ? 'past' : i === st ? 'now' : 'fut'}" style="--n:${i}">${esc(L.name)}</i>`).join('');
  const s = showScreen(`${CSS}${K1270 ? K1270CSS : ''}<div class="hub${first && !isWebOpen() ? ' first' : ''}" style="--lk:url('data:image/svg+xml;utf8,${encodeURIComponent(LOCK.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}')">
    <h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">ホーム</h1>
    <div class="hub-col hub-l">
      <button type="button" class="hub-go${o.lobby ? ' tw' : ''}" id="hub-go" aria-label="出陣"><img src="${thumbURL(nx.b.id)}" alt="" decoding="async">${NEXT_PIN}<span class="nm">出陣</span>${first && K1860 ? `<img class="hub-yubi" src="${HAND}" alt="" aria-hidden="true">` : ''}<span class="hub-merit" aria-hidden="true">${ICON.merit}</span></button>
      ${card('tonya', 'toiya', '問屋')}
      ${K1411 && !K1422 ? card('tenka', 'realm', '天下の地図') : ''}
      ${K1220UI ? '' : (o.lobby ? `<button type="button" class="hub-c hub-tomo" data-k="tomo" aria-label="友達と出陣・部屋を作って招く">${ICON.tomo}<span class="tx">友達と出陣</span></button>` : `<button type="button" class="hub-c" data-k="tomo" aria-label="友達・足して一緒に出陣">${ICON.tomo}<span class="tx">友達<small>足して一緒に出陣</small></span></button>`)}
    </div>
    <div class="hub-me"><canvas id="hub-pv" aria-hidden="true"></canvas>${K1220UI ? '' : `<button type="button" class="hub-id" id="hub-id" aria-label="自分の ID・押すと写す">ID（押すと写す）<b>${esc(myId())}</b></button>`}<div class="hub-rank"><small>${esc(rankDisp(rankLabel(G) || cur.name, G.rank))}</small>${esc(G.name || '')}</div>
      ${t8 ? growthHtml(G, t8) : `<p class="hub-growth">${pointNext ? `<b>次の位「${esc(pointNext.name)}」まで ${pointOk ? '戦功は足りた' : `あと${pointNeed}点`}</b>` : '<b>手柄の位は最高に到達</b>'}</p>`}
      <div class="hub-bar" aria-hidden="true">${ICON.merit}<i><b style="width:${fill * 100}%"></b></i></div>
      <div class="hub-stairs" role="img" aria-label="出世の階段。今は${esc(LADDER[st]?.name || '')}">${stairs}</div></div>
    <div class="hub-col hub-r">
      <div class="hub-ol" aria-hidden="true">オンライン軍団</div>
      <button type="button" class="hub-c on2" data-k="toyo" aria-label="武将登用・オンライン軍団の武将を登用">${ICON.toyo}<span class="tx">武将登用ガチャ<small>オンライン軍団の武将を登用</small></span><b class="hub-free" id="hub-free">無料×${FREE_SHOW}</b></button>
      <button type="button" class="hub-c on2" data-k="match" aria-label="オンライン対戦・ほかの人と戦う">${ICON.match}<span class="tx">オンライン対戦<small>ほかの人と戦う</small></span></button>
      ${K1526 && K1220UI && o.on.coop ? `<button type="button" class="hub-c on2" data-k="coop" aria-label="友達とプレイ・部屋を作って招く">${ICON.tomo}<span class="tx">友達とプレイ<small>部屋を作って招く</small></span></button>` : ''}
      <button type="button" class="hub-c on2" data-k="gundan" aria-label="軍団・登用した武将を組み替えて布陣">${ICON.gundan}<span class="tx">軍団<small>組み替え・布陣</small></span></button>
    </div>
    </div>
    <div class="hub-purse"><span class="zeni" aria-label="銭"><i aria-hidden="true"></i>銭 <b id="hub-zeni">${esc(zeniText(G))}</b></span>${ZENI1 || zeniOnly() ? '' : '<span class="koban" aria-label="小判"><i aria-hidden="true"></i>小判 <b id="hub-koban">0</b></span>'}${/* 12/21 kaito「武将図鑑と設定いい加減に変えてくれる」（K1270）：見本どおりホームに設定の入口を置かない（設定は戦の中の歯車と止めた時の札） */ ''}</div>
    ${offerNoAds() ? `<button type="button" class="hub-noads" id="hub-noads">広告を消す（${NOADS.price}）</button>` : ''}`);
  held = s.querySelector('.hub');
  if (o.onTut) {   // K1503：手ほどき（チュートリアル）をいつでも
    s.querySelector('.hub-purse')?.insertAdjacentHTML('beforeend', '<button type="button" id="hub-tut" style="min-height:44px;min-width:88px;padding:0 10px;border:1px solid rgba(var(--iro-washi-c,236,228,210),.4);border-radius:4px;background:rgba(var(--iro-sumi-c,20,18,15),.82);color:var(--kin);font:600 15px var(--ui);cursor:pointer">手ほどき</button>');
    const tb = s.querySelector('#hub-tut'); if (tb) tb.onclick = () => { sfx('ui'); o.onTut(); };
  }
  if (t8 && held) { held.classList.add('k1480'); const b = s.querySelector('#hub-t8'); b.onclick = () => { sfx('ui'); openTegara(G, t8, b); }; }
  if (K1270 && held) {   // K1270：右の列（オンライン軍団）を作り、真ん中に弥五郎
    held.classList.add('k1270'); if (K1220UI) held.classList.add('k1220');
    const col = held.querySelector('.hub-col'), me = held.querySelector('.hub-me');
    if (col && me) {
      const r = document.createElement('div'); r.className = 'hub-col k1270r';
      for (const el of col.querySelectorAll(':scope > .hub-ol, :scope > .hub-c.on2')) r.appendChild(el);
      // K1325（テストプレイ：右の列が空のまま、オンライン軍団の札が左の列の下へはみ出して、軍団の札が画面の外）：札は .hub-r に移っていたので、そこからも右の列へ移す。?k1325=0 で前
      const hr = held.querySelector('.hub-r');
      if (hr && !/[?&]k1325=0/.test(location.search)) { for (const el of hr.querySelectorAll(':scope > .hub-ol, :scope > .hub-c.on2')) r.appendChild(el); if (!hr.children.length) hr.remove(); }
      me.after(r);
    }
    s.querySelector('#hub-gear')?.classList.add('k1270-off');
  }
  // 12/20 kaito：ホームの札を絵で埋める。絵は assets/home（肖像と 3D から作った小さな webp）
  // K1385・K1386（kaito 12/23「AI 感が強いから問屋のイメージ…軍団、ガチャ、オンライン対戦も」）：見せた案の絵（のれんの問屋・登用の武将・地図の上の両軍・陣の城）に替える。?k1385=0 で前
  const K1385 = !(globalThis.__k71off ? globalThis.__k71off('k1385') : /[?&]k1385=0/.test(location.search)), art2 = (k, f) => K1385 ? homeArt('k1385_' + k) : f;
  // 12/29 kaito（1.14）「武将ガチャとオンライン対戦と軍団は今回は外して。出陣と問屋と友達とプレイだけ残る」：ホームの右の列から三つの札とその見出しを外す。?k1229hub=0 で前。12/29 kaito「web は今のまま」：外すのはアプリだけ（Web は isWebOpen で残す）
  if (!isWebOpen() && !/[?&]k1229hub=0/.test(location.search)) for (const el of s.querySelectorAll('.hub-ol, .hub-c[data-k="toyo"], .hub-c[data-k="match"], .hub-c[data-k="gundan"]')) el.remove();
  const K1672 = !(globalThis.__k71off ? globalThis.__k71off('k1672') : /[?&]k1672=0/.test(location.search));   // gundan・tomo・toyo の古い絵は AI の絵を貼った物
  const old = (k, f) => (K1672 ? f : homeArt(k));
  for (const [k, src] of [['toyo', art2('toyo', old('toyo', homeArt('k1385_toyo')))], ['match', art2('match', thumbURL('k06_sekigahara'))], ['gundan', art2('gundan', old('gundan', homeArt('k1385_gundan')))], ['tonya', art2('tonya', homeArt('tonya'))], ['tomo', old('tomo', homeArt('k1672_tomo'))], ['coop', old('tomo', homeArt('k1672_tomo'))], ...(K1411 && !K1422 ? [['tenka', homeArt('k1411_tenka')]] : [])]) {
    const b = s.querySelector(`.hub-col > .hub-c[data-k="${k}"]:not(.hub-tomo)`); if (!b) continue;
    b.classList.add('art'); b.insertAdjacentHTML('afterbegin', `<span class="hub-art" aria-hidden="true"><img src="${src}" alt="" decoding="async"></span>`);
  }
  // K1670・K1671（kaito 12/27「六枚を当てはめて」・手本 docs/kaito_refs_all/k1670_home/8_dekiagari_mihon.webp）：六つの札の絵を kaito の絵に、名は太い筆の字に。?k1670=0 で前
  if (held && K1670) {
    held.classList.add('k1670');
    const go = s.querySelector('#hub-go > img'); if (go) go.src = homeArt(K1227HM ? 'k1227hm_shutsujin' : 'k1670_shutsujin');
    for (const [k, f] of [['tonya', 'tonya'], ['toyo', 'gacha'], ['match', 'online'], ['coop', 'tomodachi'], ['tomo', 'tomodachi'], ['gundan', 'gundan']]) {
      const im = s.querySelector(`.hub-c.art[data-k="${k}"] .hub-art img`); if (im) im.src = homeArt(K1227HM && f === 'tomodachi' && !/[?&]k1228hm=0(&|$)/.test(location.search) ? 'k1228hm_tomodachi' : (K1227HM ? 'k1227hm_' : 'k1670_') + f);
    }
    if (K1227HM) held.classList.add('k1227hm');
  }
  // K1927（aimi 1/1「スタート画面で一部画像が読み込まれない」・アプリ）：絵のファイルが包みに無い時、「?」の印のままにしない。三つの札は src の控え（asset_home_e.js）を出し、控えの無い絵は隠す。読めた時は何もしない（重さ 0）。?k1927=0 で前
  if (!/[?&]k1927=0(&|$)/.test(location.search)) for (const im of s.querySelectorAll('#hub-go > img, .hub-c.art .hub-art img')) {
    const ng = async () => { im.onerror = () => { im.onerror = null; im.style.visibility = 'hidden'; }; const k = (/([^/]+)\.webp/.exec(im.src) || [])[1]; let d = null; try { d = (await import('./asset_home_e.js')).HOME_E[k]; } catch (e) { /* 控えも無い */ } if (d) im.src = d; else im.style.visibility = 'hidden'; };
    im.onerror = ng; if (im.complete && !im.naturalWidth && im.src) ng();
  }
  const out = (f) => () => { freePv(); leave(f)(); };
  topBack(out(o.onTitle), 'タイトルへ');
  // 初陣の絵を押したらその戦へ。合戦選びと確認を重ねない。
  // 12/11 kaito_play_1211 の27：出陣は戦を勝手に選ばず、いつも戦の格子へ（稲生も戦の前の一枚で筋を読んでから）
  { const goB = () => (!K1211_27 && nx.b.id === 'inou' && nx.state === 'next' && !isWebOpen() && !isFull() ? o.onLaunch(nx) : pickScreen(G, game, o));
    $q('#hub-go').onclick = out(() => (K1422 ? pickScreen(G, game, o) : K1417 && game.sortieMap ? game.sortieMap(nx.b.name, goB) : goB())); }
  const dly = $q('#hub-daily');
  if (dly) dly.onclick = out(() => (o.on.daily || o.on.extra)());
  purseFill(G);
  const hid = $q('#hub-id');
  if (hid) hid.onclick = () => { sfx('ui'); copyId(hid); };
  const noads = $q('#hub-noads');
  if (noads) noads.onclick = async () => { if (noads.disabled) return; noads.disabled = true; const ok = await buyNoAds(); if (ok) noads.remove(); else noads.disabled = false; };
  const gear = $q('#hub-gear'); if (gear) gear.onclick = out(() => o.on.extra());
  // K1376（kaito 12/23「ホーム画面に、設定も作って欲しい、自分の名前を変えたりできる枠を作りたい」）：右上に［設定］。開くと名前の枠と、音・画質などの設定へ。?k1376=0 で前
  if (!(globalThis.__k71off ? globalThis.__k71off('k1376') : /[?&]k1376=0/.test(location.search))) k1376(s, game, out);
  if (K1411 && !o.on.tenka) o.on.tenka = () => game.japanMap('town');   // K1411
  for (const b of s.querySelectorAll('button.hub-c')) b.onclick = b.classList.contains('lock') ? () => sfx('ui') : out(() => o.on[b.dataset.k]());
  const cv = $q('#hub-pv');
  // K1345（12/23 kaito「古い体は二度と見たくない」）：本物の体（K697・K697S・K705）が読めるまでは、古い骨の人（胴丸のスキャン）も部品の体も見せずに隠して待つ。?k1345home=0 で前
  const K1345HOME = !/[?&]k1345home=0(&|$)/.test(location.search);
  // 今の姿は骨の入った本物の人（実写の顔・胴丸・陣笠）で。素材がまだなら読んでから描き直す（読むまでは簡単な形）
  // K1449（12/24 あいみ「ホームに本人の姿が無い」）：体・胴丸・兜・武将の具足まで全部（約50MB）読み終えるまで絵を隠したので、遅い回線では一分ほど真ん中が空のままだった。
  //   その間は、同じ体・同じ向き・同じカメラで前もって描いた一枚（assets/home/k1449_me*.webp・縦 720）を同じ所に敷き、3D が出たら外す。読めなかった時も空にせず敷いたまま。?k1449=0 で前
  const still = cv && !o.noPreview && !(globalThis.__k71off ? globalThis.__k71off('k1449') : true) ? k1449Still(G, cv) : null;
  // K1840：大名だけ、名の下に自分の兜を作る釦。決めて閉じたらその場でかぶり直す。keep：かぶった姿を次の待ちの絵に控える
  const keep = (p) => { if (p.renderer && isDaimyo(G) && myKabuto()) { p.renderer.render(p.scene, p.camera); keepHomePic(G, cv); } };
  if (isDaimyo(G) && cv && !o.noPreview) {
    const kb = document.createElement('button'), kpx = innerWidth >= 1200 && innerHeight >= 700 && !/[?&]k1916k=0(&|$)/.test(location.search) ? 88 : 56, pic = () => { kb.innerHTML = kabutoMark(kpx - 8); };   // K1916：パソコンでは釦が小さかった
    kb.type = 'button'; kb.id = 'hub-kabuto'; kb.setAttribute('aria-label', isEn() ? 'Make your helmet' : '兜を作る'); pic();
    kb.style.cssText = `position:absolute;z-index:2;left:8px;width:${kpx}px;height:${kpx}px;`
      + 'padding:0;display:grid;place-items:center;border:1px solid var(--iro-kin,#c9a24a);border-radius:4px;background:rgba(var(--iro-washi-c,236,228,210),.16);cursor:pointer';
    kb.onclick = () => { sfx('ui'); if (pv) pv.hold = () => !!document.querySelector('.kbt'); openKabuto(G, () => { if (!cv.isConnected) return; pic(); if (pv?.renderer && pv.bestReady()) { pv.setLook(G, { rankDress: true }); pv.faceFront(); keep(pv); } }); };
    cv.after(kb);
    const rk = s.querySelector('.hub-rank'), put = () => { if (kb.isConnected && rk) kb.style.top = rk.offsetTop + rk.offsetHeight + 8 + 'px'; }; put(); document.fonts?.ready.then(put); requestAnimationFrame(put);   // 名の字の大きさは画面で変わるので、名の下の縁から
  }
  if (cv && !o.noPreview) import('./preview.js').then(async ({ Preview }) => {
    await new Promise(tsugiNoKoma);   // K1912：本陣の板を先に一コマ出し、人の 3D の組み立ては後
    if (!cv.isConnected) return; freePv(); pv = new Preview(cv); if (!pv.renderer) { pv = null; return; }
    // 指で左右になぞって回して見る（kaito 11/3 AC）
    // K685：雑兵・足軽は身分どおりの姿（rankDress）。骨の人が読めるまでは箱の人形を見せない（kaito の最初の一人が平たい顔・桃色の箱の腕だった）
    const p = pv, rd = { rankDress: true }; p.grab(); p.setLook(G, rd); if ((!K1345HOME || p.bestReady()) && p.faceFront()) { still?.remove(); if (p.bestReady()) keep(p); if (!p.bestReady()) p.loadGeneral().then(() => { if (p === pv && cv.isConnected) { p.setLook(G, rd); p.faceFront(); } }).catch(() => {}); return; }   // 12/15 本物の体がまだなら読んでから描き直す
    cv.style.visibility = 'hidden';
    await p.loadGeneral().catch(() => {}); if (p !== pv || !cv.isConnected) return; p.setLook(G, rd); const ok = p.faceFront();
    if (still) { if (!ok) return; p.renderer.render(p.scene, p.camera); }   // K1449：本物の体が出せない時は敷いた絵のまま（部品の人形は出さない）
    cv.style.visibility = ''; still?.remove(); keep(p);
  }).catch(() => {});
  if (!('ontouchstart' in window)) $q('#hub-go').focus({ preventScroll: true });
}
const $q = (sel) => document.querySelector('#screen ' + sel);
// K1449：位の段（player.js の gearStep と同じ）の絵。具足の形を直した時は絵も撮り直す。絵の字は無く、読み上げにも出さない
// 雑兵（段 0）は笠の無い姿（K1880）。出だしの一枚だけ足軽の陣笠の絵のままだった。?k1449z=0 で前
const K1449Z = typeof location === 'undefined' || !/[?&]k1449z=0(&|$)/.test(location.search);
const K1449_IMG = [K1449Z ? 'k1449_me_z' : 'k1449_me0', 'k1449_me0', 'k1449_me2', 'k1449_me3', 'k1449_me4', 'k1449_me5'];
function k1449Still(G, cv) {
  const n = K1449_IMG[G?.trialStep ?? tegaraStep(tegaraSeed(G || {}))];
  if (!n) return null;
  const im = document.createElement('img');
  im.className = 'k1449'; im.alt = ''; im.decoding = 'async'; im.setAttribute('aria-hidden', 'true');
  // 3D の画と同じ箱（縦の画角が同じなので、縦をそろえて真ん中に置けば重なる）
  im.style.cssText = `position:absolute;left:50%;transform:translateX(-50%)${/[?&]k1228hub=0(&|$)/.test(location.search) ? '' : ' translateY(-5%) scale(.946)'};top:${cv.offsetTop}px;width:auto;height:${cv.offsetHeight}px;max-width:none;pointer-events:none`;
  im.onerror = () => im.remove();
  im.src = homePic(G) || new URL(`../assets/home/${n}.webp`, import.meta.url).href;   // K1840：作った兜の大名は、控えた自分の姿
  cv.before(im);
  return im;
}
// K595・K598：上の 銭・小判 と、武将登用の「無料×N」。銭は問屋（tonya.js の zeniOf）が持ち主、まだ無い時は今の手元の銭（文）。
//   小判と無料の数はオンラインの箱（online/house.js・toyo_rules.js）から後で読む（ホームを開く速さを落とさない）
const FREE_SHOW = 5;
const zeniText = (G) => String(Math.round((G?.kan || 0) * 1000).toLocaleString());
function purseFill(G) {
  import('./tonya.js').then((T) => { const z = T.zeniOf?.(G); const e = $q('#hub-zeni'); if (e && z != null) e.textContent = Number(z).toLocaleString(); }).catch(() => {});
  Promise.all([import('./online/house.js'), import('./online/toyo_rules.js')]).then(([H, R]) => {
    const o = H.loadOnline(); const k = $q('#hub-koban'), f = $q('#hub-free');
    if (k) k.textContent = H.kinOf(o).toLocaleString();
    const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const n = !o?.toyo || o.toyo.day !== day ? (R.FREE_DAILY ?? FREE_SHOW) : Math.max(0, o.toyo.free || 0);   // その日まだ開いていなければ毎日の数（toyo_rules の FREE_DAILY）
    if (f) { f.textContent = `無料×${n}`; f.hidden = n <= 0; }
  }).catch(() => {});
}
// 今日のお題と開いた日の褒美の小さな絵（字は出さない。読めない時は出さない）。練習・信長で遊ぶ時は出さない
function dailyBadge(G) {
  if (!G || G.practice || G.lord) return '';
  try {
    const v = dailyView();
    refCheck().then((r) => { if (r === 'full') notice(giftLine()); });   // K318（12/04 kaito2 毎時二）：自分の紋の番号を友が入れていたら日輪を一度だけ（一度の遊びで一回だけ聞く・裏で）
    const fl = STREAK.map((r) => `<i class="${v.total >= r.d ? 'on' : v.next === r ? 'nx' : ''}" style="--c:${r.col}"></i>`).join('');
    const qd = v.items.map((q) => `<i class="${q.done ? 'done' : ''}"></i>`).join('');
    return `<button type="button" class="hub-daily" id="hub-daily" aria-label="今日のお題（果たした数 ${v.items.filter((q) => q.done).length}／${v.items.length}・開いた日 ${v.total}日）"><span class="fl" aria-hidden="true">${fl}</span><span class="qd" aria-hidden="true">${qd}</span></button>`;
  } catch (e) { return ''; }
}

// ---------------- 戦を選ぶ ----------------
// 戦を選ぶ画面の並び（織田・豊臣・徳川・Web だけほかの家）。K740 招きの URL（?invite=&battle=）からその戦の札を引くのにも使う
export function pickRows(G) {
  const rows = battleRows(G);
  const oda = rows.length;
  const toyo = toyoRows(oda);
  rows.push(...toyo);
  const toku = rows.length;
  rows.push(...tokuRows(toku, rows.filter((r) => r.state !== 'done' && !r.soon).length));
  // 11/24 kaito「武田とか web で遊べるように」：Web だけ、ほかの家の編も並びの下に出す（豊臣編と同じ試しの出陣。アプリの並びは変えない）
  const base = rows.length, houses = [], houseWon = new Set(clearedIds());
  // 12/14 kaito「if の戦がまだ Web にないよ」：もしも編は SCENARIO_PICK（題の画面の家選び）に無いので、Web の並びには末に足す
  if (isWebOpen()) for (const k of [...SCENARIO_PICK, 'moshimo']) {
    if (k === 'oda' || k === 'toyotomi' || !SCENARIOS[k]?.battles?.length) continue;
    const from = rows.length;
    SCENARIOS[k].battles.forEach((b) => rows.push({ b: HOUSE_THUMB[b.id] ? { ...b, thumb: HOUSE_THUMB[b.id] } : b, k: rows.length, j: -1, state: houseWon.has(b.id) ? 'done' : 'next', won: houseWon.has(b.id), grade: null, best: 0, pay: false, scn: k }));
    houses.push({ name: SCENARIOS[k].name, from, to: rows.length });
  }
  return { rows, houses, base, oda, toku };
}
// K1474：天下の地図で場所を示す「次の戦」の行（戦の格子でピンの付く戦と同じ選び方）と、もう勝った戦の id
export function nextRow(G) {
  const { rows, houses, base } = pickRows(G), hs = houses.length ? rows.slice(base).filter((r) => r.scn === G.scenario) : [];
  const r = hs.find((x) => !x.won) || hs[0] || rows.find((x) => x.state === 'next' && !x.pay && !x.soon && !x.b.bangai) || rows.slice(0, base).find((x) => x.state === 'next' && !x.soon && !x.b.bangai && !x.secret) || null;
  return { r, done: rows.filter((x) => x.won).map((x) => x.b.id), name: battleName, img: (b) => thumbURL(b.thumb || HOUSE_THUMB[b.id] || b.id) };
}
export function pickScreen(G, game, o) {
  release();
  const { rows, houses, base, oda, toku } = pickRows(G);
  const recommended = houses.length && rows.slice(base).find((r) => r.scn === G.scenario) || rows.find((r) => r.state === 'next' && !r.pay && !r.soon && !r.b.bangai)
    || rows.slice(0, base).find((r) => r.state === 'next' && !r.soon && !r.b.bangai && !r.secret);   // 12/04：買う前の豊臣編も、次の戦（錠の札）にピンを付ける（ピンが消えない）   // 番外（K295）は次の戦のピンに選ばない
  const cardHtml = (r) => {
    // 動きの一言（押すと出陣・戦の支度へ）は、ピンの付いた次の戦の札だけに出す。六十の札に同じ字を並べない（11/17 初めての人の目）
    const lock = r.state === 'lock';
    return `<button type="button" class="pk-c ${r.state}${r.b.id === 'iga' ? ' iga' : ''}${r.k === recommended?.k ? ' recommended' : ''}${r.secret ? ' secret' : ''}" data-k="${r.k}" ${lock ? 'aria-disabled="true"' : ''} aria-label="${esc(r.b.name)}${lock ? '（まだ）' : r.won ? '（攻略済み）' : ''}">
      <img src="${thumbURL(r.b.thumb || r.b.id)}" alt="" loading="lazy" decoding="async" width="480" height="270" onerror="this.style.visibility='hidden'">${lock || r.pay ? `<span class="pk-lk">${LOCK}</span>` : ''}
      ${r.k === recommended?.k ? NEXT_PIN : ''}
      <span class="pk-no" aria-hidden="true">${r.n + 1}</span>${r.won ? '<span class="pk-ok" aria-hidden="true">攻略済み</span>' : ''}
      <span class="pk-yr">${esc(yearNum(r.b))}${r.b.mins ? `　約${esc(r.b.mins)}` : ''}</span>${K1274 && r.b.place ? `<span class="pk-pl">${esc(String(r.b.place).slice(0, document.documentElement.classList.contains('engamen') ? 60 : 14))}</span>` : ''}
      <span class="pk-nm">${/[?&]k1916=0(&|$)/.test(location.search) ? esc(battleName(r.b)) : esc(battleName(r.b)).replaceAll('・', '・<wbr>')}</span>${versusHtml(r.b.id)}
      ${!lock && !r.pay && r.k === recommended?.k ? `<span class="pk-action">${r.b.id === 'inou' ? '押すと出陣' : '戦の支度へ'}</span>` : ''}
      ${r.best ? `<span class="pk-best" aria-label="最高の手柄 ${r.best}">${ICON.merit}${r.best}</span>` : ''}
    </button>`;
  };
  const nSecret = rows.slice(0, base).filter((r) => r.secret || r.b.bangai).length;   // 秘密の戦と番外（K295）は、章の名の無い一番下の段に（前は番外だけが下の段へ行き、秘密の戦が徳川編の段に混じった）
  const end = base - nSecret;
  // 11/19 cloud-06（司令塔の決め・kaito の言葉なし）：見出し「おだ家の戦い」を、ほかの編（豊臣編・徳川編）と最後の画面の「織田家編」に揃える
  const chs = [{ name: '織田家編', from: 0, to: oda }, { name: '豊臣編', from: oda, to: toku }, { name: '徳川編', from: toku, to: end }, { name: '', from: end, to: base }, ...houses].filter((c) => c.to > c.from);
  const chapters = chs.map((c) => `<div class="pk-ch">${c.name ? `<h2 class="pk-chn">${esc(c.name)}</h2>` : ''}<div class="pk-row" role="group" aria-label="${esc(c.name || '秘密の戦')}">${rows.slice(c.from, c.to).map((r, i) => cardHtml({ ...r, n: i })).join('')}</div></div>`).join('');
  const s = showScreen(`${CSS}<div class="pk${K1227OK ? ' k1227ok' : ''}" id="pk-row"><h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">本陣</h1>${chapters}</div>`, false,
    (e) => { if (e.key === 'Escape') { e.preventDefault(); back(); } });
  held = s.querySelector('.pk');
  const back = leave(() => o.onBack());
  topBack(back, 'ホームへ戻る');
  const row = $q('#pk-row');
  // 錠の戦を押したら、何をすれば解けるかを一枚の札で（kaito 11/1）
  let whyT = 0;
  const why = (r) => {
    row.querySelector('.pk-why')?.remove(); clearTimeout(whyT);
    let prev = null;
    if (!r.soon && !r.secret) for (let k = r.k - 1; k >= 0; k--) if (!rows[k].soon) { prev = rows[k]; break; }
    // 章の頭は、前の章の戦を全部攻略して開く
    const head = r.scn && prev && prev.scn !== r.scn;
    if (head) prev = null;
    // 完全版が要る錠の戦：完全版を買い、かつ前の戦に勝って開く。札から買える（kaito 11/3 AC）
    const buyable = r.pay && !r.soon && !(r.secret && r.state === 'lock');
    const text = r.secret && r.state === 'lock' ? `織田・豊臣・徳川の三つの編の戦に、すべて勝つと開きます（あと${r.left}）` : r.soon ? 'まだできていません' : buyable ? (r.state === 'lock' && prev ? `${FULL_NAME}を買い、「${prev.b.name}」に勝つと開きます` : `${FULL_NAME}で開きます`) : head ? '前の章の戦に、すべて勝つと開きます' : prev ? `「${prev.b.name}」に勝つと開きます` : '前の戦に勝つと開きます';
    row.insertAdjacentHTML('beforeend', `<div class="pk-why" role="status">${prev && !buyable ? `<img src="${thumbURL(prev.b.id)}" alt="">` : LOCK}<span>${esc(text)}</span>${buyable ? `<button type="button" class="btn small primary" id="pk-why-buy">${FULL_NAME}を買う</button>` : ''}${prev && !buyable && prev.state !== 'lock' ? '<button type="button" class="btn small" id="pk-why-go">その戦へ</button>' : ''}${!r.soon && !r.secret ? '<button type="button" class="btn small" id="pk-why-more">どんな戦か見る</button>' : ''}</div>`);
    // 12/14 kaito「戦をクリックしたら、詳細が出るように」：まだ開かない戦も、どんな戦か・両軍・布陣は見られる
    const wm = row.querySelector('#pk-why-more');
    if (wm) wm.onclick = () => { sfx('ui'); clearTimeout(whyT); import('./battle_detail.js').then((m) => m.openDetail(r.b.id, battleName(r.b), () => row.querySelector('.pk-why')?.remove())).catch(() => {}); };
    const gb = row.querySelector('#pk-why-buy');
    if (gb) gb.onclick = () => { sfx('ui'); clearTimeout(whyT); row.querySelector('.pk-why')?.remove(); showPaywall(() => { release(); pickScreen(G, game, o); }, () => {}, r.scn || 'oda'); };
    const go = row.querySelector('#pk-why-go');
    if (go) go.onclick = () => { sfx('ui'); row.querySelector('.pk-why')?.remove(); const p = row.querySelector(`.pk-c[data-k="${prev.k}"]`); if (p) { p.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); p.classList.add('flash'); setTimeout(() => p.classList.remove('flash'), 900); p.focus({ preventScroll: true }); } };
    whyT = setTimeout(() => row.querySelector('.pk-why')?.remove(), 6000);
  };
  for (const b of row.querySelectorAll('.pk-c')) b.onclick = () => {
    const r = rows[+b.dataset.k];
    // 完全版・追加の章の錠：その場で買う札へ進む（買えたら並びを描き直す。kaito 11/2 P「完全版で開きます」で止めない）
    if (r.pay && !r.soon && !(r.secret && r.state === 'lock')) { sfx('ui'); clearTimeout(whyT); row.querySelector('.pk-why')?.remove(); showPaywall(() => { release(); pickScreen(G, game, o); }, () => b.focus({ preventScroll: true }), r.scn || 'oda'); return; }
    if (r.state === 'lock') { sfx('ui'); why(r); return; }
    if (r.scn && r.pay) { sfx('ui'); clearTimeout(whyT); row.querySelector('.pk-why')?.remove(); showPaywall(() => { release(); pickScreen(G, game, o); }, () => b.focus({ preventScroll: true }), r.scn); return; }
    const x = [];
    clearTimeout(whyT);
    leave(() => r.b.id === 'inou' && !K1211_27 ? o.onLaunch(r) : preCard(G, game, o, r, { x, y: row.parentElement?.scrollTop || 0 }))();
  };
  // 稲生は一押しで出陣。ほかの戦は戦の前の一枚へ進む。
  if (o.scrollX != null) { if (row.parentElement) row.parentElement.scrollTop = o.scrollX.y || 0; }
  else row.querySelector('.pk-c.recommended')?.scrollIntoView({ block: 'center' });
  // K1916：次の戦が一段目の時は頭まで戻す（少しだけ送られて編の名が「ホームへ戻る」の下に半分隠れた）。?k1916=0 で前
  if (o.scrollX == null && row.parentElement && row.parentElement.scrollTop < 80 && !/[?&]k1916=0(&|$)/.test(location.search)) row.parentElement.scrollTop = 0;
  if (!('ontouchstart' in window)) { held.tabIndex = -1; held.focus({ preventScroll: true }); }
  { const line = lostLine('cleared', markLost); if (line) notice(line); }
  // K1274・K1291：日本地図から戦を選ぶ（初めは地図。［一覧］で今の並び、並びの右上の［地図］で戻る）。?k1274=0 で前
  if (K1274) {
    // 1/02 ?shop_map=1（既定は切・docs/specs/shop_map_0102.md）：章を地図の上で一つずつ解禁する形の絵。旗が無ければ下の今の地図のまま
    const openMap = () => SHOP_MAP ? import('./shop_map.js').then((m) => { if (row.isConnected) m.openShopMap({ G, rows, onPick: (r) => { const c = row.querySelector(`.pk-c[data-k="${r.k}"]`); if (c) { c.scrollIntoView({ block: 'center' }); c.click(); } }, onBack: () => back() }); }).catch(() => {}) : Promise.all([import('./k1274_map.js'), K1843 && !G.practice && ladderStep(G) >= 5 ? import('./k1843_map.js').then((m) => m.shiroRows(G, game, rows.length)).catch(() => null) : null]).then(([m, sh]) => {   // K1843：大名は隣の敵の城もここで選べる
      if (!row.isConnected) return;
      const close = m.openBattleMap({ rows: sh ? rows.concat(sh.rows) : rows, chapters: sh ? chs.concat({ name: '城攻め', from: rows.length, to: rows.length + sh.rows.length }) : chs, recommended, shiro: sh, thumb: thumbURL, nameOf: battleName, yearOf: (b) => { const a = String(b.year || '').replace(/（\d+）.*$/, ''), y = String(yearNum(b)); return a && a !== y && !isEn() ? `${a}　${y}` : y; }, VS: versusHtml,
        onPick: (r) => { if (r.siege != null) { leave(() => sh.attack(r))(); return; } const c = row.querySelector(`.pk-c[data-k="${r.k}"]`); if (c) { c.scrollIntoView({ block: 'center' }); c.click(); } },
        onList: () => {}, onBack: () => back(), detail: (id) => import('./battle_detail.js').then((m) => m.detailOf(id)) });
      const kill = () => { close(); };
      const obs = new MutationObserver(() => { if (!row.isConnected) { kill(); obs.disconnect(); } });
      obs.observe(document.getElementById('screen') || document.body, { childList: true });
    }).catch(() => {});
    const mb = document.createElement('button');
    mb.type = 'button'; mb.className = 'btn pk-mapbtn'; mb.textContent = '地図';
    mb.style.cssText = 'position:fixed;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:20;min-height:44px;padding:0 16px';
    mb.onclick = () => { sfx('ui'); openMap(); };
    held.appendChild(mb);
    if (!o.noMap && !/[?&]bot/.test(location.search)) openMap();
  }
}

// ---------------- 戦の前の一枚 ----------------
// 遊び方の選択肢（Web 版だけ・11/25 kaito）：携帯を刀にする（パソコンだけ）・カメラで動きを捉える
// K320（司令塔 12/24・kaito 12/20「設定とカスタマイズは消す」に沿う）：カメラで握りを読む遊びの釦は出さない。?k320cam=1 で前（釦を出す）
const K320CAM = typeof location !== 'undefined' && /[?&]k320cam=1/.test(location.search);
function playWays() {
  if (window.__iosApp || window.__androidApp || location.protocol === 'app:') return '';
  let pc = false; try { pc = !matchMedia('(pointer:coarse)').matches; } catch (e) { /* 携帯として扱う */ }
  if (!pc && !K320CAM) return '';   // 出す釦が無い時は枠も出さない
  return `<div id="pc-play" style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">${pc ? '<button type="button" class="btn" id="pc-sword" style="min-height:44px">携帯を刀にする</button>' : ''}${K320CAM ? '<button type="button" class="btn" id="pc-cam" style="min-height:44px">カメラで動きを捉える</button>' : ''}</div>`;
}
import { playTalk, warmTalk } from './talk_scene.js';
import { tsugiNoKoma } from './k1912_later.js';
import { cardRowHtml, wireCardRow } from './k1842_ui.js';   // K1842 能力カード
import { bun } from './k1916v.js';
import { openTonya, tonyaKitHtml } from './tonya_ui.js';   // K598 問屋
import { HAND } from './k1351_tutorial.js';
export function preCard(G, game, o, r, scrollX) {
  release();
  // 稲生は選んだ一押しで出陣。説明札と会話を重ねない。
  if (r.b.id === 'inou' && !K1211_27) { o.onLaunch(r); return; }
  const lore = MORE[r.b.id] || o.lore(r.b.id) || [];
  let done = false;
  warmTalk(r.b.id);   // K1910：話し手の絵を先に読む（会話が開いた時にもう居る）
  game.earlyPick?.(r);   // K1360（?try=1）：この一枚を読んでいる間に、戦の組み立てと人の支度を裏で進める
  const go = () => { if (done) return; done = true; game.earlyGo?.(); release(); sfx('ui'); if (r.b.id === 'inou') o.onLaunch(r); else playTalk(r.b.id, 'b', () => o.onLaunch(r), { back: () => preCard(G, game, o, r, scrollX) }); };
  const back = () => { if (done) return; done = true; game.earlyDrop?.(); release(); sfx('ui'); import('./phone_sword.js').then((m) => m.hideSwordPair(true)).catch(() => {}); pickScreen(G, game, { ...o, scrollX }); };
  const yr = r.b.id === 'inou' ? esc(yearNum(r.b)) : `${isEn() ? '' : eraHead(r.b)}${esc(yearNum(r.b))}　${esc(r.b.place || '')}`;
  // K1886 乙⑥：試しの戦だと「戦いを始める」を押す前に分かるように（前は読み込み中だけ）。?k1886=0 で前
  const tamesu = K1886_Y && !G.lord && (r.scn || !(r.state === 'next' && !G.practice && r.j >= 0 && r.j === openIndex(G))) ? `<p class="pc-trial" style="margin:0;text-align:center;font-size:15px;line-height:1.5;color:var(--washi)">${bun('試しの戦：褒美と戦功は増えません')}</p>` : '';
  const y17 = Y17 && !isEn() && innerWidth > innerHeight;   // 縦の画面と英語は前のまま
  const k62 = y17 && K1862;
  const card59 = () => `${CSS}${PC1859}${y17 ? Y17CSS : ''}${k62 ? K62CSS : ''}<div class="pc k59${y17 ? ' y17' : ''}${k62 ? ' k62' : ''}">
    <div class="k59l"><div class="k59t"><h2 class="k59h">${esc(battleName(r.b))}</h2><div class="k59s">${versusHtml(r.b.id)}<div class="yr">${yr}</div></div></div>
      <div class="k59a"><div class="pc-art"><img src="${thumbURL(r.b.thumb || r.b.id)}" alt="" decoding="async"></div></div>
      <div id="pc-sum">${(K1211_27 && o.story?.(r.b.id)) ? `<p class="pc-story">${esc(o.story(r.b.id))}</p>` : lore.slice(0, 2).map((t) => `<p>${esc(t)}。</p>`).join('')}</div>
      ${tonyaKitHtml(G)}</div>
    <div class="k59r">${k62 ? '<div class="k62x"><p class="k62g"></p><div class="k62v"></div></div>' : ''}<div class="k59i">${r.best ? `<div class="pc-st"><span class="pk-best" aria-label="最高の手柄 ${r.best}">${ICON.merit}${r.best}</span></div>` : ''}<div class="pi" id="pc-info" hidden></div></div>
      ${playWays()}
      ${tamesu}
      <div class="k59go"><button type="button" class="btn primary go" id="pc-go" style="flex:1 1 0;min-width:0">戦いを始める</button>${k62 ? '<button type="button" class="btn" id="pc-more62">くわしく</button><button type="button" class="btn" id="pc-close62">閉じる</button>' : ''}${o.on?.tomo ? '<button type="button" class="btn" id="pc-tomo" style="flex:1 1 0;min-width:0;min-height:48px;padding-left:8px;padding-right:8px">友達を招待する</button>' : ''}</div></div>
  </div>`;
  const keys = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { if (k62 && e.target.tagName === 'BUTTON' && e.target.id !== 'pc-go') return; e.preventDefault(); go(); }
    else if (e.key === 'Escape') { e.preventDefault(); const c = document.getElementById('pc-close62'); if (k62 && c?.offsetParent) c.click(); else back(); } };
  const s = showScreen(K1859 ? card59() : `${CSS}${K1457 ? PC1457 : ''}${PRE1229 ? PC1229 : ''}<div class="pc${PRE1229 ? ' k18p' : ''}">
    <div class="pc-art"><img src="${thumbURL(r.b.thumb || r.b.id)}" alt="" decoding="async"></div>
    <div><h2>${esc(battleName(r.b))}</h2>${versusHtml(r.b.id)}<div class="yr">${r.b.id === 'inou' ? esc(yearNum(r.b)) : `${isEn() ? '' : eraHead(r.b)}${esc(yearNum(r.b))}　${esc(r.b.place || '')}`}</div>
      ${r.best ? `<div class="pc-st"><span class="pk-best" aria-label="最高の手柄 ${r.best}">${ICON.merit}${r.best}</span></div>` : ''}
      ${cardRowHtml(G, r.scn || G.scenario || 'oda', r.b.id)}
      <div id="pc-sum">${(K1211_27 && o.story?.(r.b.id)) ? `<p class="pc-story">${esc(o.story(r.b.id))}</p>` : lore.slice(0, 2).map((t) => `<p>${esc(t)}。</p>`).join('')}</div>
      <div class="pi" id="pc-info" hidden></div>
      ${tonyaKitHtml(G)}
      ${playWays()}
      ${tamesu}
      <div style="display:flex;gap:8px;align-items:flex-end"><button type="button" class="btn primary go" id="pc-go" style="flex:1 1 0;min-width:0">戦いを始める</button>${o.on?.tomo ? '<button type="button" class="btn" id="pc-tomo" style="flex:1 1 0;min-width:0;min-height:48px;padding-left:8px;padding-right:8px">友達を招待する</button>' : ''}</div></div>
  </div>`, false, keys);
  held = s.querySelector('.pc');
  topBack(back, '本陣へ戻る');
  const fit = () => { if (K1859 && !done) fit59(s.querySelector('.pc.k59')); };
  if (K1859) { fit(); document.fonts?.ready.then(fit).catch(() => {}); const rs = () => { if (!s.querySelector('.pc.k59')?.isConnected || done) { removeEventListener('resize', rs); return; } fit(); }; addEventListener('resize', rs); }
  // K1478（kaito 12/25「ここを動画が映るようにしてほしい」）：左の窓に、その戦の短い動画（絵の上に重ねる・無い戦は絵のまま）。?try=1 の裏・?k1478=0 で前
  if (globalThis.__k71off && !globalThis.__k71off('k1478')) import('./k1478_mov.js').then((m) => { if (!done) m.movWindow(s.querySelector('.pc-art'), r.b.thumb || r.b.id, r.b.id); }).catch(() => {});
  // K729（要件書 6-3）：勝ち負けの条件・任務の段・味方と敵の武将（表は開いた後に読む）
  import('./pre_info.js').then((m) => m.fillPreInfo(r.b.id, $q('#pc-info'))).then((p) => { fit(); const c = s.querySelector('.pc.k62'); if (c && !done) import('./k1862_fuda.js').then((m) => m.fill62(c, r.b.id, p?.steps)).catch(() => {}); }).catch(() => {});
  if (k62) {
    const card = s.querySelector('.pc.k59'), more = $q('#pc-more62'), close = $q('#pc-close62');
    more.onclick = () => { sfx('ui'); card.classList.remove('k62'); fit(); close.focus({ preventScroll: true }); };
    close.onclick = () => { sfx('ui'); card.classList.add('k62'); card.querySelector('.k59i').scrollTop = 0; more.focus({ preventScroll: true }); };
  }
  // 12/14 kaito「戦をクリックしたら、詳細が出るように」：どんな戦か（二〜三文）をこの一枚に。両軍・自分の立場・布陣の小さな絵は［両軍と布陣を見る］で開く札（battle_detail.js）
  import('./battle_detail.js').then(async (m) => {
    const d = await m.detailOf(r.b.id); if (!d || done || !$q('#pc-sum')) return;
    $q('#pc-sum').innerHTML = `<button type="button" class="pc-sum" id="pc-more"><span class="pc-sum-t">${esc(d.h)}</span><span class="pc-sum-go">両軍と布陣を見る ›</span></button>`;
    fit(); const mb = $q('#pc-more');
    mb.onclick = () => { if (done) return; sfx('ui'); m.openDetail(r.b.id, battleName(r.b), () => mb.focus({ preventScroll: true })); };
  }).catch(() => {});
  $q('#pc-go').onclick = go;
  // K740（kaito 11/29「各ステージを押した時に〈友達を招待する〉」）：この戦へ友達の ID で招く。戻るはこの一枚
  const tm = $q('#pc-tomo');
  //   押すと端末の共有（無ければ写す）で招きの文と URL を渡し、そのまま ID で待つ札へ。招きの URL で来た人は共有せず、招いた人の ID を入れた札へ
  //   12/14 kaito「友達追加にしよう…戦を選んだ後のオプションで招待」：押すと友達の一覧（net_friends.js）。共有の札はその中の［招きの文を送る］だけ
  if (tm) tm.onclick = () => { if (done) return; done = true; game.earlyDrop?.(); release(); sfx('ui'); o.on.tomo(r.b, () => preCard(G, game, o, r, scrollX)); };
  // K598：出陣の前の支度から問屋へ。閉じたらこの一枚を描き直す（装備と直属兵の数を新しく）
  const tb = $q('#pc-tonya');
  if (tb) tb.onclick = () => { if (done) return; game.earlyDrop?.(); sfx('ui'); openTonya(G, { onClose: () => { if (!done) preCard(G, game, o, r, scrollX); } }); };
  // K1842：能力カード。替えたら、裏で組み始めた戦を捨ててこの一枚から組み直す（動員は始まりの人数に効くため）
  wireCardRow(G, r.scn || G.scenario || 'oda', r.b.id, { alive: () => !done && $q('#pc-k42'), changed: () => { game.earlyDrop?.(); preCard(G, game, o, r, scrollX); } }).catch((e) => console.warn('k1842', e));
  if (!('ontouchstart' in window)) $q('#pc-go').focus({ preventScroll: true });
  // 11/25 kaito「携帯を刀にするのとカメラで動きを捉えるのを、同じ画面に選択肢として出す。Web 版だけ」：戦の前の一枚に二つの釦。
  //   携帯の刀はパソコンだけ（携帯で開いている時は出さない）。押すと QR（携帯の刀）・カメラの読み（hand_cam.js）を始める。読み込みの画面で QR は下げる（K496）
  const pw = $q('#pc-play');
  if (pw) {
    const sw = pw.querySelector('#pc-sword'), cam = pw.querySelector('#pc-cam');
    if (sw) sw.onclick = () => { sfx('ui'); import('./phone_sword.js').then((m) => m.openSwordPair()).catch(() => {}); };
    // 12/20 遊んだ人の声 P27：押しても何も起きないように見えた。用意の間と失敗を釦の字で見せる
    if (cam) cam.onclick = () => { sfx('ui'); cam.disabled = true; const say = (t) => { cam.textContent = t; }; import('./hand_cam.js').then((m) => m.startHandCam(say)).then((ok) => { if (ok === false) cam.disabled = false; }).catch(() => { say('カメラを開けませんでした'); cam.disabled = false; }); };
  }
}
export { release as releaseThumbs };
