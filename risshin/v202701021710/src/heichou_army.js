// 兵の帳と Army のつなぎ（?heichou=1 の時だけ。docs/specs/heichou_1226.md の 10・18・19、部品の紙 docs/specs/heichou_bu_1227.md）
//   一段目（12/27）：戦の本物の兵（Army.units）を全部、帳の番号（u._hid）で帳に載せ、毎コマ今の所・向き・命を書き戻す。
//   despawn は一か所（Army.prototype.despawn）を包む：筋書きが外した兵が画面に映っている（視界の中・霧の手前）なら、
//   体（u.mesh）は場に残して「影」にし、画面の外か霧の奥へ出たコマで外す（kaito 12/25 一番の禁止「映っている兵が消える」）。
//   数え（隊の人数・狙い・討ち取り）は今まで通りその場で抜けるので、任務の段の進みは変わらない。
//   units.js に寄らない（循環を作らない）：units.js の末尾が heichouAttach(Army) を呼ぶ。
import * as THREE from 'three';
import { HEICHOU_ON, HEICHOU_ST, HSHIYA, heichou, heichouReset } from './heichou.js';
import { ROOT1227, ROOT_STAT, rootView, rootLidTick, rootLidShut, rootLidReset, ROOT_LID } from './root_soldiers.js';   // 12/27 根の直し②（?root1227=1 の時だけ・docs/specs/root_soldiers_1227.md）
import { poseArms } from './units_model.js';
import { rootCapExtra } from './device_tier.js';   // 12/27 根の直し②二段目：上限へ足す数の口（旗なしは空の関数）

const GHOST_MAX = 160;   // 場に残す影の上限（これを超えても映っている影は外さない。数えるだけ）
const _sph = new THREE.Sphere(new THREE.Vector3(), 1.6);
// 三段目（体の使い回し・heichou_bu_1227.md）：外した名の無い徒の体を溜め、次に同じ姿（reserveKey）で出る兵へ被せる。?hrec=0 で切
const HKILL = typeof location === 'undefined' || !/[?&]hkill=0(&|$)/.test(location.search);
const HREC = typeof location === 'undefined' || !/[?&]hrec=0(&|$)/.test(location.search);
// 亡骸（決まり 4・22）：片付ける亡骸を 15m 先から群れの軽い形へ（前は 30m 内の片付けは消しっぱなし）。?hcorpse=0 で切
const HCORPSE = typeof location === 'undefined' || !/[?&]hcorpse=0(&|$)/.test(location.search);
const REC_KEY = 6, REC_ALL = 60, REC_TYPE = new Set(['ashigaru', 'gun', 'bow']);
const PARTS = ['mesh', 'body', 'head', 'legL', 'legR', 'shinL', 'shinR', 'hand', 'wpn', 'flag', 'uma', 'armR', 'armL', 'lookWeapon', 'look', 'reach', 'standardFlag', 'standardFlagMat', 'standardFlagFaded', 'gunRainCover'];
const HOLLOW = new THREE.Mesh(); HOLLOW.name = 'hRecHollow'; HOLLOW.add = function () { return this; };
const POSE = ['body', 'head', 'legL', 'legR', 'shinL', 'shinR', 'hand', 'armR', 'armL'];
function snapPose(u) { const a = []; for (const k of POSE) { const o = u[k]; a.push(o ? [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z] : null); } return a; }
function kidsN(u) { return u.mesh.children.length + (u.body ? u.body.children.length : 0) + (u.hand ? u.hand.children.length : 0); }
// 溜めてよい体：徒・名無し・無傷・馬も荷も竹束も無い・槍も笠も落としていない・作りの直後と子の数が同じ（刺さった矢などが無い）・旗の材質の包みの無い戦
function clean(A, u) {
  return u._hKey && u._hPose && REC_TYPE.has(u.type) && !u.name && !u.isPlayer && u.alive && u.hp > 0 && !(u.maxHp > u.hp) && !u.mounted && !u.horse && !u.tatake && !u.dropped && !u.hatOff
    && u.mesh && !u.mesh._f21h && u.wpn && u.wpn.parent === u.hand && kidsN(u) === u._hKids && !A.world?.def?.unitFlagMaterial && !u.stain && !u._hGhost;
}
// 01/02 溜めの鍵を粗く（?hrecloose=0 で前）：姿の鍵は顔・肌・布の色の組（vi・face・skin・cloth…）まで入り、一つの型に十二ほどの組があって
//   志賀 60 秒で溜め 52・当たり 3・外れ 45（溜めた体が使われず記憶に残るだけ）。名の無い徒は同じ組・型・旗・得物・笠なら顔と色の違う体でよい
//   （新しく出る名の無い兵の一人＝前に見た者と比べられない）。同じ姿があればそれを先に使う
const HREC_LOOSE = typeof location === 'undefined' || !/[?&]hrecloose=0(&|$)/.test(location.search);
const REC_VAR = /"(vi|face|skin|cloth|armor|helm|hatColor|odoshi|kasaShape)":\d+/g, _coarse = new Map();
function coarseKey(k) { if (!HREC_LOOSE) return k; let c = _coarse.get(k); if (c === undefined) { c = k.replace(REC_VAR, '"$1":0'); if (_coarse.size < 512) _coarse.set(k, c); } return c; }
function recPut(A, u) {
  const M = (A._hRec ||= new Map()), ck = coarseKey(u._hKey); let L = M.get(ck);
  if ((A._hRecN || 0) >= REC_ALL || (L && L.length >= (HREC_LOOSE ? 2 * REC_KEY : REC_KEY))) return;
  const b = { pose: u._hPose, kids: u._hKids, key: u._hKey }; for (const k of PARTS) b[k] = u[k];
  if (!L) M.set(ck, (L = [])); L.push(b); A._hRecN = (A._hRecN || 0) + 1; A._hStat.recPut++;
  for (const k of PARTS) { const v = u[k]; if (v && v.isObject3D) u[k] = HOLLOW; }   // 同じ体を二人が持たない：外した兵（gone でも兵の表に暫く残り、影の選びなどが触る）の形の鍵は空の置き物へ（unit_shed.js の GONE_PART と同じ考え）
}
function recTake(A, u, key) {
  if (!HREC || A.reserving || u.isPlayer || !REC_TYPE.has(u.type)) return false;
  u._hKey = key;   // 支度の兵も鍵を持つ（外れた時に溜められるように）
  if (!(A.time > 0)) return false;
  const L = A._hRec?.get(coarseKey(key)); let b = null;
  if (L && L.length) { let i = L.length - 1; while (i > 0 && L[i].key !== key) i--; b = L[i]; L[i] = L[L.length - 1]; L.pop(); if (b.key !== key && A._hStat) A._hStat.recLoose = (A._hStat.recLoose || 0) + 1; }
  if (!b) { if (A._hStat) A._hStat.recMiss++; if ((A._hMissK ||= []).length < 12) A._hMissK.push(key); return false; }
  A._hRecN--; A._hStat.recHit++;
  for (const k of PARTS) u[k] = b[k];
  for (let i = 0; i < POSE.length; i++) { const o = u[POSE[i]], p = b.pose[i]; if (o && p) { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[3], p[4], p[5]); } }
  u.mesh._unit = u; u.mesh.visible = true; u._hPose = b.pose; u._hKids = b.kids;
  if (u.flag) u.flag.visible = true;
  if (u.wpn) u.wpn.visible = true;
  poseArms(u);
  return true;
}

