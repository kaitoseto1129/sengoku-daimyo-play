// 開戦の陣立ての地図（kaito 11/3）：真上から見た戦場に、両軍の備を色の点の塊、動きの向きを矢印、自分の行き先をピンで五秒ほど見せ、
//   自分の居場所へ寄りながら今のカメラへ降りる。合戦解説の動画（docs/yt_model_1102.md）と同じ墨色の地に藍と朱。
//   字は武将の名前と両軍の人数だけ。触る・キーで飛ばせる（ボタンは足さない）。地図は戦の定義（兵・遠景の大軍・地形・道・水）から作る。
//   地形と点は始めに一度だけ焼き、毎コマは焼いた絵と矢印・名前を描くだけ（毎コマ new しない）。
import { t7def } from './t7_flag.js';
import { K1916V } from './k1916v.js';
import * as THREE from 'three';
import { reduceMotion, S } from './settings.js';
import { missionTarget } from './mission_pin.js';
import { FUJIN } from './fujin_layout.js';
import { tr, isEn } from './i18n.js';   // 11/22 K516 天王寺・岡山の持ち主：英語の時、布陣図の名・所・人数も訳す（キャンバスの字は表の walk が届かず日本語のまま出ていた）
import { K1494 } from './k1304_pv.js';
import { sitesOf, drawCastleMark } from './map_sites.js';

// 12/28 T7 K1718（kaito 12/27「城責めですか？」＝八王子の布陣図に的の城も敵の印も無い）：城の戦の布陣図に、曲輪の形（3D の城を組む castle_plan.js の設計図の多角形そのまま）と
//   城の印、守り手の駒を必ず出す。始めに一度焼くだけ（毎コマの足し 0・3D の足し 0）。?t7shirozu=1 か ?try=1 で入・既定は切
const T7SZ = t7def('t7shirozu');
const K1216FZ = typeof location === 'undefined' || !/[?&]k1216fz=0(&|$)/.test(location.search);   // 12/16 駒の数を総勢に比例（introLayout の終わり）
// K1360（12/23）：触れて飛ばした時は、カメラが降りる時間を三分の一（0.6秒）にしてすぐ操作できるようにする。?k1360=0 で前の通り
const K1360T = !/[?&]k1360=0\b/.test(globalThis.location?.search || '');
// 12/27 立身 K1227SS（星1「始まるまで1分」・docs/specs/start_stop_1227.md）：時刻をコマごとに 0.1 秒までしか進めず、コマが 10 枚/秒を割る端末（布陣図は戦場の全部を映し、
//   後回しの描き方を組むので一番落ちる）では 6.8 秒の布陣図が遅回しで伸びていた（箱の iPhone 見なし・CPU 4 倍遅くで 30〜46 秒＝出陣→動くの 4 割）。
//   一コマに進める時刻を、本当に過ぎた時刻（一コマ 1 秒まで）にする。10 枚/秒以上の端末は前と同じ。?k1227ss=1（始まりと止まりの直しの一族の旗・既定は切）・実機の -autoplay x_ss1227 で入
const K1227SS = () => /[?&]k1227ss=1(&|$)/.test(globalThis.location?.search || '') || /(^|,)x_ss1227(,|$)/.test(String(globalThis.__autoplay || ''));
const HOLD = 5, DESCEND = 1.8, CAP = 900;   // 布陣図はゆっくり（kaito 11/3 AV17）。触る・キーで飛ばせる。11/6 BW・BX「始まりの待ちは15秒まで」で地図は七秒ほどに
const MINCHO = '"Hiragino Mincho ProN","Yu Mincho","YuMincho","Noto Serif JP",serif';

