// もしも編（K664・K671・docs/chapter_if.md の頭が正）の戦の並び。作った戦だけを並べる（まだ作っていない戦を入れると読み込みで落ちる）。
// 戦の def は prototype/src/b_if<番号>_<名>.js。ここは並びと名前だけ。題の画面（SCENARIO_PICK）へは、落ち0の通しと実機の動画が揃ってから出す（K576）。
// 作る順（K664）：①長篠 → ⑬関ヶ原 → ⑥本能寺 → 残り。
import { isEn, addEn } from './i18n.js';
// K516：読み込みの札（戦のファイルより先に出る）の名と場所の英訳
if (isEn()) addEn([['本能寺、信長の脱出', 'Honno-ji: Nobunaga Escapes'], ['山城国 京 本能寺（もしも）', 'Honno-ji, Kyoto (What if)'], ['金ヶ崎、塞がれた退き口', 'Kanegasaki: The Closed Road'], ['越前国 金ヶ崎（もしも）', 'Kanegasaki, Echizen (What if)'], ['長篠、家康の裏切り', 'Nagashino: Ieyasu Betrays'], ['三河国 設楽原（もしも）', 'Shitaragahara, Mikawa (What if)'], ['設楽原（もしも）', 'Shitaragahara (What if)'], ['もしも編', 'What-If Campaign'], ['関ヶ原、寝返らぬ秀秋', 'Sekigahara: Hideaki Stays Loyal'], ['美濃国 関ヶ原（もしも）', 'Sekigahara, Mino (What if)'], ['信玄、上洛', 'Shingen Marches on Kyoto'], ['美濃国 木曽川・岐阜（もしも）', 'Kiso River & Gifu, Mino (What if)'], ['謙信、上洛', 'Kenshin Marches on Kyoto'], ['加賀国 手取川（もしも）', 'Tedori River, Kaga (What if)'], ['備中高松、信長親征', 'Bitchu-Takamatsu: Nobunaga Takes the Field'], ['備中国 高松（もしも）', 'Takamatsu, Bitchu (What if)'], ['川中島、啄木鳥の成功', 'Kawanakajima: The Woodpecker Succeeds'], ['信濃国 八幡原（もしも）', 'Hachimanbara, Shinano (What if)'], ['小田原、政宗の参陣', 'Odawara: Masamune Joins the Hojo'], ['相模国 小田原（もしも）', 'Odawara, Sagami (What if)'], ['関ヶ原、立花宗茂の到着', 'Sekigahara: Tachibana Muneshige Arrives'], ['大坂夏の陣、秀頼の出馬', 'Osaka Summer Campaign: Hideyori Rides Out'], ['摂津国 天王寺（もしも）', 'Tennoji, Settsu (What if)'], ['山崎、明智に味方が集まる', 'Yamazaki: Allies Rally to Akechi'], ['山城国 山崎（もしも）', 'Yamazaki, Yamashiro (What if)'], ['小牧、和睦なき決戦', 'Komaki: No Peace, Final Battle'], ['桶狭間、義元の生還', 'Okehazama: Yoshimoto Survives'], ['尾張国 清洲（もしも）', 'Kiyosu, Owari (What if)'], ['尾張国 桶狭間（もしも）', 'Okehazama, Owari (What if)'], ['尾張国 小牧山（もしも）', 'Mount Komaki, Owari (What if)']]);
export const IF_LINE = [
  { id: 'if01_nagashino', town: '岐阜城下', name: '長篠、家康の裏切り', year: 1575, file: './b_if01_nagashino.js', place: '三河国 設楽原（もしも）' },
  { id: 'if02_shingen', town: '岐阜城下', name: '信玄、上洛', year: 1573, file: './b_if02_shingen.js', place: '美濃国 木曽川・岐阜（もしも）' },
  { id: 'if03_kanegasaki', town: '岐阜城下', name: '金ヶ崎、塞がれた退き口', year: 1570, file: './b_if03_kanegasaki.js', place: '越前国 金ヶ崎（もしも）' },   // 12/08 クラウドす（K781 もしも編の未作の戦）
  { id: 'if04_okehazama', town: '清洲城下', name: '桶狭間、義元の生還', year: 1560, file: './b_if04_okehazama.js', place: '尾張国 桶狭間（もしも）' },   // 12/08 クラウドせ（K781 もしも編の未作の戦）
  { id: 'if06_honnoji', town: '岐阜城下', name: '本能寺、信長の脱出', year: 1582, file: './b_if06_honnoji.js', place: '山城国 京 本能寺（もしも）' },   // 12/08 クラウドし（K781 もしも編の未作の戦）
  { id: 'if05_kenshin', town: '岐阜城下', name: '謙信、上洛', year: 1578, file: './b_if05_kenshin.js', place: '加賀国 手取川（もしも）' },
  { id: 'if07_takamatsu', town: '岐阜城下', name: '備中高松、信長親征', year: 1582, file: './b_if07_takamatsu.js', place: '備中国 高松（もしも）' },
  { id: 'if08_kawanakajima', town: '甲府', name: '川中島、啄木鳥の成功', year: 1561, file: './b_if08_kawanakajima.js', place: '信濃国 八幡原（もしも）' },
  { id: 'if09_yamazaki', town: '大坂', name: '山崎、明智に味方が集まる', year: 1582, file: './b_if09_yamazaki.js', place: '山城国 山崎（もしも）' },   // 12/08 クラウドす（K781 もしも編の未作の戦）
  { id: 'if10_shizugatake', town: '大坂', name: '賤ヶ岳、退かない利家', year: 1583, file: './b_if10_shizugatake.js', place: '近江国 賤ヶ岳（もしも）' },   // 12/08 クラウドす（K781 もしも編の未作の戦）
  { id: 'if11_komaki', town: '江戸城下', name: '小牧、和睦なき決戦', year: 1584, file: './b_if11_komaki.js', place: '尾張国 小牧山（もしも）' },
  { id: 'if12_odawara', town: '大坂', name: '小田原、政宗の参陣', year: 1590, file: './b_if12_odawara.js', place: '相模国 小田原（もしも）' },
  { id: 'if13_sekigahara', town: '江戸城下', name: '関ヶ原、寝返らぬ秀秋', year: 1600, file: './b_if13_sekigahara.js', place: '美濃国 関ヶ原（もしも）' },
  { id: 'if14_sekigahara', town: '大坂', name: '関ヶ原、立花宗茂の到着', year: 1600, file: './b_if14_sekigahara.js', place: '美濃国 関ヶ原（もしも）' },
  { id: 'if15_osaka', town: '大坂', name: '大坂夏の陣、秀頼の出馬', year: 1615, file: './b_if15_osaka.js', place: '摂津国 天王寺（もしも）' },
];
