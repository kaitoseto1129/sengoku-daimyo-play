// K516 英語：天下の地図（japan.js・japan3d.js・naisei.js）に出る名前のうち訳の無かった物（12/04 クラウド F06）。
//   武将（generals_data.js の BUSHO のうち 114 人）・名もなき家臣（SEI×MEI の組み合わせ）・城・国・家・当主。読みは generals_data.js の読みと通称の読みから。
//   英語の時だけ i18n_menus.js が読む。日本語の画面は変えない。
const BUSHO = { 三好長治: 'Miyoshi Nagaharu', 正木時忠: 'Masaki Tokitada', 河野通宣: 'Kono Michinobu', 宇都宮広綱: 'Utsunomiya Hirotsuna', 宗義調: 'So Yoshishige', 大崎義直: 'Osaki Yoshinao', 長続連: 'Cho Tsugutsura',
  土持親成: 'Tsuchimochi Chikashige', 山名祐豊: 'Yamana Suketoyo', 北条氏照: 'Hojo Ujiteru', 三好康長: 'Miyoshi Yasunaga', 立花道雪: 'Tachibana Dosetsu', 鈴木孫一: 'Suzuki Magoichi', 松永久通: 'Matsunaga Hisamichi',
  前田利久: 'Maeda Toshihisa', 中川重政: 'Nakagawa Shigemasa', 福富秀勝: 'Fukuzumi Hidekatsu', 水野信元: 'Mizuno Nobumoto', 毛利長秀: 'Mori Nagahide', 横田康景: 'Yokota Yasukage', 今福虎孝: 'Imafuku Toratake',
  武田信実: 'Takeda Nobuzane', 小宮山昌友: 'Komiyama Masatomo', 新発田長敦: 'Shibata Nagaatsu', 石巻家貞: 'Ishimaki Iesada', 内藤綱秀: 'Naito Tsunahide', 大藤秀信: 'Ofuji Hidenobu', 垪和氏続: 'Haga Ujitsugu',
  篠原自遁: 'Shinohara Jiton', 井上就在: 'Inoue Nariari', 益田藤兼: 'Masuda Fujikane', 平賀広相: 'Hiraga Hirosuke', 三吉隆亮: 'Miyoshi Takasuke', 香川光景: 'Kagawa Mitsukage', 児玉就英: 'Kodama Narihide',
  朽網鑑康: 'Kutami Akiyasu', 志賀親守: 'Shiga Chikamori', 田北鑑重: 'Takita Akishige', 種子島時堯: 'Tanegashima Tokitaka', 成松信勝: 'Narimatsu Nobukatsu', 百武賢兼: 'Hyakutake Tomokane', 木下昌直: 'Kinoshita Masanao',
  納富信景: 'Nodomi Nobukage', 龍造寺長信: 'Ryuzoji Naganobu', 江里口信常: 'Eriguchi Nobutsune', 鍋島信房: 'Nabeshima Nobufusa', 桑名親光: 'Kuwana Chikamitsu', 江村親家: 'Emura Chikaie', 金上盛備: 'Kanagami Moriharu',
  富田隆実: 'Tomita Takazane', 佐瀬種常: 'Sase Tanetsune', 松本氏輔: 'Matsumoto Ujisuke', 針生盛幸: 'Haryu Moriyuki', 新国貞通: 'Niikuni Sadamichi', 北信愛: 'Kita Nobuchika', 桜庭直綱: 'Sakuraba Naotsuna',
  八戸政栄: 'Hachinohe Masayoshi', 東政勝: 'Higashi Masakatsu', 加藤信景: 'Kato Nobukage', 正木頼忠: 'Masaki Yoritada', 和田昭為: 'Wada Akitame', 小野崎義昌: 'Onozaki Yoshimasa', 車斯忠: 'Kuruma Tsunatada',
  真壁氏幹: 'Makabe Ujimoto', 東義久: 'Satake (Higashi) Yoshihisa', 松井忠次: 'Matsui Tadatsugu', 松平信一: 'Matsudaira Nobukazu', 奥平貞能: 'Okudaira Sadayoshi', 内藤家長: 'Naito Ienaga', 植村家存: 'Uemura Iemasa',
  七里頼周: 'Shichiri Yorichika', 下間頼照: 'Shimotsuma Raisho', 杉浦玄任: 'Sugiura Gennin', 下間仲之: 'Shimotsuma Nakayuki', 土橋守重: 'Tsuchihashi Morishige', 太田宗正: 'Ota Munemasa', 村上吉充: 'Murakami Yoshimitsu',
  平岡房実: 'Hiraoka Fusazane', 壬生綱雄: 'Mibu Tsunatake', 藤林長門守: 'Fujibayashi Nagato-no-kami', 北畠具房: 'Kitabatake Tomofusa', 氏家直元: 'Ujiie Naomoto', 三好義継: 'Miyoshi Yoshitsugu', 篠原長房: 'Shinohara Nagafusa',
  堀江景忠: 'Horie Kagetada', 香西長信: 'Kozai Naganobu', 吉岡長増: 'Yoshioka Nagamasu', 中野宗時: 'Nakano Munetoki', 石川高信: 'Ishikawa Takanobu', 寺島職定: 'Terashima Motosada', 小島職鎮: 'Kojima Motoshige',
  芳賀高定: 'Haga Takasada', 織田秀信: 'Oda Hidenobu', 前田利長: 'Maeda Toshinaga', 立花宗茂: 'Tachibana Muneshige', 黒田如水: 'Kuroda Josui', 鍋島勝茂: 'Nabeshima Katsushige', 真田幸村: 'Sanada Yukimura',
  楯岡満茂: 'Tateoka Mitsushige', 本多忠朝: 'Honda Tadatomo', 相良頼房: 'Sagara Yorifusa', 天童頼澄: 'Tendo Yorizumi', 龍造寺政家: 'Ryuzoji Masaie', 最上義俊: 'Mogami Yoshitoshi', 山内忠義: 'Yamauchi Tadayoshi',
  池田忠雄: 'Ikeda Tadakatsu', 榊原康勝: 'Sakakibara Yasukatsu', 各務元正: 'Kagami Motomasa', 栗山善助: 'Kuriyama Zensuke', 谷衛好: 'Tani Moriyoshi', 藤掛永勝: 'Fujikake Nagakatsu', 団忠正: 'Dan Tadamasa',
  森坊丸: 'Mori Bomaru', 森力丸: 'Mori Rikimaru',
  // 当主（筋書きの家の表だけに出る名）
  二本松信種: 'Nihonmatsu Nobutane', 標葉元綱: 'Shineha Mototsuna', 阿蘇秀行: 'Aso Hideyuki', 赤松安芸守: 'Akamatsu Aki-no-kami', 大村泰成: 'Omura Yasunari', 赤井忠次: 'Akai Tadatsugu', 延永頼春: 'Nobunaga Yoriharu',
  太田垣尚秀: 'Otagaki Naohide', 粟屋直家: 'Awaya Naoie', 留守時直: 'Rusu Tokinao', 標葉尚秀: 'Shineha Naohide', 小野寺義房: 'Onodera Yoshifusa', 内ヶ島経久: 'Uchigashima Tsunehisa', 赤松忠興: 'Akamatsu Tadaoki',
  小寺内膳: 'Kodera Naizen', 伊東信種: 'Ito Nobutane' };
