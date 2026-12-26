// 千石堀城 ⑦（K652② 11/25 Sanae）「後詰」：本丸が落ちかけた所へ、近くの積善寺城・畠中城に籠る根来衆の一手が、二の丸を抜けて本丸の門へ駆け込む。
// 史実の流れ：千石堀・積善寺・畠中・沢の城は同じ日に攻められ、積善寺の根来衆は降らず、畠中は自ら火を掛けて退いた。落ちる城へ駆け付けた者を本丸の門で迎え撃つ段（一手の動きは描き足し）。
import { NEGORO } from './scene.js';
import { troops, reports, move, smoke, breath } from '../toyo15/kit.js';

// 降参や深手で戦えない者は、残兵の数と崩れの判定から外す。
const fighting = (g) => g && !g.routed ? g.units.reduce((n, u) => n + (u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.surrender && !u.downed && !u.woundOut ? 1 : 0), 0) : 0;
const repelled = (g, k) => !!g && fighting(g) <= Math.floor(g.units.length * k);

const GATE = { x: 0, z: 12 };   // 本丸の門の内
// 12/24 15:40 UTC クラウド 紀州の持ち主：act bot --mobile 1515 の 780秒「崩れた部隊が、また戦っている（積善寺から駆け付けた根来衆・後詰の二の手 号令 move）」★2＝
//   崩した後も兵の的が残り、段を出る時の move で歩みの下知に戻っていた。崩す時は三木の flee と同じく兵の的を外して逃がす（?k1224gzrt=0 で前）
const GZRT = !/[?&]k1224gzrt=0(&|$)/.test(globalThis.location?.search || '');
function rout(g, to) {
  g.noRally = true; g.routed = true; g.order = 'flee';
  if (!GZRT) return;
  const c = g.center && g.center();
  if (c && to) { const d = Math.hypot(to.x - c.x, to.z - c.z) || 1; g.fleeDir = { x: (to.x - c.x) / d, z: (to.z - c.z) / d }; }
  for (const u of g.units) { if (!u.alive) continue; u.fleeing = true; u.target = null; u.atk = null; if (u._gzDuel) u._gzDuel = false; }
}
const OUT = { x: -34, z: -46 };   // 崩れて落ちる先（二の丸の裏）

