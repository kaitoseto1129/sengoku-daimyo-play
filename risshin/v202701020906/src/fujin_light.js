// ======================================================================
// K794（kaito 12/06 関ヶ原の遠くの翼に丸「配置したことになってるけど実際の戦に反映されてない・近づいたら消える」）
//   布陣の表（fujin_layout.js の FUJIN）の行のうち、まだ本物で立っていない行（取っておき _fjPend・次のコマ _fjNext）の場所に、
//   同じ備の軽い描き（立体の軽い兵・addDistantArmy。霧の手前でも描ける sayu の口）を置く。旗・具足・向き・幅は表の行のまま。
//   本人が近づいてその行が本物の備で立てば（fujin_place.js placeRows）、その場で軽い描きを隠す＝本物に入れ替わる。
//   遠く離れて本物が片付けられれば（releaseFar）、また軽い描きを出す。軽い描きは本人とカメラの 60m の内は描かない
//   （本物は 90m の内で、軽い描きの持ち場そのものに立つ〔携帯は上限を 12 人まで越えてよい・パソコンは上限の 60 人先まで・小さな塊〕ので、近づいて消える間が無い）。作り物の翼（sayu_army.js）とは違い、場所と数は表の本物の行と一つ。
//   重さ：一秒に一度だけ見る。形は行ごとに一度だけ作り（一秒に三つまで）、隠す・出すは visible だけ。軽い兵の数は携帯 600・ほか 2400 まで（表の行の数で割り、遠い行まで行き渡らせる）。
//   止める：?k794=0（fujin_place.js の K794）・表の noLight: true
// ======================================================================
import { isTouch } from './touch.js';
import { fujinFor, K794, rowKey } from './fujin_place.js';
import { inViewSpot, inFrameSpot } from './spawn_sight.js';

