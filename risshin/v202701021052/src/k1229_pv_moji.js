// K1800（あいみ 12/29「この出陣前のこの動画のタイミングで縦から流れてくる文字みたいにして」）：
//   出陣の前に全画面で流れる戦の紹介の動画（k1304_pv.js・assets/shoukai）の右に、筆の縦書きで物語を上から下へ一行ずつ降ろす。
//   根：動画は字が無く、物語は動画の後の読み込みの画面（k1481_tategaki.js）でしか出ていなかった。
//   文・行の割り方・筆の字は読み込みの画面と同じ部品（tell・wrapJa・preloadFude）。動画で読み終えた文は、後の読み込みの画面では繰り返さない（pvRead）。
//   重さ：動きは transform だけ・行は七つまで・動画と一緒に消える。?k1229moji=0 で前
import { tell, wrapJa, kansu, preloadFude, tateHtml } from './k1481_tategaki.js';
import { isEn, tr } from './i18n.js';
export const PVMOJI = typeof location !== 'undefined' && !/[?&]k1229moji=0(&|$)/.test(location.search);
const CSS = `
#k1304 .m99{position:absolute;inset:0 0 0 auto;pointer-events:none;background:linear-gradient(270deg,rgba(12,9,6,.86) 0,rgba(12,9,6,.74) 62%,transparent 100%)}
#k1304 .m99 .b{position:absolute;color:#fdf3d9;font-family:"K1481Fude","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;font-weight:400;letter-spacing:0;text-align:left;text-shadow:0 1px 3px #000}
#k1304 .m99 .l{position:absolute;overflow:hidden}
#k1304 .m99 .l>span{display:block}
#k1304 .m99 .ja .l{top:0;bottom:0}
#k1304 .m99 .ja .l>span{white-space:pre;writing-mode:vertical-rl;-webkit-writing-mode:vertical-rl;width:100%;height:100%;font-feature-settings:"vert"}
#k1304 .m99 .en .l{position:static;margin-bottom:.7em}
#k1304 .m99 .en{font-family:Georgia,"Times New Roman",serif;line-height:1.45}
`;
// 語りの無い戦：歴史の説明（battle_detail_data.js の h）の一文目を始まりの語りに使う。勝ち負けに触れる文・「史実では」・中身の薄い文は使わない
const KETSU = /破った|落とした|落ちた|討ち果た|討たれ|討死|討ち取|敗|勝利|勝った|滅|降[っりし]|開城|自害|奪|命を落と|生け捕|退いた|引き揚げた|追い払|平らげ|陥/;
export function hajime(h) {
  const x = String(h || '').split(/(?<=。)/)[0];
  return !x || KETSU.test(x) || /^（|史実では|家記録|方の戦い。$|通説。$/.test(x) ? '' : kansu(x.replace(/（[^）]*）/g, ''));
}
const read = new Map();   // 戦 → 読み終えた文の数
export const pvRead = (id) => read.get(id) || 0;

