// 毛利家編 九戦目「上月城の戦い」（天正六年〔1578〕六〜七月・播磨国 上月城）。軽い型（light_battle.js）・H3（docs/house_mori.md ②④）
//   史実：羽柴秀吉は尼子勝久・山中鹿介を上月城に入れて毛利に当たらせた。毛利は吉川元春・小早川隆景が大軍（約三万・通説）で上月城を囲み、
//   羽柴の援軍は三木城の別所に阻まれて動けず、城は落ち、勝久は自害、鹿介は捕らわれた（『陰徳太平記』B・佐用町の解説C。兵数は推）。
//   調略の糸：城内の一備へ密書を届け切ると、その備は旗の縁が赤→藍に変わり毛利に付く（城内の者を降らせる）。届けぬ時は敵のまま。城内の寝返りは推（B・諸説）。
//   山の城は武田編の山城型の丘の重ね（hills）を写した。字・札・ボタンは足さない
import { lightBattle, uS, uA, uB, busho } from './light_battle.js';
import { nobori, palisade } from './props.js';
import { withCastle } from './light_castle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { KOZUKI_PLAN } from './castles/kozuki.js';   // K655 11/26 クラウドか：城が場に無く当てられなかった→荒神山の上月城を置く
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

const W = wideOf('m09_kozuki');   // K834 共通の倍（field_wide.js）。座標は wideCfg で広げ、地形・城・scene・update はここで通す

const MORI = { flag: 'mori', armor: 0x2a2622 };
const AMAGO = { flag: 'kyogoku', armor: 0x3a3a34 };   // 尼子勝久の旗は尼子の紋（折敷畑と同じ平四つ目結の染め）
const SPAWN = { x: 80, z: -84 };           // 毛利の本陣（城の東北の山）
const KAKOMI = { x: 34, z: -30 };          // 城を囲む線
const TURN = /[?&]k1231mon=0(&|$)/.test(globalThis.location?.search || '') ? { x: -20, z: 22 } : { x: -47, z: 76 };   // 12/31 K1756-61 kyou7：城の 74m 外に居た「城内の一備」を二の丸の内へ。?k1231mon=0 で前
                                                      // 城の下の曲輪の備（寝返らせる）
const KUGURI = { x: -34, z: 52 };          // 城の大手の曲輪
const HONMARU = { x: -50, z: 96 };         // 山の本丸（勝久・鹿介）
const TAKAKURA = { x: 100, z: 10 };        // 高倉山の方（羽柴の後詰の物見が来る・K652②）
const SANDO = { x: 66, z: -6 };            // 播磨からの山道（羽柴の救援の通る道・K716 柵で封鎖）
const DEMARU = { x: 30, z: 6 };            // 城の東の出丸（K652②）

function scene(rt) {
  const WO = rt.world;
  try { rt.scene.add(palisade(WO, [(SANDO.x - 14) * W, (SANDO.z + 6) * W, (SANDO.x + 14) * W, (SANDO.z - 2) * W], { solid: false, h: 2.2 })); } catch (e) { /* 柵が無くても戦は続ける */ }
  try { for (const [dx, dz] of [[-6, 4], [8, 8], [16, 14]]) rt.scene.add(nobori(WO, (HONMARU.x + dx) * W, (HONMARU.z + dz) * W, 'kyogoku', 5.5)); } catch (e) { /* 小道具が無くても戦は続ける */ }
}

