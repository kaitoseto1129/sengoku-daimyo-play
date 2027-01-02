// K1892（aimi 12/31「新規で始めるを押してからこの画面に行き、ここからこの名で始めるを押したら、オープニング動画が始まるように」＋動画）：
//   動画は aimi の opening.mp4（46 秒・aimi 12/31 の差し替え K1920）。aimi 12/31「新規で戦国立身をプレイする人にだけ流してね」＝どの枠にも記録の無い人に一度だけ（K1851 のまま）。待ち方と見せ方は ?k1892=0 で前
//   ?k1892=1 は見て確かめる時だけの口：記録の有る端末でも「この名で始める」で流れる
// K1851（aimi 12/30「ゲームを開いた時に流して」「はじめる、押したあとね。新規のプレイヤーには流して欲しい」）：はじめて遊ぶ人に一度だけ流す、足軽から成り上がる動画（assets/shoukai/hajimari.mp4・音つき）。
//   通る所は一つ：題の「最初から」の戻り口（main.js title()）。どの枠にも記録が無い人だけ。続きから・作り直し・自動の試し（bot・autoplay・norender）では流さない。
//   進む口（done）は一つで一度だけ：終わり・押した・読めない・2 秒で始まらない・途中で 2 秒止まった、のどれでも必ず次へ進む（黒い画面で止まらない）。
//   音は押した直後なので鳴らせる。断られたら音なしで流す。3D・材質・毎コマの仕事は一つも足さない。紙：docs/specs/k1851_hajimari_1230.md。?k1851=0 で前
import { S } from './settings.js';
import { RM } from './screens.js';
import { duck, initAudio } from './audio.js';
const KEY = 'risshin-k1851';
// K1917（aimi 12/31「オープニングが流れてるところ見たことないから、早めに作業して」）：新しい動画と手ほどきの直しは皆の既定（?k1917=0 で K1892・K1886 甲15・K1915 を一度に前へ。一つずつは ?k1892=0・?k1886s=0・?k1915=0）
const K1917 = typeof location === 'undefined' || !/[?&]k1917=0(&|$)/.test(location.search);
export const K1892 = K1917 && (typeof location === 'undefined' || !/[?&]k1892=0(&|$)/.test(location.search));
export const K1892F = typeof location !== 'undefined' && /[?&]k1892=1(&|$)/.test(location.search);   // 見て確かめる口
const WAIT = K1892 ? 8000 : 2000, STALL = K1892 ? 4000 : 2000;   // 始まるまで・途中で止まった時に待つ上限
// K1886 甲15（12/30 長の決め）：うっかり触って筋が飛ばないよう、飛ばすのは右下の釦だけ（鍵盤は前のまま）。?k1886s=0 で前（どこを触っても飛ぶ）
const K1886S = typeof location !== 'undefined' && K1917 && !/[?&]k1886s=0(&|$)/.test(location.search);
export const K1851 = typeof location !== 'undefined' && !/[?&]k1851=0(&|$)/.test(location.search);
const seen = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
const saving = () => { try { return !!navigator.connection?.saveData; } catch (e) { return false; } };
const off = (iru) => !K1851 || !K1892F && !iru && seen() || saving() || RM() || window.__autoplay || window.__norender || window.__coop || window.__crashAuto || /[?&](bot|autoplay|norender|coop=|lobby)/.test(location.search);
let blob = null, got = null;   // got：届いた動画（押したその場で鳴らすには、先に手元に要る）
// 題の画面で、流す相手にだけ先に読む
export function hajimariPrep(fresh, iru = false) {
  if (!fresh || blob || off(iru) || typeof fetch !== 'function') return;
  blob = fetch(new URL('../assets/shoukai/opening.mp4', import.meta.url)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => (got = new Blob([b], { type: 'video/mp4' })));
  blob.catch(() => { blob = null; });
}
// iru（K1915・aimi 12/31「新しく始めるを押しても、物語動画とチュートリアルが出てこないよ」）：自分で「新しく始める」を押した時は、前に見た人・記録の有る人にも流す（右下の印で飛ばせる）
export function hajimari(fresh, next, iru = false) {
  if (!fresh || off(iru)) return next();
  const t0 = performance.now(), box = document.createElement('div'), v = document.createElement('video');
  let url = '', gone = false, on = false, at = -1, moved = t0, iv = 0;
  const done = (why) => {
    if (gone) return; gone = true; clearInterval(iv);
    document.removeEventListener('visibilitychange', vis); window.removeEventListener('keydown', key, true);
    if (on) { try { localStorage.setItem(KEY, '1'); } catch (e) { /* 覚えられない端末でも、記録が残れば次は流れない */ } duck(document.hidden); if (!document.hidden) initAudio(); }   // initAudio：止めていたゲームの音をその場で戻す（次に触るまで無音にしない）
    window.__k1851 = { why, on, muted: v.muted, sec: +(v.currentTime || 0).toFixed(1), ms: Math.round(performance.now() - t0) };
    v.pause(); v.removeAttribute('src'); v.load(); box.remove(); if (url) URL.revokeObjectURL(url); blob = got = null;
    next();
  };
  const key = (e) => { e.preventDefault(); e.stopPropagation(); if (!e.repeat && (on || K1892 && performance.now() - t0 > 500)) done('押した'); };
  const vis = () => { if (document.hidden) v.pause(); else { moved = performance.now(); setTimeout(() => { if (!gone && on) duck(true); }, 0); v.play().catch(() => done('戻れない')); } };
  box.id = 'k1851'; box.setAttribute('role', 'button'); box.setAttribute('aria-label', '動画を飛ばす');
  box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0d0b09;opacity:0;transition:opacity .25s;cursor:pointer;touch-action:manipulation';
  v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.disableRemotePlayback = true; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
  v.muted = !(S.volume > 0); v.volume = Math.max(0, Math.min(1, S.volume));
  v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none';
  if (K1892) { box.style.background = '#000'; if (innerWidth / innerHeight < 1.7) v.style.objectFit = 'contain'; }   // 四角に近い画面（iPad など）は左右の字が切れないよう全部見せる
  // 飛ばせる印（字は使わない）
  const mk = document.createElement('div'); mk.setAttribute('aria-hidden', 'true');
  mk.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="#f3ead6"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/></svg>';
  mk.style.cssText = 'position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));width:44px;height:44px;display:grid;place-items:center;opacity:.6;pointer-events:none;filter:drop-shadow(0 0 3px #000)';
  const skip = () => { if ((on || K1892) && performance.now() - t0 > 500) done('押した'); };
  box.append(v, mk);
  if (K1886S) {
    box.removeAttribute('role'); box.removeAttribute('aria-label'); box.style.cursor = 'default';
    mk.removeAttribute('aria-hidden'); mk.setAttribute('role', 'button'); mk.setAttribute('aria-label', '動画を飛ばす');
    mk.style.top = 'auto'; mk.style.bottom = 'calc(12px + env(safe-area-inset-bottom))'; mk.style.width = mk.style.height = '56px'; mk.style.pointerEvents = 'auto'; mk.style.cursor = 'pointer'; mk.style.opacity = '.75';
    mk.onclick = skip;
  } else box.onclick = skip;
  v.addEventListener('playing', () => { if (gone || on) return; on = true; moved = performance.now(); box.style.opacity = '1'; duck(true); });
  v.addEventListener('ended', () => done('終わり')); v.addEventListener('error', () => { if (v.getAttribute('src')) done('読めない'); });
  document.addEventListener('visibilitychange', vis); window.addEventListener('keydown', key, true);
  iv = setInterval(() => {
    const n = performance.now(); if (K1892 && !on && n - t0 > 300) box.style.opacity = '1';   // まだ届かない間は、題へ戻って見えないよう黒で待つ
    if (document.hidden) { moved = n; return; }
    if (v.currentTime !== at) { at = v.currentTime; if (on) moved = n; }
    if (!on ? n - t0 > WAIT : n - moved > STALL) done(on ? '止まった' : '遅い');
  }, 100);
  document.body.append(box);
  const go = (b) => {
    if (gone) return; url = URL.createObjectURL(b); v.src = url;
    v.play().catch(() => { if (gone) return; v.muted = true; v.play().catch(() => done('鳴らせない')); });
  };
  if (got) go(got); else { hajimariPrep(true, iru); (blob || Promise.reject()).then(go, () => done('読めない')); }
}
