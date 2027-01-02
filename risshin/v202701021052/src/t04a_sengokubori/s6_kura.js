// 千石堀城 ⑥（K652② 11/25 Sanae）「焼けた蔵の裏」：煙硝蔵が燃え上がった後も、本丸の奥の塀の際に根来の鉄砲衆が籠って撃ち続ける。
// 史実の流れ：千石堀城は煙硝蔵に火が入って落ちたが、城兵は降らず、ほとんどが討死した（最後の一人まで撃った）。煙の中で奥の手を討つ段。
import { P, NEGORO } from './scene.js';
import { troops, reports, move, smoke, breath } from '../toyo15/kit.js';
import { hiddenFrom } from '../bhelp.js';

// 降参や深手で戦えない者は、残兵の数と崩れの判定から外す。
const fighting = (g) => g && !g.routed ? g.units.reduce((n, u) => n + (u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.surrender && !u.downed && !u.woundOut ? 1 : 0), 0) : 0;
const repelled = (g, k) => !!g && fighting(g) <= Math.floor(g.units.length * k);

const BACK = { x: -12, z: 40 };
// 12/25 08:40 UTC クラウド 紀州の持ち主（描かずの当て prototype/tools/_sen_s67trace.mjs）：共通の隠し（spawn_hide.js の陣の出所）が、
//   本丸の奥に籠る根来衆（BACK）を (-3,120) へ、蔵の陰の衆を (73,11) へ移し、本人の前に敵が来るまで三十〜六十秒歩かせていた（段6 の九十秒で本人の討1）。
//   籠っている者・塀の陰に伏せた者なので、その場から出す（popOk）・上限で削らない（capKeep）。数と強さは同じ。?k1225s67pop=0 で前
const POP_OFF = /[?&]k1225s67pop=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '');
const pop = (g) => { if (g && !POP_OFF) g.popOk = true; return g; };
const keep = (n) => (POP_OFF ? {} : { capKeep: n });   // 本丸の奥・西の塀の際（燃える蔵 9,33 から二十歩離す）
// 12/26 03:20 UTC クラウド 紀州の一時間の持ち主（act bot 0237 の一戦目：段6 は 549→582秒の三十三秒で本人の討0＝寄せ手の四組が討って明けた・K1497「任務は本人がやらないと進まない」）：
//   千石堀の逆寄せ（k1225sgwv2）・北の木戸（k1225sgkd）と同じく、籠った根来衆は本人でない者の刃を三割だけ受ける（共通の takeNonPlayer）。数・強さ・刻限は同じ。?k1226sgk6=0 で前
const TOUGH_OFF = /[?&]k1226sgk6=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '');
const tough = (g) => { if (g && !TOUGH_OFF) for (const u of g.units) u.takeNonPlayer = 0.3; return g; };
// 12/31 K1756-104 kyou7（この段の本人の討ち 0〜2・待ち 百二十〜百八十五秒の根）：籠った衆の持ち場は本人から八十 m 内なので、共通の「目の前に湧かせない」（bhelp.js K1228）が
//   城の外の東の堀の先 (98,41)・南の野 (-50,144) へ移し、堀を渡れずそこで立ったまま段が終わらなかった（popOk は組んだ後の印で、この移しには効かない）。
//   K1228 の城の決まり（守り手は同じ曲輪の内で、本人から三十 m より遠く画面の外か建物の陰から歩いて来る）を、この二組を組む間だけ本丸の曲輪で使う。隠れる所が無ければ前の通り。数・強さは同じ。?k1756kr=0 で前
const KR = !/[?&]k1756kr=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '');
const HON = [[-19, 13], [19, 13], [19, 44], [-19, 44]];   // 塀（x±24）の内へ並びの幅だけ控えた形。縁まで使うと組の端が塀の外へ出て、そこで立ち止まった
const KAGE = { x: -18, z: 43 };   // 二の手の持ち場（蔵の陰）
const hid = (rt, at) => hiddenFrom(rt, at, { facing: Math.PI, cas: { poly: HON } });
const inHon = (rt, at, make) => {
  if (!KR || !hid(rt, at)) return make();
  const L = rt._k1228cas; rt._k1228cas = [{ team: 1, polys: [HON], all: [HON], gaps: [] }];
  try { return make(); } finally { rt._k1228cas = L; }
};
const mkKura = (rt, F) => (F.kura = tough(pop(inHon(rt, BACK, () => troops(rt, false, '本丸の奥の根来衆', BACK, [{ type: 'gun', n: 3 }, { type: 'ashigaru', n: 6 }, { type: 'samurai', n: 2 }], NEGORO, { aggro: 16, seek: 26, facing: Math.PI, ...keep(11) })))));
// 籠った衆は、本人が本丸へ入る前（二の丸の段の後ろ半ば〜本丸の段）の、本丸の奥が見えない間に持ち場へ就かせておく（s4・s5 の tick から毎コマ呼ぶ・見るのは一秒に一度）。段6 まで奥で構えて待つ
export function komoru(rt, F) {
  if (!KR || F.kura || (F._k1N || 0) > rt.t) return;
  F._k1N = rt.t + 1;
  if (!hid(rt, BACK)) return;
  const g = mkKura(rt, F); g.stay = true; g.aggro = 6; g.seekRange = 8;
}
export default {
  goal: '燃える蔵の裏で、籠った根来の鉄砲衆を討て',
  pin: { ...BACK, label: '本丸の奥' },
  enter(rt, F) {
    breath(rt, 0.3);
    if (F.kura && !F.kura.routed && fighting(F.kura)) { F.kura.stay = false; F.kura.aggro = 16; F.kura.seekRange = 26; F.kura.order = 'attack'; }
    else { F.kura = null; if (!KR || hid(rt, BACK)) mkKura(rt, F).order = 'attack'; }
    // 11/28 クラウド 紀州の持ち主：四組が同じ一点 (-4,34) へ寄って筒井の十六人が一つに重なった（act bot 637秒）→組ごとに横へ並べる（燃える蔵 9,33 から離す）
    const SPOT = [{ x: -4, z: 34 }, { x: -11, z: 30 }, { x: 1, z: 28 }, { x: -6, z: 25 }];
    [F.friends, F.follow, F.hori, F.hase].forEach((g, i) => { if (g && g.count > 0) {
      move(g, SPOT[i], true);
      g.onArrive = (q) => { q.onArrive = null; if (F.step === 6) { q.order = 'attack'; q.seekRange = Math.max(q.seekRange || 0, 30); } };
    } });
    rt.say('組頭', '蔵の裏の塀際から、まだ撃って来る！　煙に紛れて寄れ！', 3.5);
    reports(rt, [
      [14, '足軽', '根来の者は降らぬのか……。蔵が燃えても撃って来るぞ'],
      [34, '羽柴秀次', '一人も残すな。ここで残せば、根来寺で同じ鉄砲に撃たれる'],
    ]);
  },
  tick(rt, dt, t) {
    const F = rt.flags;
    smoke(rt, Math.max(0.3, 0.6 - t * 0.003));
    // 蔵の裏へ向かう寄せ手が瓦礫で止まったら、その場から敵を探す。
    if ((F.kuraStuckT = (F.kuraStuckT || 0) - dt) <= 0) {
      F.kuraStuckT = 5;
      for (const g of [F.friends, F.follow, F.hori, F.hase]) {
        if (!g || g.order !== 'move' || !(g.count > 0)) continue;
        const c = g.center(); if (!c) continue;
        const w = g._kuraAt; g._kuraAt = { x: c.x, z: c.z, n: w && Math.hypot(w.x - c.x, w.z - c.z) < 1 ? w.n + 1 : 0 };
        if (g._kuraAt.n >= 2) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.seekRange = Math.max(g.seekRange || 0, 30); g._kuraAt = null; }
      }
    }
    // 隠れて組める所が無いまま段に入った時：見えない所が出来るまで十五秒待ち、それでも無ければ前の通り
    if (!F.kura && (F._k1N || 0) <= rt.t) { F._k1N = rt.t + 0.5; if (t > 15 || hid(rt, BACK)) mkKura(rt, F).order = 'attack'; }
    // 二の手：蔵の脇の塀の陰に伏せていた者が、煙の中から斬り込む（一の手が崩れかけた時）
    // 隠れて組める所が本丸の内に無い間（本人が塀際に居る）は十五秒まで待つ。前は城の外の南の野へ出て八十秒戻らなかった（?k1756kr=0 で前）
    let k2 = !F.kura2 && t > 20 && (repelled(F.kura, 0.5) || t > 75);
    if (k2 && KR) { F._k2W ??= t; if (t < (F._k2N || 0)) k2 = false; else { F._k2N = t + 0.5; if (t - F._k2W < 15 && !hid(rt, KAGE)) k2 = false; } }
    if (k2) {
      F.kura2 = tough(pop(inHon(rt, KR ? KAGE : { x: -18, z: 44 }, () => troops(rt, false, '蔵の陰の根来衆', KR ? KAGE : { x: -18, z: 44 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5 }], NEGORO, { free: true, aggro: 20, seek: 30, ...keep(7) }))));
      F.kura2.order = 'attack';
      rt.say('組頭', '塀の陰にまだおる！　斬り込んで来るぞ！', 3);
    }
    // 12/05 17:30 UTC クラウド 紀州の持ち主（歴史好き bot --mobile 340秒 ★★「まわり35mの20人のうち9人が止まったまま」・本丸の奥の根来衆[attack]7）：
    //   塀の際の刀・槍の者が、狙いの無いまま持ち場で立ち尽くした。六秒その場を動かない者は、三十m 内の寄せ手へ打ち掛かる（鉄砲は撃つので除く・数と強さは同じ）
    if ((F.kuraIdleT = (F.kuraIdleT || 0) - dt) <= 0) {
      F.kuraIdleT = 1;
      for (const g of [F.kura, F.kura2]) for (const u of (g && !g.routed ? g.units : [])) {
        if (!u.alive || u.fleeing || u.target?.alive || u.atk || u.type === 'gun' && !u.sidearm) { u._kiT = null; continue; }
        if (u._kiT == null || Math.hypot(u.pos.x - u._kiX, u.pos.z - u._kiZ) > 0.8) { u._kiX = u.pos.x; u._kiZ = u.pos.z; u._kiT = t; continue; }
        if (t - u._kiT < 6) continue;
        u._kiT = t;
        const e = rt.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !rt.army.wallBetween(u.pos, u.team, o.pos));
        if (e) { u.target = e; u.moveTo = null; u.aiT = 2; }
      }
    }
    // 少数の残兵が障害物の向こうで動けず、最後の一人を探し続ける事を防ぐ。
    // 交戦中や本人の近くの兵は対象にせず、長く孤立した組だけ崩れる。
    if ((F._kuraRoutCheck = (F._kuraRoutCheck || 0) - dt) <= 0) {
      F._kuraRoutCheck = 5;
      for (const g of [F.kura, F.kura2]) {
        if (!g || g.routed) continue;
        const active = g.units.filter(u => u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.surrender && !u.downed && !u.woundOut);
        const c = g.center();
        if (!c || !active.length || active.length > 3 || active.some(u => u.atk || (u.target?.alive && !rt.army.wallBetween(u.pos, u.team, u.target.pos)) || (Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 12 && !rt.army.wallBetween(u.pos, u.team, rt.player.u.pos)))) { g._isolated = null; continue; }
        const old = g._isolated;
        g._isolated = { x: c.x, z: c.z, n: old && old.count === active.length && Math.hypot(old.x - c.x, old.z - c.z) < 1 ? old.n + 1 : 0, count: active.length };
        if (g._isolated.n >= 4) { g.noRally = true; g.routed = true; g.order = 'flee'; }
      }
    }
    // 持ち場で戦い続けた後も残兵が塀に詰まった時は、寄せ手が押し返す。
    if (t > 120 && Math.hypot(rt.player.u.pos.x - BACK.x, rt.player.u.pos.z - BACK.z) < 30) {
      for (const g of [F.kura, F.kura2]) if (g && !g.routed) { g.noRally = true; g.routed = true; g.order = 'flee'; }
    }
    if (F.kura && rt.objProgress) rt.objProgress('main', `本丸の根来衆 あと${fighting(F.kura) + fighting(F.kura2)}人`);
    // 二の手まで戦える者がいなくなったら、最低時間を待たずに進む。
    return !!F.kura2 && (t > 45 || fighting(F.kura) + fighting(F.kura2) === 0) && repelled(F.kura, 0.25) && repelled(F.kura2, 0.25);
  },
  leave(rt, F) { for (const g of [F.kura, F.kura2]) if (g) { g.noRout = false; g.morale = 0; } },
  foes: (rt) => [rt.flags.kura, rt.flags.kura2],
  botR: 26, botLeash: 34,
  max: Infinity,
};
