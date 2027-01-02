// 12/29 kaito2 T2（記憶・K1794・既定で入・?t2chij=0 で前）：詰めた ASTC の中身のうち、まだ一度も GPU へ送っていない物（まだ出ていない姿・遠い将の顔・小袖・甲冑の見本）を、JS の中で可逆に縮めて持つ。
//   縮めるのはブラウザの CompressionStream（deflate-raw・主の糸を止めない）、戻すのは three が送る時に段の data を読んだその場（下の inflate。1024×1024 で十数 ms）。
//   戻した中身は一 byte も違わない＝絵は同じ・仮の絵は出ない。元の写真から詰め直す手（一枚 210〜330ms 止まる）は採らなかった（docs/specs/t2chij_1229.md）。
//   段の物は写し（clone）と分け合うので、口は段に付ける。一度戻した段は二度と縮めない。CompressionStream の無い古い機械では何もしない。
//   量り：window.__t2chij（n 縮めた絵・mb 前・zmb 後・back 戻した段・ms・max・same/diff は ?t2chijchk=1 の時に前の中身と比べた数）
const Q = typeof location !== 'undefined' ? location.search : '';
export const T2CHIJ = !/[?&]t2chij=0(&|$)/.test(Q) && !!globalThis.CompressionStream;
const CHK = /[?&]t2chijchk=1(&|$)/.test(Q);
export const T2CHIJ_STAT = { n: 0, mb: 0, zmb: 0, back: 0, backMB: 0, ms: 0, max: 0, same: 0, diff: 0, fail: 0 };
if (T2CHIJ && typeof window !== 'undefined') window.__t2chij = T2CHIJ_STAT;
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
// 符号の表：15 bit の先読みで一度に引く（値 << 4 | 長さ）
function table(len) {
  let mx = 1; const cnt = new Uint16Array(16), next = new Uint16Array(16);
  for (const l of len) { cnt[l]++; if (l > mx) mx = l; }
  cnt[0] = 0; for (let i = 1, c = 0; i < 16; i++) { c = (c + cnt[i - 1]) << 1; next[i] = c; }
  const T = new Uint16Array(1 << mx);
  for (let s = 0; s < len.length; s++) { const l = len[s]; if (!l) continue; let c = next[l]++, r = 0; for (let i = 0; i < l; i++) { r = r << 1 | c & 1; c >>= 1; } for (let k = r; k < T.length; k += 1 << l) T[k] = s << 4 | l; }
  return { T, m: (1 << mx) - 1 };
}
let FIX = null;
// 生の deflate（RFC 1951）を戻す。n：戻した長さ（分かっている）。壊れていれば投げる
export function inflateRaw(z, n) {
  const out = new Uint8Array(n); let o = 0, p = 0, b = 0, k = 0;
  const bits = (c) => { while (k < c) { b |= z[p++] << k; k += 8; } const v = b & (1 << c) - 1; b >>>= c; k -= c; return v; };
  for (let last = 0; !last;) {
    last = bits(1); const ty = bits(2);
    if (ty === 0) { p -= k >> 3; b = k = 0; const l = z[p] | z[p + 1] << 8; p += 4; if (o + l > n || p + l > z.length) throw new Error('t2chij 長さ'); out.set(z.subarray(p, p + l), o); o += l; p += l; continue; }
    if (ty === 3) throw new Error('t2chij 型');
    let L, D;
    if (ty === 1) { if (!FIX) { const a = new Uint8Array(288); a.fill(8, 0, 144); a.fill(9, 144, 256); a.fill(7, 256, 280); a.fill(8, 280); FIX = [table(a), table(new Uint8Array(30).fill(5))]; } [L, D] = FIX; } else {
      const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, c = new Uint8Array(19); for (let i = 0; i < hc; i++) c[CO[i]] = bits(3);
      const C = table(c), a = new Uint8Array(hl + hd);
      for (let i = 0; i < a.length;) {
        while (k < 7) { b |= z[p++] << k; k += 8; }
        const e = C.T[b & C.m], l = e & 15, s = e >> 4; if (!l) throw new Error('t2chij 符号'); b >>>= l; k -= l;
        if (s < 16) a[i++] = s; else { const v = s === 16 ? a[i - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) a[i++] = v; }
      }
      L = table(a.subarray(0, hl)); D = table(a.subarray(hl));
    }
    const LT = L.T, LM = L.m, DT = D.T, DM = D.m;
    for (;;) {
      while (k < 15) { b |= z[p++] << k; k += 8; }
      const e = LT[b & LM], l = e & 15, s = e >> 4; if (!l || p > z.length + 4) throw new Error('t2chij 符号'); b >>>= l; k -= l;
      if (s < 256) { out[o++] = s; continue; }
      if (s === 256) break;
      const len = LB[s - 257] + bits(LE[s - 257]);
      while (k < 15) { b |= z[p++] << k; k += 8; }
      const f = DT[b & DM], fl = f & 15; if (!fl) throw new Error('t2chij 符号'); b >>>= fl; k -= fl;
      const d = DB[f >> 4] + bits(DE[f >> 4]); if (d > o || o + len > n) throw new Error('t2chij 距離');
      for (let i = 0; i < len; i++, o++) out[o] = out[o - d];
    }
  }
  if (o !== n) throw new Error('t2chij 長さ');
  return out;
}
const hash = (d) => { let h = 2166136261; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619); return h >>> 0; };
const same = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
const own = (o, k) => { const d = o && Object.getOwnPropertyDescriptor(o, k); return d ? d.value : undefined; };   // 口（getter）は読まない
const ALL = new Map(), DONE = new WeakSet(); let R = null, busy = false, tried = 0;
// astc_rt.js applyAstc から：詰め終えた絵を弱く覚える
export function t2chijNote(t, renderer) { R = renderer; ALL.set(new WeakRef(t), performance.now()); }
const idle = (t) => { const u = t.userData; return t.isCompressedTexture && !u.astcBusy && !u.astcAgain && !u.astcReady && !u.astcKeepData && !u.astcDropped && !u.astcKeptDrop; };
const sent = (t) => !!R.properties.get(t).__webglTexture;
async function pack(t) {
  const mm = own(t, 'mipmaps'); if (!mm || !mm.length || mm[0].width * mm[0].height > 1048576) return;
  let any = false;
  for (const m of mm) {
    const d = own(m, 'data'); if (!(d instanceof Uint8Array) || d.byteLength < 16384 || DONE.has(m)) continue;
    const z = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new globalThis.CompressionStream('deflate-raw'))).arrayBuffer());
    if (z.byteLength > d.byteLength * 0.85) { DONE.add(m); continue; }
    if (sent(t) || !idle(t) || own(t, 'mipmaps') !== mm || own(m, 'data') !== d) return;   // 縮めている間に送られた・替わった
    if ((CHK || tried < 2) && ++tried && !same(inflateRaw(z, d.byteLength), d)) { T2CHIJ_STAT.fail++; ALL.clear(); return; }   // この機械で始めの二段だけ戻して比べる（十数 ms なので毎回はしない）。違えばこの戦では縮めない
    const n = d.byteLength, h = CHK ? hash(d) : 0;
    Object.defineProperty(m, 'data', { configurable: true, enumerable: true,
      get() {
        const t0 = performance.now(), v = inflateRaw(z, n), ms = performance.now() - t0; DONE.add(m);
        Object.defineProperty(m, 'data', { value: v, writable: true, configurable: true, enumerable: true });
        T2CHIJ_STAT.back++; T2CHIJ_STAT.backMB = +(T2CHIJ_STAT.backMB + n / 1048576).toFixed(2); T2CHIJ_STAT.ms += ms; if (ms > T2CHIJ_STAT.max) T2CHIJ_STAT.max = ms;
        if (CHK) { if (hash(v) === h) T2CHIJ_STAT.same++; else T2CHIJ_STAT.diff++; }
        return v;
      },
      set(v) { Object.defineProperty(m, 'data', { value: v, writable: true, configurable: true, enumerable: true }); } });
    T2CHIJ_STAT.mb = +(T2CHIJ_STAT.mb + n / 1048576).toFixed(2); T2CHIJ_STAT.zmb = +(T2CHIJ_STAT.zmb + z.byteLength / 1048576).toFixed(2); any = true;
    await new Promise((r) => setTimeout(r, 100));   // 一段ずつ・間を空ける
  }
  if (any) T2CHIJ_STAT.n++;
}
async function sweep() {
  const b = window.__game && window.__game.battle; if (busy || !R || !b || !(b.t >= 30) || document.getElementById('loading')?.hidden === false) return;   // 始めの幕と開戦で描く絵は触らない
  busy = true;
  try {
    const now = performance.now();
    for (const [w, at] of ALL) {
      if (now - at < 20000) continue;
      const t = w.deref();
      if (t && !sent(t) && !idle(t) && now - at < 120000) continue;   // まだ詰めている間は次に見る
      ALL.delete(w);
      if (t && !sent(t) && idle(t)) await pack(t);
    }
  } catch (e) { T2CHIJ_STAT.fail++; } finally { busy = false; }
}
if (T2CHIJ && typeof window !== 'undefined') setInterval(sweep, 5000);
