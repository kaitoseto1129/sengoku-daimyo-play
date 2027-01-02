// 家の編を濃くする共通の部品（kaito 12/14「織田・豊臣・徳川以外も、濃い戦になってる？ if 含めて」）。
//   軽い型の戦（light_battle.js）は一戦 10〜16KB で、織田・徳川の濃い戦（140KB 余り）より、両軍の名のある備・総大将の本陣・脇の掛け合いが一桁薄かった。
//   戦ごとの表（DENSE[id]）を一つ書けば、light_battle.js が次の三つを足す。表の無い戦は何も変わらない。?hd=0 で前のまま。
//   ① 備（u）：名のある備を、布陣の表（fujin_layout.js の FUJIN[id].rows）へ戦の始めに足す。並べるのは fujin_place.js（人数の上限・遠い備の取っておき・
//      近づけば本物の兵＝重さは今のまま）。置き場は座標で書かず、役（本陣・二陣・翼・後詰・打ち合い）から戦場の形で決める：
//      味方の真ん中（本人の出る所・味方の備・味方の表の行）と敵の真ん中（はじめの段の敵の出所・敵の表の行）を結ぶ線を前とし、
//        hon＝総大将の本陣（自分の側の奥）・ni＝二陣（奥の左右）・wing＝左右の翼（前の左右の遠く）・ato＝後詰（いちばん奥の左右）・
//        clash＝両軍の組が初めから打ち合う所（前線の左右の遠く。何か所もぶつかる）。
//      置く所は、段の行き先・本人の出る所・段の敵の出所・道・水・急な坂・前からの表の行から離し、動ける広さの内に収める（見つからなければ置かない）。
//   ② 本陣：hon の備の奥に陣幕・馬印・家の幟（使い回しの形。物は数個）。総大将の本陣を史実の側の奥に厚く見せる。
//   ③ 掛け合い（talk）：名のある備（または段の場所）の脇へ本人が来たら、その将たちの史実の掛け合いを一度だけ（同じ時に二つは出さない）。
//   書き方（dense_<家>.js）：
//     DENSE[id] = {
//       u: [[役, 側(0 味方・1 敵), 備の名, 将の名, 旗, 塊の数(既定 2)], …]   clash は [ 'clash', 0, 味方の備, 将, 旗, n, 敵の備, 将, 旗 ]（一行で両軍の組）
//       uma: [味方の馬印, 敵の馬印]（props.js umajirushi の種類・既定 'ogi'）
//       talk: [[備の名の頭 | [x, z], [[誰, 台詞, 秒], …]], …]
//     }
import { FUJIN } from './fujin_layout.js';
import { jinmaku, nobori, umajirushi } from './props.js';
import { isTouch } from './touch.js';
import { DENSE_TAKEDA } from './dense_takeda.js';
import { DENSE_UESUGI } from './dense_uesugi.js';
import { DENSE_IMAGAWA } from './dense_imagawa.js';
import { DENSE_HOJO } from './dense_hojo.js';
import { seenSpot } from './spawn_sight.js';
import { KATA_ON, kataDense, KATA_SO, kataSayu } from './kata_1227.js';   // 12/27 戦の型：?kata1227=1 の時だけ、布陣図の表から名のある備を足す（既定は何も変わらない）

