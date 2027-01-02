// K652②（kaito 11/25「全部の戦を10分ぐらいに。15分楽しめる質」）：徳川編の短い戦に、史実の流れの続きの段（追い・新手・殿・逸話）を足す。
//   待つ秒（hold の dur）は延ばさない。字とボタンは足さない（任務の一行と台詞だけ。英語の字はこの紙の EN）。
//   使い方：戦の紙の終わりで  moreSteps(def, MORE.<id>)  を呼ぶ。戦の win(rt) が初めて呼ばれた時に、ここの段（b_depth.js の段）を
//   本人の今いる所で始め、段が尽きたら元の win を呼ぶ。元の戦の段・地面・敵の手は変えない（K651 で他家が呼ぶ戦場の関数も触らない）。
//   段の敵の出所は、その戦で敵の兵が立っていた所（歩ける地面）のうち、本人から 30〜90 歩の、戦ごとの向き（dir）に一番近い所。
import { depthStart, depthTick, depthBot } from './b_depth.js';
import * as DP from './b_depth.js';
import { isEn, addEn } from './i18n.js';
import { inViewSpot, k153Tally } from './spawn_sight.js';

// 敵の出所：その戦で敵の兵が立っていた所（死んだ兵の足元も含む）から選ぶ。無ければ本人から dir の向きへ四十歩
function foeFrom(rt, P, dir, near = 30, far = 90, strict = false) {
  const want = { x: Math.sin(dir), z: Math.cos(dir) };
  let best = null, bs = -9;
  const wd = rt.world?.waterDepthAt?.bind(rt.world);
  for (const u of rt.army.units) {
    if (u.team !== 1 || u.isStruct || u.civ || !u.pos) continue;
    const dx = u.pos.x - P.x, dz = u.pos.z - P.z, d = Math.hypot(dx, dz);
    if (d < near || d > far) continue;
    if (wd && wd(u.pos.x, u.pos.z) > 0.3) continue;
    const s = (dx * want.x + dz * want.z) / d - Math.abs(d - 50) / 200;
    if (s > bs) { bs = s; best = { x: u.pos.x, z: u.pos.z }; }
  }
  if (best && bs > 0.2) return best;
  if (strict) return null;   // K153：向きを振って試す時は、敵の立っていた所だけ（決め打ちの四十歩先は使わない）
  return { x: P.x + want.x * 40, z: P.z + want.z * 40 };
}

// K153・K615①（kaito「近づくと消える兵・急に現れる」・12/04 クラウド F01）：続きの段の新手は fixedSpawn（出所を戦ごとに決めた所）で、本人の 14〜60m の
//   画面の中に一度に立っていた（根来寺 行人の組 10 人・有岡城 落人の殿）。出所を選ぶ向きを左右へ振り、同じ遠さで画面に見えない所（本人の横・後ろ・霧の奥）を先に選ぶ。
//   遠さ・数・強さ・寄せ方（hunt）は変えない＝本人の近くで湧き直す形ではない（K712 の 120m の湧き直しは refill の側で今まで通り）。
//   振った向きの所は、歩ける・水でない・本人と高さが四m 内・本人との間に塀が無い所だけ。どの向きも見える時は元の向きの所（今まで通り）。?k153m=0 で前
const K153M_OFF = typeof location !== 'undefined' && /[?&]k153m=0\b/.test(location.search);
const K1219TM = typeof location !== 'undefined' && /[?&]k1219tm=0\b/.test(location.search);   // 12/19 クラウド八尾の持ち主：?k1219tm=0 で八尾の締めの続きの段を前の人数（十一〜十四人を一つずつ）に戻す
const K153F_OFF = typeof location !== 'undefined' && /[?&]k153f=0\b/.test(location.search);   // ?k153f=0：遠くの出所を使わず待つ（比べる時だけ）
const HIDE_DA = [0.5, -0.5, 0.9, -0.9, 1.3, -1.3, 1.8, -1.8, 2.4, -2.4, Math.PI];
// 12/28 13:00 UTC クラウド 信貴山の持ち主（act bot 携帯 描かず 1234 の409秒：続きの段「曲輪の家来」が段の場 (1,-92) から百十三m 先の (-109,-154) に立ち、段が二百十秒続き討1）：
//   見えたままの待ちの選び直し（_k153retry）が lvl を渡さず、hideLevel の戦（鳥取・信貴山）でも七十六m・坂の上下まで探していた → 選び直しも同じ lvl で探す。?k1228hr=0 で前
const K1228HR_OFF = typeof location !== 'undefined' && /[?&]k1228hr=0\b/.test(location.search || '');
// 12/31 クラウド aimi（長の割り振り・紙 docs/specs/kyoutsu_ne3_1231.md）：出所の選びは「歩ける一点か」だけを見て、本人までの間の崖・山を見なかった
//   （金ヶ崎の旗本が西の山の中に湧いて段の終わりまで動けない）。二m ごとに見て、歩けない所が六m 続けば届かないとみなす。選ぶ時に一度だけ（毎コマは見ない）。
//   戦が出所を書いた段（spec.fromAt）の初めの所は動かさない。届く所が一つも無ければ今まで通り。?k1231mr=0 で前
const K1231MR = !(typeof location !== 'undefined' && /[?&]k1231mr=0\b/.test(location.search));
function todoku(rt, P, q) {
  const W = rt.world; if (!K1231MR || !W?.walkable) return true;
  const n = Math.ceil(Math.hypot(q.x - P.x, q.z - P.z) / 2);
  for (let i = 1, run = 0; i <= n; i++) {
    if (W.walkable(P.x + (q.x - P.x) * i / n, P.z + (q.z - P.z) * i / n) !== false) run = 0; else if (++run >= 3 || i === n) return false;
  }
  return true;
}
function hideFrom(rt, P, d, pick, n = 0, lvl = false, own = false) {
  const q0 = pick(d, false), q = hideFrom0(rt, P, d, pick, q0, lvl, own);
  k153Tally(rt, q0, q, n, 14);
  // 見えない所が一つも無かった（元の所が見えたまま）：b_depth が画面から外れるまで立てるのを待つ（最長十秒）。後の数は立てた時に数え直す
  if (q && q === q0 && !K153M_OFF && rt.camera && inViewSpot(rt, q.x, q.z, 14)) { const T = rt.flags._k153t; if (T) T.see1 -= n; return { x: q.x, z: q.z, _k153wait: n, _k153retry: () => { const r = hideFrom0(rt, P, d, pick, q0, K1228HR_OFF ? false : lvl, own); return r && r !== q0 ? r : null; } }; }
  return q;
}
// lvl（spec.hideLevel・12/05 クラウド 鳥取の持ち主）：山の城道の戦は、坂の上下の見えない所（高さの差 0.35×遠さまで・七十六m まで）を選ぶと
//   本人より十六m 上の切岸の上や六十m 先に組が出て届かない。lvl の戦は高さの差四m 内・三十六m 内だけを選び、無ければ元の出所（見えたら立てるのを待つ）
function hideFrom0(rt, P, d, pick, q0, lvl = false, own = false) {
  if (K153M_OFF || !q0 || !rt.camera || !P || !inViewSpot(rt, q0.x, q0.z, 14) && (own || todoku(rt, rt.player?.u?.pos || P, q0))) return q0;
  const W = rt.world, me = rt.player?.u, y0 = me?.pos?.y ?? W?.heightAt?.(P.x, P.z) ?? 0, wb = rt.army?.wallBetween?.bind(rt.army);
  const r0 = Math.hypot(q0.x - P.x, q0.z - P.z);
  const A = rt.army, fu = { pos: { y: 0 }, mounted: false };
  const free = (x, z) => { if (W?.walkable?.(x, z) === false) return false; if (!A?.solids?.length || !A.solidAt) return true; fu.pos.y = W.heightAt(x, z); return A.solidAt(fu, x, z) === null; };
  const Y = rt.flags._k153y || (rt.flags._k153y = { v: 0, w: 0, h: 0, s: 0, b: 0, miss: 0 });
  const gentle = (q) => {
    const P1 = me?.pos || P, L = Math.hypot(q.x - P1.x, q.z - P1.z), k = Math.max(2, Math.ceil(L / 3));
    let h0 = W.heightAt(q.x, q.z);
    for (let i = 1; i <= k; i++) {
      const x = q.x + (P1.x - q.x) * i / k, z = q.z + (P1.z - q.z) * i / k, h = W.heightAt(x, z);
      if (W.walkable?.(x, z) === false || (W.waterDepthAt && W.waterDepthAt(x, z) > 0.3) || Math.abs(h - h0) > 2.5) return false;
      h0 = h;
    }
    return true;
  };
  const good = (q, room) => {
    if (inViewSpot(rt, q.x, q.z, 14)) { Y.v++; return false; }
    if (W?.walkable?.(q.x, q.z) === false || (W?.waterDepthAt && W.waterDepthAt(q.x, q.z) > 0.3)) { Y.w++; return false; }
    // 山の戦（稲葉山・田野）：坂の上下は高さが四m を超えるが、本人まで崖の無い歩ける坂なら置く（三m ごとに歩けて、一歩の段差が二m 半より小さい）
    const dh = Math.abs((W?.heightAt?.(q.x, q.z) ?? y0) - y0);
    if (dh >= 4 && (lvl || !(room && dh < 0.35 * Math.hypot(q.x - P.x, q.z - P.z) && gentle(q)))) { Y.h++; return false; }
    if (!(room ? [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]] : [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]).every(([a, b]) => free(q.x + a, q.z + b))) { Y.s++; return false; }   // 建物の陰に立てる時も、箱の中には立てない
    try { if (wb && wb(me?.pos || P, 0, q)) { Y.b++; return false; } } catch (e) { return false; }
    if (!todoku(rt, me?.pos || P, q)) { Y.m = (Y.m || 0) + 1; return false; }
    return true;
  };
  const hit = (q, how) => { const L = rt.flags._k153m || (rt.flags._k153m = { n: 0, scan: 0 }); L.n++; if (how) L.scan = (L.scan || 0) + 1; return q; };
  for (const da of HIDE_DA) {
    const q = pick(d + da, true);
    if (!q) continue;
    const r = Math.hypot(q.x - P.x, q.z - P.z);
    if (r < Math.min(14, r0) - 1 || r > Math.max(60, r0 + 10)) continue;
    if (good(q, false)) return hit(q);
  }
  // 戦の出所の選び（fromAt）が向きによらず同じ広場を返す戦（根来の境内）：本人の周りを同じ遠さから六十m まで回して、
  //   見えない・歩ける・堂の箱に掛からない（真ん中と前後左右六m）・塀を挟まない・高さ四m 内の所を探す
  const P0 = me?.pos || P;
  for (let r = Math.max(14, r0); r <= Math.max(lvl ? 36 : 76, r0); r += 8) for (const da of [0, ...HIDE_DA]) {
    const q = { x: P0.x + Math.sin(d + da) * r, z: P0.z + Math.cos(d + da) * r };
    if (good(q, true)) return hit(q, 1);
  }
  // 城の内・川や海の戦（大河内・鳥取・木津川口）：本人の周りに見えない平らな所が無い時は、この戦で敵の兵が立っていた（倒れた）所のうち、
  //   本人の 14〜90m・見えない・塀を挟まない所を選ぶ（戦の作りが兵を立てた所なので、歩ける・届く所）。近い順
  // 12/05 クラウド 鳥取の持ち主：山の城道の本人に、九十歩下の切岸の下（先の段で倒れた城兵の所）を選んで届かなかった
  //   → 先に高さの差が四m 内の所だけで探し、無い時は元の出所が同じ高さならそれを、それも違う時だけ今まで通り
  let best = null, bd = 1e9;
  const hideLvl = lvl;
  for (const lvl of [true, false]) {
    if (best) break;
    // 見えない同じ高さの所が無く、元の出所が本人と同じ高さなら、見えても届く元の出所を使う（崖の下の届かない所へ移さない）
    if (!lvl && (hideLvl || Math.abs((W?.heightAt?.(q0.x, q0.z) ?? y0) - y0) < 4)) { Y.miss++; return q0; }
    for (const u of rt.army.units) {
    if (u.team !== 1 || u.isStruct || u.civ || !u.pos || u.perch) continue;
    if (lvl && Math.abs((W?.heightAt?.(u.pos.x, u.pos.z) ?? y0) - y0) >= 4) continue;
    const dd = Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z);
    if (dd < 14 || dd > (hideLvl ? 36 : 90) || Math.abs(dd - r0) >= bd) continue;   // 鳥取（hideLevel）：立っていた所も三十六m 内（12/05 act bot 0649 で六十五m 先、0657 で四十六m 先の坂の下に出て寄れなかった）
    const q = { x: u.pos.x, z: u.pos.z };
    if (inViewSpot(rt, q.x, q.z, 14) || (W?.waterDepthAt && W.waterDepthAt(q.x, q.z) > 0.3) || W?.walkable?.(q.x, q.z) === false) continue;
    try { if (wb && wb(P0, 0, q)) continue; } catch (e) { continue; }
    if (!todoku(rt, P0, q)) continue;
    best = q; bd = Math.abs(dd - r0);
  } }
  if (best) return hit(best, 1);
  // 12/05 司令塔「待つ代わりに見えない出所を足す＝地図の端の向こう・丘や林・建物の陰から歩いて入って来る形」：本人から 125〜185m 先
  //   （元の出所の向き＝布陣図の敵の来る方。左右へ 22・45m ずらしも）の、戦場の内・歩ける・塀や柵を挟まない・画面に見えない所。そこから段の場所へ歩いて来る。
  //   道の途中も崖・水が無い（三m ごと・一歩二m 半）所だけ
  if (!K153F_OFF) {
    // 12/05 08:05 UTC クラウド 木津川口（徳川編）の持ち主（act bot 401秒「兵が戦場の外に出た」蔵の守り (62,-188)→(61,-176) の一息の飛び 六回）：
    //   moveLim を書かない戦は、兵の動く枠が既定の 176（army_move.js ほか）なのに、ここは 1e9 と見て枠の外に出所を選んでいた。兵の枠と同じ既定に
    const half = rt.world?.half || 1e9, lim = Math.min(rt.def?.moveLim || rt.world?.def?.moveLim || 176, half - 4) - 12;
    const FY = Y.far || (Y.far = { lim: 0, w: 0, v: 0, b: 0, p: 0 });
    for (const r of [95, 115, 135, 160, 185]) for (const da of [0, ...HIDE_DA]) {
      const q = { x: P0.x + Math.sin(d + da) * r, z: P0.z + Math.cos(d + da) * r };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim) { FY.lim++; continue; }
      if (W?.walkable?.(q.x, q.z) === false || (W?.waterDepthAt && W.waterDepthAt(q.x, q.z) > 0.3) || (A?.solids?.length && !free(q.x, q.z))) { FY.w++; continue; }
      if (inViewSpot(rt, q.x, q.z, 14)) { FY.v++; continue; }
      try { if (wb && wb(P0, 0, q)) { FY.b++; continue; } } catch (e) { continue; }
      if (!gentle(q)) { FY.p++; continue; }
      (rt.flags._k153m || (rt.flags._k153m = { n: 0 })).far = (rt.flags._k153m.far || 0) + 1;
      return hit(q, 1);
    }
  }
  Y.miss++;
  return q0;
}

