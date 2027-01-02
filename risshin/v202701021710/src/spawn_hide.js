// 12/14 二つ目（kaito「突然敵が生まれるのはやめて、ちゃんと布陣図通りに布陣」「後から来る援軍は開戦の時から戦場の端にいて歩いて来る」）：
//   見えない所で湧かせて隠す作りはやめ、各側の後詰の群れ（軽い作り・開戦の時から自陣の奥の戦場の端に立つ）を置く。戦の途中で新しく組まれた備
//   （筋書きの波・援軍・補充）は、見える・見えないに関わらず、その群れの所から出て持ち場へ歩く（軽い群れから本物が抜け出る入れ替え＝g._swapIn）。
//   軽い描きとの入れ替え（布陣の表の行・陣立ての備）と、前から居る備への足し（供回り）、塀・櫓の上の撃ち手、本人の組はそのまま。?k1214edge=0 で前（隠す形）
// 一つ目 12/14 kaito（関ヶ原の指摘を全戦に・「急な湧き」「小出し」）：戦の途中（20 秒の後）に、本人の 120m 内のカメラに見えている所へ新しく出た敵の兵は、
//   どの作り（筋書きの enemyGroup・布陣の表・城の打って出る組・逆寄せ）から出ても、同じコマの描く前に、画面の外（横・奥）の歩ける所へ組ごと移し、
//   元の持ち場へ歩かせる（援軍は画面の外から歩いて来る）。units.js が新しい兵を army._born に積み、battle.js の update の終わりにここで見る。
//   外すもの：伏兵（ambush・屈み）・軽い描きとの入れ替え（g._swapIn）・本人の組・g.popOk・塀の向こうでカメラから見えない兵・置き場の無い時（元のまま）。
//   ?k1214hide=0 で前
import { seenSpot, hiddenSpot, inViewSpot } from './spawn_sight.js';
import { fujinFor } from './fujin_place.js';
import { isNoRender } from './world.js';
import { groundAt } from './floors.js';
import { landBorn, reachTick, cutOff } from './k1231_ji.js';
import { N4, tashika } from './k1224_irekae.js';

// 12/24 K1224N4：端の陣から歩いて来る敵の新手は、本人から七十m より遠い間は駆ける（百〜三百m を歩きで一〜二分かけ、着く前に味方に削られて小出しになっていた）。?try=1 の端末だけ・?k1224rn=0 で前
const K1224RN = N4('k1224rn');

const OFF = typeof location !== 'undefined' && /[?&]k1214hide=0\b/.test(location.search);
// 12/18 クラウド F11（K727 稲葉山 act bot 205秒「兵が戦場の外に出た」(310,124)→端 226 へ「一息で飛んだ」12回）：新しい組を端の群れ・陣へ移す時、
//   ずれを持ち場（g.anchor）から測っていた。前を埋める新手（depth_reserve frontFill）は見えない所 q に生まれて持ち場 p を anchor に持つので、
//   兵は群れの所でなく「群れ＋(q−p)」（60〜160m ずれ）へ移され、戦場の外に出た。?f11edge=1 で、このコマに出た兵の真ん中から測る（群れの所へ着く）。既定は切
const F11EDGE = typeof location !== 'undefined' && /[?&]f11edge=1\b/.test(location.search);
// 12/23 K285・K1233：援軍の出所の軽い群れは本物に替わらず、本人が寄ると 60m の輪で消えた（天王寺 36 人）。noFake の戦では描かない（sayu の口を使わない）。?k1223nf=0 で前
const K1223SH = !(typeof location !== 'undefined' && /[?&]k1223nf=0\b/.test(location.search));
const K1219SH_OFF = typeof location !== 'undefined' && /[?&]k1219sh=0\b/.test(location.search);
// 12/25 K1462（全戦：援軍と新手が山・川の向こうに置かれて着かない）：陣・端の群れ・城の奥の群れを出所に選ぶ時、塀だけを見て山・川を見ていなかった。
//   兵の歩き（army_move）はその場の小さな避けしか持たないので、出所から持ち場までの真っ直ぐな線の上に歩けない所（深い川・登れない坂・noClimb）が
//   続けて 18m 以上あれば、その出所は「着けない」として選ばない（陣→端→城の奥→持ち場の近くの見えない所→持ち場のまま、の順に次を見る）。
//   一つの部品（barred）で全戦の三つの選び所（新しい組・足し・最後の関所）を一度に直す。?try=1 の裏・?k1462=0 で前
const K1462 = typeof location !== 'undefined' && /[?&]try=1(&|$)/.test(location.search) && !/[?&]k1462=0(&|$)/.test(location.search);
function reachLine(rt, a, b) {
  const W = rt.world; if (!W?.walkable) return true;
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.min(60, Math.max(1, Math.ceil(L / 6)));
  let run = 0;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (W.walkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) === false) { if (++run >= 3) return false; } else run = 0;
  }
  return true;
}
// 12/30 K1756-61（今福の砦の守り 三組が、六本中六本とも鯰江川の向こう z−98 へ移され、八本に一本は渡れずに砦の段が千秒止まって負けた）：
//   出所の陣（campSpot＝一番近い陣）も塀の内の奥（innerHost）も持ち場の近くの見えない所（hiddenSpot）も「その点が歩けるか」だけを見て、間の川・崖を見ていなかった（K1462 と同じ根。あちらは ?try=1 の裏）。
//   まず持ち場まで歩いて着ける陣・見えない所を探し、一つも無い時だけ前の選び方にする（出る兵の数・刻・見えない決めは同じ）。?k1756kw=0 で前
const K1756KW = !(typeof location !== 'undefined' && /[?&]k1756kw=0(&|$)/.test(location.search));
function hidSpot(rt, c, ok, foe) {
  if (K1756KW) { const q = hiddenSpot(rt, c, (p) => ok(p) && reachLine(rt, p, c), foe); if (q) return q; }
  return hiddenSpot(rt, c, ok, foe);
}
// 塀か、山・川（K1462）で出所 p から持ち場 c へ着けないか
function barred(rt, A, p, c) {
  let w = true; try { w = !!A.wallBetween?.(p, -1, c); } catch (e) { w = true; }
  if (w) return true;
  if (cutOff(rt, p) && !cutOff(rt, c)) { A._k1231cut = (A._k1231cut || 0) + 1; return true; }   // 12/31：渡れない川・切岸の向こうの陣や端は出所にしない（k1231_ji.js・?k1231cut=0 で前）
  if (K1462 && !reachLine(rt, p, c)) { A._k1462 = (A._k1462 || 0) + 1; return true; }
  return false;
}

