// 段2・係A：内政と知行。G.dom を持つ。詳しくは docs/phase2-design.md の 3-A。
// このファイルは係A だけが直す。
import { addKan, zeni, BATTLES, scenario, ladderStep } from './state.js';
import { keraiBest, keraiOf } from './retainers.js';
import { spendLog } from './toiya.js';

import { chigyoUsed, chigyoIncome } from './chigyo.js';
import { styleOnce } from './style_once.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 身分（RANKS の番号）で届く知行の下限（石）。0・1は無し、2組頭=30、3大将候補=60、4大将=100
export const KOKU_FLOOR = [0, 0, 30, 60, 100];
const KOKU_MAX = 1000;

// 城下（town）ごとの国。知行の村の名はここから引く
const TOWN_KUNI = { 清洲: '尾張', 小牧山: '尾張', 岐阜: '美濃', 安土: '近江' };
const VILLAGES = {
  尾張: ['春日井郡 味鋺村', '丹羽郡 楽田村', '中島郡 起村', '葉栗郡 黒田村'],
  美濃: ['厚見郡 加納村', '本巣郡 織部村', '席田郡 河渡村', '安八郡 墨俣村'],
  近江: ['蒲生郡 円山村', '神崎郡 五個荘村', '甲賀郡 石部村', '高島郡 今津村'],
};
function pickVillage(G) {
  const town = (BATTLES[G.battle] && BATTLES[G.battle].town) || '清洲';
  const kuni = TOWN_KUNI[town] || '尾張';
  const list = VILLAGES[kuni];
  const seed = (G.name || 'つ').length * 7 + (G.battle || 0);
  return list[seed % list.length];
}

export function domOf(G) {
  const D = G.dom || (G.dom = {});
  const defaults = { koku: 0, mura: '', ta: 0, machi: 0, hei: 0, ren: 0, hatake: false, tsukuroi: false, at: -1, lastMsg: '', lastEffect: '' };
  if (D.gunsmith === undefined) { D.oldMarketGuns = (D.machi || 0) >= 2; D.gunsmith = 0; }
  if (D.hyourou === undefined) D.hyourou = Math.min(36, (D.ta || 0) * 2);
  for (const key of Object.keys(defaults)) if (D[key] === undefined) D[key] = defaults[key];
  // 古い保存も、今の身分まで届ける。知行と村の名は失わせない。
  D.koku = Math.min(KOKU_MAX, Math.max(D.koku, KOKU_FLOOR[G.rank || 0] || 0));
  if (D.koku && !D.mura) D.mura = pickVillage(G);
  return D;
}
export function kokuOf(G) { return domOf(G).koku; }
export function villageOf(G) { return domOf(G).mura; }

