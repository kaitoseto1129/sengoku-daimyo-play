import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { jinkeiSlot } from './jinkei.js';
import { TIER } from './device_tier.js';
import { MIX, K_PORTER, YUMI_OFF } from './army_mix.js';
import { K781TOO_META, K781TOO_B64 } from './asset_k781toogata.js';
// K781 頼み4（12/07 クラウド・kaito「遠くの兵が灰色の段ボールの板の様で、近い兵と同じ人に見えない」）：軽い兵（addDistantArmy・addClash・左右の翼）の体・脚・陣笠を、
//   コードで組んだ筒と玉から、足軽 K697 の 3D の形を Blender で腕を下ろし段ごとに減らした形（tools/k781_toogata_b3.py → asset_k781toogata.js）へ替える。
//   三角の数は段ごとに今の体の数の内。色は今の決め（armor・その陰・lite・腕と脚の布・肌・笠）を当てる＝家の色・一人ずつの色はそのまま。得物・竿・兜・荷は今の形。?k781geo=0 で前
export const K781GEO = typeof location === 'undefined' || !/[?&]k781geo=0/.test(location.search || '');
let K781BUF = null;
function k781Body(P, lv, armor, faceHex = 0x7a5c46) {
  const m = K781GEO && K781TOO_META[lv]; if (!m) return false;
  if (!K781BUF) { const s = atob(K781TOO_B64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); K781BUF = u.buffer; }
  const [nv, ni, o0] = m; let o = o0;
  const take = (n) => { const r = o; o = (o + n + 3) & ~3; return r; };
  const pos = new Float32Array(K781BUF, take(nv * 12), nv * 3), nb = new Int8Array(K781BUF, take(nv * 3), nv * 3);
  const grp = new Uint8Array(K781BUF, take(nv), nv), prt = new Uint8Array(K781BUF, take(nv), nv), cb = new Uint8Array(K781BUF, take(nv * 3), nv * 3);
  const idx = new Uint16Array(K781BUF, take(ni * 2), ni);
  const arm = new THREE.Color(armor);
  // 色の組 → 今の soldierGeo の色（1 漆・2 漆の陰・3 縅・4 腕の布・5 脚の布・6 脛・7 手・8 顔・9 陣笠）。0 は Blender で焼いた K697 の絵の色
  const G = [null, arm, arm.clone().multiplyScalar(0.72), new THREE.Color(arm.clone().lerp(new THREE.Color(0x8a8070), 0.18).getHex()), new THREE.Color(0x5a4e3e),
    new THREE.Color(0x4c4438), new THREE.Color(0x403a30), new THREE.Color(0x8a6a4e), new THREE.Color(faceHex), new THREE.Color(0x2c261e)];
  const col = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), c = new THREE.Color();
  for (let i = 0; i < nv; i++) {
    const q = G[grp[i]] || c.setRGB(cb[i * 3] / 255, cb[i * 3 + 1] / 255, cb[i * 3 + 2] / 255, THREE.SRGBColorSpace);
    col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b;
    for (let k = 0; k < 3; k++) nrm[i * 3 + k] = nb[i * 3 + k] / 127;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aPart', new THREE.BufferAttribute(Float32Array.from(prt), 1));
  g.setIndex(Array.from(idx));
  P.push(g);
  return true;
}
// 12/05 クラウドさ（kaito 12/04「兵の群れにやられた。旗（指物）を持っていない兵は無しにして」）：軽い大軍・乱戦の塊の兵も全員が家の指物を背に差す
//   （旗持ち・床几の大将・小者は除く）。乱数の並びは前と同じに引く（並び・色・兜は変えない）。?sashiall=0 で前（徒の指物は一割五分〜八割）
// 12/05 クラウド F04（1.11「遠くの角ばった兵」・絵だけの軽い兵の 44m より先の形 x4）：胴・笠・兜が三角の筒で、遠目に板・とげに見えた（オンラインの騎馬の列）。
//   胴を肩・腰・裾の二段にして人の胴の形に（面は +6）、増えた面を一画素に満たない槍の穂先（三面）と頭（玉→錐・三面）で返す＝一人の面の数は前と同じ。?f04kaku=0 で前
export const F04KAKU = typeof location === 'undefined' || !/[?&]f04kaku=0/.test(location.search || '');
export const SASHI_ALL = typeof location === 'undefined' || !/[?&]sashiall=0/.test(location.search || '');

// 隊ごとに替えるのは兵の並びだけ。弱い端末では頂点と面番号を共有し、
// 見回しで新しい隊を作る時も、描画装置から形を読み戻して複製しない。
// 頂点を借りた写し → 元の形。片付けで写しだけを返す時、借りた頂点まで GPU から下ろさない（11/21 K564 sune：戦の出入りごとに写しが残った）
const BORROWED = new WeakMap();
export function armyGeometryBorrow(g, base) { BORROWED.set(g, base); return g; }
// 写しを返す。借りた頂点・面番号は外してから dispose（元の形は戦の中でまだ描く・弱い端末は CPU の配列を手放している）
export function armyGeometryFree(g) {
  if (!g || !g.isBufferGeometry) return;
  const base = BORROWED.get(g);
  if (base) {
    for (const k of Object.keys(g.attributes)) if (base.attributes[k] === g.attributes[k]) delete g.attributes[k];
    if (g.index === base.index) g.index = null;
    BORROWED.delete(g);
  }
  g.dispose();
}
// 12/12 クラウド F10（K564 記憶の山・小谷・有岡・本能寺・大河内・三木の上位五戦）：強い端末（402×874 など）は軽い大軍の隊ごとに兵・指物・幟の形を丸ごと写していた
//   （一戦で 86〜246 個・頂点の並びが同じ物の重なり 2〜5.5MB と、同じだけの GPU の置き場）。弱い端末（390×844 ほか）で 11/21 から使っている「頂点と面番号を借りる写し」を
//   強い端末でも使う。隊ごとに替わるのは兵の並び（aInfo ほか）だけなので絵は同じ。?k564geo=0 で前（強い端末は丸写し）
const K564GEO = typeof location === 'undefined' || !/[?&]k564geo=0(&|$)/.test(location.search || '');
export function armyGeometryCopy(base) {
  if (!TIER.weak && !K564GEO) return base.clone();
  const g = armyGeometryBorrow(new THREE.BufferGeometry(), base);
  g.name = base.name;
  g.index = base.index;
  g.attributes = { ...base.attributes };
  g.morphAttributes = { ...base.morphAttributes };
  g.morphTargetsRelative = base.morphTargetsRelative;
  g.groups = base.groups.map((group) => ({ ...group }));
  g.drawRange = { ...base.drawRange };
  g.boundingBox = base.boundingBox ? base.boundingBox.clone() : null;
  g.boundingSphere = base.boundingSphere ? base.boundingSphere.clone() : null;
  g.userData = { ...base.userData };
  return g;
}

