// もしも編 七戦目「備中高松、信長親征」（天正十年〔1582〕六月・もしも）。軽い型（light_battle.js）。K664・docs/chapter_if.md の頭の 7
//   史実：天正十年、羽柴秀吉は備中高松城を水で囲んだ。六月二日に本能寺の変で信長が倒れ、秀吉は毛利と和睦して引き返した（中国大返し）。
//   もしも：本能寺の変が起きず、信長の本軍が備中へ着く。毛利も主力を集め、高松城のまわりで大きくぶつかる。和睦も宗治の自害も、この戦の中では起きない。
//   自分：羽柴秀吉の手の足軽。水攻めの堤の守りの持ち回り。勝ち負けは遊びで決まる（結末は「両軍が退いて対陣になる」所まで）。
//   出所：docs/requirements/備中高松、信長親征（もしも）_15分設計.md（M01〜M10）・布陣図 prototype/tools/fujin_sat_if.py の if07_takamatsu（m10 を写して左右を入れ替えた図）。
// 作り（元の戦を使い回す・作り直さない）：毛利編 m10 の戦場（TAKAMATSU_LAND＝水攻めの湖・水に浮く城・土俵の堤・足守川）と、湖と城と堤の形（takamatsuFlood）をそのまま使う。
//   側は入れ替える（m10 は毛利の側から見た。ここは羽柴の側＝堤の上から南東の毛利の陣を見る）。分かれ目（信長が来る）から先の段だけをこの紙で書く。
//   旅の紙 docs/journey/if07_takamatsu.md。
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { TAKAMATSU_LAND, TAKAMATSU_AT, takamatsuFlood, takamatsuLandK } from './b_m10_takamatsu.js';
import { wideOf, wideCfg } from './field_wide.js';
import { nobori } from './props.js';
import { honjin } from './battle_army_kit.js';
import { uView } from './u_view.js';
import { isEn, addEn } from './i18n.js';

const HASHIBA = { flag: 'oda', armor: 0x34322e };
const MORI = { flag: 'mori', armor: 0x2a2622 };
const { ISLE, KAWAZU } = TAKAMATSU_AT;
// 12/09 クラウドわ K834：m10 と同じ倍で広げる（座標は広げる前の物差しで書き、cfg は wideCfg・地面は takamatsuLandK・湖と城と堤は takamatsuFlood の K・小道具と遠景はここで IK を掛ける）。?k824=0 か ?k824=if07_takamatsu で前の広さ
const IK = wideOf('if07_takamatsu');
const SPAWN = { x: -62, z: 58 };          // 蛙ヶ鼻の秀吉の陣の前（堤の西の起こり口）
const TSUTSUMI = { x: -30, z: 62 };       // 堤の守りの持ち場（堤の南の裾）
const FUNE = { x: -30, z: 70 };           // 堤の上（城兵の舟が寄る所）
const HIGASHI = { x: 10, z: 66 };         // 堤の東の口（足守川の備え・毛利の陣の方）
const MAE = { x: 8, z: 42 };              // 堤の前の野（吉川の手を止める所）
const CHAKU = { x: -16, z: 36 };          // 本軍を迎える持ち場
const KAKOI = { x: -8, z: 20 };           // 包囲の環（両陣の間）
const NOBE = { x: 12, z: 18 };            // 総攻めを受ける野
const KIRE = { x: -14, z: 64 };           // 堤の切れ目（決壊の危機）
const MON = { x: -22, z: 66 };            // 城兵が舟で取り付く堤の際（act bot 12/08：城の門の向かい (-40,74) は出所が湖の中で、城兵が本人へ届かず段が切れた。舟手の段と同じ岸へ）

const OBJ = [
  '水攻めの堤の持ち場に、槍を立てよ',
  '堤へ寄る城兵の舟手を払え',
  '堀秀政の手と並び、堤の東の口の備えへ移れ',
  '足守川を渡って来る吉川元春の手を止めよ',
  '信長の本軍の着陣まで、持ち場を固めよ',
  '本軍と並び、包囲の環を厚くせよ',
  '毛利の総攻めを受け止めよ：小早川隆景・穂井田元清の手',
  '堤の切れ目へ急ぎ、水を守り切れ',
  '城から打って出た清水宗治の城兵を止めよ',
  '持ち場を守り、両軍の対陣を見届けよ',
];

