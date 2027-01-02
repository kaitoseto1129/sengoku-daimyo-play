// K1538 一揆の得物（12/31 クラウドさ）：長島の門徒だけが b_nagashima.js の中で竹槍・薙刀・鎌・鍬を
// Blender の形（tools/k1538_emono.py・asset_ikki_emono.js）に替えていたのを、皆が通る一か所にした。
// 長島（enemyGroup の兵）も、部隊（butai.js・look.ikkiEmono）で立つ越前・木ノ芽の一揆の兵も、ここを呼ぶ。
// 形は種ごとに一つだけ作って使い回し（毎コマ new しない）、兵の材質 MAT の型＝兵の束で描く（描く回数は増えない）。
// ?k1231em=0 で前（長島は自前の形・部隊の一揆は普通の槍のまま）。
import * as THREE from 'three';
import { MAT, P } from './units_model.js';
import { EMONO } from './asset_ikki_emono.js';

export const K1231EM = typeof location === 'undefined' || !/[?&]k1231em=0(&|$)/.test(location.search || '');
export const EMONO_KEYS = ['takeyari', 'naginata', 'kama', 'kuwa'];

const GEO = {};
function emonoGeometry(key) {
  if (GEO[key]) return GEO[key];
  const D = EMONO[key], u8 = (b) => { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
  const pos = new Float32Array(u8(D.P).buffer), nor = new Float32Array(u8(D.N).buffer), C = u8(D.C), K = u8(D.K);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  P(g, 0xffffff, {});
  const col = g.attributes.color, c2 = g.attributes.col2, mtl = g.attributes.mtl, c = new THREE.Color();
  for (let i = 0; i < K.length; i++) {
    c.setRGB(C[i * 3] / 255, C[i * 3 + 1] / 255, C[i * 3 + 2] / 255, THREE.SRGBColorSpace);
    col.setXYZ(i, c.r, c.g, c.b); c2?.setXYZ(i, c.r, c.g, c.b); mtl?.setX(i, K[i] * 9 + 0.25 * 0.9);
  }
  g.computeBoundingSphere();
  return (GEO[key] = g);
}
/** 得物の形を一つ（Group の中に兵の材質の Mesh 一つ） */
export function emonoGeo(key) {
  const root = new THREE.Group(); root.add(new THREE.Mesh(emonoGeometry(key), MAT)); return root;
}

const EMPTY_WEAPON = new THREE.BufferGeometry();
EMPTY_WEAPON.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
const NO_DRAW = new THREE.MeshBasicMaterial({ visible: false });
/** 共通の構えと当たりは槍・刀のまま、描く武器だけを替える。obj は emonoGeo の物か、戦の自前の形 */
export function swapWeapon(u, obj) {
  if (!u?.wpn || !obj) return false;
  u.wpn.geometry = EMPTY_WEAPON; u.wpn.onBeforeRender = THREE.Object3D.prototype.onBeforeRender; u.wpn.userData.lod = null; u.wpn.userData.flex = null;
  for (const child of u.wpn.children) child.visible = false;
  u.wpn.material = NO_DRAW;   // 空の形を一人一回ずつ描かない（子の得物は描く）
  u.wpn.add(obj);
  return true;
}
/** 部隊（butai.js）の一揆の兵：槍の足軽だけを竹槍（四人に三人）か薙刀（四人に一人）へ。鉄砲・弓・旗・侍・将は替えない */
export function ikkiArmButai(made) {
  if (!K1231EM) return 0;
  let n = 0;
  for (let i = 0; i < made.length; i++) if (ikkiArmOne(made[i], i)) n++;
  return n;
}
/** 一人ずつ（units.js spawnSteps の一か所＝部隊も enemyGroup も通る・12/31 17 UTC クラウドさ）。look.ikkiEmono の槍の足軽だけ */
export function ikkiArmOne(u, i = 0) {
  if (!K1231EM || !u || u.type !== 'ashigaru' || u.banner || u.keep || u.wpn?.userData?.ikkiEm) return false;
  if (!swapWeapon(u, emonoGeo(EMONO_KEYS[(u.id ?? i) % 4 === 3 ? 1 : 0]))) return false;
  u.wpn.userData.ikkiEm = 1; return true;
}
