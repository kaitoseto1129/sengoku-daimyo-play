// 軍の頭を全戦へ（armyhead.js）：battle.js の毎コマから armyHeadTick(rt, dt) を一行で呼ぶ。
// MVP・城の備（sonae.js が自分で作る戦）・別の係が持つ戦（SKIP）以外では、本物の組（rt.army.groups）を
// 備として包み（makeSonae の o.butai に薄い入れ物を渡す。軽い大軍は作らない）、gunsei.js を team ごとに一つ回す。
// 効くのは士気の上下・連鎖崩壊・敗走兵の押し・負けの知らせ・使番の知らせ（senkyo.js）まで。
// 下知（後詰・本陣を下げる）は組へ出さない（筋書きの段が組を動かすので、頭は士気だけ触る）。討死のくじも引かない。
import { makeSonae, sonaeTick } from './sonae.js';
import { makeGunsei, gunseiTick } from './gunsei.js';
import { BATTLES } from './state.js';
const GC_EVAC = !/[?&]k1228gc=0/.test(globalThis.location?.search || '');

// 係が別に直している戦。つなぐ一行は後でメインが足す（armyHeadOn(rt) を呼べば SKIP を越えて入る）
const SKIP = new Set(['takato_siege',
  'dojo', 'castle', 'yasen']);
const MIN = 10, MAX_PER_TEAM = 10, SCAN = 4;
const byCount = (a, b) => b.count - a.count;
const byLateral = (a, b) => a._headLateral - b._headLateral;

function stub(g, name) {
  const c = g.center(), count = g.count;
  return {
    adopted: true, name, general: null, team: g.team, real: g, light: null, sonae: null,
    pos: { x: c.x, z: c.z }, facing: g.facing || 0, morale: g.morale, nominal: count, lost: 0,
    cmd: { id: 'hold', to: null, target: null, form: 'line' }, taishoU: g.leader || null, _clashAt: -99, _named: true, dmgMult: 1,
    aliveNominal() { return Math.max(0, this.nominal - this.lost); },
    realCount() { return g.count; },
    order(cmd) { this.cmd = { id: cmd.id, to: cmd.to || null, target: null, form: this.cmd.form }; },   // 組は動かさない
    setForm() {},
    sync() {
      // count と center はそれぞれ全兵を読む。ここでは一度で数え、座標の入れ物も保つ。
      // 重心には負傷中も含め、連れ去られた者（evacuatedWound）は除く（units_group.js center と同じ・12/28 に向こうだけ直っていた・?k1228gc=0 で前）。戦える数からは倒れかけも除く
      let count = 0, alive = 0, x = 0, z = 0;
      for (const u of g.units) if (u.alive) {
        if (!(GC_EVAC && u.evacuatedWound)) { x += u.pos.x; z += u.pos.z; alive++; }
        if (!u.dying && !u.evacuatedWound) count++;
      }
      if (count > this.nominal) this.nominal = count;
      this.lost = Math.max(this.lost, this.nominal - count);
      this.morale = g.morale;
      // 後から配置された将も拾う。討死した将は watch が見届けるまで保つ
      if (!this.sonae.taishoDead && g.leader && g.leader.alive && !g.leader.gone) {
        this.taishoU = g.leader;
        if (g.leader.name) this.sonae.taisho = g.leader.name;
      }
      if (count) { this.pos.x = x / alive; this.pos.z = z / alive; this.facing = g.facing || this.facing; }
    },
  };
}

function usable(g) {
  return (g.team === 0 || g.team === 1) && g.count >= MIN && !g.isRunner && !g.people && !g.isPlayerSquad && g.units && g.units.length;
}

export function armyHeadOn(rt) {
  if (!rt._head) rt._head = { t: 0, arr: [[], []], seen: new Set(), gun: [], scanTeam: -1, scanAt: -1, candidates: [], active: [] };
}

function scan(rt, team) {
  const H = rt._head;
  const list = H.candidates, A = H.active;
  if (H.scanAt < 0) {
    list.length = 0;
    if (H.arr[team].length < MAX_PER_TEAM) {
      for (const g of rt.army.groups) if (g.team === team && !H.seen.has(g) && usable(g)) list.push(g);
      list.sort(byCount);
    }
    H.scanAt = 0;
  }
  // 一コマに一隊だけ包む。軍の判断は採用を終えてから始め、途中の一隊で勝敗を決めない。
  if (H.scanAt < list.length && H.arr[team].length < MAX_PER_TEAM) {
    const g = list[H.scanAt++];
    if (usable(g)) {
      H.seen.add(g);
      const nm = g.name || (team === 0 ? '味方の備' : '敵の備');
      const S = makeSonae(rt, {
        id: `g${team}_${H.seen.size}`, name: nm, team, line: 1, slot: 'center',
        taisho: g.leader && g.leader.name ? g.leader.name : '組頭', nominal: g.count, butai: stub(g, nm), faction: g.faction,
      });
      S.b.sonae = S;
      H.arr[team].push(S);
    }
    if (H.scanAt < list.length && H.arr[team].length < MAX_PER_TEAM) return false;
  }
  if (H.arr[team].length && !H.gun[team]) H.gun[team] = makeGunsei(rt, { team, sonae: H.arr[team] });
  // 左・中・右（敵の重心へ向いた時の横の並び）
  for (const S of H.arr[team]) if (S.b.aliveNominal() > 0) A.push(S);
  let fx = 0, fz = 0, foes = 0;
  for (const g of rt.army.groups) {
    if (g.team === team || (g.team !== 0 && g.team !== 1) || g.count <= 0) continue;
    const c = g.center(); fx += c.x; fz += c.z; foes++;
  }
  if (A.length && foes) {
    fx /= foes; fz /= foes;
    let ax = 0, az = 0; for (const S of A) { ax += S.b.pos.x; az += S.b.pos.z; }
    ax /= A.length; az /= A.length;
    const d = Math.hypot(fx - ax, fz - az) || 1, rx = (fz - az) / d, rz = -(fx - ax) / d;
    for (const S of A) S._headLateral = (S.b.pos.x - ax) * rx + (S.b.pos.z - az) * rz;
    A.sort(byLateral);
    for (let i = 0; i < A.length; i++) A[i].slot = i < A.length / 3 ? 'left' : (i >= A.length * 2 / 3 ? 'right' : 'center');
  }
  list.length = A.length = 0;
  H.scanAt = -1;
  return true;
}

export function armyHeadTick(rt, dt) {
  if (rt.over || !rt.army) return;
  if (!rt._head) {
    const id = BATTLES[rt.index] && BATTLES[rt.index].id;
    if (rt.gunsei || (rt.sonae && rt.sonae.length) || (id && SKIP.has(id)) || rt.t < 3) return;
    armyHeadOn(rt);
  }
  const H = rt._head;
  H.t -= dt;
  // 四秒ごとの整理を一隊ずつに分ける。隊の判断・生死確認は毎コマ続ける。
  if (H.t <= 0 && H.scanTeam < 0) { H.t = SCAN; H.scanTeam = 0; }
  if (H.scanTeam >= 0) {
    if (scan(rt, H.scanTeam)) H.scanTeam = H.scanTeam === 0 ? 1 : -1;
  }
  for (const S of rt.sonae || []) if (S.b.adopted) S.b.sync();
  sonaeTick(rt, dt);
  gunseiTick(rt, dt);
}
