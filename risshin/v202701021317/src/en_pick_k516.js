// K516 英語：本編の［出陣］の戦選び（hub.js）に残っていた字（12/04 クラウド F06）。[日本語, 英語] の並びと形だけの表。i18n.js が addEn に渡す。
//   ①札の下の「家紋 対 家紋」（battle_mon.js）の家の名（紋の絵の alt と、紋の無い家の小さな札）②章の題（〇〇編）③年の横の「約20〜30分」
const CLAN = { 織田: 'Oda', 今川: 'Imagawa', 斎藤: 'Saito', 六角: 'Rokkaku', 北畠: 'Kitabatake', 朝倉: 'Asakura', 浅井: 'Azai', 三好: 'Miyoshi', 武田: 'Takeda', 本願寺: 'Hongan-ji', 上杉: 'Uesugi', 雑賀: 'Saika', 毛利: 'Mori', 明智: 'Akechi',
  豊臣: 'Toyotomi', 徳川: 'Tokugawa', 長宗我部: 'Chosokabe', 島津: 'Shimazu', 北条: 'Hojo', 成田: 'Narita', 宇喜多: 'Ukita', 石田: 'Ishida', 真田: 'Sanada', 最上: 'Mogami', 伊達: 'Date', 佐竹: 'Satake', 蘆名: 'Ashina', 伊東: 'Ito',
  大友: 'Otomo', 相良: 'Sagara', 龍造寺: 'Ryuzoji', 陶: 'Sue', 滝川: 'Takigawa', 水野: 'Mizuno', 藤堂: 'Todo', 奥平: 'Okudaira',
  一条: 'Ichijo', 二階堂: 'Nikaido', 伊賀: 'Iga', 別所: 'Bessho', 千葉: 'Chiba', 大内: 'Ouchi', 大崎: 'Osaki', 太田: 'Ota', 安芸: 'Aki', 尼子: 'Amago', 延暦寺: 'Enryakuji', 戸田: 'Toda', 新発田: 'Shibata (Echigo)', 明: 'Ming', 朝鮮: 'Joseon',
  本山: 'Motoyama', 本庄: 'Honjo', 松永: 'Matsunaga', 荒木: 'Araki', 柴田: 'Shibata', 根来: 'Negoro', 畠山: 'Hatakeyama', 相馬: 'Soma', 祁答院: 'Kedoin', 秋月: 'Akizuki', 菱刈: 'Hishikari', 葛西: 'Kasai', 蒲生: 'Gamo', 西園寺: 'Saionji', 里見: 'Satomi',
  鈴木: 'Suzuki', 長野: 'Nagano', 飯尾: 'Iio' };
const CHAPTER = { 織田家編: 'Oda story', 織田編: 'Oda story', 豊臣編: 'Toyotomi story', 徳川編: 'Tokugawa story', 武田編: 'Takeda story', 上杉編: 'Uesugi story', 毛利編: 'Mori story', 島津編: 'Shimazu story', 伊達編: 'Date story',
  北条編: 'Hojo story', 長宗我部編: 'Chosokabe story', 今川編: 'Imagawa story', 秘密の戦: 'Secret battle' };