// 12/21 P43（遊んだ人「急に敵が現れ、味方だと思ったら襲われる。急に湧くのをやめて」）：軽い型の戦は段の寄せを出所（fixedSpawn）にそのまま立てるので、
//   本人が段の場所に居ると 20〜30m 先の画面の中に兵の塊が湧いた（waku_scan：d02 箕輪・d04 蒲原・d05 花沢・i04 小豆坂・i05 安城ほか）。
//   出所が本人の 45m 内か画面に見える時は、出所の奥（本人→出所の向き）か横の、本人から 45〜75m・画面に見えない・歩ける・出所との間に塀の無い所に立て、
//   出所を通って段の場所へ歩かせる（b_depth の foeBorn）。置ける所が無い時は今まで通り。?k1221fb=0 で前
const FBOFF = typeof location !== 'undefined' && /[?&]k1221fb=0/.test(location.search);
export function hdFoeBorn(rt, from) {
  const P = rt.player?.u?.pos;
  if (!P || !from || !rt.camera) return null;
  const d0 = Math.hypot(from.x - P.x, from.z - P.z);
  if (d0 >= 45 && !seenSpot(rt, from.x, from.z, 10)) return { x: from.x, z: from.z };   // 見えない所はその場に立てる（共通の湧きの関所で隠して近くで急に見せない・popOk）
  const W = rt.world, A = rt.army;
  try { if (A?.wallBetween && A.wallBetween(P, -1, from)) return null; } catch (e) {}   // 塀の内から打って出る兵は元の出し方のまま（高天神の堂の尾 0→9 になったため）
  const LIM = Math.min(W?.def?.moveLim || rt.def?.moveLim || 1e9, W?.half ? W.half - 4 : 1e9) - 12;
  let dx = from.x - P.x, dz = from.z - P.z, L = Math.hypot(dx, dz);
  if (L < 3) { const c = rt.camera.position; dx = P.x - c.x; dz = P.z - c.z; L = Math.hypot(dx, dz) || 1; }
  dx /= L; dz /= L;
  for (const k of [50, 62, 75]) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    const ca = Math.cos(a), sa = Math.sin(a), vx = dx * ca - dz * sa, vz = dx * sa + dz * ca;
    const q = { x: P.x + vx * k, z: P.z + vz * k };
    if (Math.abs(q.x) > LIM || Math.abs(q.z) > LIM) continue;
    if (W?.walkable?.(q.x, q.z) === false) continue;
    if (seenSpot(rt, q.x, q.z, 10)) continue;
    try { if (A?.wallBetween && A.wallBetween(from, -1, q)) continue; } catch (e) { continue; }
    return q;
  }
  return null;
}

const OFF = typeof location !== 'undefined' && /[?&]hd=0(&|$)/.test(location.search);
export const DENSE = { ...DENSE_TAKEDA, ...DENSE_UESUGI, ...DENSE_IMAGAWA, ...DENSE_HOJO };
const NUM = ['一', '二', '三', '四'];
const SHOFF = typeof location !== 'undefined' && /[?&]hdsh=0(&|$)/.test(location.search);   // 12/21 敵の総大将の影を出さない（前のまま）

// 一行 → fujin_layout の blk と同じ形（塊 nb 個・一塊 200 人の名目）
function row(key, name, lead, side, x, z, nb, facing, flag, fight, stay) {
  return {
    key, name, side, x, z, w: 13 * nb, d: 12, count: 200 * nb, facing, flag, armor: side ? 0x2a2622 : 0x2e2a26, row: name, leaders: [],
    blocks: Array.from({ length: nb }, (_, i) => ({ name: `${name} ${NUM[i]}`, ...(i === 0 && lead ? { lead } : {}) })), ranks: 4,
    blockCount: 200, tN: 6,   // 携帯の重さ（全アカウント最優先）：足す備は一塊を小さく（携帯 6 人・パソコンは 200 の名目＝本物 24）。数を見せるのは幟と名
    // 12/15 決まり（途中で兵を湧かせず開戦から布陣図どおりに並べる・史実で留まった記録の無い備は前へ進める）：足す備は遠く待ちの印（far・tLazy）を付けない。
    //   留まるのは本陣（総大将は動かない）だけ。ほかの備は寄せる（noEngage を付けない）
    noEngage: !!stay, _neHold: false, ...(fight ? { blockMin: 10, blockMax: 18 } : { blockMin: 6, blockMax: 10 }), _hd: true,   // 12/15 高天神（二）：パソコンで足した備が本物の上限を埋め、段の味方（城兵の別手）が立てず任務が終わらなかった。足す備の塊は小さく
  };
}
const foesOf = (s) => [...(s.foes || []), ...(s.waves || []).flatMap((w) => w.foes || []), ...(s.later || []).flatMap((w) => w.foes || []), ...(s.ambush?.foes || [])];
const isPt = (p) => p && typeof p.x === 'number' && typeof p.z === 'number';

