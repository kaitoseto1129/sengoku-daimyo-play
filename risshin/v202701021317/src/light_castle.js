// 軽い型の戦（light_battle.js）に城を一つ置く（K563 武田編・上杉編の城攻め・11/21 クラウド35）
//   使い方：export const u11_nanao = withCastle(lightBattle({ ... }), { plan: NANAO_PLAN, at: { x: 0, z: -120 }, lift: 30, team: 1 })
//   plan は castles/<城>.js の縄張り（座標は城の中心を原点にした局所の値）。at に動かして置く。
//   lift：城の下に盛る山の高さ（山城。0 で平城）。scale：平面を縮める倍（既定 1）。地面の格子は要る分だけ広げる（260 まで）。山は城の外へなだらかに下がり、曲輪の段（level）は山の頂の高さからの差として置く。
//   guards：門・櫓・御殿の中の守りの兵（共通の makeInteriorGuards）。既定は置かない＝敵は戦の段の表（foes）だけ。
//   near：本人が城の中へ入る戦だけ true（櫓・御殿・門を中に入れる共通の作りで建てる）。既定 false＝遠景の城：
//     櫓・御殿・門・門の篝火を、中に入れない外回りだけの軽い形にして一つの形へまとめる（描く回数は塀・土塁の束と合わせて十数回）。
//     11/21 クラウド35：春日山を向くと一コマの描く回数が城なし約330→約445。増えた分の大半が中に入れる櫓・御殿の部品と門の篝火だった。
//   realGates：遠景の城でも門だけは共通の本物の門（本人が門の前で戦う城攻め。d10 長篠城）。櫓・御殿は軽い形のまま。
//   堀（hori）は地面を掘り、曲輪の塀・櫓・門・御殿は共通の buildCastlePlan が建てる（新しい動きは足さない）。
import { t7on, t7def } from './t7_flag.js';
import { heightOf, buildCastlePlan, inPoly } from './castle_plan.js';
import { horiboriHeight } from './castle_parts.js';
import { solidRect, solidSeg, tenshu } from './props.js';
import { seatTenshuB, noTen } from './hon_tenshu.js';
import * as THREE from 'three';
import { castleMat } from './props.js';
import { castleFog } from './cgt.js';
import { kiriSight, kiriMat } from './far_sight.js';
import { KIRI, shiroKiri } from './shiro_kiri.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SHIRO_HYOU, ridgeH } from './shiro_hyou.js';
// 12/30 K1991 ?shiro=1（既定切）：城の部品の表（shiro_hyou.js）の史実の比高で、城の下の山を盛る
const SHIRO = typeof location !== 'undefined' && /[?&]shiro=1(&|$)/.test(location.search || '');