if (isEn()) addEn([
  ['備中高松、信長親征', 'Bitchu-Takamatsu: Nobunaga Takes the Field'], ['備中国 高松（もしも）', 'Takamatsu, Bitchu (What if)'],
  ['天正十年（1582）六月　梅雨　備中国 高松（もしも）', 'Tensho 10 (1582), 6th month. Rainy season. Takamatsu, Bitchu (What if)'],
  ['羽柴秀吉の軍', 'Hashiba Hideyoshi\'s army'], ['毛利輝元の軍', 'Mori Terumoto\'s army'],
  ...OBJ.map((t, i) => [t, ['Plant your spear at your post on the flood dike', 'Drive off the castle men coming to the dike by boat', 'Move with Hori Hidemasa to guard the east end of the dike', 'Stop Kikkawa Motoharu\'s men crossing the Ashimori River', 'Hold your post until Nobunaga\'s main army arrives', 'Stand with the main army and tighten the siege ring', 'Withstand the Mori all-out attack: Kobayakawa Takakage and Hoida Motokiyo', 'Rush to the breach in the dike and save the water', 'Stop Shimizu Muneharu\'s men sallying from the castle', 'Hold your post and see the two armies settle into a standoff'][i]]),
]);

function scene(rt) {
  const W = rt.world, K = IK;
  try { takamatsuFlood(rt, K); } catch (e) { /* 小道具が無くても戦は続ける */ }
  // 城には清水の兵の毛利の幟・堤の上に羽柴の幟の列（m10 と同じ所）
  try { for (const a of [2.0, 0.9, 4.2, 5.4]) rt.scene.add(nobori(W, (ISLE.x + Math.sin(a) * 9.5) * K, (ISLE.z + Math.cos(a) * 9.5) * K, 'mori', 5)); } catch (e) { /* 同上 */ }
  try { for (const [x, z] of [[-94, 82], [-84, 77], [-66, 68], [-56, 63], [-2, 71], [8, 76]]) rt.scene.add(nobori(W, x * K, z * K, 'oda', 5.5)); } catch (e) { /* 同上 */ }
  try { honjin(rt, KAWAZU.x * K, KAWAZU.z * K, { mon: 'toyotomi', people: false, fire: false, uma: 'sennari', yoroi: false, w: 22, d: 15 }); } catch (e) { /* 同上 */ }
  // 南東の岩崎山・日差山に毛利の後詰の陣（遠景・m10 の毛利の本陣の所）
  try { uView(rt, [], [[90 * K, -80 * K, 'mori'], [104 * K, -64 * K, 'mori'], [70 * K, -96 * K, 'mori']]); } catch (e) { /* 同上 */ }
}

