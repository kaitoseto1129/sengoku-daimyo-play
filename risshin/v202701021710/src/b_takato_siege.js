// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { useTerrain } from './asset_manifest.js';
// ======================================================================
// 攻城 C7・C9　高遠城の戦い・縄張り版（docs/siege-plan.md C7・C9／siege-spec.md 57・62・69章）
// 天正十年（1582）三月二日。武田の城々が次々に開く中、信玄の五男・仁科盛信だけは高遠城に籠もり降らなかった。
// 織田信忠の手が城を攻め、その日のうちに落ちた。ここは castle_plan.js の縄張り（castles/takato.js）・
// 門（siege_gate.js）・梯子（siege_ladder.js）・区域制圧（siege_zones.js）・城の頭（siege_ai.js）を
// 使った縄張り版（旧い b_takato.js の読み口もこの一戦を参照する）。
// C9：攻め方で結果が変わる【城62】。①大手だけ ②大手で引きつけて搦手 ③西の切岸を梯子で
//      ④二の丸を取って本丸の口へ射手を寄せる、の四つ（軍議・window.__takatoStrategy で選ぶ）。
// ======================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RANKS } from './state.js';
import { sfx, signal } from './audio.js';
import { nm, wallLine } from './bhelp.js';
import { SH, shSide, enemyGroup, shPos, shMe, shGhostTick } from './takato/side.js';   // K661：両軍の側（元の戦と武田編 d14 が同じ setup・update を使う）
import { distToPolyline } from './world.js';
import { demRelief, demDetail } from './dem.js';
let tkDem = null;
let HEIGHT_FN = null, HEIGHT_DEM = null, ROAD_SEGMENTS = null, BRIDGE_SEGMENTS = null;
useTerrain('dem_takato', (data) => { tkDem = data; HEIGHT_DEM = null; HEIGHT_FN = null; ROAD_SEGMENTS = null; BRIDGE_SEGMENTS = null; });
import { heightOf, inPoly, buildCastlePlan, buildCastlePlanSteps, makeLordKeep } from './castle_plan.js';
import { horiboriHeight, kabukiGate, goten, castleMat } from './castle_parts.js';
import { palisade, castleBoardFence, nobori, makeKitBatch, finalizeKitBatch, village, solidCircle, solidRect, solidSeg, tawara, lumber, hatazao, jinmaku, kagaribiBatch } from './props.js';
import { S as SETTINGS } from './settings.js';
import { reset as flReset, groundAt } from './floors.js';
import { jikanFrozen, jikanOn } from './k780_jikan.js';
import { localClear, mountainWay } from './army_local_way.js';
import { clearFoot } from './cover_guide.js';
import { makeSiegeZones, siegeFighter } from './siege_zones.js';
import { siegeStages } from './siege_stages.js';
import { makeGate, updateGates, resetGates } from './siege_gate.js';
import { makeNawabari } from './nawabari.js';
import { tick as tkStuck } from './takato/stuck.js';
import { isTouch } from './touch.js';
import { FUJIN } from './fujin_layout.js';   // 12/01 クラウドす（K659）：携帯だけ布陣の表の空きを引く
import { tkMihari } from './takato/mihari.js';   // 12/12：兵の見張り（b_takato.js から移した）
import { takatoMemCap } from './takato/memcap.js';   // K659 11/30：携帯の本物の兵を 250 の内へ（b_takato.js と同じ手）
import { takatoWrapK1227 } from './takato/k1227wrap.js';   // 12/27 23:10：b_takato.js に書かれて効いていなかった包みを遊ぶ高遠へ
import { askThen } from './b_opening.js';
import { placeLadder, startClimb, knockDown, updateLadders, resetLadders } from './siege_ladder.js';
import { makeButai, butaiTick } from './butai.js';
import { tickTabas, tabaInteractTick, announceAdvance, makeTabaAdvance, addTaba, tabaMat } from './taketaba.js';
import { logEvent } from './senkyo.js';
import { battleEvent, EVENT_COMMANDER_ADVANCE, EVENT_RETREAT, EVENT_REINFORCEMENT } from './battle_events.js';
import { volleyAll, leanAll } from './b_mid.js';
import {
  TAKATO_PLAN as TAKATO_BASE_PLAN, TAKATO_BUILDINGS, OTE, GATE_NI, GATE_HON, KARAMETE, GATE_HODOIN, CLIFF_Z, NISHI_X,
  ROAD_OTE, ROAD_KARAMETE, ROAD_NISHI, ROAD_YODOU, BRIDGES,
} from './castles/takato.js';

// 三峰川の断崖の上に、空堀で分かれた七曲輪を土と木で建てる。
// 共用の縄張りは写して使い、ほかの戦の城を変えない。
const K1756O2_SAN = (typeof location === 'undefined' || !/[?&]k1756o2v=0(&|$)/.test(location.search));   // 見た目の直し：既定で入（司令塔 12/29・箱の測り 入 31.1／切 32.5ms・携帯の真似 入 190〜193／切 203〜211ms・?k1756o2v=0 で前）   // 12/28 K1756 O2：三の丸の壁を透ける木柵に（下の wallOpt）
const TAKATO_PLAN = { ...TAKATO_BASE_PLAN,
  // 枝先まで道と高低差を調べ、寄せ道と急な切岸へ逆茂木を掛けない。
  sakamogiMaxRise: 2,
  // 土塁は既存の地形に含まれる。細分の違う薄皮を重ねると、
  // 高画質の切岸だけ明暗の三角形が交互に露出する。
  terrainBanks: true,
  // 土の切岸は内外をつなぐ。縁の直外だけ二・七メートル落とす共通の段差を作らない。
  continuousEdges: true,
  kuruwa: TAKATO_BASE_PLAN.kuruwa.map((k) => ({
  ...k,
  // 台地の高さを全曲輪と建物で共用する。外の地面だけ高くしない。
  level: () => castleBase(0, 0) + k.level,
  // 本丸・二の丸・大手は板塀、低い脇曲輪は透ける木柵。既存の切岸と空堀を見せる。
  // 12/28 K1756 O2（文句表 高遠城「三の丸と二の丸が同じ板壁で、どの曲輪か分からない」）：外の三の丸も脇曲輪と同じ透ける木柵にし、板塀は二の丸・本丸・大手だけ（曲輪の格を壁で見分ける）。既定で入（kaito 12/29 K1794・?k1756o2=0 で前）
  wallOpt: { ...k.wallOpt, openFence: k.kind === 'koshi' || k.id === 'san_north' || K1756O2_SAN && k.id === 'san',
    // 脇の段は写真の細杭と二段の横木。高さ・控え・壊れる区画は保つ。
    lightFence: k.kind === 'koshi' || k.id === 'san_north' || K1756O2_SAN && k.id === 'san',
    // 八巡目：写真の板塀に合わせ、角材の笠を薄い板葺きへ替え、縦板の目地を見せる。
    // この縄張りは各辺の左が曲輪内。狭間の上下の横桟を内側だけへ通す。
    // 共通部品の明示指定を使い、高さ・狭間・虎口・壊れ方と他の戦は変えない。
    boardCap: true, boardSeams: true, boardRailsSide: 1,
    // 11/8 critic60（八1）：のっぺりした一枚の焦げ茶の板に見えた。柱間ごとに沈みと建て起こしの差を付ける
    unevenBoards: true,
    // 切岸と道の坂に合わせ、下段の板だけを地面へ埋める。狭間と虎口は保つ。
    groundBoards: true },
})),
  // 四角い囲いは作らず、冠木門と短い柵の喰違いにする。
  koguchi: TAKATO_BASE_PLAN.koguchi.map((g) => ({ ...g, kind: g.kind === 'masu' ? 'kuichigai' : g.kind })),
  // 城内の井楼は屋根を載せた高い丸太組み。床・梯子・守兵も同じ高さを使う。
  // 11/6 critic60：本丸・二の丸に梯子の付いた高い井楼が四つ五つ並び、大手脇には柱の上の箱の物見が浮いていた。
  // 天正の高遠は土塁と塀の土の城（伊那市の解説：櫓は江戸の物）。井楼・物見は置かず、塀と門と主殿だけにする。
  yagura: [],
  // 主殿も堂と同じ薄い板葺きの入母屋。主殿だけ残っていた厚い檜皮の軒を替える。
  lordSeat: { ...TAKATO_BASE_PLAN.lordSeat, templeBoardRoof: true },
};

const CLEAR_BOUNDS = TAKATO_BASE_PLAN.kuruwa.map((k) => ({ x0: Math.min(...k.poly.map((p) => p[0])), x1: Math.max(...k.poly.map((p) => p[0])), z0: Math.min(...k.poly.map((p) => p[1])), z1: Math.max(...k.poly.map((p) => p[1])) }));

const hi = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
import { jinkeiBuild } from './jinkei.js';
import { flagTexture } from './textures.js';
import { rockShape, rockTuftShape, groundRocks } from './rock_shape.js';
import { stoneTex } from './nature.js';
import { NAKA, nakaFind } from './naka.js';
import { timeslipField } from './timeslip_field.js';
import { evPerson } from './b_ev6.js';
import { isEn, addEn } from './i18n.js';
import { MEM_BUDGET } from './device_tier.js';
import { TW, twp } from './takato/wide.js';   // 12/09 クラウドす K834：城と切岸・川は絵図のまま、大手の東の寄せ道と陣・西の尾根だけ倍   // 11/22 K564 記憶の予算（後続の備えを予算の内で送る）
// 11/21 クラウド高遠の持ち主（K564・iPhone 高 30秒の描く回数 312〜325）：幟は高さごとに別の形で、高さが七通り（4〜5.2）あったため
//   幟の束（props.js noboriBatch）が高さ×布の三形ずつに割れて二十九あった。形は家ごとに一つの高さ（織田 4.8・武田 4.5）で作り、
//   元の高さは組の縦の伸び縮みで写す（見た目の高さは今まで通り）
const TK_NB_H = { oda: 4.8, yose_takeda_black: 4.5 };
// 11/21 クラウド高遠の持ち主（K564）：大手・搦手の先手が押し立てる竹束（四つの組で十〜二十）は一つずつ LOD で描き、
//   近い形（細竹の束・一つ約五万頂点）が本人の前に十並ぶと描く回数も十増えた。動く束は近い形・遠い形の二つの束（InstancedMesh）に
//   まとめて描く（形・材質・近遠の切り替え 28m は今まで通り）。光らせた束・隠した束・倒れた束は今まで通り一つずつ描く
const _tkV = new THREE.Vector3();
// 12/12 20:50 クラウド高遠の持ち主（重さ・iPhone 高 178秒 描く回数 208）：据え置き・据えた後の竹束（三十束・一つ 4308 三角の素の Mesh）は
//   静かな物の束（static_batch）に入らないか、運んで据えた束は行列が変わって束から外れ、一つずつ十三回描いていた。
//   十六m の升ごとに一つの InstancedMesh にまとめて描く（形・材質・置き場は同じ。光らせた束・透かした束・升の外の束は今まで通り一つずつ。?k1212tfi=0 で前）
const TFI = !/[?&]k1212tfi=0(&|$)/.test(globalThis.location?.search || '');
function tkTabaFixedDraw(rt, list) {
  const F = rt.flags;
  let T = F.tkTabaFix;
  if (!T) {
    const tb0 = list.find((tb) => tb.m.isMesh && !tb.m.isLOD && tb.m.material === tabaMat());
    if (!tb0) return;
    T = F.tkTabaFix = { g: tb0.m.geometry, mat: tabaMat(), cells: new Map() };
  }
  for (const c of T.cells.values()) c.n = 0;
  for (const tb of list) {
    const m = tb.m;
    if (!m.isMesh || m.isLOD) continue;
    const ok = m.parent === rt.scene && m.visible && m.geometry === T.g && m.material === T.mat;
    if (!ok || (m.layers.mask === 0 && !m.userData.tkInst)) {   // 束（static_batch）が描いている物には触らない
      if (m.userData.tkInst) { m.userData.tkInst = false; m.layers.mask = 1; }
      continue;
    }
    const key = Math.floor(tb.x / 16) * 1000 + Math.floor(tb.z / 16);
    let c = T.cells.get(key);
    if (!c) {
      const im = new THREE.InstancedMesh(T.g, T.mat, 16); im.count = 0; im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.matrixAutoUpdate = false; im.userData.noFreeze = im.userData.noMerge = im.userData.noBatch = true;
      rt.scene.add(im); c = { im, n: 0, sig: '' }; T.cells.set(key, c);
    }
    if (c.n >= 16) { if (m.userData.tkInst) { m.userData.tkInst = false; m.layers.mask = 1; } continue; }
    m.userData.noBatch = true; m.userData.tkInst = true; m.layers.mask = 0;
    m.updateMatrixWorld();
    c.im.setMatrixAt(c.n++, m.matrixWorld);
  }
  for (const c of T.cells.values()) {
    const im = c.im; im.count = c.n; im.visible = c.n > 0;
    if (!c.n) continue;
    // 行列が変わった時だけ GPU へ送り、球を作り直す（据えた束は動かない）
    const a = im.instanceMatrix.array; let s = c.n;
    for (let i = 0; i < c.n * 16; i += 16) s += a[i + 12] * 7.1 + a[i + 14] * 3.3 + a[i + 13] + a[i] * 1.7 + a[i + 2];
    if (s !== c.sig) { c.sig = s; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
  }
}
// 送信済みと同じ行列なら、転送と境界球の計算を省く。送信用の配列をそのまま使う。
function tkTabaMatrix(im, index, matrix) {
  const dst = im.instanceMatrix.array, src = matrix.elements, at = index * 16;
  for (let i = 0; i < 16; i++) {
    if (dst[at + i] === Math.fround(src[i])) continue;
    im.setMatrixAt(index, matrix); im.userData.tkMoved = true;
    return;
  }
}
function tkTabaFlush(im, count) {
  const changed = im.count !== count || im.userData.tkMoved;
  im.count = count; im.visible = count > 0;
  if (count && changed) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
  im.userData.tkMoved = false;
}
function tkTabaDraw(rt) {
  const F = rt.flags, cam = rt.camera, list = F.tabas;
  if (!list || !cam) return;
  if (TFI) tkTabaFixedDraw(rt, list);
  let T = F.tkTaba;
  if (!T) {
    const tb0 = list.find((tb) => tb.van && tb.m.isLOD && tb.m.levels.length >= 2);
    if (!tb0) return;
    const mk = (o) => { const im = new THREE.InstancedMesh(o.geometry, o.material, 24); im.count = 0; im.castShadow = o.castShadow; im.receiveShadow = o.receiveShadow;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.matrixAutoUpdate = false; im.userData.noFreeze = im.userData.noMerge = im.userData.noBatch = true; rt.scene.add(im); return im; };
    const L0 = tb0.m.levels[0].object, L1 = tb0.m.levels[1].object;
    // 11/28 クラウド高遠の持ち主（K564・iPhone 高の三角形 97万で織田の戦の一番上）：近い束（一つ1.6万三角・影でもう一度）が
    //   二十八m の内に十並び、48秒の一コマで33万三角（影込み）を占めた。携帯は他の戦の竹束（def.tabaLite）と同じ十四m で遠い形へ替える
    T = F.tkTaba = { near: mk(L0), far: mk(L1), gNear: L0.geometry, gFar: L1.geometry, mat: tabaMat(), dist: isTouch ? Math.min(14, tb0.m.levels[1].distance) : tb0.m.levels[1].distance, cand: new Array(list.length * 2), nCand: 0 };
  }
  const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, D2 = T.dist * T.dist;
  let nN = 0, nF = 0;
  T.nCand = 0;
  for (const tb of list) {
    const m = tb.m;
    if (!tb.van || !m.isLOD || m.levels.length < 2) continue;
    const a = m.levels[0].object, b = m.levels[1].object;
    const ok = m.parent === rt.scene && m.visible && a.geometry === T.gNear && b.geometry === T.gFar && a.material === T.mat && b.material === T.mat && nN < 24 && nF < 24;
    if (!ok) { a.layers.mask = b.layers.mask = 1; continue; }
    a.userData.noBatch = b.userData.noBatch = true;
    a.layers.mask = b.layers.mask = 0;
    m.updateMatrixWorld(true);
    _tkV.setFromMatrixPosition(m.matrixWorld);
    const dx = _tkV.x - cx, dy = _tkV.y - cy, dz = _tkV.z - cz;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < D2) {
      if (isTouch) {
        // 距離順の入れ物を使い回す。同距離の束は元の順のままにする。
        const c = T.cand; let i = T.nCand;
        while (i > 0 && c[i - 2] > d2) { c[i] = c[i - 2]; c[i + 1] = c[i - 1]; i -= 2; }
        c[i] = d2; c[i + 1] = tb; T.nCand += 2;
      } else tkTabaMatrix(T.near, nN++, a.matrixWorld);
    } else tkTabaMatrix(T.far, nF++, b.matrixWorld);
  }
  // 11/28 クラウド高遠の持ち主（K564）：携帯は十四m の内でも近い形は近い順に四束まで（48秒の一コマで近い束が九＝14.8万三角）。残りは遠い形
  if (isTouch && T.nCand) {
    const c = T.cand;
    for (let i = 0; i < T.nCand; i += 2) {
      const m = c[i + 1].m;
      if ((i < 8 || nF >= 24) && nN < 24) tkTabaMatrix(T.near, nN++, m.levels[0].object.matrixWorld);
      else if (nF < 24) tkTabaMatrix(T.far, nF++, m.levels[1].object.matrixWorld);
    }
  }
  tkTabaFlush(T.near, nN);
  tkTabaFlush(T.far, nF);
}
function tkNobori(world, x, z, kind, h) {
  const H = TK_NB_H[kind] || h, g = nobori(world, x, z, kind, H);
  if (H !== h) g.scale.y *= h / H;
  return g;
}
// K516 英語版：英語の時だけ高遠の字の表を読む（日本語の時は読まない・重さ0）。b_takato.js もここを通る
if (isEn()) { try { addEn((await import('./i18n_takato.js')).default); } catch (e) {} }

// 使番が先手へ伝える合図。既存の合成音を使い、札は一枚だけ短く出す。
function siegeSignal(rt, kind, text) {
  signal(kind, 0, 0.85);
  rt.flags.siegeSignal = kind;   // 合図は音と使番の声だけ。右上へ説明の二行目を出さない（kaito 五1）
  if (kind === 'kakari') rt.after(3, () => {
    if (!rt.over && !rt.flags.ending && rt.player.u.alive) sfx('toki', 0.65);
  });
}

// 右上の一行：時の順の番号①〜⑥を頭に付け、段ごとに字を固定し、前の段へ戻さない（kaito 三1・三3）。
const STAGE_MARK = '①②③④⑤⑥';
const STAGE_TEXT = [
  '東の大手道から、大手門へ寄せよ',
  '大手門前で、城兵を迎え撃て',
  '退く城兵を追い、大手門から三の丸へ入れ',
  '土橋を渡り、二の丸門を抜けよ',
  '本丸門を破り、主殿の奥の間へ進め',
  '本丸の旗に集まり、味方と守れ',
];   // 織田家編の読み口（b_takato.js の TK_STAGE_TEXT）と同じ言い方
// 主人公の交戦は、全滅・曲輪の制圧とは別に確かめる。
// 四秒より早く自ら討った時も、城兵を受けた働きとして残す。
// 11/10 クラウドの流し（携帯の bot）：出撃の兵に当たらないまま開いた門から三の丸へ入り、三十三人討っても②のまま刻限まで進まなかった。
//   主人公が三の丸で八人討てば、出撃を受けきった事にする。味方の討ち取りだけでは果たさない。
const K1211TK = !/[?&]k1211tk=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 クラウド 高遠の一時間の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が消える」）：K1211TK の外しは本人から七十m の距離だけを見て、
//   画面に映る逃げる兵も一コマで外していた → 画面の外（u.offscreen）か霧の奥（カメラから百七十m 先）の兵だけ外す（映る兵は走り続けて画面の外へ出てから・?k1225tko=0 で前）
const K1225TKO = !/[?&]k1225tko=0(&|$)/.test(globalThis.location?.search || '');
const HR = !/[?&]k1212hr=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 18:40 助けの的を放す
const HW = !/[?&]k1213hw=0(&|$)/.test(globalThis.location?.search || '');   // 12/13 01 助けの間でも塀越しの的を放す
export function receivedSally(F) { return (F.sallyContact || 0) >= 4 || !!F.sallyPlayerKill || (F.sallyInteriorKills || 0) >= 8; }

// 大手の木戸から出る二組も、控えと同じ迎撃の相手として数える。
// 門前で実際に斬り合っても、所属の違いで②が残り続けないようにする。
function sallyFoe(F, u) {
  return u.group === F.reserveDef.real ||
    !!F.sallyRelief && u.group === F.sallyRelief.real ||
    !!F.masuSally && u.group === F.masuSally ||
    !!F.gateBrawl && (u.group === F.gateBrawl[2] || u.group === F.gateBrawl[3]) ||
    u.group === F.sanSpear.real && Math.hypot(u.pos.x - OTE.x, u.pos.z - OTE.z) < 12;
}

// 落城と余韻は同じ条件で始める。城主の最期だけでは旗を守ったことにしない。
export function canWinTakato(rt) {
  const F = rt.flags;
  return !rt.over && !F.ending && rt.player.u.alive && receivedSally(F) &&
    !!F.sanFell && !!F.niFell && !!F.honFell && (F.metLord != null || F.keep?.down) &&
    !!(F.keep?.down || F.keepFell) && F.honHold >= 12;
}

// 近くで味方と戦っているだけでは、主人公が城兵を受けた時間にしない。
function sallyContactTick(rt, dt) {
  const F = rt.flags, p = rt.player.u;
  if (SH.flip) { if (F.sallyBegun) F.sallyContact = Math.max(F.sallyContact || 0, 4); return; }   // K661：d14 の本人は城兵の側
  // 退き始めた城兵を追って実際に斬り合った時間も、迎撃の働きに数える。
  if (receivedSally(F) || F.sanFell) return;
  // 開いた大手門から先に入った時は、三の丸で本人が受ける刃も数える。
  // 出撃の組だけを待ち続けず、八人を討つ前でも実際の四秒の交戦で進める。
  const inside = F.gates.oteOuter.opened && F.gates.oteInner.opened &&
    F.C.kuruwa.san.test(p.pos.x, p.pos.z) &&
    Math.abs(p.pos.y - rt.world.heightAt(p.pos.x, p.pos.z)) < 3;
  // 出撃の組が崩れた後も、門前で別の城兵と交えた刃を迎撃に数える。
  const atGate = F.sallyBegun && Math.hypot(p.pos.x - OTE.x, p.pos.z - OTE.z) < 12;
  for (const u of rt.army.units) {
    if (!sallyFoe(F, u) && !(u.team !== p.team && (atGate ||
        inside && F.C.kuruwa.san.test(u.pos.x, u.pos.z)))) continue;
    if (!siegeFighter(u) || u.noTarget || Math.abs(u.pos.y - p.pos.y) >= 2 ||
        Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) >= 3.5) continue;
    // 弓・鉄砲の構え時間を、城兵と刃を交えた時間へ足さない。
    const receiving = u.atk?.target === p && !u.atk.ranged && !u.atk.bow || u.swing?.target === p && !u.swing.done;
    const attacking = p.atk?.target === u && !p.atk.ranged && !p.atk.bow || p.swing?.target === u && !p.swing.done;
    if ((receiving || attacking) && !rt.army.wallBetween(p.pos, -1, u.pos)) {
      if (attacking) F.sallyAtk = true;   // 12/11：本人が自分で打ち込んだ（下の時の切りの条件）
      F.sallyContact = (F.sallyContact || 0) + dt;
      return;
    }
  }
}

// 城兵が追わない後方の列や、道の脇へ迎撃の印を戻さない。
// 深手の時は城兵と同じ門前までに絞り、退いた先へ追わせない。
const SALLY_FRONT = { x: 97, z: 0 };
const SF1219 = !/[?&]k1219sf=0(&|$)/.test(globalThis.location?.search || '');
function sallyReceiver(rt) {
  const F = rt.flags, player = shMe(rt), p = player.pos;   // K661：d14 では元の本人（織田）の代わり
  const limit = player.hp < player.maxHp * 0.5 ? 97 : TW.wx(112);
  let nearest = null, best = Infinity;
  // 12/12 15:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1527 の 91秒★★・POSLOG 1534・1540：打って出た控えが門前 (77,−3) で
  //   味方の先手と斬り合ったまま動かず〔下知で寄せ直しても斬り合いを離れない〕、本人は印 (97,0) で二十m 離れて六秒なにも起きなかった）：
  //   命が半分より上の本人の八歩の内に城兵が六秒いなければ、印を斬り合いの場（本人に一番近い打って出た城兵）へ送る（兵は足さない・?k1212sp=0 で前）
  const troops = F.sallyRelief || F.reserveDef;
  if (F._spNearT != null && rt.t - F._spNearT > 6) F._spFront = true;   // 一度送れば、着いて城兵が近くなっても槍の列へ戻さない
  if (player.hp >= player.maxHp * 0.5 && F._spFront && troops?.real && !F.sallyReturning &&
      !/[?&]k1212sp=0(&|$)/.test(globalThis.location?.search || '')) {
    for (const u of troops.real.units) {
      if (!u.alive || u.fleeing || u.woundOut || u.pos.x < 74 || Math.abs(u.pos.y - p.y) >= 3) continue;
      const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      if (d < best) { best = d; nearest = u; }
    }
    if (nearest) return nearest.pos;
  }
  for (let i = 0; i < 3; i++) {
    const g = (i === 0 ? F.oteSpear : i === 1 ? F.reserve : F.dan2)?.real;
    if (!g || g.routed) continue;
    for (const u of g.units) {
      if (!siegeFighter(u) || u.noTarget || Math.abs(u.pos.y - p.y) >= 3 ||
          u.pos.x < 92 || u.pos.x > limit || Math.abs(u.pos.z) > 4) continue;
      // 12/19 08:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0749-2 の 35秒★★・0748 の POSLOG：印『味方の槍の列』が本人の隣の槍に付いて
      //   本人と一緒に動き、着いたまま六秒なにも起きない〔城兵はまだ門の内の道〕）：本人に一番近い槍でなく、列の一番前（門に近い・x の小さい）槍へ印を置く
      //   （城兵が先に当たる所へ本人を出す・兵は足さない・?k1219sf=0 で前）
      const d = SF1219 ? u.pos.x : (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      if (d < best && !rt.army.wallBetween(p, -1, u.pos)) { best = d; nearest = u; }
    }
  }
  return nearest ? nearest.pos : SALLY_FRONT;
}

// 控えが討たれて別の組が出る時も、同じ迎撃先の印を引き継ぐ。
function markSally(rt) {
  rt.marker('sally', () => sallyReceiver(rt), '味方の槍の列');
}

// 控えが先に討たれた時も、既存の三の丸の槍を大手へ出す。
// 人を足したり、待つだけで迎撃を果たした扱いにはしない。
function sallyReliefTick(rt) {
  const F = rt.flags;
  // 11/18 19:35 持ち主（act bot：控えが味方に討たれ尽くしてから三の丸の槍が二の丸の脇から百m 歩き、本人が門前で敵0のまま七十秒待った）：
  //   控えの戦える者が三人を切り、本人の二十m 内に一人もいなければ、代わりの組を出す（尽きるのを待たない。
  //   本人がまだ控えと斬り合っている時に出すと、門前で二組と塀の鉄砲に挟まれて倒れた）
  if (receivedSally(F) || F.sanFell || F.step < 1) return;
  if (!F.sallyRelief && !deadB(F.reserveDef)) {
    const pp = shPos(rt);
    const live = F.reserveDef.real.units.filter((u) => u.alive && !u.fleeing && !u.woundOut && !u.noTarget);
    if (live.length > 2 || live.some((u) => Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 20)) return;
  }
  const b = F.sallyRelief || F.sanSpear;
  if (deadB(b)) return;
  if (!F.sallyRelief) {
    F.sallyRelief = b;
    F.sallyN = b.real.units.filter(siegeFighter).length;
    F.sallyOut = true; F.sallyOutT = rt.t; F.sallyUntil = 0; F.sallyReturning = false; F.sallyBegun = true;
    markSally(rt);
    for (const q of F.sallyGates) {
      if (q.gate === F.gates.gateNi) continue;
      q.passed = true;
      if (!q.gate.breached) q.gate._openNow(false);
    }
    setRoute(b, [...ROAD_OTE.slice(1, 8).reverse(), [97, 0]]);
    rt.say('森長可', '三の丸から城兵が出るぞ！　大手門前で迎え撃て！', 4);
  }
}

function mainObj(rt, stage) {
  const F = rt.flags;
  if (stage > 1 && !receivedSally(F)) stage = 1;
  if (stage < (F.objStage ?? -1)) return;
  F.objStage = stage;
  // 12/19 07:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0748 の POSLOG：右上の札が六百秒「①東の大手道を進み、大手門へ寄せよ」のまま、
  //   本人は本丸で斬り合っていた）：右上の①〜⑥（goals5.js の takato）は F.tkStage で済を数えるが、織田編の高遠（この戦）では b_takato.js が読まれず
  //   tkStage が立たなかった → 段の札を出す所で、前の段までを済にする（?k1219ts=0 で前）
  if (!/[?&]k1219ts=0(&|$)/.test(globalThis.location?.search || '')) F.tkStage = Math.max(F.tkStage || 0, stage);
  const text = STAGE_MARK[stage] + '　' + STAGE_TEXT[stage];
  if (F.objText === text) return;
  F.objText = text; rt.obj('main', text, 'main', true);
}

// 備えごとの人数・細かな持ち場は復元値。総勢とは別に本物の兵を増やさない。
// 名の伝わらない持ち場に架空の将を置かず、旗と紋は既存の家の物で示す。
function sonaePlan(name, team, honjin, facing, rows) {
  const sn = Math.sin(facing), cs = Math.cos(facing);
  return { name, team, honjin, facing, sonae: rows.map(([id, role, general, soldiers, x, z, face, flag, mon, count = 0, w = 14, d = 8]) => ({
    id, role, general, soldiers, at: { right: (x - honjin.x) * cs - (z - honjin.z) * sn, front: (x - honjin.x) * sn + (z - honjin.z) * cs },
    facing: face, flag, mon, count, w, d, bindOnly: count === 0,
  })) };
}

// 作るのは準備時の軽い備えだけ。台本の近い兵・前進・退去を優先する。
function buildSonae(...a) { return drainSteps(buildSonaeK(...a)); }
function* buildSonaeK(rt, plans) {
  const hosts = [];
  for (const plan of plans) jinkeiBuild(rt, plan, (s, at) => {
    const h = rt.world.addDistantArmy({ ...at, w: s.w, d: s.d, count: s.count, facing: s.facing,
      team: SH.flip ? 1 - plan.team : plan.team, armor: plan.team ? 0x34302a : 0x2a2622, flagTex: flagTexture(s.flag), mon: s.mon,
      kind: 'mixed', general: s.general === '名は伝わらない' ? undefined : s.general, seed: 15810 + hosts.length });
    h.army.noWake = true;
    h.army.jinkeiGuard = true;
    hosts.push(h);
    return h;
  });
  return hosts;
}

// 信長公記巻十五の大手五将と西の信忠。曲輪別の将の配り・人数は復元。
// 伊那市の「数千の兵で数万の軍勢」に合わせ、三万対三千を表示の目安にする。
// 総勢と備えの帳面だけをそろえ、近い兵・遠景の人数は変えない。
const TAKATO_ATTACK = sonaePlan('両口の寄せ', 0, { x: -124, z: 0 }, Math.PI / 2, [
  ['nobutada', '本陣', '織田信忠', 10000, -124, 0, Math.PI / 2, 'oda', 'oda'],
  ['oteSpear', '大手の仕寄り', '森長可', 5000, TW.wx(127), 0, -Math.PI / 2, 'tsuru', 'tsuru'],
  ['reserve', '大手の控え', '河尻秀隆', 5000, TW.wx(149), 6, -Math.PI / 2, 'oda', 'none'],
  // 11/4 p100（kaito AF・AV4）：描いただけの遠い備え（近づくと消える）は置かない。帳面の人数だけ持つ。
  // 11/6 六版：布陣図の名は森長可・河尻秀隆と同じ「姓＋諱」にそろえる（名札の団忠正とも合わせる）。
  ['dan', '大手の第二陣', '団忠正', 4000, TW.wx(153), -16, -Math.PI / 2, 'oda', 'none'],
  ['mori', '大手の南脇', '毛利長秀', 3000, TW.wx(149), 28, -Math.PI / 2, 'oda', 'none'],
  ['ogasawara', '大手の北脇', '小笠原信嶺', 3000, TW.wx(129), -28, -Math.PI / 2, 'oda', 'none'],
]);
const TAKATO_DEFEND = sonaePlan('曲輪ごとの守り', 1, { x: -56, z: 0 }, Math.PI / 2, [
  ['honGuard', '本丸', '仁科盛信', 900, -49, 0, Math.PI / 2, 'takeda', 'takeda'],
  ['sanSpear', '三の丸と大手', '諏訪勝右衛門', 960, 73, -16, Math.PI / 2, 'takeda', 'takeda'],
  ['niSpear', '二の丸', '小山田昌行', 540, 10.625, 0, Math.PI / 2, 'takeda', 'takeda'],
  // K1984（docs/specs/shijitsu/takato.md）：搦手の守りは渡辺金大夫と伝える（布陣図 fujin_sat_oda2 と同じ）。?k1984=0 で前
  // 1/2 K1984-3：渡辺金大夫は公記の首注文に名がある（持ち場だけが伝え）ので名札の（伝え）を外す。?k0102tk=0 で前
  ['hodoinSpear', '西の搦手', (!/[?&]k1984=0(&|$)/.test(globalThis.location?.search || '')) ? ((/[?&]k0102tk=0(&|$)/.test(globalThis.location?.search || '')) ? '渡辺金大夫（伝え）' : '渡辺金大夫') : '名は伝わらない', 420, -76, 0, -Math.PI / 2, 'takeda', 'takeda'],
  ['reserveDef', '二の丸の控え', '名は伝わらない', 180, -4.25, 12, Math.PI / 2, 'takeda', 'takeda'],
]);
for (const p of [TAKATO_ATTACK, TAKATO_DEFEND]) for (const s of p.sonae) s.bind = (rt) => rt.flags[s.id];
// 団忠正の本物の隊は flags.dan2（寄せ道の奥の第二陣）。
TAKATO_ATTACK.sonae.find((s) => s.id === 'dan').bind = (rt) => rt.flags.dan2;

// 11/10 布陣図（docs/fujin/takato.md）：大手の後ろの四将（河尻・団・毛利・小笠原）の厚みを、千人に一本の幟と
//   毛利・小笠原の陣幕で見せる（軽い大軍は霧の手前で描かれず、近づくと消える備えは置かない＝kaito AV4）。
//   幟は備えの後ろ（東）に横一列。大手道（z が ±6 の内）には立てない。
function takatoOteJin(rt) {
  for (const s of TAKATO_ATTACK.sonae) {
    if (!['reserve', 'dan', 'mori', 'ogasawara'].includes(s.id)) continue;
    const x0 = TAKATO_ATTACK.honjin.x, z0 = TAKATO_ATTACK.honjin.z;
    const sn = Math.sin(TAKATO_ATTACK.facing), cs = Math.cos(TAKATO_ATTACK.facing);
    const x = x0 + s.at.right * cs + s.at.front * sn, z = z0 - s.at.right * sn + s.at.front * cs;
    const n = Math.round(s.soldiers / 1000);
    const half = (n - 1) / 2 * 3.2, side = z < 0 ? -1 : 1;
    const zc = Math.abs(z) - half < 7 ? side * (7 + half) : z;   // 列の端が大手道に掛かる時は道の外へずらす
    const onWay = (px, pz) => distToPolyline(px, pz, ROAD_OTE) < 12 || TAKATO_PLAN.paths.some((p) => distToPolyline(px, pz, p.pts) < 5) || PEOPLE_PATHS.some((pts) => distToPolyline(px, pz, pts) < 4);
    for (let i = 0; i < n; i++) {
      const px = x + 9 + (i % 2) * 1.2;
      let pz = zc + (i - (n - 1) / 2) * 3.2;
      for (let k = 0; k < 12 && onWay(px, pz); k++) pz += side * 2;
      if (!onWay(px, pz)) rt.scene.add(tkNobori(rt.world, px, pz, 'oda', 4.6));
    }
    if ((s.id === 'mori' || s.id === 'ogasawara') && !onWay(x + 16, z)) rt.scene.add(jinmaku(rt.world, x + 16, z, 8, 10, 4, { mon: 'oda' }));
  }
}

const ODA = { armor: 0x2a2622, flag: 'oda' };
const TAKEDA = { armor: 0x3a2622, flag: 'takeda' };

// ---------------- 地形：南は崖（三峰川）、西は切岸（梯子が要る）、北から緩く台地へ ----------------
function baseTerrain(x, z) {
  // 本丸の床から三峰川まで約80m。曲輪間の守りは段差でなく空堀。
  let h = 36;
  // 11/2 docs/battle_refs/takato.md：三峰川へは比高約80m。縁は竪堀の間で尾根が張り出して波打ち、
  // 上の急な切岸の下に、川まで林の急斜面が続き、川原で平らになる（一枚の真っ直ぐな壁にしない）。
  const edge = CLIFF_Z + Math.max(0, 3 + 3 * Math.sin(x * .045 + 1) + 1.5 * Math.sin(x * .13));
  const d = z - edge;
  let drop = d > 0 ? Math.min(30, d * 2.6) + Math.min(50, Math.max(0, d - 11) * 2.2) : 0;
  // 本丸の南西の崖。西口の幅六メートルの尾根は掘り残す。
  if (x < NISHI_X) {
    const side = Math.max(0, Math.abs(z) - 3);
    drop = Math.max(drop, Math.min(30, (NISHI_X - x) * 1.8) * (1 - Math.exp(-side * side / 28)));
  }
  h -= drop;
  if (z < -65) h -= Math.min(40, (-65 - z) * 1.6);
  if (x > 100) h -= Math.min(12, (x - 100) * .15);
  return h;
}
// 空堀と竪堀の窪みを見た目と歩く地形へ共通に反映する。
const HORI_FNS = TAKATO_PLAN.hori
  .map((h) => horiboriHeight(h.pts, { depth: h.deep ?? 2, width: h.w ?? 6 }));
function castleBase(x, z) { return baseTerrain(x, z); }
function baseWithHori(x, z) {
  let h = castleBase(x, z);
  for (let i = 0; i < HORI_FNS.length; i++) {
    const cut = HORI_FNS[i](x, z);
    // 台地の基準は本丸。堀の底は高い側の縁から測る。
    // 二ノ丸・三ノ丸間の底は本丸-2m（両縁から3〜5.5m）、本丸・二ノ丸間は本丸-7m（両縁から7〜8m）。
    h += cut * (i === 0 ? 2 / 5 : i === 1 ? 7 / 8 : 1);
  }
  return h;
}
const DEM_RELIEF = { xy: 2, cx: 0, cz: 0, inner: 170, fade: 40, scale: 0.1 };
// （HEIGHT_FN ほかの宣言は上の useTerrain の前へ移した・K516 12/01 kaito2：読み込みの順で宣言前に触れて d14 が始まらなかった）
// 東の月蔵山側へ逃れる里道。民の所在と道筋は推定復元で、当日の避難記録ではない。
// 南の三峰川・北の藤沢川へ渡らず、大手の寄せ道と西の切岸も避ける。
// 地形の根拠：伊那市「高遠城跡の魅力をご紹介」。東の城下は『長野県の地名』「高遠城下」。
const PEOPLE_PATHS = [
  [[-20, 66], [110, 66], [128, 76], [174, 76]],
  [[117, 67], [128, 76], [174, 76]],
  [[142, 76], [174, 76]],
];
const peopleRoute = (pts) => pts.map(([x, z]) => TW.fw(x, z));   // 12/09 K834：前の座標の道を広げた所で歩く
const WALK_ROADS = [[[-146, 0], ...ROAD_KARAMETE], ...TAKATO_PLAN.paths.filter((p) => p.kind !== 'nishi' && p.kind !== 'yodou').map((p) => p.pts), ...PEOPLE_PATHS];
// 台地の外の崖と谷の斜面に、高遠の実測の尾根と沢の凹凸を足す（国土地理院）。曲輪・堀・道から離れた所だけ。
const WALK_BOX = WALK_ROADS.map((pts) => ({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), z0: Math.min(...pts.map((p) => p[1])), z1: Math.max(...pts.map((p) => p[1])) }));
function demAway(x, z) {
  let out = Infinity;
  for (const k of CLEAR_BOUNDS) out = Math.min(out, Math.max(k.x0 - x, x - k.x1, k.z0 - z, z - k.z1, 0));
  let t = Math.max(0, Math.min(1, (out - 20) / 14));
  if (t <= 0) return 0;
  // 道の囲み（WALK_BOX）から二十メートル以上離れた道は、t を下げないので測らない（答えは前と同じ）。
  for (let i = 0; i < WALK_ROADS.length; i++) {
    const q = WALK_BOX[i];
    if (q.x0 - x >= 20 || x - q.x1 >= 20 || q.z0 - z >= 20 || z - q.z1 >= 20) continue;
    t = Math.min(t, Math.max(0, Math.min(1, (distToPolyline(x, z, WALK_ROADS[i]) - 10) / 10)));
  }
  return t;
}
function rawHeight(x, z) {
  let h = HEIGHT_FN(x, z) + (HEIGHT_DEM ? demRelief(HEIGHT_DEM, x, z, DEM_RELIEF) : 0);
  if (HEIGHT_DEM) { const a = demAway(x, z); if (a > 0) h += a * demDetail(HEIGHT_DEM, x, z, { xy: 2, win: 40, scale: 0.25 }); }
  return h;
}
function roadLevel(x, z) {
  // 勘助曲輪への枝道は谷底へ落とさず、台地西側の段としてつなぐ（高さは推定）。
  const west = TAKATO_PLAN.paths.find((p) => p.id === 'kansuke');
  for (let i = 0; i < west.pts.length; i++) if (west.levels[i] != null && Math.hypot(x - west.pts[i][0], z - west.pts[i][1]) < .001) return castleBase(0, 0) + west.levels[i];
  let level = -Infinity;
  for (const k of TAKATO_PLAN.kuruwa) if (inPoly(k.poly, x, z) || inPoly(k.poly, x - .001, z - .001) || inPoly(k.poly, x + .001, z + .001)) level = Math.max(level, k.level());
  return Number.isFinite(level) ? level : rawHeight(x, z);
}
function height(x, z) {
  if (!HEIGHT_FN) {
    HEIGHT_DEM = tkDem; HEIGHT_FN = heightOf(TAKATO_PLAN, baseWithHori, 3);
    // 段の境界で急変しない坂を準備時に作る。毎コマの配列・形・材質は増やさない。
    ROAD_SEGMENTS = [];
    for (const pts of WALK_ROADS) for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az;
      ROAD_SEGMENTS.push({ ax, az, dx, dz, l2: dx * dx + dz * dz || 1, ya: roadLevel(ax, az), yb: roadLevel(bx, bz) });
    }
    BRIDGE_SEGMENTS = BRIDGES.map((b) => {
      const dx = b.b[0] - b.a[0], dz = b.b[1] - b.a[1];
      return { ax: b.a[0], az: b.a[1], dx, dz, l2: dx * dx + dz * dz,
        len: Math.hypot(dx, dz), w: b.w,
        ya: roadHeight(b.a[0], b.a[1], rawHeight(b.a[0], b.a[1])),
        yb: roadHeight(b.b[0], b.b[1], rawHeight(b.b[0], b.b[1])) };
    });
  }
  const h0 = rawHeight(x, z);
  // 建物の四隅と縁側は曲輪の床へ水平に据える。
  for (const b of TAKATO_BUILDINGS) {
    const dx = x - b.at[0], dz = z - b.at[1], c = Math.cos(b.rot), s = Math.sin(b.rot);
    if (Math.abs(dx * c - dz * s) <= b.w / 2 + .3 && Math.abs(dx * s + dz * c) <= b.d / 2 + .3) return rawHeight(b.at[0], b.at[1]);
  }
  const pathY = roadHeight(x, z, h0);
  // 土橋は地面を掘り残す。天端の道幅と両脇の土の斜面を、描画と歩く高さで共有する。
  for (const bridge of BRIDGE_SEGMENTS) {
    const projected = ((x - bridge.ax) * bridge.dx + (z - bridge.az) * bridge.dz) / bridge.l2;
    if (projected < -2 / bridge.len || projected > 1 + 2 / bridge.len) continue;
    const along = Math.max(0, Math.min(1, projected));
    const side = Math.abs((x - bridge.ax) * bridge.dz - (z - bridge.az) * bridge.dx) / bridge.len;
    const t = Math.max(0, Math.min(1, (bridge.w / 2 + 3 - side) / 3));
    if (t <= 0) continue;
    // 曲輪へ二メートル入るまで元の道幅へつなぐ。口の縁にも土橋の幅を残す。
    const end = Math.max(0, Math.min(1, (Math.min(projected, 1 - projected) * bridge.len + 2) / 2));
    return pathY + (bridge.ya + (bridge.yb - bridge.ya) * along - pathY)
      * t * t * (3 - 2 * t) * end * end * (3 - 2 * end);
  }
  return pathY;
}
function roadHeight(x, z, h0) {
  // 大手の外は道の肩を広げる。細い切り通しの両側が視界を塞がないようにする。
  const shoulder = x >= OTE.x && x <= 149 && Math.abs(z - OTE.z) < 14 ? 14 : 3.5;
  let best = shoulder, roadY = h0;
  for (const q of ROAD_SEGMENTS) {
    const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
    const d = Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t);
    if (d < best) { best = d; roadY = q.ya + (q.yb - q.ya) * t; }
  }
  const t = Math.max(0, Math.min(1, (shoulder - best) / (shoulder - 2)));
  const blend = t * t * (3 - 2 * t);
  return h0 + (roadY - h0) * blend;
}

// 門の数・場所・耐久の識別は保ち、土の喰違いを冠木門と柵で囲う。
// 二つの冠木門の持ち場と道順は保つ。四角く囲む枡形の三辺は作らない。
// ---------------- K651：戦場を建てる所（縄張りの塀・櫓・主殿・門・土塀・曲輪の暮らし・寄せ陣・春の地面） ----------------
// 城攻めの遊び（兵の備・門の守り・段・台詞）は作らない。ほかの家の同じ戦（武田編 d14 高遠城）は b_takato.js の takatoField(rt, 0) を呼び、
//   遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。team は城の側（織田の寄せ手の本人＝1・城兵の本人＝0）
export function* takatoSiegeField(rt, team = 1) {
  const F = rt.flags;
  yield 1; const C = yield* buildCastlePlanSteps(rt, TAKATO_PLAN, { baseHeight: castleBase, edgeW: 3, buildGates: false, buildTowers: true, life: true, team });
  yield 1; C.gateObjs = takatoGates(rt, team);
  yield 1; const earthMat = F.earthMat = takatoWallMaterial();   // takatoLife が rt.flags.earthMat を読む
  if (C.seat?.building) takatoEarthWalls(C.seat.building, earthMat);
  yield 1; yield* takatoLifeK(rt);
  yield 1; takatoSiegeStores(rt);
  yield 1; takatoOteJin(rt);
  takatoSpring(rt);
  yield 1; yield* takatoGroundK(rt);
  yield 1; const coldBreath = takatoBreath(rt);
  const rearShadows = takatoRearShadows(rt);
  // 束ねた杭も近い面だけなめらかに透かす。専用材質は支度時に共有する。
  const nearMats = new Map();
  rt.scene.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.userData.camNear) return;
    const fade = (source) => {
      if (!nearMats.has(source)) {
        const mat = source.clone(); mat.transparent = true; mat.depthWrite = false;
        mat.userData.camNearSmooth = true; nearMats.set(source, mat);
      }
      return nearMats.get(source);
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(fade) : fade(mesh.material);
  });
  return { C, earthMat, coldBreath, rearShadows };
}
function takatoGates(rt, team = 1) {
  const gates = {}, batch = makeKitBatch();
  // 冠木門は柱と冠木で組む。門前から横へ突き出す大きな反り屋根を載せない。
  // 扉・柱・通り幅・壊れる区画は同じ部品のまま、屋根の描画だけ省く。
  const gateOpt = { team, roof: false };
  // 開いた戸が通り道へ斜めに残り、通れる口と見た目が食い違わないようにする。
  const gateAt = (x, z, w, rot) => {
    const gate = kabukiGate(rt, x, z, w, rot, gateOpt);
    const open = gate.open;
    gate.open = () => {
      open();
      gate.door.userData.leaves.forEach((leaf, i) => { leaf.rotation.y = (i ? -1 : 1) * Math.PI / 2; });
    };
    return gate;
  };
  for (const g of TAKATO_PLAN.koguchi) {
    const [x, z] = g.at, rot = g.rot || 0;
    if (!Array.isArray(g.gate)) { gates[g.id] = gateAt(x, z, g.w, rot); continue; }
    const hs = g.size, turn = g.turn, ux = Math.sin(rot), uz = Math.cos(rot), px = turn * uz, pz = -turn * ux;
    const cx = x - ux * hs, cz = z - uz * hs;
    const P = (a, b) => [cx + px * a - ux * b, cz + pz * a - uz * b];
    const walls = [];
    // 内門の脇だけに短い柵を置く。口の前を箱形の広場で囲まない。
    for (const edge of [[hs, hs, hs, 1.6]]) {
      // 丸太の乱杭でなく、曲輪の塀と同じ縦板と柱の組み。当たり・耐久・区画は同じ。
      walls.push(...wallLine(rt, [P(edge[0], edge[1]), P(edge[2], edge[3])], { team, hp: 420, name: '虎口の柵', segLen: 8, mesh: castleBoardFence,
        meshOpt: { batch, h: 2.4, boardCap: true, boardSeams: true, groundBoards: true } }));
    }
    const [ix, iz] = P(hs, -hs * .35);
    gates[g.id] = { outer: gateAt(x, z, g.w1, rot),
      inner: gateAt(ix, iz, g.w2, rot + turn * Math.PI / 2), walls, plaza: { x: cx, z: cz } };
  }
  finalizeKitBatch(rt, batch);
  mergeGateFrames(rt, gates);
  return gates;
}
// 11/21 クラウド高遠の持ち主（K564）：門構え（柱・冠木・裏板）は動かず壊れない。門ごとの形を材質ごとに一つの形へ束ねる。
//   扉（開く・倒れる）は門ごとのまま。形が束ねられない材質は今まで通り一つずつ置く。
function mergeGateFrames(rt, gates) {
  const byMat = new Map();
  for (const g of Object.values(gates)) for (const o of g.outer ? [g.outer, g.inner] : [g]) {
    if (!o || !o.frame) continue;
    o.frame.updateWorldMatrix(true, true);
    o.frame.traverse((m) => {
      if (!m.isMesh || Array.isArray(m.material)) return;
      let e = byMat.get(m.material);
      if (!e) byMat.set(m.material, e = { geos: [], cs: m.castShadow, rs: m.receiveShadow, cb: !!m.userData.camBlock });
      e.geos.push(m.geometry.clone().applyMatrix4(m.matrixWorld));
    });
    o.frame.removeFromParent();
  }
  for (const [mat, e] of byMat) {
    const merged = e.geos.length > 1 ? (mergeGeometries(e.geos) || mergeGeometries(looseGeos(e.geos))) : null;
    for (const geo of merged ? [merged] : e.geos) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = e.cs; mesh.receiveShadow = e.rs; mesh.userData.camBlock = e.cb;
      rt.scene.add(mesh);
    }
    if (merged) for (const geo of e.geos) geo.dispose();
  }
}
// 束ねられない時は、全部が持つ属性だけ残し、形の変化（morph）を外して揃える（props.js の mergeLoose と同じ考え）
function looseGeos(parts) {
  const names = Object.keys(parts[0].attributes).filter((k) => parts.every((p) => p.attributes[k] && p.attributes[k].itemSize === parts[0].attributes[k].itemSize));
  const indexed = parts.every((p) => p.index);
  return parts.map((p) => {
    const q = indexed ? p : p.index ? p.toNonIndexed() : p;
    for (const k of Object.keys(q.attributes)) if (!names.includes(k)) q.deleteAttribute(k);
    q.morphAttributes = {}; q.morphTargetsRelative = false;
    return q;
  });
}
// 共通の主殿・堂は白い塗壁なので、この戦だけ土色へ替える。
// 共用材質に色を塗らず、一つの材質を主殿と堂で使い回す。
function takatoEarthWalls(building, material) {
  for (const mesh of building.mesh.children)
    if (mesh.material === castleMat('plaster')) mesh.material = material;
}
// 写真の土壁のように、軒下の乾いた土と裾の雨染みを分ける。高遠だけの一枚を共有する。
function takatoWallMaterial() {
  const mat = castleMat('plaster').clone(); mat.color.setHex(0x967959);
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const ctx = cv.getContext('2d'), shade = ctx.createLinearGradient(0, 0, 0, 256);
  shade.addColorStop(0, '#d5c7ae'); shade.addColorStop(.2, '#f1e7d3');
  shade.addColorStop(.65, '#e1d3ba'); shade.addColorStop(1, '#998d70');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (i * 73 + i * i * 3) % 256, y = (i * 47 + i * i * 7) % 256;
    ctx.fillStyle = i % 3 ? 'rgba(68,55,35,.07)' : 'rgba(255,245,216,.16)';
    ctx.fillRect(x, y, 1 + i % 3, 1 + i % 2);
  }
  // 雨垂れの起点と長さをずらし、帯状の汚れにしない。
  for (let i = 0; i < 17; i++) {
    const x = (i * 53 + 11) % 256, y = 170 + i * 13 % 47;
    ctx.fillStyle = 'rgba(69,64,41,.10)'; ctx.fillRect(x, y, 2 + i % 4, 256 - y);
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  mat.map = map; mat.bumpMap = map; mat.bumpScale = .035;
  return mat;
}
function takatoLife(...a) { return drainSteps(takatoLifeK(...a)); }
function* takatoLifeK(rt) {
  for (const b of TAKATO_BUILDINGS) {
    yield 1; const [x, z] = b.at;
    // 個別の室内図は不明。堂・番所・蔵・長屋の用途に合わせた推定の間取り。
    const kind = b.kind === 'temple' ? 'hondo' : b.kind === 'toiya' ? 'kura'
      : b.name.includes('番所') || b.name.includes('詰所') ? 'bansho' : 'nagaya';
    const building = yield* gotenK(rt, x, z, { ...b, kind, profile: 'takato', tile: false,
      // 前巡の腰板と配置は保ち、厚い反り屋根を用途で分ける。堂は入母屋の板葺き。
      boardRoof: b.kind !== 'temple',
      // 横木は前巡のまま。長い一枚板を継ぎ目のずれた重ね葺きへ替え、軒の雨染みも出す。
      layeredBoardRoof: b.kind !== 'temple',
      templeBoardRoof: b.kind === 'temple',
      // 用屋を居館の白い障子面から、古板と裏の連子窓へ分ける。堂と主殿は残す。
      utilityBoardWalls: b.kind !== 'temple',
      naka: true, doorX: 0, team: 1, noTarget: true, where: b.name });
    takatoEarthWalls(building, rt.flags.earthMat);
  }
  yield 1; takatoYard(rt);
  // 井筒・柱・板葺きの井戸。瓦の井戸の共通部品は戦国期の高遠へ写さない。
  const batch = makeKitBatch();
  const wood = [], stone = [], rope = [], dark = [];
  for (const [x, z] of [[-54, -9], [-38, 30]]) {
    yield 1; const y = rt.world.heightAt(x, z);
    const ring = new THREE.CylinderGeometry(.85, .95, .8, 10, 1, true); ring.translate(x, y + .4, z); stone.push(ring); solidCircle(x, z, .95);
    for (const dx of [-1, 1]) { const post = new THREE.BoxGeometry(.14, 2.5, .14); post.translate(x + dx, y + 1.25, z); wood.push(post); solidCircle(x + dx, z, .12); }
    const beam = new THREE.BoxGeometry(2.5, .14, .14); beam.translate(x, y + 2.35, z); wood.push(beam);
    for (const sign of [-1, 1]) { const roof = new THREE.BoxGeometry(2.7, .1, 1); roof.rotateX(sign * .35); roof.translate(x, y + 2.65, z + sign * .43); wood.push(roof); }
    if (true) {
      // 空の筒だった井戸へ縁石・釣瓶・巻上げ軸。既存の井戸の内側に収め、通り道を狭めない。
      yield 1; const lip = new THREE.RingGeometry(.66, .94, 10); lip.rotateX(-Math.PI / 2); lip.translate(x, y + .81, z); stone.push(lip);
      const hole = new THREE.CircleGeometry(.67, 10); hole.rotateX(-Math.PI / 2); hole.translate(x, y + .12, z); dark.push(hole);
      const axle = new THREE.CylinderGeometry(.075, .075, 2.3, 6); axle.rotateZ(Math.PI / 2); axle.translate(x, y + 1.7, z); wood.push(axle);
      for (let i = 0; i < 6; i++) {
        const coil = new THREE.TorusGeometry(.1, .018, 3, 8); coil.rotateY(Math.PI / 2); coil.translate(x + (i - 2.5) * .04, y + 1.7, z); rope.push(coil);
      }
      const line = new THREE.CylinderGeometry(.016, .016, 1.1, 4); line.translate(x, y + 1.05, z + .1); rope.push(line);
      const pail = new THREE.CylinderGeometry(.21, .17, .3, 8, 1, true); pail.translate(x, y + .4, z + .1); wood.push(pail);
      const crank = new THREE.BoxGeometry(.1, .35, .1); crank.translate(x + 1.13, y + 1.55, z); wood.push(crank);
      const grip = new THREE.BoxGeometry(.28, .075, .075); grip.translate(x + 1.24, y + 1.39, z); wood.push(grip);
    }
  }
  // 11/21 クラウド高遠の持ち主（K564）：木・石・縄・暗がりの四つの色を頂点の色に写し、井戸二つを一つの形・一回の描きにする（色は今まで通り）
  yield 1; const wellParts = [], wellCol = new THREE.Color();
  for (const [parts, color] of [[wood, 0x615040], [stone, 0x81796b], [rope, 0xa08c64], [dark, 0x25251e]]) {
    yield 1; wellCol.setHex(color);
    for (const geo of parts) {
      const g = geo, n = g.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { c[i * 3] = wellCol.r; c[i * 3 + 1] = wellCol.g; c[i * 3 + 2] = wellCol.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); wellParts.push(g);
    }
  }
  if (wellParts.length) {
    const mesh = new THREE.Mesh(mergeGeometries(wellParts), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.userData.camBlock = true;
    mesh.castShadow = mesh.receiveShadow = true; yield 1; rt.scene.add(mesh);
    for (const geo of wellParts) geo.dispose();
  }
  yield* finalizeKitBatchK(rt, batch);
  // 曲輪間は土の道を使う。寺の踏み石を並べて、土橋を石造の高架にしない。
  // 扉も守備もない飾りの冠木は、遠くで電柱に見える。道の脇の武田の幟に替える。
  for (const [x, z] of [[-43, 54.5], [-75, 31], [-92, -24], [-16, 66]]) rt.scene.add(tkNobori(rt.world, x + 3, z, 'yose_takeda_black', 4));
  // 月蔵山側の里。家を南の崖から離し、南端の里道を避難用に空ける。
  rt.scene.add(village(rt.world, TW.wx(161), 62, { n: 5, fields: 8, r: 16, smoke: 0, seed: 15823, bareTrees: true, groundedHomes: true, cameraWalls: true }));
  // 東の城下の小さな家並み。近世の整った城下や後世の寺を持ち込まない。
  yield 1; rt.scene.add(village(rt.world, TW.wx(119), 54, { n: 2, fields: 0, r: 8, smoke: 0, seed: 15824, bareTrees: true, groundedHomes: true, cameraWalls: true }));
}

// 屋敷の腰板と備蓄は当日の配置を断定しない復元。戸口・土橋・兵の持ち場を避ける。
function takatoYard(rt) {
  const boards = [], unitBox = new THREE.BoxGeometry(1, 1, 1);
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), axis = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3(), size = new THREE.Vector3();
  for (const b of TAKATO_BUILDINGS) {
    if (b.kind === 'temple') continue;
    const [x, z] = b.at, y = rt.world.heightAt(x, z), c = Math.cos(b.rot), s = Math.sin(b.rot);
    const box = (lx, lz, w, h, d) => {
      at.set(x + lx * c + lz * s, y + 1.02, z - lx * s + lz * c);
      size.set(w, h, d); turn.setFromAxisAngle(axis, b.rot); matrix.compose(at, turn, size);
      boards.push(unitBox.clone().applyMatrix4(matrix));
    };
    // 戸口のある正面は触らず、両妻と裏の腰に板張り。上の土壁と格子窓を残す。
    for (const side of [-1, 1]) {
      box(side * (b.w / 2 + .1), 0, .07, .94, b.d);
      for (let lz = -b.d / 2 + .2; lz < b.d / 2; lz += .48)
        box(side * (b.w / 2 + .15), lz, .05, .94, .035);
    }
    box(0, -b.d / 2 - .1, b.w, .94, .07);
    for (let lx = -b.w / 2 + .2; lx < b.w / 2; lx += .48)
      box(lx, -b.d / 2 - .15, .035, .94, .05);
  }
  const wall = new THREE.Mesh(mergeGeometries(boards), new THREE.MeshLambertMaterial({ color: 0x655342 }));
  wall.castShadow = wall.receiveShadow = true; wall.userData.camBlock = true; rt.scene.add(wall);
  boards.forEach(g => g.dispose()); unitBox.dispose();

  takatoLeanTo(rt);

  // 写真の屋敷は一つの大きな広場に裸で並ばず、背後に短い境の柵を持つ。
  // 三棟の裏だけを低く仕切る。正面の縁側・戸口と既存の道・櫓の梯子口は空ける。
  const fenceBatch = makeKitBatch();
  for (const index of [1, 4, 7]) {
    const b = TAKATO_BUILDINGS[index], [x, z] = b.at, c = Math.cos(b.rot), s = Math.sin(b.rot);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const back = -b.d / 2 - 1.1, edge = b.w / 2 + .65;
    const points = [P(-edge, back + .65), P(-edge, back), P(edge, back)];
    for (let i = 1; i < points.length; i++)
      palisade(rt.world, [...points[i - 1], ...points[i]], {
        h: 1.35, lightFence: true, mound: false, solid: true, batch: fenceBatch,
      });
  }
  finalizeKitBatch(rt, fenceBatch);

  // 大手の前の丸馬出（武田の城の型・docs/castle_kiso_1114.md）：外へ膨らむ半円の柵。道の幅（z±3.5）は空けて、当たりは付けない
  {
    const umaBatch = makeKitBatch(), cx = OTE.x + 9, r = 8.5;
    for (let i = 0; i < 10; i++) {
      const a0 = -1.45 + 2.9 * i / 10, a1 = -1.45 + 2.9 * (i + 1) / 10;
      const p = [cx + Math.cos(a0) * r, OTE.z + Math.sin(a0) * r, cx + Math.cos(a1) * r, OTE.z + Math.sin(a1) * r];
      if (Math.abs((p[1] + p[3]) / 2 - OTE.z) < 3.5) continue;
      palisade(rt.world, p, { h: 1.5, lightFence: true, mound: true, solid: false, batch: umaBatch });
    }
    finalizeKitBatch(rt, umaBatch);
  }

  // 同じ荷は一つの形・材質でまとめる。兵数を変えず、準備時にだけ作る。
  const stores = (make, places, w, d) => {
    const [x, z, rot] = places[0], source = make(x, z, rot);
    const mesh = new THREE.InstancedMesh(source.geometry, source.material, places.length);
    for (let i = 0; i < places.length; i++) {
      const [px, pz, r] = places[i];
      matrix.makeRotationY(r); matrix.setPosition(px, rt.world.heightAt(px, pz), pz);
      mesh.setMatrixAt(i, matrix);
      if (i) solidRect(px, pz, w, d, r);
    }
    mesh.castShadow = mesh.receiveShadow = true; mesh.userData.camBlock = true;
    mesh.computeBoundingSphere(); rt.scene.add(mesh);
  };
  stores((x, z, r) => tawara(rt.world, x, z, r, 6), [[-50, 13, 0], [-34, 46, 0], [48, -29, 0], twp([143, 21, 0])], 1.1, 1.8);
  stores((x, z, r) => lumber(rt.world, x, z, r), [[62, -32, 0], [-53, 45, Math.PI / 2], twp([142, 25, 0])], 4.1, 1.4);
  stores((x, z, r) => hatazao(rt.world, x, z, r, 4, 'yose_takeda_black'), [[-45, 10, 0], [48, -33, 0]], 2.6, 1.2);
  // 高遠の守りは武田、東の寄せの控えは織田。借用した本の他家の紋は写さない。
  rt.scene.add(hatazao(rt.world, TW.wx(144), 18, 0, 4, 'oda'));
  for (const [x, z] of [[62, -28], [9, -27], [-45, 17], [-32, 44], [-48, 72], [-64, 36], [-99, -42]])
    rt.scene.add(tkNobori(rt.world, x, z, 'yose_takeda_black', 4.5));
  rt.scene.add(tkNobori(rt.world, TW.wx(145), 22, 'oda', 4.5));
}

// 本の長屋のような、細柱で支えた片流れの下屋。配置・寸法は高遠用の推定。
// 三の丸の番所の裏へ収め、大手道・戸口・既存の柵・井楼の梯子を空ける。
function takatoLeanTo(rt) {
  const b = TAKATO_BUILDINGS[0], [x, z] = b.at, y = rt.world.heightAt(x, z);
  const c = Math.cos(b.rot), s = Math.sin(b.rot), parts = [];
  const unit = new THREE.BoxGeometry(1, 1, 1), color = new THREE.Color();
  const box = (w, h, d, lx, ly, lz, hex, pitch = 0) => {
    const g = unit.clone(); g.scale(w, h, d); g.rotateX(pitch); g.translate(lx, ly, lz);
    // 板ごとの褪せと下端の雨染みは頂点色へ焼き込み、素材を増やさない。
    const pos = g.attributes.position, colors = new Float32Array(pos.count * 3);
    color.setHex(hex);
    for (let i = 0; i < pos.count; i++) {
      const shade = pos.getY(i) < .35 ? .65 : pos.getZ(i) < -b.d / 2 - 1.8 ? .78 : 1;
      colors[i * 3] = color.r * shade; colors[i * 3 + 1] = color.g * shade; colors[i * 3 + 2] = color.b * shade;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.rotateY(b.rot); g.translate(x, y, z); parts.push(g);
  };
  const front = -b.d / 2 - 1.85, back = -b.d / 2 + .05;
  for (const lx of [-3.6, 0, 3.6]) {
    box(.13, 2.24, .13, lx, 1.12, front, 0x665440);
    solidCircle(x + lx * c + front * s, z - lx * s + front * c, .1);
    box(.1, .14, 2.12, lx, 2.5, (front + back) / 2, 0x594b38, -.28);
  }
  box(7.7, .15, .14, 0, 2.24, front, 0x584735);
  box(7.7, .14, .14, 0, 2.78, back, 0x62513d);
  // 二段の板を六センチ重ね、継ぎ目を交互にずらす。遠くでも薄い軒の輪郭を保つ。
  const pitch = -.28, depth = 2.15, count = 20, step = 7.9 / count;
  for (let i = 0; i < count; i++) {
    const split = .48 + (i % 2) * .08;
    for (const [a, end] of [[0, split + .03], [split, 1]]) {
      const t = (a + end) / 2, lz = back - .05 - depth * (1 - t);
      box(step - .009, .065, depth * (end - a) / Math.cos(pitch),
        -3.95 + (i + .5) * step, 2.81 - Math.tan(-pitch) * depth * (1 - t) + a * .025,
        lz, [0x83745d, 0x736752, 0x918066, 0x7b6a54][(i * 7 + (a ? 1 : 0)) % 4], pitch);
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.camBlock = true; rt.scene.add(mesh);
  parts.forEach(g => g.dispose()); unit.dispose();
}

// 東の寄せの後方だけに、仮の幕と仕寄り道具を寄せる。当日の配置を断定しない推定復元。
// 本の野戦兵器の丸太・縄・板楯を参考にする。大手道・乱戦・里の避難路には掛けない。
function takatoSiegeStores(rt) {
  rt.scene.add(jinmaku(rt.world, TW.wx(138), -44, 12, 8, 6, { mon: 'oda' }));
  // 11/18 K358（cloud-27 の見た目判定 ③ ✕「二の丸の前に兵四五人」）：大手道の両脇に織田の幟を二列ずつ立て、五万の寄せの厚みを見せる
  //   （幟は束で描くので軽い・体の当たりは無い。道・人の通り道の上には立てない）
  const way = (px, pz) => distToPolyline(px, pz, ROAD_OTE) < 11 || TAKATO_PLAN.paths.some((p) => distToPolyline(px, pz, p.pts) < 4) || PEOPLE_PATHS.some((pts) => distToPolyline(px, pz, pts) < 3);
  for (let x = 82, i = 0; x <= 140; x += 6.5, i++) for (const z of [-13.5, -18.5, 13.5, 18.5]) {
    const pz = z + (i % 2 ? 1.2 : 0) * Math.sign(z);
    if (!way(x, pz)) rt.scene.add(tkNobori(rt.world, TW.wx(x), pz, 'oda', 4.6 + (i % 3) * .3));   // 12/09 K834：道の脇の確かめは前の座標・立てるのは広げた所
  }
  for (const [x, z] of [[TW.wx(133), -38], [TW.wx(143), -38]])
    rt.scene.add(tkNobori(rt.world, x, z, 'oda', 4.8));

  // 板、丸太、竹、縄を同じ頂点色の材質へまとめる。細部は近い時だけ描く。
  const coarse = [], fine = [], unit = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 6);
  const ring = new THREE.TorusGeometry(1, .045, 3, 10);
  const tone = new THREE.Color(), direction = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const across = new THREE.Vector3(1, 0, 0);
  const turn = new THREE.Quaternion(), matrix = new THREE.Matrix4();
  const at = new THREE.Vector3(), size = new THREE.Vector3();
  const put = (source, parts, color) => {
    const g = source.clone().applyMatrix4(matrix), p = g.attributes.position;
    const colors = new Float32Array(p.count * 3); tone.setHex(color);
    for (let i = 0; i < p.count; i++) tone.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); parts.push(g);
  };
  const box = (x, y, z, w, h, d, color, pitch = 0, parts = coarse) => {
    at.set(x, y, z); size.set(w, h, d); turn.setFromAxisAngle(across, pitch);
    matrix.compose(at, turn, size);
    // 屋根は左右に傾ける。下へ沈む妻板や厚い瓦屋根は付けない。
    put(unit, parts, color);
  };
  const log = (ax, ay, az, bx, by, bz, r, color, parts = coarse) => {
    direction.set(bx - ax, by - ay, bz - az);
    size.set(r, direction.length(), r); turn.setFromUnitVectors(up, direction.normalize());
    at.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    matrix.compose(at, turn, size); put(cylinder, parts, color);
  };
  // 柱はそれぞれ接地し、屋根だけ水平な棟へ揃える。開いた南側から資材が見える。
  const sx = TW.wx(153), sz = -44, sy = rt.world.heightAt(sx, sz);
  for (const dx of [-3.4, 3.4]) for (const dz of [-2, 2]) {
    const x = sx + dx, z = sz + dz, y = rt.world.heightAt(x, z);
    log(x, y - .1, z, x, sy + 2.5, z, .095, 0x62503c);
    solidCircle(x, z, .12);
  }
  for (const dz of [-2, 2]) log(sx - 3.7, sy + 2.45, sz + dz, sx + 3.7, sy + 2.45, sz + dz, .09, 0x594833);
  log(sx - 3.8, sy + 3.12, sz, sx + 3.8, sy + 3.12, sz, .1, 0x6e5940);
  for (const sign of [-1, 1]) {
    log(sx - 3.4, sy + 2.45, sz + sign * 2, sx - 3.4, sy + 3.12, sz, .065, 0x6e5940);
    log(sx + 3.4, sy + 2.45, sz + sign * 2, sx + 3.4, sy + 3.12, sz, .065, 0x6e5940);
    for (let i = 0; i < 18; i++) {
      // 板目と色むらを輪郭に残す。雨で黒くなった軒先は短い二枚の重ね葺き。
      const x = sx - 3.8 + (i + .5) * 7.6 / 18;
      for (let row = 0; row < 2; row++) {
        const z = sz + sign * (.58 + row * 1.05);
        box(x, sy + 3.12 - row * .34 - .18, z, .415, .06, 1.23,
          [0x857257, 0x756248, 0x938067][(i + row) % 3], sign * .31);
      }
    }
  }
  // 写真の横木組みを小屋の裏へ。斜めの控えを残し、壁で囲わない。
  for (const y of [sy + .65, sy + 1.65])
    log(sx - 3.5, y, sz - 2, sx + 3.5, y, sz - 2, .07, 0x65513b);
  // 12/06 クラウドか K168：裏の横木（腰と胸の高さ）が形だけで兵も本人も素通りしていた。横木の線に細い当たり（?nok168tkyard で前）
  const K168 = !new URLSearchParams(location.search).has('nok168tkyard');
  if (K168) solidSeg(sx - 3.5, sz - 2, sx + 3.5, sz - 2, .12);
  log(sx - 3.4, sy + .3, sz - 2, sx + 3.4, sy + 2.4, sz - 2, .06, 0x736047);

  // 出番待ちの竹束三基。筒の端・節・三段の縄を近景にだけ残す。
  for (let b = 0; b < 3; b++) {
    const x = TW.wx(150) + b * 1.45, z = -43, y = rt.world.heightAt(x, z);
    for (let k = 0; k < 11; k++) {
      const a = k * Math.PI * 2 / 11, px = x + Math.cos(a) * .38, pz = z + Math.sin(a) * .38;
      const top = y + 2.1 + (k % 3) * .055;
      log(px, y + .12, pz, px, top, pz, .064, k % 3 ? 0x858052 : 0xa39b66);
      for (const h of [.45, 1.2, 1.87]) log(px, y + h, pz, px, y + h + .035, pz, .071, 0xaaa16b, fine);
    }
    for (const h of [.35, 1.05, 1.8]) {
      at.set(x, y + h, z); size.setScalar(.46); turn.setFromAxisAngle(across, Math.PI / 2);
      matrix.compose(at, turn, size); put(ring, fine, 0xb39b70);
    }
    solidRect(x, z, .95, .95, 0);
  }
  // 立て掛けた板楯と地面に伏せた梯子。攻城用の行天橋や移動櫓を架空に増設しない。
  for (let i = 0; i < 3; i++) {
    const x = TW.wx(150) + i * 1.4, z = -46, y = rt.world.heightAt(x, z);
    for (let p = 0; p < 3; p++) box(x + (p - 1) * .32, y + 1, z, .305, 1.85, .065, 0xa38a62, -.12);
    for (const h of [.45, 1.4]) box(x, y + h, z + .14, 1, .08, .1, 0x5b4832);
    if (K168) solidRect(x, z + .05, 1, .3, 0);   // 立て掛けた板楯も当たりを持つ（12/06 クラウドか K168）
  }
  const ladderY = (x, z) => rt.world.heightAt(x, z) + .1;
  for (const dz of [-.38, .38])
    log(TW.wx(143), ladderY(TW.wx(143), -34 + dz), -34 + dz, TW.wx(143) + 6, ladderY(TW.wx(143) + 6, -34 + dz), -34 + dz, .055, 0x88704d);
  for (let i = 0; i < 13; i++) {
    const x = TW.wx(143) + .2 + i * .45;
    log(x, ladderY(x, -34.4), -34.4, x, ladderY(x, -33.6), -33.6, .04, 0x9d8058);
  }

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const [parts, near] of [[coarse, false], [fine, true]]) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), mat);
    mesh.receiveShadow = true; mesh.userData.camBlock = !near;
    if (near) {
      const lod = new THREE.LOD(); lod.position.set(sx, sy, sz);
      mesh.geometry.translate(-sx, -sy, -sz);
      lod.addLevel(mesh, 0); lod.addLevel(new THREE.Object3D(), 45); rt.scene.add(lod);
    } else rt.scene.add(mesh);
    for (const g of parts) g.dispose();
  }
  unit.dispose(); cylinder.dispose(); ring.dispose();
  // 明け方の控えの篝を一基。煙は小屋の脇から一筋だけ、既存の遠近切替で描く。
  rt.scene.add(kagaribiBatch(rt.world, [[TW.wx(145), -39]]));
  rt.world.addFire(TW.wx(145), -39, { h: 1.3, size: .35, smoke: false, lightRadius: 2 });
  rt.world.addSmokeColumn(TW.wx(145), rt.world.heightAt(TW.wx(145), -39) + 1.6, -39, { size: .35 });
}

// 早春の北側の窪みに残る雪。天気は復元で、当日の降雪とはしない。
// 残雪は共通の地面の色分けへ任せ、近い草を枯れ色にそろえる。
function takatoSpring(rt) {
  // 足元の近い草も、この戦では枯れ色にする。共通の草の作りは変えない。
  const grass = rt.world.nearGrass;
  if (grass?.instanceColor) {
    const color = new THREE.Color();
    for (let i = 0; i < grass.count; i++) {
      grass.getColorAt(i, color);
      const shade = Math.max(.7, Math.min(1.1, (color.r + color.g + color.b) / .8));
      color.setRGB(i % 7 ? .58 * shade : .52 * shade, i % 7 ? .48 * shade : .59 * shade, .34 * shade);
      grass.setColorAt(i, color);
    }
    grass.instanceColor.needsUpdate = true;
  }
  // 残雪は地面の共通の色分けで示す。別の白い面は携帯の粗い地形を跨いで浮く。
}

// 岩・枯れ草は準備時にまとめる。兵の当たりや通り道は増やさない。
function takatoGround(...a) { return drainSteps(takatoGroundK(...a)); }
function* takatoGroundK(rt) {
  const pose = new THREE.Object3D(), color = new THREE.Color();
  // 共通の tint は草土の配分にだけ使われるため、高遠では色も既存の地面へ渡す。
  // 別の雪板を重ねず、土の細かな凹凸と血・濡れの処理は残す。
  const terrain = rt.world.terrain, groundPos = terrain.geometry.attributes.position;
  const groundColors = new Float32Array(groundPos.count * 3);
  for (let i = 0; i < groundPos.count; i++) {
    yield 1; rt.world.def.tint(groundPos.getX(i), groundPos.getZ(i), groundPos.getY(i), color);
    color.toArray(groundColors, i * 3);
  }
  terrain.geometry.setAttribute('takatoGroundColor', new THREE.BufferAttribute(groundColors, 3));
  const groundMat = terrain.material, compileGround = groundMat.onBeforeCompile;
  const groundKey = groundMat.customProgramCacheKey();
  groundMat.onBeforeCompile = function (shader, renderer) {
    compileGround.call(this, shader, renderer);
    shader.vertexShader = 'attribute vec3 takatoGroundColor; varying vec3 vTakatoGroundColor;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTakatoGroundColor = takatoGroundColor;');
    shader.fragmentShader = 'varying vec3 vTakatoGroundColor;\n' + shader.fragmentShader
      .replace('col *= mix(0.94, 1.3, macro);',
        'col = vTakatoGroundColor * clamp(dot(col, vec3(0.333)) * 4.0, 0.65, 1.2) * mix(0.94, 1.3, macro);');
  };
  groundMat.customProgramCacheKey = () => groundKey + '高遠の赤土と残雪';
  groundMat.needsUpdate = true;
  // 共通の丸めた法線を保ち、明るい石肌と上側の苔を混ぜる。形と材質は全体で共用する。
  yield 1; const rockGeo = rockShape(1, true), sand = new THREE.Color(0x79604b), moss = new THREE.Color(0x655e44);
  const vertices = rockGeo.attributes.position, colors = rockGeo.attributes.color;
  for (let i = 0; i < colors.count; i++) {
    yield 1; const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const patch = (.5 + .5 * Math.sin(x * 7 + z * 5)) * Math.max(0, y);
    color.fromBufferAttribute(colors, i).lerp(sand, .7).lerp(moss, patch * .65);
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  // 暗い石の絵を頂点色へ掛け重ねない。携帯でも一つの軽い材質で石肌を残す。
  const rockMat = new THREE.MeshLambertMaterial({ bumpMap: stoneTex(),
    bumpScale: .06, vertexColors: true, side: THREE.DoubleSide,
    emissive: 0x594733, emissiveIntensity: .12 });
  // 冬も葉の残る杉・松・竹だけを補正する。幹や落葉した枝はそのまま。
  yield 1; for (const mesh of rt.world.treeMeshes || []) {
    if (!mesh.material.alphaTest || !mesh.material.vertexColors) continue;
    for (let i = 0; i < mesh.count; i++) {
      color.setRGB(.82, 1, .76); mesh.setColorAt(i, color);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    // 暗い葉の絵と陰が重なっても、黒い塊にならない最低限の緑を残す。
    mesh.material.emissive.setHex(0x26391f);
    mesh.material.emissiveIntensity = .35;
  }
  const rock = new THREE.InstancedMesh(rockGeo, rockMat, 120);
  // 細い葉を四段で曲げる。房の根元は狭く、先は横へしなる。
  yield 1; const grassGeo = rockTuftShape(true);
  // ほぼ垂直の葉も空の光を受け、日陰で黒い針にならないよう上向きに寄せる。
  const normals = grassGeo.attributes.normal, normal = new THREE.Vector3();
  for (let i = 0; i < normals.count; i++) {
    yield 1; normal.set(normals.getX(i) * .35, .9, normals.getZ(i) * .35).normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  const grass = new THREE.InstancedMesh(grassGeo,
    new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide,
      emissive: 0x6d6143, emissiveIntensity: .18 }), 320);
  for (let i = 0; i < 120; i++) {
    // 河岸段丘の南・北・西の切岸だけに露岩を置く。大手前の平場は空ける。
    yield 1; const side = Math.floor(i / 40), along = i % 40;
    const x = side < 2 ? -68 + along * 4 : NISHI_X - 2 - (along % 4) * 1.2;
    const z = side === 0 ? CLIFF_Z + 1 + (along % 4) * 1.5
      : side === 1 ? -67 - (along % 4) * 1.5 : (along < 20 ? -54 : 14) + (along % 20) * 2;
    const size = .4 + (i % 5) * .2;
    pose.position.set(x, rt.world.heightAt(x, z) - size * .12, z);
    pose.rotation.set(.1 * Math.sin(i * .7), i * 1.3, .1 * Math.cos(i * .4));
    pose.scale.set(size * (i % 3 === 0 ? 1.65 : 1.25), size * (i % 3 === 1 ? 1.2 : 1), size);
    pose.updateMatrix(); rock.setMatrixAt(i, pose.matrix);
    color.setScalar(.94 + (i % 4) * .02);
    rock.setColorAt(i, color);
  }
  yield 1; for (let i = 0; i < 320; i++) {
    yield 1; const x = i < 256 ? TW.wx(79 + (i % 64) * 1.05) : 40 + (i % 16) * 2;   // 12/09 K834：大手の外は広げた所
    const z = i < 256 ? 0 + (i % 2 ? 1 : -1) * (3.5 + (i % 9) * .6 + Math.floor(i / 64) * .8) : -58 + Math.floor((i - 256) / 16) * 5;
    pose.position.set(x, rt.world.heightAt(x, z) + .02, z);
    pose.rotation.set(.2, i * 2.4, .15 * Math.sin(i)); pose.scale.set(1, .7 + (i % 4) * .2, 1);
    pose.updateMatrix(); grass.setMatrixAt(i, pose.matrix);
    color.setHex(i % 7 ? 0xb5a18a : 0x96836c); grass.setColorAt(i, color);
  }
  // 四角い踏み跡は置かず、共通の土の道をそのまま見せる。
  rock.castShadow = rock.receiveShadow = true; grass.receiveShadow = true;
  // 岩の下縁を切岸へ埋める。段差をまたぐ三角の接地板は作らない。
  yield 1; groundRocks(rt.world, rock);
  rt.scene.add(rock);   // 10/24：草は作らない
  // 岩の根元の共通の草も、この戦だけ枯れ色と空の光を足す。
  rt.scene.traverse((mesh) => {
    if (!mesh.isMesh || mesh.material?.color?.getHex() !== 0x77764f) return;
    mesh.material.color.setHex(0xaa986f);
    mesh.material.emissive.setHex(0x6d6143); mesh.material.emissiveIntensity = .18;
    const normals = mesh.geometry.attributes.normal;
    if (!normals) return;
    for (let i = 0; i < normals.count; i++) {
      normal.set(normals.getX(i) * .35, .9, normals.getZ(i) * .35).normalize();
      normals.setXYZ(i, normal.x, normal.y, normal.z);
    }
    normals.needsUpdate = true;
  });
  // 既存の本丸・櫓の後ろに低い尾根を重ね、切岸の先を一枚の空にしない。
  yield 1; const peaks = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7),
    new THREE.MeshLambertMaterial({ color: 0x797f79 }), 4);
  for (let i = 0; i < 4; i++) {
    yield 1; pose.position.set(TW.wx(-150 - i * 24), 12, -105 + i * 62);
    pose.rotation.set(0, i * .7, 0); pose.scale.set(35 + i * 5, 52 + (i % 2) * 18, 44);
    pose.updateMatrix(); peaks.setMatrixAt(i, pose.matrix);
  }
  rt.scene.add(peaks);
}

// 背後の初撃を、足音と足元へ伸びる影で知らせる。八枠を支度時に作る。
function takatoRearShadows(rt) {
  const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10),
    new THREE.MeshBasicMaterial({ color: 0x29251f, transparent: true, opacity: .32,
      depthWrite: false, side: THREE.DoubleSide }), 8);
  const pose = new THREE.Object3D(), slots = Array.from({ length: 8 }, () => ({ u: null, t: 0, stepped: false }));
  let next = 0, pending = false;
  mesh.frustumCulled = false; mesh.visible = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < 8; i++) { pose.scale.setScalar(0); pose.updateMatrix(); mesh.setMatrixAt(i, pose.matrix); }
  rt.scene.add(mesh);
  return {
    warn(u) {
      const slot = slots[next]; next = (next + 1) % slots.length;
      slot.u = u; slot.t = .6; slot.stepped = false; pending = true;
      rt.army.play('step', u.pos, 1.8);
    },
    tick(dt) {
      if (!pending) return;
      const p = rt.player.u.pos;
      let active = false;
      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        if (!slot.u) continue;
        slot.t = Math.max(0, slot.t - dt);
        if (slot.t > 0 && slot.u.alive && !rt.over) {
          active = true;
          const u = slot.u, dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
          const x = p.x + dx / d * .65, z = p.z + dz / d * .65;
          pose.position.set(x, rt.world.heightAt(x, z) + .035, z);
          pose.rotation.set(-Math.PI / 2, 0, -Math.atan2(dx, dz));
          pose.scale.set(.35, 1.15, 1);
          if (!slot.stepped && slot.t < .35) { slot.stepped = true; rt.army.play('step', u.pos, 1.8); }
        } else { pose.scale.setScalar(0); slot.u = null; }
        pose.updateMatrix(); mesh.setMatrixAt(i, pose.matrix);
      }
      pending = active; mesh.visible = active;
      if (active) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// 冷えた朝の息。近い八人までを一つの描画にまとめ、形と置き場所を使い回す。
function takatoBreath(rt) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const mist = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  mist.addColorStop(0, 'rgba(235,239,237,0.32)');
  mist.addColorStop(.4, 'rgba(235,239,237,0.16)');
  mist.addColorStop(1, 'rgba(235,239,237,0)');
  ctx.fillStyle = mist; ctx.fillRect(0, 0, 32, 32);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }), 8);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; mesh.count = 0; rt.scene.add(mesh);
  const people = new Array(8), pose = new THREE.Object3D();
  let scan = 0, tick = 0, count = 0;
  return (dt) => {
    // 昼へ移った後と終戦後は消す。部屋の中や倒れた兵には付けない。
    if (rt.flags.niFell || rt.flags.ending || rt.over) { mesh.visible = false; return; }
    scan -= dt; tick -= dt;
    if (scan <= 0) {
      scan = 1; count = 0;
      const p = rt.player.u;
      if (siegeFighter(p) && !p.naka) people[count++] = p;
      for (const u of rt.army.units) {
        if (count === people.length) break;
        if (u !== p && siegeFighter(u) && !u.naka && u.mesh?.visible &&
            Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 18) people[count++] = u;
      }
    }
    if (tick > 0) return;
    tick = .1;
    let n = 0;
    for (let i = 0; i < count; i++) {
      const u = people[i], age = (rt.t + i * .47) % 3.6;
      if (age > .9 || !siegeFighter(u) || u.naka || !u.mesh?.visible) continue;
      const fade = Math.sin(age / .9 * Math.PI), heading = u.heading || 0;
      const drift = .18 + age * .25;
      pose.position.set(u.pos.x + Math.sin(heading) * drift + age * .08,
        u.pos.y + (u.bodyHeight || 1.72) * .9 + age * .12, u.pos.z + Math.cos(heading) * drift);
      pose.quaternion.copy(rt.camera.quaternion);
      pose.scale.set((.2 + age * .4) * fade, (.12 + age * .22) * fade, 1);
      pose.updateMatrix(); mesh.setMatrixAt(n++, pose.matrix);
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
  };
}

function runnerWay(army, u, want) {
  // 12/05 b_takato.js の門通し（塀の向こうの行き先で止まった兵を開いた門の口へ）：軽い動きの兵は持ち場へ歩くので、ここで口を返す
  if (u._tkGate?.a && (u.qualityAbstract || u.farSim)) return u._tkGate.a;
  if (!u.group?.isRunner) {
    // 後続の一人が隊からはぐれ、塀越しの持ち場へ進めない時は道を回る。
    if (want && /^大手の後続（織田の後備え）/.test(u.group?.name || '') &&
        u.pos.x < 20 && u.pos.z > 20 && army.wallBetween(u.pos, -1, { x: want.x, y: u.pos.y, z: want.z }))
      return mountainWay(army, u, want, true) || want;
    // K1984-5（12/31）：遊び手の本人が本丸の櫓の段で、塀を挟んだ行き先へ真っ直ぐ当たり約80秒止まった。本人も塀を挟む時は回り道。?k1984tk=0 で前に戻る
    if (want && u.isPlayer && !/[?&]k1984tk=0(&|$)/.test(globalThis.location?.search || '') &&
        army.wallBetween(u.pos, -1, { x: want.x, y: u.pos.y, z: want.z }))
      return mountainWay(army, u, want, true) || oteGapWay(army, u, want);
    return oteGapWay(army, u, want);
  }
  // 使番も土橋と虎口を通る。門へ直進すると空堀の縁で下知が止まる。
  // 遠くを点で走る使番には高さと番号が無いので、道探し用の入れ物だけ補う。
  const foot = u._tkRunnerFoot || (u._tkRunnerFoot = {
    id: u.id ?? 0, group: u.group, pos: { x: 0, y: 0, z: 0 },
  });
  foot.pos.x = u.pos.x; foot.pos.z = u.pos.z;
  foot.pos.y = u.pos.y ?? army.world.heightAt(u.pos.x, u.pos.z);
  return mountainWay(army, foot, want, true);
}

// 11/16 クラウドし：act bot で大手の後続の兵が大手門の北の柵の外 (77,14) に押し出され、
// 柵の内の持ち場 (73,5) へ真っ直ぐ向いて二十秒×4回立ち尽くした。柵の外から内を目指す兵は、
// まず門の口の前 (80,z±2) へ回してから入れる。
function oteGapWay(army, u, want) {
  if (!want || u.team !== SH.oda) return want;
  const p = u.pos;
  if (p.x < 75.5 || p.x > 84 || Math.abs(p.z) < 3 || Math.abs(p.z) > 30 || want.x > 76.5) return want;
  if ((u._tkOteT || 0) > army.time) return u._tkOteWay || want;
  u._tkOteT = army.time + 0.5;
  if (!army.wallBetween(p, -1, { x: want.x, y: p.y, z: want.z })) { u._tkOteWay = null; return want; }
  const q = u._tkOteWay || (u._tkOteWay = { x: 0, z: 0 });
  q.x = 80.5; q.z = Math.max(-2, Math.min(2, p.z));
  return q;
}
// 部隊の多点の道：着いたら次の点へ、最後は attack（b_hiei_mtn.js の setRoute・advance・tickRoutes と同じ形）。
// b.assault（下で門ごとに持たせる）があれば、最後は assault にする：塀・門ごしで敵に届かない間、
// 立ち尽くさず（確かめで見つけた「道があるのに20秒動かない兵」）門を打ちに掛かる
function setRoute(b, pts) {
  b._route = pts; b._routeGate = null; b._i = 0;
  // 大手の後列は、通った折れに沿わせる。直線の縦隊では土橋の脇へ
  // 持ち場がはみ出し、全員が同じ避け足へ集まって動けなくなった。
  // 下知し直しても後列がまだ通っている折れを消さない。要の位置から
  // 作り直すと、門外の後列が塀へ直進し、同じ避け足に重なる。
  if (b.tkRoadColumn && b.real && !b._marchPath?.length) {
    b._marchPath = [[b.real.anchor.x, b.real.anchor.z]];
  }
  // 武将の後ろへ集まる判断より、土橋と虎口を通る下知を優先する。
  // 河尻の供が三の丸で将の周りに留まり、次の門へ続かなかった。
  if (b.real) b.real.keepMoveOrder = true;
  if (b._tkNearFight || b._tkNearFightAll) b._bridgeFight = false;   // 12/24 打って出た組の寄り道の斬り合いは、新しい道順（帰城など）で解く
  advance(b);
}
function advance(b) {
  if (!b._route || b._i >= b._route.length) {
    if (b.real) b.real.keepMoveOrder = false;
    b.order({ id: b.tkRetreat || b.tkHold || b.tkGateWait ? 'hold' : b.assault ? 'assault' : 'attack', form: b.tkGateWait ? 'column' : b.kind === 'ashigaru' ? 'yari' : 'line' });
    if ((b.tkRetreat || b.tkHold) && b.real) b.real.facing = Math.PI / 2;
    b._route = null; return;
  }
  const [x, z] = b._route[b._i++];
  if (b._marchPath) {
    const last = b._marchPath[b._marchPath.length - 1];
    // 同じ角への再下知で長さゼロの区間を作らない。
    if (Math.hypot(last[0] - x, last[1] - z) > 0.1) b._marchPath.push([x, z]);
  }
  marchRoute(b, x, z);
}
function marchRoute(b, x, z) {
  // 先頭の一人が着いても、隊の要はまだ手前の折れを歩いている。
  // 最後の点へ飛ばすと要が塀を横切り、後列の持ち場も門脇の一点へ詰まる。
  const g = b.real;
  const pending = g?.order === 'path' && g.path === b._marchPath ? g.pathIdx : null;
  b.order({ id: 'move', to: { x, z }, form: 'column' });
  if (b.tkRoadColumn && b.real && b._marchPath) {
    // 今の目標までだけ渡し、閉じた門の先を自動で歩き始めない。
    g.order = 'path'; g.roadColumn = true; g.followColumnRoad = true;
    g.path = b._marchPath;
    g.pathIdx = pending == null ? b._marchPath.length - 1 : Math.min(pending, b._marchPath.length - 1);
    g._slotFit = null;
  }
}
// 破れていない門をまとめて渡すと、生きている最初の一つを的にする（外の門が破れれば内の門、という順）
function gateAssault(...gates) {
  const target = () => { for (const g of gates) if (g && g.struct && g.struct.alive && !g.opened) return g.struct; return null; };
  target.gateOnly = true;
  return target;
}
// 陽動の手：決まった的（門）が無いので、近い城方の塀・柵を的にする（確かめで見つけた「陽動の手が20秒止まる」の直し）
function nearWallAssault(rt) {
  return (u) => {
    let best = null, bd = 45;
    for (const s of rt.army.structs) {
      if (!s.alive || !s.seg || s.team !== SH.tak) continue;
      const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
      const d = Math.hypot(u.pos.x - mx, u.pos.z - mz);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };
}
const SF4 = !/[?&]k1224sf4=0(&|$)/.test(globalThis.location?.search || '');
function tickRoutes(list) {
  for (const b of list) {
    // 大手の衆は森長可・河尻秀隆がその場で下知する。西の信忠の使番は城を越えて来られず、下知が届かなかった。
    if (b.real && b.directOrders) b.real.directOrders = true;
    if (!b._route || deadB(b)) continue;
    // 竹束を据えている間は道順を進めない。留める処理の保存した下知と食い違わせない。
    if (b.real?._pinH) continue;
    // 二の丸と本丸の橋（x −33〜−23）で敵と体が触れ合う path の兵は、道のまま止まらず斬り合う。
    // 敵が6m以内にいなくなったら、道の続きへ戻す（11/18 ガ三：橋で第二陣9人が8〜20秒重なった）。
    if (b.real && b.army?.nearestEnemy && (b._bridgeFight || b.real.order === 'path' && !b._routeGate)) {
      let near = false;
      for (const u of b.real.units) {
        if (!u.alive || u.fleeing || u.downed || u.woundOut) continue;
        const nf = b._tkNearFight?.() || b._tkNearFightAll?.();   // 12/26 k1226ru：控えは段の継ぎ目でも
        if (!b._bridgeFight && !nf && (u.pos.x <= -33 || u.pos.x >= -23)) continue;
        // 12/24 23:20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2306 の 114秒★：打って出た控えの足軽が path・行き先18m のまま本人の三・五m 内で六秒なにもしない＝
        //   三m の触れ合いの見張りの外）：打って出た組の道の上は四m 内で斬り合いに入る（?k1224sf4=0 で前）
        if (b.army.nearestEnemy(u, b._bridgeFight ? 6 : SF4 && nf ? 4 : 3, (o) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3)) { near = true; break; }
      }
      if (b._bridgeFight) {
        if (!near) { b._bridgeFight = false; const pt = b._route[b._i - 1]; marchRoute(b, pt[0], pt[1]); }
        continue;
      }
      if (near) {
        b._bridgeFight = true; b.order({ id: 'assault', form: 'column' }); continue;
      }
    }
    // 別の寄せ直しで直線の移動に戻っても、後続は土橋に沿う縦隊へ戻す。
    // 道順が残る間だけ直し、門攻め・退却・竹束の停止は上書きしない。
    if (b.tkRoadColumn && b.real?.order === 'move' && !b._routeGate) {
      const point = b._route[b._i - 1];
      marchRoute(b, point[0], point[1]);
    }
    const gate = b.assault?.gateOnly ? b.assault() : null;
    if (b._routeGate) {
      if (b._routeGate.alive && !b._routeGate.opened) continue;
      const opened = b._routeGate;
      b._routeGate = null;
      const point = b._route[b._i - 1];
      // 門の真ん中で縦隊を止めない。後列の持ち場が塀・切岸に掛かり、
      // 到着待ちから抜けられなくなる。破った門は通過して次の道の点へ寄せる。
      if (opened.seg && Math.hypot(point[0] - (opened.seg[0] + opened.seg[2]) / 2,
          point[1] - (opened.seg[1] + opened.seg[3]) / 2) < 3) {
        advance(b); continue;
      }
      marchRoute(b, point[0], point[1]);
    }
    const [x, z] = b._route[b._i - 1];
    if (gate?.seg && gate.alive && !gate.opened && b.real &&
        Math.hypot(x - (gate.seg[0] + gate.seg[2]) / 2, z - (gate.seg[1] + gate.seg[3]) / 2) < 3 &&
        b.real.units.some((u) => u.alive && !u.fleeing && !u.downed && !u.woundOut &&
          Math.hypot(u.pos.x - (gate.seg[0] + gate.seg[2]) / 2, u.pos.z - (gate.seg[1] + gate.seg[3]) / 2) < 6)) {
      // 閉じた門を越す行軍の下知を止め、実兵で今の門を破る。
      // 枡形の折れを歩き終えてから打つ。距離だけで内門へ向かうと角の塀に阻まれる。
      // 長い縦隊の平均ではなく、門へ着いた先頭で打ち始める。
      b._routeGate = gate; b.order({ id: 'assault', form: 'column' }); continue;
    }
    // 縦隊の後列は門の外に残る。平均位置を待つと、到着して待機に戻った隊も次へ進めない。
    const g = b.real;
    const arrived = g && g.order === 'hold' && !g.onArrive &&
      Math.hypot(g.anchor.x - x, g.anchor.z - z) < 0.5;
    // 門前では後列の平均を待たず、先頭が道の点へ着いたら次へ送る。
    const headArrived = (g?.order === 'move' || g?.order === 'path') && g.units.some((u) => u.alive && !u.fleeing && !u.downed && !u.woundOut && Math.hypot(u.pos.x - x, u.pos.z - z) < 1.2);
    if (arrived || headArrived || Math.hypot(b.pos.x - x, b.pos.z - z) < 2.5) advance(b);
  }
}
// 今いる曲輪から本丸へ。西口が先に抜けても、大手の隊は曲がる門を省かない。
function toHonmaru(rt, b, enterKeep = false) {
  if (deadB(b)) return;
  const F = rt.flags, p = b.pos;
  const road = [[GATE_HON.x, GATE_HON.z], [-45, -8], [-43.6, -4], [-45, 0], [-52, 0]];
  if (enterKeep) road.push([-58, 0], [-62, 0]);
  if (p.x > -33 && p.x < -15 && p.z > -12 && p.z < 12) {
    // 土橋上は曲輪の外と判定される。大手まで戻さず、橋の先の門へ続ける。
    b.assault = gateAssault(F.gates.honOuter, F.gates.honInner);
    setRoute(b, road);
  } else if (F.C.kuruwa.hon.test(p.x, p.z)) {
    // 西から入った隊への下知し直しも、主殿を横切らず北の庭を通す。
    if (p.x < -58) {
      const westRoad = ROAD_KARAMETE.slice(3);
      let start = 0;
      for (let i = westRoad.length - 1; i >= 0; i--) {
        const [x, z] = westRoad[i];
        if (localClear(rt.army, p, { x, y: rt.world.heightAt(x, z), z }, true)) { start = i; break; }
      }
      const route = westRoad.slice(start);
      if (enterKeep) route.push([-58, 0], [-62, 0]);
      b.assault = gateAssault(F.gates.karamete);
      setRoute(b, route);
      return;
    }
    b.assault = gateAssault(F.gates.honInner);
    setRoute(b, road.slice(3));
  } else if (F.C.kuruwa.ni.test(p.x, p.z)) {
    b.assault = gateAssault(F.gates.honOuter, F.gates.honInner);
    // 二の丸の奥まで進んだ隊を入口へ戻さず、土橋から門へ進ませる。
    setRoute(b, p.x < -2 ? road : [[-2.125, -8], ...road]);
  } else if (p.x < NISHI_X) {
    // 西口は本丸へ直接つながる。東の枡形の門を的にすると、搦手を抜けた隊が
    // 主殿の向こうの門へ戻ろうとして止まる。西の道を通り、本丸内で城兵と戦う。
    b.assault = gateAssault(F.gates.karamete);
    const westRoad = ROAD_KARAMETE.slice(1);
    if (enterKeep) westRoad.push([-58, 0], [-62, 0]);
    setRoute(b, westRoad);
  } else {
    b.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner, F.gates.gateNi, F.gates.honOuter, F.gates.honInner);
    // 先頭の平均位置が曲輪内でも、後列がまだ喰違いを曲がっている。
    // 下知し直す時も未通過の折れから続け、塀越しに土橋へ直行させない。
    const next = b._route?.[b._i - 1];
    const pending = next ? ROAD_OTE.findIndex(q => q[0] === next[0] && q[1] === next[1]) : -1;
    const start = pending >= 0 ? Math.min(pending, 9) : F.C.kuruwa.san.test(p.x, p.z) ? 7 : 1;
    setRoute(b, [...ROAD_OTE.slice(start, 10), ...road]);
  }
}
// 11/13 MB係四：本物の兵だけ（K285）では、大手の先手・後詰・第二陣が③〜⑤で一人二人まで減り、本人が三の丸の備えと新手に一人で囲まれて倒れた（act bot の跡 b1,1,1）。
//   大手の本物の味方が三十人を切ったら、陣（x150）から後続の備え十八人を四十秒おきに大手の道へ送る（六組まで・本物の総数は二百二十五まで）。
//   織田の寄せ手は三万。尽きるのは城方で、寄せ手の列は後ろから続く。
function followTick(rt) {
  const F = rt.flags;
  if (!F.attackers || F.ending || rt.over || (F.step || 0) < 1) return;
  F.follows ||= [];
  // 12/05 F19 K748：戦の定義の followCfg { max, live, every } で波の数・出す時の生きた数・間を変えられる（武田編 d14 は寄せ手が絶えず来る三万の寄せ。元の高遠は前のまま）
  const C = rt.def.followCfg || {};
  if (F.follows.length >= (C.max ?? 6) || rt.t - (F.followT ?? -99) < (C.every ?? 40)) return;
  const fit = (u) => u.alive && !u.fleeing && !u.woundOut;
  let live = 0;
  for (const q of [F.oteSpear, F.reserve, F.dan2, ...F.follows]) if (!deadB(q)) live += q.real.units.filter(fit).length;
  if (live >= (C.live ?? 30)) return;
  let all = 0; for (const u of rt.army.units) if (u.alive) all++;
  const cap = Math.min(225, MEM_BUDGET.real ? MEM_BUDGET.real - 18 : 225);
  // 12/11 クラウドさ（kaito_play_1211 高遠の残り【難】「③から先の城の内は本人の六十m 内に味方0〜4」）：描かずの通しで、二の丸が落ちた後は崩れて逃げる城兵・曲輪の備え
  //   百五十〜百七十人が城の外の遠くで生きたまま本物の数（二百二十五）を塞ぎ、後続の備えが一度も来ず（follows 0）、⑤⑥は本人の六十m 内の味方0〜7・寄せ手の総数九〜十四人だった。
  //   本人から七十m より遠くを逃げる名の無い兵は戦場を去った物として外し、空いた数で後続を送る（本人の見える所では外さない・?k1211tk=0 で前）
  if (all > cap && K1211TK) {
    const A = rt.army, p = rt.player?.u?.pos;
    for (const u of A.units.slice()) {
      if (all <= cap) break;
      if (!p || !u.alive || !u.fleeing || u.isPlayer || u.isStruct || u.name || u.isOfficer || u.isGeneral || u.dragging || u.carried) continue;
      if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 70) continue;
      if (K1225TKO && !u.offscreen && !((u.camD ?? 0) > 170)) continue;   // 霧の奥（カメラから百七十m 先）も外してよい
      if (u.mesh) A.scene?.remove(u.mesh);
      const i = A.units.indexOf(u); if (i >= 0) A.units.splice(i, 1);
      const gu = u.group?.units; if (gu) { const j = gu.indexOf(u); if (j >= 0) gu.splice(j, 1); }
      u.alive = false; u.gone = true; all--;
    }
  }
  if (all > cap) return;   // 11/22 K564：記憶4GB 以下の携帯では十八人を足しても予算（205）を越えない時だけ送る（mem=4 で 240秒 234 まで越えた）
  F.followT = rt.t;
  const k = F.follows.length;
  const b = mkB(rt, { name: '大手の後続（織田の後備え）', n: 18, team: 0, faction: 'oda', kind: 'ashigaru', paperNominal: 900, armor: ODA.armor, flag: ODA.flag, at: { x: TW.wx(150), z: k % 2 ? 8 : -12 }, facing: -Math.PI / 2 });
  b.tkRoadColumn = true; b.directOrders = true;
  if (b.real) { b.real.directOrders = true; b.real.noRout = true; }
  F.follows.push(b); F.attackers.push(b); F.movers?.push(b); F.localTroops?.push(b);
  toHonmaru(rt, b);
  // 12/28 K1756 O2（文句表のまとめ 2-1 高遠城「『後詰が着いた！ 大手から続くぞ』が 165・216・335・546 秒に繰り返される」）：同じ台詞は一つ目の後続の時だけ（後の後続は兵が歩いて来るのが見える）。既定で入（kaito 12/29 K1794・?k1756o2=0 で前）
  if (!((typeof location === 'undefined' || !/[?&]k1756o2=0(&|$)/.test(location.search))) || k === 0) rt.say('使番', '後詰が着いた！　大手から続くぞ', 3);
  rt.def.onFollow?.(rt, b, k);
}
// 十四部隊を十四人ずつ。物見の射手と室内の守り・居所・自分の組も合わせて約二百五十人。
function mkB(...a) { return drainSteps(mkBK(...a)); }
function* mkBK(rt, o) {
  // 12/05 F19 K748（司令塔「寄せ手が城兵の十倍に見えるのが狙い」）：側を入れ替えた写し（d14）は def.garrisonScale で城兵の組（表の 1）の本物を減らす（持ち場ごとに少数で守る）
  if (SH.flip && o.team === 1 && rt.def.garrisonScale) o = { ...o, n: Math.max(4, Math.round((o.n || 14) * rt.def.garrisonScale)) };
  if (SH.flip && (o.team === 0 || o.team === 1)) o = { ...o, team: 1 - o.team };   // K661：d14 は側を入れ替える（表の 0＝織田・1＝城兵のまま書く）
  // 総勢は備の表へ。近い一組は全員が本物。塀を抜けて消える軽い後列を置かない。
  // 交戦中の消失・同じ場所への補充・将の再出現をこの戦では行わない。
  // 11/5：o.n で一組の人数を変える（大手の寄せ手は城兵より厚く。kaito 一1 史実の兵数の比）。
  const n = o.n || 14;
  yield 1; const b = makeButai(rt, { ...o, nominal: n, real: o.real ?? n, maxReal: n,
    nearReal: n, farReal: n, noSwitch: true, lightWidth: o.at.x < NISHI_X ? 2 : 7, lightDepth: 12,
    mix: o.kind === 'ashigaru' ? { ashigaru: 0.8, samurai: 0.2 } : undefined });
  b.paperNominal = o.paperNominal; // 備の推定人数。近い実兵十四人とは別。
  if (b.light) b.light.visible = false; // 通れず本物に替えられない場所へ軽い兵を残さない。
  if (b.real) b.real.noAI = true;
  return b;
}
// 搦手の尾根道は幅六メートル。横陣の端や遠景の散らばった位置を持ち場にしない。
function mkKarameteTroops(rt, o) {
  const b = mkB(rt, { ...o, real: 0 });
  // 後列も主殿の北を回る折れに沿わせ、裏壁へ押し重ならない。
  b.tkRoadColumn = true;
  // 初めに本物へ替える位置も尾根の幅に収める。
  const canSpawn = b._canSpawn, grow = b.growReal;
  b._canSpawn = (x, z) => canSpawn(x, z) && (x >= NISHI_X - 2 || Math.abs(z) < 1.3);
  b.order({ id: 'hold', form: 'column' });
  b.growReal = (n) => {
    const made = grow.call(b, n);
    // 城攻めの道に従う。野戦の頭が隊を切岸の横へ広げないようにする。
    if (b.real) b.real.noAI = true;
    return made;
  };
  b.growReal(o.n || 14);
  return b;
}
// 城主が果てた後、信忠は旗本に囲まれて搦手から本丸の旗の下へ入る（自ら門を打たず、斬り合いの最中に乗り込まない）。
function nobutadaEnters(rt) {
  const b = rt.flags.nobutada;
  if (deadB(b) || b._entered) return;
  b._entered = true; b.assault = null;
  // 11/18 23:50 持ち主（act bot 562秒★★：⑥で信忠の旗本13人が閉じたままの搦手門 (-77,0) の外に path のまま重なって止まった）：
  //   城主が果てたら、本丸に残る者が搦手の閂を外して落ちる（字の知らせは出さない）。旗本はその口から入る
  const kg = rt.flags.gates?.karamete;
  if (kg && !kg.opened && !kg.breached) kg.sally?.();
  setRoute(b, [...ROAD_KARAMETE.slice(2, -1), [-56, 3]]);
}
// 11/18 クラウドす：備えのピンは本人に一番近い生きた兵の足元へ。塀の上・段の縁など歩けない地面に立つ兵は選ばない（act bot「行けず：〇〇の備え（歩けない地面）」）
const GW = !/[?&]k1223gw=0(&|$)/.test(globalThis.location?.search || '');
function guardPinAt(rt, b) {
  let best = null, bd = Infinity; const p = rt.player.u.pos, w = rt.world;
  // 12/23 18:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1748 の 84〜147秒：②で印『三の丸の備え』が大手の喰違いの塀の内 (77,-7) の兵を指し、
  //   本人は塀の外 (79,-7) で六十秒立ち尽くした（速0・斬り合い0）：一番近い兵が塀の向こうなら、塀の無い兵を指す。みな塀の向こうなら、
  //   本人から塀無しに行ける寄せ道の点のうちその兵に一番近い所を指す（半秒ごとに選び直す・?k1223gw=0 で前）
  if (GW && rt.army?.wallBetween && b.real?.units?.length) {
    const c = b._gw || (b._gw = { t: -1, pos: null });
    if (rt.t - c.t < 0.5 && c.pos) return c.pos;
    c.t = rt.t; c.pos = null;
    let nu = null, nd = Infinity, fu = null, fd = Infinity;
    for (const u of b.real.units) { if (!u.alive || u.fleeing || u.perch || u.climb) continue; if (w?.walkable?.(u.pos.x, u.pos.z) === false) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < fd) { fd = d; fu = u; } if (d < nd && !rt.army.wallBetween(p, -1, u.pos)) { nd = d; nu = u; } }
    if (nu && nd < fd + 12) { b._pinLast = { x: nu.pos.x, y: nu.pos.y, z: nu.pos.z }; return (c.pos = nu.pos); }
    if (fu) {
      let q = null, qd = Infinity; const probe = b._gwP || (b._gwP = { x: 0, y: 0, z: 0 });
      for (const r of BOT_ROAD) { if (Math.hypot(r[0] - p.x, r[1] - p.z) < 2) continue; probe.x = r[0]; probe.y = p.y; probe.z = r[1]; if (rt.army.wallBetween(p, -1, probe)) continue; const d = Math.hypot(r[0] - fu.pos.x, r[1] - fu.pos.z); if (d < qd && d < fd) { qd = d; q = r; } }
      if (q) return (c.pos = { x: q[0], y: w?.heightAt?.(q[0], q[1]) ?? p.y, z: q[1] });
    }
  }
  for (const u of b.real?.units || []) { if (!u.alive || u.fleeing || u.perch || u.climb) continue; if (w?.walkable?.(u.pos.x, u.pos.z) === false) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; best = u.pos; } }
  if (best) { b._pinLast = { x: best.x, y: best.y, z: best.z }; return best; }
  // 12/23 10:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0712 の 218秒★★ 印「二の丸の備え」に着いて六秒なにも起きない）：
  //   歩ける所に兵がいない時、前のピン（_pinLast）は誰もいない所に残る。生きた兵が塀際・段の縁にいる時は、本人に一番近い兵の
  //   脇の歩ける地面（二〜八m の輪）へピンを移す。兵がいない時だけ前のピン。?k1223gp2=0 で前
  if (w?.walkable && !/[?&]k1223gp2=0(&|$)/.test(globalThis.location?.search || '')) {
    let nu = null, nd = Infinity;
    for (const u of b.real?.units || []) { if (!u.alive || u.fleeing) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < nd) { nd = d; nu = u.pos; } }
    if (nu) {
      let bx = null, bz = 0, bdd = Infinity;
      for (let r = 2; r <= 8; r += 2) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = nu.x + Math.cos(a) * r, z = nu.z + Math.sin(a) * r; if (w.walkable(x, z) === false) continue; const d = Math.hypot(x - p.x, z - p.z); if (d < bdd) { bdd = d; bx = x; bz = z; } } if (bx !== null) break; }
      if (bx !== null) return (b._pinLast = { x: bx, y: w.heightAt?.(bx, bz) ?? nu.y, z: bz });
    }
  }
  // 11/18 クラウドす（act bot「行けず：492〜528秒 本丸の備え（歩けない地面）」）：歩ける所に兵がいない時は前のピンのまま。無ければ備えの真ん中から近い歩ける地面を輪に探す
  if (b._pinLast) return b._pinLast;
  if (w?.walkable && w.walkable(b.pos.x, b.pos.z) === false) {
    for (let r = 2; r <= 12; r += 2) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = b.pos.x + Math.cos(a) * r, z = b.pos.z + Math.sin(a) * r; if (w.walkable(x, z) !== false) return (b._pinLast = { x, y: w.heightAt?.(x, z) ?? b.pos.y, z }); }
  }
  return b.pos;
}
function deadB(b) { return !b || !b.real || b.real.count <= 0 || b.real.routed || b.real.units.every((u) => !u.alive || u.fleeing || u.woundOut || u.noTarget); }

// 高遠の守りは土橋と曲がる口を通って退く。本丸では奥の守りを続ける。
// 道と門の記録は準備時だけ作り、見回りは一秒ごと。共通の守備判断を変えない。
function takatoDefense(rt) {
  const F = rt.flags;
  const hon = [[-2.125, -8], [GATE_HON.x, GATE_HON.z], [-45, -8], [-43.6, -4], [-45, 0], [-52, 0]];
  const san = [[70, -4], [57, 10], [43, GATE_NI.z], [GATE_NI.x, GATE_NI.z], [-2.125, -8]];
  const posts = [
    { b: F.sanSpear, zone: 'san', road: san, next: 'ni' },
    { b: F.sanGun, zone: 'san', road: san, next: 'ni' },
    { b: F.hodoinSpear, zone: 'hon', road: hon, next: 'hon' },
    { b: F.niSpear, zone: 'ni', road: hon, next: 'hon' },
  ];
  const doors = [F.gates.gateNi, F.gates.honOuter, F.gates.honInner].map((gate) => {
    const s = gate.struct, x = (s.seg[0] + s.seg[2]) / 2, z = (s.seg[1] + s.seg[3]) / 2;
    const end = gate === F.gates.gateNi ? san[san.length - 1] : hon[hon.length - 1];
    return { gate, x, z, side: Math.sign((end[0] - x) * s.nx + (end[1] - z) * s.nz) || 1, active: false };
  });
  return { usingGate: (gate) => doors.some((q) => q.gate === gate && q.active), tick() {
    // 12/05 20:58 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2037・2037-2 の 272・280秒 倒れ★★：三の丸が落ちた後の④で、
    //   塀を降りて二の丸へ退く途中の「三の丸の鉄砲（塀の上）」が、土橋の手前で退く本人の背を撃ち続けた〔受けた傷の一番が鉄砲 58・82〕）：
    //   退き道を歩く間は撃たない（すぐそばの敵へ筒を振るう closeShot は今のまま。二の丸に着けば元の通り撃つ・数・強さは同じ）
    { const sg = F.sanGun?.real; if (sg) { const walking = !!(F.sanGun.tkRetreat && F.sanGun._route); if (walking) { if (sg.fire !== false) { sg._tkFire0 = sg.fire; sg.fire = false; sg._tkFireOff = true; } } else if (sg._tkFireOff) { sg.fire = sg._tkFire0; sg._tkFireOff = false; } } }
    if (!F.refresh || F.step < 1) return;
    // 塀から降りた鉄砲衆が退き道の途中で止まった時は、今の折れを下知し直す。
    // 道を飛ばしたり射撃停止を解いたりせず、二の丸へ着いてから持ち場に戻す。
    const gun = F.sanGun, gr = gun?.real;
    if (gun?.tkRetreat && gun._route && gr && !deadB(gun)) {
      const c = gr.center?.() || gun.pos;
      const watch = gun._tkRetreatWatch || (gun._tkRetreatWatch = { x: c.x, z: c.z, t: rt.t });
      if (Math.hypot(c.x - watch.x, c.z - watch.z) > 2) {
        watch.x = c.x; watch.z = c.z; watch.t = rt.t;
      } else if (rt.t - watch.t >= 15 && !gr._pinH && !gun._bridgeFight) {
        const point = gun._route[gun._i - 1];
        if (point) marchRoute(gun, point[0], point[1]);
        watch.t = rt.t;
      }
    } else if (gun) gun._tkRetreatWatch = null;
    for (const p of posts) {
      const b = p.b;
      if (deadB(b) || b._route) continue;
      if (p.zone === 'hon') continue;
      const lost = p.zone === 'san' ? F.sanFell : F.niFell;
      const generalDown = b.general && !b.real.units.some((u) => u.alive && u.name === b.general);
      // 門を破られ槍の備えが退いた後も、手の届かない棚の八人だけで
      // 三の丸を塞がない。鉄砲衆も降りて次の曲輪で戦い続ける。
      const wallAbandoned = b === F.sanGun && p.zone === 'san' && F.gates.oteInner.opened &&
        (F.sanSpear.tkRetreat || deadB(F.sanSpear));
      if (!lost && !generalDown && !wallAbandoned && b.real.count > 4 && b.morale >= 22) continue;
      b.tkRetreat = true; b.assault = null;
      // 11/6 描いて遊んで：三の丸が落ちても塀の棚の鉄砲衆が残り、外の寄せ場を撃ち続けた。棚から曲輪の内へ降りて共に退く。
      if (b === F.sanGun) for (const u of b.real.units) {
        if (!u.alive || !u.perch) continue;
        u.perch = null;
        const x = [74.2, 73.2, 72].find((x) => rt.world.walkable(x, u.pos.z, rt.world.heightAt(x, u.pos.z))) ?? 73.2;
        u.pos.set(x, rt.world.heightAt(x, u.pos.z), u.pos.z);
        if (u.mesh) u.mesh.position.copy(u.pos);
      }
      for (const q of doors) {
        if ((p.zone === 'san') !== (q.gate === F.gates.gateNi)) continue;
        q.active = true;
        if (!q.gate.breached && !q.gate.opened) q.gate._openNow(false);
      }
      // 南側の塀から降りた鉄砲衆は、北の門前へ戻らず曲輪の道へ合流する。
      // 門前を目指すと塀際で止まり、退却中の射撃停止が解けない。
      setRoute(b, b === F.sanGun && p.zone === 'san' ? p.road.slice(1) : p.road);
      p.zone = p.next; p.road = hon; p.next = 'hon';
      battleEvent(rt, EVENT_RETREAT, b.pos, b.real, 1, false, '城兵が土橋を渡り、奥の備えへ退く');
    }
    for (const q of doors) {
      if (!q.active || q.gate.breached) continue;
      let passed = true;
      const s = q.gate.struct;
      // 残る後列と、同じ門を使う出撃の組も待つ。秒数だけで閉めない。
      for (const p of posts) {
        if (!p.b.tkRetreat || deadB(p.b)) continue;
        for (const u of p.b.real.units) {
          if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
          if (((u.pos.x - q.x) * s.nx + (u.pos.z - q.z) * s.nz) * q.side < 2) { passed = false; break; }
        }
        if (!passed) break;
      }
      if (q.gate === F.gates.gateNi && (F.sallyOut || F.sallyUntil || F.sallyReturning || F.reserveDef._route)) passed = false;
      // 攻め手が通行中なら、閉め直す待ちを残す。ここで待ちを消すと、
      // 二の丸・本丸の門が壊れていなくても開いたままになる。
      if (passed && !q.gate.occupied && q.gate.close()) q.active = false;
    }
  } };
}

// 退避の印も自動操作の一歩も、土橋と曲がる口の足場を共用する。
// 共通の探索が半秒ごとに呼ぶ。調べる点は使い回し、兵・形・材質を増やさない。
function takatoRetreatPath(rt, to) {
  const from = rt.player.u.pos;
  if (!localClear(rt.army, from, to, true)) return false;
  const step = rt.flags.retreatStep;
  const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / .75));
  let y = from.y;
  for (let i = 1; i <= count; i++) {
    step.x = from.x + (to.x - from.x) * i / count;
    step.z = from.z + (to.z - from.z) * i / count;
    step.y = groundAt(rt.world, step.x, step.z, y);
    // 下りも登りと同じ歩幅で調べる。堀底の平らな所へ飛び下りる退路を選ばない。
    if (Math.abs(step.y - y) > .65 || !clearFoot(rt, step)) return false;
    y = step.y;
  }
  return true;
}

// 12/12 20 UTC クラウド 高遠の一時間の持ち主：重なりの見張り（間引かれた兵を一秒に一歩ずつ持ち場へ・横へ半歩）を関数に分け、
//   逆寄せ（k780 取って返す新手）の間も回す（下の k780WaveTick の口）。
// 12/26 クラウド 高遠の一時間の持ち主（act bot --mobile 1732 の 603秒★『大手の後続』の足軽が move・行き先 (-41,-2)・塀あり・隊速0 のまま (-21,-3) で二十秒＝
//   逆寄せの間は戦の update が止まり（jikanFrozen）、下の塀越しの寄り道（?k1224rv）が回らなかった）→ 寄り道を一つの口にまとめ、update と逆寄せの毎コマの口（k780HoldTick）の両方から回す
//   （一秒に一度の刻みは F._tkRvT で持つので二度は回らない・人は足さない・減らさない・?k1226rh=0 で逆寄せの間の分だけ前）
function tkRvTick(rt, dt) {
  const F = rt.flags;
    if (!SH.flip && !/[?&]k1224rv=0(&|$)/.test(globalThis.location?.search || '') && (F._tkRvT = (F._tkRvT || 0) - dt) <= 0) {
      F._tkRvT = 1;
    // 12/25 00:15 UTC 追い（act bot --mobile 0003-3 の★★4回：『大手の後続（織田の後備え）』の足軽が move・行き先 (-42,-8)・塀あり・隊速0 のまま (-29,34) で二十秒）：
    //   大手の後続の組も同じ寄り道に入れる（?k1225rv=0 で前）
    const K1225RV = !/[?&]k1225rv=0(&|$)/.test(globalThis.location?.search || '');
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.isPlayerSquad || !(/味方の新手/.test(g.name || '') || K1225RV && /大手の後続/.test(g.name || '')) || g.order !== 'move' || !g.dest || g.routed || !g.count) { g._tkRv = null; continue; }
        const c = g.center?.(); if (!c) continue;
        const s = g._tkRv;
        if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 2 || s.dx !== g.dest.x || s.dz !== g.dest.z) { g._tkRv = { x: c.x, z: c.z, t: rt.t, dx: g.dest.x, dz: g.dest.z }; continue; }
        if (rt.t - s.t < 10) continue;
        s.t = rt.t;
        const D = g.dest, cy = rt.world.heightAt(c.x, c.z);
        if (Math.hypot(D.x - c.x, D.z - c.z) < 8 || !rt.army.wallBetween({ x: c.x, y: cy, z: c.z }, -1, { x: D.x, y: rt.world.heightAt(D.x, D.z), z: D.z })) continue;
        let best = null, bd = Infinity;
        for (const [x, z] of ROAD_OTE) {
          if (Math.hypot(x - c.x, z - c.z) < 5) continue;
          const d = Math.hypot(x - D.x, z - D.z);
          if (d < bd && !rt.army.wallBetween({ x: c.x, y: cy, z: c.z }, -1, { x, y: rt.world.heightAt(x, z), z })) { bd = d; best = [x, z]; }
        }
        if (!best) continue;
        const keep = { x: D.x, z: D.z }, prev = g.onArrive;
        const pt = { x: best[0], z: best[1] };
        g.dest = pt; g._tkRv = null;
        for (const u of g.units) if (u.alive && !u.isPlayer) { u.moveTo = null; u._farWant = null; u.aiT = 0; }
        g.onArrive = (q) => { if (q.dest === pt && q.order === 'move') { q.dest = keep; q.onArrive = prev || null; } };
      }
    }
}

function tkSpread(rt, dt) {
  const F = rt.flags;
  if ((!rt.over || F.ending) && (F.tkSpreadT = (F.tkSpreadT || 0) - dt) <= 0) {
    F.tkSpreadT = 1;
    const W = rt.world, A = rt.army, probe = F._tkSpP || (F._tkSpP = { x: 0, z: 0, y: 0 }), dirs = [[1, 0], [0.7071, 0.7071], [0.7071, -0.7071], [0, 1], [0, -1], [-0.7071, 0.7071], [-0.7071, -0.7071], [-1, 0]];
    const ok = (u, nx, nz) => {
      const ny = groundAt(W, nx, nz, u.pos.y);
      probe.x = nx; probe.z = nz; probe.y = ny;
      return W.walkable(nx, nz) && Math.abs(ny - u.pos.y) < 0.8 && !A.wallBetween(u.pos, -1, probe) && !(A.solids?.length && A.solidBlocked(u, nx, nz)) ? ny : null;
    };
    for (const g of A.groups) {
      if (!g?.units?.length || g.routed || g.civ || g.hidden || typeof g.slotPos !== 'function' ||
          (rt.over && !/^(信忠の搦手の後ろ|大手の寄せ手の後ろ)/.test(g.name || ''))) continue;
      let al = null;
      for (const u of g.units) {
        if (!u.alive || u.fleeing || u.downed || u.climb || u.perch || u.mounted || u.isPlayer || !(u.qualityAbstract || u.farSim)) continue;
        const lp = u._tkSpL || (u._tkSpL = { x: NaN, z: 0 }), still = Math.hypot(u.pos.x - lp.x, u.pos.z - lp.z) < 0.3;   // 一秒前から三十cm 内（塀へ歩み続けて速さだけ残る兵も入れる）
        lp.x = u.pos.x; lp.z = u.pos.z;
        if (!still) continue;
        al = al || g.units.filter((v) => v.alive && !v.fleeing && !v.downed);
        const o = al.find((v) => v !== u && Math.abs(v.pos.x - u.pos.x) < 0.5 && Math.abs(v.pos.z - u.pos.z) < 0.5 && Math.abs(v.pos.y - u.pos.y) < 1.5);
        if (!o) continue;
        // 重なりが密な時も、今より近づかない一歩なら許す。
        // 全員から八十cm離れるまで動けないと、同じ一点から誰も出られない。
        const clearStep = (x, z) => !al.some((v) => v !== u &&
          Math.hypot(v.pos.x - x, v.pos.z - z) < 0.8 &&
          Math.hypot(v.pos.x - x, v.pos.z - z) < Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) + 0.05);
        const s = g.slotPos(u.slot, g.initial, F._tkSlot || (F._tkSlot = { x: 0, z: 0 })), dx = s.x - u.pos.x, dz = s.z - u.pos.z, dd = Math.hypot(dx, dz);
        let ny = null, nx = 0, nz = 0;
        if (dd > 0.6) {
          const k = Math.min(1, dd) / dd; nx = u.pos.x + dx * k; nz = u.pos.z + dz * k;
          if (clearStep(nx, nz)) ny = ok(u, nx, nz);
        }
        if (ny == null) {
          let ax = u.pos.x - o.pos.x, az = u.pos.z - o.pos.z, l = Math.hypot(ax, az);
          if (l < 0.02) { const a = u.id * 2.39996; ax = Math.sin(a); az = Math.cos(a); l = 1; }
          ax /= l; az /= l;
          const sg = (u.id & 1) ? 1 : -1;
          for (const [c, sn] of dirs) {
            nx = u.pos.x + (ax * c - az * sn * sg) * 0.6; nz = u.pos.z + (az * c + ax * sn * sg) * 0.6;
            if (clearStep(nx, nz) && (ny = ok(u, nx, nz)) != null) break;
          }
        }
        if (ny == null) continue;
        u.pos.x = nx; u.pos.z = nz; u.pos.y = ny; u._cpx = nx; u._cpz = nz; lp.x = nx; lp.z = nz;
      }
    }
  }
}

// 12/12 22 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2205＝767秒・討5：⑥の逆寄せ『取って返す新手』が百三十秒本人へ着かず討0・
//   描かずの探り _tk_waveprobe.mjs で、新手が法幢院曲輪の塀の内 (-23,60) に集まり、塀の外 (-16,72) の本人と十二〜十八m の間で
//   百五十秒うろつき続けた＝的（本人）へまっすぐ歩いて塀に当たり、六m 先の曲輪の口 (-16,66) を回らない）：
//   逆寄せの間、塀を挟んで一秒より長く止まった新手は、自分からも本人からも塀を挟まない一番近い曲輪の口へ歩かせる（兵は足さない・減らさない・?k1212wg=0 で前）
const WG2 = !/[?&]k1220wg=0(&|$)/.test(globalThis.location?.search || '');
const WT = !/[?&]k1225wt=0(&|$)/.test(globalThis.location?.search || '');
// 12/24 21:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2025-2 の 680秒 (-71,49)・2047 の 646秒 (-58,41)：取って返す新手の騎馬・侍大将が
//   塀越しの本人を的にしたまま止まった＝馬の者は下の見張りから外され、曲輪の口へ回されなかった）：馬の者も口へ回す（人は足さない・?k1224wm=0 で前）
const WGM = !/[?&]k1224wm=0(&|$)/.test(globalThis.location?.search || '');
const WN = !/[?&]k1225wn=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 03:25 UTC クラウド 高遠の一時間の持ち主（描かずの探り _tk_nearprobe.mjs 690〜780秒：逆寄せの新手が本人の二〜五m に寄っても、高さが三〜六m 違う段（本丸の石垣の上下）で
//   本人を的にしたまま塀が無いので口へ回されず、討ち合えないまま止まる＝0257 の 764秒★★『そばの敵が六秒なにもしない』の根）：高さが二・五m 超違う十二m 内の兵も塀越しと同じに口へ回す（人は足さない・?k1225wy=0 で前）
const WY = !/[?&]k1225wy=0(&|$)/.test(globalThis.location?.search || '');
const TK_GAPS = TAKATO_BASE_PLAN.kuruwa.flatMap((k) => (k.gapAt || []).map(([x, z]) => ({ x, z })));
// 12/28 10:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1004 の 711秒★・0832 の 358秒★：逆寄せの間『味方の新手』の侍が attack のまま、
//   塀の向こうの『取って返す新手』を的に (-20,34)・(34,3) で二十秒・隊速0・近い味方22m＝組の真ん中は動くので組の寄り道（k1225ag）に掛からず、一人だけ塀に当たる）：
//   逆寄せの間は、味方の攻めの組の兵も一人ずつ、的（無ければ組の行き先）との間の塀を見て同じ口へ回す（人は足さない・減らさない・?k1228wf=0 で前）
const WF = !/[?&]k1228wf=0(&|$)/.test(globalThis.location?.search || '');
function tkWaveGap(rt, W, dt) {
  const F = rt.flags, me = rt.player?.u, g = W?.g;
  if (!me?.alive || !g?.units || (F._tkWgT = (F._tkWgT || 0) - dt) > 0) return;
  F._tkWgT = 1;
  tkGapUnits(rt, g.units, false);
  if (WF) for (const fg of rt.army.groups) {
    if (fg.team !== 0 || fg.isPlayerSquad || fg.order !== 'attack' || fg.routed || fg.civ || fg.honjin || fg.stay || fg.guard || !fg.count || !/味方の新手|大手の後続/.test(fg.name || '')) continue;
    tkGapUnits(rt, fg.units, fg);
  }
}
function tkGapUnits(rt, units, own) {
  const me = rt.player.u;
  const A = rt.army, Wd = rt.world, P = me.pos;
  let open = null;
  for (const u of units) {
    if (!u.alive || u.gone || u.fleeing || u.downed || u.swing || u.atk || u.climb || u.perch || (u.mounted && !WGM)) { if (u) u._tkWg = null; continue; }
    const lp = u._tkWg || (u._tkWg = { x: NaN, z: 0, gx: NaN, gz: 0, bd: 1e9, bt: 0 });
    let still = Math.hypot(u.pos.x - lp.x, u.pos.z - lp.z) < 1.2;
    lp.x = u.pos.x; lp.z = u.pos.z;
    // 12/25 18:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1843 の 772秒★★ 3回：『取って返す新手』の騎馬が本人でなく塀の向こうの味方〈大手の後続 (-71,43)〉を的にし、
    //   本人との間に塀が無いので口へ回されず (-38,8) で二十秒止まる）：的が本人でない時は、その的との間の塀を見て口へ回す（人は足さない・?k1225wt=0 で前）
    const tg = (WT || own) && u.target && u.target !== me && u.target.alive !== false && !u.target.gone && !u.target.downed && u.target.pos ? u.target : null;
    const od = own && !tg && own.dest && Number.isFinite(own.dest.x) ? { x: own.dest.x, y: Wd.heightAt(own.dest.x, own.dest.z), z: own.dest.z } : null;
    if (own && !tg && !od) { u._tkWg = null; continue; }
    const Q = tg ? tg.pos : od || P;
    const d = Math.hypot(u.pos.x - Q.x, u.pos.z - Q.z);
    // 12/20 01:50 UTC クラウド 高遠の一時間の持ち主（描かずの探り _tk_waveprobe.mjs 765〜808秒：逆寄せの終いの波 6人が本丸の塀の向こう (-74,11) で、
    //   本人 (-77,-7) と十七〜十八m のまま四十秒。兵は塀に沿って一秒に一m 余り揺れ続け「止まった」に数えられず、口へ回されなかった）：
    //   本人との間が四秒縮まらない兵も止まった兵と同じに見る（兵は足さない・減らさない・?k1220wg=0 で前）
    if (WG2) { if (d < (lp.bd ?? 1e9) - 1) { lp.bd = d; lp.bt = rt.t; } else if (rt.t - (lp.bt || 0) > 4) { still = true; lp.bd = d; lp.bt = rt.t; } }
    // 口へ向かっている兵：着いた（二m 内）か本人との間の塀が無くなったら、元の寄せへ戻す
    if (Number.isFinite(lp.gx)) {
      if (Math.hypot(u.pos.x - lp.gx, u.pos.z - lp.gz) < 2 || !(A.wallBetween(u.pos, -1, Q) || (WY && d < 12 && Math.abs(u.pos.y - Q.y) > 2.5))) { lp.gx = NaN; if (u.moveTo) u.moveTo = null; u.aiT = 0; continue; }
      if (!still) { u.moveTo = { x: lp.gx, z: lp.gz }; continue; }
    }
    // 12/25 01:40 UTC クラウド 高遠の一時間の持ち主（描かずの探り _tk_nearprobe.mjs 700〜800秒：逆寄せの新手の足軽が本丸の塀の向こうで本人 (-77,-7) の一・七〜二・九m に寄り、
    //   本人を的にしたまま塀越しで討ち合えず（本人も塀越しは突けない）波ごと討0〜1＝0012-2 の『本人のそば行1m で何もしない』の根。三m 内は口へ回さなかった）：
    //   塀を挟む兵は三m 内でも口へ回す（人は足さない・減らさない・?k1225wn=0 で前）
    if (!still || (d < 3 && !WN) || d > 60 || !(A.wallBetween(u.pos, -1, Q) || (WY && d < 12 && Math.abs(u.pos.y - Q.y) > 2.5))) continue;
    if (!open && !own) { open = TK_GAPS.filter((q) => Math.hypot(q.x - P.x, q.z - P.z) < 60 && !A.wallBetween({ x: q.x, y: Wd.heightAt(q.x, q.z), z: q.z }, -1, P)); }
    const opQ = tg || own ? TK_GAPS.filter((q) => Math.hypot(q.x - Q.x, q.z - Q.z) < 60 && !A.wallBetween({ x: q.x, y: Wd.heightAt(q.x, q.z), z: q.z }, -1, Q)) : open;
    let best = null, bd = 1e9;
    for (const q of opQ) {
      const c = Math.hypot(q.x - u.pos.x, q.z - u.pos.z) + Math.hypot(q.x - Q.x, q.z - Q.z);
      if (c >= bd || Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 1.5 || A.wallBetween(u.pos, -1, { x: q.x, y: Wd.heightAt(q.x, q.z), z: q.z })) continue;
      bd = c; best = q;
    }
    if (!best) continue;
    lp.gx = best.x; lp.gz = best.z; lp.bd = 1e9; lp.bt = rt.t;
    if (u.target && A.wallBetween(u.pos, -1, u.target.pos || P) && !tg) u.target = null;
    u.moveTo = { x: best.x, z: best.z }; u.aiT = 1.5; u.jamT = 0; u.jammed = false;
  }
}

// 12/25 19 UTC クラウド 高遠の一時間の持ち主（17:45 の【未】① act bot 1824 の 683秒★★：城兵の『新手』十二人が hold のまま搦手の西 (-120,−12) の切岸の帯で二十一組重なる。
//   本人が本丸で西を向くと前を埋める新手が六十四m 先＝搦手門の外の切岸の下に立ち、塀を越えられず重なった）：城兵の新手は搦手門（x −76）の内にだけ置く（兵の数・強さは同じ・?k1225rw=0 で前）
const TK_RW = /[?&]k1225rw=0(&|$)/.test(globalThis.location?.search || '');
const takato_siege = {
  // 12/30 クラウドせ K1984-2（docs/specs/shijitsu/takato.md 99行・『信長公記』：籠城の兵は曲輪の内・城外へは大手で切って出た）：
  //   布陣の表の武田の塊のうち、城の外に立つ搦手の備え（tkTw・搦手門の外 x −120）・曲輪の備え c（tkTc・大手門の外 x 80）・北と南の奥（tkTd）を
  //   始めから置かない（途中で消さない・fujin_place.js fujinFor）。武田編 d14 は自分の def で外す。?k1984tk=0 で前・紙 docs/specs/takato_soto_1230.md
  fujinOmit: /[?&]k1984tk=0(&|$)/.test(globalThis.location?.search || '') ? null : /^tkT[wcd]\d$/,
  // 11/18 K363 クラウド k365-cloud-50（司令塔：cloud-14 の確かめで「途中から続ける」が無い戦）：段は右上の任務（F.objStage ①寄せ・②打って出た城兵を追う・
  //   ③三の丸・④二の丸・⑤本丸の最期）。前の段は音もなく済ませる（城兵は受けた・前の曲輪の門は開いた・曲輪は落ちた）。包囲の段（b_takato.js）は寄せの前に済ませる
  checkpointStep: (rt) => rt.flags.step >= 1 ? Math.max(1, rt.flags.objStage || 0) : 0,
  // 12/12 クラウド 高遠の持ち主（重さ）：本人が寄った時に櫓・主殿の中を一棟ずつ組み、三の丸の櫓（65,-16）で一コマ 103ms（描かず・iPhone 横の真似）。
  //   本人の通る三の丸・二の丸・本丸の八棟は読み込みの間に組む（naka.js nakaPrepare・本能寺・佐和山と同じ口・?nonakapre で前）
  nakaPre: [[65, -16], [60, 18], [45, -16], [6, -27], [7, 27], [-6, 15], [-54, 9], [-64, 0]],
  resumeSteps: [
    [1, function (rt) { if (!(rt.flags.step >= 1)) this.assault(rt); }],
    [2, function (rt) {
      const F = rt.flags;
      if (receivedSally(F)) return;
      F.sallyContact = 4; F.sallyBegun = true; F.sallyOut = false; F.sallyUntil = rt.t;   // 次のコマで城兵が門の内へ退き、③（退く城兵に続け）の任務になる
      mainObj(rt, 2);
    }],
    [3, function (rt) {
      const F = rt.flags;
      if (F.sanFell) return;
      F.sallyContact = Math.max(4, F.sallyContact || 0);
      for (const g of [F.gates.oteOuter, F.gates.oteInner]) if (g && !g.breached && !g.opened) g._openNow(false);
      F.sallyUntil = 0; F.sallyReturning = false; F.sallyOut = false;
      this.onZoneFall(rt, 'san');
      F.guideRoadI = Math.max(F.guideRoadI ?? 1, 6); F.botRoadI = Math.max(F.botRoadI ?? 1, 6);   // 道の印を三の丸の中の折れから（大手道の入口へ戻さない）
    }],
    [4, function (rt) {
      const F = rt.flags;
      if (F.niFell) return;
      if (F.gates.gateNi && !F.gates.gateNi.breached && !F.gates.gateNi.opened) F.gates.gateNi._openNow(false);
      F.sanT = Math.min(F.sanT ?? rt.t, rt.t - 21);   // 三の丸から二十秒の待ちは済んだ物に
      this.onZoneFall(rt, 'ni');
      F.guideRoadI = Math.max(F.guideRoadI ?? 1, 8); F.botRoadI = Math.max(F.botRoadI ?? 1, 8);   // 道の印を二の丸の門から
    }],
    [5, function (rt) {
      const F = rt.flags;
      if (F.lordDying) return;
      for (const g of [F.gates.honOuter, F.gates.honInner]) if (g && !g.breached && !g.opened) g._openNow(false);
      F.niT = Math.min(F.niT ?? rt.t, rt.t - 16);
      this.honTaken(rt);
      F.honT = Math.min(F.honT ?? rt.t, rt.t - 80); F.metLord = rt.t - 5; F.hanaReleased = true;
      this.lastStand(rt);
      F.guideRoadI = Math.max(F.guideRoadI ?? 1, BOT_ROAD.length - 1); F.botRoadI = Math.max(F.botRoadI ?? 1, BOT_ROAD.length - 1);
    }],
  ],
  // 続ける時の本人の置き場：寄せは竹束の列、②③は大手の門の前、④は二の丸の土橋の手前、⑤は本丸の旗
  resumeAt(rt, step, from) {
    if (step <= 2) return { x: 97, z: 0 };   // 大手門（77）の外の寄せ道
    if (step === 3) return { x: 62, z: -2 };   // 三の丸の中の道（大手の枡形 [65,-8] から [57,10] の間）
    if (step === 4) return { x: GATE_NI.x + 6, z: GATE_NI.z };   // 二の丸の門の外（三の丸の側）
    if (step === 5) return { x: rt.flags.honPost?.x ?? -52, z: rt.flags.honPost?.z ?? 0 };
    return from;
  },
  // 12/26 JPjoy：続けた後の右上の任務。段の流し直しは②までしか札を書かず（④以降は毎コマの guideAssault が書く）、その後で保存の flags（objText・objStage）が
  //   戻るので、「もう出ている」と見て二度と書き直されなかった（⑥で続けると「③ 退く城兵を追い」のまま終わりまで）。保存の段の札を一度出し直す。?k1226tk=0 で前
  afterResume(rt) {
    const F = rt.flags;
    if (!/[?&]k0102sg=1(&|$)/.test(globalThis.location?.search || '') || /[?&]k1226tk=0(&|$)/.test(globalThis.location?.search || '') || !(F.step >= 1) || !(F.objStage >= 0)) return;
    F.objText = null;
    mainObj(rt, F.objStage);
    // 城主の最期に入った後の記録（最期の台詞の四秒半の間の記録も）：作り直した城の主は生きて立つので果てた姿に戻す。
    //   そのままだと先手の備が崩れた数の戦場で「先手が崩れた。退け」の負けになり（⑥で閉じて続けると半分ほど）、勝った場合も印が主殿の城主を指し得た
    if (F.lordDying) {
      F.keepFell = true; F.lordState = 'dead';
      const lord = F.keep?.lord;
      if (lord?.alive) { lord.invuln = false; lord.hp = 0; rt.army.kill(lord, null); }
    }
  },
  // bot の跡に、行き先のピンと打って出た城兵の受け（②）の様子を足す（MB係四 11/13）
  // 12/24 19:35 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1905-3：⑥が403秒から855秒の打ち切りまで〔済〕にならず、本人は旗の二m 内に立ち続けた。跡に訳が無い）：
  //   跡の尾に『旗の下の秒・城主の倒れ d・最期 f・対面 m・続きの段 k・逆寄せ j』を足す（見るだけ・動きは変えない）
  botDbg: (b) => { const F = b.flags, g = b.missionGuide; return `P${g?.marker ? g.pos.x.toFixed(0) + ',' + g.pos.z.toFixed(0) + ':' + (g.label || '') : '-' + (F._gm || '')}|s${F.sallyBegun ? 1 : 0}${F.sallyOut ? 'o' : ''}${F.sallyUntil ? 'u' : ''}${F.sallyReturning ? 'r' : ''}c${(F.sallyContact || 0).toFixed(0)}k${F.sallyInteriorKills || 0}|g${Math.round(F.gates?.honOuter?.struct?.hp ?? -1)}/${Math.round(F.gates?.honInner?.struct?.hp ?? -1)}|b${[F.oteSpear, F.reserve, F.dan2, F.karameteSpear, ...(F.follows || [])].map((q) => q && !deadB(q) ? q.real?.units?.filter((u) => u.alive && !u.fleeing).length ?? 0 : 'x').join(',')}|w${F.retreatTo ? (F.retreatWhy || '') : '-'}|h${(F.honHold || 0).toFixed(0)}${F.keep?.down ? 'd' : ''}${F.keepFell ? 'f' : ''}${F.metLord != null ? 'm' : ''}${F.k652m ? 'k' + F.k652m[0] : ''}${b._k780j ? 'j' + (b._k780j.done ? 'd' : b._k780j.wave ? 'w' : b._k780j.gap != null ? 'g' : '-') : ''}`; },
  // 命懸けの戦場（docs/lethal_field_spec_1108.md）。入れる前から bot が倒れるので、倒れすぎない強さ（11/10 命懸けの係）
  lethal: { soft: true },
  // 見物の民は共用の描画と避難処理だけを使い、兵の名簿・当たり・戦功へ入れない。
  civilianCrowd: {
    bounds: { minX: TW.wx(-160), maxX: TW.wx(180), minZ: -100, maxZ: 100 },
    bands: [
      { ...TW.fw(117, 67), kinds: ['townsman', 'merchant', 'woman', 'child'], mode: 'watch', route: peopleRoute(PEOPLE_PATHS[1]) },
      { ...TW.fw(142, 76), kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'], mode: 'watch', route: peopleRoute(PEOPLE_PATHS[2]) },
      // 法幢院の堂の東側で見守り、東の曲輪の口から里道へ。南の断崖へ下ろさない。
      { x: -36, z: 63, kinds: ['monk', 'monk', 'farmer'], mode: 'watch',
        route: peopleRoute([[-36, 66], [-30, 66], ...PEOPLE_PATHS[0]]) },
    ],
  },
  // 揺れと壁の補正が済んだ後、堀の砂へ視点が戻らないようにする。
  clampCamera(rt, pos) {
    const p = rt.player, u = p.u;
    if (NAKA.cur || rt.game?.photo || p.fpK >= .5 || p.mounted) return;
    const head = u.pos.y + 2.05 * (u.mesh?.scale.y || 1);
    // 味方の肩と逆茂木の上に、敵を見る隙間を残す。繰り返しても高さを足し続けない。
    pos.y = Math.max(pos.y, head + .55);
    const dx = pos.x - u.pos.x, dz = pos.z - u.pos.z, dy = pos.y - head;
    // 自分から視点までの線が斜面を横切る時は、その手前へ寄せる。
    const steps = Math.min(24, Math.max(1, Math.ceil(Math.hypot(dx, dz) / .4)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, x = u.pos.x + dx * t, z = u.pos.z + dz * t;
      if (rt.world.heightAt(x, z) + .45 > head + dy * t) {
        const safe = (i - 1) / steps;
        pos.set(u.pos.x + dx * safe, head + dy * safe, u.pos.z + dz * safe);
        break;
      }
    }
    // K365 クラウド36（描かずの見張り 209〜221 秒）：後ろがすぐ斜面だと頭の中まで寄り、本人が写らなかった。
    //   頭の後ろ一・三m で、斜面を上から越える高さ（頭の上三m まで）が取れればそこに置く
    const len = Math.hypot(dx, dz);
    if (len > .3 && Math.hypot(pos.x - u.pos.x, pos.z - u.pos.z) < Math.min(1.2, len * .9)) {   // 寄せ済みで一・三m 内に来た時も（224 秒の続き）
      // K365 クラウド36（全戦の測り直し 224〜235 秒）：真後ろが急な切岸だと三m でも越えられず、頭の真上に残って本人が写らなかった。
      //   真後ろ→斜め後ろ（左右四十度・八十度）の順に一・三m の口を探し、どれも無ければ頭の上一・四m・〇・四m 後ろに置く（上は斜面に当たらない）
      let done = false;
      for (const turn of [0, .7, -.7, 1.4, -1.4]) {
        const c = Math.cos(turn), s = Math.sin(turn), ux = (dx * c - dz * s) / len, uz = (dx * s + dz * c) / len;
        const bx = u.pos.x + ux * 1.3, bz = u.pos.z + uz * 1.3;
        let need = head;
        for (let i = 1; i <= 6; i++) {
          const t = i / 6, h = rt.world.heightAt(u.pos.x + (bx - u.pos.x) * t, u.pos.z + (bz - u.pos.z) * t) + .45;
          need = Math.max(need, head + (h - head) / t);
        }
        if (need <= head + 3) { pos.set(bx, Math.max(need, head + .3), bz); done = true; break; }
      }
      if (!done) pos.set(u.pos.x + dx / len * .4, head + 1.4, u.pos.z + dz / len * .4);
    }
    // 視点の中心だけでなく、近写しの画面の端も砂から離す。
    let floor = rt.world.heightAt(pos.x, pos.z);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      floor = Math.max(floor, rt.world.heightAt(pos.x + Math.cos(a) * .65, pos.z + Math.sin(a) * .65));
    }
    pos.y = Math.max(pos.y, floor + .45);
  },
  jinkei: [TAKATO_ATTACK, TAKATO_DEFEND],
  taisho: { b: null }, // 城将の討死だけで共通処理に勝利させず、本丸の確保まで戦う。
  noTaishoRaid: true, // 城兵の出撃はこの戦が管理する。別の本陣襲撃と逆向きの帰陣命令を重ねない。
  nearHatFadeRadius: 6,
  nearAllyFadeLevel: 1,
  onRearApproach(rt, u) { rt.flags.rearShadows?.warn(u); },
  nearAllyFadeRadius: 4.8, // 近い味方の背を既存の共用材質で透かす。兵の動きと当たりは残す。
  rangedWarning: true, // 狭間の射手が見えなくても、発射前の向きを知らせる。
  rangedThreatNeedsShot: true, // 玉込め中の射手の狙いだけで、門の道案内を退避へ替えない。
  meleeThreatHeight: 3, // 堀や塀の別の段にいる兵を、目前の打ち手として案内しない。
  botOrders: true, // 道・木戸・供・退き口は、この戦の下知に従う。
  // 足や腕に残る軽傷だけで門の道順を隠さない。出血と深手は手当てへ導く。
  woundRetreatNeeded: (rt) => rt.player.u.wounds?.bleed > .0001 || rt.player.u.hp < rt.player.u.maxHp * .6,
  keepWoundRetreatReason: true,
  retreatGuideLabel(rt, reached) {
    const p = rt.player;
    if (this.woundRetreatNeeded(rt)) {
      if (p.treatmentLeft <= 0) return '味方の後ろへ下がる';
      return '味方の後ろへ下がって手当て';
    }
    return reached ? '味方の後ろで構える' : '味方の後ろへ下がる';
  },
  retreatPathAllowed: takatoRetreatPath,
  botRetreatStepAllowed: takatoRetreatPath,
  dodgePointAllowed: takatoRetreatPath,
  treatmentTaskGuidance: true,
  treatmentApproachLabel: '印まで下がって手当て',
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.mounted) return '馬を降りて手当て';
    if (p.treatmentReady) return '手当て';
    if (!cue?.valid) return '味方の後ろへ下がる';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius) return '印まで下がって手当て';
    return '足を止めて手当て';
  },
  introTaskFirst: true,
  compactIntro: true,
  introText: '武田の城が次々と降る。高遠城の仁科盛信は降らぬ。織田の大軍は夜に浅瀬を渡った。夜明けに東の大手と西の搦手から攻める。',
  gateRamHold: 1.2, // 掛矢の重い一打ごとに間を置き、同じ音を鳴らし続けない。
  noWake: true, // 部隊が本物と遠景を管理する。共通の追加兵を重ねない。
  reserveFrom: 60, // 陣の厚み（K281）：待つ備を 60 秒から（大手の寄せは開戦から門前で押し合う。90 秒に本人の 30〜60m を埋める）
  // 12/19 03 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0327・0336・0341 の 105〜113秒★★：城兵の『新手』が戦場の南の端の外
  //   (-97,223)・(6,241)・(-71,242) を move で歩き、端の戻しで z 203 へ一息に引き戻された＝一本で 45〜66回。addGroup の跡で、新手の立て所が
  //   台地の外の切岸の下 (-64,-107)・(-154,14) にもなり、台地へ登る道を探して戦場の端の外を回っていた）：共通の待つ備・前を埋める備と、
  //   その 120m 先の見えない立て所（spawn_sight.js k712FarSpot）を、台地の帯（z −54〜76）の内に収める（兵の数・強さは同じ。?k1219rz=0 で前）
  //   台地の帯だけでは、大手の外の寄せ手の陣 (149,72)・(178,19) にも城兵の新手が立った（b_takato.js の reserveOk「城兵の新手は門の内」は
  //   織田編の高遠〔この def〕には読まれていなかった）→ 城兵の新手は大手門の内（x58 より西）にだけ置く（味方の新手はそのまま）
  ...(/[?&]k1219rz=0(&|$)/.test(globalThis.location?.search || '') ? {} : { reserveBox: { xw: 200, zn: -54, zs: 76 }, reserveOk: (rt, p, foe) => !foe || (p.x < 58 && (TK_RW || p.x > -74)) }),
  spawn: { x: TW.wx(115), z: 0, heading: -Math.PI / 2 },
  noFieldMap: true,   // 稲生の標準：小さな地図は出さず、行き先のピンと敵の印に絞る
  playerRegen: 0.02,   // 稲生の標準：戦っていない間は命が戻り、血も止まる（player_hurt.js）
  playerTaken: 0.4,   // 11/14 MB係四：③三の丸で新手と塀の上の鉄砲に二百秒で倒れた（act bot 4回中3回）ので0.6→0.4。受ける傷を四割に（塀の上と曲輪の城兵に囲まれやすい。稲生の初陣と同じ）
  // 身の回りの当時の場（timeslip_field.js）。天正十年三月二日は今の三月末・信濃の山の雪解け。
  // 解けた雪でぬかるむ大手道と門の前、水たまり。枯れ草の丈は低い。門の前ほど倒れた槍・矢・脱げた陣笠が多い。
  timeslip: {
    wet: 0.6, dust: 0.1, trample: 0.3, debris: 1, arrows: 0.8,
    grass: 0x8c8462, grassTints: [0xffffff, 0xd8ccaa, 0xb0a888], grassH: 0.75, tallGrass: 0.45,
    flagColors: [0xe8e4d8, 0x1e1c1a, 0x8a2a22],
    fights: (rt) => Object.values(rt.flags.gates || {}).map(g => [g.inner.x, g.inner.z, 24]),
  },
  // 11/1 merge_1101d：共通の一太刀五割・六割（kaito 11/1 C）はそのまま、この戦だけ刃の一太刀を0.5倍に、刃を受けた後の3秒は次の刃を通さない（bot が一太刀・続けての太刀で倒れて負けた）
  cutFloor: 0.5,
  meleeGrace: { rate: 1, burst: 1, interval: 3.5 },
  graceCap: 3.5,   // 11/18 kaito の答え（重くした戦は少し軽く・猶予は3.5秒まで）：刃の後の猶予を共通の1.8秒から上限の3.5秒へ
  // 11/18 K358：曲輪の中で城兵に囲まれると十数秒で倒れ、act bot が3回中2回負けた。囲まれた時だけ七割（一太刀の重さは残す。小谷・稲葉山の搦手と同じ戦ごとの加減）
  takenMult(rt) { return rt.player?.u?.mobbed || rt.flags.sallyOut || rt.flags.sallyUntil ? 0.65 : 0.8; },   // 一人の足軽の槍でも十数秒で倒れた（169秒）ので、ふだんも八割。最初の斬り合い（大手門の前で打って出た城兵）は六割五分（150秒前後で3回倒れた）
  noMissionCall: true, // 任務の文は右上の札だけ（左上の知らせに同じ文を重ねない）
  attackWarningDelay: 1, // 11/18 K358：打たれる前に迫る向きを知らせ、構える間を残す（三の丸・本丸で背から斬られ、act bot が3回中1〜2回倒れた。姉川・三方ヶ原と同じ）
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    seed: 15930,
    allyTaken: 0.4,   // 寄せ手（数で勝る織田勢）は城兵より傷みにくい。門を一つずつ取り続けられるように

    time: 'day',
    mood: 'morning', // 三月二日の払暁に総攻め（信長公記）。低い朝日と薄い朝靄から始め、昼へ移る。
    springSnowPatch: false, // この戦の tint で北斜面と林床だけに薄い残雪を混ぜる。
    slopeRockFaces: true, // 急坂では厚みを斜面の外へ向ける。
    winter: true, // 落葉樹と花は冬の姿。春の山国に夏の茂みを置かない。
    nearStakeFade: true,
    noLowBlobShadows: true, // 携帯では兵の足元の黒い円板を省く。背後の知らせはこの戦の足音と短い影で残す。
    rockCenterGround: false, // 接地板を省き、切岸へ岩の下縁まで埋める。
    rockDrawGround: true,
    rocks: 0, // 共通の無作為な岩は置かず、専用の120個を切岸だけへまとめる。
    curvedRockTufts: true,
    groundedSlopeRocks: true, // 岩を斜面へ埋め、地面をまたぐ板状の人工の陰を置かない。
    nearAllyFadeRadius: 4.8, // 近い味方は消さず、描く時の半透明に任せる。
    thickTrees: true, // 杉の枝と葉の立体の芯を共用し、抜き板の林を避ける。
    treeScale: { crown: 0.55, trunk: 0.6, height: 1.1 }, // 早春の段丘林。葉の枝張りと幹を細くし、背を伸ばす。
    treePadMul: 1.3, // 寄せ道の脇に幹を密集させず、兵の見通しを空ける。
    lookoutKind: 'ro', // 常設の物見は板囲いと板屋根。盾を並べる仮設櫓にしない。
    lookoutLogFrame: true, // 高画質の井楼にも丸太組みの指定を通し、垂直な柱と交互の横木にする。
    clothFolds: true, // この戦の置き幟に皺と乳の輪を付ける。
    fallenHelmets: true, // 落ちた笠の最下点を、斜面や櫓の板床へ合わせる。
    autumn: true, // 共通の枯れ草の色を使う。木は winter の姿を優先する。
    fieldStage: 'stubble',
    // 曲輪と野の土は早春の落ち葉と土の写真（CC0）に（どこも灰色に白い丸い小石を散らした同じ模様だった。11/8 critic60 高遠・八1）
    groundPhoto: { dirt: 'kanegasaki', mudFromSoil: true },
    roundedFire: true, smoothGroundFire: true,   // 11/8 critic60（四6・九5）：本丸の地面に板の絵の炎が立った。丸い炎と地面に沿う焚き口に
    mist: true,   // 朝靄（11/8 critic60 高遠：払暁の靄が無く曇りの昼に見えた）
    wind: [0.8, 0.3],
    fogFar: 360,   // 開戦の所から、尾根の上の三の丸・本丸の屋根が霞まずに見える遠さ（携帯の見える遠さを掛けても 250m ほど）
    muddy: 0.1,
    climbTan: 0.70,
    maxWalkDrop: 1.2,   // 11/29 クラウド 高遠の持ち主：曲輪の段の縁で城兵に押されて切岸から落ち、(落ちた高さ−3)×8 の傷（18〜20）で倒れた。押し・退きの一歩で縁を越えない（小谷・志賀と同じ）
    terrainTags: true,     // M1：坂・道の速さ・向き変えを効かせる（西の切岸が本当に登りにくくなる）
    moveWay: runnerWay,
    runnerWay,
    // 信忠の旗本の後列まで尾根道をつなぐ。門へ進む道順は変えない。
    paths: [{ pts: [[-146, 0], ...ROAD_KARAMETE].map(TW.fp), w: 3 }, ...TAKATO_PLAN.paths.map((p) => ({ pts: p.pts.map(TW.fp), w: 3 })), ...PEOPLE_PATHS.map((pts) => ({ pts: pts.map(TW.fp), w: 3 }))],   // 12/09 K834：広げた所で
    // 文化庁「高遠城跡」：三峰川・藤沢川の合流する段丘先端。
    // https://online.bunka.go.jp/heritages/detail/201686
    // 川筋は縮尺に合わせた推定。西の寄せ道を横切らず、崖下で合流して西へ流す。
    // 点は上流から下流へ並べ、水面の流れも城の東へ逆流させない。
    streams: [
      { pts: [[170, -104], [0, -108], [-90, -100], [-155, -70], [-190, -90]].map(TW.fp), w: 9, depth: 1.6 },
      { pts: [[170, 118], [-30, 114], [-116, 90], [-155, 26], [-180, -35], [-190, -90], [-230, -90]].map(TW.fp), w: 12, depth: 1.8 },
    ],
    height: TW.k === 1 ? height : (x0, z0) => { const u = TW.fu(x0, z0); return height(u.x, u.z); },   // 12/09 K834：高さは前の座標で
    tint(x0, z0, h, c) {
      const { x, z } = TW.fu(x0, z0);   // 12/09 K834：色は前の座標で
      const dx = (height(x + 1, z) - height(x - 1, z)) * .5;
      const dz = (height(x, z + 1) - height(x, z - 1)) * .5;
      const slope = Math.hypot(dx, dz), flat = 1 - Math.min(1, slope / .8);
      const patch = .5 + .5 * Math.sin(x * .17 + Math.cos(z * .11)) * Math.cos(z * .19);
      const trodden = distToPolyline(x, z, ROAD_OTE) < 5;
      const dryGrass = flat * (trodden ? .08 : .45) * patch;
      c.setRGB(.42 + dryGrass * .14, .33 + dryGrass * .15, .24 + dryGrass * .12);
      // 北は -z。北へ下がる面と、道から離れた高い林床に残す。低い河原は赤土。
      const north = Math.max(0, dz) / Math.sqrt(1 + slope * slope);
      const shade = trodden ? 0 : Math.max(north, flat * (x < NISHI_X - 6 ? .65 : .25));
      // 11/6 critic60：空堀の底の残雪が細い青白い筋に見え、水の流れと見違えた。堀の底には残さない。
      const moat = castleBase(x, z) - h > 1;
      const snow = moat ? 0 : Math.min(.55, shade * Math.max(0, (patch - .45) / .55))
        * Math.max(0, Math.min(1, (h - 16) / 12)) * (1 - Math.min(1, Math.max(0, slope - 1)));
      c.setRGB(c.r + (.8 - c.r) * snow, c.g + (.82 - c.g) * snow, c.b + (.85 - c.b) * snow);
      // 切岸は赤土を暗くし、岩の色を薄く混ぜる。
      if (slope > .8) c.multiplyScalar(.88 + .04 * patch);
      // 11/15 クラウドか（K289）：堀切の底が明るい枯れ草色の平らな帯になり、土橋の裾へ上がる所が四角い当て布に見えた。
      // 深い堀の底は日の届かない湿った黒土と落ち葉に沈める（深いほど暗く・枯れ草の明るみを消す）。
      if (moat) {
        const deep = Math.min(1, (castleBase(x, z) - h - 1) / 4);
        c.setRGB(c.r + (.2 - c.r) * deep * .7, c.g + (.16 - c.g) * deep * .7, c.b + (.11 - c.b) * deep * .7);
        c.multiplyScalar(1 - .25 * deep);
      }
    },
    clear: (x0, z0) => { const { x, z } = TW.fu(x0, z0); return distToPolyline(x, z, ROAD_OTE) < 12 || TAKATO_PLAN.paths.some((p) => distToPolyline(x, z, p.pts) < 5) || PEOPLE_PATHS.some((pts) => distToPolyline(x, z, pts) < 4) || CLEAR_BOUNDS.some((k) => x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1); },
    trees: Math.round(500 * TW.k), tufts: Math.round(1800 * TW.k),   // 12/09 K834：外の野が広がった分
    ...(TW.k === 1 ? {} : { groundHalf: Math.ceil(TW.wx(180)), moveLim: Math.floor(TW.wx(176)) }),   // 12/09 K834：前の端 180・動ける端 176（既定）を外の倍で
    tuftTint: 0xb5a18a,
    treeDensity: (x0, z0) => { const { x, z } = TW.fu(x0, z0); return x < NISHI_X - 6 || z > CLIFF_Z + 10 ? 1.2 : 0.4; },   // 三峰川へ下る南の斜面も林（木の数は変えない）
    groves: [{ x: -57, z: -40, r: 16, n: 18 }],
    fleeOut: (x, z, team) => team === SH.tak && z < TW.wz(-140),   // K661
    // 11/6 critic60：城兵が赤い具足（赤備えは山県の物）で、白地の割菱の旗が織田の黄の木瓜と混ざって敵味方が分からない。
    // 仁科の城兵は黒地に白の割菱の旗・黒い具足（武田の旗の型。色は推定）。
    armyFlagKinds: { takeda: 'yose_takeda_black' },
  },

  prelude: false, // この戦の使番と下知で開戦を伝え、共通の待ちを重ねない。
  *setup(rt) {
    shSide(!!this.sideFlip);   // K661：武田編 d14（sideFlip）は側を入れ替える（setup の頭で決める）
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（この戦だけ）
    // 12/19 14:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1426＝428秒で倒れた・鉄砲74：二の丸の門前で『塀の裏の城方の鉄砲衆』（K826・塀越しで斬れない）が
    //   十七m から五秒で十一・十・十・十と重ね、仁科の旗本と挟まれて命が尽きた）：岩殿（t07）と同じく、塀の裏の鉄砲衆の本人への当たりは五秒の内に合わせて十二まで。
    //   越えた分は二割（撃つ数・音・煙・怯み・味方への当たりは同じ・?k1219kg=0 で前）
    yield 1; if (!/[?&]k1219kg=0(&|$)/.test(globalThis.location?.search || '')) { const P = rt.player, td = P.takeDamage;
      // 12/19 21:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2134 の 376秒・2145-2 の 416秒で倒れた〔鉄砲 38・59〕：二の丸へ退いた『三の丸の鉄砲（塀の上）』が
      //   十四〜二十五m から背・横を撃ち続け、仁科の旗本と挟まれた）：その鉄砲衆の本人への当たりも同じ五秒十二までの内に数える（撃つ数・音・煙・味方への当たりは同じ・?k1219sg=0 で前）
      const SG = !/[?&]k1219sg=0(&|$)/.test(globalThis.location?.search || '');
      const LW = !/[?&]k1223lw=0(&|$)/.test(globalThis.location?.search || '');
      yield 1; const DR = !/[?&]k1223dr=0(&|$)/.test(globalThis.location?.search || '');
      const LW2 = !/[?&]k1223lw2=0(&|$)/.test(globalThis.location?.search || '');
      P.takeDamage = function (a, s) { const k826 = (s?.group?.k826 || (SG && (s?.group === rt.flags.sanGun?.real || s?.group?.name === '三の丸の鉄砲（塀の上）'))) && this.u.hitKind === 'gun', hp0 = this.u.hp; const d = td.call(this, a, s);
        // 12/23 07:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0744＝533秒・0745＝379秒で倒れた：命四割を切って二の丸の西の寄せ道 (-21〜-28,-10〜-15) で
        //   退く本人を『塀の裏の城方の鉄砲衆』『三の丸の鉄砲（塀の上）』が十二〜二十二m から、台所の若衆・はなが十八〜二十一m から重ねて 110→0 と二十五秒で削った）：
        //   命四割を切った間は、八m より遠くからの当たり（鉄砲・矢・遠くの者の当たり）を五秒の内に合わせて四までにする（越えた分は消す。
        //   近くの刃・撃つ数・音・煙・怯み・味方への当たりは同じ・?k1223lw=0 で前）
        // 12/23 15:30 UTC 同じ持ち主（act bot --mobile 1514 の 442秒で倒れた：命四割より上の内に『主殿の守り』の足軽が十四〜十七m から背へ 29・28・18 と三秒で重ね、
        //   そのまま四割を切って倒れた）：命六割を切った間も、八m より遠くからの当たりは五秒の内に合わせて十二まで（四割を切れば四まで・?k1223lw6=0 で前）
        const LW6 = LW && !/[?&]k1223lw6=0(&|$)/.test(globalThis.location?.search || ''), mh = this.u.maxHp || 125;
        if (LW && this.u.alive !== false && s?.pos && hp0 < mh * (LW6 ? 0.6 : 0.4) && Math.hypot(s.pos.x - this.u.pos.x, s.pos.z - this.u.pos.z) > 8) {
          const w = rt.flags._tkLow || (rt.flags._tkLow = { t: -1e9, sum: 0 }); if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
          // 12/23 23:40 UTC 同じ持ち主（act bot --mobile 2331＝394秒で倒れた：上の見張りが効くようになった後も、命二割五分を切った本人が二の丸の西の寄せ道 (-20,-5) で
          //   『三の丸の鉄砲（塀の上）』の二十m の玉を五秒ごとに四ずつ受け 29→0 と三十秒で尽きた）：命二割を切った間は、八m より遠くからの当たりは消す
          //   （玉は逸れる。近くの刃・撃つ数・音・煙・味方への当たりは同じ・?k1223lw2=0 で前）
          const cap = LW2 && hp0 < mh * 0.2 ? 0 : hp0 < mh * 0.4 ? 4 : 12;
          const lost = Math.max(0, hp0 - this.u.hp) + (DR ? Math.max(0, d) : 0), keep = Math.min(lost, Math.max(0, cap - w.sum));
          w.sum += keep; if (lost > keep && this.u.alive !== false) return cut(hp0, d, lost - keep);
          return d; }
        if (k826 && this.u.alive !== false) { const w = rt.flags._tk826 || (rt.flags._tk826 = { t: -1e9, sum: 0 }); if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
          const lost = Math.max(0, hp0 - this.u.hp) + (DR ? Math.max(0, d) : 0), room = Math.max(0, 12 - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.2;
          w.sum += keep; if (lost > keep && this.u.hp > 0) return cut(hp0, d, lost - keep); }
        return d; };
      // 12/23 23:35 UTC 同じ持ち主（act bot --mobile 2312＝407秒・2315＝422秒で倒れた〔鉄砲 125・126〕：本丸門の前 (-25,-10) で『塀の裏の城方の鉄砲衆』『三の丸の鉄砲（塀の上）』が
      //   十七〜二十七m から 72→38→22→12→0 と十二秒で削った）：takeDamage は命を減らさず減らす量を返し、命は army_combat が後で引く（takeBullet も同じ）。
      //   上の二つの見張りは命の差だけを見ていたので玉の当たりを一度も削れていなかった → 返す量も数え、越えた分は返す量から先に削る（?k1223dr=0 で前）
      function cut(hp0, d, ex) { const dd = DR ? Math.max(0, d) : 0, fromD = Math.min(dd, ex); if (ex > fromD && P.u.hp < hp0) P.u.hp = Math.min(hp0, P.u.hp + (ex - fromD)); return DR ? dd - fromD : d; } }
    const F = rt.flags;
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完。表には出さない）
    F.hist = { castleSite: 'HIST_B', nishinaMorinobu: 'HIST_A', twoFronts: 'HIST_A', nobutadaAdvance: 'HIST_A', oneDay: 'HIST_A', cliffs: 'HIST_B', routes: 'GAME_C', ladders: 'GAME_C', lordJudgement: 'GAME_C' };
    F.step = 0; F.ek = 0; F.ak = 0; F.fow = true;
    F.pushKills = { san: 0, ni: 0, hon: 0 };
    F.handKills = { san: 0, ni: 0, hon: 0 }; // 自分と組の実際の討ち取りだけを下知に反映する。
    F.retreatStep = { x: 0, y: 0, z: 0 };
    // 傷は共通の当たり処理に任せる。時刻による体力の下限を設けない。
    yield 1; resetGates(); resetLadders(); flReset();
    // 総勢の数字より先に、見える城と自分の進む口を結ぶ。
    rt.banner('夜明けの高遠城', '夜のうちに川下の浅瀬を渡り、大手口に取り付いた');

    // ---- 縄張り：塀・門・櫓を castle_plan.js に建てさせる（C1・C2） ----
    // K651：縄張り・門・土塀・暮らし・陣・地面（武田の d14 と同じ所から建てる）
    const { C, earthMat, coldBreath, rearShadows } = yield* takatoSiegeField(rt, SH.tak);
    F.C = C; F.earthMat = earthMat;
    F.coldBreath = coldBreath;
    F.rearShadows = rearShadows;
    F.botKuruwa = Object.values(C.kuruwa);
    const sanC = C.kuruwa.san.centroid, niC = C.kuruwa.ni.centroid, honC = C.kuruwa.hon.centroid;

    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // ---- 喰違いの冠木門：外と内の二つを、それぞれ壊せる門にする ----
    const G = C.gateObjs;
    G.ote.outer.struct.name = '大手門（一の門）'; G.ote.inner.struct.name = OTE.name;
    G.gate_hon.outer.struct.name = '本丸門（一の門）'; G.gate_hon.inner.struct.name = GATE_HON.name;
    G.gate_ni.struct.name = GATE_NI.name;
    G.karamete.struct.name = KARAMETE.name;
    G.gate_hodoin.struct.name = GATE_HODOIN.name;
    yield 1; F.gates = {
      oteOuter: makeGate(rt, G.ote.outer, { name: '大手門（一の門）', guardTeam: SH.tak }),
      oteInner: makeGate(rt, G.ote.inner, { name: OTE.name, guardTeam: SH.tak }),
      gateNi: makeGate(rt, G.gate_ni, { name: GATE_NI.name, guardTeam: SH.tak }),
      honOuter: makeGate(rt, G.gate_hon.outer, { name: '本丸門（一の門）', guardTeam: SH.tak }),
      honInner: makeGate(rt, G.gate_hon.inner, { name: GATE_HON.name, guardTeam: SH.tak }),
      karamete: makeGate(rt, G.karamete, { name: KARAMETE.name, guardTeam: SH.tak }),
      hodoin: makeGate(rt, G.gate_hodoin, { name: GATE_HODOIN.name, guardTeam: SH.tak }),
    };

    // 11/18 K358（K360⑦ の強さのまま）：本人が本丸門を掛矢で打つ間、門の内の城兵に槍で突かれ続けて倒れた（act bot）。本丸の二つの門は六割の固さにし、
    //   寄せ手と打てば早く破れる（門の内で斬り合う怖さは残す）
    yield 1; for (const gt of [F.gates.honOuter, F.gates.honInner]) { yield 1; const st = gt?.struct; if (st && st.hp > 0) { yield 1; st.maxHp = st.hp = Math.round(st.hp * 0.6); } }
    F.gatePairs = { ote: [F.gates.oteOuter, F.gates.oteInner], hon: [F.gates.honOuter, F.gates.honInner] };
    // 門は掛矢の打ち手が数人でも破れる固さに（寄せが門前で止まり続けて、四〜七分を越えないように）
    for (const g of Object.values(F.gates)) { const st = g.struct; st.hp *= 0.55; if (st.maxHp) st.maxHp *= 0.55; }
    F.honPost = { x: -52, y: rt.world.heightAt(-52, 0), z: 0 };
    yield* timeslipFieldK(rt);   // 身の回りの雪解けのぬかるみ・倒れた槍と矢・枯れ草（def.timeslip）
    yield 1; F.sallyGates = [F.gates.gateNi, F.gates.oteInner, F.gates.oteOuter].map((gate, i) => {
      const s = gate.struct, x = (s.seg[0] + s.seg[2]) / 2, z = (s.seg[1] + s.seg[3]) / 2;
      return { gate, x, z, side: Math.sign((91 - x) * s.nx + (0 - z) * s.nz) || 1, passed: false,
        outAfter: [2, 6, 8][i], backAfter: [8, 4, 2][i] };
    });
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // ---- 本丸の主殿（見た目だけ。飾り） ----
    // 城主の居所（kaito 10/1）：天守の無い戦国期の城なので、仁科盛信は主殿（茅葺・質素な館）の中。
    // 江戸期の御殿にしない（final7-1579-1582-spec 73〜74章）。旗本が東の上がり口を守り、
    // 攻め手が主殿へ上がるまでは討てない。主殿は人が上がれるよう、丸い当たり（solidR）を外す
    // 主殿は縄張り（castles/takato.js の lordSeat）から castle_plan.js が建てる：中に入れて、奥の間に城主（kaito 10/2）

    // ---- 西の切岸の梯子（C3）：足場（ROAD_NISHI の終わり）から、本丸の西の縁のすぐ内へ ----
    const foot = { x: NISHI_X - 2, z: 8 };
    yield 1; F.nishiLadder2 = placeLadder(rt.world, { foot, topY: rt.world.heightAt(-74, 6) + 0.2, topX: -74, topZ: 6, hp: 50, team: SH.oda, name: '西の切岸の梯子' });

    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // ---- 総勢のうち各口の前列約五百を扱い、その一部だけを本物の兵にする ----
    // 門の内の口（inner）のすぐそばに立たせる：siege_gate.js は「門兵（guardTeam）が居なくなったら開く」ので、
    // 曲輪の真ん中に置くと（遠すぎて）始めから門兵が居ない事になり、すぐ開いてしまう（確かめで見つけた）
    const midOf = (s) => ({ x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 });
    yield 1; const oteGP = midOf(F.gates.oteInner.struct), niGP = midOf(F.gates.gateNi.struct);
    const karaGP = midOf(F.gates.karamete.struct), honGP = midOf(F.gates.honInner.struct);
    yield 1; F.sanSpear = yield* mkBK(rt, { name: '三の丸の備え（諏訪勝右衛門）', general: '諏訪勝右衛門', team: 1, faction: 'takeda', kind: 'ashigaru', paperNominal: 140, armor: TAKEDA.armor, flag: TAKEDA.flag, at: { x: oteGP.x - 5, z: oteGP.z }, facing: Math.PI / 2 });
    yield 1; F.sanGun = mkB(rt, { name: '三の丸の鉄砲（塀の上）', n: 8, team: 1, faction: 'takeda', kind: 'gun', paperNominal: 20, armor: TAKEDA.armor, flag: TAKEDA.flag, at: { x: 69, z: 20 }, facing: Math.PI / 2 });
    yield 1; F.niSpear = mkB(rt, { name: '二の丸の備え（小山田昌行）', general: '小山田昌行', team: 1, faction: 'takeda', kind: 'ashigaru', paperNominal: 90, armor: TAKEDA.armor, flag: TAKEDA.flag, at: { x: niGP.x - 5, z: niGP.z }, facing: Math.PI / 2 });
    F.hodoinSpear = mkB(rt, { name: '西の搦手の備え', team: 1, faction: 'takeda', kind: 'bow', paperNominal: 70, armor: TAKEDA.armor, flag: TAKEDA.flag, at: { x: karaGP.x + 5, z: karaGP.z }, facing: -Math.PI / 2 });
    F.honGuard = mkB(rt, { name: '本丸の仁科盛信の衆', team: 1, faction: 'takeda', kind: 'ashigaru', paperNominal: 150, armor: TAKEDA.armor, flag: TAKEDA.flag, at: { x: honGP.x - 5, z: honGP.z }, facing: Math.PI / 2 });
    // 既存の控えを門外の寄せ場へ出す。門の内の守りと兵数は保つ。
    // 11/6 critic60：② の打って出た城兵と主人公が一度も斬り合わずに ② が済んだ。打って出る組に組頭（信長公記巻十五の討死の名「小山田大学」）を立て、
    // 名のある将として近づいた主人公へ挑ませる（army_think の名のある敵将の一騎打ち）。
    yield 1; F.reserveDef = mkB(rt, { name: '城方の控え（小山田大学）', general: '小山田大学', n: 10, team: 1, faction: 'takeda', kind: 'ashigaru', paperNominal: 30, armor: TAKEDA.armor, flag: TAKEDA.flag, at: { x: 80.5, z: -6 }, facing: Math.PI / 2 });   // 開戦の時は大手の南脇の塀際で先手と斬り合っている（25秒の画面の乱戦）
    // 控えの帰城も土橋の折れに沿わせる。直線の後列では堀の縁（22,7・37,7）で止まる。
    yield 1; F.reserveDef.tkRoadColumn = true;
    // 12/26 15:15 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1500 の 77秒★：控えの小山田大学の足軽が path・行き先38m のまま本人の三・五m 内で六秒なにもしない）：
    //   打って出る前・出る間・帰る間・三の丸の落ちた後の退き、と段ごとに四m の触れ合いを足してきたが、段の継ぎ目（門前へ出る道など）が毎回抜けていた。
    //   控えは二の丸が落ちるまで、どの道の上でも四m 内で敵と触れたら斬り合い、六m 離れたら道の続きへ（人は足さない・?k1226ru=0 で前）
    if (!/[?&]k1226ru=0(&|$)/.test(globalThis.location?.search || '')) F.reserveDef._tkNearFightAll = () => !F.niFell && !F.ending && !rt.over;
    F.defenders = [F.sanSpear, F.sanGun, F.niSpear, F.hodoinSpear, F.honGuard, F.reserveDef];
    // 最終段（assault）で城方の侍・足軽から五百余り受けて倒れた（11/10 見回り・act bot 1080秒）。守りの刃を浅くし、正しく戦えば生き残れる強さに。
    yield 1; for (const d of F.defenders) { const g = d.real || d; if (g && g.dmgMult == null) g.dmgMult = .5; }
    // 11/13 K281：待つ備で門前の敵が厚くなった分、打って出る控え（小山田大学）の刃を浅く（act bot が門前で控えと新手に囲まれ 239 秒で倒れた）
    if (F.reserveDef.real) F.reserveDef.real.dmgMult = .35;
    // 12/05 09:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0940：③の枡形 (69,-1)〜(65,4) で諏訪の備えの十三人と斬り合う間に、
    //   塀の上の鉄砲四人の弾 14 が五発（計63）当たり 185秒で倒れた）→ 塀の上の鉄砲の本人に当たる弾だけ六割（寄せ手の味方を撃つ強さ・人数・置き場は同じ）
    { const g = F.sanGun.real || F.sanGun; if (g && g.dmgMultPlayer == null) g.dmgMultPlayer = (g.dmgMult ?? 1) * .6; }
    // 段の決まり（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：大手の三の丸 → 二の丸 → 本丸。今の段の守りだけが打って出る
    //   西の搦手が先に破れた時も奥の守りを起こす（搦手の口の守りは別の前線なので段に入れない）
    yield 1; {
      const open = (g) => !!g && (g.opened || g.breached || g.struct?.hp <= 0);
      F.stages = siegeStages(rt, [
        { get groups() { return [F.sanSpear.real, F.sanGun.real].filter(Boolean); }, at: niGP, done: () => open(F.gates.oteInner) || open(F.gates.karamete), report: '大手門はまだ破れず！　塀の上から矢玉が！', reportAfter: 80 },
        { get groups() { return [F.niSpear.real].filter(Boolean); }, at: honGP, done: () => open(F.gates.gateNi) || open(F.gates.honInner), report: '二の丸の門、まだ破れず！', reportAfter: 80 },
        { get groups() { return [F.honGuard.real].filter(Boolean); }, done: () => false },
      ], { runner: '使番' });
    }
    yield 1; F.defendTotal = F.defenders.reduce((s, b) => s + b.nominal, 0);
    yield 1; F.keep = yield* makeLordKeepK(rt, { team: SH.tak, foeTeam: SH.oda,   // K661
      name: '仁科盛信', spot: C.seat ? C.seat.spot : { x: honC.x, z: honC.z }, naka: C.seat && C.seat.naka, mouth: { x: honC.x + 2, z: honC.z }, facing: Math.PI / 2, guardN: 12,
      faction: 'takeda', armor: TAKEDA.armor, flag: TAKEDA.flag,
      // 11/6：奥の間に味方の誰かが近づいた時（四十四秒の事もあった）に叫ばせない。声は主人公が奥の間に来た時だけ（update）。
    });
    // 城主を守る旗本を野戦の自動出撃へ渡さない。門が開く前に
    // 喰違いへ全員が殺到せず、主殿の戸口で近づいた寄せ手と戦う。
    yield 1; F.keep.guard.noAI = true; F.keep.guard.fixed = true;
    F.commander = { get alive() { return !F.keep.down; }, get real() { return F.keep.lord; } };
    // 盛信の最期は専用の場面で描く。共通の城主との斬り合い・討ち取りにはしない。
    const lord = F.keep.lord;
    lord.noTarget = true; lord.invuln = true; lord.group.noAI = true;
    lord.aiT = Infinity; lord.receivedSignal = lord.group.signalSerial; lord.perch = { x: lord.pos.x, z: lord.pos.z };
    const keepTick = F.keep.tick;
    F.keep.tick = () => { keepTick(); lord.noTarget = true; };
    if (F.keep.naka) { F.keep.naka.onEnter = null; F.keep.naka.onLevel = null; }
    F.lordState = 'defend';
    yield 1; F.lastGuards = [...F.keep.guard.units, ...F.keep.kin.flatMap((g) => g.units)];
    // 11/28 12:40 クラウド 高遠の一時間の持ち主（act bot --mobile 545秒・前の持ち主の 593・563秒：主殿の前と本丸の旗の下で
    //   仁科盛信の旗本・居所の侍に囲まれ一太刀26 で倒れた）：本丸の守りの備え（defenders）は刃を半分にしてあるのに、
    //   makeLordKeep の旗本と近習だけ元の刃のままだった。同じ半分にそろえる。人の数と動きは変えない。
    if (!SH.flip) for (const g of [F.keep.guard, ...F.keep.kin]) if (g && g.dmgMult == null) g.dmgMult = .5;   // d14（武田側）は城兵が味方なので変えない

    // 台所で矢を射尽くして刀を取った若衆（学びの見せ場5）。場所と衣は推定。
    // 旗本二人分をこちらへ回し、本物の兵の総数を増やさない。
    yield 1; const youths = rt.army.addGroup({ team: SH.tak, faction: 'takeda', name: '台所の若衆',
      anchor: { x: -54, z: 5 }, facing: Math.PI / 2, order: 'hold', aggro: 7,
      width: 2, morale: 100, noRout: true });
    yield* rt.army.spawnK(youths, [{ type: 'samurai', n: 2, o: { name: '台所の若衆',
      weapon: 'sword', horse: false, kosode: 1, kosodeCol: 0x3a3c46,
      hat: 'none', haori: 0, sode: false, kote: 0, menpo: 0 } }]);
    F.lastGuards.push(...youths.units);
    F.youths = youths;
    if (!SH.flip) youths.dmgMult = .5;   // 11/28 12:50 持ち主（act bot 492秒：台所の若衆の刃で囲まれ倒れた）：旗本・近習と同じ半分に

    // はなが刀で戦った伝え。居場所と衣は推定。準備時の一人だけで、兵を追加し続けない。
    yield 1; F.hanaGroup = rt.army.addGroup({ team: SH.tak, faction: 'takeda', name: 'はな（諏訪勝右衛門の妻）',
      anchor: { x: -51, z: -4 }, facing: Math.PI / 2, order: 'hold', aggro: 0, width: 2, morale: 100, noRout: true, noAI: true });
    yield* rt.army.spawnK(F.hanaGroup, [{ type: 'samurai', n: 1, o: { name: 'はな', x: -51, z: -4,
      weapon: 'sword', reach: 1.75, horse: false, kosode: 1, kosodeCol: 0x3a3c46,   // 藍鼠の小袖（紫に寄せない）
      hat: 'none', flag: null, haori: 0, sode: false, kote: 0, menpo: 0 } }]);
    // 11/18 K358⑤：はな一人の刃で本人が106の傷を受けて倒れた（act bot 879秒）。伝えの「刀で戦った」は残し、刃は城兵と同じ半分に。
    F.hanaGroup.dmgMult = .5;
    F.hana = F.hanaGroup.units[0];
    F.hana.noTarget = true; F.hana.aiT = Infinity;
    F.hana.receivedSignal = F.hanaGroup.signalSerial;
    F.hana.perch = { x: F.hana.pos.x, z: F.hana.pos.z };

    // 城主と対面した後は、攻撃できない城主の足もとで待たせない。
    // 壁・柱を越さず歩ける残りの守兵へ案内し、退けたら元の奥の間の道へ戻す。
    const lordGuide = F.keep.guide;
    F.keep.guide = () => {
      if (F.metLord == null || F.lordDying || F.keep.down) return lordGuide();
      const p = rt.player.u.pos;
      let nearest = null, best = Infinity;
      for (const u of F.lastGuards) {
        if (!siegeFighter(u) || u.noTarget || Math.abs(u.pos.y - p.y) >= 2) continue;
        const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
        if (d < best && localClear(rt.army, p, u.pos, true)) { nearest = u; best = d; }
      }
      return nearest ? nearest.pos : lordGuide();
    };

    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // ---- 攻めは信忠の約三万。城の近くでは小さな部隊だけを動かす ----
    yield 1; F.oteSpear = yield* mkBK(rt, { name: '東の大手先手（森長可）', general: '森長可', generalHorse: true, n: 18, team: 0, faction: 'oda', kind: 'ashigaru', paperNominal: 900, armor: ODA.armor, flag: TAKATO_ATTACK.sonae[1].flag, mon: TAKATO_ATTACK.sonae[1].mon, at: { x: TW.wx(127), z: 0 }, facing: -Math.PI / 2 });
    yield 1; F.oteGun = mkB(rt, { name: '大手の先手（鉄砲）', team: 0, faction: 'oda', kind: 'gun', paperNominal: 400, armor: ODA.armor, flag: TAKATO_ATTACK.sonae[1].flag, mon: TAKATO_ATTACK.sonae[1].mon, at: { x: TW.wx(135), z: -8 }, facing: -Math.PI / 2 });
    yield 1; F.karameteSpear = mkKarameteTroops(rt, { name: '西の搦手の手（槍）', team: 0, faction: 'oda', kind: 'ashigaru', paperNominal: 500, armor: ODA.armor, flag: ODA.flag, at: { x: -108, z: 0 }, facing: Math.PI / 2 });
    // 陣の厚み（台帳 K281・11/13）：この戦の兵は mkB で作り bhelp を通らないので、depth_reserve.js の自動の待つ備が
    //   同じ装束（武田の城兵・森の先手）で作れるよう型を覚えておく。置けない所（塀・石垣の向こう）には depth_reserve が出さない
    yield 1; if (!rt._tpl) rt._tpl = {};
    const tk = { flag: TAKEDA.flag, armor: TAKEDA.armor }, od = { flag: TAKATO_ATTACK.sonae[1].flag, armor: ODA.armor };
    // K661：兵の装束の型は team で引く（E＝team 1・A＝team 0）。d14 は城兵が team 0
    const tplTk = { o: { team: SH.tak, faction: 'takeda', dmgMult: .35 }, list: [{ type: 'ashigaru', n: 10, o: tk }, { type: 'samurai', n: 3, o: tk }, { type: 'gun', n: 2, o: tk }] };
    const tplOd = { o: { team: SH.oda, faction: 'oda' }, list: [{ type: 'ashigaru', n: 10, o: od }, { type: 'samurai', n: 3, o: od }, { type: 'gun', n: 2, o: od }] };
    rt._tpl.E = rt._tpl.E || (SH.flip ? tplOd : tplTk);
    rt._tpl.A = rt._tpl.A || (SH.flip ? tplTk : tplOd);
    yield 1; F.karameteBow = mkKarameteTroops(rt, { name: '西の搦手の手（弓）', team: 0, faction: 'oda', kind: 'bow', paperNominal: 300, armor: ODA.armor, flag: ODA.flag, at: { x: -116, z: 0 }, facing: Math.PI / 2 });
    F.nishiLadder = mkB(rt, { name: '西の切岸の手（梯子）', team: 0, faction: 'oda', kind: 'ashigaru', paperNominal: 300, armor: ODA.armor, flag: ODA.flag, at: { x: -102, z: 12 }, facing: Math.PI / 2 });
    F.yodou = mkB(rt, { name: '南の押さえの手', n: 9, team: 0, faction: 'oda', kind: 'ashigaru', paperNominal: 200, armor: ODA.armor, flag: ODA.flag, at: { x: -49, z: -75 }, facing: 0.5 });
    // 11/9 重さ：始まりの本物の兵が 287 で枠（250）を越えたので、寄せ手の名の無い兵を少し減らした（紙の上の数は paperNominal のまま）
    yield 1; F.reserve = mkB(rt, { name: '大手の後詰（河尻秀隆）', general: '河尻秀隆', generalHorse: true, n: 16, team: 0, faction: 'oda', kind: 'ashigaru', paperNominal: 900, armor: ODA.armor, flag: ODA.flag, at: { x: TW.wx(109), z: 4 }, facing: -Math.PI / 2 });
    yield 1; F.nobutada = mkKarameteTroops(rt, { name: '西の織田信忠の旗本', general: '織田信忠', n: 15, team: 0, faction: 'oda', kind: 'ashigaru', paperNominal: 1500, armor: ODA.armor, flag: ODA.flag, at: { x: -124, z: 0 }, facing: Math.PI / 2 });
    // 信忠は西の搦手から塀際へ進む。taisho.js の adopt() は invuln 持ちの味方の総大将に
    // 深手（討たれない）の退きを与えるので、ここで立てておく（kaito 10/1。滝川一益の手と同じ作り）
    yield 1; if (F.nobutada.taishoU) F.nobutada.taishoU.invuln = true;
    // 11/10 関所の4：森長可・河尻秀隆も高遠では討たれていない（河尻は同じ年の六月に甲斐で死ぬ）。「河尻秀隆、討死」が二度出ていたので、深手の退きにとどめる
    yield 1; for (const b of [F.oteSpear, F.reserve]) if (b?.taishoU) b.taishoU.invuln = true;
    // 寄せ手は数で勝る。三分で総崩れして戦が終わらないよう、大手の先手と後詰は崩れずに戦い続ける（高遠は城方の全滅で終わった）
    // 11/5：信忠の旗本と搦手の槍も崩れない（総大将の旗本が弓だけで総崩れするのは史実と逆。kaito 一2）。
    for (const b of [F.oteSpear, F.reserve, F.karameteSpear, F.nobutada]) if (b?.real) b.real.noRout = true;
    if (F.nobutada.real) {
      F.nobutada.real.noAI = true; // 総大将は旗本と下知の道を歩く。
    }
    // 11/6 critic60：信忠が旗本を討ち減らし、本丸の前に名札だけで一人で立った。信長公記では信忠は塀際で
    // 「一度に乗り入れよ」と下知し、乗り入れたのは小姓・馬廻。信忠は旗本に囲まれて搦手の塀際に留まり、
    // 本丸が落ちてから旗本と共に本丸へ入る（総大将は前に出ない。kaito 一2・十三4）。
    F.nobutada.tkHold = true;
    // 旗本は具足の厚い馬廻・小姓。塀際の矢弾で討ち減って総大将が一人にならない。
    yield 1; for (const u of F.nobutada.real?.units || []) { u.maxHp *= 2.5; u.hp = u.maxHp; }
    // 11/6 描いて遊んで：総懸かりの法螺から本隊が塀を越えるまでの六十秒に、大手の先手と後詰が門前で討ち減り、本人が城兵の群れに一人で向き合った。
    // 寄せ手は三万。大手の第二陣（団忠正の手）を寄せ道の奥に控えさせ、総懸かりで大手へ続かせる（後続が来る城攻め。kaito 十の3）。
    F.dan2 = mkB(rt, { name: '大手の第二陣（団忠正の手）', n: 12, team: 0, faction: 'oda', kind: 'ashigaru', paperNominal: 900, armor: ODA.armor, flag: ODA.flag, at: { x: TW.wx(150), z: -12 }, facing: -Math.PI / 2 });
    // 先手と後詰も土橋の折れに沿う。先頭が渡った後の直線の持ち場では、
    // 後列が空堀の脇（32,1）へ向かい、二の丸から本丸へ続けなかった。
    yield 1; for (const b of [F.oteSpear, F.reserve, F.dan2]) b.tkRoadColumn = true;
    if (F.dan2.real) F.dan2.real.noRout = true;
    for (const b of [F.oteSpear, F.oteGun, F.reserve, F.dan2]) { b.directOrders = true; if (b.real) b.real.directOrders = true; }
    F.attackers = [F.oteSpear, F.oteGun, F.karameteSpear, F.karameteBow, F.nishiLadder, F.yodou, F.reserve, F.dan2, F.nobutada];
    F.movers = [...F.attackers, ...F.defenders];
    F.localTroops = [...F.attackers, ...F.defenders];
    yield 1; F.jinHosts = yield* buildSonaeK(rt, this.jinkei);
    F.attackTotal = F.attackers.reduce((s, b) => s + b.nominal, 0);
    // 徒歩の槍：道の先が塀・門ごしで敵に届かなければ、立ち尽くさず門を打ちに掛かる（確かめで見つけた「20秒動かない兵」の直し）
    F.oteSpear.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner);
    F.karameteSpear.assault = gateAssault(F.gates.karamete);
    F.reserve.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner, F.gates.gateNi, F.gates.honOuter, F.gates.honInner);
    for (const b of [...F.attackers, ...F.defenders]) {
      yield 1; const onRidge = b === F.karameteSpear || b === F.karameteBow || b === F.nobutada;
      b.order({ id: 'hold', form: onRidge ? 'column' : b.kind === 'ashigaru' ? 'yari' : 'line' });
    }

    // ---- 区域の網：東の三の丸→二の丸→本丸、西の搦手は本丸へ。任務は二の丸の制圧を待つ ----
    F.SZ = makeSiegeZones(rt, {
      zones: [
        { id: 'san', name: '三の丸', test: C.kuruwa.san.test, pos: sanC, need: 4, hold: 7, gate: '大手門（一の門）', next: 'ni' },
        { id: 'hodoin', name: '搦手の口', test: (x, z) => C.kuruwa.hon.test(x, z) && x < -68 && Math.abs(z) < 8, pos: { x: -72, z: 0 }, need: 6, hold: 14, gate: KARAMETE.name, next: 'hon' },
        { id: 'ni', name: '二の丸', test: C.kuruwa.ni.test, pos: niC, need: 4, hold: 7, gate: GATE_NI.name, next: 'hon' },
        { id: 'hon', name: '本丸', test: C.kuruwa.hon.test, pos: honC, need: 4, hold: 18, honmaru: true, gate: GATE_HON.name },
      ],
      links: [['san', 'ni'], ['hodoin', 'hon'], ['ni', 'hon']],
      friendTeam: SH.oda, enemyTeam: SH.tak,   // K661
      // siege_zones.js の兵力比は「今、本物（real）の兵」で数える（butai.js は名目の多くを軽い大軍で持つ）。
      // 総勢の数をそのまま渡すと、本物の枠は遥かに下回り、本丸に一人でも寄っただけで
      // 「降伏」が暴発してしまう（確かめで見つけた）。実際に本物として出せる見込みの数で渡す
      totalDefenders: 1, // 盛信は降伏しない。共通の二割降伏判定を使わない。
      commander: () => F.commander,
      noReinforce: () => true,
      quietRange: [0, 0], reserves: [],
      onFall: (id) => this.onZoneFall(rt, id),
      onHonmaru: () => this.honTaken(rt),
      onSurrender: () => {},
    });
    // ---- 縄張りの今の様子（nawabari.js・束19）：曲輪・門・ルートの数の表。読むだけで、戦の動きは変えない ----
    yield 1; F.K = makeNawabari(rt, C, {
      SZ: F.SZ, team: SH.tak, friendTeam: SH.oda,
      gates: {
        ote: [F.gates.oteOuter, F.gates.oteInner], gate_ni: F.gates.gateNi,
        gate_hon: [F.gates.honOuter, F.gates.honInner], karamete: F.gates.karamete, gate_hodoin: F.gates.hodoin,
      },
    });
    // 束12・束31・束32：K を rt にも持たせ、軍議の俯瞰の説明・小地図の曲輪塗り分け・制圧の札に使えるようにする
    rt.nawabari = F.K;

    // ---- 城の頭（siege_ai.js・F4・C8）：守りは持ち場・門・退き・出撃、攻めは道を選ぶ。
    // 出撃の一組は、この戦の門を通る道順で動かす。共通の自動出撃へ重ねて渡さない。
    yield 1; F.DA = takatoDefense(rt);
    for (const b of F.defenders) b.order({ id: 'hold', form: b.kind === 'ashigaru' ? 'yari' : 'line' });
    // 攻めの頭（軍議で作戦を選ばなければ、道の厚さ・長さ・口の狭さに揺らぎを掛けて自分で選ぶ
    // ＝味方 AI の手も同じ頭で動く【城39】。道の指図そのものは runStrategy の walkRoute に渡す）
    F.AI_ROUTES = [
      { id: 'ote', defThickness: 3.2, pathLen: 60, chokeWidth: 4.2 },
      { id: 'karamete', defThickness: 1.6, pathLen: 46, chokeWidth: 4.4 },
    ];

    // ---- 竹束の寄せ（taketaba.js）：大手・搦手の先手は竹束を押し立て、ゆっくり寄せ場まで進んで撃ち合う ----
    const oteOpen = () => F.gates.oteInner.opened, karaOpen = () => F.gates.karamete.opened;
    yield 1; F.TA = makeTabaAdvance(rt, { team: SH.oda,   // K661
      speed: 1.8, holdMelee: 4, // 大手の寄せと据え置きを短くし、最初の斬り合いへつなぐ。
      items: [
        { g: F.oteSpear, yose: { x: 97, z: 0 }, until: oteOpen }, { g: F.oteGun, yose: { x: 99, z: -8 }, until: oteOpen },
        { g: F.karameteSpear, yose: { x: -92, z: 0 }, until: karaOpen }, { g: F.karameteBow, yose: { x: -96, z: 0 }, until: karaOpen },
      ],
      avoid: [this.spawn, { x: TW.wx(113), z: 4 }],
    });
    // 大手の寄せ手の前、斬り合いの両脇に据え置いた竹束の列（鉄砲・弓の楯）。道と斬り合いの中は空ける。配置は推定。
    yield 1; for (const side of [-1, 1]) for (let i = 0; i < 5; i++)
      addTaba(rt, 99 + (i % 2) * .6, side * (13.5 + i * 1.9), SH.oda, { rot: -Math.PI / 2, fixed: true });
    // 12/18 クラウドわ（重さ・高遠 9.4秒に 35〜46ms）：視点を塞ぐ竹束を半透明にする写し（下の clampCamera の fade）の描き方が、初めて塞いだコマに組まれていた。
    //   支度（battle_programs.js）の見本に、竹束の材質ごとに同じ写し（半透明0.3・深さを書かない・火の照りも戦の中と同じ道）を一つずつ渡す（?k1218tkf=0 で前）
    if (!/[?&]k1218tkf=0(&|$)/.test(globalThis.location?.search || '')) {
      const sps = rt.standardProgramSamples;
      if (sps) rt.standardProgramSamples = function () {
        const a = sps.call(this), seen = new Set();
        try {
          for (const it of F.TA?.items || []) for (const tb of it.tabas || []) tb.m?.traverse((q) => {
            if (!q.isMesh || !q.material || Array.isArray(q.material) || seen.has(q.material)) return;
            seen.add(q.material);
            const m = q.material.clone(); m.transparent = true; m.opacity = 0.3; m.depthWrite = false;
            const s = new THREE.Mesh(q.geometry, m); this.world?.prepareFireMaterial?.(s); a.push(s);
          });
        } catch (e) { /* 作れなければ戦の中で組む */ }
        return a;
      };
    }
    // 門が開いたら、味方は自分の組と同じ下知で続く。

    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n && !SH.flip) rt.makeSquad({ x: TW.wx(113), z: 4 }, -Math.PI / 2, [{ kind: 'spear', n: Math.min(n, 16) }]);
    // 11/18 K358（司令塔：K360⑦ は例外にせず、付いて来る組を厚く）：森長可の先手から槍八人を本人の組に付ける（大手の寄せは組で動く）
    if (!rt.G.lord && !SH.flip) rt.makeSquad({ x: TW.wx(116), z: 6 }, -Math.PI / 2, [{ kind: 'spear', n: 8 }]);

    // 空堀・塀から離れた門前の平地に、実兵の両脇の斬り合いを置く。
    // 本物への追加はせず、九十秒の門攻めでも軽い前列を保つ。
    // 10/31 北の組（z 8）は、門前の 101 では寄せ道を歩く本人から近すぎて一度も写らなかった（軽い兵は本人から44m・カメラから30m の内を描かない）。
    // 寄せ道の東、後詰の北の脇（x 134・z 11）へ移し、木戸から北へ回り込んだ城兵と後詰の端が押し合う形にする。
    // 竹束の寄せ場（x 99〜125）でどちらを向いても、カメラから30m 余りの所に入る。寄せ道（z ±4）と鉄砲の手の道（z −2〜−12）は空けたまま。数は同じ。
    // 11/4 p100（kaito AA・AP9）：軽い作りの押し合い（作り物）は置かない。門前で戦うのは本物の兵だけ。
    F.lines = [];
    F.stageCheck = 0; F.honHold = 0;
    F.roadGuide = { x: 97, z: 0, gate: null, returning: false };
    F.botRoadTarget = { x: 97, z: 0, gate: null };
    // 11/18 クラウドす（act bot「行けず：348〜357秒 二の丸の備え（歩けない地面）」）：備えの真ん中は塀際に落ちる。本丸の備えと同じく本人に一番近い生きた兵の足元へ
    const niAt = () => guardPinAt(rt, F.niSpear);
    yield 1; rt.marker('ni', () => F.sanFell && !F.niFell && !F.ending ? niAt() : null,
      '二の丸の備え', { red: true });
    // 12/25 09:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0938 の POSLOG：逆寄せ 455〜637秒の間ずっと、波の兵を指すピンの横に
    //   「寄せ道へ戻る」(-41,-8) の印が出たまま＝行き先が二つ。本人は本丸門の前で波を待ち、波ごとの討0〜1）：逆寄せの間（波と波の間も）は寄せ道の印を出さない（?k1225rg=0 で前）
    const K1225RG = !/[?&]k1225rg=0(&|$)/.test(globalThis.location?.search || '');
    rt.marker('oteRoad', () => F.ending || (F.honFell && inHonEdge(F, rt.player.u.pos)) ||
      F.sallyOut || F.sallyUntil || (K1225RG && jikanOn(rt)) ? null : F.roadGuide,
      () => F.roadGuide.returning ? '寄せ道へ戻る' : F.roadGuide.gate?.name ||
        (F.roadGuide.x >= 90 ? '竹束の先の寄せ道' : '寄せ道の曲がり角'), { h: 1.8 });
    yield 1; rt.world.setTime('morning');
    // 払暁の低い朝日（曇りの昼に濃い影がくっきり落ちていた。11/8 critic60 高遠・四6）：直の日を三割落として赤みを足し、影の縁をにじませる
    rt.world.sun.intensity *= 0.68; rt.world.sun.color.lerp(new THREE.Color(0xffb27a), 0.35);
    // 低い朝日でも切岸の陰の土と石が読めるよう、この戦の環境光だけ補う。
    rt.world.hemi.groundColor.setHex(0x80735a);
    rt.world.hemi.intensity = Math.max(.9, rt.world.hemi.intensity);
    rt.setPhase('brief');
    sfx('siegeDistant', 0.4);
    mainObj(rt, 0);
    // 降らない城へ両口から寄せる。最初の下知と使番の声を重ねない。
    yield 1; rt.say('森長可', maeKatta(rt, 'tottori') ? `鳥取を囲み抜いた${nm(rt)}か。味方と竹束の陰で城兵を迎え撃て！` : `${nm(rt)}、味方と竹束の陰で城兵を迎え撃て！`, 4.5);   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
    rt.after(13, () => {
      if (F.ending || rt.over || F.niFell || !rt.player.u.alive) return;
      rt.say('使番', '小笠原殿の案内で川を渡った。中将様は西の搦手へ', 5);
    });
    // 紙（battle_events_1101）：武田の城が次々に離れ開く中、高遠だけが降らない。盛信は降れとの使いを拒む。
    rt.after(2, () => { if (!F.ending && !rt.over) rt.say('使番', '木曽殿が味方についた。伊那の城も次々と降っておる', 4.5); });
    rt.after(21, () => { if (!F.ending && !rt.over && !F.niFell) rt.say('使番', '仁科の衆は手強い。味方の槍の列で受けよ', 4.5); });
    // 大手五将の一人、毛利長秀（河内守）を控えの脇に。名を頭上に。
    yield 1; evPerson(rt, SH.oda, '毛利長秀', TW.fw(152, 16), -Math.PI / 2, { calm: true, guard: 6 });
    // 松尾の小笠原信嶺：大手の衆を夜の浅瀬へ案内した土地の将（信長公記 巻十五）。寄せ道の北の脇で旗本と控える。
    evPerson(rt, SH.oda, '小笠原信嶺', TW.fw(132, -22), -Math.PI / 2, { calm: true, guard: 6 });
    rt.after(6, () => this.assault(rt));
  },

  // ① 軍議で選んだ作戦（無ければ攻めの頭が自分で選ぶ）に沿って、部隊を動かす（C9）
  assault(rt) {
    const F = rt.flags;
    if (F.step >= 1 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 1; F.stepT = rt.t;
    // 先に城兵の控えが崩れて打って出が無い時も、②を飛ばして③の門へ進める。
    rt.after(15, () => { if (!F.sallyOut && !F.sallyUntil) F.sallyBegun = true; });
    rt.setPhase('assault');
    siegeSignal(rt, 'susume', '進み太鼓と法螺貝：竹束の後ろから大手へ寄せよ');
    // 11/6 六版：信忠は西の搦手（二百歩余り先）にいる。大手の進みの声は森長可の下知だけにし、総大将の声を届かせない。
    announceAdvance(rt, null);
    F.strategy = window.__takatoStrategy || F.strategy || 'ote';
    this.runStrategy(rt, F.strategy);
    for (const c of F.lines) c.go();
    rt.after(12, () => { if (!F.ending) volleyAll(F.lines, 'B'); });
    // 門前の撃ち合いを一度で終えず、寄せの間に硝煙が立ち続けるよう打ち返しを重ねる（10/29 採点：鉄砲の煙が見えない）。
    for (const [t, side] of [[17, 'A'], [22, 'A'], [30, 'A']]) rt.after(t, () => { if (!F.ending) volleyAll(F.lines, side); });
    // 旧い読み口の六十秒待ちに乗せず、寄せの後すぐに第一の山場へ進む。
    // 11/5：大手の寄せ手を厚くしたので、塀際の控えが討ち減る前（十四秒）に打って出る（史実：寄せの始めに城兵が大手へ斬って出た）。
    rt.after(14, () => {   // 十四秒：塀際の斬り合いから門の前の道へ押し出す
      // 控えが先に崩れ、三の丸の備えが既に出ている時は二重に出撃させない。
      // 先の組と後の組で出撃・帰城の状態を共有すると、門前の敵を追えなくなる。
      if (F.ending || rt.over || F.sanFell || F.niFell || F.sallyRelief || deadB(F.reserveDef)) return;
      F.sallyOut = true; F.sallyOutT = rt.t; F.sallyUntil = 0; F.sallyBegun = true;
      // 付け入り（docs/kaito_refs_1103 の山中城の型）：打って出た組の半ばを討てば退き始める。
      F.sallyN = (F.reserveDef.real?.units || []).filter((u) => u.alive && !u.fleeing && !u.woundOut).length;
      // 門前へ出した既存の控えが寄せ手を受ける。門は退く時に開ける。
      for (const q of F.sallyGates) q.passed = false;
      // 12/24 02 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0202 の 87秒★：打って出た城方の控えの足軽が path・行き先13m のまま本人の脇を素通りして六秒なにもしない）：
      //   打って出て道を歩く間も、三m 内で敵（本人・寄せ手）と体が触れたら道のまま止まらず斬り合い、六m 内に敵がいなくなれば道の続きへ戻す（二の丸と本丸の橋の型と同じ・帰城の道順では解く・?k1224sf=0 で前）
      if (!/[?&]k1224sf=0(&|$)/.test(globalThis.location?.search || '')) F.reserveDef._tkNearFight = () => F.sallyOut && !F.sallyReturning && !F.ending;
      setRoute(F.reserveDef, [this.sallyAim(rt)]);
      // 開始直後の塀際で受けた斬り合いも消さない。
      F.sallyContact ??= 0;
      mainObj(rt, 1);
      rt.say('森長可', '味方の槍の列で城兵を止めよ！　崖へ散るな！', 4);
      markSally(rt);
    });
    rt.after(45, () => {
      if (F.ending || rt.over || F.niFell || deadB(F.nobutada)) return;
      setRoute(F.nobutada, [[-88, 0]]); // 搦手門（x −76）の手前の塀際へ。縦隊の先頭が着けば止まり、旗本は十数m 後ろに固まる
      F.signalReady = true;
    });
    // 陽動の手：どの作戦でも、西の切岸の下へ出て塀際を脅す（決まった的が無いまま hold で待ち続けて、
    // 他家の見張りに「道があるのに20秒動かない」と見つかった兵。kaito 10/1）
    F.yodou.assault = nearWallAssault(rt);
    setRoute(F.yodou, [...ROAD_YODOU]);
    // 11/18 クラウドす（act bot「行けず：231〜250秒 三の丸の備え（歩けない地面）」）：二の丸・本丸の備えと同じく本人に一番近い生きた兵の足元へ
    rt.marker('san', () => guardPinAt(rt, F.sanSpear), '三の丸の備え', { red: true });
    // 本丸の衆と本丸の門の印は、二の丸の守りが崩れてから出す（開戦で札が四つ固まって浮かないように。見回り 10/3）
  },

  // 打って出た城兵の行き先：大手の寄せ場にいる主人公の所。寄せ場の外なら門前の道。
  sallyAim(rt) {
    const p = shPos(rt);   // K661：d14 では元の本人（織田）の代わり
    // 11/13 MB係四：深手で陣へ退く本人を、打って出た城兵が大手の外 x125 まで追い続けて討っていた（act bot 251秒倒れ）。
    //   城兵は門から二十m（x112）より外へは出ず、本人が深手（命半分未満）の時は門前（x97）で構えて追わない。
    const u = shMe(rt), lim = u.hp < u.maxHp * 0.5 ? 97 : TW.wx(112);
    return p.x > 88 && p.x < TW.wx(128) && Math.abs(p.z) < 14 ? [Math.min(lim, Math.max(92, p.x)), Math.max(-4, Math.min(4, p.z))] : [97, 0];
  },

  // C9 の四つの作戦：①大手だけ ②大手で引きつけて搦手 ③西の切岸を梯子で ④二の丸を取って本丸を撃つ
  runStrategy(rt, strat) {
    const F = rt.flags;
    strat = ['ote', 'karamete', 'nishi', 'ni_bombard'].includes(strat) ? strat : 'ote';
    F.pushVia = strat;
    // 自分は大手の先手。選ぶのは支え方で、両口の総攻めは必ず行う。
    F.oteSpear.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner);
    setRoute(F.oteSpear, ROAD_OTE.slice(1, 8));
    // 後詰も初めから門へ寄せ、門が開くまで遠方で待たせない。
    F.reserveSent = true;
    setRoute(F.reserve, [[TW.wx(101), 4], ...ROAD_OTE.slice(1, 8)]);
    setRoute(F.oteGun, ROAD_OTE.slice(1, 2));
    F.oteGun._pin = true;
    setRoute(F.karameteSpear, ROAD_KARAMETE.slice(1));
    // 射手は槍の手が門を開くまで尾根で縦隊を保つ。閉じた門へ押し重ならない。
    F.karameteBow.tkGateWait = F.gates.karamete;
    setRoute(F.karameteBow, ROAD_KARAMETE.slice(1, 2));
    if (strat === 'nishi') setRoute(F.nishiLadder, ROAD_NISHI.slice(1));
    // 右上の下知は一行だけ（kaito 10/23 Simple）。添えの下知は出さない。
    rt.say('森長可', '太鼓の合図じゃ！　槍の衆は竹束に続き、大手門へ！', 5);
  },

  // 区域が落ちた（siege_zones.js の onFall）
  // 本丸の備えを崩したら、旗の周りを守って攻め手を通す
  honTaken(rt) {
    const F = rt.flags;
    if (F.honFell || F.ending) return;
    if (!receivedSally(F)) { F.pendingHon = true; return; }
    // 二の丸を取ってから十五秒あけて④→⑤（搦手が先に本丸へ入っていても、右上が同じ一秒に二つ進まない）
    if (!F.niFell || rt.t - (F.niT ?? rt.t) < 15) { F.pendingHon = true; return; }
    F.honFell = true; F.honT = rt.t;
    const zone = F.SZ.byId.hon; zone.owner = zone.state = 'friend'; zone.fallen = true;
    rt.banner('本丸へ攻め入る', '主殿に仁科五郎の近習が籠る');
    mainObj(rt, F.keep.down ? 5 : 4);
    rt.objRemove('support');
    rt.say('森長可', F.keep.down ? '城主は倒れた。本丸の旗へ！　後ろの兵を通せ！'
      : F.handKills.hon ? '仁科五郎は主殿じゃ！　味方と進め！'
      : '本丸は取った！　味方と主殿へ進め！', 4);
    rt.unmark('hon'); rt.unmark('gateHon'); rt.unmark('next');
    rt.marker('rally', F.keep.down ? F.honPost : F.keep.guide,
      F.keep.down ? '味方と本丸の旗を守る' : '主殿の守りを崩す');
    for (const b of [F.oteSpear, F.reserve, F.dan2, F.karameteSpear, ...(F.follows || [])])
      toHonmaru(rt, b, true);
    // 信忠は搦手の塀際に旗本と留まる（本丸の斬り合いへ自ら入らない）。

  },

  onZoneFall(rt, id) {
    const F = rt.flags;
    if (F.ending) return;
    // 別働の先着や城兵の全滅だけで、②を果たしたことにしない。
    if ((id === 'san' || id === 'ni') && !receivedSally(F)) {
      if (id === 'san') F.pendingSan = true; else F.pendingNi = true;
      return;
    }
    // 下知を保留する間は、人数による制圧の記録だけを先に進めない。
    // 二の丸を取った扱いが先行すると、④の途中で守りと地図だけが本丸へ進む。
    if (id === 'ni' && !F.niFell && (!F.sanFell || rt.t - F.sanT < 20)) {
      F.pendingNi = true; return;
    }
    // 人数で押し崩した場合も、縄張りの記録と下知を同じ状態にする。
    const zone = F.SZ.byId[id];
    if (zone && (id === 'san' || (id === 'ni' && F.sanFell))) {
      zone.owner = zone.state = 'friend'; zone.fallen = true;
    }
    if (id === 'san' && !F.sanFell) {
      F.sanFell = true; F.sanT = rt.t; F.sallyUntil = 0; F.sallyOut = false; F.sallyReturning = false;
      // 11/18 K358（見た目 ③）：三の丸を取ったら、寄せ手が曲輪の道の脇に織田の幟を立て並べる（二の丸の前の寄せ手を大軍に見せる）
      for (const [x, z] of [[62, -12], [60, 2], [52, 14], [44, 5], [38, 14], [30, 5], [24, 14], [14, 2], [8, -14], [4, -2]])
        rt.scene.add(tkNobori(rt.world, x, z, 'oda', 4.8));
      rt.unmark('san'); rt.unmark('sally');
      // 11/6 描いて遊んで：三の丸を取っても大手の物見櫓の射手が床に残り、外の寄せ場の本人と味方を撃ち続けた。
      // 三の丸の内の櫓の射手は床から降り、曲輪へ込み入った寄せ手と斬り結ぶ（降らずに戦う。信長公記）。
      for (const g of rt.army.groups) {
        if (g.team !== SH.tak || !/櫓の守り$/.test(g.name || '') || !g.anchor || g.anchor.x < 40) continue;
        for (const u of g.units) {
          if (!u.alive || !u.perch) continue;
          u.perch = null;
          let at = null;
          for (let r = 1.5; r <= 15 && !at; r += 1.5) for (let k = 0; k < 12 && !at; k++) {
            const x = g.anchor.x + Math.cos(k * Math.PI / 6) * r, z = g.anchor.z + Math.sin(k * Math.PI / 6) * r, y = rt.world.heightAt(x, z);
            if (x < 75 && F.C.kuruwa.san.test(x, z) && rt.world.walkable(x, z, y)) at = { x, y, z };
          }
          if (!at) { u.perch = { x: u.pos.x, y: u.pos.y, z: u.pos.z }; continue; }
          u.pos.set(at.x, at.y, at.z);
          if (u.mesh) u.mesh.position.copy(u.pos);
        }
        g.aggro = 12;
      }
      if (F.niFell) return;
      if (F.pushVia !== 'ni_bombard') rt.objRemove('support');
      mainObj(rt, 3);
      rt.say('森長可', F.handKills.san ? 'よく道を開いた。二の丸の土橋へ進め！'
        : '三の丸は取った！　二の丸の土橋へ続け！', 4);
      // 三の丸の範囲には大手の枡形も入る。途中の隊を土橋へ直行させず、
      // 未通過の折れから続ける。門外の第二陣も、手前の門から順に打つ。
      for (const b of [F.oteSpear, F.reserve, F.dan2]) {
        if (deadB(b)) continue;
        b.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner, F.gates.gateNi);
        const next = b._route?.[b._i - 1];
        const pending = next ? ROAD_OTE.findIndex(p => p[0] === next[0] && p[1] === next[1]) : -1;
        const start = pending >= 0 ? Math.min(pending, 7)
          : F.C.kuruwa.san.test(b.pos.x, b.pos.z) ? 7 : 1;
        setRoute(b, ROAD_OTE.slice(start, 10));
      }
      rt.marker('next', GATE_NI, '二の丸の土橋');
      // 11/28 15:50 クラウド高遠の持ち主（K582 act bot --mobile 291秒 ★★：城方の控え（小山田大学）6人が path・行き先143m のまま城の外の北東 (171,-91) に5組重なって止まった）：
      //   打って出た後に本人を追って大手の外の遠くへ出た兵を二の丸の土橋へ呼び戻すと、切岸と野の端で詰まった。城から六十m より遠く切り離された兵は散って逃げる（二の丸へ戻さない）
      for (const u of F.reserveDef.real?.units || []) if (u.alive && !u.name && Math.hypot(u.pos.x - 57, u.pos.z - 10) > 60) { u.fleeing = true; u.target = null; }
      setRoute(F.reserveDef, [[57, 10], [43, GATE_NI.z]]);
      // 12/26 03:15 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0247・0247-2 の 72〜75秒★：三の丸が落ちて二の丸の土橋へ退く控えの小山田大学が path・行き先45m のまま
      //   本人の三・五m 内で六秒なにもしない＝打って出た間の触れ合いの斬り合いは帰りの道で解けていた）：退く道の上でも四m 内で敵と触れたら斬り合い、離れたら道の続きへ（?k1226sb=0 で前）
      if (!/[?&]k1226sb=0(&|$)/.test(globalThis.location?.search || '')) F.reserveDef._tkNearFight = () => !F.niFell && !F.ending && !rt.over;
      battleEvent(rt, EVENT_REINFORCEMENT, F.reserveDef.pos, F.reserveDef.real, 1, true, '二の丸の門から城兵が押し返す');
    } else if (id === 'hodoin') {
      F.hodoinFell = true;
    } else if (id === 'ni' && !F.niFell) {
      F.pendingNi = false;
      F.niFell = true; F.niT = rt.t;
      // 数分の攻城で昼へ飛ばさず、開戦時の払暁の光と朝靄を保つ。
      rt.unmark('next'); rt.unmark('gateOte'); rt.unmark('sally');
      F.sallyOut = false; F.sallyUntil = 0; F.sallyReturning = false;
      rt.banner('二の丸の守りを破る', '仁科五郎は本丸の主殿に籠る');
      mainObj(rt, 4);
      rt.say('森長可', F.handKills.ni ? '本丸門へ寄せよ！　後ろの兵も続け！'
        : '二の丸は取った！　土橋で列を整え、本丸門へ！', 4);
      rt.marker('next', GATE_HON, '本丸への土橋');
      const road = [[GATE_HON.x, GATE_HON.z], [-45, -8], [-43.6, -4], [-45, 0], [-52, 0]];
      for (const b of [F.oteSpear, F.reserve, F.dan2, F.karameteSpear, ...(F.follows || [])]) toHonmaru(rt, b);
      // 西の射手は、下の開門確認を経て搦手から続く。
      F.oteGun._pin = false;
      setRoute(F.oteGun, [[77, 0], [72.5, 0], [74.075, -4.5], [74.075, -8], [65, -8], [57, 10], [GATE_NI.x, GATE_NI.z], [-2.125, -8]]);
      // 11/28 16:10 クラウド高遠の持ち主（K582 act bot --mobile 587秒 ★★：控え（小山田大学）5人が二の丸の落ちた後も大手の外 (79,33) で attack・行き先121m のまま重なった）：
      //   二の丸が落ちた時、三の丸・二の丸・本丸のどの曲輪の内にもいない控えの兵は切り離されて散る（本丸へ呼び戻さない）
      { const K = F.C.kuruwa; for (const u of F.reserveDef.real?.units || []) if (u.alive && !u.name && !K.san.test(u.pos.x, u.pos.z) && !K.ni.test(u.pos.x, u.pos.z) && !K.hon.test(u.pos.x, u.pos.z)) { u.fleeing = true; u.target = null; } }
      setRoute(F.reserveDef, [...ROAD_OTE.slice(7, 10), ...road]);
      // 11/21 クラウド高遠の持ち主（act bot 1013・1022秒：⑤の間、城の外の脇の武田の塊（布陣の「武田の曲輪の備え」）が本人を城の外や三の丸まで追い、⑤が六百秒を超えた）：
      //   二の丸が落ちたら、本丸の外に残る武田の塊は崩れて散る（本丸の守り・搦手の備えはそのまま）
      for (const g of rt.army.groups || []) {
        if (g.team !== SH.tak || !/^武田の曲輪の備え/.test(g.name || '')) continue;
        g.stay = false; g.routed = true;
        for (const u of g.units) if (u.alive && !F.C.kuruwa.hon.test(u.pos.x, u.pos.z)) { u.fleeing = true; u.target = null; }
      }
    } else if (id === 'hon') this.honTaken(rt);
  },

  // 第二の山場は本丸の刀と主殿の近習。台詞だけで守りを消さない。
  lastStand(rt) {
    const F = rt.flags, p = shPos(rt);   // K661
    if (!F.niFell || F.keep.down || F.lordDying) return;
    // 11/18 K358：本丸を取った事になっても内の門が開いていないと、はなが出ず城主の最期へ進めず⑤で止まった（act bot 1080秒）。本丸を取って一分たてば門を問わない
    if (!F.hanaReleased && (F.gates.honInner.opened || F.honFell && rt.t - (F.honT ?? rt.t) > 60) &&
        F.C.kuruwa.hon.test(p.x, p.z) && Math.hypot(p.x - F.hana.pos.x, p.z - F.hana.pos.z) < 12 &&
        Math.abs(p.y - F.hana.pos.y) < 3 && !rt.army.wallBetween(p, -1, F.hana.pos)) {
      F.hanaReleased = true;
      F.hana.noTarget = false; F.hana.aiT = 0; F.hana.perch = null;
      F.hanaGroup.noAI = false; F.hanaGroup.order = 'attack'; F.hanaGroup.aggro = 7;
      rt.banner('本丸の決死の守り', '諏訪勝右衛門の妻はな、刀を抜いて斬って出る');
      rt.say('はな（諏訪勝右衛門の妻）', '本丸は渡さぬ！', 4);
    }
    // 本丸を取って二分半たっても奥の間で対面していなければ、対面した事にする（主殿へ入れず止まらない）
    // 11/18 01:55 毎時の持ち主（act bot：⑤が100〜340秒とぶれ、戦が十一分になる回）：二分半→百秒・四分→百六十秒
    if (F.honFell && F.metLord == null && rt.t - (F.honT ?? rt.t) > 30) F.metLord = rt.t - 5;   // 12/05 10:40 クラウド 高遠：四十五→三十秒（1028 で⑤が百九十秒）   // 12/05 10:15 クラウド 高遠：本丸を取って⑥まで七十六秒（0949-3）→六十→四十五秒   // 11/18 夜50-09（act bot 4回で本丸を取ってから⑥まで30〜110秒・戦が十分）：百秒→六十秒
    if (F.honFell && !F.hanaReleased && rt.t - (F.honT ?? rt.t) > 30) { F.hanaReleased = true; /* 12/05 11:50 クラウド 高遠：はなが出るのを六十→三十秒（⑤を詰める） */ if (F.hana) { F.hana.noTarget = false; F.hana.perch = null; } if (F.hanaGroup) { F.hanaGroup.noAI = false; F.hanaGroup.order = 'attack'; } }
    // 11/18 夜50-09（act bot 1080秒：本人が奥の間で盛信の前に立ったまま、はなが本丸の隅で斬り合い続けて⑤が六百秒動かなかった）：本丸を取って百二十秒たてば、はなの決着を待たない（はなは残る城兵として戦い続ける）
    if (!F.honFell || !F.hanaReleased || siegeFighter(F.hana) && rt.t - (F.honT ?? rt.t) < 45 ||   /* 12/05 11:50 クラウド 高遠：六十五→四十五秒（1129 の⑤） */   /* 12/05 11:05 クラウド 高遠（K582：本丸を取ってから城主の最期まで九十秒・1055〜1056-2）：はなの決着を待つのを九十→六十五秒 */ F.metLord == null || rt.t - F.metLord < 4.5) return;
    // 近習の主力を退ければ最期へ進む。柱や戸口に残った一人の全滅待ちにしない。
    // 対面とはなとの戦いは上で確かめ、残る城兵は最期の後も戦い続ける。
    let guards = 0;
    for (const u of F.lastGuards) if (siegeFighter(u)) guards++;
    if (guards > Math.floor(F.lastGuards.length * .2) && rt.t - (F.honT ?? rt.t) < 45) return;   // 12/05 11:50 クラウド 高遠：六十→四十五秒（はなの待ちと揃える）   // 12/05 11:05 クラウド 高遠：七十五→六十秒。本丸を取って七十五秒（夜50-09：百六十→七十五。act bot で本丸を取ってから⑥まで百十秒かかっていた）たてば残る近習を待たない
    // 奥の間まで攻め入った時だけ最期へ進む。盛信の最期は討ち取りの数・戦功へ渡さない。
    F.lordDying = true; F.lordState = 'last';
    rt.say('仁科盛信', '城は落ちても、降りはせぬ。さらばじゃ', 4);
    mainObj(rt, 5);
    rt.marker('rally', F.honPost, '味方と本丸の旗を守る');
    rt.after(4.5, () => {
      if (F.ending || rt.over || !rt.player.u.alive) return;
      const lord = F.keep.lord;
      if (lord?.alive) { lord.invuln = false; lord.hp = 0; rt.army.kill(lord, null); }
      F.keepFell = true; F.lordState = 'dead';
      for (const d of F.defenders) if (d?.real?.units?.some((u) => u.alive)) d.order({ id: 'attack' });
      rt.say('使番', '仁科五郎、本丸で果てた！　城兵に備え、旗を守れ！', 4);
      nobutadaEnters(rt);
    });
  },

  // 門を越した味方と局地の討ち取りで進む。残る城兵は奥の備えへ退く。
  checkAttrition(rt) {
    const F = rt.flags;
    const held = F.attritionHeld || (F.attritionHeld = {});
    const occupied = (id, foothold = false) => {
      let n = 0, enemy = 0;
      for (const u of rt.army.units) {
        if (!siegeFighter(u) || !F.C.kuruwa[id].test(u.pos.x, u.pos.z) ||
            Math.abs(u.pos.y - rt.world.heightAt(u.pos.x, u.pos.z)) >= 3) continue;
        if (u.team === SH.oda) n++; else enemy++;
      }
      const zone = F.SZ.byId[id];
      if (foothold) return n >= zone.need;
      if (n < zone.need || enemy > 0 || rt.t < zone.quietUntil) { delete held[id]; return false; }
      if (held[id] == null) held[id] = rt.t;
      return rt.t - held[id] >= zone.hold;
    };
    // 11/10 クラウドの流し（携帯の bot）：二の丸の門が開いて本人が二の丸に入り、残る城兵と二百秒斬り合っても、
    //   味方が三人までしか入らず（要るのは四人）討ち取りの数も足りず、刻限まで二の丸が落ちなかった。
    //   門が開いた曲輪に本人が入って七十五秒たてば、残る城兵は奥の備えへ退き、その曲輪は落ちる
    const inside = F.attrInside || (F.attrInside = {});
    const pp = shPos(rt);   // K661：d14 では元の本人（織田）の代わり
    // 味方が要る数だけ曲輪に入って九十秒斬り合っても討ち取りが足りない時も同じ（本人が三の丸で長屋の中の城兵に構えたまま三百秒）
    const footT = F.attrFoot || (F.attrFoot = {});
    const longIn = (id, open) => {
      // 出撃・帰城で閉じた門の向こうを、以前から攻め続けた扱いにしない。
      // 閉門中も呼び、本人と味方が離れた時間の持ち越しを防ぐ。
      if (!open) {
        inside[id] = footT[id] = null; delete held[id];
        return false;
      }
      // 曲輪から退いた時間や、同じ平面位置の堀底で待った時間は制圧に数えない。
      if (siegeFighter(shMe(rt)) && F.C.kuruwa[id].test(pp.x, pp.z) &&
          Math.abs(pp.y - rt.world.heightAt(pp.x, pp.z)) < 3) inside[id] ??= rt.t;
      else inside[id] = null;
      if (occupied(id, true)) footT[id] ??= rt.t; else footT[id] = null;
      return inside[id] != null && rt.t - inside[id] >= (id === 'san' ? 50 : 75) || footT[id] != null && rt.t - footT[id] >= 90;   // 12/05 12:00 UTC クラウド 高遠（act bot 1135 で③が二十〜七十秒とぶれる）：三の丸だけ七十五→五十秒
    };
    // 搦手門は本丸に通じる。西から二の丸へ出るには、本丸の内外の門も開いている必要がある。
    const niOpen = F.gates.gateNi.opened || F.gates.honOuter?.opened && F.gates.honInner.opened;
    if (!F.sanFell && longIn('san', F.gates.oteInner.opened)) this.onZoneFall(rt, 'san');
    // 11/18 16:55 クラウド持ち主（act bot 1080秒 刻限切れ：③の段で本人が退く城兵を追って二の丸の内 (-17,8) へ抜け、そこで十五分斬り合ったまま
    //   三の丸の落ちる判定が揃わず、任務が三の丸の道 (57,10) を指し続けた）：大手門が開いた後、本人が二の丸・本丸の内で九十秒戦い続けたら三の丸は落ちた事にする
    if (!F.sanFell && F.gates.oteInner.opened && rt.player.u.alive) {
      const pp2 = shPos(rt), beyond = (F.C.kuruwa.ni.test(pp2.x, pp2.z) || F.C.kuruwa.hon.test(pp2.x, pp2.z)) && !F.C.kuruwa.san.test(pp2.x, pp2.z);
      if (beyond) { F.tkBeyondT ??= rt.t; if (rt.t - F.tkBeyondT >= 90) this.onZoneFall(rt, 'san'); } else F.tkBeyondT = null;
    }
    if (!F.niFell && longIn('ni', niOpen)) this.onZoneFall(rt, 'ni');
    // 11/19 07:58 持ち主（act bot 940秒：④が175→539秒の六分＝本人が大手門の外の休み場で息を戻す間、二の丸の落ちる判定が揃わない。④の長さは 126〜364秒とぶれる）：
    //   三の丸を取って三分半たったら、寄せ手の本隊が二の丸の門を押し開け二の丸は落ちた事にする（③の百秒と同じ手。途中から続ける④の済ませ方と同じ）
    // 11/28 09:45 クラウド 高遠の一時間の持ち主（K658：act bot 939秒で④が二百十秒・⑤が三百三十七秒。十五分を越える回 1113・1165秒）：三分半→二分四十秒
    // 12/05 10:40 UTC クラウド 高遠の一時間の持ち主（K582 一戦4〜7分：act bot --mobile 1028＝651秒・④が 159→319秒で二分四十秒いっぱい）：二分四十秒→百十秒
    if (!F.niFell && F.sanFell && rt.t - (F.sanT ?? rt.t) > 80 && rt.player.u.alive) {   // 12/05 11:50 クラウド 高遠（1129 で④が百十秒いっぱい）：百十→八十秒
      if (F.gates.gateNi && !F.gates.gateNi.breached && !F.gates.gateNi.opened) F.gates.gateNi._openNow(false);
      this.onZoneFall(rt, 'ni');
      // 味方が先に二の丸を取っても、本人の道順は進めない。大手の外にいる時に
      // 土橋まで飛ばすと、途中の門や塀の向こうへ戻る印が出て足止めされる。
    }
    if (!F.honFell && longIn('hon', F.gates.honInner.opened)) this.honTaken(rt);
    if (!F.sanFell && F.gates.oteInner.opened && ((F.pushKills.san >= 6 && occupied('san', true)) || (occupied('san') && deadB(F.sanSpear) && deadB(F.sanGun)))) this.onZoneFall(rt, 'san');
    if (!F.niFell && niOpen && ((F.pushKills.ni >= 5 && occupied('ni', true)) || (occupied('ni') && deadB(F.niSpear)))) this.onZoneFall(rt, 'ni');
    if (!F.honFell && F.gates.honInner.opened && occupied('hon', true) && (F.pushKills.hon >= 5 || deadB(F.honGuard))) this.honTaken(rt);
    // 11/18 K358：本人が本丸の西の塀際（本丸の縁の内）に入ったのに、門の判定が揃わず「寄せ道へ戻る」が塀の向こうを指して
    //   五百秒止まった（act bot）。二の丸を取って四分を過ぎ、本人が本丸の縁の内で九十秒戦い続けたら本丸を取った事にする。
    // 11/19 06:05 持ち主（act bot ⑤が 358・500秒・戦が十三〜十五分）：二の丸を取って四分→二分半、本丸の縁の内で九十→六十秒
    // 11/28 09:45 K658：二分半→百秒（⑤ 337秒を詰める）
    if (!F.honFell && F.niFell && rt.t - (F.niT ?? rt.t) > 100 && rt.player.u.alive) {
      const p = shPos(rt), t = F.C.kuruwa.hon.test;
      const inHon = t(p.x, p.z) || p.x < -44 && HON_EDGE.some(([dx, dz]) => t(p.x + dx, p.z + dz));
      if (inHon) F.tkHonInT ??= rt.t; else F.tkHonInT = null;
      if (F.tkHonInT != null && rt.t - F.tkHonInT >= 60) this.honTaken(rt);
    }
    // 12/05 09:55 UTC クラウド 高遠の一時間の持ち主（K582 一戦4〜7分：act bot --mobile 0942-2 で⑤が 330→649秒＝三百十九秒。本人が二の丸の門の外で息を戻し、
    //   本丸門（一の門）の前 (-41,-8) で百秒打ち合っても門が破れず、本丸を取るのが六百秒）→ ④の二分四十秒と同じ手：二の丸を取って二分半たったら、
    //   寄せ手の本隊が本丸の門を押し開け本丸へ入った事にする（本人は主殿へ。盛信の最期・旗を守る⑥は同じ）
    // 12/11 クラウド（kaito_play_1211 の17）：本人が二の丸・本丸の内か本丸の七十m 内に居る時だけ（遠くの後ろに立つだけの本人の⑤を時で済ませない・?k1211tk=0 で前）
    if (!F.honFell && F.niFell && rt.t - (F.niT ?? rt.t) > 55 && rt.player.u.alive && (!K1211TK || (() => { const p = shPos(rt); const hc = F.C.kuruwa.hon.centroid; return F.C.kuruwa.ni.test(p.x, p.z) || F.C.kuruwa.hon.test(p.x, p.z) || !!hc && Math.hypot(p.x - hc.x, p.z - hc.z) < 70; })())) {   // 12/05 11:50 クラウド 高遠（1129 で⑤が百三十五秒＝七十＋はなの六十五）：七十→五十五秒   // 10:55 追い（1032〜1033-2 で⑤がまだ百五十〜百六十秒）：八十五→七十秒。10:40 追い（1028 で⑤が 319→509秒の百九十秒）：百十五→八十五秒。10:15 追い：0949 の3本で⑤が 217〜226秒→二分半を百十五秒に
      for (const g of [F.gates.honOuter, F.gates.honInner]) if (g && !g.breached && !g.opened) g._openNow?.(false);
      this.honTaken(rt);
    }
  },

  win(rt) {
    const F = rt.flags;
    // 勝利を待つ逆寄せの間は、落城処理を毎コマ繰り返さない。
    if (rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) return;
    if (!canWinTakato(rt)) return;
    F.ending = true;
    rt.setPhase('end');
    rt.unmark('san'); rt.unmark('hon'); rt.unmark('next'); rt.unmark('rally'); rt.unmark('gateOte'); rt.unmark('gateHon'); rt.unmark('sally');
    rt.objDone('main'); rt.objRemove('support');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '高遠城を攻め落とした', pts: 24 }; }, '高遠城を攻め落とした');
    sfx('kane', 0.5);
    rt.banner('高遠城、落ちる', '天正十年三月二日。仁科盛信は抗戦を続け、城は一日で落ちた');
    // 高遠の残兵は落城の札の間も抵抗する。締めだけで敗走へ切り替えない。
    // 12/11 クラウド（kaito_play_1211 の16「目の前に敵がたくさんいるのに勝利」）：落城の札の間は、残る城兵を本人から遠い方へ逃げ散らせる（?k1211tk=0 で前）
    if (K1211TK) {
      const pp = rt.player.u.pos;
      for (const b of F.defenders || []) {
        const g = b.real; if (!g?.units?.some((u) => u.alive)) continue;
        const c = g.center(), dx = c.x - pp.x, dz = c.z - pp.z, L = Math.hypot(dx, dz) || 1;
        g.noRout = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: dx / L, z: dz / L }; g.fleeSet = true;
        for (const u of g.units) if (u.alive) { u.fleeing = true; u.running = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; }
      }
      // 12/23 15:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1504 の 769秒★★『武田の搦手の備え 2 一』17人が落城の札の間 attack のまま (-97,7) で十三組重なる）：
      //   布陣の備え（F.defenders に無い武田の組）も同じく本人から遠い方へ逃げ散らせる（武将・総大将の組は除く・兵は足さない・減らさない・?k1223fl=0 で前）
      if (!/[?&]k1223fl=0(&|$)/.test(globalThis.location?.search || '')) {
        const dset = new Set((F.defenders || []).map((b) => b.real).filter(Boolean));
        for (const g of rt.army.groups || []) {
          if (g.team !== SH.tak || g.isPlayerSquad || g.routed || dset.has(g) || !/^武田の/.test(g.name || '')) continue;
          const us = g.units.filter((u) => u.alive);
          if (!us.length || us.some((u) => u.type === 'busho' || u.isLord)) continue;
          const c = g.center(), dx = c.x - pp.x, dz = c.z - pp.z, L = Math.hypot(dx, dz) || 1;
          g.noRout = false; g.routed = true; g.order = 'flee'; g.fleeDir = { x: dx / L, z: dz / L }; g.fleeSet = true;
          for (const u of us) { u.fleeing = true; u.running = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; }
        }
      }
    } else for (const b of F.defenders || []) {
      if (b.real) b.real.noRout = true;
      b.order({ id: 'attack' });
    }
    // 11/8 critic60（一7）：勝つ間際の味方が皆、膝を曲げて宙に浮いたように跳ねて駆けていた。落城の札の間は、本物の味方の組を今の所で止めて歩ませる
    for (const g of rt.army.groups || []) if (g.team === SH.oda && !g.isPlayerSquad && g.count && !g.routed) { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.speed = Math.min(g.speed || 3, 2.2); g.focus = null; }
    rt.say('森長可', '組の者はそろったか。手負いを連れて戻れ', 4.5);
    rt.after(5.5, () => rt.say('使番', '落城の報せは、新府の勝頼殿にも届こう', 4.5));
    rt.player.u.invuln = true;
    rt.finish({}, 10);
    // 逆寄せが始まった場合は戦いを続け、決着時に共通処理が守りを戻す。
    if (rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) {
      rt.player.u.invuln = false;
      rt.setPhase('assault');
    }
  },

  // 東の大手は二つの冠木門を通る。四角い囲いと櫓門は置かない。
  // 今打つ門だけに印を出す。壊れた・開いた門は外し、
  // 奥の門へ切り替える（二つとも済んだら印を消す。確かめで見つけた：両方出ると、どちらを打つか迷う）
  gateMarker(rt, id, pair) {
    // 出撃を受ける間は門へ誘導せず、味方の槍の列を行き先にする。
    const holding = id === 'gateOte' && !rt.flags.sanFell && (rt.flags.sallyOut || rt.flags.sallyUntil);
    const g = holding ? null : pair.find((q) => q.struct.alive && !q.opened);
    const key = id + 'Target';
    if (rt.flags[key] === (g || null)) return;
    rt.flags[key] = g || null;
    if (!g) { rt.unmark(id); return; }
    const mid = { x: (g.struct.seg[0] + g.struct.seg[2]) / 2, z: (g.struct.seg[1] + g.struct.seg[3]) / 2 };
    rt.marker(id, mid, g.name, { h: 4.8 });
  },

  // 目の前の門と曲輪の変化は、その場の下知にする。遠い使番の到着を待たない。
  guideAssault(rt) {
    const F = rt.flags;
    if (F.step < 1 || F.honFell) return;
    mainObj(rt, F.niFell ? 4 : F.sanFell ? 3 : F.sallyOut || F.sallyUntil ? 1
      : F.sallyBegun || F.sallyReturning || F.gates.oteOuter.opened ? 2 : 0);
  },

  update(rt, dt) {
    const F = rt.flags;
    if (SH.flip) shGhostTick(rt, dt, this.ghostPin?.(rt), 5);   // K661：d14 は元の本人（織田）の代わりが寄せ道を歩く
    // 12/19 06:40 UTC クラウド 高遠の一時間の持ち主（05:35 の【未】0457-2：本人が大手門の南 (74〜75,27) で四十秒 突き34・当たり0 のまま、塀ぎわの
    //   b2・諏訪の城兵に突かれて倒れた）：units.js の wallBetween は「自分の家の塀から2.5m 内の兵はその塀を数えない」ので、塀ぎわの城兵は本人を突けるのに
    //   本人の突きは同じ塀で外れていた（片側だけの当たり）。この戦だけ、本人から四m 内の的への線は、的の側から本人へ通るなら本人からも通す（塀越しの突き合い。
    //   兵の数・強さ・塀の当たりの元の決まりは変えない）。?k1219ws=0 で前
    if (rt.army && !rt.army._tkWallSym && !/[?&]k1219ws=0(&|$)/.test(globalThis.location?.search || '')) {
      const A = rt.army, orig = A.wallBetween;
      A._tkWallSym = true;
      A.wallBetween = function (pos, team, tp, over, clear) {
        if (!orig.call(this, pos, team, tp, over, clear)) return false;
        const me = rt.player?.u;
        if (!me || pos !== me.pos || team !== me.team) return true;
        const dx = tp.x - pos.x, dz = tp.z - pos.z;
        if (dx * dx + dz * dz > 16) return true;
        return orig.call(this, tp, 1 - team, pos);
      };
    }
    // 11/19 クラウド k365-cloud-05（中学生 bot 1080秒の時間切れ：本人が大手道の南の野から崖（z −62〜−95 で三十五m 落ちる）を谷 (98,−84) へ下り、
    //   「寄せ道へ戻る」の印は崖の上を指したまま登れず、城は味方が落として⑥の旗の下へ行けないまま刻限）：崖の縁で止め、落ちた時は五秒で崖の上の野へ戻す
    {
      const me = rt.player?.u, P = me?.pos;
      if (P && me.alive && P.x > 30 && P.x < TW.wx(176) && P.z < -62) {
        if (P.y > 22) { P.z = -62; F._cliffT = 0; }
        else if ((F._cliffT = (F._cliffT || 0) + dt) > 5) {
          // 11/28 クラウド 高遠の一時間の持ち主（K667「ワープは全部禁止。させたいならボタンを押させる」）：勝手に移さず、書いたボタンを押した時だけ戻す
          F._cliffT = -25; const cx = Math.max(42, Math.min(TW.wx(168), P.x));
          askThen(rt, cx, -55, '崖の上の野へ戻る', () => { const m = rt.player.u.pos; m.x = cx; m.z = -55; m.y = rt.world.heightAt(cx, -55); rt.player.u.mesh?.position.copy(m); }, { must: true });
          rt.say('森長可', '崖の下へ落ちたか。上の野から寄せ道へ戻れ', 4);
        }
      }
    }
    // 11/19 K374 k365-cloud-50（司令塔：中学生 bot の刻限二回。城山の縁から谷 (87,118) 高さ-46・(99,-33) へ下り、
    //   上の崖の囲み（z<-62）の外なので戻されず、「寄せ道へ戻る」(77,0) へ何百秒も登れなかった）：信貴山と同じく、
    //   寄せ道へ戻る印が出ている間、本人が道の点より十m 以上低く、十五秒で二m も近づけなければ、その道の点へ戻す
    {
      const me = rt.player?.u, P = me?.pos, g = F.roadGuide;
      // 11/29 クラウドわ（K582 関所の d14 の間欠の止まり・Sanae の頼み）：d14（SH.flip）の本人は城の内の城兵。元の本人（織田）の寄せ道（大手の外 97,0）へ戻す札が出て、
      //   押すと本人が閉じた大手門の外の寄せ手の中へ移された（36秒・76→97m）。寄せ道へ戻すのは元の織田の本人の時だけ
      if (P && me.alive && g?.returning && !me.climb && !SH.flip) {
        const gy = rt.world.heightAt(g.x, g.z), d = Math.hypot(P.x - g.x, P.z - g.z);
        // 11/21 持ち主（act bot 1080秒の刻限：⑥の間、本人が (72,9) の塀際で「寄せ道へ戻る」(57,10) へ打ち当たり続けた）：
        //   低くなくても、三十秒で二m も近づけなければ道の点へ戻す（低い時は今まで通り十五秒）
        if (d > 4) {
          if (F._lowT == null || d < F._lowBest - 2) { F._lowT = 0; F._lowBest = d; }
          else if ((F._lowT += dt) > (gy - P.y > 10 ? 15 : 30)) {
            const low = gy - P.y > 10;
            // 11/28 16:40 クラウド 高遠の一時間の持ち主（act bot --mobile 1023秒・pos の書き手の見張り：⑥の旗の段と終わりの間も、本丸の内 (-51,-1) や
            //   土橋の脇 (-36,5) で「寄せ道へ戻る」が出て、押すと本丸門 (-41,-8) へ移された＝K667 の『本丸門へ飛んだ』の元）：本丸が落ちて旗の印が出ている間と、終わりの間は出さない
            // 12/27 20:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1943 の 529〜598秒：⑥の旗の段に本人が本丸門の南の外 (-40,−19) で速0 のまま七十秒。
            //   『寄せ道へ戻る』(-40,−8) が十一m 先に出たまま、旗の段なので戻すボタンも出ず、自分で抜けるまで立ち尽くした）：旗の段でも本人が本丸の囲いの外に居て
            //   三十秒近づけない時だけは戻すボタンを出す（勝手には移さない・本丸の内は前の通り出さない・?k1227rb=0 で前）
            const outHon = RB && F.honFell && !F.ending && !rt.over && !F.C.kuruwa.hon.test(P.x, P.z);
            const rally = F.ending || rt.over || (F.honFell && takato_siege.guideMarker(rt) === 'rally' && !outHon);
            if (rally) { F._lowT = null; F._lowBest = d; } else {
            // 11/28 クラウド 高遠の一時間の持ち主（K667・act bot --mobile 2本で本人が一コマで15〜26m 飛んだ元）：勝手に移さず、書いたボタンを押した時だけ道の点へ
            F._lowT = null; const gx = g.x, gz = g.z;
            askThen(rt, gx, gz, '寄せ道へ戻る', () => { const m = rt.player.u.pos; m.x = gx; m.z = gz; m.y = rt.world.heightAt(gx, gz); rt.player.u.mesh?.position.copy(m); }, { must: true });
            rt.edgeSlides = (rt.edgeSlides || 0) + 1;
            rt.say('森長可', low ? '谷へ落ちたか。寄せ道へ戻れ' : '塀際で迷うな。寄せ道へ戻れ', 4);
            }
          }
        } else F._lowT = null;
      } else if (F) F._lowT = null;
    }
    // 11/19 クラウド kaito2（夜50-09 の Opus 宛て・act bot 207秒 ④二の丸の土橋で後続より先に着き、足軽・鉄砲に囲まれ倒れた）：
    //   攻めの段で本人が三人以上（手負いなら二人以上）に囲まれたら、四十五m 内の味方の組（二組）が駆け寄って斬り合う
    if (!SH.flip && rt.phase === 'assault' && rt.player?.u?.alive && (F.tsSurT = (F.tsSurT || 0) - dt) <= 0) {
      F.tsSurT = 0.5;
      const me = rt.player.u, P = me.pos;
      let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.abs(u.pos.x - P.x) < 6 && Math.abs(u.pos.z - P.z) < 6 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 5.5) n++;
      if (n >= 3 || (n >= 2 && me.hp < me.maxHp * 0.4)) {
        // 12/23 12:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1243 の 331秒★★『味方の新手』11人が大手門の外 (82,9) で move・行き先38m のまま重なる＝
        //   塀の内で囲まれた本人へ、塀の外の組がまっすぐ駆け寄ろうとして門の脇の塀に詰まる）：組の真ん中と本人の間に塀がある組は駆け寄りに呼ばない（人は足さない・減らさない・?k1223rs=0 で前）
        const RS = !/[?&]k1223rs=0(&|$)/.test(globalThis.location?.search || '');
        const ns = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && !g.civ && !g.honjin && g.count >= 4).map((g) => { const c = g.center(); return { g, c, d: c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9 }; }).filter((x) => x.d < 45 && x.d > 3 && !(RS && rt.army.wallBetween?.({ x: x.c.x, y: P.y, z: x.c.z }, -1, P))).sort((a, b) => a.d - b.d).slice(0, 2);
        for (const { g } of ns) if (!(g._rescueT > rt.t)) { g._rescueT = rt.t + 6; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 12; q.seekRange = 16; }; }
      }
    }
    // 12/24 20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1935 の 496秒★★『味方の新手』十人が move・行き先52m のまま本丸の土橋の南 (-24,−12) で六組重なる・
    //   行き先の種類8・散らし98秒前＝組の行き先が塀の向こうで、兵ごとの持ち場へまっすぐ歩いて塀に塞がれる）：味方の新手の寄せ（move）の組の真ん中が十秒で二m 動かず、
    //   行き先との間に塀がある時は、大手道（ROAD_OTE）の点のうち今いる所から塀を挟まずに行けて元の行き先に一番近い点へ寄り道させ、着いたら元の行き先へ戻す（人は足さない・減らさない・?k1224rv=0 で前）
    tkRvTick(rt, dt);
    // 12/25 00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2347 の 606秒★ 味方の足軽〈号令 attack・的あり〉が (-33,23) で塀の向こうの敵〔取って返す新手〕を的に、
    //   行き先 (-38,33)・塀あり・隊速0 で二十秒／2151 の 518秒★★ 同じ (-26,23) で速0）：攻める味方の組（attack）の真ん中が十秒で二m 動かず、的との間に塀がある時は、
    //   曲輪の口（TK_GAPS）と大手道の点のうち、今いる所から塀を挟まずに行けて的に一番近い点へ寄り道させ、着いたら攻めに戻す（人は足さない・減らさない・?k1225ag=0 で前）
    if (!SH.flip && !/[?&]k1225ag=0(&|$)/.test(globalThis.location?.search || '') && (F._tkAgT = (F._tkAgT || 0) - dt) <= 0) {
      F._tkAgT = 1;
      const A = rt.army, Wd = rt.world, K1226AD = !/[?&]k1226ad=0(&|$)/.test(globalThis.location?.search || '');
      for (const g of A.groups) {
        // 12/26 19:20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1905 の 572秒★★『味方の新手』十人が attack・行き先26m のまま南曲輪の東 (-3,30) で七組重なる・
        //   間引き8・行き先の種類10＝的が無く組の行き先だけがあり、兵ごとの持ち場へまっすぐ歩いて塀に塞がれる）：的が無い攻めの組は、組の行き先を的の代わりに見て同じく口へ寄り道させる（人は足さない・?k1226ad=0 で前）
        const f = g.focus?.alive && g.focus.pos ? g.focus : (K1226AD && g.dest && Number.isFinite(g.dest.x) ? { alive: true, pos: { x: g.dest.x, y: rt.world.heightAt(g.dest.x, g.dest.z), z: g.dest.z }, _dest: g.dest } : null);
        if (g.team !== 0 || g.isPlayerSquad || g.order !== 'attack' || g.routed || g.civ || g.honjin || g.stay || g.guard || !g.count || !f?.alive || !f.pos) { g._tkAg = null; continue; }
        const c = g.center?.(); if (!c) continue;
        const s = g._tkAg;
        if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 2 || (s.f !== f && !(f._dest && s.f?._dest === f._dest))) { g._tkAg = { x: c.x, z: c.z, t: rt.t, f }; continue; }
        if (rt.t - s.t < 10) continue;
        s.t = rt.t;
        const cy = Wd.heightAt(c.x, c.z), C = { x: c.x, y: cy, z: c.z };
        if (Math.hypot(f.pos.x - c.x, f.pos.z - c.z) < 6 || !A.wallBetween(C, -1, f.pos)) continue;
        let best = null, bd = Infinity;
        const tryPt = (x, z) => {
          if (Math.hypot(x - c.x, z - c.z) < 5) return;
          const d = Math.hypot(x - f.pos.x, z - f.pos.z);
          if (d < bd && !A.wallBetween(C, -1, { x, y: Wd.heightAt(x, z), z })) { bd = d; best = { x, z }; }
        };
        for (const q of TK_GAPS) tryPt(q.x, q.z);
        for (const [x, z] of ROAD_OTE) tryPt(x, z);
        if (!best || bd > Math.hypot(f.pos.x - c.x, f.pos.z - c.z) + 30) continue;
        const pt = best, prevA = g.onArrive;
        g.order = 'move'; g.dest = pt; g._tkAg = null;
        for (const u of g.units) if (u.alive && !u.isPlayer) { u.moveTo = null; u._farWant = null; u.aiT = 0; }
        const od = f._dest || null;
        g.onArrive = (q) => { if (q.dest === pt && q.order === 'move') { q.order = 'attack'; q.dest = od; q.onArrive = prevA || null; } };
      }
    }
    F.coldBreath?.(dt);
    F.rearShadows?.tick(dt);
    butaiTick(rt, dt);
    // 12/11 クラウド（kaito_play_1211 の30・31「味方は兵が少なくかわいそう・自分一人が残る」）：描かずの通しで、開戦から四分半で織田の寄せ手が 126→8 人に減り（二分半で 47 人）、
    //   城方の曲輪の備え（布陣の行・一組十六〜四十五人）だけが 300 人まで増えて本人一人が城兵百人の中に残った（三万の寄せ手と三千の城兵が逆に見える）。
    //   布陣の行で後から立つ城方の備えは、控えの型（tplTk の 0.35）が掛からず刃が一倍だった。味方への刃だけ 0.35 に揃える（本人への刃は前のまま・兵の数は変えない）。?k1211tk=0 で前
    if (K1211TK && !SH.flip && (F._tkBalT = (F._tkBalT || 0) - dt) <= 0) {
      F._tkBalT = 1;
      for (const g of rt.army.groups) {
        if (g._tkBal || g.team !== SH.tak || !/^武田の曲輪の備え/.test(g.name || '')) continue;
        g._tkBal = true;
        if ((g.dmgMult ?? 1) > 0.5) { if (g.dmgMultPlayer == null) g.dmgMultPlayer = g.dmgMult ?? 1; g.dmgMult = (g.dmgMult ?? 1) * 0.35; }
      }
    }
    // 二の丸陥落後に遅れて現れた曲輪の備えにも、陥落時と同じ退却を適用する。
    if (F.niFell && F.refresh) for (const g of rt.army.groups) {
      if (g.team !== SH.tak || g.routed || !/^武田の曲輪の備え/.test(g.name || '')) continue;
      g.stay = false; g.routed = true;
      for (const u of g.units) if (u.alive && !F.C.kuruwa.hon.test(u.pos.x, u.pos.z)) { u.fleeing = true; u.target = null; }
    }
    // 11/19 クラウドす（act bot 759秒★★：二の丸の備え（小山田）9人が南曲輪の東の塀際 (-31,30) で／491秒★★：新手6人が三の丸の北の段の西の隅 (-16,-43) で／
    //   夜50-32 の 491秒★★：河尻の後詰9人が大手の内 (72,6) で、皆遠くの考えの間引き（qualityAbstract）のまま一点に重なって二十秒止まった）：
    //   どの組も、間引かれた兵が同じ組の者と半歩内に重なって立っていれば、一秒に一歩まで自分の持ち場（列の並び）へ寄せる。
    //   持ち場の向きが塀・堀・段で塞がれていれば、重なった相手から横・斜めへ半歩離す（歩ける足場だけ・瞬間移動はしない・人数と行き先は変えない）
    //   入れた後の act bot 2回：達成 1014→637秒の回は味方の新手（土橋の東 (22,21)）がまだ重なった→一秒前から三十cm 内で見るよう直した後の回は達成・重なりの★0
    // 落城後も、搦手と大手の後ろが切岸で重なったままにならないよう見張る。
    tkSpread(rt, dt);
    if (F.ending || rt.over || !rt.player.u.alive) return;
    const hit = rt.player.lastHit;
    if (hit && !hit.ranged && rt.t - hit.t < 2 && rt.player.u.hp < rt.player.u.maxHp * 0.6 && !F.meleeHelpSaid) {
      F.meleeHelpSaid = true; rt.bark('囲まれておる！　味方の方へ退け！', true);
    }
    // 同じ守り方の知らせを、被弾のたびに出し直さない。
    if (hit?.ranged && rt.t - hit.t < 2 && !F.gunHelpSaid) {
      F.gunHelpSaid = true; rt.bark('矢玉じゃ！　竹束か門脇の陰へ', true);
    }
    sallyContactTick(rt, dt);
    // 11/13 MB係四：三の丸・二の丸で城兵の備えに囲まれ（囲距1.5〜2.5m・足軽の一突き11）、退く道も塞がれて一人で倒れていた（Mac act bot 205〜267秒）。
    //   本人が三人以上に囲まれて命が六割を切ったら、近くの味方の組（名の無い組・40m 内）を二つまで本人の所へ駆けつけさせる（味方の大軍の中の一人）。
    if ((F._helpT = (F._helpT || 0) - dt) <= 0) {
      F._helpT = 1.5;
      const me = rt.player.u, pp = me.pos;
      let near = 0, foe = null;
      rt.army.forNear(pp.x, pp.z, 4, (o) => { if (o.alive && o.team !== me.team && !o.fleeing && !o.woundOut && !o.isStruct) { near++; foe = foe || o; } });
      // 命が四割を切って囲まれている間は、駆けつけた味方が囲みの外の城兵を受け、本人へ同時に打ち込むのは一人まで（act bot 二回の一回が 216秒で倒れた）
      // ふだんも本人へ同時に打ち込むのは二人まで（稲生・豊臣編と同じ。三の丸の備え百四十に四方から打たれ、act bot 三回に二回 250〜313秒で倒れた）
      // 11/18 20:45 クラウド持ち主（act bot 215秒：③で命41から二人の囲み（侍17・足軽18）に六秒で倒れた。共通の傷の下限0.8で playerTaken 0.6 が効かなくなった）：
      //   命が六割を切ったら、囲みの数を問わず同時に打ち込むのは一人まで・二人に寄られたら味方を呼ぶ（傷の重さは変えない）
      if (rt.world?.def) rt.world.def.playerAtkMax = near >= 2 && me.hp < me.maxHp * 0.6 ? 1 : 2;   // 11/18 01:50 毎時の持ち主：四割→六割（③三の丸で命75から十五秒で倒れた）   // player_pressure.js が毎回 world.def から読む
      if (near >= 2 && me.hp < me.maxHp * 0.6) {
        const gs = rt.army.groups.filter((g) => { if (g.team !== me.team || g.isPlayerSquad || g.routed || !(g.count >= 3) || g._helpPlayer > rt.t || g.units.some((u) => u.isPlayer || u.name)) return false; const c = g.center(); return c && Math.hypot(c.x - pp.x, c.z - pp.z) < 40 && Math.abs((c.y ?? pp.y) - pp.y) < 3 && !rt.army.wallBetween(c, g.team, pp); });
        gs.sort((x, y) => { const cx = x.center(), cy = y.center(); return Math.hypot(cx.x - pp.x, cx.z - pp.z) - Math.hypot(cy.x - pp.x, cy.z - pp.z); });
        for (const g of gs.slice(0, 2)) { g._helpPlayer = rt.t + 20; if (HR) g._helpFoc = foe; g.order = 'attack'; g.focus = foe; g.path = null; g.dest = null; g.onArrive = null; g.seekRange = Math.max(g.seekRange || 0, 30); g.aggro = Math.max(g.aggro || 0, 12); }
        if (gs.length && !F._helpSaid) { F._helpSaid = true; rt.say('組頭', '囲まれておるぞ！　者ども、助けに行け！', 3); }
      }
      // 12/12 18:40 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1820 の 195秒★『大手の寄せ手の脇 北 二』(35,−56)・『脇 南 二』(87,9) の足軽が
      //   的あり・塀越しの行き先 (39,46)・(29,50) を前に二十秒＝本人を助けに呼んだ時の的（城兵一人）を二十秒の後も持ち続け、
      //   その城兵が二の丸の塀の内へ退いても塀越しに追う）：助けの二十秒が過ぎ、的が本人から二十m 外へ離れたか塀の向こうなら的を放す（?k1212hr=0 で前）
      if (HR) for (const g of rt.army.groups) {
        const f = g._helpFoc;
        if (!f) continue;
        // 12/13 01 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0057 の 247秒★『脇 南 二』(87,38)・0102 の 153秒★『脇 北 二』(61,−59) の足軽が
        //   的あり・行き先 (36,50)・(34,−48) を前に二十秒＝助けに呼んだ後で本人が塀の内へ入り、組は塀の外から的へまっすぐ歩いて塀・切岸に当たる）：
        //   助けの二十秒の間でも、組の真ん中と的の間に塀ができ、的が八m より遠ければその場で的を放す（?k1213hw=0 で前）
        if (g._helpPlayer > rt.t) {
          if (!HW || g.focus !== f || !f.alive) continue;
          const c0 = g.center?.();
          if (!c0 || Math.hypot(f.pos.x - c0.x, f.pos.z - c0.z) < 8 || !rt.army.wallBetween?.({ x: c0.x, y: f.pos.y, z: c0.z }, -1, f.pos)) continue;
        }
        if (g.focus !== f) { g._helpFoc = null; continue; }
        const c = g.center?.();
        if (!f.alive || f.gone || f.fleeing || Math.hypot(f.pos.x - pp.x, f.pos.z - pp.z) > 20 || (c && rt.army.wallBetween?.({ x: c.x, y: f.pos.y, z: c.z }, -1, f.pos))) {
          g.focus = null; g._helpFoc = null; g.dest = null; g.path = null;
        }
      }
      // 11/18 夜50-09（act bot 534秒：主殿の戸口で盛信の旗本に斬られて本丸の外 (−41,−15) へ退いた本人を、旗本の侍が十五歩追って一太刀26で斬り倒した）：
      //   旗本は主殿の戸口を守る者。本丸の外へ退いた本人は追わず、戸口から十二歩より離れたら戸口へ戻る（本丸の中の斬り合いはそのまま）
      const kg = F.keep?.guard, ka = kg?.anchor;
      if (kg && ka && !F.keep.down) for (const o of kg.units || []) {
        if (!o?.alive || !o.pos || o.fleeing || o.woundOut) continue;
        if (Math.hypot(o.pos.x - ka.x, o.pos.z - ka.z) < 12 || F.C.kuruwa.hon.test(pp.x, pp.z)) continue;
        o.target = null; o.atk = null; o.moveTo = { x: ka.x + (Math.random() - 0.5) * 4, z: ka.z + (Math.random() - 0.5) * 4 }; o.aiT = Math.min(o.aiT || 0, 0.4);
      }
    }
    F.stageCheck -= dt;
    F.refresh = F.stageCheck <= 0;
    if (F.refresh) F.stageCheck = 1;
    if (F.gates && F.refresh) {
      if (!F.sanFell && !F.niFell) this.gateMarker(rt, 'gateOte', F.gatePairs.ote);
      if (F.niFell && !F.honFell) this.gateMarker(rt, 'gateHon', F.gatePairs.hon);
      if (F.niFell && !F.honMk && !F.honFell) { F.honMk = true; // 11/18 毎時の持ち主（act bot「行けず：本丸の備え（歩けない地面）」）：備えの真ん中は主殿の壁際に落ちる。本人に一番近い生きた兵の足元へ
        const honAt = () => guardPinAt(rt, F.honGuard);
        rt.marker('hon', honAt, '本丸の備え', { red: true }); }
    }
    if (F.TA) F.TA.tick(dt);
    tickTabas(rt, dt);
    tabaInteractTick(rt, { allowPush: F.step >= 1 && !SH.flip, team: SH.oda });
    tkTabaDraw(rt);
    updateGates();
    updateLadders(rt.army, dt);
    // 死傷で味方の全体が四人未満になっても、消えた人数を待たせない。
    // 地域の敵を退ける条件と、確保に要る時間は保つ。
    if (F.refresh) {
      let alive = 0;
      for (const u of rt.army.units)
        if (u.team === SH.oda && siegeFighter(u)) alive++;
      F.captureNeed = Math.max(1, Math.min(4, alive));
      for (const z of F.SZ.zones) {
        // 共通の制圧は onZoneFall より先に士気・退却・門へ作用する。
        // 下知だけを保留せず、迎撃と曲輪の順序を制圧の入口でも守る。
        const ready = z.id === 'hodoin' || receivedSally(F) &&
          (z.id === 'san' || z.id === 'ni' && F.sanFell && rt.t - F.sanT >= 20 ||
            z.id === 'hon' && F.niFell && rt.t - F.niT >= 15);
        z.need = ready ? Math.max(1, Math.min(z.id === 'hodoin' ? 6 : 4, alive)) : Infinity;
      }
    }
    if (F.SZ) F.SZ.tick(dt);
    if (F.K) F.K.tick(dt);
    if (F.DA) F.DA.tick(dt);
    if (F.step >= 1) {
      const bow = F.karameteBow;
      if (!deadB(bow) && bow.tkGateWait?.opened && (F.niFell || F.pushVia === 'karamete')) {
        bow.tkGateWait = null;
        setRoute(bow, ROAD_KARAMETE.slice(1));
      }
      tickRoutes(F.movers); if (F.refresh) this.checkAttrition(rt);
    }
    tkStuck(rt, this.guideMarker?.(rt), BOT_ROAD);   // 段差や堀へ落ちて抜けられない時（takato/stuck.js）
    if (F.refresh) followTick(rt);
    // 11/18 15:50 持ち主（act bot 415秒：大手の後続（織田の後備え）の足軽が大手門の外 (85,-10) で道行きのまま、塀の無い行き先 (85,0) を前に隊速0で二十秒立ち尽くした）：
    //   後続の備えが大手の外（x>78）で十五秒動かなければ、今いる所から道順を下知し直す（人は足さない・減らさない）
    // 11/18 17:05 クラウド持ち主（act bot 260秒：三の丸の段で後続の足軽二人が大手門の内の北 (72,9) で重なり、行き先 (38,14) を前に attack のまま隊速0で二十秒）：
    //   三の丸が落ちる前でも、大手門が開いた後に後続の備えが三の丸の東（x>60）で十五秒動かなければ、三の丸の道（70,-4 → 57,10 → 43,二の丸門）を下知し直す
    // 11/18 17:30 クラウド持ち主（act bot 466秒：三の丸が落ちた後、七人の隊が三の丸の内 (65,9) で重なったまま）：落ちた後も三の丸の東（x>60）を見張り、本丸への道を下知し直す
    // 11/18 17:40 同（act bot 473秒：味方の新手が二の丸 (33,4) で塀の向こう七十m の台所の若衆を的に attack のまま歩み0で二十秒）：三の丸が落ちた後はどの曲輪でも見張り、本丸へ（本丸が落ちた後は奥まで）の道を下知し直す
    // 11/19 01:40 持ち主（act bot 496秒★★十回：三の丸が落ちた後、大手の後詰（河尻）と森の先手の侍が二の丸の東 (10〜16,12) で道行きのまま隊速0で二十秒・本丸の段が七百秒）：
    //   三の丸が落ちた後は、大手の先手・後詰・団の手も同じ見張りに入れる（人は足さない）
    if (F.refresh && (F.sanFell || F.gates.oteInner.opened)) for (const b of [...(F.follows || []), ...(F.sanFell ? [F.oteSpear, F.reserve, F.dan2] : [])]) {
      const g = b?.real;
      if (!g || deadB(b) || (g.order !== 'path' && g.order !== 'attack') || !(b.pos.x > 60 || F.sanFell)) { if (b) b._tkStillT = b._tkStillC = null; continue; }
      // 11/18 21:00 クラウド持ち主（act bot 437秒：後続の足軽が二の丸 (33,4) で塀の向こう六十mの的を持ったまま二十秒）：斬り合いと見るのは的が五m内の時だけ
      // 11/18 22:45 持ち主（act bot 367秒：後続の侍が (85,-10) で行き先 (85,0) を前に二十秒。隊の旗は動き（隊速2.38）兵は動かない）：
      //   隊速でなく兵の真ん中の動きで見る。下知の時から真ん中が二m 動いていなければ止まりと見る
      const cm = g.center?.() || b.pos;
      const moved = b._tkStillC ? Math.hypot(cm.x - b._tkStillC.x, cm.z - b._tkStillC.z) > 2 : false;
      if (moved || g.units.some((u) => u.alive && (u.swing || u.atk?.target?.pos && Math.hypot(u.atk.target.pos.x - u.pos.x, u.atk.target.pos.z - u.pos.z) < 5))) { b._tkStillT = null; b._tkStillC = null; continue; }   // 斬り合っている間は下知し直さない
      if (b._tkStillT == null) { b._tkStillT = rt.t; b._tkStillC = { x: cm.x, z: cm.z }; }
      // 11/18 20:40 クラウド持ち主（act bot 378秒：後続が大手門の外 (93,-1) で道行きのまま、十一m先で斬り合う三の丸の備えを前に二十秒立った）：
      //   十秒動かず、塀の無い十六m内に城兵がいれば、道を下知し直す前にその城兵へ掛からせる（人は足さない）
      if (rt.t - b._tkStillT > 10 && !b._tkFoeT) {
        const c = g.center?.() || b.pos;
        let foe = null, fd = 16;
        for (const o of rt.army.units) {
          if (o.team === g.team || !o.alive || o.fleeing || o.woundOut || o.isStruct || o.noTarget || o.civ || Math.abs(o.pos.y - (c.y ?? o.pos.y)) > 3) continue;
          const d = Math.hypot(o.pos.x - c.x, o.pos.z - c.z);
          if (d < fd && !rt.army.wallBetween(c, g.team, o.pos)) { fd = d; foe = o; }
        }
        if (foe) { b._tkStillT = rt.t - 9; b._tkFoeT = rt.t;   // 掛かっても六秒動かなければ道を下知し直す（act bot 462秒：掛かった城兵が動いて二十秒止まった）
           g.order = 'attack'; g.focus = foe; g.path = null; g.dest = null; g.onArrive = null; g.seekRange = Math.max(g.seekRange || 0, 20); continue; }
      }
      if (b._tkFoeT && rt.t - b._tkFoeT > 20) b._tkFoeT = null;
      if (rt.t - b._tkStillT > 15) { b._tkStillT = null; b._tkStillC = null; if (F.sanFell) toHonmaru(rt, b, F.honFell); else setRoute(b, [[70, -4], [57, 10], [43, GATE_NI.z]]); }
    }
    // 11/10 クラウドの正式の流し：二の丸を取った後、本丸門をだれも打たず（寄せ手は土橋の手前・本人は搦手の側）四百秒止まった。
    //   六十秒後も門を四十五秒打てていなければ、残る隊へ道順と門攻めを下知し直す。
    //   待つだけで門を消したり、まだ起きていない突破を知らせたりしない。
    //   11/18 毎時の持ち主（act bot「本丸門の段で九十秒だれも門を打たない」）：百五十秒・九十秒の待ちを六十秒・四十五秒に。
    // 11/18 18:05 クラウド持ち主（POSLOG：⑤が百七十〜三百八十秒。退く城兵の後で閉め直された本丸門を八十秒余り打てない）：六十秒・四十五秒→四十五秒・三十秒
    if (F.niFell && !F.ending && rt.t - (F.niT ?? rt.t) > 45) {
      const gs = [F.gates.honOuter, F.gates.honInner].filter((g) => g && !g.opened);
      const hp = gs.reduce((n, g) => n + (g.struct?.hp || 0), 0);
      if (F.tkHonHp !== hp) { F.tkHonHp = hp; F.tkHonHpT = rt.t; F.tkHonChgT = rt.t; }
      // 11/21 クラウド高遠の持ち主（act bot 1080秒の時切れ：⑤で本丸門が百二十五のまま七百秒だれにも打たれず、三十秒ごとの下知し直しも効かなかった）：
      //   門が七十五秒まったく削れなければ、本丸の城兵が内から閂を外して打って出る（siege_gate の sally・字の知らせは出さない・人は足さない）。
      //   城兵は最後まで打って出て戦った（信長公記）。寄せ手はその口から本丸へ入る
      if (gs.length && rt.t - (F.tkHonChgT ?? F.tkHonHpT) > 75) {
        for (const g of gs) g.sally?.();
        F.tkHonChgT = rt.t;
      }
      if (gs.length && rt.t - F.tkHonHpT > 30) {
        let ordered = false;
        for (const b of [F.oteSpear, F.reserve, F.dan2, F.karameteSpear, ...(F.follows || [])]) {
          if (!b || deadB(b)) continue;
          // 進軍中の道や門を打つ下知を三十秒ごとに最初からやり直すと、
          // 遠い後詰が門に着く前に折れへ戻り続ける。停滞の見張りは別に行う。
          if (b._routeGate || b._route && b._tkStillT == null) continue;
          toHonmaru(rt, b, F.honFell);
          ordered = true;
        }
        F.tkHonHpT = rt.t;
        if (ordered) rt.say('使番', '後ろの兵も土橋を渡れ！　本丸門へ続け！', 3.4);
      }
    }

    // 西の切岸の梯子：着いた兵を一人ずつ登らせ、守りが時おり押し倒す
    if (F.nishiLadder2 && F.nishiLadder2.hp > 0) {
      for (const u of (F.nishiLadder.real ? F.nishiLadder.real.units : [])) {
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget || u.group?.routed || u.climb) continue;
        if (Math.hypot(u.pos.x - F.nishiLadder2.x, u.pos.z - F.nishiLadder2.z) < 2.2) startClimb(u, F.nishiLadder2);
      }
      F._kdT = (F._kdT || 0) - dt;
      if (F._kdT <= 0) {
        F._kdT = 6;
        let defender = false;
        for (const u of rt.army.units) if (u.team === SH.tak && u.alive && !u.fleeing && !u.woundOut && !u.noTarget && !u.isStruct && Math.hypot(u.pos.x - F.nishiLadder2.topX, u.pos.z - F.nishiLadder2.topZ) < 4 && Math.abs(u.pos.y - F.nishiLadder2.y1) < 3) { defender = true; break; }
        if (defender && Math.random() < 0.4) {
          const fallen = knockDown(F.nishiLadder2, rt.army);
          if (fallen && F.pushVia === 'nishi' && !F.ladderFallSaid) {
            F.ladderFallSaid = true;
            rt.say('使番', '西の兵が梯子から落とされた！　大手の攻めを緩めるな', 4);
          }
        }
      }
    }
    if (F.pushVia === 'nishi' && F.nishiLadder2?.hp <= 0 && !F.ladderLost) {
      F.ladderLost = true;
      // 倒れた梯子を待たず、既にいる兵を尾根の門へ回す。
      F.nishiLadder.assault = gateAssault(F.gates.karamete);
      if (F.niFell) toHonmaru(rt, F.nishiLadder, F.honFell);
      else if (!deadB(F.nishiLadder)) setRoute(F.nishiLadder, ROAD_KARAMETE.slice(1));
      rt.say('使番', '西の梯子が倒れた！　大手で先手を助けよ', 4);
    }
    // 鉄砲の損害は実際の射撃だけで決める。時刻だけで本丸の兵を減らさない。
    // 段の札は一秒に一度だけ。毎コマ、道や印を作り直さない。
    if (F.step >= 1 && F.refresh) {
      // 三の丸を取ってからでは、先手が減った時に口を越す人数をそろえられない。
      // 外の門が開くか先手が崩れたら、既にいる後詰を同じ道から寄せる。
      if (!F.sanFell && !F.niFell && !F.reserveSent && !deadB(F.reserve) &&
          (F.gates.oteOuter.opened || deadB(F.oteSpear))) {
        F.reserveSent = true;
        F.reserve.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner);
        setRoute(F.reserve, ROAD_OTE.slice(1, 8));
      }
      if (F.signalReady && !F.signalGiven && !deadB(F.nobutada) && Math.hypot(F.nobutada.pos.x - KARAMETE.x, F.nobutada.pos.z - KARAMETE.z) < 28) {
        F.signalGiven = true; F.signalT = rt.t;
        battleEvent(rt, EVENT_COMMANDER_ADVANCE, F.nobutada.pos, F.nobutada.real, 0, true, '中将様が西の塀際へ出られた。両口から押し入れ');
        siegeSignal(rt, 'kakari', '総懸かりの陣太鼓と法螺貝：味方と両口から押し入れ');
        rt.say('使番', '中将様の下知じゃ！　大手も一斉に攻め入れ！', 5);
        // 1/2 K1984（docs/specs/shijitsu/takato.md 6章「信忠の塀上がり」・公記：自ら柵を引き破り塀の上へ）：
        //   下知の刻に信忠を塀際の前列へ四m 出す（今の兵と形のまま・一度きりの setRoute。旗本は後に続く）。?k0102tk=0 で前
        if (!/[?&]k0102tk=0(&|$)/.test(globalThis.location?.search || '')) setRoute(F.nobutada, [[-84, 0]]);
        leanAll(F.lines, 'A', 0.55); volleyAll(F.lines, 'A');
        // 大手の第二陣も総懸かりで寄せ道を駆け上がり、門へ続く。
        if (!deadB(F.dan2) && !F.sanFell) {
          F.dan2.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner, F.gates.gateNi);
          // 通り過ぎた折れへ戻さず、未通過の折れから門前（折れ9）まで続ける（8,-6 の詰まり）。
          const nx = F.dan2._route?.[F.dan2._i - 1];
          const pd = nx ? ROAD_OTE.findIndex(p => p[0] === nx[0] && p[1] === nx[1]) : -1;
          setRoute(F.dan2, ROAD_OTE.slice(pd >= 0 ? Math.min(pd, 8) : 0, 10));
        }
      }
      if ((F.sallyOut || F.sallyUntil || F.sallyReturning) && deadB(F.sallyRelief || F.reserveDef)) {
        // 11/21 持ち主（act bot 124秒に③へ入った後、門の内へ退く城兵が門を抜ける前に討ち尽くされ、ここで大手門を閉め直して
        //   本人は門前で千秒近く矢を受け続け刻限）：退く城兵が尽きた時は、まだ抜けていない門を閉める者がいない＝開いたまま（付け入り）
        F.sallyOut = false; F.sallyUntil = 0; F.sallyReturning = false;
        // 出撃中に全滅した場合も、帰城中と同じく大手を閉める兵はいない。
        // 大手を閉め直すと、迎撃後に門前へ戻されて先へ進めなくなる。
        if (!F.tsukeiri) for (const q of F.sallyGates)
          if (q.gate === F.gates.gateNi && !q.gate.breached && !F.DA.usingGate(q.gate)) q.gate.close();
        // 11/19 持ち主（act bot 位置の記録：160秒に打って出た組が尽きて門が閉じ、本人は斬り合い1.5秒・討ち取り3のまま、
        //   ②が百八十秒の待ちまで八十秒止まった（門前 (79,0) で塀ごしの城兵を前に立つだけ））：打って出た組が尽きた時、本人が一度でも斬り合っていれば受けた事にする
        if (!receivedSally(F) && ((F.sallyContact || 0) > 0 || (rt.stats?.kills || 0) > 0)) F.sallyContact = 4;
        // 退く組が尽きた後は帰城処理が走らないため、大手の門を開けて付け入れる。
        if (receivedSally(F)) for (const q of F.sallyGates)
          if (q.gate !== F.gates.gateNi && !q.gate.breached && !q.gate.opened) q.gate._openNow(false);
        // まだ受けていない時は印を残す。印を消すと門前で待っても停滞を数えられず、②から進めない。
        if (receivedSally(F)) rt.unmark('sally');
      }
      // 11/18 21:50 持ち主（act bot 3回に2回：三の丸の将 諏訪勝右衛門が本人の41・99m 先で、八十秒待った後に味方に討たれ、本人の名の手柄0・九分で九人）：
      //   諏訪のとどめは本人の二百m 内なら百五十秒まで本人に残す（共通の heroFinishCap の待ち。命一割五分で止まるだけで、段は止めない）
      //   21:58 次の3回で小山田大学（控え）・小山田昌行（二の丸）が同じく味方に討たれた（41〜96m）→ 三人とも同じ待ちにする
      for (const [b, nm] of [[F.sanSpear, '諏訪勝右衛門'], [F.reserveDef, '小山田大学'], [F.niSpear, '小山田昌行']]) {
        const su = b.real?.units.find((u) => u.name === nm && u.heroReach == null); if (su) { su.heroReach = 200; su.heroWaitS = 150; }
      }
      sallyReliefTick(rt);
      // 11/19 05:40 持ち主（act bot 170〜184秒・03:50 の 215秒も同じ：③で味方の先手・後詰が一人ずつまで減った後、三の丸の備え（諏訪勝右衛門）が
      //   大手門の外 (82〜88,1) へ追い出て、休む印へ下がる本人を四方から突いて倒した）：打って出た組でない間の三の丸の備えは、
      //   大手門の外（x78 より東）へ追わず門の内の持ち場へ戻る（三の丸は落ちるまで守る。本人が門を入れば今まで通り斬り合う）
      // 06:12 追い（直しの後 act bot ②③が 354・370秒に延びた＝備えが門の内に留まり三の丸の落ちる判定が揃わない）：③に入って百秒、大手門が開いていれば三の丸は落ちた事にする
      if (receivedSally(F) && !F.sanFell && (F.objStage ?? 0) >= 2) { F.tkRecvT ??= rt.t; if (rt.t - F.tkRecvT > 70 && F.gates.oteInner.opened) this.onZoneFall(rt, 'san'); }   // 12/05 12:00 UTC クラウド 高遠（1149 の3本で③が七十四〜七十六秒＝②を詰めた分がここへ回った）：百→七十秒
      // 12/05 15:40 UTC クラウド 高遠（POSLOG 1447-2：大手門の外で受けた間〔②の札のまま〕から数えて③が十七秒で済み、三の丸で戦わず④へ）：③の札が出てから数える
      if (receivedSally(F) && !F.sanFell && F.sallyRelief !== F.sanSpear && !deadB(F.sanSpear)) {
        // 12/05 17:40 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1730-3 の 170秒★・1659-2 の 208秒★：本人が大手門のすぐ外 (82〜83,−2) で
        //   命十割のまま、諏訪勝右衛門が本人の三m 内で一・五秒ごとに門の内へ戻され、打ち掛かりと戻しを繰り返して六秒なにもしなかった）：
        //   本人の四m 内で、本人の命が六割以上なら戻さず斬り合わせる（命六割を切った本人を門の外へ追う形は今まで通り止める。数・強さは同じ）
        const pS = rt.player.u;
        for (const u of F.sanSpear.real.units) {
          if (!u.alive || u.fleeing || u.woundOut || u.pos.x < 78 || u._tkHomeT > rt.t - 1.5) continue;
          if (pS.alive && pS.hp >= pS.maxHp * .6 && Math.hypot(u.pos.x - pS.pos.x, u.pos.z - pS.pos.z) < 4) continue;
          // 12/05 19:08 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1856 の 201秒★：命六割を切った本人の三m 内で、諏訪の備えの足軽が
          //   戻しで狙いを外され〔aiT1.5・行7m〕六秒なにもしなかった）：本人の四m 内なら、本人の五m 内の味方の兵を斬らせる（弱った本人は追わない形のまま）
          if (pS.alive && Math.hypot(u.pos.x - pS.pos.x, u.pos.z - pS.pos.z) < 4) {
            const foe = rt.army.nearestEnemy?.(u, 5, (o) => o !== pS && !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 2.5 && !rt.army.wallBetween(u.pos, u.team, o.pos));
            if (foe) { u.target = foe; u.moveTo = null; u._tkHomeT = rt.t; continue; }
          }
          u._tkHomeT = rt.t;
          u.target = null; u.atk = null; u.moveTo = { x: 70 + Math.random() * 3, z: -4 + Math.random() * 8 }; u.aiT = 1.5;
        }
      }
      // 11/19 07:45 持ち主（act bot 位置の記録 0726・0728・0732：③に入って百秒で三の丸を落ちた事にした後、④の 170〜300秒に
      //   諏訪の備え十五人と城兵の新手二十人が大手門の外 (88〜103,0) へ追い出て、本人は三〜七人に囲まれ退き続け④の討ち取り0）：
      //   三の丸を取られた後の城兵（諏訪の備え・城兵の新手）は大手門の外（x78 より東）へ追わず、三の丸の内を二の丸へ退きながら戦う
      if (F.sanFell && !F.niFell) {
        for (const g of rt.army.groups) {
          if (g.team !== SH.tak || !(g === F.sanSpear?.real || g === F.sanGun?.real || g._rsv || g.isReserve || g.name === '新手')) continue;
          for (const u of g.units) {
            // 三の丸陥落後、門の内側でも退く主人公を追い続けると、門脇で囲まれて進めない。
            // 手当てへ退く主人公を追う兵だけ、門の内から二の丸側へ引き戻す。
            const p = rt.player.u;
            const chasingRetreat = F.retreatTo && p.hp < p.maxHp * .6 && p.pos.x >= 69 &&
              u.pos.x >= 69 && (u.target === p || u.atk?.target === p);
            if (!u.alive || u.fleeing || u.woundOut || u.perch || (u.pos.x < 78 && !chasingRetreat) || u._tkHomeT > rt.t - 1.5) continue;
            u._tkHomeT = rt.t;
            u.target = null; u.atk = null; u.moveTo = { x: 62 + Math.random() * 6, z: -2 + Math.random() * 8 }; u.aiT = 1.5;
          }
        }
      }
      // 12/05 12:40 UTC クラウド 高遠の一時間の持ち主（K582 斬り合う相手が少ない回：act bot --mobile 1228＝472秒で討ち取り2・
      //   POSLOG で③の終わり〜④の八十秒、二の丸の備え（小山田昌行）十六人は二の丸の門の内 (12〜13,6〜14) に立ったまま、
      //   本人は土橋の手前 (43〜55,9〜24) で三十〜四十五m 離れて待ち、④の討ち取り0〜1）：
      //   三の丸を取った後、本人が二の丸の門の四十五m 内にいて命が六割以上なら、二の丸の備えを土橋へ打って出させ本人へ向ける
      //   （数・強さ・一太刀は同じ。命が四割を切るか二の丸が落ちたら元の号令へ戻す）
      {
        const P = rt.player.u, ns = F.niSpear?.real, e = F.niPress;
        const near = P.alive && P.team === SH.oda && Math.hypot(P.pos.x - GATE_NI.x, P.pos.z - GATE_NI.z) < 45;
        const want = F.sanFell && !F.niFell && near && ns && !ns.routed && ns.count > 0 &&
          (F.gates.gateNi.opened || F.gates.gateNi.breached) && P.hp >= P.maxHp * (e ? .4 : .6);
        if (want && !e) { F.niPress = { order: ns.order }; ns.focus = P; ns.order = 'attack'; }
        else if (!want && e) { if (ns && ns.focus === P) { ns.focus = null; if (!ns.routed) ns.order = e.order; } F.niPress = null; F.niPressed = true; }
        // 12/05 13:10 UTC 追い（act bot --mobile 1301 の一本：二の丸が落ちた後も打って出た十一人が休みに退く本人を大手門 (76,−2) まで追い、
        //   本人は⑤⑥の間ずっと三の丸の外で討ち取り3）：向けるのを止めた後、土橋より東（x30 より東）に出た兵は、
        //   二の丸が落ちる前なら門の内の持ち場へ戻し、落ちた後なら名の無い兵は散って逃げる（本人と四m 内で斬り合う者はそのまま）
        if (F.niPressed && !F.niPress && ns && rt.t >= (F.niBackT || 0)) {
          F.niBackT = rt.t + 1.5;
          for (const u of ns.units) {
            if (!u.alive || u.fleeing || u.woundOut || u.pos.x < 30) continue;
            if (P.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 4 && !F.niFell) continue;
            if (F.niFell) { if (!u.name) { u.fleeing = true; u.target = null; u.atk = null; } continue; }
            u.target = null; u.atk = null; u.moveTo = { x: 11 + Math.random() * 4, z: 6 + Math.random() * 6 }; u.aiT = 1.5;
          }
        }
      }
      // 11/19 05:50 持ち主（act bot 直しの後の3回のうち2回：③で大手門の外の寄せ道の休み場 (85〜103,0〜14) へ下がった本人を、
      //   三の丸の塀の上の鉄砲が十三〜二十六m から撃ち続けて倒した（受けた傷の六割が塀の鉄砲・125と70））：三の丸が落ちる前、
      //   命六割より下で大手門の外（x78 より東）にいる本人は塀の鉄砲が狙わない（ほかの寄せ手を撃つ。弾の傷の値は変えない）
      if (!F.sanFell && !deadB(F.sanGun)) {
        const P = rt.player.u;
        // 一斉射の号令は組の間を越えるので、構えた的が本人なら外す（一秒ごとの見回り。構えは〇・九秒より長い）
        if (P.alive && P.pos.x > 78 && P.hp < P.maxHp * 0.6) {
          F.sanGun.real.playerAimAt = rt.army.time + 1;
          for (const u of F.sanGun.real.units) {
            if (!u.alive || u.atk?.target !== P && u.target !== P) continue;
            if (u.atk?.target === P) { u.atk = null; u.shotWarnUntil = 0; }
            u.target = null; u.aiT = 2;
          }
        }
      }
      // 出撃後の追い直し・損耗・帰城も、代わって出た組を使う。
      const sallyTroops = F.sallyRelief || F.reserveDef;
      // 門へ着く前から半平面の向こうにいる兵もいる。曲がった道の該当の門を抜けてから閉める。
      // 11/21 持ち主（act bot 70〜612秒：打って出た組が道の途中で詰まり、出る道を歩き終えないまま五百秒 sallyOut が続き、
      //   本人は門の外で矢を受け続けた）：出て五十秒たてば、道を歩き終えなくとも門前に出た物として退く刻を数え始める
      if (F.sallyOut && (!sallyTroops._route || rt.t - (F.sallyOutT ??= rt.t) > 30) && !deadB(sallyTroops)) {   // 12/05 12:00 UTC クラウド 高遠（1135 で②が七十〜八十六秒）：出る道の待ち五十→三十秒
        sallyTroops._route = null;
        F.sallyOut = false; F.sallyUntil = rt.t + 35;   // 12/05 11:50 UTC クラウド 高遠の一時間の持ち主（K582 一戦4〜7分：act bot --mobile 1129＝543秒・②が八十八秒）：五十五→三十五秒。 11/18 K358（司令塔：段を短く）：打って出た城兵が門前に留まるのを九十→五十五秒（act bot がここで三回に一度倒れた）
      }
      if (F.sallyOut || F.sallyUntil || F.sallyReturning) for (const q of F.sallyGates) {
        if (q.passed || q.gate.breached || F.DA.usingGate(q.gate)) continue;
        if (sallyTroops._route && sallyTroops._i < (F.sallyReturning ? q.backAfter : q.outAfter)) continue;
        const s = q.gate.struct; let passed = true;
        for (const u of sallyTroops.real?.units || []) {
          if (!u.alive || u.fleeing || u.woundOut) continue;
          if (((u.pos.x - q.x) * s.nx + (u.pos.z - q.z) * s.nz) * q.side < 2) { passed = false; break; }
        }
        if (!passed) continue;
        q.passed = true;
        // 付け入り：退く城兵の後ろに自分か味方が続いていれば、門を閉め切れず、そのまま開いて残る。
        if (F.sallyReturning && q.gate !== F.gates.gateNi) {
          let close = 0;
          const pp = shPos(rt);
          if (rt.player.u.alive && Math.hypot(pp.x - q.x, pp.z - q.z) < 12) close = 9;
          for (const u of rt.army.units) {
            if (close >= 3) break;
            if (u.team === SH.oda && siegeFighter(u) && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 7) close++;
          }
          if (close >= 3) {
            if (!F.tsukeiri) {
              F.tsukeiri = true;
              rt.say('森長可', '退く城兵を追え！　門を閉めさせるな！', 4);
            }
            continue;
          }
        }
        q.gate.close();
      }
      // 11/6 critic60：打って出た城兵は主人公の居る所へ寄せ直し、主人公と斬り合った秒を数える（② は主人公が受けて済む）。
      if ((F.sallyOut || F.sallyUntil) && !F.sallyReturning && !deadB(sallyTroops)) {
        const pp = shPos(rt);   // K661
        let far = true, near8 = false;
        for (const u of sallyTroops.real.units) {
          if (!u.alive || u.fleeing || u.woundOut) continue;
          const d = Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z);
          if (d < 8) near8 = true;
          if (d < 3.5 && Math.abs(u.pos.y - pp.y) < 2 &&
              !rt.army.wallBetween(pp, -1, u.pos)) far = false;
        }
        // 11/18 クラウドす（act bot 89秒「味方の槍の列」に着いて六秒なにも起きない）：打って出たまま（退く刻の前）でも、
        //   本人の八歩の内に城兵が三秒いなければ本人の所へ寄せ直す。
        if (near8 || F.sallyUntil) F._sallyLoneT = rt.t;
        const lone = F.sallyOut && rt.t - (F._sallyLoneT ??= rt.t) > 3;
        // 12/12 15:50 UTC クラウド 高遠の一時間の持ち主：本人の八歩の内に打って出た城兵がいた時刻（印『味方の槍の列』の送り・sallyReceiver）
        // 12/27 06:20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0605 の 35〜42秒★★ 印『味方の槍の列』に着いて六秒なにも起きない）：
        //   打って出ている間（sallyOut）も時刻を毎回入れ直していたので、印を斬り合いの場へ送る見張り（k1212sp）が打って出た間に一度も掛からなかった。
        //   打って出た間は、本当に八歩の内に城兵がいた時だけ入れ直す（兵は足さない・字は足さない・?k1227sp=0 で前）
        if (near8 || (F.sallyOut && /[?&]k1227sp=0(&|$)/.test(globalThis.location?.search || '')) || (F.sallyOut && F._spNearT == null)) F._spNearT = rt.t;
        if (far && !sallyTroops._route && (F.sallyUntil || lone) && rt.t >= (F.sallyAimT || 0)) {
          const aim = this.sallyAim(rt);
          // 受ける刃が届く三歩半まで寄せる。深手で陣へ退く本人は追わない。
          // 同じ持ち場へ下知し続けず、歩く先が変わった時だけ寄せ直す。
          F.sallyAimT = rt.t + 4;
          if (Math.hypot(sallyTroops.real.anchor.x - aim[0], sallyTroops.real.anchor.z - aim[1]) > 2)
            setRoute(sallyTroops, [aim]);
        }
      }
      // 打って出た組の半ばを討てば、城兵は門の内へ退き始める（待つだけの九十秒にしない）。
      if ((F.sallyOut || F.sallyUntil) && F.sallyN && !deadB(sallyTroops)) {
        const left = (sallyTroops.real?.units || []).filter((u) => u.alive && !u.fleeing && !u.woundOut).length;
        if (left <= F.sallyN / 2 && (F.sallyOut || F.sallyUntil > rt.t)) { F.sallyOut = false; F.sallyUntil = rt.t; }
      }
      // 11/13 MB係四：打って出た城兵が味方に討たれて尽き、本人の斬り合いが三秒で止まったまま、②が十八分終わらなかった（Mac act bot 1080秒・跡 s1u c3）。
      //   退く刻から六十秒たって本人が一度でも斬り合っていれば、受けた事にする（城兵はもう門の外にいない）。
      if (F.sallyUntil && rt.t - F.sallyUntil > 60 && (F.sallyContact || 0) > 0 && !receivedSally(F)) F.sallyContact = 4;
      // 11/14 MB係四：退く刻が立たないまま（sallyUntil 0）②が十八分続いた（act bot 跡 s1c3k6・本人は門前で無傷）。②に入って本人が斬り合った後、百八十秒で受けた事にする
      if (F.step >= 1 && !F.sanFell && !receivedSally(F) && (F.sallyContact || 0) > 0 && (!K1211TK || F.sallyAtk || (rt.stats?.kills || 0) > 0)) { F._sallyWaitT ??= rt.t; if (rt.t - F._sallyWaitT > 180) F.sallyContact = 4; }
      // 12/11 クラウドさ（kaito_play_1211 の19・act bot --mobile 二本：本人が大手門を抜けて三の丸の内で斬り合う 187〜369秒・717秒まで、
      //   右上が「大手門の前で、打って出た城兵を受けよ」のままでピンも無く、③を飛ばして④へ。三本目は斬り合い0のまま三の丸の口 (74,-3) でピン無しに千秒止まり時間切れ）：
      //   本人が自分の足で三の丸の内に八秒いれば、②を受けた事にして③（退く城兵に続き、三の丸へ入れ）へ進める（?k1211tk11=0 で前）
      if (F.step >= 1 && !F.sanFell && !receivedSally(F) && !/[?&]k1211tk11=0(&|$)/.test(globalThis.location?.search || '')) {
        const pi = shPos(rt);
        if (F.C.kuruwa.san.test(pi.x, pi.z) && rt.player.u.alive) {
          F._sanInT ??= rt.t;
          if (rt.t - F._sanInT > 8) {
            F.sallyContact = 4;
            if (F.sallyOut) { F.sallyOut = false; F.sallyUntil = rt.t; }
            // 12/11 クラウドさ（十二）：act bot --mobile で②が明けた134秒の一秒後に三の丸が落ち、右上の③が一秒だけ出て④へ入れ替わった（kaito_play_1211 の19 札の入れ替わり）。
            //   本人はもう三の丸の内にいるので、③は四秒待って三の丸がまだ落ちていない時だけ出す（?k1211tk12=0 で前）
            if (/[?&]k1211tk12=0(&|$)/.test(globalThis.location?.search || '')) mainObj(rt, 2); else F._tk12T = rt.t + 4;
          }
        } else F._sanInT = null;
      }
      if (F._tk12T && rt.t >= F._tk12T) { F._tk12T = 0; if (!F.sanFell) mainObj(rt, 2); }
      // 11/19 クラウド k365-cloud-05（中学生 bot 3回に1回 1080秒の時間切れ：本人が②の間ずっと門前へ来ず、大手道の後ろ (162,24) で休んでから北の野 (90,114) へ歩き去り、
      //   斬り合い0のまま②が千秒止まった）：②に入って二百十秒、本人が一度も城兵と斬り合わず門前から四十五m より遠ければ、打って出た城兵は門の内へ退いた事にして③へ進める。
      //   打って出た二組が味方に討たれ尽くした時も、門前にいる本人を待ち続けない。
      //   城兵は減らさない（三の丸の守りはそのまま残り、③で本人が入って戦う）
      if (F.step >= 1 && !F.sanFell && !receivedSally(F) && !((F.sallyContact || 0) > 0)) {
        F._sallyAwayT ??= rt.t;
        const sallySpent = F.sallyBegun && deadB(F.reserveDef) && deadB(F.sanSpear);
        // 門前で城兵に刃が届かない場合も、出撃後に十分待てば帰城させる。
        // 12/11 クラウド（kaito_play_1211 の17「自分は何もしていないのに任務が勝手に終わる」）：斬り合わない本人の②を時の切りで済ませない（?k1211tk=0 で前）
        if (!K1211TK && rt.t - F._sallyAwayT > 210 && F.sallyBegun) {
          F.sallyContact = 4;
          // 出撃中のままでは帰城の条件が立たず、門前で止まり続ける。
          if (F.sallyOut) { F.sallyOut = false; F.sallyUntil = rt.t; }
          rt.say('森長可', sallySpent ? '城兵は崩れた！　大手門から三の丸へ入れ！' : '城兵は門へ退いた！　大手門から三の丸へ続け！', 4);
        }
        // 12/12 08:30 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0817＝1480秒 失敗：打って出た小山田大学と代わりの諏訪の備えが
        //   本人に届く前に味方に崩され〔控えは討ち尽くし・諏訪は気力が尽きて三の丸へ退く〕、本人は印『味方の槍の列』(97,0) で千三百秒待つだけ・斬り合い0。
        //   12/11 の K1211TK で時の切りの済みを止めたので、②が永遠に止まった）：打って出た二組が二十秒崩れたままなら、退く城兵に付け入る形で
        //   大手の門を開け、槍の列の印を消す（三の丸の備えの印へ入って、本人が三の丸で四秒斬り合えば②が済む＝本人がやらないと進まないのは同じ・人は足さない）
        let reliefGone = !F.sallyRelief || deadB(F.sallyRelief) || F.sallyRelief.tkRetreat;
        // 12/12 15:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1519＝1480秒 失敗：小山田大学は味方に討たれ、代わりの三の丸の備え（諏訪）は
        //   門の内の (34,−6) で行き先63m のまま重なって門前へ来ず、本人は印『味方の槍の列』(97,0) で千四百秒待つだけ・斬り合い0）：
        //   代わりの組が打って出て九十秒たっても本人の四十五m 内に一人も来なければ、門の内に留まった（退いた）事にして同じく大手の門を開ける（?k1212rl=0 で前）
        if (!reliefGone && F.sallyRelief?.real && rt.t - (F.sallyOutT ?? rt.t) > 90 && !/[?&]k1212rl=0(&|$)/.test(globalThis.location?.search || '')) {
          const pq = shPos(rt);
          reliefGone = !F.sallyRelief.real.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - pq.x, u.pos.z - pq.z) < 45);
        }
        if (K1211TK && F.sallyBegun && deadB(F.reserveDef) && reliefGone && !F._tkSallyOpen) {
          F._tkSpentT ??= rt.t;
          if (rt.t - F._tkSpentT > 20) {
            F._tkSallyOpen = true;
            for (const q of F.sallyGates) if (q.gate !== F.gates.gateNi && !q.gate.breached && !q.gate.opened) q.gate._openNow(false);
            rt.unmark('sally');
            rt.say('森長可', '門へ押し入れ！　三の丸の城兵を討て！', 4);
          }
        } else if (!F._tkSallyOpen) F._tkSpentT = null;
      }
      // 出撃した組が帰城前に尽きると退却の刻が消える。迎撃済みなら、
      // 帰城処理を待たずに開いた大手から先手を進める。
      if (F.sallyBegun && receivedSally(F) && !F.sanFell &&
          !F.sallyOut && !F.sallyUntil && !F.sallyReturning &&
          deadB(sallyTroops) && (F.objStage ?? 0) < 2) {
        for (const q of F.sallyGates)
          if (q.gate !== F.gates.gateNi && !q.gate.breached && !q.gate.opened) q.gate._openNow(false);
        rt.unmark('sally');
        mainObj(rt, 2);
        for (const b of [F.oteSpear, F.reserve]) if (!deadB(b)) {
          b.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner);
          setRoute(b, ROAD_OTE.slice(1, 8));
        }
      }
      // 主人公が打って出た城兵と斬り合うまで（四秒）、城兵は退かない。総懸かりだけでは交戦の代わりにしない。
      if (F.sallyUntil && rt.t >= F.sallyUntil && receivedSally(F)) {
        for (const q of F.sallyGates) if (!q.gate.breached) q.gate._openNow(false);
        F.sallyUntil = 0; F.sallyReturning = true;
        for (const q of F.sallyGates) { q.side = -q.side; q.passed = false; }
        rt.unmark('sally');
        setRoute(sallyTroops, [[77, 0], [72.5, 0], [74.075, -4.5], [74.075, -8], [65, -8], [57, 10], [GATE_NI.x, GATE_NI.z], [-2.125, -8]]);
        // 12/26 08:40 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0539-2 の 143秒★：②の札のまま門へ退く控え（小山田大学）の侍が path・行き先29m のまま
        //   本人の三・五m 内で六秒なにもしない＝打って出た間の触れ合いの斬り合い（k1224sf）は帰城の道で解け、三の丸が落ちた後の退き（k1226sb）までの間が抜けていた）：
        //   門の内へ退く道の上でも四m 内で敵と触れたら斬り合い、六m 離れたら道の続きへ（人は足さない・?k1226sr=0 で前）
        if (!/[?&]k1226sr=0(&|$)/.test(globalThis.location?.search || '')) sallyTroops._tkNearFight = () => F.sallyReturning && !F.sanFell && !F.ending && !rt.over;
        battleEvent(rt, EVENT_RETREAT, sallyTroops.pos, sallyTroops.real, 1, false, '打って出た城兵が門の内へ退く');
        if (!F.sanFell) {
          mainObj(rt, 2);
          rt.say('森長可', '城兵が退くぞ！　大手門を抜け、三の丸へ！', 4);
          // 大手の先手と後詰も、退く城兵の後ろから門へ続く。
          for (const b of [F.oteSpear, F.reserve]) if (!deadB(b)) {
            b.assault = gateAssault(F.gates.oteOuter, F.gates.oteInner);
            setRoute(b, ROAD_OTE.slice(1, 8));
          }
        }
      }
      // 本人の交戦を待つ間は城兵を追わせ続ける。時間で三の丸を確定すると交戦を数えられなくなる。
      if (F.pendingSan && receivedSally(F)) { F.pendingSan = false; this.onZoneFall(rt, 'san'); }
      // 別働が先に入っていても、三の丸と二の丸の目標を同じ瞬間に済ませない。
      if (F.pendingNi && F.sanFell && rt.t - F.sanT >= 20) { F.pendingNi = false; this.onZoneFall(rt, 'ni'); }
      if (F.pendingHon && F.niFell) this.honTaken(rt);
      // 城兵が退くために門を開けただけでは、一番乗りと知らせない。
      // 森の先手が奥の門を越し、三の丸へ実際に入った時に一度だけ。
      if (!F.kagamiSaid && F.gates.oteInner.opened && !F.sanFell &&
          F.oteSpear.real?.units.some((u) => siegeFighter(u) &&
            F.C.kuruwa.san.test(u.pos.x, u.pos.z) &&
            u.pos.x < ROAD_OTE[5][0] &&
            Math.abs(u.pos.y - rt.world.heightAt(u.pos.x, u.pos.z)) < 3)) {
        F.kagamiSaid = true;
        rt.say('使番', '各務元正が一番乗りじゃ！　皆、続け！', 4);
      }
      this.guideAssault(rt);
      // 右上は段の一行だけ。人数・秒の進み具合は出さない（kaito 三1・五1）。
      if (rt.t - F.stepT > 300 && !F.lastPush) {
        F.lastPush = true;
        rt.say('森長可', '控えも続け！　退かずに城兵を押し崩せ！', 4);
        if (!deadB(F.reserve)) {
          if (F.honFell || F.niFell) {
            toHonmaru(rt, F.reserve, F.honFell);
          } else {
            F.reserve.assault = F.sanFell ? gateAssault(F.gates.gateNi) : gateAssault(F.gates.oteOuter, F.gates.oteInner);
            setRoute(F.reserve, ROAD_OTE.slice(1, F.sanFell ? 10 : 8));
          }
        }
        leanAll(F.lines, 'A', 0.8);
      }
    }
    if (F.refresh) {
      // 自分の命と寄せ手の戦力は別。壊滅してから初めて知らせず、後詰が残る間に伝える。
      if (!F.oteBrokenSaid && deadB(F.oteSpear) && !deadB(F.reserve)) {
        F.oteBrokenSaid = true;
        rt.say('使番', '大手の先手が崩れた！　後詰の槍の列まで退いて受けよ', 5);
      }
      for (const b of F.localTroops) if (deadB(b) && !b.tkRouted) {
        b.tkRouted = true;
        if (b.light) b.light.rout();
      }
      if (F.keep.down && !F.lordDown) {
        F.lordDown = true;
        // 城主が果てても降らずに戦う。旗を守る⑥の途中で敗走させない。
        for (const b of F.defenders) if (b.real) {
          b.real.noRout = true;
          b.order({ id: 'attack' });
        }
        rt.marker('rally', { x: -52, z: 0 }, '味方と本丸の旗を守る');
        if (F.honFell) mainObj(rt, 5);
      }
      // 総懸かりは大手の停滞を解く援護。曲輪の制圧は実際の進軍と戦闘で決める。
      if (F.step >= 1 && !F.honFell && (rt.t - F.stepT >= 300 || F.signalT != null && rt.t - F.signalT >= 60) && !F.allIn) {
        F.allIn = true;
        // 時間だけで大手門・二の丸門を破壊しない。既存の寄せ手が門を打つ。
        rt.say('使番', '総懸かりの下知じゃ！　大手も搦手も門を破れ！', 4);
      }
      // 奥の間で城主と向き合うまでは、時間だけで最期へ飛ばさない。
      const pp = rt.player.u.pos, lp = F.keep.lord?.pos;
      if (F.honFell && F.metLord == null && lp &&
          Math.hypot(pp.x - lp.x, pp.z - lp.z) < 5 && Math.abs(pp.y - lp.y) < 2 &&
          (F.keep.naka ? rt.player.u.naka === F.keep.naka.id + 1 : true) && !rt.army.wallBetween(pp, -1, lp)) {
        F.metLord = rt.t;
        rt.say('仁科盛信', '武田の一門、仁科五郎盛信なり。この城、渡しはせぬ', 4);
      }
      // 時間だけで未達にしない。寄せ手の備えが全て崩れた時に退く。
      if (F.step >= 1 && !F.keep.down && !F.keepFell && F.lordState !== 'dead' &&
          rt.canFailMission() && deadB(F.oteSpear) && deadB(F.reserve) &&
          deadB(F.karameteSpear) && deadB(F.nobutada) && (F.attackers || []).every(deadB)) {
        F.ending = true;
        rt.setPhase('end'); rt.objRemove('support'); rt.objProgress('main', ''); rt.objFail('main'); rt.tracker.main = false;
        for (const id of ['san', 'hon', 'next', 'rally', 'gateOte', 'gateHon', 'sally']) rt.unmark(id);
        rt.banner('先手が崩れた。退け', '後の備えへ退き、味方の旗に集まれ');
        siegeSignal(rt, 'nobiki', '退き太鼓と低い法螺貝：後の備えへ退き、味方の旗へ集まれ');
        rt.say('森長可', '追うな！　手負いを連れ、味方の旗へ退け！', 5);
        rt.player.u.invuln = true;
        rt.finish({ failureReason: '門へ進む味方が崩れ、攻めを続けられなくなった' }, 8); return;
      }
    }
    if (F.keep) F.keep.tick();
    if (F.refresh) this.lastStand(rt);
    // 時間だけで勝ちにはしない。本丸内で旗を守り、最後の備えを崩して決着。
    // 旗を守り切って続きの段へ進んだ後は、その達成を取り消さない。
    // 続きの敵を追って旗から離れると保持時間が減り、最後の勝利判定が通らなくなる。
    // 続きの段の終了直後に逆寄せが残ると勝利が保留されるため、終了後も判定を再開する。
    if (F.honFell && F.k652m !== 'on') {
      const p = rt.player.u.pos;
      // 城主の最期の後は、本丸の内なら旗から十八m まで「旗の下」とする（喰違いの内で味方に詰まっても締まる）。
      const reach = F.keep.down || F.keepFell || F.lordState === 'dead' ? 18 : 14;
      const near = siegeFighter(rt.player.u) && Math.hypot(p.x - F.honPost.x, p.z - F.honPost.z) < reach &&
        F.C.kuruwa.hon.test(p.x, p.z) && Math.abs(p.y - F.honPost.y) < 3 &&
        !rt.army.wallBetween(p, -1, F.honPost);
      const need = F.captureNeed || 4;
      let enemy = 0, friend = 0;
      for (const u of rt.army.units)
        if (siegeFighter(u) && u.team === SH.tak && F.C.kuruwa.hon.test(u.pos.x, u.pos.z)) enemy++;
      for (const u of rt.army.units)
        if (siegeFighter(u) && u.team === SH.oda && Math.hypot(u.pos.x - F.honPost.x, u.pos.z - F.honPost.z) < 14 && F.C.kuruwa.hon.test(u.pos.x, u.pos.z) &&
            Math.abs(u.pos.y - rt.world.heightAt(-52, 0)) < 3 &&
            !rt.army.wallBetween(u.pos, -1, F.honPost)) friend++;
      // 11/5 kaito 三3「全部果たしたら、その場で締めて数秒で勝利」：盛信の最期の後は、旗の下に着いて十二秒で締める
      // （残る城兵の数や集まる味方の数で、着いた後に百秒余り待たせない）。
      // 旗の下で守った時間は、敵を追って一時離れても失わない。
      // 旗に来ないまま時間だけで任務を果たすことはできない。
      if (near && (F.keep.down || F.keepFell) && (enemy === 0 || F.pushKills.hon >= 5 || friend >= Math.min(need, 1) || F.lordState === 'dead' || F.keep.down)) F.honHold += dt;
      if (F.honHold >= 12) this.win(rt);
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    // 死傷は部隊の通常の集計に任せる。局地の一人を全軍の数十人へ換算しない。
    if (v.isStruct || v.group?.civ || v.type === 'porter') return;
    if (v.team === SH.tak) {
      // 11/18 19:50 持ち主（act bot：大手門の前で本人が四人討っても②が百八十秒明けなかった）：槍の届く六m まで、
      //   また大手門の外（x>78）で討った城兵は、組の名に関わらず打って出た城兵を受けた事にする
      if ((sallyFoe(F, v) || v.pos.x > 78) && k === rt.player.u && !F.sanFell &&
          Math.hypot(v.pos.x - k.pos.x, v.pos.z - k.pos.z) < 6 &&
          Math.abs(v.pos.y - k.pos.y) < 2 && !rt.army.wallBetween(k.pos, -1, v.pos)) F.sallyPlayerKill = true;
      F.ek = (F.ek || 0) + 1;
      // 自分と味方の討ち取りを共に数える。別の口・奥の守りの討ち取りは流用しない。
      const id = F.niFell ? 'hon' : F.sanFell ? 'ni' : 'san';
      const local = F.C.kuruwa[id].test(v.pos.x, v.pos.z);
      if (id === 'san' && local && k === rt.player.u && siegeFighter(k) &&
          F.C.kuruwa.san.test(k.pos.x, k.pos.z) &&
          Math.abs(k.pos.y - rt.world.heightAt(k.pos.x, k.pos.z)) < 3 &&
          Math.abs(v.pos.y - k.pos.y) < 2 && !rt.army.wallBetween(k.pos, -1, v.pos))
        F.sallyInteriorKills = (F.sallyInteriorKills || 0) + 1;
      const guard = id === 'san' ? v.group === F.sanSpear.real || v.group === F.sanGun.real || v.group === F.reserveDef.real
        : id === 'ni' ? v.group === F.niSpear.real || v.group === F.hodoinSpear.real : v.group === F.honGuard.real;
      if (local || guard) {
        F.pushKills[id]++;
        if (k && k.team === SH.oda && (k.isPlayer || k.isSub || k.isTomo)) F.handKills[id]++;
      }
    } else F.ak = (F.ak || 0) + 1;
  },
  // 崩れた知らせは共通の戦況へ任せ、同じ隊の台詞を重ねない。
};

// 開戦時の総勢の目安。近い一組の死傷から全軍の残数を逆算しない。
takato_siege.force = () => ({ a: 30000, a0: 30000, b: 3000, b0: 3000 });
takato_siege.sides = { a: { name: '織田軍（およそ三万人）', mon: 'oda' }, b: { name: '武田軍（およそ三千人）', mon: 'takeda' } };
// 12/29 K1756-93（文句表 高遠城「敵の名札が『武田軍（およそ三千人）の侍大将』。集計の字がそのまま出る」）：終いの逆寄せの侍大将の名と任務の一行は短い敵の名で言う
//   （k780_jikan.js の def.k780Foe の口。上の総勢の名は軍の紹介の札に残す）。?k1756b4=0 で前
if (!/[?&]k1756b4=0(&|$)/.test(globalThis.location?.search || '')) takato_siege.k780Foe = '武田勢';
takato_siege.holdUnstack = true;   // 11/18 クラウドす（act bot 141秒 西の搦手の手（弓）13人が門の開くのを待つ hold のまま (-82,-2) に15組重なる★★）：共通の渦の散らし（depth_reserve.js holdUnstack）を使う
takato_siege.famous = []; // 両将は持ち場に最初からいる。別の隊へ追加しない。
takato_siege.date = (rt) => '天正十年三月二日　早春・明け方';
// 自害の伝えと土の城の参考：伊那市『高遠城跡の魅力をご紹介』
// https://www.inacity.jp/kurashi/shogaigakushu_bunka/bunkazai/takatojyoseki.html
takato_siege.history = '信長公記巻十五によれば、天正十年三月二日の明け方、森長可・団平八・河尻秀隆・毛利河内守・小笠原信嶺らが大手へ、信忠は「尾続き」から搦手へ寄せた（尾続きを東の月蔵山への尾根と読み、大手を川の側とする説もある。ここは伊那市の解説に従い、大手を東・搦手を西に置いた）。大手では城兵が打って出て数刻戦い、信忠自身も柵を破り塀へ上がって突入を命じた。両口の兵が城内で激しく戦い、城兵は最後まで戦い、その日のうちに落城した。信長公記は、討ち取った首に仁科五郎（盛信）の名を挙げる。討ち死にとも読める。自害したとも伝わる。これは後の甲陽軍鑑の系統や地元の伝えで、伊那市の解説も紹介する。降伏の使いを断った話も後の軍記に伝わる。信長公記には記されない。信濃史料は兼見卿記ほかも挙げて三月二日の落城を記す。兵数には諸説ある。伊那市の解説は数千の城兵が数万の軍勢と戦ったとする。表示は信忠約三万・城兵約三千を目安とし、信長公記の確定数ではない。諏訪勝右衛門の妻はなが刀を取って戦ったという話は伝えで、居場所や衣、台詞は推定である。落城の時刻や当日の天気も同書には記されない。戦国期の大手は東、搦手は西。七曲輪の名称は伊那市の保存活用計画を参考にした。現存する縄張りは江戸時代の改修を含む。曲輪の並び・比高・空堀は『史跡高遠城跡二の丸Ⅱ』第3図の測量図を基準にし、曲輪の平面寸法は実長の半分に縮めた。搦手は図に無く、西の本丸側に遊び用の口を残した。南の三峰川と北の藤沢川は城の西側で合流する。川筋は戦場に収めた推定である。曲輪・川・門・館の位置や寸法、段差、天気、竹束・梯子・鉄砲の下知、武将の台詞は遊びのための推定復元。近い兵は各備えの前の一組だけで、総勢の全員を城内へ置くものではない。遊びの都合で二の丸の床は本丸よりわずかに高く、鉄砲は見通せる城兵を撃つ。 各備えの兵数と将ごとの細かな持ち場は、家中の組み方と地形から復元した目安で、史料に確かな布陣図が伝わるという意味ではない。';
takato_siege.history += '\n当代記（江戸の初め・作者は諸説）は、高遠の城主を保科弾正とし、裏の口から退いたと書く。信長公記が首の名に仁科五郎を挙げるのと食い違う。城に誰がいたかは史料で揺れる（docs/sources/todaiki.md）。';   // K323 一次史料の照らし合わせ（docs/sources/）

// 軍議（gungi.js・C6）：城を回して見て、作戦を一つ選ぶ【城19〜22・68】
takato_siege.gungi = (rt) => {
  const F = rt.flags;
  if (!rt.G.lord) return null; // 足軽は全軍の攻め方を選ばず、森の下知に従う。
  const G = {
    center: { x: -2.125, z: 0 }, dist: 130,
    // 束31：info を足し、押すと短い札が出るように（俯瞰の説明）
    landmarks: [
      { name: '大手門', x: OTE.x, z: OTE.z, info: '東の正門。森長可の先手が西へ攻める' },
      { name: '搦手門', x: KARAMETE.x, z: KARAMETE.z, info: '西の細い口。信忠の旗本が東へ攻め入る' },
      { name: '三の丸', x: 57, z: 0, info: '大手門のすぐ内。城兵が多い' },
      { name: '二の丸', x: 0, z: 0, info: '空堀と土橋の内。土塁と木の柵で守る' },
      { name: '勘助曲輪', x: -92, z: -36, info: '本丸の北西。本丸より一段低い' },
      { name: '笹曲輪', x: -68, z: 36, info: '本丸の直ぐ下。一段低い小さな曲輪' },
      { name: '南曲輪', x: -43, z: 38, info: '本丸の南東。空堀の先に法幢院曲輪' },
      { name: '法幢院曲輪', x: -36, z: 66, info: '城の南の端。馬道で二の丸の下へ出る' },
      { name: '本丸', x: -56, z: 0, info: '最後の備え。堀と土橋を越えて旗の周りを取る' },
      { name: '西の切岸', x: NISHI_X, z: 8, info: '道が狭く、梯子でしか登れない' },
    ],
    nawabari: F.K,
    lines: [
      { name: '三の丸', owner: '敵' }, { name: '法幢院曲輪', owner: '敵' }, { name: '二の丸', owner: '敵' }, { name: '本丸', owner: '敵' },
    ],
    units: [{ id: 'main', name: '織田信忠の旗本', group: () => F.nobutada && F.nobutada.real, nominal: () => (F.nobutada ? F.nobutada.aliveNominal() : 0) }],
    routes: [
      { id: 'ote', name: '両口から寄せ、大手を厚くする' },
      { id: 'karamete', name: '両口から寄せ、搦手を支える' },
      { id: 'nishi', name: '別働は西の梯子へ、大手を攻める' },
      { id: 'ni_bombard', name: '二の丸へ鉄砲を進め、城兵を討つ' },
    ],
    default: { main: 'ote' },
    enemy: [
      { name: '三の丸の備え', known: false },
      { name: '法幢院曲輪の備え', known: false },
      { name: '二の丸・本丸の備え', known: false },
    ],
    cinema: { attackers: TW.fw(145, 0), gate: { x: OTE.x, z: OTE.z }, defenders: { x: F.honGuard ? F.honGuard.pos.x : -56, z: F.honGuard ? F.honGuard.pos.z : 0 } },
    onStart: (assign) => takato_siege.onGungiStart(rt, assign),
  };
  // F9：bot・sim で確かめる時、作戦を渡していれば window.__takatoStrategy で決め打ち。
  // 渡していなければ（AI どうしの確かめ）軍議の札を出さず、攻めの頭（siege_ai.js）に選ばせる
  if (window.__takatoStrategy) { takato_siege.onGungiStart(rt, { main: window.__takatoStrategy }); return null; }
  if (/[?&]bot/.test(location.search)) return null;
  return G;
};
takato_siege.onGungiStart = (rt, assign) => { rt.flags.strategy = ['ote', 'karamete', 'nishi', 'ni_bombard'].includes(assign?.main) ? assign.main : 'ote'; };

// 素直な遊び手：敵へ向かって戦い、無ければ大手へ
// 喰違いの口と土橋を省かず通る。道と門の対応は準備時に一度だけ作る。
const BOT_ROAD = [...ROAD_OTE.slice(0, 11), [-45, -8], [-43.6, -4], [-45, 0], [-52, 0]];
const BOT_GATES = { 2: 'oteOuter', 4: 'oteInner', 8: 'gateNi', 10: 'honOuter', 12: 'honInner' };
// 決着後も喰違いと土橋を逆にたどる。殿から四十歩の直線では、柵や空堀へ突き当たる。
takato_siege.botWithdraw = (rt, inp, { goTo }) => {
  const F = rt.flags, p = rt.player, pos = p.u.pos;
  if (F.botWithdrawI == null) {
    let best = Infinity, index = -1;
    const probe = F.botWithdrawProbe || (F.botWithdrawProbe = { x: 0, y: 0, z: 0 });
    probe.y = pos.y;
    for (let i = 0; i < BOT_ROAD.length; i++) {
      const w = BOT_ROAD[i], d = Math.hypot(w[0] - pos.x, w[1] - pos.z);
      if (d >= best) continue;
      probe.x = w[0]; probe.z = w[1];
      if (rt.army.wallBetween(pos, -1, probe) || !rt.world.walkable(probe.x, probe.z, pos.y)) continue;
      best = d; index = i;
    }
    // 口がまだ見えない時は次の判断で探す。城外の遠い一点へ向けて走らせない。
    if (index < 0) return;
    F.botWithdrawI = index;
  }
  let w = BOT_ROAD[F.botWithdrawI];
  if (F.botWithdrawI > 0 && Math.hypot(w[0] - pos.x, w[1] - pos.z) < .5)
    w = BOT_ROAD[--F.botWithdrawI];
  goTo(p, inp, w[0], w[1], .3);
};
// 斬り合いや別の口から入った時も、実際に着いた曲輪まで道順を引き継ぐ。
// 開いていない門は飛ばさない。表は準備前に一度だけ作り、人と自動の案内で共用する。
const RW = !/[?&]k1219rw=0(&|$)/.test(globalThis.location?.search || '');
const RB = !/[?&]k1227rb=0(&|$)/.test(globalThis.location?.search || '');   // 12/27：旗の段でも本丸の外で三十秒近づけなければ寄せ道へ戻すボタンを出す
const CA = !/[?&]k1224ca=0(&|$)/.test(globalThis.location?.search || '');
const MG = !/[?&]k1226mg=0(&|$)/.test(globalThis.location?.search || '');
const MT = !/[?&]k1226mt=0(&|$)/.test(globalThis.location?.search || '');
const CB = !/[?&]k1226cb=0(&|$)/.test(globalThis.location?.search || '');
const ROAD_ZONES = [
  { id: 'san', end: 7 }, { id: 'ni', end: 9 }, { id: 'hon', end: BOT_ROAD.length - 1 },
];
// 人も遊び手も喰違いの道順を使う。追撃で道を外れたら、今の道へ戻してから進む。
// 戻り先は支度時の二つの入れ物へ書き、毎コマ位置や配列を作らない。
function roadTarget(rt, key, target) {
  const F = rt.flags, p = rt.player.u.pos;
  const end = F.niFell ? BOT_ROAD.length - 1 : F.sanFell ? 9 : 7;
  // 押し合いで任務が往復しないよう、外れる幅と戻れた幅を分ける。
  let returnWidth = target.returning ? 2 : 4;
  // 12/19 17:30 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1726 の 377秒★★・1436 の 594秒：印『寄せ道へ戻る』の四m 内まで来たのに、
  //   喰違いに詰まった味方に阻まれ二m 内へ入れず、印が六秒そのまま）：戻る印の四m 内で二秒半近づけなければ、戻れたと見る（外れる幅と同じ四m・?k1219rw=0 で前）
  if (RW && target.returning) {
    const r = target._rw || (target._rw = { x: NaN, z: 0, best: 1e9, t: 0 }), d = Math.hypot(p.x - target.x, p.z - target.z);
    if (Math.hypot(r.x - target.x, r.z - target.z) > .5) { r.x = target.x; r.z = target.z; r.best = d; r.t = rt.t; }
    else if (d < r.best - .3) { r.best = d; r.t = rt.t; }
    if (d < 4 && rt.t - r.t > 2.5) returnWidth = 4;
  } else if (target._rw) target._rw.x = NaN;
  target.returning = false;
  let i = F[key] ?? 1;
  let open = true, checked = 2;
  for (const reached of ROAD_ZONES) {
    if (reached.end > end) break;
    for (; checked <= reached.end; checked++) {
      const gate = F.gates[BOT_GATES[checked]];
      if (gate && gate.struct.alive && !gate.opened) { open = false; break; }
    }
    if (!open) break;
    // 12/26 10:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1033 の 191〜224秒：大手門 (77,0) をくぐった所で印が消え、本人は三十三秒立ち尽くして
    //   段の見張り（K780）の『持ち場で一人も討たず』で負け）：三の丸の囲い rect(37,77) は大手の枡形（x 65〜77）も含むので、門をくぐった途端に道の終わり (57,10) まで
    //   進んだと見て道の印を外し、赤い『三の丸の備え』（導く印にならない）だけが残った。枡形の内（x 66 より東）では飛ばさず、枡形の折れを一つずつ示す（?k1226mg=0 で前）
    if (F.C.kuruwa[reached.id].test(p.x, p.z) && !(MG && reached.id === 'san' && p.x > 66 && i < reached.end)) {
      i = Math.max(i, reached.end);
      F[key] = i;
    }
  }
  // 最後の折れを抜けて曲輪へ入ったら、広場で城兵を退ける。
  // 最後の印の一点へ近づくために、敵と柵の間を往復させない。
  const zone = F.C.kuruwa[F.niFell ? 'hon' : F.sanFell ? 'ni' : 'san'];
  if (i >= end && zone.test(p.x, p.z)) {
    F[key] = end + 1; target.gate = null; return null;
  }
  // 11/2 win_1102b：bot が本丸へ入った後に門の外へ押し出されると、道を歩き終えた扱いのまま立ち止まり、
  //   四百秒の交代で負けた（4回に1回）。曲輪の外で最後の印から離れていれば、最後の喰違いから歩き直す。
  // 手動の行き先も同じ道へ戻す。歩き終えた主殿前を直接指すと、本丸の塀と空堀を横切らせてしまう。
  if (i > end && !zone.test(p.x, p.z) &&
      Math.hypot(p.x - BOT_ROAD[end][0], p.z - BOT_ROAD[end][1]) > 8) { i = Math.max(1, end - 3); F[key] = i; }
  while (i <= end) {
    const gate = F.gates[BOT_GATES[i]], closed = gate && gate.struct.alive && !gate.opened;
    const prev = BOT_ROAD[i - 1], next = BOT_ROAD[i];
    let x = next[0], z = next[1];
    if (closed) {
      const s = gate.struct, mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
      const side = Math.sign((prev[0] - mx) * s.nx + (prev[1] - mz) * s.nz) || 1;
      x = mx + s.nx * side * 1.5; z = mz + s.nz * side * 1.5;
    } else {
      // 11/18 17:35 クラウド持ち主（act bot：印「寄せ道の曲がり角」に着いても、喰違いに詰まった味方に阻まれ一歩半の内へ入れず六秒止まった）：
      //   次の折れまで塀が無ければ、二歩半の内で次の折れへ進める（塀越しの近道はしない）
      const d = Math.hypot(p.x - x, p.z - z), nx = BOT_ROAD[i + 1];
      if (d < 1.5 || (d < 2.5 && nx && i < end && !rt.army.wallBetween?.(p, -1, { x: nx[0], y: p.y, z: nx[1] }))) { F[key] = ++i; continue; }
      // 12/24 13:45 UTC クラウド 高遠の一時間の持ち主（10:00・10:25 の【未】②：印『寄せ道の曲がり角』の四m 内に着いたまま、
      //   味方に阻まれ二歩半の内へ入れず六秒なにも変わらない）：曲がり角の四m 内で三秒近づけず、次の折れまで塀が無ければ次の折れへ進める（?k1224ca=0 で前）
      if (CA && nx && i < end && d < 4) {
        const c = target._ca || (target._ca = { i: -1, best: 1e9, t: 0 });
        if (c.i !== i) { c.i = i; c.best = d; c.t = rt.t; }
        else if (d < c.best - .3) { c.best = d; c.t = rt.t; }
        if (rt.t - c.t > 3 && !rt.army.wallBetween?.(p, -1, { x: nx[0], y: p.y, z: nx[1] })) { F[key] = ++i; continue; }
      } else if (target._ca) target._ca.i = -1;
    }
    const dx = x - prev[0], dz = z - prev[1];
    const l2 = dx * dx + dz * dz || 1;
    const along = ((p.x - prev[0]) * dx + (p.z - prev[1]) * dz) / l2;
    // 竹束に続いて既に通った直線の目印へ、後戻りさせない。折れを横切って省く事はしない。
    if (!closed && along >= 1 && Math.abs((p.x - prev[0]) * dz - (p.z - prev[1]) * dx) / Math.sqrt(l2) < 1.5) {
      F[key] = ++i; continue;
    }
    const t = Math.max(0, Math.min(1, along));
    const rx = prev[0] + dx * t, rz = prev[1] + dz * t;
    let safeWidth = returnWidth;
    // 土橋の縁は広場と同じ四メートルまで許すと、堀へ下りた後も門へ進めと案内してしまう。
    let onBr = null, onAl = 0;
    for (const bridge of BRIDGES) {
      const bx = bridge.b[0] - bridge.a[0], bz = bridge.b[1] - bridge.a[1], bl2 = bx * bx + bz * bz;
      const along = ((rx - bridge.a[0]) * bx + (rz - bridge.a[1]) * bz) / bl2;
      if (along >= 0 && along <= 1 && Math.abs((rx - bridge.a[0]) * bz - (rz - bridge.a[1]) * bx) / Math.sqrt(bl2) < .1) {
        safeWidth = Math.min(safeWidth, bridge.w / 2 - .5); onBr = bridge; onAl = along;
      }
    }
    target.gate = closed ? gate.struct : null;
    // 12/26 20:25 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1948 の 276秒・2014 の 249秒★★ 印『寄せ道の曲がり角』に着いて六秒：POSLOG で、角 (57,10) に着いて
    //   印が次の角 (17,10) へ進んだ次の秒、本人が斬り合いで角の東 (61,7) へ四m 戻ると、角の手前（along<0）なので『寄せ道へ戻る』が同じ角 (57,10) を指し直し、印が往復した）：
    //   通り過ぎた角の六m 内で塀を挟まず、角より手前に戻っただけなら、外れたと見ずに次の角を指したままにする（?k1226cb=0 で前）
    const backOfCorner = CB && !closed && along < 0 && Math.hypot(p.x - prev[0], p.z - prev[1]) < 6 &&
      !rt.army.wallBetween?.(p, -1, { x: prev[0], y: p.y, z: prev[1] });
    if (!backOfCorner && Math.hypot(p.x - rx, p.z - rz) > safeWidth) {
      target.x = rx; target.z = rz; target.gate = null; target.returning = true;
      // 12/26 20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1952 の 398秒★★ 2回：⑥で本丸の土橋の脇の空堀 (-33,−13)（土橋より三m 低い）に落ちた本人へ、
      //   『寄せ道へ戻る』が真上の土橋 (-33,−8) を指し、堀の壁に押し当たって八十秒・塀の裏の鉄砲に命110→24）：土橋の真横で三m 下にいる時は、
      //   近い方の土橋の端の外（端から二m 先・本人と同じ側）を指し、堀の底を歩いて縁へ上がらせる（?k1226mt=0 で前）
      if (MT && onBr && p.y < rt.world.heightAt(rx, rz) - 1.5) {
        const e = onAl < .5 ? onBr.a : onBr.b, o = onAl < .5 ? onBr.b : onBr.a;
        const ux = e[0] - o[0], uz = e[1] - o[1], ul = Math.hypot(ux, uz) || 1;
        const sx = p.x - rx, sz = p.z - rz;
        const qx = e[0] + ux / ul * 2 + sx, qz = e[1] + uz / ul * 2 + sz;
        if (rt.world.walkable(qx, qz) !== false) { target.x = qx; target.z = qz; } else { target.x = e[0]; target.z = e[1]; }
      }
    } else { target.x = x; target.z = z; }
    // 11/6 描いて遊んで：二の丸の門の脇の塀の外に押し出された主人公へ、塀の向こうの道の点を
    // 「味方と旗 20m」と示し続け、塀に突き当たって百八十秒動けず ⑥ に間に合わなかった。
    // 塀・柵が間にある時は、手前の通れる道の点（門・喰違いの角）まで戻して示す。
    if (rt.army.wallBetween && rt.army.wallBetween(p, -1, { x: target.x, y: p.y, z: target.z })) {
      for (let j = i - 1; j >= 1; j--) {
        const q = BOT_ROAD[j];
        // 今立つ点（門の真ん中など）は飛ばし、さらに手前の通れる角を探す。
        // ここで探索を止めると、塀の向こうを指したまま動けなくなる。
        if (Math.hypot(p.x - q[0], p.z - q[1]) < 3) continue;
        if (!rt.army.wallBetween(p, -1, { x: q[0], y: p.y, z: q[1] })) {
          target.x = q[0]; target.z = q[1]; target.gate = null; target.returning = true; break;
        }
      }
    }
    return target;
  }
  // 道を歩き終えた曲輪の中では城兵を退ける。広場の戦いを、古い角へ戻す案内で中断しない。
  // 切岸の外へ出た時だけ道へ戻す。曲輪へ入る前の喰違いは省かない。
  if (zone.test(p.x, p.z)) { target.gate = null; return null; }
  const last = BOT_ROAD[end];
  if (key === 'guideRoadI' && Math.hypot(p.x - last[0], p.z - last[1]) > returnWidth) {
    target.x = last[0]; target.z = last[1]; target.gate = null; target.returning = true;
    return target;
  }
  return null;
}

// 11/15 クラウドし：本丸を取った後、南の口（-58,23）や西の塀際（-76,-10）に立つと本丸の外と見なされ、
//   「寄せ道へ戻る」が二の丸の土橋 (-45,-8) を指して塀に阻まれ、act bot が百〜百五十秒立ち尽くした（⑤が二百〜五百秒）。
//   門のある東の縁を除き、本丸の縁から三m の内は本丸の内として主殿への印を出す。
const HON_EDGE = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]];
function inHonEdge(F, p) {
  const t = F.C.kuruwa.hon.test;
  return t(p.x, p.z) || p.x < -44 && HON_EDGE.some(([dx, dz]) => t(p.x + dx, p.z + dz));
}
takato_siege.guideMarker = (rt) => {
  const F = rt.flags;
  if (F.ending || rt.over) return null;
  if (F.tkRecovery) return 'tk-recover';
  // 味方が先に本丸を取っても、外にいる自分は土橋と門を通る。
  // 主殿を直接指すと、二の丸の塀へ突き当たってしまう。
  // 本丸の内では、城主が生きている間も主殿への印を使う。
  // 制圧時に消した「hon」を選ぶと、奥の間への案内が途切れる。
  // 11/21 持ち主（act bot 954〜1064秒：本丸が落ちた後、本丸の南の外 (-41,27) で「寄せ道へ戻る」(-41,-8) が空堀の向こうを指し、
  //   百十秒動けなかった。旗の印へ切り替わると南の口から旗へ歩けた）：本丸が落ちた後、旗から三十五m の内で塀が無く高さが揃えば旗を指す
  const pp = rt.player.u.pos, hp = F.honPost;
  if (F.honFell && (inHonEdge(F, pp) || hp && Math.hypot(pp.x - hp.x, pp.z - hp.z) < 35 && Math.abs(pp.y - hp.y) < 4 &&
      !rt.army.wallBetween(pp, -1, hp))) return 'rally';
  if (F.sallyOut || F.sallyUntil) return 'sally';
  const target = roadTarget(rt, 'guideRoadI', F.roadGuide);
  if (!target) return F.niFell ? 'hon' : F.sanFell ? 'ni' : 'san';
  // 遠い門の打ち場より、手前の折れを先に示す。門前に着いた時だけ掛矢へ切り替える。
  return target.gate && rt._gg?.cur === target.gate &&
    Math.hypot(rt.player.u.pos.x - target.x, rt.player.u.pos.z - target.z) < 4 ? '_gate' : 'oteRoad';
};
// 歩く向きはそのまま、体と画面は (x, z) へ向ける。前へ歩く時は何もしない。
function botWalkFacing(p, inp, x, z) {
  if (!inp.k.has('KeyW')) return;
  const u = p.u, walk = p.yaw, face = Math.atan2(x - u.pos.x, z - u.pos.z), turn = walk - face;
  if (Math.cos(turn) > 0.3) return;
  p.yaw = face; inp.k.delete('KeyW');
  if (Math.cos(turn) < -0.3) inp.k.add('KeyS');
  if (Math.sin(turn) > 0.3) inp.k.add('KeyA');
  else if (Math.sin(turn) < -0.3) inp.k.add('KeyD');
}
takato_siege.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  b.botFollowingTaba = false;
  if (!u.alive || F.ending) return;
  // 下知の前に単独で門へ走り込まず、味方と同じ寄せの合図を待つ。
  if (F.step < 1) {
    b.botFollowingTaba = true;
    inp.runHeld = false; inp.guardHold = false; inp.leftPressed = false;
    // 下知を待つ間も、門前の城兵が斬りかかって来たら向き直って受ける（棒立ちで斬られない）。
    const near = b.army.nearestEnemy(u, 4, (o) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3);
    if (near) {
      if (p.lock && p.lock !== near) inp.e.add('KeyQ');
      p.yaw = Math.atan2(near.pos.x - u.pos.x, near.pos.z - u.pos.z);
      patientStrike(p, inp, near, Math.hypot(near.pos.x - u.pos.x, near.pos.z - u.pos.z), true);
    }
    return;
  }
  // 大手の先手が竹束を運び、据えて撃ち合う間は、その陰から寄せる。
  // 構えだけでは鉄砲を防げない。目の前の城兵には従来どおり応戦する。
  // 先手が敵に向き直ると竹束も後ろへ回る。据え直しを待ち続けず、寄せの後は門の道順へ戻る。
  if (b.t - F.stepT < 30 && !F.gates.oteOuter.opened && F.gates.oteOuter.struct.alive &&
      !b.army.nearestEnemy(u, 4, (o) => !o.fleeing && !o.noTarget &&
        Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false))) {
    const it = F.TA && F.TA.items.find((it) => it.g === F.oteSpear);
    if (it && it.st !== 'free') {
      let tb = null, bd = Infinity;
      for (const t of it.tabas) {
        // 中央の切れ目の両脇の束から寄せの位置を読む。歩くのは道の芯のまま。
        if (Math.abs(t.z - OTE.z) > 4) continue;
        const d = Math.hypot(t.x - u.pos.x, t.z - u.pos.z);
        if (d < bd) { tb = t; bd = d; }
      }
      if (tb) {
        b.botFollowingTaba = true;
        inp.runHeld = false; inp.guardHold = false; inp.leftPressed = false;
        goTo(p, inp, tb.x - Math.sin(tb.rot) * 1.4, OTE.z, 0.5);
        // 竹束より前へ出た時は、門を向いたまま竹束の陰へ下がる（25秒の写真が味方の背と木ばかりにならないように）。
        botWalkFacing(p, inp, OTE.x - 20, OTE.z);
        return;
      }
    }
  }
  // 門の途中から曲輪の敵へ直進すると、喰違いの口を飛ばして壁際で撃たれ続ける。
  // 近い打ち手には応戦し、遠い敵を追うのは同じ曲輪へ入ってから。
  let here = null;
  if ((F.botRoadI ?? 1) > 7) {
    for (const k of F.botKuruwa) if (k.test(u.pos.x, u.pos.z)) { here = k; break; }
  }
  // 三の丸では先手の列から離れて城兵を追わない。敵の人数と寄せは変えない。
  let mate = null, mateDistance = 24;
  if (here) for (const o of b.army.units) {
    if (o === u || o.team !== u.team || !o.alive || o.fleeing || o.woundOut || o.rearWound ||
        o.noTarget || o.isStruct || o.downed || o.civ || o.farSim || o.group?.isRunner ||
        o.group?.hidden || o.group?.routed ||
        o.type === 'gun' || o.type === 'bow' || o.type === 'porter' ||
        Math.abs(o.pos.y - u.pos.y) >= 3 || !here.test(o.pos.x, o.pos.z)) continue;
    // 番所へ入った味方を、曲輪を確保する前の合流先にしない。
    if (!F.honFell && nakaFind(o.pos.x, o.pos.z)) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d < mateDistance && !b.army.wallBetween(u.pos, -1, o.pos)) { mate = o; mateDistance = d; }
  }
  // 近い敵の隙を突く間も、横から自分へ打ち込む兵を先に受ける。
  // この戦は性格の頭が構えを上書きしないため、ここで実際の打ち手へ向く。
  // 二の丸の乱戦では、近い侍の溜めより先に横の槍が届く。
  // 距離だけで構える相手を決めず、実際に刃が届くまでの時を比べる。
  let attacker = null, impact = Infinity, attackDistance = Infinity;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.team === u.team || o.isStruct || o.fleeing || o.woundOut || o.noTarget ||
        Math.abs(o.pos.y - u.pos.y) >= 3) continue;
    const swing = o.swing && !o.swing.done && o.swing.target === u;
    const charge = o.charging && o.target === u;
    if (!(o.atk && !o.atk.ranged && !o.atk.bow && o.atk.target === u) && !swing && !charge) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    // 柵を越して届く槍も受ける。通れない事と、武器が届く事は分ける。
    if (d > 8 || b.army.wallBetween(o.pos, -1, u.pos,
        (o.wpnKind || o.lookWeapon) === 'spear' && d <= o.reach + .3)) continue;
    const soon = charge ? 0 : swing ? Math.max(0, o.swing.dur * o.swing.at - o.swing.t) : o.atk.t;
    if (soon < impact || soon === impact && d < attackDistance) {
      attacker = o; impact = soon; attackDistance = d;
    }
  }
  // 11/18 K358（main の流しで寄せ道の曲がり角に立ったまま足軽に斬られ続け、突き1で倒れた）：上の判定で拾えない打ち手
  //   （竹束・柵越しに届く槍など）でも、二秒内に本人を実際に斬った者が四歩内にいれば、その者へ向き直って応戦する
  const lh = p.lastHit;
  if (!attacker && lh && !lh.ranged && b.t - lh.t < 2 && lh.source?.alive && lh.source.pos && lh.source.team !== u.team &&
      !lh.source.fleeing && Math.abs(lh.source.pos.y - u.pos.y) < 3 &&
      Math.hypot(lh.source.pos.x - u.pos.x, lh.source.pos.z - u.pos.z) < 4) attacker = lh.source;
  const e = attacker || b.army.nearestEnemy(u, 12, (o) => !o.isStruct && !o.fleeing && !o.woundOut && !o.noTarget && !o.invuln &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos, false) &&
    // 戸口の敵への応戦は残し、届かない室内の敵に誘われて列を離れない。
    // 11/6：本丸を取った後、二の丸の長屋の中の城兵に誘われ、外壁に詰まって主殿へ行けなかった。室内の敵を追うのは本丸の内だけ。
    ((F.honFell && F.C.kuruwa.hon.test(u.pos.x, u.pos.z)) || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) <= (p.weapon === 'sword' ? 1.6 : 2.5) ||
      !nakaFind(o.pos.x, o.pos.z)) &&
    // 城外では逃げる兵を坂へ追わない。道の外から実際に打つ兵には上の判定で応戦する。
    (here || (o.pos.x >= OTE.x && o.pos.x <= TW.wx(119) && Math.abs(o.pos.z - OTE.z) < 4)) &&
    (Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 4 ||
      (F.honFell && !F.keep.down && F.C.kuruwa.hon.test(u.pos.x, u.pos.z) &&
        F.C.kuruwa.hon.test(o.pos.x, o.pos.z) && (o === F.hana || F.lastGuards?.includes(o)) &&
        Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 8) ||
      ((F.sallyOut || F.sallyUntil) && sallyFoe(F, o) && o.pos.x >= OTE.x && Math.abs(o.pos.z - OTE.z) < 4) ||
      (here && mateDistance < 6 && here.test(o.pos.x, o.pos.z) &&
        Math.hypot(o.pos.x - mate.pos.x, o.pos.z - mate.pos.z) < 6)) &&
    // 主殿の柱や調度越しに見える守兵へ直進できなくても、戸口への道は歩き続ける。
    // 刃が届く相手と、実際にこちらを打つ相手への応戦は残す。
    (!F.honFell || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) <= (p.weapon === 'sword' ? 1.6 : 2.5) ||
      clearFoot(b, o.pos) && localClear(b.army, u.pos, o.pos, true)));
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 間合い外の城兵を待つ間に列から取り残されない。打ち込みと届く敵への応戦は続ける。
    if (!attacker && d > (p.weapon === 'sword' ? 1.6 : 2.5) && here && mate &&
        mateDistance > 5 && !F.honFell &&
        (mate.pos.x - u.pos.x) * (e.pos.x - u.pos.x) +
          (mate.pos.z - u.pos.z) * (e.pos.z - u.pos.z) <= 0 &&
        clearFoot(b, mate.pos) && localClear(b.army, u.pos, mate.pos, true)) {
      if (p.lock) inp.e.add('KeyQ');
      inp.leftPressed = false; inp.chargeHold = false;
      goTo(p, inp, mate.pos.x, mate.pos.z, 3);
      inp.runHeld = inp.k.has('KeyW');
      return;
    }
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 四歩以内の敵にも列の支えを確かめる。近いだけで追うと塀際へ誘い出される。
    // 退き先が見つからない深手・息切れでも、ここから追撃を再開しない。
    const reach = p.weapon === 'sword' ? 1.6 : 2.5;
    // 最後の守兵は八歩まで詰める。味方が離れた時、四歩外の近習を
    // 無視して城主の前で待つと、守兵を倒す決着条件を果たせない。
    const inHon = F.honFell && F.C.kuruwa.hon.test(u.pos.x, u.pos.z) &&
      F.C.kuruwa.hon.test(e.pos.x, e.pos.z) &&
      (d < 4 || !F.keep.down && (e === F.hana || F.lastGuards?.includes(e)) && d < 8);
    if (!attacker && d > reach && here && (inHon || mateDistance < 6) &&
        ((F.honFell && F.C.kuruwa.hon.test(u.pos.x, u.pos.z)) || !nakaFind(e.pos.x, e.pos.z)) &&
        here.test(e.pos.x, e.pos.z) && (inHon || Math.hypot(e.pos.x - mate.pos.x, e.pos.z - mate.pos.z) < 6) &&
        u.hp >= u.maxHp * .6 && p.sta >= p.maxSta * .35 && !(p.guardBroken > 0) &&
        clearFoot(b, e.pos) && localClear(b.army, u.pos, e.pos, true))
      goTo(p, inp, e.pos.x, e.pos.z, reach);
    // 長い振りかぶりを受け続けるだけでは、気力を失い反撃も出ない。
    // 別の打ち手がいない時だけ、普通の突きが先に届く隙を使う。
    let opening = true;
    for (const other of b.army.threats || []) {
      if (other === e || !other.alive || other.fleeing || other.woundOut || other.noTarget ||
          other.type === 'gun' || other.type === 'bow' || Math.abs(other.pos.y - u.pos.y) >= 3) continue;
      const gap = Math.hypot(other.pos.x - u.pos.x, other.pos.z - u.pos.z);
      if (gap < 8 && !b.army.wallBetween(other.pos, -1, u.pos,
          (other.wpnKind || other.lookWeapon) === 'spear' && gap <= other.reach + 0.3)) {
        opening = false; break;
      }
    }
    patientStrike(p, inp, e, d, opening);
    return;
  }
  inp.guardHold = false;
  if (F.tkRecovery) {
    goTo(p, inp, F.tkRecovery.x, F.tkRecovery.z, .5);
    inp.runHeld = false; inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false;
    return;
  }
  // 出撃を受ける下知の間は、門や遠い城兵へ進まず味方の槍の列へ戻る。
  // 目の前の打ち手への応戦は上で済ませる。退く城兵を追って列から離れない。
  if (F.sallyOut || F.sallyUntil) {
    const receiver = sallyReceiver(b);
    const distance = Math.hypot(receiver.x - u.pos.x, receiver.z - u.pos.z);
    b.botFollowingTaba = true;
    inp.runHeld = false; inp.leftPressed = false; inp.chargeHold = false;
    if (receiver && distance > 3) {
      goTo(p, inp, receiver.x, receiver.z, 2);
      // 11/2 写真（25秒）：列へ戻る間に打って出た城兵へ背を向け、画面が味方の背と木ばかりになっていた。
      //   出撃の兵を向いたまま、横・後ろへ歩いて列へ戻る（教えの「敵を向いて退け」と同じ）。
      const foe = b.army.nearestEnemy(u, 20, (o) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3);
      if (foe) botWalkFacing(p, inp, foe.pos.x, foe.pos.z);
    }
    return;
  }
  // 近い打ち手がいない時に先手へ戻る。三の丸の奥へ一人で進み直さない。
  if (here && mate && mateDistance > 5 && !F.honFell) {
    goTo(p, inp, mate.pos.x, mate.pos.z, 3);
    inp.runHeld = false; inp.leftPressed = false; inp.chargeHold = false;
    return;
  }
  if (F.honFell && F.C.kuruwa.hon.test(u.pos.x, u.pos.z)) {
    const rally = F.keepFell || F.keep.down;
    const target = rally ? F.honPost : F.keep.guide();
    // 主殿の道案内は曲がり角の六十五センチ以内で次へ進む。
    // 一・五メートル手前で止めると、戸口や奥の間の途中で永久に待ってしまう。
    goTo(p, inp, target.x, target.z, rally ? 1.5 : .35);
    return;
  }
  // 本丸の縁や南の口で旗が見えている時は、人への案内と同じく旗へ入る。
  // 道順へ戻すと、すでに通った土橋を塀越しに指して立ち往生する。
  if (F.honFell && takato_siege.guideMarker(b) === 'rally' &&
      Math.abs(u.pos.y - F.honPost.y) < 3 && !b.army.wallBetween(u.pos, -1, F.honPost)) {
    goTo(p, inp, F.honPost.x, F.honPost.z, 1.5);
    return;
  }
  // 本丸を味方が先に取っても、案内と同じ道順で土橋と喰違いを通る。
  // 横座標だけで西の点へ向けると、二の丸の西端（−17,−13）から柵を横切ろうとして止まる。
  // 道外では道の上へ戻し、壁を挟む時は手前の折れへ戻す。時刻だけで次の折れへ飛ばさない。
  const target = roadTarget(b, 'botRoadI', F.botRoadTarget);
  // 閉じた門へ一人で先に着くと、櫓と塀の上から撃たれ続ける。味方の衆が門へ寄るまで、その列の中で待つ。
  // 開いた口の先に城兵が固まっている時（二の丸の備えなど）も同じ。味方の槍が先に入るまで、列の中で待つ。
  let foes = 0;
  if (target && !target.gate) for (const o of b.army.units) {
    if (!o.alive || o.team === u.team || o.fleeing || o.downed || o.woundOut || o.rearWound || o.noTarget || o.isStruct || o.group?.hidden || o.group?.routed || Math.abs(o.pos.y - u.pos.y) > 3) continue;
    if (Math.hypot(o.pos.x - target.x, o.pos.z - target.z) < 12 && ++foes >= 3) break;
  }
  // 深手でも待つ時の上限を通す。ここで戻ると、味方が尽きた後も同じ場所で止まり続ける。
  if (target?.gate || foes >= 3) {
    let near = 0, mate = null, md = Infinity;
    for (const o of b.army.units) {
      if (!o.alive || o.team !== u.team || o === u || o.fleeing || o.downed || o.woundOut || o.rearWound || o.noTarget || o.isStruct || o.group?.hidden || o.group?.routed || o.group?.isRunner || o.type === 'porter') continue;
      if (Math.abs(o.pos.y - u.pos.y) > 3) continue;
      if (!F.honFell && nakaFind(o.pos.x, o.pos.z)) continue;
      if (Math.hypot(o.pos.x - target.x, o.pos.z - target.z) < 10) near++;
      const g = o.group;
      if (g === F.oteSpear.real || g === F.reserve.real || !target.gate && o.type !== 'gun' && o.type !== 'bow') {
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < md) { md = d; mate = o; }
      }
    }
    // 味方を待つのは一つの的につき二十秒まで（味方が減ると、門の前で待ち続けて戦が止まる）。
    const waitKey = target.gate || Math.round(target.x / 8) + ',' + Math.round(target.z / 8);
    if (F.botWaitFor !== waitKey) { F.botWaitFor = waitKey; F.botWaitT = b.t; }
    if (b.t - F.botWaitT < 20 && near < (target.gate ? 3 : u.hp < u.maxHp * 0.6 ? 5 : 3) &&
        (foes >= 3 && u.hp < u.maxHp * 0.35 || mate && Math.hypot(mate.pos.x - target.x, mate.pos.z - target.z) > 6)) {
      if (mate && md > 3) goTo(p, inp, mate.pos.x, mate.pos.z, 2);
      return;
    }
  }
  // 11/13 MB係四：⑤で二の丸の空堀の脇（−7,12）から道の点（−41,−8）へ真っすぐ押し続け、切岸に阻まれて八百秒動けなかった（act bot）。
  //   六秒同じ所に留まったら、近い順に道の点を一つずつ四秒ずつ試して道へ乗り直す。
  if (target && !(target.gate && Math.hypot(u.pos.x - target.x, u.pos.z - target.z) < 2.5)) {   // 門を掛矢で叩く間は動かさない
    // 11/14 MB係四：「寄せ道へ戻る」の印の四〜七歩手前で塀に阻まれ、二歩の升目を行き来して数え直し、五百秒動けなかった（act bot 4回中2回）。
    //   升目を四歩にし、詰まったら一度は道探し（mountainWay）で回り込む
    const cell = Math.round(u.pos.x / 4) + ',' + Math.round(u.pos.z / 4);
    if (F.botRoadCell !== cell) { F.botRoadCell = cell; F.botRoadCellT = b.t; F.botRoadTry = 0; }
    if (F.botRoadAlt && b.t < F.botRoadAlt.until) {
      const foot = F._botFoot || (F._botFoot = { id: 0, group: null, pos: { x: 0, y: 0, z: 0 } });   // 本人のままでは道探しが素通しを返す
      foot.pos.x = u.pos.x; foot.pos.y = u.pos.y; foot.pos.z = u.pos.z;
      const w = F.botRoadAlt.way ? mountainWay(b.army, foot, F.botRoadAlt.way, true) : null;
      goTo(p, inp, w ? w.x : F.botRoadAlt.pt[0], w ? w.z : F.botRoadAlt.pt[1], 1); return;
    }
    if (b.t - F.botRoadCellT > 6 && F.botRoadTry % 2 === 0) {
      F.botRoadTry++; F.botRoadCellT = b.t;
      F.botRoadAlt = { pt: [target.x, target.z], way: { x: target.x, z: target.z }, until: b.t + 5 };
      return;
    }
    if (b.t - F.botRoadCellT > 6) {
      const order = BOT_ROAD.map((q) => [q, Math.hypot(q[0] - u.pos.x, q[1] - u.pos.z)]).filter(([, d]) => d > 2.5).sort((m, n) => m[1] - n[1]);
      const pt = order[(F.botRoadTry++) % Math.min(4, order.length)]?.[0];
      F.botRoadCellT = b.t;
      if (pt) { F.botRoadAlt = { pt, until: b.t + 4 }; goTo(p, inp, pt[0], pt[1], 1); return; }
    }
  }
  if (target) {
    const { x, z, gate: t } = target;
    goTo(p, inp, x, z, 0.6);
    if (t && Math.hypot(u.pos.x - x, u.pos.z - z) < 1) {
      const mx = (t.seg[0] + t.seg[2]) / 2, mz = (t.seg[1] + t.seg[3]) / 2;
      p.yaw = Math.atan2(mx - u.pos.x, mz - u.pos.z);
      // 槍の空振りを重ねず、画面で案内している掛矢を使う。
      // 門前へ歩き続けないので、柱への挟まりと突きの連続音も防ぐ。
      inp.k.delete('KeyW'); inp.leftPressed = false; inp.chargeHold = false;
      const it = b.nearestInteract();
      if (it?.id === '_gram' && b._gg?.cur === t) inp.k.add('KeyE');
    }
  }
};

// 11/18 K358（cloud-30 の見回り「十分で本人の討ち取り4・味方87」）：寄せ手の味方が先に城兵を討ち、本人の前に敵が来なかった。
//   本人の十八歩の内で味方と斬り合う城兵を、二秒ごとに二人まで本人へ向ける（本人を狙う者は三人まで。台本の打って出・本丸の守りは今のまま）
{
  const up = takato_siege.update;
  takato_siege.update = function (rt, dt) {
    up.call(this, rt, dt);
    const F = rt.flags, me = rt.player?.u;
    if (!me?.alive || F.ending || rt.over || rt.G?.lord) return;
    if ((F.tkDrawT = (F.tkDrawT || 0) - dt) > 0) return;
    F.tkDrawT = 2;
    // 11/18 K358（act bot 526秒：西の搦手の備えの弓二人が本人の3m先で六秒なにもしなかった）：同じ高さで本人の四歩の内に寄られた射手は脇差を抜いて斬り合う
    for (const u of F.hodoinSpear?.real?.units || []) {
      if (!u.alive || u.fleeing || u.sidearm || (u.type !== 'bow' && u.type !== 'gun')) continue;
      if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 4 || Math.abs(u.pos.y - me.pos.y) > 1.2) continue;
      u.perch = null; rt.army.drawSidearm(u); u.target = me; u.aiT = Math.min(u.aiT || 0, 0.3);
    }
    // 11/18 クラウドす（act bot 443秒：三の丸の備えの足軽が塀の向こう24m の本人を狙ったまま (-41,22) で二十秒動かなかった）：
    //   本人を狙う槍・刀の城兵が十歩より遠く、間に塀があって二秒前から動いていなければ、狙いを外して近くの寄せ手と組ませ直す
    for (const o of rt.army.units) {
      if (!o.alive || o.team === me.team || o.target !== me || o.isStruct || o.fleeing || o.perch || o.climb || o.type === 'bow' || o.type === 'gun') { if (o) o._tkWp = null; continue; }
      const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z), w = o._tkWp;
      o._tkWp = { x: o.pos.x, z: o.pos.z };
      if (d < 10 || !w || Math.hypot(o.pos.x - w.x, o.pos.z - w.z) > 0.5 || !rt.army.wallBetween(me.pos, -1, o.pos)) continue;
      o.target = null; o.atk = null; o.moveTo = null; o.aiT = Math.min(o.aiT || 0, 0.2); o._tkWp = null;
    }
    // 大手の後続も、塀越しの遠い敵を狙ったまま動けない時は狙い直す。
    for (const o of rt.army.units) {
      const t = o.target || o.atk?.target || o.group?.focus;
      if (!o.alive || o.team !== me.team || o.isPlayer || o.fleeing || o.perch || o.climb || o.type === 'bow' || o.type === 'gun' || !t?.alive || !t.pos || t.isStruct || t.team === o.team) { o._tkOteStuck = null; continue; }
      const w = o._tkOteStuck || (o._tkOteStuck = { x: o.pos.x, z: o.pos.z });
      const still = Math.hypot(o.pos.x - w.x, o.pos.z - w.z) < 0.5;
      w.x = o.pos.x; w.z = o.pos.z;
      if (still && Math.hypot(o.pos.x - t.pos.x, o.pos.z - t.pos.z) > 10 && rt.army.wallBetween(o.pos, -1, t.pos)) {
        o.target = null; o.atk = null; o.moveTo = null; o.aiT = 0;
        if (o.group?.focus === t) o.group.focus = null;
      }
    }
    // 11/18 K358（act bot 461秒：三の丸を取った後、大手門の外 (80,-15) に残った諏訪の備えの九人が、塀の内の退き道へ向かったまま一点に重なり二十秒止まった）：
    //   三の丸を取った後、門の外（x 75 より東）で十五秒動けない三の丸の城兵は、取り残された者として東の山へ散って逃げる
    if (F.sanFell) for (const b of [F.sanSpear, F.sanGun]) for (const u of b?.real?.units || []) {
      if (!u.alive || u.fleeing || u.perch || u.name || u.pos.x < 75) continue;
      // 11/29 クラウド 高遠の一時間の持ち主（act bot --mobile 297秒 倒れ：④の241秒に三の丸が落ちた後も、門の外に残った諏訪の足軽が
      //   大手の外 (78〜92,−4〜8) で味方の後ろへ退く本人を五十秒追い、槍14を重ねて倒した）：三の丸が落ちて二十秒たっても門の外にいる
      //   名の無い三の丸の城兵は、動いていても城を失った者として散り逃げる（人は足さない・消さない）
      const cut = rt.t - (F.sanT ?? rt.t) > 20;
      const q = u.tkCut || (u.tkCut = { x: u.pos.x, z: u.pos.z, t: rt.t });
      if (!cut && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > 1.5) { q.x = u.pos.x; q.z = u.pos.z; q.t = rt.t; continue; }
      if (!cut && rt.t - q.t < 15) continue;
      u.fleeing = true; u.fleeT = rt.t; u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
    }
    // 11/18 04:50 持ち主（act bot 541秒：三の丸の備え（諏訪）の侍が本丸の外 (-38,-3) で塀の向こうの行き先へ move のまま／504秒：二の丸の備え（小山田）の
    //   足軽が的を持ったまま、ともに二十秒動かない）：曲輪を取られた後、門の内（x 75 より西）で十五秒動けない備えの槍・刀の城兵は、塀の無い二十五歩内の
    //   寄せ手（本人の外）と斬り合わせる（鉄砲・弓も向けると本人が撃たれて倒れた）。相手がいなければ退く（人は足さない・消さない）
    // 11/18 16:45 クラウド持ち主（act bot 360秒★★ 3回：諏訪の侍が本丸門の前 (-41,-11) で、塀の向こう六十m 先の団忠正の手を的（atk）に持ったまま止まり、上の見直しに入らなかった）：
    //   的が六m より遠い打ちかかり（atk）は止まりとして見直す
    for (const [fell, bs] of [[F.sanFell, [F.sanSpear, F.sanGun]], [F.niFell, [F.niSpear, F.hodoinSpear]]]) {
      if (!fell) continue;
      for (const b of bs) for (const u of b?.real?.units || []) {
        // 11/19 06:45 持ち主（act bot 234秒★★ 4回：三の丸を取られた後、将の諏訪勝右衛門本人が二の丸 (17,-18) で塀の向こう三十六m の団忠正の手へ
        //   attack のまま二十秒立った＝名のある者はこの見直しから外れていた）：名のある将も見直す。相手がいなければ逃がさず本丸の縁へ退かせる
        if (!u.alive || u.fleeing || u.perch || u.woundOut || u.pos.x >= 75 || (u.atk && !(u.atk.target?.pos && Math.hypot(u.atk.target.pos.x - u.pos.x, u.atk.target.pos.z - u.pos.z) > 6)) || u.swing || u.type === 'gun' || u.type === 'bow') continue;
        const q = u.tkIn || (u.tkIn = { x: u.pos.x, z: u.pos.z, t: rt.t });
        if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > 1.5) { q.x = u.pos.x; q.z = u.pos.z; q.t = rt.t; continue; }
        if (rt.t - q.t < 15) continue;
        q.t = rt.t;
        let foe = null, fd = 25;
        for (const a of rt.army.units) {
          if (!a.alive || a === me || a.team === u.team || a.isStruct || a.fleeing || a.woundOut || a.civ || Math.abs(a.pos.y - u.pos.y) > 2.5) continue;
          const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z);
          if (d < fd && !rt.army.wallBetween(u.pos, u.team, a.pos)) { fd = d; foe = a; }
        }
        if (foe) { u.target = foe; u.moveTo = null; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.2); }
        else if (u.name) { u.target = null; u.atk = null; u.moveTo = { x: -44 - Math.random() * 3, z: -9 + Math.random() * 3 }; u.aiT = 4; }
        else { u.fleeing = true; u.fleeT = rt.t; u.target = null; u.atk = null; u.aiT = 0; }
      }
    }
    // 11/21 持ち主（act bot 2回続けて⑥で刻限：本丸が搦手から落ちた後も、本人は二の丸 (-7,-18)・(-17,-37) で残る城兵と
    //   四百秒斬り合い続け、旗の下へ歩けなかった）：本丸が落ちて三十秒、本丸の外で本人の三十m 内にいる城兵は、
    //   城が落ちたと知って散り逃げる（本丸の内の守りと塀の上の者はそのまま。人は足さない・消さない）
    if (F.honFell && rt.t - (F.honT ?? rt.t) > 30 && me?.alive && !inHonEdge(F, me.pos)) {
      for (const u of rt.army.units) {
        if (!u.alive || u.team === me.team || u.isStruct || u.fleeing || u.perch || u.climb || u.civ) continue;
        if (Math.abs(u.pos.x - me.pos.x) > 30 || Math.abs(u.pos.z - me.pos.z) > 30 || F.C.kuruwa.hon.test(u.pos.x, u.pos.z)) continue;
        if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 30) continue;
        u.fleeing = true; u.fleeT = rt.t; u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
      }
    }
    // 11/18 K358（司令塔：味方の組が駆け寄る）：打って出た城兵と斬り合う間（三の丸を取るまで）、本人が三人以上に囲まれたら、
    //   四十歩の内の寄せ手の味方（斬り合っていない者）を八人まで本人の脇へ駆け寄らせる
    // 11/18 追い（main の流しで退く途中に打って出た足軽に背から突かれ続けて倒れた）：命が六割を切って二秒内に斬られた時も駆け寄らせる
    const lhP = rt.player?.lastHit;
    // 11/18 司令塔（高遠は 3/3 が線。深手で退く途中に三の丸・二の丸の備えに削られて倒れる）：命が二割を切ったら、
    //   三十歩の内の寄せ手の味方（弓・鉄砲を除く）を六人まで、本人と一番近い打ち手の間（本人から二歩、敵の側）へ割り込ませ、
    //   その打ち手を相手にさせる（本能寺の小姓衆の受けと同じ作り。受ける傷の値と敵の数は変えない）
    if (me.hp < me.maxHp * 0.45 && (F.tkGuardT = (F.tkGuardT || 0) - 2) <= 0) {
      F.tkGuardT = 1;
      let foe = null, fd = 9;
      for (const o of rt.army.units) {
        if (!o?.alive || !o.pos || o.team === me.team || o.isStruct || o.fleeing || o.woundOut || o.civ || Math.abs(o.pos.y - me.pos.y) > 2.5) continue;
        if (!(o.target === me || o.atk?.target === me || o.swing?.target === me)) continue;
        const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
        if (d < fd) { fd = d; foe = o; }
      }
      if (foe) {
        const k = 2 / Math.max(fd, 0.5), gx = me.pos.x + (foe.pos.x - me.pos.x) * k, gz = me.pos.z + (foe.pos.z - me.pos.z) * k;
        let sent = 0;
        for (const o of rt.army.units) {
          if (sent >= 6) break;
          if (!o?.alive || !o.pos || o.team !== me.team || o === me || o.isStruct || o.fleeing || o.woundOut || o.civ || o.type === 'gun' || o.type === 'bow') continue;
          const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
          if (d > 30 || Math.abs(o.pos.y - me.pos.y) > 2.5) continue;
          o.moveTo = { x: gx + (Math.random() - 0.5) * 2, z: gz + (Math.random() - 0.5) * 2 }; o.target = foe; o.aiT = Math.min(o.aiT || 0, 0.3); sent++;
        }
        if (foe.target === me && sent >= 2) { const g = rt.army.units.find((o) => o?.alive && o.team === me.team && o !== me && o.target === foe && Math.hypot(o.pos.x - foe.pos.x, o.pos.z - foe.pos.z) < 4); if (g) { foe.target = g; foe.aiT = Math.min(foe.aiT || 0, 0.3); } }
      }
    }
    // 11/18 毎時の持ち主（三回に一回、二の丸の門の内で退く三の丸の備えと二の丸の備えに挟まれ倒れた）：二の丸を取るまで続ける
    // 11/18 夜50-09（act bot 387・477秒：⑤本丸門の前で門を打つ間に本丸の仁科盛信の衆と旗本に削られ倒れた）：本丸を取るまで続ける
    if (!F.honFell && (me.mobbed || (me.hp < me.maxHp * 0.6 && lhP && !lhP.ranged && rt.t - lhP.t < 2))) {
      let sent = 0;
      for (const o of rt.army?.units || []) {
        if (sent >= 8) break;
        if (!o?.alive || !o.pos || o.team !== me.team || o === me || o.isStruct || o.fleeing || o.woundOut || o.civ || o.type === 'gun' || o.type === 'bow') continue;
        if (o.atk && o.target?.alive && o.target.pos && Math.hypot(o.target.pos.x - o.pos.x, o.target.pos.z - o.pos.z) < 3) continue;
        const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
        if (d < 6 || d > 40) continue;
        o.target = null; o.moveTo = { x: me.pos.x + (Math.random() - 0.5) * 5, z: me.pos.z + (Math.random() - 0.5) * 5 }; o.aiT = Math.min(o.aiT || 0, 0.4); sent++;
      }
    }
    // 11/18 K358（K360⑦ の強さのまま・司令塔）：本人の組（槍の十六人）が遠い敵へ散り、本人が一人で曲輪に入って囲まれた。
    //   十二歩より離れた組の者は、斬り合いの最中でなければ本人の脇へ戻る（組を本人のそばに残す）
    for (const g of rt.squadGroups || []) for (const u of g.units || []) {
      if (!u?.alive || !u.pos || u.fleeing || u.woundOut) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (d < 12 || (u.atk && u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3)) continue;
      u.target = null; u.atk = null; u.moveTo = { x: me.pos.x + (Math.random() - 0.5) * 4, z: me.pos.z + (Math.random() - 0.5) * 4 }; u.aiT = Math.min(u.aiT || 0, 0.4);
    }
    // 11/18 01:50 毎時の持ち主（act bot 3回に2回、③三の丸で諏訪の備えに四方から足軽の槍（一突き14）を受け 220秒で倒れた）：
    //   命が半分を切って囲まれた時は、本人を狙う城兵のうち近い二人だけを残し、ほかは八歩内の味方（組・寄せ手）と組み合わせる（受ける傷の倍率は変えない）
    // 11/18 02:00 追い（act bot 429秒：二の丸で命18から退く印へ退く間に旗本の侍に追われ倒れた）：命が三割半を切ったら囲まれていなくても、残すのは一番近い一人だけ
    const lowHp = me.hp < me.maxHp * 0.35;
    // 11/21 クラウド高遠の持ち主（act bot 195秒：大手門の口 (82,1) で囲まれ、退く印が五m 先にあるのに本人が四十秒一歩も動けず命110から倒れた）：
    //   囲まれて命六割を切り、本人が五秒で六十cm も動けていなければ、三m 内で本人を狙う城兵は二秒だけ三歩退いて抜ける間を空ける（八秒に一度・傷の値と敵の数は変えない）
    {
      const sp = me._tkStuckP || (me._tkStuckP = { x: me.pos.x, z: me.pos.z, t: rt.t });
      if (Math.hypot(me.pos.x - sp.x, me.pos.z - sp.z) > 0.6) { sp.x = me.pos.x; sp.z = me.pos.z; sp.t = rt.t; }
      else if (rt.t - sp.t > 5 && me.mobbed && me.hp < me.maxHp * 0.6 && !(F.tkUnwedgeT > rt.t - 8)) {
        F.tkUnwedgeT = rt.t; sp.t = rt.t;
        for (const o of rt.army.units) {
          if (!o.alive || o.team === me.team || o.target !== me || o.isStruct || o.fleeing || o.woundOut || (o.name && /仁科|はな/.test(o.name))) continue;
          const ax = o.pos.x - me.pos.x, az = o.pos.z - me.pos.z, al = Math.hypot(ax, az) || 1;
          if (al > 3) continue;
          o._tkBackT = rt.t; o.target = null; o.atk = null; o.swing = null;
          o.moveTo = { x: o.pos.x + ax / al * 3, z: o.pos.z + az / al * 3 }; o.aiT = 2;
        }
      }
    }
    if (me.hp < me.maxHp * 0.5 && (me.mobbed || lowHp)) {
      const on = [];
      for (const o of rt.army.units) {
        if (!o.alive || o.team === me.team || o.target !== me || o.isStruct || o.fleeing || o.woundOut) continue;
        const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
        if (d < 7) on.push([d, o]);
      }
      on.sort((a, b) => a[0] - b[0]);
      // 11/18 15:55 持ち主（act bot 303秒：二の丸の土橋 (17,10) で命40から退く本人を、残した一人の侍（二の丸の備え・一太刀17）が打ち続けて倒した）：
      //   命が三割半を切ったら、残す一人も八歩内に味方がいればその味方と組ませる（味方がいなければ残す。受ける傷の値は変えない）
      // 11/19 cloud-05（act bot 223秒：二の丸の土橋で囲まれ、残した二人の足軽（一突き14）に命59から9秒で討たれた）：囲まれて半分を切ったら残すのは一番近い一人
      for (const [, o] of on.slice(lowHp ? 0 : me.mobbed ? 1 : 2)) {
        // 11/18 04:55 持ち主（act bot 214秒：③の終わりに諏訪勝右衛門その人が、囲まれて命四割の本人へ二度打ち込み倒れた）：
        //   囲まれた時は、名のある将も近い二人の外なら味方と組ませる（盛信・はなは外さない）
        if (o.name && (/仁科|はな/.test(o.name) || !me.mobbed)) continue;
        let mate = null, md = 8;
        for (const a of rt.army.units) {
          if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
          const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
          if (d < md) { md = d; mate = a; }
        }
        // 11/18 17:58 クラウド持ち主（act bot 451秒：本丸門を一人で打つ本人が命四割から、後ろの仁科の衆の足軽に三度突かれ倒れた。八歩内に味方なし）：
        //   命が三割半を切って組ませる味方がいない時は、その城兵は六秒に一度、二秒だけ三歩退いて本人に退く間を残す（傷の値と敵の数は変えない）
        if (!mate) {
          if (lowHp && !(o._tkBackT > rt.t - 6)) {
            o._tkBackT = rt.t;
            const ax = o.pos.x - me.pos.x, az = o.pos.z - me.pos.z, al = Math.hypot(ax, az) || 1;
            o.target = null; o.atk = null; o.moveTo = { x: o.pos.x + ax / al * 3, z: o.pos.z + az / al * 3 }; o.aiT = 2;
          }
          continue;
        }
        o.target = mate; o.atk = null; o.aiT = Math.min(o.aiT || 0, 0.3);
        if (!(mate.atk && mate.target?.alive)) { mate.target = o; mate.aiT = Math.min(mate.aiT || 0, 0.3); }
      }
    }
    // 11/18 05:40 持ち主（act bot 257秒：命22で退く印へ北へ退く本人を、二の丸の備えの将（小山田）と侍が三十m 追って討った。282秒にも同じ形）：
    //   命が三割半を切ったら、本人を狙って自分の備えの持ち場から十四mより離れて追う城兵は、追いをやめて持ち場へ戻る
    //   （城兵は曲輪を守る兵。受ける傷の値と敵の数は変えない。盛信・はなは外さない）
    // 11/19 cloud-05（act bot 433秒：命48で退く印 (63,10) へ東へ退く本人を、二の丸の備え（小山田）の侍が持ち場から四十m 離れて付いて来て、三割半を切る前に討った）：
    //   命が半分を切って退く印へ下がっている間も、同じく持ち場から十四mより離れた追いをやめさせる
    if (lowHp || (me.hp < me.maxHp * 0.5 && F.retreatTo)) {
      for (const o of rt.army.units) {
        if (!o.alive || o.team === me.team || o.isStruct || o.fleeing || o.woundOut) continue;
        if (!(o.target === me || o.atk?.target === me)) continue;
        if (o.name && /仁科|はな/.test(o.name)) continue;
        const an = o.group?.anchor;
        if (!an || Math.hypot(o.pos.x - an.x, o.pos.z - an.z) < 14) continue;
        o.target = null; o.atk = null; o.moveTo = { x: an.x + (Math.random() - 0.5) * 4, z: an.z + (Math.random() - 0.5) * 4 }; o.aiT = 2.5;
      }
    }
    // 11/18 05:58 持ち主（act bot 416秒：本丸門を打つ本人が、門の内の本丸の仁科の衆に足軽の槍（一突き14）で突かれ続け命77から倒れた。味方の備えは一人ずつ）：
    //   本丸門がまだ開かず命が六割を切った時、本人の四m 内で本人を狙う本丸の衆は、近い味方へ向け直す（いなければ二秒退く）。受ける傷の値と敵の数は変えない
    // 11/19 cloud-05（司令塔：本丸の段の手応え。act bot「8分で5人」・本丸の段は掛矢で門を打つ間が長く討ち取り0〜1）：
    //   本人が本丸門（一の門）の十m 内にいる間、門脇のくぐり戸から仁科の衆の小勢（侍一・足軽三）が斬って出る（数で押さず、本人の周りで斬り合いを起こす）。
    //   三十五秒に一度・三度まで・前の小勢が残る間は出さない・本人の命が半分を切っていれば出さない。命四割五分を切ったら小勢は門の内へ引く。受ける傷の値は変えない
    if (F.niFell && !F.honFell && me.alive && !F.ending) {
      const gt = F.gates.honOuter, st = gt?.struct;
      if (st?.seg) {
        const gx = (st.seg[0] + st.seg[2]) / 2, gz = (st.seg[1] + st.seg[3]) / 2;
        const live = (F.kgSortie?.units || []).filter((o) => o.alive && !o.fleeing);
        if (me.hp < me.maxHp * 0.45) for (const o of live) { if (o.target === me || o.atk?.target === me) { o.target = null; o.atk = null; } o._tkNoMeT = rt.t + 6; o.moveTo = { x: gx, z: gz }; o.aiT = 2.5; }
        else if (!gt.breached && !gt.opened && !live.length && (F.kgSortieN || 0) < 3 && rt.t >= (F.kgSortieT || 0) && me.hp >= me.maxHp * 0.5 && Math.hypot(me.pos.x - gx, me.pos.z - gz) < 10) {
          F.kgSortieN = (F.kgSortieN || 0) + 1; F.kgSortieT = rt.t + 35;
          const dx = me.pos.x - gx, dz = me.pos.z - gz, dl = Math.hypot(dx, dz) || 1;
          const at = { x: gx + dx / dl * 2.2 + dz / dl * 3, z: gz + dz / dl * 2.2 - dx / dl * 3 };
          F.kgSortie = enemyGroup(rt, { name: 'くぐり戸から出た仁科の衆', faction: 'takeda', anchor: at, facing: Math.atan2(dx, dz), width: 3, order: 'attack', aggro: 12, seekRange: 14, morale: 85, noRout: false },
            [{ type: 'samurai', n: 1, o: { armor: TAKEDA.armor } }, { type: 'ashigaru', n: 3, o: { armor: TAKEDA.armor } }]);
          for (const o of F.kgSortie.units) { o.target = me; o.aiT = 0.5; }
          rt.bark('門脇のくぐり戸から城兵が斬って出た！', true);
        }
      }
    }
    // 11/19 持ち主（act bot 556〜596秒：本丸への土橋 (-41,-8) で仁科盛信の旗本の侍に一太刀26ずつ削られ、命110から倒れた）：旗本の侍も同じく向け直す
    // 11/19 03:40 持ち主（act bot 430秒：本丸の衆十四人が本人を追って塀際の一点 (-42,1) に重なって止まり、命六割を切って向け直した足軽が二、三秒でまた本人を背から突いた）：
    //   ①塀の向こうの本人を追う本丸の衆は追わず、備えの持ち場へ二歩ずつ散って戻る ②命六割を切って向け直した者は六秒のあいだ本人を狙い直さない（受ける傷の値と敵の数は変えない）
    if (F.niFell && !F.honFell && F.honGuard?.real) {
      const g = F.honGuard.real, an = g.anchor || F.honGuard.pos;
      const us = [...g.units, ...(F.keep?.guard?.units || []), ...(F.kgSortie?.units || [])];
      for (let i = 0; i < us.length; i++) {
        const o = us[i];
        if (!o.alive || !o.pos || !(o.target === me || o.atk?.target === me)) continue;
        if (g.units.includes(o) && an && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) > 1.5 && rt.army.wallBetween(o.pos, -1, me.pos)) {
          o.target = null; o.atk = null; o._tkNoMeT = rt.t + 4;
          o.moveTo = { x: an.x - Math.floor(i / 5) * 1.8, z: an.z + (i % 5 - 2) * 1.8 }; o.aiT = 2.5;
        }
      }
    }
    // 11/19 03:50 持ち主（act bot 487秒：本丸が落ちた後、主殿へ向かう本人を仁科盛信の旗本の侍が背から一太刀26で削り倒した）：本丸が落ちた後も城主が果てるまで向け直す
    // 11/19 04:40 持ち主（act bot 483〜505秒：本丸門の脇 (-42,-5) で台所の若衆の侍に一太刀17ずつ、命91から35まで二十秒余り削られ、くぐり戸の衆に止めを刺され倒れた）：
    //   台所の若衆・くぐり戸から出た衆も同じく向け直す（受ける傷の値と敵の数は変えない）
    if (F.niFell && (!F.honFell || !F.keep?.down) && me.hp < me.maxHp * 0.6 && F.honGuard?.real) {
      for (const o of [...F.honGuard.real.units, ...(F.keep?.guard?.units || []), ...(F.keep?.kin || []).flatMap((g) => g?.units || []), ...(F.youths?.units || []), ...(F.kgSortie?.units || [])]) {
        if (!o.alive || !(o.target === me || o.atk?.target === me)) continue;
        if (Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) > 6) continue;
        o._tkNoMeT = rt.t + 6;
        let mate = null, md = 6;
        for (const a of rt.army.units) {
          if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
          const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
          if (d < md) { md = d; mate = a; }
        }
        o.atk = null; o.target = mate; o.aiT = mate ? 0.3 : 2;
        // 11/18 16:00 持ち主（act bot 512秒：本丸門の前で味方の備えが一人ずつ・命48から本丸の衆の足軽に突かれ続け倒れた）：
        //   味方がいない時は的を外すだけで同じ場に立ち、二秒後にまた本人を突いていた。本人から五m 門の側へ退かせる
        if (!mate) { const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z, dl = Math.hypot(dx, dz) || 1; o.moveTo = { x: me.pos.x + dx / dl * 5, z: me.pos.z + dz / dl * 5 }; o.aiT = 2.5; }
      }
    }
    if (me.hp < me.maxHp * 0.5) return;   // 命が半分を切ったら城兵を本人へ向けない（見回りで一度倒れた）
    let onMe = 0;
    const cand = [];
    for (const o of rt.army.units) {
      if (!o.alive || o.team === me.team || o.isStruct || o.fleeing || o.noTarget || o.woundOut || o.civ) continue;
      const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
      // 11/18 05:50 持ち主（act bot「8〜12分で8人」）：向ける城兵を探す輪を十八m→二十四m に
      if (d > 24 || Math.abs(o.pos.y - me.pos.y) > 2.5) continue;
      if (o.target === me) { onMe++; continue; }
      // 11/18 追い（main の流しで二の丸の備えの将と侍を向けた後に倒れた）：向けるのは足軽だけ（将・侍・名のある者は向けない）
      if (o.target && o.target.team === me.team && o.type === 'ashigaru' && !o.isOfficer && !o.name && !rt.army.wallBetween(me.pos, -1, o.pos)) cand.push([d, o]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    // K360⑦ の強さのままでは、本人へ向けると act bot が三回に一度倒れた。向けるのは本人を狙う者がいない時の一人だけ
    // 11/18 毎時の持ち主（act bot「9分で4〜9人・相手が少なくて退屈」）：命が八割より多い時だけ、本人を狙う者が二人になるまで向ける
    const healthy = me.hp >= me.maxHp * 0.7 && !F.meleePressure;   // 11/18 05:50：八割→七割
    for (const [, o] of cand.slice(0, onMe >= (healthy ? 2 : 1) ? 0 : 1)) { o.target = me; o.atk = null; o.aiT = Math.min(o.aiT || 0, 0.3); }
  };
}

// 11/18 cloud-05（司令塔：高遠の竹束。200秒・画質高の写真で、手前の竹束が画面の下半分を塞いだ）：
//   視点は動かさない（kaito 11/2「カメラは一つの形に固定・操作しない時は動かさない」）。本人の頭と視点を結ぶ線の脇（一・三歩）に
//   入って線を塞ぐ竹束だけ、その束の材質を自分用に写して半透明（0.3）にし、外れたら元へ戻す（当たり・兵の動き・カメラは変えない。高遠だけ）
{
  const cc = takato_siege.clampCamera;
  const fadeMat = (q) => { if (!q.userData.tkOrigMat) { q.userData.tkOrigMat = q.material; const m = q.material.clone(); m.transparent = true; m.opacity = 0.3; m.depthWrite = false; q.userData.tkFadeMat = m; } return q.userData.tkFadeMat; };
  const fade = (tb, on) => {
    if (!!tb._tkFade === on) return;
    tb._tkFade = on;
    tb.m.traverse((q) => {
      if (!q.isMesh || !q.material) return;
      if (on) q.material = fadeMat(q);
      else if (q.userData.tkOrigMat) q.material = q.userData.tkOrigMat;
    });
  };
  // 12/18 02 UTC クラウドせ（重さ・高遠 takato 9.5秒：初めて竹束が視線を塞いだコマで、写した半透明の材質〔火の照り付き〕を組み一コマ 35〜40ms〔この箱〕）：
  //   開戦の後に一度だけ、全部の竹束の半透明の写しを先に作り、仮の形に載せて裏で組む（main.js __inScenePrep・場には置かない・見た目は同じ・?k1218tkf=0 で前）
  const TKF_PREP_OFF = typeof location !== 'undefined' && /[?&]k1218tkf=0/.test(location.search);
  const F88TKF = typeof location !== 'undefined' && !/[?&]f88tkf=0(&|$)/.test(location.search);   // 12/28 重さの残りの係：関所（日英218戦）を通った後も切だったので既定を入に（?f88tkf=0 で前）
  const prepFade = (rt, TA) => {
    if (TKF_PREP_OFF || rt._tkFadePrep || !globalThis.__inScenePrep || !(rt.t > 0.5) || (rt._tkFadePrepT || 0) > rt.t) return;
    rt._tkFadePrepT = rt.t + 1;
    const objs = [], seen = new Set();
    for (const it of TA.items || []) for (const tb of it.tabas || []) tb.m?.traverse((q) => {
      if (!q.isMesh || !q.material || Array.isArray(q.material)) return;
      const m = fadeMat(q), k = q.geometry.uuid + '|' + q.userData.tkOrigMat.uuid;
      if (seen.has(k)) return; seen.add(k);
      const o = new THREE.Mesh(q.geometry, m); o.castShadow = q.castShadow; o.receiveShadow = q.receiveShadow; o.frustumCulled = false; objs.push(o);
    });
    if (F88TKF) { if (objs.length && !(globalThis.__inScenePrepOk && globalThis.__inScenePrepOk())) return; rt._tkFadeQ = objs; rt._tkFadePrep = true; globalThis.__f88tkf = { objs: objs.length, sl: [] }; return; }   // 前と同じく、今組めない時は印を立てず次の秒に作り直す（写しの形を作る回数・乱数の使いを前と同じに）
    let r = null; try { r = objs.length ? globalThis.__inScenePrep(objs) : false; } catch (e) { r = false; }
    if (r !== null) rt._tkFadePrep = true;
  };
  // 12/25 F88（?f88tkf=1・既定は前のまま・d14 高遠の一番長い一歩＝開戦 0.55 秒にこの写しの描き方を一度に組み、出来上がりを待って 0.07〜1.5 秒止まる〔iPhone の Safari は並べて組めない〕）：
  //   止まりの元は、この写し（二つ）の組みそのものではなく、開戦の前後に裏で頼んだ描き方の組み（束の旗の先組みほか）の列の後ろで、初めて組み上がりを主の糸で待つ所だった
  //   （GPU の命令は順に流れるので、待つと列の全部が済むまで止まる。旗なしでは列が短く 60〜70ms、束では 1.4〜1.5 秒）。戦の 3 秒（列が裏で済んだ後）に頼むと一つ 40ms ほど。
  //   写しの材質を作る時刻は前と同じ（上の prepFade で全部作る＝乱数の使いも同じ）。組む頼みだけを戦の 3 秒から一コマに一つずつにする。組めない時（__inScenePrep が null）は次のコマに同じ物を。
  //   3 秒より前に竹束が視線を塞いだ時は、写しの材質のまま描かれ、描く時に組まれる（prepFade の無かった時と同じ）
  const F88TKF_N = 1, F88TKF_T = +((typeof location !== 'undefined' && /[?&]f88tkft=([\d.]+)/.exec(location.search)) || [0, 3])[1];   // 組む頼みは戦の 3 秒から（?f88tkft=秒）
  const fadeDrain = (rt) => {
    const Q = rt._tkFadeQ; if (!Q || !Q.length || !globalThis.__inScenePrep || rt.t < F88TKF_T) return;
    const part = Q.slice(0, F88TKF_N); const t0 = performance.now();
    let r = null; try { r = globalThis.__inScenePrep(part, 1000); } catch (e) { r = false; }   // 出来上がりの確かめは 1 秒後（3 秒の一コマで組みを待たない）
    if (r !== null) { Q.splice(0, part.length); globalThis.__f88tkf?.sl.push([+rt.t.toFixed(2), +(performance.now() - t0).toFixed(1)]); }
    if (!Q.length) rt._tkFadeQ = null;
  };
  takato_siege.clampCamera = function (rt, pos) {
    cc.call(this, rt, pos);
    const p = rt.player, u = p?.u, TA = rt.flags?.TA;
    if (!u || !TA) return;
    prepFade(rt, TA); if (F88TKF) fadeDrain(rt);
    const off = NAKA.cur || rt.game?.photo || p.fpK >= .5;
    const hx = u.pos.x, hz = u.pos.z, head = u.pos.y + 2.05 * (u.mesh?.scale.y || 1);
    const dx = pos.x - hx, dz = pos.z - hz, L2 = dx * dx + dz * dz;
    for (const it of TA.items || []) for (const tb of it.tabas || []) {
      const m = tb.m; if (!m) continue;
      let block = false;
      if (!off && m.visible && L2 > .25 && Math.abs(m.position.x - pos.x) < 7 && Math.abs(m.position.z - pos.z) < 7) {
        const t = Math.max(0, Math.min(1, ((m.position.x - hx) * dx + (m.position.z - hz) * dz) / L2));
        block = t >= .15 && Math.hypot(hx + dx * t - m.position.x, hz + dz * t - m.position.z) <= 1.3 &&
          head + (pos.y - head) * t < m.position.y + 2.65;
      }
      fade(tb, block);
    }
  };
}

// 11/19 03:50 持ち主：上の向け直し（二秒ごと）の後、二、三秒で同じ者がまた本人を狙い直して背から突いた。
//   向け直した者（_tkNoMeT）は、その間ずっと本人を狙わない（毎コマ見る。受ける傷の値と敵の数は変えない）
{
  const up = takato_siege.update;
  takato_siege.update = function (rt, dt) {
    up.call(this, rt, dt);
    const me = rt.player?.u, F = rt.flags;
    if (!me?.alive || !F?.niFell) return;
    // 11/28 14:40 クラウド 高遠の一時間の持ち主（act bot --mobile 3本とも倒れ 532・571・592秒：本丸門 (-39,-8) と退く印で、命六割を切った後も
    //   ①主殿の守り（makeLordKeep の室内の守り F.keep.kin）の足軽に一突き14〜22で突かれた＝向け直しの表に入っていなかった
    //   ②仁科盛信の旗本に一太刀26で四度続けて斬られた＝向け直しが二秒ごとで、その間に別の旗本が本人を狙い直して振った）：
    //   主殿の守りも表に入れ、命六割を切った間は毎コマ、本人を狙った本丸の衆をその場で向け直す（受ける傷の値と敵の数は変えない。はなは外さない）
    //   同じ回の 682秒（二の丸の備えの将 小山田が本丸門まで付いて来て、命五割六分の本人を一太刀26で二度）：本丸の衆に限らず、本人の六m 内の城兵全部を見る
    const hon = rt.army.units;
    // 旗を守る段でも、手負いで退く本人を残った旗本が続けて囲む。近くの味方へ向ける援護を、旗を守り切るまで続ける。
    if (!F.ending && me.hp < me.maxHp * (F.keep?.down ? 0.35 : 0.6)) for (const o of hon) {
      if (!o.alive || o.team === me.team || o.isStruct || (o.name && /仁科|はな/.test(o.name))) continue;
      if (o._tkNoMeT > rt.t || !(o.target === me || o.atk?.target === me || (o.swing?.target === me && !o.swing.done) || o.bind?.o === me)) continue;
      if (Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) > 6) continue;
      o._tkNoMeT = rt.t + 6;
      let mate = null, md = 6;
      for (const a of rt.army.units) {
        if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
        const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
        if (d < md) { md = d; mate = a; }
      }
      if (mate) { o.target = mate; o.aiT = 0.3; continue; }
      const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z, dl = Math.hypot(dx, dz) || 1;
      o.moveTo = { x: me.pos.x + dx / dl * 5, z: me.pos.z + dz / dl * 5 }; o.aiT = 2.5;
    }
    for (const o of hon) {
      if (!(o._tkNoMeT > rt.t) || !o.alive) continue;
      if (o.target === me) { o.target = null; o.aiT = Math.max(o.aiT || 0, 0.5); }
      if (o.atk?.target === me) o.atk = null;
      if (o.swing?.target === me && !o.swing.done) o.swing = null;   // 振りかけの一太刀も止める（狙いを外しても振りは当たる）
      if (o.bind?.o === me) { if (me.bind?.o === o) me.bind = null; o.bind = null; }
    }
  };
}

// 11/30 stall_kick 係 Mac（K659 織田編 高遠城 oda:29）：織田編の高遠は縄張り版（この戦）で遊ぶため、b_takato.js の takato.update の
//   takatoMemCap（携帯の本物の兵 250）が通らず、mem_budget 300 --mobile 描かずで peakU 279・開け〜135秒 262〜266 のままだった。
//   同じ上限をこの戦の update の後にも回す（携帯だけ・外すのは見えない所で待つ名の無い徒と寄せ手の後ろ・脇の埋めだけ。武田編 d14 は自分の所で回すので外す）
{
  const up = takato_siege.update;
  const memCapOptions = { cap: 250, fill: /寄せ手の(後ろ|脇)/, fillLo: 3, behindR: 20 };
  takato_siege.update = function (rt, dt) {
    // 12/01 クラウドす（K659）：上の上限を回しても携帯の描かずの一秒ごとの数え（_k659_d11_sec 300 --mobile）で 1〜107秒に 251〜268（91秒越え）。
    //   越えていたのは本人の七十m 内の表の備（森長可・河尻・団・毛利・小笠原）と寄せの埋めで、近いので外せなかった
    //   → 岐阜城・小谷と同じく携帯だけ表の空きを二十引く（後＝山 254・越え3秒。−26 や新手を立つ時に削る手は act bot --mobile で本人が倒れたので入れない）（パソコンは tRoomPC 0＝今まで通り・武田編 d14 は側を入れ替えた回なので触らない）
    if (FUJIN.takato) { if (!SH.flip) { FUJIN.takato.tRoom = -20; FUJIN.takato.tRoomPC = 0; } else { delete FUJIN.takato.tRoom; delete FUJIN.takato.tRoomPC; } }
    const r = up.call(this, rt, dt);
    if (isTouch && !SH.flip) { try { takatoMemCap(rt, dt, memCapOptions); } catch (e) { /* そのまま */ } }
    return r;
  };
}

// 12/12 09:50 UTC クラウド 高遠の一時間の持ち主（08:45 の【未】①『武田の曲輪の備え b1 一』19人が台地の北の縁 (45〜57,−55) で attack・行き先無のまま重なり直す）：
//   描かずの POSLOG で、織田編の高遠（battles.js の takato＝この戦）では b_takato.js が読み込まれず、b_takato.js の takato.update の見張り・
//   fujinWakeHold・fujinFollowHold が一つも効いていなかった（flags.tkEdgeAt が0のまま・b1 一は focus 付きの attack で塀越し三十m の寄せ手を的に縁へ寄る）。
//   曲輪の脇の備えは持ち場の城兵なので、布陣の起こしで起こさず・武将の「かかれ」に付いて追わず、狙いは十m 内だけにする（b_takato.js と同じ口・?k1212kw=0 で前）
if (!/[?&]k1212kw=0(&|$)/.test(globalThis.location?.search || '')) {
  const wh0 = takato_siege.fujinWakeHold, fh0 = takato_siege.fujinFollowHold;
  takato_siege.fujinWakeHold = (rt, g) => {
    if (/^武田の曲輪の備え/.test(g.name || '')) { if (g.noEngage) { g.noEngage = false; g.aggro = Math.max(g.aggro || 0, 8); } return true; }
    return !!wh0?.(rt, g);
  };
  // 12/12 11:50 UTC 同じ持ち主（act bot 1137 の 486秒★★ 4回『武田の搦手の備え 1 一』5人が attack・行き先無のまま搦手の切岸の帯 (-120,−13) で重なり、散らしの七秒後に重なり直す）：
  //   搦手の備えも持ち場の城兵なので、武将に付いて追わず、狙いは十m 内だけにする（切岸の帯の向こうの敵を追って縁へ寄らない・?k1212kw2=0 で前）
  const KW2 = !/[?&]k1212kw2=0(&|$)/.test(globalThis.location?.search || '');
  takato_siege.fujinFollowHold = (rt, g) => {
    if (/^武田の曲輪の備え/.test(g.name || '') || KW2 && /^武田の搦手の備え/.test(g.name || '')) {
      if (!g._tkKw) { g._tkKw = true; g.seekRange = Math.min(g.seekRange || 10, 10); g.aggro = Math.min(Math.max(g.aggro || 0, 8), 10); }
      return true;
    }
    return !!fh0?.(rt, g);
  };
}

// 12/12 11:30 UTC クラウド 高遠の一時間の持ち主（09:50 の【未】「b_takato.js の update の見張り（端の戻し・空堀の縁・塀越しの的・搦手の要）は織田編の高遠に効いていない」）：
//   見張りを takato/mihari.js へ移し、この戦の update の後にも回す（同じコマに二度は回さない・兵は足さない・減らさない・?k1212mh=0 で前）
if (!/[?&]k1212mh=0(&|$)/.test(globalThis.location?.search || '')) {
  const up = takato_siege.update;
  takato_siege.update = function (rt, dt) {
    const r = up.call(this, rt, dt);
    try { tkMihari(rt); } catch (e) { /* そのまま */ }
    return r;
  };
}

// 12/12 13:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1333：②が二百四十秒続く間に三の丸の落ちる判定（本人が中に五十秒・味方が九十秒）が揃い、
//   pendingSan のまま②が明けた次のコマに三の丸が落ちて、③の札が一秒だけ出て④へ。③④とも討ち取り0＝本人が三の丸で戦わない）：
//   ③の札が出てから二十五秒は三の丸を落とさず、その後も ③で本人が二人討つか・七十秒たつか・三の丸の内に生きた城兵がいなくなるまで待つ（兵は足さない・減らさない・?k1212s3=0 で前）
if (!/[?&]k1212s3=0(&|$)/.test(globalThis.location?.search || '')) {
  const ozf = takato_siege.onZoneFall;
  takato_siege.onZoneFall = function (rt, id) {
    const F = rt.flags;
    if (id === 'san' && F && !F.sanFell && receivedSally(F) && rt.player?.u?.alive) {
      if (F._tk3T == null) { F._tk3T = rt.t; F._tk3K = rt.stats?.kills || 0; }
      const dt3 = rt.t - F._tk3T, k3 = (rt.stats?.kills || 0) - F._tk3K;
      let wait = dt3 < 25;
      // 01/02 09:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0846：③が札から七十秒ちょうどで時の尽きで落ち、①〜③の討ち取り2・④⑤も5＝本人が戦わずに段が進む・K1497/12/06「本人がやらないと進まない」）：
      //   三の丸の内に城兵が残り本人がまだ二人討っていない間は、七十秒でなく百四十秒まで待つ（兵は足さない・減らさない・?k0102s3=0 で前・紙 docs/specs/takato_k0102tk.md 三つ目）
      const lim3 = /[?&]k0102s3=0(&|$)/.test(globalThis.location?.search || '') ? 70 : 140;
      if (!wait && dt3 < lim3 && k3 < 2) {
        if (!(F._tk3Q > rt.t)) {
          F._tk3Q = rt.t + 1;
          const team = rt.player.u.team;
          F._tk3E = rt.army.units.some((u) => u.alive && !u.fleeing && !u.woundOut && u.team !== team && !u.civ && !u.isStruct && F.C.kuruwa.san.test(u.pos.x, u.pos.z));
          // 01/02 12:10 UTC クラウド 高遠の一時間の持ち主（10:35 の【未】の残る根：本人が大手門の外にいても、味方が三の丸の城兵を片付ければ③が明けた・③の本人の討ち取り0）：
          //   城兵が尽きても、本人が三の丸の内へ入るまでは③を明けない（札の「三の丸へ入れ」の通り・上限は同じ lim3 秒・兵は足さない・減らさない・味方の刃は変えない・?k0102s3p=0 で前）
          const P = rt.player.u.pos;
          F._tk3P = /[?&]k0102s3p=0(&|$)/.test(globalThis.location?.search || '') || F.C.kuruwa.san.test(P.x, P.z);
        }
        wait = !!F._tk3E || !F._tk3P;
      }
      if (wait) { F.pendingSan = true; return; }
    }
    return ozf.call(this, rt, id);
  };
}

export { takato_siege };

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2, odaMoreEnd, MORE2 } from "./oda_more2.js";
import { drainSteps } from './setup_steps.js';
import { makeLordKeepK } from './castle_plan.js';
import { gotenK } from './castle_parts.js';
import { finalizeKitBatchK } from './props.js';
import { timeslipFieldK } from './timeslip_field.js';
odaMore2(takato_siege, 'takato', (rt) => canWinTakato(rt) && rt.player.u.alive);
// 逆寄せも続きの段と同じく、切岸や塀を挟まない歩ける所から寄せる。
takato_siege.k780WavePlace = (rt, p) => MORE2.takato.fromAt(rt, p, Math.random() * Math.PI * 2);
// 12/25 08 UTC クラウド 高遠の一時間の持ち主（05:15 の【未】①：逆寄せの四波目が本人から六十九m 先・三十m 下の切岸の下に組まれ、崖に詰まる）：
//   出所の選び（fromAt）は高さ同じの十八〜三十m 先を返すが、湧く時に共通の見えない所へのずらし（battle.js guardSpawn・popOk を見ない）が
//   カメラから外へ百三十m までの所を高さを見ずに選び、本丸の石垣の外の崖下へ移していた
//   → 高遠の『取って返す新手』だけ、ずらし先は本人との高さの差四m 内・間に一m 半を超す段差が無い所に限る（無ければ選んだ出所のまま。数・強さは同じ・?k1225gs=0 で前）
if (!/[?&]k1225gs=0(&|$)/.test(globalThis.location?.search || '')) {
  const wp0 = takato_siege.k780WavePlace;
  takato_siege.k780WavePlace = (rt, p) => {
    const A = rt.army;
    if (A && A.spawnGuard && !A._tkGs) {
      const sg = A.spawnGuard; A._tkGs = true;
      A.spawnGuard = (g, list) => {
        if (g && g.name === '取って返す新手' && g.team !== rt.player?.u?.team && !g.spawnPointOK) g.spawnPointOK = (x, z) => {
          const W = rt.world, P = rt.player?.u?.pos; if (!W?.heightAt || !P) return true;
          const y0 = W.heightAt(P.x, P.z);
          if (Math.abs(W.heightAt(x, z) - y0) > 4) return false;
          const n = Math.max(2, Math.ceil(Math.hypot(x - P.x, z - P.z) / 3)); let h0 = y0;
          for (let i = 1; i <= n; i++) { const qx = P.x + (x - P.x) * i / n, qz = P.z + (z - P.z) * i / n, h = W.heightAt(qx, qz);
            if (Math.abs(h - h0) > 1.5 || W.walkable?.(qx, qz) === false) return false; h0 = h; }
          return !A.wallBetween?.({ x: P.x, y: y0, z: P.z }, -1, { x, y: W.heightAt(x, z), z });
        };
        return sg(g, list);
      };
    }
    return wp0(rt, p);
  };
}
// 12/20 02:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0146：逆寄せの一波目が共通の隠し（spawn_hide.js）で端の陣へ移され百二十六m 先に組まれ、
//   九十二m で止まったまま本人は百八秒なにも起きず・0138 の三波目も六十一〜八十二m で百秒討0）：信貴山と同じく、選んだ出所（本人から十八〜三十m・塀の無い・
//   高さの差四m 内の歩ける所）にそのまま組む（兵の数・強さは同じ・?k1220pp=0 で前）
if (!/[?&]k1220pp=0(&|$)/.test(globalThis.location?.search || '')) takato_siege.k780PlacePop = true;
// 12/24 05:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0530 の逆寄せ「送3:1〜送7:1」・0535 の「送2:1 34m/2・送3:1 74m/1」＝新手の波が一人ずつ出ては即「崩れ」に数えられる）：
//   描かずの探り _tk_capprobe.mjs で、波の残り二十九人を組む時に capKeep が無く（生きた本物 151＞上限150）一人も出ていなかった。
//   12/23 22:35 の直し（k780CapKeep = 12）は古い b_takato.js（takato_old・遊ぶ戦では読まれない）に入っていた → 遊ぶ戦（この def）に入れる（?k1223tcap=0 で前）
if (!/[?&]k1223tcap=0(&|$)/.test(globalThis.location?.search || '')) takato_siege.k780CapKeep = 12;
// 12/27 18:40 UTC クラウド 高遠の一時間の持ち主（K658・K804 十二〜十八分：act bot --mobile 1829＝653秒・1836-2＝616秒 達成だが逆寄せの記録の終わりが「退」＝
//   本人の命が二割二分を切って組頭の『退け』で締まり、戦が十一分弱で終わった。12/26 の 0040・0046・2133 も 601〜627秒）：
//   道明寺・川田・上田・木津川口・今福・稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない（逆寄せの間は命の下限二割で倒れない・
//   波は本人が討たねば進まず十七分の刻で締まる。波の数・強さ・兵の出し入れは同じ・?k1227tkst=0 で前）。古い b_takato.js（takato_old）でなくこの def に入れる
if (!/[?&]k1227tkst=0(&|$)/.test(globalThis.location?.search || '')) takato_siege.k780Stay = true;
// 12/20 02:10 UTC 同じ持ち主（描かずの探り _tk_waveprobe2.mjs：逆寄せ八波が本人の六〜二十五m に着いても、波は手前の味方と斬り合って崩れ、本人の討は波ごと0〜1・
//   act bot --mobile 0150-2 の『斬り合う相手が少なくて退屈』）：河田・天王寺と同じ共通の口（k780FocusMe）で、波が本人の五十m 内に着いた後、
//   本人が波の四分の一を討つまでは寄せる的を本人に（本人の五m 内に波の兵が五人より多い間は外す・逆寄せの間は命の下限二割のまま。数・強さ・出所は同じ・?k1220ff=0 で前）
takato_siege.k780FocusMe = (rt, W) => {
  if (/[?&]k1220ff=0(&|$)/.test(globalThis.location?.search || '') || W.arr == null || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
  // 12/25 10:05 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0953 の POSLOG：波の十三〜二十人が本人の八m 内に七〜十五人・三m 内に三〜四人寄り、
  //   味方は一人も付かず（波の兵の的が味方 0）、本人は囲まれて退き続け、波ごとの討0〜1・命 110→28）：本人の五m 内に波の兵が三人より多い間は寄せる的から外す
  //   （一度に打ち合うのを二〜三人に。残りは周りで順を待つ。兵の数・強さ・出所は同じ・?k1225fm=0 で前の五人）
  const P = rt.player.u.pos, cap = /[?&]k1225fm=0(&|$)/.test(globalThis.location?.search || '') ? 5 : 3; let n = 0;
  for (const v of W.g.units) if (v.alive && !v.fleeing && Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > cap) return false;
  return true;
};
// 逆寄せを退けた後に初めて終わりの段へ戻す。
takato_siege.k780Resume = (rt) => { rt.setPhase('end'); return false; };
// 12/20 05:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0549＝739秒・討10：逆寄せ二波目の二十五人が本人の四〜六m に寄り（上の k780FocusMe）、
//   本人は三十八秒で命二割の『退』・波の討0。02:15 の【未】①「波の終いに本人が命二割で退」と同じ形）：天王寺砦の寄せと同じく、
//   逆寄せの新手の刃は本人に当たる時だけ六割に（味方への刃・兵の数・命・出所は同じ・?k1220wd=0 で前）
if (!/[?&]k1220wd=0(&|$)/.test(globalThis.location?.search || '')) {
  takato_siege.k780WaveTick = function (rt, W) {
    const g = W?.g;
    if (g && g.dmgMultPlayer == null) g.dmgMultPlayer = 0.6 * (g.dmgMult ?? 1);
  };
}

// 12/11 クラウドさ（kaito_play_1211 高遠の残り⑥「本丸の旗の下・その後の続きの段で本人の六十m 内の味方 1〜3・敵の二十五m 内 30〜60」）：
//   描かずの探り（_k1211tk_probe.mjs）で、落城の札（win）が味方の組を全部その場に止め（hold）、その後の続きの段・逆寄せ（取って返す新手）は本人の居る所へ寄せるので、
//   本人だけが搦手の外・本丸の北で新手 百人余りに一人で向き合っていた（585〜840秒 味方1〜2・敵80〜138）。
//   → 城主の最期（⑥）の後と落城の後は、本人の四十m 内に敵が五人より多い間、味方が二十五人を割れば、近い味方の組から順に本丸・搦手の道を歩かせて本人の後ろへ付ける（湧かせない・兵は足さない・?k1211tk=0 で前）
{
  const up = takato_siege.update;
  const HON_OUT = [[-52, 0], [-56, 0], [-56, -12], [-72, -12], [-72, 0], [-76, 0]];
  takato_siege.update = function (rt, dt) {
    const r = up.call(this, rt, dt);
    tkAllyPull(rt);
    tkVanGuard(rt);
    return r;
  };
  // 12/11 クラウドさ（六）：④⑤の味方の薄さの根＝描かずの探り _k1211tk_probe.mjs で、②の打って出た城兵との門前の斬り合いで河尻の後詰が三十〜四十五秒に 15→1、
  //   ③で森の先手 18→1（105〜210秒）・団の第二陣 11→1（180〜210秒）と、本人と城の内へ入る三つの組が③の内に尽き、④⑤は二十五m 内の味方 1〜7 だった。
  //   → ②の始めから二の丸が落ちるまで、この三つの組だけ討たれにくく（defMult 2.6・兵の数・刃・崩れは同じ）。二の丸が落ちたら元へ戻す（?k1211tk5=0 でこの分だけ前）
  function tkVanGuard(rt) {
    const F = rt.flags;
    if (!K1211TK || SH.flip || /[?&]k1211tk5=0(&|$)/.test(globalThis.location?.search || '')) return;
    const on = F.step >= 1 && !F.niFell && !rt.over;
    for (const b of [F.oteSpear, F.reserve, F.dan2]) {
      const g = b?.real; if (!g) continue;
      // 12/11 クラウドさ（七）：何もしない間の援け（battle.js idleAid）が一秒ごとに入れ・戻す時に、この 2.6 を前の 1 へ戻していた（探りで②の間ずっと defMult 1・河尻 16→1）
      //   → 毎コマ 2.6 を割っていたら上げ直し、援けの戻し先にも 2.6 を入れる（?k1211tk7=0 でこの分だけ前）
      const K7 = !/[?&]k1211tk7=0(&|$)/.test(globalThis.location?.search || '');
      if (on && !g._tkVan) { g._tkVan = { d: g._idleAid && K7 ? (g._idleAid.def ?? 1) : (g.defMult ?? 1) }; g.defMult = Math.max(g.defMult ?? 1, 2.6); }
      else if (on && K7) { if (!((g.defMult ?? 1) >= 2.6)) g.defMult = 2.6; if (g._idleAid && !((g._idleAid.def ?? 1) >= 2.6)) g._idleAid.def = 2.6; }
      // 同じ（七）：②の門前で河尻・森の手を減らしたのは斬り合いでなく門の上の石（siege_feel の slam・十八を 2.6 で割っても門の下に百秒立てば尽きる）と塀の裏の鉄砲の一発。
      //   竹束の後ろから寄せる（進みの下知どおり）ので、この間だけ石と矢を三分の一（dropGuard）・鉄砲は一発で倒さず 2.6 で割る（gunGuard・稲葉山と同じ手）
      if (K7) { if (on) { g.dropGuard = 3; g.gunGuard = 2.6; } else if (g._tkVan || g.dropGuard) { g.dropGuard = 0; g.gunGuard = 0; } }
      if (!on && g._tkVan) { g.defMult = g._tkVan.d; if (g._idleAid && K7) { g._idleAid.def = g._tkVan.d; g.defMult = (g._tkVan.d ?? 1) * 2.5; } g._tkVan = null; }
    }
    // 12/11 クラウドさ（八）：上の受けを入れても②の七十五〜百二十秒に森 18→1・河尻 14→4 と尽きていた。描かずの探りで討ち手を数えると、
    //   二十一人のうち十五人が三の丸の門の内の三の丸の備え（諏訪勝右衛門）＝名のある将の一太刀 27（兵どうしの倍 1.6 も掛かる）で、2.6 で割っても二太刀で倒れていた。
    //   門の前へは二の丸の備え（小山田昌行）も降りて来て討つ（森・河尻の討たれの三分の一）。
    //   → ②から二の丸が落ちるまで、三の丸の備え・城方の控え・二の丸の備えの刃は本人でない者へだけ 0.35（曲輪の備えの tkBal と同じ型・本人への刃は前のまま・?k1211tk8=0 で前）
    if (!/[?&]k1211tk8=0(&|$)/.test(globalThis.location?.search || '')) {
      const on8 = F.step >= 1 && !F.niFell && !rt.over;
      for (const b of [F.sanSpear, F.reserveDef, F.niSpear]) {
        const g = b?.real; if (!g) continue;
        if (on8 && !g._tk8) { g._tk8 = { d: g.dmgMult, p: g.dmgMultPlayer }; if (g.dmgMultPlayer == null) g.dmgMultPlayer = g.dmgMult ?? 1; g.dmgMult = (g.dmgMult ?? 1) * 0.35; }
        else if (!on8 && g._tk8) { g.dmgMult = g._tk8.d; g.dmgMultPlayer = g._tk8.p; g._tk8 = null; }
      }
    }
  }
  // 12/11 クラウドさ（三）：逆寄せ（k780 取って返す新手）の間は戦の update が止まる（jikanFrozen）ので、上の寄せが動かず味方が討ち減り 3〜4 になっていた。
  //   逆寄せの毎コマの口（k780WaveTick）からも同じ寄せを回す（?k1211tk3=0 でこの分だけ前・?k1211tk=0 で全部前）
  const wt0 = takato_siege.k780WaveTick;
  takato_siege.k780WaveTick = function (rt, W, dt) {
    wt0?.call(this, rt, W, dt); if (!/[?&]k1211tk3=0(&|$)/.test(globalThis.location?.search || '')) tkAllyPull(rt);
    // 12/12 15:25 UTC クラウド 高遠の一時間の持ち主（14:12 の【未】act bot 1403 の 762秒★：逆寄せの間『毛利長秀』の組の侍が (32,5) で塀越しの行き先へ move のまま二十秒）：
    //   逆寄せの間は戦の update が止まる（jikanFrozen）ので、update の後に回す兵の見張り（塀越しの行き先を開いた門の口へ・止まった兵の置き直し）も止まっていた。
    //   → 逆寄せの毎コマの口からも見張りを回す（同じコマに二度は回さない・兵は足さない・減らさない・?k1212wm=0 で前）
    if (!/[?&]k1212wm=0(&|$)/.test(globalThis.location?.search || '') && !/[?&]k1212mh=0(&|$)/.test(globalThis.location?.search || '')) { try { tkMihari(rt); } catch (e) { /* そのまま */ } }
    // 12/12 20 UTC 同じ持ち主（act bot --mobile 1959 の 662秒★★『取って返す新手』14人が attack・間引きのまま (4,−44) で十五組重なる）：
    //   重なりの見張り（tkSpread）も update と同じく止まっていた → 逆寄せで update が止まっている時だけ、ここから回す（兵は足さない・減らさない・?k1212ws=0 で前）
    if (jikanFrozen(rt) && !/[?&]k1212ws=0(&|$)/.test(globalThis.location?.search || '')) { try { tkSpread(rt, dt); } catch (e) { /* そのまま */ } }
    if (!/[?&]k1212wg=0(&|$)/.test(globalThis.location?.search || '')) { try { tkWaveGap(rt, W, dt); } catch (e) { /* そのまま */ } }
    // 12/24 06:05 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0554 の 743秒★：逆寄せの足軽（軽い動き・考えを間引いた兵）が (-27,23) で四m 先の持ち場に着いたまま、
    //   的の本人（三十九m・塀無し）へ寄らず二十秒。軽い動きの兵は持ち場へ歩くだけで的へは歩かない）：的が八m より遠く塀を挟まず、八秒一m も動かない波の軽い動きの兵は、
    //   的の方へ四m 先（歩けて段差一m 半内・塀を挟まない）を口（_tkGate の pass・runnerWay が追う）にして一度歩かせる（置き直さない・人は足さない・?k1224wp=0 で前）
    if (!/[?&]k1224wp=0(&|$)/.test(globalThis.location?.search || '') && W?.g && !(W._tkWpT > rt.t)) {
      W._tkWpT = rt.t + 1;
      for (const u of W.g.units) {
        if (!u.alive || u.gone || u.fleeing || u.swing || u.atk || u._tkGate || !(u.qualityAbstract || u.farSim)) { if (u) u._tkWp = null; continue; }
        const tg = u.target, tp = tg?.alive !== false && !tg?.fleeing ? tg?.pos : null;
        const s0 = u._tkWp;
        if (!tp || Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z) < 8) { u._tkWp = null; continue; }
        if (!s0 || Math.hypot(s0.x - u.pos.x, s0.z - u.pos.z) > 1) { u._tkWp = { x: u.pos.x, z: u.pos.z, n: 0 }; continue; }
        if (++s0.n < 8 || rt.army.wallBetween?.(u.pos, -1, { x: tp.x, y: u.pos.y, z: tp.z })) continue;
        const dx = tp.x - u.pos.x, dz = tp.z - u.pos.z;
        for (const da of [0, 0.5, -0.5, 1, -1]) {
          const a = Math.atan2(dz, dx) + da, x = u.pos.x + Math.cos(a) * 4, z = u.pos.z + Math.sin(a) * 4;
          if (rt.world.walkable?.(x, z) === false) continue;
          const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
          if (Math.abs(y - u.pos.y) > 1.5 || rt.army.wallBetween?.(u.pos, -1, { x, y, z })) continue;
          u._tkGate = { a: { x, z }, b: { x, z }, t: rt.t + 6, pass: true }; u.jamT = 0; u.jammed = false; u._tkWp = null; break;
        }
      }
    }
    // 12/12 15:45 UTC 同じ持ち主：逆寄せの新手の要（anchor）を本人の所へ三秒ごとに付け直す手を試した（1526 の三波目で新手が 29〜35m に留まった）が、
    //   1538 で二十五人が一度に本人へ寄り、命 107→24 で二十秒のうちに退き（討0）・戦が六百四秒で締まったので外した（共通の k780_jikan の寄せのまま）
  };
  // 12/19 17 UTC クラウド 高遠の一時間の持ち主（14:50 の【未】①：1442 の 602秒★★ 11回『兵が戦場の外に出た』敵の侍・足軽 (-207,−18)＝574秒に k780 が枠を空けるため
  //   外した逃げる敵（units.js k153Leave で本人から離れる向きへ走る）が、新手の揃う間と波の間（k780WaveTick が回らない）に端を越えた）：
  //   逆寄せの間は毎コマの口（k780HoldTick）からも兵の見張り（端の外の逃げる者を外す・端の戻し）を回す（同じコマに二度は回さない・?k1219ht=0 で前）
  if (!/[?&]k1219ht=0(&|$)/.test(globalThis.location?.search || '') && !/[?&]k1212mh=0(&|$)/.test(globalThis.location?.search || '')) {
    // 12/26 クラウド 高遠の一時間の持ち主（10:25 の【未】①：act bot 0958 の 491秒★★ 味方の新手11人が (-15,32) で重なり十組＝逆寄せの新手の揃う間と波の間は
    //   戦の update も k780WaveTick も回らず、重なりの見張り（tkSpread）が一コマも回らなかった）→ この口からも、update が止まっている時だけ回す
    //   （一秒に一度の刻みは tkSpread の中で持つので二度は回らない・兵は足さない・減らさない・?k1226hs=0 で前）
    const HS = !/[?&]k1226hs=0(&|$)/.test(globalThis.location?.search || '');
    const RH = !/[?&]k1226rh=0(&|$)/.test(globalThis.location?.search || '');
    takato_siege.k780HoldTick = (rt, dt) => { try { tkMihari(rt); } catch (e) { /* そのまま */ } if (HS && jikanFrozen(rt)) { try { tkSpread(rt, dt || 0); } catch (e) { /* そのまま */ } } if (RH && jikanFrozen(rt)) { try { tkRvTick(rt, dt || 0); } catch (e) { /* そのまま */ } } };
  }
  const KG = !/[?&]k1212kg=0(&|$)/.test(globalThis.location?.search || '');
  function tkAllyPull(rt) {
    const F = rt.flags, me = rt.player?.u;
    // 12/11 クラウドさ（九）：⑤（二の丸が落ちてから本丸の旗まで）も、描かずの探りで本人が二の丸から本丸へ一人で歩き、六十m 内の味方 1〜8・二十五m 内 0（210〜270秒）。
    //   二の丸の東に満ちた大手の後続（十八人の二組）が道行きのまま x78 に留まっていた → 二の丸が落ちたらこの寄せも回し、⑤の間は敵が少なくても味方が十人を割れば寄せる（?k1211tk9=0 で前）
    const K9 = !!F?.niFell && !/[?&]k1211tk9=0(&|$)/.test(globalThis.location?.search || '');
    if (!K1211TK || SH.flip || !(F?.ending || F?.keepFell || rt._k780j?.wave || K9) || rt.over || !me?.alive || F._tkAfT > rt.t) return;
    F._tkAfT = rt.t + 3;
    const P = me.pos, my = me.team ?? 0;
    let a = 0, e = 0, ex = 0, ez = 0;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.fleeing || u.isPlayer || u.isStruct || u.civ) continue;
      const d2 = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
      if (u.team === my) { if (d2 < 45 * 45) a++; } else if (d2 < 40 * 40) { e++; ex += u.pos.x; ez += u.pos.z; }
    }
    // 12/11 クラウドさ（四）：寄せ着いた組は本人の後ろ（八〜二十二m）の着き場で止まり、本人の二十五m 内の味方は 1〜4 のままだった。
    //   着いた組は九十秒の間、三秒ごとに本人の前（四十m 内の敵の重心の側へ六m）へ寄せ直し、本人と並んで斬り合わせる（?k1211tk4=0 でこの分だけ前）
    if (e > 0 && !/[?&]k1211tk4=0(&|$)/.test(globalThis.location?.search || '')) {
      const fx = ex / e - P.x, fz = ez / e - P.z, fl = Math.hypot(fx, fz) || 1;
      const ax = P.x + fx / fl * 6, az = P.z + fz / fl * 6;
      for (const g of rt.army.groups || []) {
        if (!g._tkArr || rt.t - g._tkArr > 90 || g.routed || !(g.count > 0)) continue;
        g.order = 'attack'; g.anchor = { x: ax, z: az }; g.dest = null; g.aggro = Math.max(g.aggro || 0, 28); g.seekRange = Math.max(g.seekRange || 0, 45);
        if (g._fjR) g._fjR = { ...g._fjR, x: ax, z: az, _gu: null };
      }
    }
    let coming = 0; const cand = [];
    for (const g of rt.army.groups || []) {
      if (g.team !== my || g.isPlayerSquad || g.routed || g.civ || !(g.count >= 2) || !g.units) continue;
      const c = g.center?.(); if (!c) continue;
      const d = Math.hypot(c.x - P.x, c.z - P.z);
      if (g._tkAf && rt.t - g._tkAf < 50) { coming += g.count; continue; }   // 一度歩かせた組は五十秒は数えて待つ（毎回同じ組を選び直さない）
      if (d < 45 || d > 260) continue;
      // 12/12 14:05 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1350 の 438秒★：⑤で『西の織田信忠の旗本』が閉じた搦手門の外 (-77,−7) から
      //   本人の後ろ (-56,0) へまっすぐ寄せられ、塀に当たって二十秒）：搦手門が閉じている間は、門の外（x −74 より西）の組を本人の東側へ寄せない（?k1212kg=0 で前）
      if (KG && c.x < -74 && P.x > -74) { const kg = F.gates?.karamete; if (kg && !kg.opened && !kg.breached) continue; }
      cand.push({ g, c, d });
    }
    const k9w = K9 && !(F.ending || F.keepFell || rt._k780j?.wave);
    if ((k9w ? (e <= 5 && a >= 10) : e <= 5) || a + coming >= 25 || !cand.length) return;
    cand.sort((p, q) => p.d - q.d);
    const { g, c } = cand[0];
    const C = F.C?.kuruwa, inHon = (x, z) => !!C?.hon?.test(x, z);
    const pts = [];
    // 本丸より東（二の丸・三の丸・土橋）の組は本丸の門の道を通す。本人が本丸の外（搦手の西・北）なら搦手の道から出す
    if (c.x > -45 && !inHon(c.x, c.z) && P.x < -40) pts.push([GATE_HON.x, GATE_HON.z], [-45, -8], [-43.6, -4], [-45, 0]);
    if (P.x < -60 && !inHon(P.x, P.z) && c.x > -76) pts.push(...HON_OUT.filter(([x]) => x <= Math.min(c.x, -52)));
    // 12/11 クラウドさ（十）：⑥の逆寄せの終わり（585〜660秒）に本人が本丸の搦手の口 (-53,0) で二十五m 内の味方 0 のまま。
    //   描かずの探りで、寄せに選ばれた『信忠の搦手の後ろ』（四十四人・(-170,25)）が行き先へまっすぐ歩き、搦手の西の切岸の帯（x −135〜−95・z −10〜−5／5）に詰まって百秒着かなかった
    //   → 搦手より西（x < −90）の組は搦手の道（[-146,0]〜ROAD_KARAMETE）を本人に一番近い道の点まで通す（?k1211tk10=0 で前）
    if (c.x < -90 && !/[?&]k1211tk10=0(&|$)/.test(globalThis.location?.search || '')) {
      const road = [[-146, 0], ...ROAD_KARAMETE];
      let k = 0, kd = 1e9; road.forEach(([x, z], j) => { const dd = Math.hypot(x - P.x, z - P.z); if (dd < kd) { kd = dd; k = j; } });
      const i0 = road.findIndex(([x]) => x > c.x + 4);
      if (i0 >= 0 && i0 <= k && kd < 40) pts.push(...road.slice(i0, k + 1));
    }
    const back = Math.atan2(c.x - P.x, c.z - P.z);
    let to = null;
    for (const rr of [8, 12, 16, 22]) { for (const da of [0, 0.6, -0.6, 1.2, -1.2]) { const x = P.x + Math.sin(back + da) * rr, z = P.z + Math.cos(back + da) * rr; if (rt.world.walkable?.(x, z) !== false && Math.abs(rt.world.heightAt(x, z) - P.y) < 4) { to = { x, z }; break; } } if (to) break; }
    to ||= { x: P.x, z: P.z };
    pts.push([to.x, to.z]);
    for (const b of [F.oteSpear, F.reserve, F.dan2, F.karameteSpear, F.nobutada, ...(F.follows || [])]) if (b?.real === g) { b._route = null; b.assault = null; b.tkHold = false; }
    for (const u of g.units) if (u.alive) { u.keepReal = true; u.target = null; }
    g._tkAf = rt.t; g._fjWoke = true; g._fjGo = true; g._fjMoving = true; if (g._fjR) g._fjR = { ...g._fjR, x: to.x, z: to.z, _gu: null }; g.noAI = false; g.fixed = false; g.stay = false; g.noEngage = false; g.focus = null; g.path = null; g.roadColumn = false; g.followColumnRoad = false;
    g.speed = Math.max(g.speed || 0, 5.2); g.keepMoveOrder = true;
    let i = 0;
    const next = (q) => {
      if (i >= pts.length) { q._tkArr = rt.t; q._fjMoving = false; q.order = 'attack'; q.anchor = { x: to.x, z: to.z }; q.dest = null; q.onArrive = null; q.keepMoveOrder = false; q.aggro = Math.max(q.aggro || 0, 22); q.seekRange = Math.max(q.seekRange || 0, 40); return; }
      const w = pts[i++]; q.order = 'move'; q.dest = { x: w[0], z: w[1] }; q.onArrive = next;
    };
    next(g);
    (F._tkAfLog ||= []).push(`${rt.t | 0}:${(g.name || '').slice(0, 8)}${g.count}@${Math.round(c.x)},${Math.round(c.z)}>${pts.length}`);
    return;
  }
}

// 12/19 21:50 UTC クラウド 高遠の一時間の持ち主（17:40 の【未】①・act bot --mobile 2128 の 596秒★★ 23回『兵が戦場の外に出た』敵の侍 (-228,−1)・味方の侍 (-225,29)＝逆寄せの二波の頃。
//   毎コマの端の戻し（takato/mihari.js）は戦の update と逆寄せの口（jikanTick）＝army.update の前に回るので、そのコマに組まれて共通の隠し（spawn_hide.js）が端の群れへ移した兵は、
//   持ち場（g.anchor）から測った差のぶんだけ端の外に置かれ、次のコマに戻されるまで外に居た）：伏見・道明寺・鴫野・一宮ほかと同じ共通の口 f11Edge（このコマに出た兵の真ん中から測る）を立てる。?f11edge=0 で前
takato_siege.f11Edge = true;
// 12/25 21 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2047（POSLOG）：逆寄せの 586〜845秒、本人は「避」のまま西の端 (-202,2) まで退き、
//   本人を的にした取って返す新手 18〜51人に二〜六m で囲まれて二百三十秒立ち尽くし、波の討0（命は九割前後のまま）＝共通の退き（playbot survive の close≥4）が
//   逆寄せの塊の中で解けず、刃を一度も合わせなかった。10:25 の【未】「波ごとの本人の討がほぼ0」の根）：逆寄せの間、命が五割より多ければ退かずに受けて立つ
//   （遊び手の頭だけ・敵の数・刃・命は同じ・?k1225bd=0 で前）
if (!/[?&]k1225bd=0(&|$)/.test(globalThis.location?.search || '')) {
  takato_siege.botDuel = (b) => {
    const u = b.player?.u;
    if (!u?.alive || !jikanFrozen(b) || u.hp <= u.maxHp * 0.5) return false;
    for (const o of b.army.units) if (o.alive && o.team !== u.team && !o.fleeing && !o.isStruct && Math.abs(o.pos.x - u.pos.x) < 6 && Math.abs(o.pos.z - u.pos.z) < 6) return true;
    return false;
  };
}
// 12/27 23:10 UTC クラウド 高遠の一時間の持ち主：b_takato.js から移した包み（k1224tkp・k1226kh・k1227rf・k1227hs）を、遊ぶ高遠の update に一度だけ掛ける（?k1227wrap=0 で前＝掛けない）
if (!/[?&]k1227wrap=0(&|$)/.test(globalThis.location?.search || '')) takatoWrapK1227(takato_siege);
// 12/28 13:40 UTC 高遠（docs/specs/takato_lsk_1228.md）：曲輪の備え b2 の構えが一番近い相手の入れ替わりで振り子になり寄り合う→共通の fujin_leash.js の口で相手を十二秒替えない（この戦だけ・?k1228lsk=0 で前）
takato_siege.leashSticky = true;
