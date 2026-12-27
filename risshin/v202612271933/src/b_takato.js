// 七曲輪・東大手・西搦手の復元は共用し、高遠の遊びやすさだけをここで補う。
// 登録時に縄張り版を写す読み口にも、同じ高遠の補正を渡す。
import { litWood } from './lit_wood.js';
import { aheadOf, inStage } from './scene_beats.js';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { takato_siege as takato, receivedSally, takatoSiegeField } from './b_takato_siege.js';
import { isTouch } from './touch.js';
import { allyCover } from './ally_cover.js';
import { placeTaba } from './taketaba.js';
import { ROAD_OTE, ROAD_KARAMETE } from './castles/takato.js';
import { TW } from './takato/wide.js';   // 12/09 クラウドす K834：大手の外の寄せ道と陣だけ倍
import { clearFoot } from './cover_guide.js';
import { localClear } from './army_local_way.js';
import { tkMihari } from './takato/mihari.js';   // 12/12：兵の見張り（織田編の高遠＝b_takato_siege.js からも呼ぶ）
import { dirtTex, groundDetailTex, stoneTex, woodTex } from './nature.js';
import { nobori, hut, sakamogi, makeKitBatch, finalizeKitBatch, SOLIDS, poleHeld } from './props.js';
import { NAKA, nakaFind, nakaRoomAt } from './naka.js';
import { interiorWaypoint } from './interior_layouts.js';
import { retreatThroughGap, retreatRunFromBlade } from './bot_retreat.js';
import { SH, enemyGroup, shPos } from './takato/side.js';   // K661：両軍の側（元の戦と武田編 d14）
import { dressStage } from './stage_dress.js';
import { goalsTick } from './hud_goals.js';
import { wrap as k15Kakoi } from './takato/kakoi.js';   // 15分の構成：包囲の段
import { wrap as k15Nobutada } from './takato/nobutada.js';   // 曲輪突破の段
import { wrap as k15Rakujo } from './takato/rakujo.js';   // 落城の余韻
import { k15WrapBot, k15Off } from './oda15_kit.js';
import { start as k15Yose } from './takato/yose.js';   // 11/18 K363：途中から続ける時、包囲の段を済ませた後の寄せの道しるべ
import { OTE as K15_OTE, GATE_NI as K15_NI, GATE_HON as K15_HON } from './castles/takato.js';
import { takatoMemCap } from './takato/memcap.js';   // 11/22 K564 記憶4GB 以下の携帯で本物の兵を予算（205）に収める（手取川・根来と同じ手）
import { sideGuard } from './guard_refill.js';   // 11/21 cloud-30（司令塔）：深手で囲まれたら近い味方の組が横を守る（act bot 935秒で倒れ）
import { FUJIN as TK_FUJIN } from './fujin_layout.js';
// 11/29 03:45 UTC クラウド 高遠の持ち主（K564・iPhone 高）：携帯の描かずの数えで始めの0〜60秒、布陣の表の『大手の寄せ手の後ろ・脇』の六人組が
//   二秒ごとに一組ずつ上限まで立ち（山273）、三秒ごとの外しと湧きが追いかけっこ → 田野・越前一向と同じく携帯だけ表の空きを二十引く（パソコンは tRoomPC 0＝今まで通り）
//   04:45 −20 では act bot --mobile 4本中2本が二の丸で城兵に囲まれ倒れ（埋めの組が減り城兵が本人へ寄る）→ −16：山250（15秒刻み 242〜250）・−12 は山255 で上限越え
if (TK_FUJIN.takato) Object.assign(TK_FUJIN.takato, { tRoom: -16, tRoomPC: 0 });

const baseSetup = takato.setup;
// 12/18 クラウド F10（重さ d14・高遠）：皺の布に乳の輪を足した形（mergeGeometries の作り）は、元の形の印 userData.unitFlag を持たず、
//   兵の指物が束（units.js batchWalk の指物の束）に入らず一本ずつ描かれていた（d14 の 20秒で一コマ 20 回・影も一本ずつ）。
//   印だけを写し、同じ材質・同じ形のまま束で描く。?f10cloth=1 の時だけ（既定は前の通り）
const F10CLOTH = typeof location !== 'undefined' && /[?&]f10cloth=1(&|$)/.test(location.search);
const baseUpdate = takato.update;
const baseTint = takato.world.tint;
const baseGuide = takato.guideMarker;
const baseBot = takato.botBrain;
const baseClampCamera = takato.clampCamera;
// 11/2 点付け（木・草が板の切り絵・乱戦が薄い）：25秒のカメラ（99,0 から東）の前、寄せ道の東の雑木の幹と板の葉が、奥の押し合いを隠していた。
//   その一帯（x 104〜140・z -8〜26）だけ木を立てない（木の数は他へ回る。形と描く回数は同じ）。
{
  const baseDensity = takato.world.treeDensity;
  takato.world.treeDensity = (x, z) => (x > TW.wx(104) && x < TW.wx(140) && z > -8 && z < 26 ? 0 : baseDensity(x, z));   // 12/09 K834：広げた所で
}
// 稲生と同じ表示の指定。攻城の道順・兵数・打ち合いは既存のまま使う。
Object.assign(takato, {
  missionSingleLine: true, hideMissionDots: true, hideGuideSteps: true,
  quietMiss: true, inouFeel: true, noPlayerFoot: true, noDodgeCard: true,
  // 始まりの札の間に顔を撮れなくても、黒い影を戦の終わりまで残さない。
  waitForPortrait: true,
  noSiegeCards: true, enemyTriangleSigns: false, nearbyAllySignLimit: 0,
  // 画面内の物見・竹束の札も、右上の任務や釦を避ける。
  keepBattleSigns: true,
  // 通し確認：本丸の密集で赤い印が隣の兵を覆う。命中時の拡大も終えた形に上限を掛ける。
  foeSignMaxPixels: 28,
  enemySignMaxPixels: 28,
  // 11/4 p100（kaito AS・AV15）：行き先は金の▼一つ。ついていく相手の青い▼を重ねない。
  noLeaderFollow: true,
  // 11/4 jin（kaito 10/23・BH6）：▼の上に字を出さない。敵を指す札と矢印も出さない（敵は頭上の▼で分かる）。
  // 11/6 fix61（九1・五3）：行き先の▼には距離を m で添える（goalSignBare をやめる。名の字は goalSignNoLabel で出さない）。
  goalSignNoLabel: true, goalSignBare: false, meleeGuide: () => false,
  goalSignOnly: true, goalSignTriangle: true,   // 画面の外でも回る矢印にせず、金の▼一つで示す。
  // 共通の「味方の小勢・敵の小勢」は足さない（kaito AQ6・AW6：5人ほどの小隊を湧かせない）。
  frontlineDensity: false,
  missionPinCaption: '', missionDetail: () => '', missionStatus: () => '',
  // 名乗り・決死の守り・使番の知らせは、戦の最中にも本人へ届かせる。
  battleDialogue: true,
  speechAllowed: (rt, who, text) => rt.over || !!rt.flags.ending ||
    /^(森長可|織田信忠|仁科盛信|はな（諏訪勝右衛門の妻）|使番|使いの僧|毛利長秀)$/.test(who) ||
    who === '足軽' && (!!rt.flags.k15on || text === '二の丸にも槍が並んでおる！　油断するな！'),
  bannerAllowed: (rt, text) => rt.over || !!rt.flags.ending || text === '本丸の決死の守り',
  // 11/4 p100（kaito AR1・AT16）：どこで何をするかを一行で。「味方と進め」「ここを守れ」のような分からない言い方をしない。
  // 始まりの札の「勝つには」は②③だけでなく、本丸までの勝ち筋を一行で。
  introGoal: '大手門・三の丸・二の丸を抜け、本丸の旗へ進め',
  missions: ['大手門へ攻め寄せよ', '大手門前で城兵を迎え撃て', '曲輪の城兵を退けよ', '曲輪の門を破れ', '本丸の主殿へ進め', '主殿の奥の間へ進め'],
  missionOf(rt) {
    const F = rt.flags;
    if (F.retreatTo || roomExit(rt)) return 0;
    if (F.honFell && F.C.kuruwa.hon.test(rt.player.u.pos.x, rt.player.u.pos.z)) {
      if (F.keep.down || F.lordDying) return 1;
      return takatoNearestFoe(rt) ? 2 : 5;
    }
    // 出撃前は大手道の角を順に示す。迎撃の印へ切り替えるのは城兵が打って出てから。
    if (!F.sanFell && (F.sallyOut || F.sallyUntil)) return 1;
    // 開戦直後も大手道を案内する。城兵の出撃前は味方の列で待たせない。
    if (F.step < 1) return 0;
    const guide = baseGuide(rt);
    if (guide === '_gate') return 3;
    // 塀の外では道順を守り、中へ入ったら残る守兵を探す。
    const zone = F.niFell ? 'hon' : F.sanFell ? 'ni' : 'san';
    if (F.C.kuruwa[zone].test(rt.player.u.pos.x, rt.player.u.pos.z) && takatoNearestFoe(rt)) return 2;
    return F.honFell ? 4 : 0;
  },
  missionHeading(rt) {
    if (rt.over || rt.flags.ending) return rt.tracker.main ? '高遠城を攻め落とした' : '味方と退け';
    // 11/4 kaito AW3：目標は段ごとに一つの言い方で固定。退く・手当て・討てなどの案内で書き換えない。
    return takatoStageText(rt);
  },
  commanderTarget(rt) {
    const u = this.commanderSignTarget(rt);
    return u && !u.noTarget && !u.invuln ? u : null;
  },
  // 盛信は主殿で最期を迎える。攻撃できない城将を『倒せ』の相手にはしない。
  commanderSignTarget(rt) {
    const F = rt.flags, u = F.keep?.lord;
    return !rt.over && !F.ending && !F.keep?.down && takatoFighter(u) ? u : null;
  },
  namedGuideTarget(rt) { return this.commanderSignTarget(rt); },
  foeMarkVisible: (rt, u) => u === rt.flags.keep?.lord,
  missionSignTarget(rt) {
    if (this.missionOf(rt) === 2) return takatoNearestFoe(rt);
    // 11/10 関所の3：斬り合いの間は移動先を消す（guideMarker）。代わりに目の前の相手へ頭上の▼を出し、案内を切らさない。
    const F = rt.flags, foe = F.closeFoe;
    return !F.retreatTo && !F.honFell && !rt.over && !F.ending && foe?.alive && takatoFighter(foe) ? foe : null;
  },
  missionEnemyLabel: () => '城の守兵',
  missionPin(rt) {
    const F = rt.flags, me = rt.player.u;
    if (rt.over || F.ending || !me.alive) return null;
    if (rt.player.treating || rt.player.treatmentReady) return null;
    const q = F.standardPin;
    if (!q) return null;
    q.unit = null; q.enemy = false; q.marker = null; q.key = ''; q.label = '';
    // 城兵の頭上印とは分け、斬り合い中も通れる道の行き先を一本残す。
    q.route = true; q.hideDistance = 0;
    q.defend = q.waiting = q.approach = q.follow = q.gate = false;
    q.arrived = false; q.r = q.hide = 2;
    // 包囲の段では、城門への道順より物見・竹束の行き先を先に示す。
    if (F.k15stage === 'kakoi' && F.k15on && !F.retreatTo && !roomExit(rt)) {
      const at = F.k15at?.at();
      // 11/10 関所の3：物見・竹束置きに着いた後の話の間（次の行き先が出るまで）も、着いた所にピンを残す。
      if (!at) {
        // 夜明けの場面の直後（最初の下知の前）は、これから上がる物見の土手を示す。
        const last = F.tkKakoiLast || { x: TW.wx(132), z: 4, label: '物見の土手' };
        q.x = last.x; q.z = last.z; q.key = 'k15'; q.label = last.label; q.waiting = true; q.r = q.hide = 6;
        q.arrived = Math.hypot(me.pos.x - q.x, me.pos.z - q.z) < 6;
        return q;
      }
      q.x = at.x; q.z = at.z; q.key = 'k15';
      q.marker = rt.markers.find(m => m.id === 'k15') || null;
      // 物見・竹束の地名を印にも渡し、総攻めの大手門と取り違えさせない。
      q.label = (typeof q.marker?.label === 'function' ? q.marker.label() : q.marker?.label) || '';
      q.reach = F.k15at.r;
      F.tkKakoiLast = { x: at.x, z: at.z, label: q.label };
      return q;
    }
    const stage = this.missionOf(rt);
    let point = null;
    if (stage === 1) {
      q.label = F.honFell ? '本丸の旗' : '大手門';
      if (F.honFell) point = F.honPost;
      else {
        // 出撃する城兵を受ける場所は、既存の味方の槍の列に合わせる。
        const marker = rt.markers.find(m => m.id === 'sally');
        point = marker && (typeof marker.pos === 'function' ? marker.pos() : marker.pos);
        // 先手が崩れて迎撃の印が消えても、討たれた隊の位置へ案内しない。
        // 今も戦える後詰・第二陣の槍の列へ引き継ぐ。
        if (!point) {
          let best = Infinity;
          for (const u of rt.army.units || []) {
            const g = u.group;
            if (!g || g.routed || u.noTarget || !takatoFighter(u) ||
                g !== F.oteSpear?.real && g !== F.reserve?.real && g !== F.dan2?.real ||
                Math.abs(u.pos.y - me.pos.y) >= 3 || rt.army.wallBetween(me.pos, -1, u.pos)) continue;
            const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
            if (d < best) { best = d; point = u.pos; }
          }
          if (!point) point = F.roadGuide;
        }
        q.label = '大手門前の槍の列';
      }
      // 守る範囲を白い破線の大きな輪で囲まない（10/29 採点）。ピン一つで示し、着いたかの判定の広さは保つ。
      q.waiting = true; q.defend = false; q.r = q.hide = 1;
      // 城主の最期の後は、勝利判定と同じ十八メートルを到着済みにする。
      q.reach = F.honFell ? (F.keep.down || F.keepFell || F.lordState === 'dead' ? 18 : 14) : 6;
    } else if (stage === 5) { point = F.keep.guide(); q.label = '主殿の奥の間'; }
    else {
      const id = this.guideMarker(rt), marker = rt.markers.find(m => m.id === id);
      point = marker && (typeof marker.pos === 'function' ? marker.pos() : marker.pos);
      q.marker = marker || null; q.key = id; q.gate = id === '_gate' || !!point?.gate;
      if (!F.retreatTo && !roomExit(rt))
        q.label = point?.gate?.name || (F.niFell ? '本丸門' : F.sanFell ? '二の丸の土橋' : '大手門');
    }
    if (!point) return null;
    q.x = point.x; q.z = point.z;
    q.arrived = q.waiting && Math.hypot(me.pos.x - q.x, me.pos.z - q.z) < (q.reach || q.r) &&
      Math.abs(me.pos.y - (point.y ?? rt.world.heightAt(q.x, q.z))) < 3 &&
      (!F.honFell || F.C.kuruwa.hon.test(me.pos.x, me.pos.z)) &&
      !rt.army.wallBetween(me.pos, -1, point);
    q.reach = 0;
    return q;
  },
});
// 史実の順（大手へ寄せる → 打って出た城兵を受ける → 退く後ろに続き三の丸へ → 二の丸 → 本丸 → 旗を守る）の一行。
// 11/5：一行の頭に時の順の番号①〜⑥（kaito 三3）。⑤⑥は居場所で字を変えず、段ごとに一つの言い方で固定する（三1・AW3）。
const TK_STAGE_TEXT = ['①　東の大手道から、大手門へ寄せよ', '②　大手門前で、城兵を迎え撃て', '③　退く城兵を追い、大手門から三の丸へ入れ',
  '④　土橋を渡り、二の丸門を抜けよ', '⑤　本丸門を破り、主殿の奥の間へ進め', '⑥　本丸の旗に集まり、味方と守れ'];
function takatoStageText(rt) {
  const F = rt.flags, g = F.gates || {};
  if (F.k15stage === 'kakoi' && F.k15on) {
    if (F.k15at?.id === 'tk-look') return '物見の土手から、高遠城を見よ';
    if (F.k15at?.id === 'tk-tabaya') return '陣の脇の竹束置き場へ進め';
    if (F.k15at?.id === 'tk-taba') return '竹束の列へ進め';
    return /[?&]k1211tk=0(&|$)/.test(globalThis.location?.search || '') ? '物見の土手で、使いの僧の返事を待て' : '物見の土手から、戻る使いの僧を見よ';   // 12/11 クラウド（kaito_play_1211 の7）：待ての字を出さない
  }
  let lv = F.honFell && (F.keep.down || F.lordDying) ? 5 : F.niFell ? 4 : F.sanFell ? 3
    : F.sallyOut || F.sallyUntil ? 1 : F.sallyReturning || F.sallyBegun || g.oteInner?.opened ? 2 : 0;
  // 旧い表示の読み口も、城兵の全滅だけで②を済ませない。
  if (lv > 1 && !receivedSally(F)) lv = 1;
  // 段は戻さない（打って出た城兵が一時途切れても、前の一行へ戻して迷わせない）。
  F.tkStage = Math.max(F.tkStage || 0, lv);
  return TK_STAGE_TEXT[F.tkStage];
}
const takatoFighter = (u) => !!u?.alive && u.hp > 0 && !u.gone && !u.dying &&
  !u.downed && !u.woundOut && !u.rearWound && !u.fleeing;
// 門の向こうや別の曲輪へ直進させず、現在の持ち場で最寄りの残敵を示す。
function takatoNearestFoe(rt) {
  const F = rt.flags, me = rt.player.u;
  const zone = F.niFell ? 'hon' : F.sanFell ? 'ni' : 'san';
  if (F.standardFoeZone === zone && F.standardFoeAt <= rt.t && rt.t < F.standardFoeAt + .25 &&
      (F.standardFoe === null || takatoFighter(F.standardFoe) && !F.standardFoe.noTarget)) return F.standardFoe;
  F.standardFoeAt = rt.t;
  F.standardFoeZone = zone;
  let closest = null, best = Infinity;
  for (const u of rt.army.units) {
    if (u.team === me.team || !takatoFighter(u) || u.noTarget || u.isStruct || u.civ ||
        u.group?.hidden || u.group?.routed || u.type === 'dummy' || u.type === 'porter' ||
        !F.C.kuruwa[zone].test(u.pos.x, u.pos.z) || Math.abs(u.pos.y - me.pos.y) > 3 ||
        !F.honFell && nakaFind(u.pos.x, u.pos.z)) continue;
    const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
    if (d < best && !rt.army.wallBetween(me.pos, -1, u.pos)) { closest = u; best = d; }
  }
  F.standardFoe = closest;
  return closest;
}
// 曲輪を取るまでは、番所の中を休む場所にしない。迷い込んだら家具を避けて戸口へ戻る。
// 本丸を取った後の城将探しには割り込まず、最期の後は戸口を通って旗へ戻す。
function roomExit(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  if (rt.G.lord || F.honFell && !(F.keep?.down || F.keepFell) ||
      F.ending || rt.over || !rt.player.u.alive) return null;
  const room = nakaRoomAt(p.x, p.z, p.y);
  if (room && room.lv.k !== 0) { F.exitRoom = null; return null; }
  if (room) F.exitRoom = room.I;
  const I = F.exitRoom;
  if (!I || I.disabled) return null;
  // 11/29 クラウド 高遠：戸口の外一歩（1m）まで踏まないと印が残り、act bot（mem=4）700秒で戸口の前に着いても六秒なにも起きない★★。
  //   部屋を出て戸口の四m 内に来たら着いたと見る
  if (!room && Math.hypot(p.x - I.doorOut.x, p.z - I.doorOut.z) < 4) {
    F.exitRoom = null; return null;
  }
  const q = F.roomExitPoint;
  if (!room) { q.x = I.doorOut.x; q.z = I.doorOut.z; q.y = rt.world.heightAt(q.x, q.z); return q; }
  const dx = p.x - I.x, dz = p.z - I.z, lv = room.lv;
  interiorWaypoint(lv.layout, dx * I.c - dz * I.s, dx * I.s + dz * I.c,
    I.door.lx, I.door.side * (lv.d / 2 + .8), F.roomExitLocal);
  q.x = I.x + F.roomExitLocal.x * I.c + F.roomExitLocal.z * I.s;
  q.z = I.z - F.roomExitLocal.x * I.s + F.roomExitLocal.z * I.c;
  q.y = lv.y;
  // 家具を避ける途中の印に着いたら、通れる戸口の先へ印を進める。
  if (Math.hypot(p.x - q.x, p.z - q.z) < 1.5 &&
      !rt.army.wallBetween(p, -1, I.doorOut)) {
    q.x = I.doorOut.x; q.z = I.doorOut.z; q.y = rt.world.heightAt(q.x, q.z);
  }
  return q;
}
// 近い梁を画面の長方形で切らず、既存の距離による見通しだけを使う。
takato.nearSceneryScreenCut = false;
// 塀際で肩まで寄った時は、足を収めるために真下を向かない。
takato.footFrameMinDistance = 2.5;
takato.terrainLookWeight = .35;
// 束ねた板塀の面検査は待ち行列になる。狭間を視点が抜けないよう、
// 描画と同じ柱間を準備時だけ箱にし、壊れた区画はその場で除く。
function takatoCameraWalls(rt) {
  const W = rt.world, previous = W.cameraBlockFraction, boxes = [];
  for (const wall of rt.flags.C.walls) {
    if (!wall.seg || wall.h !== 2.6) continue;
    const [ax, az, bx, bz] = wall.seg, length = Math.hypot(bx - ax, bz - az);
    if (length < .01) continue;
    const tx = (bx - ax) / length, tz = (bz - az) / length;
    const count = Math.max(1, Math.round(length / (wall.samaStep || 1.5))), span = length / count;
    for (let i = 0; i < count; i++) {
      const x = ax + tx * (i + .5) * span, z = az + tz * (i + .5) * span;
      // 板の裾は坂に沿い、柱先は板の上へ六十センチ出る。
      // 柱間の中央だけの高さでは、裾と柱先を視点が通り抜ける。
      let bottom = Infinity, top = -Infinity;
      for (const u of [-.5, 0, .5]) for (const side of [-.12, .12]) {
        const y = W.heightAt(x + tx * span * u - tz * side, z + tz * span * u + tx * side);
        bottom = Math.min(bottom, y - .25); top = Math.max(top, y + wall.h + .6);
      }
      boxes.push({ wall, x, z, bottom, top, tx, tz, half: span / 2 + .04, depth: .3 });
    }
  }
  // 番所の壁も、歩行用の実物の区切りを借りて視点を止める。
  // 建物全体を箱にせず、戸口・窓・階段の開口はそのまま残す。
  for (const solid of SOLIDS) {
    if (solid.k !== 's' || solid.naka == null || solid.yTop - solid.yBot < .5) continue;
    const room = NAKA.list.find(I => I.id === solid.naka);
    if (!room) continue;
    const dx = solid.bx - solid.ax, dz = solid.bz - solid.az, length = Math.hypot(dx, dz);
    if (length < .01) continue;
    boxes.push({ room, solid, ax: solid.ax, az: solid.az, bx: solid.bx, bz: solid.bz,
      x: (solid.ax + solid.bx) / 2, z: (solid.az + solid.bz) / 2,
      bottom: solid.yBot, top: solid.yTop, tx: dx / length, tz: dz / length,
      half: length / 2 + solid.r, depth: solid.r });
  }
  // 主殿の天井も準備時に登録する。面検査の順番を待つ間に
  // 室内から屋根裏へ視点が抜け、黒い板が浮いて見えるのを防ぐ。
  for (const room of NAKA.list) {
    if (room.profile !== 'takato' || room.open) continue;
    for (const lv of room.levels) boxes.push({ room, x: room.x, z: room.z,
      bottom: lv.y + lv.h - .1, top: lv.y + lv.h + .06,
      tx: room.c, tz: -room.s, half: lv.w / 2, depth: lv.d / 2 });
  }
  W.cameraBlockFraction = function (from, to) {
    let hit = previous?.call(this, from, to) ?? null;
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    for (const b of boxes) {
      if (b.wall ? !b.wall.alive || b.wall.opened : b.room.disabled) continue;
      // 引き戸の当たりは開閉で動く。設営時の位置を残すと、開いた戸口で
      // 視点が止まり、移動先の戸はすり抜ける。箱は作り直さず実物に合わせる。
      const solid = b.solid;
      if (solid) {
        b.bottom = solid.yBot; b.top = solid.yTop; b.depth = solid.r;
        if (b.ax !== solid.ax || b.az !== solid.az || b.bx !== solid.bx || b.bz !== solid.bz) {
          const sx = solid.bx - solid.ax, sz = solid.bz - solid.az, length = Math.hypot(sx, sz);
          if (length < .01) continue;
          b.ax = solid.ax; b.az = solid.az; b.bx = solid.bx; b.bz = solid.bz;
          b.x = (solid.ax + solid.bx) / 2; b.z = (solid.az + solid.bz) / 2;
          b.tx = sx / length; b.tz = sz / length; b.half = length / 2 + solid.r;
        }
      }
      const x = from.x - b.x, z = from.z - b.z;
      // 遠い柱間は軸ごとの検査へ入れない。
      if (Math.abs(x) > Math.abs(dx) + b.half + b.depth || Math.abs(z) > Math.abs(dz) + b.half + b.depth) continue;
      let lo = 0, hi = hit ?? 1;
      for (let axis = 0; axis < 3; axis++) {
        const p = axis === 0 ? x * b.tx + z * b.tz : axis === 1 ? -x * b.tz + z * b.tx : from.y;
        const d = axis === 0 ? dx * b.tx + dz * b.tz : axis === 1 ? -dx * b.tz + dz * b.tx : dy;
        const min = axis === 0 ? -b.half : axis === 1 ? -b.depth : b.bottom;
        const max = axis === 0 ? b.half : axis === 1 ? b.depth : b.top;
        if (Math.abs(d) < .000001) {
          if (p < min || p > max) { hi = -1; break; }
        } else {
          const a = (min - p) / d, c = (max - p) / d;
          lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c));
          if (lo > hi) break;
        }
      }
      if (lo <= hi && lo <= 1 && (hit === null || lo < hit)) hit = lo;
    }
    return hit;
  };
}
// 生存中も、斜面を避けて高さを直した後に塀の裏へ視点を押し出さない。
takato.clampCamera = (rt, pos) => {
  baseClampCamera(rt, pos);
  // 主殿の中も、室内の補正後に壁・軒を越えていないか確かめる。
  // 室内だけ抜けると、最後の位置補正で黒い板の裏へ視点が戻る。
  if (rt.game?.photo || rt.player.fpK >= .5 || rt.player.mounted) return;
  const from = rt.flags.cameraHead, corner = rt.flags.cameraCorner;
  if (!from || !corner) return;
  from.copy(rt.player.u.pos); from.y += 2.05 * (rt.player.u.mesh?.scale.y || 1);
  // 補正後の中心線は残りの実測枠を使う。初めて寄る塀も待ち行列だけで見逃さない。
  let hit = rt.player.camBlockHit(from, pos, true);
  // 高さ補正前の四隅だけでは、補正後に寄る塀の横木と角を見落とす。
  // 共通の待ち行列と一コマ二本までの実測を使い、面の探索を増やさない。
  const dx = pos.x - from.x, dz = pos.z - from.z, len = Math.hypot(dx, dz) || 1;
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? -.35 : .35;
    corner.set(pos.x + dz / len * side, pos.y + (i < 2 ? .2 : -.1), pos.z - dx / len * side);
    const edge = rt.player.camBlockHit(from, corner);
    if (edge !== null && (hit === null || edge < hit)) hit = edge;
  }
  if (hit !== null) pos.lerpVectors(from, pos, Math.max(0, hit - .25 / Math.max(.25, from.distanceTo(pos))));
  // K365 クラウド36（全戦の測り直し 207・239〜248 秒）：すぐ後ろの塀・柵で頭の中（〇m）まで寄せ、本人が写らなかった。
  //   頭から〇・六m 内に来た時は、頭の後ろ一・三m を真後ろ→斜め後ろ（四十度・八十度）・低め→高めの順に探し、線の通る所へ置く。
  //   どこも塞がれば頭の上一・四m（〇・四m 後ろ）へ。地面の当たりは共通の固定カメラが後で見る
  if (Math.hypot(pos.x - from.x, pos.z - from.z) < .6 && len > .3) {
    const q = rt.flags.cameraTry || (rt.flags.cameraTry = from.clone());
    let placed = false;
    for (const lift of [.3, 1]) {
      for (const turn of [0, .7, -.7, 1.4, -1.4]) {
        const c = Math.cos(turn), s = Math.sin(turn);
        q.set(from.x + (dx * c - dz * s) / len * 1.3, from.y + lift, from.z + (dx * s + dz * c) / len * 1.3);
        if (rt.world.heightAt(q.x, q.z) + .45 > q.y) continue;
        if (rt.player.camBlockHit(from, q) === null) { pos.copy(q); placed = true; break; }
      }
      if (placed) break;
    }
    if (!placed) pos.set(from.x + dx / len * .4, from.y + 1.4, from.z + dz / len * .4);
  }
};

// 現在の大手道と門の順を使う。旧い道の座標へ戻すと、三の丸の柵へ誘導してしまう。
const offRoad = (rt) => !rt.G.lord && !rt.flags.honFell &&
  baseGuide(rt) === 'oteRoad' && rt.flags.roadGuide.returning;
// 道の端へ戻れただけで追撃へ切り替えると、同じ角と城兵の間を往復する。
// 次の角か門前まで戻り切ってから、通常の戦い方へ渡す。
const recoverRoad = (rt) => {
  const F = rt.flags;
  if (rt.G.lord || F.honFell || F.ending || rt.over || !rt.player.u.alive) {
    F.roadRecoverI = null; return false;
  }
  const guide = baseGuide(rt), i = F.guideRoadI ?? 1;
  if (F.roadRecoverI != null) {
    // 人の道案内が通過を確かめた角だけ、自動の道順にも引き継ぐ。
    F.botRoadI = Math.max(F.botRoadI ?? 1, i);
    if (guide !== 'oteRoad' || F.roadRecoverI !== i ||
        (!F.roadGuide.returning && Math.hypot(rt.player.u.pos.x - F.roadGuide.x,
          rt.player.u.pos.z - F.roadGuide.z) < 1.25)) F.roadRecoverI = null;
  }
  if (guide === 'oteRoad' && F.roadGuide.returning) F.roadRecoverI = i;
  return F.roadRecoverI != null;
};
// 安全を調べた退き先がある間は、深手でも専用の頭で印まで下がる。
// 共通の退避で近い味方へ戻すと、竹束の陰や手当ての待ちを捨ててしまう。
// 印がない時の深手・息切れは、引き続き共通の退避を使う。
takato.botEvacuating = (rt) =>
  (roomExit(rt) || !rt.G.lord && rt.flags.retreatTo && !rt.flags.ending && !rt.over && rt.player.u.alive)
    ? true : recoverRoad(rt) && !needsBreath(rt);
// 深手で列へ下がる間と決着後の退きにも、火縄の光を見て射線を外す。
takato.botCoverRetreat = true;
// 城兵との接触が早いので、構えと竹束の役目は出陣する前に伝える。
// 11/4 p100：山中城の付け入りの型。大手を攻め、打って出た城兵を受け、退く城兵に続いて門へ。
// 11/5（kaito 五4）：始まりの札は二三行の物語だけ。遊び方の説明を書かない。
// iPhone 横（844×390）の札は本文が一行しか見えないので、一行に収める。
takato.introText = () => '武田の城が次々に降る。高遠城の仁科盛信は降らぬ。織田信忠に従い、夜明けに大手門を攻める。';   // 11/17 クラウド k365-26：誰が・なぜを足す
// 11/6 六版：大手脇の物見櫓を脇の目標にしない（右上は①〜⑥の一行・▼はいつも一つ。櫓の案内の字も出さない）。
takato.noYaguraTask = true;
const coverNear = { below: .75, reach: 5, near: 8 };
const coverTired = { below: 1.01, reach: 5, near: 8 };
// 次の布を巻けるまでの待ち時間も、手当てが必要な傷として扱う。
// 待っている途中で前進へ戻し、出血したまま味方から離れさせない。
const needsBandage = (rt) => rt.player.treatmentLeft > 0 &&
  (rt.player.u.hp < rt.player.u.maxHp * .6 || rt.player.u.wounds?.bleed > .0001);
// 布が尽きた後も、血が落ち着くまでは護衛の後ろに留まる。
// 命が半分残っているだけで前進へ戻すと、出血の警告と下知が食い違う。
// 出血の自然な減衰を使い、体力の全快を待って進軍を止めることはしない。
const needsShelter = (rt) => needsBandage(rt) || rt.player.treatmentLeft <= 0 &&
  rt.player.u.wounds?.bleed > .0001;
// 退く途中も布の有無を知らせる。
const retreatTravelLabel = (rt) => rt.flags.retreatTo && !rt.flags.retreatGuarded ? rt.player.u.wounds?.bleed > .0001
    ? '出血中。敵から離れよう'
    : needsRest(rt) ? '息切れだ。敵から離れよう' : '城兵から離れよう'
  : rt.player.u.wounds?.bleed > .0001 && rt.player.treatmentLeft <= 0
    ? '布は使い切った。味方の後ろへ'
  : !rt.flags.retreatTo ? '敵を向いて味方の後ろへ'
  : needsBandage(rt) ? rt.flags.retreatSheltered
    ? '印へ下がり、止まって手当て'
    : 'まず敵から離れ、味方の後ろへ'
  : rt.flags.meleePressure ? '囲まれる前に、敵を向いて印へ'
  : '敵を向き、休む印へ退け';
