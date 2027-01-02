import { autoVia } from './michi_auto.js';
import { reduceMotion } from './settings.js';
// 今の目標の場所と敵を、物陰でも見える画面上の矢印で示す。
// 画面外では方角を指し、印と投影用の点は使い回す。
import { K1496, yaD } from './k1495_iro.js';
import * as THREE from 'three';
import { VIEW, safeInsets } from './viewport.js';
import { groundAt } from './floors.js';
import { goalTarget, goalNoun } from './goals5.js';
import { jikanTask } from './k780_jikan.js';
import { missionFollowTarget } from './mission_guide.js';
import { missionTarget, markedEnemy, progBox } from './mission_pin.js';
import { cardThru, cardUnder, K1225FUDA } from './play_voice_1218.js';
import { K1348 } from './mission_icons.js';
import { K1475 } from './k1475.js';
import { cameraWallBlocked } from './battle_sight.js';
import { weatherSees, weatherSight } from './weather_gameplay.js';
import { GUIDE_ENEMY, GUIDE_ENEMY_FILL } from './field_guide_symbol.js';
import { fieldNamesShown } from './field_signs.js';
import { isEn, tr } from './i18n.js';
import { KASANARI } from './settings.js';
// 12/30 K1860 Y1（森部「任務は楡俣川の南岸、ピンは北岸の畦」・b7 の表で 32 段）：右上の任務の字とピンの名は別の口が決めるので、違う場所を言う事があった。
//   ピンの名を決めるここ一か所で、任務の字が場所を言っていて、それとピンの名が食い違う時は名を出さず旗の印だけにする（行き先の位置は変えない・字は足さない）。?k1860=0 で前
const K1860 = !/[?&]k1860=0(&|$)/.test(globalThis.location?.search || '');
const BASHO = /[岸門口坂山岳川橋丸輪郭砦城陣柵畦野村町堤戸道谷浜森寺堂敷峠原島社塚倉蔵庭池沼浦湖林束瀬畑場]/, URA = { 南: '北', 北: '南', 東: '西', 西: '東', 左: '右', 右: '左' };
let awK = '', awV = false;
export function awanai(fuda, pin) {
  if (!K1860 || !fuda || !pin) return false;
  const k = fuda + '|' + pin; if (k === awK) return awV; awK = k;
  const NA = /島津|朝倉|小早川|山県|山崎|徳川|吉川|石川|滝川|松平|松永|堀|城兵/g; fuda = fuda.replace(NA, ''); pin = pin.replace(NA, '');   // 名の中の場所の字は数えない
  if (!BASHO.test(fuda) || !BASHO.test(pin)) return (awV = false);   // 敵を討つだけの字・人の名のピンは比べない
  for (const d in URA) if (pin.includes(d) && !fuda.includes(d) && fuda.includes(URA[d])) return (awV = true);
  for (let i = 0; i + 2 <= pin.length; i++) { const w = pin.slice(i, i + 2); if (/^[\u4e00-\u9fff々ヶケ]{2}$/.test(w) && fuda.includes(w)) return (awV = false); }
  for (const c of pin) if (BASHO.test(c) && fuda.includes(c)) return (awV = false);   // 「坂の道」と「坂を登れ」
  return (awV = true);
}
// 12/28 立身 束18（文句表「打って出た松永勢・僧兵頭・伊賀衆の侍大将・謙信の追手の札が主人公に重なる」）：
//   体を避ける締めが味方の行き先だけ（!enemy && !frame）で、相手を指す札は避けなかった。しかも避けた後の補間で
//   前の位置（体の上）へ戻っていた（信貴山 大手の木戸 8／17 枚）。?try=1 か ?mk1227r18g=1 で、相手の札も避け、
//   補間の後に体へ戻ったら避けた位置を使う。?mk1227r18g=0 で前
const MK18G = typeof location !== 'undefined' && !/[?&]mk1227r18g=0(&|$)/.test(location.search) && /[?&](try|mk1227r18g)=1(&|$)/.test(location.search);
// K727 重さ（12/11 クラウド k365-fable-11）：札の丈の半秒ごとの測り直し（強いられる layout）を、札の大きさが変わった時だけに（ResizeObserver）。念のため三秒に一度は測る（描かない時は ResizeObserver が鳴らない）。?k727gs=0 で前
const K727_GS = typeof ResizeObserver !== 'undefined' && (typeof location === 'undefined' || !/[?&]k727gs=0(&|$)/.test(location.search));
const K1211_11 = typeof location === 'undefined' || !/[?&]k1211_11=0(&|$)/.test(location.search);

