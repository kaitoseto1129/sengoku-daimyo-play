// おかしい所 根3（okashii_1000_1208 の 137・140・166・177・178・202〜205 ほか・12/09 クラウドす）：
//   兵・組頭・使番・武将の「決まり文句」（どの戦でも使い回す型の台詞）が、一戦に何度も（多い物は二十五回）出て、
//   使い回しが分かり、時と関係なく聞こえた。決まり文句は一戦に一度まで（同じ言葉は二度言わない）。
//   戦ごとの筋の台詞（段の台詞・任務の言葉）は型に入っていないので、今まで通り。
//   ?k_ne3=0 で前の通り（何度でも言う）。
import { COMMON_LINES, GENERAL_LINES, FACTION_LINES, BATTLE_LINES } from './lines_data.js';

const QS = typeof location === 'undefined' ? '' : location.search || '';
export const NE3_ON = !/[?&]k_ne3=0(&|$)/.test(QS);

const STOCK = new Set();
// 型に入っていない、部品の中に直に書いた決まり文句
const EXTRA = [
  '撃たれた！　どこからだ！', '矢だ！　頭を下げろ！', '矢じゃ！',
  'わしが組をまとめる！　続けい！', '組頭として組をまとめまする。皆、わしに続け',
  '傷は浅いぞ、気を確かに！',
  // おかしい所 513・514 設楽原（12/10 クラウドわ）：逆寄せの波ごとの「次の新手が来るぞ」（k780_jikan.js・全戦共通）が五回、
  //   口ごとの「鉄砲が薄うなったぞ」（shitaragahara/teppo_wall.js）が何度も出た→一戦に一度
  '次の新手が来るぞ。息を整えよ', '鉄砲衆が討たれた。この口の鉄砲が薄うなったぞ！',
  // おかしい所 140・206・368・404・440・441（12/16 Kaito）：組頭の「伏せろ！」「笠を傾けよ」（missile.js）が三度、
  //   武将の手傷の退き（battle.js onGeneralBack）が「手傷じゃ」「ちと退く」と何度も出た→一戦に一度
  '伏せろ！', '笠を傾けよ、身を低く！', '盾を上げろ！',
  '手傷じゃ。者ども、ここを支えよ！', 'ちと退く。旗本、続け！', '息を入れてすぐ戻る。列を崩すな！',
];
function inner(s) { const m = /「([^」]+)」\s*$/.exec(s); return m ? m[1] : null; }
function add(s) {
  if (typeof s !== 'string' || !s || s.includes('{')) return;   // 名を差し込む型（{boss} など）は外す
  STOCK.add(s.trim());
  const i = inner(s); if (i) STOCK.add(i.trim());
}
function walk(o, d = 0) {
  if (!o || d > 6) return;
  if (Array.isArray(o)) { for (const v of o) typeof v === 'string' ? add(v) : walk(v, d + 1); return; }
  if (typeof o === 'object' && !(o instanceof RegExp)) for (const k in o) walk(o[k], d + 1);
}
/** 型の声の束を足す（battle.js の VOICE など、外へ出していない束） */
export function addStock(o) { walk(o); }
walk(COMMON_LINES); walk(GENERAL_LINES); walk(FACTION_LINES); walk(BATTLE_LINES); walk(EXTRA);

// 決まり文句なら、その言葉の鍵（無ければ null）。「〇〇「…」」・「名！　…」の形も中を見る
export function stockKey(text) {
  if (typeof text !== 'string') return null;
  let t = text.trim();
  if (STOCK.has(t)) return t;
  const i = inner(t); if (i && STOCK.has(i.trim())) return i.trim();
  if (i) t = i.trim();
  const s = t.replace(/^[^！、。「」\s]{1,8}！\s*/, '');
  return s !== t && STOCK.has(s) ? s : null;
}

/** この戦で、この決まり文句をもう言ったか（言っていなければ印を付けて false）。決まり文句でなければいつも false */
export function stockSpent(rt, text) {
  if (!NE3_ON || !rt) return false;
  const k = stockKey(text);
  if (!k) return false;
  const m = rt._stockSaid || (rt._stockSaid = new Map());
  const n = m.get(k) || 0;
  m.set(k, n + 1);
  if (n >= 1) { rt._stockCut = (rt._stockCut || 0) + 1; return true; }
  return false;
}
