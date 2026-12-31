// 買った素材（CGTrader：姫路城の作りの城の部品・石垣と白壁の塀・武家屋敷の門・和の部屋）の読み込み口。
// 素材は src/asset_cgt.js と asset_cgt_naibu.js（tools/cgt_kit.mjs・cgt_naibu.mjs で、軽くして専用の箱に詰め、鍵の流れで XOR した base64）。ここで XOR を戻して形と絵に開く。
// 必要になった時だけ遅れて読む。画質「低」と描かない時（norender）は読まない（手作りの形のまま）。出所と許しは docs/CREDITS.md。
// 使い方：
//   const kb = new KitBatch();  kb.add('Wall_White_Plain', x, y, z, rotY, sx, sy, sz);  kb.addBox('Gravel', cx, cy, cz, w, h, d, rotY);
//   const group = kb.build();   // 材質ごとに一つの Mesh にまとめた Group（部品の足もとが y=0、幅は +x へ 2m、外は +z）
//   kb.add('naibu_japanese_lamp_emissive', x, y, z); // 和の部屋は中央の足もとが原点、長さはメートル。cgtBox で大きさを調べる。
//   whenCgt(() => { … });       // 読めたら呼ぶ（もう読めていればすぐ。読めない時は呼ばない）
import * as THREE from 'three';
import { assetBytes } from './bin_assets.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { S as SETTINGS } from './settings.js';
import { cgtKey } from './cgt_key.js';
import { f59EnvFill } from './f59_env.js';
import { KIRI, KIRI_U, KIRI_PARS, KIRI_FRAG } from './shiro_kiri.js';

let LIB = null, loading = null;
const waiting = [];
const off = () => typeof window !== 'undefined' && (window.__norender === true || (typeof location !== 'undefined' && /[?&]norender/.test(location.search)));
// 使ってよい時（低でなく、描く時）
export const cgtOn = () => !off();
// 11/17 クラウド kaito2（城の見た目）：城の建物（天守・櫓・塀・石垣の部品）は、兵を描く遠さに合わせた霧（80〜140m で白く抜ける）を
//   そのまま受けると、150m 先の天守が背の山より白い幽霊のように浮いた（伏見・小田原）。遠い山と同じく、城の建物だけ霧の届く遠さを二倍半に延ばす。
//   兵・地面の霧と見通し（敵の見つけ・描く距離）は変えない。絵・描く回数は同じ（式を一つ替えるだけ）
export function castleFog(mt) {
  const prior = mt.onBeforeCompile;
  mt.onBeforeCompile = (sh, r) => {
    if (prior) prior.call(mt, sh, r);
    if (KIRI) {   // 12/28：遠い城は足もとほど濃い白い霧に溶け、屋根と壁の明暗は残る（shiro_kiri.js）
      Object.assign(sh.uniforms, KIRI_U);
      sh.fragmentShader = KIRI_PARS + sh.fragmentShader.replace('#include <fog_fragment>', `#if defined( USE_FOG ) && !defined( FOG_EXP2 )${KIRI_FRAG}
    #else
      #include <fog_fragment>
    #endif`);
      return;
    }
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#if defined( USE_FOG ) && !defined( FOG_EXP2 )
      // 11/18 クラウド21：この作りの fogNear は霧の始まりでなく「雲の流れた距離」（world_weather.js）で、時と共に増える。
      //   それが見通し（fogFar の整数部）を越えると smoothstep の端が逆になり、目の前の石垣・塀が霧の色一色の板になった（八王子 200秒・夜明けの移ろいの途中）。
      //   始まりは目の前（1m）、終わりは見通しの二倍半に
      float castleFogK = smoothstep(1.0, max(20.0, floor(fogFar)) * 2.5, vFogDepth) * 0.9;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, castleFogK);
    #else
      #include <fog_fragment>
    #endif`);
  };
  const key = mt.customProgramCacheKey?.bind(mt);
  mt.customProgramCacheKey = () => (key ? key() : '') + (KIRI ? '|castleKiri' : '|castleFog');
  return mt;
}
const liveMat = (i) => { const mt = LIB.mats[i], d = mt.map.userData.dec; if (d) { mt.map.userData.dec = null; d(); } return mt; };
const partName = name => LIB?.aliases[name] || name;
// 12/28 T3（?t3shiro=1・main.js battleAssetJobs）：城の部品を待たずに組んだ戦で、部品を尋ねた回数と名（使わない戦の表の見張り。0 でなければ表から外す）
export const CGT_LATE = { on: false, asked: 0, names: [] };
const lateAsk = (n) => { if (CGT_LATE.on && !LIB) { CGT_LATE.asked++; if (CGT_LATE.names.length < 8) CGT_LATE.names.push(n); void loadCgt(); } };
export const cgtHas = name => { lateAsk(name); return !!LIB?.parts[partName(name)]; };
// 和の部屋の収録名。cgtParts・cgtKitGroup・KitBatch.add で同じ名前が使える。
export const cgtNaibuNames = () => LIB ? LIB.naibuNames.slice() : [];
// 部品の大きさ：{ c: 中心 [x,y,z], h: 半分の大きさ [x,y,z] }（部品の座標）。無ければ null
export const cgtBox = name => {
  lateAsk(name);
  const p = LIB?.parts[partName(name)];
  return p ? { c: p.c.slice(), h: p.h.slice() } : null;
};