// 遠景の城の軽い形：櫓（井楼の脚と囲い・寄棟）・御殿（壁と大屋根）・門（二本の柱と冠木と小屋根）を頂点色の一つの形に
const FAR_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
// 12/12 クラウド F17（1.11 黒い三角の見回り・北条 h04 小田原 120秒／今川 i01 花倉 300秒）：遠景の城の櫓の脚・門柱は絵の無い暗い箱で、当たり（solids）が無い脚の脇へ本人が寄ると
//   カメラの 0.7m に脚が来て、画面の真ん中を幅二割の暗い板が上から下まで塞ぎ本人が隠れた。この軽い形だけ、目から三m より手前の面は描かない
//   （本人はカメラの四m半ほど先＝本人より手前の面だけが抜ける・遠目は同じ・影は元のまま）。?f17far=0 で前
if (typeof location === 'undefined' || !/[?&]f17far=0(&|$)/.test(location.search)) {
  FAR_MAT.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n\tif ( 1.0 / gl_FragCoord.w < 3.0 ) discard;'); };
  FAR_MAT.customProgramCacheKey = () => '遠景の城f17far';
}
if (KIRI) castleFog(FAR_MAT);   // 12/28：櫓・御殿・門を水色の影に潰さず、霧ごしに木と屋根の色を残す
function paintGeo(g, hex) {
  const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
function farShells(rt, P) {
  const W = rt.world, parts = [];
  const box = (x, y, z, w, h, d, rot, hex) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(rot); g.translate(x, y + h / 2, z); parts.push(paintGeo(g, hex)); };
  const roof = (x, y, z, w, d, h, rot, hex) => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.rotateY(rot); g.translate(x, y + h / 2, z); parts.push(paintGeo(g, hex)); };
  for (const y of P.yagura || []) {
    const [x, z] = y.at, g = W.heightAt(x, z), r = y.rot || 0, H = 5.2;
    for (const [lx, lz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) { const c = Math.cos(r), s = Math.sin(r); box(x + lx * c + lz * s, g, z - lx * s + lz * c, 0.28, H, 0.28, r, 0x4a3a2a); }
    box(x, g + H - 1.6, z, 3.1, 1.5, 3.1, r, 0x6b5a44);
    roof(x, g + H - 0.1, z, 4.4, 4.4, 1.5, r, 0x4f4a45);
    solidRect(x, z, 2.8, 2.8, r);   // K168：軽い形でも兵と本人が櫓の脚の内を抜けない
  }
  // 12/28 F85 ?f85shiro=1（既定切・K1726）：遠景の城も、御殿の軽い箱の代わりに今ある望楼型の天守（props.js）を座の所へ（近い城の座と同じ幅の決め方）。
  //   前は遠景の城（c14 高尾ほか）は座が建たず、本丸に任務の点が詰まって hon_tenshu.js も置けなかった
  //   幅は戦の定義の点（任務の行き先・敵の湧き口）を天守の当たりの外 1m に出す一番大きな幅（seatTenshuB）。収まらなければ御殿のまま
  const F85B = P.lordSeat && t7on('f85shiro') && noTen(rt) == null ? seatTenshuB(rt, P.lordSeat) : null;   // 1/02【天守の一か所】寺・砦（hon_tenshu.js NO_TEN）は御殿の軽い箱のまま
  if (F85B) {
    const L = P.lordSeat;
    try { rt.scene.add(tenshu(W, L.at[0], L.at[1], { rot: L.rot || 0, borou: true, b: F85B, floors: 3, base: 1.6, old: true, stone: 'nozura', team: 1, name: '天守', where: '本丸の天守' })); } catch (e) { console.warn(e); }
  } else if (P.lordSeat) {
    const L = P.lordSeat, [x, z] = L.at, g = W.heightAt(x, z), r = L.rot || 0;
    box(x, g, z, L.w || 11, 2.7, L.d || 7, r, 0xb8ab90);
    box(x, g + 2.35, z, (L.w || 11) + 0.1, 0.18, (L.d || 7) + 0.1, r, 0x2e2016);
    roof(x, g + 2.7, z, (L.w || 11) + 2.2, (L.d || 7) + 2.2, 2.6, r, 0x4d4842);
    solidRect(x, z, L.w || 11, L.d || 7, r);   // K168：御殿の壁を抜けない
  }
  for (const k of P.koguchi || []) {
    if (!k.at) continue;
    const [x, z] = k.at, g = W.heightAt(x, z), r = k.rot || 0, w = (k.w || k.w1 || 4.4) / 2 + 0.2, c = Math.cos(r), s = Math.sin(r);
    if (globalThis.__K666) globalThis.__K666.gates.push({ kind: 'shell', x, z, half: w + 0.2, rot: r });   // 12/19 F19：道具（mon_sukeru.mjs）だけの門の印（遠景の門は扉の無い門構え。遊ぶ時の __K665・門の脇の埋めには入れない）
    for (const sx of [-1, 1]) box(x + sx * w * c, g, z - sx * w * s, 0.36, 3.4, 0.36, r, 0x3e2e22);
    for (const sx of [-1, 1]) { const px = x + sx * w * c, pz = z - sx * w * s; solidSeg(px - .2, pz, px + .2, pz, .25); }   // 門柱
    box(x, g + 3.2, z, w * 2 + 0.8, 0.32, 0.4, r, 0x3a2a1c);
    roof(x, g + 3.5, z, w * 2 + 1.6, 1.8, 0.9, r, 0x4f4a45);
  }
  if (!parts.length) return null;
  const m = new THREE.Mesh(mergeGeometries(parts), FAR_MAT);
  m.castShadow = m.receiveShadow = true; m.name = '遠景の城の櫓と門';
  rt.scene.add(m);
  return m;
}