// 根の直し②二段目（12/27・?root1227=1 の時だけ・?rootbody=0 で切・docs/specs/root_soldiers_1227.md「二段目」）：体と兵を分ける。
//   画面の外（視界の外・帳の出す枠〔視界＋25°・80m〕の外・本人の周り 18m の外）の名の無い徒は、体（PARTS）を自分の手元へ預けて場から外す。
//   兵は army.units に残り、動き・斬り合い・数え・台本の掴み（g.units・g.count）は今まで通り。出す枠へ入るコマで同じ体を返す＝振り向けば同じ兵。
//   預けている兵の数だけ兵の数の上限が上がる（device_tier.js MEM_BUDGET.real）＝体のある兵は 150 のまま、視界の前へ本物が立つ。
// 01/02 案 B（?hshiya=1・docs/specs/hshiya_0102.md）：体の預け・返し（二段目）と遠い兵の帳歩き（四段目）だけ借りる＝体のある兵は 150 のまま。?root1227=1 のほかの段（厚い行・蓋・席の渡し・支度の見込み）は入れない
const HS_ONLY = HSHIYA && !ROOT1227;
const RBODY = (ROOT1227 || HSHIYA) && typeof location !== 'undefined' && !/[?&]rootbody=0(&|$)/.test(location.search);
// 支度の間の見込み（?rootprep=N・既定 100）：支度は上限の天井（記憶の予算・250）まで兵を立て、始まってから画面の外の兵の体を預ける。
//   預けた数が足りなければ上限は一秒に 10 人ずつ下がり、戦ごとの間引きが画面の外・遠い兵から外す（今までの上限の働き）
const RB_PREP = RBODY && !HS_ONLY ? +((/[?&]rootprep=(\d+)/.exec(location.search) || [])[1] ?? (ROOT_LID ? 0 : 100)) : 0;   // 12/28 T10 蓋：時を見る前に見込みで立てない
// 預け方（12/27 作り直し一度）：始めは体の鍵（PARTS）を空の置き物へ替えたが、本能寺の小袖の形合わせ（b_honnoji.js honnoClothes）のように
//   戦が兵の体の部品を後から触る所で落ちた（全 65 戦の通しで本能寺が止まった）。→ 兵の持つ体の鍵は一つも替えず、体の根（u.mesh）を場から外すだけにする
//   （待つ備の体外し idle_park.js と同じやり方＝戦が部品を触っても本物の体に当たる）。
// 12/28 kaito2 T1（docs/specs/kazu_t1_1228.md）：余りを 4m の決め打ちから「4m＋遠さの 0.12 倍（約 7 度）」へ。体を返した後に台本が視点を振る戦（野田福島の開戦の引き・一コマ 3 度）で、
//   60m 先の兵が一コマだけ体の無いまま映った（のべ 1〜6 人）。預け・返しの両方が同じ式を通る。?rbturn=0 で前
const RB_TURN = ROOT1227 && typeof location !== 'undefined' && /[?&]rbturn=0(&|$)/.test(location.search) ? 0 : 0.12;
function rbSeen(A, p, cam, frustum, r) {
  const fogFar = A.world?.scene?.fog?.far ?? A.scene?.fog?.far ?? 180;
  if (Math.hypot(p.x - cam.x, p.z - cam.z) > fogFar + 10) return false;
  if (!frustum) return true;
  _sph.center.set(p.x, (p.y || 0) + 0.9, p.z); _sph.radius = r + (r >= 4 ? RB_TURN * Math.hypot(p.x - cam.x, p.z - cam.z) : 0); const ok = frustum.intersectsSphere(_sph); _sph.radius = 1.6; return ok;
}
function rbNear(A, p, r) { const f = A._hFocus; return !!f && Math.abs(p.x - f.x) < r && Math.abs(p.z - f.z) < r; }
// 預けてよい兵：名の無い徒（足軽・鉄砲・弓）で、馬・竹束・幟・荷を持たず、倒れ・登り・引きずり・退きの最中でなく、待つ備の体外し（idle_park）に入っていない者
// 十一回目（12/28・?rootsam=1 の時だけ・既定は切）：名の無い侍の徒も預ける（十回目の数え＝視界の外で体を持つ一番大きい束 26〜31 人）
const RB_SAM = RBODY && ROOT1227 && /[?&]rootsam=1(&|$)/.test(location.search);
function rbCan(A, u) {
  return u._hsPick === undefined && (REC_TYPE.has(u.type) || (RB_SAM && u.type === 'samurai')) && !u.name && !u.isPlayer && u.alive && u.hp > 0 && !u.gone && !u._rb && !u._hGhost && !u._ipk && !u.mounted && !u.horse && !u.tatake
    && !u.dying && !u.downed && !u.climb && !u.dragging && !u.fleeing && u._k153Leave == null && !u.stdHeld && !u.isStandard
    && u.mesh && u.mesh.parent === A.scene && !u.mesh._f21h;
}
function rbStrip(A, u, over) { A.scene.remove(u.mesh); u._rb = true; u._rbOver = !!over; A._rbL.push(u); ROOT_STAT.stripN++; }
function rbBack(A, u, show) {
  if (!u._rb) return;
  u._rb = false; ROOT_STAT.backN++;
  if (u._rw) rwOff(A, u);   // 四段目：体を返すコマに考えも返す（同じ兵・同じ所）
  if (!u.mesh || u.mesh.parent) return;   // 戦が先に場へ戻した
  u.mesh.position.copy(u.pos); u.mesh.rotation.y = u.heading || 0;
  if (show && !u.gone) { if (u._ipk) u._ipParent = A.scene; else A.scene.add(u.mesh); }   // 休む備（idle_park）の体は、起こす時に idle_park が場へ戻す
}
// 描く前の返し（battle.js の updateCamera の後の一行が呼ぶ）：army.update が受け取る視界は一コマ前のカメラなので、切り替え・速い振り向きのコマで
//   体の無い兵が映らないよう、動かした後のカメラの視界（＋4m）に入った兵へその場で体を返す
const _lateF = new THREE.Frustum(), _lateM = new THREE.Matrix4();
function rbLate(A, camera) {
  camera.updateMatrixWorld(); _lateM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _lateF.setFromProjectionMatrix(_lateM);
  const c = camera.position; A._rbCam = c;   // 一番新しい「描いたカメラ」の視界（despawn の包みも読む）
  const R = A._rbL; if (!R || !R.length) return;
  for (let i = R.length - 1; i >= 0; i--) {
    const u = R[i]; if (!u._rb || u.gone || !rbSeen(A, u.pos, c, _lateF, 4)) continue;
    rbBack(A, u, true); R[i] = R[R.length - 1]; R.pop(); ROOT_STAT.lateN++;
  }
}
const RB_OVER = RBODY && !/[?&]rootover=0/.test(location.search);   // ?rootover=0 で三段目（溢れの預け）だけ切
// 四段目（歩く遠い組の帳歩き・12/27 七回目・docs/specs/root_soldiers_1227.md「七回目」）：?rootwalk=0 でこの段だけ切。
//   遠く映っていない台本の兵の半分は「歩いている組」（move・path・retreat）で、眠らせ（real_focus.js sleepFarFor）は歩く組を飛ばすので席が空かなかった。
//   体を預けた兵（u._rb＝映っていない）のうち、歩く組でカメラ・本人から 60m より遠く・60m 内に敵のいない組の名の無い徒は、考え・足・手足を休ませ（units.js の idleSkip の口）、
//   所だけを組の要（g.anchor）の動いた分だけ毎コマ進める。兵は army.units・g.units に残る（台本の「着いた・全滅・人数」は変わらない）。
//   体を返すコマ（rbBack＝視界・出す枠・本人の近く）・組の命が替わった・敵が寄った・斬られた時に、同じ兵を同じ所で起こす。
//   休ませた人数だけ兵の数の上限の天井を上げる（device_tier.js rootCapExtra の二つ目・60 人まで）＝考える兵は 250 のまま、空いた席へ近い行が厚く立つ。
const RWALK = RBODY && !/[?&]rootwalk=0(&|$)/.test(location.search);
const RW_FAR2 = 60 * 60, RW_MAX = 100;   // 出は 60m・入りは 66m（数えの物差し「60m より遠く映っていない」と同じ）
// 七回目の二：持ち場で待つ遠い組（hold・yari）も同じ口で休ませる（要が動かないので所はそのまま。眠らせ sleepFarFor は近い行が立つ時しか回らず「眠れる筈(hold)」が姉川で 69〜79 人残っていた）。?rwhold=0 で歩く組だけ
const RW_HOLD = ROOT1227 && !/[?&]rwhold=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '');
const rwOrder = (g) => g.order === 'move' || g.order === 'path' || g.order === 'retreat' || (RW_HOLD && (g.order === 'hold' || g.order === 'yari'));
function rwOff(A, u) {
  u._rw = false; if (!u._ipk) u.idleSkip = false; ROOT_STAT.rwOff = (ROOT_STAT.rwOff || 0) + 1;
  const w = A.world; if (w && w.heightAt && u.pos) { const y = w.heightAt(u.pos.x, u.pos.z); if (y === y) u.pos.y = y; }   // 進めた先の地面へ
}
function rwStep(A, dt, cam) {
  const W = (A._rwL ||= []), f = A._hFocus, S = ROOT_STAT;
  // 毎コマ：要の動いた分だけ所を進める。起こす訳があれば起こす（体は rbBack が返す）
  for (let i = W.length - 1; i >= 0; i--) {
    const u = W[i], g = u._rwG;
    if (u._rw && u._rb && u.alive && !u.gone && u.hp >= u._rwHp && g === u.group && rwOrder(g) && !g.routed && !g._foe60 && !u.target) {
      const p = u.pos, ax = g.anchor.x, az = g.anchor.z;
      p.x += ax - u._rwAx; p.z += az - u._rwAz; u._rwAx = ax; u._rwAz = az;
      const dx = p.x - cam.x, dz = p.z - cam.z;
      if (dx * dx + dz * dz > RW_FAR2 && !(f && (p.x - f.x) * (p.x - f.x) + (p.z - f.z) * (p.z - f.z) < RW_FAR2)) continue;
    }
    { const Y = (S.rwWhy ||= {}), y = !u._rb ? '体が返った' : !u.alive || u.gone ? '倒れ' : u.hp < u._rwHp ? '斬られ' : g !== u.group || !rwOrder(g) ? '命が替わった' : g.routed ? '崩れ' : g._foe60 ? '敵60m' : u.target ? '狙い' : '近い'; Y[y] = (Y[y] || 0) + 1; }   // 起こした訳の数え（道具が読む）
    if (u._rw) rwOff(A, u);
    u._rwG = null; W[i] = W[W.length - 1]; W.pop();
  }
  // 半秒に一度：新しく休ませる（体を預けた兵だけ＝映っていない事は rbStep が見た）
  if ((A._rwT = (A._rwT || 0) - dt) <= 0) {
    A._rwT = 0.5; const G = A.groups;
    for (let k = 0; k < G.length && W.length < RW_MAX; k++) {
      const g = G[k]; if (!g.units || !g.anchor || !rwOrder(g) || g.isPlayerSquad || g.isTomo || g.shFill || g.noSleepFar || g.routed || g.marchDeco || g.hidden || g._foe60 || g._foeNear) continue;
      const ax = g.anchor.x, az = g.anchor.z, dx = ax - cam.x, dz = az - cam.z;
      if (dx * dx + dz * dz < RW_FAR2 * 1.21 || (f && (ax - f.x) * (ax - f.x) + (az - f.z) * (az - f.z) < RW_FAR2 * 1.21)) continue;   // 入りは 66m・出は 60m（境で出入りを繰り返さない）
      for (let i = 0, U = g.units; i < U.length && W.length < RW_MAX; i++) {
        const u = U[i]; if (!u._rb || u._rw || u.idleSkip || u._ipk || !u.alive || u.gone || u.name || u.isPlayer || u.target || u.atk || u.fleeing || !REC_TYPE.has(u.type)) continue;
        const p = u.pos, ux = p.x - cam.x, uz = p.z - cam.z; if (ux * ux + uz * uz < RW_FAR2 * 1.21) continue;
        u._rw = true; u._rbOver = true; u.idleSkip = true;   /* 体は本当に映るコマ（rbSeen・rbLate）まで預けたまま＝出す枠の縁での出入りで起こさない */ u._rwG = g; u._rwAx = ax; u._rwAz = az; u._rwHp = u.hp; W.push(u); S.rwOn = (S.rwOn || 0) + 1;
      }
    }
  }
  const n = W.length; S.rwNow = n; if (n > (S.rwMax || 0)) S.rwMax = n;
  A._rwHold = Math.max(n, (A._rwHold || 0) - dt * 5);   // 起こした分の天井は一秒に 5 人ずつ下げる（一度に起きても画面の外の兵を急に外さない）
}
const _ov = []; let _ovN = 0; const _ovCmp = (a, b) => (b ? b._rbD : -1) - (a ? a._rbD : -1);
// 十三回目（12/28）：行の持ち場（x,z・半径 r）が今 映っているか（霧まで・視界の内）。カメラが分からない時は「映っている」と答える＝厚い行を通さない側へ倒す。
//   root_soldiers.js rootFit の前で fujin_place.js placeRows の一か所が呼ぶ（見えている所に厚い行を一度に立てない＝湧きを作らない）
export function rootSpotSeen(A, x, z, y, r) {
  const cam = A && (A._rbCam || A._hCam); if (!cam) return true;
  _spot.x = x; _spot.y = y || 0; _spot.z = z; return rbSeen(A, _spot, cam.position || cam, A._hFrustum, r);
}
const _spot = { x: 0, y: 0, z: 0 };
// 12/28 kaito2 T1：敵の波へ席を渡す（units.js spawnSteps の一か所が呼ぶ・docs/specs/kazu_t1_1228.md）。
//   設楽原は柵の内の味方が 250 の席をほぼ全部持ち、寄せる武田が二人ずつしか立てなかった（35 秒の敵 34→16）。
//   渡すのは体を預けた（＝映っていない）名の無い味方だけ・本人から遠い順・組に三人は残す・味方が席の半分に減るまで。映っている兵には触らない
const RYIELD = RBODY && ROOT1227 && !/[?&]rootyield=0(&|$)/.test(location.search);
function rbYield(A, need, cap) {
  const f = A._hFocus; if (!A._rbL || !f || need <= 0 || !(A.time > 3)) return 0;
  let ally = 0, foe = 0; for (const u of A.units) if (u.alive && !u.gone && !u.isPlayer) { if (u.team === 0) ally++; else foe++; }
  if (foe >= Math.floor(cap / 2)) return 0;   // 敵がもう席の半分を持つ時は渡さない（姉川・志賀：敵 130〜160 人なのに味方の席を渡し、画面の本物が渡し無しより少なくなった。?rootyield=0 で渡し無し）
  let left = Math.min(need, ally - Math.floor(cap / 2), Math.floor(cap / 2) - foe); if (left <= 0) return 0;
  // 体を預けた者だけでは波の時に 1〜25 人しか居なかった（組が三人・台本の残す印を除いた後）ので、体を持ったまま映っていない者（預けてよい型・本人の 22m より先・余りつきの視界の外）も候補にする
  const cam = A._rbCam || A._hCam, out = (u) => u._rb || !!cam && rbCan(A, u) && !rbNear(A, u.pos, 22) && !rbSeen(A, u.pos, cam, _lateF, 6) && !(A._hCam && rbSeen(A, u.pos, A._hCam, A._hFrustum, 6));
  const C = A.units.filter((u) => u.team === 0 && u.alive && !u.gone && out(u) && !u.name && !u.isSub && !u.keepReal && !u.officerGuard && !u.target && !u.atk && u.group && !u.group.isPlayerSquad && !u.group.isTomo);
  C.sort((a, b) => Math.hypot(b.pos.x - f.x, b.pos.z - f.z) - Math.hypot(a.pos.x - f.x, a.pos.z - f.z));
  let k = 0;
  for (const u of C) {
    if (left <= 0) break;
    let n = 0; for (const q of u.group.units) if (q.alive && !q.gone) n++; if (n <= 3) continue;
    A.despawn(u); if (u.gone) { k++; left--; }
  }
  ROOT_STAT.yieldAsk = (ROOT_STAT.yieldAsk || 0) + need; ROOT_STAT.yieldN = (ROOT_STAT.yieldN || 0) + k;
  return k;
}
function rbStep(A, dt, cam, frustum) {
  const L = A._hLedger, R = (A._rbL ||= []);
  for (let i = R.length - 1; i >= 0; i--) {
    const u = R[i];
    if (u._rb && !u.gone) {
      const p = u.pos;
      if (!u.mesh.parent && u.alive && u.hp > 0 && !u.dying && !u.downed && (u._rbOver ? !rbNear(A, p, 7) : !rbNear(A, p, 18) && L.isViewCell(u._hid) !== 2) && !rbSeen(A, p, cam, frustum, 4)) continue;
      rbBack(A, u, true);
    } else if (u._rb) u._rb = false;   // 預けたまま外された（despawn の包みが先に返すので、ここへは来ない見込み）
    R[i] = R[R.length - 1]; R.pop();
  }
  if ((A._rbT = (A._rbT || 0) - dt) <= 0) {
    A._rbT = 0.25; const U = A.units; let bodyN = 0;
    for (let i = 0; i < U.length; i++) {
      const u = U[i]; if (u.alive && !u.gone && !u._rb && !u.isPlayer && u.type !== 'porter') bodyN++;
      if (u._rb || u._hid === undefined || !rbCan(A, u)) continue;
      const p = u.pos; if (rbSeen(A, p, cam, frustum, 6)) continue;
      if (rbNear(A, p, 22) || L.isViewCell(u._hid) === 2) { if (RB_OVER && _ovN < 256 && !rbNear(A, p, 9)) { u._rbD = (p.x - cam.x) * (p.x - cam.x) + (p.z - cam.z) * (p.z - cam.z); _ov[_ovN++] = u; } continue; }
      rbStrip(A, u); bodyN--;
    }
    // 三段目（溢れの預け）：体のある兵が上限（150）を越えた分は、映っていない兵（出す枠の縁・本人の横と後ろ 9m より先）を遠い順に預ける。映っている兵には触らない
    let ovFree = _ovN;   // 九回目：預けられるのに預けていない体（映っていない・9m より先）の数＝視界の行が使える体の席（root_soldiers.js rootFit）
    if (_ovN) {
      const cap = rootCapExtra.base || 150;
      if (bodyN > cap) {
        _ov.length = _ovN; _ov.sort(_ovCmp);
        for (let i = 0; i < _ovN && bodyN > cap; i++) { rbStrip(A, _ov[i], true); bodyN--; ovFree--; ROOT_STAT.overN = (ROOT_STAT.overN || 0) + 1; }
      }
      for (let i = 0; i < _ovN; i++) _ov[i] = null; _ovN = 0;
    }
    const S = ROOT_STAT; S.bodyFree = ovFree; S.capBase = rootCapExtra.base | 0; S.capCeil = rootCapExtra.ceil | 0; S.bodyNow = bodyN; S.bodySum += bodyN; S.bodyN++; if (A.time > 15 && bodyN > S.bodyMax) S.bodyMax = bodyN;   // 体のある兵（始めの十五秒は支度の山を預けている途中）
  }
  const n = R.length, S = ROOT_STAT; S.bodiless = n; if (n > S.bodilessMax) S.bodilessMax = n;
  if (RWALK) rwStep(A, dt, cam);
  { const sh = rootLidShut(), h0 = A._rbHold || 0, w0 = A._rwLid || 0, w1 = A._rwHold || 0;   // 12/28 T10 蓋：閉じている間は上限を今の値から増やさない（下がるのは前と同じ一秒 10 人ずつ）
    A._rbHold = sh ? Math.max(Math.min(n, h0), h0 - dt * 10) : Math.max(n, h0 - dt * 10); A._rwLid = sh ? Math.min(w0, w1) : w1; }
  S.capExtra = (HS_ONLY ? rootCapExtra(A._hsLive | 0, 0) : rootCapExtra(Math.floor(A._rbHold), Math.floor(A._rwLid))) || 0;   // 案 B だけの時：上限へ足すのは視界へ被せた兵の数だけ（台本の兵の席 150 は変えない）   // 振り向いた一瞬に上限が落ちて後ろの兵を外さない（一秒に 10 人ずつ下げる）
}