// 決まった種の乱数（戦ごとに同じ散らばり）
const K327FIT = !/[?&]k327fit=0\b/.test(typeof location !== 'undefined' ? location.search : '');
const K327FAR = !/[?&]k327far=0\b/.test(typeof location !== 'undefined' ? location.search : '');
function rng(seed) { let s = seed | 0 || 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// 戦の今の姿から地図の中身を拾う（描かない確かめでも呼べる。three の物は作らない）
export function introLayout(rt, opt = {}) {
  const W = rt.world, me = rt.player?.u, team = me ? me.team : 0;
  const ally = (t) => t === team;
  const dots = [[], []], blobs = [], names = [];   // dots[0] 味方・[1] 敵（x, z の並び）
  const R = rng(rt.index * 131 + 17);
  const push = (side, x, z) => { if (Number.isFinite(x) && Number.isFinite(z) && dots[side].length < CAP * 2) dots[side].push(x, z); };
  // 本物の兵：隊ごと。伏兵（隠れた隊）は見せない
  for (const g of rt.army?.groups || []) {
    if (!g.units || g.hidden || g.hideFlags || g.routed) continue;
    let n = 0, sx = 0, sz = 0;
    const side = ally(g.team) ? 0 : 1;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer || u.gone || u.type === 'dummy' || u.type === 'porter') continue;
      push(side, u.pos.x, u.pos.z); n++; sx += u.pos.x; sz += u.pos.z;
    }
    if (n >= 3) blobs.push({ side, x: sx / n, z: sz / n, n });
  }
  // 遠景の大軍（軽い作り）：数から広がりを見積もり、点を散らす
  const sides = rt.def.sides || {};
  for (const A of W?.armies || []) {
    if (!A.mesh || A.rout || A.hidden) continue;
    const n = (A.n || 0) - (A.took || 0);
    if (n < 6) continue;
    A.mesh.updateMatrixWorld();
    const e = A.mesh.matrixWorld.elements, ox = (A.cx || 0) + (A.off?.x || 0), oz = (A.cz || 0) + (A.off?.z || 0);
    const x = e[0] * ox + e[8] * oz + e[12], z = e[2] * ox + e[10] * oz + e[14];
    // 12/25 K327（桶狭間・小谷の軍議の図に地形が出ない）：本当の距離に置いた遠くの砦の軍（丸根・鷲津・大高・善照寺＝二〜四 km、虎御前山＝二 km）まで
    //   枠に入れると、戦場の四角が点になり紙の地に駒だけになる。戦場の広さの二倍半より外の軽い大軍は図に入れない。?k327far=0 で前
    if (K327FAR && Math.max(Math.abs(x), Math.abs(z)) > Math.max((W.half || 200) * 2.5, (W.half || 200) + 300)) continue;
    const t = A.team !== undefined ? A.team : sides.b && A.mon === sides.b.mon ? 1 : sides.a && A.mon === sides.a.mon ? 0 : 1;
    const side = ally(t) ? 0 : 1;
    const wd = Math.sqrt(n * 1.5 * 3), dp = n * 1.5 / wd, F = A.facing || 0, fc = Math.cos(F), fs = Math.sin(F);
    const k = Math.min(260, Math.max(12, Math.round(n / 3)));
    for (let i = 0; i < k; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()), lx = Math.cos(a) * r * wd / 2, lz = Math.sin(a) * r * dp / 2;
      push(side, x + lx * fc + lz * fs, z - lx * fs + lz * fc);
    }
    blobs.push({ side, x, z, n });
  }
  // 軽い大軍の押し合い：前線の列から後ろへ、残った数の厚み
  for (const Cl of W?.clashes || []) {
    if (!Cl.frontAt || !Cl.nb) continue;
    for (const Sd of [Cl.A, Cl.B]) {
      if (!Sd || !Sd.P || Sd.P.hidden || Sd.routed || !Sd.alive) continue;
      const t = Sd.P.team !== undefined ? Sd.P.team : Sd === Cl.A ? 0 : 1, side = ally(t) ? 0 : 1;
      const D = ((Sd.rows || 4) * 1.15 + (Sd.host ? 12 : 3)) * Math.max(0.3, Sd.alive / (Sd.n0 || Sd.alive)), g0 = (Cl.o && Cl.o.gap || 3.4) / 2;
      const k = Math.min(260, Math.max(12, Math.round(Sd.alive / 3)));
      let sx = 0, sz = 0;
      for (let i = 0; i < k; i++) {
        const p = Cl.frontAt(Math.floor(R() * Cl.nb), -Sd.sgn * (g0 + R() * D));
        if (p) { push(side, p.x, p.z); sx += p.x; sz += p.z; }
      }
      blobs.push({ side, x: sx / k, z: sz / k, n: Sd.alive });
    }
  }
  // 12/07 kaito（長谷堂・三増峠・十河で布陣図に敵が一つも無かった）：段ごとに敵が出る戦は、開戦の前に敵がまだいない。
  //   段の敵の出所（foes・waves・later の from）を駒にして置く。名は出さない（どの隊も同じ重さ）
  if (!blobs.some((b) => b.side === 1) && Array.isArray(rt.def.lightSteps)) {
    const cnt = (L) => (Array.isArray(L) ? L : []).reduce((a, o) => a + (+o?.n || 1), 0);
    const add = (f) => {
      const p = f && (f.from || f.at); if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return;
      const n = Math.max(6, cnt(typeof f.list === 'function' ? (() => { try { return f.list(); } catch (e) { return []; } })() : f.list));
      const m = blobs.find((o) => o.lt && Math.hypot(o.x - p.x, o.z - p.z) < 28);   // 近い出所は一つの駒に（敵の駒が味方より何倍も多く見えないように）
      if (m) { const t = m.n + n; m.x = (m.x * m.n + p.x * n) / t; m.z = (m.z * m.n + p.z * n) / t; m.n = t; } else blobs.push({ side: 1, x: p.x, z: p.z, n, lt: true });
      for (let i = 0; i < Math.min(40, n); i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 6; push(1, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r); }
    };
    for (const st of rt.def.lightSteps) {
      for (const f of Array.isArray(st.foes) ? st.foes : []) add(f);
      for (const w of [...(st.waves || []), ...(st.later || [])]) for (const f of Array.isArray(w.foes) ? w.foes : []) add(f);
    }
  }
  // 隊の駒（布陣図の駒の形。kaito 十三2）：塊ごとに一つ。向きは近い相手の塊へ
  const units = [];
  for (const b of blobs) {
    if (!Number.isFinite(b.x) || !Number.isFinite(b.z)) continue;
    let fx = 0, fz = 0, bd = Infinity;
    for (const f of blobs) if (f.side !== b.side) { const d = Math.hypot(f.x - b.x, f.z - b.z); if (d < bd && d > 1) { bd = d; fx = (f.x - b.x) / d; fz = (f.z - b.z) / d; } }
    if (bd === Infinity) { fx = 0; fz = b.side ? -1 : 1; }
    units.push({ side: b.side, x: b.x, z: b.z, n: b.n, dx: fx, dz: fz });
  }
  // 同じ側の近い塊はまとめる（矢印を一つにする）
  const merged = [];
  for (const b of blobs.sort((p, q) => q.n - p.n)) {
    if (!Number.isFinite(b.x) || !Number.isFinite(b.z)) continue;
    const m = merged.find((c) => c.side === b.side && Math.hypot(c.x - b.x, c.z - b.z) < 30 + Math.sqrt(c.n) * 1.2);
    if (m) { const n = m.n + b.n; m.x = (m.x * m.n + b.x * b.n) / n; m.z = (m.z * m.n + b.z * b.n) / n; m.n = n; } else merged.push({ ...b });
  }
  // 動きの向き：大きい塊から近い相手の塊へ（一つの側に四つまで）
  const arrows = [];
  for (const side of [0, 1]) {
    const mine = merged.filter((c) => c.side === side).slice(0, 4), foes = merged.filter((c) => c.side !== side);
    for (const c of mine) {
      let best = null, bd = Infinity;
      for (const f of foes) { const d = Math.hypot(f.x - c.x, f.z - c.z); if (d < bd) { bd = d; best = f; } }
      if (!best || bd < 6) continue;
      const dx = (best.x - c.x) / bd, dz = (best.z - c.z) / bd, r = Math.min(bd * 0.25, 6 + Math.sqrt(c.n) * 0.9);
      const L = Math.max(8, Math.min(bd * 0.45, 22 + Math.sqrt(c.n) * 2.2));
      arrows.push({ side, x: c.x + dx * r, z: c.z + dz * r, dx, dz, len: L, w: Math.min(1.6, 0.7 + Math.sqrt(c.n) / 40) });
    }
  }
  // 名前：両軍の総大将を先に、次に名のある武将（一つの側に三人まで）
  const seen = new Set(), count = [0, 0];
  const addName = (u) => {
    if (!u || !u.name || seen.has(u) || !u.alive || u.gone || u.isPlayer || u.group?.hidden) return;
    // 役の呼び名（組頭・城将・寺の指揮役など）は名前でないので出さない
    if (/(組頭|守将|城将|指揮役|使いの侍|陣代|大将|の将)$/.test(String(u.name))) return;
    const side = ally(u.team) ? 0 : 1;
    if (count[side] >= 3 || names.some((p) => p.name === u.name)) return;
    seen.add(u); count[side]++; names.push({ side, name: String(u.name).replace(/（.*?）/g, ''), x: u.pos.x, z: u.pos.z });
  };
  addName(rt.taisho?.a?.u); addName(rt.taisho?.b?.u);
  for (const u of rt.army?.units || []) if (u.name && (u.type === 'busho' || u.invuln || u.isTaisho)) addName(u);
  // 行き先のピン（任務の印と同じ所）
  let pin = null;
  const at = (v) => { try { v = typeof v === 'function' ? v() : v; v = v?.pos || v; return v && Number.isFinite(v.x) && Number.isFinite(v.z) ? { x: v.x, z: v.z } : null; } catch (e) { return null; } };
  pin = at(() => missionTarget(rt));
  // 任務の手引きは開戦の後に決まる戦が多い。その時は今立っている印、無ければ近い敵の塊へ
  for (const m of rt.markers || []) { if (pin) break; pin = at(m.pos ?? m.intelPos); }
  if (!pin && me) {
    let bd = Infinity;
    for (const c of merged) if (c.side === 1) { const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (d < bd) { bd = d; pin = { x: c.x, z: c.z }; } }
  }
  // 両軍の人数（戦の定義の総勢。無ければ点の数）
  let force = null;
  try { const f = rt.def.force?.(rt); if (f && Number.isFinite(+f.a) && Number.isFinite(+f.b)) force = team === 0 ? [+f.a, +f.b] : [+f.b, +f.a]; } catch (e) { force = null; }
  // def.introFujin（11/9 kaito「布陣図イメージこれ」）：戦が布陣図の隊を一つずつ決める。[{ team, name, x, z, men }]
  //   本物の兵・軽い大軍の塊の代わりに、表の隊を駒と名で置く（名は全部。重なる名は draw が一段ずつずらす）。点は人数に合わせて駒のまわりに散らす
  const FJ = typeof rt.def.introFujin === 'function' ? rt.def.introFujin(rt) : rt.def.introFujin;
  if (Array.isArray(FJ) && FJ.length) {
    dots[0].length = 0; dots[1].length = 0; units.length = 0; names.length = 0; arrows.length = 0;
    for (const f of FJ) {
      const side = ally(f.team) ? 0 : 1, n = Math.max(30, (f.men || 1000) / 40);
      let fx = 0, fz = 0, bd = Infinity;
      for (const o of FJ) if (ally(o.team) !== ally(f.team)) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd && d > 1) { bd = d; fx = (o.x - f.x) / d; fz = (o.z - f.z) / d; } }
      if (bd === Infinity) { fx = 0; fz = side ? 1 : -1; }
      // def.introFujinPer（11/15 K326 設楽原）：その人数ごとに駒を一つ。三万八千と一万五千の差が駒の数で見える
      const per = +rt.def.introFujinPer || 0, m = per ? Math.max(1, Math.round((f.men || per) / per)) : 1;
      units.push({ side, x: f.x, z: f.z, n: m > 1 ? per / 40 : n, dx: fx, dz: fz, m });
      const k = Math.min(120, Math.round(n / 3)), rr = 4 + Math.sqrt(n) * 0.9;
      for (let i = 0; i < k; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * rr; push(side, f.x + Math.cos(a) * r, f.z + Math.sin(a) * r * 0.6); }
      if (f.name) names.push({ side, name: f.name, x: f.x, z: f.z, fj: true });
    }
    // 12/07 kaito「俺が渡したやつ（三方ヶ原・姉川の図）に似せて」：布陣の表の戦にも、両軍の大きな塊から相手へ太い矢印を一つずつ
    const cl = [];
    for (const f of FJ) {
      const side = ally(f.team) ? 0 : 1, n = Math.max(30, (f.men || 1000) / 40);
      const m = cl.find((c) => c.side === side && Math.hypot(c.x - f.x, c.z - f.z) < 45);
      if (m) { const t = m.n + n; m.x = (m.x * m.n + f.x * n) / t; m.z = (m.z * m.n + f.z * n) / t; m.n = t; } else cl.push({ side, x: f.x, z: f.z, n });
    }
    for (const side of [0, 1]) {
      const c = cl.filter((o) => o.side === side).sort((a, b) => b.n - a.n)[0]; if (!c) continue;
      let best = null, bd = Infinity;
      for (const f of cl) if (f.side !== side) { const d = Math.hypot(f.x - c.x, f.z - c.z); if (d < bd) { bd = d; best = f; } }
      if (!best || bd < 12) continue;
      const dx = (best.x - c.x) / bd, dz = (best.z - c.z) / bd;
      arrows.push({ side, x: c.x + dx * bd * 0.18, z: c.z + dz * bd * 0.18, dx, dz, len: Math.max(10, bd * 0.42), w: 1.2 });
    }
  }
  // 11/19 kaito「本能寺みたけどまだ入ってない」：布陣の表（fujin_layout.js の FUJIN）で戦場に立てた備も、布陣図に名の無い駒と点で出す（戦場の兵の厚みと図を合わせる）
  const FT = FUJIN[rt.def && (rt.def.key || rt.def.id)];
  if (!opt.paper && Array.isArray(FJ) && FJ.length && FT && Array.isArray(FT.rows)) {
    const OM = rt.def && rt.def.fujinOmit;   // 12/30 クラウドせ K1984-2：戦場に始めから置かない行（fujin_place.js fujinFor と同じ）は図にも出さない
    for (const r of FT.rows) {
      if (OM && OM.test(r.key || '')) continue;
      const side = ally(r.side) ? 0 : 1, K = r.blocks && r.blocks.length ? r.blocks.length : 1, c = Math.cos(r.facing || 0), s2 = Math.sin(r.facing || 0);
      for (let k = 0; k < K; k++) {
        const off = K > 1 ? ((k + 0.5) / K - 0.5) * (r.w || 20) * 0.92 : 0, x = r.x + c * off, z = r.z - s2 * off;
        units.push({ side, x, z, n: 30, dx: Math.sin(r.facing || 0), dz: Math.cos(r.facing || 0), m: 1 });
        for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 7; push(side, x + Math.cos(a) * rr, z + Math.sin(a) * rr * 0.6); }
      }
    }
  }
  // 12/16 kaito（if02 信玄上洛の布陣図「スカスカ　他の戦もこうなってるんちゃう」：二万と三万の軍なのに、備が小さな駒一つずつで間がだだっ広い）：
  //   駒の数を総勢に比例させる（全戦共通）。一つの駒＝per 人（総勢÷90、五百人より少なくしない）。備ごとの駒の数は、その側の総勢を備の人数（n）の割合で分けた数。
  //   駒は drawKoma が前へ四つずつ・後ろの列へ並べる（備の幅と奥行き）。戦が def.introFujinPer で決めている戦（設楽原など）は元のまま。?k1216fz=0 で前
  if (K1216FZ && force && !(+rt.def.introFujinPer) && units.length) {
    const per = Math.max(500, (force[0] + force[1]) / 90);
    for (const side of [0, 1]) {
      const us = units.filter((u) => u.side === side), N = us.reduce((t, u) => t + Math.max(1, u.n || 1) * (u.m || 1), 0);
      if (!us.length || !(force[side] > 0)) continue;
      for (const u of us) u.m = Math.max(u.m || 1, Math.min(12, Math.round(force[side] * Math.max(1, u.n || 1) * (u.m || 1) / N / per)));
    }
  }
  // K327（12/25 ?try=1・?k327g=0 で前）：桶狭間（半径180）・小谷（230）は遠くの軍が地形の外に立ち、図がそこまで引いて地形が豆粒になった。
  //   外に出る戦だけ、駒・点・名を戦場の端へ寄せてから枠を取る（地形が他の戦と同じに出る。向きはそのまま）
  const lim = (W?.half || 200) * 0.94;
  if (K327_G && (units.some((u) => Math.max(Math.abs(u.x), Math.abs(u.z)) > lim * 1.1) || dots.some((d) => d.some((v) => Math.abs(v) > lim * 1.1)))) {
    const cl = (v) => Math.max(-lim, Math.min(lim, v));
    for (const u of units) { u.x = cl(u.x); u.z = cl(u.z); }
    for (const d of dots) for (let i = 0; i < d.length; i++) d[i] = cl(d[i]);
    for (const n of names) { n.x = cl(n.x); n.z = cl(n.z); }
    for (const w of arrows) { w.x = cl(w.x); w.z = cl(w.z); }
    if (pin) pin = { x: cl(pin.x), z: cl(pin.z) };
  }
  const castles = T7SZ || opt.castles ? castlesOf(rt, ally, units, arrows) : [];
  return { castles, me: me ? { x: me.pos.x, z: me.pos.z } : { x: 0, z: 0 }, dots, units, arrows, names, pin, force, half: W?.half || 200 };
}

