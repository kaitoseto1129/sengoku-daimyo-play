// 長宗我部家編 十四「関ヶ原の戦い（南宮山）」（慶長五年〔1600〕九月十五日・美濃国 南宮山）。軽い型（chosokabe_kit.js）・K647（docs/house_chosokabe.md ②'）
//   既存の関ヶ原（sekigahara・k06・s08）の南宮山の側を、長宗我部の足軽の目で写した軽い型（作り直しではない）。
//   史実：元親の跡を継いだ盛親は西軍に付き、南宮山の東の麓に陣した。前の吉川広家が動かず、盛親は戦わずに戦が終わった。
//   盛親は伊勢路へ退き、土佐へ帰った（『土佐物語』B・docs/fujin/sekigahara.md）。勝ちは、追ってくる東軍を払って伊勢路へ抜ける事
// 11/25 K651 Sanae：徳川編 k06 の戦場には写さない＝k06 の地面は関ヶ原の盆地（groundHalf 650＝東西およそ2.6km）だけで、盛親の陣（栗原・南宮山の東の麓）は実の座標で x≈1600 と外。南宮山も遠い山の影だけ（同じ年でも場所が違う）
import { chosoBattle, ICHIRYO, uS, uA, uG, busho } from './chosokabe_kit.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { uB } from './light_battle.js';
import { isTouch } from './touch.js';
import { fujinRealN } from './fujin_layout.js';
import { wideOf, wideCfg } from './field_wide.js';
import { nanguWorld, nanguScene, c10ToNangu } from './nangu_land.js';   // 12/14 南宮山の地形と陣は毛利家編 m15 と共通

// 12/14 同じ戦は同じ型（kaito「同じ戦なのに同じテンプレ使えてない」・docs/same_battle_templates_1214.md）：前はこの戦だけの丘と道を書いた別の南宮山だった。
//   今は毛利家編 m15_nangu と同じ山（nangu_land.js）に置く。段の置き場は前の座標で書き、c10ToNangu で山の東の麓の栗原（178,−36。m15 の布陣の長宗我部の所）へ移す。
//   段・兵・台詞は前のまま。向きは同じ角だけ回す（鏡にはしない）
const toNangu = (v) => Array.isArray(v) ? v.map(toNangu)
  : (v && typeof v === 'object' && typeof v.x === 'number' && typeof v.z === 'number') ? { ...v, ...c10ToNangu(v.x, v.z), ...(typeof v.heading === 'number' ? { heading: v.heading - (Math.atan2(0, -1) - Math.atan2(74, -26)) } : {}) }
  : (v && typeof v === 'object' && !(v instanceof RegExp)) ? Object.fromEntries(Object.entries(v).map(([n, w]) => [n, (typeof w === 'function' || n === 'world') ? w : toNangu(w)]))
  : v;

const W = wideOf('c10_sekigahara');   // K834 共通の倍（field_wide.js）。座標は wideCfg、丘・道・林の組はここで通す

const EAST = { flag: 'asano', armor: 0x24221f };
const SPAWN = { x: 0, z: -40 };
const WAIT = { x: 0, z: -14 };      // 栗原の陣（動けずに待つ所）
const NOROSHI = { x: 20, z: 24 };   // 麓の口（浅野の物見）
const ISE = { x: -40, z: -96 };     // 伊勢路の口
const KIKKAWA = { x: -26, z: 34 };  // K652⑥ 吉川の陣の口（南宮山の前・推）
const KIRI = { x: -12, z: 6 };      // K652⑥ 帰りの霧の中（浅野の物見が道を塞ぐ所）

