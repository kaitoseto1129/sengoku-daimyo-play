// Player の手のうち「カメラ（後ろからの追い・倒れた時・目の位置）」（player.js から分けた。中身は同じ。Player.prototype へ戻すのは player.js の終わり）
import { VIEW } from './viewport.js';
import { uttaRestore, uttaCamera, uttaEye } from './k1889_utta.js';
// 12/28 K1756 C1 カメラ（文句表 1-3：葉の中に入る・12/29 塀の脇で高く越さずに寄せる）。見下ろしの抑え・味方で上げる・横へずらす・上りで見る先を上げるは三本ずつの比べで悪くしたので外した＝紙 docs/specs/k1756_c1_cam_1228.md の五回目：?k1756c1cam=1 の時だけ（既定は切）。紙 docs/specs/k1756_c1_cam_1228.md
import { K1756CAM, K56SEG } from './k1756_c1.js';
import { onBattleExit, K0101TE } from './f63_leak.js';
const K1886CAM = !/[?&]k1886=0/.test(globalThis.location?.search || '');
const _k86P = new THREE.Vector3(), _k86Q = new THREE.Quaternion(), _k86I = new THREE.Quaternion();
const F54KABE = !(typeof location !== 'undefined' && /[?&]f54kabe=0(&|$)/.test(location.search));   // 12/23 クラウド F54：馬上で軒の下に入った時もカメラを下げる（下の underRoof）。12/25 kaito2 毎時：既定で入り（全218戦 旗ありで止まり0・例外0＝docs/status/gate_f22_1223.md ⑳）。?f54kabe=0 で前
const SOLID_HOLD_OFF = typeof location !== 'undefined' && /[?&]k111hold=0/.test(location.search);   // 12/04 クラウド F10：?k111hold=0 で前（家の四角から引き戻した後も続けて追う）
import * as THREE from 'three';
import { angleDiff, RIDE } from './units.js';
import { POST, edgeDark, speedStreaks, filmGrain } from './post.js';
import { setScene } from './audio.js';
import { S, reduceMotion } from './settings.js';
import { isTouch } from './touch.js';
const F12NEAR_Q = typeof location !== 'undefined' && /[?&]f12near=1(&|$)/.test(location.search);
import { groundAt } from './floors.js';
const K794_ON = typeof location === 'undefined' || !/[?&]k794=0(&|$)/.test(location.search);   // 12/10 クラウドす おかしい所 794：寄せた後の真上からの見下ろしを肩の高さへ
import { NAKA, nakaCamClamp } from './naka.js';
import { decisiveCameraReset, decisiveCameraApply } from './decisive_camera.js';
import { avoidCameraBodies } from './render_camera.js';
import { collectMeleeDust, countCameraAlly, collectCameraFoe, _cT, _cD, _cR, _cW, _cQ, _cLk, _cTmp, _cE, _cFr, _cAh, _WORLD_UP, _cLow, _cUP, CORNERS, cameraGroundAt, terrainSideClear, terrainCameraClamp } from './player.js';
import { V1218 } from './play_voice_1218.js';   // 12/18 遊んだ人の声（?v1218=0 で前）
import { G1218 } from './guide_1218.js';
import { K1553 } from './k1553_hinawa.js';   // 火縄銃の目当：望遠にしない（八度だけ＝一・二倍弱）
const K1301 = typeof location === 'undefined' || !/[?&]k1301=0(&|$)/.test(location.search);
const K1224TOP = typeof location === 'undefined' || !/[?&]k1224top=0(&|$)/.test(location.search);   // 12/24 クラウドせ 優先1：坂を下る時に画の枠のずらし（K709）で地平が画面の上へ外れ、前の隊が画面の外へ消えていた（手取川の馬廻 33m で画面の兵 49→2）。ずらしを地平が上の縁に残る所までに抑える（?k1224top=0 で前）
const _cTopD = new THREE.Vector3();
const _cFcP = new THREE.Vector3(), _cFcL = new THREE.Vector3();
const UMA1227FP = typeof location === 'undefined' || !/[?&]uma1227fp=0(&|$)/.test(location.search);
const P25_ON = typeof location === 'undefined' || !/[?&]p25=0/.test(location.search);
// K828：馬上の一人称の目を鞍の上に留める（?k828=0 で前）
const K1225AL = !(typeof location !== 'undefined' && /[?&]k1225al=0\b/.test(location.search));   // 12/25 せ：手前の兵を越す持ち上げで下を向かない
const K175635 = (() => { try { return new URLSearchParams(location.search).get('k175635') !== '0'; } catch (e) { return true; } })(), K35_D = [14, 22, 32, 46, 64, 90];   // 12/29 K1756-35 坂で空と奥の軍勢が画に入る所で、本人を上へ寄せるずらしを止める
const K520 = !(typeof location !== 'undefined' && /[?&]k520=0\b/.test(location.search));   // おかしい所 520：野の固定カメラが手前の兵の体に入る時は頭の上へ上げる
import { BAJOU, bajouEye, bajouPitch, bajouRumble } from './bajou1230.js';
const K828 = !(typeof location !== 'undefined' && /[?&]k828=0\b/.test(location.search)), _k828W = new THREE.Vector3();
// おかしい所 795（本能寺 180・202秒「障子や板戸にカメラがめり込み、板だけの画面」）：壁際でカメラが畳まれて一人称の目（closeFp）へ移ると、
//   向きは本人の向きのままで、目の前一m 内の板戸・白壁・障子だけが画面を埋めた。自分で向きを回していない間だけ、目の前が塞がれば
//   左右の開いた向きへゆっくり向け直す（四回／秒の線・形と当たりは変えない・全戦共通・?k795=0 で前）
const K795 = !(typeof location !== 'undefined' && /[?&]k795=0\b/.test(location.search)), _k795A = new THREE.Vector3(), _k795B = new THREE.Vector3();
const K795_TRY = [0, .6, -.6, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1];
const TOP_TRY = [], TOP_UP = [0, .15, 2.6], _topA = new THREE.Vector3(), _topB = new THREE.Vector3(), _topP = new THREE.Vector3();   // [向き, 水平m, 高さm]
for (const [d, h] of [[1.8, 2.3], [1.4, 2.7], [1.3, 1.9]]) for (const o of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.14]) TOP_TRY.push([o, d, h]);
TOP_TRY.push([0, .6, 2.9]);
const _glP = new THREE.Vector3(), _glQ = new THREE.Quaternion();   // 引き継ぎの滑りの測り（毎コマ new しない）
// 試しと写真の口（11/21 クラウド36・20 の頼み）：window.__camLookAt('武将の名', { d: 4 }) で、その戦の間だけ目を名指しの武将の前（3〜5m・顔が見える向き）へ置く。
//   遊ぶ人の操作では決して入らない（この口を呼んだ時だけ）。__camLookAt(null) で外す。戦が替われば自然に外れる。返り値は { ok, at, d } か { ok:false, why }
// 12/27 kaito2 文句のメニュー 束7（docs/specs/monku7_kame_1227.md・「真上から見下ろし、自分の頭と地面しか見えない」8 件ほか）：
//   根＝下の「足を画の下の端へ入れる回し」は、カメラが普段の距離（四〜五m）に居る前提。物に当たって本人の一〜二m まで寄った時・後ろの高みに持ち上がった時もそのまま足を入れようとして、
//   三十〜四十七度の見下ろしになっていた（有岡 L1.26m で 35 度・信貴山 L1.15m で 47 度・越前大滝寺 40 度）。回しの一か所で、見下ろしが二十度を越える分は「足でなく胸を画の下の方（〇・七五）へ入れる」所まで戻す。
//   位置・寄せ・越え・兵の出し入れは変えない。?try=1 か ?mk1227g=1 で入り、?mk1227g=0 で前
// 1/2 kaito2 フル丙（docs/specs/k0102_oshi_mioroshi.md）：忍城 120 秒「カメラが真下の地だけ」＝冠木門の柱に寄せた時の見下ろし 35〜39 度。この抑えは ?try=1 の陰のままだった→皆の既定へ（?mk1227g=0 で前）
const MK1227G = typeof location !== 'undefined' && !/[?&]mk1227g=0(&|$)/.test(location.search);
// 12/29 T12（K1689d・docs/specs/k1689d_kamera_1229.md）：本人を画面の中央寄りに置く決まり（K709）のまま奥の軍勢を見せるには、カメラの高さを下げるしかない。
//   高さ 3.1〜3.8m だと 40m 先の人が画面の上の端（0.9）・地平が枠の外だった（志賀は camLift -0.9 で 2.2m・0.6）。徒歩の持ち上げの元を 0.4m までに（馬上は 0.6m）。上下の見回し・手前の兵を越す持ち上げ・坂の逃げは前のまま
const T12LOW = typeof location === 'undefined' || !/[?&]t12low=0(&|$)/.test(location.search);   // 12/29 K1794（kaito「普段にも入れて」）：既定で入。?t12low=0 で前
const MK7_DOWN = 0.35, _mk7D = new THREE.Vector3();
const CAM_AIM = { name: null, d: 4, rt: null };
onBattleExit(() => { CAM_AIM.rt = null; });   // 12/19 F63（?f63leak=1）：戦を出た後に前の戦を掴まない（次の戦では rt が違うので狙いは前から効かない）
const _aimH = new THREE.Vector3();
function findNamed(rt, name) {
  // オンラインで本人がその武将を操る時は本人の体（placeLord は同じ名の備の大将の体を隠す。11/27 cloud-20）
  if (rt.player?.u && rt.player.u.name === name) return rt.player.u;
  for (const S of rt.sonae || []) if ((S.taisho === name || S.name === name) && S.b?.taishoU?.alive) return S.b.taishoU;
  if (rt.player?.u && rt.G?.name === name) return rt.player.u;
  for (const u of rt.army?.units || []) if (u.alive && (u.name === name || u.general === name || u.group?.general === name && u === u.group.leader)) return u;
  return null;
}
// 写真の画面（main.js の game.photo）は時が止まり updateCamera が走らず、目は game.photo の x,y,z・yaw・pitch から毎コマ決まる。
//   その時は狙いの所と向きを game.photo へ書く（写真を後から開いた時も、開いた game.photo へ一度書く）
function aimPhoto(rt) {
  const ph = rt.game && rt.game.photo;
  if (!ph || ph.__aimFor === CAM_AIM.name) return false;
  const c = _aimCam || (_aimCam = new THREE.PerspectiveCamera());
  if (!aimAtNamed(rt, c, true)) return false;
  ph.x = c.position.x; ph.y = c.position.y; ph.z = c.position.z;
  const dx = _aimH.x - c.position.x, dy = _aimH.y - c.position.y, dz = _aimH.z - c.position.z;
  ph.yaw = Math.atan2(dx, dz); ph.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  ph.__aimFor = CAM_AIM.name;
  return true;
}
let _aimCam = null, _aimLoop = false;
function aimLoop() {
  if (!CAM_AIM.name) { _aimLoop = false; return; }
  const rt = typeof window !== 'undefined' && window.__game && window.__game.battle;
  if (rt === CAM_AIM.rt) aimPhoto(rt);
  requestAnimationFrame(aimLoop);
}
function aimAtNamed(rt, camera, quiet = false) {
  const u = findNamed(rt, CAM_AIM.name);
  if (!u) return false;
  const h = u.heading || 0, d = CAM_AIM.d;
  const head = u.head || u.human?.parts?.head;
  const hy = u.pos.y + (u.mount ? 2.5 : 1.6);
  if (head && head.getWorldPosition) { head.updateWorldMatrix(true, false); head.getWorldPosition(_aimH); }
  // 頭の所が描かれず古い時（描かずの試し・隠れた体）は、立った頭の高さに置く
  if (!head || !(Math.abs(_aimH.y - hy) < 1.2) || Math.hypot(_aimH.x - u.pos.x, _aimH.z - u.pos.z) > 1.5) _aimH.set(u.pos.x, hy, u.pos.z);
  const x = u.pos.x + Math.sin(h) * d, z = u.pos.z + Math.cos(h) * d;
  const gy = rt.world?.heightAt ? rt.world.heightAt(x, z) + 1.2 : -Infinity;
  camera.position.set(x, Math.max(gy, _aimH.y + 0.15), z);
  camera.up.set(0, 1, 0);
  camera.lookAt(_aimH);
  camera.updateMatrixWorld();
  return true;
}
if (typeof window !== 'undefined') window.__camLookAt = (name, o = {}) => {
  const rt = window.__game?.battle;
  if (!name) { CAM_AIM.name = null; CAM_AIM.rt = null; return { ok: true, off: true }; }
  if (!rt) return { ok: false, why: '戦が無い' };
  const u = findNamed(rt, name);
  if (!u) return { ok: false, why: '名の武将がいない' };
  CAM_AIM.name = name; CAM_AIM.rt = rt; CAM_AIM.d = Math.max(3, Math.min(5, +o.d || 4));
  // すぐ一度置く（時が止まっている間＝始めの札・写真の画面でも目が動くように）。写真の画面なら game.photo へ書く
  if (rt.game && rt.game.photo) { rt.game.photo.__aimFor = null; aimPhoto(rt); } else if (rt.camera) aimAtNamed(rt, rt.camera);
  if (!_aimLoop && typeof requestAnimationFrame === 'function') { _aimLoop = true; requestAnimationFrame(aimLoop); }
  return { ok: true, at: [Math.round(u.pos.x), Math.round(u.pos.z)], d: CAM_AIM.d };
};
// 見下ろしの上限の既定（戦の定義 camMaxDown が無い時）。0.24 ≒ 14 度：地平線を画面の上三分の一に、奥の軍勢の層を厚く写す
const CAM_MAX_DOWN = .24;
const K0102UE = typeof location === 'undefined' || !/[?&]k0102ue=0(&|$)/.test(location.search);   // 1/02：頭の真上に残る目を畳みへ（下の closeFp の所）

// カメラが建物の足もとの四角（army.solids の 'r'）の内（屋根の高さ＝yTop か地面から五m半まで）にいれば、体（target）へ向けて外まで寄せる
const _csq = { x: 0, z: 0 };
const _csT = new THREE.Vector3();
const _csP = new THREE.Vector3(), _csTP = new THREE.Vector3(), _csF = new THREE.Vector3();
// 12/12 F20（?f20csg=1・既定は切・d15 開戦のカメラの固め camSolidIn 一コマ数 ms）：家の足もとの四角を 8m の升に分けておき、カメラの点の升の四角だけを調べる。
//   升の表は戦の時計が進むたびに作り直す（当たりの数・場所の変わりに付いてゆく）。答え（内か外か）は全部を調べた時と同じ
const CSG_Q = typeof location !== 'undefined' && /[?&]f20csg=1(&|$)/.test(location.search);
const CSG = { so: null, t: NaN, n: -1, cells: new Map(), C: 8, empty: [], q: 0, scan: 0 };
if (typeof window !== 'undefined') window.__f20csg = CSG;
function csgCands(SO, x, z) {
  const t = globalThis.__game?.battle?.t;
  if (CSG.so !== SO || CSG.t !== t || CSG.n !== SO.length) {
    CSG.so = SO; CSG.t = t; CSG.n = SO.length; CSG.cells.clear();
    for (const w of SO) {
      if (w.k !== 'r') continue;
      const a0 = Math.floor((w.x0 - 0.3) / CSG.C), a1 = Math.floor((w.x1 + 0.3) / CSG.C), b0 = Math.floor((w.z0 - 0.3) / CSG.C), b1 = Math.floor((w.z1 + 0.3) / CSG.C);
      if (!(a1 - a0 < 64 && b1 - b0 < 64)) { CSG.so = null; return SO; }   // 升に分けられない大きさ・数でない値は全部を調べる
      for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k = a * 100003 + b; let l = CSG.cells.get(k); if (!l) CSG.cells.set(k, l = []); l.push(w); }
    }
  }
  CSG.q++;
  return CSG.cells.get(Math.floor(x / CSG.C) * 100003 + Math.floor(z / CSG.C)) || CSG.empty;
}
// 12/28 K564（重さ・?k564cr=0 で前）：camSolidIn と camEaveIn は家の四角（k 'r'）しか見ないのに、毎コマ当たりの全部を読んでいた
//   （比叡山 12108 のうち家は 27。形が何通りもあるので一つ読むのも重い）。家だけの一覧を持ち、当たりの表・数・末尾が替わった時だけ作り直す。
//   一覧は同じ物への指しで並びも同じなので答えは同じ。?k564crchk=1＝全部を読んだ答えと照らし、違えば __k564cr.bad を数える
const CR_ON = !(typeof location !== 'undefined' && /[?&]k564cr=0(&|$)/.test(location.search));
const CR_CHK = typeof location !== 'undefined' && /[?&]k564crchk=1(&|$)/.test(location.search);
const CR = { so: null, n: -1, last: null, list: [], chk: 0, bad: 0 };
if (typeof window !== 'undefined') window.__k564cr = CR;
onBattleExit(() => { if (K0101TE) { CR.so = null; CR.n = -1; CR.last = null; CR.list.length = 0; } });   // 01/01 雲JP37（?k0101te=0 で前）：家の当たりの一覧（so・last・list）が、題へ出た後も前の戦の当たり→兵の束→World→Battle を丸ごと掴んでいた（14 戦続けて 9 戦）。次の戦の一コマ目で必ず作り直す
function camRooms(SO) {
  if (!CR_ON) return SO;
  const n = SO.length;
  if (CR.so !== SO || CR.n !== n || CR.last !== SO[n - 1]) {
    CR.so = SO; CR.n = n; CR.last = SO[n - 1]; CR.list.length = 0;
    for (let i = 0; i < n; i++) if (SO[i].k === 'r') CR.list.push(SO[i]);
  }
  return CR.list;
}
function camSolidIn(SO, x, y, z, W) {
  const r = camSolidIn0(CSG_Q || globalThis.__apx?.f20csg ? csgCands(SO, x, z) : camRooms(SO), x, y, z, W);
  if (CR_CHK) { CR.chk++; if (r !== camSolidIn0(SO, x, y, z, W)) CR.bad++; }
  return r;
}
function camSolidIn0(SO, x, y, z, W) {
  for (const w of SO) {
    if (w.k !== 'r' || x < w.x0 - 0.3 || x > w.x1 + 0.3 || z < w.z0 - 0.3 || z > w.z1 + 0.3) continue;
    if (w.struct && (!w.struct.alive || w.struct.opened)) continue;
    const top = w.yTop ?? (W.heightAt(w.x, w.z) + 5.5);
    if (y > top) continue;
    if (w.yBot != null && y < w.yBot) continue;   // 下をくぐれる当たり（本能寺の堂の軒・床の 2.8m より上）の下は数えない
    const dx = x - w.x, dz = z - w.z, lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
    if (Math.abs(lx) < w.hw + 0.3 && Math.abs(lz) < w.hd + 0.3) return true;
  }
  return false;
}
// 12/23 F54（?f54kabe=1）：点が家の軒・屋根の張り出しの中か。家の当たりの四角（camSolidIn と同じ 'r'）を、地から 2.5m より上だけ 1.6m 広げて見る。中なら軒の下の高さ（地から 2.5m）を返す
function camEaveIn(SO, x, y, z, W) {
  const r = camEaveIn0(camRooms(SO), x, y, z, W);
  if (CR_CHK) { CR.chk++; if (r !== camEaveIn0(SO, x, y, z, W)) CR.bad++; }
  return r;
}
function camEaveIn0(SO, x, y, z, W) {
  for (const w of SO) {
    if (w.k !== 'r' || x < w.x0 - 1.9 || x > w.x1 + 1.9 || z < w.z0 - 1.9 || z > w.z1 + 1.9) continue;
    if (w.struct && (!w.struct.alive || w.struct.opened)) continue;
    const gy = W.heightAt(w.x, w.z), top = w.yTop ?? (gy + 5.5), low = gy + 2.5;
    if (y > top + 0.5 || y < low) continue;
    const dx = x - w.x, dz = z - w.z, lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
    if (Math.abs(lx) < w.hw + 1.6 && Math.abs(lz) < w.hd + 1.6) return low;
  }
  return null;
}
// 12/26 クラウド F87（?f87suke=1・既定切）：賤ヶ岳 120,171 の冠木門の裏で、カメラが物見櫓（井楼）の四本の柱の間・床の下へ入り、
//   目の前の柱と筋交いが抜けて櫓の向こうの兵が透けた（PC 108,651 画素）。柱の間は当たりが無く、本人からの線も柱の間を通るので当たらない。
//   床の下の柱の囲み（床の幅＋〇・三m）も家の四角と同じに見て、カメラを本人の側へ外まで寄せる
const F87LOOK = typeof location !== 'undefined' && /[?&]f87suke=[12](&|$)/.test(location.search);
function camLookIn(x, y, z) {
  for (const I of NAKA.list) {
    const lv = I.levels?.length === 1 ? I.levels[0] : null;
    if (!lv) continue;
    //   上田 k05 の櫓門 22,-30 の裏 4m（iPad 横 22,196 画素）：カメラが櫓門の上の部屋（渡櫓）の床の上へ入り、部屋の板が抜けた。櫓門の部屋の箱も同じに見る
    const dx = x - I.x, dz = z - I.z, lx = dx * I.c - dz * I.s, lz = dx * I.s + dz * I.c;
    //   12/27 F87（F86 の本能寺 if06）：家（宿坊など・床が一つの内）の天井から屋根の上 3m・軒の出 1.5m までにカメラが入ると、屋根の裏が画面の半分を暗い帯で塞ぐ。屋根の帯も同じに見る
    if (I.kind !== 'gate' && !I.open && lv.h > 1.5 && y > lv.y + lv.h - 0.3 && y < lv.y + lv.h + 3 && Math.abs(lx) < lv.w / 2 + 1.5 && Math.abs(lz) < (lv.d ?? lv.w) / 2 + 1.5) return true;
    if (I.kind === 'gate') { if (y < lv.y - 0.6 || y > lv.y + (lv.h || 2) + 1) continue; }
    else if (!I.open || !(lv.w <= 3.2) || y > lv.y || y < lv.y - 12) continue;
    if (Math.abs(lx) < lv.w / 2 + 0.3 && Math.abs(lz) < (lv.d ?? lv.w) / 2 + 0.3) return true;
  }
  //   上田 k05 の櫓門は戦が部屋を持つ（inside 付き・NAKA に入らない）ので、門の置き場（__F19KUMI の櫓門・?f87suke で上の端 top を持つ）から渡櫓の箱を見る：
  //   門の幅（half）×奥行き 2.1m、床（地＋3.4m）から上の端＋0.5m まで
  const KG = globalThis.__F19KUMI?.gates;
  if (KG) for (const g of KG) {
    if (g.kind !== 'yagura' || g.top == null || y > g.top + 0.5 || y < g.top - 2.6) continue;
    const dx = x - g.x, dz = z - g.z, c = Math.cos(g.rot), s = Math.sin(g.rot), a = dx * c - dz * s, q = dx * s + dz * c;
    if (Math.abs(a) < g.half && Math.abs(q) < (y > g.top - 1.8 ? 3.9 : 2.1)) return true;   // 12/27 F87：上の 1.8m は軒の出（奥行き 3.9m）まで＝軒の下にカメラが居ると軒が抜けて城壁の上の兵が透ける（上田 874）
  }
  return false;
}
function camSolidClamp(rt, target, pos) {
  const SO = rt.army?.solids, W = rt.world;
  if (F87LOOK) { F87C.rt = rt; F87C.tx = target.x; F87C.ty = target.y; F87C.tz = target.z; f87Wrap(); }   // 12/27 F87（F41 の名指し）：櫓の柱の間・櫓門の部屋から外へ出すのは描く時だけ（下の f87Draw）。戦が読むカメラ（湧きの seenSpot・間引き）は旗なしと同じ
  if (!SO?.length || !W || !camSolidIn(SO, pos.x, pos.y, pos.z, W)) return false;
  if (camSolidIn(SO, target.x, target.y, target.z, W)) return false;   // 体が家の内（室内の段など）なら触らない
  for (let k = 1; k <= 12; k++) {
    const f = 1 - k / 12;
    _csq.x = target.x + (pos.x - target.x) * f; _csq.z = target.z + (pos.z - target.z) * f;
    const y = target.y + (pos.y - target.y) * f;
    if (!camSolidIn(SO, _csq.x, y, _csq.z, W)) { pos.x = _csq.x; pos.z = _csq.z; pos.y = Math.max(y, cameraGroundAt(W, _csq.x, _csq.z) + 0.65); return true; }
  }
  return false;
}


// 12/27 F87：?f87suke の時だけ、描く一回の間だけカメラを外へ寄せ、描き終えたら戻す（戦の進みはカメラを読むので、進みの間は動かさない）
const F87C = { rt: null, tx: 0, ty: 0, tz: 0 };
function f87Find(c) {
  const rt = F87C.rt, W = rt?.world; if (!W || globalThis.__f87LookOff) return false;
  const p = c.position; if (!camLookIn(p.x, p.y, p.z) || camLookIn(F87C.tx, F87C.ty, F87C.tz)) return false;
  const S0 = rt.army?.solids || [];
  for (let k = 1; k <= 12; k++) {
    const f = 1 - k / 12, x = F87C.tx + (p.x - F87C.tx) * f, z = F87C.tz + (p.z - F87C.tz) * f, y = F87C.ty + (p.y - F87C.ty) * f;
    if (!camLookIn(x, y, z) && !camSolidIn(S0, x, y, z, W)) { F87C.x = x; F87C.z = z; F87C.y = Math.max(y, cameraGroundAt(W, x, z) + 0.65); return true; }
  }
  return false;
}
if (F87LOOK) onBattleExit(() => { F87C.rt = null; });
function f87Wrap() { const R = globalThis.__game?.renderer; if (!R || R.__f87w) return; R.__f87w = 1; const r0 = R.render; R.render = function (sc, c) { if (!c || !c.isPerspectiveCamera || !F87C.rt || !f87Find(c)) return r0.call(this, sc, c); const ox = c.position.x, oy = c.position.y, oz = c.position.z; c.position.set(F87C.x, F87C.y, F87C.z); c.updateMatrixWorld(); try { return r0.call(this, sc, c); } finally { c.position.set(ox, oy, oz); c.updateMatrixWorld(); } }; }   // 12/27 F87：頁の描き手そのもの（grade.js・f10_texfree.js などが包んだ後の render）を包む＝型の render を替えても、先に包んだ物が古い型の render を握っていて効かなかった（本能寺 if06 で寄せが描きに出なかった）
export const f87DrawPos = (c) => (F87LOOK && F87C.rt && f87Find(c) ? { x: F87C.x, y: F87C.y, z: F87C.z } : null);   // 道具（mon_sukeru の F87AB=4）が描く時の位置を知る口


