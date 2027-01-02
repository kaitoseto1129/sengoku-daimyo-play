// Player の手のうち「視界（壁・旗・味方の透け・一人称の隠し・見る向き）」（player.js から分けた。中身は同じ。Player.prototype へ戻すのは player.js の終わり）
import { K1553, hinawaShow, hinawaHide } from './k1553_hinawa.js';
import { k1438On, k1443View } from './k1438_buttons.js';
import { UX } from './unit_x.js';
import * as THREE from 'three';
import { RIDE, angleDiff, K1214_GEAR, CAM_LENS_SPEAR, CAM_LENS_HELD, CAM_LENS_BODY } from './units.js';
import { F12O } from './f12_opaque.js';
import { POST, edgeDark, speedStreaks } from './post.js';
import { sfx, setScene } from './audio.js';
import { S, saveSettings, reduceMotion } from './settings.js';
import { isTouch } from './touch.js';
import { setFpCut, setFpArm } from './humans.js';
const V1BOU = typeof location === 'undefined' || !/[?&]v1bou=0(&|$)/.test(location.search);
// 落ち槍（石突〜穂先の一本）が画面の中に写る長さ（画面の幅を 1 とする）。斜めも数える・カメラの後ろへ回る端は手前で切る
const _bA = new THREE.Vector3(), _bB = new THREE.Vector3();
export function litterCross(o, cam) {
  const w = o.userData; o.updateMatrixWorld();
  _bA.set(0, 0, w.butt ?? -0.3).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse); _bB.set(0, 0, w.tip ?? 1).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
  const n = -(cam.near || 0.1); if (_bA.z > n && _bB.z > n) return 0;
  if (_bA.z > n) _bA.lerp(_bB, (_bA.z - n) / (_bA.z - _bB.z)); else if (_bB.z > n) _bB.lerp(_bA, (_bB.z - n) / (_bB.z - _bA.z));
  _bA.applyMatrix4(cam.projectionMatrix); _bB.applyMatrix4(cam.projectionMatrix);
  let t0 = 0, t1 = 1; const dx = _bB.x - _bA.x, dy = _bB.y - _bA.y;
  for (const [p, q] of [[-dx, _bA.x + 1], [dx, 1 - _bA.x], [-dy, _bA.y + 1], [dy, 1 - _bA.y]]) { if (!p) { if (q < 0) return 0; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); } }
  return t1 <= t0 ? 0 : Math.hypot(dx, dy / (cam.aspect || 2)) * (t1 - t0) / 2;
}
const _fpH0 = new THREE.Vector3(), _fpH1 = new THREE.Vector3();
import { NAKA, nakaCamClamp } from './naka.js';
import { deckAt, FL } from './floors.js';
import { cameraWallBlocked as sightWallBlocked, inouSignHeight } from './battle_sight.js';
import { flagBlocksView as flagMeshBlocksView } from './units_flags.js';
import { _fpS, hideCameraEnemy, hideFirstPersonWeapon, _cT, _cW, _cLk, _WORLD_UP, _downRotation, _downGoalRotation, _PF_OFFSETS, _cUP, camBlockSphere, camBlockWorld, camBlockVisible, CAM_NEAR_PROJECTION, CAM_NEAR_FOOT, CAM_NEAR_BODY, CAM_NEAR_SCREEN_CUT, CAM_NEAR_CLEAR_DEPTH, CAM_NEAR_SLAB, CAM_NEAR_FADE, camNearMesh, camGrid, camBlockRaycast, camIdxLean, cameraGroundAt, terrainSideClear, terrainCameraClamp , CAM_NEAR_LANE, F66_TRI, f66TriMesh } from './player.js';
import { LANE2, MARU, soldierMask, f17Sync } from './camnear_mask.js';
import { V1218 } from './play_voice_1218.js';   // 12/18 遊んだ人の声（?v1218=0 で前）
const K0102JB = !/[?&]k0102jb=0(&|$)/.test(globalThis.location?.search || '');   // 01/02 本人を丸ごと隠す古い決まり（横 1.5m）を V1218 に任せる
import { uttaDodge, uttaFog } from './k1889_utta.js';
// 12/28 F81（K1228GIFU・1.14 岐阜の作り捨ての一番の持ち主）：カメラの当たりの拾い直し（半秒ごと）で、束（InstancedMesh）の球を全部の本数で毎回計り直していた
//   （岐阜 100 秒で作り捨て約 190MB＝全体の 14%・多くは城の BatchedMesh）。InstancedMesh は instanceMatrix.version、BatchedMesh は置き場の絵（_matricesTexture）の version が変わった時だけ計り直す。旗は F84 の ?f84open=1（既定は切）
const F84OPEN_CB = typeof location !== 'undefined' && /[?&]f84open=1\b/.test(location.search) && (typeof location === 'undefined' || !new RegExp('[?&]f84x=[^&]*\\bcam\\b').test(location.search));   // 12/28 F86：?f84x=cam で束の中のこの直しだけ外す（岐阜で束の JS の山が +40MB・どれが上げるかを一つずつ外して測る）
const F15EYE_Q = typeof location !== 'undefined' && /[?&]f15eye=1(&|$)/.test(location.search), F15EYE = () => F15EYE_Q || !!globalThis.__apx?.f15eye;   // 12/27 F15：目の位置を骨の姿勢に依らせない確かめ（既定は切）
const SLAB_OVER_OFF = typeof location !== 'undefined' && /[?&]k111slab=0/.test(location.search);   // 12/04 クラウド F10：?k111slab=0 で前（見下ろしの時も屋根の裾を残す）
const GD_OFF = typeof location !== 'undefined' && /[?&]k1216gd=1(&|$)/.test(location.search);
// 12/19 F59（?f59mon=1・既定は切・1.11 黒い三角の残り）：開いた門の扉の葉（props.js の tobira・userData.f59DoorLeaf）の板の中に本人が立つと、頭からカメラへの線が
//   すぐ扉に当たってカメラが頭まで寄り、頭のすぐ前の扉の板が画面を埋めた（伏見 (0, 4) の門・扉の付け根に立った時）。体のそばでは帯の抜きも効かない（体が 0.5m より近い）。
//   頭が扉の板の箱（0.35m の余白）の中にある間だけ、その葉をカメラの当たりに数えない＝カメラは普段の遠さに戻り、手前の板は今の帯の抜きで抜ける。形・描く回数は同じ
const F59_MON = typeof location !== 'undefined' && /[?&]f59mon=1(&|$)/.test(location.search);
const _f59mInv = new THREE.Matrix4(), _f59mP = new THREE.Vector3(), _f59mH = new THREE.Vector3();
function f59HeadInLeaf(o, head) {
  if (!o.userData.f59DoorLeaf) return false;
  const gm = o.geometry; if (!gm.boundingBox) gm.computeBoundingBox();
  _f59mP.copy(head).applyMatrix4(_f59mInv.copy(o.matrixWorld).invert());
  const b = gm.boundingBox, e = 0.35;
  return _f59mP.x > b.min.x - e && _f59mP.x < b.max.x + e && _f59mP.y > b.min.y - e && _f59mP.y < b.max.y + e && _f59mP.z > b.min.z - e && _f59mP.z < b.max.z + e;
}
const NEAR_FLAG_OFF = typeof location !== 'undefined' && /[?&]k111tri=0/.test(location.search);   // 12/04 クラウドす：?k111tri=0 で前（近い大旗の既定の避けを切る）
// 11/21 K564：Math.hypot は平方根の十倍遅い（箕作で一更新に三万五千回）。よく通る所は二つの数の平方根で同じ距離を出す
const hyp2 = (a, b) => Math.sqrt(a * a + b * b);
// K1220UMA（12/20 kaito 関ヶ原の馬上の写真 seki_uma_1220：カメラが本人と馬の体の中に入り、手前に馬の頭の裏・鐙と手綱の輪・刀・自分の大袖の板が大きく映った）：
//   馬上は一人称にしない（覚えた一人称・V の切り替えでも、乗っている間は背中から見る三人称。降りれば元の見方へ）。?k1220uma=0 で前
import { BAJOU } from './bajou1230.js';   // 12/30 馬上の一人称（?bajou=1）
import { fpBodyOn, fpBodyOff } from './k2009_fpbody.js';   // 1/01 K2009 一人称で自分の足軽の体が画面の下を塞ぐ（?k2009=0 で前）
const K1220UMA = typeof location === 'undefined' || !/[?&]k1220uma=0(&|$)/.test(location.search);
const UMA1227FP = typeof location === 'undefined' || !/[?&]uma1227fp=0(&|$)/.test(location.search);   // 12/27 docs/specs/uma_kururu_1227.md ④
const SPLINE1206 = typeof location === 'undefined' || !/[?&]spline1206=0(&|$)/.test(location.search);   // 12/06 倒した槍・馬上の自分の槍の線
const K248_ON = typeof location === 'undefined' || !/[?&]k248=0(&|$)/.test(location.search);   // 12/10 クラウドす おかしい所 248：背に担いだ物の近い避け
const _spearBox = new THREE.Box3();   // 手前の長柄の測り（毎コマ new しない）
// 12/06 K787（kaito の写真・関ヶ原 k06 任務5・馬上の一人称）：画面の下から地平まで太い黒と茶の帯と白い刃が大きく写った。
//   すぐ脇を駆ける騎馬・槍の手の長柄（敵も・倒れた兵の落ち槍も）が目の数十 cm を通ると、一本の柄が画面を貫く帯になる。
//   一人称の間は、敵味方・生死を問わず、得物・旗竿のどこかが目の 0.9m 内に来た物を描く間だけ避ける（当たり・兵は変えない）。?k787=0（または __apx.k787off）で前
const FP_POKE_OFF = typeof location !== 'undefined' && /[?&]k787=0\b/.test(location.search);
const FP_POKE_R = 0.9;
// 12/09 クラウドせ K787 の続き：段5・馬上・一人称を描かずに調べると（_k787_band_probe.mjs）、構えた自分の槍が画面の右寄り（真ん中の外）を下の端から地平の上まで貫くコマがあり、
//   真ん中の三割五分だけを見る poleFromBottom から漏れていた。目の 1m 内から下の端を越えて伸びる自分の槍は、左右の位置を問わず振っていない間だけ描かない。?k787side=0 で前
const K787_SIDE = !(typeof location !== 'undefined' && /[?&]k787side=0\b/.test(location.search));
const K809_NEW = !(typeof location !== 'undefined' && /[?&]k809=0\b/.test(location.search));   // 12/07 K809：見通しの巡りで兵の体の中へ降りない（?k809=0 で前）
const F58NEAR_Q = typeof location !== 'undefined' && /[?&]f58near=1\b/.test(location.search);
const f58NearOn = () => F58NEAR_Q || !!(globalThis.__apx && globalThis.__apx.f58near);   // __apx.f58near：同じコマの前後の写真だけ   // 12/23 F58：近い兵の得物を隠さず、カメラを寄せる（既定は切）
const _f58E = new THREE.Vector3();
const F58_SIDE = [0, 0.18, -0.18, 0.35, -0.35, 0.5, -0.5], F58_LIFT = [0, 0.25, 0.4];
const F58_SIDE_R2 = (1.7 + 0.9) ** 2;
// 12/24 F12（?f12near=1・既定は切・パソコンだけ。iPhone・iPad の触れる画面は変えない）：三人称のカメラの近い面を 0.35m→0.25m に下げ（player_camera.js）、
//   その分、手に持つ得物を「レンズに触れる」と見て隠す近さも 0.6m→0.5m に縮める（隠さずに描ける柄を増やす）
const F12NEAR_Q = typeof location !== 'undefined' && /[?&]f12near=1(&|$)/.test(location.search);
const f12NearOn = () => (F12NEAR_Q || !!(globalThis.__apx && globalThis.__apx.f12near)) && !isTouch;
const lensHeld = () => f12NearOn() ? CAM_LENS_HELD - 0.1 : CAM_LENS_HELD;
// 12/24 F19（?f19cam=1・既定は切・司令塔の振り：味方が詰まって ?f58near の寄せが 0.05〜0.28m しか取れない人取橋・伊達の小田原・一宮）：
//   寄せの後でも体ごと隠れる味方が残る時、カメラを肩越しに上げる（0.3m・0.5m）・横へ肩の分（0.3m）ずらす「見る側」の手で減るかを試す。見る先は本人の胸のまま
const F19CAM_Q = typeof location !== 'undefined' && /[?&]f19cam=1\b/.test(location.search);
const f19CamOn = () => F19CAM_Q || !!(globalThis.__apx && globalThis.__apx.f19cam);
const F19CAM_C = [[0, 0.3], [0.3, 0.3], [-0.3, 0.3], [0, 0.5], [0.3, 0.5], [-0.3, 0.5]];
const F15YOKE_Q = typeof location !== 'undefined' && /[?&]f15yoke=1(&|$)/.test(location.search);
const f15YokeOn = () => F15YOKE_Q || !!(globalThis.__apx && globalThis.__apx.f15yoke);   // __apx.f15yoke：同じコマの前後の写真だけ
const F15Y_GAP = +((typeof location !== "undefined" && (location.search.match(/[?&]f15ygap=([0-9.]+)/) || [])[1]) || 0.12);   // 筒の外に置く余り（m・?f15ygap で試す）
const F15Y_RATE = +((typeof location !== 'undefined' && (location.search.match(/[?&]f15yrate=([0-9.]+)/) || [])[1]) || 1);   // よけの速さ（一秒の割合・?f15yrate で試す）
const F15Y_MAX = 1.8;   // よけの最大（m）
const F15Y_DIRS = (x, z) => [[x, 0, z], [-x, 0, -z], [x * 0.8, 0.6, z * 0.8], [-x * 0.8, 0.6, -z * 0.8], [0, 1, 0]];   // 横（画面の右・左）・斜め上・真上
const _f15W = new THREE.Vector3(), _f15Y = new THREE.Vector3(), _f15C = new THREE.Vector3(), _f15E = new THREE.Vector3();
// 12/19 F20：近い味方の指物を隠さず薄める案。12/31 Kaito（kaito 12/31 田野の写真「手前の本物の兵は背の旗が消え」＝判断待ちだった F20 の決め）：既定へ。
//   隠すのは布がレンズに触れる（0.6m）・竿が画面を割る・画面の 24% を越える時だけ、ほかは点描で薄めて残す。?f20fade=0 で前（隠す）
const F20FADE = !(typeof location !== 'undefined' && /[?&]f20fade=0(&|$)/.test(location.search));
const K1211_12 = !(typeof location !== 'undefined' && /[?&]k1211_12=0\b/.test(location.search));   // 12/11 クラウドす kaito_play_1211 の12（近い味方の槍・旗を丸ごと消さない）
const TP_POKE_OFF = typeof location !== 'undefined' && /[?&]k1207bou=0\b/.test(location.search), TP_POKE_R = 1.5;
const _pokeLocal = new WeakMap(), _pokeInv = new THREE.Matrix4(), _pokeM = new THREE.Matrix4(), _pokeB = new THREE.Box3(), _pokeV = new THREE.Vector3();
// 部品の手もとの向きでの箱（柄の長さの向きに細い箱）は一度だけ測り、目との近さは毎コマ目を部品の向きへ移して測る（斜めの長柄の大きな世界の箱で誤らない）
function pokeDist(part, eye) {
  let lb = _pokeLocal.get(part);
  _pokeInv.copy(part.matrixWorld).invert();
  if (!lb) {
    lb = new THREE.Box3();
    // 子の世界の行列は描かれていない間（遠い・束で描く兵）古いままのことがあるので、部品から子までの手もとの行列を掛け合わせて測る
    part.traverse((q) => {
      if (!q.isMesh || !q.geometry) return;
      if (!q.geometry.boundingBox) q.geometry.computeBoundingBox();
      _pokeM.identity();
      for (let z = q; z && z !== part; z = z.parent) { if (z.matrixAutoUpdate) z.updateMatrix(); _pokeM.premultiply(z.matrix); }
      _pokeB.copy(q.geometry.boundingBox).applyMatrix4(_pokeM);
      lb.union(_pokeB);
    });
    _pokeLocal.set(part, lb);
  }
  if (lb.isEmpty()) return Infinity;
  return lb.distanceToPoint(_pokeV.copy(eye).applyMatrix4(_pokeInv)) * part.matrixWorld.getMaxScaleOnAxis();
}

// 幕も視点だけは遮る。敵の発見や攻撃の見通しは従来のまま。
const cameraWallBlocked = (rt, a, b) => sightWallBlocked(rt, a, b, a.y, b.y, true, true);

// 12/25 F12（?f12cam=1・既定は切）：馬上のカメラが近い味方の体（半径 0.4m の筒・足もと〜頭）の中に入る時だけ、カメラを上と本人の側（手前）へ逃がす
//   （伊達の小田原 if12：坂の上の味方の脚がレンズを覆い、その槍の柄がレンズ内で消えた）。上げ幅はばねで寄せ、出た後はゆっくり戻す（一コマで跳ねない）
const F12CAM = typeof location !== 'undefined' && /[?&]f12cam=1(&|$)/.test(location.search);
const F19KAME = typeof location !== 'undefined' && /[?&]f19kame=[12]/.test(location.search);
const F19KAME2 = typeof location !== 'undefined' && /[?&]f19kame=2/.test(location.search);   // 12/25 F19 ?f19kame=2（既定は切・=1 の全部に足す）：味方が手に持つ得物の柄がレンズに触れる近さなら、カメラを柄から離す（下の cameraOffHeld）
// 得物の手もとの箱で、目に一番近い所（世界）。pokeDist と同じ箱を使う（先に pokeDist を呼んで箱を作っておく）
function pokeNear(part, eye, out) { const lb = _pokeLocal.get(part); if (!lb || lb.isEmpty()) return null; _pokeInv.copy(part.matrixWorld).invert(); return lb.clampPoint(out.copy(eye).applyMatrix4(_pokeInv), out).applyMatrix4(part.matrixWorld); }   // 12/23 F19：cameraPastAllies
export class PlayerView {

  // 画面を十五分割し、近い壁が三分の一を超えたら肩位置を選び直す。
  wallViewBlocked(pos, look) {
    const rt = this.rt, camera = rt.camera;
    const f = this.wallViewForward || (this.wallViewForward = new THREE.Vector3());
    const r = this.wallViewRight || (this.wallViewRight = new THREE.Vector3());
    const up = this.wallViewUp || (this.wallViewUp = new THREE.Vector3());
    const end = this.wallViewEnd || (this.wallViewEnd = new THREE.Vector3());
    const near = this.wallViewNear || (this.wallViewNear = new THREE.Vector3());
    f.copy(look).sub(pos).normalize();
    r.set(f.z, 0, -f.x).normalize(); up.crossVectors(r, f).normalize();
    const top = Math.tan(camera.fov * Math.PI / 360) / camera.zoom, side = top * camera.aspect;
    let blocked = 0;
    for (let row = -1; row <= 1; row++) for (let col = -2; col <= 2; col++) {
      end.copy(f).addScaledVector(r, col * .4 * side).addScaledVector(up, row * (2 / 3) * top);
      // 軒や壁が少し離れていても、画面を覆う手前の家として拾う。
      end.normalize().multiplyScalar(8).add(pos);
      // 束ねた門・開いた扉も、壁と同じく視界の遮りに数える。
      // 既存の箱を使い、画面の中央を外れた柱や戸板も肩位置の選び直しへ渡す。
      near.copy(pos).lerp(end, .375);
      const cliff = rt.world.heightAt(near.x, near.z) > near.y - .2 ||
        rt.world.heightAt(end.x, end.z) > end.y - .2;
      if (cliff || cameraWallBlocked(rt, pos, end) ||
          (rt.world.cameraBlockFraction?.(pos, end) ?? null) !== null) {
        // 細い柱一本でも、目の前の中央を塞ぐ時は肩位置を選び直す。
        // 遠い壁は従来どおり画面全体の占有率で判断する。
        near.copy(pos).lerp(end, .375);
        const central = row === 0 && col === 0 && (cliff || cameraWallBlocked(rt, pos, near) ||
          (rt.world.cameraBlockFraction?.(pos, near) ?? null) !== null);
        blocked += central ? 6 : 1;
      }
    }
    // 中央から外れた敵の手前の柱も、肩位置の選び直しに数える。
    const enemy = rt.army.missionMarkedEnemy;
    if (enemy?.alive) {
      end.copy(enemy.pos); end.y += enemy.mounted ? 2.2 : 1.4;
      near.copy(end).sub(pos);
      const length = near.length();
      if (length > .1 && near.dot(f) / length > .4) {
        near.multiplyScalar(Math.min(1, 3 / length)).add(pos);
        if (cameraWallBlocked(rt, pos, near) ||
            (rt.world.cameraBlockFraction?.(pos, near) ?? null) !== null) blocked += 6;
      }
    }
    return blocked;
  }

