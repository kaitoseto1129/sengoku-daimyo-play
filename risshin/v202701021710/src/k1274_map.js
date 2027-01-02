// K1274・K1291（kaito 12/21「日本地図を用いて、実際にリアルな地図の中から選べるように。どこで行われたものなのか示し、全て地図に落とし込む。
//   戦いの映像やステージのドローンで撮ったようなシーン。プルダウンで徳川・毛利・島津など地図の部分を変えられるように」）
//   戦を選ぶ画面（hub.js pickScreen）の上に、日本地図の選び場を重ねる。点を押すと右の札にその戦の絵（ゆっくり流れる空撮のような動き）・年・場所・両軍。
//   ［この戦を選ぶ］は今の札を押したのと同じ（錠・買う・支度の流れは今のまま）。［一覧］で今の並びへ。?k1274=0 で前（地図を出さない）
import { PROVINCES, MAP_SCENARIOS } from './japan_data.js';
import { monMark, hasMon } from './textures.js';
import { SPOTS, point, provinceShapes } from './campaign_map.js';
import { GRID } from './japan_data.js';
import { drawBlurred, drawImageColored } from './canvas_filter.js';
const K1303 = !/[?&]k1303=0/.test(location.search);
import { sfx } from './audio.js';
import { isEn as isEnTag, tr as trTag } from './i18n.js';   // F91 K516：地図の上の戦の名の札（canvas）が英語の時も日本語のままだった＝英語の時だけ辞書で引く
// 12/24 F61 ?f61hit=1（既定は切・日英とも・画は一画素も変えない）：丸（.k74-dot）の当たりを「いちばん近い丸の 44×44」に。
//   丸の見た目は 34〜42px だが ::after（inset -6px）で 46px 前後の当たりは既にある。足りないのは ①隣の丸と当たりが重なる所（大きい選び中の丸 z-index:2 が
//   隣の近い丸の点を取る）②丸の間の隙間（canvas に落ちる）。押された点（clientX/Y）からいちばん近い丸（中心が 22px 以内）を選び、その丸へ渡す。
const F61HIT = typeof location !== 'undefined' && /[?&]f61hit=1/.test(location.search);
function f61HitBind(root) {
  if (!F61HIT || root.__f61hit) return; root.__f61hit = true;
  let busy = false;
  root.addEventListener('click', (e) => {
    if (busy) return;
    const tg = e.target;
    const t = tg && tg.closest ? tg.closest('.k74-dot') : null;
    if (!t && !(tg && (tg.tagName === 'CANVAS' || tg.classList.contains('k74-dots') || tg.classList.contains('k74-map')))) return;   // 脇の釦（戻る・一覧・選ぶ）は取らない
    let near = null, nd = 1e9;
    for (const b of root.querySelectorAll('.k74-dot')) {
      const q = b.getBoundingClientRect(); const dx = e.clientX - (q.left + q.width / 2), dy = e.clientY - (q.top + q.height / 2); const d = Math.hypot(dx, dy);
      if (d < nd) { nd = d; near = { b, dx, dy }; }
    }
    if (!near || Math.abs(near.dx) > 22 || Math.abs(near.dy) > 22) return;   // 44×44 の外はそのまま
    if (t === near.b) return;
    e.stopImmediatePropagation(); e.preventDefault();
    busy = true; try { near.b.click(); } finally { busy = false; }
  }, true);
}
// K1426 追記（kaito 12/24「寄ると鮮明に街や海が見えるように、信長の野望を参考に」）：下絵を実の標高の立体の地に（src/k1426_bmap.js）。指や輪で寄れて、寄せ切るとその場所の景色へ降りる。
//   ?try=1 の端末だけ・?k1426=0 で前。素材が読めない時は前の平らな地図のまま
const K1426 = typeof window !== 'undefined' && !!window.__k71off && !window.__k71off('k1426');

// K1387（kaito 12/23「二枚目みたいにリアルにしてほしい、実際に上から見下ろしている感じで」）：平たい緑の国の形をやめ、実の標高から焼いた
//   起伏の絵（assets/map3d/relief_ll.webp・tools は scratch の mk.py と同じ式：relief.webp を緯経度へ並べ直し、田畑・森・岩・雪の色と北西の光の陰）を海岸の形で切り抜いて貼る。
//   海は深い青、浅い所は明るく。?k1387=0 で前
const K1403 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1403') : /[?&]k1403=0/.test(location.search));
// K1403（kaito 12/23「全部参考にして」の家紋）：国の名の上に、その年代にいちばん石高を持つ家の家紋を置く。持ち主は japan_data.js の
//   MAP_SCENARIOS（出ている戦の年の真ん中に近い年代）、紋の絵は textures.js の在り物だけ。?k1403mon=1 の時だけ（既定は切・前のまま）
const K1403MON = typeof location !== 'undefined' && /[?&]k1403mon=1(&|$)/.test(location.search);
const KAMON = { 徳川家: 'tokugawa', 織田家: 'oda', 武田家: 'takeda', 今川家: 'imagawa', 斎藤家: 'saito', 北条家: 'hojo', 上杉家: 'uesugi', 毛利家: 'mori', 島津家: 'shimazu',
  伊達家: 'date', 真田家: 'sanada', 豊臣家: 'toyotomi', 石田家: 'ishida', 浅井家: 'azai', 朝倉家: 'asakura', 長宗我部家: 'chosokabe', 大友家: 'otomo', 佐竹家: 'satake', 前田家: 'maeda', 三好家: 'miyoshi', 黒田家: 'kuroda' };
