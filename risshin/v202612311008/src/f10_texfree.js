// 12/12 F10（K727・?f10texfree=0 で切・既定は入・司令塔の頼み「絵の CPU 写し」）：GPU へ送り終えた絵の元（中身の変わらない ImageBitmap・img）を、
//   送ってから 30 秒、版（version）が変わらなかった物に限って JS から手放す（元の参照を外し、幅と高さだけの印に替える）。
//   - 圧縮の絵（bin_assets.js の fileDrop・astc_rt.js が既に手放す）・描き先・動画・DataTexture（VAT の表など、後で書き換える物）は触らない。
//   - ImageBitmap・img は他の絵と分け合う事があるので close() はしない（参照を外すだけ。分け合いが無ければ GC が返す）。
//   - 手放した後に needsUpdate が来ても印を送らない（絵の差し替え image = … が先に来れば、その新しい元を今まで通り送る）。
//   - 描く力を失った時は頁を読み直す（main.js webglcontextlost）ので、元から送り直す道は無い。
//   GPU の絵はそのままなので画素は同じ。量り：window.__f10tf（n 枚・bytes 手放した元の大きさ・skip 送らなかった needsUpdate）
// 12/12 既定入り（司令塔：写真で場面替えの後も黒や空にならない事を示した後）。?f10texfree=0 で前
import { F84FREE } from './f84_leak.js';
import { NAMA_ON, NAMA, NAMA_SRC, namaYomu } from './k1801_nama.js';
// 12/28 司令塔（kaito 12/27 二度目「プレイ中に支度をしていますになるのはマジでムカつく」・PC の Chrome）：手放した絵の元が要ると頁を読み直す。
//   記憶に余裕のある PC では手放す得が無く、読み直しの損だけが出る。iPhone・iPad（記憶が狭い）だけ既定で入、PC は ?f10texfree=1 の時だけ入
const F10MOBILE = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const ON = typeof location !== 'undefined' && !/[?&]f10texfree=0(&|$)/.test(location.search) && (F10MOBILE || /[?&]f10texfree=1(&|$)/.test(location.search));
const WAIT_MS = typeof location !== 'undefined' && /[?&]f10tfwait=(\d+)/.test(location.search) ? +RegExp.$1 : 30000;   // 確かめ用：?f10tfwait=<ms> で待ちを替える（前後の画素の比べで手放す前を描く時）
// 12/12 F10（?f10astcfree=0 で切・既定は入・司令塔）：元の canvas・画像を既に返した圧縮の絵（astc_rt.js の astcStatic・ground_photo など。image が大きさだけの印）が
//   持ち続ける ASTC の段（mipmaps の data）を、送り終えて 30 秒版の変わらない物に限って手放す。ファイルの絵（userData.bin＝bin_assets の fileDrop が読み直しの口つきで手放す）・
//   符号化の途中・元の canvas を持つ絵（astc_rt の keptDrop が受け持つ）は触らない。守りは f10texfree と同じ（送り直しを止める・空の段を GL へ渡す時と文脈の戻りは頁を読み直す）
// 12/13 既定入り（司令塔：三戦 13〜21MB 減・画素差 0・入切の照らし同じ・関所 通）。?f10astcfree=0 で前
const CF = typeof location !== 'undefined' && !/[?&]f10astcfree=0(&|$)/.test(location.search) && (F10MOBILE || /[?&]f10astcfree=1(&|$)/.test(location.search));
// 12/13 F10（?f10imgfree=0 で切・既定は入・司令塔「持ちっぱなし」）：圧縮して送り、圧縮の段は手放し済み（astc_rt の keptDrop）なのに、作り直し用に元の ImageBitmap・img（astcImg）を
//   持ち続ける絵（武将の具足・写真の絵など）の元を、送り終えて 30 秒版の変わらない物に限って手放す。canvas（描き直す物がある）は触らない。守りは f10texfree と同じ
// 12/13 既定入り（司令塔の認め・文脈の失いの後も絵あり）。?f10imgfree=0 で前
const IF = typeof location !== 'undefined' && !/[?&]f10imgfree=0(&|$)/.test(location.search) && (F10MOBILE || /[?&]f10imgfree=1(&|$)/.test(location.search));
// 12/19 F10（既定は切・?f10tfheld=1 で入〔K576 の決まり〕・司令塔「二戦目で頁を読み直す」）：手放した絵を片付け（texture.dispose）で GL から消すと、同じ頁で次の戦がその絵をもう一度使う時に
//   送る元が無く、頁を読み直していた（askReload の gl・glc。遊ぶ人は戦の間で読み直すが、箱の Chrome の続けての流し・?keeppage では二戦目で読み直す）。
//   手放した絵の片付けは GL の絵を消さずに残し（three の持ち物もそのまま＝次に使う時は送り直さずに今の絵で描く＝画素は同じ）、
//   その絵の元（Source）が JS から返った時（FinalizationRegistry）に GL の絵を消す（どこからも使えないので消してよい）。元を差し替えた絵は今まで通り片付ける。
// 12/27 立身 K1227SS（?k1227ss=1 で入・既定は切。App Store 星1「始まって30秒で止まる、その繰り返し」・docs/specs/start_stop_1227.md）：
//   この手放しは送って 30 秒で元を放し、その絵が片付け（dispose）の後にもう一度使われると、頁を読み直して同じ戦を続けていた。続けた頁でも 30 秒で同じ事が起き、
//   「支度をしています」→戦→30 秒→「支度をしています」の輪になる。①片付けを止める口（上の HOLD）を入れて、放した絵の GL の絵を元が生きている間は残す＝もう一度使っても送り直さない（読み直しの元を断つ）
//   ②それでも読み直した時（描く力の戻りなど）は、続けた頁では 15 分（一戦の長さ）この手放しを止める（輪を二度回さない）
const SS = typeof location !== 'undefined' && /[?&]k1227ss=1(&|$)/.test(location.search);
const SS_KEY = 'risshin-k1227tf';
const SS_OFF = SS && (() => { try { const o = JSON.parse(localStorage.getItem(SS_KEY) || 'null'); return !!o && Date.now() - o.at < 15 * 60 * 1000; } catch (e) { return false; } })();
const HOLD = typeof location !== 'undefined' && (SS || /[?&]f10tfheld=1(&|$)/.test(location.search)) && typeof FinalizationRegistry === 'function';
export const F84FREE_STAT = { runs: 0, freed: 0, bytes: 0, kept: 0 };
let f84FreeImpl = null;
// 12/26 F84 ?f84free=1：戦を抜ける時（main.js stopBattle）に呼ぶ。?f10tfheld=1 の時だけ効く
export function f84FreeUnused() { try { return f84FreeImpl ? f84FreeImpl() : 0; } catch (e) { return 0; } }
export const F10TF = { held: 0, freedGL: 0, on: ON, n: 0, bytes: 0, skip: 0, seen: 0, glSkip: 0, reload: 0, cf: CF, cn: 0, cbytes: 0, cseen: 0, cskip: 0, imgf: IF };
if (typeof window !== 'undefined') window.__f10tf = F10TF;

