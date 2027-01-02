// 今川家編 十五戦目「掛川城の戦い」（永禄十二年〔1569〕・遠江国 掛川城）。軽い型・K647（docs/house_imagawa.md ⑥）
//   史実：駿府を追われた今川氏真は掛川城に籠った。徳川家康が城を囲んだが、城主の朝比奈泰朝はおよそ五か月持ちこたえた。五月、和睦で城を明け渡し、氏真は北条を頼って去った。戦国大名の今川はここで終わる（『三河物語』B・掛川市の解説 C）。
//   籠城の戦。大手で徳川の寄せを受け、打って出て押し返し、城へ戻る。
import { uS, uA, uB, uG, busho } from './light_battle.js';
import { gauss } from './bhelp.js';
import { imagawaBattle, IMAGAWA, TOKU } from './b_i_common.js';
import { withCastle } from './light_castle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { KAKEGAWA_PLAN } from './castles/kakegawa.js';   // K656 K655 11/26 クラウドさ：龍頭山の土の城（本丸・二の丸・堀・柵・櫓・大手門）
import { waboku } from './k1225_waboku.js';

const SPAWN = { x: -60, z: 40 }, KAKE = { x: -85, z: 52 }, GATE = { x: -30, z: 22 }, HON = { x: -100, z: 62 }, ATO = { x: -140, z: 80 };
const FACE = (3 * Math.PI) / 4;
const W = wideOf('i15_kakegawa');   // K834 共通の倍（field_wide.js）。座標は下の wideCfg で全部広げ、land はここで通す
const height0 = (x, z) => 2.4 * Math.sin(x * 0.021 + 1.2) * Math.cos(z * 0.02 + 0.6) + 14 * gauss(x, z, KAKE.x, KAKE.z, 1400) + 8 * gauss(x, z, 50, -30, 900);

