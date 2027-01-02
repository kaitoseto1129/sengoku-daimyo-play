// 身分と出世の言葉の一か所（K1977・kaito 12/30「③人物・身分・出世」）。元の調べ：docs/specs/mibun_shusse_shiryou_1230.md
// ?mibun=1 の時だけ効く（既定は切）。保存の G.rank の番号・RANKS の数は触らず、画面の言葉だけを変える。
// 史実の段：小者・中間 → 足軽 → 組頭（小頭）→ 侍に取り立て（士分・知行）→ 足軽大将（物頭）→ 侍大将 → 武将
import { isEn } from './i18n.js';
export const MIBUN_ON = (() => { try { return typeof location !== 'undefined' && /[?&]mibun=1(&|$)/.test(location.search); } catch (e) { return false; } })();

// 出世の段の共通の表（番号は RANKS の G.rank と同じ）。
//   name：身分の名　samurai：士分か（知行・名字・馬）　dono：「殿」と呼ばれるか
//   line：取り立ての一言（c＝呼び名）　up：次の段へ上がる条件（rankup の「これから：」）
//   出所は調べの紙の 1・2・4・8 章（小者→足軽→組頭→侍→物頭→侍大将。足軽は扶持・侍から知行。足軽は名だけ・侍大将から殿）
export const MIBUN_STEPS = [
  { name: '雑兵', samurai: false, dono: false, line: null, up: '首を取り、生きて戻る。足軽を目指す。' },
  { name: '足軽', samurai: false, dono: false, line: (c) => `${c}、よう生き残った。今日から足軽じゃ。五人を預ける`, up: '首を取り、組を守り抜く。組頭を目指す。' },
  { name: '組頭', samurai: false, dono: false, line: (c) => `${c}、組頭に取り立てる。十五人を死なせるな`, up: '組の手柄を重ねる。侍に取り立てられるのを目指す。' },
  { name: '足軽大将', samurai: true, dono: false, line: (c) => `${c}、今日より侍に取り立てる。足軽の組を率いよ`, up: '一番槍と首で感状を集める。侍大将を目指す。' },
  { name: '侍大将', samurai: true, dono: true, line: (c) => `${c}、侍大将を申し付ける。一手を任せる`, up: '備の先手を務める。軍議に加わる武将を目指す。' },
];
const step = (rank) => MIBUN_STEPS[rank] || null;

// 位の番号ごとの呼び名。足軽の間は名だけ、侍大将から「殿」
export function callName(G, rank) {
  const n = (G && G.name) || '';
  return (step(rank)?.dono ?? rank >= 4) ? `${n}殿` : n;
}

// 主君の決まり文句（その戦の台詞が無い時）
export function promoLine(G, rankAfter, rankName) {
  const c = callName(G, rankAfter);
  if (rankName === '武将') return `${c}、一手の備を任せる。軍議にも加われ`;
  const f = step(rankAfter)?.line;
  return f ? f(c) : null;
}

// 次の段へ上がる条件（旗が切なら null で、前の言葉のまま）
export function nextAim(rank) { return MIBUN_ON ? step(rank)?.up || null : null; }

// 出世の札の位の名：十五人の組の足軽（番号 2）は組頭。旗が切なら渡された名のまま（undefined も同じ）
export function rankDisp(name, rank) {
  if (!MIBUN_ON || rank !== 2 || (name != null && name !== '足軽')) return name;
  return MIBUN_STEPS[2].name;
}

// 知行の行：侍（番号 3）より下は土地でなく扶持（もらう米）。数は変えない
export function kokuRow(rank) {
  return (step(rank)?.samurai ?? rank >= 3)
    ? { label: '知行（預かる土地）', note: '預かる土地を育てる' }
    : { label: '扶持（もらう米）', note: '侍になると土地を預かる' };
}

// 信長の呼び方（調べの紙 10 章の 8・17 章）：天正（1573）より前の戦では、家臣の口の「上様」を「殿様」に。
//   決まりは talk_scene.js の 11/7 の時代考証（「天正より前は殿様、天正からは上様」）と同じ。
//   推した手本と出所：天正四年（1576）四月の里村紹巴の書状に信長を「上様」と呼ぶ例があり、天正三年十一月に右近衛大将（東京大学史料編纂所の紀要・大阪大学の「上様」号の論文。12/31 の検索の要約）。
//   初めの年は 1573〜1576 の間で裏が取れていないので、置き場の決まり（天正から）に合わせた。英語の画面は訳の表が日本語の字で引くので変えない
export function uesamaFix(text, year = globalThis.__battleYear) {
  if (!MIBUN_ON || typeof text !== 'string' || !text.includes('上様') || isEn()) return text;
  if (!year || year >= 1573) return text;
  return text.split('上様').join('殿様');
}

// 知行の数え（調べの紙 10 章の 4・17 章）：太閤検地（天正十年 1582 の山城から）より前の戦では、侍の知行を「貫」で数える（扶持は米なので石のまま）。
//   数は遊びの数のまま（石と貫の換える率は地と時で違い、確かな一つの率の出所が無い：下村信博「尾張国における貫高から石高への移行」名古屋市博物館研究紀要 35・湯本軍一 1977 法政史学）。
//   推した手本：同じ頃の知行の書き物は「〇〇貫文の地」と書く（貫高制。上の二つの論文）。単位だけを当時の数えにした
export function kokuUnit(rank, year = globalThis.__battleYear) {
  if (!MIBUN_ON) return '石';
  return (step(rank)?.samurai ?? rank >= 3) && year && year < 1582 ? '貫' : '石';
}
