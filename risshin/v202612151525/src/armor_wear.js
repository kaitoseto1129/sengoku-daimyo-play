import * as THREE from 'three';
import { S } from './settings.js';
import { boneHolder } from './humans_bones.js';
// youken B2（12/04 クラウドせ・kaito「血が出ない・グロさが無い」）：体の血の跡は胸に点が九つ（暗い茶・薄い）で、新しい具足（kacchu2 の板の胴）の内に隠れて見えなかった。
//   血の跡だけ胴の外へ出る広い殻（胸から腰）に、濡れた赤黒い飛び散りと垂れる筋の絵で付ける。?b2blood=0 で前
const B2 = typeof location === 'undefined' || !/[?&]b2blood=0(&|$)/.test(location.search);

// 戦の傷は一人三枚まで。絵・形・材質は全員で共有し、当たる時だけ部品を足す。
let shared = null;
let programSamples = null;
function resources() {
  if (shared) return shared;
  const shape = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 8; i++) {
    const y = 1.04 + j * 0.045, a = (i / 8 - 0.5) * 1.0;
    const r = 0.218 + (y - 1.04) * 0.15;
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.8 + 0.007);
    uv.push(i / 8, j / 4);
    if (j < 4 && i < 8) { const n = j * 9 + i; idx.push(n, n + 1, n + 9, n + 1, n + 10, n + 9); }
  }
  shape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(idx); shape.computeVertexNormals();
  // B2：血だけの殻（胸の上から腰の下まで・胴の板より外）
  const bshape = new THREE.BufferGeometry(), bp = [], bu = [], bi = [];
  for (let j = 0; j <= 6; j++) for (let i = 0; i <= 10; i++) {
    const y = 0.9 + j * 0.07, a = (i / 10 - 0.5) * 1.5;
    const r = 0.262 + (y - 0.9) * 0.08;
    bp.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.84 + 0.012);
    bu.push(i / 10, j / 6);
    if (j < 6 && i < 10) { const n = j * 11 + i; bi.push(n, n + 1, n + 11, n + 1, n + 12, n + 11); }
  }
  bshape.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  bshape.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2));
  bshape.setIndex(bi); bshape.computeVertexNormals();
  const materials = {};
  for (const kind of ['scar', 'mud', 'blood']) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    if (kind === 'scar') {
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const x = 28 + i * 22, y = 98 - i * 23;
        ctx.strokeStyle = '#241b15'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 19, y - 20); ctx.stroke();
        ctx.strokeStyle = '#998776'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + 1, y - 1); ctx.lineTo(x + 18, y - 19); ctx.stroke();
      }
    } else if (kind === 'blood' && B2) {
      // 斬り口から飛んだ濡れた血：大きな塊・細かい飛沫・下へ垂れる筋（絵は上下を返して貼られるので、canvas の下へ描く筋がそのまま下へ垂れる）
      let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const blob = (x, y, r, col, al) => { ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r, r * (0.55 + rnd() * 0.4), rnd() * 3, 0, Math.PI * 2); ctx.fill(); };
      for (let i = 0; i < 5; i++) blob(34 + rnd() * 60, 34 + rnd() * 40, 9 + rnd() * 12, '#3a0705', 0.82);
      for (let i = 0; i < 40; i++) blob(18 + rnd() * 92, 16 + rnd() * 70, 1 + rnd() * 3.2, '#4e0a06', 0.85);
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const x = 30 + rnd() * 70, y = 40 + rnd() * 30, L = 20 + rnd() * 50;
        ctx.globalAlpha = 0.8; ctx.strokeStyle = '#3f0806'; ctx.lineWidth = 2 + rnd() * 3;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 6, Math.min(124, y + L)); ctx.stroke();
        blob(x, Math.min(124, y + L), 2.2 + rnd() * 1.5, '#3a0705', 0.85);
      }
      for (let i = 0; i < 4; i++) blob(40 + rnd() * 50, 40 + rnd() * 35, 4 + rnd() * 6, '#6a120c', 0.55);   // 新しい濡れの照り（明るめの赤）
    } else {
      ctx.fillStyle = kind === 'blood' ? '#49201b' : '#51432e';
      const n = kind === 'blood' ? 9 : 26;
      for (let i = 0; i < n; i++) {
        const x = 20 + (i * 37 % 87), y = 20 + (i * 53 % 87), r = kind === 'blood' ? 2 + i % 4 : 4 + i % 8;
        ctx.globalAlpha = kind === 'blood' ? 0.65 : 0.5;
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.65, i, 0, Math.PI * 2); ctx.fill();
      }
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    // forceSinglePass：透明で両面の材質は three が裏・表の二度描きにし、毎コマ needsUpdate を立てて program を取り直す（携帯で毎秒二千回・ゴミの元。10/19 測って直す）。板の汚れは一度でよい
    materials[kind] = new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.08, depthWrite: false, roughness: kind === 'blood' && B2 ? 0.45 : 1, side: THREE.DoubleSide, forceSinglePass: true });
  }
  for (const mat of Object.values(materials)) mat.userData.unitBatch = true;
  shared = { shape, bshape: B2 ? bshape : shape, materials };
  return shared;
}