async function open(bytes) {
  const n = bytes.length;
  const key = cgtKey(n);
  for (let i = 0; i < n; i++) bytes[i] ^= key[i];
  if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'CGT1') throw new Error('cgt');
  const jl = new DataView(bytes.buffer).getUint32(4, true), base = 8 + jl;
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + jl)));
  // 携帯では画像の展開用領域を重ねない。解像度・材質の順序はそのまま保つ。
  const mats = [];
  for (const m of head.mats) {
    // 絵は使う部品が現れた時に開く（liveMat）。戦で使わない六十枚を毎回展開しない。
    const map = new THREE.Texture();
    map.userData.dec = () => createImageBitmap(new Blob([bytes.subarray(base + m.o, base + m.o + m.l)], { type: 'image/jpeg' })).then((bmp) => { map.image = bmp; map.needsUpdate = true; }, () => {});
    map.flipY = false; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const solid = /^(Stone|Stone_Dark|Gravel|IshigakiHei)$/.test(m.n);
    const mt = new THREE.MeshLambertMaterial({ map, side: solid ? THREE.FrontSide : THREE.DoubleSide });
    if (/^Stone|^Gravel/.test(m.n)) mt.color.setScalar(1.5);   // 石の絵は暗い（実物の灰色の石に近づける）
    // 11/19 クラウド35（K365）：黒い板の絵（Wood_Black）は平均の明るさ 5/255 でほぼ真っ黒。仕上げの色を掛けない所（金ヶ崎の詰所など）で黒い箱に見えた。
    //   実物の黒い下見板（墨・柿渋を塗った板）は焦げ茶の黒で木目が読める。基の色を少し持ち上げる（ita の城の色の掛け合わせは今まで通り styledMat が上書き）
    if (m.n === 'Wood_Black') mt.color.setScalar(2.2);
    castleFog(mt);
    f59EnvFill(mt);   // 12/18 F59（?f59cgt=1・既定は切）：日陰の面が真っ黒になる買った部品へ、空の環境光の分を足す
    mats.push(mt);
  }
  return { head, bytes, base, mats, parts: head.parts, names: head.mats.map((m) => m.n), aliases: head.aliases || {}, sources: new Map(), naibuNames: [], cache: new Map() };
}

export function loadCgt() {
  if (loading) return loading;
  if (off() || false) return Promise.resolve(null);
  loading = (async () => {
    // 箱も順に開き、城と室内の画像六十枚を同時に展開しない。
    const castle = await assetBytes('cgt').then(open);
    const naibu = await assetBytes('cgt_naibu').then(open);
    // 箱は別々に保ち、材質番号だけ通し番号にする。既存の城の部品名と座標は変えない。
    const offset = castle.mats.length;
    castle.mats.push(...naibu.mats); castle.names.push(...naibu.names);
    for (const [name, part] of Object.entries(naibu.parts)) {
      for (const p of part.p) p.m += offset;
      castle.parts[name] = part;
      castle.sources.set(name, naibu);
    }
    Object.assign(castle.aliases, naibu.aliases);
    castle.naibuNames = Object.keys(naibu.parts);
    LIB = castle;
    for (const f of waiting.splice(0)) { try { f(); } catch (e) { /* 一つの失敗で他を止めない */ } }
    return LIB;
  })().catch(() => { loading = null; waiting.length = 0; return null; });
  return loading;
}
export function whenCgt(f) {
  if (!cgtOn()) return;
  if (LIB) { f(); return; }
  lateAsk('whenCgt');
  waiting.push(f);
  loadCgt();
}

