// 陣の厚みの「待つ備」（台帳 K001・K075 司令塔 11/13）。天王寺で入れた手を、ほかの戦でも使えるよう取り出した物。
//   敵の二陣は本人の前 46m に横に並んで止まって待ち、前の斬り合い（本人の 30m 内の敵）が薄くなったら一組ずつ出す。
//   味方の待つ備は本人の後ろ 28m に置き、味方が薄くなったら前へ出す。どちらも本物の兵の上限（cap）の内。
// 使い方：戦の update から  depthReserve(rt, { cap: rt.def.reserveCap, yieldTo: rt.def.reserveYield, active: (rt) => rt.phase === 'assault', enemy: { make: (rt, anchor) => group }, ally: { make: ... } })
//   make は呼び元の戦の enemyGroup / allyGroup（その戦の装束・旗）で作った隊を返す。置く所は anchor { x, z }。
// K168 11/14 束E：新手を建物（町家・屋敷）の中に置かない。真ん中と前後左右 4m に家の当たりが無い所だけ（小田原の総構えの町で新手が町家の中に出た）
function clearOfSolids(rt, p) {
  const A = rt.army; if (!A.solids?.length || !A.solidBlocked) return true;
  const u = { pos: { y: rt.world.heightAt ? rt.world.heightAt(p.x, p.z) : 0 }, mounted: false };
  for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) if (A.solidBlocked(u, p.x + dx, p.z + dz)) return false;
  return true;
}
// 11/16 クラウドす（K168）：置き場の真ん中が空いていても、隊の並び（幅・奥行き）の端の者が町家の中に立つ（本能寺の東の町で新手13人が家の中）。作った直後に家の外へ押し出す
const K1219OOS_OFF = typeof location !== 'undefined' && /[?&]k1219oos=0(&|$)/.test(location.search);
// 12/28 クラウド岐阜城（act bot --mobile 1115 の164秒★★「兵が一息で飛んだ」18回・POSLOG_X の足跡で名指し＝outOfSolids0 の隊ごとのずらし）：
//   上台所の曲輪の内に立てた「織田秀信の上台所の備 一」を、箱を避けて八m 斜めにずらし、北の石垣（高さ三m 余り）を越えて外の斜面 (-25,15) へ一息に置いた。
//   warp_guard は高さが 2.5m 超変わる跳びを見逃すので、石垣を越えるずらしがそのまま映り、四秒後に K1228 が内へ戻すまで城兵が石垣の外に立った。
//   隊ごとのずらしで、誰かの足もとの高さが 2.5m 超変わる先（石垣・切岸の上下を跨ぐ先）は選ばない（全戦共通・?k1228oosh=0 で前）
const K1228OOSH = !(typeof location !== 'undefined' && /[?&]k1228oosh=0(&|$)/.test(location.search));
// K1305（姉川 act bot 12/22 0036 の149秒★★「兵が戦場の外に出た」「一息で飛んだ」：待つ備の新手の端の兵が (-406,-179) に立ち、端 390 へ一息で引き戻された）：
//   新手の隊の置き場（中心）は端の内でも、横に並べた端の兵が外へ出ていた→ 作った時に、端の外の兵と行き先を端の二m 内へ寄せる（全戦共通・?k1305=0 で前）
function limG(rt, g) {
  if (!K1305R || !g || !g.units) return g;
  const L = (rt.world?.def?.moveLim || rt.def?.moveLim || 0) - 2; if (!(L > 0)) return g;
  const c = (v) => Math.max(-L, Math.min(L, v));
  for (const u of g.units) { if (!u.pos) continue; u.pos.x = c(u.pos.x); u.pos.z = c(u.pos.z); if (u.moveTo) { u.moveTo.x = c(u.moveTo.x); u.moveTo.z = c(u.moveTo.z); } if (u.slotPos) { u.slotPos.x = c(u.slotPos.x); u.slotPos.z = c(u.slotPos.z); } }
  if (g.anchor) { g.anchor.x = c(g.anchor.x); g.anchor.z = c(g.anchor.z); }
  return g;
}
// 1/1 クラウド（1.11 関所③の「宙の長柄」・長島の開戦）：箱を避けて隊を 4m ずらす時に帳の位置だけを動かし、立ったばかりの兵の体の形が元の所（箱の中）に
//   残った（軍勢が動き出すまで帳と体が 4m 離れる＝槍だけ浮いて数えられ、動き出すと体が一コマで跳ぶ）。まだ一度も姿勢を更新していない兵は体もここで合わせる
//   （映る前なので跳びにならない。動き出した兵は今まで通り army_anim.js warpGlide が歩いて詰める）。?k0101bz=0 で前
//   （01/01 iMac JPjoy 六十三本目：元の枝の旗 ?k0101ms は main の k0101_ms.js〔雲JP40・?k0101ms=1 で段の中の読み直し〕と同じ名で重なるので ?k0101bz に替えた）
const K0101BZ = typeof location === 'undefined' || !/[?&]k0101bz=0\b/.test(location.search);
function syncNew(g) {
  if (K0101BZ && g && g.units) for (const u of g.units) if (u._gX == null && u.mesh && u.pos) u.mesh.position.copy(u.pos);
  return g;
}
function outOfSolids(rt, g) { return syncNew(limG(rt, outOfSolids0(rt, g))); }
// K1305（姉川 act bot 0232 の187〜356秒・24回：考えを省いた遠い新手の兵が、重なりの散らし（holdUnstack）の直の置き直しで端の外 (-408,-221) に立ち続けた）：
//   散らしで置く所も端の内へ（全戦共通・?k1305=0 で前）
function limU(rt, u) {
  if (!K1305R) return; const L = (rt.world?.def?.moveLim || rt.def?.moveLim || 0) - 0.5; if (!(L > 0)) return;
  if (u.pos.x > L) u.pos.x = L; else if (u.pos.x < -L) u.pos.x = -L; if (u.pos.z > L) u.pos.z = L; else if (u.pos.z < -L) u.pos.z = -L;
}
function outOfSolids0(rt, g) {
  const A = rt.army; if (!g || !g.units || !A.solids?.length || !A.solidBlocked) return g;
  // 11/20 見回り⑤：隊の一割より多くが箱の中なら、隊ごと（持ち場の中心も）空いた所へずらす（一人ずつ押し出すと持ち場へ歩いて戻り箱の中に立つ。岐阜の城下の備）
  { const L = g.units.filter((u) => u.alive), bl = (dx, dz) => L.reduce((n, u) => n + (A.solidBlocked(u, u.pos.x + dx, u.pos.z + dz) ? 1 : 0), 0);
    if (L.length && bl(0, 0) > L.length * 0.1) {
      let best = null, bn = bl(0, 0);
      // 12/19 クラウド 高遠の持ち主（act bot --mobile 0526 の 175秒★★：味方の新手の足軽二人が戦場の端の外 (211,22) に置かれ、一息で端の 203 へ引き戻された＝「戦場の外」「一息で飛んだ」12回）：
      //   置き場（端から二十歩の内）から箱を避けて最大32m ずらす時に、端（moveLim）を見ていなかった→ 隊の誰かが端の外へ出るずらしは選ばない（全戦共通・?k1219oos=0 で前）
      const FL = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 1, outF = (dx, dz) => !K1219OOS_OFF && L.some((u) => Math.abs(u.pos.x + dx) > FL || Math.abs(u.pos.z + dz) > FL);
      const HW = K1228OOSH && rt.world?.heightAt ? rt.world : null, hOf = HW ? L.map((u) => HW.heightAt(u.pos.x, u.pos.z)) : null;
      const stepF = (dx, dz) => !!HW && L.some((u, i) => { const h = HW.heightAt(u.pos.x + dx, u.pos.z + dz); return Number.isFinite(h) && Number.isFinite(hOf[i]) && Math.abs(h - hOf[i]) > 2.5; });
      for (let r = 4; r <= 32 && bn > 0; r += 4) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, dx = Math.cos(a) * r, dz = Math.sin(a) * r; if (outF(dx, dz)) continue; const n = bl(dx, dz); if (n < bn && stepF(dx, dz)) continue; if (n < bn) { bn = n; best = [dx, dz]; if (n <= L.length * 0.05) break; } }
      if (best) { for (const u of g.units) { u.pos.x += best[0]; u.pos.z += best[1]; if (u.moveTo) { u.moveTo.x += best[0]; u.moveTo.z += best[1]; } } if (g.anchor) { g.anchor.x += best[0]; g.anchor.z += best[1]; } }
    } }
  for (const u of g.units) {
    for (let i = 0; i < 8 && u.alive && A.solidBlocked(u, u.pos.x, u.pos.z); i++) A.collide(u, 0.1);
    // 11/20 見回り⑤：押し出しても箱の中なら、周りの輪を広げて空いた所へ置き直し、持ち場の行き先も同じ所に（箱の中の持ち場へ歩いて戻らない）
    if (u.alive && A.solidBlocked(u, u.pos.x, u.pos.z)) {
      const x0 = u.pos.x, z0 = u.pos.z; let done = false;
      for (let r = 2; r <= 14 && !done; r += 2) for (let k = 0; k < 8 && !done; k++) { const a = k * Math.PI / 4, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (!A.solidBlocked(u, x, z)) { u.pos.x = x; u.pos.z = z; if (u.moveTo) { u.moveTo.x = x; u.moveTo.z = z; } done = true; } }
    }
  }
  return g;
}
function preShift(rt, o, n) {
  const A = rt.army; if (!A?.solids?.length || !A.solidBlocked || !rt.world?.heightAt) return o;
  const W = Math.max(8, Math.min(30, (o.w || 20) * 0.6)), D = Math.max(3, Math.ceil(n / Math.max(1, Math.floor(W / 1.6))) * 1.8);
  const f = o.facing || 0, fx = Math.sin(f), fz = Math.cos(f), pts = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const a = (i / 5 - 0.5) * W, b = (j / 2 - 0.5) * D; pts.push([a * fz + b * fx, -a * fx + b * fz]); }
  const fake = { pos: { y: 0 }, mounted: false };
  const bl = (cx, cz) => { let k = 0; for (const [px, pz] of pts) { const x = cx + px, z = cz + pz; fake.pos.y = rt.world.heightAt(x, z); if (A.solidBlocked(fake, x, z)) k++; } return k; };
  let bn = bl(o.x, o.z); if (bn <= pts.length * 0.1) return o;
  const lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 12 - W / 2;
  let best = null;
  for (let r = 4; r <= 32 && bn > 0; r += 4) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (Math.abs(x) > lim || Math.abs(z) > lim) continue; const c = bl(x, z); if (c < bn) { bn = c; best = [x, z]; if (c === 0) break; } }
  return best ? { ...o, x: best[0], z: best[1] } : o;
}
import { hiddenSpot } from './spawn_sight.js';
import { cutOff } from './k1231_ji.js';
const K1305R = typeof location === 'undefined' || !/[?&]k1305=0\b/.test(location.search);   // K1299・K1305
import { isTouch as TOUCH } from './touch.js';
import { realCapOf } from './device_tier.js';
import { TYPES } from './units_data.js';   // K467 の騎馬（cavKeep）：馬に乗せた兵の命と一撃は元の型のまま（units.js addUnit の _cvKeep）   // 11/20 記憶の予算
const K781OFF = typeof location !== 'undefined' && /[?&]k781nami=0\b/.test(location.search);
// 12/12 クラウド 杭瀬川の持ち主：層が薄い時の二組目を同じコマで組まず〇・二五秒後のコマへ（杭瀬川 142秒：新手十四人の二組を一コマで 158ms）。?k1212dr2=0 で前
const DR2OFF = typeof location !== 'undefined' && /[?&]k1212dr2=0\b/.test(location.search);
// 11/15 iMac三十 K324（束F・共通の物を先に）：上限の外し（本人から遠い名無しの兵を外して枠を空ける）の共通の手。
//   名のある将の備（組に名のある将が生きている）は、名無しを CORE 人より減らさない＝将が一人で立たない（K287・K285）。
//   今日 姉川・志賀・稲生・小谷・三方ヶ原が戦ごとに u.keepReal を付けていた手当てを既定にした。u.keepReal は今までどおり外さない。
//   ok(u, d)：戦ごとの外してよい所（前の向きの者を外さない等）。返り値は外した数
const CORE = 8;
const postedShooter = (u) => ['gun', 'bow'].includes(u.wpnKind || u.lookWeapon || u.type) && !!(u.perch || u.tower || u.group?.fixed || u.group?.stay);
// 11/21 k365-cloud-50（司令塔・cloud-21 が忍で見つけた穴）：筋書きが rt.flags に持つ組（逃がす人夫・守る兵・数えで勝ち負けが決まる組）は、
//   本人から百m 先でも間引かない。keepReal を付け忘れた戦でも外さない（flags の組・組の並び・[組, …] の並びを一秒ごとに集める）
function scriptedGroups(rt) {
  const c = rt._pfScripted;
  if (c && c.t + 1 > (rt.t || 0)) return c.set;
  const set = new Set(), add = (v) => { if (v && typeof v === 'object' && Array.isArray(v.units) && v.units !== rt.army?.units) set.add(v); };
  for (const v of Object.values(rt.flags || {})) {
    if (!v || typeof v !== 'object') continue;
    if (Array.isArray(v)) { for (const x of v) { add(x); if (Array.isArray(x)) add(x[0]); else if (x && typeof x === 'object') add(x.g || x.group); } }
    else { add(v); add(v.g || v.group); }
  }
  rt._pfScripted = { t: rt.t || 0, set };
  return set;
}
// K1225PF（12/25 kaito「映っている兵が近づくと消える」は一切禁止・間引きは画面の外か霧の奥の兵だけ）：上限の空けで外すのは、画面の外か霧の果ての九割より奥の兵だけ。
//   真田丸の近づく試し（描く・TOUCH=1）で、六十m 先の味方の足軽がカメラ九十一m・画面の中でその場で外れた（味方は退く者に替わらない）。?k1225pf=0 で前
const K1225PF = typeof location === 'undefined' || !/[?&]k1225pf=0(&|$)/.test(location.search);
const K1226MO = typeof location === 'undefined' || !/[?&]k1226mo=0(&|$)/.test(location.search);   // 終幕の行き先無の move を持ち場に（有岡 0515）
// 12/29 T12（K1341）：九割と 170m の打ち切りは霧の果てより手前。units.js の k1341LeaveD と同じ旗で、映っている間は霧の果てまで外さない（片方だけ直すと、残った退く者をこちらが消した＝上田 171〜183m／霧 208m）
const K1341D = typeof location === 'undefined' || !/[?&]k1341d=0(&|$)/.test(location.search);   // 12/29 K1794（kaito「普段にも入れて」）：既定で入。?k1341d=0 で前
export function seenNow(rt, u) { const fog = rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 150; return K1225PF && !u.offscreen && (u.camD ?? 999) < (K1341D ? fog : Math.min(170, fog * 0.9)); }
export function pruneFar(rt, me, max, ok, minD = 100) {
  const far = [], scripted = scriptedGroups(rt);
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.name || u.isSub || u.type === 'busho' || u.isStruct || u.civ || u.keepReal) continue;
    if (u.group && scripted.has(u.group)) { if (typeof window !== 'undefined' && window.__pfLog) window.__pfLog.add((rt.def?.id || rt.def?.key || '?') + '|' + (u.group.name || '(名無し)')); continue; }
    // 11/19 K362 iMac n-hetsugi（kaito 真田丸「鉄砲が撃たれない」・長篠の柵・天王寺砦の四方の鉄砲）：持ち場に据えた鉄砲・弓（台・櫓の上、持ち場を守る組）は外さない。
    //   全戦を描かずに数えると、61戦中の多くで据えた撃ち手が開戦九十秒までに間引かれていた（真田丸78人・大坂木津35人・設楽原31人・佐和山23人・志賀22人…）
    if (postedShooter(u)) continue;
    // 12/05 17:40 クラウド t08 持ち主（根白坂の破れ口の段の討0 が五戦に四：K712 で本人の 120m 先に立てて段の場所へ行軍させた『破れ口の島津勢』21人が、
    //   湧いて一〜三秒の内に待つ備の空け（depthReserve の上限で遠い順に三十人）で一番遠い兵として 18人外され、段は3人で始まって逃げた）。
    //   段の場所へ行軍中の組（_k712Walk）は外さない（着けば元の下知へ戻り、ほかの兵と同じく外せる）。全戦の K712 の行軍に効く
    if (u.group && (u.group._k712Walk || u.group._k781Hold)) continue;   // K781 ①：波を集めて待つ組も外さない
    // 11/18 夜50-47 K210：名のある将の供回り（lord_retinue.js が足す）は外さない。外すと次の半秒に供回りがまた足され、
    //   伏見で 240 秒に供回り約570人を作っては外す（形づくりと記憶の増え 9MB/分）を繰り返していた。供回りの数は将ごとに 8〜10 人まで
    if (u.officerGuard && u.officerGuard.alive && !u.officerGuard.gone) continue;
    if (seenNow(rt, u)) continue;   // K1225PF：映っている兵は外さない
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (d > minD && (!ok || ok(u, d))) far.push([d, u]);
  }
  if (!far.length) return 0;
  far.sort((a, b) => b[0] - a[0]);
  const left = new Map();   // 名のある将の備 → 残る名無しの数（名の無い備は null）
  const core = (g) => {
    if (!g || g.isPlayerSquad) return null;
    if (left.has(g)) return left.get(g);
    let lead = false, n = 0;
    for (const v of g.units || []) { if (!v.alive || v.gone) continue; if (v.name || v.type === 'busho') lead = true; else n++; }
    const r = lead ? n : null; left.set(g, r); return r;
  };
  let k = 0;
  for (const [, u] of far) {
    if (k >= max) break;
    const g = u.group, c = core(g);
    if (c != null && c <= CORE) continue;
    try { rt.army.despawn(u); k++; if (c != null) left.set(g, c - 1); } catch (e) { /* 外せなければ次へ */ }
  }
  return k;
}
const alive = (g) => g && !g.routed && g.count > 0;
const hold = (g, x, z) => { if (!g || g.routed) return; g.anchor.x = x; g.anchor.z = z; g.order = 'hold'; g.dest = null; g.path = null; g.focus = null; };