// 最初の被弾で絵三枚・形・材質・描き方をまとめて作らず、開戦前の支度へ渡す。
export function* armorProgramSamples(renderer) {
  const r = resources();
  if (!programSamples) programSamples = Object.values(r.materials).map(material => new THREE.Mesh(r.shape, material));
  // 呼び手が一枚ごとにコマを明ける。三枚の転送を一度に重ねない。
  for (const sample of programSamples) {
    renderer.initTexture(sample.material.map);
    yield sample;
  }
}

// 戦を替えても使う。片付けと絵の整理で共有素材を返さない。
export function sharedArmorResources() { return shared ? [shared] : []; }

// 矢もこの入れ物へ。軽い体と骨のある体を替えても、甲冑と一緒に動く。
export function armorFrame(u) {
  if (!u.armorWear) {
    const root = new THREE.Group(); root.matrixAutoUpdate = false;
    root.userData.armorWear = true;   // やり直しの後、今の控えでない入れ物を外す印（battle_retry.js F44STD）
    u.armorWear = { root, scar: null, mud: null, blood: null };
  }
  syncArmorWear(u);
  return u.armorWear.root;
}

export function syncArmorWear(u, hideBlood = false) {
  const w = u.armorWear;
  if (!w) return;
  const h = u.human, human = h?.root.visible && h.wearFit && h.bones.Spine1;
  const parent = human || u.body;
  if (!parent) return;
  if (w.root.parent !== (human ? boneHolder(human) : parent)) {
    parent.add(w.root);
    if (human) w.root.matrix.copy(h.wearFit); else w.root.matrix.identity();
    w.root.matrixWorldNeedsUpdate = true;
  }
  // 画質「低」（携帯）は 12m の内だけ（その先の泥と傷は一、二画素。一人一回ずつ描いていた）
  w.root.visible = u.isPlayer || u.camD == null || u.camD < (26);
  if (w.blood) { w.blood.visible = !hideBlood && S.blood !== 'off'; w.blood.scale.x = S.blood === 'low' ? 0.65 : 1; }
}

export function markArmor(u, kind, src, hideBlood = false) {
  if (!u?.body || u.isStruct || u.type === 'dummy' || u.type === 'porter' || (kind === 'blood' && (hideBlood || S.blood === 'off'))) return;
  // 11/8 critic60（四6・八1・木津 27）：骨の無い軽い体では血の板が体から離れ、赤い四角の塊が浮いて見えた。血の跡は骨のある人の体だけに付ける
  if (kind === 'blood' && !(u.human?.root?.visible && u.human.wearFit)) return;
  const root = armorFrame(u), w = u.armorWear;
  if (w[kind]) return;
  const r = resources(), m = new THREE.Mesh(kind === 'blood' ? r.bshape : r.shape, r.materials[kind]);
  const a = src?.pos ? Math.atan2(src.pos.x - u.pos.x, src.pos.z - u.pos.z) - u.heading : (u.id % 3 - 1) * 0.3;
  m.rotation.y = a;
  if (kind === 'mud') m.position.y = -0.12;
  else if (kind === 'blood') m.position.y = B2 ? 0 : 0.06;
  root.add(m); w[kind] = m;
  syncArmorWear(u, hideBlood);
}
