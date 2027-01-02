// 小田原征伐　見届けの段の絵（K1756-113・12/29）。文句表「951〜1156 秒の 9 枚がほぼ同じ絵」：門に扉が無く、出る列は遠く、城の様子は 60 秒ずっと同じだった。
//   字は使わず、城が開いていく順を絵で見せる：門の扉が内へ開く → 出る列が一組ずつ北条の幟を持って出て、座る時に幟を下ろす → 総構えの内に片付けの煙が一筋ずつ上がる。
//   幟は地面に刺さない（kaito 12/03「旗は必ず人とセット」）：列の生まれる所に置き、共通の決まり（orphan_flags.js）が同じ家の兵に持たせる。
//   煙は今ある煙の柱に乗る。兵の数・段の決め・任務の札は触らない。12/29 司令塔の決めで既定は入・?k1756oda=0 で前
import * as THREE from 'three';
export const ON = !/[?&]k1756oda=0(&|$)/.test(globalThis.location?.search || '');
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const SMOKE = [[9, 16, -148, 1.1], [20, 26, -164, 1.3], [31, 6, -138, 1]];   // [秒, x, z, 太さ]：門の左の空に見える総構えの内

// 場を組む時に一度だけ。D＝{ nobori, HON, mat }
export function place(rt, D) {
  if (!ON) return;
  const W = rt.world, { HON } = D, M = { leaf: [], smoke: 0, nobori: D.nobori, flags: new Map() };
  // 扉：内へ開く板戸二枚（形は一つを使い回す）。奥の木の色が白く飛ばないよう、暗い木目の色を掛ける
  const gx = HON.x0 + 6, gz = HON.z1 - 1.4, w = 2.45, h = 3.5, g = new THREE.BoxGeometry(w, h, 0.14); g.translate(w / 2, h / 2, 0);
  const mat = D.mat.clone(); mat.color.setHex(0x5a4632);
  const y = Math.min(W.heightAt(gx, gz), W.heightAt(gx - 2, gz), W.heightAt(gx + 2, gz));
  for (const s of [-1, 1]) { const m = new THREE.Mesh(g, mat); m.position.set(gx + s * w, y, gz + 0.3); m.rotation.y = s < 0 ? 0 : Math.PI; m.userData.r0 = m.rotation.y; m.userData.s = s; m.castShadow = true; m.userData.noMerge = m.userData.noFreeze = true; m.visible = false; rt.scene.add(m); M.leaf.push(m); }
  rt.flags.mito = M;
}
export function begin(rt) { const M = rt.flags.mito; if (M && M.t0 == null) M.t0 = rt.t; }
// 出る列が生まれた時（kaijo.js）：先頭に幟を一本。持たせるのは共通の決まり
export function column(rt, g) {
  const M = rt.flags.mito; if (!M) return;
  const u = g.units.find((q) => q.alive && !q.gone); if (!u) return;
  const n = M.nobori(rt.world, u.pos.x + 0.4, u.pos.z, 'hojo', 5); if (!n) return;
  rt.scene.add(n); M.flags.set(g, n);
}
// 毎コマ（tenka.js の tick の後）。済んだら何もしない
export function tick(rt) {
  const M = rt.flags.mito; if (!M || M.done) return;
  // 扉は使いの段（官兵衛が城へ歩く）から描く：それまでは門へ近づけず、二枚の描きと影が戦の初めから毎コマ乗っていた
  if (!M.shut && (rt.flags.envoy || M.t0 != null)) { M.shut = true; for (const m of M.leaf) m.visible = true; }
  if (M.t0 == null) return;
  const t = rt.t - M.t0;
  { const k = ease((t - 0.8) / 4.2); for (const m of M.leaf) m.rotation.y = m.userData.r0 + (m.userData.s < 0 ? 1 : -1) * k * 1.75; }
  while (M.smoke < SMOKE.length && t >= SMOKE[M.smoke][0]) { const [, x, z, size] = SMOKE[M.smoke++]; rt.world.addSmokeColumn?.(x, rt.world.heightAt(x, z) + 2, z, { size, black: true }); }
  // 列が座ったら幟を下ろす（隠した幟は共通の決まりも触らない）
  for (const [g, n] of M.flags) if (g.seated || g.surrendered) { const u = n.userData.k2Holder; if (u) u._k2Flag = null; n.userData.k2Holder = null; n.userData.orphanHid = false; n.visible = false; M.flags.delete(g); }
  if (t > 60 && !M.flags.size && M.smoke >= SMOKE.length) M.done = true;
}
