// 12/12 クラウド F17（1.11 透ける兵・?sukemon=2）：手前の帯（slab）の抜きで、壁・門扉の奥の兵が透けるのを、視界を狭めずに止める。
//   兵の居場所を小さな絵（画面の四分の一の大きさ・兵一人を箱一つ・描くのは一度だけ）に奥行きで描いておき、
//   帯で抜く画素のうち「その画素の奥に兵がいる」所だけ抜かずに残す（player.js の camNear の継ぎ足し）。画面の端の手前の壁・門扉は前の通り抜く。
//   兵の形・色・大きさは変えない（描く順・深さの扱いだけ）。?sukemon=2 の時だけ組み、既定は切（何も描かない・shader も前のまま）。
import * as THREE from 'three';

// 12/18 クラウド F17（1.11 透ける兵・門・櫓門・路地・?f17maru=1・既定は切）：?sukemon=2 の残り二つを直す形。
//   ①残した壁の縁が「兵の箱の形の四角い段」に欠けて見えた → 兵一人を箱でなく、カメラを向いた角の丸い札（縁へ向けて濃さが滑らかに落ちる）で描き、
//     濃さが半分の線で壁を残す。小さな絵を滑らかに読むと線が段にならず、本人の周りの楕円の抜きと同じ丸い縁になる（絵の大きさは 1/4 のまま・読む回数も一回のまま）。
//   ②四十 m より遠い兵は絵に入らず、柵・門の奥で透けたままだった（花倉）→ 五十八 m まで入れる（人数の上限 400 は同じ）。
//   ?f17maru=1 だけで ?sukemon=2 の形も入る。兵の形・色・大きさは変えない。
// 12/18 F19：九つの家の同じ根の直し（?f19suke=1）は司令塔の振りでこの旗に寄せた（札一枚＝三角 2 枚で、F19 の丸い筒より軽い）。?f19suke=1 は同じ物の別名として残す
// 12/12 F17 の続き：兵の居場所の絵を滑らかに読む（LinearFilter）。近い四画素を混ぜて読むので、残す壁の縁が四画素の段でなく斜めにならされる（読む回数は同じ一回・重さは増えない）。&sukefuchi=0 で前の段のまま
// 12/19 F19（司令塔「残す側の選び方で直せるか」・?f19kado=1/2・?f17maru=1 の中・既定は切）：残した壁の上の縁を一本に（本人より高い所の兵の高さの分を、画素ごとの兵でなく 16m 内の兵の一番高い分で一律に上げる＝岩石城の二段の縁）・
//   手前の兵の札が奥の兵を隠して壁に穴が開く所（一番近い兵が壁の 4m 内の手前・一番奥の兵が 14m より奥）を残す（岩石城の小窓の穴）。=2 はさらにカメラの 2m 内の壁は残さない（佐和山の前の狭さ）
// 12/19 F19（司令塔「長篠城の開いた門扉の斜めの板が宙の切れ端で残る」・?f19tobira=1・?f17maru=1 の中・既定は切）：見る向きとほぼ平らな面（開いた門扉・路地の脇の壁を斜めから見る所）は、
//   兵の札で一部だけ残すと札の形の切れ端になるので、残さない（前の通り丸ごと抜く）。面の向きは画素の奥行きの傾き（dFdx・dFdy）で見る
// 12/20 F19（?f19tooku=1・?f17maru=1 の中・既定は切）：壁から 14m より奥の兵でも 40m まで壁を残す（上杉 小田原 u04 で近い柵の 15〜20m 奥の兵が透けた。14m の決めは一宮の細い柱を止めるため）
// 12/23 クラウド F87（?f87suke=1・?f17maru=1 の中・既定は切）：見せの兵（crowd_vat.js の VAT_GHOST・Unit を持たない束の兵）も兵の札に入れる。
//   札は army.units だけだったので、塀・柵の奥に立つ見せの兵の前の壁は帯で抜け、見せの兵が透けた（野田・福島の冠木門の脇の板塀の奥の列）
// 12/23 F87 ?f87suke=2（司令塔「門の木組みで覆わない版」）：=1 と同じだが、カメラが門（gap_probe の冠木門・薬医門・櫓門）の組の中か脇（門の半幅＋4m 内）に居る間は、見せの兵を札にも門の組の選びにも入れない
//   （=1 は岩村の見下ろしで、門の木組みが組ごと残って画面の上半分を覆った。門の外の塀・柵の前〔有岡〕は =1 と同じに残す）
// 12/24 F76（1.11 透ける兵・F17 の代わり）：?f17maru・?f87suke に実行時の口（globalThis.__apx.f17maru・__apx.f87suke・F58 の __apx.f58sao と同じ型）を足す。
//   URL と OR。既定（URL も __apx も無し）の動きは前と同じ。値が変わった時だけ f17Sync() が作り直し、F17VER を一つ進める（player.js が材質の鍵に入れて組み直す・下の札の絵も作り直す）
const Q17 = typeof location !== 'undefined' ? location.search : '';
const APX17 = () => globalThis.__apx || {};
export let MARU = false, LANE2 = false, KADO = false, KADO2 = false, TOOKU = false, F87 = false, F87V = 0, TOBIRA = false, F17VER = 0, KABE = false, KABE2 = false;
let F17SIG = null;
const F17HOOKS = [];
export const onF17Sync = (f) => { F17HOOKS.push(f); };
export function f17Sync() {
  const A = APX17(), m = /[?&](f17maru|f19suke)=1/.test(Q17) || !!A.f17maru;
  const v = !m ? 0 : /[?&]f87suke=2/.test(Q17) ? 2 : /[?&]f87suke=1/.test(Q17) ? 1 : (+A.f87suke === 2 ? 2 : +A.f87suke === 1 ? 1 : 0);
  const sig = (m ? 1 : 0) * 10 + v;
  if (sig === F17SIG) return false;
  const first = F17SIG === null; F17SIG = sig;
  MARU = m;
  LANE2 = MARU || /[?&]sukemon=2/.test(Q17);
  KADO = MARU && /[?&]f19kado=[12]/.test(Q17);
  KADO2 = KADO && /[?&]f19kado=2/.test(Q17);
  TOOKU = MARU && /[?&]f19tooku=1/.test(Q17);
  F87V = v; F87 = v > 0;
  TOBIRA = MARU && /[?&]f19tobira=1/.test(Q17);
  KABE = MARU && /[?&]f19kabe=1/.test(Q17);   // 12/25 F19 ?f19kabe=1（既定は切）：床・足場・土手の上など横向きの面も、奥に兵が居れば帯で抜かずに残す（player.js）
  KABE2 = MARU && /[?&]f19kabe=2/.test(Q17);   // 12/27 F19 ?f19kabe=2（既定は切）：板（形一つ・並べた一本・束ねた一部品）ごとに、カメラ→兵の線が箱を通れば丸ごと残す（f19_kabe2.js・docs/specs/f19_kabe2_1227.md）
  NEAR2 = MARU ? 58 * 58 : 40 * 40;
  if (MARU) globalThis.__F19KUMI = KUMI;
  if (!first) { F17VER++; if (target) { target.dispose(); target = null; mesh = null; scene = null; } }
  for (const f of F17HOOKS) { try { f(); } catch (e) { /* 片方が組めなくても続ける */ } }
  return true;
}
export const FUCHI = typeof location === 'undefined' || !/[?&]sukefuchi=0/.test(location.search);
export const SOLD_FAR = 60;   // 奥行き（m）を 0〜1 に詰める幅。8bit で 0.24m 刻み
export const CAM_NEAR_SOLD = { value: null };
export const CAM_NEAR_SOLD_SIZE = { value: new THREE.Vector2(1, 1) };

