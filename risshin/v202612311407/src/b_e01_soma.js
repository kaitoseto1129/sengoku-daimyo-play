// 伊達家編 二戦目「相馬攻め（初陣）」（天正十二年〔1584〕ごろ・伊達輝宗の下、十五歳ごろの政宗の初陣）。軽い型（light_battle.js）。紙は docs/house_date.md ①②④・docs/fujin/e01_soma.md
//   出所：『性山公治家記録』（B）。初陣の戦の名・場所は諸説（要確認）。伊達約3千・相馬約2千は推。小さな戦で、まだ慎重に馬印を前へ出す
//   仕組み「馬印の勢い」は date_uma.js（e05 と共通）。風は変わらず、受けの段が済むまで勢いは六割まで（慎重な初陣）。相手の色は蘆名の具足・紋を使い回す（相馬の紋は未）
import { k1444s } from './k1444s.js';
import { lightBattle, uS, uA, uB, uG, busho } from './light_battle.js';
import { umaTick as umaT } from './date_uma.js';
import { wideOf, wideCfg } from './field_wide.js';
import { palisade, kabukimon, nobori, yagura, sakamogi } from './props.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

const W = wideOf('e01_soma');   // K834 共通の倍（field_wide.js）。座標は wideCfg、丘・川・道・砦の置き所はここで通す
const DATE = { flag: 'date', armor: 0x1c1a18 };
const SOMA = { flag: 'ashina', armor: 0x4a3a2c };
const SPAWN = { x: 140, z: 0 };
const RIVER = [[-30, -220], [-38, -100], [-30, 0], [-42, 110], [-34, 220]];   // 川（相馬との境）
const WIND = [0.5, 0.3];
const FORD = { x: 20, z: 4 };        // 浅瀬の手前の丘
const FAR = { x: -90, z: 0 };        // 川の向こうの相馬の本陣
const NAKASU = { x: -14, z: 24 };    // 浅瀬の東の岸（川の中洲の相馬の鉄砲を払う・K652②）
const KAESHI = { x: -110, z: 20 };   // 取って返す相馬を受ける所（K652②）
const TORIDE = { x: -156, z: 6 };    // 相馬の砦（K652②）
const HAYARI = { x: -66, z: -26 };   // 逸って川を渡り過ぎた政宗の馬印（K652⑥）
// 12/24 クラウドし（K718 伊達編 date15_spec ①「まだ少年に近い政宗が、自分より前線へ出てくる」・11/26 から未）：政宗の手（allies の二つ目）は
//   始めの所の脇に付いて来るだけで、本人より前へ出る事が無かった（「若殿の逸り」の段も、政宗の馬印は本人の後ろ）
//   →一秒ごとに、戦う段（fight・hold）の間は本人より十六m 行き先の側へ政宗の手を歩かせ、「若殿の逸り」の段は行き先（HAYARI）そのものへ先に駆けさせる。
//   七十m より離れたら持ち場へ置き直す。政宗は討たれない（busho の invuln）。?e01saki=0 で前
const E01SAKI = !(typeof location !== 'undefined' && /[?&]e01saki=0\b/.test(location.search));
// K1325（12/26 JPjoy）：七十m 超の置き直しは warp_guard.js が元へ戻して毎秒14m で寄せるので、画の中で政宗の手が早走りした。
//   画の外で始めた寄せも途中で画に入り得るので、置き直しは外して歩かせる（下の move の命）。三十m より離れた間は駆け足（毎秒6m）。兵は足さず消さない。?k1226sk=0 で前
const K1226SK_OFF = typeof location !== 'undefined' && /[?&]k1226sk=0\b/.test(location.search);
function sakiTick(rt, dt) {
  const F = rt.flags; F.e01sw = (F.e01sw || 0) - (dt || 0); if (F.e01sw > 0) return; F.e01sw = 1;
  const p = rt.player?.u?.pos, g = F.allies?.[1]; if (!p || !g || !g.count || F.ending || rt.over) return;
  let n = 0, st = null;
  for (const s of e01_soma.lightSteps || []) { if (s.kind === 'rest') continue; if (n++ === (F.step || 0)) { st = s; break; } }
  if (!st || !st.at || (st.kind !== 'fight' && st.kind !== 'hold')) { if (g._sakiRun) { g._sakiRun = false; g.speed = g._sakiV; } return; }   // 駆け足を次の段へ残さない
  const dx = st.at.x - p.x, dz = st.at.z - p.z, L = Math.hypot(dx, dz);
  const q = st.title === '若殿の逸り' || L < 16 ? { x: st.at.x, z: st.at.z } : { x: p.x + dx / L * 16, z: p.z + dz / L * 16 };
  const c = g.center?.(); if (!c) return;
  const d = Math.hypot(c.x - q.x, c.z - q.z);
  if (K1226SK_OFF && d > 70) for (const u of g.units) if (u.alive) { u.pos.x += q.x - c.x; u.pos.z += q.z - c.z; }
  g.fixed = false; g.stay = false; g.anchor = { x: q.x, z: q.z };
  if (!K1226SK_OFF && (d > 30) !== !!g._sakiRun) { if (d > 30) { g._sakiV = g.speed; g.speed = 6; } else g.speed = g._sakiV; g._sakiRun = d > 30; }
  if (d > 3) { g.order = 'move'; g.dest = { x: q.x, z: q.z }; }
}
// K718 相馬 ①初陣の政宗を遠くから見る（12/25 21 UTC クラウドし・11/26 から台詞だけ）：政宗の手は始めの所の十四m 脇に湧き、
//   「遠くに見える馬印が若殿か」の台詞なのに本人のすぐ隣だった→政宗の手は始めの所から西へ四十m 先の浅瀬へ下る丘の肩に湧かせ
//   （開戦の休みの間、本人は五十〜六十m 後ろから若殿の背と名を見る。「遠くに見える馬印」の台詞の時 五十三m／前は十五m）。
//   兵は足さず・消さず・置き直さない（湧く所を替えただけ）。字・札は足さない。?e01tooku=0 で前
const E01TOOKU = !(typeof location !== 'undefined' && /[?&]e01tooku=0\b/.test(location.search));
// K718 相馬 ⑨退く敵を追いすぎない ⑩初陣終了（12/25 クラウドし）：砦を落として勝っても、残る相馬の兵はその場で斬り合いを続け、
//   伊達の組も追い掛けるまま＝「深追いするな、砦の前で止まれ」の台詞だけで、退く敵も止まる味方も見えなかった。
//   →勝った時、残る相馬の組は斬り合いを止めて隊のまま砦の裏（西）の野へ退き、伊達の組は槍を収めて砦の前（東の木戸の外）で止まる。
//   本人も的にさせない（戦は済んだ）。兵は消さず歩かせるだけ。字・札は足さない。?e01hiki=0 で前
const E01HIKI = !(typeof location !== 'undefined' && /[?&]e01hiki=0\b/.test(location.search));
function hikiStart(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!E01HIKI || F.e01hiki != null || !P) return;
  F.e01hiki = 0; F.e01tome = 0;
  // 早く勝って共通の逆寄せ（k780_jikan・「取って返して来るぞ」）が始まる時は、それを退けて本当に締まるまで待ってから退かせる
  const busy = () => { const A = rt._k780j; return !!(A && !A.done && (A.wave || A.gap != null) && !rt.over); };
  const go = () => { P.noTarget = true; hikiGroups(rt, P); const t0 = { n: 0 }, tk = () => { if (++t0.n > 20) return; hikiGroups(rt, P); rt.after(1, tk, true); }; rt.after(1, tk, true); };   // 勝った後に出てくる組も同じく退かせる
  const w = { n: 0 }, wt = () => { if (busy() && ++w.n < 900) { rt.after(1, wt, true); return; } go(); };
  rt.after(0.3, wt, true);
}
function hikiGroups(rt, P) {
  const F = rt.flags;
  const TX = TORIDE.x * W, TZ = TORIDE.z * W, gate = { x: TX + 14 + 16, z: TZ };   // 砦の東の木戸の外（伊達が止まる所）
  let k = F.e01tome || 0;
  for (const g of rt.army.groups) {
    if (g.civ || g.isPlayerSquad || g._e01h) continue;
    g._e01h = true; g.fire = false; g.focus = null; g.noEngage = true; g.peaceful = true;
    for (const u of g.units) if (u.alive && !u.isPlayer) { u.target = null; u.noTarget = true; u.pullUntil = 0; }
    if (!g.units.some((u) => u.alive && !u.fleeing)) continue;
    const c = g.center ? g.center() : g.anchor;
    if (g.team === P.team) {   // 伊達の組：砦より西へ出た組は木戸の外まで戻り、そこで止まる（追わない）
      g.fixed = false; g.stay = false;
      if (c && c.x < gate.x) { const q = { x: gate.x + 6 + (k % 3) * 7, z: TZ + ((k % 5) - 2) * 9 }; g.order = 'move'; g.dest = q; g.anchor = q; F.e01tome++; }
      else g.order = 'hold';
      k++; continue;
    }
    g.routed = false; g.march = true; g.noRun = true; g.order = 'move';
    g.dest = { x: -172 * W, z: Math.max(-120 * W, Math.min(120 * W, (c ? c.z : TZ) + (c && c.z < TZ ? -40 : 40) * W)) };
    F.e01hiki++;
  }
}
const F01ok = (rt) => rt.flags.e01hiki == null;   // 勝った後は政宗の手を先へ出さない（止まる）
const umaTick = (rt, dt) => { umaT(rt, dt, { wIn: WIND, wOut: WIND, cap0: 0.6 }); if (E01SAKI && F01ok(rt)) sakiTick(rt, dt); };
// K718/K655 11/27 クラウドか：「相馬の砦」の段の行き先（TORIDE）が柵も門も無い野だった→川の西の低い丘に、相馬の砦（柵の囲い・東の木戸・物見櫓二・逆茂木・幟）を置く。
//   手本：同じ頃の奥州の小さな境目の砦（伊具郡の小斎・金山の辺りの土の砦）の型＝柵と木戸と物見だけ。石垣・天守は出さない。広さは推。段の行き先と兵の湧きは柵の内か木戸の前に残す
function scene(rt) {
  const W_ = rt.world;
  try {
    const TX = TORIDE.x * W, TZ = TORIDE.z * W;   // 砦は倍の位置へ（砦そのものの大きさは変えない）
    const x0 = TX - 20, x1 = TX + 14, z0 = TZ - 18, z1 = TZ + 22;
    for (const seg of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, TZ - 3], [x1, TZ + 3, x1, z1]]) rt.scene.add(palisade(W_, seg, { solid: false, h: 2.6 }));
    rt.scene.add(kabukimon(W_, x1, TZ, 5.2, -Math.PI / 2, { doors: false }));
    for (const dz of [-9, 9]) rt.scene.add(yagura(W_, x1 - 3, TZ + dz, { kind: 'ro', rot: -Math.PI / 2 }));
    for (const dz of [-14, 14]) rt.scene.add(sakamogi(W_, x1 + 5, TZ + dz, Math.PI / 2, 8));
    for (const [dx, dz] of [[-6, -12], [-6, 16], [-16, 0], [6, -14], [6, 18]]) rt.scene.add(nobori(W_, TX + dx, TZ + dz, 'ashina', 5.5));
  } catch (e) { /* 砦が無くても戦は続ける */ }
}

