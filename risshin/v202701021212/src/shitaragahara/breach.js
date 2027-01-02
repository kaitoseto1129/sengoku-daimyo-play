// ======================================================================
// 設楽原の決戦　戦況の変わり目（6〜9分）「山県昌景の赤備えの柵破り」（docs/shitaragahara_spec_1109.md 19 第二波）
//   真田が大宮前で崩れた直後、大宮前と柳田前の間の柵（口の無い所）へ山県昌景の赤備え（騎馬と徒歩）が寄せ、一の柵・二の柵を押し倒す。
//   破れ目から柵の内へ入った赤備えを、組と予備の槍組で押し返す（柵の内の斬り合い）。同じ時に柳田前へ原昌胤が寄せる（二つの区画を走る）。
//   山県昌景は中盤の最大の強敵。討てば赤備えの大旗が倒れ、隊の気が崩れる（meisho.js）。命は普通の将のまま（体力で時を伸ばさない）。
// 兵は赤備え二十一人と二の備二十人。破れ目は柵の二つの区画（三十メートル）。字は台詞と任務の一行だけ。
// ======================================================================
import { isTouch } from '../touch.js';
import * as THREE from 'three';
import { enemyGroup, SH, shPos } from './side.js';
import { sfx } from '../audio.js';
import { shooters } from './plus.js';
import { lordGrace, shLordNews } from './saigo.js';
import { shooterNear } from '../k745_shooter.js';
const K1211SH = !(typeof location !== 'undefined' && /[?&]k1211sh=0/.test(location.search));
const K1212BW = !(typeof location !== 'undefined' && /[?&]k1212bw=0/.test(location.search));
// K835 の19番：山県が生きたまま退いた回は、札を「討つ」のまま済にしない（?k835t=0 で前）
const K835T = !/[?&]k835t=0(&|$)/.test(globalThis.location?.search || '');
const K1212YG = !(typeof location !== 'undefined' && /[?&]k1212yg=0/.test(location.search));
const K1212LG = !(typeof location !== 'undefined' && /[?&]k1212lg=0/.test(location.search));
// 12/19 13 UTC クラウド 設楽原の持ち主（act bot --mobile 1250：赤備えを出してから柵が破れるまで 213秒・本人は破れ目で敵無しのまま百七十秒＝「斬り合う相手が少なくて退屈」の根）：
//   描かずに測ると、共通の spawn_hide（新しい備は布陣の陣から歩かせる）が先に出た山県昌景だけを武田の奥の陣 (589,342) へ移し、続きの二十人は持ち場 (96,-139) に出たまま、
//   組は大将を待って八十秒ほぼ動かなかった。赤備えの二組は本人から百四十m 余り先の段丘の奥（x+54）で組み、そこから歩いて寄せる（見える所には出さない・popOk で陣へ移さない）。?k1219po=0 で前
// 12/24 kaito2 毎時（K838 kaito 12/11「長篠、敵がいなかった」の残り）：本物の兵の上限（K1270・既定 150）を味方が先に埋め、破れ目の段の相手が
//   山県二十一→二人・二の備十三→一人・原十七→九人しか出ず、iPhone の真似で 184〜244秒は本人の百m 内の敵が一〜四人だった（描かずの数え _k838_e100.mjs）。
//   任務の相手の三組は書いた人数まで出し（共通の capKeep・天王寺 K359 と同じ手）、遠くで眠らせない。越えた分は同じ数だけ遠くの名の無い味方から外す
//   （b_shitaragahara.js の shFoeRoom・山は増やさない）。数の書き・並び・強さは同じ。武田編（SH.flip）は変わらない。?k1224shf=0 で前
export const K1224SHF = !(typeof location !== 'undefined' && /[?&]k1224shf=0(&|$)/.test(location.search));
const K1219PO = !(typeof location !== 'undefined' && /[?&]k1219po=0/.test(location.search));
const PO_DX = K1219PO ? 54 : 0;
const K1220NT = !(typeof location !== 'undefined' && /[?&]k1220nt=0/.test(location.search));
// 12/20 05 UTC クラウド 設楽原の持ち主（act bot --mobile 0520 の跡：本人が破れ目 (5,-139) に着いた後 209〜249秒、赤備え十二人・二の備八人が十〜二十五m 先（柵を挟まず）で
//   味方の槍と斬り合い、本人の前には来なかった＝本人の討ち 0）。本人が破れ目で四秒斬り合わずに立てば、二組を本人へ打ち掛からせる（laneIn と同じ手・三秒ごと）。?k1220in=0 で前
const K1223LB = !(typeof location !== 'undefined' && /[?&]k1223lb=0/.test(location.search));
const K1220IN = !(typeof location !== 'undefined' && /[?&]k1220in=0/.test(location.search));
// 1/01 クラウド設楽原（K1497・段ごとの本人の討ち）：本人が破れ目で五秒槍を合わせるだけで段が済み、討ち0の回があった（act bot 描かず 段3の本人の討ち 0〜2）。
//   本人が破れ目に着いてから一人も討たなければ段を閉じず、下の K1212BW の手（山県の名乗り・残りを本人へ）で本人へ寄せる。待つのは三十秒まで。?k0101b1=0 で前
const K0101B1 = !(typeof location !== 'undefined' && /[?&]k0101b1=0(&|$)/.test(location.search));

