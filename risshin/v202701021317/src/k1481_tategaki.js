// K1481（kaito 12/25「ロード中にこういう背景の画像に、縦に文字がどんどん流れていくように、動画を作りたい、広告みたいな雰囲気にならないように」
//   「こんな感じのが上から下に文字が降りてきて物語を説明してあげるように」）：
//   その戦の場の一枚絵（assets/load1481/<id>.webp・自前の 3D から）の右に古い紙を重ね、筆の字が上から下へ一行ずつ降りて、右から左へ行が増える。
//   紙が埋まると、行の並び全体が絵巻のようにゆっくり右へ送られ、物語 → 両軍と経過 → その戦の人々 → 暮らしと戦の話 と続く。煽り・閃き・揺れは無し。
//   英語の端末は横書き（左から右へ書かれ、上へ送られる）。「動きを減らす」では流さず、一枚ずつ止めて見せる。?try=1 の裏・?k1481=0 で前
//   重さ：動きは transform だけ（描く面の合成で動く）。支度で主の糸が数秒止まっても、先の行まで予約してあるので字は止まらない。見えない行は消す。
import { reduceMotion } from './settings.js';
import { cleanStory } from './illust.js';
import { LMOV } from './k1499_mov_list.js';
import { LMOV2 } from './k1536_mov_list.js';
import { LMOV3 } from './k1557_mov_list.js';
import { MOV } from './k1478_mov_list.js';
import { tsuzuki } from './k1703_mov.js';   // K1703：紹介の 12 秒の続きの六場面（いつも同じ順。K1812 の統一のまま、紹介の後ろが長くなるだけ）
import { KUMI, movList, movNext, movTsugi } from './mov_kumi.js';   // 12/28：終わるたびに次の種の動画へ
import { pvRead } from './k1229_pv_moji.js';   // K1800：動画で読み終えた文は繰り返さない
import { hasShoukai, chizuOk, shoukaiBlob } from './k1557_mov.js';   // K1557：戦の紹介の動画
// K1800（1/2）：縦書きの読み込みの画面だけを一つの旗で入れる（?tategaki=1・既定は切）。?try=1 は他の直しも一緒に入るので分けた
const TG = typeof location !== 'undefined' && /[?&]tategaki=1(&|$)/.test(location.search);
export const K1481 = typeof location !== 'undefined' && (TG || !(globalThis.__k71off ? globalThis.__k71off('k1481') : true));
const url = (p) => new URL(p, import.meta.url).href;
const JA = /[\u3040-\u30ff\u4e00-\u9fff]/;
const CSS = `
#k1314 .e81{position:fixed;inset:0;z-index:1;overflow:hidden;background:#0d0b09;animation:e81i .7s ease both}
@keyframes e81i{from{opacity:0}to{opacity:1}}
#k1314 .e81 .pc81{position:absolute;inset:0;background:left center/cover no-repeat;opacity:0;transition:opacity 1.6s;transform-origin:22% 55%}
#k1314 .e81 .pc81.on{opacity:1;animation:e81z 90s ease-out both}
@keyframes e81z{from{transform:scale(1)}to{transform:scale(1.07)}}
#k1314.k99 .e81 .pc81,#k1314 .e81 .mv99{position:absolute;inset:0 auto 0 0;width:max(46%,calc(100% - var(--pw,60vw)*.7));height:100%;background-position:center}
#k1314.k99 .e81 .pc81.on{animation:none}
#k1314 .e81 .mv99{object-fit:cover;opacity:0;transition:opacity 1s;pointer-events:none}
#k1314 .e81 .mv99.on{opacity:1}
@media (orientation:landscape){#k1314 .e81.sk57{background:#cfc09a}
#k1314 .e81.sk57 .pc81,#k1314 .e81.sk57 .lt81{display:none}
#k1314 .e81.sk57 .mv99{inset:auto;left:max(10px,env(safe-area-inset-left,0px));top:calc(50% - 30px);transform:translateY(-50%);width:calc(100% - var(--pw,60vw)*.89 - max(10px,env(safe-area-inset-left,0px)));height:auto;aspect-ratio:16/9;z-index:1;box-shadow:0 0 0 1px #5a4630,0 0 0 5px #efe3c4,0 0 0 6px #5a4630,0 6px 18px rgba(50,30,10,.4)}}
#k1314 .e81 .lt81{position:absolute;inset:-10%;background:linear-gradient(118deg,rgba(255,226,164,.34) 0,rgba(255,226,164,.1) 26%,transparent 46%);animation:e81l 16s ease-in-out infinite alternate}
@keyframes e81l{from{opacity:.25}to{opacity:.8}}
#k1314 .e81 .wa81{position:absolute;top:0;bottom:0;right:0;width:var(--pw);background:url('${url('../assets/load1481/washi.webp')}') right center/auto 100% #d6c8a5;-webkit-mask-image:linear-gradient(90deg,transparent 0,rgba(0,0,0,.5) 9%,rgba(0,0,0,.9) 20%,#000 30%);mask-image:linear-gradient(90deg,transparent 0,rgba(0,0,0,.5) 9%,rgba(0,0,0,.9) 20%,#000 30%)}
#k1314 .e81 .ft81{position:absolute;left:0;right:0;bottom:0;height:76px;background:linear-gradient(transparent,rgba(10,8,6,.86) 62%)}
#k1314 .e81 .bx81{position:absolute;overflow:hidden;color:#1f1812;font-family:"K1481Fude","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;font-weight:400;text-align:left}
#k1314 .e81 .bx81.en{font-family:Georgia,"Times New Roman",serif}
#k1314 .e81 .mv81{position:absolute;inset:0;will-change:transform}
#k1314 .e81 .ln81{position:absolute;overflow:hidden}
#k1314 .e81 .ln81>span{display:block;white-space:pre;line-height:var(--p);text-shadow:none}
#k1314 .e81 .ja .ln81{top:0;bottom:0;width:var(--p)}
#k1314 .e81 .ja .ln81>span{writing-mode:vertical-rl;-webkit-writing-mode:vertical-rl;width:100%;height:100%;font-feature-settings:"vert"}
#k1314 .e81 .en .ln81,#k1314 .e81 .bx81.en .ln81{left:0;right:0;height:var(--p)}
#k1314 .e81 .ln81.h>span{font-size:1.32em}
#k1314 .e81 .bx81.st{transition:opacity .8s}
#k1314.k81 .dots,#loading:has(#k1314.k81) #ld-context{display:none !important}
#k1314.k81 .bar{opacity:1;text-shadow:0 1px 3px #000}
`;
// 縦書きの数：年は一五六〇、数は二万五千。単位の英字は仮名に
const D = '〇一二三四五六七八九';
const unit4 = (n) => { let o = ''; const u = ['', '十', '百', '千']; const s = String(n); for (let i = 0; i < s.length; i++) { const d = +s[i], p = s.length - 1 - i; if (d) o += (d === 1 && p ? '' : D[d]) + u[p]; } return o; };
export const kansu = (t) => String(t || '')
  .replace(/(\d)[,，](?=\d{3})/g, '$1')
  .replace(/km/g, 'キロ').replace(/cm/g, 'センチ').replace(/kg/g, 'キロ').replace(/(\d)\s*m(?![a-z])/g, '$1メートル')
  .replace(/(?<!\d)(\d{3,4}(?=年|〜)|1\d{3}(?=）|\)))/g, (m) => [...m].map((c) => D[+c]).join(''))
  .replace(/(\d+)\.(\d+)/g, (_, a, b) => `${unit4(+a % 1e4) || '〇'}・${[...b].map((c) => D[+c]).join('')}`)
  .replace(/\d+/g, (m) => { const n = +m; if (n >= 1e8) return m; const a = Math.floor(n / 1e4), b = n % 1e4; return n === 0 ? '〇' : (a ? unit4(a).replace(/^$/, '一') + '万' : '') + unit4(b); })
  .replace(/\(/g, '（').replace(/\)/g, '）').replace(/[ \u3000]+/g, '　').trim();
