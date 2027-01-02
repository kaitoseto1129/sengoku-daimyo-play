// K1360（12/27）：iPhone・iPad では、記憶を守るため「場面の今は見えない物」と後回しの見本を開戦前に組まない（main.js K1225HID・K1225PROG）。
//   その分、開戦の後の描く瞬間に組んで止まっていた（佐和山の 50 秒で 39 個・この箱で計 1.8 秒）。
//   ここでは、その戦の始まりの一分に本当に描かれる描き方だけを、表（k1360_prog_list.js・道具 tools/k1360_prog_rec.mjs で採る）と照らして先に組む。
//   使う物しか組まないので、組んだ数の合計は増えない。表に無い物・式が変わって印が合わない物は、前のとおり映った時に組む。?k1360l=0 で前
import * as THREE from 'three';
import { standIn, compileStandIns, withSceneLights, dryDraw } from './compile_wait.js';
export const K1360L = !(typeof location !== 'undefined' && /[?&]k1360l=0(&|$)/.test(location.search));
export const K1820PG = !(typeof location !== 'undefined' && /[?&]k1820pg=0(&|$)/.test(location.search));
export const K1820SP = K1820PG && !(typeof location !== 'undefined' && /[?&]k1820sp=0(&|$)/.test(location.search));
export const K1820SH = K1820PG && !(typeof location !== 'undefined' && /[?&]k1820sh=0(&|$)/.test(location.search));
// K1820k（1/02）：?k1820t2=1 で入・既定は切。足した表の印・隊旗の布の見本（main.js）・絵の無い写しの見本（下の三巡目）
export const K1820T2 = typeof location !== 'undefined' && /[?&]k1820t2=1(&|$)/.test(location.search);
const VARS = [[0, 0, 0], [0, 0, 1], [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1], [2, 0, 0], [2, 0, 1]];
const MAPS = ['map', 'alphaMap', 'aoMap', 'lightMap', 'emissiveMap', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'specularMap', 'envMap', 'gradientMap'];
// 描き方が同じになる物は同じ印になる（材質の番号 uuid は遊ぶたびに変わるので除く）
// K1756-64（12/30）：同じ鍵の置き換えは一度だけ（場の物×8通りで毎回かけ、箱で読み込み一回に正規表現だけで 2.2〜2.8 秒）。出る値は同じ。覚えは拾いの始めに空にする。?k1756rx=0 で前
const K1756RX = !(typeof location !== 'undefined' && /[?&]k1756rx=0(&|$)/.test(location.search));
const CLEANED = new Map();
const clean = (ck) => {
  if (!K1756RX) return clean1(ck);
  let v = CLEANED.get(ck); if (v === undefined) CLEANED.set(ck, v = clean1(ck));
  return v;
};
const clean1 = (ck) => {
  ck = ck.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, 'u').replace(/\|fire-fill/g, '');   // 火の明かりの印は組む時に付く
  return ck.startsWith('vg-batch-2') ? ck.replace(/\|vg\d+\|\d+x\d+/, '|sa').replace(/\|vg\d+/, '') : ck;   // 幟の束の番と絵の大きさは描き方の文に依らない（props.js vgMat）
};
// K1820k（12/29）：v＝[束ね(0 一つ・1 並べ・2 入れ物), 並べの色, 影を受ける] を渡すと、物の型だけを替えた時の印を返す（下の progPick の二巡目）
export function progSig(o, m, v) {
  const g = o.geometry, a = g?.attributes || {};
  let ck = ''; try { ck = String(m.customProgramCacheKey?.() || ''); } catch (e) { /* 鍵の無い材質 */ }
  const s = [m.type, v ? +(v[0] === 1) : o.isInstancedMesh ? 1 : 0, v ? v[1] : o.instanceColor ? 1 : 0, v ? +(v[0] === 2) : o.isBatchedMesh ? 1 : 0, o.isSkinnedMesh ? 1 : 0, o.isPoints ? 1 : 0, v ? v[2] : o.receiveShadow ? 1 : 0,
    a.color ? a.color.itemSize : 0, a.normal ? 1 : 0, a.tangent ? 1 : 0, a.uv ? 1 : 0, a.uv1 ? 1 : 0, g?.morphAttributes?.position?.length || 0, g?.morphAttributes?.normal?.length || 0,
    m.side, m.transparent ? 1 : 0, m.alphaTest > 0 ? 1 : 0, m.vertexColors ? 1 : 0, m.flatShading ? 1 : 0, m.fog ? 1 : 0, m.toneMapped ? 1 : 0, m.premultipliedAlpha ? 1 : 0, m.blending, m.forceSinglePass ? 1 : 0,
    MAPS.map((k) => m[k] ? 1 : 0).join(''), m.defines ? JSON.stringify(m.defines) : '', clean(ck)].join('|');
  let h = 0x811c9dc5, h2 = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = Math.imul(h ^ c, 0x01000193); h2 = (Math.imul(h2, 33) ^ c) | 0; }
  return (h >>> 0).toString(36) + (h2 >>> 0).toString(36).slice(-3);
}
// 雲JP53（1/1）：印の文は材質の鍵（onBeforeCompile の文まるごと）を毎回つなぐので長い。拾いは場の物×材質×（一巡目 1＋二巡目 8 通り）で作り、
//   岐阜の読み込み一回で字の連結だけ累計 516MB を作って捨てていた（読み込みの間に作る物の 19%）。印は「材質・形・物の型」で決まるので、一回の拾いの中では同じ組を一度だけ作る。
//   出る印は同じ（覚えは拾いの始めと終わりに空にする）。?jp53sg=0 で前。紙 docs/specs/jp53_gifu_hajime_0101.md
const JP53SG = !(typeof location !== 'undefined' && /[?&]jp53sg=0(&|$)/.test(location.search));
const SIGS = new Map();
const sigOf = (o, m, vi) => {
  const g = o.geometry;
  if (!JP53SG || !g || typeof g.id !== 'number') return progSig(o, m, vi < 0 ? undefined : VARS[vi]);
  let M = SIGS.get(m); if (!M) SIGS.set(m, M = new Map());
  const k = g.id * 1024 + (vi + 1) * 64 + (o.isInstancedMesh ? 1 : 0) + (o.instanceColor ? 2 : 0) + (o.isBatchedMesh ? 4 : 0) + (o.isSkinnedMesh ? 8 : 0) + (o.isPoints ? 16 : 0) + (o.receiveShadow ? 32 : 0);
  let v = M.get(k); if (v === undefined) M.set(k, v = progSig(o, m, vi < 0 ? undefined : VARS[vi]));
  return v;
};
// 表にある描き方の見本を、場に居る物と後回しの見本から一つずつ拾う
export function progPick(scene, held, list) {
  const order = (list || '').split(' ').filter(Boolean), want = new Set(order), got = new Map();
  if (!want.size) return [];
  CLEANED.clear(); SIGS.clear();
  // K1820k 続き七（12/30）：自前の shader の材質（ShaderMaterial）は、印に shader の文が入らないので、文の違う物が同じ印になる（付城の白煙・霞・光の筋など）。
  //   前は印ごとに最初の一つだけ拾い、残りは戦の中で映った時に組んでいた（全 65 戦の採りで 10 戦）。同じ印でも shader の文が違う物は別々に拾う（?k1820sh=0 で前）
  const all = K1820SH ? new Set(order) : null, shSeen = new Map(), extra = [];
  const see = (o) => {
    if ((!want.size && !all) || !o.geometry || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m) continue; const s = sigOf(o, m, -1);
      if (all && m.isShaderMaterial && all.has(s)) { let S = shSeen.get(s); if (!S) shSeen.set(s, S = new Set()); const k = m.vertexShader + '\n' + m.fragmentShader; if (S.has(k)) continue; S.add(k); if (want.delete(s)) got.set(s, standIn(o, m)); else extra.push(standIn(o, m)); continue; }
      if (want.delete(s)) got.set(s, standIn(o, m)); }
  };
  // K1820k 続き（12/30）：透けて両面の板（地面の矢印・幟の布など）は、戦が動き出すと battle.js の見回り（singlePassOne）が「一度描き」の印を付け、描き方が替わる。
  //   12/30 続き：全 65 戦を採ると、名の無い板（色つき・加算・絵無し）が 24 戦で残った。印を付けるのは battle.js の見回りだけでなく main.js の singlePassLow（全画質・最初の一コマで場の全部）で、条件は「透けて両面」だけ。そちらに合わせた
  //   支度の時はまだ印が無く、先に組んだ描き方が使われずに、映った瞬間にもう一つ組んでいた（森部の矢印の板 10.1 秒・三回とも）。見回りと同じ条件の印を、拾う前に付けておく（?k1820sp=0 で前）
  if (K1820SP) { const sp = (o) => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) if (m && m.transparent && m.side === 2 && !m.forceSinglePass) { m.forceSinglePass = true; m.userData.lowSinglePass = true; } }; scene.traverse(sp); for (const o of held) sp(o); }
  scene.traverse(see); for (const o of held) see(o);
  // K1820k（12/29）：表に在るのに見本が場に無い物（森部の 50 秒で 46 のうち 11）は、戦の中で映った時に組んで止まっていた。食い違いを項目ごとに比べると、
  //   多くは同じ材質・同じ形で「一つ描き／並べ描き／束の入れ物」「影を受けるか」だけが違う（矢・落ちた柄・伏せた布・兵の影の束）。
  //   二巡目で、場と見本の物の型だけを替えた写しを見本にする（組むだけ・描かない・材質も形も新しく作らない）。?k1820pg=0 で前
  if (K1820PG && want.size) {
    const see2 = (o) => {
      if (!want.size || !o.geometry || !o.material || o.isSkinnedMesh || o.isPoints || o.isSprite || o.isLine) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m) continue;
        for (let vi = 0; vi < VARS.length; vi++) { const v = VARS[vi], s = sigOf(o, m, vi); if (!want.delete(s)) continue;
          const si = standIn(o, m);
          Object.defineProperties(si, { isInstancedMesh: { value: v[0] === 1 }, isBatchedMesh: { value: v[0] === 2 }, instanceColor: { value: v[1] ? o.instanceColor || {} : null }, receiveShadow: { value: !!v[2], writable: true } });
          got.set(s, si); if (!want.size) return; } }
    };
    scene.traverse(see2); for (const o of held) see2(o);
  }
  // K1820k（1/02）三巡目：表の印と「絵が有るか無いか」だけが違う物（地に伏せて薄れる旗の布）は、絵を外した写しを見本にする（組むだけ・描かない。元の材質には触らない）
  if (K1820T2 && want.size) {
    const see3 = (o) => {
      if (!want.size || !o.isMesh || o.isSkinnedMesh || !o.geometry || !o.material || Array.isArray(o.material) || !o.material.map) return;
      const m = o.material, ud = m.userData; m.userData = {}; let c; try { c = m.clone(); } finally { m.userData = ud; }   // userData に輪のある材質は clone で例外になり下組みが丸ごと飛んだ（1/02 姉川ほか）
      c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.map = null; c.transparent = true; c.depthWrite = false; c.forceSinglePass = true;
      let used = false;
      for (let vi = 0; vi < VARS.length; vi++) { const v = VARS[vi], s = sigOf(o, c, vi); if (!want.delete(s)) continue; used = true;
        const si = standIn(o, c);
        Object.defineProperties(si, { isInstancedMesh: { value: v[0] === 1 }, isBatchedMesh: { value: v[0] === 2 }, instanceColor: { value: v[1] ? o.instanceColor || {} : null }, receiveShadow: { value: !!v[2] } });
        got.set(s, si); }
      if (!used) c.dispose();
    };
    scene.traverse(see3); for (const o of held) see3(o);
  }
  // K1820k（1/02 O2）四巡目：絵の具の板・光の粒（MeshBasic・Points）は、同じ物が「裏だけ・両面」「加算」「一度描き」だけ違って後から出る（斬りの光・火の粉・輪の印）。
  //   印は写しを作らずに試し、合った時だけ材質の写しを一つ作って見本にする（組むだけ・描かない・元には触らない）
  if (K1820T2 && want.size) {
    const tried = new Set();
    const see4 = (o) => {
      if (!want.size || !o.geometry || !o.material || Array.isArray(o.material) || !(o.material.isMeshBasicMaterial && o.isMesh || o.material.isPointsMaterial && o.isPoints)) return;
      const m = o.material, s0 = sigOf(o, m, -1); if (tried.has(s0)) return; tried.add(s0);
      for (const side of o.isPoints ? [m.side] : [0, 1, 2]) for (const blending of [1, 2]) for (const transparent of [false, true]) for (const forceSinglePass of side === 2 ? [false, true] : [false]) {
        const q = Object.create(m, { side: { value: side }, blending: { value: blending }, transparent: { value: transparent }, forceSinglePass: { value: forceSinglePass } });
        for (let vi = -1; vi < (o.isPoints ? 0 : VARS.length); vi++) { const v = VARS[vi], s = progSig(o, q, v); if (!want.delete(s)) continue;
          const ud = m.userData; m.userData = {}; let c; try { c = m.clone(); } finally { m.userData = ud; }
          c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; Object.assign(c, { side, blending, transparent, forceSinglePass }); if (o.isPoints) c.sizeAttenuation = true;   // 印に入らない項目（粒の遠近）は three の既定へ
          const si = standIn(o, c);
          if (v) Object.defineProperties(si, { isInstancedMesh: { value: v[0] === 1 }, isBatchedMesh: { value: v[0] === 2 }, instanceColor: { value: v[1] ? o.instanceColor || {} : null }, receiveShadow: { value: !!v[2] } });
          got.set(s, si); if (!want.size) return; }
      }
    };
    scene.traverse(see4); for (const o of held) see4(o);
  }
  // 五巡目：影を描く材質（MeshDepthMaterial）は場の物の材質でないので一巡目では見えない。同じ作りの材質を作り、影の板へ向けて組む（progWarm が onTarget を見る）
  if (K1820T2 && want.size) {
    let map = null; scene.traverse((o) => { if (!map && o.isLight && o.shadow?.map) map = o.shadow.map; });
    const mats = map ? [0, 1, 2].map((side) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side })) : [], tried = new Set();
    const see5 = (o) => {
      if (!want.size || !o.isMesh || !(o.castShadow || o.userData.unitCastShadow) || o.isSkinnedMesh || !o.geometry) return;
      const m = Array.isArray(o.material) ? null : o.material, cut = !!m && (m.alphaTest > 0 || !!m.map);   // three は影を描く前に、元の絵と穴あきの境を影の材質へ写す
      const s0 = sigOf(o, mats[0], -1) + (cut ? (m.map ? 1 : 0) + (m.alphaTest > 0 ? 2 : 0) : 0); if (tried.has(s0)) return; tried.add(s0);
      for (const c0 of mats) for (let vi = 0; vi < VARS.length; vi++) { const v = VARS[vi], c = cut ? Object.create(c0, { map: { value: m.map }, alphaTest: { value: m.alphaTest } }) : c0, s = progSig(o, c, v); if (!want.delete(s)) continue;
        let d = c0; if (cut) { d = c0.clone(); d.map = m.map; d.alphaTest = m.alphaTest; }
        const si = standIn(o, d); si.onTarget = map;
        Object.defineProperties(si, { isInstancedMesh: { value: v[0] === 1 }, isBatchedMesh: { value: v[0] === 2 }, instanceColor: { value: v[1] ? o.instanceColor || {} : null }, receiveShadow: { value: !!v[2] } });
        got.set(s, si); }
    };
    if (mats.length) { scene.traverse(see5); for (const o of held) see5(o); }
  }
  CLEANED.clear(); SIGS.clear();
  return order.map((s) => got.get(s)).filter(Boolean).concat(extra);   // 早く要る順（同じ印で shader の文が違う物は後ろに）
}
// 組む命令を、早く要る物から一コマ 24ms までで出す（出来上がりは待たない）。札の裏では ms まで（読み込みを延ばさない）。
//   残りは rest（布陣図を見ている間＝戦の時計が止まっている間だけ。動き出したら止め、残りは映った時に組む）。finish は、後ろで出来た物から一コマ 8ms までで繋ぐ
export async function progWarm(renderer, scene, camera, own, frame, pick, ms = 1200) {
  const programs = new Set(), n0 = renderer.info.programs?.length || 0, t0 = performance.now();
  let i = 0;
  const run = async (alive, end) => {
    while (i < pick.length && performance.now() < end) {
      const t = performance.now(), back = renderer.getRenderTarget();
      try { renderer.setRenderTarget(dryDraw.target || null);
        withSceneLights(scene, () => { while (i < pick.length && performance.now() - t < 24) { if (K1820T2) renderer.setRenderTarget(pick[i].onTarget || dryDraw.target || null); const fog = scene.fog; if (pick[i].onTarget) scene.fog = null; try { for (const p of compileStandIns(renderer, [pick[i]], camera, scene)) programs.add(p); } catch (e) { /* 描く時に組む */ } finally { scene.fog = fog; } i++; } });   // three は影を霧の無い空の場で描く
      } finally { renderer.setRenderTarget(back); }
      await frame(); if (!alive()) break;
    }
  };
  await run(own, t0 + ms);
  const stat = [i, pick.length, (renderer.info.programs?.length || 0) - n0, Math.round(performance.now() - t0)];
  const rest = async (resting) => { if (resting()) await run(resting, Infinity); stat.push(i); pick.length = 0; };
  const finish = async (alive, next) => {
    for (let w = 0; w < 1200 && programs.size && alive(); w++) {
      const t = performance.now();
      for (const p of programs) { let ok = true; try { ok = p.isReady(); if (ok) p.getUniforms(); } catch (e) { /* 描く時に */ } if (ok) programs.delete(p); if (performance.now() - t > 8) break; }
      await next();
    }
    programs.clear();
  };
  return { stat, rest, finish };
}