let kamonCh = null, kamonNow = null;
const ownerCache = new Map();
// 紋は一度だけ小さな絵に焼いて使い回す（地図は指で動かす間は毎コマ描くので、毎コマは貼るだけ）
const monCache = new Map();
function monBadge(kind) {
  let c = monCache.get(kind); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 44; const g = c.getContext('2d');
  g.beginPath(); g.arc(22, 22, 21, 0, Math.PI * 2); g.fillStyle = '#f4efe3'; g.fill(); monMark(g, kind, 22, 22, 17, '#f4efe3');
  monCache.set(kind, c); return c;
}
const MON_AT = [[0, -26], [0, 0], [0, 24], [28, 0], [-28, 0], [30, -24], [-30, -24], [30, 24], [-30, 24]];   // 置く所の試し順（配列は作り直さない）
let idByName = null;
const provId = (n) => (idByName || (idByName = new Map(PROVINCES.map((p) => [p.name, p.id])))).get(n);
function kuniKamon(year) {
  const sc = Object.values(MAP_SCENARIOS).reduce((a, b) => (Math.abs(b.y - year) < Math.abs(a.y - year) ? b : a));
  let m = ownerCache.get(sc); if (m) return m;
  const sum = new Map();
  for (const c of Object.values(sc.castles)) { const k = sum.get(c.prov) || sum.set(c.prov, new Map()).get(c.prov); k.set(c.clan, (k.get(c.clan) || 0) + (c.koku || 0)); }
  m = new Map();
  for (const [prov, k] of sum) { const [clan] = [...k].sort((a, b) => b[1] - a[1])[0]; const kind = KAMON[sc.clans[clan]?.name]; if (kind && hasMon(kind)) m.set(prov, kind); }
  ownerCache.set(sc, m); return m;
}
const K1387 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1387') : /[?&]k1387=0/.test(location.search));
let RIMG = null; const RIMG_P = K1387 && typeof Image !== 'undefined' ? new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { RIMG = im; res(im); }; im.onerror = () => { im.onerror = () => res(null); import('./asset_relief_e.js').then((m) => { im.src = m.RELIEF_LL_E; }, () => res(null)); }; im.src = new URL('../assets/map3d/relief_ll.webp', import.meta.url).href; }) : Promise.resolve(null);   // K1932：絵がアプリの包みに無い時は src の控え（asset_relief_e.js）を出す（読めた時は読まない）
export const K1274 = typeof location === 'undefined' || !/[?&]k1274=0/.test(location.search);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 場所の字に国の名が無い戦（豊臣・徳川の編ほか）
const KUNI = {
  t01_yamazaki: '山城', t02_shizugatake: '近江', t05_ichinomiya: '阿波', t06_hetsugi: '豊後', t07_ganjaku: '豊前', t09_yamanaka: '伊豆', t11_hachioji: '武蔵',
  k01_fushimi: '山城', k03_gifu: '美濃', k04_kuisegawa: '美濃', k05_ueda: '信濃', k06_sekigahara: '美濃', k08_osaka_kizu: '摂津', k09_imafuku: '摂津',
  k10_shigino: '摂津', k11_sanadamaru: '摂津', k13_domyoji: '河内', k14_yao_wakae: '河内', k15_tennoji_okayama: '摂津', k16_secret: '山城', x15_sanada: '摂津',
  e15_hasedo: '羽前', u15_hasedo: '羽前',
};
function spotOf(b) {
  if (SPOTS[b.id]) return SPOTS[b.id];
  const pl = String(b.place || ''), k = KUNI[b.id];
  const p = (k && PROVINCES.find((q) => q.name === k)) || PROVINCES.find((q) => pl.startsWith(q.name)) || PROVINCES.find((q) => pl.includes(q.name))
    || (/出羽/.test(pl) && PROVINCES.find((q) => q.name === '羽前')) || (/京/.test(pl) && PROVINCES.find((q) => q.name === '山城')) || (/大坂/.test(pl) && PROVINCES.find((q) => q.name === '摂津'));
  return p ? [p.c, p.r] : null;
}
const CSS = `<style id="k1274-css">
.k74{position:fixed;inset:0;z-index:60;background:var(--iro-sumi,#0b1114);color:var(--iro-washi,#efe6d2);display:flex;font:15px/1.45 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif}
.k74 *{box-sizing:border-box}.k74 button,.k74 select{font:inherit;color:inherit;min-height:44px;cursor:pointer}
.k74-map{position:relative;flex:1;min-width:0;overflow:hidden;touch-action:none}
.k74-map canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.k74-top{position:absolute;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));right:8px;display:flex;gap:8px;align-items:center;pointer-events:none}
.k74-top>*{pointer-events:auto}
.k74-top .k74-back{width:44px;border-radius:50%;border:2px solid var(--iro-washi-0,#f4efe3);background:var(--iro-sumi,#0d1420);font-size:18px;padding:0}
.k74-top select{background:rgba(var(--iro-sumi-2-c,20,26,30),0.8);border:1px solid var(--iro-kin,#c9a95a);border-radius:4px;padding:0 10px;font-size:16px;max-width:52vw}
.k74-top .k74-list{margin-left:auto;background:rgba(var(--iro-sumi-2-c,20,26,30),0.8);border:1px solid var(--iro-kin-4,#8a7350);border-radius:4px;padding:0 18px;font-size:max(22px,calc(22px * var(--text-scale,1)))}
.k74-dot{position:absolute;transform:translate(-50%,-50%);width:34px;height:34px;min-height:34px!important;border-radius:50%;border:2px solid var(--iro-washi-0,#f4efe3);background:var(--iro-shu-4,#8a1f17);color:var(--iro-washi-0,#fff);font-size:13px;font-weight:700;display:grid;place-items:center;padding:0;box-shadow:0 2px 6px #000c}
.k74-dot::after{content:"";position:absolute;inset:-6px;border-radius:50%}
.k74-dot.done{background:var(--iro-kin-4,#a57b25)}.k74-dot.lock{background:var(--iro-sumi-5,#4a4a4a);color:var(--iro-washi-3,#bbb);border-color:var(--iro-washi-4,#999)}
.k74-dot.on{width:42px;height:42px;background:var(--iro-shu,#d23a28);border-color:var(--iro-kin-1,#fff3ba);z-index:2;box-shadow:0 0 0 4px rgba(var(--iro-kin-1-c,255,243,186),0.333),0 2px 8px #000}
.k74-dot.next:not(.on){animation:k74p 1.6s ease-in-out infinite}
@keyframes k74p{50%{box-shadow:0 0 0 7px rgba(var(--iro-kin-1-c,255,243,186),0.267),0 2px 6px #000c}}
body.rm .k74-dot.next{animation:none}
.k74-side{flex:none;width:min(320px,40vw);background:linear-gradient(var(--iro-sumi,#1a1510),var(--iro-sumi-0,#0d0b08));border-left:1px solid var(--iro-kin-5,#5a4a32);display:flex;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) 10px;gap:6px;overflow-y:auto}
.k74-art{position:relative;aspect-ratio:16/9;overflow:hidden;border:1px solid var(--iro-kin-4,#8a7350);flex:none;background:#000}
.k74-art img{position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;animation:k74d 14s ease-in-out infinite alternate}
@keyframes k74d{from{transform:scale(1) translate(-3%,2%)}to{transform:scale(1.14) translate(3%,-2%)}}
body.rm .k74-art img{animation:none}
.k74-art .k74-lk{position:absolute;inset:0;display:grid;place-items:center;background:#0008;font-size:30px}
.k74-nm{font-size:19px;font-weight:700;margin:2px 0 0;color:var(--iro-washi-0,#f4efe3)}
.k74-sub{font-size:13.5px;color:var(--iro-washi-2,#cbbd9c)}
.k74-h{color:var(--iro-washi,#e6dcc3);font-size:13.5px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.k74-go{margin-top:auto;min-height:52px!important;background:var(--iro-shu-4,#8a1f17);border:1px solid var(--iro-kin-2,#e8c77a);border-radius:4px;font-size:17px;font-weight:700;flex:none}
.k74-go[aria-disabled=true]{background:var(--iro-sumi-4,#3a3a3a);border-color:var(--iro-washi-5,#777)}
@media (max-height:430px){.k74-side{width:min(270px,38vw)}.k74-nm{font-size:17px}}
.k74.k1423 .k74-dot{width:30px;height:30px;min-height:30px!important;border:0;border-radius:0;background:none;box-shadow:none;animation:none;color:var(--iro-kin-2,#f3d68a);filter:drop-shadow(0 1px 2px #000) drop-shadow(0 0 3px #000c)}
.k74.k1423 .k74-dot svg{width:100%;height:100%;display:block}
.k74.k1423 .k74-dot::after{inset:-8px;border-radius:0}
.k74.k1423 .k74-dot.done{color:var(--iro-kin,#c9a24a);opacity:.85}.k74.k1423 .k74-dot.lock{color:var(--iro-washi-4,#9a948a);opacity:.7}
.k74.k1423 .k74-dot.on{width:42px;height:42px;color:var(--iro-kin-1,#fff3b0);filter:drop-shadow(0 0 6px var(--iro-kin-2,#f3d68a)) drop-shadow(0 1px 2px #000)}
.k74.k1423 .k74-dot.next:not(.on){animation:k1423p 1.6s ease-in-out infinite}
/* テスターA の A20（12/25）：剣の印が 30px で、京の周りは重なって指で選べなかった。44px・間 46px（?try=1・?k1444a20=0 で前） */
.k74.k1423.k1444a20 .k74-dot{width:44px;height:44px;min-height:44px!important;padding:6px}
.k74.k1423.k1444a20 .k74-dot::after{inset:-1px}
.k74.k1423.k1444a20 .k74-dot.on{width:50px;height:50px;padding:4px}
@keyframes k1423p{50%{transform:translate(-50%,-50%) scale(1.18)}}
body.rm .k74.k1423 .k74-dot.next{animation:none}
</style>`;
// K1423（kaito 12/24「地図上の赤い丸は無くしてほしい」）：戦の印を赤い番号の丸から、丸の無い金の交えた刀の印へ。選んだ戦は大きく光る。?k1423=0 で前
const K1423 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1423') : /[?&]k1423=0/.test(location.search));
// K1886 甲6：端の矢印の数（画面の外の戦の数）は意味が伝わらないので、他の印と同じ交えた刀にする。?k1886y=0 で前の数
const K1886Y = !/[?&]k1886y=0(&|$)/.test(globalThis.location?.search || '');
const SWORDS = '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M6 6 L23 23" stroke-width="3"/><path d="M26 6 L9 23" stroke-width="3"/><path d="M20 26 L26 20" stroke-width="3.4"/><path d="M6 20 L12 26" stroke-width="3.4"/><path d="M24 24 L28 28 M8 24 L4 28" stroke-width="3"/></g></svg>';
const A20 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1444a20') : true), GAP = A20 ? 46 : 40;
// K1492（kaito 12/25「とりあえず優先で地図上で戦いが選べるようにしたい」）：その編の戦を全部、本当の場所に印と戦の名で置く（済＝くすんだ印・次＝光る印・まだ＝薄い印）。
//   印を押すとそこへ寄り、右の札がその戦になる。開いた時・編を変えた時は次の戦へ寄る（前は編の全部が入る所まで引くので、島津家編は泗川（朝鮮）と関ヶ原の真ん中＝備前・美作が映っていた）。?k1492=0 で前
// K1493（kaito 12/25「自由自在にマップでどこへでもいけるようにしたい」）：全国まで引ける・回せる（k1426_bmap.js の free）・よその編の戦の印も小さく出し、押せばその編へ移る。?k1493=0 で前。どちらも ?try=1 の端末だけ
const K1492 = K1426 && !window.__k71off('k1492'), K1493 = K1426 && !window.__k71off('k1493');
const SW2 = SWORDS.replace('<g ', '<g stroke="#120d06" fill="none" stroke-linecap="round" class="k92u"><path d="M6 6 L23 23 M26 6 L9 23 M20 26 L26 20 M6 20 L12 26 M24 24 L28 28 M8 24 L4 28" stroke-width="7"/></g><g ');
const CSS2 = `<style id="k1492-css">
.k74.k1492 .k74-dot{filter:none!important;color:#f3d68a;opacity:1}
.k74.k1492 .k74-dot.done{color:#a8926a;opacity:.85}
.k74.k1492 .k74-dot.yet{color:#fff;opacity:.62}
.k74.k1492 .k74-dot.next{color:#ffe28a;z-index:1}
.k74.k1492 .k74-dot.next::before,.k74.k1492 .k74-dot.on::before{content:"";position:absolute;inset:-9px;border-radius:50%;background:radial-gradient(#ffe9a0cc,#ffc84a55 45%,#ffc84a00 70%);z-index:-1}
.k74.k1492 .k74-dot.on{color:#fffbe6;opacity:1;z-index:3}
.k74.k1492 .k74-dot.oth{padding:13px;opacity:.75}
.k74.k1492 .k74-dot.oth.yet{opacity:.55}
</style>`;
// K1515（kaito 12/25「地図開いても戦いマークが消えてる、一つしかないから、他も出てくるようにして」）：K1492 は開いた時に次の戦へ寄るので、その編のほかの戦が画面の外だった
//   （島津家編は関ヶ原の一つだけ・ほかは九州と朝鮮）。開いた時・編を変えた時は編の戦が全部入る所まで引き、引いても印は間引かない。
//   印は形と色で分ける：済＝旗・次＝赤い丸に交えた刀・まだ＝交えた刀だけ。?k1515=0 で前（?try=1 の端末だけ）
const K1515 = K1492 && !window.__k71off('k1515');
// 12/28 あいみ「それぞれの編を押してもズームされない」
//   数：編を選んだ後の眺めの高さ＝織田 21・豊臣 40・島津 39・伊達 52・長宗我部 52（小さいほど寄り。寄るどころか引いていた）。戦の名は選んだ一つだけ。
//   根：離れた一、二戦（泗川・関ヶ原など）まで全部入れようとして、全国まで引く。皆が通る pins4 の寄せ方一か所で直す。
//   直し：編の戦の集まる所へ、いったん引いてから寄る。外れた戦（多くて四つに一つ）は消さず、K1515 の端の矢印と数で示し、押せば全部入る所へ引く。戦の名も空いている所へ全部出す。?k1228zoom=0 で前
const ZOOM28 = K1515 && !/[?&]k1228zoom=0(&|$)/.test(location.search);
function core(P, asp) {
  const size = (Q) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of Q) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return Math.max((b - a) / asp, d - c, 1.5); };
  let Q = P.slice(), best = Q, bs = size(Q); const least = Math.ceil(P.length * 0.75);
  for (let n = 1; Q.length > least; n++) {   // 外すと一番狭まる一つを順に外し、外した数の分だけ割り引いて一番良い所で止める
    let k = -1, m = 1e9; for (let i = 0; i < Q.length; i++) { const v = size(Q.filter((_, j) => j !== i)); if (v < m) { m = v; k = i; } }
    Q = Q.filter((_, j) => j !== k); const sc = m * 1.06 ** n; if (sc < bs) { bs = sc; best = Q; }
  }
  return best;
}
const svg = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`, BLADES = 'M6 6 L23 23 M26 6 L9 23 M20 26 L26 20 M6 20 L12 26 M24 24 L28 28 M8 24 L4 28';
const M15 = {
  done: svg('<path d="M9 29 V4 H27 L22 10.5 L27 17 H9" fill="currentColor" stroke="#120d06" stroke-width="2.4" stroke-linejoin="round"/><path d="M9 4 V29" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  next: svg(`<circle cx="16" cy="16" r="14.5" fill="#a3231a" stroke="#ffe28a" stroke-width="2.6"/><g transform="translate(16 16) scale(.66) translate(-16 -16)" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"><path d="${BLADES}"/></g>`),
  yet: svg(`<g fill="none" stroke-linecap="round"><path d="${BLADES}" stroke="#120d06" stroke-width="7"/><path d="${BLADES}" stroke="currentColor" stroke-width="3.2"/></g>`),
};
const CSS3 = `<style id="k1515-css">
.k74.k1515 .k74-dot.done{color:#d8b45a;opacity:1}
.k74.k1515 .k74-dot.next{color:#fff3c4}
.k74.k1515 .k74-dot.yet{color:#f4efe3;opacity:.95}
.k74.k1515 .k74-dot.on{width:64px;height:64px;padding:9px;opacity:1;background:#b3201a;border:3px solid #ffe28a;border-radius:50%;box-shadow:0 0 0 5px #ffe28a55,0 0 18px 8px #ffc84a66}
.k74.k1515 .k74-dot.on::before{display:none}
.k74.k1515 .k74-dot.next.on{padding:0;border:0}
.k74.k1515 .k74-dot.done.on{color:#ffe08a}
.k74.k1515 .k74-dot.yet.on{color:#fff3b0}
.k74.k1515 .k74-dot:not(.oth):not(.on)::after{inset:-7px}   /* K1843：指の当たりを 42px → 44px（見た目は同じ） */
.k74.k1515 .k74-dot.oth,.k74.k1515 .k74-dot.oth.yet{width:44px;height:44px;padding:14px;opacity:.45}
.k74.k1515 .k74-arr{position:absolute;transform:translate(-50%,-50%);width:96px;height:96px;min-height:96px;padding:0;border:0;background:none;z-index:4}
.k74.k1515 .k74-arr svg{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 1px 3px #000)}
.k74.k1515 .k74-arr b{position:absolute;inset:0;display:grid;place-items:center;font-size:30px;color:#fff3c4}
.k74.k1515 .k74-arr b svg{position:static;width:40px;height:40px;filter:none}
</style>`;
// K1886 甲6（試し遊び 12/30・長「初めての人でもどの戦も選べて、どれが次か分からない」）：先の戦も次の戦と同じ赤い丸に白い刀だったので、27 の印が皆「今」に見えた。
//   次の戦は後ろに金の光（ゆっくり脈打つ・大きさは下の K1860）、先の戦は小さく薄く。選べるのは今のまま・押す所は 44px のまま・字は足さない。?k1886=0 で前
const K1886 = K1515 && !/[?&]k1886=0(&|$)/.test(location.search);
// 城攻めの城の印（丙7）：種ごとの形。赤い丸の中に白で、次に勧める城だけ金の丸
const YAGURA = '<path d="M16 5.5 L22.5 10.5 H9.5 Z M11.5 11.5 H20.5 V15 H11.5 Z"/>', S6 = {
  yama: '<path d="M16 5 L21 9 H11 Z M13 10 H19 V13 H13 Z M12.5 14.5 H19.5 L26.5 26 H5.5 Z"/>',
  hira: YAGURA + '<path d="M7 15.8 H25 L23.5 19 H8.5 Z M10 20 H22 L25 26 H7 Z"/>',
  mizu: YAGURA + '<path d="M9 16 H23 V19 H9 Z"/><path d="M5.5 22.2 q2.6 -2.4 5.2 0 t5.2 0 t5.2 0 t5.2 0 M7.5 26 q2.1 -2 4.2 0 t4.2 0 t4.2 0 t4.2 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  toride: '<path d="M7 25 V11 L9 8 L11 11 V25 Z M14 25 V11 L16 8 L18 11 V25 Z M21 25 V11 L23 8 L25 11 V25 Z M5 14 H27 V16.4 H5 Z M5 20 H27 V22.4 H5 Z"/>',
};
const shiro6 = (k, next) => svg(next ? `<circle cx="16" cy="16" r="14.5" fill="#a3231a" stroke="#ffe28a" stroke-width="2.6"/><g transform="translate(16 16) scale(.74) translate(-16 -15.6)" fill="currentColor">${S6[k]}</g>` : `<g transform="translate(16 16) scale(1.12) translate(-16 -15.6)" fill="currentColor">${S6[k]}</g>`);
const CSS7 = `<style id="k1886-css">
.k74.k1886 .k74-dot.yet:not(.on):not(.shiro){opacity:.5}
.k74.k1886 .k74-dot.yet:not(.on):not(.oth):not(.shiro) svg{transform:scale(.72);filter:grayscale(.75)}
.k74.k1886 .k74-dot.next{z-index:2}
.k74.k1886 .k74-dot.next::before,.k74.k1886 .k74-dot.next.on::before{content:"";display:block;position:absolute;inset:-10px;pointer-events:none;border-radius:50%;background:radial-gradient(#fff0b0 30%,#ffd24ab0 52%,#ffc84a00 71%);z-index:-1;animation:k1886p 1.8s ease-in-out infinite}
@keyframes k1886p{50%{transform:scale(1.22);opacity:.7}}
@media (prefers-reduced-motion:reduce){.k74.k1886 .k74-dot.next::before{animation:none!important}}body.rm .k74.k1886 .k74-dot.next::before{animation:none!important}
</style>`;
// K1547（kaito 12/26「このプルダウンもっとめだたせて」）：左上の編の箱が地図に溶けて気づかれない。一覧で選ばれた札と同じ金の縁・明るい太い 18px の字・大きい金の下向きの印・高さ 48px。
//   ?try=1 の端末だけ・?k1547=0 で前。#screen の select の字の大きさ（screens.css の !important）より勝たせる
const K1547 = typeof window !== 'undefined' && !!window.__k71off && !window.__k71off('k1547');
const CSS4 = `<style id="k1547-css">
:is(#screen,body) .k74.k1547 .k74-top select{-webkit-appearance:none;appearance:none;min-height:48px;min-width:160px;padding:0 46px 0 16px;font-size:max(18px,calc(18px * var(--text-scale,1)))!important;font-weight:700;color:#fff6e0;text-overflow:ellipsis;border:2px solid #f3d68a;border-radius:4px;box-shadow:0 0 0 3px #0d0805,0 4px 14px #000c;
background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M4 8l8 8 8-8' fill='none' stroke='%23f3d68a' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 12px center/24px 24px,linear-gradient(#4a2a16,#1a110a)}
</style>`;
// K1524（kaito 12/25「右の戦いの写真を映像にして欲しいのと、もっとみやすいように」・写真 docs/kaito_refs_all/k1524_chizu_douga_1225.webp）：
//   右の札の絵をその戦の動画（K1478 の ikusa_mov。音なし・繰り返し・出ている一本だけ。札を替えた・閉じた時は止めて外す。無い戦は今の絵）に。
//   札を広げ、絵は幅いっぱいで空いた高さを全部使い、字を大きく、［この戦を選ぶ］まで一目で。?try=1 の裏・?k1524=0 で前
const K1524 = typeof window !== 'undefined' && !!window.__k71off && !window.__k71off('k1524');
const CSS5 = `<style id="k1524-css">
.k74.k1524 .k74-side{--w:clamp(360px,32vw,540px);width:calc(var(--w) + env(safe-area-inset-right,0px));justify-content:center;gap:10px;padding-left:12px}
.k74.k1524 .k74-art{aspect-ratio:auto;flex:1 1 0;min-height:120px;max-height:var(--w)}
.k74.k1524 .k74-art .k74-lk{z-index:1}
.k74.k1524 .k74-nm{font-size:30px;line-height:1.3;margin:4px 0 0}
.k74.k1524 .k74-meta{display:flex;flex-wrap:wrap;column-gap:16px;font-size:18px;color:#e3cf9f}
.k74.k1524 .k74-h{font-size:18px;line-height:1.7;color:#f4ecd8;flex:none;-webkit-line-clamp:6}
.k74.k1524 .k74-h:empty{display:none}
${/[?&]k1886t=0(&|$)/.test(globalThis.location?.search || '') ? '' : `/* K1886：説明の文は後から届く。その間も 3 行分の場所を取り、「この戦を選ぶ」が下へずれないようにする（背の高い画面） */
@media (min-height:700px){.k74.k1524 .k74-h{min-height:5.1em}.k74.k1524 .k74-h:empty{display:block}}`}
.k74.k1524 .k74-go{margin-top:6px;min-height:60px!important;font-size:20px}
@media (max-height:500px){
.k74.k1524 .k74-side{--w:min(42vw,360px);gap:5px;padding-left:10px}
.k74.k1524 .k74-nm{font-size:22px;margin:1px 0 0}
.k74.k1524 .k74-meta{font-size:15px}
.k74.k1524 .k74-h{font-size:15px;line-height:1.5;-webkit-line-clamp:5}
.k74.k1524 .k74-go{margin-top:2px;min-height:52px!important;font-size:18px}
}
</style>`;
// K1860 の Y13・Y14（aimi 12/30「やりづらい・見にくい」）：押せる所は 44px 以上（見える丸は小さく）・次に行く戦だけ大きく光らせ、勝った戦は色を落とす・
//   画面の外の戦の矢印は小さく薄くして印に重ならない所へ・選んだ戦の名は印の横へ。字は増やさない。?k1860m=0 で前
// K1423b（1/02 雲L2）：K1515 が足した赤い丸（選んだ戦・画面の外を指す端の印）を外し、K1423 の「丸の無い金の刀」に戻す。?k1423b=1 の時だけ（既定は切）
const K1423B = K1423 && typeof location !== 'undefined' && /[?&]k1423b=1(&|$)/.test(location.search);
const K1860 = K1515 && !/[?&]k1860m=0(&|$)/.test(location.search);
// K1916：押せる所は四角（44px）なのに印は中心の距離（丸）で離していたので、斜めに並ぶと重なった。四角で離し、名札も印の四角を避ける。?k1916k=0 で前
const K1916K = K1860 && !/[?&]k1916k=0(&|$)/.test(location.search);
const CSS6 = `<style id="k1860-css">
.k74.k1860 .k74-dot{width:44px;height:44px;min-height:44px!important;padding:3px;border:7px solid transparent;background-clip:padding-box;box-shadow:none;filter:drop-shadow(0 0 1.5px #fff6dc) drop-shadow(0 1px 3px #000c)}
.k74.k1860 .k74-dot::after{inset:-7px}
.k74.k1860 .k74-dot.done{background-color:#4a4034;color:#b9a678;opacity:.72;filter:drop-shadow(0 1px 2px #000c)}
.k74.k1860 .k74-dot.next:not(.on){width:56px;height:56px;min-height:56px!important;padding:0;border-width:4px;animation:k74p 1.6s ease-in-out infinite;border-radius:50%}
.k74.k1860 .k74-dot.on{width:56px;height:56px;min-height:56px!important;padding:6px;border:3px solid #ffe28a}
.k74.k1860 .k74-dot.next.on{padding:0;border:3px solid #ffe28a}
.k74.k1860 .k74-dot.oth,.k74.k1860 .k74-dot.oth.yet{width:44px;height:44px;min-height:44px!important;padding:5px;border:9px solid transparent}
.k74.k1860 .k74-arr{width:48px;height:48px;min-height:48px!important;opacity:.82}
.k74.k1860 .k74-arr b{font-size:16px}
body.rm .k74.k1860 .k74-dot.next{animation:none}
.k74.k1860.k1423b .k74-dot.on,.k74.k1860.k1423b .k74-dot.next.on,.k74.k1515.k1423b .k74-dot.on{background:none;border:0;border-radius:0;box-shadow:none;padding:0;color:#fff3b0;filter:drop-shadow(0 0 6px #f3d68a) drop-shadow(0 1px 2px #000)}
</style>`;
// rows：hub の pickRows の並び。chapters：[{name,from,to}]。pick(r)：その札を押したのと同じ
let ALL = null;
// K1831（kaito 12/29「カーソル当てるといくさのサムネが出るように」）：戦の印にカーソルを乗せると、その戦の絵を印の上（上が狭ければ下）に出す。字は足さない。
//   指（touch）では出さない＝押した時の右の札が同じ絵を出す。押す所は塞がない（pointer-events:none）。?k1831=0 で前
const K1831 = typeof location === 'undefined' || !/[?&]k1831=0(&|$)/.test(location.search);
// K1916：名札の置き場を印の上下左右の空きから探す（近い順・印の四角のすぐ外まで）。どの印の四角にも、ほかの名札にも掛からない所だけ。名札の高さは 21px（Y-15〜Y+6）
const K1916SP = (() => { const a = []; for (const f of [0, .25, -.25, .5, -.5, .75, -.75, 1, -1]) for (const e of [11, -11, 17, -17, 23, -23, 29, -29, 'm', 'n', 'o']) { const side = typeof e === 'string'; if (side && Math.abs(f) < 1) continue; a.push([f, e, Math.abs(f) * 2 + (side ? (e === 'm' ? 0 : 1) : (Math.abs(e) - 11) / 6 + (e < 0 ? .2 : 0))]); } return a.sort((x, y) => x[2] - y[2]); })();
function k1916spot(q, w, W, H, on, box, under) {
  const h = q.big ? 32 : 16;   // 見える丸の半分（44px の当たりは透明な縁 7px を含む。名札は画の上の字で押しを取らない）
  for (let a = 0; a < K1916SP.length; a++) {
    const f = K1916SP[a][0], e = K1916SP[a][1], X = q.X + f * (w + h + .5), Y = q.Y + 4.5 + (e === 'm' ? 0 : e === 'n' ? 12 : e === 'o' ? -12 : e > 0 ? h - 11 + e + .5 : -(h - 11) + e - .5);
    if (!(X - w > 4 && X + w < W - 4 && Y > 18 && Y < H - 6) || under(X - w, Y - 14) || under(X + w, Y - 14) || (Y < 76 && X - w < 242)) continue;   // 左上の編の箱（右端 約235px）の下には出さない
    let ok = true;
    for (let n = 0; ok && n < box.length; n++) if (Math.abs(box[n][0] - X) < box[n][2] + w + 1 && Math.abs(box[n][1] - Y) < 21.5) ok = false;
    for (let n = 0; ok && n < on.length; n++) { const p = on[n], k = p.big ? 32 : 16; if (Math.abs(p.X - X) < w + k && Math.abs(p.Y - Y + 4.5) < k + 10.5) ok = false; }
    if (ok) return [X, Y];
  }
  return null;
}
function k1831Peek(el, rowOf, thumb) {
  if (!K1831 || !thumb) return;
  const map = el.querySelector('.k74-map'), dots = el.querySelector('.k74-dots'); if (!map || !dots) return;
  const im = document.createElement('img'); im.className = 'k74-peek'; im.alt = ''; im.decoding = 'async'; im.hidden = true;
  im.style.cssText = 'position:absolute;z-index:6;width:min(240px,32%);aspect-ratio:16/9;object-fit:cover;border:2px solid #dcb24f;border-radius:6px;box-shadow:0 6px 18px #000c;background:#171410;pointer-events:none';
  map.appendChild(im);
  let on = null; const hide = () => { on = null; im.hidden = true; };
  const put = () => {
    if (!on || !on.isConnected || on.hidden) { hide(); return; }
    const m = map.getBoundingClientRect(), d = on.getBoundingClientRect(), w = im.offsetWidth, h = im.offsetHeight, x = d.left + d.width / 2 - m.left;
    im.style.left = Math.max(8, Math.min(m.width - w - 8, x - w / 2)) + 'px';
    const up = d.top - m.top - h - 10; im.style.top = (up > 8 ? up : Math.min(m.height - h - 8, d.bottom - m.top + 34)) + 'px';
  };
  im.onerror = hide; im.onload = put;
  dots.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('.k74-dot'); if (!b || b === on) return;
    const r = rowOf(b); if (!r) return; on = b; im.hidden = false; const u = thumb(r.b.thumb || r.b.id); if (im.src !== u) im.src = u; put();
  });
  dots.addEventListener('pointerout', (e) => { const b = e.target.closest?.('.k74-dot'); if (b && !b.contains(e.relatedTarget)) hide(); });
  map.addEventListener('pointerdown', hide); map.addEventListener('wheel', hide, { passive: true });
}
export function openBattleMap({ rows, chapters, recommended, onPick, onList, onBack, detail, mount = document.body, VS = () => '', thumb, nameOf, yearOf, shiro = null }) {
  if (!document.getElementById('k1274-css')) document.head.insertAdjacentHTML('beforeend', (K1515 ? CSS + CSS2 + CSS3 : K1492 ? CSS + CSS2 : CSS) + (K1524 ? CSS5 : ''));
  // K1916：id『k1860-css』は戦の中の釦の CSS（hud_side_buttons.js）と同じで、そちらが先に入ると地図の直し（押せる丸 44px・端の矢印 48px）が一度も入らなかった。?k1916=0 で前
  const m1860 = /[?&]k1916=0(&|$)/.test(location.search) ? 'k1860-css' : 'k1860m-css';
  if (K1860 && !document.getElementById(m1860)) document.head.insertAdjacentHTML('beforeend', CSS6.replace('k1860-css', m1860));
  if (K1886 && !document.getElementById('k1886-css')) document.head.insertAdjacentHTML('beforeend', CSS7);
  if (K1547 && !document.getElementById('k1547-css')) document.head.insertAdjacentHTML('beforeend', CSS4);
  const chs = chapters.filter((c) => c.name && rows.slice(c.from, c.to).some((r) => spotOf(r.b)));
  let ch = shiro ? chs.length - 1 : Math.max(0, chs.findIndex((c) => recommended && recommended.k >= c.from && recommended.k < c.to));
  const el = document.createElement('div');
  el.className = (K1423 ? 'k74 k1423' : 'k74') + (A20 ? ' k1444a20' : '') + (K1492 ? ' k1492' : '') + (K1515 ? ' k1515' : '') + (K1547 ? ' k1547' : '') + (K1524 ? ' k1524' : '') + (K1423B ? ' k1423b' : '') + (K1860 ? ' k1860' : '') + (K1886 ? ' k1886' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '日本地図で戦を選ぶ');
  el.innerHTML = `<div class="k74-map"><canvas></canvas><div class="k74-dots"></div><div class="k74-top"><button type="button" class="k74-back" aria-label="ホームへ戻る">←</button><select aria-label="編を選ぶ">${chs.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('')}</select><button type="button" class="k74-list">一覧</button></div></div><aside class="k74-side"></aside>`;
  mount.appendChild(el);
  f61HitBind(el);
  k1831Peek(el, (d) => { const r = P3[+d.dataset.i]?.r; return r && r.siege == null ? r : null; }, thumb);   // K1843：城攻めの城には戦の絵が無い
  const cv = el.querySelector('canvas'), dots = el.querySelector('.k74-dots'), side = el.querySelector('.k74-side'), sel = el.querySelector('select');
  sel.value = String(ch);
  let cur = null, view = null;
  let bm = null, wait3 = K1426, gone = false, off = null, lastD = 0;
  let movEnd = null, movKey = '';   // K1524：札の動画（出ている一本だけ）
  const close = () => { gone = true; movEnd?.(); movEnd = null; el.remove(); window.removeEventListener('resize', draw); bm?.dispose(); bm = null; };
  el.querySelector('.k74-back').onclick = () => { close(); onBack?.(); };
  el.querySelector('.k74-list').onclick = () => { sfx('ui'); close(); onList?.(); };
  sel.onchange = () => { ch = +sel.value; sfx('ui'); cur = null; draw(); if (K1492) sel.blur(); };
  // その編の戦の位置（同じ国に重なる点は小さな輪に並べる）
  // K1515：国の名が無い所（朝鮮の泗川）は国の表では場所が出ず、印が落ちていた。立体の地図では緯経度の表から出す
  const spot = (b) => spotOf(b) || (K1515 && bm && BLL[b.id] ? [0, 0] : null);
  const placed = () => {
    const c = chs[ch]; const out = []; const byKey = new Map();
    for (const r of rows.slice(c.from, c.to)) {
      const s = spot(r.b); if (!s) continue;
      const key = Math.round(s[0] / 4) + ',' + Math.round(s[1] / 4);
      const n = byKey.get(key) || 0; byKey.set(key, n + 1);
      out.push({ r, s, n, key });
    }
    for (const o of out) { const tot = byKey.get(o.key); if (tot > 1) { const a = o.n / tot * Math.PI * 2; o.off = [Math.cos(a), Math.sin(a)]; } }
    return out;
  };
  // 立体の地図：札の位置を描くたびに当て直し、国の名と札の元の点を上の一枚（cv）に描く
  let P3 = [];
  const at3 = (o) => { const ll = BLL[o.r.b.id]; if (ll) { const [x, z] = bm.at(...ll); return { ...o, x, z }; } const [px, py] = point(...o.s), [x, z] = bm.at(px / .8, -py); return { ...o, x, z }; };
  // K1492：その編の印（P3 の頭から own 個）と、K1493 のよその編の印（その後ろ）
  const arrX = [], arrY = []; let arr = [], own = 0, nextR = null, oth = null, offD = 0, offB = 0;
  function pins4(fit) {
    const mine = placed().map(at3); own = mine.length;
    nextR = (mine.find((o) => o.r === (shiro && ch === chs.length - 1 ? shiro.focus : recommended)) || mine.find((o) => !o.r.won && o.r.state === 'next' && !o.r.pay) || mine.find((o) => !o.r.won) || mine[0])?.r || null;
    if (!oth) oth = K1493 ? chs.flatMap((c, i) => rows.slice(c.from, c.to).map((r) => ({ r, ch: i, s: spot(r.b) })).filter((o) => o.s).map(at3)) : [];
    P3 = mine.concat(oth.filter((o) => o.ch !== ch)); offD = 0;
    dots.innerHTML = P3.map((o, i) => { const st = o.r.won ? 'done' : o.r === nextR ? 'next' : 'yet'; return `<button type="button" class="k74-dot ${st}${i < own ? '' : ' oth'}${K1886 && o.r.kind ? ' shiro' : ''}" data-i="${i}" hidden aria-label="${esc(nameOf(o.r.b))}">${K1886 && o.r.kind && st !== 'done' ? shiro6(o.r.kind, st === 'next') : K1515 ? M15[K1423B && st === 'next' ? 'yet' : st] : SW2}</button>`; }).join('');
    for (const [i, b] of [...dots.children].entries()) { P3[i].el = b; b.onclick = () => tap4(P3[i]); }
    // K1515：寄って画面の外に出た編の印は、端の矢印（向き八つ）と数で。押すと編の全部が入る所まで引く
    if (K1515) arr = Array.from({ length: 8 }, () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'k74-arr'; b.hidden = true; b.innerHTML = K1423B ? '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M47 24 L37 16 V32 Z" fill="#f3d68a" stroke="#120d06" stroke-width="2"/></svg><b></b>' : '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M47 24 L33 11 V15 A15 15 0 1 0 33 33 V37 Z" fill="#8a1f17" stroke="#ffe28a" stroke-width="2"/></svg><b></b>'; if (K1886Y) b.lastChild.innerHTML = SWORDS; b.onclick = () => { sfx('ui'); bm.fit(mine.map((o) => [o.x, o.z]), false); }; dots.appendChild(b); return b; });
    if (!cur || !mine.some((o) => o.r === cur)) cur = nextR;
    const c = mine.find((o) => o.r === cur); if (shiro && fit && ch === chs.length - 1) bm.fit(shiro.view.map((p) => bm.at(...p)), fit === 2, true); else if (ZOOM28 && fit) bm.fit(core(mine.map((o) => [o.x, o.z]), Math.max(0.6, cv.clientWidth / Math.max(1, cv.clientHeight))), fit === 2, true); else if (fit === 2 || (K1515 && fit)) bm.fit(mine.map((o) => [o.x, o.z]), fit === 2); if (c && fit && !K1515) bm.go(c.x, c.z, 6);
    mark3();
  }
  function tap4(o) {
    sfx('ui'); const again = cur === o.r; cur = o.r;
    // K1886 乙②（aimi 12/30 の試し遊び）：よその家の薄い丸を押すと地図の編ごと替わって四国へ跳んだ。押した戦の札だけを出す（編は左上の箱で替える）。?k1886=0 で前
    if (o.ch != null && o.ch !== ch && /[?&]k1886=0(&|$)/.test(location.search)) { ch = o.ch; sel.value = String(ch); pins4(K1515 ? 1 : 0); P3.ch = ch; if (K1515) return; } else mark3();   // よその編の印：その編へ移る（K1515：移った編の全部が入る眺めへ）
    if (K1515 && !again) return;   // K1515：一度目は選ぶだけで眺めは動かさない（寄るのは、選んだ印をもう一度押すか、自分で寄せた時）
    bm.go(o.x, o.z, again && bm.cam.d < 4 ? 2 : Math.min(3.6, Math.max(2, bm.cam.d)));
  }
  // 印の離し方は地の上の並びから数える（画面の外の印も一緒に離すので、動かしても重ならない・跳ねない）
  function spread4(d, b) {
    offD = d; offB = b; const s = bm.px(d), ct = Math.cos(bm.tilt(d)), c = Math.cos(b), n = Math.sin(b);
    const V = P3.map((o, i) => { const X0 = (o.x * c - o.z * n) / s, Y0 = (o.x * n + o.z * c) * ct / s; return { X0, Y0, X: X0 + (i < own ? Math.cos(i * 2.4) * 2 : 0), Y: Y0 + (i < own ? Math.sin(i * 2.4) * 2 : 0) }; });
    const c0 = V[P3.findIndex((o) => o.r === cur)];
    const wide = !K1515 && d > 32;   // 全国まで引いた時は散らさず、本当の場所に重ならない分だけ（押すと寄って、残りも出る）
    for (let it = 0; !wide && it < 120; it++) { let hit = false; for (let i = 0; i < own; i++) for (let j = i + 1; j < own; j++) { const A = V[i], B = V[j], dx = B.X - A.X, dy = B.Y - A.Y; if (dx > 48 || dx < -48 || dy > 48 || dy < -48) continue; const q = Math.hypot(dx, dy) || .01; if (q < 48) { const m = (48 - q) / 2 / q, u = A === c0 ? 0 : B === c0 ? 2 : 1; A.X -= dx * m * u; A.Y -= dy * m * u; B.X += dx * m * (2 - u); B.Y += dy * m * (2 - u); hit = true; } } if (!hit) break; }
    const keep = wide ? [] : V.slice(0, own), od = V.map((v, i) => i); if (wide) { const pr = (i) => (P3[i].r === cur ? 0 : P3[i].r === nextR ? 1 : i < own ? 2 : 3); od.sort((a, b) => pr(a) - pr(b)); } else od.splice(0, own);
    for (const i of od) { const v = V[i]; if (keep.some((k) => Math.abs(k.X - v.X) < 46 && Math.abs(k.Y - v.Y) < 46)) v.no = true; else keep.push(v); }   // よその編は、空いている所だけ
    off = V.map((v) => [v.X - v.X0, v.Y - v.Y0, !!v.no]);
  }
  function pins3(fit) {
    if (K1492) { pins4(fit); return; }
    P3 = placed().map((o) => { const ll = BLL[o.r.b.id]; let x, z; if (ll) [x, z] = bm.at(...ll); else { const [px, py] = point(...o.s); [x, z] = bm.at(px / .8, -py); } return { ...o, x, z }; });
    off = null; dots.innerHTML = P3.map((o, i) => { const st = o.r.won ? 'done' : (o.r.state === 'lock' || o.r.pay) ? 'lock' : 'next'; return `<button type="button" class="k74-dot ${st}" data-i="${i}" aria-label="${esc(nameOf(o.r.b))}">${K1423 ? SWORDS : o.r.won ? '✓' : st === 'lock' ? '🔒' : (o.r.n ?? i) + 1}</button>`; }).join('');
    for (const [i, b] of [...dots.children].entries()) { P3[i].el = b; b.onclick = () => { sfx('ui'); const o = P3[i]; if (cur === o.r) bm.fly(o.x, o.z, 2.2); else { cur = o.r; mark3(); } }; }   // 選んだ戦をもう一度押すと、そこへ寄る
    if (!cur || !P3.some((o) => o.r === cur)) cur = (P3.find((o) => o.r === recommended) || P3.find((o) => o.r.state === 'next' && !o.r.won) || P3[0])?.r || null;
    if (fit) bm.fit(P3.map((o) => [o.x, o.z]), fit === 2); mark3(); bm.redraw();
  }
  function mark3() { if (K1492) offD = 0; for (const o of P3) o.el.classList.toggle('on', o.r === cur); drawSide(); bm.redraw(); }
  function frame3(project, { d, b: brg = 0 }) {
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), ctx = cv.getContext('2d'); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); off = null; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const Q = P3.map((o) => { const [X0, Y0, ok] = project(o.x, o.z); return { X0, Y0, on: ok && X0 > -30 && X0 < W + 30 && Y0 > -30 && Y0 < H + 30 }; });
    // 重なる札を離す：寄り具合が変わった時だけ数え直す（動かしている間は同じ離し方で付いて来る）
    if (K1492) { if (!offD || Math.abs(Math.log(d / offD)) > 0.03 || Math.abs(brg - offB) > 0.05) spread4(d, brg); }
    else if (!off || Math.abs(Math.log(d / lastD)) > 0.04) {
      lastD = d; const V = Q.map((q, i) => ({ X: q.X0 + Math.cos(i * 2.4) * 2, Y: q.Y0 + Math.sin(i * 2.4) * 2, on: q.on }));
      for (let it = 0; it < 80; it++) { let hit = false; for (let i = 0; i < V.length; i++) if (V[i].on) for (let j = i + 1; j < V.length; j++) if (V[j].on) { const A = V[i], B = V[j], dx = B.X - A.X, dy = B.Y - A.Y, q = Math.hypot(dx, dy) || .01; if (q < GAP) { const m = (GAP - q) / 2 / q; A.X -= dx * m; A.Y -= dy * m; B.X += dx * m; B.Y += dy * m; hit = true; } } if (!hit) break; }
      off = V.map((v, i) => [v.X - Q[i].X0, v.Y - Q[i].Y0]);
    }
    if (K1492) {   // 斜めに見る奥では間が詰まるので、見えている印だけ画面の上でもう一度 46px 離す。よその編の印は退く
      const V = []; for (let i = 0; i < Q.length; i++) { const q = Q[i]; q.X = q.X0 + off[i][0]; q.Y = q.Y0 + off[i][1]; if (q.on && !off[i][2]) V.push(i); }
      const mine = V.filter((i) => i < own), L = mine.map((i) => Q[i]);
      // K1515：場所が画面に有る戦の印は、端や上の釦の下へ押し出されたら中へ戻して離し直す（一つも消さない）
      const ci = K1515 ? mine.find((i) => P3[i].r === cur) : null, cq = ci == null ? null : Q[ci], lw = cq ? nameOf(cur.b).length * 6.5 + 24 : 0;
      const big = (i) => P3[i].r === cur || P3[i].r === nextR;
      const hold = () => { let moved = false; for (const q of L) { if (!K1860 && cq && q !== cq && Math.abs(q.Y - cq.Y - 40) < 26 && Math.abs(q.X - cq.X) < lw - .5) { q.X = cq.X + (q.X < cq.X ? -lw : lw); moved = true; }   // 選んだ戦の名の場所（印の下）は空ける
        if (K1860 && cq && q !== cq) { const side = cq.X + 2 * lw + (K1916K ? 96 : 40) < W ? 1 : -1, dx = (q.X - cq.X) * side; if (dx > (K1916K ? 8 : 20) && dx < 2 * lw + 36 && Math.abs(q.Y - cq.Y) < 33.5) { q.Y = cq.Y + (q.Y < cq.Y ? -34 : 34); moved = true; } }   // K1860：名の場所（印の横）を空ける
        if (!(q.X0 > 0 && q.X0 < W && q.Y0 > 0 && q.Y0 < H)) continue; const X = Math.max(24, Math.min(W - 24, q.X)), Y = Math.max(X < 241 || X > W - 126 ? 92 : 24, Math.min(H - 24, q.Y)); if (X !== q.X || Y !== q.Y) { q.X = X; q.Y = Y; moved = true; } } return moved; };
      for (let it = 0, IT = K1515 ? 160 : 30; it < IT; it++) { let hit = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j], dx = B.X - A.X, dy = B.Y - A.Y; if (dx > 55 || dx < -55 || dy > 55 || dy < -55) continue; if (K1916K) { const n = (big(mine[i]) ? 32 : 22) + (big(mine[j]) ? 32 : 22) + .5, ox = n - Math.abs(dx), oy = n - Math.abs(dy); if (ox > 0 && oy > 0) { if (ox < oy) { const k = (ox / 2 + .1) * (dx < 0 ? -1 : 1); A.X -= k; B.X += k; } else { const k = (oy / 2 + .1) * (dy < 0 ? -1 : 1); A.Y -= k; B.Y += k; } hit = true; } continue; } const m = Math.hypot(dx, dy) || .01, need = K1860 && (big(mine[i]) || big(mine[j])) ? 51 : 46; if (m < need) { const k = (need + .2 - m) / 2 / m; A.X -= dx * k; A.Y -= dy * k; B.X += dx * k; B.Y += dy * k; hit = true; } } if (K1515 && hold()) hit = true; if (!hit) break; }
      const S = L.slice(); for (const i of V) if (i >= own) { const q = Q[i]; if (S.some((p) => Math.abs(p.X - q.X) < 44 && Math.abs(p.Y - q.Y) < 44)) q.on = false; else S.push(q); }
    }
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; const fs = clampN(13 + (12 - d) * 0.5, 13, 18); ctx.font = `600 ${fs}px "Noto Serif JP","Hiragino Mincho ProN",serif`;
    const under = (X, Y) => Y < 66 && (X < 215 || X > W - 100);   // 上の釦の下には、名も剣の印も出さない（地図を引けば出る）
    for (const [i, q] of Q.entries()) { if (!K1492) { q.X = q.X0 + off[i][0]; q.Y = q.Y0 + off[i][1]; } if (K1492) q.on = q.on && q.X > -16 && q.X < W + 16 && q.Y > -16 && q.Y < H + 16; else if (q.on && q.X0 > -4 && q.X0 < W + 4 && q.Y0 > 0 && q.Y0 < H + 4) { q.X = clampN(q.X, 20, W - 20); q.Y = clampN(q.Y, 20, H - 14); }   // 場所が見えている戦の印は、端で切らない
      if (under(q.X, q.Y - 6) || off[i][2]) q.on = false; if (P3[i].el.hidden === q.on) P3[i].el.hidden = !q.on; if (q.on) { P3[i].el.style.left = q.X.toFixed(1) + 'px'; P3[i].el.style.top = q.Y.toFixed(1) + 'px'; } }
    if (K1515) {
      const c = Math.cos(brg), n = Math.sin(brg), sum = arr.map(() => 0);
      for (let i = 0; i < own; i++) { const q = Q[i]; if (q.on || (q.X0 > 0 && q.X0 < W && q.Y0 > 0 && q.Y0 < H)) continue; const dx = P3[i].x - bm.cam.x, dz = P3[i].z - bm.cam.z; sum[(Math.round(Math.atan2(dx * n + dz * c, dx * c - dz * n) / (Math.PI / 4)) + 8) % 8]++; }
      for (const [k, b] of arr.entries()) { b.hidden = !sum[k]; if (!sum[k]) continue; const a = k * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a), t = Math.min((W / 2 - 52) / Math.max(1e-6, Math.abs(ux)), (H / 2 - 52) / Math.max(1e-6, Math.abs(uy)));
        let X = W / 2 + ux * t, Y = H / 2 + uy * t; if (Y < 116 && (X < 263 || X > W - 148)) Y = 116;
        if (K1860) {   // 縁に沿ってずらし、どの印にも重ならない所（無ければ一番遠い所）へ
          const e = 26, bx = Math.max(e, Math.min(W - e, W / 2 + ux * (t + 24))), by = Math.max(e, Math.min(H - e, H / 2 + uy * (t + 24))), sideX = Math.abs(bx - e) < 1 || Math.abs(bx - W + e) < 1;
          const free = (x, y) => {   // 一番近い印・矢印までの離れ（毎コマ呼ぶので配列は作らない）
            let m = 999; for (const q of Q) if (q.on) { const v = Math.max(Math.abs(q.X - x), Math.abs(q.Y - y)); if (v < m) m = v; }
            for (let a = 0; a < k; a++) if (!arr[a].hidden) { const v = Math.max(Math.abs(arrX[a] - x), Math.abs(arrY[a] - y)); if (v < m) m = v; }
            return m;
          };
          let best = null, bf = -1;
          for (let s = 0; s < 24 && bf < 50; s++) { const d = (s % 2 ? 1 : -1) * Math.ceil(s / 2) * 26, x = sideX ? bx : Math.max(e, Math.min(W - e, bx + d)), y = sideX ? Math.max(e, Math.min(H - e, by + d)) : by; if (y < 92 && (x < 266 || x > W - 150)) continue; const f = free(x, y); if (f > bf) { bf = f; best = [x, y]; } }
          if (bf < 46) {   // その縁に空きが無い（小さい画面）：四つの縁のうち、元の所に一番近い空きへ
            const P = []; for (let x = e; x <= W - e; x += 13) P.push([x, e], [x, H - e]); for (let y = e + 13; y < H - e; y += 13) P.push([e, y], [W - e, y]);
            let bd = 1e9; for (const [x, y] of P) { if (y < 92 && (x < 266 || x > W - 150)) continue; const dd = Math.hypot(x - bx, y - by); if (dd < bd && free(x, y) >= 46) { bd = dd; best = [x, y]; } }
          }
          if (best) { X = best[0]; Y = best[1]; } arrX[k] = X; arrY[k] = Y;
        }
        b.style.left = X.toFixed(0) + 'px'; b.style.top = Y.toFixed(0) + 'px'; b.firstChild.style.transform = `rotate(${k * 45}deg)`; if (!K1886Y) b.lastChild.textContent = sum[k]; b.setAttribute('aria-label', '画面の外の戦 ' + sum[k]); }
    }
    const box = []; if (ZOOM28) for (const b of arr) if (!b.hidden) { const X = parseFloat(b.style.left), Y = parseFloat(b.style.top); if (K1860) box.push([X, Y - 12, 26], [X, Y + 5, 26], [X, Y + 22, 26]); else box.push([X, Y - 22, 44], [X, Y, 44], [X, Y + 26, 44]); }   // 端の矢印の下に戦の名を書かない
    if (K1492) {   // 戦の名：選んだ戦・次の戦から、空いている所（印の下・上・右・左）へ。引いた時は、この二つだけ
      ctx.font = `700 13px "Noto Serif JP","Hiragino Mincho ProN",serif`; ctx.fillStyle = '#fff6dc'; const on = Q.filter((q) => q.on); if (K1916K) for (const [i, q] of Q.entries()) q.big = P3[i].r === cur || P3[i].r === nextR;
      // パソコンの大きい画面（pc_big.js の倍率 K）：名の置き場は K で割った座標で決め、K 倍で描く（重なりの決まりは同じ）
      const K = globalThis.__pcK || 1, Qk = K === 1 ? Q : Q.map((q) => ({ ...q, X: q.X / K, Y: q.Y / K })), onK = K === 1 ? on : Qk.filter((q) => q.on), Wk = W / K, Hk = H / K, underK = K === 1 ? under : (x, y) => under(x * K, y * K), n0 = box.length;
      if (K !== 1) { for (const b of box) { b[0] /= K; b[1] /= K; b[2] /= K; } ctx.save(); ctx.scale(K, K); }
      const ord = P3.map((o, i) => i).filter((i) => Q[i].on && (P3[i].r === cur || P3[i].r === nextR || (d < 14 && (i < own || d < 5)) || (ZOOM28 && i < own && d < 30))).sort((a, b) => (P3[b].r === cur) * 4 + (P3[b].r === nextR) * 2 + (b < own) - (P3[a].r === cur) * 4 - (P3[a].r === nextR) * 2 - (a < own));
      for (const i of ord) {
        const q = Qk[i], nm = isEnTag() ? trTag(nameOf(P3[i].r.b)) : nameOf(P3[i].r.b), w = ctx.measureText(nm).width / 2 + 6, main = P3[i].r === cur;
        const c = K1860 && main ? [[q.X + 32 + w, q.Y + 5], [q.X - 32 - w, q.Y + 5], [q.X, q.Y + 44], [q.X, q.Y - 33]] : [[q.X, q.Y + 38], [q.X, q.Y - 27], [q.X + 26 + w, q.Y + 5], [q.X - 26 - w, q.Y + 5]], ok = (K1916K ? k1916spot(q, w, Wk, Hk, onK, box, underK) : c.find(([X, Y]) => X - w > 4 && X + w < Wk - 4 && Y > 18 && Y < Hk - 6 && !underK(X - w, Y - 14) && !underK(X + w, Y - 14) && !box.some((b) => Math.abs(b[0] - X) < b[2] + w + 2 && Math.abs(b[1] - Y) < 22) && !on.some((p) => p !== q && Math.abs(p.X - X) < w + 15 && Math.abs(p.Y - Y + 5) < 25))) || (main ? [clampN(q.X, w + 4, W - w - 4), Math.min(H - 8, q.Y + 38)] : null);
        if (!ok) continue; const [X, Y] = ok; box.push([X, Y, w]); ctx.fillStyle = main ? '#7a1b14ee' : '#14100acc'; ctx.fillRect(X - w, Y - 15, w * 2, 21); ctx.fillStyle = P3[i].r.won && !main ? '#c9bd9f' : '#fff6dc'; ctx.fillText(nm, X, Y);
      }
      if (K !== 1) { ctx.restore(); ctx.textAlign = 'center'; for (const b of box) { b[0] *= K; b[1] *= K; b[2] *= K; } }
      if (ZOOM28 && window.__k74) window.__k74n = box.length - 3 * arr.filter((b) => !b.hidden).length;
      if (window.__k74) window.__k74names = box.slice(3 * arr.filter((b) => !b.hidden).length).map(([X, Y, w]) => [X - w, Y - 15 * K, w * 2, 21 * K]);
      ctx.font = `600 ${fs}px "Noto Serif JP","Hiragino Mincho ProN",serif`;
    }
    if (K1403MON && (!kamonNow || kamonCh !== ch)) { kamonCh = ch; const ys = P3.slice(0, own || P3.length).map((o) => +(String(yearOf(o.r.b)).match(/1[456]\d\d/) || [])[0]).filter(Boolean).sort((a, b) => a - b); kamonNow = kuniKamon(ys[ys.length >> 1] || 1570); }
    for (const n of bm.names) {   // 国の名：大きい国から、重ならない物だけ
      if (n.a * 32 < d * d * 2) continue; const [X, Y, ok] = project(n.x, n.z); if (!ok || X < 20 || X > W - 20 || Y < 14 || Y > H - 8 || under(X, Y)) continue; const nm = (globalThis.__f83ProvEn && globalThis.__f83ProvEn[n.n]) || n.n, w = ctx.measureText(nm).width / 2 + 6;
      if (box.some((b) => Math.abs(b[0] - X) < b[2] + w && Math.abs(b[1] - Y) < fs + 4) || Q.some((q) => q.on && Math.abs(q.X - X) < w + 14 && Math.abs(q.Y - Y + 5) < 24)) continue;
      box.push([X, Y, w]); ctx.strokeStyle = '#0a1410b0'; ctx.lineWidth = 3.5; ctx.strokeText(nm, X, Y); ctx.fillStyle = '#f4ecd6'; ctx.fillText(nm, X, Y);
    }
    if (K1403MON) for (const n of bm.names) {   // K1403 の家紋：国の真ん中の周りで、名・番号の印・上の釦に重ならない所へ一つ（空きが無い国は置かない）
      const kind = kamonNow.get(provId(n.n)); if (!kind) continue; const [cx0, cy0, ok] = project(n.x, n.z); if (!ok) continue;
      for (const [ox, oy] of MON_AT) {
        const X = cx0 + ox, my = cy0 + oy;
        if (X < 14 || X > W - 14 || my < 14 || my > H - 14 || (my < 70 && (X < 230 || X > W - 140)) || under(X, my)) continue;
        // box の一つは [真ん中の x, 字の下の線, 半分の幅]：字は下の線の上へ 15px
        if (box.some((b) => Math.abs(b[0] - X) < b[2] + 10 && b[1] > my - 10 && b[1] - 15 < my + 10) || Q.some((q) => q.on && Math.abs(q.X - X) < 24 && Math.abs(q.Y - my) < 24)) continue;
        box.push([X, my + 10, 10]); ctx.drawImage(monBadge(kind), X - 10, my - 10, 20, 20); break;
      }
    }
    if (d < 5.5) { ctx.font = `600 ${d < 3 ? 14 : 13}px "Noto Serif JP","Hiragino Mincho ProN",serif`; for (const c of bm.castles) {   // 寄った時だけ、城の名
      if (c.kind < 1 || (d > 3.6 && c.kind < 2)) continue; const [X, Y0, ok] = project(c.x, c.z), Y = Y0 - 30 - (4 - Math.min(4, d)) * 8; if (!ok || X < 20 || X > W - 20 || Y < 16 || Y > H - 8 || under(X, Y)) continue; const w = ctx.measureText(c.name).width / 2 + 5;
      if (box.some((b) => Math.abs(b[0] - X) < b[2] + w && Math.abs(b[1] - Y) < 20) || Q.some((q) => q.on && Math.abs(q.X - X) < w + 14 && Math.abs(q.Y - Y + 5) < 22)) continue; box.push([X, Y, w]); ctx.fillStyle = '#14100ab8'; ctx.fillRect(X - w, Y - 15, w * 2, 20); ctx.fillStyle = '#f3dca4'; ctx.fillText(c.name, X, Y); } }
    ctx.strokeStyle = '#f4efe3cc'; ctx.lineWidth = 1.2; ctx.fillStyle = '#f4efe3';
    for (const q of Q) if (q.on) { if (Math.hypot(q.X - q.X0, q.Y - q.Y0) > 6) { ctx.beginPath(); ctx.moveTo(q.X0, q.Y0); ctx.lineTo(q.X, q.Y); ctx.stroke(); } ctx.beginPath(); ctx.arc(q.X0, q.Y0, 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  // 寄せ切った所の景色へ降りる（天下の地図と同じ作り）
  async function descend3(lon, lat, back) {
    bm.pause(true); const done = () => { if (gone || !bm) return; bm.pause(false); back(); };
    try {
      const [m, { MAP_SCENARIOS }, A] = await Promise.all([import('./k1426_land.js'), import('./japan_data.js'), import('./k1306_anchor.js')]); if (gone) return;
      const cs = (MAP_SCENARIOS.hoi || Object.values(MAP_SCENARIOS)[0]).castles, all = cs.map((c) => { const [lo, la] = A.castleLatLon(c, cs); return { name: c.name, lon: lo, lat: la, kind: c.hq ? 'hq' : c.type === 'toride' ? 'fort' : 'castle' }; });
      const far = (p) => Math.hypot((p.lon - lon) * .82, p.lat - lat), pts = all.filter((p) => far(p) < 0.4), nc = pts.slice().sort((a, b) => far(a) - far(b))[0], [tx, tz] = bm.at(lon, lat);
      const near = P3.map((o) => [Math.hypot(o.x - tx, o.z - tz), o]).sort((a, b) => a[0] - b[0])[0], nb = near && near[0] < 0.35 ? near[1].r.b : null, pv = bm.names.slice().sort((a, b) => Math.hypot(a.x - tx, a.z - tz) - Math.hypot(b.x - tx, b.z - tz))[0];
      if (nc && far(nc) < 0.05) { lon = nc.lon; lat = nc.lat; }
      m.landOpen({ lon, lat, name: nb ? nameOf(nb) : pv?.n || '', sub: nc ? nc.name + 'のあたり' : '', points: pts, onClose: done, onFail: done });
    } catch (e) { console.warn(e); done(); }
  }
  function open3() {
    Promise.all([import('./k1426_bmap.js'), import('./k1426_spots.js')]).then(async ([m, sp]) => {
      if (gone) return; BLL = sp.BATTLE_LL; if (shiro) BLL = { ...BLL, ...shiro.ll }; const v = await m.mapView({ terr: !!shiro, host: el.querySelector('.k74-map'), mobile: matchMedia('(pointer:coarse)').matches, onFrame: (p, s) => { if (bm) frame3(p, s); }, onDescend: descend3, free: K1493 });
      if (gone) { v.dispose(); return; } bm = v; if (shiro) v.territory(shiro.paint(v)); window.__k74 = { bm, get P3() { return P3; } }; cv.style.pointerEvents = 'none'; wait3 = false; if (K1492) await v.ready; if (gone) return; pins3(2); P3.ch = ch;
    }).catch((e) => { console.warn('K1426 の地図が開けない → 前の地図', e); bm = null; wait3 = false; el.querySelector('.k74-gl')?.remove(); if (!gone) draw(); });
  }
  let BLL = {}; const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  function draw() {
    if (bm) { bm.size(); if (!P3.length || P3.ch !== ch) { pins3(1); P3.ch = ch; } return; }
    if (wait3) return;
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr);
    const ctx = cv.getContext('2d');
    const P = placed();
    // 点が全部入る範囲（狭すぎれば広げる）
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const o of P) { const [x, y] = point(...o.s); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (!P.length) { x0 = 128 * .8; x1 = 142 * .8; y0 = -41; y1 = -31; }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let sw = Math.max(x1 - x0, 1.6) * 1.35, sh = Math.max(y1 - y0, 1.2) * 1.35;
    const sc = Math.min(W / sw, H / sh);
    view = { sc, cx, cy, W, H };
    const tx = (x) => (x - cx) * sc + W / 2, ty = (y) => (y - cy) * sc + H / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .7);
    if (K1387 && RIMG && K1403) { g.addColorStop(0, '#0f3d66'); g.addColorStop(.6, '#0b2a4a'); g.addColorStop(1, '#05121f'); } else if (K1387 && RIMG) { g.addColorStop(0, '#1d4a72'); g.addColorStop(.6, '#143656'); g.addColorStop(1, '#0a1a2c'); } else { g.addColorStop(0, '#16232a'); g.addColorStop(1, '#0a1013'); } ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 国の形（緯経度の当てはめ）。国の境を細い線で
    const shapes = provinceShapes();
    if (!ALL) { ALL = new Path2D(); for (const p of shapes) ALL.addPath(p); }
    // K1303：升目の角が出ないよう、海岸を丸い線で描く（パソコンの大きな画面でも升目の角と横筋が出ない）
    const cell = Math.abs(point(GRID.step, 0)[0] - point(0, 0)[0]) * sc;
    if (K1303 && cell > 3) {
      // 升目一つを 1px に塗り → 4 倍になめらかに広げてぼかし → 半分の濃さで切って、海岸を丸い線にする
      const k = 1 / cell, ow = Math.ceil(W * k) + 4, oh = Math.ceil(H * k) + 4;
      const oc = document.createElement('canvas'); oc.width = ow; oc.height = oh;
      const ox = oc.getContext('2d'); ox.fillStyle = '#fff';
      ox.setTransform(k * sc, 0, 0, k * sc, ow / 2 - cx * k * sc, oh / 2 - cy * k * sc); ox.fill(ALL);
      const U = 4, uc = document.createElement('canvas'); uc.width = ow * U; uc.height = oh * U;
      const ux = uc.getContext('2d', { willReadFrequently: true }); ux.imageSmoothingEnabled = true; ux.imageSmoothingQuality = 'high';
      drawBlurred(ux, 2.5, (q) => q.drawImage(oc, 0, 0, uc.width, uc.height));
      const id = ux.getImageData(0, 0, uc.width, uc.height), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(1, (d[i + 3] / 255 - .38) / .24)); d[i] = 0x3d; d[i + 1] = 0x4a; d[i + 2] = 0x3c; d[i + 3] = v * 255; }
      ux.putImageData(id, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (K1387 && RIMG) {
        const dx = W / 2 - ow / 2 / k, dy = H / 2 - oh / 2 / k, dw = ow / k, dh = oh / k;
        // 浅い海：海岸の周りを明るい青にぼかす
        const sh = document.createElement('canvas'); sh.width = uc.width; sh.height = uc.height; const sg = sh.getContext('2d'); sg.drawImage(uc, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#4f9cc4'; sg.fillRect(0, 0, sh.width, sh.height);
        const sea = (q) => q.drawImage(sh, dx, dy, dw, dh);
        ctx.save(); ctx.globalAlpha = .6; drawBlurred(ctx, Math.round(Math.max(8, .45 * sc)), sea); ctx.globalAlpha = .35; drawBlurred(ctx, Math.round(Math.max(3, .15 * sc)), sea); ctx.restore();
        const o2 = document.createElement('canvas'); o2.width = Math.round(W * dpr); o2.height = Math.round(H * dpr); const g2 = o2.getContext('2d');
        g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high';
        g2.drawImage(uc, dx, dy, dw, dh); g2.globalCompositeOperation = 'source-in';
        const land = [RIMG, tx(128 * .8), ty(-46), (146 - 128) * .8 * sc, 16 * sc];
        if (K1403) drawImageColored(g2, [['contrast', 1.35], ['saturate', 0.92], ['brightness', 0.86]], ...land); else g2.drawImage(...land);
        // K1403（kaito 12/23 手本四枚「全部参考にして」）：国の境を、色の違う光る線で描く（陸の内だけ）。山の陰は濃く、海は深い青に
        if (K1403) {
          // 国ごとに番号の色で塗った下絵から、隣の国と色が違う所だけを境として拾い、国の色で光らせる（升目の線を描かない）
          const bw = Math.round(W / 2), bh = Math.round(H / 2), bc = document.createElement('canvas'); bc.width = bw; bc.height = bh;
          const bx = bc.getContext('2d', { willReadFrequently: true }); bx.imageSmoothingEnabled = false;
          bx.setTransform(sc / 2, 0, 0, sc / 2, bw / 2 - cx * sc / 2, bh / 2 - cy * sc / 2);
          shapes.forEach((p, n) => { bx.fillStyle = `rgb(${(n + 1) & 255},${((n + 1) >> 8) & 255},0)`; bx.fill(p); });
          const src = bx.getImageData(0, 0, bw, bh).data, out = bx.createImageData(bw, bh), od = out.data;
          const COL = [[255, 79, 168], [255, 106, 61], [95, 208, 255], [255, 210, 74], [181, 123, 255], [125, 255, 154]];
          const idAt = (q) => (src[q + 3] === 255 ? src[q] + src[q + 1] * 256 : 0);
          for (let y = 0; y < bh - 2; y++) for (let x = 0; x < bw - 2; x++) {
            const q = (y * bw + x) * 4, a = idAt(q); if (!a) continue;
            const r = idAt(q + 4) || (x < bw - 2 ? idAt(q + 8) : 0), d = idAt(q + bw * 4) || (y < bh - 2 ? idAt(q + bw * 8) : 0);   // 境の目は二つの国の塗りが半ずつ重なって濃さが満ちないので、一つ先も見る
            if ((r && r !== a) || (d && d !== a)) { const c = COL[(Math.min(a, r && r !== a ? r : d) * 7 + 3) % COL.length]; od[q] = c[0]; od[q + 1] = c[1]; od[q + 2] = c[2]; od[q + 3] = 255; }
          }
          bx.setTransform(1, 0, 0, 1, 0, 0); bx.putImageData(out, 0, 0);
          g2.globalCompositeOperation = 'source-atop'; g2.imageSmoothingEnabled = true;
          const glow = (q) => q.drawImage(bc, 0, 0, W, H);
          g2.globalAlpha = .55; drawBlurred(g2, 3, glow); g2.globalAlpha = .9; drawBlurred(g2, 0.6, glow); g2.globalAlpha = 1;
        }
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o2, 0, 0); ctx.restore();
      } else ctx.drawImage(uc, W / 2 - ow / 2 / k, H / 2 - oh / 2 / k, ow / k, oh / k);
    } else {
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
      // 升目の角が出ないよう、ぼかして塗る（海の縁が丸くなる）
      drawBlurred(ctx, +Math.min(5, Math.max(2, .07 * sc)).toFixed(1), (q) => { q.fillStyle = '#3d4a3c'; q.fill(ALL); });
      ctx.restore();
    }
    // 点：本当の位置から、重ならない所まで押し離し（四十 px）、元の所へ細い線を引く
    const Q = P.map((o, i) => { const [x, y] = point(...o.s); const X0 = tx(x), Y0 = ty(y); const a = i * 2.4; return { X0, Y0, X: X0 + Math.cos(a) * 2, Y: Y0 + Math.sin(a) * 2 }; });
    for (let it = 0, IT = K1303 ? 200 : 60; it < IT; it++) for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) {
      const A = Q[i], B = Q[j], dx = B.X - A.X, dy = B.Y - A.Y, d = Math.hypot(dx, dy) || .01;
      if (d < 40) { const m = (40 - d) / 2 / d; A.X -= dx * m; A.Y -= dy * m; B.X += dx * m; B.Y += dy * m; }
      // K1303：画面の端で押し戻した後も離し直す（端の点が重なって番号が隠れない）
      if (K1303 && i === Q.length - 1) for (const q of Q) { q.X = Math.max(22, Math.min(W - 22, q.X)); q.Y = Math.max(q.X < 230 || q.X > W - 140 ? 70 : 24, Math.min(H - 22, q.Y)); }
    }
    for (const q of Q) { q.X = Math.max(22, Math.min(W - 22, q.X)); q.Y = Math.max(K1303 && q.X >= 230 && q.X <= W - 140 ? 24 : 70, Math.min(H - 22, q.Y)); }   // K1303：上の真ん中は釦が無いので上まで使う
    // 国の名（大きい国だけ・字は12px 以上）。K1303：点の下に隠れる名は書かない
    ctx.font = '600 12px "Noto Serif JP",serif'; ctx.fillStyle = '#c9c1a8aa'; ctx.textAlign = 'center';
    if (sc > 60) for (const p of PROVINCES) { const [x, y] = point(p.c, p.r); const X = tx(x), Y = ty(y) + 22; if (X > 0 && X < W && Y > 0 && Y < H && !(K1303 && Q.some((q) => Math.abs(q.X - X) < 34 && Math.abs(q.Y - Y + 4) < 24))) { const nm = (globalThis.__f83ProvEn && globalThis.__f83ProvEn[p.name]) || p.name, hw = globalThis.__f83ProvEn ? ctx.measureText(nm).width / 2 + 4 : 0; ctx.fillText(nm, hw ? Math.max(hw, Math.min(W - hw, X)) : X, Y); } }
    ctx.strokeStyle = '#f4efe3aa'; ctx.lineWidth = 1.2; ctx.fillStyle = '#f4efe3';
    for (const q of Q) { if (Math.hypot(q.X - q.X0, q.Y - q.Y0) > 6) { ctx.beginPath(); ctx.moveTo(q.X0, q.Y0); ctx.lineTo(q.X, q.Y); ctx.stroke(); } ctx.beginPath(); ctx.arc(q.X0, q.Y0, 2.5, 0, Math.PI * 2); ctx.fill(); }
    dots.innerHTML = P.map((o, i) => {
      const X = Q[i].X, Y = Q[i].Y;
      const st = o.r.won ? 'done' : (o.r.state === 'lock' || o.r.pay) ? 'lock' : 'next';
      return `<button type="button" class="k74-dot ${st}${cur === o.r ? ' on' : ''}" data-i="${i}" style="left:${X.toFixed(1)}px;top:${Y.toFixed(1)}px" aria-label="${esc(nameOf(o.r.b))}">${K1423 ? SWORDS : o.r.won ? '✓' : st === 'lock' ? '🔒' : (o.r.n ?? i) + 1}</button>`;
    }).join('');
    dots.querySelectorAll('.k74-dot').forEach((b) => b.onclick = () => { sfx('ui'); cur = P[+b.dataset.i].r; draw(); });
    if (!cur || !P.some((o) => o.r === cur)) cur = (P.find((o) => o.r === recommended) || P.find((o) => o.r.state === 'next' && !o.r.won) || P[0])?.r || null;
    dots.querySelectorAll('.k74-dot').forEach((b) => b.classList.toggle('on', P[+b.dataset.i].r === cur));
    drawSide();
  }
  function drawSide() {
    if (!cur) { movEnd?.(); movEnd = null; movKey = ''; side.innerHTML = ''; return; }
    const r = cur, lock = r.state === 'lock' || r.pay;
    if (r.siege != null) {   // K1843：城攻めの城（名・家・見込み・一つの釦だけ）
      movEnd?.(); movEnd = null; movKey = '';
      side.innerHTML = shiro.card(r); const go = side.querySelector('.k74-go'); if (go) go.onclick = () => { close(); onPick(r); }; return;
    }
    if (K1524) { const key = `${r.k}/${r.b.id}/${lock ? 1 : 0}`; if (key === movKey && side.firstChild) return; movKey = key; movEnd?.(); movEnd = null; }   // 同じ戦の描き直しでは動画を読み直さない
    side.innerHTML = `<div class="k74-art"><img src="${thumb(r.b.thumb || r.b.id)}" alt="" decoding="async">${lock ? '<span class="k74-lk">🔒</span>' : ''}</div>
      <div class="k74-nm">${esc(nameOf(r.b))}</div>${K1524
      ? `<div class="k74-meta"><span>${esc(yearOf(r.b))}</span>${r.b.place ? `<span>${esc(r.b.place)}</span>` : ''}${r.b.mins ? `<span>約${esc(r.b.mins)}</span>` : ''}</div>`
      : `<div class="k74-sub">${esc(yearOf(r.b))}${r.b.place ? `　${esc(r.b.place)}` : ''}</div>
      ${r.b.mins ? `<div class="k74-sub">約${esc(r.b.mins)}</div>` : ''}`}<div class="k74-sub k74-h"></div><button type="button" class="k74-go"${lock ? ' aria-disabled="true"' : ''}>${lock ? '開き方を見る' : 'この戦を選ぶ'}</button>`;
    if (detail) detail(r.b.id).then((d) => { const h = side.querySelector('.k74-h'); if (h && cur === r && d?.h) h.textContent = d.h; }).catch(() => {});
    side.querySelector('.k74-go').onclick = () => { const rr = cur; close(); onPick(rr); };
    if (K1524) { const art = side.querySelector('.k74-art'); import('./k1478_mov.js').then((m) => { if (!gone && art.isConnected) movEnd = m.movWindow(art, r.b.thumb || r.b.id) || null; }).catch(() => {}); }
  }
  window.addEventListener('resize', draw);
  if (K1426) open3(); else requestAnimationFrame(draw);
  if (K1387 && !RIMG) RIMG_P.then((im) => { if (im && el.isConnected) draw(); });
  return close;
}
// K1298（kaito 12/21「出陣までのロードが長い→待ち時間に動画や場所を見せる」）：読み込みの札の絵の隅に、その戦の場所を小さな日本地図で（赤い印）
export function drawPlace(cv, b) {
  const s = spotOf(b); if (!s) return false;
  const W = cv.width, H = cv.height, ctx = cv.getContext('2d');
  const [px, py] = point(...s), span = 11, sc = Math.min(W, H) / span;
  ctx.fillStyle = '#0d1418'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-px, -py);
  if (!ALL) { ALL = new Path2D(); for (const p of provinceShapes()) ALL.addPath(p); }
  drawBlurred(ctx, +Math.max(1, .05 * sc).toFixed(1), (q) => { q.fillStyle = '#5b6a52'; q.fill(ALL); });
  ctx.restore();
  ctx.fillStyle = '#d23a28'; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, W / 60);
  ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d23a2899'; ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 7, 0, Math.PI * 2); ctx.stroke();
  return true;
}
