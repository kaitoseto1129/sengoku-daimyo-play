// ======================================================================
// 12/14 kaito（関ヶ原・徳川編を Web 版で遊んで）：
//   ②「敵陣見えるけど、全然陣形っぽくない」＝宇喜多の先手が幟五本と足軽五〜六人
//   ⑤「軍勢の衝突が真ん中だけじゃない。大勢がちゃんと前線に出ないと」「ここら辺も戦ってないと（北の小西・石田の前）」
//   ⑤「後ろに味方も見えない」「こっちは誰もいない（南西の丘の側）」
// 本物の兵は上限（250）のまま。軽い作り（world_army.js の addDistantArmy・addClash）で
//   ・宇喜多の先手：明石全登の隊の後ろに、鉄砲の列・槍の列・旗と騎馬の列の厚い陣（明石の隊に付いて動く・崩れれば崩れる）
//   ・南北に長い一本の前線：史実の当たり（docs/fujin/k06_sekigahara.md）で六か所の斬り合いを足す（jindate の三か所と合わせて九か所）
//       北から：石田 対 細川・加藤／小西の二の備 対 寺沢・古田／小西 対 田中・筒井／宇喜多の二番手 対 福島・加藤／
//               宇喜多 対 井伊・松平（藤下の南西の丘の側）／平塚・戸田 対 京極・寺沢
//   ・東軍の後詰め：前線の後ろ（東）に、福島・加藤・筒井・井伊・松平・本多の後備えの列（振り返っても味方の旗が並ぶ）
// どれも兵力の数・当たり・勝ち負け・bot には入れない（host:false・farFill・noWake）。口火（③）の前は斬り合いを寄せない（間を空けて向き合う）。
// 入れ方：b_k06_sekigahara.js の setup で install(rt, P) を一度、update で tick(rt) を毎コマ。?k1214zen=0 で前
// ======================================================================
import { flagTexture } from '../textures.js';
import { isTouch } from '../touch.js';
import { clash } from '../b_sekigahara.js';
import { sonaeById } from '../army_depth.js';
// 12/14 act bot ★★43回「味方の兵が遠景の大軍 #25（島左近の描いた備・-592,-309）の中」：本物の島左近の隊（F.sakonG）が出たら、陣立て表の描いた島左近の備は本物へ替わったとして描かない（同じ隊の二重を消す）。?k1214sakon=0 で前
const SAKON1214 = typeof location === 'undefined' || !/[?&]k1214sakon=0(&|$)/.test(location.search);

export const ZEN1214 = !/[?&]k1214zen=0(&|$)/.test(globalThis.location?.search || '');
const E = -Math.PI / 2, Wf = Math.PI / 2;   // 東軍は西を向く・西軍は東を向く
const TK = 0x24221f, WS = 0x2c2a2a;