// 部品の形（名前 -> [{ geo, mat }]）。城は元の座標、和の部屋は中央の足もとが原点。同じ geo を使い回す（変えない）
export function cgtParts(name) {
  if (!LIB) { lateAsk(name); return null; }
  name = partName(name);
  let r = LIB.cache.get(name);
  if (r) return r;
  const pt = LIB.parts[name];
  if (!pt) return null;
  const { bytes, base } = LIB.sources.get(name) || LIB;
  r = pt.p.map((p) => {
    const v = p.v, t = p.t;
    let o = base + p.o;
    const p4 = (n) => (n + 3) & ~3;   // 箱の塊は 4 バイトの倍数に詰めてある（tools/cgt_kit.mjs の push）
    const Q = new Int16Array(bytes.buffer, o, v * 3); o += p4(v * 6);
    const Nq = new Int8Array(bytes.buffer, o, v * 3); o += p4(v * 3);
    const Uq = new Int16Array(bytes.buffer, o, v * 2); o += p4(v * 4);
    const Iq = new Uint16Array(bytes.buffer, o, t * 3);
    const P = new Float32Array(v * 3), N = new Float32Array(v * 3), U = new Float32Array(v * 2);
    for (let i = 0; i < v * 3; i++) { P[i] = pt.c[i % 3] + Q[i] / 32767 * pt.h[i % 3]; N[i] = Nq[i] / 127; }
    for (let i = 0; i < v * 2; i++) U[i] = Uq[i] / p.us;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    geo.setIndex(new THREE.BufferAttribute(Iq.slice(), 1));
    geo.computeBoundingSphere();
    return { geo, mat: liveMat(p.m), m: p.m };
  });
  LIB.cache.set(name, r);
  return r;
}
// 中（光を絵や頂点に焼いてある室内）用の、光に当たらない材質。tint：明るさ（暗い室内に合わせて落とす）
const BASIC = new Map();
function basicMat(m, tint) {
  const k = m + ':' + tint;
  let b = BASIC.get(k);
  if (!b) { b = new THREE.MeshBasicMaterial({ map: liveMat(m).map, color: new THREE.Color(tint, tint, tint), side: THREE.DoubleSide }); BASIC.set(k, b); }
  return b;
}
// 部品を一つ、Group にして返す（室内の部品を差し替える用。形は使い回し、材質は光に当たらない物）。読めていなければ null
export function cgtKitGroup(name, sx = 1, sy = 1, sz = 1, tint = 0.8) {
  const ps = cgtParts(name);
  if (!ps) return null;
  const g = new THREE.Group();
  for (const { geo, m } of ps) g.add(new THREE.Mesh(geo, basicMat(m, tint)));
  g.scale.set(sx, sy, sz);
  return g;
}
const matIndex = (n) => { lateAsk(n); return LIB ? LIB.names.indexOf(n) : -1; };
// 材質の名前（Plaster・Wood・Kawara 等）から、部品と同じ材質を返す（cgt_castle.js が絵を張る形に使う）。無ければ null
export const cgtMat = (n) => { const i = matIndex(n); return i < 0 ? null : liveMat(i); };
export const cgtMatName = (m) => (LIB ? LIB.names[m] : null);

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
// 部品を並べて、材質ごとに一つの Mesh にまとめる（描く回数を増やさない）。部品は一つずつ変形を焼き込む
//   rec：並べた部品の名と置き場を覚える（ops。石垣の相乗り kitShare が、相乗りを解く時に一本ずつの形を作り直すため。数の並びだけで形は持たない）
export class KitBatch {
  constructor(rec = false) { this.by = new Map(); this.n = 0; this.ops = rec ? [] : null; }
  _push(m, g) { let a = this.by.get(m); if (!a) this.by.set(m, (a = [])); a.push(g); }
  add(name, x, y, z, rot = 0, sx = 1, sy = 1, sz = 1) {
    const ps = cgtParts(name);
    if (!ps) return false;
    if (this.ops) this.ops.push([0, name, x, y, z, rot, sx, sy, sz]);
    _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(_up, rot), _s.set(sx, sy, sz));
    for (const { geo, m } of ps) this._push(m, geo.clone().applyMatrix4(_m));
    this.n++;
    return true;
  }
  // 平たい箱（材質の名前で絵を選ぶ。絵の繰り返しは 1m に一つ）
  addBox(matName, cx, cy, cz, w, h, d, rot = 0) {
    const m = matIndex(matName);
    if (m < 0) return;
    if (this.ops) this.ops.push([1, matName, cx, cy, cz, w, h, d, rot]);
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
    g.rotateY(rot); g.translate(cx, cy, cz);
    this._push(m, g);
  }
  // 覚えた並び（ops）をもう一度並べる
  replay(ops) { for (const p of ops) { if (p[0]) this.addBox(p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8]); else this.add(p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8]); } return this; }
  build(o = {}) {
    const grp = new THREE.Group();
    grp.userData.cgt = true;
    for (const [m, list] of this.by) {
      const geo = mergeGeometries(list, false);
      if (!geo) { if (o.strict) throw new Error('石垣の部品をまとめられない'); continue; }   // strict：相乗り（kitShare）は一本ずつに戻す
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, o.basic ? basicMat(m, o.tint ?? 0.7) : liveMat(m));
      mesh.castShadow = o.shadow !== false; mesh.receiveShadow = true; mesh.userData.camBlock = o.camBlock ?? true; mesh.userData.ext = true;
      grp.add(mesh);
      for (const g of list) g.dispose();
    }
    this.by.clear();
    return grp;
  }
}

