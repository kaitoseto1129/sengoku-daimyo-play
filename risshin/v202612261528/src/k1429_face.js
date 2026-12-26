// K1429（kaito 12/24「右の人のクオリティーあげて」）：天下の地図の武将の顔を、置き場の写実の肖像（assets/portrait/*.webp）にする。
//   本人の絵が無い武将は、同じ家の同じくらいの身分の人の絵で代える（名は本人のまま。同じ人はいつも同じ絵）。?k1429=0 で前
export const K1429 = typeof window !== 'undefined' && !!window.__k71off && !window.__k71off('k1429');
// 名の違い（別名・改名）で、本人の絵がある人
const ALIAS = { 羽柴秀吉: 'tokichiro', 豊臣秀吉: 'tokichiro', 木下秀吉: 'tokichiro', 木下藤吉郎: 'tokichiro', 立花道雪: 'bekki_akitsura', 鈴木孫一: 'magoichi_saika', 雑賀孫市: 'magoichi_saika', 黒田如水: 'kanbei', 黒田孝高: 'kanbei', 真田幸村: 'nobushige', 森蘭丸: 'mori_ranmaru', 服部小平太: 'hattori_kazutada', 上杉輝虎: 'kenshin', 松平元康: 'ieyasu' };
const MONK = ['shimotsuma_rairen', 'taigen_sessai', 'itabeoka_kosetsusai', 'ekei'];
let T = null, P = null;
export const facesReady = () => !!T;
export function loadFaces() {
  if (!K1429) return Promise.resolve(false);
  return P || (P = Promise.all([import('./online/bushou_online.js'), import('./online/portrait_art.js').then((m) => m.portraits())]).then(([B, set]) => {
    if (!set.size) return false;
    const id = new Map(), pool = {}, key = {};
    for (const [k, n] of Object.entries(B.HOUSE_NAME)) key[n] = k;
    for (const b of B.BUSHOU_ONLINE) if (set.has(b.id)) { id.set(b.name, b.id); if ((b.rank === 'R' || b.rank === 'N') && !MONK.includes(b.id)) (pool[b.house] = pool[b.house] || []).push(b.id); }
    T = { id, pool, key, set }; return true;
  }).catch((e) => { console.warn('肖像の一覧が読めない → 前の顔', e); P = null; return false; }));
}
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
// 肖像の番地（まだ読めていない・無い時は null）
export function faceSrc(name, clanName = '', lk = '') {
  if (!T || !name) return null;
  let id = T.id.get(name) || (T.set.has(ALIAS[name]) ? ALIAS[name] : null);
  if (!id) {
    const monk = (lk && lk[0] === 'b') || clanName === '本願寺', m = MONK.filter((x) => T.set.has(x));
    const pool = monk && m.length ? m : T.pool[T.key[clanName.replace(/家$/, '')]] || T.pool.other || [];
    id = pool.length ? pool[hash(name) % pool.length] : null;
  }
  return id ? new URL(`../assets/portrait/${id}.webp`, import.meta.url).href : null;   // 頁からの道だと Web 版（v<印>/ の下）で 404
}