const FOLLOW1214 = typeof location === 'undefined' || !/[?&]k1214follow=0(&|$)/.test(location.search);
// 12/15 kaito「関ヶ原どう」（本陣が近くから三万の厚みに見えない）：幕のまわりの三つの塊（近づくと本物に替わる）を、遊び手の来る西の斜面に密に寄せる（数は同じ・重さは増えない）。?k1214tight=0 で前
const TIGHT = typeof location === 'undefined' || !/[?&]k1214tight=0(&|$)/.test(location.search);
const ROAD1215 = typeof location === 'undefined' || !/[?&]k1215road=0(&|$)/.test(location.search);
// 12/15 kaito 関ヶ原の全体の地図「この兵感がしない」（地図に並ぶ福島の足軽・藤堂の足軽などの備が、戦場では姿が無い＝印だけ）：
//   布陣の表の行のうち、まだ本物で立っていない取っておきの行（F._fjPend・近づけば本物で立つ）に、その持ち場で軽い作りの姿を付ける（霧の手前は flat_rule で描かない）。
//   本物で立ったら姿を隠す。兵力に数えない（host:false）・本物に替えない（noWake）。?k1215pend=0 で前
const PEND1215 = typeof location === 'undefined' || !/[?&]k1215pend=0(&|$)/.test(location.search);
function pendShapes(rt, st) {
  const W = rt.world, pend = rt.flags._fjPend || [];
  // 取っておきの列は毎秒作り直され、持ち場も少し動くので、行の名（一・二…の番号を除く）で一つの塊にまとめる（福島の足軽 一〜九＝一つの塊）
  const base = (s) => String(s || '').replace(/[\s・]*(?:[一二三四五六七八九十]+|\d+)$/u, '').trim();
  const fam = new Map();
  for (const r of pend) {
    if (!r || !Number.isFinite(r.x) || !Number.isFinite(r.z)) continue;
    const k = `${r.side ? 1 : 0}|${base(r.name)}`, f = fam.get(k);
    if (f) { f.n++; f.x += r.x; f.z += r.z; } else fam.set(k, { r, n: 1, x: r.x, z: r.z });
  }
  const M = st.pendG || (st.pendG = new Map());
  for (const [k, g] of M) if (g && g.visible !== fam.has(k)) g.visible = fam.has(k);
  for (const [k, f] of fam) {
    if (M.has(k)) continue;
    const r = f.r, x = f.x / f.n, z = f.z / f.n, nb = Math.min(4, f.n);
    let g = null;
    if (M.size < 40) try {
      g = W.addDistantArmy({ host: false, farFill: true, kind: 'mixed', flagRate: 0.4, x, z, w: 24 + nb * 10, d: 12 + nb * 2,
        count: (isTouch ? 36 : 60) + nb * (isTouch ? 14 : 25), facing: r.facing ?? (r.side ? Wf : E), team: r.side ? 1 : 0, armor: r.armor ?? (r.side ? WS : TK), flag: r.flag, mon: r.flag,
        flagTex: flagTexture(r.flag), sayu: true, fakeNear: 6, seed: 12190 + M.size });
      if (g?.army) g.army.noWake = true;
    } catch (e) { g = null; }
    M.set(k, g);
  }
}
const HNEAR = typeof location === 'undefined' || !/[?&]k1214hnear=0(&|$)/.test(location.search);
export function install(rt, P) {
  if (!ZEN1214) return null;
  const W = rt.world, F = rt.flags;
  if (!W || !W.addDistantArmy) return null;
  const n = (a, b) => (isTouch ? a : b);
  // 軽い兵は本人の四十m の内は描かない（K820）。本物に替えない（noWake）・兵力に数えない（host:false）
  const mk = (o) => {
    try {
      const g = W.addDistantArmy({ host: false, farFill: true, kind: 'mixed', flagRate: 0.35, mon: o.flag, sayu: true, fakeNear: 6, ...o, flagTex: flagTexture(o.flag) });
      if (g?.army) g.army.noWake = true;
      return g;
    } catch (e) { return null; }
  };
  const cl = (o) => {
    try {
      const C = clash(rt, { host: false, noRout: true, noWake: true, killRate: 0.003, maxDrift: 8, corpses: 6, nearHide: 0, gap0: 18, sayu: true, fakeNear: 6, ...o });
      return C;
    } catch (e) { return null; }
  };
  const { UKITA_F, FUKU, KONISHI, SAKON, HIRA, TODO_P } = P;
  // 12/15 kaito（段1「戦場が広いのはいいけど、その分兵がいない」）：桃配山から両陣の間への道の左右（百m ほど外）に、東軍の後ろの備を軽い作りで並べる
  //   （家康の旗本の先備・浅野幸長・生駒一正・京極高知の手と荷駄。南宮山の毛利へ備えた後ろの手は南東を向く）。?k1215road=0 で前
  let road = null;
  if (ROAD1215 && P.SPAWN && P.START) {
    const at = (t, side) => { const dx = P.START.x - P.SPAWN.x, dz = P.START.z - P.SPAWN.z, L = Math.hypot(dx, dz) || 1; return { x: P.SPAWN.x + dx * t - dz / L * side, z: P.SPAWN.z + dz * t + dx / L * side }; };
    const R = [[0.18, 110, 'tokugawa', TK, 0, 12181], [0.32, -120, 'asano', TK, 0.8, 12182], [0.52, 115, 'tokugawa', TK, 0, 12183], [0.62, -110, 'ikoma', TK, 0.8, 12184], [0.84, -105, 'kyogoku', TK, 0, 12185]];
    road = R.map(([t, side, flag, armor, face, seed]) => { const q = at(t, side); return mk({ x: q.x, z: q.z, w: 54, d: 14, count: n(60, 130), facing: face || E, team: 0, armor, flag, flagRate: 0.5, seed }); });
  }
  // ---- 宇喜多の先手の厚い陣（明石全登の隊の後ろ。前から鉄砲・槍・旗と騎馬） ----
  const S = {
    gun: mk({ x: UKITA_F.x - 8, z: UKITA_F.z, w: 58, d: 6, count: n(44, 80), facing: Wf, team: 1, armor: WS, flag: 'ukita', kind: 'gun', flagRate: 0.1, seed: 12141 }),
    yari: mk({ x: UKITA_F.x - 20, z: UKITA_F.z, w: 66, d: 12, count: n(80, 160), facing: Wf, team: 1, armor: WS, flag: 'ukita', kind: 'spear', flagRate: 0.3, seed: 12142 }),
    hata: mk({ x: UKITA_F.x - 36, z: UKITA_F.z, w: 52, d: 10, count: n(40, 80), facing: Wf, team: 1, armor: WS, flag: 'ukita', kind: 'mixed', flagRate: 0.7, seed: 12143 }),
    uma: mk({ x: UKITA_F.x - 48, z: UKITA_F.z, w: 36, d: 8, count: n(14, 26), facing: Wf, team: 1, armor: WS, flag: 'ukita', kind: 'cavalry', flagRate: 0.5, seed: 12144 }),
  };
  // 明石の隊に付いて動く（gap は明石の真ん中から後ろへの m）
  const gaps = { gun: 8, yari: 20, hata: 36, uma: 48 };
  for (const k of Object.keys(S)) S[k]?.follow?.(() => {
    const g = F.akashi;
    if (!g || g.routed || !g.count || !g.center) return null;
    const c = g.center(F._zsAk || (F._zsAk = {}));
    return { x: c.x, z: c.z, facing: Wf };
  }, { gap: gaps[k], speed: 3 });
  // ---- 南北に長い前線（はじめは十八m 空けて向き合う。③の口火で寄せ合う） ----
  const C = {
    ishida: cl({ x: SAKON.x + 80, z: SAKON.z + 40, facing: E, w: 40, seed: 12151,
      A: { flag: 'kuyo', armor: TK, count: n(50, 100), flagRate: 0.25, guns: true }, B: { flag: 'ishida', armor: WS, count: n(50, 100), flagRate: 0.28, guns: true } }),
    konishi2: cl({ x: KONISHI.x + 120, z: KONISHI.z - 70, facing: E, w: 36, seed: 12152,
      A: { flag: 'furuta', armor: TK, count: n(45, 90), flagRate: 0.25 }, B: { flag: 'konishi', armor: WS, count: n(45, 90), flagRate: 0.28 } }),
    konishi: cl({ x: KONISHI.x + 120, z: KONISHI.z + 10, facing: E, w: 40, seed: 12153,
      A: { flag: 'umebachi', armor: TK, count: n(50, 100), flagRate: 0.25, guns: true }, B: { flag: 'konishi', armor: WS, count: n(55, 110), flagRate: 0.28 } }),
    ukita2: cl({ x: UKITA_F.x + 30, z: UKITA_F.z - 62, facing: E, w: 38, seed: 12154,
      A: { flag: 'sagarifuji', armor: TK, count: n(50, 100), flagRate: 0.25 }, B: { flag: 'ukita', armor: WS, count: n(55, 110), flagRate: 0.3 } }),
    fujishita: cl({ x: UKITA_F.x + 18, z: UKITA_F.z + 92, facing: E, w: 40, seed: 12155,
      A: { flag: 'ii', armor: 0x8e1f16, count: n(50, 100), flagRate: 0.28 }, B: { flag: 'ukita', armor: WS, count: n(55, 110), flagRate: 0.3, guns: true } }),
    hira: cl({ x: HIRA.x + 70, z: (HIRA.z + TODO_P.z) / 2 - 30, facing: E, w: 38, seed: 12156,
      A: { flag: 'kyogoku', armor: TK, count: n(45, 90), flagRate: 0.25 }, B: { flag: 'otani', armor: WS, count: n(45, 90), flagRate: 0.28 } }),
  };
  // ---- 東軍の後詰め（前線の後ろ・東。振り返っても旗の列が見える。本人の道〔福島の脇〕は空ける） ----
  const B = {
    fuku: mk({ x: FUKU.x - 20, z: FUKU.z - 120, w: 54, d: 14, count: n(70, 140), facing: E, team: 0, armor: TK, flag: 'fukushima', flagRate: 0.5, seed: 12161 }),
    kato: mk({ x: FUKU.x + 10, z: FUKU.z - 210, w: 50, d: 12, count: n(60, 120), facing: E, team: 0, armor: TK, flag: 'sagarifuji', flagRate: 0.5, seed: 12162 }),
    tsutsui: mk({ x: FUKU.x + 70, z: FUKU.z - 150, w: 44, d: 12, count: n(50, 100), facing: E, team: 0, armor: TK, flag: 'umebachi', flagRate: 0.5, seed: 12163 }),
    ii: mk({ x: FUKU.x - 10, z: FUKU.z + 90, w: 50, d: 12, count: n(60, 120), facing: E, team: 0, armor: 0x8e1f16, flag: 'ii', flagRate: 0.5, seed: 12164 }),
    tadayoshi: mk({ x: FUKU.x + 70, z: FUKU.z + 80, w: 50, d: 12, count: n(60, 120), facing: E, team: 0, armor: TK, flag: 'tokugawa', flagRate: 0.5, seed: 12165 }),
    honda: mk({ x: FUKU.x + 130, z: FUKU.z - 40, w: 60, d: 14, count: n(60, 130), facing: E, team: 0, armor: TK, flag: 'honda', flagRate: 0.55, seed: 12166 }),
  };
  // ---- 家康の本陣（桃配山）の旗本・馬廻 三万（12/14 kaito「本陣にほぼ誰もいない」）：山の上の幕を囲む四つの塊と、裾の東西の厚い列。金扇の馬印は b_k06 の umaFollow ----
  const IE = P.IEYASU0;
  const H = IE ? {
    n1: mk({ x: IE.x + (TIGHT ? -6 : 4), z: IE.z + (TIGHT ? -30 : -46), w: TIGHT ? 30 : 48, d: TIGHT ? 12 : 14, count: n(60, 130), facing: E, team: 0, armor: TK, flag: 'tokugawa', flagRate: 0.55, seed: 12171 }),
    s1: mk({ x: IE.x + (TIGHT ? -6 : 4), z: IE.z + (TIGHT ? 30 : 48), w: TIGHT ? 30 : 48, d: TIGHT ? 12 : 14, count: n(60, 130), facing: E, team: 0, armor: TK, flag: 'onri', flagRate: 0.55, seed: 12172 }),
    w1: mk({ x: IE.x - (TIGHT ? 32 : 44), z: IE.z, w: TIGHT ? 44 : 16, d: TIGHT ? 12 : 56, count: n(70, 150), facing: E, team: 0, armor: TK, flag: 'tokugawa', flagRate: 0.5, seed: 12173 }),
    e1: mk({ x: IE.x + 50, z: IE.z, w: 16, d: 56, count: n(50, 110), facing: E, team: 0, armor: TK, flag: 'onri', flagRate: 0.5, seed: 12174 }),
    w2: mk({ x: IE.x - 86, z: IE.z + 10, w: 70, d: 18, count: n(90, 200), facing: E, team: 0, armor: TK, flag: 'tokugawa', flagRate: 0.45, seed: 12175 }),
    e2: mk({ x: IE.x + 96, z: IE.z - 6, w: 70, d: 18, count: n(80, 180), facing: E, team: 0, armor: TK, flag: 'tokugawa', flagRate: 0.45, seed: 12176 }),
    uma: mk({ x: IE.x - 30, z: IE.z - 70, w: 40, d: 10, count: n(16, 30), facing: E, team: 0, armor: TK, flag: 'tokugawa', kind: 'cavalry', flagRate: 0.5, seed: 12177 }),
  } : {};
  // 12/14 kaito（本陣が見えない）：霧の手前（およそ九十m）は軽い兵を描かない決まり（flat_rule.js）なので、本陣の旗本は近づけば本物の兵に替える（noWake を外す・本物の上限 250 の内）。?k1214hnear=0 で前
  //   重さを増やさないよう、替えるのは幕のまわりの三つ（北・南・西の内の塊）だけ。外の列は遠くから見える軽い兵のまま
  if (HNEAR) for (const k of ['n1', 's1', 'w1']) if (H[k]?.army) H[k].army.noWake = false;
  // 本陣が陣場野へ進む時（史実：昼前に桃配山から陣場野へ）は、前の三つの塊が家康に付いて進む（山の上には留守の塊が残る）
  for (const [k, gap] of [['w1', 18], ['w2', 40], ['uma', 30]]) H[k]?.follow?.(() => {
    const u = F.ieyasuU;
    if (!(F.honjinMoving || F.jinba) || !u || !u.alive) return null;
    // 12/14 act bot ★★「味方が遠景の大軍の中」：家康が陣場野（x≈−136）より西の斬り合いへ寄っても、軽い旗本は陣場野の西で止まる（本物の斬り合いに重ねない）
    if (FOLLOW1214 && u.pos.x < -190) return null;
    return { x: u.pos.x, z: u.pos.z, facing: E };
  }, { gap, speed: 3.2 });
  const st = { S, C, B, H, road, step: -1, P };
  F._zen = st;
  return st;
}