const BUDGET = isTouch ? 600 : 2400;
const NEAR = 60;
const F01EDGE = !(typeof location !== 'undefined' && /[?&]f01edge=0\b/.test(location.search));
// 12/12 クラウドさ（重さ・全戦）：一秒に一度の見回りで軽い描きを三つまで一度に組んでいた（戸次川 iPhone 真似の開戦 44ms）。
//   一度の見回りで一つだけ組み、残りがあれば三分の一秒後にもう一度見る（一秒に三つまでは同じ・描きの場所と数は同じ）。?k1212fl=0 で前
const K1212FL = !(typeof location !== 'undefined' && /[?&]k1212fl=0\b/.test(location.search));
const THB = !(typeof location !== 'undefined' && /[?&]k1223thb=0\b/.test(location.search));
// 12/23 K285・K1233（kaito 12/20「近づくと兵が消えるのとか治ってないし」）：細い本物の行の後ろに残した軽い描きは本物に替わらず、本人の 40m の輪で目の前で消えていた
//   （天王寺 本多忠朝の先手へ歩く描かずの数え kieru_walk.mjs：束 216 人が消え→0・画面の本物は 50 前後のまま）。本物の行が立てば軽い描きは隠す（K823 の残しをやめる）。?k1223nf=0 か ?k823thin=1 で前
// 12/25 クラウド t09（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：本物の行が立った時、その行の軽い描きが画面の中に映っていてもその場で隠していた
//   （山中城 山内一豊の隊へ歩く kieru_walk：束「秀次の後備え 東 六」48 人が本人の 29m・画面の中で消え、近くの本物は 4 人）。画面の中に映っている間は隠さず、画面の外へ外れた時に隠す。?k1225fv=0 で前
const K1225FV = !(typeof location !== 'undefined' && /[?&]k1225fv=0\b/.test(location.search));
// 12/25 クラウドせ（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」・稲葉山 TOUCH=1 の近づく試し）：携帯は本物の上限（150）が城方の待つ組で埋まり、
//   近い行が二〜九人でしか立たないのに、軽い描き（二十三人）は本人の 40m の輪で画面の中のまま消えていた（滝川一益の手へ歩く 44m・近くの本物 5 人）。
//   画面の中に映る軽い描きは、その行の本物が描きの人数に満たない間、輪を 10m に縮めて描き続ける（画面の外へ外れれば上の K1225FV が隠す・輪は 40m へ戻す）。?k1225ring=0 で前
const K1225RING = !(typeof location !== 'undefined' && /[?&]k1225ring=0\b/.test(location.search));
const K1225PD = !(typeof location !== 'undefined' && /[?&]k1225pd=0\b/.test(location.search));
const K1225R0 = !(typeof location !== 'undefined' && /[?&]k1225r0=0\b/.test(location.search));
// 12/26 クラウド 樫井の持ち主（同じ一番の禁止・樫井 TOUCH=1 の近づく試し kieru_walk：浅野知近の手へ歩く 41m で束「浅野の二陣 2西 二」13 人が画面の中で消えた）：
//   本物がまだ立たない取っておきの行は、映っている間だけ輪を 0 にしていたが、見張りは一秒に一度なので、枠の外にいた一秒の間に輪 40m へ戻り、
//   次の一秒の間にカメラが向くと、本人の 40m の内の兵が画面の中で消えた（見張りの時 映り0・輪40）。取っておきの行は枠の外でも輪とずらしを 0 のままにする
//   （本物が立てば、上の K1225FV が画面の外へ外れた時に束ごと隠す）。?k1226pk=0 で前
// 12/26 クラウド 信貴山の持ち主（同じ一番の禁止・信貴山 kieru_walk WARM=30 FROM=80：織田信忠の旗本へ歩く 76 秒で束「細川の後詰 二」の一人が本人の 6m・カメラの 7m・画面の中で輪に消えた）：
//   本物が崩れた・片付いた後で取っておきにも無い行（立ってもおらず待ってもいない行）は、映っている間 K1225FV で残すのに、輪は K1225RING の 10m のままだった。
//   その行も映っている間は輪とずらしを 0 にする（画面の外へ外れれば上で隠す）。?k1226or=0 で前
const K1226OR = !(typeof location !== 'undefined' && /[?&]k1226or=0\b/.test(location.search));
const K1226PK = !(typeof location !== 'undefined' && /[?&]k1226pk=0\b/.test(location.search));
// 12/25 クラウド 根来の持ち主（同じ一番の禁止・根来寺 TOUCH=1 の近づく試し kieru_walk：羽柴秀次の旗本へ歩く 36m で束「羽柴の谷の口の後詰 二」24 人が
//   本人の 13m・カメラの 17m・画面の枠の中で消えた。本物の行は立ったが、映る見立て inViewSpot が持ち場 _fjAt だけを見て、寺の堂の陰を「見えない」と数えていた）：
//   隠してよいかは、持ち場と今の体の真ん中（歩いている間はずれる）のどちらかが画面の枠の中なら映っているとする（建物の陰は見ない）。?k1225fr=0 で前
const K1225FR = !(typeof location !== 'undefined' && /[?&]k1225fr=0\b/.test(location.search));
// 12/26 K1226SZ（既定は切・?k1226sz=1 で入）：軽い描きの予算（携帯 600・ほか 2400）は開戦の時に本人に近い行で尽き、根白坂の「島津の寄せの後ろ」の奥の塊には
//   描きが一つも無いまま、歩いて寄ると本人の 31〜46m に本物が急に出た。印の行（表の k1226sz）だけは、予算が尽きた後も一塊 12 人で立てる。
//   立てるのは本人から（塊の手前の端で）70m より遠く・霧の端の 60m 先より近く・画の枠の外（霧の奥を含む）の時だけ。近づけば今の入れ替わりで本物になる
const K1226SZ = typeof location !== 'undefined' && /[?&]k1226sz=1(&|$)/.test(location.search);
const SZ_N = 12, SZ_GAP = 70, SZ_AHEAD = 60;
function szReady(rt, r, me, edge) {
  const d = Math.hypot(r.x - me.x, r.z - me.z) - edge;
  return d > SZ_GAP && d < (rt.scene?.fog?.far || 150) + SZ_AHEAD && !inFrameSpot(rt, r.x, r.z, edge + 4);
}
function seenL(rt, L) {
  const r = (L._fjE || 10) + 4;
  if (!K1225FR) return !!(L._fjAt && inViewSpot(rt, L._fjAt.x, L._fjAt.z, r));
  if (L._fjAt && inFrameSpot(rt, L._fjAt.x, L._fjAt.z, r)) return true;
  const A = L.army; if (!A) return false;
  return inFrameSpot(rt, L.position.x + (A.cx || 0) + (A.off?.x || 0), L.position.z + (A.cz || 0) + (A.off?.z || 0), r);
}
const K1223 = !(typeof location !== 'undefined' && /[?&](k1223nf=0|k823thin=1)\b/.test(location.search));
// 12/29 クラウド aimi v4（K1756-30「遠くの軍勢が黒い点と細い線の列で、大軍の厚みが無い」・K1226i 目の前の兵・紙 docs/specs/v4_atsumi_1229.md）：
//   携帯は軽い描きの予算 600 を表の全部の行へ開戦の時に配り切るので、六百人の備が一塊 12〜24 人（姉川：枠の中の軽い描き 60・敵 13,000 の側に映る兵 約 30）。
//   本人が近づく行だけ（霧の端の 12〜45m 先＝まだ映らない所）に、同じ備の軽い描きをもう一束（元の V4_MUL 倍まで・全部で V4_POOL 人まで）重ねて立てる。
//   出すのも外すのも映っていない時だけ（外すのは元の束が隠れた時か霧の端の 60m 先）。輪・ずらし・持ち場は元の束を毎回写す。
//   一コマの三角が V4_TRI を越えている間は新しく足さない（重い場面では増やさない）。?v4atsu=1 で入（既定は切）・携帯だけ
const V4ATSU = isTouch && typeof location !== 'undefined' && /[?&]v4atsu=1(&|$)/.test(location.search);
const V4Q = (k, fb) => +(typeof location !== 'undefined' && (new RegExp('[?&]' + k + '=(\\d+)').exec(location.search) || [])[1]) || fb;
const V4_POOL = V4Q('v4pool', 480), V4_TRI = V4Q('v4tri', 420000), V4_MUL = V4Q('v4mul', 4);
function v4Bonus(rt, S, me, bestR, mk) {
  const B = S.v4 || (S.v4 = { m: new Map(), used: 0, made: 0, kept: 0 });
  const cam = rt.camera, far = Math.min(rt.scene?.fog?.far || 150, cam?.far || 150);
  const dOf = (L) => Math.hypot(L._fjAt.x - me.x, L._fjAt.z - me.z) - (L._fjE || 0);
  // 写しと外し（外すのは映っていない時だけ）
  for (const [k, b] of B.m) {
    const L = S.m.get(k); if (!L || !L._fjAt) continue;
    if (b.on && (L.visible === false || dOf(L) > far + 60) && !seenL(rt, b.L)) { b.on = false; B.used -= b.n; }
    const v = b.on && L.visible !== false; if ((b.L.visible !== false) !== v) b.L.visible = v;
    if (!v) continue;
    const U = L.army?.U, V = b.L.army?.U;
    if (U && V) { if (U.uFakeNear && V.uFakeNear && V.uFakeNear.value !== U.uFakeNear.value) V.uFakeNear.value = U.uFakeNear.value; if (U.uFakeStag && V.uFakeStag && V.uFakeStag.value !== U.uFakeStag.value) V.uFakeStag.value = U.uFakeStag.value; }
    const d = Math.hypot(b.L._fjAt.x - L._fjAt.x, b.L._fjAt.z - L._fjAt.z);
    if (d > 1 && b.L.moveTo) { try { b.L.moveTo(L._fjAt.x, L._fjAt.z, Math.max(1, d / 3.6)); b.L._fjAt = { x: L._fjAt.x, z: L._fjAt.z }; } catch (e) { /* 動かせなければそのまま */ } }
  }
  // 足し（一度の見回りで一つ・まだ映らない霧の奥の行か、開戦の三十秒の内）
  if ((globalThis.__game?.renderer?.info?.render?.triangles || 0) > V4_TRI) return;
  // カメラの向く側の行を先に（後ろの行は後回し）・その中は近い順
  const fx = -cam.matrixWorld.elements[8], fz = -cam.matrixWorld.elements[10], cx = cam.position.x, cz = cam.position.z, early = (rt.t || 0) < 30;
  const C = B.c || (B.c = []); C.length = 0;
  for (const [k, L] of S.m) {
    if (!L || L.visible === false || !L._fjAt || !bestR.has(k)) continue;
    const b = B.m.get(k); if (b && (b.on || !b.n)) continue;
    const d = dOf(L);
    if (!(d < far + 45 && (early || d > far + 12 && !seenL(rt, L)))) continue;
    C.push([d + ((L._fjAt.x - cx) * fx + (L._fjAt.z - cz) * fz > 0 ? 0 : 1000), k]);
  }
  C.sort((p, q) => p[0] - q[0]);
  for (const [, k] of C) {
    const L = S.m.get(k), b = B.m.get(k);
    if (b) { if (B.used + b.n > V4_POOL) continue; b.on = true; B.used += b.n; B.kept++; continue; }
    const n = Math.min((L.army?.n || 12) * V4_MUL, V4_POOL - B.used); if (n < 12) continue;
    let L2 = null; try { L2 = mk(bestR.get(k), n, 7); } catch (e) { L2 = null; }
    if (!L2 || !L2.army) { B.m.set(k, { L: L2 || {}, n: 0, on: false }); continue; }
    L2._fjAt = { x: L._fjAt.x, z: L._fjAt.z }; L2._fjE = L._fjE;
    B.m.set(k, { L: L2, n, on: true }); B.used += n; B.made++;
    return;
  }
}
const THIN = typeof location !== 'undefined' && /[?&]k823thin=0\b/.test(location.search) || K1223 ? 0 : 20;   // これより少ない本物の行は軽い描きを残す   // 軽い描きを描かない輪（本人とカメラから）

