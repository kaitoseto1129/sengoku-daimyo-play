// 布陣図の照らし（kaito 12/08「布陣図どおりになっている戦はどれぐらいあるのか。なってなかったら直して」）
//   docs/fujin/<id>.md の史実の表にあるのに、戦の中に居なかった備（docs/status/fujin_match.md の「無い」）を、本物の備として布陣の表の行に足す。
//   データは fujin_fill_data.js（prototype/tools/fujin_fill_build.mjs が照らしの結果から作る。手で直さない）。
//   置き場は座標で持たず、戦の始まりの両軍の真ん中から決める（広げた戦 WIDE_IDS でも同じ）：
//     その側の真ん中から敵の真ん中への向きを前とし、段（先鋒・二線・本陣・後詰）で前後に、同じ段の備は左右へ互い違いに並べる。向きは敵の方。
//   並べるのは fujin_place.js（人数の上限・遠い備を取っておく仕組みはそのまま。重さは変えない）。?fjfill=0 で前のまま。
import { FILL } from './fujin_fill_data.js';
const ON = typeof location === 'undefined' || !/[?&]fjfill=0\b/.test(location.search);
const FS_ON = typeof location === 'undefined' || !/[?&]k1212fs=0\b/.test(location.search);
const SKIP_ON = typeof location === 'undefined' || !/[?&]k830fill=0\b/.test(location.search);
const DEPTH = [30, 10, -28, -52];   // 先鋒・二線・本陣・後詰（敵の方へ m）。段の無い備は −12
function nearOf(rt, T, names, team) {
  if (!names || !names.length) return null;
  let x = 0, z = 0, n = 0;
  for (const u of rt.army.units) if (u.alive && u.name && u.team === team && names.includes(u.name)) { x += u.pos.x; z += u.pos.z; n++; }
  if (!n) for (const g of rt.army.groups || []) if (g.team === team && g.name && names.some((m) => g.name.includes(m)) && g.anchor) { x += g.anchor.x; z += g.anchor.z; n++; }
  if (!n) for (const r of T.rows || []) if ((r.side ? 1 : 0) === team && names.some((m) => String(r.name || '').includes(m) || (r.leaders || []).includes(m))) { x += r.x; z += r.z; n++; }
  return n ? { x: x / n, z: z / n } : null;
}
export function fillRows(rt, T) {
  if (!ON) return [];
  const id = rt.def && (rt.def.key || rt.def.id), F = id && FILL[id];
  if (!F || !F.length) return [];
  const have = new Set(); for (const u of rt.army.units) if (u.alive && u.name) have.add(u.name);
  for (const r of T.rows || []) for (const n of r.leaders || []) have.add(n);
  const cen = (team) => {
    let x = 0, z = 0, n = 0;
    for (const u of rt.army.units) if (u.alive && !u.isPlayer && u.team === team && u.pos) { x += u.pos.x; z += u.pos.z; n++; }
    if (!n) for (const r of T.rows || []) if ((r.side ? 1 : 0) === team) { x += r.x; z += r.z; n++; }
    return n ? { x: x / n, z: z / n } : null;
  };
  const C = [cen(0), cen(1)];
  const lim = (rt.def.moveLim || 176) - 12;
  const slot = {};
  const out = [];
  for (const f of F) {
    if (f.lead && have.has(f.lead)) continue;   // もう居る（後から足した戦の筋の将）
    // 12/09 クラウドす（K830 本能寺 act bot 548秒「行き先があるのに20秒動かない兵」村井貞勝の二条の侍 (-62,58)）：筋で後から別の所に出す将（本能寺の信忠・村井＝二条御所）は、
    //   近い将（信長・蘭丸）の脇＝寺の内に足さない。戦が def.fillSkip に名を書く（?k830fill=0 で前）
    if (f.lead && SKIP_ON && (rt.def.fillSkip || []).includes(f.lead)) continue;
    // 同じ家（紙の同じ側）の見つかった備の真ん中を拠り所に（姉川の徳川は西の岡山・織田の段に混ぜない）。無ければその側の真ん中
    const me = nearOf(rt, T, f.near, f.team) || C[f.team], foe = C[f.team ? 0 : 1];
    if (!me || !foe) continue;
    let dx = foe.x - me.x, dz = foe.z - me.z; const dist = Math.hypot(dx, dz) || 1; dx /= dist; dz /= dist;
    const dep = Math.min(f.rank == null ? -12 : DEPTH[f.rank], dist * 0.3);
    const sk = `${f.team}_${(f.near || []).join()}`, k = (slot[sk] = (slot[sk] ?? -1) + 1), side = (k % 2 ? -1 : 1) * (28 + Math.floor(k / 2) * 30);
    let x = me.x + dx * dep + dz * side, z = me.z + dz * dep - dx * side;
    x = Math.max(-lim, Math.min(lim, x)); z = Math.max(-lim, Math.min(lim, z));
    const same = (T.rows || []).find((r) => (r.side ? 1 : 0) === f.team && r.flag);
    out.push({ key: `fjF_${id}_${out.length}`, name: f.name, side: f.team, x, z, w: 26, d: 14, count: f.count, facing: Math.atan2(dx, dz),
      flag: f.flag || same?.flag, armor: same?.armor ?? (f.team ? 0x2a2622 : 0x2e2a26), row: f.row, leaders: f.lead && !(SKIP_ON && (rt.def.fillNoLead || []).includes(f.lead)) ? [f.lead] : [],   // 12/12 クラウド 長久手の持ち主：def.fillNoLead＝行の兵は足すが、筋で後から別の所に出す将は立てない（同じ名の将が二人になる）。無い戦は前のまま
      noEngage: f.rank != null && f.rank >= 2, _fjFill: true,
      // 12/12 クラウド 小牧の持ち主（act bot 0610 371秒★★：足した『池田恒興の岩崎山』二十人が本人を追う共通の付き従い（fujin_place.js の百二十m より離れたら五十五m 後ろへ）で
      //   楽田の前から二重堀の砦の柵 (-78,-14) へ寄り、柵に阻まれ一点に重なり止まった）：戦が def.fillStayPut(f) で真を返す備は持ち場で待つ（stayPut）。無い戦は前のまま・?k1212fs=0 で前
      ...(FS_ON && rt.def.fillStayPut?.(f) ? { stayPut: true } : null) });
  }
  return out;
}
