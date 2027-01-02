// ======================================================================
// 縄張りの書き方（castle_plan.js）… docs/castle-design.md 6章
// 城一つを「曲輪（段）・虎口・道・堀・櫓」のデータで書き、そこから
// 地形の高さ（曲輪を平らに・縁を切岸に）・塀と門・床（floors.js）・兵の置き場を組み立てる。
// C2（攻城）で「曲輪の段の差」（堀 plan.hori の窪みを高さに混ぜる）と
// 「虎口の曲がり」（plan.koguchi の gate・kind から、枡形・門を castle_parts.js で実際に建てる）を足した。
// 門・櫓を建てるのは o.buildGates／o.buildTowers を渡した時だけ（既定 false。稲葉山・木ノ芽峠は
// 自分で手置きしているので、今まで通り何も増えない＝後方互換）。
// ======================================================================
import { t7on } from './t7_flag.js';
import { wallLine } from './bhelp.js';
import { setCastleMask } from './castle_mask.js';
import { denseCastle } from './castle_bldg.js';
import { castleBoardFence, palisade, dobei, ishigaki, sakamogi, dorui, makeSimpleBatch, finalizeSimpleBatch, makeKitBatch, finalizeKitBatch, kuruwaBldg, nobori, SOLIDS, solidSeg } from './props.js';
import { addDeck, groundAt } from './floors.js';
import { makePerchGuards } from './perch.js';
import { placeFromSpots, patchGunCover } from './taketaba.js';
import { placeLadder } from './siege_ladder.js';
import { hashigo } from './props.js';
import {
  kabukiGate, yaguraGate, ironGate, masugata, sumiyaguraTower, monomi,
  horiboriHeight, mizubori, tategoriWalls, goten,
} from './castle_parts.js';
import { tenshu } from './props.js';
import { NAKA, nakaFind, nakaGuide } from './naka.js';
import { makeInteriorGuards } from './shironaka.js';
import { S as SETTINGS } from './settings.js';
import { seatTenshuB, noTen } from './hon_tenshu.js';
import { addSite } from './map_sites.js';
import { softSteps } from './setup_steps.js';
import { drainSteps } from './setup_steps.js';
import { finalizeKitBatchK, finalizeSimpleBatchK } from './props.js';
import { gotenK, masugataK } from './castle_parts.js';
import { denseCastleK } from './castle_bldg.js';
import { wallLineK } from './bhelp.js';
const tagCastleWall = (a) => { for (const s of a) s.castleWall = true; return a; };   // K826：曲輪の塀の印

// 点が多角形の内かどうか（点は [x,z] の並び）
//   囲みの箱の外の点は数えずに外と答える（答えは同じ。地面の色・木の濃さで毎点すべての曲輪を回っていた。K214・11/18）
const _polyBox = new WeakMap();
// 12/30 K1975（?k1975=1・既定切）：曲輪の縁の土塁を史実の寸法へ寄せる（docs/specs/shiro_tsukuri_shiryou_1230.md ⑧）。
//   既定の土塁 1.3m → 1.8m（人の背丈より高い＝隠れる壁。西股『土の城指南』）。内の坂は登れる急さ（tan 0.59＝今の既定と同じ）を保つ長さに延ばす
//   （今の 2.2m のままだと 1.8m で tan 0.82 になり climbTan 0.70 を越えて武者走りに上がれない）。書いた k.dorui の高さはそのまま。
const K1975 = typeof location !== 'undefined' && /[?&]k1975=1(&|$)/.test(location.search || '');
const F75GUARD = typeof location !== 'undefined' && /[?&]f75guard=1(&|$)/.test(location.search || '');   // 12/26 F75：既定切

export function inPoly(poly, x, z) {
  let b = _polyBox.get(poly);
  if (!b || b.n !== poly.length) {
    b = { n: poly.length, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
    for (const [px, pz] of poly) { if (px < b.x0) b.x0 = px; if (px > b.x1) b.x1 = px; if (pz < b.z0) b.z0 = pz; if (pz > b.z1) b.z1 = pz; }
    _polyBox.set(poly, b);
  }
  if (z < b.z0 || z > b.z1 || x < b.x0 || x > b.x1 + 1e-6) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    const hit = (zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi + 1e-9) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}
// 点から多角形の縁までの最短距離（内外を問わない）
function distToPoly(poly, x, z) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) best = d;
  }
  return best;
}
export function polyCenter(poly) {
  let x = 0, z = 0;
  for (const [px, pz] of poly) { x += px; z += pz; }
  return { x: x / poly.length, z: z / poly.length };
}

// 高さの関数を作る：baseFn(x,z) の地形に、曲輪ごとの平らな段と切岸（急な縁）を重ねる
// 奥（level の高い）曲輪ほど勝つ（二つの曲輪が重なって見えても、高い方を採る）
// k.level は数でも関数（baseFn）=>数でもよい（DEM などで baseFn を差し替えても、曲輪の高さが追随する）
// 12/25 K168（七尾 段14：城より高い山肌に掘り込んだ曲輪で、塀の外の地面が塀の天端より高く、塀に押し戻された馬が塀の上を歩いた）：
//   plan.cutBank の城は、曲輪の外の地面を塀の際 2.2m は曲輪の段の高さまで、その先は登れる緩さ（0.65）の切り通しまで削る（低い側は変えない）。?heiue=0 で前
const HEIUE = !(typeof location !== 'undefined' && /[?&]heiue=0(&|$)/.test(location.search));
const BANK_FLAT = 2.2, BANK_RISE = 0.65, BANK_REACH = 20;
export function heightOf(plan, baseFn, edgeW = 3.2) {
  const cut = HEIUE && !!plan.cutBank;
  const kk = plan.kuruwa
    .map((k) => ({ ...k, level: typeof k.level === 'function' ? k.level(baseFn) : k.level }))
    .sort((a, b) => a.level - b.level);   // 低い順に重ね、高い段を上から被せる
  const gates = (plan.koguchi || []).filter((g) => g.at).map((g) => g.at);
  // 指定した城だけ、木戸の前後を切り通しにする。柵の外の切岸は残す。
  const gateSlope = plan.gateSlope || 0;
  const mouths = gateSlope ? (plan.koguchi || []).filter(g => g.at).map(g => ({
    x: g.at[0], z: g.at[1], c: Math.cos(g.rot || 0), s: Math.sin(g.rot || 0), hw: (g.w || 4.4) / 2,
  })) : [];
  // 土塁（kaito 10/2「土塁が低く無い」）：土の塀・柵の曲輪は、縁に高さ k.dorui（既定 1.3m）の土の土手を盛る。
  // 頂（幅 0.8m の武者走り）に塀・柵が乗り、内へ 2.2m で曲輪の床へ下りる。外の切岸も同じだけ持ち上げる。
  // 門（虎口）と口（gapAt）の 5m 内は盛らない（通り道）。石垣の曲輪・k.dorui === 0 は盛らない
  for (const k of kk) {
    k.bank = (k.wall === 'dobei' || k.wall === 'saku' || k.wall === 'palisade') && !k.stone ? (k.dorui ?? (K1975 ? 1.8 : 1.3)) : 0;
    k.bankRun = K1975 ? Math.max(2.2, k.bank / 0.59) : 2.2;   // 内の坂の長さ（武者走り 0.8m の内）
    k.bankOut = K1975 ? Math.max(1.4, k.bank * 1.4 / 1.3) : 1.4;   // 外の法の長さ（高くしても今の急さのまま。急にすると武者走りの縁が歩けなくなった＝大河内 2 辺）
    if ((K1975 || globalThis.__k1975probe) && k.bank) { const c = globalThis.__k1975 || (globalThis.__k1975 = { kuruwa: 0, def: 0, run: [] }); c.kuruwa++; if (k.dorui == null) c.def++; c.run.push(+k.bankRun.toFixed(2)); (c.kk || (c.kk = [])).push(k); }
    k.mouths = [...gates, ...(k.gapAt ? (Array.isArray(k.gapAt[0]) ? k.gapAt : [k.gapAt]) : []), ...(k.bankOff || [])];   // bankOff：口は開けずに土塁だけ盛らない所（鉢形の角馬出の堀の縁・01/02）
    k.slopes = mouths.filter(g => distToPoly(k.poly, g.x, g.z) < .1);
  }
  const bankAt = (k, x, z) => {
    let m = 1;
    for (const [gx, gz] of k.mouths) { const dd = Math.hypot(gx - x, gz - z); if (dd < 7) m = Math.min(m, Math.max(0, (dd - 4.5) / 2.5)); }
    return k.bank * m;
  };
  // 曲輪の外枠（縁の坂・門の切り通しの幅を足した箱）。箱の外の点は、内でもなく縁の坂にも門にも掛からないので、その曲輪は何も変えない。
  //   同じ高さのまま、地形の頂点ごとに全部の曲輪の多角形を調べない（岩村の組立てで約0.6秒。11/17 K214）
  const reach = Math.max(edgeW, gateSlope || 0, 3, cut ? BANK_REACH : 0) + 0.5;
  for (const k of kk) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [px, pz] of k.poly) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz; }
    k.box = { x0: x0 - reach, x1: x1 + reach, z0: z0 - reach, z1: z1 + reach };
  }
  return (x, z, h0) => {
    let h = h0 != null ? h0 : baseFn(x, z), within = false;
    for (const k of kk) {
      if (x < k.box.x0 || x > k.box.x1 || z < k.box.z0 || z > k.box.z1) continue;
      const inside = inPoly(k.poly, x, z);
      if (inside) within = true;
      const d = distToPoly(k.poly, x, z);
      const lvl = k.stone ? k.level - 0.2 : k.level;   // 石垣の曲輪は 0.2 低く作り、床（deck）で本当の高さにする
      let mouth = 0, along = Infinity;
      if (gateSlope && d < gateSlope) for (const g of k.slopes) {
        // この曲輪の縁にある門だけ。近い別の曲輪の門で土手を削らない。
        const dx = x - g.x, dz = z - g.z;
        if (Math.abs(dx * g.s + dz * g.c) > gateSlope) continue;
        const side = Math.abs(dx * g.c - dz * g.s);
        mouth = Math.max(mouth, Math.max(0, Math.min(1, (g.hw + 1.2 - side) / 1.2)));
        if (k.gateAlong) along = Math.min(along, Math.abs(dx * g.s + dz * g.c));   // 床を切り欠いた曲輪（鉢形の角馬出）：坂は近い縁でなく門からの奥行きで決める（切り欠きの縁を門の縁と取り違え 0.6m の段が出た）
      }
      // 木戸の外で切り通しの範囲を出る時も、元の切岸へ滑らかに戻す。
      if (plan.continuousEdges && !inside && mouth) {
        const fade = 1 - d / gateSlope;
        mouth *= fade * fade * (3 - 2 * fade);
      }
      if (mouth) {
        // 以前は縁の直前と直後で高さが跳ね、開いた木戸でも足が止まった。
        // 内外を同じ坂でつなぐ。曲輪を重ねても境目の高さは連続する。
        const dg = along < Infinity ? along : d, t = (1 + (inside ? dg : -dg) / gateSlope) / 2;
        const graded = h + (lvl - h) * t;
        // 連続する切岸では、木戸脇にも外側だけ低い段を重ねない。
        const original = inside ? lvl : h * (d / edgeW) + (lvl - (plan.continuousEdges ? 0 : edgeW * .9)) * (1 - d / edgeW);
        h = (inside || d < edgeW ? original : h) * (1 - mouth) + graded * mouth;
        continue;
      }
      if (inside) {
        h = lvl;   // 曲輪の中は平ら
        if (k.bank && d < 0.8 + k.bankRun) h += bankAt(k, x, z) * Math.min(1, Math.max(0, (0.8 + k.bankRun - d) / k.bankRun));
      } else if (d < edgeW) {
        const w = 1 - d / edgeW;   // 外側でも縁に近ければ、切岸の下り坂へ寄せる
        const blend = h * (1 - w) + (lvl - (plan.continuousEdges ? 0 : edgeW * 0.9)) * w;
        // 石垣の曲輪：縁のすぐ外で地面を急に落とす（石の面が切岸の土に埋もれず、下の地面から立ち上がって見える）。
        // 門（虎口）の 7m 内は今まで通りの坂（上り口）にする
        if ((k.stone || k.wall === 'ishigaki') && !gates.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 7)) h = Math.max(h, Math.min(blend, lvl - 0.3 - d * 6));
        else h = blend + (k.bank ? bankAt(k, x, z) * Math.max(0, 1 - d / k.bankOut) : 0);
      }
    }
    // 切り通し（K168）：曲輪の外だけ。塀の無い曲輪と、堀の底など元々低い所は変わらない
    if (cut && !within) for (const k of kk) {
      if (!k.wall || x < k.box.x0 || x > k.box.x1 || z < k.box.z0 || z > k.box.z1 || h <= k.level) continue;
      const cap = k.level + Math.max(0, distToPoly(k.poly, x, z) - BANK_FLAT) * BANK_RISE;
      if (h > cap) h = cap;
    }
    return h;
  };
}