export const if07_takamatsu = lightBattle(((o) => { const c = wideCfg(IK, o); c.world = { ...takamatsuLandK(TAKAMATSU_LAND, IK), rain: 0.25 }; return c; })({
  id: 'if07_takamatsu',
  date: '天正十年（1582）六月　梅雨　備中国 高松（もしも）',
  intro: '史実では、六月二日に本能寺で信長が倒れた。もしも変が起きなかったら。水に浮く高松城の前に、信長の本軍が来る。',
  history: '史実では、天正十年（1582）、羽柴秀吉は備中高松城を水攻めにしたが、六月二日に本能寺の変で信長が倒れ、秀吉は毛利と和睦して引き返した。もしも本能寺の変が起きず、信長の本軍が備中へ着いていたら。毛利も主力を集め、高松城のまわりで大きくぶつかる。勝ち負けは遊びで決まる。',
  sides: { a: { name: '羽柴秀吉の軍', mon: 'oda', faction: 'oda' }, b: { name: '毛利輝元の軍', mon: 'mori', faction: 'mori' } },
  force: { a: 30000, b: 55000, la: 0.15, lb: 0.25 },
  allyLook: HASHIBA, foeLook: MORI,
  thick: false,   // 型の厚み（三の手・新手）は +z（堤の後ろの湖）から湧く。毛利は南東から来るので、波は段ごとに書く
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.4,
  restHp: 0.8,
  stepLimit: 110,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 2.3 },   // 南東（毛利の陣）を向く
  world: { ...TAKAMATSU_LAND, rain: 0.25 },
  sayu: {
    first: /吉川|小早川|穂井田|毛利の物見|毛利の総攻め/,
    still: (name) => /毛利輝元|織田信長|羽柴秀吉/.test(name),
  },
  allies: [
    { name: '羽柴秀吉の旗本', at: { x: KAWAZU.x + 2, z: KAWAZU.z + 2 }, fixed: true, stay: true, list: [busho('羽柴秀吉'), uS(4), uA(8)] },
    { name: '堤の守りの番', at: { x: SPAWN.x + 10, z: SPAWN.z + 6 }, list: [busho('山内一豊'), uS(2), uA(12)] },
    { name: '堀秀政の手', at: { x: HIGASHI.x - 8, z: HIGASHI.z + 2 }, list: [busho('堀秀政'), uS(3), uA(12)] },
    { name: '蜂須賀正勝の鉄砲', at: { x: SPAWN.x + 4, z: SPAWN.z - 8 }, list: [uS(1), uG(8)] },
  ],
  setup: scene,
  steps: [
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('水に浮く城', '足守川の水が、高松城を湖の中に浮かべている')), dur: 12, heal: 0, say: [
      ['組頭', '堤の番じゃ。城は水の中、出ては来られまい……と思うな', 3.4],
      ['羽柴秀吉', '上様が来られる。それまでこの水を、一滴も漏らすな', 3.4]] },
    // M01
    { kind: 'move', at: TSUTSUMI, label: '堤の持ち場', obj: OBJ[0], r: 12, max: 70,
      say: [['組頭', '泥に足を取られるな。土俵の上を歩け', 3]] },
    // M02 城兵の舟の夜襲
    { kind: 'fight', at: FUNE, obj: OBJ[1], title: '舟手', sub: '城から小舟が、松明を消して堤へ寄る',
      say: [['見張り', '水の上に舟の影！　城兵が堤を壊しに来た！', 3.2]],
      foes: [{ name: '清水の城兵の舟手', from: { x: FUNE.x - 6, z: FUNE.z + 8 }, list: [{ type: 'samurai', n: 1, o: { name: '城兵の舟手の頭' } }, uS(2), uA(10)] }],
      later: [{ t: 40, say: ['組頭', 'もう一艘！　堤の際へ寄る！'], foes: [{ name: '城兵の二艘目', from: { x: FUNE.x + 12, z: FUNE.z + 10 }, list: [uS(2), uA(8)] }] }],
      reward: '堤へ寄る城兵の舟手を払った' },
    // M03
    { kind: 'move', at: HIGASHI, label: '堤の東の口', obj: OBJ[2], r: 12, max: 80,
      say: [['堀秀政', '岩崎山と日差山の旗が動いた。東の口を固めるぞ', 3.2]] },
    // M04 吉川元春の手
    { kind: 'hold', at: MAE, label: '堤の前の野', obj: OBJ[3], r: 16, dur: 75, title: '吉川元春', sub: '「鬼吉川」の手が足守川を渡って来る',
      say: [['堀秀政', '元春の手は強い。退くな、堤に寄せるな', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '三つ引両の旗！　吉川の手じゃ！'], foes: [{ name: '吉川元春の手', from: { x: MAE.x + 34, z: MAE.z - 20 }, list: [{ type: 'samurai', n: 1, o: { name: '吉川の侍大将' } }, uS(3), uA(14)] }] },
        { t: 36, say: ['組頭', '吉川の鉄砲が脇から！'], foes: [{ name: '吉川の鉄砲', from: { x: MAE.x + 26, z: MAE.z - 34 }, list: [uS(1), uA(6), uG(5)] }] }],
      reward: '吉川元春の手を堤の前で止めた' },
    // M05 信長の本軍の着陣（見せ場）
    { kind: 'hold', at: CHAKU, label: '本軍を迎える持ち場', obj: OBJ[4], r: 16, dur: 60, title: '信長、着陣', sub: '山と街道を、織田の旗が埋めてゆく',
      say: [['使番', '上様の本軍、ご着陣！　明智・信忠様・丹羽様の旗も！', 3.4], ['組頭', '……空気が変わった。毛利の陣がざわめいておる', 3.2]],
      waves: [{ t: 10, say: ['見張り', '毛利の物見が、本軍の数を探りに来る！'], foes: [{ name: '毛利の物見', from: { x: CHAKU.x + 30, z: CHAKU.z - 22 }, list: [{ type: 'samurai', n: 1, o: { name: '毛利の物見の組頭' } }, uS(2), uA(12)] }] }],
      reward: '信長の本軍の着陣を見届けた' },
    // M06 包囲を厚く
    { kind: 'fight', at: KAKOI, obj: OBJ[5], title: '包囲の環', sub: '堀尾吉晴・宇喜多の手と並び、城の周りを固める',
      say: [['羽柴秀吉', '上様の前じゃ。環に穴を開けるな', 3.2]],
      foes: [{ name: '毛利の先手', from: { x: KAKOI.x + 12, z: KAKOI.z - 8 }, list: [{ type: 'samurai', n: 1, o: { name: '毛利の先手の組頭' } }, uS(3), uA(14)] }],
      later: [{ t: 40, say: ['見張り', '宍戸元続の手が横から！'], foes: [{ name: '宍戸元続の手', from: { x: KAKOI.x - 16, z: KAKOI.z - 22 }, list: [uS(3), uA(12)] }] }],
      reward: '本軍と並んで包囲の環を厚くした' },
    { kind: 'rest', dur: 6, heal: 0.35, say: [['使番', '毛利の全軍が動いた！　総攻めじゃ！', 3.2]] },
    // M07 総攻め
    { kind: 'hold', at: NOBE, label: '両陣の間の野', obj: OBJ[6], r: 16, dur: 80, title: '総攻め', sub: '堤の各所で、毛利の主力がぶつかる',
      say: [['組頭', '受けよ。ここで崩れれば、堤まで一息じゃ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '小早川の旗！　隆景の手じゃ！'], foes: [{ name: '小早川隆景の手', from: { x: NOBE.x + 34, z: NOBE.z - 16 }, list: [{ type: 'samurai', n: 1, o: { name: '小早川の侍大将' } }, uS(3), uA(14)] }] },
        { t: 36, say: ['組頭', '穂井田元清の手も来る！'], foes: [{ name: '穂井田元清の手', from: { x: NOBE.x + 20, z: NOBE.z - 34 }, list: [{ type: 'samurai', n: 1, o: { name: '穂井田の侍大将' } }, uS(3), uA(12)] }] },
        { t: 58, say: ['鉄砲頭', '沢の陰に小早川の鉄砲！'], foes: [{ name: '小早川の鉄砲', from: { x: NOBE.x + 30, z: NOBE.z + 10 }, list: [uS(1), uA(6), uG(5)] }] }],
      reward: '毛利の総攻めを受け止めた' },
    // M08 堤を守り切れ（山場）
    { kind: 'hold', at: KIRE, label: '堤の切れ目', obj: OBJ[7], r: 14, dur: 70, title: '堤の切れ目', sub: '堤が破れれば、湖が流れて城が救われる',
      say: [['使番', '堤に取り付かれた！　鍬で土俵を崩しておる！', 3.4], ['組頭', '走れ！　水を守れ！', 3]],
      waves: [
        { t: 3, say: ['見張り', '鍬と掛矢を持った毛利の手じゃ！'], foes: [{ name: '堤を崩す毛利の手', noMap: true, from: { x: KIRE.x + 18, z: KIRE.z - 16 }, list: [{ type: 'samurai', n: 1, o: { name: '堤崩しの頭' } }, uS(2), uA(12)] }] },
        { t: 34, say: ['組頭', 'まだ来る！　土俵を積み直せ、槍で払え！'], foes: [{ name: '堤崩しの二の手', noMap: true, from: { x: KIRE.x - 16, z: KIRE.z - 20 }, list: [uS(3), uA(10)] }] }],
      reward: '堤の切れ目を守り切った' },
    // M09 城兵の出撃
    { kind: 'fight', at: MON, obj: OBJ[8], title: '城兵の出撃', sub: '城の門が開き、清水宗治の兵が舟で堤へ突く',
      say: [['見張り', '城の門が開いた！　宗治の旗じゃ！', 3.2], ['組頭', '宗治殿とは斬り合うな。兵を堤へ上げるな', 3.2]],
      foes: [{ name: '清水宗治の城兵', from: { x: MON.x - 4, z: MON.z + 8 }, list: [{ type: 'samurai', n: 1, o: { name: '清水の城兵の組頭' } }, uS(3), uA(14)] }],
      later: [{ t: 40, say: ['見張り', '月清入道の手が続く！'], foes: [{ name: '清水月清の手', from: { x: MON.x + 10, z: MON.z + 10 }, list: [uS(2), uA(10)] }] }],
      reward: '城兵の出撃を止めた' },
    { kind: 'rest', dur: 6, heal: 0.35, say: [['組頭', '持ち場へ戻れ。毛利はまだ退いておらぬ', 3]] },
    // M10 対陣を見届ける
    { kind: 'hold', at: TSUTSUMI, label: '堤の持ち場', obj: OBJ[9], r: 16, dur: 60, title: '対陣', sub: '夕方の光。両軍が少しずつ間を取る',
      say: [['羽柴秀吉', '上様は和睦をお許しにならぬ。毛利も退かぬ。……長い対陣になるぞ', 3.4]],
      waves: [{ t: 6, say: ['見張り', '毛利の殿が、最後に堤を突く！'], foes: [{ name: '毛利の殿', from: { x: TSUTSUMI.x + 30, z: TSUTSUMI.z - 24 }, list: [{ type: 'samurai', n: 1, o: { name: '毛利の殿の組頭' } }, uS(2), uA(12)] }] }],
      reward: '堤の持ち場を守り、対陣を見届けた' },
  ],
  // 見せ場：信長の本軍の着陣（M05）で、西の山と街道に織田の本軍の旗と遠景の大軍が出る（本物の兵は増やさない）
  update(rt) {
    const F = rt.flags;
    if (F.step >= 4 && !F.if07Nobu) {
      F.if07Nobu = true;
      try { const K = IK; uView(rt, [[-150 * K, 10 * K, 'oda', 2.3, 200], [-130 * K, -30 * K, 'oda', 2.3, 160]], [[-120 * K, 0, 'oda'], [-112 * K, -16 * K, 'oda'], [-128 * K, 18 * K, 'oda']]); } catch (e) { /* 遠景が出なくても戦は続ける */ }
      rt.banner('信長、着陣', '永楽銭の旗と金の唐傘の馬印が、高松の陣へ');
    }
  },
  win: {
    banner: '高松の対陣', sub: '毛利は足守川の西へ退き、両軍は向き合ったまま日が暮れた', award: '信長親征の高松で堤を守り抜いた',
    say: [['見張り', '毛利の旗が、足守川の向こうへ下がってゆく……', 3.2],
      ['組頭', '堤は破れなんだ。城はまだ水の中じゃ', 3.2]],
  },
}));
// K780 の終の逆寄せ（取って返す新手）は、毛利の来る南東の四十m 先から立てる（描かずの通し 12/08：遠く 125m に立ち、本人の前へ来るまで長く待った）
if07_takamatsu.k780WavePlace = (rt, p) => ({ x: p.x + 28 * IK, z: p.z - 30 * IK });
// 12/08 クラウドす（K781 もしも編 if07）：見渡した左右が静かで、堤の段の場の敵しか戦っていなかった。
//   if02・if11〜if15 と同じ形の軽い大軍の合戦（world.addClash・寄れば本物に替わる・波で押す）を、本人の段の場から百二十m より遠くに置く。
//   ① 東の野（足守川の東・日幡口）：吉川元長の手×日幡口の羽柴の手（布陣図 m10 の東の野の並びを写す・初めから）
//   ② 南の野（信長の本軍の着陣の後・段4〜）：明智・丹羽の本軍の先手×穂井田元清・宍戸元続の手（fujin_sat_if.py の if07 の並び）
//   西の山の織田の遠景（uView）と重ならない所。?k781if07=0 で前のまま
{ const K781IF07 = typeof location === 'undefined' || !/[?&]k781if07=0(&|$)/.test(location.search);
  const sideClash = (rt, o, A, B) => {
    try {
      const c = rt.world.addClash?.({ rt, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz),
        gap0: 26, noRout: true, surge: { k: 'B', every: 45, count: 160, flank: 0.3 }, ...o,
        A: { team: 0, faction: A.flag, ...A }, B: { team: 1, faction: B.flag, ...B } });
      c?.go?.();
      return c;
    } catch (e) { console.warn('sideClash', e); return null; }
  };
  const s0 = if07_takamatsu.setup, u0 = if07_takamatsu.update;
  if07_takamatsu.setup = function (rt) {
    s0?.call(this, rt);
    if (K781IF07) sideClash(rt, { x: 160 * IK, z: 10 * IK, facing: Math.PI / 2, w: 56, seed: 701 }, { ...HASHIBA, count: 520, guns: true }, { ...MORI, count: 700 });
  };
  if07_takamatsu.update = function (rt, dt) {
    u0?.call(this, rt, dt);
    const F = rt.flags;
    if (K781IF07 && !F.if07Minami && (F.step || 0) >= 4) { F.if07Minami = true; sideClash(rt, { x: 0, z: -110 * IK, facing: (3 * Math.PI) / 4, w: 54, seed: 702 }, { ...HASHIBA, count: 560, bows: true }, { ...MORI, count: 720, guns: true }); }
  };
}
// 12/09 クラウドわ K834：広げると段と段の間が長くなり、act bot が段7〔総攻め〕の小早川・穂井田の残りを追い続けて段8〔堤の切れ目〕へ歩けず
//   「持ち場の務めを果たせず」で負けた（前の広さは達成）→ 段が済んだら、その段の寄せの残りを崩して退かせる（if09・if15 と同じ手。数・強さは変えない・横の合戦は当てない）
const IF07_ROUT = [[2, /^清水の城兵の舟手|^城兵の二艘目/], [4, /^吉川元春の手|^吉川の鉄砲/], [5, /^毛利の物見/], [6, /^毛利の先手|^宍戸元続の手/],
  [7, /^小早川隆景の手|^穂井田元清の手|^小早川の鉄砲/], [8, /^堤を崩す毛利の手|^堤崩しの二の手/], [9, /^清水宗治の城兵|^清水月清の手/]];
{ const u1 = if07_takamatsu.update; if07_takamatsu.update = function (rt, dt) {
  u1?.call(this, rt, dt);
  const F = rt.flags, n = F.step || 0;
  if ((F._if07R = (F._if07R || 0) - dt) > 0 || F.ending) return;
  F._if07R = 1;
  for (const [k, re] of IF07_ROUT) {
    if (n < k) continue;
    for (const g of rt.army?.groups || []) {
      if (g.team === 0 || !g.count || g.routed || !re.test(g.name || '')) continue;
      g.routed = true; g.morale = 0; g.order = 'retreat'; g.aggro = 0;
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.bind = null; }
    }
  }
}; }
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if07_takamatsu, [['蛙ヶ鼻の秀吉の陣', SPAWN], ['堤', TSUTSUMI], ['足守川の口', HIGASHI]]);
export default if07_takamatsu;