function mkLight(rt, r, n, seed) {
  const L = rt.world.addDistantArmy({ x: r.x, z: r.z, w: Math.max(10, r.w || 20), d: Math.max(6, r.d || 10), count: n, facing: r.facing || 0,
    armor: r.armor, flag: r.flag, mon: r.flag, team: r.side, kind: r.cav ? 'cavalry' : 'mixed', seed,
    host: false, farFill: true, near: false, flagRate: 0.25, sayu: true, fakeNear: NEAR, fakeStag: 6 });
  if (L?.army) L.army.noWake = true;
  return L;
}
export function fujinLightTick(rt) {
  if (!K794) return;
  const T = fujinFor(rt); const F = rt.flags;
  if (!T || T.noLight || rt.def.ownFujin || !F._fj || !rt.world?.addDistantArmy) return;
  const S = F._fjLight || (F._fjLight = { t: 0, m: new Map(), left: BUDGET });
  if ((rt.t || 0) < S.t) return;
  S.t = (rt.t || 0) + 1;
  // 本物で立っている行（崩れず兵の残る組）
  const up = new Set(), upN = new Map();
  // 12/07 kaito「近づいたら消える・旗しか見えない・もう2度としないで」：本物の上限で小さく立った行（生きた兵が THIN 人に満たない）は、
  //   軽い描きを隠さずに本物の後ろへ残す（本人の 40m の内は輪で描かない）。?k823thin=0 で前
  const thin = new Map();
  for (const g of F._fj) if (g && g._fjR && !g.routed) { let n = 0; for (const u of g.units || []) if (u.alive && !u.gone) n++; if (n > 0) { const k = rowKey(g._fjR); up.add(k); upN.set(k, (upN.get(k) || 0) + n); if (THIN && n < THIN) thin.set(k, g); } }
  const wait = [...(F._fjPend || []), ...(F._fjNext || []), ...(rt.def.fujinHoldLight ? F._fjHeld || [] : [])].filter((r) => !r._cpR);   // _cpR：続けた後の見張りが立てない行（討ち尽くした備など・battle_checkpoint.js）
  // 12/15：def.fujinHoldLight＝数の枠で取り置いた行（_fjHeld）も描く（稲生）
  const want = new Set();
  const me = rt.player?.u?.pos;
  // 近い行から作る（作る数の予算が尽きたら遠い行は作らない）
  if (me && wait.length > 1) wait.sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z));
  let made = 0;
  // 12/07 K814（姉川 前波の脇備え 二・三）：同じ行の名札が取っておきに二つ（段の行き先と元の所）あると、遠い方が近い方の輪（8m）を 60m に戻していた。名札ごとに一番近い所で見る
  // 12/09 クラウド F01（1.11 近づくと消える兵・桶狭間 near_swap：行の真ん中が 75m の外の間に、幅の広い行の手前の端が 60m の輪で消え、82→70m で描く兵 108→68）：
  //   行の真ん中でなく、行の手前の端（真ん中から幅・奥行きの半分）で測る。?f01edge=0 で前
  const EDGE = (r) => F01EDGE ? Math.max(r.w || 20, r.d || 10) / 2 : 0;
  const nearK = new Set(); if (me) for (const r of wait) if (Math.hypot(r.x - me.x, r.z - me.z) - EDGE(r) < NEAR + 15) nearK.add(rowKey(r));
  //   武将に付けた行・段の行き先の行は、取っておきの間も持ち場が動く。描いた所に残すと、近づいた所に描きも本物も無い（戸次川 家久の旗本・山崎 羽柴の後備え）。
  //   名札ごとに本人に一番近い持ち場（placeRows が先に立てる所）へ描きを歩かせる（遠い所・画面の外は一息で）
  const bestR = new Map(); if (me) for (const r of wait) { const k = rowKey(r), q = bestR.get(k); if (!q || Math.hypot(r.x - me.x, r.z - me.z) < Math.hypot(q.x - me.x, q.z - me.z)) bestR.set(k, r); }
  for (const r of wait) {
    const k = rowKey(r);
    if (up.has(k)) continue;
    want.add(k);
    let L = S.m.get(k);
    if (L === undefined) {
      const sz = K1226SZ && r.k1226sz === true && S.left < 12;
      if (made >= 3 || (sz ? !(me && szReady(rt, r, me, EDGE(r))) : S.left < 12)) continue;
      // 12/15 kaito（人取橋「敵の布陣が一切見えない」）：開戦の三十秒の間は一コマに一つずつ組み、開戦の時から布陣の表の備を全部見せる（一つで十数 ms）
      if (K1212FL && made >= 1) { S.t = (rt.t || 0) + ((rt.t || 0) < 30 ? 0.04 : 0.34); continue; }
      // 12/15 kaito（人取橋「味方の数がとても少ない・史実は伊達七千・連合三万」）：軽い描きの人数を、両軍の史実の数の比で重みづける（多い側は四倍まで・少ない側は半分まで）
      if (S.wt === undefined) { S.wt = null; try { const f = rt.def.force?.(rt); const a = f && (f.a0 ?? f.a), bb = f && (f.b0 ?? f.b); if (a > 0 && bb > 0) { const q = bb / a; S.wt = [Math.max(0.5, Math.min(1, 1 / q)), Math.max(0.5, Math.min(4, q))]; } } catch (e) { S.wt = null; } }
      // 12/15：重みを掛けた後も予算（携帯 600・ほか 2400）に収まるよう、行の数を重みで数えて一つあたりを決める（川越：重みで予算を使い切り、遠い敵の備が描けなかった）
      if (!S.per) { let N = 0; for (const q of T.rows) { const w = S.wt ? S.wt[q.side ? 1 : 0] : 1; N += (q.blocks && q.blocks.length ? (isTouch ? Math.min(2, q.blocks.length) : q.blocks.length) : 1) * w; } S.per = Math.max(12, Math.min(isTouch ? 24 : 48, Math.floor(BUDGET / Math.max(1, N)))); }
      const wk = S.wt ? S.wt[r.side ? 1 : 0] : 1;
      const n = sz ? SZ_N : Math.max(12, Math.min(Math.round(S.per * wk), Math.round((r.count || 200) * (isTouch ? 0.06 : 0.12) * wk), S.left));
      if (rt.world.waterDepthAt?.(r.x, r.z) > 0.25) { S.m.set(k, null); continue; }
      try {
        L = mkLight(rt, r, n, 9400 + S.m.size * 13);
        if (L) { L._fjAt = { x: r.x, z: r.z }; L._fjE = EDGE(r); }   // K814：描いた所（本物はここに立ててから持ち場へ歩かせる・fujin_place.js）
        if (sz) S.sz = (S.sz || 0) + n; else S.left -= n;
        made++;
      } catch (e) { L = null; }
      S.m.set(k, L || null);
    }
    if (L && L.visible === false) L.visible = true;
    { const q = bestR.get(k); if (L && q && L._fjAt && L.moveTo && Math.hypot(L._fjAt.x - q.x, L._fjAt.z - q.z) > 15) {
      const d = Math.hypot(L._fjAt.x - q.x, L._fjAt.z - q.z), far = !me || Math.hypot(q.x - me.x, q.z - me.z) > 150;
      try { L.moveTo(q.x, q.z, far ? 0.2 : Math.max(1, d / 3.6)); L._fjAt = { x: q.x, z: q.z }; } catch (e) { /* 動かせなければ描いた所のまま */ } } }
    // 12/07 kaito「近づいたら消えた。一番やっちゃいけない」：本物の上限で行がまだ立たない間は、輪（60m）で隠さずに描き続ける（立てば下で隠す＝入れ替わる）
    const U = L && L.army && L.army.U;
    if (U && U.uFakeNear && me) { const v = nearK.has(k) || (L._fjAt && Math.hypot(L._fjAt.x - me.x, L._fjAt.z - me.z) - (L._fjE || 0) < NEAR + 15) ? 40 : NEAR; if (U.uFakeNear.value !== v) U.uFakeNear.value = v; }
  }
  // 本物で立った行・取っておきから外れた行の軽い描きは隠す
  for (const [k, L] of S.m) {
    if (!L) continue;
    const g = thin.get(k);
    if (g && !want.has(k)) {
      if (L.visible === false) L.visible = true;
      // 12/23 クラウド t01：真ん中へ歩かせると本物の兵が軽い描きの中に埋もれる（山崎 #27 加藤光泰）→本物の隊の後ろ（向きの逆へ 軽い描きの半幅＋八m）へ置く。?k1223thb=0 で前
      const c0 = g.center?.(), fw = THB && c0 && g.forward ? g.forward() : null, bk = fw ? (L._fjE || 10) + 8 : 0;
      const c = c0 && fw ? { x: c0.x - fw.x * bk, z: c0.z - fw.z * bk } : c0; if (c && L._fjAt && L.moveTo && Math.hypot(L._fjAt.x - c.x, L._fjAt.z - c.z) > 12) { try { L.moveTo(c.x, c.z, 1.5); L._fjAt = { x: c.x, z: c.z }; } catch (e) { /* 動かせなければそのまま */ } }
      const U = L.army && L.army.U; if (U && U.uFakeNear && U.uFakeNear.value !== 40) U.uFakeNear.value = 40;
      continue;
    }
    if (!want.has(k) && L.visible !== false && !(K1225FV && seenL(rt, L))) L.visible = false;
    if (K1225RING && me && L.visible !== false) {
      const U = L.army && L.army.U;
      if (U && U.uFakeNear) {
        const thinR = (upN.get(k) || 0) < (L.army.n || 0), seen = seenL(rt, L), see = thinR && seen;
        // 12/25 15 UTC クラウドせ（同じ一番の禁止・TOUCH=1 の近づく試し：姉川 束12人が 64m で輪 60m に・賤ヶ岳 14人が 64m・小牧 羽柴の後備え 54人が輪 10m＋ずらし 6m の 13〜15m で画面の中のまま消えた）：
        //   本物の行が立ち、軽い描きが映っている間（上の K1225FV で残した間）は、輪を 0・ずらしを 0 にして一人も消さない（画面の外か霧の奥へ出れば上で隠す）。?k1225r0=0 で前
        // 12/25 16 UTC クラウド 根来の持ち主（同じ一番の禁止・稲葉山 TGT='稲葉良通の西麓' TOUCH=1：束 23 人が本人の 7m・カメラの 15m で消えた。その行は本物がまだ立たない pend で、
        //   輪 10m の内の軽い兵は K1392 の升〔本人に付く味方が埋める〕の上で隠れた）：本物がまだ立たない取っておきの行も、映っている間は輪とずらしを 0 にする。?k1225pd=0 で前
        const up0 = K1225R0 && (seen && !want.has(k) && (up.has(k) || K1226OR) || K1225PD && want.has(k) && !up.has(k) && (seen || K1226PK)), US = U.uFakeStag;
        if (up0) { if (U.uFakeNear.value > 0) { if (!L._fjRing) L._fjRing = U.uFakeNear.value; U.uFakeNear.value = 0; } if (US && US.value > 0) { L._fjStag = US.value; US.value = 0; } }
        else if (see) { if (US && L._fjStag) { US.value = L._fjStag; L._fjStag = 0; } if (U.uFakeNear.value !== 10) { if (!L._fjRing) L._fjRing = U.uFakeNear.value; U.uFakeNear.value = 10; } }
        else { if (L._fjRing) { U.uFakeNear.value = L._fjRing; L._fjRing = 0; } if (US && L._fjStag) { US.value = L._fjStag; L._fjStag = 0; } }
      }
    }
  }
  if (V4ATSU && me && rt.camera) v4Bonus(rt, S, me, bestR, (r, n, k) => mkLight(rt, r, n, 9400 + (S.m.size + S.v4.m.size) * 13 + k));
}
