// ======================================================================
// 鳥取城　米の道を断つ段（3〜6分の続き・docs/oda15_plan_1108.md 29「毛利補給隊を遮断」）
// 二艘を焼いた後、川上で揚げた俵を担いで山へ運ぶ人足と護衛が見つかる。組で懸かって俵を川へ落とす。
// 続いて城から助けの兵が崖道を降りて来る。押し返すと、元の退き太鼓（midA）へ戻る。
// 入れ方：b_tottori.js で定義の後に wrap(def, K) を一度（読み込みの時）。def.midA を包む。
// ======================================================================
import { k15Off, k15Go as timedGo, k15Scenes, k15Rout, k15Charge } from '../oda15_kit.js';
import { fightingCount as k15Live, repelled } from './combat.js';
import { enemyGroup as enemyGroup0, centerOf } from '../bhelp.js';
import { ttKeep } from './side.js';
const enemyGroup = (rt, o, list) => enemyGroup0(rt, ttKeep(o, list), list);   // 12/23：台本の組は K1270 の上限で削らない（side.js ttKeep・?k1223keep=0 で前）
import { dress } from '../b_inabayama.js';
import { sfx } from '../audio.js';
import { inViewSpot } from '../spawn_sight.js';

// 舟より川上、城道へ登る手前の岸。斜面の裾へ兵を並べない。
const POST = { x: -48, z: -48 };
const inPost = (p) => p.x >= -56 && p.x <= -36 && p.z >= -64 && p.z <= -30;
// 荷の争いは岸で受ける。本人が山腹へ出ても護衛と味方を崖へ引き寄せない。
export function combatReturn(rt, u) {
  const F = rt.flags, g = u.group;
  if (F.k15stage !== 'nida' || F.step !== 1.2 || !F.nidaGroups?.includes(g) ||
      g.routed || g.retreatOnly || !u.alive || u.fleeing || u.woundOut || u.rearWound || u.noTarget) return null;
  if (g.focus && !inPost(g.focus.pos)) g.focus = null;
  const target = u.atk?.target || u.swing?.target || u.target;
  // 到着前の味方は岸道を進ませる。相手が持ち場にいれば通常どおり戦う。
  if (inPost(u.pos) && (!target || inPost(target.pos)) ||
      g === F.hide && !target && u.pos.z > -30) return null;
  // 持ち場の境でも、すぐ手前の相手には脇差で応戦する。
  if (target?.alive && !target.fleeing && !target.woundOut && !target.noTarget &&
      (inPost(u.pos) || inPost(target.pos)) &&
      (u.sidearm || u.type !== 'gun' && u.type !== 'bow') &&
      Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) <= Math.min(u.reach || 2.8, 3)) return null;
  const home = u.moralePoint;
  home.x = POST.x + (g === F.hide ? 6 : 0) + (u.slot % 3 - 1) * 1.2;
  home.z = POST.z + (Math.floor(u.slot / 3) % 5 - 2) * 1.5;
  home.y = rt.world.heightAt(home.x, home.z);
  return home;
}

// 到着する役目は、時間だけで果たしたことにしない。
const k15Go = (rt, id, pos, r, text, label, fn, o = {}) =>
  timedGo(rt, id, pos, r, text, label, (r2) => {
    // 着いた後の台詞の間もピンを切らさない（関所3）：着いた所に残し、次の行き先で置き換える
    const p = typeof pos === 'function' ? pos() : pos;
    if (p) { const at = { x: p.x, z: p.z }; rt.marker('k15', () => at, label, { h: o.h || 3, guideAlways: true }); }
    fn(r2);
  }, { ...o, limit: Infinity });