// 布陣図の駒：正方形の左上と右上を切り欠いた形（kaito 十三2）。切り欠いた側を前（相手の方）へ向ける。g は原点が駒の真ん中
// K1718：城ごとに { side, polys: [[x, z]…], x, z（本丸か城の印の所） }。その側の駒が城の内に一つも無ければ、曲輪へ守り手の駒を足す（四つまで）
const ptX = (a) => a.x ?? a[0], ptZ = (a) => a.z ?? a[1];
const inPolyT7 = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const az = p[i][1], bz = p[j][1]; if ((az > z) !== (bz > z) && x < (p[j][0] - p[i][0]) * (z - az) / (bz - az) + p[i][0]) c = !c; } return c; };
const midT7 = (p) => { let x = 0, z = 0; for (const a of p) { x += a[0]; z += a[1]; } return [x / p.length, z / p.length]; };
function castlesOf(rt, ally, units, arrows) {
  const W = rt.world, half = (W?.half || 200) * 1.05, out = [], sites = sitesOf(rt).filter((s) => s.k !== 'temple' && Math.max(Math.abs(s.x), Math.abs(s.z)) < half);
  for (const c of rt._k1228cas || []) {
    const polys = (c.all || []).map((p) => p.map((a) => [ptX(a), ptZ(a)])).filter((p) => p.every((a) => Math.max(Math.abs(a[0]), Math.abs(a[1])) < half));
    if (!polys.length) continue;
    const st = sites.find((s) => polys.some((p) => inPolyT7(p, s.x, s.z)));
    let hon = null, hh = -Infinity; for (const p of polys) { const m = midT7(p), h = W.heightAt(m[0], m[1]) || 0; if (h > hh) { hh = h; hon = m; } }
    // 印が主郭より 20m 以上低い曲輪に付いた城（信貴山：北の尾根の下の曲輪）は、一番高い曲輪を城の真ん中に
    //   （本人から見て今の印より近い時だけ：木ノ芽・越前は奥の別の城や山へずれるので今のまま）
    const me = rt.player?.u?.pos, low = st && me && (W.heightAt(st.x, st.z) || 0) < hh - 20 && Math.hypot(hon[0] - me.x, hon[1] - me.z) < Math.hypot(st.x - me.x, st.z - me.z);
    out.push({ side: ally(c.team) ? 0 : 1, polys, x: st && !low ? st.x : hon[0], z: st && !low ? st.z : hon[1], st, low });
  }
  // 設計図を通らない城・砦は、右上の地図と同じ城の印だけ。側は近い駒に合わせる（駒が近くに無ければ相手の城）
  for (const s of sites) {
    if (out.some((c) => c.st === s || Math.hypot(c.x - s.x, c.z - s.z) < 60 || c.polys.some((p) => inPolyT7(p, s.x, s.z)))) continue;
    let side = 1, bd = 45; for (const u of units) { const d = Math.hypot(u.x - s.x, u.z - s.z); if (d < bd) { bd = d; side = u.side; } }
    if (s.team !== undefined) side = ally(s.team) ? 0 : 1;   // 表が持ち主を書いた城（備中高松城＝毛利方の清水宗治。水攻めの羽柴の駒がすぐ外を囲む）
    out.push({ side, polys: [], x: s.x, z: s.z });
  }
  // 設計図も印も無い城（戦ごとに塀を立てた城：長篠城・諏訪原・三木・雑賀・岩石）：つながった塀の群れの外囲いを城の形にする
  if (!out.length) for (const p of wallHulls(rt.army?.structs || [], half)) {
    const m = midT7(p), inn = units.filter((u) => inPolyT7(p, u.x, u.z)), mine = inn.filter((u) => u.side === 0).length;
    out.push({ side: mine > inn.length - mine ? 0 : 1, polys: [p], x: m[0], z: m[1] });
  }
  for (const c of out) {
    const home = (u) => c.polys.some((p) => inPolyT7(p, u.x, u.z)) || Math.hypot(u.x - c.x, u.z - c.z) < 25;
    const inn = units.filter(home);
    if (c.polys.length && inn.length > 1 && !inn.some((u) => u.side === c.side)) c.side = 1 - c.side;   // 側の書いていない味方の城
    if (inn.some((u) => u.side === c.side)) continue;
    const foe = units.filter((u) => u.side !== c.side).sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z))[0];
    // 守り手：相手に近い曲輪から、駒が重ならない間（30m）を空けて
    const at = c.polys.map(midT7).filter((m) => Math.hypot(m[0] - c.x, m[1] - c.z) > 12).sort((p, q) => foe ? Math.hypot(p[0] - foe.x, p[1] - foe.z) - Math.hypot(q[0] - foe.x, q[1] - foe.z) : 0);
    const put = []; for (const m of at) if (put.length < 4 && !put.some((o) => Math.hypot(o[0] - m[0], o[1] - m[1]) < 30)) put.push(m);
    if (!put.length) put.push([c.x, c.z]);
    for (const [x, z] of put) { const d = foe ? Math.hypot(foe.x - x, foe.z - z) || 1 : 1; units.push({ side: c.side, x, z, n: 24, m: 1, dx: foe ? (foe.x - x) / d : 0, dz: foe ? (foe.z - z) / d : 1, mori: true }); }
    // 相手がどこにもいなかった図は動きの矢印も無い：寄せ手から城へ一本
    if (foe && !arrows.some((a) => a.side !== c.side)) {
      const g = units.filter((u) => u.side !== c.side).sort((p, q) => q.n - p.n)[0], dx = put[0][0] - g.x, dz = put[0][1] - g.z, L = Math.hypot(dx, dz);
      if (L > 12) arrows.push({ side: g.side, x: g.x + dx * 0.25, z: g.z + dz * 0.25, dx: dx / L, dz: dz / L, len: L * 0.4, w: 1.2 });
    }
  }
  return out;
}
// 端どうしが 14m 以内の塀・柵を一つの群れに。六区より少ない・狭い（600 平方 m 未満）・細長い一列の群れは城と見ない。大きい順に三つまで
function wallHulls(structs, half) {
  const S = structs.filter((s) => s.seg && s.seg.every((v) => Math.abs(v) < half)), P = S.map((_, i) => i), root = (i) => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; };
  const near = (a, b) => { for (let i = 0; i < 4; i += 2) for (let j = 0; j < 4; j += 2) if (Math.hypot(a[i] - b[j], a[i + 1] - b[j + 1]) < 14) return true; return false; };
  for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) if (root(i) !== root(j) && near(S[i].seg, S[j].seg)) P[root(i)] = root(j);
  const G = new Map(); S.forEach((s, i) => { const r = root(i); if (!G.has(r)) G.set(r, []); G.get(r).push([s.seg[0], s.seg[1]], [s.seg[2], s.seg[3]]); });
  const out = [];
  for (const pts of G.values()) {
    if (pts.length < 12) continue;
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half2 = (L) => { const h = []; for (const p of L) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const h = [...half2(pts), ...half2([...pts].reverse())]; let A = 0; h.forEach((p, i) => { const q = h[(i + 1) % h.length]; A += p[0] * q[1] - q[0] * p[1]; });
    let U = 0; h.forEach((p, i) => { const q = h[(i + 1) % h.length]; U += Math.hypot(q[0] - p[0], q[1] - p[1]); });
    if (Math.abs(A) / 2 >= 600 && Math.abs(A) / 2 > 0.03 * U * U) out.push([Math.abs(A) / 2, h]);
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, 3).map((o) => o[1]);
}
// 曲輪の形を一度だけ焼く：土塁の帯（太い茶）→ 平場（明るい紙）→ 縁は持ち主の色
function drawKuruwa(g, castles, toS, COL) {
  const q = [0, 0]; g.save(); g.lineJoin = 'round';
  const path = (p) => { g.beginPath(); p.forEach((a, i) => { toS(a[0], a[1], q); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); };
  for (const c of castles) {
    g.strokeStyle = 'rgba(96,74,44,.55)'; g.lineWidth = 9; for (const p of c.polys) { path(p); g.stroke(); }
    for (const p of c.polys) {   // 惣構のような大きな曲輪は地形が透けるように薄く
      let x0 = Infinity, x1 = -Infinity; for (const a of p) { toS(a[0], a[1], q); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }
      g.fillStyle = x1 - x0 > 120 ? 'rgba(244,232,200,.5)' : '#f4e8c8'; path(p); g.fill();
    }
    g.strokeStyle = COL[c.side]; g.lineWidth = 2; for (const p of c.polys) { path(p); g.stroke(); }
  }
  g.restore();
}
export function komaPath(g, r) {
  // 11/13 K231：斜めの面取りは将棋の駒（五角形）に見えた。角は四角く切り抜く（凸の形）
  const c = r * 0.5;
  g.beginPath(); g.moveTo(-r + c, -r); g.lineTo(r - c, -r); g.lineTo(r - c, -r + c); g.lineTo(r, -r + c); g.lineTo(r, r); g.lineTo(-r, r); g.lineTo(-r, -r + c); g.lineTo(-r + c, -r + c); g.closePath();
}
// 駒ごとに兵の塊：人数（u.n）に応じた数の小さな兵の点を、駒の後ろ（前へ向く向きの反対側）を厚めに散らす。家の色＋墨の縁
// 11/28 K488（関ヶ原・十五万七千で駒十ほど・点が一隊十数粒で空っぽに見えた）：perN＝総勢を駒の数で割った一隊の人数（/40）。
//   本物の兵が少ない戦でも、表の総勢に合わせて塊を厚くする（字は足さない）
export function drawCrowd(g, units, toS, COL, size, perN = 0) {
  const q = [0, 0], q2 = [0, 0];
  let s = 12345; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const u of units || []) {
    toS(u.x, u.z, q); toS(u.x + u.dx * 10, u.z + u.dz * 10, q2);
    const n = Math.max(u.n || 0, perN);
    const ang = Math.atan2(q2[0] - q[0], -(q2[1] - q[1])), r = size * Math.max(1, Math.min(1.9, 0.7 + Math.sqrt(n) / 14));
    const m = u.m > 1 ? Math.min(12, u.m) : 1, cnt = Math.round(Math.min(90, Math.max(24, Math.sqrt(n) * 3.6)) * (m > 1 ? Math.min(3, m * 0.5) : 1));
    const rad = r * (1.9 + Math.min(1.6, m * 0.25)), d = Math.max(2, size * 0.26);
    g.save(); g.translate(q[0], q[1]); g.rotate(ang);
    for (let i = 0; i < cnt; i++) {
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * rad, x = Math.cos(a) * rr * 1.25, y = Math.sin(a) * rr * 0.8 + rad * 0.45;
      g.globalAlpha = 0.95; g.fillStyle = '#14120f'; g.fillRect(x - d * 0.75, y - d * 0.75, d * 1.5, d * 1.5);
      g.fillStyle = COL[u.side]; g.fillRect(x - d * 0.5, y - d * 0.5, d, d);
    }
    g.restore();
  }
  g.globalAlpha = 1;
}
// 隊の駒を並べる。toS は地図の点へ写す関数。敵の駒は縁を太く、中に一本の横線（色だけに頼らない）
export function drawKoma(g, units, toS, COL, size) {
  const q = [0, 0], q2 = [0, 0];
  for (const u of units || []) {
    toS(u.x, u.z, q); toS(u.x + u.dx * 10, u.z + u.dz * 10, q2);
    const ang = Math.atan2(q2[0] - q[0], -(q2[1] - q[1]));
    const r = size * Math.max(1, Math.min(1.9, 0.7 + Math.sqrt(u.n) / 14));
    g.save(); g.translate(q[0], q[1]); g.rotate(ang);
    // u.m：一つの隊を駒いくつで示すか。前（相手の方）へ横に四つまで並べ、残りは後ろの列へ
    const m = u.m > 1 ? Math.min(12, u.m) : 1, cols = Math.min(4, m), gap = r * 2.25;
    for (let i = 0; i < m; i++) {
      const row = Math.floor(i / cols), inRow = Math.min(cols, m - row * cols), c = i - row * cols;
      g.save(); g.translate((c - (inRow - 1) / 2) * gap, row * gap);
      komaPath(g, r);
      g.fillStyle = COL[u.side]; g.fill();
      g.lineJoin = 'round'; g.lineWidth = u.side ? 2.6 : 1.8; g.strokeStyle = '#14120f'; g.stroke();
      if (u.side) { g.beginPath(); g.moveTo(-r * 0.55, r * 0.15); g.lineTo(r * 0.55, r * 0.15); g.lineWidth = 2; g.stroke(); }
      g.restore();
    }
    g.restore();
  }
}

