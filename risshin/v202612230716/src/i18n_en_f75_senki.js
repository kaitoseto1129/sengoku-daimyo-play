// K516 F75 12/23：読み込みの戦の動画（k1323_senki_data.js・k1323 の字幕）の日付・人数の行を規則で英語にする（英語の時だけ i18n.js が読む）。
//   日付『永禄4年（1561）9月10日』→『Sep 10, 1561』・人数『織田方　およそ 3,000』→『Oda side — about 3,000』。名・注が表に無い時は undefined を返し、元の字のまま残す。
import { dayEn, monthEn, monthsEn, daysEn, spanEn } from './i18n_en_lunar.js';
const ordn = (n) => { n = +n; return n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'); };
const SIDES = {"一向一揆": "Ikko-ikki", "一揆方": "Ikki side", "一条方": "Ichijo side", "三好・本願寺方": "Miyoshi–Hongan-ji side", "三好方": "Miyoshi side", "上杉・古河公方方": "Uesugi–Koga Kubo side", "上杉方": "Uesugi side", "今川方": "Imagawa side", "今川方（松平勢）": "Imagawa side (Matsudaira)", "伊東方": "Ito side", "伊賀衆": "Iga band", "伊達方": "Date side", "佐竹・宇都宮方": "Satake–Utsunomiya side", "佐竹・蘆名方": "Satake–Ashina side", "佐竹・蘆名連合": "Satake–Ashina alliance", "信勝方": "Nobukatsu side", "信長方": "Nobunaga side", "六角方": "Rokkaku side", "別所・毛利方": "Bessho–Mori side", "前田・上杉方": "Maeda–Uesugi side", "北条・武田方": "Hojo–Takeda side", "北条方": "Hojo side", "北畠方": "Kitabatake side", "千葉・北条方": "Chiba–Hojo side", "吉川方": "Kikkawa side", "大内・毛利方": "Ouchi–Mori side", "大内方": "Ouchi side", "大友方": "Otomo side", "大坂方": "Osaka side", "大崎・最上方": "Osaki–Mogami side", "奥平方": "Okudaira side", "安芸方": "Aki side", "小弓公方方": "Oyumi Kubo side", "尼子再興軍": "Amago restoration army", "尼子方": "Amago side", "岐阜方": "Gifu side", "島津・有馬方": "Shimazu–Arima side", "島津方": "Shimazu side", "徳川・信雄方": "Tokugawa–Nobukatsu side", "徳川・織田信雄方": "Tokugawa–Oda Nobukatsu side", "徳川・織田方": "Tokugawa–Oda side", "徳川方": "Tokugawa side", "恵探方": "Ketan side", "成田方": "Narita side", "承芳方": "Shoho side", "斎藤方": "Saito side", "新発田方": "Shibata (Niigata) side", "日本方": "Japanese side", "明・朝鮮方": "Ming–Korean side", "明智方": "Akechi side", "景勝方": "Kagekatsu side", "景虎方": "Kagetora side", "最上方": "Mogami side", "朝倉方": "Asakura side", "朝鮮方": "Korean side", "木曾・織田方": "Kiso–Oda side", "本山方": "Motoyama side", "本庄方": "Honjo side", "本願寺方": "Hongan-ji side", "東軍": "Eastern Army", "松平方": "Matsudaira side", "松永方": "Matsunaga side", "柴田方": "Shibata side", "根来衆": "Negoro band", "武田・徳川方": "Takeda–Tokugawa side", "武田方": "Takeda side", "毛利・吉川方": "Mori–Kikkawa side", "毛利方": "Mori side", "浅井・朝倉方": "Asai–Asakura side", "浅井方": "Asai side", "滝川方": "Takigawa side", "畠山方": "Hatakeyama side", "相馬方": "Soma side", "真田方": "Sanada side", "石田方": "Ishida side", "秋月方": "Akizuki side", "織田・徳川方": "Oda–Tokugawa side", "織田方": "Oda side", "羽柴の別働隊": "Hashiba’s flanking force", "羽柴方": "Hashiba side", "羽柴（仙石）方": "Hashiba (Sengoku) side", "荒木方": "Araki side", "菱刈・相良方": "Hishikari–Sagara side", "蒲生方": "Gamo side", "蘆名方": "Ashina side", "西軍": "Western Army", "豊臣の水軍": "Toyotomi navy", "豊臣方": "Toyotomi side", "里見方": "Satomi side", "長宗我部方": "Chosokabe side", "長野方": "Nagano side", "陶方": "Sue side", "雑賀衆": "Saiga band", "龍造寺方": "Ryuzoji side"};
const MID = {"上杉": "Uesugi", "仁科盛信": "Nishina Morinobu", "佐竹": "Satake", "別手": "separate force", "前に出た手": "advance force", "勝頼の供": "Katsuyori’s escort", "城兵": "castle garrison", "城兵と人々": "garrison and townspeople", "城兵と町人": "garrison and townspeople", "大和口": "Yamato front", "岡部勢": "Okabe’s men", "殿": "rear guard", "比自山": "Hijiyama", "浅野": "Asano", "滝川の手": "Takigawa’s unit", "真田丸": "Sanada-maru", "砦の兵": "fort troops", "砦の内": "inside the fort", "立て直した": "regrouped", "船": "ships", "門徒と家族": "followers and families", "関東の諸将": "Kanto commanders"};
const REST = {"（付城で三木を囲む）": "(besieging Miki from forts)", "（伊賀全体）": "(all of Iga)", "（信長が自ら出る）": "(Nobunaga takes the field himself)", "（別働隊 12,000）": "(flanking force 12,000)", "（前に出たのは 1,000）": "(1,000 went forward)", "（動いたのは約 35,000）": "(about 35,000 moved)", "（和泉口）": "(Izumi front)", "（城兵 3,000）": "(garrison 3,000)", "（大坂の南）": "(south of Osaka)", "（山手と浜手）": "(hill side and shore side)", "（川並衆）": "(Kawanami band)", "（後詰あり）": "(with relief force)", "（徳川・浅井の加勢）": "(with Tokugawa and Asai aid)", "（本陣 5,000）": "(headquarters 5,000)", "（本隊）": "(main force)", "（松尾山が動く）": "(Matsuoyama moves)", "（疫病）": "(plague)", "（砦を六つ）": "(six forts)", "（箕作城 3,000）": "(Minokuri Castle 3,000)", "（籠城）": "(besieged)", "（織田は十三段）": "(Oda in thirteen ranks)", "（藤堂・井伊）": "(Todo and Ii)", "（追う）": "(pursuing)", "（追手）": "(pursuers)", "（退く）": "(withdrawing)", "（鉄砲 千挺余り・柵）": "(over a thousand guns, palisade)", "（長宗我部・木村）": "(Chosokabe and Kimura)", "（陸と舟）": "(land and boats)", "（魚鱗）": "(fish-scale formation)", "（鶴翼）": "(crane-wing formation)", "（四方を囲む）": "(surrounding on all sides)"};
const MON = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEASON = { 春: 'Spring', 夏: 'Summer', 秋: 'Autumn', 冬: 'Winter' };
function dateEn(r, y) {
  let m;
  if (r === '') return y;
  if ((m = /^(閏)?(\d+)月$/.exec(r))) return m[1] ? `Intercalary ${m[2]}th month, ${y}`.replace(/(\d+)th/, (a, n) => ordn(n)) : monthEn(y, m[2]);
  if ((m = /^(\d+)月(\d+)日$/.exec(r))) return dayEn(y, m[1], m[2]);
  if ((m = /^(\d+)〜(\d+)月$/.exec(r))) return monthsEn(y, m[1], m[2]);
  if ((m = /^(\d+)月(\d+)〜(\d+)日$/.exec(r))) return daysEn(y, m[1], m[2], m[3]);
  if ((m = /^(\d+)月(\d+)日〜(\d+)月(\d+)日$/.exec(r))) return spanEn(y, m[1], m[2], m[3], m[4]);
  if ((m = /^(\d+)月(\d+)日[\u3000 ](午剋|朝)$/.exec(r))) return `${dayEn(y, m[1], m[2])} (${m[3] === '朝' ? 'morning' : 'around noon'})`;
  if ((m = /^(\d+)月(\d+)日[\u3000 ]午後(\d+)時ごろ$/.exec(r))) return `${dayEn(y, m[1], m[2])} (around ${m[3]} pm)`;
  if ((m = /^(春|夏|秋|冬)$/.exec(r))) return `${SEASON[m[1]]} ${y}`;
  if ((m = /^(\d+)月下旬$/.exec(r))) return monthEn(y, m[1], true);
  if ((m = /^(\d+)月（伝え）$/.exec(r))) return `${monthEn(y, m[1])} (as handed down)`;
  if (r === '・もしもの戦') return `${y} (what-if battle)`;
  return undefined;
}
export default [
  [/^(?:(.+?) )?(?:およそ|約) ?([\d,]+)(〜[\d,]+)?(（.*）)?$/, (m) => {
    // 人数だけの行（『およそ 3,000（籠城）』『城兵 およそ 1,000』『殿 およそ 3,000』）
    let head = '';
    if (m[1] !== undefined) { const h = MID[m[1]] ?? SIDES[m[1]]; if (h === undefined) return undefined; head = `${h} `; }
    let tail = '';
    if (m[4]) { tail = REST[m[4]]; if (tail === undefined) return undefined; tail = ` ${tail}`; }
    return `${head}about ${m[2]}${m[3] ? '–' + m[3].slice(1) : ''}${tail}`;
  }],
  [/^城兵 (\d[\d,]*)（後詰 ([\d,]+)）$/, (m) => `Castle garrison ${m[1]} (relief ${m[2]})`],
  [/^(もしも：)?[^\d（）、]+?(?:\d+|元)(?:〜\d+)?年（(\d{4})(?:〜(\d{2,4}))?）(.*)$/, (m) => {
    const y = m[3] ? `${m[2]}–${m[3]}` : m[2];
    const d = dateEn(m[4], y);
    return d === undefined ? undefined : `${m[1] ? 'What if: ' : ''}${d}`;
  }],
  [/^(.+?)[\u3000 ]+(?:(.+?) )?(?:およそ|約) ?([\d,]+)(〜[\d,]+)?(（.*）)?$/, (m) => {
    const s = SIDES[m[1]]; if (s === undefined) return undefined;
    let mid = '';
    if (m[2] !== undefined) { mid = MID[m[2]]; if (mid === undefined) return undefined; mid = ` ${mid}`; }
    let tail = '';
    if (m[5]) { tail = REST[m[5]]; if (tail === undefined) return undefined; tail = ` ${tail}`; }
    return `${s}${mid} — about ${m[3]}${m[4] ? '–' + m[4].slice(1) : ''}${tail}`;
  }],
];
