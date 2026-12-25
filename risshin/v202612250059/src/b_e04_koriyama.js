// 伊達家編「郡山合戦」（天正十六年〔1588〕七月〜閏五月・陸奥国 郡山）。軽い型（light_battle.js）。紙は docs/house_date.md ①②④・docs/fujin/e04_koriyama.md
//   史実：佐竹義重・蘆名義広・相馬義胤ら連合が郡山へ寄せ、政宗は阿武隈川の西の陣で長く対陣した。決戦をせず、仲介で和睦（『伊達治家記録』B・郡山市の解説 C）。数は諸説で推
//   仕組み「馬印の勢い」（date_uma.js）の逆＝抑え。勢いの上限は低いまま上がらず、馬印を押し出さずに持ちこたえるのが勝ち（持久）。字・札・釦は足さない
import { lightBattle, uS, uA, uB, uG, busho } from './light_battle.js';
import { umaTick as umaT } from './date_uma.js';
import { palisade, kabukimon, village, nobori, jinCamp, campfire, yagura, hyoro } from './props.js';

import { wideOf } from './field_wide.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
const WD = wideOf('e04_koriyama');   // K834 共通の倍（field_wide.js）。野の点と地形を倍
const DATE = { flag: 'date', armor: 0x1c1a18 };
const RENGO = { flag: 'ashina', armor: 0x4a3a2c };
const SPAWN = { x: 120 * WD, z: 0 };
const WIND = [0.4, 0.2];
const RIVER = [[-30, -220], [-36, -100], [-28, 0], [-40, 110], [-32, 220]].map(([x, z]) => [x * WD, z * WD]);   // 阿武隈川
const JIN = { x: 30 * WD, z: 0 * WD };     // 川の西の伊達の陣
const MONOMI = { x: 0 * WD, z: -34 * WD };   // 陣の北の河原（蘆名の物見・K652②）
const SANNO = { x: 4 * WD, z: 40 * WD };     // 陣の南の山王館（K652②）
const KUBOTA = { x: 14 * WD, z: 18 * WD };   // 窪田の退き口（伊東重信が殿に立った所・K652⑥）
// K718/K655 11/27 クラウドせ：霧の野に槍の列だけで、長い対陣の場に見えなかった→伊達の本陣（陣幕・床几・荷）と川の前の柵・山王館の柵と物見櫓・
//   向こう岸の連合の陣二つ（蘆名・佐竹の陣幕と幟の並び）・両岸の篝火・陣の後ろの村と田を置く。手本：『伊達治家記録』の郡山の対陣（四十日・砦を構えた）・同じ頃の野陣の型（陣幕と柵）。
//   段の行き先（JIN・MONOMI・SANNO・KUBOTA ほか）と道を塞がないよう、当たりのある物（陣幕・櫓）は段の輪の外に置き、柵は当たり無し
function scene(rt) {
  const W = rt.world;
  try { rt.scene.add(jinCamp(W, 66 * WD, -24 * WD, { w: 16, d: 12, mon: 'date' })); } catch (e) { /* 本陣が無くても戦は続ける */ }
  try { for (const sg of [[14, -30, 14, -6], [14, 6, 14, 12], [44, 44, 44, 70]].map((q) => q.map((v) => v * WD))) rt.scene.add(palisade(W, sg, { solid: false, h: 2.4 })); rt.scene.add(kabukimon(W, 14 * WD, 0, 5.4, -Math.PI / 2, { doors: false })); } catch (e) { /* 柵が無くても戦は続ける */ }
  // 山王館（SANNO の南の小さな館・柵で囲う）
  try { for (const sg of [[-6, 50, 16, 50], [16, 50, 16, 66], [16, 66, -6, 66], [-6, 66, -6, 50]].map((q) => q.map((v) => v * WD))) rt.scene.add(palisade(W, sg, { solid: false, h: 2.2 })); rt.scene.add(yagura(W, 12 * WD, 62 * WD, { rot: 0 })); } catch (e) { /* 館が無くても戦は続ける */ }
  // 向こう岸の連合の陣（蘆名・佐竹）。人は置かず幕と幟だけ（重さを増やさない）
  try { rt.scene.add(jinCamp(W, -112 * WD, -30 * WD, { w: 18, d: 12, mon: 'ashina', people: false, uma: false })); rt.scene.add(jinCamp(W, -104 * WD, 46 * WD, { w: 18, d: 12, mon: 'satake', people: false, uma: false })); } catch (e) { /* 敵陣が無くても戦は続ける */ }
  const nob = [];
  try { for (let i = 0; i < 9; i++) { const o = nobori(W, (-70 - (i % 3) * 3) * WD, (-80 + i * 20) * WD, i % 2 ? 'satake' : 'ashina', 5.5); o.userData.noFreeze = E04HIKI; rt.scene.add(o); nob.push(o); } } catch (e) { /* 幟が無くても戦は続ける */ }
  rt.flags.e04nob = nob;
  try { for (const [x, z] of [[-66, -40], [-64, 10], [-68, 60], [36, -14], [24, 22], [56, -8]]) rt.scene.add(campfire(W, x * WD, z * WD)); } catch (e) { /* 篝火が無くても戦は続ける */ }
  try { rt.scene.add(hyoro(W, 84 * WD, -14 * WD, 0.3)); } catch (e) { /* 荷が無くても戦は続ける */ }
  try { rt.scene.add(village(W, 110 * WD, -70 * WD, { n: 4, r: 10, rot: 0, fields: 8, smoke: 1, autumn: false, seed: 1588, groundedHomes: true })); } catch (e) { /* 村が無くても戦は続ける */ }
}
// K718 郡山 ⑨双方が兵を引く ⑩陣払い（12/24 クラウドし）：勝つと台詞で「連合が陣を払っていきます」と言うだけで、残る連合の兵はその場で斬り合いを続け、
//   向こう岸の幟も立ったままだった（決着しない戦に見えない）。勝った時、残る連合の組は斬り合いを止めて隊のまま川の向こう（西）へ歩いて退き、
//   向こう岸の連合の幟は一本ずつ下ろされ（陣払い）、伊達の組も槍を収めてその場に止まる。字・札は足さない。?e04hiki=0 で前
const E04HIKI = !/[?&]e04hiki=0(&|$)/.test(globalThis.location?.search || '');
function hikiStart(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!E04HIKI || F.e04hiki != null || !P) return;
  F.e04hiki = 0;
  P.noTarget = true;   // 12/24 し：本人へ呼ばれた連合の兵（pullUntil）が勝った後も本人に打ち掛かり、組ごと退かなかった。戦は済んだので本人を的にさせない
  for (const g of rt.army.groups) {
    if (g.civ || g.isPlayerSquad) continue;
    g.fire = false; g.focus = null; g.noEngage = true; g.peaceful = true;   // 12/24 し：noEngage だけでは五歩内の相手（本人や伊達の組）と斬り合い続け、本人の近くの組が退かなかった
    for (const u of g.units) if (u.alive && !u.isPlayer) { u.target = null; u.noTarget = true; u.pullUntil = 0; }   // 勝った後は戦の頭（def.update）が止まるので、兵が新しく相手を取らない印を付ける
    if (g.team === P.team) { g.order = 'hold'; continue; }
    if (!g.units.some((u) => u.alive && !u.fleeing)) continue;
    const c = g.center ? g.center() : g.anchor;
    g.routed = false; g.march = true; g.noRun = true; g.order = 'move';
    g.dest = { x: -120 * WD, z: Math.max(-90 * WD, Math.min(90 * WD, c.z)) };
    F.e04hiki++;
  }
  (F.e04nob || []).forEach((o, i) => rt.after(2.5 + i * 0.9, () => { if (o) o.visible = false; }, true));   // 向こう岸の連合の幟を一本ずつ下ろす（陣払い）
}
const umaTick = (rt, dt) => umaT(rt, dt, { wIn: WIND, wOut: WIND, cap0: 0.3, windStep: 99 });   // 風は変わらず勢いは三割まで（持久）
// K718 郡山 ⑧和議の話（12/24 23 UTC クラウドし）：勝つと「仲介の者が参りました」の台詞が出るだけで、仲介の使者は誰も来なかった。
//   →開戦の時から川の向こうの連合の陣の脇（本人から百五十m 余り先）に、仲介の岩城常隆の使者の騎馬二騎（白い母衣）を控えさせ（支度で作る・戦の中で形を作らない・兵は二人増えるだけ）、
//   最後の「対陣」の段の初めに川を渡って本人の方へ馬を進め、戦う間は本人の十四m 手前で待ち、勝った時に本人の脇（四m）へ寄って告げる。
//   手本：郡山の対陣は岩城常隆・石川昭光らの仲介で和睦した（『伊達治家記録』B）。字・札は足さない。?e04wagi=0 で前
const E04WAGI = !/[?&]e04wagi=0(&|$)/.test(globalThis.location?.search || '');
function wagiSetup(rt) {
  const A = rt.army; if (!E04WAGI || !A) return;
  const at = { x: -96 * WD, z: 8 * WD };
  const g = A.addGroup({ team: 0, faction: 'ashina', name: '仲介の使者', order: 'hold', formation: 'column', anchor: { ...at }, facing: Math.PI / 2, morale: 100, noRout: true, noAI: true, aggro: 0, seekRange: 0 });
  g.isRunner = true; g.noEngage = true; g.civ = true; g.noFrontline = true;   // civ：勝った後の陣払い（hikiStart）・全力の下知で持ち場から引き出さない
  const us = A.spawn(g, [{ type: 'cavalry', n: 2, o: { x: at.x, z: at.z, heading: Math.PI / 2, flag: 'satake', horo: 0xeeeae0 } }]) || [];
  for (const u of us) { u.noTarget = true; u.keepReal = true; u.invuln = true; u.speed = Math.max(u.speed || 0, 10); }   // keepReal：遠い兵の間引きで外さない
  if (us.length) { g.speed = 10; rt._e04wagiG = g; }
}
function wagiTick(rt, near) {
  const F = rt.flags, g = rt._e04wagiG, P = rt.player?.u?.pos;
  if (!g || !g.count || !P) return;
  if (near == null) {
    const D = F.dp; if (!D?.on) return;
    const s = (e04_koriyama.lightSteps || [])[D.i];
    if (!F._e04wagi && s?.title !== '対陣') return;
    F._e04wagi = true;
    if ((F._e04wagiN = (F._e04wagiN || 0) - 1) > 0) return; F._e04wagiN = 15;   // 行き先は四分の一秒ごと
    near = 14;
  }
  const u = g.units.find((x) => x.alive); if (!u) return;
  const dx = u.pos.x - P.x, dz = u.pos.z - P.z, L = Math.hypot(dx, dz) || 1;
  for (const v of g.units) if (v.alive) v._catchRun = L > near + 6 ? 10 : 0;   // 遠い兵の「かかれまでは歩み」に縛られず駆けて寄る
  if (L <= near + 1) return;
  g.order = 'hold'; g.anchor = { x: P.x + dx / L * near, z: P.z + dz / L * near }; g.dest = null;
}