const K327_G = typeof location !== 'undefined' && /[?&]try=1(&|$)/.test(location.search) && !/[?&]k327g=0(&|$)/.test(location.search);
// 地図の下地（墨色の陰影の地形・水・道・塀）を焼く。v は画面の大きさと地図の向き・縮尺（開戦の地図と戦の振り返りで同じ絵にする）
export function bakeGround(bg, rt, v) {
  const W = rt.world, { Wd, Ht, dpr, sc, ox, oy, mx, mz, fx, fz, rx, rz } = v;
  const q = [0, 0], q2 = [0, 0];
  const toS = (x, z, out) => { const dx = x - mx, dz = z - mz; out[0] = ox + (dx * rx + dz * rz) * sc; out[1] = oy - (dx * fx + dz * fz) * sc; return out; };
    const NX = Math.min(240, Math.round(Wd / 3)), NY = Math.max(2, Math.round(NX * Ht / Wd));
  const img = bg.createImageData(NX, NY), H = new Float32Array(NX * NY), half = W.half || 200;
  const wx = (i, j) => mx + rx * ((i + 0.5) * Wd / NX - ox) / sc + fx * (oy - (j + 0.5) * Ht / NY) / sc;
  const wz = (i, j) => mz + rz * ((i + 0.5) * Wd / NX - ox) / sc + fz * (oy - (j + 0.5) * Ht / NY) / sc;
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = Math.max(-half, Math.min(half, wx(i, j))), z = Math.max(-half, Math.min(half, wz(i, j)));
    // 12/15 kaito（山崎の布陣図「多くの備が地形の絵の外の何も無い所に置かれている」）：もしもの図（v.fit）は戦場の外も地の形（def.height があればそれ）で描く
    const X0 = wx(i, j), Z0 = wz(i, j), outF = v.fit && (Math.abs(X0) > half || Math.abs(Z0) > half) && typeof W.def?.height === 'function';
    const dOut = v.fit ? Math.max(Math.abs(X0) - half, Math.abs(Z0) - half, 0) : 0, fade = Math.min(1, dOut / 70);
    const h = (outF ? W.def.height(X0, Z0) : dOut > 0 ? W.heightAt(x, z) * (1 - fade) + (W.heightAt(0, 0) || 0) * fade : W.heightAt(x, z)) || 0; H[j * NX + i] = h;   // 外は端の高さから野の高さへならす（筋を伸ばさない）↓
    if (h < lo) lo = h; if (h > hi) hi = h;
  }
  const cell = Wd / NX / sc, span = Math.max(4, hi - lo);
  const ww = W.waterW, seg = ww ? Math.round(Math.sqrt(ww.length)) - 1 : 0, step = W.step || half * 2 / Math.max(1, seg);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, h = H[k];
    const hx = (H[j * NX + Math.min(NX - 1, i + 1)] - H[j * NX + Math.max(0, i - 1)]) / (2 * cell);
    const hy = (H[Math.min(NY - 1, j + 1) * NX + i] - H[Math.max(0, j - 1) * NX + i]) / (2 * cell);
    const shade = Math.max(0, Math.min(1, 0.62 + (-hx * 0.55 - hy * 0.55) * 1.4));
    const e = (h - lo) / span;
    // 12/07 kaito「普通の布陣図みたいに綺麗に」：開戦前の図は紙の地図（明るい地・山は薄い緑茶・川は水色）
    let r = 30 + e * 26 + shade * 30, gg = 32 + e * 22 + shade * 28, b = 30 + e * 14 + shade * 22;
    if (v.paper) { const hl = Math.min(1, e * 1.6); r = 238 - hl * 52 - (1 - shade) * 46; gg = 230 - hl * 30 - (1 - shade) * 40; b = 206 - hl * 62 - (1 - shade) * 40; }
    const x = wx(i, j), z = wz(i, j);
    if ((Math.abs(x) > half || Math.abs(z) > half) && !v.fit) { if (v.paper) { r = 222; gg = 212; b = 186; } else { r *= 0.45; gg *= 0.45; b *= 0.5; } }
    else {
      let wet = 0;
      if (seg) {
        const ci = Math.max(0, Math.min(seg, Math.round((x + half) / step))), cj = Math.max(0, Math.min(seg, Math.round((z + half) / step)));
        wet = ww[cj * (seg + 1) + ci] || 0;
      }
      // 手取川など線で定めた川は水の格子に入らない。浅瀬も実際の水域から拾う。
      if (W.def?.streams?.length && W.inWaterAt(x, z)) wet = Math.max(wet, 0.8);
      if (wet > 0.3) { const t = Math.min(1, (wet - 0.3) * 2), w3 = v.paper ? [150, 190, 214] : [24, 46, 70]; r += (w3[0] - r) * t; gg += (w3[1] - gg) * t; b += (w3[2] - b) * t; }
    }
    // 12/15：もしもの図（v.fit）の戦場の外は、端の地の筋を伸ばさず紙の色へ溶かす
    if (v.fit) { const dO = Math.max(Math.abs(x) - half, Math.abs(z) - half, 0); if (dO > 0) { const t = Math.min(1, dO / 50), pc = v.paper ? [226, 218, 194] : [40, 42, 38]; r += (pc[0] - r) * t; gg += (pc[1] - gg) * t; b += (pc[2] - b) * t; } }
    // 周りを暗く（目を真ん中の陣へ）
    const vx = (i / NX - 0.5) * 2, vy = (j / NY - 0.5) * 2, vg = 1 - Math.min(v.paper ? 0.12 : 0.55, (vx * vx + vy * vy) * (v.paper ? 0.06 : 0.28));
    img.data[k * 4] = r * vg; img.data[k * 4 + 1] = gg * vg; img.data[k * 4 + 2] = b * vg; img.data[k * 4 + 3] = 255;
  }
  const small = document.createElement('canvas'); small.width = NX; small.height = NY;
  small.getContext('2d').putImageData(img, 0, 0);
  bg.setTransform(1, 0, 0, 1, 0, 0);
  bg.imageSmoothingEnabled = true; bg.drawImage(small, 0, 0, bg.canvas.width, bg.canvas.height);
  bg.setTransform(dpr, 0, 0, dpr, 0, 0);
  // 道と塀
  bg.lineCap = bg.lineJoin = 'round';
  bg.strokeStyle = v.paper ? 'rgba(120,96,60,.45)' : 'rgba(196,170,120,.32)'; bg.lineWidth = Math.max(1.2, (v.paper ? 1.6 : 3) * sc);
  for (const path of W.def?.paths || []) {
    const pts = Array.isArray(path) ? path : path?.pts; if (!pts?.length) continue;
    bg.beginPath(); pts.forEach(([x, z], i) => { toS(x, z, q); i ? bg.lineTo(q[0], q[1]) : bg.moveTo(q[0], q[1]); }); bg.stroke();
  }
  // 戦が足す布陣図の道と川（def.introMapLines：[{ kind: 'road'|'river', pts: [[x, z], …] }]。11/9 天王寺岡山の紀州街道・谷町口の道・平野川）
  for (const ln of rt.def.introMapLines || []) {
    if (!ln?.pts?.length) continue;
    bg.strokeStyle = ln.kind === 'river' ? 'rgba(96,150,196,.75)' : v.paper ? 'rgba(120,96,60,.55)' : 'rgba(214,190,140,.55)'; bg.lineWidth = ln.kind === 'river' ? Math.max(2, 3.2 * sc) : Math.max(1.5, 2.2 * sc);
    bg.beginPath(); ln.pts.forEach(([x, z], i) => { toS(x, z, q); i ? bg.lineTo(q[0], q[1]) : bg.moveTo(q[0], q[1]); }); bg.stroke();
  }
  bg.strokeStyle = v.paper ? 'rgba(70,60,48,.6)' : 'rgba(214,208,192,.55)'; bg.lineWidth = Math.max(1, 1.6 * sc);
  for (const s of rt.army?.structs || []) {
    if (!s.seg) continue;
    toS(s.seg[0], s.seg[1], q); toS(s.seg[2], s.seg[3], q2);
    bg.beginPath(); bg.moveTo(q[0], q[1]); bg.lineTo(q2[0], q2[1]); bg.stroke();
  }
  // 戦ごとに指定された地名を、地形と同じ座標で一度だけ焼く。
  // 11/30 K583（比叡山）：開戦前の地図は兵の駒を地形の後に焼くので、地名が駒の下に隠れた（西塔・横川・坂本）。その時は v.noPlaces で後回しにし、駒の後で bakePlaces を呼ぶ
  if (!v.noPlaces) bakePlaces(bg, rt, toS, [], v.paper);
}
export function bakePlaces(bg, rt, toS, avoid = [], paper = false) {
  const q = [0, 0];
  bg.save(); bg.font = `${paper ? '500 13px' : '600 15px'} ${MINCHO}`; bg.textAlign = 'center';
  bg.lineWidth = 4; bg.strokeStyle = paper ? 'rgba(246,240,224,.9)' : '#151715'; bg.fillStyle = paper ? '#5a4a36' : '#ede3cd';
  for (const place of rt.def.introMapPlaces || []) {
    toS(place.x, place.z, q);
    // 自分の矢じり・行き先の旗の上に来る地名は、その下へずらす（K583 比叡山の坂本が自分の印に隠れた）
    if (avoid.some((a) => Math.abs(a[0] - q[0]) < 34 && q[1] - a[1] > -26 && q[1] - a[1] < 22)) q[1] += 30;
    const pn = tr(place.name); bg.strokeText(pn, q[0], q[1]); bg.fillText(pn, q[0], q[1]);
  }
  bg.restore();
}