export function depthReserve(rt, o) {
  const F = rt.flags, me = rt.player?.u;
  if (!me?.alive || rt.over || F.k652m === 'on' || !o.active(rt)) return;   // K652②：徳川編の勝った後の続きの段（tokugawa_more.js）の間は新しく置かない
  if (typeof window !== 'undefined' && window.__apx && window.__apx.noreserve) return;   // 実機の前後の比べ専用（x_noreserve）
  const S = F._dr || (F._dr = { t: 0, E: [], A: [], nE: 0, nA: 0 });
  S.wait = o.wait;   // engageNear も筋書きの「まだ寄せない」を守る（下）
  if (S.t > rt.t) return;
  S.t = rt.t + 4;
  const cap = o.cap ?? realCapOf(rt.def);
  let n = 0, foe30 = 0, foe70 = 0, foeBand = 0, friend70 = 0, friendBand = 0, nearest = null, nd = 1e9;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone) continue; n++;
    if (u.isPlayer) continue;
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (u.team !== me.team) { if (!u.fleeing) { if (d < 30) foe30++; if (d >= 30 && d < 60) foeBand++; if (d < 70) foe70++; if (d < nd) { nd = d; nearest = u; } } }
    else if (d < 70) { friend70++; if (d >= 30) friendBand++; }
  }
  // 本物の上限に達していたら、本人から 100m より先の名無しの兵（逃げ散った者・遠い持ち場の者）から外して、本人の近くの壁の場所を空ける
  if (n >= cap && (o.enemy || o.ally)) {
    n -= pruneFar(rt, me, 30);
  }
  // 敵の向き（一番近い敵の方へ。見えなければ前）
  let dx = 0, dz = -1;
  if (nearest) { const l = Math.hypot(nearest.pos.x - me.pos.x, nearest.pos.z - me.pos.z) || 1; dx = (nearest.pos.x - me.pos.x) / l; dz = (nearest.pos.z - me.pos.z) / l; }
  // o.dir(rt)：戦の向きが決まっている戦は、その向きに置く（稲生：退く物見が本人の後ろにいる間、林勢の二陣が味方の後ろに湧いた。11/14 K078 iMac二十三）
  { const D = o.dir?.(rt); if (D) { dx = D.x; dz = D.z; } }
  // 置ける所だけに置く（城攻め・籠城：石垣・塀・柵の向こうや歩けない所には出さない）。距離を少し変えて探し、無ければ null
  // 戦の定義が戦う者の範囲を決めている時（def.reserveBox）は、その内だけ（稲生：外に置くと引き戻され一息で飛んだ。11/13 係三）
  // 11/18 クラウド k365-cloud-07（一宮 act bot：新手の侍が戦場の端の外 (-197,17) に置かれ、端の 176 へ一息に引き戻された「戦場の外」「6m 飛んだ」）：
  //   どの戦も、新手は戦場の端（moveLim）から二十歩の内にだけ置く（並びの幅の半分も端の内に収まる）
  const LIM = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 20;
  const B = rt.def?.reserveBox, inBox = (p) => Math.abs(p.x) <= LIM && Math.abs(p.z) <= LIM && (!B || (Math.abs(p.x) <= B.xw && p.z >= B.zn && p.z <= B.zs));
  // 城の守り手の二陣（o.wallOk）は塀・石垣の内に置いてよい（曲輪の奥で待つ。11/13 係三：小谷は塀の向こうしか無く一組も出なかった）
  // 立っている敵の門・木戸の 20m 内には置かない（門の前に立つと、木づちで打つ本人と味方の道を塞ぐ。越前・大滝寺 11/13 クラウドG：門の残り24で八十秒止まった）
  const gates = []; for (const st of rt.army.structs || []) if (st.alive && st.team !== me.team && st.seg && (st.gate || /門|木戸/.test(st.name || ''))) gates.push({ x: (st.seg[0] + st.seg[2]) / 2, z: (st.seg[1] + st.seg[3]) / 2 });
  const byGate = (p) => gates.some((G) => Math.hypot(p.x - G.x, p.z - G.z) < 20);
  // def.reserveOk(rt, p, foe)：戦ごとに置いてよい所を決める（高遠：城兵の新手は大手門の内だけ。外の寄せ手の陣に城兵が湧いた。11/13 クラウドか）
  const RO = rt.def?.reserveOk;
  const okAt = (p, wallOk, foe = true) => inBox(p) && !cutOff(rt, p) && !byGate(p) && (!RO || RO(rt, p, foe)) && rt.world.walkable?.(p.x, p.z) !== false && (wallOk || !rt.army.wallBetween(me.pos, -1, p)) && clearOfSolids(rt, p);
  const at1 = (k, lat) => {
    const wallOk = k > 0 && o.wallOk;
    for (const sh of [0, 18, -18, 34, -34]) for (const m of [1, 0.8, 0.65, 1.2]) { const kk = k * m, l = lat + sh, p = { x: me.pos.x + dx * kk - dz * l, z: me.pos.z + dz * kk + dx * l }; if (okAt(p, wallOk, k > 0)) return p; }   // 横へもずらして探す（山・寺の塀の多い所。11/13 クラウドG）
    // 横にずらした所が置けない時は、逆の横・半分の横も試す（置けた所が同じ一点に集まって重ならないよう、横のずれを残す）
    for (const l2 of [-lat, lat * 0.5, -lat * 0.5]) { const p = { x: me.pos.x + dx * k - dz * l2, z: me.pos.z + dz * k + dx * l2 }; if (okAt(p, wallOk, k > 0)) return p; }
    // 山城（小谷）は曲輪と道のほかは急で置けない：本人から 32〜60m に立つ守り手の足元（曲輪の内）を借りる（11/13 係三）
    if (wallOk) { const c = []; for (const u of rt.army.units) { if (!u.alive || u.gone || u.team === me.team || u.fleeing) continue; const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d > 32 && d < 60 && inBox(u.pos) && (!RO || RO(rt, u.pos, true))) c.push(u); } if (c.length) { const u = c[Math.abs(Math.round(lat / 7)) % c.length]; return { x: u.pos.x, z: u.pos.z }; } }
    return null;
  };
  // o.bound：戦ごとの置ける所へ寄せる（墨俣：北の畑の内。川・砦の中に置かない。11/13 クラウドC）。戦の def.reserveBound も同じ（null で置かない）
  const at = o.bound ? (k, lat) => { const p = at1(k, lat); return p && o.bound(p); } : at1;
  const prune = (R) => { for (let i = R.length - 1; i >= 0; i--) if (!alive(R[i])) R.splice(i, 1); };
  prune(S.E); prune(S.A);
  const place = (R, k, wide) => R.forEach((g, i) => { const c = g.center(), d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (Math.abs(d - Math.abs(k)) > 14) { const p = at(k, (i - 1) * wide); if (p) hold(g, p.x, p.z); } });
  const K = o.dist ?? 46;   // 敵の待つ備の距離（戦の def.reserveDist。11/13 クラウドF）
  // 敵の待つ備は四組まで並ぶので、横の置き場は四つの真ん中を本人の正面に（三つ目・四つ目が 60m の外へ出ないよう。11/13 クラウドF）
  const placeE = (R, k, wide) => R.forEach((g, i) => { const c = g.center(), d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (Math.abs(d - Math.abs(k)) > 14 || byGate(c)) { const p = at(k, (i - 1.5) * wide); if (p) hold(g, p.x, p.z); } });
  // 主な任務が 100 秒変わらない間は、新手を作らず待つ備も出さない（尽きない新手に本人と味方が掛かりきりで任務が進まず刻限で負けた。
  //   act bot 11/13：三木・大滝寺・信貴山・木ノ芽峠・設楽原が待つ備ありで失敗、三木は待つ備なしで達成。MB係四）。待つ備は二線として立ったまま残る
  const mk = (rt.objectives || []).filter((q) => q.kind === 'main').map((q) => q.text + (q.state || '')).join('|').replace(/[0-9０-９]+/g, '');   // 「残り75人」の数の減りは進みに数えない
  if (mk !== S.mk) { S.mk = mk; S.mkT = rt.t; }
  const stall = !(typeof o.noStall === 'function' ? o.noStall(rt) : o.noStall) && rt.t - S.mkT > 100;   // 11/18 夜50-03：noStall は関数でもよい（金ヶ崎：離反の後の守りの段は時で進む）   // o.noStall：任務が時で進む戦（稲生・墨俣）は止めない（11/13 クラウドC）
  // 止まりの間は、待つ備を 90m の奥へ下げる（二線として見えたまま、本人の行く手に立ちふさがらない。三木の大村坂で④が終わらなかった）
  // 戦の筋書きの寄せ（名を書いた先手など）が出番を待つ間は、新しい備を作らず枠を空けておく（金ヶ崎 11/13：待つ備が本物の枠を埋め、朝倉の先手が出られなかった）
  const yieldNow = stall || (o.yieldTo && o.yieldTo(rt)), back = stall || (o.yieldBack && yieldNow);   // yieldBack：譲る間は待つ備も奥へ下げる（三木）
  placeE(S.E, back ? 90 : K, 22); place(S.A, -(o.allyDist ?? 28), 22);
  // 本人が先へ進み、置き直せないまま 110m より後ろに取り残された待つ備は外す（枠を埋めたまま新しい備が作れず、30〜60m が空になった。木ノ芽峠 11/13 クラウドG）
  for (let i = S.E.length - 1; i >= 0; i--) {
    const g = S.E[i], c = g.center();
    if (Math.hypot(c.x - me.pos.x, c.z - me.pos.z) <= 110) continue;
    S.E.splice(i, 1); S.nE = Math.max(0, S.nE - 1);
    for (const u of [...g.units]) if (u.alive && !u.gone) { try { rt.army.despawn(u); n--; } catch (e) { /* 外せなければそのまま */ } }
  }
  // 出た備は 60m 先の敵まで探して駆ける（30m では 40m 先の敵を前に立ち尽くした。11/13 稲生 bot 係三）。味方の新手は一番近い敵へ。
  //   敵の新手に本人だけを狙わせると、墨俣・長島・野田福島で本人が囲まれて倒れた（bot 11/13）ので、敵は狙いを持たせない
  const release = (R, aim) => { const g = R.shift(); g.stay = false; g.fire = true; g.aggro = 14; g.seekRange = 60; g.order = 'attack'; g.dest = null; if (aim?.alive) g.focus = aim; };
  // 本人が 24m 内まで踏み込んだ待つ備は、もう前線なのでその場で出す（待ったまま突かれて 30〜60m の層が空になる。刀根坂の追い討ち 200 秒で四組のうち三組が 21〜32m に立っていた。11/13 クラウドF）
  // 戦の定義が出してよい段を決める時（def.reserveRelease）は、その段の外では並べるだけ（岩村の麓の小競り合い。11/13 クラウドH）
  // o.wait：戦の筋書きが「まだ寄せない」間（墨俣の運び・稲生の前衛へ合流）は並べて待たせるだけ（11/13 クラウドC）
  const mayRelease = !back && (!o.canRelease || o.canRelease(rt)) && !o.wait?.(rt);
  if (mayRelease) for (let i = S.E.length - 1; i >= 0; i--) { const g = S.E[i], c = g.center(); if (Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < 24) { S.E.splice(i, 1); g.stay = false; g.fire = true; g.aggro = 14; g.seekRange = 60; g.order = 'attack'; g.dest = null; } }
  // K1299・K1305（kaito 12/21「敵の数が異常に多い時がある」）：本人の三十m 内に敵が既に多い（携帯二十・パソコン二十八）間は、待つ備の新手を作らない
  //   （作った組・出す下知はそのまま。前を埋める備も同じ・?k1305=0 で前）
  const k1305Many = K1305R && foe30 >= (TOUCH ? 20 : 28);
  // 01/01 四十本目（味方の取り分）：敵の席（units.js realFree(team)）が一組ぶん無い時は敵の待つ備を組まない（組むと席の数えで二人の組になる）。取り分の無い戦は Infinity で前と同じ
  const foeRoom = rt.army.realFree ? rt.army.realFree(me.team === 0 ? 1 : 0) : Infinity;
  if (o.enemy && n < cap && !k1305Many) {
    // 待つ備は一組を残して出す（30〜60m の層を空にしない。11/13 クラウドG）。出し切るのは上限まで作った後だけ
    // def.reserveNoWave：間合いが空いても新手を本人へ駆けさせない（本人が 24m 内へ踏み込んだ時だけ戦う。木ノ芽峠の木戸の寄せ道 11/13 クラウドG）
    // K781 ①（kaito 12/06「ちょびちょびしか湧かない」）：間合いが空いた時は一組ずつでなく、待つ備を二十人ほどの波にまとめて一度に出す（一組は残す）。?k781nami=0 で前の一組ずつ
    if (mayRelease && !rt.def?.reserveNoWave && foe30 < 14 && (S.E.length >= 2 || (S.E.length && S.nE >= (o.enemy.limit ?? 10)))) {
      let out = 0;
      do { const g = S.E[0]; out += g ? g.count : 0; release(S.E, null); } while (!K781OFF && out < 20 && (S.E.length >= 2 || (S.E.length && S.nE >= (o.enemy.limit ?? 10))));
      return;
    }
    // 層が薄い（30〜60m に 20 人未満）時は一度に二組まで立てる（立ち上がりの遅れを詰める。11/13 クラウドG）
    let made = 0; const dr2 = S.dr2; S.dr2 = false;   // dr2：前の見回りで先送りした二組目の回（一組だけ組む）
    for (let k = dr2 ? 1 : foeBand < 20 ? 2 : 1; k > 0 && !yieldNow && n + (TOUCH ? 14 : 28) <= cap && foeRoom - made * (TOUCH ? 14 : 28) >= (TOUCH ? 14 : 28) && S.E.length < (foeBand < 48 ? 4 : 3) && S.nE < (o.enemy.limit ?? 10) && (foe70 < 60 || foeBand < 48); k--) {
      // 11/20 K470（spawn_sight.js）：見えている所なら、画面の外（横・奥）に立てて持ち場へ歩かせる（急に現れない）
      if (made && !DR2OFF) { S.dr2 = true; S.t = rt.t + 0.25; break; }   // 二組目は次の見回り（〇・二五秒後）で同じ条件を見直して組む
      const pe0 = at(Math.max(K, 64), (S.E.length - 1.5) * 22) || at(K, (S.E.length - 1.5) * 22), pe = pe0 && hiddenSpot(rt, pe0, (q) => okAt(q, false), true), g = pe && outOfSolids(rt, o.enemy.make(rt, pe));
      if (!g) break;
      if (pe !== pe0) hold(g, pe0.x, pe0.z);
      g.stay = true; g.fire = false; g.isReserve = true; S.E.push(g); S.nE++; made++; n += g.count || 0;
    }
    if (made) return;
  }
  if (o.ally && n + (TOUCH ? 12 : 24) <= cap) {   // 11/15 iMac三十四（K210）：足した後も上限の内
    if (friend70 < 30 && S.A.length) { release(S.A, nearest); return; }
    if (!yieldNow && S.A.length < 2 && S.nA < (o.ally.limit ?? 8) && (friend70 < 40 || (o.allyBandMin && friendBand < o.allyBandMin))) {   // o.allyBandMin：味方が本人の30〜70mに薄い戦（桶狭間 11/13 クラウドそ）は、近くに多くても二陣を足す
      const ad = o.allyDist ?? 28, lt = (S.A.length - 0.5) * 22, pa0 = at(-Math.max(ad, 64), lt) || at(-ad, lt) || (ad > 24 ? at(-24, lt) : null) || (ad > 14 ? at(-14, lt) : null), pa = pa0 && hiddenSpot(rt, pa0, (q) => okAt(q, false, false)), g = pa && outOfSolids(rt, o.ally.make(rt, pa));   // 遠い所が置けない時は近めも試す（桶狭間 11/14 クラウドよ：-42 が置けず nA=1 のまま）
      if (g) { g.stay = true; g.fire = false; g.isReserve = true; S.A.push(g); S.nA++; if (pa !== pa0) hold(g, pa0.x, pa0.z); }
    }
  }
}

