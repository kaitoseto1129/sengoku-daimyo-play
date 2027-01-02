// 使番の騎馬（courier.js）：本陣で命を受け → 道を駆け → 味方の部隊の頭に着いて馬を止め、伝え → その時に初めて命令が変わり → 本陣へ戻る。
// battle.js の buildCouriers が作った騎馬（rt.couriers）を、updateCouriers から courierTick(rt, dt) で動かす。毎コマ new しない（持ち物は初めに一度）。
// 見えている間は消さない。消えるのは討たれた時だけ（命は届かない。しばらくして本陣から新しい使番が出る）。
import { logEvent } from './senkyo.js';
import { runnerBlocked, honjinPos, RUNNER_SPEED } from './denrei.js';
import { animateHorse, RIDE } from './units.js';
import { seenSpot, inViewSpot } from './spawn_sight.js';
import { UMA_MUKI, umaMuki } from './uma_muki.js';

const K1756B = !/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '');
const TURNS = [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6];
const WAIT_HONJIN = [6, 12];     // 本陣で次の命を待つ秒
const GIVE_SEC = 2.6;            // 頭の前で馬を止めて伝える秒
const TAKE_SEC = 1.6;            // 本陣で命を受ける秒
const ARRIVE = 4;                // 頭にこの内まで寄れば着いた
const RESPAWN = 45;              // 討たれてから次の使番が出るまで
const SAY_GAP = 8;               // 知らせの同じ型は 8 秒に一度

// 01/02 鳥取の持ち主（自動の目「秀吉が床几でなく馬上」）：控えの所が本陣の大将の 3〜4m 脇＝陣幕の内で、座った大将の横に騎馬が立ち、大将が馬上に見えた。
//   戦の def.courierHome(rt) があれば、そこを控えの所にする（書いた戦だけ変わる・?k0102ch=0 で前）
const K0102CH = !/[?&]k0102ch=0(&|$)/.test(globalThis.location?.search || '');
function homeOf(rt) {
  const team = rt.player.u.team;
  if (K0102CH && team === 0 && typeof rt.def?.courierHome === 'function') { const q = rt.def.courierHome(rt); if (q) return q; }
  return honjinPos(rt, team) || rt.player.u.pos;
}
function headOf(g) {
  const l = g.leader;
  if (l && l.alive && !l.gone && l.pos) return l.pos;
  return g.center();
}
function eligible(rt, g, team) {
  return g.team === team && g.count >= 6 && !g.routed && !g.isRunner && !g.people && !g.isPlayerSquad && !g.clashSide && !g.recyclable && g.units && g.units.length;
}
function say(rt, key, text, group) {
  const S = rt._courierSay || (rt._courierSay = {});
  if ((S[key] ?? -99) + SAY_GAP > rt.t) return;
  // 出発と到着を合わせ、同じ組の知らせは三十秒に一度まで。
  if (group && (group._courierNoticeT ?? -99) + 30 > rt.t) return;
  S[key] = rt.t;
  if (group) group._courierNoticeT = rt.t;
  if (rt.bark) rt.bark(text);
}
function log(rt, c, ev, g) {
  const L = rt.courierLog || (rt.courierLog = []);
  if (L.length < 400) L.push({ t: Math.round(rt.t * 10) / 10, c: c.id, ev, g: g ? (g.name || g.kind || '') : '', x: Math.round(c.m.position.x), z: Math.round(c.m.position.z) });
  logEvent(rt, 'courier' + ev, { team: rt.player.u.team, who: g ? (g.name || '') : '' });
}

// この使番が運ぶ命：頭の隊の様子で決める（今の命令の仕組み＝g.order・seekRange・士気）
function giveOrder(rt, g) {
  if (!g.count || g.routed) return '';
  if (g.morale < 40) { g.morale = Math.min(100, g.morale + 12); return '隊を励ました'; }
  if (g.order !== 'attack' && g.ai === true && !g.noAI && !g.guard && !g.reserve && g.order !== 'retreat') {
    g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 45);
    for (const u of g.units) if (u.alive) u.aiT = 0;
    return 'その隊が前へ出る';
  }
  g.morale = Math.min(100, g.morale + 5);
  // 遊び手への下知に見える言い方を避け、届け先の隊の様子を報せる。
  return g.order === 'retreat' ? 'その隊は退いている' : g.guard || g.reserve || g.order !== 'attack' ? 'その隊は持ち場を守っている' : '隊を励ました';
}