// 敵のいた向き：敵の兵（倒れた兵も）の真ん中の向き（向きを書かない戦）
function foeSide(rt, P) {
  let x = 0, z = 0, n = 0;
  for (const u of rt.army.units) if (u.team === 1 && !u.isStruct && !u.civ && u.pos) { x += u.pos.x; z += u.pos.z; n++; }
  return n ? Math.atan2(x / n - P.x, z / n - P.z) : 0;
}
// 本人の近くの味方の組（三つまで）を段の味方にする
const friendsNear = (rt) => {
  const P = rt.player?.u?.pos;
  if (!P) return [];
  // 11/28 20:15 クラウド 上田の持ち主（歴史好き --mobile 405・426・455秒：染屋台の榊原・染屋台の南の備が攻めの下知で立つ・一点に重なる）：持ち場に控える組（stay）は動けないので加勢に選ばない
  // 11/28 22:05 クラウド 上田の持ち主（歴史好き --mobile 355・365秒「棒立ち」榊原康政の隊[attack]・本多の後詰 一の手[attack]）：横陣の縛り（fixed）の組と、
  //   戦が持ち場に留める組（def.moreSkipHeld の戦だけ def.fujinWakeHold）も攻めにしても動けないので加勢に選ばない
  const hold = rt.def?.moreSkipHeld && rt.def.fujinWakeHold;
  return rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.isRunner && g.count > 2 && !g.routed && !g.stay && !g.fixed && !(hold && hold(rt, g)) && g.center)
    .map((g) => ({ g, d: (() => { const c = g.center(); return Math.hypot(c.x - P.x, c.z - P.z); })() }))
    .filter((o) => o.d < 80).sort((a, b) => a.d - b.d).slice(0, 3).map((o) => o.g);
};

const S = (n) => ({ type: 'samurai', n }), A = (n) => ({ type: 'ashigaru', n }), G = (n) => ({ type: 'gun', n }), B = (n) => ({ type: 'bow', n }), C = (n) => ({ type: 'cavalry', n });
const NAMED = (name, o = {}) => ({ type: 'busho', n: 1, o: { name, horse: true, ...o } });

// 隊列の幅を含めて戦場の内側に出し、端へ一息に戻されるのを防ぐ。
function boundedFrom(rt, spec, p) {
  // 12/05 クラウド 今福の持ち主：K153 の見えない所の選び（hideFrom0 の本人の周りを回す探し）が、戦の出所の縛り（fromAt）を外れた所を返す。
  //   今福では堤の外の川向こう (-130,-46) に「退き遅れた槍組」九人が湧き、川を渡れず一点に重なって止まった（act bot --mobile 491秒 ★★）。
  //   戦が clampFrom を持つ時は、選んだ所をその縛りの内へ戻す（持たない戦は今まで通り）
  //   12/12 クラウド 山中の持ち主：見えたまま待つ間の選び直し（_k153retry）も同じ縛りの内へ戻す（戻さないと待ちの間に縛りの外へ出し直していた）。?k1212yc=0 で前
  if (p && spec.clampFrom) {
    const rf = p._k153retry, cf = spec.clampFrom;
    const rf2 = rf && !/[?&]k1212yc=0\b/.test(typeof location !== 'undefined' ? location.search : '') ? () => { const r = rf(); return r ? cf(rt, r) : null; } : rf;
    p = { ...cf(rt, p), ...(p._k153wait ? { _k153wait: p._k153wait, _k153retry: rf2 } : {}) };
  }
  if (!p || !spec.spawnMargin) return p;
  const lim = (rt.world?.def?.moveLim || 250) - spec.spawnMargin;
  return { x: Math.max(-lim, Math.min(lim, p.x)), z: Math.max(-lim, Math.min(lim, p.z)), ...(p._k153wait ? { _k153wait: p._k153wait } : {}) };
}
// K153：見えない所が無かった寄せ（_k153wait）は、b_depth が画面から外れるまで立てるのを待つ（waitView）
//   spec.waitMax（12/05 クラウド 鳥取の持ち主）：段の上限が短い戦は待ちを短く（三十五秒の段で二十秒待つと、寄せが残り十五秒で湧き段が上限で切れる）
const waitTag = (o, spec) => (o.from?._k153wait ? { ...o, waitView: o.from._k153wait, retryFrom: o.from._k153retry, ...(spec?.waitMax != null ? { waitMax: spec.waitMax } : {}) } : o);

// 12/19 11:00 UTC クラウド紀州：段の表の foes の noRout（出て何秒は崩れない）を b_depth の spec へ渡す（今まで hunt だけ渡り、千石堀・太田・岩石城・一宮・山中で足した noRout は効いていなかった）。?k1219nr=0 で前
const K1226LM_OFF = typeof location !== 'undefined' && /[?&]k1226lm=0\b/.test(location.search || '');
const NOROUT_OFF = typeof location !== 'undefined' && /[?&]k1219nr=0\b/.test(location.search || '');
// 12/24 クラウド 上田の持ち主：段の表の foes の capKeep（本物の兵の上限で削らない人数）を b_depth の spec へ渡す。書かない戦は同じ
// 段の表から b_depth の段を作る。row = { rest: [[誰, 字]…] } か { fight: { title, sub, obj, say, foes: [{ name, list, dir }], later: [{ t, say, foes }] } }
function build(rt, spec, P, early) {
  const out = [];
  let fi = 0;
  for (const row of spec.rows) {
    if (row.rest) { out.push(DP.rest({ dur: row.dur || (out.length ? spec.restDur || 6 : 3), heal: 0.9, say: early && !out.length && spec.earlyRest ? spec.earlyRest : row.rest })); continue; }
    const d0 = spec.dirs?.[fi] != null ? spec.dirs[fi] : spec.toward ? Math.atan2(spec.toward.x - P.x, spec.toward.z - P.z) : spec.dir != null ? spec.dir : foeSide(rt, P);
    fi++;
    let place = P;
    const f = row.fight, mk = (q) => waitTag({ name: q.name, list: q.list, ...(q.faction ? { faction: q.faction, flag: q.faction } : {}), from: boundedFrom(rt, spec, hideFrom(rt, place, d0 + (q.dir || 0), (d, alt) => (spec.fromAt ? spec.fromAt(rt, place, d) : foeFrom(rt, place, d, 30, 90, alt)), (q.list || []).reduce((a, e) => a + (e.n || 1), 0), !!spec.hideLevel, !!spec.fromAt)), seek: 70, ...(q.mass != null ? { mass: q.mass } : {}), ...(q.hunt ? { hunt: true } : {}), ...(q.noRout && !NOROUT_OFF ? { noRout: q.noRout } : {}), ...(q.capKeep ? { capKeep: q.capKeep } : {}), ...(spec.queue ? { queue: true } : {}), ...(spec.noGuard ? { noGuard: true } : {}), ...(spec.spawnVia ? { spawnVia: spec.spawnVia } : {}) }, spec);   // 続きの新手も指定どおり少しずつ立てる
    out.push(DP.fight({ at: () => { const p = spec.followPlayer ? (spec.followAt?.(rt, f) || rt.player.u.pos) : P; place = { x: p.x, z: p.z }; return place; }, title: f.title, sub: f.sub || '', obj: f.obj, max: f.max || spec.limit || 110, limit: f.limit || spec.limit || 100,
      say: f.say || [], foes: () => f.foes.map(mk), ...(spec.noRefill || f.noRefill ? { noRefill: true } : {}), ...(spec.timeoutWin || f.timeoutWin ? { timeoutWin: true } : {}), ...(spec.timeoutFlee || f.timeoutWin ? { timeoutFlee: true } : {}), ...(spec.timeoutDir ? { timeoutDir: spec.timeoutDir } : {}),   // spec.noRefill：寄せた組を崩せば済む段（新手を湧かせない・樫井 11/28）
      later: (f.later || []).map((w) => ({ t: w.t, say: w.say, ...(w.whenClear ? { whenClear: true } : {}), ...(w.clearNoPend ? { clearNoPend: true } : {}), ...(w.waitFew != null ? { waitFew: w.waitFew, waitMax: w.waitMax } : {}), foes: () => (w.foes || []).map(mk) })),
      reward: f.reward || f.title }));
    if (spec.hardLimit) out[out.length - 1].hardLimit = true;
    if (spec.wonFlee) out[out.length - 1].wonFlee = true;   // 12/27 クラウド三木：討ち減らして済んだ段も残りを崩して逃がす（b_depth の end）
    if (f.fin89) out[out.length - 1].fin89 = true;   // 12/27 23:40 UTC クラウド 有岡：fin89 を書いた続きの段は、寄せた組が皆崩れた時（と刻限）でだけ締める（k1489_task.js・書かない戦は前のまま）   // 12/27 クラウド三木：討ち減らして済んだ段も残りを崩して逃がす（b_depth の end）
    if (spec.quietWin) out[out.length - 1].quietWin = true;   // K1497（12/25 河田の持ち主）：続きの段の〔済〕の印を出さない（終いの段だけ下で外す）   // 12/12 クラウド 田野の持ち主：spec.followAt(rt, f)＝followPlayer の段の場所を本人の所でなく別の所にする（本人が塀の内に居る時の外の口など・持たない戦は今まで通り）   // 12/05 クラウド 雑賀の持ち主：上限を行軍の猶予で延ばさない（b_depth の s.hardLimit）
  }
  { const fs = out.filter((s) => s.kind === 'fight'); if (spec.quietWin && fs.length) fs[fs.length - 1].quietWin = false; }   // 終いの戦う段だけは〔済〕を出す
  // 12/25 07:40 UTC クラウド 信貴山の持ち主（K1497・kaito 12/06「何もしなくても段が進む」：信貴山の南口の後の三段が二十秒の刻切れで本人が一太刀も
  //   交える前に 388→408→428秒と進んだ・act bot 0637）：spec.killFirst（秒）＝本人がその段で一人討つまでは刻切れを killFirst 秒まで延ばす（六十秒を越えると
  //   K780 の負けに掛かるので六十秒より短く）。討てば元の刻限。持たない戦は今まで通り・?k1225kf=0 で前
  if (spec.killFirst && !(typeof location !== 'undefined' && /[?&]k1225kf=0\b/.test(location.search))) for (const s of out) {
    if (s.kind !== 'fight' || !s.tick) continue;
    const tick0 = s.tick;
    s.tick = function (rt, C, m, c, el, dt) {
      if (this._kfBase === undefined) this._kfBase = this.limit;
      const base = this._kfBase;
      if (Number.isFinite(base)) this.limit = (rt.stats?.kills || 0) - (C.k0 || 0) >= 1 ? base : Math.max(base, Math.min(spec.killFirst, el + 1));
      return tick0.call(this, rt, C, m, c, el, dt);
    };
  }
  // 12/26 11:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 1113-2 POSLOG：竹束の陣の後の『東から退く味方を追う真田の槍』が百二十m 東 (129,121) に立ち、
  //   killFirst の五十秒で歩き着く前に刻切れで東へ崩れて退き、needAct（saigo9/10）の待ちが本人の足元 (7,122) に「持ち場」の印を出したまま、
  //   本人は印の上に立ち敵は六十m より遠い＝本人にできる事が無いまま 628→1080秒の打ち切りで負けた）：spec.heldFar＝待ち（C.held）の間、
  //   段の敵が皆六十m より遠い（または崩れて逃げる）のが八秒続いたら、本人の働きを待たずに黙って次へ（討0 なら timeoutNoMark で〔済〕無し）。持たない戦は今まで通り・?k1226hf=0 で前
  if (spec.heldFar && !(typeof location !== 'undefined' && /[?&]k1226hf=0\b/.test(location.search))) for (const s of out) {
    if (s.kind !== 'fight' || !s.tick) continue;
    const tick3 = s.tick;
    s.tick = function (rt, C, m, c, el, dt) {
      const r = tick3.call(this, rt, C, m, c, el, dt);
      const u = rt.player?.u;
      if (C.held && !C.acted && u?.alive) {
        const near = (C.groups || []).some((g) => g && g.units?.some((x) => x.alive && !x.gone && !x.fleeing && Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z) < 60));
        C._hf = near ? 0 : (C._hf || 0) + dt;
        if (C._hf >= 8) C.acted = true;
      }
      return r;
    };
  }
  // 12/25 17:00 UTC クラウド 設楽原の持ち主（K1497・act bot --mobile 1648 三本：続きの段『鳶ヶ巣山から落ちる武田方を止めよ』で本人の討ち0のまま、
  //   十六人のうち十人を味方が討ち、本人は組の二十五m 内に居た秒〔b_depth.js depthDid の nearT〕が段の半分に届いて済んだ）：spec.nearKill＝本人がその段で一人討つまでは
  //   「近くに居た秒」を達成に数えない（討てば今まで通り）。刻切れの扱いは killFirst と同じ。持たない戦は今まで通り・?k1225nk=0 で前
  if (spec.nearKill && !(typeof location !== 'undefined' && /[?&]k1225nk=0\b/.test(location.search))) for (const s of out) {
    if (s.kind !== 'fight' || !s.tick) continue;
    const tick1 = s.tick;
    s.tick = function (rt, C, m, c, el, dt) {
      const r = tick1.call(this, rt, C, m, c, el, dt);
      if (C.k0 != null && (rt.stats?.kills || 0) - C.k0 < 1 && C.nearT) C.nearT = 0;
      // 12/25 18:10 UTC 設楽原の持ち主（act bot --mobile 1748 POSLOG：鳶ヶ巣山の落人を味方が皆討ち、本人は討0 のまま持ち場のピンに十秒立って〔済〕＝657→674秒）：
      //   段の組が尽きて本人が討0 の時は、場に立つ十秒（b_depth.js の clearT）で済ませず、刻切れと同じく〔済〕無しで黙って次へ（timeoutNoMark）。?k1225nkc=0 で前
      if (C.k0 != null && (rt.stats?.kills || 0) - C.k0 < 1 && C.clearT > 0 && el < 58 && !(typeof location !== 'undefined' && /[?&]k1225nkc=0\b/.test(location.search))) { C.clearT = 0; C.timeout = true; return true; }
      return r;
    };
  }
  // 12/25 10:40 UTC クラウド t07（K1497「走っただけでミッションクリア」）：spec.timeoutNoMark＝timeoutWin の刻切れで済んだ段のうち、本人がその段で一人も討っていない時は〔済〕の印を出さず札を黙って外す（持たない戦は今まで通り・?k1225tnm=0 で前）
  if (spec.timeoutNoMark && !(typeof location !== 'undefined' && /[?&]k1225tnm=0\b/.test(location.search))) for (const s of out) {
    if (s.kind !== 'fight' || !s.end) continue;
    const end0 = s.end;
    s.end = function (rt, C, m, ctx) {
      if (!C.timeout || C.k0 == null || (rt.stats?.kills || 0) - C.k0 >= 1) return end0.call(this, rt, C, m, ctx);
      const od = rt.objDone; rt.objDone = function (id, ...r) { return id === 'dp' ? rt.objRemove(id) : od.call(this, id, ...r); };
      try { return end0.call(this, rt, C, m, ctx); } finally { rt.objDone = od; }
    };
  }
  // 12/26 06:05 UTC クラウド 真田丸の一時間の持ち主（K1497・act bot --mobile 0547：竹束の陣の後の『追う真田の槍』が十秒・『人足狙いの鉄砲組』が十三秒で
  //   味方に崩されて済んだ）：spec.npcTake（0〜1）＝続きの段の敵の組は、本人でない兵の刃をその倍に（鳥取・河田・佐和山と同じ共通の npcTakeMult）。
  //   本人の刃・本人が受ける刃・敵の数と強さ・描く物は同じ。段が済んだら外す。持たない戦は今まで通り・?k1226nt=0 で前
  if (spec.npcTake != null && !(typeof location !== 'undefined' && /[?&]k1226nt=0\b/.test(location.search))) for (const s of out) {
    if (s.kind !== 'fight' || !s.tick) continue;
    const tick2 = s.tick;
    s.tick = function (rt, C, m, c, el, dt) {
      for (const g of C.groups || []) if (g && g.team === 1 && g._k1226nt !== true) { g._k1226nt = true; g.npcTakeMult = spec.npcTake; }
      const r = tick2.call(this, rt, C, m, c, el, dt);
      if (r) for (const g of C.groups || []) if (g && g._k1226nt === true) { g._k1226nt = false; g.npcTakeMult = null; }
      return r;
    };
  }
  // 12/05 13:50 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：spec.endBy（戦の秒）＝続きの段をこの秒までに収める。段の刻限を残りの秒に詰め、残りが short 秒を切れば
  //   その段と休みを飛ばして締める（本人が早く進めば十任務のまま、⑤が長引いた回だけ続きの段を減らす）。持たない戦は今まで通り
  if (spec.endBy) for (const s of out) {
    const lim0 = s.limit, max0 = s.max, short = spec.endShort || 15;
    s.skip = function (rt) {
      const left = spec.endBy - rt.t;
      if (left < short + (this.kind === 'rest' ? 3 : 0)) return true;
      if (this.kind === 'fight') { this.limit = Math.min(lim0 ?? left, left); this.max = Math.min(max0 ?? left, left); }
      return false;
    };
  }
  return out;
}

