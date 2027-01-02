// 12/27 城攻めの共通の部品（kaito の手本 shirozeme_1227_01〜04・紙 docs/specs/siege_common_1227.md）。?siege1227=1 の時だけ働く（無い時は今と同じ）。
//   皆が通る一か所＝siege_feel.js の siegeFeelTick から毎コマ呼ばれる。戦のファイルは触らない。本物の兵は一人も足さない。
//   ① 横矢の口：門の外の道（虎口・馬出）に居る寄せ手を、道の横の塀・櫓の上に居る本物の弓・鉄砲の守り手が横から撃つ（陰の割り無し）
//   ② 落とす守り手：梯子・素手で登る兵へ、塀の天端の守り手が石を投げ、槍で突き落とす（落ちた兵は今の落とし方で倒れる・消さない）
//   ③ 水堀：水に浸かった寄せ手は①の的に先に選ばれ、傷は一・五倍。深い堀には舟橋を一本（castle_parts.js funabashi）
//   ④ 門の外の道の両脇に寄せ手の幟（今の幟の決まり＝兵が 8m の内に居る時だけ立つ）
//   ⑤ 囲みの陣：塀の外 70m の輪に寄せ手の備（world.addDistantArmy＝霧の奥だけ描く軽い作り）。一組目は門の軸の上（後続）
// 12/27 二回目（砦攻め・kaito「城攻め砦攻め」と手本 05・06）：
//   ⑥ 砦の見立て：柵・土塁・切岸で囲った土の砦（墨俣ほか・門も塀も無い）も守り手の側として数える（castleSide の二巡目）
//   ⑦ 堀の底の撃ち下ろし：門の無い城・砦でも、空堀の底（world.def.horiAt）・水堀に居る寄せ手を、上に居る本物の弓・鉄砲が撃つ（傷 一・五倍）
//   ⑧ 援護：登る兵の先の守り手を、竹束の陰・井楼の上の寄せ手の鉄砲と弓が撃ち、塀の下の槍が突く（②の逆向き）
//   ⑨ 竹束を押して寄せる：siege_yose.js が寄せ手の鉄砲・弓の組の前に据える竹束を、組が進む間は前について動かす（s27Taba）
// 12/27 四回目（kaito 19時半「狭間・石落とし・櫓門の二階・石垣を登る・枡形虎口・鏡石・柵で囲む、全部できてる？」）：
//   ⑩ 狭間：塀の陰（天端より下）に立つ本物の弓・鉄砲は、塀の狭間の位置から撃つ（鉄砲は穴に火と煙。army の今の flash・smoke の束を使い回す）
//   ⑪ 櫓門の二階：門から 14m の内の守り手の弓・鉄砲は、二回に一度 渡櫓の窓から撃つ（守り手が居なければ撃たない＝K432）
//   ⑫ 石落とし：閉じた櫓門に取り付いた寄せ手（丸太の組）へ、門の真上の口から石と鉄砲。櫓・台の上の守り手の足もとへ寄った者にも石
//   ⑬ 素手でよじ登る：塀・石垣の根に着いて手の空いた寄せ手の槍・刀が、はしご無しで登る（siege_ladder.js の今の startWallClimb。同時に三人まで・②が落とす）
//   ⑭ 枡形：破れた門の内（四角い庭）に入った寄せ手を、三方の塀・櫓の守り手が撃つ（門が破れて 150 秒の間）
//   ⑮ 鹿垣：囲みの陣の前に、城をぐるりと囲む柵の線（castle_parts.js shishigaki＝柱と横木の束 二つ・当たり無し）
// 12/27 五回目（K1712 kaito「橋を渡ってる途中でたくさん撃たれたり」）：
//   ⑯ 橋の上：門の外の道の的選びで、橋（水堀・空堀の真上の床）・土橋（両脇が堀）の上の寄せ手を一番に。橋に的が居る間は撃つ間が半分（〇・七秒）・傷は一・五倍。歩いて動く的へ当てる（着いた所から 3m の内・siege1227Land）
//      竹束の陰（2.6m の内）は二本に一本だけ。橋の上で撃たれて倒れた兵は横へずれて堀へ落ちる（消さない・堀の底か水面に横たわる）
// 飛ぶ矢・石は siege_feel.js の十二枠を借りる（launch）。毎コマの new は無い（forNear へ渡す関数は下に据え置き）。
// 12/30 K1973（kaito「集め終わったらゲームに反映」・紙 docs/specs/shirozeme_shiryou_1230.md の 2-2 ⑦「取った曲輪に旗を立てる」・7 章の 5）：
//   ⑳ 取った口の旗：守り手の門が破れた・開いた後、その門の内（枡形の庭）に寄せ手の家の幟を二本置く。幟は orphan_flags.js の決まり（K2・9m 内の同じ家の本物の兵が持つ・持ち手が居なければ隠す）に任せる
//      ＝寄せ手がなだれ込んだ口にだけ寄せ手の旗が入り、字を使わずに「この口は落ちた」と分かる。本物の兵は足さない。門ごとに一度だけ・全部で四つの門（携帯 二つ）まで。?s27toru=1 の時だけ（既定は切）
//   ㉑ 取った口の奥の煙：⑳と同じ時に、門の内 22m の奥から黒い煙の柱を一本（二本・携帯 一本まで・同じ旗）
import * as THREE from 'three';
import { FL } from './floors.js';
import { nobori } from './props.js';
import { MEM_TIGHT } from './settings.js';
import { forClimbers, knockClimber, startWallClimb } from './siege_ladder.js';
import { funabashi, shishigaki } from './castle_parts.js';
import { nearTaba, placeTaba } from './taketaba.js';
import { siege1227On } from './siege1227_on.js';
import { umeTick } from './siege_ume.js';   // 12/29 K1818 ⑲ 堀を埋める（docs/specs/k1818_shiro_1229.md）

export { siege1227On };

const MORI_OLD = /[?&]s27mori=0\b/.test(typeof location !== 'undefined' ? location.search : '');
const YOKO_T = 1.4, DROP_T = 1.6;                 // 全戦合わせての間（秒）
const ISHI_T = 2.6, SUDE_T = 3, SUDE_MAX = 3, MASU_SEC = 150;   // ⑫石落とし・⑬素手の登り（同時に三人まで）・⑭枡形の撃ち下ろしの間
const HASHI_DMG = 3.2;   // ⑯ 橋の上の的の傷の倍（物差し＝渡る間に 2〜4 割が倒れる）
// 12/29 K1818（上田で本人の損が 旗なし 233〜698 → 旗あり 621〜961。増えた分は枡形・二の門の横矢で、毎 1.4 秒の的の籤に本人が入り、止まるたびに射られていた）：
//   塀の組の決まり（b_k05_ueda.js「本人へは十二秒・命四割を切ったら二十四秒に一発」）を、共通の横矢・堀の撃ち下ろしにも掛ける。間の外は同じ間で味方を射る（本数・強さ・兵の数は同じ）。十二秒では箕輪が旗なしの半分まで易しくなったので八秒（命四割を切ったら十六秒）。?s27ma=0 で前
const P_EVERY = typeof location !== 'undefined' && /[?&]s27ma=0(&|$)/.test(location.search) ? 0 : 8;
const pOut = (rt, S) => P_EVERY > 0 && rt.t < (S.pT || 0);
const pShot = (rt, S, v) => { if (v.isPlayer) S.pT = rt.t + (v.hp < v.maxHp * 0.4 ? P_EVERY * 2 : P_EVERY); };
// 門前の撃ち合い（siege_feel.js volley）も同じ間に入れる（旗の時だけ＝state.s27 が在る戦だけ。無ければ前のまま）
export const s27POut = (rt, state) => !!state.s27 && pOut(rt, state.s27);
export const s27PShot = (rt, state, v) => { if (state.s27) pShot(rt, state.s27, v); };
const TORU_ON = typeof location !== 'undefined' && /[?&]s27toru=1(&|$)/.test(location.search);
const TORU_MAX = MEM_TIGHT ? 2 : 4, TORU_IN = 6, TORU_SIDE = 2.6, TORU_TALLY = new Map(), KEMURI_MAX = MEM_TIGHT ? 1 : 2, KEMURI_IN = 22;
const NO_NIKAI = /木戸|柵|冠木|埋門|裏/;          // 二階（渡櫓）の無い門
const ROAD_FAR = 30, ROAD_NEAR = 2, ROAD_HALF = 9; // 門の外の道の箱
const SIDE_MIN = 5, SHOOT_R = 34;                  // 撃ち手：道の軸から横へこの遠さ以上・門からこの内
const _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3();
const rr = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); };