export function wrap(def, K) {
  const midA = def.midA;
  def.midA = function (r) {
    const F = r.flags;
    if (k15Off(r) || F.nidaDone || F.step !== 1) return midA.call(this, r);
    if (F.k15stage === 'nida') return;
    start(r, K, () => { allyBlade(r, false); r.unmark('k15'); F.nidaGroups = null; F.nidaDone = true; F.k15on = false; F.k15fight = false; F.step = 1; midA.call(this, r); });
  };
}
// 11/18 クラウド持ち主（act bot：俵の列が13秒・崖道が10〜17秒で済み、本人の討ち取りの前に岸の味方が討ち切る）：
//   米の道を断つ段の間だけ、本人の組でない味方の刃を四割に（三木の出城と同じ型。兵の数と敵の強さは変えない）。段の終わりに元へ
function allyBlade(rt, on) {
  const F = rt.flags;
  if (on && !F.nidaAllyMult) {
    F.nidaAllyMult = new Map();
    for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.civ) { F.nidaAllyMult.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; }
  } else if (!on && F.nidaAllyMult) {
    for (const [g, m] of F.nidaAllyMult) g.dmgMult = m;
    F.nidaAllyMult = null;
  }
}
function nearBank(rt, at, r) {
  const u = rt.player.u;
  return u.alive && u.hp > 0 && !u.dying && !u.downed && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) <= r;
}
// 12/11 クラウド（kaito_play_1211 の15「目の前に敵が急に湧く」）：俵の列の岸の点と、人足・護衛の組を作る所を start から分けた。
//   描かずの通しで、二艘目を焼いた時（本人は舟のそば）に人足と護衛の十八人が二十〜二十五m 川上へ急に立っていた。
//   舟の段の始め（本人は大手口から下りて来る所・六十m 余り先・夜）に prep で先に並べ、段が来るまでは荷を運ぶだけ（狙われず・寄って来ない）。?k1211tt=0 で前
const K1211TT = !/[?&]k1211tt=0(&|$)/.test(globalThis.location?.search || '');
const K1219POP = !/[?&]k1219pop=0(&|$)/.test(globalThis.location?.search || '');
const K1223ND = !/[?&]k1223bank=0(&|$)/.test(globalThis.location?.search || '');
const K0102ND = !/[?&]k0102nd=0(&|$)/.test(globalThis.location?.search || '');
const K1225ND = !/[?&]k1225nd=0(&|$)/.test(globalThis.location?.search || '');
function bankAt(rt) {
  // 11/18 クラウド持ち主（act bot「142秒 俵の列（歩けない地面）」）：ピンを立てる所が歩けない地面だった。
  //   (-50,-56) から一番近い、歩けて緩い岸の点へ寄せる（荷揚げ場の岸道の内に限る）。
  // 護衛の隊の持ち場（anchor）に同じ物を渡すと、隊が動くたびピンも動き、歩けない山腹へ立っていた（11/18 act bot 186〜191秒）。隊へは写しを渡す
  const at = { x: -50, z: -56 };
  if (!rt.world.walkable(at.x, at.z)) {
    search: for (let r = 1; r <= 8; r++) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, x = -50 + Math.cos(a) * r, z = -56 + Math.sin(a) * r;
      if (x >= -52 && x <= -44 && z >= -62 && z <= -36 && rt.world.walkable(x, z) && rt.world.slopeTan(x, z) <= 0.45) { at.x = x; at.z = z; break search; }
    }
  }
  return at;
}
// 荷揚げ場につながる低い岸道に限る。新手を隠す共通処理で山腹へ
// 移されると、城の助けの兵が崖で重なり、時間上限まで降りて来ない。
const bankColumnOf = (rt) => ({ formation: 'column', colW: 2, spawnPointOK: (x, z) => x >= -52 && x <= -44 && z >= -62 && z <= -36 &&
  rt.world.walkable(x, z) && rt.world.slopeTan(x, z) <= 0.45 });
