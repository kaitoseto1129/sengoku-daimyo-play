import { K2KI } from './k2_ki.js';
import { armyGeometryCopy, clothGeo, soldierGeo } from './world_army_geometry.js';
import * as THREE from 'three';
import { S as SETTINGS, MEM_TIGHT } from './settings.js';
const F59_VC = typeof location === 'undefined' || !/[?&]f59vc=0(&|$)/.test(location.search);   // 12/30 Kaito：既定で入（?nanwatch=1 で墨俣の土の山の行列が全部 NaN＝WebContent の落ちの疑い・?f59vc=0 で前）   // 12/19 F59：下の viewCull の「数の違う束の組」


// 詰め直しで数0になった束を隠し、数が戻れば出す（ほかの手が隠した物は触らない）
function hideEmpty(m) {
  if (!m) return;
  if (m.count === 0) { if (m.visible) { m.visible = false; m.userData.cullHid = true; } }
  else if (m.userData.cullHid) { m.visible = true; m.userData.cullHid = false; }
}

// K809c②（12/07 クラウド）：viewCull で見える株だけ前へ詰めた木の葉・置き物の束（InstancedMesh）のうち、材質が同じで形だけ違う物
//   （木の替えごとの遠い葉の板・岩や低木の替え）を、一つの束にまとめて一回で描く。形は替えごとに並べた一つの形にし、株ごとに
//   「どの替えか」の印を持たせ、ほかの替えの頂点は画面の外へ畳む（描く三角・色・置き場・揺れは元の束と同じ）。元の束は層 0 にして
//   描かないだけ（詰め直し・数・色・影の焼き・当たりは元のまま。毎コマ元の束の数と版を見て写す）。材質は元の材質を継いだ写し
//   （Object.create・値と絵は元のまま共有）に印の行だけ足す。?k809c2=0 で前の通り
const K809C2 = !(typeof location !== 'undefined' && /[?&]k809c2=0/.test(location.search));
const VC_F = new WeakMap();   // viewCull が包む前の onBeforeRender
const NOOP_OBR = THREE.Object3D.prototype.onBeforeRender;
const K809C_MAT = new WeakMap();
const K809C_MAXV = 2300, K809C_MEMV = 700;   // 一つの束の頂点の上限・まとめる形一つの上限（ほかの替えの頂点を回す無駄を小さく）
// 12/30 K1834：まとめた束は一株ごとに束の全部の形の三角を回す（要らない形は画面の外へ畳む）。株の多い形と三角の多い別の形を組むと、描く回数一つのために
//   無駄が掛け算で増えていた（姉川：20三角×1800株・80×760・80×100 の一束で 225,360、要るのは 50,840）。二つの形の無駄（全株が映った時）がこれを越え、要る分の1.3倍も越える組は同じ束に入れない。
//   束を組む時に決め、戦の途中では替えない。描く絵・株の数は同じ。?k809cw=0 で前の通り
const K809C_WASTE = typeof location !== 'undefined' && /[?&]k809cw=0(&|$)/.test(location.search) ? Infinity : 150000;
// 12/30 K1834（長の決め・量りのため・既定は切。?k809cs=1 で入）：越前と金ヶ崎だけ、無駄の大きい束二つ（木の幹など。数は一つの三角）をまとめず一つずつ描く。
//   同じ大きさの替え三〜四種の束は、一株ごとに三〜四倍の三角を回す（紙 docs/specs/k1834_dekiru_1229.md の 10・11）。量って良くならなければこの二行と k809cBuild の一か所を外す
const K809CS = typeof location !== 'undefined' && /[?&]k809cs=1(&|$)/.test(location.search);
const K809CS_TRI = { echizen: [236, 244, 248, 70, 102], kanegasaki: [236, 244, 248, 184] };
const k809cTri = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
const k809cWaste = (a, b) => {
  if (K2KI && a.geometry === b.geometry) return 0;
  const na = a.instanceMatrix.count, nb = b.instanceMatrix.count, ta = k809cTri(a), tb = k809cTri(b), w = na * tb + nb * ta;
  return w > 1.3 * (na * ta + nb * tb) ? w : 0;   // 同じ大きさの替え（木の幹など・無駄は要る分と同じ）は今まで通り一束
};
function k809cSide(f) {
  if (f === NOOP_OBR) return 'n';
  if (typeof f !== 'function') return null;
  const s = f.toString(), m = s.length < 80 && /^\(\)\s*=>\s*\{\s*TREE_SIDE\.value\s*=\s*(-?\d+);?\s*\}$/.exec(s);
  return m ? m[1] : null;
}
function k809cMat(base) {
  let d = K809C_MAT.get(base);
  if (d) return d;
  d = Object.create(base);
  d._listeners = undefined;
  d.onBeforeCompile = function (sh, r) {
    base.onBeforeCompile.call(this, sh, r);
    const vs = 'attribute float aK809Var;\nattribute float iK809Var;\n' + sh.vertexShader, at = vs.lastIndexOf('}');
    sh.vertexShader = vs.slice(0, at) + '\n  if (abs(aK809Var - iK809Var) > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n' + vs.slice(at);
  };
  d.customProgramCacheKey = function () { return base.customProgramCacheKey.call(base) + '|k809c'; };
  K809C_MAT.set(base, d);
  return d;
}
// 照りの見本用（K809C_MAT へ覚えない・使い捨て）
function k809cMatOf(base) {
  const d = Object.create(base);
  d._listeners = undefined;
  d.onBeforeCompile = function (sh, r) {
    base.onBeforeCompile.call(this, sh, r);
    const vs = 'attribute float aK809Var;\nattribute float iK809Var;\n' + sh.vertexShader, at = vs.lastIndexOf('}');
    sh.vertexShader = vs.slice(0, at) + '\n  if (abs(aK809Var - iK809Var) > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n' + vs.slice(at);
  };
  d.customProgramCacheKey = function () { return base.customProgramCacheKey.call(base) + '|k809c'; };
  return d;
}
function k809cAttrSig(g) {
  return Object.keys(g.attributes).sort().map((k) => { const a = g.attributes[k]; return k + ':' + a.itemSize + ':' + (a.normalized ? 1 : 0) + ':' + (a.isInterleavedBufferAttribute ? 'I' : a.array.constructor.name); }).join(',') + (g.index ? '+i' : '');
}