// ---- forNear の据え置きの訪ね手（入れ物を作らない） ----
const Q = { pOut: false, a0: ROAD_NEAR, a1: ROAD_FAR, lh: ROAD_HALF, inn: false, low: null, lowD: 0, wx: 0, wz: 0, wt: 0, n: 0, rt: null, e: null, W: null, team: 0, best: null, score: 0, wet: false, vx: 0, vz: 0, moat: false, hori: null, melee: null, vy: 0, px: 0, pz: 0, frac: 0 };
function visitVictim(u) {
  const e = Q.e;
  if (!u.alive || u.isStruct || u.gone || u.team === Q.team || u.fleeing || u.climb || u.invuln || (Q.pOut && u.isPlayer)) return;
  const dx = u.pos.x - e.x, dz = u.pos.z - e.z, along = dx * e.nx + dz * e.nz, lat = -dx * e.nz + dz * e.nx;
  if (along < Q.a0 || along > Q.a1 || Math.abs(lat) > Q.lh) return;
  const wet = (Q.moat && Q.W.waterDepthAt(u.pos.x, u.pos.z) > 0.2) || (Q.hori !== null && !!Q.hori(u.pos.x, u.pos.z));
  // ⑯ 橋の上：堀の真上で床に立つ（底より 0.9m 高い）か、土橋（道の両脇が堀）
  let onb = false;
  if (!Q.inn && (Q.moat || Q.hori !== null)) {
    if (wet) onb = u.pos.y > Q.W.heightAt(u.pos.x, u.pos.z) + 0.9;
    else if (Math.abs(lat) < 7) {   // 土橋：門の軸の上のその深さで、左右 9m（狭い橋は 6m）がどちらも堀
      const ax = e.x + e.nx * along, az = e.z + e.nz * along;
      onb = (horiP(ax - e.nz * 9, az + e.nx * 9) && horiP(ax + e.nz * 9, az - e.nx * 9)) || (horiP(ax - e.nz * 6, az + e.nx * 6) && horiP(ax + e.nz * 6, az - e.nx * 6));
    }
    if (onb) { if (!u._s27h) { u._s27h = 1; Q.nIn++; if (!u.isPlayer && Q.hin.length < 80) Q.hin.push(u); } u._s27hT = Q.now; u._s27nx = e.nx; u._s27nz = e.nz; }
  }
  const sc = (onb ? 200 : wet ? 100 : 0) - along + Math.random() * 12;
  if (!Q.best || sc > Q.score) { Q.best = u; Q.score = sc; Q.wet = wet || onb; Q.onb = onb; }
}
function horiP(x, z) { return (Q.moat && Q.W.waterDepthAt(x, z) > 0.2) || (Q.hori !== null && !!Q.hori(x, z)); }
function visitShooter(u) {
  const e = Q.e;
  if (!u.alive || u.isStruct || u.isPlayer || u.gone || u.team !== Q.team || u.fleeing || (u.type !== 'gun' && u.type !== 'bow')) return;
  const dx = u.pos.x - e.x, dz = u.pos.z - e.z, along = dx * e.nx + dz * e.nz, lat = -dx * e.nz + dz * e.nx;
  if (!Q.inn && (Math.abs(lat) < SIDE_MIN || along < -8) && !(along < 0 && dx * dx + dz * dz < 14 * 14)) return;   // 門の真後ろ 14m の内は⑪二階の窓の撃ち手
  const d = (u.pos.x - Q.vx) ** 2 + (u.pos.z - Q.vz) ** 2;
  if (d > 46 * 46 || d < 9) return;
  if (!u.perch && u.pos.y < Q.W.heightAt(u.pos.x, u.pos.z) + 1.2) { if (!Q.low || d < Q.lowD) { Q.low = u; Q.lowD = d; } return; }   // 地面の者は控え（⑩狭間・⑪二階の口に付いた時だけ撃つ）
  const sc = -d + Math.random() * 200;
  if (!Q.best || sc > Q.score) { Q.best = u; Q.score = sc; }
}
function visitClimber(u) {
  const c = u.climb;
  if (u.team === Q.team || c.falling || !(c.frac > 0.2 && c.frac < 0.9)) return;
  if ((u.pos.x - Q.px) ** 2 + (u.pos.z - Q.pz) ** 2 > 80 * 80) return;
  if (!Q.best || c.frac > Q.frac) { Q.best = u; Q.frac = c.frac; }
}
function visitGuard(u) {
  if (!u.alive || u.isStruct || u.isPlayer || u.gone || u.team !== Q.team || u.fleeing || u.climb) return;
  if (!Q.best) Q.best = u;
  if (!Q.melee && u.type !== 'gun' && u.type !== 'bow') Q.melee = u;
}

// ⑦ 堀の底の寄せ手・その上の撃ち手
function visitDitch(u) {
  if (!u.alive || u.isStruct || u.gone || u.team === Q.team || u.fleeing || u.climb || u.invuln || Q.best || (Q.pOut && u.isPlayer)) return;
  if ((Q.moat && Q.W.waterDepthAt(u.pos.x, u.pos.z) > 0.2) || (Q.hori !== null && Q.hori(u.pos.x, u.pos.z))) Q.best = u;
}
function visitAbove(u) {
  if (!u.alive || u.isStruct || u.isPlayer || u.gone || u.team !== Q.team || u.fleeing || (u.type !== 'gun' && u.type !== 'bow')) return;
  if (u.pos.y < Q.vy + 1) return;
  const d = (u.pos.x - Q.vx) ** 2 + (u.pos.z - Q.vz) ** 2;
  if (!Q.best || d < Q.score) { Q.best = u; Q.score = d; }
}
// ⑧ 援護の撃ち手（寄せ手の鉄砲・弓。竹束の陰か、井楼・台の上）と、塀の下の槍・刀
function visitEngo(u) {
  if (!u.alive || u.isStruct || u.isPlayer || u.gone || u.team === Q.team || u.fleeing || u.climb || Q.best || (u.type !== 'gun' && u.type !== 'bow')) return;
  if (u.perch || u.pos.y > Q.W.heightAt(u.pos.x, u.pos.z) + 1.2 || nearTaba(Q.rt, u.pos.x, u.pos.z, u.team)) Q.best = u;
}
function visitYari(u) {
  if (!u.alive || u.isStruct || u.isPlayer || u.gone || u.team === Q.team || u.fleeing || u.climb || u.mounted || Q.best || u.type === 'gun' || u.type === 'bow') return;
  Q.best = u;
}