  clearWallView(pos, look) {
    const rt = this.rt, u = this.u;
    // 合戦の固定カメラ（player_camera.js fixedFieldCam）は肩を替えない（kaito 11/2 夜 U）
    if (this.camFixed) { this.wallViewAt = -1; return; }
    if (!u.alive || rt.over || rt.choice || rt.game?.photo ||
        this.aiming || this.cine || this.camShot || this.overHold || this.fpWanted() ||
        this.mounted || NAKA.cur) { this.wallViewAt = -1; return; }
    const eye = this.wallViewEye || (this.wallViewEye = new THREE.Vector3());
    const candidate = this.wallViewCandidate || (this.wallViewCandidate = new THREE.Vector3());
    const offset = this.wallViewOffset || (this.wallViewOffset = new THREE.Vector3());
    const view = this.wallViewLook || (this.wallViewLook = new THREE.Vector3());
    const direction = this.wallViewDirection || (this.wallViewDirection = new THREE.Vector3());
    const candidateLook = this.wallViewCandidateLook || (this.wallViewCandidateLook = new THREE.Vector3());
    const manual = !S.autoCam || (this.lookIdle || 0) < .7;
    direction.copy(look).sub(pos);
    eye.set(u.pos.x, u.pos.y + 1.6, u.pos.z);
    // 見回している間も壁の中へ入れない。手動の向きはそのまま保つ。
    if (cameraWallBlocked(rt, eye, pos)) {
      candidate.copy(pos);
      for (let i = 1; i <= 12; i++) {
        pos.copy(candidate).lerp(eye, Math.min(1, (i + .5) / 12));
        if (!cameraWallBlocked(rt, eye, pos)) break;
      }
      if (manual) look.copy(pos).add(direction);
      this.wallViewAt = -1;
    }
    // 再検査は四回／秒。点・形・材質を毎コマ作らない。
    if (!(this.wallViewAt > rt.t && this.wallViewAt <= rt.t + .25) ||
        Math.hypot(u.pos.x - this.wallViewX, u.pos.z - this.wallViewZ) > .4) {
      this.wallViewAt = rt.t + .25; this.wallViewX = u.pos.x; this.wallViewZ = u.pos.z;
      this.wallViewActive = false;
      let best = this.wallViewBlocked(pos, look);
      if (best > 5) {
        // 進む道へ目を向ける。壁の向こうの目的地へは向けない。
        const enemy = rt.army.missionMarkedEnemy;
        const guide = rt.dodgeGuide?.valid ? rt.dodgeGuide.pos : enemy?.alive ? enemy.pos : rt.missionGuide?.pos;
        const way = guide && (rt.world.def.guideWay?.(u, guide) || guide);
        let moveX = u.vel?.x || 0, moveZ = u.vel?.z || 0;
        if (Math.hypot(moveX, moveZ) < .2 && way) { moveX = way.x - eye.x; moveZ = way.z - eye.z; }
        const d = Math.hypot(moveX, moveZ);
        if (d > .2 && S.autoCam && (this.lookIdle || 0) >= .7) {
          candidate.set(eye.x + moveX / d * Math.min(6, d), eye.y, eye.z + moveZ / d * Math.min(6, d));
          if (!cameraWallBlocked(rt, eye, candidate)) look.copy(candidate);
        }
        const length = Math.hypot(look.x - eye.x, look.z - eye.z) || 1;
        const dx = (look.x - eye.x) / length, dz = (look.z - eye.z) / length;
        // 引ける場所から試し、左右の肩、最後に本人の目元を使う。壁は越えない。
        for (let i = 0; i < 21; i++) {
          const distance = i < 3 ? 4.2 : i < 6 ? 3 : i < 9 ? 1.5 : i < 12 ? .6 : 0;
          const side = i === 12 || i % 3 === 0 ? 0 : i % 3 === 1 ? .7 : -.7;
          candidate.set(eye.x - dx * distance + dz * side, eye.y + .1, eye.z - dz * distance - dx * side);
          // 両肩が壁に近い時は、本人の周りの通れる側も探す。
          if (i >= 13) {
            const angle = Math.atan2(dx, dz) + (i - 13) * Math.PI / 4;
            candidate.set(eye.x - Math.sin(angle) * 2.4, eye.y + .25, eye.z - Math.cos(angle) * 2.4);
          }
          rt.def.clampCamera?.(rt, candidate);
          if (!terrainSideClear(rt.world, candidate.x, candidate.y, candidate.z) ||
              candidate.y < cameraGroundAt(rt.world, candidate.x, candidate.z) + .65 ||
              cameraWallBlocked(rt, eye, candidate) || (rt.world.cameraBlockFraction?.(eye, candidate) ?? null) !== null || this.camInSolid?.(candidate)) continue;   // 11/19 K168：家の当たりの四角の内（町家の中）の候補は取らない
          // 戦ごとの肩位置の条件を、最後の壁よけでも守る。
          if (rt.def.cameraBodyClear?.(rt, candidate) === false) continue;
          candidateLook.copy(manual ? candidate : look);
          if (manual) candidateLook.add(direction);
          const blocked = this.wallViewBlocked(candidate, candidateLook);
          if (blocked >= best) continue;
          best = blocked; offset.copy(candidate).sub(eye); view.copy(candidateLook).sub(eye); this.wallViewActive = true;
          if (blocked <= 5) break;
        }
      }
    }
    if (this.wallViewActive) {
      candidate.copy(eye).add(offset);
      rt.def.clampCamera?.(rt, candidate);
      if (candidate.y >= cameraGroundAt(rt.world, candidate.x, candidate.z) + .65 &&
          rt.def.cameraBodyClear?.(rt, candidate) !== false &&
          !cameraWallBlocked(rt, eye, candidate) && (rt.world.cameraBlockFraction?.(eye, candidate) ?? null) === null && !this.camInSolid?.(candidate)) {
        pos.copy(candidate);
        if (manual) look.copy(pos).add(direction);
        else look.copy(eye).add(view);
      }
    }
  }

  // カメラの目の前（視線と画面の四隅の向き、1.1m 以内）に壁・崖・斜面があるか。あれば真ん中の線から外れた物でも体の方へ寄せ、少し上げる。
  // 数値だけで計算し（入れ物を作らない）、物の当たりは camBlockHit で拾った近くの物だけを使う。
  camFrontClear(target, P, look, inRoom) {
    if (inRoom) return;
    const W = this.rt.world, D = 1.1;
    const f = this._cfF || (this._cfF = new THREE.Vector3()), r = this._cfR || (this._cfR = new THREE.Vector3()), q = this._cfQ || (this._cfQ = new THREE.Vector3());
    const blocked = () => {
      f.copy(look).sub(P);
      if (f.lengthSq() < 1e-6) return false;
      f.normalize();
      r.set(f.z, 0, -f.x);
      if (r.lengthSq() < 1e-6) r.set(1, 0, 0); else r.normalize();
      const gy = W.heightAt(P.x, P.z);
      // 本人からカメラまでの線が土塁・切岸の地面をくぐる時も寄せる（critic60 山中 18「カメラが土塁にめり込み画面一面が茶色」）
      for (let s = 1; s <= 5; s++) {
        const t = s / 6, x = target.x + (P.x - target.x) * t, z = target.z + (P.z - target.z) * t, y = target.y + (P.y - target.y) * t;
        if (y < W.heightAt(x, z) + 0.15) return true;
      }
      // 左右だけでなく画面上端の軒と下端の梁も避ける。入れ物は共用する。
      const top = Math.tan(this.rt.camera.fov * Math.PI / 360) / this.rt.camera.zoom;
      const side = top * this.rt.camera.aspect;
      for (let k = 0; k < 9; k++) {
        const a = k === 0 || k > 6 ? 0 : (k & 1 ? side : -side);
        const b = k === 0 || k < 3 ? 0 : k < 5 || k === 7 ? top : -top;
        q.copy(f).addScaledVector(r, a).addScaledVector(_cUP, b).normalize();
        for (let s = 1; s <= 4; s++) {
          const d = D * s / 4, x = P.x + q.x * d, z = P.z + q.z * d, h = W.heightAt(x, z);
          if (P.y + q.y * d < h + 0.12 && h > gy + 0.5) return true;   // 平らな床ではなく、せり上がる斜面・崖
        }
        if (this.blockers?.length) {
          const end = this._cfEnd || (this._cfEnd = new THREE.Vector3());
          end.copy(P).addScaledVector(q, D);
          const hit = this.camBlockHit(P, end, false, 64 + k);
          if (hit !== null && P.y + q.y * D * hit > target.y - 1.0) return true;
        }
      }
      return false;
    };
    for (let i = 0; i < 6 && blocked(); i++) {
      P.lerp(target, 0.16);
      P.y = Math.max(P.y + 0.12, W.heightAt(P.x, P.z) + 0.65);
    }
  }

  // 自分からカメラへの線が、建物などに当たるか（当たれば 0〜1 の割合）
  // 支度中に大きな形の升と世界の球を用意する。地形は高さの検査だけで扱う。
  prepareCameraBlocks() { for (const _ of this.prepareCameraBlocksSteps()); }
  *prepareCameraBlocksSteps() {   // K1360：yield 1＝軽い区切り（battle.js finishBuild の run）
    const all = []; this.rt.scene.traverse((o) => { all.push(o); });
    const one = (o) => {
      if (!o.geometry || !(o.userData.camBlock || o.userData.camNear) || o === this.rt.world.terrain) return;
      if (o.isBatchedMesh && o._matricesTexture === null) return;   // 片付け済みの束の形は測らない（player.js camBlockVisible と同じ）
      // 当たりの線は形の位置と番号を CPU で読む。iPhone（MEM_TIGHT）で手放すと、カメラが近づくたびに GPU から読み戻して
      //   描き終わりを待っていた（11/18 K365 箕作：二十秒に十三回）。位置と番号だけ手放さない（main.js の keepCpu）
      const gm = o.geometry;
      if (gm.attributes?.position && !o.isInstancedMesh && !gm.userData.camQ) { gm.attributes.position.keepCpu = true; if (gm.index) gm.index.keepCpu = true; }
      if (!o.userData.camBlock) return;
      camBlockWorld(o); camBlockSphere(o);
      if (o.isMesh) camGrid(o);
    };
    for (let i = 0; i < all.length; i++) { one(all[i]); if ((i & 15) === 15) yield 1; }
    // 描く地面の高さの索引も、最初の視点移動より先に作る。
    cameraGroundAt(this.rt.world, this.u.pos.x, this.u.pos.z);
    this.camRayQueue = Array.from({ length: 80 }, () => ({ from: new THREE.Vector3(), to: new THREE.Vector3(), pending: false }));
    this.camRayCursor = 0;
    this.camContact = Array.from({ length: 32 }, () => ({ p: new THREE.Vector3(), o: null, v: 0, g: null, pos: 0, instance: 0 }));
    this.camContactI = 0;
    const from = this.u.pos.clone(); from.y += 1.58;
    this.camRayCount = 0;
    this.camBlockHitNow(from, from.clone().add(_cUP));
    this.camRayCount = 0;
  }

  // 初回は支度中に用意し、以後の全場面巡回は一コマ五百十二手・約一ミリ秒へ分ける。
  // 完成まで前の一覧を保つ。深さ分の入れ物と二つの一覧を交互に使い回す。
  refreshCameraBlocks(nowS) {
    const rt = this.rt, first = !this.blockAll;
    let scan = this.camAllScan;
    if (!scan) scan = this.camAllScan = { nodes: [], indices: [], all: [], active: false };
    if (!scan.active) {
      if (!first && nowS - this.camAllT < 10 &&
          (this.camSceneCount === rt.scene.children.length || nowS - this.camAllT < 1)) return;
      scan.active = true; scan.phase = 0; scan.at = 0; scan.all.length = 0;
      scan.nodes.push(rt.scene); scan.indices.push(-1);
      this.camAllT = nowS; this.camSceneCount = rt.scene.children.length;
    }
    const nodes = scan.nodes, indices = scan.indices, start = performance.now();
    let steps = 0;
    while (scan.active) {
      if (nodes.length) {
        const top = nodes.length - 1, o = nodes[top];
        if (indices[top] === -1) {
          if (scan.phase === 0 && o.geometry) {
            if ((o.userData.camBlock || o.userData.camNear) && o !== rt.world.terrain) { scan.all.push(o); if (!first && !o.isInstancedMesh && !globalThis.__apx?.camrbnow) { const gp = o.geometry.attributes?.position; if (gp && !gp._gpuRef && !o.geometry.userData.camQ) gp.keepCpu = true; const gi = o.geometry.index; if (gi && !gi._gpuRef) gi.keepCpu = true; }   // 12/12 t44 改修01：後から足した当たりの形も位置と番号を手放さない（支度の prepareCameraBlocks と同じ）
              if (o.isBatchedMesh && o.userData.camBlock) camIdxLean(o); }   // F21：城の束の番号を当たり用の 16bit へ
            if (o.userData.camBlock || o.userData.camNear || o.userData.ext) camNearMesh(o);
            else if (F66_TRI && o.isInstancedMesh) f66TriMesh(o);   // 12/19 F66 ?f66tri=1：印の無い小さい並べた形（材質だけ分け合う竹束）
          } else if (scan.phase === 1 && o.isMesh) camNearMesh(o);
          indices[top] = 0;
        }
        // 12/07 K809：兵の体（units.js が userData.unitRoot を付ける・一人 約百の部品）の中は見通しの当たり（camBlock・camNear・ext）を持たないので降りない。
        //   兵が出入りするたびに場の子の数が変わって巡りが一から始まり、本物 300 人の関ヶ原では一コマ 1ms の枠を毎コマ使い切っていた。?k809=0 で前
        if (indices[top] < o.children.length && !(K809_NEW && o.userData.unitRoot && scan.phase === 0)) {
          nodes.push(o.children[indices[top]++]); indices.push(-1);
        } else { nodes.pop(); indices.pop(); }
      } else if (scan.phase === 0) { scan.phase = 1; scan.at = 0; }
      else if (scan.phase === 1) {
        // 室内の梁・柱も、木も、終わりにまとめて調べない。
        if (scan.at < NAKA.list.length) {
          const root = NAKA.list[scan.at++].mesh;
          if (root) { nodes.push(root); indices.push(-1); }
        } else { scan.phase = 2; scan.at = 0; }
      } else if (scan.phase === 2) {
        const trees = rt.world.treeMeshes;
        if (trees && scan.at < trees.length) camNearMesh(trees[scan.at++]);
        else scan.phase = 3;
      } else {
        // 12/16 クラウドか：?k1216gd=1 で地面に見通しの抜き（discard）を付けない＝実機（Apple の GPU は discard の入った不透明の塗りで隠れた面の省き〔HSR〕が効かない）で地面の重さの前後を測る旗。既定は前のまま
        if (rt.world.terrain && !GD_OFF) camNearMesh(rt.world.terrain);
        const old = this.blockAll;
        this.blockAll = scan.all; scan.all = old || [];
        this.camNearT = -Infinity; this.camScanI = null;
        scan.active = false;
      }
      if (!first && (++steps >= 512 || steps % 16 === 0 && performance.now() - start >= 1)) break;
    }
  }

  // 中央の線に一本を残し、前のコマで頼まれた隅・正面の線を順番に一本ずつ調べる。
  cameraRayFrame() {
    if (!this.camRayQueue) this.prepareCameraBlocks();
    this.refreshCameraBlocks(performance.now() / 1000);
    this.camRayCount = 0; this.camRaySlot = 0;
    const queue = this.camRayQueue;
    for (let n = 0; n < queue.length; n++) {
      const i = this.camRayCursor++ % queue.length, q = queue[i];
      if (!q.pending) continue;
      q.pending = false;
      this.camBlockHitNow(q.from, q.to);
      break;
    }
  }

  camBlockHit(from, to, central = false, slot = null) {
    if (!this.camRayQueue) this.prepareCameraBlocks();
    if (central && (this.camRayCount || 0) < 2) return this.camBlockHitNow(from, to);
    const i = slot ?? ((this.camRaySlot || 0) % 64);
    if (slot === null) this.camRaySlot = (this.camRaySlot || 0) + 1;
    const q = this.camRayQueue[i];
    q.from.copy(from); q.to.copy(to); q.pending = true;
    // 待っている線は、前のコマまでに拾った面の球と建物の体積で補う。
    let nearest = this.rt.world.cameraBlockFraction?.(from, to) ?? null;
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    const len2 = dx * dx + dy * dy + dz * dz;
    if (len2 < 1e-8) return nearest;
    const lowY = this.camLowY;
    for (const c of this.camContact) {
      if (lowY != null && c.p.y < lowY) continue;
      if (!c.o || c.o.geometry !== c.g || c.g.attributes.position?.version !== c.pos || c.o.instanceMatrix?.version !== c.instance) continue;
      if (F59_MON && c.o.userData.f59DoorLeaf && f59HeadInLeaf(c.o, _f59mH.set(this.u.pos.x, this.u.pos.y + 1.58, this.u.pos.z))) continue;
      const ax = from.x - c.p.x, ay = from.y - c.p.y, az = from.z - c.p.z;
      const b = ax * dx + ay * dy + az * dz, d = ax * ax + ay * ay + az * az - 0.16;
      const disc = b * b - len2 * d;
      if (disc < 0) continue;
      const t = d <= 0 ? 0 : (-b - Math.sqrt(disc)) / len2;
      if (t >= 0 && t <= 1 && (nearest === null || t < nearest) && camBlockVisible(c.o, this.rt.scene) && camBlockWorld(c.o) === c.v) nearest = t;
    }
    return nearest;
  }

  camBlockHitNow(from, to) {
    if ((this.camRayCount || 0) >= 2) return this.rt.world.cameraBlockFraction?.(from, to) ?? null;
    this.camRayCount = (this.camRayCount || 0) + 1;
    const rt = this.rt;
    const volumeHit = rt.world.cameraBlockFraction?.(from, to) ?? null;
    const dir = this._cbDir || (this._cbDir = new THREE.Vector3());
    dir.copy(to).sub(from);
    const len = dir.length();
    if (len < 0.0001) return null;
    const nowS = performance.now() / 1000;
    // 初回以外は cameraRayFrame で一コマに一度だけ巡回する。
    if (!this.blockAll) this.refreshCameraBlocks(nowS);
    const nearFrom = this.camNearFrom || (this.camNearFrom = new THREE.Vector3());
    // 近くの物の拾い直しは数コマに分ける（一コマに全部を回すと、0.5 秒ごとに一コマだけ重くなる）。
    // 拾い直しの間も前の一覧で当たりを見る。初めて・大きく跳んだ・線が届かない時だけ、その場で全部を回す。
    // 世界の球は覚えておき、親を含む移動・形の変更があった時だけ作り直す。
    const sph = this.camSph || (this.camSph = new WeakMap());
    const pick = (o, out) => {
      if (!camBlockVisible(o, rt.scene)) return;
      const version = camBlockWorld(o);
      let e = sph.get(o);
      const posVersion = o.geometry.attributes.position?.version;
      const instanceVersion = o.instanceMatrix?.version;
      if (!e || e.v !== version || e.g !== o.geometry || e.pos !== posVersion || e.instance !== instanceVersion || (o.isBatchedMesh && (F84OPEN_CB ? e.bm !== o._matricesTexture?.version : e.t !== this.camNearT)) || (o.isInstancedMesh && !F84OPEN_CB && e.t !== this.camNearT)) {
        if (e && e.pos !== posVersion && !o.isBatchedMesh && !o.isInstancedMesh && o.geometry.userData.boundsVersion !== posVersion && !(o.geometry.userData.boundsFixed && o.geometry.boundingSphere)) o.geometry.computeBoundingSphere();
        const sphere = camBlockSphere(o);
        e = e || { c: new THREE.Vector3(), r: 0 };
        e.c.copy(sphere.center).applyMatrix4(o.matrixWorld); e.r = sphere.radius * o.matrixWorld.getMaxScaleOnAxis();
        e.v = version; e.g = o.geometry; e.pos = posVersion; e.instance = instanceVersion; e.t = this.camNearT; e.bm = o._matricesTexture?.version;
        sph.set(o, e);
      }
      const reach = e.r + this.camScanReach;
      if (e.c.distanceToSquared(this.camScanFrom) < reach * reach) out.push(o);
    };
    const all = this.blockAll;
    // 前の候補の範囲から線が出る時は即座に補う。移動と線の長さを合わせて余白を測る。
    const urgent = !this.blockers || nearFrom.distanceToSquared(from) > 64 || nearFrom.distanceTo(from) + len + 1 > this.camNearReach;
    if (urgent || (this.camScanI == null && (nowS - (this.camNearT || 0) >= 0.5 || nearFrom.distanceToSquared(from) > 4 || len + 2 > this.camNearReach))) {
      this.camNearT = nowS;
      this.camScanFrom = (this.camScanFrom || new THREE.Vector3()).copy(from); this.camScanReach = Math.max(14, len + 4);
      this.camScanList = this.camScanList === this.blockers ? [] : (this.camScanList || []); this.camScanList.length = 0;
      this.camScanI = 0;
    }
    if (this.camScanI != null && (urgent || this.camScanFrame !== this.camCameraFrame)) {
      // 同じコマに隅・左右など何本の線を調べても、通常の見直しは一回だけ。
      this.camScanFrame = this.camCameraFrame;
      const end = urgent ? all.length : Math.min(all.length, this.camScanI + Math.max(1, Math.ceil(all.length / 8)));
      for (let i = this.camScanI; i < end; i++) pick(all[i], this.camScanList);
      this.camScanI = end;
      if (end >= all.length) {
        const old = this.blockers;
        this.blockers = this.camScanList; this.camScanList = old || [];
        nearFrom.copy(this.camScanFrom); this.camNearReach = this.camScanReach;
        this.camScanI = null;
      }
    }
    if (!this.blockers.length) return volumeHit;
    if (!this.ray) this.ray = new THREE.Raycaster();
    this.ray.camera = rt.camera;
    this.ray.set(from, dir.normalize());
    this.ray.far = len;
    const h = this.camHits || (this.camHits = []); h.length = 0;
    for (const o of this.blockers) {
      if (!camBlockVisible(o, rt.scene)) continue;
      camBlockWorld(o);
      if (F59_MON && o.userData.f59DoorLeaf && f59HeadInLeaf(o, _f59mH.set(this.u.pos.x, this.u.pos.y + 1.58, this.u.pos.z))) continue;
      camBlockRaycast(o, this.ray, h);
    }
    let nearest = volumeHit === null ? Infinity : volumeHit * len;
    const lowY = this.camLowY;
    for (const hit of h) if (lowY == null || hit.point.y >= lowY) nearest = Math.min(nearest, hit.distance);
    // 一番手前の面だけを記憶する。入れ物は固定数を使い回す。
    let contact = null;
    for (const hit of h) if ((lowY == null || hit.point.y >= lowY) && (!contact || hit.distance < contact.distance)) contact = hit;
    if (contact && this.camContact) {
      const c = this.camContact[this.camContactI++ % this.camContact.length];
      c.p.copy(contact.point); c.o = contact.object; c.v = camBlockWorld(contact.object);
      c.g = contact.object.geometry; c.pos = c.g.attributes.position?.version; c.instance = contact.object.instanceMatrix?.version;
    }
    return nearest < Infinity ? nearest / len : null;
  }

  // ---------------- 視点（三人称・一人称） ----------------
  // V（触る端末は左上の「視点」）で切り替える。選んだ方は次の戦でも使う
  // 回る順：三人称・普通 → 三人称・遠い → 一人称 → 三人称・近い → 三人称・普通
  // 見せ場の一枚を撮る（戦の定義から呼ぶ）：from の低い所（h m）から at を dur 秒見上げる。from・at は {x, z} か、それを返す関数
  // 例）桶狭間の「かかれ」：player.showShot({ x: 前へ 8m, z }, () => 自分の位置, 2)。森部・姉川の開戦：敵の横陣の正面 20m の低い所から敵陣を 3 秒
  // 戦っている時・一人称の時は撮らない（操作を奪わない）
  showShot(from, at, dur = 2.5, o = {}) {
    return false;
  }

