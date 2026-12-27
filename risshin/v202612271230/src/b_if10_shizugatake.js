// もしも編 十戦目「賤ヶ岳、退かない利家」（天正十一年〔1583〕四月二十日〜二十一日・もしも）。軽い型（light_battle.js）。K664・K781・docs/chapter_if.md の頭の 10
//   史実：天正十一年、前田利家が茂山の陣を引き、佐久間・柴田勢は総崩れになった。
//   もしも：利家が退かず、佐久間盛政と並んで羽柴勢を攻め続ける。柴田は崩れず、賤ヶ岳のまわりで大きな決戦になる。
//   自分：羽柴方の足軽。大岩山の砦から賤ヶ岳へ退き、夜明けに七本槍の組に加わる。勝ち負けは前もって決めない（kaito 12/06「ifの戦は勝敗決めないでおこう」）。
//   出所：docs/chapter_if.md の 10（出来事六つ・見せ場の山路正国）・prototype/tools/fujin_sat_if.py の if10（t02_shizugatake の布陣図を写し、前田の動きを足す）。
// 作り（元の戦を使い回す・作り直さない）：豊臣編の賤ヶ岳（b_t02_shizugatake.js）の world（国土地理院の標高・余呉湖・琵琶湖・道・林）をそのまま写し、
//   水の板は同じ関数（shizuWater）で張る。座標は賤ヶ岳の物差し（x が東・z が南・北が −z）の広げる前の数で書き、WD（t02_shizugatake の倍）を掛ける。
//   布陣の表はこの戦の表（FUJIN.if10_shizugatake・段の道を空けた）を使う（fujin_layout.js）。12/08 クラウドす
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { t02_shizugatake, shizuWater, SHIZU_AT } from './b_t02_shizugatake.js';
import { palisade, yagura, nobori, kabukimon, jinmaku } from './props.js';   // 12/15 砦の形（下の ifForts）
import { wideOf } from './field_wide.js';
import { FACTION } from './units_data.js';
import { isEn, addEn } from './i18n.js';

// 佐久間の家は FACTION の表に無いので、旗だけ佐久間の紋にした柴田の揃いを足す（if09 の筒井と同じ手）
if (FACTION && !FACTION.sakuma && FACTION.nobukatsu) FACTION.sakuma = { ...FACTION.nobukatsu, flag: 'sakuma' };

const WD = wideOf('t02_shizugatake');
const P = (x, z) => ({ x: x * WD, z: z * WD });
const HASHIBA = { flag: 'kiri53', armor: 0x1c1a1a };
const SHIBATA = { flag: 'kari', armor: 0x2e2a24 };
// 置き場（賤ヶ岳の物差し・広げる前。余呉湖は x −41・z 70 を中に東西 ±80・南北 ±145。大岩山は (75,100)・賤ヶ岳の砦は (−56,306)・茂山は (−170,15)）
const OIWA = P(75, 100);         // 大岩山の砦（中川清秀の砦の跡。柵は立てない）
const OIWA_N = P(70, 72);        // 砦の北の口（佐久間の夜明けの攻めを受ける所）
const SAKA = P(45, 180);         // 賤ヶ岳へ上がる道の中ほど（豊臣編の大岩山への道 OIWA_WAY の角）
const LOOK = P(-12, 258);        // 賤ヶ岳の北東の肩の物見
const DAWN = P(-82, 256);        // 夜明けに立つ所（砦の西の肩。豊臣編の DAWN_AT と同じ）
const KOHAN = P(-105, 208);      // 余呉湖の西の岸の南の端（佐久間の殿と当たる所。12/08 act bot：x−95 と岸の道は水際〔高さが湖の面と同じ〕で、本人が湖の縁で止まり⑤の刻限切れ→西の段の上へ十）
const NISHI = P(-125, 130);      // 湖の西の岸の中ほど（退く佐久間を追う。水際から二十離した）
const SHIGE_SUSO = P(-135, 95);  // 茂山の東の裾（前田の槍衆が横を突く所）
const YAMAJI = P(-145, 70);      // 茂山の北東の裾（山路正国の手）
const KESSEN = P(-140, -40);     // 湖の北西、柳ヶ瀬から権現坂を下りて来る道の口（勝家の本隊と決戦する所。12/08 act bot：北国街道〔東へ四百八十m〕へ時を飛ばして移すと
                                 //   K667〔勝手に移さない〕に当たる→前田の茂山の北で、柳ヶ瀬からの山道を下りて来る勝家と当たる。茂山の裾から百七十m・歩いて行ける）

