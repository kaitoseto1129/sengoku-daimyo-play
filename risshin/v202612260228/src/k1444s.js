// K1444 史実の照らしの直し（docs/status/shijitsu_aimi_1225.md）。?try=1 の時だけ効く。?k1444s=0 で前。
export function k1444s() {
  const q = globalThis.location?.search || '';
  return /[?&]try=1(&|$)/.test(q) && !/[?&]k1444s=0(&|$)/.test(q);
}