  toggleView() {
    if (k1438On(this.rt) || k1443View(this.rt)) return;   // K1438：戦の中の視点は三人称に固定
    const r = S.camRange || 'mid';
    // 押すたびに一人称と三人称を行き来する（三人称は近い・普通・遠いの三段を回してから一人称へ行くと、押しても変わらないように見えた）。
    // 城下は戦の視点を受け継がず、既定は三人称（kaito 11/1 F：手と槍だけ見えるのはおかしい）。城下で切り替えた分はその場だけ
    if (this.rt.def.town) this.townView = this.viewNow() === 'first' ? 'third' : 'first';
    else if (UMA1227FP && K1220UMA && this.mounted) { const on = this.viewNow() !== 'first'; S.view = on ? 'first' : 'third'; this.umaFp = on; }   // 12/27：馬上は見えている方から切り替える（前は覚えた一人称のまま押すと三人称→三人称で変わらなかった）
    else if (S.view === 'first') S.view = 'third';
    else { S.view = 'first'; this.umaFp = true; }   // 徒で選んだ一人称は、この戦で乗った後も続ける
    // 切り替えた瞬間の画面の向きを、そのまま歩く向きにする（肩越しの寄せを向きへ移す）
    this.yaw += this.camYawOff || 0; this.camYawOff = 0;
    void r;
    saveSettings();
    sfx('ui');
    const nm = { near: '近い', mid: '普通', far: '遠い' }[S.camRange || 'mid'];
    if (this.rt.def.missionStyle !== 'lesson' && this.rt.def.missionStyle !== 'raid') this.rt.hud.flash(this.viewNow() === 'first' ? '一人称（自分の目で見る）' : `三人称・${nm}（背中から見る）`, 'dim');
  }
  // 一人称で見てよい時か。倒れた時・写真モードだけ三人称に戻す（kaito 11/2 T）
  viewNow() {
    if (this.rt.def.town) return this.townView || 'third';
    // 11/17 kaito K361⑥「櫓に登っても外が見えず撃てない」：櫓・塀の上の床（地面より二・五メートル以上高い床）に立つ間は一人称にする。
    //   三人称のカメラは櫓の屋根や囲いに埋もれて外が見えなかった。降りれば元の見方へ戻る（全戦共通）。
    const u = this.u;
    //   船の甲板のような広い床は除く（櫓の上の床は三十平方メートルまで）。
    if (u && u.alive && !u.climb && !this.mounted && u.pos.y - this.rt.world.heightAt(u.pos.x, u.pos.z) > 2.5) {   // 櫓の上の部屋（naka）でも
      const id = deckAt(u.pos.x, u.pos.z, u.pos.y), d = id != null ? FL.decks[id] : null;
      // 塀・石垣の上の通路や船の踊り場は変えない。櫓・井楼の床だけ（名で見分ける）。
      if (d && Math.abs((d.x1 - d.x0) * (d.z1 - d.z0)) <= 30 && /櫓|井楼|見張り/.test(d.name || '')) {
        // 11/17 K361①：登った時は目が囲いの板と同じ高さで、空と遠くしか見えなかった。登った一度だけ少し下（約十八度）を向け、櫓の下の囲みの兵を見せる
        if (!this.towerFP) { this.towerFP = true; if (this.pitch > -0.2) this.pitch = -0.32; }
        return 'first';
      }
    }
    this.towerFP = false;
    if (K1220UMA && this.mounted && !BAJOU && !(UMA1227FP && this.umaFp)) return 'third';   // 12/27 kaito「馬に乗ったら1人称になれない」：この戦で V を押して選んだ時だけ馬上も一人称（覚えた一人称で勝手には入らない）。?bajou=1 の時は馬上の一人称の道（bajou1230.js）
    if (k1438On(this.rt) || k1443View(this.rt)) return 'third';   // K1438（櫓の上の自分の目は上で返す）
    return S.view;
  }
  fpWanted() {
    const rt = this.rt;
    return this.viewNow() === 'first' && this.u.alive && !(rt.game && rt.game.photo);   // 出来事・戦の終わりで勝手に三人称へ戻さない（T）
  }
  // 目の位置：骨の入った人なら頭の骨の少し上・前。無ければ体の高さから
  eyeRaw(out) {
    const u = this.u, h = u.human;
    const hb = !F15EYE() && h && h.root.visible && h.root.parent && h.bones && h.bones.Head;   // 12/27 F15 ?f15eye=1（確かめ用・既定は切。描く決まった流しの道具は __apx.f15eye を自分で立てる）：頭の骨（描きの姿勢）を読まず、体の縮尺の目の高さにする
    if (hb) {
      hb.getWorldPosition(out);
      out.y += 0.075;
    } else {
      // 骨の人が描かれていない時：体の縮尺（背丈 1.63m なら 0.935）に合わせた目の高さ（約 1.46m、馬上は馬の縮尺も）
      const sc = (u.mesh && u.mesh.scale.y) || 1;
      out.set(u.pos.x, u.pos.y + (1.56 + (this.mounted ? RIDE.y : 0)) * sc, u.pos.z);
    }
    return out;
  }
  // 手ほどき中も視線だけは動かせる。歩き・攻撃・回復の時間は進めない。
  updateLook(dt, input) {
    // ---- 視点 ----
    if (this.rt.def.autoTargetCamera && Math.abs(input.dx) + Math.abs(input.dy) > .5) {
      this.yaw += this.camYawOff || 0; this.camYawOff = 0;
      // 狙いは倒すまで保つ。自分で大きく見回して相手が視野の外へ出た時だけ外す。
      const t = this.cameraTarget;
      if (!t || Math.abs(angleDiff(this.yaw, Math.atan2(t.pos.x - this.u.pos.x, t.pos.z - this.u.pos.z))) > 1.1) {
        this.cameraTarget = null; this.cameraTargetReleased = true;
      }
    }
    const inv = S.invertY ? -1 : 1;
    // マウスの平滑化
    let tdx = input.touchDx || 0, tdy = input.touchDy || 0;
    let mdx = input.dx - tdx, mdy = input.dy - tdy;
    const lookDt = Math.max(0.001, dt);
    if (S.smooth) {
      const rate = 41.589, k = 1 - Math.exp(-rate * lookDt), tx = mdx / lookDt, ty = mdy / lookDt;
      mdx = tx * lookDt + (this.sdx - tx) * k / rate; mdy = ty * lookDt + (this.sdy - ty) * k / rate;
      this.sdx += (tx - this.sdx) * k; this.sdy += (ty - this.sdy) * k;
    }
    if (this.radial || this.radialKeyboard || input.key('Tab')) {
      mdx = mdy = tdx = tdy = 0; this.sdx = this.sdy = this.tdx = this.tdy = 0;
    }
    // 指の操作：小さな動きは細かく、大きく払うと速く回る（狙いやすく、振り向きやすく）。縦は横より控えめに
    if (isTouch) {
      const rate = 54.978, k = 1 - Math.exp(-rate * lookDt), tx = tdx / lookDt, ty = tdy / lookDt;
      const dx = tx * lookDt + ((this.tdx || 0) - tx) * k / rate, dy = ty * lookDt + ((this.tdy || 0) - ty) * k / rate;
      this.tdx = (this.tdx || 0) + (tx - (this.tdx || 0)) * k; this.tdy = (this.tdy || 0) + (ty - (this.tdy || 0)) * k;
      const aiming = this.aiming || this.draw > 0 || ((this.weapon === 'gun' || this.weapon === 'bow') && input.right);
      tdx = dx * (aiming ? 0.85 : 0.85 + Math.min(1, Math.abs(this.tdx) / 1800) * 0.55); tdy = dy * 0.8;
    }
    // 指・マウスとも従来の一・七五倍。保存済みの感度もそのまま効く。
    this.yaw -= (mdx * S.sens + tdx) * 0.0042;
    this.pitch = Math.max(-1.1, Math.min(1.05, this.pitch - (mdy * S.sens + tdy) * 0.00385 * inv));
    if (Math.abs(input.dx) + Math.abs(input.dy) > 0.5) this.manualLookAt = performance.now() / 1000;
    this.lookIdle = Math.abs(input.dx) + Math.abs(input.dy) > 0.5 ? 0 : this.lookIdle + dt;
  }

  // 壁よけで本人まで寄った三人称は左右の肩へ逃がす。頭上へ切り替えない。
  // 12/04 クラウドせ（kaito 三方ヶ原 uma_camera_naka.webp「馬に乗るとカメラが馬か乗り手の体の中に入り、黒い面と紐で画面が塞がる」）：
  //   描かずの測り（三方ヶ原 150秒・馬上・向きを振る）で、自分の馬には入らず、そばの騎馬（敵・味方）の馬の胴と乗り手の内へ
  //   カメラが 19 コマ入っていた（乗り手の胴の高さ 2.1〜2.7m）。固定カメラの道は兵よけ（avoidCameraBodies）を通らない。
  //   最後の位置が他の騎馬の馬と乗り手の箱（前後 −1.6〜1.8m・左右 0.7m・高さ 3m まで）の内なら、その上へ持ち上げ、同じ所を見る。
  //   上がるのは一コマで、下りるのは秒 1.5m でなめらかに（全戦共通・自分の馬上でも徒歩でも）
  // 12/23 F19（?f19kame=1・既定は切）：カメラと本人の胸の間に立つ味方を隠す（units.js camHidden）代わりに、カメラをその味方の本人側（体の半径＋0.35m 先）へ出す。
  //   本人の胸から 1.6m より近くへは出さない（出せない時は前の通り隠す）。向きは変えず、カメラ→胸の線の上を進めるので本人は画面の同じ所に残る。槍・刀も消えない
  cameraOutOfAlly(camera) {
    const u = this.u, rt = this.rt, pos = camera.position, units = rt.army?.units;
    if (!units || !u.alive || !this.mounted || this.fpK > .01 || u.naka || NAKA.cur || rt.game?.photo) { this.f12camLift = 0; return; }
    let need = 0;
    for (let oi = 0; oi < units.length; oi++) {
      const o = units[oi];
      if (o === u || !o.alive || o.gone || o.team !== u.team || !o.pos || o.isStruct) continue;
      const rx = pos.x - o.pos.x, rz = pos.z - o.pos.z; if (rx > 1 || rx < -1 || rz > 1 || rz < -1) continue;
      const r = Math.hypot(rx, rz), rad = o.mounted ? .75 : .4, top = o.pos.y + (o.mounted ? 2.9 : 1.95);
      if (r > rad + .15 || pos.y < o.pos.y - .1 || pos.y > top + .15) continue;
      need = Math.max(need, Math.min(1.2, top + .2 - pos.y));
    }
    const t = rt.t || 0, dt = Math.min(.1, Math.max(0, t - (this.f12camT ?? t)));
    if (this.f12camT !== t) {
      this.f12camT = t;
      const cur = this.f12camLift || 0;
      this.f12camLift = need > cur ? cur + (need - cur) * Math.min(1, dt * 10 + (dt === 0 ? 1 : 0)) : Math.max(need, cur - dt * .8);
    }
    const lift = this.f12camLift || 0; if (lift <= .001) return;
    // 上へ lift、本人の側へ水平に lift の半分（本人から 1.6m より近くはしない）
    const look = this._f12camLook || (this._f12camLook = new THREE.Vector3());
    camera.getWorldDirection(look); look.multiplyScalar(10).add(pos);   // 見る先は前のまま（向きを一コマで変えない）
    const tx = u.pos.x - pos.x, tz = u.pos.z - pos.z, L = Math.hypot(tx, tz), fw = Math.min(lift * .5, Math.max(0, L - 1.6));
    if (L > .01) { pos.x += tx / L * fw; pos.z += tz / L * fw; }
    pos.y += lift;
    camera.lookAt(look);
    camera.updateMatrixWorld();
    if (typeof window !== 'undefined') window.__f12camN = (window.__f12camN || 0) + 1;
  }

  cameraPastAllies(camera) {
    const u = this.u, rt = this.rt, pos = camera.position, units = rt.army?.units;
    if (!units || !u.alive || this.fpK > .01 || u.naka || NAKA.cur || rt.game?.photo) return;
    const tx = u.pos.x, ty = u.pos.y + 1.4, tz = u.pos.z;
    let dx = tx - pos.x, dy = ty - pos.y, dz = tz - pos.z; const L = Math.hypot(dx, dy, dz); if (L < 2.2) return;
    dx /= L; dy /= L; dz /= L;
    let go = 0;
    for (let oi = 0; oi < units.length; oi++) {
      const o = units[oi];
      if (o === u || !o.alive || o.gone || o.team !== u.team || !o.pos) continue;
      const vx = o.pos.x - pos.x, vz = o.pos.z - pos.z; if (vx > 7 || vx < -7 || vz > 7 || vz < -7) continue;
      const t = vx * dx + (o.pos.y + 1.0 - pos.y) * dy + vz * dz; if (t <= -0.6 || t >= L - 1.0) continue;
      const cx = pos.x + dx * t, cy = pos.y + dy * t, cz = pos.z + dz * t, rad = o.mounted ? .95 : .55;
      if (Math.hypot(o.pos.x - cx, o.pos.z - cz) > rad || cy < o.pos.y - .2 || cy > o.pos.y + (o.mounted ? 2.9 : 2.0)) continue;
      go = Math.max(go, t + rad + .35);
    }
    if (go <= 0) return;
    go = Math.min(go, L - 1.6); if (go <= 0) return;
    pos.x += dx * go; pos.y += dy * go; pos.z += dz * go;
    camera.updateMatrixWorld();
    if (typeof window !== 'undefined') window.__f19kameN = (window.__f19kameN || 0) + 1;
  }

