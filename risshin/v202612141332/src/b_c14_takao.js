// 長宗我部家編 九「高尾城の戦い」（天正十三年〔1585〕七月・伊予国 新居郡 高尾城＝天正の陣）。軽い型（chosokabe_kit.js）・K647（docs/house_chosokabe.md ②'）
//   史実：羽柴の四国攻めで、小早川隆景の大軍が伊予へ渡った。長宗我部に付いた金子元宅は高尾城に籠もり、長宗我部の援兵も入ったが城は落ち、元宅は野々市原で討ち死にした
//   （『予陽河野家譜』B・新居浜市・西条市の解説 C。長宗我部の援兵の数は推）。
//   K720 二回目：要件書の流れ①〜⑩＝山麓→物見→山道の守備→尾根→敵の援軍→片方を足止め→城側へ→曲輪→退路→制圧（呼び集めは使わない）
import { chosoBattle, ICHIRYO, uS, uA, uB, uG, busho } from './chosokabe_kit.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { withCastle } from './light_castle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { TAKAO_PLAN } from './castles/takao.js';   // K656 K655 高尾城を戦場に（11/29 クラウドし：前は城の無い霧の山だけ）
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

const W = wideOf('c14_takao');   // K834 共通の倍（field_wide.js）。座標は wideCfg で全部広げ、丘・道・林はここで通す
const KOBA = { flag: 'kobayakawa', armor: 0x2c3330 };
const SPAWN = { x: 0, z: -40 };
const FOOT = { x: 0, z: 26 };       // 高尾城の麓
const WALL = { x: -6, z: 48 };      // 城の下の受け
const NONO = { x: 30, z: 6 };       // 野々市原
const OUT = { x: 40, z: -70 };      // 土佐へ抜ける道