function pickTarget(rt, c, team) {
  const home = c.m.position;
  let best = null, bs = -1e9;
  for (const g of rt.army.groups) {
    if (!eligible(rt, g, team)) continue;
    const o = rt.couriers.find((x) => x !== c && x.st && x.st.g === g);
    if (o) continue;
    const p = headOf(g);
    const d = Math.hypot(p.x - home.x, p.z - home.z);
    if (d < 25) continue;   // 本陣のすぐそばの隊（馬廻）へは走らない
    const since = rt.t - (g._courierT ?? -99);
    if (since < 40) continue;
    const sc = (100 - g.morale) / 8 + (g.order !== 'attack' ? 4 : 0) - d / 40 + Math.random() * 3;
    if (sc > bs) { bs = sc; best = g; }
  }
  return best;
}

// 前へ。壁・柵・建物・水を避け、小刻みに回り道を試す。進めた長さを返す
function advance(rt, c, tx, tz, dt, spd) {
  const w = rt.world, m = c.m.position;
  let want = { x: tx, z: tz };
  if (w?.def?.runnerWay) {
    const u = c._wayU || (c._wayU = { team: rt.player.u.team, group: { isRunner: true }, pos: { x: 0, z: 0 } });
    u.pos.x = m.x; u.pos.z = m.z;
    want = w.def.runnerWay(rt.army, u, want) || want;
  }
  const dx = want.x - m.x, dz = want.z - m.z, L = Math.hypot(dx, dz) || 1;
  const water = w?.waterSpeedAt ? w.waterSpeedAt(m.x, m.z, true) : 1;
  let dist = Math.min(L, spd * water * dt), done = 0;
  const lim = (w?.def?.moveLim || 176) - 1;
  while (dist > 0.001) {
    const step = Math.min(0.6, dist);
    let moved = false;
    for (const a of TURNS) {
      const cs = Math.cos(a), sn = Math.sin(a);
      const nx = m.x + ((dx * cs - dz * sn) / L) * step, nz = m.z + ((dx * sn + dz * cs) / L) * step;
      if (runnerBlocked(rt, nx, nz) || (Math.abs(nx) > lim && Math.abs(nx) > Math.abs(m.x)) || (Math.abs(nz) > lim && Math.abs(nz) > Math.abs(m.z))) continue;
      c.face = Math.atan2(nx - m.x, nz - m.z); m.x = nx; m.z = nz; moved = true; break;
    }
    if (!moved) break;
    dist -= step; done += step;
  }
  return done;
}

// 壁や柵の中に出てしまったら、近くの通れる所へ寄せる（初めと、動けなくなった時だけ）
function freeSpot(rt, m) {
  // 戦場の端（moveLim）の外へは寄せない（11/11 小田原：井伊の陣の脇の使番が x=177 の端の外で控え続けた）
  const lim = (rt.world?.def?.moveLim || 176) - 1;
  if (!runnerBlocked(rt, m.x, m.z) && Math.abs(m.x) <= lim && Math.abs(m.z) <= lim) return;
  for (let r = 2; r <= 14; r += 2) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r;
    if (Math.abs(x) > lim || Math.abs(z) > lim) continue;
    if (!runnerBlocked(rt, x, z)) { m.x = x; m.z = z; return; }
  }
}
function place(rt, c, moving, dt) {
  const m = c.m, w = rt.world;
  m.position.y = w.heightAt(m.position.x, m.position.z);
  // 向きはなめらかに回す
  let d = c.face - m.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  // 01/01 雲JP88：伝え終えて本陣へ返す時（向きが 180° 替わる）に 0.1 秒で 115° 回っていた → 一コマに回れる分を騎馬の上限（2.4 rad/s）で切る（uma_muki.js・?jp88uma=0 で前）
  if (UMA_MUKI) m.rotation.y = umaMuki(m.rotation.y, m.rotation.y + d * Math.min(1, dt * 8), dt); else
  m.rotation.y += d * Math.min(1, dt * 8);
  c.u.heading = m.rotation.y; c.u.moving = moving ? c.speed : 0;
  c.u.gone = false;
  // 画面の外の使番の馬は脚を動かさない（見えない所は動かさない。kaito 10/19・10/28）。見えた次のコマから続きを動かす
  if (!c.u.offscreen) animateHorse(c.h, dt, moving ? c.speed : 0);
  const seat = c.h.userData.horse?.seat;
  if (seat && c.u.seat) { c.u.seat.matrix.copy(seat).multiply(RIDE.fit); c.u.seat.matrixWorldNeedsUpdate = true; }
  if (moving && Math.random() < dt * 3) w.puff(m.position.x, m.position.z, 2);
}