const OBJ = ['大岩山の砦で佐久間の夜明けの攻めを受けよ', '砦を捨て、賤ヶ岳への道を上がれ', '賤ヶ岳の肩の物見へ走れ', '西の肩で七本槍の組に加われ', '余呉の湖畔で佐久間の殿と当たれ', '湖の西の岸を北へ、退く佐久間を追え',
  '茂山から下りる前田の槍衆を受け止めよ', '七本槍の組と、山路正国の手を討て', '柳ヶ瀬からの道で柴田の先手を止めよ', '勝家の本隊と決戦し、道を守り抜け'];
if (isEn()) addEn([
  ['賤ヶ岳、退かない利家', 'Shizugatake: Toshiie Stands Firm'], ['近江国 賤ヶ岳（もしも）', 'Shizugatake, Omi (What if)'],
  ['天正十一年（1583）四月二十日　明け方　近江国 賤ヶ岳（もしも）', 'Tensho 11 (1583), 4th month, 20th day. Dawn. Shizugatake, Omi (What if)'],
  ['羽柴勢', 'Hashiba forces'], ['柴田・佐久間・前田', 'Shibata, Sakuma and Maeda'],
  ...OBJ.map((t, i) => [t, ['Hold Fort Oiwa against Sakuma\'s dawn attack', 'Abandon the fort and climb the road to Shizugatake', 'Run to the lookout on the shoulder of Shizugatake', 'Join the Seven Spears on the west shoulder', 'Meet Sakuma\'s rearguard on the shore of Lake Yogo', 'Chase the retreating Sakuma north along the west shore',
    'Hold against Maeda\'s spearmen coming down from Mount Shige', 'Strike Yamaji Masakuni\'s band with the Seven Spears', 'Stop the Shibata vanguard on the road from Yanagase', 'Fight Katsuie\'s main army and hold the road'][i]]),
]);

