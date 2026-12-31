// 12/29 K1801（上位十の外で見つけた物・司令塔 04:52 UTC）：まだ一度も GPU へ送っていない写真の絵（詰めた ASTC は出来ている）が、元の生の絵（ImageBitmap・4 byte/px）も持ち続けている。
//   本能寺 20MB・桶狭間 12MB。JS の山にも GL の数にも入らない。送る中身は ASTC なので、元は作り直しの時にしか要らない。
//   送った後の元は f10_texfree.js が手放している（作り直しの元＝JPEG の Blob は覚えておく）。ここは送る前の物も同じ印に替えられるよう、絵を弱く覚えるだけ（手放すのは f10_texfree.js の見回り）。
//   元の画素を後で読む所（頂点の色を引く k697_body.js・humans_crowd_body.js）は、手放す前に読み終えさせる（namaYomi）。量り：window.__k1801.nama。?k1801b=0 で前
export const NAMA_ON = typeof location === 'undefined' || !/[?&]k1801b=0(&|$)/.test(location.search);
export const NAMA = { on: NAMA_ON, n: 0, mb: 0, wait: 0, noSrc: 0 };
if (typeof window !== 'undefined') (window.__k1801 ||= {}).nama = NAMA;
export const NAMA_SRC = new Map();   // 元（Source）の弱い参照 → { at, texs:Set<WeakRef<Texture>> }
const OF = new WeakMap();
export function namaNote(t) {
  if (!NAMA_ON || !t || !t.source) return;
  const s = t.source; let e = OF.get(s);
  if (!e) { e = { at: 0, texs: new Set(), seen: new WeakSet() }; OF.set(s, e); NAMA_SRC.set(new WeakRef(s), e); }
  e.at = performance.now(); if (!e.seen.has(t)) { e.seen.add(t); e.texs.add(new WeakRef(t)); }
}
const YOMI = [];
export const namaYomi = (f) => { YOMI.push(f); };
export function namaYomu() { for (const f of YOMI) { try { f(); } catch (e) { /* まだ読めない物は前の通り */ } } }