// 虎口の口の幅（kaito 10/1「四方を切れ目なく」）：gapAt の近く（8m 以内）の門の幅だけを開ける。
// 枡形（kind 'masu'）は枡形の塀が口を囲うので、今まで通り辺を丸ごと開ける（null）。門の無い口は k.gapW（既定 5m）
function gapWidthAt(plan, k, gp) {
  let best = null, bd = 8;
  for (const g of (plan && plan.koguchi) || []) {
    if (!g.at) continue;
    const d = Math.hypot(g.at[0] - gp[0], g.at[1] - gp[1]);
    if (d < bd) { bd = d; best = g; }
  }
  // K666（kaito 11/25「城とか砦系はこういう隙間がないか全部チェック」）：前は枡形の辺を丸ごと開け、佐和山の大手の東の辺（52m）が枡形の囲いの外で
  //   すっぽり空いていた。枡形の囲いが曲輪の内にある時は、囲いの前の幅（一辺 size×2）だけを開け、辺の塀を囲いの角まで延ばす（一の門と囲いの角の間は gate_fill.js の袖塀）
  if (best && best.kind === 'masu') {
    const hs = best.size ?? 4.5, r = best.rot ?? 0, cx = best.at[0] - Math.sin(r) * hs, cz = best.at[1] - Math.cos(r) * hs;
    return k.poly && k.poly.length >= 3 && inPoly(k.poly, cx, cz) ? hs * 2 + 0.2 : null;
  }
  // 渡櫓は通り道の両脇に二・八メートルずつの台を持つ。塀を台と外階段へ重ねない。
  if (best) return (best.w ?? best.w1 ?? 4.4) + (best.gate === 'yagura' || best.gate === 'tetsu' ? 5.6 : .3);
  return k.gapW ?? 5;
}

// 曲輪の縁を、口の所だけ短く切った点の並びと、口になる辺の番号にする。
// 前は口のある辺を丸ごと抜いていたので、長い辺では門の脇に何十 m も穴が開き、塀の外から回り込めた（kaito 10/1）
function splitGaps(plan, k, poly, gapPts) {
  const cuts = poly.map(() => []);   // 辺ごとの [t0, t1]（'all' は辺を丸ごと）
  for (const gp of gapPts) {
    let best = Infinity, bi = -1;
    // 稲葉山の交点には辺番号がある。長い辺の端を隣の短い辺へ取り違えない。
    if (plan?.exactGapEdges && Number.isInteger(gp.edge) && gp.edge >= 0 && gp.edge < poly.length) bi = gp.edge;
    if (bi < 0) for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      const mx = (poly[i][0] + poly[j][0]) / 2, mz = (poly[i][1] + poly[j][1]) / 2;
      const d = Math.hypot(mx - gp[0], mz - gp[1]);
      if (d < best) { best = d; bi = i; }
    }
    if (bi < 0) continue;
    const w = gapWidthAt(plan, k, gp);
    const [ax, az] = poly[bi], [bx, bz] = poly[(bi + 1) % poly.length];
    const len = Math.hypot(bx - ax, bz - az) || 1e-6;
    if (w == null || w >= len - 1) { cuts[bi].push('all'); continue; }
    const t = Math.max(0, Math.min(1, ((gp[0] - ax) * (bx - ax) + (gp[1] - az) * (bz - az)) / (len * len)));
    const h = w / 2 / len;
    cuts[bi].push([Math.max(0, t - h), Math.min(1, t + h)]);
  }
  const pts = [], gaps = [];
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    pts.push(poly[i]);
    if (cuts[i].includes('all')) { gaps.push(pts.length - 1); continue; }
    let iv = cuts[i].sort((p, q) => p[0] - q[0]);
    if (plan?.exactGapEdges) {
      // 同じ辺の口が重なる時、間に逆向きの短い柵を残さない。
      const merged = [];
      for (const cut of iv) {
        const last = merged[merged.length - 1];
        if (last && cut[0] <= last[1]) last[1] = Math.max(last[1], cut[1]);
        else merged.push([...cut]);
      }
      iv = merged;
    }
    for (const [t0, t1] of iv) {
      if (t0 > 0.001) pts.push([ax + (bx - ax) * t0, az + (bz - az) * t0]);
      gaps.push(pts.length - 1);
      if (t1 < 0.999) pts.push([ax + (bx - ax) * t1, az + (bz - az) * t1]);
    }
  }
  return { pts, gaps };
}

// 曲輪の縁に塀を作る（gapAt があれば、そこを避けて切る＝虎口の口）
function buildKuruwaWall(...a) { return drainSteps(buildKuruwaWallK(...a)); }
function* buildKuruwaWallK(rt, k, batch, plan, share, lvl = null) {
  if (!k.wall) return [];
  const earth = !k.stone && k.wall !== 'ishigaki' && (plan.year ?? 1575) <= 1582 && plan.name !== '安土城';
  // 明示した曲輪だけ透ける木柵にする。指定のない戦の板塀は従来のまま。
  const board = earth && !(k.wallOpt?.openFence);
  // 戦ごとの囲いを優先し、未指定の城では透ける木柵と板塀の選び分けを保つ。
  const mesh = k.wallMesh || (earth ? (board ? castleBoardFence : palisade) : k.wall === 'ishigaki' ? null : k.wall === 'dobei' ? dobei : palisade);
  // wallPoly：地形（k.poly）は変えず、塀・柵の置き場だけを変える曲輪（大河内の角。見た目と当たりは同じ線）
  const poly = k.wallPoly || k.poly;
  // gapAt は一点でも、並び（喰違いのように二か所＝入口と出口）でもよい
  yield 1; const gapPts = k.gapAt ? (Array.isArray(k.gapAt[0]) ? k.gapAt : [k.gapAt]) : [];
  const gapIdx = gapPts.map((gp) => {
    let best = Infinity, bi = -1;
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      const mx = (poly[i][0] + poly[j][0]) / 2, mz = (poly[i][1] + poly[j][1]) / 2;
      const d = Math.hypot(mx - gp[0], mz - gp[1]);
      if (d < best) { best = d; bi = i; }
    }
    return bi;
  }).filter((i) => i >= 0);
  yield 1; if (k.wall === 'ishigaki') {
    const start = gapIdx.length ? (gapIdx[0] + 1) % poly.length : 0;
    let pts = [...poly.slice(start), ...poly.slice(0, start), poly[start]];
    // 口のある辺は、口の前後を空ける（張り出した石垣が門の前を塞がないように。口の所は切岸の坂が上り口）。
    // K665（kaito 11/25 伏見の大手「こういう隙間とかおかしい」）：前は門があっても前後 6m を切り、薬医門（幅5）の柱と石垣・塀の端の間が
    //   3m あまり空いて外が見えた。門のある口は、門の柱（櫓門は脇の台）の外の端までだけ切る（通れる幅は門の幅のまま変わらない）
    const rOf = (gp) => gateHalfAt(plan, gp) ?? 6;
    if (gapPts.length) pts = cutRing(poly, gapPts[0], rOf(gapPts[0])) || pts;
    // plan.stoneAllGaps：口が二つ以上ある曲輪は、全部の口で石垣と塀を切る（前は一つ目の口だけ切り、二つ目の口の上に塀が続いて、兵がその塀を抜けて通った。伏見城の関所 2）
    yield 1; const pieces = plan.stoneAllGaps && gapPts.length > 1 ? cutRingAll(poly, gapPts, gapPts.map(rOf)) : null;
    const cutGaps = pieces && pieces.length ? gapPts : gapPts.slice(0, 1);
    const ms = pieces && pieces.length ? pieces.flatMap((q) => stoneRing(rt, k, plan, poly, q, batch)) : (yield* stoneRingK(rt, k, plan, poly, pts, batch));
    sodeBei(rt, k, plan, poly, cutGaps, batch);
    return ms;
  }
  return (yield* otherWallK(rt, k, batch, plan, share, lvl, poly, gapPts, earth, board, mesh));
}

// K665：口 gp の近く（8m 内）に門があれば、門の柱（櫓門は脇の台）の外の端までの半幅を返す。門の無い口・枡形は null
function gateHalfAt(plan, gp) {
  let best = null, bd = 8;
  for (const g of (plan && plan.koguchi) || []) {
    if (!g.at || !g.gate) continue;
    const d = Math.hypot(g.at[0] - gp[0], g.at[1] - gp[1]);
    if (d < bd) { bd = d; best = g; }
  }
  if (!best || best.kind === 'masu') return null;
  const last = Array.isArray(best.gate) ? best.gate[best.gate.length - 1] : best.gate;
  const w = best.w ?? 5;
  return last === 'yagura' || last === 'tetsu' ? w / 2 + 2.8 : w / 2 + 0.45;
}