// いまの舞台（戦・町）と、その舞台で買った素材に使ってよい面の数。舞台を作る時に cgtBind で入れ直す
let SCENE = null, BUDGET = 0, FOCUS = null, NEAR = [], NT = 0, N0 = 0;
// focus：持ち場（def.spawn の {x,z}）。予算は持ち場に近い物から使う（遠い城が先に予算を使い切り、開戦の画面の城が手作りの箱のまま残っていた。10/30）
export function cgtBind(scene, focus = null) { SCENE = scene; BUDGET = 160000; FOCUS = focus && Number.isFinite(focus.x) ? focus : null; NEAR = []; if (NT) clearTimeout(NT); NT = 0; }
export const cgtDist = (x, z) => (FOCUS && Number.isFinite(x) ? Math.hypot(x - FOCUS.x, z - FOCUS.z) : 0);
// 予算を近い順に配る：頼みを少しためて（新しい頼みが 40ms 来なくなるか、最初から 1.5 秒）持ち場に近い順に cgtSpend し、通った物だけ fn() を呼ぶ
export function cgtSpendNear(tris, x, z, fn) {
  const now = performance.now();
  if (!NEAR.length) N0 = now;
  // 頼んだ時に一度取っておく（ほかの買った部品の使い手との取り分は前と同じ）。配る時に戻して、近い順に取り直す
  NEAR.push({ tris, d: cgtDist(x, z), fn, sc: SCENE, res: cgtSpend(tris) });
  if (NT) { if (now - N0 > 1500) return; clearTimeout(NT); }
  NT = setTimeout(() => {
    NT = 0; const L = NEAR.filter((e) => e.sc === SCENE).sort((a, b) => a.d - b.d); NEAR = [];
    for (const e of L) if (e.res) BUDGET += e.tris;
    for (const e of L) if (cgtSpend(e.tris)) e.fn();
  }, 40);
}
// 高も中と同じ予算（城の石垣・塀の買った部品。高の 38 万面は一コマの三角の半分近くになっていた）
export const cgtScene = () => SCENE;
export function cgtSpend(tris) { if (BUDGET < tris) return false; BUDGET -= tris; return true; }

// 旧い手作りの形 ret（Group か、props.js の BatchedPart）を隠し、買った素材の形 grp に替える。ret の動き（壊れて傾く・消える）は grp が受け継ぐ
export function kitAttach(ret, grp, scene) {
  if (ret.isBatchedPart) { ret.setKit(grp); (scene || SCENE).add(grp); return; }
  for (const c of ret.children) c.visible = false;
  ret.add(grp);
}

