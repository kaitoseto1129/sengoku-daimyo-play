// 戦場の頭上の印（全戦。kaito 10/23 稲生 40・41・46）
//   共通の敵は赤い▼（12/10 kaito。?k1209tri=0 で前の刀）、味方は旗。頭の上に固定し、近くの兵を覆わない。
//   武将：見える所にいる名のある武将全員の名（味方は金・敵は赤の縁）と、今の行動に関係する体力の棒
//   形と材質は戦ごとに一度だけ作り、毎コマ new しない。
import { NA7 } from './k1756_c1.js';
import { K1496 } from './k1495_iro.js';
import * as THREE from 'three';
import { ATARU } from './ataru_foe.js';
import { F73HUD, f73SignVis } from './f73_hud.js';   // 12/27 F73 ?f73hud
import { setPersonLabel, roleName } from './person_label.js';
import { steadyPoint } from './steady_screen.js';
import { sightScreenUnit, inouSignHeight, cameraWallBlocked, sightPoint, nearSignVeiled, K256 } from './battle_sight.js';
const distSignP = { x: 0, y: 0, z: 0 };
import { markedEnemy } from './mission_pin.js';
import { enemyKnown } from './battle_intel.js';
import { reduceMotion } from './settings.js';
import { isEn } from './i18n.js';
import { uchijiniUp } from './battle_uchijini.js';   // K1325⑨：真ん中の討ち死にの札が出ている将
import { VIEW, safeInsets } from './viewport.js';
const K0102FST = typeof location !== 'undefined' && /[?&]k0102fst=1(&|$)/.test(location.search);   // 既定は切。hud_cards.js が _triT を読むのは ?k0102tri=1 の時だけ＝二つ一緒に使う
// 12/10 クラウドわ（おかしい所 521 設楽原「『土屋昌次 討ち死に』『馬場信春 討死』と討ち死にの札の書き方が二通り」）：
//   真ん中の札（battle_uchijini・K401 kaito の例「長宗我部信親 討ち死に」）に合わせ、頭上の名札も「〇〇 討ち死に」に（?k521=0 で前の「　討死」）
const DEAD_TAG = typeof location !== 'undefined' && /[?&]k521=0(&|$)/.test(location.search) ? '　討死' : '　討ち死に';
import { ARMY_NEAR, ARMY_P, ARMY_REAL_P, ARMY_REAL_R, DIST_FAKE_NEAR } from './world_army_shader.js';
import { f72Inst } from './f72_rows.js';   // 12/19 F72（?f72rows=1 の時だけ）：数だけ書いた写しの束は、その数までだけ GPU へ送る
const F44CF = !(typeof location !== 'undefined' && /[?&]f44cf=0(&|$)/.test(location.search));   // 12/12 司令塔の認めで既定入り（?f44cf=0 で前）   // 12/12 F44（K564 記憶：止めた戦をつかむ物を手放す）
// 12/11 kaito 実機 21「敵武将の名前は赤く」：敵の名札の字を赤に（全戦・?k1211_21=0 で前）
// 物差し 12/12 問5（全ての敵兵に最初の一人から赤い印）：筋書きが斬らせない（noTarget）敵でも、本人の 15m 内に来たら印を付ける（真田の控え・山道の僧兵など。?k1212mk=0 で前）
const K1212MK = typeof location === 'undefined' || !/[?&]k1212mk=0(&|$)/.test(location.search);
const K1211_21 = typeof location === 'undefined' || !/[?&]k1211_21=0(&|$)/.test(location.search);
// K1558：名の札も負傷の知らせと同じ作り（墨の地・くすんだ朱と金の二重の縁・明朝）。敵の名は赤のまま（K1211 の21）。?try=1 の端末だけ・?k1558=0 で前
const K1558 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1558');
// 12/16 クラウドか（重さ全戦共通・桶狭間 CPU の写し 60〜90秒）：頭上の印の札避けが、兵ごと・札ごとに DOMRect の left/right/top/bottom（読むたび本の外の呼び）を読み、
//   fieldSignsTick の自分の時間の一番（30秒で 53ms）だった。札の四角は半秒ごとに新しい並びになるので、並びが替わった時だけ数の表へ写して読む（避ける所は同じ・?k1216sr=0 で前）
const K1216SR = typeof location === 'undefined' || !/[?&]k1216sr=0(&|$)/.test(location.search);
let fsRSrc = null, fsRN = 0, fsRBox = new Float64Array(64);
function fsRectBox(rs) {
  if (rs === fsRSrc && rs.length * 4 === fsRN) return fsRBox;
  const n = rs.length * 4;
  if (fsRBox.length < n) fsRBox = new Float64Array(n * 2);
  for (let i = 0, j = 0; i < rs.length; i++, j += 4) { const r = rs[i]; fsRBox[j] = r.left - 24; fsRBox[j + 1] = r.right + 24; fsRBox[j + 2] = r.top - 4; fsRBox[j + 3] = r.bottom + 28; }
  fsRSrc = rs; fsRN = n;
  return fsRBox;
}

const CAP = 360, BARS = 12, NAMES = 24, GLOW = 8, HOT = 16;
// 武将の名は戦場の名のある武将全員に常に出す（kaito 11/1）。遠くても読める所まで。
const NAME_R = 170;
const hotM = Array.from({ length: HOT }, () => new THREE.Matrix4()), hotLife = new Float32Array(HOT), hotTone = new Float32Array(HOT);
// 文句の束18（12/27 kaito2・文句表 11 件「名札が主人公の体・左の動かす輪に重なる」「名札が大きな黒い箱」）：名札の置き場の避ける四角に、本人の体（足〜頭）と
//   携帯の左下の動かす輪の所を足す（当たる間は出さない・離れれば出る）。携帯の横（高さ 500 点以下）は名札の字を 20→15 点・上の余白を 12→5 点に。?try=1 か ?mk1227r18=1 の陰（?mk1227r18=0 で前）
//   1/02 立身（束18 (a) の続き）：体と輪を避ける分（MK18）は皆の既定へ（index.html の MK に 'mk1227r18'・?mk1227r18=0 で前）。場面を作る物差し nafuda_mae.js で 大河内 体に重なる名札 14→0／88・天王寺 1→0／32。
//   携帯の字 20→15 点（MK18F）は kaito の目の前に字を変えないので、前の旗（?try=1 か ?mk1227r18=1）の陰のまま
const MK18F = typeof location !== 'undefined' && /[?&](try=1|mk1227r18=1)(&|$)/.test(location.search) && !/[?&]mk1227r18=0(&|$)/.test(location.search);
const MK18 = typeof globalThis.__k71off === 'function' ? !globalThis.__k71off('mk1227r18') : MK18F;
const F59NA = typeof location === 'undefined' || !/[?&]f59na=0(&|$)/.test(location.search);   // 12/26 戸次川の持ち主：描く act の流し 300〜360秒で同じ例外（u.name が null・drawNames）が出て戦の一コマが止まった＝既定を入に（?f59na=0 で前）。   // 12/24 F59：名の無くなった兵の札を飛ばす（下の drawNames）
const FOE_R = 55, FOE_OUT = 62, GEN_R = 60, NEAR_R = 18, NEAR_OUT = 22;
const BAR_FOE = new THREE.Color(0xe8452c), BAR_ALLY = new THREE.Color(0x3f8fe6), BAR_BG = new THREE.Color(0x14120f);   // 11/12 kaito 天王寺 遊び5-2：味方は青・敵は赤（全戦共通）
const STATE = new WeakMap();
const dummy = new THREE.Object3D(), v = new THREE.Vector3(), headPos = new THREE.Vector3();
const signAt = new THREE.Vector3();
// 体を描かない距離では印も出さない。地形の見通しだけでは、描画側で消した兵を拾ってしまう。
function lightEnemyBodyVisible(A, p, i) {
  const U = A.U || {}, info = A.body.geometry.attributes.aInfo;
  const seed = info ? info.getX(i) : 1;
  const cameraD = Math.hypot(p.x - ARMY_P.value.x, p.z - ARMY_P.value.y);
  const nearD = Math.min(cameraD, Math.hypot(p.x - ARMY_REAL_P.value.x, p.z - ARMY_REAL_P.value.y));
  if (cameraD < (U.uNear || ARMY_NEAR).value || nearD < (U.uRealNear || ARMY_REAL_R).value - 5 * seed ||
      nearD < (U.uFakeNear || DIST_FAKE_NEAR).value + 30 * seed) return false;
  // 後詰の出発待ちと縁の間引きも、体を描く時と同じ兵ごとの値で判定する。
  const host = A.body.geometry.attributes.aHost?.getX(i) || 0;
  if (host) {
    const edge = (U.uFakeNear || DIST_FAKE_NEAR).value;
    const t = edge > 0 ? Math.max(0, Math.min(1, (cameraD - edge) / (edge * .18))) : 1;
    if (cameraD < edge || seed > t * t * (3 - 2 * t) * (host < 0 ? (U.uHostIn?.value ?? 1) : 1)) return false;
  }
  return !(U.uUnavailable?.value > .5 && Math.max(Math.abs(p.x), Math.abs(p.z)) < (U.uMoveLim?.value ?? 176) + 40);
}
// 近い軽い兵の所属印。人の形や実兵の人数を増やさず、既存の印の束を使う。
function drawLightEnemySigns(rt, s, A, n, cam, q) {
  const body = A.body, me = rt.player.u;
  if (!body?.visible || body.userData.lod?.allHidden) return n;
  const matrices = body.instanceMatrix.array;
  const count = Math.min(A.n, body.count);
  const seenAt = A._signSeenAt || (A._signSeenAt = new Float64Array(A.n));
  const seen = A._signSeen || (A._signSeen = new Uint8Array(A.n));
  const range = rt.def.lightEnemySignRange ?? 60;
  for (let i = 0; i < count && n < CAP; i++) {
    if (A.taken?.[i] || A.hid?.[i] > 0) continue;
    const j = i * 16;
    if (Math.abs(matrices[j]) + Math.abs(matrices[j + 1]) + Math.abs(matrices[j + 2]) < 0.001) continue;
    signAt.set(matrices[j + 12] + A.off.x, matrices[j + 13] + A.off.y, matrices[j + 14] + A.off.z).applyMatrix4(A.mesh.matrixWorld);
    if ((signAt.x - me.pos.x) ** 2 + (signAt.z - me.pos.z) ** 2 > range * range) continue;
    if (!lightEnemyBodyVisible(A, signAt, i)) continue;
    // 軽い兵も描く時に現在地の地面へ据え直す。移動前の高さで切岸の裏を透視しない。
    signAt.y = rt.world.heightAt(signAt.x, signAt.z);
    // 山城では頭上だけでなく、実際の兵の足場から胴への見通しを確かめる。
    if (rt.def.lightEnemySignVisible && !(seenAt[i] > rt.t - .34 && seenAt[i] <= rt.t)) {
      seenAt[i] = rt.t;
      seen[i] = rt.def.lightEnemySignVisible(rt, signAt) ? 1 : 0;
    }
    signAt.y += A.kinds?.[i] === 5 ? 3.2 : 2.25;
    if (rt.def.foeSignBehindAlly && behindAllyAt(rt, cam, me, signAt.x, signAt.y + .15, signAt.z)) continue;
    v.copy(signAt).applyMatrix4(cam.matrixWorldInverse);
    if (v.z >= 0) continue;
    if (!(seenAt[i] > rt.t - .34 && seenAt[i] <= rt.t)) {
      seenAt[i] = rt.t;
      seen[i] = cameraWallBlocked(rt, cam.position, signAt, cam.position.y, signAt.y) ? 0 : 1;
      // おかしい所「印」256 ほか：軽い兵も坂の向こう・濃い煙や霧の中なら印を伏せる（?k256=0 で前）
      if (seen[i] && K256 && nearSignVeiled(rt, cam.position, signAt, cam.position.y, signAt.y, signAt.y - (A.kinds?.[i] === 5 ? 2.3 : 1.35))) seen[i] = 0;
    }
    if (!seen[i]) continue;
    // 軽い兵にも戦ごとの上限を適用し、実兵と異なる大きさの印を出さない。
    const pixels = rt.def.enemySignMaxPixels > 0 ? Math.min(22, rt.def.enemySignMaxPixels) : 22;
    const size = pixels * -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5] * .34);
    dummy.position.copy(signAt); dummy.quaternion.copy(q); dummy.scale.setScalar(size); dummy.updateMatrix();
    s.marks.setMatrixAt(n, dummy.matrix);
    // 実兵と同じ枠を再利用するため、前の討死・命中・薄れを引き継がない。
    // 三方ヶ原など通常の野戦には小戦用の属性がない。
    s.marks.geometry.attributes.signLife?.setX(n, 1);
    s.marks.geometry.attributes.signTone?.setX(n, 1);
    s.marks.geometry.attributes.signFade?.setX(n, 1);
    if (s.marks.geometry.attributes.signFocus) s.marks.geometry.attributes.signFocus.setX(n, 0);
    n++;
  }
  return n;
}
const meCam = new THREE.Vector3(), foeCam = new THREE.Vector3();
// 本人の体の後ろ（カメラから見て本人より奥）にいる敵の▼は、本人の背中や兜の上に重なって自分が敵に見える（critic60 山中 32）。
//   カメラの向きで本人の体の幅（横 0.6m・頭の上 0.5m〜足元）に入る奥の敵は印を描かない
function behindPlayer(cam, me, u) {
  meCam.set(me.pos.x, me.pos.y + (me.mounted ? 2.2 : 1.1), me.pos.z).applyMatrix4(cam.matrixWorldInverse);
  if (meCam.z >= -0.3) return false;
  foeCam.set(u.pos.x, headY(u), u.pos.z).applyMatrix4(cam.matrixWorldInverse);
  if (foeCam.z > meCam.z - 0.8) return false;
  const k = meCam.z / foeCam.z;   // 奥の点を本人の深さへ縮めて比べる
  return Math.abs(foeCam.x * k - meCam.x) < 0.6 && foeCam.y * k - meCam.y < (me.mounted ? 1.6 : 1.5) && foeCam.y * k - meCam.y > -1.4;
}

