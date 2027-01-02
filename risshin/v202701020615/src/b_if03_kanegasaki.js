// もしも編 三戦目「金ヶ崎、塞がれた退き口」（元亀元年〔1570〕四月二十八日・もしも）。軽い型（light_battle.js）。K664・K781・docs/chapter_if.md の頭の 3
//   史実：浅井長政の離反で織田勢は越前から退き、信長は朽木元綱の助けで朽木谷を抜けて京へ戻った。金ヶ崎の殿は木下藤吉郎ら。
//   もしも：朽木元綱が信長を通さず、谷の道を閉ざす。殿の木下の組は、浅井の伏兵がいる尾根道を夜に抜ける。
//   自分：殿の木下藤吉郎の組の足軽。元綱の真意は作中で決めつけない。信長の安否も「峠を越えた」所まで。
//   出所：docs/requirements/金ヶ崎、塞がれた退き口（もしも）_15分設計.md（布陣図 p-04・任務 M01〜M10）・prototype/tools/fujin_sat_if.py の if03。
// 作り（元の戦を使い回す・作り直さない）：織田編の金ヶ崎（b_kanegasaki.js）の world（国土地理院の標高・笙の川・退き道・林）をそのまま写し、
//   金ヶ崎城の曲輪・木戸・物見は kgCastleBuild で建てる。向きも同じ：北（−z）が金ヶ崎城と朝倉の追手、南（+z）が退き道と朽木への谷。
//   夕方から夜へ（dusk）。12/08 クラウドす
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { kanegasaki, kgCastleBuild } from './b_kanegasaki.js';
import { isEn, addEn } from './i18n.js';

const ODA = { flag: 'oda', armor: 0x2c2c30 };
const ASAKURA = { flag: 'asakura', armor: 0x2a2826 };
// 置き場（織田編の金ヶ崎の物差し：退き道は (8,−50)→(8,12) の橋→(−10,60)→(−26,104)→(−54,150)→(−70,176)。城は北の (48,−160)）
const SPAWN = { x: 8, z: -14 };           // 麓の殿の陣（城の木戸の下）
const GATE = { x: 8, z: -40 };            // 金ヶ崎の麓の木戸（一の備の所）
const HIKIDA = { x: 56, z: -26 };         // 東の疋田の道（朝倉の別手が来る）
const TORIDE = { x: 2, z: 34 };           // 笙の川の南の砦（本隊の最後尾を見送る）
const TANI = { x: -46, z: 136 };          // 朽木谷の口（若狭への道の手前）
const ONE_IRI = { x: -23, z: 96 };        // 尾根道の入り口（狭路の砦の所）
const ONE = { x: -14, z: 72 };            // 尾根道（浅井の伏兵）
const TOGE = { x: -64, z: 170 };          // 峠（谷の脇を抜けた先）

const OBJ = ['金ヶ崎城の木戸へ移動し、持ち場を確かめよ', '木戸の前で追手の先触れを止めよ', '木戸で本隊の退き口を守れ', '朽木谷の口へ移動せよ', '谷の口で朽木の兵を押し退けよ',
  '尾根道へ移動せよ', '尾根道で浅井の伏兵を退けよ', '尾根道の入り口で追手を止めよ', '夜の山道を進め', '峠を越えよ：峠の見張りを払え'];
if (isEn()) addEn([
  ['金ヶ崎、塞がれた退き口', 'Kanegasaki: The Closed Road'], ['越前国 金ヶ崎（もしも）', 'Kanegasaki, Echizen (What if)'],
  ['元亀元年（1570）四月二十八日　夕から夜　越前国 金ヶ崎（もしも）', 'Genki 1 (1570), 4th month, 28th day. Dusk to night. Kanegasaki, Echizen (What if)'],
  ['織田の殿', 'Oda rearguard'], ['朝倉の追手', 'Asakura pursuers'],
  ...OBJ.map((t, i) => [t, ['Go to the gate of Kanegasaki Castle and take your post', 'Stop the pursuers\' scouts in front of the gate', 'Hold the gate while the main army withdraws', 'Move to the mouth of the Kutsuki valley', 'Push back the Kutsuki soldiers at the valley mouth',
    'Move to the ridge path', 'Drive off the Azai ambush on the ridge path', 'Stop the pursuers at the entrance of the ridge path', 'Walk the mountain path at night', 'Cross the pass: clear the lookouts'][i]]),
]);