export class WorldVisibility {

  // 12/12 F24（F20 の ?f20comp の見本に足す）：K809c② のまとめた束の材質（k809cMat・元の材質に印の行を足した物）は、束を初めて作った時（k06 で 230・276秒）に
  //   描き方を組み、一コマ 18〜330ms（この箱）止まっていた。k809cBuild と同じ元の束の候補から、材質・色の有無・形の属性ごとに一つずつ見本を作る（場には入れない）
  // 12/13 F20（?f20comp）：fire=true で、元の材質に火の照り（world_common.js fireFillMaterial）を足した後の束の見本を返す。
  //   火の戦（e09）は開戦後に照りが元の材質へ足され、まとめた束の描き方が「…|fire-fill|k809c」の鍵で組み直されていた（120〜180秒 16〜32ms）。
  //   元の材質は替えず、元を親にした写しに照りを足して同じ鍵の描き方だけを組む（写しは束にも場にも置かない）
  k809cSamples(fire = null) {
    const out = [];
    if (!K809C2 || !this.cullList) return out;
    const cands = [], seen = new Set(), keys = new Set();
    for (const C of this.cullList) for (const o of C.orig) cands.push(o.m, o.m.userData.farFoliage);
    for (const o of this.scene.children) if (o.isInstancedMesh && o.userData.timeslip) cands.push(o);
    for (const m of cands) {
      if (!m || seen.has(m)) continue;
      seen.add(m);
      const mat = m.material, g = m.geometry;
      if (!m.isInstancedMesh || m.castShadow || !mat || Array.isArray(mat) || !g || g.morphAttributes.position || g.groups.length > 1 || g.attributes.uv1) continue;
      const key = mat.uuid + '|' + (m.instanceColor ? 1 : 0) + '|' + k809cAttrSig(g) + '|' + (m.receiveShadow ? 1 : 0);
      if (keys.has(key)) continue;
      keys.add(key);
      let sm = mat;
      if (fire) { if (String(mat.customProgramCacheKey()).includes('|fire-fill')) continue; sm = Object.create(mat); sm._listeners = undefined; fire(sm); }
      const s = new THREE.InstancedMesh(g, fire ? k809cMatOf(sm) : k809cMat(mat), 1);
      if (m.instanceColor) s.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
      s.castShadow = false; s.receiveShadow = m.receiveShadow; s.frustumCulled = false;
      out.push(s);
    }
    return out;
  }

  // K809c②：束ねられる元の束を材質ごとに組へ分け、まとめた束を作る（viewCull の数が変わった時だけ作り直す）
  k809cBuild() {
    const scene = this.scene, groups = new Map(), seen = new Set();
    // 詰め直しの束と、時の旅の置き物の束（timeslip_field.js・材質一つで形の違う物）
    const cands = [];
    for (const C of this.cullList) for (const o of C.orig) cands.push(o.m, o.m.userData.farFoliage);
    for (const o of scene.children) if (o.isInstancedMesh && o.userData.timeslip) cands.push(o);
    for (const m of cands) {
      if (!m || seen.has(m)) continue;
      seen.add(m);
      const g = m.geometry, mat = m.material;
      if (!m.isInstancedMesh || m.castShadow || m.parent !== scene || !mat || Array.isArray(mat) || m.layers.mask === 0 || (m.matrixAutoUpdate && !m.userData.timeslip)) continue;
      if (!g || g.morphAttributes.position || g.groups.length > 1 || g.attributes.uv1 || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) continue;
      if (Object.values(g.attributes).some((a) => a.isInstancedBufferAttribute || a.isInterleavedBufferAttribute)) continue;
      const nv = g.attributes.position?.count || 0;
      if (!nv || nv > K809C_MEMV) continue;
      if (K809CS && K809CS_TRI[this.def?.battleId]?.includes(k809cTri(m))) continue;
      const inner = VC_F.has(m) ? VC_F.get(m) : m.onBeforeRender, side = k809cSide(inner);
      if (side === null || (side === 'n' && mat.userData?.treeFade)) continue;
      m.updateMatrixWorld(true);
      const key = mat.uuid + '|' + side + '|' + k809cAttrSig(g) + '|' + (m.instanceColor ? 1 : 0) + '|' + m.layers.mask + '|' + m.renderOrder + '|' + (m.receiveShadow ? 1 : 0) + '|' + Array.from(m.matrixWorld.elements, (v) => v.toFixed(4)).join(',');
      let G = groups.get(key);
      if (!G) groups.set(key, G = { mat, inner, list: [] });
      G.list.push(m);
    }
    const out = [];
    for (const G of groups.values()) {
      // 頂点の少ない形から積み、上限を越えたら別の束へ
      G.list.sort((a, b) => a.geometry.attributes.position.count - b.geometry.attributes.position.count);
      let cur = [], v = 0;
      const flush = () => { if (cur.length >= 2) out.push(this.k809cMake(G, cur)); cur = []; v = 0; };
      for (const m of G.list) { const nv = K2KI && cur.some((o) => o.geometry === m.geometry) ? 0 : m.geometry.attributes.position.count; if (v + nv > K809C_MAXV || cur.some((o) => k809cWaste(o, m) > K809C_WASTE)) flush(); cur.push(m); v += nv; }
      flush();
    }
    return out;
  }

