// Army の手法：血の染み・柵や塀の傷みと倒れ・火・火花と土ぼこり・倒れた馬と放れ馬
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { bloodLv, STAIN_PLANE, STAIN_TEX, angleDiff, roundDot, PCOL } from './units.js';
import { K1819, k1819Seen, k1819Note } from './k1819_cap.js';
import * as THREE from 'three';
import { horseExhausted, horseLooseMove, horseLooseDanger } from './horse_reality.js';
import { animateHorse } from './units_model.js';
const F12TSUBU = typeof location !== 'undefined' && /[?&]f12tsubu=1(&|$)/.test(location.search);   // 既定は切（当たりを写真で確かめられていない）
const UMA1227 = typeof location === 'undefined' || !/[?&]uma1227=0(&|$)/.test(location.search);   // 12/27 docs/specs/uma_kururu_1227.md
import { S } from './settings.js';
import { K2011FX, fxBook } from './fx_books.js';
// 血だまりの縁の絵三枚を横に並べた一枚の絵（平らな跡の束を一つにする。12/12 クラウド持ち主 小田原）。材質の片付けで絵は返さず、戦をまたいで使い回す
let _stainAtlas = null;
function stainAtlas() {
  if (_stainAtlas) return _stainAtlas;
  const W = STAIN_TEX[0]?.image?.width, H = STAIN_TEX[0]?.image?.height;
  if (!W || !H || typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = W * STAIN_TEX.length; c.height = H;
  const g = c.getContext('2d');
  STAIN_TEX.forEach((t, i) => g.drawImage(t.image, i * W, 0));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (_stainAtlas = t);
}
// youken B2（12/04 クラウドせ）：血の滴は 0.3〜0.6 秒で消え、弧を描く前に見えなくなっていた。地へ落ちるまで見せる。?b2blood=0 で前
const B2F = typeof location === 'undefined' || !/[?&]b2blood=0(&|$)/.test(location.search);
// 束11（12/18 PC の声「血が変」・手本 Ghost of Tsushima）：血の粒が体のまわり一m に丸い紙吹雪のように散っていた。
//   斬った向きへ細い扇で飛ばし（横の散りを 2.0→0.75）、傷の幅も狭く、細かい滴を多く大きな滴を少なく、速い滴は筋を引く。粒の数・枠・描く回数は同じ。?t11=0 で前
const T11B = typeof location === 'undefined' || !/[?&]t11=0(&|$)/.test(location.search);
// 12/21 遊んだ人の声「刺されて出る血が不自然」（K1265・姉川の寄り reports/chi_1221）：明るい赤い丸が 2m 先まで撒かれて浮いた。
//   粒を六割・暗く・小さく、散りを狭く（傷の前 1m ほど）。地面の血だまりと鎧の染みはそのまま。?k1221chi=0 で前
// 12/27 kaito2（文句の束3 の残り「茶色の板・柵の横木・塀が宙に浮く」）：倒れた柵・塀を、両端の根元を結ぶ軸で回し、倒れる側の地の傾きまで寝かせる。
//   12/29 kaito2：皆の既定へ（?mk1228i=0 で前）。物差し prototype/tools/saku_taore.mjs・紙 docs/specs/monku_taba3i_ita_1227.md
const MK1228I = typeof location !== 'undefined' && !/[?&]mk1228i=0(&|$)/.test(location.search);
const K1221CHI = typeof location === 'undefined' || !/[?&]k1221chi=0(&|$)/.test(location.search);
const _stN = new THREE.Vector3(), _stUp = new THREE.Vector3(0, 1, 0), _stQ = new THREE.Quaternion();   // 血の跡を斜面へ倒す使い回し
const _burnM = new THREE.Matrix4(), _burnR = new THREE.Matrix4(), _burnS = new THREE.Matrix4(), _burnT = new THREE.Matrix4();

// 12/18 F24（重さ d15・?f24loose=1 の時だけ・既定は切）：放れ馬（d15 60〜120秒で一歩に平均 8.2 頭・近い 4.4 頭の半分は画面の外）の骨の姿勢を、
//   画面（cullCam の視錐台）にも影の箱（日の影の写し）にも入らない間は 0.25 秒ごとにまとめて進める。どちらも前のコマの行列なので球を 6m と広く取る。
//   描く物の行列（カメラ・日の影）には触らない（写しの入れ物で量る）。遠い空馬の三コマに一度は今のまま
const F24LOOSE = typeof location !== 'undefined' && /[?&]f24loose=1(&|$)/.test(location.search);
// 12/19 08 UTC クラウドわ（重さ全戦共通・越前一向 165〜195秒 堂の焦げ 160〜402ms）：燃えた建物の焦げ色の写し（charMaterial の mat.clone()）は、three の写しが
//   onBeforeCompile と鍵（customProgramCacheKey）を写さないので、古び（bw-）・城の霞・見通しの抜き（camNear・堂の内）・火の照りが外れた素の描き方になり、
//   燃え始めたコマで組み直し（照りだけ付いた鍵）、次に見通しを付け直してもう一度組んでいた（その間は古びと霞の無い絵・堂の内の抜きも効かない）。
//   写しに元の処理と鍵をそのまま渡す（色は uniform なので描き方は元と同じ＝組み直し無し）。?k1219chm=0 で前
const K1219CHM = !(typeof location !== 'undefined' && /[?&]k1219chm=0(&|$)/.test(location.search));
const LOOSE_HID_STEP = 0.25;
const _lvF = new THREE.Frustum(), _lsF = new THREE.Frustum(), _lvM = new THREE.Matrix4(), _lvS = new THREE.Sphere(new THREE.Vector3(), 6), _lsC = new THREE.OrthographicCamera(), _lsT = new THREE.Vector3();
let _lsOn = false;
function looseViewPrep(W) {
  const cc = W && W.cullCam;
  if (!cc || !cc.projectionMatrix) return false;
  _lvF.setFromProjectionMatrix(_lvM.copy(cc.matrixWorld).invert().premultiply(cc.projectionMatrix));
  const sun = W.sun;
  _lsOn = !!(sun && sun.castShadow && sun.shadow && sun.shadow.camera && sun.shadow.camera.isOrthographicCamera);
  if (_lsOn) {
    _lsC.copy(sun.shadow.camera);
    _lsC.position.setFromMatrixPosition(sun.matrixWorld); _lsT.setFromMatrixPosition(sun.target.matrixWorld);
    _lsC.lookAt(_lsT); _lsC.updateMatrixWorld(true);
    _lsF.setFromProjectionMatrix(_lvM.copy(_lsC.matrixWorld).invert().premultiply(_lsC.projectionMatrix));
  }
  return true;
}
function looseHidden(p) {
  _lvS.center.set(p.x, p.y + 1, p.z);
  return !_lvF.intersectsSphere(_lvS) && !(_lsOn && _lsF.intersectsSphere(_lvS));
}
// 指定のない戦は従来の地面。峠の破片と染みだけ描く土の面を読む。
const K1276 = typeof location === 'undefined' || !/[?&]k1276=0/.test(location.search);
// K1276 ?try=1：板を下げず、3×3 の九点で地面の高さに沿わせる（一枚ごとの高さを束の属性で持つ。材質と描く回数は増やさない）
const K1276T = typeof location !== 'undefined' && /[?&]try=1(&|$)/.test(location.search);
const _cfV = new THREE.Vector3();
function conformGeo(geo) {
  const g = new THREE.PlaneGeometry(2.4, 2.4, 2, 2).rotateX(-Math.PI / 2);
  for (const k in geo.attributes) if (!g.attributes[k]) g.setAttribute(k, geo.attributes[k]);
  const ih = new THREE.InstancedBufferAttribute(new Float32Array(48 * 9), 9); ih.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iH', ih); geo.dispose();
  return g;
}
function conformPatch(mat, key) {
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    inner(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute mat3 iH;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += iH[int(floor(position.z / 1.2 + 1.5))][int(floor(position.x / 1.2 + 1.5))];');
  };
  mat.customProgramCacheKey = () => key + 'H';
}
function detailGround(W, x, z) {
  return W.def.groundDetailAt ? W.def.groundDetailAt(W, x, z) : W.heightAt(x, z);
}

// Army の手法（units.js の class Army に足す）
// 12/28（「馬が倒れてるのに土に埋もれてるのやめて。物や馬が倒れてたら通り抜けられないように」）：倒れた馬は向きだけを持ち、斜面では体の半分が土に入っていた。
//   ①地面の傾きに沿わせて寝かせ、こぶの分だけ持ち上げる。②倒れ切ったら胴に当たりを置き、本人（馬上も）と近くの兵が通り抜けない（野の岩と同じ扱い nat）。
//   門口（門の柱から 4m 内）とほかの骸のすぐ脇は、道を塞いで進めなくなるので当たりを置かない。?k1228neuma=0 で前
const NEUMA = !(typeof location !== 'undefined' && /[?&]k1228neuma=0(&|$)/.test(location.search));
function horseLie(A, o) {
  const h = o.h, p = h.position;
  if (o.t < 9.2 || !o.lain) {
    const yaw = o.yaw ?? (h.rotation.order = 'YXZ', o.yaw = h.rotation.y), W = A.world, s = Math.sin(yaw), c = Math.cos(yaw), k = Math.min(1, Math.max(0, (o.t - 0.3) / 1.2)), e = k * k * (3 - 2 * k);
    // 胴の前後 1m・脚と背の左右 0.8m の四点で面を決める
    const y0 = W.heightAt(p.x, p.z), f = W.heightAt(p.x + s, p.z + c), b = W.heightAt(p.x - s, p.z - c), r = W.heightAt(p.x + c * 0.8, p.z - s * 0.8), l = W.heightAt(p.x - c * 0.8, p.z + s * 0.8);
    h.rotation.set(-Math.atan((f - b) / 2) * e, yaw, Math.atan((r - l) / 1.6) * e, 'YXZ');
    p.y = y0 + Math.max(0, (f + b) / 2 - y0, (r + l) / 2 - y0) * e;
    if (o.t >= 9) o.lain = true;
  }
  if (!o.solid && !o.noSolid && o.t > 1.6 && o.fadeAt == null) {
    const x = p.x, z = p.z, SO = A.solids;
    if (!SO) return;
    if ((A.structs || []).some((g) => (g.isGate || g.gate || g.opened) && Math.hypot(g.x - x, g.z - z) < 6) || A.fallenHorses.some((q) => q !== o && q.solid && Math.hypot(q.h.position.x - x, q.h.position.z - z) < 3.4)) { o.noSolid = true; return; }
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), ax = x - s * 0.85, az = z - c * 0.85, bx = x + s * 0.85, bz = z + c * 0.85, R = 0.4;
    SO.push(o.solid = { k: 's', nat: true, uma: true, ax, az, bx, bz, r: R, x0: Math.min(ax, bx) - R, x1: Math.max(ax, bx) + R, z0: Math.min(az, bz) - R, z1: Math.max(az, bz) + R });
  }
}
function horseSolidOff(A, o) { const i = o.solid ? A.solids?.indexOf(o.solid) ?? -1 : -1; if (i >= 0) A.solids.splice(i, 1); o.solid = null; }
export const ArmyFx = {

  // 初めて跡を置く時だけ上限ぶんを用意する。使わない戦では材質と形を確保しない。
  prepareStains() {
    if (this.stainPool) return;
    this.stains = [];
    this.stainPool = [];
    this.stainSlots = [];
    // 急な山道を指定した戦だけ細かい面を持ち、染みを置く時に足場へ沿わせる。
    const ground = !!this.world.def.groundStains;
    // 11/10 重さ：平らな跡は一枚ずつ描かず、縁の三通りごとに束ねて描く（最大 48 回の描く呼びかけ → 3 回）。
    //   一枚ずつの位置・色・薄さは今までどおり o.m（描かない入れ物）に持ち、置く時と 0.2 秒ごとに束へ写す。
    const alphaPatch = (mat, key) => {
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float iAlpha;\nvarying float vIA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIA = iAlpha;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIA;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity * vIA );');
      };
      mat.customProgramCacheKey = () => key;
      return mat;
    };
    // 山道の跡（足場に沿わせて曲げた形）は一枚ずつの形が違うので、縁の絵ごとに一つの形へ写して描く（最大 48 回 → 3 回）
    if (ground) this.stainMerge = STAIN_TEX.map((tex) => {
      const N = 48, base = new THREE.PlaneGeometry(2.4, 2.4, 8, 8), V = base.attributes.position.count, bi = base.index.array;
      const geo = new THREE.BufferGeometry(), dyn = (n) => new THREE.BufferAttribute(new Float32Array(N * V * n), n).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', dyn(3)); geo.setAttribute('normal', dyn(3)); geo.setAttribute('color', dyn(3)); geo.setAttribute('iAlpha', dyn(1));
      const uv = new Float32Array(N * V * 2), idx = new Uint16Array(N * bi.length);
      for (let k = 0; k < N; k++) { uv.set(base.attributes.uv.array, k * V * 2); for (let j = 0; j < bi.length; j++) idx[k * bi.length + j] = bi[j] + k * V; }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.setDrawRange(0, 0); base.dispose();
      const mat = alphaPatch(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, transparent: true, alphaTest: 0.01, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'stainMerge');
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false; mesh.userData.noFreeze = mesh.userData.noMerge = true; mesh.userData.per = bi.length; mesh.userData.V = V; mesh.userData.stainPool = true;
      mesh.renderOrder = 0.5;   // 地面の膜の後に描く（上の stainInst と同じ訳）
      this.scene.add(mesh);
      return mesh;
    });
    // 12/12 クラウド持ち主 小田原（重さ・携帯の描く回数）：平らな跡の束は縁の絵三枚ごとに三つ（3回）描いていた。三枚を横に並べた一枚の絵（STAIN_ATLAS）にし、
    //   一枚ずつの絵の番（iTex）で uv をずらして一つの束（1回）で描く。見た目は同じ。?apx nostainatlas で前の通り三つ
    const atlas = !(typeof window !== 'undefined' && window.__apx?.nostainatlas) && stainAtlas();
    if (!ground && atlas) this.stainInst = [atlas].map((tex) => {
      let geo = STAIN_PLANE.clone();
      const al = new THREE.InstancedBufferAttribute(new Float32Array(48), 1); al.setUsage(THREE.DynamicDrawUsage);
      const ix = new THREE.InstancedBufferAttribute(new Float32Array(48), 1); ix.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('iAlpha', al); geo.setAttribute('iTex', ix);
      const mat = alphaPatch(new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'stainAtlas');
      const inner = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh) => {
        inner(sh);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float iTex;').replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.x = (vMapUv.x + iTex) / ${STAIN_TEX.length}.0;\n#endif`);
      };
      if (K1276T) { geo = conformGeo(geo); conformPatch(mat, 'stainAtlas'); }
      const im = new THREE.InstancedMesh(geo, mat, 48);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.setColorAt(0, new THREE.Color(1, 1, 1));
      im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      im.count = 0; im.frustumCulled = false; im.renderOrder = 0.5;
      im.userData.noFreeze = im.userData.noMerge = true; im.userData.stainPool = true; im.userData.stainAtlas = true;
      this.scene.add(im);
      return im;
    });
    if (!ground && !atlas) this.stainInst = STAIN_TEX.map((tex) => {
      let geo = STAIN_PLANE.clone();
      const al = new THREE.InstancedBufferAttribute(new Float32Array(48), 1); al.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('iAlpha', al);
      const mat = alphaPatch(new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'stainInst');
      if (K1276T) { geo = conformGeo(geo); conformPatch(mat, 'stainInst'); }
      const im = new THREE.InstancedMesh(geo, mat, 48);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.setColorAt(0, new THREE.Color(1, 1, 1));
      im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      im.count = 0; im.frustumCulled = false;
      // 11/18 K365 cloud-40：姉川などの地面の薄い膜（川岸の踏み荒らし・田の水膜・擦れ跡。深さを書かない透ける面）が後から描かれ、
      //   血だまりを上から塗りつぶして寄りでも見えなかった。地面の膜（0）の後・煙や火（1〜）の前に描く
      im.renderOrder = 0.5;
      im.userData.noFreeze = im.userData.noMerge = true;   // 止めの束ね・行列の凍結に入れない
      im.userData.stainPool = true;   // やり直しの後、今の置き場でない物を外す印（battle_retry.js F44STD）
      this.scene.add(im);
      return im;
    });
    for (let i = 0; i < 48; i++) {
      let m;
      // 描かない入れ物（場面には入れない）。material は色・薄さ・縁の絵を持つだけの箱。山道の跡は曲げる形も持つ
      m = new THREE.Object3D();
      m.material = { map: STAIN_TEX[i % STAIN_TEX.length], color: new THREE.Color(0x40140e), opacity: 0.5, dispose() {} };
      if (ground) m.geometry = new THREE.PlaneGeometry(2.4, 2.4, 8, 8).rotateX(-Math.PI / 2);
      m.visible = false;
      const o = { m, t: 0, life: 0, sx: 0, sz: 0, grow: 0, op: 0 };
      this.stainSlots.push(o);
      this.stainPool.push(o);
    }
  },
  // 束ねた染み：見えている跡を縁の絵ごとに束へ写す
  syncStains() {
    if (this.stainMerge) return this.syncGroundStains();
    const I = this.stainInst;
    if (!I) return;
    const n = [0, 0, 0];
    for (const o of this.stains) {
      const m = o.m;
      if (!m.visible) continue;
      const tx = Math.max(0, STAIN_TEX.indexOf(m.material.map)), ti = I.length === 1 ? 0 : tx, im = I[ti], k = n[ti]++;
      m.updateMatrix();
      im.setMatrixAt(k, m.matrix);
      if (im.userData.stainAtlas) im.geometry.attributes.iTex.array[k] = tx;
      im.setColorAt(k, m.material.color);
      im.geometry.attributes.iAlpha.array[k] = m.material.opacity;
      if (K1276T) {
        // 高さは板の大きさや場所が変わった時だけ測り直す（広がる途中も地面に沿う）
        const H = o.h9 || (o.h9 = new Float32Array(9));
        const key = o.conf ? m.scale.x * 31 + m.position.x * 7 + m.position.z : 0;
        if (o.hk !== key) {
          o.hk = key;
          for (let v = 0; v < 9; v++) {
            if (!o.conf) { H[v] = 0; continue; }
            _cfV.set((v % 3 - 1) * 1.2, 0, (Math.floor(v / 3) - 1) * 1.2).applyMatrix4(m.matrix);
            H[v] = Math.max(-0.8, Math.min(0.5, detailGround(this.world, _cfV.x, _cfV.z) + 0.03 - m.position.y));
          }
        }
        im.geometry.attributes.iH.array.set(H, k * 9);
      }
    }
    for (let t = 0; t < I.length; t++) {
      const im = I[t];
      im.count = n[t];
      if (!n[t]) continue;
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.geometry.attributes.iAlpha.needsUpdate = true;
      if (im.userData.stainAtlas) im.geometry.attributes.iTex.needsUpdate = true;
      if (K1276T) im.geometry.attributes.iH.needsUpdate = true;
    }
  },
  syncGroundStains() {
    // 12/01 K738 stall_kick 係 Mac（杭瀬川 alloc_prof の上位 syncGroundStains・30コマ 2.4MB）：一点ごとに Vector3 へ書く度に数の箱が出来ていた。
    //   applyMatrix4（w で割る）・applyMatrix3・normalize・setXYZ と同じ式を、手元の数で形の配列へ直に書く（同じ値）。n の入れ物も使い回す
    const G = this.stainMerge, n = this._stainN || (this._stainN = [0, 0, 0]), nm = this._stainNm || (this._stainNm = new THREE.Matrix3());
    n[0] = n[1] = n[2] = 0;
    const S = this.stains;
    for (let si = 0; si < S.length; si++) {
      const m = S[si].m;
      if (!m.visible || !m.geometry) continue;
      const ti = Math.max(0, STAIN_TEX.indexOf(m.material.map)), mesh = G[ti], k = n[ti]++, V = mesh.userData.V, A = mesh.geometry.attributes;
      m.updateMatrix(); nm.getNormalMatrix(m.matrix);
      const P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, c = m.material.color, al = m.material.opacity;
      const e = m.matrix.elements, f = nm.elements, AP = A.position.array, AN = A.normal.array, AC = A.color.array, AA = A.iAlpha.array;
      const cr = c.r, cg = c.g, cb = c.b;
      for (let i = 0; i < V; i++) {
        const j = k * V + i, i3 = i * 3, j3 = j * 3;
        const x = P[i3], y = P[i3 + 1], z = P[i3 + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
        AP[j3] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; AP[j3 + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; AP[j3 + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
        const a = N[i3], b = N[i3 + 1], d = N[i3 + 2];
        const nx = f[0] * a + f[3] * b + f[6] * d, ny = f[1] * a + f[4] * b + f[7] * d, nz = f[2] * a + f[5] * b + f[8] * d, iL = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);   // normalize＝divideScalar＝1/長さを掛ける
        AN[j3] = nx * iL; AN[j3 + 1] = ny * iL; AN[j3 + 2] = nz * iL;
        AC[j3] = cr; AC[j3 + 1] = cg; AC[j3 + 2] = cb; AA[j] = al;
      }
    }
    for (let t = 0; t < G.length; t++) {
      const g = G[t].geometry, ga = g.attributes;
      g.setDrawRange(0, n[t] * G[t].userData.per);
      if (!n[t]) continue;
      ga.position.needsUpdate = true; ga.normal.needsUpdate = true; ga.color.needsUpdate = true; ga.iAlpha.needsUpdate = true;
    }
  },
  disposeStains() {
    if (!this.stainSlots) return;
    // 専用の形は戦の資源回収が場面から拾う。ここで二度返さない。
    for (const o of this.stainSlots) { if (o.m.parent) this.scene.remove(o.m); o.m.material.dispose(); }
    if (this.stainInst) { for (const im of this.stainInst) { this.scene.remove(im); im.material.dispose(); im.geometry.dispose(); } this.stainInst = null; }
    if (this.stainMerge) { for (const me of this.stainMerge) { this.scene.remove(me); me.material.dispose(); me.geometry.dispose(); } this.stainMerge = null; }
    for (const o of this.stainSlots) o.m.geometry?.dispose?.();
    this.stains.length = this.stainPool.length = this.stainSlots.length = 0;
  },

  // 地面の染み：新しいうちは暗い赤、乾くと茶に褪せ、やがて消える
  stain(x, z, r, life = 80, grow = 0, floorY) {
    // 11/3 AK：血の跡は少数（最大 32 枚）だけ残し、乾いて薄れて消える
    if (this.hideBlood) return null;
    // 11/19 クラウドし（本能寺 写真の目・要件書37「血を大量に出すより、刀を握る手・背中・炎」）：戦の定義の bloodScale で血の跡の大きさを戦ごとに抑える（既定は今のまま）
    if (this.world?.def?.bloodScale) r *= this.world.def.bloodScale;
    // 11/8 critic60 忍（八1・四6）：水の上に平らな赤い丸を置くと、流れも滲みもしない絵に見えた。水の中には染みを置かない
    //   ただし川で斬り合う戦（def.bloodInRiver）は、水面に薄い赤い濁りを流して広げ、三十秒ほどで薄れさせる（critic60 姉川 29「川が赤くならない」）
    const onFloor = Number.isFinite(floorY);
    const inWater = !!this.world?.inWaterAt?.(x, z) && (!onFloor ||
      floorY <= this.world.heightAt(x, z) + (this.world.waterDepthAt?.(x, z) || 0));
    // 11/13 K160（kaito 11/2「川で斬ると川が染まる」）：流れて薄れる赤い濁りを全戦の水で既定にする（戦の定義で bloodInRiver: false の時だけ止める）
    if (inWater && this.world.def.bloodInRiver === false) return null;
    const lv = bloodLv();
    if (lv === 0) return null;
    this.prepareStains();
    // 11/11 kaito（血だまりを全戦に）：討たれた者が重なる所は、新しい板を足さずに近くの血だまりを広げて濃くする。
    //   数で地面が濃くなり、48 枚の上限も早く尽きない（板は使い回し）
    if (grow && !inWater) {
      let near = null, nd = 1e9, cnt = 0;
      for (const q of this.stains) {
        if (!q.grow || q.water || !q.m.visible) continue;
        if (onFloor !== Number.isFinite(q.floorY) || (onFloor && Math.abs(q.floorY - floorY) > 0.3)) continue;
        const d = Math.hypot(q.m.position.x - x, q.m.position.z - z), rr = Math.max(q.sx, q.sz) * 1.2 + 0.6;
        if (d < rr) { cnt++; if (d < nd) { nd = d; near = q; } }
      }
      if (near && cnt >= 2) {
        near.n = (near.n || 1) + 1;
        if (!this.world.def.groundStains && near.sx < near.sx0 * 1.4) {   // K682 要件書14：重なっても巨大にしない（1.9→1.4倍まで）
          near.sx *= 1.1; near.sz *= 1.1; }
        near.op = Math.min((lv === 2 ? 0.92 : 0.7) * (near.mud ? 0.6 : 1), near.op + 0.05);
        near.t = Math.min(near.t, near.life * 0.15); // 新しい血で乾きかけが濡れ直す
        near.life = Math.max(near.life, 240);
        return near;
      }
      this._nearPools = cnt;
    } else this._nearPools = 0;
    const limit = 48;   // 11/7 共通：倒れた者の下に血だまりが無いと言われた（32→48。描く数は少し増えるだけ）
    while (this.stains.length >= limit) {
      // 上限に来たら、斬られた時の小さな飛び散り（広がらない跡）から先に返し、倒れた者の血だまりは残す
      let i = this.stains.findIndex((q) => !q.grow);
      if (i < 0) i = 0;
      if (K1819) {   // 映っていない跡を古い順に（小さな飛び散りから）。全部が映っていれば、新しい跡を足さない
        const gone = (q) => !k1819Seen(this, q.m.position.x, q.m.position.y, q.m.position.z, Math.max(q.sx, q.sz, 0.3) * 1.3);
        i = this.stains.findIndex((q) => !q.grow && gone(q));
        if (i < 0) i = this.stains.findIndex(gone);
        if (i < 0) { const C = globalThis.__k1819c; if (C) C.血_置かない = (C.血_置かない || 0) + 1; return null; }
      }
      { const q = this.stains[i]; k1819Note(this, '血', q.m.position.x, q.m.position.y, q.m.position.z, Math.max(q.sx, q.sz, 0.3) * 1.3); }
      const old = this.stains.splice(i, 1)[0];
      old.m.visible = false;
      this.stainPool.push(old);
    }
    const o = this.stainPool.pop(), m = o.m;
    // 縁の三通り・色・薄れ方・残す数は同じ。前の跡の色と薄さを戻す。
    m.material.map = STAIN_TEX[Math.floor(Math.random() * STAIN_TEX.length)];
    m.material.color.set(0x40140e);
    m.material.opacity = lv === 2 ? (grow ? 0.8 : 0.74) : 0.5; // 11/18 K365 cloud-40：倒れた者の血だまりは濡れて濃く（物差し GoT）。11/8 critic60（四6）：倒れた兵の下の血が影と見分けられなかった。濃く赤く
    // 11/18 K365 cloud-40：倒れた者の血だまりは体の下に隠れて寄りで見えなかった。体の縁から少し覗く大きさへ（「少なく」は今のまま）
    const s = lv === 2 ? (grow ? 0.72 : 0.65) : 0.5;
    // 本堂・御殿の板床の血を、床下の地面へ隠さない。
    m.position.set(x, (onFloor ? floorY : detailGround(this.world, x, z)) + 0.03, z);
    m.rotation.set(0, Math.random() * 6.28, 0);
    const conf = o.conf = K1276T && !onFloor && !this.world.def.groundStains && !inWater; o.hk = NaN;
    // 11/19 K365 cloud-40：坂（稲葉山など）で平らな板が斜面に切られ、血だまりに真っ直ぐな縁が出た。板を地面の傾きへ倒して沿わせる（groundStains の戦・床・水は今のまま）
    if (!conf && !onFloor && !this.world.def.groundStains && !this.world?.inWaterAt?.(x, z)) {
      const W = this.world, e = 0.6;
      const gx = (detailGround(W, x + e, z) - detailGround(W, x - e, z)) / (2 * e), gz = (detailGround(W, x, z + e) - detailGround(W, x, z - e)) / (2 * e);
      if (gx * gx + gz * gz > 0.0025) {
        _stN.set(-gx, 1, -gz).normalize();
        _stQ.setFromUnitVectors(_stUp, _stN);
        m.quaternion.premultiply(_stQ);
      }
    }
    let sx = r * s * (0.8 + Math.random() * 0.4), sz = r * s * (0.8 + Math.random() * 0.4);
    m.scale.set(grow ? sx * 0.25 : sx, 1, grow ? sz * 0.25 : sz);
    // K1276（kaito 12/21「襲われた後に血が浮いている」）：板は真ん中の高さと傾きだけで置くので、丸い丘・溝の縁では板の端が地面から浮いた。
    //   広がり切った幅の四隅と真ん中の地面を測り、板の傾きで見込む高さより地面が低い所があれば、その分だけ板を下げる（置く時に一度だけ）。?k1276=0 で前
    if (conf) {
      // 崖の縁で四隅や辺が深く落ちる所は、垂れ下がらないように小さくする
      for (let k = 0; k < 3; k++) {
        let low = 0;
        for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) low = Math.max(low, m.position.y - 0.03 - detailGround(this.world, x + ox * sx * 1.2, z + oz * sz * 1.2));
        if (low <= 0.6) break;
        sx *= 0.7; sz *= 0.7;
      }
      m.scale.set(grow ? sx * 0.25 : sx, 1, grow ? sz * 0.25 : sz);
    } else if (K1276 && !onFloor && !this.world.def.groundStains && !inWater) {
      // k1435：板の端（半分の幅 1.2）まで見て、石段や崖の縁で沈め切れない時は血だまりを小さくする（端が宙に浮かない）
      const W = this.world, y0 = m.position.y - 0.03;
      const gx0 = (detailGround(W, x + 0.6, z) - detailGround(W, x - 0.6, z)) / 1.2, gz0 = (detailGround(W, x, z + 0.6) - detailGround(W, x, z - 0.6)) / 1.2;
      const tilt = gx0 * gx0 + gz0 * gz0 > 0.0025;
      let drop = 0;
      for (let k = 0; k < 4; k++) {
        const rx = sx * 0.95, rz = sz * 0.95; drop = 0;
        for (const [ox, oz] of [[rx, 0], [-rx, 0], [0, rz], [0, -rz], [rx * .7, rz * .7], [-rx * .7, -rz * .7], [rx * .7, -rz * .7], [-rx * .7, rz * .7]]) {
          const want = y0 + (tilt ? gx0 * ox + gz0 * oz : 0), g = detailGround(W, x + ox, z + oz);
          drop = Math.max(drop, want - g);
        }
        if (drop <= 0.08 || k === 3) break;
        sx *= 0.7; sz *= 0.7;
      }
      if (drop > 0.005) m.position.y -= Math.min(0.5, drop);
    }
    if (this.world.def.groundStains) {
      // 広がりを含む最終の幅で一度だけ整える。伸ばす途中で地面を突き抜けない。
      m.scale.set(sx, 1, sz);
      const p = m.geometry.attributes.position, c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y);
      for (let i = 0; i < p.count; i++) {
        const px = p.getX(i) * sx, pz = p.getZ(i) * sz;
        p.setY(i, (onFloor ? floorY : detailGround(this.world, x + px * c + pz * s, z - px * s + pz * c)) - m.position.y + 0.03);
      }
      p.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    }
    o.water = inWater;
    if (inWater) {
      m.position.y = this.world.heightAt(x, z) + (this.world.waterDepthAt?.(x, z) || 0) + 0.025;
      // 11/16 K105 iMac n-kwatch：姉川の川の寄り（874×402）で暗い水に暗い赤が沈み、濁りが見えなかった。赤みを上げ、少し濃く
      m.material.color.set(0x8a2014); m.material.opacity = lv === 2 ? 0.5 : 0.36;
      m.scale.set(sx * 0.6, 1, sz * 0.6);
      o.dx = (Math.random() - 0.5) * 0.25; o.dz = (Math.random() - 0.5) * 0.25;
    }
    m.visible = true;
    o.t = 0; o.life = inWater ? 32 : Math.min(life, grow ? 240 : 120); o.sx = inWater ? sx * 2.2 : sx; o.sz = inWater ? sz * 2.2 : sz; o.grow = grow; o.op = m.material.opacity; o.lv = lv;
    o.sx0 = o.sx; o.n = 1; o.floorY = onFloor ? floorY : undefined; o.drip = false;   // K682 要件書13：使い回す板の滴の印を戻す
    // 11/18 クラウド 杭瀬川（150秒 874×402）：深田の濡れた泥の上の血だまりが赤い敷物に見えた。
    //   def.mudStains の戦だけ、泥の田（def.paddy）では血が泥水へ沁みて小さく・暗く・薄く残る
    o.mud = !inWater && !onFloor && !!this.world.def.mudStains && this.world.def.paddy?.(x, z) > 0;
    if (o.mud) { o.sx *= 0.7; o.sz *= 0.7; m.scale.set(m.scale.x * 0.7, 1, m.scale.z * 0.7); o.op *= 0.6; m.material.opacity = o.op; }
    // 近くに血だまりが一つある所は、初めから少し濃く
    if (grow && this._nearPools) { o.op = Math.min(0.9, o.op + 0.06 * this._nearPools); m.material.opacity = o.op; }
    this.stains.push(o);
    this.syncStains();
    return o;
  },
  // 柵・塀の区画の傾き（形は世界の座標で作ってあるので、区画の根元の線を軸に回す）
  //   体力が六割を切ると少し、三割を切るともう少し、打たれた側へ傾く。壊れると 0.8 秒かけて倒れ、倒れたまま残る
  structTilt(s, a) {
    const m = s.mesh;
    if (!m || !s.seg || !Number.isFinite(a) || m.position.lengthSq() > 1e-6 || m.rotation.x || m.rotation.y || m.rotation.z) return false;
    const [ax, az, bx, bz] = s.seg, L = Math.hypot(bx - ax, bz - az);
    // 長さのない柵や高さの欠けた場所から、不正な変形行列を作らない。
    if (!Number.isFinite(L) || L < 1e-6) return false;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    // 山腹の柵は両端の根元を結ぶ軸で倒す。水平の軸では片側の杭が宙へ浮く。
    const slope = MK1228I || this.world.def?.slopeFenceTilt && /柵/.test(s.name || '');
    const ay = slope ? this.world.heightAt(ax, az) : 0, by = slope ? this.world.heightAt(bx, bz) : 0;
    const my = slope ? (ay + by) / 2 : this.world.heightAt(mx, mz);
    if (!Number.isFinite(mx) || !Number.isFinite(mz) || !Number.isFinite(my)) return false;
    // 倒れる向き：打った者のいる側へ（引き倒す）
    const nx = -(bz - az) / L, nz = (bx - ax) / L;
    const f = s.hitFrom ? Math.sign((s.hitFrom.x - mx) * nx + (s.hitFrom.z - mz) * nz) || 1 : 1;
    const T = this._tiltMath || (this._tiltMath = { q: new THREE.Quaternion(), axis: new THREE.Vector3(), a: new THREE.Matrix4(), b: new THREE.Matrix4(), r: new THREE.Matrix4() });
    const axisLength = Math.hypot(L, by - ay);
    T.q.setFromAxisAngle(T.axis.set((bx - ax) / axisLength, (by - ay) / axisLength, (bz - az) / axisLength), -a * f);
    T.a.makeTranslation(mx, my, mz); T.b.makeTranslation(-mx, -my, -mz); T.r.makeRotationFromQuaternion(T.q);
    m.matrixAutoUpdate = false;
    m.matrix.copy(T.a).multiply(T.r).multiply(T.b);
    m.matrixWorldNeedsUpdate = true;
    return true;
  },
  structWear(s) {
    if (!s.seg || !s.mesh || !s.maxHp || s.maxHp > 1e8) return;
    // 門の扉（userData.leaves）：打たれるたびに扉が震え、傷むほど内へたわみ、閂が曲がり、板が割れて木屑が飛ぶ
    const lvs = s.mesh.userData && s.mesh.userData.leaves;
    if (lvs && s.hp > 0) {
      const k = s.hp / s.maxHp, lv = k < 0.25 ? 3 : k < 0.5 ? 2 : k < 0.75 ? 1 : 0;
      const c = { x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 };
      if (lv > (s.wearLv || 0)) {
        s.wearLv = lv;
        this.burst(c.x, this.world.heightAt(c.x, c.z) + 1.4, c.z, 6 + lv * 4, 'wood', s.nx || 0, s.nz || 0);
        this.play('crack', c, 0.9 + lv * 0.15);
        // 閂（tobira の三つ目の子）は段ごとに曲がって下がる。三段目で外れかける
        const b = s.mesh.children[2];
        if (b && b.isMesh) { b.rotation.z = [0, 0.06, 0.16, 0.34][lv]; b.position.y -= 0.05; }
      }
      // 震え：段の分だけ内へたわみ、打たれるたびに少しずつ違う向きに揺れる（次に打たれるまでその形）
      lvs.forEach((pv, i) => {
        const sd = i ? -1 : 1;
        pv.rotation.y = sd * (0.03 * (s.wearLv || 0) + (Math.random() - 0.3) * 0.02);
        pv.rotation.x = -0.012 * (s.wearLv || 0);
      });
      return;
    }
    const k = s.hp / s.maxHp, lv = k < 0.3 ? 2 : k < 0.6 ? 1 : 0;
    if (lv > (s.wearLv || 0)) { s.wearLv = lv; this.structTilt(s, lv === 2 ? 0.16 : 0.07); s.tiltA = lv === 2 ? 0.16 : 0.07; }
    // 騎馬に何度も当てられた柵は、体力が残っていても当たるたびに少しずつ傾く（一騎で 1°、最大 9°）
    if (s.knock && /柵/.test(s.name || '')) {
      const a = Math.max(s.tiltA || 0, Math.min(0.16, s.knock * 0.018));
      if (a > (s.tiltA || 0) + 0.005) { s.tiltA = a; this.structTilt(s, a); }
    }
  },
  // 倒れる側（f＝±1）の、根元から 1.6m 先の地の上がり下がり（両端と真ん中の三か所の一番上がる所。土へ潜らせない側に合わせる）
  structSideUp(s, f, R = 1.6) {
    const [ax, az, bx, bz] = s.seg, L = Math.hypot(bx - ax, bz - az);
    if (!(L > 1e-6)) return 0;
    const nx = -(bz - az) / L, nz = (bx - ax) / L, W = this.world;
    let up = -99;
    for (const t of [0.15, 0.5, 0.85]) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const d = W.heightAt(x + nx * f * R, z + nz * f * R) - W.heightAt(x, z);
      if (Number.isFinite(d) && d > up) up = d;
    }
    return up < -90 ? 0 : up;
  },
  structSide(s) {
    const [ax, az, bx, bz] = s.seg, L = Math.hypot(bx - ax, bz - az) || 1;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = -(bz - az) / L, nz = (bx - ax) / L;
    // f＝打った者の側。structTilt の回し（-a*f）は打った者と反対の側へ倒す（押し倒す）ので、倒れる側は -f（頂点を測って確かめた・12/27）
    return { mx, mz, nx, nz, f: s.hitFrom ? Math.sign((s.hitFrom.x - mx) * nx + (s.hitFrom.z - mz) * nz) || 1 : 1 };
  },
  // 倒れ切った時の角：倒れる側の地の傾きに合わせる（下り坂へは深く・上り坂へは浅く）。平らな地は前と同じ 1.35。戦が fallAngle を決めた物はそのまま
  structRestAngle(s) {
    if (!MK1228I || s.fallAngle != null || !s.seg) return s.fallAngle ?? 1.35;
    const g = -this.structSide(s).f;   // 丈は分からないので、1.6m 先と 2.6m 先の二つで見て、上がりのきつい方に合わせる
    return Math.max(0.55, Math.min(2.2, 1.35 - Math.max(Math.atan2(this.structSideUp(s, g), 1.6), Math.atan2(this.structSideUp(s, g, 2.6), 2.6))));
  },
  // 崖の縁（切岸の肩）の柵・塀：倒れる側が 1.6m 先か 2.6m 先で 1.2m より深く落ち、反対の側の方が浅い時は、反対の側（曲輪の内）へ倒す。
  //   外へ倒すと、板が崖の上の宙に張り出したまま残る（物差し saku_taore.mjs：大河内・信貴山で地から 2m 超が四割）
  structPickSide(s) {
    if (!MK1228I || s.fallAngle != null || !s.seg) return;
    const k = this.structSide(s), a = Math.min(this.structSideUp(s, -k.f), this.structSideUp(s, -k.f, 2.6)), b = Math.min(this.structSideUp(s, k.f), this.structSideUp(s, k.f, 2.6));
    if (a < -1.2 && b > a + 0.6) s.hitFrom = { x: k.mx - k.nx * k.f * 3, z: k.mz - k.nz * k.f * 3 };
  },
  structFall(s) {
    if (!s.mesh) return;
    // 閂を外して開けた門（siege_gate 相当：壊れたのではない）は、倒れずにただ開いて消える
    if (s.openGentle) { s.mesh.visible = false; this.play('wood', s.seg ? { x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 } : { x: s.x, z: s.z }, 0.9); return; }
    // 割れる演出（一度だけ）：木の破片が飛び散り、土埃が立ち、重い音
    const c = s.seg ? { x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 } : { x: s.x, z: s.z };
    const gate = /門|木戸/.test(s.name || '') || !!(s.mesh.userData && s.mesh.userData.leaves);
    if (!gate) this.structPickSide(s);
    this.shatter(s, c, gate);
    // 形を傾けられない物（置き場を持つ形）：扉なら次のコマで倒れる途中から見せ（breakDoor）、そうでなければ消す
    if (!s.seg || !this.structTilt(s, 0.16)) {
      if (s.fireF && !gate) {
        // 11/18 K365：燃え落ちる棟が上から均一につぶれ、平たい箱の板に見えた。棟の真ん中の根元を軸に、片側へ傾きながら崩れ、裾が少し広がる
        //   （形の原点が戦場の真ん中にある棟も多いので、原点ではなく棟の根元を軸にする）
        const m = s.mesh, la = Math.random() * 6.283;
        m.updateMatrix();
        const piv = new THREE.Vector3(c.x, this.world.heightAt(c.x, c.z), c.z);
        if (m.parent) { m.parent.updateMatrixWorld(); m.parent.worldToLocal(piv); }
        (this.falling || (this.falling = [])).push({ s, t: 0, burnt: true, sy: m.scale.y, m0: m.matrix.clone(), piv, lean: new THREE.Vector3(Math.cos(la), 0, Math.sin(la)), c });
        return;
      }
      s.mesh.visible = false;
      if (gate) (this.falling || (this.falling = [])).push({ s, t: 0, door: true, c });
      return;
    }
    (this.falling || (this.falling = [])).push({ s, t: 0, end: this.structRestAngle(s) });
  },
  // 壊れた時の破片・土埃・音（構造物ごとに一度だけ。破片は使い回しの入れ物から出し、毎コマ new しない）
  shatter(s, c, gate) {
    if (s._shattered) return;
    s._shattered = true;
    const W = this.world, gy = detailGround(W, c.x, c.z);
    // 打った者の向きから飛ぶ（無ければ散らばる）
    let nx = 0, nz = 0;
    if (s.hitFrom) { const L = Math.hypot(c.x - s.hitFrom.x, c.z - s.hitFrom.z) || 1; nx = (c.x - s.hitFrom.x) / L; nz = (c.z - s.hitFrom.z) / L; }
    const len = s.seg ? Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) : (s.w || 3);
    const D = this.debris;
    const visible = this.fxVisible(c.x, gy + 1, c.z);
    const count = gate ? 18 : Math.min(12, 4 + Math.round(len * 1.2));
    const n = visible ? (S.reduceMotion ? Math.ceil(count / 2) : count) : 0;
    for (let k = 0; k < n; k++) {
      const i = D.i = (D.i + 1) % D.N, o = i * 3;
      const t = (Math.random() - 0.5) * (s.seg ? 1 : 0.8);
      const px = s.seg ? c.x + (s.seg[2] - s.seg[0]) * t : c.x + (Math.random() - 0.5) * len * 0.8;
      const pz = s.seg ? c.z + (s.seg[3] - s.seg[1]) * t : c.z + (Math.random() - 0.5) * 0.6;
      D.pos[o] = px; D.pos[o + 1] = gy + 0.4 + Math.random() * (gate ? 2.6 : 1.4); D.pos[o + 2] = pz;
      const sp = 1 + Math.random() * (gate ? 3.5 : 2.5);
      D.vel[o] = nx * sp + (Math.random() - 0.5) * 3; D.vel[o + 1] = 1.5 + Math.random() * (gate ? 4.5 : 3); D.vel[o + 2] = nz * sp + (Math.random() - 0.5) * 3;
      D.rot[o] = Math.random() * 6.3; D.rot[o + 1] = Math.random() * 6.3; D.rot[o + 2] = Math.random() * 6.3;
      D.spin[o] = (Math.random() - 0.5) * 14; D.spin[o + 1] = (Math.random() - 0.5) * 10; D.spin[o + 2] = (Math.random() - 0.5) * 14;
      const big = Math.random();
      D.size[o] = 0.4 + big * (gate ? 1.1 : 0.6); D.size[o + 1] = 0.6 + Math.random() * 0.6; D.size[o + 2] = 0.6 + Math.random() * 0.8;
      D.life[i] = 14 + Math.random() * 6; D.gy[i] = -999;
    }
    if (n) D.live = true;
    // 土埃：低く広がる煙と、細かい土の粒
    if (visible && W.dustCloud) { W.dustCloud(c.x, c.z, true); W.dustCloud(c.x + nx * 1.5, c.z + nz * 1.5, gate); if (gate) W.dustCloud(c.x - nx, c.z - nz, true); }
    this.burst(c.x, gy + 1, c.z, gate ? 22 : 12, 'dust', nx, nz);
    // 重い音：木の裂ける音と、倒れて地を打つ低い響き（扉は少し遅れて地に落ちる）
    this.play('crash', c, gate ? 1.3 : 0.9);
    this.play(gate ? 'gateBash' : 'wood', c, 1);
  },
  buildDebris() {
    if (this.debris) return this.debris;
    const N = 64;
    const geo = new THREE.BoxGeometry(0.12, 0.06, 0.9);
    // 木の色は下の一片ごとの色にある。指定した戦では茶を二重に掛けず、黒く潰さない。
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({
      color: this.world.def.naturalWoodDebris ? 0xffffff : 0x6a5038,
    }), N);
    // 12/12 クラウド 田野の持ち主（重さ）：破片の無い間（count 0）は描かない（毎コマの空の描き一回を削る）
    mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // 割れた木口は明るく、古い面は暗く（一枚ずつ色を変える）
    const col = new THREE.Color();
    const z0 = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < N; i++) { mesh.setColorAt(i, col.setHex(0x6a5038).multiplyScalar(0.7 + ((i * 37) % 11) / 11 * 0.6)); mesh.setMatrixAt(i, z0); }
    this.scene.add(mesh);
    this.debris = { mesh, N, i: 0, pos: new Float32Array(N * 3), vel: new Float32Array(N * 3), rot: new Float32Array(N * 3), spin: new Float32Array(N * 3), size: new Float32Array(N * 3), life: new Float32Array(N), gy: new Float32Array(N), live: false,
      m4: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), sc: new THREE.Vector3() };
    return this.debris;
  },
  updateDebris(dt) {
    const D = this.debris;
    if (!D || !D.live) return;
    let any = false;
    for (let i = 0; i < D.N; i++) {
      if (D.life[i] <= 0) { if (D.size[i * 3]) { D.size[i * 3] = 0; D.mesh.setMatrixAt(i, D.m4.makeScale(0, 0, 0)); } continue; }
      any = true;
      const o = i * 3;
      D.life[i] -= dt;
      if (D.gy[i] === -999 || D.pos[o + 1] > D.gy[i] + 0.04) {
        D.vel[o + 1] -= 9.8 * dt;
        for (let a = 0; a < 3; a++) { D.pos[o + a] += D.vel[o + a] * dt; D.rot[o + a] += D.spin[o + a] * dt; }
        const g = detailGround(this.world, D.pos[o], D.pos[o + 2]) + 0.03;
        if (D.pos[o + 1] <= g) {
          // 地に当たって少し跳ね、やがて寝る
          D.pos[o + 1] = g;
          if (D.vel[o + 1] < -2.5) { D.vel[o + 1] *= -0.3; D.vel[o] *= 0.5; D.vel[o + 2] *= 0.5; for (let a = 0; a < 3; a++) D.spin[o + a] *= 0.4; }
          else {
            D.gy[i] = g;
            if (this.world.def.groundedWoodDebris) {
              // 越前の坂だけ。停止時に一度読み、止まった破片で高さを調べ続けない。
              const x = D.pos[o], z = D.pos[o + 2], yaw = D.rot[o + 1];
              const sn = Math.sin(yaw), cs = Math.cos(yaw);
              const gx = detailGround(this.world, x + .3, z) - detailGround(this.world, x - .3, z);
              const gz = detailGround(this.world, x, z + .3) - detailGround(this.world, x, z - .3);
              const pitch = -Math.atan((gx * sn + gz * cs) / .6);
              D.rot[o] = pitch;
              D.rot[o + 2] = Math.atan((gx * cs - gz * sn) / .6 * Math.cos(pitch));
              // 厚みの半分を法線方向へ残し、上り側の木口を土へ埋めない。
              D.pos[o + 1] = D.gy[i] = g - .03 + .03 * D.size[o + 1] * Math.hypot(1, gx / .6, gz / .6);
            } else {
              D.rot[o] = Math.round(D.rot[o] / Math.PI) * Math.PI;
              D.rot[o + 2] = Math.round(D.rot[o + 2] / Math.PI) * Math.PI;
            }
          }
        }
      }
      // 終わりの 2 秒で地に沈む
      const k = Math.min(1, D.life[i] / 2);
      D.p.set(D.pos[o], D.pos[o + 1] - (1 - k) * 0.12, D.pos[o + 2]);
      D.q.setFromEuler(D.e.set(D.rot[o], D.rot[o + 1], D.rot[o + 2], this.world.def.groundedWoodDebris ? 'YXZ' : 'XYZ'));
      D.sc.set(D.size[o], D.size[o + 1], D.size[o + 2]);
      D.mesh.setMatrixAt(i, D.m4.compose(D.p, D.q, D.sc));
    }
    D.mesh.count = any ? D.N : 0; D.mesh.visible = any;
    D.mesh.instanceMatrix.needsUpdate = true;
    D.live = any;
  },
  // 火矢が刺さった：三本目で火がつき、柵・門・小屋は一分ほどかけて燃えて倒れる（戦の定義の onStructHit／onStructDestroyed も呼ぶ）
  igniteStruct(s, p) {
    if (!s.alive || s.maxHp > 1e8 || s.fireProof) return;
    s.burn = (s.burn || 0) + 1;
    if (s.burn < 3 || s.fireF) return;
    const q = s.seg ? { x: p.x, z: p.z } : { x: s.x, z: s.z };
    // 12/04 F15（1.11 重さ）：昼の戦で火矢が柵・門に火を付けた時も、全部の材質の絵の仕組みの作り直しを起こさない（world_fire.js quietFireNow・絵は同じ）
    s.fireF = this.world.addFire(q.x, q.z, { size: s.seg ? 1 : Math.min(3.6, 1.6 + (s.r || 1) * 0.25), quietFill: !!this.world.quietFireNow?.() });
    const width = s.seg ? Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) : s.w || (s.r || 2) * 2;
    this.world.addScorch(q.x, q.z, width, s.seg ? 2 : s.d || width, s.seg ? -Math.atan2(s.seg[3] - s.seg[1], s.seg[2] - s.seg[0]) : 0);
    // 着火時に大きな建物を一括走査しない。材質の複製は次の更新から少しずつ進める。
    s.burnMats = [];
    s.charWork = s.mesh ? { nodes: [s.mesh], indices: [-1], copies: new Map() } : null;
    s.charK = 1;
    s.charT = 0;
    s.charIndex = 0;
    s.charLeft = 0;
    s.burnT = 0;
    (this.burning || (this.burning = [])).push(s);
    this.play('knock', q, 0.4);
  },
  charMaterial(s, mat) {
    if (!mat || !mat.color) return mat;
    const copies = s.charWork.copies;
    if (copies.has(mat)) return copies.get(mat);
    const m = mat.clone(), color = mat.color.clone();
    if (K1219CHM && mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) {
      m.onBeforeCompile = mat.onBeforeCompile; m.customProgramCacheKey = mat.customProgramCacheKey;
      globalThis.__matAlias?.(mat, m);   // 見通しの抜きの印も写す（player.js。写しにもう一度足して鍵を伸ばさない。火の照りは鍵に印があるので二度足さない）
    }
    copies.set(mat, m);
    s.burnMats.push({ m, color });
    m.color.copy(color).multiplyScalar(s.charK);
    return m;
  },
  prepareBurningMaterials() {
    // 同時に何棟燃えても、全棟合わせて一コマ六十四手・約半ミリ秒まで。
    // 深さ分の入れ物を使い、子の一覧や走査用の関数を毎コマ作らない。
    const start = performance.now();
    let steps = 0;
    for (const s of this.burning) {
      const work = s.charWork;
      if (!work) continue;
      const nodes = work.nodes, indices = work.indices;
      while (nodes.length) {
        const top = nodes.length - 1, o = nodes[top];
        if (indices[top] === -1) {
          if (o.isMesh) {
            if (Array.isArray(o.material)) {
              const mats = o.material.slice();
              for (let i = 0; i < mats.length; i++) mats[i] = this.charMaterial(s, mats[i]);
              o.material = mats;
            } else o.material = this.charMaterial(s, o.material);
          }
          indices[top] = 0;
        }
        // 一括描画の柵の実体には子がない。共有の材質は替えず、走査を終える。
        if (indices[top] < (o.children?.length || 0)) {
          nodes.push(o.children[indices[top]++]); indices.push(-1);
        } else { nodes.pop(); indices.pop(); }
        if (!nodes.length) s.charWork = null;
        if (++steps >= 64 || (steps % 8 === 0 && performance.now() - start >= 0.5)) return;
      }
    }
  },
  updateBurningColors() {
    const B = this.burning;
    if (!B.length) return;
    // 焦げ色も全棟合わせて六十四材質・約半ミリ秒まで。棟を順番に替え、
    // 大きな一棟の塗り直しで、後から燃えた棟を待たせない。入れ物は増やさない。
    const start = performance.now();
    let steps = 0, idle = 0;
    while (steps < 64 && idle < B.length) {
      const at = (this.burnColorAt || 0) % B.length, s = B[at];
      this.burnColorAt = at + 1;
      if (!s.charLeft) { idle++; continue; }
      idle = 0;
      for (let n = 0; n < 8 && s.charLeft > 0; n++) {
        s.charIndex %= s.burnMats.length;
        const c = s.burnMats[s.charIndex++];
        c.m.color.copy(c.color).multiplyScalar(s.charK);
        s.charLeft--; steps++;
        if (steps >= 64 || (steps % 8 === 0 && performance.now() - start >= 0.5)) return;
      }
    }
  },
  updateBurning(dt) {
    const B = this.burning;
    if (!B || !B.length) return;
    this.prepareBurningMaterials();
    for (let i = B.length - 1; i >= 0; i--) {
      const s = B[i];
      s.burnT += dt;
      s.charT += dt;
      if (s.charT >= 0.5) {
        s.charT = 0;
        const k = s.alive ? Math.max(0.12, s.hp / (s.maxHp || 100)) : 0.12;
        s.charK = k;
        // 前の塗り直しの続きから、新しい焦げ色を順に渡す。
        s.charLeft = s.burnMats.length;
      }
      if (s.alive) {
        // 雨の中では燃え方が弱い。門の fireResistance（束29）があれば、さらに損を抑える
        s.hp -= dt * (s.maxHp || 100) / 60 * (1 - 0.7 * Math.min(1, this.rain || 0)) * (1 - (s.fireResistance || 0));
        s.hitT = this.time;
        if (s.hp <= 0) { s.alive = false; s.hp = 0; this.structFall(s); if (this.hooks.onStructDestroyed) this.hooks.onStructDestroyed(s); s.burnT = 0; }
        else this.structWear(s);
      } else if (s.burnT > 25) {
        // 倒れてから 25 秒で火は消える
        if (s.fireF && this.world.removeFire) this.world.removeFire(s.fireF);
        s.fireF = null; s.charWork = null; B.splice(i, 1);
      }
    }
    this.updateBurningColors();
  },
  updateFalling(dt) {
    this.updateBurning(dt);
    this.updateDebris(dt);
    if (!this.falling || !this.falling.length) return;
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const F = this.falling[i];
      F.t += dt;
      if (F.door) { this.breakDoor(F, i); continue; }
      if (F.burnt) {
        const k = Math.min(1, F.t / 2.4);
        const m = F.s.mesh, kk = k * k;
        if (F.m0) {
          // 根元を軸に：傾き（最大0.14）・縦につぶれ（0.18 まで）・裾の広がり（1.12 まで）
          const M = _burnM.makeTranslation(F.piv.x, F.piv.y, F.piv.z)
            .multiply(_burnR.makeRotationAxis(F.lean, 0.14 * Math.sin(k * 1.571)))
            .multiply(_burnS.makeScale(1 + 0.12 * kk, 1 - 0.82 * kk, 1 + 0.12 * kk))
            .multiply(_burnT.makeTranslation(-F.piv.x, -F.piv.y, -F.piv.z))
            .multiply(F.m0);
          M.decompose(m.position, m.quaternion, m.scale);
          if (!m.matrixAutoUpdate) m.updateMatrix();
        } else m.scale.y = F.sy * (1 - 0.82 * kk);
        if (k >= 1) {
          this.falling.splice(i, 1);
          // 崩れ落ちた所から土煙と灰が立つ（一度だけ）
          if (F.c) this.burst(F.c.x, this.world.heightAt(F.c.x, F.c.z) + 0.4, F.c.z, 12, 'dust');
        }
        continue;
      }
      const k = Math.min(1, F.t / 0.8);
      const endAngle = F.end ?? F.s.fallAngle ?? 1.35;
      this.structTilt(F.s, 0.16 + (endAngle - 0.16) * k * k);
      if (k >= 1) {
        this.falling.splice(i, 1);
        const [ax, az, bx, bz] = F.s.seg;
        this.burst((ax + bx) / 2, this.world.heightAt((ax + bx) / 2, (az + bz) / 2) + 0.2, (az + bz) / 2, 10, 'dust');
      }
    }
  },
  // 破られた扉：戦の定義が fall() で倒れた形にした後、閉じた形から 0.75 秒かけて倒れ込ませる（重いので初めはゆっくり、最後に地を打つ）
  breakDoor(F, i) {
    const m = F.s.mesh, L = m && m.userData && m.userData.leaves;
    if (!F.to) {
      // 倒れた形にするのは戦の側（siege_gate の updateGates など）で、一二コマ遅れることがある。0.4 秒待って来なければ破片と土埃だけ
      if (!L || !m.visible) { if (!L || F.t > 0.4) this.falling.splice(i, 1); return; }
      F.to = L.map((pv) => ({ r: pv.rotation.clone(), y: pv.position.y, z: pv.position.z, y0: 0, z0: 0 }));
      F.t = 0;
    }
    const k = Math.min(1, F.t / 0.75), e = k * k * k;
    L.forEach((pv, j) => { const T = F.to[j]; pv.rotation.set(T.r.x * e, T.r.y * e, T.r.z * e); pv.position.y = T.y * e; pv.position.z = T.z * e; });
    if (k >= 1) {
      this.falling.splice(i, 1);
      const gy = this.world.heightAt(F.c.x, F.c.z);
      this.burst(F.c.x, gy + 0.2, F.c.z, 16, 'dust');
      if (this.world.dustCloud) this.world.dustCloud(F.c.x, F.c.z, true);
      this.play('doorSlam', F.c, 1.2);
    }
  },
  updateStains(dt) {
    if (!this.stains) return;
    this.stainT = (this.stainT || 0) + dt;
    if (this.stainT < 0.2) return;
    const st = this.stainT; this.stainT = 0;
    // 11/17 K365 cloud-40：戦の途中で設定を「血なし」にしたら、もう地面にある血の跡も消す（前は48枚が乾くまで残った）
    if (this.hideBlood || !bloodLv()) {
      if (!this.stains.length) return;
      for (const o of this.stains) { o.m.visible = false; this.stainPool.push(o); }
      this.stains.length = 0;
      return this.syncStains();
    }
    // 11/17 K365 cloud-40：途中で「少なく」にしたら、もう出ている跡も「少なく」の薄さへ（戻せば元へ）
    const lvNow = bloodLv();
    for (let i = this.stains.length - 1; i >= 0; i--) {
      const o = this.stains[i];
      if (o.lv && o.lv !== lvNow) { o.op *= lvNow === 1 ? 0.68 : 1 / 0.68; o.lv = lvNow; }
      o.t += st;
      const k = o.t / o.life;
      if (k >= 1) { o.m.visible = false; this.stainPool.push(o); this.stains.splice(i, 1); continue; }
      // 水の濁りは流れて広がり、色は乾かさずに薄れる
      if (o.water) { o.m.position.x += o.dx * st; o.m.position.z += o.dz * st; const g = 0.3 + 0.7 * Math.min(1, k * 2); o.m.scale.set(o.sx * g, 1, o.sz * g); o.m.material.opacity = o.op * Math.min(1, (1 - k) * 1.5); continue; }   // 初めの三分の一は濃いまま流れ、後で薄れる
      // 倒れた者の下の血だまりは、しばらくかけて広がる
      //   11/11 kaito：数秒で広がる。初めの一、二秒で大きく滲み、四秒ほどでほぼ広がり切る（前は十二秒かけて一様に）
      //   11/11 kaito（血だまりを雨・雪の戦に合わせる）：雨なら水で滲んで広がり（最大 +35%）淡くなり早く流れる／雪なら白に映えて濃い赤のまま乾かず長く残る
      const rainK = Math.min(1, Math.max(this.rain || 0, this.world.rainLevel || 0, (this.world.wetness || 0) * 0.6)), snowy = !!this.world.def.snow;
      if (o.grow && !this.world.def.groundStains) { const g = (1 - 0.75 * Math.exp(-o.t / 1.6)) * (1 + 0.35 * rainK * Math.min(1, o.t / 6)); o.m.scale.set(o.sx * g, 1, o.sz * g); }
      if (rainK > 0.15 && !snowy) o.t += st * rainK * 0.8;   // 雨に流されて、早く薄れる
      // 乾く：暗い赤 → 土の茶。終わりの三割で薄れて消える
      // 11/18 K365 cloud-40（物差し Ghost of Tsushima）：倒れた者の血だまりは四割の時で乾き切り、寄りで土と見分けがつかなかった。
      //   濡れた深い赤をしばらく保ち、ゆっくり乾かす（飛び散りの小さな跡は今のまま早く乾く）
      const dry = Math.min(1, k * (o.grow ? 1.4 : 2.5)) * (snowy ? 0.35 : 1);
      // 乾く：暗い赤茶 → 黒ずんだ茶
      const dk = 1 - 0.1 * Math.min(4, (o.n || 1) - 1); // 重なって討たれた所ほど黒ずむ
      if (o.grow) o.m.material.color.setRGB((0.27 - 0.1 * dry) * dk, (0.028 + 0.03 * dry) * dk, (0.022 + 0.018 * dry) * dk);   // 濡れた深い赤 → 乾いた赤茶（描く順を直したので明るくしすぎない。桶狭間・三方ヶ原の日なたの寄りで塗った赤に見えた）
      else o.m.material.color.setRGB((0.36 - 0.2 * dry) * dk, (0.05 + 0.02 * dry) * dk, (0.035 + 0.015 * dry) * dk);
      if (o.mud) o.m.material.color.setRGB(o.m.material.color.r * 0.55 + 0.03, o.m.material.color.g + 0.03, o.m.material.color.b + 0.02);   // 泥水に混じった黒ずんだ赤茶
      o.m.material.opacity = Math.min(0.97, o.op * (1 - 0.35 * dry) * (1 - 0.4 * rainK) * (snowy ? 1.12 : 1)) * Math.min(1, (1 - k) / 0.3);
    }
    this.syncStains();
  },
  updateFallenHorses(dt) {
    const F = this.fallenHorses;
    if (!F) return;
    let excess = F.length - (this._memCapHorses ?? 16);   // 記憶の見張り（mem_guard.js）が天井の手前で 8・4 へ下げる
    for (const o of F) if (o.fadeAt != null) excess--;
    const view = this._groundView || this.playerUnit?.pos;
    while (excess > 0) {
      let retire = null, far = 45;
      for (const o of F) {
        if (o.fadeAt != null || o.t < 4) continue;
        const d = view ? Math.hypot(o.h.position.x - view.x, o.h.position.z - view.z) : 100;
        if (this._viewFrustum) { this.tmpSphere.center.copy(o.h.position); if (this._viewFrustum.intersectsSphere(this.tmpSphere)) continue; }
        if (d > far) { far = d; retire = o; }
      }
      if (!retire) break; retire.fadeAt = this.time; excess--;
    }
    for (let i = F.length - 1; i >= 0; i--) {
      const o = F[i];
      o.t += dt;
      // 駆けていた馬はのめりながら少し滑って止まる
      if (o.vx && o.t < 1) { const k = (1 - o.t) * dt; o.h.position.x += o.vx * k; o.h.position.z += o.vz * k; o.h.position.y = this.world.heightAt(o.h.position.x, o.h.position.z); }
      // 11/8 critic60 八尾・若江（BL7・BH7「乗り手のいない馬が後ろ足で立ったまま残る」）：倒れる動きが四秒で止まり、棹立ちのまま固まった。倒れ切るまで動かす
      if (o.t < 9) animateHorse(o.h, dt, 0);
      if (NEUMA) horseLie(this, o);
      // 倒れた馬は戦の跡として残し、見えない遠い馬から薄れさせる
      if (o.fadeAt != null) {
        const elapsed = this.time - o.fadeAt; this.fadeGround(o.h, Math.min(4, Math.max(1, Math.ceil(elapsed * 2))));
        if (elapsed >= 2) { this.scene.remove(o.h); F.splice(i, 1); horseSolidOff(this, o); }
      }
    }
  },
  updateLooseHorses(dt) {
    this.updateFallenHorses(dt);
    const L = this.looseHorses;
    if (!L) return;
    const P = this.playerUnit;
    const hidV = F24LOOSE && L.length ? looseViewPrep(this.world) : false;
    for (let i = L.length - 1; i >= 0; i--) {
      const o = L[i];
      o.t += dt;
      const p = o.h.position, H = o.h.userData.horse;
      if (H) H.loose = true;   // 主を失った馬だけ、立ち止まって草を嗅ぐ（humans_horse_animate の idle3）
      let want;
      o.shyT = (o.shyT || 0) - dt; o.neighT = (o.neighT || 0) - dt;
      // kaito 12/03 H3「死んだ味方の馬に R で乗ろうとしても乗れない」：遠くで主を失った味方の馬は逃げ出し、寄ると驚いて離れた。
      //   味方の家の馬は味方の人に慣れている。徒の本人（乗れる身）が 12m 内に寄れば、逃げも驚きもせず立ち止まって手綱を待つ
      const allyNear = !!(P && P.alive && !P.mounted && P.mayRide !== false && !o.kept && o.from && o.from.team === P.team && Math.abs(P.pos.y - p.y) < 1.5 && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 12);
      if (allyNear) { o.tame = true; o.shyT = Math.min(o.shyT, 0); o.away = null; }
      // K715：落ちた持ち主が生きて戻ろうとしている四十秒の間、その馬は少し駆けただけで止まって待つ（前は駆け去って二十五秒で消え、乗れる馬が無かった）
      const w = o.owner, waited = !!(w && w.alive && !w.mounted && !w.fleeing && !w.group?.routed && this.time - w.lostHorseAt < 40);
      const staying = o.stay > this.time || allyNear || waited && o.t > 1.2;   // K433：倒れた騎馬武者の馬は、しばらく逃げずにその場に立つ
      if (!o.tied && !staying && horseLooseDanger(this, o.h, this.time) && !(o.held > 0)) {   // 繋いだ馬（horse_more.js）は縄で逃げない
        o.kept = false; o.calm = false; o.shyT = Math.max(o.shyT, 3);
        o.shyDir = o.heading + 0.5;
      }
      if (o.held > 0) {
        // 手綱を取られている間：人の方へ向き直り、首を振って足踏みし、だんだん落ち着く
        o.held -= dt;
        if (P) o.heading += angleDiff(o.heading, Math.atan2(P.pos.x - p.x, P.pos.z - p.z)) * Math.min(1, dt * 2.2);
        want = 0;
        if (H && (H.snortT || 0) > 0.6) H.snortT = 0;
      } else if (o.kept) {
        // プレイヤーが降りて置いた馬：その場で待つ。主が二十m より離れて八秒経てば、ほかの空馬と同じく下がる（11/6 共通 BL7）
        want = 0;
        const far = !P || !P.alive || Math.hypot(P.pos.x - p.x, P.pos.z - p.z) > 20;
        o.farT = far ? (o.farT || 0) + dt : 0;
        if (o.farT > 8 && o.mine) { o.kept = false; o.calm = false; o.t = 0; }
      } else {
        // 近づく人に驚いて少し逃げ、嘶く。止まって落ち着いた馬や、後ろから静かに寄れば逃げない
        if (o.tame && o.t > 1.5 && o.shyT <= 0) o.calm = true;
        if (P && P.alive && !P.mounted && o.shyT <= -1.5 && !o.tame) {
          const dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz);
          if (d < 6.5 && d > 0.1) {
            const behind = (Math.sin(o.heading) * dx + Math.cos(o.heading) * dz) / d < -0.45;
            const quiet = Math.hypot(P.vel.x, P.vel.z) < 4.2;
            if (!(quiet && (o.calm || behind))) {
              o.calm = false;
              o.shyT = 1.1 + Math.random() * 0.6;
              o.shyDir = Math.atan2(-dx, -dz) + (Math.random() - 0.5) * 0.8;
              o.t = Math.min(o.t, 12);
              if (H) H.spook = 1;
              if (o.neighT <= 0) { this.play('neigh', p, 0.6); o.neighT = 3; }
            }
          }
        }
        // 主を失った馬は戦場で草を食まず逃げ続ける。疲れたら歩いて離れる。
        // 落ち着いた空馬も戦場の真ん中に突っ立たせず、ゆっくり歩いて離れる（11/6 共通 馬・乗り手）
        want = staying ? 0 : o.shyT > 0 ? 6 : o.calm ? (o.mine ? 0 : o.tame ? 1.4 : 3.2) : 7.5;
        // youken H3：本人が R で呼んだ空馬（player_move の callO）は八秒まで本人の方へ歩いて来て、一・五m で止まる
        if (o.callT > this.time && P && P.alive && !P.mounted) {
          const dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz);
          if (d > 1.5) { want = Math.min(3, d); o.shyT = Math.min(o.shyT, 0); o.away = null; o.heading += angleDiff(o.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 4); } else { want = 0; o.callT = 0; }
        }
        // 主を失った馬・下馬した騎馬の馬は、敵から離れる向きへ去る（乱戦や村の真ん中に鞍だけの馬を残さない。11/6 共通 馬・乗り手）
        if (!o.tame && !o.mine && !(o.awayAt > this.time)) {
          o.awayAt = this.time + 1.5;
          const pr = o.probe || (o.probe = { pos: p, team: o.from ? o.from.team : -1 });
          const f = pr.team >= 0 && this.nearestEnemy ? this.nearestEnemy(pr, 40) : null;
          o.away = f ? Math.atan2(p.x - f.pos.x, p.z - f.pos.z) : o.away;
        }
      }
      const stats = o.stats || o.from;
      if (stats) {
        stats.hfat = Math.max(0, Math.min(1, (stats.hfat || 0) + dt * (o.spd > 6 ? 1 / 360 : o.spd > 2.5 ? -1 / 300 : o.spd > 0.5 ? -1 / 150 : -1 / 90)));
        if (horseExhausted(H, stats.hfat)) want = Math.min(want, 2.2);
        const health = (stats.hp ?? 100) / (stats.maxHp || stats.max || 100);
        want *= Math.max(0.3, Math.min(1, health / 0.6));
      }
      o.spd += (want - o.spd) * Math.min(1, dt * (o.held > 0 || o.shyT > 0 ? 3 : 1.2));
      o.calm = !!o.kept || (o.calm && o.shyT <= 0);
      if (o.shyT > 0 && !(o.held > 0)) o.heading += angleDiff(o.heading, o.shyDir) * Math.min(1, dt * 4);
      else if (!o.kept && !(o.held > 0) && o.away != null && !o.tame) o.heading += angleDiff(o.heading, o.away) * Math.min(1, dt * 1.5);
      else if (!o.kept && !(o.held > 0) && !staying) o.heading += Math.sin(o.t * 0.4 + i) * 0.15 * dt;
      horseLooseMove(this, o, dt);
      // 12/27 uma1227：塞がれた空馬は向きを一コマで 1.3 跳ねる（horse_reality.js）。見える向きは一秒に三・五（約二百度）までで追う（?uma1227=0 で前）
      if (UMA1227) o.h.rotation.y += Math.max(-3.5 * dt, Math.min(3.5 * dt, angleDiff(o.h.rotation.y, o.heading))); else o.h.rotation.y = o.heading;
      // 遠い（70m より先）空馬は三コマに一度だけ動かす（数を増やしても重くしない）
      const far = P && Math.abs(P.pos.x - p.x) + Math.abs(P.pos.z - p.z) > 90;
      o.acc = (o.acc || 0) + dt;
      let run = !far || (o.sk = ((o.sk || 0) + 1) % 3) === 0;
      // 12/18 F24（?f24loose=1）：画面にも影の箱にも入らない空馬は、骨の姿勢を 0.25 秒ぶんためて一度に進める（見えない間の姿勢は描かれない。入れば次のコマでためた分を進める）
      if (run && hidV && o.acc < LOOSE_HID_STEP && looseHidden(p)) run = false;
      if (run) { animateHorse(o.h, o.acc, o.spd); o.acc = 0; }
      // 長く放っておいた空馬は消す（置いた馬と、プレイヤーのすぐそばの馬は残す）。11/6 共通 BL7：四十五秒で消し、戦の中に突っ立たせない
      if (!o.kept && !(o.held > 0) && !waited && (Math.abs(p.x) > (this.world.def.moveLim || 176) + 8 || Math.abs(p.z) > (this.world.def.moveLim || 176) + 8 || o.t > (o.tame ? 120 : 25)) && !(P && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < (o.tame ? 40 : 12) && (o.tame || o.t < 40))) { this.scene.remove(o.h); L.splice(i, 1); }   // 11/8 critic60（BL7）：本人のそばでも、主を失った馬を四十秒より長く田の道に立たせない
    }
  },

  // ---------------- 粒子（血しぶき・土・布の埃）と火花 ----------------
  buildParticles() {
    if (this.points) return;
    this.buildDebris();
    this.fxStats = { burstCalls: 0, burstEmitted: 0, burstParticles: 0, sparkCalls: 0, sparkEmitted: 0 };
    this.fxSphere = new THREE.Sphere(new THREE.Vector3(), 0);
    // 血・土四百枠と火花百二十枠を一つの形・材質で描く。互いの枠を奪わない。
    const N = 400, sparks = 120, total = N + sparks;
    this.pN = N; this.sN = sparks;
    this.pPos = new Float32Array(total * 3);
    this.pVel = new Float32Array(total * 3);
    this.pCol = new Float32Array(total * 3);
    this.pLife = new Float32Array(total);
    this.pGround = new Float32Array(N);
    this.sPos = this.pPos.subarray(N * 3);
    this.sVel = this.pVel.subarray(N * 3);
    this.sLife = this.pLife.subarray(N);
    this.pIdx = this.sIdx = 0;
    const kind = new Float32Array(total), col = new THREE.Color(0xffd98a);
    for (let i = 0; i < total; i++) {
      this.pPos[i * 3 + 1] = -999;
      if (i >= N) {
        kind[i] = 1;
        this.pCol[i * 3] = col.r; this.pCol[i * 3 + 1] = col.g; this.pCol[i * 3 + 2] = col.b;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('fxSpark', new THREE.BufferAttribute(kind, 1).setUsage(THREE.DynamicDrawUsage));
    this.pKind = kind;
    const mat = new THREE.PointsMaterial({ vertexColors: true, size: 0.06, transparent: true, opacity: 0.9, depthWrite: false, map: roundDot(), alphaTest: 0.02,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    // 通常の粒は透過、火花は加算のまま、一回で描く。大きさと明るさも従来どおり。
    this.fxLight = { value: 1 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.fxLight = this.fxLight;
      shader.vertexShader = 'attribute float fxSpark; varying float vFxSpark;\n' + shader.vertexShader;
      // 11/2 夕 kaito「斬った時に血しぶきをちゃんと出す」：血の粒（印 2）は三倍の大きさ（6cm の点では iPad で見えなかった）
      // K1889：点の大きさは画角に依らないので、撃った先を寄せて見せる画（画角 19 度より狭い）では木くず・血が十分の一に縮んでいた。狭い画の時だけ画角に合わせる
      shader.vertexShader = shader.vertexShader.replace('gl_PointSize = size;', 'float fxB = step(1.5, fxSpark); vFxSpark = fxSpark * (1.0 - fxB); gl_PointSize = size * (projectionMatrix[1][1] > 6.0 ? projectionMatrix[1][1] / 2.14 : 1.0) * mix(mix(1.0, 0.8333333, vFxSpark), ' + (K1221CHI ? '0.6 + 1.0' : '1.0 + 1.7') + ' * fract(fxSpark) + 1.1 * step(2.9, fxSpark), fxB);');   // 三番台＝本人が討ち取った一筋（K1398）だけ大きく
      // K360（11/17 検品：佐和山・根白坂・岩石城で画面の真ん中に茶色のぼやけた丸い塊）：粒は近いほど大きく描くので、カメラのすぐ前の土ぼこり・血の粒が画面いっぱいの丸になった。粒の大きさは二十八点まで
      // 12/11 F12（比叡山 150 秒：本人の背と倒れた兵の脇に、薄茶の半透明の丸い板が浮いた）：上限の 28 点のままの粒が、カメラのすぐ前では縁のぼけた丸い板に見える。
      //   28 点を越える近さの粒は、近いほど小さく描く（28 点で今と同じ・その先は 784÷大きさ・下限 6 点）。遠い粒・粒の数・色は同じ。?f12tsubu=1 の時だけ（既定は前のまま）
      shader.vertexShader = shader.vertexShader.replace('#include <logdepthbuf_vertex>', (F12TSUBU ? 'gl_PointSize = gl_PointSize > 28.0 ? max(6.0, 784.0 / gl_PointSize) : gl_PointSize;' : 'gl_PointSize = min(gl_PointSize, 28.0);') + '\n#include <logdepthbuf_vertex>');
      shader.fragmentShader = 'varying float vFxSpark; uniform float fxLight;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <premultiplied_alpha_fragment>',
        '#include <premultiplied_alpha_fragment>\ngl_FragColor.rgb *= gl_FragColor.a * mix(fxLight, 0.95 / 0.9, vFxSpark); gl_FragColor.a *= 1.0 - vFxSpark;');
      // K2011：血の粒は丸い点でなく、十六通りのしぶきの形（印の端数で選ぶ）。尾のある形は面が小さいので一回り大きく。粒の数は同じ
      if (K2011FX) {
        const B = fxBook('blood');
        shader.uniforms.fxShape = B.book; shader.uniforms.fxShapeOn = B.uBook;
        shader.vertexShader = 'uniform float fxShapeOn; varying float vFxCell;\n' + shader.vertexShader.replace('#include <logdepthbuf_vertex>',
          'vFxCell = (fxShapeOn > 0.5 && fxSpark > 1.5) ? floor(fract(fxSpark * 97.31) * 16.0) : -1.0;\nif (vFxCell >= 0.0) gl_PointSize *= 1.6;\n#include <logdepthbuf_vertex>');
        shader.fragmentShader = 'uniform sampler2D fxShape; varying float vFxCell;\n' + shader.fragmentShader.replace('#include <map_particle_fragment>',
          `if (vFxCell > -0.5) {
            float c = floor(vFxCell + 0.5);
            vec4 s = texture2D(fxShape, (clamp(vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y), 0.02, 0.98) + vec2(mod(c, 4.0), 3.0 - floor(c / 4.0))) * 0.25);
            diffuseColor.rgb *= 0.35 + 0.8 * s.r; diffuseColor.a *= s.a;
          } else {
            #include <map_particle_fragment>
          }`);
      }
    };
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    // 自分の一撃が当たった所の閃き（S：当たったか分かりにくい）。一枚の板を使い回し、0.12 秒だけ光らせる。字は出さない
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,236,190,.75)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(255,250,235,.95)';
    // K1756-16（文句「白い十字の光・照準が出る。何の印か分からない」）：四方にそろった星は照準に見えた。向きと長さの不揃いな火花の筋にする（大きさ・色・出る時は同じ・?k1756m2=0 で前）
    if (typeof location !== 'undefined' && /[?&]k1756m2=0(&|$)/.test(location.search)) { c.beginPath(); c.moveTo(32, 0); c.lineTo(35, 29); c.lineTo(64, 32); c.lineTo(35, 35); c.lineTo(32, 64); c.lineTo(29, 35); c.lineTo(0, 32); c.lineTo(29, 29); c.closePath(); c.fill(); }
    else for (const [a, len] of [[0.2, 31], [1.25, 17], [2.15, 27], [3.6, 21], [4.35, 12], [5.3, 29], [5.85, 14]]) {
      const dx = Math.cos(a), dy = Math.sin(a);
      c.beginPath(); c.moveTo(32 - dy * 2.4, 32 + dx * 2.4); c.lineTo(32 + dx * len, 32 + dy * len); c.lineTo(32 + dy * 2.4, 32 - dx * 2.4); c.closePath(); c.fill();
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    this.hitFx = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
    this.hitFx.visible = false; this.hitFx.renderOrder = 5; this.hitFx.frustumCulled = false; this.hitFxT = 0;
    this.scene.add(this.hitFx);
  },

  hitFlash(x, y, z, strong = false) {
    const f = this.hitFx;
    if (!f) return;
    f.position.set(x, y, z);
    f.material.rotation = Math.random() * Math.PI;
    this.hitFxS = strong ? 0.75 : 0.5;
    this.hitFxT = 0.12; f.visible = true;
  },

  // 斬り合いは続け、視野外・八十メートルより先の粒だけを省く。跡には使わない。
  fxVisible(x, y, z) {
    const view = this._groundView, frustum = this._viewFrustum;
    if (!view || !frustum) return false;
    const dx = x - view.x, dy = y - (view.y || 0), dz = z - view.z;
    if (dx * dx + dy * dy + dz * dz > 80 * 80 && !this.fxFar) return false;   // fxFar：K1889 寄せて見せる一発の木くずだけ遠くでも出す
    this.fxSphere.center.set(x, y, z);
    return frustum.intersectsSphere(this.fxSphere);
  },

  // 火花：fx, fz を渡すとその向きへ飛ぶ（筒先の燃えかす）
  spark(x, y, z, n, fx = 0, fz = 0) {
    this.fxStats.sparkCalls++;
    if (!this.fxVisible(x, y, z)) return;
    n = Math.min(this.sN, S.reduceMotion ? Math.ceil(n / 2) : Math.ceil(n));
    if (n > 0) this.fxStats.sparkEmitted++;
    for (let k = 0; k < n; k++) {
      const i = this.sIdx = (this.sIdx + 1) % this.sN;
      this.sPos[i * 3] = x; this.sPos[i * 3 + 1] = y; this.sPos[i * 3 + 2] = z;
      this.sVel[i * 3] = (Math.random() - 0.5) * 4 + fx * 6; this.sVel[i * 3 + 1] = Math.random() * 2.5; this.sVel[i * 3 + 2] = (Math.random() - 0.5) * 4 + fz * 6;
      this.sLife[i] = 0.15 + Math.random() * 0.2;
    }
  },

  // 粒：blood 血（暗い赤）・dust 土・cloth 布の埃。nx, nz の向きへ飛ぶ。gy は地面の高さ（そこで止める）
  burst(x, y, z, n, type = 'dust', nx = 0, nz = 0, gy = null, impact = false, force = 1) {
    this.fxStats.burstCalls++;
    if (type === 'dust' && !impact) return; // 命中した所の小さな粒だけ許す（血は倒した時の飛沫も出す。11/2 夕）
    if (type === 'blood' && (!bloodLv() || this.hideBlood)) return;
    if (!this.fxVisible(x, y, z)) return;
    // K1398（12/25）：本人が討ち取った一打の一筋（player_melee.js が killSpray を立てて呼ぶ）。K1265 の「六割・暗く・小さく」は遊ぶ距離（携帯・六m 余り）では粒が絵から消えていたので、
    //   この一筋だけ粒を見える大きさ・暗い紅にし、止めの間から斬った向きへ伸びて見えるよう初めから少し先へ置く。散りは狭いまま
    const KS = type === 'blood' && this.killSpray;
    if (K1221CHI && type === 'blood' && !KS) n *= 0.6;
    n = Math.min(this.pN, S.reduceMotion ? Math.min(3, Math.ceil(n * 0.25)) : Math.ceil(n));
    if (n <= 0) return;
    this.fxStats.burstEmitted++;
    this.fxStats.burstParticles += n;
    const C = PCOL[type] || PCOL.dust;
    const blood = type === 'blood';
    // 天王寺は足踏みと同じ地面の湿りを読む。乾いた道へ倒れた胴から泥を噴かせない。
    const mud = type === 'dust' && this.world.def.wetEarthBursts &&
      (this.tennojiWetSoilAt ? this.tennojiWetSoilAt(x, z) : this.world.def.muddy > 0 || this.rain > 0.3);
    // 湿った岸の摺り足は低く、駆け足は強く泥を返す。粒数と使い回しの枠は保つ。
    // 信貴山の尾根では、にじり足の土は低く、踏み込みと逃げ足は強く跳ねる（蹴る向きの強さを使う）。
    const soilLift = mud && this.world.def.ridgeCombatMotion ? Math.min(1, 0.35 + Math.hypot(nx, nz) * 1.3) : 1;
    const mudForce = mud ? force * soilLift : 1;
    const scatter = mud && this.world.def.ridgeCombatMotion ? 0.24 * soilLift : blood ? (K1221CHI ? 0.7 : 2.0) : 1.2;   // 11/7：血の滴は広く散る
    if (gy == null) gy = this.world.heightAt(x, z);
    for (let k = 0; k < n; k++) {
      const i = this.pIdx = (this.pIdx + 1) % this.pN;
      this.pPos[i * 3] = x; this.pPos[i * 3 + 1] = y; this.pPos[i * 3 + 2] = z;
      // 11/7 共通：血は傷の幅に散らして出す（一点から出すと最初の数コマが赤い四角の塊に見えた）
      if (blood) { const w = T11B ? 0.5 : 1; this.pPos[i * 3] += (Math.random() - 0.5) * 0.22 * w; this.pPos[i * 3 + 1] += (Math.random() - 0.5) * 0.3 * w; this.pPos[i * 3 + 2] += (Math.random() - 0.5) * 0.22 * w; }
      if (this.pKind[i] !== (blood ? 2 : 0)) { this.pKind[i] = blood ? 2 : 0; this.points.geometry.attributes.fxSpark.needsUpdate = true; }
      const sp = (blood ? (KS ? 0.7 + Math.random() * 1.5 : K1221CHI ? 0.5 + Math.random() * 0.9 : 0.8 + Math.random() * 1.6) : 0.6 + Math.random() * 1.2) * (mud ? 0.55 : 1);
      this.pVel[i * 3] = (nx * sp + (Math.random() - 0.5) * scatter) * mudForce;
      this.pVel[i * 3 + 1] = mud ? (0.35 + Math.random() * 0.65) * mudForce : (blood ? 0.3 : 0.8) + Math.random() * (blood ? 1.4 : 2);
      this.pVel[i * 3 + 2] = (nz * sp + (Math.random() - 0.5) * scatter) * mudForce;
      const j = (0.85 + Math.random() * 0.3) * (mud ? 0.48 : KS ? 1.25 : blood && K1221CHI ? 0.55 : 1);
      this.pCol[i * 3] = C[0] * j; this.pCol[i * 3 + 1] = C[1] * j; this.pCol[i * 3 + 2] = C[2] * j;
      // 血は弧を描いて落ちるまで見せる（0.2 秒では一コマ二コマで消えた）
      this.pLife[i] = blood ? (B2F ? 0.5 + Math.random() * 0.4 : 0.32 + Math.random() * 0.25) : impact ? 0.18 + Math.random() * 0.14 : mud ? 0.22 + Math.random() * 0.15 : 0.5 + Math.random() * 0.4;
      this.pGround[i] = gy;
      // 斬った血の粒は大きく（2＝血。描く時に 2.6 倍。遠くからでも血と分かる）
      if (KS) for (let a = 0; a < 3; a++) this.pPos[i * 3 + a] += this.pVel[i * 3 + a] * Math.random() * 0.14;
      this.pKind[i] = KS ? 3.05 + Math.random() * Math.random() * 0.75 : blood ? 2 + Math.random() * Math.random() * (K1221CHI ? 0.15 : 0.5) : 0;   // 11/8 critic60 越前一向一揆（p21・p69）：大きな滴が宙に浮く赤い玉・頭の上の赤い塊に見えた。最大を小さく   // 大きな滴は少なく、細かい滴を多く（揃った丸の塊に見せない）
      // 血の筋：速い粒は後ろに二つ尾を引く（点が線に見える）。上限は枠の数のまま
      // 11/8 critic60 山中 30：赤い丸い点を撒いただけに見えた。遅い滴も筋を引かせ、尾を三つに（点でなく飛ぶ血の線に）
      if (blood && sp > 1.0 && k < n - 3) {
        for (let t = 1; t <= 3; t++) {
          const q = this.pIdx = (this.pIdx + 1) % this.pN;
          for (let a = 0; a < 3; a++) this.pPos[q * 3 + a] = this.pPos[i * 3 + a] - this.pVel[i * 3 + a] * (KS ? 0.012 : 0.022) * t;
          this.pVel[q * 3] = this.pVel[i * 3]; this.pVel[q * 3 + 1] = this.pVel[i * 3 + 1]; this.pVel[q * 3 + 2] = this.pVel[i * 3 + 2];
          this.pCol[q * 3] = this.pCol[i * 3] * (1 - 0.15 * t); this.pCol[q * 3 + 1] = this.pCol[i * 3 + 1]; this.pCol[q * 3 + 2] = this.pCol[i * 3 + 2];
          this.pLife[q] = this.pLife[i]; this.pGround[q] = gy;
          this.pKind[q] = KS ? 3.3 - 0.1 * t : T11B ? 2 + 0.04 / t : 2 + 0.05 + 0.2 / t;
        }
      }
    }
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.geometry.attributes.fxSpark.needsUpdate = true;
  },

  updateParticles(dt) {
    if (this._art?.length) this.arterialTick();
    if (this.hitFxT > 0) {
      this.hitFxT -= dt;
      const k = Math.max(0, this.hitFxT / 0.12), f = this.hitFx;
      f.visible = k > 0; f.material.opacity = k; f.scale.setScalar(this.hitFxS * (1.25 - 0.5 * k));
    }
    let changed = false;
    { // 光を受ける：日と空の明るさに合わせて血の粒の明るさを変える（夜は暗く、晴れは明るく）
      const W = this.world, su = W.sun, he = W.hemi;
      if (su && he && this.fxLight) {
        const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
        this.fxLight.value = Math.max(0.3, Math.min(1.15, 0.28 + 0.3 * su.intensity * lum(su.color) + 0.3 * he.intensity * lum(he.color)));
      }
    }
    for (let i = 0; i < this.sN; i++) {
      if (this.sLife[i] <= 0) continue;
      changed = true;
      this.sLife[i] -= dt;
      if (this.sLife[i] <= 0) { this.sPos[i * 3 + 1] = -999; continue; }
      this.sVel[i * 3 + 1] -= 9 * dt;
      for (let a = 0; a < 3; a++) this.sPos[i * 3 + a] += this.sVel[i * 3 + a] * dt;
    }
    for (let i = 0; i < this.pN; i++) {
      if (this.pLife[i] <= 0) continue;
      changed = true;
      this.pLife[i] -= dt;
      // 地面に落ちたら消える
      if (this.pLife[i] <= 0 || this.pPos[i * 3 + 1] < this.pGround[i]) { this.pLife[i] = 0; this.pPos[i * 3 + 1] = -999; continue; }
      this.pVel[i * 3 + 1] -= 9.8 * dt;
      this.pPos[i * 3] += this.pVel[i * 3] * dt;
      this.pPos[i * 3 + 1] += this.pVel[i * 3 + 1] * dt;
      this.pPos[i * 3 + 2] += this.pVel[i * 3 + 2] * dt;
    }
    // 最後の粒を消す転送まで行い、全て止まった後の同じ位置は送り直さない。
    if (changed) this.points.geometry.attributes.position.needsUpdate = true;
  }
};