// ⑩⑪ 撃つ口（M）：櫓門の二階の窓／塀の狭間／塀・櫓の上の者はその場。撃てない所（塀も窓も無い地面）は false
const M = { x: 0, y: 0, z: 0, k: 0 };
function wallsOf(state, S) { return state.p7walls && state.p7walls.length ? state.p7walls : S.walls; }
function wallNear(state, S, x, z, r) {
  const walls = wallsOf(state, S); let best = null, bd = r;
  if (!walls) return null;
  for (let i = 0; i < walls.length; i++) {
    const s = walls[i]; if (!s.alive || !s.seg) continue;
    const ax = s.seg[0], az = s.seg[1], dx = s.seg[2] - ax, dz = s.seg[3] - az, l2 = dx * dx + dz * dz || 1;
    const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(x - ax - dx * f, z - az - dz * f);
    if (d < bd) { bd = d; best = s; Q.wt = f; }
  }
  if (best) {   // 狭間の並び（bhelp.js samaTs と同じ割り＝一・五m ごとの真ん中）へ寄せる
    const sg = best.seg, n = Math.max(1, Math.round(Math.hypot(sg[2] - sg[0], sg[3] - sg[1]) / 1.5)), t = (Math.min(n - 1, Math.floor(Q.wt * n)) + 0.5) / n;
    Q.wx = sg[0] + (sg[2] - sg[0]) * t; Q.wz = sg[1] + (sg[3] - sg[1]) * t;
  }
  return best;
}
const nikai = (S, e) => !S.fort && !NO_NIKAI.test(e.s.name || '');
function kuchi(rt, state, S, e, g, low) {
  const A = rt.army, W = rt.world;
  M.x = g.pos.x; M.y = g.pos.y + 1.45; M.z = g.pos.z; M.k = 0;
  if (e && e.s.alive && !e.s.opened && nikai(S, e) && (g.pos.x - e.x) ** 2 + (g.pos.z - e.z) ** 2 < 14 * 14 && (low || (S.nk = !S.nk))) {
    const sg = e.s.seg, hw = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]) / 2, lat = (rr(rt.t, e.x, 7) * 2 - 1) * hw * 0.8;
    M.x = e.x + e.nx * 0.9 - e.nz * lat; M.z = e.z + e.nz * 0.9 + e.nx * lat; M.y = W.heightAt(e.x, e.z) + 4.7; M.k = 2;
    return true;
  }
  const s = wallNear(state, S, g.pos.x, g.pos.z, 2.4);
  if (s) {
    const top = typeof A.wallTop === 'function' ? A.wallTop(s, Q.wx, Q.wz) : W.heightAt(Q.wx, Q.wz) + (s.h || 2.4);
    if (top > g.pos.y + 1.3) { M.x = Q.wx; M.z = Q.wz; M.y = Math.min(g.pos.y + 1.15, top - 0.5); M.k = 1; return true; }
  }
  return !low;
}
// 撃つ：枠を一つ借り、鉄砲は口に火と煙（army の今の束）。n＝数える名
function utsu(rt, state, S, launch, g, v, n) {
  const A = rt.army, gun = g.type === 'gun', d = Math.hypot(v.pos.x - M.x, v.pos.z - M.z) || 1;
  const p = launch(state, g, M.x, M.y, M.z, v.pos.x, v.pos.y + 0.9, v.pos.z, gun ? 0.12 : Math.max(0.3, d / 40), true);
  if (!p) return null;
  p.aimP = !!v.isPlayer; pShot(rt, S, v);
  p.side = true; p.gun = gun;
  if (gun) {
    p.mesh.visible = false;
    const fx = (v.pos.x - M.x) / d, fz = (v.pos.z - M.z) / d;
    try { A.flash(M.x + fx * 0.25, M.y, M.z + fz * 0.25, 1); A.smoke(M.x + fx * 0.25, M.y, M.z + fz * 0.25, fx, fz, 1); A.play('gun', M, 1.2); } catch (err) { /* 火と煙の束が無い場は飛ばす */ }
  } else p.mesh.quaternion.setFromUnitVectors(_up, _dir.set(v.pos.x - M.x, v.pos.y + 0.9 - M.y, v.pos.z - M.z).normalize());
  if (M.k === 1) S.n.sama++; else if (M.k === 2) S.n.nikai++;
  if (n) S.n[n]++;
  return p;
}
// ① 横矢（閉じた門＝門の外の道）・⑭ 枡形（破れた門＝門の内の四角い庭。破れて MASU_SEC の間）
function yokoya(rt, state, S, launch) {
  const G = state.gates, A = rt.army, W = rt.world, P = rt.player.u;
  Q.pOut = pOut(rt, S);
  Q.hori = (W.def && W.def.horiAt) || null;
  for (let k = 0; k < G.length; k++) {
    const e = G[(S.gi = (S.gi + 1) % G.length)], s = e.s, inn = !s.alive || s.opened;
    if ((e.x - P.pos.x) ** 2 + (e.z - P.pos.z) ** 2 > 90 * 90) continue;
    if (inn) { if (e.s27t == null) e.s27t = rt.t; if (rt.t - e.s27t > MASU_SEC) continue; }
    Q.e = e; Q.W = W; Q.team = s.team; Q.best = null; Q.wet = false; Q.onb = false; Q.nIn = 0; Q.hin = S.hin; Q.now = rt.t; Q.moat = !!((W._moats && W._moats.length) || (W.def && W.def.streams && W.def.streams.length)); Q.inn = inn;   // ⑯ 川の水を回した堀（上田＝streams）も水堀に数える
    if (inn) { Q.a0 = -26; Q.a1 = -1.5; Q.lh = 13; A.forNear(e.x - e.nx * 13, e.z - e.nz * 13, 20, visitVictim); }
    else { Q.a0 = ROAD_NEAR; Q.a1 = ROAD_FAR; Q.lh = ROAD_HALF; A.forNear(e.x + e.nx * 16, e.z + e.nz * 16, 18, visitVictim); }
    S.n.hashiIn += Q.nIn; Q.nIn = 0;
    const v = Q.best; if (!v) continue;
    const wet = Q.wet, onb = Q.onb;
    S.hb = onb;
    if (onb && nearTaba(rt, v.pos.x, v.pos.z, v.team) && (S.tk = !S.tk)) { S.n.hashiTaba++; return true; }   // ⑯ 竹束の陰は二本に一本
    Q.best = null; Q.low = null; Q.vx = v.pos.x; Q.vz = v.pos.z;
    A.forNear(inn ? v.pos.x : e.x, inn ? v.pos.z : e.z, SHOOT_R, visitShooter);
    let g = Q.best; const low = Q.low; Q.best = null; Q.low = null;
    // 塀の陰の者（狭間・二階の口）と塀の上の者を交互に
    if (low && (!g || (S.sm = !S.sm)) && kuchi(rt, state, S, e, low, true)) g = low;
    else if (g) kuchi(rt, state, S, e, g, false);
    if (!g) continue;
    const p = utsu(rt, state, S, launch, g, v, inn ? 'masu' : 'yoko');
    if (!p) return;
    p.wet = wet; if (wet) S.n.wet++;
    if (onb) { p.hashi = true; p.victim = v; S.n.hashi++; }
    return true;   // 一度に一本
  }
  return false;
}
// ⑦ 堀の底の撃ち下ろし（門の道に的が居ない時だけ。塀・柵を一つずつ巡る）
function horiuchi(rt, state, S, launch, team) {
  const A = rt.army, W = rt.world, P = rt.player.u, walls = state.p7walls && state.p7walls.length ? state.p7walls : S.walls;
  Q.moat = !!(W._moats && W._moats.length); Q.hori = (W.def && W.def.horiAt) || null;
  Q.pOut = pOut(rt, S);
  if (!walls || !walls.length || (!Q.moat && Q.hori === null)) return;
  for (let k = 0; k < 6; k++) {
    const s = walls[(S.wi = (S.wi + 1) % walls.length)];
    if (!s.alive || !s.seg) continue;
    const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
    if ((mx - P.pos.x) ** 2 + (mz - P.pos.z) ** 2 > 90 * 90) continue;
    Q.W = W; Q.team = team; Q.best = null;
    A.forNear(mx, mz, 16, visitDitch);
    const v = Q.best; Q.best = null; if (!v) continue;
    Q.vx = v.pos.x; Q.vz = v.pos.z; Q.vy = v.pos.y; Q.score = 0;
    A.forNear(v.pos.x, v.pos.z, 40, visitAbove);
    const g = Q.best; Q.best = null; if (!g) continue;
    kuchi(rt, state, S, null, g, false);
    const p = utsu(rt, state, S, launch, g, v, 'hori');
    if (!p) return;
    p.side = false; p.wet = true;
    return;
  }
}

