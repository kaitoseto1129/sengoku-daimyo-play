// ======================================================================
// 日本地図から攻める城攻め・守る戦（3D）
// 城の型（山城・平城・砦）と石高から縄張りを組み立てる。名のある大きな城は一段と大きく立派に
//   山城：尾根を削った曲輪を段に重ね、切岸・横堀・堀切・竪堀・土塁・柵・木戸・物見櫓
//   平城：水堀・石垣（古い城は土塁）・白い土塀と狭間・隅櫓・枡形の櫓門・本丸の御殿（大きな城は天守）
//   砦　：土塁と空堀・逆茂木・乱杭・木戸・蔀の柵
// 攻める戦：竹束を押して寄せ場へ → 門破り（掛矢・梯子で塀を越えて閂を外す・櫓の射手を黙らせる）→ 城兵の打って出 →
//           本丸の御殿の前で城将と一騎打ち → 落城
// 守る戦（info.defend）：塀の内の持ち場で、寄せ手の梯子を突き落とし、石落としで門を守り、搦手から打って出る
// 向き：寄せ手は南（+z）、城は北（-z）。大手はどれも南を向く
// 地図の戦は BATTLES の並びに入れない（戦功・昇進には数えない。main.js の startMapBattle から始める）
// ======================================================================
import { K1843, SANJIN, daimyoCommand } from './k1843_daimyo.js';
import { t7on } from './t7_flag.js';
import * as THREE from 'three';
import { townscape } from './townscape.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { poleAdd, castleBoardFence, makeSimpleBatch, finalizeSimpleBatch, jinmaku, nobori, hut, tawara, campfire, stumps, solidRect, solidCircle, castleStoneMat, castleMat, ishigaki, dorui, pointedStakeGeo, tenshu as tenshuP, yaguramon as yaguramonP } from './props.js';
import { woodTex } from './nature.js';
import { residenceRoofGeo, residenceRoofMat, residenceGarden } from './residence_parts.js';
import { flagTexture } from './textures.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { moraleWord } from './hud.js';
import { gauss, enemyGroup, allyGroup, nm, centerOf, unitPos, wallLine, attachSama } from './bhelp.js';
import { K } from './settings.js';
import { KIT } from './b_nagashinojo.js';
import { camp } from './b_mid.js';
import { isTouch } from './touch.js';
import { volleyTick } from './b_sekigahara.js';
import { buildNav, castleFlagSpots } from './castle_plan.js';
import { kitReplace, kitDobeiSeg } from './cgt_castle.js';
import { cgtOn } from './cgt.js';
import { kido as gatePart, fence as fencePart, dobeiLine as wallPart, sumiyaguraTower, monomi as monomiPart } from './castle_parts.js';
import { placeLadder, startClimb, removeLadder } from './siege_ladder.js';
import { showGateBreak } from './battle_events.js';
import { S, S as SETTINGS } from './settings.js';
import { makeSiegeZones } from './siege_zones.js';
import { makeCastleGuard } from './castle_guard.js';
import { isGifuCastle, gifuTower, gifuResidence, gifuRiver } from './gifu_castle.js';
import { addTaba as tbAddTaba, placeTaba as tbPlaceTaba, patchGunCover, tickTabas as tbTickTabas, wantEntries as tbWantEntries, tabaHighlight } from './taketaba.js';
import { prepareSiegeWorks, buildSiegeWorks, beginSiegeWorks, tickSiegeWorks, siegeWorkEntries } from './siege_works.js';
import { tatamiTiles } from './interior_parts.js';
// 指の端末は、丸に出る字（「打つ」「押して歩く」など、を・と の後の動き）で言う
const EK = (v = '取る') => (isTouch ? `「${v}」` : K('use'));

// 家の名から、旗の紋（textures.js の drawMon の鍵）と兵の家（units.js の FACTION）へ
export const MON_OF = { 徳川家: 'tokugawa', 織田家: 'oda', 武田家: 'takeda', 今川家: 'imagawa', 斎藤家: 'saito', 奥平家: 'okudaira',
  北条家: 'hojo', 上杉家: 'uesugi', 毛利家: 'mori', 島津家: 'shimazu', 伊達家: 'date', 真田家: 'sanada', 豊臣家: 'toyotomi', 石田家: 'ishida',
  浅井家: 'azai', 朝倉家: 'asakura', 長宗我部家: 'chosokabe', 大友家: 'otomo', 佐竹家: 'satake', 前田家: 'maeda', 三好家: 'miyoshi', 黒田家: 'kuroda' };
const FAC_OF = { 徳川家: 'tokugawa', 織田家: 'oda', 武田家: 'takeda', 今川家: 'imagawa', 斎藤家: 'saito' };
export const TYPE_NAME = { yama: '山城', hira: '平城', toride: '砦' };
// 名のある大きな城（石高に関わらず、一段と大きく立派に）
const GRAND = new Set(['小田原城', '大坂城', '駿府館', '岐阜城', '春日山城', '躑躅ヶ崎館', '安土城', '一乗谷城', '吉田郡山城', '観音寺城',
  '月山富田城', '江戸城', '清洲城', '小谷城', '甲府城', '北庄城', '府内館', '姫路城', '伏見城', '会津若松城', '米沢城']);
// この復元の天守は安土だけ。ほかの城は主殿と井楼にする。
const TENSHU = new Set(['安土城']);
// 石垣の城（古い土の城は土塁に土塀）
const STONE = new Set(['大坂城', '安土城', '観音寺城', '岐阜城', '姫路城', '伏見城', '北庄城', '甲府城', '江戸城', '会津若松城', '小谷城']);

// ---------------- 小さな算術 ----------------
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const sm = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// 堀の断面：|d| が hw - edge より内は 1、hw より外は 0
const trap = (d, hw, edge) => sm(hw, hw - edge, d);
const mix = (a, b, t) => a + (b - a) * t;
// 四角の縁からの距離（内は負）
function rectD(R, x, z) {
  const dx = Math.max(R.x0 - x, x - R.x1), dz = Math.max(R.z0 - z, z - R.z1);
  if (dx <= 0 && dz <= 0) return Math.max(dx, dz);
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
}
// 楕円の縁からの距離（内は負。おおよそ）
const ellD = (E, x, z) => (Math.hypot((x - E.cx) / E.rx, (z - E.cz) / E.rz) - 1) * (E.rx + E.rz) / 2;
const inR = (R, x, z, m = 0) => x > R.x0 - m && x < R.x1 + m && z > R.z0 - m && z < R.z1 + m;
const grow = (R, m) => ({ x0: R.x0 - m, x1: R.x1 + m, z0: R.z0 - m, z1: R.z1 + m });
// 線分が四角を横切るか
function segRect(ax, az, bx, bz, R) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const p = [-dx, dx, -dz, dz], q = [ax - R.x0, R.x1 - ax, az - R.z0, R.z1 - az];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue; }
    const r = q[i] / p[i];
    if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}
const segDist = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};

// 線 pts を、点 c のまわり（半幅 hw）で切る（木戸の口を空ける）
function cutAt(pts, c, hw) {
  const out = [];
  let cur = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const t = clamp01(((c.x - ax) * (bx - ax) + (c.z - az) * (bz - az)) / (len * len));
    if (Math.hypot(ax + (bx - ax) * t - c.x, az + (bz - az) * t - c.z) < 0.6 && t * len > hw && (1 - t) * len > hw) {
      const t0 = t - hw / len, t1 = t + hw / len;
      cur.push([ax + (bx - ax) * t0, az + (bz - az) * t0]);
      out.push(cur);
      cur = [[ax + (bx - ax) * t1, az + (bz - az) * t1]];
    }
    cur.push([bx, bz]);
  }
  out.push(cur);
  return out.filter((q) => q.length > 1);
}
// 線 pts を、長さ L ほどの切れ端に分ける
function chop(pts, Lm) {
  const out = [];
  let cur = [pts[0]], acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    let [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    let len = Math.hypot(bx - ax, bz - az);
    while (acc + len > Lm) {
      const t = (Lm - acc) / len;
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      cur.push([px, pz]); out.push(cur);
      cur = [[px, pz]]; ax = px; az = pz; len = Math.hypot(bx - ax, bz - az); acc = 0;
    }
    cur.push([bx, bz]); acc += len;
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

// ---------------- 形の道具（動かない物は、建物ごとに一つの形にまとめる） ----------------
let MATS = null;
function stoneTex() {
  // 石垣：大小の石を積んだ面（野面積み）。目地は暗く
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3a3733'; g.fillRect(0, 0, 256, 256);
  let s = 7;
  const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let row = 0, y = 0; y < 256; row++) {
    const h = 22 + R() * 18;
    for (let x = -R() * 30; x < 256;) {
      const w = 26 + R() * 38;
      const v = 150 + R() * 60, t = R() * 14 - 7;
      g.fillStyle = `rgb(${v + t},${v + t * 0.6},${v - 8})`;
      g.beginPath();
      const j = () => (R() - 0.5) * 5;
      g.moveTo(x + 2 + j(), y + 2 + j()); g.lineTo(x + w - 2 + j(), y + 2 + j()); g.lineTo(x + w - 2 + j(), y + h - 2 + j()); g.lineTo(x + 2 + j(), y + h - 2 + j());
      g.closePath(); g.fill();
      // 上の縁は明るく、下は影
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 3, y + 3, w - 6, 3);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 3, y + h - 6, w - 6, 3);
      x += w;
    }
    y += h;
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function mats() {
  if (MATS) return MATS;
  MATS = {
    plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }),
    wood: new THREE.MeshStandardMaterial({ vertexColors: true, map: woodTex(), roughness: 0.9, metalness: 0 }),
    // 石垣は props.js の野面積みの面（苔と水の筋、凹凸つき）を使い回す（A4）
    stone: castleStoneMat(),
    // 白壁（汚れ・剥げ・雨だれ）と本瓦（丸瓦の列）は props.js の素材を使い回す（A4）
    plaster: castleMat('plaster'), tile: castleMat('tile'), shitami: castleMat('shitami'),
    water: new THREE.MeshStandardMaterial({ color: 0x2c3a36, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.92, envMapIntensity: 0.6 }),
  };
  return MATS;
}
function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const vary = (hex, k) => new THREE.Color(hex).multiplyScalar(0.86 + (((Math.abs(k) * 7919) % 37) / 37) * 0.28).getHex();
// 形を集める入れ物：素材ごと（白壁や瓦 = plain、木 = wood、石垣 = stone）
const CASTLE_BOX = new THREE.BoxGeometry(1, 1, 1);
const VERANDA_BOARD = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
// 濡れ縁の表だけを板ごとに分ける。厚みは元の床を使い、板一枚は二三角。
function verandaBoards(B, x, y, z, w, d, rot = 0) {
  const P = L(x, z, rot), n = Math.max(2, Math.ceil(w / .32));
  for (let i = 0; i < n; i++) {
    const [px, pz] = P(-w / 2 + (i + .5) * w / n, 0);
    const board = VERANDA_BOARD.clone().scale(w / n - .012, 1, d);
    board.rotateY(rot); board.translate(px, y + .004, pz);
    B.wood.push(paint(board, vary(i % 7 === 2 ? 0x8b7a64 : 0x78634c, i)));
  }
}
const bag = () => ({ plain: [], wood: [], stone: [], plaster: [], tile: [], shitami: [], bark: [], boards: [], rafters: [] });
// 入れ物の中身を形にして場に置く（cam：カメラがめり込まない相手にする）
function flush(rt, B, cam = true) {
  const M = mats();
  for (const k of ['plain', 'wood', 'stone', 'plaster', 'tile', 'shitami', 'bark', 'boards', 'rafters']) {
    if (!B[k].length) continue;
    const geo = mergeGeometries(B[k]);
    // 白壁と瓦は、絵の大きさを世界の大きさにそろえる（大きな面で伸びないように）
    if (k === 'plaster' || k === 'tile' || k === 'shitami') { const P = geo.attributes.position, U = geo.attributes.uv, n = geo.attributes.normal, kk = k === 'tile' ? 0.45 : 0.4; for (let i = 0; i < P.count; i++) { const ax = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); U.setXY(i, (ax ? P.getZ(i) : P.getX(i)) * kk, (k === 'tile' ? (ax ? P.getX(i) : P.getZ(i)) * 0.3 + P.getY(i) : P.getY(i) - 0.3) * kk); } }
    const m = new THREE.Mesh(geo, k === 'rafters' ? M.wood : M[k] || (M[k] = residenceRoofMat(k === 'bark' ? 'bark' : 'boards', true)));
    m.castShadow = true; m.receiveShadow = true;
    m.userData.camBlock = cam;
    if (k === 'rafters') {
      // 垂木だけを一束に結合。束の外縁から五十五歩以上離れた遠景では省く。
      geo.computeBoundingSphere();
      const center = geo.boundingSphere.center.clone(), radius = geo.boundingSphere.radius;
      geo.translate(-center.x, -center.y, -center.z);
      const lod = new THREE.LOD(); lod.position.copy(center);
      m.userData.camBlock = false;
      lod.addLevel(m, 0); lod.addLevel(new THREE.Group(), radius + 55);
      rt.scene.add(lod);
    } else rt.scene.add(m);
    B[k] = [];
  }
}
// 置いた向きの箱（rot は y 軸まわり）
function box(P, hex, x, y, z, w, h, d, rot = 0) {
  const g = CASTLE_BOX.clone().scale(w, h, d);
  if (rot) g.rotateY(rot);
  g.translate(x, y, z);
  P.push(paint(g, hex));
}
// 石の箱：面ごとに UV を大きさに合わせる（石の大きさがそろうように）
function stoneBox(P, hex, x, y, z, w, h, d, rot = 0, tilt = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 2.2, uv.getY(i) * dims[f][1] / 2.2); }
  if (tilt) g.rotateX(tilt);
  if (rot) g.rotateY(rot);
  g.translate(x, y, z);
  P.push(paint(g, hex));
}
// 箱を線 (ax,az)-(bx,bz) の向きに置く（out：左手側へずらす量）
function boxAlong(P, hex, ax, az, bx, bz, w, h, d, y, out = 0) {
  const len = Math.hypot(bx - ax, bz - az);
  const g = new THREE.BoxGeometry(len * w, h, d);
  const nx = -(bz - az) / len, nz = (bx - ax) / len;
  g.rotateY(Math.atan2(-(bz - az), bx - ax));
  g.translate((ax + bx) / 2 + nx * out, y, (az + bz) / 2 + nz * out);
  P.push(paint(g, hex));
}
// 線に沿って置いた板を、外（out の側）へ傾ける：瓦の屋根の片面（tilt > 0 で外へ下る）
function slopeAlong(P, hex, ax, az, bx, bz, w, th, d, y, out, tilt) {
  const len = Math.hypot(bx - ax, bz - az);
  const g = new THREE.BoxGeometry(len * w, th, d);
  const nx = -(bz - az) / len, nz = (bx - ax) / len;
  g.rotateX(tilt);
  g.rotateY(Math.atan2(-(bz - az), bx - ax));
  g.translate((ax + bx) / 2 + nx * out, y, (az + bz) / 2 + nz * out);
  P.push(paint(g, hex));
}
const UP = new THREE.Vector3(0, 1, 0);
// 二点を結ぶ丸太・竹
function beam(P, ax, ay, az, bx, by, bz, r, hex, seg = 5) {
  const d = new THREE.Vector3(bx - ax, by - ay, bz - az);
  const g = new THREE.CylinderGeometry(r * 0.85, r, d.length(), seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  P.push(paint(g, hex));
}
// 切妻の屋根：棟の向き rot、長さ w（棟に沿う）、奥行 d、軒の高さ y、勾配 pitch
function gable(P, hex, x, y, z, w, d, rot, pitch = 0.5, th = 0.16) {
  for (const s of [-1, 1]) {
    const half = d / 2 / Math.cos(pitch);
    const g = new THREE.BoxGeometry(w, th, half + 0.3);
    g.rotateX(s * pitch);
    g.translate(0, y + Math.sin(pitch) * half / 2, s * d / 4);
    g.rotateY(rot); g.translate(x, 0, z);
    P.push(paint(g, hex));
  }
  const ridge = new THREE.BoxGeometry(w + 0.2, 0.22, 0.32);
  ridge.translate(0, y + Math.tan(pitch) * d / 2 + 0.06, 0);
  ridge.rotateY(rot); ridge.translate(x, 0, z);
  P.push(paint(ridge, 0x2a2828));
}
// 寄棟・入母屋の屋根：四角錐の台（軒の反りの代わりに、薄い庇の板を下に回す）
function hipRoof(P, hex, x, y, z, w, d, h, rot = 0, top = 0.3) {
  const r = Math.SQRT2 / 2;
  const g = new THREE.CylinderGeometry(r * top, r, 1, 4, 1);
  g.rotateY(Math.PI / 4);
  g.scale(w, h, d);
  if (rot) g.rotateY(rot);
  g.translate(x, y + h / 2, z);
  P.push(paint(g, hex));
  const e = new THREE.BoxGeometry(w + 0.1, 0.12, d + 0.1);
  if (rot) e.rotateY(rot);
  e.translate(x, y + 0.02, z);
  P.push(paint(e, shade(hex, 0.8)));
}
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();
// 置いた向きの点：局所 (lx, lz) を世界へ
const L = (x, z, rot) => (lx, lz) => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];
// 格子の面（nu×nv）：fn(u 0..1, v 0..1) → [x, y, z]。up：面の向き（法線の y が正か）をそろえる
function gridGeo(nu, nv, fn, up) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  let s = 0; const n = g.attributes.normal; for (let i = 0; i < n.count; i++) s += n.getY(i);
  if ((s > 0) !== up) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
// 反りのある寄棟の屋根（本瓦）：軒の高さ y、軒の幅 W・奥 D、高さ h、上の広さの割合 top。
//   面は軒で緩く棟で急（内へ撓む）、四隅の軒先は跳ね上がる。軒裏は木（垂木を並べる）、軒先は厚みのある瓦の端
//   wall：下の壁の半分の幅（垂木を壁から軒先へ渡す）。形は入れ物に足すだけ（描く回数は増えない）
function soriRoof(B, x, y, z, W, D, h, top, o = {}) {
  const lift = o.lift ?? h * 0.22, th = o.th ?? 0.16, nu = 10, nv = 5;
  const f = (v) => 0.45 * v + 0.55 * v * v;
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    const al = (k % 2 ? D : W) / 2, ou = (k % 2 ? W : D) / 2;
    const pt = (u, v, dy) => {
      const s = 1 - v + v * top, lx = u * al * s, lz = ou * s;
      const yy = y + h * f(v) + lift * u ** 4 * (1 - v) ** 2 + dy;
      return [x + lx * ca + lz * sa, yy, z - lx * sa + lz * ca];
    };
    B.tile.push(paint(gridGeo(nu, nv, (i, j) => pt(i * 2 - 1, j, 0), true), o.hex ?? 0x3b3a3a));
    // 軒裏（木）：軒から壁の内まで
    const vw = o.wall ? Math.min(0.95, (1 - o.wall / ou) / (1 - top)) : 0.6;
    B.wood.push(paint(gridGeo(nu, 2, (i, j) => pt(i * 2 - 1, j * vw, -th), false), 0x4a3a2a));
    // 軒先の厚み（瓦の端の黒い帯と、その下の白い木口の線）
    B.plain.push(paint(gridGeo(nu, 1, (i, j) => { const p = pt(i * 2 - 1, 0, 0), q = pt(i * 2 - 1, 0, -th); return j ? q : p; }, true), 0x262424));
    // 垂木：軒裏に並べる（隅は短く）
    if (o.wall) {
      const n = Math.max(6, Math.round(al * 2 / 0.42));
      for (let r = 1; r < n; r++) {
        const u = r / n * 2 - 1, p0 = pt(u * 0.98, 0.02, -th - 0.03), p1 = pt(u, vw, -th - 0.03);
        beam(B.wood, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], 0.035, 0x5a4636, 4);
      }
    }
  }
  // 頂：小さな棟と露盤
  if (top > 0) {
    box(B.tile, 0x2e2c2c, x, y + h + 0.08, z, W * top + 0.2, 0.2, D * top + 0.2);
    box(B.plain, 0x262424, x, y + h + 0.26, z, 0.36, 0.2, 0.36);
  }
}
// 格子窓：壁の面に黒い奥・木の枠・縦の格子（中心 x,y,z、幅 w・高さ h、面の向き r、外へ s だけ出す）
function koshiMado(B, x, y, z, w, h, r, n = 5) {
  box(B.plain, 0x161412, x, y, z, w, h, 0.05, r);
  const cx = Math.cos(r), sz = -Math.sin(r), nx = Math.sin(r), nz = Math.cos(r);
  box(B.wood, 0x3a2c20, x + nx * 0.03, y + h / 2 + 0.04, z + nz * 0.03, w + 0.16, 0.08, 0.07, r);
  box(B.wood, 0x3a2c20, x + nx * 0.03, y - h / 2 - 0.04, z + nz * 0.03, w + 0.22, 0.09, 0.1, r);
  for (let b = 0; b < n; b++) { const t = ((b + 0.5) / n - 0.5) * w; box(B.wood, 0x4a3a2a, x + cx * t + nx * 0.04, y, z + sz * t + nz * 0.04, 0.05, h, 0.05, r); }
}

// ---------------- 塀・石垣・柵 ----------------
// 線の外向き（中心 c から遠い側）
function outN(ax, az, bx, bz, c) {
  const len = Math.hypot(bx - ax, bz - az);
  let nx = -(bz - az) / len, nz = (bx - ax) / len;
  if ((ax + bx) / 2 * nx + (az + bz) / 2 * nz - (c.x * nx + c.z * nz) < 0) { nx = -nx; nz = -nz; }
  return { x: nx, z: nz };
}
// 屏風折れ：長い塀の辺を、内へ浅い「く」の字に折っていく（dep：折れの深さ、tooth：一つの折れの長さ）。
//   角から margin の内と、keep の点（門・梯子・搦手）の近くは折らない
function byobu(pts, c, keep, dep = 1.1, tooth = 4.4, margin = 7) {
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / len, uz = (bz - az) / len, N = outN(ax, az, bx, bz, c);
    for (let s = margin; s + tooth <= len - margin; s += tooth * 2) {
      const mx = ax + ux * (s + tooth / 2), mz = az + uz * (s + tooth / 2);
      if (keep.some(([kx, kz]) => Math.hypot(kx - mx, kz - mz) < 7.5)) continue;
      out.push([ax + ux * s, az + uz * s], [mx - N.x * dep, mz - N.z * dep], [ax + ux * (s + tooth), az + uz * (s + tooth)]);
    }
    out.push([bx, bz]);
  }
  return out;
}
// 土塀：石の腰、白い漆喰、長押の黒い筋、瓦の屋根。両の面に狭間（外は低い鉄砲狭間と縦長の矢狭間を交互に）
// o.shitami（石垣の無い古い城）：『甲冑と戦国の攻城兵器』の図のとおり、砂利を塗り込めた土の壁に板葺の笠
function dobeiLine(B, W, pts, c, o = {}) {
  let k = 0;
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / 1.6));
    const N = outN(ax, az, bx, bz, c);
    for (let i = 0; i < n; i++, k++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const y = Math.min(W.heightAt(mx - N.x * 0.4, mz - N.z * 0.4), W.heightAt(mx, mz) + 0.3);
      const tone = o.shitami ? [0xb09a78, 0xa8916e, 0xb8a280, 0xa48c6a][k % 4] : [0xd8d1c0, 0xd2cab8, 0xdcd6c6, 0xcfc7b3][k % 4];
      boxAlong(B.stone, vary(0x767166, k * 3), x0, z0, x1, z1, 1.02, 1.3, 0.62, y + 0.05);    // 腰の石（石垣より暗く、苔で青み）
      if (o.shitami) boxAlong(B.plaster, tone, x0, z0, x1, z1, 1.02, 1.8, 0.4, y + 1.55);   // 古い城：砂利を塗り込めた土の壁
      else boxAlong(B.plaster, tone, x0, z0, x1, z1, 1.02, 1.8, 0.36, y + 1.55);         // 漆喰の壁
      // 漆喰の汚れ：軒下の雨だれの筋、足もとの泥はね、ところどころ剥げて土壁がのぞく
      boxAlong(B.plain, shade(tone, 0.78), x0, z0, x1, z1, 1.02, 0.22, 0.37, y + 2.12);
      if (!o.shitami) boxAlong(B.plain, shade(tone, 0.72), x0, z0, x1, z1, 1.02, 0.28, 0.37, y + 0.78);
      if ((k * 7919) % 11 < 2) boxAlong(B.plain, 0x8a7254, mx - (x1 - x0) * 0.2, mz - (z1 - z0) * 0.2, mx + (x1 - x0) * 0.15, mz + (z1 - z0) * 0.15, 1, 0.35 + ((k * 31) % 5) * 0.06, 0.375, y + 1.1 + ((k * 13) % 7) * 0.1);
      boxAlong(B.plain, 0x2f2c28, x0, z0, x1, z1, 1.02, 0.1, 0.38, y + 2.3);       // 長押
      // 瓦：両の面へ下る本瓦葺き（丸瓦の列は絵と凹凸で）。軒の裏は暗く、軒先に瓦の端が一列にのぞく。ところどころ色の違う瓦
      if (o.shitami) {
        // 板葺の笠：灰茶に褪せた板を両の面へ葺き、押さえの竹と棟の板
        const bv = vary(0x76664e, k * 5);
        for (const sd of [-1, 1]) {
          slopeAlong(B.wood, bv, x0, z0, x1, z1, 1.04, 0.05, 0.66, y + 2.48, sd * 0.29, sd * 0.38);
          boxAlong(B.plain, 0x4e4434, x0, z0, x1, z1, 1.04, 0.04, 0.05, y + 2.4, sd * 0.42);      // 押さえの竹
        }
        boxAlong(B.plain, 0x1e1a14, x0, z0, x1, z1, 1.02, 0.05, 0.9, y + 2.32);       // 軒の裏の影
        boxAlong(B.wood, 0x5a4a36, x0, z0, x1, z1, 1.04, 0.1, 0.22, y + 2.62);        // 棟の板
      } else {
        const tv = vary(0x3b3a3a, k * 5);
        for (const sd of [-1, 1]) {
          slopeAlong(B.tile, tv, x0, z0, x1, z1, 1.04, 0.1, 0.7, y + 2.5, sd * 0.3, sd * 0.4);
          boxAlong(B.plain, 0x4a4845, x0, z0, x1, z1, 1.04, 0.1, 0.07, y + 2.35, sd * 0.62);      // 軒先の瓦の端
        }
        boxAlong(B.plain, 0x151312, x0, z0, x1, z1, 1.02, 0.06, 1.1, y + 2.32);       // 軒の裏の影
        boxAlong(B.plain, 0x2e2d2d, x0, z0, x1, z1, 1.04, 0.2, 0.3, y + 2.68);        // 棟
        boxAlong(B.plain, 0x6a6863, x0, z0, x1, z1, 1.04, 0.03, 0.31, y + 2.79);      // 棟の上の熨斗瓦の明かり
      }
      // 狭間（外と内の両の面に、同じ所に穴）。鉄砲狭間は構えた筒の高さ。穴の所は o.holes に書き、城兵が真後ろに立って撃つ
      // 矢狭間は縦 97×横 21cm の縦長、鉄砲狭間は膝射ちの高さ（『甲冑と戦国の攻城兵器』）
      const hy = y + (k % 2 ? 1.4 : 1.15), hh = k % 2 ? 0.95 : 0.22;
      if (o.holes) o.holes.push({ x: mx, z: mz, y: hy, kind: k % 2 ? 'bow' : 'gun' });
      const sgn = (bx - ax) * N.z - (bz - az) * N.x > 0 ? 1 : -1;   // boxAlong の out は左手側。外向きの符号にそろえる
      const hw = k % 2 ? 0.21 / Math.max(0.5, len / n) : 0.12;
      boxAlong(B.plain, 0x161412, x0, z0, x1, z1, hw, hh, 0.06, hy, sgn * 0.21);
      boxAlong(B.plain, 0x221d18, x0, z0, x1, z1, hw, hh, 0.06, hy, -sgn * 0.21);
      // 内の面の控え柱（二間ごと）
      if (k % 3 === 0 && !o.noBrace) {
        const px = x0 - N.x * 0.9, pz = z0 - N.z * 0.9;
        beam(B.wood, px, W.heightAt(px, pz) - 0.1, pz, x0 - N.x * 0.22, y + 1.9, z0 - N.z * 0.22, 0.07, 0x4e3a28, 4);
      }
    }
  }
}
// 石垣：塀の外の面から堀の底まで、反りをつけて積む（上ほど内へ寄る）
function ishigakiLine(B, W, pts, c, o = {}) {
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / 2.4));
    const N = outN(ax, az, bx, bz, c);
    const rot = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (o.skip && Math.hypot(x - o.skip.x, z - o.skip.z) < 3.5) continue;
      const top = W.heightAt(x - N.x * 0.3, z - N.z * 0.3) + 0.25;
      const bot = Math.min(W.heightAt(x + N.x * 2.6, z + N.z * 2.6), W.heightAt(x + N.x * 4, z + N.z * 4)) - 0.6;
      const h = Math.max(1.2, top - bot);
      // 面：少し外へ出して、上が内へ傾く（勾配）
      const lean = o.lean ?? 0.22;
      const cx = x + N.x * (0.6 + h * lean * 0.5), cz = z + N.z * (0.6 + h * lean * 0.5);
      const g = new THREE.BoxGeometry(len / n + 0.06, h, 1.3);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (len / n) / 2.2, uv.getY(k) * h / 2.2);
      // 外向き N の側を +z に取る向きに回し、上を内へ倒す
      const face = Math.atan2(N.x, N.z);
      g.rotateX(-lean);
      g.rotateY(face);
      g.translate(cx, bot + h / 2, cz);
      B.stone.push(paint(g, vary(0x9a958a, i + s * 7)));
      void rot;
    }
  }
}
// 柵：先を尖らせた丸太を隙間なく並べ、横木二本で結ぶ
const SAKU_RAILS = (h) => [0.35, 0.35 + (h - 0.85) / 3, 0.35 + (h - 0.85) * 2 / 3, h - 0.5];
// 杭の柵：先を尖らせた丸太を間を空けて並べ（『甲冑と戦国の攻城兵器』の朝倉家の柵は一間に五本ほど）、横木を多く渡して縄で結ぶ。
// 木は風雨で灰茶に褪せた色（gap：杭の間）
function sakuLine(B, W, pts, h = 2.5, gap = 0.46) {
  let k = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / gap));
    const ya = W.heightAt(ax, az), yb = W.heightAt(bx, bz);
    const px = -(bz - az) / (len || 1), pz = (bx - ax) / (len || 1);
    for (let j = 0; j < n; j++, k++) {
      const t = (j + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = W.heightAt(x, z);
      const hh = h * (0.88 + ((k * 37) % 10) / 40), rr = 0.1 + ((k * 13) % 5) * 0.012;
      const cyl = new THREE.CylinderGeometry(rr, rr * 1.15, hh + 0.5, 5, 1, true);
      cyl.rotateZ((((k * 29) % 9) - 4) * 0.012);
      cyl.translate(x, y + hh / 2 - 0.25, z); B.wood.push(paint(cyl, vary(0x6f675a, k)));
      const tip = new THREE.ConeGeometry(rr, 0.42 + ((k * 7) % 4) * 0.06, 5, 1, true); tip.translate(x, y + hh + 0.2, z); B.wood.push(paint(tip, vary(0x8c8272, k + 3)));
      // 縄の結び目：二本に一つ、横木と杭の交わる所
      for (const r of SAKU_RAILS(h)) { const kn = new THREE.CylinderGeometry(rr + 0.035, rr + 0.035, 0.09, 5, 1, true); kn.translate(x, mix(ya, yb, t) + r, z); B.wood.push(paint(kn, 0x8e7d5a)); }
    }
    for (const r of SAKU_RAILS(h)) beam(B.wood, ax + px * 0.14, ya + r, az + pz * 0.14, bx + px * 0.14, yb + r, bz + pz * 0.14, 0.065, 0x5c554a, 4);
  }
}

// 板塀：縦板の継ぎ目は使い回す木の絵、笠は薄い板葺き。材質ごとに結合する。
function itaLine(B, W, pts, h = 2.6, plaster = false) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(len / 2));
    for (let j = 0; j < n; j++) {
      const t0 = j / n, t1 = (j + 1) / n;
      const x0 = mix(ax, bx, t0), z0 = mix(az, bz, t0), x1 = mix(ax, bx, t1), z1 = mix(az, bz, t1);
      const y = W.heightAt((x0 + x1) / 2, (z0 + z1) / 2);
      if (!plaster) {
        // 内側の囲いも二メートルの一枚板にせず、古板の継ぎ目と根元の湿りを出す。
        // 箱の原形と木の材質を使い、既存の束へ結合する。
        const count = Math.ceil(len / n / .34), angle = Math.atan2(-(z1 - z0), x1 - x0);
        for (let k = 0; k < count; k++) {
          const u = (k + .5) / count, px = mix(x0, x1, u), pz = mix(z0, z1, u);
          const gy = W.heightAt(px, pz), top = y + h + ((j + k) % 3 - 1) * .018;
          const width = len / n / count - .008, col = vary((j + k) % 5 === 2 ? 0x8a7a63 : 0x76644e, j * 7 + k);
          box(B.wood, col, px, (gy + top) / 2, pz, width, top - gy, .12, angle);
          box(B.wood, 0x534b3a, px, gy + .14, pz, width, .28, .124, angle);
        }
      } else boxAlong(plaster ? B.plaster : B.wood, plaster ? vary(0xd8d1bd, j) : vary(0x65533e, j), x0, z0, x1, z1, 1.01, h, plaster ? .28 : .12, y + h / 2);
      if (plaster) {
        // 館の内塀は白い塗壁と木の腰。石積みや鉄砲狭間を付けない。
        boxAlong(B.wood, 0x67523c, x0, z0, x1, z1, 1.01, .32, .3, y + .16);
        boxAlong(B.plain, 0xb9ad94, x0, z0, x1, z1, 1.01, .09, .29, y + .36);
      }
      if (true) {
        // 写真の笠は平たい角材でなく、雨を落とす幅広い板葺き。外形だけを結合する。
        slopeAlong(B.wood, vary(0x78654e, j), x0, z0, x1, z1, 1.03, .07, .95, y + h + .14, 0, .3);
        boxAlong(B.wood, 0x493b2d, x0, z0, x1, z1, 1.01, .12, .18, y + h);
      } else boxAlong(B.wood, 0x443628, x0, z0, x1, z1, 1.03, .12, .55, y + h);
      box(B.wood, 0x49392b, x0, y + h / 2, z0, .18, h + .15, .18);
    }
  }
}

// ---------------- 門 ----------------
// 門の扉と閂（破れると消える）。seg に沿って二枚
function doorMesh(W, seg, h = 3.1) {
  const B = bag();
  const [ax, az, bx, bz] = seg;
  const y = W.heightAt((ax + bx) / 2, (az + bz) / 2);
  for (const [t0, t1, c] of [[0.02, 0.49, 0x4a3a2a], [0.51, 0.98, 0x46372a]]) {
    const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
    boxAlong(B.wood, c, x0, z0, x1, z1, 1, h, 0.16, y + h / 2 + 0.05);
    for (const yy of [0.5, h / 2, h - 0.4]) boxAlong(B.plain, 0x2a2622, x0, z0, x1, z1, 0.96, 0.12, 0.22, y + yy);
    for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4; boxAlong(B.plain, 0x1c1a18, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, x0 + (x1 - x0) * t + 0.01, z0 + (z1 - z0) * t, 12, 0.12, 0.24, y + 1.0); }
  }
  boxAlong(B.wood, 0x3a2a1c, ax, az, bx, bz, 0.9, 0.26, 0.3, y + 1.55, 0.28);
  boxAlong(B.wood, 0x3a2a1c, ax, az, bx, bz, 0.9, 0.26, 0.3, y + 1.55, -0.28);
  const M = mats();
  const grp = new THREE.Group();
  for (const k of ['plain', 'wood']) { const m = new THREE.Mesh(mergeGeometries(B[k]), M[k]); m.castShadow = true; m.userData.camBlock = true; grp.add(m); }
  return grp;
}
// 高麗門：太い本柱に冠木、切妻の屋根。後ろに控え柱と小屋根
function koraimon(B, W, g) {
  const { c, n, w } = g;
  const y = W.heightAt(c.x, c.z);
  const rot = Math.atan2(n.x, n.z);
  const P = L(c.x, c.z, rot);
  for (const sx of [-1, 1]) {
    const [px, pz] = P(sx * (w / 2 + 0.15), 0);
    box(B.wood, 0x4e3a28, px, y + 2.0, pz, 0.46, 4.0, 0.46, rot);
    const [kx, kz] = P(sx * (w / 2 + 0.15), -2.3);
    box(B.wood, 0x4e3a28, kx, y + 1.3, kz, 0.28, 2.6, 0.28, rot);
    const [rx, rz] = P(sx * (w / 2 + 0.15), -1.15);
    gable(B.tile, 0x3b3a3a, rx, y + 2.65, rz, 2.7, 1.1, rot + Math.PI / 2, 0.4, 0.1);
  }
  box(B.wood, 0x3f2e20, c.x, y + 3.85, c.z, w + 1.7, 0.38, 0.42, rot);
  gable(B.tile, 0x3b3a3a, c.x, y + 4.15, c.z, w + 2.8, 2.0, rot, 0.45);
}
// 櫓門：門の上に白壁の渡櫓を渡す。窓（武者窓）と、扉の上の石落とし
function yaguramon(B, W, g) {
  const { c, n, w } = g;
  const y = W.heightAt(c.x, c.z);
  const face = Math.atan2(n.x, n.z), rot = face;
  const P = L(c.x, c.z, face);
  for (const sx of [-1, 1]) {
    const [px, pz] = P(sx * (w / 2 + 0.2), 0); box(B.wood, 0x4e3a28, px, y + 1.9, pz, 0.5, 3.8, 0.5, rot);
    const [ex, ez] = P(sx * (w / 2 + 1.2), 0);
    stoneBox(B.stone, 0x9a958a, ex, y - 0.6, ez, 1.9, 3.6, 3.2, rot);   // 下は坂の地の中まで埋める（浮いて見えないように）
    box(B.plaster, 0xd6cfbe, ex, y + 2.5, ez, 1.8, 2.6, 3.0, rot);
  }
  const Lw = w + 4.2;
  box(B.wood, 0x3a2a1c, c.x, y + 3.95, c.z, Lw, 0.3, 3.4, rot);                 // 床
  box(B.plaster, 0xd6cfbe, c.x, y + 5.1, c.z, Lw - 0.2, 2.0, 3.0, rot);            // 白壁
  box(B.plain, 0x2f2c28, c.x, y + 6.1, c.z, Lw, 0.1, 3.1, rot);
  for (let k = -1; k <= 1; k++) {
    // 武者窓（格子）：外と内に
    for (const sd of [1, -1]) {
      const [wx, wz] = P(k * 2.2, sd * 1.52);
      box(B.plain, 0x161412, wx, y + 5.2, wz, 1.1, 0.55, 0.05, rot);
      for (let b = -2; b <= 2; b++) { const [bx2, bz2] = P(k * 2.2 + b * 0.2, sd * 1.56); box(B.wood, 0x5a4430, bx2, y + 5.2, bz2, 0.06, 0.58, 0.05, rot); }
    }
  }
  // 石落とし：扉の真上に張り出す（床の隙間から石を落とす）
  const [sx0, sz0] = P(0, 1.8);
  box(B.plaster, 0xd6cfbe, sx0, y + 4.6, sz0, 2.4, 1.2, 0.7, rot);
  box(B.plain, 0x161412, sx0, y + 4.02, sz0, 2.2, 0.05, 0.6, rot);
  gable(B.tile, 0x3b3a3a, c.x, y + 6.15, c.z, Lw + 1.4, 4.0, rot, 0.5);
}
// 木戸：門柱に冠木と小さな板屋根（山城・砦の門）
function kido(B, W, g) {
  const { c, n, w } = g;
  const y = W.heightAt(c.x, c.z);
  const face = Math.atan2(n.x, n.z), rot = face;
  const P = L(c.x, c.z, face);
  for (const sx of [-1, 1]) {
    const [px, pz] = P(sx * (w / 2 + 0.1), 0);
    beam(B.wood, px, y - 0.5, pz, px, y + 3.6, pz, 0.21, g.kabuki ? 0x645c4f : 0x5a4430, 7);
    const [kx, kz] = P(sx * (w / 2 + 0.1), -1.6);
    beam(B.wood, kx, y - 0.2, kz, px, y + 2.4, pz, 0.09, g.kabuki ? 0x5c554a : 0x4e3a28, 5);
  }
  if (g.kabuki) {
    // 冠木門：柱の上に太い冠木を、柱の外まで突き出して渡す。下に貫。屋根は無い。継ぎ目は縄で巻く
    const [ax, az] = P(-w / 2 - 1.2, 0), [bx, bz] = P(w / 2 + 1.2, 0);
    beam(B.wood, ax, y + 3.45, az, bx, y + 3.45, bz, 0.2, 0x625a4d, 7);
    const [cx0, cz0] = P(-w / 2 - 0.45, 0), [cx1, cz1] = P(w / 2 + 0.45, 0);
    beam(B.wood, cx0, y + 2.75, cz0, cx1, y + 2.75, cz1, 0.1, 0x5c554a, 5);
    for (const sx of [-1, 1]) for (const yy of [3.45, 2.75]) {
      const [px, pz] = P(sx * (w / 2 + 0.1), 0);
      const kn = new THREE.CylinderGeometry(0.27, 0.27, 0.16, 6, 1, true); kn.translate(px, y + yy, pz); B.wood.push(paint(kn, 0x8e7d5a));
    }
    return;
  }
  const [ax, az] = P(-w / 2 - 0.8, 0), [bx, bz] = P(w / 2 + 0.8, 0);
  beam(B.wood, ax, y + 3.3, az, bx, y + 3.3, bz, 0.17, 0x4e3a28, 6);
  gable(B.wood, 0x4a3e30, c.x, y + 3.55, c.z, w + 1.4, 1.1, rot, 0.45, 0.08);
}

// ---------------- 櫓 ----------------
// 隅櫓：石の台に白壁の一階、上は射手の立つ見晴らしの床と屋根。角に石落とし、裏に梯子段
function sumiyagura(B, W, t, shitami = false) {
  const { x, z, deck } = t;
  const y = W.heightAt(x, z);
  stoneBox(B.stone, 0x9a958a, x, y + 0.3, z, 5.8, 1.2, 5.8);
  box(B.plaster, 0xd6cfbe, x, y + deck / 2 + 0.35, z, 4.9, deck - 0.6, 4.9);
  // 古い城の櫓は、腰に墨の下見板を張る
  if (shitami) { box(B.shitami, 0x8a8580, x, y + 0.05 + deck * 0.3, z, 4.96, deck * 0.5, 4.96); box(B.plain, 0x1c1916, x, y + 0.05 + deck * 0.55, z, 5.0, 0.06, 5.0); }
  box(B.plain, 0x2f2c28, x, y + deck - 0.3, z, 5.0, 0.12, 5.0);
  // 一階の窓：格子窓（上の段）と、腰の小さな狭間
  for (let q = 0; q < 4; q++) {
    const r = q * Math.PI / 2, nx = Math.sin(r), nz = Math.cos(r), tx = Math.cos(r), tz = -Math.sin(r);
    koshiMado(B, x + nx * 2.47, y + deck * 0.58, z + nz * 2.47, 1.0, 0.5, r);
    box(B.plain, 0x161412, x + nx * 2.47 + tx * 1.4, y + 1.4, z + nz * 2.47 + tz * 1.4, 0.18, 0.22, 0.05, r);
    // 長押：窓の上の白い帯（壁の厚み）
    box(B.plaster, 0xe0d9c8, x + nx * 2.49, y + deck * 0.58 + 0.5, z + nz * 2.49, 4.9, 0.1, 0.06, r);
  }
  // 一階の庇：反りのある瓦の腰屋根（壁から軒へ下る）。軒裏に垂木
  soriRoof(B, x, y + deck - 0.62, z, 6.3, 6.3, 0.6, 4.95 / 6.3, { lift: 0.14, th: 0.12, wall: 2.45 });
  box(B.wood, 0x5a4430, x, y + deck - 0.02, z, 4.9, 0.16, 4.9);               // 上の床
  // 二階：腰は墨の下見板、上は格子（射手が格子の間から射る）、格子の上は白い小壁
  box(B.shitami, 0x3a3634, x, y + deck + 0.52, z, 4.8, 0.9, 4.8);
  for (let q = 0; q < 4; q++) {
    const r = q * Math.PI / 2, nx = Math.sin(r), nz = Math.cos(r), tx = Math.cos(r), tz = -Math.sin(r);
    // 下見板の押縁（縦の細い桟）
    for (let b = -3; b <= 3; b++) box(B.wood, 0x2a2624, x + nx * 2.42 + tx * b * 0.66, y + deck + 0.52, z + nz * 2.42 + tz * b * 0.66, 0.05, 0.9, 0.04, r);
    // 腰の長押と、格子の上の鴨居
    box(B.wood, 0x3a2c20, x + nx * 2.43, y + deck + 1.0, z + nz * 2.43, 4.9, 0.1, 0.1, r);
    box(B.wood, 0x3a2c20, x + nx * 2.43, y + deck + 1.95, z + nz * 2.43, 4.9, 0.1, 0.1, r);
    for (let b = -5; b <= 5; b++) { if (b === 0) continue; box(B.wood, 0x4a3a2a, x + nx * 2.43 + tx * b * 0.42, y + deck + 1.48, z + nz * 2.43 + tz * b * 0.42, 0.055, 0.9, 0.055, r); }
    box(B.plaster, 0xd6cfbe, x + nx * 2.42, y + deck + 2.2, z + nz * 2.42, 4.9, 0.42, 0.08, r);
    box(B.wood, 0x4e3a28, x + nx * 2.4, y + deck + 1.25, z + nz * 2.4, 0.16, 2.5, 0.16, r);   // 間の柱
  }
  for (const dx of [-2.35, 2.35]) for (const dz of [-2.35, 2.35]) box(B.wood, 0x4e3a28, x + dx, y + deck + 1.25, z + dz, 0.2, 2.5, 0.2);
  // 桁（屋根を受ける横木）と、反りのある宝形の本瓦の屋根。軒は深く、四隅が跳ね上がる
  box(B.wood, 0x3a2c20, x, y + deck + 2.45, z, 5.0, 0.16, 5.0);
  soriRoof(B, x, y + deck + 2.35, z, 7.0, 7.0, 2.0, 0.1, { lift: 0.42, th: 0.18, wall: 2.5 });
  // 石落とし：外の二つの面に、床の張り出し
  for (const [dx, dz] of t.out || [[0, 1]]) {
    box(B.plaster, 0xd6cfbe, x + dx * 2.8, y + deck - 1.2, z + dz * 2.8, dz ? 2.2 : 0.7, 0.9, dx ? 2.2 : 0.7);   // 上は腰屋根の軒の下に収める
    box(B.plain, 0x161412, x + dx * 2.8, y + deck - 1.66, z + dz * 2.8, dz ? 2.0 : 0.55, 0.04, dx ? 2.0 : 0.55);
  }
  // 梯子段（内側の面）
  const bx = t.in ? t.in[0] : 0, bz = t.in ? t.in[1] : -1;
  const fx = x + bx * 2.45, fz = z + bz * 2.45;
  for (const s of [-0.35, 0.35]) beam(B.wood, fx + bx * 1.6 + bz * s, y, fz + bz * 1.6 - bx * s, fx + bz * s, y + deck, fz - bx * s, 0.05, 0x5a4430, 4);
  for (let r = 0; r < 8; r++) { const q = (r + 0.5) / 8; box(B.wood, 0x6b5238, fx + bx * 1.6 * (1 - q), y + deck * q, fz + bz * 1.6 * (1 - q), bz ? 0.7 : 0.08, 0.05, bx ? 0.7 : 0.08); }
}
// 物見櫓：丸太を組んだ高い櫓。板の囲いと板葺きの屋根、梯子
function monomi(B, W, t) {
  const { x, z } = t;
  const H = t.deck;
  const y0 = W.heightAt(x, z);
  const P = B.wood;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(P, x + sx * 1.55, y0 - 0.3, z + sz * 1.55, x + sx * 1.15, y0 + H, z + sz * 1.15, 0.13, 0x5f584c, 6);
  for (const yy of [H * 0.3, H * 0.65]) {
    const w = 1.55 - (0.4 * yy) / H;
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]]) beam(P, x + ax * w, y0 + yy, z + az * w, x + bx * w, y0 + yy, z + bz * w, 0.06, 0x5f584c, 4);
  }
  for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]]) beam(P, x + ax * 1.45, y0 + 0.4, z + az * 1.45, x + bx * 1.2, y0 + H - 0.8, z + bz * 1.2, 0.045, 0x544d43, 4);
  box(P, 0x6a6254, x, y0 + H, z, 3.2, 0.16, 3.2);
  box(P, 0x72695a, x, y0 + H + 0.55, z - 1.58, 3.2, 1.0, 0.07);
  box(P, 0x72695a, x - 1.58, y0 + H + 0.55, z, 0.07, 1.0, 3.2);
  box(P, 0x72695a, x + 1.58, y0 + H + 0.55, z, 0.07, 1.0, 3.2);
  box(P, 0x72695a, x - 0.8, y0 + H + 0.55, z + 1.58, 1.6, 1.0, 0.07);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(P, x + sx * 1.45, y0 + H, z + sz * 1.45, x + sx * 1.45, y0 + H + 2.2, z + sz * 1.45, 0.06, 0x5f584c, 4);
  hipRoof(P, 0x57524a, x, y0 + H + 2.2, z, 3.8, 3.8, 1.2, 0, 0.1);
  for (const lx of [0.45, 0.95]) beam(P, x + lx, y0, z + 2.3, x + lx, y0 + H, z + 1.6, 0.04, 0x5f584c, 4);
  for (let r = 0; r < 11; r++) { const q = (r + 0.5) / 11; box(P, 0x6a6254, x + 0.7, y0 + q * H, z + 2.3 - 0.7 * q, 0.55, 0.05, 0.06); }
}

// ---------------- 城の中の建物 ----------------
// 御殿（本丸の館）：板敷の広間、奥に襖と床の間・違い棚、東西は障子、前は障子を開け放って縁側と階。天井を張り、入母屋の屋根
// g：{ x, z, w, d, fy（床の高さ）, tile（瓦葺きか） }。当たりは奥と東西の壁（前は開いている）
function goten(B, W, g) {
  const { x, z, w, d, fy } = g;
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  const H = 3.0;
  const yb = Math.min(W.heightAt(x, z1 + 3), W.heightAt(x0 - 2, z), W.heightAt(x1 + 2, z)) - 0.2;
  // 高では床下を束石と木組みにし、縁の下から庭が透けて見えるようにする。
  if (true) {
    gotenFloorFrame(B, x, z, w, d, fy, yb);
    gotenFloorFrame(B, x, z1 + .65, w + .4, 1.3, fy - .06, yb);
  } else box(B.plain, 0x2a2622, x, (fy + yb) / 2, z, w + 0.1, fy - yb, d + 0.1);
  // 床：前の入側（縁の内の一間）は板敷、奥は畳を半畳ずらしに敷き詰める（黒い畳縁は長い辺だけ）
  const nb = Math.round(w / 0.5), iri = Math.min(1.8, d * 0.25);
  for (let i = 0; i < nb; i++) box(B.wood, vary(0x9a7a52, i), x0 + (i + 0.5) * (w / nb), fy + 0.03, z1 - iri / 2, w / nb - 0.015, 0.06, iri);
  box(B.wood, 0x3a2a1c, x, fy + 0.06, z1 - iri, w, 0.05, 0.08);   // 敷居（入側との境）
  for (const [tx, tz, tw, td] of tatamiTiles(x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - iri - 0.05, 0.955, 1.91)) {
    box(B.wood, vary(0xa49a64, Math.round(tx * 7 + tz * 3)), tx, fy + 0.04, tz, tw - 0.015, 0.08, td - 0.015);
    for (const sx of [-1, 1]) box(B.wood, 0x1d1c18, tx + sx * (tw / 2 - 0.03), fy + 0.045, tz, 0.045, 0.085, td - 0.015);
  }
  // 縁側と階（中央の三段）
  box(B.wood, 0x7a6040, x, fy - 0.02, z1 + 0.65, w + 0.4, 0.08, 1.3);
  verandaBoards(B, x, fy + .02, z1 + .65, w + .4, 1.3);
  box(B.wood, 0x3e3024, x, fy - 0.08, z1 + 1.32, w + 0.4, 0.14, 0.08);
  for (let s = 1; s <= 3; s++) box(B.wood, 0x6b5238, x, fy - s * 0.2, z1 + 1.3 + s * 0.35, 2.6, 0.08, 0.36);
  // 柱
  const bays = Math.max(3, Math.round(w / 1.9)), bw = w / bays;
  const dbays = Math.max(2, Math.round(d / 1.9)), bd = d / dbays;
  for (let i = 0; i <= bays; i++) for (const zz of [z0, z1]) box(B.wood, 0x5a4430, x0 + i * bw, fy + H / 2, zz, 0.2, H, 0.2);
  for (let j = 1; j < dbays; j++) for (const xx of [x0, x1]) box(B.wood, 0x5a4430, xx, fy + H / 2, z0 + j * bd, 0.2, H, 0.2);
  for (const zz of [z0, z1]) box(B.wood, 0x3e3024, x, fy + 2.15, zz, w, 0.12, 0.22);   // 鴨居・長押
  for (const xx of [x0, x1]) box(B.wood, 0x3e3024, xx, fy + 2.15, z, 0.22, 0.12, d);
  // 欄間（鴨居の上の透かし）と小壁
  for (const zz of [z0, z1]) box(B.plain, 0xd9d0bc, x, fy + 2.62, zz, w, 0.8, 0.1);
  for (const xx of [x0, x1]) box(B.plain, 0xd9d0bc, xx, fy + 2.62, z, 0.1, 0.8, d);
  for (let i = 0; i < bays; i++) for (let q = 0; q < 5; q++) box(B.wood, 0x5a4430, x0 + (i + (q + 0.5) / 5) * bw, fy + 2.5, z1 + 0.02, 0.04, 0.5, 0.06);
  // 奥の襖（金の地に淡い松）。一つの間を床の間と違い棚に
  const tk = Math.floor(bays / 2) - 1;
  for (let i = 0; i < bays; i++) {
    const cx = x0 + (i + 0.5) * bw;
    if (i === tk) {
      // 床の間：一段高い床框、白い壁、掛軸、床柱
      box(B.wood, 0x2a1c14, cx, fy + 0.12, z0 + 0.5, bw - 0.1, 0.2, 0.9);
      box(B.wood, 0x8a6a48, cx, fy + 0.23, z0 + 0.5, bw - 0.14, 0.03, 0.86);
      box(B.plain, 0xe0d8c6, cx, fy + 1.1, z0 + 0.06, bw - 0.1, 2.0, 0.06);
      box(B.plain, 0xefe8d8, cx, fy + 1.25, z0 + 0.11, 0.55, 1.2, 0.02);
      box(B.plain, 0x3a3630, cx, fy + 1.3, z0 + 0.125, 0.22, 0.5, 0.01);
      box(B.plain, 0x5a4a38, cx, fy + 1.86, z0 + 0.12, 0.62, 0.05, 0.03);
      box(B.wood, 0x6e4a2a, cx + bw / 2 - 0.08, fy + 1.1, z0 + 0.12, 0.16, 2.2, 0.16);
      continue;
    }
    if (i === tk + 1) {
      // 違い棚：段違いの二枚の棚と地袋
      box(B.plain, 0xe0d8c6, cx, fy + 1.1, z0 + 0.06, bw - 0.1, 2.0, 0.06);
      box(B.wood, 0x3a2a1c, cx - 0.25, fy + 1.2, z0 + 0.3, bw * 0.5, 0.05, 0.45);
      box(B.wood, 0x3a2a1c, cx + 0.25, fy + 1.45, z0 + 0.3, bw * 0.5, 0.05, 0.45);
      box(B.plain, 0xc9b27a, cx, fy + 0.25, z0 + 0.3, bw - 0.2, 0.45, 0.5);
      continue;
    }
    for (const s of [-1, 1]) {
      const px = cx + s * bw / 4;
      box(B.plain, vary(0xcab27a, i * 2 + s), px, fy + 1.07, z0 + 0.05, bw / 2 - 0.03, 2.05, 0.05);
      box(B.plain, 0x4e6a44, px + s * 0.1, fy + 1.3, z0 + 0.085, bw / 2 - 0.5, 0.35, 0.01);   // 松の緑
      box(B.plain, 0x2a2018, px - s * (bw / 4 - 0.18), fy + 1.0, z0 + 0.085, 0.05, 0.12, 0.01);  // 引手
    }
  }
  // 東西の障子（白い紙に細い桟）
  const shoji = (xx, zz, len, along) => {
    const nP = Math.max(2, Math.round(len / 0.95));
    for (let q = 0; q < nP; q++) {
      const t = -len / 2 + (q + 0.5) * len / nP;
      const px = along ? xx + t : xx, pz = along ? zz : zz + t;
      const pw = len / nP - 0.03;
      box(B.plain, 0xefe9da, px, fy + 1.05, pz, along ? pw : 0.04, 2.0, along ? 0.04 : pw);
      for (let r = 1; r < 3; r++) box(B.wood, 0x6b5238, along ? px - pw / 2 + r * pw / 3 : px, fy + 1.05, along ? pz : pz - pw / 2 + r * pw / 3, along ? 0.025 : 0.06, 2.0, along ? 0.06 : 0.025);
      for (let r = 1; r < 5; r++) box(B.wood, 0x6b5238, px, fy + 0.05 + r * 0.4, pz, along ? pw : 0.06, 0.025, along ? 0.06 : pw);
    }
  };
  shoji(x0, z, d, false); shoji(x1, z, d, false);
  // 前は障子を開け放ち、両の端に寄せて重ねる
  for (const s of [-1, 1]) for (let q = 0; q < 3; q++) box(B.plain, 0xefe9da, x + s * (w / 2 - 0.5 - q * 0.05), fy + 1.05, z1 - 0.06 - q * 0.05, 0.9, 2.0, 0.04);
  // 天井（竿縁天井）：明るい杉の天井板に、一尺五寸ごとの細い竿縁と、壁際を回る回縁
  box(B.wood, 0x8a7252, x, fy + H + 0.02, z, w + 0.2, 0.06, d + 0.2);
  for (let q = 1; q < Math.round(d / 0.45); q++) box(B.wood, 0x3e3024, x, fy + H - 0.03, z0 + q * 0.45, w, 0.045, 0.04);
  for (const zz of [z0 + 0.06, z1 - 0.06]) box(B.wood, 0x2e2016, x, fy + H - 0.06, zz, w, 0.1, 0.1);
  for (const xx of [x0 + 0.06, x1 - 0.06]) box(B.wood, 0x2e2016, xx, fy + H - 0.06, z, 0.1, 0.1, d);
  // 屋根：入母屋（寄棟の上に小さな切妻）と、深い軒
  const roofCol = g.tile ? 0x3b3a3a : g.hiwada ? 0x947344 : 0x5a4a38;
  box(B.plain, 0x2f2a24, x, fy + H + 0.35, z, w + 0.3, 0.6, d + 0.3);
  if (true) {
    residenceRoof(B, x, fy + H + .55, z, w + 3.2, d + 3.4, 2.4, 0, true, g.tile);
    residenceRoof(B, x, fy + H + 2.95, z, (w + 3.2) * .35, (d + 3.4) * .35, 1.0, 0, false, g.tile, true);
    for (const side of [-1, 1]) {
      box(B.wood, 0x806446, x + side * (w / 2 + .55), fy - .02, z, 1.1, .09, d + 1.3);
      verandaBoards(B, x + side * (w / 2 + .55), fy + .025, z, d + 1.3, 1.1, Math.PI / 2);
      for (let j = 0; j <= dbays; j++) box(B.wood, 0x554331, x + side * (w / 2 + .55), (fy + yb) / 2, z0 + j * bd, .16, fy - yb, .16);
    }
    // 重ねて開いた前の障子にも桟を付ける。中央の戦う口はそのまま。
    for (const side of [-1, 1]) for (let r = 1; r < 5; r++) box(B.wood, 0x69513a, x + side * (w / 2 - .5), fy + .05 + r * .4, z1 + .015, .9, .025, .06);
  } else {
    hipRoof(g.tile ? B.tile : g.hiwada ? B.wood : B.plain, roofCol, x, fy + H + 0.55, z, w + 3.2, d + 3.4, 2.4, 0, 0.45);
    gable(g.tile ? B.tile : g.hiwada ? B.wood : B.plain, roofCol, x, fy + H + 2.9, z, (w + 3.2) * 0.45, (d + 3.4) * 0.45, 0, 0.62, 0.14);
  }
  // 渡り廊下（東へ、蔵の方へ）
  if (g.rouka) {
    const [rx0, rz, rx1] = g.rouka;
    for (let q = 0; q <= Math.round((rx1 - rx0) / 1.8); q++) for (const s of [-1, 1]) { const px = rx0 + q * 1.8; box(B.wood, 0x5a4430, px, fy + 1.3, rz + s * 0.9, 0.16, 2.6, 0.16); }
    box(B.wood, 0x7a6040, (rx0 + rx1) / 2, fy - 0.02, rz, rx1 - rx0, 0.08, 1.9);
    if (true) {
      gotenFloorFrame(B, (rx0 + rx1) / 2, rz, rx1 - rx0, 1.7, fy - .06, yb);
      // 主殿から続く廊の屋根にも葺き目を付ける。檜皮と板を葺き分ける。
      residenceRoof(B, (rx0 + rx1) / 2, fy + 2.6, rz, rx1 - rx0 + .6, 2.6, Math.tan(.45) * 1.3, 0, false, g.tile, !!g.hiwada);
      for (const side of [-1, 1]) box(B.wood, 0x51402e, (rx0 + rx1) / 2, fy + 2.52, rz + side * .9, rx1 - rx0, .16, .18);
    } else {
      box(B.plain, 0x2a2622, (rx0 + rx1) / 2, (fy + yb) / 2, rz, rx1 - rx0, fy - yb, 1.7);
      gable(g.tile ? B.tile : g.hiwada ? B.wood : B.plain, roofCol, (rx0 + rx1) / 2, fy + 2.6, rz, rx1 - rx0 + 0.6, 2.6, 0, 0.45);
    }
  }
}
// 床板の裏と桁で影を作る。束は二間以内ごと、既存の材質別の束へ結合する。
function gotenFloorFrame(B, x, z, w, d, fy, yb) {
  box(B.wood, 0x403125, x, fy - .14, z, w, .16, d);
  const n = Math.max(1, Math.ceil(w / 3.6)), height = Math.max(.12, fy - .24 - yb);
  for (const side of [-1, 1]) {
    const zz = z + side * Math.max(0, d / 2 - .18);
    box(B.wood, 0x51402f, x, fy - .24, zz, w, .18, .18);
    for (let i = 0; i <= n; i++) {
      const xx = x - w / 2 + .18 + i * (w - .36) / n;
      box(B.stone, 0x898376, xx, yb + .18, zz, .38, .26, .38);
      box(B.wood, 0x57432f, xx, yb + height / 2, zz, .18, height, .18);
    }
  }
}
// 土の城の住まいは小さな根石と束で支える。連続した石の台にせず床下を空ける。
// 箱の原形・木と石の材質を使い回し、ほかの建物と同じ束へ結合する。
function dwellingFooting(B, W, x, z, w, d, rot, floorY) {
  const P = L(x, z, rot), n = Math.max(2, Math.ceil(w / 3));
  for (const side of [-1, 1]) {
    const lz = side * (d / 2 - .2), [bx, bz] = P(0, lz);
    box(B.wood, 0x51402f, bx, floorY - .10, bz, w, .18, .18, rot);
    for (let i = 0; i <= n; i++) {
      const [px, pz] = P(-w / 2 + .2 + i * (w - .4) / n, lz);
      const gy = Math.min(W.heightAt(px, pz), floorY - .3);
      box(B.stone, vary(0x898376, i), px, gy + .06, pz, .38, .18, .36, rot);
      const bottom = gy + .13, top = floorY - .14;
      box(B.wood, 0x57432f, px, (bottom + top) / 2, pz, .18, top - bottom, .18, rot);
    }
  }
  box(B.wood, 0x6b533a, x, floorY, z, w + .04, .10, d + .04, rot);
}
// 長屋：白壁と下見板の長い平屋、戸口を並べる（足軽の住まい・城の蔵）
function nagaya(B, W, x, z, w, d, rot, tile) {
  const y = Math.min(W.heightAt(x, z), W.heightAt(...L(x, z, rot)(w / 2, 0)), W.heightAt(...L(x, z, rot)(-w / 2, 0))) - 0.1;
  if (!tile) dwellingFooting(B, W, x, z, w, d, rot, y + .5);
  else box(B.stone, 0x8a857a, x, y + 0.25, z, w + 0.2, 0.5, d + 0.2, rot);
  box(tile ? B.plaster : B.wood, tile ? 0xd6cfbe : 0x75634c, x, y + 1.7, z, w, 2.4, d, rot);
  box(B.wood, 0x3a3026, x, y + 1.05, z, w + 0.04, 1.1, d + 0.04, rot);
  const P = L(x, z, rot);
  const n = Math.max(2, Math.round(w / 3));
  for (let k = 0; k < n; k++) {
    const lx = -w / 2 + (k + 0.5) * w / n;
    const [dx, dz] = P(lx - 0.4, d / 2 + 0.03); box(B.wood, 0x2a2018, dx, y + 1.3, dz, 0.9, 1.8, 0.05, rot);
    const [wx, wz] = P(lx + 0.7, d / 2 + 0.03); box(B.plain, 0x1e1a16, wx, y + 1.9, wz, 0.7, 0.4, 0.05, rot);
    if (true) {
      // 黒い四角だった戸口を、風雨で褪せた板戸と連子窓にする。
      const [tx, tz] = P(lx - .4, d / 2 + .075);
      box(B.wood, vary(0x796047, k), tx, y + 1.3, tz, .88, 1.76, .055, rot);
      for (const offset of [-.15, .15]) {
        const [px, pz] = P(lx - .4 + offset, d / 2 + .11);
        box(B.wood, 0x4f3e2e, px, y + 1.3, pz, .015, 1.76, .02, rot);
      }
      for (const yy of [.72, 1.88]) box(B.wood, 0x594330, tx, y + yy, tz, .88, .09, .12, rot);
      for (const yy of [.4, 2.23]) box(B.wood, 0x493727, tx, y + yy, tz, 1.04, .1, .14, rot);
      const [hx, hz] = P(lx - .1, d / 2 + .13);
      box(B.plain, 0x302b25, hx, y + 1.3, hz, .045, .14, .025, rot);
      for (let r = 1; r <= 3; r++) {
        const [px, pz] = P(lx + .35 + r * .175, d / 2 + .085);
        box(B.wood, 0x69523c, px, y + 1.9, pz, .035, .4, .07, rot);
      }
      for (const yy of [1.68, 2.12]) box(B.wood, 0x594330, wx, y + yy, wz, .8, .065, .14, rot);
    }
  }
  if (true) {
    residenceRoof(B, x, y + 2.9, z, w + 1.2, d + 1.6, Math.tan(.5) * (d + 1.6) / 2, rot, false, tile, false, 'plaster');
    for (let k = 0; k <= n; k++) {
      const [px, pz] = P(-w / 2 + k * w / n, d / 2 + .07);
      box(B.wood, 0x554331, px, y + 1.7, pz, .13, 2.4, .13, rot);
    }
  } else gable(tile ? B.tile : B.plain, tile ? 0x3b3a3a : 0x5a4a38, x, y + 2.9, z, w + 0.8, d + 1.4, rot, 0.5);
}
// 写真を参考にした屋根。形を複製して既存の材質別の束に結合する。
function residenceRoof(B, x, y, z, w, d, h, rot = 0, hip = false, tile = false, bark = false, gableKind = 'wood') {
  const geo = residenceRoofGeo(w, d, h, hip).clone();
  geo.rotateY(rot); geo.translate(x, y, z);
  (tile ? B.tile : hip || bark ? B.bark : B.boards).push(paint(geo, tile ? 0x48443f : 0xffffff));
  const P = L(x, z, rot);
  // 軒先の裏に垂木の木口と影。外へ出る短い部分だけを作り、細かい二重の垂木は省く。
  // 原形は共通の箱、材質は既存の木。小さな上屋根には付けない。
  if (w >= 5 && d >= 3) {
    for (let edge = 0; edge < (hip ? 4 : 2); edge++) {
      const angle = hip ? edge * Math.PI / 2 : edge * Math.PI;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      const half = (hip && edge % 2 ? d : w) / 2, out = (hip && edge % 2 ? w : d) / 2;
      const n = Math.min(18, Math.max(3, Math.round(half * 2 / .85)));
      const v = Math.min(1 / 3, .75 / (out * (hip ? .65 : 1)));
      for (let i = 0; i < n; i++) {
        const u = -.85 + (i + .5) * 1.7 / n;
        // 隅の反りは屋根の四分割の頂点間を補間し、軒口から垂木が浮かないようにする。
        const q = (u + 1) * 2, a = Math.floor(q) / 2 - 1, t = q - Math.floor(q);
        const corner = hip ? .16 * (a ** 4 * (1 - t) + (a + .5) ** 4 * t) : 0;
        const ax = u * half, az = out;
        const bx = ax * (hip ? 1 - .65 * v : 1), bz = out * (1 - (hip ? .65 : 1) * v);
        const rise = h * .7 * v - corner * 5 / 3 * v;
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        const [px, pz] = P((ax + bx) / 2 * ca + (az + bz) / 2 * sa, -(ax + bx) / 2 * sa + (az + bz) / 2 * ca);
        const rafter = CASTLE_BOX.clone().scale(.085, .10, Math.hypot(len, rise));
        rafter.rotateX(-Math.atan2(rise, len)); rafter.rotateY(Math.atan2(dx, dz) + angle + rot);
        rafter.translate(px, y + corner + rise / 2 - (!tile && (hip || bark) ? hip ? .21 : .15 : .07), pz);
        B.rafters.push(paint(rafter, i % 4 === 0 ? 0x806b50 : 0x594632));
      }
    }
  }
  // 檜皮の軒口：薄い一枚の面で終わらせず、葺き重ねの暗い厚みを付ける。
  // 四分割は屋根の軒の頂点に合わせ、隅の反りも同じ高さでつなぐ。
  if (!tile && (hip || bark)) {
    const pos = [], uv = [], sides = hip ? 4 : 2, thick = hip ? .18 : .12;
    for (let edge = 0; edge < sides; edge++) {
      const angle = hip ? edge * Math.PI / 2 : edge * Math.PI;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      const half = (hip && edge % 2 ? d : w) / 2, out = (hip && edge % 2 ? w : d) / 2;
      // 大屋根の張り出しを受ける垂木。隅の反りと屋根面の縮みに合わせ、軒の下だけに収める。
      // 箱の原形を使い、木の束へ結合するので描く回数は増えない。
      if (hip && true) {
        const n = Math.min(16, Math.max(3, Math.ceil(half * 2 / .9)));
        const v = Math.min(.22, .85 / (out * .65));
        for (let i = 0; i < n; i++) {
          const u = (i + .5) / n * 2 - 1;
          const ends = [0, v].map(t => {
            const lx = u * half * (1 - .65 * t), lz = out * (1 - .65 * t);
            const [px, pz] = P(lx * ca + lz * sa, -lx * sa + lz * ca);
            return new THREE.Vector3(px, y + h * (.55 * t + .45 * t * t) + .16 * u ** 4 * (1 - t) ** 2 - thick - .06, pz);
          });
          const dir = ends[1].clone().sub(ends[0]), mid = ends[0].clone().add(ends[1]).multiplyScalar(.5);
          const rafter = CASTLE_BOX.clone().scale(.09, .11, dir.length());
          rafter.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize()));
          rafter.translate(mid.x, mid.y, mid.z); B.wood.push(paint(rafter, 0x65503a));
        }
      }
      for (let i = 0; i < 4; i++) {
        const a = i / 2 - 1, b = (i + 1) / 2 - 1;
        const corners = [];
        for (const [u, down] of [[a, 0], [b, 0], [b, thick], [a, thick]]) {
          const [px, pz] = P(u * half * ca + out * sa, -u * half * sa + out * ca);
          corners.push([px, y + (hip ? .16 * u ** 4 : 0) - down, pz, u * half, down * 4]);
        }
        for (const k of [0, 1, 2, 0, 2, 3]) {
          const p = corners[k]; pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]);
        }
      }
    }
    const edge = new THREE.BufferGeometry();
    edge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    edge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); edge.computeVertexNormals();
    B.bark.push(paint(edge, 0x8b7964));
  }
  if (!hip) {
    box(B.wood, 0x584737, x, y + h + .05, z, w + .15, .16, .18, rot);
    // 番所は白い妻壁、作事小屋は吹き放し。屋根と同じ三段の曲線へ木組みを沿わせる。
    for (const end of [-1, 1]) {
      const pos = [], uv = [];
      const lx = end * (w / 2 - .32);
      for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
        const v0 = j / 3, v1 = (j + 1) / 3;
        const z0 = side * d / 2 * (1 - v0), z1 = side * d / 2 * (1 - v1);
        const h0 = h * (.55 * v0 + .45 * v0 * v0), h1 = h * (.55 * v1 + .45 * v1 * v1);
        const points = [[z0, 0], [z1, 0], [z1, h1], [z0, h0]];
        for (const k of [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]) {
          const [lz, yy] = points[k], [px, pz] = P(lx, lz);
          pos.push(px, y + yy, pz); uv.push(lz * .5, yy * .5);
        }
      }
      if (gableKind !== 'open') {
        const wall = new THREE.BufferGeometry();
        wall.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        wall.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wall.computeVertexNormals();
        (gableKind === 'plaster' ? B.plain : B.wood).push(paint(wall, gableKind === 'plaster' ? 0xd9d2c2 : 0x65513d));
      }
      const [px, pz] = P(lx, 0);
      box(B.wood, 0x493929, px, y + h / 2, pz, .12, h, .14, rot);
      if (gableKind !== 'wood') {
        // 壁の両面に梁と登り梁を見せる。箱の原形を使い、既存の木材の束へ結合する。
        box(B.wood, 0x594330, px, y + .04, pz, .18, .16, d, rot);
        for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
          const v0 = j / 3, v1 = (j + 1) / 3;
          const za = side * d / 2 * (1 - v0), zb = side * d / 2 * (1 - v1);
          const ya = h * (.55 * v0 + .45 * v0 * v0), yb = h * (.55 * v1 + .45 * v1 * v1);
          const [rx, rz] = P(lx, (za + zb) / 2);
          const rafter = CASTLE_BOX.clone().scale(.16, .13, Math.hypot(zb - za, yb - ya));
          rafter.rotateX(-Math.atan((yb - ya) / (zb - za))); rafter.rotateY(rot);
          rafter.translate(rx, y + (ya + yb) / 2 - .045, rz);
          B.wood.push(paint(rafter, 0x594330));
        }
      }
    }
    // 板を留める横桟。面の勾配に合わせて葺き目の上へ置く。
    if (!tile && !bark) for (const side of [-1, 1]) for (const v of [.27, .62]) {
      const [px, pz] = P(0, side * d / 2 * (1 - v));
      box(B.wood, 0x63513d, px, y + h * (.55 * v + .45 * v * v) + .045, pz, w, .055, .065, rot);
    }
  }
}
// 檜皮の薄い葺き重ねはキャンバスの木肌を使い、御殿群は外観だけを結合する。
function hiwadaHouse(B, W, g) {
  const { x, z, w, d, rot = 0 } = g, y = W.heightAt(x, z), P = L(x, z, rot);
  box(B.wood, 0x54412e, x, y + 1.7, z, w, 2.6, d, rot);
  if (true) {
    // 脇御殿にも束石と床下の桁。側面の障子の下へ、庭を向く濡れ縁を回す。
    dwellingFooting(B, W, x, z, w, d, rot, y + .4);
    for (const side of [-1, 1]) {
      const [ex, ez] = P(side * (w / 2 + .4), 0);
      box(B.wood, 0x786044, ex, y + .45, ez, .8, .14, d + 1, rot);
      verandaBoards(B, ex, y + .52, ez, d + 1, .8, rot + Math.PI / 2);
      const n = Math.max(2, Math.ceil(d / 3));
      const [bx, bz] = P(side * (w / 2 + .65), 0);
      box(B.wood, 0x493827, bx, y + .30, bz, .14, .16, d + .7, rot);
      for (let i = 0; i <= n; i++) {
        const [px, pz] = P(side * (w / 2 + .65), -d / 2 + i * d / n);
        const gy = Math.min(W.heightAt(px, pz), y + .04);
        box(B.stone, 0x8e8778, px, gy + .06, pz, .32, .16, .32, rot);
        box(B.wood, 0x59432f, px, (gy + .14 + y + .30) / 2, pz, .14, y + .30 - gy - .14, .14, rot);
      }
    }
  }
  box(B.wood, 0x69523a, x, y + .45, z, w + .8, .14, d + 1, rot);
  for (let i = 0; i <= Math.round(w / 2.4); i++) {
    const [px, pz] = P(-w / 2 + i * w / Math.round(w / 2.4), d / 2 + .02);
    box(B.wood, 0x3f3023, px, y + 1.7, pz, .17, 2.8, .2, rot);
    if (i < Math.round(w / 2.4)) {
      const [sx, sz] = P(-w / 2 + (i + .5) * w / Math.round(w / 2.4), d / 2 + .04);
      box(B.plain, 0xeee8dc, sx, y + 1.8, sz, w / Math.round(w / 2.4) - .24, 1.9, .06, rot);
    }
  }
  if (true) {
    // 脇御殿も主殿と同じ檜皮の葺き重ねと反り。上の切妻は寄棟の頂に合わせる。
    residenceRoof(B, x, y + 3.05, z, w + 2.8, d + 2.8, 2.5, rot, true);
    residenceRoof(B, x, y + 5.55, z, (w + 2.8) * .35, (d + 2.8) * .35, .9, rot, false, false, true);
    const bays = Math.round(w / 2.4), bw = w / bays;
    // 裏側にも柱・長押・板雨戸を通す。白い正面と同じ面を複製せず、暗い板壁の中へ格子窓を置く。
    for (let i = 0; i <= bays; i++) {
      const [px, pz] = P(-w / 2 + i * bw, -d / 2 - .055);
      box(B.wood, 0x443426, px, y + 1.7, pz, .17, 2.8, .17, rot);
      if (i === bays) continue;
      const cx = -w / 2 + (i + .5) * bw;
      const [tx, tz] = P(cx, -d / 2 - .075);
      box(B.wood, vary(0x78634b, i), tx, y + 1.7, tz, bw - .2, 2.5, .06, rot);
      if (i % 3 !== 1) continue;
      const [wx, wz] = P(cx, -d / 2 - .12);
      box(B.plain, 0x302b23, wx, y + 2.05, wz, bw * .65, .85, .035, rot);
      for (let j = -2; j <= 2; j++) {
        const [gx, gz] = P(cx + j * bw * .11, -d / 2 - .15);
        box(B.wood, 0x9a8565, gx, y + 2.05, gz, .045, .85, .045, rot);
      }
      for (const yy of [1.6, 2.5]) box(B.wood, 0x594330, wx, y + yy, wz, bw * .72, .08, .09, rot);
    }
    for (const yy of [.65, 2.8]) {
      const [px, pz] = P(0, -d / 2 - .12);
      box(B.wood, 0x54402e, px, y + yy, pz, w + .1, .12, .12, rot);
    }
    for (let i = 0; i < bays; i++) {
      const cx = -w / 2 + (i + .5) * bw;
      // 清洲の建具のように紙の下を腰板で受ける。既存の紙面を覆い、桟の数は増やさない。
      const [kx, kz] = P(cx, d / 2 + .10);
      box(B.wood, vary(0x8b7052, i), kx, y + 1.02, kz, bw - .24, .34, .05, rot);
      box(B.wood, 0x55402d, kx, y + 1.20, kz, bw - .2, .055, .09, rot);
      // 白い紙の面を細い桟で割り、端の一間は雨戸の板を見せる。
      for (let j = 1; j <= 4; j++) {
        const [px, pz] = P(cx, d / 2 + .085);
        box(B.wood, 0x6c5540, px, y + .85 + j * .36, pz, bw - .24, .025, .045, rot);
      }
      const [px, pz] = P(cx, d / 2 + .085);
      box(B.wood, 0x6c5540, px, y + 1.8, pz, .035, 1.9, .045, rot);
      if (i === 0 || i === bays - 1) {
        const [tx, tz] = P(cx - bw * .25, d / 2 + .13);
        box(B.wood, 0x725a41, tx, y + 1.8, tz, bw * .43, 1.95, .08, rot);
      }
    }
    // 写真では側面にも白い建具が続く。端の間は板戸にし、腰板は残す。
    const sideBays = Math.max(2, Math.round(d / 2.4)), bd = d / sideBays;
    for (const side of [-1, 1]) {
      for (let j = 0; j <= sideBays; j++) {
        const [px, pz] = P(side * (w / 2 + .04), -d / 2 + j * bd);
        box(B.wood, 0x3f3023, px, y + 1.7, pz, .17, 2.8, .17, rot);
        if (j === sideBays) continue;
        const lz = -d / 2 + (j + .5) * bd;
        const [sx, sz] = P(side * (w / 2 + .065), lz);
        box(j === 0 ? B.wood : B.plain, j === 0 ? 0x725a41 : 0xe4ddcd, sx, y + 1.8, sz, .06, 1.9, bd - .22, rot);
        for (const yy of [ .85, 2.75 ]) {
          const [px, pz] = P(side * (w / 2 + .105), lz);
          box(B.wood, 0x594330, px, y + yy, pz, .08, .08, bd - .16, rot);
        }
        if (j === 0) continue;
        const [kx, kz] = P(side * (w / 2 + .12), lz);
        box(B.wood, vary(0x8b7052, j), kx, y + 1.02, kz, .05, .34, bd - .22, rot);
        box(B.wood, 0x55402d, kx, y + 1.20, kz, .09, .055, bd - .16, rot);
        for (let r = 1; r <= 4; r++) {
          const [px, pz] = P(side * (w / 2 + .11), lz);
          box(B.wood, 0x6c5540, px, y + .85 + r * .36, pz, .045, .025, bd - .22, rot);
        }
        for (const offset of [-.25, .25]) {
          const [px, pz] = P(side * (w / 2 + .11), lz + offset * (bd - .22));
          box(B.wood, 0x6c5540, px, y + 1.8, pz, .045, 1.9, .025, rot);
        }
      }
    }
    const [ex, ez] = P(0, d / 2 + .5);
    box(B.wood, 0x786044, ex, y + .45, ez, w + .4, .14, 1.0, rot);
    verandaBoards(B, ex, y + .52, ez, w + .4, 1, rot);
    for (let i = 0; i <= bays; i++) {
      const [px, pz] = P(-w / 2 + i * bw, d / 2 + .82);
      box(B.wood, 0x4f3c2b, px, y + .21, pz, .15, .42, .15, rot);
    }
    for (let i = 1; i <= 2; i++) {
      const [px, pz] = P(0, d / 2 + 1 + i * .28);
      box(B.wood, 0x6b523b, px, y + .45 - i * .17, pz, 2.0, .1, .3, rot);
    }
  } else {
    hipRoof(B.wood, 0x947344, x, y + 3.05, z, w + 2.8, d + 2.8, 2.5, rot, .45);
    gable(B.wood, 0x89683f, x, y + 5.5, z, (w + 2.8) * .45, (d + 2.8) * .45, rot, .6);
  }
}
// 御殿同士を結ぶ低い渡廊下。中央の庭を横切らず、脇御殿の妻から妻へつなぐ。
function watari(B, W, g) {
  const { x, z, w, d } = g, y = W.heightAt(x, z);
  box(B.wood, 0x70583d, x, y + .45, z, w, .16, d);
  const n = Math.ceil(d / 3);
  for (let j = 0; j <= n; j++) for (const sd of [-1, 1]) {
    const pz = z - d / 2 + j * d / n;
    box(B.wood, 0x4d3928, x + sd * (w / 2 - .1), y + 1.45, pz, .15, 2.9, .15);
  }
  for (const sd of [-1, 1]) box(B.wood, 0x59422e, x + sd * (w / 2 - .1), y + 2.75, z, .15, .18, d);
  residenceRoof(B, x, y + 2.8, z, d + .4, w + .9, .65, Math.PI / 2, false, false, true);
}
function raisedKura(B, W, g) {
  const { x, z, w, d, rot = 0 } = g, y = W.heightAt(x, z), P = L(x, z, rot);
  for (const lx of [-w * .4, 0, w * .4]) for (const lz of [-d * .4, d * .4]) {
    const [px, pz] = P(lx, lz); box(B.wood, 0x4d3928, px, y + .85, pz, .28, 1.7, .28, rot);
  }
  box(B.wood, 0x6e5336, x, y + 1.6, z, w + .5, .18, d + .5, rot);
  box(B.wood, 0x68513a, x, y + 2.85, z, w, 2.4, d, rot);
  if (true) {
    residenceRoof(B, x, y + 4.1, z, w + 1.5, d + 1.5, 1.8, rot, true);
    // 写真の大型倉は入母屋。寄棟の平らな頂を小さな切妻で覆う。
    residenceRoof(B, x, y + 5.9, z, (w + 1.5) * .35, (d + 1.5) * .35, .7, rot, false, false, true);
    // 正面と背面にも板の押縁を通す。正面の戸口の幅には縦材を重ねない。
    const bays = Math.max(3, Math.ceil(w / .8));
    for (const side of [-1, 1]) {
      for (let i = 0; i <= bays; i++) {
        const lx = -w / 2 + i * w / bays;
        if (side === 1 && Math.abs(lx) < 1.05) continue;
        const [px, pz] = P(lx, side * (d / 2 + .045));
        box(B.wood, 0x4e3c2b, px, y + 2.85, pz, .07, 2.4, .07, rot);
      }
      for (const yy of [1.78, 3.98]) {
        const [px, pz] = P(0, side * (d / 2 + .065));
        box(B.wood, 0x493625, px, y + yy, pz, w + .12, .12, .14, rot);
      }
    }
    // 板壁の押縁と隅柱。扉のある正面を避け、側面にも木組みを見せる。
    for (const side of [-1, 1]) {
      for (let j = 0; j <= Math.ceil(d / .8); j++) {
        const [px, pz] = P(side * (w / 2 + .035), -d / 2 + j * d / Math.ceil(d / .8));
        box(B.wood, 0x4e3c2b, px, y + 2.85, pz, .07, 2.4, .07, rot);
      }
      const [px, pz] = P(side * (w / 2 - .06), d / 2 + .04);
      box(B.wood, 0x493625, px, y + 2.85, pz, .16, 2.4, .16, rot);
    }
    // 床下の束石と桁、正面の両開き板戸。写真の高床倉の木組みを見せる。
    for (const lx of [-w * .4, 0, w * .4]) for (const lz of [-d * .4, d * .4]) {
      const [px, pz] = P(lx, lz);
      box(B.stone, 0x928b7b, px, y + .1, pz, .46, .2, .46, rot);
    }
    for (const side of [-1, 1]) {
      const [px, pz] = P(0, side * d * .4);
      box(B.wood, 0x493725, px, y + 1.4, pz, w + .2, .2, .22, rot);
      const [dx, dz] = P(side * .43, d / 2 + .06);
      box(B.wood, 0x4f3b2a, dx, y + 2.7, dz, .83, 1.95, .1, rot);
      for (const yy of [2.05, 3.3]) box(B.wood, 0x8a7050, dx, y + yy, dz, .83, .1, .14, rot);
      const [hx, hz] = P(side * .13, d / 2 + .13);
      box(B.plain, 0x302b25, hx, y + 2.65, hz, .055, .18, .035, rot);
    }
    const [px, pz] = P(0, d / 2 + .08);
    box(B.wood, 0x483524, px, y + 3.76, pz, 2.05, .15, .2, rot);
  } else hipRoof(B.wood, 0x876744, x, y + 4.1, z, w + 1.5, d + 1.5, 1.8, rot, .35);
  for (let j = 0; j < 5; j++) { const [px, pz] = P(0, d / 2 + .3 + j * .32); box(B.wood, 0x59432e, px, y + 1.5 - j * .28, pz, 1.5, .12, .36, rot); }
  if (true) {
    // 浮いていた踏板を二本の側桁で受ける。上端を床框、下端を地面の根石へ掛ける。
    const run = 1.6, rise = 1.4;
    for (const side of [-1, 1]) {
      const [px, pz] = P(side * .62, d / 2 + .78);
      const stringer = CASTLE_BOX.clone().scale(.14, .18, Math.hypot(run, rise));
      stringer.rotateX(Math.atan2(rise, run)); stringer.rotateY(rot);
      stringer.translate(px, y + .91, pz);
      B.wood.push(paint(stringer, 0x493827));
      const [sx, sz] = P(side * .62, d / 2 + 1.52);
      box(B.stone, 0x8c8475, sx, y + .09, sz, .36, .18, .44, rot);
    }
  }
}
// 作事小屋：奥に板壁、手前は柱だけの土間。材木と作業台は屋根の下へ収める。
function sakujiHut(B, W, b) {
  const { x, z, w, d, rot = 0 } = b, P = L(x, z, rot);
  let y = W.heightAt(x, z);
  for (const lx of [-w / 2, w / 2]) for (const lz of [-d / 2, d / 2]) {
    const [px, pz] = P(lx, lz); y = Math.max(y, W.heightAt(px, pz));
  }
  const n = Math.max(2, Math.round(w / 2));
  for (const side of [-1, 1]) {
    const [ax, az] = P(0, side * d / 2);
    box(B.wood, 0x514231, ax, y + 2.55, az, w + .2, .18, .16, rot);
    for (let i = 0; i <= n; i++) {
      const [px, pz] = P(-w / 2 + i * w / n, side * d / 2), gy = W.heightAt(px, pz);
      box(B.stone, 0x8a8171, px, gy + .08, pz, .32, .16, .32, rot);
      box(B.wood, 0x62503c, px, (gy + y + 2.6) / 2, pz, .15, y + 2.6 - gy, .15, rot);
    }
  }
  const [bx, bz] = P(0, -d / 2);
  box(B.wood, 0x75614a, bx, y + 1.3, bz, w, 2.4, .09, rot);
  residenceRoof(B, x, y + 2.65, z, w + 1, d + 1.2, 1.05, rot, false, false, false, 'open');
  const [tx, tz] = P(0, d * .18);
  box(B.wood, 0x8a7050, tx, y + .82, tz, w * .58, .13, .65, rot);
  for (const side of [-1, 1]) {
    const [px, pz] = P(side * w * .22, d * .18);
    box(B.wood, 0x54412e, px, y + .4, pz, .16, .8, .52, rot);
    // 長い角材を奥の二つの台に渡す。
    const [sx, sz] = P(side * w * .27, -d * .28);
    box(B.wood, 0x594632, sx, y + .15, sz, .18, .3, .75, rot);
  }
  // 作事場の角材は桟木を挟んで三段に積む。木口をずらし、乾燥の隙間を残す。
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3; i++) {
      const [px, pz] = P(((i + row) % 3 - 1) * .1, -d * .28 + (i - 1) * .23);
      box(B.wood, vary(0x9a7c55, i + row * 3), px, y + .39 + row * .23, pz, w * (.76 + i * .02), .17, .19, rot);
    }
    if (row < 2) for (const side of [-1, 1]) {
      const [px, pz] = P(side * w * .27, -d * .28);
      box(B.wood, 0x594632, px, y + .505 + row * .23, pz, .09, .06, .72, rot);
    }
  }
  // 岡崎の作事場のように、挽いた板を側柱へ立て掛ける。積み材と作業台の脇に収める。
  // 箱の原形と木の材質を使い回し、ほかの静物と一緒に結合する。
  for (let i = 0; i < 5; i++) {
    const height = 1.45 + (i % 3) * .17, tilt = .16 + i * .025;
    const [px, pz] = P(w / 2 - .22 - Math.sin(tilt) * height / 2, (i - 2) * .23);
    const plank = CASTLE_BOX.clone().scale(.07, height, .19);
    plank.rotateZ(-tilt); plank.rotateY(rot);
    plank.translate(px, y + .06 + Math.cos(tilt) * height / 2, pz);
    B.wood.push(paint(plank, vary(0x9a805c, i)));
  }
  // 元の小屋と同じ当たりを保ち、飾りの作業台で通路を塞がない。
  solidRect(x, z, w + .18, d + .18, rot);
}
// 蔵（土蔵）：白壁に瓦、鉄の扉
function kura(B, W, x, z, w, d, rot = 0, early = false, raised = false) {
  if (raised) { raisedKura(B, W, { x, z, w, d, rot }); return; }
  if (early && true) {
    const y = W.heightAt(x, z), P = L(x, z, rot);
    // 板壁の高床倉。土台を一塊にせず床下に影と束柱を残す。
    for (const lx of [-w / 2 + .3, 0, w / 2 - .3]) for (const lz of [-d / 2 + .3, d / 2 - .3]) {
      const [px, pz] = P(lx, lz);
      box(B.stone, 0x969084, px, y + .1, pz, .42, .2, .42, rot);
      box(B.wood, 0x55412e, px, y + .6, pz, .24, 1.0, .24, rot);
    }
    box(B.wood, 0x745c41, x, y + 1.08, z, w + .2, .18, d + .2, rot);
    box(B.wood, 0x80694c, x, y + 2.35, z, w, 2.4, d, rot);
    const [dx, dz] = P(0, d / 2 + .05);
    box(B.wood, 0x493626, dx, y + 2.05, dz, 1.35, 1.85, .08, rot);
    for (let i = 1; i <= 4; i++) {
      const [px, pz] = P(0, d / 2 + i * .28);
      box(B.wood, 0x735940, px, y + 1.08 - i * .22, pz, 1.45, .12, .3, rot);
    }
    residenceRoof(B, x, y + 3.55, z, w + 1.4, d + 1.5, 1.4, rot);
    return;
  }
  if (early) { nagaya(B, W, x, z, w, d, rot, false); return; }
  const y = W.heightAt(x, z) - 0.1;
  box(B.stone, 0x8a857a, x, y + 0.4, z, w + 0.3, 0.8, d + 0.3, rot);
  box(B.plain, 0xdcd5c4, x, y + 2.2, z, w, 3.0, d, rot);
  box(B.plain, 0x2c2a28, x, y + 1.1, z, w + 0.04, 0.9, d + 0.04, rot);   // なまこ壁の代わりの黒い腰
  const P = L(x, z, rot);
  const [dx, dz] = P(0, d / 2 + 0.04); box(B.plain, 0x2f2c28, dx, y + 1.6, dz, 1.3, 2.0, 0.07, rot);
  const [wx, wz] = P(0, d / 2 + 0.04); box(B.plain, 0x2f2c28, wx, y + 3.1, wz, 0.6, 0.5, 0.07, rot);
  if (true) residenceRoof(B, x, y + 3.75, z, w + .8, d + 1.2, Math.tan(.5) * (d + 1.2) / 2, rot, false, true);
  else gable(B.tile, 0x3b3a3a, x, y + 3.75, z, w + 0.8, d + 1.2, rot, 0.5);
}
// 井戸：石の井筒、屋根と釣瓶の滑車
function ido(B, W, x, z) {
  const y = W.heightAt(x, z);
  const r = new THREE.CylinderGeometry(0.85, 0.9, 0.75, 14, 1, true); r.translate(x, y + 0.3, z); B.stone.push(paint(r, 0x8a857a));
  const top = new THREE.CylinderGeometry(0.92, 0.92, 0.1, 14); top.translate(x, y + 0.7, z); B.plain.push(paint(top, 0x6e6a62));
  const hole = new THREE.CylinderGeometry(0.72, 0.72, 0.12, 14); hole.translate(x, y + 0.72, z); B.plain.push(paint(hole, 0x0e0e0c));
  for (const s of [-1, 1]) box(B.wood, 0x5a4430, x + s * 1.0, y + 1.3, z, 0.14, 2.6, 0.14);
  box(B.wood, 0x4e3a28, x, y + 2.3, z, 2.3, 0.12, 0.12);
  const pul = new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10); pul.rotateX(Math.PI / 2); pul.translate(x, y + 2.1, z); B.wood.push(paint(pul, 0x3a2a1c));
  beam(B.wood, x - 0.12, y + 2.1, z, x - 0.12, y + 0.95, z, 0.01, 0x8a7a58, 3);
  const bk = new THREE.CylinderGeometry(0.16, 0.13, 0.28, 8); bk.translate(x - 0.12, y + 0.85, z); B.wood.push(paint(bk, 0x6b5238));
  gable(B.wood, 0x4a3e30, x, y + 2.55, z, 2.6, 1.4, 0, 0.45, 0.08);
}
// 馬屋：柱を並べた吹き放しの小屋、仕切りの板と飼い葉桶
function umaya(B, W, x, z, w, d, rot) {
  const y = W.heightAt(x, z);
  const P = L(x, z, rot);
  const n = Math.max(2, Math.round(w / 2.4));
  for (let k = 0; k <= n; k++) {
    const lx = -w / 2 + k * w / n;
    for (const lz of [-d / 2, d / 2]) { const [px, pz] = P(lx, lz); box(B.wood, 0x5a4430, px, y + 1.3, pz, 0.18, 2.6, 0.18, rot); }
    const [qx, qz] = P(lx, 0); box(B.wood, 0x6b5238, qx, y + 0.7, qz, 0.06, 1.2, d * 0.9, rot);   // 仕切り
    if (k < n) { const [tx, tz] = P(lx + w / n / 2, -d / 2 + 0.4); box(B.wood, 0x4e3a28, tx, y + 0.5, tz, w / n - 0.4, 0.35, 0.5, rot); }
  }
  const [bx, bz] = P(0, -d / 2); box(B.wood, 0x5a4a38, bx, y + 1.3, bz, w, 2.6, 0.08, rot);
  box(B.wood, 0x8a7a50, x, y + 0.05, z, w - 0.2, 0.1, d - 0.2, rot);   // 敷き藁
  if (true) residenceRoof(B, x, y + 2.6, z, w + .8, d + 1.2, Math.tan(.45) * (d + 1.2) / 2, rot);
  else gable(B.wood, 0x5a4a38, x, y + 2.6, z, w + 0.8, d + 1.2, rot, 0.45, 0.1);
}
// 侍屋敷：主屋と低い板塀、冠木門
function yashiki(B, W, x, z, w, d, rot, tile) {
  const y = W.heightAt(x, z) - 0.1;
  const P = L(x, z, rot);
  const [hx, hz] = P(0, -d * 0.12);
  if (!tile) dwellingFooting(B, W, hx, hz, w * .72, d * .55, rot, y + .5);
  else box(B.stone, 0x8a857a, hx, y + 0.3, hz, w * 0.72 + 0.2, 0.6, d * 0.55 + 0.2, rot);
  if (true) {
    // 主屋は共通の土台を使い、張り出す縁側には別の桁と束石を添える。
    const bays = Math.max(2, Math.ceil(w * .72 / 2.4));
    const lz = -d * .12 + d * .275 + 1.0;
    const [bx, bz] = P(0, lz);
    box(B.wood, 0x493827, bx, y + .47, bz, w * .72, .16, .16, rot);
    for (let i = 0; i <= bays; i++) {
      const [px, pz] = P(-w * .36 + i * w * .72 / bays, lz);
      const gy = Math.min(y + .17, W.heightAt(px, pz));
      box(B.stone, 0x8e8778, px, gy + .06, pz, .33, .16, .33, rot);
      box(B.wood, 0x59432f, px, (gy + .14 + y + .46) / 2, pz, .15, y + .46 - gy - .14, .15, rot);
    }
  }
  box(B.wood, 0x5a4632, hx, y + 1.6, hz, w * 0.72, 2.2, d * 0.55, rot);
  for (let k = -1; k <= 1; k++) { const [sx, sz] = P(k * w * 0.2, -d * 0.12 + d * 0.275 + 0.03); box(B.plain, 0xefe9da, sx, y + 1.6, sz, w * 0.18, 1.7, 0.04, rot); }
  if (true) {
    residenceRoof(B, hx, y + 2.7, hz, w * .72 + 1.8, d * .55 + 1.8, 1.7, rot, true, tile);
    const front = -d * .12 + d * .275;
    const [ex, ez] = P(0, front + .55);
    box(B.wood, 0x8a6d4c, ex, y + .6, ez, w * .72, .12, 1.1, rot);
    verandaBoards(B, ex, y + .66, ez, w * .72, 1.1, rot);
    for (let k = -1; k <= 1; k++) {
      const [sx, sz] = P(k * w * .2, front + .075);
      for (let j = 1; j <= 4; j++) box(B.wood, 0x624a32, sx, y + .75 + j * .34, sz, w * .18, .025, .06, rot);
      for (const side of [-1, 1]) {
        const [px, pz] = P(k * w * .2 + side * w * .06, front + .075);
        box(B.wood, 0x624a32, px, y + 1.6, pz, .025, 1.7, .06, rot);
      }
    }
    const [dx, dz] = P(-w * .29, front + .085);
    box(B.wood, 0x675039, dx, y + 1.55, dz, w * .1, 1.85, .08, rot);
  } else hipRoof(tile ? B.tile : B.plain, tile ? 0x3b3a3a : 0x5a4a38, hx, y + 2.7, hz, w * 0.72 + 1.8, d * 0.55 + 1.8, 1.7, rot, 0.35);
  if (!tile && w >= 10 && d >= 9) {
    // 清洲の屋敷は主屋だけでなく、門脇に切妻の付属屋を持つ。
    // 既存の敷地と当たりの内へ収め、小さい腰曲輪には増やさない。
    const sw = 2.2, sd = 1.35, courtZ = d / 2 - 1.1;
    for (const side of [-1, 1]) {
      const localX = side * (w / 2 - 1.7), [sx, sz] = P(localX, courtZ);
      const sy = W.heightAt(sx, sz), roofY = sy + 1.75;
      // 西は板囲いの物置、東は柱を見せる土間。土台に石垣を使わない。
      box(B.wood, 0x574734, sx, sy + .12, sz, sw, .16, sd, rot);
      const [backX, backZ] = P(localX, courtZ - sd / 2);
      box(B.wood, 0x75604a, backX, sy + .9, backZ, sw, 1.65, .08, rot);
      for (const end of [-1, 1]) {
        const [px, pz] = P(localX + end * sw / 2, courtZ);
        box(B.wood, 0x68533d, px, sy + .9, pz, .08, 1.65, sd, rot);
        const [postX, postZ] = P(localX + end * sw / 2, courtZ + sd / 2);
        box(B.wood, 0x493a2b, postX, sy + .9, postZ, .13, 1.8, .13, rot);
      }
      const [frontX, frontZ] = P(localX, courtZ + sd / 2);
      if (side < 0) {
        box(B.wood, 0x685440, frontX, sy + .9, frontZ, sw, 1.65, .08, rot);
        const [doorX, doorZ] = P(localX, courtZ + sd / 2 + .05);
        box(B.wood, 0x514331, doorX, sy + .85, doorZ, .8, 1.5, .06, rot);
      } else box(B.wood, 0x51402e, frontX, roofY - .08, frontZ, sw + .12, .16, .14, rot);
      residenceRoof(B, sx, roofY, sz, sw + .5, sd + .45, .65, rot, false, false, false, side > 0 ? 'open' : 'wood');
    }
  }
  // 板塀（前に冠木門の口）
  const fence = [[-w / 2, d / 2, -1.4, d / 2], [1.4, d / 2, w / 2, d / 2], [w / 2, d / 2, w / 2, -d / 2], [w / 2, -d / 2, -w / 2, -d / 2], [-w / 2, -d / 2, -w / 2, d / 2]];
  for (const [ax, az, bx, bz] of fence) {
    const [a1, a2] = P(ax, az), [b1, b2] = P(bx, bz);
    if (true) {
      // 屋敷の境は幅広の古板。縦の継ぎ目と板ごとの褪せを出し、門の口は保つ。
      const len = Math.hypot(b1 - a1, b2 - a2), n = Math.ceil(len / .38);
      const angle = Math.atan2(-(b2 - a2), b1 - a1);
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, px = a1 + (b1 - a1) * t, pz = a2 + (b2 - a2) * t;
        const gy = W.heightAt(px, pz), h = 1.65 + (i % 3) * .025;
        box(B.wood, vary(i % 7 === 3 ? 0x88745c : 0x6e6050, i), px, gy + h / 2, pz, len / n - .009, h, .065, angle);
      }
    } else boxAlong(B.wood, 0x5e4a36, a1, a2, b1, b2, 1, 1.7, 0.08, W.heightAt((a1 + b1) / 2, (a2 + b2) / 2) + 0.8);
    boxAlong(B.wood, 0x3a2e24, a1, a2, b1, b2, 1.01, 0.1, 0.16, W.heightAt((a1 + b1) / 2, (a2 + b2) / 2) + 1.7);
    if (true) {
      const count = Math.ceil(Math.hypot(b1 - a1, b2 - a2) / 2.2);
      for (let k = 0; k <= count; k++) {
        const px = a1 + (b1 - a1) * k / count, pz = a2 + (b2 - a2) * k / count;
        box(B.wood, 0x4a3828, px, W.heightAt(px, pz) + .85, pz, .14, 1.8, .14, rot);
      }
    }
  }
  for (const s of [-1, 1]) { const [gx, gz] = P(s * 1.4, d / 2); box(B.wood, 0x4e3a28, gx, y + 1.3, gz, 0.2, 2.6, 0.2, rot); }
  const [cx, cz] = P(0, d / 2); box(B.wood, 0x3e2e20, cx, y + 2.5, cz, 3.4, 0.18, 0.22, rot);
}
// 逆茂木：枝を払った木を、先を外へ向けて寝かせ並べる
function sakamogi(B, W, x, z, out) {
  const y = W.heightAt(x, z);
  const tx = Math.cos(out), tz = -Math.sin(out), nx = Math.sin(out), nz = Math.cos(out);
  beam(B.wood, x - tx * 1.1, y + 0.25, z - tz * 1.1, x + tx * 1.1, y + 0.3, z + tz * 1.1, 0.1, 0x575045, 5);
  for (let b = 0; b < 5; b++) {
    const o = (b - 2) * 0.45, j = (((Math.abs(Math.round(x * 13 + z * 7)) + b * 7) % 10) / 10);
    const bx = x + tx * o, bz = z + tz * o;
    beam(B.wood, bx, y + 0.3, bz, bx + nx * (1.2 + j * 0.5) + tx * (j - 0.5) * 0.5, y + 0.9 + j * 0.5, bz + nz * (1.2 + j * 0.5) + tz * (j - 0.5) * 0.5, 0.035, vary(0x6a6254, b + Math.round(x)), 4);
  }
}
// 乱杭：先を尖らせた杭を不揃いに打ち込む
function rankui(B, W, x, z, k) {
  const y = W.heightAt(x, z);
  const h = 1.1 + ((k * 37) % 7) * 0.1;
  const high = true;
  const g = high ? pointedStakeGeo(k).clone().scale(1, h, 1) : new THREE.CylinderGeometry(0.02, 0.09, h, 5);
  g.rotateX(((k * 13) % 9 - 4) * 0.07); g.rotateZ(((k * 29) % 9 - 4) * 0.07);
  g.translate(x, y + h / 2 - 0.15, z);
  B.wood.push(high ? g : paint(g, [0x6f675a, 0x5f584c, 0x7d7466][k % 3]));
}
// 竹束の形・材質・押す・陰の矢玉よけは taketaba.js（共通の部品。siege_rocks.js とも使い回す）
// 梯子：足元 foot から塀の上 top へ立てかける
const BRIDGE_GEOS = new Map();
function ladderMesh(foot, top, wheeled = false) {
  if (wheeled) return bridgeMesh(foot, top);
  const P = [];
  const dx = top.x - foot.x, dy = top.y - foot.y, dz = top.z - foot.z;
  const len = Math.hypot(dx, dy, dz);
  const sx = -dz / Math.hypot(dx, dz) * 0.28, sz = dx / Math.hypot(dx, dz) * 0.28;
  for (const s of [-1, 1]) beam(P, foot.x + sx * s, foot.y, foot.z + sz * s, top.x + sx * s, top.y + 0.5, top.z + sz * s, 0.05, 0x7a6848, 5);
  const n = Math.round(len / 0.36);
  for (let k = 1; k < n; k++) { const q = k / n; beam(P, foot.x + dx * q - sx, foot.y + dy * q, foot.z + dz * q - sz, foot.x + dx * q + sx, foot.y + dy * q, foot.z + dz * q + sz, 0.03, 0x6b5a3c, 4); }
  const m = new THREE.Mesh(mergeGeometries(P), mats().wood);
  m.castShadow = true;
  return m;
}
// 行天橋：横に広い踏み板を傾斜桁へ載せ、足もとを四輪の丸太台で支える。
// 高さ・長さが同じ登り口では結合した形を使い回す。兵は元の登りの経路を通る。
function bridgeMesh(foot, top) {
  const rise = top.y - foot.y, run = Math.hypot(top.x - foot.x, top.z - foot.z);
  const high = true;
  const key = `${high}:${rise.toFixed(2)}:${run.toFixed(2)}`;
  let geo = BRIDGE_GEOS.get(key);
  if (!geo) {
    const parts = [];
    const axles = high ? [.3, Math.min(2.2, run * .55)] : [.16, 1.08];
    for (const x of [-.64, .64]) {
      if (high) {
        // 丸い細棒から、踏み板を受ける厚い角材の桁へ。兵の登る線はそのまま。
        const side = new THREE.BoxGeometry(.14, .25, Math.hypot(rise, run));
        side.rotateX(-Math.atan2(rise, run)); side.translate(x, rise / 2 - .08, run / 2);
        parts.push(paint(side, 0x6e6858));
        // 台木は皮付き丸太。傾斜した梯子の角材と素材を分ける。
        beam(parts, x, .34, axles[0] - .3, x, .34, axles[1] + .3, .115, 0x655f50, 6);
        const rear = axles[1], h = rise * rear / run - .1;
        if (h > .52) box(parts, 0x746c59, x, (.43 + h) / 2, rear, .14, h - .43, .14);
        beam(parts, x, .43, axles[0], x, Math.max(.43, h), rear, .055, 0x746c59, 5);
      } else beam(parts, x, 0, 0, x, rise + .25, run, .09, 0x706048, 6);
      for (const z of axles) {
        const wheel = new THREE.CylinderGeometry(.34, .34, .14, 10); wheel.rotateZ(Math.PI / 2); wheel.translate(x * 1.4, .29, z);
        parts.push(paint(wheel, 0x948463));
        if (high) {
          const hub = new THREE.CylinderGeometry(.085, .085, .2, 6); hub.rotateZ(Math.PI / 2); hub.translate(x * 1.4, .29, z);
          parts.push(paint(hub, 0x655b49));
          // 木の円盤の外面へ木口と割れ筋を置く。輪の輪郭と車軸の位置は保つ。
          const face = new THREE.CircleGeometry(.307, 10);
          face.rotateY(Math.sign(x) * Math.PI / 2); face.translate(x * 1.4 + Math.sign(x) * .071, .29, z);
          parts.push(paint(face, 0xa59b7d));
          for (const dz of [-.12, .13]) box(parts, 0x726a55, x * 1.4 + Math.sign(x) * .073, .29, z + dz,
            .004, .5, .009);
        }
      }
    }
    for (const z of axles) {
      if (high) beam(parts, -1, .29, z, 1, .29, z, .075, 0x64563f, 6);
      else box(parts, 0x64563f, 0, .29, z, 2.0, .15, .15);
    }
    const n = Math.max(8, Math.ceil(Math.hypot(rise, run) / .32));
    for (let i = 1; i < n; i++) {
      const q = i / n;
      // 行天橋は板張りの坂でなく、間から向こうが見える梯子。段数と登る線は保つ。
      const depth = high ? Math.min(.14, run / n * .55) : Math.min(.3, run / n * 1.1);
      const color = high ? (i % 2 ? 0x918c76 : 0x817e69) : (i % 2 ? 0x9b8b68 : 0x8d7c5b);
      if (high) {
        // 階段状の水平板から、梯子の桁と同じ傾きの横板へ。板の中央の上面は元の登る高さに保つ。
        // 両端を桁の外まで渡し、細い接点だけで浮いて見えないようにする。
        const angle = Math.atan2(rise, run), tread = new THREE.BoxGeometry(1.44, .08, depth);
        tread.rotateX(-angle);
        tread.translate(0, rise * q + .04 * (1 - Math.cos(angle)), run * q + .04 * Math.sin(angle));
        parts.push(paint(tread, color));
      } else box(parts, color, 0, rise * q, run * q, 1.3, .08, depth);
    }
    geo = mergeGeometries(parts); parts.forEach(g => g.dispose());
    BRIDGE_GEOS.set(key, geo);
  }
  const m = new THREE.Mesh(geo, mats().wood);
  m.position.set(foot.x, foot.y, foot.z); m.rotation.y = Math.atan2(top.x - foot.x, top.z - foot.z);
  m.castShadow = true; m.userData.wheeled = true;
  return m;
}
// 紋の無い家の旗：家の一字を丸に入れて描く（textures.js に紋の無い家のため）
const texCache = new Map();
export function crestTexture(name, crest, color) {
  const k = name + crest;
  if (texCache.has(k)) return texCache.get(k);
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e6dfcd'; g.fillRect(0, 0, 128, 256);
  g.fillStyle = color || '#3a3a3a'; g.fillRect(0, 196, 128, 60);
  g.strokeStyle = '#16140f'; g.lineWidth = 6; g.beginPath(); g.arc(64, 82, 44, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#16140f'; g.font = 'bold 58px "Hiragino Mincho ProN", "Yu Mincho", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(crest || name[0], 64, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(k, t);
  return t;
}
function hata(world, x, z, tex, h = 5, team = 0) {
  const grp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, h, 5), new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.9 }));
  pole.position.y = h / 2; grp.add(pole);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.8), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
  cloth.position.set(0.47, h - 1.1, 0); grp.add(cloth);
  grp.position.set(x, world.heightAt(x, z), z);
  return poleAdd(grp, team);   // 12/04 F06（K391・K470 の続き）：地に刺さず、その軍の兵が持つ。持つ兵がいなければ隠す（orphan_flags.js）
}

// ======================================================================
// 縄張り（城の型紙）。どれも同じ形の入れ物を返す
//   regs[i]：曲輪（i = 1…。0 は城の外）。test(x,z)・obst（中で避ける四角）
//   gates[i]：曲輪 i と i+1 をつなぐ門（c 中心・n 外向き・w 幅・kind 高麗門/櫓門/木戸）
//   walls：塀・柵の線、towers：櫓、ladders：梯子を掛けられる所、bld：城の中の建物
// ======================================================================
function gateOf(i, c, n, w, kind, name, appD = 4) {
  const seg = [c.x - n.z * w / 2, c.z + n.x * w / 2, c.x + n.z * w / 2, c.z - n.x * w / 2];
  return { i, c, n, w, kind, name, seg, appD, app: { x: c.x + n.x * appD, z: c.z + n.z * appD }, inP: { x: c.x - n.x * 5, z: c.z - n.z * 5 } };
}
const rectPts = (R, gx, gw) => [[gx + gw / 2, R.z1], [R.x1, R.z1], [R.x1, R.z0], [R.x0, R.z0], [R.x0, R.z1], [gx - gw / 2, R.z1]];
const rectReg = (name, R, obst = []) => ({ name, test: (x, z) => inR(R, x, z), area: (R.x1 - R.x0) * (R.z1 - R.z0), obst, c: { x: (R.x0 + R.x1) / 2, z: (R.z0 + R.z1) / 2 }, rect: R });
const ringReg = (name, E, obst = []) => ({ name, test: (x, z) => ellD(E, x, z) < -1.0, area: Math.PI * E.rx * E.rz, obst, c: { x: E.cx, z: E.cz }, ring: E });

// 御殿のまわり（中へは前の縁側から入る）
const gotenBox = (G) => ({ x0: G.x - G.w / 2 - 0.9, x1: G.x + G.w / 2 + 0.9, z0: G.z - G.d / 2 - 0.9, z1: G.z + G.d / 2 + 0.3, door: { x: G.x, z: G.z + G.d / 2 + 2.5 }, doorW: G.w / 2 - 0.8 });
// 平城：水堀に囲まれた二の丸、その中に一段高い本丸。大きな城は外に三の丸、大手は枡形
function planHira(t, S, o) {
  // 大手は小さな城でも枡形（一の門をくぐって右へ折れ、二の門）。中の城から本丸の前にも枡形を重ねる
  const yakata = o.reference && o.castle === '躑躅ヶ崎館', hojo = o.reference && o.castle === '小田原城';
  const big = t >= 2, useMasu = !o.early, inMasu = !o.early && t >= 1;
  const F0 = -16;
  const hwO = 5 * Math.min(1.15, S), hwI = 3.6;          // 堀の半幅（外・本丸）
  const N2 = { x0: -(big ? 44 : 38) * S, x1: (big ? 44 : 38) * S, z1: big ? F0 - 24 * S : F0 };
  const M = useMasu ? { x0: -8, x1: 8, z0: N2.z1 - 14, z1: N2.z1 } : null;
  const H = { x0: -17 * S, x1: 17 * S, z1: N2.z1 - (useMasu ? 27 : 22) * S };
  H.z0 = H.z1 - 28 * S - (inMasu ? 9 : 0);
  // 本丸の枡形：本丸の南の縁の内。一の門（高麗門）をくぐって左へ折れ、櫓門から本丸へ
  const M2 = inMasu ? { x0: -7, x1: 7, z0: H.z1 - 9, z1: H.z1 } : null;
  N2.z0 = H.z0 - 20 * S;
  const O3 = big ? { x0: -70 * S, x1: 70 * S, z1: F0, z0: N2.z0 - 14 * S } : null;
  const stone = o.stone, oldEarth = !stone;
  const P = { type: 'hira', t, S, big, stone, regs: [null], gates: [], walls: [], towers: [], ladders: [], bld: [], water: [], moats: [], rankui: [], sakamogi: [] };
  // 地の高さ
  const LV = { O3: 0.8, N2: yakata ? 1 : stone ? 2.2 : 1.6, H: yakata ? 1.2 : stone ? 4.0 : 3.0 };
  const moatBottom = -2.6;
  const shoji = hojo ? [[O3, 5.4, 4.2], [N2, 1.2 + hwO, hwO], [H, 1 + hwI, hwI]] : [];
  // 御殿と天守の位置
  const Hc = { x: 0, z: (H.z0 + H.z1) / 2 };
  const gw = 15 * S, gd = 8.5 * S;
  const G = { x: -4 * S, z: inMasu ? Hc.z - 4 * S : Hc.z + 1 * S, w: gw, d: gd, fy: LV.H + 0.62, tile: !o.early && (stone || t >= 2) };
  const kuraX = H.x1 - 4.5 * S, kuraZ = G.z + 2.5 * S;
  G.rouka = [G.x + gw / 2, kuraZ, kuraX - 3];
  P.goten = G;
  P.court = { x: G.x, z: G.z + gd / 2 + 6 };
  P.levels = LV;
  P.height = (x, z) => {
    let h = 0.35 * Math.sin(x * 0.04) * Math.cos(z * 0.035) + 0.25 * Math.sin(z * 0.07 + x * 0.02);
    h += (yakata ? 0 : 7) * gauss(x, z, -150, -130, 5000) + (yakata ? 0 : 6) * gauss(x, z, 150, -120, 5000) + (yakata ? 0 : 4) * gauss(x, z, -140, 90, 3000);
    const notBridge = (R) => !(Math.abs(x) < 3.2 && z > R.z1 - 1);
    if (O3) {
      const d = rectD(O3, x, z);
      h = mix(h, LV.O3, sm(1.5, -0.5, d));
      h += 1.7 * trap(Math.abs(d + (yakata || hojo ? 0 : 2.2)), yakata || hojo ? 2.8 : 2, 1.4) * (notBridge(O3) ? 1 : 0);   // 土塁
      if (notBridge(O3)) h = mix(h, yakata ? moatBottom : -1.8, trap(Math.abs(d - 5.4), 4.2, 1.8));      // 空堀
    }
    const d2 = rectD(N2, x, z);
    if (!yakata && notBridge(N2) && d2 > 0) h = mix(h, moatBottom, trap(Math.abs(d2 - 1.2 - hwO), hwO, 1.6));
    h = mix(h, LV.N2, sm(0.9, -0.4, d2));
    if (oldEarth) h += 1.2 * trap(Math.abs(d2 + (yakata || hojo ? 0 : 1.0)), yakata || hojo ? 2.6 : 1.8, 1.2) * (notBridge(N2) ? 1 : 0);
    const dh = rectD(H, x, z);
    if (!yakata && notBridge(H) && dh > 0 && d2 < 0) h = mix(h, moatBottom + 0.4, trap(Math.abs(dh - 1.0 - hwI), hwI, 1.4));
    h = mix(h, LV.H, sm(0.9, -0.4, dh));
    if (oldEarth && !yakata && !hojo) h += 1.2 * trap(Math.abs(dh + 1.0), 1.8, 1.2) * (notBridge(H) ? 1 : 0);
    if (hojo) h += 1.5 * trap(Math.abs(dh), 2.6, 1.4) * (notBridge(H) ? 1 : 0);
    // 館の門前の丸馬出し。正面の土橋は幅六メートルを保つ。
    if (yakata && z > O3.z1 + 7) {
      const r = Math.hypot(x, z - O3.z1 - 14), road = sm(3, 4, Math.abs(x));
      h = mix(h, .8, sm(15, 12, r));
      h += 1.6 * trap(Math.abs(r - 13), 2.2, 1.5) * road;
      h = mix(h, -2, trap(Math.abs(r - 18), 3, 1.5) * road);
    }
    // 北条の堀障子：堀底を横の畝と縦の畝で区切る。通る土橋は空ける。
    if (hojo) for (const [R, off, hw] of shoji) {
      const d = rectD(R, x, z);
      if (d <= 0 || !notBridge(R) || Math.abs(d - off) > hw - .8) continue;
      const along = x < R.x0 || x > R.x1 ? z : x;
      const stripe = Math.abs(((along % 9) + 9) % 9 - 4.5);
      const ridge = Math.max(trap(stripe, 1.3, 1), trap(Math.abs(d - off), .8, .6));
      h += 1.4 * ridge * trap(Math.abs(d - off), hw - .8, 1);
    }
    // 御殿の床（縁側まで）
    if (x > G.x - gw / 2 - 0.4 && x < G.x + gw / 2 + 0.4 && z > G.z - gd / 2 - 0.4 && z < G.z + gd / 2 + 1.5) h = G.fy;
    return h;
  };
  P.tint = (x, z, h, c) => {
    if ((O3 && inR(O3, x, z, 1)) || inR(N2, x, z, 1)) c.setRGB(c.r * 0.55 + 0.2, c.g * 0.45 + 0.13, c.b * 0.45 + 0.08);
    if (inR(H, x, z, 1)) c.setRGB(0.5, 0.45, 0.37);
    if (h < -0.6 && !(O3 && inR(O3, x, z))) c.setRGB(c.r * 0.6, c.g * 0.62, c.b * 0.58);
    if (yakata && z > O3.z1 + 7) {
      // 丸馬出しの空堀底は草地を暗くした色ではなく、踏み荒らされた土。
      // 草の両岸と中央の土橋には掛けず、地形と同じ幅で底だけを染める。
      const r = Math.hypot(x, z - O3.z1 - 14);
      const bare = sm(.48, .9, trap(Math.abs(r - 18), 3, 1.5) * sm(3, 4, Math.abs(x)));
      if (bare > 0) {
        const stain = .94 + .06 * Math.sin(x * .83 + Math.sin(z * .6)) * Math.cos(z * 1.17);
        c.setRGB(c.r * (1 - bare) + .30 * stain * bare,
          c.g * (1 - bare) + .245 * stain * bare, c.b * (1 - bare) + .175 * stain * bare);
      }
    }
    if (hojo) for (const [R, off, hw] of shoji) {
      const d = rectD(R, x, z);
      if (d <= 0 || (Math.abs(x) < 3.2 && z > R.z1 - 1) || Math.abs(d - off) > hw - .8) continue;
      const along = x < R.x0 || x > R.x1 ? z : x;
      const stripe = Math.abs(((along % 9) + 9) % 9 - 4.5);
      const ridge = Math.max(trap(stripe, 1.3, 1), trap(Math.abs(d - off), .8, .6));
      // 写真の堀底は湿った褐色、残した畝の天端は乾いた黄土。草地の色を底へ引き継がない。
      const dry = ridge * trap(Math.abs(d - off), hw - .8, 1);
      const stain = .96 + Math.sin(x * 1.7 + z * .9) * .04;
      c.setRGB((.28 + dry * .22) * stain, (.23 + dry * .21) * stain, (.17 + dry * .14) * stain);
      break;
    }
    if (Math.abs(x) < 3.2 && z > F0 && z < 40) c.setRGB(0.44, 0.38, 0.28);
    if (oldEarth && !yakata && !hojo) {
      // 清洲・岡崎の平場は淡い踏み土、空堀の底は湿った褐色。草の土手と一色にしない。
      const grain = Math.sin(x * 2.3 + z * 1.7) * .018 + Math.sin(x * .31 - z * .43) * .024;
      const dh = rectD(H, x, z), dn = rectD(N2, x, z);
      const level = dh < -3.2 ? LV.H : dn < -3.2 ? LV.N2 : O3 && rectD(O3, x, z) < -3.2 ? LV.O3 : null;
      if (level !== null && Math.abs(h - level) < .35) {
        const road = Math.abs(x) < 3.2 && z > H.z1 ? .035 : 0;
        c.setRGB(.57 + grain - road, .51 + grain - road, .40 + grain - road);
      } else if (h < -.6) c.setRGB(.31 + grain, .26 + grain, .19 + grain);
    }
  };
  const outer = O3 || N2;
  P.clear = (x, z) => inR(grow(outer, 26), x, z) || (Math.abs(x) < 50 && z > -20 && z < 110);
  // 曲輪と門
  const O3i = big ? 1 : 0;
  if (big) {
    P.regs.push(rectReg('三の丸', O3, [grow(N2, 1.2 + hwO * 2)]));
    P.gates.push(gateOf(0, { x: 0, z: O3.z1 }, { x: 0, z: 1 }, 5, 'korai', '三の丸 大手門', 10));
  }
  const i2 = P.regs.length - 1;   // 二の丸へ入る門の番号（外の曲輪から）
  if (useMasu) {
    P.regs.push(rectReg('枡形', M));
    P.gates.push(gateOf(i2, { x: 0, z: N2.z1 }, { x: 0, z: 1 }, 5, 'korai', '大手 一の門', 1.2 + hwO * 2 + 2));
    P.regs.push(rectReg('二の丸', N2, [grow(M, 1.0), grow(H, 1.0 + hwI * 2 + 0.6)]));
    P.gates.push(gateOf(i2 + 1, { x: M.x1, z: N2.z1 - 7 }, { x: -1, z: 0 }, 5, 'yagura', '大手 二の門（櫓門）', 4));
  } else {
    P.regs.push(rectReg('二の丸', N2, [grow(H, 1.0 + hwI * 2 + 0.6)]));
    P.gates.push(gateOf(i2, { x: 0, z: N2.z1 }, { x: 0, z: 1 }, 5, 'korai', '大手門', 1.2 + hwO * 2 + 2));
  }
  P.masu = M ? P.regs.findIndex((r) => r && r.name === '枡形') : -1;
  if (M2) {
    P.regs.push(rectReg('本丸枡形', M2));
    P.gates.push(gateOf(P.regs.length - 2, { x: 0, z: H.z1 }, { x: 0, z: 1 }, 5, 'korai', '本丸 一の門', 1.0 + hwI * 2 + 2));
    P.regs.push(rectReg('本丸', H, [gotenBox(G), grow(M2, 1.0)]));
    P.gates.push(gateOf(P.regs.length - 2, { x: M2.x0, z: H.z1 - 4.5 }, { x: 1, z: 0 }, 4.4, 'yagura', '本丸 櫓門', 3.2));
  } else {
    P.regs.push(rectReg('本丸', H, [gotenBox(G)]));
    P.gates.push(gateOf(P.regs.length - 2, { x: 0, z: H.z1 }, { x: 0, z: 1 }, 5, 'yagura', '本丸 櫓門', 1.0 + hwI * 2 + 2));
  }
  // 塀
  if (big) P.walls.push({ pts: rectPts(O3, 0, 5), kind: 'dobei', c: { x: 0, z: (O3.z0 + O3.z1) / 2 }, stone: false });
  P.walls.push({ pts: rectPts(N2, 0, 5), kind: 'dobei', c: { x: 0, z: (N2.z0 + N2.z1) / 2 }, stone });
  if (M) {
    const mc = { x: 0, z: (M.z0 + M.z1) / 2 };
    P.walls.push({ pts: [[M.x0, M.z1], [M.x0, M.z0], [M.x1, M.z0], [M.x1, N2.z1 - 9.5]], kind: 'dobei', c: mc });
    P.walls.push({ pts: [[M.x1, N2.z1 - 4.5], [M.x1, M.z1]], kind: 'dobei', c: mc });
  }
  P.walls.push({ pts: rectPts(H, 0, 5), kind: 'dobei', c: Hc, stone });
  if (M2) {
    const mc = { x: 0, z: (M2.z0 + M2.z1) / 2 };
    P.walls.push({ pts: [[M2.x1, M2.z1], [M2.x1, M2.z0], [M2.x0, M2.z0], [M2.x0, H.z1 - 6.9]], kind: 'dobei', c: mc });
    P.walls.push({ pts: [[M2.x0, H.z1 - 2.1], [M2.x0, M2.z1]], kind: 'dobei', c: mc });
  }
  // 水堀（二の丸の外と、本丸のまわり）。土橋の所で切る
  const ring = (R, off, hw, y) => {
    const zc = R.z1 + off, zb = R.z0 - off, xl = R.x0 - off, xr = R.x1 + off;
    P.water.push({ a: [3.4, zc], b: [xr + hw, zc], hw, y }, { a: [-3.4, zc], b: [xl - hw, zc], hw, y },
      { a: [xl - hw, zb], b: [xr + hw, zb], hw, y }, { a: [xr, zc - hw], b: [xr, zb + hw], hw, y }, { a: [xl, zc - hw], b: [xl, zb + hw], hw, y });
  };
  if (yakata) ring(O3, 5.4, 3.7, -1.35);
  else if (stone && !hojo) {
    ring(N2, 1.2 + hwO, hwO - 0.5, -1.35);
    ring(H, 1.0 + hwI, hwI - 0.5, -1.0);
  }
  if (O3) {
    // 三の丸の空堀の底の乱杭
    for (let k = 0; k < 60; k++) { const x = -O3.x1 + 4 + (k * 2.3) % (O3.x1 * 2 - 8); if (Math.abs(x) > 5) P.rankui.push([x, O3.z1 + 5.4 + ((k * 7) % 5 - 2) * 0.6]); }
  }
  // 櫓
  const tw = (x, z, arch, out, inn) => P.towers.push({ x, z, kind: 'sumi', deck: 3.9, arch, out, in: inn });
  const outerR = O3 || N2;
  tw(outerR.x0 + 3.4, outerR.z1 - 3.4, 3, [[0, 1], [-1, 0]], [0, -1]);
  tw(outerR.x1 - 3.4, outerR.z1 - 3.4, 3, [[0, 1], [1, 0]], [0, -1]);
  if (big) { tw(N2.x0 + 3.4, N2.z1 - 3.4, 2, [[0, 1], [-1, 0]], [0, -1]); tw(N2.x1 - 3.4, N2.z1 - 3.4, 2, [[0, 1], [1, 0]], [0, -1]); }
  if (t >= 1) { tw(H.x0 + 3.2, H.z1 - 3.2, 2, [[0, 1], [-1, 0]], [0, -1]); tw(H.x1 - 3.2, H.z1 - 3.2, 2, [[0, 1], [1, 0]], [0, -1]); }
  if (t >= 3) { tw(N2.x0 + 3.4, N2.z0 + 3.4, 0, [[0, -1], [-1, 0]], [1, 0]); tw(N2.x1 - 3.4, N2.z0 + 3.4, 0, [[0, -1], [1, 0]], [-1, 0]); tw(H.x1 - 3.2, H.z0 + 3.2, 0, [[0, -1], [1, 0]], [-1, 0]); }
  // 古い土の城の本丸は四囲の高井楼を連ねる。射手の人数は増減しない。
  if (o.early) for (const sx of [-1, 1]) {
    const x = sx < 0 ? H.x0 + 3.2 : H.x1 - 3.2, z = H.z0 + 3.2;
    if (!P.towers.some(v => Math.hypot(v.x - x, v.z - z) < 5)) tw(x, z, 0, [[sx, 0], [0, -1]], [0, 1]);
  }
  // 梯子を掛けられる所（外の面の塀）
  if (big) for (const s of [-1, 1]) P.ladders.push({ x: s * 24 * S, z: O3.z1, n: { x: 0, z: 1 }, reg: O3i, from: 0 });
  const n2i = P.regs.findIndex((r) => r && r.name === '二の丸');
  for (const s of [-1, 1]) P.ladders.push({ x: s * 20 * S, z: N2.z1, n: { x: 0, z: 1 }, reg: n2i, from: O3i });
  // 城の中の建物
  const tile = !o.early && (stone || t >= 2);
  const sx = (N2.x1 + H.x1 + 1 + hwI * 2) / 2;   // 二の丸の東西の帯の真ん中
  for (const s of [-1, 1]) {
    P.bld.push({ k: 'nagaya', x: s * sx, z: H.z1 - 6 * S, w: 16 * S, d: 5, rot: Math.PI / 2 * s, tile });
    P.bld.push({ k: 'yashiki', x: s * sx, z: H.z0 + 8 * S, w: 11, d: 10, rot: Math.PI / 2 * s, tile });
  }
  P.bld.push({ k: 'kura', x: -sx, z: H.z0 - 9 * S, w: 6, d: 4.5, rot: 0 }, { k: 'kura', x: -sx + 8, z: H.z0 - 9 * S, w: 5, d: 4, rot: 0 });
  P.bld.push({ k: 'umaya', x: sx, z: H.z0 - 9 * S, w: 11, d: 4.5, rot: 0 });
  P.bld.push({ k: 'ido', x: sx - 2, z: N2.z1 - (useMasu ? 18 : 7) }, { k: 'ido', x: H.x0 + 5, z: H.z0 + 5 });
  P.bld.push({ k: 'kura', x: kuraX, z: kuraZ, w: 5, d: 6, rot: Math.PI / 2 });
  if (big) {
    for (const s of [-1, 1]) {
      P.bld.push({ k: 'yashiki', x: s * (N2.x1 + 1.2 + hwO * 2 + (O3.x1 - N2.x1 - 1.2 - hwO * 2) / 2), z: N2.z1 - 10, w: 12, d: 11, rot: Math.PI / 2 * s, tile });
      P.bld.push({ k: 'nagaya', x: s * 40 * S, z: O3.z1 - 6, w: 18, d: 5, rot: 0, tile });
      P.bld.push({ k: 'umaya', x: s * (O3.x1 - 6), z: (O3.z0 + N2.z1) / 2 - 20, w: 12, d: 4.5, rot: Math.PI / 2 * s });
    }
  }
  if (o.tenshu) P.bld.push({ k: 'tenshu', x: H.x1 - 7 * S, z: H.z0 + 7 * S, b: 6.5 * S, floors: 3, old: o.year < 1590 });
  
  P.flags = [[-12, N2.z1 - 2], [12, N2.z1 - 2], [H.x0 + 2, H.z1 - 2], [H.x1 - 2, H.z1 - 2], [G.x - 5, G.z + gd / 2 + 3], [G.x + 5, G.z + gd / 2 + 3]];
  if (big) P.flags.push([-20, O3.z1 - 2], [20, O3.z1 - 2]);
  P.front = outer.z1;
  P.halfW = outer.x1;
  P.back = outer.z0;
  P.sallyOut = [{ x: -(outer.x1 + 22), z: outer.z1 - 16 }, { x: outer.x1 + 22, z: outer.z1 - 16 }];
  // 搦手（守る戦で打って出る口）：外の曲輪の東の塀
  const defR = P.regs[1].name === '枡形' ? N2 : P.regs[1].rect;
  P.port = gateOf(-1, { x: defR.x1, z: defR.z1 - 12 }, { x: 1, z: 0 }, 3.6, 'kido', '搦手の木戸', 4);
  P.portWall = { x: defR.x1, z0: defR.z1 - 12 - 1.8, z1: defR.z1 - 12 + 1.8 };
  // 外の曲輪の長い塀は、ところどころ内へ折る（屏風折れ）。折れの角から、塀に取り付く敵を横から撃てる。門・梯子・搦手の近くと角はまっすぐのまま
  const keep = [...P.gates.map((g) => [g.c.x, g.c.z]), [P.port.c.x, P.port.c.z], ...P.ladders.map((l) => [l.x, l.z])];
  for (const wl of P.walls) if (!yakata && !hojo && wl.pts.length > 4) wl.pts = byobu(wl.pts, wl.c, keep);
  if (yakata || hojo) {
    for (const w of P.walls) { w.kind = 'ita'; w.stone = false; }
    for (const tower of P.towers) { tower.kind = 'monomi'; tower.logFrame = true; }
    P.goten.tile = false;
    for (const b of P.bld) b.tile = false;
  }
  if (yakata) {
    // 外は土塁上の板塀、御殿を囲う二重の内塀は写真の白壁に分ける。
    for (const w of P.walls.slice(1)) { w.plaster = true; w.h = 1.9; }
    P.goten.hiwada = true;
    P.deco = [];
    for (const sd of [-1, 1]) {
      const arc = [];
      for (let j = 0; j <= 10; j++) {
        const a = .3 + j / 10 * (Math.PI / 2 - .3);
        arc.push([sd * Math.sin(a) * 13, O3.z1 + 14 + Math.cos(a) * 13]);
        P.rankui.push([sd * Math.sin(a) * 18, O3.z1 + 14 + Math.cos(a) * 18]);
      }
      P.deco.push({ pts: arc, h: 1.8, bankCenter: { x: 0, z: O3.z1 + 14 } });
      // 表の庭と門の正面は空け、両脇と奥へ御殿を並べる。
      for (const z of [N2.z1 - 12, N2.z0 + 13]) P.bld.push({ k: 'hiwada', x: sd * sx, z, w: 16, d: 8, rot: sd * Math.PI / 2 });
      P.bld.push({ k: 'hiwada', x: sd * 20, z: O3.z1 - 12, w: 14, d: 8, rot: 0 });
    }
    P.bld = P.bld.filter(b => b.k !== 'yashiki' && (b.k === 'hiwada' || !P.bld.some(g => g.k === 'hiwada' && Math.abs(g.x - b.x) < 9 && Math.abs(g.z - b.z) < 9)));
    for (const sd of [-1, 1]) {
      // 間に残る長屋も一棟として数え、屋根や壁の中へ廊下を通さない。
      const row = P.bld.filter(b => Math.abs(b.x - sd * sx) < .1 && (b.k === 'hiwada' || b.k === 'nagaya'))
        .map(b => ({ za: b.z - b.w / 2, zb: b.z + b.w / 2 })).sort((a, b) => a.za - b.za);
      for (let j = 1; j < row.length; j++) {
        const za = row[j - 1].zb, zb = row[j].za;
        if (zb > za) P.bld.push({ k: 'watari', x: sd * sx, z: (za + zb) / 2, w: 2.2, d: zb - za });
      }
    }
    P.raisedStore = true;
  }
  if (hojo) {
    // 本丸四囲の高井楼。御殿の奥と中央の道から離して並べる。
    for (const [x, z] of [[H.x0 + 3.2, H.z0 + 3.2], [H.x1 - 3.2, H.z0 + 3.2], [H.x0 + 3.2, Hc.z], [H.x1 - 3.2, Hc.z]]) {
      // 後ろの隅には既に井楼がある。同じ所へ二棟重ねず、既存の射手も保つ。
      const tower = P.towers.find(v => Math.hypot(v.x - x, v.z - z) < 5);
      if (tower) { tower.logFrame = true; tower.deck = 10; }
      else P.towers.push({ x, z, kind: 'monomi', logFrame: true, deck: 10, arch: 0 });
    }
  }
  attachNawabariPlan(P, (r) => ({ 三の丸: LV.O3, 枡形: LV.N2, 二の丸: LV.N2, 本丸枡形: LV.H, 本丸: LV.H }[r.name] ?? LV.N2));
  return P;
}

// 山城：尾根に曲輪を段に重ねる。まわりは切岸、外に横堀、背の尾根は堀切で断つ
function planYama(t, S, o) {
  const big = t >= 2;
  const rings = big
    ? [{ cx: 0, cz: -40 * S, rx: 44 * S, rz: 38 * S }, { cx: 0, cz: -48 * S, rx: 28 * S, rz: 22 * S }, { cx: 0, cz: -54 * S, rx: 13 * S, rz: 10.5 * S }]
    : [{ cx: 0, cz: -40 * S, rx: 30 * S, rz: 24 * S }, { cx: 0, cz: -48 * S, rx: 13.5 * S, rz: 10.5 * S }];
  const out0 = rings[0];
  const nat = (x, z) => {
    let h = 0.6 * Math.sin(x * 0.05) * Math.cos(z * 0.04) + 0.4 * Math.sin(z * 0.08 + x * 0.03);
    h += 27 * Math.exp(-(x * x) / (2 * 56 * 56 * S * S) - ((z - out0.cz) ** 2) / (2 * 60 * 60 * S * S));   // 山そのもの
    h += 16 * Math.exp(-(x * x) / (2 * 38 * 38)) * sm(out0.cz - 30 * S, out0.cz - 110, z);   // 北へ続く尾根
    h += 12 * gauss(x, z, -120, -90, 4000) + 10 * gauss(x, z, 125, -100, 4200) + 5 * gauss(x, z, -130, 60, 2600);
    return h;
  };
  const g0 = nat(0, out0.cz + out0.rz);
  rings.forEach((R, k) => { R.level = g0 + 5.6 * (k + 1); R.gx = o.early && k ? (k % 2 ? 4 : -4) * S : 0; });
  const P = { type: 'yama', t, S, big, stone: o.stone, regs: [null], gates: [], walls: [], towers: [], ladders: [], bld: [], water: [], rankui: [], sakamogi: [], rings };
  const inner = rings[rings.length - 1];
  const G = { x: -4 * S, z: inner.cz - 1.5 * S, w: 11 * S, d: 6.4 * S, fy: inner.level + 0.6, tile: o.stone };
  P.goten = G;
  P.court = { x: G.x, z: G.z + G.d / 2 + 4.5 };
  // 外の曲輪の下に、腰曲輪・帯曲輪を四段（左右へ互い違いにずらし、段違いに重ねる）。前は細く、横と奥は広い
  const TY = terraceSet(out0, nat, 4, { shift: o.reference ? 6 : 2.6, back: o.reference ? 3 : 1, wx: (o.reference ? 11.5 : 7.5) * S, wz: o.reference ? 9 : 7, minStep: o.reference ? 3.6 : 2.8, lift: 1.4 });
  const TYO = TY[TY.length - 1];
  P.terr = TY;
  const valley = o.reference ? { x: -(TYO.rx + 26), z: TYO.cz - 24, cx: -(TYO.rx + 26), cz: TYO.cz - 24, rx: 10, rz: 9 } : null;
  if (valley) valley.level = nat(valley.x, valley.z) + 1.4;
  const zk = TYO.cz - TYO.rz - 7;   // 堀切（尾根を断つ）
  // 竪堀：一番外の段の下から、両側の斜面へ一本ずつ落とす（位置・断面は推定）。
  const UNE = [];
  for (const sd of [-1, 1]) for (let a = 1.05; a <= 2.35; a += 1.3) {
    const r = (TYO.rx + TYO.rz) / 2;
    UNE.push([TYO.cx + Math.sin(a * sd) * (TYO.rx + 4.5), TYO.cz + Math.cos(a * sd) * (TYO.rz + 4.5), TYO.cx + Math.sin(a * sd) * (TYO.rx + 4.5 + 26), TYO.cz + Math.cos(a * sd) * (TYO.rz + 4.5 + 26 * TYO.rz / TYO.rx)]);
    void r;
  }
  // 大手道：麓の大手口から、段を切り通して何度も折れて登り、外の曲輪の門の前へ出る（坂の途中は上の段から横矢が掛かる）
  const fz = out0.cz + out0.rz, TF = TYO.cz + TYO.rz;
  const OTE = [[0, fz + 7], [-14 * S, fz + 10], [12 * S, fz + 17], [-10 * S, TF + 1], [3, TF + 10]];
  const oteTop = rings[0].level - 3.4, oteBot = nat(3, TF + 10), oteLen = polyAt(OTE, 3, TF + 10).len;
  P.ote = OTE;
  P.height = (x, z) => {
    const h0 = nat(x, z);
    let h = h0;
    const e0 = ellD(out0, x, z);
    const op = e0 > 2 && e0 < 44 ? polyAt(OTE, x, z) : null;
    const bridge = op && op.d < 3.4;
    if (e0 < 70) {
      h = terraceH(TY, h, x, z);
      const eo = ellD(TYO, x, z);
      if (!bridge) h -= 2.6 * trap(Math.abs(eo - 3.6), 2.4, 1.3);                 // 横堀（一番外の段の下）
      if (eo > 3 && eo < 36) for (const u of UNE) { const d = segDist(x, z, u[0], u[1], u[2], u[3]); if (d < 2.4) h -= 1.9 * trap(d, 1.5, 0.9); }
      // 大手道：道のりに沿って一様に下る。段を横切る所は切り通し・盛り土、堀は土橋で渡る
      // 肩の幅は高さの差に応じて広げ、折れの間は両方の坂を滑らかに混ぜる（狭い肩と最寄りの一筋だけでは、尖った三角の土の山が並ぶ）
      if (op && op.d < 15) {
        let num = 0, den = 0, wm = 0, acc = 0;
        for (let i = 0; i < OTE.length - 1; i++) {
          const [ax, az] = OTE[i], [bx, bz] = OTE[i + 1], dx = bx - ax, dz = bz - az, Ls = Math.hypot(dx, dz) || 1;
          const q = clamp01(((x - ax) * dx + (z - az) * dz) / (Ls * Ls)), d = Math.hypot(x - ax - dx * q, z - az - dz * q);
          const ramp = mix(oteTop, oteBot, (acc + q * Ls) / oteLen);
          acc += Ls;
          const w = sm(2.3 + Math.min(11, 1.5 + Math.abs(ramp - h) * 1.6), 2.3, d);
          if (w <= 0) continue;
          const w4 = w * w * w * w;
          num += w4 * ramp; den += w4; wm = Math.max(wm, w);
        }
        if (den > 0) h = mix(h, num / den, wm);
      }
    }
    h -= 6 * trap(Math.abs(z - zk), 3.4, 2.2) * sm(56, 44, Math.abs(x)) * (e0 > 4 ? 1 : 0);   // 堀切
    for (const R of rings) {
      const e = ellD(R, x, z);
      // 大手の坂は、外の曲輪の門から段を切り通して、堀の先の地まで一筋に下る
      const rl = 9;
      if (e > rl + 3) continue;
      const hPrev = h;
      // 石垣の曲輪は、塀の下からすぐ石垣で落とす（土の曲輪は草の土塁を盛って、切岸で落とす）
      const lip = R.stone ? 0 : 1.1 * trap(Math.abs(e + 1.5), 1.2, 0.9);
      const normal = mix(hPrev, R.level + lip, R.stone ? sm(0.5, -0.9, e) : sm(2.2, 0, e));
      const cor = sm(4.4, 2.6, Math.abs(x - R.gx)) * (z > R.cz ? 1 : 0);
      if (cor > 0 && e > -4 && e < rl + 1) {
        const ramp = mix(R === out0 ? oteTop : hPrev, R.level, sm(rl, -2.5, e));
        h = mix(normal, Math.max(ramp, e < -2 ? normal : -99), cor);
        if (e < -2) h = mix(normal, R.level, cor);
      } else h = normal;
    }
    if (valley) {
      const e = ellD(valley, x, z);
      if (e < 4) h = mix(h, valley.level, sm(4, -1, e));
    }
    if (x > G.x - G.w / 2 - 0.4 && x < G.x + G.w / 2 + 0.4 && z > G.z - G.d / 2 - 0.4 && z < G.z + G.d / 2 + 1.5) h = G.fy;
    return h;
  };
  P.tint = (x, z, h, c) => {
    const e0 = ellD(out0, x, z);
    if (e0 < 0) c.setRGB(c.r * 0.78 + 0.1, c.g * 0.72 + 0.07, c.b * 0.64 + 0.05);   // 曲輪の平場は踏まれた草
    else if (e0 < 3.4) c.setRGB(c.r * 0.7 + 0.12, c.g * 0.66 + 0.1, c.b * 0.58 + 0.06);   // 切岸の土肌
    else if (e0 < 70) {
      // 段の切岸は草の間に土がのぞき、平場は草。堀と竪堀の底は湿った土
      for (const E of TY) { const ek = ellD(E, x, z); if (ek > -0.3 && ek < 1.9) { c.setRGB(c.r * 0.62 + 0.15, c.g * 0.56 + 0.12, c.b * 0.5 + 0.08); break; } }
      const eo = ellD(TYO, x, z);
      if (Math.abs(eo - 3.6) < 1.7) c.setRGB(c.r * 0.6 + 0.1, c.g * 0.56 + 0.08, c.b * 0.5 + 0.05);
      else if (eo > 3 && eo < 36 && UNE.some((u) => segDist(x, z, u[0], u[1], u[2], u[3]) < 1.3)) c.setRGB(c.r * 0.66 + 0.1, c.g * 0.6 + 0.08, c.b * 0.52 + 0.05);
    }
    if (ellD(inner, x, z) < 0) c.setRGB(0.52, 0.46, 0.37);
    if (o.reference && e0 > 3.4) {
      // 斜面の草と、屋敷を置く腰曲輪の乾いた土を分ける。切岸・土塁・坂には塗り広げない。
      for (const E of TY) if (ellD(E, x, z) < -2 && Math.abs(h - E.level) < .3) {
        const wear = .5 + .5 * Math.sin(x * .29 + z * .13) * Math.cos(z * .23);
        c.setRGB(.44 + wear * .06, .39 + wear * .04, .29 + wear * .04);
        break;
      }
      if (valley && ellD(valley, x, z) < -1 && Math.abs(h - valley.level) < .3) c.setRGB(.47, .41, .31);
    }
    if (Math.abs(x) < 3 && z > out0.cz + out0.rz && z < out0.cz + out0.rz + 9) c.setRGB(0.44, 0.38, 0.28);   // 門の前の坂（下は大手道の色）
  };
  // 麓：大手の脇に城主の館（土塁と柵で囲う）、反対の脇に城下の町屋
  const footZ = TYO.cz + TYO.rz + 22;
  P.foot = { yakata: { x: 50 * S + 8, z: footZ, w: 11, d: 9 }, town: { x: -(56 * S + 12), z: footZ + 12, rot: 0.25 } };
  const FY = P.foot.yakata, FT = P.foot.town;
  P.clear = (x, z) => (valley && (Math.hypot(x - valley.x, z - valley.z) < 15 || (Math.abs(x - valley.x) < 18 && z > valley.z + 12 && z < valley.z + 29))) || ellD(TYO, x, z) < 14 || (Math.abs(x) < 46 && z > out0.cz && z < 110) || Math.hypot(x - FY.x, z - FY.z) < 18 || (Math.abs((x - FT.x) * Math.cos(FT.rot) - (z - FT.z) * Math.sin(FT.rot)) < 44 && (x - FT.x) * Math.sin(FT.rot) + (z - FT.z) * Math.cos(FT.rot) > -24 && (x - FT.x) * Math.sin(FT.rot) + (z - FT.z) * Math.cos(FT.rot) < 96);
  // 曲輪・門・柵
  const names = big ? ['三の曲輪', '二の曲輪', '本丸'] : ['二の曲輪', '本丸'];
  const gnames = big ? ['大手 一の門', '二の曲輪 門', '本丸 櫓門'] : ['大手 一の門', t >= 1 ? '本丸 櫓門' : '本丸 木戸'];
  rings.forEach((R, k) => {
    const nextR = rings[k + 1];
    const obst = nextR ? [{ x0: nextR.cx - nextR.rx - 1, x1: nextR.cx + nextR.rx + 1, z0: nextR.cz - nextR.rz - 1, z1: nextR.cz + nextR.rz + 1, soft: true }] : [gotenBox(G)];
    // 柵の輪は縁の少し内（土塁の上）
    const r = (R.rx + R.rz) / 2, f = 1 - 1.0 / r;
    const rx = R.rx * f, rz = R.rz * f;
    const gw = 4.4;
    const hA = Math.asin(gw / 2 / rx), gateA = Math.asin(R.gx / (rx * Math.cos(hA)));
    const n = Math.max(10, Math.round((2 * Math.PI * r) / 4));
    const pts = [];
    for (let j = 0; j <= n; j++) { const a = gateA + hA + (j / n) * (Math.PI * 2 - 2 * hA); pts.push([R.cx + Math.sin(a) * rx, R.cz + Math.cos(a) * rz]); }
    const inner1 = k === rings.length - 1;
    const kind = (inner1 && t >= 2) || o.stone ? 'dobei' : 'saku';
    // 上の曲輪（本丸と、大きな城は二の曲輪も）の切岸は野面積みの石垣
    R.stone = o.stone && k >= rings.length - (big ? 2 : 1);
    P.walls.push({ pts, kind, c: { x: R.cx, z: R.cz }, stone: R.stone, minH: 3.2 });
    const gz = R.cz + Math.cos(gateA) * Math.cos(hA) * rz;
    const gk = o.early ? 'kido' : inner1 && t >= 1 ? 'yagura' : big && k === 1 ? 'korai' : 'kido';
    if (k === 0 && !o.early) {
      // 大手の枡形：大手道を登りきった一の門をくぐると、四方を柵で囲った狭い枡形。右（東）へ直角に折れて二の門から曲輪へ入る
      // 奥行きは、次の曲輪の門の前（坂虎口の柵の先）を塞がない長さに
      const nz = nextR.cz + nextR.rz + 11.5;
      const D = Math.max(7, Math.min(10, gz - nz)), hwM = 6;
      const M = { x0: -hwM, x1: hwM, z0: gz - D, z1: gz };
      P.masuM = M;
      P.regs.push(rectReg('枡形', M));
      P.gates.push(gateOf(0, { x: 0, z: gz }, { x: 0, z: 1 }, gw, gk, gnames[0], 10));
      P.regs.push(ringReg(names[0], R, [...obst, grow(M, 1.0)]));
      const g2z = gz - D / 2 - 0.4, g2w = 4;
      P.gates.push(gateOf(1, { x: M.x1, z: g2z }, { x: -1, z: 0 }, g2w, t >= 1 ? 'yagura' : 'kido', '大手 二の門', 3.6));
      const zf = (x) => R.cz + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + 0.2;   // 柵の輪に継ぐ
      const mc = { x: 0, z: gz - D / 2 };
      P.walls.push({ pts: [[M.x0, zf(M.x0)], [M.x0, M.z0], [M.x1, M.z0], [M.x1, g2z - g2w / 2]], kind, c: mc, h: kind === 'saku' ? 2.6 : undefined });
      P.walls.push({ pts: [[M.x1, g2z + g2w / 2], [M.x1, zf(M.x1)]], kind, c: mc });
    } else {
      P.regs.push(ringReg(names[k], R, obst));
      P.gates.push(gateOf(P.regs.length - 2, { x: R.gx, z: gz }, { x: 0, z: 1 }, gw, gk, gnames[k], 10));
    }
    // 坂虎口：門の前の坂道の両脇に柵を立て、細い道にする（門へは狭い口から寄るほかない。柵の上の曲輪から撃ち下ろされる）
    for (const sx of [-1, 1]) P.walls.push({ pts: [[R.gx + sx * 3.3, gz + 0.6], [R.gx + sx * 3.6, gz + 7.5]], kind: 'saku', c: { x: R.gx, z: gz + 4 }, h: 2.2 });
    // 物見櫓（外の曲輪は大手の左右、内は隅に）
    if (k === 0) for (const s of [-1, 1]) { const a = s * 0.62; P.towers.push({ x: R.cx + Math.sin(a) * (rx - 4.2), z: R.cz + Math.cos(a) * (rz - 4.2), kind: 'monomi', deck: 6.2, arch: 3 }); }
    if (k === 1 && big) for (const s of [-1, 1]) { const a = s * 0.7; P.towers.push({ x: R.cx + Math.sin(a) * (rx - 3.8), z: R.cz + Math.cos(a) * (rz - 3.8), kind: 'monomi', deck: 6.2, arch: 2 }); }
    if (inner1) for (const a of [-2.3, -.8, .8]) P.towers.push({ x: R.cx + Math.sin(a) * (rx - 3.5), z: R.cz + Math.cos(a) * (rz - 3.5), kind: 'monomi', deck: 8.8, arch: 0 });
    if (inner1) P.towers.push({ x: R.cx + Math.sin(2.3) * (rx - 3.5), z: R.cz + Math.cos(2.3) * (rz - 3.5), kind: 'monomi', deck: 7, arch: 0 });
    // 梯子の所
    if (k === 0 || (k === 1 && big)) for (const s of [-1, 1]) {
      const a = s * 0.78;   // 門の守りから離れた所
      const nx = Math.sin(a) / rx, nz = Math.cos(a) / rz, nl = Math.hypot(nx, nz);
      P.ladders.push({ x: R.cx + Math.sin(a) * rx, z: R.cz + Math.cos(a) * rz, n: { x: nx / nl, z: nz / nl }, reg: P.regs.length - 1, from: k ? P.regs.length - 2 : 0 });
    }
  });
  // 逆茂木（横堀の外の縁）と乱杭（堀の底）
  for (let a = -2.4; a <= 2.4; a += 0.08) {
    if (Math.abs(a) < 0.1) continue;
    P.sakamogi.push([TYO.cx + Math.sin(a) * (TYO.rx + 9), TYO.cz + Math.cos(a) * (TYO.rz + 9), a]);
    if (Math.abs(a) < 1.6) P.rankui.push([TYO.cx + Math.sin(a + 0.04) * (TYO.rx + 3.6), TYO.cz + Math.cos(a + 0.04) * (TYO.rz + 3.6)]);
  }
  // 腰曲輪の縁の柵（見た目だけ。打って出る道の前は空ける）と、段の上の見張り小屋
  P.deco = [];
  TY.forEach((E, k) => {
    const a0 = 1.45 + k * .12;
    // 上の屋敷段は板塀、下の斜面は透ける柵。大手と搦手の開口は同じまま保つ。
    if (k < 3) P.deco.push({ pts: ellPts(E, a0, Math.PI * 2 - a0), h: 2.1, kind: o.reference && k < 2 ? 'ita' : 'saku' });
  });
  for (const sd of [-1, 1]) P.bld.push({ k: 'hut', x: TY[1].cx + sd * (TY[1].rx - 3.5), z: TY[1].cz - 4, w: 4.4, d: 3.2, rot: sd * Math.PI / 2, ita: true });
  // 建物
  const tile = !!o.stone;
  const mid = rings[rings.length - 2];
  const bandZ = (mid.cz + mid.rz + inner.cz + inner.rz) / 2;   // 外の曲輪の南の帯
  for (const s of [-1, 1]) {
    P.bld.push({ k: 'nagaya', x: s * (inner.rx + (mid.rx - inner.rx) * 0.45), z: inner.cz + 2, w: 12 * S, d: 4.5, rot: Math.PI / 2 * s, tile });
    P.bld.push({ k: s < 0 ? 'umaya' : 'kura', x: s * 12 * S, z: bandZ + 1, w: s < 0 ? 9 : 5, d: s < 0 ? 4 : 4, rot: 0 });
  }
  P.bld.push({ k: 'ido', x: 7 * S, z: bandZ - 5 }, { k: 'ido', x: inner.cx - 7 * S, z: inner.cz + 5 * S });
  if (big) {
    for (const s of [-1, 1]) P.bld.push({ k: 'yashiki', x: s * (mid.rx + 7), z: mid.cz + 4, w: 10, d: 9, rot: Math.PI / 2 * s, tile });
    P.bld.push({ k: 'nagaya', x: -20 * S, z: out0.cz + out0.rz - 12, w: 12, d: 4.5, rot: 0.3, tile });
  }
  if (o.tenshu) P.bld.push({ k: 'tenshu', x: inner.cx + 6.5 * S, z: inner.cz - 4 * S, b: 6.5 * S, floors: 3, old: true });
  P.flags = [[-9, out0.cz + out0.rz - 4], [9, out0.cz + out0.rz - 4], [-5, inner.cz + inner.rz - 3], [5, inner.cz + inner.rz - 3], [G.x - 4, G.z + G.d / 2 + 2.5]];
  if (o.reference) {
    // 腰曲輪の平場へ屋敷。四隅の高さを見て切岸へ張り出さず、表の登り道を空ける。
    TY.forEach((E, k) => {
      const upper = k ? TY[k - 1] : out0;
      for (const sd of [-1, 1]) {
        let count = 0;
        for (const a of [1.9, 2.35, 2.8, 1.55, 1.15, .8]) {
          // 東の搦手から打って出る筋と、南の折れた大手道を空ける。
          if (sd > 0 && a < 1.9) continue;
          const x = mix(upper.cx + sd * Math.sin(a) * upper.rx, E.cx + sd * Math.sin(a) * E.rx, .5);
          const z = mix(upper.cz + Math.cos(a) * upper.rz, E.cz + Math.cos(a) * E.rz, .5);
          if (polyAt(OTE, x, z).d < 9) continue;
          const corners = [[-3.8, -3.8], [3.8, -3.8], [3.8, 3.8], [-3.8, 3.8]];
          if (corners.some(([dx, dz]) => ellD(E, x + dx, z + dz) > -1.5 || ellD(upper, x + dx, z + dz) < 2)) continue;
          const hs = corners.map(([dx, dz]) => P.height(x + dx, z + dz));
          if (Math.max(...hs) - Math.min(...hs) > .8) continue;
          if (P.bld.some(b => Math.hypot(x - b.x, z - b.z) < 10)) continue;
          P.bld.push({ k: 'yashiki', x, z, w: 6, d: 6, rot: 0, tile: false });
          P.flags.push([x + 3.5, z + 2]);
          if (++count >= 2) break;
        }
      }
    });
    if (valley) {
      const { x, z } = valley;
      P.deco.push({ pts: [[x - 3, z + 8], [x - 9, z + 8], [x - 9, z - 8], [x + 9, z - 8], [x + 9, z + 8], [x + 3, z + 8]], h: 2 });
      P.bld.push({ k: 'hut', x: x - 3, z: z - 3, w: 5, d: 4, rot: 0, ita: true });
      P.towers.push({ x: x + 5, z: z - 4, kind: 'monomi', deck: 10, arch: 0, logFrame: true });
      P.flags.push([x - 6, z + 4]);
      // 谷の小砦を囲うだけでなく、下手の斜面にも横断柵を二段。
      // 中央六メートルの通り口を保ち、短い区間で地面に沿わせる。
      for (const dz of [17, 26]) for (const sd of [-1, 1]) {
        const pts = [];
        for (let j = 0; j <= 6; j++) pts.push([x + sd * (3 + j * 2), z + dz - j * .5]);
        P.deco.push({ pts, h: 1.8 });
      }
    }
  }
  P.front = out0.cz + out0.rz;
  P.halfW = out0.rx;
  P.back = out0.cz - out0.rz;
  P.sallyOut = [{ x: -(TYO.rx + 12), z: out0.cz + 6 }, { x: TYO.rx + 12, z: out0.cz + 6 }];
  const R0 = rings[0], r0 = (R0.rx + R0.rz) / 2, f0 = 1 - 1 / r0, pa = 1.35;
  const pc = { x: R0.cx + Math.sin(pa) * R0.rx * f0, z: R0.cz + Math.cos(pa) * R0.rz * f0 };
  P.port = gateOf(-1, pc, { x: Math.sin(pa), z: Math.cos(pa) }, 3.6, 'kido', '搦手の木戸', 6);
  P.portRing = { a: pa };
  attachNawabariPlan(P, (r) => (r.ring ? r.ring.level : rings[0].level));
  return P;
}

// 段々の腰曲輪：本の曲輪の外に、中心を少しずつずらした楕円を幾重にも重ね、段違いの平場と切岸を作る（見た目の段。戦の曲輪の数には入れない）
// o：{ shift（左右へずらす幅）, back（奥へずらす幅）, wx, wz（一段ごとの張り出し）, minStep（段の落差の最小）, lift（外の縁の地より上げる高さ） }
function terraceSet(core, nat, n, o) {
  const T = [];
  let prev = core.level;
  for (let k = 1; k <= n; k++) {
    const E = { cx: core.cx + (k % 2 ? 1 : -1) * o.shift, cz: core.cz - o.back * k, rx: core.rx + o.wx * k, rz: core.rz + o.wz * k };
    let s = 0;
    for (let j = 0; j < 16; j++) { const a = (j / 16) * Math.PI * 2; s += nat(E.cx + Math.sin(a) * E.rx, E.cz + Math.cos(a) * E.rz); }
    E.level = Math.min(prev - o.minStep, s / 16 + o.lift);
    prev = E.level;
    T.push(E);
  }
  return T;
}
// 段を地の高さに刻む（外の段から内へ）。縁には草の土塁の小さな盛り上がり
function terraceH(T, h, x, z) {
  for (let k = T.length - 1; k >= 0; k--) {
    const E = T[k], e = ellD(E, x, z);
    if (e > 2.4) continue;
    const lip = 0.6 * trap(Math.abs(e + 0.8), 0.6, 0.5);
    h = mix(h, E.level + lip, sm(1.8, 0, e));
  }
  return h;
}
// 折れ線 pts への近さと、そこまでの道のりの長さ（s）。坂道の高さを道のりで決めるのに使う
function polyAt(pts, x, z) {
  let best = Infinity, bs = 0, acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    const q = clamp01(((x - ax) * dx + (z - az) * dz) / (L * L));
    const d = Math.hypot(x - ax - dx * q, z - az - dz * q);
    if (d < best) { best = d; bs = acc + q * L; }
    acc += L;
  }
  return { d: best, s: bs, len: acc };
}
// 段の縁に沿った点（角 a0〜a1。inset：縁から内へ入る幅）
function ellPts(E, a0, a1, inset = 1.3, step = 4) {
  const r = (E.rx + E.rz) / 2, f = 1 - inset / r;
  const n = Math.max(3, Math.round(((a1 - a0) * r) / step));
  const pts = [];
  for (let j = 0; j <= n; j++) { const a = a0 + ((a1 - a0) * j) / n; pts.push([E.cx + Math.sin(a) * E.rx * f, E.cz + Math.cos(a) * E.rz * f]); }
  return pts;
}

// 砦：小高い丘の上を段々に削った曲輪（主の曲輪＋腰曲輪三段）。縁は草の土塁、外に空堀、斜面に逆茂木、冠木門の木戸
function planToride(t, S, o) {
  const R = { cx: 0, cz: -28, rx: 17 * S, rz: 14 * S, gx: 0 };
  const nat = (x, z) => {
    let h = 0.7 * Math.sin(x * 0.05) * Math.cos(z * 0.045) + 0.4 * Math.sin(z * 0.08 + x * 0.03);
    h += 13 * Math.exp(-(x * x + (z + 30) ** 2) / (2 * 44 * 44));   // 砦の立つ丘
    h += 9 * gauss(x, z, -80, -90, 3400) + 8 * gauss(x, z, 85, -70, 3200) + 4 * gauss(x, z, -110, 50, 2600);
    return h;
  };
  R.level = nat(0, R.cz + R.rz) + 3.2;
  const P = { type: 'toride', t, S, big: false, regs: [null], gates: [], walls: [], towers: [], ladders: [], bld: [], water: [], rankui: [], sakamogi: [], rings: [R], deco: [] };
  // 腰曲輪：前は細く、横と奥は広く張り出す（段違いに左右へずらす）
  const T = terraceSet(R, nat, 3, { shift: 1.6, back: 0.8, wx: 6, wz: 6.4, minStep: 2.2, lift: 1.0 });
  const TO = T[T.length - 1];
  P.terr = T;
  const G = { x: -3, z: R.cz - 4 * S, w: 9 * S, d: 5.2, fy: R.level + 0.55, tile: false };
  P.goten = G;
  P.court = { x: G.x, z: G.z + G.d / 2 + 4 };
  P.height = (x, z) => {
    const h0 = nat(x, z);
    let h = h0;
    const e = ellD(R, x, z);
    const bridge = Math.abs(x) < 3.2 && z > R.cz;
    if (e < 40) {
      h = terraceH(T, h, x, z);
      if (!bridge) h -= 2.4 * trap(Math.abs(ellD(TO, x, z) - 3.4), 2.2, 1.2);   // 空堀（一番外の段の下）
    }
    if (e < 20) {
      const lip = 1.2 * trap(Math.abs(e + 1.5), 1.2, 0.9);
      const normal = mix(h, R.level + lip, sm(3.2, 0, e));
      // 大手の坂：木戸から段を切り通して、堀の先の地まで一筋に下る
      const cor = sm(4.2, 2.6, Math.abs(x)) * (z > R.cz ? 1 : 0);
      h = cor > 0 ? mix(normal, e > -2 ? mix(h0, R.level, sm(17, -2, e)) : R.level, cor) : normal;
    }
    if (x > G.x - G.w / 2 - 0.4 && x < G.x + G.w / 2 + 0.4 && z > G.z - G.d / 2 - 0.4 && z < G.z + G.d / 2 + 1.5) h = G.fy;
    return h;
  };
  P.tint = (x, z, h, c) => {
    const e = ellD(R, x, z);
    if (e < 0) c.setRGB(c.r * 0.55 + 0.2, c.g * 0.45 + 0.13, c.b * 0.45 + 0.08);
    else if (e < 3.2) c.setRGB(c.r * 0.7 + 0.12, c.g * 0.66 + 0.1, c.b * 0.58 + 0.06);
    else if (e < 40) {
      // 段の切岸は草の間に土がのぞき、平場は草。堀の底は湿った土
      for (const E of T) { const ek = ellD(E, x, z); if (ek > -0.3 && ek < 1.9) { c.setRGB(c.r * 0.62 + 0.15, c.g * 0.56 + 0.12, c.b * 0.5 + 0.08); break; } }
      if (Math.abs(ellD(TO, x, z) - 3.4) < 1.6) c.setRGB(c.r * 0.6 + 0.1, c.g * 0.56 + 0.08, c.b * 0.5 + 0.05);
    }
    if (Math.abs(x) < 3 && z > R.cz + R.rz && z < 60) c.setRGB(0.44, 0.38, 0.28);
  };
  P.clear = (x, z) => ellD(TO, x, z) < 16 || (Math.abs(x) < 40 && z > -12 && z < 100);
  const r = (R.rx + R.rz) / 2, f = 1 - 1.0 / r, rx = R.rx * f, rz = R.rz * f;
  const gw = 4.4, hA = Math.asin(gw / 2 / rx);
  const n = Math.max(12, Math.round((2 * Math.PI * r) / 4));
  const pts = [];
  for (let j = 0; j <= n; j++) { const a = hA + (j / n) * (Math.PI * 2 - 2 * hA); pts.push([R.cx + Math.sin(a) * rx, R.cz + Math.cos(a) * rz]); }
  P.walls.push({ pts, kind: 'saku', c: { x: R.cx, z: R.cz } });
  const gz = R.cz + Math.cos(hA) * rz;
  // 虎口：木戸の内は狭い囲い（蔀の柵）。東に寄せた二の木戸をくぐって、右へ折れて中へ入る
  const zw = gz - 7.5;
  const hw = rx * Math.sqrt(Math.max(0, 1 - ((zw - R.cz) / rz) ** 2));
  const g2x = 5.5 * S, g2w = 3.6;
  P.walls.push({ pts: [[-hw - 0.3, zw], [g2x - g2w / 2, zw]], kind: 'saku', c: { x: 0, z: zw - 5 }, h: 2.3 });
  P.walls.push({ pts: [[g2x + g2w / 2, zw], [hw + 0.3, zw]], kind: 'saku', c: { x: 0, z: zw - 5 }, h: 2.3 });
  const inRing = (x, z) => ellD(R, x, z) < -1.0;
  P.regs.push({ name: '虎口', test: (x, z) => inRing(x, z) && z > zw, area: 2 * hw * (gz - zw), obst: [], c: { x: 0, z: (gz + zw) / 2 }, ring: R });
  P.regs.push({ name: '砦の内', test: (x, z) => inRing(x, z) && z <= zw, area: Math.PI * R.rx * R.rz, obst: [gotenBox(G)], c: { x: R.cx, z: R.cz }, ring: R });
  P.gates.push(gateOf(0, { x: 0, z: gz }, { x: 0, z: 1 }, gw, 'kido', '砦の木戸', 9));
  for (const sx of [-1, 1]) P.walls.push({ pts: [[sx * 3.2, gz + 0.6], [sx * 3.5, gz + 6.5]], kind: 'saku', c: { x: 0, z: gz + 3.5 }, h: 2.2 });
  P.gates.push(gateOf(1, { x: g2x, z: zw }, { x: 0, z: 1 }, g2w, 'kido', '二の木戸', 3));
  for (const g of P.gates) g.kabuki = true;   // 砦の門は冠木門（屋根の無い、太い柱に冠木を渡した門）
  P.towers.push({ x: -8 * S, z: R.cz + 5 * S, kind: 'monomi', deck: 6.2, arch: 3 }, { x: 9 * S, z: R.cz - 1, kind: 'monomi', deck: 6.2, arch: 3 });
  for (const s of [-1, 1]) { const a = s * 0.55, nx = Math.sin(a) / rx, nz = Math.cos(a) / rz, nl = Math.hypot(nx, nz); P.ladders.push({ x: R.cx + Math.sin(a) * rx, z: R.cz + Math.cos(a) * rz, n: { x: nx / nl, z: nz / nl }, reg: 1, from: 0 }); }
  // 逆茂木は空堀の外の斜面に、乱杭は堀の底に
  for (let a = 0; a < Math.PI * 2; a += 0.1) {
    const aa = Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI);
    if (aa < 0.16) continue;
    P.sakamogi.push([TO.cx + Math.sin(a) * (TO.rx + 8.5), TO.cz + Math.cos(a) * (TO.rz + 8.5), a]);
    if (aa < 1.9) P.rankui.push([TO.cx + Math.sin(a + 0.05) * (TO.rx + 3.4), TO.cz + Math.cos(a + 0.05) * (TO.rz + 3.4)]);
  }
  // 腰曲輪の縁の柵（見た目だけ。横と奥の段に。打って出る道の前は空ける）
  P.deco.push({ pts: ellPts(T[0], 1.5, Math.PI * 2 - 1.5), h: 2.2 }, { pts: ellPts(T[1], 1.9, Math.PI * 2 - 1.9), h: 2.0 });
  P.bld.push({ k: 'hut', x: 7 * S, z: R.cz - 8 * S, w: 6, d: 4, rot: 0.1, ita: true }, { k: 'hut', x: -11 * S, z: R.cz + 4, w: 5.5, d: 3.6, rot: -0.3, ita: true });
  // 奥の腰曲輪にも見張りの小屋
  P.bld.push({ k: 'hut', x: T[0].cx - 4, z: T[0].cz - T[0].rz + 3.2, w: 4.6, d: 3.2, rot: 0.05, ita: true });
  P.bld.push({ k: 'ido', x: 5, z: R.cz + 3 }, { k: 'tawara', x: 10 * S, z: R.cz + 4 });
  P.flags = [[-5, gz - 2], [5, gz - 2], [G.x - 3, G.z + G.d / 2 + 2], [9, R.cz - 6]];
  P.front = R.cz + R.rz;
  P.halfW = R.rx;
  P.back = R.cz - R.rz;
  P.sallyOut = [{ x: -(TO.rx + 12), z: R.cz + 4 }, { x: TO.rx + 12, z: R.cz + 4 }];
  const pa = 0.85, pc = { x: R.cx + Math.sin(pa) * rx, z: R.cz + Math.cos(pa) * rz };
  P.port = gateOf(-1, pc, { x: Math.sin(pa), z: Math.cos(pa) }, 3.4, 'kido', '搦手の木戸', 5);
  P.port.kabuki = true;
  P.portRing = { a: pa };
  attachNawabariPlan(P, (r) => r.ring.level);
  return P;
}

// ======================================================================
// 縄張り（castle_plan.js の形）を添える（docs/castle-design.md 9章「b_castle.js を castle_plan.js で
// 作り直す」の最初の段）。塀・門・櫓・建物の見た目は上の手描きのまま変えない。ここは、すでに組み上がった
// P.regs（曲輪の当たり）・P.gates（虎口）・P.towers（櫓）を、castle_plan.js の 6 章の形
// （kuruwa・koguchi・yagura）に写し、P.plan・P.nav（castle_plan.js の buildNav。道の網）として持たせるだけ
// （何も描かない・何も壊さない＝今までの見た目と戦いのまま。山城・高遠と同じデータの形で持てるようにする）。
// levelOf(reg) は曲輪ごとの地の高さ（表示には使わない。将来 siege_zones.js などから読む時のため）
// ======================================================================
function regPoly(r) {
  if (r.rect) { const R = r.rect; return [[R.x0, R.z0], [R.x1, R.z0], [R.x1, R.z1], [R.x0, R.z1]]; }
  if (r.ring) { const E = r.ring, n = 32, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([E.cx + Math.sin(a) * E.rx, E.cz + Math.cos(a) * E.rz]); } return pts; }
  const c = r.c || { x: 0, z: 0 };
  return [[c.x - 5, c.z - 5], [c.x + 5, c.z - 5], [c.x + 5, c.z + 5], [c.x - 5, c.z + 5]];
}
function attachNawabariPlan(P, levelOf) {
  const kuruwa = P.regs.slice(1).map((r, idx) => ({ id: `k${idx}`, name: r.name, poly: regPoly(r), level: levelOf(r, idx), stone: !!r.stone }));
  const koguchi = P.gates.map((g) => ({ id: g.name, name: g.name, at: [g.c.x, g.c.z], n: [g.n.x, g.n.z], w: g.w, kind: g.kind, appD: g.appD, i: g.i }));
  const yagura = P.towers.map((t, idx) => ({ id: `y${idx}`, kind: t.kind, at: [t.x, t.z], arch: t.arch, deck: t.deck }));
  P.plan = { name: TYPE_NAME[P.type] || '城', type: P.type, kuruwa, koguchi, yagura };
  P.nav = buildNav(P.plan);
}

// 城の格：0 小・1 中・2 大・3 名のある大城
function gradeOf(info) {
  const k = info.koku || 20000;
  let t = k < 15000 ? 0 : k < 24000 ? 1 : 2;
  const grand = GRAND.has(info.castle) || k >= 32000;
  if (grand) t = 3;
  if (info.type === 'toride') t = Math.min(t, 1);
  const S = info.type === 'toride' ? 0.9 + 0.12 * t : [0.86, 1, 1.1, 1.2][t];
  const late = (info.year || 1575) >= 1580;
  const year = info.year || 1575, early = (year <= 1582 || info.castle === '岐阜城') && info.castle !== '安土城';
  const gifu = year >= 1576 && isGifuCastle(info.castle, year) && info.def?.name !== '斎藤家';
  return { t, S, grand, early, gifu, tenshu: TENSHU.has(info.castle) && year >= 1576, stone: !early && (STONE.has(info.castle) || (grand && late) || year >= 1596), label: ['小さな', '', '大きな', '名だたる'][t] };
}
function makePlan(info) {
  const gr = gradeOf(info);
  const reference = true;
  if (reference && ['春日山城', '躑躅ヶ崎館', '小田原城'].includes(info.castle)) { gr.stone = false; gr.early = true; }
  // 12/27 F85 ?f85shiro=1（既定切・K1726）：砦でない城は皆、本丸に天守を建てる（前は安土だけ。置き場は前からある o.tenshu の所）
  const o = { stone: gr.stone && info.type !== 'toride', tenshu: gr.tenshu || (info.type !== 'toride' && t7on('f85shiro')), early: gr.early, year: info.year || 1575, castle: info.castle, reference };
  const planType = reference && info.castle === '躑躅ヶ崎館' ? 'hira' : info.type;
  const P = planType === 'yama' ? planYama(gr.t, gr.S, o) : planType === 'toride' ? planToride(gr.t, gr.S, o) : planHira(gr.t, gr.S, o);
  P.grade = gr;
  if (gr.gifu) {
    // 三層の天守台だけを石積みにする。斎藤期や、ほかの山城へは持ち込まない。
    const top = P.rings?.at(-1);
    if (top) {
      const tower = { k: 'gifuTower', x: top.cx + 7.5 * gr.S, z: top.cz - 4 * gr.S, b: 6 * gr.S };
      P.bld.push(tower);
      P.regs.at(-1).obst.push({ x0: tower.x - tower.b / 2 - 1, x1: tower.x + tower.b / 2 + 1, z0: tower.z - tower.b * .43 - 1, z1: tower.z + tower.b * .43 + 1 });
    }
    if (P.foot) {
      const Y = P.foot.yakata, clear = P.clear;
      Y.w = 16; Y.d = 10;
      P.clear = (x, z) => clear(x, z) || Math.hypot(x - Y.x, z - Y.z) < 38;
    }
  }
  if (o.early) {
    for (const g of P.gates) {
      // 土の城にも本丸の渡櫓を持つ門を残す。外の口と砦は冠木門。
      if (P.type !== 'toride' && g === P.gates.at(-1)) { g.kind = 'yagura'; g.name = '本丸 櫓門'; }
      else { g.kind = 'kido'; g.kabuki = true; g.name = g.name.replace('櫓門', '木戸'); }
    }
    for (const w of P.walls) { if (w.kind !== 'ita') w.kind = 'saku'; w.stone = false; }
    for (const t of P.towers) { t.boarded = t.kind === 'sumi'; t.kind = 'monomi'; }
    for (const b of P.bld) b.tile = false;
    P.goten.tile = false;
    P.plan.koguchi.forEach((g, i) => { g.kind = P.gates[i].kind; g.name = P.gates[i].name; });
    P.plan.yagura.forEach((y) => { y.kind = 'monomi'; });
    P.nav = buildNav(P.plan);
    if (P.type === 'yama') P.ridgeRoad = P.gates.flatMap((g) => [[g.app.x, g.app.z], [g.c.x, g.c.z], [g.inP.x, g.inP.z]]);
  }
  // 本丸の四方に井楼を置く。既存の櫓が近い隅は増やさない。
  if (!P.stone) {
    const hon = P.regs.at(-1), corners = hon.rect
      ? [[hon.rect.x0 + 3.2, hon.rect.z0 + 3.2], [hon.rect.x1 - 3.2, hon.rect.z0 + 3.2], [hon.rect.x0 + 3.2, hon.rect.z1 - 3.2], [hon.rect.x1 - 3.2, hon.rect.z1 - 3.2]]
      : [-.75, .75, -2.35, 2.35].map(a => [hon.ring.cx + Math.sin(a) * (hon.ring.rx - 3.5), hon.ring.cz + Math.cos(a) * (hon.ring.rz - 3.5)]);
    for (let i = 0; i < corners.length; i++) {
      const [x, z] = corners[i];
      if (!P.towers.some(t => Math.hypot(t.x - x, t.z - z) < 7)) {
        const t = { x, z, kind: 'monomi', boarded: i < 2, deck: 6.6, arch: 0 };
        P.towers.push(t); P.plan.yagura.push({ id: `y${P.towers.length - 1}`, kind: 'monomi', at: [x, z], deck: 6.6, arch: 0 });
      }
    }
  }
  // 城の外：城そのものを回り込む
  if (reference && info.castle === '小田原城') for (const tower of P.towers) {
    // 写真の高井楼は最上部だけ板囲い。隅へ補った井楼も下層の丸太組みを見せる。
    tower.boarded = false; tower.logFrame = true;
  }
  const R0 = P.rings ? P.rings[0] : null;
  const box0 = R0 ? { x0: R0.cx - R0.rx - 3, x1: R0.cx + R0.rx + 3, z0: R0.cz - R0.rz - 3, z1: R0.cz + R0.rz + 1.5 } : { x0: -P.halfW - 3, x1: P.halfW + 3, z0: P.back - 3, z1: P.front + 1.5 };
  box0.soft = !!R0;
  P.regs[0] = { name: '城の外', obst: [box0], test: () => false, area: 1e9 };
  // 曲輪を見分ける順（小さい曲輪から）
  const order = P.regs.map((r, i) => i).filter((i) => i > 0).sort((a, b) => P.regs[a].area - P.regs[b].area);
  P.regionOf = (x, z) => { for (const i of order) if (P.regs[i].test(x, z)) return i; return 0; };
  P.N = P.regs.length - 1;   // 本丸の番号
  return P;
}
// docs/castle-design.md 9章の名のまま外へも出す（型と石高から castle_plan.js の縄張りデータを作る関数）
export function planFromInfo(info) {
  return makePlan(info);
}

// ---------------- 道すじ ----------------
// 曲輪の中で四角い物（枡形・本丸と堀・御殿）を回り込む
function avoid(reg, p, q) {
  if (!reg || !reg.obst) return q;
  for (const R of reg.obst) {
    const pin = inR(R, p.x, p.z), qin = inR(R, q.x, q.z);
    // 目当てが囲いの中（御殿の広間など）：口（door）から入る
    if (qin && !pin && R.door) {
      const atDoor = Math.abs(p.x - R.door.x) < R.doorW && p.z > R.z1 - 0.5 && p.z < R.door.z + 3;
      if (!atDoor) return avoid({ obst: reg.obst.filter((o) => o !== R) }, p, R.door);
      continue;
    }
    // 自分が四角の中に食い込んでいる（塀の際）：近い辺の外へ出る
    if (pin && !qin && !R.door && !R.soft) {
      const e = [[p.x - R.x0, -1, 0], [R.x1 - p.x, 1, 0], [p.z - R.z0, 0, -1], [R.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      return { x: p.x + e[1] * (e[0] + 1.2), z: p.z + e[2] * (e[0] + 1.2) };
    }
    if (pin || qin) continue;
    if (!segRect(p.x, p.z, q.x, q.z, grow(R, -0.15))) continue;
    const m = 1.8;
    let best = null, bd = Infinity;
    const Rs = grow(R, -0.15);
    for (const [cx, cz] of [[R.x0 - m, R.z0 - m], [R.x1 + m, R.z0 - m], [R.x0 - m, R.z1 + m], [R.x1 + m, R.z1 + m]]) {
      if (segRect(p.x, p.z, cx, cz, Rs)) continue;
      const d = Math.hypot(cx - p.x, cz - p.z) + Math.hypot(q.x - cx, q.z - cz);
      if (d < bd) { bd = d; best = { x: cx, z: cz }; }
    }
    if (best) return best;
    // 角が見えない（四角に沿って張り付いている）：近い辺の外へ一歩出る
    const e = [[p.x - R.x0, -1, 0], [R.x1 - p.x, 1, 0], [p.z - R.z0, 0, -1], [R.z1 - p.z, 0, 1]].sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0];
    return { x: p.x + e[1] * 1.5, z: p.z + e[2] * 1.5 };
  }
  return q;
}
// p から、曲輪 goal の点 gq へ。門が閉まっていれば門（の形）を返す（打ち破る相手）
function route(P, p, goal, gq) {
  const r = P.regionOf(p.x, p.z);
  const reg = P.regs[r];
  if (r === goal) return avoid(reg, p, gq);
  const inward = r < goal;
  const g = P.gates[inward ? r : r - 1];
  const out = (p.x - g.c.x) * g.n.x + (p.z - g.c.z) * g.n.z;
  const lat = Math.abs((p.x - g.c.x) * g.n.z - (p.z - g.c.z) * g.n.x);
  if (inward) {
    if (!(lat < g.w / 2 + 1.0 && out > -1 && out < g.appD + 1.5)) return avoid(reg, p, g.app);
    if (g.st.alive && !g.st.opened) return g.st;
    // 開いた門は、門の真ん中の筋に寄ってからくぐる（塀の脇から斜めに入ろうとして詰まらないように）
    if (out > 0.3) return lat > g.w / 2 - 0.9 ? { x: g.c.x + g.n.x * Math.max(1.6, out), z: g.c.z + g.n.z * Math.max(1.6, out) } : { x: g.c.x - g.n.x * 1.4, z: g.c.z - g.n.z * 1.4 };
    return g.inP;
  }
  if (!(lat < g.w / 2 + 1.0 && out < 1 && out > -6.5)) return avoid(reg, p, g.inP);
  if (g.st.alive && !g.st.opened) return g.inP;
  if (out < -0.3) return lat > g.w / 2 - 0.9 ? { x: g.c.x + g.n.x * Math.min(-1.6, out), z: g.c.z + g.n.z * Math.min(-1.6, out) } : { x: g.c.x + g.n.x * 1.4, z: g.c.z + g.n.z * 1.4 };
  return g.app;
}

// ======================================================================
// 戦の定義を作る
// info：{ castle, prov, type, koku, season, era, date, year, atk: { name, crest, color, daimyo }, def: { … }, a0, b0, defend, fort }
// ======================================================================
// 地図の城攻めの落城：城の名の字から結末を一つに決める（同じ城はいつも同じ結末）。砦は「陥落」、城は「落城」か「開城」
function mapCastleFall(castle, lord, clan, type) {
  const h = [...castle].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 3;
  const toride = type === 'toride' || /砦/.test(castle);
  if (h === 2 && !toride) return {
    word: `${castle}　開城`, fate: 'surrender', sec: 14,
    split: { keep: 0.05, fight: 0.05, flee: 0.3, yield: 0.6 },
    lines: [[0, '使番', '本丸の門、破れました！'], [3.5, '使番', `${lord}、降伏！　門が開きます！`], [8, '味方の侍', `${clan}の旗が下りたぞ。`]],
  };
  if (h === 1) return {
    word: `${castle}　${toride ? '陥落' : '落城'}`, fate: 'escape', sec: 14,
    split: { keep: 0.15, fight: 0.15, flee: 0.5, yield: 0.2 },
    lines: [[0, '使番', '本丸、崩れます！'], [3.5, `${clan}の兵`, '退け！　裏の口から落ちよ！'], [7.5, '使番', `${lord}、裏から落ちました！`], [11, '味方の侍', '……城は取った。']],
  };
  return {
    word: `${castle}　${toride ? '陥落' : '落城'}`, fate: 'kill', sec: 14,
    split: { keep: 0.25, fight: 0.25, flee: 0.35, yield: 0.15 },
    lines: [[0, '使番', '本丸、崩れます！'], [3, `${clan}の兵`, '本丸へ！　本丸へ退け！'], [7, '使番', `${lord}、討死！`], [11, '味方の侍', `${clan}の旗が倒れた……。`]],
  };
}

export function castleBattle(info) {
  const typeKey = true && info.castle === '躑躅ヶ崎館' ? 'hira' : TYPE_NAME[info.type] ? info.type : 'hira';
  info = { ...info, type: typeKey };
  const P = makePlan(info);
  const gr = P.grade;
  const defend = !!info.defend;
  const DM = K1843 && !!info.daimyo && !defend;   // K1843：大名が自分で選んだ城攻め（本人が大将。話すのは家老）
  const monA = MON_OF[info.atk.name] || 'maru';
  const monB = MON_OF[info.def.name] || (monA === 'maru' ? 'ichimonji' : 'maru');
  let facA = FAC_OF[info.atk.name] || 'tokugawa';
  let facB = FAC_OF[info.def.name] || 'saito';
  if (facA === facB) facB = facA === 'saito' ? 'imagawa' : 'saito';
  const texA = MON_OF[info.atk.name] ? flagTexture(monA) : crestTexture(info.atk.name, info.atk.crest, info.atk.color);
  const texB = MON_OF[info.def.name] ? flagTexture(monB) : crestTexture(info.def.name, info.def.crest, info.def.color);
  const flagA = MON_OF[info.atk.name] ? {} : { flag: monA };
  const flagB = MON_OF[info.def.name] ? {} : { flag: monB };
  const clanA = info.atk.name.replace('家', ''), clanB = info.def.name.replace('家', '');
  // 大将の名：地図の城主（info.*.lord）があればその名で名乗らせる
  let lordA = DM ? '家老' : info.atk.lord || info.atk.daimyo || `${clanA}の大将`;
  const lordB = info.def.lord || `${clanB}方の城将`;
  let jodai = info.def.lord || `${clanB}方の城代`;
  const season = info.season || '夏';
  // 鉄砲の多い少ない：年のほか、早くから鉄砲をそろえた家（織田・雑賀・本願寺・島津など）は多く、奥羽などの遠国は少なく
  const gunLv = (house) => {
    const y = info.year || 1575;
    if (y < 1555) return 0;
    let lv = y >= 1570 ? 2 : 1;
    if (/織田|雑賀|本願寺|根来|島津|大友|徳川/.test(house || '')) lv++;
    if (/陸奥|出羽|蝦夷|飛騨/.test(info.prov || '') && y < 1580) lv--;
    return Math.max(0, Math.min(3, lv));
  };
  const gunA = gunLv(info.atk.name), gunB = gunLv(info.def.name);
  const guns = gunA > 0;
  const gunsB = [0, 1, 2, 3][gunB] + (defend && gunB ? 1 : 0);   // 塀の射手一組の中の鉄砲の数
  const castle = info.castle;
  const TN = TYPE_NAME[typeKey];
  const tier = gr.t;
  const sc = (k) => Math.max(2, Math.round(k * (0.78 + 0.14 * tier)));
  const fort = info.fort || 0;
  // 兵糧の続く日数（info.days）で、日暮れ・引き揚げまでの長さを決める
  const TIME_LIMIT = DM ? 1200 : info.days != null ? Math.max(480, Math.min(720, 420 + info.days * 5)) : 660;
  const kataK = info.kata != null ? 0.8 + Math.max(0, Math.min(130, info.kata)) / 250 : 1;   // 城の堅さ（普請込みで0〜130）で門の固さを変える
  const HOLD_T = 240;   // 守る戦：法螺からこれだけ持ちこたえれば、寄せ手は退く
  const A = defend ? 1 : 0;   // 寄せ手の組の team
  const Dt = 1 - A;           // 城方の組の team
  const atkGroup = (rt, o, list) => (defend ? enemyGroup(rt, { faction: facA, fleeDir: { x: 0, z: 1 }, ...o }, list) : allyGroup(rt, { faction: facA, ...o }, list));
  const defGroup = (rt, o, list) => (defend ? allyGroup(rt, { faction: facB, ...o }, list) : enemyGroup(rt, { faction: facB, fleeDir: { x: 0, z: -1 }, ...o }, list));
  const spawnZ = P.front + 76;
  const yoseZ = P.front + (P.type === 'hira' ? 24 : 20);
  const works = defend ? null : prepareSiegeWorks(P, spawnZ, yoseZ);
  const N = P.N;
  // 守る戦で自分が守る曲輪（枡形ではない一番外の曲輪）
  const defReg = P.regs[1].name === '枡形' ? 2 : 1;
  const gateHp = (g) => Math.round(({ kido: 3600, korai: 4600, yagura: 5200 }[g.kind] || 4600) * (1 + 0.08 * tier) * (1 + 0.15 * fort) * kataK * (typeKey === 'toride' && g.i === 0 ? 2.1 : 1) * (defend ? 1.35 : 1) * (g.i === 0 ? 1 : 0.75) * (P.gates.length <= 2 ? 1.9 : P.gates.length >= 5 ? 0.72 : P.gates.length >= 4 ? 0.85 : 1));
  const gateArmor = (g) => ({ kido: 0.1, korai: 0.22, yagura: 0.32 }[g.kind] || 0.2);

  const def = {
    mapCastle: true,
    mapInfo: info,
    // K1843（描く回数）：城の塀・櫓・御殿は材質ごとに部品が一つずつで、束の升 32m・六つ以上に揃わず一コマ約 80 回描いていた（芥川山城）。三木・長島ほかと同じ仕組みで、城まるごとを一つの升に（見えない部品は束の中で一つずつ省く）。?k1843sb=0 で前
    ...(K1843 && !/[?&]k1843sb=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '') ? { staticBatchCell: Infinity, staticBatchMinN: 2, tabaBatch: true } : {}),
    ...(DM ? { cmdTierId: 't12_odawara', k780jikanOff: true, pacingCap: 1400, menFromForce: !/[?&]k1843kz=0(&|$)/.test(globalThis.location?.search || '') } : {}),   // 軍配で味方の全軍を動かせる位（command_rank.js の段4）
    trackerIndex: 0,
    title: defend ? `${castle}の守り` : `${castle}攻め`,
    // 落城（docs/castle_fall_spec_1107.md）：地図の城攻めも城ごとの言葉と結末で締める（守る戦は城が落ちないので付けない）
    fall: defend ? null : mapCastleFall(castle, lordB, clanB, typeKey),
    spawn: defend ? { x: P.gates[defReg - 1].c.x - P.gates[defReg - 1].n.x * 6, z: P.gates[defReg - 1].c.z - P.gates[defReg - 1].n.z * 6, heading: Math.atan2(P.gates[defReg - 1].n.x, P.gates[defReg - 1].n.z) } : { x: 3, z: yoseZ + 8, heading: Math.PI },
    world: {
      seed: 700 + (castle.charCodeAt(0) % 97),
      southSun: false,   // 11/19 K365：南の日（既定）の外。前の日のまま
      lookoutLogFrame: true, // 高画質で指定した井楼の、垂直の柱と交互の横木を有効にする。
      height: P.height, tint: P.tint, clear: P.clear,
      time: 'day', muddy: season === '春' ? 0.45 : 0.25, autumn: season === '秋' || season === '冬', mist: season === '春',
      trees: 300, tufts: 3200,
      paths: P.ote ? [[[0, 176], [0, spawnZ + 20], P.ote[P.ote.length - 1]], P.ote, ...(P.ridgeRoad ? [P.ridgeRoad] : [])] : [[[0, 176], [0, spawnZ + 20], [0, P.front + 30], [0, P.front + 12]]],
      groves: [{ x: -95, z: 40, r: 16, n: 22 }, { x: 100, z: 20, r: 16, n: 22 }, { x: -80, z: P.back - 40, r: 18, n: 26 }],
      treeDensity: (x, z) => (Math.abs(x) > 100 || z < P.back - 30 ? 1 : 0.5),
    },

    setup(rt) {
      const W = rt.world, F = rt.flags;
      // 自分が城主の時は、自分に下知させない（当主か家の大将の名に）
      if (lordA === rt.G.name) lordA = info.atk.daimyo && info.atk.daimyo !== rt.G.name ? info.atk.daimyo : `${clanA}の大将`;
      if (jodai === rt.G.name) jodai = `${clanB}方の城代`;
      this.bossName = defend ? jodai : lordA;   // 「あちらじゃ」などで話す上役の名
      this._rt = rt;
      F.P = P; F.ek = 0; F.ak = 0; F.step = 0; F.gatesDown = 0;
      F.a0 = info.a0 || 6000; F.b0 = info.b0 || 900;
      this.build(rt);
      this.forces(rt);
      F.castleGuard = makeCastleGuard(rt, P, Dt, route);
      this.patchCover(rt);
      if (works) { works.k43 = DM ? 0.1 : 0; buildSiegeWorks(rt, works, A); }
      if (DM) this.daimyoSetup(rt);
      rt.world.setTime('day');
      rt.setPhase('brief');
      if (defend) this.briefDefend(rt); else if (DM) this.briefDaimyo(rt); else this.briefAttack(rt);
    },

    // ---------------- 城を建てる ----------------
    build(rt) {
      const W = rt.world, F = rt.flags;
      const B = bag(), boardBatch = makeSimpleBatch();
      const none = () => new THREE.Group();
      // 塀と柵（当たりのある線）。搦手の木戸の所は切る。形は二十歩ほどずつに分けてまとめる（カメラの当たりを軽く）
      F.walls = [];
      const pg = P.port;
      const bank = makeSimpleBatch();
      let kitWall = 0;   // 部品の土塀にする長さ（大手の二つの門の近くだけ。面が多く、櫓・門の部品の予算を食わないよう 96m まで）
      for (const wl of P.walls) {
        for (const pts of cutAt(wl.pts, pg.c, pg.w / 2 + 0.15)) {
          const segs = (wl.kind === 'saku' ? fencePart : wallPart)(rt, pts, { team: Dt, hp: 1e9, name: wl.kind === 'saku' ? '柵' : '塀', mesh: none, noBatch: true, segLen: 6 }).structs;
          for (const s of segs) { s.noTarget = true; s.wall = true; s.h = wl.h || 2.6; }
          F.walls.push(...segs);
          const holes = [];
          for (const piece of chop(pts, 20)) {
            if (wl.kind === 'ita') itaLine(B, W, piece, wl.h || 2.6, wl.plaster);
            else if (!P.stone && !wl.stone && true) {
              for (let i = 1; i < piece.length; i++) castleBoardFence(W, [...piece[i - 1], ...piece[i]], { h: wl.h || 2.6, holes, batch: boardBatch });
            } else if (wl.kind === 'saku') sakuLine(B, W, piece, wl.h || 2.6);
            else if (P.stone && cgtOn() && P.gates.slice(0, 2).some((g) => Math.hypot(piece[0][0] - g.c.x, piece[0][1] - g.c.z) < 40)
              && (kitWall += Math.hypot(piece[piece.length - 1][0] - piece[0][0], piece[piece.length - 1][1] - piece[0][1])) < 96) {
              // 石垣の城の土塀は、見た目だけ買った城の部品の土塀に替える（安土と後の城は白漆喰、古い城は黒い下見板）。当たり・狭間の穴は手作りのまま
              const Bk = bag(), gk = new THREE.Group();
              dobeiLine(Bk, W, piece, wl.c, { holes, shitami: false });
              rt.scene.add(gk); flush({ scene: gk }, Bk);
              kitReplace(gk, castle === '安土城' || !P.grade.early ? 'shikkui' : 'kuro', (p) => {
                for (let i = 1; i < piece.length; i++) { const [ax, az] = piece[i - 1], [bx, bz] = piece[i];
                  kitDobeiSeg(p, { ax, az, bx, bz, h: 2.6, yAt: (t) => W.heightAt(ax + (bx - ax) * t, az + (bz - az) * t) }); }
              });
            } else dobeiLine(B, W, piece, wl.c, { holes, shitami: !P.stone && !wl.stone });
            if (bank && !wl.stone) for (let i = 0; i < piece.length - 1; i++) {
              const [ax, az] = piece[i], [bx, bz] = piece[i + 1];
              if (Math.hypot(bx - ax, bz - az) < .2) continue;
              const n = outN(ax, az, bx, bz, wl.c);
              dorui(W, [ax, az, bx, bz], n.x, n.z, { w: 4.2, surfaceOnly: true, batch: bank });
            }
            // 石垣は石を一つずつ積んだ形（props.js の ishigaki）。門の口の所は空ける（A4）
            if (wl.stone) for (const run of cutAt(piece, pg.c, 3.5)) if (run.length > 1) {
              const [ax, az] = run[0], [bx, bz] = run[1], N = outN(ax, az, bx, bz, wl.c), L = Math.hypot(bx - ax, bz - az) || 1;
              const side = (-(bz - az) / L) * N.x + ((bx - ax) / L) * N.z > 0 ? 1 : -1;
              rt.scene.add(ishigaki(W, run, { out: side, top: 0.25, minH: wl.minH || 1.5, maxH: 9, sink: 0.6, big: 1.5 }));
            }
            flush(rt, B);
          }
          if (holes.length) attachSama(segs, holes);
        }
      }
      finalizeSimpleBatch(rt, boardBatch);
      // 館の丸馬出しは塀の線とは別。半円の内外にも草の法面を沿わせる。
      if (bank) for (const d of P.deco || []) if (d.bankCenter) {
        for (let i = 1; i < d.pts.length; i++) {
          const [ax, az] = d.pts[i - 1], [bx, bz] = d.pts[i];
          const n = outN(ax, az, bx, bz, d.bankCenter);
          for (const side of [-1, 1]) dorui(W, [ax, az, bx, bz], n.x * side, n.z * side, { w: 3.6, surfaceOnly: true, batch: bank });
          // 馬出の土塁だけでなく、外の空堀の両岸にも草を沿わせる。底は露出した土のまま。
          const c = d.bankCenter, r = Math.hypot(ax - c.x, az - c.z);
          for (const [lip, dir] of [[15, 1], [21, -1]]) {
            const a = [c.x + (ax - c.x) * lip / r, c.z + (az - c.z) * lip / r];
            const b = [c.x + (bx - c.x) * lip / r, c.z + (bz - c.z) * lip / r];
            dorui(W, [...a, ...b], n.x * dir, n.z * dir, { w: 1.5, surfaceOnly: true, batch: bank });
          }
        }
      }
      if (bank) finalizeSimpleBatch(rt, bank);
      // 門
      F.gates = P.gates;
      for (const g of P.gates) {
        const hp = gateHp(g);
        g.part = gatePart(rt, g.c.x, g.c.z, g.w, Math.atan2(g.n.x, g.n.z), { hp, team: Dt, name: g.name, gate: g.i, h: g.kind === 'kido' ? 2.7 : 3.1, frame: false });
        g.st = g.part.struct;
        g.st.armor = gateArmor(g);
        if (g.kind === 'korai') koraimon(B, W, g); else if (g.kind === 'yagura') rt.scene.add(yaguramonP(W, g.c.x, g.c.z, g.w, Math.atan2(g.n.x, g.n.z), { doors: false, earth: !P.stone, team: Dt, name: g.name })); else kido(B, W, g);
        flush(rt, B);
      }
      // 曲輪の制圧の網（siege_zones.js の C4）：攻めの流れを少しずつ移す一段目。勝ち負けの決め（本丸が落ちる・
      // 兵糧が尽きる等）は下のほうの今までどおりの仕組みのまま変えない（honmaru・winWhen は渡さない＝
      // 降伏・勝ちの判定はしない）。ここは「曲輪が落ちた→次の曲輪へ退く→門を閉める」の知らせと、
      // 退いた直後の静かな間（20〜40秒）だけを足す
      F.SZ = makeSiegeZones(rt, {
        friendTeam: A, enemyTeam: Dt,
        zones: Array.from({ length: P.N }, (_, k) => {
          const i = k + 1, r = P.regs[i];
          return { id: `z${i}`, name: r.name, test: (x, z) => P.regionOf(x, z) === i, pos: r.c, next: i < P.N ? `z${i + 1}` : null, gate: P.gates[i - 1].st, need: 2, hold: 2 };
        }),
      });
      // 搦手の木戸（守る戦で打って出る口）
      pg.st = rt.army.addStruct({ seg: pg.seg, nx: pg.n.x, nz: pg.n.z, hp: 1e9, maxHp: 1e9, team: Dt, name: pg.name, port: true });
      pg.st.noTarget = true;
      pg.st.mesh = doorMesh(W, pg.seg, 2.5);
      rt.scene.add(pg.st.mesh);
      kido(B, W, pg); flush(rt, B);
      // 櫓
      // 外観だけの櫓も共通の部品で建て、戸口・床・階段・狭間をそろえる。
      for (const [i, t] of P.towers.entries()) {
        // 土の平城も切妻屋根の高井楼にする。砦の見張りは元の高さを保つ。
        const logFrame = true && (t.logFrame || P.type === 'yama' || (!P.stone && P.type === 'hira'));
        // 岡崎のように板囲いの二重櫓は一部に絞り、ほかは高い丸太組みを見せる。
        // 高さは二種類だけにして、近景・遠景の共通形を使い回す。
        const boarded = logFrame && !P.stone ? !!t.boarded && i % 3 === 0 : !!t.boarded;
        t.part = t.kind === 'sumi' && P.stone
          ? sumiyaguraTower(rt, t.x, t.z, { w: 5.2, d: 5.2, base: Math.max(1.6, t.deck - 3.07), team: Dt })
          : monomiPart(rt, t.x, t.z, { team: Dt, kind: !P.stone || P.grade.early ? 'seiro' : 'ro', boarded, mon: monB, logFrame, height: logFrame ? (boarded ? 8.4 : 10) : undefined });
        t.deckId = t.part.decks ? t.part.decks[1] : t.part.deckId;
        t.deck = (t.part.naka ? t.part.naka.levels.at(-1).y : t.part.topY) - W.heightAt(t.x, t.z);
      }
      // 城の中の建物
      sumiG(B, W, P);
      for (const b of P.bld) {
        if (b.k === 'hiwada') hiwadaHouse(B, W, b);
        else if (b.k === 'watari') watari(B, W, b);
        else if (b.k === 'nagaya') nagaya(B, W, b.x, b.z, b.w, b.d, b.rot, b.tile);
        else if (b.k === 'kura') kura(B, W, b.x, b.z, b.w, b.d, b.rot, P.grade.early, P.raisedStore);
        else if (b.k === 'ido') ido(B, W, b.x, b.z);
        else if (b.k === 'umaya') umaya(B, W, b.x, b.z, b.w, b.d, b.rot);
        else if (b.k === 'yashiki') yashiki(B, W, b.x, b.z, b.w, b.d, b.rot, b.tile);
        else if (b.k === 'tenshu') rt.scene.add(tenshuP(W, b.x, b.z, { b: b.b, floors: b.floors, old: b.old, borou: true, base: 1.4, stone: 'nozura' }));   // 反った屋根と破風の天守（props.js。当たりも props の側）
        else if (b.k === 'gifuTower') gifuTower(rt, b.x, b.z, W.heightAt(b.x, b.z), b.b);
        else if (b.k === 'hut' && b.ita && true) sakujiHut(B, W, b);
        else if (b.k === 'hut') rt.scene.add(hut(W, b.x, b.z, b.w, b.d, b.rot, b.ita ? { ita: true, wall: 0x756c5e } : { roof: 0x5a4c3a }));
        else if (b.k === 'tawara') rt.scene.add(tawara(W, b.x, b.z, 0.3, 6));
        if (b.k === 'yashiki') {
          const [px, pz] = L(b.x, b.z, b.rot)(b.w * .31, b.d * .3);
          rt.scene.add(residenceGarden(W, px, pz, b.rot));
        }
        if (b.k === 'hut' && b.ita) {
          const [px, pz] = L(b.x, b.z, b.rot)(0, b.d / 2 + .75);
          rt.scene.add(residenceGarden(W, px, pz, b.rot, true));
        }
        // 建物は通り抜けられない（小屋・俵は props.js の側で当たりを付ける）
        if (b.k === 'hiwada' || b.k === 'nagaya' || b.k === 'kura' || b.k === 'umaya' || b.k === 'yashiki') solidRect(b.x, b.z, b.w + 0.4, b.d + 0.4, b.rot || 0);
        else if (b.k === 'ido') solidCircle(b.x, b.z, 1.0);
        flush(rt, B);
      }
      // 御殿（奥と東西の壁に当たり）
      const G = P.goten;
      goten(B, W, G);
      flush(rt, B);
      const gx0 = G.x - G.w / 2, gx1 = G.x + G.w / 2, gz0 = G.z - G.d / 2, gz1 = G.z + G.d / 2;
      for (const seg of [[gx0, gz0, gx1, gz0], [gx0, gz0, gx0, gz1 - 0.3], [gx1, gz0, gx1, gz1 - 0.3]]) {
        const s = rt.army.addStruct({ seg, nx: 0, nz: 1, hp: 1e9, maxHp: 1e9, team: Dt, name: '御殿の壁' });
        s.noTarget = true; s.wall = true;
      }
      // 東西の壁は線の当たりだけでは押し抜けるので、薄い箱の当たりも重ねる
      solidRect(G.x, gz0, G.w + 0.4, 0.6, 0);
      solidRect(gx0, (gz0 + gz1 - 0.3) / 2, 0.6, G.d - 0.3, 0);
      solidRect(gx1, (gz0 + gz1 - 0.3) / 2, 0.6, G.d - 0.3, 0);
      // 小さな物（逆茂木・乱杭・水面）はカメラの当たりにしない
      for (const [x, z, a] of P.sakamogi) sakamogi(B, W, x, z, a);
      P.rankui.forEach(([x, z], k) => rankui(B, W, x, z, k));
      // 大手口：坂の下り口に冠木門と、左右に短い柵
      if (P.ote) {
        // 門は坂の下の寄せ道（陣から来る道）の上、組が並ぶ所より後ろに立てる。持ち場の手前に冠木と柵が来て画面をふさがないように
        const E = P.ote[P.ote.length - 1], ax = 0 - E[0], az = spawnZ + 20 - E[1], L = Math.hypot(ax, az);
        const n = { x: ax / L, z: az / L }, gd = Math.max(6, (yoseZ + 28 - E[1]) / n.z), gc = { x: E[0] + n.x * gd, z: E[1] + n.z * gd };
        kido(B, W, { c: gc, n, w: 4.2, kabuki: true });
        for (const sd of [-1, 1]) sakuLine(B, W, [[gc.x + n.z * sd * 2.6, gc.z - n.x * sd * 2.6], [gc.x + n.z * sd * 6.5 - n.x * 1.5, gc.z - n.x * sd * 6.5 - n.z * 1.5]], 2.1, 0.36);
        flush(rt, B);
      }
      // 麓の館と城下（館は土塁の上に柵を回し、冠木門。町屋は板葺き）
      if (P.foot) {
        const Y = P.foot.yakata;
        if (P.grade.gifu) gifuResidence(rt, Y.x, Y.z);
        else yashiki(B, W, Y.x, Y.z, Y.w, Y.d, 0, false);
        solidRect(Y.x, Y.z, Y.w + 0.4, Y.d + 0.4, 0);
        const hx = P.grade.gifu ? 29 : Y.w / 2 + 5, hz = Y.d / 2 + 5;
        sakuLine(B, W, [[Y.x - 2.4, Y.z + hz], [Y.x - hx, Y.z + hz], [Y.x - hx, Y.z - hz], [Y.x + hx, Y.z - hz], [Y.x + hx, Y.z + hz], [Y.x + 2.4, Y.z + hz]], 2.0, 0.42);
        kido(B, W, { c: { x: Y.x, z: Y.z + hz }, n: { x: 0, z: 1 }, w: 4.4, kabuki: true });
        flush(rt, B);
        rt.scene.add(hut(W, Y.x + hx - 3.4, Y.z - hz + 3, 4.6, 3.2, 0, { ita: true, wall: 0x756c5e }));
        townscape(rt, P.foot.town.x, P.foot.town.z, P.foot.town.rot);
        if (P.grade.gifu) gifuRiver(rt, P.foot.town.x - 40, P.foot.town.z);
      }
      // 段の縁の柵（杭の間を少し広く）。当たりも付ける。搦手の木戸から打って出る道の前（木戸の外へ 45m の筋）は空ける
      const px0 = pg.c.x, pz0 = pg.c.z, px1 = pg.c.x + pg.n.x * 45, pz1 = pg.c.z + pg.n.z * 45;
      for (const d of P.deco || []) {
        const runs = [];
        let cur = [];
        for (const q of d.pts) { if (segDist(q[0], q[1], px0, pz0, px1, pz1) < 7) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(q); }
        if (cur.length > 1) runs.push(cur);
        for (const run of runs) {
          for (const st of wallLine(rt, run, { team: Dt, hp: 1e9, name: d.kind === 'ita' ? '板塀' : '柵', mesh: none, segLen: 6 })) { st.noTarget = true; st.wall = true; st.h = d.h || 2.2; }
          for (const piece of chop(run, 20)) {
            if (d.kind === 'ita') itaLine(B, W, piece, d.h || 2.2);
            else sakuLine(B, W, piece, d.h || 2.2, .42);
            flush(rt, B, false);
          }
        }
      }
      // 竹束の置き場（城の内、塀の脇）
      flush(rt, B, false);
      for (const w of P.water) {
        const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
        const g = new THREE.PlaneGeometry(len, w.hw * 2);
        g.rotateX(-Math.PI / 2);
        g.rotateY(Math.atan2(-(w.b[1] - w.a[1]), w.b[0] - w.a[0]));
        g.translate((w.a[0] + w.b[0]) / 2, w.y, (w.a[1] + w.b[1]) / 2);
        const m = new THREE.Mesh(g, mats().water);
        m.receiveShadow = true;
        rt.scene.add(m);
      }
      // 旗（城方の家）
      const placedFlags = [];
      const roofAt = (b, x, z) => {
        if (!b.w || !b.d) return false;
        const a = b.rot || 0, dx = x - b.x, dz = z - b.z;
        // 回転した長屋・檜皮の深い軒・幟の布幅まで含める。
        return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < b.w / 2 + 2.2
          && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < b.d / 2 + 2.2;
      };
      const flagClear = (x, z) => !roofAt(P.goten, x, z) && !P.bld.some(b => roofAt(b, x, z))
        && !P.towers.some(t => Math.hypot(t.x - x, t.z - z) < 3.4 || (t.part?.foot && Math.hypot(t.part.foot.x - x, t.part.foot.z - z) < 2))
        && !P.gates.concat(pg).some(g => segDist(x, z, g.app.x, g.app.z, g.inP.x, g.inP.z) < 3.2)
        && !placedFlags.some(([fx, fz]) => Math.hypot(fx - x, fz - z) < 4)
        && Math.max(...[-1, 1].flatMap(dx => [-1, 1].map(dz => Math.abs(W.heightAt(x + dx, z + dz) - W.heightAt(x, z))))) < .7;
      for (const [fx, fz] of P.flags) {
        let x = fx, z = fz;
        if (!flagClear(x, z)) {
          // 屋根に刺さった定位置の幟は、同じ曲輪の平場へ少しずつ寄せる。
          const reg = P.regionOf(fx, fz);
          let found = false;
          for (const r of [3, 6, 9]) {
            for (let j = 0; j < 8; j++) {
              const nx = fx + Math.sin(j * Math.PI / 4) * r, nz = fz + Math.cos(j * Math.PI / 4) * r;
              if (P.regionOf(nx, nz) !== reg || !flagClear(nx, nz)) continue;
              x = nx; z = nz; found = true; break;
            }
            if (found) break;
          }
          if (!found) continue;
        }
        rt.scene.add(MON_OF[info.def.name] ? nobori(W, x, z, monB, 5.5) : hata(W, x, z, texB, 5.5, defend ? 0 : 1));
        placedFlags.push([x, z]);
      }
      // 塀の内に沿って、守り手の幟を立て並べる（塀の上に旗の列がのぞき、人の詰めた城に見える）。門の前は空ける
      let nf = 0;
      if (true) {
        const edges = P.walls.flatMap(wl => wl.pts.slice(1).map((b, i) => ({ a: wl.pts[i], b, c: wl.c })));
        for (const [x, z] of castleFlagSpots(edges, 13, 28, 1.7)) {
          if (P.gates.some(g => Math.hypot(g.c.x - x, g.c.z - z) < 5) || Math.hypot(pg.c.x - x, pg.c.z - z) < 5) continue;
          if (!flagClear(x, z)) continue;
          rt.scene.add(MON_OF[info.def.name] ? nobori(W, x, z, monB, 4.6) : hata(W, x, z, texB, 4.6, defend ? 0 : 1));
          placedFlags.push([x, z]);
        }
      } else for (const wl of P.walls) {
        if (wl.pts.length < 5) continue;
        let acc = 6;
        for (let i = 0; i < wl.pts.length - 1 && nf < 28; i++) {
          const [ax, az] = wl.pts[i], [bx, bz] = wl.pts[i + 1], len = Math.hypot(bx - ax, bz - az), N = outN(ax, az, bx, bz, wl.c);
          for (; acc < len; acc += 13) {
            const x = ax + (bx - ax) * acc / len - N.x * 1.7, z = az + (bz - az) * acc / len - N.z * 1.7;
            if (P.gates.some((g) => Math.hypot(g.c.x - x, g.c.z - z) < 5) || P.bld.some((b) => b.w && Math.hypot(b.x - x, b.z - z) < Math.max(b.w, b.d) / 2 + 1)) continue;
            rt.scene.add(MON_OF[info.def.name] ? nobori(W, x, z, monB, 4.6) : hata(W, x, z, texB, 4.6, defend ? 0 : 1));
            nf++;
          }
          acc -= len;
        }
      }
      // 寄せ手の本陣（南の丘）と旗
      // （陣幕・旗本・使番は forces の camp で置く）
      for (const [x, z] of [[-10, spawnZ + 22], [10, spawnZ + 22], [-26, spawnZ - 10], [26, spawnZ - 10], [-P.halfW - 20, P.front + 30], [P.halfW + 20, P.front + 30]]) rt.scene.add(MON_OF[info.atk.name] ? nobori(W, x, z, monA, 5.5) : hata(W, x, z, texA, 5.5, defend ? 1 : 0));
      rt.scene.add(campfire(W, -6, spawnZ + 26), campfire(W, 6, spawnZ + 26));
      // 大軍：城をぐるりと囲む寄せ手（軽い作り）
      const hw = P.halfW;
      const DA = (x, z, w, d, count, facing, seed) => W.addDistantArmy({ x, z, w, d, count, facing, armor: 0x24221f, flagTex: texA, seed });
      const k = 0.8 + 0.2 * tier;
      DA(-hw - 44, P.front + 16, 40, 16, Math.round(240 * k), Math.PI * 0.8, 81); DA(hw + 44, P.front + 16, 40, 16, Math.round(240 * k), -Math.PI * 0.8, 82);
      DA(-hw - 52, (P.front + P.back) / 2, 18, 60, Math.round(220 * k), Math.PI / 2, 83); DA(hw + 52, (P.front + P.back) / 2, 18, 60, Math.round(220 * k), -Math.PI / 2, 84);
      DA(0, spawnZ + 58, 70, 16, Math.round(300 * k), Math.PI, 85);
      // 城の裏（搦手の外）にも寄せ手を置き、ぐるりと囲む。囲みの陣ごとに陣幕と篝火
      DA(0, P.back - 46, hw * 1.3, 12, Math.round(160 * k), 0, 86);
      // 武田の城攻め・武田の城：武田の騎馬の大きな塊を、囲みの外に見せる（軽い作り。籠城なので本物には替えない）
      if (info.atk.name === '武田家' || info.def.name === '武田家') {
        const tk = info.atk.name === '武田家';
        const cav = KIT.farHost(rt, tk ? -hw - 70 : hw + 80, tk ? spawnZ + 20 : P.back - 20, 46, 18, Math.round(260 * k), tk ? Math.PI * 0.85 : -Math.PI / 2, 0x8e1f16, 'takeda', 87, 'cavalry');
        if (cav) { cav.noWake = true; if (cav.army) cav.army.noWake = true; }
        F.takedaCav = true;
      }
      for (const [x, z, r] of [[-hw - 66, P.front + 4, Math.PI / 2], [hw + 66, P.front + 4, -Math.PI / 2], [-hw - 66, P.back + 6, Math.PI / 2], [hw + 66, P.back + 6, -Math.PI / 2], [-28, P.back - 60, 0], [28, P.back - 60, 0]]) {
        rt.scene.add(jinmaku(W, x, z, 10, 7, 4), campfire(W, x + Math.sin(r) * 6, z + Math.cos(r) * 6));
        rt.scene.add(MON_OF[info.atk.name] ? nobori(W, x + Math.cos(r) * 5, z - Math.sin(r) * 5, monA, 5) : hata(W, x + Math.cos(r) * 5, z - Math.sin(r) * 5, texA, 5, defend ? 1 : 0));
      }
      // 城の奥に詰める城兵
      W.addDistantArmy({ x: 0, z: P.back + 14, w: hw * 0.9, d: 8, count: Math.round(90 * k), facing: 0, armor: 0x3a2622, flagTex: texB, seed: 88 });
      // 竹束（動かせる物）
      F.tabas = [];
    },

    // 門破りの組が抱える丸太（破城槌）：組の真ん中について動き、門に着くと前後に揺すって打つ
    ramLog(rt) {
      const F = rt.flags;
      if (!F.ram) return;
      if (!F.log) {
        // 素材は丸太だけの写し（カメラの手前に来た時だけ薄くする。毎コマは作らない）
        F.logMat = mats().wood.clone();
        F.log = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.22, 0.26, 5.2, 8), 0x5a4632), F.logMat);
        F.log.castShadow = true;
        F.log.rotation.order = 'YXZ';
        rt.scene.add(F.log);
        F.ramHitAt = rt.t;
      }
      let cx = 0, cz = 0, n = 0, bearer = null;
      for (const u of F.ram.units) if (u.alive && !u.climb && !u.fleeing && n < 6) { cx += u.pos.x; cz += u.pos.z; n++; bearer = u; }
      F.log.visible = n >= 3 && !F.ram.routed && !F.ending;
      if (!F.log.visible) return;
      cx /= n; cz /= n;
      const g = P.gates.find((x) => x.st.alive);
      const near = g && Math.hypot(g.c.x - cx, g.c.z - cz) < 5 && F.step >= (defend ? 1 : 2);
      const h = near ? Math.atan2(-g.n.x, -g.n.z) : (bearer.heading || Math.PI);
      const phase = Math.max(0, rt.t - F.ramHitAt);
      const swing = near && !SETTINGS.reduceMotion ? Math.cos(Math.min(1, phase / 1.5) * Math.PI * 2) * 0.65 : 0;
      const x = cx + Math.sin(h) * swing, z = cz + Math.cos(h) * swing;
      F.log.position.set(x, rt.world.heightAt(x, z) + 0.95, z);
      F.log.rotation.set(Math.PI / 2, h, 0);
      // カメラと自分の間に丸太が来ると、画面の手前を黒い梁がふさぐ。丸太の筋とカメラの近さで薄くし、ごく近い時は隠す
      const cam = rt.camera, pu = rt.player && rt.player.u;
      if (cam && pu) {
        const sx = Math.sin(h) * 2.6, sz = Math.cos(h) * 2.6;
        const vx = cam.position.x - x, vz = cam.position.z - z;
        const t = Math.max(-1, Math.min(1, (vx * sx + vz * sz) / (2.6 * 2.6)));
        const dCam = Math.hypot(vx - sx * t, cam.position.y - F.log.position.y, vz - sz * t);
        const dPl = Math.hypot(pu.pos.x - cam.position.x, pu.pos.z - cam.position.z);
        const front = Math.hypot(x + sx * t - cam.position.x, z + sz * t - cam.position.z) < dPl + 1.5;
        const a = front ? Math.max(0, Math.min(1, (dCam - 4) / 5)) : 1;
        F.log.visible = a > 0.08;
        const tr = a < 0.98;
        if (F.logMat.transparent !== tr) { F.logMat.transparent = tr; F.logMat.depthWrite = !tr; F.logMat.needsUpdate = true; }
        F.logMat.opacity = a;
        F.log.castShadow = true;
      }
      if (!near) F.ramHitAt = rt.t;
      else if (phase >= 1.5) {
        F.ramHitAt = rt.t;
        rt.army.play('knock', g.c, 1.2);
        rt.army.damage(g.st, F.ramBoost ? 27 : 18, bearer);
      }
    },

    // 大槌は一つだけ作り、打った時だけ手元に見せる。
    hammerShow(rt) {
      const F = rt.flags, u = rt.player.u;
      if (F.hammerHitT == null) return;
      if (!F.hammer) {
        const shaft = paint(new THREE.CylinderGeometry(0.045, 0.055, 1.3, 6), 0x796044);
        shaft.translate(0, 0.6, 0);
        const head = paint(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 8), 0x493522);
        head.rotateZ(Math.PI / 2); head.translate(0, 1.2, 0);
        F.hammer = new THREE.Mesh(mergeGeometries([shaft, head]), mats().wood);
        F.hammer.castShadow = true; F.hammer.rotation.order = 'YXZ';
        rt.scene.add(F.hammer);
      }
      const t = rt.t - F.hammerHitT, h = F.hammerHeading;
      F.hammer.visible = t < 0.55 && u.alive && !u.climb && !F.ending;
      if (!F.hammer.visible) return;
      F.hammer.position.set(u.pos.x + Math.cos(h) * 0.38, u.pos.y + 0.8, u.pos.z - Math.sin(h) * 0.38);
      F.hammer.rotation.set(SETTINGS.reduceMotion ? 0.8 : 1.3 - Math.min(1, t / 0.55) * 1.7, h, 0);
    },

    // 竹束を一つ置く（team の側の楯。taketaba.js の共通の部品）
    addTaba(rt, x, z, team, o = {}) { return tbAddTaba(rt, x, z, team, o); },
    placeTaba(rt, tb) { return tbPlaceTaba(rt, tb); },
    // 竹束の陰にいる者には、前から来る矢玉がほとんど当たらない（taketaba.js）
    patchCover(rt) { return patchGunCover(rt); },

    // ---------------- 両軍 ----------------
    forces(rt) {
      const W = rt.world, F = rt.flags;
      // 寄せ手：本陣の大将、先手三組、鉄砲組、門破りの組
      const lg = atkGroup(rt, { name: '本陣', anchor: { x: 0, z: spawnZ + 26 }, facing: Math.PI, noRout: true, aggro: 4, ...(DM ? { noRetinue: true } : {}) },
        [{ type: 'busho', n: 1, o: { name: lordA, invuln: true, horse: true, flag: MON_OF[info.atk.name] ? monA : 'maru' } }, { type: 'samurai', n: 4 }]);
      F.lordA = lg.units[0];
      F.lordA.announced = true;
      // 本陣の陣幕と旗本（大将は上の lg。camp は大将を置かず旗本・使番だけ）。見に行けば大将と旗本がそろっている
      const H = camp(rt, { x: 0, z: spawnZ + 30, facing: Math.PI, team: defend ? 1 : 0, faction: facA, mon: monA, armor: 0x24221f,
        guard: DM ? 6 : 15, reserve: 0, runTo: { x: 0, z: P.front + 14 } });
      H.guard.name = `${lordA}の旗本`;
      const approachZ = defend ? spawnZ : yoseZ + 24;
      F.vans = [];
      const vanN = defend ? sc(11) : 12;
      for (const [x, z] of [[-16, approachZ - 14], [16, approachZ - 14], [0, approachZ - 20]]) {
        const g = atkGroup(rt, { name: '先手', anchor: { x, z }, facing: Math.PI, width: 7, aggro: 7, order: 'hold' },
          [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: vanN, o: flagA }]);
        g.assault = (u) => route(P, u.pos, N, this.goalPt(rt));
        F.vans.push(g);
        for (const s of [-1, 0, 1]) this.addTaba(rt, x + s * 1.7, z - 2.4, A, { van: g, off: s * 1.7 });
      }
      // 鉄砲の少ない家は、鉄砲組の半ばを弓で埋める（人数は同じ）
      const nG = defend ? 8 : 10, nGun = guns ? (gunA >= 2 ? nG : Math.round(nG * 0.5)) : 0;
      F.gun = atkGroup(rt, { name: guns ? '鉄砲組' : '弓組', anchor: { x: 0, z: approachZ - 6 }, facing: Math.PI, width: 8, aggro: 44, noRout: !defend },
        [...(nGun ? [{ type: 'gun', n: nGun, o: flagA }] : []), ...(nG - nGun ? [{ type: 'bow', n: nG - nGun, o: flagA }] : [])]);
      for (const s of [-1, 0, 1]) this.addTaba(rt, s * 3.2, approachZ - 9, A, { van: F.gun, off: s * 3.2, vanDist: 2.4 });
      F.ram = atkGroup(rt, { name: '門破りの組', anchor: { x: -8, z: approachZ - 8 }, facing: Math.PI, width: 4, aggro: 3, noRout: true, formation: 'column' },
        [{ type: 'samurai', n: 1, o: { name: '門破りの頭' } }, { type: 'ashigaru', n: defend ? 10 : 9, o: { hat: 'jingasa_n', ...flagA } }]);
      F.ram.assault = (u) => route(P, u.pos, N, this.goalPt(rt));
      F.rams = [F.ram];
      if (!defend && lowRank(rt)) {
        // 足軽（組なし）：先手の組の一人として寄る。竹束は自分の前に一つ
        this.addTaba(rt, 3.2, yoseZ + 5.7, A);
      } else if (!defend) {
        // 自分の組と、押して寄る竹束（組の前に二つ）
        const n = Math.max(15, RANKS[rt.G.rank].squad);
        const bows = Math.round(n * (rt.G.bowRatio ?? 0.33));
        rt.makeSquad({ x: 3, z: yoseZ + 13 }, Math.PI, [{ kind: 'spear', n: n - bows }, { kind: 'bow', n: bows }]);
        if (!DM) { this.addTaba(rt, 1.2, yoseZ + 5.5, A);
        this.addTaba(rt, 5.2, yoseZ + 6, A); }
      }
      // 城方：門ごとの塀の射手と門の内の槍組、櫓の射手、本丸の城将と旗本
      // 本物の兵は、寄せ手に近い曲輪から置く（重さの上限の内）。奥の曲輪は、はじめは軽い兵（大軍の作り）で狭間と門の内を埋めておき、
      // 手前の門が破れるたびに、先の門の守りを本物の兵に替える（garrisonAt）
      F.garrison = P.gates.map(() => []);
      F.gSpawned = P.gates.map(() => false);
      F.lightG = P.gates.map(() => null);
      F.shooters = [];
      // 櫓の上の射手（鉄砲のある家は一人を鉄砲に）
      F.towerU = [];
      for (const t of P.towers) {
        if (!t.arch) continue;
        const nGun = gunsB && typeKey !== 'toride' && t.arch >= 2 ? 1 : 0;
        const g = defGroup(rt, { name: '櫓の射手', anchor: { x: t.x, z: t.z }, facing: 0, width: 2, spacing: 1.1, aggro: 0, noRout: true },
          [{ type: 'bow', n: t.arch - nGun, o: flagB }, ...(nGun ? [{ type: 'gun', n: nGun, o: flagB }] : [])]);
        t.garrison = g;
        g.fire = true;
        g.units.forEach((u, k) => {
          u.pos.y = W.heightAt(t.x, t.z) + t.deck + 0.08;
          const spot = t.part.loopSpots?.[k % t.part.loopSpots.length];
          u.pos.x = spot ? spot.x : t.x + (k % 2 ? .7 : -.7); u.pos.z = spot ? spot.z : t.z + (k < 2 ? .7 : -.7);
          if (spot) { u.pos.y = spot.y; u.heading = spot.heading; }
          u.perch = { x: u.pos.x, z: u.pos.z };
          u.speed = u.run = 0; u.tower = t;
          F.towerU.push(u);
        });
        this.shooter(g);
      }
      const first = defend ? P.gates.length - 1 : 2;
      P.gates.forEach((g, gi) => { if (gi <= first) this.garrisonAt(rt, gi); else F.lightG[gi] = this.lightGarrison(rt, gi); });
      // 本丸：御殿の広間に城将、前庭に旗本
      const G = P.goten;
      const fa0 = 0;
      if (defend) {
        const jg = defGroup(rt, { name: '城代', anchor: { x: G.x, z: G.z + 0.5 }, facing: fa0, noRout: true, aggro: 3 }, [{ type: 'busho', n: 1, o: { name: jodai, invuln: true } }, { type: 'samurai', n: 6 }]);
        F.jodai = jg.units[0];
      } else {
        F.lordG = defGroup(rt, { name: '城将', anchor: { x: G.x, z: G.z + 0.8 }, facing: fa0, noRout: true, aggro: 3, order: 'hold', noRetinue: true }, [{ type: 'busho', n: 1, o: { name: lordB } }]);
        F.lordB = F.lordG.units[0];
        F.lordB.announced = true;
        F.hata = defGroup(rt, { name: '旗本', anchor: { x: P.court.x, z: P.court.z }, facing: fa0, width: 6, aggro: 6, noRout: true, order: 'hold' },
          [{ type: 'samurai', n: sc(5) }, { type: 'ashigaru', n: sc(8), o: flagB }, { type: 'bow', n: 2, o: flagB }]);
      }
      if (defend) this.defendForces(rt);
    },
    // 城の射手も野戦の兵と同じ威力。狭間や櫓を先に抑える必要がある。
    shooter(g) {
      if (!g) return g;
      this._rt.flags.shooters.push(g);
      g.noAI = true; g.siegeAI = true;
      return g;
    },
    // 門 gi の守り（本物の兵）：門の脇の塀の狭間に付く射手、門の内の槍組。枡形の門なら、枡形の両脇の塀の射手と、奥から枡形を撃ち下ろす射手
    garrisonAt(rt, gi) {
      const F = rt.flags;
      if (!P.gates[gi] || F.gSpawned[gi]) return;
      F.gSpawned[gi] = true;
      if (F.lightG[gi]) { F.lightG[gi].visible = false; F.lightG[gi] = null; }
      const g = P.gates[gi];
      const inner = P.regs[g.i + 1], outer = P.regs[g.i];
      // 戦う兵が多すぎれば、置く数を減らす（寄せ手の新手の分を残して、200人まで）
      const alive = () => { let n = 0; for (const u of rt.army.units) if (u.alive) n++; return n; };
      const mk = (to, o, list) => {
        let room = (DM ? 236 : 200) - alive();
        const L = [];
        for (const e of list) { const n = Math.min(e.n, room); if (n > 0) { L.push({ ...e, n }); room -= n; } }
        if (!L.length) return null;
        // 山城の曲輪は楕円：門の脇の持ち場が柵の外に出たら、曲輪の内へ引き寄せる
        const RR = inner.ring || (P.regs[g.i + 2] && P.regs[g.i + 2].ring);
        if (!defend && o.anchor && RR) for (let j = 0; j < 12 && P.regionOf(o.anchor.x, o.anchor.z) === 0; j++) o.anchor = { x: o.anchor.x + (RR.cx - o.anchor.x) * 0.15, z: o.anchor.z + (RR.cz - o.anchor.z) * 0.15 };
        const gg = defGroup(rt, o, L);
        F.garrison[to].push(gg);
        return gg;
      };
      const fa = Math.atan2(g.n.x, g.n.z);
      const lx = g.n.z, lz = -g.n.x;   // 門の線の向き
      const at = (d, l) => ({ x: g.c.x - g.n.x * d + lx * l, z: g.c.z - g.n.z * d + lz * l });
      const gunN = gunsB && typeKey !== 'toride' ? gunsB : 0;
      const mix = (bow, gun = gunN) => [{ type: 'bow', n: bow, o: flagB }, ...(gun ? [{ type: 'gun', n: gun, o: flagB }] : [])];
      // 外の曲輪が枡形：奥の塀から枡形の中を撃ち下ろす
      if (outer && outer.name && outer.name.includes('枡形') && !defend) {
        const M = outer.rect;
        this.shooter(mk(gi, { name: '枡形を撃つ射手', anchor: { x: (M.x0 + M.x1) / 2 - 2, z: M.z0 - 4 }, facing: 0, width: 6, aggro: 30, noRout: true, order: 'hold' }, mix(sc(3), Math.min(2, gunN))));
      }
      if (inner.name.includes('枡形')) {
        // 枡形の両脇（外の曲輪の正面の塀）の狭間から、土橋を渡る者と門に取り付く者を撃つ。枡形の先の門の守りに数える
        const M = inner.rect, hwM = (M.x1 - M.x0) / 2;
        for (const s of [-1, 1]) this.shooter(mk(gi + 1, { name: '塀の射手', anchor: at(3.2, s * (hwM + 6)), facing: fa, width: 6, aggro: 38, noRout: true, order: 'hold' }, mix(sc(3) + (gunN ? 0 : 2), gunN)));
        return;
      }
      const last = g.i + 1 === N;
      const sd = g.i === 0 ? 4.5 : 7.5;   // 内の門の射手は少し奥から（門に取り付いた者を至近で射すくめないように）
      this.shooter(mk(gi, { name: '塀の射手', anchor: at(sd, -6), facing: fa, width: 6, aggro: 36, noRout: true, order: 'hold' },
        mix(sc(defend ? 5 : 4) + Math.max(0, (defend ? 3 : 2) - gunN))));
      if (!last || typeKey === 'toride') this.shooter(mk(gi, { name: '塀の射手', anchor: at(sd, 7), facing: fa, width: 5, aggro: 36, noRout: true, order: 'hold' }, mix(sc(3), Math.min(1, gunN))));
      // 外の曲輪の正面は、門から離れた塀にも射手を置き、寄せる者を横から撃つ（横矢）
      if (g.i === 0 && typeKey !== 'toride') {
        const hwR = inner.rect ? (inner.rect.x1 - inner.rect.x0) / 2 : inner.ring ? inner.ring.rx : P.halfW;
        const l = Math.min(15, hwR * 0.55);
        for (const s of [-1, 1]) this.shooter(mk(gi, { name: '横矢の射手', anchor: at(3.5, s * l), facing: fa, width: 5, aggro: 38, noRout: true, order: 'hold' }, mix(sc(2), Math.min(1, gunN))));
      }
      // 三段の槍衾と控えに分ける。合計は元の槍組と同じ人数。
      const spearN = Math.round(sc(last ? 8 : 11) * (DM ? 1.5 : 1)), reserveN = Math.min(4, spearN - 2);
      mk(gi, { name: '門の内の槍組', anchor: at(6, 0), facing: fa, formation: 'yari', yariRanks: 3, aggro: 6, noRout: true, order: 'hold', noAI: true, siegeAI: true },
        [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: spearN - reserveN, o: flagB }]);
      mk(gi, { name: '控えの槍組', anchor: at(15, 4), facing: fa, formation: 'yari', aggro: 4, noRout: true, order: 'hold', noAI: true, siegeAI: true, castleReserve: true },
        [{ type: 'ashigaru', n: reserveN, o: flagB }]);
    },
    // 門 gi の守り（軽い兵）：狭間に付く鉄砲と弓、門の内の槍組と旗。奥の曲輪を「人のいる城」に見せる（戦わない）
    lightGarrison(rt, gi) {
      const F = rt.flags;
      const g = P.gates[gi];
      const r = g.i + 1, reg = P.regs[r];
      const c = reg.c || g.c;
      const fa = Math.atan2(g.n.x, g.n.z);
      const people = [];
      let k = 0;
      for (const s of F.walls) {
        if (people.length >= 16) break;
        const [ax, az, bx, bz] = s.seg, mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (Math.hypot(mx - g.c.x, mz - g.c.z) > 24) continue;
        const Nw = outN(ax, az, bx, bz, c);
        const x = mx - Nw.x * 0.8, z = mz - Nw.z * 0.8;
        if (P.regionOf(x, z) !== r) continue;
        people.push({ x, z, k: k++ % 3 === 2 ? 'bow' : gunsB ? 'gun' : 'bow', facing: Math.atan2(Nw.x, Nw.z) });
      }
      const lx = g.n.z, lz = -g.n.x;
      for (let i = 0; i < 15; i++) {
        const d = 8 + Math.floor(i / 5) * 1.2, l = (i % 5 - 2) * 1.1;
        const x = g.c.x - g.n.x * d + lx * l, z = g.c.z - g.n.z * d + lz * l;
        if (P.regionOf(x, z) === r) people.push({ x, z, k: i < 5 && i % 2 ? 'samurai' : 'spear', facing: fa });
      }
      const bx = g.c.x - g.n.x * 12 + lx * 2.6, bz = g.c.z - g.n.z * 12 + lz * 2.6;
      if (P.regionOf(bx, bz) === r) people.push({ x: bx, z: bz, k: 'banner', facing: fa });
      if (!people.length) return null;
      return rt.world.addDistantArmy({ people, facing: fa, armor: 0x3a2622, flagTex: texB, seed: 90 + gi });
    },
    // 寄せ手の目当て：本丸の城将（守る戦では本丸の前庭）
    goalPt(rt) {
      const F = rt.flags;
      if (F.lordB && F.lordB.alive) return { x: F.lordB.pos.x, z: F.lordB.pos.z };
      return { x: P.court.x, z: P.court.z };
    },

    // ================= 攻める戦 =================
    briefAttack(rt) {
      const F = rt.flags;
      rt.obj('main', `${STAGE(0)}竹束を押し、城の前の寄せ場まで寄せる`, 'main');
      rt.obj('lord', `本丸の城将を討ち、${castle}を落とせ`, 'main');
      // 物見が成っていれば（info.scouted。地図 japan.js）敵の数が分かる。無ければ「？」（今までどおりの時は何も渡らず常に分かる）
      rt.say(lordA, info.scouted === false
        ? `${castle}を攻める。城に籠る${info.def.name}の兵の数は、物見が無く定かでない`
        : `${castle}を攻める。城に籠るは${info.def.name}の兵、およそ${F.b0.toLocaleString('ja-JP')}`, 4.5);
      if (typeKey === 'hira') rt.say(lordA, P.masu > 0 ? '土橋を渡って一の門じゃ。奥の枡形は右へ折れよ。塀の鉄砲に気をつけい' : '水堀を土橋で渡ると大手門。塀の狭間から撃ってくる。心してかかれ', 5);
      else if (typeKey === 'yama') rt.say(lordA, '曲輪を段に重ねた山の城じゃ。切岸は登れぬ。坂の虎口を一つずつ破って上れ', 5);
      else rt.say(lordA, '空堀と逆茂木で固めた砦じゃ。木戸を破れば、中は狭い', 4);
      rt.say(lordA, lowRank(rt) ? `${nm(rt)}、先手の組に加われ。まず竹束を押して寄せ場まで出る。矢玉は竹束が受けてくれる` : `${nm(rt)}、先手を率いよ。まず竹束を押して寄せ場まで出る。矢玉は竹束が受けてくれる`, 5);
      rt.bark('竹束を押して進め。堀埋めの組を楯で守れ。正面に出れば撃たれるぞ');
      rt.after(17, () => this.signal(rt));
      rt.after(60, () => rt.bark('深手を負ったら、竹束の陰まで下がれ。しばし息を整えれば傷は癒える'));
    },
    // ================= 大名の城攻め（K1843） =================
    daimyoSetup(rt) {
      const F = rt.flags, K = daimyoCommand(rt, P, route, () => this.goalPt(rt));
      for (const g of [...F.vans, F.ram]) g.assault = K.pathOf(g);
      // 後詰：始めから陣にいる（途中で湧かせない）
      const san = SANJIN && info.sanjin && info.sanjin !== lordB && info.sanjin !== rt.G.name ? info.sanjin : null;
      if (san) {   // 二番の後詰の代わりに、隣の城を預かる家臣の手（後詰と合わせた人数は同じ）。兵は槍と刀だけ（o.keep。鉄砲と弓が混ざると門の前で足が止まる）。陣の奥に始めから居る。本陣の幕（x 0）の中を通ると半分が閉じ込められるので、その横の筋を歩く
        const g = atkGroup(rt, { capKeep: 8, noSleepFar: true, name: `${san}の手`, anchor: { x: 21, z: Math.min(166, spawnZ + 62) }, facing: Math.PI, width: 3, formation: 'column', aggro: 7, order: 'hold', noRetinue: true, leaderAssault: true },
          [{ type: 'busho', n: 1, o: { name: san, invuln: true, horse: false } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5, o: { ...flagA, keep: true } }]);
        g.assault = K.pathOf(g); g.units[0].announced = true;
        K.san = { g, name: san, to: { x: 19, z: yoseZ + 28 }, in: false };
      }
      for (const [i, x] of (san ? [-16] : [-16, 16]).entries()) K.after.push(atkGroup(rt, { capKeep: san ? 10 : 8, name: `${'一二三'[i]}番の後詰`, anchor: { x, z: yoseZ + 32 }, facing: Math.PI, width: 7, aggro: 7, order: 'hold' }, san ? [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9, o: { ...flagA, keep: true } }] : [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12, o: flagA }]));
      rt.k43fill = (g) => { if (!works.active || works.ready) return; g.order = 'move'; g.speed = 1.6; g.dest = works.outer; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = works.outer; }; };
    },
    briefDaimyo(rt) {
      const F = rt.flags;
      rt.obj('main', `${STAGE(0)}寄せ場まで進み、軍勢を寄せる`, 'main');
      rt.obj('lord', `本丸の城将を討ち、${castle}を落とせ`, 'main');
      rt.say(lordA, `殿、${castle}にござる。籠るは${info.def.name}の兵、およそ${F.b0.toLocaleString('ja-JP')}`, 4.5);
      rt.say(lordA, '軍配は殿の手に。門は門破りの組が打ちまする', 4.5);
      rt.after(12, () => this.signal(rt));
    },
    // 城兵がまとまって打って出る。相手をするのは本人の先手
    sortie43(rt) {
      const F = rt.flags, K = F.k43;
      if (F.ending || F.step >= 3 || (F.sallyG && F.sallyG.count && !F.sallyG.routed) || !P.gates.some((g) => g.st.alive)) return;
      const pg = P.port, side = pg.n.x < 0 ? 1 : 0, n = Math.min(sc(18), 232 - rt.army.units.reduce((a, u) => a + (u.alive ? 1 : 0), 0));
      if (n < 8) return;
      K.sorties++;
      pg.st.alive = false; pg.st.mesh.visible = false;
      rt.army.play('wood', pg.c, 1.2);
      rt.after(0.6, () => rt.army.play('eshout', pg.c, 1.6));
      rt.after(25, () => { if (!pg.st.alive && !F.ending) { pg.st.alive = true; pg.st.mesh.visible = true; } });
      F.sallyG = defGroup(rt, { capKeep: 16, noSleepFar: true, noRout: true, name: '打って出た城兵', anchor: { x: pg.c.x + pg.n.x * 4, z: pg.c.z + pg.n.z * 4 }, facing: Math.atan2(pg.n.x, pg.n.z), order: 'attack', seekRange: 90, aggro: 14, width: 7, fleeDir: { x: side ? -1 : 1, z: -1 } },
        [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: n - 3, o: flagB }]);
      // 城の角を外へ回ってから当たる（真っ直ぐ向かわせると、堀の角に引っ掛かって八十歩先で止まっていた）
      const R0 = (P.regs[0].obst || []).find((o) => !o.door), sx = pg.c.x < 0 ? -1 : 1, sg = F.sallyG;
      sg.noAI = sg.stay = true;   // 回り込む間は、共通の隊の頭に下知を上書きさせない
      const kakare = () => { if (sg.routed || F.ending) return;
        const hq = { x: 0, z: yoseZ + 24 }, pu = rt.player.u.pos;
        // 本人が城の内にいる時は、手薄になった寄せ手の本陣を突く（真っ直ぐ向かうと塀の角で止まる）
        if (P.regionOf(pu.x, pu.z) > 0 && Math.hypot(sg.center().x - hq.x, sg.center().z - hq.z) > 14) { sg.order = 'move'; sg.speed = 2.8; sg.dest = hq; sg.onArrive = kakare; return; }
        sg.noAI = sg.stay = false; sg.order = 'attack'; sg.dest = null; sg.onArrive = null; if (P.regionOf(pu.x, pu.z) === 0) sg.focus = rt.player.u; };
      if (R0) {
        const X = sx < 0 ? R0.x0 - 11 : R0.x1 + 11, go = (z, then) => { if (sg.routed || F.ending) return; sg.order = 'move'; sg.speed = 2.6; sg.dest = { x: X, z }; sg.onArrive = then; };
        sg.k43go = () => { sg.noAI = sg.stay = true; if (sg.center().z > R0.z1) kakare(); else if (Math.abs(sg.units.find((u) => u.alive)?.pos.x || 0) < Math.abs(X) - 5) go(sg.center().z, () => go(R0.z1 + 12, kakare)); else go(R0.z1 + 12, kakare); };
        sg.k43go(); rt.after(80, () => { if (sg.order === 'move') kakare(); });
      } else kakare();
      sfx('taiko', 1);
      rt.say(lordA, `殿、${pg.n.x < 0 ? '西' : '東'}より城兵が打って出ましたぞ！`, 3);
      rt.marker('sally', centerOf(F.sallyG), '打って出た城兵', { red: true, group: F.sallyG });
    },
    updateDaimyo(rt, dt) {
      const F = rt.flags, K = F.k43;
      K.tick(dt);
      // 堀を埋める組が軍配でよそへ動かされ、そこで止まっていたら、埋める所へ戻す
      if (works.active && !works.ready && F.ram.count && F.ram.order === 'hold' && Math.hypot(F.ram.anchor.x - works.outer.x, F.ram.anchor.z - works.outer.z) > 5) rt.k43fill(F.ram);
      if (F.sallyG && !F.sallyDown && (F.sallyG.routed || !F.sallyG.count)) { F.sallyDown = true; rt.unmark('sally'); K.nextSortie = rt.t + 80; }
      if (F.sallyG && F.sallyG.noRout && F.sallyG.count < 5) F.sallyG.noRout = false;   // 半ばを過ぎるまで崩れない（本人の所へ着く前に散っていた）
      const sg = F.sallyG;
      if (sg && sg.count && !sg.routed && sg.k43go && (sg.order === 'attack' || sg.order === 'hold') && rt.t > (sg.k43t || 0)) {   // 塀や堀の角に引っ掛かって止まっていたら、外へ回り直す
        sg.k43t = rt.t + 8; const c = sg.center(), lead = sg.units.find((u) => u.alive);
        if (lead && !rt.army.nearestEnemy(lead, 10, (o) => !o.fleeing && !rt.army.wallBetween(lead.pos, lead.team, o.pos))) { if (sg.k43c && Math.hypot(c.x - sg.k43c.x, c.z - sg.k43c.z) < 8) sg.k43go(); sg.k43c = { x: c.x, z: c.z }; }
      }
      if ((works.active || F.step >= 2) && F.step < 3 && rt.t > (K.nextSortie || (K.nextSortie = rt.t + 6)) && K.sorties < 3 && !(F.sallyG && !F.sallyDown)) { F.sallyDown = false; K.nextSortie = rt.t + 20; this.sortie43(rt); if (!F.sallyG?.count) F.sallyDown = true; }
    },
    // 法螺の合図：竹束を押して寄せ場へ
    signal(rt) {
      const F = rt.flags;
      if (F.step >= 1) return;
      F.step = 1; F.stepT = rt.t;
      rt.setPhase('yose');
      sfx('horagai', 1);
      rt.banner('寄せよ', DM ? '寄せ場まで' : '竹束を押して、寄せ場まで');
      rt.say(lordA, DM ? '者ども、殿に続け！　竹束を押し立てて寄せよ！' : '者ども、竹束を押し立てて寄せよ！', 3);
      // 城の内でも、寄せ手に気づいて声が上がり、太鼓が鳴る
      rt.after(4, () => { rt.army.play('eshout', P.gates[0].c, 1.3); sfx('taiko', 0.5); });
      rt.after(6.5, () => rt.say('城兵', '寄せ手じゃ！　狭間につけ！　引きつけて撃て！', 3));
      const go = (g, x, z, sp = 1.2) => { g.order = 'move'; g.dest = { x, z }; g.speed = sp; g.facing = Math.PI; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; }; };
      for (const g of F.vans) { g.formation = 'column'; g.width = 3; }
      go(F.vans[0], -14, yoseZ + 3); go(F.vans[1], 14, yoseZ + 3); go(F.vans[2], 3, yoseZ + 7);
      go(F.gun, 3, yoseZ + 2, 1.1); go(F.ram, 3, yoseZ + 9);
      rt.zone('yose', 3, yoseZ, 8);
      // まだ竹束を押していない間は、行き先のピンを押す竹束に付ける（押せば寄せ場へ移る）
      rt.marker('yose', () => F.tabaGoal ? { x: F.tabaGoal.x, z: F.tabaGoal.z } : { x: 3, z: yoseZ }, '寄せ場', { h: 2.5 });
    },
    // 門破り
    breach(rt) {
      const F = rt.flags;
      if (F.step >= 2) return;
      if (works && !works.ready) return;
      F.step = 2; F.stepT = rt.t;
      rt.setPhase('breach');
      rt.unzone('yose'); rt.unmark('yose');
      for (const tb of F.tabas) if (tb.van) tb.van = null;   // 先手の竹束はこの線に据える
      // 自分の押してきた竹束も寄せ場に据える（抱えたまま門へは行かない。指の端末では「据える」の札が押せず、抱えたまま止まった。11/9 関所）
      for (const tb of F.tabas) if (tb.carrier === 'player') { tb.carrier = null; tb.fixed = true; }
      sfx('horagai', 1);
      rt.banner('かかれ！', `${P.gates[0].name}を破れ`);
      rt.say(lordA, DM ? '堀に道が通りました。殿、軍配を！' : 'かかれ！　門を打ち破れ！', 3);
      if (DM) {
        // 大名：先手と門破りの組は、軍配か本人の先駆けを待つ
        rt.objDone('main');
        rt.obj('main', `${STAGE(1)}${DM ? P.gates[0].name.replace(/（[^）]*）/, '') : P.gates[0].name}を破れ`, 'main');
        F.gun.order = 'hold'; F.gun.anchor = { x: 0, z: yoseZ + 2 };
        this.markGate(rt);
        return;
      }
      rt.objDone('main');
      rt.obj('main', `${STAGE(1)}${P.gates[0].name}を掛矢で破れ（門の前で ${EK('打つ')} を長押し）`, 'main');
      for (const g of [...F.vans, F.ram]) { g.order = 'assault'; g.seekRange = 12; g.aggro = 7; }
      F.gun.order = 'hold'; F.gun.anchor = { x: 0, z: yoseZ + 2 };
      this.markGate(rt);
      if (F.towerU.length) {
        rt.obj('towers', '弓組で櫓の射手を黙らせよ', 'side');
        P.towers.forEach((t, i) => { if (t.arch) rt.marker('tw' + i, { x: t.x, z: t.z, y: rt.world.heightAt(t.x, t.z) + t.deck + 1.2 }, () => `櫓の射手 ${F.towerU.filter((u) => u.alive && u.tower === t).length}人`, { red: true, h: 2 }); });
        if (rt.squad.length) rt.after(8, () => rt.say('', typeof isTouch !== 'undefined' && isTouch ? '隊の札で「弓隊」を選べ。櫓の射手に照準を合わせ、「敵を狙え」じゃ' : '号令の輪で「弓隊」に替えよ。櫓の射手に照準を合わせ、「敵を狙え」じゃ', 7));
      }
      rt.obj('ladder', '梯子で塀を越え、内から門を開けよ', 'side');
      F.ladders = P.ladders.map((l) => ({ ...l, placed: false, mesh: null }));
      rt.after(18, () => rt.say(lordA, '塀の脇に梯子を掛ける所がある。腕に覚えがあれば、塀を越えて内から門を開けよ', 4.5));
      rt.after(typeKey === 'toride' ? 22 : 28, () => this.sally(rt));
    },
    markGate(rt) {
      const F = rt.flags;
      const g = P.gates.find((x) => x.st.alive);
      rt.unmark('gate');
      if (!g) return;
      rt.marker('gate', { x: g.c.x + g.n.x * 0.5, z: g.c.z + g.n.z * 0.5 }, () => `${g.name}・${Math.round(g.st.hp / g.st.maxHp * 100)}%`, { h: 4.8 });
    },
    // 城兵の打って出（搦手から横腹を突く）
    sally(rt) {
      const F = rt.flags;
      if (F.over || F.sallyG || F.step >= 3) return;
      const side = Math.random() < 0.5 ? 0 : 1;
      // 搦手の木戸が開き（扉が消え、軋む音と鬨の声）、開いた口から城兵が湧き出す。しばらくして閉じる
      const pg = P.port;
      pg.st.alive = false; pg.st.mesh.visible = false;
      rt.army.play('wood', pg.c, 1.2);
      rt.after(0.6, () => rt.army.play('eshout', pg.c, 1.6));
      rt.after(25, () => { if (!pg.st.alive && !F.ending) { pg.st.alive = true; pg.st.mesh.visible = true; rt.army.play('wood', pg.c, 0.9); } });
      const q = { x: pg.c.x + pg.n.x * 4, z: pg.c.z + pg.n.z * 4 };
      F.sallyG = defGroup(rt, { name: '打って出た城兵', anchor: q, facing: side ? -Math.PI * 0.7 : Math.PI * 0.7, order: 'attack', seekRange: 80, aggro: 14, width: 6, fleeDir: { x: side ? 1 : -1, z: -1 } },
        [{ type: 'samurai', n: 2 }, { type: 'cavalry', n: (typeKey === 'toride' ? 2 : 3 + (tier >= 2 ? 1 : 0)) + (info.def.name === '武田家' ? 3 : 0) }, { type: 'ashigaru', n: sc(10), o: flagB }]);
      F.sallyG.focus = F.gun.units.find((u) => u.alive) || null;
      // 寄せ手の鉄砲組：打って出た城兵が竹束の前まで寄ったら、一斉に放って足を止める
      if (guns) F.vol = { guns: () => [F.gun], foe: () => F.sallyG, r: 20, max: 40, hit: 35, who: lordA,
        wait: '鉄砲組、竹束の陰で引きつけよ。まだ撃つな', line: '寄せきった！　鉄砲組、放てぇっ！', sub: '打って出た城兵の足が止まる',
        then: (rt) => rt.say(lordA, '城兵が怯んだ！　横から槍を入れて、木戸まで押し返せ！', 3) };
      sfx('taiko', 1);
      rt.banner('城兵、打って出る', `${side ? '東' : '西'}の横腹を突いてくる`);
      rt.say('足軽', `搦手から城兵が打って出たぞ！　${guns ? '鉄砲' : '弓'}組が狙われておる！`, 3.5);
      rt.obj('sally', '打って出た城兵を押し返せ', 'side');
      rt.marker('sally', centerOf(F.sallyG), () => `打って出た城兵・${moraleWord(F.sallyG.morale)}`, { red: true, group: F.sallyG });
    },
    // 本丸：城将と旗本
    honmaru(rt) {
      const F = rt.flags;
      if (F.step >= 3) return;
      F.step = 3; F.stepT = rt.t;
      rt.setPhase('honmaru');
      rt.unmark('gate');
      rt.objDone('main');
      rt.obj('main', `${STAGE(2)}本丸へ押し込み、御殿の城将を討つ`, 'main');
      rt.say(lordA, DM ? '本丸にござる！　城将は御殿に！' : '本丸じゃ！　御殿の城将を討ち取れ！', 3.5);
      // 御殿の前の縁の柱：狭い所で戦い、柱の陰に入れば正面からの矢玉を避けられる
      const G = P.goten, pz = G.z + G.d / 2 + 1.3;
      for (let i = 0; i < 6; i++) {
        const x = G.x - G.w / 2 + 1 + i * (G.w - 2) / 5;
        const m = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.2, 0.22, 3.2, 8), 0x5a4230), mats().wood);
        m.position.set(x, rt.world.heightAt(x, pz) + 1.6, pz); m.castShadow = true;
        rt.scene.add(m);
        const st = rt.army.addStruct({ x, z: pz, r: 0.3, solidR: 0.3, hp: 1e9, maxHp: 1e9, team: Dt, name: '柱' });
        st.noTarget = true;
        F.tabas.push({ m, x, z: pz, rot: 0, team: A, carrier: null, van: 'pillar', off: 0, fixed: true });
      }
      rt.after(4, () => rt.bark('御殿の柱の陰に入れば、射手の矢を避けられる'));
      F.hata.order = 'attack'; F.hata.seekRange = 28; F.hata.noRout = false;
      // 最後の抵抗：生き残った城兵は皆、本丸の御殿の前へ集まり、もう崩れずに討死するまで戦う
      if (!defend) {
        let n = 0;
        for (const gs of F.garrison) for (const gg of gs) {
          if (!gg.count || gg.routed || gg === F.hata || gg === F.lordG || (F.shooters || []).includes(gg)) continue;
          const a = n++ * 1.3, q = { x: P.court.x + Math.sin(a) * 6, z: P.court.z + Math.cos(a) * 4 };
          gg.order = 'move'; gg.dest = q; gg.speed = 3.8; gg.noRout = true;
          gg.onArrive = (x) => { x.order = 'attack'; x.seekRange = 16; x.aggro = 12; };
        }
        rt.after(2.5, () => { rt.banner('本丸、最後の抵抗', '城兵は御殿の前で討死の覚悟'); rt.say(lordB, '者ども、本丸を枕に討死せよ！　一人も通すな！', 3.5); });
      }
      rt.marker('lordB', unitPos(F.lordB), info.def.lord ? `城将・${lordB}` : '城将', { red: true });
    },
    // 名のある武者の挑戦。周りの兵の戦いも続く。
    duel(rt, foe, withG) {
      const F = rt.flags;
      if (F.duel || !foe.alive) return;
      F.duel = { foe, t0: rt.t, saved: [] };
      rt.setPhase('duel');
      // 挑戦の名乗りで傷を治したり体力を増やしたりしない。
      // 傷と体力はそのまま引き継ぐ。
      const p = rt.player.u;
      // 周囲の兵は下知と陣形を保って戦う。名乗りで戦場全体を止めない。
      foe.duelOpponent = true;
      foe.noTarget = false;
      foe.group.order = 'attack'; foe.group.focus = p; foe.group.seekRange = 40; foe.group.noRout = true;
      rt.zone('duel', foe.pos.x, foe.pos.z, 7);
      rt.banner('一騎打ち', `${foe.name || '城将'}と刃を交える`);
      sfx('taiko', 1);
      rt.obj('duel', `一騎打ちで${foe.name || '城将'}を討て`, 'side');
      rt.marker('duel', unitPos(foe), foe.name || '城将', { red: true });
    },
    endDuel(rt, won) {
      const F = rt.flags;
      const D = F.duel;
      if (!D) return;
      F.duel = null; F.duelDone = true;
      rt.unzone('duel'); rt.unmark('duel');
      D.foe.noTarget = false; D.foe.duelOpponent = false;
      for (const s of D.saved) {
        s.g.order = s.order; s.g.aggro = s.aggro; s.g.fire = s.fire; s.g.seekRange = s.seek; s.g.focus = s.focus && s.focus.alive ? s.focus : null;
        for (const u of s.g.units) if (u.duelHold) { u.noTarget = false; u.duelHold = false; }
      }
      if (won) { rt.objDone('duel'); rt.award((t) => { t.special = { label: '一騎打ちで討ち取り', pts: 30 }; }, `一騎打ちで${D.foe.name || '敵将'}を討ち取った`); }
      else { rt.objFail('duel'); rt.say('足軽', `${nm(rt)}様が危ない！　皆でかかれ！`, 3); }
    },

    win(rt, how) {
      const F = rt.flags;
      if (F.ending) return;
      F.ending = true;
      if (F.duel) this.endDuel(rt, false);
      rt.unmark('lordB'); rt.unmark('gate'); rt.uninteract('gact');
      for (const id of ['main', 'lord']) rt.objDone(id);
      rt.tracker.main = true;
      rt.award((t) => { t.main = true; t.c.capture++; }, `${castle}を落とした`);
      if (F.sallyG && !F.sallyDone) rt.objFail('sally');
      if (!F.towersDone && F.towerU.length) rt.objFail('towers');
      if (!F.ladderDone) rt.objFail('ladder');
      for (const gs of F.garrison) for (const g of gs) { g.noRout = false; g.morale = 0; }
      if (F.hata) { F.hata.noRout = false; F.hata.morale = 0; }
      rt.banner(`${castle}、落城`, how);
      rt.say(lordA, DM ? `${castle}、落ちましたぞ！　今日より殿の城にござる！` : `${castle}、落ちたり！　勝鬨をあげよ！`, 4);
      sfx('horagai', 0.9);
      rt.player.u.invuln = true;
      rt.finish({}, 9);
    },
    lose(rt, big, small, line) {
      if (!rt.canFailMission()) return;
      const F = rt.flags;
      if (F.ending) return;
      F.ending = true;
      if (F.duel) this.endDuel(rt, false);
      for (const id of ['main', 'lord']) rt.objFail(id);
      rt.tracker.main = false;
      rt.banner(big, small);
      if (line) rt.say(defend ? jodai : lordA, line, 4);
      rt.finish({}, 7);
    },

    // ================= 守る戦 =================
    defendForces(rt) {
      const F = rt.flags;
      // 自分の組（塀の内）
      const g0 = P.gates[defReg - 1];
      const n = Math.max(15, RANKS[rt.G.rank].squad);
      const bows = Math.round(n * (rt.G.bowRatio ?? 0.33));
      rt.makeSquad({ x: g0.c.x - g0.n.x * 7 + g0.n.z * 3, z: g0.c.z - g0.n.z * 7 - g0.n.x * 3 }, Math.atan2(g0.n.x, g0.n.z), [{ kind: 'spear', n: n - bows }, { kind: 'bow', n: bows }]);
      F.siege = 100;
      // 寄せ手の矢玉は、当たれば痛いが一発では倒れない強さに
      F.gun.dmgMult = 0.5;
      for (const u of F.gun.units) if (u.type === 'gun') u.dmg *= 0.4;
      F.ladders = P.ladders.filter((l) => l.reg === defReg).map((l) => ({ ...l, placed: false, mesh: null, team: null, climbT: 0, climbed: 0 }));
      // 寄せ手の射手の竹束は、寄せ場に据える
      F.enemyLadderTeams = [];
      rt.obj('main', `${castle}を守り抜け`, 'main');
    },
    briefDefend(rt) {
      const F = rt.flags;
      const g0 = P.gates[defReg - 1];
      rt.say(jodai, `${nm(rt)}、よう来てくれた。${info.atk.name}の軍勢、およそ${F.a0.toLocaleString('ja-JP')}が寄せてくる`, 4.5);
      rt.say(jodai, `その方は${g0.name}の内を守れ。梯子を掛けられたら突き落とし、門に寄る者には石落としで石を見舞え`, 5.5);
      rt.bark(`掛けられた梯子は ${EK('落とす')} 長押しで突き落とす。門の内で長押しすれば、門前の敵に石を落とせる`);
      rt.obj('post', `${g0.name}の内の持ち場につけ`, 'order');
      rt.zone('post', g0.c.x - g0.n.x * 5, g0.c.z - g0.n.z * 5, 4);
      rt.after(18, () => this.signalDefend(rt));
    },
    signalDefend(rt) {
      const F = rt.flags;
      if (F.step >= 1) return;
      F.step = 1; F.stepT = rt.t; F.holdT0 = rt.t;
      rt.setPhase('siege');
      rt.unzone('post'); rt.objRemove('post');
      sfx('horagai', 1);
      rt.banner('寄せ手、来る', `${info.atk.name}の軍勢が押し寄せる`);
      rt.say('物見', `${info.atk.name}の先手、竹束を押し立てて寄せてまいります！`, 3.5);
      const go = (g, x, z, sp = 1.2) => { g.order = 'move'; g.dest = { x, z }; g.speed = sp; g.facing = Math.PI; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; }; };
      go(F.gun, 0, yoseZ + 2, 1.1); go(F.vans[0], -14, yoseZ + 3); go(F.vans[1], 14, yoseZ + 3);
      // 門破りと、残る先手は竹束の後から門へ
      rt.after(22, () => { for (const g of [F.ram, F.vans[2]]) { g.order = 'assault'; g.seekRange = 10; } rt.say('物見', '門破りの者どもが門へ取り付くぞ！', 3); });
      rt.after(40, () => { for (const g of [F.vans[0], F.vans[1]]) { g.order = 'assault'; g.seekRange = 10; } for (const tb of F.tabas) tb.van = null; });
      this.ladderWave(rt, 2, 14);
      rt.after(95, () => this.ladderWave(rt, 2, 0));
      rt.after(80, () => this.waveTwo(rt));
      rt.after(170, () => this.ladderWave(rt, 2, 0));
      rt.after(205, () => { if (!F.ending) rt.say(jodai, '梯子が来るぞ！　日暮れまで塀を守れ！', 3.5); this.ladderWave(rt, 1, 0); });
      rt.after(125, () => this.offerSally(rt));
    },
    // 梯子の組：塀の外に取り付き、梯子を立てて登ってくる
    ladderWave(rt, k, delay) {
      const F = rt.flags;
      if (F.ending) return;
      rt.after(delay, () => {
        if (F.ending) return;
        const free = F.ladders.filter((l) => !l.team || !l.team.count);
        for (let i = 0; i < k && free.length; i++) {
          const l = free.splice(Math.floor(Math.random() * free.length), 1)[0];
          const reach = P.type === 'hira' ? 4.8 : 1.7;
          const foot = { x: l.x + l.n.x * reach, z: l.z + l.n.z * reach };
          const g = atkGroup(rt, { name: '梯子の組', anchor: { x: foot.x + l.n.x * 26, z: foot.z + l.n.z * 26 }, facing: Math.atan2(-l.n.x, -l.n.z), width: 3, aggro: 2, order: 'move' },
            [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5, o: flagA }]);
          g.dest = foot; g.speed = 2.6;
          g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = foot; l.arriveT = rt.t; };
          l.team = g; l.placed = false; l.climbed = 0; l.arriveT = null;
        }
        rt.bark('梯子を担いだ組が塀へ走る！');
      });
    },
    waveTwo(rt) {
      const F = rt.flags;
      if (F.ending) return;
      // 二番手：侍大将と新手
      F.boss = atkGroup(rt, { name: '寄せ手の侍大将', anchor: { x: 8, z: yoseZ + 12 }, facing: Math.PI, width: 5, aggro: 8, noRout: true, order: 'hold' },
        [{ type: 'busho', n: 1, o: { name: `${clanA}方の侍大将`, flag: MON_OF[info.atk.name] ? monA : 'maru' } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 8, o: flagA }]);
      F.bossU = F.boss.units[0];
      F.bossU.announced = true;
      const g = atkGroup(rt, { name: '二番手', anchor: { x: -4, z: yoseZ + 20 }, facing: Math.PI, width: 7, aggro: 7, order: 'assault', seekRange: 10 },
        [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: sc(12), o: flagA }]);
      g.assault = (u) => route(P, u.pos, N, this.goalPt(rt));
      F.vans.push(g);
      // 二番手の後ろに寄せ手の控え（軽い作り）：塀から見て、まとまった数が押し寄せる波に見せる。籠城なので本物には替えない
      const bk = KIT.backOf(rt, g, { flag: monA, armor: 0x24221f, kind: 'spear', w: 20, depth: 12, count: 120, seed: 91, stop: () => { const c = g.center(); return P.regionOf(c.x, c.z) > 0; } });
      if (bk && bk.army) bk.army.noWake = true;
      F.bk = { b: bk, g };
      if (!F.ram.count || F.ram.routed) {
        const r2 = atkGroup(rt, { name: '門破りの組', anchor: { x: -6, z: yoseZ + 16 }, facing: Math.PI, width: 4, aggro: 3, noRout: true, order: 'assault' }, [{ type: 'ashigaru', n: 9, o: { hat: 'jingasa_n', ...flagA } }]);
        r2.assault = F.ram.assault; F.rams.push(r2);
      }
      rt.banner('二番手、寄せる', '侍大将が竹束の後ろで采を振る');
      // 塀の射手の一斉射：二番手が塀の下まで寄せきったら、狭間から一度に放つ
      if (gunsB) F.vol = { guns: () => (F.shooters || []).filter((q) => q.units.some((u) => u.type === 'gun')), foe: () => g, r: 22, max: 45, hit: 35, who: jodai,
        wait: '狭間の鉄砲、まだじゃ。二番手が塀の下へ来るまで引きつけよ', line: '今じゃ、狭間から放てぇっ！', sub: '二番手の足が止まる',
        then: (rt) => rt.say(jodai, '二番手が乱れた！　侍大将を狙えば、寄せ手は崩れるぞ', 3.5) };
      rt.say(jodai, '二番手が来るぞ！　踏みとどまれ！', 3);
    },
    // 搦手から打って出るか
    offerSally(rt) {
      const F = rt.flags;
      if (F.ending || F.sallyOn || F.gunDone || !F.gun.count) return;
      rt.say(jodai, `${nm(rt)}、寄せ手の鉄砲組が竹束の陰から撃ちかけてくる。搦手から打って出て、崩してまいれ！`, 5);
      rt.choose('搦手から打って出るか', [{ label: '打って出る', note: '組を率いて搦手の木戸から出て、竹束の射手を崩す' }, { label: '籠もって守る', note: '塀の内で守りを続ける' }], (i) => {
        if (i === 0) this.startSally(rt);
        else rt.say(jodai, 'よかろう。塀の内で踏みとどまれ', 3);
      }, 20);
    },
    startSally(rt) {
      const F = rt.flags;
      F.sallyOn = true; F.sallyT = rt.t;
      const pg = P.port;
      pg.st.alive = false; pg.st.mesh.visible = false;
      sfx('horagai', 0.9);
      rt.banner('打って出よ', '搦手の木戸が開いた');
      rt.obj('sally', `搦手から打って出て、${guns ? '鉄砲' : '弓'}組を崩せ`, 'side');
      rt.marker('port', { x: pg.c.x, z: pg.c.z }, '搦手の木戸', { h: 3 });
      rt.marker('sallyT', centerOf(F.gun), () => `${F.gun.name}・${moraleWord(F.gun.morale)}`, { red: true, group: F.gun });
      F.gun.noRout = false;
      for (const g of rt.squadGroups) g.order = 'follow';
    },
    closePort(rt) {
      const F = rt.flags;
      const pg = P.port;
      if (pg.st.alive) return;
      pg.st.alive = true; pg.st.mesh.visible = true;
      rt.unmark('port');
      rt.bark('搦手の木戸を閉じた');
    },

    // ---------------- 毎こま ----------------
    update(rt, dt) {
      const F = rt.flags;
      const W = rt.world;
      const pu = rt.player.u;
      // 曲輪の制圧・退き（siege_zones.js の C4）：勝ち負けの決め（lose・落城）は今までどおり下の方のまま。
      // ここは「曲輪を落とした・次の曲輪へ退いた」の知らせと、門を閉め直す静かな間だけを足す（数は変えない）
      if (F.SZ) F.SZ.tick(dt);
      if (F.castleGuard) F.castleGuard.tick(dt);
      // 櫓からは、梯子を登る兵や門破りの組を狙って撃ち下ろす。見直しは一秒に二回だけ。
      F.towerAimT = (F.towerAimT || 0) - dt;
      if (F.towerAimT <= 0 && F.step >= (defend ? 1 : 2)) {
        F.towerAimT = 0.5;
        for (const t of P.towers) {
          const g = t.garrison;
          if (!g || !g.count) continue;
          let best = null, score = 60;
          for (const u of rt.army.units) {
            if (!u.alive || u.isStruct || u.team === Dt || u.fleeing || u.noTarget || u.type === 'dummy') continue;
            const d = Math.hypot(u.pos.x - t.x, u.pos.z - t.z);
            if (d > 60) continue;
            const priority = d - (u.climb ? 18 : u.group === F.ram ? 10 : 0);
            if (priority < score) { score = priority; best = u; }
          }
          g.focus = best;
        }
      }
      // 櫓の射手は櫓の床に立たせる
      for (const u of F.towerU) {
        const y = u.tower.part.loopSpots?.[u.slot % u.tower.part.loopSpots.length]?.y ?? W.heightAt(u.tower.x, u.tower.z) + u.tower.deck + .08;
        u.pos.y = y;
        u.mesh.position.y = u.alive ? y : y - 0.1;
      }
      // 竹束：押している者の前、または組の前（taketaba.js）
      tbTickTabas(rt, dt);
      if (works && !F.ending) tickSiegeWorks(rt, works, dt);
      this.ramLog(rt);
      this.hammerShow(rt);
      for (const l of F.ladders || []) if (l.mesh && l.raiseAxis && l.run && !l.run.placed) {
        const k = SETTINGS.reduceMotion ? 1 : Math.min(1, (rt.t - l.raiseAt) / 1.2);
        l.mesh.quaternion.setFromAxisAngle(l.raiseAxis, -(1 - k) * 1.25);
        if (k >= 1) l.run.placed = true;
      }
      // 二番手の控え：二番手が崩れるか尽きたら一緒に崩れる（KIT.backTick は城の遠くの軍勢まで本物に替えるので使わない）
      if (F.bk && !F.bk.gone && (F.bk.g.routed || !F.bk.g.count)) { const q = F.bk; q.gone = true; q.b.rout({ hideAfter: 16 }); rt.after(16.5, () => { q.b.visible = false; }); }
      if (F.ending) return;
      volleyTick(rt, dt, F.vol);
      this.acts(rt);
      if (defend) this.updateDefend(rt, dt); else this.updateAttack(rt, dt);
      // 一騎打ちの成り行き
      if (F.duel) {
        const D = F.duel;
        if (!D.foe.alive) this.endDuel(rt, true);
        else if (pu.hp < pu.maxHp * 0.22 || rt.t - D.t0 > 100) this.endDuel(rt, false);
        else {
          // 周りは戦い続け、敵将は挑んだ相手へ向かう
          D.foe.group.focus = pu;
        }
      }
    },

    updateAttack(rt, dt) {
      const F = rt.flags;
      const pu = rt.player.u;
      if (DM) this.updateDaimyo(rt, dt);
      if (F.step === 0 && rt.t > 3 && pu.pos.z < spawnZ - 14) this.signal(rt);
      if (F.step === 1) {
        const d = Math.hypot(pu.pos.x - 3, pu.pos.z - yoseZ);
        const carry = F.tabas.some((tb) => tb.carrier === 'player');
        // 押せる竹束（自分の側・組に付いていない・据えていない）のうち一番近い物を光らせ、ピンもそこへ
        let free = null;
        if (!DM && !carry && !works.active) {
          let bd = 45;
          for (const tb of F.tabas) {
            if (tb.team !== pu.team || tb.van || tb.carrier || tb.fixed) continue;
            const dd = Math.hypot(tb.x - pu.pos.x, tb.z - pu.pos.z);
            if (dd < bd) { bd = dd; free = tb; }
          }
        }
        F.tabaGoal = free; tabaHighlight(rt, free);
        rt.objProgress('main', works.active ? DM ? '堀を埋める組を守れ' : '堀埋めの組を守れ。自分も柴と土を入れられる' : `寄せ場まであと約 ${Math.max(0, Math.round((d - 8) / 1.8))}間${carry || DM ? '' : '・竹束を押していない'}`);
        const el = rt.t - F.stepT;
        if (d < 8 && (el > 20 || carry) && !works.active) {
          if (carry && d < 8) rt.award((t) => t.side.push('竹束を押して寄せた'), '竹束を押して寄せ場へ');
          beginSiegeWorks(rt, works);
          if (works.ready) this.breach(rt);
        }
        if (works.active && works.ready) this.breach(rt);
      } else if (F.tabaLit || F.tabaGoal) { F.tabaGoal = null; tabaHighlight(rt, null); }
      // 城の内の声：破られていない門の奥から、ときどき鬨の声と下知が聞こえる
      if (F.step >= 1 && F.step < 3 && rt.t > (F.jouT || 0)) {
        F.jouT = rt.t + 13 + Math.random() * 10;
        const g = P.gates.find((x) => x.st.alive);
        if (g && F.jouT > 20) rt.army.play('eshout', { x: g.c.x - g.n.x * 9, z: g.c.z - g.n.z * 9 }, 0.8);
      }
      if (F.step >= 2) {
        // 門の具合
        const g = P.gates.find((x) => x.st.alive);
        if (g && F.step === 2) rt.objProgress('main', `${g.name} ${Math.round(g.st.hp / g.st.maxHp * 100)}%`);
        // 門を打つ先手が尽きたら、後ろから新手（三度まで）
        if (!DM && g && rt.t > (F.reinfT || 0)) {
          const live = [...F.vans, ...F.rams].reduce((a, v) => a + v.count, 0);
          if (live < 16 && (F.reinf || 0) < 5) {
            F.reinf = (F.reinf || 0) + 1; F.reinfT = rt.t + 35;
            const ng = allyGroup(rt, { faction: facA, name: `${['二', '三', '四', '五', '六'][F.reinf - 1]}の先手`, anchor: { x: 0, z: yoseZ + 14 }, facing: Math.PI, width: 7, aggro: 7, order: 'assault', seekRange: 12 },
              [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12, o: flagA }]);
            ng.assault = (u) => route(P, u.pos, N, this.goalPt(rt));
            F.vans.push(ng);
            rt.say(lordA, `先手が減った。${ng.name}、前へ！　${g.name}を打ち続けよ`, 3.5);
          }
        }
        // 櫓の射手
        if (!DM && F.towerU.length && !F.towersDone) {
          const left = F.towerU.filter((u) => u.alive).length;
          rt.objProgress('towers', `残り ${left}/${F.towerU.length}人`);
          P.towers.forEach((t, i) => { if (t.arch && !F.towerU.some((u) => u.alive && u.tower === t)) rt.unmark('tw' + i); });
          if (!left) {
            F.towersDone = true;
            rt.objDone('towers');
            rt.award((t) => t.side.push('櫓の射手を黙らせた'), '副任務：櫓の射手を黙らせた');
            rt.say(lordA, '櫓が黙ったぞ！　門破りの者ども、今のうちに叩け！', 3.5);
            for (const gg of [...F.vans, ...F.rams]) for (const u of gg.units) u.dmg *= 1.5;
            F.ramBoost = true;
          }
        }
        // 打って出た城兵
        if (!DM && F.sallyG && !F.sallyDone && (F.sallyG.routed || F.sallyG.count === 0)) {
          F.sallyDone = true;
          rt.unmark('sally'); rt.objDone('sally');
          rt.award((t) => t.side.push('打って出た城兵を押し返した'), '副任務：打って出た城兵を押し返した');
          rt.say(lordA, 'ようやった！　城兵は二度と出てこられまい', 3);
        }
        // 組の者は足もとまで歩き、同じ梯子を一人ずつ登る。
        if (F.climbQ && F.climbLadder) for (let i = F.climbQ.length - 1; i >= 0; i--) {
          const u = F.climbQ[i], l = F.climbLadder;
          if (!u.alive || u.climb || u.siegeLadder === l) { F.climbQ.splice(i, 1); continue; }
          if (Math.hypot(u.pos.x - l.x, u.pos.z - l.z) < 2.8 && startClimb(u, l)) F.climbQ.splice(i, 1);
        }
      }
      if (F.step === 3) {
        const L = F.lordB;
        // 城将は御殿で待つ。近づけば一騎打ちを挑んでくる。待たせ過ぎれば打って出る
        if (L.alive && !F.duel && !F.duelAsked && Math.hypot(pu.pos.x - L.pos.x, pu.pos.z - L.pos.z) < 15) {
          F.duelAsked = true;
          L.announced = false;
          if (DM) {
            rt.say(lordB, '寄せ手の大将か！　相手にとって不足なし。参る！', 3.5);
            F.lordG.order = 'attack'; F.lordG.seekRange = 40; F.lordG.focus = pu;
          } else if (!duelRank(rt)) {
            // 足軽・組頭は一騎打ちを受けない。まわりの先手と組で押し包んで討つ
            rt.say(lordB, `寄せ手の雑兵どもか。${info.def.lord ? `${lordB}の首、` : 'この首、'}容易くは取らせぬぞ！`, 3.5);
            rt.after(2.5, () => rt.say(lordA, '一人で当たるな！　皆で押し包んで討て！', 3));
            F.lordG.order = 'attack'; F.lordG.seekRange = 30;
            for (const g of F.vans) if (g.count) { g.order = 'attack'; g.seekRange = 30; }
            if (rt.squad.length) for (const g of rt.squadGroups) g.order = 'attack';
          } else rt.say(lordB, `寄せ手の者よ！　我こそは${info.def.lord ? `${lordB}、` : ''}${castle}を預かる者。雑兵の手にはかからぬ。一騎打ちで勝負せよ！`, 4.5);
          if (!DM && duelRank(rt)) rt.choose('城将が一騎打ちを挑んできた', [{ label: '受けて立つ', note: '一人で城将と刃を交える（周りの兵も戦い続ける）' }, { label: '皆でかかる', note: '組と先手で押し包んで討つ' }], (i) => {
            if (i === 0) this.duel(rt, L);
            else { F.lordG.order = 'attack'; F.lordG.seekRange = 30; rt.say(lordA, '構わぬ、押し包んで討て！', 2.5); }
          }, 15);
        }
        if (L.alive && !F.duel && !F.lordOut && rt.t - F.stepT > 80) { F.lordOut = true; F.lordG.order = 'attack'; F.lordG.seekRange = 30; rt.say(lordB, 'もはやこれまで。討って出るぞ！', 3); }
        if (!L.alive) this.win(rt, F.duelWon ? '城将を一騎打ちで討ち取った' : '城将、討死');
        else if (F.hata.count === 0 && rt.t - F.stepT > 100 && !F.duel) this.win(rt, '城将は自害し、城兵は降った');
      }
      // 日暮れ
      const left = TIME_LIMIT - rt.t;
      if (left < 200 && !F.after) { F.after = true; rt.world.setTime('after'); }
      if (left < 90 && !F.dusk) { F.dusk = true; rt.world.setTime('dusk'); rt.say(lordA, DM ? '殿、日が傾いてまいりました。日暮れまでに落とさねば' : '日が傾いてきた。急げ、日暮れまでに城を落とすのじゃ！', 3.5); }
      if (left <= 0) {
        if (DM) this.lose(rt, '城は落ちず', '日が暮れ、兵を退いた', '殿、今日はここまでにござる。兵を退きましょう');
        else if (info.days != null && info.days < 30) this.lose(rt, '兵糧が尽きる', '城は落ちず、攻め手は兵を退いた', '……兵糧が続かぬ。これまでじゃ。兵を退け');
        else this.lose(rt, '城は落ちず', '日が暮れ、攻め手は兵を退いた', '……日が暮れる。今日はここまでじゃ。兵を退け');
      }
    },

    updateDefend(rt, dt) {
      const F = rt.flags;
      const pu = rt.player.u;
      if (F.step === 0) {
        const g0 = P.gates[defReg - 1];
        if (Math.hypot(pu.pos.x - (g0.c.x - g0.n.x * 5), pu.pos.z - (g0.c.z - g0.n.z * 5)) < 4 && !F.posted) { F.posted = true; rt.objDone('post'); }
        return;
      }
      // 梯子：着いた組が梯子を立て、しばらくして登ってくる
      for (const l of F.ladders) {
        const g = l.team;
        if (!g) continue;
        if (!g.count || g.routed) { if (l.mesh) this.dropLadder(rt, l, false); l.team = null; continue; }
        if (l.arriveT != null && !l.placed && rt.t - l.arriveT > 3) this.raiseLadder(rt, l);
        if (l.placed && rt.t > l.climbT) {
          const u = g.units.find((x) => x.alive && !x.inside && !x.climb);
          if (u && l.climbed < 4 && l.run && Math.hypot(u.pos.x - l.run.x, u.pos.z - l.run.z) < 3) startClimb(u, l.run);
          l.climbT = rt.t + 6.5;
        }
      }
      // 寄せ手の勢い
      const el = rt.t - F.holdT0;
      const left = HOLD_T - el;
      rt.objProgress('main', `寄せ手の勢い ${Math.max(0, Math.round(F.siege))}・日暮れまで ${Math.max(0, Math.ceil(left / 60))}分`);
      if (F.bossU && !F.bossDead && !F.bossU.alive) { F.bossDead = true; F.siege -= 25; rt.banner('侍大将を討ち取った', '寄せ手が浮き足立つ'); }
      if (F.gun && !F.gunDone && (F.gun.routed || F.gun.count <= 2)) {
        F.gunDone = true; F.siege -= 15;
        rt.unmark('sallyT');
        if (F.sallyOn) { rt.objDone('sally'); rt.award((t) => t.side.push('打って出て竹束の射手を崩した'), '副任務：打って出て射手を崩した'); rt.say(jodai, '見事じゃ！　木戸へ戻れ、閉じるぞ！', 3.5); }
      }
      for (const r of F.rams) if (!r.doneSaid && (r.routed || r.count === 0)) { r.doneSaid = true; F.siege -= 8; rt.bark('門破りの組を追い払った！'); }
      // 打って出た後：自分が戻ったら（または時が過ぎたら）木戸を閉じる
      if (F.sallyOn && !P.port.st.alive) {
        const inside = P.regionOf(pu.pos.x, pu.pos.z) >= defReg;
        if (!inside) F.wentOut = true;
        if (inside && ((F.gunDone && F.wentOut) || rt.t - F.sallyT > 110)) this.closePort(rt);
        // 打って出た先で侍大将に近づけば、一騎打ち
        if (F.bossU && F.bossU.alive && !F.duel && !F.duelAsked && Math.hypot(pu.pos.x - F.bossU.pos.x, pu.pos.z - F.bossU.pos.z) < 14) {
          F.duelAsked = true;
          const bu = F.bossU;
          // 侍大将だけを一人の組にする
          const bg = atkGroup(rt, { name: '侍大将', anchor: { x: bu.pos.x, z: bu.pos.z }, facing: Math.PI, noRout: true, order: 'hold', aggro: 3 }, []);
          F.boss.units = F.boss.units.filter((x) => x !== bu); bu.group = bg; bg.units.push(bu); bg.initial = 1;
          bu.announced = false;
          if (!duelRank(rt)) { rt.say(bu.name, '城方の雑兵か。討ち取ってくれる！', 3); bg.order = 'attack'; bg.seekRange = 30; }
          else rt.say(bu.name, '城方の者、よくぞ出てきた！　一騎打ちで勝負いたせ！', 4);
          if (duelRank(rt)) rt.choose('侍大将が一騎打ちを挑んできた', [{ label: '受けて立つ', note: '一人で侍大将と刃を交える' }, { label: '皆でかかる', note: '組で押し包む' }], (i) => { if (i === 0) this.duel(rt, bu); else { bg.order = 'attack'; bg.seekRange = 30; } }, 15);
        }
      }
      // 門が破られた
      const inside = rt.army.units.filter((u) => u.alive && u.team === A && P.regionOf(u.pos.x, u.pos.z) === N).length;
      if (!P.gates[N - 1].st.alive || inside >= 16) { this.lose(rt, `${castle}、落城`, '本丸に敵がなだれ込んだ', '……無念。城を枕に討死じゃ。落ちよ、落ち延びよ'); return; }
      // 勝ち：勢いが尽きるか、日暮れまで持ちこたえる
      if ((F.siege <= 0 && el > 160) || left <= 0) this.winDefend(rt, F.siege <= 0 ? '寄せ手は勢いを失い、兵を退いた' : '日が暮れ、寄せ手は兵を退いた');
      if (left < 120 && !F.after) { F.after = true; rt.world.setTime('after'); }
      if (left < 45 && !F.dusk) { F.dusk = true; rt.world.setTime('dusk'); rt.say(jodai, 'もう少しで日が暮れる。持ちこたえよ！', 3); }
    },
    raiseLadder(rt, l) {
      const W = rt.world;
      const reach = P.type === 'hira' ? 4.8 : 1.7;
      const foot = { x: l.x + l.n.x * reach, z: l.z + l.n.z * reach };
      const top = { x: l.x + l.n.x * 0.35, z: l.z + l.n.z * 0.35 };
      const fy = W.heightAt(foot.x, foot.z), ty = Math.max(W.heightAt(l.x - l.n.x * 0.5, l.z - l.n.z * 0.5) + 2.6, fy + 2.4);
      l.mesh = ladderMesh({ x: foot.x, y: fy, z: foot.z }, { x: top.x, y: ty, z: top.z }, P.type === 'hira');
      rt.scene.add(l.mesh);
      l.placed = true; l.climbT = rt.t + 3;
      this.registerLadder(rt, l, foot, ty);
      rt.army.play('knock', foot, 1.2);
      rt.marker('lad' + F_idx(rt, l), { x: l.x, z: l.z }, '梯子（長押しで突き落とす）', { red: true, h: 3.2 });
      rt.bark('梯子が掛かった！　突き落とせ！', true);
    },
    dropLadder(rt, l, pushed) {
      const F = rt.flags;
      if (l.run) { removeLadder(l.run, rt.army); l.run = null; }
      if (l.mesh) { rt.scene.remove(l.mesh); l.mesh = null; }
      rt.unmark('lad' + F_idx(rt, l));
      l.placed = false;
      if (pushed) {
        F.siege -= 5;
        // 登りかけていた者が落ちる
        const g = l.team;
        const u = g && g.units.find((x) => x.alive && !x.inside);
        if (u) rt.army.damage(u, 60, rt.player.u);
        rt.army.play('cry', { x: l.x, z: l.z }, 1);
        rt.award((t) => { t.c.point = (t.c.point || 0) + 1; }, '梯子を突き落とした');
        l.arriveT = rt.t + 14;   // 立て直すまで
      }
    },
    winDefend(rt, how) {
      const F = rt.flags;
      if (F.ending) return;
      F.ending = true;
      if (F.duel) this.endDuel(rt, false);
      rt.objDone('main');
      rt.tracker.main = true;
      rt.award((t) => { t.main = true; }, `${castle}を守り抜いた`);
      if (F.sallyOn && !F.gunDone) rt.objFail('sally');
      for (const g of rt.army.groups || []) if (g.team === A && g.units) { g.noRout = false; g.morale = 0; }
      rt.banner(`${castle}、守り抜く`, how);
      rt.say(jodai, `勝鬨じゃ！　${nm(rt)}、ようやってくれた`, 4);
      sfx('horagai', 0.9);
      rt.player.u.invuln = true;
      rt.finish({}, 9);
    },

    // ---------------- E で使う物（その時いる所で変える） ----------------
    acts(rt) {
      const F = rt.flags;
      const pu = rt.player.u;
      const r = P.regionOf(pu.pos.x, pu.pos.z);
      const want = [];
      if (works && !DM) siegeWorkEntries(works, want);
      // 竹束（taketaba.js の共通の部品）
      const mine = F.tabas.find((tb) => tb.carrier === 'player');
      if (!DM) want.push(...tbWantEntries(rt, { allowPush: !defend || F.sallyOn, team: 0 }));
      for (const g of P.gates) {
        if (!g.st.alive) continue;
        if (!DM && !defend && r === g.i && F.step >= 2) {
          want.push(['ram' + g.i, { x: g.c.x + g.n.x * 1.2, z: g.c.z + g.n.z * 1.2 }, `掛矢で${g.name}を打つ`, () => {
            if (!g.st.alive) return;
            if (mine) mine.carrier = null;
            F.hammerHitT = rt.t; F.hammerHeading = Math.atan2(-g.n.x, -g.n.z);
            rt.army.damage(g.st, F.ramBoost ? 60 : 42, pu);
            rt.army.play('knock', g.c, 1.2);
            rt.game.hitstop = 0.05;
            F.rams_ = (F.rams_ || 0) + 1;
            if (F.rams_ === 1) rt.bark('どおん！　門がきしむ。続けて打て');
          }, { r: 3.4, hold: 0.7 }]);
        }
        if (!DM && !defend && r === g.i + 1) {
          want.push(['bar' + g.i, { x: g.c.x - g.n.x * 1.3, z: g.c.z - g.n.z * 1.3 }, `閂を外して${g.name}を開ける`, () => {
            if (!g.st.alive) return;
            // siege_gate.js の「内から閂を外す」＝壊すのではなく開ける。army.chokes は使わず、
            // 今までどおり struct.alive を落として口を通れるようにする（二重の口の仕組みを持たない）
            F.barOpen = true;
            g.st.openGentle = true;
            g.st.hp = 0; g.st.alive = false;
            rt.army.structFall(g.st);
            if (rt.army.hooks && rt.army.hooks.onStructDestroyed) rt.army.hooks.onStructDestroyed(g.st);
          }, { r: 2.8, hold: 2.4 }]);
        }
        if (defend && r === g.i + 1 && F.step >= 1) {
          want.push(['stone' + g.i, { x: g.c.x - g.n.x * 1.4, z: g.c.z - g.n.z * 1.4 }, (F.stoneCd || 0) > rt.t ? '石落とし（次の石を運んでいる）' : '石落としで門前の敵を打つ', () => {
            if ((F.stoneCd || 0) > rt.t) return;
            F.stoneCd = rt.t + 5;
            // 石は門の真下の数人にしか当たらない
            const hit = rt.army.units.filter((u) => {
              if (!u.alive || u.team !== A) return false;
              const out = (u.pos.x - g.c.x) * g.n.x + (u.pos.z - g.c.z) * g.n.z;
              const lat = Math.abs((u.pos.x - g.c.x) * g.n.z - (u.pos.z - g.c.z) * g.n.x);
              return out > 0 && out < 4 && lat < g.w / 2 + 1.5;
            }).sort(() => Math.random() - 0.5).slice(0, 3);
            for (const u of hit) rt.army.damage(u, 34 + Math.random() * 20, pu);
            const n = hit.length;
            rt.army.play('knock', g.c, 1.6);
            rt.army.spark(g.c.x + g.n.x * 2, rt.world.heightAt(g.c.x, g.c.z) + 0.6, g.c.z + g.n.z * 2, 12);
            if (n) rt.bark(`石を落とした！（${n}人に当たる）`);
          }, { r: 3.0, hold: 0.8 }]);
        }
      }
      // 梯子（攻める戦：自分で掛けて登る）
      if (!DM && !defend && F.step >= 2 && F.ladders) F.ladders.forEach((l, i) => {
        if (r !== l.from || !P.gates[l.reg - 1].st.alive) return;
        const reach = P.type === 'hira' ? 4.8 : 1.8;
        const foot = { x: l.x + l.n.x * reach, z: l.z + l.n.z * reach };
        if (!l.placed) want.push(['lad' + i, foot, '梯子を掛ける', () => this.playerLadder(rt, l), { r: 2.8, hold: 1.4 }]);
        else if (l.run && l.run.placed) want.push(['lad' + i, foot, '梯子を登って塀を越える', () => this.climb(rt, l), { r: 2.8, hold: 1.0 }]);
      });
      // 梯子（守る戦：掛けられた梯子を突き落とす）
      if (defend && F.ladders) F.ladders.forEach((l, i) => {
        if (!l.placed || r !== l.reg) return;
        want.push(['push' + i, { x: l.x - l.n.x * 1.4, z: l.z - l.n.z * 1.4 }, '梯子を突き落とす', () => this.dropLadder(rt, l, true), { r: 3.0, hold: 0.6 }]);
      });
      const key = want.map((w) => w[0] + w[2]).join('|');
      if (key === F.actKey) return;
      F.actKey = key;
      for (const id of F.actIds || []) rt.uninteract(id);
      F.actIds = want.map((w) => w[0]);
      for (const [id, pos, label, fn, o] of want) rt.addInteract(id, pos, label, fn, o);
    },
    playerLadder(rt, l) {
      const F = rt.flags, W = rt.world;
      const mine = F.tabas.find((tb) => tb.carrier === 'player');
      if (mine) mine.carrier = null;
      const reach = P.type === 'hira' ? 4.8 : 1.7;
      const foot = { x: l.x + l.n.x * reach, z: l.z + l.n.z * reach };
      const fy = W.heightAt(foot.x, foot.z), ty = Math.max(W.heightAt(l.x - l.n.x * 0.5, l.z - l.n.z * 0.5) + 2.6, fy + 2.4);
      l.mesh = ladderMesh({ x: foot.x, y: fy, z: foot.z }, { x: l.x + l.n.x * 0.35, y: ty, z: l.z + l.n.z * 0.35 }, P.type === 'hira');
      rt.scene.add(l.mesh);
      l.placed = true;
      this.registerLadder(rt, l, foot, ty);
      rt.army.play('knock', foot, 1.2);
      rt.bark('梯子を掛けた。長押しで登れ');
    },
    registerLadder(rt, l, foot, topY) {
      if (l.run) removeLadder(l.run, rt.army);
      const x = l.x - l.n.x * 2.2, z = l.z - l.n.z * 2.2;
      const fy = rt.world.heightAt(foot.x, foot.z);
      if (!l.mesh.userData.wheeled) l.mesh.geometry.translate(-foot.x, -fy, -foot.z);
      l.mesh.position.set(foot.x, fy, foot.z);
      l.raiseAxis = new THREE.Vector3(-l.n.z, 0, l.n.x);
      l.raiseAt = rt.t;
      if (!l.mesh.userData.wheeled) l.mesh.quaternion.setFromAxisAngle(l.raiseAxis, SETTINGS.reduceMotion ? 0 : -1.25);
      l.run = placeLadder(rt.world, { foot, topY, topX: l.x + l.n.x * 0.35, topZ: l.z + l.n.z * 0.35, team: A,
        landing: { x, z, y: rt.world.heightAt(x, z) }, name: '塀を越える梯子',
        onLand: (u) => {
          u.siegeLadder = l.run;
          if (defend) u.inside = true;
          if (u.isPlayer) {
            const F = rt.flags, g = P.gates[l.reg - 1];
            F.climbTo = { x, z }; F.climbQ = rt.squad.filter((o) => o.alive && o.siegeLadder !== l.run);
            F.climbLadder = l.run;
            rt.banner('塀を越えた', `内から${g.name}の閂を外せ`);
            rt.marker('bar', { x: g.c.x - g.n.x * 1.3, z: g.c.z - g.n.z * 1.3 }, `${g.name}の閂`, { h: 3 });
          } else if (defend && l.team) {
            const g = l.team; l.climbed++;
            const ig = atkGroup(rt, { name: '乗り込んだ敵', anchor: { x, z }, facing: 0, order: 'attack', seekRange: 30, aggro: 12 }, []);
            g.units = g.units.filter((o) => o !== u); u.group = ig; ig.units.push(u); ig.initial = 1;
            rt.army.play('eshout', u.pos, 1.2);
            if (rt.t - (rt.flags.climbSaid ?? -99) > 12) { rt.flags.climbSaid = rt.t; rt.bark('敵が塀を乗り越えてきた！', true); }
          }
        } });
      l.run.placed = !!SETTINGS.reduceMotion || !!l.mesh.userData.wheeled;
    },
    climb(rt, l) {
      const pu = rt.player.u;
      if (!l.run || pu.climb || rt.player.mounted) return;
      rt.player.vel.x = 0; rt.player.vel.z = 0;
      if (startClimb(pu, l.run)) sfx('wood', 0.8);
    },

    onStructDestroyed(rt, s) {
      const F = rt.flags;
      if (s.gate === undefined) return;
      const g = P.gates.find((x) => x.st === s);
      if (!g) return;
      if (s.openGentle) { s.mesh.visible = true; g.part.open(); }
      else { g.part.fall(); rt.scene.add(stumps(rt.world, g.seg)); }
      F.gatesDown++;
      // 破れた門の口は、誰でも歩いて通れるように：門の口にかかる塀・柵の当たり（見えない線）があれば外す
      {
        const hw = (g.w || 4) / 2 + 0.3;
        for (const w of F.walls || []) {
          if (!w.alive || !w.seg) continue;
          const [ax, az, bx, bz] = w.seg, dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
          const t = Math.max(0, Math.min(1, ((g.c.x - ax) * dx + (g.c.z - az) * dz) / l2));
          if (Math.hypot(ax + dx * t - g.c.x, az + dz * t - g.c.z) < hw * 0.6) w.alive = false;
        }
      }
      // 先の門の守りを本物の兵に替える（寄せ手の目の前の曲輪から）
      if (!defend) for (let k = 0; k <= P.gates.indexOf(g) + 3; k++) this.garrisonAt(rt, k);
      sfx('wood', 1.2);
      rt.army.play('eshout', g.c, 1.5);
      rt.unmark('bar');
      const last = g.i + 1 === N;
      // 門が破れても追い出さず、口の内で槍衾を保つ。次の曲輪への退きは城方の頭が決める。
      const gin = { x: g.c.x - g.n.x * 5, z: g.c.z - g.n.z * 5 };
      for (const gg of F.garrison[P.gates.indexOf(g)] || []) {
        gg.noRout = defend; gg.breachT = rt.t;
        if (F.shooters.includes(gg)) { gg.aggro = Math.max(gg.aggro || 0, 45); gg.order = 'hold'; continue; }
        if (gg.castleReserve) continue;
        if (DM) { gg.order = 'attack'; gg.aggro = 14; gg.seekRange = 30; continue; }   // 大名の城攻め：門が破れたら、内の槍組がまとまって押し返しに来る
        gg.order = 'hold'; gg.formation = 'yari'; gg.aggro = 6; gg.anchor = { ...gin };
      }
      if (defend) {
        F.siege += 20;
        showGateBreak(rt, `${g.name}が破れた`, last ? '本丸に敵が入った' : '押し入る敵を討て');
        rt.say(jodai, last ? '本丸の門が破られた……！' : '門が破られた！　押し入る敵を討ち取れ！', 3.5);
        return;
      }
      if (F.barOpen) {
        F.barOpen = false; F.ladderDone = true;
        rt.objDone('ladder');
        rt.award((t) => { t.special = { label: '内から門を開けた', pts: 25 }; }, `${g.name}を内から開けた`);
        rt.say(lordA, `でかした！　${g.name}が内から開いたぞ！　押し込め！`, 3.5);
      } else rt.award((t) => { t.c.point++; }, `${g.name}を破った`);
      if (s.openGentle) rt.banner(`${g.name}が開いた`, '城へ押し込め');
      else showGateBreak(rt, `${g.name}が破れた`, '城へ押し込め');
      const next = P.gates.find((x) => x.st.alive);
      // 既にいる先手が、門の破れる瞬間から城内へ押し込む。兵は増やさない。
      const pushThrough = (gg) => {
        if (!gg.count || gg.routed) return;
        gg.gateWait = false; gg.order = 'assault'; gg.aggro = 16; gg.seekRange = 30;
        for (const u of gg.units) if (u.alive && !u.climb) { u.target = null; u.atk = null; u.aiT = 0; }
      };
      for (const gg of F.vans) pushThrough(gg);
      for (const gg of F.rams) pushThrough(gg);
      if (next) {
        rt.say(lordA, DM ? `${g.name}、破れましたぞ！　次は${next.name}にござる` : P.regs[g.i + 1].name.includes('枡形') ? `枡形じゃ！　止まるな、${next.name}を破れ！` : `押し込め！　次は${next.name}じゃ！`, 3.5);
        rt.obj('main', `${STAGE(1)}${DM ? next.name.replace(/（[^）]*）/, '') : next.name}を破れ`, 'main');
        this.markGate(rt);
      } else {
        this.honmaru(rt);
      }
    },
    onStructHit(rt, s) {
      const F = rt.flags;
      if (s.gate === undefined) return;
      // 打たれるたびに門が揺れる（扉が内へ少したわんで戻る）
      if (!SETTINGS.reduceMotion && s.mesh && !s.shakeT) {
        const g = P.gates.find((x) => x.st === s);
        s.shakeT = 1;
        const m = s.mesh, nx = g ? g.n.x : 0, nz = g ? g.n.z : 1;
        m.position.x -= nx * 0.08; m.position.z -= nz * 0.08;
        rt.after(0.12, () => { m.position.x += nx * 0.08; m.position.z += nz * 0.08; s.shakeT = 0; });
      }
      const pct = Math.round(s.hp / s.maxHp * 100);
      const said = (F.gateSaid = F.gateSaid || {})[s.name] = F.gateSaid[s.name] || [];
      const next = [75, 50, 25].find((q) => pct <= q && !said.includes(q));
      if (next) {
        said.push(next);
        rt.bark(`${s.name}がきしんでいる（残り ${pct}%）`, defend);
        if (next === 25) rt.say(defend ? jodai : '門破りの頭', defend ? '門がもたぬ！　石を落とせ！' : 'もう一息じゃ！　閂が折れるぞ！', 2.5);
      }
    },
    onKill(rt, v, k) {
      const F = rt.flags;
      if (v.team === 1) F.ek++; else F.ak++;
      if (defend && v.team === A) F.siege -= 0.4;
      if (v === F.lordB) {
        if (F.duel && F.duel.foe === v) F.duelWon = true;
        if (k && k.isPlayer) rt.award((t) => { t.c.point++; }, '城将を討ち取った');
        rt.say('足軽', '城将、討ち取ったり！', 3);
      }
    },
    onRout(rt, g) {
      const F = rt.flags;
      if (g === F.sallyG) rt.say('足軽', '打って出た城兵が逃げ戻っていくぞ！', 2.5);
    },
  };
  // 城の中の井戸・蔵などの前に、梯子段と雁木（塀の内に上る石段）を置く
  function sumiG(B, W, P) {
    for (const l of P.ladders) {
      const x = l.x - l.n.x * 1.6, z = l.z - l.n.z * 1.6;
      const face = Math.atan2(l.n.x, l.n.z);
      for (let s = 0; s < 3; s++) { const d = 0.9 + s * 0.45; box(B.stone, 0x8a857a, l.x - l.n.x * d, W.heightAt(x, z) + 0.15 + (2 - s) * 0.22, l.z - l.n.z * d, 3.2, 0.3 + (2 - s) * 0.44, 0.45, face); }
    }
  }
  function F_idx(rt, l) { return rt.flags.ladders.indexOf(l); }
  // 任務札の頭に、城攻めの三段（竹束→門→本丸）のどこにいるかを出す
  function STAGE(k) { if (DM) return '';   /* 12/31 K1843：右上の一行が段の並びで埋まり「三の丸 大手…」で切れて、何をするか読めなかった */ return [DM ? '寄せ場' : '竹束', '門', '本丸'].map((w, i) => (i === k ? `【${w}】` : w)).join('›') + '　'; }
  // 足軽（組を持たない身分）か。信長で出陣・侍大将の試しは組を持つ
  function lowRank(rt) { return !rt.G.lord && !(rt.G.trialStep >= 3) && !(RANKS[rt.G.rank] || RANKS[0]).squad; }
  // 一騎打ちを受けられる身分か（侍大将から。足軽や組頭は組で囲んで討つ）
  function duelRank(rt) { return !!rt.G.lord || rt.G.trialStep >= 3; }
  // 両軍の総勢（地図の上の兵の数）。討たれた兵一人を、まわりの大勢の損害に見立てる
  def.force = (rt) => {
    const F = rt.flags;
    if (defend) {
      const a = Math.max(0, F.b0 - (F.ak || 0) * (F.b0 / 150));
      const b = Math.max(0, F.a0 - (F.ek || 0) * (F.a0 / 400) - (F.ending && rt.tracker.main ? F.a0 * 0.2 : 0));
      return { a, a0: F.b0, b, b0: F.a0 };
    }
    const b = Math.max(0, F.b0 - (F.ek || 0) * (F.b0 / 140) - (F.ending && rt.tracker.main ? F.b0 * 0.3 : 0));
    return { a: F.a0 - (F.ak || 0) * (F.a0 / 600), a0: F.a0, b, b0: F.b0 };
  };
  def.sides = defend
    ? { a: { name: `${clanB}方 ${castle}`, mon: monB }, b: { name: `${clanA}軍`, mon: monA } }
    : { a: { name: `${clanA}軍`, mon: monA }, b: { name: `${clanB}方 ${castle}`, mon: monB } };
  def.date = (rt) => {
    const w = rt.world;
    const time = { day: '昼', storm: '昼', after: '昼下がり', dusk: '夕暮れ' }[w.timeKey] || '昼';
    return `${info.date}　${season}・${w.rainLevel > 0.5 ? '雨' : '晴'}・${time}`;
  };
  def.history = `${castle}（${info.prov}国）は、この地図では${TN}として描いています。${gr.grand ? '名のある大きな城として、' : ''}石高に合わせて曲輪の数と大きさを変えた型紙の城で、実際の縄張りとは異なります。地図の戦は戦功・昇進には数えません。`;
  def.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? (defend ? '寄せ手が来るまで待つ' : '合図まで待つ') : '');
  def.skip = (rt) => (defend ? def.signalDefend(rt) : def.signal(rt));
  def.botBrain = (b, inp, h) => (defend ? botDefend(b, inp, h, P, def) : botAttack(b, inp, h, P, def));
  return def;
}

// ---------------- bot の遊び方 ----------------
// 動けなくなったか（五秒で一歩も進まない）
function botStuck(b, u) {
  const s = b.botSt || (b.botSt = { x: u.pos.x, z: u.pos.z, t: b.t });
  if (Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1) { s.x = u.pos.x; s.z = u.pos.z; s.t = b.t; return false; }
  if (b.t - s.t > 5) { s.t = b.t; return true; }
  return false;
}
// 行けない敵はしばらく相手にしない
const botIgnored = (b, o) => b.botIgn && b.botIgn.t > b.t && b.botIgn.u === o;
// 近くの（同じ曲輪の）敵を突く
function fight(b, inp, e) {
  if (botStuck(b, b.player.u)) b.botIgn = { u: e, t: b.t + 12 };
  const p = b.player, u = p.u;
  const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
  p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
  if (d > 2.4) inp.k.add('KeyW');
  if (d < 3.2 && Math.random() < 0.5) inp.leftPressed = true;
  inp.guardHold = (b.army.threats || []).length > 0 && Math.random() < 0.5;
}
function botAttack(b, inp, { goTo }, P, def) {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  if (b.choice) { inp.e.add(F.botNoDuel ? 'Digit2' : 'Digit1'); return; }
  const cmd = (id) => { if (!(b.botCmdT > b.t)) { inp.quickCmd = id; b.botCmdT = b.t + 2.5; } };
  if (b.botSelBow) { b.botSelBow = false; p.selGroup = 'all'; p.lock = null; }
  const r = P.regionOf(u.pos.x, u.pos.z);
  const hold = (x, z) => { goTo(p, inp, x, z, 1.5); };
  const via = (goal, q) => { let t = route(P, u.pos, goal, q); if (t.isStruct) t = { x: (t.seg[0] + t.seg[2]) / 2, z: (t.seg[1] + t.seg[3]) / 2 }; return t; };
  // 一騎打ち
  if (F.duel) {
    const e = F.duel.foe;
    if (u.hp < u.maxHp * 0.35 && Math.random() < 0.6) { inp.guardHold = true; p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); return; }
    fight(b, inp, e); return;
  }
  // 竹束を押して寄せ場へ
  if (F.step <= 1) {
    if (F.k43) { const e = b.army.nearestEnemy(u, 9, (o) => !o.tower && !o.fleeing && P.regionOf(o.pos.x, o.pos.z) === 0); if (e) fight(b, inp, e); else goTo(p, inp, 3, F.P.front + (P.type === 'hira' ? 24 : 20), 2); return; }
    const mine = F.tabas.find((tb) => tb.carrier === 'player');
    // 指の端末では戦の丸は突く・守るだけで、竹束を押す手が無い。押せないまま竹束の前で止まらず、寄せ場へ歩く（寄せ場に二十秒いれば進む。11/9 関所で900秒止まった）
    if (!mine && !F.botNoTaba) {
      const tb = F.tabas.filter((x) => x.team === 0 && !x.van && !x.carrier).sort((a1, a2) => Math.hypot(a1.x - u.pos.x, a1.z - u.pos.z) - Math.hypot(a2.x - u.pos.x, a2.z - u.pos.z))[0];
      if (tb && Math.hypot(tb.x - u.pos.x, tb.z - u.pos.z) > 1.8) { goTo(p, inp, tb.x, tb.z + 1.2, 1.0); return; }
      if (tb) { inp.e.add('KeyE'); inp.k.add('KeyE'); F.botTabaT ??= b.t; if (b.t - F.botTabaT > 6) F.botNoTaba = true; return; }
    }
    if (F.step === 1 || (F.botNoTaba && !mine)) { if (b.squad.length && !b.squadGroups.every((g) => g.formation === 'loose')) cmd('form'); goTo(p, inp, 3, F.P.front + (P.type === 'hira' ? 24 : 20), 2); }
    return;
  }
  // 寄せ場に着いたら竹束を据える（押したまま門へは行かない）
  if (F.tabas.some((tb) => tb.carrier === 'player')) { inp.e.add('KeyE'); inp.k.add('KeyE'); return; }
  // 弓組に櫓の射手を狙わせる
  const bowG = b.squadGroups.find((g) => g.kind === 'bow' && g.count);
  if (bowG && !F.towersDone && F.towerU.length && !(bowG.focus && bowG.focus.alive) && !(b.botCmdT > b.t)) {
    const tw = F.towerU.filter((o) => o.alive).sort((a1, a2) => Math.hypot(a1.pos.x - u.pos.x, a1.pos.z - u.pos.z) - Math.hypot(a2.pos.x - u.pos.x, a2.pos.z - u.pos.z))[0];
    if (tw && Math.hypot(tw.pos.x - u.pos.x, tw.pos.z - u.pos.z) < 40) { p.selGroup = 'bow'; p.lock = tw; inp.quickCmd = 'focus'; b.botCmdT = b.t + 2.5; b.botSelBow = true; return; }
  }
  // 深手なら下がって息を整える
  if (u.hp < u.maxHp * 0.5) F.botRest = true;
  if (F.botRest && u.hp > u.maxHp * 0.9) F.botRest = false;
  if (F.botRest) {
    // 城の外、竹束の陰まで下がる
    const t = r > 0 ? route(P, u.pos, 0, { x: 0, z: P.front + 28 }) : { x: 0, z: P.front + 28 };
    if (t.isStruct) hold(u.pos.x, u.pos.z + 3); else hold(t.x, t.z);
    return;
  }
  // 大名：打って出た城兵が味方のそばまで来たら当たりに行く（一人で二十人へ駆け寄らない）
  if (F.k43 && r <= 1 && F.step < 3 && F.sallyG && F.sallyG.count) { const s = b.army.nearestEnemy(u, 22, (o) => o.group === F.sallyG && !o.fleeing && !botIgnored(b, o) && P.regionOf(o.pos.x, o.pos.z) === 0); if (s) { if (r > 0) { const t = via(0, s.pos); hold(t.x, t.z); } else if (Math.hypot(s.pos.x - u.pos.x, s.pos.z - u.pos.z) > 8) goTo(p, inp, s.pos.x, s.pos.z, 1.5); else fight(b, inp, s); return; } }
  const e = b.army.nearestEnemy(u, 13, (o) => !o.tower && !(F.k43 && (Math.abs(o.pos.y - u.pos.y) > 2 || /櫓/.test(o.group?.name || ''))) && !o.fleeing && !botIgnored(b, o) && P.regionOf(o.pos.x, o.pos.z) === r && !(P.regs[r].obst || []).some((R) => !R.soft && !R.door && inR(R, o.pos.x, o.pos.z)));
  if (e) {
    // 間に塀（枡形・本丸の堀）があれば回り込んでから
    const w = avoid(P.regs[r], u.pos, e.pos);
    if (w !== e.pos && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 3) { hold(w.x, w.z); return; }
    fight(b, inp, e);
    if (b.squad.length && b.squadGroups[0].order !== 'attack') cmd('attack');
    return;
  }
  inp.guardHold = false;
  if (b.squad.length && b.squadGroups[0].order === 'attack') cmd('follow');
  // 城将へ
  if (F.step >= 3) { const L = F.lordB; const q = L.alive ? { x: L.pos.x, z: L.pos.z } : P.court; const t = via(P.N, q); hold(t.x, t.z); return; }
  const g = P.gates.find((x) => x.st.alive);
  if (!g) return;
  // 一度は梯子で塀を越えてみる（F.botLadder）。越えたら閂を外す
  if (F.k43) {   // 大名：門の前まで出て先手を続かせ、門は門破りの組に任せる
    const t = r < g.i ? via(g.i, g.app) : avoid(P.regs[r], u.pos, { x: g.c.x + g.n.x * 9, z: g.c.z + g.n.z * 9 }); hold(t.x, t.z); return;
  }
  if (F.botLadder === undefined) F.botLadder = Math.random() < 0.5;
  // 梯子は、門が弱って城兵が門に気を取られてから、深手のない時に（先走って一人で斬り込まない）
  if (F.botLadder && F.ladders && !F.ladderDone && (F.climbTo || (g.st.hp < g.st.maxHp * 0.5 && u.hp > u.maxHp * 0.9 && b.squad.filter((x) => x.alive).length >= 8))) {
    const l = F.ladders.find((x) => x.reg === g.i + 1);
    if (l && r === g.i + 1) {
      const q = { x: g.c.x - g.n.x * 1.3, z: g.c.z - g.n.z * 1.3 };
      const t = avoid(P.regs[r], u.pos, q);
      if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1.4) hold(t.x, t.z); else inp.k.add('KeyE');
      return;
    }
    if (l && r === l.from) {
      const reach = P.type === 'hira' ? 4.8 : 1.8;
      const foot = { x: l.x + l.n.x * reach, z: l.z + l.n.z * reach };
      const t = avoid(P.regs[r], u.pos, foot);
      if (Math.hypot(foot.x - u.pos.x, foot.z - u.pos.z) > 2.0) hold(t.x, t.z); else inp.k.add('KeyE');
      return;
    }
  }
  // 門の前へ行き、掛矢で打つ
  if (r < g.i) { const t = via(g.i, g.app); hold(t.x, t.z); return; }
  if (r === g.i) {
    const q = { x: g.c.x + g.n.x * 1.6, z: g.c.z + g.n.z * 1.6 };
    const out = (u.pos.x - g.c.x) * g.n.x + (u.pos.z - g.c.z) * g.n.z;
    const lat = Math.abs((u.pos.x - g.c.x) * g.n.z - (u.pos.z - g.c.z) * g.n.x);
    if (!(lat < g.w / 2 + 1 && out > 0 && out < g.appD + 1.5)) { const t = avoid(P.regs[r], u.pos, g.app); hold(t.x, t.z); return; }
    if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1.2) hold(q.x, q.z);
    if (Math.hypot(u.pos.x - g.c.x - g.n.x * 1.2, u.pos.z - g.c.z - g.n.z * 1.2) < 3.2) inp.k.add('KeyE');
  }
}
function botDefend(b, inp, { goTo }, P, def) {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  if (b.choice) { inp.e.add('Digit1'); return; }
  const r = P.regionOf(u.pos.x, u.pos.z);
  const defReg = P.regs[1].name === '枡形' ? 2 : 1;
  const g0 = P.gates[defReg - 1];
  const post = { x: g0.c.x - g0.n.x * 5, z: g0.c.z - g0.n.z * 5 };
  const hold = (x, z, rr = 1.5) => goTo(p, inp, x, z, rr);
  if (F.duel) { fight(b, inp, F.duel.foe); return; }
  if (u.hp < u.maxHp * 0.35) F.botRest = true;
  if (F.botRest && u.hp > u.maxHp * 0.8) F.botRest = false;
  // 打って出た時：木戸から出て鉄砲組へ。済んだら戻る
  if (F.sallyOn && !P.port.st.alive) {
    const pg = P.port;
    const outside = r < defReg;
    const target = !F.gunDone && !F.botRest && F.gun.count ? F.gun.center() : null;
    if (target) {
      if (!outside) { const t = avoid(P.regs[r], u.pos, { x: pg.c.x - pg.n.x * 2, z: pg.c.z - pg.n.z * 2 }); if (Math.hypot(u.pos.x - pg.c.x, u.pos.z - pg.c.z) < 3) hold(pg.c.x + pg.n.x * 5, pg.c.z + pg.n.z * 5); else hold(t.x, t.z); return; }
      const e = b.army.nearestEnemy(u, 10, (o) => !o.fleeing && P.regionOf(o.pos.x, o.pos.z) === 0);
      if (e) { fight(b, inp, e); return; }
      hold(target.x, target.z, 2); return;
    }
    if (outside) {
      const q = { x: pg.c.x + pg.n.x * 3, z: pg.c.z + pg.n.z * 3 };
      if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 2) hold(pg.c.x - pg.n.x * 4, pg.c.z - pg.n.z * 4, 0.8); else hold(q.x, q.z, 1.2);
      return;
    }
  }
  if (F.botRest) { hold(post.x - g0.n.x * 8, post.z - g0.n.z * 8); return; }
  // 掛けられた梯子を突き落とす
  const l = F.ladders && F.ladders.find((x) => x.placed && x.reg === r);
  if (l) {
    const q = { x: l.x - l.n.x * 1.4, z: l.z - l.n.z * 1.4 };
    const e0 = b.army.nearestEnemy(u, 3, (o) => P.regionOf(o.pos.x, o.pos.z) === r);
    if (e0) { fight(b, inp, e0); return; }
    if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1.5) hold(q.x, q.z, 1.0); else inp.k.add('KeyE');
    return;
  }
  const e = b.army.nearestEnemy(u, 16, (o) => !o.fleeing && !botIgnored(b, o) && P.regionOf(o.pos.x, o.pos.z) === r);
  if (e) { const w = avoid(P.regs[r], u.pos, e.pos); if (w !== e.pos && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 3) hold(w.x, w.z); else fight(b, inp, e); return; }
  inp.guardHold = false;
  // 門に寄る敵がいれば石落とし
  const g = P.gates.find((x) => x.st.alive && x.i + 1 === r);
  if (g) {
    let near = 0;
    b.army.forNear(g.c.x + g.n.x * 2, g.c.z + g.n.z * 2, 4, (o) => { if (o.alive && o.team === 1) near++; });
    const q = { x: g.c.x - g.n.x * 1.4, z: g.c.z - g.n.z * 1.4 };
    if (near >= 2 && (F.stoneCd || 0) <= b.t) { if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1.2) hold(q.x, q.z, 0.8); else inp.k.add('KeyE'); return; }
  }
  hold(post.x, post.z, 2);
}
