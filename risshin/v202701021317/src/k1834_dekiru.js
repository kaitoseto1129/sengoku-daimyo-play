// K1834（kaito 12/29「これくらいごとの見た目全部変えないと不味くない？できることも」「足軽から成り上がるのがテーマ」）の「出来る事」の半分。全戦共通の一か所。
//   今ある［指図］の中身と効きを、位（ladderStep の段）で変える。釦・札・字は足さない。兵は湧かせず消さない（いる味方の隊の下知だけを一時替える）。
//     0 雑兵：自分の槍だけ（組も指図も無い）　1 足軽：自分の槍と小さな組（かかれ・待て・ついて来い）　2 足軽大将：馬と、組への かかれ・引け
//     3 侍大将：＋近くの味方の一隊も動く　4 武将：＋二つの隊が動き、近くの味方の備の士気が上がる　5 大名：「かかれ」が総攻めの合図になり、味方の全部の隊が寄せる
//   隊は LEND 秒だけ借りる。その間に筋書き・大将の頭（ai.js）が別の下知を出したら、そちらを通して手を離す。済んだら前の下知と持ち場へ戻す（任務の段を止めない）。
//   位はその戦の年に届く上限まで（RANK_CEIL・merit.js の capStep と同じ比べ）。?k1834d=0 で前。?k1834step=1〜5 は確かめ用（上限も外す）。
//   紙：docs/specs/k1834_dekiru_1229.md
import { RANK_CEIL } from './state.js';
import { capStep } from './merit.js';
import { kakareNow } from './kakare.js';
import { simpleControls } from './simple_controls.js';
import { sfx } from './audio.js';

const Q = typeof location === 'undefined' ? '' : location.search || '';
export const K1834D = !/[?&]k1834d=0(&|$)/.test(Q);
const FORCE = +(/[?&]k1834step=([1-5])(&|$)/.exec(Q)?.[1] || 0);

const LEND = 40;                       // 借りる秒
const REACH = { 3: 60, 4: 90, 5: 90 }; // 届く所（m）。大名の総攻めは戦場の全部
const COUNT = { 3: 1, 4: 2, 5: 2 };
const FOE = 90;                        // 隊からこの内に敵がいれば寄せる
const FOE_ALL = 220;                   // 総攻めの時
const MORALE = 10, MORALE_GAP = 45;

// 今の戦で効く位の段（0 雑兵 … 5 大名）。信長で遊ぶ時などの殿（G.lord）は別の作りなのでここでは見ない
export function yakuStep(rt, s = rt?.player?.step ?? 0) {
  if (FORCE) return FORCE;
  const i = rt?.index;
  if (!(i >= 0) || rt.def?.onlineMatch || rt.G?.trialStep != null) return s;   // 「この位で試す」の出陣は選んだ位のまま
  // その戦に出る時の上限＝前の戦の後に届く位（編の一番目は、その戦の上限）
  const c = RANK_CEIL[i > 0 ? i - 1 : 0];
  return c == null ? s : Math.min(s, capStep(c));
}
// 本人が自分の馬に乗れる位か（足軽大将から）。戦の側の playerHorse（姉川・墨俣・設楽原など 9 戦）は「組頭（足軽）から」乗せていたので、ここで一つに揃える
export const umaKurai = (rt, s) => !K1834D || !!rt.G?.lord || yakuStep(rt, s) >= 2;
// 軍配の地図で全軍を動かせるのは大名だけ（武将までは自分の組と預かった隊）。戦の側が段を決めている時（cmdTierId・K1843 の地図の城攻め）はそのまま
export const k1834OwnOnly = (rt) => live(rt) && !rt.def?.cmdTierId && !rt.def?.mapCastle && yakuStep(rt) < 5;
const live = (rt) => K1834D && rt?.G && !rt.G.lord && rt.player && !rt.def?.dojo && !rt.def?.town && !rt.def?.onlineMatch;

