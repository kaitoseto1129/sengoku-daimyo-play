// ======================================================================
// 小牧の対陣　①の段「楽田から二重堀へ」（0〜3分。いちばん「軍勢の厚み」を見せる段。斬り合いはしない）
//   楽田城の秀吉の本陣から大手門を出て、陣の間（柵・土塁・備・旗本・後詰）を抜け、最前線の二重堀の砦の物見櫓へ。
//   北に羽柴の備が幾重にも並び、南の小牧山の麓には徳川・信雄の陣と柵が並ぶ（軽い作り）。両軍とも動かない。
//   道すがら使番が別の砦の様子を知らせる。物見櫓に着くと、日根野弘就が小牧山の陣を指して説き、徳川の物見が田へ出て来る。
// ======================================================================
import { kagaribiBatch, nobori, tawara } from '../props.js';
import { wideOf } from '../field_wide.js';
const WD = wideOf('t03_komaki');   // K834 共通の倍（field_wide.js）
import { enemyGroup, allyGroup, k712March } from '../bhelp.js';
import { k712FarSpot } from '../spawn_sight.js';
import { KIT } from '../b_nagashinojo.js';
import { dobeiLine, yaguraGate, monomi } from '../castle_parts.js';
import { MEM_BUDGET } from '../device_tier.js';
import { F84CTX } from '../f84_leak.js';   // 12/25 F84 ?f84ctx=1
// 11/22 クラウド 小牧の持ち主（K564 落ちない）：記憶の少ない携帯（?mem=4 の予算205）では、遠い本陣の討てない旗本（invuln・keep で外せない）が本物の兵の53人を占め、
//   b_t03_komaki.js の三秒ごとの外しの後も 211〜234 人で予算を越えた。記憶の少ない端末だけ旗本を 22→14・30→20 にする（パソコンと記憶の多い端末は今まで通り）
const LOWMEM = !!MEM_BUDGET.real;

function say(rt, who, s, t, sec = 3) {
  const stage = rt.flags.stage;
  rt.after(t, () => { if (!rt.over && rt.player?.u?.alive !== false && !rt.flags.ending && !rt.flags.transitioning && rt.flags.stage === stage) rt.say(who, s, sec); });
}
// 道すがらの声：砦に着いた後は出さない（11/18 k41：速く着くと着陣の知らせと並び、字幕が25秒遅れた）
function walkSay(rt, who, s, t, sec = 3) {
  const stage = rt.flags.stage;
  rt.after(t, () => { if (!rt.over && rt.player?.u?.alive !== false && !rt.flags.ending && !rt.flags.transitioning && !rt.flags.campAt && rt.flags.stage === stage) rt.say(who, s, sec); });
}

// 床几の将も名前のある本人にする。旗本とは別の一人の組で、幕の内から動かさない。
function commander(rt, K, team, name, at, flag, faction) {
  const make = team ? enemyGroup : allyGroup;
  const list = K.fl([{ type: 'busho', n: 1, o: { name, horse: false, invuln: true } }], flag);
  // 旗本は別の組で置く。供回りの補充で幅一人の列が伸び、幕の裏に重なって止まるのを防ぐ。
  const g = make(rt, { name: name + 'の床几', fullStrength: true, noRetinue: true, faction, anchor: { ...at }, facing: team ? Math.PI : 0, width: 1,   // 11/19 cloud-05（布陣図の照らし）：小牧山の家康・信雄の床几は羽柴（楽田）の方へ。前は 0 で敵と逆を向いた
    order: 'hold', fixed: true, noRout: true, aggro: 0, seekRange: 0 },
  team ? K.dressT(list) : list);
  // 11/18 クラウド 小牧の持ち主：床几の大将が全力・一緒に突っ込むの下知で「かかれ」に替わらないよう外す
  g.honjin = true; g.campGuard = true; g.stay = true;
  seatCommander(rt, g, at);
  return g;
}

export function seatCommander(rt, g, at) {
  g.anchor = { ...at };
  g.dest = null;
  for (const u of g.units) {
    u.pos.x = at.x; u.pos.z = at.z; u.pos.y = rt.world.heightAt(at.x, at.z);
    u.target = null; u.moveTo = null; u.invuln = true; u.noTarget = true; u._crouch = true; u.heading = g.facing ?? u.heading;
  }
}