// 形の部品に色と部品の番号を付ける
// 形は頂点を分け合う形（index 付き）のまま束ねる：三角ごとに頂点を分けると、描くたびの頂点の計算（高さの絵の読み取り・揺れ）が三倍ほどになる
function armyPart(list, geo, hex, part) {
  const g = geo;
  // 円柱の平らな蓋は中心へ集めた扇から、同じ輪郭の三角へ張り直す。
  // 色・法線・模様の座標は同じ平面上なので、笠・胴・荷の姿は変わらない。
  // 設営時だけ行い、人数や斬り合い、近景の角数は減らさない。
  if ((g.type === 'CylinderGeometry' || g.type === 'ConeGeometry') && g.index && g.groups.length &&
    g.parameters.thetaLength === Math.PI * 2) {
    const old = g.index, next = [], p = g.attributes.position, normal = g.attributes.normal;
    for (const group of g.groups) {
      const start = next.length, count = group.count / 3;
      if (group.materialIndex > 0 && count >= 3) {
        const a = old.getX(group.start);
        for (let j = 1; j < count - 1; j++) {
          const b = old.getX(group.start + j * 3), c = old.getX(group.start + (j + 1) * 3);
          const bx = p.getX(b) - p.getX(a), by = p.getY(b) - p.getY(a), bz = p.getZ(b) - p.getZ(a);
          const cx = p.getX(c) - p.getX(a), cy = p.getY(c) - p.getY(a), cz = p.getZ(c) - p.getZ(a);
          const facing = (by * cz - bz * cy) * normal.getX(a) + (bz * cx - bx * cz) * normal.getY(a)
            + (bx * cy - by * cx) * normal.getZ(a);
          if (facing >= 0) next.push(a, b, c); else next.push(a, c, b);
        }
      } else for (let j = group.start; j < group.start + group.count; j++) next.push(old.getX(j));
      group.start = start; group.count = next.length - start;
    }
    g.setIndex(next);
  }
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  // 笠や槍先の先端では、別の頂点番号が同じ位置を指す。
  // 同じ部品の同じ位置は動かしても重なるため、その三角だけ設営時に外す。
  // 細い穂先や、動くと面積を持つ可能性のある一直線の三角は残す。
  const position = g.attributes.position, indices = g.index;
  const same = (a, b) => position.getX(a) === position.getX(b)
    && position.getY(a) === position.getY(b) && position.getZ(a) === position.getZ(b);
  const kept = [];
  for (let i = 0; i < indices.count; i += 3) {
    const a = indices.getX(i), b = indices.getX(i + 1), c = indices.getX(i + 2);
    if (!same(a, b) && !same(b, c) && !same(c, a)) kept.push(a, b, c);
  }
  if (kept.length !== indices.count) g.setIndex(kept);
  const n = g.attributes.position.count, c = new THREE.Color(hex);
  const col = new Float32Array(n * 3), pa = new Float32Array(n).fill(part);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aPart', new THREE.BufferAttribute(pa, 1));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  list.push(g);
}
// 小者・陣夫（兵の種類 7）の背の荷（部品 13。ほかの兵では畳む）：俵や行李を背負子に括った形。lv 0 遠い・1 中・2 近い
function porterLoad(P, lv) {
  if (lv === 0) { const b = new THREE.CylinderGeometry(0.2, 0.22, 0.55, 4, 1, false); b.rotateY(Math.PI / 4); b.scale(1, 1, 0.65); b.translate(0, 1.4, -0.27); armyPart(P, b, 0x6e5a3c, 13); return; }
  const box = new THREE.BoxGeometry(0.4, 0.46, 0.26); box.translate(0, 1.36, -0.28); armyPart(P, box, 0x6e5a3c, 13);
  const top = new THREE.CylinderGeometry(0.12, 0.12, 0.42, lv === 2 ? 8 : 5); top.rotateZ(Math.PI / 2); top.translate(0, 1.7, -0.28); armyPart(P, top, 0x9a8a62, 13);
  if (lv === 2) for (const sx of [-0.13, 0.13]) { const st = new THREE.BoxGeometry(0.035, 0.9, 0.035); st.translate(sx, 1.1, -0.43); armyPart(P, st, 0x4a3a28, 13); }
}
// 兵一人の形（near は近くで見る少人数向けに角を増やす）
const SOLDIER_GEO = new Map();
// near：true＝近く（十角）・false＝中ほど（七角）・'lo'＝遠く（五角。38m より遠い塊だけに使う＝lodTwin）
// 画質「低」（携帯）では、軽い大軍（遠くの軍勢・後詰め・合戦の後ろの列）の描く人数を半分ほどに（大事な者と前の列は残る）
//   遠いほど多く間引く（60m 内は半分ほど・150m 内は四分の一・その先は六分の一ほど）。back：後詰め（奥の列）はさらに七割
const lowKeep = (dd = 100, back = false) => (1);
// 三方ヶ原の前線は列の密度を保つ。百十メートルの外だけ、霞に合わせて奥の列を減らす。
const frontKeep = (def, dd, back = false) => def.denseFront ? 1 + (lowKeep(dd, back) - 1) * Math.max(0, Math.min(1, (dd - 110) / 80)) : lowKeep(dd, back);
// 束全体の範囲で画面外を判定する。旗・槍・押し出しと、逃げる動きの余裕を残す。
// 範囲は人数を絞る前に記録し、毎コマの形・行列の作り直しを避ける。
function armyViewTest(mesh, extra = null) {
  mesh.computeBoundingSphere();
  const bounds = mesh.boundingSphere.clone(), sphere = new THREE.Sphere();
  if (extra) for (const part of extra) {
    part.computeBoundingSphere();
    bounds.union(part.boundingSphere);
  }
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
  return (cam, padding = 48) => {
    // 全画質で、画面の外（余裕つき）の隊を描かない（高でも見えない大軍の三角を数えない）
    projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    sphere.copy(bounds); sphere.radius += padding;
    sphere.applyMatrix4(mesh.matrixWorld);
    return !frustum.intersectsSphere(sphere);
  };
}
function soldierGeo(armor, near) {
  if (near === 'xlo' || near === 'xxlo' || near === 'x3lo' || near === 'x4lo') return soldierGeoX(armor, near === 'x4lo' ? 4 : near === 'x3lo' ? 3 : near === 'xxlo');
  const lo = near === 'lo';
  if (lo) near = false;
  const key = armor + (near ? 'n' : lo ? 'l' : 'f');
  if (SOLDIER_GEO.has(key)) return SOLDIER_GEO.get(key);
  // 角の少ない筒は遠目でも四角い箱に見えるので、遠い形でも六角より上にする（近くは十角）。肩は箱でなく曲げた板、頭は丸
  // 中くらいの遠さ（14〜80m）でも人の形に見えるよう、遠い形も七角で蓋を閉じる（棒の束に見えないように）
  const P = [], s = near ? 10 : lo ? 5 : 7, s2 = lo ? 6 : s + 2, sp = lo ? 4 : s;
  const arm = new THREE.Color(armor), dark = arm.clone().multiplyScalar(0.72).getHex(), lite = arm.clone().lerp(new THREE.Color(0x8a8070), 0.18).getHex();
  const cyl = (rt, rb, h, seg, x, y, z, covered = 0) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, !near && covered === 2);
    // 遠い兵だけ、草摺の中にある腿の上蓋を外す。側面と膝側の蓋は残す。
    // 首の両端は肩と頭の内側なので、最初から蓋を作らない。
    if (!near && covered === 1) {
      const kept = [];
      for (const group of g.groups) if (group.materialIndex !== 1)
        for (let i = group.start; i < group.start + group.count; i++) kept.push(g.index.getX(i));
      g.setIndex(kept); g.clearGroups();
    }
    g.translate(x, y, z); return g;
  };
  if (!k781Body(P, near ? 'n' : lo ? 'l' : 'f', armor)) {   // K781：体・脚・陣笠は K697 の焼いた形
  // 脚：袴の腿（ふくらむ）・脚絆の脛（細い）・足
  for (const [sx, pt] of [[-0.11, 8], [0.11, 9]]) {
    armyPart(P, cyl(0.085, 0.07, 0.4, s, sx, 0.62, 0, 1), 0x4c4438, pt);
    armyPart(P, cyl(0.062, 0.05, 0.42, s, sx, 0.23, 0), 0x403a30, pt);
    const ft = new THREE.SphereGeometry(0.055, sp, lo ? 2 : 3); ft.scale(1, 0.5, 1.8); ft.translate(sx, 0.03, 0.05); armyPart(P, ft, 0x3a3228, pt);
  }
  // 草摺（腰の裾）と胴。胴は少し平たく、胸から腰へ絞る
  // 近い軽い兵も草摺の重なりを持つ。共用する形だけに段を刻み、描く回数は増やさない。
  const skirt = near ? new THREE.LatheGeometry([
    new THREE.Vector2(0.27, 0.73), new THREE.Vector2(0.246, 0.83),
    new THREE.Vector2(0.257, 0.83), new THREE.Vector2(0.222, 0.94),
    new THREE.Vector2(0.233, 0.94), new THREE.Vector2(0.19, 1.07),
  ], s2) : cyl(0.19, 0.27, 0.34, s2, 0, 0.9, 0);
  skirt.scale(1, 1, 0.8); armyPart(P, skirt, dark, 0);
  const dou = cyl(0.21, 0.175, 0.5, s2, 0, 1.33, 0); dou.scale(1, 1, 0.9); armyPart(P, dou, armor, 0);
  // 肩の丸み（胴の上を閉じる）と首
  const sh = new THREE.SphereGeometry(0.21, s2, lo ? 2 : 4, 0, Math.PI * 2, 0, Math.PI / 2); sh.scale(1, 0.4, 0.74); sh.translate(0, 1.57, 0); armyPart(P, sh, armor, 0);
  armyPart(P, cyl(0.05, 0.055, 0.1, s, 0, 1.63, 0.01, 2), 0x8a6a4e, 0);
  // 袖（肩の板）：肩の丸みに沿って垂れる曲げた板（箱にしない）
  for (const sx of [-1, 1]) {
    const b = new THREE.CylinderGeometry(0.13, 0.15, 0.26, near ? 8 : lo ? 4 : 5, 1, true, sx > 0 ? -Math.PI * 0.1 : Math.PI * 0.9, Math.PI * 1.2);
    b.scale(0.75, 1, 1); b.rotateZ(sx * 0.2); b.translate(sx * 0.22, 1.43, 0); armyPart(P, b, lite, 0);
  }
  // 腕（小袖の袖）と手：左は垂らし、右は得物を持って少し前へ
  const la = cyl(0.05, 0.042, 0.5, s, -0.29, 1.2, 0.02); armyPart(P, la, 0x5a4e3e, 0);
  const lh = new THREE.SphereGeometry(0.042, sp, lo ? 2 : 3); lh.translate(-0.29, 0.93, 0.03); armyPart(P, lh, 0x8a6a4e, 0);
  const ra = cyl(0.05, 0.042, 0.5, s, 0, 0, 0); ra.rotateX(-0.45); ra.translate(0.29, 1.2, 0.08); armyPart(P, ra, 0x5a4e3e, 0);
  const rh = new THREE.SphereGeometry(0.042, sp, lo ? 2 : 3); rh.translate(0.29, 0.97, 0.19); armyPart(P, rh, 0x8a6a4e, 0);
  // 頭（顔の色）：いつも丸く
  const head = new THREE.SphereGeometry(0.105, near ? 10 : lo ? 6 : 7, near ? 7 : lo ? 4 : 5); head.scale(0.95, 1.12, 1); head.translate(0, 1.72, 0.01); armyPart(P, head, 0x7a5c46, 0);
  if (near) {
    const nose = new THREE.ConeGeometry(0.023, 0.055, 3); nose.rotateX(Math.PI / 2); nose.translate(0, 1.72, 0.11); armyPart(P, nose, 0xb18a68, 0);
    for (const x of [-0.04, 0.04]) { const eye = new THREE.BoxGeometry(0.025, 0.009, 0.005); eye.translate(x, 1.75, 0.102); armyPart(P, eye, 0x30231b, 0); }
  }
  // 威糸は胴の頂点の色で描く。部品と描く回数を増やさない。
  {
    const colors = dou.attributes.color, positions = dou.attributes.position, lace = new THREE.Color(lite);
    for (let i = 0; i < positions.count; i++) if (positions.getY(i) > 1.55) colors.setXYZ(i, lace.r, lace.g, lace.b);
  }
  // 陣笠（なだらかに反った笠）
  const kp = [[0.0, 0.13], [0.08, 0.115], [0.2, 0.07], [0.3, 0.02], [0.33, 0.0]].map(([r, y]) => new THREE.Vector2(r, y));
  const kasa = new THREE.LatheGeometry(lo ? [kp[0], kp[2], kp[4]] : kp, near ? 14 : lo ? 6 : 8); kasa.translate(0, 1.76, 0); armyPart(P, kasa, 0x2c261e, 1);
  const kb = new THREE.CylinderGeometry(0.33, 0.33, 0.012, near ? 14 : lo ? 6 : 8, 1, true); kb.translate(0, 1.757, 0); armyPart(P, kb, 0x1e1a14, 1);
  }
  // 兜：鉢と、下へ広がる錣。近くでは金の前立
  const hachi = new THREE.SphereGeometry(0.14, near ? 10 : lo ? 5 : 7, near ? 5 : lo ? 2 : 3, 0, Math.PI * 2, 0, Math.PI / 2); hachi.translate(0, 1.75, 0); armyPart(P, hachi, 0x1c1a18, 2);
  const shikoro = new THREE.CylinderGeometry(0.15, 0.24, 0.12, near ? 12 : lo ? 5 : 7, 1, true, Math.PI * 0.3, Math.PI * 1.4); shikoro.translate(0, 1.72, -0.02); armyPart(P, shikoro, 0x24201c, 2);
  if (near) { for (const sd of [-1, 1]) { const md = new THREE.BoxGeometry(0.03, 0.16, 0.008); md.rotateZ(-sd * 0.35); md.translate(sd * 0.05, 1.93, 0.13); armyPart(P, md, 0xb08a3a, 2); } }
  // 背の指物の竿
  armyPart(P, cyl(0.012, 0.012, 1.4, 3, 0, 1.95, -0.17), 0x2f2419, 10);
  // 槍（長さは人ごとに伸ばす）と穂先
  armyPart(P, cyl(0.016, 0.02, 4.3, 3, 0.3, 2.1, 0.14), 0x3b2a1a, 3);
  const ho = new THREE.ConeGeometry(0.028, 0.3, 3); ho.translate(0.3, 4.4, 0.14); armyPart(P, ho, 0x9a9a98, 3);
  // 鉄砲：右の肩に担ぐ
  const gun = cyl(0.025, 0.03, 1.3, 3, 0, 0, 0); gun.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.85, -0.5).normalize())); gun.translate(0.22, 1.1 + 0.55, 0.15 - 0.33); armyPart(P, gun, 0x3a2a1a, 4);
  // 弓と、背の箙
  const bow = cyl(0.012, 0.012, 2.1, 3, 0, 0, 0); bow.rotateZ(0.12); bow.translate(-0.32, 1.25, 0.08); armyPart(P, bow, 0x4a3020, 5);
  const ebira = new THREE.BoxGeometry(0.1, 0.5, 0.1); ebira.rotateZ(-0.3); ebira.translate(0.14, 1.35, -0.2); armyPart(P, ebira, 0x3a2a1a, 5);
  // 幟の竿と横木（旗持ち）
  armyPart(P, cyl(0.028, 0.034, 5.4, 4, 0.3, 2.6, 0.14), 0x2f2419, 6);
  const bar = cyl(0.018, 0.018, 0.8, 3, 0, 0, 0); bar.rotateZ(Math.PI / 2); bar.translate(0.7, 5.22, 0.14); armyPart(P, bar, 0x2f2419, 6);
  if (near) {
    for (const x of [0.32, 0.62, 0.96]) armyPart(P, cyl(0.024, 0.024, 0.08, 4, x, 5.18, 0.14), 0x78684c, 6);
  }
  porterLoad(P, near ? 2 : 1);
  const g = mergeGeometries(P);
  g.computeBoundingSphere();
  SOLDIER_GEO.set(key, g);
  return g;
}
// とても遠い兵（塊のいちばん近い端が 50m より先。背丈が画面の 3% ほど）の形：部品の分け方（aPart）と置き場は同じで、角を三つ〜六つに。
//   脚は腿と脛を一本の筒に、胴は草摺から肩まで一本の筒に。一人 160 面ほど（遠い形の三分の一）
//   xx：さらに遠い兵（100m より先。背丈が十数画素）の形。腕・袖・穂先・横木を省き、胴は四角の筒に（一人 80 面ほど）
function soldierGeoX(armor, xx = false) {
  const key = armor + (xx === 4 ? 'x4' : xx === 3 ? 'x3' : xx ? 'xx' : 'x');
  if (SOLDIER_GEO.has(key)) return SOLDIER_GEO.get(key);
  if (xx === 4) {
    // 高の、とても遠い塊（120m ほど先。人の背丈が八画素ほど）：74 面 → 45 面ほど。脚・胴（草摺と一つの筒）・頭・笠と兜・槍と背の旗の竿
    const P4 = [], a4 = new THREE.Color(armor);
    const cy = (rt, rb, h, seg, x, y, z) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, true); g.translate(x, y, z); return g; };
    if (!k781Body(P4, 'x4', armor, 0x6e5440)) {   // K781：体・脚・陣笠は K697 の焼いた形
    for (const [sx, pt] of [[-0.11, 8], [0.11, 9]]) armyPart(P4, cy(0.08, 0.055, 0.82, 3, sx, 0.41, 0), 0x4c4438, pt);
    // F04KAKU：胴を上下二段の三角の筒に（肩 0.25・腰 0.16・草摺の裾 0.26）。肩と腰のくびれで、遠目でも板でなく人の胴に見える（+6 面を下の穂先と笠・兜の段で返す）
    let dou; if (F04KAKU) { dou = new THREE.CylinderGeometry(0.25, 0.26, 0.86, 3, 2, true); const ps = dou.attributes.position; for (let i = 0; i < ps.count; i++) { const y = ps.getY(i); if (Math.abs(y) < 0.01) { ps.setX(i, ps.getX(i) * 0.62); ps.setZ(i, ps.getZ(i) * 0.62); ps.setY(i, 0.06); } } dou.rotateY(Math.PI); dou.translate(0, 1.15, 0); dou.computeVertexNormals(); }
    else dou = cy(0.2, 0.25, 0.86, 3, 0, 1.15, 0);
    dou.scale(1, 1, 0.8); armyPart(P4, dou, a4.getHex(), 0);
    // 腕を付ける（棒に見えない・斬り合う手が見える）。左は垂らし、右は得物を前へ。胴の上の威糸は明るく
    const lt4 = a4.clone().lerp(new THREE.Color(0x8a8070), 0.18).getHex();
    { const ps = dou.attributes.position, cs = dou.attributes.color, lc = new THREE.Color(lt4); for (let i = 0; i < ps.count; i++) if (ps.getY(i) > (F04KAKU ? 1.4 : 1.2)) cs.setXYZ(i, lc.r, lc.g, lc.b); }
    for (const [sx, rx] of [[-1, 0], [1, -0.45]]) { const ar = cy(0.05, 0.042, 0.5, 3, 0, 0, 0); ar.rotateX(rx); ar.translate(sx * 0.29, 1.2, rx ? 0.08 : 0.02); armyPart(P4, ar, 0x5a4e3e, 0); }
    // F04KAKU：頭は下向きの三角の錐（三面・顎へ細る）。三角二段の玉（六面）と遠目の大きさは同じで、胴の二段の分の面をここで返す
    const hd = F04KAKU ? new THREE.ConeGeometry(0.115, 0.26, 3, 1, true) : new THREE.SphereGeometry(0.11, 3, 2); if (F04KAKU) { hd.rotateX(Math.PI); hd.rotateY(Math.PI); } hd.translate(0, 1.72, 0.01); armyPart(P4, hd, 0x6e5440, 0);
    const ks = new THREE.ConeGeometry(0.33, 0.13, 3, 1, true); ks.translate(0, 1.825, 0); armyPart(P4, ks, 0x2c261e, 1);
    }
    const helmet = new THREE.SphereGeometry(0.15, 3, 1, 0, Math.PI * 2, 0, Math.PI / 2); helmet.translate(0, 1.75, 0); armyPart(P4, helmet, 0x1c1a18, 2);
    // 槍の柄は前の通り。F04KAKU の時は、柄の先を穂先の高さまで伸ばし、穂先の三角の錐（三面・120m 先で一画素に満たない）を省く
    if (F04KAKU) { const sh = cy(0.016, 0.02, 4.3, 3, 0.3, 2.1, 0.14), ps = sh.attributes.position; for (let i = 0; i < ps.count; i++) if (ps.getY(i) > 4) ps.setY(i, 4.55); armyPart(P4, sh, 0x3b2a1a, 3); }
    else {
    armyPart(P4, cy(0.016, 0.02, 4.3, 3, 0.3, 2.1, 0.14), 0x3b2a1a, 3);
    const ho4 = new THREE.ConeGeometry(0.035, 0.3, 3, 1, true); ho4.translate(0.3, 4.4, 0.14); armyPart(P4, ho4, 0x9a9a98, 3); }
    armyPart(P4, cy(0.028, 0.034, 5.4, 3, 0.3, 2.6, 0.14), 0x2f2419, 6);
    porterLoad(P4, 0);
    const g4 = mergeGeometries(P4); g4.computeBoundingSphere(); SOLDIER_GEO.set(key, g4); return g4;
  }
  if (xx === 3) {
    // 画質「低」の、いちばん遠い塊（66m より先。人の背丈が画面の 1/50）：94 面 → 60 面ほど。脚・胴・頭・笠と、槍の穂先の竿だけ（鉄砲・弓・背の旗の竿は、影絵では見分けが付かない）
    const P3 = [], a3 = new THREE.Color(armor), dk = a3.clone().multiplyScalar(0.72).getHex();
    const cy = (rt, rb, h, seg, x, y, z, open = true) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open); g.translate(x, y, z); return g; };
    if (!k781Body(P3, 'x3', armor, 0x6e5440)) {   // K781：体・脚・陣笠は K697 の焼いた形
    for (const [sx, pt] of [[-0.11, 8], [0.11, 9]]) armyPart(P3, cy(0.08, 0.055, 0.82, 3, sx, 0.41, 0), 0x4c4438, pt);
    const sk = cy(0.19, 0.27, 0.34, 4, 0, 0.9, 0); sk.scale(1, 1, 0.8); armyPart(P3, sk, dk, 0);
    const dou = cy(0.21, 0.175, 0.5, 4, 0, 1.33, 0); dou.scale(1, 1, 0.74); armyPart(P3, dou, armor, 0);
    const lt3 = a3.clone().lerp(new THREE.Color(0x8a8070), 0.18).getHex();
    { const ps = dou.attributes.position, cs = dou.attributes.color, lc = new THREE.Color(lt3); for (let i = 0; i < ps.count; i++) if (ps.getY(i) > 1.55) cs.setXYZ(i, lc.r, lc.g, lc.b); }
    for (const sx of [-1, 1]) { const sl = cy(0.14, 0.15, 0.26, 3, sx * 0.22, 1.43, 0); sl.scale(0.75, 1, 1); armyPart(P3, sl, lt3, 0); }
    for (const [sx, rx] of [[-1, 0], [1, -0.45]]) { const ar = cy(0.05, 0.042, 0.5, 3, 0, 0, 0); ar.rotateX(rx); ar.translate(sx * 0.29, 1.2, rx ? 0.08 : 0.02); armyPart(P3, ar, 0x5a4e3e, 0); }
    const hd = new THREE.SphereGeometry(0.105, 4, 2); hd.scale(0.95, 1.12, 1); hd.translate(0, 1.72, 0.01); armyPart(P3, hd, 0x6e5440, 0);
    const ks = new THREE.ConeGeometry(0.33, 0.13, 4, 1, true); ks.translate(0, 1.825, 0); armyPart(P3, ks, 0x2c261e, 1);
    }
    const helmet = new THREE.SphereGeometry(0.15, 4, 2, 0, Math.PI * 2, 0, Math.PI / 2); helmet.translate(0, 1.75, 0); armyPart(P3, helmet, 0x1c1a18, 2);
    armyPart(P3, cy(0.016, 0.02, 4.3, 3, 0.3, 2.1, 0.14), 0x3b2a1a, 3);
    const ho3 = new THREE.ConeGeometry(0.035, 0.3, 3, 1, true); ho3.translate(0.3, 4.4, 0.14); armyPart(P3, ho3, 0x9a9a98, 3);
    armyPart(P3, cy(0.028, 0.034, 5.4, 3, 0.3, 2.6, 0.14), 0x2f2419, 6);
    porterLoad(P3, 0);
    const g3 = mergeGeometries(P3); g3.computeBoundingSphere(); SOLDIER_GEO.set(key, g3); return g3;
  }
  const P = [], arm = new THREE.Color(armor), dark = arm.clone().multiplyScalar(0.72).getHex(), lite = arm.clone().lerp(new THREE.Color(0x8a8070), 0.18).getHex();
  const cyl = (rt, rb, h, seg, x, y, z, open = true) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open); g.translate(x, y, z); return g; };
  if (!k781Body(P, xx ? 'xx' : 'x', armor, 0x6e5440)) {   // K781：体・脚・陣笠は K697 の焼いた形
  for (const [sx, pt] of [[-0.11, 8], [0.11, 9]]) armyPart(P, cyl(0.08, 0.055, 0.82, xx ? 3 : 4, sx, 0.41, 0), 0x4c4438, pt);
  // 胴は六角（四角・五角の筒は遠目に黒い板に見えた）
  //   xx は腕と袖を足した分（24 面）を、草摺の上下の蓋（胴と脚に隠れる。10 面）と頭の段（12 面）で返す（重さは前と同じ）
  const skirt = cyl(0.19, 0.27, 0.34, xx ? 5 : 6, 0, 0.9, 0, !!xx); skirt.scale(1, 1, 0.8); armyPart(P, skirt, dark, 0);
  const dou = cyl(0.21, 0.175, 0.5, xx ? 5 : 6, 0, 1.33, 0, false); dou.scale(1, 1, 0.9); armyPart(P, dou, armor, 0);
  { const positions = dou.attributes.position, colors = dou.attributes.color, lace = new THREE.Color(lite);
    for (let i = 0; i < positions.count; i++) if (positions.getY(i) > 1.55) colors.setXYZ(i, lace.r, lace.g, lace.b); }
  // 11/4 AF：xx は本物の兵に替わる輪の手前（16〜44m）にも使う。袖と腕を省くと、腕の無い黒い箱の棒人間に見えた（kaito_bad_distant2）。三角の筒で残す（一人 24 面ほど）
  for (const sx of [-1, 1]) { const b = cyl(0.14, 0.15, 0.26, 3, sx * 0.22, 1.43, 0); b.scale(0.75, 1, 1); armyPart(P, b, lite, 0); }
  armyPart(P, cyl(0.05, 0.042, 0.5, 3, -0.29, 1.2, 0.02), 0x5a4e3e, 0);
  const ra = cyl(0.05, 0.042, 0.5, 3, 0, 0, 0); ra.rotateX(-0.45); ra.translate(0.29, 1.2, 0.08); armyPart(P, ra, 0x5a4e3e, 0);
  // 頭は日に焼けたくすんだ肌（明るい橙の玉に見えないよう）。笠は頂のある円錐で裏も閉じる（平たい円盤に見えないよう）
  const head = new THREE.SphereGeometry(0.105, xx ? 4 : 6, xx ? 2 : 4); head.scale(0.95, 1.12, 1); head.translate(0, 1.72, 0.01); armyPart(P, head, 0x6e5440, 0);
  const kasa = new THREE.ConeGeometry(0.31, 0.17, xx ? 6 : 8, 1, false); kasa.translate(0, 1.84, 0); armyPart(P, kasa, 0x2c261e, 1);
  }
  const hachi = new THREE.SphereGeometry(0.15, xx ? 4 : 5, xx ? 1 : 2, 0, Math.PI * 2, 0, Math.PI / 2); hachi.translate(0, 1.73, 0); armyPart(P, hachi, 0x1c1a18, 2);
  armyPart(P, cyl(0.012, 0.012, 1.4, 3, 0, 1.95, -0.17), 0x2f2419, 10);
  armyPart(P, cyl(0.016, 0.02, 4.3, 3, 0.3, 2.1, 0.14), 0x3b2a1a, 3);
  const ho = new THREE.ConeGeometry(0.028, 0.3, 3, 1, true); ho.translate(0.3, 4.4, 0.14); armyPart(P, ho, 0x9a9a98, 3);
  const gun = cyl(0.025, 0.03, 1.3, 3, 0, 0, 0); gun.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.85, -0.5).normalize())); gun.translate(0.22, 1.1 + 0.55, 0.15 - 0.33); armyPart(P, gun, 0x3a2a1a, 4);
  const bow = cyl(0.012, 0.012, 2.1, 3, 0, 0, 0); bow.rotateZ(0.12); bow.translate(-0.32, 1.25, 0.08); armyPart(P, bow, 0x4a3020, 5);
  armyPart(P, cyl(0.028, 0.034, 5.4, 3, 0.3, 2.6, 0.14), 0x2f2419, 6);
  const bar = cyl(0.018, 0.018, 0.8, 3, 0, 0, 0); bar.rotateZ(Math.PI / 2); bar.translate(0.7, 5.22, 0.14); if (!xx) armyPart(P, bar, 0x2f2419, 6);
  porterLoad(P, 0);
  const g = mergeGeometries(P);
  g.computeBoundingSphere();
  SOLDIER_GEO.set(key, g);
  return g;
}
// 後詰めの兵一人の形：遠くからしか見ないので、角をさらに減らし、得物は槍と幟の竿だけ（影絵で人と槍と笠が分かれば足りる）
const HOST_GEO = new Map();
function hostGeo(armor) {
  if (HOST_GEO.has(armor)) return HOST_GEO.get(armor);
  const P = [], arm = new THREE.Color(armor), dark = arm.clone().multiplyScalar(0.72).getHex();
  const cyl = (rt, rb, h, seg, x, y, z) => { const g = new THREE.CylinderGeometry(rt, rb, h, Math.max(6, seg), 1, false); g.translate(x, y, z); return g; };
  for (const [sx, pt] of [[-0.1, 8], [0.1, 9]]) armyPart(P, cyl(0.075, 0.055, 0.82, 6, sx, 0.42, 0), 0x4c4438, pt);
  const skirt = cyl(0.19, 0.26, 0.34, 5, 0, 0.9, 0); skirt.scale(1, 1, 0.8); armyPart(P, skirt, dark, 0);
  const dou = cyl(0.22, 0.18, 0.55, 5, 0, 1.33, 0); dou.scale(1, 1, 0.75); armyPart(P, dou, armor, 0);
  { const ps = dou.attributes.position, cs = dou.attributes.color, lc = arm.clone().lerp(new THREE.Color(0x8a8070), 0.18); for (let i = 0; i < ps.count; i++) if (ps.getY(i) > 1.5) cs.setXYZ(i, lc.r, lc.g, lc.b); }
  for (const sx of [-1, 1]) { const a = cyl(0.05, 0.045, 0.5, 3, sx * 0.28, 1.2, 0.03); armyPart(P, a, 0x5a4e3e, 0); }
  const head = new THREE.SphereGeometry(0.1, 7, 4); head.scale(0.95, 1.1, 1); head.translate(0, 1.7, 0.01); armyPart(P, head, 0x8a6a4e, 0);
  const kasa = new THREE.ConeGeometry(0.32, 0.13, 6, 1, true); kasa.translate(0, 1.82, 0); armyPart(P, kasa, 0x2c261e, 1);
  const hachi = new THREE.ConeGeometry(0.2, 0.2, 5, 1, true); hachi.translate(0, 1.8, 0); armyPart(P, hachi, 0x1c1a18, 2);
  armyPart(P, cyl(0.012, 0.012, 1.4, 3, 0, 1.95, -0.17), 0x2f2419, 10);
  armyPart(P, cyl(0.016, 0.02, 4.3, 3, 0.3, 2.1, 0.14), 0x3b2a1a, 3);
  const ho = new THREE.ConeGeometry(0.03, 0.3, 3); ho.translate(0.3, 4.4, 0.14); armyPart(P, ho, 0x9a9a98, 3);
  armyPart(P, cyl(0.028, 0.034, 5.4, 3, 0.3, 2.6, 0.14), 0x2f2419, 6);
  const bar = cyl(0.018, 0.018, 0.8, 3, 0, 0, 0); bar.rotateZ(Math.PI / 2); bar.translate(0.7, 5.22, 0.14); armyPart(P, bar, 0x2f2419, 6);
  porterLoad(P, 0);
  const g = mergeGeometries(P);
  g.computeBoundingSphere();
  HOST_GEO.set(armor, g);
  return g;
}
// 兵ごとの色：使い込んだ具足の明るさのむらに、日焼け・褪せ（暖かい）と、濡れ・煤（冷たい）の寄りを少し
// 家ごとの御貸具足の色の揺らぎ（lacquer_kind.js の三通り：1 黒漆・2 錆地・3 赤備え）。具足の頂点の色（隊の一色）に兵ごとに掛ける。
//   黒漆は照りの差と下地の茶の剥げ・泥、錆地は錆の赤茶、赤備えは朱の濃さと褪せ・黒ずみ。青へは寄せない。乱数の数は変えない
const LAC_TINT = {
  1: [[1, 1, 1], [1, 1, 1], [1.14, 1.0, 0.84], [0.88, 0.88, 0.87], [1.07, 1.02, 0.94], [0.96, 0.95, 0.93]],
  2: [[1.22, 1.0, 0.78], [1.1, 0.98, 0.86], [1.32, 0.96, 0.72], [1.0, 0.98, 0.94], [1.15, 1.02, 0.84], [0.92, 0.9, 0.86]],
  3: [[1, 1, 1], [1.12, 0.92, 0.86], [0.94, 0.97, 0.96], [1.05, 1.03, 0.98], [0.84, 0.84, 0.82], [1.08, 1.0, 0.9]],
};
function soldierTint(col, R, kind = 0) {
  const v = 0.76 + R() * 0.36, w = (R() - 0.5) * 0.12;
  col.setRGB(v * (1 + w), v * (1 + w * 0.3), v * (1 - w * 0.8));
  const T = LAC_TINT[kind];
  if (T) { const t = T[Math.floor((((v * 13.7 + w * 91.3) % 1) + 1) % 1 * 6) % 6]; col.r *= t[0]; col.g *= t[1]; col.b *= t[2]; }
  return col;
}
// 馬（騎馬の兵の下に置く）。胴・首・頭・脚・尾。馬具の色を o.tack で
let HORSE_GEO = null;
// lo：遠い馬（38m より先）の形。角を半分ほどに（一頭 250 面ほど）
let HORSE_LO = null, HORSE_X3 = null;
// 高の 44m より先（本物の兵に替わる輪の外。馬の長さが二十画素ほど）の馬：蹄と耳は省き、鞍と泥障の色は残す
function horseGeoX3() {
  if (!HORSE_X3) HORSE_X3 = horseShape(2);
  return HORSE_X3;
}
// 骨と動きの入った本物の馬（assets/horse_lite の Horse）の輪郭を測って寄せた形（lv 0＝近い・1＝遠い・2＝いちばん遠い）。
// 本物は胴が詰まって深く、後ろ脚は飛節で折れ、首は立ち上がって頭を引く。鞍の高さ（背 1.47m）は元のまま。
function horseShape(lv) {
  const P = [], q = (a, b, c) => (lv === 0 ? a : lv === 1 ? b : c), open = lv > 0;
  // 上の点 a・下の点 b（[z, y]）を結ぶ細る円柱
  const limb = (x, a, b, r0, r1, n, col, pt) => {
    const dy = a[1] - b[1], dz = a[0] - b[0], g = new THREE.CylinderGeometry(r0, r1, Math.hypot(dy, dz), n, 1, true);
    g.rotateX(Math.atan2(dz, dy)); g.translate(x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2); armyPart(P, g, col, pt);
  };
  const body = new THREE.CapsuleGeometry(0.3, 0.9, q(4, 2, 1), q(10, 6, 5)); body.rotateX(Math.PI / 2); body.translate(0, 1.17, 0); armyPart(P, body, 0xffffff, 20);
  const rump = new THREE.SphereGeometry(0.34, q(10, 6, 5), q(6, 4, 3)); rump.scale(1, 1, 1.05); rump.translate(0, 1.2, -0.42); armyPart(P, rump, 0xffffff, 20);
  const chest = new THREE.SphereGeometry(0.3, q(10, 6, 5), q(6, 4, 3)); chest.scale(0.9, 1.05, 0.9); chest.translate(0, 1.12, 0.5); armyPart(P, chest, 0xffffff, 20);
  limb(0, [1.26, 1.9], [0.6, 1.3], 0.1, 0.2, q(8, 5, 5), 0xffffff, 23);
  limb(0, [1.46, 1.38], [1.27, 1.88], 0.06, 0.1, q(8, 4, 4), 0xffffff, 23);
  if (lv < 2) for (const sd of [-1, 1]) { const ear = new THREE.ConeGeometry(0.025, 0.09, q(4, 3, 3), 1, lv > 0); ear.translate(sd * 0.05, 2.0, 1.22); armyPart(P, ear, 0xffffff, 23); }
  limb(0, [1.22, 1.97], [0.68, 1.6], 0.04, 0.05, 3, 0x1a1512, 23);
  // 鞍と泥障（あおり）：馬具の色
  const kura = new THREE.CylinderGeometry(0.34, 0.34, 0.5, q(10, 5, 3), 1, open, -Math.PI / 2, Math.PI); kura.rotateX(Math.PI / 2); kura.scale(1, 0.55, 1); kura.translate(0, 1.47, -0.05); armyPart(P, kura, 0x3a1a14, 20);
  for (const sd of [-1, 1]) { const ao = new THREE.CylinderGeometry(0.34, 0.34, 0.48, q(8, 3, 2), 1, true, sd > 0 ? Math.PI * 0.35 : Math.PI * 1.35, Math.PI * 0.3); ao.rotateX(Math.PI / 2); ao.translate(0, 1.25, -0.05); armyPart(P, ao, 0x3a1a14, 20); }
  for (const [x, z, pt] of [[-0.16, 1, 21], [0.16, 1, 22], [-0.16, -1, 22], [0.16, -1, 21]]) {
    const n = q(6, 4, 3);
    if (z > 0) { limb(x, [0.7, 1.05], [0.72, 0.52], 0.1, 0.06, n, 0xd8d0c8, pt); limb(x, [0.72, 0.52], [0.72, 0.05], 0.055, 0.045, n, 0xd8d0c8, pt); }
    else { limb(x, [-0.58, 1.12], [-0.66, 0.55], 0.15, 0.07, n, 0xd8d0c8, pt); limb(x, [-0.66, 0.55], [-0.4, 0.05], 0.055, 0.045, n, 0xd8d0c8, pt); }
    if (lv < 2) { const hf = new THREE.CylinderGeometry(0.05, 0.06, 0.08, q(6, 4, 3), 1, lv > 0); hf.translate(x, 0.03, z > 0 ? 0.72 : -0.4); armyPart(P, hf, 0x2a2420, pt); }
  }
  limb(0, [-0.78, 1.42], [-0.95, 0.75], 0.07, 0.035, q(5, 3, 3), 0x1a1512, 20);
  return mergeGeometries(P);
}
function horseGeo(lo = false) {
  if (!lo && HORSE_GEO) return HORSE_GEO;
  if (lo && HORSE_LO) return HORSE_LO;
  if (lo) { HORSE_LO = horseShape(1); return HORSE_LO; }
  HORSE_GEO = horseShape(0);
  return HORSE_GEO;
}
// 背の指物の布（竿から横へ）と、幟の布（竿の横木から垂れる）
function clothGeo(w, h, sx, sy, x0, y0, z0, part) {
  const g = new THREE.PlaneGeometry(w, h, sx, sy); g.translate(x0 + w / 2, y0 - h / 2, z0);
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1));
  return g;
}

