// 12/29 K1820（docs/manabi/keiryo_an_1229.md の 4「形を詰めた形で持つ」・?k1820vp=1 で入・=0 で前）：頂点の向き（normal）と色（color・col2）を GPU の中だけ 4 バイト（10 ビット×3）で持つ。
//   32 ビットの小数 3 つ（12 バイト）のまま送られる形が本能寺で向き 13.5MB・色 8.0MB あった。形を作る所は何十もあるので直さず、皆が通る GL の送り口一つで詰める。
//   上から見た入れ物は今まで通りの小数：送る（bufferData・bufferSubData）時に詰め、読む（getBufferSubData）時に小数へ戻し、写す（copyBufferSubData）時は番地を直し、描く時の口（vertexAttribPointer）だけ型を替える。
//   4 バイトちょうどなので iPhone の Safari（ANGLE の Metal。4 の倍数でない刻みは裏でもう一つ写しを作る）でも写しが増えない。
//   詰めないもの：描き替える形（Static でない）・長さが 1 でない向き・0〜1 を外れる色・3 つ組でない物・ほかの名でも使う配列。
export const VPACK_STAT = { n: 0, mb: 0, ms: 0, 書き足し: 0, 読み戻し: 0, 写し: 0, 写し直し: 0, はみ出し: 0, 断り: 0 };
const KIND = { normal: 1, color: 2, col2: 2 };
export function installVpack(THREE, gl) {
  if (!gl || typeof gl.copyBufferSubData !== 'function' || typeof gl.getBufferSubData !== 'function' || gl.__vpack) return false;
  gl.__vpack = true; if (typeof window !== 'undefined') window.__vpack = VPACK_STAT;
  const kinds = new WeakMap();   // 配列 → 1 向き・2 色・0 ほかの名でも使う
  const GP = THREE.BufferGeometry.prototype, setAttr = GP.setAttribute;
  GP.setAttribute = function (name, a) {
    if (a && !a.isInterleavedBufferAttribute) {
      const d = Object.getOwnPropertyDescriptor(a, 'array'), v = d && d.value;   // 手放した写しの口（読み戻し）は踏まない
      if (v instanceof Float32Array) {
        const k = a.itemSize === 3 && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage ? KIND[name] || 0 : 0, o = kinds.get(v);
        if (k || o !== undefined) kinds.set(v, o === undefined || o === k ? k : 0);
      }
    }
    return setAttr.call(this, name, a);
  };
  const raw = {}; for (const k of ['bindBuffer', 'bufferData', 'bufferSubData', 'getBufferSubData', 'copyBufferSubData', 'vertexAttribPointer', 'deleteBuffer']) raw[k] = gl[k].bind(gl);
  const AB = gl.ARRAY_BUFFER, at = new Map(), packed = new WeakMap(), blank = new WeakMap();   // at：今どの口に何が結んであるか
  gl.bindBuffer = (t, b) => { at.set(t, b); return raw.bindBuffer(t, b); };
  gl.deleteBuffer = (b) => { for (const [t, x] of at) if (x === b) at.set(t, null); return raw.deleteBuffer(b); };
  const ok = (v, k) => {
    if (k === 2) { for (let i = 0; i < v.length; i++) if (!(v[i] >= 0 && v[i] <= 1)) return false; return true; }
    for (let i = 0; i + 2 < v.length; i += 3) { const q = v[i] * v[i] + v[i + 1] * v[i + 1] + v[i + 2] * v[i + 2]; if (!(q > 0.9 && q < 1.1) && q !== 0) return false; }
    return true;
  };
  // v の s 番目から n 個（三つ組の頭から）を詰める
  const enc = (v, s, n, k) => {
    const o = new Uint32Array(n / 3);
    for (let i = 0, j = s; i < o.length; i++, j += 3) {
      let x = v[j], y = v[j + 1], z = v[j + 2];
      if (k === 1) {
        const m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)); if (m > 1 || m > 0 && m < 0.5) { x /= m; y /= m; z /= m; if (m > 1.05 || m < 0.5) VPACK_STAT.はみ出し++; }   // 向きだけが要るので長さは直してよい
        o[i] = (Math.round(x * 511) & 1023) | (Math.round(y * 511) & 1023) << 10 | (Math.round(z * 511) & 1023) << 20;
      } else {
        if (x > 1 || y > 1 || z > 1 || x < 0 || y < 0 || z < 0) VPACK_STAT.はみ出し++;
        o[i] = Math.round(Math.min(1, Math.max(0, x)) * 1023) | Math.round(Math.min(1, Math.max(0, y)) * 1023) << 10 | Math.round(Math.min(1, Math.max(0, z)) * 1023) << 20;
      }
    }
    return o;
  };
  const dec1 = (u, c, k) => { const q = (u >>> c * 10) & 1023; return k === 1 ? Math.max(-1, (q > 511 ? q - 1024 : q) / 511) : q / 1023; };
  gl.bufferData = function (t, d, usage) {
    if (t !== AB) return raw.bufferData(...arguments);
    const b = at.get(AB); packed.delete(b); blank.delete(b);
    if (typeof d === 'number') { if (b) blank.set(b, [d, usage]); return raw.bufferData(t, d, usage); }
    const k = b && usage === gl.STATIC_DRAW && arguments.length === 3 && d instanceof Float32Array && d.length % 3 === 0 && kinds.get(d);
    if (k) {
      const t0 = performance.now(), good = ok(d, k);
      if (good) { const o = enc(d, 0, d.length, k); raw.bufferData(t, o, usage); packed.set(b, { k, n: d.length }); VPACK_STAT.n++; VPACK_STAT.mb += (d.length * 4 - o.byteLength) / 1048576; } else VPACK_STAT.断り++;
      VPACK_STAT.ms += performance.now() - t0; if (good) return undefined;
    }
    return raw.bufferData(...arguments);
  };
  // 小数で数えた番地（off バイト）から v[s..s+n) を書く。三つ組の途中から始まる・終わる時は、今ある中身と合わせる
  const write = (t, p, off, v, s, n) => {
    const e = off / 4, h = e % 3, r = (h + n) % 3;
    if (!h && !r) return raw.bufferSubData(t, e / 3 * 4, enc(v, s, n, p.k));
    const e0 = e - h, m = h + n + (r ? 3 - r : 0), f = new Float32Array(m); read(t, p, e0 * 4, f, 0, m); f.set(v.subarray(s, s + n), h);
    return raw.bufferSubData(t, e0 / 3 * 4, enc(f, 0, m, p.k));
  };
  const read = (t, p, off, out, s, n) => {
    const e = off / 4, i0 = Math.floor(e / 3), i1 = Math.ceil((e + n) / 3), u = new Uint32Array(i1 - i0); raw.getBufferSubData(t, i0 * 4, u);
    for (let j = 0; j < n; j++) { const q = e + j, i = Math.floor(q / 3); out[s + j] = dec1(u[i - i0], q - i * 3, p.k); }
  };
  gl.bufferSubData = function (t, off, d, s = 0, n = 0) {
    const b = at.get(t), p = packed.get(b); if (!p) { if (b) blank.delete(b); return raw.bufferSubData(...arguments); }
    VPACK_STAT.書き足し++; return write(t, p, off, d, s, n || d.length - s);
  };
  gl.getBufferSubData = function (t, off, d, s = 0, n = 0) {
    const p = packed.get(at.get(t)); if (!p) return raw.getBufferSubData(...arguments);
    VPACK_STAT.読み戻し++; return read(t, p, off, d, s, n || d.length - s);
  };
  gl.copyBufferSubData = function (rt, wt, ro, wo, by) {
    const rb = at.get(rt), wb = at.get(wt), a = packed.get(rb); let b = packed.get(wb);
    if (!a && !b) { if (wb) blank.delete(wb); return raw.copyBufferSubData(rt, wt, ro, wo, by); }
    // 大きさだけ取った空の入れ物（束を広げる時）へ詰めた物を写す：入れ物も詰めた形で取り直す
    const bl = blank.get(wb); if (a && !b && bl && wt === AB && bl[0] % 12 === 0) { raw.bufferData(wt, bl[0] / 3, bl[1]); packed.set(wb, b = { k: a.k, n: bl[0] / 4 }); blank.delete(wb); }
    if (a && b && a.k === b.k && ro % 12 === 0 && wo % 12 === 0 && by % 12 === 0) { VPACK_STAT.写し++; return raw.copyBufferSubData(rt, wt, ro / 3, wo / 3, by / 3); }
    // 片方だけ詰めた形：読んで書き直す（待ちになるので数える）
    VPACK_STAT.写し直し++; const f = new Float32Array(by / 4); gl.getBufferSubData(rt, ro, f); gl.bufferSubData(wt, wo, f);
    return undefined;
  };
  gl.vertexAttribPointer = function (i, size, type, nor, stride, off) {
    const p = type === gl.FLOAT && packed.get(at.get(AB)); if (!p) return raw.vertexAttribPointer(i, size, type, nor, stride, off);
    return raw.vertexAttribPointer(i, 4, p.k === 1 ? gl.INT_2_10_10_10_REV : gl.UNSIGNED_INT_2_10_10_10_REV, true, (stride || 12) / 3, off / 3);
  };
  return true;
}