// ── 石垣の部品の相乗り（kitShare）──
// 12/25 fps-c（45〜65戦目の 20fps・実機の固まりのコマに一つずつ描く買った部品の石垣：岐阜 27・伏見 8・三方ヶ原 8・川田 6・越前 6・雑賀 5 回）：
//   石垣一本ごとに部品を材質ごとの形（三つ）にして描いていた（岐阜の弱い端末の計り：石垣の部品 八本×材質三つ＝一コマ 24 回。static_freeze は ext の印で束ねない）。
//   同じ舞台・同じ区画（160m 四方）で同じ時に積んだ石垣を、材質ごとに一つの形へまとめて置く（八本で 3 回）。形・材質・絵・影・見通しの印は同じ。
//   形の写しは GPU へ送る前（積んだその場）に作る：iPhone は送った後で CPU の写しを手放す（GPU 専用）ので、後からまとめると GPU から読み戻して固まる。
//   旧い手作りの石垣（props.js の BatchedPart）は今まで通り隠す。見える見えない・動き（army_fx の傾き・倒れ）が石垣に来たら、その区画の相乗りを解いて
//   一本ずつの形に作り直す（ops から。その時だけ CPU で作り直して送る。石垣は壊れない物＝docs 1-5 なので来ない筈。来たら __kitShareSplit を数える）。
//   相乗りするのは BatchedPart の石垣だけ（Group の石垣は親の Group ごと隠す・沈める戦が有るので今まで通り）。?k1225ks=0 で前（一本ずつ）
const KSHARE = !(typeof location !== 'undefined' && /[?&]k1225ks=0(&|$)/.test(location.search));
export const kitShareOn = () => KSHARE;
const SHARE_PEND = new Map();   // 舞台 → [{ ret, kb, x, z }]
let shareQ = false;
// 石垣一本の部品（並べ終えた kb）を、同じ時に積んだ石垣と相乗りさせて置く。x・z：石垣の真ん中（区画を決める）
export function kitShare(ret, kb, scene, x = 0, z = 0) {
  const sc = scene || SCENE;
  if (!KSHARE || !sc || !ret || !ret.isBatchedPart || !ret.visible || !kb.ops) { kitAttach(ret, kb.build(), sc); return; }
  let L = SHARE_PEND.get(sc); if (!L) SHARE_PEND.set(sc, (L = []));
  L.push({ ret, kb, x, z });
  if (!shareQ) { shareQ = true; Promise.resolve().then(flushShare); }   // 同じ時に積んだ物（cgtSpendNear の一度の配り）を一度にまとめる。次のコマを描く前に置く
}
// 12/25 夕 fps-c（関所の重さ ✕ の直し）：160m の区画でまとめると、伏見・岐阜の大きな石垣（一本 6〜7 万面）が二本で一つの形になり、
//   片方しか画面に無いコマも両方を描いて一コマの三角が +7%（伏見・上限超え）になった（伏見の二本は真ん中が 32m 離れ、半径 50m）。
//   まとめるのは、まとめた形の囲みの球が「一番大きな一本の球の 1.2 倍」か「半径 KS_R（m）」に収まる物だけ（ほとんど重なる物＝片方が見えれば
//   もう片方もほぼ見える物）。岐阜の二本（真ん中が 16m・半径 59m）はまとめ、伏見の二本は一本ずつのまま。iMac の同じコマの見積もり（41 コマ）：
//   岐阜 石垣を描く 5.7→2.9 回・三角 ±0、伏見は変わらず。?k1225kr=<m> で小さな石垣の半径を変えられる
const KS_R = (() => { const m = typeof location !== 'undefined' && /[?&]k1225kr=(\d+)(&|$)/.exec(location.search); return m ? +m[1] : 32; })(), KS_K = 1.2;
const _ksU = new THREE.Sphere();
// 石垣一本の囲みの球（並べた部品の置き場から。部品は 2m の幅・高さ 8m までなので 6m 足す）
function opsSphere(ops) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const p of ops) { const x = p[2], y = p[3], z = p[4]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  if (!(x1 >= x0)) return null;
  return new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 6);
}
function flushShare() {
  shareQ = false;
  const all = [...SHARE_PEND]; SHARE_PEND.clear();
  for (const [sc, L] of all) {
    const groups = [];
    for (const e of L) {
      const s = e.ret.visible ? opsSphere(e.kb.ops) : null;
      if (!s) { kitAttach(e.ret, e.kb.build(), sc); continue; }
      let put = false;
      for (const gr of groups) {
        _ksU.copy(gr.s).union(s);
        const big = Math.max(gr.big, s.radius);
        if (_ksU.radius <= Math.max(KS_R, KS_K * big)) { gr.s.copy(_ksU); gr.big = big; gr.list.push(e); put = true; break; }
      }
      if (!put) groups.push({ s, big: s.radius, list: [e] });
    }
    for (const { list } of groups) {
      if (list.length < 2) { kitAttach(list[0].ret, list[0].kb.build(), sc); continue; }
      try { new KitShare(list, sc); }
      catch (err) { for (const e of list) if (!e.ret._kit) { e.kb.by.clear(); kitAttach(e.ret, new KitBatch().replay(e.kb.ops).build(), sc); } }   // まとめ損ねたら一本ずつ（前の通り）
    }
  }
}
const _I4 = new THREE.Matrix4();
// 相乗りした石垣一本の受け口（BatchedPart.setKit に渡す）：見える見えない・動きを受けたら相乗りを解く
class KitShareLink {
  constructor(share, ops) { this.share = share; this.ops = ops; this.matrix = new THREE.Matrix4(); this.matrixAutoUpdate = false; this._v = true; }
  get visible() { return this._v; }
  set visible(v) { v = !!v; if (v === this._v) return; this._v = v; if (this.share) this.share.split(); }
  get matrixWorldNeedsUpdate() { return false; }
  set matrixWorldNeedsUpdate(x) { if (x && this.share && !this.matrix.equals(_I4)) this.share.split(); }
}
class KitShare {
  constructor(list, scene) {
    this.scene = scene; this.members = []; this.done = false;
    const kb = new KitBatch();
    for (const e of list) for (const [m, geos] of e.kb.by) for (const g of geos) kb._push(m, g);
    for (const e of list) e.kb.by.clear();
    this.grp = kb.build({ strict: true });
    this.grp.name = 'kit:ishigaki'; this.grp.userData.kitShare = list.length;
    scene.add(this.grp);
    for (const e of list) { const link = new KitShareLink(this, e.kb.ops); this.members.push({ ret: e.ret, link }); e.ret.setKit(link); }
  }
  // 相乗りを解く：一本ずつの形を覚えた並びから作り直して、それぞれの石垣（BatchedPart）に付け直す。まとめた形は返す（読み戻さない）
  split() {
    if (this.done) return;
    this.done = true;
    globalThis.__kitShareSplit = (globalThis.__kitShareSplit || 0) + 1;
    for (const { link } of this.members) link.share = null;
    for (const { ret, link } of this.members) {
      const g = new KitBatch().replay(link.ops).build();
      ret.setKit(g);
      g.visible = link._v; g.matrix.copy(link.matrix); g.matrixWorldNeedsUpdate = true;
      this.scene.add(g);
    }
    this.scene.remove(this.grp);
    this.grp.traverse((m) => { if (m.isMesh) { m.geometry.userData.noRestore = true; m.geometry.dispose(); } });
  }
}