const RISE_L = [0.6, 1.0, 1.6, 2.6];   // K1456：塀を越える高さ（最後は頭の上からの線）
export class PlayerCamera {
  // カメラの候補の点が家の当たりの四角の内（屋根の高さまで）か。戦ごとのカメラ補正（稲葉山の clearMountainView）が候補を選ぶ時に使う
  // 戦ごとのカメラ補正の後にも、家の当たりの四角の内なら胸の方へ寄せて外へ出す
  camClampSolid(pos) { const u = this.u; if (!u || !this.rt?.army) return false; return camSolidClamp(this.rt, _csT.set(u.pos.x, u.pos.y + 1.2, u.pos.z), pos); }
  camInSolid(p) { return !!(this.rt?.army?.solids?.length && this.rt.world && camSolidIn(this.rt.army.solids, p.x, p.y, p.z, this.rt.world)); }


  // 11/21 クラウド36（オンラインの討死の引き継ぎ）：別の武将の体へ移った時は、前のカメラの所から新しい体の後ろへ滑らせる（一コマで 14〜81m 跳んでいた）。
  //   どのカメラの道（野の固定・稽古場の形を借りた模擬合戦）でも効くよう、決まったカメラの後に重ねる。道の半ばを少し持ち上げ（兵と丘の上を通す）、
  //   地面の 1.5m より下へは下げない。向きは新しい体を見る向きから決まった向きへ寄せる。動きを減らす設定では今まで通り一コマで移る
  // K709（kaito 11/26）：自分の姿が画面の下にあると操作しづらい。三人称の時だけ、画を上へずらして体の真ん中を縦の 56% ほど（中央寄り）へ置く。
  //   向き・位置は変えず、画の枠（setViewOffset）だけを動かす。下の武将の札に隠れない。一人称・狙い・演出・終わりでは外す
  // K1456（12/27）：どの寄せ・引きの道を通っても、本人は必ず画の中。胸が枠の外なら、位置は変えず向きだけ本人へ戻す（胸は画の下寄り。
  //   演出・一人称・狙い・座った場面は触らない。戦ごとに updateCamera と描く直前の寄せで目を動かすので、その後・本人を消すかを決める前（player.js の onBeforeRender）の一か所から呼ぶ。?k1456=0 で前）
  keepSelf(camera, dt = 1 / 60) {   // dt＝0 は同じコマの二度目（逃げ場への寄りを進めない）
    const u = this.u;
    if (this.rt._kaoOn) return;   // 始めの札の引き（t7_kao.js）を描く間は本人へ向け直さない（?t2fuda=1 の時だけ印が立つ）
    if (globalThis.__k71off?.('k1456') === false && u && u.alive && !u.naka && !(u.jinchu && !u.jinchu.standing) && this.camFixed && this.fpK < .01 && !this.aiming && !this.camShot && !this.cine && !this.aimCamOn && !this.rt.over && !this.overHold && !this.rt.game?.photo && !this.rt.game?.deployment && !this.rt.def.town && !this.camFixedOff) {
      // 目が本人の頭の一・一m 内・体の筒の中まで寄ると、描く直前の見張り（V1218）が本人を丸ごと消す。消える前に逃げ場（topPos）へ
      if (!this.mounted) {
        const c = camera.position, h = Math.hypot(c.x - u.pos.x, c.z - u.pos.z), hy = c.y - u.pos.y;
        if (Math.hypot(h, hy - 1.55) < 1.1 || h < .65 && hy > -.3 && hy < 2.05) {
          c.copy(this.topPos(dt, u));
          camera.up.copy(_WORLD_UP); camera.lookAt(u.pos.x, u.pos.y + 1.15, u.pos.z);
          camera.rotateX(Math.atan(.3 * Math.tan(camera.fov * Math.PI / 360) / camera.zoom));
        }
      }
      camera.updateMatrixWorld();
      _cQ.set(u.pos.x, u.pos.y + (this.mounted ? 1.2 + RIDE.y : 1.15) * (u.mesh?.scale.y || 1), u.pos.z);
      const bx = _cQ.x, by = _cQ.y, bz = _cQ.z;
      _cQ.applyMatrix4(camera.matrixWorldInverse);
      const half = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
      if (_cQ.z > -.35 || Math.abs(_cQ.y) > -_cQ.z * half * .9 || Math.abs(_cQ.x) > -_cQ.z * half * camera.aspect * .9) {
        camera.up.copy(_WORLD_UP); camera.lookAt(bx, by, bz);
        if (Math.hypot(camera.position.x - bx, camera.position.z - bz) > 1) camera.rotateX(Math.atan(.45 * half));
        camera.updateMatrixWorld();
      }
    }
  }