function seenNow(rt, A, u) {
  if (!seenSpot(rt, u.pos.x, u.pos.z, 1)) return false;
  const cp = rt.camera?.position;
  try { if (cp && A.wallBetween?.({ x: cp.x, z: cp.z }, -1, u.pos) && (!K0102TZ || wallHides(rt, A, cp, u.pos.x, u.pos.z))) return false; } catch (e) { /* 塀の測りが無ければ見えるとする */ }
  return true;
}
// K0102TZ（1/02 iMac JPjoy 七十七本目・docs/specs/k0102tz_tsuzuki_0102.md・箕作 18.9〜19.2秒「六角の物見の後詰」が本人の 9〜34m 先の何も無い所に十人立つ）。口は四つ・全戦共通・?k0102tz=0 で前：
//   ①城の奥の出所（innerHost）は画に映るかを見ていない→映る所なら、土か塀の裏まで見て隠れる近くの所（veilSpot）へ替える
//   ②カメラと兵の間に塀の線があれば高さも透けも見ずに「見えない」としていた（頭が塀の上に出る坂の上・透けた柵）→塀の頭が目線より上の、透けない塀だけを数える
//   ③開戦 6 秒の後に組まれた組は、一人目が見えないだけで「開戦の並び」の印が付き、残りが四十五秒どこにでも立てた→見える所に出た者は印があっても選り分ける
//   ④先の兵を隠して移した後の続きの兵は、出所が無いとその場に出していた→先の兵が出た所（g._shQ）から出す
const K0102TZ = typeof location === 'undefined' || !/[?&]k0102tz=0(&|$)/.test(location.search);
const SUKASHI = /柵|逆茂木|矢来/;
function wallHides(rt, A, cp, x, z) {
  const W = rt.world, hy = (W?.heightAt?.(x, z) ?? 0) + 1.7, rX = x - cp.x, rZ = z - cp.z; let hit = false;
  for (const s of A.structs || []) {
    const g = s.seg; if (!g || !s.alive || s.opened) continue;
    const sX = g[2] - g[0], sZ = g[3] - g[1], den = rX * sZ - rZ * sX; if (den < 1e-9 && den > -1e-9) continue;
    const qx = g[0] - cp.x, qz = g[1] - cp.z, h = (qx * sZ - qz * sX) / den, v = (qx * rZ - qz * rX) / den;
    if (!(h >= 0 && h <= 1 && v >= 0 && v <= 1)) continue;
    hit = true;
    if (s.sukashi || SUKASHI.test(s.name || '')) continue;
    if ((W?.heightAt?.(cp.x + rX * h, cp.z + rZ * h) ?? 0) + (s.h || 2.6) > cp.y + (hy - cp.y) * h) return true;
  }
  return !hit;   // 線に当たる塀が無い＝屋内の壁（wallBetween の INTERIOR_WALLS）。前の通り見えないとする
}
function landHides(rt, cp, x, z) {
  const W = rt.world; if (!W?.heightAt) return false;
  const hy = W.heightAt(x, z) + 1.9, L = Math.hypot(x - cp.x, z - cp.z);
  for (let d = 3; d < L - 2; d += 3) { const k = d / L; if (W.heightAt(cp.x + (x - cp.x) * k, cp.z + (z - cp.z) * k) > cp.y + (hy - cp.y) * k) return true; }
  return false;
}
// 所 (x, z) の真ん中と四方 3m に立つ者が、画の外か、土・塀の裏に皆隠れるか
function veiled(rt, A, x, z) {
  const cp = rt.camera?.position; if (!cp) return false;
  for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const X = x + a, Z = z + b; if (seenSpot(rt, X, Z, 1) && !wallHides0(rt, A, cp, X, Z) && !landHides(rt, cp, X, Z)) return false; }
  return true;
}
function wallHides0(rt, A, cp, x, z) { try { return !!A.wallBetween?.({ x: cp.x, z: cp.z }, -1, { x, z }) && wallHides(rt, A, cp, x, z); } catch (e) { return false; } }
// 二点の間に、歩いて上がれない崖（4m で 5m より高い段）があるか（箕作の本丸の裏は 38m で 100m 落ちる）
function steep(rt, a, b) {
  const W = rt.world; if (!W?.heightAt) return false;
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(L / 4)); let y0 = W.heightAt(a.x, a.z);
  for (let i = 1; i <= n; i++) { const y = W.heightAt(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n); if (Math.abs(y - y0) > 5) return true; y0 = y; }
  return false;
}
// 本人に近すぎないか：画の外（背中・横）は 30m、画の内の物の裏は 18m より先
function farOk(rt, me, q) { const d = Math.hypot(q.x - me.pos.x, q.z - me.pos.z); return d >= 30 || d >= 18 && seenSpot(rt, q.x, q.z, 1); }
// 持ち場 c へ歩いて着ける、隠れた所（c の 18〜110m・近い順）。無ければ null
function veilSpot(rt, A, c, me) {
  const W = rt.world, a0 = Math.atan2(c.x - me.pos.x, c.z - me.pos.z);
  for (const k of [18, 28, 40, 55, 75, 110]) for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
    const q = { x: c.x + Math.sin(a0 + da) * k, z: c.z + Math.cos(a0 + da) * k };
    if (!farOk(rt, me, q) || !inLim(rt, q) || W?.walkable?.(q.x, q.z) === false || W?.waterDepthAt?.(q.x, q.z) > 0.25) continue;
    if (!veiled(rt, A, q.x, q.z) || barred(rt, A, q, c) || !reachLine(rt, q, c) || steep(rt, q, c)) continue;
    A._k0102tzV = (A._k0102tzV || 0) + 1; return q;
  }
  return null;
}

// 12/25 07:45 UTC クラウド 道明寺の持ち主（act bot 0732-2 の 595秒★★『兵が戦場の外』『一息で飛んだ』後詰の足軽の侍 (123,-221)→(123,-176)）：
//   持ち場の近くの見えない所（hiddenSpot）は歩けるかだけを見て、兵の動きの端（moveLim）の外を選び、次のコマに端へ引き戻されていた。
//   見えない所は端の十二m 内に限る（無ければ前の通り次の手）。?k1225shL=0 で前
const K1225SHL_OFF = typeof location !== 'undefined' && /[?&]k1225shL=0\b/.test(location.search);
function inLim(rt, p) {
  if (K1225SHL_OFF) return true;
  const L = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 12;
  return Math.abs(p.x) <= L && Math.abs(p.z) <= L;
}

// K0102TZ ⑤：足元の高さも移した先の地面に合わせる（x・z だけ動かしていたので、一コマの間、前の所の高さ＝坂の城では地面から 1〜100m 浮いて描かれ、塀の裏に置いても頭が出た）
let MW = null;
function moveUnit(u, dx, dz) {
  u.pos.x += dx; u.pos.z += dz;
  if (K0102TZ && MW?.heightAt) { const y = MW.heightAt(u.pos.x, u.pos.z); if (Number.isFinite(y)) { u.pos.y = groundAt(MW, u.pos.x, u.pos.z, y, y); if (u.mesh) u.mesh.position.y = u.pos.y; } }
  if (u.mesh) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; }
  if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
}