// 戦場の形から置き場を決める（戦の始めに一度・rt.world を読むだけ）
function layout(rt, S, D) {
  const T = FUJIN[S.id] || (FUJIN[S.id] = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [] });
  const base = T.rows.filter((r) => !r._hd);
  const W = rt.world, ml = (W.def?.moveLim || S.world?.moveLim || 176) - 22;
  const avg = (L) => (L.length ? { x: L.reduce((t, p) => t + p.x, 0) / L.length, z: L.reduce((t, p) => t + p.z, 0) / L.length } : null);
  const aPts = [S.spawn, ...(S.allies || []).map((a) => a.at), ...base.filter((r) => !r.side).map((r) => r)].filter(isPt);
  const firstFoes = [];
  for (const s of S.steps) { if (s.kind === 'rest') continue; for (const f of foesOf(s)) if (isPt(f.from)) firstFoes.push(f.from); if (firstFoes.length >= 6) break; }
  const bPts = [...firstFoes, ...base.filter((r) => r.side === 1)].filter(isPt);
  const A = avg(aPts) || { x: S.spawn.x, z: S.spawn.z }, E = avg(bPts) || { x: A.x + Math.sin(S.spawn.heading || 0) * 120, z: A.z + Math.cos(S.spawn.heading || 0) * 120 };
  let ux = E.x - A.x, uz = E.z - A.z; const d0 = Math.hypot(ux, uz) || 1; ux /= d0; uz /= d0;
  const vx = -uz, vz = ux, L = Math.max(110, Math.min(ml * 0.9, d0 * 1.2));
  const M = { x: (A.x + E.x) / 2, z: (A.z + E.z) / 2 };
  const P = (o, f, s) => ({ x: o.x + ux * f * L + vx * s * L, z: o.z + uz * f * L + vz * s * L });
  // 避ける所
  const avoid = [];   // [x, z, 半径]
  avoid.push([S.spawn.x, S.spawn.z, 75]);   // 始まりの所の近くに立てると、上限を越えても必ず本物で立つ輪（fujin_place の 50m）に入る
  for (const s of S.steps) { if (isPt(s.at)) avoid.push([s.at.x, s.at.z, 36]); for (const f of foesOf(s)) if (isPt(f.from)) avoid.push([f.from.x, f.from.z, 24]); }
  for (const a of S.allies || []) if (isPt(a.at)) avoid.push([a.at.x, a.at.z, 26]);
  for (const r of base) avoid.push([r.x, r.z, 28]);
  const placed = [];
  // 12/15 高天神（二）：戦わない敵の備が任務の所や味方の近くにあると、味方の隊がそれへ寄って任務の敵を討たず、一つ目の任務が終わらなかった。
  //   戦わない敵の備は、任務の所・味方・始まりの所から 70m より遠くにだけ置く
  const keyPts = [[S.spawn.x, S.spawn.z]];
  for (const s of S.steps) { if (isPt(s.at)) keyPts.push([s.at.x, s.at.z]); for (const f of foesOf(s)) if (isPt(f.from)) keyPts.push([f.from.x, f.from.z]); }
  for (const a of S.allies || []) if (isPt(a.at)) keyPts.push([a.at.x, a.at.z]);
  let farR = 0;
  const okAt = (x, z) => {
    if (Math.abs(x) > ml || Math.abs(z) > ml) return false;
    for (const [ax, az, r] of avoid) if ((x - ax) ** 2 + (z - az) ** 2 < r * r) return false;
    if (farR) for (const [ax, az] of keyPts) if ((x - ax) ** 2 + (z - az) ** 2 < farR * farR) return false;
    for (const p of placed) if ((x - p.x) ** 2 + (z - p.z) ** 2 < 24 * 24) return false;
    for (const [dx, dz] of [[0, 0], [9, 0], [-9, 0], [0, 7], [0, -7]]) {
      const qx = x + dx, qz = z + dz;
      try { if (!W.walkable(qx, qz) || W.onRoad?.(qx, qz) || W.slopeTan(qx, qz) > 0.7) return false; } catch (e) { return false; }
      if (W.waterFootDepthAt) { try { const h = W.heightAt(qx, qz); if (W.waterFootDepthAt(qx, qz, h, h) > 0.2) return false; } catch (e) { /* 水の無い戦 */ } }
    }
    return true;
  };
  const find = (p, pair) => {
    for (let r = 0; r <= 225; r += 15) {
      const n = r ? Math.max(8, Math.round(r / 8)) : 1;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        if (!pair) { if (okAt(x, z)) return { x, z }; continue; }
        const q1 = { x: x - ux * 9, z: z - uz * 9 }, q2 = { x: x + ux * 9, z: z + uz * 9 };
        if (okAt(q1.x, q1.z) && okAt(q2.x, q2.z)) return [q1, q2];   // 二つの組は 18m 離れて向き合う（互いの間は空けない）
      }
    }
    return null;
  };
  const faceA = Math.atan2(ux, uz), faceB = Math.atan2(-ux, -uz);
  // 役ごとの置き場の型（f＝前へ・s＝横へ。L の割合）。同じ役の二つ目からは左右を互い違いに
  const SLOT = {
    hon: [[-0.42, 0]], ni: [[-0.22, 0.38], [-0.22, -0.38]], wing: [[0.12, 0.8], [0.12, -0.8], [0.0, 1.05], [0.0, -1.05]],
    ato: [[-0.7, 0.35], [-0.7, -0.35]], clash: [[0, 0.62], [0, -0.62], [0, 0.98], [0, -0.98], [0.15, 0.4], [0.15, -0.4]],
  };
  // 同じ将を二人立てない：前からの表の行・段の敵と味方の名のある将に居る名は、将を付けず備だけ立てる
  const have = new Set();
  for (const r of base) { for (const n of r.leaders || []) have.add(n); for (const b of r.blocks || []) if (b.lead) have.add(b.lead); }
  const addL = (L) => { for (const q of L || []) if (q?.type === 'busho' && q.o?.name) have.add(q.o.name); };
  for (const a of S.allies || []) addL(a.list);
  for (const s of S.steps) for (const f of foesOf(s)) addL(f.list);
  const names = new Set(base.map((r) => r.name));
  const inBase = (n) => !!n && base.some((r) => r.name && r.name.startsWith(n));
  const L1 = (n) => (n && !have.has(n) ? (have.add(n), n) : null);
  // 12/21：敵の総大将（備の将は近づくまで遠く待ち・段の敵は任務の段で出る）は、本陣に軽い影（座る大将と供の四人・people の軽い作り）を開戦から立て、本物が出たら影を消す（lordTick）
  const whoOf = (q) => { const n = q[3] || String(q[2] || '').split('の')[0]; return q[1] === 1 && n ? n : null; };   // 本物（備の将・段の敵）が場に出るまで影
  const baseHon = [];
  const lords = (rt.flags._hdLords = new Set());
  // 12/15 kaito「置き場所は地形の外に置かない」：表の備が動ける端（moveLim）の外に有ると、兵は端に押し付けられて塊が崩れる。端の内（ml−8）へ寄せて、空いた所に置き直す
  const noClamp = typeof location !== 'undefined' && /[?&]hdcl=0(&|$)/.test(location.search);
  for (const r of noClamp || D.kataOnly ? [] : base) {
    if (Math.abs(r.x) <= ml - 8 && Math.abs(r.z) <= ml - 8) continue;
    const c = { x: Math.max(-(ml - 8), Math.min(ml - 8, r.x)), z: Math.max(-(ml - 8), Math.min(ml - 8, r.z)) };
    const p = find(c) || c;
    r.x = p.x; r.z = p.z; placed.push(p);
  }
  // 12/15 kaito「自分の組は味方の列の中から始める」：始まりの所から一番近い味方の備が遠い（110m 超）か、敵の備の方が近い戦は、
  //   近い味方の備（本陣・旗本でない）を二つ、始まりの所の左右 80m へ寄せる（本人はその備の者として列の中に立つ）
  {
    const sp = S.spawn, dd = (r) => Math.hypot(r.x - sp.x, r.z - sp.z);
    const own = base.filter((r) => !r.side).sort((a, b) => dd(a) - dd(b)), foe = base.filter((r) => r.side === 1);
    const a0 = own.length ? dd(own[0]) : Infinity, e0 = foe.length ? Math.min(...foe.map(dd)) : Infinity;
    if (own.length && (a0 > 110 || e0 < a0) && !D.noSpawnMove && !(typeof location !== 'undefined' && /[?&]hdmv=0(&|$)/.test(location.search))) {
      const mv = own.filter((r) => !/本陣|旗本/.test(r.name || '')).slice(0, 2);
      mv.forEach((r, k) => {
        const s = k ? -1 : 1, c = { x: sp.x + vx * s * 80 - ux * 10, z: sp.z + vz * s * 80 - uz * 10 };
        const p = find(c); if (!p) return;
        r.x = p.x; r.z = p.z; r.facing = faceA; placed.push(p);
      });
    }
  }
  // 12/15 kaito「大将の本陣は空っぽにしない（大将・旗本・幟・馬印）」：表の本陣・旗本の行にも陣幕・馬印・幟を立てる（足す本陣と同じ形）
  for (const r of D.kataOnly ? [] : base) if (/本陣|旗本/.test(r.name || '')) {
    // 12/20：表の本陣・旗本の将を敵の大将として覚える（lordTick）。遠く待ち（far）は外さない（外すと八幡原で一コマ +12%）
    for (const n of r.leaders || []) lords.add(n);
    for (const b of r.blocks || []) if (b.lead) lords.add(b.lead);
    const b = r.side ? -1 : 1;
    const p = find({ x: r.x - ux * b * 18, z: r.z - uz * b * 18 });   // 道・水・崖・任務の所を避けた空いた所だけ（陣幕で道を塞がない）
    const bw = r.side === 1 ? ((r.leaders || [])[0] || (r.blocks || []).find((x) => x.lead)?.lead || String(r.name || '').split('の')[0] || null) : null;   // 12/21 表の敵の本陣も、将が遠く待ちの間は影
    if (p && Math.hypot(p.x - r.x, p.z - r.z) < 60) { placed.push(p); baseHon.push({ x: p.x, z: p.z, side: r.side, flag: r.flag, face: r.side ? faceB : faceA, base: true, who: bw }); }
  }
  // 豊臣編の大軍の場をそのまま使う戦（山中・八王子・小田原・手取川）は、携帯で本物の兵が始めから上限に近いので、携帯では備を足さない（本陣と掛け合いだけ）
  if (D.touchNoRows) {   // 12/15 手取川：パソコンでも足した備が最初の道を塞いだので、大軍の型の戦は端末を問わず備を足さない
    for (let k = T.rows.length - 1; k >= 0; k--) if (T.rows[k]._hd) T.rows.splice(k, 1);
    const out = [];
    for (const q of D.u || []) if (q[0] === 'hon') { const p = find(P(q[1] ? E : A, q[1] ? 0.42 : -0.42, 0)); if (p) { placed.push(p); out.push({ x: p.x, z: p.z, side: q[1], flag: q[4], face: q[1] ? faceB : faceA, who: whoOf(q) }); } }
    return out.concat(baseHon);
  }
  const used = {}, rows = [], hon = baseHon;
  let i = 0;
  for (const q of D.u || []) {
    const [role, side, name, lead, flag, nb = 2] = q;
    const key = `${role}${role === 'clash' ? '' : side}`, k = used[key] = (used[key] || 0) + 1, sl = SLOT[role]?.[(k - 1) % SLOT[role].length];
    if (!sl) continue;
    i++;
    if (role === 'clash' && base.length >= 8) continue;   // 12/15 高天神（二）：表に斬り合う備（K781 の blkF）が既に有る戦は、斬り合いの組を重ねない
    if (role === 'clash') {
      // 12/15 kaito「同じ武将の備を二重にしない」：表に同じ将の備が有れば、その斬り合いの組は足さない
      if (inBase(lead) || inBase(q[7])) continue;
      // 前線の真ん中が城や崖で置けない戦は、両軍の間の線に沿って前後・左右の別の所を試す
      farR = 60;   // 12/15：斬り合う二つの組も任務の所・味方から離す（任務の敵と味方を吸い寄せない）
      let c = find(P(M, sl[0], sl[1]), true);
      for (const [f2, s2] of [[-0.25, sl[1]], [0.25, sl[1]], [-0.25, -sl[1]], [0.25, -sl[1]], [0, sl[1] * 1.5], [-0.4, sl[1] * 1.3]]) { if (c) break; c = find(P(M, f2, s2), true); }
      farR = 0;
      if (!c) { (rt.flags._hdMiss ||= []).push(name); continue; }
      const [, , , , , , bName, bLead, bFlag] = q;
      placed.push(c[0], c[1]);
      rows.push(row(`hd${i}a`, name, L1(lead), 0, c[0].x, c[0].z, nb, faceA, flag, true), row(`hd${i}b`, bName, L1(bLead), 1, c[1].x, c[1].z, nb, faceB, bFlag, true));
      continue;
    }
    // 12/21：敵の総大将の本陣が表に別の名の備で有る戦（将は遠く待ち）は、その備の後ろに陣幕と影だけ立てる
    const hsk = (r) => { if (role !== 'hon' || side !== 1 || !r || hon.some((h) => h.who && h.who === whoOf(q))) return; const p = find({ x: r.x + ux * 18, z: r.z + uz * 18 }); if (p && Math.hypot(p.x - r.x, p.z - r.z) < 60) { placed.push(p); hon.push({ x: p.x, z: p.z, side: 1, flag, face: faceB, who: whoOf(q) }); } };
    if (names.has(name) || names.has(name.replace(/（.*$/, ''))) { hsk(base.find((r) => r.name === name || r.name === name.replace(/（.*$/, ''))); continue; }
    // 12/15 高天神（二）：12/07 の布陣の表（K781）が既に八つ以上の備を持つ戦は、本陣だけを足す（重ねると本物の上限を埋め、段の味方が立てず任務が終わらなかった）
    if (role !== 'hon' && base.length >= 8 && !q.far) continue;
    if (inBase(lead)) { hsk(base.find((r) => r.name && r.name.startsWith(lead))); continue; }   // 同じ将の備が表に有れば足さない（一人の将は一つの隊）
    const o = side ? E : A, f = side ? -sl[0] : sl[0];   // 敵は前と奥が逆
    farR = side ? 70 : 0;
    const p = find(P(o, f, sl[1])); farR = 0;
    if (!p) { (rt.flags._hdMiss ||= []).push(name); continue; }
    placed.push(p);
    rows.push(row(`hd${i}`, name, L1(lead), side, p.x, p.z, nb, side ? faceB : faceA, flag, false, role === 'hon'));
    if (q.far) Object.assign(rows[rows.length - 1], { far: true, tLazy: true, noEngage: true, blockMin: 4, blockMax: 6 });   // 12/27 戦の型（kata_1227.js）：表の厚い戦へ足す備は小さく奥で待つ
    if (role === 'hon') hon.push({ x: p.x - (side ? -ux : ux) * 20, z: p.z - (side ? -uz : uz) * 20, side, flag, face: side ? faceB : faceA, who: whoOf(q) });
  }
  // 12/15：表の rows は差し替えず、その場で足す（布陣の係が始めに握った配列のまま。差し替えると前からの備の状態がずれた）
  for (let k = T.rows.length - 1; k >= 0; k--) if (T.rows[k]._hd) T.rows.splice(k, 1);
  T.rows.push(...rows);
  return hon;
}