// ⑫ 石落とし：閉じた櫓門の真下に取り付いた寄せ手（丸太の組が先）へ、門の真上の口から石と鉄砲を交互に。門に的が無ければ、櫓・台の上の守り手の足もとの者へ石
function visitMonshita(u) {
  const e = Q.e;
  if (!u.alive || u.isStruct || u.gone || u.team === Q.team || u.fleeing || u.climb || u.invuln || u.isPlayer && Q.best) return;
  const dx = u.pos.x - e.x, dz = u.pos.z - e.z, along = dx * e.nx + dz * e.nz, lat = -dx * e.nz + dz * e.nx;
  if (along < 0.2 || along > 3.6 || Math.abs(lat) > Q.lh) return;
  const sc = (u.group && u.group.assault ? 50 : 0) + Math.random() * 20;
  if (!Q.best || sc > Q.score) { Q.best = u; Q.score = sc; }
}
function visitMonban(u) {
  const e = Q.e;
  if (Q.best || !u.alive || u.isStruct || u.isPlayer || u.gone || u.team !== Q.team || u.fleeing || u.climb) return;
  if ((u.pos.x - e.x) * e.nx + (u.pos.z - e.z) * e.nz < 1) Q.best = u;
}
function visitPerch(u) {
  if (Q.best || !u.alive || u.isStruct || u.isPlayer || u.gone || u.team !== Q.team || u.fleeing || u.climb) return;
  if (u.perch || u.pos.y > Q.W.heightAt(u.pos.x, u.pos.z) + 2.5) Q.best = u;
}
function visitAshimoto(u) {
  if (Q.best || !u.alive || u.isStruct || u.gone || u.team === Q.team || u.fleeing || u.climb || u.invuln || u.isPlayer) return;
  if (u.pos.y < Q.vy - 2.2) Q.best = u;
}
function ishiotoshi(rt, state, S, launch, team) {
  const G = state.gates, A = rt.army, W = rt.world, P = rt.player.u;
  for (let k = 0; k < G.length; k++) {
    const e = G[k], s = e.s;
    if (!s.alive || s.opened || !nikai(S, e) || (e.x - P.pos.x) ** 2 + (e.z - P.pos.z) ** 2 > 90 * 90) continue;
    Q.e = e; Q.team = s.team; Q.best = null; Q.score = 0; Q.lh = Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) / 2 + 0.6;
    A.forNear(e.x + e.nx * 1.8, e.z + e.nz * 1.8, Q.lh + 2, visitMonshita);
    const v = Q.best; Q.best = null; if (!v) continue;
    A.forNear(e.x, e.z, 12, visitMonban);
    const g = Q.best; Q.best = null; if (!g) continue;
    const y = W.heightAt(e.x, e.z) + 3.9, gun = g.type === 'gun' && (S.ig = !S.ig);
    const p = launch(state, g, v.pos.x - e.nx * 0.3, y, v.pos.z - e.nz * 0.3, v.pos.x, v.pos.y + (gun ? 0.9 : 0.4), v.pos.z, gun ? 0.1 : 0.5, gun);
    if (!p) return;
    p.side = true; p.gun = gun;   // 真上からは竹束の陰が効かない
    if (gun) { p.mesh.visible = false; try { A.flash(p.x, y, p.z, 1); A.smoke(p.x, y - 0.2, p.z, e.nx, e.nz, 1); A.play('gun', p, 1.2); } catch (err) { /* 束が無い */ } }
    S.n.ishi++;
    return;
  }
  // 櫓・台の張り出し：上の守り手の足もと（横へ 3.4m の内・2.2m より下）へ寄った者に石
  const walls = wallsOf(state, S); if (!walls || !walls.length) return;
  for (let k = 0; k < 4; k++) {
    const s = walls[(S.ii = (S.ii + 1) % walls.length)];
    if (!s.alive || !s.seg) continue;
    const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
    if ((mx - P.pos.x) ** 2 + (mz - P.pos.z) ** 2 > 70 * 70) continue;
    Q.W = W; Q.team = team; Q.best = null;
    A.forNear(mx, mz, 9, visitPerch);
    const g = Q.best; Q.best = null; if (!g) continue;
    Q.vy = g.pos.y;
    A.forNear(g.pos.x, g.pos.z, 3.4, visitAshimoto);
    const v = Q.best; Q.best = null; if (!v) continue;
    const p = launch(state, g, g.pos.x, g.pos.y + 0.4, g.pos.z, v.pos.x, v.pos.y + 0.4, v.pos.z, 0.5, false);
    if (!p) return;
    p.side = true; S.n.ishi++;
    return;
  }
}
// ⑬ 素手でよじ登る：守り手の塀・石垣の根（線から 1.5m の内）で手の空いた寄せ手の槍・刀が、はしご無しで登る。同時に SUDE_MAX 人まで（今の startWallClimb・落とすのは②と今の押し落とし）
function visitSude(u) {
  if (Q.best || !u.alive || u.isStruct || u.isPlayer || u.gone || u.team === Q.team || u.fleeing || u.climb || u.mounted || u._carry || u.name || u.downed || u.woundOut || u.stagger > 0) return;
  if (u.type === 'gun' || u.type === 'bow' || !u.group || u.group.routed || u.group.order === 'move' || u.group.civ) return;
  const sg = Q.e.seg, ax = sg[0], az = sg[1], dx = sg[2] - ax, dz = sg[3] - az, l2 = dx * dx + dz * dz || 1;
  const f = ((u.pos.x - ax) * dx + (u.pos.z - az) * dz) / l2;
  if (f < 0.08 || f > 0.92 || Math.hypot(u.pos.x - ax - dx * f, u.pos.z - az - dz * f) > 1.5) return;
  Q.best = u;
}
function countSude(u) { if (u.climb.wall && u.team !== Q.team) Q.n++; }
function sude(rt, state, S, team) {
  const walls = wallsOf(state, S), A = rt.army, P = rt.player.u; if (!walls || !walls.length) return;
  Q.team = team; Q.n = 0; forClimbers(countSude);
  if (Q.n >= SUDE_MAX) return;
  for (let k = 0, K = Math.min(24, walls.length); k < K; k++) {
    const s = walls[(S.ci = (S.ci + 1) % walls.length)];
    if (!s.alive || !s.seg || s.noClimb || s.team !== team || /門|崖/.test(s.name || '')) continue;
    const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
    if ((mx - P.pos.x) ** 2 + (mz - P.pos.z) ** 2 > 70 * 70) continue;
    Q.e = s; Q.best = null;
    A.forNear(mx, mz, Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) / 2 + 2, visitSude);
    const u = Q.best; Q.best = null; Q.e = null;
    if (u && startWallClimb(u, s, { height: Math.min(3.2, s.h || 2.4), speed: 0.7 })) { S.n.sude++; return; }
  }
  Q.e = null;
}

