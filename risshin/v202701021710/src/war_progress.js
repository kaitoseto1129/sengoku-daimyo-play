import { ATO } from './settings.js';
// 章の進みと「合戦の進行」（kaito 11/1 昼の手本・docs/kaito_play_1101.md の J・K）。
// 章の並び（CHAPTERS）・戦の中の目標の並び（stages.js の段）・止めた時の「合戦の進行」の札の中身を一か所に置く。
// 目標の中身と進みの判定は stages.js（B の係と同じ物を読む）。ここは見せ方だけ。
import { K1495, HAN } from './k1495_iro.js';
import { ODA_LINE, lineOf } from './state.js';
import { STAGES, stageNow } from './stages.js';
import { TOKUGAWA_LINE } from './tokugawa_line.js';
import { TOYOTOMI_LINE } from './toyotomi_line.js';
import { tokuWon } from './tokugawa_secret.js';
import { isWebOpen } from './paywall.js';

// 織田家編の章。戦の並び（ODA_LINE）の id で引く。
export const CHAPTERS = [
  { name: '尾張統一と美濃攻め', ids: ['inou', 'okehazama', 'moribe', 'sunomata', 'inabayama'] },
  { name: '上洛と包囲網', ids: ['mitsukuri', 'okawachi', 'kanegasaki', 'anegawa', 'nodafukushima', 'shiga', 'hieizan'] },
  { name: '武田と浅井・朝倉', ids: ['mikatagahara', 'tonezaka', 'odani', 'nagashima', 'shitaragahara'] },
  { name: '一向一揆と本願寺', ids: ['echizen', 'echizen_ikko', 'iwamura', 'tennoji', 'saika', 'tedorigawa', 'shigisan', 'kizugawa'] },
  { name: '天下布武の果て', ids: ['miki', 'arioka', 'iga', 'tottori', 'takato', 'tano', 'honnoji'] },
];
// 徳川編の章（docs/chapter3_tokugawa.md の流れ）。勝った戦は tokuWon() で読む。秘密の戦は章の並びに出さない
const TOKU_CHAPTERS = [
  { name: '関ヶ原への道', ids: ['k01_fushimi', 'k02_kawada', 'k03_gifu', 'k04_kuisegawa', 'k05_ueda', 'k06_sekigahara', 'k07_sawayama'] },
  { name: '大坂冬の陣', ids: ['k08_osaka_kizu', 'k09_imafuku', 'k10_shigino', 'k11_sanadamaru'] },
  { name: '大坂夏の陣', ids: ['k12_kashii', 'k13_domyoji', 'k14_yao_wakae', 'k15_tennoji_okayama'] },
];

// 戦の筋の短い説明（二〜三行）。無い戦は年と場所から作る。
const STORY = {
  inou: '信長の弟・信勝を主に立てようと、柴田勝家と林美作守が兵を挙げた。信長の七百が、倍を超える敵と稲生の野で向き合う。',
  okehazama: '今川義元の大軍が尾張へ攻め込んだ。雨に紛れて桶狭間の本陣へ迫り、義元の首を狙う。',
  moribe: '斎藤義龍が死に、美濃が揺れている。雨の川を渡り、森部で斎藤勢の大将たちを討つ。',
  sunomata: '美濃攻めの足がかりに、敵の目の前の墨俣へ砦を築く。寄せてくる斎藤勢から柵を守り抜く。',
  inabayama: '斎藤龍興の稲葉山城を攻める。城下に火を放ち、山道から城へ迫る。',
  k01_fushimi: '家康は会津へ向かい、三成ら西軍が兵を挙げた。鳥居元忠と伏見城に籠り、西軍の大軍から時を稼ぐ。',
  k02_kawada: '東軍の先手が尾張から美濃へ攻め入る。木曽川の渡しを、鉄砲と弓を受けながら押し渡る。',
  k03_gifu: '信長の孫・織田秀信が岐阜城に籠る。かつて信長と攻めた稲葉山を、今度は徳川方で攻め上る。',
  k04_kuisegawa: '関ヶ原の前の日。島左近が杭瀬川で東軍を誘い出す。追えば伏兵が待っている。',
  k05_ueda: '秀忠の軍が中山道を西へ。真田昌幸・信繁の上田城を攻めるが、城下と川に誘われ乱される。',
  k06_sekigahara: '霧の関ヶ原で東西の大軍が向き合う。井伊・松平の抜け駆けで戦が始まり、小早川の寝返りを待つ。',
  k07_sawayama: '関ヶ原の後、三成の居城・佐和山を囲む。主のいない城で、石田の一族が最後まで抗う。',
  k08_osaka_kizu: '十四年の後。秀頼が浪人を集め、徳川が大坂城を囲む。夜、木津川口の砦を攻める。',
  k09_imafuku: '大坂城の北東、今福の堤。湿地の細い道で、木村重成と後藤又兵衛の反撃を受ける。',
  k10_shigino: '上杉景勝の軍と鴫野へ。大坂方の反撃に苦しんでも、堤に踏みとどまる。',
  k11_sanadamaru: '大坂城の南に、真田信繁が出丸を築いた。誘われて寄せれば、堀と柵の前で一斉に撃たれる。',
  k12_kashii: '夏の陣の始まり。紀州の浅野勢と、先に出た塙団右衛門を樫井で迎え撃つ。',
  k13_domyoji: '奈良からの道を大坂へ。小松山に先に出た後藤又兵衛を、伊達・水野と攻める。',
  k14_yao_wakae: '大坂方が河内の田へ出た。若江で木村重成と、八尾で長宗我部盛親と、二つの戦が同時に始まる。',
  k15_tennoji_okayama: '大坂の陣の最後の野戦。真田信繁が家康の本陣へ何度も突きかかる。',
};