// root：予告の全画面の枠（#k1304）。o：{ id, name, story(), sec 動画の秒 }。字の用意が間に合わなければ動画だけ
export async function pvMoji(root, { id, name, story, sec = 12 }) {
  if (!PVMOJI) return;
  read.delete(id);
  const born = performance.now(), en = isEn();
  const [T, K, D] = await Promise.all([import('./k1481_text.js').catch(() => null), import('./k1323_senki_data.js').catch(() => null), import('./battle_detail_data.js').catch(() => null), Promise.race([preloadFude(), new Promise((r) => setTimeout(r, 1200))])]);
  if (!root.isConnected) return;
  const katari = T?.KATARI?.[id] || null, senki = K?.SENKI?.[id] || null, st = story?.() || null;
  const texts = (s) => { const L = tell({ name, story: st, katari, senki: s, gens: [], mame: [], en, tr, sentences: (t) => String(t || '').split(/(?<=[.!?])\s+/) }), g = L.findIndex((x) => x.gap); return L.slice(en ? 0 : g + 1).filter((x) => x.t && !x.h).map((x) => x.t); };
  let L = texts(null);
  if (!katari && !en) {   // 始まりの一文 → 両軍の人数 → 札の文。経過の札は結末を含むので出さない
    const h = hajime(D?.BATTLE_DETAIL?.[id]?.h), nin = senki ? texts({ r: senki.r, b: senki.b }).slice(-2) : [];
    L = [...new Set([h, ...nin, ...L].filter(Boolean))];
  }
  if (!L.length) return;
  if (!document.getElementById('k1229m-css')) { const s = document.createElement('style'); s.id = 'k1229m-css'; s.textContent = CSS; document.head.appendChild(s); }
  const W = innerWidth, H = innerHeight, small = H < 500, tate = W < H;
  const fs = en ? (small ? 16 : 22) : small ? 21 : Math.round(Math.min(34, H / 27, W / 18)), p = Math.round(fs * 1.72);
  const top = small ? 16 : Math.round(H * 0.08), bot = 92;   // 右下の［飛ばす］（高さ 56）の上まで
  const right = `calc(${small ? 16 : Math.round(W * 0.025)}px + env(safe-area-inset-right,0px))`;
  const box = document.createElement('div'), b = document.createElement('div'); box.className = 'm99'; b.className = `b ${en ? 'en' : 'ja'}`; box.appendChild(b);
  const bh = H - top - bot, left = sec - 1.4 - (performance.now() - born) / 1000, done = [];   // 動画の終わりの一秒余りは読む間に残す
  const lay = (d, s, at, dur, ax) => {
    const o = { duration: dur * 1000, delay: at * 1000, fill: 'both', easing: 'linear' };
    d.animate([{ transform: `translate${ax}(-101%)` }, { transform: 'none' }], o); s.animate([{ transform: `translate${ax}(101%)` }, { transform: 'none' }], o);
  };
  let bw;
  if (en) {
    bw = Math.round(W * (tate ? 0.8 : 0.36)); const n = Math.min(3, L.length), t = left / n;
    L.slice(0, n).forEach((x, i) => { const d = document.createElement('div'), s = document.createElement('span'); d.className = 'l'; s.textContent = x; d.appendChild(s); b.appendChild(d); lay(d, s, i * t, t * 0.8, 'Y'); done.push(i * t + t * 0.8); });
  } else {
    // 文は途中で切らない。入り切る所までの文を出し、残りは後の読み込みの画面で続ける
    const max = Math.max(3, Math.min(7, Math.floor(W * (tate ? 0.8 : 0.42) / p))), n = Math.floor(bh / fs - 1.2), rows = [];
    for (const x of L) { const r = wrapJa(x, n); if (rows.length && rows.length + r.length > max) break; r.slice(0, max).forEach((s, i) => rows.push({ s, end: i === r.length - 1 })); }
    const t = Math.min(1.7, left / rows.length); bw = rows.length * p;
    rows.forEach((x, i) => { const d = document.createElement('div'), s = document.createElement('span'); d.className = 'l'; d.style.cssText = `right:${i * p}px;width:${p}px`; s.style.lineHeight = p + 'px'; s.innerHTML = tateHtml(x.s); d.appendChild(s); b.appendChild(d); lay(d, s, i * t, t * 0.94, 'Y'); if (x.end) done.push((i + 1) * t); });
  }
  b.style.cssText = `right:${right};top:${top}px;width:${bw}px;height:${bh}px;font-size:${fs}px`;
  box.style.width = `calc(${bw + Math.round(p * 1.6)}px + ${right.slice(5, -1)})`;
  root.insertBefore(box, root.querySelector('.pv-skip')); box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'both' });
  const t0 = performance.now();
  return () => { const s = (performance.now() - t0) / 1000; if (katari) read.set(id, done.filter((x) => x <= s).length); };   // 予告が閉じる時に呼ぶ
}