// RS0102-21（1/02 クラウド 立身の係・docs/specs/rs0102_21_kobaya.md）：筋書きが出したその場で行き先を決めた組（order move・dest）も、一度「元の湧き所」（持ち場 c）まで
//   歩かせてから本来の行き先へ戻していた（関ヶ原の寝返り：小早川が 63 秒・脇坂が 32 秒の寄り道）。出所 q から行き先まで塀・川を挟まずに着ける時は、行き先へ直に歩かせる。
//   出る所・刻・数・見えない決めは同じ。全戦共通・?k0102st=0 で前
const K0102ST = !(typeof location !== 'undefined' && /[?&]k0102st=0(&|$)/.test(location.search));
function goal(rt, A, g, q, c) {
  const d = g.dest;
  if (!K0102ST || g.order !== 'move' || !d || !Number.isFinite(d.x) || !Number.isFinite(d.z)) return c;
  const L = Math.hypot(d.x - q.x, d.z - q.z);
  if (L > Math.hypot(c.x - q.x, c.z - q.z) + Math.hypot(d.x - c.x, d.z - c.z) - 6 || barred(rt, A, q, d) || !reachLine(rt, q, d)) return c;
  A._k0102st = (A._k0102st || 0) + 1;
  return { x: d.x, z: d.z };
}
// K0102TZ ③：開戦 6 秒の後に「並び」の印が付いた組の、本人の 120m 内の画に出た兵
function lateSeen(rt, A, g, u, me) { return K0102TZ && !!g && g._shEarly > 6 && u.alive && !u.wkFrom && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 120 && seenNow(rt, A, u); }
// 移した組を持ち場へ歩かせ、着いた（20m）・本人の 70m 内・九十秒（端の群れからは百八十秒）のどれかで元の下知へ戻す（筋書きの onArrive・path は預かって返す）
function walk(rt, g, to) {
  const keep = { order: g.order, dest: g.dest, onArrive: g.onArrive, path: g.path, speed: g.speed };
  g._hideWalk = { keep, to, t0: rt.t || 0 };
  g.order = 'move'; g.dest = { x: to.x, z: to.z }; g.onArrive = null;
  if (!g.noRun && g.speed >= 1.6 && g.speed < 3.4) g.speed = 3.4;   // 戦場では兵は走る（bhelp.js k712March と同じ）
}
function walkTick(rt, g) {
  const W = g._hideWalk; if (!W) return;
  const P = rt.player?.u?.pos, c = g.center ? g.center() : g.anchor;
  if (K1224RN && tashika(rt.world) && g.team !== rt.player?.u?.team) { for (const u of g.units) if (u.alive && !u.mounted && !u._catchRun) { u._catchRun = 5.4; u._n4Run = true; } if (g.speed === 3.4) W.fast = true, g.speed = 5.2; }
  const done = !g.count || g.routed || (rt.t || 0) - W.t0 > (g._edgeIn ? 180 : 90) || (c && Math.hypot(c.x - W.to.x, c.z - W.to.z) < 20) || (P && c && Math.hypot(c.x - P.x, c.z - P.z) < 70);
  // 筋書きが歩きの間に下知を替えた時は、その下知に任せる
  if (!done && g.order === 'move' && g.dest && Math.hypot(g.dest.x - W.to.x, g.dest.z - W.to.z) < 1) return;
  if (g.order === 'move' && g.dest && Math.hypot(g.dest.x - W.to.x, g.dest.z - W.to.z) < 1) {
    g.order = W.keep.order; g.dest = W.keep.dest; g.path = W.keep.path; g.onArrive = W.keep.onArrive;
    if (g.speed === 3.4 && W.keep.speed !== 3.4) g.speed = W.keep.speed;
  }
  if (K1224RN) { for (const u of g.units) if (u._n4Run) { u._catchRun = 0; u._n4Run = false; } if (W.fast && g.speed === 5.2) g.speed = W.keep.speed; }
  // K1462 の数え：歩きの刻限で終わり、持ち場の 40m 外に残った組（着かなかった組）。描かずの通しで rt.army._hideStuck を読む
  if (c && (rt.t || 0) - W.t0 > (g._edgeIn ? 180 : 90) && g.count && !g.routed && Math.hypot(c.x - W.to.x, c.z - W.to.z) > 40) { const A = rt.army; if (A) { A._hideStuck = (A._hideStuck || 0) + 1; (A._hideStuckL || (A._hideStuckL = [])).length < 8 && A._hideStuckL.push((g.name || '?') + '@' + Math.round(c.x) + ',' + Math.round(c.z) + '→' + Math.round(W.to.x) + ',' + Math.round(W.to.z)); } }
  g._hideWalk = null; g._hideD = null;
}

// 01/01 iMac JPjoy（金ヶ崎の峠道の段が 100〜136 秒の回と 347 秒の回に割れる）：段の寄せは b_depth.js の k712From が先に本人の 120m 外の見えない所へ置く。
//   それをこの紙が「新しい組」としてもう一度端の群れへ移し、本人から 190m 先になる回があった（敵が着く前に味方に討たれ、本人は誰とも会えずに待つ）。
//   もう 110m より遠く、一人も見えていない組は、今より本人から遠い所へは移さない（見える所に出す事は無い）。全戦共通・?k0101ni=0 で前
const NIDO = typeof location === 'undefined' || !/[?&]k0101ni=0\b/.test(location.search), NIDO_R = 110;
function farHid(rt, A, B, g, q, me) {
  let near = Infinity;
  for (const v of B) {
    if (v.group !== g || !v.alive || v._hidMoved) continue;
    const d = Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z);
    if (d < NIDO_R || seenNow(rt, A, v)) return false;
    if (d < near) near = d;
  }
  return near < Infinity && Math.hypot(q.x - me.pos.x, q.z - me.pos.z) > near + 15;
}
// K0102UT（1/02 iMac JPjoy 七十三本目・docs/specs/k0102ut_utsushi_0102.md・森部 169秒「味方の新手」十二人が 72m 先の画面に一度に湧く）：前を埋める新手（depth_reserve.js frontFill）は
//   見えない所に生まれた後で持ち場（anchor）だけを先の所へ書き替える。ここは「持ち場→出所」の差で兵をずらすので、隠れて生まれた兵を画の中へ運んでいた（K1226AW・K341-1 と同じ根の、残りの口）。
//   ずらした先が本人の 120m 内の画の中になる時は、兵の真ん中との差でずらす。それでも画の中で、生まれた所が見えていないなら、移さずその場から歩かせる。全戦共通・?k0102ut=0 で前
const K0102UT = typeof location === 'undefined' || !/[?&]k0102ut=0(&|$)/.test(location.search);
function seenAt(rt, me, x, z) { return Math.hypot(x - me.pos.x, z - me.pos.z) < 120 && seenSpot(rt, x, z, 1); }
function bornMid(B, g) { let n = 0, ax = 0, az = 0; for (const v of B) if (v.group === g && v.alive && !v._hidMoved) { ax += v.pos.x; az += v.pos.z; n++; } return n ? { x: ax / n, z: az / n } : null; }
function bornSeen(rt, B, g, me, dx, dz) { for (const v of B) if (v.group === g && v.alive && !v._hidMoved && seenAt(rt, me, v.pos.x + dx, v.pos.z + dz)) return true; return false; }
//   もう一つの口：前から居る備への足し（眠らせた備を起こす・大将の旗本の輪の残り）は、陣・端の群れが 150m より遠い広い戦場（森部は 578〜744m）で「その場に出す」に落ち、
//   映っている備の所へ二人ずつ湧いていた。その時は備の近くの見えない所（hiddenSpot・150m 内・地続き）から歩かせる。無ければ前の通り。組ごとに一コマ一度だけ探す
function nearHid(rt, g, C) {
  let h = C.get(g); if (h !== undefined) return h;
  h = null; const c = g.center ? g.center() : g.anchor;
  if (c && Number.isFinite(c.x)) {
    const p = { x: c.x, z: c.z }, ok = (q) => inLim(rt, q) && rt.world?.walkable?.(q.x, q.z) !== false && !(rt.world?.waterDepthAt?.(q.x, q.z) > 0.25) && reachLine(rt, q, p);
    try { h = hiddenSpot(rt, p, ok, false); if (!h || h === p) h = hiddenSpot(rt, p, ok, true); } catch (e) { h = null; }
    if (h && (h === p || Math.hypot(h.x - p.x, h.z - p.z) > FAR_MAX)) h = null;
    if (h) rt.army._k0102utN = (rt.army._k0102utN || 0) + 1;
  }
  C.set(g, h); return h;
}
//   三つ目の口：端の群れから歩かせた組に下で付ける印（_swapIn・_edgeIn）が残り、歩きが終わった後に出る残りの兵（一コマ二人ずつ。旗本の輪は輪の番〔taisho_guard.js〕が次のコマに hold へ戻すので
//   歩きがすぐ終わる。歩いている間の続きの兵も、下の「同じだけずらす」へ届く前にここで止まっていた）を「軽い描きとの入れ替え」と読み違えてその場に出していた（桶狭間 148・154秒）。自分の付けた印は入れ替えに数えない
// K0102TZ ④：続きの兵の出所。先の兵が出た所（g._shQ）→選んだ出所 h が物の裏に隠れていればそこ→近くの隠れた所（組ごとに一コマ一度）
function doorOf(rt, A, g, me, h, C) {
  const c = g.center ? g.center() : g.anchor; if (!c || !Number.isFinite(c.x)) return null;
  for (const q of [g._shQ, h]) if (q && Math.hypot(q.x - c.x, q.z - c.z) <= FAR_MAX && farOk(rt, me, q) && veiled(rt, A, q.x, q.z) && !steep(rt, q, c)) return q;
  const k = 'v' + g.id; let q = C.get(k); if (q !== undefined) return q;
  q = veilSpot(rt, A, { x: c.x, z: c.z }, me); C.set(k, q); if (q) g._shQ = q; return q;
}
// 隠れた所 q の真ん中と四方 3m の九つの升へ一人ずつ（veiled が見た広さの内）
function toDoor(A, u, q) { const k = A._hideAdd = (A._hideAdd || 0) + 1; moveUnit(u, q.x + (k % 3 - 1) * 2 - u.pos.x, q.z + ((k / 3 | 0) % 3 - 1) * 2 - u.pos.z); u._hidMoved = true; }
const K1226AW = !(typeof location !== 'undefined' && /[?&]k1226aw=0\b/.test(location.search));
const FAR_OFF = typeof location !== 'undefined' && /[?&]k1223far=0\b/.test(location.search), FAR_MAX = 150;
const EDGE_OFF = typeof location !== 'undefined' && /[?&]k1214edge=0\b/.test(location.search);
const WALLMAN = /塀の上|塀の裏|櫓|石垣の上|狭間|枡形の上|井楼|土塁の上|門の上/;   // 12/15：持ち場に据える備（fixed）も端の群れから歩かせる。塀・櫓の上に据える撃ち手だけは外す

