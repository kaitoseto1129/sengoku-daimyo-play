// 12/10 クラウドせ（renraku 12/09 kaito 関ヶ原「陣には柵（馬防柵・竹束）」・kaito が送った笹尾山の石田陣跡の写真＝木の茂る高台の斜面に馬防柵と旗）
//   西軍の陣の前に馬防柵を巡らせ、柵の口の脇に竹束を立てる。
//   ・笹尾山（石田三成）：本陣の東の斜面に二段の馬防柵（麓の柵〔SEKI_FIELD.fence〕とは別。史跡の復元の柵と同じく高台の段に）
//   ・南天満山（宇喜多秀家）・北天満山（小西行長）：本陣の東の前に一段
//   ・藤川台（大谷吉継）：松尾山（南）に向けて一段（吉継は小早川の寝返りに備えて陣を固めていた）
//   どれも口を一つ空ける。柵は見た目と当たり（solidSeg）だけで、軍の struct には入れない（壊す的にしない・段の流れを変えない）。
//   ?k06saku=0 で前
import { bobosaku, takataba, solidSeg, makeSimpleBatch, finalizeSimpleBatch } from '../props.js';
import { drainSteps } from '../setup_steps.js';
import { finalizeSimpleBatchK } from '../props.js';

const OFF = /[?&]k06saku=0\b/.test(globalThis.location?.search || '');

// 柵の線（東向きの陣は +x が敵の側）。gap は線の頭からの長さで [始め, 終わり]：重なる区画（約6m）を抜いて口にする
function line(rt, batch, pts, gap) {
  const W = rt.world;
  let u0 = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 6));
    for (let j = 0; j < n; j++) {
      const a = u0 + len * j / n, b = u0 + len * (j + 1) / n;
      if (gap && b > gap[0] && a < gap[1]) continue;
      const t0 = j / n, t1 = (j + 1) / n;
      const seg = [ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1];
      bobosaku(W, seg, { batch, noTrench: true });
      solidSeg(seg[0], seg[1], seg[2], seg[3], 0.35);
    }
    u0 += len;
  }
}

// 柵の口の両脇、敵の側へ少し出して竹束を三つずつ（鉄砲の楯）
function taba(rt, x, z, nx, nz, tx, tz, half) {
  const out = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const d = half + 1.2 + k * 2.1;
    const px = x + tx * d * s + nx * 2.4, pz = z + tz * d * s + nz * 2.4;
    const m = takataba(rt.world, px, pz, Math.atan2(nx, nz) + (k - 1) * 0.08 * s);
    rt.scene.add(m); out.push(m);
  }
  return out;
}

// P：SEKI_AT と同じ物（sasao・ukitaH・konishi・otani）
export function install(...a) { return drainSteps(installK(...a)); }
export function* installK(rt, P) {
  if (OFF || !rt?.world || !P) return null;
  const batch = makeSimpleBatch();
  const E = (q, dx, dz) => [q.x + dx, q.z + dz];
  // 笹尾山：本陣の東の斜面に二段。口は本陣の正面（麓の柵の口へ下りる道）
  const S = P.sasao;
  for (const dx of [13, 24]) {
    yield 1; line(rt, batch, [E(S, dx - 2, -26), E(S, dx, -12), E(S, dx, 4), E(S, dx - 2, 20)], [19.5, 24.7]);   // 真ん中の区画（z −6.7〜−1.3）を口に
    taba(rt, S.x + dx, S.z - 4, 1, 0, 0, 1, 2.7);
  }
  // 宇喜多（南天満山）・小西（北天満山）：本陣の東に一段
  for (const [Q, dx] of [[P.ukitaH, 24], [P.konishi, 15]]) {
    yield 1; line(rt, batch, [E(Q, dx - 3, -22), E(Q, dx, -8), E(Q, dx, 8), E(Q, dx - 3, 22)], [19.7, 24.9]);   // 真ん中の区画（z −2.7〜2.7）を口に
    taba(rt, Q.x + dx, Q.z, 1, 0, 0, 1, 2.7);
  }
  // 大谷（藤川台）：南の松尾山へ向けて一段（+z が敵の側）
  const O = P.otani;
  line(rt, batch, [E(O, 24, 14), E(O, 8, 18), E(O, -10, 18), E(O, -26, 15)], [22.6, 28.4]);   // 東から西へ引く（bobosaku は進む向きの右が敵の側）。真ん中の区画（x 2〜−4）を口に
  taba(rt, O.x - 1, O.z + 18, 0, 1, 1, 0, 3);
  yield* finalizeSimpleBatchK(rt, batch);
  return batch;
}
