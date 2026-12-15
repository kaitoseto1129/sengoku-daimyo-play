// ======================================================================
// 四家の編（毛利・島津・長宗我部・伊達 各十五戦）を織田・徳川編の濃さに（kaito 12/14「織田・豊臣・徳川以外も、濃い戦になってる？ if 含めて」）
//   測ると：四家の戦の布陣の表は一戦 6〜10 行・兵の数の合計 2400〜3200（名のある将はほぼ無し）。織田・徳川の濃い戦は 13〜35 行・7600〜12600（姉川・関ヶ原・桶狭間）。
//   ここは各戦の布陣図（docs/fujin/<戦>.md・prototype/tools/fujin_sat_<家>.py）と史料の両軍の名のある備を、表の行として足す（fujin_layout.js の末で deepHouses が FUJIN へ）。
//     ・前の線の両軍の備は向き合って置き、近づけば打ち合う（blkF＝noEngage を外す）。何か所もぶつかる（K781「見渡した左右にも布陣図どおりの軍勢」）
//     ・奥の後備え・総大将の旗本は far/tLazy（携帯は 140m に寄った時に本物で立つ。それまでは同じ場所に軽い描き＝K794 fujin_light.js）
//     ・塊（blocks）の頭に名のある将（lead）。行けば、その将が馬に乗って備の頭にいる
//   座標は戦場の座標（広げた後・段の at と同じ物差し）。本人の道・段の湧き所から 45 以上離す（K798 本人の道の 55m 内に備は置かない）。
//   戦の中の分（本陣の陣幕・水軍の舟・名のある備の脇の掛け合い）は house_deep_rt.js（戦のファイルの deep(id, S)）。
//   ?deep=0 で足さない（見比べ用）
// ======================================================================
import { wideOf } from './field_wide.js';
const S = Math.PI;
// 向き：0＝+z（南）を向く。字で書けるように
const FA = { N: S, S: 0, E: S / 2, W: -S / 2, NE: S * 0.75, NW: -S * 0.75, SE: S / 4, SW: -S / 4 };
const OFF = () => typeof location !== 'undefined' && /[?&]deep=0(&|$)/.test(location.search);

// 一行：[key, 名, 側(0 味方・1 敵), x, z, 塊の数, 向き, 旗, 列の名, 頭の将（名か名の並び）, { far, wait, count, cav, moves }]
//   far：奥で待つ（far/tLazy・寄れば立つ）／wait：持ち場で待つ（noEngage）／既定は前の線＝寄る敵と打ち合う
let BLK = null, FUJ = null;
export function deepHouses(FUJIN, blk, blkF) {
  if (OFF()) return;
  BLK = blk; FUJ = FUJIN;
  for (const [id, D] of Object.entries(DEEP)) {
    if (!D.rows?.length) continue;
    const T = FUJIN[id] || (FUJIN[id] = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [] });
    const k = T.__wide ? 1 : 1 / wideOf(id);   // 足す行は戦場の座標（広げた後）で書く。まだ倍をかけていない表は、末の wideFujin() がかける分を先に割っておく
    const have = new Set(T.rows.map((r) => r.key));
    for (const a of D.rows) {
      const [key, name, side, x, z, nb, face, flag, row, lead, o = {}] = a;
      if (have.has(key)) continue;
      const f = typeof face === 'string' ? FA[face] : face;
      const ex = { ...(o.far ? { far: true, tLazy: true } : {}), ...(o.count ? { count: o.count } : {}), ...(o.cav ? { cav: o.cav, cavKeep: true } : {}), ...(o.moves ? { moves: o.moves } : {}), ...(o.tN ? { tN: o.tN } : {}) };
      const r = (o.far || o.wait ? blk : blkF)(key, name, side, x * k, z * k, nb, f, flag, row, ex);
      const L = lead ? (Array.isArray(lead) ? lead : [lead]) : [];
      L.forEach((nm, i) => { if (r.blocks[i]) { r.blocks[i].lead = nm; r.blocks[i].leadOnce = true; } });
      T.rows.push(r);
      have.add(key);
    }
  }
}

// ---------------------------------------------------------------------
// 戦ごとの表。honjin：[{ x, z, mon, uma?, w?, d?, n? }]・fleet：[{ x, z, n, dir（ラジアン・列の向き）, gap, mon, len, rot }]・
//   talk：[{ near（行の key か [x, z]）, r?, step?（この段の番号から）, lines: [[話す人, 台詞, 秒], …] }]
// ---------------------------------------------------------------------
import { MORI } from './house_deep_mori.js';
import { SHIMAZU } from './house_deep_shimazu.js';
import { CHOSOKABE } from './house_deep_chosokabe.js';
import { DATE } from './house_deep_date.js';
export const DEEP = { ...MORI, ...SHIMAZU, ...CHOSOKABE, ...DATE };

