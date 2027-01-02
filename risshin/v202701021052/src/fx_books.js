// K2011（JP106 上位7）：煙・炎・土煙・血の四枚のコマの絵（4×4・prototype/tools/fx_books.py で自前に焼いた物）。
//   既定は切。?k2011fx=1 で使う。絵は遊ぶ間ずっと一枚ずつ（戦ごとに読み直さない）。届くまでは uBook=0 で今の絵のまま。
import * as THREE from 'three';
export const K2011FX = typeof location !== 'undefined' && /[?&]k2011fx=1(&|$)/.test(location.search);
const BOOKS = {};
export function fxBook(name) {
  let B = BOOKS[name];
  if (!B) {
    B = BOOKS[name] = { book: { value: null }, uBook: { value: 0 } };
    const tex = new THREE.TextureLoader().load(new URL(`../assets/tex/fx_${name}.png`, import.meta.url).href, (t) => { B.book.value = t; B.uBook.value = 1; });
    tex.colorSpace = THREE.NoColorSpace;   // 色はそれぞれの描き手で作る
  }
  return B;
}