// K665 袖塀：石垣の上の土塀は縁から 1.9m 外に建ち、門は縁の線に建つ。その間を、門の柱から塀の端まで短い土塀で結ぶ
// （石垣の天端の石敷きの上。門の柱の外なので通れる幅は変わらない）
function sodeBei(rt, k, plan, poly, gaps, batch) {
  const c = polyCenter(poly), lvlTop = rt.world.heightAt(c.x, c.z) + 0.3;
  for (const gp of gaps) {
    const half = gateHalfAt(plan, gp);
    if (half == null) continue;
    let bi = -1, bd = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const d = segDist(gp[0], gp[1], a[0], a[1], b[0], b[1]);
      if (d < bd) { bd = d; bi = i; }
    }
    if (bi < 0) continue;
    const a = poly[bi], b = poly[(bi + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    let nx = -tz, nz = tx;
    if (nx * (gp[0] - c.x) + nz * (gp[1] - c.z) < 0) { nx = -nx; nz = -nz; }
    for (const sd of [-1, 1]) {
      const px = gp[0] + tx * sd * half, pz = gp[1] + tz * sd * half;
      const ex = px + nx * 1.9, ez = pz + nz * 1.9;
      // K666：門の柱の足もとが天端より下がる所（岐阜の西）は、塀の土台が地面から浮かない高さまで下げる
      const baseY = Math.min(lvlTop - 0.05, rt.world.heightAt(px, pz) + 0.3);
      if (itaHei(plan)) castleBoardFence(flatWorld(baseY), [px, pz, ex, ez], { batch });
      else dobei(rt.world, [px, pz, ex, ez], { batch, baseY, shikkui: true });
      if (plan.stoneSolid) Object.assign(solidSeg(px, pz, ex, ez, 0.35), { yTop: lvlTop + 2.2, playerOnly: plan.stoneSolid === 'player' });
    }
  }
}

// 石垣の一続き（開いた並び pts）と、その上の土塀。plan.stoneSolid なら塀の線に当たりを置く（石垣の上の塀を抜けて歩けた。伏見城の関所 2）
// 12/31 クラウドせ K1756-112（八王子 文句15「御主殿の塀が白い漆喰に瓦の立派な塀＝江戸の屋敷」）：plan.stoneHei 'ita' の城は、石垣の天端の塀を
//   漆喰と瓦の土塀でなく土の城と同じ板塀（castleBoardFence・狭間つき）にする（北条の山城・発掘で塀の姿は確かでなく板塀を基に）。
//   足もとは天端の高さに決め打ち（板塀は地面の高さを world.heightAt で読むので、平らな高さだけを返す物を渡す）。?k1231hei=0 で前
const K1231HEI_OFF = typeof location !== 'undefined' && /[?&]k1231hei=0(&|$)/.test(location.search);
const itaHei = (plan) => !K1231HEI_OFF && plan.stoneHei === 'ita';
const flatWorld = (y) => ({ heightAt: () => y });
function stoneRing(...a) { return drainSteps(stoneRingK(...a)); }
function* stoneRingK(rt, k, plan, poly, pts, batch) {
  {
    // 石の面を外へ向ける：ishigaki() は進む向きの左手を外とするので、多角形の巻きの向きに合わせて out を選ぶ
    // （前は高遠の本丸のような巻きで石の面が内を向き、外からは石の背の平たい段しか見えなかった）
    const c = polyCenter(poly);
    const [p0x, p0z] = pts[0], [p1x, p1z] = pts[1];
    const out = (-(p1z - p0z)) * ((p0x + p1x) / 2 - c.x) + (p1x - p0x) * ((p0z + p1z) / 2 - c.z) >= 0 ? 1 : -1;
    // 本物の石垣の曲輪（安土のころの野面積み）は高さ 4〜7m。切岸の下まで石で覆う。
    // 中・高は天端を低く（0.3m）して、その上に土塀（狭間・控柱）を載せる＝石垣の上の塀。低は石の天端だけ（1.4m）
    // 地形の網は 2.5m ごとなので、切岸を縁で垂直に落としても網の上では坂に均され、石の面の下半分が土に埋もれる。
    // そこで石垣は縁から PUSH m 外へ張り出して積み（均された坂より外）、縁との間は天端の石敷きで上から塞ぐ
    const withHei = true;
    // 天端の高さは曲輪の中の地面から取る（戦によっては世界の高さが別の下地で作られ、計算した level とずれる＝岩村で石垣が床より 4m 高かった）
    yield 1; const PUSH = 2.6, lvlTop = rt.world.heightAt(c.x, c.z) + (withHei ? 0.3 : 1.4);
    const pp = offsetPoly(pts, out * PUSH);
    // 11/18 クラウドす（伏見の旅の紙 悪い所3【難】）：手で積む石垣の反りを 0.22→0.45 に。買った部品の石垣（Base_H*_Straight）は高さの約半分だけ足もとが外へ出る
    //   （H4 で足もと 1.9m）のに、手積みは四分の一ほどで、部品の届かない遠くの石垣が垂直の箱に見えた。面の数は同じ（張り出しの式の係数だけ）
    const m = ishigaki(rt.world, pp, { topY: lvlTop, capIn: PUSH + 0.2, lean: 0.45, minH: 3.4, maxH: 7, out, batch, scene: rt.scene, big: withHei ? 1.2 : 1.5 });   // 低は石を大きく粗く（数を 1/3 に）。高も少し大きな石（城一つで九十万面あった）
    yield 1; if (!m.isBatchedPart) rt.scene.add(m);
    // K666（kaito 11/25「城とか砦系はこういう隙間がないか全部チェック」）：前は辺ごとに 0.7m 内へずらしただけで、角で隣の辺の塀と
    //   0.7m 離れ、曲輪の角ごとに塀の切れ目が空いていた（伏見・佐和山など）。内へずらした線を角で交わる所まで延ばす（offsetPoly の継ぎ）
    const qq = withHei ? offsetPoly(pp, -out * 0.7) : null;
    if (withHei) for (let i = 0; i < pp.length - 1; i++) {
      yield 1; const len = Math.hypot(pp[i + 1][0] - pp[i][0], pp[i + 1][1] - pp[i][1]);
      if (len < 1) continue;
      // 石垣の天端の外の縁から 0.7m 内に土塀を建てる（塀の足もとは天端の石敷きの上）
      const [ax, az] = qq[i], [bx, bz] = qq[i + 1];
      if (itaHei(plan)) castleBoardFence(flatWorld(lvlTop - 0.05), [ax, az, bx, bz], { batch, boardRailsSide: -out });
      else dobei(rt.world, [ax, az, bx, bz], { hikae: -out, batch, baseY: lvlTop - 0.05, shikkui: true });
      if (plan.stoneSolid) Object.assign(solidSeg(ax, az, bx, bz, 0.35), { yTop: lvlTop + 2.2, playerOnly: plan.stoneSolid === 'player' });
    }
    return [m];
  }
}

function otherWall(...a) { return drainSteps(otherWallK(...a)); }
function* otherWallK(rt, k, batch, plan, share, lvl, poly, gapPts, earth, board, mesh) {
  // segLen: 999 で「多角形の一辺＝一つの壁」に（ringWall と同じやり方）。口は門の幅だけを切った短い辺にする
  const sp = splitGaps(plan, k, poly, gapPts);
  if (!k.stone && !plan.terrainBanks) {
    const bank = makeSimpleBatch(), c = polyCenter(poly);
    for (let i = 0; i < sp.pts.length; i++) {
      yield 1; if (sp.gaps.includes(i)) continue;
      const [ax, az] = sp.pts[i], [bx, bz] = sp.pts[(i + 1) % sp.pts.length];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < .2) continue;
      const side = (-(bz - az)) * ((ax + bx) / 2 - c.x) + (bx - ax) * ((az + bz) / 2 - c.z) >= 0 ? 1 : -1;
      dorui(rt.world, [ax, az, bx, bz], -(bz - az) / len * side, (bx - ax) / len * side, { w: k.slope ?? 3.2, surfaceOnly: true, batch: bank });
    }
    yield 1; yield* finalizeSimpleBatchK(rt, bank);
  }
  // 土塀の内には桟敷と置盾（城攻めの備え）。曲輪の真ん中を渡して内の側を決める
  const sajikiC = k.wall === 'dobei' ? polyCenter(poly) : null;
  // K826（12/09 クラウドわ）：曲輪の塀は曲輪の名（山麓の居館・中腹の砦など）で建つので、名でなく印で城の塀と分かるようにする（wall_volley ④）
  if (!share) return tagCastleWall((yield* wallLineK(rt, sp.pts, { closed: true, gaps: sp.gaps, team: 1, hp: 380, segLen: 999, sama: board ? 1.5 : undefined, h: earth ? (k.wallOpt?.h || (board ? 2.6 : 2.1)) : undefined, mesh, meshOpt: { ...k.wallOpt, batch, sajikiC }, name: k.name || '塀' })));
  // 隣の曲輪と縁を分け合う所（高遠の三の丸の南＝二の丸の北など）は、塀を二重に建てず、隣の口も塞がない
  const out = [];
  const n = sp.pts.length;
  yield 1; for (let i = 0; i < n; i++) {
    yield 1; if (sp.gaps.includes(i)) continue;
    const a = sp.pts[i], b = sp.pts[(i + 1) % n];
    for (const [p0, p1] of uncovered(a, b, [...share.gaps.filter((g) => g.k !== k.id), ...share.built])) {
      out.push(...tagCastleWall((yield* wallLineK(rt, [p0, p1], { team: 1, hp: 380, segLen: 999, sama: board ? 1.5 : undefined, h: earth ? (k.wallOpt?.h || (board ? 2.6 : 2.1)) : undefined, mesh, meshOpt: { ...k.wallOpt, batch, sajikiC }, name: k.name || '塀' }))));
    }
    share.built.push({ a, b, k: k.id });
  }
  return out;
}

// 攻め手の梯子を城の縁に掛ける（kaito 10/2「梯子が使えない」）。曲輪の縁（門・口の 9m 内を除く）を 5m おきに見て、
// 外の足もとから縁の内 1.6m の床まで 1.5〜10m 上がる所を候補にし、攻め手の出だし（def.spawn）に近い順に、
// 20m 以上離して o.n（既定 3）本。梯子は見える形（hashigo：塀・切岸の天端に掛けた形）を添え、守りが近いと押し倒される。
// 足もとに来た味方の兵は自分で登る（autoUse）。自分は足もとで「梯子を登る」の札
export function castleLadders(rt, C, o = {}) {
  const W = rt.world, plan = C.plan, team = o.team ?? 0, n = o.n ?? 3;
  const sp = o.from || (rt.def && rt.def.spawn) || { x: 0, z: 0 };
  const mouths = [...(plan.koguchi || []).filter((g) => g.at).map((g) => g.at)];
  for (const k of plan.kuruwa) if (k.gapAt) for (const g of (Array.isArray(k.gapAt[0]) ? k.gapAt : [k.gapAt])) mouths.push(g);
  const cand = [];
  for (const k of plan.kuruwa) {
    const poly = k.poly, c = polyCenter(poly), stone = k.stone || k.wall === 'ishigaki';
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], len = Math.hypot(bx - ax, bz - az);
      if (len < 3) continue;
      const tx = (bx - ax) / len, tz = (bz - az) / len;
      let nx = -tz, nz = tx; if ((ax + bx) / 2 * nx - c.x * nx + (az + bz) / 2 * nz - c.z * nz < 0) { nx = -nx; nz = -nz; }
      for (let u = Math.min(2.5, len / 2); u < len; u += 5) {
        const ex = ax + tx * u, ez = az + tz * u;
        if (mouths.some(([gx, gz]) => Math.hypot(gx - ex, gz - ez) < 9)) continue;
        const out = stone ? 5.2 : 3.2;
        const fx = ex + nx * out, fz = ez + nz * out, ix = ex - nx * 1.6, iz = ez - nz * 1.6;
        if (!inPoly(poly, ix, iz) || plan.kuruwa.some((q) => q !== k && inPoly(q.poly, fx, fz) && (C.kuruwa[q.id] ? C.kuruwa[q.id].level : 0) >= (C.kuruwa[k.id] ? C.kuruwa[k.id].level : 0))) continue;
        const y0 = W.heightAt(fx, fz), y1 = W.heightAt(ix, iz) + 0.05, dh = y1 - y0;
        if (dh < 1.5 || dh > 10) continue;
        if (W.walkable && !W.walkable(fx, fz)) continue;
        cand.push({ k, ex, ez, fx, fz, ix, iz, y0, y1, d: Math.hypot(fx - sp.x, fz - sp.z), wallH: k.wall === 'ishigaki' ? 0.6 : k.wall ? 2.2 : 0.4 });
      }
    }
  }
  cand.sort((a, b) => a.d - b.d);
  const pick = [];
  for (const pass of [0, 1]) for (const q of cand) {
    if (pick.length >= n) break;
    if (pick.includes(q) || pick.some((p) => Math.hypot(p.fx - q.fx, p.fz - q.fz) < 20)) continue;
    if (pass === 0 && pick.some((p) => p.k === q.k)) continue;
    pick.push(q);
  }
  return pick.map((q) => {
    const l = placeLadder(W, { foot: { x: q.fx, z: q.fz }, topY: q.y1, topX: q.ix, topZ: q.iz, team, hp: o.hp ?? 60, name: o.name || '城の梯子', autoKnock: true, rt });
    l.autoUse = o.autoUse !== false;
    l.mesh = hashigo({ x: q.fx, y: q.y0, z: q.fz }, { x: q.ex + (q.fx - q.ex) * 0.08, y: W.heightAt(q.ex, q.ez) + q.wallH, z: q.ez + (q.fz - q.ez) * 0.08 });
    rt.scene.add(l.mesh);
    return l;
  });
}

const LIFE_KINDS = { hon: ['kura', 'ido', 'bansho', 'kura'], ni: ['umaya', 'kura', 'bansho', 'ido'], san: ['umaya', 'bansho'] };
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
// 本数の上限を保ったまま周長全体へ配る。最初の辺だけで幟を使い切らない。
export function castleFlagSpots(edges, spacing, limit, inset, clear = null) {
  const runs = edges.map(({ a, b, c }) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const tx = (b[0] - a[0]) / (len || 1), tz = (b[1] - a[1]) / (len || 1);
    const side = (c.x - a[0]) * -tz + (c.z - a[1]) * tx < 0 ? -1 : 1;
    return { a, len, tx, tz, side };
  }).filter(r => r.len > .01);
  const total = runs.reduce((s, r) => s + r.len, 0), count = Math.min(limit, Math.floor(total / spacing));
  const spots = [];
  for (let i = 0, j = 0, start = 0; i < count; i++) {
    const u = (i + .5) * total / count;
    while (j < runs.length - 1 && u > start + runs[j].len) start += runs[j++].len;
    const r = runs[j], t = u - start;
    // 塀に沿った並びを保ち、屋根や門に重なる時だけ同じ辺の空きへずらす。
    for (const shift of clear ? [0, -2, 2, -4, 4] : [0]) {
      const v = t + shift;
      if (clear && (v < .8 || v > r.len - .8)) continue;
      const x = r.a[0] + r.tx * v - r.tz * r.side * inset, z = r.a[1] + r.tz * v + r.tx * r.side * inset;
      if (clear && (!clear(x, z) || spots.some(([fx, fz]) => Math.hypot(fx - x, fz - z) < 4))) continue;
      spots.push([x, z]); break;
    }
  }
  return spots;
}