// 1/01 クラウド討0の係：上の三十秒と七十秒の打ち切り（cap）で討ち0のまま段が閉じる回が残った。二組に本人へ掛かれる敵が居る間は閉じず、本人へ寄せ続ける（上限は百二十秒）。?k0101b2=0 で前
const K0101B2 = !(typeof location !== 'undefined' && /[?&]k0101b2=0(&|$)/.test(location.search));

export const BZ = -139;   // 破れ目（大宮前と柳田前の間）

// 12/12 15:55 UTC クラウド 設楽原の持ち主（K582・15:18 の［未］：act bot 1506 の三本とも山県昌景が本人と槍を合わせず、味方が九十〜百四十m 先で討つ）：
//   根＝①名乗り（lordGrace）を呼ぶ所が二つあり、一つ目は輪七十m・二つ目は輪三十m。名乗った次のコマで本人の討ち取りがそろう（mine）と二つ目へ移り、
//   「輪＋二十m より遠い」で名乗りが打ち切られて段が済み、山県は退きの中で味方に討たれた。②段の終わりに山県は群れの後ろ九m（柵の外・本人から七十m 越え）で下知しており、輪三十m には入らない。
//   直し：名乗った時の輪を覚えて二つ目でも同じ輪を使う・本人が破れ目に居る時の輪を百三十m（騎馬で三十秒あれば寄れる）。?k1212lg=0 で前
function graceR(B, r0) { if (B.graceT == null || B.graceR == null) B.graceR = r0; return B.graceR; }
//   ③名乗った山県は本人へ向かう（cover duel）が、柵の外で持ち場に立つ自分の隊（赤備え・二の備）の後ろに詰まり、三十秒で三m しか進まなかった（act bot の跡 120〜150秒）。
//   名乗りの間は二組を破れ目から本人へ打ち掛からせ（柵の前の持ち場へ戻す K713 ③ から外す）、隊ごと押し入らせて山県の道を空ける
function laneIn(rt, B, p) {
  if (!K1212LG || (B._laneT || 0) > rt.t - 2) return;
  B._laneT = rt.t;
  for (const q of [B.g, B.g2]) if (q && !q.routed) { q.shNoKeep = true; q.stay = false; q.path = null; q.dest = null; q.onArrive = null; q.focus = null; q.shBreachWay = { z: BZ }; q.order = 'attack'; q.seekRange = 40; q.aggro = 30; q.anchor.x = p.x; q.anchor.z = p.z; }
}

export function active(rt) { const B = rt.flags.shBreach; return !!B && !B.done; }

export function pin(rt) {
  const B = rt.flags.shBreach;
  if (!B || B.done) return null;
  // 到着しても戦線を保つ。空にすると本体が元の破れ目へ案内を戻してしまう。
  return front(rt, B);
}

// 赤備えが柵の内で破れ目から追って離れた時は、その群れの居る所が押し返す場（本人を元の破れ目へ戻させない）。
function front(rt, B) {
  if (!B.s || !B.g) return B.IN;
  if (!(B._frT > rt.t - 1)) {
    B._frT = rt.t;
    let x = 0, z = 0, n = 0;
    for (const u of B.g.units) if (u.alive && !u.fleeing && !u.gone && !u.noTarget && !u.woundOut && !u.rearWound) { x += u.pos.x; z += u.pos.z; n++; }
    const c = n ? { x: x / n, z: z / n } : null;
    B._fr = c && c.x < B.ctx.SB.x0 + 2 && Math.hypot(c.x - B.IN.x, c.z - B.IN.z) > 25 ? c : B.IN;
  }
  return B._fr;
}

export function group(rt) { const B = rt.flags.shBreach; return B && !B.done ? B.g : null; }