  k809cMake(G, list) {
    // 01/01 k2_ki：同じ形を分け合う束は、形を一度だけ並べる（印も同じ番号）。旗が切なら前と同じ＝束ごとに一つ
    const uniq = []; const vid = list.map((m) => { let j = K2KI ? uniq.findIndex((u) => u.geometry === m.geometry) : -1; if (j < 0) { uniq.push(m); j = uniq.length - 1; } return j; });
    const names = Object.keys(list[0].geometry.attributes), indexed = !!list[0].geometry.index;
    let nv = 0, ni = 0, cap = 0;
    for (const m of uniq) { const g = m.geometry; nv += g.attributes.position.count; ni += indexed ? g.index.count : 0; }
    for (const m of list) cap += m.instanceMatrix.count;
    const geo = new THREE.BufferGeometry();
    for (const k of names) {
      const a0 = list[0].geometry.attributes[k], arr = new a0.array.constructor(nv * a0.itemSize);
      let at = 0;
      for (const m of uniq) { const a = m.geometry.attributes[k]; arr.set(a.array.subarray(0, a.count * a.itemSize), at); at += a.count * a.itemSize; }
      geo.setAttribute(k, new THREE.BufferAttribute(arr, a0.itemSize, a0.normalized));
    }
    const varV = new Float32Array(nv);
    let off = 0, io = 0;
    const idx = indexed ? new (nv > 65535 ? Uint32Array : Uint16Array)(ni) : null;
    uniq.forEach((m, j) => {
      const g = m.geometry, c = g.attributes.position.count;
      varV.fill(j, off, off + c);
      if (idx) { const s = g.index.array; for (let q = 0; q < g.index.count; q++) idx[io++] = s[q] + off; }
      off += c;
    });
    geo.setAttribute('aK809Var', new THREE.BufferAttribute(varV, 1));
    if (idx) geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const iv = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iK809Var', iv);
    geo.computeBoundingSphere();
    const m0 = list[0], mesh = new THREE.InstancedMesh(geo, k809cMat(G.mat), cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (m0.instanceColor) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = m0.receiveShadow;
    mesh.matrixAutoUpdate = false; mesh.matrix.copy(m0.matrixWorld); mesh.matrixWorld.copy(m0.matrixWorld);
    mesh.layers.mask = m0.layers.mask; mesh.renderOrder = m0.renderOrder; mesh.name = 'k809c';
    mesh.userData.noFreeze = true; mesh.userData.noMerge = true; mesh.userData.k809c = true;
    if (G.inner !== NOOP_OBR) mesh.onBeforeRender = G.inner;
    this.scene.add(mesh);
    const mem = list.map((m) => { const s = { m, mask: m.layers.mask, mat: m.material, geo: m.geometry, obr: m.onBeforeRender, ic: m.instanceColor, mw: m.matrixWorld.elements.slice(), cnt: -1, mv: -1, cv: -1 }; m.layers.mask = 0; return s; });
    return { mesh, mem, iv, vid };
  }

  k809cDissolve(B) {
    for (const s of B.mem) if (s.m.layers.mask === 0) s.m.layers.mask = s.mask;
    if (B.mesh.parent) B.mesh.parent.remove(B.mesh);
    B.mesh.geometry.dispose();
    B.dead = true;
  }

  // 毎コマ（詰め直しの後）：元の束の数・行列と色の版が変わった束だけ写し直す。形・材質・層が替わった組は元の描き方へ戻す
  k809cSync() {
    if (!K809C2 || !this.cullList || (typeof window !== 'undefined' && window.__apx?.k809c2off)) {
      if (this.k809c) { for (const B of this.k809c.list) if (!B.dead) this.k809cDissolve(B); this.k809c = null; }
      return;
    }
    let nts = 0;
    for (const o of this.scene.children) if (o.userData.timeslip && o.isInstancedMesh) nts++;
    const nKey = this.cullList.length + '|' + nts;
    if (!this.k809c || this.k809c.n !== nKey) {
      const re = (this.k809c?.re || 0) + 1;
      if (this.k809c) for (const B of this.k809c.list) if (!B.dead) this.k809cDissolve(B);
      // 作り直しが続く時（元の束が替わり続ける戦）は三十回で止め、元の描き方のまま
      this.k809c = { n: nKey, re, list: re > 30 ? [] : this.k809cBuild() };
      if (typeof window !== 'undefined') window.__k809c = { re, groups: this.k809c.list.length, members: this.k809c.list.reduce((a, B) => a + B.mem.length, 0) };
    }
    for (const B of this.k809c.list) {
      if (B.dead) continue;
      let dirty = false, bad = false;
      for (const s of B.mem) {
        const m = s.m;
        if (m.material !== s.mat || m.geometry !== s.geo || m.parent !== this.scene || m.castShadow || m.layers.mask !== 0 || m.onBeforeRender !== s.obr || !!m.instanceColor !== !!s.ic) { bad = true; break; }
        if (m.matrixAutoUpdate) { const e = m.matrixWorld.elements; for (let k = 0; k < 16; k++) if (e[k] !== s.mw[k]) { bad = true; break; } if (bad) break; }   // 動いた束は元の描き方へ
        const cnt = m.visible ? m.count : 0, mv = m.instanceMatrix.version, cv = m.instanceColor ? m.instanceColor.version : -1;
        if (cnt !== s.cnt || mv !== s.mv || cv !== s.cv || m.instanceColor !== s.ic) { dirty = true; s.cnt = cnt; s.mv = mv; s.cv = cv; s.ic = m.instanceColor; }
      }
      if (bad) { this.k809cDissolve(B); this.k809c.n = -1; continue; }   // 次のコマに組み直す
      if (!dirty) continue;
      const mesh = B.mesh, M = mesh.instanceMatrix.array, Cc = mesh.instanceColor?.array, V = B.iv.array;
      let n = 0;
      B.mem.forEach((s, j) => {
        const src = s.m.instanceMatrix.array, col = s.m.instanceColor?.array;
        for (let i = 0; i < s.cnt; i++, n++) {
          for (let k = 0; k < 16; k++) M[n * 16 + k] = src[i * 16 + k];
          if (Cc && col) { Cc[n * 3] = col[i * 3]; Cc[n * 3 + 1] = col[i * 3 + 1]; Cc[n * 3 + 2] = col[i * 3 + 2]; }
          V[n] = B.vid[j];
        }
      });
      mesh.count = n; mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true; B.iv.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  // 遠い軽い兵の塊（いちばん近い端が 38m より先。人の背丈が画面の一割に満たない）は角の少ない形で描く。並び・色・動きの入れ物（兵ごとの属性）は同じ物を使い回し、形だけ替える
  //   mid：中ほどの形を持つか（持たなければ 50m までは元の形）。xg：とても遠い形（無ければ兵の形。馬は馬の軽い形を渡す）
  lodFlag(mesh, banner = false, yose = false) {
    const g = banner ? clothGeo(yose ? 0.66 : 0.72, yose ? 3.7 : 2.6, 1, 2, 0.3, 5.2, 0.14, 12) : clothGeo(0.34, 0.62, 1, 1, 0, 2.62, -0.17, 11);
    this.lodTwin(mesh, null, true, g);
    if (!banner) mesh.userData.lod.sashi = true;
    g.dispose();
  }

  lodTwin(mesh, armor, mid = true, xg = null, minLv = 0, xg3 = null) {
    // 指定した戦の中遠景は、近景と同じ形を重ねず、腕と袖の細部を省いた形へ。
    // 兵数・塊ごとの打ち合い・骨の動きは変えない。馬と旗には専用の形を使う。
    const gx = armyGeometryCopy(xg || soldierGeo(armor, this.def.middleInfantryArms ? 'xlo' : true || this.def.lowArmyMiddleDetail ? 'xxlo' : 'xlo')), g = !mid ? mesh.geometry : xg ? gx : armyGeometryCopy(soldierGeo(armor, false && (this.def.denseFront || this.def.lowArmyDetail) ? 'xlo' : 'lo'));
    const gxx = xg ? (xg3 ? armyGeometryCopy(xg3) : gx) : armyGeometryCopy(soldierGeo(armor, !mesh.geometry.attributes.aClash ? 'x4lo' : 'x3lo')), g4 = xg ? null : armyGeometryCopy(soldierGeo(armor, 'x4lo'));
    for (const k in mesh.geometry.attributes) { const at = mesh.geometry.attributes[k]; if (at.isInstancedBufferAttribute) { if (g !== mesh.geometry) g.setAttribute(k, at); gx.setAttribute(k, at); gxx.setAttribute(k, at); if (g4) g4.setAttribute(k, at); } }
    mesh.userData.lod = { hi: mesh.geometry, lo: g, xlo: gx, xxlo: gxx, x4: g4, minLv, n: -1, far: false, lv: -1 };   // 遠い側は近距離判定でも重い形に戻さない。
    (this.lodList || (this.lodList = [])).push(mesh);
  }

  // 長い鉄砲の列は兵ごとの遠さで形を選ぶ。人数・射撃・移動の元の束は保つ。
  soldierDetail(source, group, armor, middle = 32) {
    const capacity = source.instanceMatrix.count, matrix = new THREE.Matrix4(), point = new THREE.Vector3();
    const meshes = [source.userData.lod.hi, soldierGeo(armor, 'xlo'), soldierGeo(armor, 'x3lo')].map((base) => {
      const geo = armyGeometryCopy(base);
      for (const [name, attribute] of Object.entries(source.geometry.attributes)) if (attribute.isInstancedBufferAttribute) {
        geo.setAttribute(name, new THREE.InstancedBufferAttribute(new attribute.array.constructor(attribute.array.length), attribute.itemSize, attribute.normalized).setUsage(THREE.DynamicDrawUsage));
      }
      const mesh = new THREE.InstancedMesh(geo, source.material, capacity);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (source.instanceColor) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0; mesh.frustumCulled = false; mesh.userData.noFreeze = true;
      group.add(mesh); return mesh;
    });
    const attributes = Object.entries(source.geometry.attributes).filter(([, a]) => a.isInstancedBufferAttribute);
    source.layers.mask = 0;
    (this.soldierDetails || (this.soldierDetails = [])).push((renderer, scene, camera) => {
      if (!group.visible) { for (const mesh of meshes) mesh.count = 0; return; }
      source.onBeforeRender(renderer, scene, camera);
      for (const mesh of meshes) {
        mesh.count = 0; mesh.visible = source.visible; mesh.material = source.material;
        mesh.position.copy(source.position); mesh.quaternion.copy(source.quaternion); mesh.scale.copy(source.scale);
      }
      for (let i = 0; i < source.count; i++) {
        source.getMatrixAt(i, matrix); point.setFromMatrixPosition(matrix).applyMatrix4(source.matrixWorld);
        const d2 = point.distanceToSquared(camera.position);
        const mesh = meshes[d2 <= 16 * 16 ? 0 : d2 <= middle * middle ? 1 : 2], n = mesh.count++;
        mesh.setMatrixAt(n, matrix);
        if (source.instanceColor) for (let k = 0; k < 3; k++) mesh.instanceColor.array[n * 3 + k] = source.instanceColor.array[i * 3 + k];
        for (const [name, attribute] of attributes) {
          const target = mesh.geometry.attributes[name], size = attribute.itemSize;
          for (let k = 0; k < size; k++) target.array[n * size + k] = attribute.array[i * size + k];
        }
      }
      for (const mesh of meshes) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        for (const [name] of attributes) mesh.geometry.attributes[name].needsUpdate = true;
      }
    });
  }

  // 地図じゅうに並べた木や草は、全画質で画面に入る物だけ同じ束へ残す。近くの影も保つ。
  //   画面に入る木（高さ・幅・風の余裕つき）と、近く（near m の内）の木だけを前へ詰めて描く。カメラの移動・上下左右の向き・画角が変わった時だけ詰め直す
  viewCull(meshes, near, far = Infinity, thin = true, reach = 0) {   // reach：前から地の果てまで描いていた木を同じ所まで送る時だけ（k2_ki.js）
    // 12/19 F59（?f59vc=1・既定は切）：この詰め直しは「組の束が同じ数・同じ並び」の前提（一番目の束の数で元の置き場を写す）。
    //   数の違う束を一組で渡すと（墨俣：水たまり・木くず・土の山 7・草）、少ない束の先へ undefined が写って置き場が NaN になり、
    //   土の山が消える・機械によっては壊れた三角に化ける（墨俣 300 秒：7 つ中 6 つが NaN）。数の違う組は一つずつに分ける
    if (F59_VC && meshes.length > 1 && meshes.some((m) => m.count !== meshes[0].count)) { for (const m of meshes) this.viewCull([m], near, far, thin); return; }
    // 遠くの山腹の木を見せる町（def.treeViewFar）だけ、カメラの奥まで送る。ほかは百四十mのまま（11/11 クラウドし、安土山が禿げ山に見えた）。
    far = Math.min(far, reach || (this.def?.treeViewFar ?? 140));
    const m0 = meshes[0], N = m0.count;
    if (!N) return;
    const pts = new Float32Array(N * 3), radii = new Float32Array(N), A = m0.instanceMatrix.array;
    const centers = this.def?.tightSceneryCull && SETTINGS.quality === 'high' ? new Float32Array(N * 3) : null;
    const bounds = centers ? new Float32Array(N * 6) : null;
    let radius = 0;
    for (const m of meshes) {
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      if (centers && !m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const b = m.geometry.boundingSphere;
      radius = Math.max(radius, b.radius + b.center.length());
    }
    for (let i = 0; i < N; i++) {
      const k = i * 16;
      pts[i * 3] = A[k + 12]; pts[i * 3 + 1] = A[k + 13]; pts[i * 3 + 2] = A[k + 14];
      radii[i] = radius * Math.max(Math.hypot(A[k], A[k + 1], A[k + 2]), Math.hypot(A[k + 4], A[k + 5], A[k + 6]), Math.hypot(A[k + 8], A[k + 9], A[k + 10])) + 2;
      if (centers) {
        // 足元中心の球を最大の拡大率で伸ばすと、細長い草や板塀まで巨大な囲みになる。
        // 設営時だけ各部品の箱を回転・拡大し、実際の中心と広がりを保存する。
        let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
        for (const m of meshes) {
          const b = m.geometry.boundingBox, a = m.instanceMatrix.array;
          const x = (b.min.x + b.max.x) * .5, y = (b.min.y + b.max.y) * .5, z = (b.min.z + b.max.z) * .5;
          const hx = (b.max.x - b.min.x) * .5, hy = (b.max.y - b.min.y) * .5, hz = (b.max.z - b.min.z) * .5;
          const cx = a[k] * x + a[k + 4] * y + a[k + 8] * z + a[k + 12];
          const cy = a[k + 1] * x + a[k + 5] * y + a[k + 9] * z + a[k + 13];
          const cz = a[k + 2] * x + a[k + 6] * y + a[k + 10] * z + a[k + 14];
          const rx = Math.abs(a[k]) * hx + Math.abs(a[k + 4]) * hy + Math.abs(a[k + 8]) * hz;
          const ry = Math.abs(a[k + 1]) * hx + Math.abs(a[k + 5]) * hy + Math.abs(a[k + 9]) * hz;
          const rz = Math.abs(a[k + 2]) * hx + Math.abs(a[k + 6]) * hy + Math.abs(a[k + 10]) * hz;
          x0 = Math.min(x0, cx - rx); x1 = Math.max(x1, cx + rx);
          y0 = Math.min(y0, cy - ry); y1 = Math.max(y1, cy + ry);
          z0 = Math.min(z0, cz - rz); z1 = Math.max(z1, cz + rz);
        }
        // 風の余裕は従来どおり残す。距離段階と影の距離は元の足元で選ぶ。
        const tightRadius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) * .5 + 2;
        // 細長い板塀や木を球だけで囲むと、見えていない面まで画面の端へ残る。
        // 風と視点の移動の余裕を保った箱も、設営時に一度だけ保存する。
        const at = i * 6;
        bounds[at] = x0 - 2; bounds[at + 1] = y0 - 2; bounds[at + 2] = z0 - 2;
        bounds[at + 3] = x1 + 2; bounds[at + 4] = y1 + 2; bounds[at + 5] = z1 + 2;
        const tight = tightRadius < radii[i];
        centers[i * 3] = tight ? (x0 + x1) * .5 : pts[i * 3];
        centers[i * 3 + 1] = tight ? (y0 + y1) * .5 : pts[i * 3 + 1];
        centers[i * 3 + 2] = tight ? (z0 + z1) * .5 : pts[i * 3 + 2];
        if (tight) radii[i] = tightRadius;
      }
    }
    const orig = meshes.map((m) => ({ m, mat: m.instanceMatrix.array.slice(0, N * 16), col: m.instanceColor ? m.instanceColor.array.slice(0, N * 3) : null }));
    const L = this.cullList || (this.cullList = []);
    const packed = new Uint32Array(N);
    for (let i = 0; i < N; i++) packed[i] = i;
    // 設営時に32mの升へ分ける。背中側の升は株ごとの六面判定を省く。
    const cells = [], cellOf = new Uint32Array(N), lookup = new Map();
    for (let i = 0; i < N; i++) {
      const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2], r = radii[i];
      const key = Math.floor(x / 32) + ',' + Math.floor(z / 32);
      let cell = lookup.get(key);
      if (!cell) {
        cell = { id: cells.length, box: new THREE.Box3(), x0: x, x1: x, z0: z, z1: z, on: true };
        lookup.set(key, cell); cells.push(cell);
      }
      cellOf[i] = cell.id;
      cell.x0 = Math.min(cell.x0, x); cell.x1 = Math.max(cell.x1, x);
      cell.z0 = Math.min(cell.z0, z); cell.z1 = Math.max(cell.z1, z);
      const cx = centers ? centers[i * 3] : x, cy = centers ? centers[i * 3 + 1] : y, cz = centers ? centers[i * 3 + 2] : z;
      cell.box.min.x = Math.min(cell.box.min.x, cx - r); cell.box.max.x = Math.max(cell.box.max.x, cx + r);
      cell.box.min.y = Math.min(cell.box.min.y, cy - r); cell.box.max.y = Math.max(cell.box.max.y, cy + r);
      cell.box.min.z = Math.min(cell.box.min.z, cz - r); cell.box.max.z = Math.max(cell.box.max.z, cz + r);
    }
    const detailNear = meshes.some(m => m.userData.foliageDetailNear !== undefined)
      ? Math.max(...meshes.map(m => m.userData.foliageDetailNear ?? 55)) : null;
    L.push({ orig, pts, centers, bounds, radii, packed, bands: new Uint8Array(N), cells, cellOf, N, near, detailNear2: detailNear === null ? undefined : detailNear * detailNear, far2: far * far, thin: false, keepDensity: !thin, x: 1e9, y: 0, z: 0, fx: 0, fy: 0, fz: 0, projection: 0 });
    // カメラは描く時に拾う（毎コマの詰め直しは world.update で）
    const world = this;
    for (const m of meshes) {
      // 株の詰め替えと風は行列・頂点の配列で扱い、束自体の位置は動かさない。
      m.updateMatrix(); m.matrixAutoUpdate = false;
      // 並べ替えても株の位置は元の全株の部分集合。囲みは設営時の物を保つ。
      // 詰め直すたびに全株の行列を二巡し、箱と球を作り直さない。
      m.computeBoundingBox(); m.computeBoundingSphere();
      const distant = m.userData.farFoliage;
      if (distant) {
        // 遠景は葉の形が違うので、同じ全株の配置で専用の囲みを先に作る。
        const count = distant.count;
        distant.instanceMatrix.array.set(m.instanceMatrix.array);
        // 遠景へ初めて切り替わるコマに、全株ぶんの色の領域を作らない。
        if (m.instanceColor && !distant.instanceColor) distant.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
        distant.count = N;
        distant.computeBoundingBox(); distant.computeBoundingSphere();
        distant.count = count;
      }
      m.frustumCulled = false;
      const f = m.onBeforeRender, beforeShadow = m.onBeforeShadow, afterShadow = m.onAfterShadow;
      VC_F.set(m, f);
      // 設営中に用意した影の行列も、保存と復帰を対にして重ねる。影が終わるたび元の数へ戻す。
      m.onBeforeShadow = function (r, sc, cam, shadowCam, geo, mat, group) {
        beforeShadow.call(this, r, sc, cam, shadowCam, geo, mat, group);
        if (this.userData.cullS != null && this.userData.preS == null) { this.userData.preS = this.count; this.count = Math.min(this.count, this.userData.cullS); }
      };
      m.onAfterShadow = function (r, sc, cam, shadowCam, geo, mat, group) {
        if (this.userData.preS != null) { this.count = this.userData.preS; this.userData.preS = null; }
        afterShadow.call(this, r, sc, cam, shadowCam, geo, mat, group);
      };
      m.onBeforeRender = function (r, sc, cam, geo, mat, group) {
        if (this.userData.preS != null) { this.count = this.userData.preS; this.userData.preS = null; }
        // 初めて見るカメラ（開戦の最初のコマ・写真の視点）は、その場で詰め直す（一コマ目に地図じゅうの木と石を描かない）
        if (cam && cam.isPerspectiveCamera && world.cullCam !== cam) { world.cullCam = cam; world.cullTick(true); }
        return f.call(this, r, sc, cam, geo, mat, group);
      };
    }
  }

  // 球の上端と幅を覆う九点が同じ山腹より下の時だけ隠す。近景と見下ろす地図は対象外。
  terrainHidden(px, py, pz, sphere, box = null) {
    if ((!this.def.distantMaterialBatch && true) || !this.def.lowMountainCull) return false;
    const p = sphere.center, radius = sphere.radius + 2;
    const dx = p.x - px, dz = p.z - pz;
    if (dx * dx + dz * dz < (radius + 35) ** 2) return false;
    // 城壁の区画には実際の囲みを使う。横に長い塀の球の上端は、
    // 屋根より何十メートルも高くなり、山腹に隠れた面まで残していた。
    // 横幅と奥行き・上端に二メートルの余裕を残す。影の判定は変えない。
    const topY = box ? box.max.y + 2 : p.y + radius;
    const widthX = box ? (box.max.x - box.min.x) / 2 + 2 : radius;
    const widthZ = box ? (box.max.z - box.min.z) / 2 + 2 : radius;
    for (let step = 1; step <= 3; step++) {
      const t = step / 4, x = px + dx * t, z = pz + dz * t;
      const top = py + (topY - py) * t + 3;
      let blocked = true;
      for (let ix = -1; ix <= 1 && blocked; ix++) for (let iz = -1; iz <= 1; iz++) {
        if (this.heightAt(x + ix * widthX * t, z + iz * widthZ * t) <= top) { blocked = false; break; }
      }
      if (blocked) return true;
    }
    return false;
  }

  cullTick(fresh = false, jump = false) {
    const cam = this.cullCam;
    if (!this.cullList || !cam) return;
    const e = cam.matrixWorld.elements, px = e[12], py = e[13], pz = e[14];
    const shadowFocus = this.lastFocus || this.sun.target.position, sx = shadowFocus.x, sz = shadowFocus.z;
    const shadowRange2 = 1600;
    const fx = -e[8], fy = -e[9], fz = -e[10], projection = cam.projectionMatrix.elements[0];
    const V = this.vegView || (this.vegView = { fr: new THREE.Frustum(), pm: new THREE.Matrix4(), sphere: new THREE.Sphere(), box: new THREE.Box3() });
    V.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); V.fr.setFromProjectionMatrix(V.pm);
    // 首振りで木・石・草の全束を同時に詰め直さず、一コマ一束ずつ巡る。
    // 初めての視点だけは全束をそろえ、開戦時に地図じゅうの株を描かない。
    // 待つ束は直前の描画を保ち、兵の数・斬り合い・影の範囲は変えない。
    const total = this.cullList.length;
    // 12/12 K582：跳んだコマは、巡回の一束に加えて点描で近遠を替える木の束（treeFar）を全部そろえる。草・石・塀は巡回のまま
    const jumpTrees = jump && !fresh;
    let did = false;
    for (let checked = 0; checked < total; checked++) {
      const at = (this.cullCursor || 0) % total, C = this.cullList[at];
      this.cullCursor = (at + 1) % total;
      if (C.treeFar === undefined) C.treeFar = C.orig.some(o => o.m.userData.farFoliage && o.m.material?.userData?.treeFade);
      if (did && jumpTrees && !C.treeFar) continue;
      if (C.shadowRange2 === shadowRange2 && Math.hypot(px - C.x, py - C.y, pz - C.z) < 1 && Math.hypot(sx - C.sx, sz - C.sz) < 1 && fx * C.fx + fy * C.fy + fz * C.fz > 0.9998 && projection === C.projection) continue;
      C.shadowRange2 = shadowRange2;
      C.x = px; C.y = py; C.z = pz; C.fx = fx; C.fy = fy; C.fz = fz; C.projection = projection;
      C.sx = sx; C.sz = sz;
      // 景物の動く影を使わない戦では、影のためだけに背後の木や塀を残さない。
      // 遠近の形を替える距離・画面端の揺れの余裕・本数はそのまま。
      const P = C.pts, nr2 = 0;   // 10/24：影は本人だけなので、影のためだけに背後の木や塀を残さない（全戦）
      for (const cell of C.cells) {
        const dx = Math.max(cell.x0 - px, 0, px - cell.x1), dz = Math.max(cell.z0 - pz, 0, pz - cell.z1);
        const margin = (Math.max(Math.abs(cell.x0 - px), Math.abs(cell.x1 - px)) + Math.max(Math.abs(cell.z0 - pz), Math.abs(cell.z1 - pz))) * .02;
        V.box.copy(cell.box).expandByScalar(margin);
        const dd = dx * dx + dz * dz;
        cell.on = dd <= C.far2 && (dd <= nr2 || V.fr.intersectsBox(V.box));
      }
      let n = 0, changed = false, nS = 0, nNear = 0;
      // 高画質の距離・見切れ判定は一度だけ。結果の入れ物は設営時から使い回す。
      const bands = C.bands;
      // 高の影は本人から40m内。葉の形を替える距離55mは保ち、影・近景・遠景の順に詰める。
      for (let pass = 0; pass < 3; pass++) {
      if (pass === 1) nS = n;
      if (pass === 2) nNear = n;
      for (let i = 0; i < C.N; i++) {
        if (bands && pass > 0) {
          if (bands[i] !== pass) continue;
        } else {
          if (bands) bands[i] = 3;
          if (!C.cells[C.cellOf[i]].on) continue;
          const dx = P[i * 3] - px, dz = P[i * 3 + 2] - pz, d2 = dx * dx + dz * dz;
          const sdx = P[i * 3] - sx, sdz = P[i * 3 + 2] - sz;
          // 距離を指定した小石も、影を落とす範囲では細かな形を残す。
          const band = C.detailNear2 !== undefined
            ? sdx * sdx + sdz * sdz <= shadowRange2 ? 0 : d2 > C.detailNear2 ? 2 : 1
            : d2 > 3025 ? 2 : sdx * sdx + sdz * sdz <= shadowRange2 ? 0 : 1;
          if (d2 > C.far2 || (!bands && pass !== band)) continue;
          const centers = C.centers || P;
          V.sphere.center.set(centers[i * 3], centers[i * 3 + 1], centers[i * 3 + 2]);
          // 次の詰め直しまでの小さな首振りは、遠い草ほど大きな余裕にする。
          V.sphere.radius = C.radii[i] + (Math.abs(dx) + Math.abs(dz)) * .02;
          // 木の高さと幅・風で揺れる余裕まで含めて、画面の外だけを省く。近くの木は残す。
          if (d2 > nr2 && !V.fr.intersectsSphere(V.sphere)) continue;
          if (C.bounds) {
            const at = i * 6, b = C.bounds;
            V.box.min.set(b[at], b[at + 1], b[at + 2]);
            V.box.max.set(b[at + 3], b[at + 4], b[at + 5]);
            V.box.expandByScalar((Math.abs(dx) + Math.abs(dz)) * .02);
            if (d2 > nr2 && !V.fr.intersectsBox(V.box)) continue;
            // 山腹の判定も箱の中心から行い、元の足元中心とのずれを持ち込まない。
            V.box.getCenter(V.sphere.center);
            V.sphere.radius = V.box.min.distanceTo(V.box.max) * .5;
          }
          if (cam.isPerspectiveCamera && this.terrainHidden(px, py, pz, V.sphere, C.bounds ? V.box : null)) continue;
          // 近くの木（near のある物）は、90m より先を二本に一本・160m より先を四本に一本（霞の中で森の塊に見えれば足りる）
          //   高は 120m・200m・280m から（霞の奥の木と草を間引く）
          if (MEM_TIGHT && !C.keepDensity && (C.thin ? (this.def.sceneryViewOnly ? 0 : C.near) && ((d2 > 8100 && (i & 1)) || (d2 > 25600 && (i & 2)) || (d2 > 57600 && (i & 4))) : (d2 > 14400 && (i & 1)) || (d2 > 40000 && (i & 2)) || (d2 > 78400 && (i & 4)))) continue;
          if (bands) {
            bands[i] = band;
            if (band !== pass) continue;
          }
        }
        // 首を振っても束の並びが同じなら、行列と色の写し直し・転送を省く。
        if (C.packed[n] === i) { n++; continue; }
        C.packed[n] = i; changed = true;
        for (const o of C.orig) {
          // subarray の一時の入れ物を、木や草の数だけ作らない。
          const dst = o.m.instanceMatrix.array, src = i * 16, at = n * 16;
          for (let k = 0; k < 16; k++) dst[at + k] = o.mat[src + k];
          if (o.col) { const col = o.m.instanceColor.array; for (let k = 0; k < 3; k++) col[n * 3 + k] = o.col[i * 3 + k]; }
        }
        n++;
      }
      }
      for (const o of C.orig) {
        const far = o.m.userData.farFoliage;
        if (far) {
          // 近景を先頭へ詰める既存の並びを使う。幹と木の本数は距離で減らさない。
          // K470（11/20 クラウド19）：板へ替える距離の手前十二mの帯の木は、遠くの束にも写す（材質の点描で近くは消え、遠くは現れる）
          let band = 0;
          const fadeIn2 = C.detailNear2 !== undefined && o.m.material?.userData?.treeFade ? (Math.sqrt(C.detailNear2) - 12) ** 2 : Infinity;
          if (fadeIn2 < Infinity) for (let k = 0; k < nNear; k++) { const i = C.packed[k], dx = P[i * 3] - px, dz = P[i * 3 + 2] - pz; if (dx * dx + dz * dz > fadeIn2) band++; }
          const refresh = changed || far.count !== n - nNear + band || o.m.count !== nNear || band > 0;
          o.m.count = nNear; far.count = n - nNear + band;
          if (refresh) {
            const src = o.m.instanceMatrix.array, dst = far.instanceMatrix.array;
            const fc = n - nNear;
            for (let k = 0; k < fc * 16; k++) dst[k] = src[nNear * 16 + k];
            if (o.col && !far.instanceColor) far.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(C.N * 3), 3);
            if (o.col) for (let k = 0; k < fc * 3; k++) far.instanceColor.array[k] = o.m.instanceColor.array[nNear * 3 + k];
            if (band) {
              let at = fc;
              for (let k = 0; k < nNear; k++) {
                const i = C.packed[k], dx = P[i * 3] - px, dz = P[i * 3 + 2] - pz;
                if (dx * dx + dz * dz <= fadeIn2) continue;
                for (let q = 0; q < 16; q++) dst[at * 16 + q] = src[k * 16 + q];
                if (o.col) for (let q = 0; q < 3; q++) far.instanceColor.array[at * 3 + q] = o.m.instanceColor.array[k * 3 + q];
                at++;
              }
            }
            if (o.col) far.instanceColor.needsUpdate = true;
            far.instanceMatrix.needsUpdate = true;
          }
        } else o.m.count = o.m.userData.nearOnly && C.detailNear2 !== undefined ? nNear : n;   // 01/01 k2_ki：幹は近い木だけ（遠くは一枚絵に幹が入っている）
        o.m.userData.cullS = nS; o.m.userData.preS = null;
        // 11/21 K564：数0になった束は描く命令ごと出さない（数0でも一つ一回の描く手間がかかる。根来で毎コマ三十余り）
        hideEmpty(o.m); hideEmpty(o.m.userData.farFoliage);
        if (changed) { o.m.instanceMatrix.needsUpdate = true; if (o.col) o.m.instanceColor.needsUpdate = true; }
      }
      did = true;
      if (!fresh && !jumpTrees) break;
    }
    this.k809cSync();
  }
}
