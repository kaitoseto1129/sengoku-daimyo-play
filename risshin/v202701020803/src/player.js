import { simpleControls } from './simple_controls.js';
import { F95HERO, F95HAORI, K1828 } from './f95_hero.js';
import { K1834 } from './k1834_sugata.js';
import { F12O } from './f12_opaque.js';
import { PlayerShape } from './k1216_shapes.js';
import { cmdTier, cmdAllowed, contextOrder, oneTap } from './command_rank.js';
import { k1834AllyOnly, umaKurai } from './k1834_dekiru.js';
import { restoreWounds, bindWound } from './wounds.js';
import { VIEW } from './viewport.js';
import { spearReach, rangedSupply, renewGunPowder } from './weapon_reality.js';
import { projectileCover } from './projectile_cover.js';
import { horseThreatTick, horseExhausted, horseLooseMove, horseLooseDanger } from './horse_reality.js';
import { weatherSees } from './weather_gameplay.js';
import { terrainFx, uphillAt } from './terrain_tags.js';
import * as THREE from 'three';
import { compileBattleSlice } from './compile_wait.js';
import { LANE2, MARU, KADO, KADO2, TOBIRA, TOOKU, SOLD_FAR, CAM_NEAR_SOLD, CAM_NEAR_SOLD_SIZE, CAM_NEAR_KUMI, CAM_NEAR_F19, F87, F17VER, onF17Sync, KABE, KABE2, CAM_NEAR_KABE } from './camnear_mask.js';
import { F19K2_TEX, F19K2_BASE, f19k2Register, f19k2Hook } from './f19_kabe2.js';
import { ITEMS, equipDef, ladderStep, canRide, myHorse, scenario, rankLabel } from './state.js';
import { footBattle } from './foot_battles.js';
import { tegaraStep, tegaraSeed } from './merit.js';
import { angleDiff, weaponMesh, buildHorse, animateHorse, RIDE, coatOf, bloodLv, K1214_GEAR, CAM_LENS_SPEAR, CAM_LENS_BODY } from './units.js';
import { distToPolyline, WIND_STATE } from './world.js';
import { POST, edgeDark, speedStreaks } from './post.js';
import { sfx, deafen, setScene, k749On } from './audio.js';
import { S, DIFFICULTY, K, saveSettings, reduceMotion, MEM_TIGHT } from './settings.js';
import { isTouch } from './touch.js';
import { setFpCut, setFpArm } from './humans.js';
import { kamae, volley, kamaeOff, volleyRoll, ceaseFire } from './kumi.js';
import { groundAt, rampAt, ladderNear, FL } from './floors.js';
import { NAKA, nakaCamClamp } from './naka.js';
import { interiorFloorAt } from './interior_layouts.js';
import { ladderAlive, startClimb } from './siege_ladder.js';
import { decisiveCameraReset, decisiveCameraApply } from './decisive_camera.js';
import { cloneWaterMaterial, disposeWaterMaterials } from './water_body.js';
import { cameraWallBlocked } from './battle_sight.js';
import { drawGroundAt, avoidCameraBodies } from './render_camera.js';
import { flagBlocksView as flagMeshBlocksView } from './units_flags.js';
import { PlayerMove } from './player_move.js';
import { spearRingTick } from './spear_ring.js';
import { PlayerHurt } from './player_hurt.js';
import { PlayerRanged } from './player_ranged.js';
import { PlayerMelee } from './player_melee.js';
import { PlayerCommand } from './player_command.js';
import { PlayerView } from './player_view.js';
import { PlayerCamera } from './player_camera.js';
import { uttaPeel } from './k1889_utta.js';
import { dressLook, wornHorseKind, worn } from './cosmetics.js';
import { kabutoLook } from './kabuto_jisaku.js';   // K1840：大名が自分で作った兜
import { missionTarget } from './mission_pin_target.js';
import { bladeBloodTick, spearBloodTick } from './blade_blood.js';
import { katanaReal } from './k1214_katana.js';
import { F72LEAK } from './f72_rows.js';
const K1212_7 = !/[?&]k1212_7=0/.test(typeof location !== 'undefined' ? location.search : '');
const K1211_1 = !/[?&]k1211_1=0/.test(typeof location !== 'undefined' ? location.search : '');
// 12/16 Kaito（『3Dゲームをおもしろくする技術』1.16「倒れは仕切り直し・起き上がりではめ殺さない」・docs/books/3d_game_omoshiroku_ireta.md）。?k1216down=0 で前
const K1216_DOWN = !/[?&]k1216down=0/.test(typeof location !== 'undefined' ? location.search : '');
const K203_LEAD = typeof location !== 'undefined' && /[?&]k203lead\b/.test(location.search);   // K780：手を離した本人の自動の歩み（K203）は ?k203lead の時だけ
const AAA55 = typeof location === 'undefined' || !/[?&]aaa55=0/.test(location.search);   // motion_aaa 55 本人の足音を歩みの拍子に合わせる（下の足音）。?aaa55=0 で前
const K357B = typeof location === 'undefined' || !/[?&]k357b=0/.test(location.search);   // K357④ 鉄砲の台尻
// K1867（aimi 12/30「走る操作をしているはずなのに、歩いているのとほぼ変わらないスピード感」・?k1867=0 で前）：歩き 3.7・走り 5.0m/秒＝1.35 倍しか違わず、
//   走っても息が切れると 4.4＝1.19 倍だった。本人の走りだけ 6.0（1.62 倍）・息切れの小走り 4.9 にする。歩き・兵・馬・息の減り・構えは前のまま
const K1867 = !(typeof location !== 'undefined' && /[?&]k1867=0(&|$)/.test(location.search));
const RUN_V = K1867 ? 6.0 : 5.0, WIND_V = K1867 ? 4.9 : 4.4;
const K1225MW = !(typeof location !== 'undefined' && /[?&]k1225mw=0(&|$)/.test(location.search));   // 12/25 走りを押していても行軍の駆け足（marchRun）
const SPEAR_SWING = { kthrust: 'thrust', nagi: 'sweep', kara: 'slam', kesa: 'sweep', gyaku: 'sweep' };   // K320
// 刃の軌跡（Player.trailTick）の材質と使い回しのベクトル
export const TRAIL_N = 12;
export const _meleeResult = { res: null };   // 二人目以降の当たり方を調べる入れ物を使い回す
export const TRAIL_MAT = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
export const _tA = new THREE.Vector3(), _tB = new THREE.Vector3();
export const _horseBox = new THREE.Box3();
const TOFF = typeof location !== 'undefined' && /[?&]toff\b/.test(location.search);   // 試し：緊迫の仕組みを切る
export const _fpS = new THREE.Vector3();
// 近傍検索の関数は使い回し、検索ごとの閉包を作らない。
export function collectMeleeDust(o, p) {
  if (o.alive && !o.isStruct && (o.atk || o.swing || o.stagger > 0)) p.dustBusy.push(o);
}
const K823HIDE = typeof location !== 'undefined' && /[?&]k823hide=1\b/.test(location.search);
// 12/12 F15（if12 小田原もしもの bot の止まり）：本人が建物の箱（石垣山の馬屋曲輪の隅櫓の東の壁の内）へ入り込むと、八方のどの一歩も壁の当たりで押し戻され、
//   押し続けても動けなかった（181〜292秒・止まり5）。押しているのに三秒動けず、八方とも当たりの内なら、近くの空いた所へ出す。
//   入り込む元：隅櫓の中（yagura_inside.js sumiInside）で一階の床から 0.93m 上（梯子の段か）に立つと、二階の壁の当たり（下端が二階の床の 1.2m 下）が頭の高さに掛かり、一階の東の壁との間に挟まった。
//   12/12 司令塔の判断で既定入り（中の作りは全戦の櫓に効くので触らない）。?f15box=0 で前
// 12/29 zenbu-v1（K1756-39）：動けない人を出す救い（下の _pin・全戦の一か所）が、着く所へ一コマで置き直し、本人が 3.5〜8m 飛んで見えた（稲葉山の遊び手 60 本中 8 本）。着く所は変えず、そこまで秒 4m で滑らせる。?v1pin=0 で前
const V1PIN = !/[?&]v1pin=0(&|$)/.test(globalThis.location?.search || '');
const PINNED = !/[?&]k1756t15=0\b/.test(globalThis.location?.search || '');   // 12/29 mini の関所で重さが線の内なら既定で入（?k1756t15=0 で前）
const PIN_ODANI = !/[?&](t15|k1756t15)=0\b/.test(globalThis.location?.search || '');
const F15BOX = typeof location === 'undefined' || !/[?&]f15box=0(&|$)/.test(location.search);
// 12/12 kaito 関ヶ原 A1「近づくと兵・馬・武将が消える。目の前で見たいのに消える」：手前の帯・視線・決めの半径で味方を丸ごと隠していた。
//   丸ごと隠すのはカメラが体に入る近さ（武将は 1.2m・他は 1.8m、視線を塞ぐ者は 3.2m）だけにし、ほかは濃いまま描く（全戦共通・?k1212a1=0 で前）
const K1212A1 = typeof location === 'undefined' || !/[?&]k1212a1=0(&|$)/.test(location.search);
const K1218CAM = typeof location === 'undefined' || !/[?&]k1218cam=0(&|$)/.test(location.search);
// 12/25 F88（?f88near=1・既定は切・鳥取 20.1 秒：本人の脇 1.3〜1.6m の味方の侍が、カメラから 0.8m・1.4m というだけで体ごと消えた）：
//   下の「手前の帯」と K1218CAM（画面の端の味方）は、カメラから足元の点までの横の遠さで決めていた。旗の時は、本人の 2.2m 内に並ぶ味方（隣の組の者）は、
//   カメラが本当にその体に重なる時（体の芯から 0.6m 内・足から頭の高さの内）だけ体ごと隠す。本人から遠い味方は前の通り。旗なしは前の通り
const F88NEAR = typeof location !== 'undefined' && /[?&]f88near=1(&|$)/.test(location.search);
const f88On = () => F88NEAR || !!(globalThis.__apx && globalThis.__apx.f88near);   // __apx.f88near：同じコマの前後の写真だけ
const f88Hold = (o, u, cam, dx, dz) => {   // 真＝隠さない（本人の脇に並ぶ味方で、カメラが体に重ならない）
  const hx = o.pos.x - u.pos.x, hz = o.pos.z - u.pos.z; if (hx * hx + hz * hz >= 4.84) return false;
  const top = o.pos.y + (o.mounted ? 2.9 : 1.9), y = cam.position.y;
  return !(dx * dx + dz * dz < 0.36 && y > o.pos.y + 0.1 && y < top);
};
const F12GOAL = typeof location === 'undefined' || !/[?&]f12goal=0(&|$)/.test(location.search);
// 12/19 F12（1.11 透ける兵・kaito K159「どんな時も透けさせない」・もしも小田原 21〜25 秒：カメラの 2.5m 前の組下の足軽の陣笠が近い笠を透かす決め〔player_view の hatRadius 2.6m・K360〕で
//   不透明度 0.82 になり、笠の向こうが透けた）：?f12opaque=1 の時は、近い味方を半透明にする所（nearAllyFadePart・ditherMat）を全部止めて濃いまま描き、
//   旗・得物を薄める所（fadeNearFlag）は薄めずに描く間だけ丸ごと避ける（hideNearFlag）。点描・半透明は使わない。既定は切＝前の通り
export function hideCameraEnemy(o, p) {
  const cp = p.nearAllyCam.position, D = p.rt.def;
  if (o === p.u || !o.mesh || o.isStruct || !o.mesh.visible || o.team === p.u.team) return;
  const dx = o.pos.x - cp.x, dz = o.pos.z - cp.z, R = D.nearEnemyFadeRadius || (o.mounted ? 1.5 : 0.95);
  if (dx * dx + dz * dz > R * R) return;
  if (cp.y < o.pos.y - 0.2 || cp.y > o.pos.y + (o.mounted ? 3.4 : 2.4)) return;
  p.hideNearFlag(o.mesh);
}
export function hideFirstPersonWeapon(o, p) {
  if (o === p.u || o.isStruct || o.team !== p.u.team || !o.wpn || !o.wpn.visible) return;
  // 12/14：一人称でも、柄が目を貫く槍だけ避ける（前は 2.6m の内の味方の得物を皆消した）
  if (K1214_GEAR && !(o.spearCamD < CAM_LENS_SPEAR)) return;
  p.hideNearFlag(o.wpn);
}
export function countCameraAlly(o, p) { if (o !== p.u && o.alive && o.team === p.u.team) p.crowd++; }
export function collectCameraFoe(o, p) {
  const u = p.u, f = p.cameraFoeWork;
  if (!o.alive || o.team === u.team || o.isStruct || o.fleeing || o.woundOut || o.type === 'dummy' ||
      o.noTarget || o.civ || o.gone || o.playerOpeningBlocked || Math.abs(o.pos.y - u.pos.y) > 2 ||
      p.rt.army.wallBetween(o.pos, -1, u.pos) || p.rt.army.terrainBlocks(o.pos, u.pos)) return;
  const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z), w = 1 / (0.6 + d);
  f.sx += (o.pos.x - u.pos.x) * w; f.sz += (o.pos.z - u.pos.z) * w; f.n += w; f.near = Math.min(f.near, d);
  if (d < f.focusDist) { f.focusDist = d; f.focusYaw = Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z); }
  // 長島の背後の打ち込み。遠い軍勢や柵の向こうへ視点を取られないよう、迫る一人だけ拾う。
  if (p.rt.def.rearThreatFrame && !o.noTarget && !o.civ && !o.gone && !o.playerOpeningBlocked && d < f.rearDist
    && (d < 5 || o.target === u || o.atk?.target === u || o.swing?.target === u)) {
    const yaw = Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (Math.abs(angleDiff(p.yaw, yaw)) > 1.2 && !p.rt.army.wallBetween(o.pos, -1, u.pos) && !p.rt.army.terrainBlocks(o.pos, u.pos)) { f.rearYaw = yaw; f.rearDist = d; }
  }
}

export function yieldToPlayerHorse(o, p) {
  const u = p.u, fx = p.rideYieldX, fz = p.rideYieldZ, sp = p.rideYieldSpeed;
  if (!o.alive || o.isStruct || o.isPlayer || o.mounted || !o.push || o === u) return;
  if (o.team !== u.team && o.group && o.group.formation === 'yari') return;
  const rx = o.pos.x - u.pos.x, rz = o.pos.z - u.pos.z, ahead = rx * fx + rz * fz, lat = fz * rx - fx * rz;
  if (ahead < 0.3 || ahead > 4.5 || Math.abs(lat) > 1.6) return;
  const s = lat >= 0 ? 1 : -1, k = (1.6 - Math.abs(lat)) * (sp / 11) * 2.2;
  o.push.x += fz * s * k; o.push.z += -fx * s * k;
  if (o.team !== u.team && Math.random() < 0.25) o.stagger = Math.max(o.stagger || 0, 0.5);
}
export function findPlayerTell(o, p) {
  const u = p.u;
  const a = o.atk;
  if (!a || a.cued || a.target !== u || !o.alive || o.team === u.team || a.t > p.tellLead) return;
  a.cued = true;
  if (!p.tellBest || a.t < p.tellBest.atk.t) p.tellBest = o;
}
export function findInterveningAlly(a, p) {
  const u = p.u, fx = p.allyBetweenX, fz = p.allyBetweenZ, d = p.allyBetweenDistance;
  if (p.allyBetweenHit || a === u || a.team !== u.team || !a.alive || a.gone || a.fleeing || a.civ) return;
  const ax = a.pos.x - u.pos.x, az = a.pos.z - u.pos.z, along = ax * fx + az * fz;
  if (along < 0.4 || along > d - 0.4) return;
  if (Math.abs(ax * fz - az * fx) < (a.mounted ? 0.7 : 0.38)) p.allyBetweenHit = true;
}

// カメラの計算に毎コマ使う入れ物（毎コマ new しない。どれもそのコマの中だけで使い、外へ持ち出さない）
export const _cT = new THREE.Vector3(), _cD = new THREE.Vector3(), _cR = new THREE.Vector3(), _cW = new THREE.Vector3(), _cQ = new THREE.Vector3(), _cLk = new THREE.Vector3(), _cTmp = new THREE.Vector3();
export const _cE = new THREE.Vector3(), _cFr = new THREE.Vector3(), _cAh = new THREE.Vector3(), _cFar = new THREE.Vector3();
export const _WORLD_UP = new THREE.Vector3(0, 1, 0);
export const _downRotation = new THREE.Quaternion(), _downGoalRotation = new THREE.Quaternion();
export const _PF_OFFSETS = [[0, 0], [0.6, 0.3], [-0.6, 0.3], [0.6, -0.5], [-0.6, -0.5]];
export const _cLow = new THREE.Vector3();
export const _cUP = new THREE.Vector3(0, 1, 0), CORNERS = [[0.5, 0.25], [-0.5, 0.25], [0.45, -0.1], [-0.45, -0.1]];   // 11/8 critic60 有岡：画面の端の柱を拾う幅を広げた（左半分が櫓の柱で隠れた）   // 下の隅は浅く（柵の横木を拾って寄りすぎない）