// light_battle.js が S に掛ける：setup と update に布陣・本陣・掛け合いを足す（戦の段・兵・勝ち負けには触らない）
export function houseDense(S) {
  const D = !OFF && (KATA_ON ? kataDense(S, DENSE[S.id], FUJIN, foesOf) : DENSE[S.id]);
  if (!D) return S;
  const setup0 = S.setup, update0 = S.update;
  return {
    ...S,
    ...(FBOFF || S.foeBorn || D.kataOnly ? {} : { foeBorn: hdFoeBorn }),
    // 12/14 クラウドか（重さ・八幡原 u05：足した備の将が出る時の一人目の作り 宇佐美 36ms・内藤 56ms）：表の大将を支度で温める狭い版（def.fujinWarm＝2・army_reserve.js）を家の編の全戦に。?k1214hw=0 で前
    fujinWarm: S.fujinWarm ?? (typeof location !== 'undefined' && /[?&]k1214hw=0(&|$)/.test(location.search) ? undefined : 2),
    setup(rt) {
      setup0?.call(this, rt);
      let hon = [];
      try { hon = layout(rt, S, D); } catch (e) { console.warn('house_dense', S.id, e); }
      try {
        const W = rt.world;
        for (const h of hon) {
          rt.scene.add(jinmaku(W, h.x, h.z, 12, 9, 6, { mon: h.flag }));
          rt.scene.add(umajirushi(W, h.x, h.z, h.face, (D.uma || [])[h.side] || 'ogi'));
          for (const [dx, dz] of [[-8, -7], [8, -7], [-8, 7], [8, 7]]) rt.scene.add(nobori(W, h.x + dx, h.z + dz, h.flag, 6));
          if (h.who && !SHOFF && W.addDistantArmy) {
            const hx = h.x + Math.sin(h.face) * 8, hz = h.z + Math.cos(h.face) * 8;   // 陣幕（12×9）の前。中だと幕に隠れて見えない
            const people = [{ k: 'seated', general: 1, x: hx, z: hz, facing: h.face }]
              .concat([[-1.6, 0.6], [1.6, 0.6], [-1, -1.4], [1, -1.4]].map(([dx, dz]) => ({ k: 'samurai', x: hx + dx, z: hz + dz, facing: h.face })));
            const g = W.addDistantArmy({ x: hx, z: hz, w: 6, d: 4, people, facing: h.face, armor: 0x2a2622, flag: h.flag, mon: h.flag, team: 1, kind: 'honjin', seed: 7900 + (rt.flags._hdSh?.length || 0), host: false, farFill: true, sayu: true, fakeNear: 6, fakeStag: 4 });   // 本物だけの戦（noFake）でも、布陣の備（sayu）と同じく描く。近づいても消さない（6m）
            if (g) { if (g.army) { g.army.noWake = true; g.army.lord = h.who; g.army.hdShadow = 1; } (rt.flags._hdSh ||= []).push({ g, who: h.who }); (rt.flags._hdWho ||= new Set()).add(h.who); }
          }
        }
      } catch (e) { /* 置物が無くても戦は進める */ }
      rt.flags._hdT = { done: new Set(), busy: 0 };
    },
    update(rt, dt) {
      if (KATA_SO && !rt.flags._kataSo && (rt.flags._kataSoT = (rt.flags._kataSoT || 0) + dt) > 1.5) { rt.flags._kataSo = 1; try { kataSayu(rt, S, FUJIN); } catch (e) { console.warn('kataSayu', e); } }   // 12/28 戦の型④：?kata1227so=1 の時だけ、布陣図の残りの備を遠くの束に（既定は通らない）
      update0?.call(this, rt, dt);   // 12/15 クラウドか：this を保つ（d05 花沢の update が this.steps を読み 258秒に落ちた）
      talkTick(rt, D);
      lordTick(rt);
    },
  };
}

