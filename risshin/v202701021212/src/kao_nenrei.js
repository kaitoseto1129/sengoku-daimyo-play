// K1532（kaito 12/25「顔は普通に年齢に分けて作ればいい」）：今は全員が同じ顔の絵（MakeHuman の若者の肌一枚）で、蘭丸（18）まで中年に見えた。
//   顔を年齢で四つに分ける：0 少年（〜17）・1 若者（18〜25）・2 壮年（26〜45）・3 老年（46〜）。
//   絵：MakeHuman の年齢ごとの肌（young・middleage・old。CC0）から作った「その年の肌 ÷ 若者の肌」の絵（tools/kao_nenrei.py・src/bin/tex/kao_nenrei.jpg.bin・1024 角に四升）を、
//       共通の体（K697・K705）の顔の升に掛ける。今の顔の作り（日焼け・型ごとの肌・髭・皺・影の中の照り返し）はそのまま上に乗る。
//   当て方：名のある武将はその戦の年 − 生年（名簿 bushou_roster.js。戦の年が分からなければ今までの顔の年）。名の無い兵は割合（少年 4%・若者 30%・壮年 48%・老年 18%）。
//   少年は髭と剃り跡を消し、若者は髭を薄く、老年は髪と髭を白髪まじりに。
//   材質は年ごとに一つ足すだけで、描き方（プログラム）は年に関わらず一つ（升の場所は uniform）。?kaonen=1 で入（既定は切＝前のまま）。
import * as THREE from 'three';
import { GENERALS } from './units_data.js';
import { rosterOf, BATTLE_YEAR } from './bushou_roster.js';
import { BUSHO } from './generals_data.js';   // 12/31 名簿に無い人の生年（武将の帳の二つ目の欄）
import { bornAny } from './shijitsu_jinbutsu.js';