// ---------------- 内政の札 ----------------
const CARDS = [
  { id: 'chohei', name: '兵を集める', minRank: 2, cost: (D) => Math.min(4, heiRoom(D)) * 0.5,
    eff: (D) => `次の戦で、手勢${Math.min(4, heiRoom(D))}人が増える。扶持は一人200文。今の上限${Math.min(12, Math.floor((D.koku || 0) / 10))}人${D.koku < 120 ? `。知行${(Math.floor((D.koku || 0) / 10) + 1) * 10}石で次の一人分の枠が増える` : '。手勢の上限は十二人'}`,
    avail: (G, D) => heiRoom(D) > 0,
    apply: (G, D) => { D.hei += Math.min(4, heiRoom(D)); } },
  { id: 'kaikon', name: '田を開く', minRank: 2, cost: 3,
    eff: (D, G) => `次の戦の後から、年貢の基本額が${zeni(Math.round(D.koku * 0.005 * (1 + keraiBest(G, 'rusu', 'pol') / 500) * 1000) / 1000)}増える。兵糧も2石増える（田5枚まで）`,
    avail: (G, D) => D.ta < 5,
    apply: (G, D) => { D.ta++; D.hyourou = Math.min(36, D.hyourou + 2); } },
  { id: 'machi', name: '市を開く', minRank: 3, cost: 5,
    eff: () => '次の戦の後から、町の銭が季節ごとに増える（春秋1貫・夏1貫500文・冬500文）。市2か所で手勢4人に一人が鉄砲を持つ（市5か所まで）',
    avail: (G, D) => D.machi < 5,
    apply: (G, D) => { D.machi++; } },
  { id: 'kaji', name: '鉄砲鍛冶を呼ぶ', minRank: 3, cost: 4,
    eff: (D) => `次の戦で、鉄砲が${Math.min(6, (D.gunsmith || 0) * 2 + 2)}挺まで揃う。手勢の半分まで鉄砲を持てる（鍛冶3か所まで）`,
    avail: (G, D) => D.machi > 0 && (D.gunsmith || 0) < 3,
    apply: (G, D) => { D.gunsmith = (D.gunsmith || 0) + 1; } },
  { id: 'kunren', name: '手勢を鍛える', minRank: 3, cost: 2,
    eff: () => '次の戦で、手勢の強さが8％増す（3段まで）',
    avail: (G, D) => D.ren < 3 && D.hei > 0,
    apply: (G, D) => { D.ren++; } },
  { id: 'tsukuroi', name: '具足を繕う', minRank: 0, cost: 1,
    eff: () => '次の戦で、自分の体力が8％増す（この戦だけ）',
    avail: (G, D) => !D.tsukuroi,
    apply: (G, D) => { D.tsukuroi = true; } },
  { id: 'hatake', name: '屋敷の畑を耕す', minRank: 0, maxRank: 1, cost: 0,
    eff: () => '次の戦で、留守の者が畑を手入れし、500文が入る（足軽のうちは毎戦）',
    avail: (G, D) => !D.hatake,
    apply: (G, D) => { D.hatake = true; } },
];
function heiRoom(D) { return Math.max(0, Math.min(12, Math.floor((D.koku || 0) / 10)) - D.hei); }

function cardCost(c, D) { return typeof c.cost === 'function' ? c.cost(D) : c.cost; }

function priorityOrder(D) {
  const base = ['kaikon', 'machi', 'kunren', 'chohei', 'tsukuroi', 'hatake', 'kaji'];
  return D.hei === 0 ? ['chohei', ...base.filter((x) => x !== 'chohei')] : base;
}

export function domainOpened(rank) { return CARDS.filter((c) => c.minRank === rank).map((c) => c.name); }
// 身分が上がると選べる仕事が増える。一度の城下で選ぶ内政は一つ。
export const domainWorkLimit = () => 1;

export function domainCards(G, includeUnavailable = false) {
  const D = domOf(G);
  const rank = G.rank || 0;
  const on = CARDS.filter((c) => rank >= c.minRank && (c.maxRank === undefined || rank <= c.maxRank) && (includeUnavailable || c.avail(G, D)));
  const order = priorityOrder(D);
  on.sort((a, b) => Number(b.avail(G, D)) - Number(a.avail(G, D)) || order.indexOf(a.id) - order.indexOf(b.id));
  return on;
}

