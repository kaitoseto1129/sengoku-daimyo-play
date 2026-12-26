// 12/25 F72（1.11「槍が手から浮く」・Android 915 の入で残った一回：薩摩 20.2 秒の味方の槍足軽 0.139m・?f72j2=1 で入・既定は切）：
//   しなる槍は柄を三つに分け、節 j1・j2 で曲げる（units_model.js spearGeometry・flexSpear）。F24（?f24yari）は「拳より後ろの節は曲げない」を flexSpear の中で決めるが、
//   その後で柄の滑り（wpn.position.z）が書き直されるコマ（crowd_vat.js の置き直しの後に F08 が滑りを前の値へ戻す・間引きで flexSpear を飛ばすコマ）は、
//   節の曲げが前の拳の位置のまま残り、拳が曲がった節の側へ入って柄が拳から外れた（拳と握りの点は 0.04m・柄の折れ線とは 0.139m）。
//   描く直前（vatDraw の後・F85 の寄せの前）に、今の滑りで「拳より後ろの節は曲げない」をもう一度当てるだけ。拳より先の節の曲げ・形・色・ばねの値は変えない。
export const F72J2_Q = typeof location !== 'undefined' && /[?&]f72j2=1(&|$)/.test(location.search);
export const f72J2On = () => F72J2_Q || !!(globalThis.__apx && globalThis.__apx.f72j2);   // 同じコマの切／入の道具が切り替える口（URL と OR）
export const F72J2_STAT = { n: 0, fix: 0 };
export function f72J2Draw(army) {
  if (!army) return;
  const U = army.units;
  for (let i = 0, n = U.length; i < n; i++) {
    const w = U[i].wpn, F = w && w.userData.flex;
    if (!F || !F.on || !F._a || !F._b) continue;
    F72J2_STAT.n++;
    const hz = -w.position.z, a = F._a, b = F._b; let ch = false;
    if (hz > F.G.j1 - 0.05 && a.rotation.x !== 0) { a.rotation.x = 0; ch = true; }
    if (hz > F.G.j2 - 0.05 && b.rotation.x !== 0) { b.rotation.x = 0; ch = true; }
    if (ch) { a.updateMatrixWorld(true); F72J2_STAT.fix++; }
  }
}