  // 12/25 F19 ?f19kame=2（F12 から：もしも小田原の急な坂で、馬上の本人のカメラが坂の上の味方の 1.3〜2.7m に寄り、その足軽の槍の柄がレンズの 0.3〜0.6m 内に入って、
  //   描く間だけ槍を隠す決め〔K787／K1214〕で味方が手ぶらに見えた）：生きた味方が手に持つ得物の柄がレンズの近さ（lensHeld）＋0.3m より近い時は、
  //   カメラを柄の一番近い所から離れる向き・画面の横・上の順に試して、柄がレンズの近さを外れる一番近い所へ動かす（0.3・0.65・1.0m・二本まで。探すのは隠す決めと同じ 8m 内）。見る所（10m 先）は変えない。地面の 0.4m より下・壁の向こうへは出さない
  // ?f19kame=2：カメラの所 p から本人の胸までの線を塞ぐ味方と、カメラが体の 1m 内に入る味方の数（player.js の隠す決めの近さ）
  allyBlockCount(p) {
    const u = this.u, units = this.rt.army?.units; if (!units) return 0;
    const tx = u.pos.x, ty = u.pos.y + 1.4, tz = u.pos.z; let dx = tx - p.x, dy = ty - p.y, dz = tz - p.z; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    let n = 0;
    for (let oi = 0; oi < units.length; oi++) {
      const o = units[oi]; if (o === u || !o.alive || o.gone || o.team !== u.team || !o.pos) continue;
      const vx = o.pos.x - p.x, vz = o.pos.z - p.z; if (vx > 7 || vx < -7 || vz > 7 || vz < -7) continue;
      if (vx * vx + vz * vz < 1.0 && Math.abs(o.pos.y + 1.2 - p.y) < 3) { n++; continue; }
      const t = vx * dx + (o.pos.y + 1.0 - p.y) * dy + vz * dz; if (t <= -0.4 || t >= L - 1.0) continue;
      const cx = p.x + dx * t, cy = p.y + dy * t, cz = p.z + dz * t, rad = o.mounted ? .95 : .55;
      if (Math.hypot(o.pos.x - cx, o.pos.z - cz) <= rad && cy >= o.pos.y - .2 && cy <= o.pos.y + (o.mounted ? 2.9 : 2.0)) n++;
    }
    return n;
  }
  cameraOffHeld(camera) {
    const u = this.u, rt = this.rt, pos = camera.position, units = rt.army?.units;
    if (!units || !u.alive || this.fpK > .01 || u.naka || NAKA.cur || rt.game?.photo) return;
    const need0 = lensHeld() + 0.3, near = this._offNear || (this._offNear = new THREE.Vector3()), look = this._offLook || (this._offLook = new THREE.Vector3()), from = this._offFrom || (this._offFrom = new THREE.Vector3());
    let moved = 0; const st0 = this._offSt0 || (this._offSt0 = new THREE.Vector3()); st0.copy(pos);
    for (let pass = 0; pass < 2; pass++) {
      let best = null, bd = need0;
      for (let oi = 0; oi < units.length; oi++) {
        const o = units[oi];
        if (o === u || !o.alive || o.dying || o.downed || o.gone || o.team !== u.team || !o.pos || !o.wpn?.visible) continue;
        const vx = o.pos.x - pos.x, vz = o.pos.z - pos.z; if (vx * vx + vz * vz > 64) continue;
        o.wpn.updateWorldMatrix(true, false);
        const d = pokeDist(o.wpn, pos); if (d < bd) { bd = d; best = o; }
      }
      if (pass === 0 && best && typeof window !== 'undefined' && window.__f19kame2 && window.__f19kame2.t !== rt.t) { window.__f19kame2.t = rt.t; window.__f19kame2.need++; }   // 道具の数え（道具が window.__f19kame2 を置いた時だけ）：柄がレンズの近さに入ったコマ（直さなければ隠れる）
      if (!best || !pokeNear(best.wpn, pos, near)) break;
      let ax = pos.x - near.x, ay = pos.y - near.y, az = pos.z - near.z; const al = Math.hypot(ax, ay, az);
      camera.getWorldDirection(look); const fx = look.x, fz = look.z, fl = Math.hypot(fx, fz) || 1;
      if (al < 1e-3) { ax = -fz / fl; ay = 0; az = fx / fl; } else { ax /= al; ay /= al; az /= al; }
      from.copy(pos); look.multiplyScalar(10).add(pos);
      // 試す向き：柄から真っすぐ離れる・画面の横（柄と逆の側を先に）・上。動いた先が地面の 0.4m より下・壁の向こう・味方が本人を塞ぐ数が増える所は取らない
      const sideS = (ax * -fz + az * fx) >= 0 ? 1 : -1, dirs = this._offDirs || (this._offDirs = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]);
      dirs[0][0] = ax; dirs[0][1] = ay; dirs[0][2] = az; dirs[1][0] = -fz / fl * sideS; dirs[1][1] = 0; dirs[1][2] = fx / fl * sideS; dirs[2][0] = fz / fl * sideS; dirs[2][1] = 0; dirs[2][2] = -fx / fl * sideS; dirs[3][0] = 0; dirs[3][1] = 1; dirs[3][2] = 0;
      const b0 = this.allyBlockCount(from); let ok = false;
      for (let di = 0; di < 4 && !ok; di++) {
        const D = dirs[di];
        for (let step = 0.3; step <= 1.0 + 1e-6 && !ok; step += 0.35) {
          pos.set(from.x + D[0] * step, from.y + D[1] * step, from.z + D[2] * step);
          if (pokeDist(best.wpn, pos) < need0 - 0.1) continue;
          const gy = rt.world?.heightAt ? rt.world.heightAt(pos.x, pos.z) : -Infinity;
          if (pos.y < gy + 0.4 || cameraWallBlocked(rt, from, pos) || this.allyBlockCount(pos) > b0) continue;
          ok = true;
        }
      }
      if (!ok) { pos.copy(from); break; }
      camera.lookAt(look); camera.updateMatrixWorld(); moved++;
    }
    if (moved) { (this._k2Ap || (this._k2Ap = new THREE.Vector3())).copy(pos).sub(st0); (this._k2Set || (this._k2Set = new THREE.Vector3())).copy(pos); }   // 次のカメラの追いの前に player_camera.js が戻す（追いの元に積もらない）
    if (moved && typeof window !== 'undefined') window.__f19kame2N = (window.__f19kame2N || 0) + 1;
    if (typeof window !== 'undefined' && window.__f19kame2 && this._offNeedT !== rt.t) { this._offNeedT = rt.t; let left = false; const R = lensHeld(); for (let oi = 0; oi < units.length && !left; oi++) { const o = units[oi]; if (o === u || !o.alive || o.dying || o.downed || o.gone || o.team !== u.team || !o.pos || !o.wpn?.visible) continue; const vx = o.pos.x - pos.x, vz = o.pos.z - pos.z; if (vx * vx + vz * vz > 64) continue; if (pokeDist(o.wpn, pos) < R) left = true; } if (left) window.__f19kame2.left++; }   // 動かした後もレンズの近さに柄が残ったコマ
  }

  liftCameraOverRiders(camera) {
    const u = this.u, rt = this.rt, pos = camera.position, units = rt.army?.units;
    if (!units || !u.alive || this.fpK > .01 || u.naka || NAKA.cur || rt.game?.photo) { this.riderLift = 0; return; }
    let need = 0;
    // 12/13 クラウド 戸次川の持ち主（alloc_prof：毎コマの for…of の作り捨て 104KB／40コマ）：番号読みに（同じ順・同じ答え）
    for (let oi = 0; oi < units.length; oi++) {
      const o = units[oi];
      if (o === u || !o.mounted || !o.alive || o.dying || o.gone || !o.mesh?.visible) continue;
      const rx = pos.x - o.pos.x, rz = pos.z - o.pos.z;
      if (rx > 2 || rx < -2 || rz > 2 || rz < -2) continue;
      const hd = o.heading || 0, fx = Math.sin(hd), fz = Math.cos(hd), lon = rx * fx + rz * fz, lat = rx * fz - rz * fx;
      if (lat > .7 || lat < -.7 || lon < -1.6 || lon > 1.8) continue;
      const top = o.pos.y + 3.0;
      if (pos.y > o.pos.y + .1 && pos.y < top) need = Math.max(need, top - pos.y);
    }
    const t = rt.t || 0;
    if (this.riderLiftT === t) { if (need > 0) this.riderLiftApply(camera, need); return; }   // 同じコマの二度目（描く直前）は足りない分だけ
    const dt = Math.min(.1, Math.max(0, t - (this.riderLiftT ?? t)));
    this.riderLiftT = t;
    this.riderLift = Math.max(need, (this.riderLift || 0) - dt * 1.5);
    if (this.riderLift > .001) this.riderLiftApply(camera, this.riderLift);
  }

  riderLiftApply(camera, dy) {
    const look = this._liftLook || (this._liftLook = new THREE.Vector3());
    camera.getWorldDirection(look);
    look.multiplyScalar(10).add(camera.position);
    camera.position.y += dy;
    camera.lookAt(look);
    camera.updateMatrixWorld();
  }

  clearCameraBody(camera) {
    this.liftCameraOverRiders(camera);
    if (F19KAME && !globalThis.__f19kameOff) this.cameraPastAllies(camera);
    if (F12CAM) this.cameraOutOfAlly(camera);   // __f19kameOff＝道具の比べ用（同じ瞬間の旗の切）
    const u = this.u, rt = this.rt, pos = camera.position;
    if (!u.alive || this.mounted || this.fpK > .01 || this.roomFpBlend || u.naka || NAKA.cur || rt.game?.photo) return;
    const dx = pos.x - u.pos.x, dz = pos.z - u.pos.z, height = pos.y - u.pos.y;
    if (dx * dx + dz * dz >= 1.05 * 1.05 || height >= 2.55 || height < .25) return;
    const from = this._bodyFrom || (this._bodyFrom = new THREE.Vector3());
    const candidate = this._bodyCandidate || (this._bodyCandidate = new THREE.Vector3());
    const dir = this._bodyDir || (this._bodyDir = new THREE.Vector3());
    const ray = this._bodyRay || (this._bodyRay = new THREE.Raycaster());
    const hits = this._bodyHits || (this._bodyHits = []);
    from.copy(u.pos); from.y += 1.4;
    const yaw = this.yaw + (this.camYawOff || 0), sx = Math.cos(yaw), sz = -Math.sin(yaw);
    // 肩のすぐ後ろ、次に左右の斜め後ろを試す（最大三本）。
    // K365 クラウド36：真横（1.2m）へ移すと本人が画面の横の外になった（箕作の見張り）。後ろと斜め後ろだけにする
    // K365 クラウド36（全戦の測り直し・伏見 248 秒・岐阜 250 秒）：三本とも塞がると頭の中（横〇・一m）に残り、本人が写らなかった。
    //   四本目に頭の上（後ろ〇・五m・足から三・四m）を試す（上は塀・柵に当たりにくい）
    for (let i = 0; i < 4; i++) {
      const side = i === 0 || i === 3 ? 0 : i === 1 ? .85 : -.85;
      const back = i === 0 ? 1.2 : i === 3 ? .5 : .85;
      candidate.set(u.pos.x + sx * side - Math.sin(yaw) * back, u.pos.y + (i === 3 ? 3.4 : 2.05), u.pos.z + sz * side - Math.cos(yaw) * back);
      rt.def.clampCamera?.(rt, candidate);
      const x = candidate.x - u.pos.x, z = candidate.z - u.pos.z;
      if (x * x + z * z < 1.05 * 1.05 && candidate.y < u.pos.y + 2.55 ||
          candidate.y < cameraGroundAt(rt.world, candidate.x, candidate.z) + .65 ||
          rt.def.cameraBodyClear?.(rt, candidate) === false || cameraWallBlocked(rt, from, candidate) ||
          (rt.world.cameraBlockFraction?.(from, candidate) ?? null) !== null) continue;
      dir.copy(candidate).sub(from);
      const length = dir.length();
      ray.camera = camera; ray.set(from, dir.multiplyScalar(1 / length)); ray.far = length + .2;
      hits.length = 0;
      if (this.blockers) for (const o of this.blockers) {
        if (!camBlockVisible(o, rt.scene)) continue;
        camBlockWorld(o); camBlockRaycast(o, ray, hits);
        if (hits.length) break;
      }
      if (hits.length) continue;
      pos.copy(candidate);
      this.camPos.copy(pos);
      // 合戦の固定カメラは次のコマから この距離で留める（player_camera.js の bodyHeld）
      if (this.camFixed && this.camTY != null) {
        const r = Math.hypot(pos.x - u.pos.x, pos.z - u.pos.z);
        this.bodyHeld = { r, h: pos.y - this.camTY, a: Math.atan2(pos.x - u.pos.x, pos.z - u.pos.z) - this.yaw, x: u.pos.x, z: u.pos.z };
        this.camR = r; this.camH = this.bodyHeld.h;
      }
      // 移した所から前の向きのままだと、本人の胸が画面の下へ外れる（箕作 135〜300秒・cam_audit.mjs）。
      //   本人の四歩先を見て、胸が画面の下の方に入るまで見下ろす。合戦の固定カメラはこれが最後の向き
      const look = this._bodyLook || (this._bodyLook = new THREE.Vector3());
      look.set(u.pos.x + Math.sin(yaw) * 4, u.pos.y + 1.2, u.pos.z + Math.cos(yaw) * 4);
      camera.up.set(0, 1, 0);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      look.set(u.pos.x, u.pos.y + 1.2, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
      if (look.z < -.3) {
        const half = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
        const a = Math.atan2(look.y, -look.z), b = Math.atan(-.55 * half);
        if (a < b) camera.rotateX(Math.max(-1, a - b));
      }
      return;
    }
  }

  // 戦ごとの補正と地面の持ち上げの後に、実際の屋根・壁を両面で調べる。
  clearDrawBuildings(camera) {
    if (this.k89?.applied) return;   // K1889：寄せた画の目は壁の手前に置いてある
    if (this.fpK > .5 || (this.closeFpK || 0) > .5 || this.u.naka || !this.u.alive || !this.blockers?.length) return;
    const from = this._drawFrom || (this._drawFrom = new THREE.Vector3());
    const dir = this._drawDir || (this._drawDir = new THREE.Vector3());
    from.copy(this.u.pos); from.y += this.mounted ? 2.8 : 1.4;
    dir.copy(camera.position).sub(from);
    const length = dir.length();
    if (length < .45) { this.clearCameraBody(camera); camera.updateMatrixWorld(); return; }
    const ray = this._drawRay || (this._drawRay = new THREE.Raycaster());
    const end = this._drawEnd || (this._drawEnd = new THREE.Vector3());
    const right = this._drawRight || (this._drawRight = new THREE.Vector3());
    const up = this._drawUp || (this._drawUp = new THREE.Vector3());
    const sweep = this._drawSweep || (this._drawSweep = new THREE.Vector3());
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    // 中心が壁を抜けても、横長の画面の下隅が戸板へ残ることがある。
    // 目元から四隅までの幅も確保し、描く直前の視点を壁の手前へ寄せる。
    const halfH = Math.max(.22, Math.tan(camera.fov * Math.PI / 360) / camera.zoom * .6);
    const halfW = halfH * camera.aspect;
    const hits = this._drawHits || (this._drawHits = []);
    let distance = length;
    for (let i = 0; i < 5; i++) {
      end.copy(camera.position);
      if (i) end.addScaledVector(right, (i % 2 ? -1 : 1) * halfW)
        .addScaledVector(up, (i < 3 ? -1 : 1) * halfH);
      sweep.copy(end).sub(from);
      const span = sweep.length();
      ray.camera = camera; ray.set(from, sweep.multiplyScalar(1 / span)); ray.far = span + .35;
      hits.length = 0;
      for (const o of this.blockers) {
        if (!camBlockVisible(o, this.rt.scene)) continue;
        camBlockWorld(o); camBlockRaycast(o, ray, hits);
      }
      for (const hit of hits) distance = Math.min(distance, Math.max(.1, (hit.distance - .4) / span * length));
    }
    if (distance < length) {
      camera.position.copy(from).addScaledVector(dir, distance / length);
      // 11/19 K168 クラウド kaito2：家の裏の面（片面の壁）に当たると、家の中まで寄せていた（稲葉山の町家 300秒に5〜9回）。家の四角の内なら胸の方へ外へ出す
      this.camClampSolid?.(camera.position);
      this.camPos.copy(camera.position);
      camera.updateMatrixWorld();
    }
    this.clearCameraBody(camera);
    camera.updateMatrixWorld();
  }

  // 描く直前（on）と後：一人称の時だけ、自分の頭（兜・陣笠・顔）と背の指物・馬印を隠す。腕・手・武器・胴・脚は見せる
  fpHide(on, cam) {
    // 近い物を透かす仕組みは止める（透けて見えるのに当たりは残り、見えない壁になっていた。kaito 10/23 稲生 22）。
    //   カメラが物に埋まる時は clearDrawBuildings・camBlock の線で手前へ寄せる。戦の定義が nearFade: true の時だけ元のまま。
    // 11/19（本能寺の御殿）：一人称（fpK≥0.5）では見通しの抜き（画面の中ほど九・五m 内の壁・柱を抜く。三人称で本人との間の物を抜くための物）を掛けない。目の前の壁が抜けて透ける
    CAM_NEAR_FADE.value = on && this.rt.def.nearFade === true && cam === this.rt.camera && this.fpK < 0.5 && !((this.closeFpK || 0) > 0.5) && !(this.rt.game && this.rt.game.photo) ? 1 : 0;
    CAM_NEAR_SCREEN_CUT.value = this.rt.def.nearSceneryScreenCut === false ? 0 : 1;
    CAM_NEAR_CLEAR_DEPTH.value = this.rt.def.nearSceneryClearDepth ?? 9.5;
    CAM_NEAR_SLAB.value = this.rt.def.nearSlab === false ? 0 : 1;
    // 12/04 クラウド F10（1.11 黒い三角・岐阜 百曲りの砦の門）：真上近くから見下ろす時（本人の横一・二m 内・足もとの二・四m より上）、カメラのすぐ下の門の屋根の面は
    //   「体から一歩半より手前」だけ抜けて、その奥の帯（頭の上の屋根の裾）が奥行きの平らな切り口で残り、黒い三角の欠片に見えた。
    //   見下ろしの間は、本人の体の芯より手前（＝胸より上）の面を丸ごと抜く（値 2。なめらかに替える・床は残る・?k111slab=0 で前）
    if (!SLAB_OVER_OFF && CAM_NEAR_SLAB.value && on && cam === this.rt.camera) {
      const dx = cam.position.x - this.u.pos.x, dz = cam.position.z - this.u.pos.z, over = this.fpK < .5 && this.u.alive && dx * dx + dz * dz < 1.44 && cam.position.y - this.u.pos.y > 2.4;
      this.slabOverK = Math.max(0, Math.min(1, (this.slabOverK || 0) + (over ? 0.12 : -0.12)));
      CAM_NEAR_SLAB.value = 1 + this.slabOverK;
    }
    CAM_NEAR_FOOT.value = this.u.pos.y;
    CAM_NEAR_BODY.value.set(0, 0, 0);
    // 描く所と頭の近さを残す（player_camera.js が次のコマで、壁に畳まれて体が画面を塞ぐかを見る）
    if (on && cam === this.rt.camera) this.drawCamD = Math.hypot(cam.position.x - this.u.pos.x, cam.position.y - this.u.pos.y - 1.5, cam.position.z - this.u.pos.z);
    if (on && cam === this.rt.camera && this.fpK < .5 && this.u.alive && !this.u.naka && !NAKA.cur && !this.rt.game?.photo) {
      CAM_NEAR_BODY.value.copy(this.u.pos);
      CAM_NEAR_BODY.value.y += this.mounted ? 1.65 : .95;
      CAM_NEAR_BODY.value.applyMatrix4(cam.matrixWorldInverse);
    }
    // 12/12 F17（?sukemon=2）：帯で抜く間だけ、近くの兵の居場所を小さな絵に描く（camnear_mask.js。既定は切で何もしない）
    if (globalThis.__apx && (globalThis.__apx.f17maru !== undefined || globalThis.__apx.f87suke !== undefined)) f17Sync();   // 12/24 F76：実行時の口（__apx.f17maru・f87suke）を使う時だけ、ここでも合わせる（既定の道は通らない）
    if (LANE2 && on && cam === this.rt.camera && CAM_NEAR_LANE.value > 1.5 && CAM_NEAR_SLAB.value > 0 && CAM_NEAR_BODY.value.z < -0.5) soldierMask(this.drawRd, cam, this.rt.army?.units, this.u, this.drawInto);
    if (CAM_NEAR_FADE.value || (MARU && cam)) CAM_NEAR_PROJECTION.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
    if (!on) {
      uttaFog(this, false);
      if (K1553) hinawaHide();
      if (this.hid) { for (const o of this.hid) o.visible = true; this.hid = null; }
      if (this.fpBodySw) { fpBodyOff(this.fpBodySw); this.fpBodySw = null; }
      if (this.hidHead) { this.hidHead.scale.setScalar(1); this.hidHead.updateMatrix(); this.hidHead.updateMatrixWorld(true); this.hidHead = null; }
      if (this.mirOn) { const m = this.mirOn; this.mirOn = null; m.scale.x = -m.scale.x; m.updateMatrixWorld(true); }
      setFpCut(null); setFpArm(false);
      this.allyFade(null);
      this.propFade(null);
      return;
    }
    const rt = this.rt, u = this.u;
    if (cam === rt.camera && !(rt.game && rt.game.photo)) {
      this.allyFade(cam); this.propFade(cam); uttaFog(this, true);   // K1889：寄せて見せる間の霞の合い（描く間だけ）
      // この尾根でカメラが寄った時だけ自分の笠を透かす。描いた後は既存の処理で材質を戻す。
      if ((rt.def.nearSelfHatFadeRadius || rt.world.def.battleKey === 'shigisan') && this.fpK < 0.72 && u.alive) {
        const hat = u.human?.root.visible && u.human.root.parent ? u.human.parts?.hat || u.head : u.head;
        if (hat && hat.visible) {
          hat.getWorldPosition(_fpS);
          if (_fpS.distanceTo(cam.position) < (rt.def.nearSelfHatFadeRadius ?? 3.4)) hat.traverse(this.nearAllyFadePart);
        }
      }
    }
    // 12/18 遊んだ人の声①（姉川 PC・スマホ「カメラが主人公の体の中に入り、画面の下に黒い塊」）：三人称のまま壁・柵・人に寄せられて
    //   カメラが本人の体の筒（半径 0.6m・足もと〜頭の上）か頭の 1m 内に入ると、兜と胴の裏が画面の下を黒く塞いだ。その間は本人と背の旗を描かない
    //   （武器も体の物なので一緒に隠れる。離れればすぐ戻る・play_voice_1218.js・?v1218=0 で前）
    if (V1218 && cam === rt.camera && this.fpK < 0.72 && !this.roomFpBlend && u.alive && !(rt.game && rt.game.photo)) {
      const hx = cam.position.x - u.pos.x, hz = cam.position.z - u.pos.z, hy = cam.position.y - u.pos.y - (u.mounted ? RIDE.y : 0), hd = Math.hypot(hx, hz);
      if ((hd < 0.6 && hy > -0.3 && hy < 2.0) || Math.hypot(hd, hy - 1.55) < 1.0) {
        const hid = [];
        for (const o of [u.mesh, u.human && u.human.root, u.flag]) if (o && o.visible) { o.visible = false; hid.push(o); }
        this.hid = hid;
        return;
      }
    }
    // 11/19 kaito「何この画角」：壁に寄せられて一人称へ移る間（roomFpBlend・室内も廊下も）は、寄り具合が低くても目の近くなら兜と胴を描かない（下の距離の見張りはそのまま）
    if (cam !== rt.camera || (this.fpK < 0.72 && !this.roomFpBlend) || (rt.game && rt.game.photo) || !u.alive) return;
    // 11/17 K358（iMac 信貴山「平らな所でも体が消えて槍だけ」）：一人称の度合い（fpK）だけが高いまま、戦ごとの視点の作りでカメラが
    //   本人の四歩ほど後ろに置かれると、下の一人称の切り取り（胴・首・兜を描かない）が三人称の画面に掛かっていた。実際に目の近く（1.2m 内）にいる時だけ切る。
    if (Math.hypot(cam.position.x - u.pos.x, cam.position.z - u.pos.z) > 1.2 ||
        Math.abs(cam.position.y - (u.pos.y + 1.56 + (u.mounted ? RIDE.y : 0))) > 1.2) return;
    const hid = [];
    for (const o of [u.flag, u.uma]) if (o && o.visible) { o.visible = false; hid.push(o); }
    const h = u.human;
    // K1553：火縄銃を頬に当てて覗く絵（構えるまでは右下から奥へ伸びる姿）。込めの間は今までの体の手と筒を見せる
    if (K1553 && this.weapon === 'gun' && hinawaShow(this, cam)) {
      for (const o of [u.mesh, h && h.root]) if (o && o.visible) { o.visible = false; hid.push(o); }
      this.hid = hid;
      return;
    }
    // 火縄銃で狙う時は、自分の体と筒を隠して照門（画面の札）でのぞく（頬付けした腕と台木が目の前をふさがないように）
    if (this.weapon === 'gun' && this.aimK > 0.5) {
      for (const o of [u.mesh, h && h.root]) if (o && o.visible) { o.visible = false; hid.push(o); }
      this.hid = hid;
      return;
    }
    // （前は）自分の体を左右に映して描いた：兵の体は右手（武器）が体の左に来る作りなので、一人称では映して、
    // 武器を右手で画面の右に、手綱を左手で画面の左に見せる（動きの計算は映す前のまま。描く間だけ）
    //   11/3 AV 3：兵の根をいつも映す作りにした（units_look.js mirrorMatrix）ので、一人称でも重ねて映さない
    // 目のすぐ前に来た自分の袖・肩の板（胴丸）は描かない。作った袖は隠す
    // 初陣の胴丸は肩と袖が目を囲む。手と槍を残し、目の周りの具足だけ広めに除く。
    // 目の周り（肩・袖・兜の錣）だけを切る。胴丸は手ごとの形なので、胴丸を隠すと自分の手も消えていた（kaito 11/1 E「一人称で槍と手が見えない」）
    // 手のそばの具足（籠手）だけ残し、胴・肩・袖・草摺は描かない（十五の3・BW）
    const hb = h && h.bones;
    // 残す球の中心は手首から指の方へ 8cm 寄せ、半径 10cm で手と手甲だけ残す（K098 11/14：手首を中心にすると前腕の籠手の筒の口まで残り、一人称で手が黒い筒の塊に見えた）
    if (hb && hb.RightHand && hb.LeftHand) {
      const fing = (hand, fore, out) => { hand.getWorldPosition(out); if (!fore) return out; fore.getWorldPosition(_fpS); _fpS.subVectors(out, _fpS); const l = _fpS.length(); return l > 1e-4 ? out.addScaledVector(_fpS, 0.08 / l) : out; };
      setFpCut(cam.position, 0.36, fing(hb.RightHand, hb.RightForeArm, _fpH0), fing(hb.LeftHand, hb.LeftForeArm, _fpH1));
    }
    else setFpCut(cam.position, 0.36);
    setFpArm(true);
    if (h && h.parts) {
      // 兜・顔・面頬も描かない（作った甲冑は頭の骨の受けに付くので、頭の骨を縮めても残って目の前を塞いでいた。kaito 11/2 V）
      // 胴も見せない（十五の3・BW。kaito 11/6「手は見えてよいが胴が見えると見づらい」）：胴の具足（gusoku・段）と腰の物を描かない。手と武器は胴丸の手足の形に残る
      for (const k of ['sodeP', 'sodeN', 'yoke', 'back', 'pole', 'kabuto', 'face', 'menpo', 'hat', 'gusoku', 'domaruBands', 'koshi', 'f95haori']) { const o = h.parts[k]; if (o && o.visible) { o.visible = false; hid.push(o); } }
      const hs = h.bones && h.bones.Head && h.bones.Head._sock;
      if (hs && hs.visible) { hs.visible = false; hid.push(hs); }
      // K2009：今の足軽の体（K697 の形・parts.k705）は上の胴丸の切り取りが掛からず、自分の黒い胴と肩が画面の下を塞いだ。描く間だけ切り取りの写しへ
      if (!this.fpBodySw) this.fpBodySw = fpBodyOn(h.parts.k705);
      // 馬上：自分の馬のたてがみは目の真ん前（数 cm）に来て画面を塞ぐ。一人称では描かない
      // 12/08 K828（kaito「馬が透明」）：鬣を隠すと首の上が抜けて耳だけ浮いた。既定は描く（?mane1207=0 で前の隠す作り）
      if (this.mounted && u.mesh && /[?&]mane1207=0\b/.test(globalThis.location?.search || '')) {
        if (this._maneOf !== u.mesh || this._maneH !== this.horse) { this._maneOf = u.mesh; this._maneH = this.horse; this._mane = []; u.mesh.traverse((o) => { if (o.isMesh && /^horse_hair/.test(o.name)) this._mane.push(o); }); }
        for (const o of this._mane) if (o.visible) { o.visible = false; hid.push(o); }
      }
      // 12/06 kaito「変な感じ」：馬上の一人称で、立てて持つ自分の槍の柄が画面の真ん中を上から下まで割った。振っていない間だけ描かない
      if (SPLINE1206 && this.mounted && u.wpn?.visible && !u.swing && (u.wpnKind || u.lookWeapon) === 'spear' && (this.poleSplitsScreen(u.wpn, cam) || this.poleFromBottom(u.wpn, cam) || (K787_SIDE && !globalThis.__apx?.k787side0 && this.poleFromBottom(u.wpn, cam, true) && pokeDist(u.wpn, cam.position) < 1.0))) { u.wpn.visible = false; hid.push(u.wpn); }
      // 馬上：鞍に座った腿の筒（袴・佩楯の部品）は目の真下 0.5m に来て、見下ろすと中の空いた青い板が浮いて見える。一人称では描かない（見本の体の腿がそのまま見える）
      // 12/06 kaito「変なの見える」：馬上の一人称で、手綱を持つ左の腕（袖・籠手）が画面の左下を大きな灰色の塊で塞いだ。馬上は左の腕を描かない（?spline1206=0 で前）
      //   12/06 kaito「その左手消さないで」：手綱を握る左の腕と手は描く（上の一行は取りやめ）
      if (this.mounted) for (const k of ['thighP', 'thighN']) { const o = h.parts[k]; if (o && o.visible) { o.visible = false; hid.push(o); } }
      // 前腕の籠手の筒：込めの最中など、手が目の前（0.45m 以内）へ来て肘より近い時は、筒を手首の側からのぞくことになり、
      //   口の空いた黒い塊が手にくっついて見える（馬上の一人称の込め直し）。その時だけ描かない
      if (h.bones) for (const [k, side] of [['foreP', 'Right'], ['foreN', 'Left']]) {
        const o = h.parts[k], bh = h.bones[side + 'Hand'], be = h.bones[side + 'ForeArm'];
        if (!o || !o.visible || !bh || !be) continue;
        const dh = bh.getWorldPosition(_fpS).distanceTo(cam.position), de = be.getWorldPosition(_fpS).distanceTo(cam.position);
        if (dh < 0.45 && dh < de - 0.04) { o.visible = false; hid.push(o); }
      }
      // 腕の籠手・肩の部品が目のすぐ前（0.12m 以内）に来たら隠す（振りかぶった二の腕で画面が塞がらない）
      for (const k of ['upperP', 'upperN', 'sleeveP', 'sleeveN', 'haori']) {
        const o = h.parts[k];
        if (!o || !o.visible || !o.geometry) continue;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const bs = o.geometry.boundingSphere;
        _fpS.copy(bs.center).applyMatrix4(o.matrixWorld);
        // 二の腕は目のそばに来やすい（刀を振る時など）ので、少し遠くから隠す
        const near = /^upper|^sleeve/.test(k) ? 0.22 : 0.12;
        if (_fpS.distanceTo(cam.position) - bs.radius * o.matrixWorld.getMaxScaleOnAxis() < near) { o.visible = false; hid.push(o); }
      }
    }
    if (h && h.root.visible && h.root.parent && h.bones && h.bones.Head) {
      // 頭の骨を小さく縮めると、頭に付いた物（兜・顔・胴丸の兜）がまとめて消える
      const hb = h.bones.Head;
      hb.scale.setScalar(0.001);
      // 骨は行列の自動更新を止めてある。縮尺だけ変えても笠と顔が残り、視界を覆ってしまう。
      hb.updateMatrix();
      hb.updateMatrixWorld(true);
      this.hidHead = hb;
    } else {
      // 骨の無い形（画質「低」）：胴に兜が付いているので胴ごと隠し、手と武器・脚だけ見せる
      for (const o of [u.body, u.head]) if (o && o.visible) { o.visible = false; hid.push(o); }
    }
    this.hid = hid;
  }

  // 戦の気配を音へ渡す（0.2秒おき。すぐそばを通る馬を聞き逃さない）：
  //   approach：こちらへ寄せてくる敵の大勢（近いほど・多いほど大きい）と、その向き（左右の振り）・遠さ
  //   tense：押されている度合い（近くの敵が味方より多い・味方の士気が落ちている）。crumble：近くの味方の隊が崩れかけた瞬間
  senseWar(dt) {
    this.warT = (this.warT || 0) - dt;
    if (this.warT > 0 || !this.rt.army || !this.u.alive) return;
    this.warT = 0.2;
    const u = this.u, army = this.rt.army;
    let ap = 0, ax = 0, az = 0, apN = 0, foes = 0, friends = 0, low = 0, cav = 0, cavNear = 0;
    for (let _a = army.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (!o.alive || o.isStruct || o === u) continue;
      const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d = hyp2(dx, dz);
      if (d > 160) continue;
      // 近くを駆ける騎馬（敵味方とも）：地鳴りと足もとの震えに
      if (o.mounted && d < 45 && o.mv && Math.abs(o.pos.y - u.pos.y) < 6) {
        const sp = Math.hypot(o.mv.x, o.mv.z);
        if (sp > 4.5) {
          const pace = Math.min(1.4, sp / 7);
          cav += (1 - d / 45) * (1 + 2 * Math.max(0, 1 - d / 12)) * pace;
          // 音は遠くから届くが、画面を揺らすのは同じ地面の十二歩以内を通る馬だけ。
          if (d < 12 && Math.abs(o.pos.y - u.pos.y) < 2 && !army.wallBetween(u.pos, -1, o.pos)) cavNear += (1 - d / 12) * pace;
        }
      }
      if (o.team !== u.team) {
        if (d < 30) foes++;
        const v = o.vel, sp = v ? Math.hypot(v.x, v.z) : 0;
        // 寄せてくる：こちらへ向かう速さがある者
        if (d > 6 && sp > 0.8 && -(v.x * dx + v.z * dz) / (d * sp) > 0.5) { const w = (1 - d / 160) * (o.mounted ? 2 : 1); ap += w; ax += dx * w; az += dz * w; apN++; }
      } else if (d < 30) { friends++; if (o.fleeing || (o.group && o.group.morale < 35)) low++; }
    }
    const approach = Math.min(1, ap / 25);
    // 向き：自分の見ている向きに対して左右どちらから来るか
    const al = Math.hypot(ax, az) || 1, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const pan = apN ? Math.max(-1, Math.min(1, -((ax / al) * fz - (az / al) * fx))) : 0;
    const dist = apN ? al / ap : 0;
    const tense = Math.min(1, Math.max(0, (foes - friends) / 10) + (friends ? low / friends : 0) * 0.8);
    const crumble = friends >= 4 && low / friends > 0.4 && !((this.crumbleT ?? -99) + 25 > this.rt.t);
    if (crumble) this.crumbleT = this.rt.t;
    // 自分が駆けていれば自分の馬も数える（群れで駆けるほど地が鳴る）
    if (this.mounted && Math.abs(this.hspd || 0) > 7) cav += 1.5;
    this.cavRumble = Math.min(1, cav / 7);
    this.cavShake = Math.min(1, cavNear / 3);
    const scene = this._warScene || (this._warScene = {});
    scene.approach = approach; scene.approachPan = pan; scene.approachDist = dist;
    scene.tense = tense; scene.crumble = crumble ? 1 : 0; scene.hoofRumble = this.cavRumble;
    setScene(scene);
  }

  // 描く直前（cam）と後（null）：カメラと自分の間に入った小さな建て物（足場・櫓・小屋など、差し渡し 16m まで）を隠す
  // 寄せ（camBlockHit）で間に合わない細い格子（足場の骨組み）が画面を塞がないように。大きな塀や柵は寄せに任せる
  propFade(cam) {
    if (!cam) { if (this.propHid) { for (const o of this.propHid) o.visible = true; this.propHid = null; } return; }
    // 陣幕や小物を透かさない（kaito 10/23 稲生 22「透けさせない」）。カメラは寄せ（camBlockHit）で前へ出す。
    if (!this.rt.def.propFade) return;
    if (!this.blockers || !this.blockers.length || this.fpK > 0.5) return;
    const u = this.u, head = this._pfHead || (this._pfHead = new THREE.Vector3());
    head.set(u.pos.x, u.pos.y + 1.5 * ((u.mesh && u.mesh.scale.y) || 1) + (this.mounted ? RIDE.y : 0), u.pos.z);
    const L = cam.position.distanceTo(head);
    if (L < 0.5) return;
    if (!this.pray) this.pray = new THREE.Raycaster();
    this.pray.camera = cam;
    const hid = this.propHidden || (this.propHidden = []); hid.length = 0;
    // カメラが櫓・足場の骨組みの中に入り込んだ時（柱の隙間を抜けて寄せが効かない）：その物ごと隠す
    const cc = this._pc || (this._pc = new THREE.Vector3());
    const sight = this._pfSight || (this._pfSight = new THREE.Vector3());
    sight.copy(head).sub(cam.position).normalize();
    for (const o of this.blockers) {
      // 束全体は隠さない。個々の面でカメラを寄せる判定に任せる。
      if (!camBlockVisible(o, this.rt.scene) || !o.geometry || o.isBatchedMesh || o.isInstancedMesh || o.userData.camSurfaceFade) continue;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.z);
      if (r > 8) continue;
      cc.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
      // カメラが中に入った物でも、自分との間を塞ぐ時だけ隠す。横や後ろの陣幕・幟まで消すと「近づいたら透ける」に見えた（kaito 10/22 稲生 9）。
      if (cc.distanceTo(cam.position) < r * 0.85) {
        const t = (cc.x - cam.position.x) * sight.x + (cc.y - cam.position.y) * sight.y + (cc.z - cam.position.z) * sight.z;
        const px = cc.x - cam.position.x - sight.x * t, py = cc.y - cam.position.y - sight.y * t, pz = cc.z - cam.position.z - sight.z * t;
        if (t > -r * 0.2 && t < L + r * 0.2 && px * px + py * py + pz * pz < r * r * 0.36) { o.visible = false; hid.push(o); }
      }
    }
    const dir = this._pfDir || (this._pfDir = new THREE.Vector3());
    dir.copy(head).sub(cam.position).normalize();
    // 真ん中と左右上下の五本の線：どれかに当たった小さな物を隠す
    const right = this._pfRight || (this._pfRight = new THREE.Vector3());
    right.crossVectors(dir, _WORLD_UP).normalize();
    const from = this._pfFrom || (this._pfFrom = new THREE.Vector3());
    const toH = this._pfToH || (this._pfToH = new THREE.Vector3());
    for (const [a, b] of _PF_OFFSETS) {
      from.copy(cam.position).addScaledVector(right, a); from.y += b;
      toH.copy(head).sub(from).normalize();
      this.pray.set(from, toH);
      this.pray.far = Math.max(0.1, from.distanceTo(head) - 0.6);
      const hits = this.propHits || (this.propHits = []); hits.length = 0;
      for (const o of this.blockers) {
        if (o.isBatchedMesh || o.isInstancedMesh || !camBlockVisible(o, this.rt.scene)) continue;
        camBlockRaycast(o, this.pray, hits);
      }
      for (const h of hits) {
        const o = h.object;
        if (!o.visible || hid.includes(o) || o.userData.camSurfaceFade) continue;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.z) > 8) continue;
        o.visible = false; hid.push(o);
      }
    }
    this.propHid = hid.length ? hid : null;
  }

  // 12/23 F58（?f58near=1）：手に持つ得物の柄がレンズに触れないところまで、カメラを本人の方へ寄せる（上の allyFade の頭で呼ぶ）
  //   12/23 F19 の数え：寄せる前のカメラの 1.7m 内だけ集めると、寄せた先の 1.7m に入る味方（本人から 2.5m より遠い）を見落とし、体ごと隠す味方が増えた。
  //   集める半径を 1.7m＋寄せの最大 0.9m にし、player.js K1218CAM と同じ決まり（1.7m 内・見る向きから 37 度より外・高さ 2.2m 内）で、寄せた先ごとに体ごと隠れる味方を数える。
  //   選ぶのは「体ごと隠れる味方が一番少なく、その中で柄がレンズに触れる得物が一番少なく、その中で一番浅い」寄せ。寄せない時より良くならなければ寄せない（体ごと隠れる味方は寄せで増えない）
  //   寄せない時より得物の隠しが増える所は選ばない（野田・三方ヶ原・設楽原で体を守る代わりに得物の隠しが増えた）
  // 12/24 F15（?f15yoke=1・既定は切・F58 の ?f58near の残り：カメラが味方の体の筒〔半径 1m・武将 1.2m〕に入る近さでは、寄せても離れず体ごと描く間隠していた）：
  //   隠す前に、カメラを筒の外の横（画面の左右）か上（頭の上）へよける。よけの量は筒に入る味方が一番少なくなる一番小さい物を選び（最大 1.8m）、家の当たり・壁・地面に入る所は選ばない。
  //   よけは滑らかに（戦の時計の一秒に 1 の割合で寄せ（12/24 揺れの数で 3→1）、筒が無くなれば同じ割合で戻す。前のコマのよけが効くうちは向きを変えない）。見る先の点は変えない（本人が画面の同じ所に残るよう、よけた所から同じ点へ向け直す）。兵の形・数・動き・当たりは変えない
  f15Yoke(cam) {
    const now = this.rt.army?.time ?? performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - (this._f15T ?? now))); this._f15T = now;   // 戦の時計で（描く回数に依らない）
    const off = this._f15Off || (this._f15Off = new THREE.Vector3()), c0 = _f15C.copy(cam.position), u = this.u, rt = this.rt;
    const near = []; for (const o of rt.army.units) { if (o === u || !o.alive || o.dying || o.downed || !o.mesh || o.team !== u.team) continue; const ex = o.pos.x - c0.x, ez = o.pos.z - c0.z; if (ex * ex + ez * ez < 6.25) near.push(o); }
    const R = (o) => (o.type === 'busho' || o.general || o.commander || o.named || o.isGeneral) ? 1.2 : CAM_LENS_BODY;
    const inside = (x, y, z) => { let n = 0; const qx = u.pos.x - x, qz = u.pos.z - z, ql = Math.hypot(qx, qz) || 1, sx = qx / ql, sz = qz / ql;
      for (const o of near) { const r = R(o) + F15Y_GAP, ex = o.pos.x - x, ez = o.pos.z - z, d2 = ex * ex + ez * ez, hy = Math.abs(o.pos.y + 1.2 + (o.mounted ? RIDE.y : 0) - y);
        if (d2 < r * r && hy < 3) { n++; continue; }
        // player.js K1218CAM（カメラの 1.7m 内・見る向きから 37 度より外・高さ 2.2m 内の味方を体ごと隠す）にも掛からない所を選ぶ
        if (R(o) < 1.1 && d2 < 2.89 + 0.3 && hy < 2.2 && ex * sx + ez * sz < 0.8 * Math.sqrt(d2)) n++; } return n; };   // player.js の隠しと同じ幅   // player.js の隠しと同じ高さの幅（体の 1.2m の高さから上下 3m）
    let want = null;
    if (near.length && inside(c0.x, c0.y, c0.z)) {
      cam.getWorldDirection(_f15E); const rx = -_f15E.z, rz = _f15E.x, rl = Math.hypot(rx, rz) || 1, eye = _f15Y.set(u.pos.x, u.pos.y + 1.5 + (u.mounted ? RIDE.y : 0), u.pos.z);
      const why = globalThis.__apx?.f15yokeSnap ? {} : null, no = (k) => { if (why) why[k] = (why[k] || 0) + 1; return false; };
      const g0 = c0.y - cameraGroundAt(rt.world, c0.x, c0.z), t0 = terrainSideClear(rt.world, c0.x, c0.y, c0.z);   // 今のカメラが既に坂に近い時は、それより悪くならない所を取る
      const ok = (x, y, z) => { _f15E.set(x, y, z); const gy = y - cameraGroundAt(rt.world, x, z); if (gy < Math.min(0.65, g0 - 0.05) || gy < 0.3) return no('g'); if (t0 && !terrainSideClear(rt.world, x, y, z)) return no('t'); if (this.camInSolid?.(_f15E)) return no('s'); if (cameraWallBlocked(rt, eye, _f15E)) return no('w'); return true; };
      // 筒に入る味方が一番少ない所（同じなら一番浅いよけ）。今より減らない時はよけない。乱れた陣で全部は出られない時も、減らせる分だけよける
      const wl = []; for (const o of near) if (o.wpn && o.wpn.visible) wl.push(o.wpn); const sc = (x, y, z) => { let n = inside(x, y, z) * 10; if (wl.length) { _f15W.set(x, y, z); for (const w of wl) if (pokeDist(w, _f15W) < lensHeld()) n++; } return n; };   // 体ごとの隠しを先に減らし、その中で柄がレンズに触れる得物を減らす
      let best = null, bn = sc(c0.x, c0.y, c0.z), bm = 1e9;
      for (let m = 0.15; m <= F15Y_MAX + 1e-6 && bn >= 10; m += 0.15) for (const [ax, ay, az] of F15Y_DIRS(rx / rl, rz / rl)) { const x = c0.x + ax * m, y = c0.y + ay * m, z = c0.z + az * m; if (!ok(x, y, z)) continue; const n = sc(x, y, z), mm = m * (ay > 0.9 ? 1.6 : ay > 0 ? 1.25 : 1); if (n < bn || (n === bn && best && mm < bm)) { best = [ax * m, ay * m, az * m]; bn = n; bm = mm; } }   // 横を先に（上は見下ろしが強くなるので重く数える）
      // 前のコマのよけがまだ同じだけ効くなら、向きを変えない（左右の行き来で揺らさない）
      const pw = this._f15Want; if (pw && ok(c0.x + pw[0], c0.y + pw[1], c0.z + pw[2]) && sc(c0.x + pw[0], c0.y + pw[1], c0.z + pw[2]) <= bn) best = pw;
      if (best) want = best;
      if (globalThis.__apx?.f15yokeSnap) this._f15dbg = { why, n: near.length, in0: inside(c0.x, c0.y, c0.z), want, c: [+c0.x.toFixed(2), +c0.y.toFixed(2), +c0.z.toFixed(2)], al: near.slice(0, 4).map((o) => [o.name || o.type, +Math.hypot(o.pos.x - c0.x, o.pos.z - c0.z).toFixed(2), +(c0.y - o.pos.y).toFixed(2)]) };
    }
    // よけても前のコマに体ごと隠れた味方が筒の近くに居れば（本人に抱き付く近さ）、上へ足す（最大 0.4m・0.1m ずつ）。居なければ戻す
    const P0 = this._f15Prev, still = !!(P0 && near.some((o) => P0.has(o.mesh) || (o.human && P0.has(o.human.root))));
    this._f15Up = still ? (globalThis.__apx?.f15yokeSnap ? 0.4 : Math.min(0.4, (this._f15Up || 0) + 0.1)) : Math.max(0, (this._f15Up || 0) - dt * 0.8);
    this._f15Want = want;
    const k = globalThis.__apx?.f15yokeSnap ? 1 : Math.min(1, dt * F15Y_RATE), tx = want ? want[0] : 0, ty = (want ? want[1] : 0) + this._f15Up, tz = want ? want[2] : 0;
    off.x += (tx - off.x) * k; off.y += (ty - off.y) * k; off.z += (tz - off.z) * k;
    if (off.lengthSq() > 1e-6) {
      // 見る先（今の向きで本人までの奥行きの点）は動かさず、カメラだけ動かして同じ点へ向け直す（本人が画面の同じ所に残る）
      cam.getWorldDirection(_f15E); const L = Math.max(1.5, Math.hypot(u.pos.x - c0.x, u.pos.z - c0.z)); _f15W.copy(c0).addScaledVector(_f15E, L);
      cam.position.add(off); cam.lookAt(_f15W); cam.updateMatrixWorld(); (this._f15Ap || (this._f15Ap = new THREE.Vector3())).copy(off);   // 次のカメラの追いの前に player_camera.js が戻す
    }
  }

  f58NearPull(cam) {
    // 12/24：時は戦の時計で測る（描くのが遅い時も、戦の一コマあたりの動きを変えない。止めている間は動かない）
    const now = typeof this.rt.t === 'number' ? this.rt.t : performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - (this._f58T ?? now))); this._f58T = now;
    if (this._f58Ap) { if (this._f58Set && cam.position.distanceToSquared(this._f58Set) < 1e-10) cam.position.sub(this._f58Ap); this._f58Ap = null; }   // 同じコマに二度呼ばれても寄せを重ねない（次の追いの前に player_camera.js も戻す。誰かが動かした後なら戻さない）
    const P = this.u.pos, tx = P.x, ty = P.y + 1.5, tz = P.z, c0 = cam.position;
    const dx = tx - c0.x, dy = ty - c0.y, dz = tz - c0.z, L = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / L, uy = dy / L, uz = dz / L, maxP = Math.max(0, Math.min(0.9, L - 1.2)), hl = Math.hypot(ux, uz) || 1, sx = ux / hl, sz = uz / hl;
    const list = [], listO = [], side = []; for (const o of this.rt.army.units) { if (o === this.u || !o.alive || o.dying || o.downed || !o.mesh) continue; const ex = o.pos.x - c0.x, ez = o.pos.z - c0.z, e2 = ex * ex + ez * ez; if (o.wpn && o.wpn.visible && e2 < 49) { list.push(o.wpn); listO.push(o); }   // 長柄（六 m）の先は持ち手から遠くまで届くので 7m 内の得物を見る
      if (o.team === this.u.team && e2 < F58_SIDE_R2) side.push(o); }
    // その場のカメラで K1218CAM に掛かる味方の数（player.js と同じ式）
    const sideN = (x, y, z) => { let n = 0; for (const o of side) { const ex = o.pos.x - x, ez = o.pos.z - z, d2 = ex * ex + ez * ez; if (d2 >= 2.89) continue; const bu = o.type === 'busho' || o.general || o.commander || o.named || o.isGeneral, hy = Math.abs(o.pos.y + 1.2 + (o.mounted ? RIDE.y : 0) - y);
      // 体の中に入る近さ（player.js の手前の帯・視線を塞ぐ味方・行き先を覆う味方：1m・武将 1.2m）も体ごと隠れる
      if (d2 < (bu ? 1.44 : CAM_LENS_BODY ** 2) && hy < 3 && ex * sx + ez * sz > -0.4) { n++; continue; }
      if (!bu && ex * sx + ez * sz < 0.8 * Math.sqrt(d2) && hy < 2.2) n++; } return n; };
    const wpnN = (e) => { let n = 0; for (const w of list) if (pokeDist(w, e) < lensHeld()) n++; return n; };
    // 12/24 揺れ（司令塔の振り：一秒の動きの量が旗なしより増えない）：寄せ・ずらしの先を毎コマ選び直すと、同じ良さの先の間を跳ね、寄せは一コマで 0.9m 飛んだ。
    //   ①同じ良さなら今いる所に近い先を選ぶ（跳ねない）②寄せ・ずらしは一秒 3m まで・戻りは 0.6m まで、先の近くでは緩める（急に止まらない）。本人に近づき過ぎた時も一秒 2m で戻す（跳ばない）
    const e = _f58E, P0 = this._f58Pull || 0, S0 = this._f58S || 0, V0 = this._f58V || 0;
    let tp = 0, ts = 0, tv = 0;
    if (list.length || side.length) {
      const s0 = sideN(c0.x, c0.y, c0.z), w0 = wpnN(c0);
      if (s0 || w0 || P0 > 0.001) { let bs = s0, bw = w0, bc = P0;
        for (let p = 0.15; p <= maxP + 1e-6; p += 0.15) { e.set(c0.x + ux * p, c0.y + uy * p, c0.z + uz * p); const sn = sideN(e.x, e.y, e.z); if (sn > s0) continue; const wn = wpnN(e); if (wn > w0) continue;
          const c = Math.abs(p - P0) + 0.2 * p; if (sn < bs || (sn === bs && wn < bw) || (sn === bs && wn === bw && c < bc)) { bs = sn; bw = wn; bc = c; tp = p; } }
        if (bs === s0 && bw === w0 && !(s0 || w0)) tp = 0; }
    }
    tp = Math.min(tp, maxP);
    // 12/24 F19 の数え（上杉・北条・高遠・長谷堂・神流川）：体を描く味方が増え、その柄がレンズに触れて得物だけ隠される形が増えた（kaito 12/15「武器が消える」）。
    //   寄せた先でも柄が触れる時は、カメラを横へ（0.18・0.35・0.5m）か上へ（0.25・0.4m）ずらし、柄の通り道をレンズの外へ出す。体ごと隠れる味方を増やさず、得物の隠しが減る所だけ。地面の 0.3m より下へは行かない
    const qx = c0.x + ux * tp, qy = c0.y + uy * tp, qz = c0.z + uz * tp;
    if (list.length) {
      e.set(qx, qy, qz); const sb = sideN(qx, qy, qz), wb = wpnN(e);
      if (wb > 0 || Math.abs(S0) > 0.001 || V0 > 0.001) { let bw = wb, bc = Math.abs(S0) + V0; const W = this.rt.world;
        for (const v of F58_LIFT) for (const sd of F58_SIDE) { if (!sd && !v) continue; const x = qx + sz * sd, y = qy + v, z = qz - sx * sd; if (W?.heightAt && y < W.heightAt(x, z) + 0.3) continue;
          if (sideN(x, y, z) > sb) continue; e.set(x, y, z); const wn = wpnN(e); if (wn > wb) continue; const c = Math.abs(sd - S0) + Math.abs(v - V0) + 0.2 * (Math.abs(sd) + v);
          if (wn < bw || (wn === bw && c < bc)) { bw = wn; bc = c; ts = sd; tv = v; } }
        if (bw === wb && !wb) { ts = 0; tv = 0; } }
    }
    // 12/24 揺れの直し二（F15 の数え：描きながら遊ぶと、旗の入で急な向き変わりが 1.4〜1.6 倍）：一コマで速さが 0 から一秒 3m に変わっていた。
    //   寄せ・ずらしを「ばね」（速さを持ち、急に速さを変えない・行き過ぎない形）で動かす。寄せは 0.3 秒ほど、戻りは 0.6 秒ほどで着く。
    //   緩めた途中の所で体ごと隠れる味方が増えるコマだけ、ばねを強める（跳ばない）
    const W0 = this._f58W || (this._f58W = { p: 0, s: 0, v: 0 });
    const spring = (cur, tgt, k, w) => { if (globalThis.__apx?.f58snap) { W0[k] = 0; return tgt; }   // 12/24 F15：同じコマの前後の道具だけが立てる（寄せの行き着いた先で描く）
      const x0 = cur - tgt, v0 = W0[k], ex = Math.exp(-w * dt), c = v0 + w * x0; let v = (v0 - w * c * dt) * ex;
      const am = (w > 10 ? 16 : 8) * dt; if (v - v0 > am) v = v0 + am; else if (v0 - v > am) v = v0 - am;   // 速さの変わりは一秒に 8m/s まで（急な向き変わりを作らない）
      if (Math.abs(v) > 3) v = Math.sign(v) * 3; W0[k] = v; return cur + (v0 + v) * 0.5 * dt; };
    const wOf = (cur, tgt) => Math.abs(tgt) > Math.abs(cur) ? 6 : 4;
    const Wp = W0.p, Ws = W0.s, Wv = W0.v;
    let PP = spring(P0, tp, 'p', wOf(P0, tp)), S = spring(S0, ts, 's', wOf(S0, ts)), V = spring(V0, tv, 'v', wOf(V0, tv));
    if ((side.length) && (PP > 0.001 || Math.abs(S) > 0.001 || V > 0.001) && sideN(c0.x + ux * PP + sz * S, c0.y + uy * PP + V, c0.z + uz * PP - sx * S) > sideN(c0.x, c0.y, c0.z)) {
      W0.p = Wp; W0.s = Ws; W0.v = Wv; PP = spring(P0, tp, 'p', 12); S = spring(S0, ts, 's', 12); V = spring(V0, tv, 'v', 12); }
    PP = Math.max(0, Math.min(PP, Math.max(maxP, P0 - 2 * dt))); if (V < 0) V = 0;
    // 12/24 F19（?f19cam=1）：寄せた後の所で体ごと隠れる味方が残れば、肩越しに上げる・ずらす先から一番減る所（同じなら浅い所）を足す。減らなければ足さない。一秒 1m で寄せ・戻す
    if (f19CamOn()) { const bx = c0.x + ux * PP + sz * S, by = c0.y + uy * PP + V, bz = c0.z + uz * PP - sx * S, n0 = side.length ? sideN(bx, by, bz) : 0; let fs = 0, fv = 0;
      if (n0) { let bn = n0; const Wd = this.rt.world; // 得物だけ隠れる数＝柄がレンズに触れる得物のうち、持ち主が体ごと隠れない物（体が見えるようになった味方の柄が触れて「得物だけ消える」形を増やさない）
        const hid1 = (o, x, y, z) => { if (o.team !== this.u.team) return false; const ex = o.pos.x - x, ez = o.pos.z - z, d2 = ex * ex + ez * ez; if (d2 >= 2.89) return false; const bu = o.type === 'busho' || o.general || o.commander || o.named || o.isGeneral, hy = Math.abs(o.pos.y + 1.2 + (o.mounted ? RIDE.y : 0) - y);
          return (d2 < (bu ? 1.44 : CAM_LENS_BODY ** 2) && hy < 3 && ex * sx + ez * sz > -0.4) || (!bu && ex * sx + ez * sz < 0.8 * Math.sqrt(d2) && hy < 2.2); };
        const wo = (x, y, z) => { e.set(x, y, z); let n = 0; for (let i = 0; i < list.length; i++) if (pokeDist(list[i], e) < lensHeld() + 0.1 && !hid1(listO[i], x, y, z)) n++; return n; };   // 0.1m 余して数える
        const dn = []; for (const o of this.rt.army.units) { if (o === this.u || !o.wpn || !o.wpn.visible || !(o.downed || o.dying || !o.alive)) continue; const ex = o.pos.x - bx, ez = o.pos.z - bz; if (ex * ex + ez * ez < 49) dn.push(o.wpn); }   // 倒れた兵の得物は 2.2m 内で隠れる（player_view の closeLong）
        const wo2 = (x, y, z) => { let n = wo(x, y, z); for (const w of dn) if (pokeDist(w, e) < 2.3) n++; return n; };
        const w0 = wo2(bx, by, bz); for (const [sd, v] of F19CAM_C) { const x = bx + sz * sd, y = by + v, z = bz - sx * sd; if (Wd?.heightAt && y < Wd.heightAt(x, z) + 0.3) continue; const n = sideN(x, y, z); if (n >= bn) continue; if (wo2(x, y, z) > w0) continue; bn = n; fs = sd; fv = v; } }   // 12/24 司令塔：得物の隠しを増やす先は選ばない（kaito 12/15）
      const F = this._f19C || (this._f19C = { s: 0, v: 0 }), k = globalThis.__apx?.f19camSnap ? 1e9 : dt;
      F.s += Math.max(-k, Math.min(k, fs - F.s)); F.v += Math.max(-k, Math.min(k, fv - F.v)); S += F.s; V += F.v;
      if (globalThis.__apx?.f19camN) { const A = globalThis.__apx.f19camN; A.f++; if (n0) A.n0++; if (fs || fv) { A.mv++; const kk = fs + '/' + fv; A[kk] = (A[kk] || 0) + 1; } } }
    this._f58Pull = PP; this._f58S = S - (this._f19C && f19CamOn() ? this._f19C.s : 0); this._f58V = V - (this._f19C && f19CamOn() ? this._f19C.v : 0);
    if (PP > 0.001 || Math.abs(S) > 0.001 || V > 0.001) { const ap = this._f58Ap = (this._f58ApV || (this._f58ApV = new THREE.Vector3())).set(ux * PP + sz * S, uy * PP + V, uz * PP - sx * S); const f19a = f19CamOn() && this._f19C && (Math.abs(this._f19C.s) > 0.001 || this._f19C.v > 0.001); if (f19a) { cam.getWorldDirection(_f58E); _f58E.multiplyScalar(L).add(cam.position); }
      cam.position.add(ap); if (f19a) cam.lookAt(_f58E); cam.updateMatrixWorld(); (this._f58Set || (this._f58Set = new THREE.Vector3())).copy(cam.position); }
  }

  // 前の描画で透かした物があれば戻す。乱戦でも味方の姿を残す。
  allyFade(cam) {
    // 宣伝の映像を録る間（tools/pv_page.js が立てる）は、自分の肩越し用の兵の透かし・隠しをしない（12/02 設楽原のショートで体だけ消えて首が浮いた）
    if (cam && globalThis.PV_REC) cam = null;
    const F = this.fadeOn;
    if (cam && f15YokeOn()) this._f15Prev = this.nearAllyHid.length ? new Set(this.nearAllyHid) : null;   // 12/24 F15：前のコマに体ごと隠した物（よけの足りなさを知る）
    if (cam && (F || this.nearAllyHid.length || this.nearAllyMats.length || this.nearSpearScales.length)) this.allyFade(null);
    if (!cam) {
      for (const entry of this.nearSpearScales) {
        entry.part.scale.set(entry.x, entry.y, entry.z);
        entry.part.updateMatrixWorld(true);
      }
      this.nearSpearScales.length = 0;
      for (const entry of this.nearAllyMats) entry.part.material = entry.source;
      this.nearAllyMats.length = 0;
      if (F) {
        for (const [o, m] of F.mats) o.material = m;
        for (const o of F.vis) o.visible = true;
        for (const [b, m] of F.bones) { b.matrix.copy(m); b.updateMatrixWorld(true); }
        this.fadeOn = null;
      }
      for (const o of this.nearAllyHid) o.visible = true;
      this.nearAllyHid.length = 0;
      this.nearAllyCam = null;
      this.nearFlagEnemy = null;
      return;
    }
    // 体は残し、視線を塞ぐ旗・馬印・竿だけを描く間避ける。入れ物は使い回す。
    const flagRadius = this.rt.def.nearFlagFadeRadius ?? 4.5;
    // カメラと自分の間を塞げない遠い兵は調べない（旗・竿の行列を全兵ぶん辿らない）。竿と旗の長さの分（10m）は余して見る
    // 12/23 F58（?f58near=1・既定は切・kaito 12/15「近づいたら、槍とか刀とか消える」）：手に持つ得物の柄がレンズの 0.6m に触れる時は、下で得物を描く間隠していた。
    //   旗が入の時は、先にカメラを本人の方へ少しずつ（0.15m 刻み・最大 0.9m・本人から 1.2m より内へは寄せない）寄せ、柄がレンズから離れればそこで止める（隠さない）。
    //   寄せは一秒 3m・戻りは 0.6m（12/24 揺れの直し）。届かない時だけ今まで通り隠す。?f15yoke（F15）は寄せた後の位置から体の筒をよける（この順）
    const k89 = uttaDodge(this, cam, 0);   // K1889：撃った先を寄せて見せる間は、よけを探し直さず前のよけを薄めて重ねるだけ
    if (!k89) {
    if (f58NearOn() && cam === this.rt.camera && this.u?.alive && this.fpK <= 0.5) this.f58NearPull(cam);
    if (f15YokeOn() && cam === this.rt.camera && this.u?.alive && this.fpK <= 0.5) this.f15Yoke(cam);
    if (F19KAME2 && !globalThis.__f19kameOff && !globalThis.__f19kame2Off && cam === this.rt.camera && this.u?.alive && this.fpK <= 0.5) this.cameraOffHeld(cam);   // 12/25 F19 ?f19kame=2：寄せ（?f58near）・よけ（?f15yoke）の後、隠す決めの直前に柄から離す（前の所で動かすと寄せが柄の方へ戻した）。__f19kame2Off＝道具の比べ用
    }
    if (k89 === 0) uttaDodge(this, cam, 1);
    const cpF = cam.position, D = this.rt.def;
    // 12/04 クラウドす（1.11 見た目『画面の真ん中を塞ぐ大きな黒い三角』・設楽原 武田側）：近い旗持ち・馬印の大きな布が斜めに写ると、黒い三角として真ん中を塞いだ。
    //   真田丸・樫井だけだった『画面の六分より大きく写る近い味方の幟・隊旗・馬印を描く間避ける』を全戦の既定にする（決めのある戦はその値・0 で切る）。
    const flagArea = D.nearFlagScreenArea ?? (NEAR_FLAG_OFF ? 0 : 0.06);
    // 今届く相手が任務の追跡先と違っても、その本人への視線を空ける。
    const focus = ((D.missionStyle === 'lesson' || D.missionStyle === 'ford' || D.missionStyle === 'raid') && this.inRange ? this.rangeCueTarget : null) ||
      (!!D.missionStyle ? D.missionSignTarget?.(this.rt) : null) ||
      this.rt.hud?.outlinedEnemy || this.rt.guideEnemy || this.lock;
    this.nearFlagEnemy = focus;
    const focusX = focus?.alive ? focus.pos.x - cpF.x : 0;
    const focusZ = focus?.alive ? focus.pos.z - cpF.z : 0;
    const focusLength2 = focusX * focusX + focusZ * focusZ;
    const cullR = Math.max(Math.hypot(this.u.pos.x - cpF.x, this.u.pos.z - cpF.z) + 10, flagRadius, D.nearLongWeaponRadius || 0, D.nearHoroRadius || 0, D.nearHatFadeRadius ?? 2.6, 8) + 2, cull2 = cullR * cullR;
    // 12/19 クラウド F20（kaito の判断の材料・?f20fade=1・既定は切）：近づくと消えて見える元だった味方の指物の隠し（目の 2.2m 内・竿が画面を割る・旗が画面の 24% 越え・
    //   肩越しを塞ぐ旗）を、布がレンズに触れる近さ（0.6m）・竿が画面を割る・画面の 24% を越えて写る時だけ隠し、ほかは隠さず薄める（nearAllyFadePart＝ditherMat の点描の透かし・竿も同じ）。
    //   __apx.f20flagmode（hide＝今の隠し／fade＝案／none＝隠さない）は同じ一コマの写真の比べだけ
    const flagMode = globalThis.__apx?.f20flagmode || (F20FADE ? 'fade' : 'hide');
    const flagOff = (part, how) => { if (!part) return; if (flagMode === 'none') return; if (flagMode === 'fade' && !(pokeDist(part, cpF) < lensHeld()) && !this.poleSplitsScreen(part, cam) && !this.flagCoversScreen(part, cam, 0.24)) { if (part.visible) part.traverse(this.nearAllyFadePart); } else if (how === 'fade') this.fadeNearFlag(part); else this.hideNearFlag(part); };
    for (const o of this.rt.army.units) {
      if (!o.mesh || o.isStruct) continue;
      const dx = o.pos.x - cpF.x, dz = o.pos.z - cpF.z;
      if (dx * dx + dz * dz > cull2) {
        // 遠い兵は敵への視線の周りだけ。長い竿の余白は保ち、槍・笠・母衣は調べない。
        if (!focusLength2) continue;
        const t = Math.max(0, Math.min(1, (dx * focusX + dz * focusZ) / focusLength2));
        if ((dx - focusX * t) ** 2 + (dz - focusZ * t) ** 2 > 100) continue;
        if (this.flagObstructs(o.flag, cam, flagRadius)) {
          flagOff(o.flag, 'fade');
          if (o.flag && o.human?.root.visible) flagOff(o.human.parts?.pole, 'fade');
        }
        if (o.look?.standard && this.flagObstructs(o.standardFlag, cam, flagRadius)) this.fadeNearFlag(o.wpn);
        continue;
      }
      // K787：一人称の間、目の 0.9m 内を通る他の兵の得物・落ち槍・旗竿を描く間避ける（敵も。目に刺さる近さでは構えも読めず、画面を貫く帯になる）
      // 12/07 長（関ヶ原 任務5 の三人称の写真で、カメラのすぐ前を通る他の兵の槍が画面を左右に横切る太い灰色の棒になった）：
      //   三人称でもカメラの 1.5m 内を通る得物・落ち槍・旗竿を描く間避ける（一人称は前のまま 0.9m）。?k1207bou=0 で前
      const tpPoke = !TP_POKE_OFF && this.fpK <= 0.5;
      if (!FP_POKE_OFF && !globalThis.__apx?.k787off && (this.fpK > 0.5 || tpPoke) && o !== this.u && dx * dx + dz * dz < 64) {
        const R = this.fpK > 0.5 ? FP_POKE_R : TP_POKE_R;
        for (const part of [o.wpn, o.dropped, o.flag, o.standardFlag, o.uma, o.human?.parts?.pole]) {
          // 12/15 kaito（関ヶ原 段1・井伊直政のすぐ横「近づいたら、槍とか刀とか消える」）：生きた兵が手に持つ得物は、柄がレンズに触れる近さ（0.6m）の時だけ避ける。
          //   前は三人称でもカメラの 1.5m 内の得物を丸ごと消し、武将・騎馬のすぐ横で手が空になった。?k1214=0 で前
          const held = K1214_GEAR && part === o.wpn && o.alive && !o.dying && !o.downed;
          if (part?.visible && pokeDist(part, cpF) < (held ? Math.min(R, lensHeld()) : R)) this.hideNearFlag(part);
        }
      }
      // 肩越しを横切る長柄を描く間だけ避ける。稲生・森部の敵の得物は残し、構えを読めるようにする。
      const longRadius = this.rt.def.nearLongWeaponRadius || 0;
      const closeLong = longRadius && o !== this.u && o.pos.distanceToSquared(cam.position) < longRadius * longRadius
        && (D.missionStyle !== 'lesson' && D.missionStyle !== 'ford' && !D.nearEnemyWeaponSolid || o.team === this.u.team || !o.alive || o.dying || o.downed || o.woundOut || o.rearWound);
      if (closeLong) {
        // 12/05 クラウド 伊賀の持ち主（230秒・坂の土橋）：倒れた兵の得物は wpnKind が none になり、地に落ちた六m の長柄が視点の一m 内を斜めに横切る黒い線に写った。落ち槍も同じく描く間避ける
        // 12/11 kaito_play_1211 の12（kaito「近づくと旗・槍が消える。手に何も持たない兵が佇む」）：決めの半径（稲生・姉川ほか 10m）の内の味方の槍・指物を丸ごと消していた。
        //   目の 2.2m 内を通る物・画面の真ん中を割る竿・画面の六分を越えて写る旗だけ描く間避け、ほかは持たせたまま描く（全戦共通・?k1211_12=0 で前）
        // 12/15：生きた味方が手に持つ得物は、柄がレンズに触れる近さの時だけ（2.2m・画面を割る竿でも消さない）
        const heldAlly = K1214_GEAR && (o.team === this.u.team || f58NearOn()) && o.alive && !o.dying && !o.downed;   // 12/23 F58：?f58near=1 では敵が手に持つ得物も、柄がレンズに触れる時だけ避ける（2.2m・画面を割る竿でも消さない）
        const sel = (part) => !K1211_12 || !!part?.visible && (heldAlly && part === o.wpn ? pokeDist(part, cpF) < lensHeld() : (pokeDist(part, cpF) < 2.2 || this.poleSplitsScreen(part, cam)));
        const selF = (part) => sel(part) || K1211_12 && !!part?.visible && this.flagCoversScreen(part, cam, 0.24);
        if (((o.wpnKind || o.lookWeapon) === 'spear' || o.look?.standard || o.wpn?.userData.groundSpear) && sel(o.wpn)) this.hideNearFlag(o.wpn);
        if (((o.wpnKind || o.lookWeapon) === 'spear' || o.dropped?.userData.groundSpear) && sel(o.dropped)) this.hideNearFlag(o.dropped);
        if (selF(o.flag)) flagOff(o.flag);
        if (selF(o.standardFlag)) flagOff(o.standardFlag);
        if (sel(o.human?.parts?.pole)) this.hideNearFlag(o.human?.parts?.pole);
      }
      // K-k12 樫井（11/19 クラウドす【難】）：見下ろしで、六歩先の兵の竿・長柄が画面の上から下まで縦に割る（敵の長柄は構えを見せるため残す戦でも）。
      //   距離でなく画面で測り、真ん中の六割を上下八割以上つらぬく細い竿だけ描く間避ける。狙いの相手の得物は残す。
      if (D.nearScreenSplitPole && longRadius && o !== this.u && o !== focus && o.pos.distanceToSquared(cam.position) < 4 * longRadius * longRadius) {
        // 12/24 F88（?f58near=1）：生きた兵が手に持つ槍は、画面を割っても消さず、柄がレンズの 0.6m に触れる時だけ（河田・樫井。パソコン 1600×900 の河田で味方の槍が消えた）
        if ((o.wpnKind || o.lookWeapon) === 'spear' || o.look?.standard) { if (f58NearOn() && !o.look?.standard && o.alive && !o.dying && !o.downed ? pokeDist(o.wpn, cpF) < lensHeld() : this.poleSplitsScreen(o.wpn, cam)) this.hideNearFlag(o.wpn); }
        const pole = o.human?.root.visible ? o.human.parts?.pole : null;
        if (this.poleSplitsScreen(pole, cam) || this.poleSplitsScreen(o.flag, cam)) { this.hideNearFlag(pole); this.hideNearFlag(o.flag); }
        if (this.poleSplitsScreen(o.standardFlag, cam)) { this.hideNearFlag(o.standardFlag); this.hideNearFlag(o.wpn); }
        // 11/19 クラウドす：隊旗（battle.js の g.stds・旗持ちが担ぐ備の目印）は兵の持ち物の外にあり、四十秒の八丁畷で真ん中を上から下まで黒い竿が割った。担ぐ隊旗も同じに測る
        if (o.stdHeld) for (const s of o.group?.stds || []) if (s.userData.carrier === o && !s.userData.std.down && this.poleSplitsScreen(s, cam)) this.hideNearFlag(s);
      }
      const horoRadius = this.rt.def.nearHoroRadius || 0;
      if (horoRadius && o !== this.u && o.look?.horo && o.pos.distanceToSquared(cam.position) < horoRadius * horoRadius) {
        const back = o.human?.root.visible ? o.human.parts?.back : o.mesh;
        // 近い母衣が半透明でも顔を覆う戦では、背の装具だけ描く間避ける。
        // 骨のない人の全身は隠さず、従来の透かし方を保つ。
        if (this.rt.def.nearHoroWhole) {
          // 布と竹を別々に消さない。分かれた背の装具だけまとめて避ける。
          // 一体の具足は布も残し、籠だけが浮く姿や全身の透けを作らない。
          this.hideNearFlag(o.human?.parts?.back);
          // 一体の姿は近い時だけ避ける。全身を避ける戦以外は従来の上半身の透かしを保つ。
          const mergedRadius = this.rt.def.nearHoroMergedFadeRadius || 0;
          if (mergedRadius && (!o.human?.root.visible || !o.human.parts?.back) &&
              o.pos.distanceToSquared(cam.position) < mergedRadius * mergedRadius) {
            if (D.nearHoroMergedWhole) {
              // 一体の母衣で上半分だけ抜くと、空の籠や具足の切れ端が残る。
              // 視線に重なる人だけ、既存の一覧で描いた後に全身を戻す。
              if (flagMeshBlocksView(o.body, cam.position, this.u.pos, 1)) {
                this.hideNearFlag(o.mesh);
                this.hideNearFlag(o.flag); this.hideNearFlag(o.standardFlag);
              }
            } else {
              this.nearAllyFadePart(o.body, true);
              if (o.human?.root.visible) this.nearAllyFadePart(o.human.parts?.armor, true);
            }
          }
        } else if (this.rt.def.nearHoroClothHide) {
          // 遠目の一枚の具足にも母衣が入る。背の別部品の有無にかかわらず
          // 両方を支度し、描く直前の形の切り替えでも布を残さない。
          this.nearAllyFadePart(o.body, 'horo');
          this.nearAllyFadePart(o.human?.parts?.armor, 'horo');
          if (back === o.human?.parts?.back && this.rt.def.nearHoroHide) this.hideNearFlag(back);
        } else if (back?.visible) {
          if (this.rt.def.nearHoroHide && back === o.human?.parts?.back) this.hideNearFlag(back);
          else back.traverse(this.nearAllyFadePart);
        } else if (this.rt.def.nearHoroCrowdFade && o.human?.root.visible) {
          // 母衣が具足と一つの形になった兵にも届かせる。足と当たりは残す。
          this.nearAllyFadePart(o.human.parts?.armor, true);
        }
      }
      const near = this.flagBlocksView(o.pos, 5, cam);
      // 12/15 kaito「近づいたら、槍とか刀とか消える」：味方の旗・幟は、本人との間 5m に居るだけでは避けない（布が本人・敵・行き先を本当に塞ぐ時だけ）。?k1214=0 で前
      const nearF = near && !(K1214_GEAR && o.team === this.u.team && o.alive && !o.dying);
      // 桶狭間では自分の黄旗を描く間だけ避け、集合ピンや敵を隠さない。
      const ownRaidFlag = D.missionStyle === 'raid' && o === this.u;
      // 稲生の自分の旗も、目当ての敵と▼を覆う間だけは透かす（初めての人の bot 10/28）。world.keepSelfFlag の戦（杭瀬川 11/19）も同じ。
      const ownFlag = o === this.u && (D.key === 'inou' || D.world?.keepSelfFlag) && !(this.fpK > .3) && !this.flagObstructsEnemy(o.flag, cam);
      if (ownRaidFlag) {
        this.hideNearFlag(o.flag);
        this.hideNearFlag(o.human?.parts?.pole);
      } else if (!ownFlag && (nearF || this.flagObstructs(o.flag, cam, flagRadius))) {
        flagOff(o.flag, 'fade');
        if (o.flag && o.human?.root.visible) flagOff(o.human.parts?.pole, 'fade');
      }
      // 真田丸（11/19 クラウドす【難】写真の目）：大きな幟（noboriScale 2.6）を背負う兵が肩越しの脇の手前に立つと、白い布が画面の一割近くを覆った（302秒）。
      //   def.nearFlagScreenArea（画面の割合）より大きく写る近い兵の幟と竿を描く間避ける。自分と狙いの相手の幟は残す。
      if (flagArea && o !== this.u && o !== focus && o.flag?.visible && this.flagCoversScreen(o.flag, cam, flagArea * 4)) {
        flagOff(o.flag);
        if (o.human?.root.visible) flagOff(o.human.parts?.pole);
      }
      // 11/19 クラウドす：担ぐ隊旗（g.stds）の布も同じ（樫井の東の口で、近い旗持ちの隊旗が灰色の板として右の一割を覆った）
      if (flagArea && o !== this.u && o !== focus && o.look?.standard && o.standardFlag?.visible && this.flagCoversScreen(o.standardFlag, cam, flagArea * 4)) { flagOff(o.standardFlag); if (!(K1214_GEAR && o.team === this.u.team && o.alive && !o.dying) || o.wpn && _spearBox.setFromObject(o.wpn).distanceToPoint(cam.position) < lensHeld()) { if (o.wpn) this.hideNearFlag(o.wpn); } }   // 12/15 味方の旗持ちの竿は残す（布だけ避ける）
      if (flagArea && o !== this.u && o !== focus && o.stdHeld) for (const s of o.group?.stds || []) if (s.userData.carrier === o && !s.userData.std.down && s.visible && this.flagCoversScreen(s, cam, flagArea * 4)) this.hideNearFlag(s);
      if (near) this.fadeNearFlag(o.uma);
      // 寺の近い味方の笠を透かす。顔と体は既存の距離判定に任せる。
      // K360 再検品（今福・根来寺・岩石城・賤ヶ岳：本人の真ん中に茶色のぼやけた丸い円盤）：カメラのすぐ前の味方の陣笠が上から丸く写り、
      //   ぼかしで円盤になっていた。笠を透かす決めの無い戦でも、頭がカメラから 2.6m の内の味方の笠だけ透かす（決めのある戦はそのまま）
      const hatDefault = this.rt.def.nearHatFadeRadius == null;
      const hatRadius = hatDefault ? 2.6 : this.rt.def.nearHatFadeRadius || 0;
      if (hatRadius && o !== this.u && o.alive && o.team === this.u.team) {
        const hat = o.human?.root.visible && o.human.root.parent ? o.human.parts?.hat || o.head : o.head;
        // 12/05 F21（k06 560 秒・味方の笠の位置を骨の根まで辿る所が一コマ 0.4ms）：笠は兵の足もとから 5m より離れない（馬上の竿立ちでも 3.5m ほど）ので、
        //   足もとがカメラから半径＋5m より遠い兵は笠の位置を求めずに外す（答えは同じ）。__apx.f21hatOff で前の通り
        const hatFar = (D.nearHatAtHead || hatDefault) && !globalThis.__apx?.f21hatOff && (o.pos.x - cam.position.x) ** 2 + (o.pos.y - cam.position.y) ** 2 + (o.pos.z - cam.position.z) ** 2 > (hatRadius + 5) ** 2;
        if (hat?.visible && !hatFar) {
          if (D.nearHatAtHead || hatDefault) hat.getWorldPosition(_fpS);
          else _fpS.copy(o.pos);
          if (_fpS.distanceToSquared(cam.position) < hatRadius * hatRadius) hat.traverse(this.nearAllyFadePart);
        }
      }
      if (o.look?.standard && (nearF || this.flagObstructs(o.standardFlag, cam, flagRadius))) {
        // 12/15 味方の旗持ちは布だけ避け、竿は残す（竿がレンズに触れる近さの時だけ竿も）。?k1214=0 で前
        if (K1214_GEAR && o.team === this.u.team && o.alive && !o.dying && o.standardFlag && o.standardFlag !== o.wpn && !(o.wpn && _spearBox.setFromObject(o.wpn).distanceToPoint(cam.position) < lensHeld())) this.fadeNearFlag(o.standardFlag);
        else this.fadeNearFlag(o.wpn);
      }
      // 12/06 kaito「線が見える」：駆ける時に前へ倒した味方の槍（army_anim.js YARI1206）は、馬上の目の高さを横切り、
      //   すぐ脇では地を覆う黒い楔、少し先では画面を横に割る線に写った。倒した柄がカメラの四m 内か、画面の横六割を超えて横切る時は描く間避ける（?spline1206=0 で前）
      // 12/06 山崎（kaito「変なの見えてる」）：倒していない騎馬の長柄・突きの柄でも、すぐ脇（1.5m 内）を通ると茶色の大きな板に写った。近い柄は誰のでも避ける
      // 12/15 kaito（井伊直政のすぐ横「近づいたら、槍とか刀とか消える」）：生きた兵が持つ槍は、柄がレンズに触れる近さ（0.6m）の時だけ。?k1214=0 で前の 1.5m
      if (SPLINE1206 && o !== this.u && o.wpn?.visible && (o.wpnKind || o.lookWeapon) === 'spear' && o.pos.distanceToSquared(cam.position) < 100 && (f58NearOn() && o.alive && !o.dying && !o.downed ? pokeDist(o.wpn, cam.position) < lensHeld() : _spearBox.setFromObject(o.wpn).distanceToPoint(cam.position) < (K1214_GEAR && o.alive && !o.dying && !o.downed ? lensHeld() : 1.5))) this.hideNearFlag(o.wpn);
      // 12/19 F12（?f12opaque=1・既定は切）：槍を薄めない代わりに、柄がカメラの 1.2m 内を通り（薄めていた所と同じ近さ）、しかも画面の真ん中を割るか本人の姿に重なる味方の槍は、
      //   消さず・透かさず、描く間だけ柄を手元（得物の根＝手）の側へ縮めて、本人に掛かる先の所だけを短く切る（姉川 48 秒：薄めない槍の太い柄が本人の上を斜めに横切った）。
      //   縮めるのは切で薄めていた槍（units.js の UX(u)._f12fade）だけ・柄の長い向きだけ（0.7→0.5→0.35 倍で本人から外れた所で止める）。描いた後は nearSpearScales で元の長さへ戻す。本人に掛からない近い槍は濃いまま・長さもそのまま
      if (F12O.on && UX(o)._f12fade && o !== this.u && o.team === this.u.team && o.wpn?.visible && (o.wpnKind || o.lookWeapon) === 'spear' && o.pos.distanceToSquared(cam.position) < 100 &&
        _spearBox.setFromObject(o.wpn).distanceToPoint(cam.position) < 1.2 && (this.poleSplitsScreen(o.wpn, cam) || this.poleOverSelf(_spearBox, cam))) this.shortenSpear(o.wpn, cam);
      if (SPLINE1206 && o !== this.u && o.team === this.u.team && o._tiltW > 0.15 && o.wpn?.visible && o.pos.distanceToSquared(cam.position) < 400) {
        _spearBox.setFromObject(o.wpn);
        // 12/14 kaito（関ヶ原「近くに行くと、味方の持ってる槍とかが消える」）：上の決まりの後でも、槍の箱がカメラの四m 内なら丸ごと消していた。味方の槍は柄がレンズ（0.5m）を貫く時だけ
        const allyGear = K1214_GEAR && o.team === this.u.team && o.alive && !o.dying;
        // 12/23 F58（?f58near=1）：斜めの柄の世界の箱（AABB）は柄から遠くてもカメラを含む。生きた兵（敵も）が持つ槍は柄の芯がレンズに触れる時だけ
        const f58g = f58NearOn() && o.alive && !o.dying && !o.downed;
        if (f58g ? pokeDist(o.wpn, cam.position) < lensHeld() : allyGear ? o.spearCamD < CAM_LENS_SPEAR : (_spearBox.distanceToPoint(cam.position) < 4 || this.poleCrossesScreen(o.wpn, cam))) this.hideNearFlag(o.wpn);
      }
      // 槍は構えた後の形と、描く直前のカメラで判定する。柄が横から入る時も拾う。
      // 12/14：近い味方の槍を細く短く透かし、箱が三m 内なら消すのは止めた（寄るほど槍が消えて見えた）。?k1214=0 か D.nearSpearFade === 'shrink' の時だけ前の通り
      const closeSpear = (K1214_GEAR ? D.nearSpearFade === 'shrink' : (D.nearSpearFade ?? true)) && o !== this.u && o.alive && !o.dying && o.team === this.u.team
        && (o.wpnKind || o.lookWeapon) === 'spear' && o.wpn?.visible
        && o.pos.distanceToSquared(cam.position) < 64;
      if (closeSpear) {
        // 手前の長柄だけ、描く間は細く短く透かす。当たりと次の描画には元の寸法を戻す。
        const part = o.wpn;
        let entry = this.nearSpearCache.get(part);
        if (!entry) { entry = { part, x: 1, y: 1, z: 1 }; this.nearSpearCache.set(part, entry); }
        entry.x = part.scale.x; entry.y = part.scale.y; entry.z = part.scale.z;
        this.nearSpearScales.push(entry);
        part.scale.set(entry.x * 0.55, entry.y * 0.55, entry.z * 0.72);
        part.updateMatrixWorld(true);
        part.traverse(this.nearAllyFadePart);
        // K365 クラウド36（信貴山 240 秒・cloud-03）：本人を隠さない向きでも、カメラの三m 内を通る味方の長柄は
        //   細く透かしても画面を斜めに横切る黒い線に見えた。柄のどこかがカメラの三m 内なら、描く間だけ柄を隠す（当たり・兵は変えない）
        if (_spearBox.setFromObject(part).distanceToPoint(cam.position) < 3) this.hideNearFlag(part);
      }
      const goal = D.missionStyle === 'lesson' || D.missionStyle === 'raid' || D.missionStyle === 'ford' ? focus?.pos : this.rt.missionGuide?.pos;
      // 行き先の前を横切る手前の味方の長柄も避ける。敵の攻撃の見え方は保つ。
      let blocksGoal = false;
      if ((closeSpear || (D.missionStyle === 'lesson' || D.missionStyle === 'raid' || D.missionStyle === 'ford') && o !== this.u && o.team === this.u.team && o.wpn?.visible && (o.wpnKind || o.lookWeapon) === 'spear') && goal) {
        _fpS.set(goal.x, goal.y ?? this.rt.world.heightAt(goal.x, goal.z), goal.z);
        blocksGoal = flagMeshBlocksView(o.wpn, cam.position, _fpS, .35);
      }
      // 一人称では自分の槍を消さない（目と体の間に柄が来るので「視線を塞ぐ」と判じられ、穂先が画面に出なかった。kaito 11/11 天王寺の声10）
      if (!((D.missionStyle === 'raid' || D.missionStyle === 'ford' || D.nearEnemyWeaponSolid) && o.team !== this.u.team && o.alive && !o.dying) && (!closeSpear || (D.hideBlockingCloseSpears ?? true)) && !(o === this.u && (this.rt.def.keepPlayerWeapon || this.fpK > 0.5)) && (o.wpnKind || o.lookWeapon) === 'spear' && o.wpn?.visible
        // 12/14：味方の槍は本人や行き先への線を横切っても消さない。柄がレンズを貫く時だけ
        && (!K1214_GEAR || o === this.u || (o.team !== this.u.team && !(f58NearOn() && !o.downed)) || !o.alive || o.dying || (f58NearOn() ? pokeDist(o.wpn, cam.position) < CAM_LENS_SPEAR : o.spearCamD < CAM_LENS_SPEAR))   // 12/24 F58：spearCamD は寄せる前のカメラで測った値なので、?f58near=1 では今のカメラで測り直す   // 12/23 F58（?f58near=1）：生きた敵が持つ槍も、本人への線を横切っても消さない（柄がレンズを貫く時だけ）
        && (flagMeshBlocksView(o.wpn, cam.position, this.u.pos)
          || (o.wpn.userData.flex?.on && (flagMeshBlocksView(o.wpn.userData.flex.a, cam.position, this.u.pos)
            || flagMeshBlocksView(o.wpn.userData.flex.b, cam.position, this.u.pos))) || blocksGoal)) this.hideNearFlag(o.wpn);
    }
    // 別に描く使番は軍勢の一覧にいない。指定した戦だけ、同じ材質の処理へ通す。
    if (D.nearCourierHoroHide && this.rt.couriers) for (const c of this.rt.couriers) {
      if (!c.m.visible || c.m.position.distanceToSquared(cam.position) >= D.nearHoroRadius ** 2) continue;
      // 母衣と胴が一体の使番は、指定した戦だけ人馬をまとめて避ける。
      // 布だけ抜いて竹籠や馬具を宙に残さず、描画後は既存の一覧から戻す。
      if (D.nearCourierHoroWhole) {
        if (flagMeshBlocksView(c.u.body, cam.position, this.u.pos, 1)) this.hideNearFlag(c.m);
        continue;
      }
      this.nearAllyFadePart(c.u.body, 'horo');
    }
    for (const g of this.rt.army.groups) {
      if (!g.stds) continue;
      for (const s of g.stds) {
        const d = s.userData.std, carrier = s.userData.carrier;
        const pos = d.down || !carrier ? s.position : carrier.pos;
        const longRadius = this.rt.def.nearLongWeaponRadius || 0;
        const closePole = longRadius && (pos.x - cam.position.x) ** 2 + (pos.z - cam.position.z) ** 2 < longRadius * longRadius;
        if (closePole || this.flagBlocksView(pos, d.H + 1.5, cam) || this.flagObstructs(d.cloth, cam, flagRadius)) this.fadeNearFlag(s);
      }
    }
    // 指定した戦だけ、兵から離れた落ち槍も描く間避ける。片付け待ちの一覧を使い回す。
    // 12/29 zenbu-v1（K1756-18「長い黒い棒が画面を横切る」28 戦）：書いた 19 戦だけで避けていたので、書いていない戦（信貴山・八尾・若江・上田…）では足もとの落ち槍が画面を端から端まで横切った。
    //   全戦の既定にし、目を塞ぐ物に加えて画面の幅の半分余り（0.55）より長く写る物・縦に割る物も描く間だけ避ける。?v1bou=0 で前
    const groundSpearRadius = D.nearGroundSpearRadius || (V1BOU ? 10 : 0);
    if (groundSpearRadius && this.rt.army.litter) for (const o of this.rt.army.litter) {
      if (o.visible && o.userData.groundSpear && o.position.distanceToSquared(cam.position) < groundSpearRadius * groundSpearRadius
        && (flagMeshBlocksView(o, cam.position, this.u.pos, D.nearGroundSpearClearance ?? .15) || (D.nearScreenSplitPole || V1BOU) && this.poleSplitsScreen(o, cam) || V1BOU && litterCross(o, cam) > 0.55)) this.hideNearFlag(o);
    }
    // 置き幟も同じ遮蔽処理へ。開戦時に集めた一覧を使い、竿ごと描く間だけ避ける。
    if (this.rt.noboriFlags) for (const f of this.rt.noboriFlags) {
      if (this.flagObstructs(f, cam, flagRadius)) this.fadeNearFlag(f.parent);
    }
    // カメラが近い兵（敵味方）の体の中に入る時は、その兵を描く間だけ隠す（大写しの甲冑・笠・母衣が画面を塞がない）
    const cp = cam.position;
    if (this.rt.army.forNear) {
      this.nearAllyCam = cam;
      // 赤い▼と同じ本人への視線を空ける。相手選びは描く前に一度だけ。
      this.nearAllyGoal = this.rt.def.missionStyle === 'lesson' || this.rt.def.missionStyle === 'raid' || this.rt.def.missionStyle === 'ford'
        ? focus?.pos : null;
      const viewRadius = this.fpK < .5 ? Math.hypot(this.u.pos.x - cp.x, this.u.pos.z - cp.z) * (D.nearAllyPastSelf || 1) + 1 : 0;
      // 桶狭間はカメラから本人までの視線を空ける。遠い目標でも探索は三十二歩まで。
      const goalRadius = this.nearAllyGoal ? D.missionStyle === 'raid' || D.missionStyle === 'ford'
        ? Math.max(18, Math.min(32, Math.sqrt(focusLength2) + 2)) : 10 : 4;
      this.nearAllyGoalRadius2 = goalRadius * goalRadius;
      this.rt.army.forNear(cp.x, cp.z, Math.max(goalRadius, D.nearAllyGoalReach || 0, this.rt.def.nearAllyFadeRadius || 2.2, viewRadius), this.nearAllyVisit);
    }
    if (this.rt.army.forNear) this.rt.army.forNear(cp.x, cp.z, Math.max(1.6, D.nearEnemyFadeRadius || 0), hideCameraEnemy, this);
    // 一人称：近い味方の槍・長物は視界を塞ぐので描く間だけ隠す。軒下などでカメラが自分の体に寄った時は自分の体も隠す
    if (this.fpK > 0.5 && this.rt.army.forNear) this.rt.army.forNear(cp.x, cp.z, 2.6, hideFirstPersonWeapon, this);
    // 稲生の屋外では、地形に寄ったカメラでも本人の体を残す。旗だけが宙に浮くのを防ぐ。
    // 01/02 kaito2 フル四（自動の目「本能寺 200 秒 本人が画面に見えない」・紙 docs/specs/k0102_dai_suso.md の二つ目・?k0102jb=0 で前）：
    //   下の 10/10 の決まりは「カメラが本人の横 1.5m 内・頭の上 2.3m より下」で体を丸ごと隠す。室内で壁に押されたカメラは 1.15〜1.45m に居続けるので、
    //   体が画面を塞いでいないのに本人が丸ごと消えた（本能寺 127〜205 秒：コマの 13〜19%）。体の中へ入った時に隠す決まりは 12/18 の V1218（体の筒 0.6m・頭の 1m 内・fpHide）が
    //   同じコマで見ているので、三人称で V1218 が入っている時はそちらに任せ、ここでは隠さない（一人称・陣中・V1218 を切った時は前のまま）
    const k0102jb = K0102JB && V1218 && this.fpK < 0.5 && !this.u.naka && !NAKA.cur;
    if (!k0102jb && (D.key !== 'inou' || this.u.naka || NAKA.cur)) {
      const su = this.u, sdx = su.pos.x - cp.x, sdz = su.pos.z - cp.z;
      if (su.mesh && su.mesh.visible && this.fpK < 0.5 && sdx * sdx + sdz * sdz < 2.25 && cp.y < su.pos.y + (su.mounted ? 3.4 : 2.3)) this.hideNearFlag(su.mesh);
      // 骨の入った自分の体も同じ（屋内の狭い所で壁に押されたカメラが肩に入り、黒い塊と刀だけが大写しになっていた。10/10 kaito）
      const sh = su.human && su.human.root;
      if (sh && sh.visible && this.fpK < 0.5 && sdx * sdx + sdz * sdz < 2.25 && cp.y < su.pos.y + (su.mounted ? 3.4 : 2.3)) { this.hideNearFlag(sh); if (su.wpn && su.wpn.visible) this.hideNearFlag(su.wpn); }
    }
    // 12/10 クラウドす（おかしい所 248・稲葉山 474秒）：本人が背に担いだ物（竹束など userData.backCover）は、坂でカメラが背へ寄ると
    //   緑の竹の束が画面の真ん中を覆った。カメラがその物の 1.8m 内に入る間だけ描かない（担いだまま・当たりと速さは変えない）。?k248=0 で前
    if (K248_ON && this.fpK < 0.5 && this.u.mesh) for (const m of this.u.mesh.children) {
      if (m.userData.backCover && m.visible && _spearBox.setFromObject(m).distanceToPoint(cp) < (D.backCoverRadius ?? 1.8)) this.hideNearFlag(m);
    }
    //   据えた竹束（taketaba.js の rt.flags.tabas）も同じ：稲葉山 610秒 大手の坂で本人の脇に据えた束がカメラの 1m 余りに入り、竹の筒が画面の左の四割を覆った。
    //   カメラと本人の間を塞ぐ束は camBlock がカメラを手前へ寄せる。脇に来た束は寄せでは避けられないので、カメラの 1.8m 内の間だけ描かない（矢玉を止める当たりは残す）
    if (K248_ON && this.fpK < 0.5 && this.rt.flags?.tabas) for (const tb of this.rt.flags.tabas) {
      const m = tb.m;
      if (!m?.visible || (m.position.x - cp.x) ** 2 + (m.position.z - cp.z) ** 2 > 16) continue;
      if (_spearBox.setFromObject(m).distanceToPoint(cp) < (D.nearTabaRadius ?? 1.8)) this.hideNearFlag(m);
    }
  }

  // 竿が画面の真ん中を上下に割るか（形の外箱を画面へ写して測る。子の形も合わせる）。
  // 画面の下の端から真ん中の三割五分の内を上へ伸びる柄か（馬上の一人称で立てて持つ自分の槍。12/06 kaito「変なの見える」）
  poleFromBottom(part, cam, side = false) {
    if (!part?.visible) return false;
    part.updateWorldMatrix(true, true);
    const pt = this.flagCoverPoint || (this.flagCoverPoint = new THREE.Vector3());
    let left = 9, right = -9, top = -9, bottom = 9, any = false;
    part.traverse(m => {
      if (!m.geometry || m.isInstancedMesh || !m.visible) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox;
      if (!b || b.isEmpty()) return;
      for (let i = 0; i < 8; i++) {
        pt.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld);
        // 12/30（?bajou=1）：目より下で目の後ろ（切り口の外）にある角は、柄が画面の下の外へ抜けている所＝下の端とみなす。前は捨てたので下の端が -0.27 に見え、馬上で立てた柄を見落とした
        const lowBehind = BAJOU && pt.y < cam.position.y;
        pt.project(cam);
        if (pt.z < -1 || pt.z > 1) { if (lowBehind) bottom = -1; continue; }
        any = true;
        left = Math.min(left, pt.x); right = Math.max(right, pt.x); bottom = Math.min(bottom, pt.y); top = Math.max(top, pt.y);
      }
    });
    if (!any) return false;
    // side：左右の位置は問わず、画面の内に掛かる柄（K787 12/09）
    if (side) return bottom < -0.8 && top > -0.25 && left < 0.95 && right > -0.95;
    return bottom < -0.8 && top > -0.25 && Math.max(Math.abs(left), Math.abs(right)) < 0.7 && Math.abs((left + right) / 2) < 0.35;
  }
  // 横に画面の六割を超えて割る、平たい（縦が二割五分より細い）柄か（12/06）
  poleCrossesScreen(part, cam) {
    if (!part?.visible) return false;
    part.updateWorldMatrix(true, true);
    const pt = this.flagCoverPoint || (this.flagCoverPoint = new THREE.Vector3());
    let left = 9, right = -9, top = -9, bottom = 9, any = false;
    part.traverse(m => {
      if (!m.geometry || m.isInstancedMesh || !m.visible) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox;
      if (!b || b.isEmpty()) return;
      for (let i = 0; i < 8; i++) {
        pt.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).project(cam);
        if (pt.z < -1 || pt.z > 1) continue;
        any = true;
        left = Math.min(left, pt.x); right = Math.max(right, pt.x); bottom = Math.min(bottom, pt.y); top = Math.max(top, pt.y);
      }
    });
    if (!any) return false;
    return Math.min(1, right) - Math.max(-1, left) > 1.2 && Math.abs(top - bottom) < 0.5 && bottom < 1 && top > -1;
  }
  // 12/19 F12：槍の柄を手元の側へ縮めて、本人に掛からない長さで止める（形の長い向きの軸だけ・描く間だけ）
  shortenSpear(part, cam) {
    let g = part.isMesh ? part.geometry : null; if (!g) part.traverse((m) => { if (!g && m.isMesh && m.geometry) g = m.geometry; });
    if (!g) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox, ex = b.max.x - b.min.x, ey = b.max.y - b.min.y, ez = b.max.z - b.min.z, ax = ex >= ey && ex >= ez ? 'x' : ey >= ez ? 'y' : 'z';
    let entry = this.nearSpearCache.get(part);
    if (!entry) { entry = { part, x: 1, y: 1, z: 1 }; this.nearSpearCache.set(part, entry); }
    if (!this.nearSpearScales.includes(entry)) { entry.x = part.scale.x; entry.y = part.scale.y; entry.z = part.scale.z; this.nearSpearScales.push(entry); }
    for (const f of [0.7, 0.5, 0.35]) {
      part.scale[ax] = entry[ax] * f; part.updateMatrixWorld(true);
      if (!this.poleSplitsScreen(part, cam) && !this.poleOverSelf(_spearBox.setFromObject(part), cam)) break;
    }
  }

  // 12/19 F12：槍の箱の対角（画面に写した一番長い二点）を結ぶ線が、本人の胴（足もと 0.9m 上）の画面の点から 0.12 の内を通るか
  poleOverSelf(box, cam) {
    const P = this.u.pos, c = this.poleSelfPt || (this.poleSelfPt = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    c[0].set(P.x, P.y + (this.mounted ? 1.9 : 0.9), P.z).project(cam);
    if (c[0].z > 1) return false;
    let best = -1, ax = 0, ay = 0, bx = 0, by = 0; const pts = [];
    for (let i = 0; i < 8; i++) { c[1].set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam); if (c[1].z >= -1 && c[1].z <= 1) pts.push(c[1].x, c[1].y); }
    for (let i = 0; i < pts.length; i += 2) for (let j = i + 2; j < pts.length; j += 2) { const d = (pts[i] - pts[j]) ** 2 + (pts[i + 1] - pts[j + 1]) ** 2; if (d > best) { best = d; ax = pts[i]; ay = pts[i + 1]; bx = pts[j]; by = pts[j + 1]; } }
    if (best <= 0) return false;
    const t = Math.max(0, Math.min(1, ((c[0].x - ax) * (bx - ax) + (c[0].y - ay) * (by - ay)) / best));
    return (ax + (bx - ax) * t - c[0].x) ** 2 + (ay + (by - ay) * t - c[0].y) ** 2 < 0.0144;
  }

  poleSplitsScreen(part, cam) {
    if (!part?.visible || globalThis.__f59shot) return false;   // 12/23 F59：__f59shot は写真の道具だけが立てる（撮る時に近い隊旗を隠さない）
    part.updateWorldMatrix(true, true);
    const pt = this.flagCoverPoint || (this.flagCoverPoint = new THREE.Vector3());
    let left = 9, right = -9, top = -9, bottom = 9, any = false;
    part.traverse(m => {
      if (!m.geometry || m.isInstancedMesh || !m.visible) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox;
      if (!b || b.isEmpty()) return;
      for (let i = 0; i < 8; i++) {
        pt.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).project(cam);
        if (pt.z < -1 || pt.z > 1) continue;
        any = true;
        left = Math.min(left, pt.x); right = Math.max(right, pt.x);
        bottom = Math.min(bottom, pt.y); top = Math.max(top, pt.y);
      }
    });
    if (!any) return false;
    const h = Math.min(1, top) - Math.max(-1, bottom), w = Math.min(1, right) - Math.max(-1, left), cx = (left + right) * .5;
    if (h > 1.6 && w < .5 && Math.abs(cx) < .6) return true;
    // K-k12 樫井（11/19 09:10 UTC クラウドす【難】）：小路の三百二十五秒で、すぐ脇の騎馬の白い幟が画面の上の端から真ん中まで垂れて白い柱に見えた。
    //   上の端から画面の半ばまで垂れ、真ん中の六割に掛かる細い竿・幟も同じに描く間避ける。
    if (top > .95 && bottom < .1 && w < .35 && Math.abs(cx) < .6) return true;
    // K-k12 樫井（11/19 クラウドす【難】）：小路の見下ろしで、すぐ脇の騎馬の長柄が画面の真ん中から右下へ斜めに太い黒い棒で残った。
    //   斜めに画面の六割を超えて横切り、真ん中の六割に掛かる竿も同じに描く間避ける。
    // 12/05 クラウド k02 持ち主（⑥写真 301秒・新加納の木戸の前）：本人の足元を横切る長柄が、画面の下を左の端から真ん中の右まで黒い横棒で割った。
    //   画面の下半分で幅の六割を超えて真ん中を横に切る細い柄も、描く間だけ避ける（兵と当たりは残す）。
    if (w > 1.2 && h < .5 && left < -.2 && right > .2 && bottom < 0 && top > -1) return true;
    return Math.hypot(h, w) > 1.25 && h > .7 && w > .5 && left < .6 && right > -.6 && bottom < .6 && top > -.6;
  }

  hideNearFlag(o) {
    if (!o || !o.visible) return;
    o.visible = false;
    this.nearAllyHid.push(o);
  }

  // 自分だけでなく、今の行き先にかぶる手前の旗も透かす。
  flagObstructs(flag, cam, radius) {
    if (flagMeshBlocksView(flag, cam.position, this.u.pos, radius)) return true;
    if (this.flagObstructsEnemy(flag, cam, true)) return true;
    const goal = this.rt.missionGuide?.pos;
    if (!goal) return false;
    _fpS.set(goal.x, goal.y ?? this.rt.world.heightAt(goal.x, goal.z), goal.z);
    return flagMeshBlocksView(flag, cam.position, _fpS, radius, true);
  }

  // keep：同じ旗へ続けて当てる時（flagObstructs の二本目から）は、根までの行列の作り直しを省く（units_flags の F21）
  flagObstructsEnemy(flag, cam, keep = false) {
    // 任務の地点だけでなく、矢印の先の敵の胸までの視線も空ける。
    const enemy = this.nearFlagEnemy || this.rt.hud?.outlinedEnemy || this.rt.guideEnemy || this.lock;
    if (enemy?.alive) {
      // 判定側が一・四だけ上げる分を引き、笠の上でなく胸を隠す旗を拾う。
      const chest = (this.rt.def.missionStyle === 'raid' || this.rt.def.missionStyle === 'ford') ? (enemy.mounted ? 2.2 : 1.2) - 1.4 : enemy.mounted ? 1.2 : 0;
      _fpS.set(enemy.pos.x, enemy.pos.y + chest, enemy.pos.z);
      if (flagMeshBlocksView(flag, cam.position, _fpS, .35, keep)) return true;
      // 胸への線が空いていても、旗が笠と▼を覆うことがある。
      // 同じ本人の胸と頭上まで空け、赤い▼と体を結び付けられるようにする。
      if (this.rt.def.missionStyle === 'raid' || this.rt.def.missionStyle === 'lesson' || this.rt.def.missionStyle === 'ford') {
        // 旗の判定は受け取った点から一・四だけ上を狙うため、その分を引く。
        _fpS.y = enemy.pos.y + inouSignHeight(enemy) - 1.4;
        if (flagMeshBlocksView(flag, cam.position, _fpS, .35, true)) return true;
      }
    }
    return false;
  }

  // 遮蔽物と分かった旗だけ測る。射影用の点は使い回す。
  // 真田丸（11/19 クラウドす【難】）：幟は布と竿の組なので子まで辿り、画面に切り取った広さ（NDC で全体 4）が minArea を越えるかを返す。
  flagCoversScreen(part, cam, minArea = .24) {
    if (!part?.visible) return false;
    part.updateWorldMatrix(true, true);
    const point = this.flagCoverPoint || (this.flagCoverPoint = new THREE.Vector3());
    let left = 9, right = -9, top = -9, bottom = 9, any = false, behind = false;
    part.traverse((m) => {
      if (behind || !m.geometry || m.isInstancedMesh || !m.visible) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const box = m.geometry.boundingBox;
      if (!box || box.isEmpty()) return;
      for (let i = 0; i < 8; i++) {
        point.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y,
          i & 4 ? box.max.z : box.min.z).applyMatrix4(m.matrixWorld).project(cam);
        // カメラが布へ入った時は、射影が反転する前に避ける。
        if (point.z < -1 || point.z > 1) { behind = true; return; }
        any = true;
        left = Math.min(left, point.x); right = Math.max(right, point.x);
        bottom = Math.min(bottom, point.y); top = Math.max(top, point.y);
      }
    });
    if (behind) return true;
    if (!any) return false;
    const width = Math.max(0, Math.min(1, right) - Math.max(-1, left));
    const height = Math.max(0, Math.min(1, top) - Math.max(-1, bottom));
    return width * height > minArea;
  }

  fadeNearFlag(flag) {
    // 指定した戦も布と竿を一緒に避け、透けた布だけが宙に残る姿を作らない。
    if (F12O.on) { this.hideNearFlag(flag); return; }   // 12/19 F12：薄めず丸ごと避ける（?f12opaque=1・既定は切）
    if (this.rt.def.nearFlagWholeOcclusion || this.rt.def.missionStyle === 'lesson' || this.rt.def.missionStyle === 'raid') { this.hideNearFlag(flag); return; }
    if (flag?.visible) flag.traverse(this.nearFlagFadePart);
  }

  flagBlocksView(pos, height, cam) {
    const c = cam.position, p = this.u.pos;
    // 高い場所の旗はそのまま。近い竿も、布と一緒に判定する。
    if (pos.y > Math.max(c.y, p.y + 2) + 1 || pos.y + height < Math.min(c.y, p.y)) return false;
    const dx = pos.x - c.x, dz = pos.z - c.z;
    if (dx * dx + dz * dz < 9) return true;
    const vx = p.x - c.x, vz = p.z - c.z, len2 = vx * vx + vz * vz;
    const t = len2 > 0.01 ? Math.max(0, Math.min(1, (dx * vx + dz * vz) / len2)) : 0;
    const x = dx - vx * t, z = dz - vz * t;
    // 自分の真横まで含む幅約三メートルの視線の通り道。
    return x * x + z * z < 2.25;
  }

  // 終幕の視点は一度だけ決める。操作中の俯角・一人称・見せ場を持ち越さない。
  updateDownCamera(dt, camera) {
    const u = this.u, W = this.rt.world;
    // 終幕で止まった硝煙は、戦の指定がある時だけ薄くする。形や材質は増やさない。
    if (this.rt.def.downFogFar) {
      const vis = Math.max(W.scene.fog.far, this.rt.def.downFogFar);
      W.scene.fog.far = vis; W.vis = vis; W.mountU.vis.value = vis;
    }
    const elapsed = this.rt.game?.paused ? 0 : dt;
    if (!this.downCamReady) {
      // 最後の傷だけを使う。落下や火傷で古い敵を見せない。
      const hit = this.lastHit;
      this.downHit = hit && this.rt.t - hit.t < 6 && Number.isFinite(hit.x) && hit.kind !== 'fall' && hit.kind !== 'fire' ? hit : null;
      const yaw = this.downHit ? Math.atan2(this.downHit.x - u.pos.x, this.downHit.z - u.pos.z) : this.yaw;
      this.downCamGoal = this.downCamGoal || new THREE.Vector3();
      const target = _cT.set(u.pos.x, u.pos.y + 1.8, u.pos.z);
      const margin = W.half - 1.5, north = W.def.fieldNorth ?? -W.half;
      const pull = this.rt.def.defeatCamPull || 0, lift = this.rt.def.defeatCamLift || 0;
      let best = -Infinity;
      this.downCamGoal.copy(target);
      // 敵と自分を見渡せる側を優先し、柵・幹・篝火を避ける。
      for (let i = 0; i < 9; i++) {
        const offset = i === 0 ? 0 : Math.ceil(i / 2) * Math.PI / 8 * (i % 2 ? 1 : -1);
        const a = yaw + offset;
        const want = _cW.set(u.pos.x - Math.sin(a) * (4 + pull), u.pos.y + 2.1 + lift, u.pos.z - Math.cos(a) * (4 + pull));
        want.x = Math.max(-margin, Math.min(margin, want.x));
        want.z = Math.max(north + 1.5, Math.min(margin, want.z));
        if (NAKA.cur) nakaCamClamp(want, this.fpK < 0.5);
        else terrainCameraClamp(W, target, want); // 切岸でも上空へ持ち上げない。
        const hit = this.camBlockHit(target, want);
        if (hit !== null) want.lerpVectors(target, want, Math.max(0, hit - 0.08));
        this.rt.def.clampCamera?.(this.rt, want);
        if (!NAKA.cur) want.y = Math.max(want.y, W.heightAt(want.x, want.z) + W.waterDepthAt(want.x, want.z) + 0.65);
        const dist = Math.hypot(want.x - u.pos.x, want.z - u.pos.z);
        if (want.y > u.pos.y + 3.6 + lift || dist > 6 + pull || Math.abs(want.x) > margin || want.z < north + 1.5 || want.z > margin) continue;
        let score = Math.min(4 + pull, dist) - Math.abs(offset) * 0.6;
        if (!NAKA.cur && !terrainSideClear(W, want.x, want.y, want.z)) score -= 6;
        for (const q of W.treePoints || []) {
          const bx = target.x - want.x, bz = target.z - want.z, len2 = bx * bx + bz * bz;
          const t = len2 > 0.01 ? Math.max(0, Math.min(1, ((q[0] - want.x) * bx + (q[1] - want.z) * bz) / len2)) : 0;
          if (Math.hypot(q[0] - want.x - bx * t, q[1] - want.z - bz * t) < 1.2) score -= 6;
        }
        for (const f of W.fires || []) if (f.lit && Math.hypot(f.x - want.x, f.z - want.z) < 2) score -= 6;
        if (score > best) { best = score; this.downCamGoal.copy(want); }
      }
      this.downCamReady = true;
      this.downK = 0;
      this.fpK = 0; u.fpk = 0;
      this.shake = 0; this.camPush = null; this.camLean = null; this.camShot = null; this.cine = null; this.neckV = null;
      POST.speed = 0; POST.drops = 0; speedStreaks();
      camera.near = 0.1;
      camera.fov = S.fov;
      camera.updateProjectionMatrix();
    }
    this.camPos.lerp(this.downCamGoal, reduceMotion() ? 1 : 1 - Math.exp(-elapsed * 2));
    const target = _cT.set(u.pos.x, u.pos.y + 1.8, u.pos.z);
    if (NAKA.cur) nakaCamClamp(this.camPos, this.fpK < 0.5);
    else terrainCameraClamp(W, target, this.camPos);
    const block = this.camBlockHit(target, this.camPos);
    if (block !== null) this.camPos.lerpVectors(target, this.camPos, Math.max(0, block - 0.03));
    this.rt.def.clampCamera?.(this.rt, this.camPos);
    camera.position.copy(this.camPos);
    const dx = u.pos.x - this.camPos.x, dz = u.pos.z - this.camPos.z, len = Math.hypot(dx, dz);
    const fx = len > 0.1 ? dx / len : Math.sin(this.yaw), fz = len > 0.1 ? dz / len : Math.cos(this.yaw);
    // 水平に近い目線で自分の先を見る。足元への注視や傾きを足さない。
    camera.up.copy(_WORLD_UP);
    const look = _cLk.set(this.camPos.x + fx * 12, this.camPos.y, this.camPos.z + fz * 12);
    const margin = W.half - 1.5, north = W.def.fieldNorth ?? -W.half;
    look.x = Math.max(-margin, Math.min(margin, look.x));
    look.z = Math.max(north + 1.5, Math.min(margin, look.z));
    if (Math.hypot(look.x - this.camPos.x, look.z - this.camPos.z) < 1) {
      look.x = this.camPos.x * 0.9; look.z = this.camPos.z * 0.9;
    }
    look.y -= Math.hypot(look.x - this.camPos.x, look.z - this.camPos.z) * 0.03;
    if (this.downHit) {
      const hit = this.downHit, foe = hit.source;
      // 敵が遠くへ去った後は、一撃を受けた場所を残す。
      const live = foe?.pos && !foe.gone && Math.hypot(foe.pos.x - hit.x, foe.pos.z - hit.z) < 12;
      look.set(live ? foe.pos.x : hit.x, (live ? foe.pos.y : hit.y) + (foe?.mounted ? 2.1 : 1.1), live ? foe.pos.z : hit.z);
      const horizontal = Math.hypot(look.x - camera.position.x, look.z - camera.position.z);
      look.y = Math.max(camera.position.y - horizontal * 0.35, Math.min(camera.position.y + horizontal * 0.35, look.y));
    }
    _downRotation.copy(camera.quaternion);
    camera.lookAt(look);
    _downGoalRotation.copy(camera.quaternion);
    if (!reduceMotion()) camera.quaternion.copy(_downRotation).slerp(_downGoalRotation, 1 - Math.exp(-elapsed * 2));
    this.downK = Math.min(1, this.downK + elapsed / 2);
    edgeDark(elapsed, this.downK);
  }

  cameraTargetValid(o) {
    return !!o && o.alive && !o.dying && !o.downed && !o.woundOut && !o.rearWound &&
      !o.gone && !o.noTarget && !o.civ && !o.isStruct && !o.fleeing && !o.playerOpeningBlocked &&
      o.team !== this.u.team && o.type !== 'dummy' && Math.abs(o.pos.y - this.u.pos.y) < 3;
  }

  // 攻撃を押した時の狙い：今の相手が近く前にいれば保ち、いなければ画面の前の一番近い敵。
  pickStrikeTarget() {
    const u = this.u, cy = this.yaw + (this.camYawOff || 0), cur = this.cameraTarget;
    const off = (o) => Math.abs(angleDiff(cy, Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z)));
    if (this.cameraTargetValid(cur) && Math.hypot(cur.pos.x - u.pos.x, cur.pos.z - u.pos.z) < 8 && off(cur) < 1.4) return cur;
    let best = null, bs = Infinity;
    for (const o of this.rt.army.units) {
      if (!this.cameraTargetValid(o)) continue;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d > 7) continue;
      const a = off(o);
      if (a > 1.3) continue;
      // 任務の▼の相手と、今届く相手を先に選ぶ。
      const score = d + a * 2.5 - (o === this.rt.army.missionMarkedEnemy || o === this.rangeCueTarget ? 2 : 0);
      if (score < bs && this.lockVisible(o) && !this.allyBetween(o)) { bs = score; best = o; }
    }
    if (best) { this.cameraTarget = best; this.cameraTargetReleased = false; this.cameraTargetT = .5; }
    return best || (this.cameraTargetValid(cur) ? cur : null);
  }

  updateCameraTarget(dt) {
    if (this.rt.def.steadyMeleeCamera) { this.cameraTarget = null; return; }
    if (!this.rt.def.autoTargetCamera) return;
    if (!this.u.alive || this.rt.over) { this.cameraTarget = null; return; }
    this.cameraTargetT = (this.cameraTargetT || 0) - dt;
    if (this.cameraTargetT > 0 && this.cameraTargetValid(this.cameraTarget)) return;
    this.cameraTargetT = .2;
    const u = this.u, previous = this.cameraTarget;
    // 狙った相手は倒れるか遠く離れるまで保つ。味方の陰に一瞬入っても乗り換えない。
    if (this.cameraTargetValid(previous) && Math.hypot(previous.pos.x - u.pos.x, previous.pos.z - u.pos.z) < 20) return;
    this.cameraTarget = null;
    if (this.cameraTargetReleased) return;
    // 最初は大きい▼の本人。倒れた後は、実際に最も近い敵へ渡す。
    const marked = this.rt.army.missionMarkedEnemy;
    if (!previous && this.cameraTargetValid(marked) && Math.hypot(marked.pos.x - u.pos.x, marked.pos.z - u.pos.z) < 18 && this.lockVisible(marked)) {
      this.cameraTarget = marked; return;
    }
    let distance = 18;
    for (const o of this.rt.army.units) {
      if (!this.cameraTargetValid(o)) continue;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < distance && this.lockVisible(o)) { this.cameraTarget = o; distance = d; }
    }
  }
}
