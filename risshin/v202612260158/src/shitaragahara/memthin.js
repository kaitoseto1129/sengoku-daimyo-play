// 11/28 19:40 UTC クラウド設楽原（K564 携帯の本物の兵の山）：共通の tedoMemCap(250) の後も mem_budget 240 --mobile の山 364（上限280）。
//   山の 60〜120秒の内訳（_shitara_memcount.mjs DIAG=90）：本人から二百五十m より遠くで持ち場に立つ柵の鉄砲衆・槍衆・後ろの備が四十六組・百三十三人
//   （共通の間引きは一組三人まで残す）。二千m の柵の線の端は携帯の画面では一点より小さく、遠景の束で描かれる所。
//   まだ250を越える時だけ、誰もが本人とカメラから二百五十m 外・相手が六十m 内にいない待ちの組を一人まで（組頭・旗・名のある将は残す）。遠い組から。
//   前線の兵・斬り合い・寄せる武田の波・本人の組は減らさない。パソコンは変わらない
import { isTouch } from '../touch.js';
import { SH } from './side.js';   // 11/30 stall_kick 係 Mac（K659 d11）：武田編 d11 は側が入れ替わる（織田・徳川が team 1）
import { shVis } from './vis.js';
// 12/25 12:10 UTC クラウド 設楽原の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：携帯の上限の間引きは、
//   画面の中・霧（百七十m）の手前の兵を外さない（画面の外か霧の奥の兵だけ）。味方の兵は K153 の「退く者」に回らずその場で消えていた。?k1225vis=0 で前
// 12/08 kaito 12/04「柵の内にびっしり整列・持ち場から動かない」：柵の切れ目ない鉄砲・槍の列（shFill の組）は、遠くで休む間（army.parked・数に入らない）に
//   上限の削りで半分ずつ消され、本人が歩いて来た時には柵の内が空だった（携帯の172秒：本人の四十m に味方25・柵の組は5）。柵の列は削らない。?k808=0 で前
const K808_FENCE = typeof location === 'undefined' || !/[?&]k808=0/.test(location.search);

export function shFarThin(rt, dt, cap = 250) {
  const F = rt.flags;
  if (!isTouch || !rt.player?.u || !rt.army) return;
  //   武田の騎馬の波（三組・六十余り）が一度に出ると次の三秒まで 359 に乗った（40秒）。兵の並びが増えたコマは半秒後に間引く（杭瀬川の伏兵と同じ手）
  const nU = rt.army.units.length;
  if (nU > (F._shThinN || 0) + 8 && F._shThinT > 0.5) F._shThinT = 0.5;
  F._shThinN = nU;
  if ((F._shThinT = (F._shThinT || 1.5) - dt) > 0) return;   // 共通の間引き（三秒ごと）と拍子をずらす
  F._shThinT = 3;
  let over = -cap; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const me = rt.player.u.pos, cam = rt.camera?.position, A = rt.army;
  const keep = (u) => u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || u.leader || u.isLeader;
  //   19:55 同じ日：二百五十m 外を一人にしても 60〜90秒の山 331（百〜二百五十m で待つ柵の組 二十九組・七十八人が三人ずつ残る）。
  //   まだ越える時は百五十m 外の組を二人まで、それでも越える時は一人まで（本人の目の前の柵の鉄砲の列は変わらない）
  //   11/30 stall_kick 係 Mac（K659）：内藤の寄せ（四十二）と甘利の騎馬衆が出る 230〜300秒も 255〜305（mem_budget 300 --mobile）。
  //   それでも越える時は、味方（織田・徳川）の持ち場で待つ組だけ、九十m 外を二人まで（寄せる武田・柵の鉄砲の列・名のある将と旗は同じ）
  for (const [R, lo, tm] of [[250, 1], [150, 2], [150, 1], [90, 2, 'oda']]) {
    if (over <= 0) break;
    const far = (p) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R) && !shVis(rt, p);
    const gs = [];
    for (const g of A.groups) {
      if (g.isPlayerSquad || g.routed || (K808_FENCE && g.shFill) || !(g.order === 'hold' || g.order === 'yari') || !g.units || (tm != null && g.team !== SH[tm])) continue;
      const us = g.units.filter((u) => u.alive && !u.gone);
      if (us.length <= lo || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive) || !far(u.pos))) continue;
      if (A.foeNear && A.foeNear(g, 60)) continue;
      const c = g.center ? g.center() : us[0].pos;
      gs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
    }
    gs.sort((a, b) => b.d - a.d);
    for (const { us } of gs) {
      if (over <= 0) break;
      const cut = us.filter((u) => !keep(u)).reverse();
      for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { A.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
    }
  }
}