// 12/05 戸次川の持ち主（175秒の写真：坂の上の島津の赤い▼が、手前の長宗我部の幟と指物の真上に乗り、味方に印が付いたように見えた）：
//   本人の三十 m 内の味方の体と指物（旗持ちは幟の高さまで）が手前で頭を隠す奥の敵は、本人を狙う者を除き▼を描かない（見えない敵に▼だけ浮かせない）
const allyCam = new THREE.Vector3();
// 12/31 クラウド v1 K1756-88（kaito「1の任務で守る組がどれか分からない」）：def.guardMarkGroup(rt) が返す「守る組」の頭上に、自分の組の緑▼と同じ形の青▼（近い六人まで・一束）。?v1mg=0 で前
const V1MG = typeof location === 'undefined' || !/[?&]v1mg=0(&|$)/.test(location.search), GUARD_CAP = 6;
const K1228 = typeof location === 'undefined' || !/[?&]k1228=0(&|$)/.test(location.search);
function behindAlly(rt, cam, me, u) {
  if (u.target === me || u.atk?.target === me) return false;
  return behindAllyAt(rt, cam, me, u.pos.x, headY(u) + .3, u.pos.z);
}
// hud_cards.js の字の▼（def.enemyTriangleSigns の戦）も同じ判定を使う
export const foeBehindAlly = (rt, u) => !!(rt.def.foeSignBehindAlly && rt.camera && rt.player?.u && behindAlly(rt, rt.camera, rt.player.u, u));
function behindAllyAt(rt, cam, me, px, py, pz) {
  const s = rt._fsAlly || (rt._fsAlly = { t: -1, c: [] });
  if (s.t !== rt.t) {
    s.t = rt.t; const c = s.c; c.length = 0; const p = me.pos;
    for (const v of rt.army.units) {
      if (c.length >= 240 || !v.alive || v === me || v.team !== me.team || v.isStruct || v.downed || v.camHidden) continue;
      if ((v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2 > 900) continue;
      allyCam.set(v.pos.x, v.pos.y || 0, v.pos.z).applyMatrix4(cam.matrixWorldInverse);
      if (allyCam.z > -1) continue;
      const top = (v.mounted ? 2.6 : 1.75) + (v.banner || v.stdHeld || v.look?.standard ? 3.4 : 0.9);
      c.push(allyCam.x, allyCam.y, allyCam.z, top);
    }
  }
  const c = s.c; if (!c.length) return false;
  foeCam.set(px, py, pz).applyMatrix4(cam.matrixWorldInverse);
  for (let i = 0; i < c.length; i += 4) {
    const az = c[i + 2]; if (foeCam.z > az - 1.5) continue;
    const k = az / foeCam.z, x = foeCam.x * k - c[i], y = foeCam.y * k - c[i + 1];
    if (Math.abs(x) < 0.42 && y > 0.3 && y < c[i + 3]) { rt._fsAllyN = (rt._fsAllyN || 0) + 1; return true; }   // 数は描かずの確かめ用
  }
  return false;
}

const FOE_SIGN_NEAR = { r: 25, n: 5 };   // 頭上の▼（hud_cards・cloud-07 の「近い5人まで」）と数を揃える
// 頭上の交差刀を描く近い敵（一コマに一度だけ選ぶ）。本人を狙う敵は遠くても描く
function foeSignNear(rt, u, me) {
  const o = rt.def.foeSignNear || FOE_SIGN_NEAR, s = rt._fsNear || (rt._fsNear = { t: -1, set: new Set(), c: [] });
  if (s.t !== rt.t) {
    s.t = rt.t; s.set.clear(); const c = s.c; c.length = 0; const r2 = (o.r || 25) ** 2, p = me.pos;
    for (const v of rt.army.units) { if (!v.alive || v.team === me.team || v.isStruct || v.team > 1) continue; const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; if (d < r2) c.push(d, v); }
    for (let k = 0; k < (o.n || 6) && c.length; k++) { let bi = 0; for (let j = 2; j < c.length; j += 2) if (c[j] < c[bi]) bi = j; s.set.add(c[bi + 1]); c.splice(bi, 2); }
  }
  return u.target === me || u.atk?.target === me || s.set.has(u);
}
const general = (u) => !!u.name && !u.isSub && (u.type === 'busho' || u.type === 'samurai' || u.nameTag === true);   // 12/25 クラウド sune：戦が名を出すと決めた足軽の名のある人（u.nameTag・長篠編の鳥居強右衛門）も名札へ。他の戦は今のまま
// u.nameLift：幕や塀の内に立つ将の名を、幕に被らない高さへ上げる（K364 平野の本陣）
// 1/02 kaito2 フル二（自動の目 1/02 本能寺 80 秒「森蘭丸の名札が体から離れて空に浮く」・12/27 から四度「屋根の前の空に浮き、下に体が無い」）：
//   頭上の印の高さは立った人の決め打ち（足もと＋2.1m）で、正座・胡坐の人（u.jinchu の seiza・agura＝humans_motion.js が腰を 0.56m 落とす）は頭が 1.05m なのに札は 2.55m＝そばで見ると 150〜250 画素 上の空に出た。
//   → 座っている人は腰を落とした分（0.6m）だけ印も下げる。立てば元の高さ。?k0102nf=1 の陰（既定は切＝前と同じ）
const K0102NF = typeof location !== 'undefined' && /[?&]k0102nf=1(&|$)/.test(location.search || '');
const suwari = (u) => { const j = u.jinchu; return K0102NF && j && !j.standing && (j.seiza || j.agura) && !u.mounted && u.alive ? 0.6 : 0; };
const headY = (u) => (u.pos.y || 0) + (u.mounted ? 3.05 : 2.1) + (u.nameLift || 0) - suwari(u);

// 一枚の形に暗い外縁と明るい内側を重ね、描画の束を増やさない。
function outlinedSign(points, tone, thin = false) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
  shape.closePath();
  const face = new THREE.ShapeGeometry(shape).toNonIndexed();
  const source = face.getAttribute('position'), positions = [], colors = [];
  for (let layer = 0; layer < 2; layer++) {
    const color = new THREE.Color(layer ? tone : thin ? 0x2a231b : 0x14120f);
    for (let i = 0; i < source.count; i++) {
      const x = source.getX(i), y = source.getY(i);
      positions.push(layer ? x * (thin ? .74 : .68) : x, layer ? .24 + (y - .24) * (thin ? .88 : .82) : y, layer * .001);
      colors.push(color.r, color.g, color.b);
    }
  }
  face.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function build(rt, root) {
  // 12/10 クラウドせ（renraku 12/09 kaito 関ヶ原「敵の印は全部いつもの赤い逆三角形にそろえる（刀の印などを消す）」）：
  //   敵は頭上の赤い▼（味方は青い丸の旗）。形と色で敵味方を分ける。?k1209tri=0 で前の交差した刀。
  const swordSigns = typeof location !== 'undefined' && /[?&]k1209tri=0(&|$)/.test(location.search);
  const tri = outlinedSign(swordSigns ? [
    [-.16,.34],[-.09,.31],[.10,.09],[.13,.12],[.16,.09],[.13,.06],[.17,.02],[.14,0],
    [.10,.04],[.07,.01],[.04,.04],[.07,.07],[0,.15],
    [-.07,.07],[-.04,.04],[-.07,.01],[-.10,.04],[-.14,0],[-.17,.02],[-.13,.06],
    [-.16,.09],[-.13,.12],[-.10,.09],[.09,.31],[.16,.34],[.13,.27],[.03,.19],[-.13,.27],
  ] : K1496 ? [[-.165,.35],[-.05,.338],[.06,.343],[.17,.372],[.105,.265],[.05,.165],[.006,.055],[-.045,.16],[-.1,.26]] : [[-.16,.36],[.16,.36],[0,.06]], K1496 ? 0xcf3a24 : 0xe0261a, swordSigns);
  const triMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, depthWrite: false,
    transparent: swordSigns, opacity: swordSigns ? .82 : 1 });   // 刀の印は少し透かして景色になじませる（B5）
  // 夜や雨の暗い露出で▼が小さな橙に褪せた（critic60 小田原 30）。印は景色の明るさの整えを通さず、いつも同じ赤で描く
  triMat.toneMapped = false;
  // 稲生・桶狭間・森部は旗や兵との奥行きも保つ。奥の▼を手前の味方へ透かさない。
  // 頭上の固定位置と遠方の大きさの上限を保ち、手前の別人へ印を移さない。
  // ほかの戦は奥行きで隠さない（手前の味方の体・旗・槍の陰で敵の▼が全部消えた。11/6 姉川）。壁と山の陰は下の見通しで外す
  triMat.depthTest = !!rt.def.enemySignDepthTest || rt.def.dojo || ['lesson', 'raid', 'ford', 'practice'].includes(rt.def.missionStyle);
  if (!rt.def.missionStyle) {
    tri.setAttribute('signFocus', new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1));
    triMat.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float signFocus;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (signFocus > 0.5 && position.z > 0.0) transformed.xy = vec2(0.0, 0.24) + (position.xy - vec2(0.0, 0.24)) * 0.82;')
        .replace('#include <color_vertex>', '#include <color_vertex>\nif (signFocus > 0.5 && position.z == 0.0) vColor = vec3(1.0, 0.94, 0.8);');
    };
  }
  if (rt.def.missionStyle) {
    tri.setAttribute('signLife', new THREE.InstancedBufferAttribute(new Float32Array(CAP).fill(1), 1));
    // signTone：0＝遠い敵（薄い）、1＝ふつう、2＝槍の届く敵（同じ赤い▼のまま、縁を白・中を濃い赤に。別の印に見せない）
    tri.setAttribute('signTone', new THREE.InstancedBufferAttribute(new Float32Array(CAP).fill(1), 1));
    tri.setAttribute('signFade', new THREE.InstancedBufferAttribute(new Float32Array(CAP).fill(1), 1));
    if (['ford', 'lesson', 'raid', 'practice'].includes(rt.def.missionStyle)) tri.setAttribute('signLoss', new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1));
    triMat.transparent = true;
    triMat.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float signLife;\nattribute float signTone;\nattribute float signFade;\nvarying float vSignA;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nif (position.z > 0.0) { transformed.xy = vec2(0.0, 0.065) + (position.xy - vec2(0.0, 0.065)) * signLife; }')
        .replace('#include <color_vertex>', '#include <color_vertex>\nvSignA = signFade;\nif (signTone > 1.5) vColor = position.z > 0.0 ? vec3(0.42, 0.06, 0.03) : vec3(1.0);');
      shader.fragmentShader = 'varying float vSignA;\n' + shader.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity * vSignA );');
      if (rt.def.missionStyle) {
        // 赤の高さが命の残り。小さな赤い点へ縮めず、黒い空きが増える▼にする。
        shader.vertexShader = 'varying vec3 vSignLevel;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          'if (position.z > 0.0) { transformed.xy = vec2(0.0, 0.065) + (position.xy - vec2(0.0, 0.065)) * signLife; }',
          'vSignLevel = vec3(position.z > 0.0 ? 1.0 : 0.0, position.y, signLife);');
        // 稲生は届く本人だけ白縁へ。森部は通常の赤い▼の色を使う。
        shader.vertexShader = shader.vertexShader.replace('if (signTone > 1.5) vColor = position.z > 0.0 ? vec3(0.42, 0.06, 0.03) : vec3(1.0);',
          ['ford', 'lesson'].includes(rt.def.missionStyle) ? 'if (mod(signTone, 8.0) == 2.0) vColor = position.z > 0.0 ? vec3(0.42, 0.06, 0.03) : vec3(1.0);' :
          // 桶狭間は白い別の印に替えず、同じ赤い▼の横幅だけで届く本人を示す。
          rt.def.missionStyle === 'raid' ? '' :
          'if (mod(signTone, 8.0) == 2.0 || mod(signTone, 8.0) == 6.0) vColor = position.z > 0.0 ? vec3(0.50, 0.16, 0.07) : vec3(1.0);');
        if (rt.def.missionStyle !== 'raid' && rt.def.missionStyle !== 'ford') {
          // 色の値に足した８で近さを分ける。命中の色だけでは遮蔽を避けない。
          // 森部は本人の奥行きを保つ。手前の味方や旗へ敵の印を透かさない。
          // 遠い▼は奥行きを保ち、印の先端は本人の頭上から動かさない。
          shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
            '#include <project_vertex>\nif (signTone > 8.5) gl_Position.z = -0.99 * gl_Position.w;');
        }
        shader.fragmentShader = 'varying vec3 vSignLevel;\n' + shader.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\nif (vSignLevel.x > 0.5 && vSignLevel.y > mix(0.065, 0.245, vSignLevel.z)) diffuseColor.rgb = vec3(0.007, 0.006, 0.005);');
        if (rt.def.missionStyle) shader.fragmentShader = shader.fragmentShader.replace('mix(0.065, 0.245, vSignLevel.z)', 'mix(0.03, 0.26, vSignLevel.z)');
        if (rt.def.missionStyle) {
          // 森部は傷で空いた部分を暗くし、残る赤との面積差をはっきり示す。
          // 稲生の減った部分も暗く空け、一撃ごとの赤の減りを見せる。
          shader.fragmentShader = shader.fragmentShader.replace(
            'diffuseColor.rgb = vec3(0.007, 0.006, 0.005);',
            rt.def.missionStyle === 'lesson'
              ? 'diffuseColor.rgb = vec3(0.007, 0.006, 0.005);'
              : rt.def.missionStyle === 'ford'
              ? 'diffuseColor.rgb = vec3(0.007, 0.006, 0.005);'
              : 'diffuseColor.rgb = vec3(0.007, 0.006, 0.005);');
          // 遠い敵も同じ赤で示す。距離の違いは印の大きさだけで伝える。
          shader.vertexShader = shader.vertexShader.replace(
            'vSignA = (signTone < 0.5 ? 0.55 : 1.0) * signFade;',
            'vSignA = signFade;');
        }
      }
      if (['ford', 'lesson', 'raid', 'practice'].includes(rt.def.missionStyle)) {
        // 残る赤の面積を体力に合わせ、今回失った面だけを短く明るく残す。
        // 同じ▼の中だけで描き、印や描画の束を増やさない。
        shader.vertexShader = 'attribute float signLoss;\nvarying float vSignLoss;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('vSignLevel = vec3(position.z > 0.0 ? 1.0 : 0.0, position.y, signLife);',
          'vSignLevel = vec3(position.z > 0.0 ? 1.0 : 0.0, position.y, sqrt(signLife)); vSignLoss = signLoss;');
        shader.fragmentShader = 'varying float vSignLoss;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
          'diffuseColor.rgb = vec3(0.007, 0.006, 0.005);',
          // 稲生は今削った赤の部分を白く残して閉じる。空振り・防御では出さない。
          rt.def.missionStyle === 'ford'
            ? 'diffuseColor.rgb = vSignLevel.y <= mix(0.03, 0.26, vSignLoss) ? vec3(1.0, 0.9, 0.8) : vec3(0.007, 0.006, 0.005);'
            : rt.def.missionStyle === 'lesson'
            ? 'diffuseColor.rgb = vSignLevel.y <= mix(0.03, 0.26, vSignLoss) ? vec3(1.0, 0.9, 0.8) : vec3(0.035, 0.008, 0.005);'
            : rt.def.missionStyle === 'raid'
            ? 'diffuseColor.rgb = vSignLevel.y <= mix(0.03, 0.26, vSignLoss) ? vec3(1.0, 0.9, 0.8) : vec3(0.007, 0.006, 0.005);'
            : 'diffuseColor.rgb = vSignLevel.y <= mix(0.03, 0.26, vSignLoss) ? vec3(1.0, 0.9, 0.8) : (vSignLevel.z > 0.0 ? vec3(0.22, 0.008, 0.004) : vec3(0.007, 0.006, 0.005));');
      }
      // 稲生は▼全体の赤い面積を残りの命に合わせる。満タン時の黒い帯もなくす。
      if (rt.def.missionStyle === 'lesson') shader.fragmentShader = shader.fragmentShader
        .replaceAll('mix(0.03, 0.26, vSignLevel.z)', '(0.34 * vSignLevel.z)')
        .replaceAll('mix(0.03, 0.26, vSignLoss)', '(0.34 * vSignLoss)');
      if (swordSigns) shader.fragmentShader = shader.fragmentShader.replace('mix(0.03, 0.26, vSignLevel.z)', 'mix(0.03, 0.34, vSignLevel.z)');
      if (rt.def.missionStyle === 'raid' || rt.def.missionStyle === 'ford') {
        // 内側の実寸は .0432〜.322。満タンでも上が欠けて見えるずれを直す。
        // 三角の面積は高さの二乗なので、既存の平方根と合わせて残る命を表す。
        shader.fragmentShader = shader.fragmentShader
          .replaceAll('mix(0.03, 0.26,', 'mix(0.0432, 0.322,');
        // 届いた時も中身は明るい赤のまま。白縁だけで間合いを示す。
        shader.vertexShader = shader.vertexShader.replace(
          rt.def.missionStyle === 'ford' ? 'vec3(0.42, 0.06, 0.03)' : 'vec3(0.50, 0.16, 0.07)',
          'vec3(0.72, 0.06, 0.025)');
      }
    };
  }
  const marks = new THREE.InstancedMesh(tri, triMat, CAP);
  marks.count = 0; marks.frustumCulled = false; marks.renderOrder = 5;
  const circlePoints = [];
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; circlePoints.push([Math.cos(a) * .15, .16 + Math.sin(a) * .15]); }
  // K1228 kaito 12/20：自分の部下の頭に小さな緑の▼（敵の赤い▼と同じ形・倒れたら消える）。?k1228=0 で前（描かない青い丸）
  const circle = K1228 ? outlinedSign([[-.16,.36],[.16,.36],[0,.06]], 0x3fcf5a) : outlinedSign(circlePoints, 0x4f97ea);   // 11/12 遊び5-2：自分の組・味方の印は青
  // 自分の組の印も生成りの細い縁で少し透かし、白い板に見せない（c_banner_ring2）
  const allyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, depthWrite: false, depthTest: false, transparent: true, opacity: .82 });
  if (K1228) { allyMat.toneMapped = false; allyMat.opacity = .95; }   // 12/24 緑が薄い白に写っていた（敵の赤い▼の triMat と同じ扱いに）
  const allies = new THREE.InstancedMesh(circle, allyMat, CAP);
  allies.count = 0; allies.frustumCulled = false; allies.renderOrder = 5;
  const bar = new THREE.PlaneGeometry(1, 0.045); bar.translate(0.5, 0, 0);
  const barMat = new THREE.MeshBasicMaterial({ vertexColors: false, side: THREE.DoubleSide, fog: false, depthWrite: false, depthTest: rt.def.missionStyle !== 'lesson' });
  const bars = new THREE.InstancedMesh(bar, barMat, BARS * 2);
  bars.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BARS * 2 * 3), 3);
  bars.count = 0; bars.frustumCulled = false; bars.renderOrder = 6;
  // 当たった敵の体を一瞬だけ白く光らせる薄い殻（加算・最大八人。形と材質は一度だけ作る）
  const glowGeo = new THREE.CapsuleGeometry(.28, 1.1, 3, 8);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const glow = new THREE.InstancedMesh(glowGeo, glowMat, GLOW);
  glow.count = 0; glow.frustumCulled = false; glow.renderOrder = 4;
  // 守る組の青い▼：その決まりを持つ戦だけ一束（描く回数 +1・守る段だけ）
  let guardGeo = null, guards = null;
  if (V1MG && rt.def.guardMarkGroup) { guardGeo = outlinedSign([[-.16,.36],[.16,.36],[0,.06]], 0x3f86f0); guards = new THREE.InstancedMesh(guardGeo, allyMat, GUARD_CAP); guards.count = 0; guards.frustumCulled = false; guards.renderOrder = 5; guards.visible = false; rt.scene.add(guards); }
  rt.scene.add(marks, allies, bars, glow);
  const box = document.createElement('div');
  box.className = 'field-names'; box.setAttribute('aria-hidden', 'true');
  box.hidden = true;
  // 透明な親枠を画面いっぱいに広げない。札を隠した時に命や任務との重なりとして残さない。
  // 名は頭上の投影位置に置き、実際の札との重なりは下の判定で避ける。
  box.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;overflow:visible';
  const labels = [];
  for (let i = 0; i < NAMES; i++) {
    const e = document.createElement('div');
    e.className = 'field-name';
    e.style.cssText = 'position:absolute;left:0;top:0;padding:12px 8px 3px;border:2px solid var(--iro-kin,#c9a24a);border-radius:3px;background:var(--iro-sumi,#14120f);color:var(--iro-kin-1,#f6ecd2);font-size:20px;line-height:1.4;font-weight:700;white-space:nowrap;text-shadow:0 1px 2px #000;will-change:transform';
    if (MK18F && VIEW.h <= 500 && !rt.def.nameTagCompact) { e.style.fontSize = '15px'; e.style.padding = '5px 6px 2px'; }
    if (rt.def.nameTagFontSize) e.style.fontSize = `${Math.max(15, rt.def.nameTagFontSize)}px`;
    // def.nameTagCompact（陣中・町）：細い縁・小さな余白・13点の札（人の頭のすぐ上に、誰の札か分かる大きさで）
    if (rt.def.nameTagCompact) { e.style.fontSize = '13px'; e.style.padding = '2px 6px 1px'; e.style.borderWidth = '1px'; e._compact = true; }
    if (K1558) { e.style.fontFamily = 'var(--title)'; e.style.fontWeight = '800'; e.style.borderRadius = '2px'; e.style.boxShadow = '0 0 0 1px #c2a25a, 0 3px 10px rgba(0,0,0,.6)'; }
    // 字と、敵の名のある将だけに出す命の棒（kaito 11/2 Q：倒すのが大変な将の残りが見える）
    e._name = document.createElement('span'); e.appendChild(e._name);
    const bar = document.createElement('div');
    bar.style.cssText = 'height:6px;margin:2px -3px 1px;background:rgba(0,0,0,.75);border-radius:2px;overflow:hidden';
    e._hp = document.createElement('div');
    e._hp.style.cssText = 'height:100%;width:100%;background:var(--iro-shu,#e0442c);transform-origin:0 50%;will-change:transform';
    bar.appendChild(e._hp); bar.hidden = true; e._bar = bar; e.appendChild(bar);
    e.hidden = true; box.appendChild(e); labels.push(e);
  }
  (root || document.body).appendChild(box);
  const s = { guards, marks, allies, bars, glow, box, labels, gens: [], at: -1, nearby: [], nearbyAt: -1,
    signPool: Array.from({ length: !!rt.def.missionStyle ? CAP : 0 }, () => ({ matrix: new THREE.Matrix4() })),
    signCandidates: [], groupSigns: [], signCells: new Uint8Array(0) };
  const clean = () => {
    if (guards) { rt.scene.remove(guards); guardGeo.dispose(); guards.dispose?.(); }
    rt.scene.remove(marks, allies, bars, glow);
    glowGeo.dispose(); glowMat.dispose(); glow.dispose?.();
    tri.dispose(); triMat.dispose(); bar.dispose(); barMat.dispose();
    circle.dispose(); allyMat.dispose(); allies.dispose?.();
    marks.dispose?.(); bars.dispose?.(); box.remove();
    // 12/12 F44（?f44cf=1）：名札の div は外しても Hud の控え（hud_cards.js triEls の NodeList）に残り、_it の兵→組→戦をつかんだ。兵を放す
    if (F44CF) for (const e of labels) { if (e._it) { e._it.u = null; e._it.e = null; } e._it = null; }
  };
  if (rt.cleanupTasks) rt.cleanupTasks.add(clean);
  STATE.set(rt, s);
  return s;
}

