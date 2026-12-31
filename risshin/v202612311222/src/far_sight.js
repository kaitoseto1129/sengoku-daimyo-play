// その戦の目玉（城・砦・船）を、平野の霧（見通し八十メートルほど）に沈めない。
// 目玉の形の材質だけ複製して、from〜to m より先の霧を cap まで抑える（近くの兵・旗・柵の霧は変えない）。
// ground を渡すと、目玉の足元の地面（中心 x,z から半径 r）も同じだけ霧を抑え、城が霧の中に浮かないようにする。
// 設営の時に一度だけ材質を作る（毎コマ new しない）。遠景の範囲は既定で百五十メートル。戦の描画距離を延ばす時だけ far も合わせる。
import * as THREE from 'three';
import { KIRI, KIRI_U, KIRI_PARS, KIRI_FRAG } from './shiro_kiri.js';
const FSU = !/[?&]k1216fsu=0/.test(globalThis.location?.search || '');
const FSD = !/[?&]k1216fsd=0/.test(globalThis.location?.search || '');
const FSN = !/[?&]k1217fsn=0/.test(globalThis.location?.search || '');

const capLine = (cap, from, to, where = '1.0', far = 150) =>
  // カメラの奥で切れる所が見えないように、描画限界の手前でまた霧へ戻す
  `fogFactor = min(fogFactor, mix(1.0, ${cap.toFixed(2)}, smoothstep(${from.toFixed(1)}, ${to.toFixed(1)}, fogD) * (1.0 - smoothstep(${(far - 25).toFixed(1)}, ${(far - 5).toFixed(1)}, fogD)) * (${where})));\n  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );`;

function patch(mat, tag, line) {
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => `${key}|${tag}`;
  mat.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment)
      .replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );', line);
  };
  mat.needsUpdate = true;
}

// 12/28：山城の丘・土塁・柵・小屋を、城の建物（cgt.js castleFog）と同じ霧ごしの見え方にする（水色一色の塊に潰さない）。
//   効くのは城の中心から uKiriM.z まで（外は元の霧のまま）。材質は写さずその場で一度だけ直す＝束（kit:・武者走り）も同じ材質なので一緒に効き、描く回数は増えない。
//   城の無い戦は battle.js が戦の始めに kiriOff で切る。?k1228kiri=0 で前
const KIRI_NO = /castleKiri|kiriOka|目玉の霧|tree|bark|bush|fern|rockFill/;
const KIRI_M = { uKiriM: { value: new THREE.Vector3(0, 0, 0) } };
export const kiriOff = () => { KIRI_M.uKiriM.value.z = 0; KIRI_U.uKiriC.value.w = 0; };
export function kiriMat(m) {
  if (!KIRI || !m || !m.fog || m.isShaderMaterial || m.userData?.soloPrep || m.userData?.nbInst || KIRI_NO.test(m.customProgramCacheKey())) return;
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), base = key();
  m.customProgramCacheKey = () => `${m.onBeforeCompile === hook ? base : key()}|kiriOka`;
  function hook(shader, renderer) {
    compile.call(this, shader, renderer);
    if (!shader.fragmentShader.includes('#include <fog_fragment>') || shader.fragmentShader.includes('uKiriC')) return;
    Object.assign(shader.uniforms, KIRI_U, KIRI_M);
    shader.fragmentShader = KIRI_PARS + 'uniform vec3 uKiriM;\n' + shader.fragmentShader.replace('#include <fog_fragment>', `#if defined( USE_FOG ) && !defined( FOG_EXP2 )
      vec3 kiri0 = gl_FragColor.rgb;
      #include <fog_fragment>
      float kiriW = uKiriM.z < 1.0 ? 0.0 : 1.0 - smoothstep(uKiriM.z * 0.62, uKiriM.z, distance((cameraPosition + vFogOff).xz, uKiriM.xy));
      if (kiriW > 0.0) {
      vec3 kiri1 = gl_FragColor.rgb; gl_FragColor.rgb = kiri0;${KIRI_FRAG}
      gl_FragColor.rgb = mix(kiri1, gl_FragColor.rgb, kiriW); }
    #else
      #include <fog_fragment>
    #endif`);
  }
  m.onBeforeCompile = hook; m.needsUpdate = true;
}
export function kiriSight(objs, W, x, z, r) {
  if (!KIRI || typeof window !== 'undefined' && window.__norender) return;
  KIRI_M.uKiriM.value.set(x, z, r);
  for (const g of objs) {
    if (!g || g.isSprite || g.userData?.unitRoot || /batch/i.test(g.name || '')) continue;
    _box.setFromObject(g).getCenter(_c); if (_box.isEmpty() || Math.hypot(_c.x - x, _c.z - z) > r) continue;
    g.traverse((o) => { if (o.material && !o.isSprite && !o.isSkinnedMesh) for (const m of [].concat(o.material)) kiriMat(m); });
  }
  for (const m of [].concat(W?.terrain?.material || [])) kiriMat(m);
}

