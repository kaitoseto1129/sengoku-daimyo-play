// 12/28 T7：城の束の旗（t7shirozu・t7kao・f85shiro）。?<旗>=1 で入・?try=1 の端末で入・?<旗>=0 で切。何も付けない頁では切（index.html の __k71off と同じ決まり）
// 12/29 K1794（kaito「普段にも入れて」「許す」）：確かめの済んだ旗は t7def で既定は入。?<旗>=0 で前
export function t7def(k) {
  try { return !new RegExp('[?&]' + k + '=0(&|$)').test(globalThis.location?.search || ''); } catch (e) { return false; }
}
const KITEI = new Set(['f85shiro']);   // 12/29 K1794：既定で入（本丸の天守・F85。確かめ 90 戦 誤り 0・bot 24 戦 止まり 0）
export function t7on(k) {
  try {
    const q = globalThis.location?.search || '';
    if (KITEI.has(k)) return t7def(k);
    if (new RegExp('[?&]' + k + '=1(&|$)').test(q)) return true;
    return typeof globalThis.__k71off === 'function' && !globalThis.__k71off(k);
  } catch (e) { return false; }
}