export function tick(rt) {
  const F = rt.flags, st = F._zen;
  if (!st || rt.over) return;
  if (PEND1215 && (rt.t || 0) >= (st.pendT || 0)) { st.pendT = (rt.t || 0) + 1; pendShapes(rt, st); }
  if (SAKON1214 && !st.sakonSwap && F.sakonG && F.depth?.B) {
    // gone だけでは描く側（army_depth_view の V.vis）が毎コマ見せ直す。描いた体・旗・後ろの列を隠し、描く側の表から外す（考えの数は表のまま）
    const V = F.depth, so = sonaeById(V.B, 'sakon');
    if (so) {
      so.gone = true; st.sakonSwap = true;
      const v = V.vis?.get(so);
      if (v) { if (v.g) v.g.visible = false; if (v.flag) v.flag.visible = false; for (const e of v.extra || []) e.visible = false; V.vis.delete(so); }
      if (V.tails) V.tails = V.tails.filter((t) => { if (t.s !== so) return true; if (t.g) t.g.visible = false; return false; });
    }
  }
  const try1 = (fn) => { try { fn(); } catch (e) { /* 軽い軍勢が無くても戦は進む */ } };
  // 宇喜多の先手が崩れたら（明石の隊が退く・尽きる）、後ろの厚い陣も崩れて退く
  if (!st.sRout && (F.westDown || F.won || (F.akashi && (F.akashi.routed || !F.akashi.count) && (F.step || 0) >= 5))) {
    st.sRout = true; try1(() => { for (const g of Object.values(st.S)) g?.rout?.({ hideAfter: 30 }); });
  }
  // 寝返りで大谷が崩れ、宇喜多・小西も崩れる（十五分の流れでは段の番号でなく印で見る）。石田の前は柵の段（左近が退く）まで残す
  if (!st.wRout && (F.otaniDown || F.westDown)) {
    st.wRout = true;
    try1(() => { st.C.hira?.rout?.('B', { from: 1, minFight: 1 }); st.C.ukita2?.rout?.('B', { from: 1, minFight: 1 }); st.C.fujishita?.rout?.('B', { from: 1, minFight: 1 }); });
    rt.after(10, () => { if (!rt.over) try1(() => { st.C.konishi?.rout?.('B', { from: 1, minFight: 1 }); st.C.konishi2?.rout?.('B', { from: 1, minFight: 1 }); }); });
  }
  if (!st.iRout && (F.sakonDown || F.won)) { st.iRout = true; try1(() => st.C.ishida?.rout?.('B', { from: -1, minFight: 1 })); }
  const step = F.step || 0;
  if (step === st.step) return;
  st.step = step;
  const C = st.C;
  if (step === 3) {
    // 怒った福島の突撃と共に、宇喜多の二番手・藤下の南西でも槍が合う
    try1(() => { C.ukita2?.go?.(); C.fujishita?.go?.(); });
    rt.after(8, () => { if (!rt.over) try1(() => C.fujishita?.volley?.('B')); });
  } else if (step === 4) {
    // 北から南まで、前線のどこにも戦っていない所を残さない
    try1(() => { C.konishi?.go?.(); C.konishi2?.go?.(); C.hira?.go?.(); });
    rt.after(6, () => { if (!rt.over) try1(() => { C.ishida?.go?.(); C.konishi?.volley?.('A'); }); });
    rt.after(16, () => { if (!rt.over) try1(() => C.ishida?.volley?.('B')); });
  } else if (step === 5) {
    // 西軍の粘り：宇喜多の二番手が福島・加藤を押し返す
    try1(() => { C.ukita2?.push?.('B', 0.4); C.fujishita?.push?.('B', 0.3); });
  }
}