// 一撃三割五分の戦で、残り三割五分まで退き始めないと次の一撃に間に合わない。
// 手当て案内と同じ六割を切ったら列へ下がる。傷と兵の強さは変えない。
// 11/19 K374 k365-cloud-50（司令塔の決め・中学生 bot：本丸の段で命が満ちたまま『休む印』と『寄せ道へ戻る』を六百八十秒行き来し刻限）：
//   気力の退きに幅を持たせる。三割五分を切って退いたら七割まで戻るまで休ませ、休み終えたら三十秒は気力では退かせない。
//   受け崩し（guardBroken）は今まで通りすぐ退く。敵の強さ・一撃三割五分・手当ての退きは変えない
const needsRest = (rt) => {
  const P = rt.player, F = rt.flags;
  if (P.guardBroken > 0) return true;
  //   休まず突きを押し続けると気力が七割へ戻らず、休む印が出たまま千秒続いた（中学生 bot 16:07）。休みは二十秒までで解き、三十秒の間へ
  if (F.restLatch) {
    if (P.sta < P.maxSta * .7 && rt.t - F.restLatchAt < 20) return true;
    F.restLatch = false; F.restCoolUntil = rt.t + 30;
  }
  if (P.sta < P.maxSta * .35 && !(F.restCoolUntil > rt.t)) { F.restLatch = true; F.restLatchAt = rt.t; return true; }
  return false;
};
// 二人の刃を受け続けてからでは退き足が間に合わない。無傷でも列へ戻る。
const needsBreath = (rt) => needsRest(rt) || rt.flags.meleePressure ||
  rt.player.u.hp < rt.player.u.maxHp * .6 || needsShelter(rt);
// 到着は一歩半手前でも認める。護衛から六歩を越えない余裕を残す。
const retreatOffsets = [2, 3.5, 4.25];
// 道から押し出された時だけ、周囲の退き先も調べる。候補は全ての探索で共用する。
const retreatField = [];
for (const radius of [6, 10, 14, 2, 3.5]) for (let i = 0; i < 8; i++) {
  const angle = i * Math.PI / 4;
  retreatField.push({ x: Math.sin(angle) * radius, z: Math.cos(angle) * radius, distance: radius });
}
// 味方が前へ出た後にも、通って来た寄せ道を退き先にできるよう準備しておく。
// 道順に四歩以内で刻み、探索中は同じ点と座標入れを使い回す。
const retreatRoad = [];
for (let i = 1; i < ROAD_OTE.length; i++) {
  const a = ROAD_OTE[i - 1], b = ROAD_OTE[i];
  const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
  for (let j = 0; j < steps; j++) retreatRoad.push({
    x: a[0] + (b[0] - a[0]) * j / steps,
    z: a[1] + (b[1] - a[1]) * j / steps,
  });
}
// 手当ては敵から八歩以上離れる必要がある。到着の誤差も含めて十歩あける。
// すでに立っている所は実際の手当てと同じ八歩。歩いて向かう先だけ到着の余裕を取る。
const bandageSpace = (rt, to, clearance = 10) => {
  for (const o of rt.army.units) {
    if (!o.alive || o.team === rt.player.u.team || o.fleeing || o.civ || o.noTarget ||
        o.isStruct || o.type === 'dummy' || o.type === 'porter' ||
        Math.abs(o.pos.y - to.y) > 3) continue;
    if (Math.hypot(o.pos.x - to.x, o.pos.z - to.z) < clearance &&
        !rt.army.wallBetween(to, -1, o.pos)) return false;
  }
  // 護衛がいても塀の鉄砲から見える所では、被弾で手当てを始められない。
  // 竹束・壁・地形で射線を防げる所を選び、門脇で待ったまま倒れるのを防ぐ。
  if (!rt.player.treatmentShelter(to)) return false;
  const probe = rt.flags.bandageProbe || (rt.flags.bandageProbe = { team: rt.player.u.team, pos: to });
  probe.pos = to;
  return retreatExposure(rt, probe) === 0;
};
// 敵が近くてまだ布を巻けなくても、まず戦える味方の後ろへ戻る。
// 敵との距離だけで選ぶと、護衛のいない野原へ退き続けてしまう。
const retreatGuard = (rt, to) => {
  const foe = rt.flags.closeFoe;
  for (const o of rt.army.units) {
    if (!o.alive || o.isPlayer || o.team !== rt.player.u.team || o.isStruct || o.civ ||
        o.fleeing || o.noTarget || o.farSim || o.woundOut || o.rearWound || o.downed ||
        o.group?.hidden || o.group?.routed || o.stagger > 0 || o.hp < o.maxHp * .35 ||
        o.type === 'dummy' || o.type === 'porter' ||
        (!needsShelter(rt) && (o.type === 'gun' || o.type === 'bow'))) continue;
    const dx = o.pos.x - to.x, dz = o.pos.z - to.z;
    if (dx * dx + dz * dz >= 4.5 * 4.5 || Math.abs(o.pos.y - to.y) > 2.5 ||
        rt.army.wallBetween(to, -1, o.pos)) continue;
    if (!foe?.alive || dx * (foe.pos.x - to.x) + dz * (foe.pos.z - to.z) > 0) return true;
  }
  return false;
};
// 11/6 描いて遊んだ（fixc1455）：手当てで退く先に大手の空堀の底を選ぶと、内の切岸に突き当たって出られず、塀の鉄砲に撃たれ続けた。
const inOteMoat = (x, z) => x > 81 && x < 89 && Math.abs(z) > 12.5 && z > -64 && z < 37;
const retreatCost = (rt, probe) => (inOteMoat(probe.pos.x, probe.pos.z) && !inOteMoat(rt.player.u.pos.x, rt.player.u.pos.z) ? 20000 : 0) +
  (bandageSpace(rt, probe.pos) ? 0 : retreatGuard(rt, probe.pos) ? 1000 : 10000) +
  // 11/18 夜50-09（act bot 164・205・212秒：③で門の外の本人の退く印が大手門の脇 (74〜78,−10) を指し、門から押し出す三の丸の備えの間合いに留まって倒れた）：
  //   三の丸を取るまで、門の外（x 76 より東）からの退き先は東（寄せ手の陣の側）を先にする。門の脇の印は他に無い時だけ
  (!rt.flags.sanFell && rt.player.u.pos.x >= 76 && probe.pos.x < 86 && probe.pos.x < rt.player.u.pos.x + 2 ? 3000 : 0) +
  // 12/05 16:30 クラウド 高遠の一時間の持ち主（act bot 1549 の 317秒 倒れ：③で退く印が (80,−4)→(72,3)→(64,3) と三の丸の奥へ動き続け、
  //   諏訪の備えの中へ退いた）：三の丸が落ちる前、三の丸の内（x 45〜82）にいる本人の退き先は、本人より西（城の奥）を他に無い時だけにする
  (!rt.flags.sanFell && rt.player.u.pos.x < 82 && rt.player.u.pos.x > 45 && probe.pos.x < rt.player.u.pos.x - 2 ? 3000 : 0) +
  // 12/05 18:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1750-c1 の 345秒 倒れ：⑤で本丸門の前 (-35,-10) に囲まれ、退く印が (-39,-10)＝
  //   本丸の仁科盛信の衆の側へ出て九秒で命60→0）：二の丸を取った後・本丸が落ちる前、二の丸の西（x −46〜20）にいる本人の退き先は、
  //   本人より西（本丸の側）を他に無い時だけにする
  (rt.flags.niFell && !rt.flags.honFell && rt.player.u.pos.x < 20 && rt.player.u.pos.x > -46 && probe.pos.x < rt.player.u.pos.x - 2 ? 3000 : 0);
// 列の兵で退路が詰まった時は横へ一歩よける余地も残す。
// 印から離れる幅は四分の一歩まで。敵・壁・切岸を横切る足は従来どおり除く。
const retreatGapAllowed = (rt, step) => {
  const p = rt.player.u.pos, q = rt.flags.retreatTo;
  step.y = rt.world.heightAt(step.x, step.z);
  return !!q && Math.hypot(step.x - q.x, step.z - q.z) <= Math.hypot(p.x - q.x, p.z - q.z) + .25 &&
    retreatClear(rt, p, step);
};
// 退き先までの線を調べる。敵の向こうにいる味方へ、斬り合いを横切って戻さない。
const retreatEdgeDrop = (rt, x, z) => {
  const floor = rt.world.heightAt(x, z);
  return floor - Math.min(rt.world.heightAt(x + 2, z), rt.world.heightAt(x - 2, z),
    rt.world.heightAt(x, z + 2), rt.world.heightAt(x, z - 2));
};
const retreatClear = (rt, from, to) => {
  // 地図の縁は視点が遠景へ出る。護衛を探す退避で端へ追い込まない。
  if (Math.max(Math.abs(to.x), Math.abs(to.z)) > rt.world.half - 12) return false;
  // 11/19 06:05 持ち主（act bot 251秒：③で門前 (81,1) に囲まれた本人の退く印が、三の丸の内 (68,-4) の諏訪の備えの中に立ち倒れた）：
  //   三の丸が落ちる前は、大手門の外にいる本人の退く先を門の内（x78 より西）に置かない
  if (!rt.flags.sanFell && from.x > 76 && to.x < 78) return false;
  // 門柱や逆茂木の中、空堀を横切る先を休む場所として示さない。
  // 既存の足場と坂の判定を使い、探索は一秒ごとのまま保つ。
  if (nakaFind(to.x, to.z) || !clearFoot(rt, to) || !localClear(rt.army, from, to, true)) return false;
  const dx = to.x - from.x, dz = to.z - from.z, l2 = dx * dx + dz * dz;
  const startDrop = retreatEdgeDrop(rt, from.x, from.z), endDrop = retreatEdgeDrop(rt, to.x, to.z);
  // 縁へ押された時は、短い一歩で落差が減る側へ戻れるようにする。
  // まだ切岸が近い足場を、長い退路の終点や休む場所にはしない。
  if (endDrop > 1.5 && !(l2 <= 3.5 * 3.5 && endDrop < startDrop - .1)) return false;
  // 終点が空いていても、途中で逆茂木や竹束の端を横切る退路は使わない。
  // 座標入れは支度時に作り、既存の足場検査と同じ間隔で使い回す。
  const step = rt.flags.retreatStep, steps = Math.max(1, Math.ceil(Math.sqrt(l2) / .75));
  // 終点だけ広くても、途中の切岸際は押し合いで空堀へ落ちる。
  // すでに縁へ押された時は、危険を増やさず広い足場へ離れる一歩を残す。
  let edgeDrop = Math.max(1.5, startDrop);
  let previousY = from.y;
  // 大手の空堀は減点だけだと、他に候補がない時に退き先へ選ばれる。
  // 緩い坂でも堀へ下ろさず、既に落ちた時は外へ戻る足を残す。
  let outsideMoat = !inOteMoat(from.x, from.z);
  for (let i = 1; i <= steps; i++) {
    step.x = from.x + dx * i / steps; step.z = from.z + dz * i / steps;
    if (inOteMoat(step.x, step.z)) {
      if (outsideMoat) return false;
    } else outsideMoat = true;
    step.y = rt.world.heightAt(step.x, step.z);
    // 道の指定で歩ける扱いの場所にも急な段差はある。堀底へ落ちる線は退路にしない。
    if (Math.abs(step.y - previousY) > .65 || !clearFoot(rt, step)) return false;
    previousY = step.y;
    const nextDrop = retreatEdgeDrop(rt, step.x, step.z);
    if (nextDrop > edgeDrop + .05) return false;
    edgeDrop = Math.max(1.5, Math.min(edgeDrop, nextDrop));
  }
  for (const o of rt.army.units) {
    if (!o.alive || o.team === rt.player.u.team || o.isStruct || o.noTarget || o.fleeing ||
        o.woundOut || o.downed || o.rearWound || o.group?.hidden || Math.abs(o.pos.y - to.y) >= 3 ||
        ((o.type === 'gun' || o.type === 'bow') && !o.sidearm)) continue;
    const start = Math.hypot(o.pos.x - from.x, o.pos.z - from.z);
    const end = Math.hypot(o.pos.x - to.x, o.pos.z - to.z);
    // 左右に挟まれた時、全員から一度に半歩離れる条件では出口への一歩も消える。
    // 敵へ近づかず横へ抜ける足を残す。刃の間合いでは構えながら退く。
    // 近づく先・敵を横切る線・手当ての安全条件は引き続き除く。
    if (end < 5 && end < start && !rt.army.wallBetween(o.pos, -1, to)) return false;
    const t = Math.max(0, Math.min(1, ((o.pos.x - from.x) * dx + (o.pos.z - from.z) * dz) / (l2 || 1)));
    if (t > 0 && t < 1 && Math.hypot(o.pos.x - from.x - dx * t, o.pos.z - from.z - dz * t) <
        Math.min(3, start - .25) && !rt.army.wallBetween(o.pos, -1, from)) return false;
  }
  return true;
};
// 既存の射線と竹束の防ぎ方で、狙われる退き先より陰を優先する（一秒に一度）。
const retreatExposure = (rt, probe) => {
  let exposed = 0;
  for (const o of rt.army.threats || []) {
    if (!o.alive || o.fleeing || o.team === probe.team || o.sidearm ||
        (o.type !== 'gun' && o.type !== 'bow') || rt.army.shotBlocked(o, probe.pos) ||
        rt.army.hiddenBehind(o, probe) || rt.army.terrainBlocks(o.pos, probe.pos)) continue;
    const sx = o.pos.x - probe.pos.x, sz = o.pos.z - probe.pos.z, sd = Math.hypot(sx, sz);
    let covered = false;
    for (const tb of rt.flags.tabas || []) {
      if (tb.team !== probe.team) continue;
      const dx = tb.x - probe.pos.x, dz = tb.z - probe.pos.z, d = Math.hypot(dx, dz);
      if (sd > 6 && d >= .05 && d <= 2.6 && (dx * sx + dz * sz) / (d * sd) > .5) { covered = true; break; }
    }
    if (!covered) exposed++;
  }
  return exposed;
};
// 危険・道しるべは、気力と間合いの字を避ける既存の配置を使う。
takato.reserveCombatCues = true;
// 隠れる先は旗とは限らない。共通の遮蔽案内が調べた場所の名を使う。
takato.coverGuidePlace = true;
// 遠い城壁が射線を遮っただけの野原を、物陰として案内しない。
// 胸と頭の射線を受ける実物が三歩以内にある場所だけ、共通の探索へ渡す。
takato.coverHitAllowed = (rt, hit, point, shooter) => !!hit.object &&
  (1 - hit.q) * Math.hypot(point.x - shooter.pos.x, point.z - shooter.pos.z) <= 3;
// 手当てへ歩く途中に「止まる」を出さず、着いてから実際の支度を伝える。
// 残り回数・被弾後の待ち・護衛・回復量は既存の判定を使う。
takato.treatmentTaskGuidance = true;
takato.treatmentApproachLabel = '手当ての印へ下がろう';
// 共通の手当て探索も、木の根元・家・竹束の中を行き先にしない。
takato.retreatPointAllowed = (rt, point) => {
  point.y = rt.world.heightAt(point.x, point.z);
  return Math.max(Math.abs(point.x), Math.abs(point.z)) <= rt.world.half - 12 &&
    retreatEdgeDrop(rt, point.x, point.z) <= 1.5 &&
    !nakaFind(point.x, point.z) && clearFoot(rt, point);
};
// 専用の退き先がない時も、共通の横歩きと画面の退避案内を同じ退路で調べる。
// 終点だけの判定では、塀際の細い足場から空堀へ下がってしまう。
// 回避の矢印も同じ道を調べる。専用の退き先がない間だけ緩い旧判定へ戻さない。
takato.dodgePointAllowed = takato.botRetreatStepAllowed = takato.retreatPathAllowed = (rt, point) => {
  point.y = rt.world.heightAt(point.x, point.z);
  return retreatClear(rt, rt.player.u.pos, point);
};
// 鉄砲への横歩きでも、専用の退路と同じく切岸・竹束・城兵を避ける。
takato.botCoverBlocked = (rt, from, to) => {
  to.y = rt.world.heightAt(to.x, to.z);
  return !retreatClear(rt, from, to);
};
// 退く印と手当ての印で、着いた後の案内をそろえる。
// 出血中に「息を整える」だけを出して、布を巻く条件を隠さない。
const restingTreatmentLabel = (rt) => {
  const p = rt.player;
  if (p.treating) return 'そのまま押し続けよ';
  if (p.treatmentReady) return '手当て';
  if (p.treatmentLeft <= 0) return p.treatmentShelter(p.u.pos)
    ? '布は尽きた。血が止まるまでここで休め'
    : '布は使い切った。敵から離れ、味方の後ろへ';
  if (!p.treatmentShelter(p.u.pos)) return '敵から離れ、戦う味方のすぐ後ろへ下がれ';
  if (p.treatmentNext > rt.t) return '味方の後ろで手当てを待て';
  if (p.u.lastHitT <= 6) return '味方の後ろで手当ての支度';
  if (p.inCombatT > 0) return '敵から離れ、息を整えよ';
  return '足を止め、狙いと攻撃をやめて手当てに備えよ';
};
takato.treatmentGuideLabel = (rt, cue) => {
  const p = rt.player;
  if (roomExit(rt)) return '戸口の印から外へ出て、味方に合流せよ';
  if (p.mounted) return '馬を降りて手当て';
  if (p.treating || p.treatmentReady) return restingTreatmentLabel(rt);
  if (!cue?.valid) return rt.flags.closeFoe?.alive
    ? '敵を向いたまま味方の列へ下がろう'
    : '道の印へ戻り、味方の列へ合流しよう';
  if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
    return '手当ての印へ下がろう';
  return restingTreatmentLabel(rt);
};
// 息を戻す退避と、敵を受ける構えを取り違えさせない。
takato.retreatGuideLabel = (rt, reached) => {
  // 共通の傷の案内からも呼ばれる。退路も追手もない野原で、架空の列へ下がらせない。
  if (!rt.flags.retreatTo && !rt.flags.closeFoe?.alive &&
      !rt.player.treating && !rt.player.treatmentReady) return needsRest(rt) && !needsShelter(rt)
    ? '足を止め、構えを解いて息を整えよう'
    : '道の印へ戻り、味方と合流しよう';
  if (!reached) return retreatTravelLabel(rt);
  if (rt.player.treating || rt.player.treatmentReady || needsBandage(rt) ||
      rt.player.u.wounds?.bleed > .0001) return restingTreatmentLabel(rt);
  return rt.flags.closeFoe?.alive ? '敵を向いたまま下がろう' : '構えを解いて息を整えよう';
};
// 横画面でも操作の説明を人物紹介より先に読む。
takato.introTaskFirst = true;
takato.compactIntro = true;
// 城兵一人への討取りの札に替えず、味方の列で受ける下知を保つ。
// 退き先や門の打ち場へ切り替わった時も、古い下知を十秒残さない。
takato.keepTaskLabel = true;
takato.keepGuardTaskLabel = true;
takato.immediateTaskChanges = true;
takato.keepCombatTask = true;
// 距離も歩数で読み、退く理由を共通の旗案内で置き換えない。
takato.distanceUnit = 'steps';
takato.keepRetreatReason = true;
// 携帯の指の絵が出ても、下がる理由と休む場所を本文に残す。
takato.keepRetreatGestureReason = true;
takato.dodgeMoveCaption = (_rt, side, rain) =>
  `${rain ? '矢玉をよける' : '敵から離れる'}。${side}へなぞる`;
takato.coverGuideLabel = '矢玉を避け、物かげへ';
takato.coverGuideTouchLabel = '長押しで\n物かげへ移動';
// 出血時にも専用の退き方を使い、実物のない「旗まで」へ言い換えない。
takato.keepWoundRetreatReason = true;
// 長い下知へ歩数を足さず、退く向きは足元の矢印で伝える。
takato.retreatMoveGesture = true;
// 寄せ道の印を隊旗と呼ばず、味方と進む下知を残す。
takato.keepFlagTravelTask = true;
// 城攻めの苦戦で、本陣の旗へ戻る共通の下知を重ねない。
takato.missionDangerText = () => '追うな！　大手門前の槍の列で城兵を迎え撃て';
// 先手の交代と壊滅を区別し、守城用の共通文へ言い換えない。
takato.retryReason = (_rt, info) => info.failureReason || null;
// 命が残っていても寄せ手が崩れれば攻めは終わる。道の印を追う案内に戻さない。
takato.retryAdvice = (_rt, info) => info.down ? ''
  : /交代/.test(info.failureReason || '') ? '味方と門へ進み、曲輪を一つずつ取ろう'
  : '城兵を追わず、味方の槍の列で迎え撃とう';
// 近い具足を部位ごとに透かすと、顔・笠・胴の内側が重なって見える。
// 視点に入る一人と本人を隠す一人だけ、既存の仕組みで描く間よける。
takato.nearAllySolidBody = true;
takato.nearAllyWholeOcclusion = true;
takato.nearAllyFadeRadius = 1.25;
takato.nearAllySightWidth = 1.1;
takato.nearHatFadeRadius = 0;
// 塀や門柱で肩へ寄った時は、足を映すために笠と地面へ向き直らない。
// 通常の引いた視点では足元の補正を保ち、敵と門が見える距離だけを空ける。
takato.footFrameMinDistance = 2.5;
// 大手の外の寄せ道（竹束の後ろ）では、目を少し上げて塀の上の櫓の屋根・塀から立つ硝煙を画面の上に入れる（10/29 採点）。
// その間だけ、足を入れるために見下ろし直さない。位置は動かさず見る先だけ。
const TK_CAM = { k: 0 };
takato.frameCamera = (rt, pos, look) => {
  const u = rt.player.u, F = rt.flags;
  const on = !F.ending && !rt.over && !rt.player.lock && !rt.player.cine && !F.sanFell && u.pos.x > 80 && Math.abs(u.pos.z) < 30;
  TK_CAM.k += ((on ? 1 : 0) - TK_CAM.k) * .1;
  rt.def.footFrameMinDistance = TK_CAM.k > .3 ? 99 : 2.5; rt.def.selfFrameMinDistance = TK_CAM.k > .3 ? 99 : 0;   // 戦の定義は写しなので、その場の写しへ書く
  if (TK_CAM.k < .01) return;
  // 目を本人の背の高さまで下げ、見る先を門の先 25m・塀の上の高さへ送る。
  const k = TK_CAM.k, vx = look.x - pos.x, vz = look.z - pos.z, d = Math.hypot(vx, vz) || 1;
  pos.y += (Math.max(rt.world.heightAt(pos.x, pos.z) + 1.2, u.pos.y + 4) - pos.y) * k;   // 10/31 竹束の上から土橋の押し合いが見える高さ
    // 竹束と堀の外の縁越しに、堀の水面の帯が覗く高さ
  look.set(look.x + (pos.x + vx / d * 25 - look.x) * k, look.y + (u.pos.y + 4.5 - look.y) * k, look.z + (pos.z + vz / d * 25 - look.z) * k);
};
// 視点の左右は手の見回しだけで決める。門への自動の向き直りはしない。
// 城兵を味方の列で受ける戦で、たまたま近い一人を護衛する任務へ替えない。
// 共通の敵へ向く・構える案内を使い、大きな盾で槍先と相手を隠さない。
takato.guardGuideAllowed = () => false;
// 槍の軌跡を細く短くし、地面を横切る白い板に見せない。
// 刃先・当たり・材質は共通のまま、既存の細帯の指定だけを使う。
takato.narrowWeaponTrail = true;
// 出陣直後でも城兵が寄ったら、上へ歩く絵より構える下知を優先する。
// 六秒の導入札は保ち、共通の移動案内だけを既存の指定で止める。
takato.openingWait = (rt) => !!rt.flags.closeFoe?.alive || !!rt.flags.retreatTo;
takato.openingLinkedLabel = '上へなぞり、味方と進む';
// 城兵の姿を太い人型と大矢印で覆わず、既存の小さい隅印を使う。
takato.compactFieldGuides = true;
// 近い城兵の全身を太い枠で隠さず、隅印と「てき」の字で示す。
// 携帯で押せる範囲と、構え・攻撃の判定は共通のまま保つ。
takato.subtleEnemyFrames = true;
takato.subtleTargetFrames = true;
// 現在の人物枠が読む指定を使う。古い細枠の指定だけでは太い全周が残る。
takato.cornerEnemyGuide = true;
// 描画を間引いた兵の古い骨位置へ枠を残さず、現在の立ち位置で示す。
takato.positionPersonGuide = true;
takato.bodyHeightGuides = true;
// 頭上の印は冒頭の二十八画素の上限を使い、後から広げない。
// 足元の本人確認は小さく保ち、退く先の印と見分ける。
takato.playerSignScale = .45;
takato.playerSignMinScale = .45;
takato.compactPlayerSign = true;
// 肩越しで本人の横へ浮く白い人形を省き、足元の輪だけで位置を伝える。
takato.playerSignBodyScale = 0;
takato.playerFootSignOnly = true;
// 開戦六秒の案内にも足元だけの指定を渡し、肩越しの横へ白い囲みを残さない。
takato.openingFootSignOnly = true;
// 小旗が下知や警告と重なる時は畳む。道の矢印と地面の到着点は残す。
takato.smallFlagAvoidNotices = true;
// 寄せ道と退き先には実物の旗がない。端の矢印と歩数も足元の印と呼ぶ。
takato.guidePlaceName = '印';
takato.edgeDestinationLabel = () => '印へ';
takato.namedGuideMarkers = true;
takato.travelGuideLabel = (rt) => takato.guideMarker(rt) === 'oteRoad'
  ? rt.flags.roadGuide.returning ? '道の印へ戻ろう' : '道の印へ進もう' : '印へ進もう';
// 肩越しで構えた本人の槍を、視界を遮る味方の槍として消さない。
takato.keepPlayerWeapon = true;
takato.compactCombatGuides = true;
// 足元の輪が近い視点で体を囲まないよう、既存の大きさ制限を使う。
takato.groundCombatMarkers = true;
// 肩越しでは人形の輪郭が本人から離れて見える。位置は既存の足元の輪で示す。
takato.noUnitContrast = true;
takato.compactFloorGuides = true;
takato.compactDestinationArea = true;
takato.compactDestinationSign = true;
// 退き先の実物の旗を大きな輪・矢印・旗の絵で三重に覆わない。
takato.compactFlagGuide = true;
takato.groundFlagGuides = true;
takato.smallTaskAreas = true;
takato.avoidWaymarkThreats = true;
takato.edgeBehindWaymarks = true;
// 安全を調べた退き先がある間は、共通の回避が別の空き地を指さないようにする。
// 矢の落下範囲から逃れる案内は共通側で引き続き優先される。
takato.routeGuidePriority = (rt) => !!(roomExit(rt) || rt.flags.retreatTo) && rt.player.u.alive &&
  !rt.over && !rt.flags.ending;
// 回避先の絵の旗を、本物の味方の隊旗と取り違えさせない。
takato.dodgeLabel = (_rt, direction, rain) => direction || (rain ? '矢の外へよけよう' : '足元の印へ下がろう');
takato.dodgeGuideLabel = (_rt, reached, rain) => reached ? 'ここで敵へ槍を向けよう'
  : rain ? '矢の外へよけよう' : '足元の印へ下がろう';
// 見回す手を出し続けず、退く先を見たら城兵と足元の小さな印を見せる。
takato.dodgeTurnLabel = (_rt, right, touch) => touch
  ? `${right ? '右' : '左'}へなぞり、退く先を見る`
  : `手元の操作器を${right ? '右' : '左'}へ動かし、退く先を見る`;
// 退き先が背後でも、大きな手の絵を繰り返して竹束の切れ目を覆わない。
// 画面端の方向矢印と退く印の案内は残す。
takato.dodgeTurnDuration = 0;
takato.dodgeGestureBelowNotices = true;
takato.compactDodgeGuide = true;
// 退く先は隊旗ではなく足元の印。短い矢印で城兵と竹束の口を空ける。
takato.escapePlaceLabel = (_rt, rain) => rain ? '矢の外の印へ' : '敵を向いて印へ下がろう';
// 押す結果を短く伝え、末尾の一字だけの折り返しと大きな空白をなくす。
takato.dodgeActionText = '長押しでよける';
takato.dodgeActionHeight = 64;
takato.compactDodgeArrow = true;
takato.retreatArrowLength = 80;
takato.dodgeAvoidNotices = true;
// 横画面で折り返した退避の札が、残りの命を覆わないようにする。
takato.retreatOrderAvoidHealth = true;
takato.guideMarker = (rt) => (rt.flags._gm = roomExit(rt) ? 'roomExit' : !rt.over && !rt.flags.ending && rt.flags.retreatTo
  ? 'fallBack' : baseGuide(rt));