const SEI = { 井上: 'Inoue', 石川: 'Ishikawa', 大野: 'Ono', 岡部: 'Okabe', 小川: 'Ogawa', 加藤: 'Kato', 川村: 'Kawamura', 木村: 'Kimura', 小島: 'Kojima', 近藤: 'Kondo', 斎藤: 'Saito', 坂本: 'Sakamoto', 佐野: 'Sano', 島田: 'Shimada',
  杉山: 'Sugiyama', 関口: 'Sekiguchi', 高木: 'Takagi', 竹内: 'Takeuchi', 田中: 'Tanaka', 土屋: 'Tsuchiya', 内藤: 'Naito', 中村: 'Nakamura', 西村: 'Nishimura', 野村: 'Nomura', 長谷川: 'Hasegawa', 原田: 'Harada', 平野: 'Hirano',
  福田: 'Fukuda', 藤田: 'Fujita', 堀内: 'Horiuchi', 松本: 'Matsumoto', 三浦: 'Miura', 宮本: 'Miyamoto', 村上: 'Murakami', 森田: 'Morita', 山口: 'Yamaguchi', 山本: 'Yamamoto', 吉田: 'Yoshida', 渡辺: 'Watanabe', 安藤: 'Ando',
  飯田: 'Iida', 今井: 'Imai', 岩田: 'Iwata', 上田: 'Ueda', 遠藤: 'Endo', 大塚: 'Otsuka', 奥村: 'Okumura', 金子: 'Kaneko', 河野: 'Kono', 久保: 'Kubo', 小山: 'Koyama', 酒井: 'Sakai', 桜井: 'Sakurai', 清水: 'Shimizu', 須藤: 'Sudo',
  高野: 'Takano', 千葉: 'Chiba', 堤: 'Tsutsumi', 富田: 'Tomita', 中島: 'Nakajima', 永井: 'Nagai', 服部: 'Hattori', 林: 'Hayashi', 樋口: 'Higuchi', 布施: 'Fuse', 前田: 'Maeda', 増田: 'Masuda', 丸山: 'Maruyama', 水野: 'Mizuno',
  望月: 'Mochizuki', 矢野: 'Yano', 横山: 'Yokoyama' };