// ---------------------------------------------------------------------
// 12/15 kaito「俺が指摘した事は、ほかの戦もきっとそう。全部の戦に」（docs/status/k1215_all_west.md の「空き向き」）：
//   本人の出る所から八方を見て、その向き（左右二十三度）の四百m 内に布陣の表の行が一つも無ければ、奥の備を一つ置く（far＝寄るまでは軽い描き・寄れば本物）。
//   側は一番近い行の側・向きは相手の側の行の真ん中へ。本人の道（出る所と段の行き先・寄せの出所）から五十五m・ほかの行から六十m 離し、戦場の端から三十m 内。名は「〇〇の奥の備」。
//   戦のファイルの deepDef（house_deep_rt.js）が、段を読んでから一度だけ呼ぶ。?ring=0 で足さない
export function ringRows(id, S) {
  if (OFF() || !BLK || !FUJ || (typeof location !== 'undefined' && /[?&]ring=0(&|$)/.test(location.search))) return 0;
  const T = FUJ[id]; if (!T || !T.rows?.length || T.__ring) return 0;
  T.__ring = true;
  const k = T.__wide ? 1 : 1 / wideOf(id);   // 表の行の座標（倍をかける前なら割る）と戦場の座標を合わせる
  const half = (S.world?.groundHalf || 180) - 30;
  const sp = S.spawn || { x: 0, z: 0 };
  const path = [[sp.x, sp.z]];
  const add = (p) => { if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) path.push([p.x, p.z]); };
  for (const st of S.steps || []) {
    add(st.at);
    for (const f of st.foes || []) add(f.from);
    for (const w of [...(st.waves || []), ...(st.later || [])]) for (const f of w.foes || []) add(f.from);
  }
  for (const g of S.allies || []) add(g.at);
  const rows = T.rows.map((r) => ({ x: r.x / k, z: r.z / k, side: r.side, flag: r.flag }));   // 戦場の座標
  if (!rows.length) return 0;
  const cen = (sd) => { let x = 0, z = 0, n = 0; for (const r of rows) if (r.side === sd) { x += r.x; z += r.z; n++; } return n ? { x: x / n, z: z / n } : null; };
  const C = [cen(0), cen(1)];
  let n = 0;
  for (let i = 0; i < 8; i++) {
    const ang = i * Math.PI / 4;
    const dir = { x: Math.sin(ang), z: Math.cos(ang) };
    // この向きの百五十m 内に行があれば足さない（向きの扇の中だけ数える）
    let has = false;
    for (const r of rows) { const dx = r.x - sp.x, dz = r.z - sp.z, d = Math.hypot(dx, dz); if (d < 400 && d > 1 && (dx * dir.x + dz * dir.z) / d > 0.92) { has = true; break; } }
    if (has) continue;
    // 置く所：出る所から二百六十m（戦場の内に縮める）。道とほかの行から離れるまで内へ寄せる
    let p = null;
    for (let R = Math.min(260, half * 1.3); R >= 90; R -= 20) {
      const x = Math.max(-half, Math.min(half, sp.x + dir.x * R)), z = Math.max(-half, Math.min(half, sp.z + dir.z * R));
      if (path.some(([px, pz]) => Math.hypot(px - x, pz - z) < 55)) continue;
      if (rows.some((r) => Math.hypot(r.x - x, r.z - z) < 60)) continue;
      p = { x, z }; break;
    }
    if (!p) continue;
    let near = null, nd = 1e9;
    for (const r of rows) { const d = Math.hypot(r.x - p.x, r.z - p.z); if (d < nd) { nd = d; near = r; } }
    const side = near.side, foe = C[1 - side] || C[side] || sp;
    const face = Math.atan2(foe.x - p.x, foe.z - p.z);
    const NAMES = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
    const nm = (side ? '敵の' : '味方の') + NAMES[(8 - i + 4) % 8] + 'の奥の備';
    const r = BLK('Rg' + id.slice(0, 3) + i, nm, side, p.x * k, p.z * k, 2, face, near.flag, nm, { far: true, tLazy: true });
    T.rows.push(r); rows.push({ x: p.x, z: p.z, side, flag: near.flag }); n++;
  }
  return n;
}