// ② 落とす守り手
function otosu(rt, state, S, launch, team) {
  const A = rt.army, P = rt.player.u;
  Q.team = team; Q.best = null; Q.frac = 0; Q.px = P.pos.x; Q.pz = P.pos.z;
  forClimbers(visitClimber);
  const v = Q.best; Q.best = null; if (!v) return;
  const c = v.climb, tx = c.wall ? c.toX : c.ladder ? c.ladder.topX : v.pos.x, tz = c.wall ? c.toZ : c.ladder ? c.ladder.topZ : v.pos.z;
  Q.melee = null;
  A.forNear(tx, tz, 4.5, visitGuard);
  const g = Q.best, melee = Q.melee; Q.best = null; Q.melee = null;
  if (!g) return;
  // ⑧ 援護（一回おき）：塀の下の槍が天端の守り手を突く（高さ 5.5m まで＝長槍の届く塀）／竹束の陰・井楼の寄せ手の鉄砲・弓が守り手を撃つ
  if ((S.eg = !S.eg)) {
    Q.rt = rt; Q.W = rt.world; Q.best = null;
    if (g.pos.y - v.pos.y < 5.5) A.forNear(v.pos.x, v.pos.z, 4.5, visitYari);
    const y = Q.best; Q.best = null;
    if (y) { A.damage(g, 10, y, { kind: 'thrust' }); S.n.yari++; return; }
    A.forNear(g.pos.x, g.pos.z, 45, visitEngo);
    const e = Q.best; Q.best = null; Q.rt = null;
    if (e) {
      const gun = e.type === 'gun', d = Math.hypot(g.pos.x - e.pos.x, g.pos.z - e.pos.z);
      const p = launch(state, e, e.pos.x, e.pos.y + 1.45, e.pos.z, g.pos.x, g.pos.y + 0.9, g.pos.z, gun ? 0.12 : Math.max(0.3, d / 40), true);
      if (p) {
        p.gun = gun;
        if (gun) p.mesh.visible = false;
        else p.mesh.quaternion.setFromUnitVectors(_up, _dir.set(g.pos.x - e.pos.x, g.pos.y - e.pos.y - 0.55, g.pos.z - e.pos.z).normalize());
        S.n.engo++; return;
      }
    }
  }
  if (c.frac > 0.7 && melee && !v.isPlayer) {   // 天端の際：槍・刀で突き落とす
    if (knockClimber(v, A)) { S.n.fall++; A.play('knock', v.pos, 0.6); }
    return;
  }
  const p = launch(state, g, g.pos.x, Math.max(g.pos.y + 1.6, v.pos.y + 1.2), g.pos.z, v.pos.x, v.pos.y + 0.9, v.pos.z, 0.55, false);
  if (!p) return;
  p.victim = v; S.n.drop++;
}
// 石が着いた（siege_feel.js の枠の着きから。p.victim のある枠だけ）
export function siege1227Land(rt, p) {
  const v = p.victim, A = rt.army; p.victim = null;
  if (p.hashi) {   // ⑯ 橋の上の的：歩いて動く的へ、着いた所から 3m の内なら当たる（傷は水堀と同じ一・五倍・組の倍と受けは今の着きと同じ）
    p.hashi = false;
    if (!v || !v.alive || v.invuln || (v.pos.x - p.tx) ** 2 + (v.pos.z - p.tz) ** 2 > 9) return;
    const g0 = p.source && p.source.group, m0 = g0 ? Math.min(1, (v.isPlayer && g0.dmgMultPlayer != null ? g0.dmgMultPlayer : g0.dmgMult) ?? 1) : 1;
    A.damage(v, (p.gun ? 14 : 9) * HASHI_DMG * m0 / ((v.group && v.group.defMult) || 1) / ((v.group && v.group.dropGuard) || 1), p.source, { kind: 'arrow' });
    return;
  }
  if (!v || !v.alive || !v.climb || (v.pos.x - p.tx) ** 2 + (v.pos.z - p.tz) ** 2 > 2.6) return;
  const S = rt._siegeFeel && rt._siegeFeel.s27;
  if (!v.isPlayer && Math.random() < 0.6 && knockClimber(v, A)) { if (S) S.n.fall++; return; }
  const sg = p.source && p.source.group, sm = sg ? Math.min(1, (v.isPlayer && sg.dmgMultPlayer != null ? sg.dmgMultPlayer : sg.dmgMult) ?? 1) : 1;
  A.damage(v, 12 * sm, p.source, { kind: 'slam' });
}

