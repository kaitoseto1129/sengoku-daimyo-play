// K1268（kaito 12/20「ミッションの矢印がよくわからない方向に向いてる時がある。大きい矢印でもう少しわかりやすく行先を示して」）：
//   これまでの行き先の印は、画面の端の楕円の上を滑る小さな矢印で、向きを毎秒5の遅さで寄せていたため、見回すと遅れて違う方を指し、
//   置き場も上・左右・下と動いて「どっちへ行くのか」が分かりにくかった。
//   画面の上の真ん中に一つだけ、大きな矢印を置き、本人から行き先への向き（カメラの向きから見た向き）を素早く指す。
//   上を指せば前へ、右を指せば右へ。行き先は生成り、討つ相手は褪せた朱。行き先が10m内・画面に何か出ている時は消す。字は出さない。
//   向きは mission_pin.js が選んだ行き先（rt._pinWant）をそのまま使うので、ピンと矢印が違う所を指す事は無い。
//   毎コマは角度を比べるだけで、1度より変わった時だけ DOM を書く。?k1268arrow=0 で前
import { K1496, YA, IRO, drawYa } from './k1495_iro.js';
import * as THREE from 'three';
import { Vector3 } from 'three';
import { stampShowing } from './guide_1218.js';
import { K1348 } from './mission_icons.js';
import { F72LEAK } from './f72_rows.js';
import { K1475 } from './k1475.js';
import { groundAt } from './floors.js';
import { K1510, yajiriTick, yajiriHide, yajiriDrop } from './k1510.js';
import { guidanceEnded } from './hud_common.js';
// 1/02 kaito2 フル乙（手取川 終わりの札の後ろに生成りの山形の矢じりが三つ残る・docs/specs/k0102_yaji_owari.md）：戦が自分で締める終幕（rt.flags.ending）は rt.over の前に勝ちの札が出る。
//   その間も地の矢印（k1510.js の＞＞＞）と行き先の大きな矢印が敷かれたままだった。▼・任務の札・行き先の丸（goal_ring.js K0102GR）と同じ物差し guidanceEnded で隠す。?k0102ye=0 で前
const K0102YE = typeof location === 'undefined' || !/[?&]k0102ye=0(&|$)/.test(location.search);
// K1380（kaito 12/23「矢印は下に薄く目印として欲しい、他の矢印は消して」・手本＝地面に描いた丸の中の矢印が道に点々と続く写真）：
//   上の大きな矢印・行き先の▼・画面の端の矢印はやめ、本人から行き先へ、地面に薄い丸の矢印を三つ並べる（行き先のピンは残す）。
//   形と材質は一つを使い回し、毎コマは置き場を書くだけ。?k1380=0 で前
export const K1380 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1380') : /[?&]k1380=0/.test(location.search));
export const K1427 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1427') : /[?&]k1427=0/.test(location.search));
// 文句の束19 の残り（12/29 kaito2）：道の途中の曲がり角（want.route）が 6m 内に入ると地面の矢印が休み、着いた絵も出ない（角は着く所でない）ので、
//   角の多い山道（小谷 874×402・90 秒）で「行き先はあるのに印が何も無い」が 8／30 枚あった。旗の時、角は 0.8m まで休まず、帯は手前へ寄せず前に敷いたまま角の向きを指す。
//   着く所（角でない行き先）は前のまま。?try=1 か ?mk1229c=1（?mk1229c=0 で前）
// K2003（テスター 1/1 桶狭間「ところどころで黄色い矢印が出るが、向きがすぐ変わって一貫性がない」・docs/specs/jp89_tester_2_0101.md）：
//   上の直しは 12/28 に関所を通ったのに ?try=1 の陰のままで、皆の画面では角のたびに矢印が消えて出直していた（桶狭間 360 秒で 消える 41 回のうち 27 回・出直し 34 回）。
//   皆の既定にする（中身は一字も変えない）。?mk1229c=0 で前
export const MK19C = typeof location !== 'undefined' && !/[?&]mk1229c=0(&|$)/.test(location.search);
const G = { list: null, scene: null, t: 0, nh: false, nx: 0, nz: 0, nt: 0 };
function groundMake(rt) {
  if (G.list && G.scene === rt.scene) return G.list;
  groundDrop();
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  if (K1496) {   // K1496（kaito 12/25「矢印も世界観を統一して」）：和紙の丸に朱の縁、墨の筆で引いた矢。道の標識の形をやめる
    const e = c.createRadialGradient(64, 64, 20, 64, 64, 61); e.addColorStop(0, 'rgba(236,228,210,.94)'); e.addColorStop(.86, 'rgba(216,200,165,.9)'); e.addColorStop(1, 'rgba(216,200,165,.55)');
    c.fillStyle = e; c.beginPath(); c.arc(64, 64, 58, 0, Math.PI * 2); c.fill();
    c.lineCap = 'round'; c.strokeStyle = IRO.shu;   // 朱の輪は筆の一回し（入りは太く、終わりは細くかすれる）
    for (let k = 0; k < 40; k++) { c.lineWidth = 8.5 - k * .15; c.beginPath(); c.arc(64, 64, 55 - (k > 30 ? (k - 30) * .25 : 0), -1.9 + k * .15, -1.9 + (k + 1.1) * .15); c.stroke(); }
    drawYa(c, 64, 64, 0, 88, IRO.sumi, 'rgba(236,228,210,.9)', 6);
  } else if (K1427) {   // K1427（kaito 12/24「もっとみやすいように色味をあげて」）：濃い金の丸に黒い縁、白い矢印に黒い縁。草や土の上でも浮く
    c.fillStyle = 'rgba(255,190,40,0.85)'; c.beginPath(); c.arc(64, 64, 58, 0, Math.PI * 2); c.fill();
    c.lineWidth = 6; c.strokeStyle = 'rgba(40,20,0,0.9)'; c.stroke();
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,245,200,1)'; c.beginPath(); c.arc(64, 64, 53, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(64, 14); c.lineTo(106, 60); c.lineTo(79, 60); c.lineTo(79, 110); c.lineTo(49, 110); c.lineTo(49, 60); c.lineTo(22, 60); c.closePath();
    c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 5; c.strokeStyle = 'rgba(60,25,0,0.95)'; c.stroke();
  } else {
  c.fillStyle = 'rgba(240,215,140,0.55)'; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill();
  c.lineWidth = 4; c.strokeStyle = 'rgba(255,240,190,0.9)'; c.stroke();
  c.fillStyle = 'rgba(255,255,245,1)'; c.beginPath(); c.moveTo(64, 16); c.lineTo(104, 60); c.lineTo(78, 60); c.lineTo(78, 108); c.lineTo(50, 108); c.lineTo(50, 60); c.lineTo(24, 60); c.closePath(); c.fill();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(2.2, 2.2); geo.rotateX(-Math.PI / 2);
  G.list = []; G.scene = rt.scene;
  // 12/23 kaito「矢印三つはどこ見ればいいかわからないから、一つにまとめて」：足元の前に一つだけ（少し大きく）
  for (let i = 0; i < 1; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.3, depthWrite: false, fog: false }));
    m.renderOrder = 2; m.visible = false; m.frustumCulled = false; rt.scene.add(m); G.list.push(m);
  }
  return G.list;
}
function groundDrop() { if (K1510) yajiriDrop(); if (G.list) for (const m of G.list) { m.parent?.remove(m); m.material.dispose(); } if (G.list?.[0]) { G.list[0].geometry.dispose(); G.list[0].material.map?.dispose(); } G.list = null; G.scene = null; }
function groundHide() { if (K1510) yajiriHide(); if (G.list) for (const m of G.list) m.visible = false; }
const nA = new Vector3(), nB = new Vector3(), nC = new Vector3(), mB = new THREE.Matrix4();
// K1938（aimi 1/1「ミッションのための行き先の矢印も出てこない時がある」）：地面の矢印は行き先の 5〜6m 手前で消していたが、着いたとみなす輪は 2〜4m の所が多く、
//   その間（輪の外なのに矢印なし）は印が一つも無かった。場所が行き先の時は、輪に入るまで矢印を残す（相手・隊・道・付いて行くは今のまま）。?k0101yaji=0 で前
const K0101YAJI = typeof location === 'undefined' || !/[?&]k0101yaji=0(&|$)/.test(location.search);
const tokoro = (w) => K0101YAJI && !w.enemy && !w.unit && !w.route && !w.follow && Number.isFinite(w.r);
// K2003（テスターの声 1/1 桶狭間「黄色い矢印の向きがすぐ変わって一貫性がない」）：動く行き先（敵の備・先を歩く組）が 6m の境を行き来すると、矢印が消えては三秒の内にまた出た。
//   近くて消えた後は、同じ行き先が二 m 余分に離れるまで出さない（行き先そのものが 5m より替わった時はすぐ出す）。道の角（route）は今のまま。
//   01/02 七十本目：輪に入るまで残す場所（K1938 の tokoro）は、行き先が「場所⇄目の前の敵」と替わるたび・輪の縁を出入りするたびに 2〜4m の所で点滅した（墨俣 256 秒で 18 回）。
//   近くで消えた後は、同じ場所（5m の内）が一秒続いてから出す（一秒で必ず出る＝K1938 の「印が一つも無い」には戻さない）。?k2003hy=0 で前
const K2003HY = typeof location === 'undefined' || !/[?&]k2003hy=0(&|$)/.test(location.search);
const nobi = (w) => K2003HY && G.nh && !w.route && !tokoro(w) && Math.hypot(w.x - G.nx, w.z - G.nz) < 5 ? 2 : 0;
const kieta = (w) => { G.nh = !w.route; G.nx = w.x; G.nz = w.z; G.nt = 0; };
function groundTick(rt, dt, want) {
  if (!want || !Number.isFinite(want.x) || blocked(rt) || !K1475 && (want.arrived || want.defend)) { groundHide(); return; }
  const me = rt.player.u.pos, gx = want.x - me.x, gz = want.z - me.z, d = Math.hypot(gx, gz);
  if (K1510 && tokoro(want) && d < 6) {
    if (d < Math.max(0.8, Math.min(6, want.r))) { kieta(want); groundHide(); }
    else if (K2003HY && G.nh && Math.hypot(want.x - G.nx, want.z - G.nz) < 5 && (G.nt += dt) < 1) groundHide();
    else { G.nh = false; yajiriTick(rt, dt, want, gx / d, gz / d, d); }
    return;
  }   // K1938：輪に入るまで矢印を残す
  const kado = MK19C && want.route;
  if (d < (kado ? 0.8 : 6 + nobi(want))) { kieta(want); groundHide(); return; }
  G.nh = false;
  if (K1510) { yajiriTick(rt, dt, want, gx / d, gz / d, kado ? Math.max(d, 9.2) : d); return; }   // K1510：金の丸の代わりに土の上の＞＞＞
  const at0 = K1475 ? Math.min(4.5, d - 2) : 4.5;   // K1475：近くても消えず、行き先の手前まで指す
  const L = groundMake(rt), ux = gx / d, uz = gz / d, yaw = Math.atan2(ux, uz);
  G.t += dt || 0.016;
  for (let i = 0; i < L.length; i++) {
    const m = L[i], at = at0;
    if (!K1475 && at > d - 3) { m.visible = false; continue; }
    const x = me.x + ux * at, z = me.z + uz * at;
    m.position.set(x, groundAt(rt.world, x, z, me.y) + 0.07, z);
    if (K1475) {
      // 坂でも土に埋まらず寝る：前後と左右の土の高さから傾きを取る（段差・石垣の縁では傾けすぎない）
      const h = m.position.y - 0.07, cl = (q) => Math.max(-1, Math.min(1, q)), W = rt.world;
      const f = cl(groundAt(W, x + ux, z + uz, h) - h), b = cl(groundAt(W, x - ux, z - uz, h) - h), l = cl(groundAt(W, x + uz, z - ux, h) - h), r = cl(groundAt(W, x - uz, z + ux, h) - h);
      nC.set(-ux * 2, b - f, -uz * 2).normalize(); nA.set(uz * 2, l - r, -ux * 2).negate(); nB.crossVectors(nC, nA).normalize(); nA.crossVectors(nB, nC);
      m.quaternion.setFromRotationMatrix(mB.makeBasis(nA, nB, nC));
      m.position.y = h + Math.max(0, (f + b) / 2, (l + r) / 2) + 0.09;
    } else m.rotation.y = yaw + Math.PI;
    // 薄く、手前から奥へゆっくり明るさが流れる（走る向きを示す）
    m.material.opacity = K1427 ? 0.72 + 0.2 * (0.5 + 0.5 * Math.sin(G.t * 3)) : 0.26 + 0.12 * (0.5 + 0.5 * Math.sin(G.t * 3));
    m.visible = true;
  }
}
const ON = typeof location === 'undefined' || !/[?&]k1268arrow=0(&|$)/.test(location.search);

