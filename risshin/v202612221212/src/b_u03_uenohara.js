// 上杉編 三戦目「上野原の戦い」（第三次川中島・弘治三年〔1557〕八月）。軽い型（light_battle.js）
//   史実：弘治三年二月、武田方が雪の中で葛山城（長野市の西）を落とした。景虎は四月に出陣して善光寺に入り、武田方の城を攻めたが
//   晴信は決戦を避けた。八月、上野原（今の長野市上野か）で両軍が戦い、勝ち負けははっきりせず、景虎は九月に越後へ戻った。
//   出所：Wikipedia「川中島の戦い」（第三次合戦）・長野市の葛山城跡の案内。天気は docs/weather_takeda_uesugi.md（晩夏の晴れ）
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { uView } from './u_view.js';
import { wideOf, wideCfg } from './field_wide.js';

// 12/08 K834 クラウドら：共通の倍（field_wide.js）。段・味方・敵の座標は wideCfg、川・丘・道・林・遠くの陣と地の広さはここで通す。?k824=0 で前
const W = wideOf('u03_uenohara');
const WP = (L) => L.map(([x, z]) => [x * W, z * W]);

const UESUGI = { flag: 'uesugi', armor: 0x24221f };
const TAKEDA = { flag: 'takeda', armor: 0x502b24 };
const SPAWN = { x: -10, z: -140 };
const KATSURA = { x: -70, z: -70 };      // 葛山の麓（落ちた城の下の武田の番兵）
// K652②（11/25 Sanae・家の編を10分前後に）：四月、景虎は武田方の山田城・福島城を取り返し（11/25 測り直し：段の続けざまで倒れたので山田城の段はやめた）、五年前に壊した旭山城を取り立て直して陣にした（『上杉家文書』景虎の書状・長野市の史跡の案内）。
//   逸話の段（K652⑥）＝旭山の古い城跡に柵を立て直す間、武田の寄せを本人が受ける
const ASAHI = { x: -70, z: -14 };        // 旭山の古い城跡の裾
const ROAD = { x: -20, z: -20 };        // 善光寺の北の道
const UENO = { x: 20, z: 30 };          // 上野原の野
const RIDGE = { x: 60, z: 96 };         // 上野原の北の尾根の口

