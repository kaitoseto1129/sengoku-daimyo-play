// K674（11/26 Sanae・一戦10任務）：豊臣家編の戦に、勝った後の史実の続きの段を足す。tokugawa_more.js の moreSteps をそのまま使う。
//   一行 = [休む人, 休む台詞, 休むEN, 段の名, 名EN, 任務, 任務EN, 台詞の人, 敵の台詞, 台詞EN, 敵の組名, 組名EN, 'S2A10G3', 向き]
//   字とボタンは足さない（任務の一行と台詞だけ）。
import { NW } from './t08_nejirozaka/wide.js';   // 12/09 K834 根白坂の野の倍
import { wideOf } from './field_wide.js';
import { moreSteps, MORE as M0 } from './tokugawa_more.js';
import { cpDone } from './checkpoint_chain.js';
import { inViewSpot } from './spawn_sight.js';   // 12/26 戸次川の foeBorn（見えない所を選ぶ）
import { keepOwnAllies } from './k1211t_keep.js';   // 12/11 kaito_play_1211 の 29〜31：筋書きの本人の側の組を眠らせない
const T = { S: 'samurai', A: 'ashigaru', G: 'gun', B: 'bow', C: 'cavalry' };
const parse = (s) => [...s.matchAll(/([SAGBC])(\d+)/g)].map((m) => ({ type: T[m[1]], n: +m[2] }));
function mk(faction, flag, tbl) {
  const out = { faction, flag, rows: [], en: [] };
  for (const [rs, rl, rle, t, te, o, oe, sn, sl, sle, fn, fne, comp, dir] of tbl) {
    out.rows.push({ rest: [[rs, rl]] });
    out.rows.push({ fight: { title: t, sub: '', obj: o, say: [[sn, sl]], foes: [{ name: fn, list: parse(comp), ...(dir ? { dir } : {}) }] } });
    out.en.push([rl, rle], [t, te], [o, oe], [sl, sle], [fn, fne]);
  }
  return out;
}
export const MORE = {
  t01_yamazaki: mk('akechi', 'akechi', [
    ['羽柴秀長', '天王山の腹に、まだ明智の手が取り付いておる', 'Akechi men are still clinging to the Tennozan slope.', '天王山の腹', 'Tennozan slope', '天王山の腹に取り付いた明智の組を追い落とせ', 'Drive the Akechi squad clinging to the Tennozan slope off the hill', '明智の侍', '山を取れば逆転じゃ。登れ！', 'Take the mountain and we turn the tide. Climb!', '山腹の明智勢', 'Akechi on the slope', 'S2A10', -0.5],
    ['黒田官兵衛', '淀川の堤を、落ちる者が行く。鉄砲を持っておるぞ', 'Fugitives are going along the Yodo embankment, and they carry guns.', '淀川の堤', 'Yodo embankment', '淀川の堤を落ちて行く明智の鉄砲組を討て', 'Cut down the Akechi gunners fleeing along the Yodo embankment', '明智の侍', '堤の上で振り返れ。撃て！', 'Turn on the embankment. Fire!', '堤の鉄砲組', 'Embankment gunners', 'S1A3G6', 0.4],
    ['丹羽長秀', '光秀は小栗栖へ向かう。竹藪の道に殿が残っておる', 'Mitsuhide is heading for Oguruse. A rearguard remains on the bamboo road.', '小栗栖の竹藪', 'Oguruse bamboo grove', '竹藪の道に残る明智の殿を討て', 'Cut down the Akechi rearguard on the bamboo road', '明智の侍', '殿をお逃がしせよ。ここは通さぬ！', 'Get our lord away. You shall not pass here!', '竹藪の殿', 'Bamboo rearguard', 'S2A9', 0.3],
  ]),
  t03_komaki: mk('tokugawa', 'tokugawa', [
    // 11/28 クラウド 小牧の持ち主（流れの崩れ）：この続きの段は⑧ 岩崎城の夜明けの道で出る。楽田・二重堀（二十km 余り北西）の名と台詞が場に合わなかった→岩崎の道の場に合わせる
    ['池田恒興の郎党', '岩崎城の搦手から、城兵が落ちて行く', 'Defenders are slipping out of the rear gate of Iwasaki Castle.', '岩崎城の搦手', 'Rear gate of Iwasaki Castle', '搦手から落ちる岩崎の城兵を討て', 'Cut down the Iwasaki defenders slipping out of the rear gate', '丹羽の侍', '三河へ知らせよ。道を抜けい！', 'Warn Mikawa. Break through the road!', '岩崎の城兵', 'Iwasaki defenders', 'S2A11', -0.4],
    // 11/29 06:10 UTC 同（K658・act bot「簡単すぎる・もっと強い奴と」）：搦手 S1A8→S2A11・竹藪 S2A9→S3A11・首実検の脇 S2A8→S3A11（どちらも十秒余りで済んでいた。待ちでなく斬り合いで延ばす）
    // 11/29 06時 UTC クラウド 小牧の持ち主（K658 一戦15分・出来事ごとの達成）：act bot --mobile 466秒で7分台（続きの段は四つで計71秒）。氏重（十六歳）が打って出て討死した後も、
    //   城兵の多くは城に残って戦い、ほぼ討死した（長久手合戦記）。⑧で氏重の討死は告げ済み→大手の口に踏みとどまる城兵の一段を、搦手と首実検の間に足す。待ちは足さない。本人へ寄せる
    ['池田恒興', '大手の口に、城兵がまだ踏みとどまっておる', 'Castle defenders are still holding the main gate.', '岩崎城の大手の口', 'Main gate of Iwasaki Castle', '大手の口に踏みとどまる岩崎の城兵を崩せ', 'Break the Iwasaki defenders holding the main gate', '丹羽の侍', '殿の討死を無駄にするな。一歩も退くな！', 'Do not waste our lord\'s death. Not one step back!', '大手の口の城兵', 'Main gate defenders', 'S3A12', 0.2],
    // 11/29 04時 UTC クラウド 小牧の持ち主（K658 一戦15分・出来事ごとの達成）：岩崎城の落ちた後、池田勢は城の前で首実検をして休んだ（長久手合戦記）。その陣を城の残党が窺う一段を足す
    ['池田元助', '首実検の陣の脇に、岩崎の残党が潜んでおる', 'Iwasaki survivors are hiding beside the head-viewing camp.', '首実検の陣の脇', 'Beside the head-viewing camp', '首実検の陣を窺う岩崎の残党を討て', 'Cut down the Iwasaki survivors watching the head-viewing camp', '丹羽の侍', '若殿の仇じゃ。一太刀なりとも！', 'Avenge the young lord. Strike at least once!', '岩崎の残党', 'Iwasaki survivors', 'S3A11', 0.9],
    // 11/29 06:25 UTC クラウド 小牧の持ち主（K658）：岩崎の落城で城の外の村にも城兵が散って籠った（長久手合戦記の「城中残らず討死」の前の掃討）一段。鉄砲の組は寄せない
    // 12/05 16時 UTC クラウド 小牧の持ち主（⑥写真 500秒 874×402）：この段は本人のそばの野・松林で出て、家が一つも無いのに「村の家に籠る」だった→場に合わせ「道の脇の木立から撃つ」に（数・強さ・向きは同じ）
    ['池田恒興の郎党', '道の脇の木立に、城の鉄砲が残っておる', 'Castle gunners are still lurking in the trees beside the road.', '道の脇の木立', 'Trees beside the road', '木立から撃つ岩崎の鉄砲を追い出せ', 'Drive the Iwasaki gunners out of the trees', '丹羽の侍', '木の陰から撃て。一人でも多く道連れじゃ！', 'Shoot from behind the trees. Take as many with us as we can!', '木立の鉄砲', 'Gunners in the trees', 'S2A6G5', -0.3],
    ['森長可', '列の後ろに、徳川の鉄砲が付いて来る', 'Tokugawa gunners are trailing the rear of our column.', '列の後ろの道', 'Road behind the column', '列の後ろに付く徳川の鉄砲組を追い払え', 'Drive off the Tokugawa gunners trailing our column', '徳川の侍', '列の尻を撃て。近づくな、遠くから！', 'Shoot the tail of the column. Keep your distance!', '後を追う鉄砲組', 'Trailing gunners', 'S1A3G6', 0.5],
    // 12/05 16時 UTC 同（⑥写真 560秒）：ひらけた野で竹が一本も無いのに「竹藪に伏せた」だった→場に合わせ「道の脇の草に伏せた」に（数・強さ・向きは同じ）
    ['堀秀政', '道の脇の草が揺れた。伏せておるぞ', 'The grass beside the road moved. They are lying in wait.', '道の脇の草むら', 'Grass beside the road', '草に伏せた徳川の組を払え', 'Clear the Tokugawa squad hidden in the grass', '徳川の侍', '通り過ぎたら背を衝け！', 'Strike their backs as they pass!', '草むらの伏兵', 'Ambushers in the grass', 'S3A11', -0.7],
  ]),
  t03b_nagakute: mk('tokugawa', 'tokugawa', [
    // 11/28 21:10 クラウド 長久手の持ち主（流れの崩れ）：この続きの段は⑦ 西の細ヶ根へ退く道で出る。東の白山林・仏ヶ根の手前の名が場に合わなかった→退く道の後ろ・仏ヶ根から追う手に
    ['池田勝入の郎党', '榊原の手が、退く道の後ろに付いて来る', "Sakakibara’s men are following on the road behind us.", '退く道の後ろ', 'Road behind the retreat', '退く道の後ろに付く榊原の手を討て', "Cut down the Sakakibara men following our retreat", '徳川の侍', '逃がすな、追い討て！', "Don’t let them get away. Cut them down!", '榊原の手', 'Sakakibara squad', 'S2A10', -0.5],
    ['森長可の郎党', '仏ヶ根から、家康の旗本の先手が追って来た', "Ieyasu’s vanguard guards are chasing us from Hotokegane.", '仏ヶ根からの道', 'Road from Hotokegane', '仏ヶ根から追う徳川の旗本の先手を討て', "Cut down the Tokugawa guards' vanguard chasing from Hotokegane", '徳川の侍', '大将首は目の前じゃ。かかれ！', 'The commander is right ahead. Charge!', '旗本の先手', 'Guard vanguard', 'S3A8G3', 0.1],
    ['堀秀政の郎党', '北の尾根に、井伊の赤備えが来る', "Ii’s red-armored troops are coming along the north ridge.", '北の尾根', 'North ridge', '北の尾根から下りる井伊の赤備えを食い止めよ', "Hold back Ii’s red-armored troops coming down the north ridge", '井伊の侍', '赤備えの名を知らしめよ！', 'Let them learn the name of the Red Devils!', '赤備えの組', 'Red-armored squad', 'S3A6G3', 0.6],
  ]),
  t04a_sengokubori: mk('negoro', 'negoro', [
    ['羽柴秀長', '外の竹藪に、根来の物見がまだ潜んでおる', 'Negoro scouts still lurk in the bamboo outside.', '外の竹藪', 'Outer bamboo thicket', '外の竹藪に潜む根来の物見を討て', 'Cut down the Negoro scouts lurking in the outer bamboo', '根来の者', '寄せ手の数を数えて戻れ！', 'Count the attackers and return!', '竹藪の物見', 'Bamboo scouts', 'S1A8', -0.5],
    ['堀秀政', '土橋の下の水の手を、城兵が守っておる', 'Defenders guard the water supply beneath the earthen bridge.', '土橋の下の水の手', 'Water supply below the bridge', '土橋の下の水の手を守る城兵を追い払え', 'Drive off the defenders guarding the water supply below the bridge', '根来の者', '水を取られれば終わりじゃ。守れ！', 'If they take the water we are done. Hold!', '水の手の番', 'Water guards', 'S1A9', 0.4],
    ['蜂須賀正勝', '二の丸の裏から、鉄砲の音が続く', 'Gunfire keeps coming from behind the second bailey.', '二の丸の裏', 'Behind the second bailey', '二の丸の裏から撃つ根来の鉄砲組を討て', 'Cut down the Negoro gunners firing from behind the second bailey', '根来の者', '手を止めるな。撃て、撃て！', 'Do not stop. Fire, fire!', '二の丸の鉄砲組', 'Second-bailey gunners', 'S1A3G7', 0.2],
    ['筒井順慶', '火薬の蔵のあたりに、番の組がおる', 'A guard squad stands near the powder store.', '火薬の蔵のあたり', 'Near the powder store', '火薬の蔵を守る根来の番を追い払え', 'Drive off the Negoro guards at the powder store', '根来の者', '蔵に火を掛けさせるな！', 'Do not let them set fire to the store!', '蔵の番', 'Store guards', 'S2A8', -0.3],
    ['中村一氏', '北の木戸から、落ちる者が出る。止めよ', 'People are fleeing through the north gate. Stop them.', '北の木戸', 'North gate', '北の木戸から落ちる根来の者を止めよ', 'Stop the Negoro men fleeing through the north gate', '根来の者', '道を開けい。根来へ戻るのじゃ！', 'Clear the way. We are going back to Negoro!', '木戸の落人', 'Gate fugitives', 'S1A9', 0.7],
  ]),
  t04_negoro: mk('negoro', 'negoro', [
    ['堀秀政', '奥の院の参道に、僧兵がまだ立ちはだかる', 'Warrior monks still block the path to the inner temple.', '奥の院の参道', 'Inner temple path', '奥の院の参道に立つ僧兵を追い散らせ', 'Scatter the warrior monks blocking the inner temple path', '根来の僧兵', '寺を焼かせるな。ここで死ね！', 'Do not let the temple burn. Die here!', '参道の僧兵', 'Path monks', 'S2A8', 0.2],
    // 12/05 07:30 UTC クラウド 根来の持ち主（K582 流れの崩れ）：この段は奥の院を潰した後に奥の院の脇 (85,−7)〜(95,−50) で出るのに、名と札が二百m 後ろの『大門の外』だった→場に合わせ『奥の院の参道』に（数・強さ・台詞は同じ）   // 11/28 クラウド 根来の持ち主：act bot 9遊びで3回この組（十二人）に囲まれ退く背を突かれて倒れた→足軽を二人減らす（千石堀の初めの組と同じ厚さ）
    ['羽柴秀長', '坊舎の裏から行人の組が回り込む', 'A band of Gyonin is circling behind the dormitories.', '坊舎の裏', 'Behind the dormitories', '坊舎の裏へ回る行人の組を討て', 'Cut down the Gyonin band circling behind the dormitories', '行人', '坊舎を焼かれる前に討ち取れ！', 'Cut them down before the dormitories burn!', '行人の組', 'Gyonin band', 'S1A9G2', -0.6],
    ['堀尾吉晴', '杉の森へ、逃げ込む者がおる', 'People are escaping into the cedar forest.', '杉の森', 'Cedar forest', '杉の森へ逃げ込む根来衆を追い立てよ', 'Chase the Negoro men fleeing into the cedar forest', '根来の者', '森で撃て。木の陰から！', 'Fire in the forest, from behind the trees!', '森の根来衆', 'Forest Negoro men', 'S1A4G5', 0.6],
  ]),
  t04b_ota: mk('saika', 'saika', [
    ['羽柴秀長', '堤の外の水に、小舟が出ておる。鉄砲を積んでおるぞ', 'Small boats are out on the water beyond the dike, loaded with guns.', '堤の外の水', 'Water beyond the dike', '堤の外から撃つ小舟の雑賀衆を討て', 'Cut down the Saika men firing from small boats beyond the dike', '雑賀の者', '堤を崩せ。舟から撃ち続けよ！', 'Break the dike. Keep firing from the boats!', '小舟の雑賀衆', 'Saika in boats', 'S1A3G3', -0.5],
    ['蜂須賀正勝', '城の南の水際に、柵を築いて待つ組がおる', 'A squad waits behind a palisade on the south waterside.', '南の水際の柵', 'South waterside palisade', '南の水際の柵に拠る城方を追い払え', 'Drive off the defenders holding the south waterside palisade', '雑賀の者', '水を背に守れ。退くな！', 'Defend with the water behind you. Do not retreat!', '柵の城方', 'Palisade defenders', 'S2A6', 0.3],
    ['黒田官兵衛', '堤の人夫が襲われておる。急げ', 'The dike laborers are under attack. Hurry.', '堤の人夫', 'Dike laborers', '堤の人夫を襲う雑賀の組を討て', 'Cut down the Saika squad attacking the dike laborers', '雑賀の者', '堤を築かせるな。人夫から斬れ！', 'Do not let them build the dike. Cut the laborers first!', '襲う雑賀衆', 'Raiding Saika', 'S1A5', 0.7],
    ['中村一氏', '開城の使者が行く道に、血気の者が立つ', 'Hotheads stand on the road the surrender envoy must take.', '開城の使者の道', "Envoy’s road", '使者の道をふさぐ血気の雑賀衆を退けよ', "Drive off the hot-blooded Saika men blocking the envoy’s road", '雑賀の者', '降るくらいなら死ぬ。使者を通すな！', 'We would rather die than yield. Do not let the envoy pass!', '血気の者', 'Hotheads', 'S2A5', -0.3],
  ]),
  t05_ichinomiya: mk('chosokabe', 'chosokabe', [
    ['蜂須賀正勝', '麓の道に、長宗我部の物見が出ておる', 'Chosokabe scouts are out on the road at the foot of the hill.', '麓の道', 'Road at the foot', '麓の道の長宗我部の物見を討て', 'Cut down the Chosokabe scouts on the foothill road', '長宗我部の侍', '羽柴の動きを一宮へ知らせよ！', 'Report the Hashiba movements to Ichinomiya!', '麓の物見', 'Foot scouts', 'S1A5', -0.4],
    ['黒田官兵衛', '谷川の渡しに、番の組が立つ', 'A guard squad stands at the stream ford.', '谷川の渡し', 'Stream ford', '谷川の渡しを守る城方を追い払え', 'Drive off the defenders guarding the stream ford', '長宗我部の侍', '渡しを取られるな。浅瀬で討て！', 'Do not lose the ford. Strike them in the shallows!', '渡しの番', 'Ford guards', 'S2A5', 0.3],
    ['小早川隆景', '山の砦から鉄砲が降る', 'Guns are firing down from the hill fort.', '山の砦', 'Hill fort', '山の砦から撃つ長宗我部の鉄砲組を討て', 'Cut down the Chosokabe gunners firing from the hill fort', '長宗我部の侍', '近づけるな。高みから撃て！', 'Keep them back. Fire from the heights!', '砦の鉄砲組', 'Fort gunners', 'S1A3G3', 0.5],
    ['羽柴秀長', '北の道へ、落ちる城兵が行く', 'Defenders are fleeing along the north road.', '北の落ち道', 'North escape road', '北の道を落ちて行く城兵を止めよ', 'Stop the defenders fleeing along the north road', '長宗我部の侍', '土佐へ戻れ。道を開けよ！', 'Back to Tosa. Clear the road!', '落ちる城兵', 'Fleeing defenders', 'S1A5', -0.7],
  ]),
  t06_hetsugi: mk('shimazu', 'shimazu', [
    ['戸次の侍', '浅瀬の岸に、島津の追手が渡って来る', 'Shimazu pursuers are crossing at the shallows.', '浅瀬の追手', 'Pursuers at the shallows', '浅瀬を渡って追う島津の先手を食い止めよ', 'Hold off the Shimazu vanguard crossing the shallows in pursuit', '島津の侍', '釣り野伏せじゃ。逃がすな！', 'The tsurinobuse. Do not let them escape!', '島津の先手', 'Shimazu vanguard', 'S2A10', 0.1],
    // 12/05 クラウド 戸次川の持ち主（docs/journey/t06_hetsugi.md 3-2「退く先で待つ島津は理由が無い・追手は後ろからだけ」）：西の岸へ退いた後に「林の伏せ」が出るのは史実に無い
    //   （島津は川を渡って追い討った）。出所（後ろの川の側から右へ0.7）・数・強さはそのまま、名と台詞を「右手へ回り込む追手」に
    ['十河の郎党', '右手の土手へ、島津の追手が回り込んだ', 'Shimazu pursuers have circled onto the levee on our right.', '右手の土手', 'Levee on the right', '右手へ回り込む島津の追手を払え', 'Drive off the Shimazu pursuers circling on the right', '島津の侍', '横から食い付け。足を止めさせよ！', 'Bite in from the side. Stop their feet!', '回り込む追手', 'Flanking pursuers', 'S2A8G2', 0.7],
    ['仙石の郎党', '左の畑から、鉄砲が来る', 'Guns are firing from the fields on the left.', '左の畑', 'Fields on the left', '左の畑から撃つ島津の鉄砲組を討て', 'Cut down the Shimazu gunners firing from the left-hand fields', '島津の侍', '退く背を撃て！', 'Shoot their retreating backs!', '畑の鉄砲組', 'Field gunners', 'S1A3G6', -0.6],
    ['長宗我部の郎党', '岸の石に足を取られるな。追手が詰める', 'Mind the stones on the bank. The pursuers close in.', '岸の石場', 'Rocky bank', '石場に詰める島津の追手を押し返せ', 'Push back the Shimazu pursuers pressing in on the rocky bank', '島津の侍', '殿を討て。大将首ぞ！', 'Kill the rearguard. A commander awaits!', '石場の追手', 'Bank pursuers', 'S2A9', 0.3],
    ['戸次の侍', '渡れば西の岸じゃ。もうひと息', 'Cross, and it is the west bank. One more push.', '西の岸の手前', 'Before the west bank', '西の岸の手前で追い付いた島津の組を退けよ', 'Beat back the Shimazu squad that caught up before the west bank', '島津の侍', '川を渡らせるな。ここで討て！', 'Do not let them cross. Strike here!', '岸の追手', 'Last pursuers', 'S2A8', -0.2],
  ]),
  t07_ganjaku: mk('akizuki', 'akizuki', [
    ['蒲生氏郷', '麓の道に、秋月の物見が出ておる', 'Akizuki scouts are out on the foothill road.', '麓の道', 'Foothill road', '麓の道の秋月の物見を討て', 'Cut down the Akizuki scouts on the foothill road', '秋月の侍', '寄せ手の数を岩石へ知らせよ！', 'Report the attackers numbers to Ganjaku!', '麓の物見', 'Foot scouts', 'S1A8', -0.5],
    ['黒田官兵衛', '崖の上から、石を落とす者がおる', 'Men on the cliff are dropping stones.', '崖の上', 'Clifftop', '崖の上から石を落とす城兵を討て', 'Cut down the defenders dropping stones from the clifftop', '秋月の侍', '石を落とせ。登らせるな！', 'Drop the stones. Do not let them climb!', '崖の城兵', 'Cliff defenders', 'S1A9', 0.4],
    ['宮部継潤', '搦手の木戸が静かじゃ。伏せておるぞ', 'The rear gate is too quiet. They are waiting.', '搦手の木戸', 'Rear gate', '搦手の木戸に伏せた秋月の組を払え', 'Clear the Akizuki squad lying in wait at the rear gate', '秋月の侍', '木戸を開けて、斬り込め！', 'Open the gate and charge!', '木戸の伏兵', 'Gate ambushers', 'S2A8', -0.6],
    ['小早川隆景', '城から落ちる者が、北の谷へ向かうぞ', 'Defenders fleeing the castle are heading for the north valley.', '北の谷', 'North valley', '北の谷へ落ちる城兵を追い立てよ', 'Chase the defenders fleeing into the north valley', '秋月の侍', '谷から古処山へ戻れ！', 'Back to Koshoyama through the valley!', '谷の落人', 'Valley fugitives', 'S1A9', 0.7],
    ['蜂須賀家政', '秋月の使者が来る。その前に、血気の者を払え', 'An Akizuki envoy approaches. First clear the hotheads.', '本丸の前', 'Before the keep', '本丸の前に立つ血気の侍を払え', 'Clear the hot-blooded samurai standing before the keep', '秋月の侍', '降るのは恥じゃ。最後まで戦え！', 'Yielding is shame. Fight to the last!', '血気の侍', 'Hot-blooded samurai', 'S3A6', 0.2],
  ]),
  t08_nejirozaka: mk('shimazu', 'shimazu', [
    // 12/05 クラウド t08 持ち主（流れの崩れ）：この続きの段は島津が坂の下へ退いた後に出る。退いた後に「夜討ちが来る」・板塀の砦に「柵」・
    //   来ていない「義久」・秀長が止めた「追い散らせ」（宮部「深追いはするな」）が場と史実に合わなかった→退く島津の返し・空堀・東の塀・義珍の旗本・坂の上の殿に
    ['藤堂高虎', '退く松明の中から、一手が塀へ返して来る', 'One band is turning back from the retreating torches toward our wall.', '土橋の塀', 'Earth-bridge wall', '塀へ返して来る島津の組を押し返せ', 'Push back the Shimazu squad turning back on the wall', '島津の侍', '篝を消せ。闇で斬れ！', 'Put out the fires. Cut them down in the dark!', '返す島津勢', 'Returning Shimazu', 'S2A10', 0.1],
    ['宮部継潤', '空堀の底に、島津の鉄砲が残っておる', 'Shimazu gunners are still down in the dry moat.', '空堀の底', 'Dry moat floor', '空堀に残る島津の鉄砲組を討て', 'Cut down the Shimazu gunners left in the dry moat', '島津の侍', '塀の狭間を撃て！', 'Shoot through the loopholes in the wall!', '堀の鉄砲組', 'Moat gunners', 'S1A3G6', 0.5],
    ['黒田官兵衛', '東の塀の外へ、島津の伏せが回る', 'A Shimazu ambush is circling outside the east wall.', '東の塀の外', 'Outside the east wall', '東の塀の外へ回る島津の伏せを払え', 'Clear the Shimazu ambushers circling outside the east wall', '島津の侍', '横を衝け。塀の裏へ回れ！', 'Hit the flank. Get behind the wall!', '回る伏せ', 'Circling ambushers', 'S2A8', -0.7],
    ['小早川隆景', '坂の下に、義珍の旗本がまだ残る', "Shimazu Yoshitada’s guards still remain at the foot of the slope.", '坂の下', 'Foot of the slope', '坂の下の島津の旗本を押し戻せ', 'Push back the Shimazu guards at the foot of the slope', '島津の侍', '義珍様の退き口を守れ！', "Guard Lord Yoshitada’s retreat!", '旗本の組', 'Guard squad', 'S3A7', 0.3],
    ['宮部継潤', '夜が明ける。坂の上に、島津の殿がまだ踏み止まる', 'Dawn breaks. A Shimazu rearguard still holds on the slope.', '明け方の坂', 'Dawn slope', '坂に踏み止まる島津の殿を崩せ', 'Break the Shimazu rearguard holding the slope', '島津の侍', '殿じゃ。一人でも多く道連れにせよ！', 'We are the rearguard. Take as many as you can with you!', '島津の殿', 'Shimazu rearguard', 'S2A9', -0.3],
  ]),
  t09_yamanaka: mk('hojo', 'hojo', [
    ['堀秀政', '本丸の土塁の陰から、まだ撃つ者がおる', 'Men are still firing from behind the main bailey rampart.', '本丸の土塁の陰', 'Behind the main rampart', '本丸の土塁の陰から撃つ北条の鉄砲組を討て', 'Cut down the Hojo gunners firing from behind the main rampart', '北条の侍', '本丸を枕に討死せよ！', 'Die with the main bailey!', '土塁の鉄砲組', 'Rampart gunners', 'S2A4G6', -0.5],
    ['中村一氏', '本丸の空堀の底に、伏せた組がおる', 'A squad lies hidden in the bottom of the main bailey moat.', '本丸の空堀', 'Main bailey moat', '本丸の空堀に伏せた北条の組を払え', 'Clear the Hojo squad hidden in the main bailey moat', '北条の侍', '畝の間に伏せよ。足元を突け！', 'Lie low between the ridges. Stab at their feet!', '堀底の伏兵', 'Moat ambushers', 'S3A10', 0.4],
    ['一柳直末の郎党', '北の丸の門から、打って出る組がおる', 'A squad is sallying out from the north bailey gate.', '北の丸の門', 'North bailey gate', '北の丸の門から出る北条の組を押し返せ', 'Push back the Hojo squad sallying from the north bailey gate', '北条の侍', '門を開けよ。一太刀浴びせよ！', 'Open the gate. Strike once!', '門の打って出', 'Sally squad', 'S3A9', -0.3],
    ['堀尾吉晴', '本丸の坂に、北条の侍が取って返す', 'Hojo samurai are turning back up the main bailey slope.', '本丸の坂', 'Main bailey slope', '本丸の坂へ取って返す北条の侍を討て', 'Cut down the Hojo samurai coming back up the main bailey slope', '北条の侍', '康長様に近づけるな！', 'Keep them away from Lord Yasunaga!', '坂の侍', 'Slope samurai', 'S4A8', 0.2],
    ['宮部継潤', '落ちる者が、三島の方へ行く', 'People are fleeing toward Mishima.', '三島への道', 'Road to Mishima', '三島へ落ちて行く城兵を止めよ', 'Stop the defenders fleeing toward Mishima', '北条の侍', '小田原へ知らせよ！', 'Carry word to Odawara!', '落ちる城兵', 'Fleeing defenders', 'S2A10', 0.7],
    // 12/05 16時 UTC クラウド 山中の持ち主（K658・act bot --mobile 487・632秒「ちょっと簡単すぎる。もっと強い奴と斬り合いたい」）：小牧と同じく五段とも侍と足軽を一人ずつ足して斬り合いで延ばす（待ちは足さない）
  ]),
  t10_oshi: mk('hojo', 'hojo', [
    ['石田三成の郎党', '開城を肯ぜぬ者が、田の道へ出たぞ', 'Men who refuse the surrender have come out onto the paddy paths.', '田の道', 'Paddy paths', '開城を肯ぜぬ城兵を押し返せ', 'Push back the defenders who refuse the surrender', '成田の侍', '主家が降っても、我らは降らぬ！', 'Our lord may yield, but we will not!', '開城を肯ぜぬ城兵', 'Defiant defenders', 'S2A9', 0.3],
    ['大谷吉継', '沼の舟には、開城の知らせが届いておらぬ。撃って来るぞ', 'Word of the surrender has not reached the boats. They are firing.', '堤の外の水', 'Water by the dike', '開城を知らずに撃つ舟の鉄砲を討て', 'Cut down the boat gunners who fire, not knowing of the surrender', '成田の侍', '堤を崩せ。舟から撃て！', 'Break the dike. Fire from the boats!', '舟の鉄砲組', 'Boat gunners', 'S2A4G3', -0.5],
    // 12/05 09時 UTC クラウド 忍城の持ち主（act bot --mobile 858秒 kaijo で倒れた・受けた傷の鉄砲93 は全部この組の十四歩先から）：小舟に鉄砲六挺は多い。
    //   舟の数に合わせて鉄砲三挺に、侍と足軽を一人ずつ足して斬り合いで延ばす（雑賀の小舟と同じ並び）
  ]),
  t11_hachioji: mk('hojo', 'hojo', [
    // 12/05 04時 UTC クラウド 八王子の持ち主（流れの崩れ）：続きの段は本丸が落ちた後に頂で、本人のそばへ寄せて出る。なのに始めの二段は
    //   「山下曲輪の外」「曳橋の向こう」（谷の下・二百八十m 東）の名と台詞で、頂に居ながら谷の名の任務が出ていた（描かず 510・540秒）。
    //   頂の場に合わせる：八王子権現の社（氏照が頂に祀った・城の名の元）と、本丸の隣の松木曲輪（docs/battle_refs/t11_hachioji.md 縄張り）。数・強さ・向きは同じ
    ['前田利家', '八王子権現の社の陰に、北条の物見がまだおる', 'Hojo scouts are still hiding behind the Hachioji Gongen shrine.', '八王子権現の社', 'Hachioji Gongen shrine', '社の陰に残る北条の物見を討て', 'Cut down the Hojo scouts hiding behind the shrine', '北条の侍', '霧に紛れて小田原へ知らせよ！', 'Slip through the mist and carry word to Odawara!', '社の物見', 'Shrine scouts', 'S1A8', -0.5],
    ['上杉景勝の郎党', '松木曲輪の方で、鉄砲の音が続く', 'Gunfire continues from the Matsuki bailey.', '松木曲輪', 'Matsuki bailey', '松木曲輪から撃つ城方の鉄砲組を討て', 'Cut down the defenders firing from the Matsuki bailey', '北条の侍', '本丸へは一人も寄せるな！', 'Let no one near the main bailey!', '松木曲輪の鉄砲組', 'Matsuki bailey gunners', 'S2A4G3', 0.4],
    // 12/05 19時 UTC クラウド 八王子の持ち主（18:35 の残り）：act bot 1823 の一本で、この組の鉄砲六挺が本人の十〜十一m から撃ち続け、本人が四十五秒で倒れた（狭い本丸で十m 内に寄る）。
    //   忍城の小舟と同じく鉄砲三挺に、侍と足軽を一人ずつ足して斬り合いで延ばす（向きは同じ）
    // 11/28 15:20 UTC クラウド 八王子の持ち主（K658・K674）：上杉景勝は北の搦手（下恩方の側）から攻め登った（docs/battle_refs/t11_hachioji.md 布陣・和樂web・旅マガ）。
    //   頂へ上る搦手の坂で上杉勢を阻む城兵を、上から討って道を開ける（阻む組の数は推定）
    ['上杉景勝の郎党', '搦手の坂で、上杉の先手が城兵に阻まれておる。上から崩してくれ', 'The Uesugi vanguard is held up on the rear-gate slope. Break the defenders from above.', '搦手の坂', 'Rear-gate slope', '搦手の坂で上杉勢を阻む城兵を討て', 'Cut down the defenders blocking the Uesugi on the rear-gate slope', '北条の侍', '搦手は渡さぬ。坂から突き落とせ！', 'The rear gate is not theirs. Throw them down the slope!', '搦手の守り', 'Rear-gate guard', 'S2A6', -0.3],
    // 11/28 14:40 クラウド 八王子の持ち主（K658・K674）：小宮曲輪は狩野一庵が守り、搦手の上杉勢に攻められ一庵は討死（docs/battle_refs/t11_hachioji.md 布陣）
    ['上杉景勝の郎党', '小宮曲輪に、狩野一庵の手がまだ籠っておる', "Kano Ichian’s men are still holding out in the Komiya bailey.", '小宮曲輪', 'Komiya bailey', '小宮曲輪に籠る狩野一庵の手を討て', "Cut down Kano Ichian’s men holding the Komiya bailey", '北条の侍', '一庵様と共に、ここで果てるまで！', 'We fall here, together with Lord Ichian!', '一庵の手', "Ichian’s men", 'S2A6', 0.5],
    // 11/28 UTC クラウド 八王子の持ち主（K658 一戦15分・K674）：本丸の西は大堀切で尾根を断ち、その先が詰の城（西の尾根の石塁と堀切。docs/battle_refs/t11_hachioji.md 縄張り・地形）。
    //   頂が落ちた後、詰の城へ退いて籠る城兵を前田利長の手が追う（籠った組の数は推定）
    ['前田利長', '大堀切の向こう、詰の城へ退く者がおる。堀切を越えて追え', 'Defenders are pulling back to the last redoubt beyond the great trench. Cross it and pursue.', '詰の城', 'Last redoubt', '大堀切の向こう、詰の城に籠る城兵を討て', 'Cut down the defenders holding the last redoubt beyond the great trench', '北条の侍', '堀切を越えさせるな。石を落とせ！', 'Do not let them cross the trench. Drop the stones!', '詰の城の兵', 'Redoubt defenders', 'S2A5G2', 0.2],
    // 11/28 13:30 クラウド 八王子の持ち主（K658 一戦15分・K674）：城代 横地監物は落ちのびて檜原の方へ逃げた。搦手は上杉・真田昌幸（docs/battle_refs/t11_hachioji.md 46行）
    ['真田昌幸の郎党', '北の山道を、檜原の方へ落ちる者がおる。横地の供じゃ', "Men are fleeing up the north path toward Hinohara. Yokochi’s retainers.", '檜原への落ち道', 'Path to Hinohara', '北の山道を檜原へ落ちる城兵を止めよ', 'Stop the defenders fleeing up the north path toward Hinohara', '北条の侍', '小田原へ生きて知らせよ。道を開けい！', 'Live and carry word to Odawara. Clear the path!', '落ちる城兵', 'Fleeing defenders', 'S2A6', -0.6],
  ]),
};
// 11/27 cloud-08（関所・司令塔）：岩石城は敵の兵の立っていた所が岩の上・櫓の上に多く、続きの段の寄せがそこから出て本人が届かず〔失〕になった（麓の道・搦手の木戸・血気の侍）。
//   本人と同じ高さ（四m 内）で、塀を挟まない所から寄せる（稲葉山の続きの段と同じ形）。段の数と敵の数・強さは変えない
MORE.t07_ganjaku.limit = 65;   // 十三任務を15〜17分に収める（続きの段一つ百秒→八十秒。段の数・敵は同じ）。11/28 09:35 クラウド t07：act bot --mobile 3戦の1本が段8 着498秒で続きの段が1080秒に届かず→六十五秒
// 11/28 10:15 クラウド t07（K582）：act bot --mobile で続きの五段のうち三段（麓の道・搦手の木戸・北の谷）が六十五秒の打ち切りで〔失〕。
//   寄せた組を崩した後、段の決めの数まで新手が百二十 m 先に湧いて歩く間に刻が切れた（台帳 09:50 の★★「着いて六秒何も起きない」も同じ元）。
//   千石堀・太田と同じく寄せた組を崩せば済む段にする（新手を湧かせない。段の数・寄せる敵の数は同じ）
MORE.t07_ganjaku.noRefill = true;
// 10:30 同：直した後 6戦のうち1戦だけ「搦手の木戸に伏せた組」が刻切れ〔失〕→ 伏せが起きて本人へ斬り掛かる組にする（千石堀・太田と同じ hunt。数は同じ）
MORE.t07_ganjaku.rows.filter((r) => r.fight)[2].fight.foes[0].hunt = true;
// 12/05 04:30 UTC クラウド t07（act bot --mobile 2戦の2本目 874秒）：hunt の後も「搦手の木戸」「北の谷」が六十五秒の刻で〔失〕（崩しかけの組が残る）。
//   山崎・小牧・山中と同じく、刻が来たら残りは退いて済み（timeoutWin・本人の落ち度でない〔失〕を出さない。落ちる城兵は谷へ逃げ散った）。段の数・敵の数・刻限は同じ
MORE.t07_ganjaku.timeoutWin = true;
MORE.t07_ganjaku.timeoutNoMark = true;   // 12/25 10:40 UTC クラウド t07（K1497）：刻切れで済んだ続きの段も、本人がその段で討0 なら〔済〕を出さない（tokugawa_more.js）
// 12/25 11:50 UTC クラウド t07（act bot --mobile 1123 の二遊びとも感想『ちょっと簡単すぎる・もっと強い奴と斬り合いたい』・突き 172／当たり 160・十三分で受けた傷 76〜86＝命百を一度も削り切られない）：
//   続きの段の城兵の打ち込みを既定の 0.22 から 0.32 に（本丸を落とされ死に物狂いの秋月の侍。段の休みで命は戻る・敵の数と寄せ方は同じ・?k1225gan66=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1225gan66=0\b/.test(location.search || ''))) MORE.t07_ganjaku.dmg = 0.32;
// 12/25 15時 UTC クラウド t07（K1497「達成の印が頻繁に出ると簡単すぎる」）：act bot --mobile 1506 の二遊びとも、矢倉の段の〔済〕（596・742秒）の後、
//   続きの段の物見が二十九〜三十五秒で〔済〕・崖＋木戸が五十六〜九十二秒で〔済〕＝本丸の後に印が三つ続き、一戦の印が九。→河田と同じ共通の quietWin で、
//   続きの段は終いの段（谷＋血気）だけ〔済〕を出し、前の二段は勝てば黙って次の札へ（段・敵の数・強さ・刻限は同じ・印は七に）。?k1225gan69=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225gan69=0\b/.test(location.search || ''))) MORE.t07_ganjaku.quietWin = true;
// 12/12 10:30 UTC クラウド t07（act bot --mobile 1011 858秒 K780〔失〕：続きの段「北の谷へ落ちる城兵を追い立てよ」で本人が本丸の東 (26,2)〜(29,21) を行き来し、
//   谷へ逃げる落人の組（行き先 (29,-14)）へ届かず「持ち場の務めを果たせず」で負けた）：山中・戸次川の落ちる城兵と同じく、谷の落人は追い詰められて
//   本人へ斬り掛かる組にする（hunt。段の数・敵の数・強さは同じ・?k1212gan10=0 で前）
// 10:45 同：hunt だけでは act bot --mobile 1024 の1遊びが 824秒 同じ段で〔失〕（本人は二の丸の門 (-38,56)・討0）＝寄せた落人が本丸の落ちた崩れに巻かれて
//   出てすぐ逃げ散り、本人が一人も討てず K780 の打ち切り。落人は出てから四十秒は崩れず本人へ斬り掛かる（noRout・段の数・敵の数・強さは同じ）
if (!(typeof location !== 'undefined' && /[?&]k1212gan10=0\b/.test(location.search || ''))) Object.assign(MORE.t07_ganjaku.rows.filter((r) => r.fight)[3].fight.foes[0], { hunt: true, noRout: 40 });
// 10:55 同：act bot --mobile 1035 の1遊びが 699秒 続きの段「崖の上から石を落とす城兵を討て」で〔失〕（本人は二の丸 (-29,38) で命百のまま四十秒突き続け、崖の上の組へ届かず討0）。
//   崖の上の組も石を投げ尽くして本人へ降りて来る（hunt・出て四十秒は崩れない。段の数・敵の数・強さは同じ・?k1212gan10=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1212gan10=0\b/.test(location.search || ''))) Object.assign(MORE.t07_ganjaku.rows.filter((r) => r.fight)[1].fight.foes[0], { hunt: true, noRout: 40 });
// 12/24 23時 UTC クラウド t07（20:35 の【未】①：act bot --mobile 2005 の1遊び目 697秒〔失〕＝続きの段「搦手の木戸に伏せた秋月の組を払え」で本人が討0 のまま K780）：
//   伏せの組は hunt だけで noRout が無く、出てすぐ本丸の落ちた崩れに巻かれて逃げ散り、本人が一人も討てなかった（北の谷・崖の上を直した 12/12 と同じ根）。
//   一宮と同じく、続きの段の五つの組を全部「本人へ寄せる・出て四十秒は崩れない」にそろえる（段の数・敵の数・強さは同じ・?k1224gan56=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1224gan56=0\b/.test(location.search || ''))) for (const r of MORE.t07_ganjaku.rows.filter((r) => r.fight)) { const f = r.fight.foes[0]; if (f) Object.assign(f, { hunt: true, noRout: f.noRout || 40 }); }
// 12/12 08時 クラウド t07（act bot --mobile 0845 1108秒〔失〕：続きの段「搦手の木戸に伏せた組」で本人が二の丸の門の内 (-44,62) に四百秒立ち、
//   伏せの組へ届かず K780 の「持ち場の務めを果たせず」で負けた）：一宮と同じく、今の本人の所から・歩ける所だけ（walkable）に寄せ口を探す（段の数・敵の数は同じ・?k1212gan8=0 で前）
const K1212GAN8_OFF = typeof location !== 'undefined' && /[?&]k1212gan8=0\b/.test(location.search);
const K1225GAN62_OFF = typeof location !== 'undefined' && /[?&]k1225gan62=0\b/.test(location.search);
MORE.t07_ganjaku.fromAt = (rt, P, d) => {
  const own = !K1212GAN8_OFF && rt.def?.k1212t07;   // 岩石城だけ（同じ寄せ口を使う山中・八王子・根来・戸次川は今まで通り）
  if (own && rt.player?.u?.pos) P = rt.player.u.pos;
  const y0 = rt.player?.u?.pos?.y ?? rt.world.heightAt(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
  for (let r = 34; r >= 14; r -= 4) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
    if (Math.abs(rt.world.heightAt(x, z) - y0) >= 4) continue;
    if (own && rt.world.walkable?.(x, z) === false) continue;
    if (wb && wb(P, 0, { x, z })) continue;
    // 12/25 03時 クラウド t07（act bot 0230 の730秒〔失〕：続きの段『本丸の前に立つ血気の侍』の組が本人から三十四m の (-9,9) に出て、本人のいる矢倉の下の側（高さ93）へ
    //   岩の段を越えられず寄れないまま六十五秒の刻が切れた）：岩石城だけ、本人までの筋を三m 刻みで見て、歩けない所か一刻みで二m 半を越える段がある所は選ばない（数と強さは同じ・?k1225gan62=0 で前）
    if (own && !K1225GAN62_OFF) {
      let ok = true, hp = rt.world.heightAt(x, z);
      const steps = Math.max(2, Math.ceil(r / 3));
      for (let i = 1; i < steps && ok; i++) { const k = i / steps, qx = x + (P.x - x) * k, qz = z + (P.z - z) * k, h = rt.world.heightAt(qx, qz); if (rt.world.walkable?.(qx, qz) === false || Math.abs(h - hp) > 2.5) ok = false; hp = h; }
      if (!ok) continue;
    }
    return { x, z };
  }
  return { x: P.x + Math.sin(d) * 12, z: P.z + Math.cos(d) * 12 };
};
// 11/28 クラウド 一宮の持ち主：act bot（携帯の見なし・描かず）3回中1回、続きの段の終わり「北の落ち道」で落ちる城兵六人の足軽の一突き二十を重ねられ十六秒で倒れた（696秒）。
//   一宮の元の段の打ち込み（0.05〜0.12）に比べ続きの段の既定 0.22 だけが重かった→一宮の続きの段は軽く（落ちて行く兵は踏み止まる兵より弱い。段の数・敵の数は同じ）
MORE.t05_ichinomiya.dmg = 0.07;   // 0.12 でも三回に一回「渡しの番」七人に十秒で削られた（541秒）→ 元の段の 0.05 に近く
// 11/28 08:15 クラウド 一宮の持ち主：act bot（携帯の見なし・描かず）5戦中1戦、続きの段の寄せが本丸の西の堀切（深さ三・五m）の向こうの
//   城兵の立っていた所から出て、本人が堀切の縁 (-32,96) で詰まった（541秒・行き先 (-70,102)）。岩石城と同じく本人と同じ高さ・塀を挟まない所から、
//   しかも間に堀切・谷（本人より三m 深い所）を挟まない所から寄せる（段の数・敵の数は同じ）
MORE.t05_ichinomiya.fromAt = (rt, P, d) => {
  // 続きの段ごとに移動した現在地から、届く寄せ口を探す。
  P = rt.player?.u?.pos || P;
  const H = (x, z) => rt.world.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
  const dip = (x, z) => { for (let k = 1; k < 8; k++) { const t = k / 8; if (H(P.x + (x - P.x) * t, P.z + (z - P.z) * t) < y0 - 3) return true; } return false; };
  for (let r = 30; r >= 6; r -= 3) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
    if (Math.abs(H(x, z) - y0) >= 4 || dip(x, z) || rt.world.walkable(x, z) === false) continue;
    if (wb && wb(P, 0, { x, z })) continue;
    return { x, z };
  }
  return { x: P.x, z: P.z };
};
// 12/25 16時半 UTC クラウド t07（15:40 の【未】act bot の感想『ちょっと簡単すぎるかも』・受けた傷 75〜167・本丸の前の段の強さ）：
//   終いの印の段『本丸の前に立つ血気の侍』は侍三・足軽六で、足軽が先に崩れて侍三人を一人ずつ斬れば済んでいた→
//   降るのを恥じて最後まで戦った秋月の侍に合わせ、侍を三→五に（足軽の数・寄せ方・刻限・打ち込みは同じ・兵は二人だけ増える・?k1225gan70=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1225gan70=0\b/.test(location.search || ''))) MORE.t07_ganjaku.rows.filter((r) => r.fight)[4].fight.foes[0].list = parse('S5A6');
// 12/25 17時 UTC クラウド t07（同じ感想の続き）：崖の上の段（石を落とす城兵）も侍一・足軽九で足軽を払えば済んだ→侍を一→二に（足軽・寄せ方・刻限・打ち込みは同じ・?k1225gan71=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1225gan71=0\b/.test(location.search || ''))) MORE.t07_ganjaku.rows.filter((r) => r.fight)[1].fight.foes[0].list = parse('S2A9');
// 12/25 18時 UTC クラウド t07（同じ感想『ちょっと簡単すぎるかも』の続き）：麓の物見の段も侍一・足軽八で侍一人を討てば崩れた→侍を一→二に（足軽・寄せ方・刻限・打ち込みは同じ・兵は一人増えるだけ・?k1225gan72=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1225gan72=0\b/.test(location.search || ''))) MORE.t07_ganjaku.rows.filter((r) => r.fight)[0].fight.foes[0].list = parse('S2A8');
// 12/25 10時 UTC クラウド t07（K1497「達成の印が頻繁に出ると簡単すぎる」）：act bot --mobile 1007 で本丸の後の続きの五段が十一〜六十五秒ごとに〔済〕を出し
//   （搦手の木戸 11秒・血気の侍 14秒）、一戦の印が十二。→山中と同じく五段を三段に束ねる：搦手の木戸の伏兵は崖の上の段の二の寄せ、血気の侍は北の谷の段の二の寄せ（先の組を崩せば来る）。
//   敵の数・強さ・寄せ方は同じで、印は十に。二つ寄せる段は刻限を百十秒に。?k1225gan65=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225gan65=0\b/.test(location.search || ''))) {
  const R = MORE.t07_ganjaku.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  const join = (a, b, who, line) => { const f = R[fi[a]].fight, g = R[fi[b]].fight; f.later = [...(f.later || []), { t: 30, whenClear: true, say: [who, line], foes: g.foes }]; };
  join(1, 2, '宮部継潤', '搦手の木戸からも伏せた組が斬って出たぞ！　払え！');
  join(3, 4, '蜂須賀家政', '降るを恥じる血気の侍が斬り掛かって来るぞ！　払え！');
  MORE.t07_ganjaku.en.push(['搦手の木戸からも伏せた組が斬って出たぞ！　払え！', 'The ambushers at the rear gate are charging out too! Clear them!'], ['降るを恥じる血気の侍が斬り掛かって来るぞ！　払え！', 'Hot-blooded samurai who scorn surrender are charging! Clear them!']);
  for (const i of [fi[4], fi[2]]) R.splice(i - 1, 2);   // 束ねた段とその前の休みを外す（後ろから）
  MORE.t07_ganjaku.limit = 110;
  // 12/26 09時 UTC クラウド t07（K1497「易しい段を続けない」）：act bot --mobile 描かず 0918 の二遊びで、続きの一つ目『麓の道の秋月の物見を討て』が
  //   十四秒・二十秒で済んだ（侍二・足軽八を払えば明ける・ほかの続きの段は三十五〜九十秒）。→物見を崩すと、麓の道の奥から物見の後詰（侍二・足軽六）が
  //   斬り込んで来る二の寄せを足す（崖の上・北の谷の段と同じ束ね方。印は増えない・段の数も同じ）。?k1226gan84=0 で前
  if (!/[?&]k1226gan84=0\b/.test(location.search || '')) {
    const f = R.filter((r) => r.fight)[0].fight, g = f.foes[0];
    f.later = [...(f.later || []), { t: 30, whenClear: true, say: ['蒲生氏郷', '麓の道の奥から、物見の後詰が斬り込んで来るぞ！　討て！'], foes: [{ ...g, name: '物見の後詰', list: parse('S2A6') }] }];
    MORE.t07_ganjaku.en.push(['麓の道の奥から、物見の後詰が斬り込んで来るぞ！　討て！', 'Akizuki scouts\' reinforcements are charging in from the far end of the foothill road! Cut them down!']);
  }
}
// 11/28 13:05 クラウド 一宮の持ち主（K582）：act bot --mobile 639秒、続きの段の終わり「北の落ち道」が96秒続き、601秒に本人が本丸の堀切の縁 (-32,98) で
//   西の堀切の向こう (-97,103) へ進めず詰まった（寄せた組を崩した後、段の決めの数まで新手が百二十 m 先に湧いて歩く）。岩石城・千石堀と同じく
//   寄せた組を崩せば済む段にする（新手を湧かせない。段の数・寄せる敵の数は同じ）
MORE.t05_ichinomiya.noRefill = true;
// 12/25 21時 クラウド 一宮の持ち主（K1497）：続きの段の〔済〕は終いの段（侍大将）だけに（act bot 2118：物見 525秒の〔済〕が本丸の口 461秒の直後に続いた）。岩石城・太田・千石堀と同じ quietWin。?k1225ichqw=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225ichqw=0\b/.test(location.search || ''))) MORE.t05_ichinomiya.quietWin = true;
// 12/19 10時半 クラウド 一宮の持ち主（act bot --mobile 1004・1011 の二戦とも続きの段の始め「麓の道の長宗我部の物見を討て」が百秒の打ち切りで〔失〕。本人は本丸の内 (-12,108)・(-35,97) 高さ37〜41 で命百のまま振り続け）：
//   描かずの追跡 _t05_fordtrace（IPHONE=1）で、見えない所の選び（hideFrom0）が本丸の塀の下・十〜十二m 低い所に寄せの組を出し、組は塀の下の二〜六m で本人を見上げたまま届かず（塀 W）、本人も斬れなかった。
//   鳥取・山の城道の戦と同じく、続きの段の寄せは高さの差四m 内・三十六m 内の見えない所だけを選ぶ（hideLevel。無ければ fromAt の塀を挟まない同じ高さの所で、見えたら待つ）。段の数・敵の数・強さは同じ。?k1219ichlvl=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1219ichlvl=0\b/.test(location.search || ''))) MORE.t05_ichinomiya.hideLevel = true;
// 12/12 21時 クラウド一宮の持ち主（18:40 の【未】②：act bot --mobile 1818 の2戦とも続きの段で〔失〕＝833秒「山の砦から撃つ長宗我部の鉄砲組」・889秒「麓の道の長宗我部の物見」が百秒の打ち切り。
//   本人は小倉丸 (-31,105)・(-28,93) で命百のまま三秒ごとに振り続け、塀・堀切の向こうに立つ組へ届かなかった）→ 千石堀・岩石城と同じく、続きの段の組は本人へ寄せる
//   （hunt・出て四十秒は崩れない）。段の数・敵の数・強さは同じ。?k1212ichhunt=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212ichhunt=0\b/.test(location.search || ''))) for (const r of MORE.t05_ichinomiya.rows.filter((r) => r.fight)) { const f = r.fight.foes[0]; if (f && !f.hunt) Object.assign(f, { hunt: true, noRout: 40 }); }
// 11/28 クラウド 紀州の持ち主：千石堀は本丸の門で勝つので、続きの段の寄せが元の敵の立っていた塀・櫓の上や塀の向こうから出て、
//   act bot（携帯の見なし・描かず）5段とも本人が届かず百秒の打ち切りで終わった（463〜987秒）。岩石城と同じく本人と同じ高さ・塀を挟まない所から寄せる（段の数・敵は同じ）
MORE.t04a_sengokubori.fromAt = MORE.t07_ganjaku.fromAt;
// 12/12 09:55 UTC クラウド 紀州の持ち主（act bot --mobile 0936 631秒 任務失敗：続きの段「二の丸の裏から撃つ根来の鉄砲組」が百秒の打ち切りで〔失〕。
//   本人は北西の堀端 (-28,-43) で四十秒突き続けたまま届かず）。岩石城の寄せ口は高さ四m 内だけを見て、深さ二・六〜三m の北・西の堀の向こうや底を選ぶ。
//   一宮と同じく、間に堀（本人より三m 深い所）を挟まず歩ける所から寄せ、鉄砲組も本人へ寄せる（竹藪の物見・蔵の番と同じ hunt。段の数・敵の数・強さは同じ）。?k1212mo=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212mo=0\b/.test(location.search || ''))) {
  MORE.t04a_sengokubori.fromAt = MORE.t05_ichinomiya.fromAt;
  MORE.t04a_sengokubori.rows.filter((r) => r.fight)[2].fight.foes[0].hunt = true;
}
// 12/12 21:30 UTC クラウド紀州（act bot --mobile 2116 634秒 K780〔失〕：同じ段「二の丸の裏から撃つ根来の鉄砲組」で本人は北東 (28,-43) 高さ4 に命百のまま四十秒止まり、
//   鉄砲組は本人より二m 低い二の丸の側（高さ2）に留まって刃が合わず打ち切り。POSLOG 2戦で鉄砲組は高さ1〜2 の所に出て寄る）：千石堀の寄せ口は本人との高さの差を
//   二m 内に絞る（四m 内では段差の下に出る。見つからなければ一宮と同じ探し方へ）。段の数・敵の数・強さは同じ・?k1212sgy=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212sgy=0\b/.test(location.search || ''))) {
  const base = MORE.t04a_sengokubori.fromAt;
  MORE.t04a_sengokubori.fromAt = (rt, P, d) => {
    const Q = rt.player?.u?.pos || P, H = (x, z) => rt.world.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(Q.x, Q.z), wb = rt.army?.wallBetween?.bind(rt.army);
    const dip = (x, z) => { for (let k = 1; k < 8; k++) { const t = k / 8; if (Math.abs(H(Q.x + (x - Q.x) * t, Q.z + (z - Q.z) * t) - y0) > 2) return true; } return false; };
    for (let r = 30; r >= 9; r -= 3) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
      const x = Q.x + Math.sin(d + da) * r, z = Q.z + Math.cos(d + da) * r;
      if (Math.abs(H(x, z) - y0) > 2 || dip(x, z) || rt.world.walkable?.(x, z) === false) continue;
      if (wb && wb(Q, 0, { x, z })) continue;
      return { x, z };
    }
    return base(rt, P, d);
  };
}
// 11/28 07:45 クラウド 紀州の持ち主（K582）：寄せ口を替えた後も act bot（描かず --mobile）で続きの5段が百秒（竹藪の物見・火薬の蔵・北の木戸は〔失〕）・一戦1008〜1080秒。
//   POSLOG で太田城と同じく、9〜10人の組を崩しても段の決めの数（四十人）まで新手が七十 m 先に湧き、湧いた新手も城の崩れに巻かれて逃げた。
//   寄せた組を崩せば済む段にし（新手を湧かせない）、竹藪の物見・蔵の番は本人へ寄せる（段の数・敵の数は同じ）
MORE.t04a_sengokubori.noRefill = true;
for (const i of [0, 3]) MORE.t04a_sengokubori.rows.filter((r) => r.fight)[i].fight.foes[0].hunt = true;
// 12/12 14:50 UTC クラウド紀州（act bot 1441 533秒〔失〕K780：続きの段で本人が本丸の門の内 (-3,8) に命百のまま四十秒突き続け討1・寄せが届かず
//   「持ち場の務めを果たせず」）：寄せない残りの段（土橋の下の水の手・北の木戸の落ちる者）も本人へ寄せる（hunt・岩石城の落人と同じく出て四十秒は崩れない）。段の数・敵の数・強さは同じ・?k1212sghunt=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212sghunt=0\b/.test(location.search || ''))) for (const r of MORE.t04a_sengokubori.rows.filter((r) => r.fight)) { const f = r.fight.foes[0]; if (f && !f.hunt) Object.assign(f, { hunt: true, noRout: 40 }); }
// 12/25 16:40 UTC クラウド 紀州の一時間の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」）：act bot --mobile 1631 の二戦で、本丸の門の段の間に続きの五段が
//   十一〜四十八秒ごとに〔済〕（水の手 19・31秒・火薬の蔵 19・38秒・北の木戸 11秒）。→太田・一宮と同じく五段を三段に束ねる：水の手の城兵は竹藪の物見の段の二の寄せ、
//   火薬の蔵の番は二の丸の裏の鉄砲組の段の二の寄せ（先の組を崩せばすぐ出る・台詞を足す）。敵の数・強さ・寄せ方は同じで、印は二つ減る。刻限は百四十秒。?k1225sg2=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225sg2=0\b/.test(location.search || ''))) {
  const R = MORE.t04a_sengokubori.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  const join = (a, b, who, line) => { const f = R[fi[a]].fight, g = R[fi[b]].fight; f.later = [...(f.later || []), { t: 30, whenClear: true, say: [who, line], foes: g.foes }]; f.limit = f.max = 140; };
  join(0, 1, '堀秀政', '物見は崩れた。土橋の下の水の手を城兵が守っておる。追い払え！');
  join(2, 3, '筒井順慶', '鉄砲は黙った。火薬の蔵に番の組がおる。蔵に火を入れさせるな！');
  MORE.t04a_sengokubori.en.push(['物見は崩れた。土橋の下の水の手を城兵が守っておる。追い払え！', 'The scouts are broken. Defenders hold the water supply below the bridge. Drive them off!'], ['鉄砲は黙った。火薬の蔵に番の組がおる。蔵に火を入れさせるな！', 'The guns are silent. A guard squad holds the powder store. Do not let them fire it!']);
  for (const i of [fi[3], fi[1]]) R.splice(i - 1, 2);   // 束ねた段とその前の休みを外す（後ろから）
}
// 11/28 07:00 クラウド 紀州の持ち主（K582 流れの崩れ）：太田城も開城の後の続きの段4つが act bot（携帯の見なし・描かず）2本とも全部百秒の打ち切り
//   （469→569・576→676・682→780・786→886秒）で、一戦が886秒に延びた。寄せが城の中・水の向こうから出て本人（北の土橋）へ届かない。
//   千石堀と同じく本人と同じ高さ・塀を挟まない所から、しかも水に浸かっていない所から寄せる（段の数・敵の数は同じ）
MORE.t04b_ota.fromAt = (rt, P, d) => {
  const wy = rt.flags?.waterY, H = (x, z) => rt.world.heightAt(x, z);
  const y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
  for (let r = 30; r >= 12; r -= 3) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
    if (Math.abs(H(x, z) - y0) >= 4 || (wy != null && H(x, z) < wy + 0.3) || Math.max(Math.abs(x), Math.abs(z)) < 26) continue;
    if (wb && wb(P, 0, { x, z })) continue;
    return { x, z };
  }
  return MORE.t07_ganjaku.fromAt(rt, P, d);
};
// 07:10 の POSLOG：寄せ口を替えても4段とも百秒。開城の後の組は5〜7人で、段の決めの数（四十人）に届くまで新手が百二十 m 先に湧き、
//   湧いた新手も城の崩れに巻かれてすぐ逃げ散る（469〜860秒の記録で新手9組のうち7組が「逃」）。開城の後の残りの組なので、
//   樫井と同じく寄せた組を崩せば済む段にし（新手を湧かせない）、人夫を襲う組・血気の者は本人へ寄せる。段の数・敵の数は同じ
MORE.t04b_ota.noRefill = true;
for (const i of [2, 3]) MORE.t04b_ota.rows.filter((r) => r.fight)[i].fight.foes[0].hunt = true;
// 12/12 21:10 UTC クラウド紀州（20:25 の [未]・act bot 686秒 K780〔失〕：開城の後の続きの段「使者の道をふさぐ血気の雑賀衆」で本人は (40,-50) に命百のまま討0、百秒の打ち切り）：
//   開城の後は城の崩れに巻かれて寄せた組がすぐ逃げ散り（07:10 の POSLOG と同じ形）、本人へ届く前に居なくなる回がある→ 千石堀（k1212sghunt）・岩石城の落人と同じく、
//   本人へ寄せる二組（人夫を襲う組・血気の者）は出て四十秒は崩れない（noRout 40）。段の数・敵の数・強さは同じ・?k1212otr=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212otr=0\b/.test(location.search || ''))) for (const i of [2, 3]) MORE.t04b_ota.rows.filter((r) => r.fight)[i].fight.foes[0].noRout = 40;
// 12/25 13:20 UTC クラウド 紀州の一時間の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」・act bot 1256：開城の後の続きの四段が 536→546→552→562→568→578→584→594秒と十秒ごとに〔済〕）：
//   描かずの当て（prototype/tools/_ota_morprobe.mjs）で、四組（七・八・六・七人）がみな兵の上限で二人ずつに削られて立ち、本人の四十〜五十m 先で味方に討たれて済んでいた（本人の討0）。
//   千石堀の段6・7（k1225s67pop）と同じく上限で削らない（capKeep＝元の人数）。四組とも本人へ寄せ、出て四十秒は崩れない（千石堀 k1212sghunt と同じ）。数と強さは元の作りどおり・?k1225otck=0 で前
// 12/25 16時 UTC クラウド 紀州の一時間の持ち主（K1497 の残り・act bot 1337：上限で削らなくなった後も続きの四段は一段十二〜十五秒で〔済〕・感想「ちょっと簡単すぎるかも」）：
//   小牧の続きの段（11/29 S1A8→S2A11）と同じく、待ちでなく斬り合いで延ばす。開城に従わぬ者が残って抗った段なので、
//   四組を七・八・六・七人→十一・十二・十一・十二人に（侍と足軽を足す・向きと段の数は同じ）。一組ずつ出るので兵の上限（携帯 約250）は越えない・?k1225otn=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225otn=0\b/.test(location.search || ''))) MORE.t04b_ota.rows.filter((r) => r.fight).forEach((r, i) => { const f = r.fight.foes[0]; if (f) f.list = parse(['S2A5G4', 'S3A9', 'S2A9', 'S3A9'][i] || 'S2A8'); });
// 12/25 16:10 UTC 同（act bot 1557：数を足しても続きの四段は 33・14・16・14秒／17・13・10・11秒で〔済〕・本人の討は一段一〜二人）：寄せの組は本人の四十m 先で味方の寄せ手に削られて済んでいた。
//   千石堀の逆寄せ（k1225sgwv2）・天王寺の組と同じく、本人でない者の刃は二割五分だけ受ける（共通の takeNonPlayer）。あわせて河田（K1497）と同じく続きの段の〔済〕の印は終いの段だけに（quietWin）。?k1225ottn=0 で前
// 12/25 16:15 UTC 同（K1497）：千石堀も城の落ちた後の続きの五段と逆寄せで〔済〕の印が十〜三十秒ごとに続く→ 岩石城・太田と同じく続きの段の〔済〕は終いの段だけに（quietWin・数と強さは同じ）。?k1225sgqw=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225sgqw=0\b/.test(location.search || ''))) MORE.t04a_sengokubori.quietWin = true;
// 12/25 22:15 UTC クラウド 紀州の一時間の持ち主（K1497・16:31 の【未】：五段を三段に束ねた後も、印の出る終いの北の木戸の段が act bot 1641 で十四〜十五秒で明ける）：
//   八王子（k1225t11hb）・太田（k1225ottn）と同じく ①落ちる者の後から行人の殿が木戸へ戻って来る二の寄せ（侍一・足軽四・弓二＝推定・本人へ寄せる・先の組を崩すか三十秒目）
//   ②続きの段の寄せの兵は本人でない者の刃を二割五分だけ受ける（共通の takeNonPlayer）。段の数・刻限は同じ・?k1225sgkd=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225sgkd=0\b/.test(location.search || ''))) {
  const SG = MORE.t04a_sengokubori, last = [...SG.rows].reverse().find((r) => r.fight)?.fight;
  SG.takeNonPlayer = 0.25;
  if (last) {
    last.later = [...(last.later || []), { t: 30, whenClear: true, say: ['中村一氏', '行人の殿が、木戸へ戻って来るぞ！'], foes: [{ name: '木戸の殿', list: parse('S1A4B2'), hunt: true, noRout: 40, dir: last.foes[0]?.dir }] }];
    SG.en.push(['行人の殿が、木戸へ戻って来るぞ！', 'The Gyonin rearguard is coming back to the gate!'], ['木戸の殿', 'Gate rearguard']);
  }
}
if (!(typeof location !== 'undefined' && /[?&]k1225ottn=0\b/.test(location.search || ''))) Object.assign(MORE.t04b_ota, { takeNonPlayer: 0.25, quietWin: true });
if (!(typeof location !== 'undefined' && /[?&]k1225otck=0\b/.test(location.search || ''))) for (const r of MORE.t04b_ota.rows.filter((r) => r.fight)) { const f = r.fight.foes[0]; if (!f) continue; f.capKeep = (f.list || []).reduce((a, e) => a + (e.n || 1), 0) || 8; if (!f.hunt) Object.assign(f, { hunt: true, noRout: 40 }); }
// 12/25 16:20 UTC クラウド 紀州の一時間の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」・13:45 の【未】）：capKeep の後も act bot 1337 で開城の後の続きの四段が
//   474→486→492→507→513→522→528→542秒と一段十二〜十五秒で〔済〕（印が四つ続く）。→一宮・岩石城と同じく四段を二段に束ねる：南の水際の柵は小舟の段の二の寄せ、
//   血気の者は人夫を襲う組の段の二の寄せ（先の組を崩せばすぐ出る・台詞を足す）。敵の数・強さ・寄せ方は同じで、印は二つ減り一段に骨を折る量が倍に。刻限は百四十秒。?k1225ot2=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225ot2=0\b/.test(location.search || ''))) {
  const R = MORE.t04b_ota.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  const join = (a, b, who, line) => { const f = R[fi[a]].fight, g = R[fi[b]].fight; f.later = [...(f.later || []), { t: 30, whenClear: true, say: [who, line], foes: g.foes }]; f.limit = f.max = 140; };
  join(0, 1, '蜂須賀正勝', '舟の鉄砲は黙った。南の水際の柵に拠る組を追い払え！');
  join(2, 3, '中村一氏', '人夫は無事じゃ。使者の道に血気の者が立つ。退けよ！');
  MORE.t04b_ota.en.push(['舟の鉄砲は黙った。南の水際の柵に拠る組を追い払え！', 'The boat guns are silent. Drive off the squad at the south waterside palisade!'], ['人夫は無事じゃ。使者の道に血気の者が立つ。退けよ！', "The laborers are safe. Hotheads block the envoy’s road. Drive them off!"]);
  for (const i of [fi[3], fi[1]]) R.splice(i - 1, 2);   // 束ねた段とその前の休みを外す（後ろから）
}
// 12/05 18:20 UTC クラウド 紀州の持ち主（K582 一戦4〜7分）：せっかち bot --mobile 千石堀 582秒（本丸の門の段の後、続きの段が 407→582秒）・太田も★「7分を超えた」。
//   樫井・河田・信貴と同じく続きの段を戦の 415秒までに収める（本人が早く進めば続きの段はそのまま・長引いた回だけ減らす。段と敵の数・強さは同じ）
// 12/12 10:10 UTC クラウド 紀州の持ち主（K804 kaito 12/07「4〜7分なんて決めてないよ。15分くらいでいい」＝4〜7分の物差しは撤廃・戦ごとに縮めない）：
//   act bot --mobile 1007 太田 602秒（10分）・続きの段四つのうち三つだけ〔済〕（415秒の詰めで一つ落ちていた）→ 詰めを外し、続きの段は四つとも本人が戦う（段と敵の数・強さは同じ）。?t04end=old で前
if (typeof location !== 'undefined' && /[?&]t04end=old/.test(location.search)) MORE.t04b_ota.endBy = 415;
// 11/28 07:20 UTC クラウド 山中の持ち主（K582・K658）：act bot --mobile 2本（980・930秒）で続きの五段が五つとも百秒の打ち切りまで延び、
//   bot の打ち切り1080秒まで百秒しか余らない。山中城も畝堀・塀・曲輪の段差が多く、寄せが塀の向こう・堀の底から出る→岩石城と同じく本人と同じ高さ・塀を挟まない所から寄せ、
//   一段八十秒で切る（段の数・敵の数・強さは同じ）
MORE.t09_yamanaka.fromAt = MORE.t07_ganjaku.fromAt;
// 11/28 21:05 UTC クラウド 山中の持ち主（K582 流れの崩れ）：act bot --mobile 2遊び（588・654秒 達成）で続きの段の行き先が「堀底の伏兵」（405・408秒）・「坂の侍」（462秒）とも
//   歩けない地面（障子堀の底・二の丸の切岸）に立った。岩石城の手は高さ四m 差まで許すので、深さ二〜三m の畝堀の底が選ばれていた
//   →山中城は同じ高さ（二m 内）で歩ける地面だけから寄せ、無ければ岩石城の手。段の数・敵の数・強さは同じ
MORE.t09_yamanaka.fromAt = (rt, P, d) => {
  // 続きの各段では本人が移動している。開始時の位置を使うと、今の高さと別の曲輪を照らして敵が壁や堀の向こうに出る。
  P = rt.player?.u?.pos || P;
  const W = rt.world, y0 = rt.player?.u?.pos?.y ?? W.heightAt(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
  for (let r = 30; r >= 6; r -= 3) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
    if (Math.abs(W.heightAt(x, z) - y0) >= 2) continue;
    let ok = true;
    for (let i = 1; i <= 4 && ok; i++) {
      const t = i / 4, sx = P.x + (x - P.x) * t, sz = P.z + (z - P.z) * t;
      ok = W.walkable(sx, sz) !== false && Math.abs(W.heightAt(sx, sz) - y0) < 2;
    }
    // 組の中心だけでなく、隊列の端も切岸や堀に掛からない所を選ぶ。
    for (let ox = -4; ox <= 4 && ok; ox += 2) for (let oz = -4; oz <= 4 && ok; oz += 2) {
      ok = W.walkable(x + ox, z + oz) !== false && Math.abs(W.heightAt(x + ox, z + oz) - y0) < 2;
    }
    if (!ok || (wb && wb(P, 0, { x, z }))) continue;
    return { x, z };
  }
  return { x: P.x, z: P.z };
};
// 11/28 08時 クラウド 八王子の持ち主：八王子は深沢山の頂の本丸（柵で囲む）で勝つので、続きの段「山下曲輪の外の物見」が本丸の東の八十七m 先 (-9,-120) に出て、
//   act bot --mobile（高・描かず）で本人が本丸の西の塀際 (-96,-129) から進めず（566秒★★）、百秒の打ち切りで済になった。岩石城・千石堀と同じく本人と同じ高さ・塀を挟まない所から寄せる
MORE.t11_hachioji.fromAt = MORE.t07_ganjaku.fromAt;
// 同じ持ち主（K582 一戦4〜7分）：act bot --mobile 6本で本筋は420〜480秒に済み、続きの二段がほぼ毎回百秒の刻限まで延びて604〜738秒。小牧・山崎と同じく一段を二十五秒で切る（段の数・敵は同じ）
MORE.t11_hachioji.limit = 25;
// 11/28 13時 UTC クラウド 八王子の持ち主（K658 一戦15分・待ちで延ばさず出来事ごとの達成）：上の二十五秒は K658 に背いた縮め（小牧の持ち主のしくじりの帳と同じ）。
//   二十五秒では物見と斬り合う前に段が切れる→小牧・山崎と同じく一段六十秒・新手を湧かせず寄せた組を崩せば済み・刻限は退いて済み。段の数・敵は同じ
MORE.t11_hachioji.limit = 60;
MORE.t11_hachioji.noRefill = true;
MORE.t11_hachioji.timeoutWin = true;
// 11/28 09:20 UTC 同じ持ち主（K582）：_t11_foes.mjs（--mobile・描かず）で物見8人は本人（本丸の西 -104,-152）の五十八m 北 (-86,-97) に出て、二十秒で二十m しか寄らず、
//   段が切れる前に城の崩れで逃げた（本人の刃が一度も届かない）。物見の組は本人を狙って寄せる（山崎の槍の組と同じ手）。鉄砲組は本人の二十m 内に出るので寄せない。段の数・敵は同じ
MORE.t11_hachioji.rows.filter((r) => r.fight)[0].fight.foes[0].hunt = true;
// 12/25 03時 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 0244 の二戦目 932秒〔失〕K780：続きの段「搦手の坂で上杉勢を阻む城兵を討て」で本人が印 (-87,-143) の六m に着いたが、
//   搦手の守り四人は出て十四秒で頂の落ちた崩れに巻かれて逃げ散り、本人は命百のまま討0で『持ち場の務めを果たせず』）：岩石城 12/24 と同じ根。
//   続きの段の組を全部「出て四十秒は崩れない」にし、鉄砲組（松木曲輪・二十m 内に出る）の他は本人へ寄せる（段の数・敵の数・強さは同じ・?k1225t11hr=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1225t11hr=0\b/.test(location.search || ''))) MORE.t11_hachioji.rows.filter((r) => r.fight).forEach((r, i) => { const f = r.fight.foes[0]; if (f) Object.assign(f, { noRout: f.noRout || 40 }, i === 1 ? {} : { hunt: true }); });
// 12/25 11時 UTC クラウド 八王子の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」）：act bot --mobile 描かず 1140 で、落城の後の続きの段が六〜三十三秒ごとに〔済〕
//   （社の物見 16秒・松木曲輪 15秒・搦手の坂 24秒・小宮曲輪 11秒）。山中・岩石城（K1225ym3・GAN65）と同じく、六段を四段に束ねる：松木曲輪の鉄砲組は社の段の二の寄せ、
//   狩野一庵の手は搦手の坂の段の二の寄せ（先の組を崩せば来る・台詞は同じ）。敵の数・強さ・寄せ方は同じで、一段に骨を折る量が倍に。刻限は九十秒に（退いて済みは同じ）。?k1225t11j=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225t11j=0\b/.test(location.search || ''))) {
  const R = MORE.t11_hachioji.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  const join = (a, b, who, line) => { const f = R[fi[a]].fight, g = R[fi[b]].fight; f.later = [...(f.later || []), { t: 30, whenClear: true, say: [who, line], foes: g.foes }]; };
  join(0, 1, '上杉景勝の郎党', '松木曲輪の方で、鉄砲の音が続く。撃つ組を討て！');
  join(2, 3, '上杉景勝の郎党', '小宮曲輪に、狩野一庵の手がまだ籠っておる！');
  for (const i of [fi[3], fi[1]]) R.splice(i - 1, 2);   // 束ねた段とその前の休みを外す（後ろから）
  MORE.t11_hachioji.limit = 90;
}
// 12/25 17時 UTC クラウド 八王子の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる・一戦に数回まで」）：束ねた後も本筋の印（山下・御主殿・金子丸・高丸・本丸・中山ほか）に
//   続きの四段の〔済〕が三十秒ごとに足され、一戦の印が十を越えた。岩石城・千石堀・太田・河田と同じ共通の quietWin で、続きの段は終いの段だけ〔済〕・前の三段は勝てば黙って次の札へ
//   （段・敵の数・強さ・刻限は同じ・?k1225t11qw=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1225t11qw=0\b/.test(location.search || ''))) MORE.t11_hachioji.quietWin = true;
// 同じ回（act bot --mobile 描かず 1722：印の出る終いの段『北の山道を檜原へ落ちる城兵を止めよ』が七秒で明け、印の一つが骨を折らずに出た）：
//   城代 横地監物は供を付けて檜原へ落ちた（docs/battle_refs/t11_hachioji.md）。先の組を崩すか三十秒目に、横地の供の殿（侍一・足軽四・弓二＝推定）が道を戻って打ち掛かる
//   （松木・一庵の束ねと同じ whenClear の二の寄せ・刻限は同じ九十秒・?k1225t11hb=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1225t11hb=0\b/.test(location.search || ''))) {
  const T11 = MORE.t11_hachioji, last = [...T11.rows].reverse().find((r) => r.fight)?.fight;
  if (last) {
    last.later = [...(last.later || []), { t: 30, whenClear: true, say: ['真田昌幸の郎党', '横地の供の殿が、道を戻って来るぞ！'], foes: [{ name: '横地の供の殿', list: parse('S1A4B2'), hunt: true, noRout: 40, dir: last.foes[0]?.dir }] }];
    T11.en.push(['横地の供の殿が、道を戻って来るぞ！', "Yokochi’s rearguard is turning back down the path!"], ['横地の供の殿', "Yokochi’s rearguard"]);
  }
}
// 09:40 同じ持ち主：寄せても本人は本丸の柵の内、物見は柵の外（botDbg に W）で、二十五秒の内に口を回り切れなかった。本丸は狭く、十四m より外は柵の外になり
//   岩石城の寄せ方では選べる所が無く、五十m 先の外へ落ちていた。本人の十二m〜六m の柵を挟まない所、無ければ本丸の口の内 (-72,-135) から寄せる（口から駆け込む形）
MORE.t11_hachioji.fromAt = (rt, P, d) => {
  const H = (x, z) => rt.world.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
  if (Math.hypot(P.x + 81, P.z + 136) > 30) return MORE.t07_ganjaku.fromAt(rt, P, d);   // 本丸の外なら今まで通り
  for (const r of [12, 9, 6]) for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
    if (Math.abs(H(x, z) - y0) >= 3 || (wb && wb(P, 0, { x, z }))) continue;
    return { x, z };
  }
  return { x: -72, z: -135 };
};
// 12/05 18時 UTC クラウド 八王子の持ち主（流れの崩れ・旅の紙 261行の残り）：社の陰・松木曲輪の段は、K153 の見えない所の選び（hideFrom0 は六十m まで回す）が
//   本人の三十七〜四十m 先の、頂に構えた味方の群れの中を返し、寄せた組が本人の刃の届く前に味方に討たれて段が済んでいた。
//   選んだ所が本人から二十六m より遠いか、十m 内に味方が四人より多い時だけ、本人の十〜二十二m の同じ高さ・塀を挟まず・味方の少ない所へ戻す。数・強さ・段の数は同じ
MORE.t11_hachioji.clampFrom = (rt, p) => {
  const PU = rt.player?.u;
  if (!PU?.alive || !p) return p;
  const H = (x, z) => rt.world.heightAt(x, z), y0 = PU.pos.y, wb = rt.army?.wallBetween?.bind(rt.army);
  const al = [];
  for (const g of rt.army?.groups || []) if (g.team === PU.team && g.count) for (const u of g.units || []) if (u.alive && u !== PU) al.push(u.pos);
  const near = (x, z) => { let n = 0; for (const q of al) if (Math.abs(q.x - x) < 10 && Math.abs(q.z - z) < 10 && Math.hypot(q.x - x, q.z - z) < 10) n++; return n; };
  if (Math.hypot(p.x - PU.pos.x, p.z - PU.pos.z) <= 26 && near(p.x, p.z) <= 4) return p;
  let best = null, bn = 1e9;
  const a0 = Math.atan2(p.x - PU.pos.x, p.z - PU.pos.z);
  for (const r of [16, 20, 12, 22, 10]) for (let k = 0; k < 16; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8), x = PU.pos.x + Math.sin(a) * r, z = PU.pos.z + Math.cos(a) * r;
    if (rt.world.walkable?.(x, z) === false || Math.abs(H(x, z) - y0) >= 3) continue;
    try { if (wb && wb(PU.pos, 0, { x, z })) continue; } catch (e) { continue; }
    const n = near(x, z);
    if (n < bn) { bn = n; best = { x, z }; if (n <= 1) return best; }
  }
  return best || p;
};
// 同じ回：act bot --mobile 描かず（1秒ごとの記録）で、続きの一段目「社の陰の物見」は印が出てから組が立つまで十四〜二十二秒、何も起きなかった。
//   本丸は狭く、本人の六〜十二m はどこも画面の内なので、K153 の「画面から外れるまで待つ」が上限の二十秒まで待っていた→八王子の続きの段は四秒で立てる（鳥取と同じ waitMax）
MORE.t11_hachioji.waitMax = 4;
// 12/26 05時 UTC クラウド 八王子の持ち主（K658 一戦12〜18分：act bot --mobile 描かず --speed=4 0534 の二戦目＝本筋が九百八十秒まで延び、続きの四段で千二百五十三秒＝二十一分）：
//   本丸が落ちたのが十四分（八百四十秒）を過ぎた時は、続きの段を出さずにそこで勝ちとする（始まった続きは最後まで・段・敵・刻限は同じ・?k1226t11ct=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1226t11ct=0\b/.test(location.search || ''))) MORE.t11_hachioji.only = (rt) => rt.flags.k652m === 'on' || rt.t < 840;
MORE.t09_yamanaka.limit = 80;
// 11/28 15:10 UTC クラウド 山中の持ち主（K582 流れの崩れ）：携帯 せっかち bot 365秒、続きの段「出丸から撃つ鉄砲組」で寄せた組を崩した後、段の決めの数まで
//   新手の鉄砲組が出丸の塀の上（歩けない地面）に湧き、本人のピンが届かず八十秒の打ち切りで〔失〕（394・401秒 行けず）。八王子・千石堀と同じく
//   寄せた組を崩せば済む段にし（新手を湧かせない）、刻限が来たら残りは退いて済み。段の数・寄せる敵の数・強さは同じ
MORE.t09_yamanaka.noRefill = true;
MORE.t09_yamanaka.timeoutWin = true;
// 12/12 22:35 UTC クラウド 山中の持ち主（act bot --mobile 描かず 546秒〔失〕：続きの段「岱崎の鉄砲組」が、K153 の見えない所の選び（hideFrom0）で
//   本丸の本人より六〜七m 下の口の外 (24,-67)・(55,-103) に立ち（POSLOG：y-6・y-7）、本人は口 (26,-84) で四十秒詰まって届かず、八十秒の刻で K780 の負け）
//   →選んだ所が本人と三m 以上高さが違うか塀を挟む時は、上の fromAt（同じ高さ・塀を挟まない六〜三十m）へ戻す。見つからなければ選んだ所のまま。?k1212yc=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212yc=0\b/.test(location.search))) MORE.t09_yamanaka.clampFrom = (rt, p) => {
  const PU = rt.player?.u;
  if (!PU?.alive || !p) return p;
  const wb = rt.army?.wallBetween?.bind(rt.army);
  let bad = Math.abs(rt.world.heightAt(p.x, p.z) - PU.pos.y) >= 3;
  if (!bad && wb) { try { bad = !!wb(PU.pos, 0, { x: p.x, z: p.z }); } catch (e) { bad = false; } }
  if (!bad) return p;
  const q = MORE.t09_yamanaka.fromAt(rt, PU.pos, Math.atan2(p.x - PU.pos.x, p.z - PU.pos.z));
  return q.x === PU.pos.x && q.z === PU.pos.z ? p : q;
};
// 堀底や坂の守りは出てきて戦う。届かない持ち場で刻限を待たせない。
for (const i of [1, 2, 3, 4]) MORE.t09_yamanaka.rows.filter((r) => r.fight)[i].fight.foes[0].hunt = true;
// 12/05 05:30 UTC クラウド 山中の持ち主（流れの崩れ）：act bot 描かず 628秒 達成で、続きの段「門の打って出」の印に着いても六秒何も無い★★（538秒・honmaru）。
//   寄せた組が落城の崩れに巻かれて出た所で崩れかけ、本人へ寄らずに下がっていた→本人を狙う四段の組は、出てから三十秒は崩れない（b_depth の spec.noRout）。数・強さは同じ
for (const i of [1, 2, 3, 4]) MORE.t09_yamanaka.rows.filter((r) => r.fight)[i].fight.foes[0].noRout = 30;
// 12/25 07時 UTC クラウド 山中の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」）：act bot --mobile 0654 の二戦で、本丸の後の続きの五段が九〜三十秒ごとに〔済〕を出し
//   （北の丸の門 9秒・三島 17〜21秒）、一戦の印が十二。→五段を三段に束ねる：北の丸の門の組は堀底の段の二の寄せ、三島へ落ちる組は二の丸の坂の段の二の寄せ（先の組を崩せば来る）。
//   敵の数・強さ・寄せ方は同じで、一段に骨を折る量が倍になり、印は十に。二つ寄せる段は刻限を百十秒に。?k1225ym3=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225ym3=0\b/.test(location.search || ''))) {
  const R = MORE.t09_yamanaka.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  const join = (a, b, who, line) => { const f = R[fi[a]].fight, g = R[fi[b]].fight; f.later = [...(f.later || []), { t: 30, whenClear: true, say: [who, line], foes: g.foes }]; };
  join(1, 2, '一柳直末の郎党', '北の丸の門からも打って出たぞ！　押し返せ！');
  join(3, 4, '宮部継潤', '落ちる者が三島の方へ行く。止めよ！');
  for (const i of [fi[4], fi[2]]) R.splice(i - 1, 2);   // 束ねた段とその前の休みを外す（後ろから）
  MORE.t09_yamanaka.limit = 110;
}
// 11/28 クラウド 山崎の持ち主（K658 一戦15分・K582）：act bot --mobile 2本（1312・1263秒）で続きの三段が百秒の刻限まで延び（天王山の腹は2本とも百秒）、
//   大返し7分＋追撃6分半で21分。続きの段は六十秒で切り、槍の二組（天王山の腹・竹藪の殿）は本人へ寄せる。鉄砲の組（淀川の堤）は寄せない（信貴山と同じ訳）。段の数・敵は同じ
MORE.t01_yamazaki.limit = 60;
// 11/28 10:20 UTC クラウド山崎の持ち主（K658 一戦15分・K582）：act bot --mobile 2戦（1110・1151秒）で続きの三段が三つとも六十秒の刻限まで延びた（寄せた組を崩しても新手が湧き直す）。
//   樫井と同じく新手を湧かせず、寄せた組を崩せば済む段に（達成が見える）。刻限が来たら残りは退いて済み（timeoutWin）。段の数・敵は同じ
MORE.t01_yamazaki.noRefill = true;
MORE.t01_yamazaki.timeoutWin = true;
// K1903（12/31・描かず act 12 本の記録）：勝った時がもう十五分（900 秒）を過ぎていれば、続きの段は出さずにそのまま締める。
//   過ぎた時は続きの三段の内 最後の「竹藪の殿」だけが出て、百二十m 先に組まれた殿は本人へ着く前に味方が討ち切り、残りがまた百二十m 先に組まれるので、
//   本人は敵の居ない野に 30〜100 秒立たされていた。敵の数・強さと本筋の七段は同じ。早く勝った時は前のまま三段。?k1903d=0 で前
if (!/[?&]k1903d=0(&|$)/.test(globalThis.location?.search || '')) MORE.t01_yamazaki.only = (rt) => rt.t < 900;
// 11/29 10:25 UTC クラウド 長久手の持ち主（K582）：せっかち bot --mobile で「退く道の後ろに付く榊原の手」が〔失〕（495→561秒）。本人がその場で斬り合っていても
//   b_depth の「六歩動かず四十五秒」で段が切れ、敵が四割より多く残ると〔失〕になった（act bot も同じ段が64秒の同じ切れで、討ち減らしが足りて〔済〕）。
//   退く段の追手は、刻が来たら追いを諦めて退いて済み（timeoutWin・本人の落ち度でない〔失〕を出さない）。追う二組は本人へ寄せる。段の数・敵は同じ
MORE.t03b_nagakute.timeoutWin = true;
// 細ヶ根で追手を崩した後に同じ組が湧き直すと、退路で戦い続けることになる。
// 鉄砲を含む旗本は本人だけを狙わせず、落ち武者や殿にも向かわせる。
MORE.t03b_nagakute.noRefill = true;
MORE.t03b_nagakute.rows.filter((r) => r.fight)[0].fight.foes[0].hunt = true;
// 12/05 08:25 UTC クラウド 長久手の持ち主（K582）：act bot --mobile 0802 の469秒、この段で本人が細ヶ根 (−138,5) で榊原の手十二人（hunt）に囲まれ、
//   命 94→37 を三秒で失って倒れた（傷の七割が榊原の手114）。本筋の退く段は本人への刃 0.55 なのに、続きの段の組は既定 0.62 で十二人が一度に寄る→
//   この組の刃を退く段と同じ並み（0.45）に。数・寄せ（hunt）・台詞は同じ
MORE.t03b_nagakute.rows.filter((r) => r.fight)[0].fight.foes[0].dmg = 0.45;
// 12/12 16:40 UTC クラウド 長久手の持ち主（K582）：act bot --mobile 1235 の二遊び目 636秒で倒れた（★★）。この組の鉄砲三挺も本人へ寄せる（hunt）ため、
//   十〜十三 m まで詰めて二秒おきに 15〜21 を撃ち続けた（受けた傷 鉄砲62）。小牧の「木立の鉄砲」と同じく、鉄砲は寄せない別の手に分けて仏ヶ根の側の後ろから撃たせる。
//   槍と侍（S3A8）は今まで通り本人へ寄せる。数（十四）・刃・台詞・刻限は同じ。?k1212ng=0 で前
if (typeof location === 'undefined' || !/[?&]k1212ng=0(&|$)/.test(location.search)) {
  const f0 = MORE.t03b_nagakute.rows.filter((r) => r.fight)[0].fight;
  f0.foes[0].list = parse('S3A8');
  f0.foes.push({ name: '旗本の先手の鉄砲', list: parse('G3'), dir: 0.5 });
  MORE.t03b_nagakute.en.push(['旗本の先手の鉄砲', 'Guard vanguard gunners']);
}
// 12/19 クラウド 長久手の持ち主（天王寺の関所 ✕：最後の段 422〜798秒で百m 内の敵 中央7・敵が少ない時間 81%・全体 50%）：
//   細ヶ根に着いた後の続きの三段が十二〜十四人ずつの「ちょびちょび」だった（K781「まとまった数で押し寄せる」）。
//   三段の槍と侍を四割ほど厚くする（榊原の手 S3A8→S4A12・旗本の先手 S3A8G3→S4A12G4・赤備え S3A6G3→S4A10G4）。刃・寄せ・台詞・刻限は同じ。?k1219ng=0 で前
if (typeof location === 'undefined' || !/[?&]k1219ng=0(&|$)/.test(location.search)) {
  const R = MORE.t03b_nagakute.rows.filter((r) => r.fight);
  if (R[0].fight.foes.length > 1) R[0].fight.foes[0].list = parse('S4A12');   // 鉄砲を分けた形（k1212ng）の時だけ
  R[1].fight.foes[0].list = parse('S4A12G4');
  R[2].fight.foes[0].list = parse('S4A10G4');
}
// 12/19 06時 UTC クラウド 長久手の持ち主（天王寺の関所：04:40 の描かずの跡で、続きの三段は五十m 内 9〜17人の斬り合いが十五人の線の上下・場の敵の多くは遠くに立つ）：
//   小牧の続きの段と同じく、先の組を崩した後（whenClear）に、同じ道の次の手を一つずつ本人へ寄せる（家康の追い討ちは榊原・大須賀・井伊・本隊と手を替えて続いた・長久手合戦記）。
//   刃は続きの段の既定のまま。段の数・刻限は同じ。?k1219ngl=0 で前
if (typeof location === 'undefined' || !/[?&]k1219ngl=0(&|$)/.test(location.search)) {
  const R = MORE.t03b_nagakute.rows.filter((r) => r.fight);
  const add = (i, t, who, line, en, name, nameEn, comp, dir) => {
    R[i].fight.later = [{ t, whenClear: true, say: [who, line], foes: [{ name, list: parse(comp), dir, hunt: true }] }];
    MORE.t03b_nagakute.en.push([line, en], [name, nameEn]);
  };
  add(0, 15, '池田勝入の郎党', '榊原の後ろから、大須賀の手も来るぞ', "Osuga’s men are coming behind Sakakibara’s.", '大須賀の後ろの手', "Osuga’s rear squad", 'S3A9', 0.6);
  add(1, 15, '森長可の郎党', '旗本の二の手じゃ。金扇の馬印が近いぞ', "The second guard band. The golden fan standard is close.", '旗本の二の手', 'Second guard band', 'S3A9', -0.5);
  add(2, 15, '堀秀政の郎党', '尾根から赤備えがもう一手下りる。構えよ', 'Another red-armored band is coming down the ridge. Stand ready.', '赤備えの二の手', 'Second red-armored band', 'S3A8', -0.4);
  // 12/19 06:20 UTC 同（描かずの跡 tl：620〜670秒 本人の百m 内の敵 0＝三段目の赤備え S4A10G4 が寄せず尾根の上に立ち、刻限まで来なかった）：
  //   二段目・三段目の槍と侍も一段目と同じく本人へ寄せ（hunt）、鉄砲は寄せない別の手に分ける（12/12 の鉄砲の撃ち続けの訳）。数は同じ
  for (const [k, name, en] of [[1, '旗本の先手の鉄砲', null], [2, '赤備えの鉄砲', 'Red-armored gunners']]) {
    const f = R[k].fight, q = f.foes[0], g = q.list.find((e) => e.type === 'gun');
    if (!g) continue;
    q.list = q.list.filter((e) => e.type !== 'gun'); q.hunt = true;
    f.foes.push({ name, list: [{ type: 'gun', n: g.n }], dir: (q.dir || 0) + 0.4 });
    if (en) MORE.t03b_nagakute.en.push([name, en]);
  }
}
// 11/28 08:30 UTC クラウド 小牧の持ち主（K582 一戦4〜7分）：act bot で本筋が514秒に済み、続きの三段（岩崎城の搦手・列の後ろ・竹藪）が163秒かかって677秒→上田・木津と同じく一段18秒まで（段の数・敵は同じ）
MORE.t03_komaki.limit = 18;
// 11/28 11時 UTC クラウド 小牧の持ち主（K658 一戦15分・待ちで延ばさず出来事ごとの達成）：上の十八秒は K658（K652② の十分より新しい）に背いた縮め。
//   十八秒では組と斬り合う前に段が〔失〕で切れる→山崎・戸次川と同じく一段六十秒・新手を湧かせず寄せた組を崩せば済み・刻限は退いて済み。槍の二組（搦手・竹藪）は本人へ寄せる。段の数・敵は同じ
MORE.t03_komaki.limit = 60;
MORE.t03_komaki.noRefill = true;
MORE.t03_komaki.timeoutWin = true;
MORE.t03_komaki.timeoutFlee = true;
MORE.t03_komaki.followPlayer = true;
for (const i of [0, 1, 2, 5]) MORE.t03_komaki.rows.filter((r) => r.fight)[i].fight.foes[0].hunt = true;
// 12/19 21:30 UTC クラウド 小牧の持ち主（act bot --mobile 2110 の935秒〔失〕K780：続きの段「列の後ろに付く徳川の鉄砲組」で本人が印 (200,122) に着いても
//   鉄砲組が寄らず撃っても来ず、命百のまま四十秒振り続けて「持ち場の務めを果たせず」で負けた＝4本に1本）→一宮・千石堀と同じく、寄せない残りの二段
//   （木立の鉄砲・列の後ろの鉄砲）も本人へ寄せる（hunt・出て四十秒は崩れない）。段の数・敵の数・強さは同じ。?k1219kmhunt=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1219kmhunt=0\b/.test(location.search || ''))) for (const r of MORE.t03_komaki.rows.filter((r) => r.fight)) { const f = r.fight.foes[0]; if (f && !f.hunt) Object.assign(f, { hunt: true, noRout: 40 }); }
// 12/05 16時 UTC クラウド 小牧の持ち主（K658 一戦15分・出来事ごとの達成）：act bot --mobile 1559 の2本で続きの六段のうち
//   大手の口 16秒・首実検の脇 11秒・竹藪 12秒（十四人が味方の手と一緒に十秒余りで崩れ、本人が斬り合う前に済む）。待ちでなく斬り合いで延ばす：
//   先の組を崩した後（whenClear）に、その場の次の手を一つずつ寄せる（岩崎城は城中残らず討死・長久手合戦記。草むらは徳川の伏せが二手）。段の数・刻限は同じ
{
  const fx = MORE.t03_komaki.rows.filter((r) => r.fight);
  const add = (i, t, who, line, en, name, nameEn, comp, dir) => {
    fx[i].fight.later = [{ t, whenClear: true, say: [who, line], foes: [{ name, list: parse(comp), dir, hunt: true }] }];
    MORE.t03_komaki.en.push([line, en], [name, nameEn]);
  };
  add(1, 22, '丹羽の侍', '二の丸から、まだ下りて来るぞ。城を枕に討死じゃ！', 'More are coming down from the second bailey. We die with the castle!', '二の丸の城兵', 'Second bailey defenders', 'S2A5', 0.6);
  add(2, 18, '池田元助', '残党の後ろに、まだ潜む者がおる。逃がすな', 'More are hiding behind the survivors. Do not let them escape.', '岩崎の残党の後ろ', 'Survivors behind', 'S1A6', -0.6);
  add(5, 18, '堀秀政', '奥にもう一手、伏せておった。構えよ', 'Another band was lying deeper in. Stand ready.', '草むらの奥の伏せ', 'Ambush deeper in the grass', 'S2A6', 0.7);
}
// 12/12 08:20 UTC クラウド 小牧の持ち主（K582）：act bot --mobile 0756 の608秒、『大手の口に踏みとどまる岩崎の城兵』（S3A12）に共通の敵の騎馬混ぜ（bhelp.js horseList・十二人以上の組の5%）で
//   馬上の一騎が入り、一太刀24ずつ四度で本人が倒れた（傷の四割が騎馬）。城に籠って門を守る城兵が馬に乗るのは場に合わない→岩崎城の城兵の組（搦手・大手の口・残党・木立の鉄砲と、その後の寄せ）は徒のまま（o.noCav）。数・強さ・寄せは同じ。?k1212nc=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212nc=0\b/.test(location.search))) {
  const fx = MORE.t03_komaki.rows.filter((r) => r.fight);
  for (const i of [0, 1, 2, 3]) for (const q of [...fx[i].fight.foes, ...(fx[i].fight.later || []).flatMap((w) => w.foes || [])]) q.list = q.list.map((e) => ({ ...e, o: { ...(e.o || {}), noCav: true } }));
}
//   同 11:20：act bot 3本とも「列の後ろに付く徳川の鉄砲組」が出た刻に〔済〕（0秒）。岩崎の道 (142,108) は南の見えない壁（z=120）の際で、
//   既定の出所（foeFrom）が壁の外に立ち、b_t03_komaki.js の「壁の外で攻めに出た敵の兵を去らせる」で生まれてすぐ消えていた
//   →岩石城の出所の手（本人と同じ高さ・塀を挟まない）に、壁の内（四方の壁から十 m 内）だけを足す。段の数・敵は同じ
MORE.t03_komaki.fromAt = (rt, P, d) => {
  const wd = wideOf('t03_komaki');
  const y0 = rt.player?.u?.pos?.y ?? rt.world.heightAt(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
  const inBox = (x, z) => Math.abs(x) <= 158 * wd - 22 && z >= -120 * wd + 20 && z <= 120 * wd - 22;
  for (let r = 40; r >= 14; r -= 4) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
    // 11/29 05時 UTC クラウド 小牧の持ち主（K582・K658）：act bot --mobile で「首実検の陣」「列の後ろの道」が出た刻に〔済〕（0秒・4戦に2戦）。出所 (19,96) は箱の内でも、
    //   組は出所から本人と反対の奥へ並ぶ（鉄砲の組の真ん中が二十 m 奥の (19,116)・後ろの列は z=140）→南の壁の外の掃除で生まれてすぐ消えた。奥行き四十五 m 先も壁の内の所だけ選ぶ
    const L = Math.hypot(x - P.x, z - P.z) || 1, bx = x + (x - P.x) / L * 45, bz = z + (z - P.z) / L * 45;
    if (!inBox(x, z) || Math.abs(bx) > 158 * wd - 8 || bz > 120 * wd - 8 || bz < -120 * wd + 8 || Math.abs(rt.world.heightAt(x, z) - y0) >= 4) continue;
    if (wb && wb(P, 0, { x, z })) continue;
    return { x, z };
  }
  return { x: Math.max(-158 * wd + 22, Math.min(158 * wd - 22, P.x - 12)), z: Math.max(-120 * wd + 20, Math.min(120 * wd - 54, P.z - 12)) };
};
// 12/12 15:20 UTC クラウド 小牧の持ち主（K582・act bot 1209／1415／1426 の「搦手から落ちる岩崎の城兵」「列の後ろの鉄砲組」で本人が南の壁 z=192 の際に命100で四十秒振り続け「持ち場の務めを果たせず」で負け）：
//   上の fromAt は壁の内を選ぶが、K153 の見えない所の探し（hideFrom0 の二の輪＝本人の周り七十六m・三の輪＝95〜185m）は fromAt を通らず、壁の外 (z>192) を返す。
//   b_t03_komaki.js の「壁の外で攻めに出た敵を去らせる」は今の段の組（dpNow）を外すので、組は壁の外に残り、本人は壁越しに振り続けた
//   →選んだ所を壁の内（四方の壁から二十二 m・南は組の奥行きの分四十 m）へ戻す（tokugawa_more.js boundedFrom の clampFrom）。数・強さ・寄せは同じ。?k1212cf=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212cf=0\b/.test(location.search))) MORE.t03_komaki.clampFrom = (rt, p) => {
  const wd = wideOf('t03_komaki');
  return { x: Math.max(-158 * wd + 22, Math.min(158 * wd - 22, p.x)), z: Math.max(-120 * wd + 20, Math.min(120 * wd - 40, p.z)) };
};
for (const i of [0, 2]) MORE.t01_yamazaki.rows.filter((r) => r.fight)[i].fight.foes[0].hunt = true;
// 12/24 19:50 UTC クラウド 山崎の持ち主（12/24 16:53 の act bot --mobile 1099秒〔失〕：続きの段は勝竜寺城の門前で始まり、既定の出所（三十〜九十m 先）が
//   城の堀・塀の向こうや戦場の北の際に当たって、本人は門前 (107〜124,-298) で命百のまま四十秒振り続け、池田・加藤の隊も『敵が遠く歩けず』で K780『持ち場の務めを果たせず』で負けた）：
//   一宮と同じく、今の本人の所から・歩ける所・同じ高さ・塀や堀を挟まない所から寄せ、淀川の堤の鉄砲組も本人へ寄せる（段の数・敵の数・強さは同じ）。?k1224ymfa=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1224ymfa=0\b/.test(location.search || ''))) {
  MORE.t01_yamazaki.fromAt = (rt, P, d) => MORE.t05_ichinomiya.fromAt(rt, P, d);
  MORE.t01_yamazaki.rows.filter((r) => r.fight)[1].fight.foes[0].hunt = true;
}
// 11/28 09時 クラウド 戸次川の持ち主（K582・K658）：act bot --mobile 4本（939〜1012秒）で退きの後の続きの五段が五つとも百秒の刻限まで延び、
//   4本で十段が〔失〕（寄せた組が浅瀬の向こう・林の中に湧き、本人へ来ない）。山崎と同じく一段六十秒で切り、槍の四組は本人へ寄せる。鉄砲の組（左の畑）は寄せない。段の数・敵は同じ
MORE.t06_hetsugi.limit = 60;
// 右の林は鉄砲を含む伏兵との交戦が続く。六十秒で戦闘中に失敗しないよう、この段だけ余裕を持たせる。
MORE.t06_hetsugi.rows.filter((r) => r.fight)[1].fight.limit = 90;
MORE.t06_hetsugi.rows.filter((r) => r.fight)[1].fight.max = 90;
// 左の畑の鉄砲組も遠くから撃つため、六十秒で交戦中に失敗しないよう余裕を持たせる。
MORE.t06_hetsugi.rows.filter((r) => r.fight)[2].fight.limit = 90;
MORE.t06_hetsugi.rows.filter((r) => r.fight)[2].fight.max = 90;
//   同 09:35：六十秒・寄せでも五段のうち三〜四段〔失〕（770〜860秒）＝紀州と同じく決めの数まで新手が湧き続け、寄せ口が川床・対岸に出る
//   →寄せた組を崩せば済む段（新手を湧かせない）にし、岩石城と同じく本人と同じ高さ（川床でない）・塀を挟まない所から寄せる
MORE.t06_hetsugi.noRefill = true;
// 前の追手を追って移動した後も、次の交戦と味方の加勢は本人のいる場所を基準にする。
MORE.t06_hetsugi.followPlayer = true;
// 12/05 クラウド matomo（Sanae の長の決め）：既定は K674（一戦10任務・退いた後も水際で戦う続きの段）。?hetsugi_stop=1 の時だけ要件書（hetsugigawa_spec_1109「島津は川向こうで止まる」）の形＝続きの段を出さず、西の岸に着いたら締める（kaito の見比べ用）
MORE.t06_hetsugi.only = () => !(typeof location !== 'undefined' && /[?&]hetsugi_stop=1\b/.test(location.search));
// 各組が現れる時の本人の位置から、同じ高さで遮りのない出所を選ぶ。
MORE.t06_hetsugi.fromAt = (rt, P, d) => MORE.t07_ganjaku.fromAt(rt, rt.player?.u?.pos || P, d);
for (const i of [0, 1, 3, 4]) MORE.t06_hetsugi.rows.filter((r) => r.fight)[i].fight.foes[0].hunt = true;
// 12/26 05:35 UTC クラウド 戸次川の持ち主（act bot --mobile 0531・水辺の構えから外した後の POSLOG）：先手と石場の追手は九十〜百m 先（K153 の見えない所）から出て、本人に届くのが段の五十秒目＝
//   斬り合う前に六十秒で〔失〕。右手・左の畑と同じく九十秒に（敵の数・強さ・寄せは同じ。斬り合う間を延ばすだけ）。?k1226lm=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1226lm=0\b/.test(location.search || ''))) for (const i of [0, 3]) { const f = MORE.t06_hetsugi.rows.filter((r) => r.fight)[i].fight; f.limit = f.max = 90; }
// 12/26 06時 UTC クラウド 戸次川の持ち主（act bot --mobile 0613・0622・0631 の五遊びとも、退きの後の続きの五段のうち三〜四段〔失〕）：描かずの足跡（POSLOG_X で段の組の居所）で、
//   寄せた組は本人の九十〜三百四十m 先＝川の東・南の戦場の端（共通の隠し spawn_hide.js の端の群れ）に組まれ、深い川と川床を越えられず、寄せ（hunt）でも
//   本人へ近づけないまま六十〜九十秒の刻が切れていた（十六秒目と五十七秒目で同じ所）。関ヶ原の foeBorn と同じく、戸次川だけ寄せの組む所をこの戦で選ぶ＝本人と同じ岸で、
//   本人までの筋に深い水・歩けない所・二m 半を越える段の無い、本人の四十〜六十m の画面に見えない所（無ければ二十六〜四十m）から歩いて来る（共通の隠しに掛けない popOk）。
//   選べない時は今まで通り。段の数・敵の数・強さ・刻は同じ。?k1226fb=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1226fb=0\b/.test(location.search || ''))) MORE.t06_hetsugi.foeBorn = (rt, from) => {
  const P = rt.player?.u?.pos, W = rt.world;
  if (!P || !W?.heightAt) return null;
  const lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 250) - 20, wb = rt.army?.wallBetween?.bind(rt.army);
  const wet = (x, z) => W.walkable?.(x, z) === false || (W.waterDepthAt && W.waterDepthAt(x, z) > 0.5);
  const reach = (q) => {
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || wet(q.x, q.z)) return false;
    const L = Math.hypot(q.x - P.x, q.z - P.z), k = Math.max(2, Math.ceil(L / 3));
    let h0 = W.heightAt(q.x, q.z);
    for (let i = 1; i < k; i++) { const x = q.x + (P.x - q.x) * i / k, z = q.z + (P.z - q.z) * i / k, h = W.heightAt(x, z); if (wet(x, z) || Math.abs(h - h0) > 2.5) return false; h0 = h; }
    try { if (wb && wb(P, 0, q)) return false; } catch (e) { return false; }
    return true;
  };
  const d0 = from ? Math.atan2(from.x - P.x, from.z - P.z) : 0;
  for (const [r0, r1, see] of [[40, 60, false], [26, 40, false], [26, 60, true]]) for (let r = r0; r <= r1; r += 10) for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
    const q = { x: P.x + Math.sin(d0 + da) * r, z: P.z + Math.cos(d0 + da) * r };
    if (!see && rt.camera && inViewSpot(rt, q.x, q.z, 14)) continue;
    if (reach(q)) return q;
  }
  return null;
};
// 11/28 09:15 UTC クラウド 根来の持ち主（K582）：大門の僧兵を十人にした後も act bot（描かず）2戦中1戦、続きの段「大門の外」で僧兵の足軽の突きを重ねられ789秒に倒れた
//   （章の通しの 790秒倒れと同じ所・受けた傷 大門の僧兵211）。一宮と同じく続きの段の打ち込みを既定 0.22 から軽く（段の数・敵の数は同じ）
MORE.t04_negoro.dmg = 0.12;
// 根来の更新は続きの段も自分で進める。同じ段を一コマに二度進めない。
MORE.t04_negoro.ownTick = true;
// 11/28 16:25 UTC クラウド 根来の持ち主（K582 流れの崩れ・act bot --mobile 1612 の546秒★★ (94,-67) で行き先 (96,-96) へ進めない）：
//   続きの段の寄せが、既定の「三十〜九十m 先の根来の兵の居た所」から出て、子院の石垣の上（高さ29m・本人は14.8m・二m で八m 上がる崖）に湧いた。
//   千石堀・岩石城と同じく本人と同じ高さ・塀を挟まない所から寄せる（段の数・敵の数・強さは同じ）
MORE.t04_negoro.fromAt = MORE.t07_ganjaku.fromAt;
// 11/29 09:30 UTC クラウド 根来の一時間の持ち主（K582・act bot --mobile 描かず 4遊びとも★「兵が一息で飛んだ」：続きの段『坊舎の裏』の行人の組の侍と足軽が
//   (60,-62)→(53,-62) へ毎回同じ所で七m 跳ぶ）：寄せ口の選びが高さと塀だけを見て、組の端が子院の坊舎の中に置かれ、押し出されていた。
//   根来は寄せ口の真ん中と前後左右六m・斜め四m が歩けて堂・坊舎の壁（army.solids）に掛からない所だけを選ぶ（無ければ今まで通り。段の数・敵の数・強さは同じ）
{ const base = MORE.t07_ganjaku.fromAt;
  MORE.t04_negoro.fromAt = (rt, P, d) => {
    P = rt.player?.u?.pos || P;
    const wk = rt.world.walkable?.bind(rt.world);
    if (!wk) return base(rt, P, d);
    const y0 = rt.player?.u?.pos?.y ?? rt.world.heightAt(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army);
    const A = rt.army, fu = { pos: { y: 0 }, mounted: false };
    const free = (x, z) => { if (wk(x, z) === false) return false; if (!A?.solids?.length || !A.solidAt) return true; fu.pos.y = rt.world.heightAt(x, z); return A.solidAt(fu, x, z) === null; };
    const open = (x, z) => [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [4, 4], [-4, 4], [4, -4], [-4, -4]].every(([a, b]) => free(x + a, z + b));
    for (let r = 34; r >= 14; r -= 4) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
      const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
      if (Math.abs(rt.world.heightAt(x, z) - y0) >= 4 || !open(x, z)) continue;
      if (wb && wb(P, 0, { x, z })) continue;
      return { x, z };
    }
    return base(rt, P, d);
  };
}
// 12/24 22:10 UTC クラウド根来の持ち主（19:25 の行の［未］②・act bot 1938 の651秒★★「進めない」：続きの段『杉の森へ逃げ込む根来衆』の寄せ口が
//   根来の谷の外（谷の局所 z221.6＝(182,-127)）に選ばれ、本人は谷の縁の止め（b_t04_negoro.js の z≦145）に当たって行き先へ着けなかった）：
//   続きの段の寄せ口は谷の内（局所 |x|≦92・-200≦z≦138）だけ。外を選んだら谷の内へ寄せ直す（段の数・敵の数・強さは同じ）。?k1224ngva=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1224ngva=0\b/.test(location.search || ''))) {
  const inner = MORE.t04_negoro.fromAt;
  const R = Math.atan2(0.849, -0.529), C = Math.cos(R), S = Math.sin(R);
  const inV = (q) => { const lx = q.x * C - q.z * S, lz = q.x * S + q.z * C; return Math.abs(lx) <= 92 && lz >= -200 && lz <= 138; };
  const clampV = (q) => { let lx = q.x * C - q.z * S, lz = q.x * S + q.z * C; lx = Math.max(-92, Math.min(92, lx)); lz = Math.max(-200, Math.min(138, lz)); return { x: lx * C + lz * S, z: -lx * S + lz * C }; };
  MORE.t04_negoro.fromAt = (rt, P, d) => {
    const q = inner(rt, P, d);
    if (!q || inV(q)) return q;
    const Q = rt.player?.u?.pos || P;
    for (const da of [Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI * 0.75, -Math.PI * 0.75]) { const r = inner(rt, Q, d + da); if (r && inV(r)) return r; }
    return clampV(q);
  };
}
// 11/29 06:10 UTC クラウド 根来の持ち主（K582 流れの崩れ）：act bot（描かず --mobile 0557）878秒で達成したが、続きの段「大門の外」で
//   『新手の大門の僧兵』が五度、百二十 m 先に湧いて歩き、本人は百八十秒で十九〜五十四 m までしか寄れなかった（行き先のピンへ歩けた 35/143）。
//   千石堀・太田・一宮と同じく寄せた組を崩せば済む段にし（新手を湧かせない）、大門の外の僧兵は本人へ寄せる（段の数・寄せる敵の数・強さは同じ）
MORE.t04_negoro.noRefill = true;
// 12/19 18:25 UTC クラウド根来の持ち主（act bot --mobile 1710 の2戦が続きの段の百秒の打ち切りで〔失〕＝本筋を済ませた後に任務失敗・642秒「参道の僧兵」650秒「坊舎の裏」）：
//   忍城・根白坂・道明寺と同じく、続きの段は刻が来たら残りは退いて済み（timeoutWin・timeoutFlee。段の数・敵の数・強さ・刻限百秒は同じ）。?k1219ngtw=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1219ngtw=0\b/.test(location.search || ''))) { MORE.t04_negoro.timeoutWin = true; MORE.t04_negoro.timeoutFlee = true; }
// 11/29 06:15 UTC 同：直した後の act bot（0603・0604）2遊びで『坊舎の裏』の行人の組にも三十四m より寄れない（283〜286秒）→行人の組も本人へ寄せる（数・強さは同じ）
for (const i of [0, 1, 2]) MORE.t04_negoro.rows.filter((r) => r.fight)[i].fight.foes[0].hunt = true;
// 12/26 09:30 UTC クラウド根来の持ち主（act bot --mobile 描かず 0908 の二戦目 637秒〔失〕K780：続きの段『奥の院の参道に立つ僧兵』で本人は (99,-56) に命百、
//   残る僧兵二人が三十六〜三十九m 先で逃げ散って消え（M2→M0）、本人の討0 のまま百秒の刻限で『持ち場の務めを果たせず』）：八王子・設楽原・千石堀と同じく、
//   続きの段の組は出て四十秒は崩れない（noRout 40。段の数・敵の数・強さ・寄せ方・刻限は同じ・?k1226ngnr=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1226ngnr=0\b/.test(location.search || ''))) for (const r of MORE.t04_negoro.rows) if (r.fight?.foes?.[0]) r.fight.foes[0].noRout = r.fight.foes[0].noRout || 40;
// 12/25 23:50 UTC クラウド根来の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる・一戦に数回まで」）：act bot --mobile 描かず 2338 の三戦で、奥の院の〔済〕の後に
//   続きの三段（参道の僧兵・坊舎の裏・杉の森）と侍大将の〔済〕が六〜七十秒ごとに五つ続いた（467→529→590→669→820秒）。岩石城・千石堀・太田・一宮・八王子と同じ
//   共通の quietWin で、続きの段は終いの段だけ〔済〕・前の段は勝てば黙って次の札へ（段・敵の数・強さ・刻限は同じ・?k1225ngqw=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1225ngqw=0\b/.test(location.search || ''))) MORE.t04_negoro.quietWin = true;
// 12/05 07:35 UTC クラウド 根来の持ち主（act bot --mobile 描かず 4戦の POSLOG：三つ目『杉の森』の組のピンが本人から三十〜六十四m 先に立ち、寄る前に逃げて段が三十秒余り延びた）：杉の森の組も本人へ寄せる（数・強さは同じ）
// 11/28 10:30 UTC クラウド 忍城の一時間の持ち主（K582 流れの崩れ・史実）：忍城は小田原の開城の後に戦わず明け渡した（佐間口の門が開き、城の者が槍を伏せて膝をつく）。
//   なのに続きの段の始めの「逃げの下知」が膝をついた成田の者まで走らせ、寄せは城方の兵の真ん中（本丸の島の中）から出て、本人が門から二の丸へ入り
//   (-74,-90) で詰まった（act bot --mobile 818秒★★）。①膝をついた者（peaceful）は逃がさずその場に残す ②開城を肯ぜぬ者・知らせの届かぬ舟として、
//   城の島から四十m より外・沼に浸からない・本人と同じ高さで塀を挟まない所から寄せる（段の数・敵の数・強さは同じ）
MORE.t10_oshi.onStart = (rt) => {
  const F = rt.flags, keep = F._k652g || (F._k652g = new Set());
  for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed) {
    if (g.peaceful) { keep.add(g); continue; }
    if (g.units.every((u) => !u.alive || u.perch)) { g.focus = null; g.order = 'hold'; g.fire = false; g.noEngage = true; continue; }
    g.noRout = false; g.focus = null; g.order = 'flee'; g.routed = true; g.morale = 0;
  }
};
MORE.t10_oshi.fromAt = (rt, P, d) => {
  const H = (x, z) => rt.world.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army), wy = rt.flags?.lakeY ?? -9;
  const away = Math.atan2(P.x + 95, P.z + 108);   // 本丸 (-95,-108) から本人への向き
  for (let r = 30; r >= 12; r -= 3) for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2]) {
    const a = away + da, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, h = H(x, z);
    if (Math.hypot(x + 95, z + 108) < 40 || h < wy + 0.3 || Math.abs(h - y0) >= 3 || (wb && wb(P, 0, { x, z }))) continue;
    return { x, z };
  }
  return { x: P.x + Math.sin(away) * 14, z: P.z + Math.cos(away) * 14 };
};
MORE.t10_oshi.rows.filter((r) => r.fight)[0].fight.foes[0].hunt = true;
// 11/28 15:50 クラウド 忍城の一時間の持ち主（K582）：開城の段の「刃を交えない」を続きの段で外した後、舟の段で新手が百m 東の丘 (37,-34) と元の舟の口 (-82,-72) に
//   代わる代わる湧き、本人が百m を行き来して刻が切れた。岩石城・千石堀と同じく寄せた組を崩せば済む段にする（段の数・寄せる敵の数は同じ）
MORE.t10_oshi.noRefill = true;
// 12/03 クラウドせ（K582 長すぎ 921秒）：続きの段は一段六十秒、刻が来たら残りは退いて済み（山崎・根白坂と同じ）
MORE.t10_oshi.limit = 60;
MORE.t10_oshi.timeoutWin = true;
// 12/12 15:25 UTC クラウド 忍城の持ち主（act bot --mobile 描かず 1521 の POSLOG：続きの段「開城を知らずに撃つ舟の鉄砲を討て」で舟の組が本丸の脇の水 (-74,-99) に留まり、
//   本人は佐間口の土橋 (-66,-70) から三十m 先へ寄れず、一人も討てずに六十秒の刻で済んだ＝14:50 の「(-62,-69) で四十秒突き続けて討てず」と同じ所）：
//   一宮の砦の鉄砲組（k1212mo2）と同じく、舟の鉄砲組も本人へ寄せる（hunt。段の数・敵の数・強さは同じ）。?k1212mo4=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212mo4=0\b/.test(location.search || ''))) {
  const f = MORE.t10_oshi.rows.filter((r) => r.fight)[1]?.fight;
  if (f?.foes?.[0] && /舟の鉄砲/.test(f.obj || '')) f.foes[0].hunt = true;
}
// 12/19 19 UTC クラウド 忍城の持ち主（act bot --mobile 1756 の〔失〕：続きの段「舟の鉄砲を討て」で、本人が佐間口の土橋 (-62,-69) に四十秒立ち、
//   舟の組は水の上・城の島の側に留まって二十五m に来ず、討0 のまま K780 の負け）：出所の選び（hideFrom）が、見えない所を探す回り道で
//   城の島の四十m 内や水の上（先の段で城兵が立った所）を拾うと、寄せ（hunt）でも浅瀬と塀に阻まれて本人に届かない。
//   出所が城の島の四十m 内・水の上なら、fromAt の岸の所（本人の十二〜三十m・同じ高さ・塀を挟まない）に置き直す。段の数・敵の数・強さは同じ。?k1219bt=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1219bt=0\b/.test(location.search || ''))) {
  MORE.t10_oshi.clampFrom = (rt, p) => {
    const W = rt.world, wy = rt.flags?.lakeY ?? -9, h = W.heightAt(p.x, p.z);
    if (Math.hypot(p.x + 95, p.z + 108) >= 40 && h >= wy + 0.3 && !(W.waterDepthAt && W.waterDepthAt(p.x, p.z) > 0.3)) return p;
    const P = rt.player?.u?.pos || p;
    return MORE.t10_oshi.fromAt(rt, P, 0);
  };
}
// 11/28 17:30 UTC クラウド 根白坂の一時間の持ち主（K658 一戦15分・K582）：act bot --mobile 2本（957・1132秒）で本筋は394秒に済み、続きの五段が一段百十〜百五十秒
//   （寄せた組を崩しても決めの数まで新手が湧き直し、丘の下の段では本人が塀の際 (-11,0) から坂下 (-2,94) へ回れず止まった）。山崎・戸次川と同じく
//   一段六十秒・新手を湧かせず寄せた組を崩せば済み・刻限は退いて済み。出所は元のまま（K712 の遠さを保つ）。段の数・敵は同じ
//   同 17:40：槍の四組を本人へ寄せる手（hunt）も入れると、寄せた組の後ろの鉄砲の束まで本人に付いて来て act bot 5本に2本、続きの段で囲まれ撃たれて倒れた（560・646秒）→寄せる手は外す
MORE.t08_nejirozaka.limit = 60;
MORE.t08_nejirozaka.noRefill = true;
MORE.t08_nejirozaka.timeoutWin = true;
// 12/13 01:30 UTC クラウド t08 持ち主（act bot --mobile 0115 の一本目 779秒：段7『殿を崩す』を済ませた後、続きの段一『塀へ返して来る島津の組』（S2A10・鉄砲無し）が
//   本人の二十五m に来ず、本人は (-2,45) で四十秒討0 のまま K780『持ち場の務めを果たせず』で負けた）：塀へ返して来る組だけ本人へ寄せる（hunt・出て四十秒は崩れない）。
//   鉄砲の組は寄せない（11/28 17:40 の鉄砲の束が付いて来る倒れを避ける）。段の数・敵の数・強さは同じ。?k1213t08hunt=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1213t08hunt=0\b/.test(location.search || ''))) Object.assign(MORE.t08_nejirozaka.rows.filter((r) => r.fight)[0].fight.foes[0], { hunt: true, noRout: 40 });
// 12/24 17:10 UTC クラウド t08 持ち主（act bot --mobile 1654 の二戦目 666秒〔失〕K780：殿の段の後の続きの段（606秒〜）で、寄せない組（空堀の鉄砲組ほか）が
//   本人の二十五m に来ず、本人は (19〜21,45) で命百のまま六十秒討0 で「持ち場の務めを果たせず」で負けた）：小牧・千石堀と同じく、寄せない残りの段も本人へ寄せる
//   （hunt・出て四十秒は崩れない）。段の数・敵の数・強さは同じ。?k1224t08ht=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1224t08ht=0\b/.test(location.search || ''))) for (const r of MORE.t08_nejirozaka.rows.filter((r) => r.fight)) { const f = r.fight.foes[0]; if (f && !f.hunt) Object.assign(f, { hunt: true, noRout: 40 }); }
// 11/28 21:30 UTC クラウド t08 持ち主（K582・act bot --mobile 622秒の倒れ）：続きの段の寄せの出所が、島津の兵の立っていた所のうち本人から九十m 内の
//   坂の下（z120〜140・義珍の本陣 z150 の際）から選ばれ、本人がそこまで追って本陣の侍と寄せの後ろの備に三十七秒囲まれ倒れた。
//   出所を本人から六十m 前後（K712 の遠さは保つ）・坂の中ほどまで（z105 より上・塀 z12 より外・東西九十五m 内）に留める。段の数と敵の数・強さは同じ
MORE.t08_nejirozaka.fromAt = (rt, P, d) => {
  for (const r of [64, 58, 50]) for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r;
    if (z > NW.wz(105) || z < 12 || Math.abs(x) > NW.wx(95)) continue;   // 12/09 クラウドわ K834：坂の中ほどの端は野の倍
    return { x, z };
  }
  return { x: Math.max(-60, Math.min(60, P.x)), z: Math.min(NW.wz(105), Math.max(60, P.z + 50)) };
};
for (const [k, v] of Object.entries(MORE)) M0[k] = v;
// gate：元の win が条件待ちで何度も呼ばれる戦（戸次川）は、条件が揃うまで元の win のまま通す
const GATE = {
  t06_hetsugi: (rt) => { const F = rt.flags, m = F.motoU; return !!F.sogoDead && !F.ending && ((F.step === 5 && rt.t - F.stepT > 20) || (m?.alive && !m.gone && !m.dying && m.pos.z > 26)); },
};
export function toyotomiMore(def, id) {
  // 山中城の締めの新手も、障子堀や柵の向こうでなく本人が届く地面から寄せる。
  if (id === 't07_ganjaku') def.k1212t07 = true;
  if (id === 't09_yamanaka') def.k780WavePlace = (rt, p) => MORE.t09_yamanaka.fromAt(rt, p, 0);
  keepOwnAllies(def);
  const win0 = def.win;
  moreSteps(def, MORE[id]);
  const g = GATE[id];
  if (g && win0) { const w1 = def.win; def.win = function (rt, ...a) { return (g(rt) || rt.flags.k652m ? w1 : win0).call(this, rt, ...a); }; }
}
// 12/12 10:40 UTC クラウド 一宮の持ち主（act bot --mobile 1030 719秒 任務失敗：続きの段「山の砦から撃つ長宗我部の鉄砲組」が百秒の打ち切りで〔失〕）：
//   千石堀の 09:55 と同じく、砦の鉄砲組も本人へ寄せる（hunt。段の数・敵の数・強さは同じ）。?k1212mo2=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212mo2=0\b/.test(location.search || ''))) {
  const f = MORE.t05_ichinomiya.rows.filter((r) => r.fight)[2]?.fight;
  if (f?.foes?.[0] && /鉄砲組/.test(f.obj || '')) f.foes[0].hunt = true;
}
// 12/12 12:35 UTC クラウド 一宮の持ち主（act bot --mobile 1229-2 757秒 任務失敗：続きの段「麓の道の長宗我部の物見」が百秒の打ち切りで〔失〕）：
//   物見も本人へ寄せる（hunt。段の数・敵の数・強さは同じ）。?k1212mo3=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212mo3=0\b/.test(location.search || ''))) {
  const f = MORE.t05_ichinomiya.rows.filter((r) => r.fight)[0]?.fight;
  if (f?.foes?.[0] && /物見/.test(f.obj || '')) f.foes[0].hunt = true;
}
// 12/25 15時 UTC クラウド 一宮の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」）：act bot --mobile 1457 の二戦で、続きの四段が十二〜二十八秒ごとに〔済〕を出した
//   （物見 16秒・渡し 22秒・鉄砲組 18秒・北の道 12秒）。→岩石城と同じく四段を二段に束ねる：渡しの番は物見の段の二の寄せ、落ちる城兵は鉄砲組の段の二の寄せ（先の組を崩せば
//   すぐ出る。敵の数・強さ・寄せ方は同じ）。印は二つ減る。二つ寄せる段は刻限を百四十秒に。?k1225ich2=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225ich2=0\b/.test(location.search || ''))) {
  const R = MORE.t05_ichinomiya.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  const join = (a, b, who, line) => { const f = R[fi[a]].fight, g = R[fi[b]].fight; f.later = [...(f.later || []), { t: 30, whenClear: true, say: [who, line], foes: g.foes }]; f.limit = f.max = 140; };
  join(0, 1, '黒田官兵衛', '物見は崩れた。谷川の渡しの番が斬って出たぞ！　浅瀬で討て！');
  join(2, 3, '羽柴秀長', '砦の鉄砲は黙った。北の道へ落ちる城兵を止めよ！');
  MORE.t05_ichinomiya.en.push(['物見は崩れた。谷川の渡しの番が斬って出たぞ！　浅瀬で討て！', 'The scouts are broken. The ford guards are charging out! Strike them in the shallows!'], ['砦の鉄砲は黙った。北の道へ落ちる城兵を止めよ！', 'The fort guns are silent. Stop the defenders fleeing north!']);
  for (const i of [fi[3], fi[1]]) R.splice(i - 1, 2);   // 束ねた段とその前の休みを外す（後ろから）
}
// 12/12 21:50 UTC クラウド根来の持ち主（20:35 の［未］act bot --mobile 2011 の2戦・2144 の1戦：続きの段「奥の院の参道に立つ僧兵」が百秒の打ち切りで〔失〕）：
//   一宮の物見・砦の鉄砲組と同じく、参道の僧兵も本人へ寄せる（hunt。段の数・敵の数・強さは同じ）。?k1212mo4=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212mo4=0\b/.test(location.search || ''))) {
  const f = MORE.t04_negoro.rows.filter((r) => r.fight)[0]?.fight;
  if (f?.foes?.[0] && /参道/.test(f.obj || '')) f.foes[0].hunt = true;
}
// 12/19 17:20 UTC クラウド根来の持ち主（act bot --mobile 1509-2 783秒★★：続きの段「杉の森へ逃げ込む根来衆」の行き先の印に着いても六秒なにも起きない・敵も寄って来ない）：
//   森の根来衆は木の陰から撃つばかりで本人へ来なかった。参道の僧兵と同じく、追い詰められて取って返す形で本人へ寄せる（hunt。段の数・敵の数・強さは同じ）。?k1219mo5=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1219mo5=0\b/.test(location.search || ''))) {
  const f = MORE.t04_negoro.rows.filter((r) => r.fight)[2]?.fight;
  if (f?.foes?.[0] && /杉の森/.test(f.obj || '')) f.foes[0].hunt = true;
}