// 両軍の色（藍と朱。色の助けでは青と橙）
// 戦ごとの色（docs/fujin_all_1109.md の 4「豊臣・西軍＝青、徳川・東軍＝赤」）：徳川編（kNN_）は本人が徳川方なので、味方を朱・敵を藍に入れ替える。
//   def.mapSwap で戦ごとに上書きできる（true＝入れ替える）。11/9 徳川C
export function sideColors(rt) {
  const c = mapColors(), id = String(rt?.def?.key || rt?.def?.id || '');
  const swap = rt?.def?.mapSwap ?? /^k\d\d_/.test(id);
  return swap ? { COL: [c.COL[1], c.COL[0]], DOT: [c.DOT[1], c.DOT[0]] } : c;
}
export function mapColors() {
  const ca = S.colorAssist;
  return { COL: [ca ? '#2f8fd0' : '#3c62c0', ca ? '#e07a10' : '#cf4a30'], DOT: [ca ? '#7cc0ef' : '#7f9cf0', ca ? '#ffb15c' : '#ff8466'] };
}

// 地図は斜めにしない：味方の塊から敵の塊への線を画面の上向きにそろえ、四方位のどれかへ寄せる（味方が下・敵が上。kaito 11/3 BG 2）。塊が近い・片方だけなら北を上
export function tidyAxis(L) {
  const cen = (d) => { let sx = 0, sz = 0; for (let i = 0; i < d.length; i += 2) { sx += d[i]; sz += d[i + 1]; } return d.length ? [sx / (d.length / 2), sz / (d.length / 2)] : null; };
  const ca = cen(L.dots[0]), ce = cen(L.dots[1]);
  let ex = 0, ez = -1;
  if (ca && ce && Math.hypot(ce[0] - ca[0], ce[1] - ca[1]) > 40) { ex = ce[0] - ca[0]; ez = ce[1] - ca[1]; }
  const ang = Math.round(Math.atan2(ez, ex) / (Math.PI / 2)) * (Math.PI / 2);
  return [Math.round(Math.cos(ang)), Math.round(Math.sin(ang))];
}

// 11/14 iMac二十八 K105（kaito 11/4 BL1「準備中の黒い箱の小布陣図は要らない」）：戦の支度の画面の小さな布陣図（loadingMap）は全戦で消した。
//   11/4 から呼ぶ所は無かったが、作りごと外し、支度の画面へ戻らないようにする。布陣図は開戦前の introMap だけ。

