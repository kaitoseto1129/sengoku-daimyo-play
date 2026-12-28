// 12/28 T7：城の束の旗（t7shirozu・t7kao・f85shiro）。?<旗>=1 で入・?try=1 の端末で入・?<旗>=0 で切。何も付けない頁では切（index.html の __k71off と同じ決まり）
export function t7on(k) {
  try {
    const q = globalThis.location?.search || '';
    if (new RegExp('[?&]' + k + '=1(&|$)').test(q)) return true;
    return typeof globalThis.__k71off === 'function' && !globalThis.__k71off(k);
  } catch (e) { return false; }
}