// ④ 幟・⑤ 囲み・③ 舟橋（一度だけ）
const CASTLE_NAME = /塀|曲輪|郭|の丸|本丸|城|砦|石垣|屋敷|館/, NOT_CASTLE = /付城|包囲|陣|逆茂木|横木/;
// ⑥ 土の砦：柵・土塁・切岸の名の付いた線が八つ以上あり、真ん中から見て八方のうち五方以上を囲っている側（野戦の一筋の馬防柵は囲っていないので数えない）
const FORT_NAME = /柵|土塁|切岸|木戸|囲い|土居/, NOT_FORT = /馬防|深み|堤|竹束|逆茂木|乱杭|付城|包囲|陣/;
function encloses(walls) {
  let cx = 0, cz = 0, m = 0, n = 0;
  for (const s of walls) { cx += (s.seg[0] + s.seg[2]) / 2; cz += (s.seg[1] + s.seg[3]) / 2; }
  cx /= walls.length; cz /= walls.length;
  for (const s of walls) m |= 1 << (Math.floor((Math.atan2((s.seg[0] + s.seg[2]) / 2 - cx, (s.seg[1] + s.seg[3]) / 2 - cz) + Math.PI) / (Math.PI / 4)) & 7);
  for (let i = 0; i < 8; i++) if (m & (1 << i)) n++;
  return n >= 5;
}
function castleSide(rt, S) {
  const st = rt.army.structs;
  for (let pass = 0; pass < 2; pass++) {
    const yes = pass ? FORT_NAME : CASTLE_NAME, no = pass ? NOT_FORT : NOT_CASTLE, n = [0, 0];
    const hit = (s) => s.alive && s.seg && (s.team === 0 || s.team === 1) && yes.test(s.name || '') && !no.test(s.name || '');
    for (let i = 0; i < st.length; i++) if (hit(st[i])) n[st[i].team]++;
    if (Math.max(n[0], n[1]) < (pass ? 8 : 6)) continue;
    const team = n[1] >= n[0] ? 1 : 0, walls = st.filter((s) => hit(s) && s.team === team);
    if (pass && !encloses(walls)) continue;
    S.team = team; S.walls = walls; S.fort = !!pass;
    return;
  }
}
const meshCount = (sc) => { let m = 0; sc.traverse((o) => { if (o.isMesh) m++; }); return m; };
function build(rt, state, team, S) {
  const W = rt.world, A = rt.army, P = rt.player.u, out = { flags: 0, camps: 0, men: 0, fune: 0, mesh: 0, saku: 0, sakuPosts: 0 }, m0 = meshCount(rt.scene);
  const foe = A.groups.find((g) => g.team !== team && !g.civ && g.faction && g.count);
  if (!foe) return null;
  const faction = foe.faction, gates = state.gates.filter((e) => e.s.alive && !e.s.opened && e.s.team === team);
  gates.sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
  const ok = (x, z, y0, dy) => {
    const lim = (W.def.moveLim || W.half || 176) - 12;
    if (Math.abs(x) > lim || Math.abs(z) > lim) return false;
    const y = W.heightAt(x, z);
    if (y0 != null && Math.abs(y - y0) > dy) return false;
    if (W.waterDepthAt && W.waterDepthAt(x, z) > 0.2) return false;
    return !(W.walkable && W.walkable(x, z, y) === false);
  };
  // ④ 門の外の道の両脇の幟
  const grp = new THREE.Group();
  for (const e of gates.slice(0, MEM_TIGHT ? 2 : 3)) {
    const y0 = W.heightAt(e.x, e.z), tx = -e.nz, tz = e.nx;
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
      const along = 9 + i * 6 + rr(e.x + i, e.z, 1) * 2, lat = sd * (4.5 + rr(e.x, e.z + i * sd, 2) * 2.5);
      const x = e.x + e.nx * along + tx * lat, z = e.z + e.nz * along + tz * lat;
      if (!ok(x, z, y0, 4)) continue;
      const f = nobori(W, x, z, faction, 6.5 + rr(x, z, 3) * 1.2);
      f.rotation.set((rr(x, z, 4) - 0.5) * 0.1, Math.atan2(-e.nx, -e.nz) + (rr(x, z, 5) - 0.5) * 0.6, (rr(x, z, 6) - 0.5) * 0.1);
      grp.add(f); out.flags++;
    }
  }
  if (out.flags) rt.scene.add(grp);
  // ⑤ 囲みの陣（塀の真ん中と半径から）
  const walls = (state.p7walls && state.p7walls.length ? state.p7walls : S.walls || []).filter((s) => s.seg);
  let cx = 0, cz = 0, n = 0, R = 0;
  for (const s of walls) { cx += (s.seg[0] + s.seg[2]) / 2; cz += (s.seg[1] + s.seg[3]) / 2; n++; }
  if (!n) for (const e of gates) { cx += e.x - e.nx * 20; cz += e.z - e.nz * 20; n++; }
  if (n && W.addDistantArmy) {
    cx /= n; cz /= n;
    for (const s of walls) R = Math.max(R, Math.hypot((s.seg[0] + s.seg[2]) / 2 - cx, (s.seg[1] + s.seg[3]) / 2 - cz));
    R = Math.max(R, 25);
    const N = MEM_TIGHT ? 5 : 8, count = MEM_TIGHT ? 26 : 40, e0 = gates[0];
    // 砦（守り手で遊ぶ墨俣など）は、寄せ手の本物の組が居る側の半分だけに置く（味方の後ろの岸に敵の陣を描かない）
    let hx = 0, hz = 0;
    if (S.fort) { for (const g of A.groups) if (g.team !== team && !g.civ && g.count) { const c = g.center(); hx += (c.x - cx) * g.count; hz += (c.z - cz) * g.count; } }
    const a0 = e0 ? Math.atan2(e0.x + e0.nx * 75 - cx, e0.z + e0.nz * 75 - cz) : 0;
    for (let k = 0; k < N; k++) {
      let x = 0, z = 0, hit = false;
      const a = a0 + k / N * Math.PI * 2;
      if (S.fort && Math.sin(a) * hx + Math.cos(a) * hz <= 0) continue;
      for (const off of k === 0 && e0 ? [-1, 70, 55, 90] : [70, 55, 90]) {
        if (off < 0) { x = e0.x + e0.nx * 75; z = e0.z + e0.nz * 75; } else { x = cx + Math.sin(a) * (R + off); z = cz + Math.cos(a) * (R + off); }
        if (Math.hypot(x - cx, z - cz) < R + 30 || !ok(x, z) || (W.slopeTan && W.slopeTan(x, z) > 0.6)) continue;
        hit = true; break;
      }
      if (!hit) continue;
      try {
        const g = W.addDistantArmy({ x, z, w: 22, d: 9, count, facing: Math.atan2(cx - x, cz - z), flag: faction, team: 1 - team, kind: 'mixed', seed: 2700 + k * 13, host: false, farFill: true, flagRate: 0.2 });
        if (g && (g.army || g.mesh || g.count)) { out.camps++; out.men += count; }
      } catch (err) { console.warn('siege1227 囲み', err); }
    }
    // ⑮ 鹿垣：囲みの陣の前（塀の外 44m の輪）に柵の線。門の外の道・水・崖・場の外は空ける。砦は寄せ手の側の半分だけ。戦が def.s27ring=false なら結わない
    if (W.def.s27ring !== false && (walls.length >= 4 || gates.length)) {
      const segs = [], rf = R + 44, N2 = Math.max(24, Math.min(MEM_TIGHT ? 56 : 96, Math.round(rf * 2 * Math.PI / 6)));
      for (let k = 0; k < N2; k++) {
        const b0 = k / N2 * Math.PI * 2, b1 = (k + 1) / N2 * Math.PI * 2, bm = (b0 + b1) / 2;
        if (S.fort && Math.sin(bm) * hx + Math.cos(bm) * hz <= 0) continue;
        const x0 = cx + Math.sin(b0) * rf, z0 = cz + Math.cos(b0) * rf, x1 = cx + Math.sin(b1) * rf, z1 = cz + Math.cos(b1) * rf, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (!ok(x0, z0) || !ok(x1, z1) || (W.slopeTan && W.slopeTan(mx, mz) > 0.45)) continue;
        if (state.gates.some((e) => (mx - e.x) * e.nx + (mz - e.z) * e.nz > 0 && Math.abs(-(mx - e.x) * e.nz + (mz - e.z) * e.nx) < 8)) continue;   // 門へ寄せる道
        segs.push([x0, z0, x1, z1, k]);
      }
      // 三つ続かない切れ端は結わない（斜面や水で途切れた一本だけの柵を残さない）
      const has = new Set(segs.map((q) => q[4])), run = (k) => { let n = 1; for (let i = 1; i < 3 && has.has((k + i) % N2); i++) n++; for (let i = 1; i < 3 && has.has((k - i + N2) % N2); i++) n++; return n; };
      for (let i = segs.length - 1; i >= 0; i--) if (run(segs[i][4]) < 3) segs.splice(i, 1);
      if (segs.length >= 6) { try { const f = shishigaki(rt, segs, { step: MEM_TIGHT ? 2.2 : 1.6, cull: !KIRI_OLD }); if (f) { out.saku = segs.length; out.sakuPosts = f.posts; } } catch (err) { console.warn('siege1227 鹿垣', err); } }
    }
  }
  // ③ 深い水堀に舟橋を一本（寄せ手の側の岸に近い辺・門から 14m 以上・今ある橋から 10m 以上）
  const moats = (W._moats || []).filter((m) => m.deep && m.pts && (!m.mesh || m.mesh.parent));
  if (moats.length) {
    const c = foe.center?.() || foe.anchor || P.pos;
    let best = null, bd = Infinity;
    for (const m of moats) {
      const pts = m.closed ? [...m.pts, m.pts[0]] : m.pts;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 8) continue;
        for (const f of [0.3, 0.5, 0.7]) {
          const mx = a[0] + (b[0] - a[0]) * f, mz = a[1] + (b[1] - a[1]) * f, d = Math.hypot(mx - c.x, mz - c.z);
          if (d >= bd || state.gates.some((e) => Math.hypot(e.x - mx, e.z - mz) < 14)) continue;
          if (FL.decks.some((q) => Math.hypot((q.cx ?? 0) - mx, (q.cz ?? 0) - mz) < 10)) continue;
          bd = d; best = { m, mx, mz, nx: -(b[1] - a[1]) / L, nz: (b[0] - a[0]) / L };
        }
      }
    }
    if (best) {
      const h = best.m.width / 2 + 0.8;
      try { funabashi(rt, [best.mx + best.nx * h, best.mz + best.nz * h], [best.mx - best.nx * h, best.mz - best.nz * h], { y: best.m.y + (best.m.mesh ? best.m.mesh.position.y : 0) }); out.fune = 1; } catch (err) { console.warn('siege1227 舟橋', err); }
    }
  }
  out.mesh = meshCount(rt.scene) - m0;
  return out;
}

