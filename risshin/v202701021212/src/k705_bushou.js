// K705④（11/26 kaito「それぞれのメインの武将の甲冑をちゃんとした見た目にしよう」）：名のある武将を K697 の本物の人の体に。
// 形：tools/k705_bushou.py が K697 と同じ体（MakeHuman CC0・Mixamo の骨）に当世具足（鎧直垂・胴・草摺七間五段・当世袖・籠手・佩楯・脛当）を
//   着せた一つの形（src/bin/k705_bushou.bin）と、段の面の並び（src/bin/k705_lod.bin。近 16,900・中 4,500・遠 1,400 三角）。
// 兜（鉢・錣・吹返・前立・脇立・後立）は武将ごとに今の作り（humans_armor.js の dressKabuto。現存品を手本にした立物）を同じ頭の骨へ付ける。
// 色：武将ごとの具足の表（kacchu_data.js の KACCHU：漆・威・胴の作り）を絵の升の色へ（材質は武将ごと・描き方は一つ）。手本と出所は docs/status/k705/refs.md
// 骨は今の骨の人の骨のまま（K697 と同じく骨の位置だけ K697 の比へ＝humans_animate.js の k697Pose）。?k705=0 で前の作り
import { T2TE, TE_P, TE_Q } from './t2te.js';
import { tachiAll, POSTURE, M1227KEI } from './motion1227.js';
import * as THREE from 'three';
import { assetBytes } from './bin_assets.js';
import { refreshSocks } from './humans_bones.js';   // 12/27 F78 ?f78kb=2：兜の受けを描く前に骨へ合わせる
import { MEM_TIGHT } from './settings.js';
import { moptLite, moptTier, moptAt, moptWarm, k1377bOn } from './mopt_lod.js';
import { compileBattleSlice } from './compile_wait.js';
import { K1834, K1863S } from './k1834_sugata.js';   // K1834：位ごとの本人の姿（色と形の選び）
// 12/23 K1377（関ヶ原の三角・kaito2）：携帯は meshopt の軽い形を 11m から（前は 18m。844×390 の画面で誤差 1.2cm は 11m でも一画素に満たない）。?k1377=0 で前
const K1377 = typeof location === 'undefined' || !/[?&]k1377=0(&|$)/.test(location.search);
const MOPT_MID2 = (MEM_TIGHT ? (K1377 ? 11 : 18) : 25) ** 2;   // K737：中の段の後ろ半分を meshopt の軽い形に（下の k697D2）
import { K697, K697_ON, K697_LOD, monCell, MONC, parseAstcCol, k697SOdo, SAM_KOS, K744S, k697KosCol, K697_B3OWN, k697Tokichi } from './k697_body.js';
import { namedKacchu } from './named_kacchu.js';
import { ASHI_ONE, ONE_LACE } from './lacquer_kind.js';
import { K2, K2_ON, K2_ANY, K6_ON, K7_ON, loadK2, retryK2, k2Material, k2Lods, k7Kind, loadHonnin } from './kacchu2.js';   // 具足を根から（12/02・?kacchu2=1 の時だけ）
import { K4, K4_ON, loadK4 } from './kacchu4.js';   // AI（Rodin）の形を組み直した具足（12/02・?kacchu4=1 の時だけ）
import { B3_ON, B3, B3_ARMOR, B3_CREST, B3_HELM, B3_MASK, B3_K1527, B3_MEN, B3_KAO, b3Kao, loadB3, prepB3, b3Material, b3Mon, B3_NOMON, B3_TEKKO, B3_HAORI, b3WantOwn, b3Key, b3IeKata, b3IeCol } from './busho3d.js';   // 武将の3D（12/05）：名のある武将は AI の写真の具足に武将ごとの色・兜・顔・陣羽織。?busho3d=0 で前

export const K705 = { ready: false, lod: null, lodN: null, names: null, inv: null, bind: null, baseMat: null, n: 0 };
export const K705_ON = { on: typeof location === 'undefined' || !/[?&]k705=0/.test(location.search), gen: typeof location === 'undefined' || !/[?&]k705g=0/.test(location.search),
  // K705③・K697 手順3 の残り（11/28 クラウド騎馬）：馬上の名のある武将も同じ体に当世具足（乗り方は今の骨の曲げのまま・落馬や乗り直しで作り直さない）。?k705m=0 で前の人形
  kiba: typeof location === 'undefined' || !/[?&]k705m=0/.test(location.search) };
let loading = null;
export function retryK705() { if (!K705.ready && K705.err) { K705.err = null; loading = null; } return K2_ANY ? retryK2() : null; }   // 戦の支度の始めに、前の読み損ねの印を下ろす（k697_body.js の retryK697 と同じ）
export function loadK705() {
  if (loading) return loading;
  loading = (async () => {
    const buf = await assetBytes('k705_bushou');
    const g = await parseAstcCol(buf, 'k705_bushou', K705);   // K736：色の絵は ASTC（k697_body.js の parseAstcCol）
    let sm = null; g.scene.traverse((o) => { if (o.isSkinnedMesh) sm = o; });
    if (!sm) throw new Error('武将の形が無い');
    const f = K697.f;
    K705.names = sm.skeleton.bones.map((b) => b.name.replace(/^mixamorig:?/, ''));
    const S = new THREE.Matrix4().makeScale(f, f, f);
    K705.inv = sm.skeleton.boneInverses.map((m) => S.clone().multiply(m));
    K705.bind = sm.bindMatrix.clone();
    const lb = await assetBytes('k705_lod');
    const u8 = lb.byteOffset % 4 ? lb.slice() : lb;
    const H = new Uint32Array(u8.buffer, u8.byteOffset, 1 + new Uint32Array(u8.buffer, u8.byteOffset, 1)[0]);
    let off = u8.byteOffset + H.byteLength;
    const base = sm.geometry;
    K705.lod = [];
    for (let i = 1; i < H.length; i++) {
      const lg = new THREE.BufferGeometry();
      for (const k in base.attributes) lg.setAttribute(k, base.attributes[k]);
      lg.setIndex(new THREE.BufferAttribute(new Uint16Array(u8.buffer.slice(off, off + H[i] * 2)), 1));
      off += H[i] * 2;
      lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
      lg.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.1, -1), new THREE.Vector3(1, 2.1, 1));
      lg.userData.k705 = i - 1;
      K705.lod.push(lg);
    }
    // 陣羽織（11/27）：uv の u が 1 より上の三角が陣羽織。陣羽織の無い武将の段は、その三角を外した並び（頂点は同じ物）
    const UVA = base.attributes.uv;
    // K744 陣羽織の前（12/2 クラウドし）：前身頃（u≥2・体の前＝z<0・肩より下）が胸から裾まで閉じた前掛けのように胴を覆い、
    //   手本（現存の陣羽織・具足の上に羽織る）の「前が開いて胴が見える」姿でなかった。前の真ん中（胸 ±19cm・裾 ±16cm）の三角を外して胴を見せる（三角を減らすだけ）。?k744jb=0 で前
    // K742（12/05 クラウドせ）：前の開きの縁が三角の大きさのままギザギザに残り（三つの頂点が全部内の三角だけを外したので）、図鑑の武将の寄りで陣羽織が破れた布に見えた
    //   （開きの幅も腰で 19→16cm に段で折れていた）→幅を腰へ滑らかに狭め、三角の真ん中が開きの内なら外し、残る三角の内の頂点を開きの縁（横の縁か上の縁の近い方）へ寄せて真っ直ぐの縁にする。
    //   頂点の数・三角の数は増えない（外す三角が少し増えるだけ）。?k742jbe=0 で前
    if (K744JB && K742JBE) { const P0 = base.attributes.position, YT = 1.42, bw = (y) => 0.16 + 0.03 * Math.min(1, Math.max(0, (y - 0.95) / 0.2));
      const inO = (x, y, z) => z < 0 && y < YT && Math.abs(x) < bw(y), fr = (i) => UVA.getX(i) >= 2, snap = new Map();
      for (const lg of K705.lod) { const I = lg.index.array, keep = [];
        for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2];
          if (!(fr(a) && fr(b) && fr(c))) { keep.push(a, b, c); continue; }
          const cx = (P0.getX(a) + P0.getX(b) + P0.getX(c)) / 3, cy = (P0.getY(a) + P0.getY(b) + P0.getY(c)) / 3, cz = (P0.getZ(a) + P0.getZ(b) + P0.getZ(c)) / 3;
          if (inO(cx, cy, cz)) continue;
          keep.push(a, b, c);
          for (const v of [a, b, c]) if (inO(P0.getX(v), P0.getY(v), P0.getZ(v)) && !snap.has(v)) snap.set(v, cy >= YT ? 0 : Math.sign(cx) || 1); }
        lg.setIndex(new THREE.BufferAttribute(Uint16Array.from(keep), 1)); }
      for (const [v, sg] of snap) { const x = P0.getX(v), y = P0.getY(v), w = bw(y);
        if (sg === 0 || YT - y < w - Math.abs(x)) P0.setY(v, YT); else P0.setX(v, sg * w); }
      P0.needsUpdate = true;
    } else if (K744JB) { const P0 = base.attributes.position, inOpen = (i) => UVA.getX(i) >= 2 && P0.getZ(i) < 0 && P0.getY(i) < 1.42 && Math.abs(P0.getX(i)) < (P0.getY(i) < 1.05 ? 0.16 : 0.19);
      for (const lg of K705.lod) { const I = lg.index.array, keep = [];
        for (let t = 0; t < I.length; t += 3) if (!(inOpen(I[t]) && inOpen(I[t + 1]) && inOpen(I[t + 2]))) keep.push(I[t], I[t + 1], I[t + 2]);
        lg.setIndex(new THREE.BufferAttribute(Uint16Array.from(keep), 1)); } }
    K705.lodN = K705.lod.map((lg) => {
      const I = lg.index.array, keep = [];
      for (let t = 0; t < I.length; t += 3) if (UVA.getX(I[t]) < 1) keep.push(I[t], I[t + 1], I[t + 2]);
      const g = new THREE.BufferGeometry();
      for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
      g.setIndex(new THREE.BufferAttribute(Uint16Array.from(keep), 1));
      g.boundingSphere = lg.boundingSphere; g.boundingBox = lg.boundingBox; g.userData.k705 = lg.userData.k705;
      return g;
    });
    // K739 裾の揺れ：陣羽織（u>1）の頂点の高さの幅（体の形の座標）。腰より下の裾ほど揺れる
    { const P = base.attributes.position; let y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < P.count; i++) if (UVA.getX(i) > 1) { const y = P.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (y1 > y0) { K705_SWAY.uJy.value.set(y0, y0 + (y1 - y0) * 0.42); } }
    // K739・K754（12/06 クラウド k73x-1206b）：裾の揺れは Blender で武将の形に足した裾の骨と重み（tools/k739_suso_blender.py → src/bin/k739_suso.bin）。
    //   頂点の並びのまま、陣羽織の腰より下の頂点の骨の番号と重みを替える（形・絵は替えない）。読めない時は前のシェーダの揺れのまま。?k739b=0 で前
    if (K739B) try {
      const sb = await assetBytes('k739_suso'), u8 = sb.byteOffset % 4 ? sb.slice() : sb, hd = new Uint32Array(u8.buffer, u8.byteOffset, 2), n = hd[0], nb = hd[1];
      const IDX = new Uint32Array(u8.buffer, u8.byteOffset + 8, n), JJ = new Uint8Array(u8.buffer, u8.byteOffset + 8 + n * 4, n * 4), WW = new Float32Array(u8.buffer, u8.byteOffset + 8 + n * 8, n * 4);
      const SI = base.attributes.skinIndex, SW = base.attributes.skinWeight, hips = K705.names.indexOf('Hips');
      if (nb !== SUSO.length || hips < 0 || !SI || !SW) throw new Error('裾の骨の表が合わない');
      for (let k = 0; k < n; k++) { const v = IDX[k], q = k * 4; SI.setXYZW(v, JJ[q], JJ[q + 1], JJ[q + 2], JJ[q + 3]); SW.setXYZW(v, WW[q], WW[q + 1], WW[q + 2], WW[q + 3]); }
      SI.needsUpdate = true; SW.needsUpdate = true;
      K705.invS = K705.inv.concat(SUSO.map(() => K705.inv[hips].clone()));   // 裾の骨の立ち姿は腰と同じ（Blender で腰の頭・尾・ひねりを写した）
      K705.suso = n;
    } catch (e) { K705.susoErr = String(e).slice(0, 80); }
    K705.baseMat = sm.material;
    const map = sm.material.map, img = map && map.image;
    if (MEM_TIGHT && img && !map.isCompressedTexture && (img.width || 0) > 1024 && typeof createImageBitmap === 'function') {
      try {
        const small = await createImageBitmap(img, { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' });
        const t = map.clone(); t.image = small; t.needsUpdate = true; sm.material.map = t; map.dispose(); img.close?.();
      } catch (e) { K705.mapErr = String(e).slice(0, 80); }
    }
    K705.sphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
    if (K744KUBI) try { K705.kubi = kubiGeo(base); } catch (e) { K705.kubiErr = String(e).slice(0, 80); }
    if (K4_ON) await loadK4();
    if (B3_ON) { await loadB3(); prepB3(K705); }
    if (K2_ANY) await loadK2();   // 具足を根から（12/02）：形と絵を読み終えてから着せ始める（始めの侍だけ前の形にならない）
    K705.ready = true;
  })().catch((e) => { K705.err = String(e && e.stack || e).slice(0, 300); console.warn('K705 の武将の形を読めませんでした', e); });
  return loading;
}