// 対陣の陣立て（始めから。昼も夜も同じ）：楽田城・両軍の本陣・陣の間の備・小牧山の柵と幟
export function* campSetup(rt, K) {
  const F = rt.flags, W = rt.world;
  const { RAKUDA, RK, HONJIN, FORT, GATE, MORIJIN } = K;
  // 11/19 K365 馬印の照らし（cloud-05・docs/uma_check_1119.md）：楽田の秀吉の本陣に千成瓢箪（山崎の宝寺の本陣と同じ形）。前は家の既定に無く馬印が立たなかった
  KIT.honjin(rt, RAKUDA.x, RAKUDA.z, { mon: 'toyotomi', uma: 'sennari', fire: false, people: false });
  F.hideyoshi = commander(rt, K, 0, '羽柴秀吉', { x: RAKUDA.x, z: RAKUDA.z - 4 }, 'toyotomi', 'oda');
  // 下知の届け先を旗本だけの野原にしない。森家の幕・床几・陣太鼓を残す。
  KIT.honjin(rt, MORIJIN.x, MORIJIN.z, { mon: 'tsuru', fire: false, yoroi: false, people: false });
  // 楽田城：陣幕の本陣を土塀で囲み、南の大手に櫓門、北西の隅に櫓
  yield;   // K626：段の間で一コマ返す（yield* で回す）
  const rw = dobeiLine(rt, [[RAKUDA.x - 4, RK.z1], [RK.x0, RK.z1], [RK.x0, RK.z0], [RK.x1, RK.z0], [RK.x1, RK.z1], [RAKUDA.x + 4, RK.z1]], { team: 0, name: '楽田城の塀', hp: 99999 });
  for (const w of rw.structs) { w.noTarget = true; w.wall = true; }
  // 土塁の陣城に合わせ、板壁と格子窓のある土の門を使う。白壁の部品を重ねた無地の箱にしない。
  F.rkGate = yaguraGate(rt, RAKUDA.x, RK.z1, 5, 0, { team: 0, hp: 99999, name: '楽田城の大手門', inside: false, earth: true });
  if (F.rkGate?.struct) F.rkGate.struct.noTarget = true;
  monomi(rt, RK.x0 + 6, RK.z0 + 6, { team: 0, name: '楽田城の櫓', mon: 'toyotomi' });
  // 二重堀の砦の物見櫓（①の行き先）
  F.fortTower = monomi(rt, FORT.x + 22, GATE.z - 14, { team: 0, name: '二重堀の物見櫓', mon: 'toyotomi' });
  // 羽柴の大軍：楽田の東西・陣の間の備・後詰（軽い作り・本物に替えない）
  yield;   // K626：段の間で一コマ返す（yield* で回す）
  F.farHashiba = [
    K.farArmy(rt, -100, -96, 30, 16, 240, 0, 'toyotomi', 0, 15911), K.farArmy(rt, 22, -100, 30, 16, 240, 0, 'toyotomi', 0, 15912),
    // 秀長・堀・池田・森・秀次の備は軍勢の厚みの表（depth.js）が描く
  ];
  // 陣の間の備（本物の兵。軽い兵は本人の六十 m 内では描かないので、道の脇の陣の厚みは本物で見せる。⑥の夜に帰す）
  // 対陣中は持ち場を守る。近くの斬り合いへの自動加勢で砦の柵へ寄せ、重なって止まらせない。
  F.campBi = [[-66, -60, 'toyotomi', 0.2], [-12, -54, 'hori', -0.3], [-94, -30, 'toyotomi', 0.4], [-20, -30, 'ageha', -0.2]].map(([x, z, flag, f], i) =>
    allyGroup(rt, { name: ['羽柴の備', '堀秀政の備', '羽柴の後詰', '池田の備'][i], fullStrength: true, anchor: { x, z }, facing: f, width: 8, formation: 'line', aggro: 6, seekRange: 10, order: 'hold', fixed: true, stay: true, noRout: true, dmgMult: 0.5 },
      K.fl([{ type: 'ashigaru', n: 9, o: { flagScale: 1 } }, { type: 'gun', n: 3 }, { type: 'samurai', n: 2 }], flag)));
  // 11/18 夜50-35（874×402 の20秒の写真）：楽田から砦への道すがら、兵が一人も写らず乾いた野を一人で歩いた。
  //   台詞「槍より鍬じゃ。もっこで土を運べ」の通り、道の東脇に砦の裏の土塁へ土を運ぶ人夫の列（本物・十人）と土俵の山を置く。⑥の夜に帰す
  {
    const a = [-37, -50], b = [-39, -28];   // 本人の道（x≈-46）の右脇九 m。物見櫓（-48,-18）の手前で、本人が着く二十〜三十秒に横を通る
    F.kmPorters = allyGroup(rt, { name: '砦の普請の人夫', anchor: { x: a[0], z: a[1] }, facing: 0, width: 4, formation: 'column', aggro: 0, seekRange: 0, noRout: true, fullStrength: true,
      order: 'path', path: [a, b], pathIdx: 0, speed: 1.6, arriveNoncombat: true },
    [{ type: 'porter', n: 10, o: { flag: null, hat: 'none', armor: 0x4a4034, lace: 0x5a4e3c, cloth: 0x6a5a44, haori: null, mon: null } }]);
    for (const u of F.kmPorters.units) u.noTarget = true;
    // 11/28 18:10 UTC クラウド小牧（act bot 509秒の遊びで 50秒に人夫の列が(-37,-46)で二十秒止まる）：onArrive は一度呼ぶと消える（army_groups.js）ので、
    //   折り返しの度に掛け直す（前は一往復で止まった）
    const turn = (q) => { q.path = q.path.slice().reverse(); q.pathIdx = 0; q.order = 'path'; q.onArrive = turn; };
    F.kmPorters.onArrive = turn;
    for (const [x, z, r] of [[a[0] + 3, a[1] - 2, 0.3], [b[0] + 3, b[1] + 1, -0.4]]) rt.scene.add(tawara(W, x, z, r, 6, { solid: false }));
  }
  // 小牧山の麓の徳川・信雄の陣（柵の後ろに備。動かない）
  F.farToku = [
    K.farArmy(rt, -132, 109, 28, 12, 200, Math.PI, 'tokugawa', 1, 15913), K.farArmy(rt, -68, 116, 28, 12, 180, Math.PI, 'tokugawa', 1, 15914),
    // 酒井・本多・榊原・井伊の備は軍勢の厚みの表（depth.js）が描く
  ];
  // 小牧山の陣の前の柵の幟（徳川が堀と土塁を固めた。旗の列で見せる）
  yield;   // K626：段の間で一コマ返す（yield* で回す）
  for (let x = -150; x <= 60 * WD; x += 14) rt.scene.add(nobori(W, x, 92 + Math.sin(x * 0.07) * 3, Math.abs(x - (HONJIN.x + 22)) < 14 ? 'oda' : 'tokugawa', 6));
  // 陣の間の羽柴の幟
  for (const [x, z, m] of [[-60, -72, 'toyotomi'], [-24, -70, 'toyotomi'], [-84, -40, 'hori'], [-30, -40, 'toyotomi'], [40, -70, 'ageha'], [80, -60, 'tsuru']]) rt.scene.add(nobori(W, x, z, m, 6));
  // 両陣の本陣の篝火
  const camps = [[RAKUDA.x - 12, RAKUDA.z + 20], [RAKUDA.x + 12, RAKUDA.z + 20], [RAKUDA.x - 19, RAKUDA.z + 8], [RAKUDA.x + 19, RAKUDA.z + 8],
    [HONJIN.x - 14, HONJIN.z - 16], [HONJIN.x + 10, HONJIN.z - 16], [HONJIN.x + 34, HONJIN.z - 8], [HONJIN.x - 30, HONJIN.z - 4]];
  rt.scene.add(kagaribiBatch(W, camps));
  F.campFires = camps;
  F.rakuda = K.campGuard(rt, 0, { x: RAKUDA.x, z: RAKUDA.z + 12 }, 0, '羽柴秀吉の旗本', 'toyotomi', LOWMEM ? 14 : 22);
  yield;   // K626：段の間で一コマ返す（yield* で回す）
  KIT.honjin(rt, HONJIN.x, HONJIN.z + 6, { mon: 'tokugawa', uma: 'ogi', fire: false, yoroi: false, people: false });
  F.ieyasu = commander(rt, K, 1, '徳川家康', { x: HONJIN.x, z: HONJIN.z + 2 }, 'tokugawa', 'tokugawa');
  KIT.honjin(rt, HONJIN.x + 22, HONJIN.z + 10, { mon: 'oda', uma: false, fire: false, yoroi: false, people: false });
  F.nobukatsu = commander(rt, K, 1, '織田信雄', { x: HONJIN.x + 22, z: HONJIN.z + 6 }, 'nobukatsu', 'nobukatsu');
  F.honjin = [K.campGuard(rt, 1, { x: HONJIN.x, z: HONJIN.z - 8 }, Math.PI, '徳川家康の旗本', 'tokugawa', LOWMEM ? 20 : 30, 'tokugawa'),
    K.campGuard(rt, 1, { x: HONJIN.x + 22, z: HONJIN.z }, Math.PI, '織田信雄の旗本', 'nobukatsu', 10, 'nobukatsu')];   // 信雄は織田の木瓜（前は noOda の置き換えで柴田の雁金になっていた。K365 11/19）
}