export function introMap(rt, camera, done) {
  if (rt.def.town || rt.def.dojo || rt.def.duel || rt.def.mapCastle && !rt.def.sides || rt.startAutomatic && !rt.def.introDeploymentAlways) return null;
  // 撮る道具（裏の Chrome）は今までどおり見渡し無しで始める。見る時だけ window.__introMap = true
  if (/HeadlessChrome/.test(navigator.userAgent) && !window.__introMap && !rt.def.introDeploymentAlways) return null;
  let L;
  try { L = introLayout(rt, { paper: true }); } catch (e) { console.warn('陣立ての地図を作れない', e); return null; }
  if (!L.dots[0].length && !L.dots[1].length) return null;
  const W = rt.world, p = rt.player;
  p.introT = 0; p.camShot = null; p.cine = null; p.shotZoom = 0;
  p.updateCamera(1, camera);
  const endPos = camera.position.clone(), endRot = camera.quaternion.clone(), far = camera.far;
  const fog = rt.scene.fog, fogFar = fog?.far;
  // 画面の上＝今のカメラの向き。降りた先と地図の向きを合わせる
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  let fx = dir.x, fz = dir.z; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  if (fl < 1e-3) { fx = 0; fz = -1; }
  const cfx = fx, cfz = fz;   // 降りる 3D の向きは今のカメラのまま
  // 地図は斜めにしない：味方の塊から敵の塊への線を画面の上向きにそろえる（味方が下・敵が上。傾いて分かりにくい、kaito 11/3 BG 2）。塊が近い・片方だけなら北を上
  { const ax = tidyAxis(L); fx = ax[0]; fz = ax[1]; }
  const rx = -fz, rz = fx;
  // 降りる前の 3D の視点：自分の真上から見下ろす
  const topPos = new THREE.Vector3(L.me.x - cfx * 4, W.heightAt(L.me.x, L.me.z) + 95, L.me.z - cfz * 4);
  const topRot = new THREE.Quaternion();
  { const m = new THREE.Matrix4().lookAt(topPos, new THREE.Vector3(L.me.x, W.heightAt(L.me.x, L.me.z), L.me.z), new THREE.Vector3(cfx, 0, cfz)); topRot.setFromRotationMatrix(m); }
  const { COL: COL0, DOT } = sideColors(rt);
  const PAPER = true;
  // 12/15 kaito（もしもの山崎の布陣図「名札どうしが重なって読めない」「上の人数の帯にかぶる」「大きな札が備に重なる」「備が地形の外」）：
  //   もしもの十五戦（if01〜if15）は、地形を全部の備の外まで描き、名札は左右の列に並べて駒へ引き線、両軍の名は上の人数の帯に入れる。?k1215fit=0 で前
  const FIT = /^if\d\d_/.test(String(rt.def.key || rt.def.id || '')) && !/[?&]k1215fit=0\b/.test(location.search);
  // テスターA の A19（12/25）：姉川・金ヶ崎の開戦の図は名の札が駒の上に詰まって読みにくい。もしも編の左右の列の形を使う（軍の大きな名は残す。?try=1・?k1444a19=0 で前）
  const COLS = FIT || (/^(anegawa|kanegasaki)$/.test(String(rt.def.key || rt.def.id || '')) && !(globalThis.__k71off ? globalThis.__k71off('k1444a19') : true));
  // 12/07 kaito の手本（三方ヶ原・姉川の図）：駒は濃い赤と青。色を助ける設定の時は今の色のまま
  const COL = S.colorAssist ? COL0 : COL0.map((c) => c === '#3c62c0' ? '#1d44c8' : c === '#cf4a30' ? '#d3262b' : c);   // 12/07 kaito：紙の布陣図（点の雲を出さず、駒と名だけ）

  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:45;pointer-events:none;background:var(--iro-washi,#e6dcc2)';
  document.body.appendChild(cv);
  if (K1494) document.body.classList.add('k94map');   // 地図の間は動きの手本（#v18-coach）を隠す（地図の下で出て、一度消えて、また出ていた）
  const g = cv.getContext('2d');
  const bake = document.createElement('canvas'), bg = bake.getContext('2d');
  let Wd = 0, Ht = 0, dpr = 1, sc = 1, ox = 0, oy = 0, mx = 0, mz = 0;
  // 地図の座標：自分たちの塊の広がりに合わせて、画面に収める
  const toS = (x, z, out) => { const dx = x - mx, dz = z - mz; out[0] = ox + (dx * rx + dz * rz) * sc; out[1] = oy - (dx * fx + dz * fz) * sc; return out; };
  const q = [0, 0], q2 = [0, 0];
  function frame() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    Wd = window.innerWidth; Ht = window.innerHeight;
    cv.width = Math.round(Wd * dpr); cv.height = Math.round(Ht * dpr);
    // 回した座標で範囲を取る（両軍の点・自分・ピン）
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    const take = (x, z) => { const u = x * rx + z * rz, v = x * fx + z * fz; if (u < a0) a0 = u; if (u > a1) a1 = u; if (v < b0) b0 = v; if (v > b1) b1 = v; };
    for (const d of L.dots) for (let i = 0; i < d.length; i += 2) take(d[i], d[i + 1]);
    take(L.me.x, L.me.z); if (L.pin) take(L.pin.x, L.pin.z);
    for (const u of L.units) take(u.x, u.z);   // 12/16 UI 照らし：駒（備）の置き場も範囲に入れる。点だけで測ると端の駒が人数の帯や画面の下へはみ出した
    for (const place of rt.def.introMapPlaces || []) take(place.x, place.z);
    for (const c of L.castles) { take(c.x, c.z); for (const p of c.polys) for (const a of p) take(a[0], a[1]); }   // K1718：的の城を必ず枠に入れる
    for (const a of L.arrows) take(a.x + a.dx * a.len, a.z + a.dz * a.len);
    let su = Math.max(70, a1 - a0), sv = Math.max(70, b1 - b0);
    // 11/19 K374（844×390 の天王寺岡山）：布陣の表の名は駒の下にも置くので、下の余白が 24 だと一番下の名（徳川頼宣）が画面の下で切れた
    // 12/16 UI 照らし（844×390 の桶狭間）：一番上の駒が人数の帯に重なり、一番下の「今川の軍」の名が画面の下で切れていた。駒の大きさと軍の名の札の分を上下に足す
    const top = 92, side = COLS ? Math.min(170, Wd * 0.17) : 28, bottom = 52;   // 駒の半径（最大で約23px）と、見ている間の5%の寄りの分
    sc = Math.min((Wd - side * 2) / (su * 1.12), (Ht - top - bottom) / (sv * 1.12));
    sc = Math.min(sc, 12);
    const cu = (a0 + a1) / 2, cvv = (b0 + b1) / 2;
    mx = cu * rx + cvv * fx; mz = cu * rz + cvv * fz;
    ox = Wd / 2; oy = top + (Ht - top - bottom) / 2;
    // 12/25 K327（小谷の軍議の図で織田の一団が下の端で切れる）：枠は駒の真ん中だけで測っていた。駒は一隊で十二個まで後ろへ三列に並ぶので、
    //   並べた駒の四隅が画面（上の人数の帯の下〜下の端）からはみ出す時だけ、縮めて・ずらして収める。はみ出さない図は今のまま。?k327fit=0 で前
    { const X0 = 6, X1 = Wd - 6, Y0 = 58, Y1 = Ht - 6; let ov0 = null, ov = 0;
      for (let it = 0; it < 5; it++) {
        const size = Math.max(8, Math.min(12, 2.6 * sc)); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const u of L.units) {
          toS(u.x, u.z, q); toS(u.x + u.dx * 10, u.z + u.dz * 10, q2);
          const ang = Math.atan2(q2[0] - q[0], -(q2[1] - q[1])), ca = Math.cos(ang), sa = Math.sin(ang);
          const r = size * Math.max(1, Math.min(1.9, 0.7 + Math.sqrt(u.n) / 14)), m = u.m > 1 ? Math.min(12, u.m) : 1, cols = Math.min(4, m), gap = r * 2.25;
          const hw = (cols - 1) / 2 * gap + r, yb = (Math.ceil(m / cols) - 1) * gap + r;
          for (let c = 0; c < 4; c++) { const lx = c & 1 ? hw : -hw, ly = c & 2 ? yb : -r, X = q[0] + lx * ca - ly * sa, Y = q[1] + lx * sa + ly * ca; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
        }
        ov = L.units.length ? Math.round(Math.max(X0 - x0, x1 - X1, Y0 - y0, y1 - Y1, 0)) : 0; if (ov0 === null) ov0 = ov;
        if (!ov || !K327FIT) break;
        const k = Math.min(1, (X1 - X0) / (x1 - x0), (Y1 - Y0) / (y1 - y0));
        if (k < 1) sc *= k * 0.97;
        else { ox += x0 < X0 ? X0 - x0 : x1 > X1 ? X1 - x1 : 0; oy += y0 < Y0 ? Y0 - y0 : y1 > Y1 ? Y1 - y1 : 0; }
      }
      if (window.__introMap) window.__k327ov = { ov0, ov }; }
    bakeMap();
  }
  // 地形（墨色の陰影）・水・道・塀・兵の点を一枚に焼く
  function bakeMap() {
    bake.width = cv.width; bake.height = cv.height;
    bakeGround(bg, rt, { Wd, Ht, dpr, sc, ox, oy, mx, mz, fx, fz, rx, rz, noPlaces: true, paper: true, fit: COLS });
    // 兵の広がりは淡いにじみだけ。隊は布陣図の駒（正方形の左上と右上を切り欠いた形。kaito 十三2）で示す
    const r0 = Math.max(1.1, Math.min(2.4, 0.9 * sc));
    for (const side of PAPER ? [] : [0, 1]) {
      const d = L.dots[side];
      bg.globalAlpha = 0.16; bg.fillStyle = COL[side];
      for (let i = 0; i < d.length; i += 2) { toS(d[i], d[i + 1], q); bg.beginPath(); bg.arc(q[0], q[1], r0 * 3.2, 0, Math.PI * 2); bg.fill(); }
      bg.globalAlpha = 0.55; bg.fillStyle = DOT[side];
      for (let i = 0; i < d.length; i += 2) { toS(d[i], d[i + 1], q); bg.fillRect(q[0] - r0 * 0.4, q[1] - r0 * 0.4, r0 * 0.8, r0 * 0.8); }
    }
    bg.globalAlpha = 1;
    if (L.castles.length) drawKuruwa(bg, L.castles, toS, COL);
    // 11/20 K389：駒のまわりに家の色の兵の塊（人数に合わせた点の群れ）。始めの図が空っぽに見えないように（字は足さない）
    const perN = L.force && L.units.length ? (L.force[0] + L.force[1]) / L.units.length / 40 : 0;
    if (!PAPER) drawCrowd(bg, L.units, toS, COL, Math.max(7, Math.min(13, 2.6 * sc)), Math.min(400, perN));
    drawKoma(bg, L.units, toS, COL, PAPER ? Math.max(8, Math.min(12, 2.6 * sc)) : Math.max(7, Math.min(13, 2.6 * sc)));
    for (const c of L.castles) { toS(c.x, c.z, q); drawCastleMark(bg, q[0], q[1], 13, '#fff6dc', COL[c.side], 1.6); }   // 城の印は駒の上（右上の地図と同じ形）
    bakePlaces(bg, rt, toS, [toS(L.me.x, L.me.z, [0, 0]), ...(L.pin ? [toS(L.pin.x, L.pin.z, [0, 0])] : [])], PAPER);   // 地名は駒の上に・自分の印と旗は避ける（K583）
  }
  frame();

  const fmt = (n) => isEn() ? `${Math.max(0, Math.round(n)).toLocaleString('en-US')} men` : `${Math.max(0, Math.round(n)).toLocaleString('ja-JP')}人`;
  function arrow(a, grow) {
    const len = a.len * grow * sc, w = Math.max(5, a.w * 6 * Math.min(1.6, sc));
    if (len < 2) return;
    toS(a.x, a.z, q);
    const ang = Math.atan2(-(a.dx * fx + a.dz * fz), a.dx * rx + a.dz * rz);
    g.save(); g.translate(q[0], q[1]); g.rotate(ang);
    const head = Math.min(len * 0.45, w * 2.2);
    g.beginPath(); g.moveTo(0, -w * 0.32); g.lineTo(len - head, -w * 0.5); g.lineTo(len - head, -w); g.lineTo(len, 0);
    g.lineTo(len - head, w); g.lineTo(len - head, w * 0.5); g.lineTo(0, w * 0.32); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = PAPER ? 1.6 : 3; g.strokeStyle = PAPER ? 'rgba(255,253,244,.95)' : 'rgba(8,8,10,.85)'; g.stroke();
    g.fillStyle = COL[a.side]; g.fill();
    g.restore();
  }
  function label(text, x, y, color, size, side) {
    text = tr(text);
    // 紙の図は手本のとおり白い札に家の色の縁（字は墨）
    if (PAPER && side !== undefined) {
      g.font = `700 ${size}px ${MINCHO}`; g.textAlign = 'center'; g.textBaseline = 'bottom';
      const w = g.measureText(text).width, ph = size * 0.32, h = size * 1.22;
      g.fillStyle = 'rgba(255,253,244,.96)'; g.fillRect(x - w / 2 - ph, y - h, w + ph * 2, h + size * 0.08);
      g.lineWidth = Math.max(1, size * 0.1); g.strokeStyle = COL[side]; g.strokeRect(x - w / 2 - ph, y - h, w + ph * 2, h + size * 0.08);
      g.fillStyle = '#1c1813'; g.fillText(text, x, y - size * 0.04);
      return;
    }
    g.font = `600 ${size}px ${MINCHO}`; g.textAlign = 'center'; g.textBaseline = 'bottom';
    g.lineWidth = PAPER ? 3.5 : 4; g.strokeStyle = PAPER ? 'rgba(248,243,230,.95)' : 'rgba(8,8,10,.9)'; g.strokeText(text, x, y);
    g.fillStyle = PAPER && color === '#f1e9d6' ? '#1c1813' : color; g.fillText(text, x, y);
  }
  function pinMark(x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.moveTo(-3, 10); g.lineTo(-3, -12); g.lineTo(11, -12); g.lineTo(6, -6); g.lineTo(11, 0); g.lineTo(-3, 0);
    g.lineJoin = 'round'; g.strokeStyle = '#14120f'; g.lineWidth = 4.5; g.stroke(); g.fillStyle = '#fff3ba'; g.fill(); g.restore();
  }
  // 名札を駒の左右の列に並べる（上から順に詰め、駒へ細い引き線）。列は駒の広がりの外。重ならないよう字の大きさを詰める
  function calloutNames(z, put) {
    const ns = [], seen = new Set();
    // 12/15 kaito「地図の札は家ごとの塊で・二重の備を無くす」：同じ側の同じ名（徳川の後詰 ×5 など）は札を一つにし、引き線を全部の駒へ
    const byName = new Map();
    for (const n of L.names) { if (!n.fj) continue; const key = n.side + '|' + String(n.name).replace(/（.*?）/g, '').replace(/\s*[0-9０-９]+$/, ''); toS(n.x, n.z, q); const o = byName.get(key); if (o) { o.pts.push([q[0], q[1]]); continue; } const v = { n: { ...n, name: String(n.name).replace(/（.*?）/g, '').replace(/\s*[一二三四五六七八九十]の列$/, '').replace(/\s*[0-9０-９]+$/, '') || n.name }, x: q[0], y: q[1], pts: [[q[0], q[1]]] }; byName.set(key, v); ns.push(v); }
    for (const o of ns) if (o.pts.length > 1) { o.x = o.pts.reduce((t, p) => t + p[0], 0) / o.pts.length; o.y = o.pts.reduce((t, p) => t + p[1], 0) / o.pts.length; }
    if (!ns.length) return;
    let x0 = Infinity, x1 = -Infinity; for (const u of L.units) { toS(u.x, u.z, q); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }
    toS(L.me.x, L.me.z, q); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]);
    const mid = (x0 + x1) / 2, top = 58 / z, bot = (Ht * 0.965) / z;
    // 片方の列に名が偏ると字が小さくなり下で切れる（関ヶ原の右 30）。真ん中に近い名から少ない側へ移して左右を揃える
    const byMid = ns.slice().sort((a, b) => a.x - b.x), half2 = Math.ceil(byMid.length / 2);
    const lft = byMid.filter((o) => o.x < mid).length, nL = Math.max(Math.min(lft, half2), byMid.length - half2), nL2 = Math.abs(lft - byMid.length / 2) <= 2 ? lft : nL;
    const cols = [byMid.slice(0, nL2).sort((a, b) => a.y - b.y), byMid.slice(nL2).sort((a, b) => a.y - b.y)];
    const most = Math.max(cols[0].length, cols[1].length);
    let fs = Math.min(15, Math.max(9, (bot - top - 4) / Math.max(1, most) / 1.34)) / z;
    g.font = `700 ${fs}px ${MINCHO}`;
    const h = fs * 1.32;
    cols.forEach((col, ci) => {
      if (!col.length) return;
      const ws = col.map((o) => g.measureText(tr(o.n.name)).width + fs * 0.64);
      const wMax = Math.max(...ws), gap = 18 / z;
      // 列の置き場：駒の広がりの外。画面に入らなければ画面の端に寄せる（駒に掛かる時も引き線で分かる）
      let cx = ci === 0 ? x0 - gap - wMax / 2 : x1 + gap + wMax / 2;
      const mg = Wd * 0.055 / z; cx = Math.max(wMax / 2 + mg, Math.min(Wd / z - wMax / 2 - mg, cx));   // 開いた後にゆっくり寄る（最大 1.05 倍）ので端に余白
      // 縦：駒の高さのまま上から詰め、下で溢れたら下から押し戻す
      const ys = col.map((o) => o.y + h / 2);
      for (let i = 0; i < ys.length; i++) ys[i] = Math.max(ys[i], i ? ys[i - 1] + h : top + h);
      for (let i = ys.length - 1; i >= 0; i--) ys[i] = Math.min(ys[i], i < ys.length - 1 ? ys[i + 1] - h : bot);
      for (let i = 0; i < ys.length; i++) ys[i] = Math.max(ys[i], i ? ys[i - 1] + h : top + h);
      col.forEach((o, i) => {
        const w = ws[i], lx = ci === 0 ? Math.max(mg + w / 2, x0 - gap - w / 2) : Math.min(Wd / z - mg - w / 2, x1 + gap + w / 2), ly = ys[i];   // 一枚ずつ駒の外へ。長い名だけが端で押し戻される
        const ex = ci === 0 ? lx + w / 2 : lx - w / 2, ey = ly - h / 2;
        g.beginPath(); for (const p of o.pts) { g.moveTo(p[0], p[1]); g.lineTo(ex, ey); } g.lineCap = 'round'; g.lineWidth = 1 / z; g.strokeStyle = 'rgba(40,34,26,.55)'; g.stroke();
        put.push([lx, ly - h / 2, w, h]); label(o.n.name, lx, ly, '#f1e9d6', fs, o.n.side);
      });
    });
  }
  function draw(t, k) {
    // k：降りる割合（0〜1）。自分の居場所へ寄りながら、画面の真ん中へ寄せて溶かす
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    toS(L.me.x, L.me.z, q); const px = q[0], py = q[1];
    const z = 1 + k * k * 7 + (calm ? 0 : Math.min(t, HOLD) / HOLD * 0.05), tx = (Wd / 2 - px) * k, ty = (Ht * 0.6 - py) * k;
    g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (px + tx - px * z), dpr * (py + ty - py * z));
    g.drawImage(bake, 0, 0, Wd, Ht);
    const grow = calm ? 1 : Math.max(0, Math.min(1, (t - 0.45) / 1.2)), ease = 1 - (1 - grow) ** 3;
    for (const a of L.arrows) arrow(a, ease);
    const fade = Math.max(0, 1 - k * 2.5);
    g.globalAlpha = K1916V ? Math.max(0, 1 - k * 8) : fade;   // K1916：降りる途中で名の札が人数の帯へ上がるので、名は先に消す
    // 名は重ねない：先に置いた名と重なる時は一段上へ（それでも重なれば出さない。上の人数の札にも重ねない）
    const put = draw.put || (draw.put = []); put.length = 0;
    // 11/9 iPhone 874×402（大河内）：焼いた地名（大河内城など）の上にも武将の名が重なった。地名も先に置いた札として数える
    for (const place of rt.def.introMapPlaces || []) { toS(place.x, place.z, q); put.push([q[0], q[1] - 7, place.name.length * 15 * 1.05, 19]); }
    // 行き先の旗も先に場所を取る。後から描く旗で将の名を隠さない。
    if (L.pin) {
      toS(L.pin.x, L.pin.z, q);
      const s = 1.1 / Math.sqrt(z), bob = calm ? 0 : Math.sin(t * 4) * 2;
      put.push([q[0] + 4 * s, q[1] - 10 + bob - s, 19 * s, 27 * s]);
    }
    // 布陣の表がある戦（天王寺岡山など）は、自分の矢じりと「あなた」の字も先に場所を取る。近い隊の名を消さずに脇へ置く（11/13 K026：浅野・忠直・井伊の名が消えていた）
    const fjMap = L.names.some((n) => n.fj);
    if (fjMap) {
      put.push([px, py - 2 / z, 18 / z, 20 / z]); if (rt.def.introYou) put.push([px - 26 / z, py - 3 / z, 42 / z, 18 / z]);
    }
    if (COLS && !FIT && fjMap) calloutNames(z, put);   // 姉川・金ヶ崎は列を先に置き、軍の名が列を避ける
    // 両軍の名（手本の「武田軍」「浅井軍」）：各側の駒の真ん中から、相手と反対の側へ少し下げて大きく
    if (PAPER && rt.def.sides && !FIT) {
      // 真ん中は中央値（南宮山のような離れた隊に引かれない）
      const md = (a) => a.sort((p, r) => p - r)[a.length >> 1] || 0, medOf = (us) => (us.length ? [md(us.map((u) => u.x)), md(us.map((u) => u.z)), 1] : [0, 0, 0]);
      const bySide = [0, 1].map((sd) => L.units.filter((u) => u.side === sd)), cen0 = bySide.map(medOf);
      // 12/17 UI 照らし U4（桶狭間 844×390）：今川の後ろの備が自分の近くにあり、中央値が味方の塊に寄って「今川の軍」が味方の真下に出ていた。
      //   相手の真ん中から 90px 以内の駒（入り混じった所）を除いた駒で、その軍の真ん中を取り直す
      const thr = 90 / sc, cen = [0, 1].map((sd) => { const o = cen0[1 - sd], far = o[2] ? bySide[sd].filter((u) => Math.hypot(u.x - o[0], u.z - o[1]) > thr) : bySide[sd]; return medOf(far.length ? far : bySide[sd]); });
      const myTeam = rt.player?.u?.team ?? 0;
      for (const side of [0, 1]) {
        const c = cen[side], o = cen[1 - side]; if (!c[2]) continue;
        const t = side === 0 ? myTeam : (myTeam === 0 ? 1 : 0), S2 = t === 0 ? rt.def.sides.a : rt.def.sides.b, nm = S2 && S2.name;
        if (!nm || /^(味方|敵)/.test(nm)) continue;
        toS(c[0] / c[2], c[1] / c[2], q);
        if (o[2]) { toS(o[0] / o[2], o[1] / o[2], q2); const d = Math.hypot(q[0] - q2[0], q[1] - q2[1]) || 1; q[0] += (q[0] - q2[0]) / d * 40 / z; q[1] += (q[1] - q2[1]) / d * 40 / z; }
        const fs = 19 / z, w = nm.length * fs * 1.05 + 10 / z, h = fs * 1.3;
        let x = Math.max(w / 2 + 6, Math.min(Wd - w / 2 - 6, q[0])), y = Math.max(64 + h, Math.min(Ht - 6, q[1] + h / 2));
        // 12/17 U4：軍の名は駒（備）の上にも重ねない。駒を避けて上下へずらし、空きが無ければ元の所に置く（名は消さない）
        const uR = L.units.map((u) => { const p2 = [0, 0]; toS(u.x, u.z, p2); return [p2[0], p2[1], 44, 44]; });
        const hitA = (yy) => put.some((r) => Math.abs(r[0] - x) < (r[2] + w) / 2 && Math.abs(r[1] - (yy - h / 2)) < (r[3] + h) / 2)
          || uR.some((r) => Math.abs(r[0] - x) < (r[2] + w) / 2 && Math.abs(r[1] - (yy - h / 2)) < (r[3] + h) / 2);
        const y0 = y; let ok = !hitA(y);
        for (const dir of (side ? [-1, 1] : [1, -1])) { if (ok) break; for (let k = 1; k <= 8; k++) { const yy = y0 + dir * k * h * 0.75; if (yy < 64 + h || yy > Ht - 6) break; if (!hitA(yy)) { y = yy; ok = true; break; } } }
        if (!ok && put.some((r) => Math.abs(r[0] - x) < (r[2] + w) / 2 && Math.abs(r[1] - (y - h / 2)) < (r[3] + h) / 2)) continue;
        put.push([x, y - h / 2, w, h]); label(nm, x, y, '#f1e9d6', fs, side);
      }
    }
    if (FIT && fjMap) calloutNames(z, put);
    for (const n of (COLS && fjMap) ? [] : L.names) {
      toS(n.x, n.z, q); if (!n.fj && Math.hypot(q[0] - px, q[1] - py) < 26 / z) continue;
      const fs = 15 / z, w = isEn() ? tr(n.name).length * fs * 0.6 : n.name.length * fs * 1.05, h = fs * 1.25, hit = (y) => put.some((r) => Math.abs(r[0] - q[0]) < (r[2] + w) / 2 && Math.abs(r[1] - (y - h / 2)) < ((r[3] || h) + h) / 2);
      let y = q[1] - 8;
      // 布陣の表の名（fj）は駒から離さない：上・下・右・左の順に空いた所へ置く（上へずらし続けると別の駒の名に見えた・11/9 天王寺岡山）
      if (n.fj) {
        const x0 = q[0], off = (x, yy) => z < 1.2 && (yy > Ht - 4 || yy - h < 52 || x - w / 2 < 4 || x + w / 2 > Wd - 4), hitAt = (x, yy) => off(x, yy) || put.some((r) => Math.abs(r[0] - x) < (r[2] + w) / 2 && Math.abs(r[1] - (yy - h / 2)) < ((r[3] || h) + h) / 2);
        const sx = w / 2 + 12, at = [[x0, q[1] - 10], [x0, q[1] + 10 + h], [x0 + sx, q[1] + h / 2], [x0 - sx, q[1] + h / 2],
          [x0 + sx, q[1] - 6], [x0 - sx, q[1] - 6], [x0 + sx, q[1] + h + 6], [x0 - sx, q[1] + h + 6], [x0, q[1] - 10 - h], [x0, q[1] + 10 + h * 2]].find(([x, yy]) => !hitAt(x, yy))
          // それでも埋まっていれば、駒のまわりを一回りずつ広げて空きを探す（名を消さない）
          || (() => { for (const k of [1, 1.5, 2, 2.6, 3.3, 4]) for (let a = 0; a < 12; a++) { const x = x0 + Math.cos(a * Math.PI / 6) * (w / 2 + 14) * k, yy = q[1] + h / 2 + Math.sin(a * Math.PI / 6) * (h + 12) * k; if (!hitAt(x, yy)) return [x, yy]; } return null; })();
        if (!at) continue;
        // 11/16 iMac n-nagashino K326：込み合って駒から一段より遠くへ置いた名は、駒から名の足もとへ細い引き線を引く
        //   （設楽原で大久保・塙・山県の名が武田の駒の間に浮き、どの駒の名か分からなかった）
        const ly = at[1] - h / 2, far = Math.hypot(at[0] - x0, ly - q[1]);
        if (far > h * 1.6) {
          const ex = at[0] + Math.max(-w / 2, Math.min(w / 2, x0 - at[0])), ey = ly + (q[1] > ly ? h / 2 : -h / 2);
          g.beginPath(); g.moveTo(x0, q[1]); g.lineTo(ex, ey); g.lineCap = 'round';
          if (PAPER) { g.lineWidth = 1 / z; g.strokeStyle = 'rgba(40,34,26,.7)'; g.stroke(); }
          else { g.lineWidth = 3 / z; g.strokeStyle = 'rgba(20,18,15,0.85)'; g.stroke();
          g.lineWidth = 1.2 / z; g.strokeStyle = '#f1e9d6'; g.stroke(); }
        }
        put.push([at[0], at[1] - h / 2, w + 8, h + 3]); label(n.name, at[0], at[1], '#f1e9d6', fs, n.side);
        continue;
      }
      for (let tries = 0; tries < 8 && hit(y); tries++) y -= h;
      if (hit(y) || (z < 1.2 && y < 66)) continue;
      put.push([q[0], y - h / 2, w + 8, h + 3]); label(n.name, q[0], y, '#f1e9d6', fs, n.side);
    }
    // 自分（白い矢じり）と行き先のピン
    g.globalAlpha = 1;
    g.save(); g.translate(px, py); g.rotate(0); const s = 1 / Math.sqrt(z);
    g.beginPath(); g.moveTo(0, -11 * s); g.lineTo(7 * s, 6 * s); g.lineTo(0, 2.5 * s); g.lineTo(-7 * s, 6 * s); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 3.5 * s; g.strokeStyle = '#14120f'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
    if (rt.def.introYou) { g.globalAlpha = fade; label('あなた', px - 26 * s, py + 6 * s, '#fff3ba', 13 / z); g.globalAlpha = 1; }   // 自分の印の字（kaito 11/9 布陣図）
    if (L.pin) {
      const bob = calm ? 0 : Math.sin(t * 4) * 2;
      toS(L.pin.x, L.pin.z, q); g.globalAlpha = fade; pinMark(q[0], q[1] - 10 + bob, 1.1 / Math.sqrt(z)); g.globalAlpha = 1;
    }
    // 両軍の人数（上の真ん中。味方は四角・敵は三角を添える）
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = fade;
    // 左上の札：戦の名と年（手本の「1572年（元亀3）12月22日」の札）
    if (PAPER && !isEn() && globalThis.__battleTitle && globalThis.__battleTitle[0] && Wd >= (FIT ? 1000 : 700)) {
      const [nm, yr] = globalThis.__battleTitle, y1 = String(yr || '').replace(/\s+/g, '');
      g.font = `700 17px ${MINCHO}`; const w1 = g.measureText(nm).width; g.font = `500 13px ${MINCHO}`; const w2 = y1 ? g.measureText(y1).width : 0;
      const bw = Math.max(w1, w2) + 22, bh = y1 ? 48 : 30;
      if (bw < Wd / 2 - 160) {
        g.fillStyle = 'rgba(255,253,244,.96)'; g.fillRect(12, 12, bw, bh); g.lineWidth = 1.5; g.strokeStyle = '#2a241b'; g.strokeRect(12, 12, bw, bh);
        g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#1c1813';
        g.font = `700 17px ${MINCHO}`; g.fillText(nm, 23, 34); if (y1) { g.font = `500 13px ${MINCHO}`; g.fillText(y1, 23, 52); }
      }
    }
    if (L.force) {
      const y = 40, text = [fmt(L.force[0]), fmt(L.force[1])];
      g.font = `700 18px ${MINCHO}`;
      if (FIT && rt.def.sides) {   // 両軍の名を人数の前に（地図の上の大きな札の代わり）
        const myTeam = rt.player?.u?.team ?? 0;
        for (const side of [0, 1]) { const t2 = side === 0 ? myTeam : (myTeam === 0 ? 1 : 0), S2 = t2 === 0 ? rt.def.sides.a : rt.def.sides.b, nm = S2 && S2.name; if (nm && !/^(味方|敵)/.test(nm)) text[side] = `${tr(nm)}　${text[side]}`; }
        const fsB = Math.min(18, Math.max(12, 18 * (Wd - 300) / Math.max(1, g.measureText(text[0] + text[1]).width + 80)));
        g.font = `700 ${fsB}px ${MINCHO}`;
      }
      const wa = g.measureText(text[0]).width, wb = g.measureText(text[1]).width, gap = 34;
      const xa = Wd / 2 - gap / 2 - wa, xb = Wd / 2 + gap / 2 + 18;
      g.fillStyle = 'rgba(8,8,10,.62)'; g.fillRect(xa - 30, y - 26, wa + wb + gap + 66, 36);
      for (const [side, x] of [[0, xa - 16], [1, xb - 12]]) {
        g.save(); g.translate(x, y - 9); komaPath(g, 7); g.fillStyle = COL[side]; g.fill(); g.lineWidth = side ? 2.4 : 1.6; g.strokeStyle = '#14120f'; g.stroke();
        if (side) { g.beginPath(); g.moveTo(-4, 1); g.lineTo(4, 1); g.lineWidth = 1.8; g.stroke(); }
        g.restore();
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f1e9d6';
      g.fillText(text[0], xa, y); g.fillText(text[1], xb, y);
      g.strokeStyle = 'rgba(194,162,90,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(Wd / 2 - 8, y - 9); g.lineTo(Wd / 2 + 8, y - 9); g.stroke();
    }
    g.globalAlpha = 1;
    cv.style.opacity = String(Math.min(1, K1494 ? 1 : t / 0.35,   // K1494：幕の下で初めから濃く出す（薄い間に下の戦と釦が透けて明滅した）
      1 - Math.max(0, (k - 0.35) / 0.65)));
  }

  let t = 0, k = 0, calm = reduceMotion(), closed = false, departing = false, departT = 0, rush = 1;
  let lastAt = performance.now();
  const pos = new THREE.Vector3();
  function place3d(e) {
    // 地図の裏の 3D は真上から始め、降りる間に今のカメラへ
    pos.lerpVectors(topPos, endPos, e); camera.position.copy(pos);
    camera.quaternion.slerpQuaternions(topRot, endRot, e);
    camera.far = Math.max(far, 260); if (fogFar !== undefined) fog.far = fogFar + (Math.max(fogFar, 220) - fogFar) * (1 - e);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    W.sky?.position.set(pos.x, 0, pos.z); W.mountains?.position.set(pos.x, 0, pos.z);
  }
  const sky0 = W.sky?.position.clone(), mtn0 = W.mountains?.position.clone();
  function dispose() {
    if (closed) return;
    closed = true; cv.remove(); document.body.classList.remove('k94map'); window.removeEventListener('pointerdown', tap, true); window.removeEventListener('resize', frame);
    camera.position.copy(endPos); camera.quaternion.copy(endRot); camera.far = far;
    if (fogFar !== undefined) fog.far = fogFar;
    if (sky0) W.sky.position.copy(sky0); if (mtn0) W.mountains.position.copy(mtn0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  function finish() { dispose(); done(); }
  function jump(immediate = false) {
    if (closed) return;
    if (immediate || departing || calm || reduceMotion()) { finish(); return; }
    departing = true; if (K1360T) rush = 3;
  }
  function tap() { jump(); }
  window.addEventListener('pointerdown', tap, true);
  window.addEventListener('resize', frame);
  function update(dt) {
    if (closed) return;
    calm = calm || reduceMotion();
    const now = performance.now(), wall = (now - lastAt) / 1000; lastAt = now;
    const step = !K1227SS() ? Math.min(dt, 0.1) : dt > 0 ? Math.min(Math.max(dt, wall), 1) : 0;   // 隠れている間（dt 0）は進めない
    t += step;
    if (!departing && t >= HOLD) { if (calm) { finish(); return; } departing = true; }
    if (departing) {
      departT += step * rush;
      if (departT >= DESCEND) { finish(); return; }
      const x = departT / DESCEND; k = x * x * (3 - 2 * x);
    }
    place3d(k);
    draw(t, k);
  }
  update(0);
  window.__introMapShown = { arrows: L.arrows.length, dots: [L.dots[0].length / 2, L.dots[1].length / 2], units: [L.units.filter((u) => !u.side).length, L.units.filter((u) => u.side).length], names: L.names.length, pin: !!L.pin, castles: L.castles.map((c) => [c.side, c.polys.length, Math.round(c.x), Math.round(c.z), L.units.filter((u) => u.side === c.side && (u.mori || Math.hypot(u.x - c.x, u.z - c.z) < 25 || c.polys.some((p) => inPolyT7(p, u.x, u.z)))).length]) };
  return { update, jump, dispose };
}