let el = null, svgArrow = null, svgEl = null;
// 12/25 mi-d（司令塔「樫井の任務の札の字に、矢印と旗の印が被っている」844×390）：この丸い矢印は画面の真ん中の上に固定で、右上の任務の札（#h-prog）の左の縁が
//   画面の真ん中まで来る携帯の横では、矢印の右半分が札の字（「味方 〇人」と任務の頭）に乗っていた。札に掛かる時だけ、矢印を札の左の縁の外（八画素あけて）へ寄せる。
//   測るのは半秒に一度・値が替わった時だけ書く。全戦共通・?k1225fuda=0 で前
export const K1225FUDA = typeof location === 'undefined' || !/[?&]k1225fuda=0(&|$)/.test(location.search);
const PL = { at: 0, ml: '', mt: '', mg: '' };
const FUDAMIGI = typeof location === 'undefined' || !/[?&]fudamigi=0\b/.test(location.search);
function place() {
  const now = performance.now(); if (now < PL.at) return; PL.at = now + 500;
  // K1514（kaito 12/26「旗の丸が三つ目の小札に被って読めない」）：真ん中の上の両軍のゲージと小札が出ている間は、小札の右横・任務の札の下へ置く
  //   （小札の下だと携帯の横では本人の頭に掛かった）。全戦共通
  const k = document.getElementById('k1514'), kr = k && !k.hidden ? k.getBoundingClientRect() : null;
  let mt = '';
  let ml = '', mg = '';
  const hp = document.getElementById('h-prog');
  // 札が測れない間（畳んでいる・描いていない）は前の置き場のまま（札が戻った時に真ん中へ跳ね戻らない）
  if (!kr?.width && PL.ml && (!hp || hp.hidden || !hp.getClientRects().length)) { PL.at = now + 150; return; }
  if (hp && !hp.hidden && hp.getClientRects().length) {
    const r = hp.getBoundingClientRect(), small = innerHeight <= 430, half = small ? 38 : 44, top = small ? 40 : 58, cx = innerWidth / 2;
    if (r.width > 0 && r.left < cx + half + 8 && r.right > cx - half && r.top < top + half * 2 && r.bottom > top) {
      const left = r.left - 8 - half * 2;   // 矢印の左の縁
      if (left >= 8) ml = Math.round(left - cx) + 'px';
      // 12/25 札が長い文で横に広がると、寄った矢印が左上の釦（ホーム・音）に乗る。その時は釦の列の下へ下げる（?fudamigi=0 で前）
      if (FUDAMIGI && ml) for (const b of document.querySelectorAll('#tc-home, #tc-aud, #tc-set, #tc-sound, #side-home, #side-aud, #side-set, #side-sound')) {
        const q = b.getBoundingClientRect();
        if (q.width && q.right > left && q.left < left + half * 2 && q.bottom > top) mg = Math.max(parseInt(mg) || 0, Math.round(q.bottom + 6 - top)) + 'px';
      }
    }
  }
  if (kr?.width) {
    const hr = hp && !hp.hidden && hp.getClientRects().length ? hp.getBoundingClientRect() : null;
    ml = Math.round(kr.right + 8 - innerWidth / 2) + 'px';
    mt = Math.round(Math.max(hr ? hr.bottom + 8 : 0, innerHeight <= 430 ? 66 : 100)) + 'px';
  }
  if (mt !== PL.mt) { PL.mt = mt; el.style.top = mt; }
  if (ml !== PL.ml) { PL.ml = ml; el.style.marginLeft = ml; }
  if (kr?.width) mg = '';
  if (mg !== PL.mg) { PL.mg = mg; el.style.marginTop = mg; }
  // 12/26 クラウド木津川口の持ち主（⑥ 270秒の写真 874×402：丸い矢印が頭上の名札「村上の侍頭」の「頭」の字に乗った）：
  //   頭上の名札（field_signs.js）が避けられるよう、矢印の四角を置き場の数から出して控える（DOM を測らない・半秒に一度）。?k1226arw=0 で前
  if (K1226ARW) {
    const small = innerHeight <= 430, half = small ? 38 : 44, cx = innerWidth / 2 + (parseInt(ml) || 0), ty = (parseInt(mt) || (small ? 40 : 58)) + (parseInt(mg) || 0);
    const R = el._rect || (el._rect = { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 });
    R.left = cx - half - 4; R.right = cx + half + 4; R.top = ty - 4; R.bottom = ty + half * 2 + 4; R.width = R.right - R.left; R.height = R.bottom - R.top;
  }
}
const K1226ARW = typeof location === 'undefined' || !/[?&]k1226arw=0(&|$)/.test(location.search);
const S = { a: null, shown: false, enemy: null, ang: null, blk: false, blkT: 0, blkRt: null };
const dirV = new Vector3();