const K1897 = typeof location === 'undefined' || !/[?&]k1897=0(&|$)/.test(location.search);
const NS = 'http://www.w3.org/2000/svg';
const CSS = `
/* 命・地図・今する事の三枚。案内と同じ知らせを重ねない。 */
#hud.action-guide:not(.enemy-action-guide) :is(#battle-notices,#jk-chap), #hud.action-guide:not(.enemy-action-guide):not(.mission-one-line) #h-prog:not(.goal-mode) { display:none !important; }
#goal-sign { position:absolute; inset:0; pointer-events:none; z-index:3; }
#goal-sign[hidden], #hud.photo #goal-sign, #hud.ending #goal-sign, #hud:has(#bigmap:not([hidden])) #goal-sign, body:has(#pause:not([hidden])) #goal-sign { display:none !important; }
#goal-sign svg { position:absolute; left:0; top:0; width:100%; height:100%; overflow:visible; }
#goal-sign .gs-tag { position:absolute; left:0; top:0; display:flex; flex-direction:column; align-items:center; gap:2px; will-change:transform; }
#goal-sign .gs-tag span { padding:2px 6px; background:var(--iro-sumi,#14120f); border:0; border-radius:3px; color:var(--iro-kin-1,#fff3ba); font:700 17px/1.3 var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif; letter-spacing:.06em; max-width:min(260px, 40vw); box-sizing:border-box; white-space:normal; text-align:center; text-shadow:0 1px 2px #000; }
#goal-sign .gs-frame { position:absolute; box-sizing:border-box; border:4px solid var(--iro-kin-1,#fff3ba); border-radius:8px; box-shadow:0 0 0 3px var(--iro-sumi,#14120f); }
/* 命・任務・目印の三枚に収める。右上の地図（#jk-map）は K324（kaito 11/15）で残す。 */
#hud.gs-seen :is(#minimap,#maphint), #hud:has(#goal-sign:not([hidden])) :is(#jk-chap,#battle-notices,#minimap,#maphint), #hud:not(.keep-battle-signs):has(#goal-sign:not([hidden])) :is(#tugbar,.field-names) { display:none !important; }
/* 命・今の手順と兵数・目標の矢印の三枚。名前の札は矢印へまとめる。 */
#hud.action-guide:not(.photo):not(.ending) #h-prog.goal-mode:not([hidden]) { display:block !important; }
#hud.field-clean:not(.keep-battle-signs) .field-names { display:none !important; }
#hud:not(.keep-battle-signs):has(#goal-sign:not([hidden])) #armybar:not(#h-prog #armybar) { display:none !important; }
#goal-sign .gs-tag span:empty { display:none; }
#goal-sign .gs-tag i { width:30px; height:36px; background:var(--iro-kin-1,#fff3ba); clip-path:polygon(32% 0,68% 0,68% 52%,100% 52%,50% 100%,0 52%,32% 52%); transform-origin:center; filter:drop-shadow(0 0 2px var(--iro-sumi,#14120f)) drop-shadow(0 0 1px var(--iro-sumi,#14120f)) drop-shadow(0 1px 2px rgba(0,0,0,.7)); }
#goal-sign .gs-flag { position:static; width:36px; height:40px; flex:none; border:3px solid var(--iro-kin-1,#fff3ba); border-radius:5px; background:var(--iro-sumi,#14120f); box-shadow:0 0 0 2px var(--iro-sumi,#14120f); }
#goal-sign .gs-sword { position:static; width:30px; height:38px; flex:none; }
#goal-sign .gs-tag.follow i { background:var(--iro-kin-1,#fff3ba); }
#goal-sign .gs-tag.bob i { animation:none; }
@keyframes gs-bob { 0%,100% { transform:translateY(0); } 50% { transform:translateY(5px); } }
body.rm #goal-sign .gs-tag i { animation:none !important; }
@media (prefers-reduced-motion:reduce) { #goal-sign .gs-tag i { animation:none !important; } }
/* K358（11/17 iMac n-look-face）：画面の真ん中の上の一時の知らせ（#center-call .cc）と行き先の▼の札が、木津・今福・鴫野・真田丸の全てで重なって読めなかった（act bot：.gs-tag と .cc）。
   知らせが出ている数秒だけ▼の札を消す（根白坂・桶狭間と同じ形を全戦へ）。知らせが消えれば戻る */
body:has(#center-call .cc) #goal-sign .gs-tag { opacity:0 !important; }
@media (max-height:500px) { #goal-sign .gs-tag span { font-size:max(20px, calc(20px * var(--text-scale, 1))); padding:2px 8px; } #goal-sign .gs-tag i { border-left-width:13px; border-right-width:13px; border-top-width:20px; } }
/* テスターA の A11（12/25）：何もしないと十五分、何も起きず次が促されなかった。四十五秒動かず討ち取りも無い時は▼の所に金の輪が脈打つ（字は足さない） */
#goal-sign .gs-tag.a11-call::before { content:""; position:absolute; left:50%; top:50%; width:104px; height:104px; margin:-52px 0 0 -52px; box-sizing:border-box; border:6px solid #ffc21f; border-radius:50%; box-shadow:0 0 0 2px #14120f, inset 0 0 0 2px #14120f, 0 0 14px #ffc21f; animation:a11p 1.1s ease-out infinite; }
@keyframes a11p { 0% { transform:scale(.9); opacity:1; } 70% { opacity:.9; } 100% { transform:scale(1.6); opacity:.2; } }
#goal-sign .gs-tag.a11-still::before { animation:none; transform:scale(1.2); }
`;