// K1800：画面の字を一つに揃えた書体（K1674）は縦書き用の「、」「。」を持たず、行の左下へずれて次の字の前に大きく空いた。縦の時の置き場（右上）へ寄せる
const TEN = typeof document !== 'undefined' && document.documentElement?.classList?.contains('k1674');
export const tateHtml = (t) => { const h = String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); return TEN ? h.replace(/[、。]/g, '<i style="position:relative;left:.6em;top:-.6em;font-style:normal">$&</i>') : h; };
const sents = (t) => String(t || '').split(/(?<=。[」』）]?)(?![」』）])/).map((x) => x.trim()).filter(Boolean);
const NOHEAD = '、。，．」』）・ー〜々ゃゅょっぁぃぅぇぉャュョッァィゥェォ！？', NOTAIL = '「『（';
// 一文を行に割る（行の頭に「、。」を置かない・一字だけの行を残さない）
let SEG; try { SEG = new Intl.Segmenter('ja', { granularity: 'word' }); } catch (e) { SEG = null; }   // 言葉の切れ目（無い端末は字の数だけで割る）
export function wrapJa(t, n) {
  const a = [...t], out = [], cut = new Set(); let at = 0;
  if (SEG) for (const x of SEG.segment(t)) { cut.add(a.length - (at += [...x.segment].length)); }   // 残りの字の数で切れ目を覚える
  while (a.length) {
    let k = Math.min(n, a.length);
    if (a.length > k) { while (k < a.length && k < n + 2 && NOHEAD.includes(a[k])) k++; while (k > 2 && NOTAIL.includes(a[k - 1])) k--; }
    if (cut.size && a.length > k && !cut.has(a.length - k)) for (let j = k - 1; j >= Math.max(3, k - 4); j--) if (cut.has(a.length - j) && !NOHEAD.includes(a[j]) && !NOTAIL.includes(a[j - 1])) { k = j; break; }
    if (a.length - k > 0 && a.length - k < 3) { const ok = (j) => !NOHEAD.includes(a[j]) && !NOTAIL.includes(a[j - 1]); let j = a.length - 3; while (j > 3 && !(ok(j) && (!cut.size || cut.has(a.length - j)))) j--; if (j <= 3) { j = Math.max(3, a.length - 3); while (j < k && !ok(j)) j++; } k = Math.min(k, j); }
    out.push(a.splice(0, k).join(''));
  }
  return out;
}
function wrapEn(t, w, g) {
  const out = []; let l = '';
  for (const x of t.split(/\s+/)) { const y = l ? l + ' ' + x : x; if (l && g.measureText(y).width > w) { out.push(l); l = x; } else l = y; }
  if (l) out.push(l); return out;
}
// 自分の一枚絵が無い古い並びの戦・番外は、同じ場の絵を使う
const SAME = { x15_sanada: 'k15_tennoji_okayama', k17_shuumaku: 'k15_tennoji_okayama', nagashinojo: 'shitaragahara', sune: 'shitaragahara', tobinosu: 'shitaragahara', suwahara: 'shitaragahara', sekigahara: 'k06_sekigahara', sanadamaru: 'k11_sanadamaru', domyoji: 'k13_domyoji', kinome: 'echizen', hiei_mtn: 'hieizan', takato_siege: 'takato' };
let fontP = null;
export function preloadFude() {
  if (!fontP) fontP = !window.FontFace ? Promise.resolve() : new window.FontFace('K1481Fude', `url('${url('../assets/fonts/yuji_syuku_load.woff2')}')`).load().then((f) => { document.fonts.add(f); }).catch(() => {});
  return fontP;
}

