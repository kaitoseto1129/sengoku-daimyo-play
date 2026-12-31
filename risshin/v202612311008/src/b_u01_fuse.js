// 上杉編 一戦目「布施の戦い」（第一次川中島・天文二十二年〔1553〕八月）。軽い型（light_battle.js）で書いた最初の戦（K563）
//   史実：村上義清らの求めで長尾景虎（のちの上杉謙信）が北信濃へ出陣。善光寺の南から犀川を越え、布施（今の長野市篠ノ井布施）で
//   武田晴信の先手を破り、八幡のあたりでも勝ったが、晴信は塩田城に籠もって決戦を避け、景虎は九月に越後へ戻った。
//   出所：『高白斎記』（武田方の記録）・長野市の史跡の案内（布施・八幡原）。くわしくは docs/chapter_uesugi.md
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { uView } from './u_view.js';
import { wideOf, wideCfg } from './field_wide.js';

const W = wideOf('u01_fuse');   // K834 共通の倍（field_wide.js・?k824=0 で前）。cfg の x,z は wideCfg が掛け、配列の座標・丘・森・setup はここで掛ける
const wz = (a) => a.map(([x, z]) => [x * W, z * W]);

const UESUGI = { flag: 'uesugi', armor: 0x24221f };
const TAKEDA = { flag: 'takeda', armor: 0x502b24 };
const SPAWN = { x: 0, z: -130 };
const RIVER = [[-200, -86], [-80, -80], [0, -84], [90, -78], [200, -82]];   // 犀川（南の善光寺の側から北の布施へ渡る浅瀬）
const FORD = { x: 4, z: -60 };          // 犀川の向こう岸
const FUSE = { x: -6, z: -6 };          // 布施の野
const HOLD = { x: 10, z: 26 };          // 布施の北の畑の畦
const HACHIMAN = { x: 34, z: 86 };      // 八幡の社の前
// K652②（11/25 Sanae・家の編を10分前後に）：八幡の後の史実の流れ。九月一日、景虎は荒砥城を攻め落として焼き、坂木・青木島のあたりまで武田の領を焼いた。
//   晴信は塩田城から出ず、武田の手が退く上杉勢の後ろを突いた（『高白斎記』）。逸話の段（K652⑥）＝荒砥城の大手の木戸へ本人が火をかけて斬り入る
const ARATO = { x: 76, z: 122 };        // 荒砥城の大手の木戸（八幡の北東の山の裾）
const AOKI = { x: 20, z: 40 };          // 青木島の在所（退く道・布施の北）