takato.botRetreatWay = (rt, back) => roomExit(rt) || rt.flags.retreatTo || back;
const retreatDodgeAllowed = (rt, step) => retreatClear(rt, rt.player.u.pos, step);
takato.botBrain = (rt, inp, helpers) => {
  const exit = roomExit(rt);
  if (exit) {
    const p = rt.player;
    rt.botFollowingTaba = true;
    inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
    inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false; inp.guardHold = false;
    if (p.lock) inp.e.add('KeyQ');
    helpers.goTo(p, inp, exit.x, exit.z, .35);
    return;
  }
  // 刃の間合いを抜けても、印まで退いて息を戻す。門への前進をすぐに再開しない。
  if (rt.flags.retreatTo && !rt.flags.ending && !rt.over && rt.player.u.alive) {
    const p = rt.player, q = rt.flags.retreatTo;
    rt.botFollowingTaba = true;
    inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
    inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false; inp.guardHold = false;
    if (p.lock) inp.e.add('KeyQ');
    let foe = rt.flags.closeFoe?.alive ? rt.flags.closeFoe : null, soonest = Infinity;
    // 八歩先の城兵へ後ずさりを続けると、刃を離しても追いつかれる。
    // まだ打ち込まれていない間は駆けて離れ、間合いに入った追手へ向き直る。
    if (foe) {
      const d = Math.hypot(foe.pos.x - p.u.pos.x, foe.pos.z - p.u.pos.z);
      // 伏せた兵や塀の向こうの城兵は、今の退き口を追ってこない。
      // 古い近敵の印に構え続けず、布を巻ける後方へ離れる。
      if (foe.noTarget || foe.fleeing || foe.woundOut || foe.rearWound || foe.downed || foe.group?.hidden ||
          Math.abs(foe.pos.y - p.u.pos.y) >= 3 || d > (foe.reach || 2.8) + 1.5 ||
          rt.army.wallBetween(foe.pos, -1, p.u.pos,
            (foe.wpnKind || foe.lookWeapon) === 'spear' && d <= (foe.reach || 2.8) + .3)) foe = null;
    }
    let firstAngle = null, leftAngle = 0, rightAngle = 0, crossed = false, imminent = false;
    // 近い城兵だけを向くと、横や背から先に届く槍を受け損なう。
    // 退く足は保ち、実際に自分へ打ち込む刃のうち先に届く方を受ける。
    for (const o of rt.army.threats || []) {
      if (!o.alive || o.team === p.u.team || o.fleeing || o.noTarget || o.woundOut ||
          Math.abs(o.pos.y - p.u.pos.y) >= 3) continue;
      const atk = o.atk?.target === p.u && !o.atk.ranged && !o.atk.bow;
      const swing = o.swing?.target === p.u && !o.swing.done;
      if (!atk && !swing && !(o.charging && o.target === p.u)) continue;
      const d = Math.hypot(o.pos.x - p.u.pos.x, o.pos.z - p.u.pos.z);
      if (d > 8 || rt.army.wallBetween(o.pos, -1, p.u.pos,
          (o.wpnKind || o.lookWeapon) === 'spear' && d <= o.reach + .3)) continue;
      // 届かない空振りへの構えは駆け足を毎秒二歩へ落とす。離れた刃は追わず、
      // 目前の打ち手を受ける。間合いへ飛び込む突撃は遠くても見続ける。
      if (!o.charging && d > (o.reach || 2.8) + .6) continue;
      const soon = o.charging ? 0 : swing ? Math.max(0, o.swing.dur * o.swing.at - o.swing.t) : o.atk.t;
      // 遠い空振りの残り時間だけで、目前へ届く刃への向き直りや回避を奪わない。
      const reaches = soon <= .65 && d <= (o.reach || 2.8) + .6;
      if (reaches && !imminent || reaches === imminent && soon < soonest) {
        foe = o; soonest = soon; imminent = reaches;
      }
      if (reaches) {
        const angle = Math.atan2(o.pos.x - p.u.pos.x, o.pos.z - p.u.pos.z);
        if (firstAngle === null) firstAngle = angle;
        else {
          // 正面の一人だけとの比較では、左右から挟む二本の刃を見落とす。
          const turn = Math.atan2(Math.sin(angle - firstAngle), Math.cos(angle - firstAngle));
          leftAngle = Math.min(leftAngle, turn); rightAngle = Math.max(rightAngle, turn);
          if (rightAngle - leftAngle > Math.PI / 3) crossed = true;
        }
      }
    }
    // 城兵が近い間こそ退く。敵が離れるまで応戦を優先すると、印があっても退けない。
    if (!foe && p.treatmentReady) inp.k.add('KeyE');
    // 着いた後は足を止め、最後の被弾から六秒たつのを待つ。歩き続けると布を巻けない。
    else if (!foe && Math.hypot(p.u.pos.x - q.x, p.u.pos.z - q.z) < 1.5) return;
    else {
      // 調べた退路を歩き、列の肩が塞ぐ時だけ通れる一歩へよける。
      // 横へよけても印から大きく離れず、壁・切岸・城兵へ向かう足は選ばない。
      // 命が残る間も、追手の刃へ近づく直進を候補から外す。
      p.yaw = Math.atan2(q.x - p.u.pos.x, q.z - p.u.pos.z);
      if (Math.hypot(p.u.pos.x - q.x, p.u.pos.z - q.z) >= 1.5) inp.k.add('KeyW');
      retreatThroughGap(rt, inp, retreatGapAllowed, 1.5, true);
      if (!foe) {
        // 傷や気力で駆け足は制限されない。追手が離れた隙に印まで走る。
        // 息と手当ては、退く印へ着いて足を止めてから整える。
        inp.runHeld = inp.k.has('KeyW');
      }
      if (foe) {
        const walk = p.yaw, moving = inp.k.has('KeyW');
        // 構え・回避は廃止済み。追手がいる時こそ、調べた退路を駆けて抜ける。
        // 傷や気力で走りを制限しない本人の操作に合わせる。
        inp.runHeld = moving;
        const uncovered = p.guardBroken > 0 ||
          Math.cos(Math.atan2(foe.pos.x - p.u.pos.x, foe.pos.z - p.u.pos.z) - p.u.heading) <= .25;
        p.yaw = Math.atan2(foe.pos.x - p.u.pos.x, foe.pos.z - p.u.pos.z);
        const gap = Math.hypot(foe.pos.x - p.u.pos.x, foe.pos.z - p.u.pos.z);
        // 追手が振っていない間は向きだけ保ち、構えを解いて列へ戻る歩みと気力を保つ。
        // 背後の振りには、体が向き直る分だけ早く構える。
        const guardLead = Math.cos(p.yaw - p.u.heading) < .5 ? 1.3 : .9;
        inp.guardHold = soonest <= guardLead;
        // 退き先への歩く向きを保ち、背を向けず横歩き・後ずさりで列へ戻る。
        if (inp.k.has('KeyW')) {
          inp.k.delete('KeyW');
          // 八方向へ丸めず、安全を調べた退路の線を保つ。城兵の側へ斜めに戻らない。
          const axis = rt.takatoGuardAxis || (rt.takatoGuardAxis = { x: 0, y: 0 });
          axis.x = Math.sin(p.yaw - walk); axis.y = -Math.cos(walk - p.yaw);
          inp.axis = axis;
        }
        // 構え歩きは毎秒二歩。調べた退路と出足の余裕があれば、追手を向いたまま駆けて離れる。
        // 届く直前の刃・息切れ・塞がった退路では受けを残す。
        if (moving && !p.winded && p.sta > .5 && soonest > .35) inp.guardHold = false;
        // 印へ着いても追手が次の突きへ入る前に、気力を待たず駆けて離れる。
        // 遠い敵や順番待ちの兵だけなら、その場で手当てを待つ。
        const closing = foe.target === p.u && !foe.playerQueue && gap <= (foe.reach || 2.8) + 1;
        if (!moving && (imminent || closing) && retreatRunFromBlade(rt, inp, retreatDodgeAllowed)) return;
        // 深手や挟み撃ちでは、印へ退く道の側で刃を避ける隙間を探す。
        // 廃止された回避の気力を待たず、土橋・空堀・城兵を避けて駆ける。
        if ((crossed || uncovered || p.u.hp <= p.u.maxHp * .35) && soonest <= .35 && gap <= (foe.reach || 2.8) + .6 &&
            !p.mounted && !p.u.climb && !(p.knockT > 0)) {
          retreatRunFromBlade(rt, inp, retreatDodgeAllowed, moving ? walk : null);
        }
      }
    }
    return;
  }
  if (!recoverRoad(rt)) return baseBot(rt, inp, helpers);
  const p = rt.player, u = p.u;
  rt.botFollowingTaba = true;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
  let q = rt.flags.roadGuide;
  // 道の印が塀の向こうなら、一つ手前の角（門の口）へ戻ってから通る。塀に沿って滑り続けない。
  if (rt.army.wallBetween(u.pos, -1, q)) {
    let qi = 0, qd = Infinity;
    ROAD_OTE.forEach((pt, k) => { const d = Math.hypot(pt[0] - q.x, pt[1] - q.z); if (d < qd) { qd = d; qi = k; } });
    for (let k = qi; k >= 0; k--) {
      const pt = { x: ROAD_OTE[k][0], y: rt.world.heightAt(ROAD_OTE[k][0], ROAD_OTE[k][1]), z: ROAD_OTE[k][1] };
      if (!rt.army.wallBetween(u.pos, -1, pt)) { q = pt; break; }
    }
  }
  helpers.goTo(p, inp, q.x, q.z, 1);
  const walk = p.yaw;
  const foe = rt.army.nearestEnemy(u, 8, (o) => !o.isStruct && !o.fleeing && !o.woundOut && !o.noTarget &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !rt.army.wallBetween(o.pos, -1, u.pos,
      (o.wpnKind || o.lookWeapon) === 'spear' &&
        Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) <= o.reach + .3) &&
    ((o.atk && !o.atk.ranged && !o.atk.bow && o.atk.target === u) ||
      (o.swing && !o.swing.done && o.swing.target === u) || (o.charging && o.target === u) ||
      (o.target === u && (o.sidearm || (o.type !== 'gun' && o.type !== 'bow')) &&
        Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) <= (o.reach || 2) + .3)));
  inp.guardHold = !!foe;
  if (p.lock) inp.e.add('KeyQ');
  if (!foe) return;
  p.yaw = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
  const gap = Math.hypot(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
  if (gap <= (p.weapon === 'sword' ? 1.6 : 2.5) && !needsBreath(rt)) {
    // 道へ戻る間も、自分を狙う近い城兵には隙を見て打ち返す。遠くへは追わない。
    let opening = true;
    // 攻撃の支度中の名簿だけでは、すぐ横で次の一撃を待つ城兵を見落とす。
    // 味方・壁の向こう・戦えない兵は除き、二人目がいる間は退く足を保つ。
    for (const other of rt.army.units) {
      if (other === foe || other.team === u.team || !other.alive || other.isStruct ||
          other.fleeing || other.woundOut || other.noTarget || other.group?.hidden ||
          ((other.type === 'gun' || other.type === 'bow') && !other.sidearm) ||
          Math.abs(other.pos.y - u.pos.y) >= 3) continue;
      const d = Math.hypot(other.pos.x - u.pos.x, other.pos.z - u.pos.z);
      if (d < 8 && !rt.army.wallBetween(other.pos, -1, u.pos,
          (other.wpnKind || other.lookWeapon) === 'spear' && d <= other.reach + 0.3)) {
        opening = false; break;
      }
    }
    helpers.patientStrike(p, inp, foe, gap, opening);
    if (inp.leftPressed || p.botStrikeUntil > p.time) {
      inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
      return;
    }
  }
  if (!inp.k.has('KeyW')) return;
  inp.k.delete('KeyW');
  const axis = rt.takatoGuardAxis || (rt.takatoGuardAxis = { x: 0, y: 0 });
  axis.x = Math.sin(p.yaw - walk); axis.y = -Math.cos(walk - p.yaw);
  inp.axis = axis;
};

// 段を重ねた三角形の杉は、既存の枝張りと細い梢の形で補う。
// 門の下からも、葺き板の隙間を空や細い破片に見せない。
takato.world.gateRoofBacking = true;
// 携帯でも切岸と土橋の描く格子を歩く足場にそろえる。
takato.world.keepTerrainGrid = true;
// 隊旗の布と竿を一緒に透かし、近い白い布で城兵を隠さない。
// 10/28：透かした旗が空に浮く白い板に見えた。透かさず、布を縮めるだけにする。
takato.fadeCloseStandards = false;
takato.fadeCloseStandardFrame = false;
// 狭い寄せ道の長旗は布だけ縮め、顔の高さまで白い幕を垂らさない。
// 竿・旗持ち・隊の動きは既存のまま、ほかの戦へは広げない。
takato.standardClothScale = .72;
// 近い据え竹束も細竹の束にする。遠くは既存の軽い形へ戻す。
// 束幅・切れ目・矢玉を防ぐ範囲は変えず、共用の形と材質を使う。
takato.world.denseTabaBundles = true;
takato.world.layeredNeedles = true;
takato.world.softFarNeedles = true;
takato.world.raggedNeedles = true;
// 杉の段の底を開き、枝先を垂らす。既存の共有形を使い、平らな円盤を残さない。
takato.world.brokenNeedleTiers = true;
// 松・雑木も透ける枝房へ替える。幹と矢玉の当たり、本数は保つ。
takato.world.branchFoliage = true;
takato.world.foldedNeedleCards = true;
// 横向きにそろった松の葉房の縁も崩す。既存の共用形の設定だけを使う。
takato.world.raggedPineCrowns = true;
// 縦に立った細い葉房を、幹から外へ垂れる枝先にする。形と材質は全株で共有する。
takato.world.slopingNeedleBoughs = false; // 10/28：垂れた平たい房が棕櫚の葉の板に見えた
// 横から薄い棚になる杉の房を起こす。既存の少ない葉房を全株で共有する。
takato.world.cedarBoughs = false; // 10/28：横へ張る板の房が切り絵に見えた
// 天正十年三月二日は新暦の三月下旬・信濃の雪解け。曲輪の平場を白い砂利（雪の一枚に見えた）でなく、湿って黒ずんだ土に。
takato.world.muddyCastleFloor = 0.7;
// 曇りの雪解けの水たまりが白い板に光らないよう、映りを落とす。
takato.timeslip = { ...takato.timeslip, poolDim: .45 };
takato.world.cedarBoughPitch = .65;
takato.world.cedarBoughWidth = 1.2;
// 葉だけ枝張りを戻す。幹の寸法・位置と矢玉の当たりは変えない。
// 11/8 critic60（八1）：木の葉が大きな葉の絵を板に貼った物に見えた。枝房を小さく細かく（早春の疎らな葉）
takato.world.treeScale = { ...takato.world.treeScale, crown: .62 };
// 高画質だけ杉の全樹冠を縦長の交差板へ戻していた。既存の枝房を残す。
// 低・中画質と遠景の簡略化、幹と矢玉の当たりは保つ。
takato.world.nearCedarBranches = true;
// 切岸の岩は丸い割れ面を残し、根元を描画面へ据える。
takato.world.groundedSlopeRocks = true;
takato.world.rockDrawGround = true;
takato.world.curvedRockTufts = true;
// 亡骸の胴と手足を坂へ沿わせ、落ちた布も地面へ畳む。
takato.world.slopeContactFalls = true;
takato.world.settleFallenLimbs = true;
takato.world.slopeLitter = true;
takato.world.crumpledFlags = true;
// 近接戦では実物の刃を見せ、白い帯の面を重ねない。
takato.hideWeaponTrail = true;
// 松も枝先ごとの輪郭を崩し、水平な多角形の棚に見える房を減らす。
// 共通の形を作る時の指定だけで、木や描画の数は増やさない。
takato.world.unevenCrowns = true;
// 狭い寄せ道では、長く広がる硝煙と幹の壁で次の口を隠さない。
takato.world.gunHazeScale = .6;
takato.world.smokeFogFloor = 140;
// 現行の描画距離指定で、門と尾根の見通しを百八十メートルまで残す。
// 霧と遠景の細部を分ける共通処理へ渡し、雨と硝煙の補正も保つ。
takato.world.battleViewDistance = 180;
takato.world.groundMistScale = .25;
takato.world.nearTreeFadeRadius = 5.5;
// 門の喰違いと土橋は徒歩で攻める。武将の自動の乗馬も準備時から止める。
takato.world.noHorse = true;
takato.noHorse = true;
// 11/10 関所の5：組頭以上は自分の馬に乗れる。軍勢と名のある将は徒歩のまま（田野・比叡山と同じ）。
takato.world.playerHorse = true;
// 顔と笠を別々に透かさない。視点が体へ入る一人だけ描く間避ける。
// 既存の徒歩用処理を使い、隣の兵の具足と顔は濃く残す。
takato.nearAllySolidBody = true;
takato.nearAllyFadeRadius = 1.1;
takato.world.nearAllyFadeRadius = 1.1;
// 長柄足軽の指物は三人に一本。名のある将・旗持ち・自分の組の旗は保つ。
takato.world.ordinaryFlagStride = 3;

// 寄せる列の歩調と槍の息遣いを一人ずつずらす。敗走も脚を振り上げすぎない。
// 移動速度・槍衾の段・斬り合いの間合いと密度は保つ。
takato.world.variedMarch = true;
takato.world.strideLimit = 1.1;
takato.world.livingSpearHedge = true;
// 同時に討たれても膝の折れる間を変え、横斬りの肩と胴を斜面へ寝かせる。
takato.world.fallPaceSpread = .35;
takato.world.settleSideFalls = true;
takato.world.groundedFalls = true;
// 切岸を下りる途中の高さの遅れを、櫓や館の板床と取り違えない。
// 実際の床は共通の床判定で保ち、土の上の亡骸だけ坂へ降ろす。
takato.world.terrainContactFalls = true;
// 胴が地を打つ瞬間に一度だけ具足を鳴らし、既存の粒から低い土煙を添える。
// 板床・雨・水中は煙を出さず、近場でも全体で一秒に六十粒まで。
takato.world.contactFalls = true;
// 土画像を替えるだけでは残る升ごとの陰と凹凸を、既存の補正でならす。
// 坂の模様も連続させる。絵の読み出し・面・歩く地形は増やさない。
takato.world.softEarthCrust = true;
takato.world.subtleMudRelief = true;
takato.world.stableSlopeGrain = true;

// 11/10 関所の7（支度の待ち）：地面の色は地形を組む時と、takatoGround（支度の中）で同じ頂点にもう一度求めていた。
//   一点に高さを八回測る重い式なので、同じ (x, z, h) の答えを支度の間だけ覚えて写す（色は前と同じ）。支度の終わりに捨てる。
const tintMemo = new Map();
takato.world.tint = (x, z, h, c) => {
  const key = x + ',' + z + ',' + h, hit = tintMemo.get(key);
  if (hit) { c.setRGB(hit[0], hit[1], hit[2]); return; }
  takatoTint(x, z, h, c);
  if (tintMemo.size < 60000) tintMemo.set(key, [c.r, c.g, c.b]);
};
function takatoTint(x, z, h, c) {
  baseTint(x, z, h, c);
  const shade = .91 + .09 * Math.sin(x * .19 + z * .07) * Math.cos(z * .23)
    + .035 * Math.sin(x * .73 - z * .51);
  c.multiplyScalar(shade);
  // 残雪を真っ白な一面にしない：雪の所は小さな斑だけ残し、ほかは湿って黒ずんだ泥と土の斑に。
  const light = (c.r + c.g + c.b) / 3;
  const spot = .5 + .5 * Math.sin(x * .21 + Math.sin(z * .13) * 2.1) * Math.cos(z * .19 - x * .07);
  const wet = .5 + .5 * Math.sin(x * .11 - Math.cos(z * .09) * 1.7) * Math.sin(z * .13 + x * .04);
  const snow = Math.min(1, Math.max(0, (light - .45) / .15)) * Math.min(1, Math.max(0, (spot - .7) / .12));
  c.multiplyScalar(.7 / Math.max(1, light / .46));
  const mud = Math.min(1, Math.max(0, (wet - .45) / .3)) * .5;
  c.setRGB(c.r + (.16 - c.r) * mud, c.g + (.125 - c.g) * mud, c.b + (.085 - c.b) * mud);
  // 灰の一枚にしない：雪の消えた所に去年の枯れ草（黄土）の大きな斑と、踏まれて黒い泥の筋を（10/28 点付け「地面は灰の一枚」）。
  const dry = .5 + .5 * Math.sin(x * .057 + Math.sin(z * .083) * 2.4) * Math.cos(z * .061 - x * .029);
  const grass = Math.min(1, Math.max(0, (dry - .44) / .2)) * (1 - mud) * .85;
  c.setRGB(c.r + (.3 - c.r) * grass, c.g + (.245 - c.g) * grass, c.b + (.12 - c.b) * grass);
  const rut = Math.max(0, 1 - Math.abs(Math.sin(x * .09 + z * .31 + Math.sin(z * .05) * 1.5)) * 6) * (1 - grass) * .55;
  c.setRGB(c.r + (.07 - c.r) * rut, c.g + (.055 - c.g) * rut, c.b + (.04 - c.b) * rut);
  c.setRGB(c.r + (.46 - c.r) * snow, c.g + (.47 - c.g) * snow, c.b + (.48 - c.b) * snow);
}

// 堀の内の平場（城の地面）を、泥と残雪の斑にする。共通の式の後ろへ一行足すだけで、材質は一つのまま。
function takatoCastleMud(rt) {
  const mat = rt.world.terrain.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('castleCover = max(floorK, bankK);', `castleCover = max(floorK, bankK);
              float tkN = texture2D(tMacro, vWP.xz * 0.045 + 0.31).r, tkN2 = texture2D(tMacro, vWP.xz * 0.13 + 0.77).r;
              vec3 tkFloor = mix(vec3(0.25, 0.2, 0.15), vec3(0.15, 0.12, 0.09), smoothstep(0.42, 0.25, tkN) * 0.8) * mix(0.82, 1.12, tkN2);
              tkFloor = mix(tkFloor, vec3(0.6, 0.61, 0.6) * mix(0.9, 1.0, tkN2), smoothstep(0.7, 0.78, tkN + tkN2 * 0.3 - 0.15) * 0.8);
              // 灰の一枚にしない：雪の消えた所に去年の枯れ草の黄土の大きな斑、踏まれて黒く濡れた泥の筋（10/28 点付け）。
              float tkG = texture2D(tMacro, vWP.xz * 0.018 + 0.53).r;
              tkFloor = mix(tkFloor, vec3(0.36, 0.29, 0.14) * mix(0.8, 1.1, tkN2), smoothstep(0.5, 0.62, tkG) * 0.85);
              tkFloor = mix(tkFloor, vec3(0.07, 0.055, 0.04), smoothstep(0.36, 0.28, tkG) * 0.75);
              col = mix(col, tkFloor * castleUntint, floorK * 0.9);`);
    // 大手の前の空堀（x=85）を読めるように。底は雪解けの泥水、法面は枯れ草と残雪の筋。持ち場から最初に見える堀（10/28）。
    shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb *= col;', `
      {
        float tkZ = vWP.z, tkD = abs(vWP.x - 85.0);
        float tkRun = (step(-63.0, tkZ) * step(tkZ, -12.5)) + (step(12.5, tkZ) * step(tkZ, 36.0));
        float tkBot = tkRun * (1.0 - smoothstep(1.4, 2.6, tkD));
        float tkBank = tkRun * smoothstep(1.6, 2.8, tkD) * (1.0 - smoothstep(4.2, 5.4, tkD));
        float tkM = texture2D(tMacro, vWP.xz * 0.21 + 0.13).r;
        vec3 tkGrassBank = mix(vec3(0.34, 0.29, 0.18), vec3(0.24, 0.22, 0.14), tkM);
        tkGrassBank = mix(tkGrassBank, vec3(0.62, 0.63, 0.64), smoothstep(0.62, 0.72, tkM + sin(vWP.z * 1.7) * 0.08) * 0.75);
        col = mix(col, tkGrassBank, tkBank * 0.85);
        // 向こう岸（曲輪の側）の切岸：草でなく、掘った土の黒い濡れ肌と横の地層・縦の雨の筋。上の縁だけ残雪。
        // 寄せ手の目からは堀の底が見えず、この壁が丘に見えていた。土の壁の色で「堀の向こう岸」と読ませる（10/28）。
        float tkFar = tkRun * smoothstep(74.0, 75.5, vWP.x) * (1.0 - smoothstep(82.6, 83.6, vWP.x));
        float tkStrata = 0.5 + 0.5 * sin(vWP.y * 7.0 + tkM * 3.0);
        float tkRain = smoothstep(0.55, 0.8, texture2D(tMacro, vec2(vWP.z * 0.6, vWP.y * 0.03) + 0.27).r);
        vec3 tkCut = mix(vec3(0.15, 0.115, 0.08), vec3(0.24, 0.18, 0.12), tkStrata * 0.7);
        tkCut = mix(tkCut, vec3(0.06, 0.05, 0.04), tkRain * 0.6 + (1.0 - smoothstep(34.0, 36.0, vWP.y)) * 0.5);
        tkCut = mix(tkCut, vec3(0.6, 0.61, 0.62), smoothstep(39.4, 40.0, vWP.y) * smoothstep(0.5, 0.65, tkM) * 0.4);
        col = mix(col, tkCut, tkFar * 0.92);
        // 手前の縁の崩れ：黒い土の線で堀の切れ目を示す。
        float tkLip = tkRun * (1.0 - smoothstep(0.0, 0.9, abs(vWP.x - 89.6)));
        col = mix(col, vec3(0.08, 0.065, 0.05), tkLip * 0.8);
        vec3 tkPool = mix(vec3(0.07, 0.065, 0.06), vec3(0.16, 0.18, 0.2), smoothstep(0.35, 0.6, tkM));
        col = mix(col, tkPool, tkBot * 0.9);
        // 大手の外の寄せ道（持ち場から25秒の足元）を灰の一枚にしない：荷車の轍と溜まった雪解け水、踏み荒れの泥、道の肩の枯れ草と残雪の斑（10/28）。
        float tkOut = smoothstep(87.0, 91.0, vWP.x) * (1.0 - smoothstep(${TW.wx(132).toFixed(1)}, ${TW.wx(146).toFixed(1)}, vWP.x)) * (1.0 - smoothstep(26.0, 34.0, abs(tkZ)));
        // 土橋から大手の口までの坂も、灰茶の一枚にせず同じ雪解けの土と枯れ草の斑に（10/29 20:40 採点）。
        tkOut = max(tkOut, smoothstep(71.0, 73.5, vWP.x) * (1.0 - smoothstep(87.0, 91.0, vWP.x)) * (1.0 - smoothstep(10.5, 13.0, abs(tkZ))));
        float tkW = sin(vWP.x * 0.17) * 0.35 + sin(vWP.x * 0.41 + 1.3) * 0.12;
        float tkRut = 1.0 - smoothstep(0.1, 0.32, abs(abs(tkZ - tkW) - 1.05));
        float tkRut2 = 1.0 - smoothstep(0.1, 0.3, abs(abs(tkZ + 3.2 - tkW * 0.6) - 0.95));
        float tkM2 = texture2D(tMacro, vWP.xz * 0.09 + 0.41).r, tkM3 = texture2D(tMacro, vWP.xz * 0.11 + 0.19).r;
        // 細かすぎる斑は携帯の画面で灰に混ざる（10/28「灰の一枚」）。泥と枯れ草は八歩ほどの大きな斑に、細かな粒は別に重ねる。
        float tkFine = texture2D(tMacro, vWP.xz * 0.6 + 0.07).r;
        float tkRoad = 1.0 - smoothstep(4.5, 8.0, abs(tkZ));
        vec3 tkOutCol = mix(vec3(0.075, 0.055, 0.038), vec3(0.17, 0.12, 0.075), smoothstep(0.3, 0.6, tkM3)) * mix(0.8, 1.15, tkFine);
        tkOutCol = mix(tkOutCol, vec3(0.44, 0.35, 0.15) * mix(0.75, 1.12, tkFine), smoothstep(0.5, 0.6, tkM3 + tkM * 0.15) * (1.0 - tkRoad * 0.6));
        tkOutCol = mix(tkOutCol, vec3(0.62, 0.63, 0.64), smoothstep(0.8, 0.86, tkM2 + tkM * 0.2) * smoothstep(8.0, 12.0, abs(tkZ)) * 0.3);
        tkOutCol = mix(tkOutCol, vec3(0.05, 0.04, 0.03), max(tkRut, tkRut2 * 0.8) * 0.85);
        float tkWater = max(max(tkRut, tkRut2) * smoothstep(0.5, 0.62, tkM2), smoothstep(0.66, 0.74, tkM2) * tkRoad);
        tkOutCol = mix(tkOutCol, vec3(0.27, 0.29, 0.31) + tkM3 * 0.05, tkWater * 0.85);
        col = mix(col, tkOutCol, tkOut * 0.92);
      }
      diffuseColor.rgb *= col;`);
  };
  mat.customProgramCacheKey = () => key + '|高遠の泥と残雪';
  mat.needsUpdate = true;
}

// 城址の桜並木は明治の公園整備による。天正の城へ現代の植栽を写さない。
// 伊那市「高遠城跡の魅力をご紹介」：明治九年に桜ノ馬場から苗を移植。
// https://www.inacity.jp/kurashi/shogaigakushu_bunka/bunkazai/takatojyoseki.html
// 残雪は既存の地面の色分けに任せる。大きな半球を潰して重ねると、
// 端が地形から浮き、溶け残りでなく厚い白い板になる。

// 空堀の底は地形の泥で表す。連続した水面を重ねると川や水堀に見えるため置かない。

// 大手の空堀の向こう岸（切岸、x 78〜84.6）を、灰の滑らかな板でなく、枯れ草の株・掘れた土の筋・半ば埋まった石の斜面に（10/30 採点「切岸が灰の板一面」）。
// 地形の上に同じ形の皮を一枚かぶせ、凹凸は外へだけ出す。縁は地面の下へ潜らせて浮かせない。草の株と石は一つの形を使い回す。準備の時だけ。
function tkHash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function tkNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = tkHash(ix, iz), b = tkHash(ix + 1, iz), c = tkHash(ix, iz + 1), d = tkHash(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
// 切岸の皮・草・石の共有物は外の関数で作る（世界を持つ手の中で作ると、材質の手が閉じた戦を丸ごと抱えた。11/17 記憶の測り）
function makeTkCut() {
  // 写真の草の絵は明るさだけを使い、色は頂点の色（枯れ草・湿った土）で決める（緑の芝や灰の板にしない）。
  const skin = new THREE.MeshStandardMaterial({ map: groundDetailTex('grass'), vertexColors: true, roughness: .96, metalness: 0 });
  skin.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
      vec3 tkPh = texture2D(map, vMapUv).rgb; float tkL = dot(tkPh, vec3(0.3, 0.59, 0.11));
      diffuseColor.rgb *= mix(vec3(tkL * 2.6), tkPh * 2.2, 0.25);
      #endif`);
  };
  skin.customProgramCacheKey = () => '高遠の切岸の皮';
  // 枯れ草の株：細く尖った葉を九枚、根元から外へ反らせる（板一枚の草にしない）
  const blades = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39, lean = .25 + (i % 3) * .14, h = .55 + (i % 4) * .14, w = .035;
    const g = new THREE.BufferGeometry(), seg = 3, pos = [], idx = [];
    for (let s = 0; s <= seg; s++) {
      const t = s / seg, r = lean * t * t, ww = w * (1 - t * .9);
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r, y = h * t;
      pos.push(cx - Math.sin(a) * ww, y, cz + Math.cos(a) * ww, cx + Math.sin(a) * ww, y, cz - Math.cos(a) * ww);
      if (s) idx.push(2 * s - 2, 2 * s - 1, 2 * s, 2 * s - 1, 2 * s + 1, 2 * s);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    blades.push(g.toNonIndexed());
  }
  const tuft = mergeGeometries(blades); tuft.computeVertexNormals();
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0xa48c5e, roughness: 1, side: THREE.DoubleSide });
  // 石：角を崩した塊（箱にしない）
  //   11/8 critic60（八1）：角の立った多面体の塊に見えた。面を細かくし、頂点をつないで丸い陰に
  const rock = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('normal')), rp = rock.attributes.position;
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = .8 + tkHash(x * 3.1 + z, y * 2.7) * .25 + tkHash(x * 9.7, z * 8.3 + y) * .1; rp.setXYZ(i, x * k * 1.1, y * k * .7, z * k); }
  rock.computeVertexNormals();
  const rockMat = new THREE.MeshStandardMaterial({ map: stoneTex(), color: 0x8c8478, roughness: .92 });
  return { skin, tuft, tuftMat, rock, rockMat };
}
let TK_CUT = null;
function takatoCutSkin(rt) {
  const W = rt.world;
  if (!TK_CUT) TK_CUT = makeTkCut();
  const { skin, tuft, tuftMat, rock, rockMat } = TK_CUT;
  const X0 = 77.25, X1 = 84.8, DX = .3, DZ = .45;
  const tufts = [], rocks = [];
  const grassC = new THREE.Color(), soilC = new THREE.Color(.085, .062, .04), dryC = new THREE.Color(.36, .28, .14), darkC = new THREE.Color(.21, .16, .09);
  for (const [z0, z1] of [[11.6, 36], [-63, -11.6]]) {
    const nx = Math.ceil((X1 - X0) / DX), nz = Math.ceil((z1 - z0) / DZ), pos = [], col = [], uv = [], idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = X0 + (X1 - X0) * i / nx, z = z0 + (z1 - z0) * j / nz, y = W.heightAt(x, z);
      // 斜面の外向きの向き（地形の傾きから）
      const gx = (W.heightAt(x + .3, z) - W.heightAt(x - .3, z)) / .6, gz = (W.heightAt(x, z + .3) - W.heightAt(x, z - .3)) / .6;
      const nl = Math.hypot(gx, 1, gz), nX = -gx / nl, nY = 1 / nl, nZ = -gz / nl;
      // 縁（上の塀際・下の水際・土橋の脇・端）では地面の下へ潜らせる
      const edge = Math.min((x - X0) / .35, (X1 - x) / .8, (z - z0) / 1.6, (z1 - z) / 1.6);
      const fade = Math.max(0, Math.min(1, edge));
      // 土塊の凹凸：大きな膨らみ＋草の株の盛り上がり＋斜面に沿った小さな段（踏み跡の段）
      const lump = tkNoise(x * .45, z * .45) * .22 + tkNoise(x * 1.6 + 7, z * 1.6) * .1 + Math.max(0, Math.sin(y * 3.1 + tkNoise(z * .3, x) * 3)) * .06;
      const off = fade * (.05 + lump) - (1 - fade) * .08;
      pos.push(x + nX * off, y + nY * off, z + nZ * off);
      uv.push(z * .45, y * .45 + x * .2);
      // 色：枯れ草が主、雨で掘れた縦の土の筋と湿った裾、上の縁に少し暗い土
      const streak = tkNoise(z * .55, y * .08) * .7 + tkNoise(z * 1.7, y * .3) * .3;
      const soil = Math.min(1, Math.max(0, (streak - .56) / .14)) * .85 + Math.max(0, 1 - (y - W.heightAt(84.6, z)) / 1.4) * .6;
      const patch = tkNoise(x * .7 + 3, z * .7);
      grassC.copy(darkC).lerp(dryC, Math.min(1, Math.max(0, (patch - .3) / .4))).lerp(soilC, Math.min(1, soil));
      grassC.multiplyScalar(.85 + tkHash(x * 9, z * 9) * .3);
      col.push(grassC.r, grassC.g, grassC.b);
      if (i && j) { const a = (j - 1) * (nx + 1) + i - 1, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      // 株と石：縁から離れた所に、土の筋を避けて
      if (fade >= 1 && soil < .4) {
        const h = tkHash(x * 3.7 + 1, z * 5.3);
        if (h < .32) tufts.push([x + (tkHash(x, z * 2) - .5) * DX, z + (tkHash(z, x) - .5) * DZ, .7 + tkHash(z * 3, x) * .8]);
      } else if (fade >= 1 && tkHash(x * 2.1, z * 1.3) < .03) rocks.push([x, z, .25 + tkHash(z, x * 3) * .45]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, skin); m.receiveShadow = true; m.matrixAutoUpdate = false;
    rt.scene.add(m);
  }
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color();
  const tm = new THREE.InstancedMesh(tuft, tuftMat, tufts.length);
  tufts.forEach(([x, z, k], i) => {
    e.set((tkHash(x, z) - .5) * .3, tkHash(z, x) * 6.28, (tkHash(x * 2, z) - .5) * .3); q.setFromEuler(e);
    tm.setMatrixAt(i, mtx.compose(p.set(x, W.heightAt(x, z) - .04, z), q, s.set(k, k * (.8 + tkHash(x, z * 3) * .5), k)));
    tm.setColorAt(i, tint.setRGB(.8 + tkHash(x * 5, z) * .45, .78 + tkHash(x * 5, z) * .4, .7 + tkHash(z * 5, x) * .3));
  });
  tm.castShadow = true; tm.receiveShadow = true; rt.scene.add(tm);
  const rm = new THREE.InstancedMesh(rock, rockMat, rocks.length);
  rocks.forEach(([x, z, r], i) => {
    e.set(tkHash(x, z) * 3, tkHash(z, x) * 6.28, 0); q.setFromEuler(e);
    rm.setMatrixAt(i, mtx.compose(p.set(x, W.heightAt(x, z) - r * .6, z), q, s.set(r, r, r)));
  });
  rm.castShadow = rm.receiveShadow = true; rt.scene.add(rm);
}

// 大手の北脇の塀の内に石打棚（高さ二・二メートルの板の棚）を組み、「三の丸の鉄砲（塀の上）」の十四人を棚の上に据える。
// 寄せ手の目から、塀の上に城兵の笠と肩・筒先が並んで見える（10/30 採点「仁科勢が塀の上に数人の小さな影だけ」）。
// 棚の柱は地面から立て、浮かせない。鉄砲衆は元から動かない組（noAI）なので、足を止めるだけ。
function takatoWallStep(rt) {
  const W = rt.world, F = rt.flags, X0 = 75.5, X1 = 76.8, Z0 = 9.6, Z1 = 21.9, UP = 2.2;
  const top = (z) => Math.max(W.heightAt(X0, z), W.heightAt(X1, z)) + UP;
  const parts = [], box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g); };
  for (let z = Z0; z < Z1 - .01; z += .3) box(X1 - X0 + .1, .05, .28, (X0 + X1) / 2, top(z + .15) - .025, z + .15);   // 床板
  for (let z = Z0; z <= Z1 + .01; z += 1.76) for (const x of [X0, X1]) {
    const g0 = W.heightAt(x, z) - .15, h = top(z) - .05 - g0;
    box(.14, h, .14, x, g0 + h / 2, z);                                                                             // 柱（地面から）
    if (z + 1.76 <= Z1 + .01) box(.1, .12, 1.76, x, top(z + .88) - .11, z + .88);                                    // 桁
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ map: woodTex(), color: 0x6b5a45, roughness: .9 }));
  mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; rt.scene.add(mesh);
  const us = (F.sanGun?.real?.units || []).filter((u) => u.alive);
  us.forEach((u, i) => {
    const z = Z0 + .7 + (Z1 - Z0 - 1.4) * (us.length > 1 ? i / (us.length - 1) : .5), x = 76.25 + (i % 2) * .25;
    const y = top(z);
    u.pos.set(x, y, z); u.perch = { x, y, z }; u.heading = Math.PI / 2;
    if (u.mesh) { u.mesh.position.copy(u.pos); u.mesh.rotation.y = u.heading; }
  });
}

