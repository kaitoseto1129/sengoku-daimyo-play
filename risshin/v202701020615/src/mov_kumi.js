// 12/28 あいみ「支度ロード中の後の動画をもっとバリエーション増やしてほしい」
// 数：戦ごとに動画は四種（戦の紹介・撮り直し・場の紹介・両軍のぶつかり）置き場にあるのに（209 戦で四種そろう）、いつも紹介の一本だけを繰り返していた。
// 直し：一本が終わるたびに次の種へ移す。どこまで見せたかを戦ごとに覚え、戦の前の札→読み込みの画面→次に開いた時、と続きから流す。
//   新しい動画は足さない（置き場も通信も増やさない）。手元に持つのは今の一本と次の一本だけ。kaito が外した load_mov（変な所しか映らない）は使わない。?k1228mov=0 で前（一本の繰り返し）
import { hasShoukai } from './k1557_mov.js';
import { MOV } from './k1478_mov_list.js';
import { LMOV2 } from './k1536_mov_list.js';
import { LMOV3 } from './k1557_mov_list.js';

// K1812（あいみ 12/29「ロード中画面とその後に来る動画がランダムになってるから統一したい」）：開くたびに四種を順に回していたので、毎回違う動画に見えていた。
//   回すのをやめ、戦の前の札・読み込みの画面・その後の大きな動画の三つとも、その戦の紹介の動画一本に揃える。?k1228mov=1 で前（四種を順に）
export const KUMI = typeof location !== 'undefined' && /[?&]k1228mov=1(&|$)/.test(location.search);
const KEY = 'risshin_mov_k1228', at = {};
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
// その戦に流せる動画の並び（紹介→両軍のぶつかり→城・軍勢→布陣）
export function movList(id, own = id) {
  const L = [];
  if (hasShoukai(own)) L.push(['shoukai', own]);
  if (MOV.has(id)) L.push(['ikusa_mov', id]);
  if (LMOV2.has(id)) L.push(['load_mov2', id]);
  if (LMOV3.has(id)) L.push(['load_mov3', id]);
  return L.map(([dir, n]) => ({ dir, src: new URL(`../assets/${dir}/${n}.mp4`, import.meta.url).href }));
}
// 次に流す番号（呼ぶたびに一つ進む）
export function movNext(own, n) {
  const k = at[own] ?? read()[own] ?? 0; at[own] = k + 1;
  try { const o = read(); o[own] = (k + 1) % 60; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 覚えられない端末では、開いている間だけ続きから */ }
  return k % n;
}
// v：いま流れている一本。終わったら次を重ねて溶かし、前のを手放す。alive()＝まだ画面があるか、on(v, dir)＝入れ替わった知らせ。返すのは止める手
export function movTsugi(v, list, own, { alive, on, mk }) {
  let url = '', dead = false, ac = null, wait = null;
  const drop = (x, u) => { x.pause(); x.removeAttribute('src'); x.load(); x.remove(); if (u) URL.revokeObjectURL(u); };
  const next = async (cur, curUrl) => {
    if (dead || !alive()) return;
    const it = list[movNext(own, list.length)];
    try {
      ac = new AbortController();
      const r = await fetch(it.src, { signal: ac.signal }); if (!r.ok) throw new Error(String(r.status));
      const b = new Blob([await r.arrayBuffer()], { type: 'video/mp4' }); if (dead || !alive()) return;
      const u = URL.createObjectURL(b), w = mk(); w.loop = false; w.dataset.dir = it.dir; url = u; wait = w; w.src = u; cur.after(w);
      w.addEventListener('error', () => { if (!dead) { drop(w, u); url = curUrl; cur.loop = true; cur.play().catch(() => {}); } }, { once: true });   // 読めない一本は飛ばし、今の一本を繰り返す
      w.addEventListener('playing', () => { if (dead) return; wait = null; on(w, it.dir); setTimeout(() => drop(cur, curUrl), 1100); arm(w, u); }, { once: true });
      w.play().catch(() => {});
    } catch (e) { if (!dead && alive()) { cur.loop = true; cur.play().catch(() => {}); } }
  };
  const arm = (x, u) => { x.addEventListener('ended', () => next(x, u), { once: true }); };
  if (list.length > 1) { v.loop = false; arm(v, ''); }
  return () => { dead = true; ac?.abort(); if (wait) drop(wait, url); else if (url) URL.revokeObjectURL(url); };
}
