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

// 12/31（長の頼み・?k1886s=0 で前）：四人以下の隊は、筋書きの印が一つも無い物だけ隊ごと。高さの差は、道が続いていれば 20m まで
const CHIISAI = !(typeof location !== 'undefined' && /[?&]k1886s=0(&|$)/.test(location.search || ''));
// 筋書きが掴んでいる隊：戦の控え（rt.flags・rt の持ち物）から二段までで手が届く隊。段の条件に数える・後で動かす隊は必ずここに居る
function tsukamu(rt) {
  const S = new Set(), miru = (v, d) => {
    if (!v || typeof v !== 'object' || v === rt.army || v === rt.player || v === rt.world) return;
    if (Array.isArray(v.units) && 'order' in v) { S.add(v); return; }
    if (d <= 0 || v.isObject3D || v.isMaterial || v.nodeType) return;
    if (v.group && Array.isArray(v.group.units)) S.add(v.group);
    if (Array.isArray(v) || v instanceof Set || v instanceof Map) { let n = 0; for (const x of v instanceof Map ? v.values() : v) { if (++n > 400) break; miru(x, d - 1); } } else if (Object.getPrototypeOf(v) === Object.prototype) for (const k in v) miru(v[k], d - 1);
  };
  miru(rt.flags, 3); for (const k in rt) if (k !== 'squadGroups' && k !== 'flags' && k !== 'army' && k !== 'G' && k !== 'def') miru(rt[k], 2);
  return S;
}
const mumei = (g, T) => CHIISAI && g.count <= 4 && !T.has(g) && !g.onArrive && !g.path && !g.focus && !g.leader?.name && !g.units.some((u) => u.name || u.isOfficer || u.isTaisho || u.isLord || u.kerai || u.keep);
// 本人までの真っすぐの地面が、段（1.5m に 1.2m より急）で切れていないか
function tsuzuku(rt, p, q) {
  const W = rt.world, m = Math.ceil(Math.hypot(p.x - q.x, p.z - q.z) / 1.5); let py = p.y;
  for (let k = 1; k <= m; k++) { const y = W.heightAt(p.x + (q.x - p.x) * k / m, p.z + (q.z - p.z) * k / m); if (Math.abs(y - py) > 1.2) return false; py = y; }
  return true;
}

const okUnit = (g, far) => (u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && !u.dropped && !u.dragging && !u.name && !u.invuln && !u.keep
  && (u.type === 'ashigaru' || u.type === 'samurai' || far && (u.type === 'gun' || u.type === 'bow')) && u !== g.leader && !u.mounted && !u.horse && !u.perch && !u.isStandard && !u.isUma && !u.banner && !u.stdHeld && !u.isOfficer && !(u.officerGuard && !(far === 2 && !u.officerGuard.name && !u.officerGuard.isTaisho)) && !u.isTaisho && !u.isLord && !u.isTomo && !u.kerai && (far || !u.farSim);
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
  const reach = step >= 4 ? FAR : NEAR, cand = [], T = CHIISAI ? tsukamu(rt) : null;
  for (const g of rt.army.groups) {
    const back = rear(rt, g), pri = back || free(rt, g) ? 0 : 1;
    if (pri && !loose(rt, g) || def.noRegroupFrom?.(rt, g)) continue;
    const L = g.units.filter(okUnit(g)).map((u) => ({ u, g, pri, d: Math.hypot(u.pos.x - U.pos.x, u.pos.z - U.pos.z) })), n = Math.min(Math.floor(g.count * (back ? REAR : HALF)), g.count - (back ? 0 : LEAVE), L.length), m = T && mumei(g, T) ? L.length : n;
    if (m < 1) continue;
    L.sort((a, b) => a.d - b.d);
    for (let i = 0; i < m; i++) if (L[i].d <= reach && (Math.abs(L[i].u.pos.y - U.pos.y) < 12 || CHIISAI && Math.abs(L[i].u.pos.y - U.pos.y) < 20 && tsuzuku(rt, L[i].u.pos, U.pos)) && !rt.army.wallBetween?.(L[i].u.pos, -1, U.pos)) cand.push(L[i]);
  }
  cand.sort((a, b) => a.pri - b.pri || a.d - b.d);
  const pick = cand.slice(0, want);
  if (pick.length < 2) return 0;
  return tsukeru(rt, pick, st);
}