// 大手門の前の乱戦（10/30 採点「開戦25秒の画面が乱戦・大軍対大軍に見えない」）。
// 森長可の先手は開戦の前から大手に取り付き、塀の切れ目と木戸から打って出た城兵と、門の左右の塀際で押し合い斬り合う（高遠の大手の激戦）。
// 門の前の道（z ±3）は本人と打ち手が通れるよう空ける。本物の兵は織田二十・城方十四（総勢二百五十に収める）。
function takatoGateBrawl(rt) {
  const F = rt.flags, A = rt.army;
  const side = (team, sgn, n, x0, x1, name) => {
    const z0 = 3.6 * sgn, z1 = 10.5 * sgn, at = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
    const g = A.addGroup({ team: team ? SH.tak : SH.oda, faction: team ? 'takeda' : 'oda', name, anchor: at, facing: team ? Math.PI / 2 : -Math.PI / 2,
      order: 'hold', aggro: 7, guardLeash: 7, width: 4, morale: 100, noRout: true, noAI: true });   // 総大将の頭に回さない（塀や堀の向こうの敵へ攻めかかって止まらない）
    const list = [];
    for (let i = 0; i < n; i++) {
      const r = (Math.sin(i * 12.9898 + sgn * 78.233 + team * 37.7) * 43758.5453) % 1, k = Math.abs(r);
      const x = x0 + (x1 - x0) * ((i % 3) / 2 * .8 + k * .2), z = z0 + (z1 - z0) * ((Math.floor(i / 3) + k) / Math.ceil(n / 3));
      list.push({ type: i % 6 === 0 ? 'samurai' : 'ashigaru', n: 1, o: { x, z, flag: team ? 'takeda' : 'oda', armor: team ? 0x3a2622 : 0x2a2622 } });
    }
    A.spawn(g, list);
    // 刃は甲冑の上を滑り、組み打ちは長引く。一分余りで片が付かないよう、この塀際の斬り合いだけ兵どうしの手傷を浅くする（本人への刃も浅い）。
    // 10/30 bot：門の前の道を通る本人が塀際の城兵に囲まれて倒れた。城兵の刃をさらに浅くし、門前の道へ出て来させない。
    g.dmgMult = team ? .25 : .3;
    if (team) { g.aggro = 4.5; g.guardLeash = 4.5; }
    return g;
  };
  F.gateBrawl = [
    side(0, 1, 10, 82.6, 89.0, '大手の塀際に取り付く先手'), side(0, -1, 10, 82.6, 89.0, '大手の塀際に取り付く先手'),
    side(1, 1, 7, 78.4, 84.6, '大手の木戸から打って出た城兵'), side(1, -1, 7, 78.4, 84.6, '大手の木戸から打って出た城兵'),
  ];
}

// 11/4 p100（kaito AA・AF・AP9・AV4）：軽い作りの押し合い・塀の上の人の列・塀の内の描いただけの控えは全部やめた。
//   近づくと消える兵・足の埋まる兵を見せない。門前と曲輪で戦うのは本物の兵だけ。
function takatoFieldMelee(rt) {
  F_MELEE.list = rt.flags.fieldMelee = [];
}
const F_MELEE = { list: [] };

// 塀際の城兵を討ち果たした先手は、塀の下で立ち尽くさず、道の脇へ退いて門の破れを待つ。門が開けば三の丸へなだれ込む。
function gateBrawlTick(rt) {
  const F = rt.flags; F.brawlT = 1;
  // 落城の札の間は、勝利処理で止めた味方へ進軍の下知を出し直さない。
  if (F.ending || rt.over || !rt.player.u.alive) return;
  const open = F.gates.oteOuter.opened || F.gates.oteInner.opened || F.sanFell;
  // 門が開いたら、門前の土橋の口の軽い乱戦（takatoFieldMelee の一つ目）は城方が崩れて退く（門をくぐる道に残さない）
  if (open && !F.gateClashGone && F_MELEE.list[0]) { F.gateClashGone = true; F_MELEE.list[0].rout?.('B', { hideAfter: 20, from: 0 }); }
  // 10/31 城方の控えが打って出る時、塀際の城兵も持ち場を離れて一つの群れになり、門前の道へ一斉に押し出す。
  // 両組とも近い寄せ手と戦う。本人だけを指定すると、列から退いても組全体に追われる。
  if (F.sallyOut && !F.brawlJoined) {
    F.brawlJoined = true;
    for (let i = 2; i < 4; i++) {
      const foe = F.gateBrawl[i];
      if (!foe.units.some((u) => u.alive && !u.fleeing)) continue;
      foe.noAI = true; foe.order = 'attack'; foe.aggro = 12; foe.guardLeash = 30; foe.seekRange = 30;
    }
  }
  for (let i = 0; i < 2; i++) {
    const g = F.gateBrawl[i], foe = F.gateBrawl[i + 2], sgn = i ? -1 : 1;
    if (g.brawlStage === 2 || !g.units.some((u) => u.alive)) continue;
    if (g.brawlStage === 3) {
      // 曲輪の中では森長可の先手の脇に付いて進む（遠い城兵を探して角で止まらない）。
      const lead = F.oteSpear?.real?.units.filter((u) => u.alive) || [], c = lead.length ? lead : [rt.player.u];
      let x = 0, z = 0; for (const u of c) { x += u.pos.x; z += u.pos.z; }
      g.order = 'hold'; g.aggro = 10; g.anchor = { x: x / c.length + 2, z: z / c.length + sgn * 3 };
    } else if (open) {
      g.brawlStage = 2; g.order = 'path'; g.path = [[84, sgn * 2], [79, 0], [74.5, 0], [66, -6]]; g.pathIdx = 0; g.speed = 3.2;
      g.onArrive = (gg) => { gg.brawlStage = 3; gg.order = 'hold'; gg.anchor = { x: 66, z: -6 }; };
    } else if (!g.brawlStage && !foe.units.some((u) => u.alive && !u.fleeing)) {
      g.brawlStage = 1; g.order = 'hold'; g.anchor = { x: 89, z: sgn * 7.5 }; g.aggro = 3; g.focus = null;
    }
  }
}

// 二ノ丸の板葺きの小屋（詰所の向かい）。門と門を結ぶ道・戸口は空ける。位置は推定。
function takatoNinomaruHouses(rt) {
  // 東の二棟は縄張り側の長屋・蔵と重なるため置かない。
  for (const [x, z, w, d, r] of [[-8, -27, 6, 4, -.03]])
    rt.scene.add(hut(rt.world, x, z, w, d, r, { h: 2.2, wall: 0x7a6650, minka: false, groundedHome: true, ita: true, boardRoof: true }));
  // 寄せ手の目の高さでは、大手の塀の奥に建物の屋根が見えない（10/29 採点：二ノ丸の建物）。
  // 塀の内の両脇（大手の道・枡形は空ける）に長屋を据え、板壁と屋根を塀越しに見せる。
  const W = rt.world;
  // 11/6 時代考証（fixc1455）：多聞櫓・二重櫓は江戸の城の形（伊那市の解説：高遠の櫓は江戸の物、天正は土の城）。
  //   天正十年の武田の城の曲輪の内は、板葺きの長屋（詰所）にする。屋根は塀越しに見える高さのまま。
  rt.scene.add(hut(W, 66, 19, 5.6, 13.4, 0, { h: 3.0, wall: 0x6e5c48, minka: false, groundedHome: true, ita: true, boardRoof: true }));
  rt.scene.add(hut(W, 50, 22, 7.6, 6.0, 0, { h: 2.8, wall: 0x6e5c48, minka: false, groundedHome: true, ita: true, boardRoof: true }));
  // 11/6 描いて遊んだ（fixc1455）：当たりが無く、本人が長屋の中へ歩き入り、視点が板壁の内に埋まって画面が灰一色になった（十一2）。
  //   壁の四辺を壊れない当たりにし、視点も壁の手前へ寄せる。形・材質は増やさない。
  // 北の小屋も含める。三度未満の傾きは各辺の十センチの余白に収まる。
  const solids = [[-8, -27, 3.1, 2.1, 4.4], [66, 19, 2.9, 6.8, 5.2], [50, 22, 3.9, 3.1, 5]];
  for (const [x, z, hx, hz] of solids) {
    const P = [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz], [x - hx, z - hz]];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az);
      const s = rt.army.addStruct({ seg: [ax, az, bx, bz], nx: -(bz - az) / len, nz: (bx - ax) / len, hp: 1e6, maxHp: 1e6, team: SH.tak, name: '長屋の壁' });
      s.noTarget = true; s.wall = true; s.h = 4;
    }
  }
  const previous = W.cameraBlockFraction;
  const boxes = solids.map(([x, z, hx, hz, h]) => {
    let bottom = Infinity, top = -Infinity;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
      const y = W.heightAt(x + sx * hx, z + sz * hz); bottom = Math.min(bottom, y - .25); top = Math.max(top, y + h);
    }
    return { x0: x - hx - .2, x1: x + hx + .2, z0: z - hz - .2, z1: z + hz + .2, bottom, top };
  });
  // 板屋根は壁から七十センチ張り出す。壁の箱だけでは軒裏へ視点が入り込む。
  // 軒の高さだけに別の箱を置き、その下の道は歩行・視点とも空けておく。
  for (const [x, z, w, d, h, rot] of [[-8, -27, 6, 4, 2.2, -.03], [66, 19, 5.6, 13.4, 3, 0], [50, 22, 7.6, 6, 2.8, 0]]) {
    const c = Math.cos(rot), s = Math.sin(rot);
    let y = W.heightAt(x, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      y = Math.max(y, W.heightAt(x + sx * w / 2 * c + sz * d / 2 * s, z - sx * w / 2 * s + sz * d / 2 * c));
    const hx = Math.abs(c) * (w / 2 + .85) + Math.abs(s) * (d / 2 + .85);
    const hz = Math.abs(s) * (w / 2 + .85) + Math.abs(c) * (d / 2 + .85);
    boxes.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz,
      bottom: y + h - .25, top: y + h + (w / 2 + .7) * .42 + .25 });
  }
  W.cameraBlockFraction = function (from, to) {
    let hit = previous?.call(this, from, to) ?? null;
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    for (const b of boxes) {
      let lo = 0, hi = hit ?? 1;
      for (let a = 0; a < 3 && lo <= hi; a++) {
        const p = a === 0 ? from.x : a === 1 ? from.y : from.z;
        const d = a === 0 ? dx : a === 1 ? dy : dz;
        const min = a === 0 ? b.x0 : a === 1 ? b.bottom : b.z0;
        const max = a === 0 ? b.x1 : a === 1 ? b.top : b.z1;
        if (Math.abs(d) < 1e-6) { if (p < min || p > max) hi = -1; continue; }
        const t0 = (min - p) / d, t1 = (max - p) / d;
        lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      }
      if (lo <= hi && lo <= 1 && (hit === null || lo < hit)) hit = lo;
    }
    return hit;
  };
}

// 塀の狭間から撃つ鉄砲の白煙（10/29 採点：鉄砲の煙が見えない）。柔らかい縁の煙の絵を一枚作り、十八個の塊で使い回す。
let TK_SMOKE_TEX = null;
const TK_POOL = { rt: null, s: null };   // 戦の旗（flags）は始めに作り直されるので、今の戦の煙の束はここに持つ
function takatoSmokePool(rt) {
  if (!TK_SMOKE_TEX) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    // 一つの丸でなく、ずらした柔らかい丸を重ねて煙のもこもこを作る。
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = 18 + (i % 4) * 7, x = 64 + Math.cos(a) * (8 + i * 1.6), y = 66 + Math.sin(a) * (6 + i * 1.3);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(240,238,232,0.9)'); gr.addColorStop(.55, 'rgba(230,228,222,0.5)'); gr.addColorStop(1, 'rgba(220,218,212,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }
    TK_SMOKE_TEX = new THREE.CanvasTexture(c); TK_SMOKE_TEX.colorSpace = THREE.SRGBColorSpace;
  }
  const list = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.SpriteMaterial({ map: TK_SMOKE_TEX, transparent: true, depthWrite: false, opacity: 0, color: 0xaeaca5, fog: true, rotation: i * 1.7 });
    const s = new THREE.Sprite(m); s.visible = false; s.renderOrder = 2; s.userData = { t: 0, life: 1, vx: 1, noFreeze: true };
    rt.scene.add(s); list.push(s);
  }
  return { list, next: 0 };
}

// 大手の前の空堀を、寄せ手の目の高さでも堀と読ませる（10/28 点付け「堀を」）。
// 手前の縁は目の高さとほぼ同じで堀の底は見えないので、外の縁に逆茂木の列を並べ、堀の切れ目を枝の線で示す。
// 当たりは持たない（寄せの道と兵の動きは変えない）。形は一つの束へ、準備の時だけ。
function takatoMoatEdge(rt, batch) {
  for (const z of [16, 22.5, 29, -16, -22.5, -29, -35.5])
    sakamogi(rt.world, 91.4, z, Math.PI / 2, 5.6, batch);
}

// 一隊の敗走や玉込めを、列を離れて追えという下知にしない。
// 高遠だけの声に替え、撤収・本丸確保後と史実の会話は元のまま通す。
function takatoAssaultVoice(rt, text) {
  const F = rt.flags;
  if (F.honFell || F.ending || rt.over || !rt.player.u.alive) return text;
  const pursuit = /^(敵は総崩れじゃ|敵が背を見せた！|敵が崩れた！|敵が槍を捨てた！|敵が下がった！|敵が退いて列を組み直す|敵が息を継いでおる|敵の列が乱れておる)/.test(text);
  const reload = /^(弾込めの隙じゃ|玉込めの隙じゃ|次の玉まで間がある|撃ち終えたぞ！)/.test(text);
  const guns = text.startsWith('鉄砲の列だ');
  const spears = text.startsWith('槍衾だ');
  if (!pursuit && !reload && !spears && !guns) return text;
  if (F.retreatTo || needsBreath(rt)) return retreatTravelLabel(rt);
  if (spears) return '敵の槍の列へ入るな。味方と迎え撃て';
  if (guns) return '敵の鉄砲だ。物陰に寄り、撃ち終わりに斬り込め';
  if (reload) return F.closeFoe?.alive
    ? '敵が玉を込めておる。追わずに味方の列で迎え撃て'
    : '敵が玉を込めておる。味方と道の印へ進め';
  return '城兵が退く。深追いせず、味方の列を保て';
}

// 11/6 fix61（九1・九3・十1）：右上は目標①〜⑥（goals5.js の takato）を最初から全部並べ、済んだ物に印。
//   一行の任務札（missionSingleLine）のまま、その後に目標の札を重ねて置き換える（雑賀と同じ作り）。両軍の今の兵の数の棒も常に出す。
//   見通せる城兵には一人残らず赤い▼。印は使い回し、毎コマ作らない。
function installTakatoGoals(rt) {
  const hud = rt.hud, hudProgress = hud.progress, def = rt.def, dispose = rt.dispose;
  hud.progress = function (battle) {
    const out = hudProgress.apply(this, arguments);
    if (battle === rt && this.prog && !rt.over) {
      const one = def.missionSingleLine;
      def.missionSingleLine = false;
      try { goalsTick(this.prog, rt); } finally { def.missionSingleLine = one; }
    }
    return out;
  };
  const style = document.createElement('style');
  style.textContent = `
html:root body #hud#hud#hud.takato-goals:not(.photo) #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.takato-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.takato-goals #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.takato-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em) { display:none !important; }`;
  document.head.appendChild(style); hud.root.classList.add('takato-goals');
  rt.dispose = function (...args) {
    if (hud.progress !== hudProgress) hud.progress = hudProgress;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('takato-goals'); style.remove(); this.dispose = dispose;
    return dispose ? dispose.apply(this, args) : undefined;
  };
}
// 11/6 fix61（九3・十二1）：両軍の人数の棒は史実の規模（信忠約三万・城兵約三千）から、描く兵の討たれた分だけ減らす。
//   城兵は描いた者の生き残りの割合で三千を割り、寄せ手は描いた兵一人を同じ重み（三千÷描いた城兵）で引く。減る一方で戻らない。
takato.force = (rt) => {
  const F = rt.flags, K = F._tkForce || (F._tkForce = { seenA: new Set(), seenB: new Set(), a: 30000, b: 3000 });
  let aliveA = 0, aliveB = 0;
  for (const u of rt.army.units) {
    if (u.isStruct || u.civ || u.group?.civ || u.type === 'porter') continue;
    if (u.team === SH.tak) { K.seenB.add(u); if (u.alive && !u.gone) aliveB++; }
    else if (u.team === SH.oda) { K.seenA.add(u); if (u.alive && !u.gone) aliveA++; }
  }
  const nB = Math.max(1, K.seenB.size);
  K.b = Math.min(K.b, Math.round(3000 * aliveB / nB));
  K.a = Math.min(K.a, Math.round(30000 - Math.max(0, K.seenA.size - aliveA) * 3000 / nB));
  return { a: K.a, a0: 30000, b: K.b, b0: 3000 };
};

// ---------------- K651：戦場を建てる所（光・縄張りと城の見た目・泥・小屋・切岸・堀の縁・地面） ----------------
// 城攻めの遊び（兵・組・台詞・段）は作らない。ほかの家の同じ戦（武田編 d14 高遠城）は takatoField(rt, 0) 一つを呼び、
//   遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）
export const TAKATO_FIELD = {
  light(rt) {
    // 11/1：雪と土の平場が日なたで白く飛んでいた。元は地面の色でなく、この戦の光の強さ。
    // 日差し・空の照り返し・露出をこの戦だけ下げ、残雪と踏んだ泥の斑が読める明るさにする。
    const W = rt.world, lookOf = W.lookOf;
    W.lookOf = function (key) {
      const L = lookOf.call(this, key);
      if (key === 'night' || key === 'dusk') return L;
      L.sunI *= .55; L.hemiI *= .75;
      L.grade.exposure *= .78; L.grade.light.multiplyScalar(.92);
      return L;
    };
  },
  dressA(rt) {
    takatoCastleMud(rt);
    takatoNinomaruHouses(rt);
    takatoCutSkin(rt);
  },
  dressB(rt) {
    // 11/1 点付け「地面が一様」：大手の寄せ口（25秒の所）の土を一色にしない。踏み跡・窪みの泥・岩の根の草、半分埋めた岩（共通の stage_dress。兵は増やさない）
    dressStage(rt, { at: { x: TW.wx(101), z: 1, heading: -1.0 }, huts: 0, fence: false, flag: false, yagura: false, fire: false, clutter: 0, rocks: 0, radius: 45, wet: 0.7, trodden: 0.9, seed: 3011,
      avoid: (x, z) => Math.abs(z) < 13 && x < 96 });
    { const kb = makeKitBatch(); takatoMoatEdge(rt, kb); finalizeKitBatch(rt, kb); }
    // 裸地と切岸に同じ粒の土を使い、四角い土塊と足跡の反復を広場へ敷き詰めない。
    // 既存の共有画像だけを切り替え、残雪・踏み荒れ・血と地形の当たりは保つ。
    // 11/8 critic60（八1）：平地の土は早春の落ち葉と土の写真（world の groundPhoto）を残し、切岸の土だけ同じ粒の土に（灰色に白い小石の同じ模様だった）
    rt.world.groundU.tBank.value = dirtTex(true);
    if (!rt.world.def.groundPhoto) rt.world.groundU.tDirt.value = rt.world.groundU.tBank.value;
    // 遠景の粗い三角形が切岸を横切り、緑の四角い板として手前へ出るのを防ぐ。
    // 高遠だけ、戦場内を描く役は本来の地面へ渡す。面の数は増やさない。
    const land = rt.world.farLand, compileLand = land.material.onBeforeCompile;
    const edge = rt.world.half.toFixed(1);
    land.material.onBeforeCompile = function (shader) {
      compileLand.call(this, shader);
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
        `if (max(abs(vLW.x), abs(vLW.y)) < ${edge}) discard;\n#include <color_fragment>`);
    };
    const farPos = land.geometry.attributes.position, farColor = land.geometry.attributes.color;
    const soil = new THREE.Color();
    for (let i = 0; i < farPos.count; i++) {
      takato.world.tint(farPos.getX(i), farPos.getZ(i), farPos.getY(i), soil);
      farColor.setXYZ(i, soil.r, soil.g, soil.b);
    }
    farColor.needsUpdate = true;
    land.material.needsUpdate = true;
  },
};
export function* takatoField(rt, team = 0) {
  TAKATO_FIELD.light(rt);
  const r = yield* takatoSiegeField(rt, team);
  tintMemo.clear();
  TAKATO_FIELD.dressA(rt);
  yield;
  TAKATO_FIELD.dressB(rt);
  return r;
}
// 戦場の地形と見た目の決まり（高さ・川・道・冬の木）。他家の戦は同じ地面を使う
export const TAKATO_WORLD = takato.world;
// 戦場の物差し（曲輪の中心と門の口。castles/takato.js の縄張り）
export const TAKATO_AT = { ote: { x: 77, z: 0 }, gateNi: { x: 17, z: 10 }, gateHon: { x: -41, z: -8 }, karamete: { x: -76, z: 0 }, san: { x: 57, z: -14 }, ni: { x: 0, z: 0 }, hon: { x: -58, z: 0 }, out: { x: 115, z: 0 } };