const MAX = 400; let NEAR2 = 40 * 40;
let aC = null, aS = null, aF = null;
// 12/19 F19：遠い兵の札を横へ広げる手は止めた（細い柱が残った）。壁から 14m より奥の兵では壁を残さない（player.js）
const FOOT0 = { value: 0 };
// 12/19 F19（司令塔の決め「柵・門の部材に印を付け、貫を残す時はその柱も残す＝残す単位を部材の組ごと」）：
//   門と横木のある柵（gap_probe.js が置き場を残す）のうち、カメラから見て奥に兵が居る物を「組」として四つまで選び、
//   その組の中の面（柱・貫・屋根）は ?sukemon=1 と同じく本人の周りの楕円の外を丸ごと残す（player.js）。兵の前だけ残って貫が帯で浮くのを止める
// 12/23 F19：?f19kado・?f19tobira・?f19tooku の値（x＝壁を残す上限の一律の足し・y＝道具の比べ用の切り替え 1＝旗の切と同じ）。F17 の ?f17hari=2・?f17kabu が組の w（門の上の高さ）を使うので分けた
export const CAM_NEAR_F19 = { value: new THREE.Vector4() };
export const CAM_NEAR_KABE = { value: 1 };   // 12/25 F19 ?f19kabe：入・切（道具の同じコマの比べ用に __f19kabeOff で 0）
export const CAM_NEAR_KUMI = { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] };
const KUMI = { tok: null, gates: [], walls: [] };
globalThis.__F19KUMI_APX = KUMI;   // 12/24 F76：実行時の口のための同じ入れ物（gap_probe.js は __apx.f17maru がある時だけ使う）
// 12/24 F51（?f51leak=1 の時だけ）：KUMI.tok（戦の組み立ての入れ物 __K665）→ owner → 前の戦（Battle）が、題へ戻った後も丸ごと残った（旗の全部入り・携帯の道で毎戦。?f17maru 一本で出る・写しの根からの道はこれ一本）。
//   戦の片付けで空にする（次の戦の組み立てで新しい入れ物に替えて入れ直すので、門と柵の置き場は同じ）
if (MARU && typeof location !== 'undefined' && !/[?&]f51leak=0(&|$)/.test(location.search)) (globalThis.__f51leakHooks ||= []).push(() => { KUMI.tok = null; KUMI.gates.length = 0; KUMI.walls.length = 0; GH_ALL.length = 0; });   // GH_ALL：?f87suke の時、門の組の選びの兵の写し（前の戦の兵→組の onArrive→Battle）
function kumiZones(cam, units, self) {
  const Z = CAM_NEAR_KUMI.value, cx = cam.position.x, cz = cam.position.z; let n = 0;
  const near = []; for (const u of units) { if (!u || u === self || !u.pos || !u.alive) continue; const dx = u.pos.x - cx, dz = u.pos.z - cz, d2 = dx * dx + dz * dz; if (d2 < 30 * 30) near.push(u); }
  const add = (x, z, r, top = null) => { if (n < 4) Z[n++].set(x, z, r, top == null ? 0 : top + 1000); };   // w：冠木の上の端の高さ＋1000（0＝無し・12/19 F17 ?f17hari=2）
  if (near.length) {
    for (const g of KUMI.gates) {
      if (n >= 4) break;
      const gx = g.x - cx, gz = g.z - cz, gd = Math.hypot(gx, gz); if (gd > 16 || gd < 0.01) continue;
      for (const u of near) {
        const ux = u.pos.x - g.x, uz = u.pos.z - g.z, ud = ux * ux + uz * uz; if (ud > 14 * 14) continue;
        if (gx * ux + gz * uz <= 0) continue;   // 門がカメラと兵の間に無い
        const vx = u.pos.x - cx, vz = u.pos.z - cz, vl = Math.hypot(vx, vz) || 1, lat = Math.abs(gx * vz - gz * vx) / vl;   // 門の真ん中から、カメラ→兵の線までの横の離れ
        if (lat < g.half + 1.5) { add(g.x, g.z, g.half + 2.5, g.top); break; }
      }
    }
    for (const w of KUMI.walls) {
      if (n >= 4) break;
      for (let i = 0; i + 1 < w.pts.length && n < 4; i++) {
        const ax = w.pts[i][0], az = w.pts[i][1], bx = w.pts[i + 1][0] - ax, bz = w.pts[i + 1][1] - az;
        for (const u of near) {
          const vx = u.pos.x - cx, vz = u.pos.z - cz, den = vx * bz - vz * bx; if (Math.abs(den) < 1e-6) continue;
          const t = ((ax - cx) * bz - (az - cz) * bx) / den, s2 = ((ax - cx) * vz - (az - cz) * vx) / den;   // カメラ→兵の線（t）と柵の線分（s2）の交わり
          if (t <= 0.02 || t >= 0.98 || s2 < 0 || s2 > 1) continue;
          const px = cx + vx * t, pz = cz + vz * t; if (Math.hypot(px - cx, pz - cz) > 14 || Math.hypot(u.pos.x - px, u.pos.z - pz) > 14) continue;
          let dup = false; for (let k = 0; k < n; k++) if (Math.hypot(Z[k].x - px, Z[k].y - pz) < Z[k].z) dup = true;
          if (!dup) add(px, pz, 3); break;
        }
      }
    }
  }
  for (let k = n; k < 4; k++) Z[k].set(0, 0, 0, 0);
  if ((TOBIRA || TOOKU) && !KADO) CAM_NEAR_F19.value.y = globalThis.__f19kadoOff ? 1 : 0;
  if (KABE || KABE2) CAM_NEAR_KABE.value = globalThis.__f19kabeOff ? 0 : 1;
  if (KABE2 && globalThis.__f19kabe2Tick) globalThis.__f19kabe2Tick(cam, units, self);
  if (F87) CAM_NEAR_F19.value.z = globalThis.__f87Off ? 0 : 1;   // 12/24 F87：横向きの床・頭の上の抜きの残し（player.js）の入・切（道具の比べ用に __f87Off で切る）   // 道具の比べ用の切り替え（KADOAB）
  if (KADO) { let lift = 0; const y0 = self && self.pos ? self.pos.y : 0; for (const u of units) { if (!u || u === self || !u.pos || !u.alive) continue; const dx = u.pos.x - cx, dz = u.pos.z - cz; if (dx * dx + dz * dz > 16 * 16) continue; const l = u.pos.y - y0; if (l > lift) lift = l; } CAM_NEAR_F19.value.x = lift > 1 ? Math.min(8, lift) : 0; CAM_NEAR_F19.value.y = globalThis.__f19kadoOff ? 1 : 0; }   // ?f19kado：残す壁の高さの上限に一律に足す分（camNearKumi[0].w）
}   // 12/18 F19：本人の足元の高さ（札の青＝兵の足元の高さをここからの差で書く。±8m）
const GH = Array.from({ length: 64 }, () => ({ pos: { x: 0, y: 0, z: 0 }, alive: true })), GH_ALL = []; let GH_N = 0;   // ?f87suke：門の組の選びに足す見せの兵の仮の兵（使い回す）
let target = null, mesh = null, scene = null;
f17Sync();   // 12/24 F76：読み込みの時の値（URL・その時の __apx）
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _sz = new THREE.Vector2(), _c = new THREE.Color();

