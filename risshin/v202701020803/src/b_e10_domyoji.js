// 伊達家編 十戦目「道明寺の戦い（大坂夏の陣）」（慶長二十年〔1615〕五月六日）。軽い型（light_battle.js）。紙は docs/house_date.md ①②④・docs/fujin/e10_domyoji.md
//   徳川編の道明寺（b_k13_domyoji.js・docs/fujin/k13_domyoji.md）の戦場を、伊達の側から遊ぶ物（K651）。濃い霧の朝
//   片倉重綱の鉄砲騎馬隊が、小松山を下った後藤又兵衛の隊と当たる。伊達約1万・後藤約2,800（通説・本の通り）。出所：『貞山公治家記録』（B）・『大坂御陣覚書』（B）
//   仕組み「馬印の勢い」は date_uma.js（共通）。年を取った政宗の最後の戦＝若さの続き（遅れて来た男）：旗は前へ出すが、馬上の鉄砲の足で押す
import { lightBattle, uS, uA, uG, busho } from './light_battle.js';
import { nobori } from './props.js';
import { dress } from './b_k_help.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { umaTick as umaT } from './date_uma.js';
import { takatoMemCap } from './takato/memcap.js';   // K659：携帯の本物の兵の上限
import { isTouch as E10_TOUCH } from './touch.js';
import { domyojiField, DOMYOJI_WORLD, DOMYOJI_TIMESLIP, DOMYOJI_AT, DOMYOJI_ARMY } from './b_k13_domyoji.js';   // K651：徳川編の道明寺の戦場をそのまま使う（素材は写さない）
// 11/25 K651（kaito「立場を入れ替えるだけでできる戦は全部の家でそうする」）：前の別の戦場（b_domyoji.js を手で写した丘と川）をやめ、
//   徳川編 k13 の道明寺（小松山・石川・道明寺の野・誉田八幡・忠輝の陣）を domyojiField で建てる。伊達勢は水野の先手と同じ大和口（東）から寄せる。
//   行き先は道明寺の物差し（DOMYOJI_AT）で置く

