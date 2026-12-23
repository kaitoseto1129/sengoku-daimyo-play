// K516 F62（12/23）：戦の紹介の動画（k1314_load.js・K1323）の固有名詞の英訳をまとめて足す。英語の時だけ i18n.js が読む。
//   ・地名（i18n_en_senki_places.js）・人名と部隊名（names1〜3）・「◯◯の鉄砲／兵…」の ◯◯（bases）の表。
//   ・形の表：「◯◯の鉄砲」「◯◯方　およそ N（…）」「約N・討死」など、数や語を含む字を組み立てる。
import PLACES from './i18n_en_senki_places.js';
import BASES from './i18n_en_senki_bases.js';
import N1 from './i18n_en_senki_names1.js';
import N2 from './i18n_en_senki_names2.js';
import N3 from './i18n_en_senki_names3.js';
import EXTRA from './i18n_en_senki_extra.js';
import MAME from './i18n_en_mame.js';
import STORY_ODA from './i18n_en_story_oda.js';

const B = new Map(BASES);
// 「◯◯の鉄砲」の形（◯◯は bases の表か、ほかの表で英語になる字）
const SUFFIX = [
  ['の鉄砲', 'arquebusiers'], ['の弓', 'archers'], ['の兵', 'troops'], ['の小荷駄', 'baggage train'], ['の城兵', 'garrison'], ['の配下', 'men'],
  ['の舟', 'boats'], ['の船', 'ships'], ['の衆', 'men'], ['の柵', 'palisade'], ['の槍', 'spearmen'], ['の将', 'commander'], ['の大将', 'commander'],
  ['の残兵', 'remnants'], ['の馬廻', 'guards'], ['の先手', 'vanguard'], ['の寄せ手', 'attackers'], ['の砦', 'fort'],
];
// 数のまわりの語（約・およそ・本隊…）
const TOK = [
  ['およそ', 'about'], ['約', 'about'], ['城兵と人々', 'garrison and townsfolk'], ['城兵', 'garrison'], ['砦の内', 'inside the fort'], ['砦の兵', 'fort troops'],
  ['前に出た手', 'advance force'], ['僧と門前の人々', 'monks and townsfolk'], ['門徒と家族', 'followers and families'], ['船', 'ships'], ['殿', 'rear guard'], ['後詰', 'reinforcements'],
  ['本隊', 'main force'], ['本陣', 'headquarters'], ['旗本', 'bodyguards'], ['討死', 'killed'], ['手負い', 'wounded'], ['自害', 'suicide'],
  ['生け捕り', 'captured'], ['寝返る', 'defects'], ['退く', 'retreat'], ['追う', 'pursue'], ['追手', 'pursuers'], ['鶴翼', 'crane-wing formation'], ['魚鱗', 'fish-scale formation'],
  ['陸と舟', 'land and boats'], ['四方を囲む', 'surrounding on four sides'], ['織田は十三段', 'Oda in thirteen lines'], ['徳川・浅井の加勢', 'Tokugawa and Azai reinforcements'],
];
const JAR = /[\u3040-\u30ff\u4e00-\u9fff][^\d\s（）(),·]*/g;
const tokTr = (s, t) => {
  let out = s.trim(); if (!out) return '';
  if (!/\d/.test(out)) { const w = t(out); if (w !== out && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(w)) return w; }   // 数の無い字だけ表で引く（数のある字は下で組む＝再帰しない）
  for (const [j, e] of TOK) out = out.split(j).join(' ' + e + ' ');
  out = out.replace(JAR, (run) => { const w = t(run); return w; });
  return out.replace(/\s+/g, ' ').trim();
};

export default [
  ...PLACES, ...BASES, ...N1, ...N2, ...N3, ...EXTRA, ...MAME, ...STORY_ODA,
  // addEn は形の表を前へ足すので、並びの後ろほど先に当たる：数だけの形（一番ゆるい）→ 両軍の見出し → ◯◯の鉄砲
  // 「約N・討死」「本隊 約N」「旗本 N」など兵の字
  [/^[^\d]*\d[\d,]*.*$/, (m, t) => {
    if (!TOK.some(([j]) => m[0].includes(j))) return undefined;   // 「0点」のような数と単位だけの字は、ほかの表（i18n_screens.js）に任せる
    const out = tokTr(m[0].replace(/・/g, ' · '), t); return /[\u3040-\u30ff\u4e00-\u9fff]/.test(out) ? undefined : out;
  }],
  // 「◯◯方　およそ N（…）」の両軍の見出し
  [/^(.+?)方　(.*)$/, (m, t) => {
    const house = m[1].split('・').map((p) => B.get(p) ?? t(p)).join(' & '); if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(house)) return undefined;
    const rest = m[2].replace(/（([^）]*)）/g, (x, y) => ' (' + tokTr(y, t) + ')');
    const body = tokTr(rest.replace(/\(.*$/, ''), t), tail = (rest.match(/\(.*$/) || [''])[0];
    const out = (house.replace(/ side$/, '') + ' side — ' + body + (tail ? ' ' + tail : '')).replace(/\s+/g, ' ').trim();
    return /[\u3040-\u30ff\u4e00-\u9fff]/.test(out) ? undefined : out;
  }],
  // 「◯◯の鉄砲」など
  [new RegExp('^(.+?)(' + SUFFIX.map(([j]) => j).join('|') + ')$'), (m, t) => {
    const base = B.get(m[1]) ?? t(m[1]); if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(base)) return undefined;
    const e = SUFFIX.find(([j]) => j === m[2])[1];
    return m[2] === 'の配下' || (/^(commander)$/.test(e) && !B.has(m[1])) ? base + '’s ' + e : base + ' ' + e;
  }],
];