// 開戦の前に立つ所を替える（画に出る前だけ）
function oku(rt, u, p) {
  const h = rt.player.yaw ?? rt.player.u.heading ?? 0; u.pos.x = p.x; u.pos.y = p.y; u.pos.z = p.z; u.heading = h; u.farSim = false; u._wg = null;   // 飛びの見張り（warp_guard.js）は、ここを始めの位置に
  if (u._gX !== undefined) { u._gX = p.x; u._gZ = p.z; u._gox = u._goz = 0; }
  if (u.mesh) { u.mesh.position.set(p.x, p.y, p.z); u.mesh.rotation.y = h; }
}
// 選んだ味方を自分の組へ付け替える。at（開戦前に並べる時）＝一人ずつの立つ所
function tsukeru(rt, pick, st, at = null) {
  const G = rt.G, U = rt.player.u;
  const src = new Set();
  const old = rt.squadGroups[0], Q = {};   // 槍・鉄砲・弓は別の組（makeSquad と同じ分け方）
  for (const { u, g } of pick) {
    const kd = u.type === 'gun' || u.type === 'bow' ? u.type : 'spear';
    let q = Q[kd] ||= rt.squadGroups.find((x) => (x.kind || 'spear') === kd && x.count < PACK);
    if (!q || q.units.length >= PACK) {
      q = Q[kd] = rt.army.addGroup({ team: U.team, faction: (old || g).faction, order: 'follow', formation: 'line', facing: rt.player.yaw ?? U.heading ?? 0, anchor: { x: U.pos.x, z: U.pos.z }, isPlayerSquad: true, dmgMult: 1 + 0.08 * ((G.stats?.lead || 1) - 1), aggro: 8, spacing: 1.6 });
      q.kind = kd; q.fire = true; q.morale = 90; if (kd === 'gun') q.ranks = 2;
      const k = rt.squadGroups.length;
      if (k) q.followBack = 7 + 6 * k;   // 二つ目からの組は、前の組の後ろに続く
      rt.makeSquadRings(q); rt.squadGroups.push(q);
    }
    g.units.splice(g.units.indexOf(u), 1); src.add(g);
    g.initial = Math.max(0, g.initial - 1);
    u.group = q; u.slot = q.units.length; q.units.push(u); q.initial = Math.max(q.initial || 0, q.units.length);
    if (!at && !rt.ready) (rt._k86m ||= []).push(u);   // 組み上がりの時に付けた者：遠ければ k1886Narabe が開戦の前に寄せる
    if (u.officerGuard) u.officerGuard = null;   // 組頭の脇は、隊の残りの者が代わりに付く（officer.js）
    u.isSub = true; u.kills = 0; u.target = null; u.atk = null; u.aiT = 0;
    if (at?.has(u)) oku(rt, u, at.get(u));
    rt.squad.push(u);
    if (rt.ready && rt.tracker) rt.tracker.subsInit = (rt.tracker.subsInit || 0) + 1;   // 開戦の後に付いた者も、組の始めの人数に数える
  }
  for (const g of src) for (let i = 0; i < g.units.length; i++) g.units[i].slot = i;
  if (rt.army._mk13?.n0) rt.army._mk13.n0 += pick.length;   // 組の討死の歩み（army_combat.js subSpare・?mk1227n=1）が見る始めの人数も増やす
  st.got += pick.length; st.from += src.size;
  return pick.length;
}