const MEI = { 左衛門: 'Saemon', 右衛門: 'Uemon', 兵衛: 'Hyoe', 左近: 'Sakon', 右近: 'Ukon', 内蔵助: 'Kuranosuke', 主水: 'Mondo', 采女: 'Uneme', 与一: 'Yoichi', 与三郎: 'Yosaburo', 甚五郎: 'Jingoro', 源太郎: 'Gentaro', 新六郎: 'Shinrokuro',
  弥次郎: 'Yajiro', 孫四郎: 'Magoshiro', 彦七郎: 'Hikoshichiro', 喜兵衛: 'Kihei', 半左衛門: 'Hanzaemon', 勘解由: 'Kageyu', 主膳: 'Shuzen', 大膳: 'Daizen', 刑部: 'Gyobu', 式部: 'Shikibu', 監物: 'Kenmotsu', 図書: 'Zusho', 帯刀: 'Tatewaki',
  隼人: 'Hayato', 将監: 'Shogen', 蔵人: 'Kurodo', 権六: 'Gonroku', 又八郎: 'Matahachiro', 助之丞: 'Sukenojo', 市之丞: 'Ichinojo', 伝右衛門: 'Den\'emon', 太郎左衛門: 'Tarozaemon', 次郎兵衛: 'Jirobei', 三郎兵衛: 'Saburobei',
  忠右衛門: 'Chuemon', 新左衛門: 'Shinzaemon', 清兵衛: 'Seibei' };