const DATE = { flag: 'date', armor: 0x1c1a18 };
const GOTO = { flag: 'toyotomi', armor: 0x2a2624, lace: 0x5a2a1c };
// 12/23 クラウドし（K718 見せ場「赤い真田勢の旗が現れる」）：前は真田の手が後藤と同じ豊臣の黒い具足・豊臣の旗で、せり上がる真田の幟十二本は
//   誉田の 52m 西の地に刺してあった。12/04 の決まり（orphan_flags.js K2「旗は必ず人とセット」）で同じ家の持ち手が 9m 内にいない幟は隠すので、
//   十二本とも一度も見えていなかった（描くまま 誉田の段で幟の 25m 前から撮っても 0 本）。真田の手を徳川編 k13 と同じ赤備え（六文銭の旗）にし、
//   幟は真田の手が着いた時にその兵の所へ立てる（持ち手が付いて歩く）。?k718sn=0 で前
const K718SN = !/[?&]k718sn=0(&|$)/.test(globalThis.location?.search || '');
const SANADA = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };
const AT = DOMYOJI_AT;
const SPAWN = { x: AT.start.x + 22, z: AT.start.z + 12 };   // 大和口の伊達勢（水野の先手の後ろ・東）
const KOMA = AT.top;                                        // 小松山の頂（後藤又兵衛）
const FOOT = { x: AT.slope.x + 8, z: AT.slope.z + 6 };      // 小松山の東の麓
const NOGAWA = AT.nogawa;                                    // 道明寺の野（薄田兼相・K652②）
const HONDA = { x: AT.honda.x + 14, z: AT.honda.z - 6 };     // 誉田の手前（真田・毛利が着いた所・K652②）
const WIND = [0.3, 0.1];
// 12/24 クラウドし（K718 紙 date15_spec 15 ⑨「伊達勢が再布陣」・伊達隊の特徴「騎馬＋鉄砲＋足軽の連携」）：石川の渡しの段（段7）に入っても、
//   伊達の四つの備は散ったまま（描かずの act bot 328秒：政宗の旗本は大和口に置いたまま本人の 318m 東・成実の手 66m・鉄砲衆 33m・片倉 13m）で、
//   渡しで並び直す絵が無かった→渡しの段の間だけ、一秒ごとに渡しの東の岸へ横一列に並べ直す（前に鉄砲衆、その後ろに成実の足軽、北の脇に片倉の騎馬、
//   後ろに政宗の旗本）。百二十m より離れた備は岸の四十m 後ろへ置き直して歩かせる（目の前では飛ばさない）。段が済むと旗本は大和口の陣へ戻る。?e10jin=0 で前
const E10JIN = !/[?&]e10jin=0(&|$)/.test(globalThis.location?.search || '');
const FORD = { x: AT.ishiX + 14, z: 4 };
const JIN = [[22, 0], [8, -18], [10, 2], [3, 2]];   // allies の順（旗本・片倉・成実・鉄砲衆）の渡しからの東（x）と南北（z）
function saifujin(rt, dt) {
  const F = rt.flags; if ((F.e10jw = (F.e10jw || 0) - (dt || 0)) > 0) return; F.e10jw = 1;
  const A = F.allies || [], st = F.step ?? 0, p = rt.player?.u?.pos;
  if (st === 6 && p && !F.ending && !rt.over) {
    F.e10jin = 1;
    for (let i = 0; i < JIN.length; i++) {
      const g = A[i]; if (!g || !g.units?.some((u) => u.alive)) continue;
      const q = { x: FORD.x + JIN[i][0], z: FORD.z + JIN[i][1] }, c = g.center?.(); if (!c) continue;
      const d = Math.hypot(c.x - q.x, c.z - q.z);
      if (d > 120 && Math.hypot(c.x - p.x, c.z - p.z) > 60) { const o = { x: q.x + 40 - c.x, z: q.z - c.z }; for (const u of g.units) if (u.alive) { u.pos.x += o.x; u.pos.z += o.z; } }
      if (g._e10fx === undefined) g._e10fx = !!g.fixed;
      g.fixed = true; g.stay = false; g.formation = 'line'; g.anchor = { x: q.x, z: q.z };   // fixed＝馬印の付いて来る手（date_uma.js）に引かれない。動かすのは move の時だけ
      if (d > 3) { g.order = 'move'; g.dest = { x: q.x, z: q.z }; } else { g.order = 'hold'; g.facing = -Math.PI / 2; }
    }
  } else if (st >= 7 && F.e10jin === 1) {
    F.e10jin = 2;
    for (const g of A) if (g && g._e10fx !== undefined) { g.fixed = g._e10fx; delete g._e10fx; }
    const g = A[0]; if (g) { g.order = 'move'; g.dest = { x: SPAWN.x + 12, z: SPAWN.z - 10 }; g.anchor = { ...g.dest }; }
  }
}
// 12/25 クラウドし（K718 紙 date15_spec 15 ⑤「又兵衛勢が山上で粘る」⑥「後藤又兵衛討死」）：前は小松山の段で又兵衛が討たれても何も起きず、
//   旗本は崩れるまで斬り合い、討死は戦の最後（大和口の陣の後）の勝ちの台詞「又兵衛殿、討死とのこと」で一言だけ出た（筋が逆さ）。
//   →又兵衛が倒れたその時に「討ち取ったり」の声と旗本の嘆きを出し、残る旗本は斬り合いを止めて小松山の西の斜面（石川の方）へ崩れて退く
//   （後藤の鉄砲はそのまま撃ち続ける＝段の残りは本人が崩す。兵は消さず走らせるだけ）。又兵衛が討たれるまでは旗本は山の上に踏み止まる。
//   勝ちの台詞は締めの事に替える。?e10goto=0 で前
const E10GOTO = !/[?&]e10goto=0(&|$)/.test(globalThis.location?.search || '');
const GOTO_NIGE = { x: KOMA.x - 70, z: KOMA.z + 10 };   // 小松山の西の斜面の下（石川の方・道明寺の野の手前）
function gotoTick(rt) {
  const F = rt.flags; if (F._e10gE || !rt.army) return;
  if ((F._e10gN = (F._e10gN || 0) - 1) > 0) return; F._e10gN = 6;
  const g = rt.army.groups.find((x) => x.name === '後藤又兵衛の旗本' && x.units?.length);
  if (!g) { if ((F.step ?? 0) > 2) F._e10gE = true; return; }
  //   討たれた将は組の兵の並びから抜かれるので、初めに見つけた又兵衛を覚えておき、倒れたか並びから抜けたら討死とみなす
  const M = F._e10gM || (F._e10gM = g.units.find((u) => u.name === '後藤又兵衛' || u.type === 'busho'));
  if (!M) return;
  const dead = !M.alive || M.gone || !g.units.includes(M);
  if (!dead && !F._e10gT) {   // ⑤ 討たれるまでは山の上（頂の二十m 内）に踏み止まる＝崩れて走らない
    if (!F._e10gS) { F._e10gS = 1; g.noRout = true; }
    return;
  }
  if (F._e10gT) return;
  F._e10gT = rt.t; F._e10gE = true; g.noRout = false;
  const ys = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer);
  for (const u of ys) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; u.routIn = Math.random() * 0.8; }
  g.routed = true; g.order = 'flee'; g.noRally = true; g.fleeSet = true; g.dest = null; g.path = null; g.focus = null; g.fire = false;
  const c = g.center?.() || KOMA, dx = GOTO_NIGE.x - c.x, dz = GOTO_NIGE.z - c.z, l = Math.hypot(dx, dz) || 1; g.fleeDir = { x: dx / l, z: dz / l };
  for (const u of ys) u.moraleFleeDir = { x: dx / l, z: dz / l };
  F.e10gotoN = ys.length;
  rt.after(0.2, () => rt.say('伊達の侍', '後藤又兵衛、討ち取ったり！', 2.8), true);
  rt.after(3.2, () => rt.say('後藤の侍', '殿が……又兵衛殿が討たれた！　山を下りよ！', 3), true);
  rt.after(6.6, () => rt.say('片倉重綱', '又兵衛殿、小松山に散られたか。まだ鉄砲が残っておる、崩せ', 3.4), true);
}
const umaTick = (rt, dt) => { umaT(rt, dt, { wIn: WIND, wOut: WIND, cap0: 1 }); rt.flags.e10ford = FORD; if (E10JIN) saifujin(rt, dt); if (E10GOTO) gotoTick(rt); };