// K153 の試し（12/05 司令塔「続きの段の湧かせる関数を probe から直に呼んで、湧く位置が画面の中かを数える」）：戦の今の所・今のカメラで、
//   spec の続きの段の全部の組（初めの組・後の寄せ）の出所を、本当に立てる時と同じ選び（hideFrom）で選び、見えた人数を返す。兵は立てない・ゲームの作りは変えない
export function k153Probe(rt, spec) {
  const P = rt.player?.u?.pos; if (!P || !spec) return null;
  const keep = rt.flags._k153t; rt.flags._k153t = null;
  let fi = 0, wait = 0;
  for (const row of spec.rows) {
    if (!row.fight) continue;
    const d0 = spec.dirs?.[fi] != null ? spec.dirs[fi] : spec.toward ? Math.atan2(spec.toward.x - P.x, spec.toward.z - P.z) : spec.dir != null ? spec.dir : foeSide(rt, P);
    fi++;
    const place = { x: P.x, z: P.z };
    for (const q of [...row.fight.foes, ...(row.fight.later || []).flatMap((w) => w.foes || [])]) {
      const n = (q.list || []).reduce((a, e) => a + (e.n || 1), 0);
      const f = hideFrom(rt, place, d0 + (q.dir || 0), (d, alt) => (spec.fromAt ? spec.fromAt(rt, place, d) : foeFrom(rt, place, d, 30, 90, alt)), n, !!spec.hideLevel, !!spec.fromAt);
      if (f?._k153wait) wait += n;
    }
  }
  const T = rt.flags._k153t || { calls: 0, n: 0, see0: 0, see1: 0 }; rt.flags._k153t = keep;
  return { ...T, wait };
}

// saigo9（12/25）：spec.needAct＝刻限が一分未満の最後の斬り合いで、本人が何もしなくても刻が来て勝ちになると流して確かめた戦の印。
//   最後の斬り合いの段にだけ渡し、b_depth.js が本人が何かするまで刻限が来ても進めずに待つ（途中の段・印の無い戦は前のまま）
function needAct(spec, steps) {
  if (spec.remake) steps = spec.remake(steps, DP);   // 12/31 K1756-90：続きの段の作りを組んだ後に替える戦の口（信貴山 shigisan/tsuzuki.js。書かない戦は同じ）
  if (spec.needAct) { const s = steps.filter((x) => x.kind === 'fight').pop(); if (s) s.needAct = true; }
  return steps;
}

export function moreSteps(def, spec) {
  if (!def || !spec || def._k652more) return;
  def._k652more = true;
  def._k153spec = spec;   // K153 の試し（k153Probe）が戦ごとの続きの段の表を読む
  // spec.key：段を足す口（既定は win。真田丸は win が毎コマの位置の条件なので、条件の後の締め winEnd に足す）
  // spec.only(rt)：偽なら足さない（前田編の真田丸は徳川編の作りを写して使う）
  const key = spec.key || 'win';
  const win0 = def[key];
  const ctxOf = () => ({ faction: spec.faction, flag: spec.flag || spec.faction, look: spec.look, friends: friendsNear, scale: 1, backing: spec.backing ?? false, fixedSpawn: true, dmg: spec.dmg ?? 0.22, botSeek: 40, restHp: 1,
    // 12/19 クラウド今福の持ち主：spec.aidBorn を書いた戦だけ援けをその所に組む（b_depth の ctx.aidBorn・書かない戦は同じ）
    // 12/05 クラウド 鳥取の持ち主：spec.aid（味方の援けの組）を持つ戦だけ、段の場所へ味方の組を付ける（持たない戦は今まで通り。b_depth.js aidNow）
    ...(spec.aid ? { aid: spec.aid, aidFrom: spec.aidFrom, aidBacking: false, ...(spec.aid.aidKeep ? { aidKeep: spec.aid.aidKeep } : {}), ...(spec.aidBorn ? { aidBorn: spec.aidBorn } : {}) } : {}),
    // 12/23 クラウド今福の持ち主：spec.foeBorn を書いた戦だけ続きの段の寄せをその所に組む（b_depth の ctx.foeBorn＝共通の隠しに掛けず行軍させる・書かない戦は同じ）
    ...(spec.foeBorn ? { foeBorn: spec.foeBorn } : {}) });
  // 12/31 雲JP26（K1756-121 木津川口『幟は6秒で終わる』・紙 docs/specs/k1756_121_nobori_1231.md）：spec.earlyFirst を書いた戦だけ、続きの段の頭の n 段を
  //   勝ちの前（戦が自分で呼ぶ時）に先に流す口。流した分は勝ちの後の続きから外す（兵・段の数は同じ・順だけ）。書かない戦は口が無く今まで通り
  if (spec.earlyFirst) def._k652early = (rt, P, n) => {
    const F = rt.flags;
    if (F.k652m || F._k652early || rt.over || F.ending || rt.def?.sideFlip || (spec.only && !spec.only(rt)) || !rt.player?.u?.alive) return false;
    F.k652m = 'on'; F._k652early = n;
    depthStart(rt, ctxOf(), build(rt, spec, P, true).slice(0, n), () => { F.k652m = null; const q = rt.objectives?.find((x) => x.id === 'dp'); if (q && rt.after) rt.after(3, () => { if (rt.objectives?.includes(q)) rt.objectives = rt.objectives.filter((x) => x !== q); }); else rt.objRemove?.('dp'); });
    return true;
  };
  def[key] = function (rt, ...a) {
    const F = rt.flags;
    if (F.k652m === 'done' || rt.over || rt.def?.sideFlip || (spec.only && !spec.only(rt))) return win0.call(this, rt, ...a);   // K661：側を入れ替えた他家の戦（c15 八尾）は徳川の本人の続きの段を出さない
    if (F.k652m === 'on' || F.ending) return;
    const P0 = rt.player?.u?.pos;
    if (!P0 || !rt.player.u.alive) return win0.call(this, rt, ...a);
    F.k652m = 'on';
    // spec.placeAt(rt)：続きの段の場所を本人の今の所でなく決まった所にする（岩村：使者を送った柵の内の本陣でなく、柵の口の外の麓の道）
    const P = spec.placeAt?.(rt) || { x: P0.x, z: P0.z };
    const self = this;
    // 元の戦の敵は勝った所で退く（元の win と同じ）。続きの段は新しく寄せる組だけ（残った組が本人に重ならない）
    // 前に立って待つ備（depth_reserve）は、続きの段の寄せに起こさない（本人の周りに数が重なって倒れた・樫井）
    if (F._dr?.E) F._dr.E.length = 0;
    // 後ろの控え（backOf）は踏み込むと本物の兵に替わり、本人の周りに重なって倒れた（樫井）ので、既定は付けない（backing: false）
    if (spec.onStart) spec.onStart(rt);
    else if (spec.calm !== false) for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed && !g.keepOnWin) {   // 11/29 クラウド紀州：keepOnWin の組（太田の開城の使者）は逃がさない
      // 舟や櫓の上に据えた兵（perch）だけの組は、逃げの下知で足場から堤へ一息に飛んだ（今福 11/28 act bot：舟の鉄砲が 9m）。足場に留め、撃つのを止める
      if (g.units.every((u) => !u.alive || u.perch)) { g.focus = null; g.order = 'hold'; g.fire = false; g.noEngage = true; continue; }
      g.noRout = false; g.focus = null; g.order = 'flee'; g.routed = true; g.morale = 0;
      // 12/05 クラウド 越前一向の持ち主（act bot 携帯 0609〜0625 奥の院 357〜365秒「崩れた部隊が、また戦っている」★：描かずの罠で、ここで崩れと立てた組の
      //   四〜八人が背を向ける順（routIn）を持たず本人を狙い続けていた）：崩れと立てたその場で兵に背を向ける順を付け、相手を外す（army_groups.js routStep）
      rt.army.routStep?.(g, 0);
    }
    depthStart(rt, ctxOf(),
      needAct(spec, F._k652early ? build(rt, spec, P).slice(F._k652early) : build(rt, spec, P)), () => { F.k652m = 'done';
        // 12/26 22:10 UTC クラウド今福の一時間の持ち主（act --mobile 1403・1409・1415・2021：続きの段の最後『木村への後詰』を本人が討って済んでも〔済〕が出ず、
        //   次の締めの札へ替わった）：根＝最後の段の objDone の同じコマに、ここの objRemove('dp') が済の行を消していた。済の行は三秒残してから外す
        //   （その行そのものだけ・次の札は消さない・続きの段を持つ戦の共通・?k1226lm=0 で前）
        const q = K1226LM_OFF ? null : rt.objectives?.find((x) => x.id === 'dp' && x.state === 'done');
        if (q && rt.after) { rt.after(3, () => { if (rt.objectives?.includes(q)) rt.objectives = rt.objectives.filter((x) => x !== q); }); const tm = rt.timers?.[rt.timers.length - 1]; if (tm) tm.keepEp = true; } else rt.objRemove?.('dp');
        def[key].call(self, rt, ...a); });
  };
  const up0 = def.update;
  def.update = function (rt, dt) {
    const r = up0 ? up0.call(this, rt, dt) : undefined;
    if (rt.flags.k652m === 'on' && !spec.ownTick && !rt.over) depthTick(rt, dt);
    // 続きの段の間に、元の戦の仕組み（布陣の備・控え・本人へ向ける組）が起こした敵の組は、本人の六十歩内に来たら退かせる（樫井：豊臣の先手の備が重なって倒れた）
    const F = rt.flags;
    if (F.k652m === 'on' && spec.calm !== false && (F._k652T = (F._k652T || 0) - dt) <= 0) {
      F._k652T = 1;
      const mine = F._k652g || (F._k652g = new Set());
      for (const g of F.dp?.cur?.groups || []) mine.add(g);
      // 12/25 16時 UTC クラウド紀州：spec.takeNonPlayer を書いた戦だけ、続きの段の寄せの兵が本人でない者から受ける傷をその割に（共通の u.takeNonPlayer・書かない戦は同じ）
      if (spec.takeNonPlayer != null) for (const g of F.dp?.cur?.groups || []) for (const u of g.units || []) if (u.takeNonPlayer == null) u.takeNonPlayer = spec.takeNonPlayer;
      const P = rt.player?.u?.pos;
      if (P) for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.count || g.routed || g.keepOnWin || mine.has(g) || !g.center) continue;
        const c = g.center();
        if (Math.hypot(c.x - P.x, c.z - P.z) >= 60) continue;
        // 舟や櫓の上の兵だけの組は逃げの下知で崩れたまま足場で撃ち続けた（今福 11/28 09:42 act bot 576秒「崩れた部隊が、また戦っている」櫓の守り・舟の鉄砲 ★7）。始めの退きと同じく足場に留めて撃つのを止める
        if (g.units.every((u) => !u.alive || u.perch)) { if (!g.noEngage) { g.focus = null; g.order = 'hold'; g.fire = false; g.noEngage = true; for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; } } continue; }
        { g.noRout = false; g.noEngage = true; g.focus = null; g.order = 'flee'; g.routed = true; g.morale = 0; delete g.dmgMultPlayer; rt.army.routStep?.(g, 0); }
      }
    }
    return r;
  };
  // 戦ごとの bot の頭（段を自分で見る戦）は、足した段の間は段の的へ
  if (def.botBrain) {
    const bb0 = def.botBrain;
    def.botBrain = function (b, inp, o) {
      // 12/13 00:25 UTC クラウド 田野の持ち主：戦の頭が段の間も自分で depthBot を呼ぶ戦（def.botOwnMore）は素通りさせない
      //   （田野の陣幕の内の詰まりの逃げ道が続きの段の間に一度も呼ばれず、act bot 三本に一本〔失〕だった）
      if (b.flags.k652m === 'on' && b.flags.dp?.on && !def.botOwnMore) { inp.quickCmd = null; depthBot(b, inp, o.goTo); return; }
      return bb0.call(this, b, inp, o);
    };
  }
  if (isEn() && spec.en) addEn(spec.en);
}

