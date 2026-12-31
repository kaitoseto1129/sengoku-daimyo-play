// K1842：能力カードの武将の型の表と、持っている札の並び（支度の画面だけが読む。戦の側は読まない＝武将 619 人の表を起動で読ませない）
import { BUSHOU_ONLINE, statsOf, normRank, STAT_KEYS } from './online/bushou_online.js';
import { SCENARIOS } from './state.js';
import { clearedIds, passedIds } from './cleared.js';
import { readZukanRaw } from './zukan_store.js';
import { KATA5, box, rd } from './k1842_cards.js';

// ---- 誰がどの型か ----
// 名の知れた者は通説の得意で決める（kaito の写真：元就＝知謀・秀吉＝動員力・嘉隆の水軍と高虎の築城＝専門技術）。ほかは下の点で決まる
const NAMED = {
  chi: '毛利元就 黒田官兵衛 竹中半兵衛 真田昌幸 小早川隆景 本多正信 山本勘助 島津家久 直江兼続 明智光秀 宇喜多直家 松永久秀',
  dou: '木下藤吉郎 織田信長 石田三成 豊臣秀長 羽柴秀長 徳川家康 前田玄以 増田長盛 長束正家 今川義元',
  bu: '本多忠勝 柴田勝家 前田利家 真田信繁 福島正則 島津義弘 森可成 森長可 山県昌景 井伊直政 可児才蔵 後藤又兵衛 上杉謙信 島左近',
  tou: '武田信玄 佐久間信盛 池田恒興 酒井忠次 北条氏康 上杉景勝 立花宗茂 堀秀政 毛利輝元 島津義久 内藤昌豊 高坂昌信 石川数正',
  waza: '藤堂高虎 九鬼嘉隆 雑賀孫一 丹羽長秀 滝川一益 加藤清正 佐々成政 村上武吉 種子島時尭 鈴木重秀 稲富祐直 馬場信春',
};
const SHITEI = new Map(); for (const [k, v] of Object.entries(NAMED)) for (const n of v.split(' ')) SHITEI.set(n, k);
// 自分の具足の形で撮った絵が在る者（tools/k1562_kata.json の nm）。札の並びはこの人たちを先に＝借り物の絵の人（前野長康が石田三成の絵 など）が初めの一枚に立たない
export const JIBUN = new Set('明智光秀 黒田官兵衛 毛利元就 細川藤孝 小早川隆景 織田信長 徳川家康 木下藤吉郎 石田三成 今川義元 織田信忠 柴田勝家 森可成 前田利家 本多忠勝 井伊直政 福島正則 真田信繁 島左近 島津義弘 山県昌景 佐久間信盛 池田恒興 堀秀政 武田信玄 高山右近 丹羽長秀 滝川一益 藤堂高虎 雑賀孫一'.split(' '));
const TAC = { gunshi: 'chi', tsurinobuse: 'chi', sogakari: 'dou', yobi_tonyu: 'dou', renzoku_kosei: 'dou', moko: 'bu', sakigake: 'bu', akazonae: 'bu', tsuigeki: 'bu', kenjin: 'tou', sanbon: 'tou', sanada_sonae: 'waza', teppo_shuchu: 'waza', g_seisha: 'waza', g_ensha: 'waza' };
const FAV = { kiba: 'bu', yari: 'bu', shubi: 'tou', std: 'dou', teppo: 'waza', yumi: 'waza' };
const BY = new Map(BUSHOU_ONLINE.map((b) => [b.name, b]));
let MU = null, KATA = null;
// 能力は格（N〜SSR）で底が違うので、同じ格の平均からの上がりで比べる
function kataMap() {
  if (KATA) return KATA;
  MU = {}; KATA = new Map();
  for (const b of BUSHOU_ONLINE) { const r = normRank(b.rank), s = statsOf(b), m = MU[r] || (MU[r] = { n: 0 }); m.n++; for (const k of STAT_KEYS) m[k] = (m[k] || 0) + s[k]; }
  for (const b of BUSHOU_ONLINE) {
    let k = SHITEI.get(b.name);
    if (!k) {
      const m = MU[normRank(b.rank)], s = statsOf(b), d = (q) => s[q] - m[q] / m.n;
      const p = { chi: d('TACTICS'), dou: d('COMMAND'), bu: Math.max(d('MORALE'), d('MOBILITY')) , tou: d('COHESION') * 0.5 + d('MORALE') * 0.5, waza: Math.max(d('RANGED'), d('SIEGE')) };
      if (TAC[b.senpo?.tac]) p[TAC[b.senpo.tac]] += 10;
      if (FAV[b.fav]) p[FAV[b.fav]] += 5;
      k = Object.keys(p).reduce((a, q) => (p[q] > p[a] ? q : a), 'bu');
    }
    KATA.set(b.name, k);
  }
  return KATA;
}
export const kataOf = (name) => kataMap().get(name) || null;
// 戦の中・図鑑の呼び名 → 登用の表の名
const YOBI = { 豊臣秀吉: '木下藤吉郎', 羽柴秀吉: '木下藤吉郎', 木下秀吉: '木下藤吉郎', 藤吉郎: '木下藤吉郎', 羽柴秀長: '豊臣秀長', 鈴木孫一: '雑賀孫一', 真田幸村: '真田信繁', 黒田孝高: '黒田官兵衛', 黒田如水: '黒田官兵衛', 竹中重治: '竹中半兵衛', 松平元康: '徳川家康', 山中鹿介: '山中鹿之助', 飯尾連竜: '飯尾連龍', 尼子詮久: '尼子晴久' };
export function canonBusho(raw) { const n = String(raw || '').replace(/^.* /, '').replace(/(殿|様)$/, ''), k = YOBI[n] || n; return BY.has(k) ? k : null; }
// 札に出す名：武将になる頃（長篠の後）の秀吉は羽柴
export const cardName = (n) => (n === '木下藤吉郎' ? '羽柴秀吉' : n);
export const bushoRow = (n) => BY.get(n) || null;

