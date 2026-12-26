// 今川家編 五戦目「安城城の戦い」（天文十八年〔1549〕十一月・三河国 安城城）。軽い型・K647（docs/house_imagawa.md ⑥）
//   史実：太原雪斎の今川の軍が織田の安城城を囲んで攻め、城主の織田信広（信長の兄）を生け捕った。信広と、織田の下にいた竹千代を取り替えた（『三河物語』B・安城市の解説 C）。
import { uS, uA, uB, uG, busho } from './light_battle.js';
import { gauss } from './bhelp.js';
import { imagawaBattle, IMAGAWA, ODA } from './b_i_common.js';
import { withCastle } from './light_castle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { ANJO_PLAN } from './castles/anjo.js';   // K656 K655 11/28 クラウドさ：碧海台地の端の土の城（三の丸・本丸・二の丸・空堀・柵・櫓・大手門・搦手の木戸）

const SPAWN = { x: -170, z: 90 }, ANJO = { x: 40, z: -10 }, HON = { x: -110, z: 60 }, ATO = { x: -150, z: 80 };
const FACE = (3 * Math.PI) / 4;
// K656 K655（11/28 クラウドさ）：前は霧の野に櫓が一つで、どの戦か分からなかった。安城城は碧海台地の南の端の台地に建ち、まわりは深田と沼（安城市の解説 C）。
//   台地を城の曲輪の下まで広げ、北と東の低い所を畦で区切った深田にする（段の場所・寄せの道・後詰の来る南は田にしない）。
const sm = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const lowK = (x, z) => Math.max(sm((-z - 50) / 30), sm((x - 95) / 30));
const paddy = (x, z) => (lowK(x, z) > 0.6 && Math.abs(x) < 300 && Math.abs(z) < 300 && ((x + 300) % 24) > 1.4 && ((z + 300) % 20) > 1.4 ? 1 : 0);
const W = wideOf('i05_anjo');   // K834 共通の倍（field_wide.js）
const height0 = (x, z) => (1.8 * Math.sin(x * 0.02 + 1) * Math.cos(z * 0.018) + 8 * gauss(x, z, ANJO.x + 6, ANJO.z - 8, 1900)) * (1 - lowK(x, z)) - 1.2 * lowK(x, z);
const height = (x, z) => height0(x / W, z / W);
const paddyW = (x, z) => paddy(x / W, z / W);