export const e04_koriyama = lightBattle({
  id: 'e04_koriyama',
  date: '天正十六年（1588）夏　陸奥国 郡山',
  intro: '佐竹・蘆名・相馬の連合が、郡山の川向こうに陣を張った。政宗は馬印を押し出さず、陣に構えて持ちこたえる。',
  history: '天正十六年（1588）、佐竹義重・蘆名義広らが郡山へ寄せ、政宗は阿武隈川を挟んで長く対陣した。決戦は避けられ、やがて仲介で和睦となる（『伊達治家記録』）。若い政宗が、勢いを抑える事を学んだ戦である。',
  sides: { a: { name: '伊達政宗の軍', mon: 'date', faction: 'date' }, b: { name: '佐竹・蘆名の連合', mon: 'ashina', faction: 'ashina' } },
  force: { a: 6000, b: 30000 },
  allyLook: DATE, foeLook: RENGO,
  playerTaken: 0.55,
  thick: true,
  allyDmg: 0.3,
  friendsSend: 0,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: {
    seed: 1588, time: 'day', fogFar: 420, sky: { wind: WIND, windStrength: 0.8 },
    river: RIVER, riverW: 12, riverDepth: 0.5,
    hills: [[JIN.x + 30, -30 * WD, 50, 7], [150 * WD, 80 * WD, 60, 9], [-110 * WD, 120 * WD, 60, 8]],
    paths: [{ pts: [[120, 0], [60, 2], [30, 0], [-28, 0], [-90, 0]].map(([x, z]) => [x * WD, z * WD]), w: 3 }],
    groundHalf: Math.round(180 * WD), moveLim: Math.round(162 * WD),
    groves: [{ x: 90 * WD, z: -100 * WD, r: 34, n: 28 }, { x: -70 * WD, z: -130 * WD, r: 30, n: 24 }],
    trees: 300, tufts: 2200,
  },
  allies: [
    { name: '伊達政宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達政宗'), uS(6), uA(8)] },
    { name: '片倉景綱の手', at: { x: SPAWN.x - 10, z: SPAWN.z - 12 }, list: [busho('片倉景綱'), uS(2), uA(12)] },
    { name: '伊達成実の手', at: { x: SPAWN.x - 10, z: SPAWN.z + 12 }, list: [busho('伊達成実'), uS(2), uA(12)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 22 }, list: [uS(1), uG(8)] },
  ],
  stepLimit: 90,   // 12/03 kaito2 毎時二（K582・1.11）：act bot --mobile 描かず 961秒＝長すぎ（どの段も上限まで）→上限の無い段は九十秒・九十秒を越える上限を九十秒に（寄せの数は同じ）
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('阿武隈川の対陣', '川を挟んで佐竹と蘆名の旗。長い睨み合いになる')), dur: 12, heal: 0, say: [
      ['片倉景綱', '殿、敵は三万。陣に構え、川を渡らせて討ちまする', 3.4],
      ['伊達政宗', '……旗は出さぬ。じっと耐えよ', 3.2]] },
    { kind: 'move', at: JIN, label: '川の西の陣', obj: '馬印を川の西の陣へ据える', r: 12,
      say: [['伊達成実', '馬印は陣の真ん中に。出しゃばってはなりませぬ', 3.2], ['組頭', '陣幕を張れ。柵を結え。長い対陣になるぞ', 3.2]] },
    { kind: 'hold', at: JIN, label: '川の西の陣', obj: '川を渡る連合の先手を、陣で受け止める', r: 18, dur: 75,
      title: '郡山', sub: '阿武隈川の向こうに、連合の旗が並ぶ',
      say: [['組頭', '持ち場を離れるな！　陣から出るな！', 3]],
      waves: [
        { t: 6, say: ['佐竹の侍', '伊達の若子を討て！　川を渡れ！'], foes: [{ name: '佐竹の先手', from: { x: JIN.x - 46, z: JIN.z }, list: [uS(3), uA(12)] }] },
        { t: 30, say: ['組頭', '新手じゃ！　陣を崩すな！'], foes: [{ name: '蘆名の手', from: { x: JIN.x - 42, z: JIN.z + 18 }, list: [uS(2), uA(10)] }] }],
      reward: '連合の先手を陣で受け止めた' },
    // K652②（11/25 Sanae・10分）：四十日の対陣の間、川の両岸で小競り合いが続いた（『伊達日記』B）。河原の物見を討つ
    { kind: 'fight', at: MONOMI, limit: 90, obj: '陣の北の河原へ出た蘆名の物見を討つ', title: '河原の物見', sub: '対陣の間も、小競り合いが続く',
      say: [['伊達成実', '河原に蘆名の物見じゃ。陣の内を探られては困る。追い払え', 3.2], ['伊達政宗', '深追いはするな。討ったら陣へ戻れ', 3]],
      foes: [{ name: '蘆名の物見', from: { x: MONOMI.x - 18, z: MONOMI.z - 6 }, list: [uS(2), uA(12)] }, { name: '物見の鉄砲', from: { x: MONOMI.x - 24, z: MONOMI.z + 10 }, list: [uS(1), uG(4)] }],
      reward: '河原の蘆名の物見を討った' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    // K718 二回目：流れ②夜警・兵糧運搬（戦だけでなく対陣の暮らしを混ぜる）
    { kind: 'rest', dur: 8, say: [['組頭', '夜警の番じゃ。篝火を絶やすな。向こう岸の火を数えよ', 3.2], ['伊達成実', '兵糧の荷駄が着いた。米沢から一月分じゃ。長陣に耐えられる', 3.2]] },
    { kind: 'fight', at: SANNO, limit: 90, obj: '陣の南の山王館へ寄せる相馬の手を、横から突く', title: '山王館', sub: '相馬の手が、南の館に取り付いた',
      say: [['片倉景綱', '山王館が攻められております。横から突けば、相馬は崩れまする', 3.4]],
      foes: [{ name: '山王館へ寄せる相馬の手', from: { x: SANNO.x - 14, z: SANNO.z + 8 }, list: [uS(3), uA(14)] }, { name: '相馬の鉄砲', from: { x: SANNO.x - 20, z: SANNO.z - 8 }, list: [uS(1), uG(4)] }],
      reward: '山王館へ寄せた相馬の手を横から崩した' },
    // K652⑥（11/25 クラウドわ）逸話の段：郡山の対陣のさなか、政宗が敵中で危うくなり、伊東肥前重信が身代わりに殿に立って討死したと伝わる（『伊達治家記録』B・諸説）。本人が伊東の殿に並び、殿を追う手を斬り払う
    { kind: 'fight', at: KUBOTA, limit: 90, obj: '伊東重信の殿に並び、政宗を追う連合の手を斬り払う', title: '窪田の退き口', sub: '政宗が敵中で囲まれかけた。伊東重信が殿に立つ',
      say: [['伊東重信', '殿は陣へお退きなされ。ここは肥前が引き受けた！', 3.4], ['伊達政宗', '肥前……死ぬなよ', 2.8], ['組頭', '伊東殿を一人にするな！　追い手を斬り払え！', 3.2]],
      foes: [{ name: '政宗を追う連合の手', from: { x: KUBOTA.x - 14, z: KUBOTA.z + 6 }, list: [uS(4), uA(12)] }, { name: '追い手の鉄砲', from: { x: KUBOTA.x - 22, z: KUBOTA.z - 8 }, list: [uS(1), uG(4)] }],
      reward: '伊東重信と並んで追い手を斬り払い、政宗を陣へ退かせた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: JIN.x - 30, z: JIN.z - 20 }, obj: '川の西の河原で、渡って来る蘆名の足軽を討つ', max: 100, limit: 90,
      say: [['組頭', '川を渡り切らせるな', 3.2]],
      foes: [{ name: '蘆名の足軽', from: { x: JIN.x - 18, z: JIN.z - 32 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '川の西の河原を守った' },
    { kind: 'hold', at: { x: JIN.x + 40, z: JIN.z + 30 }, label: '陣の南の道で', obj: '陣の南の道で、回り込む連合の兵を受け止める', r: 16, dur: 45, limit: 75,
      say: [['見張り', '連合が回り込む！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '連合の兵', from: { x: JIN.x + 52, z: JIN.z + 18 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '連合の兵', from: { x: JIN.x + 26, z: JIN.z + 44 }, list: [uS(2), uA(7)] }] }],
      reward: '陣の南の道を守った' },
    { kind: 'fight', at: { x: JIN.x - 20, z: JIN.z + 30 }, obj: '窪田への道で、逃げる連合の殿を討つ', max: 100, limit: 90,
      say: [['組頭', '殿を追い散らせ', 3.2]],
      foes: [{ name: '連合の殿', from: { x: JIN.x - 8, z: JIN.z + 18 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '窪田への道を押さえた' },
    { kind: 'hold', at: { x: JIN.x - 10, z: JIN.z + 60 }, label: '山王館の脇で', obj: '山王館の脇で、戻る蘆名の兵を受け止める', r: 16, dur: 45, limit: 75,
      say: [['見張り', '蘆名が返して来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '返す蘆名の兵', from: { x: JIN.x + 2, z: JIN.z + 48 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '返す蘆名の兵', from: { x: JIN.x - 24, z: JIN.z + 74 }, list: [uS(2), uA(7)] }] }],
      reward: '山王館の脇を守った' },
    // K718 二回目：流れ⑥⑦（別手から救援要請・敵陣の偵察）
    { kind: 'rest', dur: 8, say: [['使番', '二本松の別手より急使。小競り合いで押されております、援けを！', 3.2], ['伊達政宗', '本陣は動かぬ。忍びを出し、向こう岸の陣の数と旗を探らせよ', 3.4], ['物見', '川の向こう、連合の陣は三万。火の数は減っておりませぬ', 3.2]] },
    { kind: 'hold', at: JIN, label: '川の西の陣', obj: '長い対陣を、陣から動かず持ちこたえる', r: 18, dur: 70, limit: 95,   // K652②（11/25 Sanae）：段を足した後の act bot で、この段が三百十一秒に延びた（上限を置く）
      title: '対陣', sub: '日が過ぎても、連合は退かない',
      say: [['片倉景綱', '焦れて出れば、数で押し潰される。耐えるのじゃ', 3.2]],
      waves: [
        { t: 8, say: ['相馬の侍', '夜討ちじゃ！　陣を荒らせ！'], foes: [{ name: '相馬の夜討ち', from: { x: JIN.x - 40, z: JIN.z - 20 }, list: [uS(2), uA(10), uG(3)] }] },
        { t: 40, say: ['組頭', 'まだ来る！　槍を揃えよ！'], foes: [{ name: '連合の二の手', from: { x: JIN.x - 44, z: JIN.z + 14 }, list: [uS(3), uA(10)] }] }],
      reward: '長い対陣を持ちこたえた' },
  ],
  setup: (rt) => { scene(rt); try { wagiSetup(rt); } catch (e) { /* 使者が無くても戦は続ける */ } },
  update: (rt, dt) => { umaTick(rt, dt); if (E04WAGI) wagiTick(rt); },
  win: {
    banner: '持ちこたえて、和睦', sub: '連合は退いた。政宗は勢いを抑える事を知った', award: '押し出さず、郡山で持ちこたえた',
    say: [['使者', '仲介の者が参りました。双方、兵を引く話にござる', 3.2],
      ['伊達成実', '連合が陣を払っていきます。仲介の和睦が決まりました。こちらも陣払いじゃ', 3.2],
      ['伊達政宗', '旗を出さぬ強さもある……覚えておこう', 3.4]],
  },
});
e04_koriyama.camPull = 1.6;
{ const w0 = e04_koriyama.win; e04_koriyama.win = function (rt, ...a) { const r = w0.call(this, rt, ...a); try { hikiStart(rt); } catch (e) { console.warn(e); } try { if (E04WAGI) { rt.flags._e04wagi = true; wagiTick(rt, 4); const t0 = { n: 0 }; const tk = () => { if (++t0.n > 12) return; wagiTick(rt, 4); rt.after(0.5, tk, true); }; rt.after(0.5, tk, true); } } catch (e) { console.warn(e); } return r; }; }
export default e04_koriyama;
deepDef('e04_koriyama', e04_koriyama);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_date.js（布陣の表）