function build(w, h) {
  target = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, minFilter: FUCHI ? THREE.LinearFilter : THREE.NearestFilter, magFilter: FUCHI ? THREE.LinearFilter : THREE.NearestFilter, generateMipmaps: false });
  if (MARU) {
    // 札の束：真ん中（世界の座標）と半分の幅・高さを一人ずつ渡し、カメラの向きに立てる。R＝一番近い兵の近さ（1−奥行き/60）・G＝濃さ。重なりは大きい方を残す（MAX）
    const g = new THREE.InstancedBufferGeometry(); const pl = new THREE.PlaneGeometry(2, 2); g.index = pl.index; g.setAttribute('position', pl.getAttribute('position'));
    aC = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); aS = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
    aC.setUsage(THREE.DynamicDrawUsage); aS.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aC', aC); g.setAttribute('aS', aS); aF = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); aF.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', aF); g.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      vertexShader: 'attribute vec3 aC;\nattribute vec2 aS;\nattribute float aF;\nuniform float foot0;\nvarying vec2 vU;\nvarying float vZ;\nvarying float vF;\nvoid main() { vF = clamp((aF - foot0) / 16.0 + 0.5, 0.0, 1.0); vec4 mv = viewMatrix * vec4(aC, 1.0); vZ = -mv.z; vU = position.xy; mv.xy += position.xy * aS; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `varying vec2 vU;\nvarying float vZ;\nvarying float vF;\nvoid main() { float f = clamp((1.0 - abs(vU.x)) * 2.5, 0.0, 1.0);   /* 12/19 F19：濃さは横だけで落とす（角を丸めない）。壁を縦の筋で残すので、丸い角が 0.8m ごとに重なって縁が波打った */ if (f <= 0.0) discard; gl_FragColor = vec4(1.0 - clamp(vZ / ${SOLD_FAR.toFixed(1)}, 0.0, 1.0), f, vF, clamp(vZ / ${SOLD_FAR.toFixed(1)}, 0.0, 1.0)); }`,   // 12/19 F19：遠さは札の全体に書く（濃さ半分の所で切ると、滑らかに読む時に縁で遠さが 0 と混ざり、札の縁に細い線の欠片が残った・白石）   // 12/19 F19：A＝一番奥の兵の遠さ（R は一番近い兵）。手前の兵の札が重なる所で、奥の兵が居るのに壁が切れた（白石の門柱が二つに切れて上の一片が浮いた）
      uniforms: { foot0: FOOT0 },
      depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    });
    mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    scene = new THREE.Scene(); scene.add(mesh); scene.matrixWorldAutoUpdate = false; return;
  }
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: 'varying float vZ;\nvoid main() { vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying float vZ;\nvoid main() { gl_FragColor = vec4(clamp(vZ / ${SOLD_FAR.toFixed(1)}, 0.0, 1.0), 0.0, 0.0, 1.0); }`,
  });
  mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.frustumCulled = false; mesh.count = 0;
  scene = new THREE.Scene(); scene.add(mesh); scene.matrixWorldAutoUpdate = false; mesh.matrixAutoUpdate = false;
}

