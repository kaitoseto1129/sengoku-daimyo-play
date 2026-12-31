// 11/20 K470（kaito「遠くは絵・近くで急に本物、をやめる。これでこのゲームはおしまいだなと思う」）・クラウド k365-cloud-37：
//   本物の兵の備（新手・布陣の表の備・depth_real・広い戦場の行）を、画面に見えている所（カメラの前・霧の手前）に立てると、何も無かった野に
//   急に兵の塊が現れた（三方ヶ原 200秒・パソコン：画面の中・霧の手前に新しく現れた兵 81 人）。見えている所には立てず、カメラが余所を向いた時か
//   霧の奥にある時に立てる（立てる側は次の見直しでまた試す）。本人の 25m 内まで来た所は、戦いに要るのでそのまま立てる。
//   ?popok=1 で前の立て方（比べるだけ）
import * as THREE from 'three';
import { SOLIDS } from './props.js';

const OFF = typeof location !== 'undefined' && /[?&]popok=1\b/.test(location.search);
const fr = new THREE.Frustum(), M = new THREE.Matrix4(), S = new THREE.Sphere(new THREE.Vector3(), 12);
let frT = -1, frCam = null;
// 12/29 zenbu-v1（K1756-39・稲葉山 783 秒 26m 先に置き直した兵が映る）：枠を戦の時刻だけで使い回していたので、一歩の始めに誰かが一度見ると、
//   その後でカメラが動いても（battle.js updateCamera）コマの終わりの見張り（warp_guard.js）まで前のコマの枠で「見えない」と答えていた。カメラが動いたら作り直す。?v1waku=0 で前
const WAKU = typeof location === 'undefined' || !/[?&]v1waku=0\b/.test(location.search), frK = [0, 0, 0, 0, 0, 0, 0, 0];
function frSync(rt, cam) {
  const p = cam.position, q = cam.quaternion, e = cam.projectionMatrix.elements, k = frK;
  if (frT === rt.t && frCam === cam && (!WAKU || k[0] === p.x && k[1] === p.y && k[2] === p.z && k[3] === q._x && k[4] === q._y && k[5] === q._z && k[6] === q._w && k[7] === e[0])) return;
  frT = rt.t; frCam = cam; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  k[0] = p.x; k[1] = p.y; k[2] = p.z; k[3] = q._x; k[4] = q._y; k[5] = q._z; k[6] = q._w; k[7] = e[0];
}
const BS_OFF = typeof location !== 'undefined' && /[?&]k1226bs=0\b/.test(location.search);

// (x, z) に立てる備が今の画面に見えるか（見えるなら true＝今は立てない）
export function seenSpot(rt, x, z, r = 12) {
  if (OFF || (typeof window !== 'undefined' && window.__k470pop)) return false;
  const cam = rt.camera, P = rt.player?.u?.pos;
  if (!cam || !P) return false;
  // 12/11 kaito 紙15「目の前に敵が急に湧く」：間近（25m）でも画面に見えていれば立てない（画面の外か建物の陰から歩いて来る）
  if (Math.hypot(x - P.x, z - P.z) < 25) return inViewSpot(rt, x, z, r);
  const far = Math.min(rt.scene?.fog?.far || 150, cam.far || 150);
  const d = Math.hypot(x - cam.position.x, z - cam.position.z);
  if (d - r > far) return false;   // 霧の奥（見えない）
  frSync(rt, cam);   // 一コマに一度だけ視錐台を作る（カメラが動いたら作り直す）
  S.center.set(x, (rt.world?.heightAt?.(x, z) ?? 0) + 1.5, z); S.radius = r;
  return fr.intersectsSphere(S);
}