const isStub = (d) => !!(d && d.__f10stub);
// 12/19 F44（K564 落ちない・?f44rebuild=1 で入・既定は前のまま・main.js の ?f44ctx と組）：描く力を失って戻った時、手放した絵の元を作り直してその場で続ける。
//   作り直せるのは、元が場所（src）の分かる画像（img。blob: は返されている事があるので外す）だけ。場所を印に書き、REB に元（Source）を弱く覚える。
//   圧縮の段（f10astcfree）は作り直す元が無いので、?f44rebuild=1 の時は手放さない（その分の記憶は残る）。元の無い物（canvas から作った ImageBitmap など）は REB_STAT.lost に数え、その時は前の通り頁を読み直す。
// 12/28 ③読み直し 0 五回目（kaito 12/27「プレイ中にこうなったけど」・?f44ctx=0 で前）：パソコン（絵を手放さない端末＝上の ON が偽で携帯でない）は、描く力を失った時のその場の戻りを既定で入れる。
//   パソコンは絵の元も兵の形の写しも手放さない（main.js の gpuOnly の関）ので、戻れば three が全部を送り直せる。携帯・iPad・弱い端末は前のまま（読み直し）
export const F44PC = typeof location !== 'undefined' && !F10MOBILE && !ON && !/[?&]f44ctx=0(&|$)/.test(location.search);
export const F44REBUILD = typeof location !== 'undefined' && (F44PC || /[?&]f44rebuild=1(&|$)/.test(location.search));
// 12/28 ③読み直し 0（kaito 12/27「プレイ中にこうなったけど」・既定は入・?f10reup=0 で前）：手放した絵の元をもう一度要した時（片付けた絵をまた使う＝askReload の gl）、
//   頁を読み直さず、覚えておいた元（JPEG などの Blob・場所の分かる画像）から絵を作り直して送り直す。作り直すまでの数コマはその絵だけ空。
//   覚えの無い元（canvas から作った物）・圧縮の段（glc）・作り直しの失敗は前の通り頁を読み直す（main.js の reload_log に理由が残る）。量り：__f10tf.reup／reupDone／reupFail
export const F10REUP = typeof location !== 'undefined' && !/[?&]f10reup=0(&|$)/.test(location.search);
const KEEP = F44REBUILD || F10REUP;
const REB = new Set();
export const REB_STAT = { kept: 0, lost: 0, done: 0, fail: 0 };
if (typeof window !== 'undefined') window.__f44reb = REB_STAT;
//   ImageBitmap は、作った時の元（JPEG などの Blob・場所の分かる画像）と引数を覚えておき（createImageBitmap を包む）、同じ手順で作り直す。
//   覚えるのは圧縮のままの Blob（解いた絵の数分の一）で、その分の記憶は増える（REB_STAT.blobMB）。canvas から作った物は元が描き替わるので覚えない
const BMP = new WeakMap();
if (KEEP && typeof globalThis.createImageBitmap === 'function') {
  const cib = globalThis.createImageBitmap;
  globalThis.createImageBitmap = function (src, ...rest) {
    const p = cib.call(this, src, ...rest);
    let rec = null;
    if (typeof Blob !== 'undefined' && src instanceof Blob) rec = { blob: src, rest };
    else if (typeof HTMLImageElement !== 'undefined' && src instanceof HTMLImageElement && (src.currentSrc || src.src) && !/^blob:/.test(src.currentSrc || src.src)) rec = { src: src.currentSrc || src.src, co: src.crossOrigin || null, rest };
    if (rec) p.then((b) => { BMP.set(b, rec); }, () => {});
    return p;
  };
}
const loadImg = (src, co) => new Promise((res, rej) => { const im = new Image(); if (co) im.crossOrigin = co; im.onload = () => res(im); im.onerror = rej; im.src = src; });
function f44Keep(s, d) {
  const src = typeof HTMLImageElement !== 'undefined' && d instanceof HTMLImageElement ? d.currentSrc || d.src : '';
  if (src && !/^blob:/.test(src)) { s.data.__f44src = src; s.data.__f44co = d.crossOrigin || null; REB.add(new WeakRef(s)); REB_STAT.kept++; return; }
  const rec = typeof globalThis.ImageBitmap !== 'undefined' && d instanceof globalThis.ImageBitmap ? BMP.get(d) : null;
  if (rec) { s.data.__f44bmp = rec; REB.add(new WeakRef(s)); REB_STAT.kept++; if (rec.blob) REB_STAT.blobMB = +((REB_STAT.blobMB || 0) + rec.blob.size / 1048576).toFixed(2); return; }
  REB_STAT.lost++;
}
// 作り直せない物の数（0 なら作り直してその場で続けられる）
export function f44Unrebuildable() { return REB_STAT.lost + F10TF.cn; }
// 覚えた元を読み直して、元（Source）の data を本物へ戻し、送り直させる。全部済めば true
export async function f44Rebuild() {
  const jobs = [];
  for (const w of REB) {
    const s = w.deref(); if (!s) { REB.delete(w); continue; }
    const st = s.data; if (!isStub(st) || !(st.__f44src || st.__f44bmp)) { REB.delete(w); continue; }
    const R = st.__f44bmp;
    const make = st.__f44src ? loadImg(st.__f44src, st.__f44co)
      : R.blob ? createImageBitmap(R.blob, ...R.rest) : loadImg(R.src, R.co).then((im) => createImageBitmap(im, ...R.rest));
    jobs.push(make.then((d) => { s.data = d; s.version++; if (R && d) BMP.set(d, R); REB.delete(w); REB_STAT.done++; return true; }, () => { REB_STAT.fail++; return false; }));
  }
  const r = await Promise.all(jobs);
  return r.every(Boolean);
}
// 一つの元だけ作り直す（③読み直し 0）。出来れば true
function reupOne(s) {
  const st = s.data; if (!isStub(st) || !(st.__f44src || st.__f44bmp)) return Promise.resolve(false);
  const R = st.__f44bmp;
  const make = st.__f44src ? loadImg(st.__f44src, st.__f44co)
    : R.blob ? createImageBitmap(R.blob, ...R.rest) : loadImg(R.src, R.co).then((im) => createImageBitmap(im, ...R.rest));
  return make.then((d) => { if (s.data !== st) return true; s.data = d; s.version++; if (R && d) BMP.set(d, R); REB_STAT.done++; return true; }, () => { REB_STAT.fail++; return false; });
}
function bytesOf(d) {
  if (!d) return 0;
  if (globalThis.ImageBitmap && d instanceof globalThis.ImageBitmap) return d.width * d.height * 4;
  if (globalThis.HTMLCanvasElement && d instanceof globalThis.HTMLCanvasElement) return d.width * d.height * 4;
  if (globalThis.HTMLImageElement && d instanceof globalThis.HTMLImageElement) return (d.naturalWidth || d.width) * (d.naturalHeight || d.height) * 4;
  if (globalThis.ImageData && d instanceof globalThis.ImageData) return d.data.byteLength;
  return 0;
}
// 手放してよい種類の元か（型付き配列の data 持ち＝DataTexture の元は外す）
//   canvas と ImageData は後から描き直して needsUpdate する絵がある（絵札・紋など）ので外し、中身の変わらない ImageBitmap と img だけにする（画素は必ず同じ）
function freeable(d) { return !!d && ((globalThis.ImageBitmap && d instanceof globalThis.ImageBitmap) || (globalThis.HTMLImageElement && d instanceof globalThis.HTMLImageElement)) && bytesOf(d) > 0; }

