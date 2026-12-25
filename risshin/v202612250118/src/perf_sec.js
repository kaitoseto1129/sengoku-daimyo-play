// 12/11 改修26（docs/specs/perf_audit_1211.md 26章）全ステージ自動 Profiler の芯。
// 普段は PSEC.on=false で、psB は 0 を返し psE は何もしない（遊びの重さは増えない）。
// prototype/tools/stage_prof.mjs が window.__psec.on=1 にして、コマごとに acc（部位ごとの ms の和）と n（呼ばれた回数）を刈り取る。
// 外から包めない物（模様の関数＝gpuGcTick・memGuardTick・筋書き・bodiesWorkerTick・prepareQuality）だけ、ここで測る。
export const PSEC = { on: false, acc: Object.create(null), n: Object.create(null) };
if (typeof window !== 'undefined') window.__psec = PSEC;
export function psB() { return PSEC.on ? performance.now() : 0; }
export function psE(name, t0) {
  if (!t0) return;
  PSEC.acc[name] = (PSEC.acc[name] || 0) + performance.now() - t0;
  PSEC.n[name] = (PSEC.n[name] || 0) + 1;
}