// 物語の並び：[{h: 見出し, t: 文}]。渡された物（話・布陣図のデータ・武将・豆知識）をつなぐだけで、新しい事は書かない
// 戦の話の札は任務の説明を兼ねるので、語りの文だけを残す
const BRIEF = /あなた|遊び|任務|達成|持ち場|補い|果たせ|勝ち。|[せけてめれえぐ]よ。|[せけめれえげべてね]。$|本作|史料|出典/;
export function tell({ name, story, katari, senki, gens, mame, en, tr, sentences }) {
  const L = [], st = story || {};
  const add = (t, h) => { if (t) L.push({ t, h: !!h }); };
  const gap = () => L.push({ gap: 1 });
  if (en) {
    const e = (t) => { const x = tr(String(t || '')); return x && !JA.test(x) ? x : ''; };
    add(e(name) || e(st.title), 1); add(e(st.year));
    if (katari) katari[1].forEach((x) => add(x)); else for (const p of st.text || []) for (const s of sentences(p)) if (!JA.test(s) && !/\b(you|your|mission|game)\b/i.test(s)) add(s);
    if (!katari) for (const n of senki?.notes || []) add(e(n));
    for (const g of gens) { const nm = e(g.name); const ls = g.lines.filter((x) => !JA.test(x)); if (nm && ls.length) { gap(); add(nm, 1); ls.forEach((x) => add(x)); } }
    return L;
  }
  add(name || st.title, 1); add(st.year || senki?.date);
  gap();
  if (katari) katari[0].forEach((x) => add(x)); else for (const p of st.text || []) sents(p).forEach((s) => { if (!BRIEF.test(s)) add(s); });
  if (senki) { gap(); add(senki.r); add(senki.b); if (!katari) (senki.notes || []).forEach((n) => add(/[。」]$/.test(n) ? n : n + '。')); }   // 経過の札は結末を含むので、語りのある戦では出さない
  for (const g of gens) { gap(); add(g.name, 1); g.lines.forEach((x) => add(x)); }
  for (const m of mame || []) { gap(); add(m.title, 1); m.lines.forEach((x) => add(x.t || x)); }
  return L.map((x) => (x.t ? { ...x, t: kansu(x.t) } : x));
}

