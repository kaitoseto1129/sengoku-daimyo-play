// 今川家編 十二戦目「牛久保城の戦い」（永禄四年〔1561〕四月・三河国 牛久保城）。軽い型・K647（docs/house_imagawa.md ⑥）
//   史実：桶狭間の後、松平元康は今川から離れて織田と結び、今川方の牛久保城を攻めた。城は持ちこたえた（『三河物語』B・豊川市の解説 C）。氏真の代の始まり。
//   城を守る戦。門の手と城の本隊の帯を保つ。
import { uS, uA, uB, uG, busho } from './light_battle.js';
import { gauss } from './bhelp.js';
import { withCastle } from './light_castle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { USHIKUBO_PLAN } from './castles/ushikubo.js';   // K656 K655 11/28 クラウドか：豊川の段丘の上の土の城（本丸・二の丸・三の丸・空堀・柵・櫓三・大手門・北の木戸・水の手の木戸・牧野の館）
import { imagawaBattle, IMAGAWA, TOKU } from './b_i_common.js';
import { shirizoki, K1225SZ_OFF } from './k1225_shirizoki.js';

// 12/31 K1756-61 kyou7：GATE（門の前）は倍の後で大手門から 51m 離れていた→22m。橋（HASHI）は前の所。?k1231mon=0 で前
const SPAWN = { x: -60, z: 40 }, USHI = { x: -85, z: 52 }, MON0 = /[?&]k1231mon=0(&|$)/.test(globalThis.location?.search || ''), GATE = MON0 ? { x: -30, z: 22 } : { x: -47, z: 29 }, HASHI = { x: -30, z: 22 }, HON = { x: -100, z: 62 }, ATO = { x: -140, z: 80 };
const FACE = (3 * Math.PI) / 4;
const W = wideOf('i12_ushikubo');   // K834 共通の倍（field_wide.js）。座標は下の wideCfg で全部広げ、land はここで通す
const height0 = (x, z) => 2 * Math.sin(x * 0.02 + 0.4) * Math.cos(z * 0.022) + 10 * gauss(x, z, USHI.x, USHI.z, 1400);