// 12/05 クラウド F15（1.11「近づくと消える兵」）：討たれる くじ（本当の斬り合いでない）に当たった使番は、倒れずにその場で消える。
//   見えている所（カメラの 60m 内・画面の中）ではくじを引かない（八幡原 act bot：味方の使番の騎馬がカメラの前で消えた）。?k153c=0 で前
const K153_C = typeof location === 'undefined' || !/[?&]k153c=0(&|$)/.test(location.search);
function seenCourier(rt, c) {
  const A = rt.army, v = A._groundView, fr = A._viewFrustum, x = c.m.position.x, y = c.m.position.y + 1.2, z = c.m.position.z;
  if (!v || !fr || (x - v.x) ** 2 + (z - v.z) ** 2 > 60 * 60) return false;
  for (const pl of fr.planes) if (pl.normal.x * x + pl.normal.y * y + pl.normal.z * z + pl.constant < -3) return false;
  return true;
}
// 1/02 雲T6（既定で入り・?tsukai=0 で前）：上の見張りは 60m までで、その先で画面に映る使番はくじに当たるとその場で消えた。霧の手前で画面の中ならくじを引かない（inViewSpot の一か所）
const TSUKAI = typeof location === 'undefined' || !/[?&]tsukai=0(&|$)/.test(location.search);
function struck(rt, c, dt) {
  const team = rt.player.u.team, x = c.m.position.x, z = c.m.position.z;
  if (K153_C && seenCourier(rt, c)) return false;
  if (TSUKAI && inViewSpot(rt, x, z, 2)) return false;
  for (const g of rt.army.groups) {
    if (g.team === team || g.routed || !g.count || g.people || g.isRunner) continue;
    const p = g.center();
    if (Math.abs(p.x - x) > 40 || Math.abs(p.z - z) > 40) continue;
    if (Math.hypot(p.x - x, p.z - z) < 8 + Math.sqrt(g.count) * 0.6 && Math.random() < 0.22 * dt) return true;
  }
  return false;
}