function make() {
  if (el || typeof document === 'undefined') return el;
  const css = document.createElement('style');
  // K1294（kaito 12/21「行き先の矢印をもっと大きくして、行き先に正確に到着するように」）：64→88px（携帯の横 56→76px）。5m まで指し続ける
  css.textContent = '#k1268-arrow{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 58px);width:88px;height:88px;margin-left:-44px;pointer-events:none;z-index:31;transition:opacity .2s;}'
    + '#k1268-arrow[hidden]{display:none;}'
    // 12/25 K1604（Kaito mi-e・戸次川の始め 844×390 の写真）：開戦の札（#intro）が出ている間はコマが止まり、先に出た矢印が札の題の上に残っていた。札の間は CSS で隠す（?k1225cov=0 で前）
    + (/[?&]k1225cov=0(&|$)/.test(location.search) ? '' : 'body:has(#intro:not([hidden])) #k1268-arrow{visibility:hidden;}')
    + '#k1268-arrow svg{width:88px;height:88px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.6));will-change:transform;}'   // 12/23：回すのは絵の全体（影つきの絵を毎回描き直さず、描いた一枚を回すだけ）
   + '@media (max-height:430px){#k1268-arrow{top:calc(env(safe-area-inset-top,0px) + 40px);width:76px;height:76px;margin-left:-38px;}#k1268-arrow svg{width:76px;height:76px;}}';
  document.head.appendChild(css);
  el = document.createElement('div'); el.id = 'k1268-arrow'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  // 上を指す太い矢印
  el.innerHTML = '<svg viewBox="0 0 64 64"><g class="k1268-in"><circle cx="32" cy="32" r="29" fill="rgba(20,18,15,.38)" stroke="rgba(255,243,186,.35)" stroke-width="1.5"/>'
    + `<path d="${K1496 ? YA : 'M32 6L52 30H40V56H24V30H12Z'}" ` + 'fill="#fff3ba" stroke="var(--iro-sumi,#14120f)" stroke-width="3" stroke-linejoin="round"/></g></svg>';
  document.body.appendChild(el);
  svgArrow = el.querySelector('.k1268-in'); svgEl = el.firstChild;
  return el;
}