// 届く本人・命中した本人を先に確保し、重なる所属印だけ畳む。兵や戦闘の判定は変えない。
// 1/02 kaito2 A1：本人から 40m 内の敵は同じ備でも一つに畳まない（出す関所の自動の目「近くの敵の▼無し」の根＝畳み）。既定は切・?k2nfold=1 で入
const K0102EN = !/[?&]k0102en=0(&|$)/.test(globalThis.location?.search || '');
const K2NFOLD = /[?&]k2nfold=1(&|$)/.test(globalThis.location?.search || '');
const signBackFirst = (a, b) => Number(b.hot) - Number(a.hot) || a.distance - b.distance;
function reserveSign(s, left, top, right, bottom, force = false) {
  const cols = s.signCols, rows = s.signRows;
  const x0 = Math.max(0, Math.min(cols - 1, Math.floor(left / 24)));
  const x1 = Math.max(0, Math.min(cols - 1, Math.floor(right / 24)));
  const y0 = Math.max(0, Math.min(rows - 1, Math.floor(top / 24)));
  const y1 = Math.max(0, Math.min(rows - 1, Math.floor(bottom / 24)));
  if (!force) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (s.signCells[y * cols + x]) return false;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) s.signCells[y * cols + x] = 1;
  return true;
}
function sameGroupNear(groups, c) {
  for (let i = 0; i < groups.length; i++) { const g = groups[i];
    if (g.u.group === c.u.group && (g.u.pos.x - c.u.pos.x) ** 2 + (g.u.pos.z - c.u.pos.z) ** 2 < 100 &&
      Math.abs(g.left - c.left) < 64 && Math.abs(g.top - c.top) < 40) return true; }
  return false;
}
function drawOrderedSigns(s) {
  const list = s.signCandidates;
  list.sort(signBackFirst);
  let n = 0;
  const groups = s.groupSigns; groups.length = 0;
  for (const c of list) {
    if (n >= CAP) break;
    // 同じ備の近い集団を一印へ。狙う本人・届く本人・命中の反応は先に残す。
    // K675 Sanae：前は輪の一周ごとに c を掴む閉包を作っていた（JSC は一周ごとに閉じ込めの入れ物も作る）。同じ比べを手で回す
    if (c.hot < 3 && !(K2NFOLD && c.distance < 40) && sameGroupNear(groups, c)) continue;
    if (!reserveSign(s, c.left, c.top, c.right, c.bottom)) continue;
    groups.push(c);
    s.marks.setMatrixAt(n, c.matrix);
    s.marks.geometry.attributes.signLife.setX(n, c.life);
    s.marks.geometry.attributes.signTone.setX(n, c.tone);
    if (s.marks.geometry.attributes.signLoss) s.marks.geometry.attributes.signLoss.setX(n, c.loss);
    s.marks.geometry.attributes.signFade.setX(n++, c.fade);
  }
  s.marks.geometry.attributes.signFade.needsUpdate = true;
  if (s.marks.geometry.attributes.signLoss) s.marks.geometry.attributes.signLoss.needsUpdate = true;
  return n;
}