function* kuruwaLifeSteps(rt, plan, C, o, dense) {
  const batch = makeKitBatch();
  if (o.life !== false) yield* autoKuruwaLifeK(rt, plan, C, o, batch);
  yield 1;
  if (dense) C.dense = yield* denseCastleK(rt, plan, C, batch, { team: o.team ?? 1, ...(typeof o.dense === 'object' ? o.dense : {}) });
  yield 1;
  yield* finalizeKitBatchK(rt, batch);
}
function autoKuruwaLife(...a) { return drainSteps(autoKuruwaLifeK(...a)); }
function* autoKuruwaLifeK(rt, plan, C, o, shared = null) {
  if (!rt.scene || !rt.world || (C.lifeDone)) return;
  C.lifeDone = true; rt._lifeRan = (rt._lifeRan || 0) + 1;
  const low = false;
  const batch = shared || makeKitBatch();
  const mouths = (plan.koguchi || []).filter((g) => g.at).map((g) => g.at);
  const paths = (plan.paths || []).map((p) => p.pts || []);
  const avoid = [...(plan.yagura || []).filter((y) => y.at).map((y) => [y.at[0], y.at[1], 8]), ...(plan.lordSeat ? [[plan.lordSeat.at[0], plan.lordSeat.at[1], 11]] : []), ...(rt._f85tenAt || [])];   // rt._f85tenAt：?f85shiro の天守（hon_tenshu.js）に小屋を重ねない
  const SIZE = { kura: [5.8, 4.4], bansho: [4.8, 3.8], ido: [2.6, 2.6], umaya: [11.2, 4.8] };
  const roofs = [];
  yield 1; if (plan.lordSeat) {
    const l = plan.lordSeat;
    roofs.push({ x: l.at[0], z: l.at[1], w: l.w || l.b || 11, d: l.d || l.b || 7, rot: l.rot || 0 });
  }
  const free = (x, z, w, d, rot) => {
    const c = Math.cos(rot), s = Math.sin(rot), r = Math.hypot(w, d) / 2 + 0.8;
    for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) {
      const px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      if (!inPoly(kk.poly, px, pz)) return why('poly');
    }
    if (mouths.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < r + 4)) return why('mouth');
    if (avoid.some(([ax, az, ar]) => Math.hypot(ax - x, az - z) < r + ar - 4)) return why('avoid');
    // 手置きの篝火や屋敷には、軒先まで重ねない（指定した城だけ）。
    if (plan.lifeAvoid?.some(([ax, az, ar]) => Math.hypot(ax - x, az - z) < r + ar)) return why('reserved');
    // 中心だけ平らでも、屋根の端が切岸へ刺さる。軒まで九点を測る。
    /* K289（12/28）：軒までの高さの差は指定の無い城でも測って rt._lifeSlope に残す（坂に建つ高床の家を全部の城で数える物差し・組む時に一度だけ・道具 k289_saka_ie.js） */
    let slopeRange = 0;
    {
      let lo = Infinity, hi = -Infinity;
      for (const lx of [-w / 2 - 0.8, 0, w / 2 + 0.8]) for (const lz of [-d / 2 - 0.8, 0, d / 2 + 0.8]) {
        const y = rt.world.heightAt(x + lx * c + lz * s, z - lx * s + lz * c);
        lo = Math.min(lo, y); hi = Math.max(hi, y);
      }
      slopeRange = hi - lo;
      if (plan.lifeHeightRange != null && slopeRange > plan.lifeHeightRange) return why('slope');
    }
    for (const pts of paths) for (let i = 0; i < pts.length - 1; i++) if (segDist(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < r + 0.8) return why('path');
    for (const q of SOLIDS) { if (q.x1 == null) continue; if (q.x1 > x - r && q.x0 < x + r && q.z1 > z - r && q.z0 < z + r) return why('solid'); }
    let near = false;
    if (rt.army.forNear) rt.army.forNear(x, z, r + 1, (u) => { if (u.alive && !u.isStruct) near = true; });
    if (near) return why('unit');
    (rt._lifeSlope || (rt._lifeSlope = [])).push([Math.round(x), Math.round(z), +slopeRange.toFixed(1)]);
    return true;
  };
  const why = (w) => { C.lifeWhy = C.lifeWhy || {}; C.lifeWhy[w] = (C.lifeWhy[w] || 0) + 1; return false; };
  let kk = null, any = false;
  yield 1; for (const k of plan.kuruwa) {
    yield 1; const id = String(k.id || '');
    const role = k.kind === 'hon' || id === 'hon' || id === 'shu' || id.endsWith('_hon') ? 'hon' : k.kind === 'ni' || id === 'ni' ? 'ni' : k.kind === 'san' || id === 'san' ? 'san' : null;
    const slopeLife = true && plan.type === 'yama' && !role;
    if (!role && !slopeLife) continue;
    kk = k;
    const poly = k.poly, c = polyCenter(poly);
    let area = 0; for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; area += ax * bz - bx * az; }
    area = Math.abs(area) / 2;
    if (area < (slopeLife ? 180 : 350)) continue;
    if (k.gapAt) for (const g of (Array.isArray(k.gapAt[0]) ? k.gapAt : [k.gapAt])) mouths.push(g);
    let want = slopeLife ? ['bansho'] : LIFE_KINDS[role].slice(0, Math.min(LIFE_KINDS[role].length, Math.floor(area / 380)));
    // plan.lifeDense（戦ごとの指定）：本の CG のように曲輪の縁へ番所・蔵・長屋を詰める。既定の並びの後に、面積に応じて小屋を足す。
    // 置けない所（道・口・櫓・当たり・兵）は今までどおり飛ばすので、多く頼んでも通り道は塞がない。形は同じ束へ積む。
    if (plan.lifeDense) {
      yield 1; const extra = Math.min(10, Math.floor(area * plan.lifeDense / 380) - want.length);
      for (let i = 0; i < extra; i++) want.push(i % 3 === 2 ? 'kura' : 'bansho');
    }
    const lvlY = C.kuruwa[k.id] ? C.kuruwa[k.id].level : 0;
    // 候補：辺ごとに、縁から 6.5m 内の線の上を 3m おき
    const cand = [];
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], len = Math.hypot(bx - ax, bz - az);
      if (len < 8) continue;
      const tx = (bx - ax) / len, tz = (bz - az) / len;
      let ix = -tz, iz = tx; if ((c.x - ax) * ix + (c.z - az) * iz < 0) { ix = -ix; iz = -iz; }
      for (const ins of [6.5, 11]) for (let u = 4; u < len - 4; u += 3) cand.push({ x: ax + tx * u + ix * ins, z: az + tz * u + iz * ins, rot: Math.atan2(ix, iz), ix, iz });
    }
    let n = 0;
    for (const kind of want) {
      // 戦固有の入れる建物も、実際の外寸で空き地を探す。
      const building = o.lifeBuildings?.[kind];
      const [w, d] = building?.size || SIZE[kind];
      const off = (d - 4.4) / 2;
      const hit = cand.find((q) => !q.used && free(q.x - q.ix * off, q.z - q.iz * off, w, d, q.rot));
      if (!hit) continue;
      for (const q of cand) if (Math.hypot(q.x - hit.x, q.z - hit.z) < w / 2 + 6) q.used = true;
      // 共通の番所・蔵も、土の城では既存の板葺きと木造倉の部品を使う。
      const ita = (plan.year ?? 1575) <= 1582 && plan.name !== '安土城';
      if (building) building.build(hit.x - hit.ix * off, hit.z - hit.iz * off, w, d, hit.rot);
      else kuruwaBldg(rt.world, kind, hit.x - hit.ix * off, hit.z - hit.iz * off, hit.rot, {
        batch, one: low, ita, boardRoof: ita,
        timberStore: ita && !k.stone && k.wall !== 'ishigaki',
      });
      roofs.push({ x: hit.x - hit.ix * off, z: hit.z - hit.iz * off, w, d, rot: hit.rot });
      // plan.lifeFires（夜の山城）：段ごとに一つ、番所の前に篝火。夜でも段の連なりを火の列で読ませる。数は上限で抑える。
      if (plan.lifeFires && n === 0 && (C.lifeFireN || 0) < plan.lifeFires && rt.world.addFire) {
        const fx = hit.x + hit.ix * 2.6, fz = hit.z + hit.iz * 2.6;
        rt.world.addFire(fx, fz, { torch: true, h: 1.6 }); C.lifeFireN = (C.lifeFireN || 0) + 1;
      }
      n++; any = true; C.life = (C.life || 0) + 1;
    }
    // 幟：塀の内 2.5m に 14m おき（口の 8m 内は空ける）。画質「低」は立てない（一本で描く回数が二つ）
    if (plan.mon && !plan.lifeNoFlags) {   // lifeNoFlags：建物だけ足し、一本で描く回数の増える幟は立てない（戦が手で旗を置く城）
      yield 1; const edges = poly.map((a, i) => ({ a, b: poly[(i + 1) % poly.length], c }));
      const flagClear = (x, z) => {
        if (!inPoly(poly, x, z) || mouths.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 8)) return false;
        if (avoid.some(([ax, az, ar]) => Math.hypot(ax - x, az - z) < ar * .45)) return false;
        if (roofs.some(b => {
          const dx = x - b.x, dz = z - b.z, co = Math.cos(b.rot), si = Math.sin(b.rot);
          return Math.abs(dx * co - dz * si) < b.w / 2 + 1.6 && Math.abs(dx * si + dz * co) < b.d / 2 + 1.6;
        })) return false;
        // 戦が手置きした建物の当たりも避ける。斜面へ旗を逃がさない。
        if (SOLIDS.some(q => q.x1 != null && x > q.x0 - 1 && x < q.x1 + 1 && z > q.z0 - 1 && z < q.z1 + 1)) return false;
        const h = rt.world.heightAt(x, z);
        for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (Math.abs(rt.world.heightAt(x + dx, z + dz) - h) > .6) return false;
        return true;
      };
      for (const [x, z] of castleFlagSpots(edges, 14, 5, 2.5, flagClear)) {
        rt.scene.add(nobori(rt.world, x, z, plan.mon, 5.5)); C.lifeFlags = (C.lifeFlags || 0) + 1;
      }
    } else if (!low && plan.mon && !plan.lifeNoFlags) {
      let f = 0;
      for (let i = 0; i < poly.length && f < 5; i++) {
        const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], len = Math.hypot(bx - ax, bz - az);
        const tx = (bx - ax) / len, tz = (bz - az) / len;
        let ix = -tz, iz = tx; if ((c.x - ax) * ix + (c.z - az) * iz < 0) { ix = -ix; iz = -iz; }
        for (let u = 6; u < len - 4 && f < 5; u += 14) {
          const x = ax + tx * u + ix * 2.5, z = az + tz * u + iz * 2.5;
          if (mouths.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 8)) continue;
          rt.scene.add(nobori(rt.world, x, z, plan.mon, 5.5)); f++; C.lifeFlags = (C.lifeFlags || 0) + 1;
        }
      }
    }
    void lvlY; void n;
  }
  yield 1; if (any && !shared) yield* finalizeKitBatchK(rt, batch);
}