// ---------------- 戦ごとの続きの段（史実の流れ） ----------------
export const MORE = {
  // 河田・米野（1600/8/22）：新加納の後、川手の閻魔堂にいた織田秀信は岐阜城へ退いた。退く本陣の殿と、岐阜から出た後詰を払う
  // 11/28 14:40 UTC クラウド 河田の持ち主（K582・K652 一戦十分）：続きの段六つが毎回百秒の上限まで延び、act bot 1016秒（17分）→ 上限を45秒に（八尾・佐和山と同じ）
  // 11/28 21:00 UTC クラウド 河田の持ち主（K582）：act bot 3本で閻魔堂の殿が3本とも・後詰・町口・渡し場が一本に一度〔失〕＝寄せた組を崩しても決めの四十人に届くまで新手が湧き、45秒で崩しきれない → 鴫野・道明寺・今福と同じく湧きを止める（noRefill）
  k02_kawada: { faction: 'oda', flag: 'oda', dir: Math.PI, ownTick: true, noRefill: true, spawnMargin: 20, limit: 45, rows: [
    { rest: [['池田照政', '中納言は閻魔堂の本陣を払うたぞ。殿が道を塞いでおる']] },
    { fight: { limit: 150, max: 150, title: '閻魔堂の殿', sub: '岐阜へ退く秀信の本陣の後ろ', obj: '岐阜へ退く秀信の本陣の殿を追い払え',
      say: [['秀信の旗本', '殿様を城へお入れするまで、ここは退かぬ！']],
      // 11/28 19:55 UTC クラウド 河田の持ち主（K582）：act bot 2本とも〔失〕（殿が遠くで味方と組み合い本人へ来ない）→ 木津・今福と同じく本人へ向ける hunt。それでも2本とも〔失〕（二十七人の六割を45秒で崩せない）→ この段だけ60秒（道明寺の煙の中の殿と同じ）
      foes: [{ name: '秀信の旗本の殿', list: [S(2), A(10), G(3)], hunt: true }],
      later: [{ t: 15, say: ['浅野の侍', '左の田の畦からも来るぞ！'], foes: [{ name: '閻魔堂の槍組', list: [S(2), A(10)], dir: 0.7, hunt: true }] }] } },   // 11/28 21:05 UTC クラウド 河田の持ち主（K582）：湧き止め（noRefill）と hunt の後も act bot 2本に1本〔失〕（殿二十七人と畦の槍組十二人を60秒で崩しきれない）→ 畦の槍組を15秒に早め、この段だけ75秒（鴫野と同じ）
    { rest: [['浅野幸長', '息を継げ。岐阜の方から鬨の声じゃ']] },
    // 後から来る鉄砲組にも戦う時間を残し、刻限だけで失敗しにくくする。
    { fight: { limit: 150, max: 150, title: '岐阜の後詰', sub: '城から出た織田の新手', obj: '岐阜の城から出た新手を押し返せ',
      say: [['織田の侍', '米野の仇じゃ。東の者を川へ追い落とせ！']],
      foes: [{ name: '岐阜の後詰', list: [S(2), A(12)], hunt: true }],
      later: [{ t: 20, say: ['一柳直盛', '新手の鉄砲じゃ。散って間を詰めよ'], foes: [{ name: '後詰の鉄砲組', list: [S(1), A(4), G(5)], dir: -0.6, hunt: true }] }] } },   // 11/28 21:10 UTC クラウド 河田の持ち主（K582）：act bot 2本に1本〔失〕（35秒に出た鉄砲組が離れて撃ち、45秒で崩しきれない）→ 鉄砲組を20秒に早め、二組とも本人へ向ける
  ], en: [
    ['中納言は閻魔堂の本陣を払うたぞ。殿が道を塞いでおる', 'Lord Hidenobu has left his camp at Enmado. His rearguard blocks the road.'],
    ['閻魔堂の殿', 'Enmado rearguard'], ['岐阜へ退く秀信の本陣の後ろ', "Behind Hidenobu's camp, falling back to Gifu"],
    ['岐阜へ退く秀信の本陣の殿を追い払え', "Drive off the rearguard of Hidenobu's retreating camp"],
    ['殿様を城へお入れするまで、ここは退かぬ！', 'We will not fall back until our lord is inside the castle!'],
    ['秀信の旗本の殿', "Hidenobu's guard rearguard"], ['閻魔堂の槍組', 'Enmado spearmen'],
    ['左の田の畦からも来るぞ！', 'More coming along the paddy banks on the left!'],
    ['息を継げ。岐阜の方から鬨の声じゃ', 'Catch your breath. War cries from the direction of Gifu.'],
    ['岐阜の後詰', 'Gifu relief force'], ['城から出た織田の新手', 'Fresh Oda troops out of the castle'],
    ['岐阜の城から出た新手を押し返せ', 'Push back the fresh troops from Gifu Castle'],
    ['米野の仇じゃ。東の者を川へ追い落とせ！', 'Revenge for Yoneno! Drive the Eastern men into the river!'],
    ['新手の鉄砲じゃ。散って間を詰めよ', 'Fresh guns. Spread out and close the distance.'], ['後詰の鉄砲組', 'Relief gunners'],
  ] },
  // 岐阜城（1600/8/23）：本丸の門の旗本が崩れても、降りを肯んぜぬ城兵が残り、瑞龍寺山から落ちた石田の加勢が麓へ退いた。
  // 11/28 14:05 UTC クラウド岐阜城：続きの段は秀信が降る場面（win）の前に入るので、始めの台詞を「中納言は降った」から「本丸の門の旗本は崩れた」へ（降る場面が後で出て話が前後した）
  // 11/28 クラウド岐阜城（act bot --mobile 839秒：続きの段で本人が本丸 (2,0) から東の (113,-13) へ向かって進めず★★）：向きを書かないと、裏門の外へ退いた城方の真ん中＝東の崖の向きに敵が出た。
  //   二の丸の残兵は二の丸の西（来た道）、石田の加勢は瑞龍寺山の側（西南西）から出す
  // 11/28 17:50 UTC クラウド岐阜城（act bot --mobile 955秒：続きの段「二の丸の門」で印に着いて6秒なにも起きない★★・段が済まずに刻限）：dirs が二つだけで、
  //   tokugawa_more2.js で足した四つの段（七曲りの坂・水の手の門・二の丸の門・浅瀬の殿）は向き無し＝敵の真ん中（東の崖の側）へ出ていた。足した段にも西の側の向きを書く
  // 12/05 09:10 UTC クラウド岐阜城（せっかち bot --mobile 0858：⑤の勝ちが300秒、続きの段五つが68・68・38・20・71秒＋で一戦が十分に届き切り上げ〔失〕）：
  //   上田・鴫野・信貴山と同じく、一段四十秒の刻で残りは崩れて退き済み（09:20 五十→四十・山の上なので歩かせず逃がす timeoutFlee）。段の数と敵の数・強さは変えない
  k03_gifu: { faction: 'oda', flag: 'oda', limit: 40, timeoutWin: true, timeoutFlee: true, dirs: [-Math.PI / 2, -1.2, -1.0, -1.9, -Math.PI / 2, -1.3],
    //   同じく（1749 の2本：二の丸の門の敵が本人の七十歩西＝山の斜面 (-109,-5) に出て「歩けず」登って来ない）：出所は本人から二十五〜五十歩、山上の曲輪の内（x −68〜8）に限る
    // 続きの段の始まりの位置は固定されるため、前の敵を追って移動した後もそこを基準にすると門兵が遠い曲輪に現れる。
    // 寄せ手が出る時の本人を基準にし、山上の曲輪の範囲を守る。
    fromAt: (rt, P, d) => { const q = foeFrom(rt, rt.player?.u?.pos || P, d, 25, 50); return q.x < -68 || q.x > 8 ? { x: Math.max(-68, Math.min(8, q.x)), z: 0 } : q; },
    rows: [
    { rest: [['池田輝政', '本丸の門の旗本は崩れた。だが二の丸の櫓に、まだ降りを聞かぬ者がおる']] },
    { fight: { title: '降りを聞かぬ城兵', sub: '二の丸の櫓から討って出る', obj: '降りを聞かぬ城兵を追い払え',
      say: [['城方の侍', '本丸へは寄せさせぬ。信長公の城じゃ！']],
      foes: [{ name: '二の丸の残兵', list: [S(2), A(8), G(2)] }],
      later: [{ t: 30, say: ['池田長吉', '櫓の下からも来るぞ。囲まれるな'], foes: [{ name: '櫓の下の槍組', list: [S(2), A(8)], dir: 0.8 }] }] } },
    { rest: [['浅野幸長', '瑞龍寺山の石田の加勢が、麓を抜けて大垣へ逃げる']] },
    { fight: { title: '石田の加勢', sub: '瑞龍寺山から落ちた西軍', obj: '瑞龍寺山から落ちた石田の加勢を討て',
      say: [['石田の侍', '大垣へ戻るのじゃ。道を開けい！']],
      foes: [{ name: '石田の加勢', list: [S(2), A(12)], dir: -0.5 }],
      later: [{ t: 35, say: ['足軽', '後ろの組が鉄砲を構えたぞ！'], foes: [{ name: '加勢の鉄砲組', list: [S(1), A(4), G(4)], dir: 0.4 }] }] } },
  ], en: [
    ['本丸の門の旗本は崩れた。だが二の丸の櫓に、まだ降りを聞かぬ者がおる', 'The guard at the keep gate has broken. But men in the second bailey tower refuse to yield.'],
    ['降りを聞かぬ城兵', 'Holdouts'], ['二の丸の櫓から討って出る', 'Sallying from the second bailey tower'],
    ['降りを聞かぬ城兵を追い払え', 'Drive off the holdouts who refuse to surrender'],
    ['本丸へは寄せさせぬ。信長公の城じゃ！', "You won't reach the keep. This is Lord Nobunaga's castle!"],
    ['二の丸の残兵', 'Second bailey holdouts'], ['櫓の下の槍組', 'Spearmen below the tower'],
    ['櫓の下からも来るぞ。囲まれるな', "More from below the tower. Don't get surrounded."],
    ['瑞龍寺山の石田の加勢が、麓を抜けて大垣へ逃げる', "Ishida's men from Zuiryuji Hill are fleeing past the foot of the hill to Ogaki."],
    ['石田の加勢', "Ishida's reinforcements"], ['瑞龍寺山から落ちた西軍', 'Western men driven from Zuiryuji Hill'],
    ['瑞龍寺山から落ちた石田の加勢を討て', "Cut down Ishida's men fleeing Zuiryuji Hill"],
    ['大垣へ戻るのじゃ。道を開けい！', 'Back to Ogaki. Clear the way!'], ['加勢の鉄砲組', 'Reinforcement gunners'],
    ['後ろの組が鉄砲を構えたぞ！', 'The rear squad is raising guns!'],
  ] },
  // 杭瀬川（1600/9/14）：伏兵に崩れた東軍が陣へ戻ると、島左近と明石全登の手が陣の前まで追って来た（家康が本多・井伊を出して引かせた）
  // 寄せた追手を崩した後に新手を繰り返すと、退き口の四つの戦いがそれぞれ刻限まで続く。
  // 決められた追手と後から来る組は残し、それらを退けたら次へ進む。
  // 前の追手を追って陣から離れても、次の追手は現在地の近くから現れる。
  // 12/05 クラウド 杭瀬川の持ち主（act bot 0437・0440・0447：続きの段の六つの間ずっと命100・「ちょっと簡単すぎる。もっと強い奴と斬り合いたい」）：
  //   続きの段の追手の刃を既定の 0.22 から 0.34 に（陣の前まで追って来た明石・左近の手は伏兵の段と同じ精兵。段の間の息継ぎで命は戻る）
  // 12/05 08:10 UTC 同じ持ち主（act bot --mobile 0807：蒲生備中の殿の段 518〜540秒に殿の鉄砲 27 の三発で倒れ失敗・三本に一本）：0.34→0.30（命100のままには戻らない程度）
  k04_kuisegawa: { faction: 'ukita', flag: 'ukita', noRefill: true, followPlayer: true, dmg: 0.30,
    // 見えない出所の再探索後も兵の移動範囲に収める。
    clampFrom: (rt, p) => { const lim = Math.min(rt.def?.moveLim || 176, rt.world?.half || 250) - 16; return { x: Math.max(-lim, Math.min(lim, p.x)), z: Math.max(-lim, Math.min(lim, p.z)) }; },
    // 隊列の幅と退く余地を残し、戦場の端に新手を置かない。
    fromAt: (rt, p, d) => { const q = foeFrom(rt, p, d), lim = (rt.world?.def?.moveLim || 248) - 28; return { x: Math.max(-lim, Math.min(lim, q.x)), z: Math.max(-lim, Math.min(lim, q.z)) }; }, rows: [   // 12/09 クラウドせ K834：広げた戦場の端に合わせる（前は ±220 固定＝moveLim 248−28）
    { rest: [['有馬豊氏', '陣の柵を固めよ。明石の手がまだ追うて来る']] },
    { fight: { title: '陣の前の追手', sub: '明石全登の手が陣の柵へ寄せる', obj: '陣の前まで追って来た明石の手を払え',
      say: [['明石の侍', '逃げる者を陣ごと崩せ！']],
      foes: [{ name: '明石の追手', list: [S(2), A(10)] }],
      later: [{ t: 30, say: ['中村の侍', '葦の方からも来るぞ！'], foes: [{ name: '明石の槍組', list: [S(2), A(10)], dir: 0.7 }] }] } },
    { rest: [['有馬豊氏', '息を継げ。島左近の旗が川を越えたぞ']] },
    { fight: { title: '島左近の押し', sub: '左近の旗本が最後に押して来る', obj: '押して来る島左近の旗本を押し返せ',
      say: [['島左近の侍', '内府の陣の前で、もう一度鬨を上げよ！']],
      foes: [{ name: '左近の旗本の先手', list: [S(2), A(10)], faction: 'ishida' }],
      later: [{ t: 30, say: ['有馬の侍', '鉄砲を並べて来た。間を詰めよ！'], foes: [{ name: '左近の鉄砲組', list: [S(1), A(4), G(5)], dir: -0.6, faction: 'ishida' }] },
        // 伝令だけの待ちが敵を退けた後も七十秒まで段を止めないよう、鉄砲組の到来に続けて知らせる。
        { t: 35, say: ['使番', '内府様の下知！　本多・井伊が出る。もう少し持ちこたえよ'], foes: [] }] } },
    { rest: [['井伊直政', '本多と我らが出た。左近は大垣へ引くぞ。殿を叩け']] },
    { fight: { title: '大垣へ引く殿', sub: '明石の殿が川の向こうで踏みとどまる', obj: '引き揚げる明石の殿を追い散らせ',
      say: [['明石の侍', '左近殿を先に退かせよ。ここは我らが持つ！']],
      foes: [{ name: '明石の殿', list: [S(2), A(8), G(3)], faction: 'ukita' }],
      later: [{ t: 35, say: ['井伊の侍', '赤備えが出たぞ。逃がすな！'], foes: [{ name: '殿の後ろの槍組', list: [S(1), A(8)], dir: 0.5, faction: 'ukita' }] }] } },
  ], en: [
    ['陣の柵を固めよ。明石の手がまだ追うて来る', "Secure the camp fence. Akashi's men are still coming."],
    ['陣の前の追手', 'Pursuers at the camp'], ['明石全登の手が陣の柵へ寄せる', "Akashi Takenori's men press on the camp fence"],
    ['陣の前まで追って来た明石の手を払え', "Drive off Akashi's men who chased you to the camp"],
    ['逃げる者を陣ごと崩せ！', 'Break the runners, camp and all!'], ['明石の追手', "Akashi's pursuers"], ['明石の槍組', "Akashi's spearmen"],
    ['葦の方からも来るぞ！', 'More from the reeds!'],
    ['息を継げ。島左近の旗が川を越えたぞ', "Catch your breath. Shima Sakon's banners have crossed the river."],
    ['島左近の押し', "Shima Sakon's push"], ['左近の旗本が最後に押して来る', "Sakon's guards make a last push"],
    ['押して来る島左近の旗本を押し返せ', "Push back Shima Sakon's guards"],
    ['内府の陣の前で、もう一度鬨を上げよ！', "Raise the war cry once more before the Lord's camp!"],
    ['左近の旗本の先手', "Sakon's guard vanguard"], ['左近の鉄砲組', "Sakon's gunners"],
    ['鉄砲を並べて来た。間を詰めよ！', 'They are lining up guns. Close in!'],
    ['内府様の下知！　本多・井伊が出る。もう少し持ちこたえよ', "Orders from the Lord! Honda and Ii are coming out. Hold a little longer."],
    ['本多と我らが出た。左近は大垣へ引くぞ。殿を叩け', 'Honda and we have sallied. Sakon is falling back to Ogaki. Strike the rearguard.'],
    ['大垣へ引く殿', 'Rearguard falling back to Ogaki'], ['明石の殿が川の向こうで踏みとどまる', "Akashi's rearguard holds across the river"],
    ['引き揚げる明石の殿を追い散らせ', "Scatter Akashi's retreating rearguard"],
    ['左近殿を先に退かせよ。ここは我らが持つ！', 'Let Lord Sakon withdraw first. We hold here!'],
    ['明石の殿', "Akashi's rearguard"], ['殿の後ろの槍組', 'Spearmen behind the rearguard'],
    ['赤備えが出たぞ。逃がすな！', 'The red-armored Ii are out. Do not let them escape!'],
  ] },
  // 第二次上田（1600/9）：退く徳川勢を、真田は神川の岸まで追い、虚空蔵山の方の伏兵が本陣の横を突いた
  // 11/28 07:55 UTC クラウド 上田の持ち主（K582 一戦4〜7分）：K674 の続きの三段が一段60〜77秒で act bot 658秒・二段が刻限の失→木津・樫井と同じく一段18秒まで
  // 11/29 10:05 UTC クラウド 上田の持ち主（K582 戦略家 bot --mobile 461秒「林の伏兵」十一人が刻切れの後に百歩先へ歩いて退く下知のまま町屋の東 (86,-64) で一点に重なった）：信貴山と同じく、刻切れの残りの組は崩れて逃げる（timeoutFlee）
  // 岸の追手が遠くへ出た時も、本人が迎え撃って持ち場へ戻る時間を残す。
  // 続きの各段は、その段が始まった時の本人の位置を持ち場にする。前の伏兵を追って離れた後も、最初の岸へ戻らせない。
  k05_ueda: { faction: 'toyotomi', flag: 'sanada1600', followPlayer: true, noRefill: true, limit: 45, timeoutWin: true, timeoutFlee: true, look: (list) => list.map((q) => ({ ...q, o: { flag: 'sanada1600', mon: 'sanada', armor: 0x221e1b, ...(q.o || {}) } })), rows: [
    { rest: [['大久保忠隣', '真田の追手が神川の岸まで来る。兵をまとめて受けよ']] },
    { fight: { title: '神川の岸の追手', sub: '信繁の手が退く者を追う', obj: '神川の岸まで追って来た真田の手を払え',
      say: [['真田の侍', '退く者の背を討て。六文銭の旗を見せよ！']],
      foes: [{ name: '信繁の追手', list: [S(2), A(10)], hunt: true }],
      later: [{ t: 8, say: ['徳川の足軽', '町屋の陰からも来るぞ！'], foes: [{ name: '町屋の伏兵', list: [S(2), A(8), G(2)], dir: 0.8, hunt: true }] }] } },
    { rest: [['榊原康政', '北の林に旗が動いた。虚空蔵山の伏兵じゃ']] },
    { fight: { limit: 90, title: '北の林の伏兵', sub: '虚空蔵山の方から本陣の横を突く', obj: '本陣の横を突く真田の伏兵を防げ',
      say: [['真田の侍', '今じゃ。徳川の横腹を突け！']],
      foes: [{ name: '林の伏兵', list: [S(2), A(12)], dir: -0.9, hunt: true }],
      later: [{ t: 8, say: ['大久保忠隣', '鉄砲の伏せもおる。散って寄れ'], foes: [{ name: '林の鉄砲組', list: [S(1), A(4), G(4)], dir: -0.4, hunt: true }] }] } },
  ], en: [
    ['真田の追手が神川の岸まで来る。兵をまとめて受けよ', "Sanada's pursuers are reaching the Kangawa bank. Gather the men and hold."],
    ['神川の岸の追手', 'Pursuers at the Kangawa bank'], ['信繁の手が退く者を追う', "Nobushige's men chase the retreat"],
    ['神川の岸まで追って来た真田の手を払え', "Drive off the Sanada men chasing to the Kangawa bank"],
    ['退く者の背を討て。六文銭の旗を見せよ！', 'Strike their backs. Show them the six coins!'],
    ['信繁の追手', "Nobushige's pursuers"], ['町屋の伏兵', 'Ambush in the town'], ['町屋の陰からも来るぞ！', 'More from behind the houses!'],
    ['北の林に旗が動いた。虚空蔵山の伏兵じゃ', 'Banners moving in the north woods. An ambush from Kokuzo Hill!'],
    ['北の林の伏兵', 'Ambush from the north woods'], ['虚空蔵山の方から本陣の横を突く', 'Striking the main camp flank from Kokuzo Hill'],
    ['本陣の横を突く真田の伏兵を防げ', 'Stop the Sanada ambush hitting the camp flank'],
    ['今じゃ。徳川の横腹を突け！', "Now! Hit the Tokugawa flank!"], ['林の伏兵', 'Woodland ambush'], ['林の鉄砲組', 'Woodland gunners'],
    ['鉄砲の伏せもおる。散って寄れ', 'Hidden guns too. Spread out and close in.'],
  ] },
  // 鴫野（1614/11/26）：上杉は来援の豊臣勢を押し返し、堀尾・榊原に替わるのを断って持ち場を守り抜いた。大野治長は日暮れに城へ退いた
  // K712（11/28 クラウド 鴫野の持ち主）：続きの段の新手は、城の方（西の堤）から本人の 130〜180 歩先に立てて堤を寄せさせる。
  //   前は本人の 44〜61m（堤の下の槍組・堤の新手）に湧いた＝向きの先が川と田で、共通の 120m 先へ移す決まりが置き場を見つけられず元の所のまま
  // 11/28 19:50 UTC クラウド 鴫野の持ち主（K652 一戦十分・K564）：続きの五段が新手の湧きで毎段百十秒の刻限まで続き全785秒（13分・act bot --mobile）→ 道明寺・八尾と同じく湧き止め・刻限75秒。百二十五歩先から来る組は五十秒では着いて崩れず〔失〕が二〜四つ出たので、木津川口と同じく本人へ向ける（hunt）
  // 11/28 23:00 UTC クラウド 鴫野の持ち主（K652・流れ）：act bot --mobile で続きの段に〔失〕が一〜三つ（百二十五歩先から来る新手が刻限七十五秒の内に六割崩れない）。刻限を六十秒にしても縮まず〔失〕が増えた（22:10）
  //   → 上田・八尾・山崎と同じく、刻が来たら残りは城へ退いて済み（timeoutWin）。史実でも豊臣勢は日暮れに城へ退いた。数・強さ・刻限は変えない
  // 南岸の救援後は堤へ戻って戦う。各段の持ち場を救援終了時の南岸に固定すると、
  // 堤で新手を迎えても持ち場を離れた扱いになり、刻限で敗北することがある。
  k10_shigino: { faction: 'toyotomi', flag: 'toyotomi', followPlayer: true, noRefill: true, timeoutWin: true, timeoutFlee: true, spawnMargin: 40, limit: 60,
    // 見えない出所を探し直した後も堤の道に収める。田や川岸に出ると堤へ上がれず、寄せが届かない。
    clampFrom: (rt, p) => ({ x: Math.max(-200, Math.min(200, p.x)), z: Math.max(-6, Math.min(6, p.z)) }),
    fromAt: (rt, P0, d) => {
    const P = rt.player?.u?.pos || P0;   // P0 は続きの段の始めの所。新手を立てる今の本人の所で測る
    //   本人が西の奥（大野の旗本の辺り）まで出て 125 歩先が戦場の外の時は、西の端の一番遠い所（85 歩より先・狭い戦場の決まり）
    const W = rt.world;
    let best = null, bd = 85, bestDike = false;
    for (const k of [135, 155, 175]) for (const z of [0, -6, 6, -12, 12, -24, 24, -40, 40]) {
      // 11/29 06:55 UTC クラウド 鴫野の持ち主（K582・act bot --mobile 476秒「兵が戦場の外に出た」暮れ方の小勢 (-249,35) 九回・一息で飛ぶ六回）：
      //   西の端 -218 に立てると組の並びの後ろの者が戦場の端（moveLim 240）の外に湧いて引き戻されていた → 並びの奥行きぶん内の -200 に
      const q = { x: Math.max(-200, P.x - k), z }, dq = Math.hypot(q.x - P.x, q.z - P.z);
      if (W?.walkable?.(q.x, q.z) === false || (W?.waterDepthAt && W.waterDepthAt(q.x, q.z) > 0.3)) continue;
      //   12/05 08:30 UTC クラウド 鴫野の一時間の持ち主（act bot --mobile 0803「行き先があるのに20秒動かない」堤の下の槍組の足軽 (-157,8)→(-157,14)）：
      //   堤の道の幅は ±7.5（b_k10_shigino.js DIKE_Z）なのに z=±12 を「堤の上」として選び、並びの外の者の持ち場が田に掛かって堤の肩で止まった → 堤の上は |z|≤6 だけ
      if (dq >= 125 && Math.abs(z) <= 6) return q;
      //   11/29 10:00 UTC クラウド 鴫野の持ち主（K582・歴史好きの bot --mobile 588秒「行き先があるのに20秒動かない」大野の鉄砲組の侍 (-157,8)→(-157,37)）：
      //   西の端で 125 歩が取れない時、一番遠い所として堤の外の田（z=±40）を選び、堤の上の者が田の持ち場へ降りられず止まった → 堤の上（|z|≤12）を先に選ぶ（史実も大軍は堤の上しか動けなかった）
      const onDike = Math.abs(z) <= 6;
      if (dq > 85 && (onDike && !bestDike || dq > bd && onDike === bestDike)) { bd = dq; best = q; bestDike = onDike; }
    }
    //   11/29 10:10 UTC 同（歴史好きの bot --mobile 456秒「兵が戦場の外に出た」暮れ方の小勢 (-248,27)）：本人が西の奥 (x<-115) まで出ると 85 歩より先が一つも取れず、
    //   共通の foeFrom が戦場の端の外に立てていた → 西の端の堤の上 (-200, 0) に立てる（城の方から来る向きは変えない）
    if (!best) for (const z of [0, -6, 6]) if (W?.walkable?.(-200, z) !== false && !(W?.waterDepthAt && W.waterDepthAt(-200, z) > 0.3)) return { x: -200, z };
    return best || foeFrom(rt, P, d);
  }, look: (list) => list.map((q) => ({ ...q, o: { armor: 0x2a2622, ...(q.o || {}) } })), rows: [
    { rest: [['上杉景勝', '先手は譲らぬ。柵の跡で構え直せ']] },
    { fight: { title: '堤の上の新手', sub: '城から出た豊臣の新手が堤を寄せる', obj: '堤を寄せて来た豊臣の新手を押し返せ',
      say: [['豊臣の侍', '上杉を堤から追い落とせ。城の目の前ぞ！']],
      foes: [{ name: '堤の新手', list: [S(2), A(12)], hunt: true }],
      later: [{ t: 20, say: ['水原親憲', '鉄砲、堤の下へ撃ち掛けよ。槍の者は前へ'], foes: [{ name: '堤の下の槍組', list: [S(2), A(10)], dir: 0.6, hunt: true }] }] } },
    { rest: [['須田長義', '日が傾く。大野の旗本がもう一度押して来るぞ']] },
    { fight: { title: '大野治長の旗本', sub: '日暮れ前の最後の押し', obj: '大野治長の旗本の最後の押しを退けよ',
      say: [['大野の侍', '鴫野を取り返せ。修理様の前ぞ！']],
      foes: [{ name: '大野の旗本の先手', list: [S(2), A(10)], hunt: true }],
      later: [{ t: 20, say: ['上杉の足軽', '鉄砲を並べて来た！'], foes: [{ name: '大野の鉄砲組', list: [S(1), A(4), G(5)], dir: -0.5, hunt: true }] }] } },
    { rest: [['水原親憲', '堤の正面は退けた。田の畦を回る者がおる']] },
    { fight: { title: '田の畦を回る組', sub: '堤の外の田から回り込む豊臣の足軽', obj: '堤の外の田を回って来る豊臣の組を討て',
      say: [['豊臣の足軽', '堤の上は固い。田の畦から横を突け！']],
      foes: [{ name: '田を回る槍組', list: [S(1), A(12)], dir: 0.9, hunt: true }] } },
    { rest: [['須田長義', '大野の次は城の鉄砲じゃ。伏せて間を詰めよ']] },
    { fight: { title: '七手組の鉄砲衆', sub: '城から出た七手組の鉄砲が堤を狙う', obj: '堤を狙う七手組の鉄砲衆を討ち払え',
      say: [['七手組の侍', '堤の上の旗を撃て。景勝を動かすな！']],
      foes: [{ name: '七手組の鉄砲衆', list: [S(2), A(6), G(3)], dir: -0.7, hunt: true }] } },   // 11/29 01:55 UTC クラウド 鴫野の持ち主（K582）：act bot --mobile で本人へ向かう鉄砲八挺に十三〜十六歩から撃たれ続け506秒で倒れた（鉄砲の傷90）→ 大野・後詰の鉄砲組と同じ五挺に
    { rest: [['上杉景勝', '日が落ちる。今福の鬨の声はもう止んだ。砦を固めよ']] },
    { fight: { title: '日暮れの堤の見回り', sub: '暮れ方に堤の砦を探る豊臣の小勢', obj: '暮れ方に堤の砦を探る豊臣の小勢を追い返せ',
      say: [['豊臣の足軽', '火を消せ、砦の中を見て来い！']],
      foes: [{ name: '暮れ方の小勢', list: [S(1), A(10)], dir: 0.3, hunt: true }] } },
  ], en: [
    ['先手は譲らぬ。柵の跡で構え直せ', "We won't give up the vanguard. Re-form at the old fence line."],
    ['堤の上の新手', 'Fresh troops on the embankment'], ['城から出た豊臣の新手が堤を寄せる', 'Fresh Toyotomi troops from the castle push along the embankment'],
    ['堤を寄せて来た豊臣の新手を押し返せ', 'Push back the fresh Toyotomi troops on the embankment'],
    ['上杉を堤から追い落とせ。城の目の前ぞ！', "Knock the Uesugi off the embankment. The castle is right there!"],
    ['堤の新手', 'Embankment reinforcements'], ['堤の下の槍組', 'Spearmen below the embankment'],
    ['鉄砲、堤の下へ撃ち掛けよ。槍の者は前へ', 'Guns, fire below the embankment. Spears, forward.'],
    ['日が傾く。大野の旗本がもう一度押して来るぞ', "The sun is sinking. Ono's guards are pushing again."],
    ['大野治長の旗本', "Ono Harunaga's guards"], ['日暮れ前の最後の押し', 'The last push before dusk'],
    ['大野治長の旗本の最後の押しを退けよ', "Repel the last push of Ono Harunaga's guards"],
    ['鴫野を取り返せ。修理様の前ぞ！', 'Take back Shigino. Our lord is watching!'],
    ['大野の旗本の先手', "Ono's guard vanguard"], ['大野の鉄砲組', "Ono's gunners"], ['鉄砲を並べて来た！', 'They are lining up guns!'],
    ["田の畦を回る組", "Troops circling the paddy banks"],
    ["堤の外の田から回り込む豊臣の足軽", "Toyotomi foot soldiers circling in from the paddies beside the levee"],
    ["堤の外の田を回って来る豊臣の組を討て", "Cut down the Toyotomi squads circling through the paddies"],
    ["堤の上は固い。田の畦から横を突け！", "The levee is solid. Strike the flank along the paddy banks!"],
    ["田を回る槍組", "Paddy-bank spearmen"],
    ["堤の正面は退けた。田の畦を回る者がおる", "The levee front is cleared. Some are circling along the paddy banks."],
    ["七手組の鉄砲衆", "Nanategumi gunners"],
    ["城から出た七手組の鉄砲が堤を狙う", "Nanategumi guns from the castle aim at the levee"],
    ["堤を狙う七手組の鉄砲衆を討ち払え", "Drive off the Nanategumi gunners aiming at the levee"],
    ["堤の上の旗を撃て。景勝を動かすな！", "Shoot the banners on the levee. Keep Kagekatsu pinned!"],
    ["大野の次は城の鉄砲じゃ。伏せて間を詰めよ", "After Ono, the castle guns. Keep low and close the gap."],
    ["日暮れの堤の見回り", "Dusk patrol at the levee"],
    ["暮れ方に堤の砦を探る豊臣の小勢", "A small Toyotomi band probes the levee fort at dusk"],
    ["暮れ方に堤の砦を探る豊臣の小勢を追い返せ", "Turn back the small Toyotomi band probing the fort at dusk"],
    ["火を消せ、砦の中を見て来い！", "Put out the fires, go look inside the fort!"],
    ["暮れ方の小勢", "Dusk raiders"],
    ["日が落ちる。今福の鬨の声はもう止んだ。砦を固めよ", "The sun is setting. The cries from Imafuku have stopped. Secure the fort."],
  ] },
  // 樫井（k12）は書いて試したが、続きの段で本人が豊臣の殿の槍に囲まれて倒れる回が多く（act bot 7回に5回・敵の打ちの倍を下げても本人への一突き13のまま）、足さずに今のまま
  // 道明寺（1615/5/6）：真田・毛利は誉田の村に火を掛けて退いた。煙の中に殿の後の手が残り、追う者を斬り払った（伊達は深追いせず）
  // 11/28 16:50 UTC クラウド k13_domyoji の持ち主（K582 一戦4〜7分）：続きの五段が新手の湧きで毎段百秒の刻限まで続き全945秒（act bot --mobile 3本とも 420秒＋100秒×5）→ 樫井・八尾と同じく湧き止め・刻限45秒
  // 村の端まで追った場合も、殿の隊列が戦場の外へ出て戻れなくならないよう内側に置く。
  k13_domyoji: { faction: 'toyotomi', flag: 'toyotomi', ownTick: true, followPlayer: true, spawnMargin: 40, dmg: 0.18, limit: 45, restDur: 3, noRefill: true, timeoutWin: true, timeoutFlee: true, rows: [
    { rest: [['片倉重綱', '深追いはならぬ。だが村の火の中に、まだ殿の手が残っておる']] },
    // 同 17:00：この段は30秒に家の陰の槍組が足されるので45秒では3本とも〔失〕→ この段だけ70秒
    { fight: { limit: 55, max: 55, title: '煙の中の殿', sub: '誉田の村の火の中に残る豊臣の手', obj: '村の火の中に残った殿の手を払え',
      say: [['豊臣の侍', '煙に紛れて斬り返せ。追う者を一人も通すな！']],
      foes: [{ name: '村に残った殿', list: [S(2), A(10), G(2)], hunt: true }],
      later: [{ t: 20, say: ['伊達の足軽', '焼けた家の陰からも来るぞ！'], foes: [{ name: '家の陰の槍組', list: [S(2), A(9)], dir: 0.7, hunt: true }] }] } },
  ], en: [
    ['深追いはならぬ。だが村の火の中に、まだ殿の手が残っておる', "No deep pursuit. But their rearguard is still in the burning village."],
    ['煙の中の殿', 'Rearguard in the smoke'], ['誉田の村の火の中に残る豊臣の手', 'Toyotomi men left in the burning Konda village'],
    ['村の火の中に残った殿の手を払え', 'Drive off the rearguard left in the burning village'],
    ['煙に紛れて斬り返せ。追う者を一人も通すな！', 'Strike back under the smoke. Let no pursuer through!'],
    ['村に残った殿', 'Village rearguard'], ['家の陰の槍組', 'Spearmen behind the houses'], ['焼けた家の陰からも来るぞ！', 'More from behind the burnt houses!'],
  ] },
  // 八尾・若江（1615/5/6）：木村重成が討たれた後も、若江の堤では木村の家来が首を取らせまいと斬り返した。若江の崩れを聞いた長宗我部盛親は八尾から大坂へ退き、殿を残した
  // 11/28 11:20 UTC クラウド八尾の持ち主（K582 act bot 832秒で木村主計の殿に囲まれ倒れ・一戦が四分〜七分を大きく超える）：続きの五段を他の戦と同じく軽く（dmg 0.14）・一段45秒まで
  // 11/28 20:55 UTC 同：続きの五段が五つとも〔失〕（act bot --mobile 907秒）→ 道明寺・今福と同じく湧き止め（noRefill）と本人へ向ける（hunt）。それでも五つに三つ〔失〕（749秒）→ 河田と同じく刻限60秒
  // 11/28 22:00 UTC 同：直した後の act bot --mobile 3本で〔失〕0・0・2（本人の討ち取りが少ない回に、堤の残り・木村主計の殿が六十秒で六割崩れず）→ 上田・山崎・小牧と同じく、刻が来たら残りは退いて済み（timeoutWin。殿は退く手なので史実とも合う。数と強さは同じ）
  // 11/29 09:05 UTC 同（K582 一戦4〜7分）：act bot --mobile 744秒（本戦469秒・続きの五段275秒＝51・60・34・41・54秒）。timeoutWin が付いて刻が来ても〔失〕にならないので、刻限を道明寺・樫井と同じ45秒へ戻す（数と強さは同じ）
  // 後詰が着く前に刻限で退かないよう、早めに寄せて交戦の間を取る。
  // 木村の討死後に本人が動いても、続きの殿はその時の持ち場へ寄せる。
  // 12/05 06:55 UTC クラウド八尾の持ち主（せっかち --mobile 521秒・描かずの足跡：木村の討死 375秒の後に続き二段が刻限まで 60秒ずつ）：11/29 に決めた45秒へ戻す（merge で60に戻っていた。数・強さは同じ）。07:10 堤の残りの段は三十五秒（十五秒の後の寄せは残る）
  // 12/05 09:10 UTC クラウド八尾の持ち主（act bot --mobile 描かずの足跡：木村の討死 368秒の後に続きの五段で百六十秒・全体が八分台）：一戦10任務（K674）は残し、刻限を45→32秒・堤の残り35→28秒（十五秒の後の寄せは残る。数・強さは同じ）
  // 12/05 11:10 UTC クラウド八尾の持ち主（せっかち --mobile 描かずの足跡：木村の討死 334秒の後に続きの五段で131秒＝斬り合い 22・27・16・18・20秒と間の休み五つ 約25秒）：休みを6→3秒（台詞は一つずつで読める）。数・強さ・刻限は同じ
  // 12/05 14:10 UTC クラウド八尾の持ち主（せっかち --mobile 描かずの足跡 _k14_s4trace.mjs：木村の討死 344秒の後に続きの五段が 352→514秒＝五つとも刻限32秒の近くまで続き全体が八分台）：
  //   木津川口・樫井と同じく刻限を32→20秒・堤の残り28→18秒、後の寄せ15・20秒→9・10秒（timeoutWin で残りは退いて済み・一戦10任務は残す。数・強さは同じ）
  // 12/05 21:10 UTC クラウド八尾の持ち主（act --mobile 描かずの足跡 _k14_s4trace.mjs：木村の討死 308秒の後の続きの五段が 316→440秒＝一つ二十秒前後・全体が七分を越える）：
  //   一戦10任務は残し、刻限を20→16秒・堤の残り18→14秒、後の寄せ9・10秒→7・8秒（timeoutWin で残りは退いて済み。数・強さは同じ）
  // 12/19 16:30 UTC クラウド八尾の持ち主（天王寺の関所 段4＝木村の討死の後の本人の百m 内の敵 9〜60・十一〜十四人の組が一つずつ）：
  //   締めの二段を二十五〜三十人のまとまりに（木村の家来十六・深田の槍組十四／長宗我部の殿十八・殿の鉄砲組十三）、後の寄せを四秒に寄せて二組がほぼ同時に来る。刻限・強さは同じ（?k1219tm=0 で前）
  // 持ち場で十五秒以上戦う判定に、追い払うための余裕を設ける。
  k14_yao_wakae: { faction: 'toyotomi', flag: 'toyotomi', dmg: 0.14, limit: 35, restDur: 3, noRefill: true, timeoutWin: true, timeoutFlee: true, spawnMargin: 40, queue: true, followPlayer: true, rows: [
    { rest: [['井伊直孝', '首を取らせまいと、木村の家来がまだ堤に残っておる']] },
    { fight: { limit: 35, title: '若江の堤の残り', sub: '主の首を守る木村の家来', obj: '堤に残った木村の家来を追い払え',
      say: [['木村の侍', '長門守様の首、渡しはせぬ！']],
      foes: [{ name: '木村の家来', list: [S(2), A(K1219TM ? 9 : 14)], hunt: true }],
      later: [{ t: K1219TM ? 7 : 4, say: ['井伊の足軽', '深田の向こうからも来るぞ！'], foes: [{ name: '深田の槍組', list: [S(2), A(K1219TM ? 9 : 12)], dir: 0.7, hunt: true }] }] } },
    { rest: [['井伊直孝', '八尾の長宗我部が退くぞ。殿が若江の方へ回って来る']] },
    { fight: { title: '長宗我部の殿', sub: '八尾から大坂へ退く盛親の殿', obj: '八尾から退く長宗我部の殿を崩せ',
      say: [['長宗我部の侍', '殿は一領具足の役目ぞ。ここで止めよ！']],
      foes: [{ name: '長宗我部の殿', list: [S(2), A(K1219TM ? 12 : 16)], faction: 'chosokabe', hunt: true }],
      later: [{ t: K1219TM ? 8 : 4, say: ['井伊の侍', '鉄砲を並べて来た。間を詰めよ'], foes: [{ name: '殿の鉄砲組', list: [S(1), A(K1219TM ? 4 : 7), G(5)], dir: -0.5, faction: 'chosokabe', hunt: true }] }] } },
  ], en: [
    ['首を取らせまいと、木村の家来がまだ堤に残っておる', "Kimura's retainers are still on the levee, guarding his head."],
    ['若江の堤の残り', 'Holdouts on the Wakae levee'], ['主の首を守る木村の家来', "Kimura's retainers guarding their lord's head"],
    ['堤に残った木村の家来を追い払え', "Drive off Kimura's retainers left on the levee"],
    ['長門守様の首、渡しはせぬ！', "We won't hand over our lord's head!"],
    ['木村の家来', "Kimura's retainers"], ['深田の槍組', 'Spearmen in the deep paddies'], ['深田の向こうからも来るぞ！', 'More from beyond the deep paddies!'],
    ['八尾の長宗我部が退くぞ。殿が若江の方へ回って来る', 'The Chosokabe at Yao are falling back. Their rearguard is swinging toward Wakae.'],
    ['長宗我部の殿', 'Chosokabe rearguard'], ['八尾から大坂へ退く盛親の殿', "Morichika's rearguard falling back from Yao to Osaka"],
    ['八尾から退く長宗我部の殿を崩せ', 'Break the Chosokabe rearguard falling back from Yao'],
    ['殿は一領具足の役目ぞ。ここで止めよ！', 'The rearguard is the ichiryo gusoku\'s duty. Stop them here!'],
    ['殿の鉄砲組', 'Rearguard gunners'], ['鉄砲を並べて来た。間を詰めよ', 'They are lining up guns. Close in.'],
  ] },
  // 木津川口（1614/11/19）：砦の守兵は博労淵へ退いた。博労淵の薄田兼相の手が様子を見に出、城から戻った明石全登の手も砦の北まで来たが、取り返せずに退いた
  // 11/28 クラウド木津の持ち主（K582）：続きの段（五つ）で本人のそばに味方が少なく、14〜22人に囲まれ act bot が3回に2回倒れた（11/27 renraku）。佐和山と同じく一段42秒まで
  // 11/28 04:55 UTC 同（K582 一戦4〜7分）：K674 の足し三段で続きが五段になり act bot 600〜606秒→樫井と同じく一段18秒まで
  //   同 05:30：湧き止め（noRefill）を42秒・24秒で試すと act bot が明石の手に倒れる（3回に1回）＝湧きは残し18秒のまま（段の〔失〕は残る）
  // 11/28 23:55 UTC クラウド 木津川口（徳川編）の持ち主（K582・流れ）：刻限を26→32秒に延ばしても act bot --mobile 六本に〔失〕四つ（博労淵・明石・岸の櫓とまちまち）
  //   → 鴫野・上田と同じく、刻が来たら残りは退いて済み（timeoutWin・routAll で崩れて退く）。史実でも博労淵・明石の手は砦を取り返せずに退いた。数・強さ・刻限は変えない
  // 12/05 09:05 UTC クラウド 木津川口（徳川編）の持ち主（act bot 0846「兵が戦場の外に出た」398秒 敵の足軽・鉄砲 (67,-177) 七回）：
  //   続きの段の出所（本人から九十m 先）が兵の枠 176 の外に選ばれ、組の列が枠の縁に押し戻され続けた → 出所を枠の内（±160）へ戻す
  k08_osaka_kizu: { faction: 'toyotomi', flag: 'toyotomi', dmg: 0.18, limit: 18, timeoutWin: true, earlyFirst: true, earlyRest: [['蜂須賀至鎮', '博労淵の方から新手が来るぞ。退けてから幟を立てよ']], dirs: [Math.PI, Math.PI],   // 12/05 14:20 UTC クラウド 木津川口（徳川編）の持ち主（act bot POSLOG 1345：幟の後の『博労淵の手』が砦の内の南 (-1,-15)・(5,-19) に湧き、北の口の本人が砦を四十m 戻った＝博労淵・城の手が南の大手門の側から来る）→二つの段の向きの元を北（博労淵・大坂城の方・北の口の外）に
    // 12/05 16:20 UTC 同（act bot --mobile POSLOG 1611・1613：本人が北の口 (0,-51) に居る時、『博労淵の新手』が見えない所の選び（hideFrom）で本人の後ろ＝砦の内の南 (6,-21)・(-31,-19) に湧いた。
    //   博労淵・城の手は北から来る）→ 砦の内と東西の塀の脇の南の半分（大手門の側・z>-34・|x|<40）に選ばれた所は、北の塀を挟んだ北の外（博労淵の方）へ写す
    // 12/12 クラウド 木津川口（徳川編）の持ち主（act bot --mobile POSLOG 1714 の一本：火薬の蔵の段で『蔵の守り』が北の柵のすぐ外 (-23,-59) に湧き、
    //   砦の内の本人 (-17,-55) と柵を挟んで四十六秒にらみ合い、本人の討ち取り0のまま刻限で〔失〕）→ 北の柵の外の帯（|x|<28・z -58〜-80）に選ばれた所は、
    //   開いた北の口の前（|x|≤5・z≤-68）へ寄せる（柵を挟まず口から寄せる。数・強さは同じ）
    clampFrom: (rt, q) => { let { x, z } = q; if (Math.abs(x) < 40 && z > -34 && z < 0) z = -58 - (z + 58) * 0.9 - 6; if (Math.abs(x) < 28 && z <= -58 && z > -80) { x = Math.max(-5, Math.min(5, x * 0.2)); z = Math.min(z, -68); } return { x: Math.max(-160, Math.min(160, x)), z: Math.max(-160, Math.min(160, z)) }; },   // 12/05 07:05 UTC クラウド 木津川口（徳川編）の持ち主（K652・一戦4〜7分）：act bot --mobile 494秒（続きの五段で215秒）。timeoutWin で刻限は〔失〕を出さないので、刻限を 26→18秒・32→20秒に戻す（敵の数・強さ・段の数は同じ）
      // 11/28 09:00 クラウド 木津川口の持ち主：18秒では寄せた組の六割を崩せず二段とも毎回〔失〕→ 寄せる組を本人へ向け（hunt・今福と同じ）刻限26秒
    look: (list) => list.map((q) => ({ ...q, o: { armor: 0x2e1c16, lace: 0x2c2622, ...(q.o || {}) } })), rows: [
    { rest: [['蜂須賀至鎮', '幟は立てた。博労淵の方から新手が来るぞ。砦を固めよ']] },
    // 11/28 22:15 UTC クラウド 木津川口（徳川編）の持ち主（K582）：act bot --mobile 3本に一本（21:04・21:54）この段だけ26秒の刻限で〔失〕→ この段だけ32秒（一戦は440〜519秒で4〜7分の内）
    { fight: { limit: 20, max: 20, title: '博労淵の手', sub: '薄田兼相の砦から出た豊臣の新手', obj: '博労淵から寄せた豊臣の新手を押し返せ',
      say: [['豊臣の侍', '木津川口を取り返せ。蜂須賀の幟を倒せ！']],
      foes: [{ name: '博労淵の新手', list: [S(2), A(12)], hunt: true }],
      later: [{ t: 40, say: ['蜂須賀の足軽', '葦の中から鉄砲じゃ！'], foes: [{ name: '葦の鉄砲組', list: [S(1), A(4), G(4)], dir: 0.7 }] }] } },   // 22:15：刻限（26→32秒）の後の40秒へ＝今まで通り出ない（出ると刻限の二秒前に九人足され〔失〕になる）
    { rest: [['蜂須賀至鎮', '明石全登が城から戻ったと。北の口を固めよ']] },
    { fight: { title: '明石全登の戻り', sub: '城の評定から戻った明石の手', obj: '砦の北の口へ戻った明石の手を退けよ',
      say: [['明石の侍', '留守を突くとは卑怯なり。砦を返せ！']],
      foes: [{ name: '明石の手', list: [S(2), A(8)], dir: -0.4, hunt: true }],
      later: [{ t: 35, say: ['使番', '明石の手は博労淵へ引くぞ。もう一押し！'], foes: [{ name: '明石の殿', list: [S(1), A(7)], dir: 0.3 }] }] } },
  ], en: [
    ['幟は立てた。博労淵の方から新手が来るぞ。砦を固めよ', 'The banner is up. Fresh troops are coming from Bakurobuchi. Secure the fort.'],
    ['博労淵の方から新手が来るぞ。退けてから幟を立てよ', 'Fresh troops are coming from Bakurobuchi. Drive them off, then raise the banner.'],
    ['博労淵の手', 'Bakurobuchi force'], ['薄田兼相の砦から出た豊臣の新手', "Fresh Toyotomi troops from Susukida Kanesuke's fort"],
    ['博労淵から寄せた豊臣の新手を押し返せ', 'Push back the fresh Toyotomi troops from Bakurobuchi'],
    ['木津川口を取り返せ。蜂須賀の幟を倒せ！', "Retake Kizugawaguchi. Tear down Hachisuka's banner!"],
    ['博労淵の新手', 'Bakurobuchi reinforcements'], ['葦の鉄砲組', 'Gunners in the reeds'], ['葦の中から鉄砲じゃ！', 'Guns from the reeds!'],
    ['明石全登が城から戻ったと。北の口を固めよ', 'Akashi Takenori is back from the castle. Secure the north gate.'],
    ['明石全登の戻り', "Akashi Takenori's return"], ['城の評定から戻った明石の手', "Akashi's men, back from the council at the castle"],
    ['砦の北の口へ戻った明石の手を退けよ', "Repel Akashi's men at the north gate of the fort"],
    ['留守を突くとは卑怯なり。砦を返せ！', 'Striking while we were away? Cowards! Give back the fort!'],
    ['明石の手', "Akashi's men"], ['明石の殿', "Akashi's rearguard"], ['明石の手は博労淵へ引くぞ。もう一押し！', "Akashi's men are pulling back to Bakurobuchi. One more push!"],
  ] },
  // 今福（1614/11/26）：上杉の横撃で木村・後藤は退いたが、堤の西に退き遅れた組が残って撃ち続けた
  // 11/28 07:50 UTC クラウド 今福の持ち主（K582 一戦4〜7分）：続きの五段が新手の湧きで崩し切れず四段〔失〕・戦789秒→樫井と同じく湧き止め・刻限60秒
  //   同 08:20：湧き止めだけでは三段〔失〕のまま（寄せた組が遠くで味方と組み合い本人へ来ない）→ 組を本人へ向ける hunt（大河内と同じ）
  //   同 09:20：堤の上に置いても共通の guardSpawn（画面の外へずらす）が川向こう (-179,52)・(-102,-54) へ移し、柵の跡の鉄砲組が〔失〕・木村への後詰と田の組が本人へ来なかった（描かずの湧きの記録）→ noGuard
  // 12/05 07:20 UTC クラウド今福の持ち主（K582 一戦4〜7分）：続きの段の「後藤の旗本」で逃げる旗本を追って六十秒の刻限まで掛かる回があり、戦が七分を越えた → 河田・道明寺と同じ四十五秒に
  // 12/19 22:25 UTC クラウド今福の持ち主（act --mobile 2109-1・2205-1：続きの段の「木村への後詰」十四人に本人一人が囲まれ 479・497秒に倒れる。味方の組は八十m より遠く加わらない）：
  //   佐竹の後詰（侍1・足軽10）を本人の東（砦の側）三十五歩の堤の上から段の場所へ付ける（敵の数・強さは同じ・?k1219ad=0 で前）
  k09_imafuku: { faction: 'toyotomi', flag: 'toyotomi', needAct: true, ownTick: true, noRefill: true, limit: 45, noGuard: true,
    ...(/[?&]k1219ad=0\b/.test(globalThis.location?.search || '') ? {} : { aid: { name: '佐竹の後詰', faction: 'tokugawa', flag: 'satake', list: [S(1), A(10)] },
      // 共通の隠し（hiddenSpot）は川向こう (26,67) や端の外 (394,-10) へ組んでいた（act 2210 POSLOG）→ aidBorn で堤の上に組む（popOk）
      aidBorn: (rt, want) => ({ x: Math.max(-260, Math.min(230, want.x + 35)), z: 0 }) }),
    // 同 08:15：寄せる組が鯰江川の向こう（z -45）の敵の側に湧き、川を渡れず一点に重なって止まった（act bot 647・749秒）→ 堤の上（本人の西四十歩・堤の幅の内）に湧かす
    fromAt: (rt, P, dir) => ({ x: Math.max(-270, P.x - 40), z: Math.max(-10, Math.min(10, Math.sin(dir) * 10)) }),
    clampFrom: (rt, q) => ({ x: Math.max(-270, Math.min(270, q.x)), z: Math.max(-6, Math.min(6, q.z)) }),
    // 12/23 15:50 UTC クラウド今福の持ち主（act --mobile 0958・1015・1529 POSLOG_X：続きの段の「退き遅れた組」「後藤の旗本」「木村への後詰」は堤の上に書いても、
    //   共通の隠し（spawn_hide）が今福村の群れ＝川向こう (-183,-105) へ移し、鯰江川の縁 z−46 で一人二人が五十秒止まり、本人の所へ届かない回は討0のまま二百秒待って負けた）
    //   → 堤の上の本人の九十m 西（朝霧の奥・③の木村の隊と同じ）に組んで堤を行軍させる（数・強さ・寄せ方は同じ・?k1223tb=0 で前）
    ...(/[?&]k1223tb=0\b/.test(globalThis.location?.search || '') ? {} : { foeBorn: (rt, f) => { const P = rt.player?.u?.pos || f; return { x: Math.max(-266, Math.min(f.x, P.x - 90)), z: 0 }; } }),
    rows: [
    { rest: [['佐竹義宣', '木村と後藤は退いた。堤の西に退き遅れた組がまだ撃っておる']] },
    // 12/26 18:35 UTC クラウド今福の持ち主（K1497 kaito 12/25「チェックマークが頻繁に現れると簡単すぎ」・act --mobile 1812：〔済〕が 321・376・415秒と三十〜五十秒ごと）：
    //   「堤の西の残り」と「後藤又兵衛の槍」を一つの戦いにまとめ、残りを追う間に後藤の旗本が返して来る（敵の組・数・強さ・台詞は同じ・印が一つ減る・?k1226mg=0 で前）
    ...(/[?&]k1226mg=0\b/.test(globalThis.location?.search || '') ? [
    { fight: { title: '堤の西の残り', sub: '退き遅れた豊臣の組', obj: '堤の西に残った豊臣の組を追い落とせ',
      say: [['豊臣の侍', '殿の退くまで、ここで撃ち続けよ！']],
      foes: [{ hunt: true, name: '退き遅れた鉄砲組', list: [S(2), A(4), G(5)] }, { hunt: true, name: '退き遅れた槍組', list: [S(2), A(10)], dir: 0.5}],
      // 12/05 12:55 UTC クラウド今福の持ち主（K582 一戦4〜7分・act 1242 で 432秒）：兵0の後詰（t 40）が残る間は段が済まず、討ち尽くしても四十秒まで待った（312→352秒）→ 台詞だけ早める
      later: [{ t: 12, say: ['梅津憲忠', '佐竹の面目じゃ。堤を取り切れ！'], foes: [] }] } },
    { rest: [['佐竹義宣', '後藤又兵衛が自ら槍を取って戻って来るぞ。構えよ']] },
    { fight: { title: '後藤又兵衛の槍', sub: '退く前に後藤の旗本が一度だけ返す', obj: '返して来た後藤の旗本を討て',
      say: [['後藤の侍', '又兵衛様の前で退く背は見せぬ。もう一度押せ！']],
      foes: [{ hunt: true, name: '後藤の旗本', list: [S(2), A(10)] }],
      // 12/05 15:22 UTC クラウド今福の持ち主（K582 一戦4〜7分・act 1508 で 455秒）：三十秒目の殿が刻限の四十五秒まで残り、この段だけで四十五秒 → 又兵衛の被弾と殿を二十秒目へ
      later: [{ t: 20, say: ['佐竹の足軽', '又兵衛が腕を撃たれたぞ！　後藤の手が退く！'], foes: [{ hunt: true, name: '後藤の殿', list: [S(1), A(7)], dir: 0.6 }] }] } }] : [
    { fight: { limit: 90, max: 90, title: '堤の西の残り', sub: '退き遅れた豊臣の組と、返す後藤の旗本', obj: '堤の西の豊臣の組と、返して来た後藤の旗本を討て',
      say: [['豊臣の侍', '殿の退くまで、ここで撃ち続けよ！']],
      foes: [{ hunt: true, name: '退き遅れた鉄砲組', list: [S(2), A(4), G(5)] }, { hunt: true, name: '退き遅れた槍組', list: [S(2), A(10)], dir: 0.5}],
      later: [{ t: 12, say: ['梅津憲忠', '佐竹の面目じゃ。堤を取り切れ！'], foes: [] },
        { t: 20, say: ['佐竹義宣', '後藤又兵衛が自ら槍を取って戻って来るぞ。構えよ'], foes: [] },
        { t: 24, say: ['後藤の侍', '又兵衛様の前で退く背は見せぬ。もう一度押せ！'], foes: [{ hunt: true, name: '後藤の旗本', list: [S(2), A(10)] }] },
        { t: 44, say: ['佐竹の足軽', '又兵衛が腕を撃たれたぞ！　後藤の手が退く！'], foes: [{ hunt: true, name: '後藤の殿', list: [S(1), A(7)], dir: 0.6 }] }] } }]),
    // 12/05 15:20 UTC クラウド今福の持ち主（K582 一戦4〜7分）：act bot --mobile 描かず 7本が 423〜492秒（五本が七分越え）。本の段は 310〜345秒で済み、続きの四つの戦いで百十〜百五十秒。
    //   史実の出所の無い「柵の跡の鉄砲」（休み＋一戦で三十〜四十五秒）を外す（退き遅れた組・後藤の返し・木村への後詰は残す）
    // 12/05 09:20 クラウド今福の持ち主：③で討死した渋江政光が続きの段で二度しゃべっていた（史実に反する）→ 佐竹のもう一人の家老の梅津憲忠に
    { rest: [['梅津憲忠', '城の門が開く。木村を迎えに来るぞ']] },
    { fight: { title: '木村重成の使い番', sub: '退く木村勢へ城から出た後詰', obj: '城から出て木村を迎える後詰の槍を止めよ',
      say: [['大野の侍', '木村殿を城へお入れせよ。道を開けよ！']],
      // 12/26 14:30 UTC クラウド今福の持ち主（act bot --mobile 描かず 1403・1409 POSLOG_X：この段の『木村への後詰』十四人が本人に五人討たれる前に崩れて逃げ、
      //   段が九〜二十一秒で〔済〕の印も無いまま逆寄せの札へ替わった＝任務が出てすぐ消える〔K1497〕）→ 出て三十秒は崩れない（共通の noRout・数・強さは同じ・?k1226gz=0 で前）
      // 12/28 00:30 UTC クラウド今福の一時間の持ち主（K1497・act --mobile 描かず 0004×3・0012×2・0017×2・0025×2 POSLOG_X：この段は 13〜55秒（九本の中央 23秒）で〔済〕。
      //   寄せの十〜十四人のうち本人が二人討ち、四人ほど倒れた所で共通の K1489 の決め（寄せの一割半＝二人・残り七割で締め）が通り、後詰は 7〜10人残ったまま次の札へ替わっていた＝当たって五〜八秒で済む易しい段）
      //   → この段だけ fin89（後詰が崩れるか刻限の四十五秒でだけ締める・有岡・佐和山と同じ共通の印）。敵の組・数・強さ・刻は同じ・?k1228gz=0 で前
      ...(/[?&]k1228gz=0\b/.test(globalThis.location?.search || '') ? {} : { fin89: true }),
      foes: [{ hunt: true, name: '木村への後詰', list: [S(2), A(12)], dir: -0.5, ...(/[?&]k1226gz=0\b/.test(globalThis.location?.search || '') ? {} : { noRout: 30 }) }] } },
    // 12/05 07:12 UTC クラウド今福の持ち主（K582 一戦4〜7分）：act bot --mobile 描かず 9本が 437〜513秒（七分半〜八分半）。続きの段の最後の
    //   「堤の北の田」（休み＋一戦で三十〜四十秒）を外す（木村への後詰を止めて城へ退く所で締まる）
  ], en: [
    ['後藤又兵衛が自ら槍を取って戻って来るぞ。構えよ', 'Goto Matabei himself is coming back with a spear. Ready yourselves.'],
    ['後藤又兵衛の槍', "Goto Matabei's spear"], ['退く前に後藤の旗本が一度だけ返す', "Goto's guards turn back once before withdrawing"],
    ['返して来た後藤の旗本を討て', "Cut down Goto's guards as they turn back"],
    ['又兵衛様の前で退く背は見せぬ。もう一度押せ！', "We won't show our backs before Lord Matabei. Push once more!"],
    ['後藤の旗本', "Goto's guards"], ['後藤の殿', "Goto's rearguard"], ['又兵衛が腕を撃たれたぞ！　後藤の手が退く！', "Matabei is shot in the arm! Goto's men are falling back!"],
    ['木村と後藤は退いた。堤の西に退き遅れた組がまだ撃っておる', 'Kimura and Goto have fallen back. A squad left behind west on the levee is still firing.'],
    ['堤の西の残り', 'Stragglers west on the levee'], ['退き遅れた豊臣の組', 'Toyotomi squads left behind'],
    ['堤の西に残った豊臣の組を追い落とせ', 'Drive the Toyotomi squads off the west levee'],
    ['退き遅れた豊臣の組と、返す後藤の旗本', "Toyotomi stragglers, and Goto's guards turning back"],
    ['堤の西の豊臣の組と、返して来た後藤の旗本を討て', "Cut down the Toyotomi squads west on the levee and Goto's guards as they turn back"],
    ['殿の退くまで、ここで撃ち続けよ！', 'Keep firing here until the rearguard is clear!'],
    ['退き遅れた鉄砲組', 'Straggling gunners'], ['退き遅れた槍組', 'Straggling spearmen'], ['佐竹の面目じゃ。堤を取り切れ！', 'For the honor of the Satake. Take the whole levee!'],
    ["木村重成の使い番", "Kimura relief troops"],
    ["退く木村勢へ城から出た後詰", "Relief out of the castle for the withdrawing Kimura"],
    ["城から出て木村を迎える後詰の槍を止めよ", "Stop the relief spears coming out to meet Kimura"],
    ["木村殿を城へお入れせよ。道を開けよ！", "Get Lord Kimura into the castle. Clear the road!"],
    ["木村への後詰", "Relief for Kimura"],
    ["城の門が開く。木村を迎えに来るぞ", "The castle gate opens. They are coming for Kimura."],
    ["堤の北の田", "Paddies north of the levee"],
    ["堤の北の田へ散った豊臣の組", "Toyotomi squads scattered into the paddies north of the levee"],
    ["田へ散った豊臣の組を堤から追い払え", "Drive the Toyotomi squads out of the paddies"],
    ["田の水の中なら槍は届かぬ。そこから撃て！", "Spears cannot reach us in the paddy water. Fire from there!"],
    ["田の鉄砲組", "Paddy gunners"],
    ["田の槍組", "Paddy spearmen"],
    ["日が傾く。田の方がまだ騒がしい", "The sun is sinking. The paddies are still noisy."],
  ] },
};
import { MORE2 } from './tokugawa_more2.js';
// 道明寺は五つの目標と村の火の締めまで。討死後に小松山へ戻る四段は長引き、物語の順も逆になる。
for (const [k, v] of Object.entries(MORE2)) { if (k === 'k13_domyoji') continue; if (MORE[k]) { MORE[k].rows.push(...v.rows); MORE[k].en.push(...v.en); } else MORE[k] = v; }
export { S, A, G, B, C, NAMED };