// 帳は戦ごとに一つ（World は戦ごとに作られる）。兵より先に絵の兵（armyHost）が載る戦でも、後の addUnit で消さない（heichou_bu_1227.md 二段目の留意）
function ledgerOf(w) { if (!w) return heichouReset(); if (!w._hLedger) w._hLedger = heichouReset(); return w._hLedger; }
function teamNo(A, t) { const m = (A._hTeam ||= new Map()); let k = m.get(t); if (k === undefined) { k = m.size & 255; m.set(t, k); } return k; }

function seen(A, u, cam, frustum) {
  if (!u.mesh) return false;
  const fogFar = A.world?.scene?.fog?.far ?? A.scene?.fog?.far ?? 180;
  const p = u.mesh.position, c = cam;   // cam は battle.js が渡すカメラの位置（Vector3）
  if (c && Math.hypot(p.x - c.x, p.z - c.z) > fogFar) return false;   // 霧の奥
  if (!frustum) return !u.offscreen;
  _sph.center.set(p.x, p.y + 0.9, p.z);
  return frustum.intersectsSphere(_sph);
}

// 決まり 16：本人の周り15m の兵は、視界の外（背中）でも外さない（後ろの斬り合いが消えない）
function nearMe(A, u) { const f = A._hFocus, p = u.mesh?.position || u.pos; return !!f && !!p && Math.abs(p.x - f.x) < 15 && Math.abs(p.z - f.z) < 15 && Math.hypot(p.x - f.x, p.z - f.z) < 15; }

