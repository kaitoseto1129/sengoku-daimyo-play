// その戦の目玉（城・砦・船）を、平野の霧（見通し八十メートルほど）に沈めない。
// 目玉の形の材質だけ複製して、from〜to m より先の霧を cap まで抑える（近くの兵・旗・柵の霧は変えない）。
// ground を渡すと、目玉の足元の地面（中心 x,z から半径 r）も同じだけ霧を抑え、城が霧の中に浮かないようにする。
// 設営の時に一度だけ材質を作る（毎コマ new しない）。遠景の範囲は既定で百五十メートル。戦の描画距離を延ばす時だけ far も合わせる。
import * as THREE from 'three';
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
