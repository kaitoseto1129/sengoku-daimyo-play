// K1886 丙1・丙2（試し遊び 12/30）：預かる組の人数を位で変え、組の無い戦にも組を付ける。全戦共通の一か所。
//   根：①組は戦ごとの b_*.js が makeSquad を呼んだ時だけ出来る（呼ばない戦は 0 人）②侍大将・武将・大名は身分の番号が同じ 4 なので、どれも 30 人。
//   直し：戦が組み上がった時に、足りない分だけ「今いる近くの味方の足軽」を自分の組へ付け替える。兵は足さず、消さず、動かさない（歩いて付いて来る）。本物の兵の上限 250 もそのまま。
//   名簿（直属兵）と補充は前のまま（侍大将から上は 30 人）。武将 45・大名 60 との差は、戦の間だけ預かる味方。
//   札に出す人数と戦の中の人数（ここの目当て）は同じ表（kumi_nin.js）から出す。?k1886k=0 で前。紙：docs/specs/k1834_dekiru_1229.md の 12
import { yakuStep, free } from './k1834_dekiru.js';
import { K1886K, kumiNinOf } from './kumi_nin.js';
import { BATTLES } from './state.js';
import { chokuFree, chokuCap, chokuAlive } from './choku.js';

const SUKUNA = new Set(['honnoji']);   // わずかな供で囲まれる事が話の芯の戦（b_honnoji.js が 4 人までと決めている）
const HALF = 0.4, REAR = 0.6, LEAVE = 4;       // 一つの隊から付け替えるのは四割まで・四人は残す（隊の任務を止めない）
const NEAR = 60, FAR = 90;         // 近くの味方（m）。武将からは 90m
const PACK = 30;                   // 一つの組の人数の上限