// 根の直し②：「映っている（視界の中・霧の手前）か、本人の周り15m」の判じを外へ出す一つの口。despawn を通らずに体を外す所（idle_park・降参の連れ去り）が使う。
//   カメラをまだ受け取っていない（戦の始め）時は偽＝今まで通り
export function heichouSeen(A, u) { return !!A && !!A._hCam && !!u && !!u.mesh && (seen(A, u, A._hCam, A._hFrustum) || nearMe(A, u)); }

export function heichouAttach(Army) {
  if (!HEICHOU_ON || Army.prototype._heichouOn) return;
  Object.defineProperty(Army.prototype, '_heichouOn', { value: true });
  const addUnit = Army.prototype.addUnit, despawn = Army.prototype.despawn, update = Army.prototype.update;
  if (RYIELD) Army.prototype._rbYield = function (need, cap) { try { return this._hLedger ? rbYield(this, need, cap) : 0; } catch (e) { if (!this._hErr) { this._hErr = 'yield ' + String(e && e.message); console.warn('heichou yield', e); } return 0; } };
  if (RBODY) Army.prototype._rbLate = function (camera) { if (this._hLedger) try { rbLate(this, camera); } catch (e) { if (!this._hErr) { this._hErr = 'late ' + String(e && e.message); console.warn('heichou late', e); } } };
  // 12/28 T14 ?cutsee=1（既定は切・docs/specs/t14_sonota_1228.md）：カメラが一コマで 3m より飛んだコマと次の三コマは、描く直前に、映っている兵の山の陰を新しいカメラで見直す。
  //   判じは一コマ前のカメラで順番に回るので、飛んだ直後の 1〜2 コマだけ山の陰の兵が描かれて消えていた（天王寺の囲みの門徒）。飛ばないコマは引き算三つだけ
  if (/[?&]cutsee=1(&|$)/.test(location.search)) { const late0 = Army.prototype._rbLate, F = new THREE.Frustum(), M = new THREE.Matrix4(), P = new THREE.Vector3();
    Army.prototype._rbLate = function (camera) { if (late0) late0.call(this, camera);
      const c = camera.position, o = this._cutAt || (this._cutAt = { x: c.x, y: c.y, z: c.z, n: 0 }); if (Math.abs(c.x - o.x) + Math.abs(c.y - o.y) + Math.abs(c.z - o.z) > 3) o.n = 4; o.x = c.x; o.y = c.y; o.z = c.z; if (o.n <= 0) return; o.n--;
      camera.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const u of this.units) { if (!u.mesh || !u.mesh.parent || u.camHidden || u.gone || u.isPlayer || !u.alive) continue; P.set(u.pos.x, u.pos.y + 1, u.pos.z); if (F.containsPoint(P)) this._seeBack(u, c); }
    }; }
  if (HREC) Army.prototype._hRecycleTake = function (u, key) { return recTake(this, u, key); };
  const clearCorpse = Army.prototype.clearCorpse;
  if (clearCorpse) Army.prototype.clearCorpse = function (i) {   // 物差し：片付けた亡骸が群れに数えられたか（corpseHeap）・消しっぱなしか（corpseLost）
    const S = this._hStat, b = this.k786s?.heapBodies || 0;
    if (HCORPSE && S) this._heapNear = 15;   // gore_k786.js k786Heap が読む（帳の載った戦だけ）
    const r = clearCorpse.call(this, i);
    if (S) { if ((this.k786s?.heapBodies || 0) > b) S.corpseHeap = (S.corpseHeap || 0) + 1; else S.corpseLost = (S.corpseLost || 0) + 1; }
    return r;
  };

  Army.prototype.addUnit = function (g, o) {
    const t0 = this.time > 0 ? performance.now() : 0;
    const u = addUnit.call(this, g, o);
    if (HREC && u && u._hKey && u.mesh && !u._hPose) { u._hPose = snapPose(u); u._hKids = kidsN(u); }   // 作りの直後の構えと子の数（被せる時に戻す・汚れの見分け）
    if (t0 && this._hStat && u && !u.isPlayer) {   // 三段目の物差し：戦の途中で new した体の数と時間（体の使い回しで 0 へ寄せる・heichou_bu_1227.md 三段目）
      const ms = performance.now() - t0, S = this._hStat; S.midN++; S.midMs += ms; if (ms > S.midMax) S.midMax = ms; if (ms > 8) S.mid8++; if (u.name) S.midNamed++;
    }
    if (u && this._hsId != null) { u._hid = u._hsPick = this._hsId; }   // 案 B：視界へ被せた行の兵は、帳の同じ番号のまま（写しを足さない＝数は同じ）
    if (u && u._hid === undefined) {
      if (!this._hLedger) { if (ROOT1227) rootLidReset(); if (RBODY) { ROOT_STAT.bodiless = 0; ROOT_STAT.capExtra = rootCapExtra(this._rbHold = RB_PREP) || 0; } this._hLedger = ledgerOf(this.world); if (this.world) this._hTeam = (this.world._hTeam ||= new Map()); this._hGhosts = []; this._hStat = { ghosts: 0, ghostPeak: 0, ghostFreed: 0, savedVisible: 0, ghostOver: 0, midN: 0, midMs: 0, midMax: 0, mid8: 0, midNamed: 0, shedAlive: 0, recPut: 0, recHit: 0, recMiss: 0 }; if (typeof window !== 'undefined') window.__heichou = { army: this, ledger: this._hLedger, stat: this._hStat }; }
      u._hid = this._hLedger.add({ x: u.pos.x, z: u.pos.z, yaw: u.heading || 0, hp: u.hp ?? 1, team: teamNo(this, u.team), named: !!u.name });
    }
    if (HSHIYA && this._hLedger && !this._hsOn) hsInit(this);
    return u;
  };

  Army.prototype.despawn = function (u) {
    if (!u || u.gone) return despawn.call(this, u);
    if (u._rb) rbBack(this, u, false);   // 根の直し②二段目：体を預けた兵は、体を返してから今まで通りの外し（溜めへ）
    const keep = !this._despawnNow && !u.isPlayer && u.mesh && this._hCam && (seen(this, u, this._hCam, this._hFrustum) || nearMe(this, u) || (this._rbCam && rbSeen(this, u.pos, this._rbCam, _lateF, 1.6)));   // 二段目：コマの頭の台本が外す時の視界は二コマ前のカメラ→一番新しい描いたカメラでも見る   // 12/27 自分の周り15m（決まり 16）は視界の外でも残す
    const shed = u.alive && u.hp > 0 && !u.name && !u.isPlayer && !u.fleeing;   // 無傷で外された名の無い兵（使い回せた体の数の見込み）
    const rec = HREC && !keep && this._hStat && clean(this, u);
    despawn.call(this, u);
    if (!u.gone) return;   // K153 の退く者になった（画面の外へ歩いてから外れる）
    if (shed && this._hStat) this._hStat.shedAlive++;
    if (rec && u.mesh && !u.mesh.parent) recPut(this, u);
    if (u._hsPick !== undefined) hsGone(this, u); else
    if (u._hid !== undefined && this._hLedger) this._hLedger.park(u._hid);
    if (keep) {
      this.scene.add(u.mesh); u._hGhost = true; if (u.imp) { u.imp = false; u.mesh.visible = true; }   // 遠い板（impostor）で描かれていた者は体で残す
      this._hGhosts.push(u); this._hStat.savedVisible++; if (ROOT1227) ROOT_STAT.kept++;
      if (this._hGhosts.length > GHOST_MAX) this._hStat.ghostOver++;
    }
  };

  Army.prototype.update = function (dt, focus, cam, frustum) {
    const r = update.call(this, dt, focus, cam, frustum);
    if (!this._hLedger) return r;
    try { heichouStep(this, dt, focus, cam, frustum); } catch (e) { if (!this._hErr) { this._hErr = String(e && e.message); console.warn('heichou', e); } }   // 帳の誤りで戦のコマを止めない
    return r;
  };
}

