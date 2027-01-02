// もしも編 五戦目「謙信、上洛」（天正六年〔1578〕春・もしも）。軽い型（light_battle.js）。K664・docs/chapter_if.md の頭の 5
//   史実：天正五年九月、上杉謙信は手取川で退く織田勢を破り、天正六年三月に急死した（諸説あり）。
//   もしも：謙信が死ななかった。春、再び出陣して手取川を渡り、上洛を目指す。織田は前田利家の槍衆と並び、渡ってくる上杉を岸で止める。
//   自分：織田の足軽（前田利家の槍衆）。手取川の南岸。謙信の討死も勝ち負けも決めつけず、岸を守って退きを見届けるまで。
//   出所：docs/requirements/謙信、上洛（もしも）_15分設計.md（布陣図 p-06・基礎KB『手取川の戦い』）。旅の紙 docs/journey/if05_kenshin.md。任務は同書 M01〜M10。
// 作り（元の戦を使い回す・作り直さない）：織田編の手取川（b_tedorigawa.js）の地面・増水の川・浅瀬（渡り口 x≈2）・刈田・在所・上杉の篝火の列を
//   TEDO_WORLD と TEDO_FIELD でそのまま建てる（上杉編 u12 と同じ手）。向きも同じ：北（−z）が上杉の寄せる側、南（+z）が織田の岸。
//   雨夜の見た目（look3）だけは使わず、春の雨上がりの朝にする。分かれ目（謙信が生きて再び来る）から先の段だけをこの紙で書く。
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { uView } from './u_view.js';
import { TEDO_WORLD, TEDO_FIELD, TEDO_TIMESLIP } from './b_tedorigawa.js';
import { isEn, addEn } from './i18n.js';

const ODA = { flag: 'oda', armor: 0x2c2c30 };
const UESUGI = { flag: 'uesugi', armor: 0x24221f };
// 置き場（織田編の手取川の物差し：川は x=0 で z≈2・幅30、浅瀬は x≈2 の幅12。南岸は z≈18 から）
const SPAWN = { x: 6, z: 120 };           // 南岸の奥・前田利家の槍列の中
const LINE = { x: 2, z: 70 };             // 南岸の槍列
const HIDARI = { x: -56, z: 66 };         // 秀吉隊の抜けた脇
const BANK = { x: 2, z: 28 };             // 浅瀬の南の岸（渡河隊を受ける所）
const PUSH = { x: 2, z: 22 };             // 押し出して岸の際へ進む所
const FLANK = { x: 40, z: 40 };           // 下流から回る騎馬（南岸の東）
const FORD = { x: 2, z: 12 };             // 浅瀬の南の半ば（押し返す所）

const OBJ = ['南岸の槍列に付け', '陣の乱れを立て直せ：秀吉隊の抜けた脇の備えを補う', '対岸の鉄砲に備え、槍列を保て', '渡ってくる先手を岸で止めよ', '岸の押し合いを支えよ：利家・吉江・金森の並びで',
  '勝家の押し出しに続け：槍列を前へ出せ', '回り込む騎馬を払え', '第二波を岸で受けよ：直江景綱・斎藤朝信の隊', '川を押し返せ：槍列を川へ進め、渡河を断つ', '川岸の持ち場を守り、毘の旗の退きを見届けよ'];
if (isEn()) addEn([
  ['謙信、上洛', 'Kenshin Marches on Kyoto'], ['加賀国 手取川（もしも）', 'Tedori River, Kaga (What if)'],
  ['天正六年（1578）春　雨上がりの増水　加賀国 手取川（もしも）', 'Tensho 6 (1578), spring. High water after rain. Tedori River, Kaga (What if)'],
  ['織田の軍', 'Oda army'], ['上杉謙信の軍', 'Uesugi Kenshin\'s army'],
  ...OBJ.map((t, i) => [t, ['Join the spear line on the south bank', 'Restore the line: fill the gap Hideyoshi\'s men left', 'Hold the spear line against the guns across the river', 'Stop the vanguard as it crosses, at the bank', 'Hold the push at the bank beside Toshiie, Yoshie and Kanamori',
    'Follow Katsuie\'s push: move the spear line forward', 'Drive off the riders circling around', 'Meet the second wave at the bank: Naoe Kagetsuna and Saito Tomonobu', 'Push them back: advance into the ford and cut the crossing', 'Hold the bank and watch the Bishamon banner withdraw'][i]]),
]);

