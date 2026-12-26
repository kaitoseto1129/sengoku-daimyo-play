// K1478（kaito 12/25「ここを動画が映るようにしてほしい」・写真 docs/kaito_refs_all/k1478_ikusa_mae_douga_1225.webp）：
//   戦の前の札（hub.js preCard）の左の窓に、その戦の短い動画（両軍がぶつかる所をゆっくり回る五秒の繰り返し・音なし）を映す。
//   動画は置き場の assets/ikusa_mov/<id>.mp4（640×360・H.264）。撮る道具は tools/k1478_ikusa_mov.mjs、ある戦の表は k1478_mov_list.js（同じ道具が書く）。
//   窓が見えた時だけ読み、見えない間・裏へ回った間は止め、札を離れたら手放す。動画の無い戦・読めない端末・「動きを減らす」・通信の節約では今の絵のまま。
//   アプリの中（app:）の置き場は動画の細切れの読みに答えないので、丸ごと fetch して渡す。?try=1 の裏・?k1478=0 で前の絵のまま
import { RM } from './screens.js';
import { MOV } from './k1478_mov_list.js';

const saving = () => { try { return !!navigator.connection?.saveData; } catch (e) { return false; } };
export function movWindow(art, id) {
  if (!art || !MOV.has(id) || typeof IntersectionObserver === 'undefined') return;
  let v = null, url = '', ac = null, seen = false, dead = false;
  const drop = () => { ac?.abort(); ac = null; if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); v = null; } if (url) { URL.revokeObjectURL(url); url = ''; } };
  const end = () => { if (dead) return; dead = true; io.disconnect(); document.removeEventListener('visibilitychange', sync); drop(); };
  const load = async () => {
    ac = new AbortController();
    try {
      const r = await fetch(new URL(`../assets/ikusa_mov/${id}.mp4`, import.meta.url), { signal: ac.signal });
      if (!r.ok) throw new Error(String(r.status));
      const b = await r.arrayBuffer(); if (dead) return;
      url = URL.createObjectURL(new Blob([b], { type: 'video/mp4' }));
      v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.disablePictureInPicture = true; v.disableRemotePlayback = true;
      v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
      v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0;transition:opacity .4s';
      v.addEventListener('playing', () => { if (v) v.style.opacity = '1'; });   // 動き出すまで（省電力で動かない時も）今の絵を見せておく
      v.addEventListener('error', () => { if (!dead && v) end(); }, { once: true });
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