// ⑱ 城を見上げる目（12/28・十回目）：既定の目（上下 -0.12）は地平が画面の上の端で、門も櫓も山の城も画面の上へ切れる（自動の目「城も門も一度も画面に入らず」の根）。
// 本人の前 90m の内に門か城の塀がある間だけ、目を静かに上げる（MIAGE_P まで）。手で目を動かしたら十秒は触らない。城から離れたら元の高さへ戻す。描く物の足し 0。
const MIAGE_P = 0.1, MIAGE_MAX = 0.3, MIAGE_FAR = 90, MIAGE_NEAR = 5, MIAGE_D = [40, 80, 130], MIAGE_TOP = 260;
const MIAGE_ON = typeof location !== 'undefined' && /[?&]s27miage=1(&|$)/.test(location.search);   // 十回目：稲葉山・墨俣の bot の通しが長くなった（968→1422 秒・1009→1091 秒で切れ）訳を分けるまで、もう一枚の旗 ?s27miage=1 の陰
function miageru(rt, dt, state, S) {
  const p = rt.player, u = p && p.u; if (!u || typeof p.pitch !== 'number' || typeof p.yaw !== 'number') return;
  const M = S.mi || (S.mi = { t: 0, on: false, last: null, wait: 0, base: null });
  if (!u.alive || p.camShot || p.cine || p.towerFP) { M.last = null; return; }
  if (M.last !== null && Math.abs(p.pitch - M.last) > 0.004) { M.wait = 10; M.base = null; }
  if (M.wait > 0) { M.wait -= dt; M.last = p.pitch; return; }
  if ((M.t -= dt) <= 0) {
    M.t = 0.5; let on = false; const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), G = state.gates;
    for (let i = 0; G && i < G.length && !on; i++) {
      const sg = G[i].s && G[i].s.seg; if (!sg) continue;
      const dx = (sg[0] + sg[2]) / 2 - u.pos.x, dz = (sg[1] + sg[3]) / 2 - u.pos.z, d = Math.hypot(dx, dz);
      on = d > MIAGE_NEAR && d < MIAGE_FAR && dx * fx + dz * fz > d * 0.3;
    }
    if (!on && wallNear(state, S, u.pos.x, u.pos.z, MIAGE_FAR)) { const dx = Q.wx - u.pos.x, dz = Q.wz - u.pos.z, d = Math.hypot(dx, dz); on = d > MIAGE_NEAR && dx * fx + dz * fz > d * 0.3; }
    // 十二回目：山城（稲葉山）は門・塀が前 90m に入らず⑱が一度も働かなかった。城の頂（塀の中で一番高い地面・一度だけ探す）が向きの先 260m の内に高く見える間も上げる。
    let eTop = 0;
    { const W = rt.world, w0 = wallsOf(state, S), tm = state.p7team ?? (state.gates && state.gates.length ? state.gates[0].s.team : S.team);
      const walls = w0 && w0.length ? w0 : (M.top === undefined && rt.army && rt.army.structs ? rt.army.structs.filter((q) => q.seg && q.team === tm) : null);   // 塀の見立てが無い山城（稲葉山）は守る側の形の全部から
      if (M.top === undefined && walls && walls.length && W && typeof W.heightAt === 'function') {
        let ty = -1e9, tx = 0, tz = 0;
        for (let i = 0; i < walls.length; i++) { const sg = walls[i].seg; if (!sg) continue; const x = (sg[0] + sg[2]) / 2, z = (sg[1] + sg[3]) / 2, y = W.heightAt(x, z); if (y > ty) { ty = y; tx = x; tz = z; } }
        M.top = ty > -1e8 ? { x: tx, z: tz, y: ty } : null;
      }
      if (M.top) { const dx = M.top.x - u.pos.x, dz = M.top.z - u.pos.z, d = Math.hypot(dx, dz), e = Math.atan2(M.top.y + 6 - u.pos.y - 1.6, d);
        if (d > MIAGE_NEAR && d < MIAGE_TOP && e > 0.12 && dx * fx + dz * fz > d * 0.3) { eTop = e; if (!on) { on = true; S.n.miageTop = (S.n.miageTop || 0) + (M.on ? 0 : 1); } } }
    }
    if (on && !M.on) S.n.miage = (S.n.miage || 0) + 1;
    M.on = on;
    // 十一回目：山城（佐和山・稲葉山）は 0.1 では頂が画面の上へ切れる。向きの先 40・80・130m の地面（＋建物の丈 6m）の仰角に合わせて上げ幅を決める（上限 MIAGE_MAX）。
    // 目の下がりは「0.178 − 0.58×pitch」（十回目に測った -0.12→14.2 度・0.1→6.9 度）。頭を画面の中心から上へ 0.25 rad（半分の六割）の内に入れる
    let tg = MIAGE_P;
    if (on) {
      const W = rt.world, ey = u.pos.y + 1.6;
      if (W && typeof W.heightAt === 'function') for (let k = 0; k < 3; k++) {
        const d = MIAGE_D[k], e = Math.atan2(W.heightAt(u.pos.x + fx * d, u.pos.z + fz * d) + 6 - ey, d);
        tg = Math.max(tg, (e - 0.072) / 0.58);
      }
      if (eTop) tg = Math.max(tg, (eTop - 0.072) / 0.58);
    }
    M.tg = Math.min(MIAGE_MAX, tg); S.n.miageP = Math.max(S.n.miageP || 0, Math.round(M.tg * 100) / 100);
  }
  const P = M.tg || MIAGE_P;
  if (M.on) { if (p.pitch < P) { if (M.base === null) M.base = p.pitch; p.pitch = Math.min(P, p.pitch + dt * 0.25); } else if (M.base !== null && p.pitch > P + 0.01) p.pitch = Math.max(P, p.pitch - dt * 0.25); }
  else if (M.base !== null) { p.pitch = Math.max(M.base, p.pitch - dt * 0.25); if (p.pitch <= M.base) M.base = null; }
  M.last = p.pitch;
}
// ⑳ 取った口の旗（一秒に一度・門の数だけの輪・入れ物は作らない）
function toru(rt, state, S, team) {
  const G = state.gates, W = rt.world;
  if (S.tkF) { let v = 0; for (const f of S.tkF) if (f.userData.k2Holder) v++; if (v) S.n.toruSec = (S.n.toruSec || 0) + 1; S.n.toruMax = Math.max(S.n.toruMax || 0, v); }   // 確かめの数え：持ち手の居た秒・同時に持たれた本数
  if (!G || !G.length || (S.n.toru || 0) >= TORU_MAX) return;
  const U = rt.army && rt.army.units; if (!U) return;
  for (let i = 0; i < G.length && (S.n.toru || 0) < TORU_MAX; i++) {
    const e = G[i], s = e.s;
    if (e._s27tk || s.team !== team || (s.alive && !s.opened)) continue;
    // 幟の家は、門の内（幟を置く所）の 9m 内に入った寄せ手の本物の兵で一番多い家（指物でない家の名・三人以上）＝その兵たちが持てる（orphan_flags.js の sameHouse・探す輪 9m）。居ない間は待つ
    const ix = e.x - e.nx * TORU_IN, iz = e.z - e.nz * TORU_IN;
    TORU_TALLY.clear(); let fac = null, best = 2;
    for (let j = 0; j < U.length; j++) {
      const u = U[j];
      if (!u.alive || u.isStruct || u.team === team || u.isPlayer || u.mounted || !u.look || typeof u.look.flag !== 'string' || u.look.flag.includes(':')) continue;
      if ((u.pos.x - ix) ** 2 + (u.pos.z - iz) ** 2 > 81) continue;
      const c = (TORU_TALLY.get(u.look.flag) || 0) + 1; TORU_TALLY.set(u.look.flag, c);
      if (c > best) { best = c; fac = u.look.flag; }
    }
    if (!fac) continue;
    e._s27tk = 1; S.fac = fac;
    const y0 = W.heightAt(e.x, e.z), tx = -e.nz, tz = e.nx;
    let put = 0;
    for (let sd = -1; sd <= 1; sd += 2) {
      const x = e.x - e.nx * TORU_IN + tx * sd * TORU_SIDE, z = e.z - e.nz * TORU_IN + tz * sd * TORU_SIDE;
      if (Math.abs(W.heightAt(x, z) - y0) > 3 || (W.waterDepthAt && W.waterDepthAt(x, z) > 0.2)) continue;
      const f = nobori(W, x, z, fac, 6.2 + rr(x, z, 7) * 0.8);
      f.rotation.set(0, Math.atan2(e.nx, e.nz) + (rr(x, z, 8) - 0.5) * 0.4, 0);
      rt.scene.add(f); put++; (S.tkF || (S.tkF = [])).push(f);   // 確かめの数え（最大 8 本）
    }
    // ㉑ 取った口の奥の煙：寄せ手が取った曲輪に火を掛ける（信長公記の「火をかけ」・信貴山・伏見・八王子の落城の炎）。門の内 22m の奥から黒い煙の柱を一本（world_smoke.js の束・当たり無し・兵の見通しも変えない）。全部で二本（携帯 一本）まで
    if (put && (S.n.kemuri || 0) < KEMURI_MAX && W.addSmokeColumn) {
      const kx = e.x - e.nx * KEMURI_IN, kz = e.z - e.nz * KEMURI_IN, lim = (W.def.moveLim || W.half || 176) - 8;
      if (Math.abs(kx) < lim && Math.abs(kz) < lim && !(W.waterDepthAt && W.waterDepthAt(kx, kz) > 0.2)) {
        try { if (W.addSmokeColumn(kx, W.heightAt(kx, kz) + 5, kz, { size: 2.6, black: true })) S.n.kemuri = (S.n.kemuri || 0) + 1; } catch (err) { console.warn('siege1227 煙', err); }
      }
    }
    if (put) { (S.tkE || (S.tkE = [])).push(e); S.n.toru = (S.n.toru || 0) + 1; S.n.toruFlags = (S.n.toruFlags || 0) + put; S.n.toruT = S.n.toruT || Math.round(rt.t); }
  }
}
export function siege1227Tick(rt, dt, state, launch) {
  if (!siege1227On(rt.def)) return false;
  const S = state.s27 || (state.s27 = { yT: 2, dT: 3, bT: 2, tT: 1, tries: 0, team: null, walls: null, gi: 0, n: { hashi: 0, hashiIn: 0, hashiDead: 0, hashiTaba: 0, hashiOchi: 0, hashiHori: 0, yoko: 0, wet: 0, drop: 0, fall: 0, hori: 0, engo: 0, yari: 0, push: 0, sama: 0, nikai: 0, ishi: 0, sude: 0, masu: 0 }, built: null, wi: 0, eg: false, hk: false, fort: false, push: [], hv: [], hin: [], iT: 4, sT: 5, sm: false, nk: false, ig: false, ii: 0, ci: 0 });
  // 守り手の側：今の見立て（門・塀）が無い戦（柵と板塀と曲輪の名の城＝有岡・三木・長島・信貴山）は、城の名の付いた形の多い側を三秒ごとに一度だけ数える
  let team = state.p7team ?? (state.gates.length ? state.gates[0].s.team : null);
  if (team == null) {
    if (S.team == null && (S.tT -= dt) <= 0 && S.tries < 4) { S.tT = 3; S.tries++; castleSide(rt, S); }
    team = S.team;
  }
  if (team == null) return false;
  if (MIAGE_ON) miageru(rt, dt, state, S);
  if (!S.built && (S.bT -= dt) <= 0) {
    S.bT = 3;
    // やり直しで rt._siegeFeel が作り直されても、場の物は二度作らない
    if (rt.world._s27built) S.built = rt.world._s27built;
    else { const b = build(rt, state, team, S); if (b) S.built = rt.world._s27built = b; }
  }
  if (S.push.length) pushTabas(rt, dt, S);
  if (TORU_ON && (S.kT = (S.kT || 0) - dt) <= 0) { S.kT = 1; toru(rt, state, S, team); }
  umeTick(rt, dt, S, team, state.gates);
  if ((S.sT -= dt) <= 0) { S.sT = SUDE_T; sude(rt, state, S, team); }
  if (!state.falls) return true;   // 枠が要る（siege_feel.js が作る）
  if (S.hin.length && (S.hT = (S.hT || 0) - dt) <= 0) { S.hT = 0.5; hashiMiru(rt, S); }
  if (S.hv.length) hashiOchi(rt, dt, S);
  // 12/30 K1818：本人の側が守る柵の砦（墨俣）には、狭間・横矢の塀・石落としが無い。川を堀と見立てて撃ち下ろし、味方が一戦に百四十人を射倒して、三の手で本人が槍を当てる相手が残らず四百三十秒待った。?s27mori=0 で前
  if (S.fort && team === rt.player.u.team && !MORI_OLD) return false;
  if ((S.yT -= dt) <= 0) { S.hb = false; const hit = yokoya(rt, state, S, launch); S.yT = S.hb ? YOKO_T / 2 : YOKO_T; if (!hit && (S.hk = !S.hk)) horiuchi(rt, state, S, launch, team); }   // 堀の底は二回に一度（二・八秒に一本まで）
  if ((S.dT -= dt) <= 0) { S.dT = DROP_T; otosu(rt, state, S, launch, team); }
  if ((S.iT -= dt) <= 0) { S.iT = ISHI_T; ishiotoshi(rt, state, S, launch, team); }
  return false;
}