// K1499（kaito 12/25「ai武将はいらなくて、戦ってる武将たちの動画とかステージの紹介的なものが欲しい」）：?try=1 の裏・?k1499=0 で前の絵
const K1499 = TG ? !/[?&]k1499=0(&|$)/.test(location.search) : globalThis.__k71off ? !globalThis.__k71off('k1499') : false;
const K1672 = !(globalThis.__k71off ? globalThis.__k71off('k1672') : /[?&]k1672=0/.test(globalThis.location?.search || ''));
// K1536（kaito 12/26「もっとリアルに、変なところしか映ってなくて」）：城・町・陣→軍勢→斬り合い→武将→人の寄り、の撮り直し（assets/load_mov2・約10秒）。?try=1 の裏・?k1536=0 で前の動画
const K1536 = K1499 && !globalThis.__k71off('k1536');
// K1557（kaito 12/26「何を見せたいかがわからないから、この戦のステージの紹介動画的なのを」）：場（城・町・陣／戦場）→味方の布陣→敵の布陣→本人の立ち位置と最初の行き先（金の輪と光の柱）の順の動画（assets/load_mov3・約9秒）。?try=1 の裏・?k1557=0 で前の動画
const K1557 = K1536 && !globalThis.__k71off('k1557');
// その戦の動画（場の紹介→武将の斬り合い・約8秒・約400KB）を一本だけ読み、左の絵の上に流す。画面が消えたら手放す。
//   「動きを減らす」・通信の節約の時は読まない。アプリの中（app:）は細切れの読みに答えないので、丸ごと fetch して渡す
async function loadMov(pic, root, id, own = id) {
  let sk = hasShoukai(own) || (TG && chizuOk(own));   // K1800＋K1900：?tategaki=1 では左に地図の映像（読み込みと同じ一本）・右に縦書き
  const src = K1557 && LMOV3.has(id) ? 'load_mov3' : K1536 && LMOV2.has(id) ? 'load_mov2' : LMOV.has(id) ? 'load_mov' : MOV.has(id) ? 'ikusa_mov' : '';
  if (!(src || sk) || reduceMotion() || navigator.connection?.saveData) return;
  const L = KUMI && K1557 ? movList(id, own) : [], first = L.length > 1 ? L[movNext(own, L.length)] : null, frame = !!first && sk; if (first) sk = first.dir === 'shoukai';
  let u = '', v = null, stop = null; const drop = () => { stop?.(); stop = null; if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); v = null; } if (u) URL.revokeObjectURL(u); u = ''; };
  try {
    let B = null, isSk = false; if (sk) try { B = await shoukaiBlob(own); isSk = true; } catch (e) { if (!src && !first) return; }
    if (!B) { const r = await fetch(first && first.dir !== 'shoukai' ? first.src : url(`../assets/${src}/${id}.mp4`)); if (!r.ok) return; B = new Blob([await r.arrayBuffer()], { type: 'video/mp4' }); }
    if (!root.isConnected) return;
    if (isSk || frame) root.classList.add('sk57');   // K1557：右の和紙に隠れず、両軍が丸ごと見える大きさで置く
    const mk = () => { const x = document.createElement('video'); x.className = 'mv99'; x.muted = x.defaultMuted = x.loop = x.playsInline = true; x.setAttribute('playsinline', ''); x.setAttribute('muted', ''); x.disablePictureInPicture = true; x.disableRemotePlayback = true; x.setAttribute('aria-hidden', 'true'); x.tabIndex = -1; return x; };
    u = URL.createObjectURL(B); v = mk();
    if (first) stop = movTsugi(v, L, own, { alive: () => root.isConnected, mk, on: (w) => { v = w; w.classList.add('on'); } });
    v.addEventListener('playing', () => v?.classList.add('on')); v.addEventListener('error', drop, { once: true });
    v.dataset.dir = isSk ? 'shoukai' : first?.dir || src; v.src = u; pic.after(v); v.play().catch(() => {}); if (isSk && !first && hasShoukai(own)) tsuzuki(v, root, own);
    const w = setInterval(() => { if (!root.isConnected) { clearInterval(w); drop(); } }, 1000);
  } catch (e) { drop(); }
}