const thumb = (id) => new URL(`../assets/thumbs/${id}.webp`, import.meta.url).href;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 今の戦の名前（戦の画面の左上に出す）
export function battleName(rt) {
  const k = rt?.def?.key;
  const b = k && (ODA_LINE.find((x) => x.id === k) || TOYOTOMI_LINE.find((x) => x.id === k) || TOKUGAWA_LINE.find((x) => x.id === k));
  return b?.name || rt?.def?.title || rt?.def?.name || '';
}

export function chapterOf(key) {
  const k = CHAPTERS.findIndex((c) => c.ids.includes(key));
  if (k >= 0) return { k, ...CHAPTERS[k] };
  const t = TOKU_CHAPTERS.findIndex((c) => c.ids.includes(key));
  return t < 0 ? null : { k: CHAPTERS.length + t, toku: true, ...TOKU_CHAPTERS[t] };
}
const shortName = (name) => name.replace(/の戦い$|の戦$|の決戦$/, '').replace(/^大坂冬の陣・/, '').replace(/[・（].*$/, '');

// 章の戦の並びと、それぞれの状態（done／now／open／lock）
export function chapterRows(rt) {
  const ch = chapterOf(rt?.def?.key);
  if (!ch) return null;
  const G = rt.G || {};
  if (ch.toku) {
    // 徳川編：できた戦はどれも開いている。勝った戦は済み
    const won = new Set(tokuWon());
    const rows = ch.ids.map((id) => {
      const b = TOKUGAWA_LINE.find((x) => x.id === id) || { id, name: id };
      return { id, name: b.name, short: shortName(b.name), state: id === rt.def.key ? 'now' : won.has(id) ? 'done' : 'open' };
    });
    return { ...ch, rows };
  }
  const line = lineOf(G);
  // 勝った戦が済み。前の戦に勝って初めて開く（kaito 11/2 W・hub.js の battleWon と同じ見方）
  const won = (j) => { const h = G.history?.[j], g = (G.grades || [])[j]; return h?.won === true || (h?.won !== false && !!g && g !== '丙'); };
  const rows = ch.ids.map((id) => {
    const b = ODA_LINE.find((x) => x.id === id) || { id, name: id };
    const j = line.findIndex((x) => x.id === id);
    const state = id === rt.def.key ? 'now' : j < 0 || won(j) ? 'done' : j <= 0 || won(j - 1) || isWebOpen() ? 'open' : 'lock';
    return { id, name: b.name, short: b.name.replace(/の戦い$|の戦$|の決戦$/, '').replace(/[・（].*$/, ''), state };
  });
  return { ...ch, rows };
}