export const m09_kozuki = withCastle(lightBattle(wideCfg(W, {
  id: 'm09_kozuki',
  date: '天正六年（1578）六月　昼　播磨国 上月城',
  intro: '羽柴秀吉は尼子勝久と山中鹿介を上月城に入れた。毛利の大軍が城を囲む。元就の世から続く手で、城内の一備へ密書を送る。',
  history: '天正六年（1578）、尼子の再興をめざす尼子勝久・山中鹿介は、羽柴秀吉の後ろ盾で播磨の上月城に入った。毛利輝元の命を受け、吉川元春・小早川隆景が三万ほどの大軍で城を囲んだ。羽柴の援軍は三木城の別所に阻まれて動けない。毛利方は城内の者へ密書を送って内から崩し、城は落ちた。勝久は自害し、鹿介は捕らわれたのち護送の途中で討たれた（『陰徳太平記』・佐用町の解説。兵数は推）。',
  sides: { a: { name: '毛利の軍', mon: 'mori', faction: 'mori' }, b: { name: '尼子勝久の軍', mon: 'kyogoku', faction: 'amago' } },
  force: { a: 30000, b: 1000 },
  allyLook: MORI, foeLook: AMAGO,
  thick: true,
  allyDmg: 0.3,
  foeDmg: 0.75,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI * 0.8 },
  world: {
    seed: 1578, time: 'day', fogFar: 360,
    hills: [[-50, 96, 46, 30], [-34, 56, 34, 16], [90, -90, 56, 18], [30, -40, 30, 8], [-130, 30, 48, 14], [120, 40, 50, 10]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[80, -84], [34, -30], [-20, 22], [-34, 52], [-50, 96]].map(([x, z]) => [x * W, z * W]), w: 2.8 }],
    groves: [{ x: -90, z: 40, r: 30, n: 28 }, { x: 110, z: 20, r: 32, n: 30 }, { x: 0, z: 100, r: 30, n: 24 }].map((g) => ({ ...g, r: g.r * W })),
    ...(W > 1 ? { groundHalf: Math.round(240 * W), moveLim: Math.round(220 * W) } : {}),
    trees: 460, tufts: 1700,
  },
  // 11/27 K716/K719：限りの無い fight・hold の段が bot で二三百秒かかり戦の時間切れで終わった。限りの無い段は九十秒で次へ
  stepLimit: 90,
  allies: [
    { name: '吉川元春の旗本', at: { x: SPAWN.x + 8, z: SPAWN.z + 2 }, fixed: true, list: [busho('吉川元春'), uS(5), uA(8)] },
    { name: '小早川隆景の手', at: { x: SPAWN.x - 12, z: SPAWN.z + 8 }, list: [busho('小早川隆景'), uS(3), uA(12)] },
    { name: '弓衆', at: { x: SPAWN.x + 14, z: SPAWN.z + 12 }, list: [uS(1), uB(8)] },
  ],
  // 調略の糸：城の下の曲輪に籠る一備（約二百を二十人で）
  turncoats: [{ key: 'johnai', name: '城内の一備', at: TURN, face: Math.PI * 0.2, list: [uS(2), uA(13), uB(4), { type: 'ashigaru', n: 1, o: { standard: 'kyogoku', flag: null, weapon: 'none', dmg: 0 } }] }],
  setup: scene,
  // K716 見せ場：遠くの山に羽柴の旗が見える（段1から）。だが援軍はこちらへ来ず、羽柴の囲みの外の受けが済むと旗は一本ずつ退いて消える（段4）
  update(rt) {
    const F = rt.flags, i = F.dp?.i ?? -1, WO = rt.world;
    if (i >= 1 && !F.m09Far) {
      F.m09Far = [];
      for (const [x, z] of [[170, 60], [180, 50], [190, 62], [200, 48], [210, 58]]) try { const n = nobori(WO, x * W, z * W, 'oda', 7); rt.scene.add(n); F.m09Far.push(n); } catch (e) { /* 旗が無くても戦は続ける */ }
    }
    if (i >= 4 && F.m09Far && !F.m09Gone) {
      F.m09Gone = true;
      F.m09Far.forEach((n, k) => rt.after(1 + k * 2.2, () => { try { rt.scene.remove(n); } catch (e) { /* 同上 */ } }));
    }
  },
  steps: [
    // K355（12/05 iMac）：漫画の場面は見出しで出す。センゴク天正記9（上月城）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('城を囲む三万', '吉川の黒い具足が城山を囲み、大筒の煙が山を覆う')), dur: 14, heal: 0, say: [
      ['吉川元春', '上月の城は小さい。だが尼子の再興の火は、ここで消す', 3.4],
      ['小早川隆景', '力で攻めれば城方も死ぬ。城の中に、兵糧に困る者がおる。文で内から崩す', 3.6],
      ['吉川元春', 'お主、囲みを抜けて、その者へ書状を届けよ', 3.2],
      ['組頭', '遠くの山に羽柴の旗が見える。だが、こちらへは来ぬ。退いて行くぞ。援軍は来ぬ', 3.8]] },
    { kind: 'move', at: KAKOMI, label: '囲みの線', obj: '城を囲む線まで進む', r: 12, max: 120,
      say: [['組頭', '城の櫓から矢が来る。木の陰から出るな', 3]] },
    // K652②（11/25 Sanae・10分）：羽柴秀吉は高倉山に陣を敷いて上月を救おうとしたが、毛利の囲みを破れなかった（『陰徳太平記』B・『信長公記』A）
    // K716 要件書③：山道を封鎖（羽柴の救援の通る道へ柵を結う）
    { kind: 'move', at: SANDO, label: '山道の口', obj: '羽柴の救援の通る山道を、柵で封鎖する', r: 12, max: 100,
      say: [['吉川元春', '播磨からの山道に柵を結え。援軍を一人も通すな', 3.2]] },
    { kind: 'hold', at: TAKAKURA, label: '高倉山の前', obj: '高倉山から寄せる羽柴の後詰を、囲みの外で受け止める', r: 16, dur: 45, limit: 90,
      title: '羽柴の後詰', sub: '高倉山に羽柴の旗が立つ',
      say: [['吉川元春', '羽柴が高倉山へ来た。囲みの外の陣を空けるな', 3.2]],
      waves: [{ t: 6, say: ['羽柴の侍', '上月を救え！　毛利の囲みを破れ！'], foes: [{ name: '羽柴の後詰の先手', from: { x: TAKAKURA.x + 40, z: TAKAKURA.z + 10 }, list: [uS(3), uA(13)] }] },
        { t: 32, say: ['組頭', '鉄砲も来るぞ！　身を低くせよ！'], foes: [{ name: '羽柴の鉄砲', from: { x: TAKAKURA.x + 38, z: TAKAKURA.z - 16 }, list: [uS(1), uA(6), uB(5)] }] }],
      reward: '羽柴の後詰を囲みの外で受け止めた' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', banner: ['安土の下知', '信長は秀吉に退けと命じた。城の尼子は見捨てられる'], dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    { kind: 'fight', at: DEMARU, obj: '城の東の出丸の尼子勢を討つ', title: '東の出丸', sub: '後詰が来ぬと知った城へ、囲みを狭める',
      say: [['小早川隆景', '羽柴は引いた。上月は見捨てられたのじゃ。東の出丸を落として、囲みを狭めよ', 3.6]],
      foes: [{ name: '東の出丸の尼子勢', from: { x: DEMARU.x - 8, z: DEMARU.z + 10 }, list: [uS(3), uA(14)] }, { name: '出丸の弓', from: { x: DEMARU.x + 8, z: DEMARU.z + 14 }, list: [uS(1), uB(5)] }],
      reward: '上月城の東の出丸を落とした' },
    { kind: 'chouryaku', target: 'johnai', at: TURN, label: '城内の備', obj: '城内の一備へ、密書を届ける', r: 9, max: 90,
      say: [['小早川隆景', '飢えた備の頭は、勝久殿に見切りをつけておる。この書状を、鹿介に気取られぬよう渡せ', 3.8]],
      turnSay: ['城内の備の頭', '毛利殿の書状、確かに受け取った。これより毛利に付く', 3.6],
      failSay: ['組頭', '間に合わなんだか。あの備は敵のままじゃ、構えよ！', 3.2],
      reward: '密書を届け、上月城内の一備を毛利に付けた' },
    { kind: 'fight', at: KUGURI, obj: '山の城の大手の曲輪を攻める', title: '上月城の大手', sub: '内から崩れた城へ、大手の曲輪を押し上げる',
      say: [['吉川元春', '城内の備が寝返った。今じゃ、大手を押し上げよ！', 3.2]],
      foes: [{ name: '尼子の大手の備', from: { x: KUGURI.x + 6, z: KUGURI.z + 6 }, list: [uS(3), uA(16)] }, { name: '尼子の弓', from: { x: KUGURI.x - 10, z: KUGURI.z + 4 }, list: [uS(1), uB(6)] }],
      later: [{ t: 40, say: ['組頭', '曲輪の奥から新手が出るぞ！'], foes: [{ name: '尼子の新手', from: { x: KUGURI.x - 18, z: KUGURI.z + 22 }, list: [uS(2), uA(12)] }] }],
      reward: '上月城の大手の曲輪を攻め落とした' },
    { kind: 'hold', at: KUGURI, label: '大手の曲輪', obj: '打って出る山中鹿介の手を、曲輪で受け止める', r: 16, dur: 50, limit: 100,
      title: '鹿介の手', sub: '山中鹿介が討って出る',
      say: [['小早川隆景', '山中鹿介が討って出た！　大手を空けるな！', 3.2]],
      waves: [{ t: 6, say: ['山中鹿介', '尼子の最後の戦じゃ！　一人でも多く連れて行け！'], foes: [{ name: '山中鹿介の手', from: { x: KUGURI.x - 10, z: KUGURI.z + 38 }, list: [uS(3), uA(14)] }] },
        { t: 36, say: ['組頭', '背の山から、まだ来るぞ！'], foes: [{ name: '尼子の殿の手', from: { x: KUGURI.x + 14, z: KUGURI.z + 38 }, list: [uS(2), uA(12)] }] }],
      reward: '山中鹿介の討って出る手を受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: KUGURI.x - 10, z: KUGURI.z - 20 }, obj: '城の下の曲輪で、石を落とす尼子の足軽を討つ', max: 100, limit: 90,
      say: [['組頭', '石の陰を進め', 3.2]],
      foes: [{ name: '石を落とす尼子の足軽', from: { x: KUGURI.x + 2, z: KUGURI.z - 32 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '城の下の曲輪を取った' },
    { kind: 'hold', at: { x: KUGURI.x + 30, z: KUGURI.z - 30 }, label: '囲みの線で、', obj: '囲みの線で、夜に打って出る尼子の兵を受け止める', r: 16, dur: 45,
      say: [['見張り', '夜討ちじゃ！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '夜の尼子の兵', from: { x: KUGURI.x + 42, z: KUGURI.z - 42 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '夜の尼子の兵', from: { x: KUGURI.x + 16, z: KUGURI.z - 16 }, list: [uS(2), uA(7)] }] }],
      reward: '囲みの線を守った' },
    { kind: 'fight', at: { x: KUGURI.x - 16, z: KUGURI.z + 40 }, obj: '山の本丸の前で、勝久を守る尼子の旗本を崩す', max: 100, limit: 90,
      say: [['毛利元就', '旗本を崩せ', 3.2]],
      foes: [{ name: '勝久の旗本', from: { x: KUGURI.x - 4, z: KUGURI.z + 28 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '山の本丸の前を破った' },
    { kind: 'fight', at: HONMARU, obj: '山の本丸の尼子勝久を攻める', title: '本丸', sub: '勝久は本丸に籠もる',
      say: [['吉川元春', '勝久を逃がすな。本丸まで押し上げよ', 3.2]],
      foes: [{ name: '尼子勝久の旗本', from: { x: HONMARU.x + 6, z: HONMARU.z - 8 }, list: [uS(4), uA(12)] }],
      reward: '上月城の本丸を落とした' },
  ],
  win: {
    banner: '上月城の勝ち', sub: '援軍は来ず、上月城は降った。勝久は自害した', award: '上月城で尼子勝久の軍を破った',
    say: [['吉川元春', '援軍は来なんだ。上月は孤立し、勝久は腹を召した。尼子の旗は、これで消えた', 3.2],
      ['吉川元春', '鹿介は捕らえた。備中松山の輝元様の陣へ送れ', 3.4], /* 12/25 K494：山中鹿介を捕らえ備中へ送る */ ['小早川隆景', '城の者を斬らずに降らせた。書状の力じゃ', 3.4],
      ['組頭 与三左', 'お主の届けた書状が、城の内を崩した。よう走った', 3.2]],
  },
})), { plan: KOZUKI_PLAN, at: { x: HONMARU.x * W, z: HONMARU.z * W }, lift: 0, team: 1, life: false });
export default m09_kozuki;
deepDef('m09_kozuki', m09_kozuki);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_mori.js（布陣の表）