function blocked(rt) {
  if (rt.over || rt.choice || rt.hud?.introWaiting || !rt.player?.u?.alive) return true;
  if (K0102YE && guidanceEnded(rt)) return true;
  if (stampShowing()) return true;   // K1348：任務が済んだ印の間は、同じ所の矢印を休ませる
  if ((rt.player?.gunViewK || 0) > 0.3) return true;   // K1301：鉄砲を覗いている間は出さない
  if (rt._prologue && !rt._prologue.lost || rt.cine || rt.cinematic || rt.photoMode || rt._photo) return true;
  if (typeof document === 'undefined') return true;
  // 12/23 念のための軽くする直し（測ると一コマ 0.02ms ほどで、姉川 +17% の元ではない）：offsetParent は読むたびに画面の並べ直しを強いる。毎コマ四回読んでいたので、四分の一秒に一度だけ見て覚える
  const now = performance.now();
  if (now < S.blkT && S.blkRt === rt) return S.blk;
  S.blkT = now + 250; S.blkRt = rt;
  return S.blk = coverOpen();
}
function coverOpen() {
  const vis = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.style.display !== 'none' && e.offsetParent !== null; };
  if (vis('intro') || vis('pause') || vis('bigmap') || vis('screen')) return true;
  const hud = document.getElementById('hud');
  if (hud && (hud.hidden || hud.style.display === 'none' || hud.classList.contains('hidden'))) return true;
  return false;
}