// 野戦の戦（opt-in）：戦の定義に待つ備が無ければ、その戦の兵の装束（bhelp.js が覚えた rt._tpl）で自動で待つ備を作る
export const FIELD_RESERVE = new Set(['inou', 'anegawa', 'mikatagahara', 'shitaragahara', 'tedorigawa', 'moribe', 'nodafukushima', 'tonezaka', 'shiga', 'kanegasaki', 'echizen', 'okawachi', 'mitsukuri', 't01_yamazaki']);
// 城攻め・籠城の戦（寄せ手と守り手の層：先鋒・二線・予備・後詰。11/13 司令塔）。開始は 90 秒後（寄せる間を待つ）。置けない所には出さない
export const SIEGE_RESERVE = new Set(['sunomata', 'inabayama', 'odani', 'nagashima', 'iwamura', 'saika', 'shigisan', 'miki', 'arioka', 'takato', 'hieizan', 't04_negoro', 't07_ganjaku', 't10_oshi', 't11_hachioji', 't12_odawara', 't09_yamanaka', 'k11_sanadamaru', 'k12_kashii', 'k13_domyoji', 'k14_yao_wakae', 'k17_shuumaku', 'k01_fushimi', 'k03_gifu', 'k07_sawayama', 'k08_osaka_kizu', 'k10_shigino', 'k09_imafuku', 'k02_kawada', 'k04_kuisegawa', 'k05_ueda', 'honnoji', 't03_komaki', 't03b_nagakute', 't04a_sengokubori', 't04b_ota', 't05_ichinomiya', 't06_hetsugi', 't08_nejirozaka', 't01_yamazaki', 't02_shizugatake', 'echizen_ikko', 'okawachi']);
// 田野は入れない（11/13 クラウドB）：武田の供は史実で四十人ほど（K196 史実の規模）。狭い谷で新手を横に置くと崖の上で止まり（新手11人が (103,-30) で20秒★★★27回）、
//   道の上に置くと鳥居畑の柵の内に入り柵の段が終わらず1080秒で失敗した。守りの層は b_tano.js の五つの持ち場（谷道・後ろ・小宮山・柵・土屋）で作る
// 鳥取も入れない：kaito の指示書（docs/tottori_spec_1109.md）は「戦わない戦・敵を大量に斬って埋めない」。新手が七組（200秒で30〜60mに敵93人）出て、
//   補給の舟の段で侍に囲まれ348秒で倒れた（11/13 act bot）。外して751秒で達成
// 伊賀も入れない：土橋の段は「味方が敵より多い間に20秒守る」で進む。新手が足され続けて敵が上回り、九十九折りの坂（-24,-30）に新手11人が重なって、
//   266秒から1080秒まで土橋の段が終わらず失敗した（11/13 act bot）
export const fromTpl = (T, n, at, name, extra) => {
  const sum = T.list.reduce((a, e) => a + e.n, 0), f = n / sum;
  // 11/14 クラウド：手本に騎馬が入ると、待つ備の新手が騎馬になり一太刀が傷の上限（六十余り）で本人を囲んだ（木津川口 300・河田 215）。待つ備は徒の兵だけにする
  const foot = (e) => e.type === 'cavalry' ? { ...e, type: 'ashigaru', o: { ...(e.o || {}), horse: false } } : (e.o?.horse ? { ...e, o: { ...e.o, horse: false } } : e);
  // 弾と矢の傷は組の倍率（dmgMult）も def.playerTaken も効かない。鉄砲衆を写した新手が十〜二十五m から九ずつ浴びせ、木津川口（大坂冬）で act を四回続けて倒した。
  //   弓・鉄砲は組の一割五分まで（残りは長柄の足軽に）
  const list = T.list.map((e) => ({ ...foot(e), n: Math.max(1, Math.round(e.n * f)) }));
  const tot = list.reduce((a, e) => a + e.n, 0);
  let room = Math.max(1, Math.round(tot * 0.15)), moved = 0;
  for (const e of list) if (e.type === 'gun' || e.type === 'bow') { const keep = Math.min(e.n, room); room -= keep; moved += e.n - keep; e.n = keep; }
  if (moved) { const a = list.find((e) => e.type === 'ashigaru'); if (a) a.n += moved; else list.push({ type: 'ashigaru', n: moved }); }
  return { o: { ...T.o, ...extra, name, anchor: at, fixed: true, order: 'hold', aggro: 15, seekRange: 16, isReserveTpl: true }, list: list.filter((e) => e.n > 0) };   // isReserveTpl：bhelp.js が騎馬を混ぜない（11/14 クラウドゆ）
};
const FOOT = new Set(['ashigaru', 'samurai', 'gun', 'bow']);
export function liveTpl(rt, foe) {
  const me = rt.player?.u; if (!me) return null;
  // 守り手が小さな組に分かれている戦（曲輪ごとの番）もあるので、同じ側の名無しの兵を全部数え、旗と家は一番大きな組から
  let best = null, bn = 0, all = 0;
  const by = new Map();
  for (const g of rt.army.groups) {
    if (g.routed || g.isPlayerSquad || (g.team !== me.team) !== !!foe) continue;
    let n = 0;
    for (const u of g.units) {
      if (!u.alive || u.name || u.isPlayer || !FOOT.has(u.type)) continue;
      n++; all++;
      const e = by.get(u.type); if (e) { e.n++; continue; }
      const o = {}; for (const k of ['flag', 'mon', 'weapon']) if (typeof u[k] === 'string') o[k] = u[k];
      by.set(u.type, { type: u.type, n: 1, o });
    }
    if (n > bn) { bn = n; best = g; }
  }
  if (!best || all < 8) return null;
  return { o: { team: best.team, faction: best.faction }, list: [...by.values()] };
}
// def.reserveDmgMult：城の内で本人を囲む戦だけ、新手の打ち込みを弱める（山中城 11/13 クラウドE）
// 既定も 0.7：待つ備は層の厚みを見せる兵。元の兵と同じ強さで足すと、墨俣・長島・野田福島の act bot が囲まれて倒れた（待つ備無しなら達成。11/13 係三）。
//   待っている間は弓・鉄砲を撃たない（46m 先から背に矢が来た）。出る時に撃ち始める
export function autoReserve(rt, enemyGroup, allyGroup) {
  const id = rt.def && (rt.def.key || rt.def.id);
  const siege = SIEGE_RESERVE.has(id);
  if (!(FIELD_RESERVE.has(id) || siege) || rt.def.ownReserve) return;
  if (typeof location !== 'undefined' && /[?&]noreserve\b/.test(location.search)) return;   // 前後の比べ専用
  const T = rt._tpl || (rt._tpl = {});
  // 敵（味方）を enemyGroup を通さずに作る戦（城の守り手など）は装束の手本が無い。生きている名無しの兵から写す（11/13 係三）
  if (!T.E && !(T._tE > rt.t)) { T._tE = rt.t + 10; T.E = liveTpl(rt, 1); }
  if (!T.A && !(T._tA > rt.t)) { T._tA = rt.t + 10; T.A = liveTpl(rt, 0); }
  if (!T.E && !T.A) return;
  // 待つ備を畳む段（def.reserveFold）：並んでいた組は逃げ散らせ、新しく作らない（岩村の追い討ち：麓に残った待つ備が麓を守る味方を討ち尽くし負けた。11/13 クラウドH）
  if (rt.def.reserveFold && rt.def.reserveFold(rt)) {
    const S = rt.flags._dr, me = rt.player?.u;
    if (S && S.E.length) { S.F = (S.F || []).concat(S.E); for (const g of S.E) { g.stay = false; for (const u of g.units) if (u.alive) u.fleeing = true; } S.E.length = 0; }
    // 逃げた新手は本人から 35m 離れたら消す（麓の奥に残ると「登り口を固めよ」の敵に数えられ、岩村が刻限で負けた。11/13 クラウドH）
    if (S && S.F && me) for (const g of S.F) for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 35) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
    return;
  }
  // def.frontFillLimit：前を埋める備の組の上限（既定30）。高遠は城兵の新手が寄せ手の本物を溶かした（11/13 MB係四）
  // def.frontFillWhen：前を埋める備を出してよい段（山中城は本丸の段で新手が本人を囲み倒した。11/14 クラウドE）
  frontFill(rt, { limit: rt.def.frontFillLimit, active: (r) => r.t > (siege ? 60 : 6) && !r.hud?.introWaiting && r.phase !== 'end' && !r.over && !r.flags?.ending && (!r.def.frontFillWhen || r.def.frontFillWhen(r)),
    // 11/14 クラウド：既定の一太刀を 待つ備 0.7→0.45・前を埋める備 1→0.5 に（act bot で河田・八王子・鴫野の三戦続けて、倒れの傷の一番が共通の「新手」215〜285。十の戦が既に戦ごとに 0.3〜0.5 へ下げていた）
  // def.frontFillSize・def.reserveDmgMult：前を埋める城兵の人数と一太刀（既定は二十八人・そのまま）。高遠で新手が倒れの傷の一番だった（11/13 MB係四）
    // 11/14 クラウド：def.reserveNoEnemy（城方の待つ備を出さない戦）は前を埋める備の敵の新手も出さない（根来で止めた後も前を埋める新手に倒れた 110）
    enemy: T.E && !rt.def.reserveNoEnemy && ((r, at, face) => { const m = fromTpl(T.E, Math.round((r.def.frontFillSize ?? 28) / (TOUCH ? 2 : 1)), at, '新手', { width: r.def.reserveWidth ?? 18, facing: face, dmgMult: r.def.reserveDmgMult ?? 0.5 }); return enemyGroup(r, m.o, m.list); }),
    ally: T.A && !rt.def.reserveNoAlly?.(rt) && ((r, at, face) => { const m = fromTpl(T.A, TOUCH ? 12 : 24, at, '味方の新手', { width: 16, facing: face, fullStrength: true, noRout: true }); return allyGroup(r, m.o, m.list); }) });
  // def.reserveWallOk === true：野戦でも柵の向こうに待つ備を置く（設楽原：敵はいつも馬防柵の外。11/14 クラウドし）。def.reserveNoStall：任務の止まりで奥へ下げない
  // def.reserveAllyBand：味方が本人の30〜70m に薄い時も味方の新手を出す目安（桶狭間の allyBandMin と同じ。11/17 owner-2 箕作 ③）。無い戦は今まで通り
  depthReserve(rt, { allyBandMin: rt.def.reserveAllyBand, bound: rt.def.reserveBound, canRelease: rt.def.reserveRelease, wait: rt.def.reserveWait, noStall: rt.def.reserveNoStall, wallOk: siege && rt.def.reserveWallOk !== false || rt.def.reserveWallOk === true, dist: rt.def.reserveDist, cap: rt.def.reserveCap, yieldTo: rt.def.reserveYield, yieldBack: rt.def.reserveYieldBack, active: (r) => r.t > (r.def.reserveFrom ?? (siege ? 90 : 45)) && !r.hud?.introWaiting && r.phase !== 'end' && !r.over && !r.flags?.ending,   // 設楽原は戦の間ずっと phase が brief のままなので、phase では止めない
    enemy: T.E && !rt.def.reserveNoEnemy && { limit: rt.def.reserveLimit ?? 24, make: (r, at) => { const m = fromTpl(T.E, Math.round((rt.def.reserveSize ?? 28) / (TOUCH ? 2 : 1)), at, '新手', { width: r.def.reserveWidth ?? 18, dmgMult: r.def.reserveDmgMult ?? 0.45 }); return enemyGroup(r, m.o, m.list); } },
    // def.reserveNoAlly(rt)：味方の新手を出さない段（金ヶ崎の殿：後ろへ退くほど味方が減って見える事が大事。11/14 K104 iMac二十六）
    ally: T.A && !rt.def.reserveNoAlly?.(rt) && { limit: 12, make: (r, at) => { const m = fromTpl(T.A, TOUCH ? 12 : 24, at, '味方の新手', { width: 16, fullStrength: true, noRout: true }); return allyGroup(r, m.o, m.list); } } });
}