takato.setup = function* (rt) {
  // 本の足軽：弁柄の陣笠・漆の胴・紺の小袖。形を増やさず既存の装備を使う。
  const originalAddUnit = rt.army.addUnit;
  rt.army.addUnit = function (g, o) {
    if (o.type === 'ashigaru' || o.type === 'gun' || o.type === 'bow') o = {
      ...o, armor: g.team === SH.tak ? 0x2e2620 : 0x17191c,
      hat: 'jingasa', hatColor: g.team === SH.tak ? 0x241f1a : 0x191817,
      cloth: 0x4a3a2a, lace: g.team === SH.tak ? 0x775c43 : 0x5a4630, sode: false,
    };
    return originalAddUnit.call(this, g, o);
  };
  const bark = rt.bark;
  rt.bark = function (text, warn) { return bark.call(this, takatoAssaultVoice(this, text), warn); };
  // 11/10 クラウドの流し（携帯の bot）：大手門の前で、塀の上の鉄砲に二十秒で五発（百五の傷）当たって倒れた。
  //   一発目は今のまま怖く、続けて当たる弾（前の弾から五秒の内）は三分の一の傷にする（狙いと音・煙は変えない）
  const damage = rt.army.damage;
  rt.army.damage = function (target, amount, source, options) {
    // 11/18 16:40 クラウド持ち主（act bot 499秒 倒れ）：④本丸門の手前で味方の後ろに待つ本人へ、本丸の侍・足軽の矢の雨（arrow_rain）が二秒に四本当たり命18→0。
    //   撃ち手の型が侍・足軽だと上の続けての弾の和らげに入らなかった。矢・弾の傷（kind）でも続けての和らげに入れる
    if (target === rt.player.u && source && (source.type === 'gun' || source.type === 'bow' || options?.kind === 'arrow' || options?.kind === 'gun') && amount > 0) {
      const F = rt.flags;
      if (F.tkShotAt != null && rt.t - F.tkShotAt < 5) amount *= 0.34;
      F.tkShotAt = rt.t;
      // 11/28 17:30 クラウド持ち主（act bot 584秒 倒れ）：⑤本丸の内で命9から退く印へ下がる間に矢で削られ倒れた。
      //   退く印へ向かう間（退きに従っている間）で命が三割より下なら、矢・弾の傷を半分に（狙い・音・当たる数は変えない）
      if (F.retreatTo && target.hp < target.maxHp * .3) amount *= 0.5;
    } else if (target === rt.player.u && source && amount > 0 && (rt.flags.honFell || rt.flags.sanFell) && !rt.flags.ending) {
      // 11/28 23:05 クラウド 高遠の一時間の持ち主（act bot --mobile 250秒・208秒 倒れ：④で三の丸の備え（諏訪勝右衛門）に囲まれ、
      //   十五秒で命106→9。将の一太刀17〜26と足軽の槍が続けて入った）：下の続けての刃の和らげを④（三の丸を取った後）から使う（一太刀目は今のまま）
      // 11/28 18:35 クラウド高遠の持ち主（act bot 713秒 倒れ：⑤本丸で65秒の間に侍の一太刀10〜26を八度）：
      //   ⑤で刃（矢・弾でない）の傷が前の刃から二秒の内に続けば、二つ目からは四割引きに（一太刀目は今のまま怖い・人は足さない減らさない）
      const F = rt.flags;
      if (F.tkCutAt != null && rt.t - F.tkCutAt < 2) amount *= 0.6;
      F.tkCutAt = rt.t;
    }
    // 11/29 00:50 クラウド 高遠の一時間の持ち主（act bot --mobile 162秒 倒れ：④の初めに『味方の後ろ』の印 (79,-1) に立って待つ間、
    //   三の丸の備え（諏訪勝右衛門）の足軽の槍を五十秒に七度（一つ十四）受けて命125→0）：退けと示した印の二歩半の内で待つ間は、
    //   刃の傷を半分にする（印に従った者を、印の上で討たせない。狙い・当たる数・人の数は変えない）
    if (target === rt.player.u && source && amount > 0 && rt.flags.retreatTo && !rt.flags.ending &&
        !(source.type === 'gun' || source.type === 'bow' || options?.kind === 'arrow' || options?.kind === 'gun')) {
      const q = rt.flags.retreatTo, tp = target.pos;
      // 12/05 04:58 クラウド 高遠の一時間の持ち主（act bot --mobile 0456 の 231秒 倒れ：③で大手門の脇 (83,4) から退く印 (88,5) の五m 手前で
      //   十五秒詰まる間に、塀の上の鉄砲と諏訪の足軽・将に命57→16→0）：命が半分より下なら、退く印の六m 内でも刃の傷を半分に（人・狙い・当たる数は変えない）
      const qd = Math.hypot(q.x - tp.x, q.z - tp.z);
      // 12/05 15:58 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1549 の317秒 倒れ：③で三の丸の備えの将（諏訪勝右衛門）に命93→14 を三十秒、
      //   退く印が (80,−4)→(72,3)→(64,3) と動き続けて六m 内に着けず、一太刀17を八度）：命が半分より下で退く印へ向かう間は、印との間合いを問わず刃の傷を半分に
      if (qd < 2.5 || target.hp < target.maxHp * .5) amount *= 0.5;
    }
    return damage.call(this, target, amount, source, options);
  };
  installTakatoGoals(rt);
  TAKATO_FIELD.light(rt);   // K651：この戦の光（武田の d14 と同じ所から建てる）
  { const bs = baseSetup.call(this, rt); if (bs && typeof bs.next === 'function') yield* bs; }   // K112：本の setup も段に分けた
  tintMemo.clear();
  TAKATO_FIELD.dressA(rt);   // K651：城の泥・二ノ丸の小屋・切岸の肌（武田の d14 と同じ所から建てる）
  TK_POOL.rt = rt; TK_POOL.s = takatoSmokePool(rt);
  rt.cleanupTasks?.add(() => { if (TK_POOL.rt === rt) TK_POOL.rt = TK_POOL.s = null; });   // 閉じた戦と煙の束を持ち続けない（11/17 記憶の測り）
  takatoWallStep(rt);
  takatoGateBrawl(rt);
  takatoFieldMelee(rt);
  TAKATO_FIELD.dressB(rt);   // K651：大手の土・堀の縁・切岸の土・遠景の地面（武田の d14 と同じ所から建てる）
  const F = rt.flags;
  yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
  // 主殿の戸口に武田の大幟一本。形と材質は既存の幟で共用する。
  const seatDoor = F.keep.naka?.doorOut || F.keep.spot;
  // 11/22 K564：高さ6の形は他に無く、この一本だけで幟の束を竿と布の二つ増やしていた。形は布陣の幟と同じ高さ5で作り、丈は縦の伸びで写す
  F.commanderStandard = nobori(rt.world, seatDoor.x + 1.5, seatDoor.z, 'yose_takeda_black', 5);
  F.commanderStandard.scale.y *= 6 / 5;
  rt.scene.add(F.commanderStandard);
  F.standardPin = { x: 0, z: 0, r: 2, hide: 2, silent: true, arrow: false, always: true };
  F.standardFoe = null; F.standardFoeAt = -1;
  F.closeFoe = null;
  F.meleePressure = false;
  F.cameraHead = new THREE.Vector3();
  F.cameraCorner = new THREE.Vector3();
  takatoCameraWalls(rt);
  // 討たれた兵は生きた兵の視点よけから外れる。壁際で視点が亡骸の
  // 胴へ入った時だけ、描く間は全身を避け、描いた後は共通の一覧で戻す。
  const fadeBodies = rt.player.allyFade, corpseEye = new THREE.Vector3();
  rt.player.allyFade = function (cam) {
    fadeBodies.call(this, cam);
    if (!cam || rt.game?.photo) return;
    for (const u of rt.army.dead) {
      const mesh = u.mesh;
      if (u.gone || !mesh?.visible || !u.death || mesh.position.distanceToSquared(cam.position) > 16) continue;
      mesh.worldToLocal(corpseEye.copy(cam.position));
      // 倒れた根元の回転と体格を含め、笠から脛までの近写しだけを拾う。
      if (corpseEye.y < -.2 || corpseEye.y > 2.1 ||
          corpseEye.x * corpseEye.x + corpseEye.z * corpseEye.z > .64) continue;
      this.hideNearFlag(mesh);
    }
  };
  F.exitRoom = null;
  F.roomExitPoint = { x: 0, y: 0, z: 0 };
  F.roomExitLocal = { x: 0, z: 0 };
  rt.marker('roomExit', () => roomExit(rt), '戸口から味方の列へ', { h: 1.2 });
  F.retreatTo = null;
  F.retreatPoint = { x: 0, y: 0, z: 0 };
  F.retreatStep = { x: 0, y: 0, z: 0 };
  F.retreatProbe = { team: rt.player.u.team, pos: { x: 0, y: 0, z: 0 } };
  rt.marker('fallBack', () => rt.player.u.alive && !F.ending && !rt.over
    ? F.retreatTo : null, () => !F.retreatGuarded ? '退く印' : needsBandage(rt)
      ? F.retreatSheltered ? '味方の後ろ' : '退く印'
      : F.retreatOnRoad ? '寄せ道の休み場' : '休む印', { h: 1.2 });
  rt.marker('closeFight', () => F.closeFoe?.alive && !F.retreatTo && !F.ending && !rt.over && !F.honFell
    ? F.closeFoe.pos : null, '近い城兵を受ける', { red: true, h: 1.8 });
  const roadMark = rt.markers.find((m) => m.id === 'oteRoad'), roadPos = roadMark.pos;
  // 本丸を取った後も外にいる本人には、土橋と喰違いへの案内を残す。
  // 行き先を選ぶ側と同じ条件で隠し、近い城兵がいても道の印を途切れさせない。
  roadMark.pos = () => F.retreatTo ? null : roadPos();
  // 各備え十四人の新しい配置を保つ。苦戦は竹束・援護・案内で補い、兵を間引かない。

  // 竹束を左右へ分け、兵が一人通れる切れ目を残す。寄せの速さと束の数は保つ。
  // 運ぶ間も共通の front がこの横の間隔を使い、据えた後に壁へ戻らない。
  for (const item of F.TA.items) {
    const split = Math.ceil(item.tabas.length / 2);
    for (let i = 0; i < item.tabas.length; i++) {
      const tb = item.tabas[i], old = tb.off;
      tb.off = i < split ? (i - split + 1) * 1.9 - 1.8 : (i - split) * 1.9 + 1.8;
      tb.x += Math.cos(tb.rot) * (tb.off - old);
      tb.z -= Math.sin(tb.rot) * (tb.off - old);
      placeTaba(rt, tb);
    }
  }

  yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
  // 霞で三層とも砂色にならないよう、近い尾根ほど濃い青灰色を残す。
  for (const m of rt.world.mountMats) {
    const layer = m.uniforms.layer.value;
    m.color.setHex([0x394d48, 0x566762, 0x75817f][layer]);
    m.fragmentShader = m.fragmentShader.replace('mix(c, hc, hz)',
      'mix(c, hc, min(hz, mix(0.52 + layer * 0.15, 0.88, night)))');
    m.needsUpdate = true;
  }

  // 樹冠の滑らかな円錐・饅頭の輪郭を崩す。形は木の種類ごとに共有したまま。
  for (const mesh of rt.world.treeMeshes || []) {
    if (!mesh.userData.treeFoliage) continue;
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const edge = Math.sin(x * 9 + y * 7 + z * 5) * Math.cos(z * 11 - y * 6);
      p.setXYZ(i, x * (1 + edge * .12), y + edge * .14, z * (1 + edge * .12));
    }
    p.needsUpdate = true;
    mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere();
    mesh.material.color.setHex(0x7b9169);
    mesh.material.emissive.setHex(0x172313);
    mesh.material.emissiveIntensity = .07;   // 11/1「木の切り絵」：自ら光る分を減らし、樹冠の陰影を残す
  }

  // 手持ち幟・指物も、紋ごとの材質と一つの布形を共有する。
  const clothShapes = new Map(), clothMats = new Map(), ringParts = [];
  for (const y of [.28, 0, -.28]) {
    const g = new THREE.TorusGeometry(.025, .008, 4, 8);
    g.rotateX(Math.PI / 2); g.translate(-.19, y, 0); ringParts.push(g);
  }
  const rings = mergeGeometries(ringParts);
  for (const g of ringParts) g.dispose();
  const ringColors = new Float32Array(rings.attributes.position.count * 3);
  ringColors.fill(1);
  rings.setAttribute('color', new THREE.BufferAttribute(ringColors, 3));
  for (let i = 0; i < rings.attributes.uv.count; i++) rings.attributes.uv.setXY(i, .02, .5);
  const dressFlag = (flag) => {
    if (!flag || flag.userData.takatoCloth) return;
    flag.userData.takatoCloth = true;
    const original = flag.geometry;
    if (!clothShapes.has(original)) {
      const g = original.clone(), p = g.attributes.position;
      const colors = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), free = Math.max(0, Math.min(1, (x + .18) / .36));
        const fold = x * 27 + y * 5;
        p.setZ(i, p.getZ(i) + Math.sin(fold) * .045 * free);
        p.setY(i, y - .025 * free * free);
        const shade = .84 + .16 * Math.cos(fold);
        colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = shade;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      g.computeVertexNormals();
      // 乳の輪も布と同じ一描画へ。兵ごとに小道具の描画を増やさない。
      // 旗の形によっては索引の有無や持つ値の組が乳の輪と違い、結合が null を返す（null の形で描くと最初の一枚・旗を落とす時に止まった。10/30）。
      // 索引と値の組をそろえてから結合し、それでも出来なければ皺の布だけを使う。
      let ga = g, gb = rings;
      if (!!ga.index !== !!gb.index) { if (ga.index) ga = ga.toNonIndexed(); if (gb.index) gb = gb.toNonIndexed(); }
      if (ga === rings || gb === rings) gb = gb.clone();
      for (const k of Object.keys(ga.attributes)) if (!gb.attributes[k]) ga.deleteAttribute(k);
      for (const k of Object.keys(gb.attributes)) if (!ga.attributes[k]) gb.deleteAttribute(k);
      const merged = ga.attributes.position && gb.attributes.position ? mergeGeometries([ga, gb]) : null;
      if (gb !== rings) gb.dispose();
      if (merged) { if (F10CLOTH && original.userData.unitFlag) merged.userData.unitFlag = true; if (ga !== g) ga.dispose(); g.dispose(); clothShapes.set(original, merged); }
      else { if (ga !== g) ga.dispose(); clothShapes.set(original, g); }
    }
    const base = flag.material;
    if (!clothMats.has(base)) {
      const mat = base.clone(); mat.vertexColors = true;
      mat.onBeforeCompile = base.onBeforeCompile;
      mat.customProgramCacheKey = () => base.customProgramCacheKey() + '高遠の皺';
      clothMats.set(base, mat);
    }
    flag.geometry = clothShapes.get(original); flag.material = clothMats.get(base);
  };
  const dressUnit = (u) => { dressFlag(u.flag); dressFlag(u.standardFlag); };
  for (const u of rt.army.units) dressUnit(u);
  const addUnit = rt.army.addUnit;
  rt.army.addUnit = function (...args) {
    const u = addUnit.apply(this, args); dressUnit(u); return u;
  };

  yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
  // 深手の視点は、障害物を避けて最後の一撃を見る共通処理へ任せる。

  // 開門の目印は小さな垂れ布にする。門の屋根を隠す大きな板旗にしない。
  const poleGeo = new THREE.CylinderGeometry(.035, .045, 3.5, 5);
  const flagGeo = new THREE.PlaneGeometry(.38, .8, 4, 6);
  const flagP = flagGeo.attributes.position;
  for (let i = 0; i < flagP.count; i++) {
    const x = flagP.getX(i), y = flagP.getY(i), free = (.4 - y) / .8;
    flagP.setXYZ(i, x + .23, y + 2.95, Math.sin(y * 13 + x * 9) * .055 * free);
  }
  flagGeo.computeVertexNormals();
  const poleMat = litWood({ color: 0x4b4034 });
  const flagMat = new THREE.MeshLambertMaterial({ color: 0xeee1ba, side: THREE.DoubleSide });
  F.openFlags = [];
  for (const gate of Object.values(F.gates)) {
    const s = gate.struct, x = s.seg[0] + s.nx * .7, z = s.seg[1] + s.nz * .7;
    const flag = new THREE.Group(), pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.y = 1.75;
    flag.add(pole, new THREE.Mesh(flagGeo, flagMat));
    flag.position.set(x, rt.world.heightAt(x, z), z);
    flag.rotation.y = Math.atan2(s.nx, s.nz); flag.visible = false;
    // 12/04 F05（1.11「持ち手の無い旗と竿」）：門の脇の地に刺した印の旗→門を押さえた味方の兵一人が持つ（九m の内・持つ兵がいなければ出さない）
    poleHeld(flag, 0);
    rt.scene.add(flag); F.openFlags.push({ gate, flag });
    const open = gate._openNow;
    gate._openNow = function (byForce) {
      const wasOpen = this.opened, bark = rt.bark;
      // 共通の開門通知を、この戦の任務に結び付けた一文へ置き換える。
      rt.bark = () => {};
      try { open.call(this, byForce); } finally { rt.bark = bark; }
      flag.visible = this.opened;
      if (wasOpen || rt.over || F.ending) return;
      takato.guideAssault(rt);
      const task = F.guideText || '大手の先手に続け';
      const action = byForce ? 'を破った' : 'が開いた';
      const who = this === F.gates.karamete || this === F.gates.hodoin ? '大手の先手は、' : '';
      rt.bark(`${this.name}${action}。${who}${task}`);
    };
  }

  // 薄い赤枠は高遠の間だけ。戦を離れる際に必ず元へ戻す。
  const style = document.createElement('style');
  style.textContent = `
/* 開戦前の札に行き先の印を重ねない。 */
#hud:has(#intro:not([hidden])) #goal-sign { display:none !important; }
#vignette.hurt { background: radial-gradient(ellipse at center, transparent 65%, rgba(130,12,4,.14) 100%); }
#vignette.dying, body.rm #vignette.dying { animation: none; box-shadow: inset 0 0 95px rgba(130,12,4,.24); backdrop-filter: none; -webkit-backdrop-filter: none; }
#vignette.side { opacity: .45; }
/* 照準の上は任務と台詞が使う。攻撃の距離は照準の下で読む。 */
#hud.spaced-combat-cues #crosshair .range-cue { top:36px; bottom:auto; }
/* 敵味方を一軍ずつ読む。広い画面でも「武」と「田軍」を分けない。 */
#hud #intro .card .sides { display:grid; grid-template-columns:1fr; gap:4px; letter-spacing:0; }
#hud #intro .card .sides em { display:none; }
/* 長い傷の文で格子を押し広げず、命の帯と残量を下地に収める。 */
html body #hud .bl #h-hp.hp {
  grid-template-columns:minmax(0,1fr) max-content !important;
  width:min(280px,calc(100vw - 40px)); min-width:0 !important;
}
html body #hud .bl #h-hp.hp > :is(i,em) {
  min-width:0; max-width:100%; box-sizing:border-box;
}
html body #hud .bl #h-hp.hp em {
  white-space:normal !important; word-break:normal !important; overflow-wrap:anywhere !important;
  font-size:max(16px,calc(16px * var(--text-scale,1))) !important; line-height:1.5;
}
html body #hud .bl #h-hp.hp em svg { width:18px; height:22px; }
/* 今の印を隠した時も、補足の二列目で本文の幅を奪わない。
   退く下知・補足・距離を一段ずつ、札いっぱいの幅で読む。 */
html body #hud #battle-notices #objectives:not(.expand) li.cur {
  display:block !important; width:100%; min-width:0; box-sizing:border-box;
}
html body #hud #battle-notices #objectives:not(.expand) li.cur :is(.obj-text,.obj-now,small) {
  display:block; width:auto !important; min-width:0 !important; max-width:100% !important;
  white-space:normal !important; overflow-wrap:anywhere; word-break:normal;
}
/* 任務を地面へ移す共通の指定より、この戦の一列の知らせを優先する。
   固定位置の札と欄内の警告が別々の高さを使い、重なるのを防ぐ。 */
html:root body #hud #battle-notices:not(.choosing) #objectives#objectives.ground-order:not(.expand) {
  position:relative !important; inset:auto !important; transform:none !important;
  width:100% !important; max-width:100% !important; min-width:0 !important;
}
html:root body #hud #battle-notices #tutorial.coach {
  width:100% !important; max-width:100% !important; min-width:0 !important;
  height:auto !important; max-height:none !important; overflow:visible !important;
}
html:root body #hud #battle-notices #tutorial :is(.what,.how,.lbl) {
  width:auto !important; min-width:0 !important; max-width:100% !important;
  white-space:normal !important; overflow-wrap:anywhere; word-break:normal;
}
@media (min-height:501px) {
  /* 高遠の警告と任務は左の一列へ。右上の地図と長い下知を重ねない。 */
  html:not(.touch) body #hud #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    left:16px !important; right:auto !important; top:104px !important;
    width:min(320px, 30vw) !important; max-height:calc(100% - 304px) !important;
    gap:8px; overflow-y:auto;
  }
  html:not(.touch) body #hud #battle-notices:not(.choosing) > :is(#battle-message,#tutorial,#banner,#situation,#skiphint),
  html:not(.touch) body #hud #battle-notices:not(.choosing) #objectives:not(.expand):not(:has(.guard-action-button)) {
    position:relative !important; inset:auto !important; transform:none !important;
    box-sizing:border-box; width:100% !important; max-width:100% !important;
    height:auto !important; max-height:none !important; min-width:0; flex:0 0 auto;
  }
  html:not(.touch) body #hud #battle-notices #objectives:not(.expand) :is(li.cur,.obj-text,.obj-now,.battle-action,small),
  html:not(.touch) body #hud #battle-notices #battle-message > :is(#subtitle,.battle-notice) {
    white-space:normal !important; overflow-wrap:anywhere; word-break:normal;
    height:auto !important; max-height:none !important; overflow:visible !important;
    line-height:1.5 !important;
  }
  html:not(.touch) body #hud #battle-notices #objectives:not(.expand) li.cur .obj-now {
    font-size:max(20px, calc(20px * var(--text-scale, 1))) !important;
  }
  /* 地上の印や敵へ向く案内も、この戦では同じ欄に積む。
     共通の固定座標と幅の指定を残すと、細い黒札が台詞へ重なる。 */
  html:root:not(.touch) body #hud #battle-notices:not(.choosing) #objectives#objectives:not(.expand):not(.order-settled) {
    position:relative !important; inset:auto !important; transform:none !important;
    box-sizing:border-box; width:100% !important; max-width:100% !important;
    min-width:0 !important; height:auto !important; max-height:none !important; flex:0 0 auto;
  }
  /* 台詞の幅を内容任せにせず、本文が一文字の幅へ縮むのを防ぐ。 */
  html:root:not(.touch) body #hud #battle-notices:not(.choosing) > #battle-message {
    width:100% !important; min-width:0 !important; flex:0 0 auto;
  }
}
@media (max-height:500px) {
  /* 長い下知にも小地図一つ分の間を空け、全文を折り返す。 */
  html body #hud #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    left:auto !important; right:calc(88px + env(safe-area-inset-right, 0px)) !important;
    width:min(320px, 42vw) !important;
  }
  html body #hud #battle-notices #objectives:not(.expand) :is(li.cur,.obj-text,.obj-now) {
    min-width:0; white-space:normal !important; overflow-wrap:anywhere;
    height:auto !important; max-height:none !important; line-height:1.4 !important;
  }
  /* 任務と危険の二枚を収め、行き先の下段を切らない。中央の戦場は空ける。 */
  html.touch #hud #battle-notices:not(.choosing):not(:has(#objectives.expand)),
  html.touch.tc-low #hud #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    /* 後から入る共通の三割の高さ制限より優先する。下端の安全域も引く。 */
    max-height:min(48vh, calc(100% - var(--notice-top, 60px) - env(safe-area-inset-top, 0px) - max(104px, var(--notice-floor, 104px)))) !important;
    overflow-y:auto;
  }
  /* 携帯用の共通の省略より優先し、退き方と門の操作を全文で読む。 */
  html.touch body #hud #battle-notices:not(.choosing) #objectives:not(.expand) li.cur small { display:block !important; white-space:normal; line-height:1.5; }
  html.touch body #hud #battle-notices #objectives:not(.expand) li.cur small {
    font-size:max(16px,calc(16px * var(--text-scale,1))) !important;
  }
  /* 大きな字の設定でも距離と補足は札の高さに収め、長い時は任務の中を送る。 */
  html.touch body #hud #battle-notices:not(.choosing) #objectives:not(.expand) {
    max-height:min(46vh, calc(100dvh - var(--notice-top, 60px) - env(safe-area-inset-top, 0px) - max(104px, var(--notice-floor, 104px)) - 8px)) !important;
    overflow-y:auto !important;
  }
  html.touch body #hud #battle-notices:not(.choosing) #objectives:not(.expand) li.cur small.goal-place {
    font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
    line-height:1.4 !important;
  }
  /* 共通の歩数付き退避札の改行禁止より優先し、右端と下端の切れを防ぐ。
     配置側が測る幅と、文が実際に使う幅をそろえる。 */
  html:root body #hud #battle-notices:not(.choosing) #objectives#objectives.travel-retreat.ground-order:not(.expand) {
    width:min(272px, 40vw) !important; max-width:calc(100vw - 24px) !important;
    box-sizing:border-box; max-height:calc(100dvh - 24px) !important;
    overflow-y:auto !important;
  }
  html:root body #hud #battle-notices:not(.choosing) #objectives#objectives.travel-retreat.ground-order:not(.expand) #obj-list li.cur :is(.obj-now,.obj-text,.task-phrase) {
    white-space:normal !important; word-break:normal !important; overflow-wrap:anywhere !important;
    min-width:0 !important; max-width:100% !important;
    font-size:max(18px,calc(18px * var(--text-scale,1))) !important; line-height:1.4 !important;
  }
  /* 高遠だけ説明の横幅を確保し、読む所を送り、出陣は縮めず残す。 */
  html.touch body #hud #intro > .card.card { width:min(560px, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))); max-height:calc(100dvh - 24px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important; }
  html.touch #hud #intro .intro-reading { flex:1 1 auto; }
  html.touch #hud #intro-go { flex:0 0 auto; }
}

/* 任務は共通の右上の一行だけ。高遠の旧い指図と歩数の札は重ねない。 */
html:root body #hud.prog-on #battle-notices:not(.choosing) :is(#objectives:not(.expand),#tutorial,#subtitle,#situation,#skiphint,.battle-notice) { display:none !important; }
`;
  document.head.appendChild(style);
  const dispose = rt.dispose;
  rt.dispose = function (...args) {
    style.remove();
    rt.player.allyFade(null);
    rt.player.allyFade = fadeBodies;
    rt.army.addUnit = originalAddUnit;
    for (const g of clothShapes.values()) g.dispose();
    for (const m of clothMats.values()) m.dispose();
    rings.dispose();
    rt.hud.updateThreats = threats;
    poleGeo.dispose(); flagGeo.dispose(); poleMat.dispose(); flagMat.dispose();
    return dispose.apply(this, args);
  };

  // 共通の射線判定と三枠を使い、鉄砲の向きを矢印で示す。
  const threats = rt.hud.updateThreats;
  // 11/6 fix61（五1・五3）：右上の頭などに「↓」「前から鉄砲」の札が出た。矢印と説明の字は使わない。
  //   鉄砲の向きは塀の煙と音・敵の頭上の▼で分かるので、危険の札は出さない（射線の判定は共通のまま動かす）。
  rt.hud.updateThreats = function (battle) {
    threats.call(this, battle);
    if (battle === rt) for (const el of this.threatEls) el.hidden = true;
  };
  // 11/4 p100（kaito 10/23 Simple・AS の追い）：操作の案内の字は出さない。
};

takato.guideAssault = function (rt) {
  const F = rt.flags;
  if ((F.step < 1 && !F.closeFoe) || F.ending) return;
  const text = takatoStageText(rt);
  if (F.guideText !== text || rt.objectives.find(o => o.id === 'main')?.text !== text) {
    F.guideText = text; rt.obj('main', text, 'main', true);
  }
};

// 10/31 mini の点付け：開戦25秒の本人の位置と向きは流すたびに変わり、決まった所に置いた押し合いが画面から外れた。
// 開戦から win 秒の間、本人の前（カメラの向く先）の foeD 歩へ近い敵の組を、allyD 歩へ味方の組を寄せ続け、
// 画面の正面で斬り合わせる。兵は足さず、瞬間移動もしない（歩いて寄る）。時が過ぎたら元の下知へ戻す。
function heroFrontClash(rt, dt, o = {}) {
  const F = rt.flags, P = rt.player.u;
  const H = F._hfc || (F._hfc = { t: 0, t0: rt.t, saved: new Map() });
  if (H.done || (H.t -= dt) > 0) return;
  H.t = 0.5;
  if (rt.t - H.t0 > (o.win ?? 50) || rt.over || F.ending || !P?.alive || (o.active && !o.active(rt))) {
    // 落城後の停止や、途中で届いた退却・進軍の下知を古い命令へ戻さない。
    for (const [g, s] of H.saved) {
      if (rt.over || F.ending || !P?.alive || g.order !== 'hold' || !g.noAI) continue;
      g.order = s.order; g.path = s.path; g.pathIdx = s.pathIdx; g.noAI = s.noAI; g.aggro = s.aggro;
    }
    H.saved.clear(); H.done = true; return;
  }
  const e = rt.camera?.matrixWorld?.elements;
  let fx = e ? -e[8] : 0, fz = e ? -e[10] : 0, L = Math.hypot(fx, fz);
  if (L < 0.3) { fx = Math.sin(P.heading); fz = Math.cos(P.heading); L = 1; }
  fx /= L; fz /= L;
  // 戦の視点が決まった向き（例：表門）を見る時は、その向きを使う
  const D = o.dir && o.dir(rt);
  if (D) { const l = Math.hypot(D.x, D.z) || 1; fx = D.x / l; fz = D.z / l; }
  const pick = (foe, want, d) => {
    let x = P.pos.x + fx * d, z = P.pos.z + fz * d;
    if (o.clamp) ({ x, z } = o.clamp(x, z));
    // 前が塀・柵の向こうなら、本人の手前の側（壁の内）まで縮める
    for (let k = 0; k < 3 && rt.army.wallBetween(P.pos, -1, { x, y: P.pos.y, z }); k++) { d *= 0.6; x = P.pos.x + fx * d; z = P.pos.z + fz * d; if (o.clamp) ({ x, z } = o.clamp(x, z)); }
    const list = [];
    for (const g of rt.army.groups) {
      if ((g.team !== P.team) !== foe || g.isPlayerSquad || g.routed || g.count < 2 || (o.skip && o.skip(g, foe))) continue;
      // 出撃・付け入り・開門後の進軍は、それぞれの下知に任せる。画面前の寄せで止めたり、古い下知へ戻したりしない。
      if (g.butai || F.gateBrawl?.includes(g)) continue;
      if (g.assault || g.siegeAI || g.units.some((u) => u.alive && (u.type === 'busho' || u.isLord || u === rt.flags.nb))) continue;
      const c = g.center(), r = Math.hypot(c.x - x, c.z - z);
      // 塀・柵・門の向こうの組は寄せない（壁に詰まって突っ立つ）
      if (r < (o.reach ?? 70) && !rt.army.wallBetween({ x: c.x, y: P.pos.y, z: c.z }, -1, { x, y: P.pos.y, z })) list.push([r, g]);
    }
    list.sort((a, b) => a[0] - b[0]);
    const out = []; let n = 0;
    for (const [, g] of list) { if (n >= want) break; out.push(g); n += g.count; }
    out.forEach((g, k) => {
      if (!H.saved.has(g)) H.saved.set(g, { order: g.order, path: g.path, pathIdx: g.pathIdx, noAI: g.noAI, aggro: g.aggro });
      const side = (k - (out.length - 1) / 2) * 6 + (foe ? 0 : 1.5);
      g.order = 'hold'; g.noAI = true; g.aggro = Math.max(g.aggro || 0, 9);
      if (g.focus && g.focus !== P) g.focus = null;
      g.anchor.x = x + fz * side; g.anchor.z = z - fx * side;
      g.facing = foe ? Math.atan2(-fx, -fz) : Math.atan2(fx, fz);
    });
  };
  pick(true, o.foeN ?? 22, o.foeD ?? 15);
  pick(false, o.allyN ?? 16, o.allyD ?? 9);
}

