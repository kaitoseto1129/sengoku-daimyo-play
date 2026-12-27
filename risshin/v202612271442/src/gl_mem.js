// 12/01 K564：WebGL の本当の持ち物（絵・形の束・描き先）をバイトで数える。
//   実機の WebContent は 1.6GB（JetsamEvent 14:36）なのに、形の配列は 200MB しか数えていなかった。残りの持ち主を測るため、
//   WebGL の upload の呼び出し（texImage2D・texStorage2D・compressedTexImage2D・bufferData・renderbufferStorage）を横で数える。
//   全ての WebGL の文脈（本の描き手・下見・室内の絵描き）を合わせて数え、文脈の数も残す。描き方は変えない。
import { F84DOM } from './f84_leak.js';
export const GL_MEM = { tex: 0, buf: 0, rb: 0, texN: 0, bufN: 0, rbN: 0, ctx: 0, on: false };
const TEX = new Map();   // WebGLTexture → { b: 合計, lv: Map(面と段 → バイト), w, h, f }
const BUF = new Map();   // WebGLBuffer → バイト
const RB = new Map();    // WebGLRenderbuffer → バイト
// 12/27 F84 ?f84dom=1：物ごとに作った文脈を覚え、文脈を失った時（WEBGL_lose_context.loseContext・webglcontextlost）にその文脈の物を数えから外す。
//   外さないと、捨てた文脈の WebGLTexture を鍵に持ち続け、絵→文脈→canvas→会話の札が残り、GL の数えも多く出る
const OWN = F84DOM ? new Map() : null;   // 鍵（WebGLTexture・Buffer・Renderbuffer）→ 文脈
let curGl = null;
function purgeLost() {
  if (!OWN) return;
  for (const [k, gl] of OWN) {
    let lost = false; try { lost = gl.isContextLost(); } catch (e) { lost = true; }
    if (!lost) continue;
    OWN.delete(k);
    const e = TEX.get(k); if (e) { GL_MEM.tex -= e.b; GL_MEM.texN--; TEX.delete(k); continue; }
    const b = BUF.get(k); if (b != null) { GL_MEM.buf -= b; GL_MEM.bufN--; BUF.delete(k); continue; }
    const r = RB.get(k); if (r != null) { GL_MEM.rb -= r; GL_MEM.rbN--; RB.delete(k); }
  }
}
export const F84DOM_STAT = { purged: 0 };
const BPP = { 0x8058: 4, 0x1908: 4, 0x8051: 4, 0x1907: 4, 0x8229: 1, 0x1903: 1, 0x822B: 2, 0x8227: 2, 0x881A: 8, 0x8814: 16, 0x822D: 2, 0x822E: 4, 0x8230: 8, 0x881B: 8, 0x8815: 16,
  0x88F0: 4, 0x81A6: 4, 0x8CAC: 4, 0x81A5: 2, 0x8CAD: 8, 0x1902: 4, 0x8C43: 4, 0x8D62: 2, 0x8056: 2, 0x8057: 2, 0x8C3A: 4, 0x8C3D: 4, 0x8059: 4 };