const height = (x, z) => height0(x / W, z / W);
export const i15_kakegawa = withCastle(imagawaBattle(wideCfg(W, {
  id: 'i15_kakegawa',
  date: '永禄十二年（1569）　遠江国 掛川城',
  intro: '若殿の氏真様は、掛川城に籠られた。徳川家康が城を囲む。あなたは朝比奈泰朝様の足軽。',
  history: '永禄十二年（1569）、駿府を追われた今川氏真は掛川城に籠った。徳川家康が城を囲んだが、城主の朝比奈泰朝はおよそ五か月持ちこたえた。五月、和睦で城を明け渡し、氏真は北条を頼って去った。戦国大名としての今川家は、ここで終わった（『三河物語』B・掛川市の解説 C）。',
  sides: { a: { name: '掛川城の今川方', mon: 'imagawa', faction: 'imagawa' }, b: { name: '徳川家康の軍', mon: 'tokugawa', faction: 'tokugawa' } },
  force: { a: 3000, b: 8000 }, allyLook: IMAGAWA, foeLook: TOKU,
  allyDmg: 0.4, foeDmg: 0.55, friendsSend: 1, minutes: 5,
  // 12/19 クラウドい：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /徳川の二の手|徳川の先手|徳川の大寄せ|霧に紛れて寄せる徳川/,
    still: (name) => /物見/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: FACE },
  world: { seed: 1569, time: 'day', fogFar: 360 },
  allies: [
    { name: '大手の手', at: { x: GATE.x - 6, z: GATE.z + 6 }, face: FACE, list: [busho('朝比奈泰朝'), uS(3), uA(8)] },
    { name: '氏真様の本丸', at: HON, face: FACE, list: [busho('今川氏真', { horse: false }), uS(2), uA(8)] },
    { name: '後ろの備', at: ATO, face: FACE, list: [uS(2), uA(6)] },
  ],
  fade: [{ i: 16, lower: true }],
  hon: HON, foeFlag: 'tokugawa', foeFlags: [{ x: 50, z: -30 }, { x: 62, z: -22 }],
  thin: [2],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク桶狭間戦記（今川の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('最後の城', '駿府を失った氏真が、掛川の城に籠もる')), dur: 9, heal: 0, say: [['朝比奈泰朝', '若殿はこの城に籠られた。徳川を一歩も入れるな', 3.4], ['組頭', '大手と本丸の帯を切らすな', 3.2]] },
    // 12/03 クラウドせ（K582・act bot --mobile 足軽：大手の押し返しの受けが456→704秒と延び1080秒で負け。上限の無い受けの段に上限100秒。直した後も1045秒＝十三段が八十〜百二十秒ずつ。戦と受けの上限を八十秒に揃えた）
    { kind: 'move', at: GATE, label: '大手', obj: '大手の前に出て、徳川を待つ', r: 16, max: 80,
      say: [['組頭', '向こうの山に、葵の旗が並んでおる', 3.2]] },
    { kind: 'hold', at: GATE, label: '大手', obj: '大手の前で、徳川の寄せを受け止める', r: 16, dur: 55, limit: 70,
      title: '徳川の寄せ', sub: '囲みは厚い。大手へ押し寄せる',
      say: [['朝比奈泰朝', '持ちこたえよ。帯が細うなったら、本丸から寄せさせよ', 3.2]],
      waves: [
        { t: 6, say: ['徳川の侍', '掛川を落とせ！　大手を破れ！'], foes: [{ name: '徳川の先手', from: { x: GATE.x + 40, z: GATE.z - 30 }, list: [uS(3), uA(12), uG(3)] }] },
        { t: 34, say: ['組頭', '堀の脇からも来た！'], foes: [{ name: '徳川の二の手', from: { x: GATE.x + 30, z: GATE.z + 30 }, list: [uS(2), uA(8), uB(2)] }] },
      ], reward: '大手で徳川の寄せを受け止めた' },
    { kind: 'fight', at: { x: 10, z: 0 }, obj: '打って出て、徳川の陣を押し返す', title: '打って出る', sub: '徳川の付け城の手', max: 120, limit: 80,
      say: [['朝比奈泰朝', '今じゃ、打って出よ！　付け城を焼け！', 3]],
      foes: [{ name: '徳川の付け城の手', from: { x: 40, z: -20 }, list: [busho('石川数正', { horse: true }), uS(4), uA(10)] }],
      reward: '打って出て徳川の陣を押し返した' },
    { kind: 'move', at: { x: GATE.x - 10, z: GATE.z + 10 }, label: '大手', obj: '城へ戻り、若殿のもとへ帰る', r: 14, max: 90,
      say: [['朝比奈泰朝', '戻れ。若殿をお守りするのが我らの役目じゃ', 3.2]] },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    { kind: 'rest', dur: 8, heal: 0.3, say: [['使番', '徳川が天王山に付け城を立て、大手へ大寄せの支度！', 3.2], ['朝比奈泰朝', '大手へ。若殿の城じゃ。渡さぬ', 3]] },
    { kind: 'hold', at: GATE, label: '大手', obj: '大手へ戻り、徳川の大寄せを受け止める', r: 16, dur: 55, limit: 70, title: '大寄せ', sub: '徳川の兵が大手へ押し寄せる',
      say: [['組頭', '大手と本丸の帯を太く保て', 3]],
      waves: [
        { t: 3, foes: [{ name: '徳川の大寄せ', from: { x: GATE.x + 40, z: GATE.z - 30 }, list: [{ type: 'samurai', n: 1, o: { name: '徳川の組頭' } }, uS(3), uA(14)] }] },
        { t: 32, say: ['見張り', '鉄砲じゃ！'], foes: [{ name: '徳川の鉄砲', from: { x: GATE.x + 50, z: GATE.z - 10 }, list: [uS(1), uG(5), uA(6)] }] }],
      reward: '大手で徳川の大寄せを受け止めた' },
    // 12/03 クラウド Sanae（K582・act bot --mobile 掛川 足軽 924秒・信長 484秒倒れ一回）：大手の受け三つを70→55秒（上限70）・天王山へ出る前に一息（命を戻す）
    { kind: 'rest', dur: 5, heal: 0.4, say: [['朝比奈泰朝', '息を整えよ。夜に打って出る', 3]] },
    { kind: 'fight', at: { x: 50, z: -30 }, obj: '夜に打って出て、天王山の付け城の手を崩す', title: '天王山', sub: '付け城の柵の前', max: 120, limit: 80,
      say: [['朝比奈泰朝', '付け城を崩せば、寄せは遠のく', 3]],
      foes: [{ name: '天王山の付け城の手', from: { x: 50, z: -40 }, list: [busho('徳川の侍大将', { mustLive: false, invuln: false }), uS(3), uA(12), uB(3)] }],
      reward: '天王山の付け城の手を崩した' },
    // K652② 足した段 二（11/25 Sanae・史実の流れの続き）
    { kind: 'hold', at: GATE, label: '大手', obj: '大手へ戻り、付け城を崩された徳川の押し返しを受け止める', r: 16, dur: 55, limit: 70, title: '押し返し', sub: '徳川の兵が大手へ戻る',
      say: [['朝比奈泰朝', '五月持てば、徳川も和睦を言い出す', 3]],
      waves: [
        { t: 3, foes: [{ name: '徳川の押し返し', from: { x: GATE.x + 40, z: GATE.z - 30 }, list: [{ type: 'samurai', n: 1, o: { name: '徳川の侍' } }, uS(3), uA(12)] }] },
        { t: 32, say: ['見張り', '騎馬じゃ！'], foes: [{ name: '徳川の騎馬', from: { x: GATE.x + 50, z: GATE.z + 10 }, list: [{ type: 'cavalry', n: 4 }, uS(1), uA(6)] }] }],
      reward: '徳川の押し返しを受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'hold', at: { x: GATE.x - 24, z: GATE.z + 20 }, label: '大手の前で、', obj: '大手の前で、徳川の鉄砲の下で持ち場を保つ', r: 16, dur: 45, limit: 80,
      say: [['見張り', '鉄砲が来る！　板の陰へ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '徳川の鉄砲', from: { x: GATE.x - 12, z: GATE.z + 8 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '徳川の鉄砲', from: { x: GATE.x - 38, z: GATE.z + 34 }, list: [uS(2), uA(7)] }] }],
      reward: '鉄砲の下で大手を守った' },
    { kind: 'fight', at: { x: GATE.x + 20, z: GATE.z - 20 }, obj: '搦手の門で、忍び寄る徳川の手を討つ', max: 100, limit: 80,
      say: [['朝比奈泰朝', '裏から来るぞ。門を固めよ', 3.2]],
      foes: [{ name: '搦手の徳川の手', from: { x: GATE.x + 32, z: GATE.z - 32 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '搦手の門を守った' },
    // K656 K652⑥ 逸話の段（徳川は天王山に陣を築いて掛川城を囲んだ（『三河物語』B））。本人が斬る。字・札・ボタンは足さない
    { kind: 'fight', at: { x: GATE.x + 14, z: GATE.z - 10 }, obj: '天王山から夜討ちをかける徳川の酒井忠次を受け止める', title: '掛川城の外', sub: '夜討ち', max: 100, limit: 80,
      say: [['酒井忠次', '掛川の城、夜のうちに揺さぶれ！', 3], ['組頭', '夜討ちじゃ！　門を守れ！', 3]],
      foes: [{ name: '酒井忠次の夜討ち', from: { x: GATE.x + 14 + 12, z: GATE.z - 10 + -14 }, list: [busho('酒井忠次', { mustLive: false, invuln: false, horse: false }), uS(2), uA(8)] }],
      reward: '徳川の夜討ちを城の外で退けた' },
    // K719② 要件書⑥〜⑨：古城を守る→兵糧・負傷者→霧吹井戸の伝説（一度だけ）→和議の使者を迎える
    { kind: 'hold', at: { x: GATE.x - 40, z: GATE.z - 20 }, label: '古城', obj: '掛川古城の方で、回り込む徳川の手を受け止める', r: 16, dur: 45, limit: 80, title: '古城', sub: '掛川の古い城跡',
      say: [['朝比奈泰朝', '古城の土塁を取られれば、城が見下ろされる。固めよ', 3.2]],
      waves: [{ t: 4, foes: [{ name: '古城へ回る徳川の手', from: { x: GATE.x - 62, z: GATE.z - 44 }, list: [uS(2), uA(9)] }] }],
      reward: '古城の土塁を守った' },
    { kind: 'rest', dur: 12, heal: 0.4, say: [['兵', '米櫃の底が見えて参りました。薪も尽きまする', 3.4], ['朝比奈泰朝', '負傷の者は本丸の内へ。……五か月、よう持った', 3.4]] },
    { kind: 'hold', at: GATE, label: '大手', obj: '霧の立つ朝、大手の前で寄せる徳川を受け止める（霧吹井戸の伝説）', r: 16, dur: 40, limit: 80, title: '霧吹井戸', sub: '伝説では、井戸から霧が噴き城を包んだという',
      say: [['見張り', '霧じゃ！　城が霧に隠れておる。霧吹井戸の言い伝えそのままじゃ', 3.4]],
      waves: [{ t: 4, foes: [{ name: '霧に紛れて寄せる徳川', from: { x: GATE.x + 36, z: GATE.z - 28 }, list: [uS(2), uA(10)] }] }],
      reward: '霧の中で大手を守った' },
    { kind: 'move', at: /[?&]k1231mon=0(&|$)/.test(globalThis.location?.search || '') ? { x: GATE.x - 4, z: GATE.z + 4 } : { x: KAKE.x + 11, z: KAKE.z - 3 }, label: '大手', obj: '和議の使者を迎えに、大手の門の内へ出る', r: 14, max: 90,
      say: [['見張り', '徳川の陣から使者じゃ！　白い旗を掲げておる', 3.2]] },
    // K719 最後の段：敵を倒さない。武器を置き、城門が開き、徳川の兵が入り、今川の旗が降りる
    { kind: 'rest', dur: 24, heal: 0.5, say: [['使者', '和議が結ばれた。城を開き、氏真様と残る者の命を保つ', 3.6], ['朝比奈泰朝', '……武器を置け。門を開けよ。今川の家を残すために、戦をやめる', 4], ['徳川の侍', '城へ入る。今川の旗を降ろされよ', 3.4], ['朝比奈泰朝', '一戦目の花倉では、家の主を決めるために戦うた。今は、家を残すために置くのじゃ', 4]] },
  ],
  win: { banner: '掛川城', sub: '城を明け渡し、若殿を守った', award: '掛川城を五か月守り、和睦で若殿を無事に落とした', say: [['朝比奈泰朝', '和睦じゃ。城は明け渡す。若殿は小田原へ。今川の旗は、ここで下ろす', 3.6], /* 12/25 K494：家康の駿河返還の約 */ ['朝比奈泰朝', '徳川殿は申された。武田を追えば、駿河は若殿へお返しすると', 4]] },
  land: {
    height, muddy: 0.2, groundHalf: Math.round(400 * W), moveLim: Math.round(360 * W),
    paths: [[[-200, 110], [-85, 52], [-30, 22], [70, -30]].map(([x, z]) => [x * W, z * W])],
    treeDensity: () => 0.8, clear: (x, z) => [SPAWN, KAKE, GATE, HON, ATO].some((p) => Math.hypot(x - p.x * W, z - p.z * W) < 22), trees: 420, tufts: 1700,
  },
})), { plan: KAKEGAWA_PLAN, at: { x: KAKE.x * W, z: KAKE.z * W }, lift: 0, team: 0, life: false });
// K1325（12/25）：締めの後に逆寄せを出さない・勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(i15_kakegawa, { noEnd: true, card: ['掛川城', '城を明け渡し、若殿を守った'] });
// 12/31 K1756-61 kyou7：自動の遊び手が敵から走って逃げ続け（掛川で門から 500m 超）、段が終わらなかった。命が六割より多い間は歩いて間合いを外し、
//   囲まれていても目の前の一人を突く（松川・郡山・鉢形と同じ口。自動の遊び手の手だけ・遊ぶ人・敵・任務は同じ・?k1756wr=0 で前）
if (!/[?&]k1756wr=0(&|$)/.test(globalThis.location?.search || '')) {
  i15_kakegawa.botWalkRetreat = i15_kakegawa.botMobStrike = (b) => b.player.u.hp > b.player.u.maxHp * 0.6;
}
export default i15_kakegawa;