// ① 物語の戦で一緒に戦った（MEET1842）・討った武将 ② 登用で持っている武将。型ごとに、物語 → 登用の順で並べる
//   id＝これから出る戦：その戦で敵に居る武将（TEKI1842）の札は並べない（山崎で明智光秀が味方の伏兵になる、などを起こさない）
export async function ownedCards(G, id = null) {
  const { MEET1842, TEKI1842 } = await import('./k1842_meet.js'), teki = new Set((TEKI1842[id] || '').split(' '));
  const o = box(), ids = new Set([...o.played, ...clearedIds(), ...passedIds(), ...(rd('risshin_toyo_won') || []), ...(rd('risshin_toku_won') || [])]), story = new Set();
  const L = SCENARIOS[(G && G.scenario) || 'oda']?.battles || [];
  if (G && !G.practice) L.forEach((b, i) => { if ((G.history || [])[i]) ids.add(b.id); });
  for (const id of ids) for (const n of (MEET1842[id] || '').split(' ')) if (n) story.add(n);
  for (const s of [...o.slain, ...Object.keys(readZukanRaw().slain || {})]) { const n = canonBusho(s); if (n) story.add(n); }
  const on = rd('risshin_online_v1'), hired = new Set((on?.owned || []).filter((n) => BY.has(n)));
  for (const [id, n] of Object.entries(on?.bank?.owned || {})) if (n > 0) { const b = BUSHOU_ONLINE.find((q) => q.id === id); if (b) hired.add(b.name); }
  const out = Object.fromEntries(KATA5.map((k) => [k.id, []])), R = { SSR: 0, SR: 1, R: 2, N: 3 };
  const rank = (n) => (JIBUN.has(n) ? 0 : 1) * 100 + (SHITEI.has(n) ? 0 : 1) * 10 + R[normRank(BY.get(n).rank)];
  for (const n of [...story].sort((a, b) => rank(a) - rank(b))) if (!teki.has(n)) out[kataOf(n)].push({ name: n, from: 'story' });
  for (const n of [...hired].sort((a, b) => rank(a) - rank(b))) if (!story.has(n) && !teki.has(n)) out[kataOf(n)].push({ name: n, from: 'hired' });
  return out;
}

