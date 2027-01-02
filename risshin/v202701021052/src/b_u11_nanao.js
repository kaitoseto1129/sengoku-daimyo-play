// 上杉編 十一戦目「七尾城の戦い」（天正四年〔1576〕十一月〜天正五年〔1577〕九月十五日・能登 七尾城）。軽い型（light_battle.js）
//   史実：上杉謙信は能登の七尾城（畠山氏の山城）を囲んだ。城を仕切る長続連は織田信長に救いを求めて固く守ったが、
//   城の中に疫病が広がり、九月十五日、遊佐続光・温井景隆らが内から上杉に応じて門を開き、長一族は討たれて城は落ちた。
//   出所：Wikipedia「七尾城の戦い」・七尾市の七尾城跡の案内。くわしくは docs/chapter_uesugi.md
//   畠山家の紋は丸に二つ引両（足利の一門。textures.js の hikiryo2）。01/02 RS0102-39：前は釘抜を替わりに当てていた
import { needMe } from './need_cue.js';
import { withCastle } from './light_castle.js';
import { NANAO_PLAN } from './castles/nanao.js';
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';
// K834（12/08 クラウドし）：共通の倍（field_wide.js・?k824=0 で前）。段・味方・敵・林の x,z は wideCfg、丘・道・林の半径・地の広さ・城の置き所と縄張りの縮めはここで通す
const W = wideOf('u11_nanao');
const WP = (L) => L.map(([x, z]) => [x * W, z * W]);

const UESUGI = { flag: 'uesugi', armor: 0x24221f };
const NANAO = { flag: 'hikiryo2', armor: 0x403630 };
const SPAWN = { x: 0, z: -150 };
const FOOT = { x: 10, z: -80 };         // 城山の麓の口（城方の物見の砦）
const SLOPE = { x: -10, z: -10 };       // 城へ上る尾根の道
const CAMP = { x: 24, z: -40 };         // 尾根の陣（城方の打って出るのを受ける所）
const GATE = { x: 0, z: 60 };           // 七尾城の大手の門
// K652②（11/25 Sanae・家の編を10分前後に）：史実の流れ。城の中の遊佐続光・温井景隆らが上杉に内通した。続連は子の長連龍を城から抜け出させ、
//   安土の信長へ救いを求めに走らせた（『長家家譜』）。逸話の段（K652⑥）＝夜、搦手の谷で遊佐の使いから内応の文を受け取る／城を抜ける連龍の手を追う
const TANI = { x: -42, z: -44 };        // 搦手の谷（遊佐の使いと会う所）
const JOKA = { x: -6, z: -62 };         // K723 二回目：城下（山麓の町・封鎖する所）
const HONMARU = { x: 0, z: 92 };        // K723 二回目：本丸（305m の頂・最後に押さえる所）
const NUKE = { x: 44, z: -4 };          // 城の東の抜け道
const LAST = '本丸へ駆け上がり、抵抗を崩して七尾城を押さえよ';   // 最後の段の任務の字（下の本人の働きの見張りがこの段を見分ける）