// 柵の曲輪の外に、逆茂木を自動で並べる（kaito 10/2「砦がチープ」：本物の柵の外には逆茂木と乱杭がある）。
// 辺に沿って 9m ごとに 5m の束を、柵から 2.6m 外へ、梢を外へ向けて。口（門・gapAt）の 7m 内と、隣の曲輪の中は空ける。
// 形は城の kit の入れ物（batch）へ積むだけ（描く回数は増えない）。画質「低」は置かない
function autoSakamogi(rt, plan, k, batch) {
  const poly = k.poly, c = polyCenter(poly);
  const mouths = [...(plan.koguchi || []).filter((g) => g.at).map((g) => g.at), ...(k.gapAt ? (Array.isArray(k.gapAt[0]) ? k.gapAt : [k.gapAt]) : [])];
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 6) continue;
    const tx = (bx - ax) / len, tz = (bz - az) / len;
    let nx = -tz, nz = tx;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if ((mx - c.x) * nx + (mz - c.z) * nz < 0) { nx = -nx; nz = -nz; }
    const n = Math.max(1, Math.floor(len / 9));
    for (let q = 0; q < n; q++) {
      const u = (q + 0.5) * len / n, x = ax + tx * u + nx * 2.6, z = az + tz * u + nz * 2.6;
      if (mouths.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 7)) continue;
      if (plan.kuruwa.some((o) => o !== k && inPoly(o.poly, x, z))) continue;
      if ((k.sakamogiSkip || []).some(([sx, sz, r]) => Math.hypot(sx - x, sz - z) < r)) continue;   // 石積みの段がある縁には置かない
      // 指定した城だけ、枝先まで含む足場を調べる。急な切岸では幹が何十歩にも伸びてしまう。
      if (plan.sakamogiMaxRise != null) {
        let low = Infinity, high = -Infinity, road = false;
        const half = Math.min(5, len / n - 1.5) / 2 + 1;
        for (const across of [-half, 0, half]) for (const forward of [-1, 2, 5]) {
          const sx = x + tx * across + nx * forward, sz = z + tz * across + nz * forward;
          const h = rt.world.heightAt(sx, sz); low = Math.min(low, h); high = Math.max(high, h);
          for (const path of plan.paths || []) for (let j = 1; j < path.pts.length; j++) {
            const a = path.pts[j - 1], b = path.pts[j];
            if (segDist(sx, sz, a[0], a[1], b[0], b[1]) < 4) road = true;
          }
        }
        if (road || high - low > plan.sakamogiMaxRise) continue;
      }
      const sl = Math.min(5, len / n - 1.5);
      sakamogi(rt.world, x, z, Math.atan2(nx, nz), sl, batch);
      // 12/06 クラウドか K168：逆茂木は形だけで当たりが無く、兵が枝の束を素通りした（collide_audit 稲葉山の山麓の館）。
      //   伐り木の寝た帯（外へ 0.3〜2.9m）を歩けない当たりにする。太い線の当たりなので矢弾は通る（projectile_cover の auto）。道に掛かる束は当たりを付けない
      const cx = x + nx * 1.6, cz = z + nz * 1.6, h = sl / 2;
      if (!(plan.paths || []).some((path) => path.pts.some((b, j) => j > 0 && segDist(cx, cz, path.pts[j - 1][0], path.pts[j - 1][1], b[0], b[1]) < h + 3)))
        solidSeg(cx - tx * h, cz - tz * h, cx + tx * h, cz + tz * h, 1.3);
    }
  }
}

// 閉じた多角形の輪から、点 g の半径 r の内を切り取った一本の開いた点の並びを返す（g の直後から回って直前まで）。
// 輪が円に触れなければ null
// cutRing の全部の口版：輪を口ごとに切り、残る並び（開いた折れ線）を全部返す。口の円の外の部分だけを残す
function cutRingAll(poly, gaps, R) {   // R：口ごとの半径の並びか、一つの数
  const n = poly.length, cum = [0];
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const tot = cum[n], cuts = [];
  for (let gi = 0; gi < gaps.length; gi++) for (let i = 0; i < n; i++) {
    const g = gaps[gi], r = Array.isArray(R) ? R[gi] : R;
    const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9, L = Math.sqrt(L2);
    const fx = a[0] - g[0], fz = a[1] - g[1], B = 2 * (fx * dx + fz * dz), Cc = fx * fx + fz * fz - r * r, D = B * B - 4 * L2 * Cc;
    if (D <= 0) continue;
    const sq = Math.sqrt(D), t0 = Math.max(0, (-B - sq) / (2 * L2)), t1 = Math.min(1, (-B + sq) / (2 * L2));
    if (t1 > 0 && t0 < 1 && t1 > t0) cuts.push([cum[i] + t0 * L, cum[i] + t1 * L]);
  }
  if (!cuts.length) return null;
  cuts.sort((p, q) => p[0] - q[0]);
  const m = [];
  for (const c of cuts) { const l = m[m.length - 1]; if (l && c[0] <= l[1] + 1e-6) l[1] = Math.max(l[1], c[1]); else m.push([...c]); }
  if (m.length > 1 && m[m.length - 1][1] >= tot - 1e-6 && m[0][0] <= 1e-6) { m[0][0] = m[m.length - 1][0] - tot; m.pop(); }
  const at = (s) => { s = ((s % tot) + tot) % tot; let i = 0; while (i < n - 1 && cum[i + 1] < s) i++; const a = poly[i], b = poly[(i + 1) % n], t = (s - cum[i]) / ((cum[i + 1] - cum[i]) || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const out = [];
  for (let k = 0; k < m.length; k++) {
    const s0 = m[k][1], s1 = k + 1 < m.length ? m[k + 1][0] : m[0][0] + tot;
    if (s1 - s0 < 0.5) continue;
    const pts = [at(s0)];
    for (let j = 0; j <= 2 * n; j++) { const s = cum[j % n] + (j >= n ? tot : 0); if (s > s0 + 1e-6 && s < s1 - 1e-6) pts.push(poly[j % n]); }
    pts.push(at(s1));
    out.push(pts);
  }
  return out;
}

function cutRing(poly, g, r) {
  const n = poly.length, out = [];
  let first = -1;
  const segs = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
    const fx = a[0] - g[0], fz = a[1] - g[1], B = 2 * (fx * dx + fz * dz), Cc = fx * fx + fz * fz - r * r, D = B * B - 4 * L2 * Cc;
    let t0 = 2, t1 = 2;
    if (D > 0) { const sq = Math.sqrt(D); t0 = (-B - sq) / (2 * L2); t1 = (-B + sq) / (2 * L2); }
    segs.push({ a, b, t0: Math.max(0, t0), t1: Math.min(1, t1), hit: D > 0 && t1 > 0 && t0 < 1 });
  }
  if (!segs.some((q) => q.hit)) return null;
  // 円から出る所（t1 < 1 の辺）から回り始める
  for (let i = 0; i < n; i++) if (segs[i].hit && segs[i].t1 < 1) { first = i; break; }
  if (first < 0) return null;
  const at = (q, t) => [q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t];
  out.push(at(segs[first], segs[first].t1));
  for (let k = 1; k <= n; k++) {
    const q = segs[(first + k) % n];
    out.push(q.a);
    if (q.hit && q.t0 > 0) { out.push(at(q, q.t0)); break; }
    if (q.hit) break;
  }
  return out.length >= 2 ? out : null;
}

// 開いた点の並び（最後が最初と同じ閉じた輪でもよい）を、進む向きの左手へ d m ずらす（角は留め＝二辺の法線の和の向き）
function offsetPoly(pts, d) {
  const closed = pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-6;
  const n = pts.length;
  const nrm = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return pts.map((p, i) => {
    const prev = i > 0 ? pts[i - 1] : closed ? pts[n - 2] : null, next = i < n - 1 ? pts[i + 1] : closed ? pts[1] : null;
    const n1 = prev ? nrm(prev, p) : null, n2 = next ? nrm(p, next) : null;
    let mx = (n1 ? n1[0] : 0) + (n2 ? n2[0] : 0), mz = (n1 ? n1[1] : 0) + (n2 ? n2[1] : 0);
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const ref = n1 || n2, cosH = Math.max(0.35, mx * ref[0] + mz * ref[1]);
    return [p[0] + mx * d / cosH, p[1] + mz * d / cosH];
  });
}

// 辺 a→b のうち、並びの辺（list の {a,b}。同じ線の上・0.6m 以内）に重ならない所を [[p0,p1],...] で返す
function uncovered(a, b, list) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  if (len < 0.3) return [];
  const ux = dx / len, uz = dz / len;
  const off = (p) => Math.abs((p[0] - a[0]) * uz - (p[1] - a[1]) * ux);
  const along = (p) => ((p[0] - a[0]) * ux + (p[1] - a[1]) * uz) / len;
  const iv = [];
  for (const e of list) {
    if (off(e.a) > 0.6 || off(e.b) > 0.6) continue;
    const t0 = Math.max(0, Math.min(along(e.a), along(e.b))), t1 = Math.min(1, Math.max(along(e.a), along(e.b)));
    if (t1 - t0 > 0.3 / len) iv.push([t0, t1]);
  }
  iv.sort((p, q) => p[0] - q[0]);
  const res = [];
  let t = 0;
  for (const [t0, t1] of iv) { if (t0 > t + 0.4 / len) res.push([t, t0]); t = Math.max(t, t1); }
  if (t < 1 - 0.4 / len) res.push([t, 1]);
  return res.map(([s0, s1]) => [[a[0] + dx * s0, a[1] + dz * s0], [a[0] + dx * s1, a[1] + dz * s1]]);
}

// 曲輪どうしの分け合う縁の下ごしらえ：塀を建てる曲輪の口の辺を、先に全部集めておく
function shareOf(plan, o) {
  const gaps = [];
  for (const k of plan.kuruwa) {
    if (!k.wall || k.wall === 'ishigaki' || (o.skipWalls || []).includes(k.id)) continue;
    const gapPts = k.gapAt ? (Array.isArray(k.gapAt[0]) ? k.gapAt : [k.gapAt]) : [];
    const sp = splitGaps(plan, k, k.wallPoly || k.poly, gapPts);
    for (const i of sp.gaps) gaps.push({ a: sp.pts[i], b: sp.pts[(i + 1) % sp.pts.length], k: k.id });
  }
  return { gaps, built: [] };
}

// 堀（plan.hori の一つ）から、高さへ混ぜる窪みの関数を作る（docs 1-4）。
// kind：'horikiri'|'karabori'（空堀・堀切。既定）・'tatebori'（竪堀。横に歩けない当たりも置く）・
// 'une'（畝状竪堀。along の線に沿って n 本を並べる）・'mizubori'（水堀。水面も置く）
// 水堀と water の堀は wade で水の深さを選ぶ：書かない＝腰までの浅い堀・数＝その深さ（m）・'deep'＝背の立たない深い堀（入れない。castle_parts の mizubori）
// 窪みの関数 fn に添えて、底を見る印（tag：'hori' 空堀・堀切／'tate' 竪堀・畝／null 水堀）と
// 深さ（deep）、竪堀の線（lines：[{pts, w}]。横に当たって止まった兵を上下へ回すため）を返す（束21）
function buildHoriInfo(rt, h) {
  const pts = h.pts || (h.a && h.b ? [h.a, h.b] : null);
  if (h.kind === 'mizubori' && pts) return { fn: mizubori(rt, pts, { depth: h.deep, width: h.w, closed: h.closed, y: h.y, wade: h.wade, batch: true }).heightAt, tag: null };
  // water：空堀の形と底の印はそのままに、浅い水を張る（本の平城の水堀。水面は城ごとに一枚へまとめる）
  if (h.water && pts) mizubori(rt, pts, { depth: h.deep ?? 2, width: h.w ?? 6, closed: h.closed, y: h.y, wade: h.wade, batch: true });
  if (h.kind === 'une' && h.along) {
    const along = h.along, n = h.n || 6, spacing = h.spacing || 2.4;
    const [ax, az] = along[0], [bx, bz] = along[along.length - 1];
    const len = Math.hypot(bx - ax, bz - az) || 1e-6;
    const nx = -(bz - az) / len, nz = (bx - ax) / len;
    const fns = [], lines = [];
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * spacing;
      const lp = [[ax + nx * off, az + nz * off], [bx + nx * off, bz + nz * off]];
      const r = tategoriWalls(rt, lp, { depth: h.deep, width: h.w });
      fns.push(r.heightAt); lines.push({ pts: lp, w: h.w ?? 2.6 });
    }
    return { fn: (x, z) => Math.min(0, ...fns.map((f) => f(x, z))), tag: 'tate', deep: h.deep ?? 1.8, lines };
  }
  if (h.kind === 'tatebori' && pts) return { fn: tategoriWalls(rt, pts, { depth: h.deep, width: h.w }).heightAt, tag: 'tate', deep: h.deep ?? 1.8, lines: [{ pts, w: h.w ?? 2.6 }] };
  // 小名の空堀は幅4m・深さ2.5mを既定にする。水を張る堀の既定は保つ。
  if (pts) {
    const depth = h.deep ?? (h.water ? 2 : 2.5), width = h.w ?? (h.water ? 6 : 4);
    return { fn: horiboriHeight(pts, { depth, width, closed: h.closed }), tag: 'hori', deep: depth };
  }
  return { fn: () => 0, tag: null };
}

// 堀の底にいるか（束21）：窪みが深さの 35% より深い所を「底」とする。'hori'|'tate'|null
function makeHoriAt(infos) {
  const list = infos.filter((h) => h.tag);
  if (!list.length) return null;
  return (x, z) => {
    for (const h of list) if (h.fn(x, z) < -h.deep * 0.35) return h.tag;
    return null;
  };
}