// 束ねた形の範囲は geometry ではなく本体にある（部品ごとの移動も含む）。
export function camBlockSphere(o) {
  if (o.isBatchedMesh || o.isInstancedMesh) {
    o.computeBoundingSphere();
    return o.boundingSphere;
  }
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  return o.geometry.boundingSphere;
}
// 親の移動も見張り、動いた節だけ世界の行列を更新する。止まった壁は判定の線ごとに計算し直さない。
const camBlockTransforms = new WeakMap();
export function camBlockWorld(o) {
  // 親は id で覚える（物で持つと、戦をまたいで使い回す節が前の戦の Scene を掴んだまま残る・K626 真田丸 11/23 クラウドわ）
  const parentObj = o.parent, pv = parentObj ? camBlockWorld(parentObj) : 0, parent = parentObj ? parentObj.id : -1;
  let e = camBlockTransforms.get(o);
  if (!e) {
    e = { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), m: o.matrix.clone(), parent, pv, auto: o.matrixAutoUpdate, v: 0 };
    camBlockTransforms.set(o, e);
  }
  const changed = o.matrixAutoUpdate
    ? !e.p.equals(o.position) || !e.q.equals(o.quaternion) || !e.s.equals(o.scale) || !e.m.equals(o.matrix)
    : !e.m.equals(o.matrix);
  if (!e.v || changed || e.parent !== parent || e.pv !== pv || e.auto !== o.matrixAutoUpdate) {
    o.updateWorldMatrix(false, false);
    e.p.copy(o.position); e.q.copy(o.quaternion); e.s.copy(o.scale); e.m.copy(o.matrix);
    e.parent = parent; e.pv = pv; e.auto = o.matrixAutoUpdate; e.v++;
  }
  return e.v;
}
export function camBlockVisible(o, scene) {
  if (o.isBatchedMesh && o._matricesTexture === null) return false;   // 片付け済みの束の形（やり直しの後に残る）は測れない（getMatrixAt で落ちる・PC 1600×900 で確かめ）
  for (let p = o; p; p = p.parent) {
    if (!p.visible) return false;
    if (p === scene) return true;
  }
  return false;
}
// 壁の裏から出る線も拾う。共有の描画材質には触らず、判定の間だけ専用の両面材質を使う。
const CAM_BLOCK_MAT = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
// 手前の屋根・柱は点描にせず抜く。遠い建物と床は残し、描画回数を増やさない。
export const CAM_NEAR_PROJECTION = { value: new THREE.Vector2(1, 1) };
export const CAM_NEAR_FOOT = { value: 0 };
// 自分の体の中心（カメラ座標）。奥行きが零なら透かさない。
export const CAM_NEAR_BODY = { value: new THREE.Vector3() };
export const CAM_NEAR_SCREEN_CUT = { value: 1 };
export const CAM_NEAR_CLEAR_DEPTH = { value: 9.5 };
// 手前の帯（カメラと自分の間）を点で薄くするか。戦の定義の nearSlab: false で止める
const F59_TOGE = typeof location !== 'undefined' && /[?&]f59toge=1(&|$)/.test(location.search);   // 12/19 F59：下の camNearMaterial の「黒い面の切り口」
// 12/19 F66（1.11 黒い三角・九つの家）：並べた形（InstancedMesh の竹束・柵の組など）が近い面の抜きで途中から切られ、残った竿・束の端が宙に浮く黒い破片・三角に見えた（長篠城 60 秒・カメラ 3.8m）。
//   並べた一つの芯（その一つの原点）が抜きの帯（体より 0.6m 手前から）に掛かれば丸ごと抜き、掛からなければ丸ごと残す（カメラから 8m 内の物だけ・体を覆う楕円の抜きと床は前の通り）。
//   目の前の面の抜き（nearFade の戦）も、並べた一つは芯の近さで丸ごと決める。既定は切（?f66tri=1 で入れる）
const F66_TRI = typeof location !== 'undefined' && /[?&]f66tri=1(&|$)/.test(location.search);
export const CAM_NEAR_SLAB = { value: 1 };
// 12/04 クラウド F10 の続き（1.11 黒い三角・門の屋根）：カメラの下にある屋根・軒の裏（下を向いた面）を、上の面と一緒に抜くか（1＝抜く・?k111ura=0 で前）
export const CAM_NEAR_UNDER = { value: typeof location !== 'undefined' && /[?&]k111ura=0/.test(location.search) ? 0 : 1 };
// 12/12 クラウド F17（1.11 透ける兵・門の下・櫓門・路地）：手前の帯（slab）の抜きを、画面の上で本人の周りだけに絞るか。
//   帯は画面の全部でカメラの三m 内の壁・屋根を抜くので、門の下・路地では脇の壁・門扉が抜けて、壁の向こうの兵がそこから見えていた。
//   画面の上で本人の周りの楕円の外（脇の壁・門扉・頭の上の屋根）は残す（体の周りの抜き・見下ろしの抜き・軒裏の抜きは前のまま）。既定は切・?sukemon=1 で入れる
export const CAM_NEAR_LANE = { value: typeof location !== 'undefined' && /[?&]sukemon=1/.test(location.search) ? 1 : LANE2 ? 2 : 0 };
// 12/24 F76：__apx.f17maru（実行時の口）で LANE2 が替わった時に合わせる（URL の ?sukemon=1 はそのまま）
onF17Sync(() => { CAM_NEAR_LANE.value = typeof location !== 'undefined' && /[?&]sukemon=1/.test(location.search) ? 1 : LANE2 ? 2 : 0; });   // 12/12 F17：?sukemon=2＝視界を狭めない形（camnear_mask.js）
// 12/19 クラウド F17（司令塔の頼み・?f17maru=1 の中の試し・?f17hari=1・既定は切）：頭より高い梁・屋根（上を向いた面も・高さの上限無し）を、その下・向こうに兵がいる所では抜かずに残す（本人の周りの楕円は前の通り抜く）。
//   野田・福島・賤ヶ岳の門で、梁を抜いた下の兵が見えたままだった所の比べ用。一度目は「見下ろしの間（camNearSlab 1.5 以上）だけ」にしたが、その門の所は見下ろしの間でなく（カメラが本人の横 1.2m より外）効かなかった
//   三度目（司令塔 12/19 10:02「中の案」）：二度目は屋根が画面の下三分の一を塞いだ（縦に七点読む広げが屋根にも掛かり、上に写る兵の群れの分まで残った）。
//   立った面で 2.3m までは前の通り（縦の七点）、それより上・上を向いた面は「その画素の真奥に兵がいる所だけ」（真ん中の一点 k==3）残す
// 12/19 F17：比べの道具（mon_sukeru.mjs の HARIS）が同じ瞬間に 今の版／中の案／=2 を描き分けられるよう、旗の値を F17HARI.v に置く（材質の鍵に入れて組み直す）。遊びの既定は URL のまま
// 12/19 F17（司令塔「見つけた崩れを二つの旗の中で直す」・どちらも既定は切）：
//   F17TRI（?f17tri=1・?f17maru=1 と ?f66tri=1 と一緒）：並べた一つ（竹束など）は、芯の奥に兵がいれば一つ丸ごと残し、いなければ F66 の通り丸ごと抜く（画素ごとに残して束の切れ端が浮いた・天王寺）
//   F17SUKE（?f17suke=<割合>・?sukemon=1 の版）：カメラから「本人までの遠さ×割合」内の面は、本人の楕円の外でも前の通り抜く（手前の家の柱・梁や竹束が画面を塞いだ・志賀・天王寺）
//   F17KABU（?f17kabu=1・?f17maru=1 と一緒）：奥に兵が居る冠木門・薬医門の組の中は、屋根も含めて向き・高さによらず丸ごと残す（本人の楕円の中は抜く）。小屋根を抜いて、門の下の兵が上から見え・門の奥の群れが冠木の上から見えた（須賀川・小手森・松川・小田原 h10）
//   ?f17kabu=2：カメラが門の棟より低い時（門の下・門の前から見る時）だけ丸ごと残す。上から見下ろす時は ?f17maru の通り（須賀川のように屋根が画面を覆うのを止める。屋根の上の面だけ抜く形は垂木の骨組みが浮いたので止めた）
//   ?f17kabu=3：=1 と同じく丸ごと残すが、カメラから 3m 内の面は前の通り抜く（見下ろしで手前の屋根が画面を大きく塞ぐのを止める）
// 12/23 クラウド F54（?f54maku=1・?f17maru=1 と一緒・既定は切）：帯の抜きで奥の兵を読む所を、縦七点から横 0.6m ずつ左右にも足した 21 点にし、壁のすぐ奥（0.05m より奥）の兵でも残す。
//   陣幕・板の下の縁のすぐ奥の足と槍の先が、真上の筋の外・0.2m の内で読まれずに抜けた（寺部 i07・高遠 d14）
//   上へは 4.8m まで（十段）読む：見下ろしでは塀の奥の兵は塀の上の方に写るので、2.4m までだと塀の下の方だけ抜けて欠けた（丸根 i09）
const F54MAKU = typeof location !== 'undefined' && /[?&]f54maku=1(&|$)/.test(location.search);
export const F54MAKU_U = { value: 1 };   // 道具が同じ画で入・切を比べる用（0＝前の縦七点・0.2m と同じ）
// 12/25 クラウド F12（?f12miki=1・?f17maru=1 と一緒・既定は切）：木の幹（world_vegetation.js の barkMat に userData.f12miki）は、帯の抜きで奥の兵を残す形（兵の札・門の組）に掛けない＝今の既定の通り丸ごと抜く。
//   杉の幹（高さ 12.5m・太さ 1m）がカメラの 2〜6m に入ると、兵の札の所だけ本人の足元＋2.3m より下が筋で残り、宙で切れた黒い板・棒に見えた（小田原 if12 の陣幕の脇）
const F12MIKI = typeof location !== 'undefined' && /[?&]f12miki=1(&|$)/.test(location.search);
// 12/26 クラウド F12（?f12saku=1・?f17maru=1 と一緒・既定は切）：カメラの 3m 内の立った面（柵の杭・板）は、奥に兵が居れば本人の足元＋2.3m の上限でなくカメラの高さ＋0.3m まで残す。
//   田原（iPhone・?f19kabe=1 でも 2,181）：本人が武者走りに立ち、カメラのすぐ前の杭の先が足元＋2.3m より上で帯に抜かれ、兵の形に外の兵が見えた。柵の絵・材質は同じ。__f12sakuOff＝道具が同じコマで切・入を比べる口
const F12SAKU = typeof location !== 'undefined' && /[?&]f12saku=1(&|$)/.test(location.search) && /[?&]f17maru=1(&|$)/.test(location.search);
const F12SAKU_U = { get value() { return globalThis.__f12sakuOff ? 0 : 1; } };
//   ?f17kabu=4：=1 と同じく柱・冠木は丸ごと残し、門扉と小屋根（props.js が印 camNearDoor・camNearKabuRoof を付けた材質）だけ、カメラの前 2m に入った所は前の通り抜く（兵・得物には触らない）。=5 は同じ形で 3m
export const F17KABU = { v: typeof location !== 'undefined' ? +((location.search.match(/[?&]f17kabu=([1-5])/) || [])[1] || 0) : 0 };
export const F17TRI = { v: typeof location !== 'undefined' && /[?&]f17tri=1/.test(location.search) ? 1 : 0 };
export const F17SUKE = { v: typeof location !== 'undefined' ? +((location.search.match(/[?&]f17suke=([0-9.]+)/) || [])[1] || 0) : 0 };
export const F17HARI = { v: MARU && typeof location !== 'undefined' ? +((location.search.match(/[?&]f17hari=([12])/) || [])[1] || 0) : 0 };
onF17Sync(() => { F17HARI.v = MARU && typeof location !== 'undefined' ? +((location.search.match(/[?&]f17hari=([12])/) || [])[1] || 0) : 0; });   // 12/24 F76：実行時の口に合わせる
// 12/19 F17（司令塔「黒い四角い板の元を名指しして、それだけ抜けるか」）：中の案で残る黒い板＝冠木門の板葺きの小屋根（props.js kabukimon・幅 w+2.6m・奥行き 2.9m・軒 H+0.32〜棟 H+1.2m＝足もとから 3.6m より上）。
//   ?f17hari=2 は、足もとから 3.55m より上（小屋根）は前の通り抜き、その下の冠木・貫（3.5m まで）だけを兵の真奥で残す
// 12/19 F19（?f19kado=1/2・camnear_mask.js の KADO）：残す壁の高さの上限の足し・壁の穴の埋め・カメラの 2m 内の壁を残さない
const TOOKU_LIM_F = () => TOOKU ? '(camNearF19.y > 0.5 ? 14.0 : 40.0)' : '14.0';   // 12/20 F19 ?f19tooku：壁から 40m までの兵で残す（camNearF19.y＝道具の比べ用の切り替え）
const KADO_LIFT_F = () => KADO ? '(camNearF19.y > 0.5 ? step(1.0, (soldM.b - 0.5) * 16.0) * (soldM.b - 0.5) * 16.0 : camNearF19.x)' : 'step(1.0, (soldM.b - 0.5) * 16.0) * (soldM.b - 0.5) * 16.0';
const KADO_ANA_F = () => KADO ? ' if (camNearF19.y < 0.5 && soldD >= 14.0 && (1.0 - soldM.r) * ' + SOLD_FAR.toFixed(1) + ' + q.z > -4.0) soldD = 13.0;' : '';
const KADO_CHIKA_F = () => KADO2 ? ' (camNearF19.y > 0.5 || vCamNear.z < -2.0) &&' : '';   // camNearF19.y＝道具の比べ用の切り替え（1 で旗の切と同じ）
// 12/19 F19（?f19tobira=1・camnear_mask.js の TOBIRA）：開いた門扉（props.js の kabukimon が印 camNearDoor を付けた別の形）は、兵の札で一部だけ残すと札の形の切れ端が宙に残ったので（長篠城）、
//   門の奥に兵が居る時（組 kumiIn）は門扉を丸ごと残し、居ない時は前の通り丸ごと抜く。camNearF19.y＝道具の比べ用の切り替え（1 で旗の切と同じ）
// 12/19 F08（1.11 黒い三角・伏見・岐阜の石垣の欠片・?f08ishi=1・既定は切）：手前の帯（slab）の抜きは奥行きの面で画面の全部を切るので、門の脇の石垣（城の部品の野面積み・打込接＝石を一つずつ積んだ形）は
//   切り口で石が半端に残り、黒っぽいぎざぎざの欠片・とげになって石垣に沿って並んだ（伏見 本丸の口 (0,-34)・岐阜の石垣の間）。石垣の材質だけ、帯の抜きを画面の上で本人の周りの楕円（F17 の ?sukemon=1 と同じ
//   横 1.1m・縦 1.9m）に絞り、脇の石垣は丸ごと残す。体の周りの抜き・見下ろしの抜き・軒裏の抜き・ほかの材質（板塀・白壁・門・屋根）の抜きは前のまま
const F08ISHI = typeof location !== 'undefined' && /[?&]f08ishi=1(&|$)/.test(location.search);
export const CAM_NEAR_FADE = { value: 0 }, camNearMaterials = new WeakSet();
const camNearSources = new WeakMap();
// 前の戦で見通しを付けた共有材質からも、処理を重ねず堂専用の材質を作る。
export function cloneRoomNearMaterial(source, inside) {
  const original = camNearSources.get(source);
  const mat = Object.getPrototypeOf(source).clone.call(source);   // 12/19 k1219rc：写しの写しも新しい inside で組む
  const sourceKey = original ? original.sourceKey : source.customProgramCacheKey();
  mat.onBeforeCompile = original ? original.compile : source.onBeforeCompile;
  mat.customProgramCacheKey = () => sourceKey;
  mat.userData.sgRoomInside = inside;
  // 支度中の描画準備へ含め、開戦後の最初の視点判定で一斉に組み直さない。
  camNearMaterial(mat);
  if (!K1219RC_OFF) mat.clone = roomNearClone;
  return mat;
}
// 12/19 09 UTC クラウドし（重さ・越前一向 echizen_ikko 198秒 一コマ 365ms）：堂の材質を戦の中で素の clone にすると、three の copy は
//   onBeforeCompile と鍵を写さず（userData は JSON で写るので sgRoomInside の uniform も切れる）、見通しの抜きも古びも無い素の描き方で一度組み、
//   1.7秒後の見回り（camNearMesh）が抜きを足してもう一度組み直していた（四つ×二度）。堂の材質の写しは、元の継ぎ足し（抜き・古び・火の照り）と鍵と uniform をそのまま引き継ぐ。?k1219rc=0 で前
const K1219RC_OFF = typeof location !== 'undefined' && /[?&]k1219rc=0(&|$)/.test(location.search);
function roomNearClone() {
  const c = Object.getPrototypeOf(this).clone.call(this);
  c.onBeforeCompile = this.onBeforeCompile;
  c.customProgramCacheKey = this.customProgramCacheKey;
  c.userData.sgRoomInside = this.userData.sgRoomInside;
  c.clone = roomNearClone;
  camNearMaterials.add(c);
  const src = camNearSources.get(this); if (src) camNearSources.set(c, src);
  return c;
}
function camNearMaterial(m, o = null) {
  // 墨俣の小屋は専用の半透明処理を使う。ここで点描を足すと近い壁に点々が残る。
  if (!m || camNearMaterials.has(m) || m.isShaderMaterial || m.userData.sunoSmoothNear || m.userData.camNearSolid) return;
  camNearMaterials.add(m);
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), sourceKey = key();
  camNearSources.set(m, { compile, sourceKey });
  const roomInside = m.userData.sgRoomInside, roof = !!m.userData.camNearRoof;
  const f08ishi = F08ISHI && !!m.userData.camNearStone;
  // F66 ?f66tri=1：並べた形（InstancedMesh）で一つの横の広がりが 2.5m 以下の物（竹束・竹・杭など）にだけ付けた写しの材質（camNearMesh）。木・城の塀は前の通り画素ごと。元の行の続き：通り画素ごと
  const tri = F66_TRI && !!m.userData.f66tri;
  const f19doorF = () => TOBIRA && !!m.userData.camNearDoor;   // 12/24 F76：実行時の口で替わるので組む時に読む
  const nearCompile = function (sh, renderer) {
    const f19door = f19doorF(), TOOKU_LIM = TOOKU_LIM_F(), KADO_LIFT = KADO_LIFT_F(), KADO_ANA = KADO_ANA_F(), KADO_CHIKA = KADO_CHIKA_F();
    const HARI = F17HARI.v > 0, HARI2 = F17HARI.v === 2;
    const SUKE = F17SUKE.v, TRI2 = MARU && LANE2 && tri && F17TRI.v > 0;
    const KABU = MARU && F17KABU.v > 0, KABU2 = F17KABU.v === 2, KABU3 = F17KABU.v === 3, KABU4 = (F17KABU.v === 4 || F17KABU.v === 5) && !!(m.userData.camNearDoor || m.userData.camNearKabuRoof), KABU4D = F17KABU.v === 5 ? '3.0' : '2.0';
    const TOBIRA_KEEP = f19door ? ' camNearF19.y > 0.5 &&' : '';
    const MIKI_OFF = F12MIKI && m.userData.f12miki && !globalThis.__f12mikiOff ? 'false && ' : '';   // __f12mikiOff＝道具が同じコマで切・入を比べる口   // 12/25 F12 ?f12miki：木の幹は兵の札で残さない
    compile.call(this, sh, renderer);
    // 写した材質（clone）は前の継ぎ足しを持ったまま来る。二度足すと vCamNear の重ね書きで形が組めない（11/1 iPad の記録）
    if (sh.vertexShader.includes('varying vec3 vCamNear;')) return;
    sh.uniforms.camNearFade = CAM_NEAR_FADE;
    sh.uniforms.camNearProjection = CAM_NEAR_PROJECTION;
    sh.uniforms.camNearFoot = CAM_NEAR_FOOT;
    sh.uniforms.camNearBody = CAM_NEAR_BODY;
    sh.uniforms.camNearScreenCut = CAM_NEAR_SCREEN_CUT;
    sh.uniforms.camNearClearDepth = CAM_NEAR_CLEAR_DEPTH;
    sh.uniforms.camNearSlab = CAM_NEAR_SLAB;
    sh.uniforms.camNearUnder = CAM_NEAR_UNDER;
    sh.uniforms.camNearLane = CAM_NEAR_LANE;
    if (LANE2) { sh.uniforms.camNearSold = CAM_NEAR_SOLD; sh.uniforms.camNearSoldSize = CAM_NEAR_SOLD_SIZE; } if (F54MAKU) sh.uniforms.camNearF54 = F54MAKU_U; if (MARU) { sh.uniforms.camNearKumi = CAM_NEAR_KUMI; sh.uniforms.camNearF19 = CAM_NEAR_F19; } if (KABE || KABE2) sh.uniforms.camNearKabe = CAM_NEAR_KABE; if (KABE2) { sh.uniforms.camF19Base = F19K2_BASE; sh.uniforms.camF19Tex = F19K2_TEX; } if (F12SAKU) sh.uniforms.camNearSaku = F12SAKU_U;
    // 棟を指定した材質だけ、外から見た壁を残す。通常の材質は従来どおり。
    if (roomInside) sh.uniforms.camRoomInside = roomInside;
    // 揺れる木（world.js の sway）は project_vertex を展開済みで、印が残らない。その時は gl_Position の後ろへ足す。
    // 足し忘れると vCamNear が 0 のままで、木の葉の塊がすべて抜けて幹だけの棒に見えていた。
    const vs = sh.vertexShader;
    const nearVertex = `
      vCamNear = mvPosition.xyz;
      vec4 camWorld = vec4(transformed, 1.0);
      vec3 camNormal = normal;
      #ifdef USE_INSTANCING
        camWorld = instanceMatrix * camWorld;
        camNormal = mat3(instanceMatrix) * camNormal;
      #endif
      vCamSurface = vec2((modelMatrix * camWorld).y, normalize(mat3(modelMatrix) * camNormal).y);${KABE2 ? `
      #if defined(USE_BATCHING)
        float f19Id = batchId;
      #elif defined(USE_INSTANCING)
        float f19Id = float(gl_InstanceID);
      #else
        float f19Id = 0.0;
      #endif
      vF19Keep = 0.0;
      if (camF19Base > -0.5) { int f19i = int(camF19Base + f19Id + 0.5); vF19Keep = texelFetch(camF19Tex, ivec2(f19i % 256, f19i / 256), 0).r; }` : ''}${tri ? `
      #ifdef USE_INSTANCING
        vCamInst = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      #else
        vCamInst = vec3(0.0, 0.0, 1.0);
      #endif` : ''}`;
    sh.vertexShader = 'varying vec3 vCamNear;\nvarying vec2 vCamSurface;\n' + (KABE2 ? 'uniform float camF19Base;\nuniform highp sampler2D camF19Tex;\nvarying float vF19Keep;\n' : '') + (tri ? 'varying vec3 vCamInst;\n' : '') + (vs.includes('#include <project_vertex>')
      ? vs.replace('#include <project_vertex>', '#include <project_vertex>\n' + nearVertex)
      : vs.replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition;\n' + nearVertex));
    // 滑らかに薄くする材質は diffuseColor の後（color_fragment）で掛ける。clipping の所ではまだ diffuseColor が無く、三方ヶ原などで shader が組めなかった。
    const smooth = !!(m.userData.igaSmoothNear || m.userData.sgSmoothNear || m.userData.camNearSmooth);
    const fs = sh.fragmentShader, canSmooth = smooth && fs.includes('#include <clipping_planes_fragment>') && fs.includes('#include <color_fragment>');
    sh.fragmentShader = (roomInside ? 'uniform float camRoomInside;\n' : '') + (LANE2 ? 'uniform sampler2D camNearSold;\nuniform vec2 camNearSoldSize;\n' : '') + (MARU ? 'uniform vec4 camNearKumi[4];\nuniform vec4 camNearF19;\n' : '') + (KABE || KABE2 ? 'uniform float camNearKabe;\n' : '') + (KABE2 ? 'varying float vF19Keep;\n' : '') + (F12SAKU ? 'uniform float camNearSaku;\n' : '') + (F54MAKU ? 'uniform float camNearF54;\n' : '') + 'uniform vec3 camNearBody;\nuniform float camNearSlab;\nuniform float camNearUnder;\nuniform float camNearLane;\nuniform float camNearFade;\nuniform float camNearFoot;\nuniform float camNearScreenCut;\nuniform float camNearClearDepth;\nuniform vec2 camNearProjection;\nvarying vec3 vCamNear;\nvarying vec2 vCamSurface;\n' + (tri ? 'varying vec3 vCamInst;\n' : '') + fs.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
            // 自分より手前で、体と足元を覆う画素だけ点描で薄くする。
      // 束ねた屋根や木でも材質・描画回数を増やさず、床と背後の景色を残す。
      if (camNearBody.z < -0.5 && vCamNear.z > camNearBody.z + 0.25 && vCamNear.z < 0.0) {
        vec2 bodyDelta = (vCamNear.xy / max(0.01, -vCamNear.z) - camNearBody.xy / -camNearBody.z) * -camNearBody.z;
        float bodyCover = 1.0 - smoothstep(0.8, 1.0, length(bodyDelta / vec2(0.85, 1.65)));
        ${F87 ? 'bool f87Head = false;' : ''}
        ${F87 ? `if (camNearF19.z > 0.5 && camNearLane > 1.5 && (bodyDelta.y > 0.9 * viewMatrix[1][1] - 0.25 && length((bodyDelta - vec2(0.0, 0.9 * viewMatrix[1][1] - 0.25)) / vec2(0.4, 0.35)) > 1.0) && bodyCover > 0.5) { bodyCover = 0.0; f87Head = true; }   /* 12/24 F87（司令塔）：頭より上は奥の兵の札の有る無しによらず必ず残す。境は横の線でなく頭の上の弧（頭の高さの横 0.4m・縦 0.35m の円の外を残す）（札の無い縦の筋が抜けて奥の槍の柄が見えた・点描は K159 で使わない） */   // 12/24 F87（?f87suke）：本人の周りの抜きのうち頭より上（体の真ん中から 0.9m×見下ろしの縮み〔viewMatrix[1][1]〕より上・12/24 パソコンの高遠で 0.85m のままだと見下ろしで線が頭より上に来て帯が残った）は、奥に兵が居れば残す（大坂木津 k08 の閉じた門扉の前で、頭の上の抜きから門の奥の兵が見えた）` : ''}
        bool bodyFloor = gl_FrontFacing && vCamSurface.x <= camNearFoot + 0.12 && vCamSurface.y > 0.7;
        // 自分より手前の奥行き（カメラと自分の間）の壁・小屋・扉・崖は、体の脇でも画面の端をふさぐ（11/3 稲葉山・天王寺）。
        //   体から一歩半より手前の面を抜く。床は残す。自分より奥の壁は濃いまま（見えない壁にしない）
        // 11/7 共通（九6・26戦で29件「塀・地面・壁が点々の網目で透ける」）：点描で半分ずつ抜くと網目の幽霊に見えた。点を使わず、覆う所は丸ごと抜く
        float slabOver = max(0.0, camNearSlab - 1.0) * step(0.3, abs(vCamSurface.y));   // 12/04 F10：真上近くからの見下ろしの間（値 2）は、体の芯より手前の屋根・軒（上や下を向いた面）を丸ごと抜く。立った壁は前のまま（伏見の櫓の脇で壁の切り口に白い筋が出た）
        float slabCover = min(1.0, camNearSlab) * smoothstep(camNearBody.z + 0.6 - 0.45 * slabOver, camNearBody.z + 1.5 - 1.2 * slabOver, vCamNear.z);
        ${tri ? 'if (vCamInst.z < 0.0 && length(vCamInst) < 8.0) slabCover = min(1.0, camNearSlab) * step(camNearBody.z + 0.6 - 0.45 * slabOver, vCamInst.z);   // F66 ?f66tri=1：並べた一つは芯が帯に掛かれば丸ごと抜き、掛からなければ丸ごと残す（途中で切らない）' : ''}
        // 12/19 F59（?f59toge=1・既定は切）：帯の抜きの切り口（体より 0.6〜1.05m 手前）に残るくさびのうち、黒塗りの柱・黒い鉄の金具（色×頂点色の明るさ 0.06 未満）は
        //   真っ黒なとげ・三角に見えた（伏見の門の内 (-0.8, 45)）。黒い面だけ、抜く奥行きを体の 0.3m 手前まで延ばす（木・石の茶と灰の切り口は前のまま）
        ${F59_TOGE ? `{ vec3 f59c = diffuse;
        #ifdef USE_COLOR
          f59c *= vColor.rgb;
        #endif
        if (dot(f59c, vec3(0.3333)) < 0.06) slabCover = max(slabCover, min(1.0, camNearSlab) * step(camNearBody.z + 0.3, vCamNear.z)); }` : ''}
        // 12/12 F17（?sukemon=1）：帯の抜きは、画面の上で本人の周り（体の奥行きで横 1.1m・縦 1.9m の楕円。体を覆う抜き〔0.85m・1.65m〕より一回り大きい）に掛かる所だけ。画面の脇の壁・門扉・屋根は残して、壁の向こうの兵を見せない。見下ろしの間は前のまま
        if (camNearLane > 0.5 && camNearLane < 1.5 && slabOver < 0.5) slabCover *= ${SUKE ? 'max(1.0 - smoothstep(0.9, 1.0, length(bodyDelta / vec2(1.1, 1.9))), 1.0 - smoothstep(' + SUKE.toFixed(2) + ' * -camNearBody.z - 0.3, ' + SUKE.toFixed(2) + ' * -camNearBody.z + 0.3, -vCamNear.z))' : '1.0 - smoothstep(0.9, 1.0, length(bodyDelta / vec2(1.1, 1.9)))'};   // 12/19 F17 ?f17suke=<割合>：カメラから本人までの遠さ×割合の内は楕円の外でも抜く
        ${f08ishi ? 'if (slabOver < 0.5) slabCover *= 1.0 - smoothstep(0.9, 1.0, length(bodyDelta / vec2(1.1, 1.9)));   // F08 ?f08ishi=1：石垣だけ' : ''}
        // 12/12 F17（?sukemon=2）：帯で抜く画素のうち、その奥に兵がいる所（兵の居場所の小さな絵＝camnear_mask.js）だけ抜かずに残す。画面の端の手前の壁は前の通り抜く
        ${MARU ? `bool kumiIn = false; if (${MIKI_OFF}camNearLane > 1.5 && slabOver < 0.5 && slabCover > 0.5 && abs(vCamSurface.y) < 0.5) { vec2 kumiXZ = (cameraPosition + vCamNear * mat3(viewMatrix)).xz; for (int k = 0; k < 4; k++) if (camNearKumi[k].z > 0.0 && distance(kumiXZ, camNearKumi[k].xy) < camNearKumi[k].z) kumiIn = true;
          if (kumiIn) { vec3 upK = viewMatrix[1].xyz; for (int r = 0; r < 7; r++) for (int c = 0; c < 2; c++) { vec3 q = vCamNear + upK * (0.8 * float(r - 3)) + vec3(c == 0 ? -1.2 : 1.2, 0.0, 0.0); if (q.z < -0.1) { vec4 soldM = texture2D(camNearSold, q.xy * camNearProjection / -q.z * 0.5 + 0.5); float soldD = (1.0 - soldM.r) * ${SOLD_FAR.toFixed(1)} + q.z; if (soldD <= 0.2) { soldD = soldM.a * ${SOLD_FAR.toFixed(1)} + q.z;${KADO_ANA} } if (soldM.g > 0.5 && soldD > 0.2 && soldD < ${TOOKU_LIM} &&${KADO_CHIKA}${TOBIRA_KEEP} vCamSurface.x < camNearFoot + 2.3 + ${KADO_LIFT}) slabCover = 0.0; } } } }   // 12/19 F19：奥に兵が居る門・横木のある柵の「組」の中は、兵の札を横へ 1.2m ずらした左右でも読む（縦は 0.8m 刻みの七段）＝貫が隣の柱まで残り、帯だけで浮かない。初めは横四点×上下 1.6m の三段にしたが、伏した兵の低い札では段の間が抜けて門扉の切れ端が宙に残った（小田原）。丸ごと残す形（?sukemon=1 と同じ）は門の前が塞がって見えなくなったので止めた
        ${f19door ? 'if (camNearF19.y < 0.5 && kumiIn && length(bodyDelta / vec2(1.5, 1.9)) > 1.0) slabCover = 0.0;   // ?f19tobira：門の奥に兵が居れば門扉を丸ごと残す。本人の周り（横 1.5m・縦 1.9m の楕円＝騎馬の頭まで）だけは抜く（高遠で残した扉が本人の馬の頭の前を覆った。門の口で扉ごと抜く手は扉の奥の兵が透け戻ったので止めた）' : ''}
        ${HARI2 ? 'if (camNearLane > 1.5 && slabOver < 0.5 && slabCover > 0.5) { vec2 hXZ = (cameraPosition + vCamNear * mat3(viewMatrix)).xz; for (int k = 0; k < 4; k++) if (camNearKumi[k].z > 0.0 && distance(hXZ, camNearKumi[k].xy) < camNearKumi[k].z && vCamSurface.x < (camNearKumi[k].w > 0.5 ? camNearKumi[k].w - 1000.0 + 0.005 : camNearFoot + 3.55)) slabCover = 0.0; }' : ''}   // 12/19 F17 ?f17hari=2（司令塔「木の棒が宙に浮く所を直す」）：兵の真奥の一点だけで冠木・貫を残すと、柱が帯で抜けて棒が宙に浮いた。奥に兵が居る門の組（camNearKumi）の中は、小屋根より下（冠木の上の端まで・門の地面から測る。高さの分からない門は本人の足もとから 3.55m）の柱・冠木・貫・扉を向きによらず丸ごと残し、組の外では 2.3m より上を残さない＝棒はいつも柱で地面まで付く
        ${KABU ? 'if (camNearLane > 1.5 && slabCover > 0.5 && (length(bodyDelta / vec2(1.1, 1.9)) > 1.0' + (F87 ? ' || camNearF19.z > 0.5 && (bodyDelta.y > 0.9 * viewMatrix[1][1] - 0.25 && length((bodyDelta - vec2(0.0, 0.9 * viewMatrix[1][1] - 0.25)) / vec2(0.4, 0.35)) > 1.0)' : '') + ')) { vec2 kbXZ = (cameraPosition + vCamNear * mat3(viewMatrix)).xz; for (int k = 0; k < 4; k++) if (camNearKumi[k].z > 0.0 && camNearKumi[k].w > 0.5 && distance(kbXZ, camNearKumi[k].xy) < camNearKumi[k].z' + (KABU2 ? ' && cameraPosition.y < camNearKumi[k].w - 1000.0 + 1.0' : '') + '' + (KABU3 ? ' && -vCamNear.z > 3.0' : '') + '' + (KABU4 ? ' && -vCamNear.z > ' + KABU4D : '') + ') slabCover = 0.0; }' : ''}   // 12/20 F17 ?f17kabu=1：奥に兵が居る冠木門の組の中は屋根まで丸ごと残す（本人の楕円の中は抜く）
        if (${MIKI_OFF}camNearLane > 1.5 && ${HARI ? 'slabOver < 0.5' : 'slabOver < 0.5 && abs(vCamSurface.y) < 0.5'} && slabCover > 0.5) { vec3 upV = viewMatrix[1].xyz; for (int k = 0; k < ${F54MAKU ? 30 : 7}; k++) { ${F54MAKU ? 'if (camNearF54 < 0.5 && (k - (k / 3) * 3 != 1 || k / 3 > 6)) continue; ' : ''}vec3 q = vCamNear + upV * (0.8 * float(${F54MAKU ? 'k / 3' : 'k'} - 3))${F54MAKU ? ' + vec3(0.6 * float(k - (k / 3) * 3 - 1), 0.0, 0.0)' : ''}; if (q.z < -0.1) { vec4 soldM = texture2D(camNearSold, q.xy * camNearProjection / -q.z * 0.5 + 0.5); float soldD = (1.0 - soldM.r) * ${SOLD_FAR.toFixed(1)} + q.z; if (soldD <= ${F54MAKU ? 'mix(0.2, 0.05, camNearF54)' : '0.2'}) { soldD = soldM.a * ${SOLD_FAR.toFixed(1)} + q.z;${KADO_ANA} } if (soldM.g > 0.5 && soldD > ${F54MAKU ? 'mix(0.2, 0.05, camNearF54)' : '0.2'} && soldD < ${TOOKU_LIM} &&${KADO_CHIKA}${TOBIRA_KEEP} (${HARI ? (HARI2 ? 'false ' : (F54MAKU ? 'k == 10 ' : 'k == 3 ')) + '|| abs(vCamSurface.y) < 0.5 && ' : ''}vCamSurface.x < camNearFoot + 2.3 + ${KADO_LIFT})) slabCover = 0.0; } } }` /* 12/18 F17（?f17maru=1）：G＝兵の札の濃さ（半分の線で残す＝丸い縁）・R＝一番近い兵の近さ。真上近くからの見下ろしの間（camNearSlab 1.5 以上）は残さない＝屋根・梁の上の面は丸ごと抜けるので、立った面だけ残すと蓋の無い箱の欠片が浮いた（野田・福島の冠木門）。
        //   12/18 F19（宙に浮く欠片を残さない）：壁の画素そのものと、その 0.8・1.6・2.4m 上の所で兵の札を読み、どれかに奥の兵が居れば残す＝兵の影が壁に沿って 2.4m 下まで伸び、
        //   地面から立つ面になる（兵の形の板が宙に残らない）。札の青＝その兵の足元の高さ。兵の足元と本人の足元の高い方から 2.3m より上の壁と、屋根・梁の上や下を向いた面は前の通り丸ごと抜く
        //   （初めは本人の足元の高さを物差しにしたが、斜面の下の塀〔一宮〕で外れたので兵ごとの足元に替えた）
        //   12/19 F19（F51 の門の数えで旧の旗 ?sukemon=1 より効いていなかった）：立った壁は、壁の画素の上下 2.4m（0.8m 刻み・七か所）で札を読み、奥に兵が居る筋を残す。高さの上限（兵の足元と本人の足元の高い方＋2.3m）は一度外したが、屋根の垂木・梁の横の面が筋で残ってばらばらの板が宙に浮いたので戻した（賤ヶ岳・佐和山）。真上近くからの見下ろしの間も壁には掛ける。壁から 14m より奥の兵では残さない（坂の下の遠い備の前に、塀が細い柱で二、三本だけ残った・一宮）。一番近い兵が壁の手前なら一番奥の兵（札の A）で見る（白石の門柱の切れ）。高さの上限は本人の足元＋2.3m の一本に（兵ごとの足元で変えると残した門扉の上の縁に段が出た・小田原）。ただし兵の足元が本人より 1m より高い時は、その高さの分をそのまま上限に足す（初めは「高さ−1m」だけ足していて、1.8m 高い所の足軽の脚の所しか壁が残らなかった・岩石城の小屋の壁）。
        //   屋根・梁の上や下を向いた面は、今の既定の通り丸ごと抜く（楕円の外で丸ごと残す形も、下の壁の筋と一緒に残す形も試したが、どちらも屋根の欠片が宙に浮いた・賤ヶ岳。屋根が隠していた兵は見えたまま）。真上近くからの見下ろしの間の屋根は前の通り丸ごと抜く */ : LANE2 ? `if (camNearLane > 1.5 && slabOver < 0.5 && slabCover > 0.5) { float soldZ = texture2D(camNearSold, gl_FragCoord.xy / camNearSoldSize).r * ${SOLD_FAR.toFixed(1)}; if (soldZ < ${(SOLD_FAR - 1).toFixed(1)} && soldZ > -vCamNear.z + 0.2) slabCover = 0.0; }` : ''}
        ${KABE ? `if (camNearKabe > 0.5 && camNearLane > 1.5 && slabOver < 0.5 && slabCover > 0.5 && length(bodyDelta / vec2(1.6, 1.9)) > 1.0) { vec3 upV = viewMatrix[1].xyz; for (int k = 0; k < 7; k++) { vec3 q = vCamNear + upV * (0.8 * float(k - 3)); if (q.z < -0.1) { vec4 soldM = texture2D(camNearSold, q.xy * camNearProjection / -q.z * 0.5 + 0.5); float soldD = (1.0 - soldM.r) * ${SOLD_FAR.toFixed(1)} + q.z; if (soldD <= 0.2) { soldD = soldM.a * ${SOLD_FAR.toFixed(1)} + q.z;${KADO_ANA} } if (soldM.g > 0.5 && soldD > 0.2 && soldD < ${TOOKU_LIM} &&${KADO_CHIKA} vCamSurface.x < (abs(vCamSurface.y) >= 0.5 ? camNearFoot + 2.3 + ${KADO_LIFT} : max(camNearFoot + 2.3 + ${KADO_LIFT}, cameraPosition.y - 0.3))) slabCover = 0.0; } } }` : ''}   // 12/25 F19 ?f19kabe=1（司令塔「壁を残して兵だけ見せる」・既定は切）：帯の抜きで奥の兵を見て残すのは立った面だけだったので、砦の武者走りの板・櫓の床・土手の上の面（横向き）が抜けて、その下や奥の兵が透けた（丸根・戸次川・田原）。横向きの面も、本人の足元＋2.3m より下なら立った面と同じ七か所の札で残す（屋根は高さで外れる）。立った面は、上限を本人の足元＋2.3m からカメラの高さ−0.3m まで上げる（高い土手の上の柵の上の段〔碓氷〕・見下ろしの櫓の上の段〔戸次川〕が上限で抜けて、奥の見せの兵が透けた）。本人の周り（横 1.6m・縦 1.9m の楕円＝馬の頭と尻まで）では残さない（郡山の冠木門の下で、頭の上の板が本人の馬の上に四角く残って本人を隠した）
        ${KABE2 ? `if (camNearKabe > 0.5 && vF19Keep > 0.5 && camNearLane > 1.5 && slabOver < 0.5 && slabCover > 0.5 && length(bodyDelta / vec2(1.6, 1.9)) > 1.0) slabCover = 0.0;` : ''}   // 12/27 F19 ?f19kabe=2（既定は切）：カメラ→兵の線が箱を通る板（f19_kabe2.js が 3 コマに一度決める）は丸ごと残す。画素では決めない
        ${F12SAKU ? `if (camNearSaku > 0.5 && camNearLane > 1.5 && slabOver < 0.5 && slabCover > 0.5 && abs(vCamSurface.y) < 0.5 && -vCamNear.z < 3.0 && vCamSurface.x < cameraPosition.y + 0.3 && length(bodyDelta / vec2(1.6, 1.9)) > 1.0) { vec3 upV = viewMatrix[1].xyz; for (int k = 0; k < 7; k++) { vec3 q = vCamNear + upV * (0.8 * float(k - 3)); if (q.z < -0.1) { vec4 soldM = texture2D(camNearSold, q.xy * camNearProjection / -q.z * 0.5 + 0.5); float soldD = (1.0 - soldM.r) * ${SOLD_FAR.toFixed(1)} + q.z; if (soldD <= 0.2) soldD = soldM.a * ${SOLD_FAR.toFixed(1)} + q.z; if (soldM.g > 0.5 && soldD > 0.2 && soldD < ${TOOKU_LIM}) slabCover = 0.0; } } }` : ''}   // 12/26 F12 ?f12saku=1：カメラの 3m 内の立った面は、奥に兵が居ればカメラの高さまで残す（上の F12SAKU の説明）
        ${TRI2 ? 'if (camNearLane > 1.5 && vCamInst.z < 0.0 && length(vCamInst) < 8.0) { slabCover = min(1.0, camNearSlab) * step(camNearBody.z + 0.6 - 0.45 * slabOver, vCamInst.z); vec4 iM = texture2D(camNearSold, vCamInst.xy * camNearProjection / -vCamInst.z * 0.5 + 0.5); float iD = (1.0 - iM.r) * ' + SOLD_FAR.toFixed(1) + ' + vCamInst.z; if (iD <= 0.2) iD = iM.a * ' + SOLD_FAR.toFixed(1) + ' + vCamInst.z; if (iM.g > 0.5 && iD > 0.2 && iD < 14.0) slabCover = 0.0; }' : ''}   // 12/19 F17 ?f17tri=1：並べた一つは芯の奥の兵で丸ごと残すか抜くかを決める（画素ごとの残しを上書き）
        // 12/04 F10 の続き：屋根の上の面がカメラの近くで抜けると、下の軒裏（黒く陰らせた裏板・頂点色 0.07）がカメラの下に見えて、黒い三角の欠片になった（岐阜 百曲りの砦の門）。
        //   カメラより下にある下向きの面（屋根・軒の裏）は、上から見えるのは上の面が抜けた時だけなので、カメラの三m 内・体より手前なら一緒に抜く。立った壁・床は前のまま
        float underCut = camNearUnder * step(vCamSurface.y, -0.3) * step(vCamSurface.x, cameraPosition.y - 0.2) * (1.0 - step(3.0, length(vCamNear)));
        ${F87 ? 'if (f87Head) { slabCover = 0.0; underCut = 0.0; }   // 12/24 F87：頭より上で奥に兵が居る所は、帯の抜き（兵の足元＋2.3m より上は残さない）も止める＝パソコンの横長の画角で門扉の頭の上の窓が半円で残った（高遠・大坂木津）' : ''}
        ${F87 ? 'if (camNearF19.w > 0.5) { if (mod(camNearF19.w, 2.0) > 0.5) bodyCover = 0.0; if (mod(floor(camNearF19.w / 2.0), 2.0) > 0.5) slabCover = 0.0; if (mod(floor(camNearF19.w / 4.0), 2.0) > 0.5) underCut = 0.0; }   // 12/24 F87 調べ用（道具の F87DBG だけが w を立てる。遊ぶ時は 0）' : ''}
        if (!bodyFloor && max(max(bodyCover, slabCover), underCut) > 0.5) discard;
      }
      float camKeep = 1.0;
      if (camNearFade > 0.5${roomInside ? ' && camRoomInside > 0.5' : ''}) {
        // 目のすぐ前の面は抜き、二・四歩の外で元へ戻す。
        // 横木が何枚重なっても、近い所に不透明な塊を残さない。
        camKeep = smoothstep(0.45, ${smooth ? '4.2' : '2.4'}, length(vCamNear));
        ${tri ? 'if (vCamInst.z < 0.0 && length(vCamInst) < 8.0) camKeep = step(1.4, length(vCamInst));   // F66 ?f66tri=1：並べた一つは芯の近さで丸ごと残す・抜く（途中で切らない）' : ''}
        // 手前の柱で戦う場所が隠れないよう、画面中央の近い面だけ薄くする。
        // 床と遠い建物は残す。束ねた建物も画素ごとに判じ、描画回数を増やさない。
        vec2 screenNear = abs(vCamNear.xy * camNearProjection / max(0.01, -vCamNear.z));
        // 中央の幅・高さの各八割強を空け、横長の携帯でも戦場の三分の二を見通す。
        float corridor = smoothstep(0.82, 0.9, max(screenNear.x, screenNear.y));
        // 横長の画面でも左右の壁だけ濃く戻らないよう、奥行きで判じる。
        // 屋根は軒の先まで抜き、手前の大きな瓦面で戦場を覆わない。
        float farKeep = smoothstep(${roof ? '16.0, 24.0' : 'camNearClearDepth - 2.5, camNearClearDepth + 2.5'}, max(0.0, -vCamNear.z));
        // 狭い城内では画面の長方形で梁を切らず、目の前の面だけ距離で避ける。
        if (camNearScreenCut > 0.5) camKeep = min(camKeep, max(corridor, farKeep));
        // 床は残し、手前の柱・梁だけを避ける。
        // 床は世界の高さと上向きの面で見分ける。視点の高さで壁を輪切りにすると白壁や黒い腰板が足元へ残る。
        bool groundSurface = gl_FrontFacing && vCamSurface.x <= camNearFoot + 0.35 && vCamSurface.y > 0.45;
        // 不透明な材質にも見通しの処理を適用する。材質の追加や深度の変更は要らない。
        if (groundSurface) camKeep = 1.0;
        ${F87 ? 'if (mod(floor(camNearF19.w / 8.0), 2.0) > 0.5) camKeep = 1.0;' : ''}
        ${smooth ? '' : 'if (!groundSurface && camKeep < 0.5) discard;'}
      }`);
    if (canSmooth) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n      diffuseColor.a *= camKeep;');
  };
  const nearKey = () => { const f19door = f19doorF(); return sourceKey + (F17VER ? '|f17v' + F17VER : '') + (globalThis.__apx?.f74tri && m.userData.f74 ? '|f74rt' : '') + '|camNear-battle-body-slab' + (KABE2 ? '|f19kabe2' : '') + (F12SAKU ? '|f12saku' : '') + (F12MIKI && m.userData.f12miki && !globalThis.__f12mikiOff ? '|f12miki' : '') + (F59_TOGE ? '|f59toge' : '') + (tri ? '|f66tri' : '') + (f08ishi ? '|f08ishi' : '') + (f19door ? '|f19door' : '') + (F17HARI.v ? '|f17hari' + F17HARI.v : '') + (F17SUKE.v ? '|f17suke' + F17SUKE.v : '') + (tri && F17TRI.v ? '|f17tri' : '') + (F17KABU.v ? '|f17kabu' + F17KABU.v + (F17KABU.v >= 4 && (m.userData.camNearDoor || m.userData.camNearKabuRoof) ? 'd' : '') : '') + (F54MAKU ? '|f54maku' : '') + (F87 ? '|f87' : '') + (KABE ? '|f19kabe' : '') + ((m.userData.igaSmoothNear || m.userData.sgSmoothNear || m.userData.camNearSmooth) ? '|iga-smooth' : '') + (roomInside ? '|room-inside' : '') + (roof ? '|roof' : ''); };
  // 12/12 mini JPjoy t72（ぬるぬる）：戦の途中（見回りの巡り）で、もう描いている材質に抜きを足すと、次のコマで描き方を組み直して止まっていた
  //   （稲葉山 96〜106 秒の家の霞・火の照りの材質。一つ 16〜30ms・重なって一コマ 200〜700ms）。その時は写しの材質で裏で組み終えてから切り替える
  //   （組み終えるまでは前の描き方のまま描く。三は同じ鍵の描き方を使い回すので、切り替えたコマでは組まない）。?cnlate=0 で前
  const L = o && globalThis.__camNearLate;
  const late = L && L.has(m) ? L.run(o, m, nearCompile, nearKey) : null;
  if (late) { if (KABE2) f19k2Hook(m); late.then(() => { m.onBeforeCompile = nearCompile; m.customProgramCacheKey = nearKey; m.needsUpdate = true; }); return; }
  m.onBeforeCompile = nearCompile;
  m.customProgramCacheKey = nearKey;
  m.needsUpdate = true;
  if (KABE2) f19k2Hook(m);   // 12/27 F19 ?f19kabe=2：形ごとの残す印の番号を描く前に合わせる
}
export function camNearMesh(o) {
  if (F66_TRI && o.isInstancedMesh && !Array.isArray(o.material) && o.material && !o.material.userData.f66tri && f66Small(o)) {
    // 12/19 F66（?f66tri=1）：小さい並べた形だけ、材質の写しに「一つ丸ごと」の抜きを付ける（元の材質は木・塀などと分け合うので触らない）。写しは元の継ぎ足し前の描き方から作る
    const m0 = o.material, src = camNearSources.get(m0), c = m0.clone();
    if (src) { c.onBeforeCompile = src.compile; c.customProgramCacheKey = () => src.sourceKey; }
    // 12/23 F54（長篠城 d10 の手前の杉の幹の真っ黒）：元の記しが無い材質（木肌の barkMat ほか）は three の clone が継ぎ足し（木肌の沈め・霞・?f54miki）を落とし、
    //   素の描き方の幹になっていた（鍵が「onBeforeCompile(){}|camNear…」）。記しが無い時は元の継ぎ足しと鍵をそのまま写す（?f66tri=1 の時だけ通る所）
    else { c.onBeforeCompile = m0.onBeforeCompile; c.customProgramCacheKey = m0.customProgramCacheKey; }
    c.userData = { ...m0.userData, f66tri: 1 }; o.material = c;
  }
  if (Array.isArray(o.material)) { for (const m of o.material) camNearMaterial(m, o); }
  else camNearMaterial(o.material, o);
  if (KABE2) f19k2Register(o);   // 12/27 F19 ?f19kabe=2：板ごとの残す印の番号を取る
}
// 12/19 F66：見通しの印（camBlock 等）を持たず、印のある形と材質を分け合うだけの小さい並べた形（長篠城の竹束）にも、写しの材質で「一つ丸ごと」を付ける（player_view.js の走査から）
export function f66TriMesh(o) { if (F66_TRI && o.isInstancedMesh && o.material && !Array.isArray(o.material) && camNearMaterials.has(o.material) && !o.material.userData.f66tri && f66Small(o)) camNearMesh(o); }
export { F66_TRI };
function f66Small(o) { const g = o.geometry; if (!g || !g.attributes?.position) return false; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return !!b && Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) <= 2.5; }   // 横の広がり（芯から）2.5m 以下＝竹束・竹・杭。枝の張る木・長い塀は外す
globalThis.__camNearMesh = camNearMesh;
// 12/24 F76：__apx.f17maru・f87suke を替えた後、見通しの材質を組み直させる（道具の同じコマの切→入用。鍵には F17VER が入る）
globalThis.__f17Refresh = (root) => { let n = 0; root?.traverse?.((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) if (camNearMaterials.has(m)) { m.needsUpdate = true; n++; } }); return n; };   // 12/12 t72：景物の束を場に出す前に付ける（main.js の __sfPrep）
// 12/19 クラウドわ：焦げ色の写し（army_fx.js charMaterial）は元の処理と鍵を持って来る。見通しの印も写し、写しにもう一度足して鍵を伸ばさない（?k1219chm=0 で前）
globalThis.__matAlias = (src, copy) => { if (camNearMaterials.has(src)) { camNearMaterials.add(copy); const s = camNearSources.get(src); if (s) camNearSources.set(copy, s); } };
// 束ねた大きな建物（数万の面）は、線の通る升の面だけを調べる。
// 升の表は形ごとに一度だけ作る。毎回すべての面を調べると、木ノ芽峠では一コマが0.7秒になった。
// 11/9 重さ：本能寺で千〜三千面の建物の部品を three の raycast が面ごとに全部見ていた（一コマの約 4%）。400 面から升を使う
const CAM_GRID = new WeakMap(), CAM_CELL = 4;
const CAM_WAIT = { wait: true };
let CG_SEEN = new Uint32Array(0), CG_STAMP = 0;
const _cgInv = new THREE.Matrix4(), _cgRay = new THREE.Ray(), _cgA = new THREE.Vector3(), _cgB = new THREE.Vector3(), _cgC = new THREE.Vector3(), _cgP = new THREE.Vector3();
// 12/29 立身 4・5番（有岡・本能寺 signal 9・?r45tq=1・既定切）：本能寺の寺のまとめ（temple1571.js finish・木と漆喰の束）は、カメラの当たりが CPU で読むので
//   位置を手放さずにいた（開戦 45 秒 23.8MB）。印 r45q の付いた形だけ、城の束（props.js kitCamQ）と同じく形の囲みで 16bit に詰めた写しで当たりを取り、位置は GPU へ送った後に手放す。
//   位置を後で書く所（崩れ・焼け落ち）は先に r45camQForget を呼び、写しを捨てて元の位置（読み戻し）で当たりを作り直す。携帯（MEM_TIGHT）だけ
const R45TQ = typeof location !== 'undefined' && /[?&]r45tq=1(&|$)/.test(location.search);
export const R45TQ_STAT = globalThis.__r45tq = { n: 0, freeMB: 0, keepMB: 0, forget: 0 };
function r45PlainCamQ(o, gm) {
  const pos = gm.attributes?.position;
  if (!R45TQ || !MEM_TIGHT || !o.userData.r45q || gm.userData.camQ || !pos || pos._gpuRef || pos.isInterleavedBufferAttribute || pos.itemSize !== 3 || pos.normalized || gm.morphAttributes?.position) return null;
  const d = Object.getOwnPropertyDescriptor(pos, 'array'), a = d && 'value' in d ? d.value : null;
  if (!(a instanceof Float32Array) || a.byteLength < 262144) return null;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < a.length; k += 3) { const x = a[k], y = a[k + 1], z = a[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  if (!(x1 >= x0 && y1 >= y0 && z1 >= z0)) return null;
  const sx = (x1 - x0) / 65535 || 1, sy = (y1 - y0) / 65535 || 1, sz = (z1 - z0) / 65535 || 1, q = new Uint16Array(a.length);
  for (let k = 0; k < a.length; k += 3) { q[k] = Math.round((a[k] - x0) / sx); q[k + 1] = Math.round((a[k + 1] - y0) / sy); q[k + 2] = Math.round((a[k + 2] - z0) / sz); }
  if (!gm.boundingBox) gm.computeBoundingBox();
  if (!gm.boundingSphere) gm.computeBoundingSphere();
  const dd = Float64Array.of(x0, y0, z0, sx, sy, sz);
  const qp = { camQ: dd, array: q, itemSize: 3, count: pos.count, normalized: false, isInterleavedBufferAttribute: false,
    getX(j) { return q[j * 3] * dd[3] + dd[0]; }, getY(j) { return q[j * 3 + 1] * dd[4] + dd[1]; }, getZ(j) { return q[j * 3 + 2] * dd[5] + dd[2]; } };
  gm.userData.camQ = { pos: qp };
  pos.keepCpu = false;
  R45TQ_STAT.n++; R45TQ_STAT.freeMB += a.byteLength / 1048576; R45TQ_STAT.keepMB += q.byteLength / 1048576;
  return qp;
}
export function r45camQForget(gm) {
  if (!gm?.userData.camQ?.pos) return;
  delete gm.userData.camQ; CAM_GRID.delete(gm);
  const p = gm.attributes.position; if (p) p.keepCpu = true;   // 書いた後は前の通り CPU に持つ（行き来しない）
  R45TQ_STAT.forget++;
}
globalThis.__r45camQForget = r45camQForget;
export function camGrid(o) {
  const gm = o.geometry;
  let G = CAM_GRID.get(gm);
  if (G !== undefined) return G;
  const idx = gm.index, pos = r45PlainCamQ(o, gm) || gm.userData.camQ?.pos || gm.attributes?.position;
  const triN = pos ? Math.floor((idx ? idx.count : pos.count) / 3) : 0;
  if (o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || triN < 400 || gm.morphAttributes?.position ||
      gm.drawRange.start !== 0 || gm.drawRange.count < (idx ? idx.count : pos.count)) { CAM_GRID.set(gm, null); return null; }
  // 12/12 t44 改修01：後から足した当たりの形（天王寺 218KB）は CPU の写しを手放した後なので、升を作ると GPU から読み戻して描き終わりを待っていた。
  //   GPU の空いたコマ（main.js の __gpuOnly.may）まで升を作らず、そのコマはこの形を当たりに数えない（覚えず次のコマにまた問う）。?apx の camrbnow で前の通り
  const GO = globalThis.__gpuOnly;
  if (GO && (pos._gpuRef || idx?._gpuRef) && !GO.may() && !globalThis.__apx?.camrbnow) return CAM_WAIT;
  if (!gm.boundingBox) gm.computeBoundingBox();
  G = buildCamGrid(pos, idx, 0, triN, gm.boundingBox);
  CAM_GRID.set(gm, G);
  return G;
}
globalThis.__camGridWarm = camGrid;   // 12/28 F96→F84（?f84open=1 の naka.js が呼ぶ）：家の中の形のカメラの当たりの升を、入る前に先に作る口（読み込みの輪を作らないよう global で渡す）
// 面の升の表（first は index の始まり。束ねた形の一つ分も同じ作りで持つ）
// vb：番号に足す頂点の始まり（F21 の当たり用の 16bit の番号は、束の中の形ごとの番号なので、形の頂点の始まりを足す。ほかは 0）
const F11ONCE_CG = typeof location !== 'undefined' && /[?&]f11once=1(&|$)/.test(location.search);
let CAM_SPAN = null;
function camSpan(n) { if (!CAM_SPAN || CAM_SPAN.length < n) CAM_SPAN = new Int32Array(Math.max(n, CAM_SPAN ? CAM_SPAN.length * 1.5 | 0 : 0)); return CAM_SPAN; }
function buildCamGrid(pos, idx, first, triN, bb, vb = 0) {
  const x0 = bb.min.x, z0 = bb.min.z;
  const nx = Math.max(1, Math.ceil((bb.max.x - x0) / CAM_CELL)), nz = Math.max(1, Math.ceil((bb.max.z - z0) / CAM_CELL));
  const vi = (t, k) => vb + (idx ? idx.getX(first + t * 3 + k) : first + t * 3 + k);
  // 一度目に升ごとの数を数え、二度目に詰める（入れ物を一つにまとめる）
  // 12/19 クラウド F11（K727 読み込みの作り捨て・?f11once=1・既定は切）：三角ごとの升の範囲（span）は升の表を作る間だけの一時の表。形ごとに作り捨てず、
  //   一つを使い回す（読む前に必ず全部書く＝中身は同じ）。稲葉山の読み込みで 82 回・約 5MB の作り捨て
  const count = new Int32Array(nx * nz + 1), span = F11ONCE_CG ? camSpan(triN * 4) : new Int32Array(triN * 4);
  for (let t = 0; t < triN; t++) {
    let ax = Infinity, az = Infinity, bx = -Infinity, bz = -Infinity;
    for (let k = 0; k < 3; k++) { const v = vi(t, k), x = pos.getX(v), z = pos.getZ(v); if (x < ax) ax = x; if (x > bx) bx = x; if (z < az) az = z; if (z > bz) bz = z; }
    const i0 = Math.max(0, Math.min(nx - 1, Math.floor((ax - x0) / CAM_CELL))), i1 = Math.max(0, Math.min(nx - 1, Math.floor((bx - x0) / CAM_CELL)));
    const j0 = Math.max(0, Math.min(nz - 1, Math.floor((az - z0) / CAM_CELL))), j1 = Math.max(0, Math.min(nz - 1, Math.floor((bz - z0) / CAM_CELL)));
    span[t * 4] = i0; span[t * 4 + 1] = i1; span[t * 4 + 2] = j0; span[t * 4 + 3] = j1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) count[j * nx + i + 1]++;
  }
  for (let c = 1; c <= nx * nz; c++) count[c] += count[c - 1];
  const fill = count.slice(0, nx * nz), list = new Int32Array(count[nx * nz]);
  for (let t = 0; t < triN; t++) for (let j = span[t * 4 + 2]; j <= span[t * 4 + 3]; j++) for (let i = span[t * 4]; i <= span[t * 4 + 1]; i++) list[fill[j * nx + i]++] = t;
  const parr = pos.array, iarr = idx ? idx.array : null;
  const fast = !!parr && (parr instanceof Float32Array || (pos.camQ && parr instanceof Uint16Array)) && !pos.isInterleavedBufferAttribute && !pos.normalized && pos.itemSize >= 3 && (!idx || (!idx.isInterleavedBufferAttribute && !!iarr && (iarr instanceof Uint16Array || iarr instanceof Uint32Array)));
  return { x0, z0, nx, nz, start: count, list, triN, vi, pos, first, fast, parr, iarr, vb, q: pos.camQ || null, bb: [bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z] };
}
// 11/9 重さ：束ねた建物（BatchedMesh）は three の raycast が中の形ごとに面を全部見ていた（越前で一コマの約 2 割）。
//   形ごと（drawRange ごと）に升の表を作り、同じ線の判定を升で絞る。表は形の位置の版が変われば作り直す
const CAM_BATCH_GRID = new WeakMap(), _cbBox = new THREE.Box3(), _cbSph = new THREE.Sphere(), _cbMat = new THREE.Matrix4();
// 12/18 F24（重さ d14 高遠の城の束・12/26 から既定・?f24d14cb=0 で前）：カメラの当たりの線ごとに、束の中の全部の形の「写しの行列×束の行列→当たりの球」を求め直していた
//   （高遠 60秒で camBatchRaycast 302ms のうち行列と球が約 190ms）。束の行列（16 の値）・写しの行列の絵の版・位置と番号の版・形の数が同じ間は、形ごとに一度求めた球を覚えて使う。
//   球は同じ式の同じ答えをそのまま持つので、当たる形・当たりの順は同じ。当たった形の行列はその場で求め直す
//   12/26 K1370：皆の既定にした（?try=1 の端末では 12/23 から入り。答えは同じで、球の求め直しの作り捨てが消える）。?f24d14cb=0 で前
const F24CB = typeof location === 'undefined' || !/[?&]f24d14cb=0(&|$)/.test(location.search);
const CAM_BATCH_SPH = new WeakMap();
const F24CBCHK = typeof location !== 'undefined' && /[?&]f24d14cbchk=1(&|$)/.test(location.search);   // 確かめ用：覚えた球を使うたびに求め直して比べる
export const CB_CHK = globalThis.__f24cb = { n: 0, diff: 0 };
function camBatchSpheres(o, pos, iv) {
  const tex = o._matricesTexture, n = o._geometryCount, mw = o.matrixWorld.elements;
  if (!tex) return null;
  let W = CAM_BATCH_SPH.get(o);
  let same = !!W && W.n === n && W.tv === tex.version && W.pv === pos.version && W.iv === iv;
  if (same) for (let j = 0; j < 16; j++) if (W.mw[j] !== mw[j]) { same = false; break; }
  if (same) return W;
  if (!W || W.ok.length < n) { W = { mw: new Float64Array(16), s: new Float64Array(Math.max(16, n) * 4), ok: new Uint8Array(Math.max(16, n)), n: 0, tv: 0, pv: 0, iv: 0 }; CAM_BATCH_SPH.set(o, W); }
  W.ok.fill(0); W.n = n; W.tv = tex.version; W.pv = pos.version; W.iv = iv; for (let j = 0; j < 16; j++) W.mw[j] = mw[j];
  return W;
}
function camBatchRaycast(o, ray, hits) {
  const gm = o.geometry, pos = gm.attributes?.position, C = gm.userData.camIdx16, idx = C ? null : gm.index, vis = o._visibility, act = o._active, ranges = o._drawRanges;
  if (!pos || !vis || !act || !ranges || gm.morphAttributes?.position) return false;
  let byRange = CAM_BATCH_GRID.get(gm);
  if (!byRange || byRange.version !== pos.version || byRange.idxVersion !== (C ? -1 : idx ? idx.version : 0)) {
    byRange = new Map(); byRange.version = pos.version; byRange.idxVersion = C ? -1 : idx ? idx.version : 0;
    CAM_BATCH_GRID.set(gm, byRange);
  }
  o.updateMatrixWorld?.();
  const WS = F24CB ? camBatchSpheres(o, pos, C ? -1 : idx ? idx.version : 0) : null;
  const CQ = gm.userData.camQ;   // K1326 せ：16bit の当たりの写し（props.js kitCamQ）。粗い形が描かれている所は、対の細かい形で当たりを取る
  for (let i0 = 0, n = o._geometryCount; i0 < n; i0++) {
    if (!vis[i0] || !act[i0]) continue;
    const i = CQ && CQ.hiOf[i0] >= 0 ? CQ.hiOf[i0] : i0;
    if (CQ && (!act[i] || !CQ.g[i])) continue;
    const r = ranges[i], triN = Math.floor(r.count / 3);
    if (triN < 1) continue;
    if (WS) {
      // 12/18 F24（?f24d14cb=0 で前）：形ごとの世界の当たりの球は、束の行列・写しの行列・形の版が同じなら前に求めた値（同じ計算の同じ答え）を使う。当たった形だけ行列を求め直す
      const k = i * 4;
      if (WS.ok[i] !== 1) {
        o.getMatrixAt(i, _cbMat).premultiply(o.matrixWorld);
        o.getBoundingSphereAt(i, _cbSph);
        _cbSph.applyMatrix4(_cbMat);
        WS.s[k] = _cbSph.center.x; WS.s[k + 1] = _cbSph.center.y; WS.s[k + 2] = _cbSph.center.z; WS.s[k + 3] = _cbSph.radius; WS.ok[i] = 1;
      } else {
        _cbSph.center.set(WS.s[k], WS.s[k + 1], WS.s[k + 2]); _cbSph.radius = WS.s[k + 3];
        if (F24CBCHK) { const m = new THREE.Matrix4(), q = new THREE.Sphere(); o.getMatrixAt(i, m).premultiply(o.matrixWorld); o.getBoundingSphereAt(i, q); q.applyMatrix4(m); CB_CHK.n++; if (!q.center.equals(_cbSph.center) || q.radius !== _cbSph.radius) CB_CHK.diff++; }
      }
      if (!ray.ray.intersectsSphere(_cbSph)) continue;
      o.getMatrixAt(i, _cbMat).premultiply(o.matrixWorld);
    } else {
    o.getMatrixAt(i, _cbMat).premultiply(o.matrixWorld);
    o.getBoundingSphereAt(i, _cbSph);
    _cbSph.applyMatrix4(_cbMat);
    if (!ray.ray.intersectsSphere(_cbSph)) continue;
    }
    const key = r.start + ":" + r.count;
    let G = byRange.get(key);
    if (!G && CQ) { o.getBoundingBoxAt(i, _cbBox); const e = CQ.g[i]; const c = C && C.at.get(r.start);
      if (!e.pos) { const q = e.q, dd = e.d; e.pos = { camQ: Float64Array.from(dd), array: q, itemSize: 3, count: e.n, normalized: false, isInterleavedBufferAttribute: false,
        getX(j) { return q[j * 3] * dd[3] + dd[0]; }, getY(j) { return q[j * 3 + 1] * dd[4] + dd[1]; }, getZ(j) { return q[j * 3 + 2] * dd[5] + dd[2]; } }; }
      G = c ? buildCamGrid(e.pos, c.view, 0, triN, _cbBox, 0) : idx ? buildCamGrid(e.pos, idx, r.start, triN, _cbBox, -e.vb) : null;
      if (!G) continue;
      byRange.set(key, G); }
    if (!G) { o.getBoundingBoxAt(i, _cbBox);
      // F21：当たり用の 16bit の番号（形ごと）がある束は、その形の取り分と頂点の始まりで同じ面を作る
      if (C) { const c = C.at.get(r.start); G = c ? buildCamGrid(pos, c.view, 0, triN, _cbBox, c.vb) : null; if (!G) continue; }
      else G = buildCamGrid(pos, idx, r.start, triN, _cbBox);
      byRange.set(key, G); }
    camGridRaycast(o, G, ray, hits, _cbMat, i);
  }
  return true;
}
// 12/05 F21（司令塔の決め・城の束の当たり用の写し）：城の束（props.js kitBatchMesh）の 32bit の番号は、カメラの当たりが CPU で読むので手放さずにいた
//   （岐阜城 4.66MB・稲葉山 1.4MB・天王寺 0.74MB）。束の中の形はどれも 6.6 万頂点より小さいので、形ごとの 16bit の番号（＋頂点の始まり）に写して当たりはそれを読み、
//   元の配列は手放す。three の描き前（BatchedMesh.onBeforeRender）は番号の型（BYTES_PER_ELEMENT）しか読まないので、その間だけ空の同じ型を見せる（main.js）。
//   ほかの所が番号を読んだ時は、16bit の写しから元と同じ値の配列を組み直して戻す（値は手放す前に全部照らす）。携帯（MEM_TIGHT）だけ・?f21idx16=0 で前の通り
const F21_IDX16 = typeof location === 'undefined' || !/[?&]f21idx16=0/.test(location.search);
export const CAM_IDX_STAT = globalThis.__f21idx = globalThis.__f21idx || { lean: 0, savedMB: 0, rebuilt: 0, skip: 0 };
export function camIdxLean(o, force = false) {
  if (!(force || F21_IDX16 && MEM_TIGHT) || !o.isBatchedMesh || !o.userData.camBlock || !o._k365drawn) return false;
  const gm = o.geometry, ix = gm.index;
  if (!ix || gm.userData.camIdx16 || gm.userData.camIdxNo || ix.isInterleavedBufferAttribute) return false;
  const d = Object.getOwnPropertyDescriptor(ix, 'array'), src = d && 'value' in d ? d.value : null;
  const R = o._reservedRanges, ids = o._geometryCount;
  if (!(src instanceof Uint32Array) || !R || src.byteLength < 65536) { gm.userData.camIdxNo = 1; CAM_IDX_STAT.skip++; return false; }
  let n = 0;
  for (let i = 0; i < ids; i++) { const r = R[i]; if (!r) continue; if (r.vertexCount > 65535 || r.indexStart < 0) { gm.userData.camIdxNo = 1; CAM_IDX_STAT.skip++; return false; } n += r.indexCount; }
  const a16 = new Uint16Array(n), at = new Map(), spans = [];
  let k = 0;
  for (let i = 0; i < ids; i++) {
    const r = R[i]; if (!r) continue;
    const vb = r.vertexStart, s0 = r.indexStart;
    for (let j = 0; j < r.indexCount; j++) { const v = src[s0 + j] - vb; if (v < 0 || v > 65535) { gm.userData.camIdxNo = 1; CAM_IDX_STAT.skip++; return false; } a16[k + j] = v; }
    at.set(s0, { view: { array: a16.subarray(k, k + r.indexCount), getX(j) { return this.array[j]; } }, vb });
    spans.push(s0, r.indexCount, k, vb);
    k += r.indexCount;
  }
  const len = src.length, sp = Int32Array.from(spans);
  const rebuild = () => { const out = new Uint32Array(len); for (let q = 0; q < sp.length; q += 4) { const s0 = sp[q], c = sp[q + 1], k0 = sp[q + 2], vb = sp[q + 3]; for (let j = 0; j < c; j++) out[s0 + j] = a16[k0 + j] + vb; } return out; };
  // 組み直した値が元と全部同じ時だけ手放す（形の外の余りの所も含めて）
  const chk = rebuild();
  for (let j = 0; j < len; j++) if (chk[j] !== src[j]) { gm.userData.camIdxNo = 1; CAM_IDX_STAT.skip++; return false; }
  // 手放す前に、形ごとの囲み（箱・球）を作っておく（後で求めると番号を読む）
  for (let i = 0; i < ids; i++) if (R[i]) { try { o.getBoundingBoxAt(i, _cbBox); o.getBoundingSphereAt(i, _cbSph); } catch (e) { /* 消した形 */ } }
  gm.userData.camIdx16 = { a16, at };
  const stub = new Uint32Array(0);
  ix._f21lean = true; ix._f21bytes = src.byteLength;
  Object.defineProperty(ix, 'array', { configurable: true, enumerable: true,
    get() { if (globalThis.__f21bmDraw) return stub; const v = rebuild(); CAM_IDX_STAT.rebuilt++; if ((CAM_IDX_STAT.who ||= []).length < 3) CAM_IDX_STAT.who.push(String(new Error().stack).split('\n').slice(2, 7).map((l) => l.trim().replace(/^.*\/src\//, '')).join(' < ')); ix._f21lean = false; gm.userData.camIdxNo = 1;   /* 一度ほかが読んだ束は手放し直さない（行き来しない） */ Object.defineProperty(ix, 'array', { value: v, writable: true, configurable: true, enumerable: true }); delete gm.userData.camIdx16; CAM_BATCH_GRID.delete(gm); return v; },
    set(v) { ix._f21lean = false; Object.defineProperty(ix, 'array', { value: v, writable: true, configurable: true, enumerable: true }); delete gm.userData.camIdx16; CAM_BATCH_GRID.delete(gm); } });
  CAM_BATCH_GRID.delete(gm);
  CAM_IDX_STAT.lean++; CAM_IDX_STAT.savedMB += (src.byteLength - a16.byteLength) / 1048576;
  return true;
}
globalThis.__camIdxLean = camIdxLean;   // 12/28 立身 4・5番（?r45lean=1）：main.js の束の初めの描きの後から呼ぶ口
// 当たりの点は同時に複数残るため、一覧の位置ごとに別の入れ物を使う。
const camGridHitPools = new WeakMap(), _cgWorld = new THREE.Vector3();
function camGridRaycast(o, G, ray, hits, mw = null, batchId = undefined) {
  if (!mw) { o.updateMatrixWorld?.(); mw = o.matrixWorld; }
  _cgInv.copy(mw).invert();
  _cgRay.copy(ray.ray).applyMatrix4(_cgInv);
  const far = Number.isFinite(ray.far) ? ray.far : 200;
  // 線の両端（形の内の向き）。縮尺のある物も、終わりの点を写して長さを合わせる。
  _cgA.copy(ray.ray.origin).applyMatrix4(_cgInv);
  _cgB.copy(ray.ray.direction).multiplyScalar(far).add(ray.ray.origin).applyMatrix4(_cgInv);
  // 11/11 重さ：形の箱（面が全部入る）と線が交わらなければ、一枚も調べない。小さくて面の多い飾り（大河内の約 1.9m・一万六千面）は
  //   升が一つだけで、線が箱を外れていても一コマに何度も全面を調べていた（一本 3ms）。箱の内に入る線だけを調べる。
  { const b = globalThis.__camRect ? null : G.bb;   // __camRect：比べる時だけ、箱の判定も切って元の道へ戻す
    if (b) {
      let t0 = 0, t1 = 1, miss = false;
      const A = _cgA, B = _cgB, E = 1e-3;
      for (let ax = 0; ax < 3 && !miss; ax++) {
        const a = ax === 0 ? A.x : ax === 1 ? A.y : A.z, d = (ax === 0 ? B.x : ax === 1 ? B.y : B.z) - a;
        const lo = b[ax] - E, hi = b[ax + 3] + E;
        if (d > -1e-12 && d < 1e-12) { if (a < lo || a > hi) miss = true; continue; }
        let u = (lo - a) / d, v = (hi - a) / d;
        if (u > v) { const w = u; u = v; v = w; }
        if (u > t0) t0 = u;
        if (v < t1) t1 = v;
        if (t0 > t1) miss = true;
      }
      if (miss) return;
    } }
  const i0 = Math.max(0, Math.floor((Math.min(_cgA.x, _cgB.x) - G.x0) / CAM_CELL)), i1 = Math.min(G.nx - 1, Math.floor((Math.max(_cgA.x, _cgB.x) - G.x0) / CAM_CELL));
  const j0 = Math.max(0, Math.floor((Math.min(_cgA.z, _cgB.z) - G.z0) / CAM_CELL)), j1 = Math.min(G.nz - 1, Math.floor((Math.max(_cgA.z, _cgB.z) - G.z0) / CAM_CELL));
  if (i0 > i1 || j0 > j1) return;
  // 11/28 K675 Sanae：見た面の印（seen）は形ごとに持たず、一つを使い回す（線は一本ずつ調べるので重ならない）。稲葉山は山を登るほど升の形が増え、印だけで約2MB 抱えていた
  if (CG_SEEN.length < G.triN) { CG_SEEN = new Uint32Array(Math.max(G.triN, CG_SEEN.length * 2)); CG_STAMP = 0; }
  if (++CG_STAMP >= 0xffffffff) { CG_SEEN.fill(0); CG_STAMP = 1; }
  const seen = CG_SEEN, stamp = CG_STAMP;
  const { pos, vi, start, list } = G;
  // 直に読める形（Float32 の三つ組・束ねていない・正規化なし）だけ速い道を使う。それ以外は three の道のまま。
  const parr = pos.array, iarr = G.iarr, is = pos.itemSize;
  // 位置の配列が同じ長さの Float32 に替わった時（static_batch.js の sharePositions：束の同じ値の取り分）は、新しい配列を直に読む（遅い道と同じ値を読む）
  if (G.fast === true && !G.q && parr !== G.parr && parr instanceof Float32Array && G.parr && parr.length === G.parr.length) G.parr = parr;
  const fast = G.fast === true && parr === G.parr;
  const ox = _cgRay.origin.x, oy = _cgRay.origin.y, oz = _cgRay.origin.z, rx = _cgRay.direction.x, ry = _cgRay.direction.y, rz = _cgRay.direction.z;
  // K1326 せ：16bit に詰めた城の束の写し（G.q＝囲みの始まりと刻み）は、線を詰めた側の座標へ写して同じ式で解く（線の割合 tt は写しても同じ。当たりの点は元の座標で出す）
  const Q = G.q, qox = Q ? (ox - Q[0]) / Q[3] : ox, qoy = Q ? (oy - Q[1]) / Q[4] : oy, qoz = Q ? (oz - Q[2]) / Q[5] : oz, qrx = Q ? rx / Q[3] : rx, qry = Q ? ry / Q[4] : ry, qrz = Q ? rz / Q[5] : rz;
  // 11/11 重さ：線の外接の四角の升を全部見ず、線が通る升（各行で線が横切る x の幅）だけを調べる（斜めの長い線で升が三〜四分の一）
  const axl = _cgA.x, azl = _cgA.z, dxl = _cgB.x - axl, dzl = _cgB.z - azl;
  for (let j = j0; j <= j1; j++) {
    let ii0 = i0, ii1 = i1;
    if (Math.abs(dzl) > 1e-9 && !globalThis.__camRect) {   // __camRect：比べる時だけ、元の四角の升の道へ戻す
      const zlo = G.z0 + j * CAM_CELL;
      let ta = (zlo - azl) / dzl, tb = (zlo + CAM_CELL - azl) / dzl;
      if (ta > tb) { const sw = ta; ta = tb; tb = sw; }
      ta = Math.max(0, ta - 1e-6); tb = Math.min(1, tb + 1e-6);
      if (ta > tb) continue;
      const xa = axl + dxl * ta, xb = axl + dxl * tb;
      ii0 = Math.max(i0, Math.floor((Math.min(xa, xb) - G.x0) / CAM_CELL));
      ii1 = Math.min(i1, Math.floor((Math.max(xa, xb) - G.x0) / CAM_CELL));
    }
    for (let i = ii0; i <= ii1; i++) {
    const c = j * G.nx + i;
    for (let k = start[c], e = start[c + 1]; k < e; k++) {
      const t = list[k];
      if (seen[t] === stamp) continue;
      seen[t] = stamp;
      if (fast) {
        // 11/11 重さ（iPhone12 の大河内で p.cam が一コマ 68ms＝更新の三割）：三角一枚ごとの fromBufferAttribute と three の intersectTriangle をやめ、
        //   配列から直に読んで同じ式（Möller–Trumbore・両面）を数だけで解く。当たる三角と点は同じ。
        const f0 = G.first + t * 3;
        const vb = G.vb;
        const ia = (vb + (iarr ? iarr[f0] : f0)) * is, ib = (vb + (iarr ? iarr[f0 + 1] : f0 + 1)) * is, id = (vb + (iarr ? iarr[f0 + 2] : f0 + 2)) * is;
        const ax = parr[ia], ay = parr[ia + 1], az = parr[ia + 2];
        const e1x = parr[ib] - ax, e1y = parr[ib + 1] - ay, e1z = parr[ib + 2] - az;
        const e2x = parr[id] - ax, e2y = parr[id + 1] - ay, e2z = parr[id + 2] - az;
        const px = qry * e2z - qrz * e2y, py = qrz * e2x - qrx * e2z, pz = qrx * e2y - qry * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-12 && det < 1e-12) continue;
        const inv = 1 / det;
        const tx = qox - ax, ty = qoy - ay, tz = qoz - az;
        const u = (tx * px + ty * py + tz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
        const v = (qrx * qx + qry * qy + qrz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (tt < 0) continue;
        _cgP.set(ox + rx * tt, oy + ry * tt, oz + rz * tt);
      } else {
        const a = vi(t, 0), b = vi(t, 1), d = vi(t, 2);
        _cgA.fromBufferAttribute(pos, a); _cgB.fromBufferAttribute(pos, b); _cgC.fromBufferAttribute(pos, d);
        if (!_cgRay.intersectTriangle(_cgA, _cgB, _cgC, false, _cgP)) continue;
      }
      const point = _cgWorld.copy(_cgP).applyMatrix4(mw);
      const distance = ray.ray.origin.distanceTo(point);
      if (distance < ray.near || distance > ray.far) continue;
      let pool = camGridHitPools.get(hits);
      if (!pool) { pool = []; camGridHitPools.set(hits, pool); }
      let hit = pool[hits.length];
      if (!hit) hit = pool[hits.length] = { distance: 0, point: new THREE.Vector3(), object: null, faceIndex: 0 };
      hit.distance = distance; hit.point.copy(point); hit.object = o; hit.faceIndex = t; hit.batchId = batchId;
      hits.push(hit);
    }
    }
  }
}
export function camBlockRaycast(o, ray, hits) {
  if (o.isSprite || o.isPoints || o.isLine) return;   // 板の絵や点は当たりにしない（Sprite は camera が要り例外になる）
  const G = o.isMesh ? camGrid(o) : null;
  if (G === CAM_WAIT) return;
  if (G) { try { camGridRaycast(o, G, ray, hits); } catch { /* 一つの部品の誤りで戦を止めない */ } return; }
  if (o.isBatchedMesh) { const count = hits.length; try { if (camBatchRaycast(o, ray, hits)) return; } catch { hits.length = count; return; } }
  if (!globalThis.__k1640off && camPlain(o, o.geometry)) { const n = hits.length; try { if (camTriRaycast(o, o.geometry, o.matrixWorld, ray, hits)) return; } catch { hits.length = n; return; } }
  const mat = o.material;
  const count = hits.length;
  o.material = CAM_BLOCK_MAT;
  try { if (o.isInstancedMesh) camInstRaycast(o, ray, hits); else o.raycast(ray, hits); }
  catch { hits.length = count; } // 一つの部品の判定失敗で戦を止めず、ほかの壁の当たりは残す。
  finally { o.material = mat; }
}
// 12/26 クラウド K1640（重さ・本能寺 40〜100秒の作り捨ての約二割）：升を作らない小さい形（400面未満）と並べた形は three の Mesh.raycast に落ち、
//   一枚ごとに頂点を読み直して入れ物を作り、当たるたびに点・uv・法線の入れ物を作っていた。three r160 と同じ順の同じ式（両面）を数だけで解く。
//   当たる三角・順・距離・点は同じ（読むのは distance・point・object だけ）。骨・変形・束・ふつうでない頂点の並びは前の道のまま。?k1640=0 で前
if (typeof location !== 'undefined' && /[?&]k1640=0(&|$)/.test(location.search)) globalThis.__k1640off = true;
const _ctRay = new THREE.Ray(), _ctInv = new THREE.Matrix4(), _ctSph = new THREE.Sphere(), _ctP = new THREE.Vector3();
function camPlain(o, gm) {
  if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || o.isInstancedMesh || o.raycast !== THREE.Mesh.prototype.raycast) return false;   // 並べた形は camInstScan が一つずつ呼ぶ
  const p = gm.attributes?.position;
  return !!p && !p.isInterleavedBufferAttribute && !p.normalized && p.itemSize === 3 && !gm.morphAttributes?.position;
}
function camTriRaycast(o, gm, mw, ray, hits) {
  if (gm.boundingSphere === null) gm.computeBoundingSphere();
  _ctSph.copy(gm.boundingSphere).applyMatrix4(mw);
  _ctRay.copy(ray.ray).recast(ray.near);
  if (_ctSph.containsPoint(_ctRay.origin) === false) {
    if (_ctRay.intersectSphere(_ctSph, _ctP) === null) return true;
    if (_ctRay.origin.distanceToSquared(_ctP) > (ray.far - ray.near) ** 2) return true;
  }
  _ctInv.copy(mw).invert();
  _ctRay.copy(ray.ray).applyMatrix4(_ctInv);
  if (gm.boundingBox !== null && _ctRay.intersectsBox(gm.boundingBox) === false) return true;
  const pos = gm.attributes.position, a = pos.array, index = gm.index, iarr = index ? index.array : null, dr = gm.drawRange;
  if (!(a instanceof Float32Array)) return false;   // 配列を読むのは球と箱を通った後だけ（three と同じ順＝手放した配列を遠い物で読み戻さない）
  const start = Math.max(0, dr.start), end = Math.min(index ? index.count : pos.count, dr.start + dr.count);
  const ox = _ctRay.origin.x, oy = _ctRay.origin.y, oz = _ctRay.origin.z, dx = _ctRay.direction.x, dy = _ctRay.direction.y, dz = _ctRay.direction.z;
  const m = mw.elements, W = ray.ray.origin;
  for (let i = start; i < end; i += 3) {
    const ia = (iarr ? iarr[i] : i) * 3, ib = (iarr ? iarr[i + 1] : i + 1) * 3, ic = (iarr ? iarr[i + 2] : i + 2) * 3;
    const ax = a[ia], ay = a[ia + 1], az = a[ia + 2];
    const e1x = a[ib] - ax, e1y = a[ib + 1] - ay, e1z = a[ib + 2] - az;
    const e2x = a[ic] - ax, e2y = a[ic + 1] - ay, e2z = a[ic + 2] - az;
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    let DdN = dx * nx + dy * ny + dz * nz, sign;
    if (DdN > 0) sign = 1; else if (DdN < 0) { sign = -1; DdN = -DdN; } else continue;
    const qx = ox - ax, qy = oy - ay, qz = oz - az;
    const b1 = sign * (dx * (qy * e2z - qz * e2y) + dy * (qz * e2x - qx * e2z) + dz * (qx * e2y - qy * e2x));
    if (b1 < 0) continue;
    const b2 = sign * (dx * (e1y * qz - e1z * qy) + dy * (e1z * qx - e1x * qz) + dz * (e1x * qy - e1y * qx));
    if (b2 < 0 || b1 + b2 > DdN) continue;
    const QdN = -sign * (qx * nx + qy * ny + qz * nz);
    if (QdN < 0) continue;
    const t = QdN / DdN;
    const lx = dx * t + ox, ly = dy * t + oy, lz = dz * t + oz;
    const w = 1 / (m[3] * lx + m[7] * ly + m[11] * lz + m[15]);
    const px = (m[0] * lx + m[4] * ly + m[8] * lz + m[12]) * w, py = (m[1] * lx + m[5] * ly + m[9] * lz + m[13]) * w, pz = (m[2] * lx + m[6] * ly + m[10] * lz + m[14]) * w;
    const rx = W.x - px, ry = W.y - py, rz = W.z - pz, distance = Math.sqrt(rx * rx + ry * ry + rz * rz);
    if (distance < ray.near || distance > ray.far) continue;
    let pool = camGridHitPools.get(hits);
    if (!pool) { pool = []; camGridHitPools.set(hits, pool); }
    let hit = pool[hits.length];
    if (!hit) hit = pool[hits.length] = { distance: 0, point: new THREE.Vector3(), object: null, faceIndex: 0 };
    hit.distance = distance; hit.point.set(px, py, pz); hit.object = o; hit.faceIndex = Math.floor(i / 3); hit.batchId = undefined; hit.instanceId = undefined;
    hits.push(hit);
  }
  return true;
}
// 12/01 K738 stall_kick 係 Mac（鳥取 alloc_prof：camBlockRaycast が InstancedMesh で three の InstancedMesh.raycast に落ち、
//   全部の写しを毎コマ multiplyMatrices＋Mesh.raycast＝30コマで raycast 6.7MB・multiplyMatrices 6.9MB）：
//   three と同じ手（写しの行列×全体の行列→Mesh.raycast→instanceId と object を付けて足す）を、写しの当たりの球が線から外れる写しだけ飛ばして回す。
//   先の球は three の球（形の球×写しの縮尺×全体の縮尺）を一分大きくした物で、線の始まりより後ろの近さだけを見るので、three が当てる写しは必ず残る（同じ順・同じ答え）
const _ciL = new THREE.Matrix4(), _ciW = new THREE.Matrix4(), _ciS = new THREE.Sphere(), _ciMesh = new THREE.Mesh(), _ciHits = [];
function camInstRaycast(o, ray, hits) {
  const gm = o.geometry;
  if (o.material === undefined) return;
  if (o.boundingSphere === null) o.computeBoundingSphere();
  _ciS.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);
  if (ray.ray.intersectsSphere(_ciS) === false) return;
  if (gm.boundingSphere === null) gm.computeBoundingSphere();
  _ciMesh.geometry = gm; _ciMesh.material = o.material;
  const R = ray.ray, bs = gm.boundingSphere;
  camInstScan(o, o.matrixWorld.elements, o.instanceMatrix.array, o.count, R.origin.x, R.origin.y, R.origin.z, R.direction.x, R.direction.y, R.direction.z,
    bs.center.x, bs.center.y, bs.center.z, bs.radius, ray, hits);
}
function camInstScan(o, w, a, n, ox, oy, oz, dx, dy, dz, cx, cy, cz, r0, ray, hits) {
  const sw = Math.sqrt(Math.max(w[0] * w[0] + w[1] * w[1] + w[2] * w[2], w[4] * w[4] + w[5] * w[5] + w[6] * w[6], w[8] * w[8] + w[9] * w[9] + w[10] * w[10]));
  const dd = dx * dx + dy * dy + dz * dz || 1;
  const plain = !globalThis.__k1640off && camPlain(_ciMesh, _ciMesh.geometry) ? _ciMesh.geometry : null;
  for (let id = 0; id < n; id++) {
    const k = id * 16;
    const lx = a[k] * cx + a[k + 4] * cy + a[k + 8] * cz + a[k + 12], ly = a[k + 1] * cx + a[k + 5] * cy + a[k + 9] * cz + a[k + 13], lz = a[k + 2] * cx + a[k + 6] * cy + a[k + 10] * cz + a[k + 14];
    const vx = w[0] * lx + w[4] * ly + w[8] * lz + w[12] - ox, vy = w[1] * lx + w[5] * ly + w[9] * lz + w[13] - oy, vz = w[2] * lx + w[6] * ly + w[10] * lz + w[14] - oz;
    const si = Math.sqrt(Math.max(a[k] * a[k] + a[k + 1] * a[k + 1] + a[k + 2] * a[k + 2], a[k + 4] * a[k + 4] + a[k + 5] * a[k + 5] + a[k + 6] * a[k + 6], a[k + 8] * a[k + 8] + a[k + 9] * a[k + 9] + a[k + 10] * a[k + 10]));
    const rr = r0 * si * sw * 1.01 + 0.01;
    let t = (vx * dx + vy * dy + vz * dz) / dd; if (t < 0) t = 0;
    const qx = vx - dx * t, qy = vy - dy * t, qz = vz - dz * t;
    if (qx * qx + qy * qy + qz * qz > rr * rr) continue;
    o.getMatrixAt(id, _ciL);
    _ciW.multiplyMatrices(o.matrixWorld, _ciL);
    _ciMesh.matrixWorld = _ciW;
    if (plain) { const n0 = hits.length; if (camTriRaycast(o, plain, _ciW, ray, hits)) { for (let i = n0; i < hits.length; i++) hits[i].instanceId = id; continue; } }
    _ciMesh.raycast(ray, _ciHits);
    for (let i = 0; i < _ciHits.length; i++) { const h = _ciHits[i]; h.instanceId = id; h.object = o; hits.push(h); }
    _ciHits.length = 0;
  }
}

// 地形は建物の当たり判定に入らない。自分から順に高さを調べ、最初の斜面より手前へ寄せる。
// 数と間隔に上限を設け、数値だけで計算する（毎コマ入れ物を作らない）。
export function cameraGroundAt(W, x, z) {
  // 歩く高さの補間より、実際に描く斜面が高い場所も拾う。
  return Math.max(W.heightAt(x, z), drawGroundAt(W, x, z));
}
// カメラのまわり六方（0.9m）の地面が、目の高さより下にあるか
export function terrainSideClear(W, x, y, z) {
  for (let a = 0; a < 6; a++) {
    const ang = a * 1.0472;
    if (cameraGroundAt(W, x + Math.sin(ang) * 0.9, z + Math.cos(ang) * 0.9) > y - 0.2) return false;
  }
  return true;
}
export function terrainCameraClamp(W, from, to, lift = false) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const len = Math.hypot(dx, dz), n = Math.max(2, Math.min(32, Math.ceil(len / 0.5)));
  let safe = 0;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (from.y + dy * t >= cameraGroundAt(W, from.x + dx * t, from.z + dz * t) + 0.65) { safe = t; continue; }
    let lo = safe, hi = t;
    for (let j = 0; j < 4; j++) {
      const m = (lo + hi) * 0.5;
      if (from.y + dy * m >= cameraGroundAt(W, from.x + dx * m, from.z + dz * m) + 0.65) lo = m;
      else hi = m;
    }
    const k = Math.max(0, lo - 0.25 / Math.max(len, 0.25));
    // すぐ後ろが切岸なら、肩越しの距離を残して上から見る。建物の判定より先だけ行う。
    // K365 クラウド36（木ノ芽峠の描かずの見張り：馬で急な下り坂を降りると、後ろの山肌を越す高さが一m 先の差の六倍に
    //   なり、カメラが本人の真上十二m から見下ろした）。持ち上げは頭の上三・五m まで。越せない時は本人へ寄せる（近すぎる時だけ三・五m で止める）
    let lifted = false;
    if (lift && len > 1.4 && len * k < 1.4) {
      const q = 1.4 / len;
      let y = from.y + dy * q;
      for (let j = 1; j <= 6; j++) {
        const m = j / 6;
        const h = cameraGroundAt(W, from.x + dx * q * m, from.z + dz * q * m) + 0.8;
        y = Math.max(y, from.y + (h - from.y) / m);
      }
      if (y <= from.y + 3.5 || len * k < 0.6) { to.set(from.x + dx * q, Math.min(y, from.y + 3.5), from.z + dz * q); lifted = true; }
    }
    if (!lifted) to.set(from.x + dx * k, from.y + dy * k, from.z + dz * k);
    to.y = Math.max(to.y, cameraGroundAt(W, to.x, to.z) + 0.65);
    return true;
  }
  return false;
}

// 味方を透かす材質：なめらかな半透明を共有する。
const DITHER_A = [0.55, 0.68, 0.82];   // 11/8 critic60（九6・志賀 48）：目の前の味方の上半身を薄くしすぎて脚と草鞋だけに見えた。半分より濃く残す
const ditherCache = new WeakMap();
function ditherMat(m, lv, cut = null) {
  if (m.userData.dither != null) return m;
  let a = ditherCache.get(m);
  if (!a) { a = new Map(); ditherCache.set(m, a); }
  const key = lv + '|' + cut;
  if (!a.has(key)) {
    const f = cloneWaterMaterial(m);
    // 点描（alphaHash）は低い解像度でテレビの砂嵐のように見えるので、なめらかな半透明で透かす
    f.alphaHash = false; f.transparent = true; f.depthWrite = false; f.opacity = m.opacity * DITHER_A[lv];
    // K626②：両面の透けは three が裏・表の二度描きにし、最初のコマで裏と表の描き方を二つ組む（後で battle.js の
    //   singlePassOne が dither の材質を一度描きへ直すので、三つめも組む）。初めから一度描きにして、着く見た目のまま組む数を減らす
    f.forceSinglePass = true;
    // 布の抜き判定も薄さに合わせ、透かした旗が丸ごと消えないようにする。
    f.alphaTest = m.alphaTest * DITHER_A[lv];
    if (cut === 'horo') {
      // 母衣を胴とまとめた形でも、絵の布の区画だけ描かない。具足・顔・脚は濃く残す。
      f.transparent = m.transparent; f.depthWrite = m.depthWrite; f.opacity = m.opacity;
      f.onBeforeCompile = (sh, renderer) => {
        m.onBeforeCompile(sh, renderer);
        sh.vertexShader = 'varying vec2 vAllyHoroUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAllyHoroUv = uv;');
        sh.fragmentShader = 'varying vec2 vAllyHoroUv;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `
          #include <alphatest_fragment>
          if (vAllyHoroUv.x >= 0.75 && vAllyHoroUv.x <= 0.875 && vAllyHoroUv.y >= 0.0 && vAllyHoroUv.y <= 0.25) discard;`);
      };
      f.customProgramCacheKey = () => m.customProgramCacheKey() + '|allyHoro';
    } else if (cut == null) {
      f.onBeforeCompile = m.onBeforeCompile; f.customProgramCacheKey = m.customProgramCacheKey;
    } else {
      f.opacity = m.opacity;
      // 骨で曲げる前の高さを使うので、姿勢や体格が変わっても脚は透けない。
      // 薄さと切る高さは uniform で渡す（値を絵の仕組みに書き込むと、人ごと・高さごとに戦の途中で新しく作り、そのたび数十 ms 固まる）
      const uA = { value: new THREE.Vector3(DITHER_A[lv], cut, cut + Math.abs(cut) * 0.08 + 0.001) };
      f.onBeforeCompile = (sh, renderer) => {
        m.onBeforeCompile(sh, renderer);
        sh.uniforms.uAllyCut = uA;
        sh.vertexShader = 'varying float vAllyHeight;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAllyHeight = position.y;');
        sh.fragmentShader = 'varying float vAllyHeight;\nuniform vec3 uAllyCut;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `
          #include <alphatest_fragment>
          diffuseColor.a *= mix(1.0, uAllyCut.x, smoothstep(uAllyCut.y, uAllyCut.z, vAllyHeight));`);
      };
      f.customProgramCacheKey = () => m.customProgramCacheKey() + '|allyUpper';
    }
    Object.assign(f.userData, m.userData, { dither: lv });
    a.set(key, f);
  }
  return a.get(key);
}

const BODY_LOOK = [
  { armor: 0xa27b50, lace: 0x6b5a3a, sode: false },
  { armor: 0x1d1d1f, lace: 0x5a4630, sode: true },
  { armor: 0x1d1d1f, lace: 0xa8321f, sode: true },
];

// 装備から見た目を決める（戦場・武具屋のプレビューで共通）
// 兜の格（段が上がるほど立派に。装備の兜より下にはしない）
const HAT_ORDER = ['hachimaki', 'jingasa', 'jingasa_n', 'kabuto', 'kabuto_m', 'kabuto_f', 'kabuto_b', 'kabuto_w', 'kabuto_s', 'kabuto_g', 'kabuto_t'];

// 位の段（merit.js の TEGARA_LADDER・state.js の LADDER：雑兵・足軽・足軽大将・侍大将・武将・大名）ごとの装い（kaito 11/6 BW「兵の型＝位」）
//   見た目だけ。守り・威力・間合いは武具屋の品（ITEMS）のまま変えない。戦に出る兵の型（units.js）も同じ六つの姿。
//   主人公の甲冑は黒漆が基本（kaito 11/2 夜 U・11/3 AV「色がばらばらで祭りのよう」）。位は兜の前立と金の縁・馬印で分ける。
//   lq：御貸具足の漆（陣笠と桶側胴を同じ一色）。real：本物の当世具足。武将から 9月末の侍大将の甲冑（hero9）。
const GEAR = [
  { hat: 'hachimaki', lq: 0x2a241e, kote: 0, tier: 0, dirt: 0.85, hachi: 0xbfb59c },                // 雑兵：鉢巻・粗末な御貸具足・素槍
  { hat: 'jingasa', lq: 0x1c1916, kote: 3, tier: 0, dirt: 0.7 },                                    // 足軽：黒漆の陣笠と桶側胴。11/8 critic60 忍（四3・九6）：素の肌色の腕に見えた。御貸具足の籠手を両の腕に
  { hat: 'kabuto', armor: 0x1d1d1f, lace: 0x1c1a19, kote: 3, tier: 1, dirt: 0.5, saya: 1 },         // 足軽大将：丸い兜（頭形）・侍の当世具足・腰の刀
  { hat: 'kabuto_m', armor: 0x1d1d1f, lace: 0x1c1a19, tier: 2, dirt: 0.4, sode: 1, real: 1, menpo: 0x1c1a18, flagScale: 1.5, left: 'saihai' },   // 侍大将：前立の兜・立派な当世具足・袖・采配
  { hat: 'kabuto_f', armor: 0x1a1515, lace: 0x2b221d, tier: 3, dirt: 0.3, sode: 1, real: 1, menpo: 0x1c1a18, flagScale: 1.6, left: 'gunbai', spear: 'omi' },   // 武将：9月の甲冑・軍配
  { hat: 'kabuto_s', armor: 0x1c1a1a, lace: 0x1c1a1a, trim: 0xc9a24a, tier: 3, dirt: 0.25, sode: 1, real: 1, menpo: 0x1c1a18, flagScale: 1.6, left: 'gunbai', spear: 'omi', uma: 'fan' },   // 大名：黒糸威・金縁・金扇の馬印
];
// 今の装いの段：試しの段・見本の段があればそれ、無ければ手柄の点の位（点を持たない前の保存は身分から読み替える）
export function gearStep(G, stepOverride) {
  const st = stepOverride ?? (G && G.trialStep);
  if (st != null) { const k = Math.max(0, Math.min(GEAR.length - 1, st)); return { g: k, hi: k }; }
  const g = Math.min(GEAR.length - 1, tegaraStep(tegaraSeed(G || {})));
  return { g, hi: ladderStep(G) };
}

// 装備と段から見た目を決める（戦場・武具屋・出世の道・昇進の場面のプレビューで共通）
// K608 ⑤（kaito 11/22「いいよ」）：問屋・出陣の前の支度で自分で選んだ胴・兜（G.wearPick）がある時だけ、本人の姿をその品にする。
//   選んでいない時・既定に戻した時は今まで通り 9月の甲冑（hero9）。胴と兜の作りは item_shots.js の itemLook（甲冑の係）と同じ。
function shopWear(G, L) {
  const pk = G && G.wearPick; if (!pk || !(pk.body || pk.hat) || !G.equip) return L;
  const bodyIt = ITEMS[G.equip.body], hatIt = ITEMS[G.equip.hat];
  const o = { ...L, hero9: 0, shu: 0, keb: 0, real: 0, menpo: 0 };
  const b = bodyIt ? bodyIt.look : 0;
  if (b === 1) Object.assign(o, { tier: 1, armor: 0x1d1d1f, lacquer: undefined, lace: 0x5a4630, doStyle: 'sugake', sode: true });
  else if (b === 2) Object.assign(o, { tier: 1, armor: 0x1d1d1f, lacquer: undefined, lace: 0xa8321f, doStyle: 'okegawa', sode: true });
  else Object.assign(o, { tier: 0, armor: 0x6b4a2c, lacquer: 0x6b4a2c, lace: 0x4a3a2a, sode: false, doStyle: undefined, oldGood: 1 });
  const hat = hatIt ? hatIt.look : 'jingasa';
  o.hat = hat;
  if (String(hat).startsWith('kabuto')) Object.assign(o, { tier: Math.max(1, o.tier), real: 1, lacquer: undefined, oldGood: undefined, armor: b === 0 ? 0x1d1d1f : o.armor, menpo: hat === 'kabuto_m' ? 0x1c1a18 : 0 });
  else { const c = hat === 'jingasa_n' ? 0x16130f : 0x6a5838; o.hatColor = c; if (b === 0) Object.assign(o, { lacquer: c, armor: c }); }
  return o;
}
// opt.rankDress（K685・kaito 11/25「最初このくそからスタートする」）：ホームと出世の道の見本だけ、雑兵・足軽の段は身分どおりの姿
//   （陣笠・御貸具足の桶側胴・籠手。足軽の群れと同じ loanSimple の作り）。戦の中も同じ（K1828 kaito 12/29「この時点では足軽であるべき」）。足軽大将から K155 の 9月の甲冑。?k1828=0 で前
// ?f95haori=1：陣羽織の品（cosmetics.js の coat）を着けている印を姿に添える（units.js が品の色を残す）
const f95Coat = (L) => { if (F95HAORI && worn('coat') && L.haori) L.f95coat = 1; return L; };
export function playerLook(G, stepOverride, opt) {
  const { g } = gearStep(G, stepOverride);
  const lowRank = (K1828 || !!(opt && opt.rankDress)) && g <= 1 && !worn('crest') && !worn('armor');   // 12/06 kaito「これどうにかして」：前立て・具足の品を着けた時は陣笠の体に箱の兜が乗って崩れた。戦の中と同じ甲冑で見せる
  const R = GEAR[g];
  const bl = BODY_LOOK[ITEMS[G.equip.body].look];
  const wItem = ITEMS[G.equip.weapon];
  // 武具屋で買った物が位の物より良ければ、それを着る（兜は格の高い方、胴は自前の胴を位の漆より先に）
  const eqHat = ITEMS[G.equip.hat].look;
  //   雑兵は、はじめの陣笠（hat0）のままなら鉢巻
  const hat = HAT_ORDER.indexOf(R.hat) > HAT_ORDER.indexOf(eqHat) || (R.hat === 'hachimaki' && G.equip.hat === 'hat0') ? R.hat : eqHat;
  const ownBody = ITEMS[G.equip.body].look >= 1 && !R.real;
  const lq = R.lq != null && !ownBody ? R.lq : null;
  const real = R.real || (hat.startsWith('kabuto') && (ownBody || g >= 2)) ? 1 : 0;
  // 見た目の品（cosmetics.js）を最後に重ねる
  return f95Coat(kabutoLook(dressLook(shopWear(G, {
    armor: lq ?? (ownBody ? bl.armor : R.armor ?? bl.armor), lace: ownBody ? bl.lace : R.lace ?? bl.lace, trim: R.trim ?? 0,
    sode: !!R.sode || (ownBody && bl.sode && g >= 1), hat, kote: R.kote,
    // 御貸具足の簡素な胴（humans_armor.js の loanSimple）。陣笠と胴は同じ漆
    lacquer: lq ?? undefined,
    // 本人だけは身分によらず、少し高い無地の金旗を背負う。侍から大きな指物
    flag: 'player_gold', pole: true, flagScale: R.flagScale || 1.25, flagShape: 0,
    hatColor: lq ?? 0x6a2c1e,
    cloth: 0x43392f,   // 鎧下は茶（味方に藍・紺を使わない。kaito 10/28 夜）
    uma: R.uma || null, hachi: hat === 'hachimaki' ? R.hachi : undefined,
    weapon: 'spear', weaponExtra: wItem.reach || 0, spearLook: R.spear || 'su',
    haori: R.haori || (G.equip.coat ? 0x8e2f1f : 0),
    saya: G.owned.includes('katana') || !!R.saya || g >= 3, menpo: g >= 4 ? 0x7a1c14 : R.menpo || (G.equip.hat === 'hat3' ? 0x1c1a18 : 0),
    horo: 0,
    left: R.left || null,
    // 身分の格（本人の顔、胴と陣笠の家紋、汚れ。出世するほど身綺麗に）
    tier: R.tier, face: 'player', mon: scenario().mon, dirt: R.dirt,
    menpoStyle: g >= 4 ? 'hanbo' : 'full',
    real,
    // 武将から上は、9/29 の侍大将の胴丸と動き（kaito 10/31。humans_runtime・humans_armor・humans_mocap が見る）
    hero9: g >= 4 ? 1 : 0,
    ...(F95HERO || F95HAORI || K1828 ? { f95g: g } : {}),   // K1226d（?f95hero=1）：位の段を姿に添える（humans_runtime.js が本人の 3D の形を選ぶ）
    // 侍大将・部将の本人は、胴・袖・草摺の札を朱漆に塗り黒茶の威糸で締める（kaito 11/1『赤い侍大将の甲冑』。humans_armor.js heroMaterial0929）
    shu: R.shu || 0, keb: R.keb || 0,
    // 兜の鉢の漆（徒士は錆地の頭形、侍から黒漆。11/2 伝来の当世具足の兜に寄せる。見た目の品があればそれが先）
    //   面頬は侍大将から朱漆（スキャンの面頬の地の色。黒に塗ると顔の前の黒い塊に見えた）
    kbLac: ['', '', 'sabi', 'kuro', 'kuro', 'kuro'][g] || undefined,
    // 鉢の形（11/2 伝来の兜の位の違い）：徒士は頭形、侍は桃形、侍大将から六十二間の筋兜（humans_armor.js kbBowlGeo）
    kbBowl: ['', '', 'zunari', 'suji', 'suji', 'suji'][g] || undefined,
    // 本人の甲冑は、どの段・どの戦でも 9/29「侍大将で出陣」の胴丸（黒漆に朱の威糸・人形の兜と面頬ごと。docs/hero_armor_1031 の before_0929）
    //   kaito 10/31・11/6 BV「主人公は9月の甲冑（前から言っている。どの戦でも）」。前は足軽〜侍の段が御貸具足・当世具足のスキャンになっていた
    ...(lowRank ? {
      real: 0, hero9: 0, hat: K1834 && g === 0 ? 'hachimaki' : 'jingasa', hachi: K1834 && g === 0 ? 0xd8d0bc : undefined,   /* K1836：雑兵は笠なし・白い鉢巻 */ armor: 0x1c1916, lacquer: 0x1c1916, hatColor: 0x1c1916, lace: 0x4a3a2a,
      sode: false, kote: 3, menpo: 0, haori: 0, tier: 0, kbLac: undefined, kbBowl: undefined, shu: 0, keb: 0, saya: true, spearLook: 'su',
    } : {
      real: 1, hero9: 1, hat: g >= 5 ? hat : 'kabuto_f', armor: 0x1a1515, lace: 0xb8342a, sode: true, menpo: 0x1c1a18, menpoStyle: 'hanbo',
      tier: Math.max(3, R.tier), lacquer: undefined, kbLac: undefined, kbBowl: undefined, shu: 0, saya: true,
    }),
  })), g, G));   // K1840：大名が自分で作った兜（kabuto_jisaku.js）
}
// 足軽大将の当世具足（units.js の本人の ashiTaisho と同じ作り）。ホームの右の姿・出世の道の見本（preview.js）も戦の中と同じ姿にする
//   前はホームだけ具足の作り（kacchu）が無く、作り物の金の鍬形と面頬が付いていた（11/3）
function ashiTaishoKacchu(mon) {
  const at = { bowl: 'zunari', crest: 'none', doStyle: 'okegawa', armor: 0x1c1a18, helm: 0x161412, lace: 0x2a2724, odo: 0x2a2724, menpo: 0, menpoStyle: 'hanbo', haori: 0, mon,
    hat: 'kabuto', hatFix: 1, lac: 'kuro', fuki: 'kuro', helmetCord: 1, helmetRope: 0xb09a72, munaitaGold: 2, ref: '', generic: 1 };
  return { ...at, kacchu: at };
}
// 今の姿が足軽大将の段か（出世の道の見本の段、または今の身分の名）
const ashiTaishoStep = (G, st) => (st ?? G?.trialStep) != null ? (st ?? G.trialStep) === 2 : !!G && rankLabel(G) === '足軽大将';

// 段ごとの馬の拵え。kind は毛色の名（栗毛・鹿毛・黒鹿毛。鹿毛の類は脚先と鬣が黒い）
// 本人の馬だけに使う。見た目の品の毛色を着ていれば、段の白馬よりそれを先にする
export function horseStyle(step, coat, kind) {
  const wk = wornHorseKind();
  const W = wk && coatOf(wk);
  if (W) return { ...baseHorseStyle(step, W.coat, wk), coat: W.coat, mane: W.mane, points: W.points };
  return baseHorseStyle(step, coat, kind);
}
function baseHorseStyle(step, coat, kind) {
  // 出世の道の六段（雑兵・足軽・足軽大将・侍大将・武将・大名）を、前の十段の拵えの段へ（武将は部将、大名は城主の拵え）
  step = [0, 0, 2, 3, 4, 6][step] ?? step;
  const C = kind ? coatOf(kind) : null;
  const bay = C ? C.points > 0 : coat === 0x6e4220 || coat === 0x2a1d14;
  return {
    coat: step >= 7 ? 0xd9d4c6 : coat ?? (step >= 5 ? 0x2a1d14 : 0x5a3a24),
    mane: step >= 7 ? 0xbdb6a6 : bay ? 0x100c0a : 0x3a2214,
    points: step >= 7 ? 0 : bay ? 1 : 0,
    // 9/29 の馬の拵え（黒い鞍・朱の紐・紺の房。kaito 11/3「馬も9月に乗ってた馬を使おう」）
    tack: step >= 6 ? 0xc9a24a : step >= 3 ? 0xb8342a : 0x6a2a1c,
    saddle: step >= 6 ? 0x2a1a10 : 0x1a1512,
    rim: step >= 6 ? 0xc9a24a : 0,
    cushion: step >= 4 ? 0x7a1a14 : 0x2a2c3a,
    aori: step >= 3 ? 0x3a2a1c : 0x4a3a26,
    // 房：足軽大将は紺、侍大将から朱、上は金
    tassels: step >= 6 ? 0xc9a24a : step >= 4 ? 0xb8342a : 0x1f2a4a,
    big: step >= 5 ? 1 : 0,
    armor: step >= 9 ? 0xc9a24a : step >= 8 ? 0x8a6a1e : 0,
  };
}

export const ORDER_NAME = {
  follow: 'ついて来い', hold: '待て', attack: '突撃', retreat: '退け', focus: '敵を狙え', move: '前進', yari: '槍衾', flee: '潰走',
  face: '向き直れ', gather: '集まれ', gate: '門を破れ', path: '前進', assault: '門を破れ',
};
export const FORM_NAME = { line: '横隊', column: '縦陣', loose: '散開', yari: '槍衾', ring: '方円', gyorin: '突撃' };
// 組の隊の種類（号令先の切り替えの順）と名前
export const GROUP_KINDS = ['spear', 'gun', 'bow', 'cavalry'];
export const GROUP_NAME = { all: '全隊', spear: '槍隊', gun: '鉄砲隊', bow: '弓隊', cavalry: '騎馬隊' };
// 号令の輪（上から時計回り）
export const RADIAL = [
  { id: 'attack', label: '突撃' }, { id: 'focus', label: '敵を狙え' }, { id: 'hold', label: '待て' }, { id: 'yari', label: '槍衾', min: 2 },
  { id: 'retreat', label: '退け' }, { id: 'move', label: '前進', min: 2 }, { id: 'follow', label: 'ついて来い' }, { id: 'rally', label: '', min: 99 },   // 鼓舞は無くした（kaito 10/23 稲生 55）。輪の八つの場所だけ残す
];

// 号令の輪の四つ目（右下）は、選んだ隊に弓・鉄砲がいれば射撃の号令にする（syncRadial）
export const YARI_ITEM = RADIAL[3];
export const FIRE_ITEM = { id: 'fire', label: '放て／やめ', min: 1 };
// 指の端末（携帯）は、号令の輪の字を丸の中の二字までに（字で景色を隠さない）
if (isTouch) {
  const SHORT = { attack: '突撃', focus: '狙え', hold: '待て', yari: '槍衾', retreat: '退け', move: '前進', follow: '続け' };
  for (const it of RADIAL) if (SHORT[it.id]) it.label = SHORT[it.id];
  FIRE_ITEM.label = '放て';
}

export const SQUAD_FORMS = [
    { id: 'form_line', label: '横隊に組め', desc: '槍衾で前を守り、鉄砲を横に並べる' },
    { id: 'form_ring', label: '方円に組め', desc: '四方を守る。囲まれても打たれにくい' },
    { id: 'form_gyorin', label: '突撃に組め', desc: '前を狭くして押し切る。斬り込む力が増す' },
];

export function commandList(rank, rt) {
  if (rt) return commandList(Math.max(rank, 2)).filter((c) => cmdAllowed(rt, c.id));   // 段（command_rank.js）で絞る
  const base = [
    { k: '1', q: K('follow'), id: 'follow', label: 'ついて来い', desc: '自分の後ろに付いて動く' },
    { k: '2', q: K('hold'), id: 'hold', label: '待て', desc: 'その場で踏みとどまる' },
    { k: '3', q: K('attack'), id: 'attack', label: '突撃', desc: '近くの敵へ斬り込む' },
    { k: '4', q: K('retreat'), id: 'retreat', label: '退け', desc: '後ろへ下がって立て直す' },
    { k: '5', id: 'focus', label: '敵を狙え', desc: '照準の先の敵を集中して討つ' },
    { k: '0', id: 'gather', label: '集まれ', desc: '散った兵を自分のもとへ集め直す' },
    { id: 'gate', label: '門を破れ', desc: '近くの門・柵・逆茂木へ数人がかりで打ちかかる' },
  ];
  if (rank >= 1) base.push(...SQUAD_FORMS);
  // 鉄砲は一度目で前に並べて構え、二度目で一斉に放つ（弓は射撃の切り替え）
  if (rank >= 1) base.push({ k: '8', id: 'fire', label: '構え／放て', desc: '鉄砲は前に並んで構え、もう一度で一斉に放つ' });
  if (rank >= 1) base.push({ id: 'roll', label: '各組、撃て', desc: '鉄砲・弓が組ごとに、込め終えた者から撃ち続ける' });
  if (rank >= 1) base.push({ id: 'ceasefire', label: '撃ち方やめ', desc: '鉄砲・弓の組を構えから解き、撃つのをやめる' });
  if (rank >= 2) {
    base.push({ k: '6', id: 'move', label: '前進', desc: '照準の先の地点へ進む' });
    base.push({ k: '7', id: 'yari', label: '槍衾', desc: '横一列で槍を揃え正面を固める' });
    base.push({ k: '9', id: 'form', label: '陣形', desc: '横隊→方円→突撃' });
    base.push({ k: '-', id: 'face', label: '向き直れ', desc: '照準の方へ隊の正面を向ける（横を突かれた時）' });
  }
  return base;
}

const QUICK = { KeyZ: 'follow', KeyX: 'hold', KeyC: 'attack', KeyN: 'retreat' };
const QUICK_ENTRIES = Object.entries(QUICK);
// 火縄銃の込め直しにかかる秒（止まっている時）
export const GUN_RELOAD = 4.5;   // 12/04 K553（kaito 11/20「装填をもう少し早く」）6→4.5
// 前：   // 自分の込めの秒（kaito 11/14 K298「玉込めの時間短く」で 12 から詰めた）
// 手当ての布は二枚。形と材質は戦ごとに作り直さない。
const BANDAGE_GEO = new THREE.CylinderGeometry(0.095, 0.095, 0.16, 8);
const BANDAGE_MAT = new THREE.MeshLambertMaterial({ color: 0xc8b99c });
// 11/22 K564（sune の持ち主・mem_cycle MC_LIVE）：開戦二秒後に『|live』の鍵を付けた本人の甲冑の材質は、鍵に元の材質の uuid が入るので戦ごとに新しい program になり、
//   dispose されないまま戦を出ても program が一つずつ残った（川の深さの写し waterMaterial が同じ鍵で使い続けていた）。印を付けた材質と写しを覚え、戦の片付けで返す。
const LIVE_KEY_MATS = new Set();
// 12/15 19 UTC クラウドせ：開戦二秒後の『|live』の組み直しは本人の体（noDefer）なので裏で組めず、そのコマで 45〜53ms 止まっていた（森部 3秒 domaru-h9|near-surface-1|…|live）。
//   開戦0.4秒に同じ材質の写しで同じ鍵の描き方を裏で組み（compileBattleSlice）、二秒後の付け替えは出来た描き方を拾うだけにする。写しは戦の片付けで返す（?k1215lv=0 で前）
const K1215LV = typeof location === 'undefined' || !/[?&]k1215lv=0/.test(location.search);
const LIVE_WARM = new Set();
// 12/23 クラウド F72（K564・?f72leak=1）：本人の体の材質の鍵を『元の鍵＋|live』にする関数を、戦を閉じ込めない外で作る（同じ鍵を返す・本能寺の出入りのヒープの写しで名指しした道）
const f72LiveKey = (key) => () => key() + '|live';
export function releaseLiveKeyMats() { for (const m of LIVE_KEY_MATS) { disposeWaterMaterials(m); m.dispose(); } LIVE_KEY_MATS.clear(); for (const m of LIVE_WARM) m.dispose(); LIVE_WARM.clear(); }

// K1828：その戦の時点の身分の段（見た目だけ。守り・威力・保存の位は変えない）。筋書きの ceil（その戦の後に届く身分の上限）より上の姿にはしない。
//   戦に出ている間は雑兵も足軽の姿（陣笠）。戦が自分で段を決めている時（playerGearStep）はそのまま
export function mibunStep(G, def) {
  if (!K1828 || !def || def.playerGearStep != null || (G && G.trialStep) != null) return def?.playerGearStep;
  const S = scenario(), i = (S.battles || []).findIndex((b) => b && b.id === def.key), c = i < 0 ? null : (S.battles[i].ceil ?? S.ceil?.[i]);
  const cap = c == null ? 99 : c <= 2 ? 1 : c === 3 ? 2 : 99;
  return Math.max(K1834 && i === 0 ? 0 : 1, Math.min(cap, gearStep(G).g));   // K1836：初陣（筋書きの一つ目の戦＝稲生）だけ雑兵の姿のまま。二つ目（桶狭間）からは最低 足軽
}
const KSAKI = !(typeof location !== 'undefined' && /[?&]k2ksaki=0(&|$)/.test(location.search));
export class Player extends PlayerShape {
  constructor(rt, spawn) {
    super();   // 12/16 クラウドせ：k1216_shapes.js の揃った形（?k1216os=0 で前）
    this.rt = rt;
    const G = rt.G;
    this.G = G;
    const army = rt.army;
    this.group = army.addGroup({ team: 0, faction: scenario().faction, noRout: true, order: 'hold', name: 'player' });
    const look = { ...playerLook(G, mibunStep(G, rt.def)), ...(rt.def.playerLook || {}) };   // def.playerLook：その戦だけ本人を名のある武将の姿に（番外 天王寺の真田信繁。b_x15_sanada.js）
    if (rt.def.playerLook?.hat) look.myKb = undefined;   // K1840：その戦だけ名のある武将の姿なら、自分で作った兜はかぶらない
    // 桶狭間・森部で本人の袖と袴を生成りにしていたのは、後ろから白いタイツのように見えた（kaito 11/2 P・Q）。手本どおり茶の鎧下のまま
    //   本人の見分けは背の金の小旗と笠（units.js）
    this.sightHat = look.hat;
    this.u = army.addUnit(this.group, { type: 'player', x: spawn.x, z: spawn.z, heading: spawn.heading || 0, ...look });
    this.u.isPlayer = true;
    this.u.name = G.name;
    this.u.noHead = true;
    this.u.wpnKind = 'spear';
    this.hasKatana = true;   // 武士は誰でも腰に刀を差す（買わなくても持ち替えられる）
    // 槍の拵えは持ち槍で変わる：数打・上質は素槍（一間半）、大身槍は長い穂、長柄は二間半
    {
      const sk = { spear2: 'omi', spear3: 'naga', spear4: 'jumonji' }[G.equip.weapon] || look.spearLook || 'su';
      const sm = weaponMesh('spear', 0, sk);
      if (this.u.wpn && this.u.wpn.parent) this.u.wpn.parent.remove(this.u.wpn);
      this.u.hand.add(sm); this.u.wpn = sm;
    }
    this.spearMesh = this.u.wpn;
    this.slashN = 0;
    if (this.hasKatana) { this.swordMesh = weaponMesh('sword'); katanaReal(this.swordMesh); }   // 12/14 本人の刀は本物の刀の写真の絵（k1214_katana.js）
    // 飛び道具（問屋で買った物）：火縄銃（3）と弓（4）。持ち替えて撃つ・射る
    // どの戦でも槍・刀・鉄砲・弓を持ち替えられる（十五の2・BW。kaito 11/6）。陣で貸す物として最初から持たせる
    this.hasGun = true;
    this.hasBow = true;
    if (this.hasGun) this.gunMesh = weaponMesh('gun');
    this.u.gunRainCover = !!this.gunMesh?.userData.rainCover;
    if (this.hasBow) this.bowMesh = weaponMesh('bow');
    this.gunLoaded = true;     // 戦の始めは込めてある
    this.u.onGunResult = (result) => this.gunResult(result);
    this.gunAmmo = rt.def?.playerGunAmmo ?? 19;         // 込めた一発と、携えた十九発。戦の間は有限（K639 ⑨ 本能寺は def.playerGunAmmo で多く）
    this.bowAmmo = 24;
    this.gunReload = 0;        // 込め直しの進み（0〜1）
    this.aiming = false;
    this.aimK = 0;             // 構えて狙う寄り具合（視野を狭める）
    this.aimHoldT = 0;
    this.gunTrigger = false; this.gunRelease = false;
    this.reloadPose = { t: 0, dur: GUN_RELOAD };
    this.meleePose = { kind: 'thrust', t: 0, dur: 0 };
    this.rangedPose = { ranged: true, bow: false, t: 0, dur: 0, target: null };
    this.rangedGround = { pos: { x: 0, y: 0, z: 0 }, mounted: false };
    this.rangedDir = new THREE.Vector3();
    this.shot = null;          // 火蓋を切ってから放つまで
    this.draw = 0;             // 弓を引き絞った長さ（秒）
    const vit = G.stats.vit - 1;
    this.u.maxHp = this.u.hp = 100 + vit * 10;
    restoreWounds(G, this.u, this.rt.def); this.headSeen = this.u.headWound || 0;   // 前の戦の頭の傷で始めに耳鳴りを出さない
    this.maxSta = 100 + vit * 12;
    this.sta = this.maxSta;
    this.treatmentLeft = 2;
    this.treatmentNext = 0;
    this.treating = false;
    this.treatmentCloth = new THREE.Mesh(BANDAGE_GEO, BANDAGE_MAT);
    this.treatmentCloth.position.y = -0.34;
    this.treatmentCloth.visible = false;
    this.u.armL.add(this.treatmentCloth);
    this.treatmentCheckT = 0;
    this.bleedHelpAt = 0;
    this.treatmentReady = false;
    this.treatmentPoint = { x: 0, z: 0 };
    this.recentHits = [];
    this.def = equipDef(G);
    this.yaw = spawn.heading || 0;
    this.pitch = Number.isFinite(spawn.pitch) ? spawn.pitch : -0.12;   // 12/30 クラウドせ K1756-116：戦の定義の spawn.pitch＝始まりの目線の上下（無ければ今まで通り。後は指で変わる）
    this.weapon = 'spear';
    this.startGun = !!G.lord && !isTouch;   // 信長で遊ぶ時は鉄砲を持って始める。指の端末は戦で持ち替えの丸が無い（touch.js・10/25）ので槍のまま（11/8：木ノ芽峠で鉄砲のまま木戸前で討たれた）
    this.startSword = G.mainArm === 'sword' && !G.lord;   // 武具屋で「刀で戦う」を選んだ時は刀で始める
    this.guard = false;
    this.guardT = 0;           // 構えてからの時間（受け流しの判定）
    this.guardBroken = 0;
    this.counterT = 0;         // 受け流し後の反撃猶予
    this.dodgeT = 0;
    this.iframe = 0;
    this.combo = 0;
    this.comboT = 0;
    this.cd = 0;
    this.buffer = 0;           // 先行入力
    this.pending = null;
    this.rallyCd = 0;
    this.staDelay = 0;
    this.running = false;
    this.vel = { x: 0, z: 0 };
    this.camPos = new THREE.Vector3();
    this.camInit = false;
    // 一人称：fpK は 0（三人称）〜1（一人称）の寄り具合。eyeOff は足もとから目までのずれ（ならした物）
    this.fpK = 0;
    // K1219FP（12/19 kaito 姉川の開戦の写真「カメラが体の中に入り、手前に槍の柄と頭の影だけ」）：開戦から60秒・敵へ寄る流しでも三人称のカメラは本人の四・四m 後ろを外れず、
    //   写真は前の戦で V（一人称）を押したまま覚えた視点で戦が始まった物だった（V は前に退く釦だった）。戦の始まりは必ず三人称（背中から見る）にし、一人称は戦の中で V を押した時だけ。
    //   城下・櫓の上（viewNow）は今のまま。?k1219fp=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1219fp=0(&|$)/.test(location.search)) && S.view === 'first' && !rt?.def?.town) S.view = 'third';
    // 肩越しの近くの味方：入れ物と探索の関数は一度だけ作り、描いた後に戻す。
    this.nearAllyHid = [];
    this.nearAllyMats = [];
    this.nearSpearScales = [];
    this.nearSpearCache = new WeakMap();
    this.nearAllyMatCache = new WeakMap();
    this.nearAllyCam = null;
    this.nearSelfFadePart = (part) => this.nearAllyFadePart(part, false, 0);
    this.nearAllyVisit = (o) => {
      const u = this.u, cam = this.nearAllyCam;
      if (o === u || !o.alive || o.dying || o.isStruct || !o.mesh || !o.mesh.visible) return;
      const dx = o.pos.x - cam.position.x, dz = o.pos.z - cam.position.z;
      const radius = this.rt.def.nearAllyFadeRadius || 2.2;
      // 自分の胴へ向かう視線だけを透かす。隊列・当たり・攻撃は動かさない。
      const sx = u.pos.x - cam.position.x, sz = u.pos.z - cam.position.z;
      const len2 = sx * sx + sz * sz;
      const along = len2 > .01 ? (dx * sx + dz * sz) / len2 : -1;
      const lineY = cam.position.y + (u.pos.y + 1.3 + (u.mounted ? RIDE.y : 0) - cam.position.y) * along;
      const sightWidth = this.rt.def.nearAllySightWidth ?? .85;
      // def.nearAllyPastSelf（鴫野 11/19 クラウド ⑥ 200秒 874×402：本人の一〜三歩先の味方の笠と槍が本人の姿を半ば塞いだ）：味方だけ、本人の少し先まで視線の帯を延ばす。敵は延ばさない（構えを読む）
      const blocksSelf = this.fpK < .5 && along > 0 && along < (o.team === u.team ? this.rt.def.nearAllyPastSelf || 1 : 1) &&
        (dx - sx * along) ** 2 + (dz - sz * along) ** 2 < sightWidth * sightWidth &&
        lineY > o.pos.y + .5 && lineY < o.pos.y + (o.mounted ? RIDE.y : 0) + 2.5;
      // 敵もカメラと自分の間だけ透かす。正面の戦う相手は濃く保つ。
      //   def.keepEnemySeen：敵は一人も隠さない（比叡山 K109③「見えない敵に斬られる」。坂の下から見上げる視線を塞ぐ敵も残す）
      if (o.team !== u.team && (!blocksSelf || this.rt.def.keepEnemySeen)) return;
      // 自分の脇から行き先を覆う味方も、手前の一人だけ描く間避ける。
      // 人数・当たり・攻撃はそのまま。骨の姿と長柄も一緒に戻す。
      const goal = this.nearAllyGoal || this.rt.hud?.outlinedEnemy?.pos || this.rt.guideEnemy?.pos || this.rt.missionGuide?.pos;
      let blocksGoal = false;
      // def.nearAllyGoalReach（鴫野 11/19 クラウド ⑥ 200秒：本人の先で狙う敵と赤い輪を覆う味方の笠がカメラから四歩より遠く、透けなかった）：調べる奥行きを延ばす
      if (o.team === u.team && goal && dx * dx + dz * dz < (this.nearAllyGoal ? this.nearAllyGoalRadius2 : (this.rt.def.nearAllyGoalReach || 4) ** 2)) {
        const gx = goal.x - cam.position.x, gz = goal.z - cam.position.z;
        const gl2 = gx * gx + gz * gz;
        const t = gl2 > .01 ? (dx * gx + dz * gz) / gl2 : -1;
        const gy = cam.position.y + ((goal.y ?? u.pos.y) + 1 - cam.position.y) * t;
        // 森部・桶狭間は胸から頭上の▼まで空け、本人と印を同時に見せる。
        const headY = (this.rt.def.missionStyle === 'raid' || this.rt.def.missionStyle === 'ford') && this.nearFlagEnemy?.alive
          ? cam.position.y + (this.nearFlagEnemy.pos.y + (this.nearFlagEnemy.mounted ? 3.17 : 2.1) - cam.position.y) * t : gy;
        const goalWidth = (this.rt.def.missionStyle === 'lesson' || this.rt.def.missionStyle === 'raid' || this.rt.def.missionStyle === 'ford') && o.mounted ? 1.8 : 1.2;
        blocksGoal = t > 0 && t < (this.nearAllyGoal ? .98 : .85) && (dx - gx * t) ** 2 + (dz - gz * t) ** 2 < goalWidth * goalWidth &&
          Math.max(gy, headY) > o.pos.y + .3 && Math.min(gy, headY) < o.pos.y + (o.mounted ? RIDE.y : 0) + 2.5;
      }
      // 12/18 kaito の姉川の写真（anegawa_wheel_1218.webp）：カメラのすぐ脇（一・七m 内・見る向きから三十七度より外＝画面の左右の端の帯）の味方の足軽は、
      //   画面の左右の下の端で陣笠と体が切れて大きく映った（1m の内だけ避ける K1214 の外）。画面の中ほどには入らない近さなので、描く間だけ避ける。
      //   武将は避けない（kaito 12/07）。当たり・隊列はそのまま行き先を覆う味方の決まり（濃いまま描く）より先に見る（?k1218cam=0 で前）
      //   一人称（kaito の写真は鉄砲を構えた一人称）は、見ている向き（yaw）で奥行きを測る
      if (K1218CAM && !blocksSelf && o.team === u.team && !(o.type === 'busho' || o.general || o.commander || o.named || o.isGeneral) && dx * dx + dz * dz < 2.89 && (this.fpK >= .5 || len2 > 1)) {
        const fp = this.fpK >= .5 || len2 <= 1, sl = Math.sqrt(len2), depth = fp ? dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw) : (dx * sx + dz * sz) / sl;
        if (depth < .8 * Math.sqrt(dx * dx + dz * dz) && Math.abs(o.pos.y + 1.2 + (o.mounted ? RIDE.y : 0) - cam.position.y) < 2.2 && !(f88On() && f88Hold(o, u, cam, dx, dz))) {
          this.hideNearFlag(o.mesh); this.hideNearFlag(o.human?.root); this.hideNearFlag(o.wpn);
          this.hideNearFlag(o.horse); this.hideNearFlag(o.flag); this.hideNearFlag(o.standardFlag);
          return;
        }
      }
      // 12/07 kaito「近づいたら消える・もう2度としないで」（関ヶ原の本陣で家康・井伊が消えた）：武将は行き先を塞いでも隠さない。
      //   ほかの味方も丸ごと隠さず、透かすだけにする。?k823hide=1 で前
      if (blocksGoal && !K823HIDE && (o.type === 'busho' || o.general || o.commander || o.named || o.isGeneral)) blocksGoal = false;
      if (blocksGoal) {
        // 全身を避ける戦では、行き先を塞ぐ味方にも半透明の残像を作らない。
        // 12/15 kaito「近づいたら、槍とか刀とか消える」：体ごと避けるのはカメラが体の中に入る近さ（1m）だけ。それより遠い味方は濃いまま描く（?k1214=0 で前）
        if ((K823HIDE ? this.rt.def.nearAllyWholeOcclusion !== false : this.rt.def.nearAllyWholeOcclusion === true) && !(K1214_GEAR && dx * dx + dz * dz > CAM_LENS_BODY ** 2)) {
          this.hideNearFlag(o.mesh); this.hideNearFlag(o.human?.root); this.hideNearFlag(o.wpn);
          // 11/8 critic60 手取川 十5：騎手だけを避けて馬を残すと、乗り手のいない馬が陣に突っ立って見えた。馬上の者は馬ごと避ける
          if (o.mounted || this.rt.def.missionStyle === 'lesson' || this.rt.def.missionStyle === 'raid' || this.rt.def.missionStyle === 'ford') this.hideNearFlag(o.horse);
          this.hideNearFlag(o.flag); this.hideNearFlag(o.standardFlag);
          return;
        }
        // 12/11 F12（1.11 透ける兵・小谷 60 秒：カメラの 2.7m 前で行き先を覆う味方の荷運びの胴と脚が半透明になり、後ろの兵が体ごしに見えた）：
        //   行き先を覆うだけの味方（本人は隠していない）は、消さず・透かさず、濃いまま描く。視線を割る得物と旗だけ今まで通り避ける。?f12goal=0 で前（体を透かす）
        if (!F12GOAL) { const body = o.human?.root.visible ? o.human.root : o.mesh; body.traverseVisible(this.nearSelfFadePart); }
        // 12/14 kaito「近くに行くと、味方の持ってる槍とかが消える」：行き先を覆う味方の得物は薄めない（体と同じく濃いまま）
        if (!K1214_GEAR) this.fadeNearFlag(o.wpn);
        // 12/15 旗・幟も同じ：本人の間に居るだけでは避けない。布が本当に視線を塞ぐ時は player_view の flagObstructs が避ける（?k1214=0 で前）
        if (!K1214_GEAR) { this.fadeNearFlag(o.flag); this.fadeNearFlag(o.standardFlag); }
        return;
      }
      // カメラと自分の間の奥行き（手前の帯）にいる味方は、視線の脇でも大写しで画面の端をふさぐ（11/3 桶狭間・雑賀・本能寺）。
      //   全60戦で描く間だけ避ける（束ねて描く兵は材質の差し替えが効かないので、視線を塞ぐ時と同じく全身を隠す）。
      //   当たり・隊列・人数はそのまま。敵は残す（構えを読む）。nearFrontSlab: false で止める
      const camD2 = dx * dx + dz * dz, isBusho = o.type === 'busho' || o.general || o.commander || o.named || o.isGeneral;
      // 12/15 kaito（関ヶ原 段1「近づいたら、槍とか刀とか消える」）：手前の帯は 1.8m、視線を塞ぐ味方は 3.2m の内で体ごと（槍・刀・馬ごと）消していた。
      //   体ごと避けるのはカメラが体の中に入る近さ（1m）だけにする。?k1214=0 で前
      const inBody = K1212A1 ? (isBusho ? 1.44 : K1214_GEAR ? CAM_LENS_BODY ** 2 : 3.24) : Infinity;
      if (K1212A1 && blocksSelf && camD2 > (isBusho ? 1.44 : K1214_GEAR ? CAM_LENS_BODY ** 2 : 10.24)) return;
      if (!blocksSelf && this.fpK < .5 && o.team === u.team && len2 > 1 && this.rt.def.nearFrontSlab !== false && camD2 < inBody && !(f88On() && f88Hold(o, u, cam, dx, dz))) {
        const sl = Math.sqrt(len2), depth = (dx * sx + dz * sz) / sl;
        if (depth > -.4 && depth < sl - 1 && Math.abs(o.pos.y + 1.2 + (o.mounted ? RIDE.y : 0) - cam.position.y) < 3) {
          this.hideNearFlag(o.mesh); this.hideNearFlag(o.human?.root); this.hideNearFlag(o.wpn);
          this.hideNearFlag(o.horse); this.hideNearFlag(o.flag); this.hideNearFlag(o.standardFlag);
          return;
        }
      }
      // 指定のある戦では、騎手の高さから外れた視点も馬の胴の高さで拾う。
      const closeHorse = this.rt.def.nearAllyHorseFade && o.mounted && o.horse?.visible
        && Math.abs(o.pos.y + 1.3 - cam.position.y) < 2;
      if (!blocksSelf && (dx * dx + dz * dz > radius * radius
        || (!closeHorse && Math.abs(o.pos.y + 1.5 + (o.mounted ? RIDE.y : 0) - cam.position.y) > 2.4))) return;
      if (blocksSelf) {
        // 指定のある戦では、味方を部位ごとに透かさず、視線を塞ぐ間だけ全身を避ける。
        if (this.rt.def.nearAllyWholeOcclusion !== false) {
          this.hideNearFlag(o.mesh); this.hideNearFlag(o.human?.root); this.hideNearFlag(o.wpn);
          if (o.mounted || this.rt.def.missionStyle === 'lesson' || this.rt.def.missionStyle === 'raid') this.hideNearFlag(o.horse);
          this.hideNearFlag(o.flag); this.hideNearFlag(o.standardFlag);
          return;
        }
        // 頭・胴・手足は同じ濃さで残し、浮いた首や脚に見せない。
        const body = o.human?.root.visible ? o.human.root : o.mesh;
        body.traverseVisible(this.nearSelfFadePart);
        if (!K1214_GEAR) { this.fadeNearFlag(o.flag); this.fadeNearFlag(o.standardFlag); }
        return;
      }
      // 指定した徒歩の戦では全身を濃く残す。目が体に入る時だけ描く間避ける。
      // 顔・兜・胴を別々に透かして、首や具足の内側が浮いて見えるのを防ぐ。
      if (camD2 > inBody) return;
      if (this.rt.def.nearAllySolidBody !== false) {   // 全戦で既定：薄くせず全身を残し、寄りを抑える（kaito 11/3 BG 8）
        const rideHeight = this.rt.def.nearAllyWholeOcclusion && o.mounted ? RIDE.y : 0;
        // K365 クラウド36（越前一向一揆 t10・cloud-27：坂の上のカメラのすぐ下に立つ味方二人の笠が画面いっぱい）：足より二・四m 超の上の
        //   カメラは数えず、笠を真上から大写しにしていた。カメラの横一・六m 内の味方は、笠の上（三・二m）まで全身よけに入れる
        const topY = rideHeight + (dx * dx + dz * dz < 2.56 ? 3.2 : 2.4);
        if (cam.position.y >= o.pos.y - 0.2 && cam.position.y <= o.pos.y + topY) {
          this.hideNearFlag(o.mesh); this.hideNearFlag(o.human?.root); this.hideNearFlag(o.wpn);
          if (o.mounted || this.rt.def.missionStyle === 'lesson' || this.rt.def.missionStyle === 'raid') this.hideNearFlag(o.horse);
          this.hideNearFlag(o.flag); this.hideNearFlag(o.standardFlag);
        }
        return;
      }
      if (closeHorse) o.horse.traverse(this.nearAllyFadePart);
      if (this.rt.def.nearAllyBodyOnly) {
        this.hideNearFlag(o.flag); this.hideNearFlag(o.uma);
        this.hideNearFlag(o.human?.parts?.pole);
      }
      const h = o.human;
      // 本能寺の小袖は頭・手・裾を同じ濃さで透かす。胴の下半分だけ白い塊に残さない。
      if (this.rt.def.nearAllyClothFade && o.look?.honnoCloth) {
        if (h?.root.visible) h.root.traverseVisible(this.nearAllyFadePart);
        else o.mesh.traverseVisible(this.nearAllyFadePart);
        return;
      }
      const body = h?.root.visible ? h.root : o.mesh;
      body.traverseVisible(this.nearAllyFadePart);
    };
    this.nearAllyFadePart = (part, upperOnly = false, fadeLevel = null) => {
      if (F12O.on) return;   // 12/19 F12：透かさない（濃いまま）
      if (!part?.isMesh || !part.material || !part.visible) return;
      let entry = this.nearAllyMatCache.get(part);
      // 先に全身を透かしていても、母衣の布を隠す指定を優先する。
      // 元へ戻す記録は一つのまま、布を隠す材質も部品ごとに使い回す。
      if (entry && part.material === entry.horo) return;
      if (entry && part.material === entry.faded) {
        if (upperOnly === 'horo' && entry.cutKind !== 'horo') {
          const level = Math.max(1, this.rt.def.nearAllyFadeLevel ?? 2);
          if (!entry.horo) entry.horo = Array.isArray(entry.source)
            ? entry.source.map((m) => ditherMat(m, level, 'horo')) : ditherMat(entry.source, level, 'horo');
          part.material = entry.horo;
        }
        return;
      }
      // 姿・装備が替わった時だけ支度する。同じ材質の半透明版は皆で使い回す。
      const level = fadeLevel ?? Math.max(1, this.rt.def.nearAllyFadeLevel ?? 2);
      if (!entry || entry.source !== part.material || entry.cutKind !== upperOnly) {
        const source = part.material;
        let cut = null;
        if (upperOnly === 'horo') cut = 'horo';
        else if (upperOnly) {
          if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
          const box = part.geometry.boundingBox;
          cut = box.min.y + (box.max.y - box.min.y) * 0.55;
        }
        entry = { part, source, cutKind: upperOnly, cut, level, variants: [], faded: Array.isArray(source) ? source.map((m) => ditherMat(m, level, cut)) : ditherMat(source, level, cut) };
        entry.variants[level] = entry.faded;
        this.nearAllyMatCache.set(part, entry);
      }
      // 視線から出入りしても、透かす濃さごとの材質と記録を使い回す。
      if (entry.level !== level) {
        entry.faded = entry.variants[level] || (entry.variants[level] = Array.isArray(entry.source)
          ? entry.source.map((m) => ditherMat(m, level, entry.cut)) : ditherMat(entry.source, level, entry.cut));
        entry.level = level;
      }
      part.material = entry.faded;
      this.nearAllyMats.push(entry);
    };
    this.nearFlagFadePart = (part) => {
      if (!part.isMesh || !part.visible) return;
      // 透かした旗は半透明の白い板に見える（イラスト感）。視線を塞ぐ旗は透かさず、描く間だけ避けて描画後に戻す。
      this.hideNearFlag(part);
    };
    this.eyeOff = null;
    this.bobT = 0;
    // 一人称の時は、描く直前に自分の頭・兜・指物を隠し、描いた後に戻す（影や写真モードには残す）
    //   前に付いた仕掛け（world.js の描く直前の遠景選び）を消さずにつなぐ
    { const ob = rt.scene.onBeforeRender, oa = rt.scene.onAfterRender;
      // 1/02 kaito2 T3：本人へ向け直す手（K1456 keepSelf）は、地面の升・兵・草木を今の視点で選ぶ前にも一度通す。選んだ後に向きだけ変わると、地面が抜けて空の色が透け、家や兵が宙に浮いた
      //   （本能寺 120秒で 2 回・10 コマ・最大 38 度）。後の一度は、戦ごとの描く直前の寄せで位置が動いた時の見直し（画の中なら何もしない）。?k2ksaki=0（__k2ksaki=0）で前
      rt.scene.onBeforeRender = (r, sc, cam, t) => { const saki = cam === rt.camera && (globalThis.__k2ksaki ?? KSAKI); if (saki) this.keepSelf(cam); ob.call(sc, r, sc, cam, t); this.drawRd = r; this.drawInto = t; if (cam === rt.camera) this.keepSelf(cam, saki ? 0 : undefined); this.fpHide(true, cam); };   // 12/12 F17：描き手と描き先を残す（?sukemon=2 の兵の居場所の絵）
      rt.scene.onAfterRender = (r, sc, cam, t) => { oa.call(sc, r, sc, cam, t); this.fpHide(false); }; }
    // 11/17 K358（手取川・信貴山「体が消えて槍だけ」iMac・クラウド03）：出陣の支度の間に組まれた本人の甲冑（骨入り・泥と血の写し）の
    //   program は、戦の画面で体を一画素も描かないことがあった（素の材質・元の材質・開戦後に新しい鍵で組み直すと描かれる。同じ鍵の組み直しでは直らない）。
    //   開戦の二秒後に一度だけ、本人の骨入りの体の材質に新しい鍵を付けて組み直す（本人の一組だけ・一度だけ）。
    // 12/15 21 UTC クラウドわ：上の写しの組みも開戦0.4秒の裏組みのコマで 37〜80ms 止まっていた（森部 1.6秒 phong・physical の二つ・持ち主の無い描き方）。
    //   開戦前の支度（main.js の最初の一枚の前の組み）で写しを本のカメラが見ない層 7 に置いて一緒に組み、0.4秒には支度で組めなかった鍵だけを組む（?k1215lvp=0 で前）
    const K1215LVP = K1215LV && !(typeof location !== 'undefined' && /[?&]k1215lvp=0/.test(location.search));
    const liveKeys = new Set();
    const liveWarmGroup = () => {
      const root = this.u?.human?.root, grp = new THREE.Group();
      if (root) root.traverse((o) => {
        if (!o.isSkinnedMesh || Array.isArray(o.material) || !o.material || o.material.userData.liveKey) return;
        const m = o.material;
        let k; try { k = m.customProgramCacheKey() + '|live'; } catch (e) { return; }
        if (liveKeys.has(k)) return;
        let c; try { c = m.clone(); } catch (e) { return; }
        liveKeys.add(k);
        c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = () => k; LIVE_WARM.add(c);
        const w = new THREE.SkinnedMesh(o.geometry, c);
        w.skeleton = o.skeleton; w.bindMode = o.bindMode; w.bindMatrix.copy(o.bindMatrix); w.bindMatrixInverse.copy(o.bindMatrixInverse);
        w.receiveShadow = o.receiveShadow; w.castShadow = false; w.frustumCulled = false; w.layers.set(7);
        grp.add(w);
      });
      return grp;
    };
    this.liveWarmPrep = () => {
      if (!K1215LVP || this._liveGrp || !rt.scene) return;
      const grp = liveWarmGroup();
      if (!grp.children.length) return;
      grp.name = 'liveWarm'; grp.layers.set(7); rt.scene.add(grp); this._liveGrp = grp;
    };
    if (K1215LV) rt.after?.(0.4, () => {
      if (this._liveGrp) { this._liveGrp.removeFromParent(); this._liveGrp = null; }
      const root = this.u?.human?.root, R = typeof window !== 'undefined' && window.__renderer;
      if (!root || !R || !rt.camera || rt.over) return;
      const grp = new THREE.Group();
      // 12/18 UTC クラウドし：子を回しながら grp.add すると元の組から抜けて一つおきに飛んでいた（本能寺：小袖の体 k697 が組まれず開戦2秒の鍵替えで 43ms・?k1218lw=0 で前）
      if (K1215LVP) { const kids = liveWarmGroup().children; for (const w of (typeof location !== 'undefined' && /[?&]k1218lw=0/.test(location.search)) ? kids : kids.slice()) grp.add(w); }
      else root.traverse((o) => {
        if (!o.isSkinnedMesh || Array.isArray(o.material) || !o.material || o.material.userData.liveKey) return;
        const m = o.material;
        let c; try { c = m.clone(); } catch (e) { return; }
        const k = m.customProgramCacheKey() + '|live';
        c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = () => k; LIVE_WARM.add(c);
        const w = new THREE.SkinnedMesh(o.geometry, c);
        w.skeleton = o.skeleton; w.bindMode = o.bindMode; w.bindMatrix.copy(o.bindMatrix); w.bindMatrixInverse.copy(o.bindMatrixInverse);
        w.receiveShadow = o.receiveShadow; w.castShadow = o.castShadow; w.frustumCulled = false;
        grp.add(w);
      });
      if (grp.children.length) compileBattleSlice(R, grp, rt.camera, rt.scene, () => !rt.over, 1500).catch(() => {});
    });
    rt.after?.(2, () => {
      const root = this.u?.human?.root;
      if (!root) return;
      root.traverse((o) => {
        if (!o.isSkinnedMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!m || m.userData.liveKey) continue;
          const key = m.customProgramCacheKey.bind(m);
          m.customProgramCacheKey = F72LEAK ? f72LiveKey(key) : () => key() + '|live';   // 12/23 F72（?f72leak=1）：材質は顔の置き場（k1204_kao の ZMATS）で戦をまたいで使い回すので、この関数が戦（rt）を閉じ込めて前の戦を掴んでいた
          m.userData.liveKey = true; m.needsUpdate = true; LIVE_KEY_MATS.add(m);
        }
      });
    });
    this.inCombatT = 0;
    this.cmdOpen = false;
    this.cmdOpenT = 0;
    this.selGroup = 'all';
    this.lock = null;
    this.zoom = 0;
    this.shoulder = 1;
    this.shake = 0;
    this.stepT = 0;
    this.aimed = null;
    this.inRange = false;
    this.chargeT = 0;          // 溜め突きの溜め
    this.guardOn = false;      // 構えの切替式
    this.sdx = 0; this.sdy = 0;
    this.lookIdle = 0;
    this.D = DIFFICULTY[G.difficulty] || DIFFICULTY.normal;
    // 重い胴は走ると気力の減りが早く、軽い胴は遅い
    this.heavy = G.equip.body === 'body2' ? 1.3 : G.equip.body === 'body0' ? 0.85 : 1;
    this.spearCd = ITEMS[G.equip.weapon].cd || 1;
    this.jumonji = !!ITEMS[G.equip.weapon].jumonji;   // 十文字槍：鎌で引き倒す・二人を薙ぐ
    this.movedAcc = 0;
    // 馬（足軽大将から）。始めは乗っている
    this.step = ladderStep(G);
    // 谷道や屋内など、馬を使わない戦では本人も徒歩で出陣する。
    // 徒歩の軍勢でも、戦が指定した本人の馬は組頭から使える。
    // def.playerOnFoot：軍勢の馬はそのまま、本人だけ徒歩で出陣する（11/21 cloud-08：山中城の畝堀と虎口。通しの足軽大将が馬上で出丸へ入り囲まれて倒れた）
    // 11/21 cloud-19（司令塔の決め①・docs/status/rank_diff_c19.md）：城・寺・砦の中で戦う戦（foot_battles.js の表と印）は、身分を問わず本人は下馬して徒歩
    // 11/22 K639 ②（kaito「初めから馬に乗れる」）：諸大名戦の本人は大名・武将なので、身分（筋書きの保存の段）を問わず馬に乗って始める。
    //   馬を使わない戦場（noHorse）だけは徒歩。一般の戦は今まで通り身分と戦で決め、乗れない時は始めに訳を一言だけ出す（下の rideWhy）
    const om = rt.world.def.onlineMatch || rt.def?.onlineMatch;
    this.canRide = om ? !(rt.world.def.noHorse || rt.def?.noHorse) : rt.world.def.playerHorse ? this.step >= 1 && (!!rt.def?.playerLook || umaKurai(rt, this.step)) : canRide(G) && !footBattle(rt) && umaKurai(rt, this.step);   // K1834：出世した後に昔の戦（桶狭間など）を遊び直しても、その年の足軽は徒歩
    this.rideWhy = this.canRide ? null : (rt.world.def.noHorse || rt.def?.noHorse || footBattle(rt)) ? 'この戦は馬を下りて徒歩で戦う' : 'まだ馬に乗れる身分ではない（足軽大将から）';
    // 乗れる身分か（足軽大将から）。雑兵・足軽は主を失った空馬も捕らえて乗らない（11/6 共通 馬・乗り手：天王寺・長島・三木「足軽が空馬に乗る」）
    // 11/27 クラウドし（K715 kaito 11/26「落馬した武将とか兵が元々乗ってた馬（生きてる）に乗ろうとしても乗れないから乗れるように」）：
    //   身分（足軽・雑兵）では空馬の手綱も取れず、味方の将の馬も敵の雑兵の馬も駆け去っていた。馬を使う戦なら、身分を問わず落馬で空いた生きた馬は捕らえて乗れる。
    //   徒歩の戦（noHorse・城や寺の中）と、筋書きが徒で行かせる段（有岡・佐和山・天王寺が mayRide=false にする）は今まで通り乗らない
    // 12/12 全戦の物差し 7（docs/specs/all_battles_friend_rules_1212.md・稲生の友達「乱戦の途中で急に騎馬になる」）：乗れない身分（初陣・足軽の頃）は空馬も取らず徒歩のまま（?k1212_7=0 で前）
    this.mayRide = this.canRide || !K1212_7 && !(rt.world.def.noHorse || rt.def?.noHorse || footBattle(rt)); this.u.mayRide = this.mayRide;
    this.footOnly = K1212_7 && !this.canRide && !om;   // 物差し 7：討った敵将の馬（K433）にも乗らない
    this.u.footOnly = this.footOnly;   // 12/19 K433：乗らない身の時は、討った将の馬をその場に留めない（army_combat の空馬）
    this.mounted = false;
    this.hspd = 0;
    if (this.canRide) {
      const H = myHorse(G);
      this.horseName = H.name;
      this.horseSpeed = H.speed;
      this.horseMax = Math.round((150 + 20 * (this.step - 2)) * H.hpMul);
      const condition = G.horse?.condition;
      this.horseHp = this.horseMax * Math.max(0, Math.min(1, condition?.health ?? 1));
      // 侍大将より上（手柄の位は merit.js の 320 点から）は最初から馬に乗っている（kaito 11/1 C）：前の戦で馬が傷ついても、替え馬で出陣する。
      if ((this.step >= 3 || (G.tegara ?? 0) >= 320) && this.horseHp < this.horseMax * 0.6) this.horseHp = this.horseMax * 0.6;
      this.hfat = Math.max(0, Math.min(1, condition?.fatigue || 0));
      this.maxBreath = Math.round(100 * H.breathMul); this.breath = this.maxBreath;
      this.yariResist = H.id === 'iwane' ? 0.6 : 1;
      if (this.horseHp > 0) {
        const style = horseStyle(this.step, H.coat, H.kind);
        this.horse = buildHorse(army.world.def.horseCoat ? army.world.def.horseCoat(style, this.u.id) : style);
        this.ownedHorse = this.horse;
        army.setMounted(this.u, true, this.horse);
        this.mounted = true;
      }
      this.loose = null;       // 降りたときの馬（その場で待つ・口笛で来る・逃げる）
    }
  }

  update(dt, input, controlDt = dt) {
    if (this.startGun) { this.startGun = false; if (this.hasGun) this.switchWeapon('gun'); }
    // K639 ②：馬に乗れずに始まった時は、戦が動き出して少ししてから訳を一言だけ（一度きり）
    if (this.rideWhy && !this.rideWhySaid && this.rt.t > 4 && !this.rt.over && !this.rt.def?.town) {   // 12/23：戦の間の陣中・城下では出さない（馬で戦う場でない）
      this.rideWhySaid = true; this.rt.hud?.flash?.(this.rideWhy, 'dim'); }
    if (this.startSword) { this.startSword = false; if (this.hasKatana && this.weapon === 'spear') this.switchWeapon('sword'); }
    const u = this.u;
    spearRingTick(this);
    bladeBloodTick(this, dt); spearBloodTick(this, dt);   // K682 要件書12：刀の血は乾いて薄れ、雨で早く落ちる
    this.lock = null; this.guardOn = this.guard = u.guard = u.dodging = false;
    this.dodgeT = -1; this.iframe = 0;
    if (!u.alive) {
      this.cancelAttack(); this.guardOn = this.guard = this.aiming = u.guard = false; this.lock = this.aimed = null;
      if (this.mounted) this.fall();
      this.updateLoose(dt);
      return;
    }
    if (this.fpK < 0.5 && !this.camShot && !this.rt.over) this.rt.army?.makeCameraWay?.(u, this.rt.camera, dt);   // K1756-34
    // よろめき・ねじれの戻り
    if (this.staggerT > 0) this.staggerT -= dt;
    if (this.knockT > 0) {
      this.knockT -= dt;
      // 倒された（騎馬の突き・落馬・水に足を取られる＝一秒以上の倒れ）間と起き上がった後の一秒余りは、近くの敵が斬りかからず構え直す
      //   （受け流しの間と同じ army.playerCounterUntil：振りかぶりは引き、打つ間を置く。鉄砲・弓は止めない）。字も印も足さない
      const A = this.rt.army; if (K1216_DOWN && this.knockT > 0.9 && A) A.playerCounterUntil = Math.max(A.playerCounterUntil || 0, A.time + this.knockT + 1.2);
    }
    // 本人の体のよろめき（落石・梯子・膝つき・落ちた傷で付く u.stagger）は兵の考え（army_think）で減らないので、ここで戻す。
    //   11/10 クラウドか：八王子城の本丸で u.stagger 1.1 が戦の終わりまで残り、突きが毎コマ取り消されて中山を一太刀も斬れなかった
    if (u.stagger > 0) u.stagger = Math.max(0, u.stagger - dt);
    if (this.gunHurtT > 0) this.gunHurtT -= dt;
    if (this.twist) { const k = Math.min(1, dt * 9); // 打たれても視点は回さない（kaito 10/24）
      this.twist *= (1 - k); if (Math.abs(this.twist) < 0.002) this.twist = 0; }
    const rt = this.rt;
    const army = rt.army;
    const treating = this.treating;
    this.cliffRescue(rt);
    // 火皿へ移った火は、よろめきや担ぎで取り消せない。
    if (this.shot?.pan && (u.climb || this.knockT > 0 || this.staggerT > 0.5 || u.stagger > 0.5 || rt.flags?.carry || treating)) {
      this.shot.t -= dt;
      if (this.shot.t <= 0) { const sh = this.shot; this.shot = null; this.fireShot(sh.aimed, true, sh.held); }
    }
    this.treatmentCloth.visible = treating || !!this.bandaged;
    this.treatmentCloth.scale.y = this.bandaged ? 1 : 0.25 + 0.75 * (rt.holdPct || 0);
    this.time = (this.time || 0) + dt;
    this.comboHitT = (this.comboHitT || 0) - dt;
    if (this.comboHitT <= 0) this.hitChain = 0;
    this.updateLook(controlDt, input);
    // 回し車で視点の距離を変える。
    if (input.wheel && !this.radial) {
      const before = this.zoom;
      this.zoom = Math.max(-1.6, Math.min(3.5, this.zoom + input.wheel * 0.0025));
      if (before !== this.zoom && (this.zoom === -1.6 || this.zoom === 3.5) && !(this.zoomTipT > rt.t)) {
        this.zoomTipT = rt.t + 8; rt.hud.flash(this.zoom < 0 ? 'いちばん近い視点' : 'いちばん遠い視点', 'dim');
      }
    }
    if (!this.lock) this.wheelAcc = 0;
    // [ ] で視点の感度をその場で変える
    if (!simpleControls(rt) && input.pressed('BracketLeft')) { S.sens = Math.max(0.3, +(S.sens - 0.1).toFixed(2)); rt.hud.flash(`視点の感度 ${S.sens.toFixed(1)}`, 'dim'); }
    if (!simpleControls(rt) && input.pressed('BracketRight')) { S.sens = Math.min(2.5, +(S.sens + 0.1).toFixed(2)); rt.hud.flash(`視点の感度 ${S.sens.toFixed(1)}`, 'dim'); }
    this.lock = null;
    if (!simpleControls(rt) && input.pressed('KeyT')) { this.shoulder *= -1; sfx('ui'); rt.hud.flash(this.shoulder > 0 ? '右肩から見る' : '左肩から見る', 'dim'); }
    // V：短く押すと視点を回す（三人称の近い・普通・遠い、一人称）。長く押している間は「大将の目」で高くから見渡す（身分が上がるほど高く）
    // 足軽の簡単操作でも視点は切り替えられる。教えの間も押した瞬間に一度だけ切り替える。
    if (input.pressed('KeyV')) {
      if (simpleControls(rt) || rt.def.missionStyle === 'lesson' && rt.flags.lesson === 'view') {
        this.vHeld = null; this.overHold = false; this.toggleView();
      } else { this.vHeld = 0; this.vStartedAt = performance.now(); }
    }
    if (this.vHeld != null) {
      if (input.key('KeyV')) { this.vHeld = Math.max(0, (performance.now() - this.vStartedAt) / 1000); this.overHold = this.vHeld > 0.35 && !simpleControls(rt); }
      else { if (this.vHeld <= 0.35) this.toggleView(); this.vHeld = null; this.overHold = false; }
    }
    this.showSquad = input.key('AltLeft') || input.key('AltRight');
    // ---- 号令・操作 ----
    // 初めの戦の簡単な操作でも、組頭（command_rank.js）なら号令の入口の短押しだけは使える（墨俣・稲葉山）
    const kumiOnly = simpleControls(rt) && cmdTier(rt) >= 1;
    if (simpleControls(rt)) { this.cmdOpen = false; this.radial = false; this.radialKeyboard = false; if (!kumiOnly) this.tabT = null; }
    const hasSquad = rt.squad.length > 0 || k1834AllyOnly(rt);
    // Tab：短く押すと指揮パネル、長押しで号令の輪（マウスで方向を選び、放して決める）
    if (this.radialKeyboard && S.radialTime !== 'run') rt.game.slowmo = Math.max(rt.game.slowmo || 0, 0.08);
    if ((!simpleControls(rt) || kumiOnly) && hasSquad && !this.radialKeyboard) {
      if (input.pressed('Tab')) { this.tabT = 0; this.radialVec = { x: 0, y: 0 }; this.radialSel = -1; this.radialPreview = -1; }
      if (input.key('Tab')) {
        // 戦の始まりから押しっぱなしだった場合にも備える
        if (this.tabT == null || !this.radialVec) { this.tabT = this.tabT || 0; this.radialVec = { x: 0, y: 0 }; this.radialSel = -1; }
        this.tabT = (this.tabT || 0) + dt;
        if (this.tabT > 0.22 && !this.radial && !kumiOnly && !oneTap(rt)) { this.radial = true; this.cmdOpen = false; sfx('ui'); }
        // 号令の輪を開いている間は、時がゆっくり流れる（設定の radialTime が 'run' なら流れたまま）
        if (this.radial && S.radialTime !== 'run') rt.game.slowmo = Math.max(rt.game.slowmo || 0, 0.08);
        if (this.radial) {
          // 輪を開いたまま G で号令先（全隊・槍・鉄砲・弓・騎馬）を切り替えられる
          if (input.pressed('KeyG')) this.cycleGroup();
          this.syncRadial();
          this.radialVec.x += input.dx; this.radialVec.y += input.dy;
          const L = Math.hypot(this.radialVec.x, this.radialVec.y);
          if (L > 140) { this.radialVec.x *= 140 / L; this.radialVec.y *= 140 / L; }
          if (L > 25) {
            const a = (Math.atan2(this.radialVec.x, -this.radialVec.y) + Math.PI * 2) % (Math.PI * 2);
            const i = Math.round(a / (Math.PI / 4)) % 8;
            const it = RADIAL[i];
            this.radialPreview = i;
            this.radialSel = cmdAllowed(rt, it.id) ? i : -1;
          } else { this.radialSel = -1; this.radialPreview = -1; }
        }
      } else if (this.tabT !== undefined && this.tabT !== null) {
        if (this.radial) {
          this.radial = false;
          if (this.radialSel >= 0) { const id = RADIAL[this.radialSel].id; if (id === 'rally') this.rally(); else this.command(id); rt.tutMark('radial'); }
        } else if ((this.tabT <= 0.22 || kumiOnly) && oneTap(rt)) this.command(contextOrder(this));   // 組頭の短押しは状況の一つ
        else if (this.tabT <= 0.22) { this.cmdOpen = !this.cmdOpen; this.cmdOpenT = 0; sfx('ui'); }
        this.tabT = null;
      }
    }
    if (this.cmdOpen) {
      this.cmdOpenT += dt;
      if (this.cmdOpenT > 6 && !document.getElementById('cmdpanel')?.contains(document.activeElement)) this.cmdOpen = false;
      for (const c of commandList(this.G.rank, rt)) if (c.k && input.pressed(c.k === '-' ? 'Minus' : 'Digit' + c.k)) { this.command(c.id); this.cmdOpen = false; }
      if (input.pressed('KeyG')) { this.cycleGroup(); this.cmdOpenT = 0; }
    } else if (!treating) {
      if ((input.pressed('Digit1') || input.pressed('WeaponSpear')) && this.weapon !== 'spear') this.switchWeapon('spear');
      if (input.pressed('Digit2') && this.weapon !== 'sword') { if (this.hasKatana) { this.autoSword = false; this.switchWeapon('sword'); } else rt.hud.flash('刀を持っていない（城下の問屋で買える）', 'dim'); }
      if (input.pressed('Digit3') && this.weapon !== 'gun') { if (this.hasGun) this.switchWeapon('gun'); else rt.hud.flash('火縄銃を持っていない（城下の問屋で買える）', 'dim'); }
      if (input.pressed('Digit4') && this.weapon !== 'bow') { if (this.hasBow) this.switchWeapon('bow'); else rt.hud.flash('弓を持っていない（城下の問屋で買える）', 'dim'); }
      // 次の武器へ（触る端末の持ち替え釦から送る）
      if (input.pressed('WeaponNext')) { const L = this.weaponList(); this.switchWeapon(L[(L.indexOf(this.weapon) + 1) % L.length]); }
      // 勝手に刀へ持ち替えない（kaito 11/3 BG：持ち替えは本人が選んだ時だけ）
      this.closeT = 0;
    }
    // 12/01 K738（6章の手3）：毎コマの組の早い号令の巡りは、for…of と [k, id] の分け取り（入れ物を作る）でなく番号で読む（同じ順・同じ値）
    if ((!simpleControls(rt) || kumiOnly) && hasSquad) for (let qi = 0; qi < QUICK_ENTRIES.length; qi++) { const k = QUICK_ENTRIES[qi][0], id = QUICK_ENTRIES[qi][1]; if (input.pressed(k) && cmdAllowed(rt, id)) this.command(id); }
    if (!simpleControls(rt) && input.quickCmd && hasSquad) this.command(input.quickCmd);
    // 鼓舞のキーは無くした（kaito 10/23 稲生 55）。
    if (!treating && input.pressed('KeyE')) rt.interact();
    if (!treating && input.pressed('KeyR')) { if (this.ladderDownO && !this.mounted) this.ladderDown(this.ladderDownO); else this.toggleMount(); }   // 櫓の上では R でも梯子を降りる（K361⑥）
    this.mountT = (this.mountT || 0) - dt;
    this.updateLoose(dt);
    this.updateTake(dt);
    if (!treating) this.updateLadderUse(dt);

    // ---- 移動 ----
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
    let ix = 0, iz = 0;
    if (input.key('KeyW')) iz += 1;
    if (input.key('KeyS')) iz -= 1;
    if (input.key('KeyD')) ix += 1;
    if (input.key('KeyA')) ix -= 1;
    if (!input.key('KeyW') && !input.key('KeyA') && !input.key('KeyS') && !input.key('KeyD') && input.axis && Math.hypot(input.axis.x, input.axis.y) > (input.touchMoving ? 0 : 0.18)) { ix = input.axis.x; iz = -input.axis.y; }
    if (this.u && this.u.climb) { ix = 0; iz = 0; }   // 梯子を登る間は歩かない（siege_ladder.js）
    if (treating) { ix = 0; iz = 0; }   // 布を巻く間は足を止める。放せば中断して退ける。
    this.inX = ix; this.inZ = iz;   // 押している向き（技の出し分けに使う）
    // 舵を握る間（木津川口 K143）：左右の押しは舵へ回し、足は横へ動かさない（向きも変えない＝視点が跳ばない）
    if (ix && rt.def.helmHold?.(rt)) { ix = 0; this.idleIn = -dt; }
    // 大筒の狙いの間（木津川口 12/26）：動かす操作は狙いの輪へ回し、足は止める
    if (rt.def.aimHold?.(rt, ix, iz, dt)) { ix = 0; iz = 0; this.idleIn = -dt; }
    let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix;
    const mlen = Math.hypot(mx, mz);
    let ml = Math.min(1, mlen);
    if (mlen > 0) { mx /= mlen; mz /= mlen; }
    // 何もしなくても物語は進む（kaito 11/3 夜 K203）：三十秒手を離していたら、本人は組と一緒に行き先の印へ歩く（足軽は組に従う・K202）。
    //   何か押せばすぐ自分の足に戻る。近くに敵がいる時・梯子・櫓の上・手当て・馬上・def.noAutoLead の戦は歩かせない
    this.idleIn = mlen > 0 || input.left || input.right || input.leftPressed || input.guardHeld ? 0 : (this.idleIn || 0) + dt;
    // 始まりは十秒で組と歩き出す（K204・K151「始まりで10秒動かない／20秒でバグと思われ離脱」11/14）
    // K780（kaito 12/06「ミッション何もしなくても進んでしまう」）：手を離した本人を行き先へ歩かせるのはやめた。段は本人の足で進む（?k203lead で前の通り）
    if (K203_LEAD && mlen === 0 && this.idleIn > (rt.t < 45 ? 10 : 30) && !treating && !u.climb && !u._towerTop && !this.mounted && !rt.def.noAutoLead && !rt.over && !rt.choice) {   // K361 12/05：櫓の上では組と歩き出さない（登り終えて手を止めると櫓から歩き落ちた）
      const G = rt.missionGuide;
      // 戦ごとの行き先（印の無い段でも本人が居ないと済まない所。長島の拠点 11/14）→ 案内の印 → 金のピン（missionPin だけで行き先を出す戦。関ヶ原 11/14）
      let LT = rt.def.autoLeadTarget?.(rt);
      if (!LT && !(G && G.marker && G.pos)) { let q = null; try { q = rt.def.missionPin?.(rt); } catch (e) { /* ピンが無ければ歩かない */ } if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) LT = q; }
      // 画面の黄色のピンと同じ行き先（mission_pin_target.js）を案内の印より先に見る（墨俣の運び 11/14・高遠は案内の印が大手道で、ピンの物見の土手へ行かず段が止まった 11/14）
      if (!LT) { let q = null; try { q = missionTarget(rt); } catch (e) { /* ピンが無ければ歩かない */ } if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) LT = q; }
      if (LT || G && G.marker && G.pos) {
        let tx = LT ? LT.x : G.pos.x, tz = LT ? LT.z : G.pos.z;
        const way = rt.world.def.moveWay;
        let viaWay = false;
        if (way) { const goal = this._leadGoal || (this._leadGoal = { x: 0, z: 0 }); goal.x = tx; goal.z = tz; const q = way(rt.army, u, goal); if (q) { viaWay = q !== goal && (q.x !== goal.x || q.z !== goal.z); tx = q.x; tz = q.z; } }
        const dx = tx - u.pos.x, dz = tz - u.pos.z, d = Math.hypot(dx, dz);
        let foe = false;
        // 敵が12m 内なら足を止めるが、九十秒を過ぎても止まったままなら構わず歩く（新手に囲まれた本人が立ち尽くし、稲葉山・大滝寺・岩村で段が止まった 11/14）
        if (this.idleIn < 90) for (let _a = rt.army.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) if (o.alive && o.team !== u.team && !o.civ && !o.isStruct && o.team <= 1 && Math.abs(o.pos.x - u.pos.x) < 12 && Math.abs(o.pos.z - u.pos.z) < 12) { foe = true; break; }
        // 2.5m まで寄る（5m で止めると、半径5m の着き判定の段の境目で立ち止まり、段が進まなかった。長島の堤の口 11/14）
        if (LT?.intoFight) foe = false;   // 本人が居ないと進まない段は、敵がいても味方と持ち場へ寄る
        // 1.2m まで寄る（2.5m では鳥取の幕の口の印＝1.8m 内で次へ、に入れず段が止まった 11/14）
        // 印の着き判定の半径（r）が小さい道の曲がり（墨俣の南門の外 11/14）は、その半分まで寄る
        // 道筋の途中の曲がり（moveWay）では止まらない（野田・福島：曲がりの1.1m 手前で立ち止まった 11/14）
        const stopAt = viaWay ? 0.2 : LT && LT.r > 0 ? Math.min(1.2, LT.r * 0.45) : 1.2;
        if (d > stopAt && !foe) { mx = dx / d; mz = dz / d; ml = 0.7; this.autoLead = true; } else this.autoLead = false;
      }
    } else this.autoLead = false;
    // 12/08 進軍の序（march_prologue.js）：手を離している間は、列の中の自分の所へ列の歩みで付いて歩く。押せばすぐ自分の足
    // 12/11 kaito_play_1211 の1「戦が始まると勝手に自分が動く（隊長についていけで勝手に進行）」：進軍の序でも本人は手を離せば止まる。歩くのは本人が押した時だけ（?k1211_1=0 で前）
    if (!K1211_1 && mlen === 0 && rt._prologue && !treating && !u.climb) { const q = rt._prologue.lead?.(u); if (q) { mx = q.x; mz = q.z; ml = q.ml; this.autoLead = true; } }
    this.guardBroken -= dt;
    const ranged = this.weapon === 'gun' || this.weapon === 'bow';
    // 守る（kaito 11/1 M）：「守る」の丸（指）か右のボタン（マウス）を押している間、槍や刀で前からの斬りを受ける。疲れの棒を少しずつ使う。
    // 弓・鉄砲・手当て中・構えが崩れた直後・疲れ切った時は受けない。
    // 11/27 クラウド10（司令塔の頼み・K708 その二の確かめ）：前は馬上も受けなかったが、kaito の頼み（kaito_play_1101.md M）に馬上を外す根は無く、
    //   馬上の本人（乗れる身分の騎馬・空馬に乗った足軽）が囲まれて一太刀ごとに削られて倒れた（関ヶ原 k06・戸次川 03）。馬上でも前からの斬りを受ける
    const guardWant = !ranged && !treating && !u.climb && !(this.knockT > 0) && !(this.guardBroken > 0) && this.sta > 0 && !!(input.guardHeld || input.right);
    if (guardWant) {
      if (!this.guard) this.guardT = 0;
      this.guardT += dt;
      this.guardOn = this.guard = u.guard = true;
      this.sta -= 4 * dt; this.staDelay = Math.max(this.staDelay, 0.3);
    } else this.guardOn = this.guard = u.guard = false;
    this.guardOffT = -9;
    const gunHold = this.weapon === 'gun' && this.gunLoaded && (input.left || input.leftPressed || this.gunTrigger || this.gunRelease);
    this.aiming = !treating && !u.climb && !(this.knockT > 0) && ranged && gunHold;   // 弓は構えの寄りも向きの吸い付きもしない（押しても視点を変えない。kaito 11/3 BG）
    // 前へ素早く二度押しでも走る（Shift でも走れる。kaito 10/23 稲生 16 で戻した）
    const fwdKey = S.binds?.forward || 'KeyW';
    // 11/6 kaito BX「W を二回押しても走れない」：戦の時（止め・技の溜め・速回しで伸び縮みする）ではなく実の時計で測り、間を 0.45 秒まで待つ。
    //   同じ一コマの中で update が二度回っても、一度の押しを二度と数えない（30ms 未満は同じ押し）。
    const wNow = performance.now() / 1000;
    if (input.pressed(fwdKey) && wNow - (this.lastW ?? -9) > 0.03) { if (wNow - (this.lastW ?? -9) < 0.45) this.dblRun = true; this.lastW = wNow; }
    if (!input.key(fwdKey)) this.dblRun = false;
    const shift = input.key('ShiftLeft') || input.key('ShiftRight') || input.runHeld || this.dblRun;
    if (S.runToggle) {
      if (input.pressed('ShiftLeft') || input.pressed('ShiftRight')) this.running = !this.running;
      if (input.axis) this.running = !!input.runHeld;
      if (this.dblRun) this.running = true;   // 切替式でも W 二度押しで走る
      if (ml === 0) this.running = false;
    } else this.running = shift;
    // 12/19 クラウド k06 持ち主（K804 一戦は十五分ほど）：戦の定義の marchRun(rt) が真の間（敵の遠い行軍）は、押さなくても駆け足・息は減らさない。付けない戦は今まで通り
    // 12/25 クラウド k06 持ち主（act bot 携帯 2227 の足跡：①の桃配山→宇喜多の先手の六百m を bot が走りを押したまま息が尽き、毎秒 3.6m で百七十秒・討0）：
    //   走りを押していると marchRun を見ず、押さない人より遅かった。走りを押していても行軍の間は息を減らさず、息切れも解く（marchRun を持つ戦だけ・?k1225mw=0 で前）
    this.marchRun = (K1225MW || !this.running) && ml > 0 && !!rt.def.marchRun && !!rt.def.marchRun(rt);
    if (this.marchRun) { this.running = true; if (K1225MW) this.winded = false; }
    // 12/15 馬は走っていなくても実際の経過で進める（重いコマで戦の時が遅れても、乗った馬は遅く見えない）
    if (this.mounted) this.rideMove(controlDt, input, iz, mx, mz, ml);
    else {
      // 技の出始めだけ駆け足を控える。打ち終わってから三秒も歩かせない。
      // 息切れ後は三割まで歩いて戻す。走る・歩くを毎コマ繰り返さない。
      // 10/22 kaito「体力がなくなったら動きが遅くなるの、イライラする」：息切れ・傷・気力で足を遅くしない（走りもいつでも）
      this.runRest = false;
      // 息が切れたら、三割まで戻るまで走れない（kaito 11/1「走ると疲れて減る」）。
      if (this.sta <= 0.5) this.winded = true; else if (this.winded && this.sta > this.maxSta * 0.15) this.winded = false;   // 11/3 AP17：走れない間を短く（三割→一割半）
      const canRun = this.running && !this.winded && ml > 0 && !this.guard && !this.aiming && !(this.draw > 0) && !this.assistImpact;
      // 11/6 kaito BX「W 二回で必ず走れる」：息が切れていても、走る押し方なら小走り（疲れは減らさない）
      const dblOnly = this.dblRun && !(input.key('ShiftLeft') || input.key('ShiftRight') || input.runHeld);   // 11/8 kaito：W 二度押しの走りは疲れが早くたまり、疲れたら歩きに戻る
      const windRun = !dblOnly && this.running && this.winded && ml > 0 && !this.guard && !this.aiming && !(this.draw > 0);   // 技の出始め・溜めは足が鈍る（atkSlow）だけ。走りは切らない（走ろうとして歩きに落ちる、を無くす）
      // よろめいている間は足が思うように出ない（騎馬に倒された時はほとんど動けない）
      // 撃たれた後しばらくは足が重い（走れても遅い。gunHurtT が減るにつれ戻る）
      const moveDt = controlDt;
      const shot = 1;
      // 深手（体力が三割を切る）は足が重い：歩みも走りも鈍る（傷の深さに応じて）
      const wound = !TOFF ? Math.max(0, 1 - u.hp / (u.maxHp * 0.5)) : 0;
      // 11/11 要件10：脚の傷は走りが一割〜二割、歩みが一割ほど鈍る（重い傷だけ。軽い傷で足を遅くしない＝10/22 kaito）
      const legW = !TOFF && u.woundSlow > Math.max(0.12, rt.def.woundEffectMin ?? 0) ? u.woundSlow : 0;
      const lowHp = 1 - legW * (this.running ? 0.3 : 0.15);
      const tf = terrainFx(rt.world, u, u.pos.x, u.pos.z, uphillAt(rt.world, u.pos.x, u.pos.z, mx, mz));
      u.terrain = tf.tag; u._tdef = tf.def; u._tdefHigh = tf.defHigh;
      // 12/24 クラウド k06 持ち主（kaito 12/19「井伊と松平が遅い」）：戦の定義の marchRun が真の間（敵の五十m 内に誰もいない行軍）は、野と泥の足の鈍り（0.82・0.72）を九割五分まで緩める。
      //   関ヶ原①の桃配山→両陣の間 六百四十m が毎秒 3.6m で百八十秒の空き歩きだった（描かずの足跡 _k06_iigap）。付けない戦は今まで通り
      const mud = this.marchRun && rt.def.marchRun ? Math.max(tf.spd, 0.95) : tf.spd;
      // 11/1 kaito「兵が高速で動かない」：甲冑で走るのは約5m/秒まで（主人公も同じ）
      const speed = mud * (this.guard || this.aiming || this.draw > 0 || this.charging ? 2.0 : canRun ? RUN_V : windRun ? WIND_V : 3.7) * ml * shot * lowHp * (this.knockT > 0 ? 0.1 : this.staggerT > 0 ? 0.45 : 1);
      this.staDelay -= dt;

      this.dodgeT = -1; this.iframe = 0;
      let tvx = mx * speed, tvz = mz * speed;
      // 溜め・技の間は足が鈍る。ただし一コマで落とさず、なめらかに緩めて戻す（走りながら突く時に足が止まってはまた走る、のカクつきを無くす）
      const slowTo = this.pending ? 0.55 : u.swing && u.swing.t < Math.min(0.18, u.swing.dur) ? 0.7 : 1;
      this.atkSlow = (this.atkSlow ?? 1) + (slowTo - (this.atkSlow ?? 1)) * Math.min(1, dt * 14);
      tvx *= this.atkSlow; tvz *= this.atkSlow;
      // 最も重い具足でも、平地の出足は〇・三秒で七割。止まりは短く、重みは少し残す。
      const heavy = Math.max(0, Math.min(0.5, this.def || 0));
      const tsp = Math.hypot(tvx, tvz), csp = Math.hypot(this.vel.x, this.vel.z);
      const acc = 1 - Math.exp(-moveDt * (ml > 0 ? (tsp > csp + 1 && tsp > 5 ? 10 : 13) - heavy * 3 : 16 - heavy * 4));
      this.vel.x += (tvx - this.vel.x) * acc;
      this.vel.z += (tvz - this.vel.z) * acc;
      let vx = this.vel.x, vz = this.vel.z;
      if (treating) { vx = 0; vz = 0; }
      // 重いコマでも走行時間を捨てない。当たりの小刻みな確認は movePlayer が行う。
      this.movePlayer(moveDt, vx, vz);
      vx = u.vel.x; vz = u.vel.z;
      this.vel.x = vx; this.vel.z = vz;
      const sp = Math.hypot(vx, vz);
      // 走ると疲れの棒が一区切り（四分の一）ずつ、およそ六秒半で減る（kaito 11/6 で緩めた。二十六秒ほどで切れる）。坂・悪路・重い具足・傷の負担は残す。
      this.dread = Math.max(0, (this.dread || 0) - dt / 25);   // 恐れは二十五秒ほどで静まる
      // 11/11 要件9：打たれる外にも、囲まれる・騎馬の群れが近くを駆ける・近くの一斉射撃（耳の遠のき）・夜で恐れが上がる。ゲージは出さない。
      if (u.alive && !rt.over) this.dread = Math.min(1, this.dread + dt * ((u.mobbed ? 0.06 : 0) + (this.cavShake || 0) * 0.08 + ((rt.world?.timeKey === 'night') && this.inCombatT > 0 ? 0.015 : 0)));
      // 11/11 要件10：胴の傷は息の戻りを落とす。頭と首の新しい傷は短い耳鳴り・揺れ・一瞬の反応の遅れ
      const dreadSlow = (1 - 0.4 * (this.dread || 0)) * (1 - (TOFF ? 0 : u.torsoWound || 0) * 0.6);
      if ((u.headWound || 0) > (this.headSeen || 0) + 0.04) {
        if (u.alive && !TOFF) { deafen(Math.min(0.9, 0.35 + u.headWound)); this.addShake(0.12); this.staggerT = Math.max(this.staggerT || 0, 0.35); }
        this.headSeen = u.headWound;
      }
      if (canRun && sp > 0.1 && !this.marchRun) { this.sta -= this.maxSta / 26 * (dblOnly ? 1.8 : 1) * this.heavy * (1 + wound * 0.65) * (1 + tf.tire * 0.6) * dt; this.staDelay = 0.4; rt.tutMark('run'); }
      else if (this.staDelay <= 0) this.sta += (this.guard ? 5 : sp > 0.2 ? 10 / (1 + tf.tire) : 22) * (1 - wound * 0.5) * dreadSlow * dt;
      // 11/6 kaito BX「疲れは攻めている間も少しずつ戻る」：振るたびの間（staDelay）でも、守り・走り以外は息を少しずつ整える
      else if (!this.guard) this.sta += 8 *(1 - wound * 0.5) * dt;
      this.sta = Math.max(0, Math.min(this.maxSta, this.sta));
      this.movedAcc += sp * dt;
      if (this.movedAcc > 6) rt.tutMark('move');
      if (this.guard && this.guardT > 0.4) rt.tutMark('guard');
      u.moving = Math.min(1.4, sp / 3.5);
      u.dodging = false;
      u.u_dodging = this.iframe > 0;
      // 足音と具足の音
      if (sp > 0.8) {
        // 長い山道では四秒鳴らして二秒休み、同じ足音と具足音を連打し続けない。
        if (rt.world.def.quietMarch) this.marchSoundT = ((this.marchSoundT || 0) + dt) % 6;
        this.stepT -= dt * sp;
        // youken A7・motion_aaa 55 クラウドせ 12/4：足音は見えている歩みの時計（gaitPhase の半周ごと＝草鞋が着く拍子）で鳴らす。
        //   前は 1.6m ごとの時計で、足の着く拍子とずれ・二歩に一度だった。骨の無い時（描かず）は前の時計のまま。?aaa55=0 で前
        const gp = AAA55 && u.human?.root?.visible && Number.isFinite(u.human.gaitPhase) ? u.human.gaitPhase : null;
        const beat = gp === null ? null : Math.floor(gp * 2);
        const landed = beat === null ? this.stepT <= 0 : this.stepBeat !== undefined && beat !== this.stepBeat;
        this.stepBeat = beat ?? undefined;
        if (landed) {
          this.stepT = 1.6;
          // 足音は地面で変わる（雨・砂・道・草）
          const W = rt.world;
          const onPath = (W.def.paths || []).some((pth) => distToPolyline(u.pos.x, u.pos.z, pth) < 3);
          const sandy = W.def.water ? u.pos.x > W.def.water.x - 16 || (Math.abs(u.pos.x) < 18 && Math.abs(u.pos.z) < 18) : false;
          // 川・浅瀬を渡る時は、水を蹴る音
          const wade = this.inWater();
          if (wade) W.spray(u.pos.x, u.pos.z, 3);
          const room = NAKA.cur;
          let stepSound;
          if (room) {
            const dx = u.pos.x - room.I.x, dz = u.pos.z - room.I.z;
            const floor = interiorFloorAt(room.lv.layout, dx * room.I.c - dz * room.I.s, dx * room.I.s + dz * room.I.c);
            stepSound = floor === 'tatami' ? 'stepTatami' : floor === 'earth' ? 'step' : 'stepWood';
          } else stepSound = wade ? 'wade' : W.rainLevel > 0.3 ? 'stepWet' : sandy ? 'stepSand' : onPath ? 'stepPath' : 'step';
          // K749 15章：土・草・泥・石・木・浅瀬・雪で違う足音（?k749=0 で前）。石＝石段の道・急な岩場／雪＝雪の戦／泥＝雨か泥の地面／草＝草の割合の多い所
          if (!room && !wade && k749On()) {
            const D = W.def, stairs = (D.paths || []).some((pth) => (pth.stairs || pth.kind === 'stairs') && distToPolyline(u.pos.x, u.pos.z, pth.pts || pth) < 2.5);
            const steep = typeof W.slopeTan === 'function' && W.slopeTan(u.pos.x, u.pos.z) > 0.9;
            if (D.snow || D.winter || (D.snowGround || 0) > 0.3) stepSound = 'stepSnow';
            else if (stairs || steep) stepSound = 'stepRock';
            else if (stepSound === 'stepWet' || D.churnedMud || D.muddyCastleFloor || D.wetFieldRuts) stepSound = 'stepMud';
            else if (stepSound === 'step' && typeof W.grassAt === 'function' && W.grassAt(u.pos.x, u.pos.z) > 0.55) stepSound = 'stepGrass';
          }
          // 同じ足音と鎧の音を長く続けず、四秒ごとに二秒の間を置く。
          if (this.stepSoundName !== stepSound || rt.t - (this.stepSoundLast ?? -99) > 1.1) {
            this.stepSoundName = stepSound; this.stepSoundSince = rt.t; this.stepSoundRest = 0;
          }
          this.stepSoundLast = rt.t;
          if (rt.t >= (this.stepSoundRest || 0)) {
            if (rt.t - this.stepSoundSince >= 4) { this.stepSoundRest = rt.t + 2; this.stepSoundSince = this.stepSoundRest; }
            else if (!W.def.quietMarch || this.marchSoundT < 4) {
              sfx(stepSound, beat === null ? (wade ? 0.8 : 0.6) : (wade ? 0.65 : 0.45)); if (this.def > 0.1 && beat !== 0) { sfx('clank', 0.8); if (k749On() && sp > 4.5) sfx('kozane', 0.55); }   // 拍子ごとに鳴らす時は一歩ずつ小さく・具足は二歩に一度
            }
          }
          if (sp > 5 && !room) rt.world.puff(u.pos.x, u.pos.z, 3);
        }
        rt.stats.dist += sp * dt;
      }
      // 背後への回り込みは止める（kaito 11/2 T：向きは自分で回した時だけ変える）
      if (false && S.autoCam && !reduceMotion() && !this.lock && !(this.inCombatT > 0) && ml > 0 && this.lookIdle > 2.5 && iz >= 0 && !this.fpWanted() && !(this.fpK > 0)) this.yaw += angleDiff(this.yaw, u.heading) * Math.min(1, dt * 0.8);
      // 向き：構え・攻撃・狙い定め中はカメラ方向、それ以外は進行方向
      let want = null;
      // 一人称では、体はいつも見ている方を向く（振り向くと自分の背が見える、を防ぐ）
      if (this.guard || this.aiming || this.shot || this.pending || input.left || this.inCombatT > 0 || this.lock || this.fpK > 0 || this.fpWanted()) want = this.yaw;
      else if (ml > 0) want = Math.atan2(mx, mz);
      // 照準補助で相手へ向き直る時は、一コマで体を回さず、速く滑らかに向き直る（カメラも少し付いて来る）
      if (this.assist && this.assist.t > 0) {
        this.assist.t -= dt;
        want = this.assist.h;
        // 体だけ相手へ向け、視点は動かさない（勝手に視点を変えない。kaito 10/24）
        u.heading += angleDiff(u.heading, want) * Math.min(1, dt * 22);
      } else if (want !== null) {
        // 11/9 横ずれ（A・D）で体の向きが急に回ると画面がガクつく：一秒に 7 ラジアン（約400度）までの回り方に均す
        const dh = angleDiff(u.heading, want) * Math.min(1, dt * 16 * tf.turn), mx2 = 7 * dt;
        u.heading += this.fpK > 0 ? dh : Math.max(-mx2, Math.min(mx2, dh));
      }
      // 踏み込み（照準補助で半歩先の敵へ）：一コマで跳ばず、0.12 秒かけて滑るように寄る
      if (this.lunge && this.lunge.t > 0) {
        const k = Math.min(dt, this.lunge.t) / 0.12;
        const lx = u.pos.x, lz = u.pos.z, ly = u.pos.y;
        const nx = lx + this.lunge.x * k, nz = lz + this.lunge.z * k;
        if (this.canStep(lx, lz, nx, nz, ly)) {
          u.pos.x = nx; u.pos.z = nz;
          army.collide(u, dt);
          if (!this.canStep(lx, lz, u.pos.x, u.pos.z, ly)) { u.pos.x = lx; u.pos.z = lz; }
          u.pos.y = groundAt(rt.world, u.pos.x, u.pos.z, ly);
        }
        this.lunge.t -= dt;
      }

    }
    if (this.mounted && this.horseStopUntil > rt.t) {
      this.pending = null; this.buffer = 0; this.chargeT = 0; u.pAtk = null;
      this.cd = Math.max(this.cd, 0.2);
    }
    // ---- 攻撃 ----
    if (u.climb || this.knockT > 0 || this.staggerT > 0.5 || u.stagger > 0.5) this.cancelAttack();
    if (this.assistImpact) {
      const a = this.assistImpact; a.t -= dt;
      if (a.t <= 0 && (!this.lunge || this.lunge.t <= 0) && Math.abs(angleDiff(u.heading, a.h)) < 0.15) { this.assistImpact = null; this.strike(a.kind, a.third, false, true); }
      else if (a.t < -0.5) this.assistImpact = null;
    }
    const impact = this.swingImpact;
    if (impact && u.swing !== impact.swing) this.swingImpact = null;
    else if (impact && impact.swing.t + dt >= impact.swing.dur * impact.swing.at) { this.swingImpact = null; this.strike(impact.kind, impact.third, true); }
    if (!treating && !u.climb && !(this.knockT > 0) && !(this.staggerT > 0.5) && !(u.stagger > 0.5) && !(this.mounted && this.horseStopUntil > rt.t)) {
    this.cd -= dt;
    this.comboT -= dt;
    this.inCombatT -= dt;
    this.counterT -= dt;
    this.buffer -= dt;
    if (u.alive) this.updateTells(dt);
    // 押した時に、構えから（構えている・解いた直後 0.4 秒）かを覚える
    const attackAction = input.leftPressed && !rt.flags?.carry && rt.def.attackAction?.(rt);
    // K254：携帯の刀の振り（向き＝上段・袈裟・逆袈裟・横薙ぎ・突き、速さ＝重さ）。phone_sword.js が input.phoneSwing に入れる
    const phSw = input.phoneSwing; if (phSw) input.phoneSwing = null;
    if (attackAction) this.cancelAttack();
    else if (input.leftPressed) { this.phoneSw = phSw || null; this.buffer = Math.max(isTouch ? 0.32 : 0.22, Math.min(0.55, (this.cd > 0 ? this.cd : 0) + (this.pending ? this.pending.t : 0) + 0.12)); this.chargeT = 0; this.pressGrd = this.guard || this.time - (this.guardOffT ?? -9) < 0.4; }
    // 竹束などを担いでいる間（戦の定義の flags.carry）は、両手がふさがって突けない
    if (this.rt.flags && this.rt.flags.carry) {
      if (input.leftPressed && !(this.carryWarnT > this.rt.t)) { this.carryWarnT = this.rt.t + 8; this.rt.hud.flash('担いでいる間は突けない（据えてから）', 'dim'); }
      this.cancelAttack();
    }
    // K357④（kaito 12/23「足し物は止めずに作る＝鉄砲の台尻で叩く技を足す」）：鉄砲を持つ時、すぐ目の前に敵がいる間だけ、同じ釦が台尻の一撃になる。
    //   釦も説明も増やさない。離れた敵には今まで通り構えて撃つ。叩いた指を離すまでは構えない（離した時に弾が出ないように）。?k357b=0 で前
    if (this.buttHold && !input.left && !this.pending) this.buttHold = false;
    if (K357B && this.weapon === 'gun' && input.leftPressed && !attackAction && !rt.flags?.carry && !this.shot && !this.mounted && !this.pending && this.cd <= 0 && u.alive &&
        !(this.knockT > 0) && !(this.staggerT > 0) && this.rt.army.enemiesInArc(u.pos, u.heading, this.meleeReach('butt'), this.meleeHalf('butt'), u.team).length) {
      this.rangedIdle(); u.reload = null; this.aiming = false; this.buttHold = true;
      this.pending = { t: 0.12, kind: 'butt', third: false }; this.cd = 0.6; this.inCombatT = 3;
      this.sta = Math.max(0, this.sta - 5); this.staDelay = 0.5;
    }
    // 火縄銃・弓：左で撃つ・射る（槍・刀の攻めは出さない）
    if (this.buttHold) this.buffer = 0;
    else if (!attackAction && (this.weapon === 'gun' || this.weapon === 'bow') && !rt.flags?.carry) { if (this.k89?.applied) uttaPeel(this, () => this.rangedUpdate(dt, input)); else this.rangedUpdate(dt, input); this.buffer = 0; }
    else this.rangedIdle();
    // 近接は押した時の一撃だけ。長押しや離した時の追加攻撃は作らない。
    const blade = this.weapon === 'spear' || this.weapon === 'sword';
    this.chargeT = 0; this.charging = false; this.chargeCue = false;
    if (blade && !rt.flags?.carry && this.buffer > 0 && this.cd <= 0 && !this.pending && this.dodgeT <= 0) {
      this.buffer = 0;
      // 槍は押すたびに突き・突き・横払いを繰り返す。
      let kind = this.autoMeleeKind();
      // K320：カメラの握った手・携帯の振りの向きで槍の技を選ぶ（突く＝突き・横＝払い・振り下ろす＝叩きつけ）
      if (this.weapon === 'spear' && this.phoneSw) { if (kind) kind = SPEAR_SWING[this.phoneSw.k] || kind; this.phoneSw = null; }
      if (this.weapon === 'spear') {
        if (this.sta >= 0) {   // 疲れ切っても突ける（遅くなるだけ。kaito 11/1 L）
          this.combo = this.comboT > 0 ? this.combo + 1 : 1;
          const third = this.combo >= 3;
          this.sta -= kind === 'spin' ? Math.min(this.sta, 12) : kind === 'sweep' || kind === 'slam' ? Math.min(this.sta, 9) : 7;   // 11/6 kaito：数回突いて棒が尽きない（十回ほどで半分残る）
          this.staDelay = 0.5;
          // 回しは振りかぶりが長く、戻りも長い（周り全員へ当たる分の間）
          this.pending = { t: kind === 'spin' ? 0.2 : kind === 'sweep' ? 0.08 : 0.12, kind, third: third || kind === 'slam', dir: 1 };
          this.cd = (kind === 'spin' ? 0.82 : kind === 'slam' ? 0.6 : kind === 'sweep' ? 0.48 : 0.42) * this.spearCd;
          if (third || kind === 'spin') this.combo = 0;
          this.comboT = this.cd + 0.65;
        }
      } else if (this.sta >= 0) {
        this.sta = Math.max(0, this.sta - 3); this.staDelay = 0.4; u.kata3 = false;
        // 刀も押すだけ。続けた一撃は自然に切り返す。
        if (this.phoneSw) {
          // 携帯を振った向きのままの技を出す（連打の段は数えない）。速く振るほど重く、戻りは少し短い
          const ps = this.phoneSw; this.phoneSw = null;
          this.slashK = ps.k === 'gyaku' ? 'gyaku' : 'kesa';
          this.pending = { t: 0.06, kind: ps.k === 'kesa' || ps.k === 'gyaku' ? 'slash' : ps.k, third: false };
          this.phonePow = ps.pow || 1;
          this.cd = ps.k === 'kara' ? 0.42 : 0.3; this.comboT = 0.7; this.kCombo = 0;
        } else {
          this.kCombo = this.comboT > 0 ? (this.kCombo || 0) + 1 : 1;
          const third = this.kCombo >= 3 && this.sta >= 4;
          this.slashK = third ? 'kesa' : this.kCombo === 2 ? 'gyaku' : 'kesa';
          u.kata3 = third;   // 12/28 三太刀目は胴斬りの形（army_anim.js の KATA1228）
          if (third) { this.kCombo = 0; this.sta -= 2.5; this.techNote('kesa'); } else if (this.kCombo === 2) this.techNote('kaeshi');
          this.pending = { t: third ? 0.16 : 0.1, kind: 'slash', third };
          this.cd = third ? 0.62 : this.kCombo === 2 ? 0.26 : 0.4;
          this.comboT = 0.7;
        }
      }
      // 息が上がると腕が重い：気力が三割を切ると、振りの出も戻りも遅くなる（いちばん切れた時で 1.35 倍）
      this.sta = Math.max(0, this.sta);
      const tiredK = 1 + Math.max(0, 0.3 - this.sta / this.maxSta) / 0.3 * 0.35 + (this.sta <= 0.5 ? 0.3 : 0);
      if (tiredK > 1.01) { this.cd *= tiredK; if (this.pending) this.pending.t *= tiredK; }
      // 空振りでも次の技を待たせる戻りは半秒まで。気力の消費・回復は変えない。
      if (this.pending) this.cd = Math.min(this.cd, this.pending.t + 0.5);
      this.inCombatT = 3;
    }
    if (this.pending) {
      this.pending.t -= dt;
      // 構えから溜める動き（刀は振りかぶり、槍は引いて溜める）を見せる
      const p0 = this.pending;
      if (!p0.dur) p0.dur = Math.max(0.05, p0.t + dt);
      const pk = p0.kind === 'slash' ? this.nextSlash() : p0.kind === 'kthrust' ? 'tsuki' : p0.kind === 'nagi' ? 'yoko' : p0.kind === 'kara' ? 'kara' : p0.kind === 'spin' ? 'spinW' : p0.kind === 'sweep' ? 'sweep' : p0.kind === 'slam' ? 'slam' : p0.kind === 'butt' ? 'butt' : p0.kind === 'hook' ? 'hook' : 'thrust';
      const pose = this.meleePose; pose.kind = pk; pose.t = p0.t; pose.dur = p0.dur; u.pAtk = pose;
      if (this.pending.t <= 0) {
        const p = this.pending;
        this.pending = null;
        u.pAtk = null;
        this.pendDir = p.dir || 1;
        this.strike(p.kind, p.third);
      }
    }
    }
    this.trailTick(dt);
    // 穂先を相手に合わせる（近すぎれば柄を繰り込む）ための相手
    u.fitT = this.lock && this.lock.alive ? this.lock : this.aimed;

    // ---- 照準の状態（HUD用） ----
    // 間合いの予告は十分の一秒ごと。命中の保証ではなく、刃・射線・向き直りを分ける。
    const kind = this.previewMeleeKind();
    if (!(this.rangeAt > rt.t) || Math.abs(angleDiff(this.rangeHeading ?? u.heading, u.heading)) > 0.15 || this.rangeWeapon !== this.weapon || this.rangeKind !== kind) {
      this.rangeAt = rt.t + 0.1; this.rangeHeading = u.heading; this.rangeWeapon = this.weapon; this.rangeKind = kind;
      this.updateRangeCue(kind);
    }
    this.aimT = (this.aimT || 0) - dt;
    if (this.aimT <= 0 || (this.aimed && (!this.aimed.alive || this.aimed.woundOut || this.aimed.fleeing))) { this.aimT = 0.15; this.aimed = this.lock || this.aimEnemy(14); }

    // ---- 倒れた敵の鉄砲を拾う（近づくと「鉄砲を拾う」。E／指の端末は丸の釦） ----
    // 囲まれた知らせ（12 秒に一度）
    if (u.mobbed && !(this.mobWarnT > rt.t)) { this.mobWarnT = rt.t + 12; rt.bark(rt.def.battleVoices?.lines?.ally?.encircle2?.[0] || '囲まれたぞ！', true); }
    // 深手への知らせは一度。三割以上へ持ち直しても、再掲は一度まで。
    if (u.hp >= u.maxHp * 0.3) this.lowHpWarned = false;
    if (u.hp < u.maxHp * 0.3 && !this.lowHpWarned && (this.lowHpWarnN || 0) < 2 && !(this.lowHpWarnT > rt.t)) {
      this.lowHpWarned = true; this.lowHpWarnN = (this.lowHpWarnN || 0) + 1; this.lowHpWarnT = rt.t + 30;
      rt.bark(this.lastHit?.ranged && rt.t - this.lastHit.t < 8 ? '深手だ！　矢玉を避け、塀や屋敷の陰へ退け' : '深手だ！　組の者のいる所まで退け', true);
    }
    this.pickT = (this.pickT || 0) - dt;
    if (this.pickT <= 0 && !this.mounted) { this.pickT = 0.3; this.findGunPickup(); this.findBowPickup(); }

    // 11/19 cloud-08（山中城 look 150秒：倒れた馬の胴に本人の足が埋まって見えた）：倒れた馬（army.fallenHorses）の胴の上に立たず、ゆるく外へ寄る。
    //   馬の胴は向きに沿った長さ二m余り・幅一m余りの棒と見なす。馬上・登り・運び中は除く。数は戦に数頭なので毎コマ回しても軽い
    if (!this.mounted && !u.climb && rt.army.fallenHorses?.length) for (let _a = rt.army.fallenHorses, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      const h = o.h; if (!h?.parent) continue;
      const hx = h.position.x, hz = h.position.z, dx0 = u.pos.x - hx, dz0 = u.pos.z - hz;
      if (dx0 * dx0 + dz0 * dz0 > 9 || Math.abs(h.position.y - u.pos.y) > 1.2) continue;
      const fx = Math.sin(h.rotation.y), fz = Math.cos(h.rotation.y), along = Math.max(-1.1, Math.min(1.1, dx0 * fx + dz0 * fz));
      const qx = u.pos.x - (hx + fx * along), qz = u.pos.z - (hz + fz * along), d = Math.hypot(qx, qz);
      if (d >= 1.0) continue;   // 横倒しの馬は背から腹と脚まで一m ほど（0.75 では足が胴の陰に隠れた・look 0.76m）
      const k = Math.min(1.0 - d, 3 * dt);
      const ox = u.pos.x, oz = u.pos.z;
      if (d < 1e-3) { u.pos.x += -fz * k; u.pos.z += fx * k; } else { u.pos.x += qx / d * k; u.pos.z += qz / d * k; }
      // 11/19 K168（箕作 600秒・本人が棒立ちのまま塀の線を 0.02m 跨いだ）：この寄りは押し戻しを通らないので、建物・塀の内へ入る・線を跨ぐ時は寄らない
      const A = rt.army;
      if ((A.solids?.length && (A.solidBlocked(u, u.pos.x, u.pos.z) || A.solidCrossed(u, ox, oz, u.pos.x, u.pos.z))) || (A.structs?.length && A.structNear?.(u, u.pos.x, u.pos.z))) { u.pos.x = ox; u.pos.z = oz; }
    }
    if (F15BOX && u.alive && !this.mounted && !u.climb && !u.perch && !u.downed && rt.army.solids?.length) {
      const bx = this._f15box || (this._f15box = { x: u.pos.x, z: u.pos.z, t: 0 });
      if (this.idleIn < 0.5 && Math.hypot(u.pos.x - bx.x, u.pos.z - bx.z) < 0.05) bx.t += dt; else { bx.t = 0; bx.x = u.pos.x; bx.z = u.pos.z; }
      if (bx.t > 3) {
        bx.t = 0; const A = rt.army;
        let shut = A.solidBlocked(u, u.pos.x, u.pos.z);
        for (let k = 0; shut && k < 8; k++) { const a = k * Math.PI / 4; if (!A.solidBlocked(u, u.pos.x + Math.sin(a) * 0.5, u.pos.z + Math.cos(a) * 0.5)) shut = false; }
        // 箱の中では army.solidEscape も壁の線（wallBetween）を跨ぐ所を捨てて出せなかったので、跨ぎを見ずに足もとの高さが近い空きを近い順に探す
        if (shut) out: for (let r = 0.75; r <= 8; r += 0.5) for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8, x = u.pos.x + Math.sin(a) * r, z = u.pos.z + Math.cos(a) * r;
          if (rt.world.walkable?.(x, z) === false || A.solidBlocked(u, x, z) || Math.abs(rt.world.heightAt(x, z) - u.pos.y) > 1.6) continue;
          if (V1PIN) { this._pinG = { x0: u.pos.x, z0: u.pos.z, x, z, t: 0, T: r / 4 }; break out; }   // 下の動けない救いと同じ滑り（稲葉山 615 秒：ここだけ一コマで 2.8m 飛んだ）
          u.pos.x = x; u.pos.z = z; u.pos.y = groundAt(rt.world, x, z, u.pos.y); u._cpx = x; u._cpz = z;
          break out;
        }
      }
    }
    // K1756-66（T15・docs/specs/t15e_ugokenai_1229.md・?k1756t15=0 で前）：杭・丸太・倒れた馬・塀の角に乗り上げて、移動の操作を続けても動けない人を出す（全戦の一か所）。
    //   十二秒 一歩半も動けず、六m 内に敵がいない（斬り合いで押し合っているのではない）時だけ、壁の線を跨がない近い空きへ。行き先へは運ばない
    // 小谷（def.pinnedRescue）は前から入っていた受け皿（T15・?t15=0 で前）なので入のまま。ほかの戦は ?k1756t15=0 の時は切
    if ((PINNED || rt.def.pinnedRescue && PIN_ODANI) && u.alive && !this.mounted && !u.climb && !u.perch && !u.downed && !rt.over && (this.inX || this.inZ)) {
      const bx = this._pin || (this._pin = { x: u.pos.x, z: u.pos.z, t: 0 });
      if (Math.hypot(u.pos.x - bx.x, u.pos.z - bx.z) > 1.5) { bx.t = 0; bx.x = u.pos.x; bx.z = u.pos.z; }
      else if ((bx.t += dt) > 12) {
        bx.t = 0; const A = rt.army;
        if (!A.units.some((o) => o.alive && o.team !== u.team && !o.isStruct && !o.fleeing && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 6)) {
          out: for (let r = 2; r <= 8; r += 1.5) for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8, q = { x: u.pos.x + Math.sin(a) * r, y: u.pos.y, z: u.pos.z + Math.cos(a) * r };
            if (rt.world.walkable?.(q.x, q.z) === false || A.solids?.length && A.solidBlocked(u, q.x, q.z) || Math.abs(groundAt(rt.world, q.x, q.z, u.pos.y) - u.pos.y) > 1.6 || A.wallBetween(u.pos, -1, q)) continue;
            if (V1PIN) { this._pinG = { x0: u.pos.x, z0: u.pos.z, x: q.x, z: q.z, t: 0, T: r / 4 }; break out; }
            u.pos.x = q.x; u.pos.z = q.z; u.pos.y = groundAt(rt.world, q.x, q.z, u.pos.y); u._cpx = q.x; u._cpz = q.z; u.mesh?.position.copy(u.pos); bx.x = q.x; bx.z = q.z;
            break out;
          }
        }
      }
    } else if (this._pin) this._pin.t = 0;
    // 滑らせる間は始めの所からの割合で置く（杭や丸太の当たりが毎コマ押し戻しても、必ず着く）
    if (this._pinG) {
      const G = this._pinG;
      if (!u.alive || rt.over || this.mounted || u.downed) this._pinG = null;
      else {
        const k = Math.min(1, (G.t += dt) / G.T);
        u.pos.x = G.x0 + (G.x - G.x0) * k; u.pos.z = G.z0 + (G.z - G.z0) * k; u.pos.y = groundAt(rt.world, u.pos.x, u.pos.z, u.pos.y); u._cpx = u.pos.x; u._cpz = u.pos.z; u.mesh?.position.copy(u.pos);
        if (k >= 1) { this._pinG = null; if (this._pin) { this._pin.x = u.pos.x; this._pin.z = u.pos.z; this._pin.t = 0; } }
      }
    }
    // 旗の近くまで退くと、操作せず少しずつ命を戻す。
    this.updateTreatment(dt);
    this.rallyCd -= dt;
    // 揺れは直線でなく、ばねのように速く減って尾を引く
    this.shake = Math.max(0, this.shake * Math.exp(-dt * 3.2) - dt * 0.12);
    this.updateSquad(dt);
    // 討たれない武将に手傷を負わせた（units.js の generalWounded が woundQ に積む）
    if (army.woundQ && army.woundQ.length) for (const w of army.woundQ.splice(0)) this.generalWounded(w.u, w.src);
    if (this.lock && this.lock.woundOut) { this.lock = null; this.wheelAcc = 0; }
  }
}
// 役目ごとのファイルに分けた手を Player へ戻す（class の手と同じく数えない手として。10/27 分け直し）
for (const part of [PlayerMove, PlayerHurt, PlayerRanged, PlayerMelee, PlayerCommand, PlayerView, PlayerCamera]) for (const k of Object.getOwnPropertyNames(part.prototype)) if (k !== 'constructor') Object.defineProperty(Player.prototype, k, Object.getOwnPropertyDescriptor(part.prototype, k));