// 縄張りの座標を at へ動かした複製（元の plan は変えない）。scale で平面だけ縮める（段の高さ・堀の深さはそのまま）
// 12/28 T7 K1708・K1709（kaito 12/27「城は本来数千人をキープできるサイズ」「水堀ちゃんとでかく」）：曲輪の広さの合計を、籠もる人数×5 平方 m に近づける倍（1〜3）。堀の幅も同じ倍（20m まで）。
//   戦の定義の点（任務の行き先・湧き口・本陣）の「城の内か外か」と「堀の中か」が一つでも変わる倍は使わない。地面の端（260 か戦の地面）にも収める。?t7hiro=1 の時だけ・紙 docs/specs/t7_hirosa_1228.md
const T7ALL = /[?&]t7hiro=all(&|$)/.test(globalThis.location?.search || ''), T7HIRO = T7ALL || t7def('t7hiro');   // 12/29 K1794：既定で入・?t7hiro=0 で前
// =1 で広げるのは、広げて終わりまで勝ちで通った 12 戦だけ（12/28 一本ずつ）。=all は残りも（一乗谷・野田・小籠・寺部・掛川は 勝ち→負けか時間切れ）
const T7OK = new Set(['e02_kobama', 'e07_kasai', 'e12_osaki', 'e14_shiroishi', 'e15_hasedo', 'h01_kawagoe', 'm09_kozuki', 'm12_gassan1', 's10_kamou', 's14_minamata', 'u08_usui', 'u15_hasedo']);
// T7b：任務の点が塀のすぐ脇で広げられなかった戦は、点も城の真ん中から同じ倍で外へ送って広げる（2 倍まで）。=1 で入るのは終わりまで通った T7B だけ・=all は残りも
const T7B = new Set(['c02_asakura', 'd04_kanbara', 'd05_hanazawa', 'e13_sukagawa', 'h12_matsuyama', 'i03_tahara', 'm05_gassan', 's12_takahara', 'u11_nanao', 'u13_otate',
  'c05_sogo', 'c12_okamoto', 'c14_takao', 'd06_futamata', 'e09_matsukawa', 'e11_kogamori', 'i01_hanakura', 'i11_kariya', 'i15_kakegawa', 'u04_odawara', 'u09_honjo',
  'd02_minowa', 'd08_noda', 'i07_terabe', 'i13_hikuma']);   // 三本ずつ流し直して旗の有無で差が出なかった 4 戦（i05・u14 は旗ありの方が悪いので外す）   // 後の 11 戦は旗の有無どちらも勝てない（旗のせいと言えない・12/28 一本ずつ）