// 処理待ちの表が絵や元画像の持ち主にならないようにする。戦を片付けた後、
// 送り終わりの版が合わない物も回収できる（版が合うまで強い Map に残すと返せない）。
function weakQueue() {
  const keys = new WeakMap(), entries = new Map();
  return {
    has(key) { return keys.has(key); },
    get(key) { return entries.get(keys.get(key)); },
    set(key, value) { let ref = keys.get(key); if (!ref) { ref = new WeakRef(key); keys.set(key, ref); } entries.set(ref, value); },
    delete(key) { const ref = keys.get(key); keys.delete(key); return entries.delete(ref); },
    *[Symbol.iterator]() {
      for (const [ref, value] of entries) {
        const key = ref.deref();
        if (key) yield [key, value]; else entries.delete(ref);
      }
    },
  };
}

// needReload：手放した元を送り直さなければならない時（文脈を失って戻った・片付けた絵をもう一度使う）に呼ぶ。main.js は描く力を失った時と同じ道（段の記録から頁を読み直す）
export function installTexFree(THREE, renderer, needReload = null) {
  if (!(ON || CF || IF) || !THREE || !renderer) return false;
  if (SS_OFF) { F10TF.ssOff = true; return false; }   // 12/27 K1227SS ②：この頁は手放しで読み直した続き。この戦の間は放さない
  // 弱い参照の無い実行環境では、描く直前や転送後に例外を出さない。
  // 強い参照で代用すると戦場が残るので、この手放しだけを取り付けない。
  if (typeof WeakRef !== 'function') return false;
  const P = renderer.properties;
  const cand = weakQueue();   // Source は弱い参照 → { at, ver, texs:Set<WeakRef> }
  // three は送り終えた直後に texture.onUpdate(texture) を呼ぶ。既にある口（fileDrop の既定の口・絵ごとの口）を包んで、送った時刻を覚える
  const TP = THREE.Texture.prototype;
  let mine = null;
  // 既定の口（fileDrop の prototype の get/set）がある時だけ、その上に重ねる（後から上書きされても次の tick で重ね直す。fileDrop の無い時は何もしない）
  const wrap = () => {
    const prev = Object.getOwnPropertyDescriptor(TP, 'onUpdate');
    if (!prev || !prev.get || !prev.set || (mine && prev.get === mine.get)) return;
    mine = {
      configurable: true,
      get() { const f = prev.get.call(this); return function (x) { if (f) f.call(this, x); note(x); }; },
      set(v) { prev.set.call(this, v); },
    };
    Object.defineProperty(TP, 'onUpdate', mine);
  };
  const ccand = weakQueue();   // 圧縮の絵は弱い参照 → { at, ver }
  const imgStub = (d) => !!d && !(globalThis.HTMLCanvasElement && d instanceof globalThis.HTMLCanvasElement) && !(globalThis.HTMLImageElement && d instanceof globalThis.HTMLImageElement) && !(globalThis.ImageBitmap && d instanceof globalThis.ImageBitmap) && !d.data;
  const ownMips = (t) => { const d = Object.getOwnPropertyDescriptor(t, 'mipmaps'); return d && 'value' in d && Array.isArray(d.value) ? d.value : null; };
  // astcReady は「裏で作った段を送る」印だが、元を返した絵（astcStatic）は送る時に下ろす道（convert）を通らず立ったまま残る。送り終えたかは下の sweep で GL の版を見て決める
  const cEligible = (t) => { const u = t.userData || {}; if (F44REBUILD || !t.isCompressedTexture || u.bin || u.astcCanvas || u.astcBusy || u.astcAgain || u.astcDropped || u.astcKeptDrop || u.f10cDropped || u.keepImage || !imgStub(t.image)) return false; const m = ownMips(t); return !!(m && m.length && m[0] && m[0].data && m[0].width >= 16); };
  const iEligible = (t) => !!(IF && t && t.isCompressedTexture && t.userData && t.userData.astcImg && t.userData.astcKeptDrop && !t.userData.keepImage && t.source && freeable(t.source.data));
  const addCand = (t) => { const s = t.source; let e = cand.get(s); if (!e) { e = { at: 0, ver: -1, texs: new Set(), seen: new WeakSet() }; cand.set(s, e); F10TF.seen++; } e.at = performance.now(); e.ver = s.version; if (!e.seen.has(t)) { e.seen.add(t); e.texs.add(new WeakRef(t)); } };
  const note = (t) => {
    if (iEligible(t)) { addCand(t); return; }
    if (CF && t && t.isCompressedTexture) { if (cEligible(t) && !ccand.has(t)) { ccand.set(t, { at: performance.now(), ver: t.version }); F10TF.cseen++; } else if (ccand.has(t)) { const e = ccand.get(t); e.at = performance.now(); e.ver = t.version; } return; }
    if (!ON) return;
    if (!t || t.isCompressedTexture || t.isRenderTargetTexture || t.isVideoTexture || t.isDataTexture || t.isDataArrayTexture || t.isData3DTexture || t.isCubeTexture || t.userData?.keepImage) return;
    const s = t.source; if (!s || !freeable(s.data)) return;
    addCand(t);
  };
  // 印に替えた後の needsUpdate を止める（Texture と Source の両方。差し替えた元が本物なら通す）
  const guard = (t) => {
    if (Object.prototype.hasOwnProperty.call(t, 'needsUpdate')) return;
    const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(t), 'needsUpdate') || Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate');   // 印でない時は今まで通りの口（astc_rt の作り直し）へ渡す
    Object.defineProperty(t, 'needsUpdate', { configurable: true, get: d && d.get, set(v) { if (v === true && isStub(this.source && this.source.data)) { F10TF.skip++; return; } if (d && d.set) d.set.call(this, v); else if (v === true) { this.version++; this.source.needsUpdate = true; } } });
  };
  const guardSource = (s) => {
    if (Object.prototype.hasOwnProperty.call(s, 'needsUpdate')) return;
    Object.defineProperty(s, 'needsUpdate', { configurable: true, set(v) { if (v !== true) return; if (isStub(this.data)) { F10TF.skip++; return; } this.version++; } });
  };
  const guardC = (t) => {
    if (Object.prototype.hasOwnProperty.call(t, 'needsUpdate')) return;
    const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(t), 'needsUpdate') || Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate');
    Object.defineProperty(t, 'needsUpdate', { configurable: true, get: d && d.get, set(v) { if (v === true && this.userData && this.userData.f10cDropped) { F10TF.cskip++; return; } if (d && d.set) d.set.call(this, v); } });
  };
  // 片付けを止めた絵の GL の絵は、元が返った時に消す（three の _sources・properties は元・絵を弱く持つので、その時にはもう誰も使えない）
  const glOf = new WeakMap();   // Source → Set<WebGLTexture>
  const reg = HOLD ? new FinalizationRegistry((hs) => { try { if (!gl.isContextLost()) for (const h of hs) gl.deleteTexture(h); F10TF.freedGL += hs.size; } catch (e) { /* 文脈を失った後は消す物が無い */ } }) : null;
  const holdDispose = (t, s, dropped) => {
    if (!HOLD || !t || !s || Object.prototype.hasOwnProperty.call(t, 'dispose')) return;
    const h = P.get(t).__webglTexture; if (!h) return;
    let set = glOf.get(s); if (!set) { set = new Set(); glOf.set(s, set); reg.register(s, set); } set.add(h);
    const d0 = t.dispose;
    t.dispose = function () {
      if (!dropped(this)) { delete this.dispose; return d0.call(this); }   // 元を本物へ差し替えた絵は今まで通り片付ける
      F10TF.held++; (F10TF.heldRefs || (F10TF.heldRefs = [])).push(new WeakRef(this));   // 確かめ用：片付けを止めた絵がまだ生きているか
      if (F84FREE && !heldSeen.has(this)) { heldSeen.add(this); heldLive.push(new WeakRef(this)); }
    };
    if (F84FREE) origDispose.set(t, d0);
  };
  // 12/26 F84 ?f84free=1：GL の絵ごとに、最後に結び付けた（bindTexture）戦の番を覚え、戦を抜ける時に、残した絵のうち抜けた戦で一度も結び付けなかった物を本当に片付ける。
  //   旗の布（userData.mon）は家ごとの使い回しの控えなので残す。放した絵を後の戦でまた使うと、送る元が無いので今まで通り頁を読み直す（?f10tfheld 無しと同じ）
  const origDispose = new WeakMap(), heldSeen = new WeakSet(), heldLive = [], lastUse = new WeakMap();
  let epoch = 1;
  if (HOLD && F84FREE) {
    const g0 = renderer.getContext(), bt = g0.bindTexture; g0.bindTexture = function (target, h) { if (h) lastUse.set(h, epoch); return bt.call(this, target, h); };
    f84FreeImpl = () => {
      F84FREE_STAT.runs++; let freed = 0;
      for (let i = heldLive.length - 1; i >= 0; i--) {
        const t = heldLive[i].deref(); if (!t) { heldLive.splice(i, 1); continue; }
        if (t.userData && t.userData.mon) { F84FREE_STAT.kept++; continue; }
        const h = P.get(t).__webglTexture; const d0 = origDispose.get(t);
        if (!h || !d0 || (lastUse.get(h) || 0) >= epoch) continue;
        delete t.dispose; t.userData.f84freed = true; heldLive.splice(i, 1);
        try { d0.call(t); freed++; } catch (e) { /* 片付けられなければ残す */ }
      }
      F84FREE_STAT.freed += freed; epoch++;
      return freed;
    };
  }
  let asked = false;
  const askReload = (why) => { if (asked) return; asked = true; F10TF.reload++; F10TF.why = why; globalThis.__rrWhy = 'tf:' + why; if (SS) { try { localStorage.setItem(SS_KEY, JSON.stringify({ at: Date.now(), why })); } catch (e) { /* 置けなければ前の通り */ } } try { sessionStorage.setItem('f10tf-reload', JSON.stringify({ why, n: F10TF.n, glSkip: F10TF.glSkip, at: Date.now() })); } catch (e) { /* 確かめ用の印 */ } try { if (needReload) needReload(why); else location.reload(); } catch (e) { location.reload(); } };
  const sweep = (wait = WAIT_MS) => {
    const now = performance.now();
    for (const [s, e] of cand) {
      if (isStub(s.data) || !freeable(s.data)) { cand.delete(s); continue; }
      if (s.version !== e.ver) { e.ver = s.version; e.at = now; continue; }   // 送り直しがあれば数え直す
      if (now - e.at < wait) continue;
      const texs = []; let ok = true;
      for (const w of e.texs) { const t = w.deref(); if (!t) continue; texs.push(t); const pr = P.get(t); if (!pr.__webglTexture || P.get(s).__version !== s.version) ok = false; }
      if (!ok || !texs.length) { if (!texs.length) cand.delete(s); continue; }
      const d = s.data, by = bytesOf(d);
      s.data = { width: d.width, height: d.height, __f10stub: true };
      s.data.__f10s = new WeakRef(s); s.data.__f10texs = e.texs;
      if (KEEP) f44Keep(s, d);   // 12/19 F44：描く力が戻った時に元から作り直す口（下の F44REBUILD）
      guardSource(s); for (const t of texs) { guard(t); holdDispose(t, s, (x) => isStub(x.source && x.source.data)); }
      F10TF.n++; F10TF.bytes += by; cand.delete(s);
    }
    for (const [t, e] of ccand) {
      if (!cEligible(t)) { ccand.delete(t); continue; }
      if (t.version !== e.ver) { e.ver = t.version; e.at = now; continue; }
      if (now - e.at < wait) continue;
      const pr = P.get(t); if (!pr.__webglTexture || P.get(t.source).__version !== t.source.version) continue;
      let by = 0; t.mipmaps = ownMips(t).map((m) => { by += m.data ? m.data.byteLength : 0; return { width: m.width, height: m.height, data: null }; });
      t.userData.f10cDropped = true; t.userData.astcDropped = true;   // astc_rt の needsUpdate の口も「送り直さない」として扱う
      guardC(t); holdDispose(t, t.source, (x) => !!(x.userData && x.userData.f10cDropped) && !(x.mipmaps && x.mipmaps[0] && x.mipmaps[0].data)); F10TF.cn++; F10TF.cbytes += by; ccand.delete(t);
    }
  };
  // 12/29 K1801（k1801_nama.js・?k1801b=0 で前）：まだ送っていない絵の生の元を手放す。元を分け合う絵が全部「詰め終えて、中身を持ち、まだ送っていない」時だけ・元の Blob から作り直せる時だけ。
  //   送るのは今まで通り詰めた中身（mipmaps）。一度の見回りで一枚だけ
  const hasData = (m) => { const d = m && Object.getOwnPropertyDescriptor(m, 'data'); return !!d && !!(d.get || d.value); };   // 口（T2 の縮め）には触らない
  const namaOk = (t) => { const u = t.userData || {}; const m = ownMips(t); return t.isCompressedTexture && u.astcImg && !u.astcBusy && !u.astcAgain && !u.astcReady && !u.astcKeptDrop && !u.astcDropped && !u.keepImage && !!m && m.length > 0 && m[0].width >= 16 && m.every(hasData) && !P.get(t).__webglTexture; };
  const namaSweep = () => {
    if (!NAMA_ON || !IF || !KEEP || !NAMA_SRC.size) return;
    const now = performance.now();
    for (const [w, e] of NAMA_SRC) {
      const s = w.deref(); if (!s || isStub(s.data) || !freeable(s.data)) { NAMA_SRC.delete(w); continue; }
      if (now - e.at < 8000) continue;
      const texs = []; for (const q of e.texs) { const t = q.deref(); if (!t || t.source !== s) e.texs.delete(q); else texs.push(t); }
      if (!texs.length) continue;
      if (!texs.every(namaOk)) { NAMA.wait++; if (texs.some((t) => P.get(t).__webglTexture)) NAMA_SRC.delete(w); else e.at = now; continue; }   // 送った物が混じれば、送った後の道（cand）に任せる
      const d = s.data;
      if (!BMP.get(d)) { NAMA.noSrc++; NAMA_SRC.delete(w); continue; }   // 作り直す元が無い
      namaYomu();
      s.data = { width: d.width, height: d.height, __f10stub: true }; s.data.__f10s = new WeakRef(s); s.data.__f10texs = e.texs;
      f44Keep(s, d); guardSource(s); for (const t of texs) guard(t);
      NAMA.n++; NAMA.mb = +(NAMA.mb + bytesOf(d) / 1048576).toFixed(1); NAMA_SRC.delete(w);
      return;
    }
  };
  // ③読み直し 0：three は送る前に texture.image を読む。印を返した絵を覚え、GL の口で「どの絵の送りか」を知る
  let lastStubTex = null;
  const reupJobs = new WeakMap();   // Source → { texs:Set<Texture> }
  if (F10REUP) {
    const di = Object.getOwnPropertyDescriptor(TP, 'image');
    if (di && di.get && di.configurable) Object.defineProperty(TP, 'image', { configurable: true, enumerable: di.enumerable, get() { const d = di.get.call(this); if (d && d.__f10stub) lastStubTex = this; return d; }, set: di.set });
  }
  const reup = (stub) => {
    if (!F10REUP || asked) return false;
    const s = stub.__f10s && stub.__f10s.deref(); if (!s || s.data !== stub || !(stub.__f44src || stub.__f44bmp)) return false;
    let job = reupJobs.get(s);
    if (!job) {
      job = { texs: new Set() }; reupJobs.set(s, job); F10TF.reup = (F10TF.reup || 0) + 1;
      if (stub.__f10texs) for (const w of stub.__f10texs) { const t = w.deref(); if (t) job.texs.add(t); }
      reupOne(s).then((ok) => {
        reupJobs.delete(s);
        if (!ok) { F10TF.reupFail = (F10TF.reupFail || 0) + 1; askReload('reup-fail'); return; }
        for (const t of job.texs) { try { if (t.source === s) t.needsUpdate = true; } catch (e) { /* 送り直せない絵は次の版で */ } }
        F10TF.reupDone = (F10TF.reupDone || 0) + 1;
      });
    }
    if (lastStubTex && lastStubTex.source === s) job.texs.add(lastStubTex);
    return true;
  };
  // 印を GL へ渡さない（手放した後に dispose された絵を描き直そうとした時、例外で描きが止まらないように。絵はその時だけ空）
  const gl = renderer.getContext();
  for (const k of ['texImage2D', 'texSubImage2D']) {
    const f = gl[k]; if (!f) continue;
    gl[k] = function (...a) { const last = a[a.length - 1]; if (isStub(last)) { F10TF.glSkip++; if (!reup(last)) askReload('gl'); return; } return f.apply(this, a); };
  }
  // 中身を手放した圧縮の絵の空の段（null）を GL へ渡さない（片付けた後にもう一度使われた時）。頁を読み直して作り直す
  for (const k of ['compressedTexImage2D', 'compressedTexSubImage2D']) {
    const f = gl[k]; if (!f) continue;
    gl[k] = function (...a) { if (F10TF.cn > 0 && a[a.length - 1] == null) { F10TF.glSkip++; askReload('glc'); return; } return f.apply(this, a); };
  }
  // 文脈を失って戻った時は three が全部の絵を送り直す。手放した元があれば、送る前に頁を読み直す（黒や空の絵を見せない）
  renderer.domElement?.addEventListener?.('webglcontextrestored', () => { if (F44REBUILD) return; if (F10TF.n > 0 || F10TF.cn > 0) askReload('restored'); });   // 12/19 F44：?f44rebuild=1 の時は main.js の ?f44ctx が作り直すか読み直すかを決める
  F10TF.force = () => { try { scan(); sweep(0); } catch (e) { /* 確かめ用 */ } return F10TF.n; };   // 確かめ用：待たずに今手放す（画素の前後の比べ）
  wrap();
  // 自分の onUpdate を持つ絵（兵の束の絵など）は上の口を通らないので、十秒に一度、描いた場面の材質を見回して圧縮の絵を拾う
  let lastScene = null, lastScan = 0, scanWork = null;
  (globalThis.__f56leakHooks ||= []).push(() => { scanWork = null; });   // 12/19 F56（?f56leak=1 の時だけ）：見回りの途中の生成器が前の戦の兵を掴まない
  function* scanSteps() {
    const scene = lastScene?.deref();
    if (!(CF || IF) || !scene || scene.userData?.battleDisposed) return; const mats = new Set();
    const one = (t) => { if (!t || !t.isTexture) return; if (iEligible(t) && !cand.has(t.source)) addCand(t); if (CF && t.isCompressedTexture && !ccand.has(t) && cEligible(t)) { ccand.set(t, { at: performance.now(), ver: t.version }); F10TF.cseen++; } };
    // 十秒ごとの全景巡回を描画へ分配する。深さぶんの配列だけ使い、節ごとの配列を作らない。
    const nodes = [scene], indices = [-1];
    while (nodes.length) {
      const at = nodes.length - 1, o = nodes[at];
      if (indices[at] < 0) {
        yield;
        const material = o.material, multiple = Array.isArray(material);
        for (let i = 0, n = multiple ? material.length : 1; i < n; i++) {
          const m = multiple ? material[i] : material;
          if (!m || mats.has(m)) continue;
          yield;
          mats.add(m);
          for (const k in m) { const v = m[k]; if (v && v.isTexture) one(v); }
          if (m.uniforms) for (const k in m.uniforms) one(m.uniforms[k] && m.uniforms[k].value);
        }
        indices[at] = 0;
      }
      if (indices[at] < o.children.length) {
        nodes.push(o.children[indices[at]++]); indices.push(-1);
      } else { nodes.pop(); indices.pop(); }
    }
  }
  // 確かめの口だけは、その場で最後まで調べる。
  const scan = () => { for (const step of scanSteps()) { /* 全件の確かめ */ } };
  F10TF.scan = () => { try { scan(); } catch (e) { /* 確かめ用 */ } return F10TF.cseen; };
  let last = 0;
  const tick = (scene) => {
    wrap();
    const now = performance.now();
    if (scene && scene.isScene && scene !== lastScene?.deref() && (!lastScene?.deref() || scene.children.length > 8)) {
      lastScene = new WeakRef(scene); scanWork = null; lastScan = 0;
    }
    try {
      if (lastScene?.deref()?.userData?.battleDisposed) scanWork = null;
      else {
        if (!scanWork && now - lastScan > 10000) { lastScan = now; scanWork = scanSteps(); }
        // 一描画で最大三十二節・材質。遅い端末では一ミリ秒を目安にさらに切る。
        for (let i = 0; scanWork && i < 32; i++) {
          if (scanWork.next().done) { scanWork = null; break; }
          if ((i & 7) === 7 && performance.now() - now >= 1) break;
        }
      }
      if (now - last < 2000) return;
      last = now; sweep(); namaSweep();
    } catch (e) { scanWork = null; /* 手放せなければ持ったまま */ }
  };
  const rd = renderer.render;
  renderer.render = function (...a) { tick(a[0]); return rd.apply(this, a); };
  return true;
}