export const NENREI_ON = typeof location !== 'undefined' && /[?&]kaonen=1(&|$)/.test(location.search);
const GRAY = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); GRAY.needsUpdate = true;
const UT = { value: GRAY };   // 絵が読めるまでは 0.5（＝そのまま）
let asked = false;
function load() {
  if (asked) return; asked = true;
  (async () => {
    try {
      const r = await fetch(new URL('./bin/tex/kao_nenrei.jpg.bin', import.meta.url)); if (!r.ok) return;
      const bm = await createImageBitmap(new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }), { imageOrientation: 'none' });
      const t = new THREE.Texture(bm); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
      UT.value = t;
    } catch (e) { /* 読めなければ前のまま */ }
  })();
}
export const nenreiCls = (age) => age < 18 ? 0 : age < 26 ? 1 : age < 46 ? 2 : 3;
// その戦の年（分からなければ 0）
function battleYear() {
  const b = globalThis.__game && globalThis.__game.battle, id = (b && b.def && b.def.id) || '';
  if (b && b.def && b.def.year) return b.def.year;
  if (BATTLE_YEAR[id]) return BATTLE_YEAR[id];
  // 12/31 もしも編の照らし（docs/specs/shijitsu/README.md）：もしも編の十五戦は def.year も BATTLE_YEAR も無く、関ヶ原・大坂の外は年 0 になり、顔が固まった年のままだった。
  //   battle.js が戦の一覧の年（「永禄三年（1560）」）から置く __battleYear を使う（?kaonen=1 の時だけ働く・既定は切のまま）
  if (SJ1231 && globalThis.__battleYear > 1400) return Math.floor(globalThis.__battleYear);
  if (/sekigahara|kuisegawa|k0[1-6]_/.test(id)) return 1600;
  if (/osaka|domyoji|yao_wakae|imafuku|sanadamaru|x15_|k(0[7-9]|1\d)_/.test(id)) return 1615;
  return 0;
}
// 名のある武将の、その戦の時の年
// 12/31 もしも編の照らし：名簿（bushou_roster.js）で生年が空か、名簿に行の無い六人。通説の生年（『国史大辞典』ほか・諸説は docs/specs/shijitsu/README.md）。
//   名簿の行は替えない（名簿の空は諸説の跡の見込み）。顔の年を分ける時（?kaonen=1）だけ使う。?sj1231=0 で前
const SJ1231 = typeof location === 'undefined' || !/[?&]sj1231=0(&|$)/.test(location.search);
const BUSHO_ALIAS = { 豊臣秀吉: '羽柴秀吉' };   // 帳では羽柴の名で一行
export function nenreiAge(name) {
  const p = rosterOf(name), y = battleYear(), g = GENERALS[name];
  const born = (p && p.born) || (SJ1231 && (BUSHO[name] || BUSHO[BUSHO_ALIAS[name]] || [])[1]) || 0;
  if (born && y) return Math.max(12, Math.min(80, y - born));
  // 司令塔 12/30（?jinbutsu=1）：名簿に無いほかの編の武将も、武将の表・K703 の表の生年でその戦の年にする（shijitsu_jinbutsu.js）
  const b2 = bornAny(name, p, y);
  if (b2 && y) return Math.max(12, Math.min(80, y - b2));
  return (g && g.face && g.face.age) || 32;
}
// 名の無い兵：人ごとに決まる割合（少年 4%・若者 30%・壮年 48%・老年 18%）
export function nenreiClsOf(id) {
  const x = Math.abs(Math.sin((id | 0) * 12.9898 + 4.1) * 43758.5453) % 1;
  return x < 0.04 ? 0 : x < 0.34 ? 1 : x < 0.82 ? 2 : 3;
}
const MATS = new Map();
const OFF = [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]];
// mesh：顔の付いた共通の体（K697・K705）。ほかの顔の手当て（kaoWrap・k718Face・kaoZa）の後に呼ぶ
export function nenreiWrap(mesh, cls, age = 30) {
  if (!NENREI_ON || !mesh || !mesh.isSkinnedMesh || !mesh.material || Array.isArray(mesh.material)) return false;
  load();
  const cur = mesh.material, base = cur.userData && cur.userData.nnBase ? cur.userData.nnBase : cur;
  if (!base.map) return false;
  const grey = cls === 3 ? Math.round(Math.max(0, Math.min(1, (age - 44) / 22)) * 4) / 4 : 0;
  const key = base.uuid + '|' + cls + '|' + grey;
  let m = MATS.get(key);
  if (!m) {
    const U = { uNnT: UT, uNnO: { value: new THREE.Vector2(OFF[cls][0], OFF[cls][1]) } };
    m = base.clone();
    m.userData = { ...base.userData, nnBase: base, nnCls: cls };
    const pre = base.onBeforeCompile, preKey = base.customProgramCacheKey ? base.customProgramCacheKey() : '';
    const hair = cls === 0 ? 0 : cls === 1 ? 0.4 : 1;   // 髭の濃さの掛け
    m.onBeforeCompile = (sh, r) => {
      if (pre) pre.call(base, sh, r);
      Object.assign(sh.uniforms, U);
      // 前の手当ての髭・剃り跡・皺・髪の色を、年に合わせて写し替える（元の uniform は人をまたいで使い回すので書き換えない）
      const u = sh.uniforms;
      if (u.uKBeard) { const v = u.uKBeard.value; u.uKBeard = { value: new THREE.Vector4(v.x * hair, v.y * hair, v.z * hair, cls === 0 ? 0 : v.w * (cls === 1 ? 0.6 : 1)) }; }
      if (u.uKAge && cls < 2) { const v = u.uKAge.value; u.uKAge = { value: new THREE.Vector2(0, cls === 0 ? 0 : v.y * 0.5) }; }
      // 顔の形（k718 の頭の形の uniform）：少年は顎とえらを細く短く・眉を細く、若者は少し細く、老年は頬をこけさせる
      if (u.uKHead && cls < 2) { const v = u.uKHead.value; u.uKHead = { value: new THREE.Vector4(v.x * (cls === 0 ? 0.97 : 1), v.y * (cls === 0 ? 0.84 : 0.94), v.z * (cls === 0 ? 0.86 : 0.96), v.w * (cls === 0 ? 0.9 : 1)) }; }
      if (u.uKBrow && cls === 0) { const v = u.uKBrow.value; u.uKBrow = { value: new THREE.Vector2(v.x * 0.62, v.y * 0.4) }; }
      if (u.uKSkin && cls === 0) u.uKSkin = { value: u.uKSkin.value.clone().multiplyScalar(1.06) };
      if (u.uKAge && cls === 3) { const v = u.uKAge.value; u.uKAge = { value: new THREE.Vector2(Math.max(v.x, 0.85), Math.max(v.y, 0.45 + 0.3 * grey)) }; }
      if (u.uKHair && grey > 0) u.uKHair = { value: u.uKHair.value.clone().lerp(new THREE.Color(0x8a8780), grey * 0.75) };
      if (u.uKaoT) { const v = u.uKaoT.value; u.uKaoT = { value: new THREE.Vector4(v.x * (cls === 0 ? 0.8 : 1), v.y * (cls === 0 ? 0.4 : cls === 1 ? 0.75 : 1), v.z * hair, cls === 0 ? 0 : v.w * (cls === 1 ? 0.6 : 1)) }; }
      if (u.uKaoAge) u.uKaoAge = { value: cls === 0 ? 0.1 : cls === 1 ? Math.min(u.uKaoAge.value, 0.4) : cls === 2 ? u.uKaoAge.value : Math.max(u.uKaoAge.value, 0.95) };
      if (u.uKbHair) { const v = u.uKbHair.value; u.uKbHair = { value: new THREE.Vector4(v.x * hair, v.y * hair, cls === 0 ? 0 : v.z * (cls === 1 ? 0.6 : 1), v.w) }; }
      if (sh.vertexShader.includes('#include <begin_vertex>') && sh.fragmentShader.includes('#include <color_fragment>')) {
        sh.vertexShader = 'varying vec2 vNnU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vNnU = uv;');
        sh.fragmentShader = 'varying vec2 vNnU; uniform sampler2D uNnT; uniform vec2 uNnO;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vNnU.x > 0.004 && vNnU.x < 0.496 && vNnU.y > 0.004 && vNnU.y < 0.496) diffuseColor.rgb *= pow(texture2D(uNnT, vNnU + uNnO).rgb * 2.0, vec3(2.2));`);
      }
    };
    m.customProgramCacheKey = () => preKey + '|nn';
    MATS.set(key, m);
  }
  mesh.material = m;
  return true;
}
// 人ひとり（humans_runtime.js makeHuman の終わり）：顔の付いた体を探して年の絵を掛ける
export function nenreiHuman(h, u, L) {
  if (!NENREI_ON || !h || !h.model) return;
  const nm = typeof (L && L.face) === 'string' && L.face.startsWith('g:') ? L.face.slice(2) : (u && u.name && GENERALS[u.name] ? u.name : '');
  const age = nm ? nenreiAge(nm) : -1, cls = nm ? nenreiCls(age) : nenreiClsOf(u ? u.id : 0);
  const seen = new Set();
  const one = (o) => { if (o && o.isSkinnedMesh && !seen.has(o)) { seen.add(o); nenreiWrap(o, cls, nm ? age : [15, 22, 35, 56][cls]); } };
  if (h.parts) { one(h.parts.k697); one(h.parts.k705); }
  h.model.traverse((o) => { if (o.isSkinnedMesh && (o.name === 'k705' || o.name === 'k697')) one(o); });
  h.nenrei = cls;
}