// 11/21 クラウド35（K563 ③の質）：七尾城の縄張りを置く（castles/nanao.js・出所 docs/battle_refs/nanao.md）。大手口 (-66,-12)×0.7 を段の大手の門 (0,60) に合わせた。遠景の軽い形
export const u11_nanao = withCastle(lightBattle(wideCfg(W, {
  id: 'u11_nanao',
  date: '天正五年（1577）九月　秋・晴れ　能登国 七尾城',
  intro: '上杉謙信は能登の七尾城を囲んで一年になる。城の中では病が広がり、内から上杉に応じる者が出始めた。',
  history: '天正四年（1576）から、上杉謙信は能登の七尾城を囲んだ。城を仕切る長続連は織田信長に救いを求めて固く守ったが、城の中に病が広がった。天正五年九月十五日、遊佐続光らが内から門を開き、七尾城は落ちた。',
  sides: { a: { name: '上杉謙信の軍', mon: 'uesugi', faction: 'uesugi' }, b: { name: '七尾城の長続連', mon: 'hikiryo2', faction: 'hatakeyama' } },
  force: { a: 20000, b: 6000 },
  allyLook: UESUGI, foeLook: NANAO,
  minutes: 10,
  playerTaken: 0.3,   // K652②：段を足して長くなった分、本人の受ける傷を六割→五割（信長で出陣の一回目が足した段の前後で倒れた）
  restHp: 0.8,   // K652②：途中の立て直しで命を八割まで戻す（長くなった戦の後半で、信長で出陣の一回目が倒れた）
  stepLimit: 100,   // K652②：一つの段は百六十秒で次へ（light_battle.js）
  // 12/11 クラウドろ：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /回り込む城方の足軽|走る城方の足軽|石を落とす城方|尾根の鉄砲の城方|抜け道の弓/,
    still: (name) => /城方の物見|谷の見回り|本丸の守り|城下の守り|米を運ぶ城方|米運びの城方|連龍の殿/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: {
    seed: 1577, time: 'day', autumn: true, fogFar: 420,
    hills: [[0, 100, 70, 34], [-80, 40, 50, 18], [80, 50, 50, 16], [0, 20, 40, 8]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    // 11/21 cloud-19（K563 地形・手書き。標高の asset が来るまで）：城山の麓の口・城へ上る尾根の道・尾根の陣・七尾城の大手の門 を結ぶ道と、丘の森（木の数は森の分を引いて同じ）
    paths: [{ pts: WP([[0, -150], [10, -80], [24, -40], [-10, -10], [0, 60]]), w: 3 }, { pts: WP([[10, -80], [-42, -44]]), w: 3 }, { pts: WP([[24, -40], [44, -4]]), w: 3 }],
    groves: [{ x: 0, z: 100, r: 30, n: 30, kind: 'sugi' }, { x: -80, z: 40, r: 25, n: 30, kind: 'sugi' }].map((g) => ({ ...g, r: g.r * W })),
    ...(W > 1 ? { groundHalf: Math.round(180 * W), moveLim: Math.round(176 * W) } : {}),
    trees: 560, tufts: 1800,
  },
  allies: [
    { name: '上杉謙信の旗本', at: { x: SPAWN.x - 18, z: SPAWN.z - 12 }, fixed: true, list: [busho('上杉謙信'), uS(6), uA(10)] },
    { name: '先手の足軽', at: { x: SPAWN.x + 12, z: SPAWN.z + 6 }, list: [uS(2), uA(20)] },
    // 11/21 クラウド42（司令塔「倒れは本人の側で直す」）：章の通しで尾根の守り（足軽27）に囲まれて105秒で倒れた。本人の脇に付く槍の組を足す（敵は変えない）
    { name: '槍の組頭の手', at: { x: SPAWN.x + 4, z: SPAWN.z + 10 }, list: [uS(2), uA(12)] },
    { name: '鉄砲衆', at: { x: SPAWN.x - 10, z: SPAWN.z + 10 }, list: [uS(1), uG(8)] },
    { name: '弓衆', at: { x: SPAWN.x + 24, z: SPAWN.z }, list: [uS(1), { type: 'bow', n: 8 }] },
  ],
  steps: [
    // K355（12/05 iMac）：漫画の場面は見出しで出す。信長のシェフ20・センゴク天正記8（七尾城）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('割れる城内', '上杉に付く遊佐と、織田を頼む長。城の評定は二つに割れる')), dur: 12, heal: 0, say: [
      ['組頭', '……あれが七尾城か。山の上まで、曲輪と石垣が幾つも重なっておる', 3.4],
      ['上杉謙信', '城の中は病で弱っておる。今宵、内から門を開くという知らせが来た', 3.4],
      ['上杉謙信', 'その前に麓の砦を払い、尾根の道を取れ', 3.0]] },
    { kind: 'fight', at: FOOT, obj: '城山の麓の砦で、城方の物見を払う', title: '城山の麓', sub: '麓の砦に城方の物見',
      say: [['組頭', '砦の柵を越えよ！　城へ知らせを走らせるな！', 3]],
      foes: [{ name: '城方の物見', from: { x: FOOT.x - 6, z: FOOT.z + 8 }, list: [uS(2), uA(21)] },
        { name: '城方の弓', from: { x: FOOT.x + 14, z: FOOT.z + 12 }, list: [uS(1), { type: 'bow', n: 5 }] }],
      later: [{ t: 40, say: ['組頭', '新手が来るぞ！　構え直せ！'], foes: [{ name: '新手', from: { x: FOOT.x + 30, z: FOOT.z + 30 }, list: [uS(2), uA(15)] }] }],
      reward: '城山の麓の砦を取った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: FOOT.x + 14, z: FOOT.z + 12 }, obj: '麓の林で、伏せた城方の弓を討て', limit: 90,
      say: [['組頭', '伏せた城方の弓が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '伏せた城方の弓', from: { x: FOOT.x + 22, z: FOOT.z + 24 }, list: [uS(2), uA(6), uB(3)] }],
      reward: '伏せた城方の弓を破った' },
    // K723 二回目（要件書③城下を封鎖）：山麓の城下の町を押さえ、城へ米と水の入る道を塞ぐ
    { kind: 'fight', at: JOKA, obj: '山麓の城下の町を封じ、城へ米を運ぶ道を塞げ', title: '城下', sub: '町を押さえ、七尾城を山の上に孤立させる',
      say: [['上杉謙信の使番', '殿より。城下を封じよ。米も水も、一粒たりとも山へ上げさせるな', 3.4]],
      foes: [{ name: '城下の守り', from: { x: JOKA.x + 4, z: JOKA.z + 12 }, list: [uS(2), uA(18)] },
        { name: '米を運ぶ城方', from: { x: JOKA.x - 14, z: JOKA.z + 20 }, list: [uS(1), uA(10), uB(3)] }],
      later: [{ t: 35, say: ['見張り', '町の裏から城方が米を担いで山へ走る！'], foes: [{ name: '米運びの城方', from: { x: JOKA.x + 22, z: JOKA.z + 26 }, list: [uS(1), uA(10)] }] }],
      reward: '城下を封じた' },
    { kind: 'move', at: TANI, label: '搦手の谷', obj: '夜の搦手の谷へ忍び、遊佐続光の使いから内応の文を受け取る', r: 10,
      say: [['上杉謙信', '遊佐の使いが谷へ下りてくる。長の者に見つかるな', 3.2], ['組頭', '松明を消せ。声を立てるな', 3]],
      ambush: { d: 16, say: ['城方の侍', '谷に人影！　遊佐の手の者か！　斬れ！'], foes: [{ name: '谷の見回り', from: { x: TANI.x - 20, z: TANI.z + 22 }, list: [uS(2), uA(12)] }] } },
    { kind: 'fight', at: SLOPE, obj: '尾根の道を上り、城方の守りを崩す', title: '尾根の道', sub: '細い尾根に城方が構える',
      say: [['上杉謙信の使番', '殿より。尾根の道を押さえ、門の前まで兵を寄せよ', 3.2]],
      foes: [{ name: '尾根の守り', from: { x: SLOPE.x, z: SLOPE.z + 12 }, list: [uS(3), uA(27)] },
        { name: '城方の鉄砲', from: { x: SLOPE.x + 16, z: SLOPE.z + 18 }, list: [uS(1), uG(5)] }],
      later: [{ t: 40, say: ['組頭', '新手が来るぞ！　構え直せ！'], foes: [{ name: '新手', from: { x: SLOPE.x + 30, z: SLOPE.z + 30 }, list: [uS(2), uA(15)] }] }],
      reward: '尾根の道を取った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: SLOPE.x + 14, z: SLOPE.z + -14 }, obj: '尾根の曲がりで、鉄砲を構える城方を払え', limit: 90,
      say: [['組頭', '尾根の鉄砲の城方が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '尾根の鉄砲の城方', from: { x: SLOPE.x + 22, z: SLOPE.z + -2 }, list: [uS(1), uA(6), uG(4)] }],
      reward: '尾根の鉄砲の城方を破った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: SLOPE.x + -14, z: SLOPE.z + 10 }, obj: '尾根の坂で、石を落とす城方の足軽を討て', limit: 90,
      say: [['組頭', '石を落とす城方の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '石を落とす城方の足軽', from: { x: SLOPE.x + -6, z: SLOPE.z + 22 }, list: [uS(2), uA(10)] }],
      reward: '石を落とす城方の足軽を破った' },
    { kind: 'rest', banner: ['城の中の疫病', '避難の民があふれた城に、病が広がっている'], dur: 11, heal: 0.35, say: [['組頭', '尾根で押し返された。上から石と弾が降る。無理に登るな', 3.2], ['上杉謙信', '一度、囲みの陣へ戻れ。攻め急がず、城を干す', 3], ['見張り', '幼い城主の春王丸殿も、病で亡くなられたそうじゃ', 3.2]] },   // K652②：段が増えた分の立て直し（手当てと組の集め直し。待つ秒で稼ぐためではない）
    { kind: 'hold', at: CAMP, label: '尾根の陣', obj: '尾根の陣で、城から打って出た兵を受け止める', r: 18, dur: 100,
      title: '打って出る', sub: '長続連が最後の力で城から打って出る',
      say: [['上杉謙信', '長の者どもが死に物狂いで来る。陣を崩すな', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '城から兵が下りてくるぞ！'], foes: [{ name: '長続連の手', from: { x: CAMP.x - 8, z: CAMP.z + 40 }, list: [uS(4), uA(24)] }] },
        { t: 34, say: ['組頭', '二の手じゃ！　脇を固めよ！'], foes: [{ name: '長綱連の手', from: { x: CAMP.x + 30, z: CAMP.z + 30 }, list: [uS(3), uA(15)] }] },
        { t: 70, say: ['見張り', 'まだ来る！　三の手じゃ！'], foes: [{ name: '三の手', from: { x: CAMP.x - 30, z: CAMP.z + 36 }, list: [uS(3), uA(18)] }] }],
      reward: '城から打って出た兵を受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: CAMP.x + -16, z: CAMP.z + 12 }, obj: '陣の脇で、回り込む城方の足軽を斬り払え', limit: 90,
      say: [['組頭', '回り込む城方の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '回り込む城方の足軽', from: { x: CAMP.x + -8, z: CAMP.z + 24 }, list: [uS(2), uA(10)] }],
      reward: '回り込む城方の足軽を破った' },
    { kind: 'fight', at: NUKE, obj: '城の東の抜け道で、安土へ走る長連龍の手を追う', title: '抜け道', sub: '長続連は子の連龍を城から抜け出させ、信長へ走らせた',
      say: [['見張り', '東の抜け道を下りる一手がおる！　長の旗じゃ！', 3.2], ['上杉謙信の使番', '殿より。信長に知らせを届けさせるな。追え！', 3.2]],
      foes: [{ name: '長連龍の供の手', from: { x: NUKE.x + 6, z: NUKE.z + 12 }, list: [uS(3), uA(16)] },
        { name: '抜け道の弓', from: { x: NUKE.x - 12, z: NUKE.z + 18 }, list: [uS(1), { type: 'bow', n: 5 }] }],
      later: [{ t: 35, say: ['組頭', '殿を務める者が踏みとどまる！　連龍は先へ逃げた！'], foes: [{ name: '連龍の殿', from: { x: NUKE.x + 26, z: NUKE.z - 10 }, list: [uS(3), uA(12)] }] }],
      reward: '連龍の供の手を崩した（連龍は安土へ逃れた）' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: NUKE.x + 12, z: NUKE.z + -12 }, obj: '抜け道の杉の間で、走る城方の足軽を追え', limit: 90,
      say: [['組頭', '走る城方の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '走る城方の足軽', from: { x: NUKE.x + 20, z: NUKE.z + 0 }, list: [uS(2), uA(10)] }],
      reward: '走る城方の足軽を破った' },
    { kind: 'rest', dur: 6, heal: 0.35, say: [['組頭', '息を整えよ。門が開けば、すぐに駆け込むぞ', 3]] },   // 12/03 K582 クラウドせ：抜け道から大手・門の内・本丸と休み無く続き、足軽の本人が門の内で倒れた（手元 act bot 782秒）→大手の前に一息
    // 12/03 K582 クラウドせ：城は (46,68) に 0.7 倍で置く＝大手口は (0,59.6)、その内の西の丸は x−11〜11・z60〜72 の柵、東隣の二の丸は x14〜35 の柵、
    //   三の丸は x14〜36・z81〜99 の柵。前は長の兵が西の丸の内 (0,68) に出て柵の角 (10,60) で一点に重なり止まり（★★）、新手は三の丸の柵の内 (30,90) に出て、
    //   本人が柵の外の角 (13〜15,57〜62) で柵越しに三組に突かれて倒れた→段を大手の口の真っ直ぐ外（門から打って出る長の兵を迎える）へ、新手は柵の外の北西から
    { kind: 'fight', at: { x: GATE.x, z: GATE.z - 10 }, obj: '内から開いた大手の門の前で、打って出る長の兵を討つ', title: '大手の門', sub: '遊佐続光らが内から門を開いた',
      say: [['上杉謙信の使番', '門が開いた！　内応の者には手を出すな。長の兵だけを討て', 3.4]],
      // 直した一回目の手元 act bot で、足軽の本人が門を出た二十八人に一度に囲まれ七秒で倒れた→同じ数を二度に分けて門から出す
      foes: [{ name: '長の残りの兵', from: { x: GATE.x, z: GATE.z - 5 }, list: [uS(2), uA(12)] }],
      later: [{ t: 20, say: ['見張り', '門の内から、長の兵がまだ出てくる！'], foes: [{ name: '長の二の手', from: { x: GATE.x + 4, z: GATE.z - 4 }, list: [uS(2), uA(12)] }] },
        { t: 50, say: ['組頭', '新手が来るぞ！　構え直せ！'], foes: [{ name: '新手', from: { x: GATE.x - 26, z: GATE.z - 16 }, list: [uS(2), uA(15)] }] }],
      reward: '七尾城の大手の門を破った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    // 12/03 K582 クラウドせ：前は段が西の丸の柵の西の際 (−12,70)・敵は寺屋敷の柵の内 (−4,82) に出た→柵の外の西 (−18,58) で、敵も柵の外から
    { kind: 'fight', at: { x: GATE.x - 18, z: GATE.z - 2 }, obj: '大手の門の脇で、残る城方を払え', limit: 90,
      say: [['組頭', '残る城方の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '残る城方の足軽', from: { x: GATE.x - 22, z: GATE.z + 8 }, list: [uS(2), uA(10)] }],
      reward: '残る城方の足軽を破った' },
    // K723 二回目（要件書⑩本丸確保）：大手の門の内から、山の頂の本丸へ。畠山側の抵抗の最後
    // 12/03 K582 クラウドせ：終わりの段は五十一人で、戦の百秒の上限（stepLimit）に切られ、勝ちの印の前に最後の札が〔失〕になった（Web 1042秒・手元 771秒）→この段だけ百七十秒・敵は五十一→四十人（後の手を近くから）
    { kind: 'fight', at: HONMARU, limit: 170, obj: LAST, title: '本丸', sub: '標高三百メートル。城下から見上げた山の頂に、畠山の旗が残る',
      say: [['上杉謙信の使番', '殿より。本丸を取れ。畠山の旗を下ろせ', 3.2]],
      foes: [{ name: '本丸の守り', from: { x: HONMARU.x, z: HONMARU.z + 10 }, list: [uS(3), uA(14)] },
        { name: '長の旗本', from: { x: HONMARU.x + 12, z: HONMARU.z + 12 }, list: [uS(2), uA(6), uB(3)] }],
      later: [{ t: 30, say: ['組頭', '城内の者が本丸へ逃げ込む！　囲め！'], foes: [{ name: '本丸へ逃げ込む城方', from: { x: HONMARU.x - 14, z: HONMARU.z + 16 }, list: [uS(2), uA(10)] }] }],
      reward: '七尾城の本丸を押さえた' },
  ],
  win: {
    banner: '落城', sub: '城の内から門が開き、七尾城は落ちた。能登は上杉の手に入った', award: '七尾城を落とした',
    say: [['上杉謙信の使番', '七尾の城、落ちました。長の一族は討たれました', 3.2],
      ['上杉謙信', '霜は軍営に満ちて秋気清し……。能登の月を見よ', 3.6],   // 12/25 kaito2（K494 上杉編の名場面）：十三夜の詩の続き・春王丸の病死
      ['上杉謙信', '数行の過雁、月三更。越山あわせ得たり、能州の景……', 4]],
  },
})), { plan: NANAO_PLAN, at: { x: 46 * W, z: 68 * W }, lift: 30, scale: 0.7 * W, team: 1, life: false });
// 12/25 kaito 12/06「任務は本人がやらないと進まない」：最後の段は、場を歩き回っただけでは刻限で勝ちにしない（試し遊び：敵を残したまま「合戦に勝利」）。
//   本人がこの段で一人でも討つ・当てる・刃を六秒振る（敵が尽きた場では一度振るか、戦で討った本人が十歩歩く）までは「場に居た秒」を数えない＝刻限は残り、
//   していなければ共通の K780 の負け（持ち場の務め）になる。働いた本人は前の通り。?k1211_17=0 で前
const WORK = !/[?&]k1211_17=0\b/.test(typeof location !== 'undefined' ? location.search : '');
const lastStep = (rt) => (rt.flags.dp?.cur?.s._o?.obj === LAST ? rt.flags.dp.cur : null);
function worked(rt, C) {
  const kills = rt.stats?.kills || 0;
  if (kills - C.k0 >= 1 || C.jibunHit || (C.act || 0) >= 6 || rt.ncWalked === 'u11') return true;   // ncWalked：知らせの印まで歩いた（need_cue.js）
  const p = rt.player.u.pos;
  const gone = !C.later?.length && !C.pend?.length && !C.groups.some((g) => g?.count && !g.routed) && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 44;
  return gone && ((C.act || 0) > 0 || kills > 0 && !!C.jibunP && Math.hypot(p.x - C.jibunP.x, p.z - C.jibunP.z) >= 10);
}
u11_nanao.onPlayerHit = ((hit0) => function (rt, v) {
  hit0?.call(this, rt, v);
  const C = lastStep(rt);
  if (C && v.team !== rt.player.u.team && !v.isStruct && !v.civ) C.jibunHit = true;
})(u11_nanao.onPlayerHit);
const update0 = u11_nanao.update;
u11_nanao.update = function (rt, dt) {
  const C = WORK ? lastStep(rt) : null;
  if (C) {
    const u = rt.player.u;
    C.jibunP ||= { x: u.pos.x, z: u.pos.z };
    if (u.swing || u.atk) C.act = (C.act || 0) + dt;
    const s = C.s;
    if (!s.jibunHeld) {
      s.jibunHeld = true;
      const tick = s.tick;
      // 段の tick は打ち切りと「した」の見立て（b_depth.js depthTick）より先に回る
      s.tick = (r, c, ...a) => {
        const fin = tick.call(s, r, c, ...a), ok = worked(r, c);
        // 働くまでの場の秒は脇へ置き、働いた所で戻す（先に立っていて後で斬った本人は前の通り数える）
        for (const k of ['nearT', 'clearT']) { const h = k + 'Held'; if (ok) { if (c[h]) c[k] = (c[k] || 0) + c[h]; c[h] = 0; } else { c[h] = (c[h] || 0) + (c[k] || 0); c[k] = 0; } }
        return fin;
      };
    }
  }
  return update0.call(this, rt, dt);
};
export default u11_nanao;

// 共通の知らせ（need_cue.js）：最後の段を本人がまだ務めていない間。新手がまだ来るなら歩く道は開かない
const update1 = u11_nanao.update;
u11_nanao.update = function (rt, dt) {
  const r = update1.call(this, rt, dt), C = WORK && !rt.over ? lastStep(rt) : null;
  if (C && !worked(rt, C)) needMe(rt, 'u11', C.at, '本丸', null, !!(C.later?.length || C.pend?.length)).push(...C.groups);
  return r;
};