export const if10_shizugatake = lightBattle({
  id: 'if10_shizugatake',
  date: '天正十一年（1583）四月二十日　明け方　近江国 賤ヶ岳（もしも）',
  intro: '夜のうちに山を下りた佐久間盛政の勢が、大岩山の砦に迫る。茂山には前田利家の陣。前田は、まだ退く様子がない。',
  history: '史実では、前田利家が茂山の陣を引き、柴田勢は総崩れになった。もしも利家が退かず、佐久間と並んで攻め続けたら。賤ヶ岳のまわりで大きな決戦になる。勝ち負けは遊びで決まる。',
  sides: { a: { name: '羽柴勢', mon: 'kiri53', faction: 'oda' }, b: { name: '柴田・佐久間・前田', mon: 'kari', faction: 'nobukatsu' } },
  force: { a: 50000, b: 30000 },   // 布陣図の凡例（fujin_sat_if.py の if10 は t02_shizugatake の写し）：羽柴方 およそ50,000／柴田方 およそ30,000
  allyLook: HASHIBA, foeLook: SHIBATA,
  thick: false,   // 寄せは段ごとに書く（北の佐久間・西の前田・北の柴田と向きが段で替わるため。if09 と同じ）
  allyDmg: 0.3,
  friendsSend: 2,
  minutes: 12,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 100,
  spawn: { x: OIWA.x - 4, z: OIWA.z + 8, heading: Math.PI },   // 北（−z）の佐久間の来る方を向く
  world: { seed: 1583 },   // 下で豊臣編の賤ヶ岳の world に置き換える（if03・if09 と同じ）
  allies: [
    { name: '羽柴の足軽組', at: { x: OIWA.x - 8, z: OIWA.z + 4 }, list: [uS(4), uA(16)] },
    { name: '中川の鉄砲組', at: { x: OIWA.x + 8, z: OIWA.z + 2 }, list: [uS(1), uG(6)] },
    // 七本槍の組は美濃から戻る秀吉の本隊と一緒に、夜のうちに賤ヶ岳の西の肩へ着いて待つ（夜明けの段から並ぶ）
    //   12/08 act bot：fixed（動かない）にすると湖畔・西の岸の段で本人がほぼ一人になり、寄せ三十余りを討ち切れず刻限切れ→動く組にし、足軽の組を一つ足して二組を段へ送る
    { name: '七本槍の組', at: { x: DAWN.x + 6, z: DAWN.z + 4 }, list: [busho('加藤清正'), busho('福島正則'), uS(3), uA(12)] },
    { name: '七本槍の足軽組', at: { x: DAWN.x - 6, z: DAWN.z + 8 }, list: [uS(2), uA(14)] },
  ],
  steps: [
    { kind: 'rest', dur: 10, heal: 0, fn: (r) => r.after(2, () => r.banner('大岩山', '北の山から雁金と佐久間の旗が下りて来る')), say: [
      ['組頭', '佐久間が夜のうちに山を下りた。砦の北へ付け', 3.4],
      ['足軽', '茂山の前田の陣は……動かぬのか', 3.0]] },
    // M1（出来事①：大岩山の砦で佐久間の夜明けの攻めを受ける）
    { kind: 'hold', at: OIWA_N, label: '大岩山の砦の北', obj: OBJ[0], r: 16, dur: 55, limit: 85, title: '夜明けの攻め', sub: '佐久間盛政の勢が大岩山へ寄せる',
      say: [['組頭', '柵は無い。槍を揃えて受けよ', 3], ['見張り', '佐久間の先手じゃ！', 2.8]],
      waves: [
        { t: 4, foes: [{ name: '佐久間盛政の先手', from: P(66, 44), list: [uS(2), uA(14)], faction: 'sakuma' }, { name: '佐久間の鉄砲', from: P(78, 40), list: [uS(1), uG(5)], faction: 'sakuma' }] },
        { t: 26, say: ['見張り', '西の湖の側からも来る！'], foes: [{ name: '拝郷家嘉の手', from: P(52, 60), list: [uS(2), uA(12)] }] },
        { t: 44, say: ['組頭', '東からもう一手！'], foes: [{ name: '不破勝光の手', from: P(92, 50), list: [uS(2), uA(10)] }] }],
      reward: '大岩山で佐久間の夜明けの攻めを受けた' },
    // M2（出来事②：砦を捨て、賤ヶ岳の頂へ走る）
    { kind: 'move', at: SAKA, label: '賤ヶ岳への道', obj: OBJ[1], r: 12, max: 90,
      say: [['組頭', '砦はもう持たぬ。賤ヶ岳の桑山殿の砦へ退け！', 3.2], ['足軽', '中川様の旗が……', 2.6]] },
    // M3
    { kind: 'move', at: LOOK, label: '賤ヶ岳の肩の物見', obj: OBJ[2], r: 12, max: 120,
      say: [['組頭', '上がれ。上から湖のまわりが見える', 3]] },
    // 出来事③：秀吉の本隊が美濃から戻る松明の列を見る
    { kind: 'rest', dur: 10, heal: 0.35, banner: ['松明の列', '美濃から木ノ本へ、秀吉の本隊の松明が夜の道に続く'], say: [
      ['足軽', 'あの火の列……殿（秀吉）が戻られた！', 3.2], ['組頭', '五十二里を一日で返したか。夜明けに打って出るぞ', 3.4]] },
    { kind: 'rest', dur: 8, heal: 0.3, banner: ['四月二十一日　夜明け', '茂山の前田は、まだ陣を引かない'], say: [
      ['組頭', '西の肩に七本槍の組が来ておる。加われ', 3.2]] },
    // M4（夜明け：西の肩で七本槍の組に入る。物見から歩いて百十m）
    { kind: 'move', at: DAWN, label: '賤ヶ岳の西の肩', obj: OBJ[3], r: 12, max: 90,
      say: [['加藤清正', '七本槍の組に入れ。湖の岸へ下りて佐久間を討つ', 3.4], ['福島正則', '前田が退かぬなら、退かぬ前田ごと崩すまでよ', 3.2]] },
    // M4（出来事④：余呉の湖畔で佐久間の殿と当たる）
    { kind: 'fight', at: KOHAN, obj: OBJ[4], title: '湖畔', sub: '退く佐久間の殿、柴田勝政の手が岸で踏みとどまる', limit: 130,
      say: [['加藤清正', '殿の勝政じゃ。岸へ押し込め！', 3], ['見張り', '佐久間の鉄砲が岸の林から撃つ！', 3]],
      foes: [{ name: '柴田勝政の殿', from: P(-118, 182), list: [uS(2), uA(14)] },
        { name: '勝政の鉄砲', from: P(-122, 190), list: [uS(1), uG(5)], faction: 'sakuma' }],
      later: [{ t: 40, say: ['組頭', '北の岸から二の手！'], foes: [{ name: '佐久間の二の手', from: P(-120, 170), list: [uS(2), uA(10)], faction: 'sakuma' }] }],
      reward: '余呉の湖畔で佐久間の殿と当たった' },
    // M5
    { kind: 'fight', at: NISHI, obj: OBJ[5], title: '西の岸', sub: '佐久間盛政は茂山の前田を頼って北へ退く', limit: 140,   // 12/08 act bot：寄せ三十余りを百秒で討ち切れず刻限切れ（91〜102秒）→百四十に（数は変えない）
      say: [['福島正則', '盛政を前田と並ばせるな。追え！', 3], ['足軽', '湖に落ちるなよ', 2.6]],
      foes: [{ name: '佐久間盛政の退き手', from: P(-132, 104), list: [uS(2), uA(14)], faction: 'sakuma' },
        { name: '盛政の弓', from: P(-128, 112), list: [uS(1), { type: 'bow', n: 5 }], faction: 'sakuma' }],
      later: [{ t: 42, say: ['見張り', '退いた勢が向き直った！'], foes: [{ name: '盛政の旗本', from: P(-140, 96), list: [uS(2), uA(10)], faction: 'sakuma' }] }],
      reward: '湖の西の岸を北へ、退く佐久間を追った' },
    // M6（出来事⑤：茂山から下りて来た前田の槍衆が横を突く＝もしもの分かれ目）
    { kind: 'hold', at: SHIGE_SUSO, label: '茂山の裾', obj: OBJ[6], r: 16, dur: 60, limit: 95, title: '前田の横槍', sub: '退かなかった前田利家の槍衆が、茂山から横を突く',
      say: [['見張り', '茂山から梅鉢の旗！　前田が下りて来る！', 3.2], ['加藤清正', '横を取られるな。向きを変えて受けよ', 3.2]],
      waves: [
        { t: 4, foes: [{ name: '前田利家の槍衆', from: P(-165, 78), list: [busho('前田利家'), uS(2), uA(14)], faction: 'maeda' }] },
        { t: 28, say: ['組頭', '南からも梅鉢の旗！'], foes: [{ name: '前田利長の手', from: P(-160, 112), list: [uS(2), uA(12)], faction: 'maeda' }] },
        { t: 46, say: ['見張り', '前田の鉄砲が山の上から撃つ！'], foes: [{ name: '前田の鉄砲', from: P(-170, 92), list: [uS(1), uG(6)], faction: 'maeda' }] }],
      reward: '茂山から下りた前田の槍衆を受け止めた' },
    // M7（見せ場：七本槍の一人として山路正国と組み合う）
    { kind: 'fight', at: YAMAJI, obj: OBJ[7], title: '七本槍', sub: '佐久間の勇将、山路正国が槍を合わせに出る', limit: 130,
      say: [['加藤清正', '山路正国じゃ。あれを討てば佐久間の足が止まる', 3.4], ['山路正国', '羽柴の小者ども、来い！', 2.8]],
      foes: [{ name: '山路正国の手', from: P(-156, 46), list: [busho('山路正国'), uS(2), uA(12)], faction: 'sakuma' }],
      later: [{ t: 40, say: ['見張り', '茂山から前田の新手！'], foes: [{ name: '前田の新手', from: P(-166, 60), list: [uS(2), uA(10)], faction: 'maeda' }] }],
      reward: '七本槍の組と、山路正国の手を討った' },
    // 出来事⑥の前：勝家の本隊が柳ヶ瀬から下りる（前田と並びに、茂山の北の坂の口へ）
    { kind: 'rest', dur: 8, heal: 0.35, banner: ['柴田の本隊', '柳ヶ瀬から権現坂へ、勝家の金の御幣の馬印が前田と並びに下りて来る'], say: [
      ['使番', '勝家の本隊が前田と並ぶ気じゃ！　坂の口で迎え撃て！', 3.4], ['福島正則', '崩れぬ柴田と、ここで決するか', 3]] },
    // M8（出来事⑥：柴田勝家の本隊と柳ヶ瀬の道で決戦する・一）
    { kind: 'fight', at: KESSEN, obj: OBJ[8], title: '柳ヶ瀬からの道', sub: '柴田の先手が坂の道を押して来る', limit: 130,
      say: [['加藤清正', '坂の口を塞げ。ここから先へ通すな', 3], ['見張り', '鬼柴田の先手、徳山則秀じゃ！', 3]],
      foes: [{ name: '柴田の先手', from: P(-128, -96), list: [uS(3), uA(14)] },
        { name: '柴田の鉄砲', from: P(-112, -92), list: [uS(1), uG(6)] }],
      later: [{ t: 40, say: ['組頭', '坂の上から新手！'], foes: [{ name: '徳山則秀の手', from: P(-140, -100), list: [uS(2), uA(12)] }] }],
      reward: '柳ヶ瀬の道で柴田の先手を止めた' },
    // M9（決戦の終い：勝家その人は目当てにしない。道を守り切れば勝家が北へ退く）
    { kind: 'hold', at: KESSEN, label: '柳ヶ瀬からの道', obj: OBJ[9], r: 18, dur: 60, limit: 95, title: '決戦', sub: '勝家の旗本と、殿の毛受勝照が坂の口へ突きかかる',
      say: [['福島正則', '一歩も退くな。ここが賤ヶ岳の終いじゃ', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '毛受勝照の手！　金の御幣を掲げておる！'], foes: [{ name: '毛受勝照の手', from: P(-124, -94), list: [uS(2), uA(12)] }] },
        { t: 28, say: ['組頭', '勝家の旗本じゃ！　槍を揃えよ！'], foes: [{ name: '柴田勝家の旗本', from: P(-136, -102), list: [busho('柴田勝家'), uS(3), uA(14)] }] },
        { t: 46, say: ['見張り', '湖の側からも柴田の手！'], foes: [{ name: '原長頼の手', from: P(-104, -82), list: [uS(2), uA(10)] }] }],
      reward: '勝家の本隊と決戦し、道を守り抜いた' },
  ],
  win: {
    banner: '賤ヶ岳を守る', sub: '退かなかった前田も、崩れなかった柴田も、柳ヶ瀬への坂を北へ引いた', award: '退かない利家と並ぶ柴田から、賤ヶ岳を守り抜いた',
    say: [['加藤清正', '勝家は北へ引いた。だが前田も柴田も崩れてはおらぬ。越前で、もう一度じゃ', 3.6],
      ['組頭', '湖の水を飲め。今日はよう生き残った', 3.0]],
  },
});
// 声の家の名：羽柴方は羽柴・柴田方は柴田（豊臣編の賤ヶ岳と同じ）
if10_shizugatake.speakerHouse = { oda: '羽柴', nobukatsu: '柴田' };
// K780 の終の逆寄せ（取って返す新手）は、柴田の来る北（−z）の四十m 先から立てる（if03・if09 と同じ手）
if10_shizugatake.k780WavePlace = (rt, p) => ({ x: p.x + 6, z: p.z - 40 });
// 豊臣編の賤ヶ岳の地面・余呉湖・道・林をそのまま使う（getter も写すため descriptor ごと・if03・if09 と同じ）。
//   大岩山の砦の柵を回る本人の道（moveWay）は、柵を立てないこの戦では要らない。退く兵が消える北の線は柳ヶ瀬の決戦より北へ
if10_shizugatake.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(t02_shizugatake.world));
delete if10_shizugatake.world.moveWay;
if10_shizugatake.world.noFake = false;
if10_shizugatake.world.fleeOut = (x, z, team) => team === 1 && z < -260 * WD;
{ const s0 = if10_shizugatake.setup; if10_shizugatake.setup = function* (rt) {
  try { shizuWater(rt); } catch (e) { console.warn('if10 水', e); }
  yield;
  if (s0) { const g = s0.call(this, rt); if (g && typeof g.next === 'function') yield* g; }
  try { ifForts(rt); } catch (e) { console.warn('if10 砦', e); }
}; }
// 12/15 kaito「全部の戦、砦とかもちゃんとなってるかな」：任務は「大岩山の砦で受けよ」「賤ヶ岳の砦へ退け」なのに、砦の形が一つも無く野原だった。
//   豊臣編（t02）と同じ所に、柵・櫓・門・旗を置く。兵の通り道を塞がないよう当たりは付けず、柵は佐久間の夜討ちで破れた形（一間おきに欠ける）にする。
//   賤ヶ岳の砦（桑山重晴）は柵の輪と南の冠木門・櫓、茂山（前田利家）は陣幕と旗。位置は t02 の SHIZU_AT（形は t02 の作りの写しで推定）
function ifForts(rt) {
  const W = rt.world, A = SHIZU_AT;
  const ring = (c, r, n, keep, h) => {
    for (let i = 0; i < n; i++) {
      if (!keep(i)) continue;
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      rt.scene.add(palisade(W, [c.x + Math.sin(a0) * r, c.z + Math.cos(a0) * r, c.x + Math.sin(a1) * r, c.z + Math.cos(a1) * r], { h }));
    }
  };
  // 大岩山の砦（中川清秀）：北（佐久間の来る方）と南の口は空け、ほかも一間おきに破れている
  ring(A.OIWA, 11, 14, (i) => i % 2 === 0 && i !== 6 && i !== 7, 2.2);
  rt.scene.add(yagura(W, A.OIWA.x + 7, A.OIWA.z + 5, { mon: 'kurusu', team: 0 }), nobori(W, A.OIWA.x + 5, A.OIWA.z - 2, 'kurusu', 7.5),
    jinmaku(W, A.OIWA.x + 1, A.OIWA.z - 5, 7, 4, 3, { mon: 'kurusu' }));
  // 賤ヶ岳の砦（桑山重晴）：輪の柵と南の口の冠木門・櫓・桐の旗
  const F = A.FORT, R = (F.r || 14);
  ring(F, R, 16, (i) => i !== 0 && i !== 15, 2.4);
  rt.scene.add(kabukimon(W, F.x, F.z + R, 2.7, 0, { doors: false }), yagura(W, F.x - 6, F.z - 5, { mon: 'kiri53', team: 0 }), nobori(W, F.x + 4, F.z + 2, 'kiri53', 7.5));
  // 茂山（前田利家の陣）：陣幕と前田の旗
  rt.scene.add(jinmaku(W, A.SHIGE.x, A.SHIGE.z, 10, 7, 4, { mon: 'maeda' }), nobori(W, A.SHIGE.x + 6, A.SHIGE.z + 3, 'maeda', 7));
}
// 段が済んだら、その段の寄せの残りを崩して北・西へ退かせる（if09 と同じ手）。数・強さは変えない。布陣の表の備は当てない
const IF10_ROUT = [[1, /^佐久間盛政の先手|^佐久間の鉄砲|^拝郷|^不破/], [5, /^柴田勝政|^勝政の鉄砲|^佐久間の二の手/], [6, /^佐久間盛政の退き手|^盛政/], [7, /^前田利家|^前田利長|^前田の鉄砲/], [8, /^山路|^前田の新手/], [9, /^柴田の先手|^柴田の鉄砲|^徳山/]];
{ const u0 = if10_shizugatake.update; if10_shizugatake.update = function (rt, dt) {
  u0?.call(this, rt, dt);
  const F = rt.flags, n = F.step || 0;
  if ((F._if10R = (F._if10R || 0) - dt) > 0 || F.ending) return;
  F._if10R = 1;
  for (const [k, re] of IF10_ROUT) {
    if (n < k) continue;
    for (const g of rt.army?.groups || []) {
      if (g.team === 0 || !g.count || g.routed || !re.test(g.name || '')) continue;
      g.routed = true; g.morale = 0; g.order = 'retreat'; g.aggro = 0;
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.bind = null; }
    }
  }
}; }
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if10_shizugatake, [['大岩山', OIWA], ['賤ヶ岳', LOOK], ['余呉湖', NISHI], ['茂山', SHIGE_SUSO], ['柳ヶ瀬の道', KESSEN]]);
export default if10_shizugatake;