// 11/13 K285：見せかけの軽い兵の代わりに、同じ場所・同じ向きへ「本物の備」を置く（noFake の戦）。人数は元の 約 scale 分の一まで（上限 max）。
//   戦の中で動き・戦い・倒れる本物。遠くは qualityTier 2（army_quality.js）で骨無しの束・考えを間引いて安く描く。装束は bhelp.js が覚えた rt._tpl から。
export function realFromLight(rt, o, enemyGroup, allyGroup, scale = 0.12, max = 36, name = '遠くの備', leaders = null) {
  const T = rt._tpl && rt._tpl[o.team === 1 ? 'E' : 'A']; if (!T) return null;
  // 同じ名の備は一つだけ（K287「同じ名は一つ」：二度作られて 秋田・松平の名が二つずつ出た）
  const seen = rt._farNames || (rt._farNames = new Set()); if (name && name !== '遠くの備') { if (seen.has(name)) return null; seen.add(name); }
  const n = Math.max(o.min ?? 8, Math.min(max, Math.round((o.count || 100) * scale)));
  // 11/17 クラウド kaito2：置き場を戦場の端（moveLim）の内へ収める（山中城：遠くの備が z=280 に置かれ、93秒で端の 236 へ一息に引き戻され「兵が戦場の外に出た・一息で飛んだ」）
  // 隊の並びの幅（最大 30m）の半分と奥行きも内へ（端ぎりぎりに置くと並びの外の者が端で押し戻され一点に重なった・一宮 25秒 (55,-170)）
  { const lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 12 - Math.max(8, Math.min(30, (o.w || 20) * 0.6)) / 2; o = { ...o, x: Math.max(-lim, Math.min(lim, o.x)), z: Math.max(-lim, Math.min(lim, o.z)) }; }
  // 12/12 クラウド小田原の持ち主（重さ・見た目「兵が一息で飛んだ」）：一コマ二人ずつ組む時（o.queue）は、揃った後の outOfSolids が見えている兵を隊ごと最大32m ずらしていた
  //   （小田原の「海の側」の備が (14,-15)→(28,9)＝28m を一息に）。組む前に、並びの四角が塀・柵の箱に一割より多くかかるなら、同じ輪の探し方で置き場の中心を先にずらす（一度に組む時は今まで通り）
  if (typeof o.queue === 'function' && !(typeof window !== 'undefined' && window.__apx?.nopreshift)) o = preShift(rt, o, n);   // ?apx の nopreshift で前の通り
  const m = fromTpl(T, n, { x: o.x, z: o.z }, name, { width: Math.max(8, Math.min(30, (o.w || 20) * 0.6)), facing: o.facing || 0, formation: T.o.formation || 'yari', stay: true, fixed: true, noRout: true, morale: 100, aggro: 15, seekRange: 16, ...(o.noGuard ? { noGuard: true } : {}), ...(o.team === 1 ? {} : { fullStrength: true }) });   // o.noGuard：見えない所へずらさず持ち場に立てる（本能寺の通りの備 11/20）
  // 布陣図の名（K287）：その列の大名・将の名を 名のある武将として一人ずつ付ける（真上・遠くでも頭の上に名が出る。同じ名は一つ）
  // 11/21 K365：表の旗がある行は、手本の組の陣笠の紋（e.o.mon）を外し、旗の家の紋に（units.js houseMon）。桶狭間の井伊・松井の後備えが橘・竹輪笹の旗に今川の二引の陣笠だった
  if (o.look) m.list = m.list.map((e) => ({ ...e, o: { ...(e.o || {}), ...(o.look.flag ? { mon: undefined } : {}), ...o.look } }));   // 表の旗・具足の色（fujin_table.js）
  // 11/16 MacBook天王寺-厚み（K293・K315）：表の行が騎馬の割合（cav 0〜1）を持つ時だけ、その分の侍・足軽を騎馬に替える（fromTpl は待つ備を徒にする。布陣の騎馬の塊「真田の騎馬」が徒だった）
  if (o.cav > 0 && !rt.def.noHorse) { const tot = m.list.reduce((a, e) => a + e.n, 0); let k = Math.round(tot * Math.min(1, o.cav)); const L = [];
    for (const e of m.list) { if (k > 0 && (e.type === 'samurai' || e.type === 'ashigaru' || e.type === 'gun' || e.type === 'bow')) { const c = Math.min(k, e.n); k -= c; L.push({ ...e, type: 'cavalry', n: c, o: { ...(e.o || {}), horse: undefined, ...(o.cavKeep && TYPES[e.type] ? { _cvKeep: e.type } : {}) } }); if (e.n > c) L.push({ ...e, n: e.n - c }); } else L.push(e); }
    m.list = L; }
  // K315（kaito 11/15「名のある武将は全員馬に乗せる」・束F K324 で全戦へ）：列の将は馬に乗せる（units.js が武将を馬に。def.noHorse の戦と塀の内は徒）
  // 11/17 K363（kaito 天王寺・岡山「毛利勝永が2体出てきた」・全戦）：列の将は、同じ名の将が既に本物で生きていれば付けない（同じ名が二人並ばない）
  if (leaders && leaders.length) leaders = leaders.filter((nm) => !rt.army.units.some((u) => u.alive && !u.gone && u.name === nm));
  if (leaders && leaders.length) m.list = [...leaders.map((nm) => o.leadSoft ? { type: 'samurai', n: 1, o: { name: nm, _fjLeader: true, vatNameOk: true, horse: false, ...(o.look?.flag ? { flag: o.look.flag } : {}) } } : ({ type: 'busho', n: 1, o: { name: nm, _fjLeader: true, ...(rt.def.noHorse ? { horse: false } : {}) } })), ...m.list];
  // 12/05 クラウド k15持ち主（F19 の測り：天王寺・岡山の岡山口で、本人が近づいて立つ『細川忠興の備』14人（馬上の将つき）を一コマで作り 64〜84ms 止まった）：
  //   o.queue（関数）がある時だけ、将も兵も一コマ二人ずつ組み（units.js queueSpawn）、揃った時に下の後始末と o.queue(g) を呼ぶ。数・並び・強さは同じ。無い時は今まで通り
  const post = (g) => {
    // 11/20 見回り⑤すり抜け：布陣の列が塀・柵・櫓の箱にかかる所は、立てた直後に箱の外へ押し出す（根来・小谷・三木・岐阜・長島で塀の中に立つ兵）
    outOfSolids(rt, g);
    // 11/16 MacBook天王寺-厚み（K315「名のある武将は全員馬に」）：列の将は撃ち合いで馬を撃たれて徒になっていた（天王寺 330秒で秋田・浅野が徒）。将の馬だけ倒れにくく（討たれれば落ちる）
    if (leaders && leaders.length) for (const u of g.units || []) if (u.type === 'busho' && leaders.includes(u.name)) { u.horseMax = 1400; u.horseHp = 1400; u._fjLeader = true; }
  };
  const qf = typeof o.queue === 'function' ? o.queue : null;
  const mo = qf ? { ...m.o, queue: (g) => { post(g); qf(g); } } : m.o;
  const g = o.team === 1 ? enemyGroup(rt, mo, m.list) : allyGroup(rt, mo, m.list);
  if (g) { g.stay = true; g.order = 'hold'; g._far = true; if (qf) g._qN = m.list.reduce((a, e) => a + (e.n || 0), 0); }
  if (g && !qf) post(g);
  return g;
}