// K1815・K1888（aimi 12/29「上の守りのマークがいらない」・12/31「戦いの丸いマーク削除して、全部の戦いに二度と出さないで」）：着いた後の丸い絵（盾・槍・旗）は作りごと消した。
//   戻す旗も置かない。見張り＝tools/k1888_maru.test.mjs
function hide() { if (S.shown && el) { el.hidden = true; S.shown = false; } S.a = null; }

export function arrowTick(rt, dt) {
  if (!ON || !rt?.camera) return;
  const want = rt._prologue?.lost || rt._pinWant;   // K1886：序で道を外れた時は道の先（march_prologue.js）
  if (!want || !Number.isFinite(want.x) || blocked(rt)) { hide(); groundHide(); return; }
  const me = rt.player.u.pos, gx = want.x - me.x, gz = want.z - me.z;
  const dist = Math.hypot(gx, gz);
  if (K1348 && !want.enemy && !want.unit && !want.route && !want.follow && dist < (tokoro(want) ? Math.max(0.8, Math.min(12, want.r)) : Math.max(5, Math.min(12, want.r ?? 6)) + nobi(want))) {
    kieta(want); hide(); groundHide(); return;
  }
  if (K1380) { hide(); groundTick(rt, dt, want); return; }   // 矢印は地面の薄い目印だけ（着いた後の絵は矢印ではないので、上の K1348 が先）
  if (dist < 5) { hide(); return; }
  rt.camera.getWorldDirection(dirV);
  const yaw = Math.atan2(dirV.x, dirV.z);
  // 画面の上を前・右を右とした向き（mission_pin.js の端の印と同じ計算）
  const dx = -gx * Math.cos(yaw) + gz * Math.sin(yaw);
  const dy = -(gx * Math.sin(yaw) + gz * Math.cos(yaw));
  const target = Math.atan2(dx, -dy);   // 0＝上、右回り
  if (S.a == null || S.key !== want.key) { S.a = target; S.key = want.key; }
  else { let d = target - S.a; d = Math.atan2(Math.sin(d), Math.cos(d)); S.a += d * Math.min(1, (dt || 0.016) * 14); }
  if (!make()) return;
  if (K1225FUDA) place();
  if (!S.shown) { el.hidden = false; S.shown = true; }
  const enemy = !!want.enemy;
  if (S.enemy !== enemy) { S.enemy = enemy; svgArrow.lastChild.setAttribute('fill', enemy ? '#c0604e' : '#fff3ba'); }
  const deg = S.a * 180 / Math.PI;
  if (S.ang == null || Math.abs(deg - S.ang) > 1) { S.ang = deg; svgEl.style.transform = `rotate(${deg.toFixed(1)}deg)`; }
}
// 12/23 クラウド F72（K564・?f72leak=1 の時だけ）：四分の一秒の控えの S.blkRt・S.enemy が、戦を出た後も前の戦（rt）とその兵を掴んでいた（本能寺の出入りのヒープの写しで名指し）。戦を出る時（battle.js の dispose が呼ぶ）に放す
export function arrowHide() { hide(); groundDrop(); if (F72LEAK) { S.blkRt = null; S.blkT = 0; S.enemy = null; } }
