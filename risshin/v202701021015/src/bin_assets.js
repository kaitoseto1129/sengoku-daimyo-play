// 大きな素材（GLB・城の部品の箱）の読み口。
// iPhone（WebKit）は asset_<名>.js の base64 の文字列を、元の文（16 bit）と文字列の値の二重で持ち続け、
// 一つの戦の WebContent（上限 2GB）を 100MB ほど食っていた（10/19 実機）。
// そこで src/bin/<名>.bin（base64 を戻した生の bytes。prototype/tools/asset_bin.mjs が作る）を fetch で読み、
// 無い時だけ asset_<名>.js（base64）へ戻る。読んだ bytes は使い終われば手放される。
// 応答や本文が途中で止まっても、出陣の支度を待ち続けず既存の代替素材へ進む。
import { gotBytes } from './net_beat.js';
// 12/26 クラウドせ（Web 版の iPad Safari で読み込みが 18〜26% で止まる・長い）：前は届き終わるまでの総時間で三十秒を切っていたので、遅い回線では
//   城（cgt 3.85MB）・具足の絵などの大きい物が届く途中で毎回切られ、さらに大きい base64 の版（asset_*.js）を読み直してまた切られていた（1.2Mbps の見なしで
//   cgt.bin・domaru_col・asset_cgt.js が打ち切り）。届いている間は待ち、三十秒なにも届かない時だけ切る（止まった時に先へ進むのは前と同じ・?k1226bin=0 で前）
const K1226BIN = typeof location === 'undefined' || !/[?&]k1226bin=0(&|$)/.test(location.search);
// 12/31 iMac JPjoy（K1753 の続き・docs/specs/k1231_yominaoshi.md）：形と絵の読み口に読み直しが無く、電波が一度切れただけで、足軽・侍・武将・馬の形がその頁の間ずっと出なかった
//   （loadK697・loadK2・loadK705 は一度しくじると二度と読まない）。つながりの失敗と「混んでいる」（408・429・5xx）の時だけ、0.6 秒と 1.5 秒おいて読み直す。
//   ・置き場に無い（404）・三十秒なにも届かない（AbortError）は前の通りすぐ次の手へ。読めた時は一度も待たない
//   ・三度とも駄目なら五秒の間は待たずに返す（電波が無い時に、本の数だけ待ちが積もらないように）
//   ・アプリの中（手元の置き場）は前のまま。?k1231yn=0 で前
const YN_ON = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '') && location.hostname !== 'appassets.androidplatform.net' && !/[?&]k1231yn=0(&|$)/.test(location.search);
let ynDown = -1e9;
class YnBusy extends Error {}
const ynBusy = (r) => { if (YN_ON && (r.status === 408 || r.status === 429 || r.status >= 500)) throw new YnBusy('混んでいる ' + r.status); };
export async function yominaosu(run, { on = YN_ON, waits = [600, 1500], sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = () => performance.now() } = {}) {
  for (let i = 0; ; i++) {
    try { return await run(); } catch (e) {
      if (!on || e?.name === 'AbortError' || now() - ynDown < 5000) throw e;
      if (i >= waits.length) { ynDown = now(); throw e; }
      await sleep(waits[i]);
    }
  }
}
// 素材を生の bytes で。置き場に無い・読み直しても混んでいる時は null、つながらない時は投げる
export const binaryBytes = (url) => yominaosu(() => binaryBytesOnce(url)).catch((e) => { if (e instanceof YnBusy) return null; throw e; });
async function binaryBytesOnce(url) {
  if (K1226BIN) return binaryBytesIdle(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const r = await fetch(url, { signal: controller.signal });
    ynBusy(r);
    return r.ok ? await r.arrayBuffer() : null;
  } finally { clearTimeout(timer); }
}
async function binaryBytesIdle(url) {
  const controller = new AbortController();
  let timer = 0;
  const poke = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(), 30000); };
  poke();
  try {
    const r = await fetch(url, { signal: controller.signal });
    ynBusy(r);
    if (!r.ok) return null;
    const reader = r.body && r.body.getReader ? r.body.getReader() : null;
    if (!reader) { poke(); return await r.arrayBuffer(); }
    const len = +(r.headers.get('content-length') || 0);
    // 長さが分かれば一つの束へ直に詰める（寄せ集めの写しで二倍持たない）
    let out = len > 0 ? new Uint8Array(len) : null, n = 0;
    const parts = [];
    for (;;) {
      poke();
      const { done, value } = await reader.read();
      if (done) break;
      if (out && n + value.length <= out.length) out.set(value, n);
      else { if (out) { parts.push(out.subarray(0, n)); out = null; } parts.push(value); }
      n += value.length; gotBytes(value.length);   // 支度の見張りと円へ「届いている」と伝える（net_beat.js）
    }
    if (out) return n === out.length ? out.buffer : out.slice(0, n).buffer;
    const all = new Uint8Array(n); let o = 0;
    for (const p of parts) { all.set(p, o); o += p.length; }
    return all.buffer;
  } finally { clearTimeout(timer); }
}
// K736：読んだ bytes（ArrayBuffer）→ 素材の名。glb_loader.js が GLB の中の絵を ASTC（src/bin/tex/<名>_i<番号>.astc.bin）へ替える時に引く
export const ASSET_OF = new WeakMap();
// 人・具足・馬はアプリ同梱の形だけを読む。失敗時も巨大な文字列を取り込まない。
const battleModels = new Set(['mhbody', 'mhhead', 'mhhand', 'soldier', 'head', 'domaru', 'kabuto', 'menpo', 'horse', 'yoroi']);
export async function assetBytes(name) {
  if (battleModels.has(name)) {
    // K741（11/30 クラウド）：src/bin/<名>.bin と assets/battle/<名>.glb は同じ中身（bootload_glb.mjs が揃える・cmp で一致）。
    // 携帯のアプリは assets/battle を写さないので、先に .glb を読むと戦ごとに十回「見つかりません」が出ていた。同梱の .bin を先に読む。
    let buf = null;
    try { buf = await binaryBytes(new URL('./bin/' + name + '.bin', import.meta.url)); }
    catch (e) { /* 置いていない時は assets/battle の .glb へ */ }
    if (!buf) buf = await binaryBytes(new URL('../assets/battle/' + name + '.glb', import.meta.url));
    if (!buf) throw new Error('同梱の形を読めませんでした：' + name);
    return new Uint8Array(buf);
  }
  try {
    const buf = await binaryBytes(new URL('./bin/' + name + '.bin', import.meta.url));
    if (buf) { ASSET_OF.set(buf, name); return new Uint8Array(buf); }
  } catch (e) { /* 置いていない・取れない時は base64 へ */ }
  const { readAsset } = await import('./asset_reader.js');
  return readAsset(name, 'bytes');
}