export function startCamp(rt, K) {
  say(rt, '羽柴秀吉', '小牧山は徳川殿に先を越された。こちらも砦を並べて睨むぞ', 0.4, 3.4);
  say(rt, '羽柴秀吉', 'その方、二重堀の砦へ下り、日根野に加勢せよ', 4.2, 3);
  say(rt, '使番', '小松寺山の堀秀政様、砦の普請を終えられました', 18, 3);
  say(rt, '使番', '岩崎山の池田様の砦、柵を二重に結い申した', 34, 3);
  // 11/18 K306・K355（センゴク一統記14巻 VOL.117・121・戦の作法）：平野の村が焼かれる煙の列。
  // 両軍は村に火を掛け、敵を陣から誘い出そうとした。秀吉は挑発に乗らない。煙の柱は一度だけ立てる（描く回数は一つのまま）。
  const W = rt.world;
  if (!rt.kmSmoke && W?.addSmokeColumn) {
    rt.kmSmoke = [[-160, 40, 3.4], [-28, 96, 3], [36, 66, 2.6]].map(([x, z, size]) => W.addSmokeColumn(x, W.heightAt(x, z) + 4, z, { size, black: true })).filter((v) => v != null);
  }
  walkSay(rt, '足軽', '南の村から煙が上がっておる。民はどこへ逃げたのじゃ', 8.4, 3);
  walkSay(rt, '羽柴の侍', '徳川の焼き働きよ。こちらを砦から誘い出す気じゃ', 12, 3);
  walkSay(rt, '使番', '筑前様より。誘いに乗って打って出るな。乱取りした者は斬る', 21.6, 3.2);
  // 11/17 K355 の二つ（櫓に着いた後では次の段へ移って流れなかったので、道すがらへ移した）
  walkSay(rt, '使番', '羽黒で負けた武蔵守殿を、筑前様は咎められなんだ。次で取り返せとの仰せ', 25.4, 3.4);
  walkSay(rt, '足軽', '槍より鍬じゃ。もっこで土を運べ。この戦は掘った方が勝つぞ', 29.4, 3);
  say(rt, '足軽', '見ろ、小牧山まで旗が続いておる。あれが徳川の陣か', 62, 3);
  say(rt, '使番', '田楽の砦より。小牧山の南、蟹清水に徳川の新しい砦', 78, 3.2);
  say(rt, '日根野弘就', '二重堀の物見櫓の下へ参れ。小牧山の陣を見よ', 92, 3);
}
export function tickCamp(rt, K) {
  const F = rt.flags, P = rt.player.u.pos, el = rt.t - F.st0;
  // 陣の間の道に、徳川の騎馬の物見が紛れ込む（陣の間を探りに来た。斬り合いは小さく）
  // 12/12 14時 UTC クラウド 小牧の持ち主（天王寺の関所 ✕：段0 の百秒、本人の二百 m 内の敵が 0・斬り合い 0・敵の少ない時間 100%）：
  //   物見は三十秒に本人の道から九十 m 西 (-154,-64) に六人で出て、寄る前に三十八秒の離れで退いていた（本人が見ずに過ぎる）→
  //   本人が通る道の西 三十 m へ寄せ、騎馬四・徒六の十人で出す（陣の間を探る物見と、その供の徒。数は控えめ・刃は同じ 0.3）。?k1212cs=0 で前
  const CS = !(typeof location !== 'undefined' && /[?&]k1212cs=0\b/.test(location.search));
  // 12/12 21時 UTC クラウド 小牧の持ち主（天王寺の関所 ✕ 点41・敵が少ない46%：段0 の百秒の内、物見は十人で五十五秒に着き、本人の四十 m より内へ来ないまま
  //   陣の間の味方に六人討たれて退いた。本人の百 m の敵は中央 1・十五人を越える秒は 0）→段の頭（六秒）に、本人が櫓へ下る道の八十 m 先の西 四十 m へ向けて出し、
  //   徳川の焼き働きの組（騎馬の物見四・徒十・鉄砲八の二十二人・刃は同じ 0.3）として道の上で迎え撃たせる。退くのは出て六十二秒（前は三十八秒）。?k1212cb=0 で前
  const CB = CS && !(typeof location !== 'undefined' && /[?&]k1212cb=0\b/.test(location.search));
  // 12/20 02時 UTC クラウド 小牧の持ち主（天王寺の関所の描かずの跡・二秒ごと：一の組は六秒に百二十 m 余り先へ出て四の足で歩き、三十二秒にやっと本人の百 m へ入る＝
  //   二十二〜三十秒は本人の百 m の敵 0・関所の「敵が少ない」15〜32% の頭の十秒）→一の組は二秒で出し、寄せる間だけ駆け足（5.5）。着いたら元の 4。?k1220c1=0 で前
  const C1 = CB && !(typeof location !== 'undefined' && /[?&]k1220c1=0\b/.test(location.search));
  if (C1 && F.cScout && F.cScout._kmRun && !F.cScout._k712Walk) { F.cScout._kmRun = false; if (F.cScout.speed === 5.5) F.cScout.speed = 4; }
  if (!F.campScout && (P.z > -60 * WD || el > (C1 ? 2 : CB ? 6 : CS ? 14 : 30))) {
    F.campScout = rt.t;
    const a0 = { x: -96 * WD, z: -40 * WD };
    const an = CS ? { x: -50 * WD, z: -45 * WD } : a0;   // 本人が四十〜五十秒に通る道 (-52,-68) の西 三十 m（共通の K712 で遠くに出て歩いて寄る）
    // 12/12 19時 UTC クラウド 小牧の持ち主（天王寺の関所 ✕・段0 の百秒 本人の百 m の敵 中央0）：共通の K712 は本人から持ち場の向き（南）へ百二十 m 先を選び、
    //   出所が二重堀の砦の脇になって物見は砦の兵に討たれ、本人の道へ来なかった→本人の西（小牧山の西の野の側）の百二十 m 先の見えない所に出し、持ち場（道の西三十 m）へ駆けさせる。?k1212sw=0 で前
    const SW = CS && !(typeof location !== 'undefined' && /[?&]k1212sw=0\b/.test(location.search));
    const Tw = towerAt(rt, K), td = Math.hypot(Tw.x - P.x, Tw.z - P.z) || 1, meet = { x: P.x + (Tw.x - P.x) / td * Math.min(80, td * 0.6), z: P.z + (Tw.z - P.z) / td * Math.min(80, td * 0.6) };
    if (CB) an.x = meet.x, an.z = meet.z;   // 本人が十五〜二十秒の後に通る道の上
    const west = SW ? k712FarSpot(rt, CB ? { x: meet.x - 40, z: meet.z } : { x: P.x - 60, z: P.z + 12 }) : null;
    // 12/23 クラウド 小牧の持ち主（天王寺の関所 ✕ 点0・敵が少ない56%：描かずの跡で焼き働きの一・二・三の組がどれも二人しか立たなかった。
    //   12/21 K1270 の本物の兵の上限 150（units.js spawnSteps）に陣の間の味方の備で既に届き、名の無い兵が全部削られて遠景の群れになっていた＝
    //   段1 の百秒、本人の百 m の敵 0〜2・斬り合い 0）→出す前に遠い待ちの味方を外して空きを作り（memTrim）、筋で本人に当てる組は capKeep で人数を残す。?k1223ck=0 で前
    const CK = !(typeof location !== 'undefined' && /[?&]k1223ck=0\b/.test(location.search));
    if (CK && CB) K.trim?.(22);
    F.cScout = enemyGroup(rt, { faction: 'tokugawa', name: CB ? '徳川の焼き働きの組' : '徳川の騎馬の物見', anchor: west || an, ...(west ? { fixed: true } : {}), facing: Math.PI / 2, width: CB ? 8 : CS ? 6 : 4, formation: 'line', morale: CB ? 88 : 70, dmgMult: 0.3,
      order: 'attack', seekRange: CS ? 60 : 40, aggro: 24, speed: 4, ...(CK && CB ? { capKeep: 22 } : {}),
      // 12/12 16時 UTC クラウド 小牧の持ち主（重さ）：十人を一コマで組み army.spawn 30ms・一コマ 51ms（27.2秒）→一コマ二人ずつ（bhelp の queue 'rest'・0.2秒で揃う）。?k1212kq=0 で前
      ...(!(typeof location !== 'undefined' && /[?&]k1212kq=0(&|$)/.test(location.search)) ? { queue: 'rest' } : {}) }, K.dressT(CB ? [{ type: 'samurai', n: 4, o: { horse: true } }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 8 }] : CS ? [{ type: 'samurai', n: 4, o: { horse: true } }, { type: 'ashigaru', n: 6 }] : [{ type: 'samurai', n: 3, o: { horse: true } }, { type: 'ashigaru', n: 3 }]));
    //   出所は共通の K712 で本人から百五十 m 先になり、共通の遠い組の眠らせ（real_focus.js sleepFarFor・攻めの組は百四十 m より先）が出たてに七人を眠らせ三人で来ていた→この組は眠らせない
    if (CS && F.cScout) F.cScout.noSleepFar = true;
    if (west && F.cScout) { F.cScout.k781solo = true; k712March(rt, F.cScout, an); if (C1 && F.cScout._k712Walk) { F.cScout.speed = 5.5; F.cScout._kmRun = true; } F.kmScoutWest = { x: Math.round(west.x), z: Math.round(west.z) }; }
    K.pushWave(F.cScout);
    if (CB) F.kmScoutCB = 1;
    rt.say('足軽', CB ? '南の田から葵の旗！　村を焼いた徳川の手が道へ来るぞ、討ち取れ！' : '陣の間に桔梗……いや、葵の物見じゃ！　討ち取れ！', 2.8);
  }
  if (F.campScout && !F.cScoutDone && ((rt.t - F.campScout > 3 && K.resistingN(F.cScout) <= 1) || rt.t - F.campScout > (rt.flags.kmScoutCB ? 62 : 38))) {   // 11/28 10:30 クラウド 小牧の持ち主（K582）：物見の離れ 五十→三十八秒
    // 12/12 18時 UTC クラウド 小牧の持ち主（描かずの跡）：一コマ二人ずつ組む（queue 'rest'）にした後、出たコマは二人しか居らず
    //   「抵抗する兵が一人以下」で出た直後に退いていた（27秒に出て即退き・本人の百 m に入らず）→出て三秒は退きを見ない
    F.cScoutDone = true; F.cScoutDoneT = rt.t;
    if (K.live(F.cScout)) { F.cScout.order = 'retreat'; F.cScout.dest = { x: K.HONJIN.x, z: 140 }; F.cScout.speed = 5; F.cScout.aggro = 0; F.cScout.seekRange = 0; }
    // 12/25 F84 ?f84ctx=1（K564・K727）：段の記録から続けると flags の時刻（campScout）だけ戻り、物見の組（cScout）が無いまま読んで投げた。組が無ければ空として読む
    const cSU = F84CTX ? F.cScout?.units || [] : F.cScout.units;
    rt.say('羽柴の侍', cSU.some((u) => u.alive && !u.gone && !u.woundOut)
      ? '陣の厚さを見に来たか。小牧山へ逃げ帰って、十万と申せ'
      : cSU.every((u) => !u.alive && u.hp <= 0)
        ? '徳川の物見を討ち取った。陣の間を固めよ'
        : '徳川の物見は退いた。陣の間を固めよ', 3);
  }
  // 12/13 クラウド 小牧の持ち主（天王寺の関所の描かずの跡：焼き働きの組は四十六秒に陣の間の味方に崩されて退き、櫓に着いて段2 の夜討ちが始まる百十一秒まで
  //   本人の百 m の敵 0・段0 の敵が少ない時間 87〜96%）→一の組が退いて三秒、本人が櫓の三十 m より外なら、櫓へ下る道の先へ焼き働きの二の組（騎馬二・徒十・鉄砲六・刃は同じ 0.3）を出す。
  //   攻めの組なので遠い待ちの間引き（memTrim）にも掛からない。櫓に着いたら退く。?k1213c2=0 で前
  // 12/19 クラウド 小牧の持ち主（天王寺の関所 T=240 ✕ 点33：段0 の八十七秒は本人の百 m の敵 中央7・敵の少ない時間 69%。二の組は一の組が退いてから
  //   遠くに出て歩くので、一と二の間が空いていた）→一の組が出て三十秒たてば、一の組が残っていても二の組を出す（まとまった数が続けて寄せる）。?k1219c2=0 で前
  // 12/19 06時 UTC 同（描かずの跡：一の組は出て二十八秒で本人の百 m に入り十二秒で崩れ、二の組は出て三十秒＋歩き二十六秒の六十二秒に着くので、
  //   四十六〜六十二秒の十六秒は本人の百 m の敵 1）→二の組は一の組が出て十八秒で出す（一の組が崩れる頃に着く）。?k1219c3=0 で三十秒
  // 12/19 09時 UTC 同（描かずの跡・三秒ごと：二の組は共通の K712 で本人から百七十 m 先に出て四十八秒歩き、本人が櫓に着く八十八秒にやっと寄って九十四秒に退いた＝
  //   一の組が崩れた六十一〜八十八秒は本人の百 m の斬り合い 0〜2）→二の組は一の組が出て四秒で出す（歩く間に一の組が戦い、崩れる頃に二の組が着く）。?k1219c4=0 で十八秒
  // 12/19 12時半 UTC 同（天王寺の関所 T=330 ✕ 点0：本人の百 m の敵 36〔天王寺 72〜117〕・斬り合い 4〔15〜21〕・少 37%）：二の組・三の組の徒を六人ずつ厚く（十→十六・八→十四）。
  //   ちょびちょびでなく、まとまった数で寄せる（K781）。刃・寄せ・出す刻は同じ。?k1219cn=0 で前
  const CN = !(typeof location !== 'undefined' && /[?&]k1219cn=0\b/.test(location.search));
  const C4E = !(typeof location !== 'undefined' && /[?&]k1219c4=0\b/.test(location.search));
  const C3E = !(typeof location !== 'undefined' && /[?&]k1219c3=0\b/.test(location.search));
  const C2E = !(typeof location !== 'undefined' && /[?&]k1219c2=0\b/.test(location.search)) && F.campScout && rt.t - F.campScout > (C4E ? 4 : C3E ? 18 : 30);
  if (CB && (F.cScoutDone || C2E) && !F.cScout2 && (C2E || rt.t - (F.cScoutDoneT || rt.t) > 3) && !(typeof location !== 'undefined' && /[?&]k1213c2=0\b/.test(location.search))) {
    const Tw = towerAt(rt, K), td = Math.hypot(Tw.x - P.x, Tw.z - P.z) || 1;
    if (td > 30) {
      F.cScout2 = 1;
      const m2 = { x: P.x + (Tw.x - P.x) / td * Math.min(60, td * 0.55), z: P.z + (Tw.z - P.z) / td * Math.min(60, td * 0.55) };
      const far2 = k712FarSpot(rt, { x: m2.x - 40, z: m2.z });
      const CK2 = !(typeof location !== 'undefined' && /[?&]k1223ck=0\b/.test(location.search)), n2 = CN ? 24 : 18;
      if (CK2) K.trim?.(n2);
      const g = enemyGroup(rt, { faction: 'tokugawa', name: '徳川の焼き働きの二の組', anchor: far2 || m2, ...(far2 ? { fixed: true } : {}), facing: Math.PI / 2, width: 7, formation: 'line', morale: 88, dmgMult: 0.3,
        order: 'attack', seekRange: 60, aggro: 24, speed: 4, queue: 'rest', focus: rt.player.u, ...(CK2 ? { capKeep: n2 } : {}) }, K.dressT([{ type: 'samurai', n: 2, o: { horse: true } }, { type: 'ashigaru', n: CN ? 16 : 10 }, { type: 'gun', n: 6 }]));
      if (g) { g.noSleepFar = true; if (far2) { g.k781solo = true; k712March(rt, g, m2); } K.pushWave(g); F.cScout2G = g; F.cScout2T = rt.t; }
      rt.say('足軽', '西の野からまた葵の旗！　櫓へ下る道を塞ぎに来るぞ', 2.8);
    }
  }
  // 12/19 06時 UTC 同（描かずの跡：二の組は着いて十六秒で崩れ、本人が櫓に着いて段が替わるまでの二十余秒は本人の百 m の敵 2）→二の組が出て二十八秒たち、
  //   本人が櫓の三十 m より外なら、三の組（騎馬二・徒八・鉄砲四）を櫓へ下る道の先へ。櫓に着いたら二の組と一緒に退く。?k1219c3=0 で前
  if (C3E && F.cScout2G && !F.cScout3 && F.cScout2T && rt.t - F.cScout2T > 28 && !F.campAt) {
    const Tw = towerAt(rt, K), td = Math.hypot(Tw.x - P.x, Tw.z - P.z) || 1;
    if (td > 30) {
      F.cScout3 = 1;
      const m3 = { x: P.x + (Tw.x - P.x) / td * Math.min(45, td * 0.6), z: P.z + (Tw.z - P.z) / td * Math.min(45, td * 0.6) };
      const far3 = k712FarSpot(rt, { x: m3.x - 40, z: m3.z });
      const CK3 = !(typeof location !== 'undefined' && /[?&]k1223ck=0\b/.test(location.search)), n3 = CN ? 20 : 14;
      if (CK3) K.trim?.(n3);
      const g = enemyGroup(rt, { faction: 'tokugawa', name: '徳川の焼き働きの三の組', anchor: far3 || m3, ...(far3 ? { fixed: true } : {}), facing: Math.PI / 2, width: 7, formation: 'line', morale: 88, dmgMult: 0.3,
        order: 'attack', seekRange: 60, aggro: 24, speed: 4.5, queue: 'rest', focus: rt.player.u, ...(CK3 ? { capKeep: n3 } : {}) }, K.dressT([{ type: 'samurai', n: 2, o: { horse: true } }, { type: 'ashigaru', n: CN ? 14 : 8 }, { type: 'gun', n: 4 }]));
      if (g) { g.noSleepFar = true; if (far3) { g.k781solo = true; k712March(rt, g, m3); } K.pushWave(g); F.cScout3G = g; }
      rt.say('足軽', '葵の旗がまだ来る！　櫓の下まで斬り抜けよ', 2.8);
    }
  }
  // 12/26 00時 UTC クラウド 小牧の持ち主（K1497・12/25 22:40 の回の残り：2215・2229 の三遊びとも本人は段1 で討0 のまま櫓に着いた＝
  //   一〜三の焼き働きの組は本人の道へ着く前に陣の間の味方に崩されていた）→本人がその組の三十 m より遠い間だけ、本人でない兵の刃を三割五分に
  //   （共通の口 npcTakeMult・鳥取・八尾・天王寺と同じ。本人の刃・数・強さ・出す刻は同じ）。退く・櫓に着いたら外す。?k1226nt=0 で前
  //   描かずの跡（_komaki_s1trace.mjs）：刃を下げただけでは、組は三・五 m の内の味方と斬り合ったまま本人の三十〜四十五 m に留まり寄らなかった→
  //   本人が四十 m の内に入れば、手前の味方より本人へ打ち込む（共通の focusMeFirst・focusMeRange。田野・道明寺と同じ口）。一の組にも本人を的に持たせる
  // 12/26 08時半 UTC 同（act bot --mobile 0838 の二遊びとも段1 の五十九・七十八秒で倒れ・突き0：一〜三の組が三つとも本人へ打ち込み（focusMeFirst）、
  //   味方の刃は三割五分なので、本人一人に四十人近くが寄って囲まれ、構えたまま打ち返せずに命 100→0）→本人へ打ち込むのは本人に一番近い一組だけ
  //   （ほかの組は前のとおり味方と斬り合う）。命が六割を切った間と囲まれた間は刃の下げと打ち込みを外し、陣の間の味方が助けに入る。?k1226ms=0 で前
  const MS = !(typeof location !== 'undefined' && /[?&]k1226ms=0\b/.test(location.search));
  let msNear = null;
  if (MS) {
    let bd = 1e9;
    for (const g of [F.cScout, F.cScout2G, F.cScout3G]) {
      if (!g || !g.units || F.campAt || g.order === 'retreat' || g.routed) continue;
      for (const u of g.units) if (u.alive && !u.gone) { const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; msNear = g; } }
    }
  }
  const msLow = MS && !!rt.player?.u && (rt.player.u.hp < rt.player.u.maxHp * 0.6 || !!rt.player.u.mobbed);   // 囲まれた（units.js の mobbed）間も外す
  if (!(typeof location !== 'undefined' && /[?&]k1226nt=0\b/.test(location.search))) {
    for (const g of [F.cScout, F.cScout2G, F.cScout3G]) {
      if (!g || !g.units) continue;
      if (F.campAt || g.order === 'retreat' || g.routed) { g.npcTakeMult = null; g.focusMeFirst = false; continue; }
      if (!g._km26f) { g._km26f = true; if (!g.focus) g.focus = rt.player.u; g.focusMeFirst = true; g.focusMeRange = 40; }
      if (MS) {
        if (msLow || g !== msNear) { g.npcTakeMult = null; g.focusMeFirst = false; continue; }
        g.focusMeFirst = true;
      }
      let far = true;
      for (const u of g.units) if (u.alive && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 30) { far = false; break; }
      // 12/26 01時 UTC 同：描かずの跡で、本人が三十 m の内に入ると刃が戻り、本人の二〜十 m の組を陣の間の味方が先に討ち切っていた→本人がまだ一人も討たぬ間は近くても三割五分のまま。?k1226tw=0 で前
      const mine0 = (rt.stats?.kills || 0) - (F.km26k0 ?? (rt.stats?.kills || 0)) < 1 && !(typeof location !== 'undefined' && /[?&]k1226tw=0\b/.test(location.search));
      g.npcTakeMult = far || mine0 ? 0.35 : null;
      // 12/26 01時 UTC 同（K1226NT の残り：二遊びに一つは段1 討0。描かずの跡で刃の兵が崩れた後、鉄砲だけが本人の五十〜百 m に残って撃ち続け、
      //   bot は櫓へ急ぐ道の脇を抜けていた）→本人が組の四十五 m の内に入るか、組の刃の兵が三人以下になれば、鉄砲は撃ち切って腰の刀を抜き本人へ寄る
      //   （一宮と同じ共通の drawSidearm。数・強さ・出す刻は同じ）。?k1226gs=0 で前
      if (!g._km26g && !(typeof location !== 'undefined' && /[?&]k1226gs=0\b/.test(location.search))) {
        let md = 999, blade = 0;
        for (const u of g.units) if (u.alive && !u.gone) { md = Math.min(md, Math.hypot(u.pos.x - P.x, u.pos.z - P.z)); if (u.type !== 'gun' || u.sidearm) blade++; }
        if (md < 45 || blade <= 3) {
          g._km26g = true;
          for (const u of g.units) if (u.alive && !u.gone && u.type === 'gun' && !u.sidearm) { u.gunAmmo = 0; u.target = null; u.atk = null; try { rt.army.drawSidearm?.(u); } catch (e) { /* そのまま */ } }
        }
      }
    }
  }
  if (F.campAt && F.cScout3G && !F.cScout3Off && K.live(F.cScout3G)) { F.cScout3Off = true; const g = F.cScout3G; g.order = 'retreat'; g.dest = { x: K.HONJIN.x, z: 140 }; g.speed = 5; g.aggro = 0; g.seekRange = 0; }
  if (F.campAt && F.cScout2G && !F.cScout2Off && K.live(F.cScout2G)) { F.cScout2Off = true; const g = F.cScout2G; g.order = 'retreat'; g.dest = { x: K.HONJIN.x, z: 140 }; g.speed = 5; g.aggro = 0; g.seekRange = 0; }
  const T = towerAt(rt, K);
  // 物見への対処と到着が済めば報告を始める。到着は櫓の脚でなく、実際に示した行き先で判定する。
  // 11/18 cloud-06（中学生の bot：櫓の足もとから十余歩の柵の外 (-52,-4) を行き来して1080秒の時切れ）：二分を過ぎたら十八歩の内で着いた事にする
  // 12/26 01時 UTC 同（K1497・K1226NT の残り：二遊びに一つは本人が焼き働きの組を一人も討たずに櫓へ着き、段が進んでいた）→
  //   櫓に着いても、本人がまだ焼き働きの組を一人も討っておらず、組の兵が櫓の六十 m の内に残る間は着いた事にしない（組は本人へ打ち込みに来る）。
  //   組が崩れる・退く・六十 m より外・二百秒を過ぎれば前のとおり。?k1226tw=0 で前
  if (F.campScout && F.km26k0 == null) F.km26k0 = rt.stats?.kills || 0;
  let twHold = false;
  if (!F.campAt && F.cScoutDone && (rt.stats?.kills || 0) - (F.km26k0 ?? 0) < 1 && el < 200 && !(typeof location !== 'undefined' && /[?&]k1226tw=0\b/.test(location.search))) {
    for (const g of [F.cScout, F.cScout2G, F.cScout3G]) {
      if (!g || !g.units || g.order === 'retreat' || g.routed) continue;
      for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - T.x, u.pos.z - T.z) < 60) { twHold = true; break; }
      if (twHold) { g.focusMeRange = 70; break; }
    }
    if (twHold && !F.km26say && Math.hypot(P.x - T.x, P.z - T.z) < 18) { F.km26say = 1; rt.say('日根野弘就', '葵の手を背に負うて櫓へ上がるな。一人でも討ってから参れ', 3); }
  }
  if (!F.campAt && !twHold && F.cScoutDone && Math.hypot(P.x - T.x, P.z - T.z) < (el > 120 ? 18 : 10)) {
    F.campAt = rt.t;
    rt.award((t) => t.side.push('楽田から二重堀の砦まで陣立てを見て回った'), '二重堀の砦に着いた');
    rt.say('日根野弘就', 'よう参った。あれが小牧山。堀を穿ち、土塁を盛り、柵を三重に結うておる', 3.6);
    say(rt, '稲葉一鉄', '徳川殿は動かぬ。こちらも動かぬ。根比べよ', 4, 3);
    // 次は鉄砲二列への出撃ではなく、夜討ちの先手から木戸を守る段。
    say(rt, '物見', '小牧山の柵の前に徳川の先手。田へ出る支度をしておりまする', 6.4, 2.8);
    // 11/17 K355（センゴク一統記14巻）：羽黒で負けた森・池田を秀吉は咎めず「次で取り返せ」と使った。両軍は戦わずに鍬ともっこで土を掘り、平野に砦を並べた。森は民家に火を掛けて家臣に止められた

  }
  // 到着時刻は途中の保存にも残る。再開で台詞の予約が無くなっても待ち続けない。
  if (F.campAt && rt.t - F.campAt >= 9.2) K.next();   // 11/28 10:30 同：着いた後の報告 10.5→9.2秒（三つの台詞は流し切る）
}
// 11/18 クラウド持ち主：行き先が梯子の足（櫓の脚の内）だと、着いた本人が櫓の腰板に挟まれて画面が板で塞がる（40秒の 874×402 の写真）。
// 行き先は櫓の外、梯子の口の前五 m に置く（着いた判定は梯子の足から十 m のまま）
export function towerAt(rt, K) {
  const T = rt.flags.fortTower;
  if (!T?.foot) return { x: K.FORT.x + 22, z: K.GATE.z - 14 };
  const dx = T.foot.x - T.x, dz = T.foot.z - T.z, d = Math.hypot(dx, dz) || 1;
  return { x: T.foot.x + dx / d * 5, z: T.foot.z + dz / d * 5 };
}