// K744 侍の首元（12/2 クラウドの）：名の無い徒歩の侍は、首の回りで胴の上の縁がぎざぎざに切れ、その下の小袖が毛皮のように見え、手本（docs/status/k744/kbs/tehon.md の当世具足）の
//   喉輪と襟が無かった（docs/status/k744/kbs/README.md「まだ悪い所」2）。形の上の首の回りに一枚の輪（上は小袖の襟と半襟・下は喉輪の二段の板と縅）を、
//   同じ骨で着せる。輪の太さは形の頂点（首・小袖・胴・袖）の外の縁を角ごとに量って決める（作り直さず被せるだけ・三角 512）。?k744kubi=0 で前
const K742JBE = typeof location === 'undefined' || !/[?&]k742jbe=0/.test(location.search);
const K744JB = typeof location === 'undefined' || !/[?&]k744jb=0/.test(location.search);
const K744KUBI = typeof location === 'undefined' || !/[?&]k744kubi=0/.test(location.search);
const K744ERI = typeof location === 'undefined' || !/[?&]k744eri=0/.test(location.search);   // K744（12/3）首の白く光る輪
function kubiGeo(base) {
  const P = base.attributes.position, UV = base.attributes.uv, nk = K705.names.indexOf('Neck'), sp = K705.names.indexOf('Spine2');
  if (nk < 0 || sp < 0) return null;
  const NA = 32, NR = 8, CZ = -0.03, v = new THREE.Vector3();
  // 角ごと・高さごとの外の縁（前は -z。腕（中心から 0.21m より外）は数えない）
  const yAt = (a, t) => { const c = Math.cos(a); const yb = c > 0 ? 1.6 - 0.065 * Math.pow(c, 1.5) : 1.6; return 1.668 + (yb - 1.668) * t; };
  const pts = [];
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(K705.bind);
    const u = UV.getX(i), w = UV.getY(i), tl = Math.floor(u * 4) + 4 * Math.floor(w * 4);   // 首の肌（2,0）・小袖（2,1）・胴（0,2）の升だけ。袖と陣羽織は数えない（肩の上へ棚のように張り出した）
    if (v.y < 1.5 || v.y > 1.69 || u > 1 || tl !== 2 && tl !== 6 && tl !== 8) continue;
    const r = Math.hypot(v.x, v.z - CZ); if (r > 0.21) continue;
    pts.push(v.y, Math.atan2(v.x, -(v.z - CZ)), r);
  }
  const env = (y, a) => {
    let m = 0;
    for (let k = 0; k < pts.length; k += 3) {
      if (Math.abs(pts[k] - y) > 0.012) continue;
      let d = Math.abs(pts[k + 1] - a); if (d > Math.PI) d = 2 * Math.PI - d;
      if (d < Math.PI / NA * 1.5 && pts[k + 2] > m) m = pts[k + 2];
    }
    return m;
  };
  const pos = [], kq = [], si = [], sw = [], idx = [];
  const prev = new Float32Array(NA + 1);
  for (let j = 0; j <= NR; j++) {
    const t = j / NR;
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * 2 * Math.PI - Math.PI, y = yAt(a, t);
      let r = env(y, a) + 0.007 + 0.006 * t;
      if (r < 0.05) r = j ? prev[i] : 0.075;
      if (j) r = Math.max(r, prev[i] + 0.004);
      prev[i] = r;
      pos.push(Math.sin(a) * r, y, CZ - Math.cos(a) * r);
      kq.push(i / NA, t);
      const wn = Math.max(0, Math.min(1, 1 - t / 0.5));
      si.push(nk, sp, 0, 0); sw.push(wn, 1 - wn, 0, 0);
    }
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
    const a = j * (NA + 1) + i, b = a + NA + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('kq', new THREE.Float32BufferAttribute(kq, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx); g.computeVertexNormals();
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.6, CZ), 0.4);
  return g;
}
const KUBI_MATS = new Map();
function kubiMat(sp) {
  const key = [sp.lac, sp.lace, sp.cloth].join('|');
  let m = KUBI_MATS.get(key); if (m) return m;
  m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  const U = { uLac: { value: lin(sp.lac) }, uLace: { value: lin(sp.lace) }, uCloth: { value: lin(sp.cloth) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec2 kq;\nvarying vec2 vKq;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKq = kq;');
    sh.fragmentShader = 'uniform vec3 uLac, uLace, uCloth;\nvarying vec2 vKq;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        float t = vKq.y, a = vKq.x; vec3 c;
        float fr = smoothstep(0.2, 0.26, a) * (1.0 - smoothstep(0.74, 0.8, a));      // 喉輪は前の半分（a 0.5 が真ん前）。脇と後ろは襟の布のまま
        if (t < 0.045) c = vec3(0.26, 0.24, 0.2);                                   // 半襟（生成りの細い筋）
        else if (t < 0.3) c = uCloth * 0.55 * (0.9 + 0.1 * sin(a * 160.0));         // 小袖の襟（織り目は細く・濃淡は小さく）
        else if (fr < 0.5) c = (uLac + vec3(0.02)) * (0.8 + 0.2 * t);                 // 脇と後ろは肩上（肩の上の小袖の毛羽を覆う漆の革）
        else {
          float s = (t - 0.3) / 0.7 * 2.0, f = fract(s);                           // 喉輪の二段の板：上の三割に縅の糸、下は漆の板
          if (f < 0.3) c = fract(a * 96.0) < 0.55 ? uLace * 1.45 + vec3(0.025) : uLac * 0.6;
          else if (f < 0.35) c = uLac * 0.35;
          else c = (uLac + vec3(0.02)) * (0.95 + 0.25 * f);
        }
        diffuseColor.rgb = c;
      }`);
  };
  m.customProgramCacheKey = () => 'k705kubi';
  KUBI_MATS.set(key, m);
  return m;
}

// ---- 主な武将の直垂（具足の下の衣）の色：現存の直垂・肖像に拠る物と、拠り所の無い人の復元案（docs/status/k705/refs.md）----
const CLOTH = {
  '織田信長': 0x4a2a58,   // 紫（復元案。長興寺の肖像の衣の色に寄せる）
  '武田信玄': 0x7a1a12,   // 緋（武田の赤。陣羽織の色）
  '上杉謙信': 0xcfc8b4,   // 白（行人包の白に揃える。肖像）
  '徳川家康': 0x4a3a22,   // 茶（復元案）
  '羽柴秀吉': 0xa8281c, '豊臣秀吉': 0xa8281c,   // 紅（桐紋の金襴の直垂の色。復元案）
  '柴田勝家': 0x4a3020,
  '前田利家': 0x6a4a1e,   // 黄土（金の具足に合わせた復元案）
  '伊達政宗': 0x1c1c20,   // 黒（黒漆五枚胴具足に揃える）
  '毛利元就': 0x8e2418,   // 紅地桐文散錦直垂（毛利博物館・重要文化財）の紅
  '今川義元': 0x9e241b,
  '浅井長政': 0x2a3a30,
  '真田信繁': 0x8e1f16, '真田幸村': 0x8e1f16,   // 赤備え
};
// 胴の作り → 縅の見せ方。0 毛引（糸がびっしり）・1 素懸（対の糸だけ）・2 桶側胴（横板を鋲で留めた段の筋）・3 仏胴・南蛮胴・五枚胴（筋の無い一枚の漆の板）。草摺と袖は 2・3 も素懸
//   11/27：前は 2 と 3 が一つで、桶側と仏胴の武将が同じ胴に見えた（K642）
export const k705Mode = (st) => /hotoke|namban|nanban|sendai|yukinoshita/.test((st.plateDo || '') + ' ' + (st.doStyle || '')) ? 3 : /okegawa/.test(st.doStyle || '') ? 2 : /sugake/.test(st.doStyle || '') ? 1 : 0;
const MODE = k705Mode;
const lin = (hex) => new THREE.Color(hex);
const MATS = new Map();
// K739 陣羽織の裾の揺れ（全部の武将で一つの時計。揺れの位相は立つ場所で変える）
const K705_SWAY = { uJt: { value: 0 }, uJy: { value: new THREE.Vector2(0, 0) } };
// 12/06 kaito「茶色になってるのは陣羽織」：裾の骨と重み（k739_suso）を入れると、馬上の武将の陣羽織の裾が何十mも伸びて茶色の板が画面を横切った。直るまで切る（?k739b=1 で入れる）
const K739B = typeof location !== 'undefined' && /[?&]k739b=1/.test(location.search);
// K739 裾の骨（Blender で腰の子に足した四本・前・後・左・右）。骨は場面の木に入れず、骨の絵を求める直前（Skeleton.update）に
//   腰の今の行列 × 揺れの回しで行列を置く（一コマ遅れない）。揺れ：歩み・馬の走りの向きと逆へ裾がなびき、前後左右へ少し開き、風でゆっくり揺れる
const SUSO = ['Suso_F', 'Suso_B', 'Suso_L', 'Suso_R'], SUSO_SG = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const _sM = new THREE.Matrix4(), _sI = new THREE.Matrix4(), _sR = new THREE.Matrix4(), _sT = new THREE.Matrix4(), _sV = new THREE.Vector3(), _sE = new THREE.Euler();
// 12/08 kaito「刀の切り方を直して」：具足の形（kacchu2・K705）の拳の指の頂点は指の骨に付くが、骨の人の指の骨は形の骨と向きが違い、
//   握り（gripHand）で指を曲げると指が 0.6m ほどの板の束に伸びて、刀を振る侍の手から何本も板が出て見えた。指の骨の枠は手の骨と手の逆行列で動かす
//   （拳は形のまま手と一緒に動く）。?fist1208=0 で前
const FIST1208 = typeof location === 'undefined' || !/[?&]fist1208=0\b/.test(location.search);
const _fistInv = new Map();
// 12/16 夜 kaito「手が棍棒のように太い」：具足の武将は K705 の体の手を出す。立ち姿の手は開いた平手なので、指の節ごとに握りへ曲げた形を
//   指の骨の逆行列に焼く（手の骨と一緒に動く拳。?b3fist=0 で前）。曲げ：指の付け根 60°・中 70°・先 45°（柄の太さの輪）、親指 25°・35°・35°
// 12/21 遊んだ人の声「刀を持っているのに手が開いている人が多い」（K1262）：武将の拳を既定に（?b3fist=0 で前）
const B3FIST = typeof location === 'undefined' || !/[?&]b3fist=0\b/.test(location.search);   // 12/17 帳を通るまで既定は切る（kaito「既定をいきなり変えない」・?b3fist=1 で入れる）
// 12/18 F58（1.11「槍が手から浮く」・kaito 12/16 の写真 spawn_1216_186）：足軽・侍の具足の体（dressK705）は開いた平手のままで、立てた槍の柄が手のひらの横 5cm に立つだけ＝握っていないので
//   槍が手から浮いて見える。武将と同じ拳（上の curlInv・同じ形の指を握りへ曲げるだけ）と握りの輪の寄せを足軽・侍にも。既定は切（?f58fist=1 で入れる）
// 12/21 K1262：足軽・侍の拳と握りの輪も既定に（?f58fist=0 で前）
const F58FIST = typeof location === 'undefined' || !/[?&]f58fist=0\b/.test(location.search);
const B3FAX = new THREE.Vector3(...(typeof location !== 'undefined' && /[?&]b3fax=([-\d.]+),([-\d.]+),([-\d.]+)/.exec(location.search) || [0, 0, 0, 1]).slice(1).map(Number));   // 指の節の曲げの軸（骨の向きの z）
// T2：柄の芯が通る掌の点（手の骨の中の値）。人ごとに一度だけ結ぶ（左右の二点は全員で共有）
let _teQ = null;
function tePalm(B) {
  if (!_teQ) { const at = (sd, k) => new THREE.Vector3(TE_P[0] * k, TE_P[1], TE_P[2]).applyMatrix4(K705.bind).applyMatrix4(K705.inv[K705.names.indexOf(sd + 'Hand')]); _teQ = { Right: at('Right', 1), Left: at('Left', -1) }; }
  B.teQ = _teQ;
}
function curlInv(inv, head = true) {   // 拳の逆行列：指 i の新しい逆行列 X = Hand立^-1 … ではなく、手の骨の世界行列に掛けた時に曲げた指になる X = 曲げた指の立ち姿 × 指の立ち姿^-1 を手の逆行列に前から掛ける
  const N = K705.names, iv = inv.slice(), W = inv.map((m) => m.clone().invert()), Wc = W.map((m) => m.clone()), q = new THREE.Quaternion(), R = new THREE.Matrix4();
  const AQ = typeof location !== 'undefined' && /[?&]b3fang=([\d.]+),([\d.]+),([\d.]+)/.exec(location.search), ang = AQ ? { 1: +AQ[1], 2: +AQ[2], 3: +AQ[3] } : { 1: 60, 2: 70, 3: 45 }, angT = { 1: 25, 2: 35, 3: 35 };
  N.forEach((n, i) => {
    const m = /^(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)(\d)$/.exec(n); if (!m) return;
    const pi = m[3] === '1' ? N.indexOf(m[1] + 'Hand') : N.indexOf(m[1] + 'Hand' + m[2] + (+m[3] - 1)); if (pi < 0) return;
    const L = W[pi].clone().invert().multiply(W[i]);   // 親から見た立ち姿の指の節
    const a = ((m[2] === 'Thumb' ? angT : ang)[m[3]] || 0) * Math.PI / 180 * (m[1] === 'Left' ? 1 : -1);
    if (T2TE && TE_Q[n]) q.fromArray(TE_Q[n]); else q.setFromAxisAngle(B3FAX, a);   // T2（?t2te=1）：柄を握る形へ（右手も掌の側へ）
    R.makeRotationFromQuaternion(q);
    Wc[i] = Wc[pi].clone().multiply(L).multiply(R);
  });
  N.forEach((n, i) => {
    const m = /^(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)\d$/.exec(n); if (!m) return;
    const hi = N.indexOf(m[1] + 'Hand'); if (hi < 0) return;
    iv[i] = inv[hi].clone().multiply(Wc[i]).multiply(inv[i]);   // 手の骨の行列 × (手立^-1 × 曲げた指 × 指立^-1)
  });
  const hd = N.indexOf('Head'); if (B3KUBI && head && hd >= 0) iv[hd] = new THREE.Matrix4().makeScale(1.1, 1.1, 1.1).multiply(inv[hd]);   // 頭（顔と兜）を頭の骨の根から一割大きく（具足の武将だけ）
  return iv;
}
function fistOf(bones, inv, curl = false) {
  if (!FIST1208) return [bones, inv];
  const key = curl === 2 ? 'a' : curl && B3FIST ? 'c' : 'o';   // 'a'＝?f58fist=1 の足軽・侍（頭を一割大きくする武将の焼きを移さない表・12/16 クラウドさの直しと同じ）
  let iv = (_fistInv.get(inv) || {})[key];
  if (!iv) {
    iv = key === 'c' || key === 'a' ? curlInv(inv, key === 'c') : inv.slice();
    if (key === 'o') K705.names.forEach((n, i) => { const m = /^(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)\d$/.exec(n); if (m) { const hi = K705.names.indexOf(m[1] + 'Hand'); if (hi >= 0) iv[i] = inv[hi]; } });
    _fistInv.set(inv, { ...(_fistInv.get(inv) || {}), [key]: iv });
  }
  const b2 = bones.map((b, i) => { const m = /^(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)\d$/.exec(K705.names[i] || ''); return m ? bones[K705.names.indexOf(m[1] + 'Hand')] || b : b; });
  return [b2, iv];
}
function susoSkeleton(bones0, m, curl = false) {
  if (!K705.suso) { const [b, iv] = fistOf(bones0, K705.inv, curl); return new THREE.Skeleton(b, iv); }
  const [bones, invS] = fistOf(bones0, K705.invS, curl);
  const hips = bones[K705.names.indexOf('Hips')], sb = SUSO.map((n) => { const b = new THREE.Bone(); b.name = 'mixamorig:' + n; b.matrixAutoUpdate = false; return b; });
  const sk = new THREE.Skeleton(bones.concat(sb), invS), st = { t: -1, x: 0, z: 0, vx: 0, vz: 0, ph: Math.random() * 6.28 };
  sk.update = function () {
    const now = performance.now() * 0.001, dt = st.t < 0 ? 0 : Math.min(0.1, now - st.t), he = hips.matrixWorld.elements;
    if (dt > 0) { const k = 1 - Math.exp(-dt * 4); st.vx += ((he[12] - st.x) / dt - st.vx) * k; st.vz += ((he[14] - st.z) / dt - st.vz) * k; }
    st.t = now; st.x = he[12]; st.z = he[14];
    _sM.copy(m.matrixWorld); _sI.copy(_sM).invert();   // 形の行列は場面の更新の後（Skeleton.update は描く並べの中）
    const me = _sM.elements, lx = Math.hypot(me[0], me[1], me[2]) || 1, lz = Math.hypot(me[8], me[9], me[10]) || 1;
    const mvx = (st.vx * me[0] + st.vz * me[2]) / (lx * lx), mvz = (st.vx * me[8] + st.vz * me[10]) / (lz * lz);   // 形の向きの速さ（形の単位）
    const sp = Math.hypot(mvx, mvz), cl = sp > 6 ? 6 / sp : 1;
    _sV.setFromMatrixPosition(hips.matrixWorld).applyMatrix4(_sI);   // 回しの中心＝腰（形の座標）
    const t = now, ph = st.ph, swx = Math.sin(t * 1.3 + ph) * 0.09 + Math.sin(t * 3.1 + ph) * 0.02, swz = Math.cos(t * 1.05 + ph * 1.3) * 0.09;
    for (let i = 0; i < 4; i++) {
      const fl = 0.04 + 0.03 * Math.sin(t * 1.9 + ph + i * 1.7), [fx, fz] = SUSO_SG[i];
      // 前（形の -z）へ開く＝x の回し +・左（形の +x）へ開く＝z の回し +。なびき＝進む向きと逆
      _sE.set(fx * fl + swx + 0.06 * mvz * cl, 0, fz * fl + swz - 0.06 * mvx * cl);
      _sR.makeRotationFromEuler(_sE); _sT.makeTranslation(_sV.x, _sV.y, _sV.z); _sR.premultiply(_sT); _sT.makeTranslation(-_sV.x, -_sV.y, -_sV.z); _sR.multiply(_sT);
      sb[i].matrixWorld.copy(_sM).multiply(_sR).multiply(_sI).multiply(hips.matrixWorld);
    }
    THREE.Skeleton.prototype.update.call(this);
  };
  return sk;
}
const K744_TRIAL = new Set(['森可成']);
const K739N = typeof location === 'undefined' || !/[?&]k739n=0/.test(location.search);
const SAM_JIMI = [0x5a5648, 0x4c4a3e, 0x66604e, 0x54503e, 0x5c5442, 0x48463a];   // 12/2 四：侍の小袖・袴は地味な鼠・煤竹（柿渋・赤茶は紅糸の具足と溶けた）
const K753 = typeof location === 'undefined' || !/[?&]k753=0/.test(location.search);   // K753 名の無い武将の見た目（kaito 12/05）
// K1527（kaito 12/26「武将のT形」・写真 docs/kaito_refs_all/k1527_bushou_k705_tkei_1226.webp）：名の無い武将は Drive の bushou_k705.glb の体を、
//   塗り替えずに元の絵の色のまま着る（紺の小札の胴・陣羽織だけは絵の升を借りているので写真の茶を入れる・黒い脛当・紺の足袋）。?try=1 で入・?k1527=0 で前（名無しの具足 K754）
const K1527T = typeof location !== 'undefined' && !/[?&]k1527=0(&|$)/.test(location.search) && /[?&](try|k1527)=1(&|$)/.test(location.search);
// K754・K753（12/27 kaito2 毎時二）：名の無い武将の所だけ既定に出す（kaito が Drive で送った 3D の体をそのまま着る＝コードで塗り替えた白と紺の斑の具足をやめる。三角は 22236→18207・描く物 7→6）。?k1527m=0 か ?k1527=0 で前。盛親ほか四人の Rodin の具足は K1527T（?try=1）のまま
const K1527M = typeof location === 'undefined' || !/[?&]k1527m?=0(&|$)/.test(location.search);
export function k705Spec(L) {
  // K1834：位ごとの本人の具足の色（k1834_sugata.js の表）。陣羽織の紋は家紋・地の明るさで墨か白
  if (K1834 && L.k1834 && L.k1834.sp) { const s = L.k1834.sp, hl = s.haori ? new THREE.Color(s.haori).getHSL({}).l : 0; return { lac: s.lac, lace: s.lace, cloth: s.cloth, mode: s.mode || 0, haori: s.haori || 0, mon: s.haori && L.mon && L.mon !== 'none' ? L.mon : null, monCol: hl > 0.55 ? 0x1c1a1a : 0xe6dfcf, ...(s.nama ? { nama: 1 } : {}), ...(s.k49 ? { k49: 1 } : {}), ...(s.sode && K1863S ? { sode: 1 } : {}) }; }
  const st = namedKacchu(L) || (L.kacchu?.generic ? L.kacchu : { doStyle: L.doStyle });
  const nm = typeof L.face === 'string' ? L.face.slice(2) : '';
  const lac = st.kozaneColor ?? st.armor ?? L.armor ?? 0x1c1a1a;
  const K15M = K1527T && nm === '長宗我部盛親', lace = K15M ? 0x4a3818 : st.lace ?? st.odo ?? L.lace ?? 0x3a2a20;   // K1527：盛親の具足は金茶の縅（手本の現存品）＝袖口と首元に出る下の体の色も合わせる
  // 陣羽織：具足の表の haori（0 は着ない）。紋は陣羽織の紋・家紋の順。地が明るい羽織は墨の紋、暗い羽織は白の紋
  let haori = L.noHaori ? 0 : (L.haori ?? st.haori ?? 0) || 0;
  // K739 12/4（1.11『武将の見た目（騎馬武者と分ける）』の①）：具足の表で陣羽織 0 の名のある武将は、名の無い騎馬武者と同じ黒い当世具足に見えた（設楽原で22人のうち8人）。
  //   戦の側が陣羽織を着せない（noHaori＝夜攻め・早い時代の具足）時の外は、自分の威の色を染めの色にした袖無しの陣羽織を着せる。青は萌黄へ（kaito 10/29）・黒や鼠の威は金茶。?k739n=0 で前
  if (K739N && !haori && !L.noHaori && !st.noHaori && !L.kosode && !L.sohei && nm && namedKacchu(L)) {
    const o = new THREE.Color(lace).getHSL({});
    haori = o.s < 0.15 || o.l < 0.04 ? 0x6a4a1e : o.h > 0.45 && o.h < 0.78 ? new THREE.Color().setHSL(0.2, 0.5, 0.15).getHex() : new THREE.Color().setHSL(o.h, Math.min(0.7, Math.max(0.35, o.s * 1.1)), Math.min(0.22, Math.max(0.14, o.l * 1.6))).getHex();
  }
  // K744 武将の試し（12/1・一人だけ＝森可成）：陣羽織の色は表のまま、染めの明るさを昼の光で色が読める所へ（暗い色のままでは全身が黒い塊に見えた）。?k744s=0 で前
  if (K744S && haori && !K744_TRIAL.has(nm)) { const hc = new THREE.Color(haori), o = hc.getHSL({}); if (!(o.h > 0.45 && o.h < 0.78) && o.l < 0.1 && o.s > 0.15) haori = hc.setHSL(o.h, Math.min(0.7, o.s * 1.1), Math.min(0.16, o.l * 2.2)).getHex(); }   // 12/2：ほかの武将の陣羽織も、青でない暗い色は昼の光で色が読める明るさへ（色合いは表のまま）
  if (K744S && haori && K744_TRIAL.has(nm)) { const hc = new THREE.Color(haori), o = hc.getHSL({}); const blue = o.h > 0.45 && o.h < 0.78; haori = hc.setHSL(blue ? 0.2 : o.h, blue ? 0.5 : Math.min(0.75, o.s * 1.15), blue ? 0.13 : Math.min(0.2, Math.max(o.l * 2.6, 0.12))).getHex(); }   // 青は使わない（kaito 10/29）＝紺の指定は具足の表の萌黄へ
  const mon = haori ? (L.haoriMon || st.mon || L.mon || null) : null;
  const hl = haori ? new THREE.Color(haori).getHSL({}).l : 0;
  const monCol = L.haoriMonCol || (hl > 0.55 ? 0x1c1a1a : 0xe6dfcf);
  // 直垂：主な武将は上の表、外の武将は威の色を沈めた色（陣羽織の色と同じにしない）
  const cloth = (K15M ? 0x2c2418 : CLOTH[nm]) ?? new THREE.Color(lace).multiplyScalar(0.55).getHex();
  // K753（kaito 12/05「名前は出さない武将これとかいいね」・本『騎馬武者スタイル』96頁の写真）：名の無い武将（武将表に無い侍大将）は、白糸に水色の縅・茶黒の漆の小札・紺の布。
  //   赤備え（朱の漆）の家は漆を朱のまま。名のある武将は変えない。?k753=0 で前
  // K1450（12/25）：大名・武将の位のホームの本人は顔の印を外して着せるので「名の無い武将」と同じ扱いになり、白糸の決まり（下）で黒と白の
  //   まだら＝破れ布のように見えた。本人（preview.js の L.honnin）は見本で決めた黒漆に紅糸・紺糸のまま。?try=1 で入・?k1450=0 で前
  if (K753 && !nm && !L.hero && !L.sohei && !L.kosode && !L.nanban && !(L.honnin && !(globalThis.__k71off ? globalThis.__k71off('k1450') : true))) {
    const lh = new THREE.Color(lac).getHSL({}), red = lh.s > 0.45 && (lh.h < 0.05 || lh.h > 0.95) && lh.l > 0.03;
    return { lac: red ? lac : 0x2a1d15, lace: 0xc2d0d2, cloth: 0x1d2335, mode: MODE(st), haori, mon: mon && mon !== 'none' ? mon : null, monCol };
  }
  return { lac, lace, cloth, mode: MODE(st), haori, mon: mon && mon !== 'none' ? mon : null, monCol };
}
// K744 侍（12/1 クラウド・kaito 11/29「写真集と比べて遜色ない」）：名の無い徒歩の侍も、この当世具足の形を着る（humans_runtime.js。?k744s=0 で前の K697S）。
//   作り直しの訳：前の侍の形（K697S＝スキャンの具足を体へ焼いた形）は、胴の縁から下の小袖が破れ紙のように突き出し・草摺の裾がぼろ布の形で、
//   材質では直せなかった（docs/status/k744/kbs/README.md）。新しい形は作らず、今ある武将の形（胴・草摺七間五段・当世袖・籠手・佩楯・脛当）を使い回す。
//   三角は近 18,500・中 5,000・遠 1,600 で、前（32,000・19,000・6,200・3,400）より軽い。色は家の漆・人ごとの縅（紅・朽葉・萌黄・紫・白）・人ごとの小袖
export function k705SamSpec(tint, L) {
  if (K1834 && L && L.k1834 && L.k1834.sam) { const s = L.k1834.sam; return { lac: s.lac, lace: s.lace, cloth: s.cloth, mode: s.mode || 2, haori: 0, mon: null, monCol: 0xe6dfcf, sam: 1 }; }   // K1834：足軽大将・侍大将の本人は黒い当世具足（人ごとの紅・白の糸にしない）
  const t = tint || {}, v = t.i > 0 ? t.i : 0;
  const lc = new THREE.Color(t.lac ?? 0x24221f), lh = lc.getHSL({});
  // 漆：赤備え（朱）はそのまま、ほかは黒漆（12/2 三：茶の漆に茶の糸で胴・袖・草摺が茶色の一塊に見えた。手本の当世具足は黒漆の板に色の糸）。青は使わない（kaito 10/29）
  const red = lh.s > 0.45 && (lh.h < 0.05 || lh.h > 0.95) && lh.l > 0.03;
  const lac = red ? lc.getHex() : [0x16130f, 0x1c1814, 0x14110e, 0x221a14, 0x18140f, 0x1e1a18][v % 6];
  return { lac, lace: k697SOdo(t).getHex(), cloth: SAM_JIMI[v % 6], mode: [1, 2, 1, 1, 2, 1][v % 6], haori: 0, mon: null, monCol: 0xe6dfcf, sam: 1 };   // 12/2 四：毛引（糸がびっしり）は全身が横縞の寝間着に見えた。黒漆の板が主の素懸（細い対の糸）と桶側に
}
// K705①（12/04 iMac 足軽の服の係）：kacchu7 の新しい足軽の形（12/03）は侍の決め（k705SamSpec＝黒漆・人ごとに紅白萌黄の糸・地味な鼠の小袖）で塗られ、
//   五家の足軽が皆同じ黒い胴に鼠の袖・茶の脚で並んだ（docs/status/k705/ashi1204/mae_*）。足軽は御貸具足＝家の揃い（kaito 11/3「一つの家の足軽は全員同じ姿」）：
//   漆・縅・小袖と裁着袴の色を家ごとに一つ（tint＝humans_dress.js の soldierTint の家の漆・家の縅・家の布）。小袖は家の布に家ごとの木綿の色を混ぜる（k697KosCol）。
//   身分：組頭（tier≥1）は茶の小紋の小袖・縅を明るく。?k705ashi=0 で前（侍の決め）
export const K705_ASHI = typeof location === 'undefined' || !/[?&]k705ashi=0/.test(location.search);
// 家ごとの小袖・裁着袴の木綿（青は使わない）：柿渋・生成・茶・萌黄鼠・鼠・朽葉。家の縅の色合いで一つ選ぶ（隊の中ではそろう）
const K742KOS = typeof location === 'undefined' || !/[?&]k742kos=0(&|$)/.test(location.search);
const K742CHA = typeof location === 'undefined' || !/[?&]k742cha=0(&|$)/.test(location.search);
const ASHI_KOS = [0x7a4426, 0x9a8c6c, 0x5a3a24, 0x5c5e3a, 0x67625a, 0x8a6a34];
const ashiHouse = (h) => h.s < 0.22 ? 1 : h.h < 0.05 || h.h > 0.93 ? 0 : h.h < 0.13 ? 2 : h.h < 0.45 ? 3 : h.h < 0.75 ? 4 : 5;
export function k7AshiSpec(tint, L) {
  if (K1834 && L && L.k1834 && L.k1834.ashi) { const s = L.k1834.ashi; return { lac: s.lac, lace: s.lace, cloth: s.cloth, mode: s.mode || 1, haori: 0, mon: null, monCol: 0xe6dfcf, sam: 1, hada: s.hada }; }   // K1834・K1836：雑兵の本人（紺の粗末な胴・生成りの小袖）
  const t = tint || {}, tier = (L && L.tier) >= 1 ? 1 : 0;
  if (!K705_ASHI) return k705SamSpec(tint, L);
  const lace0 = new THREE.Color(t.lace ?? 0x5a4630), lh = lace0.getHSL({}), hv = ashiHouse(lh);
  // 縅・紐：家の色を一つ（暗すぎる糸は夜の光で消えるので明るさの下限）。組頭は侍の決め（紅・白・萌黄）
  const lace = tier ? k697SOdo(t).getHex() : lace0.setHSL(lh.h, Math.max(lh.s, 0.4), Math.min(Math.max(lh.l, 0.26), 0.42)).getHex();
  // 漆：御貸具足は黒漆（赤備えは朱のまま）。家ごとに少しだけ色合い（煤・焦げ茶・黒）
  const lc = new THREE.Color(t.lac ?? 0x24221f), ch = lc.getHSL({});
  const lac = ch.s > 0.45 && (ch.h < 0.05 || ch.h > 0.95) && ch.l > 0.03 ? lc.getHex() : [0x1a120e, 0x1c1914, 0x1e140c, 0x161612, 0x141210, 0x1a1410][hv];
  // 小袖・裁着袴：家の木綿（家の布の色を三割混ぜる）。組頭は茶の小紋の小袖（k697KosCol）
  const cc = tier ? k697KosCol(t, hv, 1) : t.cloth != null ? new THREE.Color(ASHI_KOS[hv]).lerp(new THREE.Color(t.cloth), 0.3) : new THREE.Color(ASHI_KOS[hv]);
  // K742 腕と太腿が素肌（12/04 クラウドし）：柿渋・茶の赤茶の木綿は、絵の明るさの掛け（最大1.7倍）で日焼けの肌と同じ赤茶になり、
  //   筒袖の腕と裁着袴の脚が裸に見えた（武田の足軽12人 docs/status/k742/kosode_hada_1204_mae_ato.jpg）。
  //   赤茶の色合い（h＜0.11）の小袖だけ、彩を 0.32・明るさを 0.17 までに沈め、使い込んだ焦げ茶の木綿へ（肌と分かれる）。全家の一つの小袖（ASHI_ONE）も同じ。?k742kos=0 で前
  const kos = (c) => { if (K742KOS) { const hs = c.getHSL({}); if (hs.h < 0.11 || hs.h > 0.95) c.setHSL(hs.h, Math.min(hs.s, 0.32), Math.min(hs.l, 0.17)); } return c.getHex(); };
  const cloth = tier ? cc.getHex() : kos(cc);
  // 12/04 kaito 1.11①「家ごとに足軽の具足の色と形が違う（緑・橙など）＝おかしい。全家で同じ一つに。見分けは旗・指物だけ」：
  //   足軽（組頭の外）は家の色合いで選ぶ縅（萌黄・橙）・小袖（萌黄鼠・柿渋・朽葉）・漆をやめ、全家で黒漆・焦げ茶の縅・焦げ茶の小袖と袴の一つに。赤備えの朱だけ残す。?ashione=0 で前
  const red = lac === lc.getHex();
  // K742（12/05 クラウドす）：全家の一つの小袖と袴（焦げ茶 0x5a3a24 を沈めた赤茶）が、昼の空の青い照り返しで赤紫の鼠になり、
  //   筒袖と腿が紫茶のタイツに見えた（図鑑の一人ずつ 槍・鉄砲・弓 の腿 (78,64,63)）。色合いを赤茶から黄みの茶（煤竹・団栗に近い木綿）へ寄せ、
  //   空の青が足されても紫へ寄らないようにする。明るさは同じ。?k742cha=0 で前
  if (ASHI_ONE && !tier && !red) return { lac: 0x1a120e, lace: ONE_LACE, cloth: K742CHA ? 0x3c311d : kos(new THREE.Color(ASHI_KOS[2])), mode: 1, haori: 0, mon: null, monCol: 0xe6dfcf, sam: 1 };
  return { lac, lace, cloth, mode: 1, haori: 0, mon: null, monCol: 0xe6dfcf, sam: 1 };   // sam：新しい形（kacchu2）を着る印
}
export function k705Material(sp) {
  const key = [sp.lac, sp.lace, sp.cloth, sp.mode, sp.haori, sp.mon, sp.monCol, sp.sam ? 's' : '', sp.nama ? 'n' : '', sp.sode ? 'e' : ''].join('|');
  let m = MATS.get(key);
  if (m) return m;
  m = K705.baseMat.clone();
  m.side = THREE.DoubleSide;
  // 漆の明るさ：黒漆は暗いまま、朱・金・銀の漆は元の明るさへ（升の印は暗い漆 l≈0.022）
  const cell = sp.haori && sp.mon ? monCell(sp.mon) : -1;
  const U = { uLac: { value: lin(sp.lac) }, uLace: { value: lin(sp.lace) }, uCloth: { value: lin(sp.cloth) }, uMode: { value: sp.mode },
    uHaori: { value: lin(sp.haori || 0x3a3028) }, uMonCol: { value: lin(sp.monCol) }, uMon: { value: MONC.tex },
    uMonCell: { value: new THREE.Vector3(cell >= 0 ? cell % 8 : 0, cell >= 0 ? Math.floor(cell / 8) : 0, cell >= 0 ? 1 : 0) }, uSam: { value: sp.sam ? 1 : 0 }, uNama: { value: sp.nama ? 1 : 0 } };
  m.userData.k705U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, K705_SWAY);
    // K739 裾の揺れ：陣羽織の腰より下を、外へ少し開き・前後左右にゆっくり揺らす（風と足の運び。裾ほど大きく、袖ぐりより上は動かない）
    if (sp.haori && !K705.suso && K705_SWAY.uJy.value.y > K705_SWAY.uJy.value.x) sh.vertexShader = 'uniform float uJt; uniform vec2 uJy;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      if (vMapUv.x > 1.0) {
        float jw = clamp((uJy.y - transformed.y) / (uJy.y - uJy.x), 0.0, 1.0); jw *= jw;
        float ph = modelMatrix[3].x * 0.73 + modelMatrix[3].z * 0.41;
        vec2 rd = transformed.xz; float rl = length(rd); rd = rl > 1e-4 ? rd / rl : vec2(0.0);
        float fl = 0.012 + 0.010 * sin(uJt * 1.9 + ph + transformed.y * 6.0);
        vec2 sw = vec2(sin(uJt * 1.3 + ph), cos(uJt * 1.05 + ph * 1.3)) * 0.022 + vec2(sin(uJt * 3.1 + ph + rl * 9.0)) * 0.006;
        transformed.xz += jw * (rd * fl + sw);
        transformed.y += jw * 0.006 * sin(uJt * 2.3 + ph + atan(rd.y, rd.x) * 3.0);
      }`);
    // K744 侍・武将（12/1）：立ち姿（bind）の座標 vK7 で足を描く（足軽の k6Foot と同じ量った座標＝同じ体）。前は足が袴の布の一色で、毛の生えた獣の足・黒い靴に見え、足首は肌のままだった
    sh.vertexShader = 'varying vec3 vK7;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_SKINNING
        vK7 = (bindMatrix * vec4(position, 1.0)).xyz;
      #else
        vK7 = vec3(0.0, 9.0, 0.0);
      #endif`);
    sh.fragmentShader = 'uniform vec3 uLac, uLace, uCloth, uHaori, uMonCol, uMonCell; uniform float uMode, uSam' + (K1527M ? ', uNama' : '') + '; uniform sampler2D uMon;\nvarying vec3 vK7;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      ${K1527M ? 'if (uNama < 0.5 || vMapUv.x > 1.0) ' : ''}{
        vec2 tq = vMapUv * 4.0; vec2 ti = floor(tq);
        vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        if (vMapUv.x > 1.0) {
          // 陣羽織（u が 1〜2 は背・2〜3 は前と肩）：直垂の升の織り目の明るさのまま武将の羽織の色へ。背の真ん中（肩甲骨の間）に紋
          diffuseColor.rgb = uHaori * (0.55 + 0.45 * l / 0.13);
          if (vMapUv.x < 2.0 && uMonCell.z > 0.5) {
            vec2 tf = fract(tq); vec2 p = vec2((tf.x - 0.5) / 0.171, ((1.0 - tf.y) - 0.64) / 0.105);
            if (abs(p.x) < 1.0 && abs(p.y) < 1.0) {
              float mk = 1.0 - texture2D(uMon, (uMonCell.xy + 0.5 + p * 0.5 * 0.86) / 8.0).g;
              diffuseColor.rgb = mix(diffuseColor.rgb, uMonCol, smoothstep(0.35, 0.65, mk));
            }
          }
          ti = vec2(-1.0);
        }
        bool lam = ti.y == 2.0 && (ti.x == 0.0 || ti.x == 1.0) || ti.y == 3.0 && ti.x == 0.0;   // 胴・草摺・袖
        if (${K744S ? 'true' : 'false'} && ti.x == 2.0 && ti.y == 0.0) diffuseColor.rgb *= vec3(0.74, 0.6, 0.47);   // K744（12/2）：手の肌も顔と同じ日に焼けた色（白い手が浮いて見えた）
        if (${K744S ? 'true' : 'false'} && vK7.y < 0.2 && vMapUv.x <= 1.0) {
          // 足袋に草鞋：藁の底の縁と踵の返し・足首の二筋の緒・甲を渡る緒。足袋は武将は直垂の色を沈めた色、名の無い侍は燻革の茶
          float Y = vK7.y, z = vK7.z;
          bool straw = Y < 0.024 || z > 0.085 && Y < 0.06;
          bool cord = Y > 0.088 && Y < 0.1 || Y > 0.03 && z > -0.07 && z < -0.056;   // 細い緒を足首に一筋・甲に一筋（太い帯を何本も巻くと縞の靴下に見えた）
          // 12/16 kaito「青い靴」：武将の足袋が直垂の色（青・緑）を拾い、青い靴に見えた。武将も燻革の足袋（侍より少し濃い）に藁の草鞋
          vec3 tabi = uSam > 0.5 ? vec3(0.125, 0.085, 0.055) : vec3(0.085, 0.06, 0.04);
          if (straw) diffuseColor.rgb = vec3(0.46, 0.36, 0.18) * (0.82 + 0.18 * sin(z * 520.0 + sin(vK7.x * 300.0) * 1.5));
          else if (cord) diffuseColor.rgb = vec3(0.33, 0.25, 0.12) * (0.85 + 0.15 * sin((Y + z) * 900.0));
          else diffuseColor.rgb = tabi * (0.85 + 0.3 * smoothstep(0.0, 0.12, Y));
        }
        else if (uSam > 0.5 && ${K744S ? 'true' : 'false'} && ti.x == 2.0 && ti.y == 1.0 && vK7.y > 1.34 && abs(vK7.x) < 0.215) {
          // K744 侍（12/2）首元：胴の上の縁から首までの小袖（毛羽立って見えた）を、喉輪の漆の板三段と肩上に。板の頭は漆・下は縅の糸、肩上に高紐の一筋
          float ny = (1.66 - vK7.y) / 0.045, nf = fract(ny), ax = abs(vK7.x);
          bool nod = ax < 0.115 && vK7.y > 1.47;
          vec3 pl = (uLac + vec3(0.03)) * (0.8 + 0.5 * (1.0 - nf));
          vec3 col = nod ? mix(pl, uLace * 1.3 + vec3(0.02), step(0.8, nf) * step(abs(fract(vK7.x * 46.0) - 0.5), 0.22)) : pl * (0.85 + 0.15 * step(0.5, fract(vK7.y * 30.0)));
          if (!nod && ax > 0.085 && ax < 0.1) col = vec3(0.42, 0.36, 0.26);   // 高紐
          diffuseColor.rgb = col;
        }
        else if (${K744S ? 'true' : 'false'} && ti.y < 2.0 && (ti.x < 2.0 || ti.x == 2.0 && ti.y == 0.0) && vK7.y > 1.3 && vK7.y < 1.695 && abs(vK7.x) < 0.2 && vMapUv.x <= 1.0) {
          // K744（12/2）首：具足の上に素肌の首と肩が出ていた。首の付け根から上へ、小袖の襟と白い襦袢の襟の一筋（形は増やさない）
          diffuseColor.rgb = vK7.y > 1.67 ? (${K744ERI ? 'true' : 'false'} ? (vK7.y > 1.682 ? vec3(0.17, 0.158, 0.13) : uCloth * 0.55) : vec3(0.5, 0.47, 0.4)) : uCloth * 0.8 * (0.9 + 0.1 * sin(vK7.y * 500.0));   // K744（12/3 クラウドさ）：襦袢の襟が首の回りの白く光る太い輪に見えた→上の一筋だけを生成りの沈んだ色に、下は小袖の襟（?k744eri=0 で前）
        }
        else if (ti.x == 2.0 && ti.y == 1.0) diffuseColor.rgb = uCloth * (uSam > 0.5 ? clamp(l / 0.13, 0.85, 1.2) : l / 0.13);                  // 直垂（侍の小袖は織り目の濃淡を抑える＝毛皮に見えた）
        else if (ti.x == 3.0 && ti.y == 1.0) diffuseColor.rgb = uCloth * 0.5 * (uSam > 0.5 ? clamp(l / 0.042, 0.85, 1.2) : l / 0.042);      // 袴・足袋
        else if (lam || ti.x == 3.0 && ti.y == 3.0 || ti.x == 3.0 && ti.y == 2.0) {
          bool lace = c.b > c.r * 1.6;
          bool pair = lace && c.g > c.r * 1.75;                                                   // 素懸の対の糸
          bool isDo = ti.x == 0.0 && ti.y == 2.0;
          bool drop = lam && (uMode > 1.5 && isDo || uMode > 0.5 && !pair);
          // K744 侍（12/2 四）：素懸でも糸の升が板を覆い、全身が色の横縞に見えた。糸は細い縦の筋（升の横 1/90 ごとに二割）だけ残し、あとは黒漆の板
          if (uSam > 0.5 && lam && fract(vMapUv.x * 90.0) > 0.2) drop = true;
          if (uSam > 0.5 && !lam) drop = true;   // 籠手・佩楯の糸の升も漆の板に（腕が縅の色の一色に見えた）                       // 糸を外して漆の板を見せる
          ${sp.sode ? `if (lam && !(uMode > 1.5 && isDo)) {   // K1863 大名の本人：糸か漆かを二つに切ると、絵の一画素ごとに金と黒が千切れた。境を混ぜる
            float wl = smoothstep(1.3, 1.9, c.b / max(c.r, 1e-4)), wp = smoothstep(1.45, 2.05, c.g / max(c.r, 1e-4));
            vec3 ito = (uLace * 1.45 + vec3(0.025)) * (l / 0.12), ura = (uLac + vec3(0.02)) * (0.7 + 0.5 * l / 0.12), ita = l < 0.07 ? (uLac + vec3(0.02)) * (l / 0.022) : c;
            diffuseColor.rgb = mix(ita, mix(ura, ito, wp), wl); } else ` : ''}if (lace && !drop) diffuseColor.rgb = (uLace * 1.45 + vec3(0.025)) * (l / 0.12);   // 縅の糸は漆より明るく（暗い戦でも糸の色が読めるように）
          else if (uMode > 2.5 && isDo) diffuseColor.rgb = (uLac + vec3(0.02)) * (0.92 + 0.08 * l / 0.12);   // 仏胴・南蛮胴・五枚胴：筋の無い一枚の板（照りは漆の艶で出す）
          else if (lace && drop) diffuseColor.rgb = (uLac + vec3(0.02)) * (0.7 + 0.5 * l / 0.12);   // 糸を外した所は漆の小札（筋は残す）
          else if (!lam && c.b > c.r * 1.3) diffuseColor.rgb = uCloth * 0.5 * (uSam > 0.5 ? clamp(l / 0.042, 0.75, 1.3) : l / 0.042);       // 籠手・佩楯の家地
          else if (l < 0.07) diffuseColor.rgb = (uLac + vec3(0.02)) * (l / 0.022);   // 黒漆でも板の照りと筋が見えるよう少し持ち上げる
        }
      }`);
  };
  m.customProgramCacheKey = () => (sp.haori ? 'k705j4' : 'k7054') + (sp.sode ? 'e' : '');
  MATS.set(key, m);
  return m;
}
// 名のある武将（本人の外）をこの形にするか
const B3MUMEI = typeof location === 'undefined' || !/[?&]b3mumei=0/.test(location.search);
// K1345（12/23 kaito「コードで組んだ体は二度と見たくない」）：南蛮具足とマントの信長（nanban.js がコードで組んだ胴）も、名のある武将の当世具足（K697 の体・K705）へ。?k1345nb=0 で前
const K1345NB = typeof location === 'undefined' || !/[?&]k1345nb=0/.test(location.search);
export function k705Want(u, L) {
  if (!K705_ON.on || !K697_ON.on || !K705.ready || !K697.ready || !u || u.isPlayer || u.mounted && !K705_ON.kiba || u.bakeRig) return false;
  if (k697Tokichi(u) && L && !L.kosode && !L.sohei && !L.nanban) return false;   // 12/23：1570 より前の藤吉郎は足軽の体（k697_body.js k697Tokichi）
  // K453（kaito「小姓・武将の着物がおかしい」）：本能寺の前夜・寝込みの着物（look.honnoCloth）の人には、下の手本の具足を着せない
  //   （12/23 に名のある将が「小袖でも具足」の組に入り、茶会の信長が甲冑と兜のまま座っていた）。?try=1 で入・?k453=0 で前
  if (L?.honnoCloth && !(globalThis.__k71off ? globalThis.__k71off('k453') : true)) return false;
  // 12/22 K1304：手本どおりの具足を形に持つ関ヶ原の人（大谷の小袖・頭巾の見た目）も、小袖の体でなくその具足を着る
  if (L && !L.hero && !L.hero9 && K697_B3OWN.has(u.name) && typeof L.face === 'string' && L.face.startsWith('g:')) return true;
  if (!L || L.hero || L.hero9 || L.sohei || L.kosode || L.nanban && !K1345NB) return false;
  //   名の無い侍大将は戦の型の具足（kacchu.generic：家の漆・威・胴）のまま
  if (u.type === 'busho' && typeof L.face !== 'string') return K705_ON.gen;
  if (L.kacchu?.generic) return false;
  // K697 手順5 の残り（11/27）：名の無い侍大将（u.type busho・顔は十二の型＝戸次川の「大友の侍大将」・本陣の床几の将）も同じ体に当世具足。
  //   色は家の漆と威（units.js の look の armor・lace）、胴は look の doStyle。陣羽織は着ない。?k705g=0 で前の人形
  if (typeof L.face !== 'string' || !L.face.startsWith('g:')) return false;
  // K1345（12/23）：名はあるが手本の具足（namedKacchu）を持たない侍大将（仙石堀の大谷左大仁）も、名の無い侍大将と同じ戦の型の具足で K697 の体に。?k1345nb=0 で前
  return !!namedKacchu(L) || K1345NB && u.type === 'busho' && K705_ON.gen;
}
// 12/15 20 UTC クラウドせ（重さ・森部 開戦0秒 busho3d_own|fire-fill 43〜74ms）：武将ごとの Rodin の具足（busho3d.js loadOwn）は着せた後に裏で読まれ、
//   読めたコマで材質を替えて、その描き方（busho3d_own…）をそのコマで組んでいた。替える前に同じ骨・同じ材質の写しで裏で組み（compileBattleSlice）、
//   出来てから替える（それまでは共通の kacchu4 のまま）。?k1215ow=0 で前
// 12/27 クラウド F73（?f73kage=1・既定は切）：名のある将の骨入りの体（k705・具足）は三角の四割余り（e09 で画面 32.8 万・影 12.5 万／3 コマ）。
//   影を描く時（正射のカメラ）だけ、同じ骨・同じ頂点で面の並びだけ減らした形（mopt_lod.js moptLite・誤差 1.2cm＝中の段と同じ控えを使う）を使う。画面の形はそのまま。
//   K1377（?try=1 の裏）は画面の形も軽くするので、影だけの旗を別に立てる。?f73kage_err=<m> で誤差を替える
const F73KAGE = typeof location !== 'undefined' && /[?&]f73kage=1(&|$)/.test(location.search);
const F73KAGE_ERR = typeof location !== 'undefined' && +(/[?&]f73kage_err=([\d.]+)/.exec(location.search) || [])[1] || 0.012;
//   three r160 は影を描く時に onBeforeRender を呼ばず、形も影の前に拾うので、影の描き込み（shadowMap.render）の前に体の形を軽い形へ替え、後で戻す。
//   画面の並び（projectObject）は影の前に作られているので、画面に描く形は元のまま。軽い形の囲み（球・箱）は元の形の物を写す（頂点は同じ＝読み戻さない）
const F73KG = new Set(), F73KAGE_ST = { sw: 0, same: 0, tri0: 0, tri1: 0, reg: 0, hook: 0, calls: 0, lv: [0, 0, 0], lvTri: [0, 0, 0], lvD: [0, 0, 0] };
if (F73KAGE && typeof window !== 'undefined') globalThis.__f73kageSt = F73KAGE_ST;   // 道具の数え（替えた数・替えなかった数・替えた形の三角の前後）
function f73KageHook(r) {
  const SM = r && r.shadowMap; if (!SM || SM.__f73kage) return; SM.__f73kage = true;
  const R0 = SM.render, swapped = []; F73KAGE_ST.hook++;
  SM.render = function (...args) {
    F73KAGE_ST.calls++;
    for (const w of F73KG) { const a = w.deref(); if (!a) { F73KG.delete(w); continue; } if (!a.parent || !a.visible || !a.castShadow) continue;
      const g = a.geometry, lg = moptLite(g, F73KAGE_ERR), D = F73KAGE_ST; if (!lg || lg === g) { D.same++; continue; } D.sw++; D.tri0 += (g.index ? g.index.count : 0) / 3; D.tri1 += (lg.index ? lg.index.count : 0) / 3;
      if (!lg.boundingSphere && g.boundingSphere) lg.boundingSphere = g.boundingSphere.clone();
      if (!lg.boundingBox && g.boundingBox) lg.boundingBox = g.boundingBox.clone();
      a.geometry = lg; swapped.push(a, g); }
    try { return R0.apply(this, args); } finally { for (let i = 0; i < swapped.length; i += 2) if (swapped[i].geometry !== swapped[i + 1]) swapped[i].geometry = swapped[i + 1]; swapped.length = 0; }
  };
}
const K1215OW = typeof location === 'undefined' || !/[?&]k1215ow=0(&|$)/.test(location.search);
const K1217OWT = typeof location === 'undefined' || !/[?&]k1217owt=0(&|$)/.test(location.search);
const K1217OWF = typeof location === 'undefined' || !/[?&]k1217owf=0(&|$)/.test(location.search);
// 12/27 クラウド F73（?f73oke=1・既定は切）：自前の具足の描き方は裏で組むが、その 2048 の色・法線の絵は着替えた後の最初の描きで GPU へ送られ、
//   一コマ 0.8〜1.6 秒止まっていた（桶狭間 Android 開戦・戦の途中で出る将も同じ）。組んだ後、着替える前に絵を一コマに一枚ずつ送る（着替えが数コマ遅れるだけ・着替えた後の画素は同じ）
const F73OKE = typeof location !== 'undefined' && /[?&]f73oke=1(&|$)/.test(location.search);
let f73Q = Promise.resolve();   // 何人も同時に着替える時も、絵は全員で一コマに一枚ずつ（並べると一コマに何枚も送って止まる）
function f73OkeUp(r, m) { return (f73Q = f73Q.then(() => f73OkeUp1(r, m), () => f73OkeUp1(r, m))); }
async function f73OkeUp1(r, m) {
  if (!r || !m || typeof r.initTexture !== 'function') return;
  for (const k of ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
    const v = m[k]; if (!v || !v.isTexture || !v.image || !v.image.width || r.properties.get(v).__webglTexture) continue;
    await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));
    try { r.initTexture(v); } catch (e) { /* 送れなければ最初の描きで送る（前の通り） */ }
  }
}
function ownWarm(o, r, s, cam, a) {
  if (o.warm) return true;
  if (o.warmP) return false;
  if (!r || !s || !cam || !s.isScene) return true;
  // 12/17 10 UTC クラウドわ（重さ・全戦共通・三木 miki 15秒 busho3d_ownc|fire-fill 40ms〔谷大膳・蜂須賀〕）：火の照りのある戦では、照り無しで裏で組んだ後に
  //   場の見回り（world_fire.js updateFireMaterials）が照りを足して鍵が替わり、戦の中でもう一度組んでいた。裏で組む前に照りを足す（支度の fk と同じ）。?k1217owf=0 で前
  if (K1217OWF) { try { globalThis.__game?.battle?.world?.prepareFireMaterial?.({ material: o.mat }); } catch (e) { /* 照り無しのまま */ } }
  const w = new THREE.SkinnedMesh(o.lod[0], o.mat);
  w.skeleton = a.skeleton; w.bindMode = a.bindMode; w.bindMatrix.copy(a.bindMatrix); w.bindMatrixInverse.copy(a.bindMatrixInverse);
  w.castShadow = a.castShadow; w.receiveShadow = a.receiveShadow; w.frustumCulled = false;
  const g = new THREE.Group(); g.add(w);
  const t0 = performance.now(), done = () => { o.warm = true; o.warmP = null; };
  // 描いている最中に組むと three の描きの状態が消える（renderer.compile は終わりに currentRenderState を空にする）。描き終えた後に組む
  // 12/17 17 UTC クラウドわ（重さ・全戦共通・三方ヶ原 13.4秒 busho3d_own(c) 233ms〔本多忠真・鳥居・大久保・家康〕）：待ちの三秒を頼んだ時から数えていたので、
  //   頁が重く setTimeout が三秒より遅れると、組まずに「済」として材質を替え、描くコマで組んでいた。三秒は組み始めから数える（必ず組みを頼む）。?k1217owt=0 で前
  o.warmP = new Promise((res) => setTimeout(res, 0)).then(() => { const t1 = K1217OWT ? performance.now() : t0; return compileBattleSlice(r, g, cam, s, () => performance.now() - t1 < 3000, 2500); }).then(() => F73OKE && f73OkeUp(r, o.mat)).then(done, done);
  return false;
}
// 武将の3D（12/05・busho3d.js）：AI の写真の具足（兜を外し武将の色へ塗り替え）と、K705 の頭・顔・陣羽織を同じ骨で二枚に着せる。
//   h.parts.k705 は頭と陣羽織の形（顔の升・兜の付け所・影の段はこれで今のまま動く）、h.parts.k705b3 は具足の形（段は k705 の onBeforeRender が揃える）
// 12/16 夜 kaito「腰を落として前かがみ」：K697 の待ち（Idle）は膝を 135° に曲げた構え（測り：腰 0.81m・頭 1.38m）。具足の武将は
//   その動きの脚と背を休みの形（立ち姿）へ寄せた待ちで、背を伸ばして立たせる（膝 八割五分・腿と足首と背 七割・腰の高さ 八割五分）。?b3tachi=0 で前
// 12/17 メイン「手本の具足には陣羽織が無い・具足そのものの色を見せる」：具足の武将（dressB3）は全員陣羽織を着ない。?b3jb=1 で前
const B3NOJB = typeof location === 'undefined' || !/[?&]b3jb=1/.test(location.search);
const B3KUBI = typeof location !== 'undefined' && /[?&]b3kubi=1(&|$)/.test(location.search);   // 12/17 帳を通るまで既定は切る（kaito「既定をいきなり変えない」・?b3kubi=1 で入れる）
const B3TACHI = typeof location !== 'undefined' && /[?&]b3tachi=1(&|$)/.test(location.search);   // 12/17 帳を通るまで既定は切る（kaito「既定をいきなり変えない」・?b3tachi=1 で入れる）
const TACHI = new WeakMap(), TACHID = new WeakSet();
const TK_IDLE = { Leg: 0.85, UpLeg: 0.7, Foot: 0.7, Spine: 0.7, Hips: 0.85 }, TK_WALK = { Spine: 0.5, Hips: 0.35 };   // 歩き・駆けは脚の振りを残し、背の前傾と腰の落ちだけ戻す（12/16 夜 メイン「歩く時の腰の落とし」）
function tachiIdle(src, K = TK_IDLE) {
  if (TACHID.has(src)) return src;
  let c = TACHI.get(src); if (c) return c;
  c = src.clone(); c.name = src.name + '_tachi';
  const q = new THREE.Quaternion(), R = { Leg: new THREE.Quaternion(), UpLeg: new THREE.Quaternion(1, 0, 0, 0), Foot: new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), Spine: new THREE.Quaternion() };
  const hz = K697.T?.Hips ? K697.T.Hips.z / K697.f : null;
  for (const t of c.tracks) {
    const m = /(?:mixamorig:?)?(Left|Right)?(Leg|UpLeg|Foot|Spine\d?|Hips)\.(quaternion|position)$/.exec(t.name); if (!m) continue;
    const b = m[2].replace(/\d$/, ''), V = t.values;
    if (m[3] === 'quaternion' && R[b]) { const k = K[b] || 0; if (!k) continue; for (let i = 0; i < V.length; i += 4) { q.fromArray(V, i); q.slerp(R[b], k); q.toArray(V, i); } }
    else if (m[3] === 'position' && b === 'Hips' && hz && K.Hips) for (let i = 2; i < V.length; i += 3) V[i] += (hz - V[i]) * K.Hips;
  }
  TACHI.set(src, c); TACHID.add(c); return c;
}
export function b3Tachi(h, mixer, act) {   // humans_runtime.js が動きの組を作った後に呼ぶ（具足の武将だけ）
  // 12/27 兵の挙動の根（motion1227.js・紙 motion_root_1227.md）：?motion1227=1 の時は K697 の体の徒歩の兵の全員の土台を立ち姿へ寄せる（録りは WeakMap で一つを皆で使う）
  const b3 = B3TACHI && !!h.parts?.k705b3, all = tachiAll(h);
  if (!b3 && !all || !mixer || !act?.idle) return;
  if (b3) h.b3Tachi = true;
  const o = act.idle, w = o.getEffectiveWeight(), n = mixer.clipAction(tachiIdle(o.getClip(), b3 ? TK_IDLE : POSTURE.idle));
  if (n !== o) { if (b3) o.stop(); else { o.setEffectiveWeight(0); act.idle0 = o; }   // 全員の時は元の待ちも残す（膝つき・座りの間だけ使う＝motion1227.js lowPosture）
    n.play(); n.time = o.time; n.setEffectiveWeight(w); n.timeScale = o.timeScale; act.idle = n; }
  for (const k of ['walk', 'run']) { const a = act[k]; if (!a) continue; const w2 = a.getEffectiveWeight(), b = mixer.clipAction(tachiIdle(a.getClip(), b3 ? TK_WALK : POSTURE.walk)); if (b !== a) { a.stop(); b.play(); b.time = a.time; b.setEffectiveWeight(w2); b.timeScale = a.timeScale; act[k] = b; if (!b3 && M1227KEI) mixer.uncacheAction(a.getClip(), a.getRoot()); } }
}
// 12/30 Kaito 係（K1226e・f・r の動きの束を軽く・?m1227kei=0 で前）：全員の立ち姿の時、差し替えた元の歩き・走りの動きを mixer から外す（関ヶ原で兵一人の動き 3.45→6.32 に倍になっていた分）。
//   元の待ち（act.idle0）は膝つき・座りの間だけ要るので残し、使わない間は humans_animate.js で止める（重み 0 のまま回さない）
function dressB3(h, L, bones, nmo = null) {   // nmo：武将表に無い人の具足の名（K754 名の無い武将＝'名無し'）
  const nmJ = nmo || L.b3nm || L.face.slice(2), B = h.bones, sp = k705Spec(B3NOJB && !B3_HAORI.has(B3_ARMOR[b3Key(nmJ)]) ? { ...L, noHaori: true } : L), nm0 = nmJ, EXT = B3_MEN.has(B3_ARMOR[b3Key(nm0)]) && !b3Kao(B3_ARMOR[b3Key(nm0)]) ? B3.extF : B3_MASK.has(b3Key(nm0)) ? (sp.haori ? B3.extJ : B3.extE) : sp.haori ? B3.extH : (B3_K1527.has(B3_ARMOR[b3Key(nm0)]) || B3_MEN.has(B3_ARMOR[b3Key(nm0)]) && !B3_KAO.has(B3_ARMOR[b3Key(nm0)])) && B3.extNK?.length ? B3.extNK : B3.extN;   // 12/24 K1428 重さ：面頬を外した形の人は、中と遠の段で頭と首の見える所だけ（busho3d.js extNK。?b3kk=0 で前）。形を触っていない池田（B3_KAO）は前のまま   /* 12/17 夜：kacchu4 の面頬の型（B3_MEN）は K705 の顔を出さない */   // 12/16：面頬まで形の中の人（B3_MASK）は体の顔を重ねない（顔が面頬の前へ出て斑になった）
  if (B3_ARMOR[b3Key(nm0)] && B3_CREST[nm0] && !L.kbCrest && Object.isExtensible(L)) L.kbCrest = B3_CREST[nm0];   // 12/08：年で具足を外した人（秀吉の若い頃）は前立も付けない   // 12/06 Rodin の具足の人は前立も細い形に（busho3d.js B3_CREST）
  // 12/14：表に無い名のある武将は、家の主の具足を借りる（busho3d.js b3IeKata・鍵は '家|名'。兜はその人の兜・色はその人の漆と縅）
  const ieK = !nmo && b3IeKata(b3Key(nm0), h.u), nm3 = ieK ? '家|' + nm0 : b3Key(nm0), own = B3.own.get(nm3); let ALOD = own && own.lod ? own.lod : B3.lod, ownOn = !!(own && own.lod);   // 受け口：武将ごとの Rodin の具足（busho3d.js B3_ARMOR）
  // 12/25 K1428：顔の手当ての印（形の asset.extras.kao・tools/b3_kao.py）が無い面頬の型＝ほかの枝が作って b3_hito.py --pack を掛けていない形は、面頬の面が残っているので前のまま（体の頭と首を重ねない＝頭が面頬を突き抜けない）。印のある形（今の全部）は変わらない
  const KA0 = B3_ARMOR[b3Key(nm0)], MENK = B3_MEN.has(KA0) && !B3_KAO.has(KA0) && b3Kao(KA0), EXT0 = MENK ? B3.extF : EXT; let noK = MENK && ownOn && own.kao === false;
  if (!ownOn) b3WantOwn(nm3, ieK, ieK ? b3IeCol(sp.lac, sp.lace) : null);   // 12/06：その武将が出た時に初めて読む（読めたら下の onBeforeRender で着替える）
  const a = new THREE.SkinnedMesh(ALOD[0], own && own.lod ? own.mat : b3Material(sp)), m = new THREE.SkinnedMesh(EXT[0], k705Material(sp));
  const sk = susoSkeleton(bones, m, true);   // K739：裾の骨（陣羽織の揺れ）・12/16 夜：拳の指
  if (B3FIST && !B.gripOff) { const GQ = typeof location !== 'undefined' && /[?&]b3grip=([-\d.]+),([-\d.]+)/.exec(location.search); B.gripOff = GQ ? { f: +GQ[1], n: +GQ[2] } : T2TE ? { f: 0.07, n: 0.04 } : { f: 0.35, n: -0.55 }; if (T2TE) tePalm(B); }   // 握りの輪に柄を通す（humans_grip.js gripHand・測り：指の輪の中心と柄の芯 7.6cm→0.7cm）
  a.name = 'k705b3'; m.name = 'k705';
  for (const x of [a, m]) {
    x.bind(sk, K705.bind); x.castShadow = true; x.receiveShadow = true; x.frustumCulled = true; x.boundingSphere = K705.sphere;
    x.userData.k697 = true; x.userData.k705 = true; h.model.add(x);
  }
  a.userData.b3 = true; m.userData.b3 = true; a.userData.b3own = nm3;   // 12/15 クラウドわ：支度が武将ごとの具足の描き方を先に組む鍵（battle_programs.js）
  const T = [];
  // 12/16 夜 kaito「頭が体に対して小さく、首が無い」：具足の武将は首の骨の長さを三割長く（喉輪から顎を出す）・頭（顔と兜）を一割大きく（?b3kubi=0 で前）
  for (const n in K697.T) { const b = B[n]; if (b && n !== 'Hips') { const v = B3KUBI && n === 'Head' ? K697.T[n].clone().multiplyScalar(1.3) : K697.T[n]; b.position.copy(v); b.updateMatrix(); T.push(b, v); } }
  h.k697T = T; h.k697F = K697.f;
  if (B.Hips) { B.Hips.position.multiplyScalar(K697.f); B.Hips.updateMatrix(); }
  h.body.visible = false;
  h.parts.k705 = m; h.parts.k705b3 = a;
  if (!nmo && !B3_NOMON.has(B3_ARMOR[b3Key(nm0)])) b3Mon(h, sk, K705.bind, L.mon || namedKacchu(L)?.mon);   // ④ 胴の正面の家紋
  h.root.userData.k697 = true; h.root.userData.k705 = true;
  if (F73KAGE) { F73KG.add(new WeakRef(a)); F73KG.add(new WeakRef(m)); F73KAGE_ST.reg += 2; }   // 12/27 F73 ?f73kage：影だけ軽い形
  m.onBeforeRender = (r, s, cam) => {
    // 12/27 F78（?f78kb=2・既定切）：群れの動きの将は driveHuman を通らずに骨が動き、画面の外の印の間は兜の受け（sock:Head）が前の所に残る
    //   （布施の長尾景虎で受けと骨の差 1.6m・844 で兜が頭の後ろに出た）。顔の皮を描く前に受けを骨へ合わせる（兜はこのコマか次のコマで頭に戻る）
    if (globalThis.__f78kbV && globalThis.__f78kbV.value === 2) refreshSocks(h);
    if (F73KAGE && r && r.shadowMap && !r.shadowMap.__f73kage) f73KageHook(r);
    if (sp.haori) K705_SWAY.uJt.value = performance.now() * 0.001;
    const e = m.matrixWorld.elements;
    let lv;
    if (cam.isOrthographicCamera) lv = h.k697D2 > K697_LOD[1] * K697_LOD[1] ? 2 : 1;
    else {
      const c = cam.matrixWorld.elements;
      const d2 = (e[12] - c[12]) ** 2 + (e[13] - c[13]) ** 2 + (e[14] - c[14]) ** 2; h.k697D2 = d2;
      lv = d2 < K697_LOD[0] * K697_LOD[0] ? 0 : d2 < K697_LOD[1] * K697_LOD[1] ? 1 : 2;
    }
    if (!ownOn) { const o = B3.own.get(nm3); if (o && o.lod && (!K1215OW || ownWarm(o, r, s, cam, a))) { ALOD = o.lod; a.material = o.mat; ownOn = true; noK = MENK && o.kao === false; } }
    if (ownOn && B3_HELM.has(nm3)) for (const k of ['kabuto', 'menpo']) if (h.parts[k]?.visible) h.parts[k].visible = false;   // K754：兜まで形の中の具足（柴田）はコードの兜を隠す
    const i = Math.min(lv, EXT.length - 1), j = Math.min(lv, ALOD.length - 1);
    const E = m.userData.k1713 ? (ownOn && B3_TEKKO.has(B3_ARMOR[nm3]) ? B3.extT : B3.extF) /* K1713：語りと札で、その人の頭（k1713_kao.js）を掛けた時は手と足だけ */ : ownOn && B3_TEKKO.has(B3_ARMOR[nm3]) ? (sp.haori && B3_HAORI.has(B3_ARMOR[nm3]) ? B3.extTJ : !noK && b3Kao(B3_ARMOR[nm3]) && B3.extTN?.length ? (B3_MEN.has(B3_ARMOR[nm3]) && !B3_KAO.has(B3_ARMOR[nm3]) && B3.extTNK?.length ? B3.extTNK : B3.extTN) : B3.extT) : noK ? EXT0 : EXT;   // 黒い籠手は形の方にある   // 12/24 K1428：面頬の面を外した形（tools/b3_kao.py）の人は頭と首を重ねて顔を出す（b3Kao。籠手のある人は足と頭・首＝extTN、ほかは EXT が頭つき）
    const T = k1377bOn(), sh = cam.isOrthographicCamera, lite = (g) => !T ? g : sh ? moptAt(g, 0.012) : moptTier(g, h.k697D2);   // K1377（?k1377b）
    const gE = lite(E[i]), gA = lite(ALOD[j]);
    if (m.geometry !== gE) m.geometry = gE;
    if (m.userData.k1713g) { if (ownOn) a.geometry = m.userData.k1713g; }   // K1713：会話と札だけ、面頬の切れ端を外した並び
    else if (a.geometry !== gA) a.geometry = gA;
    if (F73KAGE && !sh) { const S = F73KAGE_ST, tc = (g) => (g && g.index ? g.index.count / 3 : 0); S.lv[lv]++; S.lvTri[lv] += tc(gE) + tc(gA); S.lvD[lv] += Math.sqrt(h.k697D2 || 0); }   // 道具の数え：画面の段ごとの描いた数・三角・距離の計
  };
  K705.n++; B3.n++;
  return m;
}
// 12/13 クラウドか（重さ・全戦共通）：中の段の meshopt の軽い形（上の dressK705 の 12/11 改修01）は、その形の武将を初めて着せたコマで作り 18〜22ms 止まっていた
//   （樫井 35〜55秒・humans_runtime buildHuman→dressK705→moptLite）。読み込みの間に、着せうる段の組（K705・K4・K2 の武将）の分を先に作る（形は同じ）。?k1213mw=0 で前
const K1213MW = typeof location === 'undefined' || !/[?&]k1213mw=0(&|$)/.test(location.search);
// 12/25 K1506①（重さ・全戦共通）：battle.js から組み立ての間に呼ぶ上の作り置きは、具足の形（K705・K2）がまだ読めていない時に回って何も作らず、
//   しかも武将の形だけだった。足軽・雑兵・侍の形は、その種類を初めて着せたコマで段の五つを一度に作っていた（関ヶ原の開戦二〜五コマ目に 48〜91ms・箱の CPU）。
//   形が読み終わるのを待ち、戦にいる（取り置きも含む）種類の分だけを、札を読む間に一段ずつ一コマずつ作る（k705MoptLater・main.js）。形も段も同じ。?try=1 の裏・?k1506m=0 で前
export const K1506M = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1506m') : /[?&]k1506m=0(&|$)/.test(location.search));
export function k7KindsOf(units) {
  const S = new Set();
  for (const u of units || []) {
    if (!u || !u.look || u.alive === false || u.type === 'dummy') continue;
    if (u.type === 'samurai' || u.type === 'cavalry') S.add('taisho'); else if (u.type !== 'busho') S.add(k7Kind(u, u.look));
  }
  return S;
}
export function* k705MoptWarm() {
  if (!K1213MW || globalThis.__apx?.moptlate) return;
  const sets = [K705.lod, K705.lodN];
  if (K4_ON && K4.ready) sets.push(K4.lod);
  if (K2.ready) { sets.push(K2.lod); const v = K2.v && K2.v.busho; if (v) sets.push(v.lod, v.lodN); }
  yield* moptSets(sets);
}
function* moptSets(sets) {
  const seen = new Set();
  for (const L of sets) {
    const g = L && L[1]; if (!g || seen.has(g)) continue; seen.add(g);
    if (g.index?._gpuRef) continue; let cpu = true; for (const k in g.attributes) if (g.attributes[k]?._gpuRef) cpu = false; if (!cpu) continue;
    moptLite(g); yield;
    moptWarm(g, [0.008]); yield; moptWarm(g, [0.012]); yield; moptWarm(g, [0.025]); yield;
    for (const e of [0.004, 0.008]) { moptWarm(L[0], [e]); yield; }   // K1377：3m・5.5m より先の近い段
  }
}
// 札（心得・布陣図・出陣）を見ている間だけ進める。戦が動き出したら止め、残りは前の通り着せる時に作る
export async function k705MoptLater(units, resting, frame) {
  if (!K1506M) return -1;
  while (!K705.ready && !K705.err && resting()) await frame();   // 読み込みは humans_runtime.js が K697 の後に始める。ここは待つだけ
  if (!K705.ready) return 0;
  let n = 0;
  if (resting()) for (const st of moptSets(K7_ON && K2.v ? [...k7KindsOf(units())].map((k) => K2.v[k]?.lod) : [])) { n++; await frame(); if (!resting()) break; }
  return n;
}
// 今の骨の人 h に着せる（体は隠す）。兜は呼ぶ側が dressKabuto で付ける
export function dressK705(h, L, spec = null) {
  const B = h.bones;
  const bones = K705.names.map((n) => B[n]);
  if (bones.some((b) => !b)) return null;
  if (!spec && B3.ready && !K4_ON && !K2_ON && typeof L.face === 'string' && L.face.startsWith('g:')) return dressB3(h, L, bones);
  // K1834：侍大将から上の本人は、名の無い武将の決め（下の K1527M・K754）を通らず、段ごとの形と色（k1834_sugata.js）。b3＝皆の Rodin の具足（kacchu4）を段の漆と威へ／外は K705 の具足（陣羽織の面を持つ）
  if (K1834 && !spec && L.k1834 && L.k1834.kind === 2) { if (L.k1834.sp.form === 'b3' && B3.ready && !K4_ON && !K2_ON) return dressB3(h, L, bones, '本人'); spec = k705Spec(L); if (L.k1834.sp.form === 'k7b' && K7_ON && K2.ready && K2.v && K2.v.busho) spec = { ...spec, k7: 'busho', sam: 1 };   /* K1849 侍大将：kacchu7 の武将の形（陣羽織の面つき・兜は dressKabuto） */ }
  // K754（kaito 12/06）：名の無い武将（K753）も、kacchu4 の形を Blender で写真へ寄せた具足（busho3d.js B3_ARMOR['名無し']・兜と鍬形まで形の中）。?k754=0 で前（kacchu7 の武将の形）
  // 12/14（kaito 12/09「コードで書いた甲冑は二度と見たくない」・12/14「武将の見た目は全部 3D？」）：名の無い侍大将（u.type busho・顔は十二の型）は kacchu7 のコードで組んだ縞の形だった。
  //   共通の Rodin の具足（kacchu4・家の漆と縅の色へ塗り替え）に、その人の兜（dressKabuto）を付ける。?b3mumei=0 で前
  if (K1527M && !spec && !(typeof L.face === 'string' && L.face.startsWith('g:')) && h.u?.type === 'busho') spec = { ...k705Spec(L), haori: 0x8c6b45, mon: null, nama: 1 };
  if (!spec && B3.ready && !K4_ON && !K2_ON && (B3_ARMOR['名無し'] || B3MUMEI && h.u?.type === 'busho') && !(typeof L.face === 'string' && L.face.startsWith('g:'))) return dressB3(h, L, bones, '名無し');
  // 具足を根から（12/02 kaito）：?kacchu2=1 の名の無い侍は、板を一枚ずつ形にした当世具足（kacchu2.js。兜・面頬・首元も一つの形）。骨の並びと立ち姿は同じ
  // kacchu7（12/03 七種類の手本）：名のある武将は奥平の具足の形（兜・面頬まで一つの形＝今の兜の作りは付けない）
  //   12/03 二：人ごとの色（漆・縅・布）と陣羽織は具足の表のまま。兜と立物は人ごとの今の兜（dressKabuto）を付ける＝この形は兜・面頬を持たない
  if (!spec && K7_ON && K2.ready && K2.v && K2.v.busho) spec = { ...k705Spec(L), k7: 'busho', sam: 1, kao: L.kaoB || null };   // kao：1.11 平たい顔＝武将表の顔の髭（humans_runtime.js が look に入れる）
  const k2 = K2.ready && !!(spec && spec.sam) && (K2_ON || K7_ON || K6_ON && !!spec.kiba);   // kacchu6：騎馬の侍だけ
  const k4 = K4_ON && K4.ready && !!(spec && spec.sam);   // kacchu4（12/02）：AI の形を組み直した具足（兜・面頬・拳まで一つの形）
  const sp = spec || k705Spec(L); let LODS = k4 ? K4.lod : k2 ? k2Lods(sp) : sp.haori ? K705.lod : K705.lodN;
  if (k2 && sp.k7 === 'zohyo' && L.k1834 && L.k1834.ashi && L.hat === 'hachimaki') loadHonnin('zohyo', (l) => { LODS = l; });
  if (k2 && sp.k49) loadHonnin('busho', (l) => { LODS = l; });   // K1849：本人の侍大将だけの形（膝上までの陣羽織・ふくらんだ袴）。遠い段は武将の形のまま
    // K1836：本人の雑兵だけの形（下の毎コマの形選びが LODS を読むので、読めた次のコマで替わる）
  // 12/11 改修01 t44：中の段の meshopt の軽い形は、CPU の写しがあるうち（作った時）に作っておく。描く時に初めて作ると、手放した頂点を GPU から読み戻していた（関ヶ原 0.36MB）。?apx の moptlate で前の通り
  if (LODS[1] && !globalThis.__apx?.moptlate) { const A = LODS[1].attributes; let cpu = !LODS[1].index?._gpuRef; for (const k in A) if (A[k]?._gpuRef) cpu = false; if (cpu) { moptLite(LODS[1]); moptWarm(LODS[1], [0.008, 0.012, 0.025]); moptWarm(LODS[0], [0.004, 0.008]); } }
  const m = new THREE.SkinnedMesh(LODS[0],k4 ? K4.mat : k2 ? k2Material(sp) : k705Material(sp));
  if (k4) { m.userData.k2 = true; m.userData.k4 = true; K4.n++; } else if (k2) { m.userData.k2 = sp.k7 !== 'busho'; m.userData.k2b = true; K2.n++; }   // k2：兜・面頬まで一つの形（武将の形は兜を持たない）／k2b：新しい体
  m.name = 'k705';
  m.bind(susoSkeleton(bones, m, F58FIST ? 2 : false), K705.bind);   // K739：裾の骨（陣羽織の揺れ）・12/18 F58：?f58fist=1 で拳
  if (F58FIST && !B.gripOff) { const GQ = typeof location !== 'undefined' && /[?&]f58grip=([-\d.]+),([-\d.]+)/.exec(location.search); B.gripOff = GQ ? { f: +GQ[1], n: +GQ[2] } : T2TE ? { f: 0.07, n: 0.04 } : { f: 0.35, n: -0.55 }; if (T2TE) tePalm(B); }   // 握りの輪に柄を通す（武将と同じ寄せ）
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = true;
  m.boundingSphere = K705.sphere;
  m.userData.k697 = true; m.userData.k705 = true;
  h.model.add(m);
  const T = [];
  for (const n in K697.T) { const b = B[n]; if (b && n !== 'Hips') { b.position.copy(K697.T[n]); b.updateMatrix(); T.push(b, K697.T[n]); } }
  h.k697T = T; h.k697F = K697.f;
  if (B.Hips) { B.Hips.position.multiplyScalar(K697.f); B.Hips.updateMatrix(); }
  h.body.visible = false;
  h.parts.k705 = m;
  let kubi = null;
  if (sp.sam && K705.kubi && !k2 && !k4) {
    kubi = new THREE.SkinnedMesh(K705.kubi, kubiMat(sp));
    kubi.name = 'k705kubi'; kubi.bind(m.skeleton, K705.bind);
    kubi.boundingSphere = K705.sphere; kubi.frustumCulled = true; kubi.receiveShadow = true;
    kubi.userData.k697 = true; kubi.userData.k705 = true;
    h.model.add(kubi); h.parts.k705kubi = kubi;
  }
  h.root.userData.k697 = true; h.root.userData.k705 = true;
  if (F73KAGE) { F73KG.add(new WeakRef(m)); F73KAGE_ST.reg++; }   // 12/27 F73 ?f73kage：影だけ軽い形
  m.onBeforeRender = (r, s, cam) => {
    // 12/27 F78（?f78kb=2・既定切）：群れの動きの将は driveHuman を通らずに骨が動き、画面の外の印の間は兜の受け（sock:Head）が前の所に残る
    //   （布施の長尾景虎で受けと骨の差 1.6m・844 で兜が頭の後ろに出た）。顔の皮を描く前に受けを骨へ合わせる（兜はこのコマか次のコマで頭に戻る）
    if (globalThis.__f78kbV && globalThis.__f78kbV.value === 2) refreshSocks(h);
    if (F73KAGE && r && r.shadowMap && !r.shadowMap.__f73kage) f73KageHook(r);
    if (sp.haori) K705_SWAY.uJt.value = performance.now() * 0.001;
    const e = m.matrixWorld.elements;   // 影の見なしのカメラ（humans_combat.js BODY_SHADOW_CAMERA）には matrixWorld が無い。カメラの行列は近い段を選ぶ時だけ読む
    let lv;
    if (cam.isOrthographicCamera) lv = h.k697D2 > K697_LOD[1] * K697_LOD[1] ? 2 : 1;
    else {
      const c = cam.matrixWorld.elements;
      const d2 = (e[12] - c[12]) ** 2 + (e[13] - c[13]) ** 2 + (e[14] - c[14]) ** 2; h.k697D2 = d2;
      lv = d2 < K697_LOD[0] * K697_LOD[0] ? 0 : d2 < K697_LOD[1] * K697_LOD[1] ? 1 : 2;
    }
    // K737（12/04 iMac 重さ）：中の段（携帯 8〜40m・一人約 7,100 三角）は、18m（パソコン 25m）より先を meshopt で減らした形に（誤差 1.2cm＝一画素の三分の一ほど）。?k737lod=0 で前
    // K1377（?k1377b）：画面は距離ごとの誤差の段。影は 8m より先を遠い段の形で（影の絵の一画素は数 cm）
    const g = k1377bOn() ? cam.isOrthographicCamera ? h.k697D2 > K697_LOD[0] * K697_LOD[0] ? LODS[2] : moptAt(LODS[1], 0.012) : moptTier(LODS[lv], h.k697D2)
      : lv === 1 && h.k697D2 > MOPT_MID2 ? moptLite(LODS[1]) : LODS[lv]; if (m.geometry !== g) m.geometry = g;
    if (kubi && !cam.isOrthographicCamera) kubi.visible = lv < 2;   // 遠い段（30m より先）では首元は一画素にも満たない
  };
  K705.n++;
  return m;
}