// 11/15 クラウドか（K286）：いま頭上に出ている武将の名（本物の兵の名札）。軽い備の名札（army_depth_view.js sonaeNames）が
//   同じ名をもう一枚出さないように使う（真田丸の真上で 松平忠直・井伊直孝・前田利光 の名が二枚ずつ並んだ）
// 11/18 22:40 クラウド持ち主（真田丸 874×402 の300秒）：遠い備の名（徳川秀忠・約三百m 先）が、近い本物の将（本多政重）の名札のすぐ下に重なり、
//   「本多政重／徳川秀忠」の二行の一枚に読めた（本多政重は前田の家臣）。いま出ている本物の名札の画面の四角を渡し、軽い備の名はそこに掛かれば出さない
export function fieldNameRects(rt) {
  const s = STATE.get(rt);
  if (!s) return null;
  const out = [];
  for (const e of s.labels) if (e && !e.hidden && e._n) {
    const r = e.getBoundingClientRect();
    if (r.width > 0) out.push({ left: r.left - 6, right: r.right + 6, top: r.top - 6, bottom: r.bottom + 6 });
  }
  return out;
}
export function fieldNamesShown(rt) {
  const s = STATE.get(rt);
  if (!s) return null;
  const out = s.shownNames || (s.shownNames = new Set());
  out.clear();
  for (const e of s.labels) if (e && !e.hidden && e._n) out.add(e._n);
  return out;
}
// 支度で印の形と材質を先に作る（描き方を支度で組むため。11/19 K374）。fieldSignsTick と同じ条件・同じ親
export function fieldSignsPrepare(rt, root) {
  if (!rt?.army || !rt.scene || !rt.camera || rt.def.noFieldSigns) return null;
  return STATE.get(rt) || build(rt, root);
}
const byNearSignScore = (a, b) => a._nearSignScore - b._nearSignScore, byFsD = (a, c) => a._fsD - c._fsD, NO_ARMIES = [];
export function fieldSignsTick(rt, root) {
  if (!rt?.army || !rt.scene || !rt.camera || rt.def.noFieldSigns) return;
  const s = STATE.get(rt) || build(rt, root);
  const cols = Math.ceil(VIEW.w / 24), rows = Math.ceil(VIEW.h / 24);
  if (s.signCols !== cols || s.signRows !== rows) {
    s.signCols = cols; s.signRows = rows; s.signCells = new Uint8Array(cols * rows);
  } else s.signCells.fill(0);
  const goalSign = document.getElementById('goal-sign');
  if (rt.hud.goalSignVisible && goalSign?._rect) {
    const r = goalSign._rect;
    reserveSign(s, r.left - 8, r.top - 8, r.right + 8, r.bottom + 8, true);
  }
  const me = rt.player.u, cam = rt.camera, P = cam.position, q = cam.quaternion;
  const quietSigns = !rt.def.missionStyle && !rt.def.dojo;
  // 敵の▼を近い数人に絞るのは、戦が def.quietFoeSigns を立てた時だけ（九3・11/6 共通の係）。hud_cards の字の▼が出る戦は二重にしない
  // K360⑤（kaito 11/17「敵の頭上の赤い印が消えている」）：11/14 の墨俣の直し（66aba3db74）で、近い四人だけに絞る決まりが全部の野戦の既定になり、
  //   ほかの敵の▼が消えていた。既定は「敵には全員赤い▼」に戻し、絞るのは def.quietFoeSigns を立てた戦（墨俣）だけ
  const quietFoe = !!rt.def.quietFoeSigns;
  const domFoeSigns = !!rt.def.enemyTriangleSigns && !!rt.hud?.enemyTriangles && rt.hud.enemyTriangles.some((e) => !e.hidden);
  const photo = root?.classList?.contains('photo') || rt.player.camShot;
  // 始まりの札が出ている間は▼も名札も重ねない（五4・11/6 共通の係。札の出し方によって introWaiting が立たない戦がある）
  const introEl = s.introEl || (s.introEl = typeof document !== 'undefined' ? document.getElementById('intro') : null);
  // 11/8 critic60 刀根坂（八1「始まりの画面は地面も兵も無い灰色の板に名札だけが浮く」）：戦の時が進み始めるまで名札を出さない
  const hide = photo || rt.hud?.introWaiting || !!(introEl && !introEl.hidden && introEl.firstElementChild) || !(rt.t > 0.5);
  // 稲生・森部は名を任務の一行に集める。空の親枠も隠し、命や任務の札に重ねない。
  // 桶狭間も名前は任務の一行へ集め、頭上には赤い▼だけを残す。
  // 味方の名のある将には名前（kaito 11/5 九の3）。森部・桶狭間も味方の名は出す（敵の名は任務の一行のまま）
  const hideNames = !!hide;
  if (s.box.hidden !== hideNames) s.box.hidden = hideNames;
  // 間合い内の相手・狙う相手・すぐ近くの敵を先に示す。攻撃の判定は変えない。
  const reachableTarget = rt.player.inRange && rt.player.rangeCueTarget?.alive ? rt.player.rangeCueTarget : null;
  // 任務の一行と同じ本人を、大きな頭上印の目当てにする。
  const marked = (!me.alive && rt.killerUnit?.alive ? rt.killerUnit : null) || markedEnemy(rt);
  const crossing = rt.def.missionStyle === 'ford' && !rt.flags.signal && !rt.flags.fordThreat;
  // 攻撃で狙った相手は、倒すまで同じ▼を一段大きく保つ（新しい印は足さない）。
  const lockEnemy = rt.def.autoTargetCamera && rt.player.cameraTargetValid?.(rt.player.cameraTarget) ? rt.player.cameraTarget : null;
  // 森部は命中した本人と討つ武将を先に保つ。次に届く別人へ目当てを移さない。
  const missionEnemy = crossing ? null : marked || (rt.def.missionStyle === 'ford' ? rt.def.missionSignTarget?.(rt) : null) || (rt.def.missionStyle === 'raid' ? reachableTarget : null) || lockEnemy || (rt.def.missionStyle && rt.def.missionStyle !== 'ford' ? rt.def.missionSignTarget?.(rt) : null) || reachableTarget ||
    rt.hud.approachGuideEnemy || rt.hud.attackGuideEnemy || rt.hud.aimGuideEnemy ||
    (rt.player.lock?.alive ? rt.player.lock : null) || rt.missionGuide?.closeEnemy ||
    (rt.guideEnemyShown ? rt.guideEnemy : null);
  // 敵の赤い▼は一人一つ。同じ相手へ別の印を重ねない。
  const actionUnit = rt.hud.actionGuideUnit;
  const focusEnemy = rt.hud.missionDefenseShown ? null : actionUnit ? (actionUnit.team !== me.team ? actionUnit : null) : missionEnemy;
  rt.hud.outlinedEnemy = null;
  const ford = rt.def.missionStyle === 'ford';
  const commander = rt.def.commanderSignTarget?.(rt) || rt.def.commanderTarget?.(rt) || null;
  const lesson = rt.def.missionStyle === 'lesson';
  // 白縁は実際に届く本人だけに使う。追う相手の選択だけでは変えない。
  const practiceGroup = lesson ? rt.def.enemyTriangleGroup?.(rt) : null;
  // 稽古場も同じ▼で所属・間合い・命中を示す。形と描画の束は増やさない。
  const raid = rt.def.missionStyle === 'raid' || rt.def.missionStyle === 'practice';
  s.signCandidates.length = 0;
  // 共通の印は近い敵四人・味方二人まで。行き先の印を優先する。
  // 候補と見通しは五分の一秒ごとに更新し、兵・戦闘の判断には触れない。
  if ((s.nearbyAt <= rt.t || s.nearbyAt > rt.t + .2)) {
    s.nearbyAt = rt.t + .2;
    const list = s.nearby; list.length = 0;
    // 12/01 K738：毎コマの巡りは for…of でなく番号で読む（入れ物を作らない・同じ順・同じ値）
    for (let ui = 0, us = rt.army.units; ui < us.length; ui++) {
      const u = us[ui];
      if (!u.alive || u.gone || u.dying || u.woundOut || u.isPlayer || u.isStruct || u.civ || u.noTarget ||
          u.fleeing || u.group?.routed || u.mesh?.visible === false || u.camHidden || u.team > 1 || u.type === 'dummy' || u.type === 'porter') continue;
      if (u.team !== me.team && (F73HUD ? f73SignVis(rt, u) : rt.def.enemySignVisible?.(rt, u)) === false) continue;
      const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
      const foe = u.team !== me.team;
      if (d > (foe ? 12 * 12 : 6 * 6) ||!sightScreenUnit(rt, u)) continue;
      u._nearSignDanger = foe && d <= 10 * 10 && (u.target === me || u.atk?.target === me || u.swing?.target === me);
      u._nearSignScore = d - (u._nearSignDanger ? 1000 : 0);
      v.set(u.pos.x, headY(u) + .12, u.pos.z).project(cam);
      u._nearSignX = (v.x + 1) * VIEW.w / 2; u._nearSignY = (1 - v.y) * VIEW.h / 2;
      list.push(u);
    }
    list.sort(byNearSignScore);
    let foes = 0, allies = 0, danger = 0;
    for (let i = 0; i < list.length; i++) {
      const u = list[i], foe = u.team !== me.team;
      let overlap = false;
      for (let j = 0; j < i; j++) {
        const other = list[j];
        if (other._nearSignOn && Math.abs(u._nearSignX - other._nearSignX) < 24 && Math.abs(u._nearSignY - other._nearSignY) < 24) { overlap = true; break; }
      }
      u._nearSignOn = !overlap && (foe ? foes < (rt.def.nearbyFoeSignLimit ?? 4) : allies < 2);
      if (u._nearSignOn) { if (foe) foes++; else allies++; }
      u._nearSignLarge = u._nearSignOn && u._nearSignDanger && danger++ < 3;
    }
  }
  const still = reduceMotion();
  const special = ford || lesson || raid, pl = rt.player;
  // 槍（今の武器）の届く距離。攻撃を押せば向き直って届く所まで（player.js の strike と揃える）
  const reachHot = special && pl.weapon !== 'gun' && pl.weapon !== 'bow' && pl.meleeReach ? pl.meleeReach(pl.weapon === 'sword' ? 'slash' : 'thrust') + .35 : 0;
  let n = 0, a = 0, b = 0, hotN = 0;
  const gens = s.gens; gens.length = 0;
  // 11/2：敵の▼が右の任務の字・地図・左の釦に乗らないように、札の四角の中の▼は描かない（雑賀）。四角は四分の一秒ごとに測った物を使う
  // 11/3：稲生・森部・桶狭間も、左上の釦・右上の目標・地図の上の▼は描かない（桶狭間で▼が音・止めるの釦の横と裏に並んだ）
  const signRects = rt.hud?.hudRects ? rt.hud.hudRects() : null;
  const signBox = K1216SR && signRects && signRects.length ? fsRectBox(signRects) : null, signBoxN = signBox ? fsRN : 0;
  // 敵の▼は見通しの届く所まで全員（霧・夜の見通しの上限だけ）
  // 11/10 関所1 設楽原：百六十m 先の豆粒の兵に▼だけが柵の上へ浮き、体の無い印に見えた。戦が def.foeSignRange で縮められる
  const farArmyR = Math.max(170, Math.min(rt.world?.vis ?? 400, 400));
  const farR = rt.def.foeSignRange ?? farArmyR;
  // 12/11 mini JPjoy 重さ：一人分を fsStep へ分けた（一コマ一度の大きな関数が兵の型の違いで最適化の取り消しを繰り返していた。units.js の _unitStep と同じ。中身は同じ・continue は return）
  const fsStep = (u) => {
    // 討ち取りは本人の最後の頭上で空の▼を閉じる。次の敵へ反応を移さない。
    const defeatUntil = lesson ? u.inouDefeatUntil : ford ? u.moribeDefeatUntil : raid ? u.okeDefeatUntil : 0;
    const defeated = special && (!u.alive || u.dying || u.hp <= 0 || u.downed || u.woundOut || u.rearWound) &&
      (defeatUntil || 0) > rt.t && u._inouSignY != null;
    // 倒した本人の頭上で空の▼を閉じてから消す。次の敵へ命中を移さない。
    if (ford && !defeated && u.hp <= 0) return;
    // 退く敵も所属は変わらない。生きた本人の▼を追撃中に消さない。
    // 近くの兵の形が省略されても所属の▼を先に消さない。遠方の見通しは下で調べる。
    if (lesson && !defeated && u.hp <= 0) return;
    if ((!u.alive || u.dying || u.woundOut || u.rearWound || u.downed) && !defeated || u.gone && !(special && defeated) || u.isPlayer || u.isStruct || u.civ || u.type === 'dummy' || u.type === 'porter' || u.team > 1) return;
    const dx = u.pos.x - P.x, dz = u.pos.z - P.z, d2 = dx * dx + dz * dz;
    const foe = u.team !== me.team;
    // 出発前の控えは、所属の印だけを先に出さない。
    if (foe && (F73HUD ? f73SignVis(rt, u) : rt.def.enemySignVisible?.(rt, u)) === false) return;
    // def.foeSignNear = { r, n }：頭上の交差刀は「本人を狙う敵」と「r m 内の近い n 人」だけに描く（描くだけ。近くの敵の選び・狙いには効かせない）。
    //   11/19 k365-cloud-50（越前 874×402 60秒）：柵の前の一揆勢ほぼ全員に赤い交差刀が付き、十あまりが画面を埋めた
    //   全戦の既定にはしない：kaito 11/17（K360⑤「敵の頭上の赤い印が消えている」）で既定は「敵には全員赤い印」。立てた戦だけ（今は無し）
    if (foe && !special && !rt.def.allVisibleFoeSigns && rt.def.foeSignNear && !foeSignNear(rt, u, me)) return;
    // 11/8 critic60 長島（九3・九6）：舟に座って戦えない者（perch・noTarget）は体が舟べりに隠れ、▼だけが川の上に並んで浮いた。岸へ上がってから▼を付ける
    if (foe && u.noTarget && u.perch && u.boatSeat) return;
    // 敵には一人残らず赤い▼（kaito 物差し「敵には全員赤い▼」）。大きな枠一つに絞って周りの敵の▼を全部消すのはやめた（11/6 共通の係・▼）
    //   11/8 critic60 賤ヶ岳・大河内（九3）：字の▼（hud_cards）が付くのは六十m 内の斬れる兵だけ。その外の兵と筋で斬らせない兵まで▼を消していた。字の▼の付く兵だけを外す
    // 12/25 JPjoy：稲生は討った敵だけは字の▼に譲らずここで描く（倒れ際の空の▼。def.inouReactSigns＝?k1225in2=0 で前）
    if (foe && domFoeSigns && u !== focusEnemy && !(rt.def.inouReactSigns && defeated) && !u.noTarget && (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 <= 3600) return;
    if (foe && !defeated && rt.hud?.triShown?.has(u)) return;   // 12/31 iMac JPjoy：近い敵の字の▼（hud_cards.js nearOnly＝森部・墨俣）が出ている兵へ二つ目を描かない
    // 目標の二重印は共通の案内へ任せ、周囲は近い四人までに絞る。
    if (u === rt.hud.actionGuideUnit) return;
    // 巡407：間引く戦は、今の相手・届く本人・命中直後を保ち、周囲は近い四人まで。
    // 兵の姿と戦闘の密度は変えず、所属印だけを畳む。
    if (foe && quietFoe && u !== focusEnemy && u !== reachableTarget && !defeated &&
        !(ford && (u.moribeHitUntil > rt.t || u.moribeBlockUntil > rt.t)) &&
        (!s.nearby.includes(u) || !u._nearSignOn)) return;
    // 大きな案内が出ている時だけ重複を避ける（その本人だけ。周りの敵の▼は残す）。稲生も本人の▼で間合いと命中を返す。
    if (foe && !lesson && !ford && rt.hud.missionEnemyShown && (quietFoe || u === rt.army.missionMarkedEnemy)) return;
    // 一人を追う戦では周囲へ刀を並べず、今の相手の頭上印に絞る。
    if (foe && rt.def.focusEnemySignOnly && (u !== focusEnemy || !rt.hud.missionEnemyShown)) return;
    const playerDistance = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
    if (playerDistance > (foe ? ford || raid ? 170 * 170 : lesson ? (u._fsOn ? FOE_OUT * FOE_OUT : FOE_R * FOE_R) : rt.def.dojo ? FOE_R * FOE_R : !quietFoe ? farR * farR : 40 * 40 : K1228 && u.group?.isPlayerSquad ? 40 * 40 : 6 * 6) && u !== focusEnemy && !defeated) return;
    if (!foe && rt.missionGuide?.marker?.guideTalk && rt.missionGuide.marker.guidePerson?.() === u) return;
    // 稲生も見える敵全員に▼を残す。目当て以外を味方に見せない。
    // 追う本人は大きさ、攻撃が届く本人は白縁で区別する。
    // 追う相手が替わっても、命中した本人の▼を残す。
    const meD2 = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
    // 近くの味方は丸。既存の描画の束と行列を使い、人数や戦い方は変えない。
    if (!foe) {
      if (K1228) {
        const mine = u.group?.isPlayerSquad && u !== me && u.alive !== false && !(u.hp <= 0) && !u.downed && !u.dying && !u.woundOut;
        if (!mine || a >= 8 || meD2 > 40 * 40 || u.fleeing || u.camHidden) return;   // 束で描く兵は mesh を隠すので mesh.visible は見ない
      } else
      // 味方は近い二人の旗だけ。集合先の大きな案内と区別する。
      if (a >= Math.min(2, rt.def.nearbyAllySignLimit ?? 2) || meD2 > 36 || u.fleeing || u.mesh?.visible === false || u.camHidden) return;
      v.set(u.pos.x, headY(u) + .12, u.pos.z).applyMatrix4(cam.matrixWorldInverse);
      if (v.z >= 0) return;
      if (u._allySignAt == null || rt.t >= u._allySignAt || rt.t < u._allySignAt - .2) {
        // 12/24 クラウド直し4：sightScreenUnit は mesh.visible=false を落とすので、束で描く部下に▼が一つも出なかった。見通しだけを調べる（?k1228=0 で前）
        u._allySignSeen = K1228 ? sightPoint(rt, u.pos, 170, true, u.mounted ? 2.4 : 1.6) : sightScreenUnit(rt, u); u._allySignAt = rt.t + .2;
      }
      if (!u._allySignSeen) return;
      const size = 20 * -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5] * .34);
      dummy.position.set(u.pos.x, headY(u) + .12, u.pos.z);
      dummy.quaternion.copy(q); dummy.scale.setScalar(Math.min(K1228 ? .9 : 2, size * (K1228 ? .7 : 1))); dummy.updateMatrix();
      s.allies.setMatrixAt(a++, dummy.matrix);
      return;
    }
    // 小戦の対象を覚える。所属の赤い▼は周囲の敵にも残す。
    const practiceEnemy = practiceGroup && u.group === practiceGroup && u.hp > 0 &&
      !u.fleeing && !u.downed && !u.woundOut && !u.rearWound && !u.dying;
    // 届く予告は実際に攻撃できる一人だけ。横や背後の敵まで同時に強調しない。
    const hot = foe && reachHot > 0 && u.alive && ((ford || lesson || raid) ? u === reachableTarget : meD2 <= reachHot * reachHot);
    // 森部の印は自分が届く相手と命中だけを示す。敵の予備動作は本人の動きで見せる。
    // 近い敵は人数・重なり・体の描画省略で消さない。距離は本人から測り、境に幅を持たせる。
    const nearBase = rt.def.foeNearSignRange ?? NEAR_R;
    const nearRadius = u._fsNearOn ? nearBase + (NEAR_OUT - NEAR_R) : nearBase;
    const near = foe && (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 < nearRadius * nearRadius;
    u._fsNearOn = near;
    // 桶狭間は実際に描く▼の先端まで壁を調べる。低い別の点で所属の印だけ消さない。
    const signY = raid || ford ? u.pos.y + inouSignHeight(u) : headY(u);
    if (near) {
      // 壁だけを五分の一秒ごとに調べる。画面端や霧による出入りを混ぜない。
      if (u._fsNearAt == null || rt.t < u._fsNearAt - .2 || rt.t >= u._fsNearAt) {
        u._fsNearSeen = !cameraWallBlocked(rt, P, u.pos, P.y, lesson ? u.pos.y + inouSignHeight(u) : signY);
        // おかしい所「印」256 ほか：坂の向こう・濃い煙や霧で体の見えない近い敵に印だけ浮かせない（battle_sight.js nearSignVeiled・?k256=0 で前）
        if (u._fsNearSeen && K256 && !defeated && nearSignVeiled(rt, P, u.pos, P.y, lesson ? u.pos.y + inouSignHeight(u) : signY, u.pos.y + (u.mounted ? 1.6 : 0.9))) u._fsNearSeen = false;
        u._fsNearAt = rt.t + .2;
      }
      if (!u._fsNearSeen) return;
    }
    // 体力の横棒だけを遠くに残さず、同じ本人の▼と揃える。
    // 森部は近くても姿を描いていない本人へ▼を浮かべない。見失った相手へはピンが導く。
    // 桶狭間は描いていない体へ印だけを残さない。近い兵も同じ扱いにする。
    if (!defeated && u.camHidden) return;
    if (!ford && !lesson && !raid && u === commander && u === rt.army.missionMarkedEnemy && rt.hud.missionEnemyShown) return;
    if (general(u) && (u === commander && d2 < 180 * 180 || d2 < GEN_R * GEN_R || d2 < GEN_R * GEN_R * 1.3 && s.bound?.includes(u)) && !u.woundOut) { u._fsD = d2; gens.push(u); }
    // 間引かない戦の敵は、画面に見える体にだけ付ける（五分の一秒ごとに見通し。霧や坂の陰の体に▼だけ浮かせない）
    if ((quietSigns || !special && !rt.def.dojo) && foe && !quietFoe && !near) {
      if (u.mesh?.visible === false || u.camHidden) return;   // 退く敵も敵のまま（追い討ちの間も▼を消さない）
      if (u._fsSeenAt == null || rt.t >= u._fsSeenAt || rt.t < u._fsSeenAt - .2) { u._fsSeen = sightScreenUnit(rt, u); u._fsSeenAt = rt.t + .2; }
      if (!u._fsSeen) return;
    } else if (quietSigns && !(foe && !quietFoe) && !(u === commander && rt.def.foeMarkVisible?.(rt, u)) && (!s.nearby.includes(u) || !u._nearSignOn || meD2 > (foe ? 1600 : 36) || u.fleeing || u.group?.routed || u.mesh?.visible === false || u.camHidden)) return;
    if (quietSigns && !near && u === focusEnemy) {
      if (u._focusSignAt == null || rt.t >= u._focusSignAt || rt.t < u._focusSignAt - .2) {
        u._focusSignSeen = sightScreenUnit(rt, u); u._focusSignAt = rt.t + .2;
      }
      if (!u._focusSignSeen) return;
    }
    // 大きな目標の▼が出ている間は、同じ頭上に通常の印を重ねない。
    if (u === rt.army.missionMarkedEnemy && rt.hud.missionEnemyShown || u === marked && !raid && !lesson && !ford && !rt.def.dojo) return;
    // 近い味方の丸は上で描いたので、遠い味方へ印を増やさない。
    if ((ford || lesson || rt.def.missionStyle === 'raid') && !foe) return;
    // 森部は見える敵全員へ同じ▼を付ける。控えや対岸の兵も所属を変えない。
    // 見通しの上限と揃え、武将だけ印が残る距離の違いをなくす。
    // 桶狭間も見える敵全員に付ける。目当て以外の兵だけ印が消える境を作らない。
    // 注目する相手でも、主人公の体の奥へ重なる所属印は伏せる。
    if (foe && !defeated && behindPlayer(cam, me, u)) return;
    const signRadius = rt.def.dojo ? (u._fsOn ? FOE_OUT : FOE_R) : farR;
    u._fsOn = near || lesson || d2 < signRadius * signRadius;
    if ((foe && u.noTarget && !ford && !raid && !rt.def.foeMarkVisible?.(rt, u) && !(K1212MK && (!ATARU || u.aimOk) && meD2 < 225 && !u.civ && !u.surrender && !u.fleeing && !u.duelW && !u.isCourier)) || !u._fsOn || (special ? s.signCandidates.length : foe ? n : a) >= CAP) return;
    if (foe && !defeated && rt.def.foeSignBehindAlly && behindAlly(rt, cam, me, u)) return;   // 数の上限の後で見る（遠い全員に味方の陰を照らさない）
    // 敵の三角は味方の丸より大きくし、乱戦でも形を読み取れる幅に保つ。
    // 笠や肩が重なる近接戦でも、▼の先端を笠より上に保つ。
    headPos.set(u.pos.x, headY(u) + .12, u.pos.z);
    // 桶狭間も見通しと同じ頭上へ固定し、笠に埋もれさせない。頭の揺れは追わない。
    if (raid) headPos.y = signY;
    // 森部は密集しても笠に埋まらない高さを保つ。
    if (ford) headPos.y = signY;
    // 稲生は共通の見通しとピンの投影に高さをそろえる。
    if (lesson) headPos.y = u.pos.y + inouSignHeight(u);
    if (lesson || raid || ford) {
      if (defeated) headPos.set(u._inouSignX, u._inouSignY, u._inouSignZ);
      else { u._inouSignX = headPos.x; u._inouSignY = headPos.y; u._inouSignZ = headPos.z; }
    }
    // 討った本人が倒れても、閉じる▼を隣の立っている兵へ動かさない。
    // 森部の討ち取りは、倒れ始めた本人の頭上で同じ▼を縮めて消す。
    if (ford) {
      if (defeated && u._moribeSignY != null) headPos.set(u._moribeSignX, u._moribeSignY, u._moribeSignZ);
      else { u._moribeSignX = headPos.x; u._moribeSignY = headPos.y; u._moribeSignZ = headPos.z; }
    }
    // 稲生・森部・桶狭間とも立ち位置の上へ固定し、構えや突きの頭の揺れを追わない。
    v.copy(headPos).applyMatrix4(cam.matrixWorldInverse);
    if (v.z >= 0) return;
    // 森部の討つ武将は近くの兵へ乗り換えず、大きな▼を保つ。
    // 任務の相手とは別でも、実際に今の攻撃が届く一人の▼を横に広げる。
    const readyEnemy = reachableTarget;
    // 追う一人の▼は近づくほど大きくする。足場のピンと同じ本人を示す。
    // 届く一人を大きくし、命中時は縦横に広げて少し保つ。
    // 討つ武将は別の大きさを保ち、任務の相手を見失わせない。
    // 稲生は追う一人を少し大きくし、届く時には幅も広げる。
    // 森部は振りかぶりを小さく、命中を大きく広げる。
    // 森部で探しているだけの敵を、刃が届く敵と同じ大きさにしない。
    // 命中後も大きさを別の時間で保たず、下の一度だけの拡大にそろえる。
    // 桶狭間は目当てを選んでも、周りの敵の所属を示す▼を小さくしない。
    // 森部は追う本人の▼を大きく保つ。届く時の白縁・横広がりは別に返す。
    // 敵の赤い▼は遠くからも見える大きさに（kaito 11/5 BR「敵の赤い▼をもっと大きく」・全戦）
    //   11/8 critic60（八王子・高遠）：狙う一人だけ大きく、ほかは米粒ほどに見えた。遠い敵も八割の大きさまでしか縮めない
    const pixels = !special && foe ? (general(u) ? 42 : u === readyEnemy ? 34 : u === focusEnemy ? 30 : 28) * Math.max(.8, Math.min(1, 1.12 - Math.sqrt(meD2) / 55)) : ford ? Math.max(u === focusEnemy ? 24 : 0, 12 + 4 * Math.max(0, Math.min(1, (36 - Math.sqrt(meD2)) / 18))) :
      // 稲生は遠い兵を小さくし、手前の別人の頭へかぶせない。
      lesson ? (general(u) ? 36 : u === commander ? 30 : u === missionEnemy ? 28 : 14 + 8 * Math.max(0, Math.min(1, (30 - Math.sqrt(meD2)) / 20))) :
      // 目当てと近い敵の読みやすさを保ち、近づくほど同じ▼を滑らかに大きくする。
      // 実際に届いた一人だけ、さらに幅広へ替える。
      // 選び直しで大きさを跳ねさせず、本人までの接近だけを返す。
      raid ? 14 + 10 * Math.max(0, 1 - Math.sqrt(meD2) / 40) :
      foe ? (u === readyEnemy ? 24 : u === focusEnemy ? 22 : 18) : 14;
    // 稲生・森部・桶狭間では命を減らした相手の▼だけを一度大きくし、滑らかに戻す。
    // 頭上の先端は固定し、既存の形・材質・描画の束をそのまま使う。
    // 稲生は命中の形を少し保ってから戻す。連打の合間にも当たった本人が分かる。
    const hitLeft = ((raid ? u.okeHitUntil : lesson ? u.inouHitUntil : u.moribeHitUntil) || 0) - rt.t;
    // 森部は一撃ごとに伸びて戻す。赤の削れ跡は別に残す。
    // 稲生・桶狭間は命中直後の形を保ち、間合いの横広がりと区別できる。
    const hit = foe && special
      // 森部は短い一伸びにし、連打中も次の命中までに戻す。
      ? ford ? Math.min(1, Math.max(0, hitLeft / .4))
        : lesson ? Math.min(1, Math.max(0, hitLeft / .7))
        // 桶狭間も一振りごとに伸びて戻す。削れた面は別に残す。
        : Math.min(1, Math.max(0, hitLeft / .45))
      : 0;
    const reachable = foe && u === readyEnemy;
    // 森部の命中は同じ赤い▼を大きくして示す。空振りでは変わらない。
    // 稲生は「届く＝幅広い▼」「命中＝一度だけ広がる▼」。残りの命は中の赤の面積で示す。
    const pulse = still ? special && hit > 0 ? 1 : 0 : hit;
    // 桶狭間は画面外の▼を端へ寄せない。実際の兵の頭上だけに置く。
    if (foe) {
      // 画面外の兵を端へ寄せると、見えている味方に敵の▼が付いて見える。
      signAt.copy(v).applyMatrix4(cam.projectionMatrix);
      if ((!special || lesson) && (Math.abs(signAt.x) > 1 || Math.abs(signAt.y) > 1)) return;
      // 森部の頭上の▼が画面端で切れ端にならないよう、印の余白を取る。
      // 位置を縁へ移すと別の兵の印に見えるため、端に掛かる時だけ伏せる。
      if (ford && (Math.abs(signAt.x) > 1 - 128 / VIEW.w || Math.abs(signAt.y) > 1 - 128 / VIEW.h)) return;
      if (signRects && signRects.length) {
        const px = (signAt.x + 1) * VIEW.w / 2, py = (1 - signAt.y) * VIEW.h / 2;
        let under = false;
        if (signBox) { for (let j = 0; j < signBoxN; j += 4) if (px > signBox[j] && px < signBox[j + 1] && py > signBox[j + 2] && py < signBox[j + 3]) { under = true; break; } }
        else for (let ri = 0; ri < signRects.length; ri++) { const r = signRects[ri]; if (px > r.left - 24 && px < r.right + 24 && py > r.top - 4 && py < r.bottom + 28) { under = true; break; } }
        if (under) return;
      }
    }
    // 森部・桶狭間の▼は本人の頭上から動かさない。画面外の敵を端へ集めると、
    // 手前の味方の印に見えてしまう。投影後の画面端で自然に切れるようにする。
    // 森部は届く一人だけ横に広げ、命中した時だけ縦にも広げる。
    // 間合いに入っただけの変化と、実際に命を減らした変化を分ける。
    // 稲生・森部は命中後によろめいて間合いを出ても、当たった本人の幅を保つ。
    // 森部の間合いは下で横幅だけに反映し、敵の振りかぶりでは広げない。
    const width = lesson ? Math.max(pixels, hot ? 32 : 0, 32 * pulse) : raid ? pixels + 14 * pulse : pixels;
    // 稲生は遠方でも頭ほどの幅まで。奥の▼だけが大きく並び、別人に付いて見えるのを防ぐ。
    // 間合い・命中の拡大は近くで残し、遠い兵の印は兵と一緒に小さくなる。
    // 基準の高さは間合いで変えず、横幅と命中の縦の伸びは下で別々に反映する。
    // 稲生の▼は実物の大きさをそろえる。近づけば兵と一緒に大きくなり、距離の縮まりが見える。
    // 森部も頭ほどの幅に収め、間合いと命中の拡大は下で一度だけ掛ける。
    // 稲生の追う一人も頭ほどの実寸に収め、奥の印が手前の兵に重なるのを防ぐ。
    // 近くの兵も読みやすい大きさを残し、目前の相手を見失わせない。
    const inouFocus = lesson && (u === missionEnemy || hot || hit > 0 || u.inouBlockUntil > rt.t || defeated);
    // 稲生の目当ては距離に応じて滑らかに大きくし、近さの境目で急に変えない。
    // 目当ての読みやすい幅は残し、実寸の上限で遠い印の膨らみを抑える。
    const inouNear = lesson ? Math.max(0, Math.min(1, (30 - Math.sqrt(meD2)) / 20)) : 0;
    const inouLimit = (inouFocus || u === commander || lesson && general(u) ? .9 : .6) + .7 * inouNear;
    // 桶狭間の遠い印は頭ほどに収め、森部・稲生の間合いと命中の調整も保つ。
    // 森部は遠い印を頭ほどに収め、近づくほど滑らかに広げる。討つ武将は一段大きく残す。
    const moribeNear = ford ? Math.max(0, Math.min(1, (40 - Math.sqrt(meD2)) / 22)) : 0;
    // 最寄りの目当ては同じ▼を一回り大きくする。届く時はさらに横へ広げる。
    const moribeFocus = ford && u === missionEnemy;
    const moribeLimit = (u === commander ? .9 : moribeFocus ? .8 : .6) + .45 * moribeNear;
    // 近い所属印は二十画素、目当てと届く本人は二十四画素、命中した本人は二十八画素を保つ。
    const moribePixelScale = -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5] * .34);
    // 接近中も所属が読める幅を残す。遠方では本人と一緒に小さくする。
    const moribeReadable = (12 + 8 * moribeNear) * Math.max(0, Math.min(1, (70 - Math.sqrt(meD2)) / 30));
    const moribeMinPixels = ford ? Math.max(moribeReadable, (moribeFocus ? 24 : 20) * moribeNear, reachable ? 24 : 0, 28 * pulse) : 0;
    // 稲生の近い敵も携帯で読める幅を保ち、印のない味方と見分けられるようにする。
    // 遠い本人も三角と読める幅を残す。接近の途中で印だけ数画素に潰さない。
    // 七十歩以遠へは滑らかに戻し、近い相手の白縁・命中の伸びと分ける。
    const inouMinPixels = lesson ? Math.max(16 * inouNear,
      (inouFocus ? 18 : 12) * Math.max(0, Math.min(1, (70 - Math.sqrt(meD2)) / 30))) : 0;
    let k = Math.max(Math.max(moribeMinPixels, inouMinPixels) * moribePixelScale,
      Math.min(ford ? moribeLimit : lesson ? inouLimit : raid ? (u === missionEnemy || u === commander ? 1.6 : 1.1) : u === commander || foe && general(u) ? 32 : 3, (lesson || ford ? pixels : width) * moribePixelScale)) *
      (ford || lesson ? 1 : 1 + (pulse > 0 ? 1.2 * pulse : reachable && !raid ? .55 : 0));
    // 道明寺の霧の中でも読める大きさを、専用の字を重ねず共通の▼に指定する。
    if (!special && foe && rt.def.foeSignMinPixels > 0)
      k = Math.max(k, rt.def.foeSignMinPixels * moribePixelScale);
    // 城内の密集でも所属印を消さず、指定された戦だけ画面上の大きさを抑える。
    if (!special && foe && rt.def.foeSignMaxPixels > 0)
      k = Math.min(k, rt.def.foeSignMaxPixels * moribePixelScale);
    dummy.position.copy(headPos);
    dummy.quaternion.copy(q);
    // 振りかぶりでも▼の向きは変えず、誰の頭上かを保つ。
    // 桶狭間も、届く相手は横幅、命中は縦の伸びで区別する。先端は頭上に固定。
    // 桶狭間は届く時は幅だけ、命中時は高さだけを変え、空振りと区別する。
    // 命中の直後に敵がよろけて間合いを出ても、届いた時より小さくしない。
    // 同じ本人の幅を保ち、縦の伸びと赤の減りを読める時間を残す。
    const okePixels = Math.max(pixels, 34 * pulse);
    // 遠い▼は頭ほどの実寸に収め、近くでは読み取りやすい大きさを保つ。
    // 二十五歩以内は大きな上限、四十歩以遠は小さな上限にし、間は滑らかにつなぐ。
    const okeNear = Math.max(0, Math.min(1, (40 - Math.sqrt(meD2)) / 15));
    // 奥の一団は頭ほどの赤い▼で所属を示す。
    // 刃の間合いまで滑らかに広げ、目前でも隣の頭を覆わない大きさに収める。
    const okeClosing = raid ? Math.max(0, Math.min(1, (30 - Math.sqrt(meD2)) / Math.max(1, 30 - reachHot))) : 0;
    // 奥の▼を手前の笠より大きくしない。本人と一緒に育つ大きさで接近を示す。
    // 近づいた一人の強調と、実際に届く時の白縁・横幅は保つ。
    // 追う相手の選び直しで膨らませず、本人との距離で大きさを保つ。
    const okeLimit = u === commander ? 1.1 + .7 * okeNear : .9 + 1 * okeClosing;
    // 携帯では実寸の上限だけだと目前の敵でも数画素に潰れる。
    // 奥は小さく、目前は読みやすい幅を保ち、遠方へは滑らかに実寸へ戻す。
    const okePixelScale = -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5] * .34);
    // どの敵も本人との接近に応じて育つ。目当ての切り替えで縮めず、届く一人だけ横へ開く。
    const okeMinPixels = (14 + 10 * okeClosing) * Math.max(0, Math.min(1, (55 - Math.sqrt(meD2)) / 15));
    // 頭上の先端は動かさず、携帯でも三角と読める幅を保つ。
    // 実寸の上限だけでは三十歩先の印が数画素になるため、画面上の下限を最後に掛ける。
    // 四十歩以内でも下限を少しずつ育て、実寸の上限で同じ大きさに止まらないようにする。
    // 遠景では下限を戻し、先端は本人の頭上に保つ。
    const okeReadable = (12 + 8 * okeClosing) * Math.max(0, Math.min(1, (70 - Math.sqrt(meD2)) / 30));
    const okeScale = raid ? Math.max(okeReadable * okePixelScale,
      Math.min(okeLimit, Math.max(okeMinPixels * okePixelScale, okePixels * okePixelScale))) * (rt.def.foeSignScale ?? 1) : k;
    // 防がれた接触は縦に潰す。傷を与えた時の縦の伸び・赤の減りとは分ける。
    // 森部も、受け止められた本人の▼だけを短く潰す。空振りとは区別する。
    const blocked = special && !(hit > 0) && (ford ? u.moribeBlockUntil : lesson ? u.inouBlockUntil : u.okeBlockUntil) > rt.t;
    // 届くまでの接近で▼が徐々に開く。届いた時の幅広い形とは区別する。
    // 白縁と大きな横幅は実際に届く一人だけ。命中は縦の伸びで返す。
    const inouWidth = lesson && reachable ? 2.6 : lesson && general(u) ? 1 : lesson && u === missionEnemy
      ? .65 + Math.max(0, Math.min(1, 1 - (Math.sqrt(meD2) - reachHot) / 12)) : 1;
    // 桶狭間は遠くで細く、接近するほど開く。刃の間合いへの接近も同じ幅へ反映する。
    // 実際に攻撃が届く本人だけ最大の幅にし、位置・高さは動かさない。
    // 奥の印を横へ広げて手前の別人の笠にかぶせない。
    // 接近の十二歩を同じ▼の幅で返し、届いた瞬間はさらに大きく開く。
    const okeWidth = raid ? reachable ? 1.9 : .7 + .45 * Math.max(0, Math.min(1,
      1 - (Math.sqrt(meD2) - reachHot) / 12)) : 1;
    // 稲生は届く一人の幅をはっきり広げる。命中後も幅を保ち、縦の伸びを見せる。
    // 森部の横幅は届く本人だけ強調する。敵の振りかぶりと混同させない。
    // 命中で押し戻された直後も、届いた時の横幅を保つ。縦の伸びと赤の減りを見せる。
    // 森部は届く本人の幅をはっきり広げ、命中した時だけ縦にも伸ばす。
    // 敵の振りかぶりでは印を伸ばさず、頭上の先端を動かさない。
    // 森部の縦の伸びは命中だけ。敵の振りかぶりを命中の反応と取り違えさせない。
    // 追う相手の選択だけで幅を替えず、届いた瞬間にはっきり広げる。
    const okeApproach = okeWidth;
    // 選択では広げず、最後の十二歩で少し開く。届く本人の横広がりとは分ける。
    const moribeApproach = ford ? .7 + .5 * Math.max(0, Math.min(1,
      1 - (Math.sqrt(meD2) - reachHot) / 12)) : 1;
    // 横幅を抑え、命中の縦長い形を届く時の横長い形と区別する。
    // 命中・防がれた直後も横幅を保ち、縦に潰れる形を命中の伸びと区別する。
    // 森部は接近に応じて徐々に開き、命中の拡大は隣の頭を覆わない幅に収める。
    // 森部は届く瞬間に横幅を開き、隣の頭を覆わない幅に収める。
    // 命中では縦にも伸びる。空振りでは伸びず、防がれた時は縦に潰れる。
    dummy.scale.set(raid ? okeScale * Math.max(okeApproach, pulse > 0 ? 1 + 1.8 * pulse : 0) : ford ? k * Math.max(reachable ? 2 : blocked || pulse > 0 ? 1.5 : moribeApproach, 1 + .5 * pulse) : lesson ? k * Math.max(inouWidth, blocked || pulse > 0 ? 2.6 : 0) : k * (1 + .5 * pulse),
      raid || ford || lesson ? (raid ? okeScale : k) * (blocked ? .55 : 1 + (ford || lesson ? 1.6 : 1) * pulse) : k, raid ? okeScale : k);
    // 敵の振りかぶりでも▼の先端を動かさない。間合いは幅、命中は縦の伸びで返す。
    // 森部・桶狭間はそれぞれの時間で同じ本人の印を閉じる。
    if (defeated) {
      const closing = Math.max(0, Math.min(1, (defeatUntil - rt.t) / .8));
      if (ford || raid || lesson) {
        // 撃破は横幅を残して縦に閉じる。命中後に小さく戻る動きと区別する。
        dummy.scale.x = (raid ? okeScale : k) * 2.2;
        // 森部は縦に潰した形と一秒の閉じ方を保ち、桶狭間は専用の大きさで閉じる。
        dummy.scale.y = ford || lesson ? k * (still ? .25 : Math.min(1, (defeatUntil - rt.t) / (ford ? .8 : 1))) : okeScale * (still ? 1 : closing);
      } else dummy.scale.multiplyScalar(still ? 1 : closing);
    }
    // 目当て以外も刀の形を読める大きさに保つ。
    // 森部は上で決めた間合い・命中の形を保つ。選び直しで同じ大きさへ潰さない。
    // ほかの戦は目当ての一人だけ大きくし、周囲は小さい所属印にそろえる。
    if (special && foe && !ford) {
      const screenScale = -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5]);
      // 当たった本人と倒した本人も読み取れる大きさを保つ。
      // 次の敵へ狙いが移った時、命中と討ち取りを十二画素へ潰さない。
      if (raid) {
        // 最後の大きさ制限でも「届く」の横広がりを保つ。遠い▼で手前の兵を覆わない。
        // 選択された遠い敵も同じ基準。接近で育ち、届いた時だけ横に開く。
        const closing = Math.max(0, Math.min(1, (40 - Math.sqrt(meD2)) / Math.max(1, 40 - reachHot)));
        // 遠くでも読める下限を保ち、接近時の大きさを抑えて届く本人だけ幅広にする。
        // 任務の本人は同じ赤い▼を一回り大きく保つ。白縁は届く時だけ。
        // 接近に応じて育つ形と、届く本人だけの横広がりを保つ。
        const focus = u === missionEnemy ? 1.2 : 1;
        const width = reachable ? 46 : (12 + 14 * closing) * focus;
        const height = (12 + 6 * closing) * focus;
        // 命中で相手が押し戻されても、届いた時より印を細くしない。
        // 受け止めでも届いた本人の幅を保ち、縦に潰れる反応を読めるようにする。
        dummy.scale.x = (hit > 0 || defeated || blocked ? Math.max(width, 46) : width) * screenScale / .34;
        // 命中は横へ広げ続けず、縦の一伸びから戻す。白い削れ跡と残る赤を隠さない。
        const hitPulse = still ? 0 : Math.min(1, Math.max(0, hitLeft / 1.2));
        dummy.scale.y = height * (defeated ? still ? .25 : Math.max(0, Math.min(1, (defeatUntil - rt.t) / .8)) : blocked ? .55 : 1 + 1.6 * hitPulse) * screenScale / .28;
      } else if (lesson) {
        // 傷と討ち取りは、次の敵を選んでも当たった本人の印に残す。
        // 選ばれただけでは大きくしない。接近・届く横幅・命中の縦伸びを最後まで保つ。
        const closing = Math.max(0, Math.min(1, (30 - Math.sqrt(meD2)) / Math.max(1, 30 - reachHot)));
        const width = reachable ? 42 : 12 + 14 * closing;
        const height = 12 + 8 * closing;
        dummy.scale.x = Math.max(width, hit > 0 || defeated || blocked ? 32 : 0) * screenScale / .34;
        dummy.scale.y = height * (defeated ? still ? .25 : Math.max(0, Math.min(1, (defeatUntil - rt.t) / 1)) : blocked ? .55 : 1 + 1.6 * pulse) * screenScale / .28;
      } else if (u === focusEnemy && !defeated || ford && (hit > 0 || defeated)) {
        dummy.scale.x = Math.max(34, Math.min(42, dummy.scale.x * .34 / screenScale)) * screenScale / .34;
        // 討ち取りは横幅だけを保ち、既存の縦に閉じる動きは止めない。
        dummy.scale.y = Math.max(defeated ? 0 : blocked ? 16 : 28, Math.min(40, dummy.scale.y * .28 / screenScale)) * screenScale / .28;
      } else {
        const shrink = Math.min(1, 12 * screenScale / (.34 * dummy.scale.x), 12 * screenScale / (.28 * dummy.scale.y));
        dummy.scale.multiplyScalar(shrink);
      }
    }
    // 森部の印は笠の上に収め、命中後も隣の兵や槍を覆う大きさにしない。
    // 幅広は届く本人、縦の一伸びは命中。残る赤の減りは既存の中身で示す。
    if (ford) {
      const screenScale = -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5]);
      // 手前は描画方式によらず読める幅を保ち、隣の兵を覆わない上限も守る。
      // 接近で同じ印を育て、届く時・命中・防がれた時の横幅を保つ。
      const close = Math.max(0, Math.min(1, (40 - Math.sqrt(meD2)) / Math.max(1, 40 - reachHot)));
      // 追う一人は赤いまま一回り大きくし、黄色いピンから同じ本人へ渡す。
      const focus = u === missionEnemy;
      const width = reachable ? 32 : hit > 0 || defeated || blocked ? 28 : focus ? 24 : 12 + 8 * close;
      dummy.scale.x = Math.max(dummy.scale.x, width * (focus || reachable ? 1 : close) * screenScale / .34);
      // 届く横幅と命中の縦伸びを最後の上限で潰さない。先端は頭上に固定する。
      dummy.scale.x = Math.min(dummy.scale.x, (reachable ? 38 : hit > 0 || defeated || blocked ? 30 : focus ? 26 : 22) * screenScale / .34);
      // 命中の縦伸びを残し、目前でも笠の上に収める。
      const height = 12 + 6 * close;
      dummy.scale.y = defeated ? height * (still ? .25 : Math.max(0, Math.min(1, (defeatUntil - rt.t) / .8))) * screenScale / .28 :
        Math.min(dummy.scale.y, Math.min(hit > 0 ? 32 : 24, height * (blocked ? .55 : 1 + 1.6 * pulse)) * screenScale / .28);
    }
    // 拡大を重ねず、印の先端を本人の頭上に保つ。
    // 主目標の二重印より小さくし、近くの所属だけを伝える。
    // 森部は届く・命中・防がれた反応と、上で決めた周囲の印の大きさを保つ。
    if (foe && !ford && u !== focusEnemy && !defeated) {
      const small = -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5]);
      dummy.scale.x = Math.min(dummy.scale.x, 20 * small / .34);
      dummy.scale.y = Math.min(dummy.scale.y, 17 * small / .34);
    }
    // 注目する本人の反応を保ち、周囲の所属印は笠より小さく収める。
    if (quietFoe && foe) {
      const screenScale = -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5]);
      const active = u === focusEnemy || u === reachableTarget || hit > 0 || defeated || blocked;
      const width = active ? reachable ? 28 : 24 : 10;
      const height = active ? hit > 0 ? 26 : 20 : 9;
      const fit = Math.min(1, width * screenScale / (.34 * dummy.scale.x), height * screenScale / (.34 * dummy.scale.y));
      dummy.scale.multiplyScalar(fit);
    }
    // 森部の画面端では、頭上の先端を保ったまま▼全体が収まる大きさにする。
    // 接近・命中の大きさを決めた後に収め、上端に赤い切れ端だけ残さない。
    if (ford && foe) {
      const px = (signAt.x + 1) * VIEW.w / 2, py = (1 - signAt.y) * VIEW.h / 2;
      if (px <= 2 || px >= VIEW.w - 2 || py <= 2 || py >= VIEW.h - 2) return;
      const toPixels = VIEW.h * cam.projectionMatrix.elements[5] / (-v.z * 2);
      const halfWidth = .17 * dummy.scale.x * toPixels, height = .34 * dummy.scale.y * toPixels;
      const fit = Math.min(1, (px - 2) / halfWidth, (VIEW.w - 2 - px) / halfWidth, (py - 2) / height);
      dummy.scale.multiplyScalar(fit);
    }
    // 雑賀の上限は命中時の横伸びも含めた最後の形に掛ける。
    // 先に k だけを抑えると、その後の拡大で上限を超えて目の前を覆った。
    if (!special && foe && rt.def.enemySignMaxPixels > 0) {
      const limit = rt.def.enemySignMaxPixels * moribePixelScale;
      const fit = Math.min(1, limit / dummy.scale.x, limit / dummy.scale.y);
      dummy.scale.multiplyScalar(fit);
    }
    // 八王子など、普通の敵にも読み取れる大きさを指定した戦は、
    // 所属印の縮小を終えた後で下限を守る。討たれた印の閉じ方はそのまま。
    if (foe && !defeated && rt.def.enemySignMinPixels > 0) {
      const pixelScale = -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5]);
      dummy.scale.x = Math.max(dummy.scale.x, rt.def.enemySignMinPixels * pixelScale / .34);
      dummy.scale.y = Math.max(dummy.scale.y, rt.def.enemySignMinPixels * pixelScale / .28);
    }
    // 稲生は最後の画素下限でも遠い印を膨らませない。奥の林勢と同じ実寸で縮める。
    // 近づく間は滑らかに上限を広げ、届く相手の横幅と命中の伸びを保つ。
    if (lesson && foe) {
      const limit = .6 + Math.max(0, 30 - Math.sqrt(meD2)) * .2;
      dummy.scale.multiplyScalar(Math.min(1, limit / (.34 * dummy.scale.x), limit / (.28 * dummy.scale.y)));
    }
    dummy.updateMatrix();
    if (foe) {
      // 森部も残る命をそのまま赤の面積にし、討った本人は赤を満杯へ戻さず空の▼を閉じる。
      const life = (ford || lesson || raid) && defeated ? 0 : special ? Math.max(0, Math.min(1, u.hp / (u.maxHp || 1))) : Math.sqrt(Math.max(.16, Math.min(1, u.hp / (u.maxHp || 1))));
      // 届く敵の▼は最後に描き、重なった所でも上に出す。
      // 森部は赤い▼の幅で間合い、縦の伸びと中身の減りで命中を示す。
      // 森部の届く本人は横幅、命中した本人は赤い中身の減りと縦の伸びで分ける。
      const justHit = special && hitLeft > (raid ? 1.7 : lesson ? 1.95 : 1.7);
      // 稲生は実際に届く一人だけ白縁にし、命中は縦の伸びと赤の減りで示す。
      // 森部は同じ赤い▼を保ち、届く本人の横幅と命中による中身の減りを残す。
      // 敵の予備動作は本人の動きで見せ、印には命中の反応を残す。
      // 桶狭間は同じ赤い▼を保ち、届く横幅と命中による縦の伸び・赤の減りを分ける。
      // 敵が振りかぶっても、届く予告と自分の命中の反応を金縁で隠さない。
      // 桶狭間は近距離の境を越えても▼を隠さない。壁の見通しは上で確認済み。
      // 森部も実際に届く本人だけ白縁にし、横幅を保つ。中身は赤いまま、命中は縦の伸びと削れ跡で示す。
      const tone = lesson ? (general(u) ? 24 : near ? 8 : 0) + (defeated ? 4 : reachable ? 2 : 1) : ford ? (near ? 8 : 0) + (reachable && !defeated ? 2 : 1) : raid ? 8 + (defeated ? 1 : hit > 0 ? reachable ? 6 : 4 : reachable ? 2 : 1) : justHit ? 3 : hot ? 2 : 1;
      if (special) {
        const c = s.signPool[s.signCandidates.length];
        c.u = u; c.matrix.copy(dummy.matrix); c.life = life;
        if (ford || lesson || raid) {
          const lossLeft = ((lesson ? u.inouDamageUntil : raid ? u.okeDamageUntil : u.moribeDamageUntil) || 0) - rt.t;
          // 稲生は削れた部分をしばらく保ち、次の判断の時にも命中を見届けられるようにする。
          // 森部も連打の合間に同じ本人の傷を読めるようにする。
          // 森部は一瞬の白い削れ跡を閉じ、次の一振りまでに残る赤を見せる。
          const loss = Math.min(1, Math.max(0, lossLeft / .8));
          const before = defeated ? 0 : Math.max(life, Math.min(1, ((lesson ? u.inouHitHp : raid ? u.okeHitHp : u.moribeHitHp) || 0) / (u.maxHp || 1)));
          c.loss = Math.sqrt(life + (before - life) * loss);
        }
        // 届く本人・命中直後・桶狭間で追う本人を、遠い兵の印で覆わせない。
        // 桶狭間は届く本人、命中した本人の順で、遠い任務の敵より上に描く。
        c.hot = ford ? hit > 0 || defeated ? 7 : reachable ? 6 : hot || blocked ? 3 : u === commander || u === missionEnemy ? 1 : 0 : lesson ? reachable && !defeated ? 6 : hit > 0 || defeated ? 5 : blocked ? 4 : u === missionEnemy ? 3 : practiceEnemy ? 2 : 0 : raid ? reachable && !defeated ? 6 : hit > 0 || defeated ? 5 : hot ? 4 : justHit ? 3 : meD2 < 25 * 25 ? u === missionEnemy ? 2 : 1 : 0 : hot;
        if (lesson && general(u)) c.hot = 7;
        c.distance = Math.sqrt(meD2); c.tone = tone;
        // 倒れた敵の印を隣の生きた兵の所属と取り違えさせない。
        c.fade = (ford || raid) && defeated ? Math.max(0, Math.min(1, (defeatUntil - rt.t) / .8)) : 1;
        c.focus = u === rt.hud.actionGuideUnit || u === focusEnemy && !defeated;
        const toPixels = VIEW.h * cam.projectionMatrix.elements[5] / (-v.z * 2);
        const halfWidth = dummy.scale.x * .17 * toPixels, height = dummy.scale.y * .34 * toPixels;
        v.copy(headPos).project(cam);
        const sx = (v.x + 1) * VIEW.w / 2, sy = (1 - v.y) * VIEW.h / 2;
        c.left = sx - halfWidth - 4; c.right = sx + halfWidth + 4;
        c.top = sy - height - 4; c.bottom = sy + 4;
        // 画面外の兵は端へ寄せず、選択枠も使わない。
        if (Math.abs(v.x) <= 1.1 && Math.abs(v.y) <= 1.2 && v.z <= 1) s.signCandidates.push(c);
      }
      else if (special && hot && hotN < HOT) { hotM[hotN].copy(dummy.matrix); hotLife[hotN] = life; hotTone[hotN++] = tone; }
      else {
        signAt.copy(headPos).project(cam);
        const sx = (signAt.x + 1) * VIEW.w / 2, sy = (1 - signAt.y) * VIEW.h / 2;
        // 河田は敵全員の所属を示す。密集した隣の印で間引かず、行き先の札の領域だけは空ける。
        // 壁・霧・画面外・画面の釦との重なりは、上の見通しと投影の判定を通したまま。
        if (foe && rt.def.allVisibleFoeSigns && !special) {
          const r = rt.hud.goalSignVisible && goalSign?._rect;
          if (r && sx + 20 > r.left - 8 && sx - 20 < r.right + 8 && sy + 4 > r.top - 8 && sy - 40 < r.bottom + 8) return;
          // 11/18 クラウド見回り（河田 30秒）：同じ所に十ほどの×が団子に重なった。24px の升に一つだけ（間引きは升の内の重なりだけ）
          if (rt.def.foeSignOnePerCell && !reserveSign(s, sx - 2, sy - 14, sx + 2, sy - 10)) return;
        } else if (!reserveSign(s, sx - 20, sy - 40, sx + 20, sy + 4)) return;
        if (special) {
          s.marks.geometry.attributes.signLife.setX(n, life);
          s.marks.geometry.attributes.signTone.setX(n, tone);
        }
        if (foe) { u._triT = rt.t; if (!K0102FST) u._fsT = rt.t; }   /* 1/02 kaito2 T1：_fsT は敗走兵の足止まり（army_think.js cornerFight）も使う字＝先に▼の時刻が書かれた兵は、逃げ始めても元の所（_fsx）が書かれず、三秒たつと走っている最中でも『止まった』と数えられて振り向く。?k0102fst=1 は _fsT に書かない（遊びが変わるので▼の旗 ?k0102tri とは別の旗） */   // ▼を本当に描いた時刻。字の▼（hud_cards.js）が同じ兵に二つ目を出さないため（重なりで描かなかった兵には付けない）
        s.marks.setMatrixAt(n, dummy.matrix);
        if (s.marks.geometry.attributes.signFocus) s.marks.geometry.attributes.signFocus.setX(n, u === focusEnemy || u === reachableTarget ? 1 : 0);
        n++;
      }
    }
    else s.allies.setMatrixAt(a++, dummy.matrix);
  };
  if (!hide) for (let fsI = 0, fsU = rt.army.units; fsI < fsU.length; fsI++) fsStep(fsU[fsI]);
  // 所属印の重なりだけを畳む。兵と乱戦の密度は保つ。
  if (special) n = drawOrderedSigns(s);
  for (let i = 0; i < hotN && n < CAP; i++, n++) {
    s.marks.setMatrixAt(n, hotM[i]);
    s.marks.geometry.attributes.signLife.setX(n, hotLife[i]);
    s.marks.geometry.attributes.signTone.setX(n, hotTone[i]);
  }
  // 遠くの大軍（addDistantArmy の軽い作り）にも敵なら赤い▼を数個（critic60 姉川 8「対岸の浅井の何百に一つも無い。どれが敵か分からない」）。
  //   隊の幅に沿って三つまで、隊の上に。退いた隊・見えない隊・味方の隊には付けない
  if (!special && !rt.def.dojo && !hide && me.alive) {
    const sides = rt.def.sides;
    for (let ai = 0, as = rt.world?.armies || NO_ARMIES; ai < as.length; ai++) {
      const A = as[ai];
      if (n >= CAP - 3) break;
      if (!A.mesh?.visible || A.rout || !(A.n > 0)) continue;
      const team = A.team ?? (sides && A.mon === sides.b?.mon ? 1 : sides && A.mon === sides.a?.mon ? 0 : -1);
      if (team < 0 || team === me.team) continue;
      const cx = A.mesh.position.x + A.cx + A.off.x, cz = A.mesh.position.z + A.cz + A.off.z;
      const dd = Math.hypot(cx - me.pos.x, cz - me.pos.z);
      if (rt.def.lightEnemyTriangleSigns && (rt.def.lightEnemySignVisible || dd < (rt.def.lightEnemySignRange ?? 60) + (A.hw0 || 10) + (A.hd0 || 5))) {
        n = drawLightEnemySigns(rt, s, A, n, cam, q);
        continue;
      }
      if (dd < 25 || dd > farArmyR) continue;
      const hw = Math.min(A.hw0 || 10, 30), fx = Math.cos(A.facing || 0), fz = -Math.sin(A.facing || 0);
      const k = Math.max(1, Math.min(3, Math.round(hw / 8)));
      for (let i = 0; i < k; i++) {
        const t = k === 1 ? 0 : (i / (k - 1) - .5) * 1.4 * hw;
        const x = cx + fx * t, z = cz + fz * t, y = (rt.world.heightAt ? rt.world.heightAt(x, z) : A.mesh.position.y) + 3.4;
        // 11/10 関所1 設楽原：軽い兵は本人の DIST_FAKE_NEAR（150m）の内に描かれない。その所へ▼だけ浮かせない
        if ((x - me.pos.x) ** 2 + (z - me.pos.z) ** 2 < (DIST_FAKE_NEAR.value + 12) ** 2) continue;
        v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
        if (v.z >= 0) continue;
        // 11/10 関所（金ヶ崎）：丘の向こうの見えない大軍に▼だけが坂に浮いていた。地形・霧に隠れた所には付けない（透明な敵に見せない）。
        distSignP.x = x; distSignP.y = y - 3.4; distSignP.z = z;
        if (!sightPoint(rt, distSignP, farR, true, 3.4)) continue;
        const size = 22 * -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5] * .34);
        dummy.position.set(x, y, z); dummy.quaternion.copy(q); dummy.scale.setScalar(size); dummy.updateMatrix();
        s.marks.setMatrixAt(n, dummy.matrix);
        if (s.marks.geometry.attributes.signFocus) s.marks.geometry.attributes.signFocus.setX(n, 0);
        n++;
      }
    }
  }
  if (s.marks.geometry.attributes.signFocus) { s.marks.geometry.attributes.signFocus.needsUpdate = true; f72Inst(s.marks.geometry.attributes.signFocus, n); }
  s.marks.count = n; s.marks.instanceMatrix.needsUpdate = true; f72Inst(s.marks.instanceMatrix, n);
  // 12/12 クラウド 小田原の持ち主（全アカウント最優先・重さ）：数0の束も描く回数に一回ずつ数えられていた（印・光・命の棒・味方の丸で毎コマ4回）。数0の時は隠す。?apx の zero0 で前
  const z0 = !!window.__apx?.zero0; s.marks.visible = n > 0 || z0;
  if (special) { s.marks.geometry.attributes.signLife.needsUpdate = true; s.marks.geometry.attributes.signTone.needsUpdate = true; }
  // 当たった敵の体の光（実時間で0.08秒・一度だけ。点滅はしない）
  let g = 0;
  const hurt = rt.hurtGlow;
  if (hurt?.length) {
    for (let i = hurt.length - 1; i >= 0; i--) {
      const u = hurt[i];
      if (u.gone || !((u.hurtGlowUntil || 0) > performance.now() / 1000)) { hurt.splice(i, 1); continue; }
      if (hide || g >= GLOW) continue;
      const sc = (u.bodyHeight || 1.72) / 1.72;
      dummy.position.set(u.pos.x, u.pos.y + (u.mounted ? 2.3 : .9 * sc), u.pos.z);
      dummy.quaternion.copy((u.body || u.mesh).quaternion); dummy.scale.setScalar(sc);
      dummy.updateMatrix(); s.glow.setMatrixAt(g++, dummy.matrix);
    }
  }
  s.glow.count = g; if (g) { s.glow.instanceMatrix.needsUpdate = true; f72Inst(s.glow.instanceMatrix, g); } s.glow.visible = g > 0 || z0;
  // 11/8 critic60（五2・山崎）：味方の頭上の白い丸（○）が何の印か分からなかった。味方は旗の色で分かるので描かない
  if (K1228) { s.allies.count = a; s.allies.instanceMatrix.needsUpdate = true; f72Inst(s.allies.instanceMatrix, a); s.allies.visible = a > 0 || z0; }
  else { s.allies.count = 0; s.allies.instanceMatrix.needsUpdate = true; f72Inst(s.allies.instanceMatrix, 0); void a; s.allies.visible = z0; }
  if (s.guards) {
    const gg = rt.def.guardMarkGroup(rt); let n = 0;
    if (gg && !gg.routed && !rt.over) for (let i = 0; i < gg.units.length && n < GUARD_CAP; i++) {
      const u = gg.units[i];
      if (!u.alive || u.gone || u.fleeing || u.dying || u.downed || u.woundOut || u.hp <= 0 || u.camHidden || (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 > 70 * 70) continue;
      v.set(u.pos.x, headY(u) + .12, u.pos.z).applyMatrix4(cam.matrixWorldInverse); if (v.z >= 0) continue;
      if (u._allySignAt == null || rt.t >= u._allySignAt || rt.t < u._allySignAt - .2) { u._allySignSeen = sightPoint(rt, u.pos, 170, true, u.mounted ? 2.4 : 1.6); u._allySignAt = rt.t + .2; }
      if (!u._allySignSeen) continue;
      dummy.position.set(u.pos.x, headY(u) + .12, u.pos.z); dummy.quaternion.copy(cam.quaternion);
      dummy.scale.setScalar(Math.min(1.8, 26 * -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5] * .34) * .7)); dummy.updateMatrix(); s.guards.setMatrixAt(n++, dummy.matrix);
    }
    s.guards.count = n; s.guards.visible = n > 0; if (n) s.guards.instanceMatrix.needsUpdate = true;
  }
  if (gens.length > 1) gens.sort(byFsD);
  // 武将の体力の棒（黒い下地と色の棒）
  for (let i = 0; i < gens.length && b < BARS * 2; i++) {
    const u = gens[i];
    // 稲生は武将も▼の中の赤で残りの命を示し、別の棒を重ねない。
    if (ford || lesson || raid) continue;
    if (quietSigns && (u !== s.nameUnit && u !== focusEnemy || (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 > 18 * 18)) continue;
    // 敵味方とも頭ほどの幅。遠方でも棒を拡大しすぎない。
    v.set(u.pos.x, headY(u), u.pos.z).applyMatrix4(cam.matrixWorldInverse);
    if (lesson && v.z >= -.1) continue;
    const pixel = -v.z * 2 / (VIEW.h * cam.projectionMatrix.elements[5]);
    const k = lesson ? 12 * pixel / .045 : Math.min(1.2, Math.max(1, Math.sqrt(u._fsD) / 22));
    const w = lesson ? 88 * pixel : .45 * k;
    const ratio = Math.max(lesson ? 0 : 0.02, Math.min(1, u.hp / (u.maxHp || 1)));
    const y = lesson ? u.pos.y + inouSignHeight(u) + 42 * pixel : headY(u) + .36 * k;
    headPos.set(u.pos.x, y, u.pos.z);
    if (lesson) {
      // 頭上の棒は８８×１２点。切り欠きの内側の画面端でも枠を欠かさない。
      const sa = safeInsets(), W = VIEW.w, H = VIEW.h;
      headPos.project(cam);
      if (headPos.z < -1 || headPos.z > 1 || Math.abs(headPos.x) > 1.2 || Math.abs(headPos.y) > 1.4) continue;
      const x = Math.max(sa.left + 48, Math.min(W - sa.right - 48, (headPos.x + 1) * W / 2));
      const sy = Math.max(sa.top + 10, Math.min(H - sa.bottom - 10, (1 - headPos.y) * H / 2));
      headPos.x = x * 2 / W - 1; headPos.y = 1 - sy * 2 / H;
      headPos.unproject(cam);
    }
    for (let layer = 0; layer < 2; layer++) {
      const len = layer ? ratio : 1, col = layer ? u.team === me.team ? BAR_ALLY : BAR_FOE : BAR_BG, z = layer * .002;
      dummy.quaternion.copy(q);
      const border = lesson && layer ? 2 * pixel : 0;
      v.set(-w / 2 + border, 0, z).applyQuaternion(q);
      dummy.position.copy(headPos).add(v);
      dummy.scale.set((w - border * 2) * len, lesson && layer ? k * 2 / 3 : k, 1); dummy.updateMatrix();
      s.bars.setMatrixAt(b, dummy.matrix); s.bars.instanceColor.setXYZ(b, col.r, col.g, col.b); b++;
    }
  }
  s.bars.count = b; s.bars.visible = b > 0 || z0; s.bars.instanceMatrix.needsUpdate = true; if (s.bars.instanceColor) s.bars.instanceColor.needsUpdate = true;
  // 森部と稲生は敵将の名も赤い▼の上へ。桶狭間の味方だけの指定は保つ。
  if (ford || lesson || raid) {
    drawNames(rt, s, me, cam, commander, true, rt.hud?.hudRects?.() || null, null, raid);
    return;
  }
  // 今の相手・合流する隊（体力の棒を出す一人）を選ぶ。名は武将全員に出す。
  const hud = rt.hud, marker = rt.missionGuide?.marker;
  const person = typeof marker?.guidePerson === 'function' ? marker.guidePerson() : marker?.guidePerson;
  const ally = rt.def.missionAlly?.(rt) || rt.def.guardGuideTarget?.(rt) || rt.def.guardTarget?.(rt);
  const named = rt.def.namedGuideTarget?.(rt);
  const enemies = rt.def.objectiveEnemies?.(rt);
  const related = (u) => u === named || u === person || u === ally || u === rt.player.lock || u === rt.player.aimed ||
    enemies?.includes(u) || !!marker?.group && u.group === marker.group;
  const available = (u) => u === commander || related(u) && (u.team === me.team || enemyKnown(rt, u)) && sightScreenUnit(rt, u);
  const previous = s.nameUnit;
  const chosen = named && gens.includes(named) && available(named) ? named :
    previous && gens.includes(previous) && available(previous) ? previous : gens.find(available);
  s.nameUnit = chosen;
  // 案内中の人物名は足元につながる共通ピンに任せ、二枚にしない。
  // 11/14 K073：小地図の四角を毎コマ測ると配置の計算を毎コマ強いる。HUD の四角と同じく四分の一秒ごとにまとめる
  const hr = hud?.hudRects() || [];
  if (s.mmRectsSrc !== hr || !(s.mmRectsAt > rt.t - .25 && s.mmRectsAt <= rt.t)) {
    s.mmRectsAt = rt.t; s.mmRectsSrc = hr;
    const mm = document.getElementById('minimap'), mr = mm && !mm.hidden ? mm.getBoundingClientRect() : null;
    s.mmRects = mr && mr.width > 0 ? hr.concat(mr) : hr;
  }
  drawNames(rt, s, me, cam, commander, false, s.mmRects, person);
}

