// 12/28 F85 ?f85shiro=1（既定切・K1726 kaito 12/27「天守がない城攻め戦はおかしい」「本丸が空」）
//   戦ごとに作った城（八王子・小田原ほか）は城主の座（castle_plan.js の lordSeat）を通らず、天守が無かった。
//   全戦が通る組み終わり（battle.js の setupTail）で一度だけ呼び、本丸の内の平らで空いた所に、今ある望楼型の天守（props.js tenshu）を建てる。
//   本丸の場所：① castle_plan.js が座を建てなかった時に残す本丸の曲輪の形（rt._f85hon）② 右上の地図の城の印（map_sites.js の sitesOf の castle）
//   空いた所：建物の当たり（SOLIDS）・柵や塀（army.structs）・兵に重ならず、足もとの地面の差が 2m まで。見つからなければ建てない
import { t7on } from './t7_flag.js';
import { tenshu, yagura, SOLIDS } from './props.js';
import { NAKA } from './naka.js';
import { inPoly, polyCenter } from './castle_plan.js';
import { sitesOf } from './map_sites.js';

const ON = () => t7on('f85shiro');
// 1/02 kaito2 フル三【天守の一か所】（紙 docs/specs/k0102_noten.md）：城でない所（寺・砦）には共通の天守を建てない。表は戦の id。
//   値 'yagura'＝本丸が空にならないよう、天守の代わりに今ある物見櫓（props.js yagura）を同じ探し方の空いた所へ一つ。0＝その戦が自分で本丸を埋める（伊賀＝本堂の跡と陣小屋・座のある戦＝御殿のまま）。
//   城（土の山城を含む）は K1726（kaito 12/27「天守がない城攻め戦はおかしい」）のまま建てる。?k0102noten=0 で前（伊賀は前の旗 ?sj0102ten=0 でも前）
export const NO_TEN = { iga: 0, echizen_ikko: 0, mvp_toride: 0, i09_marune: 'yagura' };
export function noTen(rt) {
  const id = rt?.world?.def?.battleId || rt?.def?.id, q = globalThis.location?.search || '';   // 戦の id（k780_jikan.js と同じ取り方）
  if (!id || !(id in NO_TEN) || /[?&]k0102noten=0(&|$)/.test(q) || (id === 'iga' && /[?&]sj0102ten=0(&|$)/.test(q))) return null;
  return NO_TEN[id] || 0;
}
const B = 7, FOOT = B + 3 + 4;
let foot = FOOT, uR = 1.42;   // 一度目で空きが無い本丸（狭い・御殿の詰まった城）は、二度目に一回り小さい天守（幅 6・足もと 10m）で探す   // 天守の幅・足もとの当たり（石垣の台＋まわりの空き）