const HBEAT = typeof location === 'undefined' || !/[?&]hbeat=0(&|$)/.test(location.search);
function heichouStep(A, dt, focus, cam, frustum) {
  {
    if (ROOT1227) rootLidTick(performance.now());   // 12/28 T10 蓋：一コマの時の見張り
    if (cam) { A._hCam = cam; A._hFrustum = frustum; }
    if (focus) A._hFocus = focus;
    const L = A._hLedger, U = A.units;
    // 12/29 kaito2 T1（docs/specs/kazu_t1_1228.md 十六・重さ）：帳の書き戻し・隊の拍・格子の作り直しは戦の時計で 0.1 秒ごとにまとめる（毎コマ全員分で一コマ 0.45ms・兵を増やさなくても掛かる丸損だった）。
    //   格子を使うのは 0.25 秒ごとの預けの判じだけ。体を返す判じ（rbSeen・rbLate）は毎コマ今の視界で見る。重いコマ（0.1 秒より長い）では今まで通り毎コマ。?hbeat=0 で前
    const beat = !HBEAT || !((A._hBeat = (A._hBeat ?? 1) + dt) < 0.1), bdt = HBEAT ? Math.min(A._hBeat, Math.max(dt, 0.2)) : dt; if (beat) A._hBeat = 0;
    if (beat) {
    // 本物の兵が帳の正しさを書き戻す（決まり 18）。倒れた者は帳でも倒れ（死体は帳に残る・決まり 4）
    // 見えている斬り合いの速さを帳の見えない減り方へ寄せる（決まり 14・noteRealKill。?hkill=0 で切）：相手と組んでいる本物の数を組ごとに数える
    const E = HKILL ? (A._hEng ||= new Map()) : null; if (E) E.clear();
    let dead = null;
    for (let i = 0; i < U.length; i++) {
      const u = U[i], id = u._hid; if (id === undefined || u.gone) continue;
      if (u.alive) { L.sync(id, u.pos.x, u.pos.z, u.heading, u.hp); if (E && u.target) E.set(u.team, (E.get(u.team) || 0) + 1); }
      else if (L.state(id) === 1) { L.kill(id); if (E && !u._hGhost) (dead ||= (A._hDead ||= [])).push(u.team); }
    }
    if (E) { let k = 0; for (const c of E.values()) k += c; L.setEngaged(k); }
    if (dead) {
      for (let j = 0; j < dead.length; j++) { let foes = 0; for (const [t, c] of E) if (t !== dead[j]) foes += c; L.noteRealKill(foes); A._hStat.realKills = (A._hStat.realKills || 0) + 1; }
      dead.length = 0; A._hStat.killRate = L.cfg.killRate;
    }
    }
    // 影：画面の外か霧の奥へ出たコマで外す
    const G = A._hGhosts;
    for (let i = G.length - 1; i >= 0; i--) {
      const u = G[i];
      if (!cam || !seen(A, u, cam, frustum) && !nearMe(A, u)) { A.scene.remove(u.mesh); u._hGhost = false; G[i] = G[G.length - 1]; G.pop(); A._hStat.ghostFreed++; }
    }
    A._hStat.ghosts = G.length; if (G.length > A._hStat.ghostPeak) A._hStat.ghostPeak = G.length;
    if (HSHIYA && A._hsOn) hsStep(A, L, beat);   // 案 B：視界へ被せてよい数・まだ映っていて外せなかった兵の見直し
    if (RBODY && cam && A.time > 3) rbStep(A, dt, cam, frustum);   // 根の直し②二段目：体の預け・返し
    if (ROOT1227 && cam) rootView(A, cam, frustum, _sph);   // 根の直し②：視界の本物の数え（半秒に一度）
    if (!beat) { /* 帳の拍の間 */ } else if (cam) {
      // battle.js は (dt, 本人の位置, カメラの位置, 視界) を渡す。向きは三人称のカメラ→本人、横の視界は携帯横の約100°
      const fx = (focus?.x ?? cam.x) - cam.x, fz = (focus?.z ?? cam.z) - cam.z, ok = fx * fx + fz * fz > 0.01;
      const hv = HSHIYA && A._hsView;   // 案 B：本当のカメラの向きと横の画角（hsStep が拍ごとに書く）。無ければ前のまま
      L.tick(bdt, { x: cam.x, z: cam.z, dx: hv ? hv.dx : ok ? fx : 0, dz: hv ? hv.dz : ok ? fz : 1, fov: hv ? hv.fov : 1.75, px: focus?.x ?? cam.x, pz: focus?.z ?? cam.z });
    } else L.tick(bdt, null);
    if (HCORPSE && (A._hCorT = (A._hCorT || 0) + dt) > 0.5) { A._hCorT = 0; heapLedgerDead(A, L); }
  }
}
// 帳だけで倒れた者（体の無い討ち取り）の亡骸を群れの升へ（決まり 4・22。12/28）：前は帳に倒れが残るだけで地面に何も無く、振り向いた先に亡骸が無かった。
//   映る所・近くの者は待たせ（P に残す）、画面の外へ出てから置く＝目の前で亡骸がポンと出ない（決まり 1）。P があふれたら古い者は置かない（数だけ corpseSkip）
const DEAD_P = 256;
let k786HeapAt = null;   // 輪を作らないよう、帳の載った戦でだけ後から読む
if (HEICHOU_ON && HCORPSE) import('./gore_k786.js').then((m) => { k786HeapAt = m.k786HeapAt; }).catch(() => {});
function heapLedgerDead(A, L) {
  if (!k786HeapAt) return;
  const P = (A._hDeadP ||= new Float32Array(DEAD_P * 3)), S = A._hStat;
  let k = A._hDeadPN || 0, w = 0;
  for (let i = 0; i < k; i++) {
    if (k786HeapAt(A, P[i * 3], P[i * 3 + 1], P[i * 3 + 2])) { S.corpseLedger = (S.corpseLedger || 0) + 1; continue; }
    P[w * 3] = P[i * 3]; P[w * 3 + 1] = P[i * 3 + 1]; P[w * 3 + 2] = P[i * 3 + 2]; w++;
  }
  const T = (A._hDeadT ||= new Float32Array(96)), m = L.takeDead ? L.takeDead(T) : 0;
  for (let i = 0; i < m; i++) {
    if (k786HeapAt(A, T[i * 3], T[i * 3 + 1], T[i * 3 + 2])) { S.corpseLedger = (S.corpseLedger || 0) + 1; continue; }
    if (w < DEAD_P) { P[w * 3] = T[i * 3]; P[w * 3 + 1] = T[i * 3 + 1]; P[w * 3 + 2] = T[i * 3 + 2]; w++; } else S.corpseSkip = (S.corpseSkip || 0) + 1;
  }
  A._hDeadPN = w; S.corpseWait = w;
}