export const e01_soma = lightBattle(wideCfg(W, {
  id: 'e01_soma',
  date: k1444s() ? '天正九年（1581）五月　陸奥国 伊具郡（相馬領の境）' : '天正十二年（1584）ごろ　春　陸奥国 相馬領（諸説）',
  intro: '伊達輝宗の軍に、まだ十五歳の政宗が付いた。初めての戦。川の向こうに相馬勢が構えている。',
  history: '伊達輝宗は相馬との争いの中で、嫡子の政宗を初陣に連れていったと伝わる（『性山公治家記録』）。初陣の戦の名と場所には諸説ある。政宗は馬印のそばで戦を学び、伊達の勢いはここから伸びていった。',
  sides: { a: { name: '伊達輝宗の軍', mon: 'date', faction: 'date' }, b: { name: '相馬義胤の軍', mon: 'ashina', faction: 'ashina' } },
  force: { a: 3000, b: 2000 },
  allyLook: DATE, foeLook: SOMA,
  playerTaken: 0.55,
  thick: true,
  allyDmg: 0.28,
  friendsSend: 0,
  minutes: 5,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: {
    // 12/20 全戦の改善候補（相馬攻め 0:01）：座標は K834 で倍にしたのに地面と動ける広さが元の 176m のままで、味方の騎馬の備が端の外（181,±20）に湧いていた。広さも同じ倍で掛ける
    groundHalf: Math.round(180 * W), moveLim: Math.round(176 * W),
    seed: 1584, time: 'day', fogFar: 420, sky: { wind: WIND, windStrength: 0.7 },
    river: RIVER.map(([x, z]) => [x * W, z * W]), riverW: 12, riverDepth: 0.5,
    hills: [[FORD.x + 40, 0, 60, 9], [150, -90, 60, 12], [-100, 150, 60, 10], [TORIDE.x - 4, TORIDE.z + 2, 44, 4]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),   // 11/27 クラウドか：砦の低い丘
    paths: [{ pts: [[140, 0], [60, 2], [20, 4], [-30, 0], [-90, 0]].map(([x, z]) => [x * W, z * W]), w: 3 }],
    groves: [{ x: 120, z: 110, r: 30, n: 26 }, { x: -60, z: -140, r: 34, n: 30 }],
    trees: 300, tufts: 2200,
  },
  allies: [
    { name: '伊達輝宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達輝宗'), uS(4), uA(8)] },
    { name: '伊達政宗の手', at: E01TOOKU ? { x: SPAWN.x - 40, z: SPAWN.z - 6 } : { x: SPAWN.x - 8, z: SPAWN.z - 12 }, list: [busho('伊達政宗'), uS(2), uA(10)] },
    { name: '鬼庭左月の手', at: { x: SPAWN.x - 10, z: SPAWN.z + 12 }, list: [busho('鬼庭良直'), uS(2), uA(10)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 20 }, list: [uS(1), uG(6)] },
  ],
  stepLimit: 90,   // 12/03 kaito2 毎時二（K582・1.11）：act bot --mobile 描かず 911秒＝長すぎ（川の先手の受けが上限無しで279秒）→上限の無い段は九十秒（寄せの数は同じ）
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('伊達の初陣', '父の輝宗に連れられ、若い政宗が戦を学ぶ')), dur: 12, heal: 0, say: [
      ['伊達輝宗', '政宗、初陣じゃ。急くな。まず馬印のそばで戦を見よ', 3.4],
      ['鬼庭左月', '若殿の馬印を離れるな。足軽は旗の後ろに付くものじゃ', 3.4],
      ['足軽', '遠くに見える馬印が若殿か。まだ幼さの残るお顔じゃ', 3.2]] },
    { kind: 'move', at: FORD, label: '浅瀬の手前', obj: '馬印を浅瀬の手前の丘へ進める', r: 12,
      say: [['鬼庭左月', 'ゆるりと進め。若殿の初陣、乱れては恥じゃ', 3.2]] },
    { kind: 'hold', at: FORD, label: '浅瀬の手前', obj: '川を渡ってくる相馬の先手を受け止める', r: 16, dur: 60,
      title: '相馬攻め', sub: '川を渡って相馬の先手が寄せる',
      say: [['組頭', '槍を揃えよ！　若殿が見ておられる！', 3]],
      waves: [
        { t: 6, say: ['相馬の侍', '伊達の若子が出たぞ！　討て！'], foes: [{ name: '相馬の先手', from: { x: FORD.x - 40, z: FORD.z }, list: [uS(2), uA(10)] }] },
        { t: 30, say: ['組頭', '新手じゃ！　馬印を守れ！'], foes: [{ name: '相馬の二の手', from: { x: FORD.x - 36, z: FORD.z + 14 }, list: [uS(2), uA(8)] }] }],
      reward: '相馬の先手を受け止めた' },
    // K652②（11/25 Sanae・10分）：川を渡る前に、中洲から撃つ相馬の鉄砲を払う（初陣の戦の細かい流れは諸説・推）
    { kind: 'fight', at: NAKASU, limit: 80, obj: '川を渡る前に、中洲から撃つ相馬の鉄砲を払う', title: '中洲の鉄砲', sub: '川の中洲から、相馬が撃ってくる',
      say: [['鬼庭左月', '中洲に鉄砲じゃ。あれを払わねば、若殿の馬印が渡れぬ', 3.2]],
      foes: [{ name: '中洲の相馬勢', from: { x: NAKASU.x - 16, z: NAKASU.z + 4 }, list: [uS(2), uA(10)] }, { name: '中洲の鉄砲', from: { x: NAKASU.x - 20, z: NAKASU.z - 10 }, list: [uS(1), uG(5)] }],
      reward: '中洲の相馬の鉄砲を払った' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    { kind: 'fight', at: FAR, limit: 80, obj: '馬印を押し出して、川向こうの相馬の本陣を崩す', title: '押し出し', sub: '政宗の馬印が川を渡る',
      say: [['伊達輝宗', '今じゃ！　政宗、旗を進めよ！', 3.2]],
      foes: [{ name: '相馬の本陣', from: { x: FAR.x - 6, z: FAR.z }, list: [busho('相馬義胤', { mustLive: false, invuln: false }), uS(3), uA(14)] },
        { name: '相馬の鉄砲', from: { x: FAR.x - 12, z: FAR.z + 14 }, list: [uS(1), uG(5)] }],
      reward: '相馬の本陣を崩した' },
    // K652⑥（11/26 クラウドわ）逸話の段：初陣の政宗は逸って前へ出過ぎ、老臣に止められたと伝わる（伝承・諸説・推）。本人が駆け付け、若殿の馬印に寄る相馬の伏せを斬り払う
    { kind: 'fight', at: HAYARI, limit: 70, obj: '前へ出過ぎた政宗の馬印へ駆け付け、寄る相馬の伏せを斬り払う', title: '若殿の逸り', sub: '政宗の馬印が、ひとりで先へ出過ぎた',
      say: [['鬼庭左月', '若殿が出過ぎじゃ！　誰か、馬印の脇を固めよ！', 3.2], ['伊達政宗', '退かぬ！　敵は目の前じゃ！', 2.8], ['組頭', '葦の中に伏せがおる！　若殿を守れ！', 3]],
      foes: [{ name: '相馬の伏せ', from: { x: HAYARI.x - 12, z: HAYARI.z - 10 }, list: [uS(2), uA(8)] }],
      reward: '若殿の馬印に寄る相馬の伏せを斬り払った' },
    { kind: 'hold', at: KAESHI, label: '相馬の取って返し', obj: '取って返す相馬の手を、馬印の前で受け止める', r: 16, dur: 40, limit: 80,
      title: '取って返し', sub: '退いた相馬が、もう一度寄せる',
      say: [['伊達輝宗', '政宗、退いた敵が返すのはよくある事じゃ。慌てるな', 3.2]],
      waves: [{ t: 6, say: ['相馬の侍', '若子の旗じゃ！　取って返せ！'], foes: [{ name: '相馬の取って返す手', from: { x: KAESHI.x - 36, z: KAESHI.z }, list: [uS(3), uA(12)] }] },
        { t: 20, say: ['組頭', '横からも来るぞ！'], foes: [{ name: '相馬の横の手', from: { x: KAESHI.x - 10, z: KAESHI.z + 36 }, list: [uS(2), uA(10), uG(2)] }] }],
      reward: '取って返す相馬の手を受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: FORD.x - 20, z: FORD.z + 20 }, obj: '浅瀬の手前の草むらで、伏せた相馬の弓を討つ', max: 100, limit: 60,
      say: [['組頭', '草に伏せがいる。槍を揃えよ', 3.2]],
      foes: [{ name: '相馬の弓', from: { x: FORD.x - 8, z: FORD.z + 8 }, list: [uS(2), uA(7), uB(1)] }],
      reward: '浅瀬の手前の弓を討った' },
    { kind: 'hold', at: { x: FORD.x - 50, z: FORD.z + 0 }, label: '川の向こうの', obj: '川の向こうの岸で、渡って来る相馬の足軽を受け止める', r: 16, dur: 30, limit: 60,
      say: [['見張り', '相馬が渡って来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '渡る相馬の足軽', from: { x: FORD.x - 38, z: FORD.z - 12 }, list: [uS(3), uA(6)] }] },
        { t: 15, foes: [{ name: '渡る相馬の足軽', from: { x: FORD.x - 64, z: FORD.z + 14 }, list: [uS(2), uA(7)] }] }],
      reward: '川の向こうの岸を守った' },
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。砦はもうすぐじゃ', 3]] },
    { kind: 'fight', at: { x: FORD.x - 110, z: FORD.z + 10 }, obj: '相馬の砦の口で、閉ざそうとする城兵を押し破る', max: 100, limit: 60,
      say: [['組頭', '門を閉じさせるな', 3.2]],
      foes: [{ name: '砦の相馬の兵', from: { x: FORD.x - 98, z: FORD.z - 2 }, list: [uS(2), uA(7), uB(1)] }],
      reward: '相馬の砦の口を破った' },
    { kind: 'fight', at: TORIDE, limit: 90, obj: '馬印を進めて、相馬の砦を落とす', title: '相馬の砦', sub: '初陣の最後に、砦の柵を破る',
      say: [['鬼庭左月', '若殿、砦が見えまする。あれを落とせば、初陣の手柄じゃ', 3.2]],
      foes: [{ name: '砦の相馬勢', from: { x: TORIDE.x + 8, z: TORIDE.z }, list: [uS(3), uA(9)] }, { name: '砦の鉄砲', from: { x: TORIDE.x - 6, z: TORIDE.z + 14 }, list: [uS(1), uG(4)] }],
      reward: '相馬の砦を落とした' },
  ],
  setup: scene,
  update: umaTick,
  win: {
    banner: '初陣、勝ち', sub: '相馬勢は引いた。政宗は馬印の勢いを知った', award: '初陣で馬印を押し出した',
    say: [['伊達輝宗', 'よう旗を進めた。それでよい', 3.2],
      ['鬼庭左月', '退く敵を追うな。深追いは初陣の恥じゃ。砦の前で止まれ', 3.2],
      ['伊達輝宗', '三年のうちに家を譲る。それまでに戦を覚えよ', 3.2], /* 12/25 K494：三年後（天正十二年）の家督 */ ['伊達政宗', '旗が前へ出ると、皆が付いてくる……', 3.2]],
  },
}));
e01_soma.camPull = 1.6;
{ const w0 = e01_soma.win; e01_soma.win = function (rt, ...a) { const r = w0.call(this, rt, ...a); try { hikiStart(rt); } catch (e) { console.warn(e); } return r; }; }
export default e01_soma;
deepDef('e01_soma', e01_soma);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_date.js（布陣の表）