// K153（12/04 クラウド F01）：seenSpot と同じ見え方だが、本人の 25m 内も見る（続きの段の新手は本人の 14〜60m に立つので、間近でも画面の中なら見えている）
export function inViewSpot(rt, x, z, r = 10) {
  if (OFF) return false;
  const cam = rt.camera;
  if (!cam) return false;
  const far = Math.min(rt.scene?.fog?.far || 150, cam.far || 150);
  if (Math.hypot(x - cam.position.x, z - cam.position.z) - r > far) return false;
  frSync(rt, cam);
  S.center.set(x, (rt.world?.heightAt?.(x, z) ?? 0) + 1.5, z); S.radius = r;
  if (!fr.intersectsSphere(S)) return false;
  // 12/05 司令塔「門や建物の戸口から歩み出る形で」：画面の中でも、カメラとの間に建物（堂・屋敷・蔵の箱）があって組の頭まで隠れる所は見えないとする
  //   （組の真ん中と四方 r の六割の五点が全部隠れる時だけ）。そこに立てた組は建物の陰から歩み出て来る
  return !behindBuilding(rt, x, z, r * 0.6);
}
// 12/25 クラウド 根来の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：建物の陰の見立てを入れない、画面の枠（視錐台）と霧だけの見え方。
//   隠す側（映っている物を消してよいか）に使う＝建物の陰でも端や旗が覗くので、枠の中なら映っていると見なす
export function inFrameSpot(rt, x, z, r = 10) {
  const cam = rt.camera;
  if (!cam) return false;
  // 12/26 クラウド本能寺の持ち主（K1226BS・近づく試し kieru_walk で本能寺の上限の片付けが外し10）：戦が bodySight（m）で霧より先まで体を描く時（本能寺 130m）は、
  //   霧の端（九十m 余り）より先でも描かれているので、そこまでを「映っている」に数える（units.js・humans_runtime.js の体を描く遠さと同じ式）。?k1226bs=0 で前
  const far = BS_OFF ? Math.min(rt.scene?.fog?.far || 150, cam.far || 150) : Math.max(Math.min(rt.scene?.fog?.far || 150, cam.far || 150), rt.world?.def?.bodySight || 0);
  if (Math.hypot(x - cam.position.x, z - cam.position.z) - r > far) return false;
  frSync(rt, cam);
  S.center.set(x, (rt.world?.heightAt?.(x, z) ?? 0) + 1.5, z); S.radius = r;
  return fr.intersectsSphere(S);
}
const PB = { pos: { y: 0 }, mounted: false };
function hidPoint(rt, x, z) {
  const A = rt.army, W = rt.world, cam = rt.camera;
  if (!A?.solids?.length || !A.solidAt || !W?.heightAt) return false;
  const g = W.heightAt(x, z), ty = g + 1.8, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
  const L = Math.hypot(cx - x, cz - z);
  for (let s = 1.5; s < L - 1; s += 1.2) {
    const k = s / L, px = x + (cx - x) * k, pz = z + (cz - z) * k, ly = ty + (cy - ty) * k, gy = W.heightAt(px, pz);
    PB.pos.y = gy;
    const w = A.solidAt(PB, px, pz);
    if (!w || w.k === 's' || w.struct) continue;   // 柵・塀の線や門扉は低い・開くので隠さない
    if (w.k === 'r' && Math.min(w.hw, w.hd) < 1.2) continue;   // 細い物（柱・灯籠）は隠さない
    if ((w.yTop ?? gy + 4) > ly) return true;
  }
  return false;
}
function behindBuilding(rt, x, z, d) {
  for (const [a, b] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]]) if (!hidPoint(rt, x + a, z + b)) return false;
  return true;
}

// K153 の測り：一度きりの寄せを立てた時、元の所が画面に見えたか（前）・実際に立てた所が見えたか（後）を人数で数える（rt.flags._k153t）
export function k153Tally(rt, p0, p1, n, r) {
  if (!p0 || !p1 || !rt.camera) return;
  const T = rt.flags._k153t || (rt.flags._k153t = { calls: 0, n: 0, see0: 0, see1: 0 });
  const v0 = inViewSpot(rt, p0.x, p0.z, r), v1 = p0 === p1 ? v0 : inViewSpot(rt, p1.x, p1.z, r);   // 建物の陰も見えない側に数える
  T.calls++; T.n += n; if (v0) T.see0 += n; if (v1) T.see1 += n;
}
function inViewSpotRaw(rt, x, z, r) {
  const cam = rt.camera, far = Math.min(rt.scene?.fog?.far || 150, cam.far || 150);
  if (Math.hypot(x - cam.position.x, z - cam.position.z) - r > far) return false;
  frSync(rt, cam);
  S.center.set(x, (rt.world?.heightAt?.(x, z) ?? 0) + 1.5, z); S.radius = r;
  return fr.intersectsSphere(S);
}