// 虎口（plan.koguchi の一つ）に、実の門を建てる（docs 1-3・5-2）。g.gate が無ければ道の点のままにする（今まで通り）
// g.kind：'masu'（枡形：冠木門→広場→直角に櫓門）・それ以外は単に g.gate（'kabuki'|'yakui'（薬医門＝館・寺の表門）|'yagura'|'tetsu'）の門を一つ
// 門の向き：門の部品は「+z（rot の向き）が城の内」。z を返して置いた縄張り（野田福島）などで rot が逆だと、
// 渡櫓へ上がる段と戸口が城の外に付き、外から敵の門の上に乗れた（kaito 11/5 BS・十一2）。
// 前後四メートルを曲輪の多角形で見て、内が裏にある時だけ半回しする（向きの合っている城は変わらない）。
// 櫓も同じ（隅櫓・物見の梯子と戸口は +z の側）：佐和山の大手の隅櫓は rot が逆で、梯子が塀の外に立ち外から登れた。r は梯子の足もとまでの距離
function gateInRot(plan, g, r = 4) {
  const rot = g.rot ?? 0, [x, z] = g.at, ux = Math.sin(rot) * r, uz = Math.cos(rot) * r;
  const inK = (px, pz) => (plan.kuruwa || []).some((k) => k.poly && k.poly.length >= 3 && inPoly(k.poly, px, pz));
  return !inK(x + ux, z + uz) && inK(x - ux, z - uz) ? rot + Math.PI : rot;
}
function buildKoguchiGates(...a) { return drainSteps(buildKoguchiGatesK(...a)); }
function* buildKoguchiGatesK(rt, plan, o) {
  const objs = {};
  // 石垣の無い城・砦の櫓門は、板壁・板葺の渡櫓にする（『甲冑と戦国の攻城兵器』の門櫓。石垣の城は漆喰と瓦のまま）
  const earth = !(plan.kuruwa || []).some((k) => k.stone || k.wall === 'ishigaki');
  for (const g of plan.koguchi || []) {
    if (!g.at || !g.gate) continue;
    const team = o.gateTeam ?? o.team ?? 1;
    if (g.kind === 'masu') {
      yield 1; const obj = yield* masugataK(rt, g.at[0], g.at[1], g.rot ?? 0, { team, turn: g.turn ?? 1, size: g.size, w1: g.w1, w2: g.w2, fort: !!o.fort, gate: 0, earth });
      objs[g.id] = obj;
    } else {
      yield 1; const last = Array.isArray(g.gate) ? g.gate[g.gate.length - 1] : g.gate;
      const fn = last === 'yagura' ? yaguraGate : last === 'tetsu' ? ironGate : kabukiGate;
      objs[g.id] = fn(rt, g.at[0], g.at[1], g.w, gateInRot(plan, g), { team, yakui: last === 'yakui', earth, noKit: g.noKit });
    }
  }
  return objs;
}

// 櫓（plan.yagura の一つずつ）を建てる（docs 5-2）。y.kind：'sumi'（隅櫓・二段）・既定は物見櫓（一段）
function buildYaguraTowers(...a) { return drainSteps(buildYaguraTowersK(...a)); }
function* buildYaguraTowersK(rt, plan, o, batch) {
  return (plan.yagura || []).filter((y) => y.at).map((y, i) => {
    const team = o.towerTeam ?? o.team ?? 1;
    const earth = !y.stone && !(plan.kuruwa || []).some(k => k.stone || k.wall === 'ishigaki');
    const high = true;
    // 手置きの指定を優先し、未指定の井楼だけ板囲いを間引く。形は二つの高さで共有する。
    // 櫓の形を城の中で混ぜる：土の城は板囲いの井楼と吹き放しの井楼を交互に（隅は三つに一つ）
    const boarded = (high ? y.boarded : undefined) ?? (earth && (y.kind === 'sumi' ? (!high || i % 3 === 0) : i % 2 === 1));
    const sumi = y.kind === 'sumi' && !earth;
    const rot = gateInRot(plan, y, sumi ? Math.max(y.w || 6, y.d || 5) / 2 + 2.2 : 2.9);
    const t = sumi
      ? sumiyaguraTower(rt, y.at[0], y.at[1], { rot, w: y.w, d: y.d, team, stone: y.stone, batch })
      : monomi(rt, y.at[0], y.at[1], {
        rot, team, name: y.name, kind: o.towerKind ?? (earth ? 'seiro' : undefined),
        height: high ? (y.height ?? (earth ? (boarded ? 6 : 4.8) : undefined)) : undefined,
        boarded,
        logFrame: (earth || plan.type === 'yama' || y.logFrame === true),
      });
    return { id: y.id, kind: y.kind || 'monomi', ...t };
  });
}

// 城一つを建てる。plan は 6-1 のデータ、o = { baseHeight(x,z), skipWalls: [id,...], buildGates, buildTowers }
// 戻り値 C：kuruwa[id]（test・level・centroid）・height（world.height に渡す関数）・garrison(rt, id, list)
// o.buildGates／o.buildTowers（既定 false）を渡した時だけ、koguchi・yagura から実の門・櫓を建てる
// （稲葉山・木ノ芽峠は自分で手置きしているので、渡さなければ今まで通り何も増えない）
// K626（App Store 星1「合戦準備から固まった」）：段に分けた形。戦の setup（function*）からは yield* buildCastlePlanSteps(...) で回し、
//   門・櫓・形のまとめの間に一コマ返す。ふつうの呼び手は buildCastlePlan のまま一度に組む（同じ物を作る）
export function buildCastlePlan(rt, plan, o = {}) { const it = buildCastlePlanSteps(rt, plan, o); let st; do { st = it.next(); } while (!st.done); return st.value; }
export function* buildCastlePlanK(rt, plan, o = {}) { return yield* softSteps(buildCastlePlanSteps(rt, plan, o)); }
export function* buildCastlePlanSteps(rt, plan, o = {}) {
  const measured = o.measure;
  let began = measured ? performance.now() : 0;
  const stamp = (name) => { if (measured) { const now = performance.now(); measured[name] = Math.round(now - began); began = now; } };
  const insideStart = NAKA.list.length;
  // 右上の地図の城の印：本丸（無ければ最初の曲輪）の中心
  { const ks = plan.kuruwa || [], hon = ks.find((k) => k.kind === 'hon') || ks[0]; if (hon && hon.poly && hon.poly.length) { const c = polyCenter(hon.poly); addSite(rt, /砦|塁/.test(plan.name || '') ? 'fort' : 'castle', c.x, c.z, plan.name); } }
  const baseFn = o.baseHeight || (() => 0);
  yield 1; const horiInfos = (plan.hori || []).map((h) => buildHoriInfo(rt, h));
  const horiFns = horiInfos.map((h) => h.fn);
  // 曲輪の段の差：堀の窪みを下地に混ぜてから、曲輪の平ら・切岸を重ねる（docs C2「曲輪の段の差」）
  const baseWithHori = horiFns.length ? (x, z) => horiFns.reduce((hh, f) => hh + f(x, z), baseFn(x, z)) : baseFn;
  const height = heightOf(plan, baseWithHori, o.edgeW);
  const nav = buildNav(plan);
  // 塀・石垣・隅櫓は形がそれぞれ違うので InstancedMesh は使えないが、材質ごとに一つの
  // BatchedMesh へまとめて描く（壊れた時の個別の見た目は struct.mesh のふりをする入れ物で保つ）
  yield 1; const batch = makeKitBatch();
  if (o.kitChunk) batch.chunk = o.kitChunk;   // 11/21 越前 K564：長い塀を升（m）ごとの形に分けて束へ（props.js merged）
  const C = {
    plan, height, kuruwa: {}, walls: [], decks: [], towers: [],
    nav, route: (a, b, ro) => navFind(nav, a, b, ro),
    gates: (plan.koguchi || []).map((g) => ({ id: g.id, name: g.name, from: g.from, to: g.to, at: g.at })),
    climb: climbSpots(plan),
    // 門で道の網を切る（castle-fort-system-spec 76 章・束19）：閉じた門（閉・閂）の点を通る辺を使わない。
    // 既定は全部開いた形（今の戦は変わらない）。nawabari.js の K.tick が門の様子を見て呼ぶ
    setGateOpen: (id, open) => setGateOpen(nav, plan, id, open),
    gateOpen: (id) => { const i = nav.alias.get(id); return i == null || !nav.closed.has(i); },
  };
  // 堀の底（束21）：terrain_tags.js の tagAt が world.def.horiAt を見て 'hori' を返す。竪堀の線と道の網は、
  // 横に当たって止まった兵を上下へ回すのに army_move.js が使う。buildCastlePlan を使わない戦は何も置かない
  const wdef = rt.world && rt.world.def;
  yield 1; if (wdef) {
    wdef.horiAt = makeHoriAt(horiInfos);
    wdef.tateLines = horiInfos.filter((h) => h.tag === 'tate').flatMap((h) => h.lines);
    wdef.castleRoute = C.route;
  }
  stamp('道と堀');
  yield;
  const share = shareOf(plan, o);
  // 曲輪の平場と法の地面（本の CG に寄せる。castle_mask.js）
  (rt._k1228cas || (rt._k1228cas = [])).push({ team: o.team ?? 1, polys: (plan.kuruwa || []).filter((k) => k.floor !== false && k.poly && k.poly.length >= 3).map((k) => k.poly), all: (plan.kuruwa || []).filter((k) => k.poly && k.poly.length >= 3).map((k) => k.poly), gaps: (plan.koguchi || []).filter((k) => k.at).map((k) => k.at) });   // K1228：城の側と曲輪の多角形（bhelp.js enemyGroupK・me_gate が読む）
  if (rt.army) rt.army.casAll = rt._k1228cas;   // units.js wallBetween（外から内への塀越しを止める・?v1sk=0）
  // 12/28 K1756 O2（文句表 高遠城「三の丸と二の丸が同じ板壁と白い地面で、どの曲輪か分からない」）：曲輪の格（kind：本丸 0・二の丸 0.35・三の丸と外の曲輪 1・腰曲輪 0.75）を地面の印の B に書き、
  //   外の曲輪ほど踏み固めた土と草の多い平場にする（world_terrain.js）。全部の城が通る一か所。既定で入（kaito 12/29 K1794・?k1756o2=0 で前）
  const K1756O2F = (typeof location === 'undefined' || !/[?&]k1756o2v=0(&|$)/.test(location.search));
  const rankOf = (k) => k.kind === 'hon' ? 0 : k.kind === 'ni' ? 0.35 : k.kind === 'san' || k.kind === 'soto' ? 1 : 0.75;
  if (plan.floorLook !== false && o.floorLook !== false) { const fk = plan.kuruwa.filter((k) => k.floor !== false); setCastleMask(rt.world, fk.map((k) => k.poly), K1756O2F ? fk.map(rankOf) : null); }   // floor: false＝城の外の寄せ場（砂利の平場にしない）
  yield 1; let tY = performance.now();
  for (const k of plan.kuruwa) {
    yield 1; if (performance.now() - tY > 80) { yield; tY = performance.now(); }   // K626：曲輪の多い城は 80ms ごとに一コマ返す
    const centroid = polyCenter(k.poly);
    const lvl = typeof k.level === 'function' ? k.level(baseFn) : k.level;
    C.kuruwa[k.id] = { id: k.id, name: k.name, level: lvl, poly: k.poly, centroid, test: (x, z) => inPoly(k.poly, x, z), fallen: false };
    // 石垣の曲輪は、地形を 0.2 低く作った分を床（deck）で本当の高さに戻す（docs 6-2 の②）。
    // 床は矩形しか作れないので、多角形の内に収まる四角（内接の目安）だけを床にする（外の角が宙に浮かないように）
    if (k.stone) {
      yield 1; const r = k.poly.reduce((s, [px, pz]) => s + Math.hypot(px - centroid.x, pz - centroid.z), 0) / k.poly.length;
      const half = r * 0.7;
      addDeck({ x0: centroid.x - half, x1: centroid.x + half, z0: centroid.z - half, z1: centroid.z + half, y: lvl, name: k.name });
    }
    if (!(o.skipWalls || []).includes(k.id)) C.walls.push(...(yield* buildKuruwaWallK(rt, k, batch, plan, share, lvl)));
    if (k.sakamogi) for (const [sx, sz, rot] of k.sakamogi) rt.scene.add(sakamogi(rt.world, sx, sz, rot, 6));
    else if ((k.wall === 'palisade' || k.wall === 'saku') && !(o.skipWalls || []).includes(k.id) && true) autoSakamogi(rt, plan, k, batch);
  }
  // 虎口の曲がり：枡形は冠木門→広場→直角に櫓門、それ以外は指定の門を一つ（docs C2）
  yield 1; stamp('曲輪と塀');
  yield;
  if (o.buildGates) C.gateObjs = yield* buildKoguchiGatesK(rt, plan, o);
  stamp('門');
  yield;
  if (o.buildTowers) C.towers = yield* buildYaguraTowersK(rt, plan, o, batch);
  yield;
  // 櫓門・隅櫓・物見櫓の上の守り（perch.js）：o.perch が false でなければ、城の全戦で置く
  if ((o.buildTowers || o.buildGates) && o.perch !== false && rt.army) makePerchGuards(rt, C, { team: o.towerTeam ?? o.team ?? 1, faction: o.perchFaction, look: o.perchLook });
  stamp('櫓と守り');
  yield;
  yield 1; yield* finalizeKitBatchK(rt, batch);
  stamp('形をまとめる');
  yield;
  // 大将の居場所（kaito 10/2）：plan.lordSeat に書くだけで、中に入れる天守か御殿を建てる。
  //   { kind: 'tenshu'|'goten', at: [x, z], rot, w, d（御殿）, b, floors, base（天守）, door（±1：戸口の面）, name, where（任務の札の言い方） }
  //   天守の無い城（安土 1576 より前の土の城）は御殿の奥の間、天守のある城は天守の最上階。C.seat.spot が城主の立ち所（makeLordKeep の spot に渡す）
  if (plan.lordSeat && o.buildSeat !== false && rt.army) {
    const team = o.team ?? 1;
    // 12/27 F85 ?f85shiro=1（既定切・K1726 kaito「天守がない城攻め戦はおかしい」「本丸が空」）：御殿の座を、同じ所に建つ天守（props.js の今ある望楼型の形）に替える。
    //   前は 55 の城の内 54 が御殿（土の城の館）で、城攻めの戦に天守が一つも無かった。大きさは御殿の床に収まる幅（6〜8.5m）・石垣は低く（1.6m）
    //   幅は戦の定義の点（任務の行き先・敵の湧き口・本陣）を天守の当たりの外 1m に出す一番大きな幅（hon_tenshu.js seatTenshuB）。収まらなければ御殿のまま
    const L0 = plan.lordSeat, F85B = t7on('f85shiro') && L0.kind !== 'tenshu' && noTen(rt) == null ? seatTenshuB(rt, L0) : null;   // 1/02【天守の一か所】寺・砦（hon_tenshu.js NO_TEN）は御殿のまま
    const L = F85B ? { ...L0, kind: 'tenshu', profile: null, b: F85B, floors: 3, base: 1.6, old: true, name: '天守', where: '本丸の天守' } : L0;
    if (L.kind === 'tenshu') {
      const n0 = NAKA.list.length;
      // 天守は望楼型（入母屋の上に物見）。層塔型は江戸期なので既定にしない（docs/castle_kiso_1114.md 52・K290）
      yield 1; rt.scene.add(tenshu(rt.world, L.at[0], L.at[1], { profile: L.profile, rot: L.rot || 0, borou: L.borou ?? true, b: L.b || 9, floors: L.floors || 3, base: L.base, old: L.old ?? true, stone: L.stone || plan.stone, team, name: L.name || '天守', where: L.where }));
      const I = NAKA.list[n0];
      C.seat = I ? { naka: I, spot: I.lordSpot, where: I.where, team } : null;
    } else {
      const g = yield* gotenK(rt, L.at[0], L.at[1], { team, w: L.w || 11, d: L.d || 7, rot: L.rot || 0, tile: L.tile ?? false, boardRoof: L.boardRoof === true, templeBoardRoof: L.templeBoardRoof === true, earth: L.earth, name: L.name || '主殿', naka: true, door: L.door ?? 1, doorX: L.doorX, entryW: L.entryW, oku: L.oku, profile: L.profile, where: L.where });
      C.seat = { building: g, naka: g.naka, spot: g.naka.lordSpot, where: g.naka.where, team };
    }
    // 総大将（taisho.js）が城方なら、陣所でなくこの中に籠らせる（戦の定義が自分で城主を置く時は、その定義の makeLordKeep が使う）
    if (C.seat && team === 1) rt.castleSeat = C.seat;
  }
  // 12/28 F85 ?f85shiro=1：座を建てなかった城（戦ごとの城・八王子・小田原ほか）は、本丸の曲輪の形を残し、組み終わりで hon_tenshu.js が天守を建てる
  if (!C.seat && t7on('f85shiro')) {
    const ks = plan.kuruwa || [], hon = ks.find((k) => k.kind === 'hon') || ks.find((k) => k.id === 'hon');
    if (hon && hon.poly && hon.poly.length > 2) (rt._f85hon || (rt._f85hon = [])).push({ poly: hon.poly, name: hon.name });
  }
  // 曲輪の暮らし（kaito 10/2「曲輪が空っぽ」）：本丸・二の丸（・三の丸）の縁の内に蔵・番所・井戸・厩、塀の内に幟。
  // 戦の側の小屋・兵がそろった後に置く（setTimeout 0）。o.life === false で置かない
  // 小さな建物の並び・櫓の種類（castle_bldg.js。本の CG の密度）：曲輪の縁に長屋・小屋・蔵・台所・馬屋、角に隅櫓・物見・高櫓。
  // 暮らしと同じ束へ積む（描く回数は材質の数のまま）。o.dense === false・plan.dense === false で置かない
  const dense = o.dense !== false && plan.dense !== false && !globalThis.__noDense;   // __noDense：前後を見比べる写しの時だけ
  yield 1; if ((o.life !== false || dense) && rt.army) {
    const it = kuruwaLifeSteps(rt, plan, C, o, dense), early = !!rt.earlyBuild;
    // K1360（12/26）：札・会話の間の前倒しでは 40ms ずつ。battle.js の buildRest は _kLate が 0 になるまで待つ
    if (early) rt._kLate = (rt._kLate || 0) + 1;
    const go = () => { if (F75GUARD && !rt.world) { if (early) rt._kLate--; return; }   // 12/26 F75（?f75guard=1・既定切）：戦が壊された後に呼ばれても落ちない
      try { const t0 = performance.now(); for (let st = it.next(); !st.done; st = it.next()) if (early && performance.now() - t0 > 40) { setTimeout(go, 0); return; } } catch (e) { if (early) rt._kLate--; throw e; } if (early) rt._kLate--; };
    yield 1; setTimeout(go, 0);
  }
  // 攻め手の梯子（o.ladders）：塀・切岸に梯子を掛け、自分も味方の兵も登れる。戦の組み立て（床の作り直し）が済んだ後に置く
  if (o.ladders) setTimeout(() => { if (F75GUARD && !rt.world) return; const t = measured ? performance.now() : 0; C.ladders = castleLadders(rt, C, typeof o.ladders === 'object' ? o.ladders : {}); if (measured) measured['梯子'] = Math.round(performance.now() - t); }, 0);
  // 竹束（taketaba.js）：plan.taba に置き場の列を書くだけで、寄せ手の側に竹束が出る（docs「6. 竹束」）
  if (plan.taba && plan.taba.length) { placeFromSpots(rt, plan.taba, o.tabaTeam ?? 0); yield 1; patchGunCover(rt); }
  for (let j = insideStart; o.interiorGuards !== false && j < NAKA.list.length; j++) {
    yield 1; const I = NAKA.list[j];
    makeInteriorGuards(rt, I, { team: I.kind === 'gate' ? o.gateTeam ?? o.team ?? 1 : I.kind === 'yagura' ? o.towerTeam ?? o.team ?? 1 : o.team ?? 1, faction: o.perchFaction });
  }
  stamp('館と室内の守り');
  return C;
}