const okUnit = (g) => (u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && !u.dropped && !u.dragging && !u.name && !u.invuln && !u.keep
  && (u.type === 'ashigaru' || u.type === 'samurai') && u !== g.leader && !u.mounted && !u.horse && !u.perch && !u.isStandard && !u.isUma && !u.banner && !u.stdHeld && !u.isOfficer && !u.officerGuard && !u.isTaisho && !u.isLord && !u.isTomo && !u.kerai && !u.farSim;
// 二番手（控えと自由な隊で足りない時）：守り・筋書きの隊（def.noRegroupFrom）・隠れた隊のほかは抜いてよい（組が尽きた時の立て直し＝battle.js の regroupSquad と同じ見方。あちらは半分まで、ここは四割）
const loose = (rt, g) => g.team === rt.player.u.team && !g.isPlayerSquad && !g.isTomo && !g.isRunner && g.kind !== 'tegei' && !g.routed && !g.civ && !g.people && !g.hidden && !g.ambush && !g.guard && !g.guardOn && !g.garrison && g !== rt.hostGroup && g !== rt.tomoGroup;

// 後ろで控えて立っているだけの備（陣立ての表の「後備え」）。戦わせずに置いてあるので、六割まで先に回す
const rear = (rt, g) => /後備え/.test(g.name || '') && g.order === 'hold' && loose(rt, g);

// battle.js から：供・家臣を付ける前に一度（組の役目の家臣が付けるように）。陣立ての表の後備えは開戦から数秒で立つので、足りない分は k1886Tick が 1.5・5・12 秒に見直す
export function k1886Kumi(rt) {
  const G = rt.G, U = rt.player?.u, def = rt.def;
  if (!K1886K || !G || G.lord || !U || def.dojo || def.town || def.mapCastle || def.onlineMatch || !rt.army || SUKUNA.has(BATTLES[rt.index]?.id)) return 0;
  const step = yakuStep(rt), have = rt.squad.filter((u) => u.alive).length;
  if (step <= 0 || step < 3 && (have > (rt._k1886?.got || 0) || def.missionStyle)) return 0;   // 足軽・足軽大将は、戦が決めた組をそのまま。独りで働く初めの戦も前のまま
  // 討たれて補充していない直属兵の分は埋めない（補充の値打ちを残す）
  const lost = chokuFree(G) || G.chokuGiven == null ? 0 : Math.max(0, chokuCap(G) - chokuAlive(G));
  const want = kumiNinOf(Math.max(G.rank || 0, step >= 3 ? 4 : 0), step) - lost - have;
  const st = rt._k1886 || (rt._k1886 = { step, have, want, got: 0, from: 0 });
  if (want < 2) return 0;
  const reach = step >= 4 ? FAR : NEAR, cand = [];
  for (const g of rt.army.groups) {
    const back = rear(rt, g), pri = back || free(rt, g) ? 0 : 1;
    if (pri && !loose(rt, g) || def.noRegroupFrom?.(rt, g)) continue;
    const L = g.units.filter(okUnit(g)).map((u) => ({ u, g, pri, d: Math.hypot(u.pos.x - U.pos.x, u.pos.z - U.pos.z) })), n = Math.min(Math.floor(g.count * (back ? REAR : HALF)), g.count - (back ? 0 : LEAVE), L.length);
    if (n < 1) continue;
    L.sort((a, b) => a.d - b.d);
    for (let i = 0; i < n; i++) if (L[i].d <= reach && Math.abs(L[i].u.pos.y - U.pos.y) < 12 && !rt.army.wallBetween?.(L[i].u.pos, -1, U.pos)) cand.push(L[i]);
  }
  cand.sort((a, b) => a.pri - b.pri || a.d - b.d);
  const pick = cand.slice(0, want);
  if (pick.length < 2) return 0;
  const src = new Set();
  let q = rt.squadGroups.find((x) => (x.kind === 'spear' || !x.kind) && x.count < PACK), old = rt.squadGroups[0];
  for (const { u, g } of pick) {
    if (!q || q.units.length >= PACK) {
      q = rt.army.addGroup({ team: U.team, faction: (old || g).faction, order: 'follow', formation: 'line', facing: rt.player.yaw ?? U.heading ?? 0, anchor: { x: U.pos.x, z: U.pos.z }, isPlayerSquad: true, dmgMult: 1 + 0.08 * ((G.stats?.lead || 1) - 1), aggro: 8, spacing: 1.6 });
      q.kind = 'spear'; q.fire = true; q.morale = 90;
      const k = rt.squadGroups.filter((x) => x.kind === 'spear').length;
      if (k) q.followBack = 7 + 6 * k;   // 二つ目からの組は、前の組の後ろに続く
      rt.makeSquadRings(q); rt.squadGroups.push(q);
    }
    g.units.splice(g.units.indexOf(u), 1); src.add(g);
    g.initial = Math.max(0, g.initial - 1);
    u.group = q; u.slot = q.units.length; q.units.push(u); q.initial = Math.max(q.initial || 0, q.units.length);
    u.isSub = true; u.kills = 0; u.target = null; u.atk = null; u.aiT = 0;
    rt.squad.push(u);
    if (rt.ready && rt.tracker) rt.tracker.subsInit = (rt.tracker.subsInit || 0) + 1;   // 開戦の後に付いた者も、組の始めの人数に数える
  }
  for (const g of src) for (let i = 0; i < g.units.length; i++) g.units[i].slot = i;
  if (rt.army._mk13?.n0) rt.army._mk13.n0 += pick.length;   // 組の討死の歩み（army_combat.js subSpare・?mk1227n=1）が見る始めの人数も増やす
  st.got += pick.length; st.from += src.size;
  return pick.length;
}
const AT = [1.5, 5, 12];
export function k1886Tick(rt) {
  const i = rt._k86i || 0;
  if (i >= AT.length || rt.t < AT[i]) return;
  rt._k86i = i + 1;
  if (rt.over || !rt.player?.u?.alive || rt.t > AT[2] + 20) return;
  try { k1886Kumi(rt); } catch (e) { console.error(e); }
}