export const i05_anjo = withCastle(imagawaBattle(wideCfg(W, {
  id: 'i05_anjo',
  date: '天文十八年（1549）十一月　三河国 安城城',
  intro: '織田の安城城を囲む。城主は信長の兄の信広。生け捕れば、竹千代を取り戻せる。あなたは雪斎様の手の足軽。',
  history: '天文十八年（1549）十一月、太原雪斎の今川の軍は織田の安城城を攻め、城主の織田信広を生け捕った。今川は信広と、織田の下にいた松平竹千代を取り替え、竹千代は駿府へ移った（『三河物語』B・安城市の解説 C）。',
  sides: { a: { name: '雪斎の手', mon: 'imagawa', faction: 'imagawa' }, b: { name: '織田信広の城方', mon: 'oda', faction: 'oda' } },
  force: { a: 7000, b: 1000 }, allyLook: IMAGAWA, foeLook: ODA,
  allyDmg: 0.4, foeDmg: 0.55, friendsSend: 1, minutes: 5,
  // 12/19 クラウドい：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /安城の別手|雪斎の先手/,
    still: (name) => /安城の門の守り/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: FACE },
  world: { seed: 1549, time: 'day', overcast: true, fogFar: 340 },
  allies: [
    { name: '雪斎の先手', at: { x: SPAWN.x + 16, z: SPAWN.z - 12 }, face: FACE, list: [busho('太原雪斎'), uS(3), uA(8)] },
    { name: '今川の本隊', at: HON, face: FACE, list: [uS(2), uA(8)] },
    { name: '後ろの備', at: ATO, face: FACE, list: [uS(2), uA(6)] },
  ],
  hon: HON, foeFlag: 'oda', foeFlags: [{ x: ANJO.x - 8, z: ANJO.z + 6 }, { x: ANJO.x + 8, z: ANJO.z + 6 }],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク桶狭間戦記（今川の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('雪斎の城攻め', '太原雪斎は織田の安城を囲み、城主を生け捕りにかかる')), dur: 9, heal: 0, say: [['太原雪斎', '安城を囲む。信広を生け捕れ。竹千代と取り替える', 3.4], ['組頭', '囲みが切れれば城から逃げられる。帯を見よ', 3.2]] },
    { kind: 'move', at: { x: -50, z: 30 }, label: '安城の堀の手前', obj: '細った帯をたどり、本隊を寄せながら囲みを詰める', r: 16, max: 100,
      say: [['組頭', '囲みが薄い。本隊に寄せと伝えよ', 3.2]] },
    { kind: 'fight', at: { x: 10, z: 0 }, obj: '打って出た城方を押し返す', title: '安城の堀', sub: '織田信広の手', max: 120, limit: 110,
      say: [['織田の侍', '囲みを破れ！　尾張へ戻るのじゃ', 3]],
      foes: [{ name: '安城の城方', from: { x: ANJO.x - 6, z: ANJO.z - 14 }, list: [uS(4), uA(12), uG(3)] }],
      later: [{ t: 30, say: ['組頭', '裏の門からも出た！　逃がすな'], foes: [{ name: '安城の別手', from: { x: ANJO.x - 30, z: ANJO.z + 22 }, list: [uS(2), uA(7), uB(2)] }] }],
      reward: '打って出た安城の城方を押し返した' },
    { kind: 'move', at: { x: ANJO.x - 4, z: ANJO.z + 4 }, label: '安城城', obj: '城の門まで詰め、信広を囲む', r: 14, max: 110,
      say: [['太原雪斎', '門まで詰めよ。信広を討つな。生け捕りじゃ', 3.2]] },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    { kind: 'fight', at: { x: ANJO.x - 6, z: ANJO.z + 8 }, obj: '安城城の門の前で、信広の兵を崩す', title: '安城城の門', sub: '信広の兵が門を固める', max: 120, limit: 120,
      say: [['太原雪斎', '門を破れ。じゃが信広は殺すな。生け捕れ', 3.2]],
      foes: [{ name: '安城の門の守り', from: { x: ANJO.x, z: ANJO.z }, list: [{ type: 'samurai', n: 1, o: { name: '織田の組頭' } }, uS(3), uA(12), uB(4)] }],
      reward: '安城城の門を破った' },
    { kind: 'rest', dur: 8, heal: 0.3, say: [['使番', '織田の後詰が、矢作川の方から来まする！', 3], ['太原雪斎', '囲みの背を守れ。城の中は本隊が見る', 3]] },
    { kind: 'hold', at: { x: -10, z: 50 }, label: '囲みの背', obj: '囲みの背で、信広を助けに来る織田の後詰を受け止める', r: 16, dur: 70, title: '後詰', sub: '織田の後詰が囲みの背へ', 
      say: [['組頭', '囲みが切れれば、信広が逃げる。帯を見よ', 3]],
      waves: [
        { t: 3, foes: [{ name: '織田の後詰', from: { x: -10, z: 100 }, list: [{ type: 'samurai', n: 1, o: { name: '織田の後詰の組頭' } }, uS(3), uA(14)] }] },
        { t: 32, say: ['見張り', '騎馬じゃ！'], foes: [{ name: '織田の騎馬', from: { x: 40, z: 90 }, list: [{ type: 'cavalry', n: 4 }, uS(2), uA(6)] }] }],
      reward: '囲みの背で織田の後詰を受け止めた' },
    { kind: 'fight', at: { x: ANJO.x + 10, z: ANJO.z - 12 }, obj: '本丸の前で、信広の旗本を崩す', title: '本丸', sub: '信広の旗本が最後に固まる', max: 120, limit: 120,
      say: [['太原雪斎', '旗本を崩せば、信広は降る', 3]],
      foes: [{ name: '信広の旗本', from: { x: ANJO.x + 14, z: ANJO.z - 18 }, list: [busho('信広の侍大将', { mustLive: false, invuln: false }), uS(3), uA(10)] }],
      reward: '信広の旗本を崩した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: ANJO.x - 30, z: ANJO.z + 20 }, obj: '堀端の柵で、城から出た織田の鉄砲を崩す', max: 100, limit: 90,
      say: [['組頭', '柵の鉄砲を黙らせよ', 3.2]],
      foes: [{ name: '堀端の鉄砲', from: { x: ANJO.x - 18, z: ANJO.z + 8 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '堀端の柵を崩した' },
    { kind: 'hold', at: { x: ANJO.x - 20, z: ANJO.z + 30 }, label: '囲みの陣で、', obj: '囲みの陣で、夜に忍び寄る織田の乱破を払う', r: 16, dur: 45,
      say: [['見張り', '陣の外に怪しい影！　柵を守れ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '夜の織田の乱破', from: { x: ANJO.x - 8, z: ANJO.z + 18 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '夜の織田の乱破', from: { x: ANJO.x - 34, z: ANJO.z + 44 }, list: [uS(2), uA(7)] }] }],
      reward: '囲みの陣を守った' },
    { kind: 'fight', at: { x: ANJO.x + 20, z: ANJO.z - 20 }, obj: '搦手の木戸で、抜け出そうとする織田の兵を押し戻す', max: 100, limit: 90,
      say: [['組頭', '裏から出るぞ。木戸を塞げ', 3.2]],
      foes: [{ name: '搦手の織田の兵', from: { x: ANJO.x + 32, z: ANJO.z - 32 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '搦手の木戸を塞いだ' },
    { kind: 'hold', at: { x: ANJO.x + 30, z: ANJO.z - 10 }, label: '本丸の下の曲', obj: '本丸の下の曲輪で、信広の救いに来る織田の使いの手勢を受け止める', r: 16, dur: 45,
      say: [['見張り', '信広を救いに来る者がいる！　曲輪を守れ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '信広を救う織田の手勢', from: { x: ANJO.x + 42, z: ANJO.z - 22 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '信広を救う織田の手勢', from: { x: ANJO.x + 16, z: ANJO.z + 4 }, list: [uS(2), uA(7)] }] }],
      reward: '本丸の下の曲輪を守った' },
    // K656 K652⑥ 逸話の段（織田信広は雪斎の軍に生け捕られ、竹千代との取り替えに使われた（『三河物語』B））。本人が斬る。字・札・ボタンは足さない
    { kind: 'fight', at: { x: ANJO.x + 4, z: ANJO.z - 6 }, obj: '城門の前で生け捕りにされる前の織田信広を囲み、旗本を斬り伏せる', title: '城門', sub: '織田信広、城門に立つ', max: 100, limit: 100,
      say: [['織田信広', '弟の信長に、安城は渡さぬ！', 3], ['組頭', '信広を討つな。生け捕りにせよ！', 3]],
      foes: [{ name: '織田信広', from: { x: ANJO.x + 4 + 12, z: ANJO.z - 6 + -14 }, list: [busho('織田信広', { mustLive: false, invuln: false, horse: false }), uS(2), uA(8)] }],
      reward: '織田信広を囲み、旗本を斬り伏せた' },
  ],
  win: { banner: '安城城', sub: '信広を生け捕った', award: '安城城を落とし、竹千代を取り戻す道を開いた', say: [['組頭', '織田信広を生け捕ったぞ。縄をかけよ。討ってはならぬ', 3.2], ['組頭', '松平の本多忠高殿は、この城攻めで討たれた', 3.2], /* 12/25 K494：本多忠高（忠勝の父）の討死 */ ['太原雪斎', 'よし。信広と竹千代を取り替える。竹千代は駿府で学ばせる', 3.4], /* 12/25 K494：笠寺の人質交換 */ ['太原雪斎', '取り替えの場は、尾張の笠寺じゃ', 3]] },
  land: {
    height, paddy: paddyW, muddy: 0.3, groundHalf: Math.round(400 * W), moveLim: Math.round(360 * W),
    paths: [[[-260, 120], [-170, 90], [-50, 30], [40, -10]].map(([x, z]) => [x * W, z * W])],
    treeDensity: (x, z) => (lowK(x / W, z / W) > 0.3 ? 0 : 0.5), clear: (x, z) => [SPAWN, ANJO, HON, ATO].some((p) => Math.hypot(x - p.x * W, z - p.z * W) < 24), trees: 340, tufts: 1700,
  },
})), { plan: ANJO_PLAN, at: { x: ANJO.x * W, z: ANJO.z * W }, lift: 0, team: 1, life: false });
export default i05_anjo;