export const c10_sekigahara = chosoBattle(wideCfg(W, toNangu({
  id: 'c10_sekigahara',
  date: '慶長五年（1600）九月十五日　朝　美濃国 南宮山',
  intro: '盛親様は西軍に付き、南宮山の麓に陣を張った。霧の向こうで鉄砲の音。だが前の吉川が、動かない。',
  history: '慶長五年（1600）九月十五日、長宗我部盛親は西軍に付いて南宮山の東の麓に陣した。前に陣した吉川広家が東軍に通じて動かず、盛親は戦わぬまま西軍が敗れた。盛親は伊勢路から土佐へ退いたが、のちに土佐を取り上げられた（兵の数は諸説ある）。',
  sides: { a: { name: '長宗我部の軍', mon: 'chosokabe', faction: 'chosokabe' }, b: { name: '東軍', mon: 'asano', faction: 'tokugawa' } },
  force: { a: 6600, b: 10000 },
  thick: true, playerTaken: 0.45,   // K652②（11/25）：10分の戦に延ばした＝受けの段に三の手（thickWaves）・長い戦で体が持つよう受ける傷を少し軽く
  foeLook: EAST,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: {
    seed: 1600, time: 'morning', fogFar: 300, mist: 0.6, marchMist: true, overcast: true,
    ...nanguWorld(W),   // 12/14：丘・道・林は nangu_land.js（m15 と同じ山）。栗原から伊勢路の奥（243,−176）まで入るよう地面を広げた
    groundHalf: Math.round(300 * W), moveLim: Math.round(290 * W),
    trees: 440, tufts: 1500,
  },
  setup: (rt) => nanguScene(rt, W),   // 12/14：吉川の陣の柵と幟（m15 と同じ物）
  allies: [
    { name: '長宗我部盛親の旗本', at: { x: SPAWN.x - 8, z: SPAWN.z - 8 }, list: [busho('長宗我部盛親'), uS(4), uA(8)] },
    { name: '吉田重康の手', at: { x: SPAWN.x + 10, z: SPAWN.z - 4 }, list: [busho('吉田重康'), uS(3), uA(8)] },
    { name: '先手の一領具足', at: { x: SPAWN.x + 2, z: SPAWN.z + 8 }, list: [uS(1), ICHIRYO(10), uG(4)] },
  ],
  steps: [
    // K652⑥（その戦の逸話を本人がやる段・11/26 クラウドか）：盛親は前の吉川・毛利へ「なぜ動かぬ」と使いを出し、「いま弁当を使うておる」と返された（宰相殿の空弁当・『関原軍記大成』B）。
    //   本人がその使いになり、霧の中を吉川の陣へ走って返事を受け、帰りに浅野の物見を斬り抜けて陣へ持ち帰る（使いが足軽だったかは推）
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク一統記9（長宗我部の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('動かぬ前の陣', '南宮山の東の麓で待つ盛親の前を、吉川の陣がふさぐ')), dur: 8, heal: 0, say: [
      ['長宗我部盛親', '吉川殿は何をしておる。使いを出せ', 3],
      ['長宗我部盛親', 'お主が走れ。霧の中、吉川の陣へじゃ', 3]] },
    moveS(KIKKAWA, '吉川の陣', '霧の中を吉川の陣へ走り、なぜ動かぬか問う', [['組頭', '霧で道を失うな。三つ引両の旗を目当てに行け', 3]], { r: 8, max: 70 }),
    restS([['吉川の侍', '宰相殿も我らも、いま弁当を使うておる。待たれよ', 3.2], ['吉川の侍', '帰って、そう申せ', 2.6]], 0),
    fightS(KIRI, '帰りの霧の中で、道を塞ぐ浅野の物見を斬り抜ける', '霧の中', '使いの帰りを浅野の物見が塞ぐ', [['東軍の侍', '使いじゃ！　逃がすな！', 3]],
      [foe('霧の中の物見', KIRI.x + 8, KIRI.z + 12, [uS(1), uA(7)])], { max: 90, reward: '使いの返事を陣へ持ち帰った' }),
    restS([['組頭', '吉川の陣から返事じゃ。「いま弁当を使うておる」と……', 3.2],
      ['吉田重康', '弁当じゃと。鉄砲の音が、あれほど鳴っておるのに', 3]], 0),
    { kind: 'move', at: WAIT, label: '栗原の陣', obj: '栗原の陣の前に出て、下知を待つ', r: 10, max: 60,
      say: [['組頭', '前へ出ても、吉川が道を塞いでおる', 3]] },
    { kind: 'fight', at: NOROSHI, obj: '麓の口に寄った東軍の物見を払う', title: '南宮山', sub: '東軍の物見が麓に寄る', max: 120,
      say: [['吉田重康', '浅野の物見じゃ。追い払え！', 3], ['東軍の侍', '長宗我部は動かぬぞ！　押せ！', 3]],
      foes: [{ name: '浅野の物見', from: { x: NOROSHI.x + 6, z: NOROSHI.z + 14 }, list: [uS(2), uA(10)] }],
      later: [{ t: 28, say: ['東軍の侍', '鉄砲、撃ちかけよ！'], foes: [{ name: '浅野の鉄砲', from: { x: NOROSHI.x + 22, z: NOROSHI.z + 10 }, list: [uS(1), uG(5)] }] }],
      reward: '麓の口の物見を払った' },
    { kind: 'rest', dur: 10, heal: 0.25, banner: ['西軍 崩れる', '関ヶ原'], say: [
      ['組頭', '石田の陣が崩れた……戦が、終わってしもうた', 3.2],
      ['長宗我部盛親', '一度も槍を合わせずにか……。伊勢路へ退く！', 3.2]] },
    { kind: 'hold', at: { x: -12, z: -50 }, label: '退き口', obj: '退き口で、追ってくる東軍を受ける', r: 16, dur: 60, title: '退き口', sub: '東軍の追手',
      say: [['吉田重康', '土佐の兵を一人でも多く帰す。ここで止めよ！', 3]],
      waves: [{ t: 0, say: ['東軍の侍', '長宗我部を逃がすな！'], foes: [{ name: '東軍の追手', from: { x: 10, z: -10 }, list: [uS(2), uA(12)] }] },
        { t: 30, say: ['東軍の侍', '横から回れ！'], foes: [{ name: '東軍の追手の二', from: { x: 30, z: -34 }, list: [uS(2), uA(10)] }] }],
      reward: '退き口を守った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'hold', at: { x: NOROSHI.x - 30, z: NOROSHI.z - 10 }, label: '栗原の陣の前', obj: '栗原の陣の前で、浅野の物見の手を追い返す', r: 16, dur: 45,
      say: [['見張り', '浅野の物見が寄る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '浅野の物見の手', from: { x: NOROSHI.x - 18, z: NOROSHI.z - 22 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '浅野の物見の手', from: { x: NOROSHI.x - 44, z: NOROSHI.z + 4 }, list: [uS(2), uA(7)] }] }],
      reward: '栗原の陣の前を守った' },
    { kind: 'move', at: ISE, label: '伊勢路の口', obj: '伊勢路の口まで退く', r: 10, max: 90,
      say: [['組頭', '退け！　伊勢路へ！', 2.6]] },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れの続き・house_steps.js）
    restS([['組頭', '伊勢路に入った。追手はまだ来るぞ', 3]]),
    holdS({ x: -60, z: -110 }, '伊勢路の坂', '坂の上で、池田の追手を受ける', '池田の追手', '東軍の池田勢が追う', [['組頭', '坂の上なら止められる。槍を揃えよ', 3]],
      [wave(0, '池田の侍', '長宗我部を逃がすな！', [foe('池田の追手', -30, -70, [uS(2), uA(12)])]), wave(30, '池田の侍', '鉄砲、撃ちかけよ！', [foe('池田の鉄砲', -80, -70, [uS(2), uA(6), uG(3)])]),
        wave(52, '池田の侍', 'もう一押しじゃ！', [foe('池田の追手の二', -40, -60, [uS(1), uA(8)])])], { reward: '池田の追手を止めた' }),
    fightS({ x: -80, z: -136 }, '道を塞ぐ落ち武者狩りの衆を払う', '落ち武者狩り', '村の衆が道を塞ぐ', [['組頭', '落ち武者狩りじゃ。斬り抜けよ', 3]],
      [foe('落ち武者狩りの衆', -90, -152, [uA(14)]), foe('落ち武者狩りの弓', -66, -156, [uA(8), uB(3)])], { reward: '落ち武者狩りを払った' }),
    fightS({ x: -40, z: -140 }, '多良の谷で、先回りした東軍の鉄砲を払う', '多良の谷', '谷の口に東軍の鉄砲', [['組頭', '谷の口を撃たれておる！　鉄砲を払え！', 3]],
      [foe('多良の東軍の鉄砲', -30, -154, [uS(1), uG(6)]), foe('多良の東軍の槍', -50, -158, [uS(2), uA(10)])], { later: [wave(28, '東軍の侍', '谷を塞げ！', [foe('多良の東軍の手', -20, -130, [uS(2), uA(8)])])], reward: '多良の谷を抜けた' }),
    fightS({ x: -110, z: -120 }, '山道の口で、待ち伏せた東軍の物見を払う', '山道の口', '東軍の物見が待ち伏せる', [['長宗我部盛親', '伊勢を抜けて大坂へ、そして土佐へ帰る', 3]],
      [foe('待ち伏せの物見', -124, -110, [uS(2), uA(10)])], { later: [wave(26, '東軍の侍', '撃て！', [foe('待ち伏せの鉄砲', -100, -96, [uS(1), uG(5)])])], reward: '山道の口を開いた' }),
    holdS({ x: -110, z: -148 }, '伊勢の山道の口', '山道の口を守り、盛親様が抜けるまで殿をする', '殿', '盛親を伊勢へ抜けさせる', [['組頭', '殿が抜けるまでここを渡すな！', 3]],
      [wave(0, '東軍の侍', '長宗我部の首を取れ！', [foe('東軍の最後の追手', -90, -126, [uS(2), uA(12)])]), wave(30, '東軍の侍', '横から回れ！', [foe('東軍の最後の追手の二', -140, -126, [uS(2), uA(10)])])], { reward: '盛親様を伊勢へ抜けさせた' }),
  ],
  win: {
    banner: '伊勢路へ抜けた', sub: '長宗我部の兵が土佐へ帰る', award: '南宮山から盛親を退かせた',
    say: [['長宗我部盛親', '……戦わずに負けた。土佐に、何と言えばよい', 3.2],
      ['組頭', '殿、生きて帰れば、また槍は取れまする', 3],
      ['組頭', '田の者らが待っておる。帰りましょう', 3],
      ['長宗我部盛親', '軍も備えもあった。それでも、一太刀も振るえなんだ', 3.2], /* 12/25 K494：井伊直政を通じた詫び */ ['長宗我部盛親', '井伊殿を頼って、内府へ詫びを入れる。……それしか道は無い', 3.8]],
  },
})));
c10_sekigahara.realCap = isTouch ? 250 : 250 + fujinRealN('c10_sekigahara');   // 12/07 クラウドわ K781：パソコンは布陣の表（fujin_layout.js の南宮山・押さえ・本戦）の分を上限に足す（d01 と同じ）。携帯は250のまま
export default c10_sekigahara;