export function courierTick(rt, dt) {
  if (!rt.couriers || !rt.couriers.length || !rt.player || !rt.player.u) return;
  const team = rt.player.u.team;
  const home = homeOf(rt);
  for (const c of rt.couriers) {
    let s = c.st;
    if (!s) {
      s = c.st = { mode: 'wait', t: 6 + c.s * 14 + Math.random() * 4, g: null, order: '' };
      c.id = rt.couriers.indexOf(c);
      c.face = 0;
      c.m.position.set(home.x + (c.id ? 3 : -3), 0, home.z + 4);
      c.m.rotation.y = 0;
      c.m.visible = true; c.u.gone = false;
      freeSpot(rt, c.m.position);
      // K1756-74（b2）：本陣が本人の脇だと、始まりの画面の左上を使番の赤い母衣と馬が塞いだ（稲葉山 t0）。14m内なら背中側の空いた所で控える。?k1756b2=0 で前
      if (K1756B) { const P = rt.player.u, q = c.m.position, near = () => Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 14, h = P.heading || 0, side = c.id ? 3 : -3;
        for (let back = 18; back <= 42 && near(); back += 6) { q.set(P.pos.x - Math.sin(h) * back + Math.cos(h) * side, 0, P.pos.z - Math.cos(h) * back - Math.sin(h) * side); freeSpot(rt, q); } }
      c.speed = RUNNER_SPEED + c.id * 0.8;
    }
    if (s.mode === 'dead') {
      s.t -= dt;
      if (s.t > 0) continue;
      // 12/16 Kaito（四つの見張り pop_watch.js：if02 で使番が本人の 5m 先へ 33〜39m 一息に戻った）：本陣が本人から見える所（60m 内か画面の内）の間は戻さない
      { const P = rt.player.u.pos, hx = home.x + (c.id ? 3 : -3), hz = home.z + 4; let seen = Math.hypot(hx - P.x, hz - P.z) < 60; if (!seen) { try { seen = seenSpot(rt, hx, hz, 2); } catch (e) { seen = false; } } if (seen) { s.t = 2; continue; } }
      s.mode = 'wait'; s.t = 4; s.g = null;
      c.m.position.set(home.x + (c.id ? 3 : -3), 0, home.z + 4);
      c.m.visible = true; c.u.gone = false;
      freeSpot(rt, c.m.position);
    }
    const m = c.m.position;
    let moving = false;
    if (s.mode === 'wait' || s.mode === 'take') {
      // 本陣で控える。次の命を待ち、受ける間は馬を止める
      s.t -= dt;
      if (s.mode === 'wait' && s.t <= 0) {
        const g = pickTarget(rt, c, team);
        if (g) { s.mode = 'take'; s.t = TAKE_SEC; s.g = g; s.order = ''; c.face = Math.atan2(headOf(g).x - m.x, headOf(g).z - m.z); }
        else s.t = 3;
      } else if (s.mode === 'take' && s.t <= 0) {
        s.mode = 'out'; s.stuck = 0; s.t = 0; s.nudged = false; freeSpot(rt, m);
        g_mark(rt, s.g);
        log(rt, c, 'Out', s.g);
        say(rt, 'out', `使番が${s.g.name || '味方の備'}へ走った`, s.g);
      }
    } else if (s.mode === 'out') {
      const g = s.g;
      if (!eligible(rt, g, team)) { s.mode = 'back'; s.stuck = 0; log(rt, c, 'Void', g); }
      else {
        const p = headOf(g);
        const done = advance(rt, c, p.x, p.z, dt, c.speed);
        moving = done > 0;
        s.stuck = done < c.speed * dt * 0.25 ? s.stuck + dt : 0;
        c.face = Math.atan2(p.x - m.x, p.z - m.z);
        if (Math.hypot(p.x - m.x, p.z - m.z) <= ARRIVE) { s.mode = 'give'; s.t = GIVE_SEC; moving = false; log(rt, c, 'Reach', g); }
        // 11/5 詰まっても通れる所へ瞬時に移さない（最大 14m 先へ跳んで、馬が飛んで見えた。鳥取の bot の見回りで 48 回）。六秒詰まれば本陣へ引き返す
        else if (s.stuck > 6) { s.mode = 'back'; s.stuck = 0; log(rt, c, 'Stuck', g); }
        else if (struck(rt, c, dt)) { c.m.visible = false; c.u.gone = true; s.mode = 'dead'; s.t = RESPAWN; log(rt, c, 'Lost', g); say(rt, 'lost', `${g.name || '味方の備'}へ向かった使番が討たれた`); continue; }
      }
    } else if (s.mode === 'give') {
      // 頭の前で馬を止めて伝える。伝え終えた時に初めて命令が変わる
      const g = s.g, p = headOf(g);
      c.face = Math.atan2(p.x - m.x, p.z - m.z);
      s.t -= dt;
      if (s.t <= 0) {
        if (eligible(rt, g, team)) {
          s.order = giveOrder(rt, g);
          log(rt, c, 'Give', g);
          if (rt.replyGroup) rt.replyGroup(g, false, false);
          say(rt, 'give', `${g.name || '味方の備'}に命が届いた。${s.order}`, g);
        }
        s.mode = 'back'; s.stuck = 0;
      }
    } else if (s.mode === 'back') {
      const done = advance(rt, c, home.x, home.z, dt, c.speed);
      moving = done > 0;
      s.stuck = done < c.speed * dt * 0.25 ? s.stuck + dt : 0;
      c.face = Math.atan2(home.x - m.x, home.z - m.z);
      if (Math.hypot(home.x - m.x, home.z - m.z) <= ARRIVE + 1 || s.stuck > 8) {
        s.mode = 'wait'; s.t = WAIT_HONJIN[0] + Math.random() * (WAIT_HONJIN[1] - WAIT_HONJIN[0]); moving = false;
        log(rt, c, 'Back', s.g); s.g = null;
      } else if (struck(rt, c, dt)) { c.m.visible = false; c.u.gone = true; s.mode = 'dead'; s.t = RESPAWN; log(rt, c, 'Lost', null); continue; }
    }
    place(rt, c, moving, dt);
  }
}
function g_mark(rt, g) { g._courierT = rt.t; }