const K1225GI = !/[?&]k1225gi=0(&|$)/.test(globalThis.location?.search || '');
const K1225PT = !/[?&]k1225pt=0(&|$)/.test(globalThis.location?.search || '');
const K1226KR = !/[?&]k1226kr=0(&|$)/.test(globalThis.location?.search || '');
const K1226PS = !/[?&]k1226ps=0(&|$)/.test(globalThis.location?.search || '');
const K1226FD = !/[?&]k1226fd=0(&|$)/.test(globalThis.location?.search || '');
const K1227FW = !/[?&]k1227fw=0(&|$)/.test(globalThis.location?.search || '');
takato.update = function (rt, dt) {
  const F = rt.flags;
  // 11/22 クラウド 高遠の持ち主（K564）：mem=4 の描かずの数えで 60秒 245・240秒 221・540秒 220（予算205超え）。遠くで持ち場に立つ名の無い兵と着いた行軍の列だけ外す
  // 11/29 クラウド 高遠：記憶の量を返さない携帯（Safari の既定・8GB と見る iPhone）では上限が効かず、--mobile の描かずの数えで 120秒 262・300〜720秒 250〜255。山中・根白坂と同じく 250 を上限に
  //   11/29 03:40 UTC：開けの60〜120秒が 263〜267 のまま（埋めの六人組が六人の下限と寄せの向きで外せなかった）→埋めの組は見えない所で三人まで
  takatoMemCap(rt, dt, { cap: 250, fill: /寄せ手の(後ろ|脇)/, fillLo: 3, behindR: 20 });
  // 11/28 18:05 クラウド高遠の持ち主（K582 act bot --mobile 506秒「崩れた部隊が、また戦っている」6回＝仁科盛信の居所・旗本が flee のまま兵が狙いを持つ）：
  //   本丸の守りが崩れた後も、背を向けていない兵が狙いを拾い直していた。半秒ごとに、崩れた仁科の組の兵（城主は除く）を背を向けさせる
  if (!(F.tkRoutAt > rt.t)) {
    F.tkRoutAt = rt.t + .5;
    const lord = F.keep?.lord;
    for (const g of rt.army.groups) {
      if (!g.routed || !g.count || !/^仁科盛信の(居所|旗本)/.test(g.name || '')) continue;
      for (const u of g.units) if (u.alive && !u.isPlayer && u !== lord && !u.fleeing && (u.target || u.atk)) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
    }
  }
  tkMihari(rt);   // 止まった兵・端・塀越しの的・台地の外の城兵・切岸の重なりの見張り（takato/mihari.js）
  if (!rt.G.lord) heroFrontClash(rt, dt);
  // 11/29 09:50 クラウド 高遠の一時間の持ち主（act bot --mobile 0938 の 317秒★★ 5回：二の丸が落ちた後、本丸へ退く二の丸の備え（小山田）の将と侍が
  //   本人の三歩半の内を、狙い無しで六秒すれ違う）：一秒ごとに見て、塀の無い三歩半の内で狙いの無い城兵が三秒続けば、六m 内の寄せ手（本人の外を先に）を狙わせる。
  //   本人を狙うのは命が六割より多い時だけ（退く道の倒れを増やさない）。人は足さない・消さない
  if ((F.tkBesT = (F.tkBesT || 0) - dt) <= 0 && !rt.G.lord && rt.player.u.alive && !rt.over) {
    F.tkBesT = 1;
    const P = rt.player.u;
    for (const u of rt.army.units) {
      if (!u.alive || u.team === P.team || u.fleeing || u.isStruct || u.noTarget || u.civ || u.perch || u.target || u.atk || u.type === 'gun' || u.type === 'bow') { if (u) u._tkBes = 0; continue; }
      if (Math.abs(u.pos.x - P.pos.x) > 3.5 || Math.abs(u.pos.z - P.pos.z) > 3.5 || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) >= 3.5 || Math.abs(u.pos.y - P.pos.y) >= 3) { u._tkBes = 0; continue; }
      if ((u._tkBes = (u._tkBes || 0) + 1) < 3 || rt.army.wallBetween?.(u.pos, u.team, P.pos)) continue;
      let foe = null, fd = 6;
      for (const a of rt.army.units) {
        if (!a.alive || a.team !== P.team || a === P || a.isStruct || a.fleeing || a.woundOut || a.civ || Math.abs(a.pos.y - u.pos.y) > 2.5) continue;
        const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z);
        if (d < fd && !rt.army.wallBetween?.(u.pos, u.team, a.pos)) { fd = d; foe = a; }
      }
      if (!foe && P.hp > P.maxHp * .6) foe = P;
      if (foe) { u.target = foe; u.moveTo = null; u.aiT = Math.min(u.aiT || 0, 0.2); u._tkBes = 0; }
      // 12/05 06:50 クラウド 高遠の一時間の持ち主（act bot 0635 の 347秒★★ 3回：退く二の丸の備え（小山田）の侍が号令 move・行き先無のまま本人の三歩半の内に六秒）：
      //   斬る相手が無い（本人の命が六割以下・六m 内に寄せ手無し）時は、組の行き先か要へ歩かせて、本人のそばで立ち尽くさせない（本人を斬らせない・人は足さない）
      else if (!u.moveTo) {
        const gd = u.group?.dest || u.group?.anchor;
        let tx, tz;
        if (gd && Math.hypot(gd.x - u.pos.x, gd.z - u.pos.z) > 3) { tx = gd.x; tz = gd.z; }
        else { const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, L = Math.hypot(dx, dz) || 1; tx = u.pos.x + dx / L * 6; tz = u.pos.z + dz / L * 6; }
        if (rt.world.walkable?.(tx, tz) !== false) { u.moveTo = { x: tx, z: tz }; u.aiT = Math.max(u.aiT || 0, 3); u._tkBes = 0; }
      }
    }
  }
  // 11/21 cloud-30（司令塔：高遠が act bot 935秒で倒れ）：本人が命四割五分以下で三歩半内に敵三人以上なら、近い味方の槍・刀の組が本人の横を守る（共通の sideGuard。敵は弱めない・兵は足さない）
  if (F.step >= 1) sideGuard(rt, { key: '_tkSgT', cd: 15, hp: 0.7, nearR: 4.5, nearN: 2 });
  // 12/27 16:10 UTC クラウド 高遠の一時間の持ち主（docs/specs/takato_nf_1227.md：act bot --mobile 1045・1553 の二本が⑤で倒れ、傷の一番は二の丸の備え（小山田昌行）の武将の一太刀26×五つ。
  //   二の丸が落ちると k1211tk8 の『本人でない者へだけ 0.35』が外れ、二の丸の備えは本人への刃 .5 のまま落ちた二の丸の脇で本人を追い、構えずの床（命の六割×0.8×0.5）が毎回効いた）
  //   → 二の丸が落ちた後、本人の命が七割を割った間だけ二の丸の備えの本人への刃を 0.3（床も同じ倍・def.floorGmMin）。人・動き・味方への刃は同じ（?k1227nf=0 で前）
  if (K1227NF && F.niFell && !SH.flip) { const g = F.niSpear?.real, u = rt.player?.u; if (g) { const low = !!u && u.maxHp > 0 && u.hp < u.maxHp * 0.7; if (low && !g._tkNfOn) { g._tkNfOn = true; g._tkNfPrev = g.dmgMultPlayer; g.dmgMultPlayer = 0.3; } else if (!low && g._tkNfOn) { g._tkNfOn = false; g.dmgMultPlayer = g._tkNfPrev; } } }
  if (F.gateBrawl && (F.brawlT = (F.brawlT || 0) - dt) <= 0) gateBrawlTick(rt);
  // 下知と同じ一秒間隔。目の前で戦う間は、四十メートル先の角へ戻せと言わない。
  if (F.stageCheck <= dt) {
    const p = rt.player.u;
    let closest = F.closeFoe?.alive ? 7 : 5;
    F.closeFoe = null;
    let attackers = 0, nearby = 0;
    if (!rt.G.lord && p.alive && !rt.over && !F.ending) for (const o of rt.army.units) {
      if (!o.alive || o.team === p.team || o.isStruct || o.noTarget || o.fleeing || o.woundOut ||
          o.downed || o.rearWound || o.civ || o.farSim || o.type === 'dummy' || o.type === 'porter' ||
          o.group?.hidden || o.group?.routed || Math.abs(o.pos.y - p.pos.y) >= 3 ||
          ((o.type === 'gun' || o.type === 'bow') && !o.sidearm)) continue;
      const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
      // 11/29 08:00 クラウド 高遠の一時間の持ち主（K582 act bot --mobile 0730 の706秒・0751 の445秒倒れ：主殿の守り・櫓の城兵が二歩半から本人を斬り続けたのに、
      //   建物の壁を挟むと見て近い城兵に数えず、退く印が「味方の後ろ」のまま動かなかった（跡の訳に f も m も無い））：本人を狙って刃の届く城兵は、壁の判定で外さない
      const onMe = d <= (o.reach || 2.8) + 1 && (o.target === p || o.atk?.target === p || (o.swing?.target === p && !o.swing.done));
      // 12/05 16:55 クラウド 高遠の一時間の持ち主（act bot --mobile 1630 の 154秒★：打って出た城兵と諏訪の侍が本人の三m 内で狙いも振りも無く六秒立った。
      //   共通の engageNear は高さの差 1.8m までで、大手の坂の段差では数えない）：本人の三・五m 内・高さの差三m 内で狙いの無い城兵が三度続けば（三秒）本人へ打ち掛かる（数・強さは同じ）
      if (d < 3.5 && !o.target && !o.atk && !o.downed && o.group?.order !== 'hold') {
        o._tkBsN = rt.t - (o._tkBsT || -9) < 1.6 ? (o._tkBsN || 0) + 1 : 1; o._tkBsT = rt.t;
        if (o._tkBsN >= 3) { o._tkBsN = 0; o.target = p; o.moveTo = null; o.aiT = 1.5; o._tkBsLock = rt.t + 6; (F.tkBsLocks ||= new Set()).add(o); }
      }
      if (d > 8 || (!onMe && rt.army.wallBetween(o.pos, -1, p.pos,
          (o.wpnKind || o.lookWeapon) === 'spear' && d <= o.reach + .3))) continue;
      // 一人を受けている間に、横の城兵も刃の届く所へ入ったら列へ退く。
      // 二人目が狙いを替えてからでは、構え直す前に挟まれてしまう。
      // 味方だけと戦う一団を通る時は、これだけで退避させない。
      // 12/05 14:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1435-2＝475秒で討ち取り5：⑤の百秒、命十割・気力十割のまま本人が (32,9) で
      //   『休む印』を出し続けた。POSLOG では門の内へ戻る二の丸の備え（move・的無し）が脇を通るたびに囲みに数えていた）：的も刃も持たず通り過ぎる城兵は囲みに数えない
      if (!o.downed && !o.rearWound && !(o.stagger > 0) && d <= (o.reach || 2.8) + 1 && (o.target || o.atk || o.swing && !o.swing.done)) {
        nearby++;
        if (o.target === p || o.atk?.target === p ||
            (o.swing?.target === p && !o.swing.done)) attackers++;
      }
      if (d < closest) {
        closest = d; F.closeFoe = o;
      }
    }
    // 12/05 13:55 UTC クラウド 高遠の一時間の持ち主（K582 斬り合う相手が少ない回：act bot --mobile 1329＝6分で討ち取り0・突き10、
    //   POSLOG 1338 で③の七十秒、命十割・気力十割のまま城兵が二人刃の届く所へ来るたび『休む印』『味方の後ろ』へ退き、③の討ち取り0）：
    //   命八割以上で狙う城兵が一人だけなら、二人目までは受けて斬り合う（三人目が来るか、二人に狙われるか、命八割を切れば今まで通り退く）
    // 12/05 15:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1544＝8分で討ち取り5：POSLOG で②の門前の乱戦 91〜98秒、命十割・気力十割で
    //   本人を狙う城兵一人の脇に味方と斬り合う城兵が二人いるだけで『休む印』が出て、②の討ち取り0）：命八割以上なら、味方と斬り合う城兵は三人目まで数えない
    //   （本人を二人に狙われる・刃の届く城兵が四人・命八割を切る、のどれかで今まで通り退く。敵の数と強さは同じ）
    F.meleePressure = attackers > 0 && (p.hp >= p.maxHp * .8 ? (attackers >= 2 || nearby >= 4) : nearby >= 2);
  }
  baseUpdate.call(this, rt, dt);
  // 12/05 18:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1832 の 188秒★『三の丸の鉄砲（塀の上）』の脇差の兵が本人の三・四m で行き先十三m・狙い無しのまま六秒。
  //   上の三秒の打ち掛かりで狙いを本人に替えても〔aiT1.5〕、組の「敵を狙え」の的〔焦1〕へ歩く考えが次の一拍で狙いを外していた）：
  //   打ち掛からせた城兵は、六秒の間・本人の三・五m 内・高さの差三m 内にいる限り、狙いを外されても本人へ戻す（数・強さは同じ）
  if (F.tkBsLocks?.size) {
    const P = rt.player.u;
    for (const o of F.tkBsLocks) {
      if (!o.alive || o.fleeing || o.downed || rt.over || !P.alive || rt.t > o._tkBsLock || Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) >= 3.5 || Math.abs(o.pos.y - P.pos.y) >= 3) { F.tkBsLocks.delete(o); continue; }
      if (!o.target && !o.atk) { o.target = P; o.moveTo = null; o.watch = null; }
    }
  }
  // 11/19 08:45 持ち主（act bot 3回とも★「斬り合う相手が少ない」：647秒で本人9人・味方145人、②の段で本人の討ち取り0）：
  //   本人の二十二m 内にいる味方の組（本人の組でない）の刃を三割五分に浅くし、城兵を討ち切らず押さえる役にする。離れたら元へ戻す。人は足さない。
  if ((F.tkAllyBladeT = (F.tkAllyBladeT || 0) - dt) <= 0) {
    F.tkAllyBladeT = .5;
    const pp0 = rt.player.u.pos;
    for (const g of rt.army.groups) {
      if (g.team !== rt.player.u.team || g.isPlayerSquad) continue;
      const c = !rt.over && g.count && g.center?.();
      const near = c && Math.hypot(c.x - pp0.x, c.z - pp0.z) < 22;
      if (near && g._tkBladeBase === undefined) { g._tkBladeBase = g.dmgMult; g.dmgMult = (g.dmgMult ?? 1) * .35; }
      else if (!near && g._tkBladeBase !== undefined) { g.dmgMult = g._tkBladeBase; g._tkBladeBase = undefined; }
    }
  }
  // 12/05 クラウド 高遠の持ち主（act bot 423秒★：大手門の外 (80,-10) に湧いた味方の新手が、塀の向こうの三の丸の備えを的にしたまま
  //   行き先 (82,-13) に着いて二十秒動かない。一人ずつの回り道は終わると組の行き先＝門の外へ戻っていた）：
  //   門が開いた後、門の外にいる味方の新手の組は、組ごと大手門をくぐる道（gateBrawl と同じ点）で三の丸へ入れてから攻めさせる（一組に一度・人は足さない）
  if ((F.tkRsvGateT = (F.tkRsvGateT || 0) - dt) <= 0 && !rt.over && (F.gates?.oteOuter?.opened || F.gates?.oteInner?.opened || F.sanFell)) {
    F.tkRsvGateT = 2;
    const team = rt.player.u.team;
    for (const g of rt.army.groups) {
      // 12/23 19:05 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1857 の 341秒★★『味方の新手』12人が move・行き先11m のまま大手門の外の南 (79,15) で十四組重なる＝
      //   間引いた兵は塀の向こうの行き先へまっすぐ歩いて塀際に詰まる）：move の組も、行き先との間に塀がある時は同じく組ごと大手門をくぐらせ、着いたら元の行き先へ（?k1223mv=0 で前）
      const mvW = g.order === 'move' && g.dest && !/[?&]k1223mv=0(&|$)/.test(globalThis.location?.search || '');
      // 12/25 18 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1803 の 301秒★★『味方の新手』七人が attack・行き先1m のまま門が開いた後の大手門の外 (81,−12) で十組重なる・
      //   1744 の 511秒★★ も (82,7) で同じ＝一度門をくぐらせた組が門の外へ戻るか、控えの印の無い新手で、二度目は通されず塀際に詰まった）：
      //   門をくぐらせて四十秒より後に門の外へ戻った組と、名が『味方の新手』の組も同じく門をくぐらせる（人は足さない・?k1225gi=0 で前）
      const giAgain = K1225GI && F.sanFell && g._tkGateIn && rt.t - (g._tkGateInT ?? -1e9) > 40;
      if (g.team !== team || g.isPlayerSquad || (g._tkGateIn && !giAgain) || !(g._rsv || g.isReserve || K1225GI && F.sanFell && /味方の新手/.test(g.name || '')) || g.stay || g.routed || !g.count || (g.order !== 'attack' && !mvW)) continue;
      const c = g.center?.();
      if (!c || c.x < 74 || c.x > 100 || Math.abs(c.z) > 24) continue;
      if (mvW && !(g.dest.x < 78 && rt.army.wallBetween?.({ x: c.x, y: 0, z: c.z }, -1, { x: g.dest.x, y: 0, z: g.dest.z }))) continue;
      const mvD = mvW ? { x: g.dest.x, z: g.dest.z } : null;
      g._tkGateIn = true; g._tkGateInT = rt.t;
      const sgn = c.z >= 0 ? 1 : -1;
      g.order = 'path'; g.path = [[Math.max(c.x, 80), sgn * 2], [79, 0], [74.5, 0], [66, -6]]; g.pathIdx = 0; g.dest = null; g.focus = null;
      for (const u of g.units) { if (u.alive && !u.isPlayer) { u.target = null; u.atk = null; u.moveTo = null; u.aiT = 0; } }
      g.onArrive = mvD ? (gg) => { gg.onArrive = null; gg.order = 'move'; gg.dest = mvD; gg.path = null; } : (gg) => { gg.onArrive = null; gg.order = 'attack'; gg.dest = null; gg.path = null; gg.aggro = 14; gg.seekRange = 40; };
    }
  }
  // 11/18 07:40 持ち主（act bot 326〜406秒：味方の新手の一人が三の丸の道の曲がり (63,-13) で塀の向こうの城兵を的にしたまま八十秒動かない）：
  //   寄せ手の味方が塀ごしの的を持ったまま十五秒動けなければ、塀の無い三十歩内の城兵へ的を替える。いなければ大手道の近い角へ戻す（人は足さない）
  if ((F.tkAllyStuckT = (F.tkAllyStuckT || 0) - dt) <= 0 && !rt.over) {
    F.tkAllyStuckT = 1;
    const me = rt.player.u;
    for (const u of rt.army.units) {
      if (!u.alive || u === me || u.team !== me.team || u.isStruct || u.fleeing || u.woundOut || u.civ || u.perch || u.swing) continue;
      // 11/19 00:45 持ち主（act bot 541秒★：本丸の門の外 (-33,-2) で味方の足軽二人が塀の内の盛信の旗本を的にしたまま二十秒止まった。
      //   moveTo で大手道の角へ戻しても、次の考え（0.3秒）で的へ真っすぐ向き直して塀に当たっていた）：回り道は大手道の点を順に門まで歩かせ、
      //   歩く間は考えに上書きさせない（後送の印 rearWound の口を借りる。一・八m 内の塀の無い敵とは斬り合う）
      const dt0 = u.tkDetour;
      if (dt0) {
        const w = dt0.pts[dt0.k];
        if (!w || rt.t > dt0.until) { u.tkDetour = null; u.rearWound = null; u.aiT = 0; }
        else {
          if (Math.hypot(w[0] - u.pos.x, w[1] - u.pos.z) < 2.5) dt0.k++;
          const w2 = dt0.pts[dt0.k];
          if (w2) { u.rearWound = { t: rt.army.time + 1.6, to: { x: w2[0], z: w2[1] } }; if (u.tkAllyQ) { u.tkAllyQ.x = u.pos.x; u.tkAllyQ.z = u.pos.z; u.tkAllyQ.t = rt.t; } continue; }
          u.tkDetour = null; u.rearWound = null; u.aiT = 0;
        }
      }
      const tg = u.target || u.atk?.target;
      const q = u.tkAllyQ || (u.tkAllyQ = { x: u.pos.x, z: u.pos.z, t: rt.t });
      if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > 1.5) { q.x = u.pos.x; q.z = u.pos.z; q.t = rt.t; continue; }
      if (rt.t - q.t < 15) continue;
      q.t = rt.t;
      // 11/18 22:55 持ち主（act bot 472秒：味方の新手の侍が (-17,10) で塀の無い行き先を前に attack のまま二十秒・的なし）：
      //   的が無い・塀ごしでない的のまま十五秒動けない寄せ手は、歩ける四〜六歩脇へ一度ずらす（組の行き先はそのまま・人は足さない）
      // 12/05 17:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1730-b2 の 296秒★：味方の新手の足軽が大手門の外 (82,8) で的無し・
      //   行き先 (52,12)＝塀の向こうの三の丸のまま二十秒動かない。脇へずらしても組の行き先が塀へ引き戻した）：門が開いた後、門の外（x74 より東）で
      //   的無しのまま塀の向こうの行き先を持つ寄せ手は、組の門入りと同じ点で大手門をくぐらせる（人は足さない）
      if (!tg?.alive && u.moveTo && u.pos.x > 74 && Math.abs(u.pos.z) < 24 && (F.gates?.oteOuter?.opened || F.gates?.oteInner?.opened || F.sanFell) &&
          rt.army.wallBetween(u.pos, -1, { x: u.moveTo.x, y: u.pos.y, z: u.moveTo.z })) {
        const pts = [[Math.max(u.pos.x, 80), u.pos.z >= 0 ? 2 : -2], [79, 0], [74.5, 0], [66, -6]];
        u.target = null; u.atk = null; u.moveTo = null;
        u.tkDetour = { pts, k: 0, until: rt.t + 28 }; u.rearWound = { t: rt.army.time + 1.6, to: { x: pts[0][0], z: pts[0][1] } };
        u.aiT = Math.min(u.aiT || 0, 0.3);
        continue;
      }
      // 12/25 18 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1750 の 116秒★『大手の寄せ手の脇 北 二』の足軽が (86,11) で塀の上の三の丸の鉄砲を的にしたまま二十秒＝
      //   塀に乗る的は塀越しに数えられず、脇へずれても的へ戻って塀際に立ち続けた）：刀・槍の兵の的が塀に乗り高さが二・五m 超違う時は、塀越しの的と同じに替える（?k1225pt=0 で前）
      const tgUp = K1225PT && tg?.alive && tg.pos && tg.perch && u.type !== 'gun' && u.type !== 'bow' && Math.abs(tg.pos.y - u.pos.y) > 2.5;
      // 12/26 23:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2250 の 432秒★『東の大手先手（森長可）』の足軽が (-20,34) で逃げる城兵を的に、
      //   塀越しの行き先 (-44,−1) を前に move のまま二十秒＝脇へ四〜六m ずらしても組の行き先が塀へ引き戻した）：的が無いか逃げる者で、
      //   行き先との間に塀がある寄せ手は、脇へずらさず道の点をたどって行き先へ回す（人は足さない・?k1226fd=0 で前）
      // 12/27 09:05 UTC（act bot --mobile 0845 の 175秒★『大手の寄せ手の脇 北 二』の軽い足軽〔考えを省いた遠い兵〕が (61,−59) で逃げる的・塀越しの行き先 (31,−45) のまま二十秒）：
      //   遠い兵の行き先は moveTo でなく _farWant にあるので塀越しの行き先と見なされず、大手道の点も塀に塞がれて回り道が空のまま何もしなかった
      //   → 遠い兵の行き先も見る。回り道の点が一つも取れない時は、歩ける四〜六m 脇へ一度ずらす（人は足さない・?k1227fw=0 で前）
      const mt0 = u.moveTo || (K1227FW ? u._farWant : null);
      const wallGoal = K1226FD && (!tg?.alive || tg.fleeing) && mt0 && u.group && !u.group.isPlayerSquad &&
        rt.army.wallBetween(u.pos, -1, { x: mt0.x, y: u.pos.y, z: mt0.z });
      if (!wallGoal && (!tg?.alive || !tg.pos || (!tgUp && !rt.army.wallBetween(u.pos, u.team, tg.pos)))) {
        const g = u.group;
        // 11/19 00:55 持ち主（act bot 239秒★：大手門の脇 (72,9) で、塀の上を逃げる三の丸の鉄砲を五歩内の敵に数えて脇へずれず二十秒止まった）：
        //   逃げる者・塀に乗る者・塀の向こうの者は「近い敵」に数えない
        if (!g || g.isPlayerSquad || g.order === 'hold' || g.noAI || rt.army.nearestEnemy(u, 5, (o) => !o.fleeing && !o.perch && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 2.5 && !rt.army.wallBetween(u.pos, -1, o.pos))) continue;
        for (let k = 0; k < 6; k++) {
          const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 2;
          const x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
          if (!rt.world.walkable(x, z, u.pos.y) || rt.army.wallBetween(u.pos, -1, { x, y: u.pos.y, z })) continue;
          u.moveTo = { x, z }; u.atk = null; break;
        }
        continue;
      }
      // 12/26 02:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0206 の 148秒★★ 4回：本人の組の『久蔵』が大手門の外 (89,−12) で
      //   塀の向こう二十一m の二の丸の備えを的にしたまま、塀の無い十二m 先の持ち場 (88,0) を前に二十秒）：本人の組の者が塀越しの的のまま十五秒動けず、
      //   持ち場へは塀が無い時は、的を放して持ち場へ歩かせる（回り道で本人から離さない・人は足さない・?k1226ps=0 で前）
      if (K1226PS && u.group?.isPlayerSquad && u.moveTo && !rt.army.wallBetween(u.pos, -1, { x: u.moveTo.x, y: u.pos.y, z: u.moveTo.z })) {
        u.target = null; u.atk = null; u.aiT = 0; continue;
      }
      let foe = null, fd = 30;
      for (const o of rt.army.units) {
        if (o.team === u.team || !takatoFighter(o) || o.isStruct || o.fleeing || o.civ || o.noTarget || Math.abs(o.pos.y - u.pos.y) > 2.5) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < fd && !rt.army.wallBetween(u.pos, u.team, o.pos)) { fd = d; foe = o; }
      }
      if (foe) { u.target = foe; u.atk = null; u.moveTo = null; }
      else {
        // 大手道の点のうち、本人の近くの点から的の近くの点まで順にたどる（門を通って塀の内へ回る）
        // 12/26 01:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0140 の 717秒★『織田信忠』本人が搦手門の外の南 (-77,−7) で
        //   塀の内の逃げる城兵を的に、塀越しの行き先 (-73,−12) を前に二十秒＝西の搦手でも東の大手道の点で回り道を探して見つからなかった）：
        //   西（x −60 より西）では搦手道の点をたどり、逃げる的の時は行き先（持ち場）へ回る（?k1226kr=0 で前）
        const RD = K1226KR && u.pos.x < -60 ? ROAD_KARAMETE : ROAD_OTE;
        const goal = wallGoal ? mt0 : K1226KR && tg.fleeing && mt0 ? mt0 : tg.pos;
        let i0 = -1, d0 = 1e9, i1 = -1, d1 = 1e9;
        for (let i = 0; i < RD.length; i++) {
          const [x, z] = RD[i];
          const a = Math.hypot(x - u.pos.x, z - u.pos.z), b = Math.hypot(x - goal.x, z - goal.z);
          if (a < d0 && localClear(rt.army, u.pos, { x, y: u.pos.y, z }, true)) { d0 = a; i0 = i; }
          if (b < d1) { d1 = b; i1 = i; }
        }
        const pts = [];
        if (i0 >= 0 && i1 >= 0) for (let i = i0; ; i += i1 >= i0 ? 1 : -1) { pts.push(RD[i]); if (i === i1) break; }
        u.target = null; u.atk = null; u.moveTo = null;
        if (pts.length) { u.tkDetour = { pts, k: 0, until: rt.t + 12 + pts.length * 4 }; u.rearWound = { t: rt.army.time + 1.6, to: { x: pts[0][0], z: pts[0][1] } }; }
        else if (K1227FW && u.group && !u.group.isPlayerSquad) {
          for (let k = 0; k < 8; k++) {
            const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 2, x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
            if (!rt.world.walkable(x, z, u.pos.y) || rt.army.wallBetween(u.pos, -1, { x, y: u.pos.y, z })) continue;
            u.tkDetour = { pts: [[x, z]], k: 0, until: rt.t + 8 }; u.rearWound = { t: rt.army.time + 1.6, to: { x, z } }; break;
          }
        }
      }
      u.aiT = Math.min(u.aiT || 0, 0.3);
    }
  }
  // 11/18 03:40 act bot 146秒「味方の槍の列に着いても6秒なにも起きない」（K175）：②の印に着いて四秒、十五m内に城兵が
  //   一人もいなければ、門の外へ出ている打って出た城兵を本人の前へ寄せ、森長可が声を掛ける（三つの言い回しを順に・八秒より間を空ける）。人は足さない。
  const sallyMk = !F.sanFell && !F.ending && !rt.over && rt.player.u.alive ? rt.markers?.find((m) => m.id === 'sally') : null;
  const sallyAt = sallyMk && (typeof sallyMk.pos === 'function' ? sallyMk.pos() : sallyMk.pos);
  const pp = rt.player.u.pos;
  if (sallyAt && Math.hypot(sallyAt.x - pp.x, sallyAt.z - pp.z) < 10) {
    // 門前に城兵が見えていても、味方との押し合いや障害物で刃が届かない場合がある。
    // 交戦の進みが九十秒止まった時は、打って出た組を退かせて城攻めを続ける。
    if (!receivedSally(F)) {
      const contact = F.sallyContact || 0;
      if (F.tkSallyLastContact !== contact) { F.tkSallyLastContact = contact; F.tkSallyStallT = rt.t; }
      F.tkSallyStallT ??= rt.t;
      // 12/11 クラウド（kaito_play_1211 の17）：印に立つだけで斬らない本人の②は、九十秒の止まりで済ませない（一人でも討った後だけ・?k1211tk=0 で前）
      if (F.sallyBegun && rt.t - F.tkSallyStallT >= 90 && (/[?&]k1211tk=0(&|$)/.test(globalThis.location?.search || '') || F.sallyAtk || (rt.stats?.kills || 0) > 0)) {
        F.sallyContact = 4;
        if (F.sallyOut) { F.sallyOut = false; F.sallyUntil = rt.t; }
        if (!F.sallyUntil && !F.sallyReturning) rt.unmark('sally');
        rt.say('森長可', '門を閉めさせるな！　大手門へ急げ！', 4);
      }
    }
    let foe = false;
    for (const o of rt.army.units) {
      if (o.team === rt.player.u.team || !takatoFighter(o) || o.fleeing || o.isStruct || o.noTarget) continue;
      // 11/18 09:35 持ち主（act bot 91秒にまた出た）：門・塀の内の城兵は「寄って来る敵」に数えない（⑤の主殿と同じ）
      // 11/18 21:08 クラウド持ち主（act bot 77秒 6回に2回：印に着いて6秒、門の口の内に立つ城兵を「寄って来る敵」に数えて声も寄せも出なかった）：門の外（x>84）の、塀に乗らない城兵だけ数える
      // 11/28 11:45 クラウド 高遠の一時間の持ち主（act bot 134秒 ★★「味方の槍の列」に着いて6秒なにも起きない）：二十m 内に立つだけで寄って来ない城兵も数えて、
      //   声も寄せも出なかった。八m 内か、本人を的にしている城兵だけを『寄って来る敵』に数える（立つだけの者は下の寄せで本人の前へ来る）
      const od = Math.hypot(o.pos.x - pp.x, o.pos.z - pp.z);
      if (o.pos.x > 84 && !o.perch && od < 20 && (od < 8 || o.target === rt.player.u) && Math.abs(o.pos.y - pp.y) < 3 && !rt.army.wallBetween?.(pp, -1, o.pos)) { foe = true; break; }
    }
    // 11/29 00:40 クラウド 高遠の一時間の持ち主（act bot --mobile 133秒 ★★「味方の槍の列」に着いて6秒なにも起きない・三度目）：着いた時に
    //   城兵を『寄って来る敵』と数えると、声も任務の行の替えも出ないまま待つ（雪で見通しが短いと、その城兵は二十m 内の敵に見えない）。
    //   敵の有る無しにかかわらず、着いて三秒の内に一度は任務の一行を四秒『門から城兵が出る』に替える（字は足さない・行を替えるだけ）
    // 11/29 08:45 クラウド 高遠の一時間の持ち主（act bot --mobile 0835 の 94秒 ★★ 同じ印・四度目）：十m 内で三秒目に一度替えるだけでは、
    //   その後に一歩半の内へ着いた時に何も起きない。印の十m 内に居る間は、前の替えから六秒たてば、また四秒だけ一行を替える
    // 11/29 09:55 クラウド 高遠の一時間の持ち主（act bot --mobile 0929 の 132秒 ★★ 同じ印・五度目）：四秒替えて六秒ごとに同じ文へ戻すと、
    //   着いた時と六秒後の一行が同じ形になる。五秒ごとに替え、替える文も三つを順に（着いた時と六秒後で必ず違う一行になる）
    if ((F.tkSallyHere = (F.tkSallyHere || 0) + dt) > 3 && (!F.tkSallyHereCall || rt.t - (F.tkSallyCallT ?? -99) > 5)) { F.tkSallyHereCall = true; F.tkSallyCallT = rt.t; F.tkSallyLineN = ((F.tkSallyLineN ?? -1) + 1) % 3; }
    if (foe) F.tkSallyIdle = Math.min(F.tkSallyIdle || 0, 0);
    else if ((F.tkSallyIdle = (F.tkSallyIdle || 0) + dt) > 2.5) {
      // 11/18 05:05 持ち主（act bot 85秒：声掛けの後の八秒の間に「着いても6秒なにも起きない」が一回）：次の声までを五秒半に（言い回しは三つを順に・同じ文は十六秒より空く）
      F.tkSallyIdle = -3;
      const calls = ['城兵が来るぞ！　槍をそろえよ！', '大手門前で受けよ！　列を離れるな！', '門から出る城兵を迎え撃て！'];
      rt.say('森長可', calls[(F.tkSallyCallN = (F.tkSallyCallN || 0) + 1) % calls.length], 3.4);
      // 11/28 22:40 クラウド 高遠の一時間の持ち主（act bot 97秒 ★★「味方の槍の列」に着いて6秒なにも起きない）：森の声は同じ文の間・
      //   待ち列・声の門で落ちる事がある。声に頼らず、右上の任務の一行を四秒だけ「門から城兵が出る」に替える（字は足さない・行を替えるだけ）
      const st = (F.sallyRelief || F.reserveDef)?.real;
      const out = st && !st.routed ? st.units.filter((u) => takatoFighter(u) && !u.noTarget && u.pos.x > 84 &&
        Math.abs(u.pos.y - pp.y) < 3 && !rt.army.wallBetween(pp, -1, u.pos)) : [];
      if (out.length >= 2) {
        // 一度に寄せるのは四人まで（囲ませない）。城兵は sallyAim と同じく門から二十mより外へは出さない。
        const [ax, az] = this.sallyAim(rt);
        out.sort((a, b) => Math.hypot(a.pos.x - pp.x, a.pos.z - pp.z) - Math.hypot(b.pos.x - pp.x, b.pos.z - pp.z));
        for (const u of out.slice(0, 4)) { u.moveTo = { x: ax + (Math.random() - .5) * 3, z: az + (Math.random() - .5) * 3 }; u.aiT = Math.min(u.aiT ?? 0, .4); }
      } else if ((F.tkSallyWait || 0) > 40 && !receivedSally(F)) {
        // 11/28 18:50 クラウド高遠の持ち主（act bot --mobile 1480秒 任務失敗：135秒に「味方の槍の列」(97,0) に着いてから二十分、
        //   門の外へ出る城兵が一人もおらず②が済まずに時が尽きた）：印で四十秒待っても門の外に城兵が二人と出なければ、
        //   城兵は門の内へ退いた事にして②を済ませる（人は足さない・減らさない。寄せられる城兵がいる間は今まで通り寄せる）
        F.sallyContact = Math.max(F.sallyContact || 0, 4);
        if (F.sallyOut) { F.sallyOut = false; F.sallyUntil = rt.t; }
        if (!F.sallyOut && !F.sallyUntil && !F.sallyReturning) rt.unmark('sally');
        rt.say('森長可', '城兵は門の内じゃ！　三の丸へ押し入れ！', 3.6);
      }
    }
    if (!foe) F.tkSallyWait = (F.tkSallyWait || 0) + dt;
    else F.tkSallyWait = 0;
  } else { F.tkSallyIdle = 0; F.tkSallyHere = 0; F.tkSallyHereCall = false; F.tkSallyStallT = null; F.tkSallyWait = 0; }
  // 11/18 05:40 持ち主（act bot 717秒「主殿の守りを崩す」の印に着いても6秒なにも起きない・K175）：⑤の印から十m内に着いて
  //   二秒半、二十m内に城兵がいなければ、本丸に残る近習・城兵を四人まで本人の前へ寄せて声を掛ける。寄せる者が一人もいなければ、
  //   盛信と対面した事にして（はなも出す）最期の場面へ進める。人は足さない。
  const honMk = F.honFell && !F.keep?.down && !F.lordDying && !F.ending && !rt.over && rt.player.u.alive ? rt.markers?.find((m) => m.id === 'rally') : null;
  const honAt = honMk && (typeof honMk.pos === 'function' ? honMk.pos() : honMk.pos);
  if (honAt && Math.hypot(honAt.x - pp.x, honAt.z - pp.z) < 10) {
    let foe = false;
    for (const o of rt.army.units) {
      if (o.team === rt.player.u.team || !takatoFighter(o) || o.fleeing || o.isStruct || o.noTarget) continue;
      // 05:58 追い（act bot 601秒にまた出た）：塀・壁の向こうの城兵は「寄って来る敵」に数えない
      //   11/18 22:40 持ち主（夜50-15 476秒にまた出た）：二十m内にいても、八m より遠く本人を的にしていない城兵（持ち場の射手・
      //   立ち止まる者）は「寄って来る敵」に数えない。数えると寄せも声も起きないまま待つ。
      const od = Math.hypot(o.pos.x - pp.x, o.pos.z - pp.z);
      //   11/19 08:05 持ち主（act bot 653秒にまた出た）：八m 内でも、ほかの寄せ手と斬り結んでいる城兵は「寄って来る敵」に数えない
      const busy = o.target && o.target !== rt.player.u && o.target.alive && !o.target.gone;
      if (od < 20 && Math.abs(o.pos.y - pp.y) < 3 && (od < 8 && !busy || o.target === rt.player.u) && !rt.army.wallBetween?.(pp, -1, o.pos)) { foe = true; break; }
    }
    if (foe) F.tkHonIdle = Math.min(F.tkHonIdle || 0, 0);
    else if ((F.tkHonIdle = (F.tkHonIdle || 0) + dt) > 2.5) {
      F.tkHonIdle = -3;
      const left = [...(F.lastGuards || []), ...(F.defenders || []).flatMap((d) => d?.real?.units || [])]
        .filter((u) => u.alive && takatoFighter(u) && !u.fleeing && !u.noTarget && !u.isStruct && u.type !== 'gun' && u.type !== 'bow' &&
          F.C?.kuruwa?.hon?.test(u.pos.x, u.pos.z));
      if (left.length) {
        left.sort((a, b) => Math.hypot(a.pos.x - pp.x, a.pos.z - pp.z) - Math.hypot(b.pos.x - pp.x, b.pos.z - pp.z));
        for (const u of left.slice(0, 4)) {
          u.perch = null; if (u.group) { u.group.noAI = false; u.group.fixed = false; }
          u.moveTo = { x: pp.x + (Math.random() - .5) * 4, z: pp.z + (Math.random() - .5) * 4 }; u.aiT = Math.min(u.aiT ?? 0, .4);
        }
        const calls = ['近習が来るぞ！　主殿前で迎え撃て！', '戸口の城兵を押せ！　味方と主殿へ！', '主殿で散るな！　味方と背を守り合え！'];
        rt.say('森長可', calls[(F.tkHonCallN = (F.tkHonCallN || 0) + 1) % calls.length], 3.4);
      } else {
        if (F.metLord == null) F.metLord = rt.t - 5;
        if (!F.hanaReleased) { F.hanaReleased = true; if (F.hana) { F.hana.noTarget = false; F.hana.perch = null; } if (F.hanaGroup) { F.hanaGroup.noAI = false; F.hanaGroup.order = 'attack'; } }
        rt.say('使番', '主殿の守りは崩れた！　仁科五郎は奥の間じゃ', 3.4);
      }
    }
  } else F.tkHonIdle = 0;
  // 11/18 act bot「旗の印に着いても6秒なにも起きない」：旗の下の十二秒の締めの間、着いた時と半ばで
  // 勝鬨と使番の声を上げ、残る城兵を旗へ寄せる（着いたら必ず一つ起こす・K175）。字は足さない。
  if (F.honFell && !F.ending && !rt.over && F.honHold > 0) {
    if (!F.flagCallA) {
      F.flagCallA = true;
      rt.say('森長可', '城兵が来るぞ！　本丸の旗を守れ！', 4);
      for (const d of F.defenders || []) if (d?.real?.units?.some((u) => u.alive)) d.order({ id: 'attack' });
    } else if (!F.flagCallB && F.honHold >= 6) {
      F.flagCallB = true;
      rt.say('使番', '本丸に織田の旗が立った！　勝鬨を上げよ！', 4);
    }
  }
  // 大手の塀の狭間から城兵が撃ち下ろす硝煙を、寄せの間だけ塀際に立てる（10/29 採点：鉄砲の煙が見えない）。見た目だけ。
  if (!F.ending && !rt.over && !F.sanFell && rt.t > 6 && rt.t < 150 && rt.t >= (F.wallSmokeT || 0)) {
    F.wallSmokeT = rt.t + 2 + Math.random() * 2.5;
    const z = (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 11);
    // 塀際の煙だけは寄せ道を隠さないので、狭い道用の小さい煙（gunHazeScale）を外して濃く立てる。
    const wd = rt.world.def, keep = wd.gunHazeScale; wd.gunHazeScale = 1;
    for (let i = 0; i < 12; i++) rt.world.gunSmoke(79.5 + (i % 4) * .5, z + (Math.floor(i / 4) - 1) * 3.2);
    wd.gunHazeScale = keep;
    // 狭間の口から吹き出す白い硝煙の塊（見た目だけ。作り置きの十八個を使い回す）。
    const S = TK_POOL.rt === rt ? TK_POOL.s : null;
    if (S) for (let i = 0; i < 4; i++) {
      const p = S.list[S.next++ % S.list.length], zz = z + (i - 1.5) * 1.8 + (Math.random() - .5);
      p.position.set(77.6 + Math.random() * .6, rt.world.heightAt(77.2, zz) + 2.1 + Math.random() * .4, zz);
      p.userData.t = 0; p.userData.life = 7 + Math.random() * 4; p.userData.vx = 1.1 + Math.random() * .6;
      p.visible = true;
    }
  }
  if (TK_POOL.rt === rt && TK_POOL.s) for (const p of TK_POOL.s.list) {
    if (!p.visible) continue;
    const d = p.userData; d.t += dt;
    if (d.t > d.life) { p.visible = false; continue; }
    const k = d.t / d.life, s = .8 + Math.sqrt(d.t) * 1.5;   // 白い大きな玉にしない：横へ流れて薄れる灰の硝煙（10/30）
    p.scale.set(s * 1.9, s * .75, 1);
    p.position.x += d.vx * dt * (1 - k * .7); p.position.y += .35 * dt; p.position.z += .25 * dt;
    p.material.opacity = Math.min(1, d.t * 6) * (1 - k * k) * .5;
  }
  F.commanderStandard.visible = !!this.commanderSignTarget(rt);
  // 開いた門の印：出す・下ろすだけをここで決め、誰が持つかは orphan_flags.js（持つ兵がいなければ隠したまま＝orphanHid）
  for (const item of F.openFlags) { const f = item.flag; if (!item.gate.opened) { f.visible = false; f.userData.orphanHid = false; } else if (!f.visible && !f.userData.orphanHid) f.visible = true; }
  // 息切れも援護の合図にする。無傷でも構えが続かない時は近い味方が受け持つ。
  // 一秒ごとの既存の探索を使い、壁越しや離れた味方には割り込ませない。
  const spent = needsRest(rt) || F.meleePressure;
  if (F.refresh && rt.player.u.alive && (!rt.over || rt.withdrawal))
    allyCover(rt, rt.player.u, spent ? coverTired : coverNear);
  if (!F.refresh || F.ending || rt.over || !rt.player.u.alive) return;
  // 息切れの時は敵の足元でなく、敵から離れた味方の後ろへ印を置く。
  // 一秒に一度だけ探し、座標は使い回す。壁と崖の向こうは退き先にしない。
  const player = rt.player, pos = player.u.pos;
  // 布が尽きても、安全な退き先の選び方と到着後の待ちを保つ。
  const treating = needsShelter(rt);
  // 敵から七歩離れただけで印を消さない。安全な印へ着き、気力が戻るまで保つ。
  // 傷そのものの全快は待たず、布が使えない時も戦の進行へ戻れるようにする。
  if (F.retreatTo) {
    const q = F.retreatTo, probe = F.retreatProbe;
    probe.pos.x = q.x; probe.pos.y = q.y; probe.pos.z = q.z;
    const distance = Math.hypot(pos.x - q.x, pos.z - q.z);
    // 11/18 23:40 持ち主（夜50-33 の act bot 598秒：休む印に着いて六秒なにも起きない★★・K175）：
    //   印の八歩の内へ着いたら、退き一つに一度だけ組頭が声を掛ける（息・布・受け持ちの言葉。兵と傷は変えない）
    // 11/19 05:05 持ち主（act bot 123秒：寄せ道の休み場の十m 手前で着いたのに、声は八歩の内まで出ず六秒なにも起きない）：声を十m の内で掛ける
    if (distance < 10 && !F.restSaid) {
      F.restSaid = true;
      // 11/29 01:10 クラウド 高遠の一時間の持ち主（act bot --mobile 122秒 ★★「休む印」に着いて6秒なにも起きない）：組頭の声は声の門で落ちる事がある。
      //   声に頼らず、着いた時に任務の一行も四秒『息を整えよ。前は味方が受ける』に替える（字は足さない・行を替えるだけ）
      F.tkRestCallT = rt.t;
      rt.say('組頭', needsBandage(rt) ? '傷に布を巻け。城兵は我らが止める' : F.retreatGuarded ? '息を整えよ。前は槍衆に任せよ' : '下がれ。城兵はわしが食い止める', 3);
    }
    // 12/05 17:00 クラウド 高遠の一時間の持ち主（act bot --mobile 1652-2 の 172秒★★『味方の後ろ』に着いて六秒なにも起きない：声は十m の内で先に済み、着いた時には何も起きなかった）：
    //   印に着いた時（一・五m の内）にもう一度だけ、そばの槍衆が前へ一歩出る声と任務の一行の四秒の替え（字は足さない・行を替えるだけ）
    if (distance < 1.5 && !F.restArrSaid) {
      F.restArrSaid = true; F.tkRestCallT = rt.t;
      rt.say('槍衆', needsBandage(rt) ? '手当てを急げ。城兵は通さぬ' : 'ここは任せよ。息を整えよ', 3);
    }
    // 構えた退き足では十二秒で届かないことがある。半歩進める間は退避を保つ。
    // 同じ所で詰まった時の打ち切りは残し、安全な到着先だけで手当てを待つ。
    if (distance < F.retreatBest - .5) {
      F.retreatBest = distance; F.retreatUntil = rt.t + 12;
    }
    // 安全な後方へ着いたら、布の待ち時間や三秒の長押し中に印を消さない。
    // 護衛と間合いが崩れた時の再探索は、この下の判定へ渡す。
    if (distance < 1.5 && treating && bandageSpace(rt, pos, 8))
      F.retreatUntil = Math.max(F.retreatUntil, rt.t + 12, player.treatmentNext + 6);
    if (rt.t >= F.retreatUntil || !rt.world.walkable(q.x, q.z, pos.y) || rt.army.wallBetween(pos, -1, q) ||
        !retreatClear(rt, pos, q) ||
        // 護衛のいない緊急の一歩は、城兵を離したら役目を終える。
        // 野原の印は探し直すが、手当てできる陰への退き足は保つ。
        (!F.retreatGuarded && !F.closeFoe?.alive && !(treating && bandageSpace(rt, q))) ||
        // 緊急の一歩へ着いても、追手の刃が届くなら次の退き先を探す。
        // 印の手前で二十四秒待ち続け、構えを崩されるのを防ぐ。
        (distance < 1.5 && F.closeFoe?.alive && needsBreath(rt) &&
          Math.hypot(pos.x - F.closeFoe.pos.x, pos.z - F.closeFoe.pos.z) <= (F.closeFoe.reach || 2.8) + 1) ||
        // 選んだ後に護衛が進む・城兵が寄ることもある。着く前でも安全を失った印は選び直す。
        // 緊急の退き先は残し、安全な場所がない乱戦で退く足を止めない。
        (treating && F.retreatSheltered && !bandageSpace(rt, distance < 1.5 ? pos : q, distance < 1.5 ? 8 : 10)) ||
        // 布を巻ける前の退避も、護衛が去った野原に印を残さない。
        (F.retreatGuarded && !retreatGuard(rt, q)) ||
        // 着いた後に護衛が去った所で、出血したまま手当てを待ち続けない。
        (distance < 1.5 && treating && !bandageSpace(rt, pos, 8)) ||
        (distance < 1.5 && player.sta >= player.maxSta * .65 &&
          !(player.guardBroken > 0) && !F.meleePressure && !treating)) F.retreatTo = null;
  }
  // 11/19 k365-cloud-50：bot の跡に退いた訳を残す（r 気力・受け崩し／m 囲まれそう／h 命六割未満／s 矢を避ける陰／t 手当て中／f 近い城兵）
  F.retreatWhy = F.retreatTo ? F.retreatWhy : (needsRest(rt) ? 'r' : '') + (F.meleePressure ? 'm' : '') + (rt.player.u.hp < rt.player.u.maxHp * .6 ? 'h' : '')
    + (needsShelter(rt) ? 's' : '') + (treating ? 't' : '') + (F.closeFoe?.alive ? 'f' : '');
  if (!F.retreatTo && needsBreath(rt) && (F.closeFoe?.alive || treating || needsRest(rt))) {
    const p = rt.player.u.pos, foe = F.closeFoe?.alive ? F.closeFoe.pos : null;
    const point = F.retreatPoint, probe = F.retreatProbe;
    const danger = foe ? Math.hypot(p.x - foe.x, p.z - foe.z) : 0;
    let best = Infinity, support = null, supportDistance = Infinity;
    F.retreatOnRoad = false;
    // 城兵が離れた直後も、息切れしたまま門へ進み直さない。
    // すでに護衛の後ろなら足を止める。敵との間合いと足場は既存の判定で調べる。
    if (!F.closeFoe && (treating || needsRest(rt)) && clearFoot(rt, p) &&
        (treating || retreatGuard(rt, p)) && bandageSpace(rt, p, 8)) {
      point.x = p.x; point.y = p.y; point.z = p.z;
      F.retreatTo = point;
      best = 0;
    }
    for (const ally of rt.army.units) {
      if (best === 0) break;
      if (!ally.alive || ally.isPlayer || ally.team !== rt.player.u.team || ally.isStruct ||
          ally.fleeing || ally.woundOut || ally.rearWound || ally.downed || ally.noTarget ||
          ally.group?.hidden || ally.group?.routed || ally.type === 'porter' ||
          ally.civ || ally.farSim || ally.stagger > 0 || ally.hp < ally.maxHp * .35 ||
          ally.type === 'dummy' || (!treating && (ally.type === 'gun' || ally.type === 'bow')) ||
          Math.abs(ally.pos.y - p.y) >= 3) continue;
      const d = Math.hypot(ally.pos.x - p.x, ally.pos.z - p.z);
      // 一度で護衛まで届かなくても、緊急の退き足を味方の側へ寄せる。
      // 壁の向こうの兵は目当てにせず、同じ探索で近い一人だけを覚える。
      if (d < supportDistance && !rt.army.wallBetween(p, -1, ally.pos)) {
        support = ally; supportDistance = d;
      }
      const source = foe || p;
      const away = Math.hypot(ally.pos.x - source.x, ally.pos.z - source.z);
      if (d > (treating ? 18 : 12) || away < danger + 2) continue;
      for (const offset of retreatOffsets) {
        const x = ally.pos.x + (ally.pos.x - source.x) / away * offset;
        const z = ally.pos.z + (ally.pos.z - source.z) / away * offset;
        probe.pos.x = x; probe.pos.z = z; probe.pos.y = rt.world.heightAt(x, z);
        if (!rt.world.walkable(x, z, p.y) || rt.army.wallBetween(p, -1, probe.pos)) continue;
        const distance = Math.hypot(x - p.x, z - p.z);
        if (distance > (treating ? 24 : 18) || !retreatClear(rt, p, probe.pos)) continue;
        // 「味方の後ろ」と案内する先には、実際に戦える護衛を残す。
        if (!retreatGuard(rt, probe.pos)) continue;
        // 手当てできる陰を優先する。十歩あく所がなくても、まず刃の間合いから退いて息を戻す。
        // 乱戦で全候補を捨てると、息切れしたまま城兵の前に居残ってしまう。
        // 手当てできずに離れたばかりの足元を、同じ退き先として選び直さない。
        if (treating && distance < 3 && !player.treatmentShelter(p)) continue;
        // 護衛のいる候補から、布を巻ける間合いを距離より優先する。
        const score = distance + retreatExposure(rt, probe) * 6 + retreatCost(rt, probe);
        if (score >= best) continue;
        best = score;
        point.x = x; point.z = z; point.y = probe.pos.y;
        F.retreatTo = point;
      }
    }
    // 味方の後ろが見つかっても手当てできない時は、通って来た道とも比べる。
    // 息を戻すだけなら従来どおり近い退き先を使い、探索は一秒に一度に保つ。
    if (best !== 0 && (!F.retreatTo || treating && !bandageSpace(rt, point))) {
      let nearest = -1, roadDistance = 6;
      for (let i = 0; i < retreatRoad.length; i++) {
        const q = retreatRoad[i], d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < roadDistance) { roadDistance = d; nearest = i; }
      }
      for (let i = nearest; i >= 0; i--) {
        const q = retreatRoad[i], distance = Math.hypot(q.x - p.x, q.z - p.z);
        if (distance < 3 || distance > 18 ||
            (foe && Math.hypot(q.x - foe.x, q.z - foe.z) < danger + 2)) continue;
        probe.pos.x = q.x; probe.pos.z = q.z; probe.pos.y = rt.world.heightAt(q.x, q.z);
        if (!rt.world.walkable(q.x, q.z, p.y) || rt.army.wallBetween(p, -1, probe.pos) ||
            !retreatClear(rt, p, probe.pos)) continue;
        // 周囲の探索と同じく、実際に手当てできる後方は候補に残す。
        // 四歩半以内の護衛がいなくても、六歩以内の味方と遮蔽で安全なら道を退ける。
        if (!retreatGuard(rt, probe.pos) && !(treating && bandageSpace(rt, probe.pos))) continue;
        const score = distance + retreatExposure(rt, probe) * 6 + retreatCost(rt, probe);
        if (score >= best) continue;
        best = score;
        point.x = q.x; point.z = q.z; point.y = probe.pos.y;
        F.retreatTo = point; F.retreatOnRoad = true;
      }
    }
    // 道でも手当てできなければ周囲も比べ、先に見つけた危険な場所で探索を打ち切らない。
    // 崖・壁・敵を横切る候補は既存の判定で除き、矢玉の少ない場所を優先する。
    if (best !== 0 && (!F.retreatTo || treating && !bandageSpace(rt, point))) for (const q of retreatField) {
      if (q.distance < 6) continue;
      const x = p.x + q.x, z = p.z + q.z;
      if (foe && Math.hypot(x - foe.x, z - foe.z) < danger + 2) continue;
      probe.pos.x = x; probe.pos.z = z; probe.pos.y = rt.world.heightAt(x, z);
      // 手当てできる陰なら、護衛が離れていても退ける。塀の鉄砲の前に居残らせない。
      // 遮蔽のない野原は、従来どおり護衛の届く所だけにする。
      if (!retreatGuard(rt, probe.pos) && !(treating && bandageSpace(rt, probe.pos))) continue;
      if (!rt.world.walkable(x, z, p.y) || !retreatClear(rt, p, probe.pos)) continue;
      const score = q.distance + retreatExposure(rt, probe) * 6 + retreatCost(rt, probe);
      if (score >= best) continue;
      best = score;
      point.x = x; point.z = z; point.y = probe.pos.y;
      F.retreatTo = point; F.retreatOnRoad = false;
    }
    // 護衛の後ろへ一度で戻れない乱戦でも、息切れしたまま前進を再開しない。
    // 六歩先が門柱や喰違いの塀でも、二歩・三歩半の退き足は残す。
    // 広く退ける候補を優先し、短い足は次の探索で護衛へつなぐ。
    // 手当てできる所とは呼ばず、壁・切岸・城兵を横切る線は従来どおり除く。
    if (!F.retreatTo && foe) for (const q of retreatField) {
      if (q.distance > 6) continue;
      const x = p.x + q.x, z = p.z + q.z;
      // 二歩の候補に二歩の離隔を求めると、敵の真正面の反対以外へ退けない。
      // 門前では斜めの短い一歩も残し、次の探索で味方の後ろへつなぐ。
      const separation = Math.hypot(x - foe.x, z - foe.z) - danger;
      if (separation < Math.min(2, q.distance * .25)) continue;
      probe.pos.x = x; probe.pos.z = z; probe.pos.y = rt.world.heightAt(x, z);
      if (!rt.world.walkable(x, z, p.y) || !retreatClear(rt, p, probe.pos)) continue;
      // 二歩以上離れられる退路がある間は、従来どおりそちらを先に使う。
      const score = (separation < 2 ? 1000 : 0) + (q.distance < 6 ? 100 : 0) + q.distance + retreatExposure(rt, probe) * 6 + (inOteMoat(x, z) ? 500 : 0) +
        (support ? Math.hypot(x - support.pos.x, z - support.pos.z) : 0);
      if (score >= best) continue;
      best = score;
      point.x = x; point.z = z; point.y = probe.pos.y;
      F.retreatTo = point;
    }
    // 味方が移動して手当ての条件が崩れても、同じ場所で待ち続けない。
    if (F.retreatTo) {
      F.retreatSheltered = bandageSpace(rt, point, Math.hypot(p.x - point.x, p.z - point.z) < 1.5 ? 8 : 10);
      F.retreatGuarded = retreatGuard(rt, point);
      F.retreatBest = Math.hypot(p.x - point.x, p.z - point.z);
      F.retreatUntil = rt.t + 24;
      F.restSaid = false; F.restArrSaid = false;
    }
  }
  // 手負いで二人に挟まれかけたら、そばの味方の槍が割って入り、寄せる城兵を押し返す（九秒に一度）。
  // 兵の数と一撃の重さは変えない。押し返した一息に、列の後ろへ退ける。
  const P = rt.player.u;
  // 気力が尽きて構えが崩れた時も同じ（崩れた構えで二人を受け続けると、一撃ごとに深手になる）。
  if ((P.hp < P.maxHp * 0.75 || spent) && rt.t >= (F.rallyAt || 0)) {
    let close = 0, mate = false;
    rt.army.forNear(P.pos.x, P.pos.z, 8, (o) => {
      if (!o.alive || o.isPlayer || o.fleeing || o.isStruct || o.noTarget || o.woundOut ||
          o.downed || o.rearWound || o.group?.hidden || o.group?.routed ||
          Math.abs(o.pos.y - P.pos.y) > 2.5 || rt.army.wallBetween(o.pos, -1, P.pos, false)) return;
      const d = Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z);
      if (o.team !== P.team) { if (d < 5 && (o.sidearm || o.type !== 'gun' && o.type !== 'bow')) close++; }
      else if (o.type !== 'porter' && o.type !== 'gun' && o.type !== 'bow') mate = true;
    });
    if (mate && close >= 2) {
      F.rallyAt = rt.t + 9;
      rt.army.forNear(P.pos.x, P.pos.z, 5, (o) => {
        if (!o.alive || o.team === P.team || o.fleeing || o.isStruct || o.noTarget || o.woundOut ||
            Math.abs(o.pos.y - P.pos.y) > 2.5 || rt.army.wallBetween(o.pos, -1, P.pos, false)) return;
        const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
        if (l > 5) return;
        o.push.x += dx / l * 4; o.push.z += dz / l * 4;
        o.stagger = Math.max(o.stagger || 0, 1.2);
        o.atk = null; o.swing = null; o.target = null; o.cd = Math.max(o.cd || 0, 1.4); o.aiT = 0.8;
      });
      rt.bark('城兵は味方が止める！　列の後ろへ下がれ', true);
    }
  }
  const guide = this.guideMarker(rt), gateTask = rt.objectives.find(o => o.id === '_gate');
  // 退き先を解除した同じ更新で、曲輪の案内にも現在の下知を戻す。
  this.guideAssault(rt);
  // 遠い門の掛矢の札で、城兵を受ける下知や喰違いの道案内を上書きしない。
  if (gateTask) {
    gateTask.kind = guide === '_gate' ? 'order' : 'side';
    // 操作キーの英字を札へ出さず、打ち場と長押しを伝える。
    if (rt._gg?.cur) gateTask.text = `${rt._gg.cur.name}を打て（${isTouch ? '「打つ」' : '打つ操作'}を長押し）`;
  }
  if (guide === 'roomExit') {
    this.guideAssault(rt);
    rt.objProgress('main', '戸口の印を通って外へ出よ');
  } else if (!F.ending && !rt.over && (player.treating || player.treatmentReady)) {
    this.guideAssault(rt);
    // 道へ戻る補足も残さず、長押しの間は足を止める案内にそろえる。
    rt.objProgress('main', player.treating ? '手当てを続けよ' : '手当て');
  } else if (guide === 'fallBack') {
    this.guideAssault(rt);
    rt.objProgress('main', player.treating || player.treatmentReady ? restingTreatmentLabel(rt)
      : F.tkRestCallT != null && rt.t - F.tkRestCallT < 4 && !needsBandage(rt) ? '息を整えよ。前は味方が受ける'
      : Math.hypot(pos.x - F.retreatTo.x, pos.z - F.retreatTo.z) < 1.5
        ? this.retreatGuideLabel(rt, true)
        : retreatTravelLabel(rt));
  } else if (F.closeFoe?.alive) {
    this.guideAssault(rt);
    rt.objProgress('main', needsBreath(rt) ? retreatTravelLabel(rt)
      : isTouch ? '敵に向いて受け、「突く」で返せ' : '右押しで受け、左押しで返せ');
  } else if (guide === '_gate') {
    this.guideAssault(rt);
    rt.objProgress('main', isTouch ? '「打つ」を長押し。槍では門を壊せない'
      : '打つ操作を長押し。槍では門を壊せない');
  } else if (guide === 'sally') {
    const p = rt.player.u.pos;
    let near = false;
    for (let i = 0; i < 2 && !near; i++) {
      const group = (i === 0 ? F.oteSpear : F.reserve).real;
      if (!group || group.routed) continue;
      for (const u of group.units) {
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
        if ((u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2 < 64 && Math.abs(u.pos.y - p.y) < 3) { near = true; break; }
      }
    }
    rt.objProgress('main', F.tkSallyCallT != null && rt.t - F.tkSallyCallT < 4 ? ['大手門前で槍を揃え、城兵を迎え撃て', '大手門から出る城兵を、列で迎え撃て', '大手門から出る城兵を、槍の列で突け'][F.tkSallyLineN || 0]
      : near ? '大手門前で味方と城兵を迎え撃て。深追いするな'
      : '大手門前の槍の列へ戻れ。深追いするな');
  } else if (guide === 'oteRoad' && F.step >= 1) {
    const gate = F.roadGuide.gate;
    // 11/29 00:45 クラウド 高遠の一時間の持ち主（act bot --mobile 420秒 ★★「寄せ道の曲がり角」に着いて6秒なにも起きない）：喰違いの角の
    //   印は一歩半の内へ入るまで次の角へ進まず、詰まった味方の後ろで十m 内に立つと札も声も変わらない。同じ角の十m 内に三秒立てば、
    //   その角ごとに一度、任務の一行を四秒『味方の脇を抜け、次の角へ』に替える（字は足さない・行を替えるだけ）
    // 12/12 18:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1839 の 286秒・372秒★「寄せ道へ戻る」に着いて6秒なにも起きない）：
    //   一行の替えが同じ点で一度きりだったので、前に一度来た点へ戻ると何も起きなかった。戻る印は別の点と数え、同じ点でも三十秒たてば
    //   もう一度替える（?k1212rr=0 で前）
    const RR = !/[?&]k1212rr=0(&|$)/.test(globalThis.location?.search || '');
    // 12/19 14:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1426-2 の 209秒 ★★「寄せ道へ戻る」に着いて6秒なにも起きない）：戻る印は
    //   本人を道へ下ろした一点で、本人が動くと一m ごとに動く。一m ごとの点を別の印と数えて三秒の数えを毎度やり直し、替えが出なかった。
    //   戻る印は五m の升（遊び手の数えと同じ）で一つと数え、升が替わっても十m 内に居る間は三秒の数えを続ける（?k1219rr2=0 で前）
    const RR2 = RR && !/[?&]k1219rr2=0(&|$)/.test(globalThis.location?.search || '');
    // 12/26 20:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2045 の 326秒 ★★「寄せ道の曲がり角」に着いて6秒なにも起きない）：
    //   道の印は本人が道の縁に寄ると角の点と道へ戻す点（戻る印）を行き来し、そのたびに鍵（一m の点と r の印）が替わって三秒の数えが毎度やり直しになり、
    //   一行の替えが出なかった（遊び手は印を五m の升で一つと数える）。鍵を戻るかどうかに関わらず五m の升一つにそろえる（?k1226rb=0 で前）
    const RB = RR2 && !/[?&]k1226rb=0(&|$)/.test(globalThis.location?.search || '');
    const rp = rt.player.u.pos, rk = RB ? `${Math.round(F.roadGuide.x / 5)},${Math.round(F.roadGuide.z / 5)}` : RR2 && F.roadGuide.returning ? `${Math.round(F.roadGuide.x / 5)},${Math.round(F.roadGuide.z / 5)}r`
      : `${Math.round(F.roadGuide.x)},${Math.round(F.roadGuide.z)}${RR && F.roadGuide.returning ? 'r' : ''}`;
    if (Math.hypot(F.roadGuide.x - rp.x, F.roadGuide.z - rp.z) < 10) {
      if (F.tkRoadKey !== rk || F.tkRoadT0 == null) { const keep = RR2 && F.tkRoadT0 != null && F.roadGuide.returning && /r$/.test(F.tkRoadKey || ''); F.tkRoadKey = rk; if (!keep) F.tkRoadT0 = rt.t; }
      if (rt.t - F.tkRoadT0 > 3 && (F.tkRoadCallKey !== rk || RR && rt.t - F.tkRoadCallT > 30 && rt.t - F.tkRoadT0 > 3)) { F.tkRoadCallKey = rk; F.tkRoadCallT = rt.t; F.tkRoadT0 = rt.t; }
    } else F.tkRoadT0 = null;
    // 11/29 08:42 クラウド 高遠の一時間の持ち主（act bot --mobile 0830 の 642秒 ★★「寄せ道へ戻る」に着いて6秒なにも起きない）：戻る印も同じく、
    //   三秒立てば四秒だけ一行を『道へ戻った。味方の後ろに付いて門へ進め』に替える（字は足さない・行を替えるだけ）
    if (F.tkRoadCallT != null && rt.t - F.tkRoadCallT < 4 && !gate) rt.objProgress('main', F.roadGuide.returning ? '道の印から、味方に続いて門へ進め' : '味方の脇を抜け、次の角へ進め');
    else rt.objProgress('main', F.roadGuide.returning ? '深追いせず、道の印へ戻って味方と進め'
      : gate ? '門の印へ進み、掛矢で門を打て'
      : F.roadGuide.x >= 90 ? '竹束の切れ目を通り、道の印へ進め' : '柵に沿って曲がり、道の印へ進め');
  }
  // 12/19 15:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1446 の 367秒 ★★「寄せ道の曲がり角」に着いて6秒なにも起きない・⑥の段）：
  //   本丸が落ちた後も道の印は出たままだが、今の案内が道でない（旗を守る・主殿など）と、着いても一行の替えが出なかった。
  //   道でない案内の間も、道の印の十m 内に三秒立てば四秒だけ一行を替える（同じ升は三十秒あける・字は足さない・?k1219rd=0 で前）
  if (guide !== 'oteRoad' && F.roadGuide && !/[?&]k1219rd=0(&|$)/.test(globalThis.location?.search || '')) {
    const mk = rt.markers?.find((m) => m.id === 'oteRoad'), at = mk && (typeof mk.pos === 'function' ? mk.pos() : mk.pos);
    const rp = rt.player.u.pos;
    if (at && Math.hypot(at.x - rp.x, at.z - rp.z) < 10) {
      const k = `${Math.round(at.x / 5)},${Math.round(at.z / 5)}`;
      F.tkRoad2T0 ??= rt.t;
      if (rt.t - F.tkRoad2T0 > 3 && (F.tkRoad2Key !== k || rt.t - (F.tkRoad2CallT ?? -99) > 30)) { F.tkRoad2Key = k; F.tkRoad2CallT = rt.t; F.tkRoad2T0 = rt.t; }
    } else F.tkRoad2T0 = null;
    if (F.tkRoad2CallT != null && rt.t - F.tkRoad2CallT < 4) rt.objProgress('main', F.honFell ? '道の印を伝い、本丸の旗の下へ急げ' : '道の印から、味方に続いて進め');
  }
  // 12/23 06:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0519 の 234秒 ★★ ⑤の頃 印「寄せ道へ戻る」に着いて6秒なにも起きない）：
  //   四十五秒動けない時の戻りの印（takato/stuck.js の tk-recover・同じ「寄せ道へ戻る」）は、上の二つの一行替えのどちらにも入らず、
  //   零・八m 内へ入るまで消えないので、詰まった味方の後ろの十m 内に立つと札も声も変わらなかった。戻りの印の十m 内に三秒立てば
  //   四秒だけ一行を替え、三m 内で三秒近づけなければ着いたと見て印を外す（字は足さない・?k1223rc=0 で前）
  if (guide === 'tk-recover' && F.tkRecovery && !/[?&]k1223rc=0(&|$)/.test(globalThis.location?.search || '')) {
    const q = F.tkRecovery, rp = rt.player.u.pos, d = Math.hypot(q.x - rp.x, q.z - rp.z);
    if (d < 10) {
      const k = `${Math.round(q.x / 5)},${Math.round(q.z / 5)}`;
      F.tkRecT0 ??= rt.t;
      if (rt.t - F.tkRecT0 > 3 && (F.tkRecKey !== k || rt.t - (F.tkRecCallT ?? -99) > 30)) { F.tkRecKey = k; F.tkRecCallT = rt.t; F.tkRecT0 = rt.t; }
      const b = F.tkRecBest || (F.tkRecBest = { k: '', d: 1e9, t: 0 });
      if (b.k !== k || d < b.d - .3) { b.k = k; b.d = d; b.t = rt.t; }
      else if (d < 3 && rt.t - b.t > 3) { F.tkRecovery = null; rt.unmark('tk-recover'); F.tkRecBest = null; }
    } else F.tkRecT0 = null;
    if (F.tkRecCallT != null && rt.t - F.tkRecCallT < 4) rt.objProgress('main', '道の印から、味方に続いて門へ進め');
  }
};