// 隊の並び：兵一人ずつの置き場所と種類を作る
// kind：'mixed'（前に鉄砲、中に槍、後ろに旗と騎馬の備え）・'spear'（槍の林）・'gun'（鉄砲の横列）・'bow'・'cavalry'（騎馬の塊）・'honjin'（陣幕の本陣）
function armyLayout(o, R) {
  const N = o.count || 300, w = o.w || 20, d = o.d || 10, kind = o.kind || 'mixed';
  const fieldRanks = o.fieldRanks === true && kind === 'spear';
  // 大軍は一つの描画の中で備えに分ける。小さな備・本陣・鉄砲列は元の並びを保つ。
  const parts = o.sonae || (!o.yose && !o._sonae && kind === 'mixed' && N >= 240 && w >= 24 && d >= 10
    ? Array.from({ length: 3 }, (_, i) => ({ ...jinkeiSlot(o.jinkei || '横陣', i, 3, w * 0.7, d * 0.5), count: Math.floor(N / 3) + (i < N % 3 ? 1 : 0), w: w * 0.26, d: d * 0.65 })) : null);
  if (parts) {
    const list = [];
    for (const p of parts) {
      const L = armyLayout({ ...o, ...p, sonae: null, kind: p.kind || 'mixed', _sonae: true }, R);
      for (const q of L.list) { q.lx += p.right || 0; q.lz += p.front || 0; list.push(q); }
    }
    const important = list.filter((q) => q.imp || q.k === 4);
    return { list: important.concat(list.filter((q) => !(q.imp || q.k === 4))), nImp: important.length };
  }
  const flagP = o.flagRate ?? (kind === 'cavalry' ? 0.95 : 0.15);   /* 11/20：絵の軍勢の徒も、旗は本物の兵の幟持ちに近い割合へ（0.85 では全員が旗で布の壁。戦が flagRate を決めた所はそのまま） */
  const S = [];
  const put = (lx, lz, k, x = {}) => S.push({
    lx, lz, k, helm: x.helm ?? (k === 3 || k === 5 || k === 6 ? 1 : (R() < 0.08 ? 1 : 0)),
    ex: x.ex ?? 0, flag: x.flag ?? (k === 4 || k === 6 ? 0 : (R() < flagP || SASHI_ALL && k !== K_PORTER ? 1 : 0)), yaw: x.yaw || 0, imp: k >= 3 && k !== K_PORTER ? 1 : 0, general: x.general,
  });
  // 四角の中に n 人を横の間 sx・縦の間 sz で前から詰める（入りきらなければ縦を詰める）
  const block = (n, x0, x1, z0, z1, k, sx, sz, f) => {
    if (n <= 0) return;
    const cols = Math.max(1, Math.min(n, Math.round((x1 - x0) / sx)));
    const rows = Math.ceil(n / cols);
    const gz = Math.min(sz, Math.max(0.5, (z1 - z0)) / rows);
    const ph = R() * 6;
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      const inRow = r === rows - 1 ? n - r * cols : cols;
      const cx = c + (cols - inRow) / 2;
      const lx = x0 + (cx + 0.5) * (x1 - x0) / cols + (R() - 0.5) * sx * (fieldRanks ? 0.08 : 0.35);
      const lz = z1 - (r + 0.5) * gz + Math.sin(lx * 0.23 + ph + r) * (fieldRanks ? 0.04 : 0.25) + (R() - 0.5) * gz * (fieldRanks ? 0.06 : 0.3);
      put(lx, lz, k, f ? f(r, c, rows) : {});
    }
  };
  const hw = w / 2, hd = d / 2;
  // K291：既存の人数から小者・陣夫へ振り分ける。戦列には混ぜず最後尾に置き、荷も既存の共有形で描く。
  const rearPorters = (n) => block(Math.min(n, Math.max(0, N - S.length)), -hw, hw, -hd, -hd + Math.min(2, d * 0.2), K_PORTER, 1.1, 1.0,
    () => ({ helm: 0, flag: 0 }));
  // 幟は大きく多く（kaito 11/2 Q「軍勢が少なくても旗がぶわっと並べば本物らしくなる」）：横 2.5m に一本・兵の一割半まで
  const nb = o.banners ?? Math.max(2, Math.min(20, Math.round(w / 2.5), Math.round(N * 0.15)));
  const banners = (z) => { for (let i = 0; i < nb; i++) put(-hw + (i + 0.5) * w / nb + (R() - 0.5) * (fieldRanks ? 0.08 : 0.8), z + (R() - 0.5) * (fieldRanks ? 0.06 : 0.5), 4); };
  // K291：共有形の長柄は5.4m。人の縮尺（平均約0.92倍）を補い、指定の短い槍はその倍率を優先する。
  const spearF = (r, c) => fieldRanks
    ? { ex: (1.06 + R() * 0.04) * (o.spearScale ?? 1), flag: (r + c) % 2 === 0 ? 1 : 0 }
    : { ex: (1.06 + R() * 0.06) * (o.spearScale ?? 1) };
  if (o.yose && (kind === 'mixed' || kind === 'cavalry') && N >= 12) {
    // 前列は一続きの騎馬横隊。中央の侍大将と両脇の旗本を、徒歩の林が追う。
    const cols = Math.max(3, Math.min(N - 5, 21, Math.floor(w / 1.35))) | 1;
    const nBanner = Math.min(36, Math.max(3, Math.floor(N * 0.16)), N - cols - 2);
    const centre = Math.floor(cols / 2);
    for (let i = 0; i < cols; i++) put((i - centre) * Math.min(1.45, w / cols), hd - 0.7, 5,
      { helm: 1, ex: i === centre ? 2 : 0, general: i === centre ? o.general : undefined });
    for (let i = 0; i < nBanner; i++) {
      const per = Math.max(3, Math.ceil(nBanner / 3)), row = Math.floor(i / per), c = i % per;
      put(-hw + (c + 0.5) * w / per, hd - 3.2 - row * Math.max(1.1, (d - 4) / 3), 4, { ex: i % 6 });
    }
    const yp = o.ownPorters && N >= 30 ? Math.round(N * (o.mix || MIX).porter * (kind === 'cavalry' ? 0.5 : 1)) : 0;
    rearPorters(yp);
    const rest = N - S.length;
    const guns = kind === 'mixed' ? Math.min(rest, Math.round(N * (o.mix || MIX).gun)) : 0;
    const bows = kind === 'mixed' ? Math.max(YUMI_OFF ? -N : 0, Math.min(rest - guns, Math.round(N * (o.mix || MIX).bow))) : 0;   // 弓は負にしない（負だと下の槍がその分増え、頼みより多く並ぶ）
    const rear = -hd + (yp ? Math.min(2, d * 0.2) + 0.8 : 0);
    block(guns, -hw, hw, rear, rear + 1.2, 1, 1, 1);
    block(bows, -hw, hw, rear + 1.3, rear + 2.3, 2, 1, 1);
    block(rest - guns - bows, -hw, hw, -hd + 2.4, hd - 3.4, 0, 0.95, 1, spearF);
  } else if (kind === 'spear') {
    banners(-hd + 0.5);
    put(0, hd - 0.2, 3); put(-hw * 0.5, hd - 0.2, 3);
    // 槍組の後ろにも荷を担ぐ小者（表の半分）と、組の後ろの列に徒歩の侍（大きな組だけ。槍ぶすまの列は替えない）
    const sp = o.ownPorters && N >= 60 && d >= 6 && !fieldRanks ? Math.round(N * (o.mix || MIX).porter * 0.5) : 0;
    rearPorters(sp);
    const sm = N >= 60 && !fieldRanks ? Math.round(N * 0.06) : 0;
    block(sm, -hw, hw, -hd + 0.9, -hd + 1.6, 3, 1.0, 0.7);
    block(N - S.length, -hw, hw, -hd + 1.7, hd - 1.0, 0, 0.95, 1.0, spearF);
  } else if (kind === 'gun' || kind === 'bow') {
    const k = kind === 'gun' ? 1 : 2;
    const nr = Math.max(1, Math.min(3, Math.floor(d / 2)));
    banners(-hd + 0.4);
    put(0, -hd + 1.4, 3); put(hw * 0.6, -hd + 1.4, 3);
    rearPorters(o.ownPorters && N >= 60 && d >= 4 ? Math.round(N * (o.mix || MIX).porter * 0.5) : 0);   // 玉薬・矢を運ぶ小者
    const n = N - S.length, per = Math.ceil(n / nr);
    for (let r = 0; r < nr; r++) {
      const z = hd - 0.4 - r * Math.min(2.2, (d - 1.5) / nr);
      block(Math.min(per, n - r * per), -hw, hw, z - 0.5, z + 0.5, k, Math.max(0.9, w / per), 1, () => ({ ex: k === 1 && r === 0 ? 1 : 0 }));
    }
  } else if (kind === 'cavalry') {
    // 騎馬は塊ごとに間を空け、塊の中は前後左右に詰める。後ろに徒の旗持ち
    const foot = Math.min(nb, 6);
    for (let i = 0; i < foot; i++) put(-hw + (i + 0.5) * w / foot, -hd + 0.4, 4);
    put(0, hd - 0.6, 5, { helm: 1 });
    rearPorters(o.ownPorters && N >= 30 ? Math.round(N * (o.mix || MIX).porter * 0.5) : 0);   // 馬方・小者
    const n = N - S.length;
    const clumps = Math.max(1, Math.round(w / 9));
    const cw = w / clumps;
    for (let c = 0; c < clumps; c++) {
      const m = Math.round(n / clumps) + (c === clumps - 1 ? n - Math.round(n / clumps) * clumps : 0);
      block(m, -hw + c * cw + 0.8, -hw + (c + 1) * cw - 0.8, -hd + 1.6, hd - 2.2, 5, 1.25, 2.7, () => ({ helm: R() < 0.6 ? 1 : 0 }));
    }
  } else if (kind === 'honjin') {
    // 真ん中に陣幕。中の奥に床几の大将、左右に並ぶ旗本。幕の後ろに旗の林、周りを槍の備えが囲む
    const jw = Math.min(16, w * 0.55), jd = Math.min(12, d * 0.55), jz = -hd * 0.1;
    o._maku = { w: jw, d: jd, z: jz };
    put(0, jz - jd / 2 + 1.8, 6, { flag: 0 });
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) put(sx * (jw / 2 - 1.6), jz - jd / 2 + 3.2 + i * 1.5, 3, { yaw: -sx * Math.PI / 2, flag: 1 });
    const nbj = Math.min(26, Math.max(6, Math.round(N * 0.14)));
    for (let i = 0; i < nbj; i++) put(-jw / 2 + (i % 13 + 0.5) * jw / 13 + (R() - 0.5) * 0.4, jz - jd / 2 - 1.2 - Math.floor(i / 13) * 1.4, 4);
    // 陣の裏に小荷駄（荷を担ぐ小者・陣夫）
    const hp = o.ownPorters !== false ? Math.round(N * (o.mix || MIX).porter * 0.6) : 0;
    rearPorters(hp);
    const rest = N - S.length;
    const front = Math.round(rest * 0.45), side = Math.round(rest * 0.2);
    block(front, -hw, hw, jz + jd / 2 + 1.5, hd, 0, 1.0, 1.0, spearF);
    block(side, -hw, -jw / 2 - 1.2, -hd, jz + jd / 2, 0, 1.0, 1.0, spearF);
    block(side, jw / 2 + 1.2, hw, -hd, jz + jd / 2, 0, 1.0, 1.0, spearF);
    block(rest - front - side * 2, -hw, hw, -hd, jz - jd / 2 - 3.2, 3, 1.1, 1.1);
  } else if (Math.min(w, d) < 7) {
    // 細長い列：長い辺の後ろに旗、前に鉄砲が一列（入る時だけ）、あとは槍
    const long = w >= d;
    const nb2 = Math.max(1, Math.round(Math.max(w, d) / 5));
    for (let i = 0; i < nb2; i++) { const t = (i + 0.5) / nb2 - 0.5; if (long) put(t * w, -hd + 0.3, 4); else put(-hw + 0.3, t * d, 4); }
    if (long && d >= 3) { const g = Math.min(Math.max(0, N - S.length), Math.round(N * (o.mix || MIX).gun)); block(g, -hw, hw, hd - 0.8, hd, 1, 1.1, 1, () => ({ ex: 1 })); }
    block(N - S.length, long ? -hw : -hw + 0.8, hw, -hd + (long ? 0.8 : 0), long && d >= 3 ? hd - 1.2 : hd, 0, 0.95, 1.0, spearF);
  } else {
    // 混ぜた備え（K291 の割合：army_mix.js）：少数の鉄砲と弓、長柄の列、徒歩侍、旗差と騎馬。陣夫は最後尾。
    //   小者・陣夫は後詰め（armyHost）の奥の列に置く。後詰めの無い隊だけ、ここで隊の後ろに荷を担ぐ列を作る
    const m = o.mix || MIX, own = o.ownPorters ?? N >= 30;
    const per = (v) => v / (1 - m.porter);   // 荷駄を後詰めへ回す隊は、戦う者だけで表の割合に
    const pick = (v) => Math.round(N * (own ? v : per(v)));
    const gunN = pick(m.gun), bowN = pick(m.bow), cav = N >= 120 && d >= 8 ? Math.min(16, pick(m.cavalry)) : 0;
    const porterN = own ? pick(m.porter) : 0;
    const nbx = o.banners ?? Math.max(2, Math.min(36, Math.round(w / 1.2), pick(m.banner)));
    for (let i = 0; i < nbx; i++) put(-hw + (i + 0.5) * w / nbx + (R() - 0.5) * 0.8, -hd + 0.4 + (R() - 0.5) * 0.5, 4);
    put(0, o.generalRear ? -hd + 3 : 0, 5, { helm: 1, general: o.general }); put(0.9, o.generalRear ? -hd + 2.2 : -0.8, 4); // 指定した備えの大将と馬印は槍の後ろ
    put(-hw * 0.3, -hd + 1.6, 3); put(hw * 0.3, -hd + 1.6, o.secondGeneral ? 5 : 3, { general: o.secondGeneral });
    // 組頭（兜と指物）は槍の列の間に散らす
    const chiefN = Math.max(0, pick(m.chief) - 3);
    for (let i = 0; i < chiefN; i++) put(-hw + (i + 0.5) * w / chiefN, hd - 3.9 - R() * 1.2, 3, { flag: 1 });
    const g1 = Math.ceil(gunN / 2);
    block(g1, -hw, hw, hd - 0.9, hd - 0.1, 1, Math.max(0.9, w / g1), 1, () => ({ ex: 1 }));
    block(gunN - g1, -hw, hw, hd - 2.2, hd - 1.2, 1, Math.max(0.9, w / (gunN - g1 || 1)), 1);
    block(bowN, -hw, hw, hd - 3.4, hd - 2.5, 2, Math.max(0.9, w / (bowN || 1)), 1);
    block(cav, -Math.min(hw, 6), Math.min(hw, 6), -hd + 1.0, -hd + 3.8, 5, 1.3, 2.6);
    const samN = Math.max(0, pick(m.samurai) - 2);
    const spN = Math.max(0, N - S.length - samN - porterN);
    const z0 = -hd + Math.max(cav ? 4.2 : 1.2, porterN ? Math.min(2, d * 0.2) + 0.8 : 0), z1 = hd - 3.6, zs = z0 + (z1 - z0) * Math.min(0.45, samN / Math.max(1, samN + spN));
    block(samN, -hw, hw, z0, zs, 3, 1.0, 1.0);
    block(spN, -hw, hw, zs, z1, 0, 0.95, 1.0, spearF);
    rearPorters(porterN);
  }
  // 塊の縁を崩す：縁の兵は前後左右に散り、ところどころ列から遅れた者・後ろへ下がった者がいる（長方形の塊に見えないように）
  if (kind !== 'honjin' && !o.yose && !fieldRanks) {
    for (const q of S) {
      if (q.imp || q.k === 4 || q.k === K_PORTER) continue;
      const ex = Math.abs(q.lx) > hw - 1.6, ez = Math.abs(q.lz) > hd - 1.3;
      if (ex || ez) { q.lx += (R() - 0.5) * 2.2; q.lz += (R() - 0.5) * 1.6; }
      const r = R();
      if (r < 0.03) q.lz -= hd * 0.6 + R() * 5;                                   // 後ろへ遅れた者
      else if (r < 0.045) q.lx += (q.lx >= 0 ? 1 : -1) * (1.5 + R() * 3);        // 横へはみ出した者
    }
  }
  // 大事な者（旗持ち・侍・騎馬・大将）を先に、残りは混ぜる。遠くで数を間引く時に、旗と騎馬が残るように
  const imp = S.filter((s) => s.imp || s.k === 4), rest = S.filter((s) => !(s.imp || s.k === 4));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return { list: imp.concat(rest), nImp: imp.length };
}


export { armyLayout, soldierGeo, clothGeo, soldierTint, horseGeo, horseGeoX3, armyPart, armyViewTest, frontKeep, lowKeep, hostGeo };