export const c14_takao = withCastle(chosoBattle(wideCfg(W, {
  id: 'c14_takao',
  date: '天正十三年（1585）七月　昼　伊予国 高尾城',
  intro: '羽柴の四国攻め。伊予には小早川隆景の大軍が渡ってきた。長宗我部に付いた金子元宅の高尾城へ、援兵として入る。',
  history: '（K720：要件書の流れに合わせ、山城を取る筋に組み直した。）天正十三年（1585）、羽柴秀吉の四国攻めで、小早川隆景の大軍が伊予へ渡った。長宗我部に付いた金子元宅は高尾城に籠もり、長宗我部の援兵も入ったが、城は落ち、元宅は野々市原で討ち死にした。この戦いは「天正の陣」と呼ばれる（兵の数は諸説ある）。',
  sides: { a: { name: '長宗我部の軍', mon: 'chosokabe', faction: 'chosokabe' }, b: { name: '小早川の軍', mon: 'kobayakawa', faction: 'mori' } },
  force: { a: 2000, b: 30000 },
  foeLook: KOBA,
  foeDmg: 0.58,
  thick: true,   // 11/25 act bot 討ち取り1（4分）＝厚みを足す（追手の弱め過ぎ）
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: {
    seed: 1585, time: 'day', fogFar: 400, overcast: true,
    hills: [[WALL.x, WALL.z + 48, 46, 22],   // 11/29 クラウドし：山の頂を高尾城の本丸の下 (-6,96) へ寄せた
            [-90, 40, 50, 16], [-120, -80, 60, 18], [140, 120, 70, 20], [80, -130, 60, 14]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[0, -140], [0, -40], [0, 26], [-6, 48], [-6, 100]].map(([x, z]) => [x * W, z * W]), w: 2.8 }, { pts: [[0, -10], [30, 6], [40, -70], [60, -140]].map(([x, z]) => [x * W, z * W]), w: 2.6 }],
    groves: [{ x: -90, z: 40, r: 30, n: 32 }, { x: -120, z: -80, r: 30, n: 26 }, { x: 140, z: 120, r: 30, n: 26 }].map((g) => ({ ...g, r: g.r * W })),
    ...(W > 1 ? { groundHalf: Math.round(260 * W), moveLim: Math.round(240 * W) } : {}),
    trees: 440, tufts: 1600,
  },
  allies: [
    { name: '金子元宅の手', at: { x: SPAWN.x + 10, z: SPAWN.z - 2 }, list: [busho('金子元宅'), uS(3), uA(8)] },
    { name: '長宗我部の援兵', at: { x: SPAWN.x - 10, z: SPAWN.z - 4 }, list: [busho('片岡光綱'), uS(3), uA(8)] },
    { name: '先手の一領具足', at: { x: SPAWN.x + 2, z: SPAWN.z + 8 }, list: [uS(1), ICHIRYO(10), uG(3)] },
  ],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク一統記9（長宗我部の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('天正の陣', '小早川の大軍が伊予へ渡り、金子の城へ迫る')), dur: 12, heal: 0, say: [
      ['金子元宅', '土佐の衆、よう来てくだされた。この城で、小早川を止める', 3.4],
      ['組頭', '敵は何万じゃ。勝つ戦ではない。時を稼ぐ戦じゃ', 3.2],
      ['片岡光綱', '麓に小早川の先手が来た。まず払え', 3]] },
    { kind: 'move', at: FOOT, label: '山麓', obj: '山麓へ着き、小早川の物見を探る', r: 10, max: 90,
      say: [['金子元宅', '山の城じゃ。尾根と谷道を使え', 3]] },
    { kind: 'fight', at: FOOT, obj: '山麓で、小早川の物見と先手を払う', title: '高尾城', sub: '麓に小早川の先手',
      say: [['金子元宅', '出よ！　麓の先手を払え！', 2.8], ['小早川の侍', '城へ追い込め！', 3]],
      foes: [{ name: '小早川の先手', from: { x: FOOT.x + 6, z: FOOT.z + 14 }, list: [uS(2), uA(12)] }],
      later: [{ t: 26, say: ['小早川の侍', '鉄砲、撃ちかけよ！'], foes: [{ name: '小早川の鉄砲', from: { x: FOOT.x + 22, z: FOOT.z + 14 }, list: [uS(1), uG(5)] }] }],
      max: 120, reward: '麓の先手を払った' },
    { kind: 'fight', at: { x: FOOT.x - 24, z: FOOT.z + 8 }, obj: '山道の守備を崩し、尾根へ上がる道を開く', max: 100, limit: 90,
      say: [['金子元宅', '山道の木戸を崩せ。尾根へ上がるぞ', 3.2]],
      foes: [{ name: '金子の弓', from: { x: FOOT.x - 12, z: FOOT.z - 4 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '麓の林の弓を討った' },
    { kind: 'move', at: { x: -60, z: 44 }, label: '尾根', obj: '山道から尾根の上へ登る', r: 10, max: 90,
      say: [['片岡光綱', '尾根の上へ。城の横が見える', 2.8]] },
    { kind: 'hold', at: { x: FOOT.x + 10, z: FOOT.z + 30 }, label: '城の下の谷道', obj: '尾根の上で、城へ急ぐ小早川の援軍を受け止める', r: 16, dur: 45,
      say: [['見張り', '麓から小早川の援軍が来る！　二手じゃ！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '小早川の後続', from: { x: FOOT.x + 22, z: FOOT.z + 18 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '小早川の後続', from: { x: FOOT.x - 4, z: FOOT.z + 44 }, list: [uS(2), uA(7)] }] }],
      reward: '谷道を守った' },
    { kind: 'fight', at: NONO, obj: '野々市原へ回った援軍の片方を足止めし、城へ向かう', title: '野々市原', sub: '小早川の追手が道を塞ぐ', max: 120,
      say: [['金子元宅', '片方は我らが止める。土佐の衆は城へ上がれ！', 3]],
      foes: [{ name: '小早川の追手', from: { x: NONO.x + 8, z: NONO.z - 14 }, list: [uS(1), uA(9)] }],
      later: [{ t: 28, say: ['小早川の侍', '逃がすな！'], foes: [{ name: '小早川の追手の二', from: { x: NONO.x - 16, z: NONO.z + 18 }, list: [uS(1), uA(6)] }] }],   // 11/25 act bot が追手で倒れた＝数を減らす
      reward: '野々市原の追手を払った' },
    { kind: 'hold', at: WALL, label: '城の下', obj: '城の下へ攻め上がり、山城の守備兵の寄せを押し返す', r: 16, dur: 70, title: '城の下', sub: '小早川の大軍が寄せる',
      say: [['組頭', '城の守りが寄せるぞ。ここで押し返せ！', 3]],
      waves: [{ t: 0, say: ['小早川の侍', '城へかかれ！'], foes: [{ name: '小早川の二の手', from: { x: WALL.x + 10, z: WALL.z - 30 }, list: [uS(2), uA(12)] }] },
        { t: 32, say: ['小早川の侍', '新手を入れよ！'], foes: [{ name: '小早川の新手', from: { x: WALL.x - 24, z: WALL.z - 20 }, list: [uS(2), uA(10), uB(3)] }] }],
      reward: '城の下を守った' },
    // K720 二回目：流れ⑦〜⑩＝城側へ攻め込み→曲輪→退路→制圧（要件書は高尾城を取る筋）
    fightS({ x: -6, z: 84 }, '曲輪を取り、守りの将を破る', '曲輪', '曲輪に城の将が籠もる', [['金子元宅', '曲輪を取れ！　本丸が見えるぞ', 3]],
      [foe('曲輪の守り', -6, 98, [boss('高尾の守りの将'), uS(2), uA(12)])], { later: [wave(26, '小早川の侍', '曲輪を渡すな！', [foe('曲輪の鉄砲', 10, 104, [uS(1), uA(6), uG(3)])])], reward: '曲輪を取った' }),
    fightS({ x: -24, z: 108 }, '城の裏の退路を塞ぎ、逃げる城兵を討つ', '退路', '裏の道へ逃げる城兵', [['片岡光綱', '裏の道を塞げ！　逃がして援軍と合わせるな', 3]],
      [foe('裏の道の城兵', -30, 122, [uS(2), uA(10)])], { later: [wave(24, '小早川の侍', '裏から落ちよ！', [foe('裏の道の殿', -12, 126, [uS(1), uA(8)])])], reward: '退路を塞いだ' }),
    moveS({ x: -6, z: 104 }, '本丸', '本丸へ上がり、高尾城を制圧する', [['金子元宅', '本丸へ上がれ。旗を立てよ', 3]], { r: 10, max: 90 }),
  ],
  win: {
    banner: '高尾城の勝ち', sub: '山城と援軍を同時に押さえた', award: '高尾城を制圧した',
    say: [['金子元宅', '山城は取った。援軍の片方も、止めたままじゃ', 3.2],
      ['片岡光綱', '山と援軍を同時に相手にして、よう持ちこたえた', 3.2],
      ['組頭', '伊予も、これで四国の戦じゃ。されど羽柴は、これより遥かに大きい', 3.2]],
  },
})), { plan: TAKAO_PLAN, at: { x: -6 * W, z: 96 * W }, lift: 0, team: 1, life: false });
export default c14_takao;
deepDef('c14_takao', c14_takao);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_chosokabe.js（布陣の表）