// 見えている所 p に立てたい備の、代わりに立てる見えない所（横へ・奥へずらす）。ok(q) は置ける所か。無ければ null（今は立てない）
//   立てた後は、立てる側が p へ歩かせる（援軍が画面の外から歩いて来る形。急に現れない）
// K712（kaito 11/26「兵が近くでループしてくるのはやめて」・クラウドわ 二回目）：foe（敵の備）を渡すと、本人の 60m 内の所には立てず、
//   本人から 120m 先（本人→p の向き・見えない所）に立てる（狭い戦場は 100〜85m）。備の真ん中で測るので、塊の端（±15m）も 60m の外に出るよう 78m で見る。立てる側は今まで通り p へ歩かせる。?k712off で前の立て方
const K712_OFF = typeof location !== 'undefined' && /[?&]k712off\b/.test(location.search);
const K1219SS_OFF = typeof location !== 'undefined' && /[?&]k1219ss=0/.test(location.search);
const K712_NEAR = 78, K712_FAR = [125, 140, 160, 185], K712_MID = [100, 92, 85];
export function hiddenSpot(rt, p, ok, foe = false) {
  const P = foe && !K712_OFF ? rt.player?.u?.pos : null;
  const dP = (q) => (P ? Math.hypot(q.x - P.x, q.z - P.z) : Infinity);
  const cam = rt.camera;
  if (!cam || (!seenSpot(rt, p.x, p.z) && dP(p) >= K712_NEAR)) return p;
  // 持ち場 p との間に柵・塀・石垣のある所には立てない（設楽原：柵の向こうに立った鉄砲が越えられず、救いで六十m 跳んだ）
  const W = rt.army?.wallBetween ? (q) => { try { return rt.army.wallBetween(p, -1, q); } catch (e) { return false; } } : () => false;
  const okW = (q, far = K712_NEAR) => dP(q) >= far && !seenSpot(rt, q.x, q.z) && (!ok || ok(q)) && !W(q);
  if (P && dP(p) < K712_NEAR) {
    let dx = p.x - P.x, dz = p.z - P.z, L = Math.hypot(dx, dz);
    if (L < 3) { dx = p.x - cam.position.x; dz = p.z - cam.position.z; L = Math.hypot(dx, dz); dx = -dx; dz = -dz; }   // 本人の上の時は、カメラと反対（画面の奥）へ
    if (L < 1e-3) { dx = 0; dz = -1; L = 1; }
    dx /= L; dz /= L;
    for (const ks of [K712_FAR, K712_MID]) for (const k of ks) for (const sh of [0, 22, -22, 45, -45]) {
      const q = { x: P.x + dx * k - dz * sh, z: P.z + dz * k + dx * sh };
      if (okW(q, ks === K712_FAR ? 120 : K712_NEAR + 5)) return q;
    }
    return null;
  }
  let fx = p.x - cam.position.x, fz = p.z - cam.position.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
  for (const k of [60, 90, 130]) for (const s of [1, -1]) {
    const q = { x: p.x - fz * k * s, z: p.z + fx * k * s };
    if (okW(q)) return q;
  }
  for (const k of [90, 160]) { const q = { x: p.x + fx * k, z: p.z + fz * k }; if (okW(q)) return q; }
  return null;
}

// K712 その四（11/27 クラウド kaito2・kaito「新しい波は120mより遠くから」）：戦の途中に立てる敵の組（bhelp.js enemyGroup）の持ち場 p が本人の 120m 内の時、
//   代わりに立てる所＝本人→p の向きの 125〜185m 先（左右へ 22・45m ずらしも）で、戦場の端の内・歩ける・p との間に塀や柵が無い・画面に見えない所。
//   立てた後は p へ歩かせる（後詰・本陣の方から寄せる形）。置けなければ null（元の所＝狭い戦場・城の内の筋書きは今まで通り）。
const ccw = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
function segBlocked(a, b) {
  const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z);
  for (const o of SOLIDS) {
    if (o.k !== 's' || o.x1 < x0 || o.x0 > x1 || o.z1 < z0 || o.z0 > z1 || Math.hypot(o.bx - o.ax, o.bz - o.az) < 3) continue;
    if (ccw(a.x, a.z, b.x, b.z, o.ax, o.az) * ccw(a.x, a.z, b.x, b.z, o.bx, o.bz) < 0 && ccw(o.ax, o.az, o.bx, o.bz, a.x, a.z) * ccw(o.ax, o.az, o.bx, o.bz, b.x, b.z) < 0) return true;
  }
  return false;
}
export function k712FarSpot(rt, p) {
  if (K712_OFF) return null;
  const P = rt.player?.u?.pos, cam = rt.camera;
  if (!P || !p) return null;
  let dx = p.x - P.x, dz = p.z - P.z, L = Math.hypot(dx, dz);
  if (L < 3 && cam) { dx = P.x - cam.position.x; dz = P.z - cam.position.z; L = Math.hypot(dx, dz); }
  if (L < 1e-3) { dx = 0; dz = -1; L = 1; }
  dx /= L; dz /= L;
  // 12/19 04:20 UTC クラウド domyoji の持ち主（act bot 0407 の★『兵が戦場の外に出た』『一息で飛んだ』76秒 古沢満興 (-231,-68)→(-175,-68)）：
  //   def に moveLim の無い戦は lim が地形の端（half）までになり、兵の動きの端（world.def.moveLim || 176）の外に 120m 先の出所を置いて、出た途端に端へ飛ばされていた。
  //   兵の動きの端と同じ物差し（ab_more.js と同じ）で収める（?k1219ss=0 で前）
  const half = rt.world?.half || 1e9, lim = Math.min(K1219SS_OFF ? (rt.def?.moveLim || 1e9) : (rt.world?.def?.moveLim || rt.def?.moveLim || 176), half - 4) - 22;
  const B = rt.def?.reserveBox;
  for (const k of K712_FAR) for (const sh of [0, 22, -22, 45, -45]) {
    const q = { x: P.x + dx * k - dz * sh, z: P.z + dz * k + dx * sh };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || (B && !(Math.abs(q.x) <= B.xw && q.z >= B.zn && q.z <= B.zs))) continue;
    if (Math.hypot(q.x - P.x, q.z - P.z) < 120 || rt.world?.walkable?.(q.x, q.z) === false) continue;
    try { if (rt.army?.wallBetween?.(p, -1, q)) continue; } catch (e) { continue; }
    // K492（11/28 kaito2 毎時二・関ヶ原）：陣幕・柵（solidSeg）は wallBetween に入らない。大谷の陣の幕の裏 (-128,70) に立てた三度目の押し返し22人が
    //   幕に阻まれて八十秒出られず、一度も斬り合わずに退いた。p との間に三m より長い幕・柵の線を挟む所には立てない
    if (segBlocked(q, p)) continue;
    // 道の途中も歩ける所か（川・堀・崖を越えられない所から寄せない）
    let walk = true;
    for (let i = 1; i < 12 && walk; i++) { const x = q.x + (p.x - q.x) * i / 12, z = q.z + (p.z - q.z) * i / 12; if (rt.world?.walkable?.(x, z) === false) walk = false; }
    if (!walk) continue;
    if (cam && seenSpot(rt, q.x, q.z)) continue;
    return q;
  }
  return null;
}