// ctx：{ SB, black, ready, reserve }
export function start(rt, ctx) {
  const F = rt.flags;
  const B = F.shBreach = { at: rt.t, ctx, s: 0, IN: { x: ctx.SB.x0 - ctx.SB.gap - 3, z: BZ }, done: false };
  const ck = (n) => (K1224SHF && !SH.flip ? { capKeep: n, capKeepWait: true, noSleepFar: true } : {});
  if (K1224SHF && !SH.flip) { let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++; F.shCkCap = Math.max(150, n); }   // 三組を出す前の本物の数（これより増やさない）
  B.g = enemyGroup(rt, { faction: 'akazonae', name: '山県昌景隊（赤備え）', fixed: true, noGuard: true, anchor: { x: 96 + PO_DX, z: BZ }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 10, width: 14, formation: 'line', morale: 100, noRout: true, speed: 3.6, ...ck(20),
    // 11/29 07:00 UTC クラウド設楽原（K564 重さ）：二十一人を一コマで作ると携帯の見なしで 46〜69ms。山県だけその場で作り、残りは一コマ二人ずつ（そろうまで段は待つ）
    queue: 'rest', onFull: (q) => { for (const u of q.units) u.keep = true; B.n0 = ctx.ready(q); B.full = true; } },
    [{ type: 'busho', n: 1, o: { name: '山県昌景', horse: true, flag: 'akazonae' } }, { type: 'samurai', n: 2, o: { flag: 'akazonae' } }, { type: 'cavalry', n: 7, o: { horseBattle: 'mounted', flag: 'takeda_kiba' } }, { type: 'ashigaru', n: 11, o: { flag: 'akazonae' } }]);
  B.g.order = 'path'; B.g.pathIdx = 0; B.g.path = [[ctx.SB.x0 + 6, BZ]]; B.g.dest = null; if (K1219PO) B.g.popOk = true;
  B.g.onArrive = () => { B.arrived = true; };
  // 11/28 20:45 UTC クラウド設楽原（流れ・K564 の間引きの副作用）：携帯の共通の間引き（tedoMemCap・道を行く組は百二十m 外で六人まで）が、
  //   川向こうから歩いて来る赤備え（二十一人）を三十五秒で五人に削り、柵に取り付く前に「接近中に退けた」扱いで段が進んだ。
  //   柵は破れず斬り合いは0秒・山県は九十六m 先で筋書きに討たれた（act bot 2025）。この段の主役の二組は間引かない
  for (const u of B.g.units) u.keep = true;
  B.g.shNoThin = true;   // 12/20 クラウド：携帯の間引き（memwave.js shHardCap・shWaveThin）で主役を削らない
  B.n0 = ctx.ready(B.g);
  // 11/18 クラウド（物差し③）：二百秒に本人から30〜60m の本物の敵が26人だけ（look200 で破れ目の柵の前に兵が数人）。
  //   赤備えの後ろに山県隊の徒歩の二の備（二十人・赤い旗）を十五m 遅れて続け、柵が破れたら破れ目へ押し込ませる。崩れも赤備えと一緒
  // 11/29 06:50 UTC クラウド設楽原（K564 重さ）：赤備えと同じコマに作ると一コマが重い（spawn_scan 103〜164ms）。二の備は 0.1 秒遅らせて別のコマで作る（十五m 遅れて続く備なので見た目は同じ）
  rt.after(0.1, () => {
    if (B.done || F.ending || B.g2) return;
    B.g2 = enemyGroup(rt, { faction: 'akazonae', name: '山県隊の二の備', fixed: true, noGuard: true, anchor: { x: 112 + PO_DX, z: BZ + 3 }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 8, width: 16, formation: 'line', morale: 90, speed: 3.2, ...ck(isTouch ? 13 : 20) },
      [{ type: 'samurai', n: 1, o: { flag: 'akazonae' } }, { type: 'ashigaru', n: isTouch ? 12 : 19, o: { flag: 'akazonae' } }]);   // 11/30 クラウドわ（K659 携帯の本物の兵の山 290〜297 は赤備えの出る 130〜145秒）：携帯は足軽十二（赤備えの本隊は同じ）
    B.g2.order = 'path'; B.g2.pathIdx = 0; B.g2.path = [[ctx.SB.x0 + 16, BZ + 3]]; B.g2.dest = null; if (K1219PO) B.g2.popOk = true;
    for (const u of B.g2.units) u.keep = true;
    B.g2.shNoThin = true;
  });
  rt.after(1.5, () => { try { sfx('toki', 0.8); } catch (e) { /* なし */ } });
  rt.say('使番', '赤備えだ！　山県勢が、口の無い所の柵へ来るぞ！', 3.4);
  rt.after(3.8, () => { if (!F.ending) rt.say('使番', '柳田前にも原昌胤の隊が寄せております！', 3.2); });
  return B;
}

function breakFence(rt, B) {
  const F = rt.flags, x0 = B.ctx.SB.x0, gap = B.ctx.SB.gap;
  B.broke = true;
  for (const s of F.fence || []) {
    if (!s.alive || !s.seg) continue;
    const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
    // 一の柵・二の柵の、破れ目の前の区画。三の柵も破れ目の真後ろの一区画だけ倒す
    // （11/11 クラウドか：三の柵が残ると、入った赤備えと本人・予備の槍組が柵を挟んで二m で向き合ったまま斬り合えず、段が千秒止まった）
    const third = s.row === 2 || s.row == null && mx < x0 - gap - 1;
    if (Math.abs(mz - BZ) > (third ? 8 : 17) || mx < x0 - 2 * gap - 4) continue;
    s.hp = 0; s.alive = false; s.hitFrom = { x: mx + 4, z: mz };
    try { rt.army.structFall(s); } catch (e) { /* 倒す形が無くても進む */ }
    try { rt.army.hooks?.onStructDestroyed?.(s); } catch (e) { /* なし */ }
  }
  try { sfx('gateBreakWood', 1); } catch (e) { /* なし */ }
}

// 1/02 RS0102-05：途中（内藤の寄せ）から続けた時、破れ目の段が始まっておらず柵が四区画とも残り、土屋の隊が柵の外をさまよった。柵だけ倒す
export function openFence(rt, ctx) { breakFence(rt, { ctx }); }