// 城攻めの部品（siege_kit.js。battle.js が組み、毎コマ動かす）：大手の枡形・横矢の張り出しは縄張り（castles/takato.js）が建てる。
// ここでは今ある三の丸の柵と枡形の塀を狭間に借り、寄せる自分へ鉄砲と矢を射かける（兵・塀・絵は足さない。白煙は戦の束が受け持つ）。
// 出撃と付け入り：枡形の広場の一隊が大手の門を開けて土橋へ打って出て、寄せ手の横を突いて退く。
// 退くしんがりに追いすがって門の前にいれば、門は閉まらず枡形の二の門も開く（付け入り）。馬出しは高遠に無いので塀は建てず、出口の筋だけに使う。
takato.siegeKit = {
  plan: { x: 77, z: 0, rot: Math.PI / 2, W: 30, yokoya: false, moat: false, kirigishi: 0, umadashi: { kind: 'kaku', r: 3, moatW: 0, depth: 0 }, sakamogi: false, shiyori: false },
  build: { get team() { return SH.tak; }, gate: false, walls: false, bridge: false, umadashi: false, sakamogi: false, shiyori: false, heads: true,
    fire: { smoke: false, hurt: 0, near: 95, close: 16, base: .9, peak: 4.5, arrows: .35 } },
  borrow: { r: 34 },
  when: (rt) => rt.flags.step >= 1 && !rt.flags.sanFell && !rt.flags.ending,
  onBuild: (rt, K) => {
    const G = rt.flags.gates; if (!G?.oteOuter) return;
    const wrap = (g) => ({ struct: g.struct, open: () => { if (!g.opened) g._openNow(false); } });
    K.gate = wrap(G.oteOuter); K.noGate = false;
    if (G.oteInner) K.masu = { inner: wrap(G.oteInner) };
  },
  // 突くのは自分でなく、大手の先手（森長可の槍の列）の横腹。
  sorties: [{ from: 'plaza', fight: 15, again: 30, R: 11,
    strike: (rt) => { const p = rt.flags.oteSpear?.pos; return p ? { x: p.x, z: p.z + 4 } : { x: TW.wx(100), z: 6 }; },
    // 別の部品が出す城兵も、②で本人が受けた相手として記録する。
    group: (rt, K) => (rt.flags.masuSally = enemyGroup(rt, { fixed: true, faction: 'takeda', name: '枡形の城兵', anchor: { ...K.at.plaza }, facing: Math.PI / 2, order: 'hold', width: 3, aggro: 4, morale: 85, fleeDir: { x: -1, z: 0 }, formation: 'yari' },
      [{ type: 'ashigaru', n: 6 }])),
    when: (rt) => { const u = rt.player.u, F = rt.flags, q = shPos(rt); return F.step >= 1 && rt.t > 24 && !F.sanFell && u.alive && Math.hypot(q.x - 77, q.z) < 55; },   // K661：d14 では元の本人（織田）の代わり
    onTsukeiri: (rt) => { rt.flags.tsukeiri = true; } }],
};

// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。
takato.bushou = [{ name: '団忠正', g: /森長可|大手/ }];
// 四将と小笠原の名は、戦場の端から端まで離れても距離で消さない。
// 戦場は東西340m・南北200m。九十五mでは本丸から大手の将の名が消えていた。
takato.nameRange = 400;
// 15分の構成（docs/oda15_plan_1108.md 30）：段は prototype/src/takato/ に一段一ファイル
k15Kakoi(takato, { OTE: K15_OTE, GATE_NI: K15_NI }); k15Nobutada(takato, { GATE_NI: K15_NI, GATE_HON: K15_HON }); k15Rakujo(takato, { GATE_HON: K15_HON });
// 11/18 K363 クラウド k365-cloud-50：途中から続ける時は包囲の段（物見の土手・使いの僧・竹束運び）を済ませた物にして寄せから始める。
//   包囲の段で掛ける「本人の受ける傷は四割」（takato/kakoi.js）も同じに掛ける
if (takato.resumeSteps?.[0]?.[0] === 1) {
  const s1 = takato.resumeSteps[0][1];
  takato.resumeSteps[0] = [1, function (rt) {
    const F = rt.flags;
    if (!(F.step >= 1) && !k15Off(rt)) {
      if (!rt.player.k15soft) { const P = rt.player, td = P.takeDamage; P.k15soft = true; P.takeDamage = function (a, s) { return td.call(this, a * 0.4, s); }; }
      F.kakoiDone = true; F.k15stage = null; F.k15on = false;
      s1.call(this, rt);
      k15Yose(rt, takato, { OTE: K15_OTE, GATE_NI: K15_NI });
      return;
    }
    s1.call(this, rt);
  }];
}
takato.botBrain = k15WrapBot(takato.botBrain);
// 11/26 クラウドす（K674）：勝った後の続きの段（oda_more2.js）の間は、右上の一行と行き先のピンを段の物に譲る
//   （act bot 1073秒：続きの四段の間も「⑥ 本丸の旗の下に集まり…」のままで、ピンも本丸の旗に残っていた。桶狭間 oda_more_oke.js と同じ口）
{ const pin0 = takato.missionPin, head0 = takato.missionHeading;
  takato.missionPin = function (rt, ...a) { if (rt.flags.k652m === 'on') return null; return pin0.call(this, rt, ...a); };
  takato.missionHeading = function (rt, ...a) {
    if (rt.flags.k652m === 'on') { const o = rt.objectives?.find((x) => x.id === 'dp'); if (o?.text) return o.text; }
    return head0.call(this, rt, ...a);
  };
  //   続きの段の任務は、遠い本陣から使番が運ぶ札（script_orders.js relayObjective）に回り、本丸の内まで届かず右上に出なかった（11/26 描かずの確かめ：orderObjectives に dp が残ったまま）。
  //   続きの段の間は、運ばれ待ちの dp の札をその場で任務にする
  const up0 = takato.update;
  takato.update = function (rt, dt) {
    const r = up0.call(this, rt, dt), q = rt.flags.k652m === 'on' && rt.orderObjectives?.get('dp');
    if (q && !q.state) { rt.orderObjectives.delete('dp'); rt.obj('dp', q.text, q.kind, true); }
    return r;
  }; }
