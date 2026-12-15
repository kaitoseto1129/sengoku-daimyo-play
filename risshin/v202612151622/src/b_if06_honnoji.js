// もしも編 六戦目「本能寺、信長の脱出」（天正十年〔1582〕六月二日・もしも）。軽い型（light_battle.js）。K664・K781・docs/chapter_if.md の頭の 6
//   史実：明智光秀の軍およそ一万三千が本能寺を囲み、信長は火の中で自害したとされる。信忠も二条御所で自害した。
//   もしも：信長が本能寺の裏手から抜け、二条御所の信忠と会い、京がふさがれる前に親子で東へ抜けようとする。
//   自分：信長の小姓の組の足軽（裏手の路地の案内）。光秀の動機は作中で決めつけない。勝ち負けは前もって決めない（遊び手の戦いぶりで決まる）。
//   出所：docs/requirements/本能寺、信長の脱出（もしも）_15分設計.md（布陣図 p-07・任務 M01〜M10）・prototype/tools/fujin_sat_if.py の if06。
// 作り（元の戦を使い回す・作り直さない）：織田編の本能寺（b_honnoji.js）の地面（京の碁盤の通り・寺の白砂の庭）を写し、
//   町屋・本能寺の境内・二条御所は honnoSceneBuild で建てる。向きも同じ：南西（−x・+z）に本能寺、北東（+x・−z）に二条御所。
//   要件書の「堀川」「鴨川」はこの戦場に無いので、寺の西の油小路から六角の通りを東へ、二条御所の西の門、東の町口へと、今ある通りで抜ける。12/08 クラウドし
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { honnoSceneBuild, honnoWorldLite, honnoGradeAt } from './b_honnoji.js';
import { isEn, addEn } from './i18n.js';

const ODA = { flag: 'oda', armor: 0x2c2c30 };
// 12/14 もしも編の係（act bot 二本とも〔直す前の版も〕表門の段で百秒の負け）：一番乗りの手は表門の外 (−20,50) から出て築地（x −31）の内へ入れず、本人は門の内で
//   二十秒より長く待つと「段の場に居た」に数えられず刻限で負けた → 門を破って入った所（築地の内 x −33）から出す。数・強さは同じ。?k1214if06=0 で前
const IFK06 = typeof location === 'undefined' || !/[?&]k1214if06=0\b/.test(location.search);
const AKECHI = { flag: 'akechi', armor: 0x24221f };
// 置き場（織田編の本能寺の物差し：寺の築地 x −151〜−31・z −16〜104、表門 (−31,50)、裏門 (−151,76)、
//   本堂 x −63〜−47 z 40〜52、二条御所 (54,−54) 半幅26・西の門 (28,−54)、通り x −164・−81・−22・27・81／z −27・27・81・117）
const SPAWN = { x: -40.5, z: 50.8 };       // 表庭（表門の内の西）
const GATE_IN = { x: -36, z: 50 };         // 表門の内
const HONDO = { x: -44, z: 46 };           // 本堂の東の縁
const URANIWA = { x: -78, z: 30 };         // 本堂の北西の裏手の庭（内塀 x −84 の東）
const UCHIBEI = { x: -80, z: 79 };         // 内塀の口（x −84・z 74〜84 の切れ目の東）
const URA = { x: -156, z: 76 };            // 裏門の外の土橋
const ABURA = { x: -164, z: -27 };         // 油小路と六角の辻
const ROKKAKU = { x: -60, z: -27 };        // 六角の通り
const TSUJI = { x: 27, z: -30 };           // 二条御所の南西の辻
const NIJO_W = { x: 25, z: -50 };          // 二条御所の西の門の前
const MACHIGUCHI = { x: 120, z: -27 };     // 東の町口

const OBJ = ['表門の内へ急ぎ、門の異変を確かめよ', '表門で明智の一番乗りを止めよ', '本堂で上様のそばにつき、入ってくる明智勢を防げ', '内塀の口へ上様を導け',
  '裏手の庭で、北の脇門から入った明智の手を払え', '方丈の脇を抜け、裏門を潜れ', '裏門の外の路地で、明智の追手を切り開け', '油小路を北へ抜けよ',
  '六角の通りで、行く手を塞ぐ明智の手を払え', '二条御所への辻を守り、明智の手を退けよ', '二条御所の西の門で信忠の兵と合流し、追ってきた明智勢を止めよ', '東の町口を塞ぐ明智の手を破れ'];