// 12/15 kaito（西軍の関ヶ原「敵は開戦から東軍の陣に並べ、歩いて来させる」）：新手は、その側の布陣の表の備（陣）のうち本人から 90m 外で、
//   持ち場に一番近い所から出て歩く（遠い端の群れからだと受けの段の刻限に届かなかった）。表の無い戦・置けない時は端の群れ。?k1215camp=0 で前
const CAMP_OFF = typeof location !== 'undefined' && /[?&]k1215camp=0\b/.test(location.search);
const K1219CS_OFF = typeof location !== 'undefined' && /[?&]k1219cs=0\b/.test(location.search);
const K1221EARLY = typeof location === 'undefined' || !/[?&]k1221early=0\b/.test(location.search);
const K1221CAMP = typeof location === 'undefined' || !/[?&]k1221camp=0\b/.test(location.search);
function campSpot(rt, A, team, c, me) {
  if (CAMP_OFF) return null;
  let T = null; try { T = fujinFor(rt); } catch (e) { T = null; }
  if (!T?.rows?.length) return null;
  let best = null, bd = Infinity, bestR = null, br = FAR_MAX;   // bestR：持ち場まで川・崖を挟まずに着ける一番近い陣（K1756KW）
  for (const r of T.rows) {
    if ((r.side || 0) !== team || !Number.isFinite(r.x) || !Number.isFinite(r.z)) continue;
    if (Math.hypot(r.x - me.pos.x, r.z - me.pos.z) < 90) continue;
    // 12/21 遊んだ人の声 P43（「急に敵が現れ、味方だと思ったら襲われる」）：陣の所が本人の 90m 外でも画面に見えていると、新手はそこに急に現れていた
    //   （墨俣 73〜75秒：斎藤の物見・先手の控え 26人が 77〜90m 先の画面の中に出た）。画面に見えている陣は出所にしない（無ければ端の群れ）。?k1221camp=0 で前
    if (K1221CAMP && rt.camera && inViewSpot(rt, r.x, r.z, 8)) continue;
    const d = Math.hypot(r.x - c.x, r.z - c.z);
    if (d < bd) { bd = d; best = r; }
    if (K1756KW && d < br && reachLine(rt, r, c)) { br = d; bestR = r; }
  }
  if (!best) return null;
  if (bestR) best = bestR;
  // 12/19 07:55 UTC クラウド 高遠の持ち主（act bot --mobile 0732-2 の 167秒★★★ 241回『兵が戦場の外に出た』味方の侍 (205,-43)・(-226,39)＝
  //   小笠原信嶺の組の足しが布陣の表の陣 (201,-43) に移され、兵の動きの端 203 の外に立った）：陣の所も edgeSpot と同じく端の 30m 内へ収める（?k1219cs=0 で前）
  let bx = best.x, bz = best.z;
  if (!K1219CS_OFF) {
    const W = rt.world, lim = Math.min(W?.def?.moveLim || rt.def?.moveLim || 176, (W?.half || 400) - 4) - 30;
    bx = Math.max(-lim, Math.min(lim, bx)); bz = Math.max(-lim, Math.min(lim, bz));
  }
  if (rt.world?.walkable?.(bx, bz) === false) return null;
  if (barred(rt, A, { x: bx, z: bz }, c)) return null;
  // 着ける陣が一つも無い時は、持ち場の近くの見えない所で歩いて着ける所（持ち場が本人から 78m より遠く画面の外なら、その場。無ければ前の通りその陣）
  if (K1756KW && !bestR && !reachLine(rt, { x: bx, z: bz }, c)) {
    const ok = (p) => inLim(rt, p) && rt.world?.walkable?.(p.x, p.z) !== false && !(rt.world?.waterDepthAt?.(p.x, p.z) > 0.25) && reachLine(rt, p, c);
    let h = null; try { h = hiddenSpot(rt, c, ok, true); } catch (e) { h = null; }
    if (h && Math.hypot(h.x - c.x, h.z - c.z) <= FAR_MAX) return { x: h.x, z: h.z };
  }
  return { x: bx, z: bz };
}
// 12/16 Kaito（全217戦の報告「兵が戦場の外に出た」「一息で飛んだ」：墨俣の斎藤の二陣が (253,-58) に移され端 226 へ引き戻された）：戦場の端は地の def（world.def.moveLim）に書く戦が多い。そちらを先に見る
// 各側の後詰の群れの所：自陣の兵の真ん中から、敵の真ん中と逆の向きへ、戦場の端（moveLim の 30m 手前）まで寄せた歩ける所
function edgeSpot(rt, team) {
  const H = rt._edgeHost || (rt._edgeHost = {});
  if (H[team] !== undefined) return H[team];
  let ox = 0, oz = 0, on = 0, ex = 0, ez = 0, en = 0;
  for (const u of rt.army.units) { if (!u.alive || u.isStruct || u.civ) continue; if (u.team === team) { ox += u.pos.x; oz += u.pos.z; on++; } else { ex += u.pos.x; ez += u.pos.z; en++; } }
  if (!on && !en) return (H[team] = null);
  // 12/15：開戦の時に片方の側がまだ一人も居ない戦（段の寄せで敵が後から組まれる武田・上杉編など）は、居る側の備の向きの先 250m を居ない側の真ん中とみる
  //   （前は群れを置けず、後から組まれた敵は持ち場にそのまま生まれていた：天目山・御館で開戦の後に百人）
  if (!on || !en) {
    const has = on ? team : 1 - team; let fx = 0, fz = 0;
    for (const g of rt.army.groups) if (g.team === has && Number.isFinite(g.facing) && g.count) { fx += Math.sin(g.facing); fz += Math.cos(g.facing); }
    const fl = Math.hypot(fx, fz); if (!fl) return (H[team] = null);
    const cx = on ? ox / on : ex / en, cz = on ? oz / on : ez / en, px = cx + fx / fl * 250, pz = cz + fz / fl * 250;
    if (on) { ex = px; ez = pz; en = 1; ox = cx * 1; oz = cz * 1; on = 1; } else { ox = px; oz = pz; on = 1; ex = cx; ez = cz; en = 1; }
  }
  ox /= on; oz /= on; ex /= en; ez /= en;
  let dx = ox - ex, dz = oz - ez; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  // 12/19 04:25 UTC クラウド domyoji の持ち主（act bot 0407・0413 の★『兵が戦場の外に出た』『一息で飛んだ』：松平忠明の後続 (100,31)→(191,31)→端 176）：
  //   moveLim を書かない戦は端を地形の端（half）にしていて、群れの所が兵の動きの端（units.js・army_move の moveLim || 176）の外に置かれていた。同じ物差しにする（?k1219sh=0 で前）
  const W = rt.world, lim = Math.min(W?.def?.moveLim || rt.def?.moveLim || (K1219SH_OFF ? 1e9 : 176), (W?.half || 400) - 4) - 30;
  let best = null;
  for (let k = 20; k <= 600; k += 10) {
    const q = { x: ox + dx * k, z: oz + dz * k };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim) break;
    if (W?.walkable?.(q.x, q.z) === false || W?.waterDepthAt?.(q.x, q.z) > 0.25) continue;
    best = q;
  }
  if (!best) best = { x: Math.max(-lim, Math.min(lim, ox)), z: Math.max(-lim, Math.min(lim, oz)) };
  best.facing = Math.atan2(-dx, -dz);
  H[team] = best;
  // 群れの見た目：軽い作り（本物に替えない・後詰めを付けない）。両側に一つずつ・携帯は少なく
  try {
    const mon = team === (rt.player?.u?.team ?? 0) ? rt.def?.sides?.a?.mon : rt.def?.sides?.b?.mon;
    const tight = typeof navigator !== 'undefined' && /iPhone|iPad|Android/.test(navigator.userAgent || '');
    const L2 = W?.addDistantArmy?.({ x: best.x, z: best.z, w: 44, d: 18, count: tight ? 36 : 80, facing: best.facing, kind: 'mixed', flag: mon, mon, flagRate: 0.6, seed: 7700 + team * 31, host: false, near: false, team, farFill: true, sayu: !K1223SH });
    if (L2) { L2.noWake = true; if (L2.army) L2.army.noWake = true; best.light = L2; }
  } catch (e) { /* 群れが描けなくても、援軍の出所はここ */ }
  return best;
}