// 12/29 K1794：既定で入にする時に外す戦（七尾：描かずの流しで 1200 秒に届く流しが 広げて 3 本中 2・広げず 2 本中 0）。?t7hiro=1 を直に付ければ入る
const T7SOTO = /[?&]t7hiro=1(&|$)/.test(globalThis.location?.search || '') ? new Set() : new Set(['u11_nanao']);
const HITO_M2 = 5, HORI_MAX = 20, OKURI_MAX = 2;
// 城の真ん中からの距離だけを変える：元の城の半径 R0 の内は k 倍（内か外かが変わらない）、その外は R0×k×1.25 で元に戻るようになだらかに詰める
function okuru(def, at, R0, k) {
  const Ro = R0 * k * 1.25, seen = new Set(); let n = 0;
  const walk = (o, d) => {
    if (!o || typeof o !== 'object' || d > 7 || seen.has(o) || ArrayBuffer.isView(o) || o.isObject3D || o.isMaterial || o.isBufferGeometry) return; seen.add(o);
    if (Number.isFinite(o.x) && Number.isFinite(o.z) && !Object.isFrozen(o)) {
      const dx = o.x - at.x, dz = o.z - at.z, r = Math.hypot(dx, dz);
      if (r > 0 && r < Ro) { const m = (r <= R0 ? r * k : R0 * k + (r - R0) * (Ro - R0 * k) / (Ro - R0)) / r; o.x = at.x + dx * m; o.z = at.z + dz * m; n++; }
    }
    for (const key of Object.keys(o)) { if (d === 0 && (key === 'world' || key === 'spawn' || key === 'castlePlan')) continue; try { walk(o[key], d + 1); } catch (e) { /* 読めない物は飛ばす */ } }
  };
  walk(def, 0); return n;
}
function pointsOf(def) {
  const out = [], seen = new Set();
  const walk = (o, d) => {
    if (!o || typeof o !== 'object' || d > 7 || seen.has(o) || ArrayBuffer.isView(o) || o.isObject3D || o.isMaterial || o.isBufferGeometry) return; seen.add(o);
    if (Number.isFinite(o.x) && Number.isFinite(o.z)) out.push([o.x, o.z]);
    for (const k of Object.keys(o)) { if (k === 'castlePlan' || k === 'world' && d === 0) continue; try { walk(o[k], d + 1); } catch (e) { /* 読めない物は飛ばす */ } }
  };
  walk(def, 0); return out;
}
function hiroi(def, plan, at, scale, flip, team) {
  let f = def._force0 || def.force; try { if (typeof f === 'function') f = f(); } catch (e) { f = null; }
  const n = f && +(team === 0 ? f.a : f.b), ks = plan.kuruwa || [];
  let A = 0; for (const k of ks) { let a = 0; k.poly.forEach((p, i) => { const q = k.poly[(i + 1) % k.poly.length]; a += p[0] * q[1] - q[0] * p[1]; }); A += Math.abs(a) / 2 * scale * scale; }
  const rec = (k) => { def._t7hiro = { n, A: Math.round(A), want: +want.toFixed(2), k: +k.toFixed(2) }; return scale * k; };
  let want = n > 0 && A > 0 ? Math.max(1, Math.min(3, Math.sqrt(n * HITO_M2 / A))) : 1; if (want <= 1.05) return rec(1);
  if (!T7ALL && T7SOTO.has(def._t7id)) return rec(1);
  // 本人が始めから城の中（城の半径の内）にいる戦は広げない：守る口と口が離れ、小田原 h02 は 2 勝 1 敗→0 勝 3 敗になった（12/28・広げた所は城の中だけ）
  let R0 = 0; for (const k of ks) for (const p of k.poly) R0 = Math.max(R0, Math.hypot(p[0], p[1]) * scale);
  if (def.spawn && Math.hypot((def.spawn.x || 0) - at.x, (def.spawn.z || 0) - at.z) < R0) return rec(1);
  const P = pointsOf(def), sg = flip ? -1 : 1, seg = (x, z, a, b) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); };
  let R = 0; for (const k of ks) for (const p of k.poly) R = Math.max(R, Math.hypot(p[0], p[1]) * scale);
  const room = Math.max(260, def.world.groundHalf || 180) - 12 - Math.max(Math.abs(at.x), Math.abs(at.z));
  // 点ごとの印：どの曲輪の内か（縁の外 3m までは内とみなす）・堀の中か
  const mark = (s) => P.map(([x, z]) => { const lx = (x - at.x) / s * sg, lz = (z - at.z) / s * sg; let m = '';
    ks.forEach((k, i) => { if (inPoly(k.poly, lx, lz) || k.poly.some((p, j) => seg(lx, lz, p, k.poly[(j + 1) % k.poly.length]) * s < 3)) m += i + ','; });
    for (const h of plan.hori || []) if (h.pts) for (let j = 1; j < h.pts.length; j++) if (seg(lx, lz, h.pts[j - 1], h.pts[j]) < (h.w ?? 6) / 2 / scale) { m += 'h'; break; }
    return m; }).join('|');
  const m0 = mark(scale);
  let k0 = 1;
  for (let k = Math.min(want, R ? room / (R * 1.1) : want); k > 1.05; k -= 0.05) if (mark(scale * k) === m0) { k0 = k; break; }
  if (!T7OK.has(def._t7id) && def._t7id !== 'i09_marune' && (T7ALL || T7B.has(def._t7id))) {   // i09 は城が二つ（二度呼ばれて点が二度動く）ので送らない
    const k = Math.min(want, OKURI_MAX, R ? room / (R * 1.1) : 1);
    if (k > 1.05 && k > k0 + 0.1) { const moved = okuru(def, at, R, k); const r = rec(k); def._t7hiro.okuri = moved; return r; }
  }
  return rec(k0);
}
// flip：城を半回り（180度）回して置く（大手を +z へ向ける。11/21 クラウド42：春日山・海津を戦の側へ向けるため）
export function placePlan(plan, at, top = 0, scale = 1, flip = false) {
  const f = flip ? -scale : scale, R = (r) => (flip && r != null ? r + Math.PI : r);
  const dx = at.x, dz = at.z, M = (p) => [p[0] * f + dx, p[1] * f + dz], MM = (a) => a.map(M);
  return {
    ...plan,
    ...(T7HIRO && scale > 1.05 ? { lifeDense: Math.max(plan.lifeDense || 0, 1.5) } : {}),   // 広げた曲輪ががらんと空かないよう、面積に応じて小屋・蔵を縁に足す（一つの曲輪に 10 まで・同じ束）
    kuruwa: plan.kuruwa.map((k) => ({ ...k, level: (typeof k.level === 'function' ? k.level(() => 0) : k.level) + top, poly: MM(k.poly), ...(k.wallPoly ? { wallPoly: MM(k.wallPoly) } : {}), ...(k.bankOff ? { bankOff: MM(k.bankOff) } : {}),
      gapAt: k.gapAt ? (Array.isArray(k.gapAt[0]) ? MM(k.gapAt) : M(k.gapAt)) : k.gapAt })),
    koguchi: (plan.koguchi || []).map((g) => ({ ...g, rot: R(g.rot), at: g.at && M(g.at), sideFire: g.sideFire && g.sideFire.map(([x, z, r, n]) => [...M([x, z]), r, n]) })),
    paths: (plan.paths || []).map((p) => ({ ...p, pts: MM(p.pts) })),
    hori: (plan.hori || []).map((h) => ({ ...h, pts: MM(h.pts), ...(T7HIRO && scale > 1 ? { w: Math.min(HORI_MAX, (h.w ?? 6) * scale) } : {}) })),
    yagura: (plan.yagura || []).map((y) => ({ ...y, rot: R(y.rot), at: M(y.at) })),
    yokoya: (plan.yokoya || []).map((y) => ({ ...y, dir: R(y.dir), at: M(y.at) })),
    lordSeat: plan.lordSeat && { ...plan.lordSeat, rot: R(plan.lordSeat.rot), at: M(plan.lordSeat.at) },
    taba: (plan.taba || []).map(M),
  };
}

