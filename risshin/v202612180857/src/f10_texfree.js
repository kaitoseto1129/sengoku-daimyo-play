// 12/12 F10（K727・?f10texfree=0 で切・既定は入・司令塔の頼み「絵の CPU 写し」）：GPU へ送り終えた絵の元（中身の変わらない ImageBitmap・img）を、
//   送ってから 30 秒、版（version）が変わらなかった物に限って JS から手放す（元の参照を外し、幅と高さだけの印に替える）。
//   - 圧縮の絵（bin_assets.js の fileDrop・astc_rt.js が既に手放す）・描き先・動画・DataTexture（VAT の表など、後で書き換える物）は触らない。
//   - ImageBitmap・img は他の絵と分け合う事があるので close() はしない（参照を外すだけ。分け合いが無ければ GC が返す）。
//   - 手放した後に needsUpdate が来ても印を送らない（絵の差し替え image = … が先に来れば、その新しい元を今まで通り送る）。
//   - 描く力を失った時は頁を読み直す（main.js webglcontextlost）ので、元から送り直す道は無い。
//   GPU の絵はそのままなので画素は同じ。量り：window.__f10tf（n 枚・bytes 手放した元の大きさ・skip 送らなかった needsUpdate）
// 12/12 既定入り（司令塔：写真で場面替えの後も黒や空にならない事を示した後）。?f10texfree=0 で前
const ON = typeof location !== 'undefined' && !/[?&]f10texfree=0(&|$)/.test(location.search);
const WAIT_MS = typeof location !== 'undefined' && /[?&]f10tfwait=(\d+)/.test(location.search) ? +RegExp.$1 : 30000;   // 確かめ用：?f10tfwait=<ms> で待ちを替える（前後の画素の比べで手放す前を描く時）
// 12/12 F10（?f10astcfree=0 で切・既定は入・司令塔）：元の canvas・画像を既に返した圧縮の絵（astc_rt.js の astcStatic・ground_photo など。image が大きさだけの印）が
//   持ち続ける ASTC の段（mipmaps の data）を、送り終えて 30 秒版の変わらない物に限って手放す。ファイルの絵（userData.bin＝bin_assets の fileDrop が読み直しの口つきで手放す）・
//   符号化の途中・元の canvas を持つ絵（astc_rt の keptDrop が受け持つ）は触らない。守りは f10texfree と同じ（送り直しを止める・空の段を GL へ渡す時と文脈の戻りは頁を読み直す）
// 12/13 既定入り（司令塔：三戦 13〜21MB 減・画素差 0・入切の照らし同じ・関所 通）。?f10astcfree=0 で前
const CF = typeof location !== 'undefined' && !/[?&]f10astcfree=0(&|$)/.test(location.search);
// 12/13 F10（?f10imgfree=0 で切・既定は入・司令塔「持ちっぱなし」）：圧縮して送り、圧縮の段は手放し済み（astc_rt の keptDrop）なのに、作り直し用に元の ImageBitmap・img（astcImg）を
//   持ち続ける絵（武将の具足・写真の絵など）の元を、送り終えて 30 秒版の変わらない物に限って手放す。canvas（描き直す物がある）は触らない。守りは f10texfree と同じ
// 12/13 既定入り（司令塔の認め・文脈の失いの後も絵あり）。?f10imgfree=0 で前
const IF = typeof location !== 'undefined' && !/[?&]f10imgfree=0(&|$)/.test(location.search);
export const F10TF = { on: ON, n: 0, bytes: 0, skip: 0, seen: 0, glSkip: 0, reload: 0, cf: CF, cn: 0, cbytes: 0, cseen: 0, cskip: 0, imgf: IF };
if (typeof window !== 'undefined') window.__f10tf = F10TF;

const isStub = (d) => !!(d && d.__f10stub);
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
  const cEligible = (t) => { const u = t.userData || {}; if (!t.isCompressedTexture || u.bin || u.astcCanvas || u.astcBusy || u.astcAgain || u.astcDropped || u.astcKeptDrop || u.f10cDropped || u.keepImage || !imgStub(t.image)) return false; const m = ownMips(t); return !!(m && m.length && m[0] && m[0].data && m[0].width >= 16); };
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
  let asked = false;
  const askReload = (why) => { if (asked) return; asked = true; F10TF.reload++; F10TF.why = why; try { sessionStorage.setItem('f10tf-reload', JSON.stringify({ why, n: F10TF.n, glSkip: F10TF.glSkip, at: Date.now() })); } catch (e) { /* 確かめ用の印 */ } try { if (needReload) needReload(why); else location.reload(); } catch (e) { location.reload(); } };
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
      guardSource(s); for (const t of texs) guard(t);
      F10TF.n++; F10TF.bytes += by; cand.delete(s);
    }
    for (const [t, e] of ccand) {
      if (!cEligible(t)) { ccand.delete(t); continue; }
      if (t.version !== e.ver) { e.ver = t.version; e.at = now; continue; }
      if (now - e.at < wait) continue;
      const pr = P.get(t); if (!pr.__webglTexture || P.get(t.source).__version !== t.source.version) continue;
      let by = 0; t.mipmaps = ownMips(t).map((m) => { by += m.data ? m.data.byteLength : 0; return { width: m.width, height: m.height, data: null }; });
      t.userData.f10cDropped = true; t.userData.astcDropped = true;   // astc_rt の needsUpdate の口も「送り直さない」として扱う
      guardC(t); F10TF.cn++; F10TF.cbytes += by; ccand.delete(t);
    }
  };
  // 印を GL へ渡さない（手放した後に dispose された絵を描き直そうとした時、例外で描きが止まらないように。絵はその時だけ空）
  const gl = renderer.getContext();
  for (const k of ['texImage2D', 'texSubImage2D']) {
    const f = gl[k]; if (!f) continue;
    gl[k] = function (...a) { const last = a[a.length - 1]; if (isStub(last)) { F10TF.glSkip++; askReload('gl'); return; } return f.apply(this, a); };
  }
  // 中身を手放した圧縮の絵の空の段（null）を GL へ渡さない（片付けた後にもう一度使われた時）。頁を読み直して作り直す
  for (const k of ['compressedTexImage2D', 'compressedTexSubImage2D']) {
    const f = gl[k]; if (!f) continue;
    gl[k] = function (...a) { if (F10TF.cn > 0 && a[a.length - 1] == null) { F10TF.glSkip++; askReload('glc'); return; } return f.apply(this, a); };
  }
  // 文脈を失って戻った時は three が全部の絵を送り直す。手放した元があれば、送る前に頁を読み直す（黒や空の絵を見せない）
  renderer.domElement?.addEventListener?.('webglcontextrestored', () => { if (F10TF.n > 0 || F10TF.cn > 0) askReload('restored'); });
  F10TF.force = () => { try { scan(); sweep(0); } catch (e) { /* 確かめ用 */ } return F10TF.n; };   // 確かめ用：待たずに今手放す（画素の前後の比べ）
  wrap();
  // 自分の onUpdate を持つ絵（兵の束の絵など）は上の口を通らないので、十秒に一度、描いた場面の材質を見回して圧縮の絵を拾う
  let lastScene = null, lastScan = 0, scanWork = null;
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
      last = now; sweep();
    } catch (e) { scanWork = null; /* 手放せなければ持ったまま */ }
  };
  const rd = renderer.render;
  renderer.render = function (...a) { tick(a[0]); return rd.apply(this, a); };
  return true;
}