// 塀の内の後詰の群れ：持ち場 c から、本人の側の真ん中と逆の向きへ、c から塀を越えずに行ける一番奥（40〜160m）の歩ける所。
//   同じ側に二つまで（先に立てた群れが塀を越えずに c へ行ければ使い回す）。群れは軽い作りで、立てた時からそこに居る
function innerHost(rt, A, team, c) {
  const L = rt._innerHost || (rt._innerHost = { 0: [], 1: [] }), have = L[team];
  for (const h of have) { if (Math.hypot(h.x - c.x, h.z - c.z) < 24) continue; if (!barred(rt, A, h, c)) return h; }
  if (have.length >= 2) return null;
  const P = rt.player?.u?.pos; if (!P) return null;
  const W = rt.world, lim = Math.min(W?.def?.moveLim || rt.def?.moveLim || (K1219SH_OFF ? 1e9 : 176), (W?.half || 400) - 4) - 20;   // 12/19 同じ（塀の内の群れも兵の動きの端の内へ）
  // 本人と逆の向きを先に、だめなら八方を見て、塀を越えずに行ける一番奥（本人から遠い所）を取る（12/15：城の内の狭い曲輪でも置けるように）
  const a0 = Math.atan2(c.x - P.x, c.z - P.z);
  let best = null, bs = -1, dx = 0, dz = 0;
  for (let j = 0; j < 8 && !(best && j > 2); j++) {
    const a = a0 + [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, Math.PI][j], ux = Math.sin(a), uz = Math.cos(a);
    let pick = null;
    for (let k = 24; k <= 160; k += 8) {
      const q = { x: c.x + ux * k, z: c.z + uz * k };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim) break;
      const w = barred(rt, A, q, c);
      if (w || K1756KW && !reachLine(rt, q, c)) break;   // K1756KW：川・崖の向こうの奥を選ばない
      if (W?.walkable?.(q.x, q.z) === false || W?.waterDepthAt?.(q.x, q.z) > 0.25) continue;
      pick = q;
    }
    if (!pick) continue;
    const sc = Math.hypot(pick.x - P.x, pick.z - P.z);
    if (sc > bs) { bs = sc; best = pick; dx = ux; dz = uz; }
  }
  if (!best) return null;
  best.facing = Math.atan2(-dx, -dz);
  have.push(best);
  try {
    const mon = team === (rt.player?.u?.team ?? 0) ? rt.def?.sides?.a?.mon : rt.def?.sides?.b?.mon;
    const tight = typeof navigator !== 'undefined' && /iPhone|iPad|Android/.test(navigator.userAgent || '');
    const L2 = W?.addDistantArmy?.({ x: best.x, z: best.z, w: 24, d: 12, count: tight ? 20 : 40, facing: best.facing, kind: 'mixed', flag: mon, mon, flagRate: 0.6, seed: 7800 + team * 31 + have.length, host: false, near: false, team, farFill: true, sayu: !K1223SH });
    if (L2) { L2.noWake = true; if (L2.army) L2.army.noWake = true; best.light = L2; }
  } catch (e) { /* 群れが描けなくても出所はここ */ }
  return best;
}