// 11/13 K285（kaito「近づいたら空っぽ」）：歩いて近づく間ずっと、本人の前（向きの 60°内）60m に本物が 40 人以上いる形にする。
//   足りなければ、前 45m に本物の備を一組ずつ置く（敵の側へ向かうなら敵・味方の側なら味方）。置いた備は持ち場で待ち、本人が近づけば斬り合う。
//   本物の上限（cap）に達していたら、本人から 100m 以上先の名無しの兵を外して場所を空ける。
// F21（12/11・重さ k06「備の一度の湧き」）：戦が新手を数コマに分けて組む時（bhelp の o.queue）、塀・柵の箱からの押し出しは揃った後にもう一度要る。
//   揃った時に戦の側が g._afterFull() を呼ぶ（b_k06_sekigahara.js）。一度に組む戦は今まで通り（呼ばれない）
function solidsLater(rt, g) { if (g && rt.army?.pendingSpawn > 0) g._afterFull = () => { g._afterFull = null; outOfSolids(rt, g); }; return g; }
export function frontFill(rt, o) {
  const F = rt.flags, me = rt.player?.u;
  if (!me?.alive || rt.over || F.k652m === 'on' || !o.active(rt)) return;   // K652②：同じ
  if (typeof window !== 'undefined' && window.__apx && window.__apx.noreserve) return;
  const S = F._ff || (F._ff = { t: 0, n: 0, groups: [] });
  if (S.t > rt.t) return;
  S.t = rt.t + 3;
  const cap = o.cap ?? realCapOf(rt.def), want = o.want ?? 40;
  const yaw = rt.player.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
  let n = 0, front = 0, foeF = 0, nearest = null, nd = 1e9;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone) continue; n++;
    if (u.isPlayer) continue;
    const dx = u.pos.x - me.pos.x, dz = u.pos.z - me.pos.z, d = Math.hypot(dx, dz);
    if (d < 84 && (dx * fx + dz * fz) > 0.5 * d) { front++; if (u.team !== me.team) foeF++; }
    if (u.team !== me.team && !u.fleeing && d < nd) { nd = d; nearest = u; }
  }
  // def.frontFillFoe：前を敵の本物だけで数える（味方で前が埋まる戦。稲葉山の町を焼く段 11/15 K338）
  //   11/18 クラウド k365-cloud-13：段ごとに決める戦のため、関数（rt を受ける）でもよい（野田福島の浅瀬の岸の段だけ）
  const foeOnly = typeof rt.def?.frontFillFoe === 'function' ? rt.def.frontFillFoe(rt) : rt.def?.frontFillFoe;
  // 12/04 クラウドし（G1「全戦を天王寺の濃さに」③ 共通の引き上げ）：前が埋まっていても、場の本物の総数が上限の九割（天王寺の物差し 233 の手前）を切った時は足す
  //   （長久手二の180秒 本物117・志賀 205・桶狭間 221＝段の片付けで減ったまま戻らなかった）。開戦60秒より後だけ・上限と組の数の上限は同じ。
  //   止める：def.thinFill === false（数で段が進む戦）・?g1fill=0（前後の比べ）
  const thin = (rt.t || 0) > 60 && rt.def?.thinFill !== false && n < cap * 0.9 && !(typeof location !== 'undefined' && /[?&]g1fill=0\b/.test(location.search));
  if (((foeOnly ? foeF : front) >= want && !thin) || S.n >= (o.limit ?? 30)) return;
  // 前が敵の側か（一番近い敵が前の向きにあれば敵）
  let enemySide = true;
  if (nearest) { const dx = nearest.pos.x - me.pos.x, dz = nearest.pos.z - me.pos.z, l = Math.hypot(dx, dz) || 1; enemySide = (dx * fx + dz * fz) / l > 0.3; }
  // u.keepReal：持ち場を守る本物（設楽原の柵の鉄砲など・K119）は外さない。外すと遠い口の柵が空になる
  // 11/15 iMac三十四（K210）：一組（敵28・味方24。携帯は半分）を足しても上限を越えない時だけ足す（上限の手前で足して 290→318 になっていた。設楽原）
  // 11/21 クラウド 天王寺・岡山の持ち主（K564）：戦の新手の一組が携帯でも14より大きい時は o.room で渡す（天王寺・岡山の毛利の新手は21人で上限を越えた）
  const room = o.room ?? (TOUCH ? 14 : 28);
  if (n + room > cap) {
    n -= pruneFar(rt, me, 30, (u) => !(((u.pos.x - me.pos.x) * fx + (u.pos.z - me.pos.z) * fz) > 0));
    if (n + room > cap) return;
  }
  const RO = rt.def?.reserveOk;
  // 戦の定義に置き場の決まりが無い時、敵の新手は「行き先の印より遠く」へは置かない（11/14 クラウドゆ：本人の向く先へ置かれ続けた新手を act bot が追い、
  //   印から離れて任務が止まった。小田原 石垣山へ162m までしか寄れず切り上げ・山中城 本丸の松田に66m・忍城 堰から150m。印の手前と周りの層はそのまま。本人が印に立つ守りの段でも前45〜60m に置けるよう印から65m までは許す）
  const MK = !RO && enemySide ? (() => { let best = null, bd = 1e9; for (const m of rt.markers || []) { const q = typeof m.pos === 'function' ? m.pos() : m.pos; if (!q || !Number.isFinite(q.x)) continue; const d = Math.hypot(q.x - me.pos.x, q.z - me.pos.z); if (d < bd) { bd = d; best = q; } } return best ? { q: best, d: bd } : null; })() : null;
  // 11/16 iMac：def.reserveBox（戦う者の範囲）は前を埋める備にも当てる（長久手：壁 x=158 の外 188 に置かれ、毎コマ引き戻され 179 回飛んだ）
  const FB = rt.def?.reserveBox;
  // 11/17 クラウドイ四（志賀 act bot：前を埋める新手が湖べり x=100〜116 に立ち、一息で 93 へ引き戻され飛んだ）：戦の reserveBound（置けない所・寄せ先）は前を埋める備にも当てる
  const RB = rt.def?.reserveBound;
  // 11/21 クラウド（持ち主 k02・K582）：戦場の端は戦の def でなく地の def（world.def.moveLim）に書く戦が多い。河田（moveLim 250・groundHalf 290）で前を埋める味方の新手が z −264 に置かれ、端 250 へ一息に引き戻された（act bot「戦場の外」「6m 飛んだ」各12回）
  const FL = rt.world?.def?.moveLim || rt.def?.moveLim;
  const okAt = (p) => !cutOff(rt, p) && (!RB || ((b) => b && b.x === p.x && b.z === p.z)(RB(p))) && clearOfSolids(rt, p) && (!rt.world.half || Math.max(Math.abs(p.x), Math.abs(p.z)) <= rt.world.half - 24) && (!FL || Math.max(Math.abs(p.x), Math.abs(p.z)) <= FL - 24) && (!FB || (Math.abs(p.x) <= FB.xw && p.z >= FB.zn && p.z <= FB.zs)) && rt.world.walkable?.(p.x, p.z) !== false && !rt.army.wallBetween(me.pos, -1, p) && (!RO || RO(rt, p, enemySide)) &&
    (!MK || Math.hypot(p.x - MK.q.x, p.z - MK.q.z) <= Math.max(65, MK.d + 10));
  // 11/20 見回り④湧き出し：本人の60m内で急に現れないよう、新手は 62m より先へ置く（置いた後は持ち場で待ち、本人が近づけば斬り合う）
  for (const k of [64, 70, 76, 62]) {
    const p = { x: me.pos.x + fx * k, z: me.pos.z + fz * k };
    if (!okAt(p)) continue;
    const mk = enemySide ? o.enemy : o.ally; if (!mk) return;
    if (enemySide && rt.army.realFree && rt.army.realFree(me.team === 0 ? 1 : 0) < room) return;   // 01/01 四十本目（味方の取り分）：敵の席が一組ぶん無い時は敵の新手を足さない（取り分の無い戦は前と同じ）
    if (enemySide && K1305R) { let f30 = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && u.team !== me.team && !u.isStruct && Math.abs(u.pos.x - me.pos.x) < 30 && Math.abs(u.pos.z - me.pos.z) < 30 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 30) f30++; if (f30 >= (TOUCH ? 20 : 28)) return; }   // K1305：近くに敵が多い間は前を埋める新手も足さない
    // 11/20 K470（spawn_sight.js）：見えている所なら画面の外（横・奥）に立てて持ち場 p へ歩かせる（急に現れない）。置けなければ次の見直しに
    const q = hiddenSpot(rt, p, okAt, enemySide); if (!q) return;
    const g = solidsLater(rt, outOfSolids(rt, mk(rt, q, Math.atan2(-fx, -fz))));
    if (g) { g.stay = true; g._rsv = true; S.n++; S.groups.push(g); if (q !== p) hold(g, p.x, p.z); return; }
  }
}