const bpp = (f) => BPP[f] || 4;
// 縮めた絵（ASTC・ETC・S3TC・BC7）は区画ごとのバイト（texStorage2D は形式から数える）
const ASTC = [[4, 4], [5, 4], [5, 5], [6, 5], [6, 6], [8, 5], [8, 6], [8, 8], [10, 5], [10, 6], [10, 8], [10, 10], [12, 10], [12, 12]];
function texBytes(f, w, h) {
  const i = f >= 0x93D0 && f <= 0x93DD ? f - 0x93D0 : f >= 0x93B0 && f <= 0x93BD ? f - 0x93B0 : -1;
  if (i >= 0) { const [bw, bh] = ASTC[i]; return Math.ceil(w / bw) * Math.ceil(h / bh) * 16; }
  const half = f === 0x83F0 || f === 0x83F1 || f === 0x8C4C || f === 0x8C4D || f === 0x9274 || f === 0x9275 || f === 0x9276 || f === 0x9277 || f === 0x9270 || f === 0x9271 || f === 0x8D64;
  const one = f === 0x83F2 || f === 0x83F3 || f === 0x8C4E || f === 0x8C4F || f === 0x9278 || f === 0x9279 || f === 0x9272 || f === 0x9273 || f === 0x8E8C || f === 0x8E8D || f === 0x8E8E || f === 0x8E8F;
  if (half) return Math.ceil(w / 4) * Math.ceil(h / 4) * 8;
  if (one) return Math.ceil(w / 4) * Math.ceil(h / 4) * 16;
  return w * h * bpp(f);
}
function install(P) {
  if (!P || P.__glMem) return; P.__glMem = true;
  const st = new WeakMap();   // 文脈 → { unit, tex: {unit: {2D,CUBE,3D,ARR}}, buf: {target: buf}, rb }
  const S = (gl) => { let s = st.get(gl); if (!s) { s = { unit: 0, tex: [], buf: {}, rb: null }; st.set(gl, s); GL_MEM.ctx++; } return s; };
  const kind = (t) => (t >= 0x8515 && t <= 0x851A ? 0x8513 : t);   // 立方体の面 → 立方体
  const bound = (gl, t) => { const s = S(gl); return s.tex[s.unit]?.[kind(t)]; };
  const setLv = (tex, key, b, w, h, f) => {
    if (!tex) return; let e = TEX.get(tex); if (!e) { e = { b: 0, lv: new Map(), w: 0, h: 0, f: 0 }; TEX.set(tex, e); GL_MEM.texN++; if (OWN && curGl) OWN.set(tex, curGl); }
    const old = e.lv.get(key) || 0; e.lv.set(key, b); e.b += b - old; GL_MEM.tex += b - old;
    if (w * h >= e.w * e.h) { e.w = w; e.h = h; e.f = f; }
  };
  const wrap = (name, fn) => { const o = P[name]; if (typeof o !== 'function') return; P[name] = function (...a) { try { if (OWN) curGl = this; fn.call(this, a); } catch (e) { /* 数え違いで描きを止めない */ } return o.apply(this, a); }; };
  wrap('activeTexture', function (a) { S(this).unit = a[0] - 0x84C0; });
  wrap('bindTexture', function (a) { const s = S(this); (s.tex[s.unit] || (s.tex[s.unit] = {}))[a[0]] = a[1]; });
  wrap('texImage2D', function (a) {
    let w, h, f = a[2];
    if (a.length >= 8 && typeof a[3] === 'number' && typeof a[4] === 'number') { w = a[3]; h = a[4]; }
    else { const src = a[5]; w = src?.videoWidth || src?.naturalWidth || src?.width || 0; h = src?.videoHeight || src?.naturalHeight || src?.height || 0; }
    setLv(bound(this, a[0]), a[0] + ':' + a[1], w * h * bpp(f), w, h, f);
  });
  wrap('texStorage2D', function (a) {
    const [t, levels, f, w, h] = a; const tex = bound(this, t); const faces = t === 0x8513 ? 6 : 1;
    for (let l = 0; l < levels; l++) setLv(tex, t + ':' + l, texBytes(f, Math.max(1, w >> l), Math.max(1, h >> l)) * faces, w, h, f);
  });
  wrap('texStorage3D', function (a) {
    const [t, levels, f, w, h, d] = a; const tex = bound(this, t);
    for (let l = 0; l < levels; l++) setLv(tex, t + ':' + l, texBytes(f, Math.max(1, w >> l), Math.max(1, h >> l)) * (t === 0x8C1A ? d : Math.max(1, d >> l)), w, h, f);
  });
  wrap('texImage3D', function (a) { const [t, l, f, w, h, d] = a; setLv(bound(this, t), t + ':' + l, w * h * d * bpp(f), w, h, f); });
  wrap('compressedTexImage2D', function (a) {
    const [t, l, f, w, h] = a; const d = a[6]; const b = typeof d === 'number' ? d : (a[8] || d?.byteLength || 0);
    setLv(bound(this, t), t + ':' + l, b, w, h, f);
  });
  wrap('compressedTexImage3D', function (a) { const [t, l, f, w, h] = a; const d = a[7]; setLv(bound(this, t), t + ':' + l, typeof d === 'number' ? d : (d?.byteLength || 0), w, h, f); });
  wrap('deleteTexture', function (a) { const e = TEX.get(a[0]); if (e) { GL_MEM.tex -= e.b; GL_MEM.texN--; TEX.delete(a[0]); } if (OWN) OWN.delete(a[0]); });
  wrap('bindBuffer', function (a) { S(this).buf[a[0]] = a[1]; });
  wrap('bufferData', function (a) {
    const buf = S(this).buf[a[0]]; if (!buf) return;
    const d = a[1]; let b = typeof d === 'number' ? d : (d?.byteLength || 0);
    if (a.length >= 5 && a[4]) b = a[4] * (d?.BYTES_PER_ELEMENT || 1); else if (a.length >= 4 && a[3] && d?.BYTES_PER_ELEMENT) b -= a[3] * d.BYTES_PER_ELEMENT;
    const old = BUF.get(buf); if (old == null) { GL_MEM.bufN++; if (OWN) OWN.set(buf, this); } BUF.set(buf, b); GL_MEM.buf += b - (old || 0);
  });
  wrap('deleteBuffer', function (a) { const b = BUF.get(a[0]); if (b != null) { GL_MEM.buf -= b; GL_MEM.bufN--; BUF.delete(a[0]); } if (OWN) OWN.delete(a[0]); });
  wrap('bindRenderbuffer', function (a) { S(this).rb = a[1]; });
  const rbSet = (gl, b) => { const rb = S(gl).rb; if (!rb) return; const old = RB.get(rb); if (old == null) { GL_MEM.rbN++; if (OWN) OWN.set(rb, gl); } RB.set(rb, b); GL_MEM.rb += b - (old || 0); };
  wrap('renderbufferStorage', function (a) { rbSet(this, a[2] * a[3] * bpp(a[1])); });
  wrap('renderbufferStorageMultisample', function (a) { rbSet(this, a[3] * a[4] * bpp(a[2]) * Math.max(1, a[1])); });
  wrap('deleteRenderbuffer', function (a) { const b = RB.get(a[0]); if (b != null) { GL_MEM.rb -= b; GL_MEM.rbN--; RB.delete(a[0]); } if (OWN) OWN.delete(a[0]); });
  if (OWN) {
    const ge = P.getExtension; if (typeof ge === 'function') P.getExtension = function (name) { const x = ge.call(this, name); if (x && /lose_context/i.test(String(name)) && !x.__f84dom) { x.__f84dom = true; const lc = x.loseContext.bind(x); x.loseContext = () => { const r = lc(); try { purgeLost(); F84DOM_STAT.purged++; } catch (e) { /* 数えの誤りで止めない */ } return r; }; } return x; };
  }
}
// 大きい絵の上から n 枚（幅×高さ・形式・MB）
export function glTexTop(n = 8) {
  const a = []; for (const e of TEX.values()) a.push(e);
  a.sort((x, y) => y.b - x.b);
  return a.slice(0, n).map((e) => `${e.w}x${e.h}:${e.f.toString(16)}:${(e.b / 1048576).toFixed(1)}`);
}
export function glMemMB() { return { tex: +(GL_MEM.tex / 1048576).toFixed(1), buf: +(GL_MEM.buf / 1048576).toFixed(1), rb: +(GL_MEM.rb / 1048576).toFixed(1), texN: GL_MEM.texN, bufN: GL_MEM.bufN, ctx: GL_MEM.ctx }; }
if (typeof window !== 'undefined') {
  if (OWN) try { document.addEventListener('webglcontextlost', () => { try { purgeLost(); F84DOM_STAT.purged++; } catch (e) { /* 止めない */ } }, true); } catch (e) { /* 文書が無い時 */ }
  try { install(window.WebGL2RenderingContext?.prototype); install(window.WebGLRenderingContext?.prototype); GL_MEM.on = true; window.__glMem = { GL_MEM, glTexTop, glMemMB }; } catch (e) { /* 数えられない時は描きだけ */ }
}