// 指図の段（command_rank.js の cmdTier から）。old＝前の「戦の並び」で決まる段。null＝前のまま
export function k1834Tier(rt, old) {
  if (!live(rt) || rt.def?.cmdTierId || rt.def?.mapCastle) return null;
  const s = yakuStep(rt);
  if (s <= 0) return 0;                  // 雑兵：組も指図も無い。自分の槍だけ
  if (s <= 1) return Math.min(1, old);   // 初めの戦（稲生〜森部）の足軽は前のまま指図なし
  return Math.min(4, s);
}
const kumiIru = (rt) => !!rt.squad?.some((u) => u.alive);
// 短押し一つで決める戦・位か（輪も札も開かない初めの戦は、位が上がっても短押し）
export function k1834OneTap(rt, tier) { return live(rt) && tier >= 1 && (simpleControls(rt) || !kumiIru(rt)); }
// 自分の組がいなくても（関ヶ原など。討たれて尽きた後も）味方の隊へ指図できる
export function k1834AllyOnly(rt) { return live(rt) && yakuStep(rt) >= 3 && !kumiIru(rt); }

// 自分の組のいない戦の［指図］の丸：動かせる味方の隊が今いる時だけ出す（押しても何も起きない丸を出さない）。半秒に一度見る
export function k1834Show(rt) {
  if (!k1834AllyOnly(rt)) return false;
  const st = stOf(rt);
  if (!(st.showAt > rt.t)) {
    st.showAt = rt.t + 0.5;
    const s = yakuStep(rt), c = {}, P = rt.player.u.pos;
    st.show = st.lent.length > 0 || rt.army.groups.some((g) => free(rt, g, s >= 5) && (s >= 5 || (g.center(c), Math.hypot(c.x - P.x, c.z - P.z) <= REACH[s])) || s >= 4 && heard(rt, g, s, s >= 5) < Infinity);
  }
  return st.show;
}
const stOf = (rt) => rt._k1834 || (rt._k1834 = { lent: [], groups: new Set(), lentN: 0, orders: 0, last: null, at: -99, morAt: -99, sou: 0, morale: 0, echo: 0, show: false, showAt: -1, t: 0 });

const isFoe = (o) => !o.fleeing && !o.isStruct && !o.civ && !o.noTarget && !o.downed;

// 短押しの中身：足軽大将からは、かかれの後にもう一度押すと「引け」。侍大将からは遠い敵へも「かかれ」。null＝前のまま
export function k1834Context(p, foe) {
  const rt = p.rt;
  if (!live(rt)) return null;
  const s = yakuStep(rt);
  if (s < 2) return null;
  const st = rt._k1834, g = (rt.squadGroups || []).find((x) => x.count > 0);
  // 大名は戦場の敵が見えれば総攻めの合図を出せる
  const seen = foe || s >= 3 && rt.army.nearestEnemy(p.u, s >= 5 ? FOE_ALL : FOE, isFoe);
  if (!seen) return !g && st?.lent.length ? 'retreat' : g ? null : 'attack';
  return st?.last === 'attack' && rt.t - st.at < LEND ? 'retreat' : 'attack';
}