// 一つの戦に場面を詰める（台帳 K306・scene_beats.js）：大手へ寄る間に塀から鉄砲の一斉・三の丸の城兵が崩れて味方が追い討つ
takato.beats = [
  { kind: 'volley', when: inStage(0, 5), at: (rt) => aheadOf(rt, 50) },
  { kind: 'rout', r: 40, chase: true, when: inStage(2, 40) },
];
export { takato };
// 城兵の新手（depth_reserve.js の待つ備・前を埋める備）は大手門（x≈74〜77）の内にだけ置く。
//   外に置くと、寄せ手の陣（大手道・竹束の後ろ）に城兵が湧いて見えた（11/13 クラウドか・高遠の残り「新手の置き場が大手の外」）
takato.reserveOk = (rt, p, foe) => {
  // 11/19 持ち主（act bot 178〜227秒：③で大手門 (73,0) に入った本人が、門の内すぐ (68〜72) に並んだ新手十三人に六m 内で囲まれ倒れた）：
  //   城兵の新手は門の内の奥（x58 より内）に置く。③は三の丸の備えと斬り合い、新手は三の丸を取ってから十五m 余り先から寄せる
  if (foe) return p.x < 58;
  // 11/17 ム三 K341③（act bot 460秒）：味方の新手が斜面・切岸 (-21,31) に立ち、行き先へ登れず20秒止まった・隊が一点に重なった。小谷と同じく、
  //   味方の新手は本人と高さの差4m 内で、周り八方（8m）が歩けて高さの差3m 内の平らな所にだけ立てる
  const W = rt.world, me = rt.player?.u?.pos;
  if (me && Math.abs(W.heightAt(p.x, p.z) - me.y) > 4) return false;
  // 11/18 持ち主（act bot 237秒★★：味方の新手が大手道の南 (84,39) に立ち、塀の向こうの城兵へ向かって二十秒止まった＝8回）：
  //   大手門より外では、味方の新手は大手道（z≈0）の十六m 内にだけ立てる（道から門へ続ける所）
  if (p.x > 64) {
    let dm = 1e9;
    for (let i = 0; i < 3; i++) {
      const [ax, az] = ROAD_OTE[i], [bx, bz] = ROAD_OTE[i + 1], vx = bx - ax, vz = bz - az;
      const t = Math.max(0, Math.min(1, ((p.x - ax) * vx + (p.z - az) * vz) / (vx * vx + vz * vz || 1)));
      dm = Math.min(dm, Math.hypot(p.x - ax - vx * t, p.z - az - vz * t));
    }
    if (dm > 16) return false;
  }
  const h0 = W.heightAt(p.x, p.z);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = p.x + Math.cos(a) * 8, z = p.z + Math.sin(a) * 8; if (W.walkable?.(x, z) === false || Math.abs(W.heightAt(x, z) - h0) > 3) return false; }
  return true;
};
// 城兵の新手は一太刀を半分に・間合いが空いても大手の外へ駆け出させない（本人が 24m 内へ踏み込んだ時だけ斬り合う）。
//   act bot 11/13 クラウドか：大手の前で新手に囲まれ 119〜225 秒で倒れた（受けた傷の八割が新手）。待つ備は二線として門の内に立つ
takato.reserveDmgMult = 0.3;
// 12/27 K1227NF（docs/specs/takato_nf_1227.md）：二の丸が落ちた後・命七割未満の間だけ、本人への倍を下げた組の構えずの床も下限 0.3 まで倍に沿わせる（?k1227nf=0 で前）
const K1227NF = !/[?&]k1227nf=0(&|$)/.test(globalThis.location?.search || '');
takato.floorGmMin = (rt) => { const u = rt.player?.u; return K1227NF && rt.flags?.niFell && u && u.maxHp > 0 && u.hp < u.maxHp * 0.7 ? 0.3 : 0.5; };
takato.playerTaken = 0.6;   // 11/15 クラウド：act bot が三の丸の鉄砲の弾に 249・457 秒で倒れた。受ける傷を六割に（弾にも効く）
takato.reserveNoWave = true;
// 新手は一組二十四人・八組まで（曲輪の内の道で新手が重なり、③〜⑤で囲まれ倒れた。11/13 クラウドか）
// 11/13 MB係四：城方の新手 24人×8組（約190）に対し寄せ手の本物は約46人で、③〜⑤で味方の備えが一人二人まで溶け、本人が一人で囲まれた（act bot 10回中6回倒れ・跡 b1,1,1）。
//   城兵は三千・寄せ手は三万。新手は14人×3組までにし、寄せ手は陣から後続の備えを送る（b_takato_siege.js followTick）
takato.reserveSize = 14;
takato.reserveLimit = 3;
// 11/18 04:05 act bot 526秒：二の丸の備え（小山田昌行）11人が move のまま (-40,-4) に21組重なって止まった。move の組も共通の渦の散らし（depth_reserve.js stackMove）に入れる
takato.stackMove = true;
// 11/18 05:55 持ち主（act bot 592秒：大手の第二陣（団忠正の手）9人が path のまま (24,-5) に5組重なって止まった）：path の組も五人から渦の散らしに入れる
takato.stackPath = true;
// 前を埋める備（frontFill）も城兵は四組まで（既定三十組・一組二十八人。③〜⑤の倒れの傷の一番が「新手」だった。11/13 MB係四）
takato.frontFillLimit = 4;
takato.frontFillSize = 14;   // 前を埋める城兵も一組十四人・一太刀半分（reserveDmgMult）
// 大手門の前の段（①②）では新手は門の内で二線として立つだけ。三の丸を取ってから出す（門の前で新手に囲まれ 146〜187 秒で倒れた。11/13 クラウドか）
takato.reserveRelease = (rt) => !!rt.flags.sanFell;
// 11/21 クラウド高遠の持ち主（K582・act bot 643秒：⑤の始めに本人が東の三の丸で傷を癒やす間、共通の新手が三の丸に湧き続け、
//   本丸への土橋と反対の東で百二十秒斬り合って⑤が三百三十秒に延びた）：二の丸を取った後は城方の新手を畳む（今いる新手は本丸へ退き散り、新しく出さない）。
//   本丸の守り（仁科の衆・旗本・近習・はな）はそのまま戦う。三の丸・二の丸が落ちた城兵は奥へ退いた（信長公記）
// 12/23 21:15 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2056 の ⑤ が 324→652秒・前の回は85秒）：畳むのは待つ備（depth_reserve の S.E）だけで、
//   前を埋める備（frontFill の F._ff.groups・同じ『新手』）は二の丸が落ちた後も三の丸・二の丸 (18〜42,0〜11) で本人へ斬りかかり続け、本丸への土橋へ二百秒進めなかった。
//   二の丸が落ちたら、本丸の外にいる前を埋める新手も退き散らせ、本人から三十五m 離れたら消す（本丸の内の者はそのまま戦う・人は足さない・?k1223ff=0 で前）
const TK_FF = !/[?&]k1223ff=0(&|$)/.test(globalThis.location?.search || '');
takato.reserveFold = (rt) => {
  const F = rt.flags;
  if (!F.niFell) return false;
  const G = F._ff?.groups, me = rt.player?.u, hon = F.C?.kuruwa?.hon;
  if (TK_FF && G && G.length && me && hon && !(F._tkFfT > rt.t)) {
    F._tkFfT = rt.t + 1;
    for (const g of G) for (const u of g.units || []) {
      if (!u.alive || u.gone || hon.test(u.pos.x, u.pos.z)) continue;
      if (!u.fleeing) { u.fleeing = true; g.stay = false; }
      if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 35) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
    }
  }
  return true;
};
// 12/23 22:35 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2231＝773秒 達成・問題0 だが逆寄せの記録が 621〜642秒「送0:1〜送5:1」＝
//   新手の波が一人ずつ六度出ては一人なので即「崩れ」に数えられ、本人は十八m 先の一人を前に二十一秒止まった）：共通の本物の兵の上限（K1270・既定150）で
//   波が一人に削られていた → 波は十二人までは上限で削らない（諏訪原・上田・川田と同じ共通の口 def.k780CapKeep・k780_jikan.js・?k1223tcap=0 で前）
if (!/[?&]k1223tcap=0(&|$)/.test(globalThis.location?.search || '')) takato.k780CapKeep = 12;
// 11/28 15:40 クラウド高遠の持ち主（K582 act bot --mobile 296秒 ★★：『武田の曲輪の備え c1』5人が attack・行き先無のまま (62,-58) に6組重なって止まった）：
//   布陣の起こし（fujin_wake.js）で起きた曲輪の脇の塊が、城の内の敵の中心へ持ち場を押し、切岸・塀に突き当たって一点に詰まっていた。
//   曲輪の脇の備えは持ち場（曲輪の脇）を守る城兵なので起こさず、寄る敵とはその場で打ち合う（noEngage を外す）。二の丸が落ちれば崩れて散る（b_takato_siege.js）
takato.fujinWakeHold = (rt, g) => {
  if (!/^武田の曲輪の備え/.test(g.name || '')) return false;
  if (g.noEngage) { g.noEngage = false; g.aggro = Math.max(g.aggro || 0, 8); }
  return true;
};
// 11/28 17:45 クラウド高遠の持ち主（K582 act bot --mobile 139秒 ★★3回：『武田の曲輪の備え a3 二・b1 二』が attack のまま (34,4) で、
//   塀の向こう25〜49m の寄せ手を狙い二十秒動かなかった）：武将に付けた塊（fujin_place.js K466）が城の武将の「かかれ」に付いて
//   狙いの間合い四十m で塀越しの敵を持った。曲輪の脇の備えは武将に付いて追わず持ち場を守り、狙いは十m 内（塀の内に寄る敵）だけにする
takato.fujinFollowHold = (rt, g) => {
  if (!/^武田の曲輪の備え/.test(g.name || '')) return false;
  if (!g._tkKw) { g._tkKw = true; g.seekRange = Math.min(g.seekRange || 10, 10); g.aggro = Math.min(Math.max(g.aggro || 0, 8), 10); }
  return true;
};
takato.holdUnstack = true; takato.stackAllAttack = true;   // 11/19 夜50-31：act bot 865秒 end (57,-4) 大手の後詰（河尻秀隆）16人が hold のまま11組重なる★★。共通の渦の散らし（depth_reserve.js）を使う（金ヶ崎・今福と同じ型）
// 11/18 クラウドす K358【難】（act bot 位置の記録 2156：④二の丸の土橋の段 209→293秒で本人の討ち取り1。本人は三の丸の道 (62,14) で
//   味方十五人と並んで新手・小山田昌行の衆と押し合うのに、五歩内の敵が四人を超えるたび playbot の囲みの退き（close≥4）で下がり続けた。
//   順を待つ敵（player_pressure の playerQueue）も五歩内に数えるため）：④の押し合い（三の丸を取ってから二の丸を取るまで）で、
//   本人の六歩内に味方が四人以上いて命が六割より多い間は、退かずに列で受けて立つ（鳶ヶ巣山・設楽原の botDuel と同じ口）。⑤本丸門まで延ばすと仁科の衆に三十秒で削られ倒れた（2200）ので④だけ
takato.botDuel = (b) => {
  const F = b.flags, u = b.player.u;
  if (!F.sanFell || F.niFell || u.hp <= u.maxHp * 0.75) return false;
  let n = 0;
  for (const o of b.army.units) {
    if (o === u || !o.alive || o.team !== u.team || o.fleeing || o.isStruct || o.woundOut || o.type === 'porter') continue;
    if (Math.abs(o.pos.x - u.pos.x) < 6 && Math.abs(o.pos.z - u.pos.z) < 6 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 6 && ++n >= 4) return true;
  }
  return false;
};
// 11/21 クラウド高遠の持ち主（K564・iPhone 高 30秒の描く回数 320）：城の小物（井戸・荷・板楯・柵）が升（32m）ごとに六つ未満で束にならず一つずつ描いていた。
//   諏訪原・稲葉山と同じく静かな物の束を 64m の升・三つからにする（見た目は同じ・元の形は当たりとカメラの遮りに残る）
takato.staticBatchCell = 64;
takato.staticBatchMinN = 3;
// 12/24 クラウド nan4（K582 の【未】「③④で本人の近くに城兵が出ない」・act bot --mobile 三本の位置の記録：③④で本人の十六〜二十四m に
//   「武田の曲輪の備え」が十二〜十五人居るのに、大手 (93,0) への行き先のまま本人の横を素通りし、百六十秒で討 1・0・0、命は満ちたまま）：
//   三の丸へ入ってから二の丸を取るまで、本人の三十五m 内の一組だけを二十秒ずつ本人へ向ける（有岡の ariPressPlayer と同じ手。命が半分を切れば戻し、七割まで向けない）。
//   数・強さ・一太刀は同じ。?try=1 の時だけ・?k1224tkp=0 で前
const K1224TKP = !(globalThis.__k71off ? globalThis.__k71off('k1224tkp') : true);
if (K1224TKP) {
  const up1 = takato.update;
  const back = (e) => { const g = e.g; if (g.focus === e.me) g.focus = null; if (!g.routed && g.count) { g.order = e.order; g.dest = e.dest; g.path = e.path; g.seekRange = e.seek; g.anchor = e.anchor; g.stay = e.stay; } };
  takato.update = function (rt, dt) {
    const r = up1.call(this, rt, dt), F = rt.flags, me = rt.player?.u;
    if (!me?.alive || rt.t < (F._tkpAt || 0)) return r;
    F._tkpAt = rt.t + 1;
    const on = F.gates?.oteOuter?.opened && !F.niFell && !F.ending && me.pos.x < 88, e = F._tkpG;
    if (me.hp < me.maxHp * 0.5) F._tkpLow = true; else if (me.hp > me.maxHp * 0.7) F._tkpLow = false;
    if (e) {
      if (on && !F._tkpLow && !e.g.routed && rt.t < e.end && e.g.units.some((u) => u.alive && !u.gone && !u.fleeing)) return r;
      back(e); F._tkpG = null; F._tkpNext = rt.t + 5;
    }
    if (!on || F._tkpLow || rt.t < (F._tkpNext || 0)) return r;
    // 三十m 内に立って戦える城兵が三人もいない時（三の丸が空・四本に一本）だけ、七十m 先で立ち番のままの備えも呼ぶ
    let near = 0;
    for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && !u.civ && !u.isStruct && u.team !== me.team && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 30) near++;
    let best = null, bd = near < 3 ? 70 : 35;
    for (const g of rt.army.groups) {
      if (g.team === me.team || g.routed || g.noAI || g.civ || g.focus || g.order === 'retreat' || !/曲輪の備え|新手/.test(g.name || '')) continue;
      let n = 0, d = 1e9;
      for (const u of g.units) { if (!u.alive || u.gone || u.fleeing || u.type === 'gun' || u.type === 'bow') continue; n++; d = Math.min(d, Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z)); }
      if (n >= (near < 3 ? 2 : 3) && d < bd) { bd = d; best = g; }
    }
    if (best) {
      F._tkpG = { g: best, me, end: rt.t + (bd > 35 ? 40 : 20), order: best.order, stay: best.stay, dest: best.dest, path: best.path, seek: best.seekRange, anchor: best.anchor };
      best.focus = me; best.path = null; best.dest = null; best.order = 'attack'; best.stay = false; best.seekRange = Math.max(45, bd + 15); best.anchor = { x: me.pos.x, z: me.pos.z };
    }
    return r;
  };
}
// 12/26 23:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2334 の 255秒★『武田の曲輪の備え b2 二』の足軽が (35,31) で、
//   塀越しの行き先 (80,−2)＝大手門の内を前に move のまま二十秒・隊速0）：曲輪の脇の備えは持ち場を守る城兵（fujinWakeHold と同じ考え）。
//   的が無いか逃げる者のまま十五秒一・五m も動けず、行き先との間に塀がある時は、その組をその場の持ち場で構えさせる（寄る敵とは打ち合う・人は足さない・?k1226kh=0 で前）
if (!/[?&]k1226kh=0(&|$)/.test(globalThis.location?.search || '')) {
  const up2 = takato.update, KH = new WeakMap(), KH3 = !/[?&]k1227kh3=0(&|$)/.test(globalThis.location?.search || '');
  const NK = !/[?&]k1227nk=0(&|$)/.test(globalThis.location?.search || ''); const NK2 = !/[?&]k1227nk2=0(&|$)/.test(globalThis.location?.search || ''); const NK3 = !/[?&]k1227nk3=0(&|$)/.test(globalThis.location?.search || ''); const KD = !/[?&]k1227kd=0(&|$)/.test(globalThis.location?.search || '');
  takato.update = function (rt, dt) {
    const r = up2.call(this, rt, dt), F = rt.flags, me = rt.player?.u;
    if (!me || rt.over || rt.t < (F._tkKhAt || 0)) return r;
    F._tkKhAt = rt.t + 1;
    for (const g of rt.army.groups) {
      // 12/27 07:50 UTC（act bot --mobile 0703 の 285秒★『二の丸の備え』の侍が attack・塀越しの的36m のまま二十秒）：二の丸の備えも持ち場を守る城兵。
      //   攻めのまま十五秒三m も動けず、的が二十m より遠く塀を挟む時は、同じくその場の持ち場で構えさせる（寄る敵とは打ち合う・人は足さない・?k1227nk=0 で前）
      // 12/27 08:00 UTC（0753 の 253秒★『二の丸の備え（小山田昌行）』の侍は的無しで塀越しの行き先、『武田の曲輪の備え c2 一』の足軽は塀越しの的20m で attack のまま二十秒）：
      //   的無しなら行き先との間の塀で見る・曲輪の備えの attack も通す・的の遠さは十二m から（?k1227nk2=0 で前）
      const nk = NK && g.order === 'attack' && (NK2 ? /^(二の丸の備え|武田の曲輪の備え)/ : /^二の丸の備え/).test(g.name || '');
      // 12/27 10:35 UTC（act bot --mobile 1021・1021-2 の★ 二本続けて『武田の曲輪の備え b2 二』の足軽が (35,31) で move・塀越しの行き先 (78〜81,0) のまま二十秒）：
      //   組の行き先（g.dest）が空のまま兵ごとの行き先（moveTo・_farWant）だけで歩く時は、この見張りに入らなかった。兵の行き先でも同じく塀を見る（?k1227kd=0 で前）
      if (g.team === me.team || g.routed || g.noAI || g.focus || !nk && (g.order !== 'move' || !g.dest && !KD || !/^武田の曲輪の備え/.test(g.name || ''))) continue;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing) continue;
        let q = KH.get(u); if (!q) KH.set(u, q = { x: u.pos.x, z: u.pos.z, t: rt.t });
        // 12/27 06:25 UTC（act bot --mobile 0621 の★『b2 一』の足軽が塀越しの (14,8) を前に move のまま二十秒・一・六m だけ揺れて数え直しになった）：揺れは三m まで数え直さない（?k1227kh3=0 で前）
        if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > (KH3 ? 3 : 1.5)) { q.x = u.pos.x; q.z = u.pos.z; q.t = rt.t; continue; }
        if (rt.t - q.t < 15) continue;
        q.t = rt.t;
        const tg = u.target || u.atk?.target;
        if (nk) {
          // 12/27 08:20 UTC（0814 の 177秒★『武田の曲輪の備え c2 二』の足軽が的36m・塀の無い的なのに塀越しの行き先 (40,26) の柵に当たって二十秒）：的へは塀が無くても、行き先との間が塀なら同じく構える（?k1227nk3=0 で前）
          if (tg?.alive && !tg.fleeing) { const mt = NK3 && (u.moveTo || u._farWant); if (Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < (NK2 ? 12 : 20) || !rt.army.wallBetween(u.pos, -1, tg.pos) && !(mt && rt.army.wallBetween(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z }))) continue; }
          else { const mt = NK2 && (u.moveTo || u._farWant || g.dest); if (!mt || Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 2 || !rt.army.wallBetween(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z })) continue; }
        } else {
        if (tg?.alive && !tg.fleeing) continue;
        const md = g.dest || KD && (u.moveTo || u._farWant);
        if (!md || !rt.army.wallBetween(u.pos, -1, { x: md.x, y: u.pos.y, z: md.z })) continue;
        }
        const c = g.center?.() || u.pos;
        g.order = 'hold'; g.dest = null; g.path = null; g.stay = true; g.anchor = { x: c.x, z: c.z };
        for (const v of g.units) if (v.alive && !v.fleeing) { v.moveTo = null; v.aiT = 0; if (nk && v.target && rt.army.wallBetween(v.pos, -1, v.target.pos)) v.target = null; }
        break;
      }
    }
    return r;
  };
}
// 12/27 06:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0547 の 129秒★：②の札のまま門へ退く城方の控えの小山田大学が path・行き先43m のまま
//   本人の三・五m 内で六秒なにもしない＝道の上の触れ合いの斬り合い（k1224sf・k1226sr）の見張りが掛からない時が残っていた）：
//   控えの誰かが本人の三・五m 内に二秒いて、組が道（path）のままなら、同じ道の斬り合い（_bridgeFight）に入れる。六m 離れれば道の続きへ戻る（人は足さない・字は足さない・?k1227rf=0 で前）
if (!/[?&]k1227rf=0(&|$)/.test(globalThis.location?.search || '')) {
  const up3 = takato.update, RF2 = !/[?&]k1227rf2=0(&|$)/.test(globalThis.location?.search || ''), RF3 = !/[?&]k1227rf3=0(&|$)/.test(globalThis.location?.search || '');
  takato.update = function (rt, dt) {
    const r = up3.call(this, rt, dt), F = rt.flags, me = rt.player?.u, b = F.reserveDef;
    // 12/27 07:00 UTC（act bot --mobile 0650 の 111秒★ 同じ小山田大学が path・行き先18m のまま本人のそば六秒）：道の斬り合いの印（_bridgeFight）が立ったまま
    //   道順の続き（marchRoute）が path に戻すと、印が立っている間はこの見張りが掛からなかった。号令が path なら印の有無に関わらず数える（?k1227rf2=0 で前）
    if (!me?.alive || rt.over || F.ending || F.niFell || !b?._route || (b._bridgeFight && !RF2) || b._routeGate || b.real?.order !== 'path' || rt.t < (F._tkRfAt || 0)) return r;
    F._tkRfAt = rt.t + 0.5;
    // 12/27 08:35 UTC（act bot --mobile 0814 の 118秒★★ 同じ小山田大学が path・焦1 のまま本人のそば六秒）：的を持っていても、その的が四m より遠いか死んでいれば
    //   本人のそばで何もしていないのと同じ。的の無い者だけでなく、遠い的を持つ者も数える（?k1227rf3=0 で前）
    const near = b.real.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut && (!u.target || RF3 && (!u.target.alive || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 4)) && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 3.5 && Math.abs(u.pos.y - me.pos.y) < 3);
    if (!near) { F._tkRfT = 0; return r; }
    if (!F._tkRfT) { F._tkRfT = rt.t; return r; }
    if (rt.t - F._tkRfT >= 2) { F._tkRfT = 0; b._bridgeFight = true; b.order({ id: 'assault', form: 'column' }); }
    return r;
  };
}
// 12/27 06:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0641 の 326秒★★『仁科盛信の旗本』7人が attack・行き先無のまま主殿の戸口 (-12,2) で
//   六組重なる・qualityAbstract5・散らし17秒前＝散らしても寄り直す）：主殿の旗本と居所の侍は持ち場を守る組（noAI・fixed）で、遠くの考えの間引きの間は
//   押し合いを通らず同じ的へ寄って一点に重なった。旗本と居所の軽い兵だけ、共通の遠い兵の重なり解き（farSeparate・0.25m ずつ・歩ける所だけ）を通す
//   （人は足さない・字は足さない・持ち場と的は変えない・?k1227hs=0 で前）
if (!/[?&]k1227hs=0(&|$)/.test(globalThis.location?.search || '')) {
  const up4 = takato.update, HS2 = !/[?&]k1227hs2=0(&|$)/.test(globalThis.location?.search || ''), HS3 = !/[?&]k1227hs3=0(&|$)/.test(globalThis.location?.search || '');
  const SH = !/[?&]k1227sh=0(&|$)/.test(globalThis.location?.search || ''); const ST = !/[?&]k1227st=0(&|$)/.test(globalThis.location?.search || ''); const ST2 = !/[?&]k1227st2=0(&|$)/.test(globalThis.location?.search || '');
  const SK = !/[?&]k1227sk=0(&|$)/.test(globalThis.location?.search || ''); const HS4 = /[?&]k1227hs4=1(&|$)/.test(globalThis.location?.search || '');   // 12/27 19:40：重さの関所（帳との照らし）が済むまで既定は切（?k1227hs4=1 で入）
  const HY = /[?&]k1227hy=1(&|$)/.test(globalThis.location?.search || '');   // 同じく既定は切（?k1227hy=1 で入）
  const HB = !/[?&]k1227hb=0(&|$)/.test(globalThis.location?.search || ''); const HB2 = !/[?&]k1227hb2=0(&|$)/.test(globalThis.location?.search || '');
  takato.update = function (rt, dt) {
    const r = up4.call(this, rt, dt), F = rt.flags;
    if (rt.over || !rt.army?.farSeparate || rt.t < (F._tkHsAt || 0)) return r;
    F._tkHsAt = rt.t + 0.35;
    for (const g of rt.army.groups) {
      // 12/27 07:45 UTC（act bot --mobile 0703-2 の 441秒★★『味方の新手』11人が hold・行き先13m のまま (-38,21) で二十一組重なる・qualityAbstract9）：
      //   hold の遠い兵は共通の重なり解き（army_move.js k1252sep）を通らない。味方の新手は城の守りでなく待ちの立ち番なので、共通の g._sepHold を立てて
      //   hold のまま 0.25m ずつ離す（天王寺・鴫野と同じ口・人は足さない・持ち場は変えない・?k1227sh=0 で前）
      if (SH && !g._sepHold && g.team === rt.player?.u?.team && /味方の新手/.test(g.name || '')) g._sepHold = true;
      // 12/27 07:05 UTC（act bot --mobile 0617 の 231秒★★『三の丸の鉄砲（塀の上）』6人が退き道の行き先1m のまま (15,4) で六組重なる・qualityAbstract5）：退く鉄砲も同じく通す（?k1227hs2=0 で前）
      // 12/27 08:50 UTC（act bot --mobile 0841 の 451秒★★『武田の曲輪の備え b1 二』14人が attack・行き先無のまま (36,−52) で十五組重なる・qualityAbstract14・散らし2秒前／
      //   0011 の 241秒 b2 二 も同じ）：曲輪の備えの攻めの遠い兵も押し合いを通らず同じ的へ寄って重なった。攻め（attack）の時だけ同じ重なり解きを通す（待つ時の持ち場は動かさない・?k1227hs3=0 で前）
      // 12/27 17:10 UTC（act bot --mobile 1659 の 612秒★★『武田の搦手の備え 1 二』16人が attack・行き先2m のまま (-92,−50) で十三組重なる・qualityAbstract14・散らし4秒前）：
      //   搦手の備えの攻めも曲輪の備えと同じ根（押し合いを通らず同じ的へ寄る）。同じ解きを通す（12/27 18:10 に高さの見張りを足して既定へ・?k1227hs4=0 で前）
      const kuruwaAtk = HS3 && g.order === 'attack' && (HS4 ? /^武田の(曲輪|搦手)の備え/ : /^武田の曲輪の備え/).test(g.name || '');
      // 12/27 10:30 UTC（act bot --mobile 1012-2 の 351秒★★『武田の曲輪の備え a2 二』19人が attack・行き先3m のまま (-15,50) で十四組重なる・散らし1秒前／
      //   1012 の 541秒★★『味方の新手』5人が hold のまま (20,-40) で三組重なる・散らし17秒前）：共通の重なり解きは歩みの速さ 0.3 より遅い者だけを離すが、
      //   塀や人に押し付いて歩けない者は速さだけ残って位置が動かず、解きから外れていた。一・五秒で〇・一五m も動かない者は止まっていると見て、速さを見ずに同じ解きを通す
      //   （0.25m ずつ・歩ける所だけ・人は足さない・持ち場と的は変えない・味方の新手も同じ・?k1227st=0 で前）
      // 12/27 10:45 UTC（act bot --mobile 1035 の 296秒★★『大手の後続（織田の後備え）』18人が attack・行き先5m のまま大手門の外 (82,−8) で十八組重なる・散らし3秒前）：
      //   攻める味方の組も、止まっている遠い兵だけ同じ解きを通す（?k1227st2=0 で前）
      const newRsv = ST && g.team === rt.player?.u?.team && (/味方の新手/.test(g.name || '') || ST2 && g.order === 'attack');
      if (!g.count || !kuruwaAtk && !newRsv && !(HS2 ? /^(仁科盛信の(旗本|居所)|三の丸の鉄砲)/ : /^仁科盛信の(旗本|居所)/).test(g.name || '')) continue;
      for (const v of g.units) {
        if (!v.alive || !v.qualityAbstract || v.isPlayer || v.downed || v.climb || v.perch || v.fleeing || v.swing) continue;
        let still = false;
        if (ST && (kuruwaAtk || newRsv)) {
          const k = v._tkStP || (v._tkStP = { x: v.pos.x, z: v.pos.z, t: rt.t });
          if (Math.hypot(v.pos.x - k.x, v.pos.z - k.z) > 0.15) { k.x = v.pos.x; k.z = v.pos.z; k.t = rt.t; } else still = rt.t - k.t >= 1.5;
          if (newRsv && !still) continue;   // 新手は止まっている者だけ（歩く者は共通の解きに任せる）
        }
        // 12/27 17:00 UTC（act bot --mobile 1649 の 421秒★★『味方の新手』11人が hold・行き先9m・持ち場11 のまま (7,29) で十八組重なる・散らし10秒前）：
        //   離してもずれを持たず（keep 無し）持ち場へ歩き戻って重なり直した。待つ新手だけ、離した分のずれ（1.2m まで・共通の _farSepO）を持ち場に足す（?k1227sk=0 で前・紙 docs/specs/takato_sk_1227.md）
        const kp = SK && newRsv && g.order === 'hold';
        // 12/27 18:10 UTC（17:38 の未の行）：共通の farSeparate は真っすぐ離す時だけ高さの差を見ず、崖の縁の搦手・曲輪の備えが 0.25m で坂の下へ落ちうる。
        //   攻める備えだけ、離した後に高さが 0.6m より変われば元の所へ戻す（離さないのと同じ＝前の通り・共通の部品は触らない・?k1227hy=0 で前・紙 docs/specs/takato_hy_1227.md）
        const yg = HY && kuruwaAtk, ox = v.pos.x, oy = v.pos.y, oz = v.pos.z;
        if (still && v.vel && Math.hypot(v.vel.x, v.vel.z) >= 0.3) { const vx = v.vel.x, vz = v.vel.z; v.vel.x = v.vel.z = 0; rt.army.farSeparate(v, kp); v.vel.x = vx; v.vel.z = vz; }
        else rt.army.farSeparate(v, kp);
        if (yg && Math.abs(v.pos.y - oy) > 0.6) { v.pos.x = ox; v.pos.y = oy; v.pos.z = oz; F._tkHyN = (F._tkHyN || 0) + 1; }
      }
    }
    // 12/27 07:55 UTC（act bot --mobile 0703-2 の 470秒★★『仁科盛信の旗本』の侍が押し合い〔押1〕・的無しのまま本人の三・五m 内で六秒・三度）：
    //   持ち場の旗本は押し合いで詰まると的を探し直さなかった。本人の三・五m 内に二秒的無しで居る旗本・居所の者は、五m 内の味方の兵を的にし、
    //   居なければ本人を狙う者が二人より少ない時だけ本人を的にする（強さはそのまま・人は足さない・字は足さない・?k1227hb=0 で前）
    const me = rt.player?.u;
    if (HB && me?.alive && !me.noTarget) {
      let onMe = -1;
      for (const g of rt.army.groups) {
        // 12/27 08:00 UTC（0753 の 612秒★★『塀の裏の城方の鉄砲衆』『櫓の鉄砲組』も押し合い〔押1〕・的無しで本人の二・八m に六秒）：待つ（hold）でない城方の組は皆同じく通す（?k1227hb2=0 で前）
        if (!g.count || g.team === me.team || g.civ || !(HB2 ? g.order !== 'hold' : /^仁科盛信の(旗本|居所)/.test(g.name || ''))) continue;
        for (const v of g.units) {
          if (!v.alive || v.noTarget || v.isStruct || v.reload || v.fleeing || v.downed || v.target || v.atk || Math.abs(v.pos.y - me.pos.y) > 3 || Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z) > 3.5) { if (v) v._tkHbT = 0; continue; }
          if (!v._tkHbT) { v._tkHbT = rt.t; continue; }
          if (rt.t - v._tkHbT < 2) continue;
          v._tkHbT = 0;
          let tg = rt.army.nearestEnemy?.(v, 5, (o) => !o.isPlayer && !o.fleeing && !o.isStruct && !rt.army.wallBetween(v.pos, -1, o.pos));
          if (!tg) {
            if (onMe < 0) { onMe = 0; for (const o of rt.army.units) if (o.alive && o.target === me) onMe++; }
            if (onMe < 2) { tg = me; onMe++; }
          }
          if (tg) { v.target = tg; v.aiT = Math.min(v.aiT || 0, 0.3); }
        }
      }
    }
    return r;
  };
}