function makeColumn(rt, K, at) {
  const bankColumn = bankColumnOf(rt);
  const porters = enemyGroup(rt, { ...bankColumn, fixed: true, name: '俵を担ぐ人足', faction: 'mori', anchor: { x: at.x + 4, z: at.z - 6 }, facing: Math.PI, width: 4, aggro: 0, morale: 20 },
    dress([{ type: 'ashigaru', n: 8, o: { keep: true } }], K.HUNGRY));
  for (const u of porters.units) u.noTarget = false;
  const escort = enemyGroup(rt, { ...bankColumn, fixed: true, name: '吉川の荷の護衛', faction: 'mori', anchor: { x: at.x, z: at.z }, facing: Math.PI, width: 5, aggro: 14, morale: 70 },
    // 12/20 03 UTC クラウド 鳥取の持ち主（act bot --mobile 0251★「馬に乗れる場面がなかった」）：荷駄の組頭は馬で荷の列を率いる（徒の護衛九人の頭）。
    //   討てば主を失った馬が残る（空馬は討たれた騎馬武者の馬だけ・BL7 の決まりのまま）。籠城の城兵は馬を食べ尽くしたので、馬は外から来た荷駄の組だけ（?k1220uma=0 で前）
    dress([{ type: 'samurai', n: 1, o: { name: '荷駄の組頭', ...(/[?&]k1220uma=0(&|$)/.test(globalThis.location?.search || '') ? {} : { horse: true }) } }, { type: 'ashigaru', n: 9 }], K.KIKKAWA));
  K.hungryLook?.(porters); K.hungryLook?.(escort);
  // 12/19 クラウド 鳥取の持ち主（act bot --mobile 0353 の POSLOG：段3 の百六十秒、荷の護衛は (-25,-95) の山道に居て、本人は俵の列の岸で
  //   立ち尽くし討ち0）：共通の新手を隠す部品（spawn_hide.js）が、岸に並べた人足と護衛を山の端へ移して歩かせ、noAI の間は一歩も来なかった。
  //   この段の組は筋書きが見えない所（本人から四十五m 先・夜）に据えるので、移さずその場に出す（b_sune.js と同じ popOk・?k1219pop=0 で前）
  if (K1219POP) porters.popOk = escort.popOk = true;
  return { porters, escort };
}
export function prep(rt, K) {
  const F = rt.flags;
  if (!K1211TT || k15Off(rt) || F.nidaDone || F.nidaPre || F.k15stage === 'nida') return;
  const P = rt.player?.u?.pos, at = bankAt(rt);
  if (!P || Math.hypot(P.x - at.x, P.z - at.z) < 45) return;   // もう近くに居る時は前の通り（段の始めに立てる）
  const c = makeColumn(rt, K, at);
  for (const g of [c.porters, c.escort]) { g._ndAggro = g.aggro; g.aggro = 0; g.noAI = true; for (const u of g.units) u.noTarget = true; }
  F.nidaPre = { at, ...c };
}
function start(rt, K, done) {
    const F = rt.flags;
    allyBlade(rt, true);
    // 12/12 21:40 UTC クラウド 鳥取の持ち主（act bot --mobile 2120・POSLOG：この段の 209〜362秒、本人が舟の段の古い印「味方と舟の番を退けよ」(-48,-16) の三m 脇に
    //   百五十秒立ち止まり、俵の列（-50,-56）の四十m 手前から動かなかった）：舟の段の印（舟へ戻る岸の道・舟へ回る岸の道・舟の番を退けよ・舟の番）が
    //   この段でも後ろ向きに三つ四つ残り、行き先が俵の列のピン一つにならなかった。段の始めに消す（Simple：ピンは一つ・?k1212nm=0 で前）
    if (!/[?&]k1212nm=0(&|$)/.test(globalThis.location?.search || '')) for (const id of ['bank-road', 'bank-approach', 'bank-fight', 'guard', 'guard2']) rt.unmark(id);
    F.k15stage = 'nida'; F.k15on = true; F.step = 1.2;   // 1.2：元の update のどの段にも当たらない
    const cliff = { x: -48, z: -62 };
    const pre = F.nidaPre; F.nidaPre = null;
    const preOK = pre && [pre.porters, pre.escort].every((g) => g.units.some((u) => u.alive && !u.gone));
    const at = preOK ? pre.at : bankAt(rt);
    const bankColumn = bankColumnOf(rt);
    if (pre && !preOK) for (const g of [pre.porters, pre.escort]) for (const u of g.units) if (u.alive) u.noTarget = false;
    const { porters, escort } = preOK ? pre : makeColumn(rt, K, at);
    if (preOK) for (const g of [porters, escort]) { g.aggro = g._ndAggro ?? g.aggro; g.noAI = false; for (const u of g.units) u.noTarget = false; }
    F.nidaGroups = [porters, escort, F.hide];
    // 12/23 クラウド 鳥取の持ち主（act bot --mobile 0132：この段が三秒で済み本人の討ち取り0＝本人の組が護衛を先に討った）：護衛と崖の助けの兵は本人でない兵の刃を三割五分に（共通の npcTakeMult・?k1223bank=0 で前）
    // 12/25 00 UTC クラウド 鳥取の持ち主（act bot --mobile 0003 の二秒の跡：本人が岸の印に着いた 164秒には護衛十のうち六が味方の組に討たれ、
    //   七秒で残り四が崩れて段が済み本人の討ち1）：岩村の荷の護りと同じく、本人が着くまでは本人でない兵の刃を一割二分に、着いた後に三割五分へ（?k1225nd=0 で前）
    if (K1223ND) escort.npcTakeMult = K1225ND ? 0.12 : 0.35;
    rt.marker('k15foe', centerOf(escort), '荷の護衛', { red: true, group: escort });
    const N0 = k15Live(escort);
    rt.banner('川上に俵の列', '揚げた米を、城へ担ぎ上げようとしている');
    rt.say('組頭', '川上を見よ！　揚げた俵を担いで山へ運んでおる。組ごと懸かれ', 4.5);
    F.hide.noRout = true; F.hide.fixed = false; F.hide.order = 'attack'; F.hide.anchor.x = at.x + 6; F.hide.anchor.z = at.z + 6; F.hide.focus = null;
    F.k15fight = true;
    const runT0 = rt.t;
    // 12/11 クラウド（act bot：岸の二十五〜三十五m 手前を回り続け、着く輪の十m に入らず八百秒この段のまま）：着く輪を二十六m に（来れば護衛が本人へ寄せる・?k1211tt=0 で前）
    k15Go(rt, 'nd-run', at, /[?&]k1211tt=0(&|$)/.test(globalThis.location?.search || '') ? 10 : 26, '川上で、俵を運ぶ人足と護衛を止めよ', '俵の列', () => {
      if (K1223ND) escort.npcTakeMult = 0.35;
      k15Charge(rt, escort, at);
      rt.objProgress('main', `護衛 ${k15Live(escort)}／${N0}`);
      const t0 = rt.t;
      // 1/02 11 UTC クラウド 鳥取の持ち主（act bot --mobile 1104-2：護衛は見えない南の山道 (-84,-148) から歩いて来て、本人は岸 (-53,-32) で着いた後
      //   それを追って (-72,-117) で十人を討ち切った＝岸の印から六十五m。退けた判定が岸の三十二m 内だけなので、千秒 この段のまま時切れ。
      //   行き先（k15at）も着いた時に切れていて、本人は立ち尽くした）：護衛が最後に居た所（斬り合った所）の三十二m 内でも退けた事にする（?k0102nd=0 で前）
      let lastEc = null;
      const tick = () => {
        if (rt.over || F.k15stage !== 'nida') return;
        const left = k15Live(escort);
        if (K0102ND && left) { const c = escort.center(); lastEc = { x: c.x, z: c.z }; }
        const fought = K0102ND && lastEc && repelled(rt, left, 3, lastEc);
        rt.objProgress('main', `護衛 ${left}／${N0}`);
        // 崖の助けの兵と同じく、地形に残った護衛一人を待ち続けない。
        // 到着後二分半、本人が岸を押さえていれば残兵は荷を捨てて退く。
        // 持ち場の外や、到着前の待ち時間だけでは進めない。
        // 12/05 クラウド 鳥取の持ち主（歴史好き bot --mobile 1034-2：本人が岸の手前 (-29,-24)・印から三十八m で護衛と打ち合い続け、
        //   持ち場の三十二歩に入らず千百秒この段のまま時切れ）：三分たてば、本人が岸の近く（四十八歩内）で戦っていれば残りは荷を捨てて退く（俵は一部山へ＝leaked）
        // 12/05 13:10 UTC クラウド 鳥取の持ち主（act bot --mobile 1304：この段が154→228秒＝七十四秒。他の回は二十秒余り・一戦が7分を越える元の一つ）：
        //   崖の助けの兵の段と同じく、着いて四十五秒たち護衛の半ばを討って本人が持ち場を守っていれば、残りは荷を捨てて退く
        if (repelled(rt, left, 3, at) || fought || rt.t - t0 > 45 && repelled(rt, left, Math.ceil(N0 / 2), at) || rt.t - t0 > 150 && repelled(rt, 0, 0, at) ||
            rt.t - t0 > 180 && nearBank(rt, at, 48)) return phase2();
        rt.after(0.5, tick, true);
      };
      tick();
    }, { limit: 60 });
    function phase2() {
      k15Rout(rt, escort, K.CASTLE); k15Rout(rt, porters, K.CASTLE);
      rt.unmark('k15foe');
      // 手間取れば一部の俵は山へ運ばれる（補給を通す＝戦が長引く。後の段で城が長く持つ）
      const leaked = rt.t - runT0 > 150;
      rt.banner(leaked ? '残る俵を押さえた' : '俵は川へ落ちた',
        leaked ? '一部の米は城へ届いた。残る人足は荷を捨てて退く' : '人足は荷を捨てて山へ逃げた');
      if (leaked) { F.ttLeak = (F.ttLeak || 0) + 1; F.ttSiege = (F.ttSiege ?? 100) - 20; rt.after(3, () => { if (!rt.over) rt.say('組頭', '幾俵かは山へ運ばれた。城がその分、長う持つ', 4); }, true); }
      sfx('wade', 0.6);
      const deed = leaked ? '城へ運ぶ俵を一部止めた' : '城へ運ぶ俵を止めた';
      rt.award((t) => t.side.push(deed), deed);
      // 城から助けの兵が崖道を降りて来る（戦況が変わる）
      // 12/11 クラウド（kaito_play_1211 の15）：助けの兵が、岸で斬り合う本人の六m 脇（崖の下の一点）に急に立っていた。
      //   岸道の内（歩ける所）で、画面に見えない所のうち本人から一番遠い点に立てて寄せる。見えない所が無ければ一番遠い点。?k1211tt=0 で前
      let helpAt = cliff;
      if (K1211TT) {
        const P = rt.player.u.pos; let best = null, bd = -1, bestHid = null, hd = -1;
        for (let z = -62; z <= -36; z += 2) for (const x of [-50, -48, -46]) {
          if (!bankColumn.spawnPointOK(x, z)) continue;
          const d = Math.hypot(x - P.x, z - P.z);
          if (d > bd) { bd = d; best = { x, z }; }
          if (d > hd && !inViewSpot(rt, x, z, 5)) { hd = d; bestHid = { x, z }; }
        }
        helpAt = (bestHid && hd > 12 ? bestHid : best) || cliff;
      }
      const help = enemyGroup(rt, { ...bankColumn, fixed: true, name: '城の助けの兵', faction: 'mori', anchor: helpAt, facing: Math.PI, width: 8, aggro: 18, morale: 60 },
        // 補給の護衛と違い、城から出るのは飢えた籠城兵。12/12 鳥取の持ち主：12/04 kaito「旗を持っていない兵は無しに」で
        //   足軽・弓にも毛利の指物を（天王寺の関所 指物無し 10＝城の助けの兵 → 0）
        dress([{ type: 'samurai', n: 1, o: { name: '城の徒士頭', flag: 'mori', flagScale: 0.6 } }, { type: 'ashigaru', n: 9 }, { type: 'bow', n: 2 }], K.KIKKAWA));
      K.hungryLook?.(help);
      if (K1223ND) help.npcTakeMult = 0.35;
      if (K1219POP) help.popOk = true;   // 12/19：岸道の見えない点に立てる（spawn_hide で山の端 (-23,-94) へ移され、百秒降りて来なかった）
      F.nidaGroups.push(help);
      const H0 = k15Live(help);
      k15Scenes(rt, [
        // 11/18 クラウド持ち主（描かずの数え）：城兵は岸の斬り合いのすぐ脇に生まれ、味方が十数秒で討つ。札が五秒遅れて出ると三秒で消えていた。生まれてすぐ札と印を出す
        [1, () => { rt.say('足軽', '崖道から城の兵が降りて来るぞ！', 3.5); rt.army.play?.('eshout', help.center(), 0.7); }],
        [0.5, () => {
          k15Charge(rt, help, at);
          rt.marker('k15foe', centerOf(help), '城の助けの兵', { red: true, group: help });
          rt.obj('main', '崖道から降りる城兵を押し返せ', 'main', true);
          // 11/10 鳥取の係：印だけでは bot が岸の手前（-35,-30）に立ったまま撃退の輪（32歩）に入らず止まった。行き先を持たせる
          F.k15at = { id: 'nd-help', at: () => at, r: 6, t0: rt.t, fight: true };
          const t0 = rt.t;
          const tick = () => {
            if (rt.over || F.k15stage !== 'nida') return;
            const left = k15Live(help), el = rt.t - t0;
            rt.objProgress('main', `城兵 ${left}／${H0}`);
            // 11/9 二巡：崖の上に残った弓二人が下りて来ず、三人まで減らせずに十五分止まった。
            //   半ばを討って一分余り経てば、本人が持ち場を守っている時に残りが引き上げる。
            //   放置や持ち場からの離脱を、時間だけで撃退の手柄にしない。
            // 11/10 鳥取の係：崖の上の城兵が下りず、半ばを討てないまま刻限まで止まった。二分半、本人が岸を守っていれば引き上げる
            if (repelled(rt, left, 3, at) || (el > 75 && repelled(rt, left, Math.ceil(H0 / 2), at)) || el > 150 && repelled(rt, 0, 0, at) || el > 180 && nearBank(rt, at, 48)) {   // 12/05：護衛の段と同じく岸の近くで三分
              F.k15at = null;
              k15Rout(rt, help, K.CASTLE); rt.unmark('k15foe');
              rt.say('組頭', '城兵は崖を逃げ戻った。追うな。退き太鼓じゃ', 4);
              rt.award((t) => t.side.push('崖道の城兵を押し返した'), '崖道の城兵を押し返した');
              F.hide.order = 'hold'; F.hide.focus = null;
              rt.after(3, () => { if (!rt.over) done(); }, true);
              return;
            }
            rt.after(0.5, tick, true);
          };
          tick();
        }],
      ], null, () => F.k15stage !== 'nida');   // 段が先へ進んだ後に、古い行き先（nd-help）を書き込まない（11/18 K358）
    }
  }