// K656 K655（11/28 クラウドか）：前は霧の野に櫓が一つで、どの戦か分からなかった。城の台に本丸（内郭）・二の丸・三の丸（外郭）の土の城を建て、門の前の段を大手門の外に合わせた。
const height = (x, z) => height0(x / W, z / W);
export const i12_ushikubo = withCastle(imagawaBattle(wideCfg(W, {
  id: 'i12_ushikubo',
  date: '永禄四年（1561）四月　三河国 牛久保城',
  intro: '松平元康が今川を離れ、牛久保城へ攻めて来る。昨日の味方が、今日の敵じゃ。あなたは城を守る足軽。',
  history: '永禄四年（1561）四月、桶狭間の後に岡崎へ戻った松平元康は今川から離れ、今川方の牛久保城を攻めた。城方は持ちこたえたが、三河の国人は次々に今川を離れていった（『三河物語』B・豊川市の解説 C）。',
  sides: { a: { name: '牛久保城の今川方', mon: 'imagawa', faction: 'imagawa' }, b: { name: '松平元康の軍', mon: 'tokugawa', faction: 'tokugawa' } },
  force: { a: 1000, b: 2000 }, allyLook: IMAGAWA, foeLook: TOKU,
  allyDmg: 0.4, foeDmg: 0.55, friendsSend: 1, minutes: 5,
  // 12/19 クラウドい：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /国衆の別手|松平の二の手|松平の先手|松平の別手|松平の寄せ/,
    still: (name) => /松平の殿|松平の物見/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: FACE },
  world: { seed: 1561, time: 'day', fogFar: 360 },
  allies: [
    { name: '門の前の手', at: { x: GATE.x - 6, z: GATE.z + 6 }, face: FACE, list: [busho('牧野成定'), uS(3), uA(8)] },
    { name: '城の本隊', at: HON, face: FACE, list: [uS(2), uA(8)] },
    { name: '後ろの備', at: ATO, face: FACE, list: [uS(2), uA(6)] },
  ],
  hon: HON, foeFlag: 'tokugawa', foeFlags: [{ x: 60, z: -30 }, { x: 70, z: -20 }],
  thin: [2],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク桶狭間戦記（今川の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('離れてゆく三河', '岡崎に戻った元康が、今川の牛久保城へ迫る')), dur: 9, heal: 0, say: [['牧野成定', '元康が攻めて来る。駿府の若殿は遠い。我らで守る', 3.4], ['組頭', '門の手と城の帯を切らすな', 3.2]] },
    { kind: 'move', at: GATE, label: '門の前', obj: '門の前に出て、松平を待つ', r: MON0 ? 16 : 8, max: 80,
      say: [['組頭', '葵の旗じゃ。昨日まで同じ陣におった者らよ', 3.2], ['足軽', 'あの旗は、寺部でも大高でも共に掲げた旗……あの顔ぶれは、味方じゃった', 3.6]] },
    { kind: 'hold', at: GATE, label: '門の前', obj: '門の前で、松平の寄せを受け止める', r: 16, dur: 55, limit: 100,
      title: '松平の寄せ', sub: '三河の兵が門へ押し寄せる',
      say: [['牧野成定', '退くな。帯が細うなったら、城から寄せさせよ', 3.2]],
      waves: [
        { t: 6, say: ['松平の侍', '牛久保を落とせ！'], foes: [{ name: '松平の先手', from: { x: GATE.x + 40, z: GATE.z - 30 }, list: [uS(3), uA(12), uG(2)] }] },
        { t: 34, say: ['組頭', '堀の脇からも来た！'], foes: [{ name: '松平の二の手', from: { x: GATE.x + 30, z: GATE.z + 30 }, list: [uS(2), uA(8), uB(2)] }] },
      ], reward: '門の前で松平の寄せを受け止めた' },
    { kind: 'fight', at: { x: 10, z: 0 }, obj: '打って出て、松平の手を押し返す', title: '打って出る', sub: '松平の旗本', max: 100, limit: 90,
      say: [['牧野成定', '今じゃ、打って出よ！', 3]],
      foes: [{ name: '松平の旗本', from: { x: 40, z: -20 }, list: [busho('酒井忠次', { horse: true }), uS(4), uA(10)] }],
      reward: '打って出て松平の手を押し返した' },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    { kind: 'rest', dur: 8, heal: 0.3, say: [['使番', '松平の本隊が、川を渡って大手へ回りまする！', 3], ['牧野成定', '門へ戻れ。二度目が本当の寄せじゃ', 3]] },
    { kind: 'hold', at: GATE, label: '門の前', obj: '門の前へ戻り、松平の本隊の寄せを受け止める', r: 16, dur: 55, limit: 100, title: '本隊の寄せ', sub: '松平の本隊が門へ',
      say: [['組頭', '城の帯を太く保て。門の手が細れば、押し切られる', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '松平の本隊', from: { x: GATE.x + 40, z: GATE.z - 30 }, list: [{ type: 'samurai', n: 1, o: { name: '松平の組頭' } }, uS(3), uA(14)] }] },
        { t: 32, say: ['見張り', '鉄砲じゃ！'], foes: [{ name: '松平の鉄砲', from: { x: GATE.x + 50, z: GATE.z - 10 }, list: [uS(1), uG(5), uA(6)] }] }],
      reward: '松平の本隊の寄せを受け止めた' },
    { kind: 'fight', at: { x: 40, z: -20 }, obj: '退く松平の殿を追い、城から遠ざける', title: '追い', sub: '松平の殿が退く', max: 100, limit: 90,
      say: [['牧野成定', '追え。じゃが城を空けるな', 3]],
      foes: [{ name: '松平の殿', from: { x: 50, z: -30 }, list: [busho('松平の侍大将', { mustLive: false, invuln: false }), uS(3), uA(12)] }],
      reward: '松平の殿を追い払った' },
    // K652② 足した段 二（11/25 Sanae・史実の流れの続き）
    { kind: 'hold', at: GATE, label: '門の前', obj: '門の前で、松平に付いた国衆の寄せを受け止める', r: 16, dur: 45, limit: 90, title: '国衆', sub: '三河の国衆が松平に付いた',
      say: [['牧野成定', '昨日の味方が、今日は寄せて来る。じゃが門は渡さぬ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '松平に付いた国衆', from: { x: GATE.x + 40, z: GATE.z - 30 }, list: [{ type: 'samurai', n: 1, o: { name: '国衆の侍' } }, uS(3), uA(12)] }] },
        { t: 30, say: ['見張り', '横からも来る！'], foes: [{ name: '国衆の別手', from: { x: GATE.x - 30, z: GATE.z - 30 }, list: [uS(2), uA(8)] }] }],
      reward: '国衆の寄せを受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: HASHI.x - 20, z: HASHI.z + 24 }, obj: '城下の橋で、渡って来る松平の足軽を押し返す', max: 100, limit: 90,
      say: [['組頭', '橋を渡らせるな', 3.2]],
      foes: [{ name: '橋を渡る松平の足軽', from: { x: HASHI.x - 8, z: HASHI.z + 12 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '城下の橋を守った' },
    // 12/03 クラウドせ（K582・act bot --mobile 足軽 583秒で倒れた：「松平の弓」が弓を持たず侍と足軽十二人の刃で寄せ、本人に154。名と任務どおり弓衆に・刃の数を減らした）
    { kind: 'hold', at: GATE, label: '門の前', obj: '門の前で、松平の弓の降らせる矢の間を持ち場に踏み留まる', r: 20, dur: 40, limit: 85,
      say: [['見張り', '矢が降る！　盾を上げよ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '松平の弓', from: { x: GATE.x + 42, z: GATE.z + 2 }, list: [uS(1), uB(6), uA(4)] }] },
        { t: 22, foes: [{ name: '松平の弓', from: { x: GATE.x + 16, z: GATE.z + 28 }, list: [uS(1), uB(5), uA(3)] }] }],
      reward: '矢の下で門を守った' },
    // K656 K652⑥ 逸話の段（牛久保城は持ちこたえ、三河の国人は今川を離れていった（『三河物語』B））。本人が斬る。字・札・ボタンは足さない
    { kind: 'fight', at: { x: GATE.x + 10, z: GATE.z - 6 }, obj: K1225SZ_OFF ? '松平に付いた三河衆の先頭を斬り伏せる' : '松平に付いた三河衆の先頭を退ける', title: '牛久保の城門', sub: '松平の寄せ', max: 100, limit: 100,
      say: [['酒井忠次', '今川の世は終わった。城を明け渡せ！', 3], ['組頭', '門は渡さぬ。牧野殿の城じゃ！', 3]],
      foes: [{ name: '松平の寄せ', from: { x: GATE.x + 10 + 12, z: GATE.z - 6 + -14 }, list: [busho('酒井忠次', { mustLive: !K1225SZ_OFF, invuln: false, horse: false }), uS(2), uA(8)] }],
      reward: '牛久保の城門で松平方の先頭を退けた' },
    // K719② 要件書⑤〜⑩：外郭を失い内郭へ退く→夜襲→今川の援軍を待つ→援軍は来ない→守備線を下げる（城を捨てる支度）
    { kind: 'hold', at: { x: HON.x + 14, z: HON.z - 10 }, label: '内郭', obj: '外郭を失った。内郭へ退き、日の落ちた闇から寄せる松平の夜襲を受け止める', r: 18, dur: 40, limit: 85, title: '夜襲', sub: '松平の手が闇から寄せる',
      say: [['牧野成定', '外郭は持たぬ。内郭まで退け', 3], ['見張り', '闇に紛れて来る！　松明を絶やすな', 3.2]],
      waves: [
        { t: 4, foes: [{ name: '松平の夜討ち', from: { x: HON.x + 44, z: HON.z - 30 }, list: [uS(2), uA(10)] }] },
        { t: 30, say: ['組頭', '裏の水の手からも！'], foes: [{ name: '松平の別手', from: { x: HON.x - 20, z: HON.z + 34 }, list: [uS(1), uA(8)] }] }],
      reward: '夜襲を内郭で退けた' },
    { kind: 'hold', at: { x: HON.x + 14, z: HON.z - 10 }, label: '内郭', obj: '駿府からの今川の援軍を待ち、内郭を持ちこたえる', r: 16, dur: 22, limit: 67, title: '援軍を待つ', sub: '駿府の方を見る',
      say: [['牧野成定', '駿府の若殿の援軍が来るはずじゃ。それまで持て', 3.2], ['見張り', '街道に……まだ誰も見えませぬ', 3]],
      waves: [{ t: 5, foes: [{ name: '松平の物見', from: { x: HON.x + 40, z: HON.z - 26 }, list: [uS(1), uA(6)] }] }],
      reward: '援軍を待って内郭を守った' },
    { kind: 'rest', dur: 12, heal: 0.4, say: [['使番', '駿府から……返事はございませぬ。援軍は、来ませぬ', 3.6], ['牧野成定', '……そうか。城は守れぬ。守りの線を下げる。長持を運び、退く道を開けよ', 3.8], ['足軽', '昨日の味方に押されて、同じ殿の城を捨てるのか……', 3.4]] },
  ],
  win: { banner: '牛久保城', sub: '守りの線を下げた', award: '牛久保城の守りを内郭まで下げ、城を捨てる支度をした', say: [['牧野成定', '援軍は来なんだ。三河はもう、今川の物ではない', 3.4], /* 12/25 K494：清洲同盟 */ ['牧野成定', '元康は尾張の信長と手を結んだという', 3.2]] },
  land: {
    height, muddy: 0.2, groundHalf: Math.round(400 * W), moveLim: Math.round(360 * W),
    paths: [[[-200, 110], [-85, 52], [-30, 22], [70, -30]].map(([x, z]) => [x * W, z * W])],
    treeDensity: () => 0.7, clear: (x, z) => [SPAWN, USHI, GATE, HON, ATO].some((p) => Math.hypot(x - p.x * W, z - p.z * W) < 22), trees: 400, tufts: 1700,
  },
})), { plan: USHIKUBO_PLAN, at: { x: USHI.x * W, z: USHI.z * W }, lift: 0, team: 0, life: false });
// K1325（12/25）：酒井忠次は慶長元年〔1596〕没。この戦では討たれず手傷で退く（?k1225sz=0 で前）
shirizoki(i12_ushikubo, ['酒井忠次', '石川家成', '本多広孝']);   // 脇の手の石川家成（慶長十四年没）・本多広孝（慶長三年没）も同じ
export default i12_ushikubo;