// 11/13 K074（kaito「構えの兵が敵の前で突っ立つ・15m 内は斬り合う」）：待つ備（_rsv）・置き場の備（_far）は、敵が 18m 内に来たら 待ちを解いて斬り合いへ（stay を解き、攻めの下知）。
//   測り＝天王寺で「敵まで15m内・速さ 0.3m/s 未満・斬り合いも狙いも無い」兵が 平均 23・最大 70 いた（待つ備・置き場の備が 狙いの範囲 2〜5m で立っていた）。
// 12/01 K738（6章の手3）：engageNear の巡りは for…of でなく番号で読む（入れ物を作らない・同じ順・同じ値）
// 12/01 K738 山崎（stall_kick 係 Mac）：十八 m の内かは Math.hypot でなく二乗で比べる（hypot の数の箱を作らない・同じ答え）
export function engageNear(rt) {
  const F = rt.flags; if (F._enT > rt.t) return; F._enT = rt.t + 1.5;
  const units = rt.army.units;
  for (let _a = rt.army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
    if (!(g._far || g._rsv || g.isReserve) || !g.stay || g.routed || !g.units) continue;
    // 11/18 cloud-06（墨俣 act bot 3回中2回倒れ）：筋書きが待たせる間（o.wait＝墨俣の運び）の待つ備は、十八 m に敵が来ても解かない。
    //   解くと二陣が寄せの口へ回り、柵の外の本人を運びの段で囲んで倒した（296秒・斎藤の二陣）
    if (g.isReserve && F._dr?.wait?.(rt) && F._dr.E.includes(g)) continue;
    // 12/11 クラウド dreamy-mendel（kaito_play_1211 の5「始まる前の敵」）：戦の筋書きが待たせている布陣の表の塊（def.fujinWakeHold）も、ここで十八 m 内の相手に解かれて
    //   「かかれ」になっていた（墨俣：運びの段の四十三秒に斎藤の北の後ろの備が砦の柵の守りへ寄せた・描かずの書き出し）。戦が def.fujinHoldStrict を立てた時だけ、待たせる間は解かない
    if (g._fjR && rt.def?.fujinHoldStrict && rt.def.fujinWakeHold?.(rt, g)) continue;
    const c = g.center(); if (!c) continue;
    let near = false;
    for (let _a = units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) { if (!u.alive || u.gone || u.team === g.team || u.fleeing || u.isCourier || u.civ) continue; const ex = u.pos.x - c.x, ez = u.pos.z - c.z; if (ex * ex + ez * ez < 324) { near = true; break; } }
    if (near) { g.stay = false; g.order = 'attack'; g.aggro = 18; g.seekRange = 26; g.dest = null; g.path = null; g._apCharge = false; }
  }
  // 11/17 K358（桶狭間 act bot：今川の本陣・井伊の備えの「守り」の兵が本人の三 m 内で八回、六秒何もしなかった）：
  //   本人の三・五 m 内で狙いも振りも無い敵は、二度続けて見つけたら（三秒）本人へ打ち掛かる（順番待ちは player_pressure が決める）
  const P = rt.player?.u;
  if (P?.alive && !P.noTarget && !rt.over) for (let _a = units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
    if (!u.alive || u.gone || u.team === P.team || u.isPlayer || u.civ || u.isStruct || u.fleeing || u.noTarget || u.perch || u.target || u.atk || u.woundOut || u.type === 'dummy' || u.type === 'porter' || (u.type === 'gun' || u.type === 'bow') && !u.sidearm
      || Math.abs(u.pos.x - P.pos.x) > 3.5 || Math.abs(u.pos.z - P.pos.z) > 3.5 || Math.abs(u.pos.y - P.pos.y) > 1.8) { u._besideN = 0; continue; }
    if ((u._besideN = (u._besideN || 0) + 1) >= 2) { u._besideN = 0; u.target = P; u.moveTo = null; u.aiT = 1.5; }
  }
  // 11/18 cloud-06（見回り：賤ヶ岳・金ヶ崎などで『自分のすぐそばの敵の鉄砲・弓が6秒以上なにもしない』）：脇差の無い射手は本人の三歩半内では撃てず立つだけ。
  //   二度続けて見つけたら（三秒）、本人から離れる向きへ六歩下がって構え直す（近くで撃たせない・敵の数と強さは変えない）
  if (P?.alive && !P.noTarget && !rt.over) for (let _a = units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
    if (!u.alive || u.gone || u.team === P.team || u.fleeing || u.noTarget || u.perch || u.atk || u.woundOut || !(u.type === 'gun' || u.type === 'bow') || u.sidearm
      || Math.abs(u.pos.x - P.pos.x) > 3.5 || Math.abs(u.pos.z - P.pos.z) > 3.5 || Math.abs(u.pos.y - P.pos.y) > 1.8) { u._shooterN = 0; continue; }
    if ((u._shooterN = (u._shooterN || 0) + 1) < 2) continue;
    u._shooterN = 0;
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
    u.target = null; u.moveTo = { x: u.pos.x + dx / d * 6, z: u.pos.z + dz / d * 6 }; u.aiT = 3;
  }
  // 11/16 iMac（戸次川・山崎・千石堀・長久手の act bot）：出た新手（stay を解いた待つ備）が、遠い的（本人・名のある将）へ向かう道で塀・林・柵に掛かり、
  //   八 m 内の敵を前に二十秒立った（山崎 393秒 14回 など）。八秒その場を動かない者は、的を外して目の前の敵と斬り合う。考えを間引いた遠くの兵は触らない
  const t = rt.t;
  // 11/18 K365（全戦の棒立ち・cloud-06）：出た新手（攻め）が遠景扱いのまま、六十 m 内の敵を前に持ち場で立ち続けた（賤ヶ岳 27件・野田福島 13件・三方ヶ原の「味方の新手」）。
  //   新手の組の中心が十二秒で一 m も動かず、六十 m 内に敵がいれば、持ち場を敵の四 m 手前へ移す（遠景の兵も持ち場ごと寄る）
  for (let _a = rt.army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
    if (!(g._rsv || g.isReserve) || g.stay || g.routed || !g.count || g.civ || g.order !== 'attack' || g.focus) { if (g) g._rsvSt = null; continue; }
    const c = g.center(); if (!c) continue;
    const st = g._rsvSt;
    if (!st || Math.hypot(c.x - st.x, c.z - st.z) > 1) { g._rsvSt = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - st.t < 12) continue;
    st.t = rt.t;
    const e = rt.army.nearestEnemy({ pos: c, team: g.team }, 60, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.civ);
    if (!e) continue;
    const dx = e.pos.x - c.x, dz = e.pos.z - c.z, d = Math.hypot(dx, dz) || 1;
    if (d < 8) continue;
    g.anchor = { x: e.pos.x - dx / d * 4, z: e.pos.z - dz / d * 4 }; g.dest = null; g.path = null;
  }
  // 11/18 K365（全戦の棒立ち・cloud-06）：新手に限らず、攻め・道行き・移る下知の組（朝倉の追手の path・味方の手の attack など）も同じ形で
  //   八 m 内の敵を前に二十秒立った（act bot の「行き先があるのに20秒動かない兵」の多く）。持ち場を守る組・本人の組・城の中の守りは除く
  const moving = (g) => (g.order === 'attack' || g.order === 'path' || g.order === 'move') && !g.isPlayerSquad && !g.interiorHold && !g.fixed && !g.honjin;
  for (let _a = rt.army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
    if (!((g._rsv || g.isReserve) || moving(g)) || g.stay || g.routed || !g.count || g.civ) continue;
    for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
      // 11/18 夜50-04（小谷 act bot：味方の兵が塀の向こうの的（20〜40m）を持ったまま、行き先へ歩けず二十秒立つ・(-45,-41)(-58,-86)(-62,-24)）：
      //   六m より遠い的を持つ者も見張り、八秒動かず的が塀の向こうなら、的を外して目の前の敵へ（いなければ考え直す）
      const farT = u.target && !u.target.isStruct && u.target.alive !== undefined && (!u.target.alive || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 6);
      if (!u.alive || u.gone || u.isPlayer || u.fleeing || u.target && !farT || u.atk || u.qualityAbstract || u.farSim || u.perch || (u.type === 'gun' || u.type === 'bow') && !u.sidearm) { u._rsvStill = null; continue; }
      const k = u._rsvStill;
      if (!k || Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 0.8) { u._rsvStill = { x: u.pos.x, z: u.pos.z, t }; continue; }
      if (t - k.t < 8) continue;
      k.t = t;
      if (farT && u.target.alive && !rt.army.wallBetween(u.pos, -1, u.target.pos)) continue;   // 塀の無い遠い的へは、歩みの遅れだけなので触らない
      const e = rt.army.nearestEnemy(u, 8, (o) => !o.fleeing && !o.noTarget && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 2 && !rt.army.wallBetween(u.pos, -1, o.pos));
      if (farT) u.target = null;
      // 11/19 クラウド kaito2（道明寺の照らし：薄田兼相と本人の一騎打ちの最中、薄田の隊の足軽がここで隊の的を外し「間合いが離れた」で切れた）：一騎打ちの隊の的は残す
      if (e) { if (!(rt.army.duel && rt.army.duel.foe.group === g)) g.focus = null; u.target = e; u.moveTo = null; u.aiT = 2; }
      else { u.moveTo = null; u.aiT = 0; }
    }
  }
  siegeUnstick(rt, t);
  if (!rt.def?.noStillUnstick) stillUnstick(rt, t);
}

// 11/18 クラウド29（司令塔の名指し・全戦共通）：行き先があるのに隊速0で立つ兵（金ヶ崎の明智の鉄砲足軽 path・山崎の鉄砲小組が本人2m で棒立ち・
//   根来の新手が塀の向こう69m の的へ attack のまま・長久手の三好の馬廻 move・井伊の騎馬の詰まり）。上の新手の直しは狙いを持つ兵・鉄砲を外すので、ここで拾う。
//   八秒ほとんど動かなければ：①二・五 m 内の敵に刃（鉄砲は撃つ）を向ける ②狙いが十二 m より遠く塀の向こうなら、塀の無い三十 m 内の敵へ替える
//   ③二度続けて動けなければ、行き先の方から左右へ振った歩ける所へ一度歩かせて道を引き直す。戦ごとに def.noStillUnstick で切れる
const STILL_ORD = new Set(['attack', 'path', 'move', 'assault', 'charge']);
function stillUnstick(rt, t) {
  const A = rt.army, W = rt.world;
  if (rt.flags._stlT > t) return; rt.flags._stlT = t + 1;
  for (const g of A.groups) {
    if (!g.count || g.routed || g.civ || g.stay || g.isPlayerSquad || g.isRunner || g.interiorHold || g.fixed || !STILL_ORD.has(g.order)) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.isPlayer || u.fleeing || u.atk || u.swing || u.perch || u.climb || u.naka || u.woundOut || u.isStruct || u.noTarget) { u._stl = null; continue; }
      const k = u._stl;
      if (!k || Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 0.8) { u._stl = { x: u.pos.x, z: u.pos.z, t, n: 0 }; continue; }
      if (t - k.t < 8) continue;
      k.t = t; k.n++;
      // 12/16 Kaito（全217戦の報告 2章「行き先があるのに20秒動かない兵」20戦の多くが『軽・塀あり』：考えを省いた兵の行き先・的が塀・柵の向こうで、歩けず立ち続けた）：
      //   考えを省いた兵（qualityAbstract・farSim）は、行き先・的が塀の向こうなら外して持ち場の内で待たせる（歩ける本物の兵は下の手で道を引き直す）
      if (u.qualityAbstract || u.farSim) {
        const mt0 = u.moveTo || u._farWant;
        if (u.target && !u.target.isStruct && A.wallBetween(u.pos, u.team, u.target.pos)) { u.target = null; u.aiT = 2; }
        if (mt0 && Math.hypot(mt0.x - u.pos.x, mt0.z - u.pos.z) > 1.6 && A.wallBetween(u.pos, -1, mt0)) { u.moveTo = null; if (u._farWant) u._farWant = { x: u.pos.x, z: u.pos.z }; }
        continue;
      }
      const ok = (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.civ && Math.abs(o.pos.y - u.pos.y) < 2;
      const e = A.nearestEnemy(u, 2.5, (o) => ok(o) && !A.wallBetween(u.pos, u.team, o.pos));
      if (e) { u.target = e; u.moveTo = null; u.aiT = 2; continue; }
      const tg = u.target?.alive ? u.target : g.focus?.alive ? g.focus : null;
      if (tg && !tg.isStruct && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) > 12 && (k.n > 1 || A.wallBetween(u.pos, u.team, tg.pos))) {
        const n = A.nearestEnemy(u, 30, (o) => o !== tg && ok(o) && !A.wallBetween(u.pos, u.team, o.pos));
        if (n) { u.target = n; const dx = n.pos.x - u.pos.x, dz = n.pos.z - u.pos.z, dl = Math.hypot(dx, dz) || 1; u.moveTo = { x: n.pos.x - dx / dl * 1.4, z: n.pos.z - dz / dl * 1.4 }; u.aiT = 2; continue; }
      }
      // 11/18 クラウド29（止まりの型を数えた：筋書き50・着いて待つ20・持ち場8・歩けず1）：攻めの下知のまま持ち場に着いて、二十五 m 内の敵を前に待つ兵は、その敵へ寄って斬り合う
      if (!u.target && PUSH.has(g.order) && !(u.type === 'gun' || u.type === 'bow') && (!u.moveTo || Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) < 2.5)) {
        const n = A.nearestEnemy(u, 25, (o) => ok(o) && !A.wallBetween(u.pos, u.team, o.pos));
        if (n) { u.target = n; const dx = n.pos.x - u.pos.x, dz = n.pos.z - u.pos.z, dl = Math.hypot(dx, dz) || 1, sd = (u.id % 2 ? 1 : -1) * 1.2; u.moveTo = { x: n.pos.x - dx / dl * 1.4 - dz / dl * sd, z: n.pos.z - dz / dl * 1.4 + dx / dl * sd }; u.aiT = 2; continue; }
      }
      const mt = u.moveTo;
      if (k.n < 2 || !mt || Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 2) continue;
      const base = Math.atan2(mt.x - u.pos.x, mt.z - u.pos.z), sd = u.id % 2 ? 1 : -1;
      for (const da of [1.1, -1.1, 1.8, -1.8]) {
        const a = base + da * sd, r = u.mounted ? 7 : 5, px = u.pos.x + Math.sin(a) * r, pz = u.pos.z + Math.cos(a) * r;
        if (W?.walkable?.(px, pz) === false || A.wallBetween(u.pos, -1, { x: px, y: u.pos.y, z: pz })) continue;
        if (Math.abs((W?.heightAt?.(px, pz) ?? u.pos.y) - u.pos.y) > 2.5) continue;
        u.moveTo = { x: px, z: pz }; u.aiT = 2.5; k.n = 0; break;
      }
    }
  }
}