// ---- K675（11/26 iPad の桶狭間 2分で 2,268MB）：ファイルから読んだ圧縮の絵の中身を、GPU へ送った後に JS から手放す ----
// 送り終えた絵の mipmaps（読んだ束そのもの）を JS が持ち続け、桶狭間で約15MB が WebContent に残っていた（人・馬・甲冑・地面・草木の絵）。
// 送った後（three の onUpdate）に、その絵の mipmaps を「大きさだけの段」に替える。後でまた中身が要る時（片付けの後に描く・送り直し・写し）は、
// 同じ大きさの灰色の段（ASTC の一色の塊）をその場で渡して描きを止めず、裏でファイルを読み直して本物に戻す（読み直しは手元のファイル）。
// 描く物・絵は同じ。?nofiledrop で前と比べる
const FILE_MIPS = new WeakMap();   // mipmaps の配列 → { reload：同じ段を読み直す, bw, bh, srgb }
let fileDropOn = null;
function fileDropInstall(THREE) {
  if (fileDropOn !== null) return fileDropOn;
  fileDropOn = !/[?&]nofiledrop/.test(location.search) && !/nofiledrop/.test(String(window.__autoplay || ''));
  if (!fileDropOn) return false;
  // three は送り終えた直後に texture.onUpdate(texture) を呼ぶ。絵ごとに付けず、印の付いた段を持つ絵だけを見る既定の口を置く（自分で onUpdate を付けた絵はそちらが先）
  const P = THREE.Texture.prototype;
  const own = new WeakMap();
  Object.defineProperty(P, 'onUpdate', {
    configurable: true,
    get() { return own.get(this) || fileDropAfterUpload; },
    set(v) { if (v) own.set(this, v); else own.delete(this); },
  });
  // 12/23 kaito2（K1326）：手放した絵を写す（clone・copy）と、three の Texture.copy が元の mipmaps を読んで灰色の段を作らせ、写しの側は灰色の段の写しを持ったまま
  //   読み直されなかった。写す時は元の口を踏まず、写しにも同じ「要る時に読み直す口」を付ける（写しが先に描かれても、その絵が自分で読み直す）
  const copy0 = P.copy;
  P.copy = function (src) {
    const D = src && src !== this ? Object.getOwnPropertyDescriptor(src, 'mipmaps') : null;
    if (!D || !D.get || !D.get.__fd) return copy0.call(this, src);
    Object.defineProperty(src, 'mipmaps', { value: [], writable: true, configurable: true, enumerable: true });
    try { copy0.call(this, src); } finally { Object.defineProperty(src, 'mipmaps', D); }
    Object.defineProperty(this, 'mipmaps', D); FILE_DROP.copy++;
    return this;
  };
  return true;
}
function fileDropAfterUpload(t) {
  const arr = Object.getOwnPropertyDescriptor(t, 'mipmaps')?.value, e = arr && entOfArr(arr);
  if (!e || !t.isCompressedTexture) return;
  try { const R = window.__renderer; if (!R || !R.properties.get(t).__webglTexture || R.properties.get(t.source).__version !== t.source.version) return; } catch (err) { return; }
  const dims = arr.map((m) => [m.width, m.height]);
  // 12/10 クラウドさ（おかしい所 551 越前・大滝寺「始めの二十数秒 地面が真っ白で、黒い笠が宙に浮く」）：送り直しの間の仮の段が一律の灰色（線形 0.22）で、
  //   草の写真（平均 0.07）の三倍の明るさの白っぽい野になり、地に落ちた黒い笠だけが浮いて見えた。手放す前に一番小さい段（その絵の平均の色の塊・16 byte）を覚え、仮の段に敷く。?k551=0 で前
  const last = arr[arr.length - 1], avg = K551 && last && last.data && last.data.byteLength === 16 && last.width <= e.bw && last.height <= e.bh ? last.data.slice(0, 16) : null;
  FILE_DROP.n++; for (const m of arr) FILE_DROP.bytes += m.data ? m.data.byteLength : 0;
  fileDropDefine(t, dims, e, avg);
}
// 段の中身を外して「要る時に読み直す口」に替える（送った後の手放しと、K1326 の「一度も送られない絵」の手放しで同じ口）
function fileDropDefine(t, dims, e, avg) {
  Object.defineProperty(t, 'mipmaps', {
    configurable: true, enumerable: true,
    // 中身が要る時：灰色の段を渡し、裏で本物を読み直して送り直す
    get: fileDropGetter(dims, e, avg),
    set(v) { Object.defineProperty(this, 'mipmaps', { value: v, writable: true, configurable: true, enumerable: true }); },
  });
}
function fileDropGetter(dims, e, avg) {
  const g = function () {
    {
      const ph = dims.map(([w, h]) => ({ width: w, height: h, data: flatBlocks(w, h, e, avg) }));
      Object.defineProperty(this, 'mipmaps', { value: ph, writable: true, configurable: true, enumerable: true });
      FILE_DROP.restore++; if (window.__fdLog) { const k = (new Error().stack || '').split('\n').slice(2, 5).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^)]*\/([\w.]+\.js):(\d+):\d+/, '$1:$2').slice(0, 60)).join(' < '); window.__fdLog[k] = (window.__fdLog[k] || 0) + 1; }   // 確かめ用：誰が中身を読んだか
      e.reload().then((m) => { if (m && this.mipmaps === ph) { this.mipmaps = m; this.needsUpdate = true; } }).catch(() => { /* 読めなければ灰色のまま */ });
      return ph;
    }
  };
  g.__fd = 1;
  return g;
}
export const FILE_DROP = { n: 0, bytes: 0, restore: 0, idle: 0, idleBytes: 0, copy: 0 };
// ---- 12/23 kaito2 落ちる戦②（K1326 佐和山 段8・K1327 手取川の落ち＝記憶の天井）：読み込んだのに一度も GPU へ送られない絵の中身を手放す ----
//   量り（prototype/tools/_k2_live.mjs・佐和山 40 秒）：生きている外の入れ物 181MB のうち、ファイルから読んだ絵の束が 26MB。その大半は、戦に出ない具足の絵
//   （kacchu2 の雑兵・武将・大将の色・照り・抜き・法線 各 2.4〜0.9MB、髪、鎧）で、一度も描かれないので「送った後に手放す」口（上）に掛からず戦の間ずっと残っていた。
//   読んでから minAge ミリ秒たっても送られていない絵は、段の中身を外して上と同じ「要る時に読み直す口」に替える（後で出番が来た絵は、その絵の平均の色の段で一度描き、裏で読み直して本物へ）。
//   isUp：その絵が GPU にあるか（main.js の renderer.properties で見る）。?k1326mem=0 で前（k1326_mem.js が呼ばない）
export function dropIdleFileTextures(isUp, minAge = 20000) {
  if (!fileDropOn) return 0;
  const now = performance.now(); let by = 0;
  for (const r of FILE_TEX) {
    const t = r.deref();
    if (!t) { FILE_TEX.delete(r); continue; }
    const D = Object.getOwnPropertyDescriptor(t, 'mipmaps');
    if (!D || D.get) { if (D && D.get) FILE_TEX.delete(r); continue; }
    const arr = D.value, e = arr && arr.length && entOfArr(arr);
    if (!e || !t.isCompressedTexture || now - (FILE_T0.get(t) || 0) < minAge) continue;
    try { if (isUp(t)) continue; } catch (err) { continue; }
    let n = 0, okData = true; for (const m of arr) { if (!m || !m.data) okData = false; else n += m.data.byteLength; }
    if (!okData || !n) continue;
    const last = arr[arr.length - 1], avg = K551 && last.data.byteLength === 16 && last.width <= e.bw && last.height <= e.bh ? last.data.slice(0, 16) : null;
    fileDropDefine(t, arr.map((m) => [m.width, m.height]), e, avg);
    FILE_DROP.idle++; FILE_DROP.idleBytes += n; by += n; FILE_TEX.delete(r);
  }
  return by;
}
const FILE_T0 = new WeakMap();   // 絵 → 読んだ時刻（読んですぐの絵は、これから送られるので手放さない）
// 12/05 F23b（K727 稲葉山の開戦の山）：ファイルから読んだ圧縮の絵（読み直せる物）を弱く覚える。遊ぶ人の道の支度（main.js paceTextureUploads）が、
//   場面にまだ出ていない絵（馬・侍大将や雑兵の具足・名のある将など。稲葉山の開戦で 74 枚 50MB）も GPU へ送り、送った後に JS の中身を手放せるように（?prefile=1 の試し）
// 12/05 F23b（司令塔「GLB の中の絵を送った後に手放す」）：GLB の絵は読み込みの手（GLTFLoader）が sampler ごとに clone し、three の Texture.copy は
//   mipmaps の配列を写し直す（中の段は同じ物）。手放しの札（FILE_MIPS）は元の配列で引くので、clone の絵（稲葉山の兜 7 枚 2.6MB）が送った後も中身を持ち続けた。
//   段の一つずつから札を引けるようにし、配列が違っても同じ段の並びなら同じ札で手放す。?f23glbfree=0 で前
if (typeof location !== 'undefined' && /[?&]fdlog(&|=|$)/.test(location.search) && typeof window !== 'undefined') window.__fdLog = window.__fdLog || {};   // 読み直しの呼び元を数える（確かめ用）
const MIP_ENT = new WeakMap();   // 段（{ data, width, height }）→ [札, 何段目]
const GLB_FREE = typeof location === 'undefined' || !/[?&]f23glbfree=0(&|$)/.test(location.search);
function noteMips(arr, ent) { if (GLB_FREE && arr) arr.forEach((m, i) => { if (m && typeof m === 'object') MIP_ENT.set(m, [ent, i]); }); }
function entOfArr(arr) {
  const e = FILE_MIPS.get(arr);
  if (e || !GLB_FREE || !arr || !arr.length) return e;
  const h = MIP_ENT.get(arr[0]);
  if (!h) return undefined;
  const [ent, first] = h;
  for (let i = 1; i < arr.length; i++) { const x = MIP_ENT.get(arr[i]); if (!x || x[0] !== ent || x[1] !== first + i) return undefined; }
  const out = first ? slicedEntry(ent, first) : ent;
  FILE_MIPS.set(arr, out);
  return out;
}
const FILE_TEX = new Set();
function noteFileTex(t) { if (typeof WeakRef === 'function' && t) { FILE_TEX.add(new WeakRef(t)); FILE_T0.set(t, performance.now()); } }
export function pendingFileTextures(isUp) {
  const out = [];
  for (const r of FILE_TEX) {
    const t = r.deref();
    if (!t) { FILE_TEX.delete(r); continue; }
    const D = Object.getOwnPropertyDescriptor(t, 'mipmaps');   // 手放した後の絵は読まない（読むと灰色の段と読み直しが始まる）
    if (!D || D.get || !D.value || !entOfArr(D.value)) { if (D && D.get) FILE_TEX.delete(r); continue; }
    if (isUp(t)) continue;
    out.push(t);
  }
  return out;
}
// 一色の ASTC の塊（void extent・LDR）。色の絵は灰色、色でない絵（法線など）は平らな向き
const K551 = typeof location === 'undefined' || !/[?&]k551=0(&|$)/.test(location.search);
function flatBlocks(w, h, e, avg = null) {
  const n = Math.ceil(w / e.bw) * Math.ceil(h / e.bh), out = new Uint8Array(n * 16);
  if (avg) { for (let i = 0; i < n; i++) out.set(avg, i * 16); return out; }   // 551：その絵の平均の色の塊を敷く
  const c = e.srgb ? [0x80, 0x80, 0x80] : [0x80, 0x80, 0xff];
  const blk = [0xfc, 0xfd, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, c[0], c[0], c[1], c[1], c[2], c[2], 0xff, 0xff];
  for (let i = 0; i < n; i++) out.set(blk, i * 16);
  return out;
}
function fileMipsEntry(reload, bw, bh, srgb) {
  const ent = { reload: null, bw, bh, srgb };
  ent.reload = async () => { const m = await reload(); if (m) { FILE_MIPS.set(m, ent); noteMips(m, ent); } return m; };
  return ent;
}
// 縮めた絵（textureAtMost）の読み直し：元の読み直しの first 段目から後ろ。段の配列は掴まない（上と同じ訳）
function slicedEntry(e, first) {
  const ent = { ...e, reload: null };
  ent.reload = () => e.reload().then((m) => { const r = m && m.slice(first); if (r) FILE_MIPS.set(r, ent); return r; });
  return ent;
}
// 読んだ段に「読み直し方」を付ける（ground_photo.js の地面の写真も）
export async function markFileMips(mipmaps, reload, { bw = 4, bh = 4, srgb = true } = {}) {
  const THREE = await import('three');
  if (!fileDropInstall(THREE)) return mipmaps;
  // K727（12/04 F23）：読み直しの関数が段の配列（mipmaps）そのものを掴むと、送った後に絵から外した中身（読んだファイル丸ごと）が、
  //   その絵の「中身が要る時」の口（e.reload）経由でずっと残った（稲葉山 開戦54秒で圧縮の絵の写し 59MB）。配列は掴まず、札（ent）だけを持つ
  const ent = fileMipsEntry(reload, bw, bh, srgb);
  FILE_MIPS.set(mipmaps, ent); noteMips(mipmaps, ent);
  return mipmaps;
}

