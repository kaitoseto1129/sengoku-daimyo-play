// K1912（aimi 12/31「すぐに画面が変わらないことある」）：古い 3D の文脈を捨てる（forceContextLoss）のは重い（この箱で 1.1 秒）。
//   次の画面が一コマ描かれてから捨てる。皆の片付けがここを通る。?k1912=0 で前（その場で捨てる）
const OFF = typeof location === 'undefined' || /[?&]k1912=0(&|$)/.test(location.search);
export function tsugiNoKoma(fn) {
  if (OFF || document.hidden) return fn();
  let done = false; const go = () => { if (done) return; done = true; fn(); };
  requestAnimationFrame(() => setTimeout(go, 0));
  setTimeout(go, 1000);   // 画面が裏へ回ってコマが来ない時の控え
}
