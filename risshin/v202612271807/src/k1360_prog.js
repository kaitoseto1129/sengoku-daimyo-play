// K1360（12/27）：iPhone・iPad では、記憶を守るため「場面の今は見えない物」と後回しの見本を開戦前に組まない（main.js K1225HID・K1225PROG）。
//   その分、開戦の後の描く瞬間に組んで止まっていた（佐和山の 50 秒で 39 個・この箱で計 1.8 秒）。
//   ここでは、その戦の始まりの一分に本当に描かれる描き方だけを、表（k1360_prog_list.js・道具 tools/k1360_prog_rec.mjs で採る）と照らして先に組む。
//   使う物しか組まないので、組んだ数の合計は増えない。表に無い物・式が変わって印が合わない物は、前のとおり映った時に組む。?k1360l=0 で前
import { standIn, compileStandIns, withSceneLights, dryDraw } from './compile_wait.js';
export const K1360L = !(typeof location !== 'undefined' && /[?&]k1360l=0(&|$)/.test(location.search));
const MAPS = ['map', 'alphaMap', 'aoMap', 'lightMap', 'emissiveMap', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'specularMap', 'envMap', 'gradientMap'];
// 描き方が同じになる物は同じ印になる（材質の番号 uuid は遊ぶたびに変わるので除く）
const clean = (ck) => {
  ck = ck.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, 'u').replace(/\|fire-fill/g, '');   // 火の明かりの印は組む時に付く
  return ck.startsWith('vg-batch-2') ? ck.replace(/\|vg\d+\|\d+x\d+/, '|sa').replace(/\|vg\d+/, '') : ck;   // 幟の束の番と絵の大きさは描き方の文に依らない（props.js vgMat）
};
export function progSig(o, m) {
  const g = o.geometry, a = g?.attributes || {};
  let ck = ''; try { ck = String(m.customProgramCacheKey?.() || ''); } catch (e) { /* 鍵の無い材質 */ }
  const s = [m.type, o.isInstancedMesh ? 1 : 0, o.instanceColor ? 1 : 0, o.isBatchedMesh ? 1 : 0, o.isSkinnedMesh ? 1 : 0, o.isPoints ? 1 : 0, o.receiveShadow ? 1 : 0,
    a.color ? a.color.itemSize : 0, a.normal ? 1 : 0, a.tangent ? 1 : 0, a.uv ? 1 : 0, a.uv1 ? 1 : 0, g?.morphAttributes?.position?.length || 0, g?.morphAttributes?.normal?.length || 0,
    m.side, m.transparent ? 1 : 0, m.alphaTest > 0 ? 1 : 0, m.vertexColors ? 1 : 0, m.flatShading ? 1 : 0, m.fog ? 1 : 0, m.toneMapped ? 1 : 0, m.premultipliedAlpha ? 1 : 0, m.blending, m.forceSinglePass ? 1 : 0,
    MAPS.map((k) => m[k] ? 1 : 0).join(''), m.defines ? JSON.stringify(m.defines) : '', clean(ck)].join('|');
  let h = 0x811c9dc5, h2 = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = Math.imul(h ^ c, 0x01000193); h2 = (Math.imul(h2, 33) ^ c) | 0; }
  return (h >>> 0).toString(36) + (h2 >>> 0).toString(36).slice(-3);
}
// 表にある描き方の見本を、場に居る物と後回しの見本から一つずつ拾う
export function progPick(scene, held, list) {
  const order = (list || '').split(' ').filter(Boolean), want = new Set(order), got = new Map();
  if (!want.size) return [];
  const see = (o) => {
    if (!want.size || !o.geometry || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m) continue; const s = progSig(o, m); if (want.delete(s)) got.set(s, standIn(o, m)); }
  };
  scene.traverse(see); for (const o of held) see(o);
  return order.map((s) => got.get(s)).filter(Boolean);   // 早く要る順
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
        withSceneLights(scene, () => { while (i < pick.length && performance.now() - t < 24) { try { for (const p of compileStandIns(renderer, [pick[i]], camera, scene)) programs.add(p); } catch (e) { /* 描く時に組む */ } i++; } });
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
