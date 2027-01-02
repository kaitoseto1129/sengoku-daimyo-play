// 毛利家編 一戦目「吉田郡山城の戦い」（天文九〜十年〔1540〜41〕・安芸国 吉田郡山城）。軽い型（light_battle.js）・H3（docs/house_mori.md ②④）
//   史実：尼子詮久（のち晴久）は約三万で吉田郡山城を囲んだ。城方は毛利元就と宍戸元源ら約三千で籠城し、青山の土取場で尼子勢を討った。
//   尼子の陣中に疫病が出て士気が落ち、大内義隆の援軍（陶隆房ら約一万）が着くと尼子は退いた（『毛利元就卿伝』・『陰徳太平記』B・安芸高田市の解説C）。
//   この戦に調略の糸は使わない（仕組みは次戦 m02 から。house_mori.md ②）。籠城の受け → 青山の土取場へ打って出る → 援軍が着いて退く尼子を追う。字・札・ボタンは足さない
import { lightBattle, uS, uA, uB, busho } from './light_battle.js';
import { palisade, yagura, jinmaku, nobori } from './props.js';
import { plant, march } from './mori_show.js';
import { wideOf, wideCfg } from './field_wide.js';
import { deepDef } from './house_deep_rt.js';
import { withCastle } from './light_castle.js';
import { KORIYAMA_PLAN } from './castles/koriyama.js';   // 12/15 kaito「砦とかもちゃんとなってるかな」：麓の柵一本と櫓だけ→本丸・二の丸・大手曲輪の山の城   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

const W = wideOf('m01_koriyama');   // K834 共通の倍（field_wide.js）。座標は wideCfg で広げ、地形と scene はここで通す
const P = (x, z) => [x * W, z * W];

const MORI = { flag: 'mori', armor: 0x2a2622 };
const AMAGO = { flag: 'kyogoku', armor: 0x3a3a34 };   // 尼子は京極の流れ＝平四つ目結（textures.js の kyogoku）
const SPAWN = { x: 0, z: -40 };            // 城の曲輪
const GATE = { x: 0, z: -4 };              // 城の大手（南の麓）
const AOYAMA = { x: -96, z: 22 };          // 青山の土取場（尼子の本陣の脇）
const TAJIHI = { x: 70, z: 100 };          // 多治比川の浅瀬（尼子の退き口）
const MIYAZAKI = { x: -40, z: 72 };        // 宮崎長尾の尼子の陣（尼子久幸・K652②）

function scene(rt) {
  const WO = rt.world;
  try {
    // 12/15：麓の柵と櫓は下の withCastle（castles/koriyama.js の大手曲輪の柵・櫓・大手門）に置き換えた
    rt.scene.add(jinmaku(WO, (AOYAMA.x - 8) * W, (AOYAMA.z - 8) * W, 14, 10, 4, { mon: 'kyogoku' }));
    for (const [dx, dz] of [[-6, 4], [6, 4], [14, -2]]) rt.scene.add(nobori(WO, (AOYAMA.x + dx) * W, (AOYAMA.z + dz) * W, 'kyogoku', 5.5));
  } catch (e) { /* 小道具が無くても戦は続ける */ }
}