// 名のある武将全員の名。候補と壁の見通しは四分の一秒ごとに選び直し、毎コマは投影と transform だけ。
// 一人に一枚を貼り続け、近い順に付け替えない（字が入れ替わってちらつかない。kaito 10/23）。
// 名札ごと・置き場の候補ごとに配列や判定関数を作らない。共有の順と判定は元と同じ。
const NAME_SIDE = [0], NAME_SIDE_OVERHEAD = [0, .55, -.55, 1, -1];
const NAME_DIR = [1], NAME_DIR_OVERHEAD = [1, -1];
function nameRectHit(it, rects) {
  if (!rects) return null;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r === it.skipRect) continue;   // K1756-120：字の無い行き先の▼は、指している本人の名札を消さない
    if (it.x + it.w * .6 > r.left - 8 && it.x - it.w * .6 < r.right + 8 && it.y + 12 > r.top && it.y - it.h < r.bottom) return r;
  }
  return null;
}
function nameFits(it, W, H, items, shown, rects) {
  return it.y >= it.h + 6 && it.y <= H - 10 && it.x - it.w / 2 >= 6 && it.x + it.w / 2 <= W - 6 && !nameHit(items, shown, it) && !nameRectHit(it, rects);
}
// K1756-120（佐和山④の宇多頼忠）：行き先の札に字が無い戦（goalSignUnitNoLabel ほか）は、行き先の相手の頭上の名札を消さない（名がどこにも出なかった。?k1756nt=0 で前）
const K1756NT_OFF = /[?&]k1756nt=0(&|$)/.test(globalThis.location?.search || '');
// K1756-119（関ヶ原の直政・忠吉に名札が無い・12/31 b10 の見つけ／1/01 雲JP95 が今の main へ当て直し）：鉄砲の煙と土埃で、1〜5m の味方まで「見通し無し」になり名の候補から落ちていた。
//   12m 以内の味方は煙を理由に名を消さない（壁の裏は _fsNameSeen・画面の外は置く時に落とす）。頭が画面の上へ少し切れる近い騎馬の味方は札を上の端へ寄せ、下げ幅を 140 点まで。敵の札は変えない。?k1756sm=0 で前
const K1756SM_OFF = /[?&]k1756sm=0(&|$)/.test(globalThis.location?.search || '');
// 1/02 立身 束14（名のある将の名札）：主将（u.isLord）を有名な将と同じ枠で先に選ぶ。測り（shou_mieru.mjs＋_mk14_dan.py）で森部の柴田勝家【主】が 35m 内で「味方三人の枠」に 5 回押し出されていた＝戦の bushou 表に無い主将は組頭と同じ近さで競っていた。?mk0102t14=1 の陰（既定は前のまま）
const MK0102T14 = /[?&]mk0102t14=1(&|$)/.test(globalThis.location?.search || '');
const _fsQ = typeof location !== 'undefined' ? location.search : '';
const K1230DT = !/[?&]k1230dt=0(&|$)/.test(_fsQ), DEAD_TAG_T = /[?&]k_deadtag=0(&|$)/.test(_fsQ) ? Infinity : 40;
function drawNames(rt, s, me, cam, commander, special, rects, skip, alliesOnly = false) {
  if (s.box.hidden) return;
  const W = VIEW.w, H = VIEW.h, P = cam.position;
  const bound = s.bound || (s.bound = new Array(NAMES).fill(null));
  // 束で描く人は mesh を隠しているので、姿の見え隠れでは名を消さない
  const live = (u) => u && u.alive && !u.dying && !u.gone && !u.woundOut && !u.downed;
  // 11/17 K353④ kaito「名のある武将の討ち死にしたやつは遺体を消さないで残して。名前が追加されて、あ、死んだんだなって分かるように」：
  //   討死した名のある将（武将）の亡骸の上に、灰色の札で名と「討死」を出す（40m の内・見通しのある時だけ。亡骸は army_ground.js が残す）
  // おかしい所 454・533（12/16 Kaito）：亡骸の頭上の「〇〇 討ち死に」が、そばに居る間は五分も消えなかった→討たれてから四十秒まで（?k_deadtag=0 で前）
  // 12/30 クラウドし（K1228HUD の五つ目）：?k_deadtag=0 は読み込み直さないと変わらないので、毎コマ location.search を読んで正規表現に掛けず一度だけ（下の DEAD_TAG_T・?k1230dt=0 で前）
  const deadTagT = K1230DT ? DEAD_TAG_T : /[?&]k_deadtag=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '') ? Infinity : 40;
  const fallen = (u) => u && !u.alive && u.killedAt != null && !u.gone && u.type === 'busho' && !!u.name && !u.isSub && (rt.army?.time ?? 0) - u.killedAt < deadTagT;
  if (!(s.namesAt > rt.t - .25 && s.namesAt <= rt.t)) {
    s.namesAt = rt.t;
    const list = s.nameList || (s.nameList = []); list.length = 0;
    // 11/14 クラウドさ（K287 天王寺の布陣図）：本人の真上 30m より高く見下ろす時は、布陣図として備の頭の名を見える所まで（160m）並べる。
    //   遊ぶ時の肩越しの視点（低い）では今までどおり近い者だけ（味方三人まで）。真上の写真で四重の列の名（秋田・松平忠直・榊原・内藤…）が読めなかった
    const overhead = P.y - me.pos.y > 30;
    // 見えている近くの一人を候補にし、札を増やさない。
    for (let _a = rt.army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
      if (!general(u) || u.isPlayer || u.isStruct || u.civ || u.team > 1 || !(live(u) || fallen(u))) continue;
      if (roleName(u.name) || u.dupOf) continue;   // 12/12 F41：厚みの写しの将（dupOf）は名札を出さない／K697 足し：「侍大将」など名の無い役の名は札に出さない（実名か出さない）
      if (rt.def.hideNameTag?.(u, rt)) continue;   // 戦ごとの距離と、名の無い役の侍を隠す指定を守る。
      const d2 = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
      const ally = u.team === me.team;
      if (alliesOnly && !ally) continue;
      // 味方の名のある将は見える所まで名前を出す（kaito 11/5 九の3）。敵は近づいた時だけ
      // 11/6 共通の係：18m より先の将の名が一度も出なかった（五2・九3）。味方は 90m、敵は 40m まで、見えていれば出す
      // 11/8 critic60 姉川 31：味方の将の名が近くに寄らないと出なかった。味方は見通しの内の 150m まで
      // 鴫野などの遠くの将を示す指定も、共通ピンの名札へ引き継ぐ。
      // 11/11 要件33・34：敵の将の名をいつも頭上に出さない。近づいて確かめた将（45m）と、今の目当ての将だけ。
      //   戦ごとに nameRange を決めた戦はその距離を守る。一度確かめた将は遠のいても名を残す。
      // 11/12 MB二（battle_queue「兵の見た目」⑤ kaito「名前の札が十も並ぶ」）：味方の名は近い者だけ（60m。有名な将と戦の nameRange は別）。遠い味方の将まで三百メートル先から名を並べていた
      //   11/12 夜 MB二：60m でも桶狭間の行軍で五人の名が画面の左端に縦に並んだ（reports/soldier_look_1112/lodpop_9m.png）。味方は 35m・有名でない味方は二人まで
      let nameRange = Math.max(ally ? 35 : 200, rt.def.nameRange || 0);
      if (!ally && !rt.def.nameRange) {
        if (d2 < 45 * 45) u._fsNameKnown = true;
        if (!u._fsNameKnown && u !== rt.guideEnemy && u !== rt.hud?.attackGuideEnemy) nameRange = 45;
      }
      if (overhead) nameRange = Math.max(nameRange, 160, (P.y - me.pos.y) * 1.2);
      if (!u.alive) nameRange = 40;   // 討死の札は亡骸のそば 40m まで   // 11/14 クラウドさ（K287）：250m の高さでは 160m の外の列（紀州勢・黒田）の名が出なかった。高さに合わせて広げる
      // 真上からは朝霧の距離の見通し（sightScreenUnit）で全員が消えるので、姿の見える者（camHidden でない）を画面の内かで選ぶ（下の投影で外を落とす）
      if (u._fsFamN !== u.name) { u._fsFamN = u.name; u._fsFamous = (MK0102T14 && !!u.isLord) || !!rt.def.nameFamous?.includes?.(u.name) || !!rt.def.bushou?.some?.((b) => typeof b === 'string' ? b === u.name : b && (b.name === u.name || b.g?.test?.(u.name))); }   // 11/17 K365：有名かは名が替わった時だけ調べる（四分の一秒ごとに全ての将で表を二度引いていた）
      // 11/14 クラウドい（K287）：真上の図では、遠くて姿を隠された有名な将（岡山口の前田利常・井伊直孝）も備の頭の名として出す
      if (d2 > nameRange * nameRange || (overhead ? (u.camHidden || u.mesh?.visible === false) && !u._fsFamous && u.type !== 'busho' : u.alive && !(!K1756SM_OFF && ally && d2 < 144 && !u.camHidden && u.mesh?.visible !== false) && !sightScreenUnit(rt, u))) continue;   // 亡骸は見通しの判定（生きた者だけ）を通らない（地に伏せた形へ写し替えた亡骸は姿を隠すため、壁の陰かだけを下の _fsNameSeen で見る）
      // 11/12 kaito 天王寺 遊び5-4：有名な武将（戦ごとの bushou の表）は近づけば必ず名を出す。名札の数の枠では先に選ぶ
      // 真上の図では画面の外の将に札の枠（16 枚）を取られ、見える陣の名が一枚も出なかった。画面の内の将だけを候補にする（11/14 クラウドぬ K287）
      if (overhead) { v.set(u.pos.x, headY(u) + .12, u.pos.z).project(cam); if (v.z > 1 || Math.abs(v.x) > .98 || Math.abs(v.y) > .96) continue; }
      u._fsNameD = u._fsFamous ? d2 * 0.05 : d2;
      u._fsNameSeen = !cameraWallBlocked(rt, P, u.pos, P.y, headY(u));
      list.push(u);
    }
    list.sort((a, c) => a._fsNameD - c._fsNameD);
    if (overhead) { const seen = s.nameSeen || (s.nameSeen = new Set()); seen.clear(); for (let i = 0; i < list.length; i++) { const nm = list[i].name; if (seen.has(nm)) { list.splice(i, 1); i--; } else seen.add(nm); } }   // 11/14 クラウドる（K287）：真上の図では同じ名の二人を一枚に（秋田・松平が二つずつ出ていた）。枠も 16 枚へ
    if (!overhead) { let n = 0; for (let i = 0; i < list.length; i++) { const u = list[i]; if (u.team === me.team && ++n > 3) { list.splice(i, 1); i--; } } }   // 味方の名は近い三人まで（有名な将が先。桶狭間の行軍は将が四人とも 35m の内にいて左端に縦に並んだ）
    // 外れた人の札を空け、新しい人を空いた札へ入れる。
    for (let i = 0; i < NAMES; i++) if (bound[i] && (!list.includes(bound[i]) || list.indexOf(bound[i]) >= NAMES)) bound[i] = null;
    for (let i = 0; i < list.length && i < NAMES; i++) {
      const u = list[i]; if (bound.includes(u)) continue;
      const j = bound.indexOf(null); if (j < 0) break; bound[j] = u;
    }
  }
  // 11/2：行き先のピン（白い旗）も避ける（手取川で名札が旗の裏に隠れた）。ピンが控えた画面の所から、旗の立つ四角を作る（DOM を測らない）
  const pin = document.getElementById('mission-goal');
  const pinOn = pin && !pin.hidden && Number.isFinite(pin._sx);
  // 11/3：道しるべの札（#markers の「谷道で武田勢」など）と、ついていく相手の青い▼も避ける（田野で名札が道しるべの札と並んで字の塊になり、青い▼が名の字に刺さった）
  // 行き先の呼び名の札（goal_sign.js の「若江で木村勢の両翼」）も避ける（八尾若江で川手良列の名札がその札に重なった）
  const mk = rt.hud?.mkRects, lead = rt.leaderFollow?.badgeRect, gs = document.getElementById('goal-sign'), gsr = gs && !gs.hidden && rt.hud?.goalSignVisible && gs._rect ? gs._rect : null;   // 11/18 K360（三木 260秒 874×402：字の無い旗の印が羽柴秀吉の名札の真ん中に重なった）：字が無くても印の四角を避ける
  // 12/26 クラウド木津川口の持ち主：真ん中の上の丸い矢印（k1268_arrow.js が置き場の数から控えた四角）も避ける（木津川口 270秒で「村上の侍頭」の字に乗った）
  const arw = document.getElementById('k1268-arrow'), arr = arw && !arw.hidden && arw._rect?.width ? arw._rect : null;
  // 1/02 クラウド杭瀬川の持ち主：出会いの大きな名（battle_encounter.js の .enc-name・中ほど 1.8 秒）も避ける（杭瀬川 215秒で味方の「野一色頼母」の札が「島左近」の大きな名の真上に重なり一塊に読めた）。
  //   測るのは名か画面の大きさが替わった時の一度だけ（毎コマは控えた四角を使う・端末を回した後に古い四角を避けない）。?k0102en=0 で前
  const encL = K0102EN ? rt.encounter?.label : null;
  let enr = null;
  if (encL && !encL.hidden && encL.isConnected) {
    const t = encL.textContent;
    if (encL._k0102n !== t || encL._k0102w !== W || encL._k0102h !== H) { encL._k0102w = W; encL._k0102h = H; const r = encL.getBoundingClientRect(); encL._k0102n = t; encL._k0102r = r.width > 0 ? { left: r.left - 8, right: r.right + 8, top: r.top - 8, bottom: r.bottom + 8 } : null; if (!encL._k0102r) encL._k0102n = null; }
    enr = encL._k0102r;
  }
  if (pinOn || mk?.length || lead || gsr || arr || MK18 || enr) {
    const nr = s.nameRects || (s.nameRects = []); nr.length = 0;   // 毎コマ新しい入れ物を作らない
    if (rects) for (const r of rects) nr.push(r);
    if (pinOn) {
      const pr = s.pinRect || (s.pinRect = { left: 0, right: 0, top: 0, bottom: 0 }), x = pin._sx, y = pin._sy;
      pr.left = x - 46; pr.right = x + 46;   // 11/18 K358（三方ヶ原の検品：本陣の段で「長谷川橋介」の名札がピンの札の左端に掛かった）：左右三十六→四十六画素を避ける
      // 11/21 クラウド 戸次川の持ち主：上の注釈が同じ行の上下の当たりを飲み込み、ピンの札の当たりが高さ0（画面の上の端）になって名札がピンに重なっていたのを戻す
      pr.top = y - (pin._out ? 44 : 96); pr.bottom = y + (pin._out ? 44 : 6);
      nr.push(pr);
    }
    if (mk) for (const r of mk) nr.push(r);
    if (lead) nr.push(lead);
    if (gsr) nr.push(gsr);
    if (arr) nr.push(arr);
    if (enr) nr.push(enr);
    if (MK18) {   // 本人の体と、携帯の動かす輪の所（毎コマ新しい入れ物を作らない）
      const br = s.bodyRect || (s.bodyRect = { left: 0, right: 0, top: 0, bottom: 0, mk18: true });
      v.set(me.pos.x, me.pos.y + 1.8, me.pos.z).project(cam); const hx = (v.x + 1) / 2 * W, hy = (1 - v.y) / 2 * H, hz = v.z;
      v.set(me.pos.x, me.pos.y, me.pos.z).project(cam); const fy = (1 - v.y) / 2 * H;
      if (hz < 1 && v.z < 1 && fy > hy) { const hw = Math.max(10, (fy - hy) * .22); br.left = hx - hw; br.right = hx + hw; br.top = hy; br.bottom = fy; nr.push(br); }
      if (H <= 500) { const jr = s.joyRect || (s.joyRect = { left: 0, right: 0, top: 0, bottom: 0, mk18: true }); jr.left = 0; jr.right = W * .24; jr.top = H * .56; jr.bottom = H; nr.push(jr); }
    }
    rects = nr;
  }
  const items = s.nameItems || (s.nameItems = []); items.length = 0;
  for (let i = 0; i < NAMES; i++) {
    const e = s.labels[i], u = bound[i];
    // 行き先の▼が一人を指している間も、ほかの将の名は消さない（五2「名のある将の名は常に出す」）
    //   11/8 critic60 大河内（九3・十三3）：行き先の札が出ている間、丹羽・池田・稲葉の名が一度も出なかった。札が指す本人の名だけ外す
    if (!(live(u) || fallen(u)) || !u._fsNameSeen || u === skip || !u.alive && uchijiniUp(u) || gs && !gs.hidden && rt.hud?.actionGuideUnit === u && (K1756NT_OFF || gs._name?.textContent)) { if (!e.hidden) e.hidden = true; continue; }
    const d = Math.sqrt((u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2);
    const k = Math.min(2.2, Math.max(1, d / 22));
    // 序盤の戦の赤い▼・総大将の大きな▼の上へ、間を空けて置く。
    const atHead = !!rt.def.nameTagsAtHead;
    // 頭上固定の指定は序盤の戦にも適用する。別経路の持ち上げを重ねない。
    let y = !u.alive ? u.pos.y + 1.1 : atHead ? u.pos.y + inouSignHeight(u) + .12
      : special ? u.pos.y + inouSignHeight(u) + .5 : headY(u) + (u === commander ? .12 : .45 * k);
    // 1/02 kaito2 フル二（同じ根の二つ目）：名札は頭（1.65m）の 0.9m 上に置く決め（2.1m＋0.45m）。遠い将には丁度よいが、そばの人（カメラから 2.6m）では 140 画素 上になり名だけが浮く
    //   → 頭の上（徒歩 1.78m・馬上 2.75m・座りはその分下）から画面の 26 画素より上へは置かない。カメラから約 12m より先は前と同じ高さ（?k0102nf=1 の陰）
    if (K0102NF && u.alive && !atHead && !special) {
      const top = u.pos.y + (u.mounted ? 2.75 : 1.78) + (u.nameLift || 0) - suwari(u);
      if (y > top) { const dc = Math.hypot(P.x - u.pos.x, P.y - top, P.z - u.pos.z), lim = top + 26 * dc * 2 * Math.tan((cam.fov || 50) * Math.PI / 360) / H; if (y > lim) y = lim; }
    }
    // 頭上固定の札は、視点や本人が動いて塀の裏へ入った瞬間にも隠す。
    // 四分の一秒前の見通しを使うと、姿だけ隠れて名前が宙に残る。
    // 11/19 K353④：亡骸の camHidden は討たれた時のまま古い（生きた兵だけ毎コマ調べ直す）。頭上に固定する戦（姉川ほか）で討死の札がいつも隠れていた。亡骸は壁の見通しだけで決める
    if (atHead && ((u.alive && u.camHidden) || cameraWallBlocked(rt, P, u.pos, P.y, y))) {
      if (!e.hidden) e.hidden = true;
      continue;
    }
    v.set(u.pos.x, y, u.pos.z).project(cam);
    if (u === commander && !special && !atHead) v.y += Math.min(76, 1500 / Math.max(1, d)) / H;   // 11/8 critic60（五2・稲生 g_10〜14）：遠い大将の名を姿の上の空に浮かせない。遠いほど頭へ寄せる
    const na = !K1756SM_OFF && u.alive && u.team === me.team && d < 12;   // K1756-119：そばの味方は、頭が画面の上に切れても札を上の端へ寄せる
    if (na && v.y > .96 && v.y < 1.6) v.y = .96;
    if (v.z > 1 || Math.abs(v.x) > .98 || Math.abs(v.y) > .96) { if (!e.hidden) e.hidden = true; continue; }
    // K103（金ヶ崎 kaito 11/5「名前が出ない」）：20m 内の将は有名な将と同じく、行き先の▼・札に当たってもそのすぐ下へ置いて名を出す（8m 先の馬上の木下藤吉郎の名が▼の札よけで三段とも外れ、出なかった）
    const it = e._it || (e._it = {}); it.e = e; it.u = u; it.d = d; it.f = !!u._fsFamous || d < 20; it.nearOnly = !u._fsFamous && d < 20; it.only = !K1756NT_OFF && !!gs && !gs.hidden && rt.hud?.actionGuideUnit === u && !gs._name?.textContent; it.skipRect = it.only ? gsr : null;
    if (F59NA && !u.name) { if (!e.hidden) e.hidden = true; continue; }   // 12/24 F59（?f59na=1・既定は切）：札に結んだ後で名を外された兵（u.name が null）で例外が出て、HUD の更新ごと戦の一コマが止まった（稲生 120 秒・遊び手）
    const dead = !u.alive, label = u.name.replace(/足軽 /g, '') + (dead ? DEAD_TAG : ''), lord = !dead && u.team !== me.team && u.type === 'busho';
    // 名と命の棒が替わった時だけ実寸を測る。隠した札も測り、毎コマの測り直しは避ける。
    // 11/18 クラウドす（真田丸 874×402 の200秒）：親（HUD）が隠れている間に測ると幅が 0＋2 点になり、測り直さないまま端の判定を素通りして、長宗我部盛親の名が画面の左端で切れた。幅が字一つより狭ければ測り直す
    if (e._n !== label || e._sizeLord !== lord || !(e._nameW > 20)) {
      e._n = label; e._sizeLord = lord; setPersonLabel(e._name, label); e._bar.hidden = !lord;
      const hidden = e.hidden, visibility = e.style.visibility;
      e.style.visibility = 'hidden'; e.hidden = false;
      e._nameW = e.offsetWidth + 2; e._nameH = e.offsetHeight + 2;
      e.hidden = hidden; e.style.visibility = visibility;
    }
    if (!(e._nameW > 20)) { if (!e.hidden) e.hidden = true; continue; }   // まだ測れない（親が隠れている）時は出さない
    const scale = Math.max(1, Math.min(1.2, 1.25 - d / 110));
    it.x = (v.x + 1) / 2 * W; it.y = (1 - v.y) / 2 * H - (special && !atHead ? 30 : 0); it.w = e._nameW * scale;
    // 雑賀の鉄砲頭など、通常の名札にも敵印との間を指定できるようにする。
    if (!special && u.team !== me.team) it.y -= rt.def.enemyNameSignGap || 0;
    // 縁・敵将の命の棒と拡大分も画面に収める。
    it.h = e._nameH * scale;
    it.na = na;
    items.push(it);
  }
  // 遠くで同じ向きに並ぶ武将の名は重ねず、近い人を下に、遠い人を一段ずつ上へ積む
  // 11/12 遊び5-4 の残り：有名な武将の札を先に置き、ほかの名札や道しるべの札に押されて消えないようにする
  items.sort((a, c) => (c.f - a.f) || a.d - c.d);
  // 上が任務の札などに当たる時は、下へ積む
  let shown = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i], y0 = it.y;
    let ok = false;
    // 11/9 天王寺19・前の声4：一、二人の制限で大谷吉治などの名を消さない。
    // 全戦で既存の十二枚を使い、見通し・距離・重なりの判定は保つ。
    const nameLimit = rt.def.nameTagLimit == null ? NAMES : Math.min(NAMES, rt.def.nameTagLimit);
    if (shown >= nameLimit) { if (!it.e.hidden) it.e.hidden = true; continue; }
    // 11/6 共通の係：上へ積むと、遠くの小さな将の名が空に浮き、下に誰もいないように見えた（手取川・天王寺・久瀬川）。
    //   名札は頭の上か、本人の体へ下げる向きだけに動かす（上へは逃がさない）
    // 11/14 クラウドか（K287）：真上の布陣図では、一つの備に並ぶ将（秋田・浅野・真田信吉）の名が同じ所に重なり、最初の一人の他は消えていた。
    //   真上の時だけ、重なったら札一枚分ずつ左右へずらして並べる（遊ぶ時の肩越しの視点は今までどおり）
    // 11/14 クラウドさ（K287）：札二枚分（200 点）までずらすと、250m の真上で浅野長重の名が秋田の東の別の備の上に出て、布陣図を読み違えた。
    //   ずらしは札一枚分までにし、代わりに上下（本人の体の上へも）へ積む。真上は空に浮かないので上へも逃がしてよい
    const ov = P.y - me.pos.y > 30, x0 = it.x, side = ov ? NAME_SIDE_OVERHEAD : NAME_SIDE;
    // 11/19 kaito「名前が上下に揺れる」：前のコマで一段下げた札は、その段がまだ空いていればそのまま使う（重なり避けで段を行き来して上下に跳ねない）
    const keep = it.e._step | 0;
    const nowT = rt.t || 0;
    if (!ov && keep > 0 && !it.e.hidden && nameFits(it, W, H, items, shown, rects)) { if (it.e._freeAt == null) it.e._freeAt = nowT; } else it.e._freeAt = null;
    it.y = y0;
    if (!ov && keep > 0 && !it.e.hidden && !(it.e._freeAt != null && nowT - it.e._freeAt > 1)) {   // 元の段が一秒空き続けたら戻す
      it.y = y0 + keep * 27;
      if (it.y <= H - 10 && it.x - it.w / 2 >= 6 && it.x + it.w / 2 <= W - 6 && !nameHit(items, shown, it) && !nameRectHit(it, rects)) ok = true;
      else it.y = y0;
    }
    for (const sx of side) { if (ok) break; for (const dir of ov ? NAME_DIR_OVERHEAD : NAME_DIR) {
      it.y = y0; it.x = x0 + sx * (it.w + 10);
      // 11/2：頭から二段（54点）より離して置かない。遠くへずらすと別の兵の名に見える（手取川で旗を避けた名が四段下の兵に付いた）
      for (let n = 0; n < (rt.def.nameTagsAtHead ? 1 : ov ? 4 : 3); n++) {   // 11/14 クラウドぬ（K287）：真上は重なったら諦めず上下へ四段まで積む（岡山口の前田・井伊・細川の札が片桐・本多の列に当たって落ちていた）
        // 11/2：先に置いた名札と重なる所へは積まない（金ヶ崎で二枚が縦に積まれ、字の札の塊に見えた）。遠い方を隠す
        if (!ov && shown && nameHit(items, shown, it, 1.5)) break;   // 真上の布陣図では列の間が狭いので、重ならなければ並べる
        if (it.y >= it.h + 6 && it.y <= H - 10 && it.x - it.w / 2 >= 6 && it.x + it.w / 2 <= W - 6 && !nameHit(items, shown, it) && !nameRectHit(it, rects)) { ok = true; break; }
        it.y += dir * 27;
      }
      if (ok) break;
    } }
    if (!ok) it.x = x0;
    it.e._step = ok && !ov ? Math.round((it.y - y0) / 27) : 0;
    // 有名な武将は、道しるべ・ピンの札に当たっても頭上に出す（画面の内で、先に置いた名札と重ならない時）
    if (!ok && it.f && !rt.def.nameTagsAtHead) {
      it.y = y0; ok = y0 >= it.h + 6 && y0 <= H - 10 && it.x - it.w / 2 >= 6 && it.x + it.w / 2 <= W - 6 && !nameHit(items, shown, it);
      // 11/14 K058 の写真（天王寺・八相の正面）：行き先の札「毛利の先鋒」の上に毛利勝永の名札が重なった。当たる札のすぐ下（本人の体の側）へ下げて並べる。下げ幅は 80 点まで
      if (ok && rects) {
        const hit = nameRectHit(it, rects);
        if (hit && !hit.mk18) { const y1 = hit.bottom + it.h + 4; if (y1 > y0 && y1 - y0 <= 80 && y1 <= H - 10) { it.y = y1; if (nameHit(items, shown, it)) it.y = y0; } }
        // 近いだけの将（有名でない）は、下げても任務の札・地図に重なるなら出さない（岩村城 874×402 で毛利長秀の名が右上の札に重なった）
        // 11/17 クラウド kaito2（K365 道明寺 874×402）：討死の札（灰）が有名な将の扱いで弓の釦・右上の兵の数の帯に重なった。討死の札も重なるなら出さない
        if (ok && (it.nearOnly || !it.u.alive) && nameRectHit(it, rects)) ok = false;
      }
    }
    // K1756-120：行き先の相手で名がここにしか出ない時、頭が上の帯（兵の数・任務の札）に入ったら、帯のすぐ下（本人の体の側・80 点まで）へ下げる
    if (!ok && (it.only || it.na)) {
      it.x = x0; it.y = Math.max(y0, it.h + 6);
      for (let n = 0; n < 2; n++) { const r = nameRectHit(it, rects); if (!r) break; it.y = r.bottom + it.h + 4; }
      ok = it.y - y0 <= (it.na ? 140 : 80) && it.y <= H - 10 && it.x - it.w / 2 >= 6 && it.x + it.w / 2 <= W - 6 && !nameHit(items, shown, it);
    }
    if (!ok) { if (!it.e.hidden) it.e.hidden = true; continue; }
    // 11/18 クラウド k365-cloud-07：有名な将の名札は札や釦に当たっても出す決まり。その時は薄くして、下の札・釦の字を読めるようにする
    // K360（天王寺・岡山の再検品：毛利勝永の名札が右上の任務札・地図に濃く、あるいは 0.3 の薄さで透けて重なった）：
    //   札・釦に当たる名札は薄くして出すのをやめ、出さない（離れればすぐ出る）。当たりの調べは上の置き場探しと同じ広さにそろえる
    const under = !!nameRectHit(it, rects);
    if (under) { if (!it.e.hidden) it.e.hidden = true; continue; }
    if (it.e._fade) { it.e._fade = false; it.e.style.opacity = ''; }
    // 置けた札を前へ詰め、次の札はそれだけと比べる
    items[i] = items[shown]; items[shown++] = it;
    placeName(it.e, it.u, it.x, it.y, it.d, me);
  }
}
const nameHit = (items, n, it, gap = 1) => {
  for (let j = 0; j < n; j++) { const o = items[j]; if (Math.abs(o.x - it.x) < (o.w + it.w) * .6 * gap && Math.abs(o.y - it.y) < 56 * gap) return true; }
  return false;
};