// 12/18 F15（K153・K615①「近づくと消える兵」霧の線）：戦のコマの途中（筋書き・布陣の行の入れ替え）で立った兵は、兵の見張り（units.js の霧・遠さの隠し）の後に場へ入るので、
//   霧の線の先（携帯 64m ほど）に立った兵も、そのコマだけ部品の体で描かれ、次のコマの見張りで消えていた（もしも編 if05 手取川・if07 高松：32m→12m の間に 70〜85 人・69〜86m 先）。
//   立ったコマの描く前に、霧の線の先の兵だけ先に隠す（次のコマの見張りが隠すのと同じ兵＝絵は同じで、一コマの現れ・消えだけ無くなる）。
//   次のコマに見張りが見なかった兵（休む兵など）は元へ戻す。描かない流しでは何もしない（戦の中身は同じ）。既定は切・?f15born=1 で入
const F15BORN = typeof location !== 'undefined' && /[?&]f15born=1\b/.test(location.search);
// 12/22 P43（kaito 12/22「急に敵が現れるのとか」「これたくさん言ってるのに治ってない」）：眠らせた組を起こす（real_focus の wakeSlept・realFocus の②）時、
//   組が画面に映った・本人が 75m 内へ来たのを合図に、覚えた兵をその組の所へ一度に出していた（三人の組が見ている前で二十人に膨らむ）。起こした兵のうち、
//   本人の 120m 内の画面に見える所に出た者は、他の新手と同じく陣（90m 外・画面の外）か端の群れから出して組へ歩かせる。見えない所に出た者はその場のまま。?k1222wake=0 で前
const K1222WAKE = typeof location === 'undefined' || !/[?&]k1222wake=0\b/.test(location.search);
function wakeSeen(rt, A, u, me) {
  return K1222WAKE && !!me && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 120 && seenNow(rt, A, u);
}
function bornVeil(rt, A, B) {
  const V = A._f15bv;
  if (V && V.length) { for (const u of V) if (u.camAt !== A.frameNo && u._f15bvF != null && u.mesh) { u.mesh.visible = true; u.camHidden = false; u._f15bvF = null; } V.length = 0; }
  if (!B || !B.length || isNoRender()) return;
  const me = rt.player?.u, W = A.world; if (!me || !W || W.ohView) return;
  const fogFar = W.scene?.fog?.far ?? 150, vis = Math.max(Math.min(W.vis ?? Infinity, fogFar), W.def?.bodySight || 0);
  // 見張りの線（units.js：霧が先にある戦は兵ごとに 88〜112%＋4m）の一番外と、焼いた束で描く帯（霧の端の 92%）の外だけ＝次のコマに必ず隠れる兵
  const lim = Math.max(fogFar > vis * 1.08 ? vis * 1.12 + 4 : vis, fogFar > vis * 1.08 ? fogFar * 0.92 : 0), l2 = lim * lim;
  for (const u of B) {
    if (!u.mesh || !u.alive || u.isPlayer || u.isStruct || u.camAt === A.frameNo || !u.mesh.visible) continue;
    if ((u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 <= l2) continue;
    u.mesh.visible = false; u.camHidden = true; u._f15bvF = A.frameNo; (A._f15bv ||= []).push(u);
  }
}
export function spawnHide(rt) {
  const B = rt.army?._born;
  try { reachTick(rt); } catch (e) { /* 塗れなければ前と同じ（どこも地続きと見る） */ }
  if (!F15BORN) { spawnHide0(rt); try { landBorn(rt, B); } catch (e) { /* 寄せられなければ前のまま */ } return; }   // 12/31 K341-1：生まれた兵を道の無い所に立たせない（k1231_ji.js・?k1231ji=0 で前）
  try { spawnHide0(rt); landBorn(rt, B); } finally { if (rt.army) bornVeil(rt, rt.army, B); }
}
function spawnHide0(rt) {
  const A = rt.army;
  if (!A) return;
  MW = rt.world;
  if (A._hideG) for (const g of A._hideG) walkTick(rt, g);
  if (A._hideG && A._hideG.size) for (const g of A._hideG) if (!g._hideWalk) A._hideG.delete(g);
  const me = rt.player?.u;
  // 群れは戦が始まってすぐ（一秒）に両側とも置く（開戦の時から端に居る）
  if (!EDGE_OFF && me && !rt._edgeHost && (rt.t || 0) >= 1 && !rt.def?.dojo && !rt.def?.town && !rt.def?.noEdgeHost) { try { edgeSpot(rt, 0); edgeSpot(rt, 1); } catch (e) { rt._edgeHost = {}; } }
  if (me && !rt._shP0 && (rt.t || 0) >= 1) rt._shP0 = { x: me.pos.x, z: me.pos.z };   // 開戦の所（本人が歩き出したかを見る）
  let B = A._born;
  if (!B || !B.length) return;
  A._born = [];
  // 12/26 天王寺（def.resumeBornStay）：続けた直後の八秒に組まれる兵は開戦の並びと同じに持ち場へ出す（戦場の端へ移すと後詰が門に着けない）
  if (rt.def?.resumeBornStay && rt.resumedFrom != null && rt._bornStayUntil == null) rt._bornStayUntil = (rt.t || 0) + 8;
  if (OFF || !me || (rt.t || 0) <= Math.max(20, rt._bornStayUntil || 0) || rt.over || rt.def?.dojo || rt.def?.noSpawnHide) {
    // 12/15：開戦の並び（二十秒まで）に組まれた備の続き（一コマ二人ずつ出す残り）は、端の群れから歩かせずその場（持ち場）に出す
    // 12/21 P43：開戦の並びの後（六秒から二十秒）に新しく組まれた備のうち、本人から 120m 内の画面に見える所に出た兵は、
    //   開戦の並びに数えず下の選り分け（端の群れ・陣から歩かせる）へ回す（墨俣 11秒：斎藤の二の手が 88m 先の画面に急に現れた）。?k1221early=0 で前
    const late = K1221EARLY && !OFF && me && !rt.over && !rt.def?.dojo && !rt.def?.noSpawnHide && (rt.t || 0) > 6 && (rt.t || 0) <= 20 ? [] : null;
    for (const u of B) {
      const g = u.group;
      if (late && g && g._shEarly == null && !g._shLate0 && u.alive && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 120 && seenNow(rt, A, u)) { g._shLate = true; late.push(u); continue; }
      if (late && (g?._shLate || lateSeen(rt, A, g, u, me))) { late.push(u); continue; }
      if (g && g._shEarly == null) { g._shEarly = rt.t || 0; g._shLate0 = true; }
    }
    if (!late || !late.length) return;
    B = late;
  }
  const newG = new Map(), hostC = new Map(), hidC = new Map();
  for (const u of B) {
    const g = u.group;
    if (u._hidMoved) continue;
    if (!u.alive || !g || u.isStruct || u.civ || u.isPlayer || g.isPlayerSquad || g._swapIn && !(K0102UT && g._edgeIn) || g.popOk || g.ambush || u._crouch || u._btIn) { if (g) g._shWhy = 'flag'; continue; }
    // 先に移した組の続きの兵（一コマ二人ずつ組む塊）は、同じだけずらす
    if (g._hideD && g._hideWalk && g._shVeil) { toDoor(A, u, me && doorOf(rt, A, g, me, g._shVeil, hidC) || g._shVeil); continue; }   // K0102TZ：隠れた所は狭いので、ずらしでなく同じ所へ
    if (g._hideD && g._hideWalk) { moveUnit(u, g._hideD.x, g._hideD.z); u._hidMoved = true; continue; }
    // 12/15：まだどこも斬り合っていない間（開戦の前置き・all_out の _aoOpen 前）に組まれる備は開戦の並び：本人から見えない所ならその場（布陣の持ち場）に出す
    //   12/15 kaito（西軍の関ヶ原「石田の本陣を出た直後、自分の前に敵の備が五つ急に生まれた」）：本人が歩き出した後（開戦の所から 15m 超）は前置きでない＝端の群れから歩かせる
    if (!rt._shP0 && me) rt._shP0 = { x: me.pos.x, z: me.pos.z };
    if (!EDGE_OFF && rt._aoOpen == null && (rt.t || 0) < 150 && Math.hypot(me.pos.x - rt._shP0.x, me.pos.z - rt._shP0.z) < 15 && !(Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 120 && seenNow(rt, A, u))) { if (g._shEarly == null) g._shEarly = rt.t || 0; g._shWhy = 'pre'; continue; }
    if (EDGE_OFF) {
      if (u.team === me.team) continue;
      if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) >= 120 || !seenNow(rt, A, u)) continue;
    } else {
      // 前から居る備への足し（供回り・欠けの埋め）は動かさない。新しく組まれた備だけ
      if (!newG.has(g)) newG.set(g, !g.units.some((v) => v.alive && !B.includes(v)));
      if (g.garrison || g.interiorHold || WALLMAN.test(g.name || '') || u.perch || u.tower) { g._shWhy = 'post'; continue; }
      // 12/23 Kaito（本編65戦の通し・小田原）：頭を持たず筋書きの道だけを歩く列（noAI＋path。開城で門を出る北条の兵）を百三十m 先の端へ移すと、
      //   塀を回れず門へ戻れないまま段が六百秒止まった。筋書きが出す所を決めた列は動かさない。?k1223far=0 で前
      if (!FAR_OFF && g.noAI && g.order === 'path' && g.path) { g._shWhy = 'script'; continue; }
      // 12/15：前から居る備への足し（筋書きの継ぎ足し・供回り・欠けの埋め）も、その兵だけ端の群れから出して備へ歩かせる（備の持ち場へ自分で寄る）。
      //   眠らせた兵を起こす（real_focus・g._rfAwake）・軽い描きとの入れ替え（u.wkFrom）はその場のまま
      if (!newG.get(g)) {
        if (g._shWhy === 'nido' && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) >= NIDO_R && !seenNow(rt, A, u)) continue;   // 上で移さないと決めた組の続きの兵
        const wkSeen = g._rfAwake > (rt.t || 0) && wakeSeen(rt, A, u, me);   // 起こした兵が見える所に出た時は、開戦の並びの続き（四十五秒）でも歩かせる（稲生 25秒：柴田勢 12人が 72m 先の画面に）
        if (!wkSeen && (g._shEarly != null && (rt.t || 0) - g._shEarly < 45 && !lateSeen(rt, A, g, u, me) || u.wkFrom || u._btIn || g._rfAwake > (rt.t || 0)) || u.keep && u.name) continue;
        // 12/23 K1222：同じ組の兵の置き場は一コマに一度だけ求める（起こした組は一コマに二十人ほど出て、兵ごとに陣・塀を測ると稲生の 95% が跳ねた）
        let h = hostC.get(g);
        if (h === undefined) {
          h = null;
          const gc = g.center ? g.center() : g.anchor;
          if (gc && Number.isFinite(gc.x)) {
            const E1 = campSpot(rt, A, u.team, gc, me) || (rt._edgeHost?.[u.team] ?? edgeSpot(rt, u.team));
            if (E1) { const bl = barred(rt, A, E1, gc); h = bl ? innerHost(rt, A, u.team, gc) : E1; }
            if (h && !FAR_OFF && Math.hypot(h.x - gc.x, h.z - gc.z) > FAR_MAX) h = null;   // 12/23：遠すぎる端からの一人歩きの足しは、その場（備の所）に出す（?k1223far=0 で前・組ごとの作り置き K1222 の中で一度だけ測る）
          }
          hostC.set(g, h);
        }
        if (!h && K0102UT && (!g.noAI || g.taishoGuard) && seenAt(rt, me, u.pos.x, u.pos.z)) h = nearHid(rt, g, hidC);   // 出所が無い・遠すぎる時も、映っている所へはそのまま出さない
        if (K0102TZ && (!g.noAI || g.taishoGuard) && seenAt(rt, me, u.pos.x, u.pos.z) && (!h || Math.hypot(h.x - me.pos.x, h.z - me.pos.z) < 60 && seenSpot(rt, h.x, h.z, 5))) { const q0 = doorOf(rt, A, g, me, h, hidC); if (q0) { toDoor(A, u, q0); u._edgeIn = true; A._k0102tz = (A._k0102tz || 0) + 1; continue; } }
        if (!h) { g._shWhy = 'addNo'; continue; }
        // 12/26 K1226AW：移す先が本人の六十m 内の画の中なら移さない（下の最後の関所と同じ。姉川で遠くに出た旗本の一人が本人の 21m の画の中へ移された）。?k1226aw=0 で前
        if (K1226AW && Math.hypot(h.x - me.pos.x, h.z - me.pos.z) < 60 && seenSpot(rt, h.x, h.z, 1)) continue;
        const k7 = (A._hideAdd || 0) % 9; moveUnit(u, h.x + (k7 % 3 - 1) * 3 - u.pos.x, h.z + ((k7 / 3 | 0) - 1) * 3 - u.pos.z);
        u._hidMoved = true; u._edgeIn = true;
        A._hideAdd = (A._hideAdd || 0) + 1;
        continue;
      }
    }
    const c = g.anchor && Number.isFinite(g.anchor.x) ? { x: g.anchor.x, z: g.anchor.z } : { x: u.pos.x, z: u.pos.z };
    let q = null, nearHide = false, vq = null;
    if (!EDGE_OFF) {
      const E = campSpot(rt, A, u.team, c, me) || (rt._edgeHost?.[u.team] ?? edgeSpot(rt, u.team));
      if (!E) { g._shWhy = 'noE'; continue; }   // 12/15：群れの 60m 内の持ち場（本陣の旗本の輪など）も群れの所から出て歩く
      const blocked = barred(rt, A, E, c);
      // 12/15：城の内（塀の向こう）の持ち場へ組まれる備は、城の奥の後詰の群れ（塀の内・本人の側と逆の奥）から出る（天目山・本庄・七尾・八王子などの城の新手）
      const I = blocked ? innerHost(rt, A, u.team, c) : null;
      if (blocked && !I && (!K1462 || FAR_OFF)) { g._shWhy = 'wall'; continue; }
      q = blocked ? (I ? { x: I.x, z: I.z } : { x: c.x + FAR_MAX * 9, z: c.z }) : { x: E.x, z: E.z };   // K1462：着ける出所が無い時は下の「持ち場の近くの見えない所」へ回す（遠い印）
      // 12/23 Kaito（本編65戦の通し・比叡山）：端の群れ・陣が持ち場から百五十m より遠い時（山の向こうの端など）は、歩いて来る間に段が止まった
      //   （根本中堂の戸口から打って出る守りが二百m 東の端へ移され、着く前に味方に討たれて中堂前の段が千秒進まない）。
      //   その時は持ち場の近くの見えない所から出す（無ければ持ち場のまま）。?k1223far=0 で前
      if (!FAR_OFF && Math.hypot(q.x - c.x, q.z - c.z) > FAR_MAX) {
        const ok = (p) => inLim(rt, p) && rt.world?.walkable?.(p.x, p.z) !== false && !(rt.world?.waterDepthAt?.(p.x, p.z) > 0.25) && (!K1462 || reachLine(rt, p, c));
        let h = null;
        try { h = hidSpot(rt, c, ok, false); if (!h || h === c) h = hidSpot(rt, c, ok, true); } catch (e) { h = null; }
        if (!h || h === c || Math.hypot(h.x - c.x, h.z - c.z) > FAR_MAX) { g._shWhy = 'far'; continue; }
        q = { x: h.x, z: h.z }; nearHide = true;
      }
    } else {
      const ok = (p) => inLim(rt, p) && rt.world?.walkable?.(p.x, p.z) !== false && !(rt.world?.waterDepthAt?.(p.x, p.z) > 0.25);
      try { q = hidSpot(rt, c, ok, true); if (!q || q === c) q = hidSpot(rt, c, ok, false); } catch (e) { q = null; }
      if (!q || q === c) continue;
    }
    if (K0102TZ && !EDGE_OFF && seenAt(rt, me, q.x, q.z) && !(veiled(rt, A, q.x, q.z) && farOk(rt, me, q) && !steep(rt, q, c) && (vq = q))) { const v = veilSpot(rt, A, c, me); if (v) { q = v; nearHide = true; vq = v; } }
    if (NIDO && farHid(rt, A, B, g, q, me)) { g._shWhy = 'nido'; A._nido = (A._nido || 0) + 1; continue; }
    let sx = c.x, sz = c.z;
    // 12/19 クラウド 伏見の持ち主：戦の def が f11Edge を立てた戦だけ既定で入れる（伏見 act bot 61秒：前を埋める味方の新手 十二人が (-106,-324) に出て端 -290 へ飛んだ 36〜48回）
    if (F11EDGE || ((rt.def?.f11Edge || rt.world?.def?.f11Edge) && !/[?&]f11edge=0\b/.test(globalThis.location?.search || ''))) { let n = 0, ax = 0, az = 0; for (const v of B) if (v.group === g && v.alive && !v._hidMoved) { ax += v.pos.x; az += v.pos.z; n++; } if (n) { sx = ax / n; sz = az / n; } }
    let dx = q.x - sx, dz = q.z - sz;
    // 12/26 K1226AW：兵の置き場が持ち場（anchor）から離れた組（姉川の「殿を狙う敵」：出たコマに寄せ道で持ち場が替わる）は、持ち場との差でずらすと
    //   移した先が本人の 6m の画の中になった。移した先が本人の三十m 内の画の中になる時は、兵の真ん中との差でずらす。?k1226aw=0 で前
    if (K1226AW && B.some((v) => v.group === g && v.alive && !v._hidMoved && Math.hypot(v.pos.x + dx - me.pos.x, v.pos.z + dz - me.pos.z) < 30 && seenSpot(rt, v.pos.x + dx, v.pos.z + dz, 1))) {
      let n = 0, ax = 0, az = 0; for (const v of B) if (v.group === g && v.alive && !v._hidMoved) { ax += v.pos.x; az += v.pos.z; n++; } if (n) { dx = q.x - ax / n; dz = q.z - az / n; }
    }
    // 12/31 K341-1：上と同じ根（前を埋める新手は持ち場と違う所に生まれる）で、出所 q は地続きなのに、ずらした先が渡れない川の向こうへ落ちていた（稲葉山：新手 104〜132 人が長良川の西）。
    //   先が切れた所になる時は、兵の真ん中との差でずらす（兵の真ん中が q に着く）。?k1231cut=0 で前
    if (!cutOff(rt, q) && B.some((v) => v.group === g && v.alive && !v._hidMoved && cutOff(rt, { x: v.pos.x + dx, z: v.pos.z + dz }))) {
      let n = 0, ax = 0, az = 0; for (const v of B) if (v.group === g && v.alive && !v._hidMoved) { ax += v.pos.x; az += v.pos.z; n++; } if (n) { dx = q.x - ax / n; dz = q.z - az / n; A._k1231mv = (A._k1231mv || 0) + 1; }
    }
    if (K0102UT && bornSeen(rt, B, g, me, dx, dz)) {
      const m = bornMid(B, g); let ok = false;
      if (m && !bornSeen(rt, B, g, me, q.x - m.x, q.z - m.z)) { dx = q.x - m.x; dz = q.z - m.z; ok = true; A._k0102ut = (A._k0102ut || 0) + 1; }
      if (!ok && !bornSeen(rt, B, g, me, 0, 0)) { dx = 0; dz = 0; A._k0102utS = (A._k0102utS || 0) + 1; }
    }
    // この組の今いる兵のうち、このコマに出た者だけ移す（前から居た兵は動かさない）
    { const m = bornMid(B, g); if (m) g._shQ = { x: m.x + dx, z: m.z + dz }; }   // K0102TZ：続きの兵の出所に使う
    g._shVeil = vq; if (vq) g._shQ = vq;
    for (const v of B) if (v.group === g && v.alive && !v._hidMoved) { if (vq) toDoor(A, v, vq); else moveUnit(v, dx, dz); v._hidMoved = true; }
    g._hideD = { x: dx, z: dz };
    if (!EDGE_OFF && !nearHide) { g._swapIn = true; g._edgeIn = true; }
    walk(rt, g, goal(rt, A, g, q, c));
    (A._hideG || (A._hideG = new Set())).add(g);
    A._hideN = (A._hideN || 0) + 1;
  }
  if (!LAST_OFF && !EDGE_OFF) lastGate(rt, A, B, me);
}