// ― 鉤縄で引き倒す（K732④）―
// 縄は細い円柱の束（一描画・八本）。毎コマ new せず、使い終われば捨てる。
const ROPE_N = 4;
let ropeGeo = null, ropeMat = null;
function pullStart(rt, B) {
  const F = rt.flags, x0 = B.ctx.SB.x0, W = rt.world;
  // 一の柵（いちばん外）の破れ目の前の区画
  const segs = (F.fence || []).filter((s) => s.alive && s.seg && (s.row === 0 || s.row == null && (s.seg[0] + s.seg[2]) / 2 > x0 - 2) &&
    Math.abs((s.seg[1] + s.seg[3]) / 2 - BZ) <= 17);
  const free = (u) => u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget && !u.horse && u.type !== 'busho';
  const cand = [...B.g.units, ...(B.g2?.units || [])].filter((u) => free(u) && u.type === 'ashigaru');
  cand.sort((a, b) => Math.hypot(a.pos.x - x0, a.pos.z - BZ) - Math.hypot(b.pos.x - x0, b.pos.z - BZ));
  const men = cand.slice(0, ROPE_N);
  const P = B.pull = { t: rt.t, segs, ropes: [], tilted: false, mesh: null };
  // 引く者は柵の外の四〜七m へ寄って足を止めて引く（11/29 描いて撮ると、十三m までの所では引く者が十六〜二十七m 先にいて縄が長く細く、見えなかった）
  men.forEach((u, i) => {
    const bx = Math.max(x0 + 4, Math.min(x0 + 7, u.pos.x)), bz = Math.max(BZ - 14, Math.min(BZ + 14, u.pos.z));
    const fx = x0 + 0.2, fz = bz + (i % 2 ? 0.8 : -0.8), fy = (W.heightAt?.(fx, fz) || 0) + 1.25;
    P.ropes.push({ u, fx, fy, fz, bx, bz });
    u.cover = { t: rt.army.time + 7, x: bx, z: bz };
  });
  if (rt.scene && P.ropes.length) {
    try {
      ropeGeo ||= new THREE.CylinderGeometry(0.03, 0.03, 1, 5, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
      ropeMat ||= new THREE.MeshLambertMaterial({ color: 0x7a6440 });
      const m = P.mesh = new THREE.InstancedMesh(ropeGeo, ropeMat, P.ropes.length * 2);
      m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
      rt.scene.add(m);
    } catch (e) { P.mesh = null; }
  }
  rt.say('山県昌景', '鉤縄を掛けよ！　柵を引き倒せ！', 2.8);
  rt.after(2.2, () => { if (B.pull && !F.ending) rt.say('赤備えの足軽', 'えい、えい、引けえっ！', 2.2); });
}
const _d = new THREE.Vector3(), _o = new THREE.Vector3(), _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const _ra = new THREE.Vector3(), _rc = new THREE.Vector3(), _rm = new THREE.Vector3();
function ropePiece(m, i, a, b) {
  const d = _d.copy(b).sub(a), L = d.length() || 0.01;
  _m.lookAt(_o.set(0, 0, 0), d.multiplyScalar(-1 / L), _up);
  _q.setFromRotationMatrix(_m);
  _m.compose(a, _q, _s.set(1, 1, L));
  m.setMatrixAt(i, _m);
}
// 縄を張り、刻が来れば true（倒す）
function pullTick(rt, B) {
  const P = B.pull, W = rt.world, el = rt.t - P.t;
  let pulling = 0;
  P.ropes.forEach((r, i) => {
    const u = r.u, live = u.alive && !u.fleeing && !u.gone, ok = live && Math.hypot(u.pos.x - r.bx, u.pos.z - r.bz) < 2.2;
    if (ok) pulling++;
    if (live && u.cover) u.cover.t = rt.army.time + 1;   // 着くまで持ち場を保つ
    if (!P.mesh) return;
    if (!ok) { _m.makeScale(0, 0, 0); P.mesh.setMatrixAt(i * 2, _m); P.mesh.setMatrixAt(i * 2 + 1, _m); return; }
    // 柵の横木から手まで、真ん中が少したるむ。引く者が増えるほど張る
    const hx = u.pos.x - 0.35, hz = u.pos.z, hy = (W.heightAt?.(hx, hz) || 0) + 1.0;
    const sag = el > 1.5 ? 0.06 : 0.3;
    const a = _ra.set(r.fx, r.fy, r.fz), c = _rc.set(hx, hy, hz);
    const mid = _rm.addVectors(a, c).multiplyScalar(0.5); mid.y -= sag;
    ropePiece(P.mesh, i * 2, a, mid); ropePiece(P.mesh, i * 2 + 1, mid, c);
  });
  if (P.mesh) P.mesh.instanceMatrix.needsUpdate = true;
  // 引く刻は、引く者が持ち場に着いてから数える（歩いて寄る間は引いていない）
  if (pulling && P.t0 == null) P.t0 = rt.t;
  const pe = P.t0 == null ? 0 : rt.t - P.t0;
  // 一度だけ柵が引かれてきしみ、傾く（束の書き直しは一区画一度）
  if (!P.tilted && pe > 2.4 && pulling) {
    P.tilted = true;
    for (const s of P.segs) { if (!s.alive) continue; s.hitFrom = { x: s.seg[0] + 6, z: (s.seg[1] + s.seg[3]) / 2 }; try { rt.army.structTilt(s, 0.1); } catch (e) { /* なし */ } }
    try { sfx('wood', 0.5); } catch (e) { /* なし */ }
  }
  // 着いてから、引く者が二人以上なら五秒、一人なら八秒で倒れる。皆撃たれる・着かなければ二十二秒で（引く者は一・五m/秒ほどで寄る）取り付いた兵が押し倒す（段は止めない）
  return pe > (pulling >= 2 ? 5 : 8) || el > 22;
}
function pullEnd(rt, B) {
  const P = B.pull;
  if (!P) return;
  for (const r of P.ropes) if (r.u.cover) r.u.cover = null;
  if (P.mesh) { try { rt.scene.remove(P.mesh); P.mesh.dispose?.(); } catch (e) { /* なし */ } P.mesh = null; }
}

// true の間は本体の step 2（柳田前へ移る）を止める
export function tick(rt, dt) {
  const F = rt.flags, B = F.shBreach;
  if (!B || B.done) return false;
  // 12/20 クラウド 設楽原の持ち主：一コマ二人ずつ出る赤備えは、そろう前（onFull の keep の前）に共通の間引き（yasumi.js tedoMemCap の道を行く組）が十一人外していた。
  //   出た者から毎コマ keep を付ける（そろったら一度で止める）。?k1220nt=0 で前
  if (K1220NT && !B.keepDone) { let all = !!B.g2 && !!B.full; for (const q of [B.g, B.g2]) if (q) for (const u of q.units) if (!u.keep) u.keep = true; if (all) B.keepDone = true; }
  if (!B.full && rt.t - B.at < 6) return true;   // 赤備えがそろうまで（一コマ二人ずつ・半秒ほど）
  const p = shPos(rt), c = B.ctx, g = B.g;   // K661：d11 は元の本人の代わりの所
  if (B.s === 0) {
    // 後列や行軍の時間で柵を倒さず、戦える先頭が破る区画に取り付いた事を確かめる。
    const atFence = g.units.some((u) => u.alive && !u.fleeing && !u.gone &&
      !u.woundOut && !u.rearWound && !u.noTarget &&
      Math.hypot(u.pos.x - (c.SB.x0 + 6), u.pos.z - BZ) < 14);
    if (!atFence && c.ready(g) <= Math.ceil(B.n0 * 0.35)) {
      // 接近中に退けた場合は、無人の柵を壊さず、本人の持ち場の確認へ進む。
      pullEnd(rt, B);
      B.s = 1; B.at1 = rt.t; B.volley = true;
      return true;
    }
    // K732④（11/27 kaito「柵を引きはがす演出：縄や鉤をかけて引き倒す」）：取り付いたらすぐ倒さず、
    //   足軽が一の柵へ鉤縄を掛け、柵の外の四〜六m から五秒ほど引く（その間も柵の内の鉄砲に撃たれる）。柵がきしんで傾き、敵の側へ倒れる。
    if (atFence && !B.pull && !B.skipPull) { pullStart(rt, B); return true; }
    if (B.pull && !pullTick(rt, B)) return true;
    if (atFence || B.pull) {
      B.s = 1; B.at1 = rt.t; B.capT = rt.t;
      pullEnd(rt, B);
      breakFence(rt, B);
      rt.say('山県昌景', '柵が倒れた！　赤備え、中へ入れ！', 2.8);
      rt.after(3, () => rt.say('組頭', '柵が破られた！　破れ目で押し返せ！', 3));
      g.onArrive = null; g.path = null; g.dest = null; g.shBreachWay = { z: BZ };   // 残る柵の前で止まる兵は破れ目へ回る（b_shitaragahara.js shRunnerWay）
      g.order = 'attack'; g.seekRange = 40; g.aggro = 30; g.anchor.x = B.IN.x; g.anchor.z = B.IN.z;
      const g2 = B.g2;
      if (g2 && !g2.routed) { g2.path = null; g2.dest = null; g2.shBreachWay = { z: BZ }; g2.order = 'attack'; g2.seekRange = 40; g2.aggro = 24; g2.anchor.x = B.IN.x + 6; g2.anchor.z = BZ + 4; }
      const R = c.reserve();
      if (R && !R.routed) { R.order = 'move'; R.dest = { x: B.IN.x - 4, z: BZ + 8 }; R.onArrive = (q) => { q.order = 'attack'; q.seekRange = 30; q.aggro = 20; }; }
    }
    return true;
  }
  // 一分たつと、隣の口の鉄砲組が破れ目へ向き直って撃ち込む（戦況が動く）
  // 12/23 11:00 UTC クラウド 設楽原の持ち主（act bot --mobile 0700・0712・0714 の三本とも破れ目の段で本人の討ち0）：寄せの間に赤備えが三割五分を割ると
  //   柵を倒さずに段1へ進む（上の「無人の柵を壊さず」）が、残った赤備えはその後に柵の外 x14〜16 へ着いて柵の前で止まり、破れ目の内の本人とは
  //   柵を挟んで（wallBetween）八十秒向き合ったままだった（1050 の描かずの見張りで段1 の間も破れ目の柵が三列とも立つ）。
  //   柵を倒さずに進んだ後でも、赤備えの戦える兵が破れ目の柵へ取り付いたら、その時に柵を倒して破れ目を開く（?k1223lb=0 で前）
  if (K1223LB && !B.broke && !B.done && g.units.some((u) => u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
      Math.hypot(u.pos.x - (c.SB.x0 + 6), u.pos.z - BZ) < 14)) {
    breakFence(rt, B);
    rt.say('山県昌景', '柵が倒れた！　赤備え、中へ入れ！', 2.8);
    g.onArrive = null; g.path = null; g.dest = null; g.shBreachWay = { z: BZ };
    g.order = 'attack'; g.seekRange = 40; g.aggro = 30; g.anchor.x = B.IN.x; g.anchor.z = B.IN.z;
    const g2 = B.g2;
    if (g2 && !g2.routed) { g2.path = null; g2.dest = null; g2.shBreachWay = { z: BZ }; g2.order = 'attack'; g2.seekRange = 40; g2.aggro = 24; g2.anchor.x = B.IN.x + 6; g2.anchor.z = BZ + 4; }
  }
  if (!B.volley && rt.t - B.at1 > 55) {
    B.volley = true;
    // 射手の全滅・敗走や遠い持ち場を無視して、時刻だけで三人を倒さない。
    // 近くで戦える鉄砲組だけに下知し、遮蔽物・射程・装填と命中は通常の射撃で判定する。
    let guns = 0;
    for (const q of c.guns()) {
      if (!shooters(q)) continue;
      const at = q.center();
      if (Math.hypot(at.x - B.IN.x, at.z - B.IN.z) > 80) continue;
      q.fire = true; q.holdFire = false;
      guns++;
    }
    if (guns) rt.say('前田利家', '鉄砲組、破れ目へ向き直れ！　放て！', 2.8);
  }
  const lord = g.units.find((u) => u.name === '山県昌景');
  // 破れ目そのものか、柵の内へ入り込んだ赤備えの群れの32m内を「破れ目で押し返している」と数える。
  const at = front(rt, B);
  // 11/16 クラウドさ（K340）：赤備えが柵の外を北へ流れ、本人がそこで斬り合っても破れ目から遠いと数えず、破れ目の段が五百五十秒止まった（act bot）。
  //   この隊の生きた兵の二十m内に居れば「破れ目で押し返している」に数える
  const nearG = g.units.some((u) => u.alive && !u.fleeing && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20);
  const near = nearG || Math.min(Math.hypot(p.x - B.IN.x, p.z - B.IN.z), Math.hypot(p.x - at.x, p.z - at.z)) < 32;
  if (near) B.there = true;
  if (B.there && B.kT == null) B.kT = rt.stats?.kills || 0;
  // 12/12 14:50 UTC クラウド 設楽原の持ち主（K582・act bot 1429 の3本中2本：山県昌景を本人の41〜44m 先で味方の刃が討ち、本人は槍を合わせず一分の進めで段が済んだ）：
  //   本人が破れ目に着いた後は、赤備えと二の備を本人でない者の刃にだけ三倍固く・名乗りの寄せの輪を四十→七十m（g.defMultNpc・道明寺の逆寄せ・飛鳥巣の殿と同じ手）。本人の刃・鉄砲の弾は変えない。?k1212yg=0 で前
  //   山県は本人が四十m より遠いと味方のとどめを四十五秒しか待たない（army_combat heroFinishCap）。破れ目に着いた後は三分待たせる
  if (K1212YG) { const m = B.there ? 3 : 0; if ((g.defMultNpc || 0) !== m) g.defMultNpc = m; if (B.g2 && (B.g2.defMultNpc || 0) !== m) B.g2.defMultNpc = m; }
  // 12/20 クラウド 設楽原の持ち主（上の間引きを止めた後の act bot --mobile 二本）：赤備え十八人・二の備十一人がそろって寄せても、
  //   本人が破れ目へ着く前に柵の内の鉄砲衆（野々村・佐々）が十七〜二十二人を撃ち倒し、本人の破れ目の討ち取りは0だった。
  //   本人が着くまでは二組を鉄砲の一発で倒さず弾の傷を三で割る（共通の g.gunGuard・稲葉山・高遠と同じ手）。着いた後は元の弾。?k1220nt=0 で前
  if (K1220NT) { const gg = B.there ? 0 : 3; for (const q of [g, B.g2]) if (q && (q.gunGuard || 0) !== gg) q.gunGuard = gg; }
  const lord0 = K1212YG && B.there ? g.units.find((u) => u.name === '山県昌景' && u.alive) : null;
  if (lord0 && lord0.heroWaitS == null) lord0.heroWaitS = 180;
  const left = c.ready(g);
  // 時刻だけで討死させず、破れ目で実際に槍を合わせた時間だけを数える。
  const fighting = g.units.some((u) => {
    const target = u.atk?.target || u.swing?.target || u.target;
    return u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
      target?.alive && target.pos && target.team !== u.team && !target.fleeing && !target.gone &&
      !target.woundOut && !target.rearWound && !target.noTarget &&
      Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) < 8 &&
      !rt.army.wallBetween(u.pos, -1, target.pos);
  });
  // 破れ目へ寄せた待つ備（depth_reserve の新手・武田の後続）と本人が槍を合わせている時も「破れ目で押し返している」に数える
  // （11/13 クラウドG：新手が破れ目に立ち、本人が新手と斬り合う間は数えず、破れ目の段が五百秒止まった）
  const meFight = !SH.flip && near && !!rt.army.nearestEnemy(rt.player.u, 8, (o) => !o.isStruct && !o.fleeing && !o.gone && !o.noTarget && !o.woundOut);
  if ((fighting || meFight) && near) B.fight = (B.fight || 0) + dt;
  // 11/18 クラウド持ち主（act bot 3回）：破れ目の段は近くの誰かの斬り合いが四十五秒で済み、本人の討ち取りは0〜2だった。
  //   本人が自分で槍を合わせた時間も数え、二十秒に届くまでは「斬り合い四十五秒」で閉じない（上限は下の cap＝七十秒のまま）
  if (meFight) B.meT = (B.meT || 0) + dt;
  if (K1220IN) { B.meIdle = meFight || !B.there ? 0 : (B.meIdle || 0) + dt; if (B.meIdle > 4) laneIn(rt, B, p); }
  // 11/13 クラウドし（台帳 K119「山県昌景が1分で討たれ早すぎ」）：将は破れ目の際（柵の線）で馬上から下知し、
  //   斬り合いが七十秒続くか、隊が半ばを割るまで最前の斬り合いへ出ない。体力は普通の将のまま（仕様37）。
  //   近づいた敵だけは払う（army_think の cover）。鉄砲には撃たれる（馬を撃たれれば落馬）。
  if (!B.lordIn && lord?.alive && !lord.fleeing) {
    if ((B.fight || 0) > 70 || left <= Math.ceil(B.n0 * 0.55)) B.lordIn = true;
    else {
      const c0 = g.center();
      lord.cover = { t: rt.army.time + 0.6, x: Math.max(c0.x, B.IN.x) + 9, z: c0.z };
    }
  }
  // 柵の内で斬り合う相手が居ないまま、破れ目から二十m より遠くへ流れて十五秒たてば、群れを破れ目へ呼び戻す
  // （二の柵と三の柵の間を北へ流れ、三の柵の向こうの敵を前に立ち尽くすのを止める。本人と予備の槍組は破れ目に居る）。
  B.idle = fighting ? 0 : (B.idle || 0) + dt;
  if (B.idle > 15 && g.order !== 'move') {
    const c0 = g.center();
    if (Math.hypot(c0.x - B.IN.x, c0.z - B.IN.z) > 20) {
      B.idle = 0; B._frT = -1;
      g.order = 'move'; g.dest = { x: B.IN.x, z: B.IN.z }; g.focus = null;
      g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 22; q.aggro = 20; q.anchor.x = B.IN.x; q.anchor.z = B.IN.z; };
    }
  }
  // 将が味方の鉄砲に倒れても、本人が破れ目へ来るまでは任務達成にしない。
  // 交戦後に残兵が詰まった時だけ上限で救済する。本人が離れた時間は数えない。
  if (B.fight > 0 && near) B.stay = (B.stay || 0) + dt;
  const cap = B.stay > 70;   // 11/16 クラウドさ（K340・破れ目の段が153秒）：110→70・一斉射90→60・斬り合い60→45
  // 11/15 クラウドさ：240→110・一斉射140→90・斬り合い110→60（破れ目の段が200秒・戦を4〜7分へ）
  // 11/13 MB係四：赤備えが破れ目へ入らず柵の外に止まると、本人が破れ目で待っても斬り合いが起きず、この段が 223→830 秒続いた（act bot・突き九回）。
  //   鉄砲組が向き直ってから八十五秒、赤備えが槍を合わせに来なければ、柵の内の鉄砲の撃ち込みで崩れる（本人が破れ目に居る時だけ）
  const shotDown = B.there && B.volley && rt.t - B.at1 > 60 && !(B.fight > 10);
  const late = rt.t - B.at1 > 150 && (!K1211SH || (B.stay || 0) > 20);   // 11/16 クラウドさ：柵が破れて二分半で、どこに居ても赤備えは鉄砲に崩れる（段が止まらない）
  // 12/11 クラウドわ（kaito_play_1211 の16・17「自分は何もしていないのに任務が勝手に済む」）：本人が破れ目で五秒槍を合わせるか二人討つか、
  //   破れ目の二十五m に敵が八秒居なくなるまで（味方の鉄砲で先に崩れた時）赤備えを崩さない。本人が来ない間の二分半の崩れもしない（?k1211sh=0 で前）
  if (K1211SH) { if (B.k0 == null) B.k0 = rt.stats?.kills || 0; B.quiet = near && !rt.army.nearestEnemy(rt.player.u, 25, (o) => !o.isStruct && !o.fleeing && !o.gone && !o.noTarget) ? (B.quiet || 0) + dt : 0; }
  const foe = (q) => q && q.units.some((u) => u.alive && !u.fleeing && !u.gone && !u.noTarget && !u.woundOut && !u.rearWound && !u.downed);
  const one = !K0101B1 || !K1212BW || SH.flip || !B.there || (rt.stats?.kills || 0) > B.kT || (K0101B2 ? (B.want || 0) > 120 || !(foe(g) || foe(B.g2)) : cap || (B.want || 0) > 30);
  const mine = (!K1211SH || (B.meT || 0) >= 5 || (rt.stats?.kills || 0) - B.k0 >= 2 || (B.quiet || 0) > 8) && one;
  const end = cap || shotDown || late || B.there && ((!lord?.alive) || left <= Math.ceil(B.n0 * 0.35) || B.fight > 45 && (B.meT || 0) > 20);
  // 12/12 13:55 UTC クラウド 設楽原の持ち主（K582・act bot 1257 の時切れ）：柵が破れた後、赤備えの残りが柵の外 16〜27m で hold のまま立ち、
  //   山県も柵の際で下知し続け、本人と槍を合わせなかった（本人の斬り0・討ち0・二十五m に敵が居るので静かにもならない）→段が済まず時切れ。
  //   段の終わりの数えが揃っても本人の手が無い間は、六秒で山県が本人へ名乗って来る（lordGrace）。山県が居なければ残りが本人へ掛かる。
  //   それでも一分のうちに済まなければ、本人が破れ目に居る限り段を進める（?k1212bw=0 で前）
  if (K1212BW && K1211SH && end && !mine && B.there) {
    B.want = (B.want || 0) + dt;
    if (B.want > 6) {
      if (lord?.alive && !lord.fleeing && lordGrace(rt, B, lord, graceR(B, K1212LG ? 130 : K1212YG ? 70 : 40))) { B.lordIn = true; laneIn(rt, B, p); return true; }
      if (!(B._pullT > rt.t - 3)) {
        B._pullT = rt.t;
        for (const q of [g, B.g2]) if (q && !q.routed) { q.path = null; q.dest = null; q.onArrive = null; q.focus = null; q.shBreachWay = { z: BZ }; q.order = 'attack'; q.seekRange = 40; q.aggro = 30; q.anchor.x = p.x; q.anchor.z = p.z; }
      }
    }
    if (B.want < 60 || K0101B2 && !one) return true;
  } else if (!end || !mine) return true;
  if (lordGrace(rt, B, lord, graceR(B, K1212LG && B.there ? 130 : 30))) { B.lordIn = true; laneIn(rt, B, p); return true; }
  if ((cap || late) && !B.there) B.noAward = true;
  B.done = true;
  if (K1212YG) { g.defMultNpc = 0; if (B.g2) B.g2.defMultNpc = 0; }
  // K745（kaito 12/05）：柵の内の鉄砲に崩れて将が討死するのは、破れ目の六十m 内に生きた鉄砲兵がいる時だけ（いなければ将は生きて退く）
  const shot = !!(lord?.alive && shooterNear(rt, B.IN.x, B.IN.z, SH.oda, 70));
  if (shot) { lord.invuln = false; rt.army.kill(lord, null); }
  g.onArrive = null; g.path = null; g.focus = null;
  g.noRout = false; g.morale = 0; g.routed = true; g.order = 'retreat'; g.dest = { x: 500, z: BZ }; g.fleeDir = { x: 1, z: 0 };
  for (const u of g.units) if (u.alive) u.fleeing = true;
  const g2 = B.g2;
  if (g2 && !g2.routed) { g2.path = null; g2.morale = 0; g2.routed = true; g2.order = 'retreat'; g2.dest = { x: 500, z: BZ }; for (const u of g2.units) if (u.alive) u.fleeing = true; }
  try { sfx('volley', 0.9); } catch (e) { /* なし */ }
  shLordNews(rt, lord, shot, (dead) => {
    if (K835T && !dead) for (const o of rt.objectives || []) if (o.text?.includes('山県昌景の赤備えを討つ')) o.text = o.text.replace('赤備えを討つ', '赤備えを退けた');
    if (!lord?.shPlayerKill) rt.banner(dead ? '山県昌景、討死' : '山県昌景、退く', dead ? '赤備えの大旗が倒れた' : '赤備えが退いた');
  });
  rt.say('組頭', '破れ目は守った！　柵の内の道を、組と柳田前へ移るぞ！', 3.8);
  if (!B.noAward) rt.award((t) => { t.side.push('柵の破れ目で山県昌景の赤備えを押し返した'); t.special = { label: '赤備えの柵破りを止めた', pts: 14 }; }, '破れ目を守った', B.IN);
  const R = c.reserve();
  if (R && !R.routed) { R.order = 'hold'; R.anchor.x = B.IN.x; R.anchor.z = BZ; R.facing = Math.PI / 2; }
  return false;
}