// 二段目の一歩（12/27）：後詰めの絵の兵（world_army.js armyHost）を帳へ kind=1（体の無い隊）で載せる。
//   人数・地図の点・任務の数えの元を帳一つにする（決まり 2）。体は被せない（bindPainted は溜め _hPool が出来てから）。
//   置き場は隊の真ん中だけ（一人ずつの並び S はまだ載せない）。world.js の部品を移した後の一行が呼ぶ。
export function heichouAttachWorld(World) {
  if (!HEICHOU_ON || World.prototype._heichouOn) return;
  Object.defineProperty(World.prototype, '_heichouOn', { value: true });
  const armyHost = World.prototype.armyHost; if (typeof armyHost !== 'function') return;
  World.prototype.armyHost = function (o) {
    const h = armyHost.call(this, o);
    try {
      if (h && h.n > 0 && h.cx !== undefined) {
        const L = ledgerOf(this), t = teamNo(this, o && o.foe ? 1 : 0), s = L.squad({ team: t, x: h.cx, z: h.cz });
        if (s >= 0) { for (let i = 0; i < h.n; i++) L.add({ x: h.cx, z: h.cz, yaw: h.facing || 0, team: t, squad: s, kind: 1 }); this._hHostN = (this._hHostN || 0) + h.n; }
      }
    } catch (e) { if (!this._hErr) { this._hErr = String(e && e.message); console.warn('heichou host', e); } }   // 帳の誤りで支度を止めない
    return h;
  };
}

// 二段目の二歩（12/27）：布陣の表の取っておきの行（fujin_place.js の _fjPend・_fjNext・止めた _fjHeld）を、行ごとに kind=1 の隊で帳へ載せる。
//   地図の駒・mae_gate の b が数える「本物のいない駒」の元を帳に入れる（決まり 2・9）。本物で立った行（列から抜けた行）は帳から抜き、隊を空ける。
//   体は被せない（bindPainted が切の間）。一人ずつの持ち場は行の幅・奥行きに向きつきで格子に並べる（乱数を使わない＝同じ戦は同じ帳・決まり 8）。
//   fujinTick が一秒に一度呼ぶ（fujin_place.js に一行）。人数は行の数（count）を ROW_MAX で頭打ち（帳の CAP 20000 に収める）
const ROW_MAX = 300;
// 三歩（12/27）：帳の出す枠（視界＋25°・カメラから 80m・本人の周り15m＝heichou.js rebuildGrid の vis 2）に入った行に r._hView を付ける。
//   fujin_place.js が本人の 50m の輪（nearMust）と同じに扱い、その行を本物で立てる（枠は freeRoom が画面の外の兵から空ける＝映っている兵は外さない）。
//   体は今まで通り Army.addUnit が作る（名の無い徒は三段目の溜めから被せる）。帳の行は本物で立てば列から抜け、帳から park される。?hview=0 で切
const HVIEW = typeof location === 'undefined' || !/[?&]hview=0(&|$)/.test(location.search);
// 12/27 21時 手①：?hview2=1＝カメラの向きの ±25° かつ 220m 内の待つ行に r._hFar（fujin_place.js の遠さの判じを 220m に。上限の判じはそのまま）
const HFAR = typeof location !== 'undefined' && /[?&]hview2=1(&|$)/.test(location.search);
const FAR_D = 220, FAR_CO = Math.cos(25 * Math.PI / 180);
function inFar(L, x, z) { const c = L.cam; if (!c || !c.ok) return false; const vx = x - c.x, vz = z - c.z, d = Math.hypot(vx, vz); return d < 30 || (d < FAR_D && (vx * c.dx + vz * c.dz) / d >= FAR_CO); }
function inView(L, ids, lv = 2) { const st = Math.max(1, ids.length >> 4); for (let i = 0; i < ids.length; i += st) if (L.isViewCell(ids[i]) >= lv) return true; return false; }
// 12/28 先立て（決まり 1・17）：近づく試しで天王寺 30m の一秒、出す枠に駒だけ在り本物が居ない（5 駒）＝行を立てる印が出す枠（vis 2）に入ってからで、一秒の拍の遅れが映る。
//   立てる印だけ外す枠（vis 1＝100m・左右 40°・本人 20m）で先に出し、出す枠へ入る前に本物を立てる。地図の口の5つ目（関所の b）は出す枠のまま。?hpre=0 で前
const HBACK = typeof location === 'undefined' || !/[?&]hback=0(&|$)/.test(location.search);
const HPRE = typeof location === 'undefined' || !/[?&]hpre=0(&|$)/.test(location.search);
export function heichouFujin(rt) {
  const w = rt && rt.world, F = rt && rt.flags; if (!HEICHOU_ON || !w || !F) return;
  try {
    const L = ledgerOf(w), M = (w._hRows ||= new Map()), on = new Set(); if (HSHIYA) w._hsRt = rt;
    for (const P of [F._fjPend, F._fjNext, F._fjHeld]) {
      if (!P) continue;
      for (const r of P) {
        if (!r || r._cpR || !(r.x === r.x) || !(r.z === r.z)) continue;
        const k = `${r.key}|${r.name || ''}|${Math.round(r._off || 0)}`; if (on.has(k)) continue; on.add(k);
        if (HFAR) { r._hFar = inFar(L, r.x, r.z); if (r._hFar) w._hFarRows = (w._hFarRows || 0) + 1; }   // fujin_place.js rowKey と同じ名札
        let e = M.get(k);
        if (e && e.ids.length) {
          // 12/28 決まり 14 の後半：帳だけで討たれた数を行の人数（r.count）へ返す。立つ時に名目の人数へ戻ると、振り向いた所で人数が跳ねる。?hback=0 で前
          if (HBACK && L.stat.hiddenKills !== e.hk) { e.hk = L.stat.hiddenKills; let a = 0; for (const id of e.ids) if (L.state(id) === HEICHOU_ST.ALIVE) a++; if (a < e.n) { r.count = Math.max(1, Math.round(e.c0 * a / e.n)); w._hBack = (w._hBack || 0) + 1; } }
          if (HSHIYA) hsRowAt(e, r);
          L.goal(e.s, r.x, r.z); r._hView = HVIEW && !HS_ONLY && !rootLidShut() && inView(L, e.ids, HPRE ? 1 : 2); if (r._hView) w._hViewRows = (w._hViewRows || 0) + 1; continue; }   // 武将に付いた行・段の行き先は持ち場が動く
        const t = teamNo(w, r.side ? 1 : 0), s = L.squad({ team: t, x: r.x, z: r.z }); if (s < 0) continue;
        if (!e) M.set(k, (e = { s, ids: [], f: r.facing || 0 })); else { e.s = s; e.f = r.facing || 0; }
        e.hk = L.stat.hiddenKills; e.c0 = Math.max(1, Math.round(r.count || 200));
        const n = Math.max(1, Math.min(ROW_MAX, Math.round(r.count || 200))), W = Math.max(4, r.w || 20), D = Math.max(2, r.d || 10);
        const cols = Math.max(1, Math.round(Math.sqrt(n * W / D))), rows = Math.ceil(n / cols), f = r.facing || 0, c = Math.cos(f), sn = Math.sin(f);
        const pm = HSHIYA ? Math.min(n, HS_ROW) : 0, PK = pm ? (w._hsRowOf ||= new Map()) : null; if (pm) hsRowAt(e, r);
        for (let i = 0; i < n; i++) {
          const a = ((i % cols) + 0.5) / cols - 0.5, b = (Math.floor(i / cols) + 0.5) / rows - 0.5, lx = a * W, lz = b * D;
          const pk = pm && Math.floor((i + 1) * pm / n) > Math.floor(i * pm / n);   // 案 B：行の中で等間隔の pm 人だけが体を持てる（同じ行は同じ人＝振り向けば同じ兵）
          const id = L.add({ x: r.x + lx * c + lz * sn, z: r.z - lx * sn + lz * c, yaw: f, team: t, squad: s, kind: 1, pick: pk }); if (id < 0) break; e.ids.push(id);
          if (pk) PK.set(id, { e, k: Math.floor(i * pm / n) });
        }
        e.n = e.ids.length;
        w._hRowAdd = (w._hRowAdd || 0) + 1;
      }
    }
    for (const [k, e] of M) {
      if (on.has(k)) continue;
      if (e.ids.length) { for (const id of e.ids) { L.park(id); if (w._hsRowOf) w._hsRowOf.delete(id); } e.ids.length = 0; w._hRowOut = (w._hRowOut || 0) + 1; }
      if (L.freeSquad(e.s)) M.delete(k);
    }
    w._hRowN = on.size;
  } catch (e) { if (!w._hErr) { w._hErr = String(e && e.message); console.warn('heichou fujin', e); } }   // 帳の誤りで布陣の拍を止めない
}