// 目標の並び（毎回五つ。stages.js の five）：済んだ物・今の物・いつでも果たせる物・まだ先の物。段の無い戦は null
export function stageRows(rt) {
  const now = rt?.def && stageNow(rt);
  if (!now) return null;
  // 五つの目標（now.five）の無い戦は、段の並び（済んだ物・今の物・まだ先の物）
  if (!now.five) {
    // 12/16 Kaito：戦が自分の段の表（def.stagesOverride・稲生の任務五つ）を持つ時はそれを並べる。前は古い十一の段（「林勢を押し返せ」が二度）が出て、達成率だけ 0/5 だった
    const list = rt.def.stagesOverride || STAGES[rt.def.key];
    if (!list) return null;
    const done = rt.over && rt.tracker?.main === true;
    return { i: now.i, n: now.n, rows: list.map((s, k) => ({ text: s[0], state: done || k < now.i ? 'done' : k === now.i ? 'now' : 'lock' })) };
  }
  const rows = now.five;
  const i = rows.findIndex((r) => r.state === 'now');
  return { i: i < 0 ? rows.length - 1 : i, n: rows.length, rows };
}

// 進行率（0〜1）。五つの目標のうち済んだ数から。
export function stagePercent(rt, st) {
  if (!st) return 0;
  if (rt.over && rt.tracker?.main === true) return 1;
  return st.rows.filter((r) => r.state === 'done').length / st.n;
}

export const SVG = {
  check: K1495 ? HAN : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dot: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="3.4" fill="currentColor"/></svg>',
  box: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  lock: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 7V5.2a3 3 0 0 1 6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3.4" y="7" width="9.2" height="7" rx="1.2" fill="currentColor"/></svg>',
  mon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="1.4"/><g fill="currentColor"><ellipse cx="12" cy="6.6" rx="2.6" ry="3.2"/><ellipse cx="17.2" cy="10.4" rx="2.6" ry="3.2" transform="rotate(72 17.2 10.4)"/><ellipse cx="15.2" cy="16.6" rx="2.6" ry="3.2" transform="rotate(144 15.2 16.6)"/><ellipse cx="8.8" cy="16.6" rx="2.6" ry="3.2" transform="rotate(216 8.8 16.6)"/><ellipse cx="6.8" cy="10.4" rx="2.6" ry="3.2" transform="rotate(288 6.8 10.4)"/><circle cx="12" cy="12" r="2"/></g></svg>',
};

// 目標の印：済み ✓・今 ●・いつでも □・先 錠
export const goalIcon = (state) => (state === 'done' ? SVG.check : state === 'now' ? SVG.dot : state === 'open' ? SVG.box : SVG.lock);

const STATE_WORD = { done: '完了', now: '進行中', open: 'これから', lock: '未解放' };
const GOAL_WORD = { done: '完了', now: '進行中', open: '未達', lock: '未達' };

// K1312（kaito 12/22「一時停止画面の空白を直して、もっとクオリティあげて」）：章の並びが無い戦では左の列が空いた→戦場の地図を置く。?k1312=0 で前
export const K1312 = typeof location === 'undefined' || !/[?&]k1312=0/.test(location.search);
// 止めた時の「合戦の進行」の札（screens.js の pauseMenu の頭へ入れる）
export function warProgressHtml(rt) {
  if (!rt || rt.def?.town || rt.def?.dojo) return '';
  const ch = chapterRows(rt), st = stageRows(rt);
  if (!ch && !st) return '';
  const b = ODA_LINE.find((x) => x.id === rt.def.key) || TOKUGAWA_LINE.find((x) => x.id === rt.def.key);
  const name = b?.name || rt.def.title || '';
  const story = STORY[rt.def.key] || (b?.place ? `${b.year}、${b.place}。` : '');
  const left = !ch && K1312 ? '<div class="wp-mapslot" aria-hidden="true"></div>' : ch ? `<ol class="wp-list" aria-label="${esc(ch.name)}の戦">${ch.rows.map((r) => `<li class="wp-b ${r.state}"><span class="wp-th" style="background-image:url('${thumb(r.id)}')">${r.state === 'lock' ? SVG.lock : ''}</span><span class="wp-bn">${esc(r.name)}</span><em>${STATE_WORD[r.state]}</em></li>`).join('')}</ol>` : '';
  let right = `<div class="wp-cur"><div class="wp-eye">現在の任務</div><div class="wp-path">${ch ? `${esc(ch.name)}<span aria-hidden="true">›</span>` : ''}<b>${esc(name)}</b></div><p class="wp-story">${esc(story)}</p>`;
  if (st) {
    const doneN = st.rows.filter((r) => r.state === 'done').length;
    right += `<ul class="wp-goals">${st.rows.map((r) => `<li class="${r.state}"><i>${goalIcon(r.state)}</i><span>${esc(r.text)}</span><em>${GOAL_WORD[r.state]}</em></li>`).join('')}</ul>`;
    right += `<div class="wp-rate"><span>達成率 ${doneN}/${st.n}</span><span class="wp-seg" role="img" aria-label="${st.n}のうち${doneN}">${st.rows.map((r) => `<i class="${r.state}"></i>`).join('')}</span></div>`;
    const cur = st.rows[st.i], next = st.rows[st.i + 1];
    right += `<div class="wp-now">現在：${esc(cur?.text || '')}</div>${next ? `<div class="wp-next">次：${esc(next.text)}</div>` : ''}`;
  }
  right += '</div>';
  return `<section class="wp" aria-labelledby="wp-h"><h4 id="wp-h">合戦の進行</h4><div class="wp-body${!ch && K1312 ? ' k1312' : ''}">${K1312 && !ch ? right + left : left + right}</div></section>`;
}