// ④戦の前の一枚（hub.js preCard）：支度の行（tonya_ui.js tonyaKitHtml）・遊び方の釦・戦の一行の説明のうち訳の無かった物
const CARD = [
  ['主武器', 'Main weapon'], ['副武器', 'Sidearm'], ['遠く', 'Ranged'], ['鎧', 'Armor'], ['馬', 'Horse'], ['直属兵', 'Retinue'], ['問屋へ', 'To the merchant'], ['お貸し胴', 'Issued cuirass'], ['九月の甲冑', 'September armor'],
  ['カメラで動きを捉える', 'Play with camera motion'], ['つなぐ所に届きませんでした', 'Could not reach the link server'],
  [/^(主武器|遠く|鎧|馬)を替える$/, (m, tr) => `Change ${tr(m[1]).toLowerCase()}`],
  ['今川義元、二万五千で尾張へ。信長は二千で本陣を突く。', 'Imagawa Yoshimoto marches on Owari with 25,000. Nobunaga strikes his camp with 2,000.'],
  ['八月十五日、龍興は降り、舟で長島へ退いた。信長は井口を岐阜と改めた。', 'On the 15th of the eighth month Tatsuoki gave up and left by boat for Nagashima. Nobunaga renamed Inokuchi to Gifu.'],
  ['天下分け目の戦。霧の中、東軍と西軍が関ヶ原で向き合った。小早川秀秋の動きが決め手になった。', 'The battle that decided the realm. In fog, the eastern and western armies faced each other at Sekigahara. Kobayakawa Hideaki’s move decided it.'],
  ['大坂冬の陣。木津川口で、蜂須賀至鎮らが豊臣方の砦を攻めた。', 'The Winter Siege of Osaka. At Kizugawaguchi, Hachisuka Yoshishige and others attacked a Toyotomi Fort.'],
  ['円明寺川のほとりで明智勢が押す。空いた右手へ池田恒興らが渡り、横腹を突く。', 'The Akechi push along the Enmyoji River. Ikeda Tsuneoki crosses on the open right and hits their side.'],
  ['冬の陣。大坂城の北東、今福で佐竹義宣・上杉景勝の隊が豊臣方と戦った。', 'The Winter Siege. At Imafuku, north-east of Osaka Castle, Satake Yoshinobu and Uesugi Kagekatsu fought the Toyotomi.'],
  ['冬の陣。真田信繁（幸村）が大坂城の南に出丸「真田丸」を築き、攻め寄せる前田・井伊らを撃ち返した。', 'The Winter Siege. Sanada Nobushige (Yukimura) built the Sanada-maru outwork south of Osaka Castle and shot back the Maeda and Ii attackers.'],
  ['冬の陣。鴫野の堤の三重の柵を上杉景勝の軍が破り、城から来た大野治長らの大軍に押し戻された。', 'The Winter Siege. Uesugi Kagekatsu broke three fences on the Shigino bank, then a large force under Ono Harunaga pushed him back.'],
  ['北条氏照の八王子城を、前田・上杉の軍が攻めた。城主は小田原にいて、城に残る兵は少なかった。', 'The Maeda and Uesugi attacked Hachioji Castle of Hojo Ujiteru. Its lord was away at Odawara and few men were left.'],
  ['十六日の昼から十七日の朝まで、門と堂を破り奥の院まで狩る。', 'From noon on the 16th to the morning of the 17th: break the gates and halls and hunt up to the inner temple.'],
  ['夏の陣。八尾では藤堂高虎、若江では井伊直孝の軍が、長宗我部盛親・木村重成の隊と戦った。', 'The Summer Siege. Todo Takatora at Yao and Ii Naotaka at Wakae fought Chosokabe Morichika and Kimura Shigenari.'],
  ['夏の陣。後藤又兵衛らが道明寺で、伊達政宗らの東軍と戦った。', 'The Summer Siege. Goto Matabei and others fought Date Masamune and the eastern army at Domyoji.'],
  ['夏の陣の初め。和泉の樫井で、浅野長晟の軍と豊臣方の先手が戦った。', 'The start of the Summer Siege. At Kashii in Izumi, Asano Nagaakira fought the Toyotomi vanguard.'],
  ['夏の陣の最後の戦い。真田信繁が家康の本陣へ突き進んだ。大坂城は火に包まれた。', 'The last battle of the Summer Siege. Sanada Nobushige charged at Ieyasu’s camp. Osaka Castle burned.'],
  ['大手の谷から曳橋を渡り、尾根の曲輪を一つずつ落として本丸へ登る。搦手は上杉勢が衝く。', 'Cross the drawbridge from the main valley, take the ridge baileys one by one and climb to the keep. The Uesugi strike the rear gate.'],
  ['小田原攻めの初め。伊豆の山中城は、北条の箱根越えの守りの要だった。', 'The start of the Odawara Campaign. Yamanaka Castle in Izu was the key Hojo guard on the Hakone road.'],
  ['島津が豊後へ攻め入り、仙石秀久らの先手が戸次川を渡って戦った。渡った先で島津の伏せ勢に挟まれた。', 'The Shimazu invaded Bungo. Sengoku Hidehisa’s vanguard crossed the Hetsugi River to fight and was caught by a Shimazu ambush.'],
  ['府中が落ち、越前の一向一揆が山の寺へ逃げ込んだ。', 'Fuchu has fallen. The Ikko rebels of Echizen fled to a mountain temple.'],
  ['本能寺の後、羽柴秀吉は中国から駆け戻り、山崎で明智光秀と向き合った。天王山と淀川の間の狭い道が戦場。', 'After Honnoji, Hashiba Hideyoshi raced back from the west and faced Akechi Mitsuhide at Yamazaki. The field is the narrow road between Mount Tenno and the Yodo River.'],
  ['柴田勝家と羽柴秀吉が近江で対した。佐久間盛政が大岩山の砦を落とすと、秀吉は大垣から急ぎ戻った。', 'Shibata Katsuie and Hashiba Hideyoshi faced each other in Omi. When Sakuma Morimasa took the Oiwayama Fort, Hideyoshi hurried back from Ogaki.'],
  ['石田三成が、忍城を水攻めにした。沼に囲まれた城は、堤を築かれても落ちなかった。', 'Ishida Mitsunari tried to flood Oshi Castle. Ringed by marsh, the castle did not fall even with a dike around it.'],
  ['秀吉の九州攻めの初め。豊前の岩石城は、険しい岩山にこもる秋月方の城。', 'The start of Hideyoshi’s Kyushu campaign. Ganjaku Castle in Buzen is an Akizuki Fort on a steep rock hill.'],
  ['秀吉は二十万を超える軍で小田原城を囲んだ。石垣山に一夜で城を見せたと伝わる。', 'Hideyoshi ringed Odawara Castle with over 200,000 men. It is said he made a castle appear on Ishigakiyama in one night.'],
  ['秀吉は長宗我部元親を討つため、四国へ兵を渡した。阿波の一宮城はその備えの要。', 'Hideyoshi sent troops to Shikoku to beat Chosokabe Motochika. Ichinomiya Castle in Awa is the key to its defense.'],
  ['紀伊の根来寺は、鉄砲を持つ僧兵の寺だった。秀吉は大軍で紀州へ攻め入った。', 'Negoro-ji in Kii was a temple of warrior monks with guns. Hideyoshi invaded Kishu with a great army.'],
  ['織田信雄と徳川家康が、秀吉と尾張で対した。小牧山と楽田に両軍が砦を築き、にらみ合った。', 'Oda Nobukatsu and Tokugawa Ieyasu faced Hideyoshi in Owari. Both sides built forts at Mount Komaki and Gakuden and watched each other.'],
];
export default [
  ...Object.entries(CLAN), ...Object.entries(CHAPTER), ...CARD,
  [/^(\d{3,4})　約(\d+)〜(\d+)分$/, (m) => `${m[1]} · about ${m[2]}–${m[3]} min`],
  [/^約(\d+)〜(\d+)分$/, (m) => `about ${m[1]}–${m[2]} min`],
];