// 借りてよい味方の隊か（守り・伏兵・控え・城攻め・大将の隊・行軍の途中・使番の隊は触らない）
//   sou（総攻め）の時は、総大将の本陣だけを除いて、諸将の隊も寄せる
export function free(rt, g, sou = false) {
  if (g.team !== rt.player.u.team || g.isPlayerSquad || g.isTomo || g.isRunner || g.kind === 'tegei' || !(g.count >= 3) || g.routed || g.civ || g.people || g.hidden) return false;
  if (g.ambush || g.stay && !sou || g.histStay || g.guard || g.guardOn || g.reserve || g.noAI || g.siegeAI || g._massOwn || g.garrison || g.campGuard || g.interiorHold || g.noCharge || g.retreatOnly) return false;
  if (g.dispatch || g.pending || g.assault || g === rt.hostGroup || g._pacing) return false;
  if (g.order !== 'hold' && g.order !== 'yari' && g.order !== 'attack' && g.order !== 'follow' && g.order !== 'idle') return false;
  if (g.path?.length && !(g.pathIdx >= g.path.length)) return false;
  if (g._ai && (g._ai.walled || g._ai.fort || g._ai.garrison) || rt.def?.allOutSkip?.(rt, g)) return false;
  for (const u of g.units) if (u.alive && (u.isTaisho === 'a' || !sou && (u.isLord || u.isTaisho || u.oTaisho))) return false;
  return true;
}
const shootOnly = (g) => g.units.every((u) => !u.alive || u.type === 'gun' || u.type === 'bow');

const KEEP = ['order', 'facing', 'seekRange', 'aggro', 'speed', 'fire', 'holdFire', 'focus', 'onArrive', 'stay'];   // onArrive：着いた後も残る筋書きの手順。返す時に戻す
function take(rt, st, g) {
  let L = st.lent.find((x) => x.g === g);
  if (!L) {
    L = { g, old: {}, ax: g.anchor.x, az: g.anchor.z, set: null, arrive: null, until: 0, max: rt.t + LEND * 3 };
    for (const k of KEEP) L.old[k] = g[k];
    st.lent.push(L); st.groups.add(g); st.lentN++;
  }
  L.until = rt.t + LEND;
  return L;
}
//   then：行軍で着いた後の下知（無ければその場で構える）
function put(L, order, dest, then) {
  const g = L.g;
  g.order = L.set = order; g.focus = null;
  g.dest = dest ? { x: dest.x, z: dest.z } : null;
  L.arrive = g.onArrive = dest ? (gg) => { gg.order = L.set = then || 'hold'; gg.onArrive = null; L.arrive = null; const c = gg.center(); gg.anchor.x = c.x; gg.anchor.z = c.z; } : null;
  for (const u of g.units) if (u.alive && !u.fleeing) u.aiT = Math.min(u.aiT ?? 0, 0.1 + Math.random() * 0.4);
}
// 返す：こちらの下知のままなら前の下知と持ち場へ。筋書きが替えていたら、そのまま手を離す
function giveBack(L) {
  const g = L.g, mine = g.order === L.set && (g.onArrive || null) === L.arrive;
  if (L.old.stay && g.stay === false) g.stay = L.old.stay;   // 持ち場の印だけは、手を離す時も必ず戻す
  if (!mine || g.routed || !g.count) return;
  for (const k of KEEP) g[k] = L.old[k];
  g.dest = null;
  g.anchor.x = L.ax; g.anchor.z = L.az;
}

// 声の届く味方の隊（持ち場を離れられない守りの隊も入る）。大名の総攻めは戦場の全部
function heard(rt, g, s, sou) {
  if (g.team !== rt.player.u.team || g.isPlayerSquad || g.isTomo || g.isRunner || !g.count || g.routed || g.civ || g.people || g.hidden || g.ambush) return Infinity;
  const c = g.center(_hc), P = rt.player.u.pos, d = Math.hypot(c.x - P.x, c.z - P.z);
  return d <= (sou ? FOE_ALL : REACH[s]) ? d : Infinity;
}
const _hc = { x: 0, z: 0 };
// 応え：隊旗が一斉に前へ傾き、手の空いた兵が槍を上げる（battle.js replyGroup と同じ動き。字と声は出さない）
function kotae(rt, g, k) {
  for (const m of g.stds || []) if (m.userData?.std) m.userData.std.dipT = 0.9;
  let i = 0;
  for (const u of g.units) if (u.alive && !u.target && !u.atk && !u.isPlayer) { const d = (i++ % 5) * 0.06; rt.after(d, () => { if (u.alive && !u.atk) u.cheer = k; }); }
}