export const WAR_CSS = `
#pause .wp { grid-column:1/-1; text-align:left; box-sizing:border-box; width:100%; padding:12px 14px 14px; background:linear-gradient(var(--iro-sumi-2,#1b1712),var(--iro-sumi-0,#0f0d0a)); border:1px solid var(--iro-kin,#b8913f); box-shadow:inset 0 0 0 3px var(--iro-sumi-0,#0f0d0a), inset 0 0 0 4px rgba(var(--iro-kin-c,184,145,63),.45); color:var(--iro-washi,#f3ead6); font-family:var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif; }
#pause .wp h4 { display:flex; align-items:center; gap:8px; margin:0 0 10px; font-size:18px; letter-spacing:.12em; color:var(--iro-washi,#f3e2b4); }
#pause .wp-mon { display:inline-flex; width:24px; height:24px; color:var(--iro-kin-2,#d9b45a); }
#pause .wp-mon svg, #pause .wp i svg, #pause .wp-th svg { width:100%; height:100%; display:block; }
#pause .wp-body { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.35fr); gap:14px; }
#pause .wp-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:6px; }
#pause .wp-b { display:grid; grid-template-columns:64px 1fr auto; align-items:center; gap:8px; min-height:44px; padding:4px 8px 4px 4px; background:rgba(var(--iro-washi-0-c,255,255,255),.04); border:1px solid rgba(var(--iro-kin-c,184,145,63),.35); }
#pause .wp-b.now { border:2px solid var(--iro-shu,#c0392b); background:rgba(var(--iro-shu-c,192,57,43),.16); }
#pause .wp-th { width:64px; height:36px; background:var(--iro-sumi-3,#2a241b) center/cover no-repeat; display:flex; align-items:center; justify-content:center; color:var(--iro-washi-2,#d8d0c0); }
#pause .wp-th svg { width:18px; height:18px; }
#pause .wp-b.lock .wp-th { filter:grayscale(1) brightness(.45); }
#pause .wp-bn { font-size:15px; line-height:1.3; }
#pause .wp-b.lock .wp-bn { color:var(--iro-washi-4,#a39a8a); }
#pause .wp-b em { font-style:normal; font-size:12px; padding:2px 6px; border:1px solid currentColor; color:var(--iro-kin-2,#d9b45a); white-space:nowrap; }
#pause .wp-b.now em { color:var(--iro-shu-1,#ff8a7a); }
#pause .wp-b.lock em, #pause .wp-b.open em { color:var(--iro-washi-4,#a39a8a); }
#pause .wp-eye { font-size:12px; letter-spacing:.2em; color:var(--iro-kin-2,#d9b45a); }
#pause .wp-path { margin:2px 0 6px; font-size:13px; color:var(--iro-washi-2,#cfc4ad); display:flex; flex-wrap:wrap; align-items:baseline; gap:6px; }
#pause .wp-path b { font-size:20px; color:var(--iro-washi-0,#fff6e0); }
#pause .wp-story { margin:0 0 8px; font-size:15px; line-height:1.55; color:var(--iro-washi,#e8dfcc); }
#pause .wp-goals { list-style:none; margin:0 0 8px; padding:0; display:flex; flex-direction:column; gap:4px; }
#pause .wp-goals li { display:grid; grid-template-columns:20px 1fr auto; align-items:center; gap:8px; font-size:15px; min-height:28px; }
#pause .wp-goals i { width:18px; height:18px; color:var(--iro-kin-2,#d9b45a); }
#pause .wp-goals li.now i { color:var(--iro-shu-2,#ff5a46); filter:drop-shadow(0 0 4px rgba(var(--iro-shu-2-c,255,70,50),.8)); }
#pause .wp-goals li.now span { color:var(--iro-washi-0,#fff); font-weight:700; }
#pause .wp-goals li.lock { color:var(--iro-washi-4,#9d9484); }
#pause .wp-goals li.lock i { color:var(--iro-washi-5,#8a8274); }
#pause .wp-goals em { font-style:normal; font-size:12px; padding:1px 6px; border:1px solid currentColor; color:var(--iro-kin-2,#d9b45a); }
#pause .wp-goals li.now em { color:var(--iro-shu-1,#ff8a7a); }
#pause .wp-goals li.lock em { color:var(--iro-washi-4,#9d9484); }
#pause .wp-rate { display:flex; align-items:center; gap:10px; font-size:15px; color:var(--iro-washi,#f3e2b4); margin-bottom:6px; }
#pause .wp-seg { display:flex; gap:3px; flex:1; max-width:220px; }
#pause .wp-seg i { flex:1; height:8px; background:var(--iro-sumi-4,#3a3226); border:1px solid var(--iro-sumi-5,#6b5a33); }
#pause .wp-seg i.done { background:var(--iro-kin-2,#d9b45a); border-color:var(--iro-kin-2,#d9b45a); }
#pause .wp-seg i.now { background:linear-gradient(90deg,var(--iro-kin-2,#d9b45a) 50%,var(--iro-sumi-4,#3a3226) 50%); }
#pause .wp-now { font-size:15px; color:var(--iro-washi-0,#fff); }
#pause .wp-next { font-size:13px; color:var(--iro-washi-2,#cfc4ad); }
/* 12/25 英語の低い横画面（667×375）：状態の札が欄の右へはみ出した。札を戦の名の下へ（?engamen=0 で前） */
@media (max-width:740px) {
 html.engamen:lang(en) #pause .wp-b { grid-template-columns:48px minmax(0,1fr); row-gap:2px; }
 html.engamen:lang(en) #pause .wp-b .wp-th { grid-row:1 / 3; }
 html.engamen:lang(en) #pause .wp-b em { grid-column:2; justify-self:start; }
}
@media (max-width:700px), (max-height:500px) {
 #pause .wp { padding:10px; }
 #pause .wp-body { grid-template-columns:minmax(0,.9fr) minmax(0,1.3fr); gap:10px; }
 #pause .wp-b { grid-template-columns:48px 1fr auto; }
 #pause .wp-th { width:48px; height:28px; }
 #pause .wp-bn { font-size:13px; }
 #pause .wp-story { font-size:13px; }
 #pause .wp-goals li, #pause .wp-rate, #pause .wp-now { font-size:13px; }
}
${ATO ? `/* 幅の狭い携帯は章の戦の絵を外し、札の字を名の下へ（名が一字ずつの縦書きになった） */
@media (max-width:700px) { #pause .wp-list .wp-b { grid-template-columns:minmax(0,1fr); gap:2px; } #pause .wp-list .wp-th { display:none; } #pause .wp-list .wp-b em { justify-self:start; } }` : ''}
/* K1312：一時停止の札を一枚の額に。左に釦の縦の列、右に合戦の進行（章の無い戦は任務と戦場の地図） */
#pause:has(.pmenu.k1312) { background: radial-gradient(ellipse at center, rgba(var(--iro-sumi-0-c,14,11,8),.62), rgba(var(--iro-sumi-0-c,6,5,4),.9)); backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px); }
body:has(#pause:not([hidden])) #k1268-arrow { display: none !important; }
${globalThis.__k71off && !globalThis.__k71off('k1312sk') ? 'html:root body:has(#pause:not([hidden])) #hud#hud#hud#hud #skiphint#skiphint#skiphint#skiphint, html:root body:has(#pause:not([hidden])) button.march-skip.march-skip.march-skip { display: none !important; }' : ''}
#pause .pmenu.k1312 { width: min(980px, 100%); max-width: none; display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 18px 22px; padding: 22px 24px 20px; background: linear-gradient(rgba(var(--iro-sumi-2-c,29,24,18),0.949), rgba(var(--iro-sumi-0-c,16,13,10),0.949)); border: 1px solid var(--iro-kin,#b8913f); box-shadow: inset 0 0 0 4px var(--iro-sumi-0,#0f0d0a), inset 0 0 0 5px rgba(var(--iro-kin-c,184,145,63),.5), 0 20px 60px rgba(0,0,0,.6); text-align: left; }
#pause .pmenu.k1312 > h3 { grid-column: 1 / -1; text-align: center; font-size: 30px; letter-spacing: .4em; color: var(--iro-washi,#f3e2b4); margin: 0; padding-bottom: 12px; border-bottom: 1px solid rgba(var(--iro-kin-c,184,145,63),.45); }
#pause .pmenu.k1312 > h3 small { display: block; font-size: 14px; letter-spacing: .15em; color: var(--iro-kin,#cfb57a); margin-top: 4px; font-family: inherit; }
#pause .pmenu.k1312 > .btns { grid-column: 1; grid-row: 2 / span 6; display: flex !important; flex-direction: column; gap: 10px; align-self: start; }
#pause .pmenu.k1312 > .btns .btn { width: 100%; min-height: 52px; margin: 0; padding: 10px 16px; text-align: center; font-size: 17px; letter-spacing: .15em; white-space: nowrap; background: linear-gradient(var(--iro-sumi-3,#2a2219), var(--iro-sumi,#1a150f)); border: 1px solid var(--iro-kin-4,#8a6d36); color: var(--iro-washi,#f1e6cc); box-shadow: inset 0 1px 0 rgba(var(--iro-kin-1-c,255,230,170),.12); }
#pause .pmenu.k1312 > .btns .btn:hover, #pause .pmenu.k1312 > .btns .btn:focus-visible { border-color: var(--iro-kin-2,#e2c27a); color: var(--iro-washi-0,#fff6e0); background: linear-gradient(var(--iro-sumi-3,#3a2e20), var(--iro-sumi-2,#241c13)); }
#pause .pmenu.k1312 > .btns .btn.primary { min-height: 60px; font-size: 19px; background: linear-gradient(var(--iro-shu,#b8432f), var(--iro-shu-4,#8a2a1c)); border: 1px solid var(--iro-kin-2,#e8c77a); color: var(--iro-washi-0,#fff6ea); }
#pause .pmenu.k1312 > .btns #pm-bug { min-height: 44px; font-size: 14px; letter-spacing: .05em; background: none; border: 0; box-shadow: none; color: var(--iro-washi-3,#b9ab8e); text-decoration: underline; }
#pause .pmenu.k1312 > :not(h3):not(.btns) { grid-column: 2; }
#pause .pmenu.k1312 .wp { margin: 0; }
#pause .pmenu.k1312 .wp div, #pause .pmenu.k1312 .wp li { text-align: left; }
#pause .wp-body.k1312 { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start; }
#pause .wp-mapslot { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 8px; background: rgba(0,0,0,.28); border: 1px solid rgba(var(--iro-kin-c,184,145,63),.35); }
#pause .wp-mapslot canvas { width: 100% !important; height: auto !important; max-width: 300px; aspect-ratio: 1; border: 1px solid var(--iro-sumi-5,#6b5a33) !important; }
#pause .wp-mapslot::after { content: '戦場の地図（味方 青・敵 朱）'; font-size: 12px; color: var(--iro-washi-2,#cfc4ad); margin-top: 6px; letter-spacing: .1em; }
${ATO ? "html[lang='en'] #pause .wp-mapslot::after { content: 'Battle map (allies blue, enemies red)'; letter-spacing: 0; text-align: center; }" : ''}
@media (max-width: 760px), (max-height: 500px) {
 #pause .pmenu.k1312 { grid-template-columns: 170px minmax(0, 1fr); gap: 10px 14px; padding: 12px 14px; }
 #pause .pmenu.k1312 > h3 { font-size: 20px; padding-bottom: 6px; }
 #pause .pmenu.k1312 > .btns .btn { min-height: 44px; font-size: 15px; letter-spacing: .05em; }
 #pause .pmenu.k1312 > .btns .btn.primary { min-height: 50px; font-size: 16px; }
 #pause .wp-mapslot canvas { max-width: 170px; }
}`;