const CASTLE = { 犬山城: 'Inuyama Castle', 浜松城: 'Hamamatsu Castle', 海津城: 'Kaizu Castle', 栃尾城: 'Tochio Castle', 坂戸城: 'Sakado Castle', 江戸城: 'Edo Castle', 川越城: 'Kawagoe Castle', 韮山城: 'Nirayama Castle',
  一乗谷城: 'Ichijodani Castle', 高槻城: 'Takatsuki Castle', 岸和田城: 'Kishiwada Castle', 二条御所: 'Nijo Palace', 桜尾城: 'Sakurao Castle', 高嶺城: 'Konomine Castle', 府内館: 'Funai Residence', 立花山城: 'Tachibanayama Castle',
  馬ヶ岳城: 'Umagatake Castle', 加治木城: 'Kajiki Castle', 村中城: 'Muranaka Castle', 岡豊城: 'Oko Castle', 米沢城: 'Yonezawa Castle', 桑折西山城: 'Kori-Nishiyama Castle', 山形城: 'Yamagata Castle', 黒川城: 'Kurokawa Castle',
  三戸城: 'Sannohe Castle', 九戸城: 'Kunohe Castle', 久留里城: 'Kururi Castle', 小田城: 'Oda Castle (Hitachi)', 尾山御坊: 'Oyama Gobo', 湯築城: 'Yuzuki Castle', 宇都宮城: 'Utsunomiya Castle', 帰雲城: 'Kaerikumo Castle',
  建部山城: 'Takebeyama Castle', 此隅山城: 'Konosumiyama Castle', 羽衣石城: 'Ueshi Castle', 津和野城: 'Tsuwano Castle', 天神山城: 'Tenjinyama Castle', 神辺城: 'Kannabe Castle', 隈本城: 'Kumamoto Castle (old)', 佐土原城: 'Sadowara Castle',
  柳川城: 'Yanagawa Castle', 金石城: 'Kaneishi Castle', 高水寺城: 'Kosuiji Castle', 湊城: 'Minato Castle', 小峰城: 'Komine Castle', 徳山館: 'Tokuyama Residence', 浪岡城: 'Namioka Castle', 名生城: 'Myo Castle', 涌谷城: 'Wakuya Castle',
  二本松城: 'Nihonmatsu Castle', 大館城: 'Odate Castle', 檜山城: 'Hiyama Castle', 皆川城: 'Minagawa Castle', 厩橋城: 'Umayabashi Castle', 沼田城: 'Numata Castle', 佐倉城: 'Sakura Castle', 大多喜城: 'Otaki Castle', 西尾城: 'Nishio Castle',
  魚津城: 'Uozu Castle', 守山城: 'Moriyama Castle', 穴水城: 'Anamizu Castle', 河原田城: 'Kawarada Castle', 伊丹城: 'Itami Castle', 亀山城: 'Kameyama Castle', 霧山城: 'Kiriyama Castle', 山吹城: 'Yamabuki Castle', 勝山城: 'Katsuyama Castle',
  能島城: 'Noshima Castle', 中村城: 'Nakamura Castle', 蓮池城: 'Hasuike Castle', 八代城: 'Yatsushiro Castle', 飫肥城: 'Obi Castle', 串木野城: 'Kushikino Castle', 田名部館: 'Tanabu Residence', 大槌城: 'Otsuchi Castle',
  滝山城: 'Takiyama Castle', 飯田城: 'Iida Castle', 放生津城: 'Hojozu Castle', 姫路城: 'Himeji Castle', 成羽城: 'Nariwa Castle', 大除城: 'Oyoke Castle', 日野江城: 'Hinoe Castle', 須古城: 'Suko Castle', 敦賀城: 'Tsuruga Castle',
  鳥越城: 'Torigoe Castle', 星崎城: 'Hoshizaki Castle', 吉田城: 'Yoshida Castle', 甲府城: 'Kofu Castle', 上田城: 'Ueda Castle', 大垣城: 'Ogaki Castle', 安土城: 'Azuchi Castle', 北庄城: 'Kitanosho Castle', 会津若松城: 'Aizu-Wakamatsu Castle',
  大坂城: 'Osaka Castle', 熊本城: 'Kumamoto Castle', 岩出山城: 'Iwadeyama Castle', 上山城: 'Kaminoyama Castle', 大聖寺城: 'Daishoji Castle', 丹波八木城: 'Tamba-Yagi Castle', 小倉城: 'Kokura Castle', 平戸城: 'Hirado Castle',
  塩田城: 'Shioda Castle', 宇土城: 'Uto Castle', 仙台城: 'Sendai Castle', 横手城: 'Yokote Castle', 六郷城: 'Rokugo Castle', 躑躅ヶ崎館: 'Tsutsujigasaki Residence' };
const PROV = { 松前: 'Matsumae', 陸奥: 'Mutsu', 陸中: 'Rikuchu', 陸前: 'Rikuzen', 岩代: 'Iwashiro', 磐城: 'Iwaki', 羽後: 'Ugo', 羽前: 'Uzen', 常陸: 'Hitachi', 下野: 'Shimotsuke', 下総: 'Shimosa', 上総: 'Kazusa', 安房: 'Awa (Boso)', 武蔵: 'Musashi',
  相模: 'Sagami', 伊豆: 'Izu', 甲斐: 'Kai', 信濃: 'Shinano', 遠江: 'Totomi', 飛騨: 'Hida', 越中: 'Etchu', 能登: 'Noto', 加賀: 'Kaga', 越後: 'Echigo', 佐渡: 'Sado', 若狭: 'Wakasa', 丹波: 'Tamba', 丹後: 'Tango', 和泉: 'Izumi', 大和: 'Yamato',
  伊勢: 'Ise', 志摩: 'Shima', 紀伊: 'Kii', 但馬: 'Tajima', 播磨: 'Harima', 因幡: 'Inaba', 伯耆: 'Hoki', 美作: 'Mimasaka', 備前: 'Bizen', 備中: 'Bitchu', 備後: 'Bingo', 出雲: 'Izumo', 石見: 'Iwami', 隠岐: 'Oki', 周防: 'Suo', 長門: 'Nagato',
  淡路: 'Awaji', 阿波: 'Awa', 讃岐: 'Sanuki', 伊予: 'Iyo', 豊前: 'Buzen', 豊後: 'Bungo', 筑前: 'Chikuzen', 筑後: 'Chikugo', 肥前: 'Hizen', 肥後: 'Higo', 日向: 'Hyuga', 大隅: 'Osumi', 薩摩: 'Satsuma', 壱岐: 'Iki', 対馬: 'Tsushima' };
