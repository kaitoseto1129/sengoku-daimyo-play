// 12/11 改修17 t45：Battle.update の中の部品ごとの時間を見る（docs/specs/perf_audit_1211.md 21章）。
//   ふだんは切ってある（印の所は真偽を一つ見るだけ）。window.__subprof = true（または ?subprof）で、一コマの中の印から印までの ms を部品の名で足す。
//   subProfReport() で一コマあたりの平均・最大（重い順）。
//   周波数の組：subEvery(rt, 鍵, 回/秒, dt) は、その回数に一度だけ真を返し、溜まった dt を rt._subDt[鍵] に置く（遅れても一度しか回さない＝取り戻しの重ね回しをしない）
export const SP = { on: false, last: 0, frames: 0, ms: Object.create(null), max: Object.create(null), cur: Object.create(null) };
try { SP.on = typeof location !== 'undefined' && /[?&]subprof\b/.test(location.search); } catch (e) { SP.on = false; }

export function subBegin() {
  if (!(SP.on || (typeof window !== 'undefined' && window.__subprof))) { SP.active = false; return; }
  SP.active = true; SP.frames++; SP.last = performance.now();
  for (const k in SP.cur) SP.cur[k] = 0;
}
export function subMark(name) {
  if (!SP.active) return;
  const t = performance.now(), d = t - SP.last;
  SP.last = t;
  SP.ms[name] = (SP.ms[name] || 0) + d;
  SP.cur[name] = (SP.cur[name] || 0) + d;
}
export function subEnd() {
  if (!SP.active) return;
  for (const k in SP.cur) if (SP.cur[k] > (SP.max[k] || 0)) SP.max[k] = SP.cur[k];
  SP.active = false;
}
export function subProfReset() { SP.frames = 0; SP.ms = Object.create(null); SP.max = Object.create(null); SP.cur = Object.create(null); }
export function subProfReport() {
  const n = Math.max(1, SP.frames);
  return Object.keys(SP.ms).map((k) => ({ name: k, avg: +(SP.ms[k] / n).toFixed(3), max: +(SP.max[k] || 0).toFixed(3) }))
    .sort((a, b) => b.avg - a.avg);
}

// 回/秒の組：その鍵の dt を溜め、1/hz を越えたら真（溜めた dt は rt._subDt[鍵]。遅れが重なっても一度だけ）
export function subEvery(rt, key, hz, dt) {
  const A = rt._subAcc || (rt._subAcc = Object.create(null)), D = rt._subDt || (rt._subDt = Object.create(null));
  const a = (A[key] || 0) + dt;
  if (a + 1e-6 < 1 / hz) { A[key] = a; return false; }
  D[key] = Math.min(a, 0.25); A[key] = 0;
  return true;
}