export const if03_kanegasaki = lightBattle({
  id: 'if03_kanegasaki',
  date: '元亀元年（1570）四月二十八日　夕から夜　越前国 金ヶ崎（もしも）',
  intro: '浅井が背いた。織田は越前から退く。殿は金ヶ崎城の木下藤吉郎の組。南の朽木谷を抜ければ京へ帰れる……はずだった。',
  history: '史実では、信長は朽木元綱の助けで朽木谷を抜け、京へ戻った。金ヶ崎の殿は木下藤吉郎らが務めた。もしも朽木が谷を閉ざしたら。殿の組は、浅井の伏兵がいる尾根道を夜に抜けるしかない。勝ち負けは遊びで決まる。',
  sides: { a: { name: '織田の殿', mon: 'oda', faction: 'oda' }, b: { name: '朝倉の追手', mon: 'asakura', faction: 'asakura' } },
  force: { a: 3000, b: 16000 },   // 布陣図 p-04：織田・徳川方 殿 およそ3,000／朝倉方 およそ16,000（追手）
  allyLook: ODA, foeLook: ASAKURA,
  thick: false,   // 型の厚み（三の手・新手）は +z から湧く。この戦の追手は北（−z）から来るので、波は段ごとに書く（if05 と同じ）
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 100,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },   // 北（−z）の城と追手を向く
  world: { seed: 1570 },   // 下で織田編の金ヶ崎の world に置き換える（if05・u12 と同じ）
  allies: [
    { name: '木下藤吉郎の組', at: { x: GATE.x - 4, z: GATE.z + 10 }, fixed: true, list: [busho('木下藤吉郎'), uS(4), uA(12)] },
    { name: '木下の鉄砲組', at: { x: GATE.x + 12, z: GATE.z + 14 }, list: [uS(1), uG(6)] },
    { name: '殿の弓組', at: { x: GATE.x - 14, z: GATE.z + 14 }, list: [uS(1), { type: 'bow', n: 6 }] },
  ],
  steps: [
    { kind: 'rest', dur: 10, heal: 0, fn: (r) => r.after(2, () => r.banner('金ヶ崎の殿', '本隊は南へ退いた。残るは殿だけ')), say: [
      ['木下藤吉郎', '殿じゃ。皆が退ききるまで、この城で朝倉を止める', 3.4],
      ['組頭', '南の朽木谷を抜ければ京じゃ。それまで死ぬな', 3.2]] },
    // M01
    { kind: 'move', at: GATE, label: '麓の木戸', obj: OBJ[0], r: 12, max: 60,
      say: [['組頭', '木戸の前へ付け。北の道から追手が来る', 3]] },
    // M02
    { kind: 'fight', at: GATE, obj: OBJ[1], title: '先触れ', sub: '朝倉の先触れが城の下へ迫る', limit: 90,
      say: [['見張り', '北の道に朝倉の旗！　先触れじゃ！', 3], ['木下藤吉郎', '寄せさせるな。矢を射かけよ', 3]],
      foes: [{ name: '朝倉の先触れ', from: { x: GATE.x - 6, z: GATE.z - 34 }, list: [uS(2), uA(14)] },
        { name: '朝倉の弓', from: { x: GATE.x + 10, z: GATE.z - 40 }, list: [uS(1), { type: 'bow', n: 5 }] }],
      later: [{ t: 40, say: ['組頭', '二の手が来るぞ！'], foes: [{ name: '先触れの二の手', from: { x: GATE.x + 4, z: GATE.z - 44 }, list: [uS(2), uA(10)] }] }],
      reward: '木戸の前で朝倉の先触れを止めた' },
    // M03
    { kind: 'hold', at: GATE, label: '木戸', obj: OBJ[2], r: 16, dur: 50, limit: 80, title: '見送り', sub: '本隊の最後尾が南へ離れていく',
      say: [['木下藤吉郎', '池田殿の手が橋を渡りきるまで、ここを動くな', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '北から朝倉の先手！'], foes: [{ name: '朝倉の先手', from: { x: GATE.x - 4, z: GATE.z - 40 }, list: [uS(3), uA(14)] }] },
        { t: 28, say: ['組頭', '東の疋田の道からも来る！'], foes: [{ name: '朝倉の別手', from: HIKIDA, list: [uS(2), uA(12)] }] }],
      reward: '本隊の退き口を守った' },
    // M04
    { kind: 'move', at: TANI, label: '朽木谷の口', obj: OBJ[3], r: 14, max: 120,
      say: [['木下藤吉郎', '日が落ちる。退け！　橋を渡り、朽木谷へ急げ', 3.2], ['組頭', '松明を灯せ。足元を見よ', 3]] },
    // M05（もしもの分かれ目）
    { kind: 'fight', at: TANI, obj: OBJ[4], title: '閉ざされた谷', sub: '朽木の兵が谷の口を塞いでいる', limit: 90,
      say: [['見張り', '谷の口に柵！　朽木の旗じゃ！', 3], ['木下藤吉郎', '使者は戻らぬ……。押し開けてみよ', 3.2]],
      foes: [{ name: '朽木の兵', from: { x: TANI.x - 8, z: TANI.z + 20 }, list: [uS(2), uA(14)], faction: 'kutsuki' },
        { name: '朽木の鉄砲', from: { x: TANI.x - 18, z: TANI.z + 26 }, list: [uS(1), uG(5)], faction: 'kutsuki' }],
      later: [{ t: 40, say: ['組頭', '谷の奥から新手！　通さぬ気じゃ！'], foes: [{ name: '朽木の新手', from: { x: TANI.x - 14, z: TANI.z + 30 }, list: [uS(2), uA(10)], faction: 'kutsuki' }] }],
      reward: '谷の口の朽木の兵を押し退けた' },
    { kind: 'rest', dur: 8, heal: 0.35, banner: ['谷は閉ざされた', '谷を抜けるのはあきらめ、尾根道へ回る'], say: [
      ['木下藤吉郎', '谷はあかん。尾根を越える。音を立てるな', 3.2]] },
    // M06
    { kind: 'move', at: ONE_IRI, label: '尾根道の入り口', obj: OBJ[5], r: 14, max: 90,
      say: [['組頭', '星明かりで足元を見よ。尾根に浅井の伏兵がいると聞く', 3.2]] },
    // M07（山場：闇の中の伏兵戦）
    { kind: 'fight', at: ONE, obj: OBJ[6], title: '尾根道の伏兵', sub: '闇の中から浅井の槍が出る', limit: 100,
      say: [['見張り', '伏兵じゃ！　三つ盛亀甲の旗！', 3], ['木下藤吉郎', '崩れるな！　固まって突き返せ！', 3]],
      foes: [{ name: '浅井の伏兵', from: { x: ONE.x + 4, z: ONE.z - 16 }, list: [uS(3), uA(16)], faction: 'azai' },
        { name: '浅井の伏せ鉄砲', from: { x: ONE.x - 2, z: ONE.z - 24 }, list: [uS(1), uG(5)], faction: 'azai' }],
      later: [{ t: 40, say: ['組頭', '尾根の上からもう一手！'], foes: [{ name: '浅井の伏兵の二の手', from: { x: ONE.x - 6, z: ONE.z + 14 }, list: [uS(2), uA(12)], faction: 'azai' }] }],
      reward: '尾根道の浅井の伏兵を退けた' },
    // M08（殿の殿）
    { kind: 'hold', at: ONE_IRI, label: '尾根道の入り口', obj: OBJ[7], r: 16, dur: 55, limit: 90, title: '殿の殿', sub: '味方が尾根を越えていく。最後尾は自分たち',
      say: [['木下藤吉郎', '皆が越えるまで、ここが殿の殿じゃ', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '谷の道を朝倉の追手が上って来る！'], foes: [{ name: '朝倉の追手の先手', from: { x: ONE_IRI.x + 12, z: ONE_IRI.z - 36 }, list: [uS(3), uA(14)] }] },
        { t: 32, say: ['組頭', 'まだ来る！　槍を揃えよ！'], foes: [{ name: '朝倉の追手の二の手', from: { x: ONE_IRI.x + 16, z: ONE_IRI.z - 44 }, list: [uS(2), uA(12)] }] }],
      reward: '尾根道の入り口で追手を止めた' },
    // M09
    { kind: 'move', at: { x: TANI.x - 6, z: TANI.z + 12 }, label: '夜の山道', obj: OBJ[8], r: 14, max: 90,
      say: [['木下藤吉郎', '松明を消せ。鎧の音を立てるな', 3.2], ['足軽', '殿……谷の口の朽木の火が見えまする', 3]] },
    // M10
    { kind: 'fight', at: TOGE, obj: OBJ[9], title: '峠', sub: '峠に浅井の見張りが残っている', limit: 90,
      say: [['組頭', '峠の見張りを黙らせよ。越えれば近江じゃ', 3.2]],
      foes: [{ name: '峠の浅井の見張り', from: { x: TOGE.x - 4, z: TOGE.z + 14 }, list: [uS(2), uA(10)], faction: 'azai' }],
      later: [{ t: 35, say: ['見張り', '後ろから朽木の兵が追って来る！'], foes: [{ name: '追う朽木の兵', from: { x: TANI.x - 14, z: TANI.z + 26 }, list: [uS(2), uA(8)], faction: 'kutsuki' }] }],
      reward: '峠を越えた' },
  ],
  win: {
    banner: '峠越え', sub: '殿の組は夜の尾根を抜け、峠を越えた。空が白み始める', award: '塞がれた退き口を、尾根道で抜けた',
    say: [['木下藤吉郎', '越えたぞ。殿は……殿はご無事か。急いで京へ知らせを', 3.4],
      ['組頭', '朝じゃ。生きて峠を越えた', 3.0]],
  },
});
// K780 の終の逆寄せ（取って返す新手）は、追手の来る北（−z）の四十m 先から立てる（if01・if05 と同じ手）
if03_kanegasaki.k780WavePlace = (rt, p) => ({ x: p.x + 6, z: p.z - 40 });
// 織田編の金ヶ崎の地面・笙の川・退き道・林をそのまま使う（getter も写すため descriptor ごと・if05 と同じ）。夕方から夜
if03_kanegasaki.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(kanegasaki.world));
if03_kanegasaki.world.time = 'dusk';
if03_kanegasaki.world.noFake = false;
if03_kanegasaki.timeslip = kanegasaki.timeslip;
{ const s0 = if03_kanegasaki.setup; if03_kanegasaki.setup = function* (rt) {
  try { kgCastleBuild(rt); } catch (e) { console.warn('if03 城', e); }
  yield;
  if (s0) { const g = s0.call(this, rt); if (g && typeof g.next === 'function') yield* g; }
}; }
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if03_kanegasaki, [['金ヶ崎の木戸', GATE], ['疋田の道', HIKIDA], ['笙の川の砦', TORIDE], ['朽木谷の口', TANI], ['峠', TOGE]]);
export default if03_kanegasaki;
