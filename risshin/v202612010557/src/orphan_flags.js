// 11/20 K391（kaito「遠くの地面に旗だけ刺さっている所がたくさんあり、近づくと消える。部隊のいない旗は出さない」）・K460（K285 本物の兵しか映さない）：
//   場に立つ幟（battle.js の noboriFlags）のうち、8m 内（11/30 K470。前は 30m）に生きた兵が一人もいない物は隠す。兵が来れば（備が寄れば）また出す。
//   毎コマ全部は見ず、幟を三十に分けて一コマに一組ずつ見る（一本は約半秒ごと）。?orphanflag=1 で前の見え方（全部出す）。
const OFF = typeof location !== 'undefined' && /[?&]orphanflag=1\b/.test(location.search);
import { Vector3 } from 'three';
// 11/30 K470（kaito「宙に浮く旗・旗だけ立つ所を無くす」）：30m では人のいない所に幟だけ立つ（描かずで 6 戦の見える幟の 4〜7 割が 8m 内に誰もいない）。
//   本能寺（持ち手 4.5m）にならい、8m 内に兵がいる時だけ立てる。境で点いたり消えたりしないよう、消すのは 10m 離れてから。
const R = 8, R_OFF = 10, SLICES = 30, P = new Vector3();
function nearIn(L, x, z, xl, xh, r2) {
  for (let i = 0, n = L.length; i < n; i++) {
    const u = L[i]; if (!u.alive || u.isStruct) continue;
    const p = u.pos, px = p.x; if (px <= xl || px >= xh) continue;
    const dx = px - x, dz = p.z - z; if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}
export function orphanFlagTick(b) {
  const F = b.noboriFlags, A = b.army;
  if (OFF || !F || !F.length || !A) return;
  const per = Math.ceil(F.length / SLICES), i0 = (b._ofI || 0) % F.length;
  b._ofI = i0 + per;
  const U = A.units, PK = A.parked?.length ? A.parked : null;
  for (let k = 0; k < per; k++) {
    const f = F[(i0 + k) % F.length];
    if (!f || (!f.visible && !f.userData.orphanHid)) continue;   // ほかの所が隠した旗（倒れた・燃えた）には触らない
    f.getWorldPosition(P); const x = P.x, z = P.z;   // 描かない流しでも行列を新しくして測る（舟の旗は動く）
    const r = f.userData.orphanHid ? R : R_OFF, r2 = r * r;
    // 12/01 K738：毎コマの入れ物（lists の配列・for…of）をやめて番号で読み、x の帯（r より半m 広い）の外の兵は先に外す（同じ順・同じ答え）
    const xl = x - r - 0.5, xh = x + r + 0.5;
    const near = nearIn(U, x, z, xl, xh, r2) || (PK !== null && nearIn(PK, x, z, xl, xh, r2));
    if (near) { if (f.userData.orphanHid) { f.userData.orphanHid = false; f.visible = true; } }
    else if (f.visible) { f.visible = false; f.userData.orphanHid = true; }
  }
}