const actionPoint = { x: 0, z: 0, unit: null };
const arrivedPlaces = new WeakMap();
// 戦を出た時に兵の控えを外す（11/8 docs/crash_1108.md）
export function goalSignRelease(rt) { actionPoint.unit = null; const h = rt?.hud || rt?.game?.hud; if (h) h.goalSignPoint = null; 
  // 12/10 JPjoy（おかしい所 666 木津川口「始まりの札に前の戦（信貴山）の行き先の札『松永屋敷との道』が残る」）：▼の札は頁に一つで戦をまたぐ。片付けで隠して字を空に（?k666=0 で前）
  if (el && !(typeof location !== 'undefined' && /[?&]k666=0(&|$)/.test(location.search))) { el.hidden = true; el._tw = 0; el._label = null; el._name.textContent = ''; }
}   // K481 cloud-28：hud は戦をまたぐ。▼の一点（marker.guidePerson の手）が前の戦の地形・flags を抱えていた
let el = null;
const v = new THREE.Vector3(), dir = new THREE.Vector3();
function build(root) {
  if (!document.getElementById('goal-sign-css')) { const st = document.createElement('style'); st.id = 'goal-sign-css'; st.textContent = CSS; document.head.appendChild(st); }
  el = document.createElement('div'); el.id = 'goal-sign'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg><path fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="2.5" stroke-linejoin="round" fill-opacity=".88"/></svg><div class="gs-tag"><span></span><svg class="gs-sword" viewBox="0 0 80 80" style="display:none"><path d="${GUIDE_ENEMY}" fill="${GUIDE_ENEMY_FILL}" stroke="var(--iro-sumi,#14120f)" stroke-width="6" stroke-linejoin="round"/></svg><svg class="gs-flag" viewBox="0 0 36 40"><path d="M8 36V4H30L25 12L30 20H8" fill="var(--iro-kin-1,#fff3ba)" stroke="var(--iro-sumi,#14120f)" stroke-width="3" stroke-linejoin="round"/></svg><i></i></div>`;
  el._path = el.querySelector('path'); el._tag = el.querySelector('.gs-tag'); el._name = el.querySelector('.gs-tag span'); el._tri = el.querySelector('.gs-tag i');
  el._sword = el.querySelector('.gs-sword'); el._flag = el.querySelector('.gs-flag');
  el._frame = document.createElement('div'); el._frame.className = 'gs-frame'; el._frame.hidden = true; el.appendChild(el._frame);
  el._d = ''; el._label = null; el._edge = null;
  root.appendChild(el);
}
function proj(rt, x, y, z) {
  v.set(x, y, z).project(rt.camera);
  if (v.z < -1 || v.z > 1) return false;
  v.x = (v.x + 1) * VIEW.w / 2; v.y = (1 - v.y) * VIEW.h / 2;
  return Number.isFinite(v.x) && Number.isFinite(v.y);
}
let F10GS = typeof location !== 'undefined' && /[?&]f10gs=1(&|$)/.test(location.search);
export function __f10gsSet(v) { const w = F10GS; F10GS = !!v; return w; }   // 確かめの道具（_f10_gspx.mjs）が同じ場面で入切する
function hide() { if (el && !el.hidden) { el.hidden = true; el._tw = 0; } }

function placeName(rt, t) {
  // 11/19 K362⑦ iMac n-hetsugi（kaito 真田丸「任務の行き先が『篠山へ登れ』と『ここへ山崎へ』で食い違う」）：印が味方の将を指す時は、
  //   任務の字の呼び名（「西の柵を打ち倒せ」→西の柵）を先に出す。前は将の名（山崎長徳）が出て任務の字と食い違った。「〇〇に続け」は呼び名も将の名
  // 11/28 クラウド k02 持ち主（K516）：英語で訳の無い呼び名は出さず将の名へ（河田 610秒『川手の町口の鉄砲組』が日本語のまま）
  if (!t.label && t.unit && t.unit.team === rt.player?.u?.team) { const n = enNoun(goalNoun(rt.missionGuide?.objective?.text)); if (n) return n; }
  return t.label || t.unit?.name || enNoun(goalNoun(rt.missionGuide?.objective?.text));
}
// K516 英語版：任務の字から切り出した名詞（goalNoun）は辞書に無い事が多い（11/28 伊賀 160秒「林から出る伊賀衆」）。
//   英語で訳が無い時は字を出さず印だけにする（日本語の画面に英語を混ぜない決まりの裏返し・どの戦も）
function enNoun(n) {
  if (!n || !isEn()) return n;
  const e = tr(n);
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(e) ? '' : e.charAt(0).toUpperCase() + e.slice(1);   // 12/25 F75：行き先の札の英語が小文字で始まる切れ端（『beside your squad's banner』）に見えた
}

// 12/04 F18（重さ）：毎コマ root.querySelector('#cine.on') で画面の木を探していた。見つけた #cine を覚え、on の印だけ見る（外されたら探し直す）
function cineOn(root) {
  let c = root._gsCine;
  if (!c || !c.isConnected) c = root._gsCine = root.querySelector('#cine');
  return !!c && c.classList.contains('on');
}
const F24_JO_OFF = typeof location !== 'undefined' && /[?&]f24jo=0(&|$)/.test(location.search);
// 12/16 Kaito（稲生 874×402）：iPhone 横では #hud が 16:9 に寄せられ左に約80画素ずれる。hudRects は画面（client）の座標、
//   この札は #hud の中の座標なので、札よけの比べが80画素ずれて「味方 〇人」の札にピンが乗った。hudRects を #hud の座標へ直して比べる
//   （測り直すのは hudRects が測り直した時だけ＝毎コマ DOM を読まない）。?gsrect=0 で前の通り
const GS_MAP_OFF = typeof location !== 'undefined' && /[?&]gsmap=0/.test(location.search);
const GS_RECT_OFF = typeof location !== 'undefined' && /[?&]gsrect=0/.test(location.search);
let gsRectSrc = null, gsRectOut = null, gsRectRoot = null, gsRectArw = false, gsPlace = null;
const K1224JKM_OFF = /[?&]k1224jkm=0\b/.test(globalThis.location?.search || '');
function gsRects(hud, root) {
  const src = hud?.hudRects?.() || [];
  if (GS_RECT_OFF || !root?.getBoundingClientRect) return src;
  // 12/26 クラウド木津川口の持ち主（200秒の写真：丸い矢印が「村上の侍頭」の札の字に乗った）：矢印は測った時に隠れていると、
  //   次に hudRects を測り直すまで避ける四角に入らなかった。矢印の出る・隠れるが変わった時も測り直す（hidden を読むだけ・毎コマの layout は増やさない）
  const ka = K1225FUDA ? document.getElementById('k1268-arrow') : null, kav = !!ka && !ka.hidden;
  if (src === gsRectSrc && root === gsRectRoot && gsRectOut && kav === gsRectArw) return gsRectOut;
  const o = root.getBoundingClientRect(), dx = o.left || 0, dy = o.top || 0;
  gsRectSrc = src; gsRectRoot = root; gsRectArw = kav;
  gsRectOut = !dx && !dy ? src : src.map((r) => ({ left: r.left - dx, right: r.right - dx, top: r.top - dy, bottom: r.bottom - dy, width: r.width, height: r.height, jkMap: r.jkMap }));
  // 12/25 mi-d：真ん中の上の丸い矢印（k1268_arrow.js）も避ける（札の左へ寄せた矢印に旗の印が乗った・樫井 47秒）。測るのは hudRects を測り直した時だけ
  if (K1225FUDA) { const a = document.getElementById('k1268-arrow'), q = a && !a.hidden ? a.getBoundingClientRect() : null;
    if (q && q.width > 0) { if (gsRectOut === src) gsRectOut = src.slice(); gsRectOut.push({ left: q.left - dx, right: q.right - dx, top: q.top - dy, bottom: q.bottom - dy, width: q.width, height: q.height }); } }
  // 12/25 kasanari：左上の音とホームの釦は hudRects に無く、縁の印がホームに乗った。印の置き場を寄せる時だけの一覧に足す（測るのは同じ半秒の時だけ・?kasanari=0 で前）
  gsPlace = null;
  if (KASANARI && typeof document !== 'undefined') for (const id of ['tc-aud', 'tc-home']) {
    const b = document.getElementById(id), q = b && !b.hidden ? b.getBoundingClientRect() : null;
    if (q && q.width > 0) (gsPlace ||= gsRectOut.slice()).push({ left: q.left - dx, right: q.right - dx, top: q.top - dy, bottom: q.bottom - dy, width: q.width, height: q.height });
  }
  return gsRectOut;
}
// #hud の左上が画面のどこにあるか（測り直すのは hudRects と同じ時だけ・gsRects の控えを使う）
const gsO = { dx: 0, dy: 0, src: null };
const K1891B = !/[?&]k1891b=0(&|$)/.test(globalThis.location?.search || '');
function gsOrigin(root) {
  if (gsO.src !== gsRectSrc || GS_RECT_OFF) { gsO.src = gsRectSrc; const o = root.getBoundingClientRect(); gsO.dx = o.left || 0; gsO.dy = o.top || 0; }
  return gsO;
}
// A11：本人が四十五秒ほぼ動かず討ち取りも無いか。?try=1・?k1444a11=0 で前
const A11 = { rt: null, x: 0, z: 0, t: 0, k: 0 };
function idleCall(rt) {
  const u = rt?.player?.u;
  if (!el || !u || (globalThis.__k71off ? globalThis.__k71off('k1444a11') : true)) return;
  const k = rt.stats?.kills || 0;
  if (A11.rt !== rt || Math.hypot(u.pos.x - A11.x, u.pos.z - A11.z) > 4 || k !== A11.k) { A11.rt = rt; A11.x = u.pos.x; A11.z = u.pos.z; A11.t = rt.t; A11.k = k; }
  const on = !rt.over && rt.t - A11.t >= 45;
  el._tag.classList.toggle('a11-call', on);
  el._tag.classList.toggle('a11-still', on && reduceMotion());
}

// K1848 ②：戦の段組み（dp）が置いた行き先の印があるのに▼がどこも指さない段がある（小田原の下知受け・岐阜の続きの段）→ 指し先が他に無い時だけ、その印へ▼。新しい印は足さない（?k1848=0 で前）
const K1848DP = !/[?&]k1848=0(&|$)/.test(globalThis.location?.search || '');
const dpPt = { x: 0, z: 0 };
function dpMarkPoint(rt) {
  if (!K1848DP || !rt.flags?.dp?.on) return null;
  const M = rt.markers || [];
  for (let i = 0; i < M.length; i++) {
    if (M[i].id !== 'dp') continue;
    const q = M[i].pos?.();
    if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z)) return null;
    dpPt.x = q.x; dpPt.z = q.z; return dpPt;
  }
  return null;
}

export function goalSignTick(rt, root) {
  idleCall(rt);
  const hud = rt?.hud;
  if (hud) hud.goalSignVisible = false;
  if (!root || !rt?.player?.u || !rt.camera || rt.def?.town || rt.def?.dojo) {
    if (hud) hud.actionGuideUnit = null;
    root?.classList.remove('action-guide', 'enemy-action-guide');
    return hide();
  }
  hud.actionGuideUnit = null;
  hud.goalNokori = hud.goalEn = null;   // K1893：行き先までの残り（m）。右上の一行（k1862_sukunaku.js）だけが読む。▼の札には出さない（K288）
  hud.goalSignPoint = null;   // 金の▼が指す一点（右上の地図も同じ点を指す。11/18 クラウド K315 全戦の地図とピン）
  // 目標の▼が一度出た戦は、▼が消える間も右上の小さな地図を出さない（critic60 山中 33「途中から急に地図が出て目標に重なる」）
  if (root._gsRt !== rt) { root._gsRt = rt; root.classList.remove('gs-seen'); }
  // 人数と武将名を常に出す戦では、行き先の印による省略から外す。次の戦では戻す。
  root.classList.toggle('keep-battle-signs', !!rt.def.keepBattleSigns);
  // 地面のピンを使う戦は描画面に任せる。人物の金の▼や距離を重ねず、任務も隠さない。
  if (rt.def.goalSignGroundPin) {
    root.classList.remove('action-guide', 'enemy-action-guide');
    return hide();
  }
  const off = rt.over || !rt.player.u.alive || rt.choice || hud?.introWaiting || rt.player.camShot || rt.player.cine || hud?.bigmap || cineOn(root);
  // def.goalSignOff(rt)：その戦が自分の印（守る旗など）を出している間は金の▼を重ねない（印は一つだけ。kaito 11/3 AL）
  const destination = off ? null : missionTarget(rt);
  const guard = !off && (rt.def.guardGuideTarget?.(rt) || rt.def.guardTarget?.(rt));
  const ownGuide = !off && (rt.def?.goalSignOff?.(rt) || guard?.alive);
  const normal = off || ownGuide ? null :
    destination?.route || rt.ncPin || rt.gatePin ? destination : rt.def.goalSignTarget && !jikanTask(rt) ? rt.def.goalSignTarget(rt) : (rt.def.goalSignOnly && destination && !destination.enemy ? destination : null) || goalTarget(rt) ||
    // 目標の表（goals5）を持たない戦は、任務の行き先（旗と矢印のピンが指していた所）へ▼を立てる（11/6 共通の係：ピンを全戦でやめた代わり）
    (destination && !destination.enemy && Number.isFinite(destination.x) ? destination : null) || dpMarkPoint(rt);
  // 指定の敵・ついて行く本人を先にする。作業や守備の場所には割り込まない。
  const explicit = rt.def.actionGuideTarget;
  // 地面のピンを使う戦は、任務が選んだ一点だけ。見える敵の▼へ渡した後に別の人物印を復活させない。
  // 回り道が要る時は通れる口を示し、近づいてから相手の頭上へ切り替える。
  const assigned = !off && !ownGuide && (!destination || destination.enemy) ? markedEnemy(rt) : null;
  let unit = rt.def.goalSignGroundPin || off || ownGuide && !explicit ? null : explicit ? explicit.call(rt.def, rt) :
    assigned || destination?.followUnit || (destination?.follow ? destination.unit : null) ||
    (!destination || destination.enemy || destination.unit && destination.unit.team !== rt.player.u.team ? markedEnemy(rt) : null) ||
    (!destination || destination.follow ? missionFollowTarget(rt) : null) ||
    (!destination && !normal ? rt.leaderFollow?.unit : null);
  const me = rt.player.u;
  if (unit && (!unit.alive || unit.gone || unit.dying || unit.downed || unit.woundOut || unit.fleeing)) unit = null;
  // 11/8 critic60（五3・五2：一宮・杭瀬川）：行き先の場所があるのに、味方の将（目付・大将）の頭上へ金の▼と「名 50m」を出して、
  //   行き先の印と同じ形で二つ並んだ（どちらが行き先か分からない）。行き先の場所がある間は味方の将へ▼を向けない
  if (unit && unit.team === rt.player.u.team && !explicit && destination && !destination.enemy && !destination.unit && Number.isFinite(destination.x)) unit = null;
  // 任務が指した敵は柵越しにも追う。霧と見える距離の制限は保つ。
  if (unit && unit.team !== me.team && (Math.hypot(unit.pos.x - me.pos.x, unit.pos.z - me.pos.z) > Math.min(weatherSight(rt.world), rt.world.vis ?? 680) ||
      !weatherSees(rt.world, me.pos, unit.pos) ||
      unit !== assigned && cameraWallBlocked(rt, me.pos, unit.pos, me.pos.y + 1.6, unit.pos.y + 2.1))) unit = null;
  // 12/11 F24（関所の有岡の止まりの元・司令塔の頼み）：進軍の序の間（12/08・戦の時計が止まっている間）は、金の▼を任務の行き先でなく「序の着く所」に置く。
  //   前は序の間も任務の行き先（有岡は着く所の 38m 先・総構えの柵の向こう）を指し、▼へ真っ直ぐ歩くと着く所を外して柵の前で序の時間切れ（最長 101 秒）を待った。
  //   序が明けたら今まで通りの▼へ戻る。地面のピンの戦・▼を出さない場面（札・写真など）は今まで通り。?f24jo=0 で前の通り
  const jo = !F24_JO_OFF && !off && rt._prologue && !rt._prologue.done && rt._prologue.to ? rt._prologue : null;
  if (jo) { unit = null; const q = jo._f24Pt || (jo._f24Pt = { x: jo.to.x, z: jo.to.z }); q.x = jo.to.x; q.z = jo.to.z; }
  if (unit) {
    actionPoint.x = unit.pos.x; actionPoint.z = unit.pos.z; actionPoint.unit = unit;
    hud.actionGuideUnit = unit;
  }
  // michi2：行き先が塀や柵の向こうの戦（def.goalSignVia）は、▼を途中の曲がり角へ置く（指す点だけ。?michi2=0 で前）
  const aim = jo ? null : unit ? actionPoint : normal;
  const via = aim && ((rt.def.goalSignVia && rt.def.goalSignVia(rt, aim)) || autoVia(rt, aim));   // K1756-37：曲がり角を持たない戦は共通の道引き（michi_auto.js）
  if (via) { unit = null; hud.actionGuideUnit = null; }
  // def.missionAlways：敵へ印を向けている間も、右上の目標の一行を隠さない（kaito 標準 三-3「右上に戦の間ずっと出す」）
  root.classList.toggle('action-guide', !!unit && !rt.def.missionAlways);
  root.classList.toggle('enemy-action-guide', !!unit && unit.team !== me.team);
  const t = jo ? jo._f24Pt : via || (unit ? actionPoint : normal);
  if (!t) return hide();
  if (Number.isFinite(t.x) && Number.isFinite(t.z)) hud.goalSignPoint = t;
  // K1893：場所か味方を指す段だけ、任務の行き先までの残りを置く（曲がり角・行軍の序の着く所を通る時は、そこまで＋そこから先。敵を指す段は人数で見せる）。
  //   ついて行く味方のそば（30m 内）では出さない（いつも 10m と出たままになる）
  const saki = jo ? normal : aim;
  hud.goalEn = Math.hypot(t.x - me.pos.x, t.z - me.pos.z);   // 白い円（goal_ring.js が▼の足もとに敷く）までの距離
  if (saki && Number.isFinite(saki.x) && !saki.enemy && !(saki.unit && saki.unit.team !== me.team)) {
    const d1 = Math.hypot(t.x - me.pos.x, t.z - me.pos.z) + (saki === t ? 0 : Math.hypot(saki.x - t.x, saki.z - t.z));
    if (!saki.unit || d1 >= 30) hud.goalNokori = d1;
  }
  if (!el) build(root);
  if (el.parentNode !== root) root.appendChild(el);
  // 12/19 F10（重さ k06・?f10gs=1・既定は切）：着いた所・行き先に立つ間は、ここで出した札を下の二つの決まりがすぐ隠し、毎コマ hidden を出して戻していた（属性の変わり二つ／コマ）。
  //   :has の置き換え（has_shim.js）が変わりのたびに札に関わる決まりを調べ直し、関ヶ原で一コマ約八十回の要素の探しになっていた。出すのを二つの決まりの後へ回す（最後の形は同じ）
  if (!F10GS) el.hidden = false;
  root.classList.add('gs-seen');
  const p = rt.player.u.pos;
  const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
  // 一度着いた場所の案内は、斬り合いで離れても出し直さない。次の任務は別に覚える。
  if (!t.unit && t.hideAfterArrival) {
    let arrived = arrivedPlaces.get(rt);
    if (!arrived) { arrived = new Set(); arrivedPlaces.set(rt, arrived); }
    // 段の番号（arrivalId）がある時はそれだけで覚える。動く相手（毛利の先鋒）を指す行き先は毎コマ座標がずれ、着いた後も出直した（K035 11/13 係三）
    const key = t.arrivalId != null ? `id:${t.arrivalId}` : `:${t.label || ''}:${t.x}:${t.z}`;
    if (d < 6) arrived.add(key);
    if (arrived.has(key)) return hide();
  }
  // 11/8 critic60 関ヶ原（五2）：行き先に立っている間は、自分の頭の真上に金の▼（輪に見えた）を出さない
  if (!t.unit && !rt.def.goalSignGroundPin && d < (t.hideDistance ?? 6)) return hide();
  if (F10GS) el.hidden = false;
  // 矢印は画面へ重ね、地形や兵に隠れないようにする。
  let path = '';
  // 頭上の▼と呼び名
  const u = t.unit;
  const enemy = !!u && u.team !== me.team || !!t.enemy;
  const follow = !!u && !enemy;
  if (el._follow !== follow) { el._follow = follow; el._tag.classList.toggle('follow', follow); el._tw = 0; }
  if (el._enemy !== enemy) {
    el._enemy = enemy;
    el._sword.style.display = enemy ? 'block' : 'none'; el._tw = 0;
  }
  // def.goalEnemyNoFlag（根白坂 11/18）：相手を指す間は行き先の旗の箱を出さない（名・✕✕・▼で一人。kaito AN「一人の相手には札一つ」）
  // K1897（aimi 12/31「このフラグマークいらない」）：黒い四角の旗の印は全戦で出さない。行き先は地面の矢印と右上の地図で分かる。相手の頭上の印は残す。?k1897=0 で前
  const noFlag = K1897 || enemy && !!rt.def.goalEnemyNoFlag;
  if (el._noFlag !== noFlag) { el._noFlag = noFlag; el._flag.style.display = noFlag ? 'none' : ''; el._tw = 0; }
  const gy = u ? u.pos.y : t.y ?? groundAt(rt.world, t.x, t.z, p.y);
  const groundPin = rt.def.goalSignGroundPin && !unit;
  const top = groundPin ? gy + .12 : gy + (u ? (u.mounted ? 3.9 : 3.1) : 4.1);   // ピンの先端は行き先の土に固定する。
  let x, y, edge = false, ang = 0;
  const W = VIEW.w, H = VIEW.h, m = 70;
  const seen = proj(rt, t.x, top, t.z);
  if (seen && v.x > m && v.x < W - m && v.y > 60 && v.y < H - 80) { x = v.x; y = v.y; }
  // 前にあって画面の上へはみ出す行き先（高い本丸など）は、上向きの矢印にせず、上の縁の▼のまま示す（五3「矢印は使わない」。11/5 伏見）
  else if (!rt.def.goalSignNoEdge && seen && v.x > m && v.x < W - m && v.y <= 60) { x = v.x; y = 60; edge = true; ang = 0; }
  else {
    if (rt.def.goalSignNoEdge) return hide();
    // 画面の外：自分から見た相手の向きを、画面の縁へ写す
    const camDir = rt.camera.getWorldDirection(dir);
    const yaw = Math.atan2(camDir.x, camDir.z);
    const right = -Math.cos(yaw) * dx + Math.sin(yaw) * dz, fwd = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
    ang = Math.atan2(right, fwd);   // 0 が前（画面の上）
    // 真後ろの行き先を下の中央へ出すと、主人公の背中が目的地に見える。
    // 後ろは左右の縁へ寄せる（河田の確認表・五3）。
    const ex = Math.sin(ang), ey = -Math.cos(ang);
    const kx = ex ? ((ex > 0 ? W - m : m) - W / 2) / ex : Infinity, ky = ey ? ((ey > 0 ? H - 90 : 70) - H / 2) / ey : Infinity;
    const k = Math.min(Math.abs(kx), Math.abs(ky));
    x = W / 2 + ex * k; y = H / 2 + ey * k; edge = true;
    if (fwd < 0) x = right >= 0 ? W - m : m;
  }
  // K1348（遊んだ人の声 S5「次にやることが行き先に被る」）：行き先そのものが右上の任務の札の下に来た時は、▼を札の外へ押し出さず（違う所を指す）、
  //   札を薄くして▼を本当の行き先の真上に出す。12/18 の直し（cardThru）はピンだけに効き、頭上の▼で示す大半の戦には効いていなかった
  let hudAll = gsRects(hud, root) || [];
  if (K1348) {
    const B = progBox(hud, W, H), o = B?.el && root.getBoundingClientRect ? gsOrigin(root) : null, r = B?.one[0];
    // 行き先が画面の上の縁に少し掛かるだけの時（v.y≦60 で上向きの矢印に替わる）も、札の下なら矢印へ替えず同じ所を指す
    const top0 = edge && ang === 0 && seen && v.y <= 60 && v.y > -30 && x === v.x;
    const thru = !!B && (!edge || top0) && cardThru(B.el, r, x + o.dx, y + o.dy, true, true);
    // 12/25 mi-d：札は薄くしない。行き先が札の下の時は、札のすぐ下に上向きの矢印で出す（下の「縁の印は札を避ける」が札の下へ送る）
    if (K1225FUDA && !!B && (!edge || top0) && cardUnder(r, x + o.dx, y + o.dy)) { edge = true; ang = 0; }
    if (thru) {
      B.el._gsThru = performance.now(); edge = false;
      // 12/24 クラウド 上田の持ち主（act bot --mobile 0539 の 555秒 874×402★：札を任務の札の上に透かす時、任務の札に掛かる四角を全部外していたので、
      //   すぐ下の右上の地図（#jk-map・周り十八画素の空き付き）も外れ、260×144 の札が地図に重なった）→ 地図の四角は外さない。?k1224jkm=0 で前
      hudAll = hudAll.filter((q) => (q.jkMap && !K1224JKM_OFF) || !(q.right + o.dx > r.left && q.left + o.dx < r.right && q.bottom + o.dy > r.top && q.top + o.dy < r.bottom));
    } else if (B?.el._gsThru) { B.el._gsThru = 0; cardThru(B.el, r, 0, 0, false, true); }
  }
  // 上端へ出す経路も札を避ける。札を残す戦では、画面内の場所の印も同じように避ける。
  // 八尾・若江では上端と画面内の印だけこの処理を通らず、目標や釦に重なっていた。
  if (edge || rt.def.keepBattleSigns && !unit) {
    for (const r of hudAll) if (x + 60 > r.left && x - 60 < r.right && y + 22 > r.top && y - 22 < r.bottom) y = r.bottom + 26 <= H - 90 ? r.bottom + 26 : Math.max(30, r.top - 26);
  }
  // def.goalSignNameOnly（稲生）：名のある相手が画面に見えている間は、頭上の名札と赤い▼だけにして金の▼を重ねない（kaito AN「一人の相手には札一つ」）
  if (!unit && !edge && u?.name && rt.def.goalSignNameOnly) return hide();
  if (el._edge !== edge) { el._edge = edge; el._tw = 0; el._tag.classList.remove('bob'); }
  // 人名の別札を出さず、目標の印に呼び名を添える。
  // 11/8 critic60（十三1・九1）：名の無い相手に「狙う敵」と書かない。字は名と「80m」だけ
  // 11/14 クラウドB：「ねらい」の字も出さない（kaito 10/23 字は名前と人数だけ。岩村60秒の写真で無名の相手に「ねらい」）。名の無い相手は印だけ、名のある相手は名だけ
  const label = enemy ? rt.def.goalSignUnitNoLabel ? '' : (edge ? normal?.label || u?.name || '' : u?.name || '') : rt.def.goalPinNoLabel ? '' : placeName(rt, t) || '';   // def.goalPinNoLabel：場所の▼に字を出さない（K104 金ヶ崎 11/14 司令塔）
  // 名前・距離を一つにまとめ、画面の内外で同じ相手を案内する。
  // 11/13 K288（kaito 11/7「距離45m を書かない」）：天王寺の「毛利の先鋒 10m」をここで出していた。距離の字は付けず名前だけ（MB係四）
  // 11/17 K358（稲生の写真）：行き先の札に「ここへ・」が付き四つ重なっていた→場所の名だけ。K358（n-map・刀根坂）：画面の外の場所の行き先は縁の矢印だけで字を出さない
  // 11/19 クラウド kaito2（見た目の見回り・根白坂 874×402 の200秒）：狙う相手の頭上に命の棒付きの名札（field_signs.js）が出ている時、
  //   この印の札にも同じ名が出て「島津忠隣」が二枚並んだ→頭上の名札が出ている名は、印の札では字を出さず印だけ
  let dup = false; if (enemy && !edge && label) { try { dup = !!fieldNamesShown(rt)?.has(label); } catch (e) { dup = false; } }
  const shown = dup ? '' : enemy ? label : edge ? '' : label && awanai(rt._fudaJi, label) ? '' : label;
  el._moto = dup || (edge && !enemy) ? '' : label; el._mokuhyo = t;
  // 11/19 根白坂の持ち主（⑥ 300秒の写真：忠隣に白枠・▼・輪が重なり具足が隠れた）：def.goalEnemyNoFrame の戦は相手を枠で囲まず、名と頭上の印だけ
  // 12/11 kaito 実機 11「狙う敵を四角で囲むのをやめる」：全戦で相手を枠で囲まず、頭上の印だけ（?k1211_11=0 で前）
  const frame = !K1211_11 && !rt.def.goalEnemyFlag && !rt.def.goalEnemyNoFrame && enemy && u && !edge && u.mesh?.visible !== false && !u.camHidden ? hud.measurePersonFrame(u, rt) : null;
  // 今の相手一人だけを囲む。周囲の敵の三角・味方の丸とは形で区別する。
  el._frame.hidden = !frame;
  if (frame) {
    el._frame.style.left = ((frame.left + frame.right - Math.max(44, frame.right - frame.left)) / 2) + 'px';
    el._frame.style.top = frame.top + 'px';
    el._frame.style.width = Math.max(44, frame.right - frame.left) + 'px';
    el._frame.style.height = Math.max(56, frame.bottom - frame.top) + 'px';
    x = (frame.left + frame.right) / 2; y = frame.top - 8;
  }
  // 11/19 cloud-06（小牧 200秒の写真・844×390 で数を取った）：行き先が本人の真っ直ぐ先（14m）にあると、場所の名・旗・▼の札が
  //   本人の体（足から頭）の上に重なり体が隠れた。mission_pin の頭上げ（d931053・森部）と同じく、場所の札は本人の頭の上へ上げる
  if (!edge && !frame && !enemy && !groundPin && rt.player.u.alive && proj(rt, p.x, p.y + 2.1, p.z)) {
    const hx = v.x, hy = v.y;
    if (proj(rt, p.x, p.y, p.z)) {
      const fy = v.y, half = Math.max(22, (fy - hy) * 0.35);
      if (Math.abs(x - hx) < half && y > hy - 6 && y < fy + 10) y = hy - 6;
    }
  }
  // 11/28 クラウド伏見の持ち主（K516・?lang=en の act bot 700秒：⑪の札「本丸の火」が日本語のまま見張りに拾われた。辞書には有り、
  //   札を書いたその一コマは画面の訳し（MutationObserver）より先に見られる）：英語の時は書く時に訳してから入れる
  if (shown !== el._label) { el._label = shown; const txt = shown && isEn() ? enNoun(shown) : shown; el._name.textContent = txt; el._name.hidden = !txt; el._tw = 0; }   // K516 12/02 kaito2 毎時：英語で訳の無い札の字（北条 h02『寄せる上杉の先手』）は出さず印だけ（enNoun と同じ決まり）
  el._tri.style.display = K1475 || enemy && !edge || groundPin && (!edge || t.arrived) ? 'none' : '';
  // ▼指定の戦では、画面外でも形を回さず縁の位置で行き先を示す。
  el._tri.style.transform = edge && !rt.def.goalSignTriangle ? `rotate(${ang + Math.PI}rad)` : '';
  el._tri.style.clipPath = rt.def.goalSignTriangle ? 'polygon(0 0,100% 0,50% 100%)' : '';
  el._tri.style.width = edge ? '30px' : ''; el._tri.style.height = edge ? '26px' : '';
  el._tri.style.border = edge ? '0' : ''; el._tri.style.background = edge ? '#fff3ba' : '';
  // 11/19 クラウド k365-cloud-07（諏訪原200秒 874×402：大将「今福浄閑」の名・✕・旗の札が守るの釦に 73×39 重なった）：
  //   札の丈は初めに測ったままで、後から名と✕が付いて背が伸びても小さい札として釦を避けていた。半秒ごとに測り直す
  const twNow = performance.now();
  if (K727_GS && !el._twRO && !window.__apx?.k727gs0) { el._twDirty = true; el._twRO = new ResizeObserver(() => { el._twDirty = true; }); el._twRO.observe(el._tag, { box: 'border-box' }); }
  if (!el._tw || el._twH !== VIEW.h || el._twW !== VIEW.w || el._twEdge !== edge || (el._twRO && !window.__apx?.k727gs0 ? el._twDirty || twNow - (el._twT || 0) > 3000 : twNow - (el._twT || 0) > 500)) {
    el._twDirty = false;
    el._tw = el._tag.offsetWidth || 24; el._th = el._tag.offsetHeight || 20; el._twGuess = !el._tag.offsetWidth;
    el._twH = VIEW.h; el._twW = VIEW.w; el._twEdge = edge; el._twT = twNow;
  }
  const tw = el._tw, th = el._th;
  // 11/17 クラウド K358 河田 874×402：札が隠れている間（幅 0）に測った仮の幅 24 を覚えたままにすると、長い名（「百々綱家の隊」）の札が
  //   右上の任務の札を避けきれずに重なった。測れなかった時は覚えず、次のコマで測り直す
  if (el._twGuess) el._tw = 0;
  // 縁の札は中心を基準に描く。下半分も含めて釦・顔・画面端を避ける。
  // 11/17 クラウド K358 岐阜 874×402：縁の札は向きへ回した矢じりが箱の外へはみ出し、左下の「やり」の釦にかかった。上下に回した分の余白を足す
  const above = edge ? th / 2 + 6 : th, below = edge ? th / 2 + 14 : 5;
  if (rt.def.goalSignNoEdge) {
    // 山中城：札全体が収まらない時は縁へ押し戻さず隠す。▼は行き先の真上を保つ。
    const sa = safeInsets(), left = x - tw / 2, right = x + tw / 2, top = y - th, bottom = y + 5;
    if (left < sa.left + 8 || right > W - sa.right - 8 || top < sa.top + 8 || bottom > H - sa.bottom - 8 ||
      hudAll.some((r) => right > r.left && left < r.right && bottom > r.top && top < r.bottom)) {
      el._sx = el._sy = null;
      return hide();
    }
    // 避けた位置や前の行き先から補間すると、釦を横切ったり別の場所を指したりする。
    el._sx = x; el._sy = y; el._sEdge = edge;
  } else {
    // 携帯の切り欠きにも札の名を隠さない。補間後も同じ余白を保つ。
    const sa = safeInsets(), minX = sa.left + tw / 2 + 8, maxX = W - sa.right - tw / 2 - 8;
    x = Math.max(minX, Math.min(maxX, x));
    const minY = sa.top + above + 8, maxY = Math.min(H - sa.bottom - 80, H - sa.bottom - below - 8);
    y = Math.max(minY, Math.min(maxY, y));
    // 画面の中の▼も、右上の進み具合の札などの四角に重なる時は、札の下へずらす（全戦・fix_inaba_1105 の bot「#h-prog と ▼ が重なる」）
    // 11/8 critic60 関ヶ原（五3）：画面の縁の▼も、縁へ寄せた後に左上の音・止める・設定の釦に重ねない（前の避けは縁へ寄せる前だけだった）
    // 11/16 クラウドせ 三方ヶ原 874×402：一度の見回りでは、右上の目標（#mk-goals）の下へずらした先で次の札に当たり、
    //   その札の上へ戻されて目標に重なったままだった。重ならなくなるまで見回し、三度目からは札の左へ逃がす
    const hrs = gsPlace && hudAll === gsRectOut ? gsPlace : hudAll;
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const hr of hrs) {
        const top = y - above, bot = y + below;
        if (x + tw / 2 > hr.left && x - tw / 2 < hr.right && bot > hr.top && top < hr.bottom) {
          moved = true;
          const ny = hr.bottom + 6 + above;
          // 11/11 クラウドか 姉川 874×402：左下の命の札（#jk-vit）は下へも左へも逃げ場が無く、縁の▼が札に乗ったままだった。下が無理なら札の上へ
          const uy = hr.top - 6 - below, lx = hr.left - tw / 2 - 8;
          if (pass < 2 && ny <= maxY) y = ny;
          else if (lx >= minX) x = lx;
          else if (uy >= minY) y = uy;
          // 11/18 クラウド sune 874×402：背の高い札（名・旗・↓で116画素）が左の縁で、左上の保存・止める・設定と左下のやり・刀の釦の間に入らず、
          //   上へも下へも左へも逃げられずに釦へ乗ったままだった（強右衛門の脱出 40秒）。その時は札の右へ逃がす
          else if (hr.right + tw / 2 + 8 <= maxX) x = hr.right + tw / 2 + 8;
          else x = Math.max(minX, lx);
        }
      }
      if (!moved) break;
    }
    // 11/19 cloud-06（小牧 844×390：行き先が本人の真っ直ぐ先14m）：頭の上の札が右上の任務の札を避けて下へ押され、本人の体の上に乗った。
    //   避けた先が本人の体（頭から足）に重なる時は、高さを頭の上に戻し、ぶつかる札の左へ逃がす（左が無理なら右）
    let bodyR = null;
    if ((MK18G || (!enemy && !frame)) && rt.player.u.alive && proj(rt, p.x, p.y + 2.1, p.z)) {
      const hx = v.x, hy = v.y;
      if (proj(rt, p.x, p.y, p.z)) {
        const fy = v.y, half = Math.max(22, (fy - hy) * 0.35);
        if (MK18G) bodyR = { left: hx - half, right: hx + half, top: hy, bottom: fy };
        if (x + tw / 2 > hx - half && x - tw / 2 < hx + half && y + below > hy && y - above < fy) {
          y = Math.max(minY, Math.min(y, hy - below - 4));
          for (const hr of hrs) {
            if (!(x + tw / 2 > hr.left && x - tw / 2 < hr.right && y + below > hr.top && y - above < hr.bottom)) continue;
            const lx = hr.left - tw / 2 - 8, rx = hr.right + tw / 2 + 8;
            if (lx >= minX) x = lx; else if (rx <= maxX) x = rx;
          }
          // 12/25 kasanari：左へ逃がした先が左上の釦（音・ホーム・途中保存）だった時は、その釦の下へ（三方ヶ原の徒歩・切り欠き 844 で音の釦に乗ったままだった）。?kasanari=0 で前
          if (KASANARI && Math.abs(x - hx) >= half + tw / 2) for (const hr of hrs) {
            if (x + tw / 2 > hr.left && x - tw / 2 < hr.right && y + below > hr.top && y - above < hr.bottom && hr.bottom + 6 + above <= maxY) y = hr.bottom + 6 + above;
          }
        }
      }
    }
    // 11/8 critic60 木津川（kaito「目標の名札が上下にめっちゃ動く」）：船の揺れ・札よけの段差で、札が一コマごとに上下へ跳ねた。
    //   小さな動きはなめらかに追わせ、大きく跳んだ時（画面の内外の切り替え・相手の替わり）だけすぐ移す
    // 11/19 クラウド 岐阜 800×450：遠い相手（地平の近く）は、背の高い札（名・✕・旗）が上の縁で押し下げられ、相手を囲む枠の上に乗って
    //   名の字が枠に切られた。札を枠の上に置けなかった時は枠を出さない（相手は名と▼で分かる）
    if (frame && y > frame.top - 6) el._frame.hidden = true;
    const clearX = x, clearY = y;
    if (el._sx == null || el._sEdge !== edge || Math.abs(x - el._sx) > 80 || Math.abs(y - el._sy) > 80) { el._sx = x; el._sy = y; el._sEdge = edge; }
    else { el._sx += (x - el._sx) * .3; el._sy += (y - el._sy) * .15; }
    // 名が長くなった時や画面幅が変わった時は、補間前の位置が札の実寸をはみ出す。
    // なめらかに動かした後も札全体を画面内へ収め、次のコマの起点も揃える。
    x = el._sx = Math.max(minX, Math.min(maxX, el._sx));
    y = el._sy = Math.max(minY, Math.min(maxY, el._sy));
    // 高遠の通し確認：札を避けた後の補間で、前の位置から任務の札へ戻っていた。
    // 重なる間だけ、既に避けてある位置を使い、次のコマもそこから動かす。
    if (hrs.some(r => x + tw / 2 > r.left && x - tw / 2 < r.right &&
        y + below > r.top && y - above < r.bottom)) {
      x = el._sx = clearX; y = el._sy = clearY;
    }
    // 束18：補間で体の上へ戻った時も、避けてある位置を使う
    if (bodyR && x + tw / 2 > bodyR.left && x - tw / 2 < bodyR.right && y + below > bodyR.top && y - above < bodyR.bottom) {
      x = el._sx = clearX; y = el._sy = clearY;
    }
  }
  // 本人の足元から向かう先へ、短い矢印一本。画面外は縁の矢印に任せる。
  // def.goalSignNoFootArrow：足元の矢印も描かない。行き先は頭上の▼一つ（K172・11/18 賤ヶ岳 持ち主の写真 450秒）
  if (!K1475 && !rt.def.goalSignNoFootArrow && !groundPin && !edge && d > 3 && proj(rt, p.x, p.y + .12, p.z)) {
    const sx = v.x, sy = v.y;
    if (proj(rt, t.x, gy + .12, t.z)) {
      const ax = v.x - sx, ay = v.y - sy, len = Math.hypot(ax, ay);
      if (len > 76) {
        const ux = ax / len, uy = ay / len, start = 24, end = Math.min(88, len - 24);
        const bx = sx + ux * start, by = sy + uy * start, tx = sx + ux * end, ty = sy + uy * end;
        const nx = tx - ux * 16, ny = ty - uy * 16;
        const left = Math.min(bx, tx) - 13, right = Math.max(bx, tx) + 13;
        const top = Math.min(by, ty) - 13, bottom = Math.max(by, ty) + 13;
        if (left > 8 && right < W - 8 && top > 8 && bottom < H - 8 &&
            !hudAll.some(r => right > r.left && left < r.right && bottom > r.top && top < r.bottom))
          path = K1496 ? yaD(tx, ty, Math.atan2(ux, -uy) * 180 / Math.PI, end - start) : `M${bx-uy*5},${by+ux*5}L${nx-uy*5},${ny+ux*5}L${nx-uy*12},${ny+ux*12}L${tx},${ty}L${nx+uy*12},${ny-ux*12}L${nx+uy*5},${ny-ux*5}L${bx+uy*5},${by-ux*5}Z`;
      }
    }
  }
  // 行き先は土に刺さる一本、到着後は同じ場所の輪。相手の剣と形を分ける。
  if (groundPin && (!edge || t.arrived)) {
    const r = t.arrived ? 14 : Math.max(9, Math.min(14, 220 / Math.max(1, d)));
    const cy = t.arrived ? y : y - r * 2;
    path = t.arrived
      ? `M${x-r},${cy}a${r},${r} 0 1,0 ${r*2},0a${r},${r} 0 1,0 ${-r*2},0 M${x-r+4},${cy}a${r-4},${r-4} 0 1,1 ${(r-4)*2},0a${r-4},${r-4} 0 1,1 ${-(r-4)*2},0`
      : `M${x},${y}L${x-r},${cy}a${r},${r} 0 1,1 ${r*2},0Z M${x-4},${cy-3}a4,4 0 1,0 8,0a4,4 0 1,0 -8,0`;
  }
  if (path !== el._d) { el._d = path; el._path.setAttribute('d', path); }
  el._tag.style.transform = `translate(${(x - tw / 2).toFixed(1)}px,${(y - (edge ? th / 2 : th)).toFixed(1)}px)`;
  // 12/24 クラウド今福の持ち主（act bot --mobile 0743 の640秒 ★「.gs-tag と #jk-map」三回・874×402。信貴山・真田丸・山中・河田も同じ★を戦ごとに直していた）：
  //   右上の隅で札よけが逃げ場を見つけられず、行き先の札が小さな地図に掛かったまま残る時は、その間だけ札を隠す（地図が同じ行き先を指す）。
  //   地図の四角は hudRects の半秒の控え（毎コマ DOM を読まない）。全戦の共通。?gsmap=0 で前の通り
  const lone = K1475 && edge;   // K1475：画面の外の行き先は地面の矢印だけで示す（向きの無い旗の箱を縁に残さない）
  if (!GS_MAP_OFF || K1475) {
    const m = GS_MAP_OFF ? null : hud.mapRect; let hit = lone;
    if (m && !hit) { const o = gsOrigin(root), L = x - tw / 2 + o.dx, T = y - (edge ? th / 2 : th) + o.dy; hit = L < m.right && L + tw > m.left && T < m.bottom && T + th > m.top; }
    // 12/31 小田原 874×402（描かずの通し 11 本中 1 本で二回）：上の両軍の数（#k1514）にも札が掛かったまま残った。同じ決めで隠す。?k1891b=0 で前
    const b = K1891B && !GS_MAP_OFF ? hud.barRect : null;
    if (b && !hit) { const o = gsOrigin(root), L = x - tw / 2 + o.dx, T = y - (edge ? th / 2 : th) + o.dy; hit = L < b.right && L + tw > b.left && T < b.bottom && T + th > b.top; }
    if (el._mapHit !== hit) { el._mapHit = hit; el._tag.style.visibility = hit ? 'hidden' : ''; }
  }
  // 武将の名札（field_signs.js）がこの札を避けられるように、札の四角を控える（揺れの5点も含める）
  const r = el._rect || (el._rect = { left: 0, right: 0, top: 0, bottom: 0 });
  hud.goalSignVisible = true;
  r.left = x - tw / 2; r.right = x + tw / 2; r.top = y - (edge ? th / 2 : th); r.bottom = y + (edge ? th / 2 : 5);
  if (lone) r.left = r.right = r.top = r.bottom = -999;   // 隠した札を名札に避けさせない
}