export const u03_uenohara = lightBattle(wideCfg(W, {
  id: 'u03_uenohara',
  // K723 二回目：尾根の向こうの武田の本隊（山の連なり）と手前の上杉の本隊
  setup(rt) { uView(rt, [[-30 * W, -180 * W, 'uesugi', 0, 180]], [[84 * W, 192 * W, 'takeda'], [100 * W, 196 * W, 'takeda']]); },
  date: '弘治三年（1557）八月　晩夏・晴れ　信濃国 上野原',
  intro: '葛山城が武田に落とされた。長尾景虎は善光寺に入り、北信濃の武田方を追い払おうとする。',
  history: '弘治三年（1557）二月、武田方は雪の中で葛山城を落とした。景虎は四月に善光寺へ出陣し、武田方の城を攻めたが、晴信は決戦を避けた。八月、上野原で両軍が戦ったが勝負はつかず、景虎は九月に越後へ戻った。',
  sides: { a: { name: '長尾景虎の軍', mon: 'uesugi', faction: 'uesugi' }, b: { name: '武田晴信の軍', mon: 'takeda', faction: 'takeda' } },
  force: { a: 8000, b: 9000 },
  allyLook: UESUGI, foeLook: TAKEDA,
  thick: true,   // 型の受けの段の厚み（三の手・新手）を使う
  allyDmg: 0.3,   // 味方の刃（11/21 型の既定 0.4 では味方が先に討ち切り、本人の討ち取りが少なかった）
  minutes: 10,
  playerTaken: 0.4,   // K652②：段を足して長くなった分、本人の受ける傷を六割→五割（信長で出陣の一回目が足した段の前後で倒れた）
  restHp: 0.8,   // K652②：途中の立て直しで命を八割まで戻す（長くなった戦の後半で、信長で出陣の一回目が倒れた）
  stepLimit: 90,   // K652②：一つの段は上限の秒で次へ（light_battle.js）。11/29 kaito2 毎時二（K582）：act bot --mobile で一戦 997秒（十分の二倍近く）＝段6・段8 が百四十〜百六十秒まで続いた→九十秒に
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  // 12/07 クラウドを：K781 左右の翼（sayu_army.js）は、上野原で先に斬り合った武田の先手・鉄砲・脇の槍・新手・二の手を先に。晴信の本隊の殿と景虎の旗本は決戦を避けてにらむだけで二線に立つ（?k781sayu=0 で前）
  sayu: {
    first: /武田の先手|武田の鉄砲|武田の脇の槍|武田の新手|武田の二の手|武田の物見|葛山の武田勢|武田の番兵/,
    still: (name) => /長尾景虎の旗本|武田の殿|武田の旗本|武田晴信/.test(name),
  },
  world: {
    seed: 1557, time: 'day', fogFar: 460,
    hills: [[-120, -60, 50, 26], [-150, 0, 50, 18], [90, 140, 70, 22], [150, 40, 60, 12]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    // 11/27 cloud-19（K563 地形・標高の asset が来るまで手書き）：善光寺の北の道から上野へ向かう間を、葛山の麓から東へ浅川が流れる
    //   （今の長野市浅川・上野の地図から推した＝推し）。浅い流れ（徒で渡れる）。始まりの陣と葛山の麓の間
    river: WP([[-220, -104], [-120, -100], [-40, -108], [60, -100], [220, -106]]), riverW: 8, riverDepth: 0.4,
    // 11/21 cloud-19（K563 地形・手書き。標高の asset が来るまで）：葛山の麓・善光寺の北の道・上野原の野・上野原の北の尾根の口 を結ぶ道と、丘の森（木の数は森の分を引いて同じ）
    paths: [{ pts: WP([[-10, -140], [-70, -70], [-70, -14], [-20, -20], [20, 30], [60, 96]]), w: 3 }],
    groves: [{ x: -120, z: -60, r: 25, n: 30, kind: 'sugi' }, { x: 90, z: 140, r: 30, n: 30, kind: 'sugi' }].map((g) => ({ ...g, x: g.x * W, z: g.z * W, r: g.r * W })),
    ...(W > 1 ? { groundHalf: Math.round(260 * W), moveLim: Math.round(240 * W) } : {}),
    trees: 500, tufts: 2000,
  },
  allies: [
    { name: '長尾景虎の旗本', at: { x: SPAWN.x - 16, z: SPAWN.z - 10 }, fixed: true, list: [busho('長尾景虎'), uS(6), uA(10)] },
    { name: '先手の足軽', at: { x: SPAWN.x + 12, z: SPAWN.z + 6 }, list: [uS(2), uA(20)] },
    { name: '鉄砲衆', at: { x: SPAWN.x - 12, z: SPAWN.z + 8 }, list: [uS(1), uG(8)] },
  ],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので 信長のシェフ21（上杉の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('決戦を避ける武田', '葛山を落とされた景虎は、野の決戦を求める')), dur: 12, heal: 0, say: [
      ['長尾景虎', '葛山の城を落とされた。落合の者らの仇を討つ', 3.4],
      ['長尾景虎', '葛山の麓に武田の番兵が残る。まずそれを払え', 3.2]] },
    { kind: 'fight', at: KATSURA, obj: '葛山の麓で、武田の番兵を払う', title: '葛山', sub: '落ちた城の下に武田の番兵が残る',
      say: [['組頭', '城の下の柵じゃ。槍を揃えて押せ！', 3]],
      foes: [{ name: '武田の番兵', from: { x: KATSURA.x + 6, z: KATSURA.z + 8 }, list: [uS(3), uA(16)] },
        { name: '武田の番の弓', from: { x: KATSURA.x - 12, z: KATSURA.z + 14 }, list: [uS(1), { type: 'bow', n: 6 }] }],
      reward: '葛山の麓で武田の番兵を払った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: KATSURA.x + 14, z: KATSURA.z + 10 }, obj: '葛山の麓の林で、伏せた武田の弓を討て', limit: 60,
      say: [['組頭', '伏せた武田の弓が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '伏せた武田の弓', from: { x: KATSURA.x + 22, z: KATSURA.z + 22 }, list: [uS(2), uA(6), uB(3)] }],
      reward: '伏せた武田の弓を破った' },
    { kind: 'rest', dur: 8, heal: 0.35, say: [['組頭', '息を整えよ。手負いは後ろへ回せ', 3]] },   // K652②：段が増えた分の立て直し（手当てと組の集め直し。待つ秒で稼ぐためではない）
    { kind: 'hold', at: ASAHI, label: '旭山の城跡', obj: '旭山の古い城跡に柵を立て直す間、武田の寄せを受ける', r: 16, dur: 55,   /* 11/29 kaito2 毎時二：一戦の長さ 70→55 */
      title: '旭山の取り立て', sub: '五年前に壊した旭山の城を、上杉の陣に立て直す',
      say: [['長尾景虎', '旭山を取り立てれば、葛山を落とした武田の喉元に刃を当てられる', 3.4], ['普請の者', '柵の木を運びまする！　寄せる敵を防いでくだされ！', 3.2]],
      waves: [
        { t: 6, say: ['武田の侍', '旭山に城を立てさせるな！'], foes: [{ name: '葛山の武田勢', from: { x: ASAHI.x + 10, z: ASAHI.z - 44 }, list: [uS(3), uA(16)] }] },
        { t: 36, say: ['組頭', '裏の谷からも来る！'], foes: [{ name: '武田の谷の手', from: { x: ASAHI.x - 30, z: ASAHI.z + 30 }, list: [uS(2), uA(12)] }] }],
      reward: '旭山の城を立て直した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: ASAHI.x + 16, z: ASAHI.z + 12 }, obj: '旭山の柵の外で、柵を壊す武田の足軽を討て', limit: 60,
      say: [['組頭', '柵を壊す武田の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '柵を壊す武田の足軽', from: { x: ASAHI.x + 24, z: ASAHI.z + 24 }, list: [uS(2), uA(10)] }],
      reward: '柵を壊す武田の足軽を破った' },
    { kind: 'move', at: ROAD, label: '善光寺の北の道', obj: '善光寺の北の道へ出る', r: 12,
      say: [['長尾景虎の使番', '殿より。晴信の兵が上野原へ出た。道を北へ', 3.2]] },
    { kind: 'fight', at: UENO, obj: '上野原で、武田の先手とぶつかる', title: '上野原', sub: '武田の先手が野に出てきた',
      say: [['武田の侍', '越後の者を野で討ち取れ！', 3]],
      foes: [{ name: '武田の先手', from: { x: UENO.x - 4, z: UENO.z + 12 }, list: [uS(3), uA(20)] },
        { name: '武田の鉄砲', from: { x: UENO.x + 16, z: UENO.z + 18 }, list: [uS(1), uG(6)] }],
      later: [{ t: 40, say: ['組頭', '右から武田の槍が来るぞ！'], foes: [{ name: '武田の脇の槍', from: { x: UENO.x + 30, z: UENO.z + 4 }, list: [uS(2), uA(14)] }] }],
      reward: '上野原で武田の先手を押し返した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: UENO.x + -16, z: UENO.z + 12 }, obj: '上野原の野で、横から寄せる武田の足軽を受け止めよ', limit: 60,
      say: [['組頭', '横から寄せる武田の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '横から寄せる武田の足軽', from: { x: UENO.x + -8, z: UENO.z + 24 }, list: [uS(2), uA(10)] }],
      reward: '横から寄せる武田の足軽を破った' },
    { kind: 'hold', at: { x: UENO.x + 6, z: UENO.z + 24 }, label: '上野原の畦', obj: '畦で、武田の新手を受け止める', r: 16, dur: 60,   /* 11/29 kaito2 毎時二：一戦の長さ 80→60 */
      title: '武田の新手', sub: '尾根から武田の新手が下りてくる',
      say: [['長尾景虎', '退くな。ここで受ければ晴信も出ては来られぬ', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '尾根から新手じゃ！'], foes: [{ name: '武田の新手', from: { x: UENO.x + 10, z: UENO.z + 64 }, list: [uS(3), uA(18)] }] },
        { t: 36, say: ['組頭', '二の手が来る！　畦を離れるな！'], foes: [{ name: '武田の二の手', from: { x: UENO.x - 20, z: UENO.z + 60 }, list: [uS(2), uA(14)] }] }],
      reward: '畦で武田の新手を受け止めた' },
    { kind: 'fight', at: RIDGE, obj: '尾根の口で、退く武田の殿を崩す', title: '尾根の口', sub: '武田が尾根へ退く', limit: 90,
      say: [['長尾景虎の使番', '晴信は退く。尾根の口まで追え。山へは入るな', 3.2]],
      foes: [{ name: '武田の殿', from: { x: RIDGE.x, z: RIDGE.z + 6 }, list: [uS(4), uA(16)] }],
      // K723 ⑥伏兵：追うと杉の陰から横槍が入り、隊が分かれる
      later: [{ t: 40, say: ['見張り', '杉の陰に伏兵！　横から来るぞ！　隊が分かれる！', 3.4], foes: [{ name: '武田の伏兵', from: { x: RIDGE.x + 26, z: RIDGE.z - 8 }, list: [uS(1), uA(8)] }] }],
      reward: '尾根の口で武田の殿を崩した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: RIDGE.x + -14, z: RIDGE.z + -10 }, obj: '尾根の口の杉の間で、追って来る武田の鉄砲を払え', limit: 60,
      say: [['組頭', '追って来る武田の鉄砲が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '追って来る武田の鉄砲', from: { x: RIDGE.x + -6, z: RIDGE.z + 2 }, list: [uS(1), uA(6), uG(4)] }],
      reward: '追って来る武田の鉄砲を破った' },
    // K723 ⑦分断→⑧立て直す：伏兵で切れた隊を集め直す
    { kind: 'rest', dur: 8, heal: 0.35, say: [['組頭', '隊が二つに切れた！　旗の下へ集まれ！', 3.2], ['長尾景虎の使番', '殿より。立て直せ。槍を揃えて、峠口まで押す', 3.4]] },
    { kind: 'fight', at: { x: RIDGE.x + 12, z: RIDGE.z + -22 }, obj: '尾根の道で、逃げる武田の旗本を追え', limit: 60,
      say: [['組頭', '逃げる武田の旗本が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '逃げる武田の旗本', from: { x: RIDGE.x + 20, z: RIDGE.z + -10 }, list: [uS(2), uA(10)] }],
      reward: '逃げる武田の旗本を破った' },
    // K723 ⑨峠口まで押す
    { kind: 'move', at: { x: 96, z: 140 }, label: '峠口', obj: '峠口まで押し上げ、武田が山へ退くのを見届ける', r: 22, max: 60,
      say: [['長尾景虎', '峠口までじゃ。山へは入るな', 3.2]] },
  ],
  win: {
    banner: '上野原', sub: '勝負はつかず、晴信はまた山へ退いた', award: '上野原で武田の新手を受け止めた',
    say: [['長尾景虎の使番', '武田は尾根の向こうへ。追っても出ては来ませぬ', 3.2],
      ['長尾景虎', '勝っても晴信は倒れぬ。この対陣も、もう何年になるか。秋が来る前に越後へ戻る', 3.4]],
  },
}));
export default u03_uenohara;