export const m01_koriyama = withCastle(lightBattle(wideCfg(W, {
  id: 'm01_koriyama',
  date: '天文十年（1541）　昼　安芸国 吉田郡山城',
  intro: '尼子の三万が吉田郡山城を囲んだ。城方は三千。元就は城に籠もって寄せ手を受け、大内の援軍を待つ。',
  history: '天文九年（1540）九月、尼子詮久は約三万の兵で安芸の吉田郡山城を囲んだ。城に籠もる毛利元就と宍戸元源らは約三千。元就は城の守りを固め、青山の土取場に出て尼子勢を討った。冬に入り尼子の陣に疫病が広がるころ、大内義隆の援軍（陶隆房ら約一万）が着き、天文十年正月、尼子は囲みを解いて退いた。この勝ちで、毛利は大内の下で生き延び、のちの飛躍の足がかりをつかんだ。',
  sides: { a: { name: '毛利元就の城方', mon: 'mori', faction: 'mori' }, b: { name: '尼子詮久の軍', mon: 'kyogoku', faction: 'amago' } },
  force: { a: 3000, b: 30000 },
  allyLook: MORI, foeLook: AMAGO,
  // 12/31 v4（K1756・紙 docs/specs/v4_nagasa_hyo_1230.md）：済んだ段の敵が崩れずに次の段へ積もり、後ろの段で本人の 60m 内に 46〜101 人が寄っていた。
  //   残りは走って退かせる（kyou6 の leave89・b_depth.js k1473Leave。消さない）。?v4lv=0 で前
  ...(/[?&]v4lv=0(&|$)/.test(globalThis.location?.search || '') ? {} : { leave89: true }),
  thick: true,
  allyDmg: 0.35,
  foeDmg: 0.55,   // K716 二回目：信長で出陣の通しが宮崎長尾で倒れた（402秒）
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  world: {
    seed: 1540, time: 'day', fogFar: 420,
    river: [[-200, 128], [-60, 122], [70, 118], [200, 126]].map(([x, z]) => P(x, z)), riverW: 12 * W, riverDepth: 0.35,
    hills: [[0, -90, 52, 22], [-96, 40, 44, 12], [-30, -60, 30, 8], [150, 20, 60, 14], [-170, -10, 50, 10]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[0, -52], [0, -4], [0, 40], [30, 90]].map(([x, z]) => P(x, z)), w: 3 }, { pts: [[0, -4], [-50, 12], [-96, 22]].map(([x, z]) => P(x, z)), w: 2.6 }],
    groves: [{ x: -150, z: 80, r: 34, n: 30 }, { x: 140, z: 60, r: 34, n: 30 }, { x: 40, z: -110, r: 30, n: 26 }].map((g) => ({ ...g, r: g.r * W })),
    ...(W > 1 ? { groundHalf: Math.round(260 * W), moveLim: Math.round(240 * W) } : {}),
    trees: 380, tufts: 1800,
  },
  allies: [
    { name: '毛利元就の旗本', at: { x: SPAWN.x + 6, z: SPAWN.z + 4 }, fixed: true, list: [busho('毛利元就'), uS(5), uA(8)] },
    { name: '宍戸元源の手', at: { x: SPAWN.x - 14, z: SPAWN.z + 8 }, list: [busho('宍戸元源'), uS(3), uA(12)] },
    { name: '弓衆', at: { x: SPAWN.x + 16, z: SPAWN.z + 10 }, list: [uS(1), uB(10)] },
  ],
  setup: scene,
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク一統記2（毛利の後詰と城攻め）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('三千の籠城', '尼子の三万が郡山を囲み、元就の兵はわずか三千')), dur: 6, heal: 0, say: [
      ['毛利元就', '尼子は三万。我らは三千。じゃが、この城は山じゃ。攻め上るほど、敵は削れる', 3.8],
      ['宍戸元源', '大内殿の援軍が着くまで持ちこたえれば、我らの勝ちじゃ', 3.4],
      ['組頭', '石を落とせ、矢を放て。曲輪の高みから離れるな', 3.2]] },
    // K716 二回目：要件書「最初は戦わず、敵陣を見る・城兵へ兵糧を運ぶ・夜の木戸を守る。その後、尼子先手の攻撃」
    { kind: 'move', at: { x: -26, z: -12 }, label: '曲輪の端', obj: '曲輪の端から、山の麓を埋める尼子の陣を見渡す', r: 9, max: 80,
      say: [['宍戸元源', '見よ。麓は尼子の旗でいっぱいじゃ。まだ動くな', 3.4]] },
    { kind: 'move', at: { x: 16, z: -20 }, label: '櫓の下', obj: '櫓の城兵へ兵糧の俵を運ぶ', r: 9, max: 80,
      say: [['組頭', '米は蔵から櫓へ。何か月も持たせねばならぬ。一俵も落とすな', 3.4]] },
    { kind: 'rest', dur: 8, heal: 0.2, fn: (rt) => { try { rt.world.setTime('night'); if (rt.world.fade) rt.world.fade.dur = 6; } catch (e) { /* 空の切り替えが無い時はそのまま */ } },
      say: [['組頭', '日が落ちた。夜の木戸の番じゃ。松明は最小にせよ', 3.2]] },
    { kind: 'hold', at: { x: 0, z: -22 }, label: '夜の木戸', obj: '夜の木戸を守り、忍び寄る尼子の夜襲を退ける', r: 14, dur: 25, limit: 45,
      say: [['見張り', '木戸のそばで足音じゃ！', 3]],
      waves: [{ t: 4, say: ['尼子の足軽', '木戸を破れ！　声を立てるな', 2.8], foes: [{ name: '尼子の夜襲', from: { x: -6, z: 20 }, list: [uS(2), uA(9)] }] }],
      reward: '夜の木戸を守った' },
    { kind: 'hold', at: GATE, label: '城の大手', obj: '城の大手で、尼子の寄せ手を受け止める', r: 18, dur: 40, limit: 70,
      title: '籠城', sub: '尼子の大軍が、山の城へ攻め上る',
      say: [['毛利元就', '来たぞ。坂の途中で足を止めさせよ。大手は通すな', 3.2]],
      waves: [
        { t: 6, say: ['尼子の侍', '小さな城じゃ！　一気に踏み潰せ！', 3], foes: [{ name: '尼子の先手', from: { x: GATE.x - 6, z: GATE.z + 44 }, list: [uS(3), uA(14)] }] },
        { t: 20, say: ['組頭', 'まだ来るぞ！　退くな！'], foes: [{ name: '尼子の二の手', from: { x: GATE.x + 14, z: GATE.z + 48 }, list: [uS(2), uA(12), uB(4)] }] }],
      reward: '大手で尼子の寄せ手を受け止めた' },
    { kind: 'fight', at: AOYAMA, obj: '青山の土取場へ打って出て、尼子の陣を討つ', limit: 130, title: '青山', sub: '土取場の尼子勢を横から討つ',
      say: [['毛利元就', '敵は疲れておる。青山の土取場へ出て、横腹を突け', 3.2]],
      foes: [{ name: '青山の尼子勢', from: { x: AOYAMA.x + 6, z: AOYAMA.z + 6 }, list: [uS(3), uA(16)] }, { name: '尼子の弓', from: { x: AOYAMA.x - 10, z: AOYAMA.z - 2 }, list: [uS(1), uB(6)] }],
      later: [{ t: 25, say: ['組頭', '陣から新手が出て来るぞ！'], foes: [{ name: '尼子の新手', from: { x: AOYAMA.x - 24, z: AOYAMA.z + 20 }, list: [uS(2), uA(12)] }] }],
      reward: '青山の土取場で尼子勢を討った' },
    // 12/08 15分設計 M5「城へ戻り、隊列を整えよ」：青山から大手まで百歩余り。戻る道を一つの段にし、次の守りの刻限に帰り道を食わせない
    { kind: 'move', at: { x: GATE.x, z: GATE.z + 6 }, label: '城の大手', obj: '青山から城の大手へ戻り、隊列を整えよ', r: 12, max: 90,
      say: [['毛利元就', '深追いするな。大手へ戻って隊を組み直せ', 3.2]] },
    // K716 見せ場：夜明け。山の麓を埋めた尼子の陣へ、大内方の援軍旗が遠方から現れる（旗が近づく・夜が明ける）
    { kind: 'rest', dur: 9, heal: 0, fn: (rt) => { try { rt.world.setTime('day'); if (rt.world.fade) rt.world.fade.dur = 8; } catch (e) { /* そのまま */ }
        const gs = plant(rt, [[-50, 190], [-30, 196], [-10, 192], [10, 198], [30, 192], [50, 196], [-70, 200], [70, 202]].map(([x, z]) => P(x, z)), 'sue', 6); march(rt, gs, 0, -46 * W, 8.5); },
      say: [['宍戸元源', '夜が明けたぞ。山の麓を埋めた尼子の陣の向こうに、南から大内の援軍の旗が現れた！', 3.6], ['組頭', '大内菱じゃ！　援軍が着く。あと一息じゃ', 3]] },
    { kind: 'hold', at: GATE, label: '城の大手', obj: '大内の援軍が着くまで、もう一度大手を守る', r: 18, dur: 35, limit: 60,
      title: '援軍を待つ', sub: '尼子の陣に疫病が出ても、囲みは解けない',
      say: [['宍戸元源', '援軍が近い。尼子は焦って最後の押しに出るぞ', 3.2]],
      waves: [{ t: 4, say: ['尼子の侍', '城を落とさねば帰れぬ！　もう一度攻めよ！'], foes: [{ name: '尼子の決死の備', from: { x: GATE.x, z: GATE.z + 46 }, list: [uS(3), uA(14)] }] }],
      reward: '大内の援軍が着くまで城を守り抜いた' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    // K652②（11/25 Sanae・10分。元の act bot が533秒＝足すのは一段だけ）：天文十年正月、大内・毛利は宮崎長尾の尼子の陣を攻め、尼子久幸（詮久の大叔父）が討たれた（『毛利元就卿伝』・『陰徳太平記』B）
    { kind: 'fight', at: MIYAZAKI, obj: '大内勢と共に、宮崎長尾の尼子の陣を攻める', limit: 130, title: '宮崎長尾', sub: '雪の中、尼子久幸の陣へ',
      say: [['毛利元就', '陶殿は天神尾から、我らは宮崎長尾へ。尼子の陣を一つずつ落とす', 3.6], ['組頭', '雪で足が取られる。槍を低く構えよ', 3]],
      foes: [{ name: '尼子久幸の手', from: { x: MIYAZAKI.x - 6, z: MIYAZAKI.z + 8 }, list: [busho('尼子久幸', { mustLive: false, invuln: false }), uS(3), uA(12)] }, { name: '宮崎長尾の弓', from: { x: MIYAZAKI.x + 12, z: MIYAZAKI.z + 14 }, list: [uS(1), uB(6)] }],
      reward: '宮崎長尾の尼子の陣を破り、尼子久幸を討った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'hold', at: { x: GATE.x - 30, z: GATE.z + 20 }, label: '大手の前で、', obj: '大手の前で、昼に寄せる尼子の弓を受け止める', r: 16, dur: 30, limit: 60,
      say: [['見張り', '尼子の矢が降る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '尼子の弓', from: { x: GATE.x - 18, z: GATE.z + 8 }, list: [uS(3), uA(9)] }] },
        { t: 15, foes: [{ name: '尼子の弓', from: { x: GATE.x - 44, z: GATE.z + 34 }, list: [uS(2), uA(7)] }] }],
      reward: '大手の前を守った' },
    { kind: 'fight', at: { x: GATE.x + 40, z: GATE.z + 30 }, obj: '城の外の陣の跡で、柵を壊す尼子の足軽を討つ', max: 100, limit: 60,
      say: [['毛利元就', '柵を壊させるな', 3.2]],
      foes: [{ name: '尼子の足軽', from: { x: GATE.x + 52, z: GATE.z + 18 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '陣の跡の足軽を討った' },
    { kind: 'hold', at: { x: GATE.x - 60, z: GATE.z + 60 }, label: '青山の道で、', obj: '青山の道で、本陣へ戻ろうとする尼子の足軽を受け止める', r: 16, dur: 30, limit: 60,
      say: [['見張り', '本陣へ戻る気だ！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '戻る尼子の足軽', from: { x: GATE.x - 48, z: GATE.z + 48 }, list: [uS(3), uA(9)] }] },
        { t: 15, foes: [{ name: '戻る尼子の足軽', from: { x: GATE.x - 74, z: GATE.z + 74 }, list: [uS(2), uA(7)] }] }],
      reward: '青山の道を守った' },
    { kind: 'fight', at: { x: GATE.x + 20, z: GATE.z + 90 }, obj: '多治比川の岸で、渡る尼子の殿を討つ', max: 100, limit: 60,
      say: [['毛利元就', '退く尼子を追え', 3.2]],
      foes: [{ name: '尼子の殿', from: { x: GATE.x + 32, z: GATE.z + 78 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '多治比川の岸を押さえた' },
    { kind: 'hold', at: { x: GATE.x + 50, z: GATE.z + 100 }, label: '多治比川の浅', obj: '多治比川の浅瀬で、逃れて来る尼子の落武者を受け止める', r: 16, dur: 30, limit: 60,
      say: [['見張り', '落ち武者が来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '尼子の落武者', from: { x: GATE.x + 62, z: GATE.z + 88 }, list: [uS(3), uA(9)] }] },
        { t: 15, foes: [{ name: '尼子の落武者', from: { x: GATE.x + 36, z: GATE.z + 114 }, list: [uS(2), uA(7)] }] }],
      reward: '多治比川の浅瀬を守った' },
    { kind: 'fight', at: TAJIHI, obj: '退く尼子の殿を、多治比川の浅瀬まで追う', limit: 80, title: '多治比川', sub: '大内の援軍と共に、退く尼子を追う',
      say: [['毛利元就', '陶殿が着かれた。尼子は退く。殿の備を追い払え', 3.2]],
      foes: [{ name: '尼子の殿', from: { x: TAJIHI.x - 6, z: TAJIHI.z + 8 }, list: [uS(4), uA(12)] }],
      reward: '退く尼子の殿を崩した' },
  ],
  win: {
    banner: '吉田郡山の勝ち', sub: '尼子は囲みを解いて退いた', award: '吉田郡山城で尼子の大軍を退けた',
    say: [['宍戸元源', '三万の尼子が、山を下りて帰って行く', 3.2],
      ['毛利元就', '尼子久幸殿は、退く兵を守って討たれた。臆病野州と笑われた御仁がの', 4], /* 12/25 K494：尼子久幸「臆病野州」の最期 */ ['毛利元就', '城に籠もって待った甲斐があった。大内殿に礼を言わねばならぬ', 3.6],
      ['組頭 与三左', 'お主も、よう石を投げた。これで郡山は守れた', 3.2]],
  },
})), { plan: KORIYAMA_PLAN, at: { x: 0, z: -52 * W }, lift: 0, team: 0, life: false });
export default m01_koriyama;
deepDef('m01_koriyama', m01_koriyama);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_mori.js（布陣の表）