// ---- 01/02 案 B（kaito 1/2「いいよ」・?hshiya=1 の時だけ・既定は切・紙 docs/specs/hshiya_0102.md）：視界の所だけ本物 150 ----
//   元手：帳には取っておきの行の兵が何千人も載っているのに、体が無い（稲生：40 行 12,000 人・視野の 80m 内に 2,000 人前後・本物は 26 人）。
//   帳（heichou.js assignPicks の一か所）が、出す枠の内の印の兵へ近い順に体を被せる。ここは体の作り（Army.addUnit）と外し（Army.despawn）を渡すだけ。
//   数は同じ：被せた兵は帳の同じ番号のまま（写しを足さない）。体の数は 150 のまま（視界の外の台本の兵の体は二段目の預けが外す）。
//   被せた分だけ兵の数の上限を上げる（device_tier.js rootCapExtra）＝台本の兵の席 150 は食わない。天井は記憶の予算（250 まで）。
//   映っている兵は消さない：帳が外すのは外す枠の外（視界＋40° の外・霧の奥）だけ。それでもまだ映っている時（視点の切り替え）は、映らなくなるコマまで残す。
//   目の前に湧かせない：カメラから HS_POP m（軽い描きの消える 60m）より近くで映る所の兵は、その場に出さず、同じ遠さの画面の端の外に立てて持ち場へ歩いて入らせる。
//   60m より先は軽い描き（fujin_light.js）の立つ所なので、その場で本物に替わる（今までの行の立ち方と同じ）。
const HS_ROW = 40, HS_POP = 60;
const HS_STRICT = HSHIYA && /[?&]hsstrict=1(&|$)/.test(location.search);
let hsFromTpl = null;
if (HSHIYA) import('./depth_reserve.js').then((m) => { hsFromTpl = m.fromTpl; }).catch(() => {});   // 輪を作らないよう後から読む（装束の手本 rt._tpl から兵の型を引く口）
const _hsP = { x: 0, z: 0, yaw: 0, hp: 0, team: 0, look: 0, st: 0, squad: 0 }, _hsS = { x: 0, y: 0, z: 0 };
function hsRowAt(e, r) {
  e.side = r.side ? 1 : 0; e.name = r.name || ''; e.flag = r.flag; e.armor = r.armor; e.w = r.w || 20; e.x = r.x; e.z = r.z; e.f = r.facing || 0;
  const g = e.g; if (g && g.anchor && Math.hypot(g.anchor.x - r.x, g.anchor.z - r.z) > 2) g.anchor = { x: r.x, z: r.z };   // 行の持ち場が動けば、被せた組も付いて行く
}
function hsSeenAt(A, x, y, z, r) {
  const cam = A._rbCam || A._hCam; if (!cam) return false;
  _hsS.x = x; _hsS.y = y || 0; _hsS.z = z; return rbSeen(A, _hsS, cam, A._rbCam ? _lateF : A._hFrustum, r);
}
function hsInit(A) {
  const L = A._hLedger; A._hsOn = true; A._hsU = new Map(); A._hsHp = new Map(); A._hsAlt = new Map(); A._hsLateL = []; A._hsLive = 0;
  A._hsStat = { bind: 0, adopt: 0, out: 0, late: 0, lateMax: 0, gone: 0, fail: 0, popWait: 0, walkWait: 0, peak: 0, scriptBody: 0 }; if (typeof window !== 'undefined') window.__hshiya = A._hsStat;
  L.cfg.viewPick = true; L.cfg.pickMax = 0;
  L.onCan((id) => hsCan(A, id)); L.onBind((id) => hsBind(A, id)); L.onFree((id) => hsFree(A, id));
}
function hsCan(A, id) {
  const w = A.world, rt = w && w._hsRt, L = A._hLedger; if (!rt || rt.over || !hsFromTpl || !(A.time > 3) || !w._hsRowOf || !w._hsRowOf.has(id)) return false;
  const late = A._hsU.get(id); if (late && late.alive && !late.gone) return true;
  L.pos(id, _hsP);
  if (w.walkable && w.walkable(_hsP.x, _hsP.z) === false) { A._hsStat.walkWait++; return false; }
  const cam = A._rbCam || A._hCam, hy = (x, z) => (w.heightAt ? w.heightAt(x, z) || 0 : 0);
  A._hsAlt.delete(id);
  if (cam && Math.hypot(_hsP.x - cam.x, _hsP.z - cam.z) < HS_POP && hsSeenAt(A, _hsP.x, hy(_hsP.x, _hsP.z), _hsP.z, 1.6)) {
    // 近くで映る所：カメラを軸に、近い側の画面の端の外へ回した所（同じ遠さ）に立てる。そこも映る・歩けないなら待つ
    const v = A._hsView; if (!v) { A._hsStat.popWait++; return false; }
    const vx = _hsP.x - cam.x, vz = _hsP.z - cam.z, d = Math.max(10, Math.hypot(vx, vz)), side = vx * v.dz - vz * v.dx >= 0 ? 1 : -1, a0 = Math.atan2(v.dx, v.dz);
    for (let t = 0; t < 3; t++) {
      const a = a0 + side * (v.fov / 2 + 0.14 + t * 0.12), x = cam.x + Math.sin(a) * d, z = cam.z + Math.cos(a) * d;
      if (w.walkable && w.walkable(x, z) === false) continue;
      if (hsSeenAt(A, x, hy(x, z), z, 1.6)) continue;
      A._hsAlt.set(id, { x, z }); return true;
    }
    A._hsStat.popWait++; return false;
  }
  return true;
}
function hsGroup(A, rt, e, T) {
  const m = hsFromTpl(T, HS_ROW, { x: e.x, z: e.z }, (e.name || '備') + '（視）', { width: Math.max(8, Math.min(30, e.w * 0.6)), facing: e.f, formation: T.o.formation || 'yari', stay: true, fixed: true, noRout: true, morale: 100, aggro: 15, seekRange: 16, ...(e.side ? {} : { fullStrength: true }) });
  const specs = []; for (const sp of m.list) { const { name, keep, ...o } = sp.o || {}; for (let i = 0; i < (sp.n || 1); i++) specs.push({ type: sp.type === 'cavalry' || sp.type === 'busho' ? 'ashigaru' : sp.type, o }); }
  if (!specs.length) return null;
  const g = A.addGroup(e.side ? { team: 1, order: 'hold', aggro: 8, ...m.o } : { team: 0, faction: rt.def?.sides?.a?.faction || 'oda', order: 'hold', aggro: 9, ...m.o });
  g.stay = true; g.order = 'hold'; g._far = true; g._hsPool = true; g.noSleepFar = true; e.specs = specs;
  return g;
}
function hsBind(A, id) {
  const w = A.world, rt = w && w._hsRt, L = A._hLedger, q = w && w._hsRowOf && w._hsRowOf.get(id), S = A._hsStat; if (!rt || !q) return false;
  const old = A._hsU.get(id); if (old && old.alive && !old.gone) { old._hsLate = false; S.adopt++; return true; }   // 外しを待たせていた同じ兵（まだ映っていた）をそのまま
  const e = q.e, T = rt._tpl && rt._tpl[e.side ? 'E' : 'A']; if (!T || !T.list || !hsFromTpl) { S.fail++; return false; }
  try {
    if (!e.g || !A.groups.includes(e.g)) e.g = hsGroup(A, rt, e, T);
    const g = e.g; if (!g) { S.fail++; return false; }
    const sp = e.specs[q.k % e.specs.length]; L.pos(id, _hsP);
    let walk = false; { const alt = A._hsAlt.get(id); if (alt) { A._hsAlt.delete(id); _hsP.x = alt.x; _hsP.z = alt.z; S.walkIn = (S.walkIn || 0) + 1; walk = true; } }   // 画面の端の外から持ち場へ歩いて入る
    A._hsId = id; let u;
    try { u = A.addUnit(g, { type: sp.type, x: _hsP.x, z: _hsP.z, ...sp.o, ...(e.flag ? { mon: undefined } : {}), flag: e.flag, armor: e.armor }); } finally { A._hsId = null; }
    if (!u) { S.fail++; return false; }
    const y = w.heightAt ? w.heightAt(u.pos.x, u.pos.z) : NaN; if (y === y) u.pos.y = y;
    u.heading = _hsP.yaw || e.f || 0; if (u.mesh) { u.mesh.position.copy(u.pos); u.mesh.rotation.y = u.heading; }
    const hp = A._hsHp.get(id); if (hp > 0 && hp < u.hp) u.hp = hp;   // 前に体を持っていた時の傷のまま（同じ兵）
    if (u.flag && w.def && w.def.unitFlagMaterial) u.flag.material = w.def.unitFlagMaterial(u.flag.material);
    u._bornT = A.time; A._hsU.set(id, u); S.bind++;
    u._hsWalkT = walk ? A.time + 12 : 0; if (!walk) u.idleSkip = true;   // その場に立った兵は、組の 50m 内に相手が来るまで考えを休ませる（units.js の idleSkip の口・重さ）。歩いて入る兵は着くまで（十二秒）休ませない。起こすのは hsStep
    return true;
  } catch (er) { A._hsId = null; S.fail++; if (!A._hErr) { A._hErr = 'hshiya ' + String(er && er.message); console.warn('hshiya bind', er); } return false; }
}
function hsOut(A, u) {
  const id = u._hsPick, now0 = A._despawnNow; if (!u._hsOrphan) A._hsHp.set(id, u.hp); A._hsFreeing = true; A._despawnNow = true;
  try { A.despawn(u); } finally { A._despawnNow = now0; A._hsFreeing = false; }
  if (A._hsU.get(id) === u) A._hsU.delete(id); u._hsLate = false; A._hsStat.out++;
}
function hsFree(A, id) {
  const u = A._hsU.get(id); if (!u) return;
  if (!u.alive || u.gone) { A._hsU.delete(id); return; }
  // 行が本物で立って帳から抜けた（PARK）兵：帳の番号は他の兵へ使い回されるので、ここで番号との縁を切る（写しも止める）。体は映らなくなるコマまで残す
  if (A._hLedger.state(id) === HEICHOU_ST.PARK) { u._hsOrphan = true; u._hid = undefined; A._hsU.delete(id); }
  if (hsSeenAt(A, u.pos.x, u.pos.y, u.pos.z, 1.6) || nearMe(A, u)) { u._hsLate = true; A._hsLateL.push(u); A._hsStat.late++; return; }   // まだ映っている・本人の周り 15m：映らなくなるコマまで残す（一番の禁止）
  hsOut(A, u);
}
// 台本・上限の刈り込みが被せた兵を外した時（despawn の包みから）：体の番号を帳へ返す。生きていれば帳の兵として残る（数は同じ）
function hsGone(A, u) {
  const id = u._hsPick, L = A._hLedger; if (A._hsU && A._hsU.get(id) === u) A._hsU.delete(id);
  if (A._hsFreeing || !L || u._hsOrphan) return;
  if (!u.alive && L.state(id) === HEICHOU_ST.ALIVE) L.kill(id); else if (u.alive && A._hsHp) A._hsHp.set(id, u.hp);
  if (L.bodyOf(id) >= 0) L.release(id);
  if (A._hsStat) A._hsStat.gone++;
}
function hsStep(A, L, beat) {
  const W = A._hsLateL, S = A._hsStat;
  for (let i = W.length - 1; i >= 0; i--) {   // 毎コマ：外しを待たせた兵が映らなくなったら外す
    const u = W[i];
    if (u._hsLate && u.alive && !u.gone) { if (hsSeenAt(A, u.pos.x, u.pos.y, u.pos.z, 1.6) || nearMe(A, u)) continue; hsOut(A, u); }
    else if ((!u.alive || u.gone) && !u._hsOrphan) { if (A._hsU.get(u._hsPick) === u) A._hsU.delete(u._hsPick); }
    W[i] = W[W.length - 1]; W.pop();
  }
  if (W.length > S.lateMax) S.lateMax = W.length;
  if (!beat) return;
  // 拍ごと：被せてよい数＝体の上限（150）− 台本の兵の体。天井は記憶の予算（上限へ足せる数）。体の預け（rbStep）が視界の外の台本の兵の体を外すので、視界の行へ回る
  let sb = 0, sv = 0, live = 0; const U = A.units;
  for (let i = 0; i < U.length; i++) { const u = U[i]; if (!u.alive || u.gone || u.isPlayer) continue; if (u._hsPick !== undefined) live++; else if (!u._rb && u.type !== 'porter' && !u.isStruct && u.type !== 'dummy') { sb++; if (u._hid !== undefined && L.isViewCell(u._hid) === 2) sv++; } }
  const base = rootCapExtra.base || 150, room = Math.max(0, (rootCapExtra.ceil || base) - base), rt = A.world && A.world._hsRt;
  A._hsLive = live; S.scriptBody = sb; if (live > S.peak) S.peak = live;
  // 被せてよい数＝視界の所（帳の出す枠＝視界＋25°・80m・本人の周り 15m）の本物の目当て 150 − そこに居る台本の兵の体 sv。天井は上限へ足せる数（記憶の予算・携帯 250 まで）。
  //   枠の外に残る台本の兵の体（80m より先で映っている・侍や騎馬など預けられない型）は数えない＝体の総数はその分だけ 150 を越える（S.bodyMax に山を残す）。?hsstrict=1 で「体の総数 150」の厳しい数え
  const used = HS_STRICT ? Math.max(0, sb - (RBODY ? ROOT_STAT.bodyFree | 0 : 0)) : sv;
  L.cfg.pickMax = rt && !rt.over ? Math.max(0, Math.min(room, base - used)) : 0; S.viewBody = sv; if (sb + live > (S.bodyMax || 0)) S.bodyMax = sb + live;
  { const c = rt && rt.camera; if (c && c.isPerspectiveCamera) { const m = c.matrixWorld.elements, dx = -m[8], dz = -m[10], l = Math.hypot(dx, dz); if (l > 0.05) { const v = (A._hsView ||= { dx: 0, dz: 1, fov: 1.75 }); v.dx = dx / l; v.dz = dz / l; v.fov = 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * (c.aspect || 2.17)); } else A._hsView = null; } }
  L.cfg.farOut = Math.max(100, (A.world?.scene?.fog?.far ?? A.scene?.fog?.far ?? 180) + 10);   // 距離で外すのは霧の奥だけ（80〜100m の映る所で外さない）
  if (!RBODY) rootCapExtra(live, 0);
  // 半秒に一度：被せた組の 50m 内に相手が居れば起こし、居なければ休ませる（棒立ちで斬られない・遠い組は考えない）
  if ((A._hsIdleT = (A._hsIdleT || 0) - 0.1) <= 0 && A.world && A.world._hRows && A.foeNear) {
    A._hsIdleT = 0.5;
    for (const e of A.world._hRows.values()) { const g = e.g; if (!g || !g.units || !g.units.length) continue; const near = !!A.foeNear(g, 50);
      for (const u of g.units) { if (!u.alive || u.gone || u._hsPick === undefined) continue; u.idleSkip = !(near || u.target || u._hsWalkT > A.time || u.hp < u.maxHp); } }
  }
}