// 12/16 Kaito（kaito「急にスポーン、目の前にスポーンとかされるのは本当に良くない。多分全ての戦においてそう」・二度目）：最後の関所。
//   上の選り分けを抜けて、本人から見える所（60m 内か、120m 内で画面に入る所）にそのまま出た兵は、どの作りから出ても一人ずつ、
//   その側の陣（布陣の表の 90m 外）か端の後詰の群れ（塀の内なら城の奥の群れ）へ移し、備へ歩かせる。
//   そのままにする物：本人と本人の組・伏兵・塀や櫓の上の撃ち手・城の守り・動かない備（noAI・段の寄せ〔k712here〕でない fixed）・軽い描きが立っていた所の入れ替え（g._swapIn が 'rest' 以外・u.wkFrom）・
//   開戦の並びの続き（_shEarly から45秒）・眠らせた兵を起こす（_rfAwake）・名のある将の足し（keep）。?k1216gate=0 で前
const K1295 = !(typeof location !== 'undefined' && /[?&]k1295=0\b/.test(location.search));
const LAST_OFF = typeof location !== 'undefined' && /[?&]k1216gate=0\b/.test(location.search);
// 12/25 14:30 UTC クラウド 戸次川の持ち主（描かずの跡：⑤の後の続きの段『右手へ回り込む追手』の一コマ二人ずつの残り十人が、本人の 86m 先の画面に出て最後の関所に掛かり、
//   組の所 (-85,59) から二百m 先の川向こうの陣 (-119,-141) へ移され、百三十秒歩いて来た＝続きの段の間ずっと敵が来ない）：最後の関所の移す先（陣・端の群れ）が
//   組の所から百五十m（FAR_MAX）より遠い時は、上の選り分けと同じく、組の所の近くの本人から見えない所（hiddenSpot）へ移す（無ければ前の通り陣・端）。全戦共通。?k1225lgfar=0 で前
const K1225LGFAR = !(typeof location !== 'undefined' && /[?&]k1225lgfar=0\b/.test(location.search));
function lastGate(rt, A, B, me) {
  const t = rt.t || 0, hostL = new Map(), fbL = new Map();
  for (const u of B) {
    // 12/22 P43：遠くの軽い備が本物に替わる兵（butai.js _btIn）のうち、軽い絵の兵の無い分（wkFrom の無い者・越前 29秒「木戸前に打って出た一揆勢」66m 先）は、
    //   見える所に何も無かった所から出るので、他の新手と同じく陣・端から歩かせる（?k1222wake=0 で前）
    if (u._hidMoved || !u.alive || u.isPlayer || u.isStruct || u.civ || u.wkFrom || u._crouch || u.perch || u.tower || (u._btIn && !K1222WAKE) || (u.keep && u.name)) continue;
    const g = u.group;
    if (!g || g.isPlayerSquad || g.ambush || g.popOk || g.noAI || (g.fixed && !g.k712here) || g.garrison || g.interiorHold || WALLMAN.test(g.name || '')) continue;
    if (g._swapIn && g._swapIn !== 'rest') continue;
    if (!(g._rfAwake > t && wakeSeen(rt, A, u, me)) && (g._shEarly != null && t - g._shEarly < 45 || g._rfAwake > t)) continue;
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (d >= 60 && !(d < 120 && seenNow(rt, A, u))) continue;
    let h = hostL.get(g);   // 12/23：組ごとに一コマ一度（上の選り分けと同じ）
    if (h === undefined) {
      h = null;
      const gc = g.center ? g.center() : g.anchor;
      if (gc && Number.isFinite(gc.x)) {
        const E1 = campSpot(rt, A, u.team, gc, me) || (rt._edgeHost?.[u.team] ?? edgeSpot(rt, u.team));
        if (E1) { const bl = barred(rt, A, E1, gc); h = bl ? innerHost(rt, A, u.team, gc) : E1; }
      }
      hostL.set(g, h);
    }
    // 12/25 K1295（Kaito zensen・kaito「急に敵が現れる」・全戦共通）：陣も端の群れも無い（塀・水に塞がれた）・移す先が本人の 60m 内の時は、そのまま目の前に出していた
    //   （長島 描く・携帯：最後の突破の門徒 7人が 351・373・405秒に 14〜20m 先に作られて見えた）。その時は、本人から 78m より遠い見えない所（spawn_sight.js hiddenSpot）へ
    //   移して歩かせる（組ごとに一コマ一度探す・無ければ前の通りそのまま）。?k1295=0 で前
    let lgFar = false;
    if (h && K1225LGFAR && !FAR_OFF) { const gc = g.center ? g.center() : g.anchor; lgFar = !!(gc && Number.isFinite(gc.x) && Math.hypot(h.x - gc.x, h.z - gc.z) > FAR_MAX); }
    if (K1295 && (!h || lgFar || Math.hypot(h.x - me.pos.x, h.z - me.pos.z) < 60)) {
      let f = fbL.get(g);
      if (f === undefined) {
        f = null;
        const c = g.center ? g.center() : g.anchor, ok = (q) => rt.world?.walkable?.(q.x, q.z) !== false && !(rt.world?.waterDepthAt?.(q.x, q.z) > 0.25);
        if (c && Number.isFinite(c.x)) { try { f = hidSpot(rt, { x: c.x, z: c.z }, ok, true); } catch (e) { f = null; } if (f && Math.hypot(f.x - c.x, f.z - c.z) < 1) f = null; }
        fbL.set(g, f); g._lgWhy = f ? 'fb' : h ? 'hNear' : 'noH';
      }
      if (f) { h = f; A._lastGateFb = (A._lastGateFb || 0) + 1; if (lgFar) A._lgFar = (A._lgFar || 0) + 1; }
    }
    if (!h) continue;
    // 移す先も本人から見える所なら移さない（見える所から見える所へ飛ばさない）
    if (Math.hypot(h.x - me.pos.x, h.z - me.pos.z) < 60) continue;
    const k7 = (A._hideAdd || 0) % 9;
    moveUnit(u, h.x + (k7 % 3 - 1) * 3 - u.pos.x, h.z + ((k7 / 3 | 0) - 1) * 3 - u.pos.z);
    u._hidMoved = true; u._edgeIn = true;
    A._hideAdd = (A._hideAdd || 0) + 1;
    A._lastGate = (A._lastGate || 0) + 1;
  }
}