// 12/25 08:40 UTC クラウド 紀州の持ち主（描かずの当て prototype/tools/_sen_s67trace.mjs）：共通の隠し（spawn_hide.js の陣の出所）と兵の上限が、
//   二の丸 (0,-24) から駆け込む後詰十六人を (84,-18) の二人に、二の手十一人を (-7,90) の二人にしていた＝本人は門の内 (0,16) で百二十秒だれとも斬り合わず討0、
//   刻限の押し返しで段が締まった。筋書きの駆け込む一手なので、二の丸の内からその場で出し（popOk）・上限で削らない（capKeep）。数と強さは元の作りどおり。?k1225s67pop=0 で前
const POP_OFF = /[?&]k1225s67pop=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '');
const pop = (g) => { if (g && !POP_OFF) g.popOk = true; return g; };
const keep = (n) => (POP_OFF ? {} : { capKeep: n });
export default {
  goal: '本丸の門で、駆け付けた根来の後詰を迎え撃て',
  pin: { ...GATE, label: '本丸の門' },
  enter(rt, F) {
    breath(rt, 0.3);
    F.gozume = pop(troops(rt, false, '積善寺から駆け付けた根来衆', { x: 0, z: -24 }, [{ type: 'ashigaru', n: 10 }, { type: 'samurai', n: 3 }, { type: 'gun', n: 3 }], NEGORO, { free: true, aggro: 18, seek: 30, facing: 0, ...keep(16) }));
    move(F.gozume, { x: 0, z: 10 }, true);
    F.gozume.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; };
    // 11/28 クラウド 紀州の持ち主：四組が同じ一点 (0,16) に重なっていた→門の内で横一列（本丸の幅の内）
    const SPOT = [{ x: 0, z: 16 }, { x: -7, z: 18 }, { x: 7, z: 18 }, { x: 0, z: 22 }];
    [F.friends, F.follow, F.hori, F.hase].forEach((g, i) => { if (g && g.count > 0) {
      move(g, SPOT[i], true);
      g.onArrive = (q) => { q.onArrive = null; if (F.step === 7) { q.order = 'attack'; q.seekRange = Math.max(q.seekRange || 0, 30); } };
    } });
    rt.army.play('toki', { x: 0, z: -20 }, 1);
    rt.say('使番', '積善寺の方から根来衆の一手！　二の丸を抜けて本丸へ来まする！', 3.8);
    reports(rt, [
      [10, '組頭', '門を背にするな！　門の内で槍を揃えて受けよ！'],
      [30, '使番', '畠中の城は、根来衆が自ら火を掛けて退いた由！'],
      [32, '羽柴秀次', '押し返せ。これで千石堀は終いじゃ'],
    ]);
  },
  tick(rt, dt, t) {
    const F = rt.flags;
    smoke(rt, Math.max(0.25, 0.45 - t * 0.002));
    // 11/28 08:55 クラウド 紀州の持ち主：act bot 511〜531秒「長谷川秀一の手 ord=move (0,1)」＝門の内の持ち場へ歩む下知のまま焼けた門の手前で二十秒立った。
    //   本丸の段と同じく、歩みの下知のまま十秒中心が一歩も動かない組は、その場から攻めに替える（敵を探す幅三十）
    if ((F.gzStuckT = (F.gzStuckT || 0) - dt) <= 0) {
      F.gzStuckT = 5;
      // 11/29 08:30 UTC クラウド紀州（関所 --mobile 探り）：後詰の一の手の残り二人が出た所 (0,-24) で歩みの下知のまま四十秒立ち、二の手の残りも (-2,-8) で二十秒立った→後詰の組にも同じ手を当てる
      for (const g of [F.friends, F.follow, F.hori, F.hase, F.gozume, F.gozume2]) {
        if (!g || g.order !== 'move' || !(g.count > 0)) continue;
        const c = g.center(); if (!c) continue;
        const w = g._gzAt; g._gzAt = { x: c.x, z: c.z, n: w && Math.hypot(w.x - c.x, w.z - c.z) < 1 ? w.n + 1 : 0 };
        if (g._gzAt.n >= 2) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.seekRange = Math.max(g.seekRange || 0, 30); g._gzAt = null; }
      }
    }
    // 後詰の侍が本人へ挑む。組全員の集中を避け、周りの味方も迎え撃つ。
    if ((F.gzFocT = (F.gzFocT || 0) - dt) <= 0) {
      F.gzFocT = 2;
      const me = rt.player.u, near = me.alive && Math.hypot(me.pos.x - GATE.x, me.pos.z - GATE.z) < 45 && me.hp >= (me.maxHp || 110) * 0.5;
      for (const g of [F.gozume, F.gozume2]) {
        if (!g) continue;
        if (g.focus === me) g.focus = null;
        let challenger = false;
        for (const u of g.units) {
          if (u._gzDuel && (!near || g.routed || g.order === 'flee')) { if (u.target === me) u.target = null; u._gzDuel = false; }
          if (!challenger && near && !g.routed && g.order === 'attack' && u.alive && !u.fleeing && u.type === 'samurai' && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 25) {
            challenger = true; u.target = me; u._gzDuel = true; u.aiT = Math.min(u.aiT || 0, 0.3);
          }
        }
      }
    }
    // 二の手：一の手が崩れかけた所へ、鉄砲の組が二の丸の塀の上から撃ちかけ、槍が続く
    if (!F.gozume2 && t > 22 && (repelled(F.gozume, 0.5) || t > 75)) {
      F.gozume2 = pop(troops(rt, false, '後詰の二の手', { x: -8, z: -22 }, [{ type: 'gun', n: 3 }, { type: 'ashigaru', n: 8 }], NEGORO, { free: true, aggro: 18, seek: 30, ...keep(11) }));
      move(F.gozume2, { x: -2, z: 8 }, true); F.gozume2.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; };
      rt.say('組頭', '二の手じゃ！　二の丸からまた来るぞ！', 3);
    }
    // 少数の残兵が障害物の向こうで動けず、最後の一人を探し続ける事を防ぐ。
    // 交戦中や本人の近くの兵は対象にせず、長く孤立した組だけ崩れる。
    if ((F._gzRoutCheck = (F._gzRoutCheck || 0) - dt) <= 0) {
      F._gzRoutCheck = 5;
      for (const g of [F.gozume, F.gozume2]) {
        if (!g || g.routed) continue;
        const active = g.units.filter(u => u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.surrender && !u.downed && !u.woundOut);
        const c = g.center();
        if (!c || !active.length || active.length > 3 || active.some(u => u.atk || (u.target?.alive && !rt.army.wallBetween(u.pos, u.team, u.target.pos)) || (Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 12 && !rt.army.wallBetween(u.pos, u.team, rt.player.u.pos)))) { g._isolated = null; continue; }
        const old = g._isolated;
        g._isolated = { x: c.x, z: c.z, n: old && old.count === active.length && Math.hypot(old.x - c.x, old.z - c.z) < 1 ? old.n + 1 : 0, count: active.length };
        if (g._isolated.n >= 4) rout(g, OUT);
      }
    }
    // 持ち場で戦い続けた後も残兵が塀に詰まった時は、寄せ手が押し返す。
    if (t > 120 && Math.hypot(rt.player.u.pos.x - GATE.x, rt.player.u.pos.z - GATE.z) < 30) {
      for (const g of [F.gozume, F.gozume2]) if (g && !g.routed) rout(g, OUT);
    }
    if (rt.objProgress) rt.objProgress('main', `根来の後詰 あと${fighting(F.gozume) + fighting(F.gozume2)}人`);
    // 二の手まで戦える者がいなくなったら、最低時間を待たずに進む。
    return !!F.gozume2 && (t > 35 || fighting(F.gozume) + fighting(F.gozume2) === 0) && repelled(F.gozume, 0.25) && repelled(F.gozume2, 0.25);
  },
  leave(rt, F) { for (const g of [F.gozume, F.gozume2]) if (g) { g.noRout = false; g.morale = 0; if (GZRT && g.routed) rout(g, OUT); else move(g, OUT); } },
  foes: (rt) => [rt.flags.gozume, rt.flags.gozume2],
  botR: 26, botLeash: 40,
  max: Infinity,
};