// 丙2 の続き（長 12/30）：近くに味方が足りない戦は、後ろの備の者を開戦の前に本人の組の置き場へ並べておく。battle.js の warmStep の終わり＝読み込みの札の裏・時が 0・まだ一度も画に出ていない時の一度だけ。
//   兵の合計は同じ。取るのは後ろの備から（先鋒の線の七割より前・名が先手・先鋒・本陣・旗本・馬廻・守り・番の隊は取らない）。一つの隊から四割まで（後備えは六割まで）。?k1886n=0 で並べない
const NARABE = !(typeof location !== 'undefined' && /[?&]k1886n=0(&|$)/.test(location.search || ''));
const NIJUN = !(typeof location !== 'undefined' && /[?&]k1886m=0(&|$)/.test(location.search || '')), HACHI = 0.8;
const SENTE = /先手|先鋒|先陣|一番/;
const NOKOSU = /先手|先鋒|先陣|一番|本陣|旗本|馬廻|近習|守り|番|守備|留守|城|砦|櫓|門/;
export function k1886Narabe(rt) {
  const st = rt._k1886, U = rt.player?.u, A = rt.army;
  if (!NARABE || !K1886K || !st || rt.t !== 0 || rt.over || !U || !A || st.step < 3) return 0;
  { // 組み上がりの時に付けた者のうち 20m より遠い者も、画に出る前に組の置き場へ（開戦の時に組が八十 m 先に居るのを防ぐ）
    const L = (rt._k86m || []).filter((u) => u.alive && Math.hypot(u.pos.x - U.pos.x, u.pos.z - U.pos.z) > 20), h = rt.player.yaw ?? U.heading ?? 0;
    const P = L.length ? basho(rt, L.length, U, Math.sin(h), Math.cos(h)) : []; P.forEach((p, i) => oku(rt, L[i], p)); rt._k86m = null; st.yose = P.length;
  }
  const goal = st.have + st.want, need = goal - rt.squad.filter((u) => u.alive).length;
  if (need < 2) return 0;
  const h = rt.player.yaw ?? U.heading ?? 0, sh = Math.sin(h), ch = Math.cos(h);
  // 敵の向き：敵の兵の真ん中。敵がまだ立っていない戦は本人の向き
  let ex = 0, ez = 0, n = 0; for (const u of A.units) if (u.alive && !u.gone && !u.isStruct && u.team !== U.team && u.team >= 0) { ex += u.pos.x; ez += u.pos.z; n++; }
  let fx = sh, fz = ch; if (n) { const dx = ex / n - U.pos.x, dz = ez / n - U.pos.z, d = Math.hypot(dx, dz); if (d > 5) { fx = dx / d; fz = dz / d; } }
  const senOf = (g) => { const c = g.center(); return (c.x - U.pos.x) * fx + (c.z - U.pos.z) * fz; };
  // 先鋒の線：敵に一番近い味方の隊。そこまでの七割より前の隊は先鋒と見て取らない
  let sento = 0; for (const g of A.groups) if (g.count > 4 && loose(rt, g)) sento = Math.max(sento, senOf(g));
  const cand = [], got = new Map();
  for (const g of A.groups) {
    const back = rear(rt, g);
    if (!loose(rt, g) || !back && NOKOSU.test(g.name || '') || rt.def.noRegroupFrom?.(rt, g)) continue;
    const sen = senOf(g);
    if (!back && sen > sento * 0.7) continue;
    const L = g.units.filter(okUnit(g, true)), k = g.count <= 4 ? Math.min(g.count >> 1, L.length) : Math.min(Math.floor(g.count * (back ? REAR : HALF)), g.count - (back ? 0 : LEAVE), L.length);   // 二〜四人の札（大きな備の本物の分）は半分まで
    for (let i = 0; i < k; i++) cand.push({ u: L[L.length - 1 - i], g, k: (back ? 0 : 1000) + sen });   // 列の後ろの者から
  }
  cand.sort((a, b) => a.k - b.k);
  // 鉄砲と弓は、合わせて組の目当ての三分の一まで
  let tobi = Math.floor(goal / 3) - rt.squad.filter((u) => u.alive && (u.type === 'gun' || u.type === 'bow')).length;
  const pick = [], toru = (c) => { if (c.u.type === 'gun' || c.u.type === 'bow') { if (tobi <= 0) return; tobi--; } pick.push(c); got.set(c.g, (got.get(c.g) || 0) + 1); };
  for (const c of cand) if (pick.length < need) toru(c);
  // 二巡目（長 12/31・?k1886m=0 で無し）：それでも目当ての八割に届かない戦だけ、届く所まで広げる。
  //   ①後ろの隊をもう少し（六割まで）②先鋒の線の隊（四割まで。一番前の隊と、名が先手・先鋒の隊は取らない）③本陣・旗本・持ち場を守る隊（三人に一人まで・六人は残す。四人以下の守りの組は段の台本の手なので取らない）。鉄砲と弓は組の半分まで。伏せの隊と、筋書きで抜くなと決めた隊は取らない
  const tari = need - Math.ceil(goal * (1 - HACHI) - 1e-6);
  if (NIJUN && pick.length < tari) {
    const T = CHIISAI ? tsukamu(rt) : null, c2 = [], used = new Set(pick.map((c) => c.u)); let mae = null; for (const g of A.groups) if (g.count > 4 && loose(rt, g) && (!mae || senOf(g) > senOf(mae))) mae = g;
    tobi += Math.floor(goal / 2) - Math.floor(goal / 3);
    for (const c of cand) if (pick.length < tari && !used.has(c.u)) { toru(c); used.add(c.u); }
    for (const g of A.groups) {
      const jin = g.team === U.team && (g.guard || g.guardOn || g.garrison) && !g.isPlayerSquad && !g.isTomo && !g.isRunner && g.kind !== 'tegei' && !g.routed && !g.civ && !g.people && !g.hidden && !g.ambush && g !== rt.hostGroup && g !== rt.tomoGroup;
      if (!jin && !loose(rt, g) || g === mae || SENTE.test(g.name || '') || rt.def.noRegroupFrom?.(rt, g)) continue;
      const sen = senOf(g), mori = jin || NOKOSU.test(g.name || ''), had = got.get(g) || 0;
      const lim = g.count <= 4 ? (jin ? 0 : T && mumei(g, T) ? g.count : g.count >> 1) : mori ? Math.min(Math.floor(g.count / 3), g.count - 6) : Math.min(Math.floor(g.count * (sen > sento * 0.7 ? HALF : REAR)), g.count - LEAVE);
      const L = g.units.filter((u) => !used.has(u) && okUnit(g, 2)(u)), k = Math.min(lim - had, L.length);
      for (let i = 0; i < k; i++) c2.push({ u: L[L.length - 1 - i], g, k: (mori ? 2000 : sen > sento * 0.7 ? 1000 : 0) + sen + (L[L.length - 1 - i].officerGuard ? 500 : 0) });
    }
    c2.sort((a, b) => a.k - b.k);
    const n1 = pick.length; for (const c of c2) if (pick.length < tari && !used.has(c.u)) toru(c);
    st.niju = pick.length - n1;
  }
  if (pick.length < 2) return 0;
  // もう本人のそばに居る者（25m 以内・同じ高さ・壁の無い所）は、立っている所のまま組へ
  const soba = (u) => Math.hypot(u.pos.x - U.pos.x, u.pos.z - U.pos.z) < 25 && Math.abs(u.pos.y - U.pos.y) < 3 && !A.wallBetween?.(u.pos, -1, U.pos);
  const at = new Map(), ido = pick.filter((c) => !(NIJUN && soba(c.u))), spots = ido.length ? basho(rt, ido.length, U, sh, ch) : [], nai = new Set(ido.slice(spots.length));
  if (nai.size) for (let i = pick.length - 1; i >= 0; i--) if (nai.has(pick[i])) pick.splice(i, 1);   // 立てる所が足りない分はやめる
  if (pick.length < 2) return 0;
  ido.forEach((c, i) => { if (i < spots.length) at.set(c.u, spots[i]); });
  st.nara = pick.length;
  return tsukeru(rt, pick, st, at);
}
// 本人の後ろの、歩けて空いている所（カメラの後ろ 10m から）。壁越し・崖・端・水の中は使わない（squadBehindAtStart と同じ守り）
function basho(rt, n, U, sh, ch) {
  const W = rt.world, out = [], lim = (W.def?.moveLim || 176) - 1, wt = W.def?.water, near = rt.army.units.filter((o) => o.alive && !o.gone && Math.hypot(o.pos.x - U.pos.x, o.pos.z - U.pos.z) < 50);
  const miru = (lat, bk) => {
    const x = U.pos.x - sh * bk + ch * lat, z = U.pos.z - ch * bk - sh * lat, y = W.heightAt(x, z);
    if (Math.max(Math.abs(x), Math.abs(z)) > lim || wt && x > wt.x - 1 && x < (wt.x2 ?? Infinity) + 1 || Math.abs(y - U.pos.y) > 6 || !W.walkable(x, z, y)) return;
    let bad = false; for (let k = 1, m = Math.ceil(Math.hypot(x - U.pos.x, z - U.pos.z) / 1.5), py = U.pos.y; k <= m && !bad; k++) { const cy = W.heightAt(U.pos.x + (x - U.pos.x) * k / m, U.pos.z + (z - U.pos.z) * k / m); if (Math.abs(cy - py) > 1.2) bad = true; py = cy; }
    if (bad || near.some((o) => (o.pos.x - x) ** 2 + (o.pos.z - z) ** 2 < 1) || rt.army.wallBetween?.(U.pos, -1, { x, y, z })) return;
    out.push({ x, y, z });
  };
  for (let r = 0; r < 18 && out.length < n; r++) for (let c = 0; c < 11 && out.length < n; c++) miru((c % 2 ? 1 : -1) * Math.ceil(c / 2) * 1.5, 10 + r * 1.6);
  // 後ろに立てない戦（城の際・山の上）：左右の脇、それも無ければ斜め前へ。本人のすぐ後ろ（カメラの所）は空けておく
  if (NIJUN) for (let r = 0; r < 14 && out.length < n; r++) for (let c = 0; c < 22 && out.length < n; c++) { const bk = 8 - (c >> 1) * 1.6; miru((c % 2 ? 1 : -1) * (4.5 + r * 1.6), bk); }
  return out;
}
const AT = [1.5, 5, 12];
export function k1886Tick(rt) {
  const i = rt._k86i || 0;
  if (i >= AT.length || rt.t < AT[i]) return;
  rt._k86i = i + 1;
  if (rt.over || !rt.player?.u?.alive || rt.t > AT[2] + 20) return;
  try { k1886Kumi(rt); } catch (e) { console.error(e); }
}