export const u01_fuse = lightBattle(wideCfg(W, {
  id: 'u01_fuse',
  date: '天文二十二年（1553）八月　晴れ　信濃国 布施',
  intro: '村上義清に頼まれ、長尾景虎は越後から北信濃へ出た。武田晴信の先手が犀川の向こうの布施に陣を張っている。',
  history: '天文二十二年（1553）、武田晴信に追われた村上義清は越後の長尾景虎を頼った。八月、景虎は北信濃へ出陣し、布施で武田の先手を破り、八幡のあたりでも勝った。晴信は塩田城に籠もって戦を避け、景虎は九月に越後へ戻った。これが十二年に及ぶ川中島の戦いの始まりである。',
  sides: { a: { name: '長尾景虎の軍', mon: 'uesugi', faction: 'uesugi' }, b: { name: '武田晴信の先手', mon: 'takeda', faction: 'takeda' } },
  force: { a: 8000, b: 6000 },
  allyLook: UESUGI, foeLook: TAKEDA,
  thick: true,   // 型の受けの段の厚み（三の手・新手）を使う
  allyDmg: 0.3,   // 味方の刃（11/21 型の既定 0.4 では味方が先に討ち切り、本人の討ち取りが少なかった）
  minutes: 10,
  playerTaken: 0.5,   // K652②：段を足して長くなった分、本人の受ける傷を六割→五割（信長で出陣の一回目が足した段の前後で倒れた）
  restHp: 0.8,   // K652②：途中の立て直しで命を八割まで戻す（長くなった戦の後半で、信長で出陣の一回目が倒れた）
  stepLimit: 160,   // K652②：一つの段は百六十秒で次へ（light_battle.js）
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  // 12/07 クラウドぬ：K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）は、布施で先に当たる村上義清の手と武田の先手・脇の槍を先に。
  //   長尾景虎の旗本は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /村上義清|武田の先手|武田の脇の槍/,
    still: (name) => /長尾景虎の旗本/.test(name),
  },
  world: {
    seed: 1553, time: 'day', autumn: false, fogFar: 460,
    river: wz(RIVER), riverW: 14, riverDepth: 0.6,
    hills: [[-150, 60, 60, 14], [160, 110, 70, 18], [60, 150, 50, 10], [-60, 170, 60, 12]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    // 11/21 cloud-19（K563 地形・手書き。標高の asset が来るまで）：犀川の向こう岸・布施の野・布施の北の畑の畦・八幡の社の前 を結ぶ道と、丘の森（木の数は森の分を引いて同じ）
    paths: [{ pts: wz([[0, -130], [4, -60], [-6, -6], [10, 26], [34, 86], [76, 122]]), w: 3 }],
    groves: [{ x: 160, z: 110, r: 30, n: 30 }, { x: -150, z: 60, r: 30, n: 30 }].map((g) => ({ ...g, r: g.r * W })),
    ...(W > 1 ? { groundHalf: Math.round(240 * W), moveLim: Math.round(220 * W) } : {}),
    trees: 460, tufts: 2000,
  },
  allies: [
    { name: '長尾景虎の旗本', at: { x: SPAWN.x - 16, z: SPAWN.z - 10 }, fixed: true, list: [busho('長尾景虎'), uS(6), uA(10)] },
    { name: '村上義清の手', at: { x: SPAWN.x - 22, z: SPAWN.z + 8 }, list: [busho('村上義清'), uS(3), uA(16)] },
    { name: '先手の足軽', at: { x: SPAWN.x + 12, z: SPAWN.z + 6 }, list: [uS(2), uA(20)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 24, z: SPAWN.z - 2 }, list: [uS(1), uG(8)] },
  ],
  // K723 二回目：南に越後の本隊・北の塩田の山裾に武田の本隊の幟（⑩武田が塩田方面へ退く）
  setup(rt) { uView(rt, [[-40 * W, -170 * W, 'uesugi', 0, 180], [70 * W, 175 * W, 'takeda', Math.PI, 200], [-30 * W, 160 * W, 'takeda', Math.PI, 140]], [[60 * W, 165 * W, 'takeda'], [78 * W, 168 * W, 'takeda']]); },
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので 信長のシェフ21（上杉の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('川中島の始まり', '村上義清に頼られ、若い景虎が北信濃へ出る')), dur: 12, heal: 0, say: [
      ['長尾景虎', '義清殿の領を、甲斐の者に渡したままにはせぬ', 3.4],
      ['村上義清', '布施に晴信の先手が陣を張っております。犀川を越えれば目の前', 3.4],
      ['長尾景虎', '先手は犀川を渡れ。渡り切ったら一気に布施へ寄せよ', 3.4]] },
    { kind: 'move', at: FORD, label: '犀川の向こう岸', obj: '犀川を渡り、向こう岸へ', r: 12,
      say: [['組頭', '武田の物見がこちらを見ておる。浅瀬は膝まで。槍を濡らすな、遅れるな！', 3.2]],
      ambush: { t: 7, say: ['物見', '武田の物見が岸に出た！　先手が気づかれたぞ！'], foes: [{ name: '武田の物見', from: { x: FORD.x + 6, z: FORD.z + 20 }, list: [uS(1), uA(6)] }] } },   // K723 ③武田方物見と接触
    { kind: 'fight', at: FUSE, obj: '布施の野で、武田の先手を崩す', title: '布施', sub: '武田の先手が布施の野に陣を張る',
      say: [['武田の侍', '越後の者が川を越えてきたぞ！　迎え討て！', 3]],
      foes: [
        { name: '武田の先手', from: { x: FUSE.x - 6, z: FUSE.z + 10 }, list: [uS(3), uA(18)] },
        { name: '武田の鉄砲', from: { x: FUSE.x + 14, z: FUSE.z + 16 }, list: [uS(1), uG(6)] }],
      later: [{ t: 40, say: ['組頭', '脇から武田の槍が来るぞ！'], foes: [{ name: '武田の脇の槍', from: { x: FUSE.x + 30, z: FUSE.z + 6 }, list: [uS(2), uA(12)] }] }],
      reward: '布施で武田の先手を崩した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: FUSE.x + -14, z: FUSE.z + 10 }, obj: '布施の野の草むらで、伏せた武田の弓を討て', limit: 90,
      say: [['組頭', '伏せた武田の弓が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '伏せた武田の弓', from: { x: FUSE.x + -6, z: FUSE.z + 22 }, list: [uS(2), uA(6), uB(3)] }],
      reward: '伏せた武田の弓を破った' },
    { kind: 'hold', at: HOLD, label: '布施の北の畦', obj: '武田の新手を、畦で受け止める', r: 16, dur: 70, limit: 95,
      title: '武田の新手', sub: '崩れた先手の後ろから新手が押し寄せる',
      say: [['長尾景虎の使番', '殿より。畦で槍を揃え、新手を受けよ！', 3.2]],
      waves: [
        { t: 6, say: ['武田の侍', '先手の仇じゃ、押し返せ！'], foes: [{ name: '武田の新手', from: { x: HOLD.x - 10, z: HOLD.z + 40 }, list: [uS(3), uA(16)] }] },
        { t: 36, say: ['組頭', 'まだ来るぞ！　退くな！'], foes: [{ name: '武田の二の手', from: { x: HOLD.x + 18, z: HOLD.z + 42 }, list: [uS(2), uA(14)] }] }],
      reward: '畦で武田の新手を受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: HOLD.x + 18, z: HOLD.z + 16 }, obj: '畦の北で、回り込む武田の足軽を払え', limit: 90,
      say: [['組頭', '回り込む武田の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '回り込む武田の足軽', from: { x: HOLD.x + 26, z: HOLD.z + 28 }, list: [uS(2), uA(10)] }],
      reward: '回り込む武田の足軽を破った' },
    { kind: 'rest', dur: 8, heal: 0.35, say: [['組頭', '息を整えよ。手負いは後ろへ回せ', 3]] },   // K652②：段が増えた分の立て直し（手当てと組の集め直し。待つ秒で稼ぐためではない）
    { kind: 'fight', at: HACHIMAN, obj: '八幡の社の前で、武田の殿を追い崩す', title: '八幡', sub: '武田の殿が社の前で踏みとどまる',
      say: [['長尾景虎', '敵は退く。八幡まで追え。深追いはせぬ', 3.2]],
      foes: [{ name: '武田の殿', from: { x: HACHIMAN.x, z: HACHIMAN.z + 6 }, list: [uS(4), uA(14)] }],
      reward: '八幡で武田の殿を崩した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: HACHIMAN.x + -18, z: HACHIMAN.z + -10 }, obj: '八幡の社の裏で、逃げ込む武田の旗本を追え', limit: 90,
      say: [['組頭', '逃げ込む武田の旗本が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '逃げ込む武田の旗本', from: { x: HACHIMAN.x + -10, z: HACHIMAN.z + 2 }, list: [uS(2), uA(10)] }],
      reward: '逃げ込む武田の旗本を破った' },
    { kind: 'fight', at: { x: HACHIMAN.x + 12, z: HACHIMAN.z + -24 }, obj: '八幡の道で、追って来る武田の足軽を払え', limit: 90,
      say: [['組頭', '追って来る武田の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '追って来る武田の足軽', from: { x: HACHIMAN.x + 20, z: HACHIMAN.z + -12 }, list: [uS(2), uA(10)] }],
      reward: '追って来る武田の足軽を破った' },
    { kind: 'fight', at: ARATO, obj: '荒砥城の大手の木戸へ斬り入り、城に火をかける', title: '荒砥城', sub: '武田に取られた村上の城。木戸の内に城兵',
      say: [['村上義清', 'あの山の城が荒砥。もとは我が手の城でござる', 3.4], ['長尾景虎', '取り返しても守る兵は無い。焼いて晴信に使わせるな', 3.4]],
      foes: [{ name: '荒砥城の城兵', from: { x: ARATO.x + 4, z: ARATO.z + 10 }, list: [uS(3), uA(14)] },
        { name: '木戸の上の弓', from: { x: ARATO.x - 12, z: ARATO.z + 14 }, list: [uS(1), { type: 'bow', n: 6 }] }],
      later: [{ t: 35, say: ['組頭', '城の奥から加勢じゃ！　火を絶やすな！'], foes: [{ name: '荒砥城の奥の兵', from: { x: ARATO.x + 18, z: ARATO.z + 18 }, list: [uS(2), uA(12)] }] }],
      reward: '荒砥城の木戸を破り、城に火をかけた' },
    { kind: 'move', at: AOKI, label: '青木島の在所', obj: '煙の上がる荒砥から、青木島の在所まで退く', r: 14,
      say: [['長尾景虎', '晴信は出て来ぬ。退くぞ。後ろを見よ', 3.2]],
      ambush: { t: 14, say: ['物見', '塩田から武田の騎馬！　横を突かれます！'], foes: [{ name: '武田の騎馬の追い手', from: { x: AOKI.x + 34, z: AOKI.z + 30 }, list: [uS(3), uA(10)] }] } },
    { kind: 'hold', at: AOKI, label: '青木島の在所', obj: '青木島の在所で、追ってくる武田を食い止める', r: 16, dur: 70, limit: 95,
      title: '青木島', sub: '退く上杉の後ろを、武田の手が突きに来る',
      say: [['村上義清', 'ここで止めれば、殿は犀川を渡れまする', 3.2]],
      waves: [
        { t: 6, say: ['武田の侍', '越後勢が退くぞ！　後ろから突け！'], foes: [{ name: '武田の追い手', from: { x: AOKI.x + 8, z: AOKI.z + 42 }, list: [uS(3), uA(16)] }] },
        { t: 34, say: ['組頭', '畦の向こうからも来る！'], foes: [{ name: '武田の追い手の二の手', from: { x: AOKI.x - 26, z: AOKI.z + 36 }, list: [uS(2), uA(12)] }] }],
      reward: '青木島で武田の追い手を食い止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: AOKI.x + -14, z: AOKI.z + 12 }, obj: '青木島の道で、残る武田の足軽を払え', limit: 60,
      say: [['組頭', '残る武田の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '残る武田の足軽', from: { x: AOKI.x + -6, z: AOKI.z + 24 }, list: [uS(2), uA(10)] }],
      reward: '残る武田の足軽を破った' },
  ],
  win: {
    banner: '布施・八幡の勝ち', sub: '武田晴信は塩田城に籠もり、戦を避けた', award: '布施で武田の先手を破った',
    say: [['村上義清', '晴信は塩田の城へ籠もりました。出ては来ませぬ', 3.2],
      ['長尾景虎', '籠もる相手に、深く入れば足を取られる。今日はここまでじゃ', 3.4],
      ['長尾景虎', '晴信とは、いずれまた川中島で会う', 3.2],   // 12/25 kaito2（K494 上杉編の名場面）：初めての上洛・後奈良天皇の綸旨（天文二十二年秋）
      ['長尾景虎', 'この秋は京へ上る。帝に拝謁し、戦の名分をいただいて参る', 3.6]],
  },
}));
// K582（12/3 クラウドか・Web 版 act bot 1080秒の刻限負け：最後の段「青木島の道で、残る武田の足軽を払え」の途中で打ち切り）：
//   K652②・K674 で段を十四まで足したが、共通の十八分の打ち切り（battle_pacing.js）は延ばしていなかった（oda_more2.js は足した段の分を延ばす）。
//   足した fight の段（limit 90）五つの分＝+100秒ずつを延ばす
u01_fuse.pacingCap = 1080 + 100 * 5;
// K582（12/3 20:10 クラウドか・1.11 全戦の表で 1048秒＝長すぎ（900秒越え））：act bot --mobile 描かずの段の流れで、
//   青木島の受けが 160秒（thick で 95秒＋寄せ待ち→stepLimit まで）・畦の受けが 118秒・最後の「残る武田の足軽」が 91秒（180秒で 32m までしか寄れず）。
//   二つの受けの上限を 95秒、最後の段を 60秒に（兵の数・段の数・台詞は変えない）
export default u01_fuse;