// K830（12/09 クラウドせ・長島 act bot「逆寄せ 680:送0:15 680:1m」）：終の逆寄せ（k780_jikan.js）の新手は、出所を戦が決めていない時、
//   本人の所を持ち場にして enemyGroup へ渡す。120m 先（k712FarSpot）に置けない戦（輪中・川で囲まれた長島など）では本人の上に十五人が急に湧いた。
//   120m 先に置けない時だけ、本人の 95〜40m の輪で、歩ける・道の途中も歩ける・塀や柵を挟まない・画面に見えない所を探す（遠い方から）。
//   見つからなければ null（前の通り）。?k830wave=0 で前
const K830W_OFF = typeof location !== 'undefined' && /[?&]k830wave=0\b/.test(location.search);
// nearFirst（おかしい所 511・12/10 クラウドわ）：逆寄せの波は 120m 先が取れても先に 40〜95m の見えない所を見る（k780_jikan.js）
// 12/28 クラウド K1756 C3：opt.dir（向きの角・本人の進む先）と opt.ks（近い順の間合い）を渡すと、その向きから先に探す（k780_jikan.js の独りの新手。歩き続ける本人の後ろに湧くと届かない）。渡さない呼び手は前のまま
export function k830WaveSpot(rt, nearFirst, opt) {
  if (K830W_OFF || K712_OFF) return null;
  const P = rt.player?.u?.pos, cam = rt.camera;
  if (!P || !nearFirst && k712FarSpot(rt, P)) return null;
  const half = rt.world?.half || 1e9, lim = Math.min(rt.def?.moveLim || 1e9, half - 4) - 6;
  let a0 = 0;
  if (cam) a0 = Math.atan2(P.z - cam.position.z, P.x - cam.position.x) + Math.PI;   // カメラの側（画面の外）から先に見る
  if (opt && Number.isFinite(opt.dir)) a0 = opt.dir;
  for (const k of (opt?.ks || [95, 80, 65, 52, 40])) for (let i = 0; i < 16; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
    const q = { x: P.x + Math.cos(a) * k, z: P.z + Math.sin(a) * k };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || rt.world?.walkable?.(q.x, q.z) === false) continue;
    let walk = true;
    for (let j = 1; j < 12 && walk; j++) { const x = q.x + (P.x - q.x) * j / 12, z = q.z + (P.z - q.z) * j / 12; if (rt.world?.walkable?.(x, z) === false) walk = false; }
    if (!walk) continue;
    try { if (rt.army?.wallBetween?.(q, -1, P)) continue; } catch (e) { continue; }
    if (segBlocked(q, P)) continue;
    if (cam && seenSpot(rt, q.x, q.z)) continue;
    // 12/28 クラウド K1756 C3 四の回：opt.strict の時は、出す時の見張り（battle.js guardSpawn：霧を見ず、カメラから 62m＋広がりの内で画面の枠に掛かる所はずらす）と同じ物差しも通す。
    //   seenSpot は霧の奥を見えないと数えるので、霧の濃い戦（姉川）では本人の前 60m を選び、guardSpawn が 120m 先へずらしていた（新手が着かず独り 125 秒）
    if (cam && opt?.strict && Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < 72 && inFrameSpot(rt, q.x, q.z, 10)) continue;
    return q;
  }
  return null;
}
