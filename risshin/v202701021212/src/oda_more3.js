// K674（11/26 Sanae・一戦10任務）：織田家編の前半の戦に、勝った後の「史実の続き」の段を足す（oda_more.js と同じ作り）。字とボタンは足さない。
//   win が勝った時だけ呼ばれる戦（箕作・比叡山・三方ヶ原・刀根坂・長島）はそのまま、endBattle(rt, true) で終わる戦（森部・姉川）は odaMoreEnd で包む。
import { moreSteps, S, A, G, B, C } from './tokugawa_more.js';
import { seenSpot } from './spawn_sight.js';
import { MORE as M0 } from './tokugawa_more.js';
import { kaneSteps } from './hieizan/kane.js';
const F = (title, sub, obj, who, said, foes, t2, said2, foes2) => ({ fight: { title, sub, obj, say: [[who, said]], foes, limit: 75,
  later: t2 ? [{ t: t2, say: said2, foes: foes2 || [] }] : [] } });
const MORE = {
  // 森部（1560/5）：洲俣から出た長井・日比野の備が崩れた後、斎藤勢は雨の野を墨俣の方へ退き、稲葉山から新手が出た
  moribe: { faction: 'saito', flag: 'saito', rows: [
    { dur: 4, rest: [['織田の侍', '雨の野に、まだ踏みとどまる者がおる。追え']] },
    F('川端の殿', '墨俣へ退く斎藤の殿', '川端で踏みとどまる斎藤の殿を討て', '斎藤の侍', '味方が洲俣の砦へ退くまで、ここを守れ！',
      [{ name: '川端の殿', list: [S(2), A(10)] }], 30, ['織田の侍', '右の畦から回って来るぞ！'], [{ name: '畦の斎藤勢', list: [S(1), A(8)], dir: 0.7 }]),
    { dur: 4, rest: [['足軽', '稲葉山の方から、新しい旗が来るぞ']] },
    F('稲葉山からの新手', '美濃から斎藤の後詰が出る', '稲葉山から来た斎藤の新手を迎え撃て', '斎藤の侍', '龍興様の御名にかけて、押し返せ！',
      [{ name: '斎藤の新手', list: [S(2), A(9), G(3)] }], 35, ['織田の侍', '鉄砲を伏せて来た。身を低くせよ！'], [{ name: '野の鉄砲組', list: [S(1), A(3), G(4)], dir: -0.5 }]),
    { dur: 4, rest: [['組頭', '雨で足が取られる。落ち着いて槍を揃えよ']] },
    F('ぬかるみの落人', '雨の野で逃げ遅れた者', 'ぬかるむ野で斎藤の落人を討て', '斎藤の足軽', '逃げ道は無い。囲みを破れ！',
      // 12/03 クラウド bold-bell（初めて遊ぶ人の目）：「降るから斬るな」と言う落人が十人で本人を囲んで討った（act bot --mobile 755秒に倒れた・最後の段）。
      //   台詞を逃げ場を失った者の言葉にそろえ、落人を十→七人・後ろの槍組を足軽七→五人に
      [{ name: '野の落人', list: [A(7)], dir: -0.4 }], 30, ['織田の侍', '後ろから槍組も来るぞ！'], [{ name: '落人の槍組', list: [S(1), A(5)], dir: 0.6 }]),
  ], en: [
    ['雨の野に、まだ踏みとどまる者がおる。追え', 'Some still hold out on the rain-soaked plain. After them.'],
    ['川端の殿', 'Rearguard at the riverbank'], ['墨俣へ退く斎藤の殿', 'Saito rearguard falling back to Sunomata'],
    ['川端で踏みとどまる斎藤の殿を討て', 'Cut down the Saito rearguard holding the riverbank'],
    ['味方が洲俣の砦へ退くまで、ここを守れ！', 'Hold here until we are back at the Sunomata fort!'],
    ['右の畦から回って来るぞ！', 'They are coming around the right-hand paddy bank!'], ['畦の斎藤勢', 'Saito men on the paddy bank'],
    ['稲葉山の方から、新しい旗が来るぞ', 'New banners are coming from the direction of Inabayama!'],
    ['稲葉山からの新手', 'Fresh troops from Inabayama'], ['美濃から斎藤の後詰が出る', 'A Saito relief force marches out of Mino'],
    ['稲葉山から来た斎藤の新手を迎え撃て', 'Meet the fresh Saito troops coming from Inabayama'],
    ['龍興様の御名にかけて、押し返せ！', 'In Lord Tatsuoki\'s name, push them back!'],
    ['斎藤の新手', 'Fresh Saito troops'], ['鉄砲を伏せて来た。身を低くせよ！', 'They have hidden guns. Keep low!'], ['野の鉄砲組', 'Gunners on the plain'],
    ['雨で足が取られる。落ち着いて槍を揃えよ', 'The rain bogs us down. Stay calm and level your spears.'],
    ['ぬかるみの落人', 'Fugitives in the mud'], ['雨の野で逃げ遅れた者', 'Stragglers on the rainy plain'],
    ['ぬかるむ野で斎藤の落人を討て', 'Cut down the Saito stragglers caught in the mud'],
    ['逃げ道は無い。囲みを破れ！', 'There is no way out. Break through!'], ['野の落人', 'Plain fugitives'],
    ['後ろから槍組も来るぞ！', 'Spearmen are coming from behind too!'], ['落人の槍組', 'Fugitive spearmen'],
  ] },
  // 箕作城（1568/9）：夜に箕作が落ちた後も、観音寺の六角勢は後詰を出し、夜が明けると城を捨てて甲賀へ落ちた
  mitsukuri: { faction: 'rokkaku', flag: 'rokkaku', rows: [
    { dur: 4, rest: [['木下藤吉郎', '本丸は取った。だが、観音寺の方から松明が下りて来るぞ']] },
    F('観音寺からの後詰', '六角の組が山を下りる', '観音寺から下りて来た六角の後詰を迎え撃て', '六角の侍', '箕作を取り返せ。一息に押せ！',
      [{ name: '六角の後詰', list: [S(2), A(10)] }], 30, ['織田の侍', '横の尾根からも来るぞ！'], [{ name: '尾根の六角勢', list: [S(1), A(8)], dir: 0.7 }]),
    F('夜討ちの伏兵', '暗がりの木戸の外', '暗がりから討ち入る六角の伏兵を押し返せ', '六角の侍', '松明を消せ。闇に紛れて斬り込め！',
      [{ name: '夜討ちの六角勢', list: [S(1), A(10)], dir: -0.4 }], 30, ['足軽', '後ろからも来た！'], [{ name: '後ろの六角勢', list: [A(8)], dir: 0.9 }]),
    { dur: 4, rest: [['丹羽長秀の郎党', '夜が明ける。城の外に、まだ六角の旗が見える']] },
    F('山裾の鉄砲組', '朝の山裾', '山裾から撃つ六角の鉄砲組を討て', '六角の侍', '近づく者から撃て。一人も通すな！',
      [{ name: '山裾の鉄砲組', list: [S(1), A(3), G(6)] }], 35, ['織田の侍', '散って近づけ。まとまると狙われるぞ'], []),
    F('甲賀へ退く殿', '観音寺を捨てる六角勢', '甲賀の方へ退く六角の殿を追い散らせ', '六角の侍', '殿を落とすまで、ここで踏ん張れ！',
      [{ name: '六角の殿', list: [S(2), A(10)], dir: -0.3 }], 30, ['織田の侍', '枝道へ逃げるぞ。先へ回れ！'], [{ name: '枝道の六角勢', list: [A(8)], dir: 0.6 }]),
  ], en: [
    ['本丸は取った。だが、観音寺の方から松明が下りて来るぞ', 'The keep is ours. But torches are coming down from the Kannonji side!'],
    ['観音寺からの後詰', 'Relief from Kannonji'], ['六角の組が山を下りる', 'Rokkaku squads descend the mountain'],
    ['観音寺から下りて来た六角の後詰を迎え撃て', 'Meet the Rokkaku relief coming down from Kannonji'],
    ['箕作を取り返せ。一息に押せ！', 'Retake Minotsukuri. Push in one breath!'], ['六角の後詰', 'Rokkaku relief'],
    ['横の尾根からも来るぞ！', 'More along the side ridge!'], ['尾根の六角勢', 'Rokkaku on the ridge'],
    ['夜討ちの伏兵', 'Night-raid ambushers'], ['暗がりの木戸の外', 'Outside the gate in the dark'],
    ['暗がりから討ち入る六角の伏兵を押し返せ', 'Push back the Rokkaku ambushers raiding out of the dark'],
    ['松明を消せ。闇に紛れて斬り込め！', 'Douse the torches. Cut in under the dark!'], ['夜討ちの六角勢', 'Night-raid Rokkaku men'],
    ['後ろからも来た！', 'They are coming from behind too!'], ['後ろの六角勢', 'Rokkaku men behind'],
    ['夜が明ける。城の外に、まだ六角の旗が見える', 'Dawn breaks. Rokkaku banners still show outside the castle.'],
    ['山裾の鉄砲組', 'Gunners at the foot of the hill'], ['朝の山裾', 'Foot of the hill at dawn'],
    ['山裾から撃つ六角の鉄砲組を討て', 'Cut down the Rokkaku gunners firing from the foot of the hill'],
    ['近づく者から撃て。一人も通すな！', 'Shoot whoever comes close. Let no one through!'],
    ['散って近づけ。まとまると狙われるぞ', 'Spread out and close in. Bunched up, you will be shot.'],
    ['甲賀へ退く殿', 'Rearguard falling back to Koka'], ['観音寺を捨てる六角勢', 'Rokkaku abandoning Kannonji'],
    ['甲賀の方へ退く六角の殿を追い散らせ', 'Scatter the Rokkaku rearguard falling back toward Koka'],
    ['殿を落とすまで、ここで踏ん張れ！', 'Hold here until the rearguard is clear!'], ['六角の殿', 'Rokkaku rearguard'],
    ['枝道へ逃げるぞ。先へ回れ！', 'They flee down a side path. Get ahead of them!'], ['枝道の六角勢', 'Rokkaku on the side path'],
  ] },
  // 比叡山（1571/9）：中堂を押さえた後も、山の谷と坂本の口に僧兵の残りが立てこもった
  hieizan: { faction: 'enryakuji', flag: 'enryakuji', rows: [
    { dur: 4, rest: [['明智光秀', '根本中堂は押さえた。だが山の谷々に、まだ僧兵が残る']] },
    F('無動寺谷の僧兵', '東の谷に残る僧兵', '無動寺谷から降りて来る僧兵を退けよ', '僧兵', '仏敵を谷へ入れるな！',
      [{ name: '谷の僧兵', list: [S(2), A(10)] }], 30, ['織田の侍', '薙刀が横から来るぞ！'], [{ name: '谷の薙刀衆', list: [S(1), A(8)], dir: 0.7 }]),
    F('鐘楼の悪僧', '山の鐘楼の辺り', '鐘楼を拠り所にする僧兵を討て', '僧兵', '鐘を打て。山中の衆を呼べ！',
      [{ name: '鐘楼の僧兵', list: [S(2), A(8), B(3)] }], 30, ['足軽', '弓が屋根の上にいるぞ！'], [{ name: '屋根の弓衆', list: [B(5)], dir: 0.4 }]),
    { dur: 4, rest: [['佐久間信盛', '横川の方から回り込む者がおる。道を塞げ']] },
    F('横川から回る僧兵', '北の道を伝う僧兵', '横川の道から回り込む僧兵を押し返せ', '僧兵', '裏の道から本坂を突け！',
      [{ name: '横川の僧兵', list: [S(1), A(10)], dir: -0.5 }], 30, ['織田の侍', '後ろの組も来た！'], [{ name: '後ろの僧兵', list: [A(8)], dir: 0.9 }]),
    // 1/02 競4-2d：終わりの二つは横川の山の上（本人の今の所）で起きる。坂本の口・湖の岸と書いてあったのを、横川から下る道（東の飯室谷・北東の仰木）の字に替えた（docs/specs/k0102_hiei_basho.md）
    F('飯室谷の残党', '谷へ下る僧兵', '横川から飯室谷へ下る僧兵を止めよ', '僧兵', '飯室谷へ下れ。麓へ抜けて散れ！',
      [{ name: '飯室谷の僧兵', list: [S(2), A(9)], dir: -0.3 }], 30, ['織田の侍', '道を挟んで来るぞ！'], [{ name: '道端の僧兵', list: [A(8)], dir: 0.6 }]),
    F('仰木道の僧兵', '仰木へ下る山道', '仰木の道へ逃げる僧兵の組を討て', '僧兵', '仰木へ下れ。湖まで出れば助かる！',
      [{ name: '仰木道の僧兵', list: [S(1), A(10)], dir: -0.6 }], 35, ['織田の侍', '道の脇から弓が来るぞ！'], [{ name: '道脇の弓衆', list: [B(4)], dir: 0.5 }]),
  ], en: [
    ['根本中堂は押さえた。だが山の谷々に、まだ僧兵が残る', 'The main hall is secured. But monk-soldiers remain in the mountain valleys.'],
    ['無動寺谷の僧兵', 'Monks of Mudoji valley'], ['東の谷に残る僧兵', 'Monk-soldiers in the eastern valley'],
    ['無動寺谷から降りて来る僧兵を退けよ', 'Drive back the monk-soldiers coming down from Mudoji valley'],
    ['仏敵を谷へ入れるな！', 'Let no enemy of the Buddha into the valley!'], ['谷の僧兵', 'Valley monks'],
    ['薙刀が横から来るぞ！', 'Naginata from the side!'], ['谷の薙刀衆', 'Valley naginata monks'],
    ['鐘楼の悪僧', 'Monks at the bell tower'], ['山の鐘楼の辺り', 'Around the mountain bell tower'],
    ['鐘楼を拠り所にする僧兵を討て', 'Cut down the monk-soldiers using the bell tower as a stronghold'],
    ['鐘を打て。山中の衆を呼べ！', 'Strike the bell. Call the men of the mountain!'], ['鐘楼の僧兵', 'Bell-tower monks'],
    ['弓が屋根の上にいるぞ！', 'Archers on the roof!'], ['屋根の弓衆', 'Roof archers'],
    ['横川の方から回り込む者がおる。道を塞げ', 'Some are circling in from Yokawa. Block the road.'],
    ['横川から回る僧兵', 'Monks circling from Yokawa'], ['北の道を伝う僧兵', 'Monk-soldiers along the northern road'],
    ['横川の道から回り込む僧兵を押し返せ', 'Push back the monk-soldiers circling in along the Yokawa road'],
    ['裏の道から本坂を突け！', 'Strike the main slope by the back road!'], ['横川の僧兵', 'Yokawa monks'],
    ['後ろの組も来た！', 'The rear squad is here too!'], ['後ろの僧兵', 'Monks behind'],
    ['飯室谷の残党', 'Stragglers of Imuro valley'], ['谷へ下る僧兵', 'Monk-soldiers fleeing down the valley'],
    ['横川から飯室谷へ下る僧兵を止めよ', 'Stop the monk-soldiers fleeing from Yokawa down into Imuro valley'],
    ['飯室谷へ下れ。麓へ抜けて散れ！', 'Down into Imuro valley! Reach the foot of the mountain and scatter!'], ['飯室谷の僧兵', 'Imuro valley monks'],
    ['道を挟んで来るぞ！', 'They are pincering the road!'], ['道端の僧兵', 'Monks at the roadside'],
    ['仰木道の僧兵', 'Monks on the Ogi road'], ['仰木へ下る山道', 'The mountain road down to Ogi'],
    ['仰木の道へ逃げる僧兵の組を討て', 'Cut down the monk squads fleeing down the Ogi road'],
    ['仰木へ下れ。湖まで出れば助かる！', 'Down to Ogi! Reach the lake and we are saved!'],
    ['道の脇から弓が来るぞ！', 'Arrows from beside the road!'], ['道脇の弓衆', 'Roadside archers'],
  ] },
  // 三方ヶ原（1572/12）：家康が浜松へ退いた後、武田勢は追って犀ヶ崖へ来た。城は門を開け、夜に徳川の組が犀ヶ崖で夜討ちを掛けた
  mikatagahara: { faction: 'takeda', flag: 'takeda', rows: [
    { dur: 4, rest: [['鳥居元忠', '殿は城へ入られた。だが武田が追って来る。犀ヶ崖で止めるぞ']] },
    F('犀ヶ崖の夜討ち', '崖の縁へ追う武田の隊', '犀ヶ崖へ追って来る武田の隊を、夜討ちで退けよ', '武田の侍', '浜松まで追え。城は目の前ぞ！',
      [{ name: '崖際の武田勢', list: [S(2), A(10), C(3)] }], 30, ['徳川の侍', '崖の下へ落とせ！'], [{ name: '崖際の槍組', list: [S(1), A(8)], dir: 0.6 }]),
  ], en: [
    ['殿は城へ入られた。だが武田が追って来る。犀ヶ崖で止めるぞ', 'Our lord is inside the castle. But Takeda pursues. We stop them at Saigagake!'],
    ['犀ヶ崖の夜討ち', 'Night raid at Saigagake'], ['崖の縁へ追う武田の隊', 'Takeda squads pursuing to the cliff edge'],
    ['犀ヶ崖へ追って来る武田の隊を、夜討ちで退けよ', 'Drive off the Takeda squads pursuing to Saigagake with a night raid'],
    ['浜松まで追え。城は目の前ぞ！', 'Chase them to Hamamatsu. The castle is right ahead!'], ['崖際の武田勢', 'Takeda at the cliff'],
    ['崖の下へ落とせ！', 'Push them down the cliff!'], ['崖際の槍組', 'Spearmen at the cliff'],
  ] },
  // 刀根坂（1573/8）：朝倉勢を追い破った後、織田勢は敦賀から一乗谷まで追い、義景は大野へ落ちた
  tonezaka: { faction: 'asakura', flag: 'asakura', rows: [
    { dur: 4, rest: [['柴田勝家', '朝倉は崩れた。このまま谷の奥まで追うぞ']] },
    F('坂の上の殿', '振り返す朝倉の殿', '坂の上で踏みとどまる朝倉の殿を破れ', '朝倉の侍', '義景様が退くまで持ちこたえよ！',
      [{ name: '坂の殿', list: [S(2), A(10)] }], 30, ['織田の侍', '右の林から来るぞ！'], [{ name: '林の朝倉勢', list: [S(1), A(8)], dir: 0.7 }]),
    F('谷道の鉄砲組', '谷の道を退く鉄砲', '谷の道を撃ちながら退く朝倉の鉄砲組を討て', '朝倉の侍', '一斉に撃って退け。追わせるな！',
      [{ name: '谷道の鉄砲組', list: [S(1), A(3), G(6)] }], 35, ['織田の侍', '散って近づけ。まとまると狙われるぞ'], []),
    { dur: 4, rest: [['前田利家', '一乗谷の口じゃ。城下に旗が残っておるぞ']] },
    F('一乗谷の口', '城下へ入る谷の口', '一乗谷の口に残る朝倉の兵を押し破れ', '朝倉の侍', '館を守れ。城下へ入れるな！',
      [{ name: '谷の口の朝倉勢', list: [S(2), A(10)] }], 30, ['足軽', '塀の陰に槍が見える！'], [{ name: '塀の槍組', list: [S(1), A(8)], dir: 0.5 }]),
    F('橋の守り', '谷川の橋', '谷川の橋で追いを止める朝倉の組を討て', '朝倉の侍', '橋を落とす。それまで一人も渡すな！',
      [{ name: '橋の朝倉勢', list: [S(1), A(10)], dir: 0.3 }], 30, ['織田の侍', '浅瀬から回れ！'], [{ name: '浅瀬の朝倉勢', list: [A(8)], dir: -0.6 }]),
    F('義景の旗本', '山道を大野へ向かう旗本', '山道を大野へ落ちる朝倉義景の旗本を追い討て', '朝倉の侍', '殿を大野へお送りせよ。ここで防げ！',
      [{ name: '義景の旗本', list: [S(3), A(8), G(2)], dir: -0.3 }], 30, ['織田の侍', '横の岩場から来るぞ！'], [{ name: '岩場の朝倉勢', list: [A(8)], dir: 0.7 }]),
    F('大野への落人', '最後の落人の殿', '大野への道で退く朝倉の殿を討て', '朝倉の足軽', '道を空けい。大野まで行くのじゃ！',
      [{ name: '落人の殿', list: [S(1), A(10)], dir: -0.5 }], 30, ['足軽', '後ろの組が槍を向けたぞ！'], [{ name: '落人の槍組', list: [A(8)], dir: 0.4 }]),
  ], en: [
    ['朝倉は崩れた。このまま谷の奥まで追うぞ', 'Asakura has broken. We press on deep into the valley.'],
    ['坂の上の殿', 'Rearguard on the slope'], ['振り返す朝倉の殿', 'The Asakura rearguard turns about'],
    ['坂の上で踏みとどまる朝倉の殿を破れ', 'Break the Asakura rearguard holding the top of the slope'],
    ['殿を落とす間だけ持て。ここが死に場ぞ！', 'Hold just long enough to see the lord away. This is where we die!'], ['坂の殿', 'Slope rearguard'],
    ['右の林から来るぞ！', 'From the grove on the right!'], ['林の朝倉勢', 'Asakura in the grove'],
    ['谷道の鉄砲組', 'Gunners on the valley road'], ['谷の道を退く鉄砲', 'Guns falling back along the valley road'],
    ['谷の道を撃ちながら退く朝倉の鉄砲組を討て', 'Cut down the Asakura gunners firing as they fall back along the valley road'],
    ['一斉に撃って退け。追わせるな！', 'Fire together and fall back. Do not let them follow!'],
    ['散って近づけ。まとまると狙われるぞ', 'Spread out and close in. Bunched up, you will be shot.'],
    ['一乗谷の口じゃ。城下に旗が残っておるぞ', 'The mouth of Ichijodani. Banners still stand in the town!'],
    ['一乗谷の口', 'Mouth of Ichijodani'], ['城下へ入る谷の口', 'The valley mouth into the town'],
    ['一乗谷の口に残る朝倉の兵を押し破れ', 'Break the Asakura troops left at the mouth of Ichijodani'],
    ['館を守れ。城下へ入れるな！', 'Guard the mansion. Do not let them into the town!'], ['谷の口の朝倉勢', 'Asakura at the valley mouth'],
    ['塀の陰に槍が見える！', 'Spears behind the wall!'], ['塀の槍組', 'Wall spearmen'],
    ['橋の守り', 'Bridge guard'], ['谷川の橋', 'The valley stream bridge'],
    ['谷川の橋で追いを止める朝倉の組を討て', 'Cut down the Asakura squad holding the stream bridge'],
    ['橋を落とす。それまで一人も渡すな！', 'We will drop the bridge. Let no one cross until then!'], ['橋の朝倉勢', 'Asakura at the bridge'],
    ['浅瀬から回れ！', 'Go around through the shallows!'], ['浅瀬の朝倉勢', 'Asakura in the shallows'],
    ['義景の旗本', "Yoshikage's guards"], ['山道を大野へ向かう旗本', 'Guards heading up the mountain road to Ono'],
    ['山道を大野へ落ちる朝倉義景の旗本を追い討て', "Run down Asakura Yoshikage's guards fleeing up the mountain road to Ono"],
    ['殿を大野へお送りせよ。ここで防げ！', 'Get our lord to Ono. Hold them here!'],
    ['横の岩場から来るぞ！', 'From the rocks on the flank!'], ['岩場の朝倉勢', 'Asakura among the rocks'],
    ['大野への落人', 'Fugitives bound for Ono'], ['最後の落人の殿', 'The last fugitive rearguard'],
    ['大野の道へ落ちて行く朝倉の落人の殿を討て', 'Cut down the rearguard of Asakura fugitives on the road to Ono'],
    ['道を空けい。大野まで行くのじゃ！', 'Clear the road. We are going to Ono!'], ['落人の殿', 'Fugitive rearguard'],
    ['後ろの組が槍を向けたぞ！', 'The rear squad has leveled spears!'], ['落人の槍組', 'Fugitive spearmen'],
  ] },
  // 長島（1574/9）：砦を落とした後、屋長島・中江の最後の門徒は囲みを破って出ようとした
  nagashima: { faction: 'ikko', flag: 'namu', rows: [
    { dur: 4, rest: [['柴田勝家', '砦は落ちた。だが水際に、まだ門徒が動いておる']] },
    F('岸の舟寄せ', '舟で逃れようとする門徒', '岸で舟に乗ろうとする門徒を止めよ', '門徒の侍', '舟を出せ。囲みの外へ出るのじゃ！',
      [{ name: '岸の門徒', list: [S(1), A(10)], dir: -0.5 }], 30, ['織田の侍', '舟から弓が来るぞ！'], [{ name: '舟の弓衆', list: [B(4)], dir: 0.5 }]),
    F('最後の打って出', '囲みを破ろうとする門徒', '囲みを破って打って出る門徒の組を押し返せ', '門徒の侍', '南無阿弥陀仏。退かずに進め！',
      [{ name: '打って出る門徒', list: [S(2), A(12)] }], 30, ['足軽', '右の堤からも来た！'], [{ name: '堤の門徒', list: [S(1), A(8)], dir: 0.7 }]),
  ], en: [
    ['砦は落ちた。だが水際に、まだ門徒が動いておる', "The fort has fallen. But followers still stir at the water's edge."],
    ['岸の舟寄せ', 'Boats at the bank'], ['舟で逃れようとする門徒', 'Followers trying to escape by boat'],
    ['岸で舟に乗ろうとする門徒を止めよ', 'Stop the followers trying to board boats at the bank'],
    ['舟を出せ。囲みの外へ出るのじゃ！', 'Launch the boats. We are getting out of the encirclement!'], ['岸の門徒', 'Followers at the bank'],
    ['舟から弓が来るぞ！', 'Arrows from the boats!'], ['舟の弓衆', 'Boat archers'],
    ['最後の打って出', 'The last sortie'], ['囲みを破ろうとする門徒', 'Followers trying to break the siege'],
    ['囲みを破って打って出る門徒の組を押し返せ', 'Push back the follower squads sallying out to break the siege'],
    ['南無阿弥陀仏。退かずに進め！', 'Namu Amida Butsu. Do not retreat, advance!'], ['打って出る門徒', 'Sortieing followers'],
    ['右の堤からも来た！', 'More along the right-hand dike!'], ['堤の門徒', 'Followers on the dike'],
  ] },
};
// 12/03 kaito2 毎時（K582 一戦の長さ）：刀根坂の Web 版 act bot 945秒・手元 act bot --mobile 998秒。本筋は364秒で奥の道の段に入り、
//   続きの六戦が一つ九十〜百二十秒（上限七十五秒・新手が遠くから歩いて来て k712Grace で上限が効かない）で約六百秒足されていた
//   →刀根坂だけ一つ三十秒・後の手は十四秒で・出所を本人から二十八〜四十四歩の歩ける所に・初めの組は本人を狙う・新手を湧かせない（金ヶ崎・稲葉山と同じ型）。?k582tone=0 で前
// 12/03 クラウドわ（K582 比叡山の act bot --mobile 1190秒・続きの五段が790→1169秒）：比叡山にも同じ型を当てる。?k582hiei=0 で前
// 12/11 kaito_play_1211 の15・16・17（目の前に敵が湧く・敵が残るのに済む・何もせず段が終わる）：上の三十秒の型は K582（一戦4〜7分）のための物で、
//   K804（kaito 12/07「15分くらいでいい」）で4〜7分の物差しは無くなった→刀根坂・比叡山の三十秒の型と二十八〜四十四歩の出所をやめ、ほかの戦と同じ
//   上限七十五秒・見えない所からの寄せ（hideFrom・初めの組は本人へ寄せる）に戻す。段は本人が討つか場を保った時だけ済む（b_depth の K780）。?k1211_15=0 で前
const K1211_15 = !/[?&]k1211_15=0(&|$)/.test(globalThis.location?.search || '');
const k582short = [];
if (!K1211_15 && !/[?&]k582tone=0/.test(globalThis.location?.search || '')) k582short.push('tonezaka');
if (!K1211_15 && !/[?&]k582hiei=0/.test(globalThis.location?.search || '')) k582short.push('hieizan');
// K1451（テスターB 12/24・act bot 2回とも敗北）：続きの段の谷の僧兵が本人から二百五十m（127,-91）に立ち、七十五秒の上限で着かず『持ち場の務めを果たせず』。
//   → 比叡山の続きの段の寄せは、本人の三十〜六十五m の山道の上・画面の外に組む（数・強さ・波の数は同じ）。?try=1 の裏・?k1451=0 で前
const K1451 = /[?&]try=1(&|$)/.test(globalThis.location?.search || '') && !/[?&]k1451=0(&|$)/.test(globalThis.location?.search || '');   // ?try=1 の裏
const hieiBorn = (rt, from) => {
  const P = rt.player?.u?.pos, W = rt.world;
  if (!P || !W) return null;
  const d = Math.atan2(from.x - P.x, from.z - P.z);
  let seen = null;
  for (const r of [45, 38, 55, 65, 30]) for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI]) {
    const q = { x: P.x + Math.sin(d + da) * r, z: P.z + Math.cos(d + da) * r };
    if (W.walkable?.(q.x, q.z) === false || W.onRoad && !W.onRoad(q.x, q.z)) continue;
    if (Math.abs(W.heightAt(q.x, q.z) - W.heightAt(P.x, P.z)) > 8 || rt.army.wallBetween?.(P, -1, q)) continue;
    if (rt.camera && seenSpot(rt, q.x, q.z)) { seen ||= q; continue; }
    return q;
  }
  // K109：横川の堂の前は南の尾根道より十六m 高く、上の探しで一つも見つからない回は元の遠い斜面（百十m 先・道なき谷の向こう）に出て、着かずに負けていた。
  //   その時だけ、山道の上に限って高さの差を二十四m まで許す
  if (!seen && K1451B) for (const r of [45, 55, 38, 65, 75]) for (let k = 0; k < 72; k++) {
    const da = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI / 36, q = { x: P.x + Math.sin(d + da) * r, z: P.z + Math.cos(d + da) * r };
    if (W.walkable?.(q.x, q.z) === false || !W.onRoad?.(q.x, q.z) || Math.abs(W.heightAt(q.x, q.z) - W.heightAt(P.x, P.z)) > 24) continue;
    if (rt.camera && seenSpot(rt, q.x, q.z)) { seen ||= q; continue; }
    return q;
  }
  return seen;
};
const K1451B = !/[?&]k109oi=0(&|$)/.test(globalThis.location?.search || '');
// 流し直しの三本目は、四つ目の段で敵が目の前に居ても七十五秒で締まった（討0）→ 比叡山の続きの段の上限は百二十秒
if (K1451) { MORE.hieizan.foeBorn = hieiBorn; for (const r of MORE.hieizan.rows) if (r.fight) r.fight.limit = 120; }
// 12/11：上限と出所は戻すが、初めの組は本人を探して寄せる（見えない所に立てた組が着かず、本人が斬れないまま七十五秒で負けた・比叡山 act 763秒）
// 12/12 物差し①（任務は一戦に3〜6つ・同じ任務が二度出ない・mini JPjoy t64）：森部は本筋の五つ（渡れ・押し返せ・槍をそろえよ・旗本を討て・殿を討ち破り追え）の後に続きが三つ付き八つ。
//   『川端の殿を討て』は本筋の『殿を討ち破り、退く斎藤勢を追え』と同じ物を指し、落人は四分目の上乗せ（bot 973秒でまだ新手の段）→続きは『稲葉山の新手』の一つだけに（六つ）。?k1212mo=0 で前
if (!/[?&]k1212mo=0(&|$)/.test(globalThis.location?.search || '')) MORE.moribe.rows = MORE.moribe.rows.filter((r) => !r.fight || r.fight.title === '稲葉山からの新手').filter((r, i, A) => r.fight || A[i + 1]?.fight);
if (K1211_15) for (const id of ['tonezaka', 'hieizan']) { MORE[id].noRefill = true; for (const r of MORE[id].rows) if (r.fight) r.fight.foes[0].hunt = true; }
for (const id of k582short) {
  const T = MORE[id];
  T.noRefill = true;
  for (const r of T.rows) if (r.fight) {
    r.fight.limit = 30; r.fight.foes[0].hunt = true;
    for (const l of r.fight.later) l.t = Math.min(l.t, 14);
  }
  T.fromAt = (rt, P0, d) => {
    const P = rt.player?.u?.alive ? rt.player.u.pos : P0, W = rt.world, A = rt.army;
    for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.6, -2.6, Math.PI]) {
      for (const r of [32, 28, 38, 44]) {
        const q = { x: P.x + Math.sin(d + da) * r, z: P.z + Math.cos(d + da) * r };
        if (W?.walkable && W.walkable(q.x, q.z) === false) continue;
        if ((W?.waterDepthAt?.(q.x, q.z) || 0) > 0.3) continue;
        if (W?.slopeTan && W.slopeTan(q.x, q.z) > 0.7) continue;
        if (A?.wallBetween && A.wallBetween(P, -1, q)) continue;
        if (W?.heightAt && Math.abs(W.heightAt(q.x, q.z) - W.heightAt(P.x, P.z)) > 5) continue;
        return q;
      }
    }
    return { x: P.x + Math.sin(d) * 40, z: P.z + Math.cos(d) * 40 };
  };
}
Object.assign(M0, MORE);
// 12/08 K823 クラウド：箕作の続きの段は三の郭の平場で（本人が本丸から東の尾根の斜面へ出た所を起点にすると、寄せが斜面の上に立ち、
//   act bot が (56,-102) の斜面で矢を受けたまま四十秒動けず時切れ負け 1029秒）。?mk823=0 で前
MORE.mitsukuri.placeAt = () => (typeof location !== 'undefined' && /[?&]mk823=0\b/.test(location.search) ? null : { x: 0, z: -56 });
MORE.hieizan.remake = kaneSteps;   // 1/02 競4-2：⑤を鐘の綱を切る段に（?k0102hk=0 で前）
export { MORE };
export function odaMore2(def, id) {
  moreSteps(def, MORE[id]);
  // 11/27 k365-01（織田編の章の通し：箕作の携帯 act 1080秒＝本丸が落ちた八百秒の後に足した続きの段が走り、共通の十八分の打ち切りで「寄せの間に任務を果たせなかった」）：
  //   oda_more2・4・kg・oke と同じく、足した段の分だけ打ち切りを延ばす（battle_pacing.js）
  def.pacingCap = (def.pacingCap || 1080) + 100 * MORE[id].rows.filter((r) => r.fight).length;
}
// endBattle(rt, won) で終わる戦（森部）：勝つ時だけ続きの段を通してから元の endBattle を呼ぶ
export function odaMoreEnd(def, id) {
  const orig = def.endBattle;
  def.win = function (rt, ...a) { return orig.call(this, rt, ...a); };
  moreSteps(def, MORE[id]);
  def.endBattle = function (rt, won, ...a) { return won ? def.win.call(this, rt, won, ...a) : orig.call(this, rt, won, ...a); };
  // 12/3 クラウドす（K582 森部の act 1080秒の刻限負け）：odaMore2 と同じく、足した段の分だけ共通の十八分の打ち切りを延ばす。
  //   本の戦が九分を越えた回は、続きの三段（各七十五秒まで）の途中で打ち切られていた。
  def.pacingCap = (def.pacingCap || 1080) + 100 * MORE[id].rows.filter((r) => r.fight).length;
}