if (isEn()) addEn([
  ['本能寺、信長の脱出', 'Honno-ji: Nobunaga Escapes'], ['山城国 京 本能寺（もしも）', 'Honno-ji, Kyoto (What if)'],
  ['天正十年（1582）六月二日　夜明け前　山城国 京 本能寺（もしも）', 'Tensho 10 (1582), 6th month, 2nd day. Before dawn. Honno-ji, Kyoto (What if)'],
  ['織田の小姓衆', 'Oda pages'], ['明智の軍', 'Akechi army'],
  ...OBJ.map((t, i) => [t, ['Hurry to the main gate and see what is wrong', 'Stop the first Akechi men at the main gate', 'Stay by the lord in the main hall and hold off the Akechi', 'Lead the lord to the gap in the inner wall',
    'Drive off the Akechi who came in by the north gate', 'Pass the abbot\'s hall and go out the back gate', 'Cut through the pursuers in the lane outside the back gate', 'Go north along Aburanokoji',
    'Clear the Akechi blocking Rokkaku street', 'Hold the crossing to the Nijo palace', 'Join Nobutada\'s men at the west gate of Nijo and stop the pursuers', 'Break the Akechi holding the east gate of the town'][i]]),
]);

export const if06_honnoji = lightBattle({
  id: 'if06_honnoji',
  date: '天正十年（1582）六月二日　夜明け前　山城国 京 本能寺（もしも）',
  intro: '夜明け前の本能寺。門の外で鬨の声が上がる。桔梗の旗。上様のそばにいるのは、小姓衆と百ほどの供だけ。',
  history: '史実では、明智光秀の軍が本能寺を囲み、信長は火の中で自害したとされる。遺体は見つからなかった。信忠も二条御所で自害した。もしも信長が裏手から抜け、二条御所の信忠と会えたら。親子は京がふさがれる前に、東へ抜けられるのか。',
  sides: { a: { name: '織田の小姓衆', mon: 'oda', faction: 'oda' }, b: { name: '明智の軍', mon: 'akechi', faction: 'akechi' } },
  force: { a: 600, b: 13000 },   // 布陣図 p-07：織田方 本能寺 約100・二条 約500／明智方 およそ13,000
  allyLook: ODA, foeLook: AKECHI,
  thick: false,   // 型の厚み（三の手・新手）は +z から湧く。この戦の追手は段ごとに違う向きから来るので、波は段ごとに書く（if03・if05 と同じ）
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 100,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI / 2 },   // 東（+x）の表門を向く
  world: { seed: 1588 },   // 下で織田編の本能寺の地面に置き換える（if03 と同じ）
  allies: [
    { name: '織田信長の小姓衆', at: { x: HONDO.x - 2, z: HONDO.z + 2 }, list: [busho('織田信長'), busho('森蘭丸'), uS(3), uA(8)] },
    { name: '小姓の弓', at: { x: HONDO.x + 2, z: HONDO.z - 4 }, list: [uS(1), uB(5)] },
  ],
  steps: [
    { kind: 'rest', dur: 10, heal: 0, fn: (r) => r.after(2, () => r.banner('本能寺', '夜明け前。門の外に桔梗の旗')), say: [
      ['森蘭丸', '門の外が騒がしい。喧嘩か……いや、鬨の声じゃ', 3.4],
      ['組頭', '表門へ走れ。何が来たか確かめよ', 3]] },
    // M01
    { kind: 'move', at: GATE_IN, label: '表門の内', obj: OBJ[0], r: 8, max: 60,
      say: [['見張り', '水色の桔梗……明智の旗じゃ！', 3]] },
    // M02
    { kind: 'fight', at: GATE_IN, obj: OBJ[1], title: '一番乗り', sub: '明智の先手が門へ迫る', limit: 90,
      say: [['森蘭丸', '門を通すな！　上様のお支度の間を作れ！', 3.2], ['明智の侍', '一番乗りじゃ！　門を破れ！', 3]],
      foes: [{ name: '安田作兵衛の手', from: IFK06 ? { x: -33, z: 57 } : { x: -20, z: 50 }, list: [uS(3), uA(12)] },
        { name: '明智の弓', from: IFK06 ? { x: -33, z: 63 } : { x: -18, z: 60 }, list: [uS(1), uB(5)] }],
      later: [{ t: 40, say: ['見張り', '二の手が来る！'], foes: [{ name: '明智の先手の二の手', from: IFK06 ? { x: -33, z: 42 } : { x: -18, z: 42 }, list: [uS(2), uA(10)] }] }],
      reward: '表門で一番乗りを止めた' },
    // M03（見せ場：燃える本堂で、信長に槍を手渡す）
    { kind: 'hold', at: HONDO, label: '本堂の縁', obj: OBJ[2], r: 12, dur: 50, limit: 80, title: '本堂', sub: '明智勢が表庭へなだれ込む',
      say: [['織田信長', '是非に及ばず。槍を持て', 3], ['組頭', '槍じゃ！　上様に槍をお渡しせよ！', 3], ['森蘭丸', '上様のおそばを離れるな！', 3]],
      waves: [
        { t: 6, say: ['見張り', '門が破られた！'], foes: [{ name: '表庭へ入る明智勢', from: { x: -26, z: 50 }, list: [uS(3), uA(12)] }] },
        { t: 28, say: ['組頭', '鉄砲じゃ！　伏せよ！'], foes: [{ name: '明智の鉄砲', from: { x: -24, z: 58 }, list: [uS(1), uG(5)] }, { name: '明智の槍の二の手', from: { x: -24, z: 40 }, list: [uS(2), uA(8)] }] }],
      reward: '本堂で明智勢を押し返した' },
    { kind: 'rest', dur: 8, heal: 0.35, banner: ['火が回る', '本堂に火。上様を裏手へお連れする'], say: [
      ['森蘭丸', '上様、裏へ！　裏門の外の路地なら、まだ道がございます', 3.4],
      ['織田信長', '……行くぞ。信忠は二条におる', 3]] },
    // M04・M05（12/08 act bot：本堂の北の脇へ寄る段は行き先へ着けず落ちた→裏手の庭の斬り合いの段に寄せた。OBJ[3] は後の内塀の口に使う）
    { kind: 'fight', at: URANIWA, obj: OBJ[4], title: '裏手の庭', sub: '北の脇門から明智の手が入った', limit: 90,
      say: [['見張り', '北の脇門からも来た！', 3], ['森蘭丸', '道を開け！　上様が通る！', 3]],
      foes: [{ name: '北の脇門の明智の手', from: { x: -70, z: 6 }, list: [uS(2), uA(12)] }],
      later: [{ t: 36, say: ['組頭', '築地を越えて来る！'], foes: [{ name: '築地を越えた明智の兵', from: { x: -66, z: -6 }, list: [uS(2), uA(8)] }] }],
      reward: '裏手の庭の明智の手を払った' },
    // M06
    //   12/08 act bot：寺の中には内塀（x −84・口は z 74〜84）があり、裏手の庭から裏門へ真っ直ぐ向かうと塀に掛かって止まった→先に内塀の口へ寄る
    { kind: 'move', at: UCHIBEI, label: '内塀の口', obj: OBJ[3], r: 6, max: 70,
      say: [['組頭', '内塀の口じゃ。ここを抜ければ裏門は近い', 3]] },
    //   12/08 act bot：方丈の脇で着いたと見ると、裏門の段を築地の内から斬り合って済ませ、油小路へ出られず寺の中を迷った→行き先は裏門の外の土橋（門を潜って着く）
    { kind: 'move', at: URA, label: '裏門', obj: OBJ[5], r: 5, max: 90,
      say: [['組頭', '方丈の脇を抜けて裏門へ。足を止めるな', 3]] },
    // M07
    { kind: 'fight', at: URA, obj: OBJ[6], title: '裏門', sub: '裏門の外の路地にも追手', limit: 90,
      say: [['見張り', '路地に明智の兵！', 3], ['織田信長', '斬り抜けよ', 2.6]],
      foes: [{ name: '油小路の明智の手', from: { x: -168, z: 92 }, list: [uS(2), uA(12)] },
        { name: '路地の明智の鉄砲', from: { x: -170, z: 62 }, list: [uS(1), uG(4)] }],
      later: [{ t: 40, say: ['組頭', '南から斎藤の手が来る！'], foes: [{ name: '斎藤利三の追手', from: { x: -166, z: 108 }, list: [uS(2), uA(10)] }] }],
      reward: '裏門の外の路地を切り開いた' },
    // M08
    { kind: 'move', at: ABURA, label: '油小路と六角の辻', obj: OBJ[7], r: 12, max: 90,
      say: [['組頭', '町家の軒の下を行け。松明を避けよ', 3.2], ['森蘭丸', '二条の御所はこの先、東じゃ', 3]] },
    // M09
    { kind: 'fight', at: ROKKAKU, obj: OBJ[8], title: '六角の通り', sub: '行く手に明智の手', limit: 90,
      say: [['見張り', '通りの先に桔梗の旗！', 3], ['組頭', '待てば囲まれる。押し通れ！', 3]],
      foes: [{ name: '六角の明智の手', from: { x: -40, z: -30 }, list: [uS(3), uA(12)] }],
      later: [{ t: 38, say: ['見張り', '後ろから追って来る！'], foes: [{ name: '後ろの追手', from: { x: -100, z: -24 }, list: [uS(2), uA(10)] }] }],
      reward: '六角の通りを押し通った' },
    // M10
    { kind: 'fight', at: TSUJI, obj: OBJ[9], title: '二条への辻', sub: '二条御所へ寄せる明智の手', limit: 90,
      say: [['見張り', '二条御所が囲まれかけている！', 3], ['森蘭丸', '辻を取れ！　御所へ入る道を開けよ', 3]],
      foes: [{ name: '二条へ寄せる明智光忠の手', from: { x: 40, z: -20 }, list: [uS(3), uA(12)] }],
      later: [{ t: 36, say: ['組頭', '南の通りからも来る！'], foes: [{ name: '明智の新手', from: { x: 22, z: -8 }, list: [uS(2), uA(9), uB(2)] }] }],
      reward: '二条御所への辻を守った' },
    // M11（転換の山：親子の合流）
    { kind: 'hold', at: NIJO_W, label: '二条御所の西の門', obj: OBJ[10], r: 14, dur: 55, limit: 90, title: '二条御所', sub: '信忠の兵が門を開ける',
      say: [['織田信忠', '父上……！　ご無事で', 3], ['織田信長', '話は後じゃ。京を出るぞ', 3], ['村井貞勝', '門はわしらが支えまする。隊列を組み直されよ', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '追手が来た！'], foes: [{ name: '追ってきた明智勢', from: { x: 26, z: -18 }, list: [uS(3), uA(14)] }] },
        { t: 32, say: ['組頭', '北の通りからも寄せる！'], foes: [{ name: '明智の寄せの二の手', from: { x: 22, z: -90 }, list: [uS(2), uA(12)] }] }],
      reward: '二条御所の西の門で追手を止めた' },
    // M12（締め：東の町口）
    { kind: 'fight', at: MACHIGUCHI, obj: OBJ[11], title: '東の町口', sub: '明智の手が先回りしている', limit: 100,
      say: [['織田信忠', '東の町口を抜ければ、近江への道じゃ', 3.2], ['明智の侍', '一人も京から出すな！', 3]],
      foes: [{ name: '町口の明智の手', from: { x: 140, z: -24 }, list: [uS(3), uA(12)] },
        { name: '町口の明智の鉄砲', from: { x: 144, z: -34 }, list: [uS(1), uG(5)] }],
      later: [{ t: 38, say: ['見張り', '後ろから松明が迫る！'], foes: [{ name: '後ろの明智の追手', from: { x: 80, z: -30 }, list: [uS(2), uA(10)] }] }],
      reward: '東の町口を抜けた' },
  ],
  win: {
    banner: '京を抜けた', sub: '信長と信忠の親子は東の町口を抜け、近江への道を行く', award: '本能寺から上様を導き、京を抜けた',
    say: [['織田信長', '……生きておるか。ようやった', 3.2],
      ['組頭', '京の火が遠くなる。夜が明けるぞ', 3.0]],
  },
});
// K780 の終の逆寄せ（取って返す新手）は、本人の西（来た道）の四十m 先から立てる
if06_honnoji.k780WavePlace = (rt, p) => ({ x: p.x - 40, z: p.z });
// 織田編の本能寺の地面・通り・寺の庭をそのまま使う（getter も写すため descriptor ごと・moveWay は写さない）
if06_honnoji.world = honnoWorldLite();
if06_honnoji.world.time = 'night';
{ const s0 = if06_honnoji.setup; if06_honnoji.setup = function* (rt) {
  try { yield* honnoSceneBuild(rt); } catch (e) { console.warn('if06 寺と御所', e); }
  yield;
  if (s0) { const g = s0.call(this, rt); if (g && typeof g.next === 'function') yield* g; }
  // 12/15 kaito の本能寺の手本：抜け出す背に燃える本堂（本堂の南の軒の火二つと煙の柱一本・形は共通の火）。?hg1215=0 で前
  if (!(typeof location !== 'undefined' && /[?&]hg1215=0(&|$)/.test(location.search))) {
    try { const W = rt.world; W.addFire(-58, 52.5, { size: 1.8, h: 0.4 }); W.addFire(-50, 52.5, { size: 1.5, h: 0.4 }); W.addSmokeColumn?.(-55, 7, 46, { size: 1.8 }); } catch (e) { /* 火を置けない時はそのまま */ }
  }
}; }
{ const u1 = if06_honnoji.update; if06_honnoji.update = function (rt, dt) {
  u1?.call(this, rt, dt);
  // 寺に居る間は燃える本堂の橙の照り返し、寺から離れるほど夜明け前の青へ（本能寺の築地 x −151〜−31・z −16〜104）
  const p = rt.player?.u?.pos; if (!p) return;
  const dx = Math.max(0, -151 - p.x, p.x + 31), dz = Math.max(0, -16 - p.z, p.z - 104);
  honnoGradeAt(rt.world, Math.max(0.15, 0.7 - Math.hypot(dx, dz) / 160));
}; }
// 12/08 act bot：裏手の庭の段の後、本人が表門の内に残った前の段の寄せ（表庭へ入る明智勢）と築地ぎわで斬り合い続け、方丈の脇へ行けずに
//   「持ち場の務めを果たせず」で負けた → 段が進んだら、今の段に無い段の寄せの残りを崩して退かせる（if15 と同じ手。表の備〔fujin_layout〕と数・強さは変えない）
{ const names = (st) => [...(st.foes || []), ...(st.waves || []).flatMap((w) => w.foes || []), ...(st.later || []).flatMap((w) => w.foes || [])].map((f) => f.name);
  const ALL = new Set((if06_honnoji.lightSteps || []).flatMap(names));
  const u0 = if06_honnoji.update; if06_honnoji.update = function (rt, dt) {
    u0?.call(this, rt, dt);
    const F = rt.flags;
    if ((F._if06R = (F._if06R || 0) - dt) > 0 || F.ending) return;
    F._if06R = 1;
    const st = F.dp?.cur?.s; if (!st) return;
    const now = new Set(names(st));
    for (const g of rt.army?.groups || []) {
      if (g.team === rt.player?.u?.team || !g.count || g.routed || !ALL.has(g.name) || now.has(g.name)) continue;
      g.routed = true; g.morale = 0; g.order = 'retreat'; g.aggro = 0;
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.bind = null; }
    }
  };
}
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if06_honnoji, [['本能寺の本堂', HONDO], ['裏門', URA], ['六角の通り', ROKKAKU], ['二条御所', NIJO_W], ['東の町口', MACHIGUCHI]]);
export default if06_honnoji;
