// K1478（kaito 12/25「ここを動画が映るようにしてほしい」・写真 docs/kaito_refs_all/k1478_ikusa_mae_douga_1225.webp）：
//   戦の前の札（hub.js preCard）の左の窓に、その戦の短い動画（両軍がぶつかる所をゆっくり回る五秒の繰り返し・音なし）を映す。
//   動画は置き場の assets/ikusa_mov/<id>.mp4（640×360・H.264）。撮る道具は tools/k1478_ikusa_mov.mjs、ある戦の表は k1478_mov_list.js（同じ道具が書く）。
//   窓が見えた時だけ読み、見えない間・裏へ回った間は止め、札を離れたら手放す。動画の無い戦・読めない端末・「動きを減らす」・通信の節約では今の絵のまま。
//   アプリの中（app:）の置き場は動画の細切れの読みに答えないので、丸ごと fetch して渡す。?try=1 の裏・?k1478=0 で前の絵のまま
import { RM } from './screens.js';
import { MOV } from './k1478_mov_list.js';
import { hasShoukai, chizuOk, shoukaiBlob, shoukaiE, E0 } from './k1557_mov.js';   // K1557・K1560：戦の紹介の動画（1280×720）

import { KUMI, movList, movNext, movTsugi } from './mov_kumi.js';   // 12/28：終わるたびに次の種の動画へ

const saving = () => { try { return !!navigator.connection?.saveData; } catch (e) { return false; } };
// K1812（1/2）：読み込みの画面は地図の紹介の動画（K1900）なのに、この札は別の動画（ikusa_mov）で揃っていなかった。札も同じ一本にする。?k1812=0 で前
const ONE = typeof location === 'undefined' || !/[?&]k1812=0(&|$)/.test(location.search);
export function movWindow(art, id, own = id) {
  let sk = hasShoukai(own) || (ONE && chizuOk(own));
  if (!art || !(sk || MOV.has(id)) || typeof IntersectionObserver === 'undefined') return;
  const L = KUMI ? movList(id, own) : [], first = L.length > 1 ? L[movNext(own, L.length)] : null; let stop = null;
  if (first) sk = first.dir === 'shoukai';
  let v = null, im = null, url = '', ac = null, seen = false, dead = false;
  const drop = () => { stop?.(); stop = null; ac?.abort(); ac = null; if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); v = null; } im?.remove(); im = null; if (url) { URL.revokeObjectURL(url); url = ''; } };
  const end = () => { if (dead) return; dead = true; io.disconnect(); document.removeEventListener('visibilitychange', sync); drop(); };
  const load = async () => {
    ac = new AbortController();
    // 動画（約1MB）が届くまで、同じ動画の一コマ（約30KB）を先に見せる
    if (sk) { im = new Image(); im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.className = 'mv57'; im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0;transition:opacity .15s'; im.onload = () => { if (im) im.style.opacity = '1'; }; im.src = shoukaiE(own); art.appendChild(im); }
    try {
      let B = null; if (sk) try { B = await shoukaiBlob(own); } catch (e) { sk = false; im?.remove(); im = null; if (!first && !MOV.has(id)) throw e; }
      if (!B) { const r = await fetch(first && first.dir !== 'shoukai' ? first.src : new URL(`../assets/ikusa_mov/${id}.mp4`, import.meta.url), { signal: ac?.signal });
        if (!r.ok) throw new Error(String(r.status));
        B = new Blob([await r.arrayBuffer()], { type: 'video/mp4' }); }
      if (dead) return;
      url = URL.createObjectURL(B);
      const mk = () => {
        const x = document.createElement('video');
        x.muted = true; x.defaultMuted = true; x.loop = true; x.playsInline = true; x.setAttribute('playsinline', ''); x.setAttribute('muted', ''); x.disablePictureInPicture = true; x.disableRemotePlayback = true;
        x.setAttribute('aria-hidden', 'true'); x.tabIndex = -1;
        x.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0;transition:opacity .4s';
        return x;
      };
      v = mk();
      if (first) stop = movTsugi(v, L, own, { alive: () => !dead && art.isConnected, mk, on: (w) => { v = w; w.style.opacity = '1'; sync(); } });
      v.addEventListener('playing', () => { if (v) v.style.opacity = '1'; });   // 動き出すまで（省電力で動かない時も）今の絵を見せておく
      v.addEventListener('error', () => { if (!dead && v) end(); }, { once: true });
      if (sk) v.addEventListener('loadedmetadata', () => { if (v) v.currentTime = E0; }, { once: true });
      v.src = url; art.appendChild(v); sync();
    } catch (e) { if (!dead) end(); }
  };
  const sync = () => {
    if (dead) return;
    if (!art.isConnected) { end(); return; }
    const on = seen && !document.hidden && !RM();
    if (v) { if (on) v.play().catch(() => {}); else { v.pause(); if (RM()) v.style.opacity = '0'; } } else if (on && !ac && !saving()) load();
  };
  const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); });   // 札が画面から外された時も知らせが来る
  io.observe(art); document.addEventListener('visibilitychange', sync);
  return end;   // K1524：呼んだ側が札を替える・閉じる時にその場で手放す
}