// near を渡すと、objs のうち形の中心が near（x,z,r）の内にある物だけ（戦の作りの後に部品の組が足す門や塀を、場所で拾う時）
const _box = new THREE.Box3(), _c = new THREE.Vector3();
export function farSight(objs, { cap = 0.35, from = 45, to = 90, ground = null, W = null, near = null, far = 150 } = {}) {
  // 兵・煙・名札の束（unitBatch・smokeBatch・static-batch・Sprite）は戦じゅうで使い回す材質なので触らない
  // 12/16 22 UTC クラウドわ（重さ・岩石城 t07 の 74〜77秒に兵の描き方が五つ戦の中で組まれていた）：門の近くの拾い（near）で、作りの直後に場へ足された兵の体（units.js の unitRoot）まで
  //   拾い、兵の共通の材質を写して霧を抑えた別の鍵にしていた（兵は束から外れ、戦の中で新しい描き方を組む）。兵の体は拾わない（?k1216fsu=0 で前）
  objs = [].concat(objs).filter((o) => o && !o.isSprite && !/batch/i.test(o.name || '') && !(FSU && o.userData?.unitRoot));
  if (near) objs = objs.filter((o) => { _box.setFromObject(o).getCenter(_c); return !_box.isEmpty() && Math.hypot(_c.x - near.x, _c.z - near.z) < near.r; });
  const made = new Map(), line = capLine(cap, from, to, '1.0', far), tag = `目玉の霧${cap}|${far}`;
  const one = (src) => {
    // 隊旗・馬具（battle.js stdMat・plainMat ほか soloPrep の印）は兵が持ち替える共通の材質。写すと拾った兵の一人の束が戦の中で新しい描き方を組む（同じ k1216fsu）
    if (!src || !src.fog || FSU && src.userData?.soloPrep) return src;
    // 12/16 23 UTC クラウドさ：二度目の拾い（門の近く near）で、もう霧を抑えた写しをまた写すと鍵に同じ印が二つ並び（…|目玉の霧0.35|150|目玉の霧0.35|150）、
    //   置き幟の近い束が戦の中で別の描き方を組んでいた（岩石城 59.8秒）。もう同じ印のある材質は写さない（?k1216fsd=0 で前）
    if (FSD && src.customProgramCacheKey().includes(tag)) return src;
    // 12/17 クラウドせ（岩石城 39.9秒 置き幟 nadeshiko の近い束 nobori-near-1 が『目玉の霧』付きの鍵で戦の中で組まれていた）：置き幟と隊旗の布・竿（nbInst）は旗＝霧を変えない物で、
    //   束（props.js nbNearMat）が鍵ごとに描き方を作る。写さない（?k1217fsn=0 で前）
    if (FSN && src.userData?.nbInst) return src;
    let m = made.get(src);
    if (!m) {
      m = src.clone();
      // 材質の複製では描画の関数が引き継がれない。
      // 木肌を明るく保つ処理も残してから、遠景の霧だけを足す。
      m.onBeforeCompile = src.onBeforeCompile;
      m.customProgramCacheKey = src.customProgramCacheKey;
      patch(m, tag, line);
      made.set(src, m);
    }
    return m;
  };
  for (const g of [].concat(objs)) g?.traverse?.((o) => {
    if (!o.material) return;
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
  // 12/16 23 UTC クラウドわ：戦の中で写した材質は、隠れている間は組まれず初めて映るコマで組んでいた（岩石城 64〜71秒）。写したら裏で組む（main.js __inScenePrep・支度の間は何もしない・?k1216fsp=0 で前）
  if (made.size) try { globalThis.__inScenePrep?.(objs); } catch (e) { /* 描く時に組む */ }
  if (ground && W?.terrain) {
    const { x, z, r } = ground;
    const where = `1.0 - smoothstep(${(r * 0.7).toFixed(1)}, ${r.toFixed(1)}, length(cameraPosition.xz + vFogOff.xz - vec2(${x.toFixed(1)}, ${z.toFixed(1)})))`;
    for (const m of [].concat(W.terrain.material)) if (m?.fog) patch(m, `${tag}|足元${x},${z},${r}`, capLine(cap, from, to, where, far));
  }
}

// 12/27 文句の束12（山・城・湖が霧の壁で見えない 29 件／19 戦・立身）：目玉を霧から出す farSight は戦ごとに呼ぶ決まりで、呼ぶ戦が 14 しか無く、
//   文句の来た 大河内・志賀・三木・有岡・箕作・高遠・伊賀・岩村・金ヶ崎 ほかは呼んでいない（＝戦ごとの付け忘れが根）。組み立ての直後に一度だけ、
//   動かない高い形（櫓・天守・門・山上の塀＝高さ 7m 以上か、始めの野より 15m 以上高い所に立つ物）を拾って同じ事をする。兵・旗・木（束）・地面・空・遠景は拾わない。
//   霧の端（fog.far）と兵を描く遠さは変えない（兵の出し入れに触らない）。材質は戦の頭に一度だけ写す（毎コマ new しない）。描く回数は増えない。
//   ?mk1227l=1 の時だけ（既定と ?try=1 は前のまま）。12/27 の試しでは大河内の同じ目の前後で見て分かる差が無かった＝docs/specs/monku_taba12_tooku_1227.md。もう farSight を呼んだ戦は、その印のある材質を写さない（二度掛けしない）。
const MK12 = /[?&]mk1227l=1(&|$)/.test(globalThis.location?.search || '');   // 効きが写真で確かめられるまで ?try=1 に入れない（下の紙の記録）
const _mb = new THREE.Box3(), _mc = new THREE.Vector3(), _ms = new THREE.Vector3();
export function pickLandmarks(battle, { minH = 7, rise = 15, from = 55 } = {}) {
  const W = battle?.world, sc = battle?.scene;
  if (!W || !sc || W.def?.town || W.def?.dojo) return [];
  const base = W.heightAt?.(0, 0) ?? 0, sx = battle.def?.spawn?.x ?? W.def?.spawn?.x ?? 0, sz = battle.def?.spawn?.z ?? W.def?.spawn?.z ?? 0;
  const out = [];
  const walk = (o) => {
    if (!o.visible || o.isLight || o.isCamera || o.isSprite || o.isPoints || o.userData?.unit || o.userData?.unitRoot || o.userData?.noFreeze) return;
    if (o === W.terrain || /batch|sky|cloud|mount|smoke|fire|nobori|flag|banner|tree|forest|grass|rain|snow/i.test(o.name || '')) return;
    if (o.isInstancedMesh || o.isSkinnedMesh) return;
    if (o.isMesh && o.material && o.geometry?.attributes?.position) {
      const g = o.geometry; if (!g.boundingBox) { if (!g.attributes.position.array?.length) return; g.computeBoundingBox(); }
      _mb.copy(g.boundingBox).applyMatrix4(o.matrixWorld); _mb.getCenter(_mc); _mb.getSize(_ms);
      const r = Math.hypot(_ms.x, _ms.z) / 2;
      if (r > 120 || r < 0.8) return;
      const tall = _ms.y >= minH, high = _mb.max.y - base >= rise && _ms.y >= 2.5;
      if ((tall || high) && Math.hypot(_mc.x - sx, _mc.z - sz) >= from) out.push(o);
      return;
    }
    for (const c of o.children) walk(c);
  };
  sc.updateMatrixWorld?.(true);
  for (const c of sc.children) walk(c);
  return out;
}
export function autoFarSight(battle, force = false) {
  if (!(MK12 || force) || battle?.def?.noAutoFarSight) return 0;
  const W = battle.world, objs = pickLandmarks(battle);
  if (!objs.length) return 0;
  // 足元の地面：拾った物の真ん中（一つ・最も多い所）だけ、城が霧に浮かないよう同じだけ霧を抑える
  let cx = 0, cz = 0; for (const o of objs) { _mb.setFromObject(o).getCenter(_mc); cx += _mc.x; cz += _mc.z; } cx /= objs.length; cz /= objs.length;
  let rr = 0; for (const o of objs) { _mb.setFromObject(o).getCenter(_mc); rr = Math.max(rr, Math.hypot(_mc.x - cx, _mc.z - cz)); }
  // 12/27 15:10 UTC 立身（束12 の次の手 (b)）：霧を抑えても、カメラの奥（world.js の描く遠さ 既定 150m）の外の城は描かれない（高遠の城 185m・伊賀 249m）。
  //   戦の定義が描く遠さを持たない戦だけ、始めの場所から一番遠い目玉（310m まで）＋20m へ延ばす（上限 330＝岩村と同じ。草木と兵の描く遠さは別の値で増えない）
  let far = W.def?.landmarkViewFar;
  if (far == null) {
    const sx = battle.def?.spawn?.x ?? W.def?.spawn?.x ?? 0, sz = battle.def?.spawn?.z ?? W.def?.spawn?.z ?? 0;
    let dmax = 0; for (const o of objs) { _mb.setFromObject(o).getCenter(_mc); const d = Math.hypot(_mc.x - sx, _mc.z - sz); if (d <= 310) dmax = Math.max(dmax, d); }
    far = Math.min(330, Math.max(150, Math.round(dmax + 20)));
    W.autoViewFar = far > 150 ? far : null;
  }
  farSight(objs, { cap: 0.45, from: 50, to: 100, W, far, ground: rr < 140 ? { x: cx, z: cz, r: Math.max(40, rr + 25) } : null });
  return objs.length;
}