// ======================================================================
// 砦の分：道の網（C.nav）・口の登録・登れる所・攻めのルート（docs/siege-plan.md F1）
// 砦は「場（本陣・外郭など）」を plan.kuruwa（id・name・poly・level は城と同じ形）にそのまま書けばよい。
// 口（木戸・虎口）は plan.koguchi（id・name・at:[x,z]）、道は plan.paths（pts:[[x,z],...]）。
// C.route(名かid, 名かid) で、その間の点の並び（[[x,z],...]）を返す（小さな A*。点は一つの砦で 60 以下）。
// ======================================================================

// 場（kuruwa）の中心・口（koguchi）の位置・道（paths）の点をつないだ、名で引ける点の網を作る
export function buildNav(plan) {
  const pts = [];          // [{x,z}]
  const adj = [];          // adj[i] = [[j, 距離], ...]
  const alias = new Map(); // 名か id -> 点の番号
  const byKey = new Map(); // 座標の丸め -> 点の番号（同じ場所の点を一つにまとめる）
  const keyOf = (x, z) => `${Math.round(x * 5)}:${Math.round(z * 5)}`;
  function node(x, z) {
    const k = keyOf(x, z);
    if (byKey.has(k)) return byKey.get(k);
    const i = pts.length;
    pts.push({ x, z });
    adj.push([]);
    byKey.set(k, i);
    return i;
  }
  function link(i, j) {
    if (i === j) return;
    const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z);
    adj[i].push([j, d]);
    adj[j].push([i, d]);
  }
  function nearAlias(x, z, within) {
    let best = -1, bd = within;
    for (const i of alias.values()) {
      const d = Math.hypot(pts[i].x - x, pts[i].z - z);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  // 場（曲輪・本陣・外郭）の真ん中を、id と名の両方で引けるように登録
  for (const k of plan.kuruwa || []) {
    const c = polyCenter(k.poly);
    const i = node(c.x, c.z);
    if (k.id) alias.set(k.id, i);
    if (k.name) alias.set(k.name, i);
  }
  // 口（虎口・木戸）の登録
  for (const g of plan.koguchi || []) {
    if (!g.at) continue;
    const i = node(g.at[0], g.at[1]);
    if (g.id) alias.set(g.id, i);
    if (g.name) alias.set(g.name, i);
  }
  // 道：pts を鎖につなぐ。端が場・口の近く（8m 以内）ならそこへ繋ぎ、無ければそこに口（名の無い点）を作る
  const SNAP = 8;
  for (const p of plan.paths || []) {
    let prev = -1;
    for (let n = 0; n < p.pts.length; n++) {
      const [x, z] = p.pts[n];
      let i = (n === 0 || n === p.pts.length - 1) ? nearAlias(x, z, SNAP) : -1;
      if (i < 0) i = node(x, z);
      if (prev >= 0) link(prev, i);
      prev = i;
    }
  }
  return { pts, adj, alias, closed: new Set() };
}

// 門（plan.koguchi の id か名）の点を開ける・閉める。閉じた点は、始まりと終わりでなければ通らない
function setGateOpen(nav, plan, id, open) {
  const i = nav.alias.get(id);
  if (i == null) return false;
  if (open) nav.closed.delete(i); else nav.closed.add(i);
  return true;
}

// 小さな A*（距離だけを足す・点 60 以下の網なので総当たりで十分軽い）
// ro.ignoreGates：閉じた門も通れる事にする（攻め手が「破って通る」道を引く時）
function navFind(nav, a, b, ro) {
  const from = nav.alias.get(a), to = nav.alias.get(b);
  if (from == null || to == null || !nav.pts.length) return [];
  const n = nav.pts.length;
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const done = new Array(n).fill(false);
  dist[from] = 0;
  for (let step = 0; step < n; step++) {
    let u = -1, best = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0 || u === to) break;
    done[u] = true;
    for (const [v, w] of nav.adj[u]) {
      if (v !== to && nav.closed.size && nav.closed.has(v) && !(ro && ro.ignoreGates)) continue;
      const nd = dist[u] + w;
      if (nd < dist[v]) { dist[v] = nd; prev[v] = u; }
    }
  }
  if (dist[to] === Infinity) return [];
  const out = [];
  for (let c = to; c >= 0; c = prev[c]) { out.unshift([nav.pts[c].x, nav.pts[c].z]); if (c === from) break; }
  return out;
}

// 登れる所：物見櫓（plan.yagura）の場所を登録するだけ（形を建てるのは castles/*.js・F2 の側）
function climbSpots(plan) {
  return (plan.yagura || []).map((y, i) => ({ id: y.id || `yagura${i}`, kind: y.kind || 'monomi', at: y.at, garrison: y.garrison || null }));
}

// ======================================================================
// 砦の型の縄張り（docs/fort-spec.md 4 章：河川・街道・峠・森・陣城）。
// buildCastlePlan(rt, plan, o) へそのまま渡せる形（kuruwa・koguchi・paths・hori・yagura）を返すだけで、
// 兵の配置・戦の筋は戦の定義（b_*.js）か castles/*.js のデータの側（docs/siege-plan.md F2 の持ち場）。
// ======================================================================
export function rectPoly(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }

// 河川砦：道が川で断たれ、橋を渡る所だけが口（fort-spec 4・22）。橋は koguchi の一つとして登録し、
// 戦の定義の側で props.js の橋・火を使って「壊せる橋」にする（この関数は場と道のデータだけを作る）
export function riverFortPlan(o = {}) {
  const { bridgeZ = 0, bridgeW = 6, w = 40, honjinD = 22, name = '河川砦' } = o;
  return {
    name,
    kuruwa: [
      { id: 'kishi', name: '岸の広場', poly: rectPoly(-w / 2, w / 2, bridgeZ - 12, bridgeZ + 10), level: 0, wall: 'dobei', gapAt: [0, bridgeZ - 12] },
      // 本陣は岸の広場の奥の塀にじかに接して柵で囲う（前は間が空いて、塀の外から本陣へ回り込めた。kaito 10/1）。
      // 岸の広場と本陣の間の口（5m）は、分け合う縁なので castle_plan が両方の塀を切る
      { id: 'honjin', name: '本陣', poly: rectPoly(-w / 2 + 6, w / 2 - 6, bridgeZ + 10, bridgeZ + 14 + honjinD), level: 0.3, wall: 'palisade', gapAt: [0, bridgeZ + 10] },
    ],
    koguchi: [{ id: 'hashi', name: '橋', at: [0, bridgeZ] }],
    paths: [{ pts: [[0, bridgeZ - 60], [0, bridgeZ - 12], [0, bridgeZ], [0, bridgeZ + 14], [0, bridgeZ + 14 + honjinD]] }],
    hori: [{ kind: 'mizubori', pts: [[-w / 2 - 8, bridgeZ], [w / 2 + 8, bridgeZ]], deep: 2.2, w: 14, closed: false }],
    river: { z: bridgeZ, bridgeAt: [0, bridgeZ], bridgeW },
  };
}

// 街道砦：街道を正面から塞ぐ。柵→門→狭い通路→内部広場（fort-spec 4）
export function roadFortPlan(o = {}) {
  const { len = 90, w = 26, name = '街道砦' } = o;
  return {
    name,
    kuruwa: [
      { id: 'kado', name: '門の内', poly: rectPoly(-w / 2, w / 2, -14, 14), level: 0, wall: 'dobei', gapAt: [0, -14] },
      { id: 'naka', name: '内部広場', poly: rectPoly(-w / 2 + 4, w / 2 - 4, 14, len * 0.6), level: 0 },
      { id: 'honjin', name: '本陣', poly: rectPoly(-w / 2 + 8, w / 2 - 8, len * 0.6, len), level: 0.25 },
    ],
    koguchi: [{ id: 'mon', name: '表門', at: [0, -14] }],
    paths: [{ pts: [[0, -len], [0, -14], [0, 14], [0, len * 0.6], [0, len]] }],
    yagura: [{ id: 'monomi', at: [w / 2 - 4, 0] }],
  };
}

// 峠砦：峠道の最も狭い所を柵で断ち切る。両脇は崖か急斜面（fort-spec 4・18：地形が砦より強い）
export function passFortPlan(o = {}) {
  const { len = 150, saddle = 0, w = 20, name = '峠砦' } = o;
  return {
    name,
    kuruwa: [
      { id: 'toge', name: '峠口', poly: rectPoly(-w / 2, w / 2, saddle - 16, saddle + 16), level: 0.1, wall: 'palisade', gapAt: [0, saddle - 16] },
      { id: 'honjin', name: '本陣', poly: rectPoly(-w / 2 + 4, w / 2 - 4, saddle + 20, saddle + 56), level: 0.3 },
    ],
    koguchi: [{ id: 'kido', name: '木戸', at: [0, saddle - 16] }],
    paths: [{ pts: [[0, saddle - len / 2], [0, saddle], [0, saddle + 20], [0, saddle + 56]] }],
    yagura: [{ id: 'monomiL', at: [-w / 2 - 2, saddle] }, { id: 'monomiR', at: [w / 2 + 2, saddle] }],
  };
}

// 森林砦：周りを森（groves）に囲まれ、見通しが悪い。伏兵が置きやすい（fort-spec 4・23・24）
export function forestFortPlan(o = {}) {
  const { r = 50, name = '森林砦', groveR = 60 } = o;
  return {
    name,
    kuruwa: [
      { id: 'honjin', name: '本陣', poly: rectPoly(-r * 0.4, r * 0.4, -r * 0.4, r * 0.4), level: 0.2, wall: 'palisade', gapAt: [0, -r * 0.4] },
    ],
    koguchi: [{ id: 'kido', name: '木戸', at: [0, -r * 0.4] }],
    paths: [{ pts: [[0, -r * 1.6], [0, -r * 0.4], [0, 0]] }],
    groves: [{ x: 0, z: 0, r: groveR }],   // 戦の定義の側で world.def.groves に混ぜ、森の見通し減（siege_vis.js）を効かせる
  };
}

// ======================================================================
// 城主の居所（kaito 10/1）：城主は本丸の天守か御殿の、いちばん上の床にいて、旗本に守られる。
// 攻め手がその床へ上がる（spot から reachR の内・同じ高さ）までは討てない（狙われず、傷も残らない）。
// 上がる口（天守の梯子の足もと・御殿の縁側）には旗本を立たせる。天守の無い頃の城は御殿の中に置く。
// o: { name, spot:{x,z}, facing, mouth:{x,z}（旗本の立つ上がり口）, guardN（既定 6）, reachR（既定 3.5）,
//      team（既定 1）, foeTeam（既定 0）, faction, armor, flag, hat, haori, onReach() }
// 戻り値 K：K.lord（城主の兵）・K.guard（旗本の隊）・K.reached・K.down（討たれたか）・K.tick()（毎コマ）
// ======================================================================
export function makeLordKeep(...a) { return drainSteps(makeLordKeepK(...a)); }
export function* makeLordKeepK(rt, o) {
  const A = rt.army, W = rt.world;
  const team = o.team ?? 1, foe = o.foeTeam ?? 0, R = o.reachR ?? 3.5;
  // 中に入れる建物（naka.js）の内なら、城主は最上階（御殿は奥の間）の奥。近習が階ごとに守り、上がり口の外を旗本が守る
  const I = o.naka || (o.spot ? nakaFind(o.spot.x, o.spot.z) : null);
  if (I && rt.castleSeat && rt.castleSeat.naka === I) rt.castleSeat.used = true;   // 定義が自分で城主を置いた（taisho.js は動かさない）
  const spot = I ? { x: I.lordSpot.x, z: I.lordSpot.z } : { x: o.spot.x, z: o.spot.z };
  yield 1; spot.y = I ? I.lordSpot.y : groundAt(W, spot.x, spot.z, 999);   // いちばん上の床（天守の最上階・御殿の床）
  const look = { armor: o.armor, flag: o.flag };
  // o.lordUnit：もういる大将（陣所の大将など。taisho.js が城の中へ移す）。無ければここで出す
  let lordG, lord;
  if (o.lordUnit) {
    lord = o.lordUnit; lordG = lord.group || A.addGroup({ team, faction: o.faction, name: `${o.name}の居所`, order: 'hold', anchor: { x: spot.x, z: spot.z }, morale: 100, aggro: 2, noRout: true });
    lordG.anchor = { x: spot.x, z: spot.z }; lordG.order = 'hold'; lordG.aggro = 2;
    lord.pos.x = spot.x; lord.pos.z = spot.z; yield 1; if (lord.mesh) lord.mesh.position.set(spot.x, spot.y, spot.z);
  } else {
    lordG = A.addGroup({ team, faction: o.faction, name: `${o.name}の居所`, order: 'hold', anchor: { x: spot.x, z: spot.z }, facing: o.facing ?? 0, morale: 100, aggro: 2, noRout: true });
    A.spawn(lordG, [{ type: 'busho', n: 1, o: { x: spot.x, z: spot.z, heading: o.facing ?? 0, name: o.name, hat: o.hat, haori: o.haori, ...look } }]);
    lord = lordG.units[0];
  }
  if (lord) { lord.pos.y = spot.y; lord.keep = true; lordG.leader = lord; }
  const m = I ? I.doorOut : (o.mouth || spot);
  yield 1; const guard = A.addGroup({ team, faction: o.faction, name: `${o.name}の旗本`, order: 'hold', anchor: { x: m.x, z: m.z }, facing: o.facing ?? 0, morale: 100, aggro: 7, width: 5, noRout: true });
  A.spawn(guard, [{ type: 'samurai', n: I ? Math.max(8, (o.guardN ?? 6) - 2) : Math.max(10, o.guardN ?? 6), o: { ...look } }]);   // 城の主も侍の旗本が大勢で囲む（11/3）
  // 近習：建物の中の階ごと（御殿は奥の間の口）に二人ずつ。その階の床に立たせる（units.js が床の高さを保つ）
  const kin = I ? makeInteriorGuards(rt, I, { team, faction: o.faction, ...look }) : [];
  if (I) {
    const Ls = I.levels;
    // 踏み込んだ時の台詞と、上の階へ上がった時の台詞（同じ文は一度だけ）
    I.onEnter = (rt2) => {
      rt2.say(`${o.name}の近習`, '曲者じゃ。殿をお守りせよ', 3);
      if (rt2.bark) rt2.bark(Ls.length > 1 ? `${o.name}は上の階。階段を上れ` : `${o.name}は奥の間にいる`);
    };
    if (Ls.length > 1) I.onLevel = (rt2, I2, k) => { if (k === Ls.length - 1) rt2.say(o.name, 'ここまで上がって来たか。相手になろう', 3); };
  }
  const hp0 = lord ? lord.hp : 0;
  yield 1; const K = {
    lord, guard, spot, reached: false, kin, naka: I, where: I ? I.where : null,
    // 任務の印の行き先（中に入れる建物は、戸口→階段→奥の間→城主と一歩ずつ指す）
    guide: I ? nakaGuide(I, () => (lord && lord.alive ? lord.pos : null)) : () => (lord && lord.alive ? lord.pos : null),
    get down() { return !lord || !lord.alive; },
    tick() {
      if (!lord || !lord.alive || K.reached) return;
      // 上がるまでは居所から動かさず、狙わせず、傷も残さない（下から撃たれても倒れない）
      lord.noTarget = true;
      if (lord.hp < hp0) lord.hp = hp0;
      lord.pos.x = spot.x; lord.pos.z = spot.z; lord.pos.y = spot.y;
      if (lord.vel) { lord.vel.x = 0; lord.vel.z = 0; }
      let up = false;
      A.forNear(spot.x, spot.z, R, (u) => {
        if (!up && u.alive && u.team === foe && !u.isStruct && Math.abs((u.pos.y || 0) - spot.y) < 1.3) up = true;
      });
      if (up) {
        K.reached = true;
        lord.noTarget = false;
        lordG.aggro = 6;
        if (o.onReach) o.onReach();
      }
    },
  };
  return K;
}

// 陣城（攻め手の付城・包囲の前線基地。fort-spec 35・36：三木の付城・鳥取の太閤ヶ平・岩村の水晶山）。
// 柵・土塁・物見櫓だけの簡素な一区画。本陣を見下ろす高所に置く想定（level は呼び手が o.level で渡す）
export function jinshiroFortPlan(o = {}) {
  const { r = 34, name = '陣城', level = 0.4 } = o;
  return {
    name,
    kuruwa: [
      { id: 'honjin', name: '陣', poly: rectPoly(-r, r, -r, r), level, wall: 'dobei', gapAt: [0, -r] },
    ],
    koguchi: [{ id: 'kido', name: '木戸', at: [0, -r] }],
    paths: [{ pts: [[0, -r * 3], [0, -r]] }],
    yagura: [{ id: 'monomi', at: [0, r * 0.5] }],
  };
}

// 兵を置く：曲輪の真ん中に、渡された名簿（bhelp の list と同じ形）で敵の隊を作る
export function garrisonKuruwa(rt, enemyGroupFn, C, id, faction, list, o = {}) {
  const k = C.kuruwa[id];
  if (!k) return null;
  return enemyGroupFn(rt, { faction, name: (o.name || k.name + 'の守り'), anchor: { x: k.centroid.x, z: k.centroid.z }, facing: o.facing ?? 0, order: 'hold', aggro: o.aggro ?? 12, width: o.width ?? 8, morale: o.morale ?? 90, fleeDir: o.fleeDir || { x: 0, z: -1 }, dmgMult: o.dmgMult ?? 0.7 }, list);
}