// ㉒ 1/02 鹿垣の重さ（有岡 三角 +7%・三木 +12% ＝ 八つを既定に入れられなかった訳。docs/specs/siege_common_1227.md 十七回目）：
// 輪の柱を全部 毎コマ送っていた → castle_parts.js shishigaki が world.viewCull（画面に入る物だけ）へ渡す。?s27kiri=0 で前
const KIRI_OLD = typeof location !== 'undefined' && /[?&]s27kiri=0(&|$)/.test(location.search);

// ⑯ 橋の上で撃たれて倒れた兵は、道の堀端まで 4.5m の内なら横へずれて堀へ落ちる（〇・九秒・消さない）。まだ生きている者は四秒で帳から外す
// 橋を渡った者の帳（八十人まで）を半秒に一度見る：橋の上に居た（二秒半の内に見た）まま倒れた者は数えて落とす。渡り切って三十秒たった者は帳から外す
function hashiMiru(rt, S) {
  for (let i = S.hin.length - 1; i >= 0; i--) {
    const v = S.hin[i];
    if (v.alive && !v.gone) { if (rt.t - v._s27hT > 30) { v._s27h = 0; S.hin.splice(i, 1); } continue; }
    S.hin.splice(i, 1);
    if (!v.gone && !v.climb && rt.t - v._s27hT < 2.5) { S.n.hashiDead++; if (S.hv.length < 8) S.hv.push(v); }
  }
}
function hashiOchi(rt, dt, S) {
  const W = rt.world;
  for (let i = S.hv.length - 1; i >= 0; i--) {
    const v = S.hv[i];
    if (v.gone || v.climb) { S.hv.splice(i, 1); continue; }
    if (v._s27o == null) {   // 近い方の堀端を探す（横へ 1.5〜4.5m）。届かない真ん中で倒れた者はその場に残す
      v._s27o = 0; v._s27sd = 0; v._s27d = 0;
      for (let d = 1.5; d <= 4.5 && !v._s27sd; d += 1) for (let sd = -1; sd <= 1; sd += 2) {
        const x = v.pos.x - v._s27nz * sd * d, z = v.pos.z + v._s27nx * sd * d;
        if (W.waterDepthAt(x, z) > 0.2 || (W.def && W.def.horiAt && W.def.horiAt(x, z))) { v._s27sd = sd; v._s27d = d + 0.9; break; }
      }
      if (!v._s27sd) { S.hv.splice(i, 1); continue; }
      S.n.hashiOchi++;
    }
    const k = Math.min(dt, 0.9 - v._s27o); v._s27o += dt;
    if (k > 0) {
      const sp = v._s27d / 0.9; v.pos.x += -v._s27nz * v._s27sd * sp * k; v.pos.z += v._s27nx * v._s27sd * sp * k;
      const h = W.heightAt(v.pos.x, v.pos.z), fl = Math.max(h, h + W.waterDepthAt(v.pos.x, v.pos.z) - 0.12);
      if (v.pos.y > fl) v.pos.y = Math.max(fl, v.pos.y - 6 * k * (v._s27o > 0.45 ? 1 : 0.15));
    }
    if (v._s27o > 1.6) { if (W.waterDepthAt(v.pos.x, v.pos.z) > 0.2 || (W.def && W.def.horiAt && W.def.horiAt(v.pos.x, v.pos.z))) S.n.hashiHori++; S.hv.splice(i, 1); }   // 堀の内に横たわった数（確かめの数え）
  }
}

// ⑨ 竹束を押して寄せる：siege_yose.js が据えた竹束（tb）を、組 g が塀・柵（wx,wz）へ進む間は組の前 2.4m について動かす（一秒に一度 行き先を取り直し、毎コマは寄せるだけ）
//   塀から 9m の内へ入ったら据える。組が崩れた・居なくなった時もその場に据える。竹束は消さない
export function s27Taba(sf, tb, g, wx, wz) {
  const S = sf && sf.s27; if (!S) return;
  S.push.push({ tb, g, wx, wz, t: 0, tx: tb.x, tz: tb.z }); S.n.push++;
}
function pushTabas(rt, dt, S) {
  for (let i = S.push.length - 1; i >= 0; i--) {
    const it = S.push[i], tb = it.tb, g = it.g;
    if ((it.t -= dt) <= 0) {
      it.t = 1;
      if (!g.count || g.routed) { S.push.splice(i, 1); continue; }
      const c = g.center(), d = Math.hypot(it.wx - c.x, it.wz - c.z);
      if (d < 9) { S.push.splice(i, 1); continue; }
      it.tx = c.x + (it.wx - c.x) / d * 2.4; it.tz = c.z + (it.wz - c.z) / d * 2.4; tb.rot = Math.atan2(it.wx - c.x, it.wz - c.z);
    }
    const dx = it.tx - tb.x, dz = it.tz - tb.z, d = Math.hypot(dx, dz);
    if (d < 0.3) continue;
    const k = Math.min(1, 1.3 * dt / d);
    tb.x += dx * k; tb.z += dz * k;
    placeTaba(rt, tb);
  }
}