// 11/17 クラウド kaito2（K150 城攻め全般の詰まり）：城攻めの戦で、攻めの下知（attack・assault・charge）の槍・刀の兵が、
//   塀・柵・門の前で八秒動かず狙いも無い時：①塀の向こうでない八 m 内の敵と斬り合う ②目の前の敵が塀・柵・門の向こうなら、その柵・門（打ち破れる物）を打つ
//   ③どちらも無ければ考え直させる。act bot の「敵を前に20秒止まった」（三木の大村坂で羽柴の槍組が柵ぎわ 4〜6m の敵を前に立ち尽くした）を減らす。
//   石垣（壊せない物）は打たない。考えを間引いた遠くの兵・持ち場（hold・yari）の守り手・本人の組・梯子と櫓の上の者は触らない
// 11/17：前は SIEGE_EXTRA で鳥取・伊賀・箕作・大河内・野田福島・金ヶ崎・越前一向・木ノ芽も入れていたが、箕作の act bot が物見の段から
//   止まり 1080秒で時間切れになった（直し無しなら 267秒で達成・cloud-23 の見つけ）。確かめた城攻め（SIEGE_RESERVE と siegePath の戦）だけにする
const PUSH = new Set(['attack', 'assault', 'charge']);
// 11/17 ニ三（比叡山 act bot 491秒 新手11人が (-50,-72) に10組重なる）：十m 以上遠い敵を狙うだけの新手の attack も、斬り合いでなければ散らす
// 討たれた・倒れた相手を持ったままの兵（考えを止めた絵の兵など）を『斬り合い中』と数えない（11/18 夜50-04）
const liveFoe = (t) => !!t && t.alive !== false && !t.gone && !t.downed;
// 道行き・移る・退く組は、十m 内に生きた相手を持つ者がいる時だけ『斬り合い中』（小谷 act bot 658秒 cut：羽柴の後詰19人が path のまま重なり、
//   遠い相手を時々持つ一人のせいで四秒の待ちが毎回消え、三十九秒散らせなかった）
const nearFoe = (u, r) => liveFoe(u.target) && Math.hypot((u.target.pos?.x ?? 1e9) - u.pos.x, (u.target.pos?.z ?? 1e9) - u.pos.z) < r;
// 12/11 クラウド（act bot --mobile 今福 46・66秒 (177〜192,-43)・高遠 471秒 (202,-90)：『遠くの備』五人が move のまま一点に重なり「散らし 無」）：
//   考えを省いた軽い兵（qualityAbstract）だけの組は move の行き先へ歩けず、出た所に重なったまま立つ。stackMove の印の無い戦でも、
//   軽い兵だけの move の組は hold と同じに渦へ散らす（斬り合う組・歩ける本物の兵の組は触らない）
const moveLight = (g) => { let n = 0; for (const u of g.units) { if (!u.alive || u.gone) continue; if (!u.qualityAbstract) return false; n++; } return n >= 5; };
// 12/16 Kaito（全217戦の報告 2章「隊が一点に重なって動かない」42戦：墨俣・箕作・小谷・志賀などの move・path の組で「散らし 無」）：
//   move・path の組は戦ごとの印（stackMove・stackPath・二十人より多い）がある時だけ散らしていた。印の無い戦でも、斬り合っておらず、
//   組の真ん中が四秒 1.5m も動かない move・path の組は、hold と同じ渦へ散らす（歩いている列は真ん中が動くので触らない）
function stillMove(g, t) {
  if ((g.order !== 'move' && g.order !== 'path') || g.isPlayerSquad || g.routed || !g.count) { g._smv = null; return false; }
  const c = g.center(g._smvC || (g._smvC = {})); if (!c || !Number.isFinite(c.x)) return false;
  const m = g._smv;
  if (!m || Math.hypot(c.x - m.x, c.z - m.z) > 1.5) { g._smv = { x: c.x, z: c.z, t }; return false; }
  if (t - m.t < 4) return false;
  for (const u of g.units) if (u.alive && (u.atk || nearFoe(u, 10))) return false;
  return true;
}
const TKU = !/[?&]k1230tku=0(&|$)/.test(globalThis.location?.search || '');
function holdUnstack(rt, t) {
  const A = rt.army;
  // 11/19 夜50-04：狙い無しで重なる attack の組の散らし（stackAllAttack）を既定にする（24戦が一つずつ印を足していた。今日も八王子・越前・本能寺・朝倉の新手が attack のまま一点に重なる★★）。外す戦は def.stackAllAttack = false
  const allAtk = rt.def?.stackAllAttack !== false;
  // 12/05 クラウド今福の持ち主：六十m 内の考えを省いた兵は一回2.5mずつしか置かない（下の cap0）。歩けないので、残りは次の呼び（一・五秒ごと）で2.5mずつ渦の席へ寄せる
  if (rt._ugL?.length) rt._ugL = rt._ugL.filter((e) => {
    const u = e.u; if (!u.alive || u.gone || u.atk || u.perch || u.climb || !u.qualityAbstract || t > e.t) return false;
    const dx = e.x - u.pos.x, dz = e.z - u.pos.z, d = Math.hypot(dx, dz); if (d < 0.05) return false;
    const k = Math.min(1, 2.5 / d), nx = u.pos.x + dx * k, nz = u.pos.z + dz * k;
    if (A.solids?.length && A.solidBlocked && (A.solidBlocked(u, nx, nz) || A.solidCrossed?.(u, u.pos.x, u.pos.z, nx, nz))) return false;
    u.pos.x = nx; u.pos.z = nz; limU(rt, u); u._ugT = t; return k < 1;
  });
  // 11/18 クラウドな（小谷 act bot 562秒 cut (-8,-115) 新手12人が attack のまま重なる）：斬り合う者が一人もいない新手の attack も同じに散らす
  // 11/18 夜50-04（小谷 act bot 552秒 cut (-1,22) 味方の新手10人・絵の兵8 が attack のまま重なり『散らし 無』）：考えを止めた絵の兵は討たれた相手を u.target に持ったままで、
  //   それが四m 内に倒れていると『斬り合い中』と数えて散らさなかった。生きて立つ相手だけを数える
  // 11/18 クラウド29：「待て」（hold）の組が十秒、兵の半分より多く 0.5m 内に重なったまま（有岡 act bot 191秒 味方の新手12人 (-412,-81) 45組・岩村・伏見・一宮も）なら、
  //   その場で一人ずつ渦の形（1.3m 間）に散らす。斬り合い中・考えを間引いた遠くの兵・本人の組は触らない
  // 11/19 夜50-04：退く組（retreat）の重なりは、山崎の stackRetreat の戦だけでなく既定で散らす（act bot で小田原・墨俣・千石堀・忍城の『城から出た新手』などが retreat・行き先無のまま一点に重なった）。斬り合う組は従来どおり触らない
  for (const g of A.groups) {
    if (// 11/17 クラウドい（山中城 act bot 96秒 山内一豊の隊40人が path のまま (11,199) に46組重なる）：狙い・斬り合いの無い path の大きな組（20人〜）も同じに散らす
    !(stillMove(g, t) || g.order === 'hold' || ((g._rsv || g.isReserve || allAtk) && g.order === 'attack' && !g.units.some((u) => u.alive && ((u.atk && !(allAtk && (u.atk.ranged || u.atk.bow))) || (u.target && u.target.alive !== false && !u.target.gone && !u.target.downed && Math.hypot((u.target.pos?.x ?? 1e9) - u.pos.x, (u.target.pos?.z ?? 1e9) - u.pos.z) < (allAtk ? 4 : 10))))) || (g.order === 'path' && (g.count >= 20 || (rt.def?.stackPath && g.count >= 5)) && !g.units.some((u) => u.alive && (u.atk || nearFoe(u, 10)))) || ((rt.def?.stackMove || moveLight(g)) && g.order === 'move' && !g.units.some((u) => u.alive && (u.atk || nearFoe(u, 10)))) || (rt.def?.stackRetreat !== false && g.order === 'retreat' && !g.units.some((u) => u.alive && (u.atk || nearFoe(u, 10))))) || g.isPlayerSquad || g.routed || !g.count || g.civ || g.count < 5) { g._sgHd = null; continue; }
    // 数えるのは bot_stack.js と同じ兵（狙いを持って立つ兵も数える）。散らすのは振りの最中・遠くの兵・塀の上・登りの途中でない者だけ
    const al = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && (!u.mounted || (g.order === 'retreat' && rt.def?.stackRetreat)) && !u.fleeing && !u.downed && !u.woundOut);
    let close = 0;
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25 && Math.abs(al[i].pos.y - al[j].pos.y) < 1.5) close++; }
    if (al.length < 5 || close <= al.length * 0.5) { g._sgHd = null; continue; }
    if (!g._sgHd) { g._sgHd = t; continue; }
    if (t - g._sgHd < 4) continue;   // 11/17 クラウドお：待ちを六秒から四秒へ（比叡山・箕作・有岡の act bot で新手が六秒重なって見えた）
    g._sgHd = null; const sgPrev = g._sgAt; g._sgAt = t;
    let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
    // 11/17 ネ三（小谷 act bot 241秒・中学生の bot：味方の新手11人が歩けない所 (-20,-108) に重なって立った）：渦の中心が歩けない地面なら、近くの歩ける所（高さ差3m内）へ寄せる
    if (rt.world?.walkable?.(cx, cz) === false) {
      let done = false;
      for (let rr = 2; rr <= 14 && !done; rr += 2) for (let k = 0; k < 12 && !done; k++) {
        const qx = cx + Math.cos(k * 0.5236) * rr, qz = cz + Math.sin(k * 0.5236) * rr;
        if (rt.world.walkable(qx, qz) !== false && Math.abs((rt.world.heightAt?.(qx, qz) ?? 0) - (rt.world.heightAt?.(cx, cz) ?? 0)) < 3 && !A.wallBetween?.({ x: cx, y: al[0].pos.y, z: cz }, al[0].team, { x: qx, z: qz })) { cx = qx; cz = qz; done = true; }
      }
    }
    // 11/18 ユ三（稲生 act bot 221・251秒 林秀貞の備14人が見えない壁 z=-146 の際で散らしても壁に押されて一列に戻る）：def.unstackBox のある戦は、渦の中心を壁から六m 内へ寄せる
    const ub = rt.def?.unstackBox;
    if (ub) { cx = Math.max(ub.x0 + 6, Math.min(ub.x1 - 6, cx)); cz = Math.max(ub.z0 + 6, Math.min(ub.z1 - 6, cz)); }
    // 11/18 クラウド29（小谷 act bot 728秒：信長の旗本12人が hold のまま、33m 先の塞がれた持ち場へ押し続けて重なり直した）：四十五秒内に二度目の重なりなら、持ち場を四十五m 内まで今の所へ移す
    const holdFar = sgPrev != null && t - sgPrev < 45 ? (g._sgTwice ? 130 : 45) : 20;   // 11/19 ヌ三（本能寺 act bot 311秒 光秀の備15人が (-96,118) に再び重なる・持ち場 (-195,140) まで100m）：三度目の重なりは持ち場を百三十m 内まで今の所へ移す
    if (sgPrev != null && t - sgPrev < 45) g._sgTwice = true;
    // 12/30 クラウドせ（高遠 b2 の構えの行き来・docs/specs/takato_tku_1230.md）：高遠の見張り（takato/mihari.js）が安全な所へ要を移した後の二十秒（g._tkAnchorT）は、
    //   ここで構えを重なりの真ん中へ戻さない（二つが交互に構えを動かし軽い兵が動く持ち場を追って寄り合う輪を切る）。兵は下の渦で散らす。?k1230tku=0 で前
    const tkKeep = TKU && g._tkSafeA && t < (g._tkAnchorT || 0);
    if (!tkKeep && g.order === 'hold' && g.anchor && Math.hypot(g.anchor.x - cx, g.anchor.z - cz) < holdFar) { g.anchor.x = cx; g.anchor.z = cz; }   // 待ちの持ち場の印が重なった一点のままだと、散らしても兵が戻る
    // 11/19 夜50-04（墨俣 act bot 236秒 brief：斎藤の二陣10人が持ち場 (56,-30) から六十m 離れた川の中洲の縁 (70,-92) に重なり、散らしても絵の兵が水際へ押し戻された）：
    //   四十五秒内に重なり直した hold の組で、持ち場が遠く、兵が皆絵の兵か考えを間引いた兵で本人から六十m より遠い時は、持ち場のまわりの歩ける所へ一度だけ並べ直す（兵の数は変えない・見えない遠さ）
    const me0 = rt.player?.u?.pos;
    if (g.order === 'hold' && g.anchor && sgPrev != null && t - sgPrev < 45 && !g._sgWarp && me0 && Math.hypot(g.anchor.x - cx, g.anchor.z - cz) >= holdFar
      && Math.hypot(g.anchor.x - me0.x, g.anchor.z - me0.z) > 60 && rt.world?.walkable?.(g.anchor.x, g.anchor.z) !== false
      && al.every((u) => (u.qualityAbstract || u.farSim) && !u.atk && !u.perch && !u.climb && Math.hypot(u.pos.x - me0.x, u.pos.z - me0.z) > 60)) {
      g._sgWarp = true;
      const ah = rt.world.heightAt?.(g.anchor.x, g.anchor.z) ?? 0;
      let k = 0;
      for (const u of al) {
        for (; k < al.length * 4; k++) {
          const r = 1.3 * Math.sqrt(k + 0.5), a = k * 2.4, x = g.anchor.x + Math.cos(a) * r, z = g.anchor.z + Math.sin(a) * r;
          if (rt.world.walkable?.(x, z) === false || Math.abs((rt.world.heightAt?.(x, z) ?? ah) - ah) > 2) continue;
          u.pos.x = x; u.pos.z = z; limU(rt, u); u.pos.y = rt.world.heightAt?.(u.pos.x, u.pos.z) ?? u.pos.y; u.moveTo = null; u._farWant = null; u.warpedOnce = true; k++;
          break;
        }
      }
      continue;
    }
    al.forEach((u, i) => {
      // 12/05 15時半 クラウド八王子の持ち主（_t11_jump_probe：曳橋の南の袂 255秒 前田の三陣の足軽が上の2.5m の寄せと渦の置き直し5m を同じ呼びで二度受け、一コマに六〜八m 飛んだ）：同じ呼びで寄せた兵は置き直さない
      if (u.atk || u.perch || u.climb || u._ugT === t) return;
      const r = 1.3 * Math.sqrt(i + 0.5), a = i * 2.4;
      let p = { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r };
      if (A.wallBetween?.({ x: cx, y: u.pos.y, z: cz }, u.team, p) || rt.world?.walkable?.(p.x, p.z) === false) p = { x: cx + Math.cos(a) * 0.8, z: cz + Math.sin(a) * 0.8 };
      // 11/17 ネ三（小谷 act bot：cut の段 (7,-114) で味方の新手13人が37組重なり）：遠くで考えを間引かれた兵は moveTo が効かず重なったままだった。
      //   本人から三十m 超の遠い兵は、同じ渦の形へ直に置く（見えない遠さなので跳ねて見えない）。近い兵は従来どおり歩かせる
      const me = rt.player?.u?.pos;
      const again = (sgPrev != null && t - sgPrev < 45) || !!g.fixed;   // 散らしても四十五秒内にまた重なった組は、近い兵も直に置く（11/17 ネ三：中学生の bot で climb (-32,-124) の新手12人が散らしても戻った）   // 11/18 ナ五：fixed の組（刀根坂の柴田勝家の手 406秒 28人46組）は持ち場へ引き戻されるので初めから直に置く
      if (((u.farSim || u.qualityAbstract) && me && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 30 || again || u.qualityAbstract) && rt.world?.walkable?.(p.x, p.z) !== false && Math.abs((rt.world.heightAt?.(p.x, p.z) ?? u.pos.y) - u.pos.y) < ((u.farSim || u.qualityAbstract) && !u.perch && !u.climb ? 3 : 1.2)) {   // 11/17 ネ三（小谷 act bot 391秒 cut (-48,-99) 軽い兵12人が散らしても戻る）：軽い兵は _farWant で歩くので直に置くしかない。坂の段差も三m まで許す
        // 11/17 ミ三（刀根坂 act bot 162秒 新手が9m一息に飛ぶ25回）：近くで直に置く兵は一回5mまで（見える所で跳ねない）。残りは歩かせる
        // 11/18 クラウドさ（伏見 act bot 230秒 本人から三十m 超の新手が9m一息に飛ぶ9回）：遠い兵も一回5mまで（三十m は携帯でも見える。散らしは六秒ごとに続くので数回で渦に揃う）
        // 11/18 K365 cloud-33（千石堀 act bot：秀吉の本陣の足軽が本人の近くで6〜10m 飛んだ）：本人から三十m 内の兵は一回2.5mまで
        const dd = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
        // 11/18 K168 クラウド kaito2（岐阜 600秒 471秒：見えない新手の侍が御殿の箱 (7,1) の縁から 0.54m 内に置かれた）：直に置く先が建物・塀の当たりの内か、そこまでの線が壁を越える時は置かずに歩かせる
        // 12/05 08:10 UTC クラウド今福の持ち主（跳びの跡取り・act bot 描かず：81秒 砦の守兵（fixed の組）十六人が本人から四十m で一コマに四〜五m 跳ぶ。六m 未満で監査に掛からない）：
        //   歩く本物の兵（farSim でない）は本人から六十m 内なら一回2.5mまで（五m は携帯の横でも跳ねて見えた）。遠く・間引かれた兵は今までどおり5m
        const capFar = (q) => { const dm = me ? Math.hypot(q.x - me.x, q.z - me.z) : 0; return dm > 60 || (u.farSim && dm > 30) ? 5 : 2.5; };
        const cap0 = capFar(u.pos) < 5 ? 2.5 : u.qualityAbstract ? (g.fixed ? 4 : 5) : 5;   // 考えを省いた兵（qualityAbstract・携帯の段2）も姿は見えるので、六十m 内は同じ2.5m（直す前 act bot 2本で守兵十三人が三十一m で四〜五m 跳んだ）
        const bad = (q) => { const dq = Math.hypot(q.x - u.pos.x, q.z - u.pos.z), k0 = dq > cap0 ? cap0 / dq : 1, nx = u.pos.x + (q.x - u.pos.x) * k0, nz = u.pos.z + (q.z - u.pos.z) * k0; return A.solids?.length && A.solidBlocked && (A.solidBlocked(u, nx, nz) || A.solidCrossed?.(u, u.pos.x, u.pos.z, nx, nz)) || (k0 < 1 ? A.wallBetween?.(u.pos, -1, { x: nx, z: nz }) : A.wallBetween?.({ x: cx, y: u.pos.y, z: cz }, u.team, q) || A.wallBetween?.(u.pos, -1, { x: nx, z: nz })) || rt.world?.walkable?.(nx, nz) === false; };
        // 12/05 クラウドか K168（真田丸 clip_probe 600秒で柵の横切り29件：惣構の備 1 一・二が自軍の柵の線の上に重なり、渦の芯からの見方〔味方の柵は2.5m 内なら通す〕で
        //   柵の向こうへ2〜3m 直に置かれた）：今の足から置く先までも、敵味方を問わず柵・塀を越えないかを見る   // 塀の見方は元の渦と同じ（芯から置く先へ）。途中で止まる時だけ今の足から
        if (bad(p)) {   // 渦の形の他の向き（同じ半径）を六つ試す。どれも塞がる時は置かない（比叡山 act bot 397秒：絵の兵の新手5人が箱の脇で重なったまま）
          let q = null; for (let k = 1; k < 7 && !q; k++) { const c = { x: cx + Math.cos(a + k * 0.9) * r, z: cz + Math.sin(a + k * 0.9) * r }; if (!bad(c)) q = c; }
          if (!q) { if (!u.farSim && !u.qualityAbstract) { u.moveTo = p; u.aiT = 3; } return; }
          p = q;
        }
        { const dq = Math.hypot(p.x - u.pos.x, p.z - u.pos.z), k0 = dq > cap0 ? cap0 / dq : 1; u._cpx = u.pos.x + (p.x - u.pos.x) * k0; u._cpz = u.pos.z + (p.z - u.pos.z) * k0; }
        const dd2 = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
        const cap = cap0;   // 11/18 クラウドう（稲生 act bot 246秒 林秀貞の備の絵の兵 qualityAbstract12 が散らし1秒後も重なる）：本物でない絵の兵は跳ねても見えないので一回6mまで   // 11/18 ナ五：fixed の組（刀根坂の柴田の手）は歩く分と合わさって6m超に跳ねた。fixed は四mまで
        // 12/16 Kaito（全217戦の報告「隊が一点に重なって動かない」の残り：箕作・野田福島・墨俣の攻めの組の考えを省いた兵が、散らして数秒で塀・崖に塞がれた同じ行き先の角へ戻った）：
        //   四十五秒内に重なり直した組の考えを省いた兵は、散らした所を持ち場として留める（units.js の _farPin。下知・合図・行き先が変われば外れる）
        if (again && (u.qualityAbstract || u.farSim) && u._farWant) u._farPin = { x: p.x, z: p.z, o: g.order, s: g.signalSerial, qx: u._farWant.x, qz: u._farWant.z, sc: true };
        if (dd2 <= cap) { u.pos.x = p.x; u.pos.z = p.z; limU(rt, u); if (u.qualityAbstract || u.farSim) { const hh = rt.world.heightAt?.(p.x, p.z); if (hh != null && Math.abs(hh - u.pos.y) > 0.5) u.pos.y = hh; } return; }
        const kc = cap / dd2; u.pos.x += (p.x - u.pos.x) * kc; u.pos.z += (p.z - u.pos.z) * kc; limU(rt, u); u.moveTo = p; u.aiT = 3; if (u.qualityAbstract && cap === 2.5) (rt._ugL || (rt._ugL = [])).push({ u, x: p.x, z: p.z, t: t + 8 }); return;
      }
      if (u.farSim || u.qualityAbstract) return;
      u.moveTo = p; u.aiT = 3;
    });
  }
}
// 11/19 クラウド kaito2（有岡 中学生 bot 471秒：勝負が付いた後の官兵衛を迎える場面で、味方の新手12人が hold のまま一点に重なった）：
//   決着の後（over）は戦の更新も共通の散らしも止まる。終幕の間も、hold・attack の重なりの散らしだけは二秒ごとに続ける
export function unstackAfterOver(rt) {
  const F = rt.flags; if (F._uaoT > rt.t) return; F._uaoT = rt.t + 2;
  // 12/26 05:35 UTC クラウド 有岡の持ち主（act bot --mobile 0515 の794秒 ★★：締めの四秒後、『荒木の城兵 侍町の北寄り 一』十二人が号令 move・行き先無のまま
  //   (-330,-126) に十四組重なった。move の散らしは十m 内に敵（本人）が居ると触らず、終幕では斬り合いも起きない）：終幕の間、行き先の無い move の組は
  //   その場の持ち場（hold・要は今の真ん中）にして、下の hold の散らしに乗せる（数・向きは同じ・兵は消さない）。?k1226mo=0 で前
  if (K1226MO) for (const g of rt.army.groups) {
    if (!g || g.order !== 'move' || g.dest || g.isPlayerSquad || g.routed || !g.count) continue;
    const c = g.center?.(g._smvC || (g._smvC = {})); if (!c || !Number.isFinite(c.x)) continue;
    g.anchor = { x: c.x, z: c.z }; g.order = 'hold'; g.path = null; g.onArrive = null;
  }
  if (rt.def?.holdUnstack !== false && !rt.def?.noSiegeUnstick) holdUnstack(rt, rt.t);
}
function siegeUnstick(rt, t) {
  const id = rt.def && (rt.def.key || rt.def.id), A = rt.army;
  if (typeof location !== 'undefined' && /[?&]nounstick\b/.test(location.search)) return;   // 前後の比べ専用
  // 11/18 クラウド29（cloud-08：越前・志賀でも hold の重なり）：hold の散らしは野戦（FIELD_RESERVE）にも掛ける
  // 11/17 クラウド（天王寺・岡山の持ち主）：深い備を持たない戦も、def.holdUnstack で hold の散らしだけを使える（天王寺・岡山 511秒 将軍の旗本7人が (26,118) に重なる・連絡帳 11/19 12:30）
  // 11/19 夜50-04：hold・attack・退く組の重なりの散らしは全戦の既定に（決まった戦の組か def.holdUnstack の戦だけだった）。外す戦は def.holdUnstack = false
  if (rt.def?.holdUnstack !== false && !rt.def?.noSiegeUnstick) holdUnstack(rt, t);
  if (!(SIEGE_RESERVE.has(id) || rt.def?.siegePath) || rt.def?.noSiegeUnstick || !A.wallAt) return;
  // 「行け」（move）の下知のまま十五秒ほとんど動かない組（行き先が塀・崖の向こうで着けない）は、着いた事にして今の所で構え直す（隊の並びに開く）。
  //   佐和山の act bot 456秒：味方の新手11人が move のまま (-8,-93) の一点に重なって止まった（siege_path の使番・ally_goal の寄せの行き先が届かない所）
  for (const g of A.groups) {
    // 戦の筋書きが着いた時の続き（onArrive）を持つ組は触らない（箕作 11/17：物見の段の組を構え直させ、筋書きの続きを消して段が302秒止まった）
    if (g.order !== 'move' || g.onArrive || g.isPlayerSquad || g.isRunner || g.routed || !g.count || g.civ || g.team !== rt.player?.u?.team) { g._sgMv = null; continue; }
    const c = g.center(g._sgProbe || (g._sgProbe = {})), m = g._sgMv;
    if (!m || Math.hypot(c.x - m.x, c.z - m.z) > 1.5 || m.d !== g.dest) { g._sgMv = { x: c.x, z: c.z, t, d: g.dest }; continue; }
    if (t - m.t < 15) continue;
    // 筋書きの行軍（門の開くのを待つ列など）は触らない：兵の半分より多い組が 0.5m 内に重なっている時だけ（bot_stack.js と同じ物差し）
    const al = g.units.filter((u) => u.alive && !u.gone && !u.mounted && !u.fleeing);
    let close = 0;
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
    if (al.length < 5 || close <= al.length * 0.5) { m.t = t; continue; }
    g._sgMv = null;
    const foe = A.nearestEnemy(g.units.find((u) => u.alive) || rt.player.u, 30, (o) => !o.fleeing && !o.isStruct && !o.civ && !o.noTarget);
    g.dest = null;
    if (foe) { g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 30); }
    else { g.order = 'hold'; if (g.anchor) { g.anchor.x = c.x; g.anchor.z = c.z; } else g.anchor = { x: c.x, z: c.z }; }
    for (const u of g.units) if (u.alive && !u.fleeing) { u.moveTo = null; u.aiT = Math.min(u.aiT ?? 0, 0.3); }
  }
  for (const g of A.groups) {
    if (g._rsv || g.isReserve || g.stay || g.routed || !g.count || g.civ || g.isPlayerSquad || g.interiorHold || !PUSH.has(g.order)) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.isPlayer || u.name || u.fleeing || u.target || u.atk || u.qualityAbstract || u.farSim || u.perch || u.climb || u.naka || u.mounted || u.woundOut
        || (u.type === 'gun' || u.type === 'bow') && !u.sidearm) { u._sgStill = null; continue; }
      const k = u._sgStill;
      if (!k || Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 0.8) { u._sgStill = { x: u.pos.x, z: u.pos.z, t }; continue; }
      if (t - k.t < 8) continue;
      k.t = t;
      const e = A.nearestEnemy(u, 8, (o) => !o.fleeing && !o.noTarget && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 2 && !A.wallBetween(u.pos, u.team, o.pos));
      // 狙いを付けても、同じ敵に寄る数の決まり（crowdOk）で次の考えで外れて立ち続けた（三木の槍組・6m 先の敵）。目の前の敵の脇まで歩かせてから狙う
      if (e) { u.target = e; const dx = e.pos.x - u.pos.x, dz = e.pos.z - u.pos.z, dl = Math.hypot(dx, dz) || 1, sd = (u.id % 2 ? 1 : -1) * 1.2; u.moveTo = { x: e.pos.x - dx / dl * 1.4 - dz / dl * sd, z: e.pos.z - dz / dl * 1.4 + dx / dl * sd }; u.aiT = 2; continue; }
      const w = A.nearestEnemy(u, 12, (o) => !o.fleeing && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3);
      const ws = w && A.wallAt(u.pos, u.team, w.pos);
      if (ws && ws.alive && !ws.opened && !ws.noTarget && ws.maxHp < 1e8 && !/竹束|土俵|仕寄/.test(ws.name || '') && (!A.distTo || A.distTo(u, ws) < 6)) { u.target = ws; u.moveTo = null; u.aiT = 3; continue; }
      u.moveTo = null; u.aiT = 0;
    }
  }
}