// 名札を画面の所（x・y は点）へ置く。遠くても 15 点より小さくしない。動かすのは transform だけ。
export function placeName(e, u, x, y, d, me) {   // 12/12 F08：写真の道具（_f08_name_clamp_ab）も呼ぶので外へ出す
  // 名札は名前だけ（kaito の物差し 五-1：「味方」「敵」の字は出さない。敵味方は縁の色と太さで分ける）
  // 11/17 K353④：討死した名のある将は名の後に「討死」を添え、灰の縁と字にする（kaito「名前が追加されて、あ、死んだんだなって分かる」）
  const dead = !u.alive;
  const label = `${u.name.replace(/足軽 /g, '')}${dead ? DEAD_TAG : ''}`;
  if (e._n !== label) { e._n = label; setPersonLabel(e._name, label); }
  // 味方は金の縁と字、敵は赤い縁と字（色だけに頼らず、敵は縁を太くする）
  const foe = u.team !== me.team;
  // 敵の名のある将（武将）は名の下に命の棒
  // 11/18 夜50-40（K352⑤ 戸次川「信親の体力が減らず死ぬ感じがしない」）：味方でも戦が showHp を立てた将は命の棒を出す（味方の棒は青）
  //   深手（六割を切る）で四十八 m 内の時は hud_overlay の頭上の棒が出るので、二本にならないよう名札の棒は外す
  const lord = !dead && u.type === 'busho' && (foe || !!u.showHp && (d > 48 || u.hp >= u.maxHp * 0.6));
  if (e._bar.hidden === lord) e._bar.hidden = !lord;
  if (lord && e._hpFoe !== foe) { e._hpFoe = foe; e._hp.style.background = K1558 ? (foe ? '#c0452e' : '#5b7aa6') : foe ? '#e0442c' : '#4fb8ff'; }
  if (lord) {
    const r = Math.max(0, Math.min(1, u.hp / (u.maxHp || 1))), k = Math.round(r * 50) / 50;
    if (e._r !== k) { e._r = k; e._hp.style.transform = `scaleX(${k})`; }
  }
  const tone = dead ? 2 : foe ? 1 : 0;
  if (e._c !== tone) { e._c = tone; e.style.color = dead ? '#cfc7b8' : foe ? K1211_21 ? '#ff5a46' : '#ffd2c4' : '#f6e6b4'; e.style.borderColor = dead ? '#77706a' : foe ? '#d8402a' : '#d6b05a'; e.style.borderWidth = foe && !dead ? '3px' : '2px'; e.style.opacity = dead ? '0.9' : ''; if (K1558 && !dead) { e.style.color = foe ? '#e36a52' : '#ece4d2'; e.style.borderColor = foe ? '#8e2f1f' : '#c2a25a'; } }
  if (e.hidden) { e.hidden = false; e._st = null; }
  const st = e._st || (e._st = {});
  steadyPoint(st, x, y); x = st.x; y = st.y;   // 11/19 kaito「名前が上下に揺れる」：小さな上下は止め、動きはなめらかに
  // 遠くても 15 点より小さくしない（遠くの武将の名も読める）
  const k = (e._compact ? 1 : Math.max(1, Math.min(1.2, 1.25 - d / 110))) * (NA7 ? .7 : 1);   // K1916：小ささは位置を書いた後に掛ける（k1756_c1.js）
  // 12/12 F08（K516 英語・川中島 d01「Takeda Nobushige has fallen」が画面の右へ出た）：置き場の判定は測った幅で画面の内を見るが、その後のなめらかな動き（steadyPoint）で
  //   端の外へ寄った。英語の時だけ、描く所を測った幅で画面の内（左右 6 点）へ留める。日本語は前のまま
  if (isEn() && e._nameW > 20 && !globalThis.__f08nameClampOff) { const hw = e._nameW * k / 2, VW = typeof innerWidth === 'number' ? innerWidth : 0; if (VW > 2 * hw + 12) x = Math.max(hw + 6, Math.min(VW - hw - 6, x)); }
  // 同じ所なら書かない（10/24）
  const tf = `translate(${Math.round(x * 2) / 2}px,${Math.round(y * 2) / 2}px) translate(-50%,-100%) scale(${k.toFixed(2)})`;
  if (e._t !== tf) { e._t = tf; e.style.transform = tf; e.style.transformOrigin = '50% 100%'; }
}
