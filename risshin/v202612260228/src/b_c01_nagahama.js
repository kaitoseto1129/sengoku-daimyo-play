// 長宗我部家編 一「長浜の戦い」（永禄三年〔1560〕五月・土佐国 長浜・戸の本）。軽い型（chosokabe_kit.js）・K647（docs/house_chosokabe.md ②'）
//   史実：本山茂辰の長浜城を長宗我部国親が攻め、戸の本で本山勢と戦った。二十二歳の元親の初陣。槍の突き方を家臣に問い、
//   「目を突け」と聞いて自ら駆け入ったと伝わる（『土佐物語』B・『元親記』B・高知市の解説 C）。兵の数は諸説（長宗我部約千・本山約二千の説・推）。
//   この戦は呼び集めを使わない（一領具足の姿を見せるだけ）。本物の兵は味方・敵を合わせて百八十人ほどまで
import { chosoBattle, ICHIRYO, uS, uA, uB, busho } from './chosokabe_kit.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { uG } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { deepDef } from './house_deep_rt.js';
import { palisade, yagura, nobori, kabukimon, hut, tateNarabi } from './props.js';
import { tateYagura } from './fort_kit_1215.js';   // 12/15 本の頁（楯櫓）
   // 12/15 長浜城の門と曲輪（下の nagahamaJo）   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

const W = wideOf('c01_nagahama');   // K834 共通の倍（field_wide.js）。座標は wideCfg で全部広げ、丘・道・田・林はここで通す
const MOTO = { flag: 'maru', armor: 0x34302a };
const SPAWN = { x: 0, z: -40 };
const TONO = { x: -4, z: 22 };       // 戸の本の野
const SIDE = { x: 6, z: 44 };        // 元親の横
const GATE = { x: 0, z: 96 };        // 長浜城の門前