// 号令の終わりに（player_command.js の command）。動いた・応えた味方の隊の数を返す
export function k1834Command(rt, id, o = {}) {
  if (!live(rt)) return 0;
  const s = yakuStep(rt), P = rt.player, u = P.u;
  const st = stOf(rt);
  const own = kumiIru(rt);
  if (own) { st.last = id; st.at = rt.t; }
  if (s < 3 || !['attack', 'retreat', 'hold', 'follow', 'move', 'focus', 'gate', 'fire', 'yari'].includes(id)) return 0;
  // 総攻め（大名の「かかれ」）：味方の全部の隊。法螺貝の合図は一戦に一度だけ。その後の「かかれ」は近くの二隊だけ
  const sou = s >= 5 && id === 'attack' && !st.sou;
  const c = {}, near = [];
  // 「引け」「待て」は、いま借りている隊へ（総攻めの後は全部が引く）
  const held = id === 'retreat' || id === 'hold' ? st.lent.map((L) => L.g).filter((g) => g.count && !g.routed) : [];
  if (held.length) for (const g of held) near.push({ g, d: 0 });
  else for (const g of rt.army.groups) {
    if (!st.lent.some((L) => L.g === g) && !free(rt, g, sou)) continue;
    g.center(c);
    const d = Math.hypot(c.x - u.pos.x, c.z - u.pos.z);
    if (!sou && (d > REACH[s] || rt.army.wallBetween?.(c, -1, u.pos))) continue;
    near.push({ g, d });
  }
  // 一度に動かすのは COUNT の数まで：もう借りている隊を先に。新しい隊へ移る時は、離れた隊を返す
  const on = (g) => st.lent.some((L) => L.g === g);
  near.sort((a, b) => on(b.g) - on(a.g) || a.d - b.d);
  const pick = sou || held.length ? near : near.slice(0, COUNT[s]);
  if (!sou && !held.length && s < 5) for (let i = st.lent.length - 1; i >= 0; i--) if (!pick.some((q) => q.g === st.lent[i].g) && pick.length) giveBack(st.lent.splice(i, 1)[0]);
  let n = 0;
  pick.forEach(({ g }, i) => {
    g.center(c);
    const guns = shootOnly(g);
    if (id === 'attack' || id === 'focus' || id === 'gate' || id === 'fire') {
      const foe = id === 'focus' && o.target?.alive ? o.target : rt.army.nearestEnemy({ pos: { x: c.x, y: rt.world.heightAt(c.x, c.z), z: c.z }, team: g.team }, sou && !g.stay ? FOE_ALL : FOE, isFoe);   // 持ち場を守る隊（stay）は、総攻めでも近い敵だけへ
      if (!foe) return;
      const far = Math.hypot(foe.pos.x - c.x, foe.pos.z - c.z);
      const L = take(rt, st, g);
      g.facing = Math.atan2(foe.pos.x - c.x, foe.pos.z - c.z);
      if (g.stay) g.stay = false;
      kakareNow(g);
      if (guns) { g.fire = true; g.holdFire = false; g.aggro = Math.max(g.aggro || 0, 45); put(L, 'hold'); g.anchor.x = c.x; g.anchor.z = c.z; }   // 弓・鉄砲は斬り込ませず、その場から放つ
      else {
        // 38m より遠い敵へは、隊のまま駆けて寄せてから斬り込む（組の「かかれ」と同じ）
        g.seekRange = Math.max(g.seekRange || 0, 38);
        if (far > 38) { g.speed = Math.max(g.speed || 0, 3.6); put(L, 'move', { x: foe.pos.x, z: foe.pos.z }, 'attack'); }
        else put(L, 'attack');
      }
    } else if (id === 'retreat') {
      const L = take(rt, st, g), b = Math.atan2(L.ax - c.x, L.az - c.z), far = Math.hypot(L.ax - c.x, L.az - c.z);
      // 元の持ち場へ引く。持ち場の近くなら、向いている方の後ろへ 14m
      const to = far > 10 ? { x: L.ax, z: L.az } : { x: c.x - Math.sin(g.facing) * 14, z: c.z - Math.cos(g.facing) * 14 };
      if (rt.world.walkable && !rt.world.walkable(to.x, to.z, u.pos.y)) { to.x = c.x + Math.sin(b) * Math.min(far, 6); to.z = c.z + Math.cos(b) * Math.min(far, 6); }
      for (const m of g.units) if (m.alive) { m.target = null; m.atk = null; }
      put(L, 'move', to);
    } else if (id === 'hold' || id === 'yari') {
      const L = take(rt, st, g); put(L, 'hold'); g.anchor.x = c.x; g.anchor.z = c.z;
    } else {
      // ついて来い・前進：本人（指した所）の左右へ並べる
      const at = id === 'move' && o.point ? o.point : u.pos, h = P.yaw, side = (i % 2 ? -1 : 1) * 14;
      const to = { x: at.x + Math.cos(h) * side - Math.sin(h) * 4, z: at.z - Math.sin(h) * side - Math.cos(h) * 4 };
      if (rt.world.walkable && !rt.world.walkable(to.x, to.z, u.pos.y) || rt.army.wallBetween?.(c, -1, to)) return;
      put(take(rt, st, g), 'move', to);
      g.facing = h;
    }
    n++;
  });
  if (n) { st.orders++; st.last = id; st.at = rt.t; }   // 誰も動かなかった「かかれ」の次は、また「かかれ」
  // 動けない隊も応える：城・柵の戦では守りの隊を持ち場から離さず、旗と槍で「届いた」を見せる
  const ear = [];
  for (const g of rt.army.groups) { const d = heard(rt, g, s, sou); if (d < Infinity) ear.push({ g, d }); }
  ear.sort((a, b) => a.d - b.d);
  if (!sou) ear.length = Math.min(ear.length, COUNT[s]);
  for (const { g, d } of ear) rt.after(Math.min(1.5, d / 140), () => kotae(rt, g, sou ? 0.85 : 0.6));
  st.echo += ear.length;
  if (sou && (n || ear.length)) { st.sou++; sfx('horagai', 0.7); sfx('toki', 0.6); }
  // 武将から：下知に、近くの味方の備の士気が上がる
  if (s >= 4 && id === 'attack' && rt.t - st.morAt > MORALE_GAP) {
    st.morAt = rt.t;
    for (const g of rt.army.groups) {
      if (g.team !== u.team || g.routed || !g.count) continue;
      g.center(c);
      if (!sou && Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > REACH[4]) continue;
      const m = Math.min(100, g.morale + MORALE); st.morale += m - g.morale; g.morale = m;
    }
  }
  return n || ear.length;
}

function foeBy(rt, g, L) {
  const c = g.center(L.c || (L.c = {})); c.y = rt.world.heightAt(c.x, c.z);
  return !!rt.army.nearestEnemy({ pos: c, team: g.team }, 18, isFoe);
}
// 毎コマ（battle.js）。半秒に一度だけ、期限の来た隊を返す
export function k1834Tick(rt, dt) {
  const st = rt._k1834;
  if (!st || !st.lent.length || (st.t = (st.t || 0) - dt) > 0) return;
  st.t = 0.5;
  for (let i = st.lent.length - 1; i >= 0; i--) {
    const L = st.lent[i], g = L.g;
    const gone = !g.count || g.routed || g.order !== L.set || (g.onArrive || null) !== L.arrive;
    if (!gone && !rt.over && (rt.t < L.until || rt.t < L.max && foeBy(rt, g, L))) continue;   // 斬り合いの最中に背を向けて帰らせない
    st.lent.splice(i, 1);
    giveBack(L);
  }
}
