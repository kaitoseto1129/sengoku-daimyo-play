// ======================================================================
// 森部 未の刻：近江猿楽の若衆（docs/direction/moribe.md 4章・6章「未の刻 若衆」・renraku 12/09 kaito）
//   『信長公記』首巻：一年前に美濃へ来た近江の猿楽の若衆を、一人は長井甲斐守、一人は日比野下野守が召し置いていた。
//   この度、二人とも主と「手と手を取合」、主従枕を並べて討死【史】。
//   両将の旗本の侍の一人ずつを若衆にし、主が倒れたら逃げずに主の亡骸へ寄り、その脇で討たれる（倒すのは近くの織田の本物の一撃＝K708）。
//   声も字も出さない（雨音だけ）。?k_wakashu=0 で前の作り。
// ======================================================================
import { localPoint } from '../army_local_way.js';
const OFF = /[?&]k_wakashu=0/.test(globalThis.location?.search || '');
const live = (u) => u && u.alive && !u.gone && !u.dying;

export function prepare(rt) {
  if (OFF) return;
  const F = rt.flags, v = (F.wakashu = []);
  for (const g of [F.HM, F.HN]) {
    const lord = g?.units?.find((u) => u.type === 'busho');
    const w = g?.units?.find((u) => u.type === 'samurai' && live(u));
    if (!lord || !w) continue;
    w.name = '近江の若衆';
    // 主が倒れるまでは狙いの外（敵味方とも斬りかからず、任務の旗本の数・討ち破りの数にも入れない）。
    w.noTarget = true; w.civ = true;
    v.push({ g, lord, w });
  }
  if (!v.length) return;
  // 主の亡骸のそばへ着くまでは討たれない（命を一つ残す）。主より先に斬り合いで倒れると、枕を並べられない。
  const damage = rt.army.damage;
  rt.army.damage = function (t, amount, ...rest) {
    const s = amount > 0 && v.find((x) => x.w === t);
    if (s && s.w && !s.ask && amount >= t.hp - 1) amount = Math.max(0, t.hp - 1);
    return damage.call(this, t, amount, ...rest);
  };
  // 傷の失血など、刃の外の道で倒される時も、主が倒れる前は止める。
  const kill = rt.army.kill;
  rt.army.kill = function (t, ...rest) {
    const s = v.find((x) => x.w === t);
    if (s && s.w && !s.ask && t.alive) { t.hp = Math.max(1, t.hp || 0); if (t.wounds) t.wounds.bleed = 0; return; }
    return kill.call(this, t, ...rest);
  };
}

export function tick(rt) {
  const v = rt.flags.wakashu;
  if (!v?.length || rt.over) return;
  for (const s of v) {
    if (s.done) continue;
    const { lord, w } = s;
    if (!live(w)) { s.done = true; continue; }
    if (lord.alive && !lord.gone) {
      // 召し置かれた若衆は主の身の回り（三m の内）に付き従う。主から離れた時だけ戻し、そばでは兵の判断のまま斬り合う。
      const dl = Math.hypot(w.pos.x - lord.pos.x, w.pos.z - lord.pos.z);
      if (dl > 3.5) {
        w.coopUntil = rt.army.time + 0.6; w.fleeing = false; w.target = null; w.atk = null; w.watch = null;
        const sd = (w.id & 1) ? 1 : -1, rx = Math.cos(lord.heading || 0), rz = -Math.sin(lord.heading || 0);
        w.moveTo = localPoint(rt.army, w, s.q || (s.q = { x: 0, z: 0, waka: true }), lord.pos.x + rx * 1.6 * sd, lord.pos.z + rz * 1.6 * sd);
        s.follow = true;
      } else if (s.follow) { s.follow = false; w.moveTo = null; w.coopUntil = 0; }
      continue;
    }
    // 主が倒れた：落馬して地に着くまで少し待ってから亡骸の位置を取る。
    if (s.t == null) { s.t = rt.t; continue; }
    if (rt.t - s.t < 1.2) continue;
    if (!s.at) {
      const a = Math.random() * Math.PI * 2;
      s.at = { x: lord.pos.x + Math.sin(a) * 0.9, z: lord.pos.z + Math.cos(a) * 0.9 };
    }
    // 逃げず、斬り合わず、主のそばへ行く（兵の判断を休ませ、行き先だけを持たせる＝coop_phone.js と同じ道）。
    const A = rt.army;
    w.coopUntil = A.time + 1;
    w.fleeing = false; w.routIn = 0; w.target = null; w.watch = null; w.atk = null; w.swing = null; w.charging = false;
    const d = Math.hypot(w.pos.x - s.at.x, w.pos.z - s.at.z);
    if (!s.ask && d > 0.7 && rt.t - s.t < 45) {
      w.moveTo = localPoint(A, w, s.q || (s.q = { x: 0, z: 0, waka: true }), s.at.x, s.at.z);
    } else {
      // 主の脇に着いた：主の方を向いてその場に留まり（押されても戻る・離れない）、近くの織田の本物の一撃を待つ（K708）。
      if (!s.stay) s.stay = { x: w.pos.x, z: w.pos.z, waka: true };
      w.moveTo = Math.hypot(w.pos.x - s.stay.x, w.pos.z - s.stay.z) > 0.5 ? s.stay : null;
      w.facing = Math.atan2(lord.pos.x - w.pos.x, lord.pos.z - w.pos.z);
      if (!s.ask) { s.ask = rt.t; w.noTarget = false; w.civ = false; w.mustLive = false; A.kill(w, null); }
      // 討つ者が近くに居なければ、四十m の内の織田の槍・侍を一人ずつ呼んで本物の一撃で討たせる（二秒ごと）。
      else if (!s.off && rt.t - s.ask <= 40 && !(s.callT > rt.t - 2)) {
        s.callT = rt.t;
        const o = A.nearestEnemy(w, 40, (e) => !e.isPlayer && !e.fleeing && !e.civ && !e.isStruct && !e.mounted && e.type !== 'gun' && e.type !== 'bow' && e.type !== 'busho' && !e.dying && !e.downed);
        if (o) { o.target = w; o.watch = null; o.aiT = Math.max(o.aiT || 0, 1.5); }
      }
      // 四十秒たっても討たれなければ、主の亡骸に寄り添ったまま狙いの外へ戻す（任務の数を止めない）。
      else if (!s.off && rt.t - s.ask > 40) { s.off = true; w.noTarget = true; w.civ = true; }
    }
  }
}