// 12/15 kaito「全部の戦、砦とかもちゃんとなってるかな」：終わりの任務は「長浜城の門前の本山勢を崩す」なのに、門も城も無い丘だった。
//   門前（GATE）の奥に冠木門と左右の柵・櫓、丘の上（GATE の四十m 奥の丘）に本丸の柵の輪・櫓・館・本山の旗。当たりは付けない（門前の斬り合いの道を塞がない）。
//   長浜城は本山氏の城で、浦戸湾の西の丘の上の土の城（高知市長浜。城跡は宅地と山林）。縄張りは推定（docs/forts_1215.md）
function nagahamaJo(rt) {
  const WO = rt.world, gx = GATE.x * W, gz = GATE.z * W + 8, hx = GATE.x * W, hz = (GATE.z + 40) * W;
  try {
    rt.scene.add(kabukimon(WO, gx, gz, 2.7, 0, { doors: false }));   // 門の幅は九尺（本の頁・fort_kit_1215.js MON_W）
    for (const sx of [-1, 1]) rt.scene.add(tateYagura(WO, gx + sx * 5, gz + 3.5, Math.PI));   // 門の脇の楯櫓（楯は寄せ手の側＝南）
    for (const [x0, x1] of [[-9, -21], [21, 9]]) rt.scene.add(tateNarabi(WO, gx + x0, gz - 28, gx + x1, gz - 28));   // 寄せ手の置楯（線の左手が表＝城の側）
    for (const sx of [-1, 1]) {
      rt.scene.add(palisade(WO, [gx + sx * 1.6, gz, gx + sx * 34, gz], { h: 2.4 }), palisade(WO, [gx + sx * 34, gz, gx + sx * 40, gz + 24], { h: 2.4 }));
      rt.scene.add(yagura(WO, gx + sx * 12, gz + 5), nobori(WO, gx + sx * 7, gz + 3, 'maru', 5.5));
    }
    const R = 22, N = 14;
    for (let i = 0; i < N; i++) { if (i === 0) continue; const a0 = (i / N) * Math.PI * 2 + Math.PI, a1 = ((i + 1) / N) * Math.PI * 2 + Math.PI;
      rt.scene.add(palisade(WO, [hx + Math.sin(a0) * R, hz + Math.cos(a0) * R, hx + Math.sin(a1) * R, hz + Math.cos(a1) * R], { h: 2.4 })); }
    rt.scene.add(yagura(WO, hx + 10, hz - 8), yagura(WO, hx - 12, hz + 6), hut(WO, hx - 2, hz + 4, 12, 7, 0, { minka: false }), nobori(WO, hx + 4, hz - 10, 'maru', 7));
  } catch (e) { /* 小道具が無くても戦は続ける */ }
}
export const c01_nagahama = chosoBattle(wideCfg(W, {
  setup: nagahamaJo,
  id: 'c01_nagahama',
  date: '永禄三年（1560）五月　朝　土佐国 長浜',
  intro: '国親様が本山の長浜城を攻める。若殿の元親様は、これが初陣。戸の本の野に、本山の兵が出てきた。',
  history: '永禄三年（1560）五月、長宗我部国親は本山茂辰の長浜城を攻め、戸の本で本山勢と戦った。二十二歳の元親はこれが初陣で、家臣に槍の突き方を問い、自ら駆け入って武功を挙げたと伝わる。この年に国親が没し、元親が家を継いだ（兵の数は諸説ある）。',
  sides: { a: { name: '長宗我部の軍', mon: 'chosokabe', faction: 'chosokabe' }, b: { name: '本山の軍', mon: 'maru', faction: 'miyoshi' } },
  force: { a: 1000, b: 2000 },
  stepLimit: 80,   // 12/04 kaito2 毎時（K582・1.11）：act bot --mobile 描かず 1027秒＝十五分越え（上限の無い fight が百秒超え）→上限の無い fight・hold は八十秒で次へ（寄せの数は同じ）
  foeLook: MOTO,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: {
    seed: 1560, time: 'morning', fogFar: 420,
    hills: [[-150, 60, 70, 14], [150, 80, 70, 16], [GATE.x, GATE.z + 40, 40, 10], [-140, -140, 80, 20], [140, -150, 80, 18]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[0, -140], [0, -40], [-4, 22], [0, 96], [0, 160]].map(([x, z]) => [x * W, z * W]), w: 3 }],
    paddy: (x, z) => { x /= W; z /= W; return (z < -10 && z > -120 && Math.abs(x) > 8 && Math.abs(x) < 110 && (Math.abs(x) % 22) > 1.4 && (Math.abs(z) % 20) > 1.4 ? 1 : 0); },
    groves: [{ x: -150, z: 60, r: 30, n: 26 }, { x: 150, z: 80, r: 30, n: 26 }].map((g) => ({ ...g, r: g.r * W })),
    groundHalf: Math.round(260 * W), moveLim: Math.round(240 * W),
    trees: 360, tufts: 1800,
  },
  allies: [
    { name: '長宗我部国親の旗本', at: { x: SPAWN.x - 10, z: SPAWN.z - 10 }, fixed: true, list: [busho('長宗我部国親'), uS(4), uA(6)] },
    { name: '長宗我部元親の手', at: { x: SPAWN.x + 8, z: SPAWN.z - 2 }, list: [busho('長宗我部元親'), uS(3), uA(8)] },
    { name: '先手の一領具足', at: { x: SPAWN.x + 2, z: SPAWN.z + 8 }, list: [uS(1), ICHIRYO(10)] },
  ],
  // K720 三回目（要件書 ⑧）：元親の合流のあと、林の陰から別働隊が本山勢の側面へ（第4段）
  flanks: [{ during: 4, at: { x: -44, z: 52 }, to: { x: SIDE.x + 16, z: SIDE.z + 30 }, n: 8, name: '側面へ回る一領具足', delay: 3, say: ['長宗我部国親', '林の陰から回れ！　本山の側面を突け！'] }],
  steps: [
    // K355（12/05 iMac）：漫画の場面は見出しで出す。センゴク一統記9（姫若子の初陣）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('姫若子の初陣', '槍の突き方も知らぬ若君の元親が、長浜の戦に出る')), dur: 12, heal: 0, say: [
      ['長宗我部元親', '秦泉寺、槍はどう突くのじゃ', 3],
      ['秦泉寺豊後', '敵の目を突きなされ。大将は先を駆けず、後ろにおるものでござる', 3.6],
      ['組頭', '若殿の初陣じゃ。わしらが前で槍を揃えるぞ', 3]] },
    // K720 三回目（要件書 ①②）：若宮八幡宮の前で支度を終え、長浜城の方へ進む
    moveS({ x: -2, z: -4 }, '長浜城の方へ', '若宮八幡宮の前から、長浜城の方へ進む', [['長宗我部国親', '八幡宮に祈った。長浜城へ向かうぞ', 3]]),
    { kind: 'fight', at: TONO, obj: '戸の本の野で、本山の物見と先手を払う', title: '戸の本', sub: '本山の先手が野に出る',
      say: [['長宗我部元親', '者ども、続け！', 2.6], ['本山の侍', '姫若子の初陣か！　討ち取れ！', 3]],
      foes: [{ name: '本山の先手', from: { x: TONO.x + 6, z: TONO.z + 14 }, list: [uS(2), uA(12)] }],
      later: [{ t: 26, say: ['本山の侍', '弓、放て！'], foes: [{ name: '本山の弓', from: { x: TONO.x - 18, z: TONO.z + 18 }, list: [uS(1), uB(6)] }] }],
      max: 120, reward: '戸の本で本山の先手を破った' },
    // K720 三回目（要件書 ④⑤）：本山の大軍が現れ、長宗我部方が押される
    { kind: 'hold', at: TONO, label: '戸の本の野', obj: '野に現れた本山の大軍に押されながら、持ちこたえる', r: 16, dur: 40, title: '本山の大軍', sub: '野の向こうから本山の大軍が現れる',
      say: [['見張り', '本山の大軍じゃ！　二千はおるぞ！', 3], ['足軽', '押される……退くな、踏みとどまれ！', 3]],
      waves: [{ t: 0, say: ['本山の侍', '長宗我部を野に押し込め！', 3], foes: [{ name: '本山の大軍', from: { x: TONO.x + 8, z: TONO.z + 34 }, list: [uS(2), uA(14)] }] }],
      reward: '本山の大軍を受けとめた' },
    { kind: 'hold', at: SIDE, label: '元親の横', obj: '槍を持って自分より前へ走った元親に合流し、横を守る', r: 16, dur: 60, title: '若殿の槍', sub: '本山の二の手が寄せる',
      say: [['組頭', '若殿が駆け入った！　横を空けるな！', 3]],
      waves: [{ t: 0, say: ['本山の侍', '若殿を囲め！'], foes: [{ name: '本山の二の手', from: { x: SIDE.x + 16, z: SIDE.z + 30 }, list: [uS(2), uA(12)] }] },
        { t: 30, say: ['本山の侍', 'まだじゃ、押し包め！'], foes: [{ name: '本山の三の手', from: { x: SIDE.x - 16, z: SIDE.z + 34 }, list: [uS(2), uA(10)] }] }],
      reward: '元親の横を守った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: TONO.x - 30, z: TONO.z + 14 }, obj: '崩れ始めた本山勢を、戸の本の方まで押し返す', max: 100, limit: 90,
      say: [['長宗我部国親', '逃げる者を追え。長浜の門へ入れるな', 3.2]],
      foes: [{ name: '本山の足軽', from: { x: TONO.x - 18, z: TONO.z + 2 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '野の外れの足軽を追い散らした' },
    { kind: 'hold', at: { x: TONO.x + 20, z: TONO.z + 26 }, label: '長浜の浜道で', obj: '長浜の浜道で、本山の加勢の舟から上がる兵を受け止める', r: 16, dur: 45,
      say: [['見張り', '浜に舟が着く！　上がらせるな', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '舟から上がる本山の兵', from: { x: TONO.x + 32, z: TONO.z + 14 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '舟から上がる本山の兵', from: { x: TONO.x + 6, z: TONO.z + 40 }, list: [uS(2), uA(7)] }] }],
      reward: '浜道を守った' },
    { kind: 'fight', at: { x: TONO.x + 40, z: TONO.z - 10 }, obj: '長浜城の曲輪の下で、鉄砲を構える本山の兵を討つ', max: 100, limit: 90,
      say: [['長宗我部国親', '曲輪の下へ付け。撃たせるな', 3.2]],
      foes: [{ name: '曲輪の鉄砲', from: { x: TONO.x + 52, z: TONO.z - 22 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '曲輪の下を押さえた' },
    { kind: 'fight', at: GATE, obj: '長浜城の門前の本山勢を崩す', title: '長浜城', sub: '門の前で本山勢が踏みとどまる', max: 140,
      say: [['長宗我部国親', '城へ押せ！　本山を土佐から追え！', 3]],
      foes: [{ name: '本山の城兵', from: { x: GATE.x, z: GATE.z + 10 }, list: [{ type: 'samurai', n: 1, o: { name: '本山の侍大将', horse: true } }, uS(3), uA(12)] }],
      later: [{ t: 30, say: ['本山の侍', '門を守れ！'], foes: [{ name: '本山の門の兵', from: { x: GATE.x + 14, z: GATE.z + 16 }, list: [uS(2), uA(8)] }] }],
      reward: '長浜城の門前を崩した' },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れの続き・house_steps.js）
    restS([['組頭', '門は破った。本山茂辰は浦戸へ退くぞ', 3]]),
    fightS({ x: 30, z: 70 }, '浦戸へ退く本山の殿を追い崩す', '浦戸への道', '本山の殿が道を塞ぐ', [['長宗我部元親', '追え！　浦戸へ入れるな！', 3]],
      [foe('本山の殿', 44, 86, [uS(2), uA(12)])], { later: [wave(28, '本山の侍', '弓、道の脇から射よ！', [foe('本山の弓', 60, 70, [uS(1), uB(6)])])], reward: '本山の殿を崩した' }),
    holdS({ x: 36, z: 52 }, '道の辻', '辻を守り、浦戸から返してきた本山の手を受ける', '本山の返し', '浦戸から本山が返す', [['組頭', '本山が返してきた！　辻を空けるな！', 3]],
      [wave(0, '本山の侍', '姫若子に土佐を渡すな！', [foe('本山の返しの手', 60, 82, [uS(2), uA(12)])]), wave(30, '本山の侍', '横から回れ！', [foe('本山の横の手', 10, 84, [uS(2), uA(10)])])], { reward: '本山の返しを止めた' }),
    fightS({ x: -34, z: 64 }, '潮江の砦に残った本山の兵を払う', '潮江', '本山の捨てた砦に兵が残る', [['長宗我部国親', '潮江の砦も取れ。浦戸を裸にする', 3.2]],
      [foe('潮江の残り兵', -44, 78, [uS(2), uA(10), uG(2)])], { later: [wave(26, '本山の侍', '砦を渡すな！', [foe('潮江の砦の兵', -24, 90, [uS(2), uA(8)])])], reward: '潮江の砦を取った' }),
    holdS({ x: -10, z: 70 }, '長浜城の前', '取った長浜城の前を守り、本山の取り返しを受ける', '取り返し', '本山が城を取り返しに来る', [['組頭', '日が傾いた。取り返しに来るぞ', 3]],
      [wave(0, '本山の侍', '城を取り返せ！', [foe('本山の取り返しの手', -10, 108, [uS(2), uA(12)])]), wave(28, '本山の侍', '西からも寄せよ！', [foe('本山の西の手', -46, 96, [uS(2), uA(10)])]),
        wave(52, '本山の侍', 'まだじゃ、押せ！', [foe('本山の最後の手', 30, 104, [uS(1), uA(10)])])], { reward: '長浜城を守り通した' }),
  ],
  win: {
    banner: '長浜の勝ち', sub: '本山の兵が城を捨てて退く', award: '長浜で元親の初陣に付いた',
    say: [['組頭', '本山の兵が退いていく。長浜の城は取ったぞ', 3.2],
      ['足軽', '姫若子と呼んだ者はおらぬ。あの槍を、見たか……', 3],
      ['組頭', '姫若子ではない。今日からは鬼若子じゃ', 3], /* 12/25 K494：姫若子から鬼若子へ */ ['秦泉寺豊後', '若殿、大将は後ろにと申したはずでござる', 3],
      ['長宗我部元親', 'ははは。槍は、目を突けばよいのじゃな', 3]],
  },
}));
export default c01_nagahama;
deepDef('c01_nagahama', c01_nagahama);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_chosokabe.js（布陣の表）