// ---- 圧縮した絵（ASTC 4x4）。prototype/tools/astc_tex.py が src/bin/tex/<名>.astc.bin に書く ----
// iPhone の WebContent は GPU の texture も 2GB の壁に乗るので、jpg（4 byte/px）を ASTC（1 byte/px・mip 込み）で読む。
// ASTC の無い機械（古い Windows など）では null を返し、呼ぶ側が jpg へ戻る。
let astcOK = null;
export function astcCan() { return astcSupported(); }   // 12/19 F24：busho3d.js の ?f24gpu が、どの形式の絵を読むかを知るため
function astcSupported() {
  if (astcOK !== null) return astcOK;
  try {
    const rd = window.__renderer;
    if (rd && rd.extensions) astcOK = !!rd.extensions.has('WEBGL_compressed_texture_astc');
    else { const gl = document.createElement('canvas').getContext('webgl2'); astcOK = !!(gl && gl.getExtension('WEBGL_compressed_texture_astc')); }
  } catch (e) { astcOK = false; }
  return astcOK;
}
// T2（1/2・docs/specs/t2_te_0102.md）：絵の一部の升だけを差し替える当て布（tools/t2te_ate.py）。読み込みの時に一度だけ。絵の大きさ・GPU の記憶は変わらない
//   'T2TE' 升の幅(1) 数(2) ＋ [段(1) 升の x y 幅 高さ(2×4) 升(16 byte)…]
async function ateruAstc(mipmaps, ate, bw, bh) {
  const b = await binaryBytes(new URL('./bin/tex/' + ate + '.astc.bin', import.meta.url)); if (!b) return 0;
  const d = new DataView(b); if (d.getUint32(0, false) !== 0x54325445 || d.getUint8(4) !== bw || bw !== bh) return 0;
  let o = 7, n = d.getUint16(5, true);
  for (; n > 0; n--) {
    const m = mipmaps[d.getUint8(o)], x = d.getUint16(o + 1, true), y = d.getUint16(o + 3, true), w = d.getUint16(o + 5, true), h = d.getUint16(o + 7, true); o += 9;
    const row = Math.ceil(m.width / bw) * 16;
    for (let j = 0; j < h; j++) { m.data.set(new Uint8Array(b, o, w * 16), (y + j) * row + x * 16); o += w * 16; }
  }
  return 1;
}
export async function compressedTex(name, { srgb = true, anisotropy = 4, wrap = null, ate = '' } = {}) {
  if (!astcSupported()) return null;
  let buf;
  try { buf = await binaryBytes(new URL('./bin/tex/' + name + '.astc.bin', import.meta.url)); if (!buf) return null; } catch (e) { return null; }
  const dv = new DataView(buf);
  if (dv.getUint32(0, false) !== 0x41535443) return null;   // 'ASTC'
  const width = dv.getUint16(4, true), height = dv.getUint16(6, true), levels = dv.getUint8(8);
  // ブロックの大きさ（tools/astc_enc.py が 9・10 byte 目に書く。無い古い書式は 4x4）
  let bw = 4, bh = 4, o = 9;
  if (buf.byteLength > 15 && dv.getUint16(11, true) === width && dv.getUint16(13, true) === height && [4, 5, 6, 8, 10, 12].includes(dv.getUint8(9)) && [4, 5, 6, 8, 10, 12].includes(dv.getUint8(10))) { bw = dv.getUint8(9); bh = dv.getUint8(10); o = 11; }
  const mipmaps = [];
  for (let i = 0; i < levels; i++) {
    const w = dv.getUint16(o, true), h = dv.getUint16(o + 2, true), n = dv.getUint32(o + 4, true); o += 8;
    mipmaps.push({ data: new Uint8Array(buf, o, n), width: w, height: h }); o += n;
  }
  if (ate) await ateruAstc(mipmaps, ate, bw, bh).catch(() => 0);
  // 12/28 1.14 桶狭間（?f84open・k1228_tex.js 'orm'）：携帯では具足の陰と粗さの絵（*_orm・1024）は一番大きい段を持たない（0.86→0.21MB・名のある将が十人近く並ぶ段で効く）。
  //   色と凹凸の絵は 1024 のまま。縮めた段は中身を写して持ち、読んだファイル丸ごとは掴まない
  if (levels > 1 && width === 1024 && height === 1024 && /_orm(_p)?$/.test(name) && (await import('./k1228_tex.js')).K1228TX('orm') && (await import('./settings.js')).MEM_TIGHT) { mipmaps.shift(); for (const m of mipmaps) m.data = m.data.slice(); }
  const THREE = await import('three');
  await markFileMips(mipmaps, () => compressedTex(name, { srgb, anisotropy, wrap, ate }).then((r) => r && r.mipmaps), { bw, bh, srgb });
  const fmt = THREE['RGBA_ASTC_' + bw + 'x' + bh + '_Format'] || THREE.RGBA_ASTC_4x4_Format;
  const t = new THREE.CompressedTexture(mipmaps, mipmaps[0].width, mipmaps[0].height, fmt, THREE.UnsignedByteType);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = false;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = anisotropy;
  if (wrap) t.wrapS = t.wrapT = wrap;
  t.userData.bin = name;   // 12/05 F02（K564）：どのファイルの絵か（同じ絵の二重を数える印）
  t.needsUpdate = true;
  noteFileTex(t);
  return t;
}
// 読み込みの支度で一度だけ縮める。圧縮済みの縮小段を共有し、再圧縮・距離の巡回はしない。
// 返した絵は呼ぶ側で保管して全員に共用する。元の絵は本人・名将用として残せる。
export async function textureAtMost(t, maxSize) {
  if (Math.max(t.image.width, t.image.height) <= maxSize) return t;
  const THREE = await import('three');
  let small;
  if (t.isCompressedTexture) {
    const first = t.mipmaps.findIndex(m => Math.max(m.width, m.height) <= maxSize);
    if (first < 0) throw new Error('絵の縮小段が足りません');
    const mipmaps = t.mipmaps.slice(first), base = mipmaps[0];
    const e = FILE_MIPS.get(t.mipmaps);
    if (e) FILE_MIPS.set(mipmaps, slicedEntry(e, first));
    small = new THREE.CompressedTexture(mipmaps, base.width, base.height, t.format, t.type);
    small.generateMipmaps = false;
    if (e) noteFileTex(small);
  } else {
    const c = document.createElement('canvas'), scale = maxSize / Math.max(t.image.width, t.image.height);
    c.width = Math.max(1, Math.floor(t.image.width * scale)); c.height = Math.max(1, Math.floor(t.image.height * scale));
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(t.image, 0, 0, c.width, c.height);
    small = new THREE.CanvasTexture(c);
    small.generateMipmaps = t.generateMipmaps;
    small.userData.astcStatic = true;
  }
  small.minFilter = t.minFilter; small.magFilter = t.magFilter; small.flipY = t.flipY;
  small.colorSpace = t.colorSpace; small.anisotropy = t.anisotropy;
  small.wrapS = t.wrapS; small.wrapT = t.wrapT;
  small.repeat.copy(t.repeat); small.offset.copy(t.offset); small.center.copy(t.center); small.rotation = t.rotation;
  small.needsUpdate = true;
  return small;
}
// 圧縮した絵があればそれを、無ければ jpg を読む（flipY=false・色空間・異方性は揃える）
// 12/19 F24（K564 GPU 側・?f24gpu=1 の時だけ・既定は切）：同じ名の絵を別々の所が別々に読み、同じ中身の絵が GPU に二枚載っていた物（yoroi_col＝胴丸の具足 gusoku_scan と飾りの具足 humans_armor）。
//   どちらも読んだ絵を書き換えずに材質へ貼るだけなので、同じ名・同じ色の扱い・同じ異方性なら一つの絵を共有する（画素は同じ）
// 12/28 F24（1.14 の束ね・docs/specs/teishutsu_114_1228.md ⑨①）：F84 の束 ?f84open=1 でも入る（?f24gpu=0 で束の中でも切る）
const F24GPU_TEX = typeof location !== 'undefined' && !/[?&]f24gpu=0(&|$)/.test(location.search) && /[?&](f24gpu|f84open)=1(&|$)/.test(location.search);
const TEXOR_SHARE = new Set(['yoroi_col']), TEXOR_P = new Map(), TEXOR_N = new Map();
if (F24GPU_TEX && typeof window !== 'undefined') window.__f24texorWho = () => [...TEXOR_N].filter(([, n]) => n > 1).map(([k, n]) => ({ k, n, p: TEXOR_P.get(k) }));   // 量りの道具が共有で減った絵を数える
export function texOr(name, url, opt = {}) {
  if (!F24GPU_TEX || !TEXOR_SHARE.has(name)) return texOr0(name, url, opt);
  const key = name + '|' + (opt.srgb ?? true) + '|' + (opt.anisotropy ?? 4);
  let p = TEXOR_P.get(key);
  if (!p) { p = texOr0(name, url, opt); TEXOR_P.set(key, p); p.catch(() => { if (TEXOR_P.get(key) === p) TEXOR_P.delete(key); }); }
  TEXOR_N.set(key, (TEXOR_N.get(key) || 0) + 1);
  return p;
}
async function texOr0(name, url, { srgb = true, anisotropy = 4 } = {}) {
  const t = await compressedTex(name, { srgb, anisotropy });
  if (t) return t;
  const THREE = await import('three');
  const j = await yominaosu(() => new THREE.TextureLoader().loadAsync(url));
  j.flipY = false; j.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; j.anisotropy = anisotropy;
  j.userData.freeImage = true;
  return j;
}
// 12/23 kaito2（K1326・K1327）：戦の中の片付け（k1326_mem.js）はここから読む（main.js は他の係の直しが多く、同じ行でぶつからないように）。?k1326mem=0 で前
if (typeof window !== 'undefined') import('./k1326_mem.js').catch(() => { /* 読めなくても前の通り */ });
