// canvas に描いた絵を、GPU へ送る時に ASTC 4x4（1 byte/px・mip 込み）へ圧縮する（iPhone 用。10/19）
//   iPhone の WebKit は GPU process が約 500MB で切られ、WebGL の texture・buffer が乗る。戦の中は 440〜520MB で縁にいて、
//   戦の切り替わり（前の戦の絵が返る前に次の絵を送る）で越えて WebContent ごと落ちていた（理由 3＝crash・JetsamEvent は出ない）。
//   canvas の絵（地面・木・小物・甲冑の atlas）は 4 byte/px のまま 130MB ほど乗っていたので、ここで 1/4 にする。
//   符号化は prototype/tools/astc_tex.py と同じ簡素な物（一分割・RGB 直接・重み 3 bit・端点は主成分→最小二乗を三度）。
//   透ける所（alpha < 255）のある絵は圧縮しない（RGB だけなので）。描き直す絵（needsUpdate を二度目に立てた物）は元の canvas から作り直す
import { T2CHIJ, t2chijNote } from './t2_chijimi.js';
import { F11FREE, f11Free } from './f11_free.js';
import * as THREE from 'three';
import { MEM_TIGHT } from './settings.js';
import { K1228TX } from './k1228_tex.js';
import { NAMA_ON, namaNote } from './k1801_nama.js';   // 12/29 K1801