const hash = (a) => { let h = Math.imul(a | 0, 2654435761) >>> 0; h = (h ^ (h >>> 15)) >>> 0; return h; };
const HS = [2, 4, 6, 8];
// 石垣の一辺：進む向き a→b の左手が外（side = -1 なら右手）。topAt(t)・botAt(t)：辺の上の割合 t での天端と足もとの高さ。
// 2m ごとの石垣の部品を、高さに近い物（2・4・6・8m）から選んで縦に伸び縮みさせて並べる。継ぎ目の角は turnA・turnB（折れ角が大きい端だけ）で端を少し伸ばす
export function kitStoneSeg(kb, s) {
  const flip = s.side < 0;
  const ax = flip ? s.bx : s.ax, az = flip ? s.bz : s.az, bx = flip ? s.ax : s.bx, bz = flip ? s.az : s.bz;
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.5) return;
  const dx = (bx - ax) / len, dz = (bz - az) / len, rot = Math.atan2(-dz, dx);
  const ext0 = flip ? s.extB : s.extA, ext1 = flip ? s.extA : s.extB;   // 始まり・終わりの伸ばし（m）
  const L = len + ext0 + ext1, N = Math.max(1, Math.round(L / 2)), w = L / N;
  for (let i = 0; i < N; i++) {
    const u = ext0 ? -ext0 + (i + 0.5) * w : (i + 0.5) * w;
    const t = Math.min(1, Math.max(0, u / len)), tt = flip ? 1 - t : t;
    const top = s.topAt(tt), bot = s.botAt(tt), H = Math.max(1.2, top - bot);
    let k = 0, best = 9; for (let j = 0; j < 4; j++) { const e = Math.abs(Math.log(H / HS[j])); if (e < best) { best = e; k = j; } }
    const hm = HS[k], v = hm === 8 ? '' : ['', '_B', '_C'][hash(s.seed * 7 + i * 3 + k) % 3];
    const sy = H / hm, sz = s.zs ?? Math.sqrt(Math.max(0.7, sy));
    const u0 = (ext0 ? -ext0 : 0) + i * w;
    kb.add(`Base_H${hm}_Straight${v}`, ax + dx * u0, bot, az + dz * u0, rot, w / 2, sy, sz);
  }
}