// 描く直前（player_view.js の fpHide）に呼ぶ。units＝戦の兵、self＝本人（描かない）
//   into＝本の描き先（後で描き先が絵の時はその大きさで gl_FragCoord を割る）
export function soldierMask(renderer, cam, units, self, into) {
  if (!renderer || !units) return;
  f17Sync();   // 12/24 F76：__apx.f17maru・f87suke が替わった時だけ作り直す（替わらなければ数を比べるだけ）
  if (into && into.width) _sz.set(into.width, into.height); else renderer.getDrawingBufferSize(_sz);
  const w = Math.max(1, Math.ceil(_sz.x / 4)), h = Math.max(1, Math.ceil(_sz.y / 4));
  if (!target) build(w, h); else if (target.width !== w || target.height !== h) target.setSize(w, h);
  let n = 0; const cx = cam.position.x, cz = cam.position.z;
  const pitch = MARU ? Math.abs(cam.matrixWorld.elements[9]) : 0;   // カメラの奥行きの軸の縦の成分＝見下ろしの強さ（0〜1）
  for (const u of units) {
    if (n >= MAX) break;
    if (!u || u === self || !u.pos) continue;
    // 倒れた兵（地に伏した骸・手負い）も描く。伏した体は向きが決まらないので、低く広い箱（1.9m 四方・高さ 0.6m）で覆う（12/12 花倉の柵の奥の骸が透けた）
    const down = !u.alive; if (down && u.mesh && !u.mesh.visible) continue;
    const dx = u.pos.x - cx, dz = u.pos.z - cz; if (dx * dx + dz * dz > NEAR2) continue;
    _p.set(u.pos.x, u.pos.y, u.pos.z); if (down) _s.set(1.9, 0.6, 1.9); else _s.set(u.mounted ? 1.2 : 0.9, u.mounted ? 2.7 : 1.9, u.mounted ? 1.2 : 0.9);
    if (MARU) {
      // 札の半分の幅・高さ：濃さ半分の線（札の八割の所）が、前の箱（立つ兵 0.9×1.9m・騎馬 1.2×2.7m・伏した兵 1.9m 四方）の角を通る大きさ。伏した兵は見下ろすほど縦に広げる
      const i3 = n * 3, i2 = n * 2; aF.array[n] = u.pos.y;
      if (down) { aC.array[i3] = u.pos.x; aC.array[i3 + 1] = u.pos.y + 0.3; aC.array[i3 + 2] = u.pos.z; aS.array[i2] = 1.41; aS.array[i2 + 1] = 0.45 + 0.96 * pitch; }
      else if (u.mounted) { aC.array[i3] = u.pos.x; aC.array[i3 + 1] = u.pos.y + 1.35; aC.array[i3 + 2] = u.pos.z; aS.array[i2] = 0.89; aS.array[i2 + 1] = 2.0; }
      else { aC.array[i3] = u.pos.x; aC.array[i3 + 1] = u.pos.y + 0.95; aC.array[i3 + 2] = u.pos.z; aS.array[i2] = 0.67 * 1.4; aS.array[i2 + 1] = 1.41; }   // 12/18 F19：立つ兵の札は横へ四割広げる（隣の兵の筋とつながり、残した塀が細い板の列にならない。腕・槍の手元も隠れる）
      n++; continue;
    }
    mesh.setMatrixAt(n++, _m.compose(_p, _q, _s));
  }
  let kumiUnits = units;
  const f87m = globalThis.__f87Mode || F87V;   // 道具の比べ用に =1・=2 を同じコマで替える
  let atGate = false; if (f87m === 2) for (const g of KUMI.gates) if (Math.hypot(g.x - cx, g.z - cz) < g.half + 4) { atGate = true; break; }
  if (F87 && !atGate && globalThis.__VAT_GHOST && globalThis.__VAT_GHOST.on && !globalThis.__f87Off) for (const g of globalThis.__VAT_GHOST.list) {   // 見せの兵（立つ兵の札。カメラの 6m 内は描かれないので入れない）
    if (n >= MAX) break; const t = g.tpl; if (!t || t.gone) continue;
    const dx = g.x - cx, dz = g.z - cz, d2 = dx * dx + dz * dz; if (d2 < 36 || d2 > NEAR2) continue;
    if (d2 < 30 * 30 && GH_N < GH.length) { if (kumiUnits === units) { GH_ALL.length = 0; for (const u of units) GH_ALL.push(u); kumiUnits = GH_ALL; } const q = GH[GH_N++]; q.pos.x = g.x; q.pos.y = g.y; q.pos.z = g.z; GH_ALL.push(q); }   // 門の組の「奥に兵が居るか」にも入れる（札だけだと門の木組みが札の形に切れ切れに残り、宙に浮いた・岩村）
    const i3 = n * 3, i2 = n * 2, mo = !!t.mounted; aF.array[n] = g.y; aC.array[i3] = g.x; aC.array[i3 + 1] = g.y + (mo ? 1.35 : 0.95); aC.array[i3 + 2] = g.z; aS.array[i2] = mo ? 0.89 : 0.67 * 1.4; aS.array[i2 + 1] = mo ? 2.0 : 1.41; n++;
  }
  if (MARU) kumiZones(cam, kumiUnits, self); GH_N = 0;
  if (MARU) { mesh.geometry.instanceCount = n; aC.needsUpdate = true; aS.needsUpdate = true; aF.needsUpdate = true; FOOT0.value = self && self.pos ? self.pos.y : 0; } else { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }
  CAM_NEAR_SOLD_SIZE.value.copy(_sz);
  const prev = renderer.getRenderTarget(), pa = renderer.getClearAlpha(); renderer.getClearColor(_c);
  const ac = renderer.autoClear, sm = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
  renderer.setRenderTarget(target); renderer.setClearColor(MARU ? 0x000000 : 0xffffff, MARU ? 0 : 1); renderer.clear(true, true, false);
  if (n) renderer.render(scene, cam);
  renderer.setRenderTarget(prev); renderer.setClearColor(_c, pa); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sm;
  CAM_NEAR_SOLD.value = target.texture;
}