const W8 = [0, 9, 18, 27, 37, 46, 55, 64];
const MODE = 83;   // 4x4・重み 8 段・一面
const _c = new Float64Array(9), _ts = new Float64Array(16), _a = new Float64Array(16), _ws = new Uint8Array(16);
// 16 画素（RGB×16 の Uint8/Float）を 16 byte の block へ
function encodeBlock(px, out, o) {
  let mr = 0, mg = 0, mb = 0;
  for (let i = 0; i < 48; i += 3) { mr += px[i]; mg += px[i + 1]; mb += px[i + 2]; }
  mr /= 16; mg /= 16; mb /= 16;
  _c.fill(0);
  for (let i = 0; i < 48; i += 3) {
    const dr = px[i] - mr, dg = px[i + 1] - mg, db = px[i + 2] - mb;
    _c[0] += dr * dr; _c[1] += dr * dg; _c[2] += dr * db; _c[4] += dg * dg; _c[5] += dg * db; _c[8] += db * db;
  }
  _c[3] = _c[1]; _c[6] = _c[2]; _c[7] = _c[5];
  let vx = 1, vy = 1, vz = 1;
  for (let k = 0; k < 6; k++) {
    const nx = _c[0] * vx + _c[1] * vy + _c[2] * vz, ny = _c[3] * vx + _c[4] * vy + _c[5] * vz, nz = _c[6] * vx + _c[7] * vy + _c[8] * vz;
    const L = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (L < 1e-6) break;
    vx = nx / L; vy = ny / L; vz = nz / L;
  }
  let t0 = Infinity, t1 = -Infinity;
  for (let i = 0, j = 0; i < 48; i += 3, j++) { const t = (px[i] - mr) * vx + (px[i + 1] - mg) * vy + (px[i + 2] - mb) * vz; _ts[j] = t; if (t < t0) t0 = t; if (t > t1) t1 = t; }
  const cl = (x) => x < 0 ? 0 : x > 255 ? 255 : Math.round(x);
  let e0r = cl(mr + vx * t0), e0g = cl(mg + vy * t0), e0b = cl(mb + vz * t0);
  let e1r = cl(mr + vx * t1), e1g = cl(mg + vy * t1), e1b = cl(mb + vz * t1);
  _ws.fill(0);
  for (let it = 0; it < 3; it++) {
    const dx = e1r - e0r, dy = e1g - e0g, dz = e1b - e0b, l2 = dx * dx + dy * dy + dz * dz;
    if (l2 === 0) { _ws.fill(0); break; }
    for (let i = 0, j = 0; i < 48; i += 3, j++) {
      let t = ((px[i] - e0r) * dx + (px[i + 1] - e0g) * dy + (px[i + 2] - e0b) * dz) / l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      // 8 段の重み（0..64 を 64 で割った値）の一番近い物
      let best = 0, bd = 9;
      for (let k = 0; k < 8; k++) { const d = Math.abs(W8[k] / 64 - t); if (d < bd) { bd = d; best = k; } }
      _ws[j] = best;
    }
    let saa = 0, sa = 0;
    for (let j = 0; j < 16; j++) { const a = W8[_ws[j]] / 64; _a[j] = a; saa += a * a; sa += a; }
    const det = 16 * saa - sa * sa;
    if (det < 1e-9) break;
    for (let k = 0; k < 3; k++) {
      let sp = 0, spa = 0;
      for (let i = k, j = 0; i < 48; i += 3, j++) { sp += px[i]; spa += px[i] * _a[j]; }
      const E0 = (saa * sp - sa * spa) / det, D = (16 * spa - sa * sp) / det;
      const a0 = cl(E0), a1 = cl(E0 + D);
      if (k === 0) { e0r = a0; e1r = a1; } else if (k === 1) { e0g = a0; e1g = a1; } else { e0b = a0; e1b = a1; }
    }
  }
  // CEM 8 は v1+v3+v5 >= v0+v2+v4 なら直接。そうでないと blue contraction に入るので並べ替える
  if (e1r + e1g + e1b < e0r + e0g + e0b) {
    let t = e0r; e0r = e1r; e1r = t; t = e0g; e0g = e1g; e1g = t; t = e0b; e0b = e1b; e1b = t;
    for (let j = 0; j < 16; j++) _ws[j] = 7 - _ws[j];
  }
  for (let i = 0; i < 16; i++) out[o + i] = 0;
  const put = (pos, n, v) => { for (let b = 0; b < n; b++) if ((v >> b) & 1) out[o + ((pos + b) >> 3)] |= 1 << ((pos + b) & 7); };
  put(0, 11, MODE); put(11, 2, 0); put(13, 4, 8);
  let p = 17;
  put(p, 8, e0r); p += 8; put(p, 8, e1r); p += 8; put(p, 8, e0g); p += 8; put(p, 8, e1g); p += 8; put(p, 8, e0b); p += 8; put(p, 8, e1b);
  // 重みは末尾から逆順（stream の bit k → block の bit 127-k）
  let k = 0;
  for (let j = 0; j < 16; j++) { const w = _ws[j]; for (let b = 0; b < 3; b++) { if ((w >> b) & 1) { const pos = 127 - k; out[o + (pos >> 3)] |= 1 << (pos & 7); } k++; } }
}
// 透ける絵（旗）：RGBA 直接（CEM 12・端点 8 bit ×8）と重み 2 bit（4 段。端点に 8 bit を残すには重みを 32 bit に抑える要がある）・一面・一分割
const W4 = [0, 21, 43, 64];
const MODE_A = 66;   // 4x4・重み 4 段・一面（83 の R を 0b111 → 0b100 に）
const _c4 = new Float64Array(16), _m4 = new Float64Array(4), _v4 = new Float64Array(4), _e0 = new Float64Array(4), _e1 = new Float64Array(4);
// 16 画素（RGBA×16）を 16 byte の block へ
function encodeBlockRGBA(px, out, o) {
  for (let c = 0; c < 4; c++) { let m = 0; for (let i = c; i < 64; i += 4) m += px[i]; _m4[c] = m / 16; }
  _c4.fill(0);
  for (let i = 0; i < 64; i += 4) for (let a = 0; a < 4; a++) { const da = px[i + a] - _m4[a]; for (let b = 0; b < 4; b++) _c4[a * 4 + b] += da * (px[i + b] - _m4[b]); }
  _v4.fill(1);
  for (let k = 0; k < 6; k++) {
    let L = 0; for (let a = 0; a < 4; a++) { let n = 0; for (let b = 0; b < 4; b++) n += _c4[a * 4 + b] * _v4[b]; _ts[a] = n; L += n * n; }
    L = Math.sqrt(L); if (L < 1e-6) break;
    for (let a = 0; a < 4; a++) _v4[a] = _ts[a] / L;
  }
  let t0 = Infinity, t1 = -Infinity;
  for (let i = 0; i < 64; i += 4) { let t = 0; for (let a = 0; a < 4; a++) t += (px[i + a] - _m4[a]) * _v4[a]; if (t < t0) t0 = t; if (t > t1) t1 = t; }
  const cl = (x) => x < 0 ? 0 : x > 255 ? 255 : Math.round(x);
  for (let a = 0; a < 4; a++) { _e0[a] = cl(_m4[a] + _v4[a] * t0); _e1[a] = cl(_m4[a] + _v4[a] * t1); }
  _ws.fill(0);
  for (let it = 0; it < 3; it++) {
    let l2 = 0; for (let a = 0; a < 4; a++) l2 += (_e1[a] - _e0[a]) * (_e1[a] - _e0[a]);
    if (l2 === 0) { _ws.fill(0); break; }
    for (let i = 0, j = 0; i < 64; i += 4, j++) {
      let t = 0; for (let a = 0; a < 4; a++) t += (px[i + a] - _e0[a]) * (_e1[a] - _e0[a]);
      t /= l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      let best = 0, bd = 9;
      for (let k = 0; k < 4; k++) { const d = Math.abs(W4[k] / 64 - t); if (d < bd) { bd = d; best = k; } }
      _ws[j] = best;
    }
    let saa = 0, sa = 0;
    for (let j = 0; j < 16; j++) { const a = W4[_ws[j]] / 64; _a[j] = a; saa += a * a; sa += a; }
    const det = 16 * saa - sa * sa;
    if (det < 1e-9) break;
    for (let c = 0; c < 4; c++) {
      let sp = 0, spa = 0;
      for (let i = c, j = 0; i < 64; i += 4, j++) { sp += px[i]; spa += px[i] * _a[j]; }
      const E0 = (saa * sp - sa * spa) / det, D = (16 * spa - sa * sp) / det;
      _e0[c] = cl(E0); _e1[c] = cl(E0 + D);
    }
  }
  // CEM 12 も v1+v3+v5 >= v0+v2+v4（RGB の和）で直接。そうでないと並べ替える（alpha も一緒に入れ替わる）
  if (_e1[0] + _e1[1] + _e1[2] < _e0[0] + _e0[1] + _e0[2]) {
    for (let a = 0; a < 4; a++) { const t = _e0[a]; _e0[a] = _e1[a]; _e1[a] = t; }
    for (let j = 0; j < 16; j++) _ws[j] = 3 - _ws[j];
  }
  for (let i = 0; i < 16; i++) out[o + i] = 0;
  const put = (pos, n, v) => { for (let b = 0; b < n; b++) if ((v >> b) & 1) out[o + ((pos + b) >> 3)] |= 1 << ((pos + b) & 7); };
  put(0, 11, MODE_A); put(11, 2, 0); put(13, 4, 12);
  let p = 17;
  for (let a = 0; a < 4; a++) { put(p, 8, _e0[a]); p += 8; put(p, 8, _e1[a]); p += 8; }
  let k = 0;
  for (let j = 0; j < 16; j++) { const w = _ws[j]; for (let b = 0; b < 2; b++) { if ((w >> b) & 1) { const pos = 127 - k; out[o + (pos >> 3)] |= 1 << (pos & 7); } k++; } }
}
const _blk = new Float64Array(64);
// ImageData（RGBA）一段を符号化。flip：下の行から（canvas の絵は flipY=true で送っていたのと同じ向きにする）。alpha：透ける絵は RGBA で
function encodeLevel(data, w, h, flip, alpha = false) {
  const bw = (w + 3) >> 2, bh = (h + 3) >> 2, out = new Uint8Array(bw * bh * 16), C = alpha ? 4 : 3;
  let o = 0;
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    let q = 0;
    for (let y = 0; y < 4; y++) {
      let yy = by * 4 + y; if (yy >= h) yy = h - 1; if (flip) yy = h - 1 - yy;
      for (let x = 0; x < 4; x++) {
        let xx = bx * 4 + x; if (xx >= w) xx = w - 1;
        const i = (yy * w + xx) * 4;
        _blk[q++] = data[i]; _blk[q++] = data[i + 1]; _blk[q++] = data[i + 2]; if (C === 4) _blk[q++] = data[i + 3];
      }
    }
    if (alpha) encodeBlockRGBA(_blk, out, o); else encodeBlock(_blk, out, o);
    o += 16;
  }
  return out;
}
// 作業用の canvas は二枚を使い回す（段ごとに新しく作ると、GPU process に IOSurface が溜まる）。終わったら 1×1 に戻す
const _works = [null, null];
function workCtx(i, w, h) {
  if (!_works[i]) _works[i] = document.createElement('canvas');
  const c = _works[i]; c.width = w; c.height = h;
  return c.getContext('2d', { willReadFrequently: true });
}
function shrinkWorks() { for (const c of _works) if (c) { c.width = 1; c.height = 1; } }
// canvas → { mipmaps, width, height }。透ける画素があれば null（圧縮しない）。mips：mipmap 有りなら 4×4 まで
//   alpha：'skip'（透ける絵は圧縮しない）・'rgba'（RGBA で。旗）・'opaque'（alpha を見ない。顔：材質が alpha を使わない）
// canvas から各段の画素（RGBA）を読む。透ける画素があれば null（alpha:'skip'）。mips：mipmap 有りなら 4×4 まで
// 12/28 1.14 桶狭間（?f84open・k1228_tex.js 'big'）：携帯で写真や canvas から作る 2048×2048 の絵（足軽・小袖・侍・名の無い武将・馬・胴の色）は、一番大きい段を送らず 1024 の段から持つ。
//   名のある将の具足（busho3d.js・b3_astc.py）は前から携帯では 1024 で、携帯の画面では人が 1024 の一画素より大きく映らない。一枚 5.3→1.3MB。縮めた段の中身は前と同じ
const TX_BIG = MEM_TIGHT && K1228TX('big');
function readLevels(canvas, opt) {
  const L = readLevels0(canvas, opt);
  if (TX_BIG && L && L.levels.length > 1 && L.width * L.height >= 4194304) { const top = L.levels.shift(); f11Free(top.data, 'astcRead'); L.width = L.levels[0].width; L.height = L.levels[0].height; ASTC_RT.capBig = (ASTC_RT.capBig || 0) + 1; }
  return L;
}
function readLevels0(canvas, { mips = true, alpha = 'skip' } = {}) {
  const w = canvas.width, h = canvas.height;
  if (!(w > 0 && h > 0)) return null;
  const rt0 = performance.now();
  try {
    const ctx = workCtx(0, w, h);
    ctx.drawImage(canvas, 0, 0);
    const img = ctx.getImageData(0, 0, w, h).data;
    let rgba = false;
    if (alpha !== 'opaque') for (let i = 3; i < img.length; i += 4) if (img[i] !== 255) { if (alpha === 'skip') return null; rgba = true; break; }
    const levels = [{ data: img, width: w, height: h }];
    if (mips) {
      let cw = w, ch = h, cur = 0;
      // 4×4 の block より小さい段は作らない
      while (cw > 4 && ch > 4) {
        cw = Math.max(1, cw >> 1); ch = Math.max(1, ch >> 1);
        const nxt = 1 - cur;
        const c2 = workCtx(nxt, cw, ch);
        c2.imageSmoothingEnabled = true; c2.imageSmoothingQuality = 'high';
        c2.drawImage(_works[cur], 0, 0, cw, ch);   // 一つ上の段から縮める
        levels.push({ data: c2.getImageData(0, 0, cw, ch).data, width: cw, height: ch });
        cur = nxt;
      }
    }
    return { levels, rgba, width: w, height: h };
  } finally { shrinkWorks(); ASTC_RT.readN = (ASTC_RT.readN || 0) + 1; ASTC_RT.readMs = (ASTC_RT.readMs || 0) + performance.now() - rt0; }
}
// canvas → { mipmaps, width, height }。透ける画素があれば null（圧縮しない）
//   alpha：'skip'（透ける絵は圧縮しない）・'rgba'（RGBA で。旗）・'opaque'（alpha を見ない。顔：材質が alpha を使わない）
export function canvasToAstc(canvas, { flip = true, mips = true, alpha = 'skip' } = {}) {
  const L = readLevels(canvas, { mips, alpha });
  if (!L) return null;
  const out = { mipmaps: L.levels.map((l) => ({ data: encodeLevel(l.data, l.width, l.height, flip, L.rgba), width: l.width, height: l.height })), width: L.width, height: L.height };
  for (const l of L.levels) f11Free(l.data, 'astcRead');   // 12/19 F11（?f11free=1）：主の糸で符号化した時も、読み出した画素をその場で返す
  return out;
}
// 符号化は裏の糸（Worker）で。主の糸で符号化すると 512² の顔で 100〜300ms・1024² の名将で約 1 秒止まっていた（iPhone 10/20 カクつき）。
//   Worker の中身はこの file の符号化の関数をそのまま文字列にして Blob から作る（app:// の scheme から別の file を読まない）。
//   裏で符号化している間は 4×4（平均の色）の仮の絵を送っておき、出来たら差し替える
let _worker = null, _workerURL = null, _wid = 0, _wdog = 0, _wreplies = 0; const _wjobs = new Map();   // _wreplies：今の Worker が返した数（12/25 F76）
// 作り直した WKWebView で Worker の返事が 8 秒来なければ（待ちがあるのに一つも返らない）、Worker を捨てて主の糸で符号化する（絵は仮のままにしない）。
//   一つの仕事ごとの時間切れにすると、重い絵が列に並んだ時（1024² が十数枚）に正常でも切れる。返事が来るたびに見張りを掛け直す
const WORKER_WAIT_MS = 8000;
function stopWorker(reason) {
  ASTC_RT[reason] = (ASTC_RT[reason] || 0) + 1;
  if (_worker) { try { _worker.terminate(); } catch (e) { /* 既に無い */ } }
  _worker = false;
  if (_workerURL) { URL.revokeObjectURL(_workerURL); _workerURL = null; }
  clearTimeout(_wdog); _wdog = 0;
  const js = [..._wjobs.values()]; _wjobs.clear(); ASTC_RT.pending = 0;
  for (const j of js) j(null);
}
export function disposeAstcWorker() {
  if (_worker || _wjobs.size || _wdog) stopWorker('workerStopped');
  _worker = null;
}
// 12/25 F76（?f76astc=1・既定切）：一度でも返事をくれた Worker は生きている。遅い機械（JSC に近い --no-opt の箱）で重い絵が列に並ぶと 8 秒返事が無いだけで捨て、
//   以後の全部（関ヶ原で 240 枚余り・83 秒）を主の糸で詰めて戦の中の一歩に 3.6ms 乗っていた。返事をくれた後は捨てずに見張りを掛け直す（返事の無い作り直しの WKWebView は今まで通り捨てる）。
//   詰め方（同じ encodeLevel）は変わらないので、出来た絵は同じ
const F76ASTC = typeof location !== 'undefined' && /[?&]f76astc=1(?:&|$)/.test(location.search);
// 12/25 F76：?f76astc の二つ目＝描き終えた絵（astcStatic）の元の canvas を 1×1 に縮めるのを、本物の詰めが返った後へ回す（Worker を捨てても主の糸で詰め直せる。
//   前は仮の 4×4 を送った直後に縮め、Worker を捨てると詰め直す元が無く、地面・壁・瓦が一色のまま残った）。?f76astckeep=0 は Worker を捨てない方だけ切る（確かめ用）
const F76ASTC_KEEP = F76ASTC && !/[?&]f76astckeep=0(?:&|$)/.test(location.search);
const F76DROP = typeof location !== 'undefined' ? +((location.search.match(/[?&]f76astcdrop=(\d+)/) || [])[1] || 0) : 0;   // 確かめ専用（既定 0＝何もしない）
let _f76hold = 0;   // 縮めるのを待つ canvas の画素の byte（記憶の増えの見張り）
function f76Shrink(t, src) {
  if (!t.userData.f76HoldSrc) return;
  t.userData.f76HoldSrc = null; _f76hold -= src.width * src.height * 4;
  if (t.userData.astcStatic && isCanvas(src) && t.image === src) { t.image = { width: src.width, height: src.height }; t.userData.astcCanvas = null; src.width = src.height = 1; ASTC_RT.freed = (ASTC_RT.freed || 0) + 1; ASTC_RT.f76late = (ASTC_RT.f76late || 0) + 1; }
}
function armWatchdog() { clearTimeout(_wdog); _wdog = _wjobs.size ? setTimeout(() => { if (F76ASTC_KEEP && _wreplies > 0 && _worker) { ASTC_RT.f76keep = (ASTC_RT.f76keep || 0) + 1; armWatchdog(); return; } stopWorker('workerTimeout'); }, WORKER_WAIT_MS) : 0; }
function workerSrc() {
  return `const W8=${JSON.stringify(W8)},MODE=${MODE},W4=${JSON.stringify(W4)},MODE_A=${MODE_A};
const _c=new Float64Array(9),_ts=new Float64Array(16),_a=new Float64Array(16),_ws=new Uint8Array(16);
const _c4=new Float64Array(16),_m4=new Float64Array(4),_v4=new Float64Array(4),_e0=new Float64Array(4),_e1=new Float64Array(4),_blk=new Float64Array(64);
${encodeBlock.toString()}
${encodeBlockRGBA.toString()}
${encodeLevel.toString()}
onmessage = (e) => { const { id, levels, flip, rgba, free } = e.data; const out = levels.map((l) => ({ data: encodeLevel(new Uint8Array(l.data), l.width, l.height, flip, rgba), width: l.width, height: l.height })); if (free) for (const l of levels) try { if (l.data.transfer) l.data.transfer(0); } catch (x) {} postMessage({ id, out }, out.map((o) => o.data.buffer)); };`;
}
function getWorker() {
  if (_worker !== null) return _worker || null;
  try {
    _workerURL = URL.createObjectURL(new Blob([workerSrc()], { type: 'text/javascript' }));
    _worker = new Worker(_workerURL); _wreplies = 0;
    _worker.onmessage = (e) => {
      const j = _wjobs.get(e.data.id);
      _wjobs.delete(e.data.id); ASTC_RT.pending = _wjobs.size; _wreplies++; armWatchdog();
      if (F76DROP && _wreplies === F76DROP && _wjobs.size) { setTimeout(() => stopWorker('workerTimeout'), 0); }   // 12/25 F76 確かめ（?f76astcdrop=N）：N 枚返った所で Worker を捨てる（遅い端末の見張り切れの真似）
      if (!j) return;
      ASTC_RT.completed = (ASTC_RT.completed || 0) + 1;
      j(e.data.out);
    };
    _worker.onerror = _worker.onmessageerror = () => stopWorker('workerErr');
  } catch (e) { stopWorker('workerErr'); }
  return _worker || null;
}
function encodeInWorker(L, flip) {
  const w = getWorker();
  if (!w) return null;
  const id = ++_wid;
  return new Promise((res) => {
    _wjobs.set(id, res);
    ASTC_RT.pending = _wjobs.size; if (!_wdog) armWatchdog();
    const levels = L.levels.map((l) => ({ data: l.data.buffer, width: l.width, height: l.height }));
    // 12/19 F11（?f11free=1）：裏の糸は符号化し終えた画素（読み出した各段）をその場で返す（裏の糸の片付けを待たない。返す絵は同じ）
    try { w.postMessage({ id, levels, flip, rgba: L.rgba, free: F11FREE === '1' }, levels.map((l) => l.data)); } catch (e) { stopWorker('workerErr'); }
  });
}
// 仮の絵：平均の色の 4×4 一 block
function placeholderBlock(L) {
  const d = L.levels[L.levels.length - 1].data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  r /= n || 1; g /= n || 1; b /= n || 1;
  const C = L.rgba ? 4 : 3; let q = 0;
  for (let k = 0; k < 16; k++) { _blk[q++] = r; _blk[q++] = g; _blk[q++] = b; if (C === 4) _blk[q++] = 255; }
  const out = new Uint8Array(16);
  if (L.rgba) encodeBlockRGBA(_blk, out, 0); else encodeBlock(_blk, out, 0);
  return [{ data: out, width: 4, height: 4 }];
}
export const ASTC_RT = { on: false, n: 0, ms: 0, skipped: 0, bytes: 0 };
// 12/28 立身 4・5番（?r45texup=1 の時だけ）：詰め終えた絵を覚える（k1326_mem.js が、開戦後に送られていない物を先に送って中身を手放す）
const R45TEXUP = typeof location !== 'undefined' && /[?&]r45texup=1(&|$)/.test(location.search);
export const R45TEX_ALL = [];
const RT = { renderer: null };
// 透ける絵でも圧縮する印を付けて、もう一度送る（作った時は alpha で飛ばしている）。alpha：true＝RGBA で（旗）、false＝alpha を見ない（顔）
// 12/19 クラウド F11（?f11flagcache=1 の旗の仮の布）：canvas を読まずに、一色の 4×4 の仮の ASTC（16 byte）を載せて作り替えを止めておく（noAstc）。
//   生の canvas のまま GPU に上げない。後で astcRetry すると canvas から作り替えて本物に替わる（裏の糸の道は 4×4 の仮の絵を返してから作り直す＝今までの仮の絵と同じ扱い）
export function astcHold(t) {
  if (!ASTC_RT.on || !t || !t.userData) return false;
  for (let k = 0; k < 64; k += 4) { _blk[k] = 128; _blk[k + 1] = 124; _blk[k + 2] = 116; _blk[k + 3] = 255; }
  const out = new Uint8Array(16); encodeBlockRGBA(_blk, out, 0);
  t.mipmaps = [{ data: out, width: 4, height: 4 }]; t.isCompressedTexture = true;
  t.format = THREE.RGBA_ASTC_4x4_Format; t.type = THREE.UnsignedByteType; t.generateMipmaps = false; t.flipY = false; t.minFilter = THREE.LinearFilter;
  t.userData.noAstc = true; t.userData.astcAlpha = true;
  return true;
}
export function astcRetry(t, alpha) {
  if (!ASTC_RT.on || !t || !t.userData) return;
  if (alpha) t.userData.astcAlpha = true; else t.userData.astcOpaque = true;
  t.userData.noAstc = false; t.userData.astcN = 0;
  t.needsUpdate = true;
}
const isCanvas = (im) => !!im && (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement || typeof globalThis.OffscreenCanvas !== 'undefined' && im instanceof globalThis.OffscreenCanvas);
// K623（11/22 絵の記憶）：写真の絵（ImageBitmap・img。GLB の色の絵・頭の色・道の塵など）も、色の絵（sRGB）で透けない物は ASTC へ（4 byte/px → 1）。
//   山崎で 512² 前後の写真の絵が約 25MB、生のまま GPU に乗っていた。法線・粗さの絵（色でない物）は粗くなるので今のまま
const isBitmap = (im) => typeof globalThis.ImageBitmap !== 'undefined' && im instanceof globalThis.ImageBitmap;
const isImg = (im) => !!im && (isBitmap(im) || typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement && im.complete && im.naturalWidth > 0);
function imgWanted(t) {
  return !t.isDataTexture && !t.isVideoTexture && !t.isDepthTexture && !t.isFramebufferTexture && !t.isCubeTexture && !t.isRenderTargetTexture && !t.isData3DTexture && !t.isDataArrayTexture && !t.isCompressedTexture
    && isImg(t.image) && t.colorSpace === THREE.SRGBColorSpace && t.format === THREE.RGBAFormat && t.type === THREE.UnsignedByteType && !t.userData.noAstc && !/[?&]noimgastc/.test(typeof location !== 'undefined' ? location.search : '');
}
// 作った直後は色の空間・向きがまだ決まっていない（GLB の読み手は後で flipY・colorSpace を書く）ので、次の仕事で見て、要るなら圧縮して送り直す
//   待ちの印は userData に置かない（clone で写り、写しがずっと待ちのままになる）
const IMG_WAIT = new WeakSet();
function imgLater(t) {
  if (IMG_WAIT.has(t) || t.userData.astcImg) return;
  IMG_WAIT.add(t);
  setTimeout(() => {
    IMG_WAIT.delete(t);
    if (!ASTC_RT.on || !imgWanted(t)) return;
    const w = t.image.width, h = t.image.height;
    if (Math.min(w, h) < 128 || w * h > 4194304) return;
    try { const R = RT.renderer; if (R && R.properties.get(t).__webglTexture) t.dispose(); } catch (e) { /* 送る前ならそのまま */ }   // 生のまま送った後なら返して、圧縮した物を作り直す（texStorage の形式が違う）
    t.userData.astcImg = true; ASTC_RT.imgs = (ASTC_RT.imgs || 0) + 1;
    t.needsUpdate = true;
  }, 0);
}
// needsUpdate が立った時に canvas の絵を ASTC に置き換える（三 Texture の仕掛けをそのまま使う：isCompressedTexture と mipmaps を見る）
// 圧縮をやめて元の canvas の送り方へ戻す（描き直しの多い絵）
function revert(t) {
  t.isCompressedTexture = false; t.mipmaps = []; t.format = THREE.RGBAFormat; t.generateMipmaps = t.userData.astcGenMips !== false; t.flipY = t.userData.astcFlip !== false;
  if (t.userData.astcMin !== undefined) t.minFilter = t.userData.astcMin;
  t.userData.noAstc = true; ASTC_RT.reverted = (ASTC_RT.reverted || 0) + 1;
}
// K455（11/20 記憶）：元の canvas を持ったままの絵も、送り終えた ASTC の中身（mipmaps の data）を JS から手放す（設楽原で 727 枚・約46MB が残っていた）。
//   描き直し（needsUpdate）・片付け（dispose）の後は、今までどおり canvas から符号化し直して送る（絵は変わらない）
const KEPT_ARM = new WeakSet();
function keptCanvas(t) { const c = isCanvas(t.image) || t.userData.astcImg && isImg(t.image) ? t.image : t.userData.astcCanvas; return (isCanvas(c) || isImg(c)) && c.width > 1 ? c : null; }   // K623：写真の絵も元の画像を持つので同じく手放せる
function keptDropNow(t) {
  if (t.userData.astcKeepData) return false;   // K727：旗（textures.js の flagFree）は ASTC の中身を持ち、元の canvas の方を後で放す（canvas 512KB ＞ 中身 175KB）
  if (!ASTC_RT.on || t.userData.astcKeptDrop || t.userData.astcDropped || !t.isCompressedTexture || t.userData.astcBusy || t.userData.astcAgain || t.userData.astcReady) return false;
  if (!t.mipmaps || !t.mipmaps.length || !t.mipmaps[0].data || t.mipmaps[0].width < 16 || !(keptCanvas(t) || t.image && t.image.__f44bmp)) return false;   // __f44bmp：元は手放したが作り直せる絵（K1801・f10_texfree.js）
  try { const R = RT.renderer; if (!R || !R.properties.get(t).__webglTexture || R.properties.get(t.source).__version !== t.source.version) return false; } catch (e) { return false; }
  let by = 0;
  t.mipmaps = t.mipmaps.map((m) => { by += m.data ? m.data.byteLength : 0; return { width: m.width, height: m.height, data: null }; });
  t.userData.astcKeptDrop = true; ASTC_RT.keptDropped = (ASTC_RT.keptDropped || 0) + 1; ASTC_RT.keptDroppedBytes = (ASTC_RT.keptDroppedBytes || 0) + by;
  return true;
}
function armKeptDrop(t) {
  if (KEPT_ARM.has(t) || /[?&]nokeptdrop/.test(typeof location !== 'undefined' ? location.search : '')) return;   // ?nokeptdrop で前と比べる
  KEPT_ARM.add(t);
  const prev = t.onUpdate;
  t.onUpdate = function (x) { if (prev) prev.call(this, x); try { keptDropNow(x); } catch (e) { /* 手放せなくても描く */ } };
}
function applyAstc(t, mipmaps, useMips) {
  armKeptDrop(t);
  if (R45TEXUP && !t.userData.r45reg) { t.userData.r45reg = true; R45TEX_ALL.push(new WeakRef(t)); }
  if (F63SRCFREE && !t.userData.f63srcReg) { t.userData.f63srcReg = true; F63SRC_ALL.push(new WeakRef(t)); }
  if (T2CHIJ && mipmaps[0].width >= 128) t2chijNote(t, RT.renderer);   // 12/29 T2（?t2chij=1）：送られないまま残る中身を可逆に縮めて持つ
  if (NAMA_ON && t.userData.astcImg) namaNote(t);   // 12/29 K1801：送る前の生の元を手放す見回りへ
  t.mipmaps = mipmaps;
  t.isCompressedTexture = true;
  t.format = THREE.RGBA_ASTC_4x4_Format; t.type = THREE.UnsignedByteType;
  t.generateMipmaps = false; t.flipY = false;
  if (useMips && t.minFilter !== THREE.LinearMipmapLinearFilter && t.minFilter !== THREE.LinearMipmapNearestFilter && t.minFilter !== THREE.NearestMipmapLinearFilter && t.minFilter !== THREE.NearestMipmapNearestFilter) t.minFilter = THREE.LinearMipmapLinearFilter;
  if (!useMips) t.minFilter = THREE.LinearFilter;
}
// K1360（12/26）：札・会話を読む間の組み立てでは、絵の読み出しと圧縮（一枚 20〜150ms）をためて、一コマ一枚ずつ片付ける（battle.js finishBuild）。
//   圧縮の中身・絵は同じ。組み立てが終わる・やめる時に残りを必ず片付ける
let QHOLD = null;
export function astcQHold(on) {
  if (on) { QHOLD ||= new Set(); return; }
  const q = QHOLD; QHOLD = null; if (q) for (const t of q) if (t.userData.astcLater) queueMicrotask(() => { if (t.userData.astcLater) t.needsUpdate = true; });
}
export function astcQStep() {
  if (!QHOLD || !QHOLD.size) return false;
  const t0 = performance.now(); QHOLD.now = true;
  try { for (const t of QHOLD) { QHOLD.delete(t); if (t.userData.astcLater) t.needsUpdate = true; if (performance.now() - t0 > 12) break; } } finally { if (QHOLD) QHOLD.now = false; }
  return true;
}
function convert(t) {
  if (t.userData.astcReady) { t.userData.astcReady = false; return; }   // 裏で符号化した結果を送る時（下の then）
  if (QHOLD && !QHOLD.now) { t.userData.astcLater = true; QHOLD.add(t); return; }
  t.userData.astcLater = false;
  // 作った直後（new CanvasTexture の中の needsUpdate。印はまだ付いていない）は読まずに、同じ糸の仕事の終わりまで待つ。
  //   透ける絵（旗・顔）は直後に astcRetry で印を付けて送り直すので、ここで読むと読み出し（getImageData）が無駄になる（11/9 設楽原の組立て 160 回の読み出しのうち 84 回が捨て。約 5 秒）。
  //   描く前（rAF）に必ず一度読むので、生の canvas のまま GPU へは行かない
  if (t.version === 0 && !t.userData.astcAlpha && !t.userData.astcOpaque) {
    t.userData.astcLater = true;
    queueMicrotask(() => { if (t.userData.astcLater) t.needsUpdate = true; });
    return;
  }
  if (t.userData.astcBusy) { t.userData.astcAgain = true; return; }   // 裏で符号化中：出来てから描き直す
  const src = isCanvas(t.image) ? t.image : t.userData.astcCanvas || (t.userData.astcImg && isImg(t.image) ? t.image : null);
  if (!src || t.userData.noAstc) return;
  if (Math.min(src.width, src.height) < 128 || src.width * src.height > 4194304) { t.userData.noAstc = true; return; }
  // 描き直しの多い絵（四度目）は圧縮をやめる（毎コマ符号化すると重い）
  t.userData.astcN = (t.userData.astcN || 0) + 1;
  if (t.userData.astcN > 3) { if (t.isCompressedTexture) revert(t); else t.userData.noAstc = true; return; }
  const t0 = performance.now();
  if (t.userData.astcN === 1) { t.userData.astcGenMips = t.generateMipmaps; t.userData.astcFlip = t.flipY; t.userData.astcMin = t.minFilter; }
  const useMips = t.generateMipmaps !== false && t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter;
  const alpha = t.userData.astcAlpha ? 'rgba' : t.userData.astcOpaque ? 'opaque' : 'skip', flip = t.flipY !== false && !isBitmap(src);   // ImageBitmap は WebGL が flipY を見ない（そのまま送られていた向きに合わせる）
  let r = null;
  if (!t.userData.astcSync && getWorker()) {
    const L = readLevels(src, { mips: useMips, alpha });
    // 透ける絵を 'skip' で読めなかった時は今回だけ見送る（印なしで作られた直後の CanvasTexture が、後で astcAlpha を付けて描き直すのを待つ。
    //   絵札の 10 枚（1024×2048）が作った直後の空の絵で noAstc になり、ずっと圧縮されず canvas も返せていなかった。10/22）。三度まで
    if (!L) { ASTC_RT.skipped++; if (alpha === 'skip' && (t.userData.astcSkipN = (t.userData.astcSkipN || 0) + 1) <= 3) { t.userData.astcN = 0; return; } t.userData.noAstc = true; return; }
    const ph = placeholderBlock(L), p = encodeInWorker(L, flip);
    if (p) {
      r = { mipmaps: ph, width: L.width, height: L.height };
      t.userData.astcBusy = true; ASTC_RT.async = (ASTC_RT.async || 0) + 1;
      p.then((out) => {
        t.userData.astcBusy = false;
        if (!out) { t.userData.astcSync = true; t.needsUpdate = true; return; }   // Worker が壊れた・返事が来ない：主の糸で（仮の絵のままにしない）
        for (const m of out) ASTC_RT.bytes += m.data.byteLength;
        t.dispose();   // 4×4 の仮の絵の GL texture を返し、本物を作り直す（texStorage の大きさが違う）
        applyAstc(t, out, useMips);
        if (t.userData.f76HoldSrc) f76Shrink(t, t.userData.f76HoldSrc);   // 12/25 F76：本物が返った後で縮める
        t.userData.astcReady = true; t.needsUpdate = true;
        if (t.userData.astcAgain) { t.userData.astcAgain = false; t.needsUpdate = true; }
      });
    } else {
      r = { mipmaps: L.levels.map((l) => ({ data: encodeLevel(l.data, l.width, l.height, flip, L.rgba), width: l.width, height: l.height })), width: L.width, height: L.height };
      for (const l of L.levels) f11Free(l.data, 'astcRead');   // 12/19 F11（?f11free=1）
    }
  } else r = canvasToAstc(src, { flip, mips: useMips, alpha });
  if (!r) { ASTC_RT.skipped++; if (alpha === 'skip' && (t.userData.astcSkipN = (t.userData.astcSkipN || 0) + 1) <= 3) { t.userData.astcN = 0; return; } t.userData.noAstc = true; return; }
  if (isCanvas(src)) t.userData.astcCanvas = src;   // image は canvas のまま（three の圧縮の道は mipmaps と image.width/height しか見ない。絵を写して使う所が image を canvas として読む）
  // 描き終えた絵（astcStatic の印）：canvas を 1×1 に戻して GPU process の IOSurface を返す（2D canvas の裏の絵は GPU process に乗る）。
  //   image は大きさだけの物に（CompressedTexture と同じ。width/height を読む所はそのまま動く）
  if (F76ASTC && t.userData.astcStatic && isCanvas(src) && t.userData.astcBusy) {   // 12/25 F76：裏で詰めている間は縮めない（返った後に f76Shrink）
    if (!t.userData.f76HoldSrc) { t.userData.f76HoldSrc = src; _f76hold += src.width * src.height * 4; if (_f76hold > (ASTC_RT.f76holdMax || 0)) ASTC_RT.f76holdMax = _f76hold; }
  } else if (t.userData.astcStatic && isCanvas(src)) { if (t.userData.f76HoldSrc) { t.userData.f76HoldSrc = null; _f76hold -= src.width * src.height * 4; } t.image = { width: src.width, height: src.height }; t.userData.astcCanvas = null; src.width = src.height = 1; ASTC_RT.freed = (ASTC_RT.freed || 0) + 1; }
  applyAstc(t, r.mipmaps, useMips);
  ASTC_RT.n++; ASTC_RT.ms += performance.now() - t0; for (const m of r.mipmaps) ASTC_RT.bytes += m.data.byteLength;
  if (ASTC_RT.log) console.warn('astc ' + r.width + 'x' + r.height + ' L' + r.mipmaps.length + ' ' + Math.round(performance.now() - t0) + 'ms n=' + ASTC_RT.n);
}
// K623（11/22 絵の記憶）：透ける草木の絵（nature.js alphaTex の DataTexture。透けの縁の色を平均で埋めた RGBA）を、裏の糸で RGBA の ASTC へ。
//   canvas を通すと透けの所の色が 0 に掛けられて縁が黒ずむので、手元の画素（GL の向き）から直に段を縮めて符号化する。出来るまでは今の生の絵のまま
//   長島で 512² 四枚・256² 四枚の約9MB が生のまま乗っていた。?noleafastc で前と比べる
export function rawAstcLater(t, data, w, h) {
  if (!ASTC_RT.on || !t || Math.min(w, h) < 128 || w * h > 4194304 || /[?&]noleafastc/.test(typeof location !== 'undefined' ? location.search : '')) return false;
  const levels = [{ data: new Uint8Array(data), width: w, height: h }];
  for (let cw = w, ch = h, cur = data; cw > 4 && ch > 4;) {
    const nw = Math.max(1, cw >> 1), nh = Math.max(1, ch >> 1), nx = new Uint8Array(nw * nh * 4);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      const x0 = x * 2, y0 = y * 2, x1 = Math.min(cw - 1, x0 + 1), y1 = Math.min(ch - 1, y0 + 1), o = (y * nw + x) * 4;
      for (let k = 0; k < 4; k++) nx[o + k] = (cur[(y0 * cw + x0) * 4 + k] + cur[(y0 * cw + x1) * 4 + k] + cur[(y1 * cw + x0) * 4 + k] + cur[(y1 * cw + x1) * 4 + k] + 2) >> 2;
    }
    levels.push({ data: nx, width: nw, height: nh });
    cw = nw; ch = nh; cur = nx;
  }
  const done = (mm) => {
    if (!mm) return;
    for (const m of mm) ASTC_RT.bytes += m.data.byteLength;
    t.dispose();   // 生の絵の GL texture を返し、圧縮した物で作り直す
    t.isDataTexture = false;   // three は DataTexture の道を先に見るので、この絵だけ圧縮の道へ
    t.image = { width: w, height: h };   // 生の画素（JS の約 1MB）も手放す
    applyAstc(t, mm, true);
    ASTC_RT.leaf = (ASTC_RT.leaf || 0) + 1;
    t.needsUpdate = true;
  };
  const p = encodeInWorker({ levels, rgba: true, width: w, height: h }, false);
  if (p) p.then(done);
  else done(levels.map((l) => ({ data: encodeLevel(l.data, l.width, l.height, false, true), width: l.width, height: l.height })));
  return true;
}
// 送り終えた ASTC の中身（mipmaps の data）を JS から手放す（iPhone の顔の絵。11/8 桶狭間・天王寺で 23 枚・約20MB が残っていた。crash_1108）。
//   元の canvas は既に返してあり作り直せない絵だけに使う。裏で符号化中・描き直し待ちの間は待ち、本物を送った後に手放す。
//   手放した後の needsUpdate は無視する（GPU の絵はそのまま。描画器が落ちて戻った時は、今までどおり読み直しに任せる）
function astcDropNow(t) {
  if (!t.isCompressedTexture || t.userData.astcBusy || t.userData.astcAgain || t.userData.astcReady || !t.mipmaps || !t.mipmaps.length || t.mipmaps[0].width < 16) return false;   // 4×4 の仮の絵は手放さない
  // 今の中身を GPU へ送り終えている時だけ（three は送った直後、onUpdate の前に source の版を書く。仮の絵を返した直後は GL の絵が無いので待つ）
  try { const R = RT.renderer; if (!R || !R.properties.get(t).__webglTexture || R.properties.get(t.source).__version !== t.source.version) return false; } catch (e) { return false; }
  let by = 0;
  t.mipmaps = t.mipmaps.map((m) => { by += m.data ? m.data.byteLength : 0; return { width: m.width, height: m.height, data: null }; });
  t.userData.astcDropped = true; ASTC_RT.dropped = (ASTC_RT.dropped || 0) + 1; ASTC_RT.droppedBytes = (ASTC_RT.droppedBytes || 0) + by;
  return true;
}
// now：送り終えた直後（onUpdate の中）に呼ぶ時だけ true。dispose の知らせの中では three の片付けより先に来るので待つ
export function astcDropWhenDone(t, now = true) {
  if (!ASTC_RT.on || !t || t.userData.astcDropped) return;
  // three は送った直後に onUpdate を呼ぶ（今の版を送り終えた印）
  if (now && t.isCompressedTexture && astcDropNow(t)) return;
  t.onUpdate = (x) => { if (astcDropNow(x)) x.onUpdate = null; };
}
// 12/25 クラウド F63（?f63free=1・既定は切・画は同じ）：送り終えた ASTC の中身（mipmaps の data）を JS に持ち続ける絵が d11 設楽原 90 秒で 47 枚・36MB あった
//   （kioku_ab --trace：戦の中の配列の一番＝astc_rt の Worker の答え 64MB）。手放しの道は顔の絵（astcDropWhenDone）と元の canvas を持つ絵（K455 keptDropNow）だけで、
//   元の canvas を縮めた絵・裏で詰めて返った絵・読み込みで詰めた絵は持ったままだった。three が送った直後（onUpdate・source の版が合う時）に中身を手放し、
//   後の needsUpdate は今の顔の絵と同じく送り直さない（GPU の絵はそのまま＝画は同じ）。旗（astcKeepData）・元の canvas のある絵（K455 に任せる）・詰め中は触らない。
//   手放した後の片付け（dispose）と写し（copy）は中身が無く送れないので、数だけ __f63free に出す（戦の中で 0 を確かめる。iPhone は次の戦の前に頁を読み直す）
const F63FREE = typeof location !== 'undefined' && /[?&]f63free=1(&|$)/.test(location.search);
const F63FREE_ARM = new WeakSet();
export const F63FREE_STAT = { n: 0, mb: 0, dispose: 0, copy: 0, skipKept: 0 };
if (F63FREE && typeof window !== 'undefined') window.__f63free = F63FREE_STAT;
function f63FreeNow(t) {
  const u = t.userData || {};
  if (!t.isCompressedTexture || u.astcKeepData || u.astcDropped || u.astcKeptDrop || u.astcBusy || u.astcAgain || u.astcReady || !t.mipmaps || !t.mipmaps.length || !t.mipmaps[0].data || t.mipmaps[0].width < 16) return false;
  if (keptCanvas(t)) { F63FREE_STAT.skipKept++; return false; }   // 元の canvas のある絵は K455（keptDropNow）が手放し、描き直しは canvas から詰め直す
  try { const R = RT.renderer; if (!R || !R.properties.get(t).__webglTexture || R.properties.get(t.source).__version !== t.source.version) return false; } catch (e) { return false; }
  let by = 0;
  t.mipmaps = t.mipmaps.map((m) => { by += m.data ? m.data.byteLength : 0; return { width: m.width, height: m.height, data: null }; });
  u.astcDropped = true; u.f63freed = true; F63FREE_STAT.n++; F63FREE_STAT.mb = +(F63FREE_STAT.mb + by / 1048576).toFixed(1);
  return true;
}
function f63FreeArm(t) {
  if (F63FREE_ARM.has(t)) return;
  F63FREE_ARM.add(t);
  if (typeof window !== 'undefined' && window.__f63freeT) window.__f63freeT.push(new WeakRef(t));   // 量りの口（道具が配列を置いた時だけ）：口を付けた絵を後で数える
  const prev = t.onUpdate;
  t.onUpdate = function (x) { if (prev) prev.call(this, x); try { f63FreeNow(x); } catch (e) { /* 手放せなくても描く */ } };
}
// 12/25 クラウド F63（?f63srcfree=1・既定は切）：写し（clone）の元になるだけで一度も GPU へ送らない ASTC の絵（GLB の具足・兜の絵の見本など。d11 90 秒で 146 枚・100MB）は、
//   写しが送り終えて中身を手放しても（K455・F10）、元が mipmaps の data を持ち続けた（three の copy は段の物を分け合う）。支度の終わり（main.js 開戦の札の前）に、
//   写しを一度でも作られ・自分は一度も送られず・元の画像（keptCanvas）を持つ元だけ、元の画像の送り方へ戻して ASTC の中身を手放す（K455 の dispose の戻し方と同じ）。
//   後でその元を写すと、写しは元の画像から詰め直す（画は同じ・詰めの手間は掛かる）。元そのものが後で描かれると詰めずに送られるので、数を __f63srcfree.drawn に出す（0 を確かめる）
const F63SRCFREE = typeof location !== 'undefined' && /[?&]f63srcfree=1(&|$)/.test(location.search);
const F63SRC_ALL = [], F63SRC_CLONED = new WeakSet(), F63SRC_WHO = new WeakMap();
export const F63SRC_STAT = { n: 0, mb: 0, notCloned: 0, uploaded: 0, noSrc: 0, busy: 0, drawn: 0, copyAfter: 0, sites: {} };
if (F63SRCFREE && typeof window !== 'undefined') window.__f63srcfree = F63SRC_STAT;
if (F63SRCFREE && typeof window !== 'undefined') window.__f63srcAll = { all: F63SRC_ALL, cloned: F63SRC_CLONED, who: F63SRC_WHO };   // 12/28 立身 4・5番：量りの口（旗の時だけ）
function f63Who() { return String(new Error().stack).split('\n').slice(2, 14).filter((l) => /\/src\//.test(l) && !/astc_rt|three\.module/.test(l)).slice(0, 2).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^)]*\/([\w.]+\.js):(\d+):\d+\)?/, '$1:$2')).join(' < ') || '(src の外)'; }
export function f63SrcFree() {
  if (!F63SRCFREE || !ASTC_RT.on) return 0;
  const R = RT.renderer; let n0 = F63SRC_STAT.n;
  for (const w of F63SRC_ALL) {
    const t = w.deref(); if (!t || t.userData.f63srcFreed || !t.isCompressedTexture || !t.mipmaps || !t.mipmaps[0] || !t.mipmaps[0].data) continue;
    if (!F63SRC_CLONED.has(t)) { F63SRC_STAT.notCloned++; let b0 = 0; for (const m of t.mipmaps) b0 += m.data ? m.data.byteLength : 0; F63SRC_STAT.notClonedMB = +((F63SRC_STAT.notClonedMB || 0) + b0 / 1048576).toFixed(1); { const wk = F63SRC_WHO.get(t) || '?'; const W = F63SRC_STAT.who || (F63SRC_STAT.who = {}); W[wk] = +((W[wk] || 0) + b0 / 1048576).toFixed(1); } if ((F63SRC_STAT.ex || (F63SRC_STAT.ex = [])).length < 8) F63SRC_STAT.ex.push((t.name || '?') + ' ' + t.mipmaps[0].width + (keptCanvas(t) ? ' 元あり' : ' 元なし')); continue; }
    try { if (R && R.properties.get(t).__webglTexture) { F63SRC_STAT.uploaded++; continue; } } catch (e) { continue; }
    const u = t.userData; if (u.astcBusy || u.astcAgain || u.astcReady || u.astcKeepData) { F63SRC_STAT.busy++; continue; }
    const c = keptCanvas(t); if (!c) { F63SRC_STAT.noSrc++; continue; }
    let by = 0; for (const m of t.mipmaps) by += m.data ? m.data.byteLength : 0;
    t.isCompressedTexture = false; t.mipmaps = []; t.format = THREE.RGBAFormat;
    t.generateMipmaps = u.astcGenMips !== false; t.flipY = u.astcFlip !== false; if (u.astcMin !== undefined) t.minFilter = u.astcMin;
    if (t.image !== c) t.image = c;
    u.astcN = Math.max(0, (u.astcN || 1) - 1); u.f63srcFreed = true;
    const prev = t.onUpdate; t.onUpdate = function (x) { F63SRC_STAT.drawn++; if (prev) prev.call(this, x); };
    F63SRC_STAT.n++; F63SRC_STAT.mb = +(F63SRC_STAT.mb + by / 1048576).toFixed(1);
  }
  return F63SRC_STAT.n - n0;
}
// 入れる（iPhone、または ?astc=1 で。ASTC の無い機械は何もしない）
export function installCanvasAstc(renderer, force = false) {
  if (ASTC_RT.on) return true;
  const tight = MEM_TIGHT || force;
  if (!tight) return false;
  let ok = false;
  try { ok = !!(renderer && renderer.extensions && renderer.extensions.has('WEBGL_compressed_texture_astc')); } catch (e) { ok = false; }
  if (!ok) return false;
  RT.renderer = renderer;
  // 2D の canvas は既定で「よく読む」（CPU の絵）に。絵にする canvas は送る時に必ず全部を読み出して圧縮するので、GPU の絵だと一枚ごとに GPU から写し戻す待ちが入る
  //   （11/9 設楽原の組立て：256×512 一枚の読み出しが約 90ms・110 枚で約 10 秒。CPU の絵なら約 6ms）。GPU process の IOSurface も使わない（上の 500MB の縁）。
  //   呼ぶ所が willReadFrequently を書いた時はそのまま
  if (typeof HTMLCanvasElement !== 'undefined' && !HTMLCanvasElement.prototype.__astcWrf) {
    const gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      if (type === '2d' && (!opts || opts.willReadFrequently === undefined)) opts = Object.assign({ willReadFrequently: true }, opts);
      return gc.call(this, type, opts);
    };
    HTMLCanvasElement.prototype.__astcWrf = true;
  }
  const P = THREE.Texture.prototype;
  const d = Object.getOwnPropertyDescriptor(P, 'needsUpdate');
  if (!d || !d.set) return false;
  Object.defineProperty(P, 'needsUpdate', {
    configurable: true,
    get: d.get,
    set(v) {
      if (v === true && this.userData && this.userData.astcDropped) { ASTC_RT.dropSkip = (ASTC_RT.dropSkip || 0) + 1; return; }   // 中身を手放した絵は送り直さない（上の astcDropWhenDone）
      if (v === true && this.userData && this.userData.astcKeptDrop && this.image && this.image.__f10stub) { ASTC_RT.dropSkip = (ASTC_RT.dropSkip || 0) + 1; return; }   // 12/29 K1801：元も中身も手放した絵は、GPU の絵のまま（片付けた後にまた使う時は f10_texfree.js が元から作り直す）
      if (v === true && this.userData && this.userData.astcKeptDrop) this.userData.astcKeptDrop = false;   // 中身を手放した絵の描き直し：下の convert が canvas から作り直す（K455）
      if (v === true && !this.isDataTexture && !this.isVideoTexture && !this.isDepthTexture && !this.isFramebufferTexture && !this.isCubeTexture && !this.isRenderTargetTexture && !this.isData3DTexture && !this.isDataArrayTexture && (isCanvas(this.image) || this.userData.astcCanvas || this.userData.astcImg && isImg(this.image))) {
        try { convert(this); } catch (e) { this.userData.noAstc = true; }
      } else if (v === true && !this.userData.astcImg && isImg(this.image)) imgLater(this);
      if (F63FREE && v === true && this.isTexture && !this.isRenderTargetTexture) f63FreeArm(this);
      if (F63SRCFREE && v === true && this.isTexture && !F63SRC_WHO.has(this)) F63SRC_WHO.set(this, f63Who());   // 12/25 F63：作った所（量り）   // 12/25 F63（?f63free）：送った直後に ASTC の中身を手放す口を付ける
      d.set.call(this, v);
    },
  });
  // 中身を手放した絵を片付けた（dispose）後にまた使われた時は、元の canvas のまま送る（null の中身を送らない。K455）
  const dispose = P.dispose;
  P.dispose = function () {
    const r = dispose.call(this);
    if (F63FREE && this.userData && this.userData.f63freed) F63FREE_STAT.dispose++;   // 12/25 F63：手放した絵の片付け（また使われると中身が無い）
    // ここで符号化し直さない（戦の終わりに何百枚も片付く時に裏の仕事が山になる）。元の canvas の送り方へ戻すだけ（次の描き直しでまた圧縮する）
    if (this.userData && this.userData.astcKeptDrop) {
      const c = keptCanvas(this);
      this.userData.astcKeptDrop = false; this.isCompressedTexture = false; this.mipmaps = []; this.format = THREE.RGBAFormat;
      this.generateMipmaps = this.userData.astcGenMips !== false; this.flipY = this.userData.astcFlip !== false;
      if (this.userData.astcMin !== undefined) this.minFilter = this.userData.astcMin;
      if (c && this.image !== c) this.image = c;
    }
    return r;
  };
  // 圧縮済みの絵を clone すると、形式（ASTC）と mipmaps は写るが「圧縮の印」（isCompressedTexture）は写らない。
  // ASTC の形式のまま canvas として送られ、WebGL が Type error で絵を捨てていた（10/27 実機：金ヶ崎・墨俣・姉川）。写しにも印を付ける
  const copy = P.copy;
  P.copy = function (source) {
    copy.call(this, source);
    if (NAMA_ON && source && source.userData && source.userData.astcImg) namaNote(this);   // 12/29 K1801：元を分け合う写しも数える
    if (F63SRCFREE && source && source.userData) { if (source.isTexture) F63SRC_CLONED.add(source); if (source.userData.f63srcFreed) { F63SRC_STAT.copyAfter++; const st = String(new Error().stack).split('\n').slice(2, 5).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^)]*\/([\w.]+\.js):(\d+):\d+/, '$1:$2')).join(' < ').slice(0, 160); F63SRC_STAT.sites[st] = (F63SRC_STAT.sites[st] || 0) + 1; } }   // 12/25 F63：写しの元を覚える・手放した後の写しの所を数える
    if (F63FREE && source && source.userData && source.userData.f63freed) F63FREE_STAT.copy++;   // 12/25 F63：手放した絵の写し（中身が無い）
    if (source && Object.prototype.hasOwnProperty.call(source, 'isCompressedTexture') && source.isCompressedTexture && !Object.getPrototypeOf(this).isCompressedTexture) {
      this.isCompressedTexture = true;
      for (const k of ['astcBusy', 'astcReady', 'astcAgain', 'astcCanvas']) delete this.userData[k];   // 元の符号化の途中の印・JSON で壊れた canvas は持ち越さない
    }
    return this;
  };
  ASTC_RT.on = true;
  return true;
}