function placeOf(rt, at) {
  if (Array.isArray(at)) return { x: at[0], z: at[1] };
  for (const g of rt.army?.groups || []) if (g.count && g.name && g.name.startsWith(at)) return g.center?.() || g.anchor;
  for (const r of FUJIN[rt.def?.key]?.rows || FUJIN[rt.def?.id]?.rows || []) if (r.name && r.name.startsWith(at)) return r;
  return null;
}
// 12/20：家の編の敵の総大将（武田信玄・上杉謙信など）は taisho_guard の BIG に無いので、表の本陣の将に oTaisho を付け、
//   足軽と斬り合わず本陣の後ろに構えさせる（大将が前へ出て本陣が空になるのを止める）。一秒に一度、まだ見ていない兵だけ
function lordTick(rt) {
  const Sh = rt.flags._hdSh;
  if (Sh && Sh.length && (rt.t || 0) >= (rt.flags._hdST || 0)) {   // 影：本物の同じ名の将が場に出たら消す（一秒に一度）。温めの見本（army_reserve・gone）は数えない
    rt.flags._hdST = (rt.t || 0) + 1;
    for (let k = Sh.length - 1; k >= 0; k--) {
      const s = Sh[k];
      let real = false;
      for (const g of rt.army?.groups || []) { for (const u of g.units || []) if (u.name === s.who && u.alive && !u.gone && u.team !== rt.player?.u?.team) { real = true; break; } if (real) break; }
      if (real) { s.g.visible = false; if (s.g.army) s.g.army.rout = 1; Sh.splice(k, 1); }
    }
  }
  const L = rt.flags._hdLords;
  if (!L || !L.size || (rt.t || 0) < (rt.flags._hdLT || 0)) return;
  rt.flags._hdLT = (rt.t || 0) + 1;
  for (const g of rt.army?.groups || []) for (const u of g.units || []) {
    if (u._hdL) continue;
    u._hdL = 1;
    if (u.team !== rt.player?.u?.team && u.name && L.has(u.name) && !u.isLord && !u.isTaisho) u.oTaisho = true;
  }
}
function talkTick(rt, D) {
  const T = rt.flags._hdT, me = rt.player?.u;
  if (!T || !me?.alive || !D.talk || rt.flags.ending) return;
  const now = rt.t || 0;
  if (now < T.busy || now < (T.next || 0)) return;
  T.next = now + 0.5;   // 半秒に一度だけ見る
  for (let i = 0; i < D.talk.length; i++) {
    if (T.done.has(i)) continue;
    const [at, say, r = 55] = D.talk[i];
    const c = placeOf(rt, at);
    if (!c || Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > r) continue;
    T.done.add(i);
    let d = 0;
    for (const [who, text, dur = 3.4] of say) { rt.after(d, () => rt.say(who, text, dur)); d += dur + 0.5; }
    T.busy = now + d + 6;
    return;
  }
}