// 城下から次の戦までの時。古い保存の「済」は、使い切ったものとして扱う。
export function domainWork(G) {
  const D = domOf(G), limit = domainWorkLimit(G.rank);
  const used = chigyoUsed(G) ? limit : D.workAt === G.battle ? (D.workN || 0) : 0;
  return { limit, used: Math.min(limit, used), left: Math.max(0, limit - used) };
}
export function domainReady(G) {
  const D = domOf(G);
  return domainCards(G).some((c) => (G.kan || 0) >= cardCost(c, D));
}
export function domainGuns(D, n = D.hei) {
  // 市二か所で四人に一人。鍛冶への投資で半数まで増やせる。
  return Math.min(Math.floor(n / 2), Math.max((D.gunsmith || 0) * 2, D.machi >= 2 || D.oldMarketGuns ? Math.floor(n / 4) : 0));
}
export function domainPreview(G) {
  const D = domOf(G), fed = Math.min(D.hei, D.hyourou * 4);
  const lines = [];
  if (D.hei) lines.push(`手勢：${D.hei}人`);
  if (domainGuns(D)) lines.push(`鉄砲：${domainGuns(D)}挺`);
  if (D.hyourou) lines.push(`兵糧：${D.hyourou}石${fed ? `（手勢${fed}人の体力＋10％）` : '（兵を集めると養える）'}`);
  if (D.ren && D.hei) lines.push(`調練：手勢の強さ＋${D.ren * 8}％`);
  if (D.hatake && (G.rank || 0) <= 1) lines.push('留守の者が畑を手入れし、毎戦500文が入る');
  if (D.tsukuroi) lines.push('繕った具足：体力＋8％');
  return lines.join('\n') || ((G.rank || 0) >= 2 ? '手勢はまだいない。兵を集めると、次の戦で後ろに付く' : '具足を繕うと体力が増える。畑を耕すと毎戦500文が入る');
}
export function domainAct(G, id) {
  const D = domOf(G), work = domainWork(G);
  const c = domainCards(G).find((x) => x.id === id);
  if (!work.left || !c) return null;
  const cost = cardCost(c, D);
  if ((G.kan || 0) < cost) return null;
  const effect = c.eff(D, G);
  if (cost) { addKan(G, -cost); spendLog(G, c.name, cost); }
  c.apply(G, D);
  if (D.workAt !== G.battle) D.workLog = [];
  D.workLog ||= [];
  D.workLog.push({ name: c.name, effect, cost });
  D.workLog = D.workLog.slice(-work.limit);
  D.workAt = G.battle; D.workN = work.used + 1;
  if (D.workN >= work.limit) D.at = G.battle;
  D.lastMsg = `${c.name}（今の城下で${D.workN}回目）`;
  D.lastEffect = `${cost ? zeni(cost) + 'を払った' : '銭の支払いなし'}。${effect}`;
  return `${c.name}。${D.lastEffect}`;
}