function segDist(px, pz, ax, az, bx, bz) {
  const ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((px - ax) * ex + (pz - az) * ez) / L));
  return Math.hypot(px - ax - ex * t, pz - az - ez * t);
}
function freeAt(rt, x, z, poly, lv) {
  const h = foot / 2, W = rt.world;
  const cs = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
  if (poly && cs.some(([a, b]) => !inPoly(poly, a, b))) return false;
  const hs = [[x, z], ...cs].map(([a, b]) => W.heightAt(a, b));
  if (Math.max(...hs) - Math.min(...hs) > 2) return false;
  if (lv != null && Math.min(...hs) < lv - 1) return false;   // 地図の印だけの城：本丸の高さより下（城下・堀の外）へ出さない
  for (const o of SOLIDS) if (o.x0 < x + h && o.x1 > x - h && o.z0 < z + h && o.z1 > z - h) return false;
  for (const s of rt.army?.structs || []) {
    if (!s.alive) continue;
    if (s.seg) { if (segDist(x, z, ...s.seg) < h * 1.42) return false; }
    else if (Number.isFinite(s.x) && Math.hypot(s.x - x, s.z - z) < h * 1.42 + (s.r || 2)) return false;
  }
  for (const [px, pz, r] of rt._f85pts || []) if (!clear(px - x, pz - z, r, h + 2, h + 2)) return false;   // 任務の行き先・敵の湧き口・本陣・道（戦の定義の点）を塞がない（輪の大きな行き先は輪の内の外側へ着ける）
  for (const u of rt.army?.units || []) if (u.alive && u.pos && Math.hypot(u.pos.x - x, u.pos.z - z) < h * uR) return false;
  return true;
}
function spotNear(rt, cx, cz, poly, R) {
  const c = [];
  for (let gx = -R; gx <= R; gx += 2) for (let gz = -R; gz <= R; gz += 2) c.push([gx * gx + gz * gz, cx + gx, cz + gz]);
  c.sort((a, b) => a[0] - b[0]);
  const lv = poly ? null : rt.world.heightAt(cx, cz);
  for (const [, x, z] of c) if (freeAt(rt, x, z, poly, lv)) return [x, z];
  return null;
}
// 戦の定義の中の点（任務の at・敵の from・本陣 honjin・道 route・虎口など {x,z} か at:[x,z] の全部）。天守の足もとから外す
export function defPoints(rt) {
  if (rt._f85ptsAll) return rt._f85ptsAll;
  const pts = [], seen = new Set();
  const walk = (o, d) => {
    if (!o || typeof o !== 'object' || d > 7 || seen.has(o) || o.isObject3D || o.isMaterial || o.isBufferGeometry || ArrayBuffer.isView(o)) return;
    seen.add(o);
    if (Number.isFinite(o.x) && Number.isFinite(o.z)) pts.push([o.x, o.z, 0]);
    else if (o.at && Number.isFinite(o.at.x) && Number.isFinite(o.at.z) && Number.isFinite(o.r)) { pts.push([o.at.x, o.at.z, o.r]); seen.add(o.at); }   // 行き先の輪（r）を持つ任務：輪の内のどこへ着いてもよい
    else if (Array.isArray(o.at) && Number.isFinite(o.at[0])) pts.push([o.at[0], o.at[1], Number.isFinite(o.r) ? o.r : 0]);
    for (const k of Object.keys(o)) { try { walk(o[k], d + 1); } catch (e) { /* 読めない物は飛ばす */ } }
  };
  try { walk(rt.def, 0); } catch (e) { /* 点が取れなくても */ }
  return (rt._f85ptsAll = pts);
}
// 点が天守の当たり（半幅 hw・半奥 hd）に塞がれないか：当たりの外 1m に出ているか、行き先の輪が当たりの対角＋2m より大きい（輪の内の外側に着ける）
const clear = (lx, lz, r, hw, hd) => Math.abs(lx) > hw + 1 || Math.abs(lz) > hd + 1 || r >= Math.hypot(hw, hd) + 2;
// 座（御殿）の所に建てる天守の幅：御殿の床に収まる幅から 5m まで縮め、戦の定義の点（座の点そのものは除く）が天守の当たりの外 1m に出る一番大きな幅。無ければ null（御殿のまま）
export function seatTenshuB(rt, L) {
  const pts = defPoints(rt).filter(([x, z]) => Math.hypot(x - L.at[0], z - L.at[1]) > 0.5), c = Math.cos(L.rot || 0), s = Math.sin(L.rot || 0);
  for (let b = Math.max(6, Math.min(8.5, Math.min(L.w || 11, (L.d || 7) + 4))); b >= 5; b -= 0.5) {
    const hw = (b + 3) / 2, hd = (b * 0.86 + 3) / 2;
    if (pts.every(([x, z, r]) => { const dx = x - L.at[0], dz = z - L.at[1]; return clear(dx * c - dz * s, dx * s + dz * c, r, hw, hd); })) return b;
  }
  return null;
}
export function placeHonTenshu(rt) {
  if (!ON() || !rt?.world || !rt.scene || rt._f85honDone) return 0;
  rt._f85honDone = true;
  const have = () => NAKA.list.filter((I) => I.kind === 'tenshu');
  const nt = noTen(rt); if (nt === 0) return 0;   // 寺・砦で、本丸を自分で埋める戦
  if (have().length) return 0;   // 天守のある戦（座の天守・戦が建てた天主）には足さない（一戦に一つ。前は有岡・信貴山・岩村などで二つ目が立った）
  rt._f85pts = defPoints(rt);
  const want = [];
  for (const k of rt._f85hon || []) { const c = polyCenter(k.poly); want.push({ x: c.x, z: c.z, poly: k.poly, name: k.name }); }
  try { for (const s of sitesOf(rt)) if (s.k === 'castle' && !s.noTen && !want.some((w) => Math.hypot(w.x - s.x, w.z - s.z) < 60)) want.push({ x: s.x, z: s.z, poly: null, name: s.name }); } catch (e) { /* 地図の印が無くても */ }
  let n = 0;
  for (const w of want) {
    if (have().some((I) => Math.hypot(I.x - w.x, I.z - w.z) < 80)) continue;   // 近くに天守がもうある城は足さない
    let R = 22;
    if (w.poly) { const xs = w.poly.map((p) => p[0]), zs = w.poly.map((p) => p[1]); R = Math.ceil(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2) + 2; }
    foot = FOOT; let b = B, at = spotNear(rt, Math.round(w.x), Math.round(w.z), w.poly, R);
    if (!at) { foot = 10; b = 6; at = spotNear(rt, Math.round(w.x), Math.round(w.z), w.poly, R); }
    if (!at) { foot = 9; uR = 1; at = spotNear(rt, Math.round(w.x), Math.round(w.z), w.poly, R); }   // 三度目：石垣の台の際まで（空き 0.8m）・兵は足もとの内だけ避ける
    uR = 1.42;
    if (!at) { (rt._f85honMiss || (rt._f85honMiss = [])).push(w.name || `${Math.round(w.x)},${Math.round(w.z)}`); continue; }
    (rt._f85tenAt || (rt._f85tenAt = [])).push([at[0], at[1], foot / 2 + 2]);   // 後から置く曲輪の小屋（castle_plan の暮らし・castle_bldg）はここを避ける
    if (nt === 'yagura') { try { rt.scene.add(yagura(rt.world, at[0], at[1], {})); (rt._k0102ntAt || (rt._k0102ntAt = [])).push([at[0], at[1]]); n++; } catch (e) { console.warn(e); } break; }   // 砦：天守でなく物見櫓
    try { rt.scene.add(tenshu(rt.world, at[0], at[1], { floors: 3, b, base: 1.6, borou: true, old: true, stone: 'nozura', team: 1, name: '天守', where: '本丸の天守' })); n++; } catch (e) { console.warn(e); }
    if (n) break;   // 一戦に一つ（城が二つある戦は先の本丸＝castle_plan の本丸か地図の初めの城だけ）
  }
  return n;
}

