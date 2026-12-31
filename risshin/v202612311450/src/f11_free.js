// 12/19 クラウド F11（K727 稲葉山の読み込みの山・?f11free・既定は切）：読み込みの間に「もう誰も読まない」配列を、片付け（GC）を待たずにその場で放す。
//   稲葉山の読み込みの山は、片付けを待つ一時の配列（配列の外の置き場 約 300MB）が開戦 2 秒まで積もった所（docs/status/k727/f11_loadpeak_1219.md）。
//   放し方：ArrayBuffer.prototype.transfer(0) で元の置き場を切り離す（中身はその場で返る。iOS 17.4・Chrome 114 から）。
//   放すのは、配列を属性から外して読み直しの道（GPU から読み戻す・束から写し戻す・溶接した形から広げ直す）に替えた直後の古い配列だけ。
//   ?f11free=probe：放さずに弱い参照で覚え、後で片付けの後に生き残った物（ほかの誰かが配列を直に持っている＝放すと壊れる物）を数える（window.__f11free.alive()）。
const m = typeof location !== 'undefined' && location.search.match(/[?&]f11free=(1|probe)(&|$)/);
export const F11FREE = m ? m[1] : '';
const ST = { n: {}, mb: {}, skip: {}, cand: {} };
if (F11FREE && typeof window !== 'undefined') window.__f11free = Object.assign(ST, {
  alive() { const o = {}; for (const k in ST.cand) { let n = 0, by = 0; for (const [w, b] of ST.cand[k]) if (w.deref()) { n++; by += b; } o[k] = { n, of: ST.cand[k].length, mb: +(by / 1048576).toFixed(1), allMb: +(ST.cand[k].reduce((s, x) => s + x[1], 0) / 1048576).toFixed(1) }; } return o; },
});
// arr を放す（放した時 true）。arr が置き場の一部だけを指す・置き場が小さい・transfer が無い時は放さない
export function f11Free(arr, site) {
  if (!F11FREE || !arr || !ArrayBuffer.isView(arr)) return false;
  const b = arr.buffer;
  if (!b || b.detached || typeof b.transfer !== 'function' || arr.byteOffset !== 0 || arr.byteLength !== b.byteLength || b.byteLength < 4096) { ST.skip[site] = (ST.skip[site] || 0) + 1; return false; }
  if (F11FREE === 'probe') { (ST.cand[site] ||= []).push([new WeakRef(arr), b.byteLength]); return false; }
  const by = b.byteLength;
  try { b.transfer(0); } catch (e) { ST.skip[site] = (ST.skip[site] || 0) + 1; return false; }   // 切り離せない置き場（WebAssembly の記憶など）は放さない
  ST.n[site] = (ST.n[site] || 0) + 1; ST.mb[site] = +(((ST.mb[site] || 0) + by / 1048576)).toFixed(1);
  return true;
}