// el：#k1314。o：{ battleId, battleName, story(), senki(), gens(), mame(), en, tr, sentences, ready }（ready＝話と人が揃う約束）
export function tategaki(el, o) {
  if (!document.getElementById('k1481-css')) { const s = document.createElement('style'); s.id = 'k1481-css'; s.textContent = CSS; document.head.appendChild(s); }
  el.classList.add('k81');
  const root = document.createElement('div'); root.className = 'e81';
  root.innerHTML = '<div class="pc81"></div><div class="lt81"></div><div class="wa81"></div><div class="ft81"></div><div class="bx81"><div class="mv81"></div></div>';
  root.style.setProperty('--pw', Math.round(innerWidth < innerHeight ? innerWidth : innerWidth * 0.6) + 'px');   // K1494：和紙の地は初めから出す（書き出しの時に急に明るくなっていた）
  el.appendChild(root);
  const pic = root.querySelector('.pc81'), box = root.querySelector('.bx81'); let mv = root.querySelector('.mv81');
  const still = reduceMotion();
  if (still) { pic.style.animation = 'none'; root.querySelector('.lt81').style.animation = 'none'; }
  const show = (src, next) => { const im = new Image(); im.onload = () => { if (!root.isConnected) return; pic.style.backgroundImage = `url('${src}')`; pic.classList.add('on'); }; im.onerror = () => next && next(); im.src = src; };
  const art = SAME[o.battleId] || o.battleId;
// K1499：左は AI の武将の絵でなく、その戦のゲームの中で撮った動画。動画がまだ無い間・読めない時は、ゲームの場の絵（story・thumbs）
  if (K1499) { el.classList.add('k99'); show(url(`../assets/story/${cleanStory(art)}.webp`), () => show(url(`../assets/thumbs/${art}.webp`))); loadMov(pic, root, LMOV.has(o.battleId) || LMOV2.has(o.battleId) || LMOV3.has(o.battleId) ? o.battleId : art, o.battleId); }
  else if (K1672) show(url(`../assets/story/${cleanStory(art)}.webp`), () => show(url(`../assets/thumbs/${art}.webp`)));   // 12/27 K1672：load1481 は AI の武将の絵を貼った物なので出さない
  else   show(url(`../assets/load1481/${art}.webp`), () => show(url(`../assets/story/${art}.webp`)));

  let tm = 0, seq = 0;
  const run = () => {
    clearTimeout(tm); const my = ++seq, en = o.en();
    const W = innerWidth, H = innerHeight, cs = getComputedStyle(document.documentElement);
    const small = H < 500, fs = en ? (small ? 17 : 23) : small ? 21 : Math.round(Math.min(32, H / 29)), p = Math.round(fs * (en ? 1.6 : 1.72));
    const pw = Math.round(W < H ? W : W * 0.6), top = small ? 18 : Math.round(H * 0.07), bot = small ? 66 : Math.round(H * 0.12);
    const insR = small && W > H ? Math.max(26, Math.round(W * 0.045)) : Math.round(W * 0.035);
    root.style.setProperty('--pw', pw + 'px'); box.style.setProperty('--p', p + 'px'); box.style.fontSize = fs + 'px';
    const bw0 = Math.round(pw * 0.86) - insR, cols = Math.floor(bw0 / p), bw = en ? bw0 : cols * p, bh = en ? Math.floor((H - top - bot) / p) * p : H - top - bot;
    Object.assign(box.style, { right: insR + 'px', top: top + 'px', width: bw + 'px', height: bh + 'px' });
    box.className = `bx81 ${en ? 'en' : 'ja'}`;
    // 行に割る
    const g = document.createElement('canvas').getContext('2d'); g.font = `${fs}px Georgia,serif`;
    const n = Math.floor(bh / fs) - 1, all = [];
    const tl = tell({ name: o.battleName, story: o.story(), katari: o.katari(), senki: o.senki(), gens: o.gens(), mame: o.mame(), en, tr: o.tr, sentences: o.sentences });
    // K1800：動画で読み終えた文は飛ばし、その続きから（見出しの次の一まとまりだけを見る）
    { const g = tl.findIndex((x) => x.gap); let e = tl.findIndex((x, i) => i > g && x.gap); if (e < 0) e = tl.length; const n = Math.min(pvRead(o.battleId), e - g - 1); if (!en && g >= 0 && n > 0) tl.splice(g + 1, n); }
    for (const x of tl) {
      if (x.gap) { all.push({ s: '' }); continue; }
      const k = x.h ? 1.32 : 1;
      if (en) g.font = `${fs * k}px Georgia,serif`;
      for (const s of en ? wrapEn(x.t, bw - 6, g) : wrapJa(x.t, Math.floor((bh / fs - 1.4) / k))) all.push({ s, h: x.h });
    }
    if (!all.length) return;
    const vis = en ? Math.floor(bh / p) : cols, T = en ? 2300 : Math.max(1700, n * 122), rate = en ? 0 : (T * 0.94) / n;   // T＝一行に掛ける時。短い行は書き終えて息をつぐ
    const place = (d, i) => { if (en) d.style.top = i * p + 'px'; else d.style.right = i * p + 'px'; };
    const mk = (i) => { const x = all[i % all.length], d = document.createElement('div'); d.className = 'ln81' + (x.h ? ' h' : ''); const s = document.createElement('span'); if (en) s.textContent = x.s; else s.innerHTML = tateHtml(x.s); d.appendChild(s); place(d, i); return d; };
    mv.remove(); mv = document.createElement('div'); mv.className = 'mv81'; box.appendChild(mv);
    if (still) {   // 止めて見せる：一枚分を出し、読む間を置いて次の一枚へ
      let at = 0; const page = () => { if (!root.isConnected || my !== seq) return; mv.innerHTML = ''; for (let i = 0; i < vis; i++) { const d = mk(at + i); place(d, i); mv.appendChild(d); } at = (at + vis) % all.length; tm = setTimeout(page, vis * T * 0.8); };
      page(); return;
    }
    // 流す：行 i は i*T に書き始める。紙が埋まる手前から、並び全体を一行 T の速さで送り続ける（長い一つの動き＝合成だけで進む）
    const t0 = performance.now(), hold = Math.max(1, vis - 2), live = new Map(); let next = 0;
    const far = 4000; mv.animate([{ transform: 'none' }, { transform: en ? `translateY(${-far * p}px)` : `translateX(${far * p}px)` }], { duration: far * T, delay: hold * T, fill: 'both', easing: 'linear' });
    const tick = () => {
      if (!root.isConnected || my !== seq) return;
      const now = performance.now() - t0;
      while (next * T < now + 5 * T) {
        const i = next++, x = all[i % all.length]; if (!x.s) continue;
        const d = mk(i), s = d.firstChild, delay = i * T - now, ax = en ? 'X' : 'Y', dur = en ? T * 0.9 : T * 0.94;
        // 上から下へ（英語は左から右へ）現れる：外の枠を滑らせ、中の字を逆へ滑らせて字は動かさない
        const op = { duration: dur, delay, fill: 'both', easing: 'linear' };
        const a = d.animate([{ transform: `translate${ax}(-100%)` }, { transform: 'none' }], op); s.animate([{ transform: `translate${ax}(100%)` }, { transform: 'none' }], op);
        a.onfinish = () => { for (const y of [d, s]) y.getAnimations().forEach((z) => z.cancel()); };
        mv.appendChild(d); live.set(i, d);
      }
      const gone = Math.floor(now / T) - hold - 2;   // 端から出た行を消す
      for (const [i, d] of live) if (i < gone) { d.remove(); live.delete(i); }
      tm = setTimeout(tick, 700);
    };
    tick();
  };
  // 出陣の予告（K1304）が上に流れている間は書き始めない。話・人・筆の字が揃うのを待つ（字は二秒まで）
  Promise.all([o.ready, Promise.race([preloadFude(), new Promise((r) => setTimeout(r, 2000))])]).then(function go() {
    if (!root.isConnected) return;
    if (document.getElementById('k1304')?.isConnected) { tm = setTimeout(go, 300); return; }
    run();
    let rz = 0; const on = () => { if (!root.isConnected) { removeEventListener('resize', on); return; } clearTimeout(rz); rz = setTimeout(run, 400); }; addEventListener('resize', on);
  });
}