const CLAN = { 龍造寺: 'Ryuzoji', 長宗我部: 'Chosokabe', 伊達: 'Date', 蘆名: 'Ashina', 河野: 'Kono', 宇都宮: 'Utsunomiya', 宗: 'So', 大崎: 'Osaki', 葛西: 'Kasai', 田村: 'Tamura', 相馬: 'Soma', 長: 'Cho', 相良: 'Sagara', 有馬: 'Arima', 土持: 'Tsuchimochi',
  松永: 'Matsunaga', 波多野: 'Hatano', 山名: 'Yamana', 別所: 'Bessho', 畠山: 'Hatakeyama', 一色: 'Isshiki', 因幡武田: 'Inaba Takeda', 安東: 'Ando', 姉小路: 'Anegakoji', 北畠: 'Kitabatake', 最上: 'Mogami', 石田: 'Ishida', 豊臣: 'Toyotomi',
  小早川: 'Kobayakawa', 前田: 'Maeda', 加藤: 'Kato', 鍋島: 'Nabeshima', 立花: 'Tachibana', 福島: 'Fukushima', 池田: 'Ikeda', 山内: 'Yamauchi', 細川: 'Hosokawa', 藤堂: 'Todo', 真田: 'Sanada', 大谷: 'Otani' };
const NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const kn = (s) => { if (s === '元') return 1; let n = 0, t = s; const i = t.indexOf('十'); if (i >= 0) { n = (i === 0 ? 1 : NUM[t[0]]) * 10; t = t.slice(i + 1); } if (t) { if (!NUM[t]) return 0; n += NUM[t]; } return n; };
const ERA = { 天文: ['Tenbun', 1532], 弘治: ['Koji', 1555], 永禄: ['Eiroku', 1558], 元亀: ['Genki', 1570], 天正: ['Tensho', 1573], 文禄: ['Bunroku', 1592], 慶長: ['Keicho', 1596], 元和: ['Genna', 1615] };
const eraYear = (s) => { const m = /^(天文|弘治|永禄|元亀|天正|文禄|慶長|元和)([元一二三四五六七八九十]+)$/.exec(s); if (!m) return null; const n = kn(m[2]); return n ? `${ERA[m[1]][0]} ${n} (${ERA[m[1]][1] + n - 1})` : null; };
const JPX = /[぀-ヿ一-鿿]/;
const KANJI = '[\\u4e00-\\u9fff々ヶノ]';
const seiKeys = Object.keys(SEI).sort((a, b) => b.length - a.length);
export default [
  ...Object.entries(BUSHO), ...Object.entries(CASTLE), ...Object.entries(PROV), ...Object.entries(CLAN).map(([k, v]) => [k + '家', v + ' clan']),
  // ---- 天下の地図の札（城の旗・武将札・左の帯・知らせ）----
  [/^(.+?)(?:（本城）)?、(.+?)家?、(山城|平城|砦)、兵およそ(\d+)人(、攻められる城)?(、敵が攻め寄せている)?$/, (m, tr) => {
    const hq = m[0].includes('（本城）'), n = tr(m[1]); let c = tr(m[2] + '家'); if (JPX.test(c)) c = tr(m[2]);   // 12/05 K516：本願寺など「家」の付かない勢力の城（尾山御坊）も訳す
    if (JPX.test(n) || JPX.test(c)) return undefined;
    const kind = { 山城: 'mountain castle', 平城: 'plain castle', 砦: 'fort' }[m[3]];
    return `${n}${hq ? ' (main castle)' : ''}, ${c.replace(/ clan$/, '')} clan, ${kind}, about ${m[4]} troops${m[5] ? ', can be attacked' : ''}${m[6] ? ', under enemy attack' : ''}`;
  }],
  [/^(.+?)の札を開く$/, (m, tr) => { const n = tr(m[1]); return JPX.test(n) ? undefined : `Open ${n}’s card`; }],
  [/^(.+?)の顔$/, (m, tr) => { const n = tr(m[1]); return JPX.test(n) ? undefined : `Face of ${n}`; }],
  [/^(.+?)家の力$/, (m, tr) => { const c = tr(m[1] + '家'); return JPX.test(c) ? undefined : `Strength of the ${c.replace(/ clan$/, '')} clan`; }],
  [/^(.+?)の城主$/, (m, tr) => { const n = tr(m[1]); return JPX.test(n) ? undefined : `Lord of ${n}`; }],
  [/^(.+?)・城主なし$/, (m, tr) => { const n = tr(m[1]); return JPX.test(n) ? undefined : `${n} (no lord)`; }],
  [/^(.+?)・(.+?)の城主・(\d+)歳$/, (m, tr) => { const c = tr(m[1]), n = tr(m[2]); return JPX.test(c) || JPX.test(n) ? undefined : `${c.replace(/ clan$/, '')} clan, lord of ${n}, age ${m[3]}`; }],
  // 12/05 K516：物語の行の「信長包囲網」などは組の名として先に引く（「…の戦い」の形が切れ端の英語になった）
  [/^いまの物語：(.+?)　(.+?)のころ$/, (m, tr) => { const e = tr(m[1]); let b = tr(m[2]); if (JPX.test(b) || /^[A-Z][a-z]+$/.test(b)) { const b2 = tr(m[2] + 'の戦い'); if (!JPX.test(b2)) b = b2; }  return JPX.test(e) || JPX.test(b) ? undefined : `The story now: ${e}, around ${b.replace(/^The /, 'the ')}`; }],
  [/^(.+?)を討つ。(.+?)を落とす$/, (m, tr) => { const c = tr(m[1]), n = tr(m[2]); return JPX.test(c) || JPX.test(n) ? undefined : `Defeat the ${c.replace(/ clan$/, '')} clan. Take ${n}`; }],
  [/^(.+?)を攻める$/, (m, tr) => { const n = tr(m[1]); return JPX.test(n) || /^(?:City|Province)/.test(n) ? undefined : `Attack ${n}`; }],
  ['平面の地図', 'Flat map'], ['立体の地図', '3D map'], ['立体', '3D'], ['立体の地図に切り替える', 'Switch to the 3D map'],   // 12/05 K516：パソコンの地図の切り替え釦
  ['武勇', 'Valor'], ['知略', 'Intellect'], ['統率', 'Leadership'], ['政治', 'Politics'], ['籠る兵', 'Garrison'], ['城の兵糧', 'Castle rice'], ['家の兵糧', 'Clan rice'], ['忠誠', 'Loyalty'],
  ['内政・評定・武将・天下を畳む', 'Fold away Domestic, Council, Officers, Realm'], ['内政・評定・武将・天下を開く', 'Open domestic affairs, council, warlords and the realm'],
  ['天下の形勢', 'State of the realm'], ['（城の数。▲▼は前の季節から）', '(Castle counts. ▲▼ = change since last season)'], ['近ごろの出来事', 'Recent events'],
  ['タイトルへ（Esc）', 'To title (Esc)'], ['近ごろの知らせ', 'Recent news'],
  ['商才', 'Trade'], ['鉄砲', 'Gun'], ['騎馬', 'Cavalry'], ['猛将', 'Fierce'], ['義理堅い', 'Loyal'], ['農政', 'Farming'], ['知将', 'Strategist'], ['野心家', 'Ambitious'], ['築城', 'Castle building'], ['調略', 'Plotting'],
  [/^(\d+)歳$/, (m) => `age ${m[1]}`],
  [/^当主 (.+)・城 (\d+)$/, (m, tr) => { const n = tr(m[1]); return JPX.test(n) ? undefined : `Lord ${n} · ${m[2]} castles`; }],
  [/^(.+?)年 ?(春|夏|秋|冬)(（始め）)?$/, (m) => { const e = eraYear(m[1]); if (!e) return undefined; return `${e} ${({ 春: 'Spring', 夏: 'Summer', 秋: 'Autumn', 冬: 'Winter' })[m[2]]}${m[3] ? ' (start)' : ''}`; }],
  [/^先の世：(.+)（条件しだいで起こらない）$/, (m, tr) => { const parts = m[1].split('・').map((p) => { const q = /^(\d+)年(春|夏|秋|冬)　(.*)$/.exec(p); if (!q) return null; const t = tr(q[3]); return `${q[1]} ${({ 春: 'spring', 夏: 'summer', 秋: 'autumn', 冬: 'winter' })[q[2]]}: ${JPX.test(t) ? null : t}`; }); return parts.some((x) => !x || /null/.test(x)) ? undefined : `Ahead: ${parts.join(' · ')} (may not happen, depending on conditions)`; }],
  // ---- 天下の地図：時の流れの出来事（tenka_events.js）と、四つの筋の紹介（japan_data.js）----
  ['桶狭間にて今川義元、討死。今川家は大きく揺らぐ', 'At Okehazama, Imagawa Yoshimoto is slain. The Imagawa clan is shaken to its core'],
  ['織田勢、伊勢の大河内城を降す。北畠家は信長の次男・茶筅丸を養子に迎え、事実上その軍門に降る', 'The Oda take Okawachi Castle in Ise. The Kitabatake adopt Nobunaga’s second son, Chasenmaru, and in effect submit to the Oda'],
  ['織田信長、足利義昭を奉じて上洛。畿内の兵が織田に集まる', 'Oda Nobunaga enters Kyoto with Ashikaga Yoshiaki. The troops of the home provinces rally to the Oda'],
  ['浅井・朝倉・本願寺らが手を結び、信長包囲網が敷かれる', 'The Azai, Asakura and Hongan-ji join hands, and the net around Nobunaga is drawn'],
  ['武田信玄、西上の陣中に病没。武田勢は甲斐へ退く', 'Takeda Shingen dies of illness in camp on his march west. The Takeda withdraw to Kai'],
  ['織田勢、小谷城を落とす。浅井長政、自刃。浅井家は城をすべて失う', 'The Oda take Odani Castle. Azai Nagamasa takes his own life. The Azai lose all their castles'],
  ['織田勢、小谷城を落とす。浅井長政、自刃。浅井家は残る城で抗戦を続ける', 'The Oda take Odani Castle. Azai Nagamasa takes his own life. The Azai fight on from their remaining castles'],
  ['織田勢、小谷城を落とす。浅井家は城をすべて失う', 'The Oda take Odani Castle. The Azai lose all their castles'],
  ['織田勢、小谷城を落とす。浅井家は残る城で抗戦を続ける', 'The Oda take Odani Castle. The Azai fight on from their remaining castles'],
  ['設楽原にて武田の騎馬、織田・徳川の鉄砲に崩れる', 'At Shitaragahara, the Takeda cavalry breaks before the Oda–Tokugawa guns'],
  ['上杉謙信、急死。上杉家は家督を争う', 'Uesugi Kenshin dies suddenly. The Uesugi fight over the succession'],
  ['上杉謙信、急死。家督の行方は家中の控えに記す', 'Uesugi Kenshin dies suddenly. The heir is recorded in the clan’s notes'],
  ['天正伊賀の乱。織田勢四万余りが伊賀へ攻め入り、比自山城ほか伊賀衆の城々が開く', 'The Tensho Iga War. Over 40,000 Oda troops invade Iga, and Hijiyama and the other castles of the Iga bands fall open'],
  ['羽柴秀吉の兵糧攻めにより、鳥取城が開く。城中の困窮は凄惨を極めたと伝わる', 'Hashiba Hideyoshi starves out Tottori Castle, and it opens. The suffering inside is said to have been terrible'],
  ['甲州征伐、始まる。織田勢、高遠城を落とす', 'The Koshu campaign begins. The Oda take Takato Castle'],
  ['甲州征伐、始まる。織田勢、高遠城を落とす。仁科盛信、討死', 'The Koshu campaign begins. The Oda take Takato Castle. Nishina Morinobu is slain'],
  ['明智光秀、本能寺に信長を討つ。天下は再び乱れる', 'Akechi Mitsuhide strikes down Nobunaga at Honnoji. The realm falls into disorder again'],
  ['出来事の処理が途中で止まった。変更を戻した。同じ季節の処理をやり直せます', 'Event processing stopped midway. The changes were undone. You can redo the same season'],
  ['まだ何も起きていない。', 'Nothing has happened yet.'],
  ['武田勝頼、一万五千で長篠城を囲む。織田・徳川三万八千は設楽原に馬防柵を組んで待ち受ける。', 'Takeda Katsuyori besieges Nagashino Castle with 15,000. The Oda–Tokugawa army of 38,000 waits behind palisades at Shitaragahara.'],
  [/^(.+?)の戦いの世。(.+)$/, (m, tr) => { const b = tr(m[1] + 'の戦い'), d = tr(m[2]); return JPX.test(b) || JPX.test(d) ? undefined : `The age of ${b.replace(/^The /, '').replace(/^Battle of /, '')}. ${d}`; }],
  ['浅井の裏切りで金ヶ崎から逃げ帰った信長は、姉川で浅井・朝倉に決戦を挑む。三好・本願寺・武田が次々に敵へ回る。', 'After fleeing Kanegasaki at the Azai betrayal, Nobunaga offers the Azai and Asakura a decisive battle at Anegawa. The Miyoshi, Hongan-ji and Takeda turn against him one after another.'],
  ['秀吉亡きあと、天下は東西に割れた。徳川家康率いる東軍と、石田三成の西軍。天下分け目の一戦。', 'With Hideyoshi gone, the realm split east and west: the Eastern Army under Tokugawa Ieyasu and the Western Army of Ishida Mitsunari. The battle that decides the realm.'],
  ['方広寺の鐘銘から戦へ。冬は大坂城の堀と真田丸をめぐる包囲戦、和睦で堀を埋められ、夏は城を出て野で徳川の大軍を迎え撃つ。豊臣家、最後の戦。', 'From the Hokoji bell inscription to war. In winter, the siege around Osaka Castle’s moats and Sanada Maru. After the truce the moats are filled, and in summer they sally out to meet the great Tokugawa army in the field. The Toyotomi’s last battle.'],
  ['桶狭間', 'Okehazama'], ['大河内城', 'Okawachi Castle'], ['上洛', 'Entering Kyoto'], ['信長包囲網', 'Nobunaga encirclement'], ['信玄の病', 'Shingen’s illness'], ['小谷城', 'Odani Castle'], ['謙信の死', 'Death of Kenshin'], ['伊賀の乱', 'Iga War'], ['鳥取城', 'Tottori Castle'], ['高遠城', 'Takato Castle'], ['本能寺', 'Honnoji'],
  ['天下の地図', 'Map of the Realm'], ['領地と内政', 'Domain & Domestic Affairs'], ['城攻めと外交', 'Castle Sieges & Diplomacy'], ['天下の動き', 'Movements of the Realm'], ['国の地図を見る', 'View the provincial map'],
  // 名もなき家臣：姓（SEI）＋通称（MEI）
  [new RegExp(`^${KANJI}{2,8}$`), (m) => { const s = seiKeys.find((k) => m[0].startsWith(k) && MEI[m[0].slice(k.length)]); return s ? `${SEI[s]} ${MEI[m[0].slice(s.length)]}` : undefined; }],
  // 城の名の短い形（旗の札：『高天神』『建部山』＝城の字を足して引く）と、国の名＋国
  [new RegExp(`^(${KANJI}{2,5})$`), (m, tr) => { if (m[1].endsWith('城')) return undefined; /* 12/24 F83：城をさらに足して引くと i18n_en_f62_miss の『(.+)城{2,}』と引き合って無限に呼び合う（Maximum call stack） */ const e = tr(m[1] + '城'); return /[぀-ヿ一-鿿]/.test(e) ? undefined : e.replace(/ Castle.*$/, ''); }],
  [new RegExp(`^(${KANJI}{2,3})国$`), (m, tr) => { const e = tr(m[1]); return /[぀-ヿ一-鿿]/.test(e) ? undefined : `${e} Province`; }],
];