// 12/28 F85 ?f85mieru=1（既定切・K1713 kaito 12/27「囲む側なら、囲んでいる的の城・砦がちゃんと見えるようにしないと攻城戦の感じが伝わらない」）
//   量った数（docs/status/f85_shiro/k1713_mieru.md）：城の印のある 73 戦で始めの所から城が見える 0%。根＝霧の届き 80〜95m・カメラの遠い切り 150m（main.js）に、城が 200〜1000m 先。
//   一か所：組み終わりで一度だけ、本人の立つ所から一番近い的の城までの遠さ＋80m（450m まで）を「城の見通し」にし、霧の届き（world_update.js）とカメラの遠い切り（world.js の viewFar）の下限にする。
//   兵と景色を切る遠さ（W.vis）は変えない＝描く兵・建物の数と敵を見つける遠さはそのまま。iPhone の景色の切り（scenery_cull.js）は天守だけ userData.scMul で外す
const MIERU = () => typeof location !== 'undefined' && /[?&]f85mieru=1(&|$)/.test(location.search);
export function castleView(rt) {
  if (!MIERU() || !rt?.world || !rt.camera || rt._f85farDone) return 0;
  rt._f85farDone = true;
  const P = rt.player?.pos || rt.playerUnit?.pos || rt.camera.position;   // 組み終わりに本人がまだ居ない戦（墨俣）はカメラの所から
  const pts = [];
  try { for (const s of sitesOf(rt)) if (s.k === 'castle' || s.k === 'fort') pts.push([s.x, s.z]); } catch (e) { /* 印が無くても */ }
  const T = NAKA.list.filter((I) => I.kind === 'tenshu');
  if (!pts.length) for (const I of T) pts.push([I.x, I.z]);
  if (!pts.length) return 0;
  const d = Math.min(...pts.map(([x, z]) => Math.hypot(x - P.x, z - P.z)));
  const far = Math.min(450, d + 80);   // 始めの所から動いても（本人は始めに数十 m 動く）見える余裕 80m
  rt._f85far = far;
  // カメラの遠い切りは world.js の viewFar が毎コマ rt._f85far＋20 へ（戦を出れば戦が無くなり元の 150m）
  // 天守（中に入れる建物の印 NAKA と同じ所の舞台の子）を iPhone の景色の切りから外す
  for (const o of rt.scene.children) {
    const p = o.position; if (!p) continue;
    if (T.some((I) => Math.hypot(I.x - p.x, I.z - p.z) < 3)) o.userData.scMul = Math.max(o.userData.scMul || 1, far / 60);
  }
  return far;
}