// 帳から出す口（地図・人数・音が使う。?heichou=1 の時だけ値を返す）
// 地図の駒を帳から（12/27・決まり 2・9）：hud_map.js の K711 の薄い駒は _fjPend・_fjHeld の置いた所（動かない）を描いていた。
//   ?heichou=1 の時は帳の隊（取っておきの行）の今の真ん中を描く＝地図の点と帳が一つ。cb(x, z, facing, 人数, 出す枠)。帳の行が無ければ 0 を返し、呼ぶ側は前の描き方のまま
//   12/28 出す枠（5つ目）：その行が帳の出す枠（視界＋25°・80m・本人の15m＝vis 2）に掛かるか。関所の b は「枠の中の駒に本物がいない」を数える（枠の外は体を持たない作り・決まり 9）
const _xz = { x: 0, z: 0 };
export function heichouRowsForMap(world, cb) {
  const L = HEICHOU_ON && world && world._hLedger, M = world && world._hRows; if (!L || !M || !M.size) return 0;
  let k = 0; const wantV = cb.length > 4;
  for (const e of M.values()) { if (!e.ids.length) continue; const n = L.squadXZ(e.s, _xz); if (n > 0) { cb(_xz.x, _xz.z, e.f || 0, n, wantV && inView(L, e.ids)); k++; } }
  return k;
}
// 関所（mae_probe の b）の為の口：(x,z) の r m 内に、その組（team 0=味方 1=敵）の帳の人数が何人いるか（体の有無を問わない）。帳が無ければ -1
export function heichouNear(world, x, z, r, team) {
  const L = HEICHOU_ON && world && world._hLedger; if (!L) return -1;
  const t = teamNo(world, team), out = (world._hMapBuf ||= new Float32Array(4 * 512)), k = L.mapPoints(out); let c = 0;
  for (let i = 0; i < k; i++) if (out[i * 4 + 2] === t && Math.hypot(out[i * 4] - x, out[i * 4 + 1] - z) < r) c += out[i * 4 + 3];
  return c;
}
// 音の戦線の為の口（12/27・決まり 6）：帳の隊（体の無い取っておきの行・後詰め）を一つずつ cb(x, z, 戦の組, 人数, 斬り合い中)。
//   sound_front.js が半秒に一度、army.groups の後に足す（体の無い行の斬り合いも、その向きから鳴る）。帳が無ければ 0
export function heichouSquads(world, cb) {
  const L = HEICHOU_ON && world && world._hLedger, T = world && world._hTeam; if (!L || !T || !L.squadsOut) return 0;
  const out = (world._hSqBuf ||= new Float32Array(5 * 256)), inv = (world._hTeamInv ||= []), k = L.squadsOut(out);
  if (inv.length !== T.size) { inv.length = 0; for (const [t, i] of T) inv[i] = t; }
  for (let i = 0; i < k; i++) { const o = i * 5; cb(out[o], out[o + 1], inv[out[o + 2]] ?? out[o + 2], out[o + 3], out[o + 4] > 0); }
  return k;
}
export function heichouCount(army, team) { return army?._hLedger ? army._hLedger.count(teamNo(army, team)) : -1; }
export { heichou };