  centerSelf(camera, dt) {
    const u = this.u;
    let goal = 0;
    if (u && u.alive && !u.naka && this.fpK < .01 && !this.aiming && !this.camShot && !this.cine && !this.rt.over && !this.overHold && !this.rt.game?.photo && !this.camFixedOff) {
      camera.updateMatrixWorld();
      const sc = u.mesh?.scale.y || 1;
      _cQ.set(u.pos.x, u.pos.y + (this.mounted ? .9 + RIDE.y : .9) * sc, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
      if (_cQ.z < -.5) {
        const half = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
        goal = Math.max(0, Math.min(.7, -.12 - _cQ.y / (-_cQ.z * half)));
        if (K1224TOP && goal > 0) {   // 上の縁の高さ＝見下ろしの角＋（1−ずらし）×半画角。地平（−0.03 rad）より下へ行くならずらしを減らす
          camera.getWorldDirection(_cTopD); const pa = Math.asin(Math.max(-1, Math.min(1, _cTopD.y))), need = -.03 - pa;
          if (need > 0) goal = Math.min(goal, Math.max(0, 1 - Math.tan(need) / half));
          // 12/29 K1756-35（賤ヶ岳・山中の坂「画のほぼ全部が地面」）：地平で止めても、上り坂では地面の線が地平より高く、ずらした分だけ空と奥の軍勢が画の上へ外れた。
          //   見ている向きの 14〜90m の地面の線（0.1 秒に一度・なめらかに追う）が画の上から五分の一（縦 +0.6）に入る所でずらしを止める。本人の体の真ん中は縦 -0.36 より下げない（K709「自分の姿が下にあると操作しづらい」を守る）。?k175635=0 で前
          if (K175635) {
            const C = camera.position, h = Math.hypot(_cTopD.x, _cTopD.z) || 1;
            if ((this.k35T = (this.k35T || 0) - dt) <= 0 || !dt) {
              this.k35T = .1; let g = -9;
              for (let q = -1; q < 2; q++) { const ux = (_cTopD.x + _cTopD.z * q * .4) / h, uz = (_cTopD.z - _cTopD.x * q * .4) / h; for (let i = 0; i < 6; i++) { const d = K35_D[i]; g = Math.max(g, (cameraGroundAt(this.rt.world, C.x + ux * d, C.z + uz * d) - C.y) / d); } }   // 正面と左右（22 度）：横へ登る坂も見る
              this.k35G = Math.atan(g);
            }
            this.k35S = this.k35S == null || !dt || dt >= .5 ? this.k35G : this.k35S + (this.k35G - this.k35S) * Math.min(1, dt * 2);
            const yb = _cQ.y / (-_cQ.z * half);
            // 止めの高さ（k35C）は 4%（一度ほど）より小さい動きを追わず、追う時も一秒に 0.35 まで：坂のでこぼこと目線の揺れで一秒に二、三回 上下に戻っていた
            const cap = Math.max(0, .6 - Math.tan(Math.max(-1, Math.min(1, this.k35S - pa))) / half), c0 = this.k35C;
            if (c0 == null || !dt || dt >= .5) this.k35C = cap;
            else { const e = cap - c0, o = Math.abs(e) - .04; if (o > 0) this.k35C = c0 + Math.sign(e) * Math.min(o * Math.min(1, dt * 3), dt * .35); }
            // 01/02 クラウド sune 持ち主：def.camSlopeBody … 上り坂で本人の体の真ん中を下げてよい縦の位置（既定 -0.36＝前のまま）。雁峰山（十m で四m 上がる）は稜線が画の上の端に張り付き空が入らなかった
            goal = Math.max(0, Math.min(goal, Math.max(this.k35C, (this.rt.def.camSlopeBody ?? -.36) - yb)));
          }
        }
      }
    }
    const cur = this.selfShift || 0;
    if (K1225AL && this.allyLift > 0.005 && goal > cur) goal = cur;   // 12/25 せ：手前の兵を越す持ち上げの間は、本人を上へ寄せ直さない（寄せ直すと遠くの軍勢が画の上へ外れた）
    // K1756-35 の続き：画の上下の行き来を一秒に一回までに。向きを返すのは、返したい向きが一秒続いた時だけ（0.2＝四、五度より大きくずれた時はすぐ追う）
    if (K175635 && dt && dt < .5 && !reduceMotion()) {
      const e = goal - cur, d = Math.sign(e);
      if (!d || d === this.k35Dir) this.k35Rev = 0;
      else if (Math.abs(e) < .2 && this.k35Dir && (this.k35Rev = (this.k35Rev || 0) + dt) < 1) goal = cur;
      else { this.k35Dir = d; this.k35Rev = 0; }
    }
    const k = reduceMotion() || !dt || dt >= .5 ? 1 : Math.min(1, dt * 4);
    const now = cur + (goal - cur) * k;
    this.selfShift = now;
    // K1398（12/25）：討ち取った一打の衝撃。固定カメラ（11/2）は揺れを毎コマ 0 に戻すので、野の戦では討ち取っても画が動かなかった。
    //   カメラの位置と向きは変えず、画の枠だけを 0.3 秒ほど弾ませる（高さの 1.6% から減る。壁に入らない・狙いは動かない）
    let kx = 0, ky = 0;
    if (this.killKickT) {
      const e = Math.max(0, performance.now() / 1000 - this.killKickT);
      if (e > .3 || !this.camFixed || !S.shake || reduceMotion()) this.killKickT = 0;
      else { const a = 16 * Math.exp(-e * 11); ky = a * Math.cos(e * 56); kx = a * .6 * this.killKickS * Math.cos(e * 43 + .5); }
    }
    if (now < .002 && !this.killKickT) {
      if (camera.view && camera.view.enabled) { camera.clearViewOffset(); camera.updateMatrixWorld(); }
      this.selfShift = 0;
      return;
    }
    camera.setViewOffset(1000 * camera.aspect, 1000, kx, now * 500 + ky, 1000 * camera.aspect, 1000);
  }

  // K1889：撃った先のアップ（k1889_utta.js）は、いつものカメラが決まった後に重ね、次のコマの頭で外す
  updateCamera(dt, camera) {
    uttaRestore(this);
    this.updateCameraBase(dt, camera);
    uttaCamera(this, dt, camera);
  }
  updateCameraBase(dt, camera) {
    this.aimCamOn = false;
    this.updateCameraCore(dt, camera);
    if (this.aimCamOn) return;   // 戦の定義が置いた一時の構図は、本人を画へ入れ直さない
    if (CAM_AIM.name && CAM_AIM.rt === this.rt && aimAtNamed(this.rt, camera)) { this.centerSelf(camera, 0); return; }
    const Gl = this.camGlide;
    if (!Gl) { this.centerSelf(camera, dt); return; }
    Gl.k += dt / Gl.dur;
    if (Gl.k >= 1 || dt >= 0.5 || reduceMotion() || !this.u) { this.camGlide = null; this.centerSelf(camera, dt); return; }
    const e = Gl.k * Gl.k * (3 - 2 * Gl.k), u = this.u;
    const endP = _glP.copy(camera.position), endQ = _glQ.copy(camera.quaternion);
    camera.position.lerpVectors(Gl.from, endP, e);
    camera.position.y += Gl.lift * Math.sin(Math.PI * Gl.k);
    const gy = this.rt.world.heightAt(camera.position.x, camera.position.z) + 1.5;
    if (camera.position.y < gy) camera.position.y = gy;
    camera.lookAt(u.pos.x, u.pos.y + 1.4, u.pos.z);
    camera.quaternion.slerp(endQ, e);
    camera.updateMatrixWorld();
    this.centerSelf(camera, dt);
  }

  updateCameraCore(dt, camera) {
    this.camCameraFrame = (this.camCameraFrame || 0) + 1;
    // 12/24 F15（?f15yoke=1）：描く直前に足したよけ（player_view.js f15Yoke）を、次のカメラの追いの前に戻す（追いの元に積もってカメラが揺れないように）
    if (this._k2Ap) { if (this._k2Set && camera.position.distanceToSquared(this._k2Set) < 1e-10) camera.position.sub(this._k2Ap); this._k2Ap = null; }   // 12/25 F19 ?f19kame=2：描く直前に柄から離した分（player_view.js cameraOffHeld）を、よけ・寄せより先に戻す
    if (this._f15Ap) { camera.position.sub(this._f15Ap); this._f15Ap = null; }
    // 12/24 F58（?f58near=1）：描く直前の寄せ・ずらし（player_view.js f58NearPull）も同じく戻す（F15 の見つけ：戻さないと寄せが追いの元に積もって揺れた）
    if (this._f58Ap) { if (!this._f58Set || camera.position.distanceToSquared(this._f58Set) < 1e-10) camera.position.sub(this._f58Ap); this._f58Ap = null; }   // 道具などが描いた後にカメラを置き直していれば戻さない
    this.cameraRayFrame();
    this.updateCameraTarget(dt);
    // カメラは一つの形に固定する（kaito 11/2 T）。出来事で向きを勝手に振り向かせない。
    this.cine = null;
    this.camShot = null; this.shotZoom = 0; this.introT = 0;
    decisiveCameraReset(this.rt, camera);
    const u = this.u;
    if (!u.alive && this.rt.result?.down) { this.updateDownCamera(dt, camera); return; }
    this.downCamReady = false;
    // 乱戦の土煙：近くで大勢が斬り合っているほど、足もとから土煙が立つ（乾いた日だけ。半秒おきに数える）
    this.meleeDustT = (this.meleeDustT || 0) - dt;
    if (this.meleeDustT <= 0 && this.rt.world && this.rt.army && this.rt.army.forNear) {
      this.meleeDustT = 0.5;
      const W = this.rt.world;
      if (!(W.rainLevel > 0.4 || (W.wetness || 0) > 0.5) && !(W.dustVeil && W.dustVeil.list.length >= 18)) {   // 11/17：重なった土煙が目の前で円盤にならないよう、蹄の土煙（army_ground）と同じ上限
        const busy = this.dustBusy || (this.dustBusy = []); busy.length = 0;
        this.rt.army.forNear(u.pos.x, u.pos.z, 26, collectMeleeDust, this);
        const n = Math.min(3, Math.floor(busy.length / 5));
        for (let i = 0; i < n; i++) { const o = busy[Math.floor(Math.random() * busy.length)]; W.dustCloud(o.pos.x, o.pos.z, o.mounted); }
      }
      // 倒れた兵のまわりは、もみ合った足で踏み荒らされ、草が倒れて土（雨なら泥）が出る（一人一度だけ）
      if (false) for (const o of this.rt.army.units) {   // 10/24：倒れた所の踏み荒らしは作らない
        if (o.alive || o._trod || o.isStruct || !o.pos) continue;
        o._trod = true;
        W.stampWear(o.pos.x, o.pos.z, 1.9, 55);
        W.stampWear(o.pos.x + (Math.random() - 0.5) * 2, o.pos.z + (Math.random() - 0.5) * 2, 1.2, 40);
      }
    }
    edgeDark(this.rt.game && this.rt.game.paused ? 0 : dt);
    filmGrain();
    // 襲歩の流れ：駆けるほど画面の外寄りに風と土埃の筋（一人称・動きを減らす設定・画面の揺れを切った時は出さない）
    { const hs = this.mounted && u.alive ? Math.abs(this.hspd || 0) : 0, q = Math.max(0, Math.min(1, (hs - 7.5) / 4));
      POST.speed = reduceMotion() || !S.shake || (this.fpK || 0) > 0.5 || (this.rt.game && this.rt.game.paused) ? 0 : (POST.speed || 0) + (q * q - (POST.speed || 0)) * Math.min(1, dt * 3);
      POST.speedPh = this.gaitPh || 0; speedStreaks(); }
    // 駆ける間は左の札を薄く（深手・号令を開いている時は薄くしない）
    { const gal = this.mounted && u.alive && Math.abs(this.hspd || 0) > 8 && u.hp > u.maxHp * 0.35 && !this.cmdOpen && !this.radial, hud = this.rt.hud && this.rt.hud.root;
      if (hud && (this.galHud === undefined || gal !== this.galHud)) { this.galHud = gal; hud.classList.toggle('gallop', gal); } }
    this.senseWar(dt);
    // 世界の側（手前の雨筋など）が視点の場所を知れるように
    if (this.rt.world) {
      this.rt.world.camRef = camera;
      // 夏の戦か（battle.js が日付から決める）を世界へ渡す（夏の昼の光・陽炎）
      if (this.rt.isSummer != null && this.rt.world.setSummer) this.rt.world.setSummer(this.rt.isSummer);
      // 敵方（敵の鬨の声の言葉づかいを変える）
      if (!this.foeSet) { this.foeSet = true; const sd = this.rt.def && this.rt.def.sides; setScene({ foe: (sd && sd.b && sd.b.mon) || '' }); }
      // 一人称で雨の中にいる時だけ、画面の端に雨粒（post.js。設定の rainScreen で切れる）
      POST.drops = (this.fpK || 0) > 0.7 ? Math.min(1, (this.rt.world.rainLevel || 0) * 1.3) : 0;
    }
    // 火縄銃・弓を構えた直後は、筒先・弓手の重さで狙いがゆっくり揺れ、1 秒ほどで落ち着く（息の小さな揺れは残る）
    {
      const ranged = this.aiming && (this.weapon === 'gun' || this.weapon === 'bow') && !reduceMotion();
      const amp = ranged ? 0.014 * Math.exp(-this.aimHoldT * 2.4) + 0.0022 : 0;
      const tt = (this.swayClock = (this.swayClock || 0) + dt);
      const sy = Math.sin(tt * 1.3) * amp + Math.sin(tt * 2.9 + 1) * amp * 0.4, sp = Math.sin(tt * 1.7 + 2) * amp * 0.8;
      this.yaw += sy - (this.swayY || 0); this.pitch += sp - (this.swayP || 0);
      this.swayY = sy; this.swayP = sp;
    }
    // K1886：鉄砲の構え・下ろしで固定カメラと別の道が入れ替わる一コマ（下ろす時に約3m・50度）を 0.35 秒でつなぐ。向きの入力は変えない（?k1886=0 で前）
    const was86 = !!this.camFixed; if (K1886CAM) { _k86P.copy(camera.position).sub(u.pos); _k86Q.copy(camera.quaternion); }
    if (this.fixedFieldCam(dt, camera)) { this.k1886Blend(dt, camera, was86); return; }
    // 馬上は目の高さが上がり、少し遠くから見る
    const bodySc = (u.mesh && u.mesh.scale.y) || 1;
    // 徒歩は肩の少し下を狙い、低めの肩越しに（地に足が着いた目線。馬上は高く）
    // 足もとの段差・小石で目の高さが跳ねないよう、カメラの見る高さだけなめらかに追う（上りは速く、下りは少しゆっくり）
    // 11/19 kaito「座り方もちゃんと画像で見て」（本能寺の前夜の茶席）：座った本人（座の印 u.jinchu で腰を下ろした間）は頭が〇・六m 下がるので、見る高さも下げる（立ったままの高さだと座った本人が画面の下の外になった）
    const seatDrop = !this.mounted && u.jinchu && !u.jinchu.standing ? 0.62 * Math.max(0, Math.min(1, u.idl?.sit || 0)) : 0;
    const tyRaw = u.pos.y + ((this.mounted ? 1.7 + RIDE.y : 1.58) - seatDrop) * bodySc;
    if (this.camTY == null || Math.abs(tyRaw - this.camTY) > 3 || dt >= 0.5) this.camTY = tyRaw;
    else this.camTY += (tyRaw - this.camTY) * Math.min(1, dt * (tyRaw > this.camTY ? (tyRaw - this.camTY > 0.3 ? 4 : 14) : 8));
    const target = _cT.set(u.pos.x, this.camTY, u.pos.z);
    const running = Math.hypot(u.vel.x, u.vel.z) > 5;
    const fight = this.inCombatT > 0 || this.lock;
    const hsp = Math.abs(this.hspd || 0), gallop = this.mounted && hsp > 9;
    // 馬上の寄り：乗ると低く寄り、乗り手の背と馬の首が手前に大きく入る（駆けるほど低く近く）。戦う・狙う・号令・味方に囲まれた時は引いて周りを見せる
    {
      const busy = fight || this.aiming || this.lock || this.cmdOpen || this.radial || this.overHold;
      const g0 = Math.max(0, Math.min(1, (hsp - 4) / 6));
      const goal = this.mounted && u.alive && !busy ? (0.45 + 0.55 * g0 * g0 * (3 - 2 * g0)) * (1 - Math.min(1, (this.crowd || 0) / 8)) : 0;
      this.rideClose = (this.rideClose || 0) + (goal - (this.rideClose || 0)) * Math.min(1, dt * (goal > (this.rideClose || 0) ? 1.2 : 2.5));
    }
    // 屋外も近い肩越しで見る。携帯とパソコンで同じ間合いを保つ。
    const fieldView = !this.rt.def.town && !this.rt.def.dojo && !NAKA.cur && !this.aiming && !this.fpWanted();
    const selfFrame = fieldView && u.alive && !this.overHold && !this.rt.game?.photo;   // 戦の終わりも同じ距離（T）
    this.fieldViewK = (this.fieldViewK || 0) + ((fieldView ? 1 : 0) - (this.fieldViewK || 0)) * Math.min(1, dt * 4);
    const viewK = this.fieldViewK;
    const rc = 0;
    // 近くの敵は間合いの調整に数える。視点の向きは変えない。
    this.frameT = (this.frameT || 0) - dt;
    if (this.frameT <= 0) {
      this.frameT = 0.25;
      const f = this.cameraFoeWork || (this.cameraFoeWork = { sx: 0, sz: 0, n: 0, near: 99, rearYaw: null, rearDist: 7 });
      f.sx = f.sz = f.n = 0; f.near = 99; f.rearYaw = null; f.rearDist = 7;
      f.focusYaw = null; f.focusDist = 7;
      if (u.alive && this.rt.army.forNear) this.rt.army.forNear(u.pos.x, u.pos.z, 7, collectCameraFoe, this);
      const { sx, sz, n, near, rearYaw } = f;
      this.foeN = n; this.foeNear = near;
      this.foeYaw = n ? Math.atan2(sx / n, sz / n) : null;
      this.rearFoeYaw = rearYaw;
      this.closeFoeYaw = f.focusYaw;
    }
    // 護衛中は近い守る人も画面へ収める。手動の見回し・照準・一人称を優先する。
    const escortPerson = this.rt.def.escortGuideTarget?.(this.rt);
    const guardPerson = escortPerson?.alive ? escortPerson : this.rt.def.guardTarget?.(this.rt);
    const guardDistance = guardPerson?.alive ? Math.hypot(guardPerson.pos.x - u.pos.x, guardPerson.pos.z - u.pos.z) : Infinity;
    // 全戦で、近い敵・道案内・護衛へ向きを勝手に寄せない（kaito 11/2 T：自分で回した時だけ変える）
    const steady = true;
    const guardFrame = !steady && S.autoCam && guardDistance < (escortPerson?.alive ? 36 : 10) && !this.aiming && !this.lock && !this.cine &&
      !this.camShot && !this.overHold && !this.rt.over && !this.rt.game?.photo && !NAKA.cur && !this.fpWanted() &&
      (this.lookIdle || 0) > .7 && !this.rt.army.wallBetween(u.pos, u.team, guardPerson.pos);
    this.guardFrameK = (this.guardFrameK || 0) + ((guardFrame ? 1 : 0) - (this.guardFrameK || 0)) * Math.min(1, dt * (reduceMotion() ? 30 : 3));
    let offWant = 0;
    // 手で見回していない時は、近い相手を肩越しの中央へ穏やかに収める。
    // def.noAutoFoeCam(rt)：退く段は近い敵へカメラを向けず、走る向きを見る（11/8 小牧 九7）
    if (!steady && selfFrame && !this.rt.def.autoTargetCamera && !this.rt.def.noAutoFoeCam?.(this.rt) && S.autoCam && !reduceMotion() && this.closeFoeYaw != null &&
        !this.lock && !this.aiming && !this.rt.choice && (this.lookIdle || 0) > .8) {
      const focus = this.rt.army.missionMarkedEnemy;
      const focusNear = focus?.alive && Math.hypot(focus.pos.x - u.pos.x, focus.pos.z - u.pos.z) < 7;
      const foeYaw = focusNear ? Math.atan2(focus.pos.x - u.pos.x, focus.pos.z - u.pos.z) : this.closeFoeYaw;
      const turn = angleDiff(this.yaw, foeYaw);
      offWant = focusNear ? turn : Math.max(-.65, Math.min(.65, turn));
    }
    if (guardFrame && guardDistance > .8) offWant = angleDiff(this.yaw, Math.atan2(guardPerson.pos.x - u.pos.x, guardPerson.pos.z - u.pos.z));
    // 戸口のある狭い戦場では、壁越しの集団の平均でなく通れる側の一人を中央へ収める。
    const closeFightFrame = !steady && S.autoCam && this.rt.def.routeDestinationSight && this.closeFoeYaw != null &&
      !this.lock && !this.aiming && !this.cine && !this.camShot && !this.overHold &&
      !this.rt.over && !this.rt.choice && !this.rt.game?.photo && !this.fpWanted() && (this.lookIdle || 0) > .7;
    // 道案内中は遠い目的地でなく、次に通る戸口や曲がり角を画面へ収める。
    // 手で見回した直後や戦っている間は、本人の視点を優先する。
    const route = this.rt.missionGuide;
    const escape = this.rt.dodgeGuide?.valid && !this.rt.dodgeGuide.arrived ? this.rt.dodgeGuide.pos : null;
    // まだ着いていない味方の旗も道案内の対象にし、画面端の矢印だけにしない。
    const waitingPlace = route?.marker && /^(wait|guard)$/.test(route.marker.guideArea);
    const followAlly = this.rt.def.missionFollowAlly?.(this.rt);
    const flagTravel = isTouch && VIEW.h <= 500 && (route?.marker?.guideFlag || waitingPlace) && route.pos &&
      !this.rt.def.footFlagGuides && Math.hypot(route.pos.x - u.pos.x, route.pos.z - u.pos.z) > (route.marker.guideRadius || 8);
    const routeFrame = !steady && !this.cameraTarget && S.autoCam && !S.reduceGuidance && !reduceMotion() && (escape || route?.marker &&
      (followAlly || flagTravel || this.rt.def.routeGuidePriority?.(this.rt) || route.marker.entrance || route.marker.guideArea === 'move')) &&
      !this.lock && !this.aiming && !this.cine && !this.camShot && !this.overHold &&
      !this.rt.over && !this.rt.choice && !this.rt.game?.photo && !this.fpWanted() &&
      (this.lookIdle || 0) > 2.5 && (escape || !closeFightFrame && (!fight || this.foeYaw == null)) && !guardFrame;
    const routeGoal = escape || route?.pos;
    let routePoint = routeFrame ? this.rt.def.routeSignPoint?.(this.rt, routeGoal) ||
      this.rt.world.def.guideWay?.(u, routeGoal) || routeGoal : null;
    if (routeFrame && followAlly && !escape) {
      // 布や足元でなく、追う本人とその先の道を見る。入れ物は使い回す。
      routePoint = this.flagCameraPoint || (this.flagCameraPoint = new THREE.Vector3());
      routePoint.set(followAlly.pos.x, followAlly.pos.y + 1.6, followAlly.pos.z);
      const distance = Math.max(1, Math.hypot(routePoint.x - u.pos.x, routePoint.z - u.pos.z));
      const pitch = Math.max(-.15, Math.min(.15, Math.atan2(routePoint.y - target.y, distance)));
      if (!V1218 || (this.lookIdle || 0) > 6) this.pitch += (pitch - this.pitch) * Math.min(1, dt * 2.4);   // 12/18 ④：触ってすぐ上下が勝手に戻らない（6 秒触らなければ寄せる）
    } else if (routeFrame && flagTravel && !escape) {
      const hud = this.rt.hud;
      // 画面外でも選んだ実旗を保つ。布の中心を見せ、足元だけへ向けない。
      hud.goalFlagBounds(this.rt, route.marker, route.pos);
      const flag = hud.flagMarker === route.marker ? hud.goalFlag : null;
      if (!waitingPlace && flag?.visible && flag.geometry?.boundingBox) {
        const box = flag.geometry.boundingBox;
        routePoint = this.flagCameraPoint || (this.flagCameraPoint = new THREE.Vector3());
        routePoint.set((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2,
          (box.min.z + box.max.z) / 2).applyMatrix4(flag.matrixWorld);
      } else {
        routePoint = this.flagCameraPoint || (this.flagCameraPoint = new THREE.Vector3());
        routePoint.set(route.pos.x, this.rt.world.heightAt(route.pos.x, route.pos.z) + .1, route.pos.z);
      }
      // 持ち場は実旗の布でなく地面を収め、行き先の印を画面内に見せる。
      const distance = Math.hypot(routePoint.x - u.pos.x, routePoint.z - u.pos.z);
      // 11/8 critic60 越前一向一揆（p11・p13・p14・p50）：石段の上の旗を追って、触れていないのに空ばかりを向いた。上向きは浅く（.45→.2）
      // 12/18 遊んだ人の声④「カメラの上下」：触っていないのに行き先の旗へ大きく見下ろし（−0.6）・見上げていた。勝手に寄せる上下は浅く（−0.25〜0.15）、6 秒触らない時だけ
      const pitch = Math.max(V1218 ? -.25 : -.6, Math.min(V1218 ? .15 : .2, Math.atan2(routePoint.y - target.y, distance)));
      if (!V1218 || (this.lookIdle || 0) > 6) this.pitch += (pitch - this.pitch) * Math.min(1, dt * 2.4);
    }
    if (routePoint && Math.hypot(routePoint.x - u.pos.x, routePoint.z - u.pos.z) > 1.2) {
      // 11/8 critic60（九7）：つづら折りで行き先が横や後ろになっても、本人を画面の隅へ追いやるほど回さない（三十度ほどまで）
      offWant = Math.max(-.55, Math.min(.55, angleDiff(this.yaw, Math.atan2(routePoint.x - u.pos.x, routePoint.z - u.pos.z))));
    }
    const targetFrame = !steady && selfFrame && S.autoCam && !reduceMotion() && this.cameraTarget &&
      !this.aiming && !this.lock && !this.rt.choice && (this.lookIdle || 0) > .7;
    if (targetFrame) {
      const p = this.cameraTarget.pos, distance = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
      offWant = angleDiff(this.yaw, Math.atan2(p.x - u.pos.x, p.z - u.pos.z));
      const pitch = Math.max(-.25, Math.min(.25, Math.atan2(p.y + 1.1 - target.y, Math.max(1, distance))));
      this.pitch += Math.max(-dt * .2, Math.min(dt * .2, (pitch - this.pitch) * dt));
    }
    // 一人称は見ている方＝スティックの前。自動の寄せを止め、残った寄せは向きへ移す（切り替えた直後も、走る途中も。1.6.3 レビュー）
    if (this.fpWanted() || this.fpK > 0) { offWant = 0; this.yaw += this.camYawOff || 0; this.camYawOff = 0; }
    // 狙う・狙い定め・一人称では狙いと画面がずれないよう、すぐ戻す
    const cameraTurn = angleDiff(this.camYawOff || 0, offWant) * Math.min(1, dt * (this.lookIdle < 0.7 || this.aiming || this.lock || this.fpK > 0.3 ? 12 : 1.4));
    this.camYawOff = (this.camYawOff || 0) + (this.rt.def.autoTargetCamera ? Math.max(-dt * .45, Math.min(dt * .45, cameraTurn)) : cameraTurn);
    if (steady) this.camYawOff = 0;
    const cyaw = this.yaw + this.camYawOff;
    this.frameK = (this.frameK || 0) + (((this.foeNear || 99) < 4.5 && !this.mounted && !reduceMotion() ? 1 : 0) - (this.frameK || 0)) * Math.min(1, dt * 2);
    // 横持ちの肩越しだけ見下ろしを抑え、地面で画面が埋まるのを防ぐ。
    const landscapeFrame = selfFrame && VIEW.h <= 500 && VIEW.w > VIEW.h;
    // 勝った後は空を見上げない。自分と味方を肩越しに映す（テストプレイの声 10/24「空を見上げて終わった」）。
    const winView = this.rt.over && this.rt.tracker?.main === true || this.rt.vicHoldUntil > this.rt.t;
    if (winView && !this.camShot && !this.cine) { this.pitch = Math.max(-.3, Math.min(.06, this.pitch)); this.camYawOff *= 1 - Math.min(1, dt * 3); }
    // 12/18 遊んだ人の声④「カメラの上下」：携帯の横持ちは見る上下を −0.08〜0.25 に留め、指で払った分（−1.1〜1.05）は裏で積もっていた。
    //   上下にほとんど動かず、戻す時は積もった分を払い終えるまで効かなかった。幅を −0.45〜0.32 に広げ、積もりもその幅で止める（play_voice_1218.js・?v1218=0 で前）
    if (V1218 && landscapeFrame && !this.camShot && !this.cine) this.pitch = Math.max(-.45, Math.min(.32, this.pitch));
    const viewPitch0 = landscapeFrame ? (V1218 ? this.pitch : Math.max(-.08, Math.min(.25, this.pitch))) : this.pitch;
    const viewPitch = viewPitch0 - bajouPitch(this);   // 12/30 馬上の一人称は少し下を見る（?bajou=1）
    const cp = Math.cos(viewPitch);
    const dir = _cD.set(Math.sin(cyaw) * cp, Math.sin(viewPitch), Math.cos(cyaw) * cp);
    const right = _cR.set(-Math.cos(cyaw), 0, Math.sin(cyaw));
    // 止まっている時間を覚える。視点の距離は変えない。
    const still = Math.hypot(u.vel.x, u.vel.z) < 0.3 && !fight && !this.mounted;
    this.stillT = still ? (this.stillT || 0) + dt : 0;
    this.stillK = (this.stillK || 0) + ((this.stillT > 1.5 && !reduceMotion() ? 1 : 0) - (this.stillK || 0)) * Math.min(1, dt * 0.7);
    // 戦闘・停止・煙で自動的に寄せず、同じ距離を保つ。
    const base = this.cmdOpen || this.radial ? 7.5 : 4.0;
    // 一人称への寄り（0.3秒ほど。動きを減らす設定ならすぐ）
    // K353③（kaito 11/17「鉄砲を持った時は長押ししたら狙いを定めて撃てるように」）：込めた鉄砲を長押しで構えて 0.25 秒たつと、筒の後ろへ寄って照門でのぞく（一人称）。
    //   離して撃つと、放った後 0.5 秒で肩越しへ戻る。字も釦も足さない（構えの長押しと照門の絵だけ）
    const gunSight = this.weapon === 'gun' && this.u.alive && !this.overHold && ((this.aiming && this.gunLoaded && this.aimHoldT >= 0.25) || !!this.shot);
    if (gunSight) this.gunSightUntil = this.rt.t + 0.5;
    const gunView = gunSight || (this.weapon === 'gun' && this.gunSightUntil > this.rt.t);
    // 11/19 kaito「何この画角」（本能寺の御殿の廊下）：室内で壁・柱にカメラが寄せられ頭から〇・九m より近くなると、背と肩と柄が画面の下半分を塞いだ。
    //   その間だけ一人称の目へなめらかに移る（roomFp。下の室内の寄せで立て、空いたら戻す）。兜と胴は fpHide が描かず、手と武器だけ見せる
    const fpGoal = (this.fpWanted() || gunView || this.roomFp) && !this.overHold ? 1 : 0;
    this.gunViewK = (this.gunViewK || 0) + ((gunView ? 1 : 0) - (this.gunViewK || 0)) * Math.min(1, dt * 6);
    if (reduceMotion() || dt >= 0.5) this.fpK = fpGoal;
    else this.fpK += Math.sign(fpGoal - this.fpK) * Math.min(Math.abs(fpGoal - this.fpK), dt / 0.3);
    const e = this.fpK * this.fpK * (3 - 2 * this.fpK);
    // 体の側（humans.js）へ一人称の寄り具合を渡す（手と武器を目の下へ寄せ、柄を握らせる）
    u.fpk = u.alive ? e : 0;
    // 一人称の刀は本物の幅（約3cm）だと目の下で細い線にしか見えない（K055）＝本人の刀だけ幅と厚みを寄せ具合に応じて太らせる（長さは変えない）
    if (u.wpn && (u.wpnKind || u.lookWeapon) === 'sword') { const k = 1 + 0.9 * u.fpk; u.wpn.scale.set(1 + 0.6 * u.fpk, k, 1); }
    this.rt.world.fpView = e;
    // 一人称では足もとの間合いの輪を出さない（目の真下に大きな白い輪が映るので）
    if (e > 0.5) this.reachT = 0;
    // 走ると視野が少し広がる。一人称も設定の狭い視野を保つ
    // 火縄銃・弓で構えて狙う時は視野を狭める（一人称は照門をのぞく）
    // 打たれた瞬間は視野が一瞬すぼまる（fovKick。0.3秒ほどで戻る）
    this.fovKick = (this.fovKick || 0) * Math.exp(-dt * 7);
    // 馬上は速さにつれて視野がなめらかに広がる（速歩で少し、襲歩で大きく）。蹴り出した瞬間はもう一息広がる。動きを減らす設定では三割だけ
    const rideGoal = this.mounted ? Math.pow(Math.max(0, Math.min(1, (hsp - 2.5) / 9)), 1.4) * 11 + Math.max(0, Math.min(2.5, (this.surge || 0) * 0.6)) : 0;
    this.gallopK = (this.gallopK || 0) + (rideGoal * (reduceMotion() ? 0.3 : 1) - (this.gallopK || 0)) * Math.min(1, dt * 2.2);
    // 携帯の横では近い兵の姿を大きく保つ。兵数や当たり判定は変えない。
    const fieldFov = isTouch && VIEW.h <= 500 && !this.rt.def.town && !this.rt.def.dojo ? 43 : 50;   // やや望遠（写真のように奥が詰まって見える。奥の大軍の層が細い帯に縮まない）
    // K353③：鉄砲でのぞく間は広い一人称の視野にせず、少し望遠（狙う相手が大きく見える寄り）
    // kaito_now ①（11/19「室内でカメラの画角が揺れない」）：壁に寄せられて室内の一人称（roomFp）へ移るたび、一人称の広い視野（+22度）へ
    //   画角が四十八→七十二度と開き、空いて戻ると閉じた（廊下を歩くだけで画角が何度も息をした）。自分で選んだ一人称でない室内の一人称は、肩越しの画角のまま移る
    const roomWide = (this.roomFp || this.roomFpBlend) && !this.fpWanted() ? 0 : 1;
    const fovWant = Math.min(fieldFov, S.fov) + e * 2 + e * (this.mounted ? 12 : 22) * (1 - (this.gunViewK || 0)) * roomWide - (this.gunViewK || 0) * (K1553 ? 8 : K1301 ? 26 : 12);   // K1301：覗いた視野は寄せを深く（12→26 度狭く）。一人称は視野を広く（左右と少し後ろまで見える。kaito 11/3 BG）
    // 11/11 要件9：恐れが極まると視野が少し狭まる（四度まで・ゆっくり）。動きを減らす設定では半分。
    const dreadNarrow = u.alive ? Math.max(0, ((this.dread || 0) - 0.8) / 0.2) * (reduceMotion() ? 2 : 4) : 0;
    // 11/12 MB二（台帳 K025「馬の速さが感じられない」）：馬上の広がり（gallopK）と打たれた瞬間のすぼまり（fovKick）が計算だけされて視野に足されていなかった（player.js の分け直しで落ちた）
    this.fovWant = fovWant + (this.gallopK || 0) + (this.fovKick || 0) - dreadNarrow;
    if (Math.abs(camera.fov - this.fovWant) > 0.05) { camera.fov += (this.fovWant - camera.fov) * Math.min(1, dt * (Math.abs(this.fovKick) > 0.3 ? 18 : 4)); camera.updateProjectionMatrix(); }
    decisiveCameraApply(this.rt, camera);
    // 目の前の手と武器が切れないよう、一人称では手前の切り口を近づける
    // 三人称は手前 0.35m を切る（11/8 戸次川 九7：乱戦でカメラの真ん前を過ぎた兵の旗・馬の胴が、画面の半分を塞ぐ薄茶の板に見えた）
    const nearWant = e > 0.5 ? 0.05 : ((F12NEAR_Q || globalThis.__apx?.f12near) && !isTouch ? 0.25 : 0.35);   // 12/24 F12 ?f12near=1（パソコンだけ）は 0.25m
    if (camera.near !== nearWant) { camera.near = nearWant; camera.updateProjectionMatrix(); }
    // 開戦の引き
    if (this.introT > 0) this.introT -= dt;
    const pr = this.introT > 0 && !reduceMotion() ? Math.min(1, this.introT / 3.4) : 0;
    const pull = 0;   // 開戦の引きも動かさない（kaito 11/2 V）
    // 大事な場面では、その方へ視点を向ける
    // 操作していない時は一切動かさない（kaito 11/2 V）：場面の寄せ・見せ場の撮り・押し引きは全部止める
    this.cine = null; this.camShot = null; this.shotZoom = 0; this.camPush = null; this.camLean = null;
    if (this.cine && (this.lookIdle < 0.2 || this.aiming || this.lock || this.inCombatT > 0 && !this.cine.encounter)) this.cine = null;
    if (this.cine) {
      this.cine.t -= dt;
      const want = Math.atan2(this.cine.x - u.pos.x, this.cine.z - u.pos.z);
      this.yaw += angleDiff(this.yaw, want) * Math.min(1, dt * 3);
      // 高い所（天守の上など）を見せる時は、見上げる角度へも寄せる
      if (this.cine.up != null) {
        const W0 = this.rt.world, d = Math.max(4, Math.hypot(this.cine.x - u.pos.x, this.cine.z - u.pos.z));
        const lift = W0.heightAt(this.cine.x, this.cine.z) + this.cine.up - (u.pos.y + 1.6);
        this.pitch += (Math.max(-0.5, Math.min(0.55, Math.atan2(lift, d) + 0.12)) - this.pitch) * Math.min(1, dt * 3);
      }
      if (this.cine.t <= 0) this.cine = null;
    }
    // 行軍の間は少し引いて、斜め後ろから隊列の長さを見せる。勝った後は 3 秒かけてゆっくり上へ引き、旗の林と戦の跡を見せる
    const rt0 = this.rt;
    this.marchK = 0;   // 行軍・勝った後の引きは止める（T：距離が勝手に変わる）
    this.winK = 0;
    const wk = this.winK * this.winK * (3 - 2 * this.winK);
    // 高い所を見せる場面（cine.up）：少し引いて上げ、見上げる物を画面の真ん中へ入れる
    this.cineK = reduceMotion() ? 0 : (this.cineK || 0) + ((this.cine?.up ? 1 : 0) - (this.cineK || 0)) * Math.min(1, dt * 1.5);
    const defeat = rt0.over && (rt0.result?.down || rt0.tracker?.main === false);
    const defeatPull = defeat ? rt0.def.defeatCamPull || 0 : 0;
    const defeatLift = defeat ? rt0.def.defeatCamLift || 0 : 0;
    // 倒れた時も肩越しの向きと距離を保つ。地面へ視線を少し下げる。
    this.downK = !u.alive && !reduceMotion() ? Math.min(1, (this.downK || 0) + dt / 4) : 0;
    const dk = this.downK * this.downK * (3 - 2 * this.downK);
    // 大将の目：足軽 3m・組頭 6m・足軽大将 12m の高さへ上がり、少し引いて前の戦場を見下ろす
    const overH = this.G.rank >= 4 ? 12 : this.G.rank >= 2 ? 6 : 3;
    this.overK = (this.overK || 0) + ((this.overHold ? 1 : 0) - (this.overK || 0)) * Math.min(1, dt * (reduceMotion() ? 30 : 4));
    const ok = this.overK * this.overK * (3 - 2 * this.overK);
    // 視点の遠さの三段（V の短押し・「視点」の釦で回す）
    const range = S.camRange === 'near' ? -0.9 : S.camRange === 'far' ? 2.2 : 0;
    // 硝煙・土煙の中では少し寄る（先が見えない怖さ。煙が晴れれば戻る）
    const W0 = rt0.world, smoke = W0 ? Math.min(1, ((W0.haze && W0.haze.k) || 0) + ((W0.dustVeil && W0.dustVeil.k) || 0) * 0.5) : 0;
    this.smokeK = (this.smokeK || 0) + (smoke - (this.smokeK || 0)) * Math.min(1, dt * 0.8);
    // 騎乗して味方に囲まれている時（鹿垣の段など）は、馬の首・鞍で前が塞がらないよう、もう少し引く
    const mountCrowd = this.mounted ? Math.min(1.1, (this.crowd || 0) / 6) : 0;
    // 11/8 critic60 桶狭間（九7）：馬上で混み合うと距離が縮み、カメラが馬の頭の真後ろへ来て画面の下半分が馬の頭で埋まった。馬上は四・二歩より近づけない
    const dist = Math.max(this.mounted ? 4.2 : 2.2, (base + this.zoom + range + (this.mounted ? 2.8 - rc * 6.4 + mountCrowd * 1.4 : 0)) * 1) + pull * 7 + this.marchK * 0.8 * (1 - rc * 0.85) + wk * 9 + this.cineK * 7 + ok * overH * 0.7 + ((rt0.holdPct || 0) > 0 ? 1.5 : 0) + ((rt0.def && rt0.def.camPull) || 0) + defeatPull;   // 戦ごとの引き（塀・暗い林で前が塞がる戦。B099・B112）   // 長押し（首取りなど）の間は少し引いて周りを見せる
    // 天守・櫓・御殿の中（naka.js）：狭い部屋なので肩越しに寄る
    const inRoom = !!NAKA.cur;
    // 横持ちでも近くの相手がいる間は少し寄せ、本人と敵の姿を読み取りやすくする。
    const closeEnemy = rt0.hud.approachGuideEnemy || rt0.hud.attackGuideEnemy || rt0.hud.defendEnemy || this.lock;
    const closeBattle = this.inCombatT > 0 || closeEnemy?.alive &&
      Math.hypot(closeEnemy.pos.x - u.pos.x, closeEnemy.pos.z - u.pos.z) < 14;
    const landscapePull = !inRoom && !this.aiming && !rt0.def.town && !rt0.def.dojo && VIEW.h <= 500 && VIEW.w > VIEW.h ? 1.2 : 0;
    const fieldDistance = (this.mounted ? 7 : 4.4) + landscapePull;
    // 護衛中は二人の間を見る。肩越しの距離上限で守る人が切れないよう、
    // 視野に収まる距離までだけ引く。兵の位置や当たり判定は変えない。
    const guardK = this.guardFrameK || 0;
    if (guardPerson?.alive && guardK > .001) {
      target.x += (guardPerson.pos.x - u.pos.x) * .4 * guardK;
      target.z += (guardPerson.pos.z - u.pos.z) * .4 * guardK;
    }
    const guardPull = guardFrame ? Math.min(12, 4.8 + guardDistance * .65) : 0;
    const routeNear = routeFrame && (this.rt.def.routeDestinationSight || this.rt.def.singlePassageArrow || route?.marker?.entrance && Math.hypot(route.pos.x - u.pos.x, route.pos.z - u.pos.z) < 8);
    const desiredDist = Math.max(dist, dist + (fieldDistance - dist) * viewK, guardPull);
    // 肩越しの本人を大きく保つ。馬上は首と鞍を越す距離を残す。
    // 遠さの設定と戦ごとの引きを、肩越しの上限にも反映する。
    // 壁・柱の検査はこの後で行い、狭い所を突き抜けない。
    const footLimit = S.camRange === 'near' ? 4.2 : S.camRange === 'far' ? 5.2 : 4.8;
    // 桶狭間・森部の横持ちは本人を引き離さず、生成りの袖と武器の動きを見せる。
    const selfLandscapePull = landscapeFrame ? (rt0.def.missionStyle === 'raid' || rt0.def.missionStyle === 'ford') && !this.mounted ? 0 : 1.2 : 0;
    const distR = selfFrame ? Math.max(2.2, (this.mounted ? 6 : S.camRange === 'near' ? 3.8 : S.camRange === 'far' ? 4.8 : 4.4) + this.zoom + selfLandscapePull + (rt0.def.camPull || 0)) : Math.min(desiredDist + (routeNear ? 0 : landscapePull), Math.max(this.mounted ? 6 : footLimit, guardPull) + landscapePull);
    this.camDist = this.camDist ? this.camDist + (distR - this.camDist) * Math.min(1, dt * (inRoom ? 5 : 3)) : distR;
    this.sideK = 0.85;   // 肩越しの横の寄りも固定（T）
    // 狭い所（門・塀の内）：肩の側が壁に近ければ、空いている逆の肩へカメラだけ回す（決めた肩の設定は変えない）
    this.wallT = (this.wallT || 0) - dt;
    if (this.wallT <= 0) {
      this.wallT = 0.3;
      // 肩の側の壁を、自分の脇（1.3m）だけでなく、カメラのいる斜め後ろ（2.6m 横・後ろへ半分）まで見る（建物がカメラの横で画面をふさがないように）
      const probe = (sg) => {
        const q = _cQ.copy(target).addScaledVector(right, 1.3 * sg);
        if (this.camBlockHit(target, q) !== null) return true;
        q.copy(target).addScaledVector(right, 2.6 * sg).addScaledVector(dir, -this.camDist * 0.5); q.y = target.y;
        return this.camBlockHit(target, q) !== null;
      };
      this.wallFlip = probe(this.shoulder) && !probe(-this.shoulder) ? -1 : 1;
    }
    this.shK = (this.shK ?? 1) + ((this.wallFlip || 1) - (this.shK ?? 1)) * Math.min(1, dt * 4);
    const side = (this.sideK * this.shoulder + rc * (VIEW.h < 500 ? 0.2 : 0.6) * this.shoulder + pull * 4 * this.shoulder) * this.shK;
    const want = _cW.copy(target).addScaledVector(dir, -this.camDist).addScaledVector(right, side);
    // 組を率いているときは少し高い位置から見下ろす（部下で視界が塞がらないように）
    // 味方に囲まれて密集しているときは、少し高くから見る
    this.crowdT = (this.crowdT || 0) - dt;
    if (this.crowdT <= 0) { this.crowdT = 0.3; this.crowd = 0; this.rt.army.forNear(u.pos.x, u.pos.z, 4, countCameraAlly, this); }
    // 持ち上げは小さく（見下ろしの絵にしない。前の味方は allyFade で透かす）。馬上は馬の首を越えて前が見える高さに
    // 騎乗中は囲まれるほど、さらに高く引く（自分の馬のたてがみ・鞍で前が塞がらないように）
    this.crowdLift = 0;
    want.y += landscapePull * .4 + (this.rt.squad.length ? 0.35 : 0.15) - pull * 0.7 + this.crowdLift + (this.mounted ? 1.9 - rc * 0.9 : 0) + viewK * 0.25 + this.marchK * 1.0 * (1 - rc * 0.85) + wk * 6 + this.cineK * 1.2 + ok * overH + (this.rt.def.camLift || 0) + defeatLift;
    // 横持ちでは味方の肩越しへ上げ、視線も上げて前方の敵を残す。
    if (landscapeFrame && !this.mounted) want.y = Math.max(want.y, u.pos.y + 2.6 - (V1218 ? Math.max(0, viewPitch) * 4.5 : 0));   // 目の高さに近い低めの肩越し（見上げる時は低く・12/18）
    // 廊下では野戦用の持ち上げで鴨居や白壁を正面に映さない。
    if (routeNear || closeFightFrame) want.y = Math.min(want.y, u.pos.y + 1.8);
    let terrainBlocked = !inRoom && terrainCameraClamp(this.rt.world, target, want, this.rt.def.terrainCameraLift !== false);
    if (inRoom) want.y = Math.max(want.y, u.pos.y + 0.5);
    // 門・櫓の下（頭の上 4m 内に梁や渡櫓がある所）では、後ろの目を肩の高さへ下げる。渡櫓の床や櫓の上の兵の脚で画面の上が塞がらないように（11/5 佐和山・11/6 伏見）
    this.roofT = (this.roofT || 0) - dt;
    if (this.roofT <= 0 && !inRoom) {
      this.roofT = 0.25;
      const head = _cLow.set(u.pos.x, u.pos.y + 1.7, u.pos.z), up = _cQ.set(u.pos.x, u.pos.y + 5.7, u.pos.z);
      this.underRoof = (this.rt.world.cameraBlockFraction?.(head, up) ?? null) !== null;
    }
    if (this.underRoof && !inRoom && !this.mounted) want.y = Math.min(want.y, u.pos.y + 1.5);
    // 建物・柵・櫓がカメラと自分の間にあれば、その手前まで寄せる
    // 足場・櫓のような格子の物は、真ん中の一本の線だけだと隙間を抜けてしまうので、カメラの四隅寄りにも線を引いて一番手前で止める（隅は 3 コマに一度）
    // 腰より低い柵・横木・石垣の縁は当たりにしない（細い物で寄ったり離れたりしない）。部屋の中は全部を当たりにする
    this.camLowY = inRoom ? null : u.pos.y + 1.15;
    // 三人称の即時判定は最後の位置に一本残す。ここは建物の箱と接触済みの面で寄せる。
    let hit = this.camBlockHit(target, want, e >= .5);
    const movedView = Math.abs(angleDiff(this.camCornYaw ?? this.yaw, this.yaw)) > 0.12 || Math.abs((this.camCornPitch ?? this.pitch) - this.pitch) > 0.12;
    this.camCornT = movedView ? 0 : ((this.camCornT || 0) + 1) % 3;
    if (this.camCornT === 0) {
      let hc = null;
      for (const [a, b] of CORNERS) {
        const q = _cQ.copy(want).addScaledVector(right, a).addScaledVector(_cUP, b);
        const h2 = this.camBlockHit(target, q);
        if (h2 !== null && (hc === null || h2 < hc)) hc = h2;
      }
      this.camCornHit = hc; this.camCornYaw = this.yaw; this.camCornPitch = this.pitch;
    }
    if (this.camCornHit != null && (hit === null || this.camCornHit < hit)) hit = this.camCornHit;
    // 柵の内でも前が見えるよう、寄せすぎず（自分の頭と重ならない）、寄せた分だけ高さも肩の辺りへ下げる
    // 壁がとても近い時（陣幕の内など）は 0.3 の床に負けて壁の向こうへ突き抜けないよう、hit 自体を超えない範囲に留める
    // 戸口の鴨居など頭上の梁で本人の位置まで寄る時は、目の高さを下げた視点を先に試す（戸口の中で白壁しか映らず本人が消えていた。10/20）。
    if (hit !== null && hit < 0.45 && this.fpK < 0.5) {
      const low = _cLow.copy(want); low.y = Math.min(want.y, target.y + 0.1);
      const h2 = this.camBlockHit(target, low);
      if (h2 === null || h2 > hit + 0.3) { want.copy(low); hit = h2; }
    }
    let occRaw = hit !== null ? Math.max(0, Math.min(hit, hit - 0.02, Math.max(0.3, hit - 0.06))) : 1;
    // 木の幹：カメラと自分の間に幹があれば、その手前まで寄せる（近くの幹は 0.5 秒おきに拾い直す）
    {
      const W = this.rt.world;
      this.trunkT = (this.trunkT || 0) - dt;
      if (this.trunkT <= 0) {
        this.trunkT = 0.5;
        const pts = W && W.treePoints, list = this.trunks || (this.trunks = []); list.length = 0;
        if (pts) for (const q of pts) if (Math.abs(q[0] - u.pos.x) < 16 && Math.abs(q[1] - u.pos.z) < 16) list.push(q);
        this.trunks = list;
      }
      if (this.trunks && this.trunks.length) {
        const ax = target.x, az = target.z, bx = want.x - ax, bz = want.z - az, L2 = bx * bx + bz * bz;
        if (L2 > 0.01) {
          const L = Math.sqrt(L2);
          let tMin = 1;
          for (const q of this.trunks) {
            const t = ((q[0] - ax) * bx + (q[1] - az) * bz) / L2;
            if (t <= 0.02 || t > 1.08) continue;
            const cx = ax + bx * Math.min(1, t) - q[0], cz = az + bz * Math.min(1, t) - q[1];
            if (cx * cx + cz * cz < 0.95 * 0.95) tMin = Math.min(tMin, t - 1.0 / L);
          }
          if (tMin < 1) occRaw = Math.min(occRaw, Math.max(0.15, tMin));
        }
      }
    }
    // 当たりの距離をなめらかに：寄る時は速く（一瞬だけの当たりは無視）、戻る時はゆっくり。
    // 当たりの出入りが続いても毎コマ近づいたり離れたりして震えない（テストプレイ 10/23「柵・家でアングルが乱れる」）
    if (this.occK == null || dt >= 0.5) { this.occK = occRaw; this.occInT = 0; }
    // 11/19 kaito_now 1：室内では当たりの寄せを毎コマそのまま使い、柱・梁の出入りで一・二m 跳んでいた。寄る時は〇・一五秒ほど、戻る時はゆっくり（外壁と間仕切りは nakaCamClamp が毎コマ守る）
    else if (inRoom) { this.occInT = 0; this.occK += (occRaw - this.occK) * Math.min(1, dt * (occRaw < this.occK ? 12 : 1.5)); }
    else if (occRaw < this.occK - 0.005) {
      this.occInT = (this.occInT || 0) + dt;
      if (this.occInT > 0.07 || occRaw < 0.35) this.occK += (occRaw - this.occK) * Math.min(1, dt * 16);
    } else {
      this.occInT = Math.max(0, (this.occInT || 0) - dt * 0.35);
      if (this.occInT <= 0) this.occK = Math.min(occRaw, this.occK + dt * 0.45);
    }
    if (this.occK < 0.999) { const k = this.occK, y0 = want.y; want.lerpVectors(target, want, k); want.y = Math.min(want.y, y0 - (1 - k) * 0.5); }
    // 地面の高さで跳ねない：カメラの高さは上りは速く、下りはゆっくり追う
    if (!inRoom) {
      if (this.camWY == null || Math.abs(want.y - this.camWY) > 4 || dt >= 0.5) this.camWY = want.y;
      else this.camWY += (want.y - this.camWY) * Math.min(1, dt * (want.y > this.camWY ? 12 : 4));
      want.y = this.camWY;
    }
    if (inRoom) (this.roomFree || (this.roomFree = new THREE.Vector3())).copy(want);   // 室内の先読み（下）に、壁で止める前の行き先を残す
    if (inRoom) nakaCamClamp(want, this.fpK < 0.5);   // 部屋の壁・天井に埋もれない
    if (!this.camInit) { this.camPos.copy(want); this.camInit = true; }
    // 速い移動ほど追従を早め、曲がる時に視点だけ置き去りにしない。
    // 11/9 kaito（遊んだ声 9）：A・D で横へずれる時のガクガク。横の動きが主な間は追従をゆるめ、一コマごとの歩みの粗さを均す（横の割合はなめらかに変える）
    const sp2 = Math.hypot(u.vel.x, u.vel.z), lat = sp2 > .5 && !this.mounted ? Math.min(1, Math.abs(u.vel.x * right.x + u.vel.z * right.z) / sp2) : 0;
    this.latK = (this.latK || 0) + (lat - (this.latK || 0)) * Math.min(1, dt * 6);
    const lagK = (this.mounted && Math.abs(this.hspd || 0) > 6 ? 18 : running ? 20 : 22) - 9 * this.latK;
    this.camPos.lerp(want, 1 - Math.exp(-dt * lagK));
    if (!inRoom && this.fpK < 0.5 && this.rt.def.nearAllySolidBody !== false && this.rt.def.nearAllyCameraAvoid !== false) {
      // 人が出入りしても視点が跳ねないよう、避けた分はなめらかに足す（揺れの元。kaito 11/3 BG 5）
      const bx = this.camPos.x, by = this.camPos.y, bz = this.camPos.z;
      avoidCameraBodies(this.rt.army.units, u, target, this.camPos);
      const ad = this.avoidD || (this.avoidD = { x: 0, y: 0, z: 0 }), ak = dt >= 0.5 ? 1 : Math.min(1, dt * (this.camPos.x !== bx || this.camPos.z !== bz ? 14 : 5));
      ad.x += (this.camPos.x - bx - ad.x) * ak; ad.y += (this.camPos.y - by - ad.y) * ak; ad.z += (this.camPos.z - bz - ad.z) * ak;
      this.camPos.set(bx + ad.x, by + ad.y, bz + ad.z);
    }
    if (inRoom) nakaCamClamp(this.camPos, this.fpK < 0.5);
    // 壁へ深くめり込んだ時だけ、その場で手前へ（浅い当たりは上のなめらかな寄せに任せ、毎コマ跳ねさせない）
    { const h = this.camBlockHit(target, this.camPos); if (h !== null && (inRoom || h < Math.min(0.97, this.occK * 0.9))) this.camPos.lerpVectors(target, this.camPos, Math.max(0, h - 0.03)); }
    this.camLowY = null;
    // 追従の遅れで、曲がり角の斜面や高い地面へ戻らないよう、そのコマの位置も直す。
    if (!inRoom && terrainCameraClamp(this.rt.world, target, this.camPos)) terrainBlocked = true;
    let look = _cLk.copy(target).addScaledVector(dir, 12 + ok * overH * 1.5).addScaledVector(right, side);
    // 開戦の引き：膝ほどの低い所から、向こうに構える敵の群れの方を見る（両軍が向き合う絵）。終われば自分の向きへ戻る
    if (pull > 0.01) {
      if (!this.introFoe) {
        let sx = 0, sz = 0, n = 0;
        for (const o of this.rt.army.units) if (o.alive && o.team !== u.team && !o.isStruct) { const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < 260) { sx += o.pos.x; sz += o.pos.z; n++; } }
        this.introFoe = n ? { x: sx / n, z: sz / n } : { x: u.pos.x + dir.x * 60, z: u.pos.z + dir.z * 60 };
      }
      const F = this.introFoe, W = this.rt.world;
      look.lerp(_cTmp.set(F.x, W.heightAt(F.x, F.z) + 2.5, F.z), pull * 0.5);
    } else this.introFoe = null;
    if (dk > 0) look.lerp(_cTmp.set(u.pos.x, u.pos.y + 0.3, u.pos.z), dk * 0.35);
    // 狙い定めた時は、自分と相手の間を見る（二人が画面の左右に収まる対峙の構図）
    this.lockK = (this.lockK || 0) + ((this.lock && this.lock.alive ? 1 : 0) - (this.lockK || 0)) * Math.min(1, dt * 3);
    if (this.lockK > 0.01 && this.lock) {
      const L = this.lock.pos, mid = _cTmp.set((u.pos.x + L.x) / 2, (u.pos.y + L.y) / 2 + 1.3 * bodySc, (u.pos.z + L.z) / 2);
      look.lerp(mid, 0.4 * this.lockK);
    }
    // 坂：上り坂では目線を少し上げ、下り坂では下げる（地面で画面の半分が塞がらないように）
    {
      const W = this.rt.world, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      const sl = inRoom ? 0 : (groundAt(W, u.pos.x + fx * 8, u.pos.z + fz * 8, u.pos.y) - u.pos.y) / 8;
      this.slopeK = inRoom ? 0 : (this.slopeK || 0) + (Math.max(-0.5, Math.min(0.5, sl)) - (this.slopeK || 0)) * Math.min(1, dt * 2);
      look.y += this.slopeK * 12 * 0.6;
    }
    camera.position.copy(this.camPos);
    if (inRoom) nakaCamClamp(camera.position, this.fpK < 0.5);
    if (this.camPush && this.camPush.t > 0) {
      this.camPush.t -= dt;
      const f = Math.max(0, this.camPush.t / 0.18);
      camera.position.x += this.camPush.x * f; camera.position.z += this.camPush.z * f;
    }
    if (this.camLean) {
      const L = this.camLean; L.t += dt;
      const q = L.t / L.dur;
      if (q >= 1) this.camLean = null;
      else { const f = q < 0.2 ? q / 0.2 : 1 - (q - 0.2) / 0.8, m = L.k * f * f * (1 - this.fpK * 0.7); camera.position.x += L.x * m; camera.position.z += L.z * m; }
    }
    // 室内の一人称（roomFp）へ移る間と戻る間は、下の室内の寄せ（e<0.5 の時だけ掛かる）が切れ替わる一コマに一・四m 跳んでいた。
    //   肩越しの所を、最後に室内の寄せで決めた距離（roomOff）より遠くへ置かずに目と混ぜる
    if (this.roomFp) this.roomFpBlend = true; else if (e <= 0) this.roomFpBlend = false;
    if (this.roomFpBlend && inRoom && e > 0 && this.roomOff) {
      const L = camera.position.distanceTo(target), r = Math.min(L, this.roomOff.length());
      if (L > 0.01) camera.position.sub(target).multiplyScalar(r / L).add(target);
    }
    if (e > 0) {
      const eye = this.eyePos(dt, dir);
      camera.position.lerp(eye, e);
      // 構えた時は目線を少し落とし、手元の構えが見えるように
      this.guardDip = (this.guardDip || 0) + ((this.guard ? 0.2 : 0) - (this.guardDip || 0)) * Math.min(1, dt * 14);
      _cTmp.copy(eye).addScaledVector(dir, 12); _cTmp.y -= 12 * this.guardDip;
      look.lerp(_cTmp, e);
    }
    // 三人称の歩み：走ると肩越しのカメラも足の運びに合わせて小さく上下・左右に揺れる（手持ちの撮影のように）
    // 馬上は鞍の弾み（駆けるほど大きく、蹄の拍子で）。画面の揺れを切った時・動きを減らす時は揺らさない
    // 歩きの揺れは S.shakeWalk で別に切れる（無ければ S.shake に従う）
    const calm = true;   // 歩き・鞍でカメラを揺らさない（T）
    const sp = Math.hypot(u.vel.x, u.vel.z);
    // 動きを減らす時は、鞍の揺れも止める。
    const rideK = 0;
    let gaitRoll = 0;
    if (this.mounted && rideK > 0 && e < 0.5) {
      // 歩き方ごとの鞍の動き（拍子は rideMove の gaitPh＝一完歩で 1）：
      // 並足＝四拍でゆったり左右に揺れる・速歩＝二拍で上下に弾む・駆歩＝三拍の揺り木馬（前後に大きく揺れる）・襲歩＝速く低く、細かく突き上げる
      const k3 = (1 - e * 2) * rideK * 0.6, hs = Math.abs(this.hspd || 0), ph = (this.gaitPh || 0) * Math.PI * 2;
      const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const wWalk = sm(0.2, 0.9, hs) * (1 - sm(2, 3.2, hs)), wTrot = sm(2, 3.2, hs) * (1 - sm(5.8, 7.2, hs));
      const wCant = sm(5.8, 7.2, hs) * (1 - sm(9.2, 10.4, hs)), wGal = sm(9.2, 10.4, hs);
      const sn = Math.sin(ph), ab = Math.abs(sn) - 0.64;
      const yy = (wWalk * Math.sin(ph * 2) * 0.014 + wTrot * Math.abs(Math.sin(ph * 2)) * 0.1 - wTrot * 0.064 + wCant * sn * 0.075 + wGal * (ab * 0.07 + Math.sin(ph * 4) * 0.01)) * k3;
      const pitchY = (wWalk * Math.sin(ph * 2 + 1) * 0.03 + wTrot * Math.sin(ph * 4) * 0.035 + wCant * Math.sin(ph + 1.3) * 0.22 + wGal * Math.sin(ph * 2 + 0.8) * 0.09) * k3;
      const sway = (wWalk * sn * 0.04 + wTrot * sn * 0.012 + wCant * sn * 0.022 + wGal * sn * 0.014) * k3;
      camera.position.y += yy; look.y += yy * 0.4 + pitchY;
      camera.position.addScaledVector(right, sway); look.addScaledVector(right, sway * 0.3);
      gaitRoll = (wWalk * sn * 0.01 + wTrot * Math.sin(ph * 2) * 0.004 + wCant * Math.sin(ph + 0.5) * 0.014 + wGal * sn * 0.007) * k3;
      // 襲歩では乗り手が鐙に立って身を低くする：カメラも少し低く、前へ詰める
      const fxz = Math.hypot(look.x - camera.position.x, look.z - camera.position.z) || 1;
      const fx = (look.x - camera.position.x) / fxz, fz = (look.z - camera.position.z) / fxz;
      camera.position.y -= wGal * 0.18 * (1 - e * 2);
      // 溜めと前のめり：蹴り出すと体が後ろに残り（カメラが遅れて引かれ、目線は前へ伏せる）、手綱を引くと体が前へ投げ出される（カメラが前へ突っ込み、下を向いて戻る）
      const sg = Math.max(-1.6, Math.min(1, (this.surge || 0) / 5)) * k3;
      if (sg > 0) { camera.position.x -= fx * sg * 0.45; camera.position.z -= fz * sg * 0.45; look.y -= sg * 0.35; }
      else if (sg < 0) { camera.position.x -= fx * sg * 0.5; camera.position.z -= fz * sg * 0.5; camera.position.y += sg * 0.12; look.y += sg * 0.6; }
    }
    if (!calm && e < 0.5) {
      const k3 = 1 - e * 2;
      if (this.mounted) {
        // 馬上は上（rideK）で揺らす
      } else if (sp > 0.6) {
        this.gaitT = (this.gaitT || 0) + dt * (sp > 5 ? 10.5 : 7.5);
        const a = Math.min(1, sp / 6) * (sp > 5 ? 0.026 : 0.012) * k3;
        camera.position.y += Math.sin(this.gaitT * 2) * a;
        camera.position.addScaledVector(right, Math.sin(this.gaitT) * a * 0.8);
      }
    }
    // 揺れ：毎フレームのでたらめな跳びではなく、なめらかな揺れ（重なった波）で、強いほど速く・大きく。少し傾きも入る
    // 倒れた後は揺らさない（揺れ・首の振られ・押しを止め、静かに上へ離れるだけ）
    if (!u.alive || reduceMotion() || !S.shake) { this.shake = 0; this.camPush = null; this.neckV = null; }
    this.shakeT = (this.shakeT || 0) + dt * (14 + this.shake * 30);
    let roll = 0;
    if (this.shake > 0.001) {
      const s = this.shake * (0.22 + this.shake * 0.3) * (1 - 0.5 * e);
      const t = this.shakeT;
      const n = (a, b) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 2.13 + b * 1.7) * 0.4;
      camera.position.addScaledVector(right, n(1.0, 0.3) * s);
      camera.position.y += n(1.27, 2.1) * s;
      look.addScaledVector(right, n(0.83, 4.2) * s * 0.6);
      look.y += n(1.53, 0.9) * s * 0.5;
      roll = n(0.71, 5.3) * s * 0.45;
    }
    // 打たれた時の首の振られ：打たれた方から外へ、顔が弾かれて戻る（一人称で強く。動きを減らす設定・揺れを切った時は出ない）
    if (this.camPush && this.camPush !== this.neckSeen) {
      this.neckSeen = this.camPush;
      if (!reduceMotion() && S.shake) {
        const pl = Math.hypot(this.camPush.x, this.camPush.z) || 1;
        const sd = (this.camPush.x * right.x + this.camPush.z * right.z) / pl;
        this.neckV = { y: sd * 0.9, p: 0.5, r: -sd * 0.7 };
      }
    }
    if (this.neckV) {
      const nv = this.neckV, k = Math.exp(-dt * 10);
      this.neck = this.neck || { y: 0, p: 0, r: 0 };
      // ばねで弾んで戻る
      for (const a of ['y', 'p', 'r']) { this.neck[a] += nv[a] * dt; nv[a] = nv[a] * k - this.neck[a] * dt * 90; this.neck[a] *= Math.exp(-dt * 6); }
      const sc = 0.5 + 0.5 * e, NK = this.neck;
      look.addScaledVector(right, NK.y * 12 * sc); look.y += NK.p * 6 * sc; roll += NK.r * sc;
      if (Math.abs(NK.y) + Math.abs(NK.p) + Math.abs(nv.y) + Math.abs(nv.p) < 1e-4) this.neckV = null;
    }
    // 11/11 要件9：恐れ（中から）で手がかすかに震え、目線が細かく揺れる。揺れを切った時・動きを減らす設定では出さない
    const dreadK = u.alive && S.shake && !reduceMotion() ? Math.max(0, ((this.dread || 0) - 0.35) / 0.65) : 0;
    if (dreadK > 0) {
      const t = this.shakeT * 0.35, a = dreadK * 0.03;
      look.addScaledVector(right, (Math.sin(t * 1.9) * 0.6 + Math.sin(t * 4.3 + 1) * 0.4) * a);
      look.y += (Math.sin(t * 2.3 + 2) * 0.6 + Math.sin(t * 5.1) * 0.4) * a * 0.7;
    }
    // 騎馬に倒された：視点が地面近くまで沈み、起き上がるにつれて戻る（動きを減らす設定では沈みを浅く）
    if (this.knockT > 0 && !this.mounted) {
      const k = Math.min(1, this.knockT / 0.5) * (reduceMotion() ? 0.35 : 1);
      camera.position.y -= 0.9 * k; look.y -= 0.7 * k; roll += 0.12 * k;
    }
    // 見せ場の一枚（camShot。火縄の this.shot とは別）：低い所から見上げる数秒の絵。終われば元の視点へなめらかに戻る
    if (this.camShot && (this.aiming || this.lock || this.inCombatT > 0 || this.lookIdle < 0.2)) { this.camShot = null; this.shotZoom = 0; }
    if (this.camShot) {
      const sh = this.camShot;
      sh.t += dt;
      const W = this.rt.world, k = reduceMotion() ? 0 : Math.min(1, sh.t / 0.4, (sh.dur - sh.t) / 0.6);
      this.shotZoom = (sh.zoom || 0) * (k > 0 ? k : 0);
      if (sh.t >= sh.dur) { this.camShot = null; this.shotZoom = 0; }
      else if (k > 0) {
        const kk = k * k * (3 - 2 * k);
        const fx = typeof sh.from === 'function' ? sh.from() : sh.from, at = typeof sh.at === 'function' ? sh.at() : sh.at;
        // 撮る所はゆっくり横へ動く（手持ちで回り込むように）
        const drift = sh.t * (sh.drift || 0.6);
        const px = fx.x + Math.cos(sh.ang || 0) * drift, pz = fx.z + Math.sin(sh.ang || 0) * drift;
        camera.position.lerp(_cTmp.set(px, W.heightAt(px, pz) + (sh.h ?? 0.8), pz), kk);
        look.lerp(_cTmp.set(at.x, W.heightAt(at.x, at.z) + (sh.lookH ?? 2.2), at.z), kk);
      }
    }
    // 近くを騎馬の群れが駆けると、地の震えで視点が細かく震える（揺れを切った時・動きを減らす設定では出さない）
    const rumbleOn = u.alive && S.shake && !reduceMotion();
    const cr = rumbleOn ? (this.cavShake || 0) : 0;
    this.rumbleK = rumbleOn ? (this.rumbleK || 0) + (cr - (this.rumbleK || 0)) * Math.min(1, dt * 5) : 0;
    if (this.rumbleK > 0.02) {
      const t = this.shakeT * 1.7, a = this.rumbleK * 0.022 * bajouRumble(this);   // 12/30 馬上の一人称は地の震えを二割に（?bajou=1）
      camera.position.y += (Math.sin(t * 2.3) * Math.sin(t * 1.37 + 1)) * a;
      look.y += Math.sin(t * 1.9 + 2) * a * 0.5;
    }
    // 開戦の引き・揺れ・見せ場を足した後にも地形を調べる。一人称と室内は従来の目線を使う。
    if (!inRoom && e < 0.5 && terrainCameraClamp(this.rt.world, target, camera.position)) terrainBlocked = true;
    // 横の切岸・崖：カメラの真横 1m 内の山肌が目の高さより上なら、体の方へ寄せて少し上げる（山肌の絵が画面いっぱいに伸びない）
    if (!inRoom && e < 0.5 && !terrainSideClear(this.rt.world, camera.position.x, camera.position.y, camera.position.z)) {
      const P = camera.position, x0 = P.x, y0 = P.y, z0 = P.z;
      for (let k = 1; k <= 5; k++) {
        const f = k / 5;
        P.set(x0 + (target.x - x0) * f * 0.85, y0 + f * 1.1, z0 + (target.z - z0) * f * 0.85);
        if (terrainSideClear(this.rt.world, P.x, P.y, P.z)) break;
      }
      terrainBlocked = true;
    }
    // 急な切岸で持ち上げ続けて、頭の上の高い所から見下ろさない。高すぎる時は体の方へ寄せる（肩越しの近い目線）
    if (!inRoom && e < 0.5 && !this.mounted && camera.position.y > target.y + 3.6) {
      const P = camera.position;
      for (let k = 0; k < 8 && P.y > target.y + 3.6; k++) P.lerp(target, 0.22);
      P.y = Math.max(P.y, this.rt.world.heightAt(P.x, P.z) + 0.65);
      terrainBlocked = true;
    }
    // 地形補正・演出の後も壁の手前へ収める。開戦の引きや室内でも黒い壁を映さない。
    if (e < 0.5) {
      if (inRoom) nakaCamClamp(camera.position, this.fpK < 0.5);
      let h = this.camBlockHit(target, camera.position);
      // 揺れ・地形補正の後の四隅も、近くの柵がある時に拾う。
      // 中央の線だけが格子の隙間を通っても、画面の端を横木へ入れない。
      if (this.blockers?.length) for (const [a, b] of CORNERS) {
        const q = _cQ.copy(camera.position).addScaledVector(right, a).addScaledVector(_cUP, b);
        const corner = this.camBlockHit(target, q);
        if (corner !== null && (h === null || corner < h)) h = corner;
      }
      // 11/8 critic60（八王子・高遠・有岡 九7・BG11）：手すり・門柱・櫓の柱にめり込み、目の前が板と柱でふさがった。壁の手前四十五糎で止める（前は二十五糎）
      if (h !== null) camera.position.lerpVectors(target, camera.position, Math.max(0, h - 0.45 / Math.max(0.25, target.distanceTo(camera.position))));
      // 目の前（1.1m）に石垣・崖・壁が迫る時は、自分の線上でなくても、体の方へ寄せて少し上げる（画面が壁で埋まらない）
      this.camFrontClear(target, camera.position, look, inRoom);
    }
    this.rt.def.clampCamera?.(this.rt, camera.position);
    if (inRoom) nakaCamClamp(camera.position, this.fpK < 0.5); // 揺れや戦ごとの補正の後も室内の高さを守る。
    // 戦ごとの補正で石垣を避けて寄せた後も、斜面の中へ戻さない。
    let roomEase = false;   // 室内でカメラの寄せをなめらかにしたコマ（下の最後の壁の当たりで一コマに寄せ戻さない）
    if (!inRoom && e < 0.5) {
      const moved = terrainCameraClamp(this.rt.world, target, camera.position);
      if (moved) terrainBlocked = true;
      // 位置が変わった時だけ壁を測り直し、普段の線判定を増やさない。
      if (moved || this.rt.def.clampCamera) {
        const h = this.camBlockHit(target, camera.position);
        if (h !== null) camera.position.lerpVectors(target, camera.position, Math.max(0, h - 0.25 / Math.max(0.25, target.distanceTo(camera.position))));
      }
      camera.position.y = Math.max(camera.position.y, cameraGroundAt(this.rt.world, camera.position.x, camera.position.z) + 0.65);
      // 11/18 K168 クラウド kaito2（iMac n-hetsugi の渡し：志賀の町口・大滝寺の外堂でカメラが壁の中に入り画面が板だけ）：
      //   描かずの数えで稲葉山の町家 300秒に57回・有岡23回・志賀4回、カメラが家の足もとの当たり（army.solids の四角）の内にいた。
      //   壁の当たり（meshes の線）が戸口や軒の隙を通った時も、家の四角の内（屋根の高さまで）ならその外まで体の方へ寄せる
      if (this.camClampSolid(camera.position)) terrainBlocked = true;
      // 坂・建物のそばで、壁や斜面の寄せが一コマごとに付いたり外れたりして揺れない（11/2 Lancers「カメラが揺れる」）：
      //   寄る時はすぐ、離れる時はゆっくり戻す。体へ近い点は壁の手前なので、戻りを遅らせても埋もれない。
      const d = camera.position.distanceTo(target);
      if (this.camHoldD == null || dt >= 0.5 || this.cine || this.camShot || Math.abs(d - this.camHoldD) > 6) this.camHoldD = d;
      else if (d <= this.camHoldD) this.camHoldD = d;
      else {
        this.camHoldD += (d - this.camHoldD) * Math.min(1, dt * 3.5);
        camera.position.lerpVectors(target, camera.position, this.camHoldD / d);
        camera.position.y = Math.max(camera.position.y, cameraGroundAt(this.rt.world, camera.position.x, camera.position.z) + 0.65);
      }
    } else if (inRoom && e < 0.5) {
      // 11/17 kaito（K352）「建物の中に入ると見え方がグラグラする」「一人称で急に胸が」：室内では壁と柱の寄せに揺れ止めが無く、
      //   柱を過ぎるたびにカメラが体の中（〇・〇二m）まで飛び込んですぐ戻っていた。体に入るほど寄る時は頭の上へ逃がし、離れる時はゆっくり戻す
      let d = camera.position.distanceTo(target);
      roomEase = false;
      // 11/19 kaito_now 1（クラウドす）：描かずの数えで、本能寺の宿坊を歩いて回ると十二秒に七〜二十四回、柱を過ぎる一コマでカメラが 0.9〜1.6m 寄って戻っていた。
      //   寄る前の距離の所が柱の脇（左右四十五糎）で見通せ、壁や間仕切りの外へ出ないなら、寄せずに柱を手前に通す（〇・六秒まで。続く壁なら今までどおり寄る）
      if (this.camHoldD != null && dt < 0.5 && !this.cine && !this.camShot && d < this.camHoldD - 0.05 && this.camHoldD - d < 6 && (this.roomPillarT || 0) < 0.6) {
        // 11/19（クラウドす）：寄る前の所が体の芯まで畳まれた（d≒0）コマは向きが消え、柱を通すはずのカメラが体の芯へ跳んでいた（一・四m）。その時は前のコマの向きで測る
        const off = d < 0.05 && this.roomOff ? _cTmp.copy(this.roomOff) : _cTmp.copy(camera.position).sub(target);
        const L = this.camHoldD, cand = off.multiplyScalar(L / Math.max(0.01, off.length())).add(target);
        const cx = cand.x, cz = cand.z;
        nakaCamClamp(cand, this.fpK < 0.5);
        let held = Math.hypot(cand.x - cx, cand.z - cz) < 0.05;
        if (held) {
          const h = this.camBlockHitNow(target, cand);
          if (h !== null) {
            held = h * L < L - 0.45;   // カメラが柱に埋もれない
            if (held) {
              const sx = (cand.z - target.z) / L * 0.45, sz = -(cand.x - target.x) / L * 0.45;
              cand.x += sx; cand.z += sz; const hl = this.camBlockHitNow(target, cand);
              cand.x -= 2 * sx; cand.z -= 2 * sz; const hr = this.camBlockHitNow(target, cand);
              cand.x += sx; cand.z += sz;
              held = hl === null || hr === null;   // 片側が抜ければ細い柱。両側とも当たれば壁
            }
          }
        }
        if (held) { this.roomPillarT = (this.roomPillarT || 0) + dt; camera.position.copy(cand); d = L; roomEase = true; }
        else this.roomPillarT = 0;
      } else if (!(d < (this.camHoldD ?? 0) - 0.05)) this.roomPillarT = 0;
      // 11/19 kaito_now 1（クラウドさ）：間仕切りの端が目とカメラの線を横切る一コマに 1.5m ほど寄っていた（nakaCamClamp が毎コマ掛け直すので下のなめらか寄せが効かない）。
      //   目とカメラの動きを〇・三五秒先へ延ばした線でも間仕切りを測り、先で当たるなら今から少しずつ寄せておく（壁の向こうは映さない）
      //   11/21 クラウド36（真田丸の丸の内に兵が増え、間仕切りを横切る一コマの寄せ 4.0→2.8m が増えた）：先読みを〇・六秒・横のずらしを六十糎へ延ばす
      if (dt > 0 && dt < 0.5 && !this.cine && !this.camShot && NAKA.pp && this.roomFree) {
        const F = this.roomFree, E = NAKA.pp, pf = this.roomPrevF, pe = this.roomPrevE;
        if (pf && pe && pf.distanceToSquared(F) < 4 && Math.hypot(pe.x - E.x, pe.z - E.z) < 1) {
          const k = 0.8 / dt, eP = _csP.set(E.x + (E.x - pe.x) * k, E.y, E.z + (E.z - pe.z) * k);
          const tP = _csTP.set(target.x + (E.x - pe.x) * k, target.y, target.z + (E.z - pe.z) * k);
          const fP = _csF.set(F.x + (F.x - pf.x) * k, F.y + (F.y - pf.y) * k, F.z + (F.z - pf.z) * k);
          const L0 = fP.distanceTo(tP);
          NAKA.pp = eP; nakaCamClamp(fP, this.fpK < 0.5); NAKA.pp = E;
          const Ls = L0 > 0.5 ? fP.distanceTo(tP) : 99;
          if (this.roomPreL == null || Ls >= this.roomPreL) this.roomPreL = Ls;
          else this.roomPreL += (Ls - this.roomPreL) * Math.min(1, dt * 8);
          if (d > this.roomPreL + 0.05 && this.roomPreL > 0.6) { camera.position.lerpVectors(target, camera.position, this.roomPreL / d); d = this.roomPreL; }
        } else this.roomPreL = null;
        (this.roomPrevF || (this.roomPrevF = new THREE.Vector3())).copy(F);
        (this.roomPrevE || (this.roomPrevE = new THREE.Vector3())).copy(E);
        // 11/19 kaito_now 1（クラウドす）：描かずの数えで残った大きい跳び（一コマに一・六m）は、間仕切りの角が目とカメラの線を横切る一コマに
        //   壁の止め（nakaCamClamp）が二m から〇・四m へ寄せていた。目と行き先を左右へ四十糎ずらした線でも測り、角が線の脇まで来たら今から少しずつ寄せておく
        const L0 = F.distanceTo(target);
        if (L0 > 0.6) {
          // 目もカメラも同じだけ横へずらした平らな線で測る（体のそばの角も先に拾う）
          const sx = (F.z - target.z) / L0 * 0.6, sz = -(F.x - target.x) / L0 * 0.6, LE = Math.hypot(F.x - E.x, F.z - E.z);
          let Ls = 99;
          if (LE > 0.3) for (const s of [1, -1]) {
            const eS = _csTP.set(E.x + sx * s, E.y, E.z + sz * s), q = _csP.set(F.x + sx * s, F.y, F.z + sz * s), x0 = q.x, z0 = q.z;
            NAKA.pp = eS; nakaCamClamp(q, this.fpK < 0.5); NAKA.pp = E;
            const t = Math.hypot(q.x - eS.x, q.z - eS.z) / LE;
            // 外壁の箱で横へ寄せただけの所（狭い廊下）は数えない。目からの線で手前に止めた時だけ
            if (Math.hypot(q.x - x0, q.z - z0) > 0.05 && t < 0.97) Ls = Math.min(Ls, Math.max(0, L0 - (1 - t) * LE));
          }
          if (this.roomSideL == null || Ls >= this.roomSideL) this.roomSideL = Ls;
          else if (this.roomSideL > d) this.roomSideL = d + (Ls - d) * Math.min(1, dt * 5);
          else this.roomSideL += (Ls - this.roomSideL) * Math.min(1, dt * 5);
          if (d > this.roomSideL + 0.05 && this.roomSideL > 0.3) { camera.position.lerpVectors(target, camera.position, this.roomSideL / d); d = this.roomSideL; }
        }
      }
      // 11/19 kaito_now 1（クラウドす・しの次の手）：最後の当たり（lookAt の直前）が梁・調度で一コマに体の芯まで畳んでいた。
      //   同じ当たりをここで先に測り、下のなめらか寄せ（〇・二秒）に乗せる（柱を手前に通すコマは除く）
      if (!roomEase && dt > 0 && dt < 0.5 && !this.cine && !this.camShot && d > 0.01) {
        const lowY = this.camLowY; this.camLowY = null;
        const h = this.camBlockHit(target, camera.position, true);
        this.camLowY = lowY;
        if (h !== null) { const nd = Math.max(0, h * d - 0.25); camera.position.lerpVectors(target, camera.position, nd / d); d = nd; }
      }
      // 壁へ寄る時も一コマで飛ばず、〇・二秒ほどで寄る（部屋の外壁と間仕切りは nakaCamClamp が毎コマ守るので、壁の向こうは映らない）
      if (this.camHoldD != null && dt < 0.5 && !this.cine && !this.camShot && d < this.camHoldD - 0.05 && this.camHoldD - d < 6 && d > 0.01) {
        // 離れた所から一度に大きく寄る時も一コマに進むのは秒七m まで（先読みで四m 先から寄る一コマが一m 跳んでいた。壁の向こうは nakaCamClamp が守る）
        const L = this.camHoldD + Math.max((d - this.camHoldD) * Math.min(1, dt * 6), -dt * 7);
        camera.position.lerpVectors(target, camera.position, L / d);
        nakaCamClamp(camera.position, this.fpK < 0.5);
        d = camera.position.distanceTo(target); roomEase = true;
      }
      if (this.camHoldD == null || dt >= 0.5 || this.cine || this.camShot || Math.abs(d - this.camHoldD) > 6) this.camHoldD = d;
      else if (d <= this.camHoldD) this.camHoldD = d;
      else if (d > 0.01) {
        this.camHoldD += (d - this.camHoldD) * Math.min(1, dt * 2.5);
        camera.position.lerpVectors(target, camera.position, this.camHoldD / d);
      }
      // 11/19 kaito_now 1：〇・五m を境に一コマで頭の上へ跳んでいた（数えた跳びの半分）。揺れ止めの後の距離で、一m から〇・五m の間に少しずつ頭の上へ移す
      d = Math.min(d, this.camHoldD);
      // 11/19（クラウドす）：寄せが一コマに〇・二五m 進むと、この移しの割合も一コマに〇・七ほど跳んでいた（一・六m の跳びの残り）。割合も時でならす（上へは〇・二秒、戻りは〇・四秒ほど）
      { const k = d < 1 ? Math.min(1, (1 - d) / 0.5) : 0, g = k * k * (3 - 2 * k);
        if (this.roomUpK == null || dt >= 0.5 || this.cine || this.camShot) this.roomUpK = g;
        else this.roomUpK += (g - this.roomUpK) * Math.min(1, dt * (g > this.roomUpK ? 6 : 3));
        if (this.roomUpK > 0.001) { camera.position.lerp(_cTmp.copy(target).setY(target.y + 0.55), this.roomUpK); nakaCamClamp(camera.position, this.fpK < 0.5); } }
      if (camera.position.distanceToSquared(target) > 0.04) (this.roomOff || (this.roomOff = new THREE.Vector3())).copy(camera.position).sub(target);
      // 11/19 kaito「何この画角」：揺れ止めの後でも頭から〇・九m より近い（体が画面を塞ぐ）なら、一人称の目へ移る。一人称から戻る途中（e>0）は立て直さない
      if (e < 0.02 && d < 0.9 && dt < 0.5 && u.alive && !this.mounted && !(u.jinchu && !u.jinchu.standing) && !this.cine && !this.camShot && !this.rt.game?.photo && !this.rt.over) {
        // 戻ってすぐ（一・五秒内）また畳まれたら、次に戻すまでの待ちを倍に（四秒まで）。狭い所で行き来しない
        this.roomFpNeed = this.rt.t - (this.roomFpOut ?? -99) < 1.5 ? Math.min(4, (this.roomFpNeed || 0.6) * 2) : 0.6;
        this.roomFp = true; this.roomFpT = 0; this.roomFpBlend = true;   // このコマから兜と胴を描かない（下の 12/4 の訳）
      }
    } else this.camHoldD = null;
    // 室内の一人称（roomFp）から戻すのは、肩越しの所（camPos）が当たりで畳まれても頭から一・五m 空く間が〇・六秒続いた時だけ（出入りで行き来しない）
    if (this.roomFp) {
      if (!inRoom || !u.alive || this.mounted || this.rt.over || this.rt.game?.photo || this.cine || this.camShot) this.roomFp = false;
      else if (e >= 0.5) {
        const L = this.camPos.distanceTo(target), h = L > 0.01 ? this.camBlockHit(target, this.camPos, true) : 0;
        let free = h === null ? L : Math.max(0, h * L - 0.25);
        // 狭い廊下で肩越しを畳む主な手（間仕切りの角を左右四十糎ずらした線の先読み・上の roomSideL）も同じく測る。これを見ないと出てすぐ畳まれ、一秒ごとに行き来した
        const F = this.roomFree, E = NAKA.pp, L0 = F && E ? F.distanceTo(target) : 0;
        if (E && L0 > 0.6) {
          const sx = (F.z - target.z) / L0 * 0.4, sz = -(F.x - target.x) / L0 * 0.4, LE = Math.hypot(F.x - E.x, F.z - E.z);
          if (LE > 0.3) for (const sg of [1, -1]) {
            const eS = _csTP.set(E.x + sx * sg, E.y, E.z + sz * sg), q = _csP.set(F.x + sx * sg, F.y, F.z + sz * sg), x0 = q.x, z0 = q.z;
            NAKA.pp = eS; nakaCamClamp(q, true); NAKA.pp = E;
            const t = Math.hypot(q.x - eS.x, q.z - eS.z) / LE;
            if (Math.hypot(q.x - x0, q.z - z0) > 0.05 && t < 0.97) free = Math.min(free, Math.max(0, L0 - (1 - t) * LE));
          }
        }
        this.roomFpT = free > 1.5 ? (this.roomFpT || 0) + dt : 0;
        if (this.roomFpT > (this.roomFpNeed || 0.6)) {
          this.roomFp = false; this.roomFpOut = this.rt.t;
          // 戻る肩越しは、空いた距離まで広げてから目と混ぜる（入る時の短い距離のままだと頭の中から始まり、すぐまた畳まれた）
          if (this.roomOff && this.roomOff.lengthSq() > 1e-4) this.roomOff.setLength(Math.max(this.roomOff.length(), Math.min(free, L)));
        }
      }
    }
    // 壁の補正や一人称の揺れの後も、水面より上へ目線を保つ。川床の高さだけでは胸まで浸かる川で沈む。
    if (!inRoom) {
      const W = this.rt.world, depth = W.waterDepthAt(camera.position.x, camera.position.z);
      if (depth > 0.02) camera.position.y = Math.max(camera.position.y, W.heightAt(camera.position.x, camera.position.z) + depth + 0.35);
    }
    this.terrainLookK = (this.terrainLookK || 0) + ((terrainBlocked ? 1 : 0) - (this.terrainLookK || 0)) * Math.min(1, dt * 2);   // 地形の当たりで目線が跳ねない（T）
    if (!inRoom && e < 0.5 && this.terrainLookK > 0.001) look.lerp(target, this.terrainLookK * (1 - e * 2) * (this.rt.def.terrainLookWeight ?? 0.85));
    // 高い所を見せる場面：見る点をその物へ寄せる（崖の下からでも画面の真ん中に入れる）
    if (this.cine?.up != null) (this.cineLook || (this.cineLook = new THREE.Vector3())).set(this.cine.x, this.rt.world.heightAt(this.cine.x, this.cine.z) + this.cine.up, this.cine.z);
    if (!inRoom && this.cineK > 0.01 && this.cineLook) look.lerp(this.cineLook, this.cineK * 0.85);
    if (guardFrame && this.guardFrameK > .01) {
      _cTmp.set((u.pos.x + guardPerson.pos.x) * .5, (u.pos.y + guardPerson.pos.y) * .5 + 1.25, (u.pos.z + guardPerson.pos.z) * .5);
      look.lerp(_cTmp, this.guardFrameK);
    }
    // 戸口の先へ十二歩も視線を延ばすと、曲がった先の白壁が中央を占める。
    // 次に通る点の高さへ目を向け、肩越しに開口が隠れる時は本人へ寄る。
    const routeLook = routeNear && routePoint && Math.hypot(routePoint.x - u.pos.x, routePoint.z - u.pos.z) > 1.2;
    this.routeLookK = (this.routeLookK || 0) + ((routeLook ? 1 : 0) - (this.routeLookK || 0)) * Math.min(1, dt * 4);
    if (routeLook) {
      _cTmp.set(routePoint.x, (routePoint.y ?? u.pos.y) + 1.1, routePoint.z);
      if (this.rt.def.sightBlocked && (this.routeSightAt ?? -1) <= this.rt.t) {
        this.routeSightAt = this.rt.t + .2;
        this.routeObscured = this.rt.def.sightBlocked(this.rt, camera.position, _cTmp, camera.position.y, _cTmp.y);
      }
      this.routeNearK = (this.routeNearK || 0) + ((this.routeObscured ? .75 : 0) - (this.routeNearK || 0)) * Math.min(1, dt * 6);
      if (this.routeNearK > .01) {
        const distance = camera.position.distanceTo(target);
        camera.position.lerp(target, Math.min(this.routeNearK, Math.max(0, 1 - 2 / Math.max(.01, distance))));
        this.rt.def.clampCamera?.(this.rt, camera.position);
      }
      look.lerp(_cTmp, this.routeLookK);
    } else { this.routeNearK = 0; this.routeObscured = false; this.routeSightAt = -1; }
    // 12/27 uma1227fp（kaito「馬に乗ったら1人称になれない」・docs/specs/uma_kururu_1227.md）：戦ごとの画の決め（三方ヶ原の「馬上は目を一m 下げる」など）は三人称の肩越しの物。
    //   一人称の目まで下げて馬の胴の中に入れていたので、一人称の度合い（e）の分だけ元の目へ戻す（戦ごとに直さず、皆が通るここで一度）。?uma1227fp=0 で前
    if (this.rt.def.frameCamera) {
      const keep = UMA1227FP && e > 0;
      if (keep) { _cFcP.copy(camera.position); _cFcL.copy(look); }
      this.rt.def.frameCamera(this.rt, camera.position, look);
      if (keep) { camera.position.lerp(_cFcP, e); look.lerp(_cFcL, e); }
    }
    if (landscapeFrame && !inRoom && e < .5) {
      const span = Math.hypot(look.x - camera.position.x, look.z - camera.position.z);
      look.y = Math.max(look.y, camera.position.y - span * .16);
    }
    this.clearWallView(camera.position, look);
    this.clearCameraBody(camera);
    // 肩よけ・戦ごとの補正で動いた最後の位置を、待ち行列へ回さず近くの面で測る。
    // 判定は従来どおり一コマ二本まで。低い壁も、実際の視点への線を塞ぐ時は止める。
    if (e < .5) {
      const lowY = this.camLowY;
      this.camLowY = null;
      const h = this.camBlockHit(target, camera.position, true);
      this.camLowY = lowY;
      // 室内でなめらかに寄せている間は、カメラが当たりの四十五糎内に埋もれる時だけ寄せる（柱を過ぎる一コマで跳ばない）
      const dd = roomEase && h !== null ? target.distanceTo(camera.position) : 0;
      if (h !== null && !(roomEase && h * dd < dd - 0.45)) {
        camera.position.lerpVectors(target, camera.position, Math.max(0, h - .25 / Math.max(.25, target.distanceTo(camera.position))));
        this.camPos.copy(camera.position);
      }
    }
    // K365 クラウド36（kaito_now 1 室内の画角・cloud-44 と分担：稲葉山の小部屋で、頭の真上のカメラの高さが〇・七→二・三→一・三m と
    //   一コマに一・六m 跳んでいた＝体よけ・頭の上への移し・一人称への切り替えが一コマずつ別の高さを出す）。室内（三人称）だけ、
    //   本人から見たカメラの位置の一コマの動きを秒六m までに抑える（大きく動く時も〇・三秒ほどで移る）。部屋の壁と天井は nakaCamClamp が守る
    // 一人称（室内の roomFp）でも同じく抑える（真田丸の櫓の段：下の階の天井に押さえられた目が、階が替わった一コマに一・五m 跳んだ・cloud-44 の数え）
    if (inRoom && dt > 0 && dt < 0.5 && !this.cine && !this.camShot) {
      const rel = _cTmp.copy(camera.position).sub(u.pos), prev = this.roomRel;
      if (prev && this.roomRelU === u) {
        const step = rel.distanceTo(prev), maxS = 6 * dt;
        // 三m 超は戸口・段の移り（本人が跳んだ）なので追わずに切る
        if (step > maxS && step < 3) { rel.lerpVectors(prev, rel, maxS / step); camera.position.copy(u.pos).add(rel); nakaCamClamp(camera.position, this.fpK < 0.5); }
      }
      // 11/21 クラウド36（真田丸の丸の内：止まった本人の後ろで、カメラが四m まで引いては間仕切りの角で二・八m へ一コマに寄るのを〇・七秒ごとに繰り返した）。
      //   一コマに〇・四m 超寄せられたら、その距離を一・五秒の上限にして、秒〇・五m でしか引き戻さない（寄せる向きなので壁は越えない）
      { const dNow = camera.position.distanceTo(target), dPrev = this.roomCapPrev;
        if (dPrev != null && dPrev - dNow > 0.4) { this.roomCap = dNow; this.roomCapT = 0.8; }
        if (this.roomCapT > 0) {
          this.roomCapT -= dt; this.roomCap += 1.5 * dt;
          if (dNow > this.roomCap && dNow > 0.01) camera.position.lerpVectors(target, camera.position, this.roomCap / dNow);
        }
        this.roomCapPrev = camera.position.distanceTo(target); }
      (this.roomRel || (this.roomRel = new THREE.Vector3())).copy(camera.position).sub(u.pos); this.roomRelU = u;
    } else if (this.roomRel) this.roomRel = null;
    // K385 12/4 クラウドし（kaito「何この画角」）：一人称へ移るかは揺れ止めの所（上）で決めていたが、その後の最後の当たり・動きの抑え・寄せの上限で
    //   カメラがさらに頭へ寄り、三人称のまま頭から〇・三〜〇・九m に居座るコマが本能寺の御殿で二割あった（背と兜が画面を塞ぐ）。最後の位置でも同じ境で一人称へ移す
    if (inRoom && e < 0.02 && !this.roomFp && dt > 0 && dt < 0.5 && u.alive && !this.mounted && !(u.jinchu && !u.jinchu.standing) && !this.cine && !this.camShot && !this.rt.game?.photo && !this.rt.over &&
        camera.position.distanceTo(target) < 0.9) {
      this.roomFpNeed = this.rt.t - (this.roomFpOut ?? -99) < 1.5 ? Math.min(4, (this.roomFpNeed || 0.6) * 2) : 0.6;
      // 12/4 クラウドし：立てたこのコマはまだ寄り具合が0で、混ぜの印（roomFpBlend）も次のコマまで立たず、背と兜が一コマ描かれた。このコマから兜と胴を描かない
      this.roomFp = true; this.roomFpT = 0; this.roomFpBlend = true;
    }
    // 12/10 クラウドす おかしい所 794（本能寺 591・613秒「カメラが頭の真上に来て、頭のてっぺんと石垣だけ」）：携帯の横持ちは目を本人の上二・六m に
    //   上げる（landscapeFrame）。壁・塀の当たりで本人の一m 内まで寄せても高さはそのままで、戦ごとの注視（本能寺の frameCamera は本人の胸を見る）と
    //   合わさって四十〜六十度の見下ろしになっていた（描かずの探り _k794_cam_probe.mjs 630秒：横〇・八五m・上二・七m・見下ろし四十七度）。
    //   野で本人の一・六m 内まで寄った時だけ、寄った分だけ目を肩の高さへ下ろし、見下ろしを二十度ほどまでに収める（向きは変えない・?k794=0 で前）
    {
      let want = 0;
      if (K794_ON && !inRoom && e < .5 && !this.mounted && u.alive && !this.cine && !this.camShot && !this.rt.game?.photo && dt < 0.5) {
        const hd = Math.hypot(camera.position.x - u.pos.x, camera.position.z - u.pos.z);
        if (hd < 1.6 && camera.position.y - u.pos.y > 2.0) want = Math.min(1, (1.6 - hd) / 0.6);
      }
      this.k794K = dt >= 0.5 ? want : (this.k794K || 0) + (want - (this.k794K || 0)) * Math.min(1, dt * 6);
      const k = this.k794K;
      if (k > 0.01) {
        const P = camera.position, hd = Math.hypot(P.x - u.pos.x, P.z - u.pos.z);
        const y0 = Math.max(u.pos.y + 1.75 + hd * 0.25, cameraGroundAt(this.rt.world, P.x, P.z) + 0.65);
        if (P.y > y0) P.y += (y0 - P.y) * k;
        let lx = look.x - P.x, lz = look.z - P.z, span = Math.hypot(lx, lz);
        if (span < 3) {
          if (span < 0.05) { lx = Math.sin(u.heading); lz = Math.cos(u.heading); span = 1; }
          const s3 = 3 / span; look.x = P.x + lx * s3 * k + lx * (1 - k); look.z = P.z + lz * s3 * k + lz * (1 - k);
          span = Math.hypot(look.x - P.x, look.z - P.z);
        }
        const minY = P.y - span * 0.36;
        if (look.y < minY) look.y += (minY - look.y) * k;
      }
    }
    camera.lookAt(look);
    // 合戦では視点補正の後にも本人の足を画面内へ戻し、下端に余白を残す。
    // 位置は動かさず見下ろす角度だけ補い、壁の内側へカメラを押し出さない。
    const fieldFeet = !this.rt.def.town && !this.rt.def.dojo;
    if (!selfFrame && (fieldFeet || this.rt.def.keepPlayerFeet) && !inRoom && e < .01 && !this.aiming && !this.camShot &&
        Math.hypot(camera.position.x - u.pos.x, camera.position.z - u.pos.z) >= (this.rt.def.footFrameMinDistance || 0) &&
        !this.cine && !this.rt.game?.photo && !this.rt.over) {
      camera.updateMatrixWorld();
      _cQ.set(u.pos.x, u.pos.y, u.pos.z).project(camera);
      let footY = _cQ.z >= -1 && _cQ.z <= 1 ? _cQ.y : 0;
      const enemy = this.rt.hud?.defendEnemy || this.rt.guideEnemy;
      if (enemy?.alive && Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z) < 9) {
        _cQ.set(enemy.pos.x, enemy.pos.y, enemy.pos.z).project(camera);
        if (_cQ.z >= -1 && _cQ.z <= 1 && Math.abs(_cQ.x) < .9) footY = Math.min(footY, _cQ.y);
      }
      const bottom = fieldFeet && VIEW.h <= 500 && VIEW.w > VIEW.h ? -.46 : -.58;
      // 自分の姿は画面の真ん中でなく、下寄りに置く（足が下端近くに来るまで、ゆっくり目線を上げる。カメラの位置は動かさない）
      const low = bottom + .12, want = footY > low ? Math.min(.2, Math.atan(footY * Math.tan(camera.fov * Math.PI / 360) / camera.zoom) - Math.atan(low * Math.tan(camera.fov * Math.PI / 360) / camera.zoom)) : 0;
      this.footLowAdj = (this.footLowAdj || 0) + (want - (this.footLowAdj || 0)) * Math.min(1, dt * 2.5);
      if (footY >= bottom && this.footLowAdj > .002) {
        const d0 = Math.hypot(look.x - camera.position.x, look.z - camera.position.z);
        look.y = camera.position.y + d0 * Math.tan(Math.atan2(look.y - camera.position.y, d0) + this.footLowAdj);
        camera.lookAt(look);
      }
      if (footY < bottom) {
        const halfFov = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
        const distance = Math.hypot(look.x - camera.position.x, look.z - camera.position.z);
        const pitch = Math.atan2(look.y - camera.position.y, distance);
        look.y = camera.position.y + distance * Math.tan(pitch + Math.atan(footY * halfFov) - Math.atan(bottom * halfFov));
        camera.lookAt(look);
      }
    }
    // 馬で曲がると体が内へ傾くように、カメラも傾ける（速いほど深く）
    if (this.mounted && rideK > 0) {
      const turn = angleDiff(this.prevYawCam ?? u.heading, u.heading) / Math.max(dt, 1e-3);
      this.leanCam = (this.leanCam || 0) + (Math.max(-1, Math.min(1, turn * 0.6)) * 0.035 * rideK * Math.min(1, Math.abs(this.hspd || 0) / 8) - (this.leanCam || 0)) * Math.min(1, dt * 4);
      roll += (this.leanCam + gaitRoll) * (1 - e);
    }
    if (!this.mounted || rideK === 0) this.leanCam = 0;
    this.prevYawCam = u.heading;
    if (e > 0 && this.fpRoll) roll += this.fpRoll * e;
    if (roll) camera.rotateZ(roll);
    // 最後の補正でも胴を中央より少し下へ固定。壁を避けた位置は保ち、
    // 開戦・走り・乱戦で本人を探し直させない。作業用ベクトルを使い回す。
    if (selfFrame && e < .01) {
      this.framePlayerCamera(camera, dt);
    } else this.lookTilt = 0;
    // 覗きを戻し切ったコマは、別の道が胸へ向き直す前にそのまま固定カメラへ
    if (K1886CAM && !this.camFixed && !this.aiming && this.fpK <= 0.01 && this.rt.t - (this.k86T ?? -9) < 1) this.fixedFieldCam(dt, camera);
    this.k1886Blend(dt, camera, was86);
  }

  k1886Blend(dt, camera, was) {
    if (!K1886CAM) return;
    const t = this.rt.t;
    if (this.aiming || this.fpK > 0.01) this.k86T = t;
    if (was !== !!this.camFixed && t - (this.k86T ?? -9) < 1 && dt < 0.5 && !reduceMotion()) {
      this.k86K = 1;
      (this.k86Off || (this.k86Off = new THREE.Vector3())).copy(_k86P).sub(camera.position).add(this.u.pos);
      (this.k86Rot || (this.k86Rot = new THREE.Quaternion())).copy(camera.quaternion).invert().premultiply(_k86Q);
    }
    if (!(this.k86K > 0)) return;
    this.k86K = Math.max(0, this.k86K - dt / 0.35);
    const k = this.k86K, e = k * k * (3 - 2 * k);
    camera.position.addScaledVector(this.k86Off, e);
    camera.quaternion.premultiply(_k86I.identity().slerp(this.k86Rot, e));
    camera.updateMatrixWorld();
  }

  // 合戦の三人称（kaito 11/2 夜 U・最優先）：主人公の後ろの決まった距離と高さに固定する。
  // 敵・道案内・戦ごとの演出で勝手に回さず、肩も替えず、画角も変えず、歩き・打たれで揺らさない。
  // 向きは指（右側のなぞり）でだけ変わる。壁・地形の当たりで寄る時も 1.3m より近づけない（急な一人称にしない）。
  // 一人称・狙い・大将の目・号令の輪・城下・道場・部屋の中・終わりの絵は従来の作りに任せる。
  fixedFieldCam(dt, camera) {
    const u = this.u, rt = this.rt, def = rt.def;
    // 11/21 クラウド36：オンラインの模擬合戦は稽古場の形を借りるが、カメラは野の戦と同じ一つの形に（稽古場の形だと携帯で本人が画面の下の端に切れた）
    const on = !def.town && (!def.dojo || def.onlineMatch) && !NAKA.cur && !u.naka && u.alive && !rt.over && !(rt.vicHoldUntil > rt.t) &&
      !this.aiming && !this.overHold && !this.cmdOpen && !this.radial && !this.fpWanted() && !(this.fpK > 0.01) && !rt.game?.photo;
    // 野の固定カメラから外れていた後は、距離と高さの追い（camR・camH）を今の狙いから始め直す
    if (!on || !this.camFixed) { this.camR = this.camH = this.elevCut = null; this.closeFpK = 0; this.closeFp = false; }
    this.camFixed = on;
    if (!on) return false;
    // 寄せていた分は向きへ移し、画面が跳ねないようにする
    if (this.camYawOff) { this.yaw += this.camYawOff; this.camYawOff = 0; }
    this.cine = null; this.camShot = null; this.shotZoom = 0; this.camPush = null; this.camLean = null; this.neckV = null; this.shake = 0;
    this.fpK = 0; u.fpk = 0; this.fieldViewK = 1; this.lookTilt = 0;
    POST.drops = 0;
    // 近い敵は数えるだけ（戦の定義が使う）。向きは変えない
    this.frameT = (this.frameT || 0) - dt;
    if (this.frameT <= 0) {
      this.frameT = 0.25;
      const f = this.cameraFoeWork || (this.cameraFoeWork = { sx: 0, sz: 0, n: 0, near: 99, rearYaw: null, rearDist: 7 });
      f.sx = f.sz = f.n = 0; f.near = 99; f.rearYaw = null; f.rearDist = 7; f.focusYaw = null; f.focusDist = 7;
      if (rt.army.forNear) rt.army.forNear(u.pos.x, u.pos.z, 7, collectCameraFoe, this);
      this.foeN = f.n; this.foeNear = f.near; this.foeYaw = f.n ? Math.atan2(f.sx / f.n, f.sz / f.n) : null;
      this.rearFoeYaw = f.rearYaw; this.closeFoeYaw = f.focusYaw;
    }
    const W = rt.world, bodySc = (u.mesh && u.mesh.scale.y) || 1;
    // 見る高さ：肩の少し下（馬上は鞍の上）。段差で跳ねないよう高さだけなめらかに
    const seatDrop = !this.mounted && u.jinchu && !u.jinchu.standing ? 0.62 * Math.max(0, Math.min(1, u.idl?.sit || 0)) : 0;   // 座った本人は見る高さも下げる（上の三人称と同じ。本能寺の前夜の茶席）
    const tyRaw = u.pos.y + ((this.mounted ? 1.7 + RIDE.y : 1.58) - seatDrop) * bodySc;
    if (this.camTY == null || Math.abs(tyRaw - this.camTY) > 3 || dt >= 0.5) this.camTY = tyRaw;
    else this.camTY += (tyRaw - this.camTY) * Math.min(1, dt * (tyRaw > this.camTY ? (tyRaw - this.camTY > 0.3 ? 4 : 14) : 8));
    const target = _cT.set(u.pos.x, this.camTY, u.pos.z);
    // 11/18 kinome 持ち主：一騎打ちが切岸・堀切の上下で始まると（相手が上・本人が下）、後ろの目が切岸の土に埋まり、画面が土の斜面だけで相手が映らなかった。
    //   一騎打ちの間に相手が本人より一・二m 以上高ければ、後ろの目を相手の頭の高さまで上げ、向きを相手へ回し、二人の間を見る（切岸の縁越しに二人が映る）
    {
      const df = rt.army.duel?.foe, up = df?.alive && df.pos.y - u.pos.y > 1.2;
      this.duelHK = (this.duelHK || 0) + ((up ? 1 : 0) - (this.duelHK || 0)) * Math.min(1, dt * 3);
      if (up) this.yaw += angleDiff(this.yaw, Math.atan2(df.pos.x - u.pos.x, df.pos.z - u.pos.z)) * Math.min(1, dt * 3);
    }
    // 上下の見回しは狭い幅だけ（主人公が画面から外れない）
    // 12/18 携帯で遊んだ人「人物を左右だけでなく上下にも見回したい」：三人称の上下の幅を広げる（城・櫓・坂の上の敵を見上げられる。guide_1218.js・?g1218=0 で前）
    this.pitch = G1218 ? Math.max(-0.62, Math.min(0.48, this.pitch)) : Math.max(-0.42, Math.min(0.32, this.pitch));
    const yaw = this.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
    const right = _cR.set(-Math.cos(yaw), 0, Math.sin(yaw));
    const cp = Math.cos(this.pitch), dir = _cD.set(fx * cp, Math.sin(this.pitch), fz * cp);
    // 決まった距離と高さ（設定の近い・普通・遠いと、指でつまんだ寄りだけが変える）
    const range = S.camRange === 'near' ? -0.6 : S.camRange === 'far' ? 1.4 : 0;
    const dist = Math.max(2.4, (this.mounted ? 6.2 : 4.4) + range + (this.zoom || 0) + (def.camPull || 0));
    // 自分の武将は画面の横は真ん中・縦は下の方（十五の3・BW。kaito 11/6）：肩へずらさず真後ろの、頭より少し上から見る。
    //   上下の見回しはカメラの高さで受ける（見上げると低く、見下ろすと高く）
    // 12/20 遊んだ人の声 P25「視点が低すぎてどこにいるか分からない」：徒歩の目の高さを 0.3m 上げ、周りの兵の頭越しに自分と行き先が見えるようにする（?p25=0 で前）
    const lift0 = (this.mounted ? 1.3 : P25_ON ? 1.25 : 0.95) + (def.camLift || 0);
    const lift = (T12LOW ? Math.min(lift0, this.mounted ? 0.6 : 0.4) : lift0) - Math.sin(this.pitch) * dist * 0.8;
    const side = 0;
    // 11/13 クラウドす（台帳 K025「馬の速さが感じられない」）：野の固定カメラはここで抜けるので、馬上の視野の広がり（gallopK）もここで足す
    //   速歩で少し・襲歩で最大 +8 度。向きと距離は変えない（カメラは一つの形のまま）。動きを減らす設定では三割
    { const hs = this.mounted && u.alive ? Math.abs(this.hspd || 0) : 0, g = Math.pow(Math.max(0, Math.min(1, (hs - 2.5) / 9)), 1.4) * 8;
      this.gallopK = (this.gallopK || 0) + (g * (reduceMotion() ? 0.3 : 1) - (this.gallopK || 0)) * Math.min(1, dt * 2.2); }
    this.camDist = dist; this.fovWant = Math.min(isTouch && VIEW.h <= 500 ? 43 : 54, S.fov) + this.gallopK;
    // 11/20 K413 本能寺の前夜：座った本人の後ろは広間の狭い所で、六m 後ろ・二m 上の狙いが天井・梁に当たって畳まれ（occK 0.57）、
    //   一人称寄りの目の中へ入って座った本人が画面の外（頭の高さが画面の下端の外）になっていた。座った間は三m 後ろ・肩の高さの少し上を狙う
    const sitCam = seatDrop > 0.3 ? Math.min(1, seatDrop / 0.62) : 0;
    const want = _cW.set(target.x - fx * (dist + (Math.min(dist, 3.0) - dist) * sitCam), target.y + lift + (Math.min(lift, 0.9) - lift) * sitCam, target.z - fz * (dist + (Math.min(dist, 3.0) - dist) * sitCam)).addScaledVector(right, side);
    if (this.duelHK > .001) want.y += Math.max(0, (rt.army.duel?.foe?.pos.y ?? 0) + 2.4 - want.y) * this.duelHK;
    // 後ろが切岸・坂の上なら、距離は保って上へ逃がす（中へ寄せない）
    // K209 kaito 11/9「A・D で横にずれる時ガクガクする」：横へずれてカメラの後ろが坂に掛かった一コマで、狙いの位置が一気に
    //   手前へ寄り、カメラが跳ねていた（桶狭間の描かずの測り：加速 0.17〜0.45、W・D の 8〜20 倍）。寄りの割合（terrK）を
    //   なめらかに変え（寄る時は速め・戻る時はゆっくり）、地面より下へは入れない
    const fwx = want.x, fwz = want.z, fwy = want.y;
    // 11/15 クラウドし（台帳 K141 岩村「三人称の視点が近い時遠い時で変わる」）：麓の坂で向きを少し替えるだけで、後ろの斜面に
    //   当たって寄る割合（terrK）が 0.7〜1 を行き来し、馬上の距離が 0.25 秒ごとに 3.4〜6.2m で揺れていた（描かずの測り）。
    //   後ろが坂なら、まず距離を保ったまま斜面を越す高さまで上げる（二・二m まで）。それでも越せない切岸だけ従来どおり寄る
    {
      const dx = want.x - target.x, dz = want.z - target.z;
      let ry = want.y;
      for (let j = 2; j <= 8; j++) {
        const m = j / 8, h = cameraGroundAt(W, target.x + dx * m, target.z + dz * m) + 0.75;
        ry = Math.max(ry, target.y + (h - target.y) / m);
      }
      if (ry - want.y <= 2.2) want.y = ry;
    }
    terrainCameraClamp(W, target, want, true);
    {
      const free = Math.hypot(fwx - target.x, fwz - target.z) || 1;
      const tk = Math.min(1, Math.hypot(want.x - target.x, want.z - target.z) / free);
      const ty = want.y - fwy;
      if (this.terrK == null || dt >= 0.5) { this.terrK = tk; this.terrY = ty; }
      else {
        this.terrK += (tk - this.terrK) * Math.min(1, dt * (tk < this.terrK ? 6 : 2));
        this.terrY += (ty - this.terrY) * Math.min(1, dt * (ty > this.terrY ? 8 : 3));
      }
      want.set(target.x + (fwx - target.x) * this.terrK, fwy + this.terrY, target.z + (fwz - target.z) * this.terrK);
    }
    want.y = Math.max(want.y, cameraGroundAt(W, want.x, want.z) + 0.65);
    // K365 クラウド（iMac の検品 越前 245・455秒）：馬上で郭の切岸の脇を駆けると、ならし（terrK・terrY）が遅れて、ならした後の位置と体の間に
    //   斜面が入り、画面の半分〜全部が土の斜面で本人が見えなかった。ならした後にもう一度だけ体までの見通しを確かめ、斜面の手前へ寄せる
    if (terrainCameraClamp(W, target, want)) want.y = Math.max(want.y, cameraGroundAt(W, want.x, want.z) + 0.65);
    // 建物・柵・塀：寄る時は速く、戻る時はゆっくり。一瞬だけの当たりは無視する
    // 陣幕・柵・低い塀は、寄らずに上から越えて見る（距離は変えない）。越えても塞がる時だけ寄る
    this.camLowY = u.pos.y + 1.15;
    let hit = this.camBlockHit(target, want, true), riseGoal = 0;
    const k1456 = globalThis.__k71off?.('k1456') === false;
    if (k1456 && hit === null) this.riseC = 0;
    // K1456：線は一コマ二本までなので、下の輪の三本目（一・〇m）から先は当たりを見ずに「越えられた」になり、高い塀・家の裏にカメラが残って画面が壁だけになった。
    //   越える高さを一コマに一つずつ本当に見て（riseC の印＝越えられた高さ）、見て空いていた所だけ越える（?k1456=0 で前）
    if (k1456 && hit !== null) {
      const i = this.riseI = ((this.riseI || 0) + 1) % 4;
      if ((this.camRayCount || 0) < 2 && (this.pullF = !this.pullF)) {   // 一コマおき（間のコマは下の「最後の位置」の線に譲る）
        const up = _cQ.copy(want); up.y += RISE_L[i];
        const free = this.camBlockHitNow(i === 3 ? _cLow.set(target.x, u.pos.y + 2.3 * bodySc, target.z) : target, up) === null;
        this.riseC = free ? (this.riseC || 0) | (1 << i) : (this.riseC || 0) & ~(1 << i);
      }
      for (let k = 0; k < 4; k++) if (this.riseC & (1 << k)) { riseGoal = RISE_L[k]; hit = null; break; }
    } else if (hit !== null) {
      // K365 クラウド36（越前の坂・長島 38〜67 秒・cloud-50 の数：本人より四・七m 上・見下ろし最大二十六〜四十九度）：
      //   越える時はいつも一・六m 上げていた。低い物は〇・六m・一m で越えられる時はそこで止め、見下ろしを浅く保つ
      const up = _cQ.copy(want);
      let h2 = null;
      for (const lift of [0.6, 1.0, 1.6]) {
        up.y = want.y + lift;
        h2 = this.camBlockHit(target, up, true);
        if (h2 === null) { riseGoal = lift; hit = null; break; }
      }
      if (h2 === null) { /* 越えられた */ }
      // K365 クラウド36（大河内 200 秒・搦手の竹束：一枚表 △）：竹束・柵がすぐ後ろに立つと、胸からの線は上げても束を通り、
      //   カメラが本人の背へ寄って味方の塊が見えなかった。頭の上（2.3m）からの線が空いていれば、二・六m 上げて束越しに見る（距離は変えない）
      else {
        const top = _cLow.set(target.x, u.pos.y + 2.3 * bodySc, target.z);
        up.y += 1.0;
        if (this.camBlockHit(top, up, true) === null) { riseGoal = 2.6; hit = null; }
      }
    }
    // 12/29 K1756 C1 カメラ（建物・石垣の中に入る 21 戦）：塀・門の脇で 0.6m より高く越すと、頭への線は空いても胴と画の真ん中を塀・門が覆い、寄せ（occK）は 1 のままだった。
    //   高く越す時は越さずに当たりを残して寄せる（本人の道を固めた物差しで、岩石城の壁 50% 超 7〜8→0〜1 回・伏見 1→1 回・見下ろし 35 度超は岩石城で 4〜5→8〜9 回に増える）。?k1756c1cam=0 で前
    if (K1756CAM && riseGoal > 0.6 && hit === null) { hit = this.camBlockHit(target, want, true); riseGoal = 0; }
    this.camLowY = null;
    this.camRise = (this.camRise || 0) + (riseGoal - (this.camRise || 0)) * Math.min(1, dt * (riseGoal > (this.camRise || 0) ? 3 : 1.2));
    want.y += this.camRise;
    const minK = Math.min(1, 1.6 / dist);
    const occRaw = hit !== null ? Math.max(minK, hit - 0.25 / dist) : 1;
    if (this.occK == null || dt >= 0.5) { this.occK = occRaw; this.occInT = 0; }
    else if (occRaw < this.occK - 0.005) {
      this.occInT = (this.occInT || 0) + dt;
      // K1456（12/25 テスターC 3・有岡）：塀・家の脇で向きを替えると、当たってから〇・一五秒待ち、その後もゆっくり寄るので、一秒ほど画面が壁だけになった。
      //   待ちを〇・〇八秒に縮め、寄りを速くする（細い柱・槍の一瞬の当たりは前と同じく無視する。戻りの速さは前のまま。?k1456=0 で前）
      if (k1456) { if (this.occInT > 0.08) this.occK += (occRaw - this.occK) * Math.min(1, dt * 14); }
      else if (this.occInT > 0.15) this.occK += (occRaw - this.occK) * Math.min(1, dt * 4);
    } else {
      // K365 クラウド36（伏見・岐阜 200 秒・cloud-27：門をくぐった後、当たりの無いまま一秒に〇・三ずつしか戻らず、
      //   寄ったままの真上近くからの見下ろしで石垣と笠が画面を覆った）。当たりが無くなったら早く元の形へ戻す
      //   （待ちの減りを一秒に二・〇、戻りを一秒に〇・九。決まりの「一つの形」へ戻るだけで、新しく動かす物ではない）
      this.occInT = Math.max(0, (this.occInT || 0) - dt * 2.0);
      if (this.occInT <= 0) this.occK = Math.min(occRaw, this.occK + dt * 0.9);
    }
    if (this.occK < 0.999) { const y0 = want.y; want.lerpVectors(target, want, this.occK); want.y = y0; }
    // 12/29 K1756 C1 カメラ（越さずに寄せる手で増えた見下ろし・岩石城 35 度超 4〜5→8〜9 回）：壁で強く寄せた間（寄せの割合 0.6 未満）は横だけ縮んで高さが残り、
    //   本人から 2〜3m・地から 3〜4m になって、下の「足を画の下の端へ入れる」目線の下げが最大 57 度まで下を向いた。強く寄せた間は、頭から見た仰ぎを 0.3m＋横の距離の
    //   0.35 倍までに下げる。下げた所から頭への線が空いている時だけ（0.25 秒に一度・線一本）。?k1756c1cam=0 で前
    if (K1756CAM && this.occK < 0.6) {
      const r = Math.hypot(want.x - target.x, want.z - target.z), cap = target.y + 0.3 + r * 0.35;
      if (want.y > cap + 0.05) {
        if ((this.k56T = (this.k56T || 0) - dt) <= 0) { this.k56T = 0.25; this.k56Ok = cameraGroundAt(W, want.x, want.z) + 0.65 < cap && this.camBlockHitNow(target, (this.k56V || (this.k56V = new THREE.Vector3())).set(want.x, cap, want.z)) === null; }
        if (this.k56Ok) want.y = cap;
      }
    }
    // 12/23 F54（12/25 から既定で入り・?f54kabe=0 で前）：馬上で家の軒の脇に寄ると、塀越しの持ち上げ（camRise・最大 1.6m）でカメラが地から 4.4m の軒・屋根の張り出しの中へ入り、
    //   家の内側の面（黒茶の梁・白壁）が画面を枠のように覆った（もしも 山崎 if09・家の当たりの四角の外 0.4〜0.6m・軒の張り出しの中）。
    //   家の当たりの四角を、地から 2.5m より上だけ軒の分（1.6m）広げて見て、その中なら持ち上げをやめ、軒の下（地から 2.4m）へ下げる
    if (F54KABE && rt.army?.solids?.length) {
      const SO = rt.army.solids, eave = camEaveIn(SO, want.x, want.y, want.z, W);
      if (eave !== null) { want.y = Math.max(cameraGroundAt(W, want.x, want.z) + 0.65, Math.min(want.y - (this.camRise || 0), eave - 0.1)); this.camRise = 0; }
    }
    if (K1756CAM) { K56SEG.value[0] = u.pos.x; K56SEG.value[1] = u.pos.z; K56SEG.value[2] = this.fpK > 0.5 ? 0 : 1; }   // 間の木を透かす（world_vegetation.js）。味方で上げる手は 12/28 四回目に外した（伏見の見下ろし 35 度超が 8→41 回に増えた）
    // 高さは上りは速く、下りはゆっくり追う（坂で跳ねない）
    if (this.camWY == null || Math.abs(want.y - this.camWY) > 4 || dt >= 0.5) this.camWY = want.y;
    else this.camWY += (want.y - this.camWY) * Math.min(1, dt * (want.y > this.camWY ? (want.y - this.camWY > 0.3 ? 3.5 : 10) : 3));
    want.y = this.camWY;
    def.clampCamera?.(rt, want);
    const depth = W.waterDepthAt ? W.waterDepthAt(want.x, want.z) : 0;
    if (depth > 0.02) want.y = Math.max(want.y, W.heightAt(want.x, want.z) + depth + 0.35);
    if (!this.camInit) { this.camPos.copy(want); this.camInit = true; }
    this.camPos.lerp(want, 1 - Math.exp(-dt * 18));
    // 11/14 クラウドす（台帳 K098 稲葉山「視点がガタガタ揺れる」）：向きを速く替えると、まっすぐ寄る線が本人の側を通り、
    //   距離が一コマで 5.7→4.4m に縮んで見下ろしが ±0.1 ラジアン跳ねていた。横の距離は弧の上で保つ（回る時は本人の周りを回る）
    {
      const ox = this.camPos.x - target.x, oz = this.camPos.z - target.z, rc = Math.hypot(ox, oz), rw = Math.hypot(want.x - target.x, want.z - target.z);
      // 11/15 iMac四十（K098「視点ガタガタ」の残り）：坂と七曲りで、後ろの切岸を上から越える持ち上げ・壁の寄りが一コマで切り替わり、
      //   本人からの距離が 0.1 秒に最大 3.6m、高さが最大 8.1m 跳ねていた（bot で登る 200 秒に 1m 超が二十余り）。
      //   距離と高さは速さに上限を付けて追う（寄るのは速め 8m/秒・引くのは 3m/秒・上がるのは 4m/秒・下がるのは 3m/秒）。
      //   回る向きは今までどおり速く追う。地面の中へは入れない
      const hw = want.y - target.y;
      if (this.camR == null || this.camH == null || dt >= 0.5) { this.camR = rw; this.camH = hw; }
      else {
        const e = 1 - Math.exp(-dt * 10);
        this.camR += Math.max(-8 * dt, Math.min(3 * dt, (rw - this.camR) * e));
        this.camH += Math.max(-3 * dt, Math.min(4 * dt, (hw - this.camH) * e));
      }
      // 12/04 クラウド F10（伏見 (17.3, 37.2) の櫓の脇：立ったままでカメラが三コマごとに横〇・二m・高さ〇・三m 上下）：行きたい所が家・櫓の足もとの四角の内にあると、
      //   距離と高さの追いが一コマ〇・一m ずつ四角へ入り、下の「家の四角の外へ寄せる」が〇・二m 引き戻して追いの値を合わせ直し、また入る、を繰り返していた。
      //   引き戻しが続いて距離・高さが進まない時は、引き戻された所より先へ追わせない（〇・六秒ずつ）。切れる時に一歩先（〇・二五m）がまだ四角の内なら、そのまま留める（?k111hold=0 で前）
      if (!SOLID_HOLD_OFF && this.solidHoldT > 0 && dt < 0.5) {
        this.solidHoldT -= dt;
        if ((this.solidCapR || this.solidCapH) && rw > this.solidHoldR - 0.05 && rc > 0.3) {
          if (this.solidCapR && this.camR > this.solidHoldR) this.camR = this.solidHoldR;
          if (this.solidCapH && this.camH > this.solidHoldH) this.camH = this.solidHoldH;
          if (this.solidHoldT <= 0) { const k = (this.solidHoldR + (this.solidCapR ? 0.25 : 0)) / rc; if (this.camClampSolid(_cQ.set(target.x + ox * k, target.y + this.solidHoldH + (this.solidCapH ? 0.25 : 0), target.z + oz * k))) this.solidHoldT = 0.6; }
        } else if (this.solidHoldT <= 0) { this.solidCapR = this.solidCapH = false; }
      }
      // K365 クラウド36（箕作の描かずの見張り 12〜19秒）：寄りたい距離が体の内（1.05m 未満）だと、体よけ（clearCameraBody）が
      //   一・二m 後ろへ飛ばし、次のコマでまた寄るのを毎コマ繰り返して画が跳ねた。体よけが働いた後は、寄りたい距離が戻るまで 1.15m で留める
      // 留めをやめるのは寄りたい距離が十分戻った時（1.6m）。1.1m で外すと真後ろへ戻ってまた壁で寄り、四十五度の振れを繰り返した（本能寺 12〜15 秒）
      if (this.bodyHeld && (rw >= 1.6 || seatDrop > 0.3)) this.bodyHeld = null;   // 座った本人は体よけの留め（一・二m 横の高い所）を使わない（茶席で座った本人が画面の下の外になった）
      if (this.bodyHeld) { this.camR = this.bodyHeld.r; this.camH = this.bodyHeld.h; }
      // 体の内へ入る前に、1.15m の所が空いていればそこで止める（体よけで飛ばす回数を減らす。本能寺 11〜25 秒の跳ね）
      else if (this.camR < 1.15) {
        const len = rc > 0.3 ? rc : 1, px = rc > 0.3 ? ox / len : -fx, pz = rc > 0.3 ? oz / len : -fz;
        const probe = _cQ.set(target.x + px * 1.15, Math.max(this.camPos.y, target.y + 0.2), target.z + pz * 1.15);
        if (probe.y > cameraGroundAt(W, probe.x, probe.z) + 0.5 && this.camBlockHit(target, probe) === null) this.camR = 1.15;
      }
      if (rc > 0.3) { const k = this.camR / rc; this.camPos.x = target.x + ox * k; this.camPos.z = target.z + oz * k; }
      // 11/19 クラウドさ（越前⑥の残り・長島 198秒の描かずの測り：物に当たって二m まで寄った所へ、越えるための持ち上げ（camRise）が
      //   重なり、本人の四・四m 上から四十四度で見下ろしていた）。寄った時の高さは、肩から見上げて三十八度（距離の〇・七八倍）までに抑える。
      //   抑えた高さから肩までの線が地面・物に当たらない時だけ抑え、抑える量はなめらかに替える（普通の距離では掛からない）
      {
        const capH = Math.max((this.mounted ? 1.3 : 0.95) + (def.camLift || 0), this.camR * 0.78);
        let cut = 0;
        if (this.camH > capH + 0.05 && rc > 0.3) {
          const k = this.camR / rc, px = target.x + ox * k, pz = target.z + oz * k;
          let clear = cameraGroundAt(W, px, pz) + 0.5 < target.y + capH;
          for (let j = 2; j <= 7 && clear; j++) { const m = j / 8; if (cameraGroundAt(W, target.x + (px - target.x) * m, target.z + (pz - target.z) * m) + 0.4 > target.y + capH * m) clear = false; }
          if (clear && this.camBlockHit(target, _cQ.set(px, target.y + capH, pz)) !== null) clear = false;
          if (clear) cut = this.camH - capH;
        }
        if (this.elevCut == null || dt >= 0.5) this.elevCut = cut;
        else this.elevCut += (cut - this.elevCut) * Math.min(1, dt * (cut > this.elevCut ? 8 : 2));
      }
      this.camPos.y = Math.max(target.y + this.camH - this.elevCut, cameraGroundAt(W, this.camPos.x, this.camPos.z) + 0.5);
      // 体よけが選んだ向き（本人の向きから見た角度）も保つ。真後ろへ引き戻すと壁に寄ってまた飛ばし、行き来した（本能寺 12〜22 秒）
      if (this.bodyHeld) {
        const a = yaw + this.bodyHeld.a;
        this.camPos.x = target.x + Math.sin(a) * this.camR; this.camPos.z = target.z + Math.cos(a) * this.camR;
        // 歩いて留めた所が壁の向こうになったら留めをやめ、次のコマで体よけに選び直させる
        //   体よけが確かめた直後の所は外さない（線の高さが違うだけで毎コマ外しては選び直し、左右へ跳ねた。本能寺 12〜18 秒）
        if (Math.hypot(u.pos.x - this.bodyHeld.x, u.pos.z - this.bodyHeld.z) > 0.6) {
          // 体よけと同じ線（腰の上 1.4m から）で確かめる
          const from = _cLow.set(u.pos.x, u.pos.y + 1.4, u.pos.z);
          if ((W.cameraBlockFraction?.(from, this.camPos) ?? null) !== null || this.camBlockHit(from, this.camPos) !== null) this.bodyHeld = null;
          else { this.bodyHeld.x = u.pos.x; this.bodyHeld.z = u.pos.z; }
        }
      }
    }
    // K365 クラウド36（佐和山 480 秒・cloud-10 写真①：塀の外で、カメラが塀の上の隅櫓の床の下へ入り、床の梁越しに映った）。
    //   本人からの線は床の下を通るので当たらない。カメラの真上二・五m に床・軒・梁があれば、出る所まで本人の側へ寄せる（〇・一五秒ごとに測り、なめらかに）
    {
      this.overT = (this.overT || 0) - dt;
      if (seatDrop > 0.3) { this.overGoal = 1; this.overK = 1; }   // 11/20 K413 座った本人（広間の天井の下）は、頭上の梁で後ろの目を本人の目の中まで畳まない
      else if (this.overT <= 0) {
        this.overT = 0.15;
        const top = _cLow, ox = this.camPos.x - target.x, oz = this.camPos.z - target.z;
        let goal = 1;
        // 11/20 K451（kaito「天井のある廊下を渡ると視界がガクガクする」）：本人も同じ軒・天井の下にいる時（回廊・渡り廊下・堂の中）は、
        //   カメラの上の天井で寄せない。寄せると一・〇五m 内へ入って体よけの斜め後ろへ跳び、離れてはまた寄るのを〇・五秒おきに繰り返した
        _cTmp.set(target.x, this.camPos.y, target.z); top.set(target.x, this.camPos.y + 2.5, target.z);
        //   本能寺は軒・天井の箱で本人が屋根の下かを決めている（def.nearFade）。軒の板は当たりに入らず、梁だけがカメラの上で当たるため、そちらも見る
        const selfRoof = def.nearFade === true || (W.cameraBlockFraction?.(_cTmp, top) ?? null) !== null || this.camBlockHit(_cTmp, top) !== null;
        if (!selfRoof) for (const k of [1, 0.75, 0.5, 0.3]) {
          const px = target.x + ox * k, pz = target.z + oz * k;
          _cTmp.set(px, this.camPos.y, pz); top.set(px, this.camPos.y + 2.5, pz);
          if ((W.cameraBlockFraction?.(_cTmp, top) ?? null) === null && this.camBlockHit(_cTmp, top) === null) { goal = k; break; }
          goal = k;
        }
        this.overGoal = goal;
      }
      this.overK = (this.overK ?? 1) + ((this.overGoal ?? 1) - (this.overK ?? 1)) * Math.min(1, dt * ((this.overGoal ?? 1) < (this.overK ?? 1) ? 8 : 2));
      if (this.overK < 0.999) {
        this.camPos.x = target.x + (this.camPos.x - target.x) * this.overK;
        this.camPos.z = target.z + (this.camPos.z - target.z) * this.overK;
      }
    }
    // 11/18 K168 クラウド kaito2（iMac n-hetsugi の渡し：志賀の町口・大滝寺の外堂でカメラが壁の中に入り画面が板だけ）：
    //   描かずの数えで稲葉山の町家 300秒に57回・有岡23回・志賀4回、カメラが家の足もとの当たり（army.solids の四角）の内にいた。
    //   壁の線の当たりが戸口・軒の隙を通った時も、家の四角の内（屋根の高さまで）なら外まで体の方へ寄せる
    // K365 クラウド36（越前の開戦 32〜36 秒・馬上）：家の足もとの四角で外へ寄せた位置を、距離と高さの追い（camR・camH）が知らず、
    //   カメラが四角の縁に〇・三〜〇・六秒止まってから、外れた一コマで二〜五m 跳んだ。寄せた時は追いの値も今の位置に合わせる
    if (this.camClampSolid(this.camPos) && this.camR != null) {
      this.camR = Math.hypot(this.camPos.x - target.x, this.camPos.z - target.z); this.camH = this.camPos.y - target.y;
      // 12/04 F10：引き戻した所を覚える。前の引き戻し（〇・六秒内）から距離・高さが進んでいない時だけ「進めない」と見て、上の追いを留める
      //   （伏見の櫓の脇 (5.2, 43.1) のように、引き戻されながらも少しずつ上がって屋根の上へ抜けられる所は留めない）
      if (!SOLID_HOLD_OFF) {
        const again = this.solidHoldT > 0;
        this.solidCapR = again && (this.solidCapR || this.camR <= this.solidHoldR + 0.03); this.solidCapH = again && (this.solidCapH || this.camH <= this.solidHoldH + 0.03);
        this.solidHoldR = this.camR; this.solidHoldH = this.camH; this.solidHoldT = 0.6;
      }
    }
    camera.position.copy(this.camPos);
    // K1456：寄せ・越えの追いが間に合わず、今のカメラと体の間に塀・家が残っている間だけ、描く位置を壁の手前へ寄せる（追いの値は変えない。寄りは速く・戻りはゆっくり）
    if (k1456 && u.alive && !this.mounted) {
      const L = this.camPos.distanceTo(target);
      if ((this.camRayCount || 0) < 2) {
        const h = L > 1.7 ? this.camBlockHitNow(target, this.camPos) : null;
        this.pullT = h === null ? 0 : (this.pullT || 0) + dt; this.pullG = h !== null && this.pullT > 0.03 ? Math.max(Math.min(1, 1.6 / L), h - 0.25 / L) : h === null ? 1 : this.pullG ?? 1;
      }
      const g = this.pullG ?? 1, k0 = this.pullK ?? 1;
      this.pullK = dt >= 0.5 ? g : g < k0 ? k0 + Math.max(g - k0, -dt * 1.6) : Math.min(g, k0 + dt * 0.6);
      if (this.pullK < 0.999) camera.position.lerpVectors(target, this.camPos, this.pullK);
    }
    // 12/10 クラウドわ（おかしい所 520 設楽原 225秒「味方の鉄砲足軽の体の中にカメラが入り、顔と胴が画面いっぱい」）：野の固定カメラは本人の体だけを避け、
    //   柵の内に詰めた味方の列の中では後ろの列の兵の体・顔の一m 内にカメラが入っていた。兵は隠さず（K823 kaito「近づいたら消える」）、
    //   カメラの手前（本人までの線の前の六割）に立つ兵の頭を越す高さまで、カメラだけを上げる（一・六m まで・上は速く下はゆっくり・屋根の下では上げない。?k520=0 で前）
    if (K520) {
      const C = camera.position, ux = target.x - C.x, uz = target.z - C.z, L2 = ux * ux + uz * uz;
      let need = 0;
      // 12/13 クラウド 戸次川の持ち主（alloc_prof：毎コマ全兵の for…of の作り捨て 237KB／40コマ）：番号読みに（同じ順・同じ答え）
      if (L2 > 0.25) for (let oi = 0, OS = rt.army.units; oi < OS.length; oi++) {
        const o = OS[oi];
        if (o === u || !o.alive || o.dying || o.gone || o.isStruct || !o.mesh?.visible) continue;
        const ox = o.pos.x - C.x, oz = o.pos.z - C.z;
        if (ox * ox + oz * oz > 6.25) continue;
        const s = (ox * ux + oz * uz) / L2, r = o.mounted ? 0.95 : 0.5, top = o.pos.y + (o.mounted ? 3.25 : 2.2);
        if (s > 0.6) continue;
        let goal;
        if (s <= 0 || ox * ox + oz * oz < r * r) {
          if (ox * ox + oz * oz >= r * r) continue;
          goal = top + 0.15;
        } else {
          const gx = ox - ux * s, gz = oz - uz * s;
          if (gx * gx + gz * gz >= r * r) continue;
          goal = (top + 0.1 - target.y * s) / (1 - s);
        }
        if (goal > C.y && C.y > o.pos.y - 0.3) need = Math.max(need, goal - C.y);
      }
      need = Math.min(1.6, need);
      if (need > 0.01 && this.camBlockHit(target, _cQ.set(C.x, C.y + need, C.z)) !== null) need = 0;
      this.allyLift = (this.allyLift || 0) + (need - (this.allyLift || 0)) * Math.min(1, dt >= 0.5 ? 1 : dt * (need > (this.allyLift || 0) ? 6 : 1.5));
      if (this.allyLift > 0.005) C.y += this.allyLift;
    }
    // 11/19 kaito「何この画角」（本能寺の御殿の渡り廊下・表門の方を向いた所）：壁と柱に寄せられ、描く直前の体よけ（clearCameraBody）でも逃げ場が無く、
    //   カメラが頭から〇・九m 内に残って、背と肩と柄が画面の下半分を塞いだ。その間は一人称の目へ〇・三秒でなめらかに移り、兜と胴を描かない（fpHide）。
    //   戻すのは、肩越しの所が頭から一・四m より離れた間が〇・六秒続いた時（戻ってすぐ畳まれたら待ちを倍に・四秒まで）。座った本人・馬上は掛けない
    {
      const dHead3 = this.camPos.distanceTo(target), dDraw = this.drawCamD ?? 9;
      // 1/02 kaito2 フル五（文句の束7 残り 3「頭の真上に居る」・docs/specs/k0102_kame_ue.md）：四方が塞がった所では、目が横へは 0〜0.7m しか離れないのに高さだけ残り（忍城の門の脇：離れ 0.5m・足から 3.4m 上・見下ろし 63 度）、
      //   頭からの離れ（斜めの長さ）は 0.9m を越えるので畳まれず、頭のてっぺんと地面だけの画が続いた。横の離れが 0.8m 内で頭より 1.3m 以上 上に居る時は、横の離れで畳みを決める（?k0102ue=0 で前）
      const ueHd = Math.hypot(this.camPos.x - target.x, this.camPos.z - target.z), dHead = K0102UE && ueHd < 0.8 && this.camPos.y - target.y > 1.3 ? ueHd : dHead3;
      this.drawCamD = null;   // 描いたコマの値は一度だけ使う（描かない間に古い値で入らない）
      const canFp = u.alive && !this.mounted && !(u.jinchu && !u.jinchu.standing) && dt < 0.5;
      if (!canFp) this.closeFp = false;
      else if (!this.closeFp && (this.closeFpK || 0) < 0.02 && Math.min(dHead, dDraw) < (rt.def.closeFpNear || 0.9) && ((this.occK ?? 1) < 0.7 || this.bodyHeld)) {   // 壁で畳まれている時だけ（味方の体で寄った時は掛けない）
        this.closeFpNeed = rt.t - (this.closeFpOut ?? -99) < 1.5 ? Math.min(4, (this.closeFpNeed || 0.6) * 2) : 0.6;
        this.closeFp = true; this.closeFpT = 0;
      } else if (this.closeFp) {
        this.closeFpT = dHead > Math.max(1.4, (rt.def.closeFpNear || 0.9) + 0.5) ? (this.closeFpT || 0) + dt : 0;   // K698：def.closeFpNear（屋内の戦）で寄りの閾を上げた時は戻りも遠く   // 一人称の間は描いた所が目にあるので、肩越しの所だけで見る
        if (this.closeFpT > (this.closeFpNeed || 0.6)) { this.closeFp = false; this.closeFpOut = rt.t; }
      }
      const goal = this.closeFp ? 1 : 0;
      this.closeFpK = reduceMotion() || dt >= 0.5 ? goal : (this.closeFpK || 0) + Math.sign(goal - (this.closeFpK || 0)) * Math.min(Math.abs(goal - (this.closeFpK || 0)), dt / 0.3);
      this.roomFpBlend = !k1456 && this.closeFpK > 0.01;   // K1456（12/27）：一人称の目へは移らない＝兜と胴を描いたまま（下の topPos）
    }
    const ck = (this.closeFpK || 0) * (this.closeFpK || 0) * (3 - 2 * (this.closeFpK || 0));
    if (K795) {
      // カメラに触れていない間だけ（自分で回せばすぐ止める）。自動カメラの設定が切れていても、畳まれた一人称は自分で選んだ画でないので向け直す
      if (!this.closeFp || (this.lookIdle || 0) <= .7 || this.aiming || this.lock || this.mounted) { this.fpWallYaw = null; this.fpWallT = 0; }
      else {
        if ((this.fpWallT = (this.fpWallT || 0) - dt) <= 0) {
          this.fpWallT = .25;
          // 今の向きの一・二m 先が空いていれば選び直さない。塞がれていれば、今の向きから左右へ広げて二m 空いた向きを選ぶ
          const view = this.yaw + (this.camYawOff || 0), from = _k795A.set(u.pos.x, target.y, u.pos.z);
          const shut = (a, len) => { _k795B.set(from.x + Math.sin(a) * len, from.y, from.z + Math.cos(a) * len); return this.camBlockHit(from, _k795B) !== null; };
          if (shut(view, 1.2)) {
            this.fpWallYaw = null;
            for (const off of K795_TRY) if (off && !shut(view + off, 2)) { this.fpWallYaw = this.yaw + off; break; }
          }
        }
        if (this.fpWallYaw != null) {
          const d = angleDiff(this.yaw, this.fpWallYaw);
          if (Math.abs(d) < .02) this.fpWallYaw = null;
          else this.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 1.2);   // 一秒に七十度ほど・ゆっくり
        }
      }
    }
    // K1456（12/27）：一人称へ移ると本人が画面から消えるので、代わりにカメラを頭の上へ逃がす（本人は必ず画の中。?k1456=0 で前）
    if (ck > 0.001) { if (k1456) camera.position.lerp(this.topPos(dt, u), ck); else { camera.position.lerp(this.eyePos(dt, dir), ck); u.fpk = ck; } }
    // 体よけで斜め後ろに留めている間は、四歩先を見る（十二歩先だと本人が画面の横の外になった。箕作 129・144 秒）
    // def.camLookFar：戦が始めだけ目を高く引く時（樫井の畷）、見る先を前へ延ばして下を向きすぎない（遠くの敵が上の地図の裏へ上がらない）
    const look = _cLk.copy(target).addScaledVector(dir, this.bodyHeld ? 4 : 12 + (def.camLookFar || 0)).addScaledVector(right, side);
    { const df = rt.army.duel?.foe; if (this.duelHK > .001 && df) look.lerp(_cTmp.set(df.pos.x, df.pos.y + 0.4, df.pos.z), .8 * this.duelHK); }
    // K365 クラウド36（箕作の柵際：戦の寄せが壁を避けて本人の横へカメラを置くと、前を見たままで本人が画面の横の外になった）。
    //   当たりで真後ろから三十五度より横へ外れた時だけ、本人の四歩先を見る（自分で回した向きの時は真後ろなので変わらない）
    {
      const ox = target.x - this.camPos.x, oz = target.z - this.camPos.z, ol = Math.hypot(ox, oz);
      if (ol > 0.3 && (ox * fx + oz * fz) / ol < 0.82) look.set(target.x + ox / ol * 4, look.y, target.z + oz / ol * 4);
    }
    // 座った本人は、見る先を本人の二歩半先の膝の高さへ下げる（座った姿と前の客を一つの画に入れる。本能寺の前夜の茶席）
    if (seatDrop > 0.3) look.lerp(_cTmp.set(target.x + fx * 2.5, u.pos.y + 0.45, target.z + fz * 2.5), Math.min(1, seatDrop / 0.62));
    if (ck > 0.001) look.lerp(k1456 ? _cTmp.set(u.pos.x, u.pos.y + 1.4, u.pos.z) : _cTmp.copy(camera.position).addScaledVector(dir, 12), ck);   // 一人称へ寄る間は目の向き（見ている方）を見る
    camera.up.copy(_WORLD_UP);
    camera.lookAt(look);
    // 画角は固定（走る・駆ける・打たれるで変えない）
    if (Math.abs(camera.fov - this.fovWant) > 0.05) { camera.fov += (this.fovWant - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
    // 通常の三人称も手前を〇・三五メートル切り、直前を横切る矢の拡大を防ぐ。
    { const nw = ck > 0.5 ? 0.05 : ((F12NEAR_Q || globalThis.__apx?.f12near) && !isTouch ? 0.25 : 0.35);   // 12/24 F12 ?f12near=1（パソコンだけ）は 0.25m（こちらの道が戦の三人称）
      if (camera.near !== nw) { camera.near = nw; camera.updateProjectionMatrix(); } }   // 一人称の間は目の前の手と刀を切らない
    // 足もとを画面の下の端の近くへ置く所まで、目線だけを上げ下げする（位置は動かさない）
    {
      camera.updateMatrixWorld();
      const footY = this.camTY - ((this.mounted ? 1.7 + RIDE.y : 1.58) - seatDrop) * bodySc;
      // K365 クラウド36（伏見の開戦・cloud-19）：前が上り坂だと、足を画面に入れる見下ろしで目の前の斜面と塀だけが映り、
      //   坂の上の戦場が見えなかった。上り坂ほど、足でなく胸を画面の下に置く所まで目線を上げる（ゆっくり切り替える）
      const riseAhead = (cameraGroundAt(W, u.pos.x + fx * 10, u.pos.z + fz * 10) - u.pos.y) / 10;
      const upGoal = Math.max(this.duelHK || 0, Math.min(1, (riseAhead - 0.08) / 0.15));   // 一騎打ちで相手が切岸の上の間も、胸を画面の下に置いて上を見せる
      this.upFrameK = (this.upFrameK ?? upGoal) + (upGoal - (this.upFrameK ?? upGoal)) * Math.min(1, dt * 2);
      const upK = this.upFrameK;
      _cQ.set(u.pos.x, footY + 1.2 * bodySc * upK, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
      if (_cQ.z < -0.5) {
        const half = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
        const a = Math.atan2(_cQ.y, -_cQ.z), b = Math.atan((-0.88 + 0.13 * upK) * half);
        let r = Math.max(-0.5, Math.min(0.5, a - b));
        // K365 クラウド36（箕作 11・62・209秒ほか）：物に当たって頭の後ろ一・二m まで寄ると、足の見下ろしが〇・五で止まり、
        //   胸まで画面の下へ外れて本人が写らなかった（描かずの見張り cam_audit.mjs）。足が入らない時も胸だけは画面の下の方へ入れる
        if (r <= -0.5) {
          _cQ.set(u.pos.x, footY + 1.2 * bodySc, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
          if (_cQ.z < -0.3) r = Math.min(r, Math.max(-1.0, Math.atan2(_cQ.y, -_cQ.z) - Math.atan(-0.6 * half)));
        }
        r *= (1 - (this.duelHK || 0) * 0.85) * (1 - ck);   // 一人称へ寄る間は足もとの見下ろしを掛けない。一騎打ちで相手が切岸の上の間は、足もとより相手を画の中ほどに
        // 12/25 クラウドせ：手前の兵を越す持ち上げ（K520 allyLift・最大 1.6m）の間も、ここで足を画の下の端へ合わせ直すので 0.25 秒で九度ほど下を向き、
        //   遠くの軍勢が画面の上へ外れていた（手取川 馬廻へ寄る 37〜55m で画面の兵 52→6 が一・五秒）→ 持ち上げで増えた見下ろしの八割は戻す（足は画の下の端の近くまで下がってよい・?k1225al=0 で前）
        if (K1225AL && this.allyLift > 0.005 && ck < 0.01) {
          const hd = Math.max(1, Math.hypot(camera.position.x - u.pos.x, camera.position.z - u.pos.z)), h = camera.position.y - footY;
          r += Math.max(0, Math.atan2(h, hd) - Math.atan2(h - this.allyLift, hd)) * 0.8;
        }
        if (MK1227G && r < 0 && !globalThis.__apx?.mk1227gOff) {
          camera.getWorldDirection(_mk7D);
          const p0 = Math.asin(Math.max(-1, Math.min(1, -_mk7D.y)));   // 回す前の下向き
          if (p0 - r > MK7_DOWN) {
            _cQ.set(u.pos.x, u.pos.y + (this.mounted ? 1.2 + RIDE.y : 1.2) * bodySc, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
            if (_cQ.z < -0.3) r = Math.max(r, Math.min(Math.min(0, Math.atan2(_cQ.y, -_cQ.z) - Math.atan(-0.75 * half)), p0 - MK7_DOWN));
          }
        }
        camera.rotateX(r);
        // K365 クラウド36（越前の本道の坂・cloud-50 の写真：画面の八割が斜面）：急な上り坂では胸を下に置いても、
        //   目の前の斜面が画を埋めて坂の先（行き先・敵）が見えなかった。坂の二十m 先の地面の一・五m 上が画の上の方（〇・二五）に
        //   入るまで目線を上げる。胸が画の下の方（〇・六二）より下へ出る所で止める（位置は動かさない）
        if (upK > 0.05 && ck < 0.5) {
          camera.updateMatrixWorld();
          const ax = u.pos.x + fx * 20, az = u.pos.z + fz * 20;
          _cQ.set(ax, cameraGroundAt(W, ax, az) + 1.5, az).applyMatrix4(camera.matrixWorldInverse);
          if (_cQ.z < -1) {
            let extra = (Math.atan(0.25 * half) - Math.atan2(_cQ.y, -_cQ.z)) * upK;
            if (extra > 0) {
              _cQ.set(u.pos.x, footY + 1.2 * bodySc, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
              if (_cQ.z < -0.3) extra = Math.min(extra, Math.atan2(_cQ.y, -_cQ.z) - Math.atan(-0.62 * half));   // 胸は画の下の端まで下げず、上半身が入る所（〇・六二）で止める（越前一向一揆 t10 で頭だけになった）
              if (extra > 0) camera.rotateX(Math.min(extra, 0.5));
            }
          }
        }
      }
    }
    this.clearCameraBody(camera);
    // K365 クラウド36（比叡山の山道 151・205・236 秒・全戦の測り直し）：段を駆け下りた・味方の頭の上へ上げた直後に
    //   カメラが本人より四〜六m 高く残り、胸が画面の下・横へ外れて本人が写らなかった。位置は変えず、
    //   胸が画の枠の外へ出た時だけ、枠の内の端（〇・八五）まで目線を回して入れる（中にある間は何もしない）
    if (!this.cine && !this.camShot) {
      camera.updateMatrixWorld();
      _cQ.set(u.pos.x, u.pos.y + (this.mounted ? 1.2 + RIDE.y : 1.2) * bodySc, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
      // 頭の真上近く（横一m 内）に寄った時は、胸がカメラのほぼ真下でも見下ろして入れる（信貴山の北の門 135〜138 秒：頭の上二・三m から前を見て本人が写らなかった）
      const nearTop = Math.hypot(camera.position.x - u.pos.x, camera.position.z - u.pos.z) < 1 && camera.position.y > u.pos.y + 1.8;
      if (_cQ.z < -0.8 || (nearTop && _cQ.y < 0 && _cQ.z < 0.6)) {
        const half = Math.tan(camera.fov * Math.PI / 360) / camera.zoom, lim = 0.85;
        const ay = Math.atan2(_cQ.y, -_cQ.z), ly = Math.atan(lim * half);
        if (Math.abs(ay) > ly) camera.rotateX(ay - Math.sign(ay) * ly);
        const ax = Math.atan2(_cQ.x, -_cQ.z), lx = Math.atan(lim * half * camera.aspect);
        if (_cQ.z < -0.8 && Math.abs(ax) > lx) camera.rotateOnWorldAxis(_WORLD_UP, -(ax - Math.sign(ax) * lx));
      }
    }
    // 戦ごとの一時の構図（木津川口の大筒の狙い 12/26 など）：その間だけ戦の定義が目を置く。返す値が偽なら何もしない
    this.aimCamOn = !!def.aimCamera?.(rt, camera, dt);
    return true;
  }

  // 地形を避けて横へ移った後も、本人とその前方を同じ構図へ戻す。
  framePlayerCamera(camera, dt = 0) {
    const u = this.u;
    // 固定カメラは画角も見下ろしも変えない（戦ごとの補正の後から呼ばれても）
    if (this.camFixed) return;
    if (!u.alive || u.naka || this.fpK >= .01 || this.aiming || this.camShot || this.cine ||
        this.rt.over || this.overHold || this.rt.game?.photo) { this.frameFov = 0; return; }
    // 壁・切岸で近寄った戦は、全身を無理に収めず、補正済みの前方の視線を保つ。
    if (this.rt.def.selfFrameMinDistance && Math.hypot(camera.position.x - u.pos.x,
        camera.position.z - u.pos.z) < this.rt.def.selfFrameMinDistance) { this.easeFrameFov(camera, 0, dt); return; }
    const scale = u.mesh?.scale.y || 1;
    _cTmp.set(u.pos.x, u.pos.y + (1.25 + (this.mounted ? RIDE.y : 0)) * scale, u.pos.z);
    // 見下ろしが深い時（後ろの高い地形・馬上の持ち上げ）は、地面と壁が許す所までカメラを下げる。
    // 見上げの口がある戦は、さらに胸の高さ近くまで下げて上を見せる。
    {
      const cp = camera.position, hd = Math.hypot(cp.x - u.pos.x, cp.z - u.pos.z);
      const lookReq = this.lookGoal(camera) != null;
      const maxDown = lookReq ? Math.min(this.rt.def.camMaxDown ?? CAM_MAX_DOWN, .1) : (this.rt.def.camMaxDown ?? CAM_MAX_DOWN);
      let drop = 0;
      if (hd > 1.6) {
        const goalY = Math.max(_cTmp.y + hd * Math.tan(maxDown), cameraGroundAt(this.rt.world, cp.x, cp.z) + .65);
        if (cp.y > goalY + .05) {
          _cFr.set(cp.x, goalY, cp.z);
          if (!terrainCameraClamp(this.rt.world, _cTmp, _cFr) && this.camBlockHit(_cTmp, _cFr) === null) drop = cp.y - goalY;
        }
      }
      const k = reduceMotion() || !dt || dt >= .5 ? 1 : Math.min(1, dt * 2.5);
      this.camDrop = (this.camDrop || 0) + (drop - (this.camDrop || 0)) * k;
      cp.y -= Math.min(this.camDrop, drop);
    }
    camera.up.copy(_WORLD_UP);
    camera.lookAt(_cTmp);
    // 本人の胸を画面の下三分の一へ置き、上へ奥の乱戦・大軍の層と空を残す（Ghost of Tsushima の肩越し）
    camera.rotateX(Math.atan(.26 * Math.tan(camera.fov * Math.PI / 360) / camera.zoom));
    camera.updateMatrixWorld();
    // 戦ごとの見上げ（def.camLookAt・def.camLookUp）と、後ろの高い地形での見下ろし止め（def.camMaxDown）。
    // 本人の足と頭が画面に残る所まで目線だけを上げる。位置は動かさない。
    const tilt = this.lookTiltFor(camera, scale, dt);
    if (tilt > .001) { camera.rotateX(tilt); camera.updateMatrixWorld(); }
    const feetM = tilt > .001 ? .84 : .74, headM = tilt > .001 ? .84 : .78;
    // 物にふさがれて背へ寄った時（1m ほど）、全身を収めようと真下を向いて広角にしない。
    //   見下ろしを 22 度までに留め、肩から上と前の乱戦を写す（足が切れてもよい）。
    const hdNow = Math.hypot(camera.position.x - u.pos.x, camera.position.z - u.pos.z);
    // 見上げの口がある戦でも、今その口が効いていない時（本能寺の堂の内など）は 22 度で留める。
    //   前は口の定めがあるだけで留めが外れ、堂の内で背へ寄った視点が 36 度見下ろして本人が足だけになった（11/18 cloud-50 の 190 秒）
    if (hdNow < 3 && !this.rt.def.selfFrameMinDistance && !(tilt > .001 || this.lookGoal(camera) != null)) {
      camera.getWorldDirection(_cLow);
      const p1 = Math.asin(Math.max(-1, Math.min(1, _cLow.y))), p2 = Math.max(-.38, Math.min(-.06, p1));
      if (p2 !== p1) { camera.rotateX(p2 - p1); camera.updateMatrixWorld(); }
      this.easeFrameFov(camera, 0, dt);
      return;
    }
    // 壁を避けて視点が寄った時も、頭と足に余白が残る画角まで広げる。
    // 視点の位置は保ち、地形や建物を突き抜けない。作業用の点は使い回す。
    let fit = 0;
    for (let i = 0; i < 2; i++) {
      const height = i ? (this.mounted ? 3.6 : (u.bodyHeight || 1.72) + .35) * scale : 0;
      _cQ.set(u.pos.x, u.pos.y + height, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
      if (_cQ.z >= -.1) continue;
      fit = Math.max(fit, Math.abs(_cQ.y) / (-_cQ.z * (i ? headM : feetM)),
        (Math.abs(_cQ.x) + .45 * scale) / (-_cQ.z * camera.aspect * .86));
    }
    // def.maxFramedFov：狭い廊下で広角にすると柱と梁が額縁になる戦（本能寺）だけ、広げる上限を下げる。
    //   既定は設定の画角の 1.3 倍まで（魚眼のように奥の軍勢が小さく遠のかない）
    const framedFov = Math.min(this.rt.def.maxFramedFov ?? (this.fovWant || camera.fov) * 1.3, Math.atan(fit * camera.zoom) * 360 / Math.PI);
    this.easeFrameFov(camera, framedFov, dt);
  }

  // kaito_now ①（11/19「室内でカメラの画角が揺れない」）：壁よけでカメラが寄る・離れるたび、
  //   全身を収める広げ（framedFov）がそのコマで跳ね、背へ 3m を切る所では広げが消えて戻りを繰り返し、
  //   画角と目線（rotateX は画角に依る）が細かく揺れていた。広げはなめらかに寄せ、戻りはさらにゆっくり。
  easeFrameFov(camera, target, dt) {
    const cur = this.frameFov || 0;
    const k = reduceMotion() || !dt || dt >= .5 ? 1 : Math.min(1, dt * (target > cur ? 5 : 1.5));
    this.frameFov = cur + (target - cur) * k;
    if (this.frameFov > camera.fov + .02) {
      camera.fov = this.frameFov;
      camera.updateProjectionMatrix();
    }
  }

  // 目線を上げる量（ラジアン）。戦の定義の口：
  //   camLookAt: {x, z, y?|up?} か (rt, u) => 点|null … 見上げたい点（y が無ければ地面＋up）。前方 ±70 度の内だけ効く
  //   camLookUp: 数 か (rt, u) => 数 … 目線の上げ（水平から上へのラジアン）
  //   camMaxDown: 数 … 見下ろしの上限（既定 0.24 ≒ 14 度）。後ろの地形が高くカメラが持ち上がった時に効く
  // 上げすぎて本人の足が切れないよう、画角を 1.2 倍（maxFramedFov まで）に広げて収まる所で止める。
  // 戦の定義が求める見上げの角度（無ければ null）。yaw を渡さない時は今の向きで測る
  lookGoal(camera, yaw) {
    const def = this.rt.def, u = this.u, cp = camera.position;
    if (!def.camLookAt && !def.camLookUp) return null;
    if (yaw == null) { camera.getWorldDirection(_cLow); yaw = Math.atan2(_cLow.x, _cLow.z); }
    let goal = null;
    const pt = typeof def.camLookAt === 'function' ? def.camLookAt(this.rt, u) : def.camLookAt;
    if (pt) {
      const dx = pt.x - cp.x, dz = pt.z - cp.z, h = Math.hypot(dx, dz);
      if (h > 1 && Math.abs(angleDiff(Math.atan2(dx, dz), yaw)) < 1.22) {
        const py = pt.y ?? this.rt.world.heightAt(pt.x, pt.z) + (pt.up || 0);
        goal = Math.atan2(py - cp.y, h);
      }
    }
    const lu = typeof def.camLookUp === 'function' ? def.camLookUp(this.rt, u) : def.camLookUp;
    if (lu) goal = Math.max(goal ?? -9, lu);
    return goal;
  }

  lookTiltFor(camera, scale, dt) {
    const def = this.rt.def, u = this.u, cp = camera.position;
    camera.getWorldDirection(_cLow);
    const p0 = Math.asin(Math.max(-1, Math.min(1, _cLow.y))), yaw = Math.atan2(_cLow.x, _cLow.z);
    const lg = this.lookGoal(camera, yaw);
    const goal = Math.max(-(def.camMaxDown ?? CAM_MAX_DOWN), lg ?? -9);
    let want = Math.max(0, goal - p0);
    if (want > 0) {
      // 足の線が画面の下の端（広げた画角の 84%）に来る所までに留める
      const cap = Math.max(camera.fov, Math.min(def.maxFramedFov ?? 100, (this.fovWant || camera.fov) * 1.2));
      const edge = Math.atan(.84 * Math.tan(cap * Math.PI / 360) / camera.zoom);
      for (let i = 0; i < 2; i++) {
        const height = i ? (this.mounted ? 3.6 : (u.bodyHeight || 1.72) + .35) * scale : 0;
        _cLow.set(u.pos.x, u.pos.y + height, u.pos.z).applyMatrix4(camera.matrixWorldInverse);
        if (_cLow.z >= -.1) continue;
        want = Math.min(want, Math.max(0, Math.atan2(_cLow.y, -_cLow.z) + edge));
      }
    }
    // なめらかに寄せる（動きを減らす設定・コマ落ちではすぐ合わせる）
    const k = reduceMotion() || !dt || dt >= .5 ? 1 : Math.min(1, dt * 3);
    this.lookTilt = (this.lookTilt || 0) + (want - (this.lookTilt || 0)) * k;
    return Math.min(this.lookTilt, want + .02);
  }

  // 川・浅瀬の中にいるか（足音と蹄の音を水の音に替える）
  inWater() {
    const u = this.u, W = this.rt.world;
    return !NAKA.cur && W.inWaterAt(u.pos.x, u.pos.z, u.pos.y);
  }

  // 一人称の目の位置（ならし・歩みの揺れ・柵や塀へのめり込み止め）
  // K1456：壁際の逃げ場。本人の後ろ→斜め→横→前の順に、頭からの線が空き・家の中でなく・戦ごとの描く直前の寄せ（clampDrawCamera）にも
  //   動かされない所を選ぶ。選んだ所が使える間は替えない（〇・二秒ごとに一本だけ確かめる）。どこも空かなければ頭の上〇・九m
  topOk(u, c) {
    const yaw = this.yaw + (this.camYawOff || 0) + c[0], W = this.rt.world;
    _topB.set(u.pos.x - Math.sin(yaw) * c[1], u.pos.y + c[2], u.pos.z - Math.cos(yaw) * c[1]);
    if (this.camInSolid(_topB) || _topB.y < W.heightAt(_topB.x, _topB.z) + .65) return false;
    if (W.clampDrawCamera) { const cam = this._topCam || (this._topCam = new THREE.PerspectiveCamera()); cam.position.copy(_topB); W.clampDrawCamera(cam); if (cam.position.distanceToSquared(_topB) > .01) return false; }
    _topA.set(u.pos.x, u.pos.y + 1.5, u.pos.z);
    return this.camBlockHitNow(_topA, _topB) === null && (W.cameraBlockFraction?.(_topA, _topB) ?? null) === null;
  }
  topPos(dt, u) {
    if ((this.topT = (this.topT || 0) - dt) <= 0 || !this.topAt) {
      this.topT = 0.2;
      if (!this.topGoal || !this.topOk(u, this.topGoal)) this.topGoal = TOP_TRY.find((c) => this.topOk(u, c)) || TOP_UP;
      if (!this.topAt) this.topAt = this.topGoal.slice();
      if (this.topGoal === TOP_UP) this.topT = 1;   // どこも空かない所では、探し直し（線が多い）は一秒に一度
    }
    const g = this.topGoal, a = this.topAt, k = Math.min(1, Math.max(0, dt) * 6);
    for (let i = 0; i < 3; i++) a[i] += (g[i] - a[i]) * k;
    const yaw = this.yaw + (this.camYawOff || 0) + a[0];
    return _topP.set(u.pos.x - Math.sin(yaw) * a[1], u.pos.y + a[2], u.pos.z - Math.cos(yaw) * a[1]);
  }

  eyePos(dt, dir) {
    const u = this.u;
    const raw = this.eyeRaw(_cQ);
    // 足もとからのずれでならす（歩く速さで横に遅れない）。揺れを切った時は上下を強くならす
    const off = raw.sub(u.pos);
    const calm = true;   // 一人称も歩みで目を揺らさない（T）
    if (!this.eyeOff) this.eyeOff = off.clone();
    else if (dt >= 0.5) this.eyeOff.copy(off);
    else {
      const kh = Math.min(1, dt * 14), kv = Math.min(1, dt * (calm ? 2.5 : 10));
      this.eyeOff.x += (off.x - this.eyeOff.x) * kh;
      this.eyeOff.z += (off.z - this.eyeOff.z) * kh;
      this.eyeOff.y += (off.y - this.eyeOff.y) * kv;
    }
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    // 馬上は目を少し高く・前へ（馬の頭が画面の下へ下がり、狙う相手が真ん中に見える）
    // 徒歩は目を頭の骨の少し後ろへ（頭は描かない）。前へ出すと、構えた手と槍が目の 16cm 先に来て画面の下へ切れていた（kaito 11/1 E「一人称で槍と手が見えない」）
    const fe = this.mounted ? 0.12 : -0.2;   // 11/13 K207：徒歩は目をさらに 10cm 後ろへ（手と槍が画面の下の端で控えめに。kaito「手は控えめに下の端」）
    const eye = _cE.set(u.pos.x + this.eyeOff.x + fx * fe, u.pos.y + this.eyeOff.y + (this.mounted ? 0.16 : this.towerFP ? 0.5 : 0.05), u.pos.z + this.eyeOff.z + fz * fe);
    if (BAJOU && this.mounted) bajouEye(this, eye, _cQ.copy(this.eyeOff).add(u.pos), dt);   // 12/30 馬上の一人称：鞍の上の決まった所・揺れは一割五分
    // 12/08 K828（kaito 12/07「馬が透明になる」）：馬上で前へ屈む構え（駆け足）と目の前寄せで、目が鞍の上でなく馬の肩（き甲・首の付け根の骨）の真上まで出て、
    //   首が目の真下に隠れ、前を見ると耳と頭だけ・下を見ると胴が無いように見えた。目は馬の首の付け根の骨より 0.25m 後ろ（鞍の上）に留める（?k828=0 で前）
    if (this.mounted && K828) {
      const wb = this.horse?.userData.horse?.real?.bones?.BN_Neck_00_06_06;
      if (wb) {
        wb.getWorldPosition(_k828W);
        const wx = _k828W.x - u.pos.x, wz = _k828W.z - u.pos.z, wl = Math.hypot(wx, wz);
        if (wl > 0.05) {
          const over = ((eye.x - u.pos.x) * wx + (eye.z - u.pos.z) * wz) / wl - (wl - 0.25);
          if (over > 0) { eye.x -= wx / wl * over; eye.z -= wz / wl * over; }
        }
      }
    }
    // 11/17 K361①：櫓の上（towerFP）は目を四十五センチ上げ、囲いの板の上から外の地面と囲みの兵を見下ろす（目が板と同じ高さで空しか見えなかった）
    // 歩みの小さな上下（画面の揺れの設定を守る）。馬上は鞍の弾みがそのまま出るので足さない
    const sp = Math.hypot(u.vel.x, u.vel.z);
    if (!calm && !this.mounted && sp > 0.5) {
      this.bobT += dt * (sp > 5 ? 11 : 8);
      const ba = Math.min(1, sp / 3.7) * (sp > 5 ? 0.024 : 0.016);
      eye.y += Math.sin(this.bobT) * ba;
      // 左右の足に体重が移る揺れと、踏み出しの小さな傾き
      eye.x += -fz * Math.sin(this.bobT * 0.5) * ba * 0.7; eye.z += fx * Math.sin(this.bobT * 0.5) * ba * 0.7;
      this.fpRoll = Math.sin(this.bobT * 0.5) * ba * 0.12;
    } else this.fpRoll = calm ? 0 : (this.fpRoll || 0) * Math.exp(-dt * 6);
    // 柵・塀・建物へ目が入り込まないよう、体の芯から目の少し先までを調べて手前で止める
    const from = _cFr.set(u.pos.x, eye.y, u.pos.z);
    const ahead = _cAh.copy(eye).addScaledVector(dir, 0.3);
    const hit = this.camBlockHit(from, ahead);
    if (hit !== null) {
      const len = from.distanceTo(ahead);
      const d = Math.max(-0.2, len * hit - 0.3);
      eye.copy(from).addScaledVector(_cTmp.copy(ahead).sub(from).normalize(), d);
    }
    // 柵のすぐ内：馬防柵の上の横木（1.45m）がちょうど目の高さを塞ぐので、少し背を伸ばして横木の上の隙間から前を見る
    this.fenceT = (this.fenceT || 0) - dt;
    if (this.fenceT <= 0) {
      this.fenceT = 0.25;
      this.nearFence = false;
      if (!this.mounted) for (const st of this.rt.army.structs) {
        if (!st.alive || st.opened || !st.seg || !/柵/.test(st.name || '')) continue;
        const [ax, az, bx, bz] = st.seg, dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((eye.x - ax) * dx + (eye.z - az) * dz) / (dx * dx + dz * dz || 1)));
        const x = ax + dx * t, z = az + dz * t;
        if (Math.hypot(x - eye.x, z - eye.z) < 1.4 && (x - eye.x) * dir.x + (z - eye.z) * dir.z > 0 && Math.abs(eye.y - (this.rt.world.heightAt(x, z) + 1.45)) < 0.35) { this.nearFence = true; break; }
      }
    }
    this.fenceLift = (this.fenceLift || 0) + ((this.nearFence ? 0.2 : 0) - (this.fenceLift || 0)) * Math.min(1, dt * 4);
    eye.y += this.fenceLift + uttaEye(this, eye, dir, dt);   // K1889：手前の味方・船べりで狙いの先が見えない時
    const g = (NAKA.cur ? u.pos.y : groundAt(this.rt.world, eye.x, eye.z, u.pos.y)) + 0.3;
    if (eye.y < g) eye.y = g;
    return eye;
  }
}
