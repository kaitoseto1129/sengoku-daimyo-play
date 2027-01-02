import { useTerrain } from './asset_manifest.js';
import * as THREE from 'three';
import { dirtTex, stoneTex, leafTex } from './nature.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rockShape, rockTuftShape } from './rock_shape.js';
import { pressureTick } from './battle_pressure.js';
import { rosterPlan } from './jinkei_roster.js';
// ======================================================================
// 越前一向一揆・木ノ芽峠（docs/late6-1573-1575-spec.md 65〜79章。もしも、天正三年八月十五日頃）
// 「砦ひとつ」でなく、尾根ごとに分かれた四つの城を攻める：観音丸城（低い前衛）→木ノ芽峠城（一揆の中核。
// 十数の郭を木戸内・副郭・主郭の三段で表す）→東の大堀切を渡って西光寺丸城／西へ分かれて鉢伏城（最高所・詰の城）。
// どちらを先に攻めるかは軍議で選べる。残した城の守兵は、近くを通る味方へ横から撃ちかける（実兵の矢玉）。
// 正面攻略は補い。門前にいる本人と後詰が寄せを助け合い、先手と後備えが崩れれば、この組の攻めは失敗する。
// B 杉津口（海岸側）は背景の戦い（distantArmy・知らせ）だけで、A 木ノ芽峠口（この地図）が主役。
// castle_plan.js・castle_parts.js・siege_zones.js・siege_ai.js（makeMountainDefense・makeMountainAmbush）・
// butai.js の置き換えを使い、十三隊各十四人まで。主人公・組の枠を別に残す。
// ======================================================================
import { yamaLift } from './yamalift.js';
import { tawara, sakamogi, lumber, kabukimon, ishigaki, makeKitBatch, finalizeKitBatch, village, nobori } from './props.js';
import { ishidan, kura } from './temple_parts.js';
import { flagTexture } from './textures.js';
import { RANKS } from './state.js';
import { k15Fade } from './oda15_kit.js';
import { askThen } from './b_opening.js';
import { sfx } from './audio.js';
import { nm, wallLine } from './bhelp.js';
import { sightRef } from './battle_sight.js';
import { ZONE_STATE } from './siege_zones.js';
import { makeKinomeZones, kinomeRunnerField } from './b_kinome_field.js';
import { distToPolyline } from './world.js';
import { distToSeg } from './units.js';
import { heightOf, buildCastlePlan, buildCastlePlanSteps, inPoly } from './castle_plan.js';
import { kido, monomi, goten, horiboriHeight } from './castle_parts.js';
import { reset as flReset } from './floors.js';
import { makeMountainDefense, makeMountainAmbush } from './siege_ai.js';
import { makeButai, butaiTick } from './butai.js';
import { tickTabas, tabaInteractTick, makeTabaAdvance, announceAdvance, patchGunCover } from './taketaba.js';
import { demBlend } from './dem.js';
import { victoryMoment } from './victory_moment.js';
import { jikanPin, jikanOn } from './k780_jikan.js';
const SHINKEI_CAP_OFF = typeof location !== 'undefined' && /[?&]k1212ks=0\b/.test(location.search);
const KGATE_OFF = typeof location !== 'undefined' && /[?&]k1212kg=0\b/.test(location.search);
const KANNON_NEAR_OFF = typeof location !== 'undefined' && /[?&]k1212kn=0\b/.test(location.search);
const K1213KT_OFF = typeof location !== 'undefined' && /[?&]k1213kt=0\b/.test(location.search);
const K1224KT_OFF = typeof location !== 'undefined' && /[?&]k1224kt=0\b/.test(location.search);
// 12/24 03:40 UTC クラウド kinome 持ち主（act bot 描かず --mobile 0325 の二本・位置の記録に先手の居場所を足した：副郭が落ちた 340〜360秒、副郭の中 (-8,17)・(11,13) にいた先手五十人が
//   主郭への本道へ戻す時、塀と櫓に阻まれて前の点が選べず副郭の南の口 (1,-2)・(0,-18) まで二十〜三十m 引き返し、主郭へ着くのが四百五十秒＝本人が主郭の口で一人・敵三十六人と百秒余り向き合った）
//   → 副郭が落ちて主郭へ向ける時は、副郭の北の道の点（IX(8)）より手前を選ばない（?k1224kf=0 で前）
const K1224KF_OFF = typeof location !== 'undefined' && /[?&]k1224kf=0\b/.test(location.search);
const K1219KF_OFF = typeof location !== 'undefined' && /[?&]k1219kf=0\b/.test(location.search);
const K1212KJ_OFF = typeof location !== 'undefined' && /[?&]k1212kj=0\b/.test(location.search);
// 12/19 09:30 UTC クラウド kinome 持ち主：逆寄せの波（k780）を本人の三十m 内では味方が先に討たないように・本人のそばの波の兵を味方へ向け直すのは命五割を割った時だけ（?k1219kwv=0 で前）
const K1219KWV_OFF = typeof location !== 'undefined' && /[?&]k1219kwv=0\b/.test(location.search);
const K1219KMT_OFF = typeof location !== 'undefined' && /[?&]k1219kmt=0\b/.test(location.search);
const K1219KHB_OFF = typeof location !== 'undefined' && /[?&]k1219khb=0\b/.test(location.search);   // 12/19 13:50 主郭が空いても味方が五人に足りず落ちない時切れの直し
const K1212KF_OFF = typeof location !== 'undefined' && /[?&]k1212kf=0\b/.test(location.search);
import {
  KINOME_PLAN, KINOME_ROADS, ROAD, BRANCH_EAST, BRANCH_WEST, KX, KZ,
  GATE_KANNON, GATE_KINOME, GATE_SAIKOJI, GATE_HACHIBUSE,
  EXIT_KANNON, EXIT_KINOME, EXIT_SAIKOJI, EXIT_HACHIBUSE,
  CLIFF_X, FOREST_X,
} from './castles/kinome.js';
import { drainSteps } from './setup_steps.js';
import { villageK, finalizeKitBatchK } from './props.js';
const F44CF = !(typeof location !== 'undefined' && /[?&]f44cf=0(&|$)/.test(location.search));   // 12/12 司令塔の認めで既定入り（?f44cf=0 で前）   // 12/12 F44（K564 記憶：止めた戦をつかむ物を手放す）

const ODA = { armor: 0x2a2622, flag: 'oda' };
const IKKO = { armor: 0x3a342c, flag: 'namu' };
const MIX = { ashigaru: 0.55, samurai: 0.15, gun: 0.15, bow: 0.15 };

// 国土地理院の標高（木ノ芽峠。束0 の asset_dem_kinome.js）。手書きの四城の地形の上に、道から離れた
// 所だけ実測の起伏を薄く足す（道・曲輪の上はいつもどおり手書きのまま）
let kiDem = null;
useTerrain('dem_kinome', (data) => { kiDem = data; });
const DEM_XY = 6;

function nearestRoadDist(x, z) { return Math.min(distToPolyline(x, z, ROAD), distToPolyline(x, z, BRANCH_EAST), distToPolyline(x, z, BRANCH_WEST)); }

// 使番の直進は折れた山道の法面へ突き当たる。本道と左右の尾根をつないで歩く。
const RUNNER_JUNCTION = ROAD.findIndex(([x, z]) => x === BRANCH_EAST[0][0] && z === BRANCH_EAST[0][1]);
const RUNNER_LOWER = ROAD.slice(0, RUNNER_JUNCTION + 1);
const RUNNER_UPPER = ROAD.slice(RUNNER_JUNCTION).reverse();
const RUNNER_PATHS = [ROAD,
  [...RUNNER_LOWER, ...BRANCH_EAST.slice(1)], [...RUNNER_LOWER, ...BRANCH_WEST.slice(1)],
  [...RUNNER_UPPER, ...BRANCH_EAST.slice(1)], [...RUNNER_UPPER, ...BRANCH_WEST.slice(1)],
  [...BRANCH_WEST].reverse().concat(BRANCH_EAST.slice(1))];
const RUNNER_FROM = {}, RUNNER_TO = {}, RUNNER_TEST = {};
function runnerClear(army, u, a, b) {
  if (army.wallBetween(a, -1, b, false)) return false;
  const field = kinomeRunnerField(army);
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.2);
  for (let i = 1; i <= n; i++) {
    if (field.blocked(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
  }
  return true;
}
function runnerProject(path, p, out, army, u, start = 0, end = path.length - 1) {
  // 遠い道の点まで毎回歩けるか調べない。まず距離だけで近い道を絞る。
  let limit = Infinity;
  if (army) { runnerProject(path, p, out, null, null, start, end); limit = out.d + 4; }
  out.d = Infinity;
  for (let i = start + 1; i <= end; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(p.x - x, p.z - z);
    if (d >= out.d || d > limit) continue;
    RUNNER_TEST.x = x; RUNNER_TEST.z = z;
    if (army && !runnerClear(army, u, p, RUNNER_TEST)) continue;
    out.x = x; out.z = z; out.s = i - 1 + t; out.d = d;
  }
}
// 12/12 11時 クラウド kinome 持ち主（K582 観音丸の段の［未］：act bot 0316・0354-2 で本人が木戸の脇の塀の外 (-10〜-26,-584) に命百で立ち、時切れ）
//   描かずの試し：木戸の口から横へ六〜二十m の塀の外では、下の道の探しが歩ける道の点を見つけられず「郭の真ん中へ直に」を返し、その線は塀を横切る＝塀に押し付けたまま止まる。
//   → 本人（と使番）が郭の外の木戸の三十m 内にいて、行き先が郭の内で塀が挟まる時は、まず木戸の口の外四m の真ん前へ、着いたら（木戸が破れていれば）口を抜けて内へ（?k1212gm=0 で前）
let KINOME_MOUTHS = [];
const GATE_MOUTH_OFF = typeof location !== 'undefined' && /[?&]k1212gm=0(&|$)/.test(location.search);
function gateMouthWay(army, u, want) {
  if (GATE_MOUTH_OFF) return null;
  for (const m of KINOME_MOUTHS) {
    const s = m.gate?.struct?.seg;
    if (!s) continue;
    const gx = (s[0] + s[2]) / 2, gz = (s[1] + s[3]) / 2;
    if (Math.abs(u.pos.x - gx) > 30 || Math.abs(u.pos.z - gz) > 30 || m.test(u.pos.x, u.pos.z) || !m.test(want.x, want.z)) continue;
    if (!army.wallBetween(u.pos, -1, want, false)) return null;
    let nx = -(s[3] - s[1]), nz = s[2] - s[0];
    const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
    if (nx * (m.c.x - gx) + nz * (m.c.z - gz) > 0) { nx = -nx; nz = -nz; }   // 郭の外向き
    const o = m.o || (m.o = { x: 0, z: 0, botRadius: 1 });
    const ox = gx + nx * 4, oz = gz + nz * 4;
    if (Math.hypot(u.pos.x - ox, u.pos.z - oz) > 1.5 && Math.abs((u.pos.x - gx) * nz - (u.pos.z - gz) * nx) > 1.2) { o.x = ox; o.z = oz; return o; }
    if (m.gate.struct.alive) { o.x = ox; o.z = oz; return o; }
    o.x = gx - nx * 6; o.z = gz - nz * 6; return o;
  }
  return null;
}
function runnerWay(army, u, want, paths = RUNNER_PATHS) {
  if (!u.isPlayer && !u.group?.isRunner) return want;
  if (KINOME_MOUTHS.length) { const gm = gateMouthWay(army, u, want); if (gm) return gm; }
  const q = u._kinomeWay || (u._kinomeWay = { x: 0, z: 0, t: -1, gx: Infinity, gz: Infinity, active: false });
  // 道の芯へ着いた兵も、同じコマで探索を何度もやり直さない。
  // 行き先が変われば待たずに調べる。角へ着いた時は次のコマですぐ進む。
  if (q.paths === paths && q.t > army.time && Math.hypot(want.x - q.gx, want.z - q.gz) < 1 &&
      (q.scannedAt === army.time || !q.active || Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1)) return q.active ? q : want;
  q.paths = paths; q.t = army.time + 0.33; q.scannedAt = army.time;
  q.gx = want.x; q.gz = want.z; q.active = false;
  if (Math.hypot(want.x - u.pos.x, want.z - u.pos.z) < 14 && runnerClear(army, u, u.pos, want)) return want;
  let best = Infinity;
  for (const path of paths) {
    // 壁の確かめは、距離だけで候補を絞ってから行う。重なる本道を六度歩いて調べない。
    runnerProject(path, u.pos, RUNNER_FROM);
    runnerProject(path, want, RUNNER_TO);
    if (RUNNER_FROM.d + RUNNER_TO.d >= best) continue;
    runnerProject(path, u.pos, RUNNER_FROM, army, u);
    const score = RUNNER_FROM.d + RUNNER_TO.d;
    if (!Number.isFinite(score) || score >= best) continue;
    best = score; q.active = true;
    if (RUNNER_FROM.d > 1.2) { q.x = RUNNER_FROM.x; q.z = RUNNER_FROM.z; continue; }
    const forward = RUNNER_TO.s > RUNNER_FROM.s;
    let i = forward ? Math.floor(RUNNER_FROM.s) + 1 : Math.ceil(RUNNER_FROM.s) - 1;
    if (i >= 0 && i < path.length && Math.hypot(path[i][0] - u.pos.x, path[i][1] - u.pos.z) < 1.2) i += forward ? 1 : -1;
    if (i < 0 || i >= path.length || (forward ? i > RUNNER_TO.s : i < RUNNER_TO.s)) {
      q.x = RUNNER_TO.x; q.z = RUNNER_TO.z;
      if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 1.2 && runnerClear(army, u, u.pos, want)) q.active = false;
    } else { q.x = path[i][0]; q.z = path[i][1]; }
  }
  return q.active ? q : want;
}

function baseTerrain(x, z) {
  let h = 0.4 * Math.sin(x * 0.05 + 0.2) * Math.cos(z * 0.04) + 0.3 * Math.sin(z * 0.05 - x * 0.03);
  h += Math.max(0, z + KZ(172)) * 0.07;         // 南（敦賀側）から峠へ緩く上る
  h += Math.max(0, -x - KX(10)) * 0.07;         // 西（鉢伏）はさらに高く
  h += Math.max(0, x - KX(20)) * 0.06;          // 東（西光寺丸）も尾根なりに高く
  const d = nearestRoadDist(x, z);
  h += Math.min(9, Math.max(0, d - 22) * 0.2);   // 道・曲輪の外は緩く荒れる程度（flank の兵が詰まらない広さを残す）
  // 西の崖を地図の端まで伸ばすと二千メートルの板になる。崖の肩から先は尾根へ丸める。
  if (x < CLIFF_X) h += 50 * (1 - Math.exp(-(CLIFF_X - x) * 2.2 / 50));
  if (kiDem && d > 16) h += demBlend(kiDem, x * DEM_XY, z * DEM_XY, 0, { scale: 0.05, floor: -6 });
  // 鉢伏の頂は木ノ芽より約百四十メートル高い。尾根間は連続した斜面。
  const west = Math.max(0, Math.min(1, (-x - KX(14)) / KX(20)));
  const east = Math.max(0, Math.min(1, (x - KX(14)) / KX(18)));
  const ridge = Math.max(0, Math.min(1, (z - KZ(-60)) / KZ(42)));
  // 下地の傾斜と郭の盛土も含め、県史の620・643・762mの差（東23m・西142m）に合わせる。
  h += ridge * (137.3 * west * west * (3 - 2 * west) + 29.1 * east * east * (3 - 2 * east));
  return h + yamaLift(x, z, LIFT);
}
// 堀の窪みを見た目の地形にも含める（城の当たりだけの溝にしない）。
const DITCH_BEDS = KINOME_PLAN.hori.map(h => horiboriHeight(h.pts, { depth: h.deep, width: h.w, closed: false }));
function baseWithDitches(x, z) { let h = baseTerrain(x, z); for (const f of DITCH_BEDS) h += f(x, z); return h; }
let HEIGHT_FN = null;
function heightRaw(x, z) { if (!HEIGHT_FN) HEIGHT_FN = heightOf(KINOME_PLAN, baseWithDitches, 3); return HEIGHT_FN(x, z); }
// 越前の描く平場も、城の床と同じ下地から高さを取る。
export function kinomeCourtLevel(k) { return k.level(baseTerrain); }

// 部隊（Butai）の多点の道：着いたら次の点へ。最後まで着いたら attack（b_echizen_ikko.js と同じやり方）
// ・b.assault が立てて（下の gateOf）あれば assault で着く：木戸は誰も打ちに掛からないと開かず詰まる
//   （見つけた問題：観音丸を軽くした後、守兵が尽きても木戸が壊れず進めなくなる事があった）。
//   assault 下知は、近くに敵がいればそちらと斬り合い、いなければ b.assault() の木戸を打つ（army_think.js）
// 11/18 クラウド kinome-owner-1118g（砦攻め act bot・位置の記録 3回）：観音丸が落ちた後、先手・後備えの縦隊が九十九折りの本道を
//   七百m 余り登るのに四百五十〜五百三十秒かかり、木の芽峠城の木戸に着くのが七百〜七百八十秒、奥の本陣の段で1080秒の時切れになった。
//   越前の同じ道（echizen/kuruwa.js roadCut）と同じく、落ちて十五秒（火と知らせを見せた後）に暗転して、分かれ道の上の本道へ移す。
//   先手・後備えの動ける者と、本人・本人のそばの組を一緒に運び、追い越した下の折れ道の小勢は谷へ散らす
const ROAD_CUT_Z = KZ(-52);
function kinomeRoadCut(rt) {
  const F = rt.flags, P = rt.player.u;
  if (F.kRoadCut || !F.kannonFell || F.souFell || F.ending || rt.over || rt.def.key !== 'kinome') return;
  if (rt.t - (F.kannonFellT ?? rt.t) < 15) return;
  F.kRoadCut = true;
  if (!P.alive || P.pos.z > ROAD_CUT_Z - 30) return;
  const W = rt.world;
  const able = (u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed;
  const put = (u, x, z) => { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); if (u.vel) u.vel.x = u.vel.z = 0; u.target = null; u.atk = null; u.aiT = 0; };
  // 11/28 K667（act bot 0321 で本人が 275m 飛んだ）：勝手に移さず、書いたボタンを押した時だけ移す
  askThen(rt, KX(0), ROAD_CUT_Z - 18, '木戸の前の坂へ進む', () => k15Fade(rt, () => {
    if (F.ending || rt.over || !P.alive) return;
    const ox = P.pos.x, oz = P.pos.z, x0 = KX(0), z0 = ROAD_CUT_Z;
    put(P, x0, z0 - 18);
    if (P.maxHp) P.hp = Math.max(P.hp, P.maxHp * 0.85);
    // 11/19 07:45 kinome 持ち主（act bot 位置の記録 0726・0715：暗転の後、本人は九十九折りを駆けた息切れのまま（sta 7〜10）木戸の前に置かれ、
    //   打って出た勢と横腹の一手を前に避けるだけ・木戸内の段で討ち取り0〜2・百四十秒）→ 登りの間に息を整えた事にし、息を八割まで戻す
    const pl = rt.player;
    if (pl.maxSta) { pl.sta = Math.max(pl.sta, pl.maxSta * 0.8); pl.winded = false; }
    // 組と、信長で遊ぶ時の供・旗本も一緒に運ぶ
    for (const q of new Set([...(rt.squadGroups || []), ...(rt.army.groups || []).filter((g) => g.team === 0 && (g.isTomo || g.isPlayerSquad))])) {
      if (q.routed) continue;
      let k = 0;
      for (const u of q.units) if (able(u) && Math.hypot(u.pos.x - ox, u.pos.z - oz) < 40) { put(u, x0 - 2.5 + (k % 3) * 2.5, z0 - 21 - Math.floor(k / 3) * 1.8); k++; }
    }
    // 先手は本人の前（木戸の側）、後備えは本人の後ろ。二列の縦隊に並べ、道の続きを歩かせ直す
    const lay = (b, zHead, dir) => {
      const g = b?.real;
      if (!active(b) || !g) return;
      let k = 0;
      for (const u of g.units) if (able(u)) { put(u, x0 + (k % 2 ? 1.4 : -1.4), zHead + dir * Math.floor(k / 2) * 1.6); k++; }
      if (!k) return;
      const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0; g._waitT = 0;
      b.pos.x = c.x; b.pos.z = c.z;
      if (b.light) b.light.moveTo(c.x, c.z);
      if (b._route) setRoute(b, b._route);
    };
    lay(F.ake, z0 + 1, -1);
    if (F.strategy === 'kinome_first' || !F.strategy) lay(F.reserve, z0 - 30, -1);
    for (const b of F.roadGuards || []) {
      const g = b?.real;
      if (!g?.count || g.routed) continue;
      const c = g.center();
      if (c.z > z0 - 6) continue;
      g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false; g.fleeDir = { x: c.x < 0 ? -1 : 1, z: 0 };
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; }
    }
    for (const b of F.roadGuards || []) if (!b?.real && b.pos.z < z0 - 6) b.lost = b.nominal;
    // 追い越した小勢の代わりに、木の芽峠城の木戸から一揆勢が打って出て、木戸の前の坂で先手とぶつかる（act bot：斬り合う相手が少なく「9分で5人」）。
    //   木戸内の段の前の小競り合い（越前の木戸前に打って出た一揆勢と同じ十二〜十四人。本物の兵の数は上の小勢を散らした分の内）
    if (!F.kSally) {
      F.kSally = mkB(rt, { name: '木戸前に打って出た一揆勢', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 14, real: 14, maxReal: 14,
        armor: IKKO.armor, flag: IKKO.flag, at: { x: x0, z: KZ(-41) }, facing: Math.PI });
      F.kSally.order({ id: 'hold', form: 'yari' });
      if (F.kSally.real) { F.kSally.real.aggro = 14; F.kSally.real.seekRange = 30; F.kSally.real.focus = P; }   // 18:45 本人の組へも打ちかかる（先手の頭だけと当たって本人は背を見るだけ）
    }
    // 打って出た勢は先手の頭と当たり、本人は列の中ほどで味方の背を見るだけ（act bot：味方の討ち取り四十八・本人十）。
    //   一揆勢の一手八人が尾根の藪を伝い、列の横腹＝本人の組へ斬り込む（坂の緩い側から。本物の兵は上の小勢を散らした分の内）
    if (!F.kFlank) {
      const hy = W.heightAt(x0, z0 - 18);
      const side = Math.abs(W.heightAt(x0 + 13, z0 - 24) - hy) <= Math.abs(W.heightAt(x0 - 13, z0 - 24) - hy) ? 1 : -1;
      F.kFlank = mkB(rt, { name: '横腹へ斬り込む一揆勢', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 8, real: 8, maxReal: 8,
        armor: IKKO.armor, flag: IKKO.flag, at: { x: x0 + side * 13, z: z0 - 24 }, facing: side > 0 ? -Math.PI / 2 : Math.PI / 2 });
      const g = F.kFlank.real;
      if (g) { g.aggro = 14; g.seekRange = 40; g.focus = P; g.order = 'attack'; g.stay = false; }
    }
    F.statusAt = 0;
    rt.after(1.5, () => { if (!F.ending && !rt.over) rt.say('組頭', '木戸はすぐそこじゃ。先手と共に打ち破れ！', 3.4); });
  }, '尾根道を上り詰めた', '木の芽峠城の木戸の前'), { must: true });
}
// 11/18 22:30 kinome 持ち主（act bot 2220 位置の記録）：木戸内が落ちた時、先手は木戸の下 (-1,-155) に残り、副郭の下 (0,-40) まで
//   百m 余りの本道を四十秒、郭の口まで更に三十秒かけて登った。その間、本人は副郭の口で弓衆の矢をかわすだけで討ち取り0・副郭の段が百十五秒。
//   木戸内が落ちて八秒（逃げる衆徒を見せた後）、先手が本人より五十m より後ろなら、暗転して先手（と本道の後備え）を副郭の下の本道へ上げる
const SOU_CUT_Z = KZ(-2);
function kinomeSouCut(rt) {
  const F = rt.flags, P = rt.player.u;
  if (F.kSouCut || !F.souFell || F.fukuFell || F.ending || rt.over || rt.def.key !== 'kinome') return;
  F.souFellT ??= rt.t;
  if (rt.t - F.souFellT < 8) return;
  F.kSouCut = true;
  const g0 = F.ake?.real;
  if (!P.alive || !active(F.ake) || !g0?.count) return;
  if (P.pos.z - g0.center().z < 50 && g0.center().z > SOU_CUT_Z - 70) return;
  const W = rt.world;
  const able = (u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed;
  const put = (u, x, z) => { u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); if (u.vel) u.vel.x = u.vel.z = 0; u.target = null; u.atk = null; u.aiT = 0; };
  // 本人が列より下にいれば、列の頭のそばへ（組も一緒に）。11/28 K667（act bot 0321 で本人が 74m 飛んだ）：本人と組は勝手に移さず、書いたボタンを押した時だけ
  const meUp = () => {
    const x0 = KX(0), z0 = SOU_CUT_Z;
    if (F.ending || rt.over || !P.alive || P.pos.z >= z0 - 12) return;
    const ox = P.pos.x, oz = P.pos.z;
    put(P, x0 + 3, z0 - 6);
    for (const q of new Set([...(rt.squadGroups || []), ...(rt.army.groups || []).filter((g) => g.team === 0 && (g.isTomo || g.isPlayerSquad))])) {
      if (q.routed) continue;
      let k = 0;
      for (const u of q.units) if (able(u) && Math.hypot(u.pos.x - ox, u.pos.z - oz) < 40) { put(u, x0 + 5.5 + (k % 2) * 2.5, z0 - 8 - Math.floor(k / 2) * 1.8); k++; }
    }
  };
  // 暗転だけ（k15Fade は暗転の後に任務の一行を真ん中へ出し直し、act bot 2225 で 874×402 の小地図と重なった。任務は木戸内が落ちた時に出ている）
  rt.scene.visible = false;
  try {
    const x0 = KX(0), z0 = SOU_CUT_Z;
    const lay = (b, zHead) => {
      const g = b?.real;
      if (!active(b) || !g) return;
      let k = 0;
      for (const u of g.units) if (able(u)) { put(u, x0 + (k % 2 ? 1.4 : -1.4), zHead - Math.floor(k / 2) * 1.6); k++; }
      if (!k) return;
      const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0; g._waitT = 0;
      b.pos.x = c.x; b.pos.z = c.z;
      if (b.light) b.light.moveTo(c.x, c.z);
      if (b._route) setRoute(b, b._route);
    };
    lay(F.ake, z0);
    if (F.strategy === 'kinome_first' || !F.strategy) lay(F.reserve, z0 - 34);
    F.statusAt = 0;
  } finally { rt.after(0.6, () => { rt.scene.visible = true; }, true); }
  if (P.pos.z < SOU_CUT_Z - 12) askThen(rt, KX(0) + 3, SOU_CUT_Z - 6, '副郭の下へ進む', () => {
    rt.scene.visible = false;
    try { meUp(); } finally { rt.after(0.6, () => { rt.scene.visible = true; }, true); }
  });
}
// 12/05 06:50 UTC クラウド kinome 持ち主（描かずの数え 275秒・副郭の段：行軍の列（march_open.js の飾りの十八人）が戦の頭の峠口 (26,-583) に
//   ずっと立ち、本人の六百m 後ろで誰にも見えない。副郭の段の本人の六十m 内の味方は53人）
//   → 木戸内が落ちたら、行軍の列を副郭の下の本道（後備えのさらに下・後詰め）へ上げる。置く所が全部カメラの後ろか七十m より遠い時だけ（見ている前で湧かない）
const _kmFw = new THREE.Vector3();
function kinomeMarchUp(rt) {
  const F = rt.flags, g = F.marchG;
  // 12/05 10:35 クラウド kinome 持ち主（look_phone 874×402 の木戸内・副郭の段の写真：下の隊の札が三枚になり、三枚目『行軍の列』（飾りの十八人）が『指図』の釦に13×19 重なった）
  //   → 飾りの行軍の列は札に出さない（織田の先手・明智配下の二枚だけ。兵はそのまま）
  if (g && !g.noCard && rt.def.key === 'kinome') g.noCard = true;
  // 12/19 04:20 UTC クラウド kinome 持ち主（act bot 0351 の終の段 587秒：行軍の列が attack・行き先1m のまま副郭の西 (-21,37) に二十八組重なる★★。
  //   印を付けた流し 0415 で、共通の全力の下知（all_out.js）が 105秒に峠口の行軍の列を attack に替え、146〜317秒に前線の点へ二百〜四百m 送っていた
  //   （列は考えを省いた飾りの兵で、塀・柵に塞がれて重なる）→ 行軍の列は全力の下知から外す（木戸内が落ちたら kinomeMarchUp が副郭の下の後詰めへ上げる。?k1219km=0 で前）
  if (g && !g.histStay && rt.def.key === 'kinome' && !(typeof location !== 'undefined' && /[?&]k1219km=0/.test(location.search))) g.histStay = true;
  if (F.kMarchUp || !F.souFell || F.ending || rt.over || rt.def.key !== 'kinome' || !g?.units || rt.t < (F.kMarchUpAt || 0)) return;
  F.kMarchUpAt = rt.t + 2;
  const P = rt.player.u, live = g.units.filter((u) => u.alive && !u.gone);
  if (!live.length) { F.kMarchUp = true; return; }
  const c = g.center?.(); if (!c || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 150) { F.kMarchUp = true; return; }
  const x0 = KX(0), zH = SOU_CUT_Z - 68, cam = rt.camera?.position;
  const fw = cam && rt.camera.getWorldDirection ? rt.camera.getWorldDirection(_kmFw) : null;
  const spot = (k) => [x0 + (k % 2 ? 1.4 : -1.4), zH - Math.floor(k / 2) * 1.6];
  for (let k = 0; k < live.length; k++) {
    const [x, z] = spot(k);
    if (cam && fw && Math.hypot(x - cam.x, z - cam.z) < 70 && ((x - cam.x) * fw.x + (z - cam.z) * fw.z) > 0) return;   // 見えている：二秒後に見直す
  }
  F.kMarchUp = true;
  const W = rt.world;
  live.forEach((u, k) => { const [x, z] = spot(k); u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u.mesh?.position.copy(u.pos); if (u.vel) u.vel.x = u.vel.z = 0; u.moveTo = null; u.target = null; u.heading = 0; u.warpedOnce = true; });   // 見えない所で一度だけ移した（audit の飛びに数えない）
  g._marchDone = true; g.order = 'hold'; g.path = null; g.facing = 0;
  if (g.anchor) { g.anchor.x = x0; g.anchor.z = zH - live.length * 0.4; }
}
// 11/19 kinome 持ち主（act bot 位置の記録 c1：木戸が破れた後、木戸内の衆徒が十五人を割っても味方の中で崩れず、木戸内の段が八十秒・戦が五百六秒）
//   → 木戸が破れ、衆徒が十二人以下・郭の中の味方が十人以上になったら、衆徒の気が毎秒二ずつ萎える（押されて崩れる。数はそのまま）
function kinomeSouBreak(rt) {
  const F = rt.flags, g = F.d?.kinomeSou?.real, z = F.SZ?.byId?.kinome_sou;
  if (!F.kannonFell || F.souFell || !g || !g.count || g.routed || g.noRout || !z || F.gateKinome?.struct?.alive || rt.t < (F.souBreakAt || 0)) return;
  F.souBreakAt = rt.t + 0.5;
  // 12/05 20:55 クラウド kinome 持ち主（act bot --mobile 2025 の位置の記録 201〜258秒：木戸が破れた後、木戸内の味方五十〜八十人の中で一揆勢二十〜二十八人が
  //   三十秒あまり崩れず、木戸内の段が百四十〜百六十秒）→ 主郭・副郭と同じく、郭の味方が一揆勢の三倍を越えれば数を問わず萎え始める
  if (g.count <= 12 && (z.friends || 0) >= 10 || (z.friends || 0) >= g.count * 3) g.morale = Math.max(0, (g.morale ?? 50) - 1);
}
// 12/05 13:40 クラウド kinome 持ち主（act bot --mobile 1329-kinome-2 位置の記録 322〜387秒：副郭の弓衆が四〜七人だけ残って六十五秒崩れず、
//   本人は弓衆を追って息が切れ（sta0〜2）、副郭の段が百六十九秒・一戦が五百六十七秒）→ 副郭も木戸内と同じく、弓衆が六人以下・
//   郭の中の味方が八人以上になったら、弓衆の気が一秒に二ずつ萎える（押されて崩れる。数・強さはそのまま）
function kinomeFukuBreak(rt) {
  const F = rt.flags, g = F.d?.kinomeFuku?.real, z = F.SZ?.byId?.kinome_fuku;
  if (rt.phase !== 'fuku' || !g || !g.count || g.routed || g.noRout || !z || rt.t < (F.fukuBreakAt || 0)) return;
  F.fukuBreakAt = rt.t + 0.5;
  // 12/05 20:40 クラウド kinome 持ち主（act bot --mobile 2022-kinome 位置の記録 318〜385秒：副郭の味方九十九〜百一人の中で弓衆四〜五人が
  //   六十秒もち、本人は息 7〜15 のまま弓衆を追って「避」を続け、副郭の段が百四十秒・一戦が五百三十七秒）
  //   → 郭の味方が弓衆の十倍を越える間は、萎えを一秒に六へ（押し包まれて崩れる。数・強さはそのまま）
  //   20:55 同（直した後の三本 2025-kinome の位置の記録：弓衆は十三〜十五人のまま、副郭の味方六十〜百人の中で三十〜八十秒もつ。六人以下の決まりに届かない）
  //   → 弓衆の数を問わず、郭の味方が弓衆の六倍を越えれば萎え始める
  const zf = z.friends || 0;
  if (g.count <= 6 && zf >= 8 || zf >= g.count * 6) g.morale = Math.max(0, (g.morale ?? 50) - (zf >= g.count * 10 ? 3 : 1));
}
// 12/05 20:50 クラウド kinome 持ち主（act bot --mobile 2022-kinome 位置の記録 462〜530秒：主郭の味方六十二〜百一人の中で衆徒二十五〜三十三人が
//   七十秒崩れず、本人は息 7〜29 で「避」を続け、主郭の段が百四十秒・一戦が五百三十七秒）
//   → 副郭と同じく、主郭の味方が衆徒の三倍を越えれば衆徒の気が一秒に二ずつ萎える（数・強さはそのまま・押し包まれて崩れる）
function kinomeHonBreak(rt) {
  const F = rt.flags, g = F.d?.kinomeHon?.real, z = F.SZ?.byId?.kinome_hon;
  if (rt.phase !== 'hon' || !g || !g.count || g.routed || g.noRout || !z || rt.t < (F.honBreakAt || 0)) return;
  F.honBreakAt = rt.t + 0.5;
  if ((z.friends || 0) >= g.count * 3) g.morale = Math.max(0, (g.morale ?? 50) - 1);
}
// 11/28 kinome 持ち主（act bot 0519 位置の記録 391〜1052秒：副郭が落ちて主郭の段へ移った後も、櫓を捨てて逃げる守り二人（u.perch で櫓から降りられない）と
//   逃げる弓衆一人が副郭に残り、本人が副郭の中 (-22,34) で逃げる三人を追って七百秒、主郭へ向かわず 1080秒の時切れ）
//   → 主郭の段で、副郭の中で逃げたまま十二秒たった者は去らせる（逃げ切った扱い・数はもう郭の残りに入らない）
const K1224KLS_OFF = typeof location !== 'undefined' && /[?&]k1224kls=0(&|$)/.test(location.search);
const K1224KFE_OFF = typeof location !== 'undefined' && /[?&]k1224kfe=0(&|$)/.test(location.search);
const K1224KFP_OFF = typeof location !== 'undefined' && /[?&]k1224kfp=0(&|$)/.test(location.search);
const K1224KMK_OFF = typeof location !== 'undefined' && /[?&]k1224kmk=0(&|$)/.test(location.search);
function kinomeSouMark(rt) {
  const F = rt.flags, gp = F.d.kinomeSou.pos, K = F.C?.kuruwa?.kinome_sou;
  if (K1224KMK_OFF || !K || K.test(gp.x, gp.z)) return gp;
  if (F.souMarkP && rt.t < (F.souMarkAt || 0)) return F.souMarkP;
  F.souMarkAt = rt.t + 0.5;
  const p = rt.player.u.pos;
  let best = null, bd = Infinity;
  for (const u of rt.army.units) {
    if (u.team !== 1 || !u.alive || u.gone || u.isStruct || u.downed || !K.test(u.pos.x, u.pos.z)) continue;
    const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
    if (d < bd) { bd = d; best = u.pos; }
  }
  F.souMarkP = best || K.centroid;
  return F.souMarkP;
}
// 12/26 05:00 UTC クラウド kinome 持ち主（act bot --mobile 描かず 0425-kinome-2：木戸内の段 211〜1080秒、木戸は破れたのに本人は木戸内の奥 (0,-86) で命百のまま
//   八百秒あまり行き来して時切れ〔失〕＝郭の「味方三人・敵0を六秒」が、郭に残る一〜三人（届かない所・逃げ損ね）か味方の不足で満たされない。主郭・副郭には居残りの決まりがあり、木戸内だけ無かった）
//   → 木戸が破れて九十秒を過ぎ、本人が木戸内の真ん中の六十m 内にいる間、郭の敵が三人以下のまま三十秒続けば残る名の無い守兵は逃げに入る（逃げた者は郭の数から外れる・消さない）。
//     敵0のまま三十秒たっても味方が足りなければ、取りの人数を今の味方の数へ（?k1226ksl=0 で前）
const K1226KSL_OFF = typeof location !== 'undefined' && /[?&]k1226ksl=0(&|$)/.test(location.search);
// 12/26 14:45 UTC クラウド kinome の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL 1425-kinome：05:00 と同じ形がまた出た＝木戸内の段 87〜1080秒、本人は木戸内の真ん中 (0,-86) で命百のまま時切れ〔失〕）。
//   上の居残りの決まりは効いても郭が落ちなかった訳＝郭の落ちの数え（b_kinome_field.js）は、崩れていない守りの備の名目の残り（本物でない数）を敵に足し、押さえの人数は z.need でなく
//   z.initialNeed を見るので、逃げさせても z.need を下げても数えは変わらなかった → 居残りの決まりが掛かった時は、主郭の掃き（z.honSweep）と同じく名目の残りを散った事にし、
//   押さえの人数は本人と近くの味方で足りる事にする（本物の兵・数・出し入れは同じ・兵を消さない・?k1226ksw=0 で前）
const K1226KSW_OFF = typeof location !== 'undefined' && /[?&]k1226ksw=0(&|$)/.test(location.search);
function kinomeSouLeft(rt) {
  const F = rt.flags, z = F.SZ?.byId?.kinome_sou, sc = F.C?.kuruwa?.kinome_sou?.centroid, P = rt.player.u;
  if (K1226KSL_OFF || rt.phase !== 'kinome' || !F.kannonFell || F.souFell || !z || !sc || F.gateKinome?.struct?.alive || F.ending || rt.over || rt.t < (F.souLeftAt || 0)) return;
  F.souLeftAt = rt.t + 1;
  F.souGateT ??= rt.t;
  const near = P?.alive && Math.hypot(P.pos.x - sc.x, P.pos.z - sc.z) < 60;
  const eN = z.enemies ?? 99, fN = z.friends || 0;
  F.souFewT = near && rt.t - F.souGateT >= 90 && eN <= 3 ? (F.souFewT || 0) + 1 : 0;
  if (F.souFewT >= 30 && eN > 0) {
    F.souFewT = 0;
    let n = 0;
    for (const u of rt.army.units) {
      if (u.team !== 1 || !u.alive || u.gone || u.isStruct || u.fleeing || u.name || u.isTaisho || !z.test(u.pos.x, u.pos.z)) continue;
      u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.aiT = 0; n++;
    }
    if (n) rt.say('一揆の衆徒', '木戸内はもう持たぬ！　奥へ退け！', 3);
    if (!K1226KSW_OFF) z.honSweep = true;
  } else if (F.souFewT >= 30 && eN === 0 && fN < z.need) { F.souFewT = 0; z.need = Math.max(1, fN); if (!K1226KSW_OFF) z.honSweep = true; }
}
// 12/26 09:45 UTC クラウド kinome 持ち主（CLAUDE.md の一番の禁止・kaito 12/25「映っている兵が消えるのは一切禁止」）：
//   副郭・主郭の逃げた守兵を十二秒（櫓の上は四秒）で消す決まりと、逃げて十五秒二m も動けない者を消す決まりが、画面の中でも消していた
//   → どちらも画面の外か霧の奥にいる時だけ消す（映っている間は逃げたまま残る・逃げた者は郭の数に入らないので段の進みは同じ。?k1226kvs=0 で前）
const K1226KVS_OFF = typeof location !== 'undefined' && /[?&]k1226kvs=0(&|$)/.test(location.search);
const K1226KVR_OFF = typeof location !== 'undefined' && /[?&]k1226kvr=0(&|$)/.test(location.search);
function kUnseen(rt, u) {
  if (K1226KVS_OFF || u.offscreen === true) return true;
  const fogF = Math.min(rt.scene?.fog?.far || 150, rt.camera?.far || 150);
  return (u.camD ?? 0) > fogF;
}
function kinomeFukuLeft(rt) {
  const F = rt.flags, z = F.SZ?.byId?.kinome_fuku;
  // 12/19 04:50 UTC クラウド kinome 持ち主（act bot --mobile 0442：副郭の段 369〜1080秒、弓衆の最後の一人が逃げ回り、物見櫓の守り二人・西光寺丸の物見一人と
  //   副郭に残って郭が落ちず、本人は副郭の真ん中 (0,36) で命百のまま七百秒立って時切れ）
  //   → 副郭の段でも、弓衆が二人以下か崩れた後は同じ決まり（本人が副郭に三十秒いれば残りは逃げ、逃げた者は十二秒で去る。?k1219kl=0 で前）
  const fg = F.d?.kinomeFuku?.real;
  const fukuEnd = rt.phase === 'fuku' && !(typeof location !== 'undefined' && /[?&]k1219kl=0/.test(location.search)) && (!fg || fg.routed || (fg.count || 0) <= 2);
  if ((rt.phase !== 'hon' && !fukuEnd) || !z || rt.t < (F.fukuLeftAt || 0)) return;
  F.fukuLeftAt = rt.t + 1;
  // 11/28 15:50 kinome 持ち主（信長の版 act bot 1521-kinome-2：主郭の段 383秒から本人が副郭 (-24,34) で命百のまま七百秒、
  //   逃げていない副郭の残り（逃げの印の無い者）と斬り合い続けて主郭へ向かわず 1080秒の時切れ）
  //   → 主郭の段で本人が副郭の中に三十秒いれば、副郭に残る名の無い守兵は郭を捨てて逃げる（逃げた者は下の決まりで十二秒後に去る）
  const pu = rt.player.u;
  //   同（0447：弓衆の最後の一人が副郭の中に hold のまま、本人は副郭の北の外 (3,85) に四百秒立った）→ 副郭の段で弓衆が二人以下のまま四十秒たてば、本人の居所を問わず同じ
  F.fukuFewT = fukuEnd ? (F.fukuFewT || 0) + 1 : 0;
  if (pu.alive && z.test(pu.pos.x, pu.pos.z) || F.fukuFewT >= 40) {
    if (F.fukuFewT >= 40) { F.fukuFewT = 0; F.fukuStayT = 29; }
    F.fukuStayT = (F.fukuStayT || 0) + 1;
    // 12/24 12:15 UTC クラウド kinome 持ち主（act bot 描かず --mobile 1158 の一本の位置の記録 552〜589秒：副郭の弓衆が崩れて印が消えた後、
    //   櫓の上の物見櫓の守り二人・西光寺丸の物見一人だけが副郭に残り、本人は副郭の真ん中 (0,36) で敵も印も無く三十七秒立った＝三十秒の居残りと十二秒の去りの待ち）
    //   → 副郭の段で弓衆が崩れ切った（崩れたか0人）後は、本人が副郭に八秒いれば残りは逃げ、櫓の上の者は四秒で去る（?k1224kfe=0 で前）
    const kfe = !K1224KFE_OFF && rt.phase === 'fuku' && (!fg || fg.routed || !fg.count);
    if (F.fukuStayT >= (kfe ? 8 : 30)) {
      F.fukuStayT = 0;
      let n = 0;
      for (const u of rt.army.units) {
        if (u.team !== 1 || !u.alive || u.gone || u.isStruct || u.fleeing || u.name || u.isTaisho || !z.test(u.pos.x, u.pos.z)) continue;
        u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.aiT = 0; n++;
      }
      if (n) rt.say('一揆の衆徒', '副郭はもう捨てよ！　本陣へ退け！', 3);
    }
  } else F.fukuStayT = 0;
  for (const u of rt.army.units.slice()) {
    if (u.team !== 1 || !u.alive || u.gone || u.isStruct || !(u.fleeing || u.group?.routed) || !z.test(u.pos.x, u.pos.z)) { if (u._kfLeftT) u._kfLeftT = 0; continue; }
    u._kfLeftT ||= rt.t;
    if (rt.t - u._kfLeftT >= (!K1224KFE_OFF && u.perch && rt.phase === 'fuku' ? 4 : 12) && kUnseen(rt, u)) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
  }
}
// 12/12 クラウド kinome 持ち主（act bot --mobile 0316 の位置の記録 312〜1080秒：観音丸の木戸が破れた後、逃げに入った観音丸の守兵一人が
//   本人の二十五m 内に七百秒居残り、観音丸の段が進まず時切れ）→ 逃げに入った敵が十五秒で二m も動けなければ、引っかかったものとして消す（どの段でも）
function kinomeStuckFlee(rt) {
  const F = rt.flags;
  if (rt.def.key !== 'kinome' || F.ending || rt.over || rt.t < (F.stuckFleeAt || 0)) return;
  F.stuckFleeAt = rt.t + 1;
  for (const u of rt.army.units.slice()) {
    if (u.team !== 1 || !u.alive || u.gone || u.isStruct || u.name || u.isTaisho || !(u.fleeing || u.group?.routed) || u.cornerUntil > rt.army.time || u.swing) { if (u._ksfT) u._ksfT = 0; continue; }
    if (!u._ksfT || Math.hypot(u.pos.x - u._ksfX, u.pos.z - u._ksfZ) > 2) { u._ksfT = rt.t; u._ksfX = u.pos.x; u._ksfZ = u.pos.z; continue; }
    if (rt.t - u._ksfT >= 15 && kUnseen(rt, u)) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } continue; }
    // 12/25 02:20 UTC クラウド kinome 持ち主（act bot 0204-2 の逃げる兵の記録 590〜760秒：主郭の守兵の一人が逃げて北の端 (32,202) に詰まり、
    //   百七十秒あまり二m 余りを行き来して「二m 動かねば消す」をすり抜け、取って返す新手の出所で本人の二〜九m に居残った）
    //   → 逃げて六十秒を過ぎ、二十秒で六m も離れられない者は、画面の外に外れた時に消す（目の前では消さない・名のある者は除く・?k1225kfo=0 で前）
    if (K1225KFO_OFF || rt.t - (u.fleeT ?? (u._ksfFt ??= rt.t)) < 60) continue;
    // 　act bot 0210-2（740〜805秒）：逃げた取って返す新手の十人が主郭の南の塀 z98 に沿って x13〜35 を往き来し、六m の見張りをすり抜けて
    //   本人の二十五m 内に百二十秒居残った → 本人の三十m 内に二十秒居続けた逃げる兵も、画面の外に外れた時に消す
    const P = rt.player.u, nearP = P && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 30;
    if (!nearP) u._ksf3T = 0; else u._ksf3T ||= rt.t;
    if (u.offscreen && nearP && rt.t - u._ksf3T >= 20) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } continue; }
    if (!u._ksf2T || Math.hypot(u.pos.x - u._ksf2X, u.pos.z - u._ksf2Z) > 6) { u._ksf2T = rt.t; u._ksf2X = u.pos.x; u._ksf2Z = u.pos.z; continue; }
    if (rt.t - u._ksf2T >= 20 && u.offscreen) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
  }
}
const K1225KFO_OFF = typeof location !== 'undefined' && /[?&]k1225kfo=0(&|$)/.test(location.search);
function kinomeFukuClose(rt) {
  // 11/18 クラウド kinome-owner-1118i（act bot 位置の記録 295〜322秒）：副郭で本人が弓衆の六〜九m に詰め寄っても、十三人が弓を引き続け、
  //   本人は矢をかわし続けて息が切れ（sta3）、副郭の段の討ち取りが0〜5に留まった。詰め寄られた弓衆は、本人の七m 内で弓を捨て脇差を抜く
  // 11/18 14:45 kinome 持ち主（act bot 位置の記録 298〜353秒）：七m では本人が郭の口 (0,40) で矢をかわすだけで、副郭の段の討ち取り1。十一m に広げる
  const F = rt.flags, g = F.d?.kinomeFuku?.real, P = rt.player.u;
  if (!g || !g.count || g.routed || rt.phase !== 'fuku' || !P.alive || rt.t < (F.fukuCloseAt || 0)) return;
  F.fukuCloseAt = rt.t + 0.5;
  // 12/24 21:30 UTC クラウド kinome 持ち主（台帳 9690 の残り・act bot 1545-2：副郭の弓衆の一人が脇差を抜いて本人を追い、持ち場を捨てて
  //   木戸の外 (14,-216) まで二百m 下り、副郭の印は敵0 のまま時切れ〔失〕）→ 副郭の段で、副郭の真ん中から六十m より離れた弓衆は追うのをやめて逃げる
  //   （持ち場を捨てた者は戻らない・数と強さは同じ・?k1224kls=0 で前）
  if (!K1224KLS_OFF && F.C?.kuruwa?.kinome_fuku) {
    const fc = F.C.kuruwa.kinome_fuku.centroid;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || Math.hypot(u.pos.x - fc.x, u.pos.z - fc.z) <= 60) continue;
      u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
    }
  }
  for (const u of g.units) {
    // 12/12 22:25 UTC クラウド kinome 持ち主（act bot --mobile 2219・2220 の位置の記録：副郭の段で本人が弓衆の十二〜十五m に詰めても、弓を引く十三人の矢を避け続け（庇）、
    //   命百・息八割のまま副郭の段の討ち取り0〜2）→ 本人が十六m 内まで詰めれば脇差を抜く（狭い郭で弓を引く間合いが無い・?k1212kf=0 で前の十一m）
    if (!u.alive || u.sidearm || u.fleeing || u.type !== 'bow' || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > (K1212KF_OFF ? 11 : 16)) continue;
    try { rt.army.drawSidearm(u); } catch (e) { continue; }
    // 11/19 03:50 kinome 持ち主（act bot 0323 295秒：脇差を抜いた弓衆に五太刀続けて二十五ずつ受けて倒れた＝槍の足軽と同じ重さ）。
    //   弓衆は軽い具足で脇差も短い。脇差を抜いた後の本人への一太刀は六割に
    if (g.dmgMultPlayer == null || !g._kfDraw) { g._kfDraw = true; g.dmgMultPlayer = (g.dmgMultPlayer ?? g.dmgMult ?? 1) * 0.6; }
  }
  // 12/05 21:30 クラウド kinome 持ち主（act bot --mobile 2123 の位置の記録 244〜285秒：脇差を抜いた弓衆六〜十人がみな本人を狙って一・五〜三m に寄り、
  //   本人は囲まれて背を向け駆け続け、息 80→9・副郭の段の討ち取り0）→ 脇差で本人に寄るのは二人まで。ほかは二十二m 内の味方の兵へ向け直す
  //   （味方がいなければ本人の五m 外で構えて待つ＝狭い郭の口で一人二人ずつ打ち合う）
  //   同じ回：弓を引いたまま本人を狙うのは二人まで。ほかは四十m 内の味方の兵を射る（寄せ手の塊へ射かける）
  if (!K1212KF_OFF) {
    let onB = 0;
    for (const u of g.units) {
      if (!u.alive || u.sidearm || u.fleeing || u.type !== 'bow' || u.target !== P) continue;
      if (++onB <= 2) continue;
      let best = null, bd = 40;
      rt.army.forNear(u.pos.x, u.pos.z, 40, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
      if (best) { u.target = best; u.atk = null; u.aiT = Math.max(u.aiT || 0, 2.5); }
    }
  }
  let onP = 0;
  for (const u of g.units) {
    if (!u.alive || !u.sidearm || u.fleeing || u.target !== P) continue;
    if (++onP <= 2) continue;
    let best = null, bd = 22;
    rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
    u.target = best; u.atk = null; u.swing = null; u.aiT = best ? 2.5 : 1.5; kHoldBeside(u, best, P);
  }
  // 12/24 21:10 UTC クラウド kinome 持ち主（act bot 描かず --mobile 1545-2：副郭の弓衆の一人が持ち場を捨てて本人を木戸の外 (14,-216) まで二百m 追い、
  //   副郭の印は敵0 のまま時切れ〔失〕）→ 副郭の段の弓衆は、副郭の真ん中から三十五m より外へ出たら狙いを捨てて副郭へ戻る（?k1224kfl=0 で前）
  const fc = F.C?.kuruwa?.kinome_fuku?.centroid;
  if (fc && !K1224KFL_OFF) {
    for (const u of g.units) {
      if (!u.alive || u.fleeing || Math.hypot(u.pos.x - fc.x, u.pos.z - fc.z) <= 35) continue;
      u.target = null; u.atk = null; u.swing = null; u.aiT = 3;
      u.moveTo = { x: fc.x + (Math.random() - 0.5) * 8, z: fc.z + (Math.random() - 0.5) * 8 };
    }
  }
}
const K1224KFL_OFF = typeof location !== 'undefined' && /[?&]k1224kfl=0(&|$)/.test(location.search);
// 12/05 クラウド kinome 持ち主（描かずの通し 位置の記録 243〜315秒：副郭の段で先手・後備えが道の行軍（path）のまま
//   副郭の口 (0,-17〜15) に立ち、弓衆（(0,11〜20)・六〜七m 先）を討たず、副郭の敵15が六十秒減らなかった。act bot 0331 も副郭の段117秒・討0・戦476秒）
//   → 副郭の段で、先頭の兵が副郭の真ん中から四十五m 内に来た味方の手は道の行軍をやめて攻めかかる（主郭の段の setRoute で道へ戻る）
function kinomeFukuPush(rt) {
  const F = rt.flags;
  if (rt.def.key !== 'kinome' || rt.phase !== 'fuku' || !F.C || rt.t < (F.fukuPushAt || 0)) return;
  F.fukuPushAt = rt.t + 1;
  const g = F.d?.kinomeFuku?.real;
  if (!g || !g.count || g.routed) return;
  const fc = F.C.kuruwa.kinome_fuku.centroid;
  for (const b of F.attackers || []) {
    if (!active(b) || b.real?.order !== 'path' || b._fukuPush) continue;
    // 隊の真ん中は三百人の列の後ろに残る（位置の記録：先頭が副郭の口でも真ん中は五十m 下）。先頭の兵の近さで決める
    if (!b.real.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - fc.x, u.pos.z - fc.z) < 45)) continue;
    b._fukuPush = true; b._route = null; b.assault = null;
    b.order({ id: 'attack' });
  }
}
// 12/26 19:15 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL POSLOG_X 1901：副郭の段で先手が attack に替わった後（kinomeFukuPush）、
//   先手の要が副郭の口 (-1,-34) から (-1,-46)→(-1,-83) と南へ下がり、hold で副郭の百二十m 南に立った。副郭の中の味方は本人一人（f1）で押さえの三人に足らず、
//   副郭は『押さえの人数を0に』で落ち、主郭の段は先手が (−4,−102) から登り直し＝本人が主郭の口で一人（17:05 の倒れた形）。18:00 の 1751-2 も同じ形で副郭が三百五十秒落ちず時切れ）
//   根＝共通の全力の下知（all_out.js）が attack の先手を前線の点・持ち場の置き直し（hold）へ動かす
//   → 副郭の段で副郭が落ちるまで、攻めかかった先手・後備えは全力の下知から外し（histStay・主郭の段で外す）、要が副郭の真ん中から二十五m より外なら副郭へ戻す（数と強さは同じ・?k1226kfs=0 で前）
const K1226KFS_OFF = typeof location !== 'undefined' && /[?&]k1226kfs=0(&|$)/.test(location.search);
// 12/26 19:35 UTC 同（act bot 1928-kinome：木戸内の段 286〜431秒、木戸が破れた後に attack に替わった先手が全力の下知の move で東の (19,-100)→(66,-120) へ百十m 逸れ、
//   本人は木戸内の西 (-49,-82) で一人になり 428秒で倒れた★★）→ 木戸内の段（木戸が破れた後）も同じく、攻めかかった先手・後備えを木戸内に留める（?k1226kss2=0 で前）
const K1226KSS2_OFF = typeof location !== 'undefined' && /[?&]k1226kss2=0(&|$)/.test(location.search);
// 12/26 22:40 UTC クラウド kinome の一時間の持ち主（act bot 描かず --mobile THREE_LOCAL --speed=4 POSLOG_X 2221-kinome-2：観音丸の段が 37〜334秒の三百秒。
//   木戸は 50秒に破れたが、先手は木戸の口 (5,-586) に五十秒留まり、151秒に attack に替わると郭を出て東の (34,-576)→(60,-593) へ逸れ（観音丸の味方 f19→f0）、
//   二十五秒ごとの入れ直しと引っぱり合った＝20:20 の【未】②と同じ形）→ 観音丸の段も木戸が破れた後は、攻めかかった先手・後備えを観音丸の郭に留める（?k1226kks=0 で前）
const K1226KKS_OFF = typeof location !== 'undefined' && /[?&]k1226kks=0(&|$)/.test(location.search);
function kinomeFukuStay(rt) {
  const F = rt.flags;
  const kan = !K1226KKS_OFF && rt.def.key === 'kinome' && rt.phase === 'kannon' && F.step >= 1 && !F.kannonFell && F.gateKannon && !F.gateKannon.struct?.alive && !!F.C?.kuruwa?.kannon;
  const sou = !kan && !K1226KSS2_OFF && rt.phase === 'kinome' && F.kannonFell && !F.souFell && !F.gateKinome?.struct?.alive && !!F.C?.kuruwa?.kinome_sou;
  if (K1226KFS_OFF || rt.def.key !== 'kinome' || (rt.phase !== 'fuku' || F.fukuFell) && !sou && !kan || F.ending || rt.over || !F.C?.kuruwa?.kinome_fuku || rt.t < (F.fukuStayAt || 0)) return;
  F.fukuStayAt = rt.t + 1;
  const fc = F.C.kuruwa[kan ? 'kannon' : sou ? 'kinome_sou' : 'kinome_fuku'].centroid;
  for (const b of F.attackers || []) {
    const g = b?.real;
    if (!(sou || kan ? b.cmd?.id === 'attack' || b.cmd?.id === 'assault' : b._fukuPush) || !active(b) || !g?.count || g.routed || g.order === 'flee' || g.order === 'path' || !g.anchor) continue;
    g.histStay = true; g._kReSpHs = true; if (kan) g._kKanHs = true;
    if (Math.hypot(g.anchor.x - fc.x, g.anchor.z - fc.z) <= 25 && !(g.order === 'move' && g._aoDest)) continue;
    g.anchor.x = fc.x; g.anchor.z = fc.z - 6; g._aoDest = null;
    if (g.order !== 'attack') { g.order = 'attack'; g.onArrive = null; g.path = null; g.dest = null; }
    g.seekRange = Math.max(g.seekRange || 0, 45);
  }
}
// 12/05 クラウド kinome 持ち主（act bot --mobile 0416-kinome-2 位置の記録 421〜1080秒：真敬が討たれ主郭の守り（衆徒）も崩れて数0、
//   本人は主郭の内 (0,148) に命百で立ち、味方三十五も主郭のそばにいたのに、主郭が六百秒落ちず時切れ）
//   → 主郭の守りが崩れ（または数0）真敬も倒れた後、本人が主郭の内にいて、郭の内に戦える敵の兵が一人もいない時が八秒続いたら、
//     崩れた備の名目の残りは散った事にし、押さえの人数は本人と近くの味方で足りる事にする（b_kinome_field.js の z.honSweep）
function kinomeHonSweep(rt) {
  const F = rt.flags, z = F.SZ?.byId?.kinome_hon, P = rt.player?.u;
  if (rt.def.key !== 'kinome' || rt.phase !== 'hon' || !z || z.honSweep || F.ending || !P?.alive || rt.t < (F.honSweepAt || 0)) return;
  F.honSweepAt = rt.t + 1;
  const g = F.d?.kinomeHon?.real, lord = F.d?.kinomeHon?.taishoU;
  const gone = !g || !g.count || g.routed;
  const lordOut = !lord || !lord.alive || lord.fleeing;
  const inside = z.test(P.pos.x, P.pos.z);
  let foes = 0;
  if (gone && lordOut && inside) {
    for (const u of rt.army.units) {
      // 12/05 14:45 クラウド kinome 持ち主（act bot --mobile 1418-kinome-3：衆徒0・真敬討死・本人が主郭の内 (0,148) に命百で立つのに、
      //   主郭の段が四百六十秒から千八十秒まで落ちず時切れ＝味方も去った）→ 残りの数え方を郭の数え（b_kinome_field.js）と同じにする
      //   （倒れた兵・印の付かない兵・待つ備の新手は数えない。こちらだけ数えると押さえの人数が足りず、郭が永く落ちない）
      if (u.team !== 1 || !u.alive || u.isStruct || u.gone || u.dying || u.downed || u.noTarget || u.civ || u.fleeing || u.woundOut || u.rearWound ||
        u.group?.routed || u.group?.order === 'flee' || u.group?.isReserve || u.group?._rsv || u.group?._far) continue;
      if (z.test(u.pos.x, u.pos.z)) { foes++; break; }
    }
  }
  F.honSweepT = gone && lordOut && inside && !foes ? (F.honSweepT ?? rt.t) : null;
  if (F.honSweepT != null && rt.t - F.honSweepT >= 8) z.honSweep = true;
}
// 12/05 07:30 クラウド kinome 持ち主（act bot --mobile 0720 の4本・位置の記録：観音丸が落ちてから木ノ芽峠城の木戸まで四百m の九十九折りを
//   七十秒登る間に、本人の息が 71→9 まで落ち、木戸前に打って出た勢と当たる時には振れず、木戸内の段（百五十〜百八十秒）の討ち取りが0〜6）
//   → 本道の行軍の間（本人の四十五m 内に戦える敵がいない時）だけ、走りの息の減りを和らげる（敵が近づけば元のまま）
function kinomeMarchBreath(rt, dt) {
  const F = rt.flags, pl = rt.player, P = pl?.u;
  if (rt.def.key !== 'kinome' || !P?.alive || F.ending || rt.over || !(rt.phase === 'kinome' || rt.phase === 'fuku' || rt.phase === 'hon')) return;
  if (pl.sta == null || pl.sta >= (pl.maxSta || 100)) return;
  if (rt.t >= (F.breathAt || 0)) {
    F.breathAt = rt.t + 0.5;
    let near = false, half = false;
    for (const u of rt.army.units) {
      if (u.team !== 1 || !u.alive || u.isStruct || u.fleeing || u.woundOut) continue;
      // 12/05 08:35 クラウド kinome 持ち主（act bot --mobile 0816 の3本とも副郭の段の本人の討ち取り0：副郭の坂を駆け登る間、
      //   上の弓衆が四十五m 内にいるので和らげが効かず、息が 85→13 に落ちて詰め寄っても振れない）→ 弓を引いている弓衆（脇差を抜く前）は数えない
      // 12/12 クラウド kinome 持ち主（act bot --mobile 0333-2 の位置の記録 391〜451秒：副郭の段で K826『塀の裏の城方の鉄砲衆』二人が本人の二十五m 内から撃ち続け、
      //   和らげが切れて息 3〜14 のまま弓衆へ詰め寄れず、副郭の段の討ち取り0〜2）→ 鉄砲を撃つ者・塀の裏の撃ち手も弓衆と同じく数えない
      if ((u.type === 'bow' || u.type === 'gun') && !u.sidearm || u.group?.k826) continue;
      // 12/05 17:30 クラウド kinome 持ち主（act bot --mobile 1721 の位置の記録 277〜331秒：副郭の段で本人が物見櫓の下 (-18,20)〜(-18,26) に立つ間、
      //   櫓の上の守り（三〜六m 高い）が十五m 内にいるだけで和らげが切れ、息が 44→6、副郭へ詰めても振れず副郭・主郭の段の討ち取り0〜2）
      //   → 本人より二・五m より高い所（櫓・塀の上）にいる敵は、打ち合えないので数えない
      if (u.pos.y - P.pos.y > 2.5) continue;
      // 12/12 22:30 UTC クラウド kinome 持ち主（台帳 9501 の次の手：副郭の段で脇差を抜いた弓衆の十五m 内に入ると和らげが切れ、息 3〜14 で振れず副郭の討ち取り0〜2）
      //   → 副郭の段の脇差の弓衆（軽い具足・短い刃）は、四m より遠ければ数えず、四m 内でも減りを半ばにする（?k1212kf=0 で前）
      if (!K1212KF_OFF && rt.phase === 'fuku' && u.type === 'bow' && u.sidearm) { if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 4) half = true; continue; }
      // 12/05 09:40 クラウド kinome 持ち主（act bot --mobile 0914 の3本とも、木戸前の本道（-268〜-225）で味方と打ち合う一揆の小勢が四十五m 内にいるだけで
      //   和らげが切れ、息が 86→6〜15 に落ちて木戸の前の五十秒 討ち取り0）→ 四十五m 内でも、本人を狙わない敵は十五m より遠ければ数えない
      if (Math.abs(u.pos.x - P.pos.x) < 45 && Math.abs(u.pos.z - P.pos.z) < 45) { const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z); if (d < 15 || (d < 45 && u.target === P)) { near = true; break; } }
    }
    F.breathCalm = !near && !half;
    F.breathHalf = !near && half;
  }
  // 一度目（減りの六割を戻す）は駆け足（二倍近い減り）で 97→21 と変わらず（0725 の3本）→ 行軍の間の減りは一秒に棒の〇・八％までに抑える
  const prev = F.breathPrev;
  if (F.breathCalm && prev != null && pl.sta < prev) pl.sta = Math.max(pl.sta, prev - (pl.maxSta || 100) * 0.008 * (dt || 0));
  else if (F.breathHalf && prev != null && pl.sta < prev) pl.sta = prev - (prev - pl.sta) * 0.5;
  F.breathPrev = pl.sta;
}
// 12/05 11:20 クラウド kinome 持ち主（act bot --mobile 1116-kinome の位置の記録 428〜507秒：本人が主郭の内 (16,166)〜(3,139) で
//   味方の兵が二m 内に0〜1、持ち場に立つ衆徒二十四人の塊へ一人で入り、五m 内に四人より多く立たれて避け続け、息が 8→0、主郭の段 百七十秒で討ち取り0）
//   → 主郭の段で、本人の八m 内の味方が二人より少ない間は、本人を狙わない衆徒は本人の五m 内から一歩ずつ下がる（郭の口で一人二人ずつ本人と打ち合う）
// 12/05 13:55 クラウド kinome 持ち主（act bot --mobile 1338・1345 の六本の当たりの記録：主郭の段で衆徒から本人への一太刀が一戦に0〜13、
//   本人は衆徒三十余りの間を抜けて息が尽き、主郭の段の本人の討ち取り0〜10）→ 主郭の段で本人の命が六割・息が四割より多い間、
//   本人を狙う衆徒が二人より少なければ、十四m 内で味方と打ち合っていない衆徒を本人へ向ける（真敬は外す・二人まで）
function kinomeHonDuelists(rt) {
  const F = rt.flags, g = F.d?.kinomeHon?.real, pl = rt.player, P = pl?.u;
  if (rt.def.key !== 'kinome' || rt.phase !== 'hon' || !g?.count || g.routed || F.ending || rt.over || !P?.alive || rt.t < (F.honDuelAt || 0)) return;
  F.honDuelAt = rt.t + 1;
  const lord = F.d.kinomeHon.taishoU;
  // 12/05 21:40 クラウド kinome 持ち主（act bot --mobile 2127 の位置の記録 379〜458秒：主郭の段で本人を狙う衆徒・脇差の鉄砲衆が三人より多く、
  //   本人は息 4〜21 で避け続け、主郭の段 百三十秒の討ち取り1）→ 本人を狙うのは三人まで（真敬は外す）。ほかは二十二m 内の味方の兵へ向け直す
  if (!rt.army.duel) {
    let n = 0;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u === lord || u.target !== P) continue;
      if (++n <= 3) continue;
      let best = null, bd = 22;
      rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
      u.target = best; u.atk = null; u.swing = null; u.aiT = best ? 2.5 : 1.5; kHoldBeside(u, best, P);
    }
  }
  if (P.hp <= (P.maxHp || 100) * 0.6 || !pl.maxSta || pl.sta <= pl.maxSta * 0.4 || rt.army.duel) return;
  let on = 0;
  const pick = [];
  for (const u of g.units) {
    if (!u.alive || u.fleeing || u.woundOut || u.downed || u === lord || u.noTarget) continue;
    if (u.target === P) { on++; continue; }
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d > 14 || Math.abs(u.pos.y - P.pos.y) > 2.5) continue;
    if (u.target?.alive && !u.target.isStruct && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3.5) continue;
    pick.push([d, u]);
  }
  if (on >= 2 || !pick.length) return;
  pick.sort((x, y) => x[0] - y[0]);
  for (const [, u] of pick.slice(0, 2 - on)) { u.target = P; u.aiT = Math.max(u.aiT || 0, 2); }
}
// 12/05 15:40 クラウド kinome 持ち主（act bot --mobile 1524-kinome の位置の記録 348〜471秒：主郭の段の入りで先手（明智の手）の縦隊は本人の百二十〜二百m 後ろ (0,-60)〜(0,56) を
//   列の伸びを待ちながら歩き、本人は主郭の内で衆徒三十六と百二十秒一人で向き合った＝郭の味方0）
//   → 主郭の段で本人が主郭の四十五m 内にいて、先手・後備えの縦隊が本人から八十m より遠い間は、その隊を駆け足にし（歩みの一・六倍）列の伸びも多めに許す。近づけば元へ
// 12/26 00:55 UTC クラウド kinome 持ち主（act bot 描かず --mobile 0043-kinome-2：主郭の段 527秒から千八十秒の時切れ〔失〕。本人は主郭の内 (3,151) で命百のまま五百秒立ち、
//   討0・印に敵も無い＝郭の守兵は尽きたのに、味方が郭の取りの人数（need）に届かず主郭が取れなかった見込み。九本に一本）
//   → 主郭の段で本人が主郭の内に居て、郭の敵0が三十秒続けば、取りの人数を今いる味方の数（本人を含む・一人以上）まで下げる（?k1226khe=0 で前）
const K1226KHE_OFF = typeof location !== 'undefined' && /[?&]k1226khe=0(&|$)/.test(location.search);
function kinomeHonEmpty(rt) {
  const F = rt.flags, hon = F.SZ?.byId?.kinome_hon, u = rt.player?.u, C = F.C?.kuruwa?.kinome_hon;
  if (K1226KHE_OFF || !hon || !u || !C) return;
  if (rt.phase !== 'hon' || F.ending || rt.over || !u.alive || hon.owner === ZONE_STATE.FRIEND || hon.enemies > 0 || !C.test(u.pos.x, u.pos.z)) { F._khe = null; return; }
  if (F._khe == null) F._khe = rt.t;
  if (rt.t - F._khe > 30 && hon.need > Math.max(1, hon.friends || 0)) hon.need = Math.max(1, hon.friends || 0);
}
const K1225KSS_OFF = typeof location !== 'undefined' && /[?&]k1225kss=0(&|$)/.test(location.search);
const K1227KGH_OFF = typeof location !== 'undefined' && /[?&]k1227kgh=0(&|$)/.test(location.search);
const K1225KHP_OFF = typeof location !== 'undefined' && /[?&]k1225khp=0(&|$)/.test(location.search);
function kinomeHonHurry(rt) {
  const F = rt.flags, P = rt.player?.u, c = F.C?.kuruwa?.kinome_hon?.centroid;
  if (rt.def.key !== 'kinome' || !c || !P || rt.t < (F.honHurryAt || 0)) return;
  F.honHurryAt = rt.t + 1;
  const on = rt.phase === 'hon' && !F.ending && !rt.over && P.alive && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 45;
  // 12/12 14:40 クラウド kinome 持ち主（act bot --mobile 1417・1420-kinome：本人が観音丸の木戸へ55秒に着き、先手は百m 余り後ろ。本人が一人で木戸を破り、
  //   寄0のまま守兵三十四人の口で73秒に倒れた・命10まで削られた）→ 観音丸の段も同じく、本人が観音丸の木戸の四十五m 内にいて先手・後備えが六十m より遠い間は駆け足に（?k1212kw=0 で前）
  const kg = F.gateKannon?.struct?.seg;
  const onK = !KANNON_WEAR_OFF && !!kg && rt.phase === 'kannon' && !F.kannonFell && !F.ending && !rt.over && P.alive &&
    Math.hypot(P.pos.x - (kg[0] + kg[2]) / 2, P.pos.z - (kg[1] + kg[3]) / 2) < 45;
  // 12/25 20:50 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL POSLOG_X 2028-kinome-2：木戸が破れた 250秒から、本人は木戸内 (-23,-137) で守兵十四〜十五人と一人（命41・『避』）。
  //   先手は木戸の百m 下から intoSou を歩くのに要が一秒一・二m（-214→-128 に七十秒）、列の真ん中は要の五十〜六十m 後ろ＝遅れた兵を待つ決まりで止まり、木戸内の段が二百四十秒）
  //   → 木戸内の段も、木戸が破れた後に本人が木戸内の四十五m 内にいて先手・後備えが六十m より遠い間は、主郭と同じく駆け足・遅れた兵を待たない（数と強さは同じ・?k1225kss=0 で前）
  const sc = F.C?.kuruwa?.kinome_sou?.centroid;
  const onS = !K1225KSS_OFF && !!sc && rt.phase === 'kinome' && F.kannonFell && !F.souFell && !F.gateKinome?.struct?.alive && !F.ending && !rt.over && P.alive &&
    Math.hypot(P.pos.x - sc.x, P.pos.z - sc.z) < 45;
  // 12/27 05:55 UTC クラウド kinome の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL POSLOG_X 0541：木ノ芽峠城の木戸がまだ立つ 226〜410秒、本人は木戸の口で一人・
  //   織田の先手（峠口）は path のまま重心が木戸の五十〜百m 下を二百五十秒行き来し、本人の三十m 内は0。駆け足は観音丸の段と木戸が破れた後だけだった）
  //   → 木戸がまだ立つ間も、本人が木戸の四十五m 内にいて先手・後備えが六十m より遠ければ、駆け足・遅れた兵を待たない（数と強さは同じ・?k1227kgh=0 で前）
  const kgs = F.gateKinome?.struct;
  const onG = !K1227KGH_OFF && !!kgs?.seg && kgs.alive && rt.phase === 'kinome' && F.kannonFell && !F.ending && !rt.over && P.alive &&
    Math.hypot(P.pos.x - (kgs.seg[0] + kgs.seg[2]) / 2, P.pos.z - (kgs.seg[1] + kgs.seg[3]) / 2) < 45;
  for (const b of [F.ake, F.reserve]) {
    const g = b?.real;
    if (!g) continue;
    if (g._kKanHs && (F.kannonFell || rt.phase !== 'kannon')) { g.histStay = false; g._kReSpHs = false; g._kKanHs = false; }
    if (g._kReSpHs && rt.phase !== 'kinome' && rt.phase !== 'fuku' && !g._kKanHs) { g.histStay = false; g._kReSpHs = false; }
    const q = (on || onK || onS || onG) && active(b) && g.count && !g.routed && g.order === 'path' ? g.center() : null;
    const want = !!q && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) > (onK || onS || onG ? 60 : 80);
    if (want && !g._honHurry) { g._honHurry = { speed: g.speed, tol: g.tailTol, pf: g.paceFree }; g.speed = (g.speed || 1.4) * 1.6; g.tailTol = Math.max(g.tailTol || 0, 30); }
    else if (!want && g._honHurry) { g.speed = g._honHurry.speed; g.tailTol = g._honHurry.tol; g.paceFree = g._honHurry.pf; g._tailCheckAt = 0; g._honHurry = null; }
    // 12/25 15:50 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL POSLOG 1518×3・1524×2・1531×2：七本とも主郭の段の三分の一〜半ば（百五十〜百七十秒）本人の討0。
    //   本人が 430秒ごろ主郭の口で衆徒三十六人と一人で向き合い、息が尽きて『避』のまま百秒。先手は駆け足の印が立っていても要が一秒に〇・五m しか進まず
    //   （副郭の北 z10→56 に九十秒）、本人から百二十m より遠い兵は本物の枠の片付けで眠り・起き（本物 50→6→36）、遅れた兵を待つ決まり（列の伸び・marchPace）で要が止まり続けた）
    //   → 主郭の段の駆け足の間（本人が主郭の四十五m 内・先手が八十m より遠い）だけ、要は遅れた兵を待たない（paceFree・列の伸びの点検を止める。遅れた兵は自分の足で駆けて追う・
    //   数と強さは同じ・観音丸の駆け足は今まで通り・?k1225khp=0 で前）
    if (!K1225KHP_OFF && want && (on || onS || onG) && g._honHurry) { g.paceFree = true; g._tailCheckAt = Infinity; g._tailLag = 0; }
  }
}
// 12/05 18:40 クラウド kinome 持ち主（act bot --mobile 1816-kinome の位置の記録 447〜481秒：主郭の衆徒十二人が attack で主郭を出て、
//   本人を本道の六十m 下 (2,68) まで追った。先手（明智の手）は本人の二十〜三十八m を道の行軍（path）のまま歩き、追う衆徒と打ち合わず、
//   本人は味方の無いまま息 92→2 で逃げ続け、主郭の段の本人の討ち取り2）
//   → 主郭の段で、道を行く味方の手の兵の二十m 内に、打ち合う衆徒（崩れていない）が来たら、その手は道の行軍（path）のまま
//     二十m 内の敵へ寄って打ち合う（path の寄りは aggro の六割＝ここだけ aggro を三十四に。衆徒が離れれば元へ）
//     （号令を attack に変えると、遠い西光寺丸・鉢伏の残りへ六百m 余り駆けていった＝act bot 1829-kinome-3 で試して止めた）
function kinomeHonMeet(rt) {
  const F = rt.flags, g = F.d?.kinomeHon?.real;
  if (rt.def.key !== 'kinome' || rt.t < (F.honMeetAt || 0)) return;
  F.honMeetAt = rt.t + 1;
  const on = rt.phase === 'hon' && g?.count && !g.routed && !F.ending && !rt.over;
  const foes = on ? g.units.filter((u) => u.alive && !u.fleeing && !u.woundOut && !u.downed && u.target && !u.target.isStruct) : [];
  for (const b of F.attackers || []) {
    const r = b?.real;
    if (!r) continue;
    const want = foes.length && active(b) && r.order === 'path' && r.units.some((m) => m.alive && !m.fleeing && foes.some((u) => Math.abs(u.pos.x - m.pos.x) < 20 &&
      Math.abs(u.pos.z - m.pos.z) < 20 && Math.hypot(u.pos.x - m.pos.x, u.pos.z - m.pos.z) < 20 && Math.abs(u.pos.y - m.pos.y) < 3));
    if (want && r._meetAgg == null) { r._meetAgg = r.aggro ?? 0; r.aggro = Math.max(r.aggro || 0, 34); }
    else if (!want && r._meetAgg != null) { r.aggro = r._meetAgg; r._meetAgg = null; }
  }
}
// 12/05 19:30 クラウド kinome 持ち主（18:40・19:05 の残り：本人が先手より先に主郭へ駆け込むと、主郭の衆徒が郭を出て本人を本道の六十m 下まで追い、
//   本人は味方の無いまま息が尽きて退くだけで、主郭の段の本人の討ち取り 2・2・3）
//   → 主郭の段で味方の兵（本人の外）が主郭の三十m 内に一人もいない間は、衆徒は郭の真ん中から二十四m より外まで追わない（狙いを解いて郭へ戻る）。
//     本人は郭の口で一人二人と打ち合え、退けば息を整えて味方と寄せ直せる
function kinomeHonLeash(rt) {
  const F = rt.flags, g = F.d?.kinomeHon?.real, P = rt.player?.u, c = F.C?.kuruwa?.kinome_hon?.centroid || g?.anchor;
  if (rt.def.key !== 'kinome' || rt.phase !== 'hon' || !g?.count || g.routed || F.ending || rt.over || !P?.alive || !c || rt.t < (F.honLeashAt || 0)) return;
  F.honLeashAt = rt.t + 0.5;
  for (const u of rt.army.units) {
    if (u.team !== 0 || u === P || !u.alive || u.isStruct || u.fleeing || u.downed) continue;
    if (Math.abs(u.pos.x - c.x) < 30 && Math.abs(u.pos.z - c.z) < 30 && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 30) return;
  }
  const lord = F.d.kinomeHon.taishoU;
  for (const u of g.units) {
    if (!u.alive || u.fleeing || u === lord) continue;
    if (Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 24) continue;
    if (u.target === P || u.target?.team === 0) { u.target = null; u.atk = null; u.aiT = 1.5; }
  }
}
// 12/12 22:50 UTC クラウド kinome 持ち主（act bot --mobile 2243-3 の位置の記録 2秒ごと 337〜366秒：本人が味方より先に副郭の弓衆十三人の中 (-5,24) へ入り、
//   脇差を抜いた弓衆が五m 内に三人より多く寄って囲み（bot は『囲まれた』で退く）、命九割・息六割のまま弓衆の先 (-2,42) へ駆け抜けて副郭の討ち取り0）
//   → 副郭の段も主郭と同じく、本人の八m 内の味方が二人より少ない間は、本人と打ち合う二人を残して弓衆は本人の五m 内から下がる（?k1212kf=0 で前）
function kinomeHonGap(rt, dt) {
  const F = rt.flags, fk = !K1212KF_OFF && rt.phase === 'fuku', g = fk ? F.d?.kinomeFuku?.real : F.d?.kinomeHon?.real, P = rt.player?.u;
  if (rt.def.key !== 'kinome' || !(rt.phase === 'hon' || fk) || !g?.count || g.routed || F.ending || rt.over || !P?.alive || !dt) return;
  if (rt.t >= (F.honGapAt || 0)) {
    F.honGapAt = rt.t + 0.5;
    let mates = 0;
    for (const u of rt.army.units) {
      if (u.team !== 0 || u === P || !u.alive || u.isStruct || u.fleeing || u.woundOut || u.downed) continue;
      if (Math.abs(u.pos.x - P.pos.x) < 8 && Math.abs(u.pos.z - P.pos.z) < 8 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 8 && ++mates >= 2) break;
    }
    // 12/05 12:45 クラウド kinome 持ち主（act bot --mobile 1228-kinome-3 位置の記録 377〜446秒：味方がそばにいても、本人が主郭の衆徒の三〜八m で
    //   息三〜二十四のまま七十秒受けて退くだけで、主郭の段の討ち取り2）→ 本人の息が二割を割っている間も、打ち合う一人を残して衆徒が下がる（息を整える間）
    F.honWinded = !!(rt.player.maxSta && rt.player.sta < rt.player.maxSta * 0.2);
    F.honGapOn = mates < 2 || F.honWinded;
  }
  if (!F.honGapOn) return;
  const lord = F.d.kinomeHon?.taishoU, W = rt.world;
  let near = 0;
  for (const u of g.units) {
    if (!u.alive || u.fleeing || u === lord) continue;
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d >= 5.4 || d < 0.01) continue;
    // 本人と打ち合う二人（狙っている者を先に）は残し、それより多い者だけ下がる
    if (u.target === P && !u.playerQueue && near < (F.honWinded ? 1 : 2)) { near++; continue; }
    const s = Math.min(5.4 - d, 1.6 * dt) / d;
    const x = u.pos.x + dx * s, z = u.pos.z + dz * s;
    if (rt.army.wallBetween?.(u.pos, -1, { x, z }, false)) continue;
    u.pos.x = x; u.pos.z = z; if (W?.heightAt) u.pos.y = W.heightAt(x, z);
  }
}
function kinomeFoeShare(rt) {
  // 11/18 18:40 kinome 持ち主（act bot 1815：7分で本人の討ち取り6・味方70「斬り合う相手が少なくて退屈」★）：
  //   本人と打ち合う一揆勢を、そばの味方が先に討ってしまう。本人の六m 内の敵・本人を狙う敵は、味方の兵からの傷を四割に（本人の刃はそのまま・主郭の段は外す）
  const F = rt.flags, P = rt.player?.u;
  if (!P || !rt.army || rt.t < (F.foeShareAt || 0)) return;
  F.foeShareAt = rt.t + 0.5;
  const lord = F.d?.kinomeHon?.taishoU;
  const wg = rt._k780j && !rt._k780j.done ? rt._k780j.wave?.g : null;
  for (const u of rt.army.units) {
    if (u.team !== 1 || u.isStruct || u === lord) continue;
    // 12/05 08:45 クラウド kinome 持ち主（act bot --mobile 0835 の位置の記録 272〜285秒：本人が脇差を抜いた弓衆の二〜六m に詰めても、
    //   後から来た味方が十三秒で弓衆を七人討ち、副郭の段の本人の討ち取り0〜2）→ 副郭の段は、本人の十二m 内の弓衆も同じ割合に
    const fukuBow = rt.phase === 'fuku' && u.type === 'bow' && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12;
    // 12/19 09:30 UTC クラウド kinome 持ち主（act bot --mobile 0914-kinome：逆寄せ三波が本人の九m まで来ても、周りの味方七十余りが先に討ち、本人の討ち取り 0・0・1）
    //   → 波の兵は本人の三十m 内なら味方の兵からの傷を三割五分に（十五m では 0918 で波が十六m より寄らず味方に削られた）（本人の刃・数・強さはそのまま）
    const waveU = !K1219KWV_OFF && !!wg && u.group === wg && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 30;
    const on = P.alive && u.alive && !F.ending && (u.target === P || fukuBow || waveU || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 6);
    // 主郭の段は外していた（和らげると主郭が四百秒を超えて長引いた＝11/18。その後 kinomeHonSweep で崩れた後の待ちは無くなった）。
    // 12/05 07:40 クラウド kinome 持ち主（act bot --mobile 0731〜0732 の3本・位置の記録：主郭の内に衆徒三十六・本人も内にいるのに、味方七十余りが先に討ち、
    //   主郭の段 八十〜百秒で本人の討ち取り1〜3）→ 主郭の段も本人のそばの衆徒だけ、味方の兵からの傷を六割に（ほかの段は四割のまま）
    const share = waveU ? 0.35 : rt.phase === 'hon' ? 0.6 : fukuBow ? 0.25 : 0.4;
    if (on) { if (u.takeNonPlayer == null || u._kfs) { u.takeNonPlayer = share; u._kfs = 1; } }
    else if (u._kfs) { u.takeNonPlayer = null; u._kfs = 0; }
  }
  // 12/12 17:50 UTC クラウド kinome 持ち主（act bot --mobile 1726-kinome：木戸内の段 248〜264秒、木戸の前 (0,-148) で本道の一揆の小勢に囲まれ
  //   43・28・25・25 と打たれ倒れた）。下の『木戸の十m 内』は GATE_KINOME（城の図の座標 z −30）で測っていて、世の木戸（z −146）の前では決して真にならず、
  //   命五割での向け直しも本道の小勢の向け直しも効いていなかった → 木戸の当たりの真ん中で測る（kinomeSouCalm と同じ・?k1212kg=0 で前）
  const kgs = !KGATE_OFF && F.gateKinome?.struct?.seg, kgx = kgs ? (kgs[0] + kgs[2]) / 2 : GATE_KINOME.x, kgz = kgs ? (kgs[1] + kgs[3]) / 2 : GATE_KINOME.z;
  //   打って出た勢・横腹の一手は、本人の二十五m 内で五人より多く残る間は組ごと崩れない（本人の命が半ばより多い間）
  for (const g of [F.kSally?.real, F.kFlank?.real]) {
    if (!g || !g.count || g.routed) continue;
    const c = g.center();
    g.noRout = P.alive && !F.ending && P.hp > (P.maxHp || 100) * 0.5 && g.count > 5 && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 25;
    // 11/29 05:35 kinome 持ち主（信長の版 act bot --mobile 0526-kinome：打って出た勢が本人だけを狙い続け、171〜181秒に命が五まで減っても
    //   木戸の前 (-5,-145) で十余人に打たれ続け、225秒で倒れた）→ 本人の命が三割を割ったら、狙いを本人から外して周りの先手と打ち合わせる（命が六割に戻れば元へ）
    if (g._focus0 === undefined) g._focus0 = g.focus || null;
    // 11/29 09:30 kinome 持ち主（信長の版 act bot --mobile 0918-kinome：狙いを外しても考え直しで一番近い本人をまた狙い、
    //   命十前後のまま木戸の口 (-2,-148) で十二秒打たれ続けて206秒に倒れた）→ 三割を割っている間は、本人を狙う者を毎コマ近くの味方へ向け直す
    if (P.alive && P.hp < (P.maxHp || 100) * (F.gateKinome?.struct?.alive && Math.hypot(P.pos.x - kgx, P.pos.z - kgz) < 10 ? 0.5 : 0.3)) { if (g.focus === P) g.focus = null; }
    else if (P.alive && P.hp > (P.maxHp || 100) * 0.6 && g._focus0 && !g.focus) g.focus = g._focus0;
  }
  //   同じく木戸内の衆徒も（11/29 09:30 act bot --mobile 0924-kinome：木戸の口 (-7,-145) で命十八のまま十五秒打たれ続け188秒に倒れた）
  // 12/05 11:45 クラウド kinome 持ち主（act bot --mobile 1131-kinome：本人が木戸 (-1,-147) を二十五秒打つ間、打って出た勢に背から四十三ずつ打たれ、
  //   命 100→44→38→5 と十四秒で倒れた（三割を割る前の一太刀で尽きる）→ 木戸が立つ間、木戸の十m 内で打つ本人は、命が五割を割れば向け直す
  const atGate = F.gateKinome?.struct?.alive && Math.hypot(P.pos.x - kgx, P.pos.z - kgz) < 10;
  // 12/19 10:50 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1032-kinome：木戸内の段 296秒、木戸の口 (0,-146) から命五十で東へ退く本人を
  //   本道の一揆の小勢が背から追い（299〜320秒・(5,-142)→(45,-145)・命 50→22→27→35→0）、木戸の十m を出ると本道の小勢は向け直しの外で、命三割前後のまま討たれた）
  //   → 木戸内の段（kinome）は、木戸から離れて退く間も本道の小勢を向け直しに入れ、向け直す命を四割に（ほかの段は三割のまま・?k1219krg=0 で前）
  const kRetreat = !K1219KRG_OFF && rt.phase === 'kinome';
  if (P.alive && !F.ending && P.hp < (P.maxHp || 100) * (atGate ? 0.5 : kRetreat ? 0.4 : 0.3)) {
    // 12/05 11:55 クラウド kinome 持ち主（act bot --mobile 1143-kinome：木戸を打つ間、本道の一揆の小勢にも背から囲まれ 59→23→0 で187秒に倒れた）→ 木戸の十m 内では本道の小勢も向け直す
    for (const g of [F.kSally?.real, F.kFlank?.real, F.d?.kinomeSou?.real, ...(atGate || kRetreat ? (F.roadGuards || []).map((b) => b?.real) : [])]) {
      if (!g || !g.count || g.routed) continue;
      for (const u of g.units) {
        if (!u.alive || u.target !== P) continue;
        let best = null, bd = 22;
        rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
        u.target = best; u.atk = null; u.swing = null; u.aiT = best ? 2.5 : 1.5; kHoldBeside(u, best, P);
      }
    }
  }
  // 12/12 18:00 UTC クラウド kinome 持ち主（act bot --mobile 1736-kinome-2：木戸が立つ間、木戸の前 (-4,-149) で一人木戸を打つ本人へ本道の小勢が四人掛かり、
  //   命 100→57→32→7→0 と六秒で倒れた。五割での向け直しは一太刀が重く間に合わない）→ 木戸が立つ間、木戸の十二m 内の本人を狙うのは、
  //   本道の小勢・打って出た勢・横腹・木戸内を合わせて二人まで（余りは二十二m 内の味方へ。観音丸・主郭の決まりと同じ型・?k1212kg=0 で前）
  // 12/24 13:20 UTC クラウド kinome 持ち主（act bot 描かず --mobile 1304-kinome-2 286〜316秒：木戸が破れた後の木戸の口 (-4,-144) で、木戸内の衆徒（侍まじり）に
  //   命 97→59・63→19 と七秒ずつで削られた＝『二人まで』は木戸が立つ間だけだった）→ 木戸内の段は木戸が破れた後も、木戸の十五m 内では同じく二人まで（?k1224kg2=0 で前）
  const kg2 = !K1224KG2_OFF && rt.phase === 'kinome' && !F.gateKinome?.struct?.alive && Math.hypot(P.pos.x - kgx, P.pos.z - kgz) < 15;
  if (!KGATE_OFF && P.alive && !F.ending && !rt.army.duel && (kg2 || F.gateKinome?.struct?.alive && Math.hypot(P.pos.x - kgx, P.pos.z - kgz) < 12)) {
    let n = 0;
    for (const g of [F.kSally?.real, F.kFlank?.real, F.d?.kinomeSou?.real, ...(F.roadGuards || []).map((b) => b?.real)]) {
      if (!g || !g.count || g.routed) continue;
      for (const u of g.units) {
        if (!u.alive || u.fleeing || u.target !== P || ++n <= 2) continue;
        let best = null, bd = 22;
        rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
        u.target = best; u.atk = null; u.swing = null; u.aiT = best ? 2.5 : 1.5; kHoldBeside(u, best, P);
      }
    }
  }
  // 12/05 13:25 クラウド kinome 持ち主（act bot --mobile 1250-kinome：木戸を打つ間、逃げに入った木戸前の一揆勢が閉じた木戸の前で行き場を失い、
  //   共通の「追い詰められて斬り返す」（army_think cornerFight）で本人の一〜三m から打ち続け、十三秒で命 91→35→5。1314 の当たりの記録でも
  //   210秒に逃げの兵の突きが本人へ）→ 木戸が立つ間、木戸の十二m 内の本人へ斬り返す逃げの兵は、二十二m 内の味方へ向け直す。
  //   味方がいない時は、本人の命が六割を割っていれば斬り返しを解く（命が多い間はそのまま。追い詰められた兵が刃を向けるのは本物らしい）
  // 12/24 13:10 UTC クラウド kinome 持ち主（act bot 描かず --mobile 1249-kinome の位置の記録 245〜265秒：木戸が破れた後、逃げに入った打って出た勢十三人が
  //   木戸の口へ逃げ込んで本人と重なり、斬り返し（cornerFight・退く兵の振り向き）で命 97→53→21 と十五秒。04:55 の倒れ（176秒 木戸の前 (13,-147)）と同じ所）
  //   → 木戸内の段（kinome）は木戸が破れた後も、木戸の十五m 内で本人へ斬り返す逃げの兵は二人まで、余りは同じく向け直す（?k1224kgc=0 で前）
  const kgcBroken = !K1224KGC_OFF && rt.phase === 'kinome' && !F.gateKinome?.struct?.alive && Math.hypot(P.pos.x - kgx, P.pos.z - kgz) < 15;
  if (P.alive && !F.ending && (kgcBroken || F.gateKinome?.struct?.alive && Math.hypot(P.pos.x - kgx, P.pos.z - kgz) < 12)) {
    let kgcN = 0;
    rt.army.forNear(P.pos.x, P.pos.z, 4, (u) => {
      if (u.team !== 1 || !u.alive || u.isStruct || !(u.fleeing || u.group?.routed) || u.cornerFoe !== P || !(u.cornerUntil > rt.army.time)) return;
      if (kgcBroken && ++kgcN <= 2) return;
      let best = null, bd = 22;
      rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
      if (best) { u.cornerFoe = best; u.target = best; u.atk = null; u.swing = null; }
      else if (P.hp < (P.maxHp || 100) * 0.6) { u.cornerUntil = 0; u.cornerFoe = null; u._fsT = rt.army.time; u.target = null; u.atk = null; u.swing = null; }
    });
  }
}
// 11/28 17:40 kinome 持ち主（パソコン幅の act bot 1737-kinome-3 の時切れ）：木戸内の段（kinome）で本人が本道の東の尾根 (50,-50) へ外れ、
//   行き先のピン（本道・次の曲がり角 (0,-49)）へ五十m から近づけず、命百のまま八百秒立って1080秒の時切れになった。
//   木戸内の段で本人がピンから三十五m より遠く、四十秒近づけない時は、本道へ戻るボタンを出す（押した時だけ移す・K667）
// 11/28 18:40 kinome 持ち主（信長の版 act bot 1822-kinome-3 の時切れ）：主郭の段 339秒から本人が主郭の口の西 (-35,101) へ外れ、
//   本道のピン (0,117)〜(0,151) へ十五m より近づけず、命百のまま七百秒斬り合い続けて1080秒の時切れ（主郭の中でないので主郭の締めの決まりも効かない）
//   → 副郭・主郭の段にも同じボタンを出す
function kinomeRoadBack(rt) {
  const F = rt.flags, P = rt.player.u, rp = F.roadPoint;
  if (rt.def.key !== 'kinome' || !(rt.phase === 'kinome' || rt.phase === 'fuku' || rt.phase === 'hon') || F.ending || rt.over || !P.alive || !rp || rt.t < (F.roadBackAt || 0)) return;
  F.roadBackAt = rt.t + 2;
  if (F.roadHide) { F.roadBackBest = undefined; F.roadBackT = rt.t; return; }   // 本道の印を消している間（木戸内の斬り合い）は、印から遠くても戻すボタンを出さない
  const d = Math.hypot(rp.x - P.pos.x, rp.z - P.pos.z);
  if (d < 35 || !(F.roadBackBest < d + 3)) { F.roadBackBest = d; F.roadBackT = rt.t; return; }
  if (rt.t - F.roadBackT < 40 || rt._warpBtn?.isConnected) return;
  F.roadBackT = rt.t; F.roadBackBest = d;
  const x = rp.x, z = rp.z - 6;
  askThen(rt, x, z, '本道へ戻る', () => {
    if (F.ending || rt.over || !P.alive) return;
    P.pos.x = x; P.pos.z = z; P.pos.y = rt.world.heightAt(x, z);
    if (P.vel) P.vel.x = P.vel.z = 0;
    P.target = null; P.atk = null;
  }, { must: true });
}

function kinomeNoChase(rt) {
  // 11/18 14:59 kinome 持ち主（act bot 1452 の失敗）：木戸前に打って出た一揆勢から本人が東の尾根の森 (77,-104) へ逃れると、
  //   本道の小勢四人が本道を離れて森の奥まで追い続け、本人は戻れず、その間に先手と後備えが木戸内で崩れた。
  //   本道から四十m より外まで追った本道の小勢・打って出た勢は、追うのをやめて城へ退く
  const F = rt.flags, P = rt.player.u;
  if (rt.def.key !== 'kinome' || F.ending || !P.alive || rt.t < (F.noChaseAt || 0)) return;
  F.noChaseAt = rt.t + 1;
  const off = nearestRoadDist;
  // 11/18 15:45 kinome 持ち主（act bot 1535 の時切れ）：本人が本道の折れの中を百m 下まで退くと（本道から四十m 内のまま）、打って出た勢と横腹の一手が
  //   木戸から二百m 下まで三百秒追い続け、木戸内の段が四百七十秒になった。木戸前の勢・横腹の一手は、木戸から百m より下まで追ったら城へ退く
  const farGate = (x, z) => Math.hypot(x - GATE_KINOME.x, z - GATE_KINOME.z) > 100;
  const pOff = off(P.pos.x, P.pos.z) >= 40;
  if (!pOff && !farGate(P.pos.x, P.pos.z)) return;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.routed || !/^(本道の一揆の小勢|木戸前に打って出た一揆勢|横腹へ斬り込む一揆勢)$/.test(g.name || '')) continue;
    const c = g.center(), sortie = g.name !== '本道の一揆の小勢';
    if (!(pOff && off(c.x, c.z) >= 40 || sortie && farGate(c.x, c.z)) || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 30) continue;
    g.noRout = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0, z: 1 };
    for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; }
  }
}
// 11/21 22:50 kinome 持ち主（act bot --mobile 25回のうち2回、45〜66秒に本人が先手より先に観音丸の木戸へ着き、木戸の内の守兵に
//   木戸越しに槍で突かれ続けて倒れた・討ち取り0）。守兵は自分の木戸から二・五m 内なら木戸を越えて突けるが（units.js の味方の構えの決まり）、
//   木戸は「柵」でないので本人の槍は越えない＝打たれるだけ。描かずで木戸の内 (1.4,-582.5) の守兵が本人を一突き五十五で突けるのを確かめた
//   → 閉じた木戸の内の守兵は、木戸から二・六m より内へ寄らない（木戸越しの打ち合いは無し。木戸を破ってからの斬り合いはそのまま）
function kinomeGateHold(rt) {
  const F = rt.flags;
  for (const gt of [F.gateKannon, F.gateKinome]) {
    const g = gt?.struct;
    if (!g || !g.alive || g.opened || !g.seg) continue;
    const s = g.seg, cx = (s[0] + s[2]) / 2, cz = (s[1] + s[3]) / 2, half = Math.hypot(s[2] - s[0], s[3] - s[1]) / 2;
    const tx = (s[2] - s[0]) / (2 * half || 1), tz = (s[3] - s[1]) / (2 * half || 1);
    rt.army.forNearIn(cx, cz, half + 3, half + 3, (u) => {
      if (!u.alive || u.team !== g.team || u.isPlayer) return;
      const dx = u.pos.x - cx, dz = u.pos.z - cz, n = dx * g.nx + dz * g.nz;
      if (n <= 0 || n >= 2.6 || Math.abs(dx * tx + dz * tz) > half + 2.5) return;
      u.pos.x += g.nx * (2.6 - n); u.pos.z += g.nz * (2.6 - n);
    });
  }
}
// 11/28 23:00 kinome 持ち主（信長の版 act bot 2223・2232：木戸が破れた後、味方の隊が木戸の四十m 内に無いまま（寄0）本人が一人で木戸内へ入り、
//   木戸内の衆徒二十四人に囲まれ、命百から十〜二十秒で倒れた・186〜203秒）→ 主郭と同じく、味方の本物の隊が木戸の四十五m 内に来るまでは、
//   木戸内の衆徒は持ち場の八m より外へ打って出ない（郭の口で一人二人ずつ本人と打ち合う）。味方が来れば元どおり
// 12/12 クラウド kinome 持ち主（act bot --mobile 0436-3：観音丸の木戸が破れた 75秒、先手が五十m 余り後ろのまま本人が一人で郭へ入り、
//   観音丸の守兵二十四人と塀の裏の鉄砲衆に囲まれ（寄0〜3）、93秒で倒れた）→ 木戸内・主郭と同じく、味方の本物の隊が観音丸の木戸の四十五m 内に来るまでは、
//   観音丸の守兵は持ち場の八m より外へ打って出ない（郭の口で一人二人ずつ本人と打ち合う）。味方が来れば元どおり（?k1212kc=0 で前）
const KANNON_CALM_OFF = typeof location !== 'undefined' && /[?&]k1212kc=0(&|$)/.test(location.search);
const KANNON_WEAR_OFF = typeof location !== 'undefined' && /[?&]k1212kw=0(&|$)/.test(location.search);
const K1225KKQ_OFF = typeof location !== 'undefined' && /[?&]k1225kkq=0(&|$)/.test(location.search);
const K1219KRG_OFF = typeof location !== 'undefined' && /[?&]k1219krg=0(&|$)/.test(location.search);
// 12/23 23時 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 2253-kinome-2 の 231秒★★「自分のすぐそばの敵が6秒以上なにもしない」×4
//   ＝本道の一揆の小勢・横腹へ斬り込む一揆勢が本人の三・五m 内で狙い無し）：本人を狙う数を削る七か所の向け直しは、二十二m 内に味方がいないと狙いを空にし、
//   空にされた兵は考え直しでまた本人を取り、また空にされて、本人の隣で立ち尽くしていた → 味方がいない時、本人の四m 内の兵は本人を狙ったまま構えて間を置く
//   （打ち込みの間 cd を一・五秒より縮めない＝本人へ当たる数は前と同じ・?k1223kib=0 で前）
const K1223KIB_OFF = typeof location !== 'undefined' && /[?&]k1223kib=0(&|$)/.test(location.search);
function kHoldBeside(u, best, P) {
  if (best || K1223KIB_OFF || !P?.alive || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 4) return;
  u.target = P; u.cd = Math.max(u.cd || 0, 1.5);
}
const K1219KG_OFF = typeof location !== 'undefined' && /[?&]k1219kg=0(&|$)/.test(location.search);
function kinomeKannonCalm(rt) {
  const F = rt.flags, g = F.d?.kannon?.real;
  // 12/12 18:00 UTC クラウド kinome 持ち主（act bot --mobile 1754-kinome：観音丸の段 114〜118秒、木戸の口で K826『塀の裏の城方の鉄砲衆』の一発三十五が
  //   守兵の打ち込みに重なり、命百から四秒で倒れた）→ 越前の版（b_echizen.js ?k1212ecg）と同じく、塀の裏の撃ち手から本人への当たりは五秒で八まで
  //   （撃つ数・音・煙・怯みは同じ。越前は自分の包みを持つので木ノ芽峠だけ・?k1212kk=0 で前）
  if (!F.k826CapOn && rt.def === kinome && rt.player?.takeDamage && !(typeof location !== 'undefined' && /[?&]k1212kk=0\b/.test(location.search))) {
    F.k826CapOn = true;
    const pl = rt.player, td = pl.takeDamage;
    // 12/12 19:35 UTC クラウド kinome 持ち主（act bot --mobile 1911-kinome：木戸の段 353〜357秒、峠道 (4,-257) で『木戸前に打って出た一揆勢』の足軽の
    //   一太刀五十が三つ続き命百から四秒で倒れた。主郭の段だけ一太刀三十四までにしてあった）→ 木ノ芽峠の全段で、刃（鉄砲・弓・木戸でない）の一太刀は三十四まで
    //   （三太刀目の前に命三割半の間が入る。敵の数・打ちかかる数は同じ・?k1212km=0 で前）
    const MELEE_CAP = !(typeof location !== 'undefined' && /[?&]k1212km=0\b/.test(location.search));
    pl.takeDamage = function (a, s, ...r) {
      //   一太刀五十は共通の『構えずに受けた刃の床』（player_hurt.js・足軽で命の五割）で、渡す傷を削っても床で五十に戻る（1921 で確かめた）。
      //   床は群の dmgMultPlayer で軽くなるので、この一太刀の間だけ群の dmgMultPlayer を 0.68 までにして床を三十四にする（一太刀の上限三割五分と揃う）
      const mg = MELEE_CAP && s && !s.isStruct && s.type !== 'gun' && s.type !== 'bow' && this.u.hitKind !== 'gun' && this.u.hitKind !== 'arrow' ? s.group : null;
      const mo = mg ? mg.dmgMultPlayer : undefined;
      // 12/19 09:20 UTC クラウド kinome 持ち主（act bot --mobile 描かず 0855-kinome：本人が 57秒に観音丸の木戸へ一人で着き 61秒に破った。先手は百m 余り後ろで
      //   木戸が破れるまで寄らず（0904 の位置の記録＝木戸を味方が来るまで止めると先手は来ず二百七十秒待った）、木戸の口で三十四の太刀が続き 86秒に倒れた★★）
      //   → 観音丸の段で味方の本物の隊が木戸の四十五m 内に無い間は、一太刀を二十まで（五太刀で倒れる。打ちかかる数・寄せは同じ・?k1219kg=0 で前）
      const alone = F.kannonAlone && rt.phase === 'kannon' && !F.kannonFell && !K1219KG_OFF;
      if (mg) mg.dmgMultPlayer = Math.min(mo ?? 9, alone ? 0.4 : 0.68);
      const k826 = s?.group?.k826 && this.u.hitKind === 'gun', hp0 = this.u.hp; let tk;
      const bw = !K1223KBW_OFF && s && !s.isStruct && s.type === 'bow';
      try { tk = td.call(this, a, s, ...r); } finally { if (mg) { if (mo === undefined) delete mg.dmgMultPlayer; else mg.dmgMultPlayer = mo; } }
      // 12/23 01:40 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0123-kinome：副郭の段 397・423秒、『副郭の弓衆』が本人の〇・九〜一m から
      //   一本五十・六十三を当て、命六十三から一本で倒れた★★。弓の手は上の刃の上限（三十四）から外れていた）→ 弓衆の一本は二十五まで（矢の数・狙う数は同じ・?k1223kbw=0 で前）
      if (bw && tk > 25) tk = 25;
      // 12/23 06:35 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0616-kinome：副郭の段 523秒、『木戸内の一揆勢』の侍の一太刀四十一が
      //   上の床（dmgMultPlayer 0.68）をすり抜け命六十から十九へ・543秒に倒れた★★。侍の床は足軽より高く三十四に収まらない）
      //   → 刃の一太刀は、渡した後に削られた命で見ても三十四まで（敵の数・打ちかかる数は同じ・?k1223ksm=0 で前）
      if (mg && !K1223KSM_OFF && this.u.alive && hp0 - this.u.hp > 34) { this.u.hp = hp0 - 34; if (tk > 34) tk = 34; }
      // 12/24 15:50 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1532-kinome：主郭の段 529秒、囲まれて命三十五の所へ
      //   『西光寺の衆徒（主郭の守り）』の鉄砲が一m から一発五十を当て倒れた★★★。刃・弓・塀の裏の鉄砲には上限があり、郭の中の鉄砲だけ外れていた）
      //   → 本人の六m 内から撃った鉄砲（塀の裏の撃ち手でない）の一発は二十五まで（撃つ数・音・煙・怯みは同じ・?k1224kgn=0 で前）
      if (!K1224KGN_OFF && !k826 && s && !s.isStruct && (s.type === 'gun' || this.u.hitKind === 'gun') && s.pos && Math.hypot(s.pos.x - this.u.pos.x, s.pos.z - this.u.pos.z) < 6 && this.u.alive && hp0 - this.u.hp > 25) { this.u.hp = hp0 - 25; if (tk > 25) tk = 25; }
      if (k826 && tk > 0) {
        const w = F._k826k || (F._k826k = { t: -1e9, sum: 0 });
        if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
        const lost = Math.max(0, hp0 - this.u.hp) || tk, room = Math.max(0, 8 - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.1;
        if (this.u.alive && hp0 - this.u.hp > keep) this.u.hp = Math.min(this.u.maxHp, hp0 - keep);
        w.sum += keep; tk = Math.min(tk, keep);
      }
      return tk;
    };
  }
  if (KANNON_CALM_OFF || !g || !g.count || g.routed || rt.t < (F.kannonCalmAt || 0)) return;
  F.kannonCalmAt = rt.t + 0.5;
  if (g._aggroK === undefined) g._aggroK = g.aggro;
  const on = !F.kannonFell && !F.ending && rt.player.u.alive && rt.phase === 'kannon';
  const sg = F.gateKannon?.struct?.seg, gx = sg ? (sg[0] + sg[2]) / 2 : GATE_KANNON.x, gz = sg ? (sg[1] + sg[3]) / 2 : GATE_KANNON.z;
  const near = on && [F.ake, F.reserve].some((b) => active(b) && b.real?.count && (() => { const q = b.real.center(); return Math.hypot(q.x - gx, q.z - gz) < 45; })());
  g.aggro = !on || near ? g._aggroK : Math.min(g._aggroK ?? 8, 8);
  // 12/12 07:55 クラウド kinome 持ち主（act bot --mobile 0746-kinome：木戸の口 (-4,-585) で先手が来る前に本人が一人（寄0）、
  //   持ち場が口の八m 内の守兵四人が代わる代わる突き、命 66→0 で170秒に倒れた）→ 先手が着くまで本人を狙う観音丸の守兵は二人まで（主郭の三人までと同じ型）
  const P = rt.player.u;
  // 12/12 18:00 UTC クラウド kinome 持ち主（act bot --mobile 1731-kinome：先手が着いた後の 170〜171秒、観音丸の木戸の内 (2,-581) で守兵三人に囲まれ
  //   命 73→37→4→0 と一秒で倒れた）→ 先手が着いた後も、本人を狙う守兵は三人まで、命が六割を割れば二人まで（1736-kinome：命百から四十三の二太刀・一秒）（?k1212kn=0 で前）
  // 12/12 19:40 UTC クラウド kinome 持ち主（act bot --mobile 1917-kinome：観音丸の木戸の内 (1〜21,-583〜-600) で命が三割を割った本人が十五秒退く間、
  //   守兵二人が背から代わる代わる突き（足軽二十五×三）113秒に倒れた）→ 命が三割半を割ったら本人を狙う守兵は一人まで（退く間を残す・?k1212km=0 で前）
  const low = P.alive && P.hp < (P.maxHp || 100) * 0.35 && !(typeof location !== 'undefined' && /[?&]k1212km=0\b/.test(location.search));
  F.kannonAlone = on && !near;
  const cap = low ? 1 : !near ? 2 : KANNON_NEAR_OFF || !P.alive ? 0 : P.hp < (P.maxHp || 100) * 0.6 ? 2 : 3;
  // 12/26 21:00 UTC クラウド kinome の一時間の持ち主（K1497・act bot 2031-kinome：観音丸の段 30〜109秒で本人の討0 のまま、先手が守兵を先に皆討って段が進んだ・五本に一本）
  //   → 観音丸の段で本人が二人討つまで（段に入って七十秒まで）、先手・後備えは自分に掛かって来ない守兵には打ちかからない（始めの段の K1225KBK と同じ型・兵の数と一撃は同じ・?k1226kkk=0 で前）
  if (on && near && !K1226KKK_OFF) {
    if (F.kanK0 === undefined) { F.kanK0 = rt.stats?.kills || 0; F.kanKT = rt.t; F.kanIn = 0; }
    // 12/26 21:45 UTC 同じ持ち主（act bot 2048：本人が郭の外で七十秒が尽き、先手が討って本人の討1）→ 七十秒は本人が観音丸の郭の内か木戸の二十五m 内に居る間だけ数える（壁の時計では百五十秒まで・?k1226kki=0 で前の七十秒）
    const pIn = K1226KKI_OFF || (F.C?.kuruwa?.kannon?.test?.(P.pos.x, P.pos.z)) || Math.hypot(P.pos.x - gx, P.pos.z - gz) < 25;
    if (pIn) F.kanIn += 0.5;
    const kkT = K1226KKI_OFF ? rt.t - F.kanKT : F.kanIn;
    // 12/26 22:40 UTC 同じ持ち主（act bot 2221-kinome-2：本人（bot）が息を切らし郭の東百四十m (142,-630) へ退いた間も、壁の時計の百五十秒まで先手が守兵に打ちかからず、
    //   木戸の口で五十秒・観音丸の段は三百秒に延びた）→ 控えるのは本人が観音丸の郭の内か木戸の四十五m 内に居る間だけ（遠くへ退いた間は先手が普段どおり攻める・?k1226kkn=0 で前）
    const pNear = K1226KKN_OFF || (F.C?.kuruwa?.kannon?.test?.(P.pos.x, P.pos.z)) || Math.hypot(P.pos.x - gx, P.pos.z - gz) < 45;
    if (pNear && (rt.stats?.kills || 0) - F.kanK0 < 2 && kkT < 70 && rt.t - F.kanKT < 150) {
      for (const b of [F.ake, F.reserve]) if (active(b) && b.real) for (const a of b.real.units) {
        const t = a.alive && a.target;
        // 12/26 22:50 UTC 同じ持ち主（act bot 2234-kinome・2234-kinome-2：木戸が破れた後、先手が道の点 #0（木戸の口）に三十秒留まり、木戸の内に立つ守兵十九人を
        //   相手に取れず通れず、本人だけ郭へ入って囲まれ 75・139秒に倒れた★★）→ 木戸が破れた後は、先手の兵の五m 内の守兵（行く手を塞ぐ者）とは打ち合う（?k1226kkb=0 で前）
        if (t && t.group === g && t.target !== a && (K1226KKB_OFF || F.gateKannon?.struct?.alive || Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z) > 5)) { a.target = null; a.atk = null; a.aiT = 0.4; }
      }
    }
  }
  if (!on || !cap || rt.army.duel) return;
  let n = 0;
  for (const u of g.units) {
    if (!u.alive || u.fleeing || u.target !== P || ++n <= cap) continue;
    let best = null, bd = 22;
    rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
    u.target = best; u.atk = null; u.swing = null; u.aiT = best ? 2.5 : 1.5; kHoldBeside(u, best, P);
  }
}
const K1226KKB_OFF = typeof location !== 'undefined' && /[?&]k1226kkb=0(&|$)/.test(location.search);
const K1226KKN_OFF = typeof location !== 'undefined' && /[?&]k1226kkn=0(&|$)/.test(location.search);
// 12/26 22:15 UTC クラウド kinome の一時間の持ち主（K1497・act bot 2146×3：手ほどきの段が三本とも四十五秒・本人の討0 のまま観音丸の段へ進んだ。
//   本人は二十五秒に小勢の二十m へ着き、まだ小勢が二人・一人残る間に二十五秒の打ち切りが来た）→ 本人の三十m 内に門外の小勢が残る間は、打ち切りを二十五秒→五十秒に（?k1226kbg=0 で前）
const K1227KOW_OFF = typeof location !== 'undefined' && /[?&]k1227kow=0(&|$)/.test(location.search);
const K1227KWH_OFF = typeof location !== 'undefined' && /[?&]k1227kwh=0(&|$)/.test(location.search);
const K1226KBG_OFF = typeof location !== 'undefined' && /[?&]k1226kbg=0(&|$)/.test(location.search);
function kbgWait(rt) {
  if (K1226KBG_OFF) return false;
  const g = rt.flags.roadGuards?.[0]?.real, P = rt.player.u;
  return !!g && g.units.some((o) => o.alive && !o.fleeing && Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) < 30);
}
const K1226KKI_OFF = typeof location !== 'undefined' && /[?&]k1226kki=0(&|$)/.test(location.search);
const K1226KKK_OFF = typeof location !== 'undefined' && /[?&]k1226kkk=0(&|$)/.test(location.search);
const K1219KSW_OFF = typeof location !== 'undefined' && /[?&]k1219ksw=0(&|$)/.test(location.search);
const K1219KSG_OFF = typeof location !== 'undefined' && /[?&]k1219ksg=0(&|$)/.test(location.search);
const K1220KGU_OFF = typeof location !== 'undefined' && /[?&]k1220kgu=0(&|$)/.test(location.search);
const K1220KSM_OFF = typeof location !== 'undefined' && /[?&]k1220ksm=0(&|$)/.test(location.search);
function kinomeSouCalm(rt) {
  const F = rt.flags, g = F.d?.kinomeSou?.real;
  if (!g || !g.count || g.routed || rt.t < (F.souCalmAt || 0)) return;
  F.souCalmAt = rt.t + 0.5;
  if (g._aggroS === undefined) g._aggroS = g.aggro;
  const on = F.kannonFell && !F.souFell && !F.ending && rt.player.u.alive;
  // 12/12 クラウド kinome 持ち主：GATE_KINOME は城の図の座標で世の座標でない（木戸の当たりは z −147 前後・GATE_KINOME.z は −30）＝味方が来ても near が真にならなかった。木戸の当たりの真ん中で測る（?k1212kc=0 で前）
  const sg = !KANNON_CALM_OFF && F.gateKinome?.struct?.seg, gx = sg ? (sg[0] + sg[2]) / 2 : GATE_KINOME.x, gz = sg ? (sg[1] + sg[3]) / 2 : GATE_KINOME.z;
  const near = on && [F.ake, F.reserve].some((b) => active(b) && b.real?.count && (() => { const q = b.real.center(); return Math.hypot(q.x - gx, q.z - gz) < 45; })());
  g.aggro = !on || near ? g._aggroS : Math.min(g._aggroS ?? 8, 8);
  // 12/12 14:55 クラウド kinome 持ち主（act bot --mobile 1425-kinome：木戸が破れた 431秒、木戸の口 (-3,-145) に立つ本人へ木戸内の一揆勢が一度に寄り、
  //   侍五十一・十二…で命百から三秒で倒れた・寄6）→ 木戸が破れてから二十秒は、味方の有無を問わず本人を狙う一揆勢は二人まで（観音丸の決まりと同じ型・?k1212kw=0 で前）
  const P = rt.player.u;
  // 12/20 03:00 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0249-kinome：木戸が破れる前の 150〜196秒、木戸の前 (-13,-147) で
  //   『木戸前に打って出た一揆勢』と『本道の一揆の小勢』に囲まれ（寄2〜3・本人を狙う五〜九人）、一太刀三十四・二十五が続き命百から四十五秒で倒れた★★。
  //   この決まりは木戸が破れた後だけ効いていた）→ 木戸が立っている間も、本人が木戸の五十m 内で命七割を割るか囲まれていれば同じ決まり（?k1220kgu=0 で前）
  const gateUp = !!F.gateKinome?.struct?.alive;
  if (!on || KANNON_WEAR_OFF || (gateUp && K1220KGU_OFF) || rt.army.duel) return;
  if (!gateUp && F.souBrokeT === undefined) F.souBrokeT = rt.t;
  // 12/19 16:10 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1557-kinome：木戸が破れた 220秒から本人が木戸の口 (-4,-145) に立ち、
  //   二十秒の後（240秒〜）木戸内の一揆勢が寄り（寄3）、受けで息が尽きて（sta0）命 66→62→27→0 と四秒で倒れた）
  //   → 二十秒を過ぎても、本人が木戸の十二m 内で命七割を割っている間は同じ決まりを続け、息が二割を割っていれば本人を狙うのは一人まで（?k1219ksg=0 で前）
  // 12/19 21:50 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 2132-kinome：木戸が破れた後、本人が木戸の口から塀に沿って東へ五十m 退き (45,-145) の隅で
  //   木戸内の一揆勢に囲まれ（寄3・侍四十一）命 72→61→20→0 と十二秒で倒れた＝十二m の外なので決まりが効かなかった）→ 命七割を割っている間は木戸の五十m 内まで同じ決まり（?k1219ksw=0 で前）
  // 12/20 02:00 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0142-kinome・0146-kinome：木戸の口 (-4,-145) で本人が『避』のまま寄4〜7・速0 で囲まれ、
  //   命が七割より上の間は決まりが効かず 81→42 と五秒で割れ、その後も二人に打たれ（侍の一太刀）283・313秒に倒れた★★）
  //   → 囲まれている間は命七割より上でも同じ決まり・命が四割を割れば本人を狙うのは一人まで（?k1220ksm=0 で前）
  const atMouth = !K1219KSG_OFF && Math.hypot(P.pos.x - gx, P.pos.z - gz) < (K1219KSW_OFF ? 12 : 50) && (P.hp < (P.maxHp || 100) * 0.7 || !K1220KSM_OFF && !!P.mobbed);
  if ((gateUp || rt.t - F.souBrokeT > 20) && !atMouth) return;
  const cap = !K1219KSG_OFF && ((rt.player.sta ?? 100) < 20 || !K1220KSM_OFF && P.hp < (P.maxHp || 100) * 0.4) ? 1 : 2;
  let n = 0;
  // 12/12 17:20 UTC クラウド kinome 持ち主（act bot --mobile 1714-kinome：木戸が破れた 229秒、木戸の口で木戸内の一揆勢と本道の一揆の小勢に
  //   背から代わる代わる突かれ（足軽四十三・二十五…）245秒に倒れた）→ この二十秒は本人の十二m 内で本人を狙う一揆方（本道の小勢も）を合わせて二人まで（?k1212kj=0 で前）
  const pool = K1212KJ_OFF ? g.units : [];
  if (!K1212KJ_OFF) rt.army.forNear(P.pos.x, P.pos.z, 12, (a) => { if (a.team === 1 && a.alive && !a.isStruct && !a.fleeing && a.target === P) pool.push(a); });
  for (const u of pool) {
    if (!u.alive || u.fleeing || u.target !== P || ++n <= cap) continue;
    let best = null, bd = 22;
    rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
    u.target = best; u.atk = null; u.swing = null; u.aiT = best ? 2.5 : 1.5; kHoldBeside(u, best, P);
  }
}
// 12/20 00:30 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0025-kinome：主郭の段 404秒から本人が主郭の口の西の隅 (-19,131) で息が尽き（sta 4〜17）、
//   主郭の衆徒に代わる代わる打たれ（侍 四十六・足軽…）命 89→43→2→0 と二十秒余りで 472秒に倒れた★★。木戸内（kinomeSouCalm）の決まりが主郭の段には無かった）
//   → 主郭の段で本人の命が七割を割っている間は、本人の十二m 内で本人を狙う一揆方は二人まで、息が二割を割れば一人まで（ほかは二十二m 内の味方へ・遊ぶ人にも効く・?k1220khc=0 で前）
const K1220KHC_OFF = typeof location !== 'undefined' && /[?&]k1220khc=0(&|$)/.test(location.search);
function kinomeHonCap(rt) {
  const F = rt.flags, P = rt.player.u;
  if (K1220KHC_OFF || rt.phase !== 'hon' || F.ending || !P.alive || rt.army.duel || rt.t < (F.honCapAt || 0)) return;
  F.honCapAt = rt.t + 0.5;
  if (P.hp >= (P.maxHp || 100) * 0.7) return;
  const cap = (rt.player.sta ?? 100) < 20 ? 1 : 2;
  const pool = [];
  const lord = F.d?.kinomeHon?.taishoU;
  rt.army.forNear(P.pos.x, P.pos.z, 12, (a) => { if (a.team === 1 && a.alive && !a.isStruct && !a.fleeing && a.target === P && a !== lord) pool.push(a); });
  let n = 0;
  for (const u of pool) {
    if (++n <= cap) continue;
    let best = null, bd = 22;
    rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== 0 || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
    u.target = best; u.atk = null; u.swing = null; u.aiT = best ? 2.5 : 1.5; kHoldBeside(u, best, P);
  }
}
const K1227KDS_OFF = typeof location !== 'undefined' && /[?&]k1227kds=0(&|$)/.test(location.search);
function kinomeHonCalm(rt) {
  // 11/18 クラウド kinome-owner-1118h・i（主郭の段：本人が先手・後備えより百m 先に主郭の口へ着き、衆徒十九〜三十六人に一人で囲まれ倒れた・act bot 461・674・423秒）。
  //   味方の本物の隊が主郭の四十五m 内に来るまでは、衆徒は郭の口の八m より外へ打って出ない（口で一人二人ずつ本人と打ち合う）
  const F = rt.flags, g = F.d?.kinomeHon?.real;
  if (!g || !g.count || g.routed || F.ending) return;
  if (g._aggro0 === undefined) g._aggro0 = g.aggro;
  const c = F.C?.kuruwa?.kinome_hon?.centroid || g.anchor;
  const near = [F.ake, F.reserve].some((b) => active(b) && b.real && (() => { const q = b.real.center(); return Math.hypot(q.x - c.x, q.z - c.z) < 45; })());
  g.aggro = near || rt.phase !== 'hon' ? g._aggro0 : Math.min(g._aggro0 ?? 8, 8);
  // 11/19 kinome 持ち主（act bot 位置の記録 0445：本人が味方より先に主郭の口の内 (0,123〜137) に着いても、八m より外の衆徒は打ちかからず、
  //   本人は命百のまま斬り合いが起きなかった＝主郭の段の討ち取り0〜4）→ 本人が郭の三十五m 内で命が六割より多い間は、十一m 内の衆徒が打ちかかる（数人ずつ）
  if (!near && rt.phase === 'hon' && rt.player.u.alive && rt.player.u.hp > (rt.player.u.maxHp || 100) * 0.6 && Math.hypot(rt.player.u.pos.x - c.x, rt.player.u.pos.z - c.z) < 35) g.aggro = Math.min(g._aggro0 ?? 11, 11);
  // 11/18 クラウド kinome-owner-1118i（act bot 位置の記録 424→444秒）：先手・後備え七十余りが主郭へ着くと、衆徒三十四人が二十秒で丸ごと背を向け、
  //   本人は主郭の段で一人も斬れない（act bot 三回とも副郭・主郭の段の討ち取り0〜6）。最後の郭の守りは、本人が主郭の三十五m 内にいて
  //   十二人より多く残る間は組ごと崩れない（一人ずつの逃げ・討たれは今のまま。少なくなれば今までどおり崩れて府中へ退く）
  if (g._noRout0 === undefined) g._noRout0 = !!g.noRout;
  const pu = rt.player.u;
  //   本人の命が半ばを割ったら（act bot 458・462秒で囲まれて倒れた）締めを解き、今までどおり崩れて退く
  // 11/18 15:50 kinome 持ち主：真敬を置いた後の act bot 六回のうち四回、郭が崩れると真敬も一緒に逃げ、本人が討てなかった。
  //   真敬が生きている間は、旗本の三人が残るまで郭は崩れない（史実は木ノ芽峠で戦死）
  const lord = F.d.kinomeHon.taishoU, lordUp = lord?.alive && !lord.fleeing && g.units.includes(lord);
  // 12/12 17:40 UTC クラウド kinome 持ち主（act bot --mobile 1722-kinome：主郭の段 643・657秒、命百から真敬の二太刀（五十一・六十）で倒れた。
  //   命三割半で間を置く決まりは、一太刀が残りの命より重いと効かない）→ 主郭の段の真敬から本人への一太刀は三十四まで
  //   （二太刀で三割半を割り、三太刀目の前に必ず間が入る。何でやられたか分かる間を残す・?k1212ks=0 で前）
  //   本人への傷は army.damage でなく player.takeDamage を通る（1726 の三本で army.damage の包みは効かなかった）
  if (!SHINKEI_CAP_OFF && lord && !F.shinkeiCapOn && rt.player?.takeDamage) {
    F.shinkeiCapOn = true;
    const pl0 = rt.player, td0 = pl0.takeDamage;
    pl0.takeDamage = function (amount, src, ...r) {
      // 同じ持ち主 18:00（1742-kinome：主郭の段 634・651秒、主郭の守りの侍の五十一・六十の二太刀で命百から倒れた）→ 主郭の守りの兵の一太刀も三十四まで
      if ((src === lord || src?.group && src.group === F.d?.kinomeHon?.real) && amount > 34 && rt.phase === 'hon') amount = 34;
      return td0.call(this, amount, src, ...r);
    };
  }
  // 11/18 22:45 kinome 持ち主（act bot 位置の記録 2240：真敬を討った後も残り十九人が十二人を割るまで二十五秒崩れず、主郭の段が延びた）→ 真敬が討たれたら締めを解く（大将討死で崩れる）
  const lordDown = lord && !lord.alive;
  g.noRout = g._noRout0 || (!lordDown && rt.phase === 'hon' && near && pu.alive && pu.hp > (pu.maxHp || 100) * 0.5 && (g.count > 12 || lordUp && g.count > 3) && Math.hypot(pu.pos.x - c.x, pu.pos.z - c.z) < 35);
  // 11/18 16:40 kinome 持ち主（act bot 1630：旗本が三人を割って郭が崩れ、真敬も逃げて本人は討てず＝史実は峠で戦死）→ 名乗った後の真敬は、本人が三十五m 内の間は一人になっても退かない
  if (!g.noRout && lordUp && F.shinkeiCall && rt.phase === 'hon' && pu.alive && pu.hp > (pu.maxHp || 100) * 0.4 && Math.hypot(pu.pos.x - c.x, pu.pos.z - c.z) < 35) g.noRout = true;
  // 本人が真敬の十五m に入ったら、真敬が名乗って本人へ打ちかかる（act bot 1551：本人の二m にいても周りの衆徒と打ち合うだけで、真敬は奥で采配のまま）
  // 11/21 kinome 持ち主（act bot 位置の記録 0433 b・c：本人が味方より四十〜六十秒先に主郭の口へ着き、真敬の十七〜十九m まで寄っても名乗らず、
  //   本人は何も起きないまま退いて味方を待った＝主郭の段 百秒余り）→ 名乗りの間合いを二十m に（真敬は郭の奥で、口の内から十五m に届きにくい）
  if (lordUp && !F.shinkeiCall && rt.phase === 'hon' && pu.alive && pu.hp > (pu.maxHp || 100) * 0.4 && Math.hypot(lord.pos.x - pu.pos.x, lord.pos.z - pu.pos.z) < 20) {
    F.shinkeiCall = true; lord.target = pu; lord.aiT = 0;
    rt.say('西光寺真敬', '石田の西光寺真敬なり！　この峠、一歩も通さぬ！', 3.2);
    // 11/18 16:20 kinome 持ち主（act bot 1556：名乗っても本人は真敬の五m で衆徒に囲まれ避けに回り、討てない回が多い）
    //   名乗ったら一騎打ちの見せ方（army_duel.js）に入れ、すぐそばの衆徒は退いて輪になる（離れた衆徒は味方と斬り合い続ける）
    if (!rt.army.duel && rt.army.duelStart) rt.army.duelStart(lord, true);
  } else if (lordUp && F.shinkeiCall && pu.alive && pu.hp > (pu.maxHp || 100) * 0.4 && !lord.target && Math.hypot(lord.pos.x - pu.pos.x, lord.pos.z - pu.pos.z) < 15) { lord.target = pu; }
  // 11/21 kinome 持ち主（act bot 0445 位置の記録 334〜440秒：本人が主郭の郭の内でも真ん中から四十m 余りの端 (-30,98) に立つと、真敬は五十〜六十m 奥の持ち場のまま、
  //   衆徒も打って出ず、百秒なにも起きなかった）→ 本人が主郭の郭の内か三十五m 内に十五秒いて、まだ名乗りが無ければ、真敬が本人へ歩み寄る（二十m で名乗る）
  if (lordUp && !F.shinkeiCall && rt.phase === 'hon') {
    const inHon = pu.alive && pu.hp > (pu.maxHp || 100) * 0.6 && (F.C?.kuruwa?.kinome_hon?.test(pu.pos.x, pu.pos.z) || Math.hypot(pu.pos.x - c.x, pu.pos.z - c.z) < 35);
    F.shinkeiWaitT = inHon ? (F.shinkeiWaitT ?? rt.t) : null;
    if (lord._oT0 === undefined) lord._oT0 = !!lord.oTaisho;
    if (inHon && rt.t - F.shinkeiWaitT > 15) { lord.oTaisho = false; lord.target = pu; lord.aiT = Math.max(lord.aiT || 0, 1.5); }
    else if (!inHon && lord.target === pu) { lord.oTaisho = lord._oT0; lord.target = null; }
  }
  // 11/18 19:35 kinome 持ち主（act bot 1914・1921：一騎打ちが百秒で解けた後、真敬は大将の構え（oTaisho）で持ち場へ戻り本人の三十七〜五十m 先に立ち、
  //   本人は主郭の真ん中で敵0のまま二百〜六百秒立ち尽くした（主郭の段 434・607秒）。名乗った後の真敬は、本人が主郭の四十五m 内なら本人へ歩み寄り、
  //   十五m 内で一騎打ちを結び直す（解けて四秒は置く）。命の多さも置いた時の三百二十に（taisho の支度で四百五十六に戻っていた）
  // 11/19 kinome 持ち主（act bot d3 位置の記録：本人が真敬の二〜七m で百秒打ち合っても命 316→32 で、一騎打ちが百秒の時切れまで続き主郭の段が百六十四秒）→ 主郭の段の真敬の命は二百まで
  if (lord && !F.shinkeiHp && rt.phase === 'hon') { F.shinkeiHp = 1; lord.maxHp = Math.min(lord.maxHp || 200, 200); lord.hp = Math.min(lord.hp, lord.maxHp); }
  // 11/18 19:50 kinome 持ち主（act bot 1940：本人が命一割で一騎打ちに入ったまま真敬の一太刀で倒れた・主郭の段 436秒）。
  //   一騎打ちの中で本人の命が三割半を割ったら、真敬は一歩退いて間を置く（二十秒は結び直さない）
  if (lordUp && rt.army.duel?.foe === lord && pu.alive && pu.hp < (pu.maxHp || 100) * 0.35 && rt.army.duelEnd) {
    rt.army.duelEnd(false, ''); F.shinkeiReAt = rt.t + 20; lord.target = null; lord.atk = null;
  }
  // 12/05 12:35 クラウド kinome 持ち主（act bot --mobile 1218-kinome-3 位置の記録 415〜554秒：郭に真敬ひとりが残ってから、真敬が本人の三〜八m で打ち続け、
  //   本人は息四〜十五のまま受けて退くだけで一太刀も返せず、主郭の段が二百秒）→ 本人の息が二割を割ったら、真敬は五秒間を置いて構え直す
  //   （打ち合う二人が息を整える間。一騎打ちは解き、間の後に結び直す。命の三割半の間と同じ仕組み）
  const pl = rt.player;
  if (lordUp && F.shinkeiCall && rt.phase === 'hon' && pu.alive && pl.maxSta && pl.sta < pl.maxSta * 0.2 && rt.t > (F.shinkeiBreathT || 0) &&
    Math.hypot(lord.pos.x - pu.pos.x, lord.pos.z - pu.pos.z) < 10) {
    F.shinkeiBreathT = rt.t + 12;
    if (rt.army.duel?.foe === lord && rt.army.duelEnd) rt.army.duelEnd(false, '');
    F.shinkeiReAt = Math.max(F.shinkeiReAt || 0, rt.t + 5); lord.target = null; lord.atk = null;
  }
  if (lordUp && F.shinkeiCall && rt.phase === 'hon' && rt.army.duel?.foe !== lord) {
    const seek = pu.alive && pu.hp > (pu.maxHp || 100) * 0.4 && Math.hypot(pu.pos.x - c.x, pu.pos.z - c.z) < 45;
    if (lord._oT0 === undefined) lord._oT0 = !!lord.oTaisho;
    lord.oTaisho = seek ? false : lord._oT0;
    if (seek) {
      const d = Math.hypot(lord.pos.x - pu.pos.x, lord.pos.z - pu.pos.z);
      if (rt.army.duel) F.shinkeiReAt = Math.max(F.shinkeiReAt || 0, rt.t + 4);
      else if (d < 15 && Math.abs(lord.pos.y - pu.pos.y) < 3 && rt.t > (F.shinkeiReAt || 0) && rt.army.duelStart) rt.army.duelStart(lord, true);
      else { lord.target = pu; lord.aiT = Math.max(lord.aiT || 0, 1.5); }
    }
  }
  // 11/18 16:25 kinome 持ち主（act bot 1617：本人が主郭の四十六m にいる間に味方の先手が真敬を討ち、本人は名のある将0）
  //   主郭の段で本人が主郭の七十m 内にいる間は、味方の兵から真敬への傷を三割半に（本人の刃はそのまま。本人が来なければ今までどおり）
  // 11/18 21:45 kinome 持ち主（act bot 2135 位置の記録：主郭の旗本が尽きて真敬ひとりが残ってから、一騎打ちで命三百二十を本人が少しずつ削り、
  //   百三十秒かけても討ち切れず主郭の段が二百秒を超えた）。郭に真敬ひとりになったら、手負いの息切れで命が毎秒三ずつ減る（四十より下へは減らさず、止めは本人の刃）
  // 11/18 22:50 kinome 持ち主（act bot 2240 位置の記録：一騎打ちが解けた後、真敬が主郭の四十m 下 (-12,108) で味方と斬り合い、本人は主郭の奥 (0,148) に立ち、
  //   旗本が尽きても真敬が百秒討たれず主郭の段が二百五十秒）→ 名乗った後の真敬は、本人が六十m 内の間、本人を狙い続ける（離れていれば本人の方へ戻る）
  // 11/19 03:40 kinome 持ち主（act bot 0322：一騎打ちで命三割半を割って真敬が退いた直後、この決まりで真敬がすぐ本人を狙い直し、
  //   背から六十の一太刀で倒れた・559秒）→ 間を置く二十秒の間と、本人の命が四割を割っている間は狙い直さない（seek と同じ物差し）
  if (lordUp && F.shinkeiCall && rt.phase === 'hon' && pu.alive && lord.target !== pu && rt.t > (F.shinkeiReAt || 0) && pu.hp > (pu.maxHp || 100) * 0.4
    && Math.hypot(lord.pos.x - pu.pos.x, lord.pos.z - pu.pos.z) < 60) { lord.target = pu; lord.aiT = 0; }
  if (lordUp && lord.target === pu && rt.army.duel?.foe !== lord && (rt.t <= (F.shinkeiReAt || 0) || pu.hp <= (pu.maxHp || 100) * 0.35)) { lord.target = null; lord.atk = null; }
  const honZ = F.SZ?.byId?.kinome_hon;
  // 11/21 kinome 持ち主（act bot 0436 位置の記録 334〜419秒：一騎打ちが八十秒続き、本人は息切れ（sta 3〜15）で避け続け、真敬の命二百が減らず主郭の段が百二十秒）
  //   → 一騎打ちが四十秒を超えたら、真敬も手負いの息切れで命が毎秒三ずつ減る（四十より下へは減らさず、止めは本人の刃。下の郭に一人の時と同じ）
  const inDuel = lordUp && rt.army.duel?.foe === lord;
  F.shinkeiDuelT = inDuel ? (F.shinkeiDuelT ?? rt.t) : null;
  // 12/27 08:40 UTC クラウド kinome の一時間の持ち主（K1497・act bot --mobile 描かず THREE_LOCAL POSLOG_X 0823-kinome-2：主郭の段 420〜663秒、
  //   一騎打ちが息の間（上の shinkeiBreath・十二秒ごとに解いて五秒後に結び直す）で切れる度に四十秒の時計が〇へ戻り、真敬の命は 200→199 のまま、
  //   本人は息〇〜二十五で避け続け、二百四十秒の打ち切りで郭が崩れて真敬は逃げた＝主郭の段の本人の討0・二百四十三秒）
  //   → 四十秒は主郭の段で一騎打ちを結んでいた秒の合計で数える（息の間で〇へ戻さない・減り方と四十の床は同じ・?k1227kds=0 で前）
  const dtB = Math.min(1, rt.t - (F.shinkeiBleedT ?? rt.t));
  if (inDuel && rt.phase === 'hon') F.shinkeiDuelSum = (F.shinkeiDuelSum || 0) + dtB;
  const duelLong = inDuel && (K1227KDS_OFF ? rt.t - F.shinkeiDuelT > 40 : (F.shinkeiDuelSum || 0) > 40);
  if (lordUp && F.shinkeiCall && rt.phase === 'hon' && (honZ && honZ.enemies <= 1 || duelLong)) {
    const dt = dtB;
    if (lord.hp > 40) lord.hp = Math.max(40, lord.hp - 3 * dt);
  }
  F.shinkeiBleedT = rt.t;
  if (lord?.alive) lord.takeNonPlayer = rt.phase === 'hon' && pu.alive && Math.hypot(pu.pos.x - c.x, pu.pos.z - c.z) < 70 ? 0.35 : null;
  // 11/19 kinome 持ち主（act bot i2 位置の記録 458〜642秒：真敬が命一割を割って主郭の下の段 (本人より十四〜三十三m 低い所) へ離れ、味方の刃では死なず
  //   命0のまま本人から二十〜三十八m に百八十秒残り、主郭の段が二百七十秒）→ 真敬の命が一割を割り本人から十五m より遠い間が二十秒続けば、味方の手でも討てる（峠で討死）
  if (lord?.alive && rt.phase === 'hon') {
    const low = lord.hp <= (lord.maxHp || 200) * 0.1 && (!pu.alive || Math.hypot(lord.pos.x - pu.pos.x, lord.pos.z - pu.pos.z) > 15);
    F.shinkeiLowT = low ? (F.shinkeiLowT ?? rt.t) : null;
    if (low && rt.t - F.shinkeiLowT > 20) { lord.allyOk = true; lord.invuln = false; }
    if (lord.allyOk) lord.takeNonPlayer = null;
  }
  // 11/19 01:45 kinome 持ち主（act bot 0130 位置の記録 417〜492秒：真敬との一騎打ちの間、後から寄った衆徒が二〜五人本人を狙い、
  //   本人は命八〜九割でも退き続けて一騎打ちが八十秒）。一騎打ちの輪は名乗った時の十m 内の者だけで、後から来た者は打ちかかっていた。
  //   名乗り合う二人には手を出さないのが習い（kaito 11/1「すぐそばの兵だけが退いて一対一の間を空ける」）→ 真敬の一騎打ちの間は、
  //   本人の八m 内へ後から来た衆徒も輪に退く（輪は二十人まで・組頭は外す・味方と打ち合う者は army_think の決まりどおり輪を抜けて迎える）
  const D = rt.army.duel;
  if (D && lord?.alive && D.foe === lord && pu.alive && rt.t >= (F.shinkeiRingAt || 0)) {
    F.shinkeiRingAt = rt.t + 0.5;
    D.ring ||= [];
    rt.army.forNear(pu.pos.x, pu.pos.z, 8, (o) => {
      if (D.ring.length >= 20 || !o.alive || o === lord || o.team === pu.team || o.duelW || o.fleeing || o.isStruct || o.isTaisho || o.isOfficer || o.civ || o.name) return;
      if (o.climb || o.perch || o.mounted || Math.abs(o.pos.y - lord.pos.y) > 3 || o.type === 'dummy') return;
      if (rt.army.nearestEnemy(o, 3.5, (q) => !q.isPlayer && !q.fleeing && !q.noTarget && !q.isStruct)) return;   // 味方と打ち合う者はそのまま
      D.ring.push({ unit: o, noTarget: o.noTarget });
      o.duelW = true; o.noTarget = true; o.target = null; o.atk = null; o.swing = null;
    });
  }
  // 11/29 02:20 kinome 持ち主（足軽の版 act bot --mobile 0217-kinome-2：主郭の段 329秒から本人が主郭の西の端 (-29,111) で衆徒と打ち合い、
  //   受け流し百九十回・主郭の段の討ち取り3のまま七百秒締まらず、1026秒で倒れた）→ 主郭の段が二百四十秒を超え、本人が主郭の四十五m 内にいれば、
  //   締め（崩れない決まり）を解き、組ごと崩れて府中へ退く（気の萎えだけでは、頭が生きていて兵が二割を割らないと組は崩れない）
  if (rt.phase === 'hon') {
    F.honStartT ??= rt.t;
    if (rt.t - F.honStartT > 240 && pu.alive && Math.hypot(pu.pos.x - c.x, pu.pos.z - c.z) < 45) {
      if (rt.army.duel?.foe === lord && rt.army.duelEnd) rt.army.duelEnd(false, '');
      g.noRout = false; g._noRout0 = false; g.routed = true; g.order = 'flee';
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.aiT = 0; }
      rt.say('一揆の衆徒', '本陣はもう持たぬ！　捨てて逃げよ！', 3);
    }
  }
}
function setRoute(b, pts, minI = 0) {
  if (!active(b)) return;
  const F = b.rt.flags, court = F.C?.kuruwa.kannon;
  const exit = pts.findIndex(([x, z]) => x === EXIT_KANNON[0] && z === EXIT_KANNON[1]);
  if (b.rt.def.key === 'kinome' && F.kannonFell && court?.test(b.pos.x, b.pos.z) && exit >= 0 && exit < pts.length - 1) {
    // 郭の中央から近い本道の点は、入ってきた南の木戸になる。
    // 入口へ引き返して後列を柵へ寄せず、郭内から北の口を通って次の本道へつなぐ。
    // 中央から北口への斜めの道は長屋（中央の東十五・北十八）を横切る。
    // 先に東の本道へ出してから北へ曲がり、後列の持ち場も長屋を避ける。
    pts = [[GATE_KANNON.x, GATE_KANNON.z], [court.centroid.x, court.centroid.z],
      [GATE_KANNON.x, court.centroid.z], EXIT_KANNON, ...pts.slice(exit + 1)];
  }
  b.setForm('column');
  // 11/19 kinome 持ち主（act bot 0219 位置の記録）：主郭の段で先手が十秒斬り合わず道の行軍へ戻ると、主郭の塀に阻まれて
  //   近い点が選べず百m 下の曲がり角 (0,39) を選び、先手が本道を引き返した（412〜646秒・主郭の段 329秒）。戻す時は今の点より手前を選ばない
  minI = Math.min(Math.max(0, minI), pts.length - 1);
  b._route = pts; b._i = minI;
  let best = Infinity;
  for (let i = minI; i < pts.length; i++) {
    const d = Math.hypot(b.pos.x - pts[i][0], b.pos.z - pts[i][1]);
    if (d >= best) continue;
    if (b.real && !runnerClear(b.rt.army, b.real.units[0], b.pos, { x: pts[i][0], z: pts[i][1] })) continue;
    if (d < best) { best = d; b._i = i; }
  }
  // 12/25 10:30 UTC クラウド kinome 持ち主（act bot POSLOG 1018-3・1026-2・1026-4：観音丸の内の段が百八十〜三百十秒）：
  //   門外の小勢の段の後、先手が観音丸の木戸の東の段 (17,-593) で本道へ戻されると、近い点はみな runnerClear に掛かり、
  //   九十m 下の道の初め (3,-680) を選んで引き返した＝木戸が破れた時に郭へ入る味方がいず、本人だけで百〜二百秒待った。
  //   選んだ点が、一番近い点より三十m 以上遠く手前（下）なら、一番近い点から続ける（?k1225krt=0 で前）
  if (!K1225KRT_OFF && b.rt.def.key === 'kinome') {
    let iN = minI, dN = Infinity;
    for (let i = minI; i < pts.length; i++) { const d = Math.hypot(b.pos.x - pts[i][0], b.pos.z - pts[i][1]); if (d < dN) { dN = d; iN = i; } }
    if (b._i < iN && best > dN + 30) b._i = iN;
  }
  advance(b);
  if (b.real && b._route) {
    // 点ごとの move は折れの手前で隊を旋回させ、後列を法面へ置いてしまう。
    // 道全体を渡し、後列の持ち場も通ってきた九十九折りに沿わせる。
    const g = b.real, last = pts[pts.length - 1];
    g.roadColumn = true; g.order = 'path'; g.path = pts; g.pathIdx = b._i - 1;
    // 持ち場だけ道に沿わせても、遅れた兵は柵や切岸へ直進して止まる。歩みも同じ道順をたどる。
    if (b.rt.def.key === 'kinome') g.followColumnRoad = true;
    // 11/18 クラウド kinome-owner-1118g（砦攻め act bot・位置の記録）：三十六人の縦隊が九十九折りを登る間、列の後ろが持ち場から五m 離れるだけで
    //   先頭が歩みを半分に落とし（十m で止まって待ち）、観音丸から木の芽峠城の木戸まで五百三十秒かかって1080秒の時切れになった。
    //   木ノ芽峠の本道の縦隊は、列の伸びを十二m 多めに許す（遅れた者は自分の足で駆けて追いつく）
    if (b.rt.def.key === 'kinome') g.tailTol = 12;
    // 12/26 08:40 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL POSLOG 0829×3：主郭の段に入ると先手の真ん中が (0,-11)→(0,-55) と
    //   四十m 南へ引き返してから登り直し、本人は先手の百四十〜百七十m 先で衆徒と一人＝副郭の段で attack の間に要（anchor）が副郭の口の手前に残り、
    //   道の行軍へ戻すと持ち場が古い要の周りに並んで、前に出ていた兵が後ろへ歩いた）
    //   → 木ノ芽峠で道へ戻す時、行き先の点に一番近い兵が要より十m 以上近ければ、要をその兵の所へ移す（兵は動かさない・後ろの兵は前へ歩いて揃う・?k1226kan=0 で前）
    if (!K1226KAN_OFF && b.rt.def.key === 'kinome' && g.anchor) {
      const tp = pts[Math.max(0, b._i - 1)] || last;
      let fu = null, fd = Math.hypot(g.anchor.x - tp[0], g.anchor.z - tp[1]) - 10;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.downed || u.woundOut) continue;
        const d = Math.hypot(u.pos.x - tp[0], u.pos.z - tp[1]);
        if (d < fd) { fd = d; fu = u; }
      }
      if (fu) { g.anchor.x = fu.pos.x; g.anchor.z = fu.pos.z; }
    }
    g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor.x = last[0]; gg.anchor.z = last[1]; };
  }
}
function advance(b) {
  if (!b._route || b._i >= b._route.length) { b.order({ id: b.assault ? 'assault' : 'attack', form: b.kind === 'bow' ? 'line' : 'yari' }); b._route = null; return; }
  const [x, z] = b._route[b._i++];
  b.order({ id: 'move', to: { x, z } });
  if (b.real) { b.real.stay = false; b.real.speed = 2.4; }
}
// 寄せ手 b の先に立つ木戸を討つ的にする（木戸が壊れれば null を返し、ふつうの attack に戻る）
const K1226KHA_OFF = typeof location !== 'undefined' && /[?&]k1226kha=0(&|$)/.test(location.search);
function gateOf(gate) { return () => (gate.struct.alive ? gate.struct : null); }
function tickRoutes(list) {
  for (const b of list) {
    if (!b._route || !active(b)) continue;
    const g = b.real;
    // 11/18 クラウド kinome-owner-1118e・1118f（砦攻め act bot）：先手が本道の途中で共通の「近くの敵へ攻めかかる」に移り、
    //   斬る相手のいないまま毎秒〇・六m で斜面を這い上がっていた（540〜885秒・(27,-583)→(50,-415)。隊の道は外れていた＝g.path が別）。
    //   道を残したまま十秒だれも斬り合っていなければ、道の行軍へ戻す
    //   道の途中の曲がり角で hold のまま止まった隊（(143,-331) で五百秒・道の点を残したまま）も同じく戻す
    if (b.rt.def.key === 'kinome' && (g?.order === 'attack' || g?.order === 'hold' && !g.onArrive)) {
      if (g.units.some((u) => u.alive && !u.fleeing && u.target && !u.target.isStruct)) b._idleAtk = b.rt.t;
      else if (b.rt.t - (b._idleAtk ??= b.rt.t) > 10) { b._idleAtk = b.rt.t; setRoute(b, b._route, Math.max(b._i || 0, (g.path === b._route ? g.pathIdx : 0) || 0) - 1); continue; }
    }
    if (g?.roadColumn && g.path === b._route) {
      // 閉じた木戸の上で隊列を揃えようとすると、到着の下知が返らず門攻めへ移れない。
      // 最後の道まで進み、実際の打ち手が門前へ着いた隊から寄せる。兵の位置は動かさない。
      const gate = b.rt.def.key === 'kinome' && b.assault?.();
      // 先頭の到着で道の番号が末尾の次へ進んでも、後から着いた打ち手を門攻めへ移す。
      // 全員の整列を待つと、閉じた木戸に阻まれた列が行軍のまま止まる。
      // 前列が倒れると、生き残った打ち手の持ち場は木戸から八メートルより後ろになる。
      // 門前の列まで来ていれば門攻めへ移し、残った兵が自分の足で打ちに寄れるようにする。
      const last = b._route[b._route.length - 1];
      if (g.order === 'path' && g.pathIdx >= b._route.length - 1 && gate?.alive &&
          Math.hypot(g.anchor.x - last[0], g.anchor.z - last[1]) < 12 &&
          g.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.downed && !u.noTarget &&
            u.type !== 'bow' && u.type !== 'gun' && u.type !== 'porter' && u.type !== 'dummy' &&
            Math.hypot(u.pos.x - (gate.seg[0] + gate.seg[2]) / 2, u.pos.z - (gate.seg[1] + gate.seg[3]) / 2) < 24)) {
        g.onArrive = null; b._i = b._route.length; advance(b);
        continue;
      }
      // 12/26 22:45 UTC クラウド kinome の一時間の持ち主（act bot 描かず --mobile THREE_LOCAL --speed=4 POSLOG_X 2228-kinome：観音丸の段 47〜285秒、
      //   先手は下知が move のまま、隊は hold・道の点 #4 で木戸の九m 前 (4,-593) に立ち、木戸の棒は百のまま一度も打たれず、守兵の矢玉で 50→38 と削られて
      //   『味方の備が崩れた』〔失〕＝18:00・20:20 の【未】①の観音丸の木戸の止まり。道の終わりの手前の点で hold に着くと、上の『門前で門攻めへ』（path の時だけ）も
      //   下の『道を終えた hold』（点が末尾を越えた時だけ）も掛からない）→ 木戸が立ち、隊が hold で打ち手が木戸の二十四m 内に六秒居れば道を終えて門攻めへ移す（?k1226kha=0 で前）
      if (!K1226KHA_OFF && gate?.alive && g.order === 'hold' && b.cmd?.id === 'move' &&
          g.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.downed && u.type !== 'bow' && u.type !== 'gun' && u.type !== 'porter' && u.type !== 'dummy' &&
            Math.hypot(u.pos.x - (gate.seg[0] + gate.seg[2]) / 2, u.pos.z - (gate.seg[1] + gate.seg[3]) / 2) < 24)) {
        if (b.rt.t - (b._holdGateT ??= b.rt.t) > 6) { b._holdGateT = null; g.onArrive = null; b._i = b._route.length; advance(b); continue; }
      } else b._holdGateT = null;
      if (g.order === 'path') {
        // 11/18 クラウド kinome-owner-1118i（砦攻め act bot・主郭の段で本人が倒れる四回／十三回）：副郭の後の登りで先手・後備えが本人より
        //   八十〜百六十m 遅れ、本人ひとりが主郭の口で衆徒に囲まれた。道の行軍（path）には「本人が先なら駆けて追う」が無かった（move には有る）。
        //   木戸内を取った後、本人が隊から三十五m より先にいる間は駆け足（3.6）で登る
        // 11/18 20:30 kinome 持ち主（act bot 2017 位置の記録）：観音丸を取った後も、先手が本人の四十〜五十m 後ろを歩き（2.4）、
        //   次の木戸まで百二十m の九十九折りに百秒かかり（本人は先手を待って一緒に遅れ）、木戸の段が百七十秒・戦が九分になった。観音丸を取った後から駆ける
        if (b.rt.def.key === 'kinome' && g.team === 0 && b.rt.flags.kannonFell) {
          const pu = b.rt.player.u, c = g.center(g._centerProbe);
          // 観音丸から次の木戸までの九十九折りは、本人が先手のそばで待つので（act bot 2017：本人は先へ出ては戻る）、木戸が立つ間は近さを問わず駆ける
          // 11/19 05:30 kinome 持ち主（act bot 位置の記録 0519：副郭の後、本人が主郭の口 (0,100〜133) に先に着き、先手が本人の十〜三十m 後ろを
          //   2.4 で歩いた（三十五m 内なので駆けない）。先手が主郭の口まで四十秒かかり、その間 本人は息を切らして避けるだけ・討ち取り0）
          //   → 副郭を取った後（主郭の段）は、本人が先手より主郭へ十m 以上近い間も駆ける
          const hc = b.rt.flags.fukuFell && b.rt.flags.C?.kuruwa?.kinome_hon?.centroid;
          const ahead = hc && pu.alive && Math.hypot(pu.pos.x - hc.x, pu.pos.z - hc.z) + 10 < Math.hypot(c.x - hc.x, c.z - hc.z);
          const run = pu.alive && (Math.hypot(pu.pos.x - c.x, pu.pos.z - c.z) > 35 || ahead || !b.rt.flags.souFell && b.rt.flags.gateKinome?.struct?.alive);
          g.speed = run ? 3.6 : 2.4;
        }
        // 11/18 クラウド kinome-owner-1118e（砦攻め act bot）：観音丸を取った後、先手が郭の中 (-33,-491) で同じ道の点を目指したまま
        //   五百秒動かず（三十六人が二m ずつ寄るだけ）、木戸へ一人も寄せなかった。同じ点のまま三十秒で五m も進まなければ、次の点を目指す
        if (b.rt.def.key === 'kinome' && g.pathIdx < b._route.length - 1) {
          const t = b.rt.t;
          if (b._stallI !== g.pathIdx || !b._stallP || Math.hypot(b.pos.x - b._stallP.x, b.pos.z - b._stallP.z) > 5) {
            b._stallI = g.pathIdx; b._stallP = { x: b.pos.x, z: b.pos.z }; b._stallT = t;
          } else if (t - b._stallT > 30) { g.pathIdx++; b._stallT = t; }
        } else if (b.rt.def.key === 'kinome') {
          // 11/22 13:15 kinome 持ち主（act bot 1314-kinome・携帯の見なし：主郭の段 444秒から、先手の足軽が道の終わり (1,148) の十m 手前 (0,138) で
          //   行軍のまま隊速0で二十秒、十二m 先に主郭の守り（hold）が立つのに斬りかからなかった＝bot「行き先があるのに20秒動かない兵」十二回）
          //   → 道の終わりの点で十五秒五m も進まなければ、道を終えて攻めかかる（attack／assault）
          const t = b.rt.t;
          if (b._stallI !== -1 || !b._stallP || Math.hypot(b.pos.x - b._stallP.x, b.pos.z - b._stallP.z) > 5) {
            b._stallI = -1; b._stallP = { x: b.pos.x, z: b.pos.z }; b._stallT = t;
          } else if (t - b._stallT > 15) { b._stallP = null; g.onArrive = null; b._i = b._route.length; advance(b); continue; }
        }
        const i = Math.min(g.pathIdx, b._route.length - 1);
        if (b._i !== i + 1) {
          b._i = i + 1;
          const [x, z] = b._route[i];
          b.cmd.to.x = x; b.cmd.to.z = z;
          if (b.light) b.light.moveTo(x, z);
        }
        continue;
      }
      if (g.order === 'hold' && g.pathIdx >= b._route.length) {
        b._i = b._route.length; advance(b);
      }
      continue;
    }
    const [x, z] = b._route[b._i - 1];
    if (Math.hypot(b.pos.x - x, b.pos.z - z) < 10 || (b.real && b.real.order === 'hold' && Math.hypot(b.real.anchor.x - x, b.real.anchor.z - z) < 2)) advance(b);
  }
}
// 一向宗の姿（B014・B027）：門徒は鉢巻と茶の衣、寺の衆徒・薙刀の僧兵は白い裹頭と袈裟（humans.js の sohei）
function mkB(...a) { return drainSteps(mkBK(...a)); }
function* mkBK(rt, o) {
  // 越前の峠口に、杉津口を攻めた光秀の隊名・旗を持ち込まない。
  // 人数・兵科・位置を保ち、定義が指定した共通の織田の旗で準備する。
  if (o.team === 0 && rt.def.passAttackFlag) o = {
    ...o, flag: rt.def.passAttackFlag,
    name: (o.name || '').replace(/^明智配下・/, '織田の'),
  };
  // 定義が備えごとの人数を決める時（越前 11/4：近くの備えは全員を本物にし、遠景の兵の並びを残さない）
  const own = rt.def.passButai?.(o);
  if (own) o = { ...o, ...own };
  const monk = /衆徒|薙刀|僧/.test(o.name || '') && o.kind !== 'bow' && o.kind !== 'gun';
  const look = monk ? { sohei: 1, hat: 'hachimaki', lace: 0xcfc7b4, cloth: 0xd8d2c2 } : { hat: 'hachimaki', lace: 0x5a5040, cloth: 0x4a4236, ikkiEmono: 1 };   // K1538 竹槍・薙刀（ikki_emono.js）
  // 一人ずつの控えを準備時にだけ並べる。細道は四列、郭の守りは八列。
  // 共通の混成遠景が足す騎馬や、八メートルの奥行きへの数百人の詰め込みを避ける。
  const people = [], columns = o.team === 0 ? 4 : 8;
  yield 1; const sn = Math.sin(o.facing || 0), cs = Math.cos(o.facing || 0);
  for (let i = 0; i < o.nominal; i++) {
    yield 1; const row = Math.floor(i / columns), side = (i % columns - (columns - 1) / 2) * 1.2;
    const back = -row * (rt.def.key === 'echizen' ? 1.8 : 1.4);
    const k = o.kind === 'bow' ? 'bow' : o.mix && i % 20 < 3 ? 'gun'
      : o.mix && i % 20 < 6 ? 'bow' : i % 20 === 19 ? 'banner'
        : i >= o.nominal - columns ? 'samurai' : 'spear';
    people.push({ x: o.at.x + side * cs + back * sn, z: o.at.z - side * sn + back * cs,
      facing: o.facing || 0, k, flag: k === 'banner' ? 0 : 1 });
  }
  const W = rt.world, add = W.addDistantArmy;
  W.addDistantArmy = function (q) { return add.call(this, { ...q, people, team: o.team, host: false }); };
  yield 1; try {
    return makeButai(rt, { real: Math.min(14, o.nominal), maxReal: 36, nearReal: 36, farReal: 6, noSwitch: true,
      ...(o.faction === 'ikko' ? { look } : {}), ...o });
  } finally { W.addDistantArmy = add; }
}
function bOk(b) { return !!(b && b.aliveNominal() > 0); }
function active(b) { return bOk(b) && !b.real?.routed && b.real?.order !== 'flee'; }

// 12/26 逆寄せの間の先手の継ぎ足し（上の update の F.ending の手前から呼ぶ）
function kinomeWaveRefill(rt) {
  const F = rt.flags, sen = F.attackers?.[0];
  if (!sen || !bOk(sen)) { F.kvrWhy = 'nosen'; return; }
  const want = Math.min(4, 50 - sen.realCount(), sen.aliveNominal() - sen.realCount());
  if (want <= 0) { F.kvrWhy = 'full'; return; }
  if (sen.real && (sen.real.routed || sen.real.order === 'flee') && sen.real.count) { F.kvrWhy = 'rout'; return; }   // 逃げている者が残る間は待つ（growReal と同じ）
  const P0 = rt.player?.u?.pos;
  const noLight = !sen.light || sen.light.army?.empty;
  let made = 0;
  if (P0 && noLight && Math.hypot(sen.pos.x - P0.x, sen.pos.z - P0.z) < 62) {
    // 本人の近くの先手へは、画面の外の本道の点（本人から六十六〜百四十m）から出して登らせる（見える所で湧かせない）
    const hidR = sen._hiddenFromCam?.(150);
    if (!hidR) { F.kvrWhy = 'nocam'; return; }
    let bp = null, bd = 1e9;
    for (const q of ROAD) {
      const dp = Math.hypot(q[0] - P0.x, q[1] - P0.z);
      if (dp < 66 || dp > 140 || !hidR(q[0], q[1]) || !sen._canSpawn(q[0], q[1])) continue;
      const ds = Math.hypot(q[0] - sen.pos.x, q[1] - sen.pos.z);
      if (ds < bd) { bd = ds; bp = q; }
    }
    if (!bp) { F.kvrWhy = 'nopt'; return; }
    const ox = sen.pos.x, oz = sen.pos.z, oa = sen.real?.anchor;
    sen.pos.x = bp[0]; sen.pos.z = bp[1];
    try { made = sen.growReal(want) || 0; } finally {
      sen.pos.x = ox; sen.pos.z = oz;
      if (sen.real && sen.real.anchor && sen.real.anchor !== oa && sen.real.anchor.x === bp[0] && sen.real.anchor.z === bp[1]) sen.real.anchor = { x: ox, z: oz };
    }
  } else made = sen.growReal(want) || 0;
  F.kvrWhy = made ? 'ok' : 'grow0';
  if (made) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:継${made}`);
}

// 道の区切り（南→北。木戸ごとに歩かせ直す）
const IX = (z) => ROAD.findIndex((p) => p[1] === KZ(z));   // 道の点の位置（九十九折りの点が増えても、門の点を探せる）
const ROAD_TO_KANNON = ROAD.slice(0, IX(-120) + 1);
const ROAD_METERS = [0];
for (let i = 1; i < ROAD.length; i++) ROAD_METERS[i] = ROAD_METERS[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]);
// 長い本道には四十五メートルごとに小勢。曲がり角でも敵のいない道を短くする。
// 座標と道の長さは準備時だけ作り、戦の最中には使い回す。
const ROAD_GUARD_POINTS = [];
for (let m = ROAD_METERS[IX(-90)] + 20; m < ROAD_METERS[IX(-30)] - 12; m += 45) {
  let i = IX(-90) + 1;
  while (ROAD_METERS[i] < m) i++;
  const t = (m - ROAD_METERS[i - 1]) / (ROAD_METERS[i] - ROAD_METERS[i - 1]);
  ROAD_GUARD_POINTS.push({ x: ROAD[i - 1][0] + (ROAD[i][0] - ROAD[i - 1][0]) * t,
    z: ROAD[i - 1][1] + (ROAD[i][1] - ROAD[i - 1][1]) * t });
}
// 木戸から同じ二十四メートルの手前でも、真南は九十九折りの法面になる。
// 最後の登り道の上から出発し、木戸へ向ける。山の高さと守りは変えない。
const APPROACH = ROAD[IX(-120) - 1];
const APPROACH_DX = GATE_KANNON.x - APPROACH[0], APPROACH_DZ = GATE_KANNON.z - APPROACH[1];
const APPROACH_LEN = Math.hypot(APPROACH_DX, APPROACH_DZ);
const openingAt = (back) => ({ x: GATE_KANNON.x - APPROACH_DX / APPROACH_LEN * back, z: GATE_KANNON.z - APPROACH_DZ / APPROACH_LEN * back });
const START = { x: GATE_KANNON.x - APPROACH_DX / APPROACH_LEN * 24,
  z: GATE_KANNON.z - APPROACH_DZ / APPROACH_LEN * 24, heading: Math.atan2(APPROACH_DX, APPROACH_DZ) };
// 門外の二人で構えを覚えてから寄せる。城内の守りと木戸は残す。
ROAD_GUARD_POINTS.unshift(openingAt(10));
// 12/19 18:20 UTC クラウド kinome 持ち主（act bot 1728・1738 信長で出陣：本人が先手の七十m 後ろ (92,-611) に命百・速0 のまま立ち、
//   三十秒の時切れか先手が門外の二人を討つだけで『門の外の小勢を、味方と打ち破る』が済み観音丸の段へ進んだ＝何もしなくても段が進む・kaito 12/06）
//   → 本人が門外の小勢の四十m 内へ出るまで（信長でも足軽でも・始まりの立ち所は (92,-611) で門外から九十五m）観音丸の段へ進めない（bot も brief の間はそこへ歩く・?k1219kbr=0 で前）
const K1219KBR_OFF = typeof location !== 'undefined' && /[?&]k1219kbr=0(&|$)/.test(location.search);
const BRIEF_FRONT = openingAt(10);
// 12/25 04:20 UTC クラウド kinome 持ち主（act bot 0406×2：門外の小勢は二人だけで、本人の五m 前の先手が先に討ち、
//   本人の討0 のまま十六秒で『門の外の小勢を、味方と打ち破る』が済んでいた＝本人がやらないと進まない・kaito 12/06）
//   → 木ノ芽峠では門外へ打って出る小勢を六人（実兵は八人まで）にし（持ち場は木戸の外のまま）、本人が一人討つまで観音丸の段へ進めない
//   （本人が先手の脇まで出て四十五秒を過ぎた時だけ、落ちない為に進める・?k1225kbk=0 で前）
const K1225KFR_OFF = typeof location !== 'undefined' && /[?&]k1225kfr=0(&|$)/.test(location.search);
const K1225KSP_OFF = typeof location !== 'undefined' && /[?&]k1225ksp=0(&|$)/.test(location.search);
const K1225KRT_OFF = typeof location !== 'undefined' && /[?&]k1225krt=0(&|$)/.test(location.search);
const K1226KHK_OFF = typeof location !== 'undefined' && /[?&]k1226khk=0(&|$)/.test(location.search);
const K1226KAN_OFF = typeof location !== 'undefined' && /[?&]k1226kan=0(&|$)/.test(location.search);
const K1225KBK_OFF = typeof location !== 'undefined' && /[?&]k1225kbk=0(&|$)/.test(location.search);
const K1225KGO_OFF = typeof location !== 'undefined' && /[?&]k1225kgo=0(&|$)/.test(location.search);
// 12/26 01:40 UTC クラウド kinome 持ち主（act bot --mobile 描かず 0126-kinome-2：始めの段『門の外の小勢を、味方と打ち破る』が本人の討0 のまま四十五秒の打ち切りで進んだ。
//   POSLOG 0131×3：本人が小勢の四十m（briefNear）へ着くのは十九秒、小勢に届くのは二十七秒前後で、打ち切りまで十五秒ほどしか打ち合えない。遅れて着けば討つ前に切れる）
//   → 落ちない為の打ち切りは、戦の始まりから四十五秒に加えて、本人が小勢の四十m へ着いてから二十五秒たった後だけ（?k1226kbn=0 で前）
const K1226KBN_OFF = typeof location !== 'undefined' && /[?&]k1226kbn=0(&|$)/.test(location.search);
const ROAD_TO_JUNCTION = ROAD.slice(0, IX(-60) + 1);
const ROAD_TO_KINOME = ROAD.slice(0, IX(-30) + 1);
const ROAD_TO_FUKU = ROAD.slice(0, IX(8) + 1);
const ROAD_TO_HON = ROAD;
// 確保した郭から次へ進む案内では、手前の木戸へ戻る道を候補にしない。
const KANNON_FORWARD_I = IX(-90), KINOME_FORWARD_I = IX(8);
const KANNON_FORWARD_PATHS = [ROAD.slice(KANNON_FORWARD_I)];
const KINOME_FORWARD_PATHS = [[EXIT_KINOME, ...ROAD.slice(KINOME_FORWARD_I)]];
// 東西の別働は、観音丸城が落ちてから（木戸が開いてから）放つ＝必ず junction まで本道を通ってから分かれる
// （観音丸城の塀に斜めから突っかけて動けなくなる事がないように。見つけた問題：行き先があるのに動かない兵）
const EAST_GATE_I = BRANCH_EAST.findIndex(([x, z]) => x === GATE_SAIKOJI.x && z === GATE_SAIKOJI.z);
const WEST_GATE_I = BRANCH_WEST.findIndex(([x, z]) => x === GATE_HACHIBUSE.x && z === GATE_HACHIBUSE.z);
const BRANCH_EAST_GO = [...ROAD_TO_JUNCTION, ...BRANCH_EAST.slice(1, EAST_GATE_I + 1)];
const BRANCH_WEST_GO = [...ROAD_TO_JUNCTION, ...BRANCH_WEST.slice(1, WEST_GATE_I + 1)];
const EAST_TO_HON = BRANCH_EAST.slice(BRANCH_EAST.findIndex(([x, z]) => x === EXIT_SAIKOJI[0] && z === EXIT_SAIKOJI[1]));
const WEST_TO_HON = BRANCH_WEST.slice(BRANCH_WEST.findIndex(([x, z]) => x === EXIT_HACHIBUSE[0] && z === EXIT_HACHIBUSE[1]));

const inCourt = (x, z) => KINOME_PLAN.kuruwa.some(k => inPoly(k.poly, x, z));
// 広い地図へ無作為に散らすだけでは道の際に木が来ない。道の両肩へ少量ずつ寄せる。
const ROAD_GROVES = [];
for (const line of KINOME_ROADS) for (let i = 1; i < line.length; i++) {
  const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  for (let m = 24; m < len; m += 60) for (const side of [-1, 1]) {
    const x = ax + dx * m / len - dz / len * 20 * side;
    const z = az + dz * m / len + dx / len * 20 * side;
    if (nearestRoadDist(x, z) > 14 && !inCourt(x, z)) ROAD_GROVES.push({ x, z, r: 3, n: 3 });
  }
}

// 色の格子は約十五メートル。細い道はその上へ幅七メートルの土を一枚だけ重ねる。
// 地面の三角形と同じ高さを使い、粗い斜面へ道が埋まらないようにする。
function surfaceY(W, x, z) {
  const n = Math.round(W.half * 2 / W.step), row = n + 1;
  const fx = (x + W.half) / W.step, fz = (z + W.half) / W.step;
  const ix = Math.max(0, Math.min(n - 1, Math.floor(fx))), iz = Math.max(0, Math.min(n - 1, Math.floor(fz)));
  const tx = fx - ix, tz = fz - iz, k = iz * row + ix, g = W.grid;
  return tx + tz <= 1 ? g[k] + (g[k + 1] - g[k]) * tx + (g[k + row] - g[k]) * tz
    : g[k + row + 1] + (g[k + row] - g[k + row + 1]) * (1 - tx) + (g[k + 1] - g[k + row + 1]) * (1 - tz);
}
function dressPass(rt) {
  const W = rt.world, pos = [], uv = [], colors = [], indices = [], shoulders = [];
  for (const line of KINOME_ROADS) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz), nx = -dz / len, nz = dx / len, steps = Math.ceil(len / 2);
    const first = pos.length / 3;
    for (let j = 0; j <= steps; j++) {
      const x = ax + dx * j / steps, z = az + dz * j / steps;
      for (let c = 0; c < 5; c++) {
        const off = (c - 2) * 1.75, px = x + nx * off, pz = z + nz * off;
        pos.push(px, surfaceY(W, px, pz) + .07, pz); uv.push(px * .23, pz * .23);
        const edge = c === 0 || c === 4;
        colors.push(edge ? .5 : .9, edge ? .57 : .72, edge ? .32 : .48);
      }
      if (j && !inCourt(x, z)) for (let c = 0; c < 4; c++) {
        const a = first + (j - 1) * 5 + c, b = a + 5;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    for (let m = 6; m < len; m += 12) for (const side of [-1, 1]) {
      const x = ax + dx * m / len + nx * side * 6, z = az + dz * m / len + nz * side * 6;
      if (nearestRoadDist(x, z) > 4 && !inCourt(x, z)) shoulders.push({ x, z, nx, nz, side });
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const road = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: dirtTex(), vertexColors: true,
    roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  road.receiveShadow = true; rt.scene.add(road);

  // 岩と草は形と材質を使い回し、一度だけ並べる。道・城の当たりは増やさない。
  // 道端は短く反った葉と丸い割れ面を共用し、三角の板と八面の石を置かない。
  const blade = rockTuftShape(true);
  const grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: 0x687448, roughness: 1, side: THREE.DoubleSide }), shoulders.length * 4);
  const rocks = new THREE.InstancedMesh(rockShape(1, true, 2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, bumpMap: stoneTex(), bumpScale: .05, roughness: 1 }), Math.ceil(shoulders.length / 3));
  const dummy = new THREE.Object3D(); let gi = 0, ri = 0;
  for (let i = 0; i < shoulders.length; i++) {
    const p = shoulders[i];
    for (let j = 0; j < 4; j++) {
      const x = p.x + p.nx * p.side * (j % 2) * 1.4 + Math.sin(i * 3 + j) * 1.2;
      const z = p.z + p.nz * p.side * (j % 2) * 1.4 + Math.cos(i * 3 + j) * 1.2;
      dummy.position.set(x, surfaceY(W, x, z), z); dummy.rotation.set(0, i + j, 0);
      dummy.scale.setScalar(.65 + (i % 4) * .13); dummy.updateMatrix(); grass.setMatrixAt(gi++, dummy.matrix);
    }
    if (i % 3 === 0) {
      dummy.position.set(p.x, surfaceY(W, p.x, p.z) - .12, p.z); dummy.rotation.set(.2, i, .1);
      dummy.scale.set(1.1 + i % 5 * .12, .65, .85); dummy.updateMatrix(); rocks.setMatrixAt(ri++, dummy.matrix);
    }
  }
  grass.count = gi; rocks.count = ri; rocks.receiveShadow = true;
  W.viewCull([rocks], 0); rt.scene.add(rocks);   // 10/24：草は作らない

  // 高い峠からも見える遠景。地図の外に二重の山並みを置き、遠い層ほど霞の色へ寄せる。
  for (let layer = 0; !W.def.noPassRidges && layer < 2; layer++) {
    const ridge = [], faces = [], radius = 1650 + layer * 320, count = 96;
    for (let i = 0; i <= count; i++) {
      const a = i / count * Math.PI * 2;
      const top = 320 + layer * 60 + 70 * Math.sin(a * 5 + layer) + 35 * Math.cos(a * 11);
      ridge.push(Math.sin(a) * radius, -80, Math.cos(a) * radius,
        Math.sin(a) * radius, top, Math.cos(a) * radius);
      if (i < count) { const k = i * 2; faces.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ridge, 3)); g.setIndex(faces);
    const mat = new THREE.MeshBasicMaterial({ color: layer ? 0x87969a : 0x697f7d, side: THREE.DoubleSide,
      fog: !!W.def.passRidgeFog, transparent: !!W.def.passRidgeFog, depthWrite: !W.def.passRidgeFog });
    // 高所だけ霞を薄くすると、遠山の面が雨空を斜めに切る。指定した峠だけ距離で霞ませる。
    if (W.def.passRidgeFog) mat.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>',
        // 霞み切った面を不透明な霧色で残すと、空を斜めに切る板になる。
        // 越前の遠山だけ空へ透かす。歩く地面と他の戦の山並みは変えない。
        THREE.ShaderChunk.fog_fragment.replace('1.9 * fogHf', '1.2') +
        '\n#ifdef USE_FOG\n gl_FragColor.a *= 1.0 - fogFactor;\n#endif');
    };
    rt.scene.add(new THREE.Mesh(g, mat));
  }
}

// 越前一向一揆は織田家編でこの城塞群を使う。信長公記巻八と城・野戦の参照表。
// 諸口の進軍は公記。峠口の仕寄り・郭別の人数・細かな攻め順は補い。
// 南無の旗は門徒の目印。各将の家紋は断定しない。
const JIN = [
  rosterPlan('峠口と杉津口の寄せ', 0, { x: KX(0), z: GATE_KANNON.z - 52 }, 0, [
    ['hq', '峠口の後詰', '織田の将（名は不明）', null, KX(6), KZ(-214), 'oda', 'oda', 0, { bind: 'jinHq' }],
    ['akechi', '峠口の仕寄り', '織田の将（名は不明）', 320, KX(0), GATE_KANNON.z - 36, 'akechi', 'akechi', 0, { bind: 'ake' }],
    ['hashiba', '東尾根の別手', '織田の将（名は不明）', 150, 0, GATE_KANNON.z - 156, 'oda', 'oda', 0, { bind: 'east' }],
    ['west', '西尾根の仕寄り', '明智光秀の配下（名は不明）', 150, 0, GATE_KANNON.z - 236, 'akechi', 'akechi', 0, { bind: 'west' }],
    ['reserve', '後備え・陣所', '明智光秀の配下（名は不明）', 120, KX(0), GATE_KANNON.z - 316, 'akechi', 'akechi', 0, { bind: 'reserve' }],
  ], '信長公記巻八、越前一向一揆の要件。全軍三万余とは別に、この峠口の仮の人数'),
  rosterPlan('四城の守り', 1, { x: KX(0), z: KZ(31) }, Math.PI, [
    ['kannon', '観音丸城', '西光寺の衆徒（将の名は不明）', 24, KX(0), KZ(-105), 'namu', 'namu', 0, { bind: 'd.kannon' }],
    ['sou', '木の芽峠城の木戸内', '西光寺の衆徒（将の名は不明）', 28, KX(0), KZ(-18), 'namu', 'namu', 0, { bind: 'd.kinomeSou' }],
    ['fuku', '木の芽峠城の副郭', '西光寺の衆徒（将の名は不明）', 15, KX(0), KZ(7), 'namu', 'namu', 0, { bind: 'd.kinomeFuku' }],
    ['saikoji', '本陣', '石田の西光寺真敬と衆徒', 36, KX(0), KZ(31), 'namu', 'namu', 0, { bind: 'd.kinomeHon' }],
    ['saikojiMae', '西光寺丸城の前郭', '本覚寺・西光寺の衆徒（将の名は不明）', 28, KX(26), KZ(19), 'namu', 'namu', 0, { bind: 'd.saikojiMae' }],
    ['saikojiHon', '西光寺丸城の本郭', '本覚寺・西光寺の衆徒（将の名は不明）', 32, KX(32), KZ(45), 'namu', 'namu', 0, { bind: 'd.saikojiHon' }],
    ['hachibuseMae', '鉢伏城の柵口', '専修寺の衆徒（将の名は不明）', 18, KX(-35), KZ(-7), 'namu', 'namu', 0, { bind: 'd.hachibuseMae' }],
    ['hachibuseHon', '鉢伏城の詰の郭', '阿波賀三郎', 27, KX(-41), KZ(18), 'namu', 'namu', 0, { bind: 'd.hachibuseHon' }],
    ['ambush', '東尾根の伏せ勢', '一揆の将（名は不明）', 20, KX(20), KZ(-18), 'namu', 'namu', 0, { bind: 'd.ambush' }],
  ], '城の参照表と既存の四城の曲輪。郭別の人数・守将は不明、人数は遊び用'),
];
const kinome = {
  roadGuideStart: (rt) => rt.flags.souFell ? KINOME_FORWARD_I
    : rt.flags.kannonFell ? KANNON_FORWARD_I : 0,
  boundRoadGuide: true,
  jinkei: JIN,
  mapNotes: (rt) => rt.flags.mapNotes,
  noDistantBattle: true, // 固有の備え表だけを使い、別の本陣や押し合いを自動で重ねない。
  noHorse: true,
  noSpearSpin: true, // 山道の隊列では長槍を頭上で一周させない。
  noRevive: true, // 倒れた後に傷と敵の攻撃を消して立たせない。
  lordSpawn: { x: KX(6), z: KZ(-214), heading: 0 },
  lordAt: { x: KX(6), z: KZ(-214), r: 14, why: 'もしも信長が峠口の後詰にいた場合の立ち所' },
  botOrders: true, // 道・木戸・供・退き口は、この戦の下知に従う。
  noWake: true, // 本物への切り替えは部隊管理だけに任せ、遠景から別の隊を重ねて出さない。
  noTaishoRaid: true, // 塀の内外へ無経路で出す野戦の別手は使わず、城の守兵の出撃に任せる。
  spawn: START,
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    seed: 15901,
    groundHalf: 1100,
    moveLim: 1070,   // 広げた麓の陣と後詰も移動できる範囲に入れる。
    playerHorse: true, // 11/10 関所の5：組頭以上は自分の馬に乗れる。軍勢と名のある将は峠道を徒歩のまま（def.noHorse）。
    time: 'storm',
    mist: false,
    muddy: 0.25,
    paths: KINOME_ROADS,
    pathWidth: 8, // 広い地形の格子でも、土の道を一筋残す。木戸の幅は変えない。
    slopeForest: 0.75,
    terrainTags: true,
    // 山麓の谷川。流路と里の配置は推定、峠に海や水堀は置かない。
    streams: [{ pts: [[-180, -1040], [-156, -950], [-180, -880]], w: 2.2, depth: .6 }],
    moveWay: runnerWay,
    runnerWay,
    height,
    tint(x, z, h, c) {
      if (nearestRoadDist(x, z) < 8) { c.setRGB(.36, .30, .21); return; }
      if (x > FOREST_X) c.setRGB(c.r * 0.78, c.g * 0.88, c.b * 0.78);
      else if (nearestRoadDist(x, z) > 16) c.setRGB(c.r * 0.85, c.g * 0.9, c.b * 0.82);
    },
    clear: (x, z) => nearestRoadDist(x, z) < 14 || KINOME_PLAN.kuruwa.some(k => inPoly(k.poly, x, z))
      || (x > -210 && x < -80 && z > -1030 && z < -880),
    trees: 1600,
    tufts: 2400,
    treeDensity: (x, z) => { if (nearestRoadDist(x, z) < 14) return 0.08; if (x > FOREST_X) return 1.5; if (x < CLIFF_X + 10) return 0.5; return 0.9; },
    groves: [...ROAD_GROVES, { x: openingAt(35).x + 24, z: openingAt(35).z, r: 6, n: 10 },
      { x: openingAt(35).x - 24, z: openingAt(35).z - 22, r: 6, n: 10 },
      { x: KX(28), z: KZ(-18), r: 16, n: 20 }, { x: KX(34), z: KZ(40), r: 14, n: 18 }, { x: KX(-40), z: KZ(-4), r: 12, n: 14 }],
    fleeOut: (x, z, team) => team === 1 && z > KZ(70),
  },

  prelude: false, // この戦の使番と下知で開戦を伝え、共通の待ちを重ねない。
  *setup(rt) {   // K112：段の間で一コマ返す（越前が yield* で回す）
    const W = rt.world;
    const F = rt.flags;
    if (rt.def.key === 'echizen') { echizenPassView(rt); echizenDressUnits(rt); }
    dressPass(rt);
    F.step = 0; F.ek = 0; F.ak = 0;
    // 開戦の目線を、登る道へ向ける。総大将の陣所の目線はそのまま。
    if (!rt.G.lord) rt.player.pitch = .06;
    // 火縄の湿りは、近くで敵の筒を見た者の声にする。味方の不発を敵の知らせにしない。
    rt.army.hooks.onGunMisfire = (u) => {
      const p = rt.player.u;
      if (F.misfireSaid || F.ending || rt.over || !p.alive || !u.alive || u.team === p.team ||
          Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) > 30 ||
          rt.army.wallBetween(u.pos, -1, p.pos) || !sightRef(rt, u, u.pos)) return;
      F.misfireSaid = true;
      rt.say('足軽', '敵の筒が鳴らぬ。火縄が湿ったか', 3);
    };
    yield 1; flReset();
    // 12/05 06:30 UTC クラウド kinome 持ち主（歯ごたえ★：act bot --mobile 0613 の三本とも本人へ通った刃0・受け流し20〜38回・討ち取り36〜48）：
    //   一揆の衆徒は同じ手を続けて食わない（田野の武田の侍と同じ型）。本人の命が九割より多い間だけ、受け流された当人の次の刃は
    //   三十秒のあいだ受け流せず構えで受ける（浅い傷と気力の減り）。組ぐるみにすると構えが崩れて三本に二本倒れた（0619）ので当人だけ。
    //   敵の数・強さ・一太刀の重さは変えない。木ノ芽峠だけ（越前は替えない）
    if (rt.def.key === 'kinome') { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow';
      const sk = s && !s.isStruct && !m && s.type !== 'gun' && s.type !== 'bow', p0 = rt.stats?.parries || 0, g0 = this.guardT;
      const np = sk && this.guard && (s._kmParT || 0) > rt.t && this.u?.maxHp && this.u.hp > this.u.maxHp * 0.9;
      if (np) this.guardT = Math.max(g0 || 0, 9);
      const d = td.call(this, a, s);
      if (np) { if (this.guardT === 9) this.guardT = g0; s._kmParT = 0; }   // 構えで受けさせるのは一度きり（0649 の一本が木戸内で構えを削られ倒れた）
      if (sk && (rt.stats?.parries || 0) > p0) s._kmParT = rt.t + 30;
      return d; }; }

    // 峠の砦の平場は白っぽい城の砂利でなく、雨に濡れた土と草（灰色の一枚に見えていた。10/28）
    yield 1; const C = F.C = yield* buildCastlePlanSteps(rt, KINOME_PLAN, { baseHeight: baseTerrain, edgeW: 3, life: false, floorLook: false, kitChunk: 12 });
    const kannonC = C.kuruwa.kannon.centroid, souC = C.kuruwa.kinome_sou.centroid, fukuC = C.kuruwa.kinome_fuku.centroid,
      honC = C.kuruwa.kinome_hon.centroid, saiMaeC = C.kuruwa.saikoji_mae.centroid, saiHonC = C.kuruwa.saikoji_hon.centroid,
      hatiMaeC = C.kuruwa.hachibuse_mae.centroid, hatiHonC = C.kuruwa.hachibuse_hon.centroid;
    // 木戸を破ったら郭の中まで進む。広げた郭の守兵は、木戸からの索敵範囲に入らない。
    F.intoKannon = [[GATE_KANNON.x, GATE_KANNON.z], [kannonC.x, kannonC.z]];
    F.intoSou = [[GATE_KINOME.x, GATE_KINOME.z], [souC.x, souC.z]];
    F.intoEast = [[GATE_SAIKOJI.x, GATE_SAIKOJI.z], [saiMaeC.x, saiMaeC.z]];
    F.intoWest = [[GATE_HACHIBUSE.x, GATE_HACHIBUSE.z], [hatiMaeC.x, hatiMaeC.z]];

    if (rt.def.key === 'kinome') {
      const exitPoint = { x: 0, z: 0, botRadius: 0.6 };
      // 郭内から北口への直進は長屋を横切る。寄せ手と同じ中央・東側の道をたどる。
      const kannonExitPaths = [[[GATE_KANNON.x, GATE_KANNON.z], [kannonC.x, kannonC.z],
        [EXIT_KANNON[0], kannonC.z], [EXIT_KANNON[0], EXIT_KANNON[1] - 3],
        [EXIT_KANNON[0], EXIT_KANNON[1] + 3]]];
      const roadWay = (army, u, want) => {
        if (!u.isPlayer || !F.step || !F.roadPoint ||
            Math.hypot(want.x - F.roadPoint.x, want.z - F.roadPoint.z) >= 0.1) return runnerWay(army, u, want);
        const held = F.souFell ? 'kinome_sou' : F.kannonFell ? 'kannon' : null;
        // 平場から遠い道へ直進すると柵へ当たる。まず奥の口へ寄り、口の外へ歩いて抜ける。
        if (held && C.kuruwa[held].test(u.pos.x, u.pos.z)) {
          const mouth = F.souFell ? EXIT_KINOME : EXIT_KANNON;
          exitPoint.x = mouth[0];
          exitPoint.z = mouth[1] + (Math.abs(u.pos.x - mouth[0]) < 2 && u.pos.z > mouth[1] - 4.2 ? 3 : -3);
          return held === 'kannon' ? runnerWay(army, u, exitPoint, kannonExitPaths) : exitPoint;
        }
        return runnerWay(army, u, want, F.souFell ? KINOME_FORWARD_PATHS
          : F.kannonFell ? KANNON_FORWARD_PATHS : RUNNER_PATHS);
      };
      W.def.moveWay = roadWay;
      W.def.guideWay = (u, want) => roadWay(rt.army, u, want);
      W.def.guideMarkerWay = true;
    }

    // ---- 崖（鉢伏城のさらに西。通れない） ----
    // 11/19 k365-cloud-50（越前 874×402 200秒）：通れない崖の当たりに柵の形（42区画）まで描かれ、山肌に百二十 m の塀の帯が這って見えた。当たりだけ残し、形は描かない
    yield 1; for (const s of wallLine(rt, [[CLIFF_X, KZ(-70)], [CLIFF_X, KZ(50)]], { team: 1, hp: 1e9, name: '崖', segLen: 14, mesh: () => new THREE.Group() })) { s.noTarget = true; s.wall = true; }

    // ---- 木戸（四城の入口。塀は castle_plan が門の幅だけ開けて四方を閉じる。ここに実の破れる戸を据える） ----
    F.gateKannon = kido(rt, GATE_KANNON.x, GATE_KANNON.z, 3, 0, { team: 1, hp: 100, name: GATE_KANNON.name, gate: 0 });
    F.gateKinome = kido(rt, GATE_KINOME.x, GATE_KINOME.z, 3, 0, { team: 1, hp: 120, name: GATE_KINOME.name, gate: 1 });
    KINOME_MOUTHS = [{ gate: F.gateKannon, test: C.kuruwa.kannon.test, c: kannonC }, { gate: F.gateKinome, test: C.kuruwa.kinome_sou.test, c: souC }];
    // 12/12 F44（?f44cf=1）：置き場の KINOME_MOUTHS の木戸（gate.open の閉包が rt をつかむ）が戦を止めた後も残り、戦が丸ごと残った。戦の片付けで空にする
    yield 1; if (F44CF && rt.cleanupTasks) { const mine = KINOME_MOUTHS; rt.cleanupTasks.add(() => { if (KINOME_MOUTHS === mine) KINOME_MOUTHS = []; }); }
    F.gateSaikoji = kido(rt, GATE_SAIKOJI.x, GATE_SAIKOJI.z, 3, 0, { team: 1, hp: 260, name: GATE_SAIKOJI.name, gate: 2 });
    F.gateHachibuse = kido(rt, GATE_HACHIBUSE.x, GATE_HACHIBUSE.z, 3, Math.PI / 2, { team: 1, hp: 240, name: GATE_HACHIBUSE.name, gate: 3 });
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 奥への口（扉の無い冠木門。castles/kinome.js の EXIT_*）
    yield 1; for (const [x, z] of [EXIT_KANNON, EXIT_KINOME, EXIT_SAIKOJI, EXIT_HACHIBUSE]) rt.scene.add(kabukimon(W, x, z, 4.6, 0, { doors: false }));
    for (const [x, z, r] of [[GATE_KANNON.x - 8, GATE_KANNON.z - 2, 0.2], [GATE_KINOME.x + 8, GATE_KINOME.z - 2, -0.2], [GATE_HACHIBUSE.x, GATE_HACHIBUSE.z - 4, 0]]) rt.scene.add(sakamogi(W, x, z, r, 5));
    // 倒木と逆茂木：峠道の両脇に切り倒した木と尖った枝（道の外側。速さを落とす荷の遅さを見せる）
    for (const [x, z, r] of [[-10, -78, 0.3], [11, -64, -0.4], [-11, -46, 1.2], [-30, -22, 0.2], [-38, -12, -0.5]]) {
      yield 1; const px = KX(x), pz = KZ(z);
      // 越前の急な道肩では丸太の端が宙へ出る。回転後の足元全体が平らな場所だけに置く。
      if (rt.def.key === 'echizen' || rt.def.key === 'echizen_old') {
        yield 1; const sn = Math.sin(r), cs = Math.cos(r);
        let low = Infinity, high = -Infinity;
        for (let dx = -2; dx <= 2; dx += .5) for (let dz = -.75; dz <= .75; dz += .5) {
          const y = W.heightAt(px + dx * cs + dz * sn, pz - dx * sn + dz * cs);
          low = Math.min(low, y); high = Math.max(high, y);
        }
        if (!Number.isFinite(high - low) || high - low > .2) continue;
      }
      rt.scene.add(lumber(W, px, pz, r));
    }
    yield 1; for (const [x, z, r] of [[-9, -84, 0], [10, -70, 0], [-26, -26, 1.2]]) rt.scene.add(sakamogi(W, KX(x), KZ(z), r, 4));

    // ---- 物見櫓（木ノ芽峠城・鉢伏城。鉢伏は詰の城で広く見張る） ----
    // 北へ15m寄せると地形の格子が小郭の切岸を拾い、梯子前が床より高くなる。
    // 中央の平場へ戻し、南北の柵と梯子の足もとを離す。
    yield 1; F.towerKinome = monomi(rt, fukuC.x - 15, fukuC.z, { name: '木の芽峠城の物見櫓' });
    yield 1; F.towerHachibuse = monomi(rt, hatiHonC.x + 20, hatiHonC.z + 20, { name: '鉢伏城の物見櫓（詰の城）' });

    F.towerKannon = monomi(rt, kannonC.x - 20, kannonC.z + 26, { name: '観音丸城の物見' });
    yield 1; F.towerSaikoji = monomi(rt, saiHonC.x + 22, saiHonC.z + 18, { name: '西光寺丸城の物見' });

    // 番所・衆徒の詰所・長屋・兵糧蔵。板葺きと配置は当時の越前の陣城として推定。
    // 主道から離して置き、戸口・床・階段・壁の当たりは共通の室内でそろえる。
    const hall = (c, dx, dz, w, d, name, kind = 'nagaya', profile = null) => {
      const x = c.x + dx, z = c.z + dz;
      if (kind === 'kura') {
        // 蔵は板壁の外観だけ。既存の蔵の形と四角い当たりを使い、座敷を入れない。
        const mesh = kura(W, x, z);
        rt.scene.add(mesh);
        const struct = rt.army.addStruct({ x, z, r: 3, solidR: 0, hp: 160, maxHp: 160, team: 1, name, flammable: true });
        struct.mesh = mesh;
        return { mesh, struct };
      }
      return goten(rt, x, z, { w, d, name, kind, profile, tile: false, naka: true, door: -1, doorX: 0, team: 1, hp: 160, oku: .25 });
    };
    yield 1; hall(kannonC, -15, -22, 7, 5, '観音丸城の番所');
    hall(kannonC, 15, 18, 10, 5, '観音丸城の長屋');
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 西の小郭の内へ収める。中央側の旧位置は入口へ地面が上がり、戸口の横木に体が当たる。
    hall(souC, -35, -26.5, 7, 5, '木の芽峠城の番所');
    hall(fukuC, 15, 0, 12, 5, '木の芽峠城の長屋');
    hall(honC, -15, -24, 10, 7, '木の芽峠城の詰所', 'goten');
    hall(honC, 15, 26, 6, 5, '木の芽峠城の兵糧蔵', 'kura');
    hall(saiHonC, -16, 4, 10, 7, '西光寺丸城の衆徒の堂', 'temple');
    hall(saiMaeC, 22, -12, 12, 5, '西光寺丸城の僧坊');
    yield 1; hall(hatiHonC, -18, 20, 10, 6, '鉢伏城の詰所', 'goten', 'kinome');
    hall(hatiMaeC, -16, -10, 8, 5, '鉢伏城の兵糧蔵', 'kura');
    for (const c of [souC, saiHonC, hatiHonC]) rt.scene.add(tawara(W, c.x + 12, c.z + 12, 0, 3));

    // 門脇だけの低い留め石に購入した城の部品を使う。総石垣の城にはしない。
    const rim = makeKitBatch();
    for (const [g, rot] of [[GATE_KANNON, 0], [GATE_KINOME, 0], [GATE_SAIKOJI, 0], [GATE_HACHIBUSE, Math.PI / 2]]) {
      yield 1; const sn = Math.sin(rot), cs = Math.cos(rot);
      for (const side of [-1, 1]) {
        const x = g.x + side * 4 * cs, z = g.z - side * 4 * sn;
        // 越前は門脇の多面体の石を置かない。肩越しの視点の右下を大きな角石が塞いだ（10/29 18:10 採点）。
        if (rt.def.key === 'echizen') continue;
        else ishigaki(W, [[x - sn * 2, z - cs * 2], [x + sn * 2, z + cs * 2]],
          { topY: W.heightAt(x, z) + .3, minH: .6, maxH: 1.1, out: side, batch: rim });
      }
      // 越前の観音丸は、敷石の推定を足さず既存の土の坂を使う。
      if (rt.def.earthenGateApproach && g === GATE_KANNON) continue;
      // 現存の敷石路を戦国期の全道へ写さず、虎口の短い段だけを推定で補う。
      if (rt.def.key === 'echizen' && g === GATE_KANNON) echizenGateSteps(rt, g);
      else rt.scene.add(ishidan(W, g.x - sn * 4, g.z - cs * 4, g.x + sn * 3, g.z + cs * 3, 2.8));
    }
    yield 1; yield* finalizeKitBatchK(rt, rim);
    if (rt.def.key === 'echizen') echizenGateView(rt);
    // 地名を確定しない山麓の里。田と茅葺きの家はまとめて描く。
    yield 1; rt.scene.add((yield* villageK(W, -130, -970, { n: 4, fields: 6, r: 26, smoke: 0, seed: 15935,
      // 越前の後方の家も、遠景で無地の壁へ戻さず既存の土壁の肌を使う。
      groundedHomes: rt.def.key === 'echizen', cameraWalls: rt.def.key === 'echizen' })));

    // ======================================================================
    // 城と東尾根の守り（仮の228人。本道の小勢は別）：観音丸24・木ノ芽峠城（木戸内28・副郭15・主郭36）・
    // 西光寺丸城（前郭28・本郭32）・鉢伏城（柵口18・本陣27）・東の尾根の伏兵20
    // ======================================================================
    yield 1; const D = F.d = {};
    yield 1; D.kannon = mkB(rt, { name: '観音丸城の守兵', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 24, armor: IKKO.armor, flag: IKKO.flag, at: { x: GATE_KANNON.x, z: GATE_KANNON.z + 16 }, facing: Math.PI });
    yield 1; D.kinomeSou = mkB(rt, { name: '木の芽峠城・木戸内の一揆勢', team: 1, faction: 'ikko', kind: 'ashigaru', mix: MIX, nominal: 28, armor: IKKO.armor, flag: IKKO.flag, at: { x: GATE_KINOME.x, z: GATE_KINOME.z + 16 }, facing: Math.PI });
    yield 1; D.kinomeFuku = mkB(rt, { name: '木の芽峠城・副郭の弓衆', team: 1, faction: 'ikko', kind: 'bow', nominal: 15, armor: IKKO.armor, flag: IKKO.flag, at: fukuC, facing: Math.PI });
    // 11/18 15:35 kinome 持ち主：主郭の守りに将がおらず、act bot は本人の名のある将0のまま終わっていた。信長公記「木目峠、石田の西光寺」・
    //   福井県史（寺の由緒書に木ノ芽峠で戦死）により、石田の西光寺真敬を主郭の奥に置く（越前の一戦の殿の将と同じ人）
    yield 1; D.kinomeHon = mkB(rt, { name: '西光寺の衆徒（主郭の守り）', team: 1, faction: 'ikko', kind: 'ashigaru', mix: MIX, general: '西光寺真敬', nominal: 36, armor: IKKO.armor, flag: IKKO.flag, at: honC, facing: Math.PI });
    yield 1; D.saikojiMae = mkB(rt, { name: '本覚寺・西光寺の衆徒（前郭）', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 28, armor: IKKO.armor, flag: IKKO.flag, at: { x: GATE_SAIKOJI.x, z: GATE_SAIKOJI.z + 16 }, facing: Math.PI });
    D.saikojiHon = mkB(rt, { name: '本覚寺・西光寺の衆徒（本郭）', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 32, armor: IKKO.armor, flag: IKKO.flag, at: saiHonC, facing: Math.PI });
    yield 1; D.hachibuseMae = mkB(rt, { name: '鉢伏城・柵口の守兵', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 18, armor: IKKO.armor, flag: IKKO.flag, at: { x: GATE_HACHIBUSE.x - 16, z: GATE_HACHIBUSE.z }, facing: Math.PI / 2 });
    yield 1; D.hachibuseHon = mkB(rt, { name: '専修寺・阿波賀三郎の手（詰の郭）', team: 1, faction: 'ikko', kind: 'ashigaru', mix: MIX, general: '阿波賀三郎', nominal: 27, armor: IKKO.armor, flag: IKKO.flag, at: hatiHonC, facing: Math.PI / 2 });
    yield 1; D.ambush = mkB(rt, { name: '一揆の伏兵（東の尾根・森）', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 20, armor: IKKO.armor, flag: IKKO.flag, at: { x: KX(20), z: KZ(-18) }, facing: -Math.PI / 2 });
    const shinkei = D.kinomeHon.taishoU;
    yield 1; if (shinkei) {
      // 郭の口（南）に立たせると先手の一斉の寄せで本人より先に倒れる。主郭の奥（北）で采配を振る
      shinkei.pos.x = honC.x; shinkei.pos.z = honC.z + 7;
      shinkei.keep = true;
      shinkei.maxHp = Math.min(shinkei.maxHp || 200, 200); shinkei.hp = Math.min(shinkei.hp, shinkei.maxHp);
    }
    // 12/19 03時 UTC クラウド kinome 持ち主（act bot --mobile 0312 の三本のうち二本：366・406秒『専修寺・阿波賀三郎の手（詰の郭）』十一人が move のまま (-100,29) に二十七組重なる★★）：
    //   共通の前線を張る（all_out.js frontSpread）が 87秒に鉢伏城の詰の守兵を二百m 先の本道の前線へ送り、考えを省いた兵が郭の柵に塞がれて重なっていた。
    //   西光寺丸・鉢伏城の守兵は自分の城に籠もる（味方の西の手・東の手が攻め寄せて城で斬り合う。布陣図どおり）＝全力の下知から外す（?k1219kh=0 で前・越前の一戦は持ち主が別なので木ノ芽峠の砦攻めだけ）
    yield 1; if (rt.def.key === 'kinome' && !(typeof location !== 'undefined' && /[?&]k1219kh=0/.test(location.search))) for (const b of [D.saikojiMae, D.saikojiHon, D.hachibuseMae, D.hachibuseHon]) { const g = b && (b.real || b.g); if (g) g.histStay = true; }
    const chief = D.hachibuseHon.taishoU;
    if (chief) {
      chief.pos.x = hatiHonC.x - 4; chief.pos.z = hatiHonC.z + 4;
      chief.keep = true;
    }
    F.roadGuards = ROAD_GUARD_POINTS.map((at, i) => {
      const b = mkB(rt, { name: '本道の一揆の小勢', team: 1, faction: 'ikko', kind: 'ashigaru',
        nominal: i === 0 ? (!K1225KBK_OFF && rt.def.key === 'kinome' ? 6 : 2) : 4, real: 0, armor: IKKO.armor, flag: IKKO.flag,
        // 木戸から十m の持ち場は木戸の脇の段（本人より四〜六m 高い）で、本人が届かず先手だけが討っていた → 木ノ芽峠では二十二m 外の本道の上へ下ろす
        at: i === 0 && !K1225KBK_OFF && rt.def.key === 'kinome' ? openingAt(22) : at, facing: Math.PI });
      D[`road${i}`] = b;
      b._roadPost = true; b._openingPost = i === 0;
      return b;
    });
    yield 1; F.defenders = Object.values(D);
    F.defendTotal = F.defenders.reduce((s, b) => s + b.nominal, 0);
    for (const b of F.defenders) {
      yield 1; b.order({ id: 'hold', form: b.kind === 'bow' ? 'line' : 'yari' });
      if (b.real) { b.real.noAI = true; b.real.stay = true; b.real.aggro = 10; b.real.seekRange = 45; }
    }

    // ======================================================================
    // 攻め手（明智光秀の手。織田。正面の主力・東西の別働・後備え）
    // ======================================================================
    yield 1; F.ake = yield* mkBK(rt, { name: '織田の先手（峠口）', team: 0, faction: 'oda', kind: 'ashigaru', mix: MIX, nominal: 320, armor: ODA.armor, flag: 'akechi', at: openingAt(rt.def.key === 'echizen' ? 16 : 19), facing: START.heading });   // 11/19 07:20 kinome 持ち主：開戦で本人の前四十m の味方が三人だけ（先手は本人の六m 後ろ・カメラの後ろ）→先手を本人の五m 前へ（前の四十m に十三人）
    yield 1; F.east = mkB(rt, { name: '織田の先手（東の別手）', team: 0, faction: 'oda', kind: 'ashigaru', mix: MIX, nominal: 150, armor: ODA.armor, flag: ODA.flag, at: openingAt(42), facing: START.heading });
    F.west = mkB(rt, { name: '明智配下・西の別働', team: 0, faction: 'oda', kind: 'ashigaru', mix: MIX, nominal: 150, armor: ODA.armor, flag: 'akechi', at: { x: 0, z: GATE_KANNON.z - 236 }, facing: 0 });
    F.reserve = mkB(rt, { name: '明智配下・後備え', team: 0, faction: 'oda', kind: 'ashigaru', nominal: 120, armor: ODA.armor, flag: 'akechi', at: { x: KX(0), z: GATE_KANNON.z - 316 }, facing: 0 });
    F.attackers = [F.ake, F.east, F.west, F.reserve];
    F.mapNotes = [
      { pos: C.kuruwa.kannon.centroid, id: 'kannon', name: '観音丸城', text: '' },
      { pos: C.kuruwa.kinome_hon.centroid, id: 'kinome_hon', name: '木の芽峠城', text: '' },
      { pos: C.kuruwa.saikoji_hon.centroid, id: 'saikoji_hon', name: '西光寺丸城', text: '' },
      { pos: C.kuruwa.hachibuse_hon.centroid, id: 'hachibuse_hon', name: '鉢伏城', text: '' },
      { pos: F.reserve.pos, butai: F.reserve, name: '後備え', text: '後備え：下知を待つ' },
      { pos: F.east.pos, butai: F.east, name: '東の別手', text: '東の別手：木戸が開くまで下知を待つ' },
      { pos: F.west.pos, butai: F.west, name: '西の別手', text: '西の別手：木戸が開くまで下知を待つ' },
    ];
    yield 1; F.attackTotal = F.attackers.reduce((s, b) => s + b.nominal, 0);
    for (const b of F.attackers) b.order({ id: 'hold' });
    // 城へ登る三つの備えは縦列。木戸を通る台本の道は変えない。
    for (const b of F.attackers) b.setForm('column');
    F.waiting = [F.east, F.west, F.reserve];
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 越前：木戸の前へ打って出た一揆勢の一団。先手と木戸の前で押し合う（10/29 採点：兵が一人だけ・敵が見えない）。
    // 守りの人数と勝ちの数には入れず、木戸と郭の守りの台本は変えない。
    if (rt.def.key === 'echizen') {
      F.gateSally = mkB(rt, { name: '木戸前に打って出た一揆勢', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 12, real: 12, maxReal: 12,
        armor: IKKO.armor, flag: IKKO.flag, at: openingAt(6), facing: START.heading + Math.PI });
      yield 1; F.gateSally.order({ id: 'hold', form: 'yari' });
      if (F.gateSally.real) { F.gateSally.real.aggro = 14; F.gateSally.real.seekRange = 22; }
    }
    // 待つ別手は軽い隊列で見せ、近くの兵の半分を立ち尽くさせない。
    for (const b of F.waiting) if (!rt.def.passButai?.(b)) b.shrinkReal(Math.max(0, b.realCount() - 2));
    // 12/26 07時 UTC クラウド 越前の一時間の持ち主（台帳 05:40 の［未］段1 の本人の討0）：打って出た一揆勢は待つ別手の本物を減らす前に作られ、枠が空かず本物0 のまま
    //   四十七秒まで立たなかった（描かずの図：作る時の空き0）＝段1 の印は木戸を指し、本人は守兵の前に立つだけ。別手を減らした後のここで、支度の内（画面の出る前）に本物を揃える
    //   （数・強さ・持ち場は同じ・?k1226egs=0 で前）
    if (rt.def.key === 'echizen' && F.gateSally && !F.gateSally.realCount() && !(typeof location !== 'undefined' && /[?&]k1226egs=0\b/.test(location.search))) {
      // 枠（携帯 150）は先手六十四・観音丸の守兵四十と、二百m より遠い奥の城の守り（四人ずつ・二十余人）で埋まっていた。最初の一コマの前（誰も見ていない時）に
      //   本人から百五十m より遠い敵の備の本物だけを外して枠を空ける（奥の城の守りは本人が九十m 内へ寄れば今まで通り本物に戻る）
      const P0 = rt.player?.u?.pos || START;
      for (const b of rt.butai || []) if (b.team === 1 && b !== F.gateSally && b.realCount() && Math.hypot(b.pos.x - P0.x, b.pos.z - P0.z) > 150) b.shrinkReal(b.realCount());
      F.gateSally.growReal(F.gateSally.aliveNominal());
    }

    // 海側の戦いは解説で伝える。別の海岸の兵を峠の西へ置かない。
    DA_SUGITSU(rt);

    // ---- 越前だけの制圧。通常は実兵と控えで判定し、詰まった段は後詰が進める ----
    F.SZ = makeKinomeZones(rt, {
      zones: [
        { id: 'kannon', name: '観音丸城', test: C.kuruwa.kannon.test, pos: kannonC, need: 3, hold: 7, gate: GATE_KANNON.name, next: 'kinome_sou' },
        { id: 'kinome_sou', before: 'kannon', name: '木の芽峠城・木戸内', test: C.kuruwa.kinome_sou.test, pos: souC, need: 3, hold: 6, gate: GATE_KINOME.name, next: 'kinome_fuku' },
        { id: 'kinome_fuku', before: 'kinome_sou', name: '木の芽峠城・副郭', test: C.kuruwa.kinome_fuku.test, pos: fukuC, need: 3, hold: 6, next: 'kinome_hon', max: 60 },
        { id: 'kinome_hon', before: 'kinome_fuku', name: '木の芽峠城・主郭', test: C.kuruwa.kinome_hon.test, pos: honC, need: 5, hold: 10, honmaru: true, max: 60 },
        { id: 'saikoji_mae', enabled: () => F.eastGo, gate: GATE_SAIKOJI.name, name: '西光寺丸城・前郭', test: C.kuruwa.saikoji_mae.test, pos: saiMaeC, need: 4, hold: 10, next: 'saikoji_hon' },
        { id: 'saikoji_hon', before: 'saikoji_mae', name: '西光寺丸城・本郭', test: C.kuruwa.saikoji_hon.test, pos: saiHonC, need: 4, hold: 12 },
        { id: 'hachibuse_mae', enabled: () => F.westGo, gate: GATE_HACHIBUSE.name, name: '鉢伏城・柵口', test: C.kuruwa.hachibuse_mae.test, pos: hatiMaeC, need: 3, hold: 10, next: 'hachibuse_hon' },
        { id: 'hachibuse_hon', before: 'hachibuse_mae', name: '鉢伏城・本陣（詰の城）', test: C.kuruwa.hachibuse_hon.test, pos: hatiHonC, need: 4, hold: 12 },
      ],
      defenders: F.defenders,
      attackers: F.attackers,
      retreat: (b) => {
        const post = F.MD?.posts.find((p) => p.butai === b);
        const next = post?.next && F.MD.byId[post.next];
        if (b.real) b.real.stay = false;
        if (next) {
          const points = post.id === 'kannon'
            ? [EXIT_KANNON, ...ROAD_TO_KINOME, [next.at.x, next.at.z]]
            : post.id === 'saikoji_mae' ? [[b.pos.x, b.pos.z], ...EAST_TO_HON]
              : post.id === 'hachibuse_mae' ? [[b.pos.x, b.pos.z], ...WEST_TO_HON]
                : [[b.pos.x, b.pos.z], [next.at.x, next.at.z]];
          setRoute(b, points);
        } else {
          b.noSwitch = true; b._route = null;
          if (b.real) { b.real.morale = 0; b.real.fleeDir = { x: 0, z: 1 }; }
          if (b.light) b.light.rout({ hideAfter: 40 });
        }
        return next ? 'regroup' : 'flee';
      },
      onFall: (id) => this.onZoneFall(rt, id),
      onHonmaru: () => this.win(rt),
    });

    // 一揆の頭（siege_ai.js）：崩れた郭は次の郭へ退く。鎖は fallbackTo（castles/kinome.js）と同じ並び
    yield 1; F.MD = makeMountainDefense(rt, {
      zones: F.SZ,
      posts: [
        { id: 'kannon', butai: D.kannon, at: D.kannon.pos, next: 'kinome_sou' },
        { id: 'kinome_sou', butai: D.kinomeSou, at: D.kinomeSou.pos, next: 'kinome_fuku' },
        { id: 'kinome_fuku', butai: D.kinomeFuku, at: fukuC, next: 'kinome_hon' },
        { id: 'kinome_hon', butai: D.kinomeHon, at: honC },
        { id: 'saikoji_mae', butai: D.saikojiMae, at: D.saikojiMae.pos, next: 'saikoji_hon' },
        { id: 'saikoji_hon', butai: D.saikojiHon, at: saiHonC },
        { id: 'hachibuse_mae', butai: D.hachibuseMae, at: D.hachibuseMae.pos, next: 'hachibuse_hon' },
        { id: 'hachibuse_hon', butai: D.hachibuseHon, at: hatiHonC },
      ],
    });
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 伏兵（東の尾根・森。siege_ai.js）：西光寺丸城へ寄せた手が近付くか、攻め手の力が集まったら横・後ろから出る
    yield 1; F.AMB = makeMountainAmbush(rt, {
      zones: F.SZ,
      posts: [{ id: 'higashi', butai: D.ambush, at: D.ambush.pos, cover: '森の中', revealRange: 18, routeZoneId: 'saikoji_mae', concentrateShare: 2, side: 'flank' }],
    });

    // ---- 竹束の寄せ（taketaba.js）：それぞれの手は竹束を押し立て、ゆっくり木戸の前まで寄せて撃ち合う ----
    patchGunCover(rt);
    F.TA = makeTabaAdvance(rt, {
      items: [
        { g: F.ake, yose: () => (F.kannonFell ? { x: GATE_KINOME.x, z: GATE_KINOME.z - 3 } : { x: GATE_KANNON.x, z: GATE_KANNON.z - 3 }), until: () => (F.kannonFell ? F.gateKinome.struct.hp <= 0 : F.gateKannon.struct.hp <= 0) },
        { g: F.east, yose: () => ({ x: GATE_SAIKOJI.x - 6, z: GATE_SAIKOJI.z - 8 }), until: () => !F.eastGo || F.gateSaikoji.struct.hp <= 0 },
        { g: F.west, yose: () => ({ x: GATE_HACHIBUSE.x + 8, z: GATE_HACHIBUSE.z }), until: () => !F.westGo || F.gateHachibuse.struct.hp <= 0 },
      ],
      max: 7, speed: 2.4, near: 24, holdMelee: 4, avoid: [this.spawn],
    });
    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n) rt.makeSquad(openingAt(32), START.heading, [{ kind: 'spear', n }]);
    // 麓から横に広がらず二列で登る。傷や敵の強さを変えず、組を道の上に収める。
    for (const g of rt.squadGroups) {
      yield 1; g.formation = 'column'; g.colW = 2;
      for (const u of g.units) {
        const at = g.slotPos(u.slot, g.initial);
        u.pos.x = at.x; u.pos.z = at.z; u.pos.y = W.heightAt(at.x, at.z);
      }
    }

    rt.world.setTime('storm');
    rt.world.setRainTarget(0.8);
    rt.setPhase('brief');
    rt.banner('風雨の木の芽峠', '目の前の木戸が越前への入口。まず門外の敵を受けよ');
    rt.obj('main', '門の外の小勢を、味方と打ち破る', 'main');
    rt.say('組頭', `${nm(rt)}、海側は明智光秀・羽柴秀吉の手じゃ。我らはこの木戸を開く`, 5);
    yield 1; rt.after(10, () => {
      if (F.ending || rt.over || !rt.player.u.alive || F.step) return;
      rt.say('組頭', '敵へ槍を向けよ。「構え」を押し続け、味方のそばで受けよ', 5);
    });
    rt.objProgress('main', '前の敵を退ければ先手が進む。組を離れるな');
    rt.marker('ake', () => F.ake.pos, '先手の組頭', { group: F.ake.real });
    rt.after(30, () => this.assault(rt));
  },

  // ① 観音丸城から攻め上る（軍議の作戦で、東西の別働をいつ放つかが変わる）
  assault(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step >= 1) return;
    if (!K1219KBR_OFF && rt.def.key === 'kinome' && (!F.briefNear ||
        (!K1225KBK_OFF && !((rt.stats?.kills || 0) > 0) && (rt.t < 45 || (!K1226KBN_OFF && rt.t - (F.briefNearT ?? rt.t) < (kbgWait(rt) ? 50 : 25)))))) {
      if (!F.briefHold) { F.briefHold = true; rt.say('組頭', rt.G?.lord ? '殿、先手の後ろまでお出ましを。門外の敵を退けて木戸へ掛かりまする' : `${nm(rt)}、遅れるな。先手の組頭の脇へ出よ`, 5); }
      return;
    }
    F.step = 1; F.stepT = rt.t; F.progressAt = rt.t + 35;
    F.chiefVoiceAt = rt.t + 8;
    rt.setPhase('kannon');
    rt.unmark('ake');
    sfx(rt.def.key === 'echizen' ? 'sig_susume' : 'horagai', 0.85);
    announceAdvance(rt, '組頭');
    rt.obj('main', '本道を登り、観音丸の木戸を破れ', 'main');
    runnerProject(ROAD, rt.player.u.pos, RUNNER_FROM, rt.army, rt.player.u);
    F.roadI = Number.isFinite(RUNNER_FROM.d) ? Math.min(IX(-120), Math.floor(RUNNER_FROM.s) + 1) : 1;
    F.roadPoint = { x: ROAD[F.roadI][0], z: ROAD[F.roadI][1] };
    rt.marker('road', () => F.roadHide ? null : F.roadPoint, '本道・次の曲がり角', { h: 3 });
    F.ake.assault = gateOf(F.gateKannon);
    setRoute(F.ake, ROAD_TO_KANNON);
    F.reserve.assault = gateOf(F.gateKannon);
    setRoute(F.reserve, ROAD_TO_KANNON);
    F.strategy = F.strategy || 'kinome_first';
    rt.marker('kannon', () => F.d.kannon.pos, '観音丸城の守り', { red: true });
  },

  // 東西の別働は、観音丸城の木戸が開いてから（道が一本しかないので、必ずここを通ってから分かれる）
  // 別働の居場所は陣形図で見る。本道の任務に別の攻め口の印を重ねない。
  releaseEast(rt) { const F = rt.flags; if (F.eastGo) return; F.eastGo = true; F.east.assault = gateOf(F.gateSaikoji); setRoute(F.east, BRANCH_EAST_GO); },
  releaseWest(rt) { const F = rt.flags; if (F.westGo) return; F.westGo = true; F.west.assault = gateOf(F.gateHachibuse); setRoute(F.west, BRANCH_WEST_GO); },

  // 郭の守りが退き、味方が押さえた時
  onZoneFall(rt, id) {
    const F = rt.flags;
    if (F.ending || rt.over) return;
    F.progressAt = rt.t + 35;
    F.chiefVoiceAt = rt.t + 8;
    // 11/17 持ち主（act bot 641秒）：木戸内・主郭の段で組が皆、逃げたか倒れたまま（545秒 hon・7人のうち7人）。
    //   本道の郭を一つ落とすたび、後から登る味方から足りない分だけ組に入れる（郭ごとに一度・本人の後ろ）。組の居ない身分では何もしない
    if ((id === 'kannon' || id === 'kinome_sou' || id === 'kinome_fuku') && !(F.squadMend ||= {})[id]) {
      F.squadMend[id] = true;
      const want = RANKS[rt.G?.rank]?.squad || 0;
      const able = rt.squad.filter((u) => u.alive && !u.downed && !u.fleeing).length;
      const n = Math.min(want, 12) - able;
      if (want > 0 && n >= 2) {
        const p = rt.player.u.pos, a = rt.player.yaw || 0;
        try { rt.makeSquad({ x: p.x - Math.sin(a) * 5, z: p.z - Math.cos(a) * 5 }, a, [{ kind: 'spear', n, members: [] }]); } catch (e) { /* 呼べなければ今の組のまま */ }
      }
    }
    if (id === 'kannon' && !F.kannonFell) {
      rt.setPhase('kinome');
      F.kannonFell = true; F.roadI = Math.max(F.roadI, IX(-96));
      F.kannonFellT = rt.t;
      rt.unmark('kannon');
      rt.award((t) => t.side.push('観音丸を組と押さえ、後備えと別手の通り道を開いた'), 'おぬしの組が、次の寄せへ道を開いた');
      rt.banner('観音丸城を落とした', '通り道が開いた。後備えが続く。次は本道の木戸へ');
      // 11/19 kinome 持ち主（act bot 0216「印へ進み」＝K173 の場所の名が無い言い方）：行き先の名で言う
      rt.obj('main', '本道を登り、木ノ芽峠城の木戸を破れ', 'main');
      F.ake.assault = gateOf(F.gateKinome);
      const taba = F.TA?.items.find((it) => it.g === F.ake);
      if (taba) { taba.st = 'ready'; for (const tb of taba.tabas) { tb.van = taba; tb.fixed = true; } }
      setRoute(F.ake, ROAD_TO_KINOME);
      // 12/24 22:40 UTC クラウド kinome 持ち主（act bot 2121-2：木戸内の段 227秒、一揆勢の組が path で北へ退き、印が組の真ん中を追って (1,-9) まで動き、本人は (0,-89) で敵0 のまま十秒余り立った）
      //   → 組の真ん中が木戸内の郭の外へ出たら、印は郭の中に残る一番近い敵へ（居なければ郭の真ん中）。〇・五秒ごとに選び直す（?k1224kmk=0 で前）
      rt.marker('kinome', () => kinomeSouMark(rt), '木の芽峠城の守り', { red: true });
      if (F.strategy === 'saikoji_first') this.releaseEast(rt);
      else if (F.strategy === 'hachibuse_first') this.releaseWest(rt);
      // 軍議で選んだ先手に、後備えを足す（kinome_first は本隊＝明智の手の後詰のまま）
      if (F.strategy === 'saikoji_first') { rt.say('別手の組頭', '手前は先に東の尾根より、西光寺丸城を衝き申す', 3.5); F.reserve.assault = gateOf(F.gateSaikoji); setRoute(F.reserve, BRANCH_EAST_GO); }
      else if (F.strategy === 'hachibuse_first') { rt.say('組頭', '先に西の鉢伏城の高みの旗へ登れ', 3.5); F.reserve.assault = gateOf(F.gateHachibuse); setRoute(F.reserve, BRANCH_WEST_GO); }
      else { F.reserve.assault = gateOf(F.gateKinome); setRoute(F.reserve, ROAD_TO_KINOME); }
    } else if (id === 'kinome_sou' && !F.souFell) {
      rt.setPhase('fuku');
      F.souFell = true; F.roadI = Math.max(F.roadI, IX(-10));
      rt.unmark('kinome');
      rt.banner('木戸内を破った', '木の芽峠城の奥へ攻め入る');
      F.ake.assault = null;
      rt.obj('main', '奥の曲輪の弓衆を、味方と打ち破る', 'main');
      setRoute(F.ake, ROAD_TO_FUKU);
      if (F.strategy === 'kinome_first') { F.reserve.assault = null; setRoute(F.reserve, ROAD_TO_FUKU); }
      // 12/05 08:50 クラウド kinome 持ち主（act bot --mobile 0840 の位置の記録 244〜300秒：副郭の段の行き先のピンが弓衆の先の『本道・次の曲がり角』(0,39) のままで、
      //   本人は弓衆の西 (-10,18) を六十秒うろつき、弓衆へ詰め寄る前に味方が討ち、副郭の段の本人の討ち取り0〜2）
      //   → 木戸内と同じく、副郭に敵が残る間は本道の印を消し、赤い『木の芽峠城・副郭の弓衆』の印だけにする
      if (F.d.kinomeFuku?.pos) rt.marker('fuku', () => (F.d.kinomeFuku.real?.routed ? null : F.d.kinomeFuku.pos), '木の芽峠城・副郭の弓衆', { red: true });   // 12/05 14:00 崩れて逃げる弓衆には印を付けない（kinomeFukuBreak の後、逃げる背を追って副郭へ入らない回を防ぐ）
    } else if (id === 'kinome_fuku') {
      rt.setPhase('hon');
      rt.unmark('fuku');
      if (!F.fukuFell) rt.banner('弓衆を崩した。最後の本陣へ', '奥の本陣の旗へ進め。味方と敵を討て');
      rt.obj('main', '主郭へ入り、残る守兵を打ち破る', 'main');
      // 12/05 15:30 クラウド kinome 持ち主（act bot --mobile 1519 の三本・位置の記録：主郭の段の百秒の間、行き先のピンは『本道・次の曲がり角』(0,117)〜(0,151) のままで、
      //   衆徒三十六人の塊に印が無く、本人は主郭の口で避けて息が 1〜16 に落ち、主郭の段の討ち取り 2・4・8）
      //   → 副郭と同じく、主郭に衆徒が残る間は本道の印を消し、赤い『木の芽峠城・主郭の衆徒』の印だけにする（崩れたら消え、本道の印＝主郭の真ん中へ戻る）
      // 12/12 17:00 UTC クラウド kinome 持ち主（act bot --mobile 1650-kinome-3：主郭の衆徒が崩れた後、本人が主郭の口の外 (0,98) にいると
      //   印が消えて行き先が無くなり、主郭の内に立つまで勝ちにならないので、命百・敵0 のまま三百六十秒立って時切れ）
      //   → 衆徒が崩れても主郭がまだ落ちていない間は、印を主郭の真ん中に残す（?k1212kj=0 で前）
      if (F.d.kinomeHon?.pos) rt.marker('hon', () => (F.d.kinomeHon.real?.routed || !F.d.kinomeHon.real?.count ? (!K1212KJ_OFF && !F.ending && F.C?.kuruwa?.kinome_hon && !F.C.kuruwa.kinome_hon.test(rt.player.u.pos.x, rt.player.u.pos.z) ? F.C.kuruwa.kinome_hon.centroid : null) : F.d.kinomeHon.pos), '木の芽峠城・主郭の衆徒', { red: true });
      setRoute(F.ake, ROAD_TO_HON, K1224KF_OFF ? 0 : IX(8));
      if (F.strategy === 'kinome_first') setRoute(F.reserve, ROAD_TO_HON, K1224KF_OFF ? 0 : IX(8));
      // 本陣の敵が見える時だけ一度。次の段へ進んだ後に古い声を出さない。
      if (!F.fukuFell) rt.after(5, () => {
        const b = F.d.kinomeHon;
        if (F.ending || rt.over || !rt.player.u.alive || rt.phase !== 'hon' || !active(b) ||
            !sightRef(rt, b, b.pos)) return;
        rt.say('石田の西光寺の衆徒', 'ここを抜かせるな！　峠の道を守れ！', 3);
        F.chiefVoiceAt = rt.t + 8;
      });
      F.fukuFell = true;
    } else if (id === 'saikoji_mae' && !F.saiMaeFell) {
      F.saiMaeFell = true;
      rt.award((t) => t.side.push('西光寺丸の前郭を押さえ、東の攻め口を開いた'), '東の別手の攻め口を開いた');
      F.east.assault = null; if (F.strategy === 'saikoji_first') F.reserve.assault = null;
      setRoute(F.east, EAST_TO_HON);
      if (F.strategy === 'saikoji_first') setRoute(F.reserve, EAST_TO_HON);
      rt.banner('西光寺丸城・前郭を破った', '本郭へ攻め寄せる');
    } else if (id === 'hachibuse_mae' && !F.hatiMaeFell) {
      F.hatiMaeFell = true;
      rt.award((t) => t.side.push('鉢伏の柵口を押さえ、西の高みへ道を開いた'), '西の別手の攻め口を開いた');
      F.west.assault = null; if (F.strategy === 'hachibuse_first') F.reserve.assault = null;
      setRoute(F.west, WEST_TO_HON);
      if (F.strategy === 'hachibuse_first') setRoute(F.reserve, WEST_TO_HON);
      rt.banner('鉢伏城の柵口を破った', '詰の城の本陣へ攻め上る');
    }
  },

  win(rt) {
    const F = rt.flags;
    const hon = F.SZ.byId.kinome_hon;
    // 12/12 17:05 UTC クラウド kinome 持ち主（act bot --mobile 1647 の記録：逆寄せ（k780_jikan）が ending と本人の無敵を外した次のコマにここがもう一度走り、
    //   ending・無敵・勝ちの見出しを立て直した＝逆寄せの百七十秒、本人も bot も止まり、新手は本人へ届いても斬れず討ち取り0で時に締まった）
    //   → 逆寄せの間・済んだ後はもう一度勝ちにしない（?k1212kj=0 で前）
    if (!K1212KJ_OFF && rt._k780j && (jikanOn(rt) || rt._k780j.done)) return;
    if (F.ending || rt.over || !rt.player.u.alive || hon.owner !== ZONE_STATE.FRIEND ||
        hon.enemies > 0 || !F.C.kuruwa.kinome_hon.test(rt.player.u.pos.x, rt.player.u.pos.z)) return;
    F.ending = true;
    rt.setPhase('end'); rt.objProgress('main', '');
    for (const id of ['road', 'kannon', 'kinome', 'saikoji', 'hachibuse', 'hon']) rt.unmark(id);
    rt.objDone('main');
    rt.tracker.main = true;
    for (const id of ['saikoji_hon', 'hachibuse_hon']) if (F.SZ.byId[id].owner === ZONE_STATE.FRIEND) rt.award((t) => t.side.push(id === 'saikoji_hon' ? '西光寺丸を確保し、東の側面を固めた' : '鉢伏城を確保し、西の高みを固めた'), '別手が側面を固めた');
    rt.award((t) => { t.main = true; t.special = { label: '木の芽峠城の主郭を確保した', pts: 24 }; }, '任務達成・木の芽峠城の主郭を確保した');
    sfx('kane', 0.5);
    rt.banner('木の芽峠城、落城', '主郭を取った。府中への道の旗へ進め');
    rt.say('組頭', `${nm(rt)}、おぬしの組が峠を開いた。皆を集めよ`, 4);
    // 仮の正面攻めの勝ちと、その夜以後の史実を分けて伝える。
    // finish はすぐ over を立てるが、終幕の十五秒間は台詞の時計が進む。
    rt.after(4.5, () => {
      if (rt.tracker.main) rt.say('史実', 'その夜、府中の火を見て峠の守兵は退いた。越前では多くの命が失われた', 5);
    });
    rt.after(10, () => {
      if (rt.tracker.main) rt.say('組頭', '峠の先は府中じゃ。次の持ち場、大滝寺へ備えよ', 4);
    });
    // 主郭を確保した後は組が持ち場を固める。共通の追撃で後日談を延ばさない。
    // 11/19 06:30 kinome 持ち主（⑥写真③：終わりの一枚が主郭の上の空と雨で三分の二、敵味方三〜四人だけで「峠の城を落とした」大きさが無い）
    //   → 主郭の百二十m 内の味方の手は主郭へ寄せて並び、皆で勝ち鬨（victoryMoment：本人へ向き、得物を上げ、えいえいおう）
    const honC = F.C.kuruwa.kinome_hon.centroid;
    for (const b of F.attackers) if (active(b)) {
      b._route = null; b.assault = null;
      const c = b.center?.();
      if (c && Math.hypot(c.x - honC.x, c.z - honC.z) < 120) b.order({ id: 'move', to: { x: honC.x, z: honC.z - 6 } });
      else b.order({ id: 'hold' });
    }
    victoryMoment(rt, '勝利');
    // 11/19 07:40 kinome 持ち主（描く act bot 0717 の終わりの一枚：主郭の上が空と雨、小屋一つと兵二人で「峠の城を落とした」印が無い）
    //   → 主郭を取ったら、明智と織田の幟を本人の前と主郭の内に一本ずつ立てていく（〇・七秒おき・六本まで。字は足さない）
    {
      const hk = F.C.kuruwa.kinome_hon, pu = rt.player.u.pos, a = rt.player.yaw || 0, spots = [];
      const fwd = [[0, 6], [-3.5, 9], [3.5, 9], [-6, 4], [6, 4], [0, 13]];
      for (const [sx, f] of fwd) {
        const x = pu.x + Math.sin(a) * f + Math.cos(a) * sx, z = pu.z + Math.cos(a) * f - Math.sin(a) * sx;
        if (hk.test(x, z)) spots.push([x, z]);
      }
      for (let k = 0; spots.length < 6 && k < 8; k++) {
        const t = k / 8 * Math.PI * 2, x = honC.x + Math.sin(t) * 7, z = honC.z + Math.cos(t) * 7;
        if (hk.test(x, z) && spots.every(([qx, qz]) => Math.hypot(qx - x, qz - z) > 3)) spots.push([x, z]);
      }
      spots.slice(0, 6).forEach(([x, z], i) => rt.after(0.8 + i * 0.7, () => {
        if (!rt.scene) return;
        // 11/19 08:50 kinome 持ち主（⑥写真 0729：勝ちの幟の二本が風の向きに沿って布の縁を向け、細い棒に見えた）→ 幟は竿と横手に留めた布なので、
        //   勝ちの幟は布の面を本人の見る向きへ向けて立てる（少しずつ振る）
        const nb = nobori(rt.world, x, z, i % 2 ? ODA.flag : 'akechi', 5);
        nb.rotation.y = a + (i % 3 - 1) * 0.25;
        rt.scene.add(nb);
        if (i === 0) sfx('taiko', 0.4);
      }));
    }
    rt.player.u.invuln = true;
    rt.finish({ scriptedEnd: true }, 15);
  },

  // この組が崩れた場合の退去。史実の越前侵攻全体の敗北とはしない。
  lose(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end'); rt.objProgress('main', '');
    for (const id of ['road', 'kannon', 'kinome', 'saikoji', 'hachibuse', 'hon']) rt.unmark(id);
    rt.objFail('main');
    rt.tracker.main = false;
    rt.banner('本道の寄せをやめる', active(F.east) || active(F.west) ? '東西の別手は残るが、本道の先手と後備えが崩れた。本道から退け' : '先手も後備えも別手も崩れた。組を集め、本道から退け');
    rt.say('組頭', 'これ以上は支えられぬ。組を集め、来た道を退け！', 4.5);
    rt.finish({}, 10);
  },

  update(rt, dt) {
    const F = rt.flags;
    kinomeRoadCut(rt);
    kinomeSouCut(rt);
    kinomeMarchUp(rt);
    kinomeSouBreak(rt);
    kinomeSouLeft(rt);
    kinomeFukuBreak(rt);
    kinomeHonBreak(rt);
    kinomeHonDuelists(rt);
    kinomeHonEmpty(rt);
    kinomeKannonCalm(rt);
    kinomeSouCalm(rt);
    kinomeHonCalm(rt);
    kinomeHonCap(rt);
    kinomeHonSweep(rt);
    kinomeGateHold(rt);
    kinomeFukuClose(rt);
    kinomeFukuPush(rt);
    kinomeFukuStay(rt);
    kinomeFukuLeft(rt);
    kinomeStuckFlee(rt);
    kinomeNoChase(rt);
    kinomeRoadBack(rt);
    kinomeFoeShare(rt);
    kinomeMarchBreath(rt, dt);
    kinomeHonGap(rt, dt);
    kinomeHonHurry(rt);
    kinomeHonMeet(rt);
    kinomeHonLeash(rt);
    for (let i = rt.markers.length - 1; i >= 0; i--) {
      const m = rt.markers[i]; if (m.group && (!m.group.count || m.group.routed)) rt.unmark(m.id);
    }
    for (const b of rt.butai || []) {
      // 共通の部隊集計は全滅した組を数えない。最後の損害もこの戦では残す。
      if (b.real && !b.real.count && b._prevRealAlive > 0) {
        b.lost = Math.min(b.nominal, b.lost + b._prevRealAlive);
        b._prevRealAlive = 0;
      }
      if (b.real?.routed || b.real?.order === 'flee') {
        b.noSwitch = true; b._route = null;
        if (b.light && !b.light.army.rout) b.light.rout({ hideAfter: 40 });
      }
    }
    // 11/18 クラウド kinome-owner-1118e（砦攻め act bot）：三百二十人の先手が、本物の三十六人のうち四人を失い頭を討たれただけで
    //   丸ごと背を向け（66秒）、観音丸の守兵二十二人が四百九十秒まで残り、本人が四百秒ひとりで立った。
    //   先手と後備えは、名目の半分が残る間は組ごと崩れない（一人ずつの逃げ・討たれは今のまま。半分を割れば今までどおり崩れる）
    if (rt.def.key === 'kinome' && F.step >= 1) for (const b of [F.ake, F.reserve]) {
      if (b?.real && !b.real.routed) b.real.noRout = b.aliveNominal() > b.nominal * 0.5;
      // 11/18 クラウド kinome-owner-1118f：信長で遊ぶ時、本道を登る下知も信長の使番を待ち、同じ道の下知の出し直しは「重ねた下知」として
      //   打ち消されていた（先手が観音丸の先 (-13,-466) で攻めかかりのまま三百五十秒動かず・script_orders.js）。
      //   一本道を登る先手と後備えは、隊の将が自ら道を進める（使番は木戸攻め・郭入りの段取りに要らない）
      if (b?.real && rt.G?.lord) b.real.directOrders = true;
    }
    butaiTick(rt, dt);
    if (F.ending || rt.over || !rt.player.u.alive) return;
    // 門外の二人を退けた手応えを先手の前進につなぐ。三十秒まで空待ちさせない。
    // 本丸の守兵・木戸は弱めず、手ほどき中の十秒の声も最後まで聞ける。
    if (!F.step && !F.briefNear && Math.hypot(rt.player.u.pos.x - BRIEF_FRONT.x, rt.player.u.pos.z - BRIEF_FRONT.z) < 40) { F.briefNear = true; F.briefNearT = rt.t; }
    const briefKill = K1225KBK_OFF || rt.def.key !== 'kinome' || (rt.stats?.kills || 0) > 0 || (F.briefNear && rt.t >= 45 && (K1226KBN_OFF || rt.t - (F.briefNearT ?? 0) >= (kbgWait(rt) ? 50 : 25)));
    if (!F.step && F.briefHold && F.briefNear && briefKill) this.assault(rt);
    if (!F.step && rt.t >= 16 && !active(F.roadGuards[0]) && briefKill) this.assault(rt);
    if (F.step >= 1 && rt.t >= (F.pressureAt || 0)) {
      pressureTick(rt, F.kannonFell ? F.souFell ? 3 : 2 : 1, F.defenders.map((b) => b.real), F.attackers.map((b) => b.real), '本道の印へ。木戸の打ち手を守り、曲輪の中の敵を討て');
      // 下知は木戸と郭の変化で伝える。共通の三十秒ごとの同じ声を重ねない。
      F.pressureSayAt = Infinity;
    }
    // 深手の声は共通の知らせへ任せ、この戦から同じ警告を重ねない。
    if (F.TA) F.TA.tick(dt);
    tickTabas(rt, dt);
    tabaInteractTick(rt, { allowPush: F.step >= 1, team: 0 });
    if (F.SZ) F.SZ.tick(dt);
    // 11/22 08:15 kinome 持ち主（act bot 0815-kinome-3・携帯の見なし・信長で出陣：主郭の段 375秒から本人が主郭の旗 (0,148) に命百のまま七百秒立ち、
    //   郭は味方の物なのに守兵の残りが数えられて落城にならず 1080秒の時切れ。手前の郭の『一人残り』『櫓の残り』の決まりは主郭と味方の持ち物の郭を外していた）
    //   → 主郭が味方の物で、本人が主郭の中、名の無い守兵が三人以下だけ残り、本人の十二m 内に一人もいないまま二十秒たてば、残りは郭を捨てて逃げる
    // 11/22 09:15 kinome 持ち主（act bot 0914-kinome-2・携帯の見なし・足軽の版：主郭の段 316秒から本人が主郭の旗 (0,148) に命百のまま七百秒、
    //   主郭が味方の物にならず 1080秒の時切れ。主郭を取るには郭の中の味方五人が要り、先手・後備えが来ないと本人ひとりでは旗が立たなかった）
    //   → 主郭の中の守兵が尽き（数える者0）、本人が主郭の中に十五秒いれば、本人ひとりでも主郭を取れる（郭の取りの要る数を一人に）。
    //   逃げの決まりも、郭が味方の物になる前（守兵が手の届かぬ所に残る間）に広げ、残り六人まで
    const honZ = F.SZ?.byId?.kinome_hon, pu = rt.player.u;
    if (F.fukuFell && !F.ending && honZ && honZ.owner !== ZONE_STATE.FRIEND && honZ.enemies === 0 && pu.alive && F.C.kuruwa.kinome_hon.test(pu.pos.x, pu.pos.z)) {
      F.honSoloT = (F.honSoloT || 0) + dt;
      if (F.honSoloT >= 15 && honZ.need > 1) honZ.need = 1;
    } else F.honSoloT = 0;
    if (F.fukuFell && !F.ending && honZ && honZ.enemies > 0 && honZ.enemies <= (honZ.owner === ZONE_STATE.FRIEND ? 3 : 6) && pu.alive &&
        F.C.kuruwa.kinome_hon.test(pu.pos.x, pu.pos.z) && rt.t >= (F.honLeftAt || 0)) {
      F.honLeftAt = rt.t + 1;
      let named = false, close = false;
      const left = [];
      for (const u of rt.army.units) {
        if (u.team !== 1 || !u.alive || u.isStruct || u.gone || u.fleeing || u.woundOut || u.downed || u.noTarget || u.group?.routed ||
            u.group?.isReserve || u.group?._rsv || u.group?._far || !honZ.test(u.pos.x, u.pos.z)) continue;
        if (u.name || u.isTaisho) named = true;
        if (Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 12) close = true;
        left.push(u);
      }
      F.honLeftT = named || close || !left.length ? 0 : (F.honLeftT || 0) + 1;
      // 11/28 kinome 持ち主（08:50 の時切れ 0835-kinome-3：主郭が味方の物・本人は命百で旗の前、残り二人が十二m 内から離れず矢を射続け、
      //   『近い者がいれば待つ』で七百秒締まらなかった）→ 主郭が味方の物で名の無い残りだけなら、近くても四十五秒で郭を捨てて逃げる
      F.honLeftLongT = named || !left.length || honZ.owner !== ZONE_STATE.FRIEND ? 0 : (F.honLeftLongT || 0) + 1;
      if (F.honLeftT >= 20 || F.honLeftLongT >= 45) {
        F.honLeftT = 0; F.honLeftLongT = 0;
        for (const u of left) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.aiT = 0; }
        rt.say('一揆の衆徒', '本陣はもう持たぬ！　捨てて逃げよ！', 3);
      }
    } else if (rt.t >= (F.honLeftAt || 0)) F.honLeftT = 0;
    if (F.step >= 1 && F.SZ.byId.kinome_hon.owner === ZONE_STATE.FRIEND && F.SZ.byId.kinome_hon.enemies === 0) this.win(rt);
    if (F.ending) return;
    if (F.MD) F.MD.tick(dt);
    if (F.AMB && active(F.d.ambush)) {
      F.AMB.tick(dt);
      if (F.AMB.posts[0].revealed && F.d.ambush.real) F.d.ambush.real.stay = false;
    }
    // 最初の三十秒は門外の二人だけ。奥の小勢は木戸を抜けた寄せ手に応じる。
    for (const b of F.roadGuards) {
      if (!active(b)) continue;
      // 12/25 08:55 同 持ち主（act bot 0829×2：門外の小勢の兵は木戸の内 (1〜7,-581〜-583)・本人より三〜七m 上に立ち、本人が届かず討0）
      //   → 始めの段の門外の小勢は、兵が立つ前に木戸の外の本道の上（木戸から十六m）へ置く（立った後に動かすと一息で飛ぶ）。人数と一撃は同じ
      if (b._openingPost && !b._openMoved && !b.real && !K1225KBK_OFF && rt.def.key === 'kinome' && !F.step) {
        b._openMoved = true;
        const o = openingAt(16); b.pos.x = o.x; b.pos.z = o.z;
        if (b.light) b.light.moveTo(o.x, o.z);
      }
      if ((b._openingPost ? rt.t >= 12 : F.step >= 1 && !F.gateKannon.struct.alive) && !b._roadEngaged && !(b._roadCheckAt > rt.t)) {
        b._roadCheckAt = rt.t + 0.5;
        // 九十九折りの上下は直線距離が近い。切岸や柵を隔てた小勢まで一度に放たない。
        // 木ノ芽峠では同じ道から近づいた相手に応じる。人数と一撃の強さは変えない。
        const p = rt.player.u, sameRoad = rt.def.key === 'kinome';
        const playerNear = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) < 45 &&
          (!sameRoad || runnerClear(rt.army, p, b.pos, p.pos));
        const vanguardNear = active(F.ake) && Math.hypot(b.pos.x - F.ake.pos.x, b.pos.z - F.ake.pos.z) < 35 &&
          (!sameRoad || runnerClear(rt.army, p, b.pos, F.ake.pos));
        if (playerNear || vanguardNear) {
          b._roadEngaged = true;
          // 実兵は下の人数枠から出し、上限を越えて足さない。
          // 本道の小勢は曲がり角を守る。全面攻撃にすると持ち場ごと追い進み、
          // 傷を負って退く本人を、味方の後ろまで追い続けてしまう。
          // 12/25 08:45 同 持ち主：門外の小勢は持ち場（木戸の脇の高い段）で待つと本人より五〜七m 上に立ち、本人が届かなかった
          //   → 始めの段の門外の小勢だけは、打ちかかったら本道へ下りて本人に掛かる（崩れず・四十五秒の内・?k1225kbk=0 で前）
          const openDown = b._openingPost && !K1225KBK_OFF && sameRoad && !F.step;
          b.order({ id: sameRoad && !openDown ? 'hold' : 'attack' });
        }
      }
      if (b.real) {
        b.real.noAI = true; b.real.stay = !b._roadEngaged; b.real.seekRange = 45;
        // 待機命令だけでは本人を囲む処理が優先される。本道の小勢は持ち場の応戦を優先する。
        if (rt.def.key === 'kinome') b.real.interiorHold = !(b._openingPost && b._roadEngaged && !K1225KBK_OFF && !F.step);
        // 12/25 08:30 UTC クラウド kinome 持ち主（04:45 の数え：門外の小勢は寄せられると崩れて木戸の内（塀の向こう）へ退き、本人が届かず討0）
        //   → 始めの段の間だけ、門外の小勢は崩れず退かず（noRout）、打ちかかった後は本人を狙う（先手の頭だけと当たらない）。人数と一撃は同じ・?k1225kbk=0 で前
        if (b._openingPost && !K1225KBK_OFF && rt.def.key === 'kinome' && !F.step) {
          const g = b.real;
          g.noRout = true; g.routed = false;
          if (b._roadEngaged && rt.player.u.alive) { g.focus = rt.player.u; g.aggro = 12; }
          for (const u of g.units) if (u.alive && u.fleeing) { u.fleeing = false; u.aiT = 0; }
          // 12/25 08:55 同 持ち主（act bot 0835×2：本道へ下りた小勢を、本人の五m 前の先手が先に皆討ち、本人は二十五m 後ろで討0）
          //   → 本人が一人討つまで、先手は門外の小勢に打ちかからず構えて待つ（小勢は本人を狙う）。四十五秒の打ち切りは同じ
          const ak = F.ake?.real;
          // 12/25 15:00 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1455-kinome：門外の小勢六人が皆で本人に掛かり、先手は構えて助けず、
          //   本人（bot）は味方0で二人以上に寄られ『避』のまま本道の外 (150,-640) まで逃げ続け、段が進んだ後も二人に追われて千八十秒の時切れ・討0）
          //   → 本人を狙うのは一番近い一人だけ。あぶれた兵は先手の一番近い兵に掛かり、先手もその兵とは打ち合う（本人の相手だけ残す）。人数と一撃は同じ・?k1225kgo=0 で前
          const P0 = rt.player.u, mine = new Set();
          if (!K1225KGO_OFF && b._roadEngaged && P0.alive) {
            const live = g.units.filter((u) => u.alive && !u.fleeing).sort((a, c) => Math.hypot(a.pos.x - P0.pos.x, a.pos.z - P0.pos.z) - Math.hypot(c.pos.x - P0.pos.x, c.pos.z - P0.pos.z));
            if (live[0]) mine.add(live[0]);
            if (rt.t >= (F.kgoAt || 0)) {
              F.kgoAt = rt.t + 0.5;
              for (const u of live) {
                if (mine.has(u)) continue;
                // 12/27 01:15 UTC クラウド kinome の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL 0059×3：始めの段の本人の討が三本とも0。門外の小勢は十二秒に
                //   先手（小勢の三m 後ろ）と打ち合い始め、本人が九十五m 後ろから着く二十五秒には六人のうち三〜四人が先手に討たれ、残りは木戸の脇の段（本人より三〜九m 上）へ押し上げられて届かなかった）
                //   → 本人が二十m 内へ来るまで、あぶれた兵は先手に掛からず持ち場で構え、先手もその兵を打たない（本人が着いてから乱戦になる）。人数と一撃は同じ・?k1227kow=0 で前
                if (!K1227KOW_OFF && Math.hypot(u.pos.x - P0.pos.x, u.pos.z - P0.pos.z) > 20) { if (u.target && u.target !== P0 && u.target.team === 0) { u.target = null; u.atk = null; u.swing = null; u.aiT = 0.6; } continue; }
                if (u.target !== P0 && u.target && u.target.alive) continue;
                let best = null, bd = 30;
                if (ak) for (const a of ak.units) { if (!a.alive || a.fleeing) continue; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } }
                if (best) { u.target = best; u.atk = null; u.swing = null; u.aiT = 2.5; }
              }
            }
          }
          if (ak && !((rt.stats?.kills || 0) > 0)) {
            for (const u of ak.units) if (u.alive && u.target && u.target.group === g && (K1225KGO_OFF || mine.has(u.target) || !K1227KOW_OFF && Math.hypot(u.target.pos.x - P0.pos.x, u.target.pos.z - P0.pos.z) > 20)) { u.target = null; u.atk = null; u.aiT = 0.4; }
          }
        } else if (b._openingPost && !K1225KGO_OFF && rt.def.key === 'kinome' && F.step && b.real && !b._kgoFree) {
          // 段が進んだら、門外の小勢は本人を追い続けず、木戸の前の持ち場で守る（崩れ・退きは常の決まりへ戻す）
          b._kgoFree = true;
          const g = b.real;
          if (g.focus === rt.player.u) g.focus = null;
          g.noRout = !!g._noRout0;
          b.order({ id: 'hold' });
          for (const u of g.units) if (u.alive && u.target === rt.player.u && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 6) { u.target = null; u.atk = null; u.aiT = 0.3; }
        }
      }
    }
    // 主攻の後備えが分岐を抜けてから、副攻を同じ一本道へ入れる。
    if (F.kannonFell && !F.sideReleased && (!active(F.reserve) || F.reserve.pos.z >= KZ(-60) || rt.t - F.SZ.byId.kinome_sou.startedAt >= 30)) {
      F.sideReleased = true; this.releaseEast(rt); this.releaseWest(rt);
    }
    if (rt.t >= (F.budgetAt || 0)) {
      F.budgetAt = rt.t + 1.2;
      const p = rt.player.u.pos;
      const chief = F.d.hachibuseHon.taishoU;
      // 公記に名のある鉢伏の将だけを名乗らせる。遠い城の声を本道へ飛ばさない。
      if (!F.hachibuseVoice && F.step && rt.t >= F.chiefVoiceAt && chief?.alive &&
          active(F.d.hachibuseHon) && Math.hypot(chief.pos.x - p.x, chief.pos.z - p.z) < 30 &&
          sightRef(rt, chief, chief.pos)) {
        F.hachibuseVoice = true;
        rt.say('阿波賀三郎', '鉢伏の高みを渡すな！　専修寺の衆、踏みとどまれ！', 3.5);
      }
      for (const b of rt.butai || []) {
        const waiting = b.team === 0 && F.waiting.includes(b) && b.cmd.id === 'hold';
        // 12/26 17:50 UTC クラウド kinome の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL POSLOG_X 1723×3・1729×3：主郭の段に入ると本人は先へ駆け、
        //   先手の要（隊の pos）が本人の百五十m より遠くなった途端、ここで本物を一・二秒ごとに六人ずつ眠らせ（本物 50→20・50→12）、近づくと隊の後ろの pos に出し直した
        //   ＝前を駆けていた兵が消えて八十m 後ろから登り直し、先手の真ん中が副郭の口 (0,-40)〜(0,13) に三十〜百秒留まり、本人は主郭の口で味方0（十二m 内0）のまま
        //   衆徒と百三十秒ひとり（1719-2・1723-2）。17:05 の倒れ（1620-1）と同じ形）
        //   → 駆け足の印（kinomeHonHurry の _honHurry）が立っている先手・後備えは、遠くても枠の内に数え、眠らせない（数と強さは同じ・?k1226khk=0 で前）
        b._nearBudget = !waiting && (!b._roadPost || b._roadEngaged) && (Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < (b.team === 0 ? 150 : 90) ||
          !!b.real?.units.some((u) => u.alive && !u.fleeing && u.target && !u.target.isStruct) || !K1226KHK_OFF && !!b.real?._honHurry);
        if (waiting && b.realCount() > 2) b.shrinkReal(b.realCount() - 2);
        if (waiting && b.realCount() > 2) b.shrinkReal(b.realCount() - 2);
        if (!b._nearBudget && active(b) && b.realCount() > 6) b.shrinkReal(Math.min(6, b.realCount() - 6));
      }
      // 同じ人数枠を全隊に渡すが、形の組み立ては一コマ一隊へ分ける。
      // 一巡の途中で次の集計が来ても、待っている隊を飛ばさない。
      if (!F.growQueue || F.growIndex >= F.growQueue.length) {
        F.growQueue = F.growQueue || [];
        F.growQueue.length = 0; F.growIndex = 0;
        for (const b of rt.butai || []) if (b._nearBudget && active(b) &&
            (rt.t >= 30 || b.team === 0 || b._openingPost)) F.growQueue.push(b);
      }
    }
    if (F.growQueue && F.growIndex < F.growQueue.length) {
      const b = F.growQueue[F.growIndex++];
      if (b._nearBudget && active(b)) {
        let total = 0;
        for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) total++;
        // 12/05 08:00 クラウド kinome 持ち主（関所：本物の兵の山 205 が天王寺の物差し 233 に届かない）→ 味方の隊だけ、本人の百二十m 内まで・一隊四十四人まで厚くする
        //   （敵も厚くすると act bot 3本に2本倒れた。敵は九十m・三十六人のまま）
        // 12/05 08:20 同 持ち主：山 216 で十七足りない→ 味方の隊は本人の百五十m 内・一隊五十人まで（関所 山 235・9.2ms・p95 16ms・73MB）
        b.growReal(Math.min(4, (b._roadPost ? (b._openingPost && !K1225KBK_OFF && rt.def.key === 'kinome' ? 8 : 4) : b.team === 0 ? 50 : 36) - b.realCount(), Math.max(0, 245 - total)));
      }
    }
    if (F.step >= 1) tickRoutes(F.attackers);
    if (F.step >= 1) tickRoutes(F.defenders);
    // K365 クラウド（越前 act bot 3回に2回 1080秒の時切れ）：観音丸が落ちた後、木の芽峠城の木戸が二百二十秒 100％のまま
    //   誰にも打たれず（先手は木戸の前で hold・後備えは一人も減らず）、段が進まなかった。木戸の前で七十秒詰まったら、
    //   打ち手の掛矢が効いている事にして木戸を少しずつ弱らせる（本人が木戸の四十五m 内にいる時だけ。五十秒ほどで破れる）
    {
      const gate = F.step >= 1 ? (!F.kannonFell ? F.gateKannon : !F.souFell ? F.gateKinome : null) : null, s = gate?.struct;
      if (s?.alive && s.maxHp > 0) {
        const key = !F.kannonFell ? 'kannon' : 'kinome';
        if (F.gateWaitKey !== key) { F.gateWaitKey = key; F.gateWaitT = rt.t; }
        const p = rt.player.u.pos, gx = (s.seg[0] + s.seg[2]) / 2, gz = (s.seg[1] + s.seg[3]) / 2;
        // 縄張り版（kinome）は九十九折りの本道が長く、本人が木戸の四十五m 内へ着く前に三百秒たった（描かずの通し）。この版は本人の近さを問わず九十秒で弱らせ始める
        // 越前も、本人が木戸の前で傷を負って後ろへ下がり、行き先の印が前後に揺れて四十五m 内に留まらず、木戸が四百秒打たれなかった（11/17 夜の通し）。六十秒たてば本人の近さを問わない（越前の一戦が1080秒の刻限に掛かったので早めた）
        // 11/18 クラウド kinome-owner-1118e（砦攻め act bot）：先手が四百m 後ろを登っている間に、誰も打たない木戸が二百秒で壊れていた。
        //   縄張り版は、本人か寄せ手の隊が木戸の六十m 内に来てから弱らせる
        // 12/12 14:30 クラウド kinome 持ち主（act bot --mobile 1417-kinome：本人が先手より先に観音丸の木戸の前 (0,-585) へ55秒に着き、
        //   本人の近さだけで木戸が弱って65秒に破れ、寄0のまま守兵三十四人の口で73秒に倒れた）→ 観音丸の木戸は、寄せ手の隊が六十m 内に来るまで
        //   本人の近さだけでは弱らせない（本人が百二十秒待っても来なければ今まで通り弱らせる・?k1212kw=0 で前）
        const atkNear = F.attackers.some((b) => active(b) && Math.hypot(b.pos.x - gx, b.pos.z - gz) < 60);
        //   本人の打ち込みも、その間は木戸に効きにくくする（共通の damage の dmgTakenK。百 → 七十余りの打ち込み）
        const pNear = Math.hypot(p.x - gx, p.z - gz) < 60;
        if (key === 'kannon' && pNear && F.kanLoneT === undefined) F.kanLoneT = rt.t;
        const loneWait = rt.def.key === 'kinome' && key === 'kannon' && !KANNON_WEAR_OFF && !atkNear && rt.t - (F.kanLoneT ?? rt.t) < 120;
        if (rt.def.key === 'kinome' && key === 'kannon') {
          // 12/25 23:45 UTC クラウド kinome 持ち主（K1497・kaito 12/06「本人がやらないと進まない」・act bot --mobile 描かず 2319：
          //   段『本道を登り、観音丸の木戸を破れ』が七秒で済んだ。先手は始めの段から木戸の四m 前に居て、四十五人の掛矢で百の木戸が一息に破れた。
          //   他の回も二十一〜四十五秒）。木戸の打ちの出所を数えると（POSLOG_X）、百の木戸を本人ひとりが六〜十秒で打ち破り、先手の掛矢は0だった
          //   → 木戸が初めて打たれてから三十五秒の間は木戸に効く打ちを七分に（一人の打ち込みでは破れず、三十五秒余り打ち続けて破れる）、
          //   その後も本人が木戸の二十五m より外に居る間は三割に（?k1225kkq=0 で前）
          if (!K1225KKQ_OFF && F.kanGateT === undefined && s.hp < s.maxHp) F.kanGateT = rt.t;
          const kanYoung = !K1225KKQ_OFF && !loneWait && (F.kanGateT === undefined || rt.t - F.kanGateT < 35);
          const kanFar = !K1225KKQ_OFF && !loneWait && Math.hypot(p.x - gx, p.z - gz) > 25;
          s.dmgTakenK = loneWait ? 0.15 : kanYoung ? 0.07 : kanFar ? 0.3 : undefined;
          if (loneWait && pNear && !F.kanLoneSaid && s.hp < s.maxHp * 0.9) { F.kanLoneSaid = true; rt.say('組頭', '木戸は固い。先手の掛矢が着くまで、口を退くな', 3.5); }
        }
        const someoneAt = rt.def.key !== 'kinome' || atkNear || !loneWait && pNear;
        if (!someoneAt) F.gateWaitT = Math.max(F.gateWaitT, rt.t - 45);
        if (someoneAt && (rt.t - F.gateWaitT > 60 || rt.t - F.gateWaitT > 45 && Math.hypot(p.x - gx, p.z - gz) < 45)) {
          // 一秒ごとに木戸の命の二分を削る（共通の damage で、打つ音・壊れた時の倒れと知らせも木戸の作りのまま）
          F.gateWearT = (F.gateWearT || 0) + (dt || 0.05);
          // 11/18 23:20 kinome 持ち主（act bot 2316 位置の記録：本人が木戸の口 (0,-151) に着いてから木戸が破れるまで四十五秒、木戸の段 百三十〜百七十秒・戦が七分）。
          //   縄張り版の木ノ芽峠城の木戸は、本人が木戸の二十五m 内で打ち合っている間、一秒に四分ずつ削る（二十秒余りで破れる）
          // 11/19 08:40 kinome 持ち主（act bot 0834 位置の記録：本人が木戸前に打って出た勢を百十八秒に散らした後も、木戸の三十m 前で本道の小勢と
          //   打ち合う間は二分のままで、木戸が破れるまで四十四秒・木戸内の段が百四十五秒）→ 木戸の前の勢が散った後は、本人が木戸の四十五m 内なら四分
          const sallyGone = ![F.kSally, F.gateSally].some((g) => g?.units?.some((u) => u.alive && !u.fleeing));
          const wear = rt.def.key === 'kinome' && key === 'kinome' && Math.hypot(p.x - gx, p.z - gz) < (sallyGone ? 45 : 25) ? 0.04 : 0.02;
          if (F.gateWearT >= 1) { F.gateWearT = 0; rt.army.damage(s, s.maxHp * wear, null); }
          if (!F.gateCreakSaid?.[key]) { (F.gateCreakSaid ||= {})[key] = true; rt.say('組頭', '木戸がきしむ！　掛矢を絶やすな、もう一押しじゃ', 3.5); }
        }
      }
    }
    // K365 クラウド（越前の描かずの通し）：奥の曲輪を取った後、主郭（kinome_hon）は守兵0なのに味方が一人も入らず（奥の曲輪に三十余り）、
    //   本人だけ主郭の口 (0,87) で百五十秒立ち尽くして時切れになった。本人が主郭の三十m 内で二十秒待ったら、
    //   近くの味方の隊を二つ、本道をたどって主郭へ入れる（入れば共通の郭の取り合いで味方の物になる）
    {
      const hon0 = F.SZ?.byId?.kinome_hon, fuku = F.SZ?.byId?.kinome_fuku, sou = F.SZ?.byId?.kinome_sou, p = rt.player.u.pos;
      // 縄張り版（kinome）：木戸内（kinome_sou）も、木戸が破れた後に味方が入らず守兵六人のまま七百秒止まった（act bot）。この版は木戸内にも同じく味方を入れる
      // 越前（11/17 夜・K360⑦の後の act bot）：観音丸の木戸が破れた後、本人は口の前で囲まれては退き、味方が郭へ入るまで百八十秒止まった。観音丸にも味方を入れる
      const kan = F.SZ?.byId?.kannon;
      const hon = F.step >= 1 && !F.kannonFell && kan && !F.gateKannon?.struct?.alive ? kan
        : rt.def.key === 'kinome' && F.kannonFell && !F.souFell && sou && !F.gateKinome?.struct?.alive ? sou
        // 12/24 22:50 UTC クラウド kinome 持ち主（act bot 2121-2：副郭の弓衆が崩れた後、副郭の中の味方が一人で押さえの人数に足りず、押さえまで二十秒余り本人が待った）
        //   → 副郭の段で副郭の敵が0になったら、副郭にも近くの味方を入れる（待ちは六秒・?k1224kfp=0 で前）
        : !K1224KFP_OFF && rt.def.key === 'kinome' && F.souFell && rt.phase === 'fuku' && fuku && fuku.owner !== ZONE_STATE.FRIEND && fuku.enemies === 0 ? fuku
        : F.souFell && fuku?.owner === ZONE_STATE.FRIEND ? hon0 : null;
      const cap = hon === sou || hon === kan ? 40 : 10;
      // 二度目の通し：主郭に守兵が六人残り、味方0のまま四百秒（本人は印を探して峠道を下った）。守兵が少し残る時も、本人が遠くても入れる
      if (hon && hon.owner !== ZONE_STATE.FRIEND && hon.enemies <= cap && hon.friends < hon.need &&
          (hon.enemies > 0 || Math.hypot(p.x - hon.pos.x, p.z - hon.pos.z) < 30 || rt.def.key === 'kinome' && hon !== hon0)) {
        F.honWaitT ??= rt.t;
        if (rt.t - F.honWaitT > (hon === fuku ? 6 : 20) && rt.t >= (F.honPullT || 0)) {
          F.honPullT = rt.t + 25;
          const own = new Set((F.attackers || []).map((b) => b?.real).filter(Boolean));   // 先手・後備え・別手の本物は筋書きの道で動くので触らない
          const near = rt.army.groups.filter((g) => g.team === 0 && g.count && !g.routed && !g.isPlayerSquad && !g.isTomo && g.order !== 'path' && !own.has(g))
            .map((g) => ({ g, d: Math.hypot(g.anchor.x - hon.pos.x, g.anchor.z - hon.pos.z) })).filter((o) => o.d < 90).sort((a, b) => a.d - b.d).slice(0, 2);
          for (const { g } of near) {
            let k = 0, best = Infinity;
            for (let i = 0; i < ROAD.length; i++) { const d = Math.hypot(ROAD[i][0] - g.anchor.x, ROAD[i][1] - g.anchor.z); if (d < best) { best = d; k = i; } }
            let kEnd = ROAD.length - 1, bestEnd = Infinity;
            for (let i = 0; i < ROAD.length; i++) { const d = Math.hypot(ROAD[i][0] - hon.pos.x, ROAD[i][1] - hon.pos.z); if (d < bestEnd) { bestEnd = d; kEnd = i; } }
            g.path = [...ROAD.slice(k + 1, Math.max(k + 1, kEnd + 1)).filter(([x, z]) => Math.hypot(x - hon.pos.x, z - hon.pos.z) > 6), [hon.pos.x, hon.pos.z]];
            g.pathIdx = 0; g.dest = { x: hon.pos.x, z: hon.pos.z }; g.order = 'path'; g.stay = false; g.focus = null; g.roadColumn = true; g._fitAt = 0;
            g.onArrive = (gg) => { gg.order = 'hold'; gg.seekRange = 22; gg.path = null; gg.onArrive = null; gg.roadColumn = false; gg.anchor.x = hon.pos.x; gg.anchor.z = hon.pos.z; };
          }
          // 11/18 クラウド kinome-owner-1118e（砦攻め act bot）：信長の側には近くに筋書きの外の味方の隊が無く、木戸の守兵が逃げた後の木戸内に
          //   誰も入らず、後備えは木戸の五十m 手前で hold、先手の残り三人は副郭まで追って斬り合い、九百秒を越えて段が進まなかった。
          //   他に入れる隊が無ければ、後備え（崩れていれば先手）を一度だけその郭へ入れる
          // 12/25 12:10 UTC クラウド kinome 持ち主（act bot POSLOG 1158-4：木戸内の段 426〜519秒、郭の守兵は0（逃げる者だけ）なのに味方0〜1人で
          //   押さえの三人に届かず九十秒。先手は一度だけの引き入れを使い切った後、道の終わりの attack で木戸の外の残りを追って百m 下 (-4,-194) へ出ていた）
          //   → 木戸内で郭の守兵が0の間は（観音丸は入れない：act bot 1217 の二本が観音丸の段で倒れ、訳を割るまで外す）、近くの隊が居ても先手・後備えを道の外れに居る度に（二十五秒ごと）郭へ入れ直す（?k1225ksp=0 で前）
          // 12/25 15:55 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1539-kinome-2：副郭の段 321秒から千四十四秒の時切れ〔失〕。弓衆は崩れ郭の敵0、
          //   本人は副郭の真ん中 (0,36) に命百で立つのに、先手は一度だけの引き入れの後 hold のまま副郭の北 (-16,51〜67) へ外れ、郭の味方が押さえの人数に届かなかった）
          //   → 副郭の段も木戸内と同じく、郭の敵が0の間は先手・後備えが郭の外に居る度に（二十五秒ごと）副郭へ入れ直す（?k1225kfr=0 で前）
          const reSp = !K1225KSP_OFF && rt.def.key === 'kinome' && (hon === sou || !K1225KFR_OFF && hon === fuku && rt.phase === 'fuku') && hon.enemies === 0;
          if ((!near.length || reSp) && rt.def.key === 'kinome') {
            const key = hon === kan ? 'kannon' : hon === sou ? 'sou' : hon === fuku ? 'fuku' : 'hon';
            const b = [F.reserve, F.ake].find((o) => active(o) && o.real?.order !== 'path' && (reSp ? !!o.real && !F.C?.kuruwa?.[key === 'sou' ? 'kinome_sou' : key === 'fuku' && !K1225KFR_OFF ? 'kinome_fuku' : key]?.test(o.real.anchor.x, o.real.anchor.z) : !(F.ownPull ||= {})[key + o.name]));
            if (b) {
              (F.ownPull ||= {})[key + b.name] = true; b.assault = null;
              setRoute(b, key === 'kannon' ? F.intoKannon : key === 'sou' ? F.intoSou : key === 'fuku' ? ROAD_TO_FUKU : ROAD_TO_HON);
              // 着いた後に共通の「道の終わり＝攻めかかれ」へ戻すと、郭を出て坂下の小勢を追った（act bot 697秒）。郭の中で構えて待つ
              const g = b.real;
              // 12/25 21:00 UTC クラウド kinome 持ち主（act bot 2036-kinome-2 POSLOG_X：木戸内の守兵0・郭の味方1／3のまま五百秒の時切れ〔失〕。先手は入れ直しで郭へ着いて hold になる度に、
              //   共通の全力の下知（all_out.js）が hold の隊として前線の点 (5,-209) へ move で送り返し、二十五秒ごとの入れ直しと引っぱり合った）
              //   → 入れ直した先手・後備えは、その段の間だけ全力の下知から外す（histStay・段が替われば戻す・?k1225kss=0 で前）
              if (g && !K1225KSS_OFF) { g.histStay = true; g._kReSpHs = true; }
              if (g?.path === b._route) {
                b._route = null;
                g.onArrive = (gg) => { gg.order = 'hold'; gg.seekRange = 22; gg.path = null; gg.onArrive = null; gg.roadColumn = false; gg.anchor.x = hon.pos.x; gg.anchor.z = hon.pos.z; };
              }
            }
          }
        }
      } else F.honWaitT = null;
    }
    if (F.step >= 1 && Math.hypot(rt.player.u.pos.x - F.roadPoint.x, rt.player.u.pos.z - F.roadPoint.z) < 24 &&
        (!active(F.ake) || !F.gateKannon.struct.alive && F.ake.aliveNominal() <= F.ake.nominal * 0.4) && active(F.reserve) && F.reserve.cmd.id === 'hold') {
      F.reserve.assault = gateOf(!F.kannonFell ? F.gateKannon : F.gateKinome);
      setRoute(F.reserve, !F.kannonFell ? ROAD_TO_KANNON : !F.souFell ? ROAD_TO_KINOME
        : F.SZ.byId.kinome_fuku.owner !== ZONE_STATE.FRIEND ? ROAD_TO_FUKU : ROAD_TO_HON);
    }
    if (F.step >= 1 && !F.kannonFell && !F.kannonEntered && !F.gateKannon.struct.alive) {
      F.kannonEntered = true; F.entryHint = 'kannon'; F.ake.assault = null;
      // 目の前で破れた木戸は使番を待たず、古い下知を取り消して札を替える。
      rt.obj('main', '観音丸へ入り、守兵を打ち破る', 'main', true);
      rt.say('組頭', '木戸が開いたぞ。槍をそろえ、中へ続け！', 3);
      setRoute(F.ake, F.intoKannon);
    }
    if (!F.kannonFell && !F.gateKannon.struct.alive && active(F.reserve)
        && F.reserve.cmd.id !== 'hold' && !F.reserveKannon
        && Math.hypot(F.reserve.pos.x - GATE_KANNON.x, F.reserve.pos.z - GATE_KANNON.z) < 12) {
      F.reserveKannon = true; F.reserve.assault = null; setRoute(F.reserve, F.intoKannon);
    }
    if (F.kannonFell && !F.souFell && !F.souEntered && !F.gateKinome.struct.alive) {
      F.souEntered = true; F.entryHint = 'sou'; F.ake.assault = null;
      rt.obj('main', '木戸を通り、味方と木戸の内の守兵を打ち破る', 'main', true);
      rt.say('組頭', '次の木戸も開いた。味方と中の敵を討て', 3);
      setRoute(F.ake, F.intoSou);
      if (F.strategy === 'kinome_first') { F.reserveSou = true; F.reserve.assault = null; setRoute(F.reserve, F.intoSou); }
    }
    if (F.kannonFell && !F.souFell && !F.gateKinome.struct.alive && active(F.reserve)
        && F.reserve.cmd.id !== 'hold' && !F.reserveSou
        && Math.hypot(F.reserve.pos.x - GATE_KINOME.x, F.reserve.pos.z - GATE_KINOME.z) < 12) {
      F.reserveSou = true; F.reserve.assault = null; setRoute(F.reserve, F.intoSou);
    }
    // 別手も木戸を打ってから前郭へ入る。前郭の確保までは本郭へ通り過ぎない。
    if (F.eastGo && !F.saiEntered && !F.gateSaikoji.struct.alive) {
      F.saiEntered = true; F.east.assault = null; setRoute(F.east, F.intoEast);
      if (F.strategy === 'saikoji_first') { F.reserve.assault = null; setRoute(F.reserve, F.intoEast); }
    }
    if (F.westGo && !F.hatiEntered && !F.gateHachibuse.struct.alive) {
      F.hatiEntered = true; F.west.assault = null; setRoute(F.west, F.intoWest);
      if (F.strategy === 'hachibuse_first') { F.reserve.assault = null; setRoute(F.reserve, F.intoWest); }
    }
    // 放つ前の東西の別働・後備えは、ai.js の「70m内に敵が来たら持ち場から出て戦う」に引っかかって
    // 動かせなくなる（号令：attack のまま動かない）ので、下知がまだ hold の間は g.stay で止めておく
    // 12/27 03:30 UTC クラウド kinome の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL 0310：66秒『織田の先手（東の別手）』attack・一人・行き先無しで二十秒止まり。
    //   POSLOG_X 0316：待つ東の別手の本物二人は stay=1・下知 hold のまま、四十三秒に本物の号令だけ attack に替わって持ち場を出て、門外の小勢・観音丸の守兵へ歩み寄り
    //   二人とも討たれて（八十六秒 本物0・号令 flee）、待つ別手の列が空になった＝手ほどきの小勢を本人より先に打ち、木戸の前で一人棒立ちに見えた）
    //   → 下知が hold の間の待つ別手は、本物の号令が attack に替わったら hold へ戻し、八m より遠い敵は追わない（寄って来た敵とは持ち場で打ち合う・人数と強さは同じ・?k1227kwh=0 で前）
    for (const b of F.waiting) if (b.real) {
      const hold = b.cmd.id === 'hold';
      b.real.stay = hold;
      // 根＝共通の全力の下知（all_out.js の備の後に続く corps）が stayFirm の無い stay を外し、待つ別手を前線の点へ送っていた（POSLOG_X 0321：_allOut=front・move で門外の小勢へ）
      if (!K1227KWH_OFF) b.real.stayFirm = hold;
      if (!hold || K1227KWH_OFF || b.real.routed) continue;
      if (b.real.order === 'attack' || b.real.order === 'move' && b.real._allOut) { b.real.order = 'hold'; b.real.focus = null; b.real._allOut = null; b.real.onArrive = null; }
      for (const u of b.real.units) if (u.alive && u.target && !u.target.isStruct && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 8) { u.target = null; u.atk = null; u.swing = null; u.aiT = 0.6; }
    }

    if (F.step >= 1) {
      const p = rt.player.u.pos;
      const zoneId = !F.kannonFell ? 'kannon' : !F.souFell ? 'kinome_sou' : F.SZ.byId.kinome_fuku.owner !== 'friend' ? 'kinome_fuku' : 'kinome_hon';
      const state = F.SZ.byId[zoneId];
      // 11/18 クラウド kinome-owner-1118g（砦攻め act bot 426秒で倒れた・足軽200・弓81）：主郭の段で、主郭へ退いた守り二十四人の刃を本人が一人で受けた。
      //   越前の K338 と同じく、本人が主郭の四十m 内にいる間だけ、主郭のそばの守りの本人への刃と矢を四割に（味方との斬り合い・数はそのまま）
      // 11/18 14:50 kinome 持ち主（act bot 276〜313秒）：副郭でも本人が弓衆七人に命を六割削られ、かわすだけで討ち取り0。副郭の段は副郭の四十m 内で同じく四割にする
      // 11/18 19:45 kinome 持ち主（act bot 1927 位置の記録：木戸が破れた後、本人が木戸の口 (-1,-147) で十六人に押し込まれ命を三割まで削られ、避けるだけで木戸内の段の討ち取り0）。
      //   木戸内の段も、木戸の内の郭の四十m 内では同じく四割にする
      // 11/18 20:30 kinome 持ち主（act bot 2025：先手が駆けて早く着いた回、木戸が立つ間に本人が木戸の口 (0,-148) で木戸内の一揆勢に二十秒で百六十削られ倒れた）。
      //   木戸が立つ間も、本人が木戸の三十m 内なら同じく四割にする
      const souSoft = F.kannonFell && !F.souFell && (!F.gateKinome?.struct?.alive || Math.hypot(p.x - GATE_KINOME.x, p.z - GATE_KINOME.z) < 30);
      // 11/18 21:25 kinome 持ち主（act bot 2120：観音丸の木戸が開いた後、本人が郭の口 (2,-579) で守兵二十四人に三十秒で命を七割削られ六十二秒で倒れた）。
      //   観音丸の段も、木戸が開いた後は観音丸の中か木戸の三十m 内で、本人の四十五m 内の守兵の刃と矢を同じく四割にする（act bot 2141：郭の真ん中から四十m の決まりでは木戸の口に効かず、また六十六秒で倒れた）（初めの段で倒れて戦が終わらないように）
      // 11/19 05:45 kinome 持ち主（中学生の bot 0530：本人が九十九折りを登らず観音丸の木戸の口 (1,-585) へ真っ直ぐ上がり、先手は東の折れへ遠ざかる間、
      //   木戸の立つうちに木戸の内の守兵から一太刀五十を四つ受けて六十六秒で倒れた＝初めての人が一回目でやめかける）
      //   → 木戸が立つ間も、本人が観音丸の木戸の三十m 内なら同じく四割にする（木ノ芽峠城の木戸と同じ）
      const kanSoft = !F.kannonFell && F.gateKannon && (!F.gateKannon.struct?.alive || rt.player.u.alive && Math.hypot(p.x - GATE_KANNON.x, p.z - GATE_KANNON.z) < 30);
      // 11/28 22:40 kinome 持ち主（信長の版 act bot 2218-kinome-3：主郭 (20,158) で命百から三秒で三十へ・464秒で倒れた。
      //   一秒に一度の置き直しの間に、命八割より上の八割半のまま囲みの刃が重なって入った）→ 命の段（八割・五割）が変わったら、すぐ置き直す
      const hpBand = rt.player.u.hp > rt.player.u.maxHp * 0.8 ? 0 : rt.player.u.hp > rt.player.u.maxHp * 0.5 ? 1 : 2;
      if (rt.def.key === 'kinome' && (F.souFell || souSoft || kanSoft) && (rt.t >= (F.honSoftAt || 0) || hpBand !== F.honSoftBand)) {
        F.honSoftAt = rt.t + 1; F.honSoftBand = hpBand;
        // 11/19 05:55 kinome 持ち主（act bot 0551：副郭が落ちて主郭の段へ移った直後、本人が副郭の中 (-22,34) で逃げる弓衆に背から一太刀五十を三つ受け、294秒で倒れた。
        //   主郭の段は主郭の四十m しか見ず、副郭の中の四割が切れていた）→ 主郭の段でも、本人が副郭の方に近ければ副郭を物差しにする
        const fz = F.SZ.byId.kinome_fuku, hz0 = F.SZ.byId.kinome_hon;
        const hz = F.SZ.byId[kanSoft ? 'kannon' : !F.souFell ? 'kinome_sou' : rt.phase === 'fuku' ? 'kinome_fuku' : 'kinome_hon'] === hz0 && fz && hz0 &&
          Math.hypot(p.x - fz.pos.x, p.z - fz.pos.z) < Math.hypot(p.x - hz0.pos.x, p.z - hz0.pos.z) ? fz
          : F.SZ.byId[kanSoft ? 'kannon' : !F.souFell ? 'kinome_sou' : rt.phase === 'fuku' ? 'kinome_fuku' : 'kinome_hon'], near = rt.player.u.alive && (Math.hypot(p.x - hz.pos.x, p.z - hz.pos.z) < 40 ||
          kanSoft && (F.C.kuruwa.kannon.test(p.x, p.z) || Math.hypot(p.x - GATE_KANNON.x, p.z - GATE_KANNON.z) < 30));   // 観音丸は郭が長く（南の木戸から真ん中まで六十m 余り）、木戸の口も入れる
        // 11/18 22:55 kinome 持ち主（act bot 2247：木戸が破れた直後、本人が木戸の口 (-3,-147) で木戸内の一揆勢に十九秒で百削られ倒れた。木戸内の郭の真ん中から六十m で、上の四十m に入らず四割が切れていた）→ 木戸内の段は木戸の三十m 内も入れる
        const souMouth = !F.souFell && souSoft && rt.player.u.alive && Math.hypot(p.x - GATE_KINOME.x, p.z - GATE_KINOME.z) < 30;
        for (const g of rt.army.groups) {
          if (g.team !== 1) continue;
          // 11/19 kinome 持ち主（act bot 0016 の失敗：副郭の段 311〜335秒に、先に逃げた観音丸の守兵・横腹の一手の残りが本人の一〜二m で斬りかかり、
          //   組の真ん中が副郭から遠いので四割が効かず、息の切れた本人が十秒余りで倒れた）→ 本人が郭の四十m 内なら、本人の十五m 内に一人でもいる組も四割に
          const c = g.count ? g.center() : null, by = c && (Math.hypot(c.x - hz.pos.x, c.z - hz.pos.z) < 45 || (kanSoft || souMouth) && Math.hypot(c.x - p.x, c.z - p.z) < 45 ||
            near && g.units.some((o) => o.alive && Math.abs(o.pos.x - p.x) < 15 && Math.abs(o.pos.z - p.z) < 15));
          // 11/19 06:45 kinome 持ち主（描く act bot 0631「歯ごたえがない＝三十五人を無傷で討った」）→ 本人の命が八割より多い間は七割、八割を割ったら四割（初めの一太刀は重く、倒れるほどは削らない）
          // 11/19 08:58 kinome 持ち主（act bot 0834・0845「ちょっと簡単すぎる。もっと強い奴と斬り合いたい」＝命百のまま二十八・二十九人）→ 八割より多い間は八割半・五割まで五割半・割ったら四割
          const hr = rt.player.u.hp / rt.player.u.maxHp, soft = hr > 0.8 ? 0.85 : hr > 0.5 ? 0.55 : 0.4;
          // 11/28 kinome 持ち主（act bot 0512 の失敗：副郭の口 (0,32) で脇差を抜いた弓衆に四秒で二十八・二十八・二十五・二十五を受けて倒れた）。
          //   ここで毎秒 dmgMultPlayer を置き直し、kinomeFukuClose の『脇差を抜いた弓衆は六割』が消えていた → 脇差を抜いた組は六割を掛けたまま
          if ((near || souMouth) && by) { if (!g._honSoft) { g._honSoft = true; g._honSoftWas = g.dmgMultPlayer; } g.dmgMultPlayer = (g.dmgMult ?? 1) * soft * (g._kfDraw ? 0.6 : 1); }
          else if ((!(near || souMouth) || !by) && g._honSoft) { g._honSoft = false; g.dmgMultPlayer = g._honSoftWas; }
        }
      }
      // 11/18 クラウド kinome-owner-1118g（砦攻め act bot 679秒の回・位置の記録）：副郭の弓衆が逃げ、味方が郭に入った後も、
      //   物見櫓の上の守り一人が郭の残りに数えられ、本人が曲がり角の印 (-1,38) で二百秒立つだけになった（櫓の上へは寄れない）。
      //   郭の地べたの守りが尽き、味方が押さえの人数に足りて二十秒たてば、櫓の守りは櫓を捨てて奥へ逃げる
      if (rt.def.key === 'kinome' && state && state.owner !== 'friend' && rt.t >= (F.perchAt || 0)) {
        F.perchAt = rt.t + 1;
        const perch = (g) => /物見櫓の守り|隅櫓の守り/.test(g?.name || '');
        let ground = 0, onTower = 0;
        for (const u of rt.army.units) {
          if (u.team !== 1 || !u.alive || u.isStruct || u.gone || u.fleeing || u.woundOut || u.downed || u.group?.routed ||
              u.group?.isReserve || u.group?._rsv || u.group?._far || u.group?.k826 || !state.test(u.pos.x, u.pos.z)) continue;
          // 12/12 クラウド kinome 持ち主（act bot --mobile 0312・0316-2 の二本とも副郭の段 369〜1080秒で時切れ・位置の記録：副郭の味方百一・敵の数え2＝物見櫓の守り二人だけ。
          //   12/11 に siege_zones.js が郭の数えから外した K826『塀の裏の城方の鉄砲衆』五人がここでは地べたの守りに数えられ、櫓を捨てる決まりが働かなかった）→ 同じく外す
          if (perch(u.group)) onTower++; else ground++;
        }
        // 12/20 02:15 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0201-kinome-4：副郭の弓衆が北の主郭の側 (1,150) へ退き、副郭の味方も北へ進んで
        //   押さえの人数に足りず、郭の残りは櫓の守り二人だけ＝この決まりも下の『押さえの人数を0に』（敵0 の時だけ）も働かず、本人が (0,37) に六百秒立って時切れ★★）
        //   → 副郭では地べたの守りが尽きれば、味方の数を問わず櫓の守りは櫓を捨てる（?k1220kpf=0 で前）
        if (onTower && !ground && (state.friends >= state.initialNeed || zoneId === 'kinome_fuku' && !/[?&]k1220kpf=0(&|$)/.test(globalThis.location?.search || ''))) {
          F.perchT = (F.perchZone === zoneId ? F.perchT || 0 : 0) + 1; F.perchZone = zoneId;
          // 11/18 14:45 kinome 持ち主（act bot 377秒）：弓衆が崩れた後、本人が曲がり角の印で二十秒、台詞も段も変わらなかった。
          //   地べたが尽きたらすぐ組頭が一声かけ、櫓の守りは八秒で櫓を捨てる
          if (F.perchT === 1 && !(F.perchSaid ||= {})[zoneId]) { F.perchSaid[zoneId] = true; rt.say('組頭', '地べたの敵は崩れたぞ。櫓の上は捨て置け、じきに逃げ出す', 3.2); }
          if (F.perchT >= 8) {
            F.perchT = 0;
            for (const g of rt.army.groups) {
              if (g.team !== 1 || g.routed || !perch(g) || !g.units.some((u) => u.alive && state.test(u.pos.x, u.pos.z))) continue;
              g.noRout = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0, z: 1 };
              for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.aiT = 0; }
            }
            rt.say('一揆の衆徒', '櫓も持たぬ！　捨てて奥へ退け！', 3);
          }
        } else F.perchT = 0;
        // 11/22 12:45 kinome 持ち主（act bot 1240 位置の記録 347〜449秒：副郭の守りが尽きた後、味方も本人も主郭の方へ進み、
        //   副郭の中の味方が0人で「三人そろわない」まま副郭が落ちず、本人が主郭の口 (-17,131) で百秒段が変わらなかった）
        //   → 副郭の地べたの守りが0のまま、副郭の味方が押さえの人数に足りない時が十秒続けば、押さえの人数を0にして先の郭の段へ進める
        if (zoneId === 'kinome_fuku' && !ground && !state.enemies && state.friends < state.need && rt.player.u.alive) {
          F.fukuBareT = (F.fukuBareT || 0) + 1;
          if (F.fukuBareT >= 10) state.need = state.initialNeed = 0;
        } else F.fukuBareT = 0;
        // 12/19 13:50 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1321-kinome-2 の時切れ・位置の記録：主郭の衆徒が 940秒に崩れて逃げた後、
        //   本人が主郭の旗 (1,148) に命百・敵0 で百四十秒立っても、主郭の中の味方が押さえの五人に足りず主郭が落ちないまま 1080秒の時切れ）
        //   → 副郭と同じく、主郭の段で主郭の地べたの守りと敵が0、本人が主郭の中にいて味方が押さえの人数に足りない時が十秒続けば、押さえの人数を0にする（?k1219khb=0 で前）
        const hs = F.SZ.byId.kinome_hon;
        if (!K1219KHB_OFF && zoneId === 'kinome_hon' && hs === state && !ground && !onTower && !state.enemies && state.friends < state.need && rt.player.u.alive &&
          F.C?.kuruwa?.kinome_hon?.test(p.x, p.z)) {
          F.honBareT = (F.honBareT || 0) + 1;
          if (F.honBareT >= 10) state.need = state.initialNeed = 0;
        } else F.honBareT = 0;
        // 11/19 01:55 kinome 持ち主（act bot 0140 位置の記録 82〜140秒：観音丸の守兵が一人だけ郭に残り（hold1）、味方は郭に足りているのに
        //   六十秒近く段が進まず、観音丸の段が百三十秒）→ 主郭より手前の郭で、地べたの守りが一人だけになり味方が押さえの人数に足りて十五秒たてば、
        //   残った一人も郭を捨てて奥へ逃げる（主郭は真敬の決まりがあるので外す）
        if (zoneId !== 'kinome_hon' && !onTower && ground === 1 && state.friends >= state.initialNeed) {
          F.lastT = (F.lastZone === zoneId ? F.lastT || 0 : 0) + 1; F.lastZone = zoneId;
          if (F.lastT >= 15) {
            F.lastT = 0;
            for (const u of rt.army.units) {
              if (u.team !== 1 || !u.alive || u.isStruct || u.fleeing || u.name || u.isTaisho || u.group?.isReserve || u.group?._rsv || u.group?._far || !state.test(u.pos.x, u.pos.z)) continue;
              u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
            }
          }
        } else F.lastT = 0;
      }
      if (rt.t >= (F.statusAt || 0)) {
        F.statusAt = rt.t + 0.5;
        // 曲がり角の印と人数札は半秒ごと。歩く兵の処理は毎コマ続ける。
        const roadEnd = !F.kannonFell ? IX(F.gateKannon.struct.alive ? -120 : -96)
          : !F.souFell ? IX(F.gateKinome.struct.alive ? -30 : -10)
            // 11/28 16:35 kinome 持ち主（信長の版 act bot 1624-kinome-4 位置の記録：主郭の段 429秒に本人が退きで副郭へ戻り、副郭が敵の物へ戻ると
            //   行き先のピンが副郭の口 (0,39) まで戻ったまま、本人は主郭の口 (0,97) に命百で六百秒立ち 1080秒の時切れ）→ 副郭が一度落ちたら、ピンは主郭まで送る
            : !F.fukuFell && F.SZ.byId.kinome_fuku.owner !== ZONE_STATE.FRIEND ? IX(8) : ROAD.length - 1;
        // 今いる道の区間へ投影し、曲がり角を外側から越えた時も先の印へ送る。
        // 越前の案内だけ、確保した郭より手前の折れ目を行き先に戻さない。
        // 使番と実際の移動経路は、退避できる従来の本道を使う。
        runnerProject(ROAD, p, RUNNER_FROM, null, null,
          Math.min(this.roadGuideStart?.(rt) || 0, roadEnd - 1),
          this.boundRoadGuide ? roadEnd : ROAD.length - 1);
        // 退いたら、以前の前線の印ではなく、今いる折れ目から戻す。
        const roadI0 = F.roadI;
        if (Number.isFinite(RUNNER_FROM.d)) F.roadI = Math.min(roadEnd, Math.floor(RUNNER_FROM.s) + 1);
        // 11/28 12:50 UTC クラウド越前の持ち主（act bot 信長の版 113〜128秒 kannon・位置の記録）：曲がり角 (143,-627) を抜けた辺りで、
        //   投影が一つ前の区間へ戻ると印が (0,-583) と (143,-627) を行き来し、本人が角の回りを往復して「着いても六秒なにも起きない」。
        //   抜けた角から十八m 内にいる間は、印を一つ前へ戻さない（それより退いた時は今まで通り戻す）。越前だけ。
        if (rt.def.key === 'echizen' && F.roadI < roadI0 && roadI0 > 0 && Math.hypot(p.x - ROAD[roadI0 - 1][0], p.z - ROAD[roadI0 - 1][1]) < 18) F.roadI = roadI0;
        while (F.roadI < roadEnd && (Math.hypot(p.x - ROAD[F.roadI][0], p.z - ROAD[F.roadI][1]) < 10 ||
          RUNNER_FROM.d < 14 && RUNNER_FROM.s >= F.roadI)) F.roadI++;
        if (F.roadI > roadI0 && F.roadI < roadEnd && rt.t - (F.bendSayT ?? -99) > 8) { F.bendSayT = rt.t; rt.say('足軽', '曲がり角を抜けたぞ。次の折れまで続け！', 3); }
        F.roadPoint.x = ROAD[F.roadI][0]; F.roadPoint.z = ROAD[F.roadI][1];
        // 11/18 15:45 kinome 持ち主（act bot 1535 の時切れ）：本道の最後の点は主郭の北の外（主郭の奥へ三十五m 抜ける）にあり、主郭の段で
        //   本人がそこで三百秒立ち、主郭の中に入らないので勝ちにならなかった。主郭が味方の物になるまでは、最後の印を主郭の中に置く
        const honZ = F.SZ.byId.kinome_hon, honP = F.C?.kuruwa?.kinome_hon?.centroid;
        if (honP && F.roadI === ROAD.length - 1 && F.souFell && honZ.owner !== ZONE_STATE.FRIEND) { F.roadPoint.x = honP.x; F.roadPoint.z = honP.z; }
        // 11/29 04:40 kinome 持ち主（act bot 0418-kinome-2 199秒『着いても六秒なにも起きない』・位置の記録 0441 四本）：木戸が破れた後も木戸内の郭に
        //   守り十五〜二十七人が残るのに、本道の印は郭の八十m 先 (0,-49) にあり、本人が斬り合いを抜けて印へ駆け、着いても段が変わらず (0,-86) で立った。
        //   （郭の真ん中 (0,-88) へ印を置いても、守りは木戸の口 (-5,-130) に固まり、本人が真ん中で二十秒立った）
        //   木戸が破れ木戸内の郭に敵が残る間は本道の印を消し、赤い『木の芽峠城の守り』の印だけにする（郭が落ちれば今まで通り先の折れ目へ）
        F.roadHide = F.kannonFell && !F.souFell && !F.gateKinome?.struct?.alive && F.SZ.byId.kinome_sou.enemies > 0 && F.roadI === roadEnd ||
          rt.def.key === 'kinome' && rt.phase === 'fuku' && !F.fukuFell && F.SZ.byId.kinome_fuku.enemies > 0 && !!rt.markers?.some?.((m) => m.id === 'fuku') ||
          rt.def.key === 'kinome' && rt.phase === 'hon' && !!F.d.kinomeHon?.real?.count && !F.d.kinomeHon.real.routed && !!rt.markers?.some?.((m) => m.id === 'hon');
        for (const note of F.mapNotes) {
          if (note.id) {
            const z = F.SZ.byId[note.id];
            note.text = `${note.name}：${!sightRef(rt, z, z.pos) ? '今の守りは未確認' : z.enemies > 0 ? `敵の守り${z.enemies}人` : z.owner === ZONE_STATE.FRIEND ? '味方が確保' : '確保前'}`;
          } else {
            const b = note.butai;
            const route = b._route, dst = route?.[route.length - 1];
            const target = dst ? Math.hypot(dst[0] - BRANCH_EAST_GO[BRANCH_EAST_GO.length - 1][0], dst[1] - BRANCH_EAST_GO[BRANCH_EAST_GO.length - 1][1]) < 10 ? '東の城へ' : Math.hypot(dst[0] - BRANCH_WEST_GO[BRANCH_WEST_GO.length - 1][0], dst[1] - BRANCH_WEST_GO[BRANCH_WEST_GO.length - 1][1]) < 10 ? '西の城へ' : !F.kannonFell ? '観音丸へ' : '本道の奥へ' : '今の持ち場を守る';
            note.text = `${note.name}：${!active(b) ? '列が崩れた' : b.cmd.id === 'hold' ? !F.kannonFell ? '木戸が開くまで下知を待つ' : '先の組が分かれ道を抜けるまで下知を待つ' : target}`;
          }
        }
        const gate = !F.kannonFell ? F.gateKannon : !F.souFell ? F.gateKinome : null;
        let gateStatus = '本道を進み、竹束の陰から木戸を破れ';
        const roadSegment = Math.min(ROAD.length - 2, Math.floor(RUNNER_FROM.s));
        const roadAt = ROAD_METERS[roadSegment] + (ROAD_METERS[roadSegment + 1] - ROAD_METERS[roadSegment]) * (RUNNER_FROM.s - roadSegment);
        const remaining = Math.ceil(Math.max(0, ROAD_METERS[roadEnd] - roadAt) + RUNNER_FROM.d);
        const bendDistance = Math.ceil(Math.hypot(p.x - F.roadPoint.x, p.z - F.roadPoint.z));
        if (gate?.struct.alive && sightRef(rt, gate.struct, { x: (gate.struct.seg[0] + gate.struct.seg[2]) / 2, z: (gate.struct.seg[1] + gate.struct.seg[3]) / 2 })) {
          let hitters = 0;
          for (const b of F.attackers) for (const u of b.real?.units || []) if (u.alive && !u.fleeing && !u.woundOut && (u.target === gate.struct || u.atk?.target === gate.struct)) hitters++;
          gateStatus = `木戸の強さ ${Math.ceil(100 * gate.struct.hp / gate.struct.maxHp)}％。${hitters ? `打ち手${hitters}人を守れ` : '打ち手を門前へ集めよ'}`;
        }
        if (!F.kannonFell && F.waiting.some((b) => active(b) && b.cmd.id === 'hold')) gateStatus += '。別手は木戸が開くまで下知を待つ';
        rt.objProgress('main', rt.player.u.hp < rt.player.u.maxHp * 0.5 && !rt.army.nearestEnemy(rt.player.u, 25, (o) => !o.fleeing && !o.noTarget && !o.isStruct)
          ? `${rt.player.bandaged ? '血は止まった' : '味方の後ろで止まり、血を止めよ'}。本道の印から、先手と${!F.kannonFell ? '観音丸の木戸' : !F.souFell ? '次の木戸' : '奥の曲輪'}へ`
          : state.honmaru && state.owner === ZONE_STATE.FRIEND
          ? '味方が主郭を押さえた。本道の印をたどり、中へ入れ'
          : gate?.struct.alive ? remaining > 30 ? `${!F.kannonFell ? '観音丸' : '木の芽峠城'}の木戸まで あと${remaining}歩。次の道の印まで${bendDistance}歩` : gateStatus
          : !sightRef(rt, state, state.pos) ? '組とともに、木戸を通って郭の中へ'
          : state.enemies > 0 ? `${state.name}に敵が残る。味方と押し返せ`
          : state.friends < state.need ? `${state.name}へ味方を集めよ（${state.friends}／${state.need}人）`
          : `${state.name}を守る あと${Math.max(0, Math.ceil(state.hold - state.holdT))}秒`);
      }
      if (rt.t >= F.progressAt) {
        F.progressAt = rt.t + 35;
        const gate = !F.kannonFell ? F.gateKannon : !F.souFell ? F.gateKinome : null;
        const zone = F.C.kuruwa[!F.kannonFell ? 'kannon' : !F.souFell ? 'kinome_sou' : 'kinome_hon'];
        if (gate && gate.struct.alive) {
          const hint = F.kannonFell ? 'kinome' : 'kannon';
          if (F.gateHint !== hint && Math.hypot(rt.player.u.pos.x - (gate.struct.seg[0] + gate.struct.seg[2]) / 2, rt.player.u.pos.z - (gate.struct.seg[1] + gate.struct.seg[3]) / 2) < 30) { F.gateHint = hint; rt.say('組頭', '木戸を打つ者を守れ。矢玉は構えで防げぬ。竹束の陰へ！', 4); }
        } else {
          const hint = !F.kannonFell ? 'kannon' : !F.souFell ? 'sou' : 'hon';
          if (F.entryHint !== hint && sightRef(rt, zone, zone.centroid)) { F.entryHint = hint; rt.say('組頭', '組を離れるな。木戸を通り、槍をそろえて中へ続け！', 4); }
        }
      }
    }
    if (F.step >= 1 && !F.lineWarned && (!active(F.ake) || F.ake.aliveNominal() < F.ake.nominal * 0.4)) {
      F.lineWarned = true;
      rt.say('組頭', '先手が危うい！　組を後備えのそばへ戻せ。両方崩れれば攻めは続けられぬ', 4);
    }
    // 時計では負けない。先手と後備えが実際に崩れたら退く。
    if (F.step >= 1 && !active(F.ake) && !active(F.reserve)) this.lose(rt);
  },

  onKill(rt, v) {
    const F = rt.flags;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (g.team !== 1 || !g.name || !sightRef(rt, g, g.anchor) || rt.t - (F.routSaidT ?? -99) < 8) return;
    // 同じ隊が立て直してはまた崩れる。名は一度だけ言う（見回り 10/2：同じ台詞が十数回）
    F.routSaid = F.routSaid || {}; if (F.routSaid[g.name]) return; F.routSaid[g.name] = 1;
    F.routSaidT = rt.t;
    rt.say('足軽', `${String(g.name).replace(/（[^）]*）/g, '')}が崩れた`, 2.5);
  },
};

// この地図にいる峠口の後詰だけを描く。海側の別手は解説に残す。
function DA_SUGITSU(rt) {
  const W = rt.world;
  // 峠口の後詰。信長の敦賀本陣をこの近距離に置いたものではない。
  rt.flags.jinHq = W.addDistantArmy({ team: 0, flag: 'oda', mon: 'oda', x: KX(6), z: KZ(-214), w: 22, d: 26, count: 260, facing: 0, armor: 0x2a2622, flagTex: flagTexture('oda'), seed: 15922, host: false });
  // 遠景の中心を借りる。描画の入れ物の原点と取り違えず、兵は増やさない。
  for (const key of ['jinHq']) {
    const light = rt.flags[key], a = light.army, pos = { x: a.cx, z: a.cz };
    rt.flags[key] = {
      light,
      get pos() { pos.x = a.cx + a.off.x; pos.z = a.cz + a.off.z; return pos; },
      get routedL() { return !!a.rout; },
    };
  }

}

kinome.force = (rt) => {
  const F = rt.flags;
  const a = (F.attackers || []).reduce((s, b) => s + (active(b) ? b.aliveNominal() : 0), 0);
  const b = (F.defenders || []).reduce((s, b) => s + (active(b) ? b.aliveNominal() : 0), 0);
  return { a, a0: F.attackTotal || 1, b, b0: F.defendTotal || 1 };
};
kinome.sides = { a: { name: '織田の先手（峠口）', mon: 'oda' }, b: { name: '越前一向一揆・木の芽峠の城塞群', mon: 'namu' } };
kinome.k780Foe = '越前一向一揆';   // 終の逆寄せの任務の一行を携帯の札に収まる短さに（k780_jikan.js foeName）
// 12/26 01:55 UTC クラウド kinome 持ち主（K1497 kaito 12/25「チェックマークが頻繁に現れると簡単すぎる」：act bot 0135 の任務の流れで〔済〕が九つ。
//   木戸を破る札と、破れた後の『〇〇へ入り、守兵を打ち破る』が別の札で、木戸ひとつに〔済〕が二つ出ていた）
//   → 一つの郭の木戸を破り内の守兵を討つまでを一行にまとめる（木ノ芽峠だけ・越前は写した定義でも外す・?k1226kmg=0 で前）
const K1226KMG_OFF = typeof location !== 'undefined' && /[?&]k1226kmg=0(&|$)/.test(location.search);
//   （残りの段の札も一つずつの組にして、札が替わる度に前の行を〔済〕で閉じる＝右上は一行のまま）
const KINOME_MGROUPS = [
  [/門の外の小勢を、味方と打ち破る/, '門の外の小勢を、味方と打ち破る'],
  [/観音丸の木戸を破れ|観音丸へ入り、守兵を打ち破る/, '観音丸の木戸を破り、守兵を打ち破る'],
  [/木ノ芽峠城の木戸を破れ|木戸を通り、味方と木戸の内の守兵を打ち破る/, '木ノ芽峠城の木戸を破り、内の守兵を打ち破る'],
  [/奥の曲輪の弓衆を、味方と打ち破る/, '奥の曲輪の弓衆を、味方と打ち破る'],
  [/主郭へ入り、残る守兵を打ち破る/, '主郭へ入り、残る守兵を打ち破る'],
];
// 12/26 04:30 UTC クラウド kinome 持ち主（K1497 の続き）：act bot 0421 で始めの段『門の外の小勢』の〔済〕が三十秒・本人の討1、
//   奥の曲輪の弓衆の〔済〕が三十八秒で出た（骨を折らずに印が出る易しい段が二つ）
//   → 門の外の小勢は観音丸の行へ、奥の曲輪の弓衆は主郭の行へまとめる（段の〔済〕は三つ＋侍大将・?k1226kmg2=0 で前）
const K1226KMG2_OFF = typeof location !== 'undefined' && /[?&]k1226kmg2=0(&|$)/.test(location.search);
const KINOME_MGROUPS2 = [
  [/門の外の小勢を、味方と打ち破る|観音丸の木戸を破れ|観音丸へ入り、守兵を打ち破る/, '門の外の小勢を払い、観音丸の守兵を打ち破る'],
  [/木ノ芽峠城の木戸を破れ|木戸を通り、味方と木戸の内の守兵を打ち破る/, '木ノ芽峠城の木戸を破り、内の守兵を打ち破る'],
  [/奥の曲輪の弓衆を、味方と打ち破る|主郭へ入り、残る守兵を打ち破る/, '奥の曲輪の弓衆と、主郭の守兵を打ち破る'],
];
Object.defineProperty(kinome, 'missionGroups', { enumerable: true, configurable: true, get() { return !K1226KMG_OFF && this.key === 'kinome' ? (K1226KMG2_OFF ? KINOME_MGROUPS : KINOME_MGROUPS2) : undefined; } });
kinome.famous = []; // 未確認の杉浦玄任を峠の将にしない。阿波賀三郎は鉢伏の手に置く。
kinome.date = () => '天正三年八月十五日頃　秋・風雨　もしも';
kinome.history = '信長公記巻八では八月十五日の風雨の中で諸口から進み、明智光秀・羽柴秀吉は海側の円強寺・若林の城を破った。その夜、府中龍門寺への侵入と放火を受け、木の芽峠・鉢伏などの守兵は府中へ退いた。信長は敦賀におり、翌十六日に一万余を率いて峠を越えた。木の芽峠の守りは石田の西光寺、鉢伏は専修寺・阿波賀兄弟と記す。県史の別史料による木の芽峠の下間筑後軍という記述とは区別する。この戦は、峠口の先手が正面から仕寄りを進めたら、という補いである。名の分からない組頭の下知に従い、主郭の確保を目指す。総大将で遊ぶ場合の信長の峠口への出陣も仮定。兵数はこの持ち場の仮の数で、全軍三万余ではない。観音丸を峠道の西へ寄せ、木の芽峠城の三つの守り場に十三の平場を補った。小郭の区画割り、土塁・柵・木戸・物見の高さ、番所・堂・僧坊・蔵の配置と板葺き、門脇の留め石と段、麓の里と谷川は推定。四城の距離と登りを縮めており、実測の縄張りを完全に写したものではない。道・郭・会話・雨量・攻め順は復元。峠の守りが退いた後も掃討が続き、多くの人が殺されたという史実を、この局地の勝ちで終わったことにはしない。';
kinome.rts = true;   // 侍大将以上は上空の指揮（rtsCanCommand の身分の縛りは rts.js 側）
// 12/19 12:35 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1222-kinome：観音丸の段、本人が 52秒に一人で木戸へ着き、
//   守兵の一太刀 25・35 と続いて 91秒に倒れた★★）。09:20 の『一人の間は一太刀を二十まで』（kinomeKannonCalm の dmgMultPlayer 0.4）は、
//   共通の刃の床（player_hurt.js・群の倍は半分までしか床を軽くしない）で二十五に戻っていた → 観音丸で一人の間だけ床の下限を 0.4 に（狙いどおり二十）。?k1219kfl=0 で前
const K1219KFL_OFF = typeof location !== 'undefined' && /[?&]k1219kfl=0(&|$)/.test(location.search);
kinome.floorGmMin = (rt) => (!K1219KFL_OFF && rt.flags?.kannonAlone && rt.phase === 'kannon' && !rt.flags.kannonFell ? 0.4 : undefined);

// 軍議（gungi.js）：四つの城のどれから崩すかの三択（既定＝観音丸城を落としてから東西へ別働を放つ）
kinome.gungi = (rt) => {
  const F = rt.flags;
  if (!rt.G.lord) return null;
  const G = {
    center: { x: KX(0), z: KZ(-140) }, dist: 110,
    units: [{ id: 'plan', name: '織田の先手（峠口）', group: () => F.ake && F.ake.real, nominal: () => (F.ake ? F.ake.aliveNominal() : 0) }],
    routes: [
      { id: 'kinome_first', name: '観音丸城を落とした後、後備えで木の芽峠城を押す' },
      { id: 'saikoji_first', name: '観音丸城を落とした後、後備えで東の尾根（西光寺丸城）を衝く' },
      { id: 'hachibuse_first', name: '観音丸城を落とした後、後備えで西（鉢伏城）の高みを押さえる' },
    ],
    default: { plan: 'kinome_first' },
    enemy: [
      { name: '観音丸城・木の芽峠城', known: false },
      { name: '西光寺丸城・鉢伏城', known: false },
      { name: '東の尾根・森が深い', known: false },
    ],
    onStart: (assign) => kinome.onGungiStart(rt, assign),
  };
  const auto = window.__kinomeStrategy || (/[?&]bot/.test(location.search) ? 'kinome_first' : null);
  if (auto) { kinome.onGungiStart(rt, { plan: auto }); return null; }
  return G;
};
kinome.onGungiStart = (rt, assign) => { rt.flags.strategy = (assign && assign.plan) || 'kinome_first'; };

// 退避の一歩と回避にも木・岩・建物の当たりを使う。地形だけでは塞がった道脇へ退き続ける。
kinome.botRetreatStepAllowed = (b, step) => {
  if (kinomeRunnerField(b.army).blocked(step.x, step.z)) return false;
  if (b.def.key !== 'kinome') return true;
  // 11/28 09:30 kinome 持ち主（act bot 0914-kinome・携帯の見なし：副郭の段 305秒に息四で『避』に入った本人が副郭の口 (-1,82) から北へ退き、
  //   まだ守兵三十六人の立つ主郭 (-5,133) へ入り込んで十八秒で命九十九→三十二、376秒で倒れた）
  //   → 主郭を取る前（副郭の段まで）は、退きの一歩を主郭の郭の内へ踏み込ませない
  const F = b.flags;
  if (!F.fukuFell && F.C?.kuruwa?.kinome_hon?.test(step.x, step.z) && !F.C.kuruwa.kinome_hon.test(b.player.u.pos.x, b.player.u.pos.z)) return false;
  // 追手から逃げて道の無い山中や地図の端まで走り続けない。曲輪の中では横へも退ける。
  if (b.flags.SZ) for (const zone of b.flags.SZ.zones) if (zone.test(step.x, step.z)) return true;
  const d = nearestRoadDist(step.x, step.z);
  if (d <= 14) return true;
  // 押し出されて道を外れた時は、道へ戻る一歩を残す。
  const p = b.player.u.pos;
  return d < nearestRoadDist(p.x, p.z);
};

// 素直な遊び手：敵へ向かって戦い、無ければ明智の手の中ほどへ
// 安全な味方の後ろへ退く。半秒ごとの探索で、道と入れ物を使い回す。
kinome.botTreatmentPoint = (b) => {
  const u = b.player.u, F = b.flags;
  const back = F.treatmentBack || (F.treatmentBack = { x: 0, z: 0, at: -1, found: false });
  if (back.at > b.t) return back.found ? back : null;
  back.at = b.t + 0.5;
  // 供が後から付いて来ても、止まる場所を引きずって退き続けない。
  if (back.found && back.mate?.alive && !back.mate.fleeing && !back.mate.woundOut &&
      Math.hypot(back.mate.pos.x - back.x, back.mate.pos.z - back.z) < 5) {
    let safe = true;
    for (const o of b.army.units) {
      if (!o.alive || o.team === u.team || o.fleeing || o.noTarget || o.civ || o.isStruct || o.type === 'dummy' || o.type === 'porter') continue;
      if (Math.hypot(o.pos.x - back.x, o.pos.z - back.z) < 14) { safe = false; break; }
    }
    if (safe) return back;
  }
  back.found = false;
  let best = Infinity;
  for (const mate of b.army.units) {
    if (mate === u || !mate.alive || mate.team !== u.team || mate.fleeing || mate.noTarget || mate.civ ||
        mate.isStruct || mate.farSim || mate.woundOut || mate.rearWound || mate.group?.routed ||
        mate.stagger > 0 || mate.hp < mate.maxHp * 0.35 || mate.type === 'porter' || mate.type === 'dummy' ||
        Math.hypot(mate.pos.x - u.pos.x, mate.pos.z - u.pos.z) > 24) continue;
    let foe = null, nearest = Infinity;
    for (const o of b.army.units) {
      if (!o.alive || o.team === u.team || o.fleeing || o.noTarget || o.civ || o.isStruct || o.type === 'dummy' || o.type === 'porter') continue;
      const d = (o.pos.x - mate.pos.x) ** 2 + (o.pos.z - mate.pos.z) ** 2;
      if (d < nearest) { nearest = d; foe = o; }
    }
    const dx = foe ? mate.pos.x - foe.pos.x : -Math.sin(mate.heading);
    const dz = foe ? mate.pos.z - foe.pos.z : -Math.cos(mate.heading);
    const len = Math.hypot(dx, dz) || 1;
    RUNNER_TEST.x = mate.pos.x + dx / len * 3;
    RUNNER_TEST.z = mate.pos.z + dz / len * 3;
    let safe = true;
    for (const o of b.army.units) {
      if (!o.alive || o.team === u.team || o.fleeing || o.noTarget || o.civ || o.isStruct || o.type === 'dummy' || o.type === 'porter') continue;
      if (Math.hypot(o.pos.x - RUNNER_TEST.x, o.pos.z - RUNNER_TEST.z) < 14) { safe = false; break; }
    }
    const d = Math.hypot(u.pos.x - RUNNER_TEST.x, u.pos.z - RUNNER_TEST.z);
    if (!safe || d >= best || !runnerClear(b.army, u, mate.pos, RUNNER_TEST)) continue;
    best = d; back.x = RUNNER_TEST.x; back.z = RUNNER_TEST.z; back.mate = mate; back.found = true;
  }
  return back.found ? back : null;
};

// 11/19 kinome 持ち主（act bot 0216〜0233 の七回すべて：観音丸の段 75〜80秒で本人の討ち取り0〜2。位置の記録 0233 で、木戸が破れた後
//   本人は木戸の口 (0,-580) に命百のまま四十五秒立ち、五歩内の守兵十三〜二十人に「囲まれた」と退こうとして、狭い口で一歩も動けずにいた）
//   → 観音丸の木戸が破れてから観音丸を取るまで、命が六割より多い間は木戸の口と郭の中で退かずに受けて立つ（高遠・鳶ヶ巣山の botDuel と同じ口）
// 11/19 06:20 kinome 持ち主（位置の記録 0516・0550：木ノ芽峠城の木戸が破れた直後 165〜212秒に bot が「避」で木戸の西 (-48,-144) へ四十八m 退き、
//   命百・息百のまま十〜三十五秒立った＝木戸の段が一番長い訳）→ 木戸内の段も同じく、木戸が破れてから木戸内を取るまで、
//   命が六割より多い間は木戸の口と木戸内で退かずに受けて立つ
const K1220KFN_OFF = typeof location !== 'undefined' && /[?&]k1220kfn=0(&|$)/.test(location.search);
const K1219KFD_OFF = typeof location !== 'undefined' && /[?&]k1219kfd=0(&|$)/.test(location.search);
const K1219KWD_OFF = typeof location !== 'undefined' && /[?&]k1219kwd=0(&|$)/.test(location.search);
const K1224KHD_OFF = typeof location !== 'undefined' && /[?&]k1224khd=0(&|$)/.test(location.search);
const K1224KWF_OFF = typeof location !== 'undefined' && /[?&]k1224kwf=0(&|$)/.test(location.search);
// 12/19 22:30 UTC クラウド kinome 持ち主（位置の記録 2146-kinome：終の逆寄せで本人が新手に寄られて『避』に入り、息 34→7 のまま六十秒駆け続けて
//   主郭の北東の隅 (34,203) へ流れ、そこへ次の波が湧いて命二割を割り『退』の締め＝十二分に届かない）
//   → 逆寄せの間に退く時は（息が戻っても主郭の北西の隅 (-31,194) へ流れて命二割を割った＝2221 の位置の記録）、一番近い味方でなく、主郭の中ほどの味方の厚い所（主郭の真ん中から二十五m 内で十m 内の味方が一番多い者の脇）へ退く（bot だけ・?k1219krw=0 で前）
const K1223KHR_OFF = typeof location !== 'undefined' && /[?&]k1223khr=0(&|$)/.test(location.search);
const K1219KRW_OFF = typeof location !== 'undefined' && /[?&]k1219krw=0(&|$)/.test(location.search);
kinome.botRetreatWay = (b, back) => {
  const dflt = b.world.def.moveWay ? b.world.def.moveWay(b.army, b.player.u, back) : back;
  const wj = b._k780j, p = b.player, u = p.u, c = b.flags.C?.kuruwa?.kinome_hon?.centroid;
  // 12/23 08:40 UTC クラウド kinome 持ち主（07:00 の［未］：0616〜0652 の主郭の段で本人が『避』のまま主郭の北西の隅 (-23,193) へ流れ、
  //   速0 で五十秒囲まれて倒れた）→ 主郭の段（副郭を取った後・逆寄せの前）に主郭の中で退く時は、隅でなく主郭の口（南）から二十m 内の
  //   主郭の内の味方の厚い所へ（主郭の外へ出て西光寺の衆徒と長く打ち合わない・bot だけ・?k1223khr=0 で前）
  const F = b.flags, honK = b.flags.C?.kuruwa?.kinome_hon;
  const honStage = !K1223KHR_OFF && b.def.key === 'kinome' && F.fukuFell && !F.ending && !(wj && !wj.done && wj.wave?.g) && honK && honK.test(u.pos.x, u.pos.z);
  if (!honStage && (K1219KRW_OFF || b.def.key !== 'kinome' || !wj || wj.done || !wj.wave?.g || !c)) return dflt;
  if ((b._kRwT || 0) > b.t && b._kRw) return b._kRw;
  let ctr = c;
  if (honStage) { const g = KINOME_GAP.hon; ctr = { x: g[0], z: g[1] }; }
  const mates = [];
  for (const o of b.army.units) {
    if (o === u || !o.alive || o.team !== u.team || o.fleeing || o.isStruct || o.noTarget || o.type === 'porter' || o.woundOut || o.downed) continue;
    if (Math.hypot(o.pos.x - ctr.x, o.pos.z - ctr.z) < (honStage ? 20 : 25) && (!honStage || honK.test(o.pos.x, o.pos.z))) mates.push(o);
  }
  let best = null, bn = 2;
  for (const o of mates) {
    let n = 0;
    for (const q of mates) if (Math.abs(q.pos.x - o.pos.x) < 10 && Math.abs(q.pos.z - o.pos.z) < 10) n++;
    if (n > bn || (n === bn && best && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < Math.hypot(best.pos.x - u.pos.x, best.pos.z - u.pos.z))) { bn = n; best = o; }
  }
  const t = best ? best.pos : honStage ? c || ctr : ctr;
  if (Math.hypot(t.x - u.pos.x, t.z - u.pos.z) < 5) return dflt;
  try { if (b.army.wallBetween(u.pos, -1, t)) return dflt; } catch (e) { return dflt; }
  b._kRw = { x: t.x, z: t.z }; b._kRwT = b.t + 1.5;
  return b._kRw;
};
// 12/19 23:45 UTC クラウド kinome 持ち主（22:50 の［未］の続き：逆寄せの『避』の間、共通の退きは駆け足のまま（player.js：駆ける間は息が減り続け、staDelay が
//   切れず戻らない）＝息 3〜15 のまま百秒戻らず隅へ流れて命二割を割った）→ 逆寄せの間、息が五割を割り、命が四割より多く、囲まれていなければ、
//   刃が届く寸前でない限り歩いて間合いを外す（伏見の botWalkRetreat と同じ口・歩けば息が戻る・bot だけ・?k1219kwk=0 で前）
const K1219KWK_OFF = typeof location !== 'undefined' && /[?&]k1219kwk=0(&|$)/.test(location.search);
kinome.botWalkRetreat = (b) => {
  const wj = b._k780j, p = b.player, u = p?.u;
  if (K1219KWK_OFF || b.def.key !== 'kinome' || !wj || wj.done || !wj.wave?.g || !u) return false;
  return !u.mobbed && u.hp > u.maxHp * 0.4 && p.sta < p.maxSta * 0.5;
};
const K1220KBW_OFF = typeof location !== 'undefined' && /[?&]k1220kbw=0(&|$)/.test(location.search);
kinome.botDuel = (b) => {
  const F = b.flags, u = b.player.u;
  // 12/24 11:55 UTC クラウド kinome 持ち主（12/24 04:55 の［未］：逆寄せの『避』で本人が主郭の西の際に速0・命は下限二割六分のまま四十〜百秒討0 で立った。
  //   訳＝命の下限（k780HoldTick・十二分まで）で命が二割六分に留まると、共通の退き（survive）は深手と見て退き続け、打ち返しも止める。
  //   際へ押し付けられて十六方向とも塞がると一歩も動けず、打ちもしない）
  //   → 十二分までの逆寄せで命が下限に留まり、四秒続けて一m も動けない間は、退かずに受けて立つ（'hard'＝下限が命を守る間だけ・bot だけ・?k1224khd=0 で前）
  const wj0 = b._k780j;
  if (!K1224KHD_OFF && b.def.key === 'kinome' && wj0 && !wj0.done && wj0.wave?.g && (b.t || 0) < 715 && u.hp <= u.maxHp * 0.3) {
    const S = b._kHd || (b._kHd = { x: u.pos.x, z: u.pos.z, t: b.t, until: -1 });
    if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 1) { S.x = u.pos.x; S.z = u.pos.z; S.t = b.t; }
    else if (b.t - S.t > 4) S.until = b.t + 6;
    if (S.until > b.t) return 'hard';
  }
  // 12/24 15:45 UTC クラウド kinome 持ち主（act bot 描かず --mobile 1530 の三本とも、終の逆寄せの最後の百七十〜三百二十秒が本人の討ち取り0：
  //   命百でも本人を狙う波の兵が六m 内に三人いれば『避』に入り、二十〜五十の新手の間を駆け回って息 4〜18 のまま戻らず、打たずに締めまで立った）
  //   → 十一分半までの逆寄せは命の下限（二割六分・k780HoldTick）が倒れを防ぐので、息が三割より多ければ命に関わらず受けて立つ
  //   （息が三割を割れば今まで通り歩いて退いて整える・本人を狙う数の上限は k780WaveTick のまま・bot だけ・?k1224kwf=0 で前）
  if (!K1224KWF_OFF && b.def.key === 'kinome' && wj0 && !wj0.done && wj0.wave?.g && (b.t || 0) < 690 && b.player.maxSta && b.player.sta > b.player.maxSta * 0.3) return true;
  if (b.def.key !== 'kinome' || u.hp <= u.maxHp * 0.6) return false;
  if (!F.kannonFell) {
    const g = F.gateKannon?.struct;
    if (!g || g.alive) return false;
    // 12/19 18:55 UTC クラウド kinome 持ち主（act bot 1830・1833：始めの段の直しで本人が二十秒早く観音丸へ着き、破れた木戸の内で守兵二十余りと受け続け、
    //   息が一割を割ってから避けに移り 68・72秒に倒れた）→ 観音丸の段で受けて立つのは息が三割より多い間だけ（息が尽きる前に退いて整える・bot だけ）
    if (!K1219KBR_OFF && b.player.maxSta && b.player.sta < b.player.maxSta * 0.3) return false;
    return !!F.C?.kuruwa.kannon?.test(u.pos.x, u.pos.z) || Math.hypot(u.pos.x - GATE_KANNON.x, u.pos.z - GATE_KANNON.z) < 10;
  }
  // 11/28 kinome 持ち主（act bot 0723-kinome-3・信長で出陣：副郭の段で共通の退き（survive）が先の味方を追い、
  //   本人が副郭を北へ抜けて主郭のさらに北 (-30,203) で命百のまま七百秒・1080秒の時切れ）
  //   → 副郭の段で本人が副郭の北の口より二十m 北にいる間は、命が六割より多ければ退かず、戦の頭で副郭の道の点へ戻す
  // 12/19 16:30 UTC クラウド kinome 持ち主（act bot 1616 の三本で終の逆寄せの本人の討ち取り 0・5・5：新手が寄ると命百・息百でも『避』に入り、
  //   周りの二十余りを『囲まれた』と数えて駆け回り息が尽きた）→ 逆寄せの間、命が七割より多く、本人を狙う波の兵が六m 内に二人までなら退かずに打ち合う（?k1219kwd=0 で前）
  const wj = b._k780j;
  if (!K1219KWD_OFF && wj && !wj.done && wj.wave?.g && u.hp > u.maxHp * 0.7) {
    let n = 0;
    for (const o of wj.wave.g.units) if (o.alive && !o.fleeing && o.target === u && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 6) n++;
    if (n <= 2) return true;
  }
  if (F.souFell && !F.fukuFell) {
    const fn = KINOME_GAP.fuku;
    // 12/19 16:20 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1606・1611 の五本とも副郭の段の本人の討ち取り 0〜1：位置の記録で、
    //   本人は副郭へ入るとすぐ命百・息四〜六割のまま『避』に入り（脇差を抜いた弓衆十余りを『囲まれた・一人きり』と数える共通の退き）、駆け回って息が尽きた）
    //   → 副郭の中では、命が六割より多い間は退かずに弓衆と打ち合う（観音丸・木戸内と同じ口・?k1219kfd=0 で前）
    if (!K1219KFD_OFF && F.C?.kuruwa?.kinome_fuku?.test(u.pos.x, u.pos.z)) return true;
    // 12/20 00:05 UTC クラウド kinome 持ち主（act bot 2358-kinome-3：副郭の北 (-13,89)＝北の口から二十m の内に命百・息百・速0・『避』のまま六百五十秒立ち、
    //   副郭に残る弓衆二人が討たれず 1080秒の時切れ）→ 北の口より四m 北から同じ決まり（退かず道の点へ戻す・?k1220kfn=0 で前）
    return !!fn && u.pos.z > fn[1] + (K1220KFN_OFF ? 20 : 4);
  }
  const k = F.gateKinome?.struct;
  if (F.souFell || !k || k.alive) return false;
  // 11/28 22:30 kinome 持ち主（信長の版 act bot 2214-kinome：木戸内の段 172〜190秒、本人が木戸内 (-11,-134) で命六割まで受けて立ち、
  //   囲まれてから『避』に移ったが十六方向とも塞がって一歩も動けず、十一秒で命六十九→〇で倒れた）
  //   → 囲まれたら受けて立つのをやめ、まだ動ける内に退く
  //   22:50（2223-kinome：命八十六から二秒で倒れた＝囲みの中は猶予が〇・三秒まで縮む、kaito 11/19）→ 囲まれたら命に関わらず受けて立たない
  if (u.mobbed) return false;
  return !!F.C?.kuruwa.kinome_sou?.test(u.pos.x, u.pos.z) || Math.hypot(u.pos.x - GATE_KINOME.x, u.pos.z - GATE_KINOME.z) < 10;
};
kinome.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  if (b.botTreatNext === Infinity && b.army.nearestEnemy(u, 25, (o) => !o.fleeing && !o.noTarget && !o.isStruct)) b.botTreatNext = 0;
  inp.k.delete('KeyW'); inp.k.delete('KeyE'); inp.k.delete('KeyS');
  if (!u.alive || F.ending) return;
  inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
  if (b.squad.length && !(b.botCmdT > b.t) && b.squadGroups.some((g) => g.order !== 'follow')) {
    inp.quickCmd = 'follow'; b.botCmdT = b.t + 2;
  }
  // 12/24 16:00 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1538-kinome〔失〕：木戸内の段 248秒から千八十秒の時切れまで、本人が
  //   本道の二十m 西 (-22〜-31,-93) に命百・敵0 のまま八百秒立ち、副郭の印 (0,34)〜(0,149) へまっすぐ向いて何かに当たり続けた）
  //   → 木戸内・副郭・主郭の段で、十m 内に敵がいないのに十秒で二m も動けず、本道から六m より外にいる時は、塀を挟まない一番近い本道の点へ五秒歩いて戻る（bot だけ・?k1224kst2=0 で前）
  if (!K1224KST2_OFF && (b.phase === 'kinome' || b.phase === 'fuku' || b.phase === 'hon')) {
    const sp = F._kSt2 || (F._kSt2 = { x: u.pos.x, z: u.pos.z, t: b.t, go: null, until: 0 });
    if (b.t < sp.until && sp.go) { goTo(p, inp, sp.go.x, sp.go.z, 1.2); return; }
    if (Math.hypot(u.pos.x - sp.x, u.pos.z - sp.z) > 2) { sp.x = u.pos.x; sp.z = u.pos.z; sp.t = b.t; }
    else if (b.t - sp.t > 10) {
      sp.x = u.pos.x; sp.z = u.pos.z; sp.t = b.t;
      if (nearestRoadDist(u.pos.x, u.pos.z) > 6 && !b.army.nearestEnemy(u, 10, (o) => !o.fleeing && !o.noTarget && !o.isStruct)) {
        let best = null, bd = 1e9;
        for (const L of [ROAD, BRANCH_EAST, BRANCH_WEST]) for (let i = 1; i < L.length; i++) {
          const [ax, az] = L[i - 1], [bx, bz] = L[i], len = Math.hypot(bx - ax, bz - az);
          for (let m = 0; m <= len; m += 3) {
            const x = ax + (bx - ax) * m / (len || 1), z = az + (bz - az) * m / (len || 1), d = Math.hypot(x - u.pos.x, z - u.pos.z);
            if (d >= bd || d > 60) continue;
            try { if (b.army.wallBetween?.(u.pos, -1, { x, z })) continue; } catch (e) { continue; }
            if (b.world?.walkable?.(x, z) === false) continue;
            bd = d; best = { x, z };
          }
        }
        if (best) { sp.go = best; sp.until = b.t + 5; goTo(p, inp, best.x, best.z, 1.2); return; }
      }
    }
  }
  // 別の高さや塀越しの敵には寄らず、打ち込んでくる相手を先に受ける。
  let attacker = null, ad = 10;
  for (const o of b.army.threats || []) {
    // 脅威の表は前の更新のもの。受け流して崩した相手まで受け続けない。
    const attacking = (o.atk && o.atk.target === u && !o.atk.bow) ||
      (o.swing && !o.swing.done && o.swing.target === u) || (o.charging && o.target === u);
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    const over = (o.wpnKind || o.lookWeapon) === 'spear' && d <= o.reach + 0.3;
    // 12/05 12:40 クラウド kinome 持ち主（act bot --mobile 1223-kinome-3 324〜350秒：副郭の西 (-22,33) で脇差を抜いた弓衆二人に一〜二m で打たれ、
    //   命 88→11 まで受けも打ち返しもせず立った＝弓衆は脇差を抜いても受ける相手に数えていなかった）→ 脇差を抜いた弓衆は受ける相手に数える
    if (!attacking || !o.alive || o.fleeing || o.noTarget || o.type === 'gun' || (o.type === 'bow' && !o.sidearm) ||
        Math.abs(o.pos.y - u.pos.y) >= 3 ||
        (over ? b.army.wallBetween(o.pos, -1, u.pos, true) : b.army.wallBetween(u.pos, -1, o.pos))) continue;
    if (d < ad) { attacker = o; ad = d; }
  }
  // 構えを解く間も同じ相手を保つ。毎回近い兵へ替えると、突く前に構え直してしまう。
  const gate = !F.kannonFell ? F.gateKannon : !F.souFell ? F.gateKinome : null;
  // 木戸の前では、こちらを打つ相手だけ受ける。柵越しの兵を追い続けて木戸を放置しない。
  // 11/22 kinome 持ち主（越前の持ち主の連絡 11/21 23:22：越前 --mobile 6本に1本、木戸が立ったまま本人が木戸の内 (1,-589) に入り込み、
  //   外の道の点へ戻ろうと閉じた木戸へ二十秒歩み続け、三・五m の外の守兵を受けずに囲まれ55秒で倒れた）
  //   → 木戸が立っていても本人がもう郭の内にいれば、木戸の前とは見ず、破れた後と同じく郭の内の守兵を討つ
  const inZone = !!(gate?.struct.alive && F.C?.kuruwa?.[!F.kannonFell ? 'kannon' : 'kinome_sou']?.test(u.pos.x, u.pos.z));
  const atGate = !inZone && gate?.struct.alive && Math.hypot(u.pos.x - (gate.struct.seg[0] + gate.struct.seg[2]) / 2,
    u.pos.z - (gate.struct.seg[1] + gate.struct.seg[3]) / 2) < 12;
  // 11/19 kinome 持ち主（act bot 2338 位置の記録：一騎打ちの間 bot が真敬でなく近い衆徒や主郭の印へ十一〜十九m 離れ、一騎打ちが百秒の時切れまで続いた）
  //   → 一騎打ちの間は、二十四m 内の相手（真敬）を先に狙う。人も一騎打ちでは名乗った相手と向き合う
  const df = b.army.duel?.foe;
  const duelFoe = df && df.alive && !df.fleeing && !df.woundOut && Math.abs(df.pos.y - u.pos.y) < 7 &&
    Math.hypot(df.pos.x - u.pos.x, df.pos.z - u.pos.z) < 24 ? df : null;
  // 今こちらへ打ち込む者は先に受ける（受けずに真敬だけを追うと周りの衆徒に囲まれて倒れた・act bot j1 j3）
  // 11/21 21:20 kinome 持ち主（act bot 2115・信長で出陣 874×402：先手より先に観音丸の木戸の口 (0,-585) へ一人で着き、
  //   木戸を突き続ける間に二・五m の守兵から背に七太刀受けて六十五秒で倒れた・討ち取り0）→ 木戸の前でも、三・五m 内の柵の無い相手は先に斬る
  // 12/20 00:35 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0030-kinome：副郭の段で本人が北の口の外 (6,85) まで退き、追ってきた弓衆一人（弓のまま）と
  //   一m で並んで立ったまま打ち返さず（共通の strikeTarget は弓の兵を数えない）、弓衆の一太刀で命六十から 355秒に倒れた★★・0020-kinome-3 も (1,87) で弓衆と並んで六百秒立ち時切れ）
  //   → 打ち手も一騎打ちの相手も無い時は、八m 内の弓衆（脇差を抜く前でも）を打つ（bot だけ・?k1220kbw=0 で前）
  // 12/25 04:30 UTC クラウド kinome 持ち主：始めの段は本人が一人討つまで進まない（K1225KBK）。bot は塀越しの城の守兵でなく、門外へ打って出た小勢の一番近い者を狙う
  let briefFoe = null;
  if (!F.step && !attacker && !K1225KBK_OFF && b.def.key === 'kinome' && F.roadGuards?.[0]?.real) {
    let nd = 45;
    for (const o of F.roadGuards[0].real.units) {
      if (!o.alive || o.fleeing) continue;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < nd) { nd = d; briefFoe = o; }
    }
    if (briefFoe && nd > 2.6) { inp.runHeld = nd > 6; p.yaw = Math.atan2(briefFoe.pos.x - u.pos.x, briefFoe.pos.z - u.pos.z); goTo(p, inp, briefFoe.pos.x, briefFoe.pos.z, 2.2); return; }
  }
  let e = attacker || duelFoe || briefFoe || strikeTarget(b, atGate ? 3.5 : 10);
  if (!e && !K1220KBW_OFF && b.army.forNear) {
    let bd = 8;
    b.army.forNear(u.pos.x, u.pos.z, 8, (o) => {
      if (!o.alive || o.team === u.team || o.fleeing || o.noTarget || o.isStruct || o.type !== 'bow' || Math.abs(o.pos.y - u.pos.y) >= 3) return;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < bd && !b.army.wallBetween(u.pos, -1, o.pos)) { bd = d; e = o; }
    });
  }
  // 深手の退避と手当ては playbot の共通処理に任せる。自然回復はないので、体力の回復を待ち続けない。
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.9 : 2.8;
    // 柵越しに届く相手はその場で突く。通れない柵へ歩み続けない。
    if (d > reach * 0.85 && !e.charging && !b.army.wallBetween(u.pos, -1, e.pos, false)) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
    // 振りかぶり中は受け、打ち終わりと受け流しの後は反撃する。
    // 退避で入った構えを残すと、敵の隙にも槍を突けず受け続けてしまう。
    if (b.def.key === 'kinome') inp.guardHold = !!attacker && ad <= (attacker.reach || 2.8) + 0.3;
    patientStrike(p, inp, e, d);
    // 11/19 01:45 kinome 持ち主（act bot 0126・0130 位置の記録：一騎打ちの真敬が本人の二m で打ちかからず（最後の振りから十一〜二十四秒）、
    //   本人は真敬の隙（振りの後）を待ち続けて百五十秒、どちらも打たず主郭の段が二百六十秒）→ 一騎打ちの相手が二秒より長く打ってこない時は、こちらから打ち込む
    if (e === duelFoe && !attacker && d < reach && (e.cd ?? 0) < -2 && !e.atk && !(e.swing && !e.swing.done) && !e.charging &&
        p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35) { inp.guardHold = false; inp.leftPressed = true; }
    return;
  }
  inp.guardHold = false;
  // 道や木戸へ向く時は、遠い兵への狙いで更新中の向きを引き戻されないようにする。
  if (p.lock) inp.e.add('KeyQ');
  // 12/12 16:50 UTC クラウド kinome 持ち主（act bot --mobile 1638-kinome：主郭が落ちた後の逆寄せ（k780_jikan「取って返す敵の新手を退けよ」）の
  //   百七十秒、本人は主郭の旗 (0,143) に命百・速0 で立ち、十m の外の新手へ寄らず、討ち取り0のまま波が時で過ぎて締まった）
  //   → 逆寄せの間、十m 内に相手がいなければ、ピンと同じ新手の一番近い兵（jikanPin）へ駆けて寄る（?k1212kj=0 で前）
  if (!K1212KJ_OFF && b._k780j?.wave && !b._k780j.done) {
    const q = jikanPin(b);
    // 12/19 09:45 クラウド kinome 持ち主（位置の記録 0934-kinome：逆寄せの間ずっと駆けて息が 1〜18 に尽き、playbot の避けに入ったまま波の兵に打ち込めず討ち取り0）
    //   → 波の兵が十五m 内か息が半ばを割れば歩いて寄る（人も息を整えてから打ち合う・?k1219kwv=0 で前）
    // 12/19 19:40 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1918・1919 の三本とも逆寄せの途中に命二割で『退』の締め＝582〜713秒で十二分に届かず。
    //   位置の記録：本人が新手のピンへ一人で寄り、八m 内の味方0のまま本人を狙う五〜十一人に囲まれ（MOB）、避けで駆けて息が尽き、主郭の北 (24,203) や西 (-35,103) で打たれた）
    //   → 逆寄せの間、本人の十五m 内に味方が三人より少なければ、ピンへ寄らず一番近い味方（百m 内）の脇へ歩いて戻り、新手を味方と並んで受ける（bot だけ・?k1219kmt=0 で前）
    if (q && !K1219KMT_OFF) {
      let near = 0, mate = null, md = 100;
      for (const o of b.army.units) {
        if (o === u || !o.alive || o.team !== u.team || o.fleeing || o.isStruct || o.noTarget || o.type === 'porter' || o.woundOut) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < 15) near++;
        if (d < md && Math.abs(o.pos.y - u.pos.y) < 3) { md = d; mate = o; }
      }
      if (near < 3 && mate && md > 4) { inp.runHeld = false; goTo(p, inp, mate.pos.x, mate.pos.z, 3); return; }
    }
    if (q) { inp.runHeld = K1219KWV_OFF || (p.sta > p.maxSta * 0.5 && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 15); goTo(p, inp, q.x, q.z, 2.5); return; }
  }
  // 12/13 00:55 UTC クラウド kinome 持ち主（act bot --mobile 0045 の位置の記録：副郭の段 468秒から主郭の段 805秒まで、本人が副郭の西 (-22,31〜34)＝
  //   物見櫓 (-15,33) の西の陰に命百・速0 で三百四十秒立った。そこから副郭の北の口・本道の点へまっすぐ向くと櫓に当たる）
  //   → 櫓の九m 内で四秒に〇・五m も動けなければ、櫓の南七m へ三秒回ってから元の行き先へ（?k1213kt=0 で前）
  const T = F.towerKinome;
  if (!K1213KT_OFF && T && (b.phase === 'fuku' || b.phase === 'hon')) {
    const tdx = u.pos.x - T.x, tdz = u.pos.z - T.z;
    if (b.t < (F.twrDetourT || 0)) { inp.runHeld = true; goTo(p, inp, T.x, T.z - 7, 1.5, true); return; }
    // 12/24 01:35 UTC クラウド kinome 持ち主（act bot --mobile 0129-kinome 464〜723秒：櫓の西 (-22,34) で命百のまま二百六十秒、
    //   速0〜3 で行き来し〇・五m の物差しを毎度越えて回り道が起きず、主郭の段を丸ごと立って過ごした）
    //   → 櫓の九m 内で六秒に二・五m も離れられなければ回り道。南七m の後、櫓の西にいた時は南東の角（東七m・南四m）へも三秒回る（?k1224kt=0 で前）
    if (!K1224KT_OFF && b.t < (F.twrDetourT2 || 0)) { inp.runHeld = true; goTo(p, inp, T.x + 7, T.z - 4, 1.5, true); return; }
    if (tdx * tdx + tdz * tdz < 81) {
      const tol = K1224KT_OFF ? 0.5 : 2.5, wait = K1224KT_OFF ? 4 : 6;
      if (!F.twrPos || Math.hypot(u.pos.x - F.twrPos.x, u.pos.z - F.twrPos.z) > tol) F.twrPos = { x: u.pos.x, z: u.pos.z, t: b.t };
      else if (b.t - F.twrPos.t > wait) { F.twrPos = null; F.twrDetourT = b.t + 3; F.twrDetourT2 = !K1224KT_OFF && tdx < 0 ? b.t + 6 : 0; }
    } else F.twrPos = null;
  }
  if (!F.step) {
    // 始めの段は、門外の小勢の手前まで先手について出る（K1219KBR の直しと対）
    if (!K1219KBR_OFF && b.def.key === 'kinome' && Math.hypot(u.pos.x - BRIEF_FRONT.x, u.pos.z - BRIEF_FRONT.z) > 30) goTo(p, inp, BRIEF_FRONT.x, BRIEF_FRONT.z, 3);
    return;
  }
  if (gate && !inZone && gate.struct.alive && !gate.opened) {
    const g = gate.struct, x = (g.seg[0] + g.seg[2]) / 2 - g.nx * 1.2, z = (g.seg[1] + g.seg[3]) / 2 - g.nz * 1.2;
    RUNNER_TEST.x = x; RUNNER_TEST.z = z;
    if (Math.hypot(u.pos.x - x, u.pos.z - z) < 12 && runnerClear(b.army, u, u.pos, RUNNER_TEST)) {
      // 戸から最大でも約1.5mまで寄る。以前は2m手前の点からさらに1.6m離れて止まり、槍が届かなかった。
      goTo(p, inp, x, z, 0.25);
      if (Math.hypot(u.pos.x - (x + g.nx * 1.2), u.pos.z - (z + g.nz * 1.2)) < 2) {
        // 槍が届いたら足を止めて打つ。閉じた木戸へ歩き続けない。
        inp.k.delete('KeyW'); p.yaw = Math.atan2(g.nx, g.nz);
        // 掛矢が届けば人と同じく掛矢の釦を長押しする（槍で木戸を突くより速い。携帯では字の無い掛矢の釦）。
        const ram = (b.interacts || []).find((it) => /^(_g)?ram/.test(it.id) && it.pos && Math.hypot(it.pos.x - u.pos.x, it.pos.z - u.pos.z) < 3.2);
        if (ram) { inp.k.add('KeyE'); inp.leftPressed = false; return; }
        inp.leftPressed = !p.guard && p.time - (p.guardOffT ?? -9) > 0.45 && p.cd <= 0 && !p.pending;
      }
      return;
    }
  }
  if (gate && (!gate.struct.alive || inZone)) {
    const zone = F.C.kuruwa[!F.kannonFell ? 'kannon' : 'kinome_sou'];
    if (zone.test(u.pos.x, u.pos.z)) {
      const defender = b.army.nearestEnemy(u, 180, (o) => !o.noTarget && !o.fleeing && !o.invuln &&
        Math.abs(o.pos.y - u.pos.y) < 3 && zone.test(o.pos.x, o.pos.z) && !b.army.wallBetween(u.pos, -1, o.pos, false));
      if (defender) {
        const reach = p.weapon === 'sword' ? 1.9 : 2.8;
        goTo(p, inp, defender.pos.x, defender.pos.z, reach * 0.85);
        patientStrike(p, inp, defender, Math.hypot(u.pos.x - defender.pos.x, u.pos.z - defender.pos.z));
        return;
      }
      // 12/23 06:45 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0616-kinome 345〜402秒：木戸内の段、本人が郭の真ん中 (0,-89) に
      //   命百・速0・敵0 のまま五十七秒立った。郭に残る守兵は塀の陰か高さ三m 余りの所にいて上の探しに掛からず、郭の真ん中へ戻るだけだった）
      //   → 郭の中で上の相手が見つからない時は、高さ六m・塀越しも数えて、郭に残る一番近い守兵へ寄る（道を回って寄る・bot だけ・?k1223kzl=0 で前）
      if (!K1223KZL_OFF && u.hp > u.maxHp * 0.6) {
        const left = b.army.nearestEnemy(u, 180, (o) => !o.noTarget && !o.fleeing && !o.invuln && !o.isStruct &&
          Math.abs(o.pos.y - u.pos.y) < 6 && zone.test(o.pos.x, o.pos.z));
        if (left && Math.hypot(left.pos.x - u.pos.x, left.pos.z - u.pos.z) > 2.5) { inp.runHeld = true; goTo(p, inp, left.pos.x, left.pos.z, 2, true); return; }
        // 12/25 00:15 UTC クラウド kinome 持ち主（act bot --mobile 2353-kinome 435〜538秒・0000-kinome-3 283〜301秒：木戸内の段、一揆勢の組が path で
        //   郭の北 (-2,-44)〜(-2,-30) へ退き、郭の数えでは残り七〜十七人なのに、本人は郭の真ん中 (0,-86) に命百・速0・敵0 のまま百秒立った。
        //   上の探し（nearestEnemy）は見通しの通らない者（法面・塀の陰）を落とすので、郭に残る守兵が皆その陰にいると誰も見つからなかった）
        //   → それでも見つからない時は、見通しを問わず郭の中の一番近い守兵へ道を回って寄る（郭の数えと同じ者・bot だけ・?k1225kzs=0 で前）
        if (!left && !K1225KZS_OFF) {
          let best = null, bd = Infinity;
          for (const o of b.army.units) {
            if (o.team !== 1 || !o.alive || o.gone || o.dying || o.downed || o.isStruct || o.noTarget || o.civ || o.fleeing || o.woundOut ||
              o.group?.routed || o.group?.order === 'flee' || o.group?.isReserve || o.group?._rsv || o.group?._far || !zone.test(o.pos.x, o.pos.z)) continue;
            const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
            if (d < bd) { bd = d; best = o; }
          }
          if (best && bd > 6.25) { inp.runHeld = true; goTo(p, inp, best.pos.x, best.pos.z, 2, true); return; }
        }
      }
    } else {
      const g = gate.struct;
      // 12/05 12:30 クラウド kinome 持ち主（act bot --mobile 1218-kinome 位置の記録 273〜320秒：木戸内で深手を負って本道の北 (-2,-88) へ退き、
      //   命が六割を越えても、木戸内の西 (-47,-125) に持ち場を守る残りの守兵六人（印もそこ）へ戻らず、五十m 離れて四十秒立った＝木戸内の段 二百四十秒）
      //   → 木戸が破れて本人が木戸より奥にいて、命が六割より多い時は、木戸内に残る守兵へ寄る（人も印の守兵へ向かう）
      if (gate === F.gateKinome && !g.alive && u.hp > u.maxHp * 0.6 && u.pos.z > (g.seg[1] + g.seg[3]) / 2 + 3 &&
        Math.hypot(u.pos.x - zone.centroid.x, u.pos.z - zone.centroid.z) < 90) {
        const left = b.army.nearestEnemy(u, 90, (o) => !o.noTarget && !o.fleeing && !o.invuln && !o.isStruct &&
          Math.abs(o.pos.y - u.pos.y) < 6 && zone.test(o.pos.x, o.pos.z));
        if (left) { goTo(p, inp, left.pos.x, left.pos.z, 2); return; }
      }
      // 遠くで味方が木戸を破っても、九十九折りを飛ばして口へ直進しない。
      // 道から口まで歩ける所に来てから郭へ入る。塀と法面の当たりは残す。
      RUNNER_TEST.x = (g.seg[0] + g.seg[2]) / 2 + g.nx * 2;
      RUNNER_TEST.z = (g.seg[1] + g.seg[3]) / 2 + g.nz * 2;
      if (Math.hypot(u.pos.x - RUNNER_TEST.x, u.pos.z - RUNNER_TEST.z) < 12 &&
          runnerClear(b.army, u, u.pos, RUNNER_TEST)) {
        goTo(p, inp, RUNNER_TEST.x, RUNNER_TEST.z, 0.5);
      } else {
        inp.runHeld = true;
        goTo(p, inp, F.roadPoint.x, F.roadPoint.z, 3);
      }
      return;
    }
    goTo(p, inp, zone.centroid.x, zone.centroid.z, 2);
    return;
  }
  // 11/22 kinome 持ち主（act bot 0220-kinome-3・携帯の見なし・信長で出陣：主郭の段で本人が副郭の北の柵の手前 (-22,76) に
  //   七百秒とどまり 1080秒の時切れ。主郭の旗（81m 先）へ真っすぐ向いて柵に当たり、左右へ回るだけで口へ寄らなかった。11/21 22:55 と同じ止まり）
  //   → 主郭の段（副郭を取った後）で主郭がまだ敵の物、本人が副郭の中にいる間は、副郭の北の口 → 主郭の口 の順に寄ってから主郭の旗へ向かう
  if (F.fukuFell && F.SZ?.byId?.kinome_hon && F.C?.kuruwa?.kinome_fuku && F.SZ.byId.kinome_hon.owner !== ZONE_STATE.FRIEND && !F.C.kuruwa.kinome_hon.test(u.pos.x, u.pos.z)) {
    const fukuN = KINOME_GAP.fuku, honS = KINOME_GAP.hon;
    // 11/22 12:35 kinome 持ち主（act bot 1232・携帯の見なし：副郭の西の南寄り (-22,33) で七百秒とどまり 1080秒の時切れ。
    //   上の決まりは副郭の北の三十m だけで、南寄りからは主郭の旗へ真っすぐ向いて西の柵に当たった）→ 副郭の中ならどこからでも北の口へ寄る
    if (F.C.kuruwa.kinome_fuku.test(u.pos.x, u.pos.z) && Math.abs(u.pos.x - fukuN[0]) > 2.5) {
      inp.runHeld = true; goTo(p, inp, fukuN[0], fukuN[1] - 4, 1.5, true); return;
    }
    if (u.pos.z > fukuN[1] - 6 && u.pos.z < honS[1] + 2 && Math.abs(u.pos.x - honS[0]) < 8) {
      inp.runHeld = true; goTo(p, inp, honS[0], honS[1] + 6, 1.5, true); return;
    }
  }
  // 11/22 08:15 kinome 持ち主（act bot 0815-kinome-3：主郭の段で本人が主郭の旗 (0,148) に七百秒立ち、十m の外の守兵の残りへ寄らなかった）
  //   → 主郭の中で近くに相手がいない時は、主郭に残る一番近い守兵へ寄る（人も残りを探して討ちに行く）
  if (F.fukuFell && F.C?.kuruwa?.kinome_hon?.test(u.pos.x, u.pos.z)) {
    const hz = F.C.kuruwa.kinome_hon;
    const left = b.army.nearestEnemy(u, 120, (o) => !o.noTarget && !o.fleeing && !o.invuln && !o.isStruct &&
      Math.abs(o.pos.y - u.pos.y) < 7 && hz.test(o.pos.x, o.pos.z));
    if (left) { goTo(p, inp, left.pos.x, left.pos.z, 2); return; }
  }
  // 12/12 17:00 UTC クラウド kinome 持ち主（1650-kinome-3：主郭の衆徒が崩れた後、本道の点 (0,98) に立ち続け、主郭の内へ入らず時切れ）→ 主郭の真ん中へ入る（?k1212kj=0 で前）
  if (!K1212KJ_OFF && F.fukuFell && F.C?.kuruwa?.kinome_hon && !F.C.kuruwa.kinome_hon.test(u.pos.x, u.pos.z) && (F.d?.kinomeHon?.real?.routed || !F.d?.kinomeHon?.real?.count)) {
    const hc = F.C.kuruwa.kinome_hon.centroid;
    inp.runHeld = true; goTo(p, inp, hc.x, hc.z, 2, true); return;
  }
  // 12/19 03:40 UTC クラウド kinome 持ち主（act bot --mobile 0324-kinome-3：副郭の段 278秒から 1080秒の時切れまで、本人が本道の点 (0,42) に命百で立ち、
  //   副郭の弓衆の矢を受け続けた。十m 内に相手がおらず、本道の点に着いたので足を止めていた＝副郭へ入らず、副郭の取り合いが動かない）
  //   → 副郭の段で副郭がまだ敵の物の時、本道の点の六m 内に二十秒いたら、副郭の真ん中（南の口から真っすぐ北）へ駆け込む（?k1219kf=0 で前）
  if (!K1219KF_OFF && b.def.key === 'kinome' && b.phase === 'fuku' && !F.fukuFell && F.C?.kuruwa?.kinome_fuku && F.SZ?.byId?.kinome_fuku?.owner !== ZONE_STATE.FRIEND) {
    const fz = F.C.kuruwa.kinome_fuku;
    if (Math.hypot(u.pos.x - F.roadPoint.x, u.pos.z - F.roadPoint.z) < 6) { if (!(F.rpStillT >= 0)) F.rpStillT = b.t; } else if (!fz.test(u.pos.x, u.pos.z)) F.rpStillT = -1;
    if (F.rpStillT >= 0 && b.t - F.rpStillT > 20) {
      if (fz.test(u.pos.x, u.pos.z) && Math.hypot(u.pos.x - fz.centroid.x, u.pos.z - fz.centroid.z) < 3) F.rpStillT = -1;
      else { inp.runHeld = true; goTo(p, inp, fz.centroid.x, fz.centroid.z, 2, true); return; }
    }
  }
  inp.runHeld = true;
  goTo(p, inp, F.roadPoint.x, F.roadPoint.z, 3);
};
// 副郭の北の口と主郭の口（縄張りの gapAt。縄張りの読み込みで実寸に直した後の値）
const KINOME_GAP = {
  get fuku() { return KINOME_PLAN.kuruwa.find((k) => k.id === 'kinome_fuku').gapAt[1]; },
  get hon() { return KINOME_PLAN.kuruwa.find((k) => k.id === 'kinome_hon').gapAt[0]; },
};

// 12/13 00時 UTC クラウド kinome 持ち主（act bot --mobile 描かず 0015-kinome：主郭が落ちた後の逆寄せ四波（各二十五人）が
//   共通の出所（k830WaveSpot＝本人の後ろ九十五m）から湧き、本人の後ろの厚い味方に先に受けられて本人の三十〜四十m 先に留まり、
//   終の段 二百二十秒で本人の討ち取り0）→ 越前の版（b_echizen.js k1212ecw・12/12 12時）と同じく、本人の前と左右の三十四〜四十六m で
//   本人との道の十八m 内の味方が一番少ない所（歩けて塀を挟まない所だけ）から取って返させ、寄せる先を三秒ごとに本人の辺りへ。
//   本人の八m 内で狙いの無い波の兵は二十m 内の味方へ掛からせる。数・強さ・刻は同じ。?k1213kw=0 で前（越前は自分の版で上書きする）
const KW_OFF = typeof location !== 'undefined' && /[?&]k1213kw=0\b/.test(location.search);
const K1220KFR_OFF = typeof location !== 'undefined' && /[?&]k1220kfr=0(&|$)/.test(location.search);
const K1220KL7_OFF = typeof location !== 'undefined' && /[?&]k1220kl7=0(&|$)/.test(location.search);
const K1220KLC_OFF = typeof location !== 'undefined' && /[?&]k1220klc=0(&|$)/.test(location.search);
const K1219KMB_OFF = typeof location !== 'undefined' && /[?&]k1219kmb=0(&|$)/.test(location.search);
const K1219KST_OFF = typeof location !== 'undefined' && /[?&]k1219kst=0(&|$)/.test(location.search);
const K1219KUS_OFF = typeof location !== 'undefined' && /[?&]k1219kus=0(&|$)/.test(location.search);
const K1224KST2_OFF = typeof location !== 'undefined' && /[?&]k1224kst2=0(&|$)/.test(location.search);
const K1224KGN_OFF = typeof location !== 'undefined' && /[?&]k1224kgn=0(&|$)/.test(location.search);
const K1224KGR_OFF = typeof location !== 'undefined' && /[?&]k1224kgr=0(&|$)/.test(location.search);
const K1224KUS2_OFF = typeof location !== 'undefined' && /[?&]k1224kus2=0(&|$)/.test(location.search);
// 12/24 12:50 UTC クラウド kinome 持ち主（act bot 描かず --mobile 1241 の三本：逆寄せの新手が一波一〜三人＝本物の兵の上限（K1270・150）で削られ、
//   出た途端に『崩れ』と数えて四秒ごとに次の波・八波で 548秒に締まり十二分に届かず）→ 波は十八人までは上限で削らない（?k1224kck=0 で前）
if (!/[?&]k1224kck=0(&|$)/.test(globalThis.location?.search || '')) kinome.k780CapKeep = 18;
kinome.k780WavePlace = (rt, p) => {
  if (KW_OFF || !p) return null;
  const W = rt.world, A = rt.army, tm = rt.player?.u?.team, cam = rt.camera;
  const half = W?.half || 1e9, lim = Math.min(rt.def?.moveLim || 1e9, half - 4) - 6;
  const al = [];
  for (const u of A?.units || []) if (u.alive && !u.gone && !u.isPlayer && u.team === tm && Math.abs(u.pos.x - p.x) < 70 && Math.abs(u.pos.z - p.z) < 70) al.push(u.pos);
  const fwd = cam ? Math.atan2(p.z - cam.position.z, p.x - cam.position.x) : Math.PI / 2;
  let best = null, bs = 1e9;
  for (const k of [40, 34, 46]) for (let i = 0; i < 11; i++) {
    const a = fwd + (i - 5) * Math.PI / 10, q = { x: p.x + Math.cos(a) * k, z: p.z + Math.sin(a) * k };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || W?.walkable?.(q.x, q.z) === false) continue;
    let ok = true;
    for (let j = 1; j < 8 && ok; j++) if (W?.walkable?.(q.x + (p.x - q.x) * j / 8, q.z + (p.z - q.z) * j / 8) === false) ok = false;
    if (!ok) continue;
    try { if (A?.wallBetween?.(q, -1, p)) continue; } catch (e) { continue; }
    let n = 0; const seg = [q.x, q.z, p.x, p.z];
    for (const s of al) if (distToSeg(s.x, s.z, seg) < 18) n++;
    const sc = n + Math.abs(i - 5) * 0.3;
    if (sc < bs) { bs = sc; best = q; }
  }
  // 12/20 01:55 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0142-kinome-2：本人が主郭の口 (-20,131) にいる時、三十三の候補が
  //   みな塀か歩けない所に当たって null＝共通の k780_jikan が出所を本人の足元にし、二の波二十五人が本人の一m に湧いて囲み『退』の締め）
  //   → 塀を挟んでもよい・近い輪（二十八・二十二・十八m）で歩ける所を選び直す。それも無ければ本人から二十m 先（?k1220kwp=0 で前）
  if (!best && !K1220KWP_OFF) {
    let bd = -1;
    for (const k of [28, 22, 18]) for (let i = 0; i < 16; i++) {
      const a = fwd + i * Math.PI / 8, q = { x: p.x + Math.cos(a) * k, z: p.z + Math.sin(a) * k };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || W?.walkable?.(q.x, q.z) === false) continue;
      let walls = 0;
      try { if (A?.wallBetween?.(q, -1, p)) walls = 1; } catch (e) { walls = 1; }
      const sc = k - walls * 30;
      if (sc > bd) { bd = sc; best = q; }
    }
    if (!best) best = { x: p.x + Math.cos(fwd) * 20, z: p.z + Math.sin(fwd) * 20 };
    if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:木替(${best.x | 0},${best.z | 0})`);
    return best;
  }
  if (best && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:木(${best.x | 0},${best.z | 0})味${bs | 0}`);
  return best;
};
const K1226KOG_OFF = typeof location !== 'undefined' && /[?&]k1226kog=0(&|$)/.test(location.search);
const K1230KW_OFF = typeof location !== 'undefined' && /[?&]k1230kw=0(&|$)/.test(location.search);
const K1220KWP_OFF = typeof location !== 'undefined' && /[?&]k1220kwp=0(&|$)/.test(location.search);
kinome.k780WaveTick = (rt, W, dt) => {
  if (KW_OFF || !W?.g || W.g.routed) return;
  // 12/19 12:50 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1225-kinome-3 の764秒★★『取って返す新手』二十四人が (-17,171) で attack・
  //   行き先0m・考えを省いた兵二十四のまま十五組重なる。位置の記録 1225-kinome-2：本人が四十〜七十m 先へ退いて波に狙いが無い間、重なりが六〜九組続く）
  //   → 信貴山の版（b_shigisan.js ?k1219wa）と同じく、四秒に一度、刃を振っていない考えを省いた兵で〇・四五m 内に重なった者を一・二〜三・六m の輪の歩ける所へ置き直す（数・号令・寄せ先は同じ・?k1219kus=0 で前）
  // 12/24 15:45 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1522-kinome の709秒★★『取って返す新手』二十四人が出所 (-2,197) で
  //   四十五組重なる＝波が出た直後は出所の一点に組まれ、考えを省いた兵（十一人）しか置き直さず、四秒待ちだった）
  //   → 波が出て十秒の間は、一秒ごとに、刃を振っていない兵みな（考えを省かない兵も）を同じく置き直す（数・号令・寄せ先は同じ・?k1224kus2=0 で前）
  const kFresh = !K1224KUS2_OFF && (rt.t || 0) - (W.t0 || 0) < 10;
  // 12/26 10:55 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1040-kinome の698秒★★『取って返す新手』五人が (-26,171) で行き先無・
  //   考えを省いた兵五のまま三組重なる＝今の波でなく前の波の残りの組（同じ名）で、置き直しは今の波の組しか見ていなかった）
  //   → 前の波の残りの組（崩れていない・attack）も同じく四秒ごとに置き直す（数・号令・寄せ先は同じ・?k1226kog=0 で前）
  const kGs = [W.g];
  if (!K1226KOG_OFF) for (const g of rt.army?.groups || []) if (g !== W.g && g.name === '取って返す新手' && !g.routed && g.count > 1) kGs.push(g);
  for (const g of kGs) if (!K1219KUS_OFF && g.order === 'attack' && !((g._kUnT || 0) > (rt.t || 0))) {
    const kFr = g === W.g && kFresh;
    g._kUnT = (rt.t || 0) + (kFr ? 1 : 4);
    const al = g.units.filter((u) => u.alive && !u.gone && (u.qualityAbstract || kFr) && !u.atk && !(u.swing && !u.swing.done) && !u.fleeing && !u.downed);
    for (let i = 1; i < al.length; i++) {
      const u = al[i];
      if (!al.some((o, j) => j < i && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 0.45)) continue;
      for (let k = 0; k < 24; k++) {
        const r = 1.2 * (1 + (k >> 3)), a = (k & 7) * Math.PI / 4 + i * 0.7, x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
        if (rt.world?.walkable?.(x, z) === false || al.some((o) => o !== u && Math.hypot(o.pos.x - x, o.pos.z - z) < 0.8)) continue;
        try { if (rt.army?.wallBetween?.(u.pos, -1, { x, z })) continue; } catch (er) { continue; }
        u.pos.set(x, rt.world.heightAt(x, z), z); u.mesh?.position.copy(u.pos);
        break;
      }
    }
  }
  // 12/20 01:45 UTC クラウド kinome 持ち主（00:53 の［未］★★『退』の締め：命が五割を割るとこの輪の上限（囲まれて二人）が丸ごと外れ、
  //   本人を狙う波の兵が減らないまま寄3〜6・速0 で二十〜五十秒囲まれ命二割を割った）→ 命五割以下でも、本人を狙う波の兵は二人まで・
  //   囲まれているか息三割を割れば一人まで（余りは四十五m 内の味方へ。遊ぶ人にも効く・?k1220klc=0 で前）
  const pu0 = rt.player?.u, lowCap = !K1220KLC_OFF && rt.army?.nearestEnemy && pu0?.alive && !((W._kLcT || 0) > (rt.t || 0)) && pu0.hp <= (pu0.maxHp || 100) * (K1220KL7_OFF ? 0.5 : 0.7);
  if (lowCap) {
    W._kLcT = (rt.t || 0) + 1;
    const pu = pu0;
    let n = 0;
    for (const u of W.g.units) if (u.alive && !u.fleeing && !u.downed && u.target === pu) n++;
    const cap = pu.mobbed || (rt.player.maxSta && rt.player.sta < rt.player.maxSta * 0.3) ? 1 : 2;
    for (const u of W.g.units) {
      if (n <= cap) break;
      if (!u.alive || u.target !== pu || u.fleeing || u.downed) continue;
      const e = rt.army.nearestEnemy(u, 45, (o) => !o.isPlayer && !o.fleeing && !o.downed);
      if (e) { u.target = e; u.atk = null; u.aiT = 2.5; n--; }
    }
  }
  if ((W.kwAimT = (W.kwAimT || 0) - (dt || 0)) > 0) return;
  W.kwAimT = 3;
  const p = rt.player?.u?.pos;
  if (!p) return;
  W.g.anchor = { x: p.x, z: p.z };
  // 12/30 K582：本人との間に塀がある波の兵は、二秒詰まるのを待たず塀の口の点を通る（共通の道の探し army.fenceGap。塀に沿って滑ると「詰まり」にならず、塀越し八〜十六m で打てないまま残った）。
  //   見るのは三秒に一度・波の兵だけ・六十m 内。?k1230kw=0 で前
  if (!K1230KW_OFF && rt.army?.fenceGap && rt.army.wallBetween) for (const u of W.g.units) {
    if (!u.alive || u.gone || u.fleeing || u.downed || u.mounted || (u.atk && u.target?.alive) || u.stk?.wp) continue;
    if (Math.abs(u.pos.x - p.x) > 60 || Math.abs(u.pos.z - p.z) > 60 || !rt.army.wallBetween(u.pos, -1, p)) continue;
    const S = u.stk || (u.stk = { x: u.pos.x, z: u.pos.z, t: 0, d: 0, s: 1 });
    if (rt.army.fenceGap(u, p, S)) { S.wpSolid = true; S.d = 0; }
  }
  if (!rt.army?.nearestEnemy) return;
  const pu = rt.player?.u;
  if (!K1219KWV_OFF && pu?.alive && pu.hp > (pu.maxHp || 100) * 0.5) {
    // 12/19 09:30 命が五割より多い間は、そばの波の兵を味方へ逸らさない。さらに act bot 0927-kinome-2 で波四つとも本人の十一〜三十m で
    //   味方と打ち合い続け本人の討ち取り0 → 本人を狙う波の兵が四人より少なければ、本人の三十m 内で塀を挟まない近い兵から四人まで本人へ向ける
    let n = 0; const cand = [];
    for (const u of W.g.units) {
      if (!u.alive || u.fleeing || u.downed) continue;
      if (u.target === pu) { n++; continue; }
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (d < 30 && Math.abs(u.pos.y - pu.pos.y) < 4) cand.push([d, u]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    // 12/19 22:40 UTC クラウド kinome 持ち主（act bot 2216〜2232 の位置の記録：逆寄せで本人を狙う四人が絶えず打ち続け、息が 3〜15 のまま百秒戻らず、
    //   構えが崩れて命二割を割り『退』の締め＝十二分に届かない）→ 本人の息が三割を割っている間は、本人へ向けるのは二人まで・余りは二十m 内の味方へ掛からせる（息を整える間をつくる・?k1219kst=0 で前）
    // 12/19 23:55 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 2340 の三本のうち二本が『退』の締め・一秒ごとの記録 2340-kinome：
    //   逆寄せの 610秒、息四割・命九十四のまま囲まれ（mobbed）、八秒で命 94→19＝息でなく囲みの一度の打ち込みで割れた。本人を狙う兵が四人を越えても
    //   息が三割より多い間は減らしていなかった）→ 本人を狙う波の兵が上限を越えれば息に関わらず減らし、囲まれている間の上限は二人（遊ぶ人にも効く・?k1219kmb=0 で前）
    const mob = !K1219KMB_OFF && !!pu.mobbed;
    // 12/20 02:05 UTC クラウド kinome 持ち主（0151 の四本中三本が終いぎわに『退』：命九十六から九秒で二十（四人が三秒ごとに足され続けた）→ 上の一秒ごとの上限を命七割から効かせ、ここも命七割以下は二人まで（?k1220kl7=0 で前）
    const tired = !K1219KST_OFF && rt.player.maxSta && rt.player.sta < rt.player.maxSta * 0.3, cap = tired || mob || !K1220KL7_OFF && pu.hp <= (pu.maxHp || 100) * 0.7 ? 2 : 4;
    if ((tired || !K1219KMB_OFF) && n > cap) {
      for (const u of W.g.units) {
        if (n <= cap) break;
        if (!u.alive || u.target !== pu || u.atk || (u.swing && !u.swing.done)) continue;
        // 12/20 00:00 UTC クラウド kinome 持ち主（2347-kinome：本人が主郭の北の隅 (5,190) に一人で流れ、二十m 内に味方がいないので余りの兵が本人に掛かったまま囲んだ）
        //   → 囲まれている間は、余りの兵を四十五m 内の味方へ掛からせる（?k1220kfr=0 で前）
        const e = rt.army.nearestEnemy(u, mob && !K1220KFR_OFF ? 45 : 20, (o) => !o.isPlayer && !o.fleeing && !o.downed);
        if (e) { u.target = e; u.aiT = 2.5; n--; }
      }
    }
    for (const [, u] of cand) {
      if (n >= cap) break;
      try { if (rt.army.wallBetween?.(u.pos, -1, p)) continue; } catch (er) { continue; }
      u.target = pu; u.aiT = 2.5; n++;
    }
    return;
  }
  for (const u of W.g.units) {
    if (!u.alive || u.target || u.fleeing || u.downed || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 8) continue;
    const e = rt.army.nearestEnemy(u, 20, (o) => !o.isPlayer && !o.fleeing && !o.downed);
    if (e) { u.target = e; u.aiT = 0.6; }
  }
};

// 12/20 02:45 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 0234-kinome の三本＝三本とも『退』の締め。一コマごとの記録で、
//   本人を狙う波の兵が上限（二〜四人）を越えて十四〜十七人・囲まれて一太刀 30〜35 の打ち込みで命百から十三秒で二割を割った。
//   訳＝本人が五秒止まると共通の逆寄せ（k780_jikan.js）が波の組の的（focus）を本人にし、組の兵が皆本人を的に取り直すので、上の上限が毎コマ上書きされていた）
//   → 本人の命が七割を割るか、囲まれているか、息が三割を割っている間は、波の組の的を本人から外す（毎コマ・遊ぶ人にも効く・?k1220kfc=0 で前）
const K1223KBW_OFF = typeof location !== 'undefined' && /[?&]k1223kbw=0(&|$)/.test(location.search);
const K1223KSM_OFF = typeof location !== 'undefined' && /[?&]k1223ksm=0(&|$)/.test(location.search);
const K1225KZS_OFF = typeof location !== 'undefined' && /[?&]k1225kzs=0(&|$)/.test(location.search);
const K1223KZL_OFF = typeof location !== 'undefined' && /[?&]k1223kzl=0(&|$)/.test(location.search);
const K1224KG2_OFF = typeof location !== 'undefined' && /[?&]k1224kg2=0(&|$)/.test(location.search);
const K1224KGC_OFF = typeof location !== 'undefined' && /[?&]k1224kgc=0(&|$)/.test(location.search);
const K1223KHF_OFF = typeof location !== 'undefined' && /[?&]k1223khf=0(&|$)/.test(location.search);
const K1225KWC_OFF = typeof location !== 'undefined' && /[?&]k1225kwc=0(&|$)/.test(location.search);
function kinomeWaveCap(rt) {
  const W = rt._k780j?.wave, P = rt.player?.u, F = rt.flags;
  if (!W?.g?.units || rt._k780j.done || !P?.alive || rt.army?.duel || rt.t < (F.kwcAt || 0)) return;
  F.kwcAt = rt.t + 0.5;
  const mx = P.maxHp || 100, cap = P.hp < mx * 0.35 ? 1 : P.hp < mx * 0.6 ? 2 : 3;
  let n = 0;
  for (const u of W.g.units) {
    if (!u.alive || u.fleeing || u.target !== P || u === W.lead || ++n <= cap) continue;
    let best = null, bd = 22;
    rt.army.forNear(u.pos.x, u.pos.z, 22, (a) => { if (a.team !== P.team || !a.alive || a.isPlayer || a.isStruct || a.fleeing) return; const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); if (d < bd) { bd = d; best = a; } });
    u.target = best; u.atk = null; u.swing = null; u.aiT = best ? 2.5 : 1.5; kHoldBeside(u, best, P);
  }
}
const K1223KGX_OFF = typeof location !== 'undefined' && /[?&]k1223kgx=0(&|$)/.test(location.search);
const K1223KGP_OFF = typeof location !== 'undefined' && /[?&]k1223kgp=0(&|$)/.test(location.search);
const K1220KFC_OFF = typeof location !== 'undefined' && /[?&]k1220kfc=0(&|$)/.test(location.search);
kinome.k780HoldTick = (rt) => {
  // 12/26 13:40 UTC クラウド kinome の一時間の持ち主（act bot --mobile 描かず POSLOG_X 十七本：終の逆寄せの間、先手の本物が 50→0 と減るだけで一度も継ぎ足されず、
  //   名目二百余りが残り本物の枠も 40〜90／225 と空いているのに、波の通り道の味方が0。根＝逆寄せの間は戦の update が止まる〔jikanFrozen〕ので、
  //   update の中の本物の配り〔growQueue〕が一度も回らない）→ 逆寄せの間だけ、ここ（毎コマ回る口）から一・二秒ごとに先手の本物を四人ずつ五十人まで継ぎ足す
  //   （本人が近く軽い兵の無い時は、画面の外の本道の点から登らせる＝見える所で湧かせない・兵を消す事はしない・?k1226kvr=0 で前）
  { const F = rt.flags; if (!K1226KVR_OFF && rt.def.key === 'kinome' && F.step >= 1 && !F.lost && rt.t >= (F.kvrAt || 0)) { F.kvrAt = rt.t + 1.2; kinomeWaveRefill(rt); } }
  // 12/23 10:25 UTC クラウド kinome 持ち主（act bot 描かず --mobile 1005・1011 の三本とも『退』の締め・二本は 625・685秒で十二分に届かず）
  //   → 天王寺と同じく、十二分までは逆寄せの間の本人の命を二割六分より下げない（『退』は命二割二分で締まる・遊ぶ人にも効く・?k1223khf=0 で前）
  if (!K1223KHF_OFF && (rt.t || 0) < 720) { const mu = rt.player?.u; if (mu?.alive && mu.hp < (mu.maxHp || 100) * 0.26) mu.hp = (mu.maxHp || 100) * 0.26; }
  if (K1220KFC_OFF || KW_OFF) return;
  // 12/23 02:00 UTC クラウド kinome 持ち主（act bot 0120〜0141 の十五本中十一本が『退』の締め・六本が十二分に届かず：次の新手は本人が四分の一を討つと出るので、
  //   前の波の残り十〜二十人が本人の辺りに居るまま次の二十五人が重なり、本人を狙う兵が三十・囲まれて五秒で命八割から二割）
  //   → 波の間に、前の波の残り（『取って返す新手』で逃げていない兵・本人の六十m 内）が八人より多い間は、次の波を出すのを待つ（一つの間で二十五秒まで・十四分半まで・?k1223kgp=0 で前）
  const S0 = rt._k780j, pu0 = rt.player?.u;
  if (!K1223KGP_OFF && S0 && !S0.wave && S0.gap != null && S0.i > 0 && pu0?.alive && rt.army?.units) {
    if (S0._gpI !== S0.i) { S0._gpI = S0.i; S0._gp0 = rt.t; S0._gpN = 0; }
    // 12/23 10:00 UTC クラウド kinome 持ち主（0850-kinome-3 の終の逆寄せで本人の二十五m 内の新手が 7→28→54 と重なり、本人は『避』のまま百四十秒討てず）
    //   → 待ちの上限を、残りの数で伸ばす（二十人より多ければ四十五秒、三十五人より多ければ六十秒まで・?k1223kgx=0 で前の二十五秒）
    const cap = K1223KGX_OFF ? 25 : ((S0._gpN || 0) > 35 ? 60 : (S0._gpN || 0) > 20 ? 45 : 25);
    if (rt.t - S0._gp0 < cap && rt.t < 870) {
      let n = 0;
      for (const u of rt.army.units) if (u.alive && !u.fleeing && !u.downed && u.group?.name === '取って返す新手' && Math.hypot(u.pos.x - pu0.pos.x, u.pos.z - pu0.pos.z) < 60) n++;
      S0._gpN = n;
      if (n > 8) S0.gap = Math.max(S0.gap, rt.t + 0.5);
    } else if (!K1224KGR_OFF && S0._gpR !== S0.i && (S0._gpN || 0) > 12) {
      // 12/24 15:40 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1522-kinome-3 の位置の記録 546〜885秒：待ちの上限を過ぎると
      //   前の波の残りの上に次の二十五人が重なり、本人の二十五m 内の新手が 22→52→78→97 と積もって、本人は息五〜十二の『避』のまま三百四十秒討0）
      //   → 待ちの上限を過ぎてもなお残りが十二人より多ければ、前の波の残りの組は引き上げさせてから次の新手を出す（討ち取りには数えない・?k1224kgr=0 で前）
      S0._gpR = S0.i;
      let r = 0;
      for (const g of rt.army.groups || []) {
        if (g.name !== '取って返す新手' || g.routed || !(g.count > 0)) continue;
        g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false;
        try { rt.army.routStep?.(g, 0); } catch (e) { /* そのまま */ }
        r += g.count || 0;
      }
      if (r) (S0.log || (S0.log = [])).push(`${rt.t | 0}:引${r}`);
    }
  }
  // 12/25 13:40 UTC クラウド kinome 持ち主（act bot 描かず --mobile THREE_LOCAL 1321-kinome：終の段が七百八秒に始まり（十二分の命の床の後）、一の波十九人が
  //   本人一人（味方0）を囲み、寄四のまま命百→二十を十秒で削って『退』の締め＝逆寄せの本人の討0）→ 主郭・観音丸と同じく、逆寄せの間に本人を狙う波の兵は
  //   三人まで（命六割を割れば二人・三割五分を割れば一人）。あぶれた兵は二十二m 内の味方へ掛からせ、味方が無ければ本人の脇で間を置く（数・刃は同じ・?k1225kwc=0 で前）
  if (!K1225KWC_OFF && rt.def?.key === 'kinome') kinomeWaveCap(rt);
  const W = rt._k780j?.wave, pu = rt.player?.u;
  if (!W?.g || !pu?.alive || W.g.focus !== pu) return;
  const tired = rt.player.maxSta && rt.player.sta < rt.player.maxSta * 0.3;
  if (pu.hp <= (pu.maxHp || 100) * 0.7 || pu.mobbed || tired) W.g.focus = null;
};

export { kinome };
// 越前の谷の木を、林の共有の杉・雑木（world_vegetation の形と材質）で植える所。道の肩より三メートル以上低い裾だけ。
export function echizenValleyGroves() {
  const out = [];
  for (let i = 1; i < ROAD.length; i++) {
    const [ax, az] = ROAD[i - 1], [bx, bz] = ROAD[i];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (!len) continue;
    for (let m = 0; m < len; m += 24) for (const side of [-1, 1]) for (let j = 0; j < 2; j++) {
      const x = ax + dx * m / len, z = az + dz * m / len, offset = side * (28 + j * 20);
      const px = x - dz / len * offset, pz = z + dx / len * offset;
      if (inCourt(px, pz) || nearestRoadDist(px, pz) < 20 || height(px, pz) > height(x, z) - 3) continue;
      out.push({ x: px, z: pz, r: 6, n: 3, kind: out.length % 3 === 2 ? 'broad' : 'sugi' });
    }
  }
  return out;
}

// 山城の高さ（kaito 10/3）：本物の山の比高に近づける。麓の陣は今まで通りの高さ、本丸のほうへ向かって高くなる（yamalift.js）
// 下地と盛土を含む主郭と麓（後詰の位置）の差を約320mにする。道の点・広さは保つ。
const LIFT = { x: KX(0), z: KZ(31), tx: 0, tz: KZ(-30), w: KX(60), R: 600, rise: 254.2 };

// 道の点の高さを一度だけ取り、切岸と折れ目の傾きをならす。
let ROAD_BEDS = null, ROAD_GRID = null;
const ROAD_CELL = 32, ROAD_RADIUS = Math.SQRT2 * ROAD_CELL / 2;
// この縄張りの平場は全て長方形。外縁からの距離も準備して、肩の幅を滑らかにつなぐ。
const COURT_BOUNDS = KINOME_PLAN.kuruwa.map((k) => ({
  x0: Math.min(...k.poly.map((p) => p[0])), x1: Math.max(...k.poly.map((p) => p[0])),
  z0: Math.min(...k.poly.map((p) => p[1])), z1: Math.max(...k.poly.map((p) => p[1])),
}));
function height(x, z) {
  if (!ROAD_BEDS) {
    ROAD_BEDS = [];
    for (const line of KINOME_ROADS) {
      for (let i = 0; i + 1 < line.length; i++) {
        const [ax, az] = line[i], [bx, bz] = line[i + 1];
        const dx = bx - ax, dz = bz - az;
        ROAD_BEDS.push({ ax, az, dx, dz, l2: dx * dx + dz * dz, h0: heightRaw(ax, az), h1: heightRaw(bx, bz) });
      }
    }
    // 中心の値と勾配の上限から、格子内のどこでも最小・最大になれない区間だけ省く。
    // 遠い区間も高さの上下限へ効くため、単なる距離で切らない。
    ROAD_GRID = new Map();
    for (let iz = -40; iz <= 40; iz++) for (let ix = -40; ix <= 40; ix++) {
      const cx = (ix + 0.5) * ROAD_CELL, cz = (iz + 0.5) * ROAD_CELL;
      const values = [];
      let minD = Infinity, minU = Infinity, maxL = -Infinity;
      for (const r of ROAD_BEDS) {
        const t = Math.max(0, Math.min(1, ((cx - r.ax) * r.dx + (cz - r.az) * r.dz) / (r.l2 || 1)));
        const d = Math.hypot(cx - r.ax - r.dx * t, cz - r.az - r.dz * t), h = r.h0 + (r.h1 - r.h0) * t;
        const e = (Math.abs(r.h1 - r.h0) / (Math.sqrt(r.l2) || 1) + 0.45) * ROAD_RADIUS + 1e-7;
        values.push({ r, d, u: h + d * 0.45, l: h - d * 0.45, e });
        minD = Math.min(minD, d + ROAD_RADIUS); minU = Math.min(minU, h + d * 0.45 + e); maxL = Math.max(maxL, h - d * 0.45 - e);
      }
      ROAD_GRID.set(iz * 1000 + ix, values.filter((v) => v.d - ROAD_RADIUS <= minD || v.u - v.e <= minU || v.l + v.e >= maxL).map((v) => v.r));
    }
  }
  let bd = Infinity, upper = Infinity, lower = -Infinity;
  for (const r of ROAD_GRID.get(Math.floor(z / ROAD_CELL) * 1000 + Math.floor(x / ROAD_CELL)) || ROAD_BEDS) {
    const t = Math.max(0, Math.min(1, ((x - r.ax) * r.dx + (z - r.az) * r.dz) / r.l2));
    const d = Math.hypot(x - r.ax - r.dx * t, z - r.az - r.dz * t);
    const h = r.h0 + (r.h1 - r.h0) * t;
    bd = Math.min(bd, d);
    // 近くの折れ同士の高さも合わせ、道の横断方向に急な段差を作らない。
    upper = Math.min(upper, h + d * 0.45);
    lower = Math.max(lower, h - d * 0.45);
  }
  const roadH = (upper + lower) * 0.5;
  const raw = heightRaw(x, z);
  // 郭の中は土塁と床を保つ。外の山道は地形の約十五メートルの格子より広く肩をならす。
  // 細い腰だけを持ち上げると、格子の頂点一つが尖った尾根になる。
  let courtD = Infinity;
  for (const k of COURT_BOUNDS) courtD = Math.min(courtD,
    Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1)));
  const spread = Math.min(1, courtD / 24);
  const half = 2.8 + 5.2 * spread, end = 9 + 15 * spread;
  const t = Math.max(0, Math.min(1, (end - bd) / (end - half))), k = t * t * (3 - 2 * t);
  let normal = bd <= half ? roadH : bd >= end ? raw : raw + (roadH - raw) * k;
  // 観音丸の木戸の前（木ノ芽だけ）：九十九折りの最後の折れは東から斜めに木戸へ入り、木戸の南は四m で十二m 落ちる切岸だった。
  // 寄せ手が木戸の口から南へ押し出されて切岸に取り付き、本道の折れから見上げると岩の壁だけで木戸も道も見えなかった
  // （11/19 02:55 写真 kannon_gate_kirigishi_0255）。木戸の外の十六m を道の高さの平場にし、四十m までで元の斜面へ戻す。
  // 地形の格子（約十五m）でも見える広さにする。郭の中は変えない。
  if (this?.battleKey !== 'echizen' && courtD > 0) {
    const dg = Math.hypot(x - GATE_KANNON.x, z - GATE_KANNON.z);
    // 平場の縁を十四m→十六m、戻りを三十m→四十m に（03:50：縁の外が四m で十八m 落ちる新しい切岸になっていた）
    if (dg < 40) {
      const u = Math.min(1, (40 - dg) / 24), w = u * u * (3 - 2 * u) * Math.min(1, courtD / 4);
      normal += (roadH - normal) * w;
    }
  }
  // 道の横の谷（木ノ芽だけ・11/19）：副郭から主郭への本道は郭の高さで谷を渡り、道の外は五m で十七m 落ちて、
  // 落ちた人は三十五度より急な壁に囲まれて登れなかった（中学生の bot が (22,77) の谷底で二百八十秒）。
  // 道より低い所だけ、道から三十度ほどの斜面で持ち上げ、落ちても歩いて道へ戻れるようにする（道より高い所は変えない。副郭・主郭は尾根の上の道の両脇が郭の中でも五十m の崖だったので郭の中にも効かせる）。
  if (this?.battleKey !== 'echizen' && bd < 90) normal = Math.max(normal, roadH - Math.max(0, bd - half) * 0.55);
  // 越前の道だけ、格子二つ分の肩を広げる。郭の高さ・山の比高・堀は保つ。
  if (this?.battleKey !== 'echizen' || courtD === 0 || bd >= 72) return normal;
  const shoulder = Math.max(0, bd - 16) * .28;
  const gentle = Math.max(roadH - shoulder, Math.min(roadH + shoulder, raw));
  const a = Math.min(1, courtD / 24), b = Math.min(1, (72 - bd) / 32);
  const blend = a * a * (3 - 2 * a) * b * b * (3 - 2 * b);
  return normal + (gentle - normal) * blend;
}

// 越前でだけ使う足元と目線。共通のカメラや、別の入口の木ノ芽峠は変えない。
function echizenGateSteps(rt, gate) {
  const W = rt.world, pos = [], uv = [], indices = [], col = [];
  // 一枚の明るい帯に見えないよう、石ごとに大きさ・向き・濡れた色をずらし、所々を抜いて土を見せる（10/28）。
  let seed = 4513; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 横幅全体を一番高い点へ持ち上げると、谷側に石の壁ができる。
  // 踏み石ごとに地面へ沿わせ、兵が歩く土の高さは変えない。
  const sn = Math.sin(START.heading), cs = Math.cos(START.heading);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) {
    const first = pos.length / 3;
    const left = -1.5 + j + .02, right = left + .96;
    const front = -4 + i * 7 / 12 + .02, back = front + 7 / 12 - .04;
    // 急な法面へ石を貼ると、継ぎ目だけ明るい黒い板の坂に見える。
    // 踏み石を据えられる勾配だけに残し、急な所は元の土を見せる。
    const x = gate.x + cs * (left + right) / 2 + sn * (front + back) / 2;
    const z = gate.z - sn * (left + right) / 2 + cs * (front + back) / 2;
    if (W.slopeTan(x, z) > .28) continue;
    if (rnd() < .22) continue;
    const cx = (left + right) / 2 + (rnd() - .5) * .2, ca = (front + back) / 2 + (rnd() - .5) * .12;
    const hw = (right - left) / 2 * (.62 + rnd() * .3), hd = (back - front) / 2 * (.7 + rnd() * .35);
    const tw = (rnd() - .5) * .5, ct = Math.cos(tw), st = Math.sin(tw), shade = .32 + rnd() * .22;
    for (const [qs, qa] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
      const ls = qs * hw * (.85 + rnd() * .3), la = qa * hd * (.85 + rnd() * .3);
      const side = cx + ls * ct - la * st, along = ca + ls * st + la * ct;
      const x = gate.x + cs * side + sn * along, z = gate.z - sn * side + cs * along;
      pos.push(x, W.heightAt(x, z) + .035, z);
      uv.push(side * .85, along * .85);
      col.push(shade * 1.02, shade, shade * .9);
    }
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ map: stoneTex(), color: 0xffffff, vertexColors: true,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.rgb = vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.96, 0.94, 0.86);');
  };
  const stones = new THREE.Mesh(geo, mat);
  stones.receiveShadow = true; rt.scene.add(stones);
}

// 生まれる兵にも三通りの色を使う。人数・武器・下知は変えない。
function echizenDressUnits(rt) {
  const A = rt.army, spawn = A.spawn, addUnit = A.addUnit, pose = A.poseSpear;
  const color = new THREE.Color(), shades = [.78, 1, 1.22], hats = [0x282a30, 0x393a40, 0x50515a];
  // 幅二歩の余分な下限を外し、元の隊列を保って門前の後列を詰める。兵数と技は同じ。
  for (const g of A.groups) g.spacing = Math.max(g.spacing || 1, 1.35);
  for (const u of A.units) if (!u.isPlayer) u.passCarry = (u.id % 5 - 2) * .14;
  A.poseSpear = function (u, dt, engaged) {
    pose.call(this, u, dt, engaged);
    if (!engaged && !u.poseTarget && !u.isPlayer && !u.mounted && !u.swing && !u.atk && !u.jinchu && !(u.woundRest > .01)) {
      u.hand.rotation.x += u.passCarry || 0;
      u.hand.rotation.y += (u.passCarry || 0) * .8;
    }
  };
  // 一隊の指定を塗り替えず、一人を作る所で三色を順に渡す。後から補充する兵にも使う。
  let serial = 0;
  A.addUnit = function (group, options) {
    if (options.type === 'ashigaru' && !options.name && !options.sohei) {
      const v = serial++ % 3;
      color.setHex(options.armor ?? (group.team === 0 ? ODA.armor : IKKO.armor)).multiplyScalar(shades[v]);
      options = { ...options, armor: color.getHex(), hatColor: hats[v] };
    }
    const u = addUnit.call(this, group, options);
    if (!u.isPlayer) u.passCarry = (u.id % 5 - 2) * .14;
    return u;
  };
  A.spawn = function (group, list) {
    group.spacing = Math.max(group.spacing || 1, 1.35);
    return spawn.call(this, group, list);
  };
}

function echizenValley(rt) {
  const W = rt.world, slope = new THREE.Color(0x7b8871);
  for (const mesh of [W.terrain, W.farLand]) {
    if (!mesh) continue;
    const mat = mesh.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => `${key}|越前の谷霞`;
    mat.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      shader.vertexShader = 'varying vec2 vPassEdge;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvPassEdge = (modelMatrix * vec4(transformed, 1.0)).xz;');
      const fog = THREE.ShaderChunk.fog_fragment.replace('float fogHf = exp(-clamp(vFogOff.y, -30.0, 120.0) * 0.024);',
        'float fogHf = exp(-clamp(vFogOff.y, -30.0, 120.0) * 0.012);').replace('vec3 fogC = fogColor;',
        `vec3 fogC = mix(fogColor, vec3(${slope.r.toFixed(5)}, ${slope.g.toFixed(5)}, ${slope.b.toFixed(5)}), smoothstep(0.0, 32.0, -vFogOff.y) * 0.28);`).replace(
        'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );',
        `gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );
         float edgeD = max(abs(vPassEdge.x), abs(vPassEdge.y));
         float edgeK = smoothstep(${(W.half - 40).toFixed(1)}, ${W.half.toFixed(1)}, edgeD) * (1.0 - smoothstep(${(W.half + 8).toFixed(1)}, ${(W.half + 80).toFixed(1)}, edgeD));
         gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, edgeK);`);
      shader.fragmentShader = 'varying vec2 vPassEdge;\n' + shader.fragmentShader.replace('#include <fog_fragment>', fog);
    };
    mat.needsUpdate = true;
  }
  // 越前は谷の木を林の共有の杉・雑木で植える（def.valleyGroves）。交差した板の杉は作らない（切り絵に見えた。10/29）。
  if (W.def.valleyGroves) return;
  // 折れ点だけでなく道の両肩に沿って低い裾を探す。樹冠は一つの束で描く。
  const sites = [];
  for (let i = 1; i < ROAD.length; i++) {
    const [ax, az] = ROAD[i - 1], [bx, bz] = ROAD[i];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (!len) continue;
    for (let m = 0; m < len; m += 24) for (const side of [-1, 1]) for (let j = 0; j < 2; j++) {
      const x = ax + dx * m / len, z = az + dz * m / len, offset = side * (28 + j * 20);
      const px = x - dz / len * offset, pz = z + dx / len * offset, y = W.heightAt(px, pz);
      if (inCourt(px, pz) || nearestRoadDist(px, pz) < 20 || y > W.heightAt(x, z) - 3) continue;
      sites.push({ x: px, z: pz, y });
    }
  }
  const mat = new THREE.MeshLambertMaterial({ color: 0x34483c });
  // 谷底の影まで白く飽和させず、奥へ薄くなる森の層を残す。
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>',
      THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );',
        'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor * 0.78 );'));
  };
  // 越前の谷だけ。横に広い多面体を、幹から三段の枝葉へ続く杉の形に替える。
  // 一つの形と材質を全ての木で使い、描く束も人数も増やさない。
  const profile = [[0, 0], [.10, 0], [.10, .9], [1, .9], [.42, 2.5],
    [.76, 2.1], [.25, 3.6], [.48, 3.1], [0, 4.8]].map(([x, y]) => new THREE.Vector2(x, y));
  let forestGeo;
  if (W.def.naturalValleyTrees) {
    // 本数と一束の描画を保ち、閉じた三角の杉を枝間の抜ける共有の絵へ替える。
    // 三方向へ浅く折り、横から一枚の板になるのを避ける。従来の百十二面から二十四面へ。
    const parts = [];
    for (let j = 0; j < 3; j++) {
      const g = new THREE.PlaneGeometry(2.4, 5.4, 2, 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .22);
      g.computeVertexNormals(); g.translate(0, 2.4, 0); g.rotateY(j * Math.PI / 3); parts.push(g);
    }
    forestGeo = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    mat.map = leafTex('treeCedar'); mat.color.setHex(0x758766);
    mat.alphaTest = .42; mat.side = THREE.DoubleSide;
    mat.onBeforeCompile = shader => {
      shader.vertexShader = 'varying float vValleyDistance;\n' + shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nvValleyDistance = length(mvPosition.xyz);');
      shader.fragmentShader = 'varying float vValleyDistance;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>',
        `#include <alphatest_fragment>
         float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
         if (grain > smoothstep(1.2, 4.5, vValleyDistance)) discard;`);
    };
  } else forestGeo = new THREE.LatheGeometry(profile, 7);
  const forest = new THREE.InstancedMesh(forestGeo, mat, sites.length);
  const d = new THREE.Object3D(), color = new THREE.Color();
  for (let i = 0; i < sites.length; i++) {
    const p = sites[i];
    d.position.set(p.x, p.y - .15, p.z); d.rotation.set(0, i * .7, 0);
    d.scale.set(3.2 + i % 3 * .35, 2 + i % 4 * .18, 3.2 + i % 3 * .35);
    d.updateMatrix(); forest.setMatrixAt(i, d.matrix);
    color.setHex(i % 3 === 0 ? 0x82957c : i % 3 === 1 ? 0xa8b59d : 0xc0c6ac);
    forest.setColorAt(i, color);
  }
  W.viewCull([forest], 0); rt.scene.add(forest);
}

function echizenGateView(rt) {
  const gates = [rt.flags.gateKannon, rt.flags.gateKinome, rt.flags.gateSaikoji, rt.flags.gateHachibuse];
  const parts = [];
  for (const gate of gates) if (gate.frame) gate.frame.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.geometry.computeBoundingBox();
    const mat = mesh.material.clone(); mesh.material = mat;
    parts.push({ mesh, mat, gate, opacity: mat.opacity, transparent: mat.transparent, depthWrite: mat.depthWrite, faded: false });
  });
  const P = rt.player, tick = P.updateCamera, box = new THREE.Box3();
  const target = new THREE.Vector3();
  const ray = new THREE.Ray(), direction = new THREE.Vector3(), hit = new THREE.Vector3();
  P.updateCamera = function (dt, camera) {
    tick.call(this, dt, camera);
    const u = this.u, p = camera.position;
    // 位置の補正は峠の視点にまとめ、木戸では屋根を透かすだけにする。
    target.copy(u.pos); target.y += 1.4;
    direction.subVectors(target, p); const viewLength = direction.length();
    ray.set(p, direction.normalize());
    for (const part of parts) {
      part.mesh.updateWorldMatrix(true, false);
      box.copy(part.mesh.geometry.boundingBox).applyMatrix4(part.mesh.matrixWorld);
      // 屋根からカメラが離れても、本人が木戸を通る間と目線を塞ぐ間は透かす。
      const frame = part.gate.frame;
      const nearGate = Math.hypot(u.pos.x - frame.position.x, u.pos.z - frame.position.z) < 7;
      const blocksView = ray.intersectBox(box, hit) !== null && hit.distanceToSquared(p) <= viewLength * viewLength;
      const faded = !rt.game.photo && (nearGate || box.distanceToPoint(p) < 4 || blocksView);
      if (faded === part.faded) continue;
      part.faded = faded; part.mat.opacity = faded ? part.opacity * .12 : part.opacity;
      part.mat.transparent = faded || part.transparent;
      part.mat.depthWrite = faded ? false : part.depthWrite; part.mat.needsUpdate = true;
    }
  };
}

function echizenPassView(rt) {
  const W = rt.world, P = rt.player, heightAt = W.heightAt;
  // 長い城名を任務と行き先へ重ねず、携帯でも操作の文が読める短さにする。
  const obj = rt.obj, marker = rt.marker;
  rt.obj = function (id, text, kind, local) {
    if (id === '_gate') text = '木戸を打ち破れ';
    return obj.call(this, id, text, kind, local);
  };
  rt.marker = function (id, pos, label, options) {
    if (id === '_gate') {
      const original = label;
      label = typeof original === 'function' ? () => original().replace(/^.*を打つ所/, '木戸の前') : '木戸の前';
    }
    return marker.call(this, id, pos, label, options);
  };
  // 描く三角形に足とカメラを合わせ、斜面へ足が沈むずれをなくす。
  W.heightAt = function (x, z) {
    return Math.abs(x) < this.half && Math.abs(z) < this.half
      ? surfaceY(this, x, z) : heightAt.call(this, x, z);
  };
  // 観音丸の盛土だけ、草・石の混じる土へ。絵は面の三方向へ同じ実寸で貼る。
  const originalMat = W.terrain.material, terrainMat = originalMat.clone(), compile = originalMat.onBeforeCompile;
  const terrainKey = originalMat.customProgramCacheKey();
  terrainMat.customProgramCacheKey = () => `${terrainKey}|越前観音丸の盛土`;
  terrainMat.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb *= col;', `
      float courtEdge = max(max(${KX(-30).toFixed(4)} - vWP.x, vWP.x - ${KX(2).toFixed(4)}),
        max(${KZ(-120).toFixed(4)} - vWP.z, vWP.z - ${KZ(-90).toFixed(4)}));
      float soilK = 1.0 - smoothstep(4.0, 20.0, courtEdge);
      if (soilK > 0.0) {
        vec3 sw = abs(gN); sw *= sw; sw /= max(0.001, sw.x + sw.y + sw.z);
        vec3 soil = texture2D(tDirt, vWP.zy * 0.23).rgb * sw.x
          + texture2D(tDirt, vWP.xz * 0.23).rgb * sw.y + texture2D(tDirt, vWP.xy * 0.23).rgb * sw.z;
        vec3 gravel = texture2D(tStone, vWP.zy * 0.23).rgb * sw.x
          + texture2D(tStone, vWP.xz * 0.23).rgb * sw.y + texture2D(tStone, vWP.xy * 0.23).rgb * sw.z;
        vec3 plants = texture2D(tGrass, vWP.zy * 0.23).rgb * sw.x
          + texture2D(tGrass, vWP.xz * 0.23).rgb * sw.y + texture2D(tGrass, vWP.xy * 0.23).rgb * sw.z;
        vec3 mixedSoil = mix(soil * vec3(0.78, 0.84, 0.72), gravel * 0.85,
          0.18 + smoothstep(0.5, 0.75, macro2) * 0.25);
        mixedSoil = mix(mixedSoil, plants * 0.8, 0.18 + smoothstep(0.45, 0.7, macro) * 0.2);
        // 後の杉林の色や橙の頂点色で、草と石の斑を塗りつぶさない。
        float bankK = soilK * smoothstep(0.08, 0.3, 1.0 - abs(gN.y));
        col = mix(col, mixedSoil, bankK);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), bankK);
      }
      diffuseColor.rgb *= col;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float gateSoil = 1.0 - smoothstep(4.0, 20.0, max(
        max(${KX(-30).toFixed(4)} - vWP.x, vWP.x - ${KX(2).toFixed(4)}),
        max(${KZ(-120).toFixed(4)} - vWP.z, vWP.z - ${KZ(-90).toFixed(4)})));
      outgoingLight = mix(outgoingLight, max(outgoingLight, diffuseColor.rgb * 0.65), gateSoil);
      #include <opaque_fragment>`);
  };
  W.terrain.material = terrainMat;
  echizenValley(rt);
  const tick = P.updateCamera, target = new THREE.Vector3(), candidate = new THREE.Vector3();
  const best = new THREE.Vector3(), settled = new THREE.Vector3();
  const lifts = [2.4, 3.2], downLifts = [1.6, 2.4, 3.2];
  const radii = [6, 4, 2.5], downRadii = [9, 6, 4];
  const clearView = (to) => {
    for (let j = 1; j <= 12; j++) {
      const f = j / 12, x = target.x + (to.x - target.x) * f, z = target.z + (to.z - target.z) * f;
      if (target.y + (to.y - target.y) * f < W.heightAt(x, z) + .35) return false;
    }
    return P.camBlockHit(target, to) === null;
  };
  let wasDown = false, active = false, probeT = 0;
  P.updateCamera = function (dt, camera) {
    tick.call(this, dt, camera);
    const u = this.u, down = !u.alive;
    if (rt.game.photo || (!down && (this.aiming || this.fpK > .5))) {
      active = false; probeT = 0; return;
    }
    target.copy(u.pos); target.y += down ? .7 : 1.4;
    const slope = Math.max(Math.abs(W.heightAt(u.pos.x + 6, u.pos.z) - u.pos.y),
      Math.abs(W.heightAt(u.pos.x - 6, u.pos.z) - u.pos.y),
      Math.abs(W.heightAt(u.pos.x, u.pos.z + 6) - u.pos.y),
      Math.abs(W.heightAt(u.pos.x, u.pos.z - 6) - u.pos.y));
    if (!down && slope < 2 && camera.position.distanceToSquared(target) > 9 && clearView(camera.position)) {
      active = false; probeT = 0; return;
    }
    probeT -= dt;
    if (down !== wasDown || probeT <= 0) {
      probeT = .35;
      const yaw = Math.atan2(camera.position.x - u.pos.x, camera.position.z - u.pos.z);
      let score = Infinity;
      // 斜面の外側を優先し、壁と地面を通らない向き・高さを選ぶ。
      for (const radius of down ? downRadii : radii) for (const lift of down ? downLifts : lifts) for (let i = 0; i < 8; i++) {
        const angle = yaw + i * Math.PI / 4;
        const x = u.pos.x + Math.sin(angle) * radius, z = u.pos.z + Math.cos(angle) * radius;
        candidate.set(x, Math.max(u.pos.y + lift, W.heightAt(x, z) + 1.2), z);
        // 土を避けるために上空へ逃げる候補は使わず、横へ回れる側を探す。
        const cost = candidate.y - u.pos.y + Math.min(i, 8 - i) * .8 + (down ? 9 - radius : 6 - radius) * .6;
        // 既に選んだ安全な候補より悪い位置へ、地面・柵の線を繰り返し引かない。
        if (cost >= score || candidate.y - target.y > radius * .55 || !clearView(candidate) || this.camInSolid?.(candidate)) continue;   // 11/19 K168：家の当たりの四角の内（屋根の下）の候補は選ばない
        score = cost; best.copy(candidate);
      }
      if (score < Infinity) {
        if (!active || down !== wasDown) settled.copy(best);
        active = true;
        if (down) probeT = 1;
      } else active = false;
      wasDown = down;
    }
    if (!active) return;
    settled.lerp(best, Math.min(1, dt * 4));
    // 補間の途中で柵へ入る場合も、調べた安全な位置へ戻す。
    if (!clearView(settled) || settled.y < W.heightAt(settled.x, settled.z) + .8)
      settled.copy(best);
    camera.position.copy(settled);
    if (this.camClampSolid?.(camera.position)) settled.copy(camera.position);   // 11/19 K168：補間の途中で家の中へ入ったら胸の方へ寄せて外へ
    camera.up.set(0, 1, 0); camera.lookAt(target);
    this.camPos.copy(settled);
  };

  // 短い土留めの段・露出した根・小石。本道の外の郭や門へは重ねない。
  const marks = [];
  for (let i = 1; i < ROAD.length; i++) {
    const [ax, az] = ROAD[i - 1], [bx, bz] = ROAD[i], dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    for (let s = 5; s < len - 3; s += 9) {
      const x = ax + dx * s / len, z = az + dz * s / len;
      if (!inCourt(x, z) && Math.hypot(x - GATE_KANNON.x, z - GATE_KANNON.z) > 12)
        marks.push({ x, z, nx: -dz / len, nz: dx / len, yaw: Math.atan2(-dx, dz) });
    }
  }
  const steps = W.def.noPassPlanks ? null : new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x82715a, map: dirtTex(), roughness: 1 }), marks.length);
  const roots = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 5),
    new THREE.MeshStandardMaterial({ color: 0x594730, roughness: 1 }), marks.length);
  const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0x858071, map: stoneTex(), roughness: 1 }), marks.length * 2);
  const dummy = new THREE.Object3D();
  // 越前だけ、留め木の両端・根の両端を描く地面へ合わせる。
  // 準備時の行列を使い回し、兵の足場や当たりは変えない。
  const fitted = W.def.groundedPassDetails;
  const detailMatrix = new THREE.Matrix4(), rootAxis = new THREE.Vector3(), upAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < marks.length; i++) {
    const p = marks[i];
    // 広い箱を地面へ突き出さず、短い留め材を土へ埋める。
    dummy.position.set(p.x, W.heightAt(p.x, p.z), p.z);
    dummy.rotation.set(0, p.yaw, 0); dummy.scale.set(2.4, .14, .35);
    dummy.updateMatrix();
    if (steps && fitted) {
      const cx = Math.cos(p.yaw), sz = Math.sin(p.yaw);
      const h = surfaceY(W, p.x, p.z) - .025;
      const across = (surfaceY(W, p.x + cx * 1.2, p.z - sz * 1.2)
        - surfaceY(W, p.x - cx * 1.2, p.z + sz * 1.2)) / 2.4;
      const along = (surfaceY(W, p.x + sz * .175, p.z + cx * .175)
        - surfaceY(W, p.x - sz * .175, p.z - cx * .175)) / .35;
      detailMatrix.set(cx * 2.4, 0, sz * .35, p.x,
        across * 2.4, .14, along * .35, h,
        -sz * 2.4, 0, cx * .35, p.z, 0, 0, 0, 1);
      steps.setMatrixAt(i, detailMatrix);
    } else if (steps) steps.setMatrixAt(i, dummy.matrix);
    const x = p.x + p.nx * 2.7, z = p.z + p.nz * 2.7;
    dummy.position.set(x, W.heightAt(x, z) + .04, z);
    dummy.rotation.set(Math.PI / 2, 0, p.yaw + .55); dummy.scale.set(.09, 1.8, .09);
    if (fitted) {
      const angle = p.yaw + .55, dx = Math.sin(angle) * .9, dz = -Math.cos(angle) * .9;
      const a = surfaceY(W, x - dx, z - dz), b = surfaceY(W, x + dx, z + dz);
      rootAxis.set(dx * 2, b - a, dz * 2);
      dummy.scale.y = rootAxis.length();
      dummy.quaternion.setFromUnitVectors(upAxis, rootAxis.normalize());
      dummy.position.y = (a + b) / 2 + .02;
    }
    dummy.updateMatrix(); roots.setMatrixAt(i, dummy.matrix);
    for (let j = 0; j < 2; j++) {
      const side = j ? -1 : 1, sx = p.x + p.nx * side * 3.4, sz = p.z + p.nz * side * 3.4;
      dummy.position.set(sx, W.heightAt(sx, sz) + .08, sz);
      dummy.rotation.set(.2, i + j, .3); dummy.scale.set(.32 + i % 3 * .06, .18, .28);
      dummy.updateMatrix(); stones.setMatrixAt(i * 2 + j, dummy.matrix);
    }
  }
  roots.receiveShadow = true; stones.receiveShadow = true;
  if (steps) {
    steps.receiveShadow = true;
    W.viewCull([steps, roots, stones], 0); rt.scene.add(steps, roots, stones);
  } else {
    W.viewCull([roots, stones], 0); rt.scene.add(roots, stones);
  }
}