export const if05_kenshin = lightBattle({
  id: 'if05_kenshin',
  setup(rt) { uView(rt, [[0, 190, 'oda', 0, 180]], [[10, -150, 'uesugi'], [40, -156, 'uesugi']]); },   // 南に織田の本隊・北に毘の旗の本隊の遠景
  date: '天正六年（1578）春　雨上がりの増水　加賀国 手取川（もしも）',
  intro: '謙信は死ななかった。春、上杉は再び手取川を渡り、上洛をめざす。去年この川で敗れた織田は、岸で止める。',
  history: '史実では、上杉謙信は天正五年に手取川で織田勢を破り、翌年三月に急死した。もしも謙信が生きていたら。再び出陣した上杉勢を、柴田勝家と前田利家らが手取川の岸で受ける。勝ち負けは遊びで決まる。',
  sides: { a: { name: '織田の軍', mon: 'oda', faction: 'oda' }, b: { name: '上杉謙信の軍', mon: 'uesugi', faction: 'uesugi' } },
  force: { a: 30000, b: 20000 },
  allyLook: ODA, foeLook: UESUGI,
  thick: false,   // 型の厚み（三の手・新手）は +z から湧き、この戦では織田の陣の後ろ（南）に上杉が出た（描かずの通し 12/08）。波は段ごとに書く
  allyDmg: 0.3,
  foeMul: 4,   // 12/14 もしも編の濃さ：天王寺の関所で本人の 100m の内の敵が 13〜30 人（if_kosa の既定の 3 倍でも足りない）
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 90,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  world: { seed: 1578 },   // 下で織田編の手取川の world に置き換える（u12 と同じ）
  sayu: {
    first: /上杉の先手|上杉の鉄砲|上杉の騎馬|上杉の第二波|鰺坂|柿崎/,
    still: (name) => /上杉謙信|毘の旗本|織田の本陣|柴田勝家/.test(name),
  },
  // 味方の備は岸の近く（槍列）に置く（act bot・描かずの通し 12/08：陣の奥 z≈130 に置くと、渡った上杉が奥の味方へ寄せ、斬り合いが南の奥へ流れて本人も岸から離れた）
  allies: [
    { name: '前田利家の槍衆', at: { x: LINE.x - 12, z: LINE.z - 18 }, fixed: true, list: [busho('前田利家'), uS(6), uA(12)] },
    { name: '柴田勝家の本隊', at: { x: LINE.x + 22, z: LINE.z - 6 }, list: [busho('柴田勝家'), uS(3), uA(14)] },
    { name: '織田の鉄砲衆', at: { x: LINE.x + 6, z: LINE.z + 4 }, list: [uS(1), uG(8)] },
  ],
  steps: [
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('もしもの手取川', '去年敗れた川に、再び上杉が来る')), dur: 12, heal: 0, say: [
      ['前田利家', '去年はここで負けた。今度は岸で止める。槍を立てよ', 3.4],
      ['柴田勝家', '謙信が生きておったとはな。対岸に毘の旗が見える', 3.2]] },
    { kind: 'move', at: LINE, label: '南岸の槍列', obj: '南岸の槍列に付け', r: 14, max: 70,
      say: [['組頭', '利家殿の槍列に付け。春の川は増水しておる', 3.2]] },
    { kind: 'fight', at: HIDARI, obj: '陣の乱れを立て直せ：秀吉隊の抜けた脇の備えを補う', limit: 80,
      say: [['柴田勝家', '秀吉め、勝手に帰りおった！　脇が空く、補え！', 3.4]],
      foes: [{ name: '上杉の物見の先手', from: { x: HIDARI.x - 6, z: HIDARI.z - 12 }, list: [uS(2), uA(10)] }],
      later: [{ t: 40, say: ['見張り', '脇の畦から、もう一手！'], foes: [{ name: '上杉の物見の二の手', from: { x: HIDARI.x + 4, z: HIDARI.z - 22 }, list: [uS(2), uA(8)] }] }],
      reward: '秀吉隊の抜けた脇を補った' },
    { kind: 'hold', at: LINE, label: '槍列', obj: '対岸の鉄砲に備え、槍列を保て', r: 18, dur: 40, limit: 70, title: '対岸の鉄砲', sub: '上杉の鉄砲が川面から撃ちかける',
      say: [['鉄砲頭', '伏せて備えよ！　煙が川を流れる！', 3.2]],
      waves: [
        { t: 6, say: ['組頭', '鉄砲に槍を下げるな！'], foes: [{ name: '上杉の鉄砲', from: { x: 8, z: 26 }, list: [uS(1), uG(8)] }] },
        { t: 24, say: ['見張り', '対岸で川へ降りる！　渡河の支度じゃ！'], foes: [{ name: '上杉の先手', from: { x: -6, z: 24 }, list: [uS(2), uA(10)] }] }],
      reward: '対岸の鉄砲を耐えた' },
    { kind: 'fight', at: BANK, obj: '渡ってくる先手を岸で止めよ', title: '渡河', sub: '鰺坂・柿崎の隊が川を渡る', limit: 90,
      say: [['前田利家', '足を取られる所を討て！　岸で止めよ！', 3.2]],
      foes: [{ name: '鰺坂長実の渡河隊', from: { x: BANK.x - 4, z: BANK.z - 12 }, list: [uS(3), uA(14)] },
        { name: '柿崎景家の渡河隊', from: { x: 8, z: 10 }, list: [uS(3), uA(12)] }],
      later: [{ t: 45, say: ['組頭', '浅瀬にまだ来る！　岸へ上げるな！'], foes: [{ name: '鰺坂の渡河の二の手', from: { x: BANK.x + 2, z: BANK.z - 22 }, list: [uS(2), uA(10)] }] }],
      reward: '渡ってくる先手を岸で止めた' },
    { kind: 'hold', at: { x: BANK.x, z: BANK.z + 6 }, label: '岸', obj: '岸の押し合いを支えよ：利家・吉江・金森の並びで', r: 16, dur: 55, limit: 90, title: '岸の押し合い', sub: '槍衾が泥の岸で押し合う',
      say: [['吉江景資', '槍衾を崩すな！　金森殿と並べ！', 3.2]],
      waves: [
        { t: 6, say: ['組頭', '取り付かれた！　押し返せ！'], foes: [{ name: '上杉の岸の手', from: { x: BANK.x - 6, z: BANK.z - 34 }, list: [uS(3), uA(12)] }] },
        { t: 32, say: ['見張り', '後ろから柴田の鉄砲が支える！'], foes: [{ name: '上杉の二の手', from: { x: 6, z: -10 }, list: [uS(2), uA(12)] }] }],
      reward: '岸の押し合いを支えた' },
    { kind: 'fight', at: PUSH, obj: '勝家の押し出しに続け：槍列を前へ出せ', title: '押し出し', sub: '柴田勝家が中央から押し出す', limit: 90,
      say: [['柴田勝家', '去年の雪辱じゃ！　続け！', 3.2]],
      foes: [{ name: '上杉の岸の殿', from: { x: PUSH.x, z: PUSH.z - 12 }, list: [uS(3), uA(14)] }],
      later: [{ t: 40, say: ['見張り', '浅瀬の中から槍が返して来る！'], foes: [{ name: '上杉の岸の殿の二の手', from: { x: PUSH.x + 4, z: PUSH.z - 20 }, list: [uS(2), uA(10)] }] }],
      reward: '勝家の押し出しに続いた' },
    { kind: 'hold', at: FLANK, label: '下流の岸', obj: '回り込む騎馬を払え', r: 18, dur: 45, limit: 80, title: '下流の騎馬', sub: '上杉の騎馬が下流から側面へ',
      say: [['見張り', '下流から騎馬が渡る！　側面じゃ！', 3.2], ['前田利家', '騎馬を払え。川の向こうに毘の旗が大きく見えるぞ', 3.2]],
      waves: [
        { t: 6, say: ['組頭', '騎馬が来る！　槍を揃えよ！'], foes: [{ name: '上杉の騎馬', from: { x: 64, z: 30 }, list: [uS(4), uA(10)] }] },
        { t: 28, say: ['見張り', 'もう一手、下流を渡る！'], foes: [{ name: '上杉の騎馬の二の手', from: { x: 70, z: 44 }, list: [uS(2), uA(8)] }] }],
      reward: '回り込む騎馬を払った' },
    { kind: 'rest', dur: 8, heal: 0.35, say: [['組頭', '息を整えよ。次は謙信の第二波じゃ', 3]] },
    { kind: 'hold', at: BANK, label: '岸', obj: '第二波を岸で受けよ：直江景綱・斎藤朝信の隊', r: 16, dur: 60, limit: 90, title: '第二波', sub: '謙信の本隊が動き、槍の主力が川へ入る',
      say: [['長尾謙信の使番', '軍配は下りた。直江・斎藤、渡れ！', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '第二波が川へ入る！'], foes: [{ name: '直江景綱の第二波', from: { x: 0, z: -20 }, list: [uS(3), uA(14)] }] },
        { t: 34, say: ['組頭', '斎藤朝信の手も来る！　岸を離れるな！'], foes: [{ name: '斎藤朝信の第二波', from: { x: 6, z: -22 }, list: [uS(3), uA(12)] }] }],
      reward: '第二波を岸で受けた' },
    { kind: 'fight', at: FORD, obj: '川を押し返せ：槍列を川へ進め、渡河を断つ', title: '押し返し', sub: '上杉が北岸へ退き始める', limit: 90,
      say: [['前田利家', '川まで押せ。追うのは川までじゃ', 3.2]],
      foes: [{ name: '上杉の殿', from: { x: FORD.x, z: FORD.z - 12 }, list: [uS(3), uA(12)] }],
      later: [{ t: 40, say: ['見張り', '七尾から来た兵も引く！'], foes: [{ name: '上杉の後詰', from: { x: 6, z: -16 }, list: [uS(1), uA(8)] }] }],
      reward: '川を押し返した' },
    { kind: 'hold', at: { x: FORD.x, z: FORD.z + 34 }, label: '川岸', obj: '川岸の持ち場を守り、毘の旗の退きを見届けよ', r: 18, dur: 40, limit: 70, title: '毘の旗の退き', sub: '謙信は北岸で軍を収める',
      say: [['長尾謙信の使番', '上洛は成らず。北岸へ退け', 3.2]],
      waves: [{ t: 8, say: ['見張り', '毘の旗が北へ遠ざかる'], foes: [{ name: '上杉の殿の足軽', from: { x: FORD.x, z: FORD.z - 40 }, list: [uS(1), uA(8)] }] }],
      reward: '毘の旗の退きを見届けた' },
  ],
  win: {
    banner: '手取川', sub: '謙信は北岸へ退いた。織田は今度は岸で止めた', award: '手取川の岸で上杉を止めた',
    say: [['前田利家', '謙信の去就は分からぬ。だが、今度はこの岸を渡らせなんだ', 3.4],
      ['柴田勝家', '去年の恥は雪いだ。毘の旗が、遠くなる', 3.2]],
  },
});
// K780 の終の逆寄せ（取って返す新手）は、上杉の来る北（−z）の四十m 先から立てる（if01 と同じ手）
if05_kenshin.k780WavePlace = (rt, p) => ({ x: p.x + 6, z: p.z - 40 });
// 織田編の手取川の地面・増水の川・浅瀬・刈田・道をそのまま使う（getter も写すため descriptor ごと・u12 と同じ）。春の朝にして雨は降らせない
if05_kenshin.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(TEDO_WORLD));
if05_kenshin.world.time = 'morning';
if05_kenshin.timeslip = TEDO_TIMESLIP;
{ const s0 = if05_kenshin.setup; if05_kenshin.setup = function* (rt) {
  const T = TEDO_FIELD;
  T.water(rt); T.look1(rt);
  yield;
  T.look2(rt);
  yield;
  T.scenery(rt); T.yard(rt);
  yield;
  s0.call(this, rt);
}; }
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if05_kenshin, [['浅瀬', FORD], ['南の岸の槍列', LINE]]);
export default if05_kenshin;