export const e10_domyoji = lightBattle({
  id: 'e10_domyoji',
  date: '慶長二十年（1615）五月六日　霧の朝　河内国 道明寺',
  intro: '大坂夏の陣。霧の中、大和口から出た伊達勢の先頭に、片倉重綱の鉄砲騎馬隊が立つ。小松山には後藤又兵衛が待つ。',
  history: '慶長二十年（元和元年）五月六日、河内の道明寺で、後藤又兵衛の隊は濃い霧の朝に小松山へ登った。大和口から進んだ徳川方の先手のうち、伊達政宗の隊では片倉重綱の鉄砲騎馬隊が後藤隊を破った。又兵衛はここで討死した（『貞山公治家記録』・『大坂御陣覚書』）。数は通説で、伊達約一万・後藤約二千八百。',
  sides: { a: { name: '伊達政宗の軍', mon: 'date', faction: 'date' }, b: { name: '後藤又兵衛の隊', mon: 'toyotomi', faction: 'toyotomi' } },
  force: { a: 10000, b: 2800 },
  allyLook: DATE, foeLook: GOTO,
  playerTaken: 0.55,
  thick: true,
  allyDmg: 0.3,
  friendsSend: 0,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: { seed: 1615 },   // 下で徳川編の道明寺の world に置き換える（K651）

  allies: [
    { name: '伊達政宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達政宗'), uS(6), uA(10)] },
    { name: '片倉重綱の鉄砲騎馬隊', at: { x: SPAWN.x - 8, z: SPAWN.z - 14 }, list: [busho('片倉重綱'), { type: 'cavalry', n: 6 }, uG(10)] },
    { name: '伊達成実の手', at: { x: SPAWN.x - 8, z: SPAWN.z + 14 }, list: [busho('伊達成実'), uS(2), uA(14)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 24 }, list: [uS(1), uG(8)] },
  ],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('濃い霧の朝', '霧の中を後藤又兵衛の隊が小松山へ登る')), dur: 12, heal: 0, say: [
      ['片倉重綱', '殿、霧が濃うございます。後藤は小松山に上ったとの知らせ', 3.4],
      ['伊達政宗', '遅れて来た身じゃ。ここで働かねば、いつ働く', 3.4]] },
    { kind: 'move', at: FOOT, label: '小松山の麓', obj: '霧の中を、小松山の東の麓まで進む', r: 14,
      say: [['片倉重綱', '足元に気を付けよ。石川の向こうは見えませぬ', 3.2]] },
    { kind: 'hold', at: FOOT, label: '小松山の麓', obj: '小松山を下る後藤の先手を受け止める', r: 16, dur: 60,
      title: '道明寺', sub: '霧の中、後藤又兵衛の隊が駆け下りる',
      say: [['組頭', '山から来るぞ！　槍を揃えよ！', 3]],
      waves: [
        { t: 6, say: ['後藤の侍', '又兵衛殿に続け！　伊達を押し返せ！'], foes: [{ name: '後藤の先手', from: { x: KOMA.x + 24, z: KOMA.z + 4 }, list: [uS(3), uA(14)] }] },
        { t: 30, say: ['組頭', '新手じゃ！　霧の中でも退くな！'], foes: [{ name: '山田外記の組', from: { x: KOMA.x + 20, z: KOMA.z - 14 }, list: [uS(2), uA(12), uG(2)] }] }],
      reward: '後藤の先手を受け止めた' },
    { kind: 'fight', at: KOMA, limit: 130, obj: '片倉の鉄砲騎馬隊と共に、小松山の後藤又兵衛を崩す', title: '鉄砲騎馬隊', sub: '馬上の鉄砲が霧を割る',
      say: [['片倉重綱', '鉄砲騎馬隊、前へ！　馬上から撃て！', 3.2], ['伊達政宗', '旗を進めよ！　後藤を破る', 3]],
      foes: [{ name: '後藤又兵衛の旗本', from: { x: KOMA.x - 4, z: KOMA.z }, list: [busho('後藤又兵衛', { mustLive: false, invuln: false }), uS(4), uA(16)] },
        { name: '後藤の鉄砲', from: { x: KOMA.x - 6, z: KOMA.z + 14 }, list: [uS(1), uG(5)] }],
      reward: '小松山の後藤隊を崩した' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    // K652②（11/25 Sanae・10分）：後藤が討たれた後、石川を渡った道明寺の野で薄田兼相らが戦い、討たれた（『大坂御陣覚書』B）
    { kind: 'fight', at: NOGAWA, limit: 120, obj: '石川を渡り、道明寺の野の薄田兼相の手を崩す', title: '道明寺の野', sub: '遅れて着いた大坂方が、石川の向こうで戦う',
      say: [['片倉重綱', '石川の向こうに薄田の旗！　遅れて着いた大坂方じゃ', 3.2], ['伊達政宗', '浅瀬を渡れ。勢いのあるうちに押せ', 3]],
      foes: [{ name: '薄田兼相の手', from: { x: NOGAWA.x - 8, z: NOGAWA.z + 6 }, list: [busho('薄田兼相', { mustLive: false, invuln: false }), uS(3), uA(14)] }, { name: '大坂方の鉄砲', from: { x: NOGAWA.x - 14, z: NOGAWA.z - 12 }, list: [uS(1), uG(5)] }],
      reward: '道明寺の野で薄田兼相の手を崩した' },
    // K652②：誉田の辺りで真田信繁の手が着き、片倉の手を押し返した。伊達勢は追えず、真田は殿を務めて退いた（『大坂御陣覚書』B）
    { kind: 'hold', at: HONDA, label: '誉田の手前', obj: '誉田から押し返して来る真田信繁の手を受け止める', r: 16, dur: 60, limit: 110,
      title: '真田の手', sub: '赤い具足の真田勢が、誉田から寄せる',
      say: [['片倉重綱', '赤備えじゃ！　真田が着いたぞ！', 3.2], ['伊達政宗', '真田か。これは手強い。馬印のそばで受けよ', 3.2]],
      waves: [{ t: 6, say: ['真田信繁', '伊達の鉄砲騎馬、ここで止める！'], foes: [{ name: '真田信繁の手', from: { x: HONDA.x - 30, z: HONDA.z + 20 }, list: K718SN ? dress([busho('真田信繁'), uS(3), uA(14)], SANADA) : [busho('真田信繁'), uS(3), uA(14)] }] },
        { t: 30, say: ['組頭', '毛利勝永の手も来る！'], foes: [{ name: '毛利勝永の手', from: { x: HONDA.x - 34, z: HONDA.z - 10 }, list: [uS(2), uA(12), uG(3)] }] }],
      reward: '誉田の手前で真田の押し返しを受け止めた' },
    // K674（11/26・一戦10任務）：真田・毛利の押し返しの後、伊達勢は石川の西で立て直し、追う大坂方を止めつつ退いた（『大坂御陣覚書』B）
    fightS({ x: HONDA.x + 10, z: HONDA.z + 24 }, '誉田の八幡の前で、毛利勝永の鉄砲衆を討つ', '誉田の鉄砲', '八幡の前に大坂方の鉄砲が並ぶ', [['片倉重綱', '八幡の前じゃ。鉄砲が並んでおる。散って寄れ', 3.2]],
      [foe('毛利の鉄砲衆', HONDA.x - 6, HONDA.z + 40, [uS(1), uG(8)]), foe('毛利の足軽', HONDA.x - 20, HONDA.z + 30, [uS(2), uA(10)])], { reward: '誉田の鉄砲衆を討った', limit: 100 }),
    restS([['組頭', '真田の手が追って来る。石川の渡しまで退いて立て直す', 3.2]]),
    holdS({ x: AT.ishiX + 14, z: 4 }, '石川の渡し', '石川の渡しで、追って来る大坂方を受け止める', '石川の渡し', '大坂方が浅瀬を追う', [['伊達政宗', '渡しで止めよ。足を取られるな', 3]],
      [wave(2, '大坂方の侍', '伊達を逃がすな！　浅瀬で討て！', [foe('追う大坂方', AT.ishiX - 20, -10, [uS(2), uA(12)])]), wave(30, '大坂方の侍', '騎馬も渡れ！', [foe('追う大坂の騎馬', AT.ishiX - 26, 16, [{ type: 'cavalry', n: 4 }, uS(1), uA(6)])])], { dur: 55, limit: 100, reward: '石川の渡しで追手を受け止めた' }),
    moveS({ x: SPAWN.x - 40, z: SPAWN.z - 6 }, '大和口', '大和口まで退き、水野の備の後ろへ付く', [['片倉重綱', '殿、大和口まで退きましょう。水野殿の備が待っておる', 3.2]]),
    fightS({ x: SPAWN.x - 30, z: SPAWN.z + 10 }, '大和口で、退く伊達勢に追いすがる大坂方の先手を討つ', '大和口の殿', '大坂方が退く伊達勢を追う', [['組頭', '追いついて来た！　殿をつとめよ！', 3]],
      [foe('大坂方の先手', SPAWN.x - 70, SPAWN.z + 8, [uS(2), uA(12), uG(2)])], { reward: '大和口で追いすがる先手を討った', limit: 100 }),
    holdS({ x: SPAWN.x - 6, z: SPAWN.z - 2 }, '大和口の陣', '大和口の陣で、日の暮れまで備えを固める', '大和口の陣', '陣を固めて夜を迎える', [['伊達政宗', '今日はここまでじゃ。陣を固めよ', 3]],
      [wave(2, '大坂方の侍', '最後に一太刀！', [foe('大坂方の殿', SPAWN.x - 60, SPAWN.z - 14, [uS(2), uA(10)])])], { dur: 40, limit: 90, reward: '大和口の陣を固めた' }),
  ],
  // K651：徳川編の道明寺の濃い霧（見通し五十歩）を晴らす（徳川編の update と同じ速さ）
  // K718（11/27 クラウドす・紙 date15_spec ⑦⑧と見せ場「霧が薄れる。山の向こうから赤い真田勢の旗が現れる」）：
  //   前は rt.world.fogFar（無い値）を見ていて霧が一度も晴れなかった（霧は rt.world.def.fogFar・world_update.js）。
  //   ①〜⑥（麓の受け・小松山の後藤）は濃い霧のまま、後藤を崩した後（段3 道明寺の野から）に晴らす。
  //   誉田の段（段4）に入ったら、誉田の向こうの丘の陰から真田の赤い幟の列が十二本、八秒かけてせり上がる（形は props.js の幟の束）
  update(rt, dt) {
    umaTick(rt, dt);
    // K659（11/30 stall_kick 係 Mac）：携帯の一秒ごとの数えで 1〜300秒ずっと 262〜292（徳川編 k13 の布陣を同じ数で置くが、k13 の上限の手は e10 では回らない）。
    //   k13 と同じ形：半秒ごとに数え、250 を越えたらその場で共通の上限（見えない所の待つ組・埋めの『寄せ手の後備え』・逃げた組の名の無い徒の兵だけ）を回す。パソコンは変えない
    //   12/01 stall_kick 係 Mac（K659 引き継ぎ）：上の手だけでは一秒ごとの数えで 1〜156秒に 251〜268 が 88〜120秒残った（越えの中身は本人の七〜九十七m に
    //   見えて立つ『大和口の寄せ手の後備え』七〜十二人組 十六組。見える所なので共通の外しは手を出せない）。携帯だけ、後備えの組が出た最初のコマ（まだ一度も描かれていない時）に
    //   名の無い徒の兵を半分（三人は残す）にして置く。名のある将・旗・馬は残す。パソコンは変えない
    let e10N = 0; if (E10_TOUCH) for (const u of rt.army?.units || []) if (u.alive && !u.gone && u.type !== 'porter') e10N++;
    if (E10_TOUCH) for (const g of rt.army?.groups || []) {
      //   組の兵は遅れて足される（一つ目のコマで半分にしても後から十二人に戻った）ので、組の兵の数が増えたコマごとに、その時に出た新しい兵だけを外す
      //   半分にした後も 2〜90秒に 254〜265（本人の二十〜六十m に立つ徳川の大きい備 水野・本多・松倉・松平忠明・松平忠輝 計百人余り）→その五つは出る時に四分の三に（伊達の備は減らさない）
      //   それでも 30秒 263・54秒 262・84秒 277（後藤の先手・後藤又兵衛の旗本・三の手・鉄砲 三十余りが一度に着く）→ほかの組も、出たコマに 250 を越えていれば
      //   越えた分だけその組の新しい名の無い徒の兵を外す（組の半分・三人は残す。本人の組は触らない）。半分を残すと越えが残る（84〜96秒 251〜262）ので、着く分の余りを見て 235 から外し、
      //   共通の上限も k13 の先空けと同じく下げて（240 では 84秒の後藤勢と本人の組の足し 十九人で 259）225 にし、見えない所の待つ組から先に空けておく
      if (!g.units || g.isPlayerSquad || g.units.length <= (g._e10T || 0)) continue;
      const nm = g.name || g.label || '', mine = g.team === 0 || g.team == null, ato = mine && /寄せ手の後備え/.test(nm), toku = mine && !ato && /^(水野勝成の先手|本多忠政の隊|松倉重政・奥田忠次の先手|松平忠明の隊|松平忠輝の旗本)$/.test(nm);
      const from = g._e10T || 0; g._e10T = g.units.length;
      if (!(ato || toku) && e10N <= 235) continue;
      const us = g.units.filter((u) => u.alive && !u.gone), keepN = Math.max(3, Math.ceil(g.units.length * (ato ? 0.5 : toku ? 0.75 : 0.5)));
      const cut = g.units.slice(from).filter((u) => u.alive && !u.gone && !(u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho')).reverse();
      for (let k = 0; k < cut.length && us.length - k > keepN && (ato || toku || e10N > 235); k++) { try { rt.army.despawn(cut[k]); e10N--; } catch (e) { /* そのまま */ } }
      g._e10T = g.units.length;
    }
    if (E10_TOUCH && (rt.flags._e10CapQ = (rt.flags._e10CapQ || 0) - dt) <= 0) { rt.flags._e10CapQ = 0.5; let n = 0; for (const u of rt.army?.units || []) if (u.alive && !u.gone && u.type !== 'porter') n++; if (n > 225) rt.flags._tkCapT = 0; }
    try { takatoMemCap(rt, dt, { cap: 225, fill: /寄せ手の後備え/, behindR: 20, loFar: 100 }); } catch (e) { /* そのまま */ }
    const W = rt.world.def, F = rt.flags, st = F.step ?? 0;
    if (st >= 3 && W.fogFar < 230) { W.fogFar = Math.min(230, W.fogFar + dt * 10); W.mistFar = Math.min(95, (W.mistFar ?? 40) + dt * 3); }
    const snG = K718SN && st >= 4 && !F._sanadaNb ? (rt.army?.groups || []).find((g) => g.name === '真田信繁の手' && g.units?.length) : null;
    const snU = snG ? snG.units.filter((u) => u.alive && !u.gone && !u.mounted && u.type !== 'busho' && u.look?.flag === 'sanada') : null;
    //   真田の手の兵は数コマに分けて足されるので、六人揃うか、組が出て八秒たってから立てる
    if (snU?.length) F._snWait = (F._snWait || 0) + dt;
    if (st >= 4 && !F._sanadaNb && rt.scene && (!K718SN || snU?.length >= 6 || (snU?.length && F._snWait > 8))) {
      F._sanadaNb = { t: 0, list: [] };
      for (let i = 0; i < 12; i++) {
        const su = snU && snU[i % snU.length];
        const x = su ? su.pos.x + (i >= snU.length ? 1.5 : 0) : HONDA.x - 52 - (i % 2) * 4 + Math.sin(i * 2.7) * 1.5, z = su ? su.pos.z : HONDA.z - 22 + i * 4.2;
        try { const nb = nobori(rt.world, x, z, 'sanada', 5.2); nb.userData.y0 = nb.position.y; if (!K718SN) nb.position.y -= 7; rt.scene.add(nb); F._sanadaNb.list.push(nb); } catch (e) { break; }
      }
    }
    const S = F._sanadaNb;
    if (S && S.t < 1 && !K718SN) {
      S.t = Math.min(1, S.t + dt / 8);
      S.list.forEach((nb, i) => { const k = Math.max(0, Math.min(1, S.t * 1.6 - (i % 4) * 0.15)), e = k * k * (3 - 2 * k); nb.position.y = nb.userData.y0 - 7 * (1 - e); });
    }
  },
  win: {
    banner: '道明寺、後藤隊を破る', sub: '片倉の鉄砲騎馬隊が霧の小松山を抜いた。遅れて来た男の最後の戦', award: '道明寺で後藤又兵衛の隊を破った',
    say: [E10GOTO ? ['片倉重綱', '後藤も薄田も討たれ、真田は退きました。今日の戦はここまで', 3.4] : ['片倉重綱', '又兵衛殿、討死とのこと', 3.2],
      ['伊達政宗', '若い頃の勢いは、まだ消えておらぬな', 3.4], /* 12/25 K494：真田の言葉（『北川覚書』）・鬼の小十郎 */ ['片倉重綱', '退く真田が申したそうな。「関東勢百万と候え、男は一人もなく候」と', 4.2], ['伊達政宗', '言わせておけ。重綱、今日の働きは鬼の小十郎の名に値する', 3.8]],
  },
});
e10_domyoji.camPull = 1.6;
// K651：徳川編の道明寺の地面・小松山・石川・野と道をそのまま使う（getter も写すため descriptor ごと）
e10_domyoji.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(DOMYOJI_WORLD));
e10_domyoji.timeslip = DOMYOJI_TIMESLIP;
// 戦場を建てる（徳川編の道明寺と同じ所）→ 軽い型の setup（伊達の組・段）
// 11/29 K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと。立場を交換している戦は全部」）：
//   伊達は徳川編と同じ徳川方（側の入れ替え無し）。徳川編の大和口の布陣（DOMYOJI_ARMY）を同じ所・同じ数で置く＝
//   水野勝成の先手・本多忠政の隊・松倉重政と奥田忠次の先手（小松山の斜面）・松平忠明の隊・松平忠輝の旗本（陣幕の床几）。
//   陣立ての表（徳川三万四千・豊臣一万八千の備。本人が近づくと本物に替わる）と布陣の表（FUJIN.e10_domyoji＝k13 と同じ）も同じ。
//   伊達の三つの備（伊達勢・片倉・政宗の旗本）は、この戦の伊達の組に結ぶ（二重に立てない）。始めの二秒で水野・本多・忠明が斜面へ寄せるのも徳川編と同じ
e10_domyoji.depth = DOMYOJI_ARMY.depth;
e10_domyoji.realCap = DOMYOJI_ARMY.realCap('e10_domyoji');
e10_domyoji.lazyFrom = DOMYOJI_ARMY.lazyFrom;
{ const s0 = e10_domyoji.setup; e10_domyoji.setup = function* (rt) {
  const T = rt._tpl || (rt._tpl = {});   // 布陣の表の備の装束の手本（徳川編と同じ）
  T.E = T.E || { o: { team: 1, faction: 'toyotomi' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] };
  T.A = T.A || { o: { team: 0, faction: 'tokugawa' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] };
  // 12/23 クラウドし（K718 見せ場）：本物の兵の上限（K1270・150）で、誉田の段の『真田信繁の手』は信繁一人だけが立ち、残り十七人は後ろの遠い見せの兵（豊臣の旗）になっていた。
  //   k13 と同じ共通の capKeep（一度きり）で、赤備えの真田の手は八人まで本物で出す（幟を持つ兵・?k718sn=0 で前）
  //   12/25 クラウドし（⑤又兵衛勢が山上で粘る）：同じく小松山の段の『後藤又兵衛の旗本』は又兵衛一人だけが立ち、三秒で討たれていた→十人まで本物で出す（?e10goto=0 で前）
  if ((K718SN || E10GOTO) && !rt.army._e10Ck) { const A0 = rt.army, qs = A0.queueSpawn;
    if (qs) { A0._e10Ck = true; A0.queueSpawn = function (g, list, done) { if (g && g.team === 1 && !g._e10Ck && ((K718SN && g.name === '真田信繁の手') || (E10GOTO && g.name === '後藤又兵衛の旗本'))) { g._e10Ck = true; g.capKeep = g.name === '真田信繁の手' ? 8 : 10; } return qs.call(this, g, list, done); }; } }
  yield* domyojiField(rt);
  yield* DOMYOJI_ARMY.toku(rt);
  yield;
  s0.call(this, rt);
  const F = rt.flags, A = F.allies || [];
  F.masamune = A[0]; F.katakura = A[1]; F.date = A[2];
  DOMYOJI_ARMY.recoat(rt);
  rt.after?.(2, () => DOMYOJI_ARMY.advance(rt));
}; }
export default e10_domyoji;
