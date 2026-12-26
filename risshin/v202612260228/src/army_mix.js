// 軍勢の兵の割合（K291：docs/books/sengoku_no_guntai.md・ekaki_zouhyou.md）。遠くの軽い大軍も同じ表で並ぶ。
//   槍35・鉄砲4・弓6・旗差など8・徒歩侍22・騎馬4・組頭1・小者陣夫20（%）。侍側27・雑兵側73、人数は増やさない。
//   小者・陣夫・荷駄は隊の後ろ（荷駄の列・本陣の裏）に置き、前線には出さない。荷を担いで行き来する（突っ立たせない）
export const MIX = { spear: 0.35, gun: 0.04, bow: 0.06, banner: 0.08, samurai: 0.22, cavalry: 0.04, chief: 0.01, porter: 0.20 };
// 通常の鉄砲は数％。普及前はさらに少なく、鉄砲を集めた戦だけ下の表で増やす。
// 史実で特別な戦は差を一行で残す。
const YEAR = {
  inou: 1556, okehazama: 1560, moribe: 1561, sunomata: 1566, inabayama: 1567, mitsukuri: 1568, okawachi: 1569,
  kanegasaki: 1570, anegawa: 1570, nodafukushima: 1570, shiga: 1570, hieizan: 1571, mikatagahara: 1572,
  tonezaka: 1573, odani: 1573, nagashima: 1574,
};
const SPECIAL = {
  nodafukushima: { gun: 0.24 },   // 本願寺・雑賀の鉄砲衆が加わる（鉄砲が多い）
  saika: { gun: 0.26 },           // 雑賀衆は鉄砲が多い
  kizugawa: { gun: 0.2 },         // 毛利水軍・本願寺は鉄砲と焙烙
  shitaragahara: { gun: 0.18 },   // 織田・徳川は鉄砲を集めた（武田の騎馬が目立つのは隊の kind 'cavalry'・寄せの横隊のまま）
  tano: { gun: 0.15 },
};
// ?c1=0 で直す前（弓三％・鉄砲の減りは槍へ・小さな組は丸めで0人）
export const C1_OFF = typeof location !== 'undefined' && /[?&]c1=0/.test(location.search || '');
// ?k1225yumi=0 で直す前（鉄砲の多い戦で弓の割合が負のまま）
export const YUMI_OFF = typeof location !== 'undefined' && /[?&]k1225yumi=0/.test(location.search || '');
// 戦の鍵（def.battleKey）から、その戦の割合を返す。年の分からない戦（長篠以降）は表どおり
export function mixFor(key) {
  const y = YEAR[key];
  const gun = SPECIAL[key]?.gun ?? (y == null ? MIX.gun : y < 1560 ? 0.01 : y < 1566 ? 0.02 : y < 1570 ? 0.03 : MIX.gun);
  // youken C1（kaito 12/03「飛び道具が少ない」・docs/missile_spec_1109.md）：弓は三→六％。鉄砲の普及前に減らした鉄砲の分は弓へ（槍は替えない）
  if (C1_OFF) return { ...MIX, gun, bow: 0.03, spear: 0.41 + (MIX.gun - gun) };
  const bow = MIX.bow + (MIX.gun - gun);
  if (bow >= 0 || YUMI_OFF) return { ...MIX, gun, bow };
  // K1472（12/25）：鉄砲が弓の分まで越える戦（雑賀・野田福島・木津川・設楽原・田野）は弓を 0 にし、越えた分は槍から引く（合計は 100% のまま）。
  //   並べ方は槍を「残り」で数えるので画は変わらない。侍・小者・旗の割合は人数に使うので引かない
  return { ...MIX, gun, bow: 0, spear: MIX.spear + bow };
}
// 兵の種類の番号（aInfo.y）：0 槍　1 鉄砲　2 弓　3 侍　4 旗持ち　5 騎馬　6 床几の大将　7 小者・陣夫（荷を担ぐ）
export const K_PORTER = 7;