// 本文は写さず、書状の配置を借りる。実物の印・花押は作らない。
// 北条家裁許印判状：日付の所に印を置く（国立公文書館）。
// https://www.archives.go.jp/exhibition/digital/rekishitomonogatari/contents/35.html
// 信長朱印状：宛行いと奉公を結ぶ（神戸大学・中川家文書）。
// https://hdl.handle.net/20.500.14094/0100399105
export function monjoHtml({ title, body, plain, date, sender, recipient }) {
  return `${styleOnce('monjo', `
.monjo{position:relative;isolation:isolate;box-sizing:border-box;width:100%;max-width:38em;min-width:0;margin:10px auto 14px;padding:16px;background:var(--iro-washi,#efe3c9);border:1px solid var(--iro-kin,#b19b77);color:var(--iro-sumi-3,#30271e);text-align:left;overflow-wrap:anywhere}
.monjo .mj-paper{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.monjo .mj-title{display:block;font:600 18px/1.5 var(--iro-ji,) serif;letter-spacing:.12em;color:var(--iro-sumi-3,#30271e);margin:0 0 8px}
.monjo .mj-body{font:16px/1.8 var(--iro-ji,) serif;color:var(--iro-sumi-3,#30271e);margin:0 0 8px;animation:none;opacity:1;transform:none}
.monjo .mj-end{text-align:right;font:15px/1.5 var(--iro-ji,) serif;color:var(--iro-sumi-3,#30271e);margin:0 0 8px;animation:none;opacity:1;transform:none}
.monjo .mj-foot{display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap;font:14px/1.6 var(--iro-ji,) serif}
.monjo .mj-foot span{display:block;color:var(--iro-sumi-3,#30271e)}
.monjo .mj-mark{width:56px;height:56px;flex:none}
.monjo .mj-to{display:block;margin:8px 0;font:600 16px/1.6 var(--iro-ji,) serif;color:var(--iro-sumi-3,#30271e)}
.monjo .mj-plain{padding-top:8px;border-top:1px solid var(--iro-kin,#b19b77);color:var(--iro-sumi-4,#403426);font:15px/1.6 var(--iro-ji,) sans-serif}
.monjo .mj-plain b{display:block;color:var(--iro-sumi-4,#403426);font-size:12px}
.story.short .monjo{padding:10px 12px;margin:8px 0}
.story.short .monjo .mj-title{font-size:16px;margin-bottom:4px}
`)}<article class="monjo" aria-label="${esc(title)}">
<canvas class="mj-paper" width="640" height="360" aria-hidden="true"></canvas>
<b class="mj-title">${esc(title)}</b><p class="mj-body">${esc(body)}</p><p class="mj-end">仍って件の如し（右に書いたとおり）</p>
<div class="mj-foot"><div><span>${esc(date)}</span><span>${esc(sender)}</span></div><canvas class="mj-mark" width="112" height="112" aria-hidden="true"></canvas></div>
<b class="mj-to">${esc(recipient)}</b><div class="mj-plain"><b>やさしく読むと</b>${esc(plain)}</div>
</article>`;
}

// 書状の手本（画面には断り書きを出さない・kaito 物差し五1）：北条家裁許印判状（国立公文書館）・織田信長朱印状（神戸大学・中川家文書）
// 紙と遊び用の印は、最初の表示で一枚ずつ描き、以後は使い回す。
let monjoPaper = null, monjoMark = null;
export function mountMonjo(root = document) {
  const papers = root.querySelectorAll('.mj-paper');
  if (!papers.length) return;
  if (!monjoPaper) {
    monjoPaper = document.createElement('canvas');
    monjoPaper.width = 640; monjoPaper.height = 360;
    const c = monjoPaper.getContext('2d');
    if (c) {
      c.fillStyle = '#efe3c9'; c.fillRect(0, 0, 640, 360);
      c.strokeStyle = 'rgba(103,77,44,.07)'; c.lineWidth = 1;
      for (let i = 0; i < 420; i++) {
        const x = (i * 97) % 640, y = (i * 53) % 360;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2 + i % 7, y + i % 3); c.stroke();
      }
      for (const x of [214, 427]) {
        c.fillStyle = 'rgba(103,77,44,.08)'; c.fillRect(x, 0, 2, 360);
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 2, 0, 2, 360);
      }
      c.strokeStyle = 'rgba(103,77,44,.18)'; c.strokeRect(.5, .5, 639, 359);
    }
    monjoMark = document.createElement('canvas');
    monjoMark.width = monjoMark.height = 112;
    const s = monjoMark.getContext('2d');
    if (s) {
      s.translate(56, 56); s.rotate(-.05);
      s.strokeStyle = '#9b352b'; s.fillStyle = '#9b352b'; s.lineWidth = 4;
      s.strokeRect(-38, -38, 76, 76); s.lineWidth = 1; s.strokeRect(-32, -32, 64, 64);
      s.font = 'bold 48px serif'; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText('印', 0, 0);
      s.fillStyle = '#efe3c9';
      for (let i = 0; i < 24; i++) s.fillRect((i * 19) % 76 - 38, (i * 29) % 76 - 38, 2, 2);
    }
  }
  papers.forEach((el) => el.getContext('2d')?.drawImage(monjoPaper, 0, 0));
  root.querySelectorAll('.mj-mark').forEach((el) => el.getContext('2d')?.drawImage(monjoMark, 0, 0));
}

// 見込みと戦後の受け取りに同じ式を使う。加増・損耗は戦の後に決まる。
export function domainIncome(G, index = G.battle) {
  const D = domOf(G), pol = keraiBest(G, 'rusu', 'pol');
  const season = chigyoIncome(G, index), due = !season || D.incomeSeasonAt !== season.stamp;
  const rate = season ? season.rate * (season.event === 'famine' ? 0.5 : season.event === 'ikko' ? 0.5 : 1) : 1, town = D.machi * (season ? season.townRate * (season.event === 'ikko' ? 0.5 : 1) : 1);
  const rice = Math.floor(D.ta * 2 * rate);
  const base = Math.round(rate * D.koku * 0.05 * (1 + 0.1 * D.ta) * 1000) / 1000;
  const nen = Math.round(rate * D.koku * 0.05 * (1 + 0.1 * D.ta) * (1 + pol / 500) * 1000) / 1000;
  const field = D.hatake && (G.rank || 0) <= 1 ? 0.5 : 0;
  const wages = keraiOf(G).filter((k) => k.alive).reduce((sum, k) => sum + (k.pay || 0), 0);
  const upkeep = Math.round(D.hei * 0.2 * 1000) / 1000;
  return { base: due ? base : 0, nen: due ? nen : 0, town: due ? town : 0, rice: due ? rice : 0, due, season, extra: due ? Math.round((nen - base) * 1000) / 1000 : 0, pol, field, wages, upkeep,
    net: Math.round(((due ? nen + town : 0) + field - upkeep - wages) * 1000) / 1000 };
}

// 一度に見せる札は三つまで。ほかの仕事も銭や時を使わずに比べられる。
function workCardsHtml(G, page = 0) {
  const D = domOf(G), done = !domainWork(G).left, cards = domainCards(G, true);
  const pages = Math.max(1, Math.ceil(cards.length / 3));
  page = Math.max(0, Math.min(pages - 1, page));
  const list = cards.slice(page * 3, page * 3 + 3).map((c) => {
    const available = c.avail(G, D), cost = cardCost(c, D);
    const missing = c.id === 'kaji' && !D.machi ? '先に市を開く' : c.id === 'kunren' && !D.hei ? '先に兵を集める' : '';
    const status = done ? '● 済・この城下の内政を選んだ' : !available ? missing || '● 済・上限まで備えた' : (G.kan || 0) < cost ? `あと${zeni(cost - (G.kan || 0))}` : '○ 今できる';
    const can = available && !done && (G.kan || 0) >= cost;
    return `<div class="dm-card"><b class="dm-t">${esc(c.name)}</b><p class="dm-effect">${esc(c.eff(D, G))}</p><p class="dm-note">${esc(status)}</p><button class="dm-btn" type="button" ${can ? `data-dm="${c.id}"` : 'disabled aria-disabled="true"'}>${esc(c.name)}（${cost ? zeni(cost) : '銭は不要'}）</button></div>`;
  }).join('');
  return `${list}${pages > 1 ? `<nav class="dm-pages" aria-label="内政の仕事を比べる"><button class="dm-btn" type="button" data-dm-page="${page - 1}" ${page ? '' : 'disabled'}>前の仕事を見る</button><button class="dm-btn" type="button" data-dm-page="${page + 1}" ${page + 1 < pages ? '' : 'disabled'}>ほかの仕事を見る</button></nav><p class="dm-note" aria-live="polite">${page + 1}／${pages}組。見るだけでは内政の回数を使わない。</p>` : ''}`;
}

export function domainHtml(G) {
  const D = domOf(G), work = domainWork(G), income = domainIncome(G);
  const performed = D.workAt === G.battle && D.workLog?.length ? `<div class="dm-done"><b class="dm-t"><span class="dm-dot">●</span>済・この城下で選んだ仕事</b><ul class="dm-x">${D.workLog.map((x) => `<li>${esc(x.name)}：${x.cost == null ? '費用の記録なし' : x.cost ? zeni(x.cost) + 'を払った' : '銭の支払いなし'}。${esc(x.effect)}</li>`).join('')}</ul></div>` : D.lastMsg && (D.workAt === G.battle || D.at === G.battle) ? `<p class="dm-x">済：${esc(D.lastMsg)}。${esc(D.lastEffect)}</p>` : '';
  // 11/19 クラウド k365-cloud-42（K366）：大名に上がっても知行の数（年貢の元）は今のまま。大名の時は、一城と領分を預かり、そのうち手ずから治める直轄の村を「知行○石」と読む字にする
  //   （数を一万石へ上げると年貢が十倍を超え、釣り合いが崩れるため。決めた訳は docs/evidence_cloud_1118/rank_promo/daimyo_words_1119.md）
  const daimyo = ladderStep(G) >= 5;
  const muraLine = D.mura ? `<p class="dm-x">${daimyo ? '一城の主・' : ''}${esc(D.mura)}・${daimyo ? '直轄' : '知行'}${D.koku}石</p><details><summary class="dm-btn">領地の書付を読む</summary>${monjoHtml({
    title: daimyo ? '城と領分の宛行い（領地の書付）' : '知行宛行いの控え（領地の書付）',
    body: daimyo ? `一城ならびに領分を宛て行う。うち${D.mura}${D.koku}石は直轄とし、領内をよく治むべきこと。` : `${D.mura}の内、${D.koku}石を宛て置く。領内をよく治むべきこと。`,
    plain: daimyo ? `大名として城と領分を預かりました。そのうち${D.mura}の${D.koku}石分は、自分で治める直轄の村です。村を整え、次の戦に備えられます。` : `${D.mura}で、${D.koku}石分の収入を受ける知行です。村を整え、次の戦に備えられます。`,
    date: '日付不明（いまの知行の控え）', sender: '主家より', recipient: `${G.name || '家臣'}殿`,
  })}</details><p class="dm-note">田${D.ta}枚・市${D.machi}か所・鍛冶${D.gunsmith || 0}か所・手勢${D.hei}人・調練${D.ren}段</p>` : '<p class="dm-note">十五人の組を預かると、村から収入を受ける知行30石をもらい、田を開けます。</p>';
  return `<section class="dm" aria-label="内政">
${styleOnce('dm', `<style>
.realm .dm-mura{font-size:13px;color:var(--washi-dim);margin:0 0 6px}
.realm .dm-card{position:relative;background:rgba(var(--iro-washi-c,236,228,210),.05);border:1px solid rgba(var(--iro-washi-c,236,228,210),.15);border-radius:8px;padding:10px;margin-bottom:8px}
.realm .dm-pages{display:flex;gap:8px;margin-top:8px}
.realm .dm-effect{font-size:13px;line-height:1.6;color:var(--washi-dim);margin:8px 0}
.realm .dm summary.dm-btn{display:flex;align-items:center;cursor:pointer;padding:8px 10px;margin:8px 0}
.realm .dm-rec{border-color:var(--kin);background:rgba(var(--iro-kin-c,194,162,90),.1)}
.realm .dm-badge{float:right;font-size:12px;color:var(--kin);padding:2px 7px}
.realm .dm-t{font-size:15px;color:var(--washi);display:block}
.realm .dm-x{font-size:15px;line-height:1.6;color:var(--washi-dim);margin:4px 0 8px}
.realm .dm-btn{box-sizing:border-box;min-height:44px;width:100%;border-radius:8px;border:1px solid var(--kin);background:rgba(var(--iro-kin-c,194,162,90),.15);color:var(--washi);font-size:15px;padding:0 10px}
.realm .dm-btn:disabled{opacity:.38;border-color:var(--washi-faint)}
.realm .dm-btn small{display:block;font-size:12px;color:var(--washi-faint)}
.realm .dm-note{font-size:13px;color:var(--washi-faint)}
.realm .dm-done .dm-dot{color:var(--kin);margin-right:4px}
.realm .dm button:focus-visible,.realm .dm summary:focus-visible{outline:3px solid var(--kin);outline-offset:2px;box-shadow:0 0 0 5px var(--sumi,var(--iro-sumi,#14120f))}
</style>`)}
<h3 class="realm-h">領地と戦の支度</h3>${muraLine}<p class="dm-x">手元の銭 ${zeni(G.kan)}。内政は出陣までに一つ。${work.left ? '今は選べる。' : '● 済・次の戦の後にまた選べる。'}</p>
<p class="dm-x">次の戦の後の収入：年貢${zeni(income.nen)}・町${zeni(income.town)}${income.field ? `・畑${zeni(income.field)}` : ''}。支払い：手勢${zeni(income.upkeep)}・家臣${zeni(income.wages)}。<br>差し引き ${income.net >= 0 ? '＋' : ''}${zeni(income.net)}${income.net < 0 ? '。銭を残すか、田や市を育てて支払いに備えよう。' : '。'}</p><p class="dm-note">侍からは戦の季節で収入が変わり、同じ年の同じ季節は一度だけ。いまの知行と人数での見込み。戦の褒美・供の給金・加増・討死は別に動く。</p>
<p class="dm-x">次の戦：${esc(domainPreview(G)).replaceAll('\n', '・')}</p>${performed}<div class="dm-list">${workCardsHtml(G)}</div>
<details><summary class="dm-btn">兵糧と支払いの内訳を読む</summary><p class="dm-x">手勢${D.hei}人・鉄砲${domainGuns(D)}挺・調練${D.ren}段・兵糧${D.hyourou}石</p><p class="dm-note">兵糧1石で手勢4人の体力が10％増える。戦で食べた分は減り、戦後に田から季節に応じた米を補給する（蓄え36石まで）。手勢は一人につき毎戦200文。扶持を払えない人数は去る。</p><p class="dm-note">年貢は知行1石につき50文。田1枚で知行からの年貢が10％増え、留守居の政治でも増える。市1か所の銭は春秋1貫、夏1貫500文、冬500文。侍から季節ごとに受け取る。</p></details>
</section>`;
}

export function domainBind(G, done, confirm) {
  mountMonjo(document.querySelector('.realm') || document);
  const root = document.querySelector('.realm .dm');
  if (!root) return;
  const bind = () => {
    root.querySelectorAll('[data-dm]').forEach((btn) => {
      btn.onclick = () => {
        const msg = domainAct(G, btn.getAttribute('data-dm'));
        if (msg) done(msg);
      };
    });
    root.querySelectorAll('[data-dm-page]').forEach((btn) => {
      btn.onclick = () => {
        const list = root.querySelector('.dm-list');
        list.innerHTML = workCardsHtml(G, Number(btn.getAttribute('data-dm-page')));
        bind();
        list.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
      };
    });
  };
  bind();
}

// ---------------- 戦の中 ----------------
export function domainBattle(rt) {
  const G = rt.G, D = domOf(G);
  if (D.tsukuroi) {
    rt.player.u.maxHp *= 1.08;
    rt.player.u.hp = rt.player.u.maxHp;
    D.tsukuroi = false;
    rt.realm.tsukuroi = true;
  }
  if (D.hei > 0) {
    const aliveNow = rt.army.units.filter((u) => u.alive).length;
    const n = Math.max(0, Math.min(D.hei, 235 - aliveNow));
    rt.realm.heiHeld = D.hei - n;
    rt.realm.heiN = n;
    if (n > 0) {
      const P = rt.player.u, h = P.heading || 0;
      const g = rt.army.addGroup({
        team: 0, faction: rt.G.lordFaction || scenario().faction, name: '手勢', order: 'follow', formation: 'line', facing: h,
        anchor: { x: P.pos.x - Math.sin(h) * 5, z: P.pos.z - Math.cos(h) * 5 }, aggro: 8, spacing: 1.5, morale: 80, noRout: false,
      });
      g.kind = 'tegei'; g.fire = true;
      const gunN = domainGuns(D, n);
      const ashiN = n - gunN;
      const units = [];
      if (ashiN) units.push(...rt.army.spawn(g, [{ type: 'ashigaru', n: ashiN, o: { flag: null } }]));
      if (gunN) units.push(...rt.army.spawn(g, [{ type: 'gun', n: gunN, o: { flag: null } }]));
      const mult = 1 + 0.08 * D.ren;
      const fed = Math.min(units.length, Math.floor(D.hyourou) * 4);
      const food = Math.ceil(fed / 4);
      D.hyourou -= food;
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        u.hp = u.maxHp = u.maxHp * mult * (i < fed ? 1.1 : 1);
        u.dmg *= mult; u.isHei = true; u.isSub = true; u.kills = 0;
      }
      rt.realm.gunN = gunN; rt.realm.food = food; rt.realm.fedN = fed; rt.realm.train = D.ren * 8;
      rt.realm.tegei = g;
      rt.realm.heiN = units.length;
      rt.after(6, () => { if (!rt.over) rt.bark(`手勢${units.length}人が後ろに付く`); });
    }
  }
}

export function domainAfter(G, r, b, i) {
  const before = G.dom ? (G.dom.koku || 0) : (KOKU_FLOOR[r.rankBefore ?? G.rank] || 0);
  const D = domOf(G), landLines = [], losses = [];
  r.realmLines ||= [];
  if (D.koku > before) landLines.push(before ? `知行が${D.koku}石に上がった` : `${D.mura}に知行${D.koku}石を賜った`);
  if ((G.rank || 0) >= 2) {
    const add = Math.min(KOKU_MAX - D.koku, { 甲上: 20, 甲: 10, 乙: 5, 丙: 0 }[r.grade] || 0);
    if (add > 0) { D.koku += add; landLines.push(`加増　＋${add}石（${r.grade}の働き）`); }
  }
  if (b.realm && D.hei > 0) r.realmLines.push(`手勢の出陣${b.realm.heiN || 0}人・留守の控え${b.realm.heiHeld || 0}人（戦場の兵数の上限で決まる）`);
  // 手勢の頭の家臣は、手勢の人数と損耗に数えない。
  if (b.realm && b.realm.tegei) {
    let lost = 0, killed = 0;
    for (const u of b.realm.tegei.units) {
      if (!u.isHei) continue;
      if (!u.alive) lost++;
      killed += u.kills || 0;
    }
    if (lost) { D.hei = Math.max(0, D.hei - lost); losses.push(`手勢のうち${lost}人が討たれた`); }
    if (killed) losses.push(`手勢の働きで敵${killed}人を討ち取った`);
  }
  const income = domainIncome(G, i);
  if (income.season && income.due) D.incomeSeasonAt = income.season.stamp;
  if (D.koku > 0) {
    const { base, nen, extra, pol } = income;
    if (nen) { addKan(G, nen); r.realmLines.push(`年貢　＋${zeni(base)}`); if (extra) r.realmLines.push(`留守居の働きで年貢　＋${zeni(extra)}（政治${pol}）`); }
  }
  const harvest = Math.max(0, Math.min(36 - D.hyourou, income.rice));
  D.hyourou += harvest;
  if (harvest) r.realmLines.push(`蔵の蓄えから補給　兵糧＋${harvest}石（蓄え${D.hyourou}石）`);
  if (b.realm && b.realm.food) r.realmLines.push(`兵糧${b.realm.food}石で手勢${b.realm.fedN}人を養った（体力＋10％）`);
  if (landLines.length) landLines.push(`任される土地${D.koku}石・手勢は${Math.min(12, Math.floor(D.koku / 10))}人まで・内政の時は${domainWork(G).limit}回`);
  r.realmLines.push(...landLines);
  if (income.town) { addKan(G, income.town); r.realmLines.push(`町の銭　＋${zeni(income.town)}`); }
  if (D.hatake && (G.rank || 0) <= 1) { addKan(G, 0.5); r.realmLines.push(`留守の者が手入れした屋敷の畑から　＋${zeni(0.5)}`); }
  r.realmLines.push(...losses);
  if (D.hei > 0) {
    // 文で計算し、一人分払えないごとに去る。残る者の扶持だけ払う。
    const paidN = Math.min(D.hei, Math.floor(Math.round((G.kan || 0) * 1000) / 200));
    const goneN = D.hei - paidN, wage = paidN * 0.2;
    if (wage) { addKan(G, -wage); spendLog(G, '手勢の扶持', wage); r.realmLines.push(`手勢の扶持　−${zeni(wage)}`); }
    D.hei = paidN;
    if (goneN) r.realmLines.push(`扶持が払えず、手勢${goneN}人が去った`);
  }
}