export function withCastle(def, { plan, at, lift = 0, radius = 0, team = 1, mon, scale = 1, flip = false, life = true, guards = false, near = false, realGates = false } = {}) {
  if (T7HIRO && (T7ALL || T7OK.has(def._t7id) || T7B.has(def._t7id))) scale = hiroi(def, plan, at, scale, flip, team);
  const old = def.world.height;
  // 城の広がり（曲輪の外枠の半径）。山の裾はその1.6倍まで
  let R = radius;
  if (!R) for (const k of plan.kuruwa) for (const [x, z] of k.poly) R = Math.max(R, Math.hypot(x, z) * scale);
  // K1991 ?shiro=1：表の比高に足りない分を盛る。城の外枠（R の 1.05 倍）の内は丸ごと持ち上げ、外は尾根の形で麓へ下ろす（地面の格子 260 の内まで）
  let hillR = R * 1.6, flat = 0, added = 0;
  const row = SHIRO && SHIRO_HYOU[plan.name];
  if (row && row.hikou) {
    let foot = Infinity; const fr = Math.min(250, R * 2.2);
    for (let a = 0; a < 16; a++) foot = Math.min(foot, old(at.x + Math.cos(a * 0.3927) * fr, at.z + Math.sin(a * 0.3927) * fr));
    const lvTop = Math.max(...plan.kuruwa.map((k) => (typeof k.level === 'number' ? k.level : 0)));   // 一番高い曲輪（本丸）の段
    const add = row.hikou - (old(at.x, at.z) + lift + lvTop - foot);
    if (add > 0) { lift += add; added = add; flat = R * 1.05; hillR = Math.max(flat + 10, Math.min(Math.max(hillR, flat + lift / 0.36), 248 - Math.max(Math.abs(at.x), Math.abs(at.z)))); }
    if (globalThis.__shiroProbe) globalThis.__shiroProbe.push({ name: plan.name, hikou: row.hikou, add: +add.toFixed(1), foot: +foot.toFixed(1), R: +R.toFixed(1), hillR: +hillR.toFixed(1) });
  }
  let top = old(at.x, at.z) + lift;
  let P = placePlan(mon ? { ...plan, mon } : plan, at, top, scale, flip);
  // 城と山の裾が地面の格子（既定 180）の外に出ると、平らな遠景の野に建物が浮く。要る分だけ広げる（260 まで。広げすぎると重い）
  const need = Math.ceil(Math.max(Math.abs(at.x), Math.abs(at.z)) + (flat ? hillR : R * (lift ? 1.6 : 1.1)) + 12);
  if (need > (def.world.groundHalf || 180)) def.world.groundHalf = Math.max(def.world.groundHalf || 180, Math.min(260, need));
  if (need > 260) console.warn('城が地面の外へ出る：at を中へ寄せるか scale を小さく', plan.name, need);
  // K1991：盛る山は丸い椀にせず、曲輪の並びの長い向きに伸びる尾根にする（山城は尾根に曲輪を連ねる）。
  //   城の外枠（曲輪の点の長方形・5% 広げる）の内は丸ごと持ち上げ、横は約 27 度（高天神の 100m を約 200m で下る急さ）で下ろし、尾根の向きは二倍の長さで裾へ。
  //   向きごとに坂の長さを 25% 揺らして、尾根の張り出し（尾根）と谷を作る（同じ城なら毎回同じ形）
  let RG = null;
  if (flat) {
    const pts = P.kuruwa.flatMap((k) => k.poly || []), n = pts.length || 1;
    const cx = pts.reduce((a, p) => a + p[0], 0) / n, cz = pts.reduce((a, p) => a + p[1], 0) / n;
    let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of pts) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); }
    const th = 0.5 * Math.atan2(2 * sxz, sxx - szz), c = Math.cos(th), sn = Math.sin(th);
    let Lu = 0, Lv = 0; for (const [x, z] of pts) { Lu = Math.max(Lu, Math.abs((x - cx) * c + (z - cz) * sn)); Lv = Math.max(Lv, Math.abs(-(x - cx) * sn + (z - cz) * c)); }
    Lu *= 1.05; Lv *= 1.05;
    // 山の裾は地面の格子（260 まで）の外、遠景の地面（world_scenery.js buildFarLand・格子の外 150m）まで延ばす（def.farLift で持ち上げる）
    // 急さ 0.5（約 27 度）から始め、戦場の半分より多くが 30m 超の坂に埋まる時は 0.6・0.75 と急にして裾を狭める
    const gh2 = Math.max(260, def.world.groundHalf || 180), room = gh2 + 438 - Math.max(Math.abs(cx), Math.abs(cz));
    const ml = Math.min(def.world.moveLim || 1e9, def.world.groundHalf || 180) * 0.9;
    let run = 10, runU = 10, buried = 81;
    for (const k of [0.5, 0.6, 0.75]) {
      run = Math.max(10, Math.min(lift / k, room - Lv)); runU = Math.max(10, Math.min(run * 2, room - Lu));
      RG = { cx, cz, c, sn, Lu, Lv, run, runU }; buried = 0;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (ridgeH(RG, lift, -ml + i * ml / 4, -ml + j * ml / 4) > 30) buried++;
      if (buried <= 40) break;
    }
    const fe0 = def.world.farExt;
    { const ext = Math.ceil(Math.max(Math.abs(cx), Math.abs(cz)) + Math.max(Lu + runU, Lv + run) + 12 - gh2); if (ext > 150) def.world.farExt = Math.min(450, Math.max(def.world.farExt || 150, ext)); }   // 遠景の地面を山の裾まで延ばす（world_scenery.js）
    hillR = Math.max(Lu + runU, Lv + run) + Math.hypot(cx - at.x, cz - at.z);
    // 守り：遠景の地面の内に下ろす坂の幅が無く、急さが 0.75（約 37 度）を超える城は盛らない（尖った山と坂の白い三角が出た＝月山富田 12/30）。盛らなかった事は __shiroProbe に残す
    // 守り二つ目：戦の動ける広さ（moveLim）の半分より多くが 30m 超の坂に埋まる城も盛らない（七尾 12/30：戦場ぜんぶが坂になり麓が 100m になった）
    if (lift / run > 0.76 || buried > 40) {
      if (globalThis.__shiroProbe) globalThis.__shiroProbe.push({ name: plan.name, 入らない: true, 急さ: +(lift / run).toFixed(2), 坂の幅: +run.toFixed(1), 埋まる: buried + '/81' });
      console.warn('城の部品の表：坂の幅が足りず比高を盛らない', plan.name, +(lift / run).toFixed(2));
      def.world.farExt = fe0; lift -= added; flat = 0; RG = null; hillR = R * 1.6; top = old(at.x, at.z) + lift; P = placePlan(mon ? { ...plan, mon } : plan, at, top, scale, flip);
    }
  }
  const hill = (x, z) => {
    if (!lift) return 0;
    if (RG) return ridgeH(RG, lift, x, z);
    const d = Math.hypot(x - at.x, z - at.z) / (R * 1.6);
    return d >= 1 ? 0 : lift * (1 - d * d) * (1 - d * d);
  };
  if (RG) {   // 遠景の地面（格子の外）へ続く山の裾：格子の縁の高さに足りない分を farLift で足す（buildFarLand は縁の高さ＋うねり＋farLift）
    const prevFL = def.world.farLift, gh = () => def.world.groundHalf || 180, cl = (v) => Math.max(-gh(), Math.min(gh(), v));
    def.world.farLift = (x, z, o) => (prevFL ? prevFL(x, z, o) || 0 : 0) + hill(x, z) - hill(cl(x), cl(z));
  }
  if (RG) { const need2 = Math.ceil(Math.max(Math.abs(RG.cx), Math.abs(RG.cz)) + Math.max(RG.Lu + RG.runU, RG.Lv + RG.run) + 12); if (need2 > (def.world.groundHalf || 180)) def.world.groundHalf = Math.max(def.world.groundHalf || 180, Math.min(260, need2)); /* 広い戦（384 など）を 260 へ縮めない */ }
  const HORI = P.hori.map((h) => horiboriHeight(h.pts, { depth: h.deep ?? 2, width: h.w ?? 6 }));
  const base = (x, z) => { let h = old(x, z) + hill(x, z); for (const f of HORI) h += f(x, z); return h; };
  const castleH = heightOf(P, base, 3);
  def.world.height = (x, z) => castleH(x, z);
  // 城の中と堀の上に木を生やさない
  const td = def.world.treeDensity;
  def.world.treeDensity = (x, z) => (Math.hypot(x - at.x, z - at.z) < R + 12 ? 0 : td ? td(x, z) : 1);
  // 戦の森（groves）は treeDensity を見ないので、城にかかる森は置かない（11/21 クラウド35：u15 長谷堂・u08 臼井・u09 本庄で曲輪の中に杉が立った。
  //   城の外へずらすと、新しい所の木の束の分だけ描く回数が増えた）
  if (def.world.groves) def.world.groves = def.world.groves.filter((g) => Math.hypot(g.x - at.x, g.z - at.z) >= R + 12 + g.r * 0.5);
  const setup = def.setup;
  def.setup = function (rt) {
    const n0 = rt.scene.children.length;
    // life: false＝城の中の兵と暮らしを置かない（遠景の城・11/21 クラウド42 川中島の海津）
    try {
      if (near) rt.flags.castle = buildCastlePlan(rt, P, { baseHeight: base, edgeW: 3, buildGates: true, buildTowers: true, life, team, interiorGuards: guards });
      else {
        // 遠景：塀・土塁・堀・暮らしの小屋（束）は共通の作り、櫓・御殿・門は軽い形
        // 遠景の水堀は空堀にする：水面は一枚の平らな板で、細い堀・曲がった堀では描く地面（2.5 歩の格子）の溝と合わず、
        //   宙に浮いた青い四角に見えた（海津の三日月堀。幅を7歩に広げても直らなかった。11/21 クラウド35）
        const dry = P.hori.map((h) => ({ ...h, water: false, kind: h.kind === 'mizubori' ? 'karabori' : h.kind }));
        rt.flags.castle = buildCastlePlan(rt, { ...P, hori: dry, yagura: [], lordSeat: null }, { baseHeight: base, edgeW: 3, buildGates: realGates, buildTowers: false, buildSeat: false, life, team, interiorGuards: false });
        rt.flags.castleShell = farShells(rt, realGates ? { ...P, koguchi: [] } : P);
      }
    }
    catch (e) { console.warn('城を建てられなかった', e); }
    try { let low = Infinity; for (const k of P.kuruwa) for (const [x, z] of k.poly) low = Math.min(low, rt.world.heightAt(x, z)); kiriSight(rt.scene.children.slice(n0), rt.world, at.x, at.z, R * (lift ? 1.9 : 1.5)); shiroKiri(rt, at, R, low, Math.max(...P.kuruwa.map((k) => k.level))); } catch (e) { console.warn('城の霧', e); }
    const out = setup.call(this, rt);
    // 12/28：戦の側の設営が後から足す門・武者走り・屋根も同じ霧に（城の近くの物だけ。兵・旗は kiriSight が外す）
    try { kiriSight(rt.scene.children.slice(n0), null, at.x, at.z, R * (lift ? 1.9 : 1.5)); for (const k of ['wood', 'iron']) kiriMat(castleMat(k)); /* 束（kit:・武者走り）が後から使う材質 */ } catch (e) { console.warn('城の霧', e); }
    return out;
  };
  def.castlePlan = P;
  def.castleTeam = team;   // 12/12 F41：城の持ち主の側（wall_volley ④ の ?f41wall が、本人の城の塀の裏に敵の撃ち手を据えないために見る）
  return def;
}
