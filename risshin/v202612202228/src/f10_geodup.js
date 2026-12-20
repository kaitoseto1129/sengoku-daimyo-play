// 12/19 クラウド F10（K564・?f10geodup=1・既定は切）：中身（配列の値）が一つ残らず同じ形・配列を、作る所ごとの表（ns）の中だけで分け合う。
//   描く三角・色・番号は同じ＝画素は同じ（止めた場面で同じ中身の形へ付け替えて描き比べ 0 画素・_f10_detpx.mjs SWAP=1）。後から作った方は捨てる。
//   分け合うのは「作った後に中身を書き換えない」作り置きの出口だけ（馬具の溶接した形・馬上の前腕の写し）。元の形（遠近の段の手放し・作り直しのある lazy の形）とは分け合わない。
export const F10GEODUP = typeof location !== 'undefined' && /[?&]f10geodup=1(&|$)/.test(location.search);
export const GEO_DUP_STAT = { hit: 0, miss: 0, bytes: 0, attrHit: 0, attrBytes: 0 };
if (typeof window !== 'undefined') window.__f10geodup = GEO_DUP_STAT;
const NS = new Map();   // ns → { geo: Map(印 → WeakRef(形)), attr: Map(印 → WeakRef(BufferAttribute)) }
const table = (ns) => { let t = NS.get(ns); if (!t) NS.set(ns, t = { geo: new Map(), attr: new Map() }); return t; };
function hashArr(h, a) {
  const u = a.byteOffset & 3 || a.byteLength & 3 ? new Uint8Array(a.buffer, a.byteOffset, a.byteLength) : new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2);
  h = Math.imul(h ^ a.length ^ (a.BYTES_PER_ELEMENT << 24), 16777619);
  for (let j = 0; j < u.length; j++) h = Math.imul(h ^ u[j], 16777619);
  return h;
}
function sameArr(a, b) {
  if (a === b) return true;
  if (!a || !b || a.constructor !== b.constructor || a.length !== b.length) return false;
  for (let j = 0; j < a.length; j++) if (a[j] !== b[j] && !(a[j] !== a[j] && b[j] !== b[j])) return false;
  return true;
}
function arrays(g) {
  const L = [];
  for (const k of Object.keys(g.attributes).sort()) { const a = g.attributes[k]; if (!a || a.isInterleavedBufferAttribute || !a.array) return null; L.push(k + a.itemSize + (a.normalized ? 'n' : '') + (a.isInstancedBufferAttribute ? 'i' : ''), a.array); }
  if (g.index) L.push('index', g.index.array);
  return L;
}
// 形の全部が同じなら先の形を返す。attrs：形が違っても配列が同じ属性は先の BufferAttribute を分け合う（同じ ns の中だけ）
export function geoDedup(g, ns, attrs = false) {
  if (!F10GEODUP || !g || !g.isBufferGeometry || g.groups.length || g.morphAttributes.position || g.isInstancedBufferGeometry) return g;
  const L = arrays(g); if (!L) return g;
  const T = table(ns);
  let h = 2166136261; for (let i = 0; i < L.length; i += 2) h = hashArr(h, L[i + 1]);
  const key = (h >>> 0) + ':' + L.map((x, i) => i & 1 ? x.length : x).join(',');
  const f = T.geo.get(key)?.deref();
  if (f && f !== g) {
    const M = arrays(f);
    let same = M && M.length === L.length;
    for (let i = 0; same && i < L.length; i += 2) same = L[i] === M[i] && sameArr(L[i + 1], M[i + 1]);
    if (same && (!!g.boundingSphere === !!f.boundingSphere)) { GEO_DUP_STAT.hit++; for (let i = 1; i < L.length; i += 2) GEO_DUP_STAT.bytes += L[i].byteLength; g.dispose(); return f; }
  }
  GEO_DUP_STAT.miss++; T.geo.set(key, new WeakRef(g));
  if (attrs) for (const k of Object.keys(g.attributes)) {
    const a = g.attributes[k]; if (!a.array || a.isInterleavedBufferAttribute || a.array.byteLength < 1024) continue;
    const ak = k + a.itemSize + (a.normalized ? 'n' : '') + ':' + (hashArr(2166136261, a.array) >>> 0) + ':' + a.array.length;
    const fa = T.attr.get(ak)?.deref();
    if (fa && fa !== a && fa.itemSize === a.itemSize && fa.normalized === a.normalized && fa.constructor === a.constructor && sameArr(fa.array, a.array)) { GEO_DUP_STAT.attrHit++; GEO_DUP_STAT.attrBytes += a.array.byteLength; g.attributes[k] = fa; }
    else T.attr.set(ak, new WeakRef(a));
  }
  // 番号（index）も同じ：中身が一つ残らず同じ番号の入れ物は先の物を分け合う（12/19 馬具の番号 0.7MB）
  if (attrs && g.index && g.index.array && g.index.array.byteLength >= 1024) {
    const a = g.index, ak = 'index:' + a.array.constructor.name + ':' + (hashArr(2166136261, a.array) >>> 0) + ':' + a.array.length;
    const fa = T.attr.get(ak)?.deref();
    if (fa && fa !== a && fa.constructor === a.constructor && fa.array.constructor === a.array.constructor && sameArr(fa.array, a.array)) { GEO_DUP_STAT.attrHit++; GEO_DUP_STAT.attrBytes += a.array.byteLength; g.index = fa; }
    else T.attr.set(ak, new WeakRef(a));
  }
  return g;
}
// 属性と番号だけ（形の全部は分け合わない）：位置・法線は分け合わない（形ごとに違い、後で書き換える事がある）。表情の差（morph）のある形にも使える。
//   中身が一つ残らず同じ属性（uv・骨の番号と重み・番号など）は同じ ns の先の物を分け合う（12/19 顔の形の写しの番号・uv）
export function shareAttrs(g, ns, skip = ['position', 'normal']) {
  if (!F10GEODUP || !g || !g.isBufferGeometry) return g;
  const T = table(ns);
  const one = (a, name) => {
    if (!a || !a.array || a.isInterleavedBufferAttribute || a.array.byteLength < 1024) return a;
    const ak = name + a.itemSize + (a.normalized ? 'n' : '') + ':' + a.array.constructor.name + ':' + (hashArr(2166136261, a.array) >>> 0) + ':' + a.array.length;
    const fa = T.attr.get(ak)?.deref();
    if (fa && fa !== a && fa.itemSize === a.itemSize && fa.normalized === a.normalized && fa.constructor === a.constructor && fa.array.constructor === a.array.constructor && sameArr(fa.array, a.array)) { GEO_DUP_STAT.attrHit++; GEO_DUP_STAT.attrBytes += a.array.byteLength; return fa; }
    T.attr.set(ak, new WeakRef(a)); return a;
  };
  for (const k of Object.keys(g.attributes)) { if (skip.includes(k)) continue; const a = g.attributes[k], b = one(a, k); if (b !== a) g.attributes[k] = b; }
  if (g.index) { const b = one(g.index, 'index'); if (b !== g.index) g.index = b; }
  return g;
}
