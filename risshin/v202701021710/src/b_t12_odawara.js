// ======================================================================
// 豊臣編 12　小田原征伐（天正十八年 1590・四月〜七月五日）　巨大包囲戦・天下統一
// 筋書きの正：docs/chapter2_toyotomi.md の「12. 小田原征伐」
// 秀吉はおよそ二十万で、町ごと堀と土塁で囲んだ小田原城（総構え）を囲む。石垣山に城を築き、木を伐って一夜で現れたように見せる。
// 11/3 p100_t12_odawara（手本 docs/battle_refs/t12_odawara.md）：主人公は秀吉の命で井伊直政の手に加わり、城の東の山王口の外の出丸・篠曲輪を攻める。
//   六月二十二日の雨の夜、井伊勢が堀を渡って篠曲輪を落とし旗を立てたが、城中から出た北条勢に防がれ、後押しが無く退いた（小田原の陣でほぼ唯一の城攻め）。
// 段：①山王川を渡り篠曲輪の木戸へ寄せる ②木戸から打って出た北条勢を迎え撃つ ③退く敵に続いて篠曲輪へ入る（付け入り） ④山王口から出た新手から井伊の旗を守る
//   ⑤直政の下知で山王川の東へ退く ⑥六月二十六日、石垣山の城が姿を見せる ⑦七月五日、官兵衛を本丸の門まで守り届け、開城
// 向き：北が -z。小田原城の本丸は真ん中の北、西（-x）に早川口と早川、南西に石垣山、東（+x）に山王口・篠曲輪・山王川・徳川の陣、南は海。
//   ゲームの 1 はおよそ実の 8m（国土地理院の標高 dem_odawara と同じ縮め）。東の総構えから本丸までは歩く道のりを縮めてある
// ======================================================================
import { cedarCrowns } from './k1756_crown.js';
import { askThen } from './b_opening.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { fujinRealN, FUJIN } from './fujin_layout.js';
import { isTouch as IMAC_TOUCH } from './touch.js';
import * as THREE from 'three';
import { useTerrain, BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { demRelief } from './dem.js';
import { TOYO_MAEDA_KACCHU, TOYO_GAMO_KACCHU } from './kacchu_data.js';
import { nobori, jinmaku, hut, kagaribi, kobune, yagura, castleMat, ishigaki, tenshu, dobei, sumiyagura, kabukimon, solidSeg, dou, kuruwaBldg, yaguramon, townBlocks, farFireDots, solidRect } from './props.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { gauss, nm, k1228View } from './bhelp.js';
import { allyGroup, enemyGroup, SH, shSide, sideDepth } from './t12_odawara/side.js';   // K661：豊臣方・北条方の組（h10 は側を入れ替える）
import { distToPolyline } from './world.js';
import { seenSpot } from './spawn_sight.js';
import { tedoMemCap } from './tedorigawa/yasumi.js';   // 11/30 stall_kick 係（K659）：携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { realCapOf } from './device_tier.js';
// 11/30 stall_kick 係（K659）：携帯 mem_budget 240 --mobile 描かずで本物の兵 281（山 307）＝上限250 越え。共通の間引きの後も 259 だったので、
//   三木・比叡山と同じく携帯だけ布陣の表の空きを二十四引く（パソコンは tRoomPC 0＝今まで通り）
// 11/30 stall_kick 係 iMac（K659）：その後も一秒ずつの数えで 186〜198秒 252〜267（北条の本丸・総構え・家康の旗本は討てない飾りで間引きに掛からない）。携帯だけ空きを −42 へ
if (FUJIN.t12_odawara) Object.assign(FUJIN.t12_odawara, { tRoom: -42, tRoomPC: 0 });
import { MEM_TIGHT } from './settings.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as DP from './b_depth.js';
import { depthStart, depthTick, depthBot, depthJump } from './b_depth.js';
import { withGuard } from './toyo_bot.js';
import { OB, OB_WORLD } from './t12_odawara/wide.js';   // 12/09 クラウドか K834：西と南西（石垣山）の野だけ広げる写し
// 15分の構成（kaito 11/8 夜・docs/toyo15_plan_1108.md の 15）で足した段。中身は t12_odawara/ に一段一ファイル
import * as jinmawari from './t12_odawara/jinmawari.js';   // 始め：六月の初めの昼、陣の間を家康の本陣へ（城は攻めるな）
import * as ishigakiSt from './t12_odawara/ishigaki.js';    // 六月二十五日の夜、石垣山の普請を物見から守る
import { yoiTick } from './k0101_yoi.js';
import * as junkai from './t12_odawara/junkai.js';          // 七月の初め、前田・上杉の陣と浜の長宗我部の船陣を回る
import * as kuzure from './t12_odawara/kuzure.js';          // 城が現れた朝：逃げて来る北条の兵と、追って出た城の追っ手を岸で討つ
const K0102TF_R = !/[?&]k0102tf=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 T12-FUDA-1：道の小勢の札は寄り合った刻に替える
import * as kaijoSt from './t12_odawara/kaijo.js';          // 官兵衛の後、槍を置いて城を出る北条の兵を見届ける
import * as mito from './t12_odawara/mitodoke.js';         // 見届けの段の絵（扉・列の幟・煙。?k1756oda=0 で前）
import * as tenka from './t12_odawara/tenka.js';            // 終幕：開城・天下統一の日本地図・家康「次は、関八州か。」
import * as hojin from './t12_odawara/hojin.js';
import * as kakoi from './t12_odawara/kakoi.js';           // K146：総構えの外を一回りする囲みの陣の帯（大名ごとの幟の二列・陣幕・篝火）
import * as shijo from './t12_odawara/shijo.js';            // 11/10 指示書：殿下の陣の関東の図で、支城の旗が一つずつ外れる
import * as hyojo from './t12_odawara/hyojo.js';            // 11/10 指示書：城の中の評定（敵方の短い場面）            // 囲みの全国の大名の陣（布陣図どおりの兵数の比で遠景の軍勢）

// ---- 場所（ゲームの座標） ----
const CASTLE = { x: 51, z: -131 };       // 小田原城の本丸
const KGATE = { x: 41, z: -110 };        // 本丸の南の門の前（官兵衛を届ける所）
const ISHI0 = { x: -68, z: 118 };        // 石垣山（一夜城）の広げる前の所（地形の式はこの物差しで書く）
const ISHI = OB.fw(ISHI0.x, ISHI0.z);     // 石垣山（一夜城）。12/09 K834：広げた戦場の所（置く物・行き先はこちら）
const GATE = { x: -29, z: -30 };         // 総構えの早川口（西。遠くに見えるだけ）
// ---- 東：山王口・篠曲輪・山王川・井伊の陣・家康の本陣 ----
const SANNO = { x: 92, z: -62 };         // 総構えの山王口
const SANNO_IN = { x: 84, z: -62 };      // 山王口の内（北条の新手が出る所）
const SANNO_MOUTH = { x: 96.5, z: -62 };  // 山王口の外の土橋の上（口の正面）
const SHINO = { x0: 104, x1: 116, z0: -72, z1: -56 };   // 篠曲輪（山王口の外の出丸。形は推定）
const SHINO_C = { x: 110, z: -64 };

// 11/21 K516：英語の時だけ字の表を読む（i18n_odawara.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
import { sideGuard } from './guard_refill.js';   // 11/21 cloud-21：深手で囲まれたら近くの味方の組が本人の脇へ
const K1756B = typeof location === 'undefined' || !/[?&]k1756b=0(&|$)/.test(location.search);   // 12/29 K1756-113（?k1756b=0 で前）
const F54ITA = typeof location !== 'undefined' && /[?&]f54ita=1(&|$)/.test(location.search);   // 12/23 F54：通りの土の帯の端を細めて丸める（下の road）
if (isEn()) import('./i18n_odawara.js').then((m) => addEn(m.default)).catch(() => {});
const KIDO = { x: 116, z: -64 };         // 篠曲輪の東の木戸
const KIDO_F = { x: 122, z: -64 };
const KIDO_OUT = { x: 128, z: -64 };   // 12/25 クラウド小田原：木戸を抜けた外（曲輪の内から陣・岸へ向かう時の経由）       // 木戸の前（堀と山王川の間）
const K1223HY0 = typeof location !== 'undefined' && /[?&]k1223hy=0(&|$)/.test(location.search);
// 12/25 11:10 UTC クラウド小田原の一時間の持ち主（K1497 kaito 12/25「走っただけでミッションクリア…チェックマークが頻繁に現れると簡単すぎて離脱される」）：
//   歩くだけ・聞くだけの七段（家康の本陣で下知を聞く・総構えの堀へ寄せる・山王川の岸へ退く・関東の城の報・浜の道の行き帰り・評定）は〔済〕の印と音を出さず、
//   次の段の札へ黙って替える（印は本人が斬り合い・守り・使いの付き添いで果たした段だけ。段の進み方・兵の数と強さは同じ・?k1225qd=0 で前）
const K1225QD_OFF = typeof location !== 'undefined' && /[?&]k1225qd=0(&|$)/.test(location.search);
const K1225SHW_OFF = typeof location !== 'undefined' && /[?&]k1225shw=0(&|$)/.test(location.search);
const MT_S = new WeakMap();   // 12/26：本人が堀の端の窪みで動かない刻（下の shinoWay）
const K1226MT_OFF = typeof location !== 'undefined' && /[?&]k1226mt=0(&|$)/.test(location.search);
const QUIET_KEYS = new Set(['jinmawari', 'shijo', 'fushinRoad', 'fushinReturn', 'hyojo']);
function quietStep(s) {
  if (K1225QD_OFF || !s || !QUIET_KEYS.has(s.key)) return s;
  const e = s.end;
  return { ...s, noCheck: true, end(rt, ...a) {
    if (!e) return;
    const od = rt.objDone;
    rt.objDone = function (id, ...b) { return id === 'dp' ? rt.objRemove('dp') : od.call(rt, id, ...b); };
    try { return e.call(this, rt, ...a); } finally { rt.objDone = od; }
  } };
}
const K1223SAM0 = typeof location !== 'undefined' && /[?&]k1223sam=0(&|$)/.test(location.search);
const K1224JK0 = typeof location !== 'undefined' && /[?&]k1224jk=0(&|$)/.test(location.search);
const K1223ROOM0 = typeof location !== 'undefined' && /[?&]k1223room=0(&|$)/.test(location.search);
// 12/23 16:50 UTC クラウド小田原の一時間の持ち主：打って出の段（DP.fight）に key が無く、F.dpIx.sortie が無いので、12/05 の二つの手当て（篠曲輪の内の味方を控えさせる・
//   布陣の表の組を持ち場へ帰す・townHoldFix の ix.sortie）と kind==='fight' の「sortie なら済めば近い」が一度も効いていなかった。key 'sortie' を付ける。?k1223sk=0 で前
const K1223SK0 = typeof location !== 'undefined' && /[?&]k1223sk=0(&|$)/.test(location.search);
const sortieKey = (s) => (K1223SK0 ? s : { ...s, key: 'sortie' });   // DP.fight は o.key を写さないので段に直に付ける
const K1220SB_OFF = typeof location !== 'undefined' && /[?&]k1220sb=0(&|$)/.test(location.search);
// 打って出の組の生まれ所（上の depthStart の foeBorn）：木戸の内→曲輪の奥の順に、今の画面に映らない（視錐台の外か、カメラとの間に塀）一番手前
const SORTIE_IN = [{ x: 100, z: -66 }, { x: 86, z: -68 }, { x: 70, z: -74 }, { x: 52, z: -78 }];
const K1223SB_OFF = typeof location !== 'undefined' && /[?&]k1223sb=0(&|$)/.test(location.search);
const SHINO_IN = [{ x: 106.5, z: -58.5 }, { x: 106.5, z: -69.5 }, { x: 113, z: -58.5 }, { x: 113, z: -69.5 }];   // 篠曲輪の塀の内の四隅
function sortieBorn(rt, from, spec) {
  if (!/^篠曲輪の(侍|二番手|三番手)$|^篠曲輪から打って出た北条勢$/.test(spec?.name || '')) return null;
  const cp = rt.camera?.position;
  // 12/23 04:50 UTC クラウド小田原の一時間の持ち主：照らし（_odawara_sortie_trace MOBILE=1 NOHEAL=1）二本とも、二番手・三番手が総構えの内 (52,-78)・(86,-68) に組まれ、
  //   山王口を抜けて来る所を act bot が追って山王口の内 (86〜93,-61〜-70) へ入り、討てない総構えの守りの中で命 28 まで削られ、一本は岸の印へ戻れず七百秒この段に止まった（指示書「城内へは入るな」と逆）。
  //   army.wallBetween は篠曲輪の塀を数えないので、この戦の塀の線（crossesWall）でもカメラとの間を見て、篠曲輪の塀の内の四隅に先に組む。総構えの内は使わず、どこも映るなら木戸の内（from）。?k1223sb=0 で前
  if (!K1223SB_OFF) {
    const hid2 = (p) => { if (!seenSpot(rt, p.x, p.z, 4)) return true; return !!(cp && crossesWall({ x: cp.x, z: cp.z }, p)); };
    for (const p of [from, ...SHINO_IN]) if (hid2(p)) return { x: p.x, z: p.z };
    return { x: from.x, z: from.z };
  }
  const hid = (p) => { if (!seenSpot(rt, p.x, p.z, 5)) return true; try { return !!(cp && rt.army.wallBetween({ x: cp.x, z: cp.z }, -1, p)); } catch (e) { return false; } };
  for (const p of [from, ...SORTIE_IN]) if (hid(p)) return { x: p.x, z: p.z };
  return { ...SORTIE_IN[SORTIE_IN.length - 1] };
}
// 11/6 kaito 二1：前は井伊の陣が木戸から川一本（約二百m）で弓の届く所にあった。徳川勢は山王川と酒匂川の間（城の東・海から約1km）に陣した。
//   井伊の陣は山王川の東およそ四百m、徳川勢の一番海寄り。家康の本陣はその北およそ六百m・篠曲輪からおよそ九百m（名札の見えない遠さ。地図の東の端は 180 まで）
const II_JIN = { x: 164, z: -90 };       // 井伊直政の陣（徳川勢の一番海寄り）
const IE_JIN = { x: 165, z: -160 };      // 徳川家康の本陣（後ろ）。11/16 iMac：x 170 では旗本の侍が戦場の端（176）の外 177〜178 に立った（act bot 320秒 7回）
const YASU_JIN = { x: 156, z: -112 };    // 松平康頼の手（井伊の北に並ぶ。共に篠曲輪へ寄せる）
// 総構えの土塁（東の一辺。北の山から海まで）。堀はその外（東）
const SOGAMAE_E = [[80, -230], [86, -170], [90, -110], [92, -74], [92, -50], [94, -22]];
const MOAT_E = SOGAMAE_E.map(([x, z]) => [x + 8, z]);
const SHINO_HORI = [[[101, -75], [119, -75], [119, -66.6]], [[119, -61.4], [119, -53], [101, -53]]];
const SANNOGAWA = [[132, -230], [130, -150], [128, -90], [126, -60], [125, -24]];
const atShinoGap = (x, z) => Math.abs(z - SHINO_C.z) < 3.8 && (Math.abs(x - SHINO.x1) < 2.5 || Math.abs(x - SHINO.x0) < 2.5);
// 11/18 クラウド：篠曲輪の堀の内（土塁の外の細い縁）から東の外へ出る兵は、深い堀へまっすぐ進んで縁で二十秒止まった
//   （act bot 井伊勢の足軽 (115,-73)→(129,-67)・9回）。縁を木戸の口まで歩いてから堀の切れ目を抜ける
const inShinoRing = (x, z) => x > 100.5 && x < 119 && z > -75 && z < -53;
// 徳川方の陣幕（camps の jinmaku と同じ寸法：中心 x・z、幅、奥行き、＋z の側の口の幅）
const JIN_BOX = [[II_JIN.x + 8, II_JIN.z - 2, 12, 9, 4], [IE_JIN.x - 1, IE_JIN.z, 14, 12, 5], [YASU_JIN.x + 6, YASU_JIN.z - 2, 10, 8, 4]];
// 11/18 クラウド小田原の持ち主（02:15 UTC）：井伊勢の侍が陣幕の内の口の脇 (167,-88) から西の篠曲輪へまっすぐ向かい、
//   幕に阻まれて二十秒止まった（act bot 02:00・二人）。幕の内から外へ出る者は、口（＋z の側）を通す
function jinWay(p, want, q) {
  for (const [cx, cz, w, d, g] of JIN_BOX) {
    if (Math.abs(p.x - cx) > w / 2 || Math.abs(p.z - cz) > d / 2) continue;
    if (Math.abs(want.x - cx) < w / 2 && Math.abs(want.z - cz) < d / 2) return null;
    const gz = cz + d / 2, hx = g / 2 - 0.7, ix = cx + Math.max(-hx, Math.min(hx, p.x - cx));
    if (Math.abs(p.x - cx) > hx + 0.2) { q.x = ix; q.z = Math.min(p.z, gz - 1.4); }
    else { q.x = ix; q.z = gz + 2; }
    q.botRadius = 0.6;
    return q;
  }
  return null;
}
// 山王川の筋：z での川の真ん中の x（川の外の z では null）
const K1756ODM = !/[?&]k1756odm=0(&|$)/.test(globalThis.location?.search || '');
const SANNO_HALF = 4.4;   // streams の w は川の半幅
function sannoRiverX(z) {
  const P = SANNOGAWA;
  if (z < P[0][1] || z > P[P.length - 1][1]) return null;
  for (let i = 1; i < P.length; i++) if (z <= P[i][1]) { const a = P[i - 1], b = P[i], t = (z - a[1]) / (b[1] - a[1] || 1); return a[0] + (b[0] - a[0]) * t; }
  return null;
}
function sannoRiver(p, want, pl, q) {
  const wx = sannoRiverX(want.z), px = sannoRiverX(p.z);
  const edge = SANNO_HALF + 1.4;
  // 11/19 07:30 UTC：act bot 367秒、行き先が川の南の端（海の側 z -24）より先の組の足軽が川の中 (129,-49) で二十秒止まった→川の中なら行き先の側の岸へ先に出る
  if (px != null && wx == null && Math.abs(p.x - px) < SANNO_HALF + 0.4 && Math.hypot(want.x - p.x, want.z - p.z) > 6) {
    const s = Math.sign(want.x - px) || 1; q.x = px + s * edge; q.z = p.z + Math.max(-1.5, Math.min(1.5, want.z - p.z)); return q;
  }
  if (wx == null || px == null) return null;
  let tx = want.x, tz = want.z, moved = false;
  if (Math.abs(want.x - wx) < edge) {
    const plx = pl ? sannoRiverX(pl.z) : null;
    const side = pl && plx != null && Math.abs(pl.x - plx) > SANNO_HALF ? Math.sign(pl.x - plx) : Math.sign(p.x - px) || 1;
    tx = wx + side * edge; moved = true;
  }
  const sideU = Math.sign(p.x - px), sideW = Math.sign(tx - wx);
  const inRiver = Math.abs(p.x - px) < SANNO_HALF + 0.4;
  if ((inRiver || sideU !== sideW) && Math.abs(tz - p.z) > 4 && Math.hypot(tx - p.x, tz - p.z) > 5) {
    q.x = px + sideW * edge; q.z = p.z + Math.max(-1.5, Math.min(1.5, tz - p.z)); return q;
  }
  if (!moved) return null;
  q.x = tx; q.z = tz; return q;
}
function shinoWay(army, u, want) {
  const p = u.pos, gapZ = Math.abs(p.z - SHINO_C.z) < 2.2;
  // 自分の手勢は本人について歩く（木戸の口に寄せると本人の通り道を塞ぎ、act bot が篠曲輪から出られず二度とも失敗した）
  if (!want) return want;
  const q = u._shinoWant || (u._shinoWant = { x: 0, z: 0 });
  // 12/26 クラウド小田原の持ち主（K582 12/25 23:25 の続き）：陣を回る段で本人が篠曲輪の南の土塁の外の犬走り (111,-72) にいて、
  //   行き先が塀の内 (115,-66) の時、真っ直ぐ塀に当たって進めなかった。本人だけ（手勢は前のまま）、塀の外から塀の内へは
  //   近い木戸の筋（東 x117.3・西 x102.8）まで犬走りを歩き、木戸の前 z-64 から入る（?k1225shw=0 で前）
  if (u.isPlayer && !gapZ && !K1225SHW_OFF && inShinoRing(p.x, p.z)) {
    const inW = (x, z) => x > SHINO.x0 + 0.9 && x < SHINO.x1 - 0.9 && z > SHINO.z0 + 0.9 && z < SHINO.z1 - 0.9;
    if (!inW(p.x, p.z) && inW(want.x, want.z)) {
      const gx = p.x > SHINO_C.x ? 117.3 : 102.8;
      if (Math.abs(p.x - gx) > 1.2) { q.x = gx; q.z = p.z; } else { q.x = gx; q.z = SHINO_C.z; }
      q.botRadius = 0.8; return q;
    }
  }
  // 12/26 クラウド小田原の一時間の持ち主（K582）：act bot 0215 の二戦目、評定の段（717秒〜）で本人が木戸の外の堀の端 (118.2,-66.2)
  //   （篠曲輪の東の堀の南の切れ端 (119,-66.6) の一m 内）に五百秒立ち尽くし時切れ（行き先は (117.3,-64)・(122,-64) を行き来・速さ1.1 で動かず。0205 の一戦目 194秒も同じ所）。
  //   本人だけ、その堀の端の窪みにいて東へ出る時は、まず堀の端から離れる向き（窪みの真ん中から本人への向き）へ三m 上がり、
  //   木戸の筋の内 (116.6,-64) を経て外へ出る。三秒動かなければ南の犬走り (117.4,-69) へも振る（?k1226mt=0 で前）
  if (u.isPlayer && !K1226MT_OFF && want.x >= 119) {
    const cx = p.x - 119, cz = p.z + 66.6, cd = Math.hypot(cx, cz);
    if (cd < 2.4 && p.x < 120.5) {
      const now = army.time ?? 0, m = MT_S.get(u) || (MT_S.set(u, { x: p.x, z: p.z, t: now, k: 0 }), MT_S.get(u));
      if (Math.hypot(p.x - m.x, p.z - m.z) > 0.5) { m.x = p.x; m.z = p.z; m.t = now; }
      else if (now - m.t > 3) { m.t = now; m.k++; }
      if (m.k % 2 === 1) { q.x = 117.4; q.z = -69; }
      else if (cd > 0.3) { q.x = 119 + cx / cd * 3.2; q.z = -66.6 + cz / cd * 3.2; if (q.z < -66.6 + 0.8) { q.x = 116.6; q.z = -64.6; } }
      else { q.x = 116.6; q.z = -64.6; }
      q.botRadius = 0.6; return q;
    }
    if (MT_S.has(u) && Math.abs(p.z + 64) < 2.2 && p.x < 118.5 && p.x > 115.6 && Math.abs(p.z + 64) > 0.6) { q.x = p.x; q.z = -64; q.botRadius = 0.5; return q; }
  }
  // 11/18 クラウド小田原の持ち主：本人の組の足軽も陣幕の内 (167,-88) で本人を追えず二十秒止まった（act bot 349秒）。幕の口を通すのは組にも効かせる
  if (p.x > 140 && jinWay(p, want, q)) return q;
  // 11/18 クラウド小田原の持ち主（18:20 JST）：本人の組の足軽が総構えの南の端の土塁 (103,-34) の外で二十秒止まった（act bot 367秒・本人は浜の道の先）。
  //   持ち場への線が土塁・堀を横切る間は、浜の道・口・辻のうち見通せて持ち場に近い所を経て歩く（半秒に一度だけ選ぶ）
  if (u.group?.isPlayerSquad) {
    // 11/19 クラウド小田原の持ち主（K341②）：本人が山王川の西の岸を北へ駆けると、組の持ち場が川の中に並び、
    //   十六人が川の中を縦に十五秒あまり歩いて（三m/秒）本人から三十五〜四十八m 遅れた（kumi_follow_probe 豊臣編 rank3 の65〜80秒）。
    //   持ち場が川の中なら本人の側の岸へ出し、川を渡る時は真横に渡ってから岸を歩く
    const rv = sannoRiver(p, want, army.playerUnit?.pos, u._rvQ || (u._rvQ = { x: 0, z: 0 }));
    if (rv) return rv;
    // 12/05 13:10 UTC クラウド小田原の持ち主（K582 12:48 の残り）：陣を回る段の始めに、本人の組の手勢五〜六人が篠曲輪の木戸の内 (107〜112,-65) で
    //   本人を囲み十三秒速さ0（二戦に一度）。狭い曲輪の中で本人が歩く時は、本人の前と横の手勢を本人の背へ一筋に並べて通り道を空ける
    const pl = army.playerUnit;
    if (pl && !u.isPlayer && pl.pos.x > SHINO.x0 - 1 && pl.pos.x < SHINO.x1 + 4 && pl.pos.z > SHINO.z0 && pl.pos.z < SHINO.z1) {
      const ox = p.x - pl.pos.x, oz = p.z - pl.pos.z, od = Math.hypot(ox, oz);
      let dx = pl.mv?.x || 0, dz = pl.mv?.z || 0;
      if (Math.hypot(dx, dz) < 0.05) { dx = pl.vel?.x || 0; dz = pl.vel?.z || 0; }
      const dl = Math.hypot(dx, dz);
      if (od < 6 && dl > 0.05) {
        dx /= dl; dz /= dl;
        if (ox * dx + oz * dz > -1.5) {
          const k = 2.6 + ((u.slot ?? u.id ?? 0) % 4) * 1.1, sd = ox * -dz + oz * dx >= 0 ? 1 : -1;
          q.x = pl.pos.x - dx * k - dz * sd * 0.9; q.z = pl.pos.z - dz * k + dx * sd * 0.9;
          return q;
        }
      }
    }
    const now = army.time;
    if (now - (u._owT ?? -9) > 0.5) {
      u._owT = now; u._owV = null;
      if (crossesWall(p, want)) {
        let bs = 1e9;
        for (const c of SQUAD_WAY) {
          const d0 = Math.hypot(c.x - p.x, c.z - p.z);
          if (d0 < 2.5 || crossesWall(p, c)) continue;
          const sc = d0 + Math.hypot(c.x - want.x, c.z - want.z) * (crossesWall(c, want) ? 3 : 1);
          if (sc < bs) { bs = sc; u._owV = c; }
        }
      }
    }
    return u._owV || want;
  }
  // 11/18 クラウド小田原の持ち主：木戸の切れ目の端 (117,-66) から岸 (136,-78) へ斜めに出ると堀の角 (119,-66.6) に当たり、
  //   act bot が「岸まで退け」で千三百秒止まった（11/18 01:21）。切れ目の中の兵は、木戸の真ん中の筋を通って堀の外へ出てから曲がる
  if (gapZ && want.x >= 121 && p.x > 113 && p.x < 121 && Math.abs(p.z - SHINO_C.z) > 0.7) { q.x = 122; q.z = SHINO_C.z; q.botRadius = 0.8; return q; }
  if (gapZ) return want;
  // 11/18 テ四：西の口の外 (100,-66〜-68) から東の木戸の外 (121,-68) へ向かう井伊勢が西の土塁に当たり二十秒止まった（act bot 230秒・四回）。口の真ん中の筋へ寄せてから入る
  if (p.x > 94 && p.x < SHINO.x0 + 0.5 && want.x >= 119 && Math.abs(p.z - SHINO_C.z) > 1.6 && Math.abs(p.z - SHINO_C.z) < 9) { q.x = SHINO.x0 - 1.5; q.z = SHINO_C.z; q.botRadius = 0.8; return q; }
  if (inShinoRing(p.x, p.z) && want.x >= 119) {
    const inWall = p.x > SHINO.x0 + 0.9 && p.x < SHINO.x1 - 0.9 && p.z > SHINO.z0 + 0.9 && p.z < SHINO.z1 - 0.9;
    // 土塁の内の兵は今まで通り（木戸の口へ一斉に寄せない）。
    // 11/18 クラウド小田原の持ち主：内から東へ出る者を木戸の口の内 (112.8,-64) へ寄せたら、木戸の内に並ぶ篠曲輪の鉄砲（x113.8）に阻まれて口に溜まり、
    //   開城の使いの段でその溜まりが官兵衛の道を塞いで act bot が千秒止まった（二本）。寄せるのはやめ、南東の角の詰まり（二十秒）は残す
    if (inWall) return want;
    if (p.x < SHINO.x1 + 0.6) { q.x = 117.3; q.z = p.z; }
    else { q.x = 117.3; q.z = SHINO_C.z; }
    return q;
  }
  return want;
}
// 総構えの土塁（西の一辺）。堀はその外（西）。早川口の北で土塁が外へ折れ出て（横矢掛り）、口へ寄る敵を横から撃つ
const SOGAMAE = [[-14, 40], [-26, -10], [-26.6, -13], [-32, -16.5], [-27.6, -21], [-36, -70], [-46, -140], [-44, -230]];
// 早川口の内の土塁（二重外張）：口を入ると正面を塞ぎ、南へ曲がって町へ出る（枡形）
const MASU = [[-20, -31], [-20, -17], [-25, -15.5]];
// 北条の頃の本丸（石垣も天守も無い土の城）。平らな台を土塁で囲み、外を水堀。後ろ（北西）に詰の城の八幡山
const HON = { x0: CASTLE.x - 16, x1: CASTLE.x + 16, z0: CASTLE.z - 12, z1: CASTLE.z + 12 };
// 南の櫓門の前には土橋を残す。堀幅の裾まで門口から外し、開城の列を水堀へ下ろさない。
const HON_HORI = [[KGATE.x + 7, HON.z1 + 4], [HON.x1 + 4, HON.z1 + 4], [HON.x1 + 4, HON.z0 - 4], [HON.x0 - 4, HON.z0 - 4], [HON.x0 - 4, HON.z1 + 4], [KGATE.x - 7, HON.z1 + 4]];
const HACHIMAN = { x: CASTLE.x - 40, z: CASTLE.z - 26 };
// 石垣山城（発掘と享保の古絵図）：尾根の頂の本城曲輪（北西の角に天守台）、北に一段低い馬屋曲輪、東に南曲輪。野面積みの石垣
const ISHI_K = [
  { x0: -78, x1: -58, z0: 106, z1: 122 },   // 本城曲輪
  { x0: -76, x1: -62, z0: 92, z1: 103.5 },  // 馬屋曲輪（二の丸）
  { x0: -56.5, x1: -46, z0: 108, z1: 121 }, // 南曲輪
];
const rectD = (R, x, z) => Math.max(R.x0 - x, x - R.x1, R.z0 - z, z - R.z1);   // 曲輪の縁からの距離（内は負）
const rectPts = (R, p = 0) => [[R.x0 - p, R.z0 - p], [R.x1 + p, R.z0 - p], [R.x1 + p, R.z1 + p], [R.x0 - p, R.z1 + p], [R.x0 - p, R.z0 - p]];
const MOAT = SOGAMAE.map(([x, z]) => [x - 8, z]);
// 本人の歩く線が、東の総構えの土塁・篠曲輪の土塁と堀・本丸の塀を（口を除いて）横切るか（官兵衛の印の回り道に使う）
const xLine = (ax, az, bx, bz, cx, cz, dx, dz) => {
  const r = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(r) < 1e-9) return null;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / r, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / r;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [ax + (bx - ax) * t, az + (bz - az) * t] : null;
};
const crossesWall = (a, b) => {
  const hit = (pts, gap) => { for (let i = 0; i < pts.length - 1; i++) { const q = xLine(a.x, a.z, b.x, b.z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); if (q && !gap(q[0], q[1])) return true; } return false; };
  return hit(SOGAMAE_E, (x, z) => Math.hypot(x - SANNO.x, z - SANNO.z) < 5) || hit(rectPts(SHINO, -0.9), atShinoGap)
    || SHINO_HORI.some((h) => hit(h, () => false)) || hit(rectPts(HON, -1.4), (x, z) => Math.hypot(x - (HON.x0 + 6), z - HON.z1) < 3.5);
};
// 早川（西の山から海へ）
const HAYAKAWA0 = [[-235, -10], [-170, 6], [-110, 22], [-60, 36], [-20, 44], [6, 52]];
const HAYAKAWA = HAYAKAWA0.map(OB.fp);   // 12/09 K834：広げた戦場の早川（水と岸の判定）。地形の式は HAYAKAWA0
// 官兵衛の道（山王口の外の土橋から町を抜けて本丸の門へ）
// 官兵衛は供の列の後ろ（行き先から 10 ほど東）を歩くので、口の内の辻は山王口より深く取る（浅いと官兵衛が口の外に残る）
// 11/6 kaito 二6：前は七月に主人公を山王口の外へ一瞬で移していた。官兵衛は井伊の陣へ来て、そこから共に歩く（山王川・篠曲輪の木戸と西の口・土橋・山王口）
const ENVOY = [{ x: II_JIN.x - 10, z: II_JIN.z + 6 }, { x: 140, z: -66 }, { x: 128, z: -64 }, { x: 121, z: -64 }, { x: 110, z: -64 }, { x: 100, z: -62 }, { x: 77, z: -61 }, { x: 74, z: -80 }, { x: 60, z: -98 }, KGATE];
// 普請場へ通じる浜の道。城下町を並べる時も、この通路を空けておく。
const FUSHIN_COAST = [{ x: 150, z: -58 }, { x: 96, z: -18 }, { x: 6, z: 34 }];
const SQUAD_WAY = [...ENVOY, ...FUSHIN_COAST, { x: 97, z: -16 }, { x: 100, z: -26 }, SANNO_IN, { x: SANNO.x + 5, z: SANNO.z }, { x: SHINO.x0 - 2, z: SHINO_C.z }, { x: SHINO.x1 + 2.5, z: SHINO_C.z }, SHINO_C];
const FUSHIN_ROAD = [...FUSHIN_COAST.map((p) => [p.x, p.z]), OB.fp([-64, 82])];
// 海岸線（これより南東は海）。早川の河口から北東へは城の南の浜、南西へは石垣山の東の裾を回って真鶴の方へ下る（前は西がずっと z=46 で、石垣山が海に沈んでいた）
const coastZ0 = (x) => (x > -2 ? 46 - (x + 2) * 0.62 : 46 + (-2 - x) * 3.4);
const coastZ = (x) => OB.wz(coastZ0(OB.ux(x)));   // 12/09 K834：広げた戦場の岸。地形・色・木の式は coastZ0（広げる前の物差し）

const TOYO = { flag: 'toyotomi' };
const KURODA = { flag: 'kuroda' };
// 開城を説きに入る使いは鎧を着ず、刀を預けた小袖の姿（黒田家譜：肩衣・袴で刀を帯びずに入城。肩衣の形は共通の人の作りに無いので小袖で代える）
const CALM = { kosode: 1, obi: 0x2a231c, hat: 'none', flag: null, haori: 0, sode: false, kote: 0, menpo: 0, horo: 0, horse: false, weapon: 'none', dmg: 0 };
const II = { armor: 0xa52b1c, lace: 0xb8342a, flag: 'ii' };   // 井伊の赤備え（天正十年から。史実の家の色）
const TOKU = { flag: 'tokugawa' };
const HOJO = { armor: 0x2e2a24, lace: 0x8a7a3a, flag: 'hojo' };
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
const gone = (g) => !g || g.count === 0 || g.routed;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const trap = (d, hw, sl) => clamp01((hw + sl - d) / sl);

// ---- 地形：手で描いた形に、国土地理院の起伏（戦場の外だけ）を足す ----
let dem = null;
// 支度で標高を読む（11/5 共通の係：素材 asset_dem_odawara.js を tools/dem.mjs で作り、読む表に足した）
BATTLE_ASSETS.t12_odawara = Object.freeze([...assetsForBattle(''), 'dem_odawara']);
useTerrain('dem_odawara', (data) => { dem = data; });
function rawHeight(x, z) {
  let h = 0.4 * Math.sin(x * 0.04) * Math.cos(z * 0.035) + 0.25 * Math.sin(z * 0.07 + x * 0.02);
  // 西と北の山（箱根の裾）・石垣山・八幡山（城の北西の丘。総構えの北西の山へ尾根で続く）
  h += Math.max(0, -x - 130) * 0.16 + Math.max(0, -z - 150) * 0.1 * clamp01((-x - 40) / 60);
  h += 30 * gauss(x, z, ISHI0.x, ISHI0.z, 1800) + 8 * gauss(x, z, ISHI0.x - 40, ISHI0.z + 30, 2600);
  h += 9 * gauss(x, z, HACHIMAN.x, HACHIMAN.z, 1100) + 6 * gauss(x, z, HACHIMAN.x - 34, HACHIMAN.z - 26, 1800);
  // 本丸：平らな台（高さ 3.5）の縁に土塁、外に水堀（流れは streams）
  const dh = rectD(HON, x, z);
  // 板塀だけでなく門口の土塁も切る。門の内外の高さは本丸の台へ続く坂でつなぐ。
  const honGate = z > CASTLE.z ? clamp01((Math.abs(x - KGATE.x) - 2.5) / 1.5) : 1;
  h += 3.5 * clamp01((3 - dh) / 4) + 1.6 * trap(Math.abs(dh + 1.4), 0.8, 1.2) * honGate;
  // 総構え：土塁（高さ 3）と、外の堀（深さ 2.4）。早川口は土塁が切れ、堀は土橋。口の内に枡形の土塁
  const atGate = Math.hypot(x - GATE.x, z - GATE.z);
  h += 3 * trap(distToPolyline(x, z, SOGAMAE), 2.2, 2.5) * clamp01((atGate - 5) / 3);
  h += 2.6 * trap(distToPolyline(x, z, MASU), 1.6, 2);
  h -= 2.4 * trap(distToPolyline(x, z, MOAT), 2.4, 1.6) * clamp01((Math.hypot(x - (GATE.x - 8), z - GATE.z) - 4) / 2);
  // 早川の河原と流れ
  h -= 1.4 * trap(distToPolyline(x, z, HAYAKAWA0), 3, 4);
  // 東の総構え：土塁（高さ 3）と外の堀。山王口は土塁が切れ、堀は土橋で篠曲輪の西の口へ渡る
  if (x > 60) {
    const atS = Math.hypot(x - SANNO.x, z - SANNO.z), dobashi = Math.abs(z - SANNO.z) < 3 && x > SANNO.x && x < SHINO.x0 + 1;
    h += 3 * trap(distToPolyline(x, z, SOGAMAE_E), 2.2, 2.5) * clamp01((atS - 5) / 3);
    if (!dobashi) h -= 2.4 * trap(distToPolyline(x, z, MOAT_E), 2.4, 1.6);
    // 障子堀（北条の堀の作り）：堀の底に土を畝のように残し、六mごとに堀を横切る畝で仕切る（山中城と同じ作り・畝の幅は約 1.4m）
    if (!dobashi && z < SANNO.z - 14) {
      const sj = Math.abs(((z + 3) / 6) - Math.round((z + 3) / 6)) * 6;
      h += 1.7 * trap(distToPolyline(x, z, MOAT_E), 2.4, 1.6) * clamp01((1.1 - sj) / 0.5);
    }
    // 篠曲輪：一段高い台（1.2）の縁に土塁（1.3）。東の木戸と西の口は切る。三方の水堀と山王川は streams
    const ds = rectD(SHINO, x, z);
    h += 1.2 * clamp01((2 - ds) / 3) + (atShinoGap(x, z) ? 0 : 1.3 * trap(Math.abs(ds + 1), 0.6, 1));
    h -= 1.6 * trap(distToPolyline(x, z, SANNOGAWA), 3.2, 3);   // 梅雨の雨で増えた川（膝より深い）
  }
  // 海へ下る浜
  const cz = coastZ0(x);
  if (z > cz - 10) h = h * clamp01((cz - z) / 10) - 1.6 * clamp01((z - cz + 2) / 8);
  // 国土地理院の起伏は西と北の山（箱根の裾）だけ。東の山王川の低地は平ら
  if (dem) h += demRelief(dem, x, z, { xy: 8, cx: -40, cz: -40, inner: 150, fade: 50, scale: 0.12 }) * clamp01((60 - x) / 30);
  return h;
}
// 本丸の水堀は一続きの水平な水面。丘の起伏をそのまま水面へ写さず、
// 最も低い岸に水位を合わせて堀底も均す。標高素材が読み替われば測り直す。
let honMoatDem, honMoatBed;
function honMoatGround() {
  if (honMoatBed != null && honMoatDem === dem) return honMoatBed;
  let low = Infinity;
  for (let i = 1; i < HON_HORI.length; i++) {
    const a = HON_HORI[i - 1], b = HON_HORI[i];
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let k = 0; k <= n; k++) low = Math.min(low, rawHeight(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n));
  }
  honMoatDem = dem; honMoatBed = low;
  return low;
}
// 石垣山の曲輪は尾根を削って平らにし、縁を石垣で切り立てる（曲輪の高さは真ん中の山の高さ）
function height(x, z) {
  let h = rawHeight(x, z);
  const moatD = distToPolyline(x, z, HON_HORI);
  if (moatD < 4.4) h += (Math.min(h, honMoatGround()) - h) * clamp01((4.4 - moatD) / 2.2);
  for (const R of ISHI_K) {
    const d = rectD(R, x, z);
    if (d > 24) continue;
    const top = R.top ?? rawHeight((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2);
    if (dem) R.top = top;
    // 内は平ら・縁は石垣の面（高さ 3.5）・その下は盛り土の裾（石垣が宙に浮かない）
    if (d <= 0) h = top;
    else if (d < 0.6) h = top - 3.5 * (d / 0.6);
    else h = Math.max(h, top - 3.5 - (d - 0.6) * 1.1);
  }
  return h;
}

// ---- 一夜城：石垣山の頂の白い壁と櫓。はじめは手前の林に隠れる ----
function ichiyajo(...a) { return drainSteps(ichiyajoK(...a)); }
function* ichiyajoK(rt) {
  const W = rt.world, F = rt.flags;
  const castle = new THREE.Group();
  // 12/09 クラウドか K834：曲輪の形は広げた戦場の写し（OB）で置く。地形の式（height）は広げる前の ISHI_K で平らにし、それを同じ写しで伸ばしているので縁が合う
  const KK = ISHI_K.map((R) => ({ x0: OB.wx(R.x0), x1: OB.wx(R.x1), z0: OB.wz(R.z0), z1: OB.wz(R.z1) }));
  const [HJ, UM, MN] = KK;
  // 曲輪の縁の野面積みの石垣（割っただけの安山岩・穴太衆）。外へ向けて積む
  // 天端は曲輪の高さに決め打ち（地面の格子は 2.5 ごとなので、縁の線の上で読むと低く出る）
  for (const R of KK) castle.add(ishigaki(W, rectPts(R, 0.3), { kind: 'nozura', out: -1, topY: W.heightAt((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2) + 0.3, minH: 3.6, maxH: 6 }));
  // 天守台の上の望楼型の三重の天守（犬山・丸岡に近い形。瓦葺・白壁）。本城曲輪の北西の角
  yield 1; castle.add(tenshu(W, HJ.x0 + 5, HJ.z0 + 4.5, { floors: 3, b: 8, base: 2.6, borou: true, stone: 'nozura', name: '石垣山の天守' }));
  // 白い漆喰の塀（小田原から見える北の面と東西）と、角の櫓
  const wallIn = 0.9;
  for (const [R, sides] of [[HJ, 'NEW'], [UM, 'NEW'], [MN, 'NE']]) {
    yield 1; const x0 = R.x0 + wallIn, x1 = R.x1 - wallIn, z0 = R.z0 + wallIn, z1 = R.z1 - wallIn;
    if (sides.includes('N')) castle.add(dobei(W, [R === HJ ? x0 + 10 : x0, z0, x1, z0], { shikkui: true, hikae: 1 }));
    if (sides.includes('E')) castle.add(dobei(W, [x1, z0, x1, z1], { shikkui: true, hikae: 1 }));
    if (sides.includes('W')) castle.add(dobei(W, [x0, R === HJ ? z0 + 9 : z0, x0, z1], { shikkui: true, hikae: 1 }));
  }
  for (const [x, z] of [[HJ.x1 - 3, HJ.z0 + 2.6], [UM.x0 + 3, UM.z0 + 2.6], [UM.x1 - 3, UM.z0 + 2.6], [MN.x1 - 3, MN.z0 + 2.6]]) castle.add(sumiyagura(W, x, z, { w: 5, d: 4, base: 0.5, stone: 'nozura' }));
  // 遠い眺めの写し（ichiyaView）で縮めて置く時、城だけが空に浮かないよう、石垣山の頂の山肌も一緒に持つ（城と同じ高さの式）
  yield 1; {
    const R = 70 * OB.k, n = 36, g = new THREE.PlaneGeometry(R * 2, R * 2, n, n); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { yield 1; const x = ISHI.x + pos.getX(i), z = ISHI.z + pos.getZ(i); pos.setXYZ(i, x, W.heightAt(x, z) - 0.25 - Math.max(0, Math.hypot(x - ISHI.x, z - ISHI.z) - R * 0.8) * 0.6, z); }
    g.computeVertexNormals();
    castle.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x4f5a3e })));
  }
  for (const m of [castle, ...castle.children]) m.userData.camBlock = false;
  // 陣から石垣山は霧の見通し（110m）の先。城だけは霧に消さず、遠くの山と同じ青い霞の色を混ぜて見せる（材質はこの戦だけの写し）
  const haze = new THREE.Color(0xaab4bc), done = new Map();
  yield 1; castle.traverse((o) => {
    if (!o.material) return;
    const one = (m) => { if (!done.has(m)) { const c = m.clone(); c.fog = false; if (c.color) c.color.lerp(haze, 0.42); done.set(m, c); } return done.get(m); };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
  castle.visible = false;
  castle.userData.noFreeze = true;   // 動かない物の束ね（static_freeze）に、見えない間に入れられて二十六日に出なかった（11/6）
  rt.scene.add(castle);
  // 手前（北）の林：伐られると消える。天守の高さまで隠れる大きな杉
  yield 1; const cone = new THREE.ConeGeometry(2.6, 15, 6);
  // 12/19 クラウド F74（1.11 黒い三角・?f74tri=1・既定は切）：この錐は七m より先（F17 で隠さない所）でも、日陰の面が画面の一割を超す真っ黒（三色とも 36 未満）の
  //   角ばった三角の板に写った（もしも 小田原 if12 50・138 秒＝20m 先で画面の 11%）。形と数は変えず、色を杉の葉の暗い緑に上げ、陰の面に少しだけ自らの明るさを足す
  const F74TRI = (typeof location !== 'undefined' && /[?&]f74tri=1/.test(location.search)) || !!globalThis.__apx?.f74tri;   // 12/24：実行時の口も OR（戦を組む時に読む）
  const leaf = F74TRI ? new THREE.MeshStandardMaterial({ color: 0x4d6a3c, emissive: 0x18230f, roughness: 1 }) : new THREE.MeshStandardMaterial({ color: 0x2c3a24, roughness: 1 });
  yield 1; const N = 72, wood = cedarCrowns(W, N, 2.6, 15) || new THREE.InstancedMesh(cone, leaf, N), m4 = new THREE.Matrix4();   // 12/30 b11：形は本物の杉（k1756_crown.js・?k1756cone=1 で円すい）
  const cx = (HJ.x0 + MN.x1) / 2, cz = (UM.z0 + HJ.z1) / 2;
  for (let i = 0; i < N; i++) {
    yield 1; const a = -Math.PI * 1.02 + (i / N) * Math.PI * 1.04, r = (24 + (i % 3) * 3) * OB.k;
    const x = cx + Math.cos(a) * r * 0.85, z = cz + Math.sin(a) * r;
    m4.makeScale(1, 1 + (i % 4) * 0.12, 1).setPosition(x, W.heightAt(x, z) + 7, z);
    wood.setMatrixAt(i, m4);
  }
  wood.userData.noFreeze = true;
  if (F17_WOOD) wood.onBeforeRender = (r, sc, cam) => woodNear(wood, cam.position);   // どの家の小田原（t12・e06・h10・if12）でも描く時に効く（次のコマから）
  rt.scene.add(wood);
  F.ichiya = { castle, wood };
}

// 12/11 クラウド F17（1.11 黒い三角・伊達 e06 小田原 300秒）：石垣山の林は絵の無い暗い緑の錐（半径 2.6m・高さ 15m）七十二本。遠くから城を隠す物だが、
//   本人が林の中へ入ると錐の面が画面いっぱいの暗い緑の三角・板になった。カメラの七m 内の錐だけ描かない（離れれば戻す・遠目は同じ）。?f17wood=0 で前
const F17_WOOD = typeof location === 'undefined' || !/[?&]f17wood=0(&|$)/.test(location.search);
const _wm = new THREE.Matrix4(), _wz = new THREE.Matrix4().makeScale(0, 0, 0);
function woodNear(wood, c) {
  const keep = wood.userData.f17m || (wood.userData.f17m = Array.from({ length: wood.count }, (_, i) => { wood.getMatrixAt(i, _wm); return _wm.clone(); }));
  const hid = wood.userData.f17h || (wood.userData.f17h = new Uint8Array(wood.count));
  let ch = false;
  for (let i = 0; i < wood.count; i++) {
    const e = keep[i].elements, d2 = (e[12] - c.x) ** 2 + (e[14] - c.z) ** 2;
    const h = d2 < (hid[i] ? 81 : 49) ? 1 : 0;   // 七m で消し、九m 離れて戻す（境で点滅させない）
    if (h !== hid[i]) { hid[i] = h; wood.setMatrixAt(i, h ? _wz : keep[i]); ch = true; }
  }
  if (ch) wood.instanceMatrix.needsUpdate = true;
}

// 描く遠さは全戦で 150 まで（world.js）。山肌の半径七十も収まるよう、視点を中心に縮めて百の所へ置く。
//   視点から見た向きと見かけの大きさは変わらない（遠い眺めの写し）。城は霧に消さない材質なので、遠さの霞は ichiyajo の色で出す
function ichiyaView(rt) {
  const I = rt.flags.ichiya, cam = rt.camera;
  if (!I || !I.castle.visible || !cam) return;
  const c = cam.position, d = Math.hypot(ISHI.x - c.x, ISHI.z - c.z);
  const k = d > 100 ? 100 / d : 1;
  I.castle.scale.setScalar(k);
  I.castle.position.set(c.x * (1 - k), c.y * (1 - k), c.z * (1 - k));
}

// ---- 総構えの塀と町（見た目だけ） ----
function sogamae(rt) {
  const W = rt.world;
  for (const [x, z] of [[-24, -2], [-31, -48], [-38, -90], [-44, -128]]) rt.scene.add(nobori(W, x + 2, z, 'hojo', 5));
  for (const [x, z, r] of [[-6, -48, 0.2], [4, -58, -0.3], [-2, -74, 0.4], [10, -70, 0.1], [16, -88, -0.2], [-10, -88, 0.3], [6, -40, 0.5], [22, -66, 0]]) {
    const house = hut(W, x, z, 7, 5, r, { roof: 0x6a5c44 });
    // 本丸前の西側も、屋根だけでなく板壁でカメラを止める。
    house.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; });
    rt.scene.add(house);
  }
  // 開城の時に下げる北条の旗（t12_odawara/tenka.js）
  rt.flags.hojoFlags = [nobori(W, KGATE.x + 4, KGATE.z - 3, 'hojo', 7), nobori(W, KGATE.x - 4, KGATE.z - 3, 'hojo', 7)].filter(Boolean);
  for (const f of rt.flags.hojoFlags) rt.scene.add(f);
  mito.place(rt, { nobori, HON, mat: castleMat('shitami') });
}

// ---- 総構えの内の城下町（11/14 束E・K289/K291：本の見開き「海と城下町、総構えの土塁と堀」）----
//   前は総構えの内に茅葺の小屋が十四軒だけで、九km を囲んだ町が空き地に見えた。北条の小田原は関東一の城下で、東海道の宿と町屋が
//   本丸の南と東に詰まっていた（『小田原市史』の城下復元図を手本に推した）。通りの碁盤に板葺の町家を背中合わせに並べる（共通部品 townBlocks）。
//   官兵衛の道・本丸と堀・八幡山・総構えの土塁の際・早川・浜・口の内の辻・開城の列の通る所は空ける
function odawaraTown(rt) {
  const W = rt.world, list = [];
  const envoy = ENVOY.slice(4).map((p) => [p.x, p.z]);
  const old = [[-6, -48], [4, -58], [-2, -74], [10, -70], [16, -88], [-10, -88], [6, -40], [22, -66], [80, -50], [70, -66], [84, -84], [56, -78], [50, -95], [72, -104]];
  const H = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const free = (x, z, r) => {
    if (z > coastZ(x) - 8) return false;
    if (rectD(HON, x, z) < 26 || Math.hypot(x - HACHIMAN.x, z - HACHIMAN.z) < 26) return false;
    if (Math.hypot(x - KGATE.x, z - KGATE.z) < 30 || Math.hypot(x - SANNO_IN.x, z - SANNO_IN.z) < 16 || Math.hypot(x - GATE.x, z - GATE.z) < 22) return false;
    if (distToPolyline(x, z, envoy) < 8 + r || distToPolyline(x, z, SOGAMAE) < 10 + r || distToPolyline(x, z, SOGAMAE_E) < 10 + r || distToPolyline(x, z, MASU) < 8 + r) return false;
    if (distToPolyline(x, z, FUSHIN_ROAD) < 8 + r) return false;
    if (distToPolyline(x, z, HAYAKAWA) < 12) return false;
    if (old.some(([a, b]) => Math.hypot(x - a, z - b) < 6 + r)) return false;
    // 総構えの内か（西の土塁より東・東の土塁より西）
    const xw = SOGAMAE.reduce((m, [a, b], i) => i && (b - z) * (SOGAMAE[i - 1][1] - z) <= 0 ? a : m, -40), xe = SOGAMAE_E.reduce((m, [a, b], i) => i && (b - z) * (SOGAMAE_E[i - 1][1] - z) <= 0 ? a : m, 90);
    if (x < xw + 8 || x > xe - 8) return false;
    const h = (a, b) => W.heightAt(a, b);
    return Math.abs(h(x + 4, z) - h(x - 4, z)) + Math.abs(h(x, z + 4) - h(x, z - 4)) < 2.4;
  };
  // 東西の通り（町家は南北に背中合わせ）。辻ごとに南北の小路
  for (let z0 = -224; z0 < 40; z0 += 22) {
    for (const side of [-1, 1]) {
      const zc = z0 + 11 + side * 4.2, rot = side < 0 ? Math.PI : 0;
      for (let x = -40; x < 92;) {
        const w = 5 + Math.floor(H(x, z0 + side) * 3) * 0.9, d = 6.4 + H(z0, x) * 1.2;
        if ((Math.round((x + 200) / 30) % 2 === 0) && ((x + 200) % 30) < 4) { x += 5; continue; }   // 小路
        if (free(x + w / 2, zc, 2) && H(x * 1.3, zc) > 0.08) list.push({ x: x + w / 2, z: zc, rot, w, d });
        x += w + 0.35;
      }
    }
  }
  rt.scene.add(townBlocks(W, list));
  rt.flags.townList = list;   // 町家の当たり（townHoldFix が持ち場の掛かりを見る）
  // 通りの土（町家の並ぶ所だけ）：草の野のままだと町の通りに見えない。踏み固めた土の帯を地形に沿わせる（一つの形）
  const pos = [], col = [], idx = [];
  for (let z0 = -224; z0 < 62; z0 += 22) {
    const near = list.filter((it) => Math.abs(it.z - z0) < 8);
    if (near.length < 3) continue;
    const x0 = Math.min(...near.map((it) => it.x)) - 4, x1 = Math.max(...near.map((it) => it.x)) + 4, n = Math.ceil((x1 - x0) / 1.2);
    const base = pos.length / 3;
    // 横の断面：縁は草へ溶ける暗い土、真ん中は踏み固めた土、轍（±1m）は湿って暗い
    const SEC = [[-3.6, 0.2], [-2.4, 0.75], [-1.2, 0.9], [-0.9, 0.62], [-0.3, 1], [0.3, 1], [0.9, 0.62], [1.2, 0.9], [2.4, 0.75], [3.6, 0.2]], NS = SEC.length;
    // 12/23 F54（?f54ita=1・既定は切）：帯の両端が四角く切れて終わり、縁の暗い土が段のように見えて、坂では「平たい板が宙に張り出す」と見えた（h10 150 秒。地面との差は 0.05〜0.07m で浮いてはいない）。
    //   端の 4m で帯の幅を少し細め、縁（断面の外の点）と端を頂点の不透明さで草へ溶かす（土の帯だけ。兵・物は透けない。地面に沿う高さは同じ）
    for (let i = 0; i <= n; i++) for (const [dz0, e] of SEC) {
      const x = x0 + (x1 - x0) * i / n, tp = F54ITA ? Math.max(0, Math.min(1, Math.min(x - x0, x1 - x) / 4)) : 1, dz = dz0 * (F54ITA ? 0.55 + 0.45 * Math.sqrt(tp) : 1), z = z0 + dz + Math.sin(x * 0.37 + z0) * 0.25;
      pos.push(x, W.heightAt(x, z) + 0.05 + e * 0.02, z);
      const v = (0.8 + H(x * 0.7, z * 1.3) * 0.35) * (0.55 + e * 0.45) * (F54ITA ? 0.82 + 0.18 * tp : 1);
      col.push(0.15 * v, 0.115 * v, 0.072 * v);   // 頂点の色は線形（0.15 で画面の土色 0.42 ほど）
      if (F54ITA) col.push(Math.min(1, Math.max(0, (e - 0.2) / 0.55)) * Math.min(1, tp * 1.25));   // 12/23 F54：縁（e=0.2）と端の 4m は草へ溶かす（頂点の不透明さ）
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < NS - 1; j++) { const a = base + i * NS + j, b = a + NS; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  if (idx.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, F54ITA ? 4 : 3)); g.setIndex(idx); g.computeVertexNormals();
    const road = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...(F54ITA ? { transparent: true, depthWrite: false } : {}) }));
    road.receiveShadow = true; rt.scene.add(road);
  }
  rt.flags.townN = list.length;
}

// ---- 総構えの土塁の上の板塀（史実の目玉：町ごと囲む九km の総構え）。柱と板を一つの形にまとめて一回で描く。早川口は開ける ----
function sogamaeWall(...a) { return drainSteps(sogamaeWallK(...a)); }
function* sogamaeWallK(rt) {
  // 本物に寄せる（小田原城の総構えの復元図・山中城の土塁の上の塀の復元）：下見板を横に重ね張りした板塀に、板葺の両流れの笠と、
  //   一間（1.8m）ごとの控え柱。板は castleMat('shitami')（城の下見板と同じ絵・材質を使い回す）。色は柱間ごとに褪せ方を変える
  // 11/6 kaito 四5：前は板塀が 2.5（人の背の一倍半）で、土塁の上から見上げると人の三倍の箱の壁に見えた。土塁の上の板塀は人の背より少し高いほど（約2m）
  const W = rt.world, parts = [], wood = [], FH = 1.9;
  const col = (g, r, gg, b) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = gg; a[i * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const uvs = (g, w, h, d) => { const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 2.4, uv.getY(i) * dims[f][1] / 2.4); } return g; };
  // bs：控え柱を立てる内の側（1＝線の進む向きの左）。狭間は外の面に、柱間ごとに二つ（城そのものが兵器：板塀の穴から撃つ）
  const line = (pts, bs, skip) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3));
      const ry = Math.atan2(bx - ax, bz - az), sl = L / n;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        if (skip && skip(x, z)) continue;
        const y = W.heightAt(x, z) - 0.15, f = 0.82 + (Math.sin(k * 2.3 + i) * 0.5 + 0.5) * 0.3;
        const b = uvs(new THREE.BoxGeometry(0.12, FH, sl + 0.04), 0.12, FH, sl + 0.04); b.rotateY(ry); b.translate(x, y + FH / 2, z); parts.push(col(b, f, f * 0.97, f * 0.93));
        // 板葺の笠：両へ流れる二枚の板（棟の木を挟む）
        for (const sd of [-1, 1]) { const c = new THREE.BoxGeometry(0.42, 0.05, sl + 0.12); c.rotateZ(sd * 0.42); c.translate(sd * 0.19, 0, 0); c.rotateY(ry); c.translate(x, y + FH + 0.08, z); wood.push(col(c, 0.36 * f, 0.33 * f, 0.29 * f)); }
        const ridge = new THREE.BoxGeometry(0.1, 0.1, sl + 0.12); ridge.rotateY(ry); ridge.translate(x, y + FH + 0.18, z); wood.push(col(ridge, 0.25, 0.22, 0.19));
        const q = new THREE.BoxGeometry(0.2, FH + 0.25, 0.2); q.rotateY(ry); q.translate(x - Math.sin(ry) * sl / 2, y + (FH + 0.25) / 2 - 0.05, z - Math.cos(ry) * sl / 2); wood.push(col(q, 0.42 * f, 0.36 * f, 0.29 * f));
        // 鉄砲狭間（四角）と矢狭間（縦長）の黒い穴
        for (const [o, w, h] of [[-0.22, 0.26, 0.26], [0.22, 0.16, 0.5]]) { const s = new THREE.BoxGeometry(0.03, h, w); s.translate(0.075 * bs, 0, o * sl); s.rotateY(ry); s.translate(x, y + FH * 0.6, z); wood.push(col(s, 0.05, 0.045, 0.04)); }
        // 控え柱（内へ斜めに支える）
        if (k % 2 === 0) { const h = new THREE.BoxGeometry(0.12, FH * 0.85, 0.12); h.rotateZ(-0.5 * bs); h.translate(-0.5 * bs, FH * 0.38, 0); h.rotateY(ry); h.translate(x - Math.sin(ry) * sl / 2, y, z - Math.cos(ry) * sl / 2); wood.push(col(h, 0.4 * f, 0.34 * f, 0.27 * f)); }
      }
    }
  };
  yield 1; line(SOGAMAE, 1, (x, z) => Math.hypot(x - GATE.x, z - GATE.z) < 8);
  line(MASU, -1);
  // 本丸の土塁の上の板塀（南西の大手の口は開ける）
  line(rectPts(HON, -1.4), 1, (x, z) => Math.hypot(x - (HON.x0 + 6), z - HON.z1) < 3.5);
  // 東の総構え（山王口は開ける）と、篠曲輪の土塁の上の板塀（東の木戸と西の口は開ける）
  const sannoGap = (x, z) => Math.hypot(x - SANNO.x, z - SANNO.z) < 5;
  line(SOGAMAE_E, -1, sannoGap);
  line(rectPts(SHINO, -0.9), 1, atShinoGap);
  // 塀は通り抜けられない（kaito AP11）：口だけを通れる
  const solidLine = (pts, skip) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2));
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, mx = ax + (bx - ax) * (t0 + t1) / 2, mz = az + (bz - az) * (t0 + t1) / 2;
        if (skip(mx, mz)) continue;
        solidSeg(ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1, 0.3);
      }
    }
  };
  // 見える板塀と同じ範囲を塞ぐ。西の総構え・枡形・本丸も、門だけを通す。
  yield 1; solidLine(SOGAMAE, (x, z) => Math.hypot(x - GATE.x, z - GATE.z) < 8);
  solidLine(MASU, () => false);
  solidLine(rectPts(HON, -1.4), (x, z) => Math.hypot(x - (HON.x0 + 6), z - HON.z1) < 3.5);
  solidLine(SOGAMAE_E, sannoGap);
  solidLine(rectPts(SHINO, -0.9), atShinoGap);
  rt.scene.add(kabukimon(W, SANNO.x, SANNO.z, 7, Math.PI / 2));
  { const kido = kabukimon(W, KIDO.x - 0.9, KIDO.z, 4.6, Math.PI / 2); kido.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); yield 1; rt.scene.add(kido); }
  // 11/8 critic60 小田原 4：木戸の前と篠曲輪の中で画面が丸ごと真っ黒になった。守りの篝火を木戸の内と曲輪の奥に焚き、戦う相手を照らす（木戸の門の屋根にもカメラを入れない）
  for (const [x, z] of [[KIDO.x - 3, KIDO.z - 4], [SHINO_C.x - 2, SHINO_C.z + 5], [SHINO.x0 + 2, SHINO_C.z - 4]]) rt.scene.add(kagaribi(W, x, z));
  // 11/18 クラウド35（K365 城の見た目）：井伊の陣から、夜の小田原の本丸・八幡山・総構えの口・石垣山の火が一つも見えず、囲んだ大きな城の夜が黒いだけだった。
  //   城方の本丸の四隅・八幡山・総構えの口と、秀吉の石垣山に、遠くでも見える小さな橙の火の点を置く（props.js の farFireDots・光源は増やさない）
  { const far = [[HON.x0, HON.z0], [HON.x1, HON.z0], [HON.x0, HON.z1], [HON.x1, HON.z1], [HACHIMAN.x, HACHIMAN.z], [HACHIMAN.x + 8, HACHIMAN.z + 6], [GATE.x, GATE.z], [GATE.x + 4, GATE.z + 6], [SANNO.x - 6, SANNO.z - 4], [ISHI.x - 6, ISHI.z], [ISHI.x + 6, ISHI.z + 4], [ISHI.x, ISHI.z - 8]];
    // 地面の高さだと総構えの塀の陰に沈んだ（描かずに奥行きを外すと見えた）。曲輪の櫓・塀の上の高さに
    yield 1; rt.scene.add(farFireDots(far.map(([x, z]) => [x, W.heightAt(x, z) + 5.5, z]), W)); }
  rt.scene.add(yagura(W, 88, -71));
  // 篠曲輪の中には櫓を建てない（狭い出丸で、木戸のそばの櫓の床がカメラの上をふさいだ）
  for (const [x, z] of [[SHINO.x1 - 2, SHINO.z1 - 2], [SHINO.x0 + 3, SHINO.z0 + 2], [88, -54]]) rt.scene.add(nobori(W, x, z, 'hojo', 6));
  // 総構えの内の東の町（板葺の町家。官兵衛の通る道は空ける）
  for (const [x, z, r] of [[80, -50, 0.1], [70, -66, -0.2], [84, -84, 0.3], [56, -78, 0.05], [50, -95, -0.25], [72, -104, 0.2]]) {
    yield 1; const house = hut(W, x, z, 7, 5, r, { roof: 0x6a5c44 });
    // 屋根だけでなく板壁もカメラを遮る。本丸前から横を向いても家の中へ入れない。
    house.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; });
    rt.scene.add(house);
  }
  for (const [list, mat] of [[parts, castleMat('shitami')], [wood, new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x8a7a64 })]]) {
    yield 1; const geo = mergeGeometries(list.map((g) => g.toNonIndexed())); for (const g of list) g.dispose();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true; m.castShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    m.userData.camBlock = true;   // 塀の向こうへカメラが抜けて画面が塀でふさがらないように
    rt.scene.add(m);
  }
  // 土塁の上の物見の櫓（遠くから総構えの線が分かるように）
  for (const [x, z] of [[-18, 22], [-34, -46], [-40, -98], [-45, -160]]) rt.scene.add(yagura(W, x + 3, z));
  // 早川口：冠木門と、北の折れ（横矢）の上の櫓。口へ寄る者を正面と横から撃つ
  yield 1; rt.scene.add(kabukimon(W, GATE.x + 0.6, GATE.z, 7, Math.PI / 2 + Math.atan2(36 - 27.6, 70 - 21)));
  rt.scene.add(yagura(W, -29.5, -16.5));
  // 北条の本丸：板葺の主殿と館、土塁の角の物見櫓、後ろの八幡山（詰の城）の櫓。白い天守と石垣は江戸の姿なので建てない
  // 11/6 kaito 四5：前は茅葺の家と丸太の物見だけで村の砦に見えた。五代の本城らしく、主殿（大きな入母屋の御殿）・蔵・土塁の角の隅櫓（板壁・瓦。低い台）・南の大手の櫓門（土の城の門）
  try {
    // 主殿の軒下の当たりまで門内の通路から外す。以前の位置では
    // 開城の列（x=41、z=-123）が主殿の中に生まれ、門へ出られなかった。
    rt.scene.add(dou(W, CASTLE.x + 4, CASTLE.z + 10.5, 16, 8, 0));
    // 開城の列の後ろが蔵の中に出ないよう、門へ続く通路の北西に寄せる。
    yield 1; rt.scene.add(kuruwaBldg(W, 'kura', CASTLE.x - 11, CASTLE.z - 5, Math.PI / 2, { ita: true, boardRoof: true }));
    rt.scene.add(kuruwaBldg(W, 'kura', CASTLE.x + 11, CASTLE.z + 6, 0, { ita: true, boardRoof: true }));
    for (const [x, z] of [[HON.x0 + 2.5, HON.z0 + 2.5], [HON.x1 - 2.5, HON.z0 + 2.5], [HON.x1 - 2.5, HON.z1 - 2.5]]) rt.scene.add(sumiyagura(W, x, z, { w: 4.2, d: 3.6, base: 0.3, inside: false }));
    rt.scene.add(yaguramon(W, HON.x0 + 6, HON.z1 - 1.4, 5, 0, { doors: false, inside: false, earth: true }));
    // 門の中央と脇で土塁の高さが違う。渡櫓の床まで板囲いの台を延ばし、下を空洞にしない。
    const gateX = HON.x0 + 6, gateZ = HON.z1 - 1.4;
    yield 1; const floorY = W.heightAt(gateX, gateZ) + 3.85;
    const supportGeo = new THREE.BoxGeometry(2.6, 1, 4);
    const supportMat = new THREE.MeshLambertMaterial({ color: 0x786a55 });
    for (const side of [-1, 1]) {
      yield 1; const x = gateX + side * 3.9;
      let bottom = W.heightAt(x, gateZ) - 0.4;
      for (const dx of [-1.3, 1.3]) for (const dz of [-2, 2]) bottom = Math.min(bottom, W.heightAt(x + dx, gateZ + dz) - 0.4);
      const support = new THREE.Mesh(supportGeo, supportMat);
      support.scale.y = Math.max(0.1, floorY - bottom);
      support.position.set(x, bottom + support.scale.y / 2, gateZ);
      support.castShadow = true; support.receiveShadow = true; support.userData.camBlock = true;
      rt.scene.add(support);
    }
  } catch (e) { console.warn(e); }
  yield 1; rt.scene.add(yagura(W, HACHIMAN.x, HACHIMAN.z));
  for (const [x, z] of [[HON.x0 + 3, HON.z1 - 4], [HON.x0 + 9, HON.z1 - 4], [HACHIMAN.x + 3, HACHIMAN.z + 2]]) rt.scene.add(nobori(W, x, z, 'hojo', 7));
}

// 11/3 p100（kaito AA・AF・AQ6）：前は総構えを囲む陣の列・地平の軍勢（軽い作り）と、早川口の作り物の斬り合いで囲みを見せていた。
//   近づくと消える兵は置かない。見える兵は全部本物（井伊勢・家康の本陣・篠曲輪の守り・本丸の旗本）。二十万の囲みは陣幕・幟・海の船と、上の人数で伝える

// ---- 徳川の陣：井伊直政の陣（海寄り）と、後ろの家康の本陣（陣幕・旗本） ----
// 陣幕・幟・篝火（見た目だけ。K651 で北条編 h10 も呼ぶ）
function campsLook(rt) {
  const W = rt.world;
  rt.scene.add(jinmaku(W, II_JIN.x + 8, II_JIN.z - 2, 12, 9, 4, { mon: 'ii' }));
  for (const [x, z] of [[II_JIN.x - 2, II_JIN.z - 10], [II_JIN.x - 2, II_JIN.z + 8], [II_JIN.x + 10, II_JIN.z - 14]]) rt.scene.add(nobori(W, x, z, 'ii', 6));
  for (const [x, z] of [[II_JIN.x + 2, II_JIN.z - 4], [II_JIN.x + 2, II_JIN.z + 5]]) rt.scene.add(kagaribi(W, x, z));
  rt.scene.add(jinmaku(W, IE_JIN.x - 1, IE_JIN.z, 14, 12, 5, { mon: 'tokugawa' }));
  // 松平康頼の陣（井伊の北に並ぶ）
  rt.scene.add(jinmaku(W, YASU_JIN.x + 6, YASU_JIN.z - 2, 10, 8, 4, { mon: 'tokugawa' }));
  rt.scene.add(kagaribi(W, YASU_JIN.x + 1, YASU_JIN.z + 3));
  for (const [x, z] of [[IE_JIN.x - 6, IE_JIN.z - 10], [IE_JIN.x - 6, IE_JIN.z + 10], [IE_JIN.x - 12, IE_JIN.z], [IE_JIN.x + 6, IE_JIN.z - 16]]) rt.scene.add(nobori(W, x, z, 'tokugawa', 7));
  for (const [x, z] of [[IE_JIN.x - 4, IE_JIN.z - 5], [IE_JIN.x - 4, IE_JIN.z + 5]]) rt.scene.add(kagaribi(W, x, z));
  // 囲みの豊臣方の陣（総構えの北と西の外）：陣幕と幟だけ。兵は置かない
  for (const [x, z, f] of [[-70, -20, 'toyotomi'], [-74, -110, 'toyotomi'], [-70, -165, 'toyotomi'], [120, -170, 'tokugawa']]) {
    rt.scene.add(jinmaku(W, x, z, 12, 9, 4, { mon: f }));
    rt.scene.add(nobori(W, x + 6, z + 6, f, 6)); rt.scene.add(nobori(W, x - 6, z + 6, f, 6));
  }
}
function camps(...a) { return drainSteps(campsK(...a)); }
function* campsK(rt) {
  campsLook(rt);
  campWatch(rt);
}
function campWatch(rt) {
  // 陣幕の中に人がいない陣は意味が無い（kaito AV18・BH1）：囲みの陣それぞれに見張りの兵を置く
  const F = rt.flags;
  F.watch = [[-70, -20, TOYO], [-74, -110, TOYO], [-70, -165, TOYO], [120, -170, TOKU]].map(([x, z, lk], i) =>
    allyGroup(rt, { faction: 'oda', name: '陣の見張り', anchor: { x: x + 1, z }, facing: i < 3 ? Math.PI / 2 : -Math.PI / 2, width: 5, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold' },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], lk)));
  for (const g of F.watch) for (const u of g.units) u.invuln = true;
  // 12/19 23 UTC クラウド 小田原の一時間の持ち主：act bot 2236 の止まり「陣の見張り@(-43,-114) move・敵が遠く歩けず」＝開戦 107秒で共通の総掛かり（all_out.js）が
  //   noAI を外して見張りを城 (47,-131)・(90,-112) へ出し、西の総構えの土塁に当たって陣幕の外で立った（徳川の陣の見張りは attack で篠曲輪の前 (95,-89) まで歩いた）。
  //   陣の見張りは陣の飾りの番なので、総掛かり・前線の張り・追い討ちに入れない（campGuard。?k1219cg=0 で前）
  if (!/[?&]k1219cg=0/.test(globalThis.location?.search || '')) for (const g of F.watch) g.campGuard = true;
}

// ---- 海の囲み：相模の海に並ぶ豊臣の水軍の船（見た目だけ） ----
// 12/05 K168 クラウドか：船に当たりが無く、浜から海へ入ると船の胴を素通りした（collide_audit 小田原 疑い110の上位は全部この船）。
//   船の長さ（舳先の木・艫の櫓まで）と幅に一つずつ当たりを置く。船の形の向きは +z が舳先（kobune）
const fleetSolid = (x, z, rot, len) => solidRect(x - Math.sin(rot) * 1.2, z - Math.cos(rot) * 1.2, 2.2, len + 3.2, rot);
function fleet(rt) {
  const W = rt.world;
  for (const [x, z, r] of [[-6, 76, 0.4], [14, 66, 0.2], [34, 52, -0.1], [56, 40, -0.3], [76, 28, -0.5], [24, 88, 0.1], [50, 70, -0.2], [80, 52, -0.4], [100, 30, -0.6]]) {
    if (z < coastZ(x) + 6) continue;
    const b = kobune(x, Math.max(-1.2, W.heightAt(x, z)) + 0.3, z, Math.PI * 0.75 + r, 9);
    if (b) { rt.scene.add(b); fleetSolid(x, z, Math.PI * 0.75 + r, 9); }
  }
  // K146（指示書「海側に大量の船。陸も海も封鎖」）：沖にもう二列。浜の東の徳川の陣から南を見ると、海の端まで船が並ぶ
  for (let i = 0; i < 22; i++) {
    const x = -30 + i * 10.5, z = coastZ(x) + 24 + (i % 3) * 15 + ((i * 7) % 5);
    const rr = Math.PI * 0.75 + ((i * 13) % 7 - 3) * 0.08, len = 8 + (i % 2) * 2;
    const b = kobune(x, Math.max(-1.2, W.heightAt(x, z)) + 0.3, z, rr, len);
    if (b) { rt.scene.add(b); fleetSolid(x, z, rr, len); }
  }
}

// ---- 段 ⑦：官兵衛に付き添い、井伊の陣から本丸の門まで送り届ける ----
// 場所へ着く・寄せを返す・旗を守る目標は、放置や時間切れで済ませない。
// 総構えの南端と浜の間を通る。普請場との直線は東の土塁の端に当たる。
// 往復とも同じ道を実際に歩き、日付や刻限だけでは到着扱いにしない。
const ROAD_GO = [
  ['弥五郎', '浜に塩焼きの煙が上がっておる……囲みの外では、百姓も漁師もいつも通りじゃ'],
  ['普請の番', '近江から穴太の石工が来ておる。関東で石垣の城は、これが初めてじゃそうな'],
];
const ROAD_BACK = [
  ['手勢の侍', '韮山も鉢形も、まだ落ちぬと聞く。だが北条の城は、関東中で一つずつ囲まれておる'],
  ['弥五郎', '空が白んできた。石垣山の林で、斧の音がまだ続いておる'],
];
function fushinRoad(H, back = false) {
  const coast = FUSHIN_COAST;
  // 11/19 cloud-21：帰り道の一つ目の印 (6,34) へ普請場から真っ直ぐ向かうと、(-47,80) で何かに当たって行き来し千秒止まった（act bot 3回中1〜2回・1500秒の時切れ・描かずの通しでも同じ）。
  //   物見が下りて来た林の道の口 (-36,56) を一つ目に挟む
  // 11/19 cloud-21：中学生 bot、帰り道が 633→1077秒。(6,34)→(96,-18) の百歩の一筋で印が遠く三十秒迷い、井伊の陣の印に着いても八歩の外で止まった。
  //   百歩の筋に中の印を一つ挟み、最後の陣の印は十四歩の内で着いた事にする
  const road = back ? [OB.fw(-36, 56), coast[2], { x: 51, z: 8 }, coast[1], coast[0], { x: II_JIN.x - 2, z: II_JIN.z + 6 }] : [...coast, H.FUSHIN];
  const label = (i) => i === road.length - 1 ? (back ? '井伊の陣' : '石垣山の普請場') : '浜沿いの道';
  const mark = (rt, C) => {
    C.at = road[C.i]; C.goal = C.at;
    rt.unmark('dp'); rt.marker('dp', C.at, label(C.i), { h: 3 });
  };
  return {
    kind: 'move', key: back ? 'fushinReturn' : 'fushinRoad',
    start(rt, C) {
      C.i = 0;
      rt.obj('dp', back ? '総構えの南の浜を回り、井伊の陣へ戻れ' : '総構えの南の浜を回り、石垣山の普請場へ向かえ', 'main');
      mark(rt, C);
      // 11/29 06:20 UTC クラウド小田原の持ち主（K564 の流れ・戦が十五分）：帰りの浜の道は行きと同じ道を二百歩余り戻るだけで二〜四分かかる。
      //   次の段は翌朝（六月二十六日）なので、K667 の「押した時だけ移る」ボタンで陣へ戻れるようにする（押さなければ今まで通り歩く）
      if (back) {
        const end = road[road.length - 1];
        askThen(rt, end.x, end.z, '井伊の陣へ戻る', () => { roadRaidOff(C); C.raidN = 9; C.i = road.length - 1; mark(rt, C); warpToNow(rt, end.x, end.z, -Math.PI / 2); });
      }
    },
    tick(rt, C, m, ctx, el, dt) {
      const p = rt.player.u.pos;
      // 同じ角へ戻されても滞在時間を引き継ぎ、二つの角の間で迷い続けない。
      C.roadHeld ||= [];
      C.roadHeld[C.i] = (C.roadHeld[C.i] || 0) + dt;
      // 11/29 02:20 UTC クラウド小田原の持ち主：せっかち bot 4回とも行きの浜の道（330〜460秒）で「60〜84秒 札が変わらず敵もいない」。
      //   二つ目の角を過ぎたら、総構えの南の木戸から浜へ出た北条の小勢（侍二・足軽四）が本人の二十歩先の道に立ち塞がる（史実：囲みの間も城兵は小さく打って出た）。
      //   出た時から本人を的にし、印も一番近い兵に置く。三人以下になるか四十五秒で、残りは総構えへ退き、印は道へ戻る
      //   直した後のせっかち bot：行きの空きは消え、帰りの浜の道（538秒）に61秒の空きが移った → 帰りも三つ目の角を過ぎたら同じ小勢が出る
      // 12/05 09:25 UTC クラウド小田原の持ち主（K582・K652 戦の長さ＝act bot 894・898秒）：行きの浜の道は 108〜204秒。二度目の小勢を返したら、
      //   K667 の「押した時だけ移る」ボタンで三つ目の角（林の口の手前）へ進めるようにする（押さなければ今まで通り歩く。物見の小勢はその先で出る）
      if (!back && !C.goAsk && C.raidN === 2 && C.raidOff && C.i <= 2) {
        C.goAsk = true;
        const q = road[2], nx = road[3];
        askThen(rt, q.x, q.z, '浜の道の先へ進む', () => { if (C.i <= 2) { C.i = 2; mark(rt, C); } warpToNow(rt, q.x, q.z, Math.atan2(nx.x - q.x, nx.z - q.z)); });
      }
      if (roadRaid(rt, C, road, mark, back)) return false;
      // 道の最後の印は本人の到着が必要。障害物に掛かった時は、
      // 任務を自動で済ませず、本人が選んで今の道しるべへ移れるようにする。
      const roadDistance = Math.hypot(p.x - C.at.x, p.z - C.at.z);
      if (C.roadStuckI !== C.i || C.roadBest == null || roadDistance < C.roadBest - 4) {
        C.roadStuckI = C.i; C.roadBest = roadDistance; C.roadStuckT = el; C.roadStuckAsked = null;
      } else if (C.roadStuckAsked !== C.i && el - C.roadStuckT > 25 && Math.hypot(p.x - C.at.x, p.z - C.at.z) > (C.i === road.length - 1 && back ? 14 : 11)) {
        C.roadStuckAsked = C.i;
        const q = C.at, next = road[Math.min(C.i + 1, road.length - 1)];
        askThen(rt, q.x, q.z, `${label(C.i)}へ移る`, () => warpToNow(rt, q.x, q.z, Math.atan2(next.x - p.x, next.z - p.z)), { must: true });
      }
      // 11/19 cloud-21：act bot 3回中1回、帰り道の普請場の東 (-47,80) で千秒止まり1500秒の時切れ（描かずの通しでは歩ける所・塀とも塞がりなし）。
      //   一つの印で四十五秒進めなければ、次の印へ送る（道しるべを先へ出し、本人に別の向きから回らせる）
      if (C.iAt !== C.i) { C.iAt = C.i; C.iT = rt.t; }
      // 11/19 cloud-21：中学生 bot、行きの道が 425→723秒（一つ目の浜の印へ百八十秒寄れず）。行きは二十五秒で次の印へ送る
      //   11/19 cloud-21：中学生 bot、帰り道で本人が遅れたまま印だけ先へ送られ、井伊の陣の印が二百歩先になって七百秒迷った。
      //   次の印が七十歩より遠ければ送らず、本人に一番近い道の印へ戻す
      if (C.iHold !== C.i) { C.iHold = C.i; C.iT0 = rt.t; }
      const held = C.roadHeld[C.i];
      const distance = Math.hypot(p.x - C.at.x, p.z - C.at.z);
      if (rt.t - C.iT > (back ? 30 : 25) && C.i < road.length - 1 && held < 120 && !(held > 60 && distance < 30)) {
        const nx = road[C.i + 1];
        if (Math.hypot(p.x - nx.x, p.z - nx.z) < 70) { C.i++; mark(rt, C); return false; }
        // 12/05 06:30 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot で行きの (62,4)＝二つ目と三つ目の角の間から、一番近い「点」の二つ目の角 (96,-18) へ印が戻り、
        //   本人が四十m 引き返してまた西へ歩き五十秒失った。点でなく「筋」で一番近い所を取り、その筋の先の角を示す（通り過ぎた角へは戻さない）
        let bi = C.i, bd = Infinity;
        road.forEach((q, j) => {
          if (j < C.i || j >= road.length - 1) return;
          let d = Math.hypot(p.x - q.x, p.z - q.z);
          if (j > 0) { const a = road[j - 1], ex = q.x - a.x, ez = q.z - a.z, L2 = ex * ex + ez * ez || 1, s = Math.max(0, Math.min(1, ((p.x - a.x) * ex + (p.z - a.z) * ez) / L2)); d = Math.hypot(p.x - a.x - ex * s, p.z - a.z - ez * s); }
          if (d < bd) { bd = d; bi = j; }
        });
        C.iT = rt.t; if (bi !== C.i) { C.i = bi; C.iAt = bi; mark(rt, C); }
        return false;
      }
      // 11/28 13:40 UTC クラウド小田原の持ち主：中学生 bot（携帯）773秒 帰りの浜沿いの道の印へ二十六m より寄れず（鉄砲に撃たれながら同じ所で行き来）、
      //   近い印へ戻す決まりで同じ印に戻り続け1500秒の時切れ。同じ印に六十秒いれば三十m の内で着いた事に、百二十秒いればどこでも次へ送る
      // 最後の目的地は本人が着いて初めて達成する。途中の角だけ、長く詰まれば次の印を示す。
      if ((C.i === road.length - 1 || held < 120) && distance >= (held > 60 && C.i < road.length - 1 ? 30 : back && C.i === road.length - 1 ? 14 : 11)) return false;
      if (++C.i === road.length) return true;
      // 11/19 k365-cloud-41：行き帰りの浜の道が七十秒ほど無言だった。曲がり角ごとに、道で見える物を一言（行き二つ・帰り二つ）
      const line = back ? ROAD_BACK[C.i - 1] : ROAD_GO[C.i - 2];   // 行きの初めの角は陣のすぐ前で着いてすぐ過ぎる
      if (line) rt.say(line[0], line[1], 4.5);
      mark(rt, C);
      return false;
    },
    end(rt, C) { roadRaidOff(C); rt.unmark('dp'); rt.objDone('dp'); },
  };
}
function roadRaidOff(C) {
  const g = C?.raid; if (!g || C.raidOff) return; C.raidOff = true; C.arr = false;
  g.order = 'move'; g.dest = { x: 60, z: -40 }; g.speed = 3; g.onArrive = null; g.aggro = 0; g.seekRange = 0; g.focus = null; g.peaceful = true; g.noAI = true; g.ai = false;
  for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; }
}
function roadRaid(rt, C, road, mark, back) {
  const me = rt.player.u, p = me.pos;
  // 11/29 05:30 UTC クラウド小田原の持ち主：直した後もせっかち bot で行きの浜の道に六十秒の空きが残った（327〜387秒・小勢の後の百歩の歩き 412〜472秒）
  //   →行きは一つ目の角と二つ目の角で二度出す（一度目が退いたら、二つ目の角を過ぎた時にもう一組）
  // 11/29 07:30 UTC クラウド小田原の持ち主：せっかち bot 2戦に1回、二度目の小勢の後の最後の筋（(6,34)→普請場の八十五歩）から石垣の段の始めまで「60秒 札が変わらず敵もいない」（415秒から）。
  //   行きは三つ目の角を過ぎた時にも、普請場を窺う北条の物見（侍一・足軽三）を林の口の道に出す（史実：北条も石垣山の普請を物見で探った）
  const ks = back ? [3] : [1, 2, 3];
  // 前の小勢を退けた場所で、次の小勢が続けて現れないよう道を進んでから出す。
  if (C.raidOff && !back && (C.raidN || 1) < ks.length && C.i >= ks[C.raidN || 1] &&
      (!C.raidEndAt || Math.hypot(p.x - C.raidEndAt.x, p.z - C.raidEndAt.z) >= 12)) { C.raid = null; C.raidOff = false; C.raidMk = false; C.raidEng = null; }
  if (!C.raid) {
    C.raidN = (C.raidN || 0);
    if (C.raidN >= ks.length) return false;
    const k = ks[C.raidN];
    if (C.i < k || !me.alive) return false;
    C.raidN++;
    const a = road[k - 1], b = road[k], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
    const s = Math.min(L, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L) + 20);
    let from = { x: a.x + dx / L * s, z: a.z + dz / L * s };
    // 12/05 04:15 UTC クラウド小田原の持ち主：act bot で角の送り（二十五秒）が本人より先へ進み、小勢が本人の百三十歩先 (-30,62) に出て印もそこへ飛んだ。
    //   出る所が本人から三十歩より遠ければ、本人から今の道の印の向きへ二十歩の所に出す
    if (Math.hypot(from.x - p.x, from.z - p.z) > 30) {
      const q = road[C.i] || b, qx = q.x - p.x, qz = q.z - p.z, qL = Math.hypot(qx, qz) || 1;
      from = { x: p.x + qx / qL * 20, z: p.z + qz / qL * 20 };
    }
    const scout = !back && k === 3;
    C.raid = enemyGroup(rt, { faction: 'hojo', name: scout ? '北条の物見' : '浜へ出た北条の小勢', anchor: from, facing: Math.atan2(p.x - from.x, p.z - from.z), width: 3, aggro: 14, morale: 85, noRout: true,
      order: 'attack', seekRange: 22 }, dress([{ type: 'samurai', n: scout ? 1 : 2 }, { type: 'ashigaru', n: scout ? 3 : 4 }], { ...HOJO, flag: null }));
    C.raid.dmgMult = 0.55; C.raid.dmgMultPlayer = 0.42; C.raid.focus = me; C.raidT = rt.t;   // 12/05：目の前に出るので本人への打ち 0.85→0.6（総構えの守りの際で act bot が倒れた）
    C.raidRetreatCount = scout ? 1 : 3;
    sfx('horagai', 0.4);
    rt.say('手勢の侍', back ? '夜明けの浜にまた北条の者が！　普請を見た者を、城へ帰すな' : scout ? '林の口に人影！　北条の物見が普請場を窺うておる！' : C.raidN > 1 ? 'また木戸が開いた！　二の手が浜へ下りて来る！' : '道の先に人影！　総構えの木戸から北条の者が出て来おった！', 3.4);
    // 1/02 kaito2 フル乙 T12-FUDA-1：小勢が立った刻に札を替えると、寄り合う前に退く回（dan_nagasa 540 秒＝「浜の道を塞ぐ北条の小勢を討て」が一秒で道の札へ戻った）で
    //   右上の一行が一秒で二度替わる。寄り合う前は印も行き先も道のまま（12/05 の決め）なので、札も寄り合った刻（下の raidEng）に替える（?k0102tf=0 で前）
    C.raidTxt = scout ? '普請場を窺う北条の物見を討て' : '浜の道を塞ぐ北条の小勢を討て';
    if (K0102TF_R) C.raidTxtOn = false; else rt.obj('dp', C.raidTxt, 'main', true);
    return true;
  }
  if (C.raidOff) return false;
  let count = 0, n = null, a = null, b = null, c = null;
  let nd = Infinity, da = Infinity, db = Infinity, dc = Infinity;
  for (const u of C.raid.units) {
    if (!u.alive || u.gone || u.fleeing || u.downed) continue;
    count++;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d < nd) { nd = d; n = u; }
    if (d < da) { c = b; dc = db; b = a; db = da; a = u; da = d; }
    else if (d < db) { c = b; dc = db; b = u; db = d; }
    else if (d < dc) { c = u; dc = d; }
  }
  // 12/05 04:10 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot 917秒の行きの浜の道（358〜490秒）で、印「北条の小勢」が本人の四十〜百歩先 (64,24)・(-34,60) にあり、
  //   bot が普請場の西まで追った（K712 で新手は百二十m 先に立って歩いて来る）。小勢が二十八歩の内に来るまでは印も行き先も道のまま（小勢は本人を的に寄って来る）。
  //   三十秒の数えは寄り合ってから。寄り合わずに五十五秒、または寄り合った後に二十八歩より離れたら退かせる
  if (nd <= 28 && C.raidEng == null) { C.raidEng = rt.t; C.raidT = rt.t; }
  if (K0102TF_R && C.raidEng != null && C.raidTxtOn === false && C.raidTxt) { C.raidTxtOn = true; rt.obj('dp', C.raidTxt, 'main', true); }
  // 12/05 07:20 UTC クラウド小田原の持ち主：act bot 381秒で倒れた＝行きの浜の道で小勢の侍二人に囲まれ十三秒で五太刀（各33・満ちた命から0）。
  //   道を塞ぐ小勢は本人を討ち取る段ではない。本人への打ち 0.6→0.42、本人の命が三割を切れば小勢は退く（斬り合いの数は同じ）
  const lowHp = me.maxHp > 0 && me.hp / me.maxHp < 0.3;
  if (count <= C.raidRetreatCount || lowHp || rt.t - C.raidT > (C.raidEng == null ? 55 : 30) || !me.alive || (C.raidEng != null && nd > 28)) {
    roadRaidOff(C);
    C.raidEndAt = { x: p.x, z: p.z };
    rt.say('手勢の侍', back ? '退いて行く……追うな。陣へ戻るぞ' : '退いて行く……追うな。普請場へ急ぐぞ', 3);
    rt.obj('dp', back ? '総構えの南の浜を回り、井伊の陣へ戻れ' : '総構えの南の浜を回り、石垣山の普請場へ向かえ', 'main', true);
    C.iAt = C.iHold = -1; mark(rt, C);
    return false;
  }
  if (C.raidEng == null) return false;   // 寄り合う前は道の印のまま歩く
  C.goal = n.pos;
  // 12/05 07:45 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot（POSLOG）で浜の道の小勢・物見と二十〜三十秒斬り合っても本人の討ち取り0（寄2〜4・速0）。
  //   移る段の頭（playbot の depthBot）は「着いた」印（arr）が無い間は敵へ打ち掛からない。陣を回る段の小勢（junkai.js）と同じく、寄り合った間は着いた扱いにする
  C.arr = true;
  if (!C.raidMk) { C.raidMk = true; rt.unmark('dp'); rt.marker('dp', () => C.goal, C.raid.name === '北条の物見' ? '北条の物見' : '北条の小勢', { h: 3 }); }
  // 近い三人は必ず本人へ斬り掛かる（着いても寄って来ない、を無くす）
  if (nd < 14) for (const u of [a, b, c]) if (u && u.target !== me) { u.target = me; u.atk = null; u.watch = null; }
  return true;
}

// 11/18 23:10 UTC クラウド小田原の持ち主：打って出の段で本人の討ち取りが 4〜41 と揺れた（cloud-21 の見つけ）＝井伊・松平の
//   五十余の槍が北条勢を先に討ち切り、本人が寄る前に段が済む回がある。段の間だけ味方の打ちを 0.8→0.4 に下げ、本人の斬り合う相手を残す
function allyHold(step, mult = 0.4) {
  const set = (rt, v) => { const F = rt.flags; for (const g of [F.mine, F.ii, F.ii2, F.yasu]) if (g) g.dmgMult = v; };
  return { ...step,
    start(rt, C, m, ctx) { set(rt, mult); return step.start(rt, C, m, ctx); },
    end(rt, C, m, ctx) { set(rt, 0.8); return step.end(rt, C, m, ctx); } };
}

const castleViewPoint = new THREE.Vector3();
// 12/25 honnin-4（kaito 12/06「任務は本人がやらないと進まない」）：下の時間切れ（陣に30秒・どこでも70秒）は、本人が見ようとした時だけ。
//   陣に着いて体か画面を城の方へ向けた／陣へ十歩より多く寄った／陣か城へ向けて二秒より長く歩こうとした（塀や兵に塞がれた人も）。?honnin4=0 で前
const H4_OFF = typeof location !== 'undefined' && /[?&]honnin4=0(&|$)/.test(location.search);
const CASTLE_TOP_Y = 1.5;
function castleTried(rt, C, dt) {
  const P = rt.player, p = P.u.pos, d = Math.hypot(p.x - II_JIN.x, p.z - II_JIN.z);
  if (C.jin0 == null) C.jin0 = d;
  const toward = (a, q) => Number.isFinite(a) && Math.cos(a - Math.atan2(q.x - p.x, q.z - p.z)) > 0.5;
  if (d < 28 && (toward(P.yaw, ISHI) || toward(P.u.heading, ISHI))) return true;
  if (C.jin0 - d >= 10) return true;
  if ((P.inX || P.inZ) && (toward(P.u.heading, II_JIN) || toward(P.u.heading, ISHI))) C.walkT = (C.walkT || 0) + dt;
  return C.walkT >= 2;
}
function castleReveal(step) {
  return { ...step, key: 'ichiya', idleAdvance: false, noHardCap: true, max: Infinity, limit: Infinity,
    tick(rt, C, m, ctx, el, dt) {
      const I = rt.flags.ichiya, p = rt.player.u.pos;
      let visible = false;
      if (I?.castle.visible && rt.camera && Math.hypot(p.x - II_JIN.x, p.z - II_JIN.z) < 28) {
        // 遠景として縮めた城の天守を、現在のカメラで測る。視点は動かさない。
        castleViewPoint.set(ISHI.x - 4, rt.world.heightAt(ISHI.x, ISHI.z) + (H4_OFF ? 24 : 0), ISHI.z)
          .multiplyScalar(I.castle.scale.x).add(I.castle.position).project(rt.camera);
        // 12/25 honnin-4：三人称のカメラは画の上の縁が地平の辺りで、陣で城の方を向いても山の上の城は縁のすぐ上になる
        //   （写り y：城の建つ高さ 1.2・前の点 +24 は 1.38）。向き（左右）はそのまま、上は CASTLE_TOP_Y まで数える。?honnin4=0 は前の通り
        const y = castleViewPoint.y;
        visible = Math.abs(castleViewPoint.x) < 0.85 && y > -0.85 && y < (H4_OFF ? 0.85 : CASTLE_TOP_Y) && Math.abs(castleViewPoint.z) < 1;
      }
      // 二秒見届けた後は、辺りを見回しても確認済みのままにする。
      if (!(C.castleSeen >= 2)) C.castleSeen = visible ? (C.castleSeen || 0) + dt : 0;
      // 11/14 クラウド：act bot が井伊の陣に着いても天守がカメラに入らず、この段が 536→1260 秒済まなかった。陣に着いて四十五秒たてば見届けた事にする
      if (Math.hypot(p.x - II_JIN.x, p.z - II_JIN.z) < 28) C.atJinT = (C.atJinT || 0) + dt;
      if (!C.tried) C.tried = H4_OFF || castleTried(rt, C, dt);
      return step.tick(rt, C, m, ctx, el, dt) && (C.castleSeen >= 2 || (C.tried && (C.atJinT >= 30 || el > 70)));
    },
  };
}

// 11/19 08:30 UTC クラウド小田原の持ち主：act bot「20〜49人を無傷で討った」（打って出の段で11・崩れの段で5〜30・刃の傷0・受け流し13〜34）。
//   bot は前の刃を皆受け流し、背へ回した兵にも向き直って受けた（試して刃の傷0のまま）。傷が出たのは追っ手の鉄砲に撃たれた回だけ。
function backPress(rt, C, el) {
  if (el - (C.backT ?? -9) < 3) return;
  const pu = rt.player.u;
  if (!pu.alive || pu.invuln || pu.hp < pu.maxHp * 0.5) return;
  C.backT = el;
  //   崩れの段の追っ手の鉄砲（各組の二挺）は、本人が四十歩内なら本人を的にし、四十歩から撃つ（数は同じ）
  for (const g of C.groups || []) {
    if (g.team !== 1 || g.routed || !g.chaser) continue;
    let gunN = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.type !== 'gun' || u.sidearm) continue;
      gunN++;
      if (u.target !== pu && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 40) { u.target = pu; u.watch = null; }
    }
    g.longShot = gunN ? 40 : 0;
  }
}

// 11/21 cloud-21（act bot 二戦目：岸へ退く段で本人が木戸の前 (116,-69) に千三百秒立ち、残った北条勢へ鉄砲を撃ち続けて1500秒の時切れ）：
//   段に入る時、木戸の前に残る北条勢を城の内へ引かせる（退けの下知は両方に出る）。本人が岸の三十m 内に三十秒いれば岸へ着いた事にする
function bankRetreat(step) {
  return { ...step,
    start(rt, C, m, ctx) {
      // 木戸を攻めた手勢にも退却先を渡す。攻撃の持ち場が残ると、
      // 巡回中も総構えの内で立ち止まり、主人公のそばへ戻れない。
      const mine = rt.flags.mine;
      if (mine && mine.count && !mine.routed) {
        mine.order = 'path'; mine.path = [[KIDO.x, KIDO.z], [KIDO_F.x, KIDO_F.z], [136, -78]]; mine.pathIdx = 0;
        mine.focus = null; mine.aggro = 4; mine.seekRange = 4;
        mine.onArrive = (g) => { g.onArrive = null; g.order = 'hold'; };
        for (const u of mine.units) { u.target = null; u.atk = null; }
      }
      for (const g of rt.army.groups) {
        if (g.team === 0 || g.routed || g.fixed || g.noAI || !g.count) continue;
        const c = g.center(); if (Math.hypot(c.x - KIDO_F.x, c.z - KIDO_F.z) > 45) continue;
        // 12/05 03:30 UTC クラウド小田原の持ち主（K582 戦の長さ・Web 923秒）：act bot（携帯）二本 829・1018秒。退いた三番手・鉄砲が木戸の口 (116,-64) に溜まり、
        //   岸の二十四歩の内＝木戸の口で段が済んだ本人が、報を聞く段の間もその十〜二十四m で斬り合い、陣を回る段まで付いて来た（陣廻り 84→211秒）。
        //   退き道を山王口の内まで延ばすと bot が追って篠曲輪の中へ入った（敵二十四〜三十人の中）。退く組は退き道のまま、斬らず・的にもさせない
        g.peaceful = true; g.fire = false;
        g.fleePath = [[KIDO_F.x, KIDO_F.z], [KIDO.x, KIDO.z]]; g.noRout = false; g.morale = 0; g.order = 'retreat'; g.aggro = 0; g.seekRange = 0; g.focus = null;
        for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.noTarget = true; }
      }
      return step.start(rt, C, m, ctx);
    },
    tick(rt, C, m, ctx, el, dt = 0) {
      const p = rt.player.u.pos;
      C.near30 = Math.hypot(p.x - C.at.x, p.z - C.at.z) < 30 ? (C.near30 || 0) + dt : 0;
      if (!C.arr && C.near30 > 30) { C.arr = true; C.arrT = el; rt.unmark('dp'); rt.unzone('dp'); rt.objDone('dp'); }
      // 12/05 15:30 UTC クラウド小田原の持ち主（K582・13:50 の残り）：act bot --mobile 三本で、この段に本人が篠曲輪の内 (109〜114,-63〜-67) で
      //   三m 内に誰もいないまま速さ0（191〜247秒・報の段を挟み六十秒・最後は K667 の移るボタン）。岸の印への真っ直ぐの線が木戸の南の土塁に当たる
      //   （陣を回る段の 13:20 の直しと同じ形）。曲輪の内にいる間は印を木戸の前に置き、出たら岸へ戻す（着いた事の数え＝岸の三十歩は今のまま）
      if (!C.arr) {
        // 12/25 04:25 UTC クラウド小田原の一時間の持ち主（K582）：act bot 0411 の二戦目、この段（165秒〜）に本人が篠曲輪の内 (116,-54) に千秒残り 1260秒の時切れ。
        //   木戸の前から z で十m 離れていて「曲輪の内」の箱（九m）から外れ、印が岸のまま（真っ直ぐは土塁）。箱を十六m に広げ、岸へ三十秒寄れない時も木戸の前を示す（?k1225bs=0 で前）
        const BS0 = typeof location !== 'undefined' && /[?&]k1225bs=0(&|$)/.test(location.search);
        const dB = Math.hypot(p.x - C.at.x, p.z - C.at.z);
        if (!(dB > (C.bsBest ?? Infinity) - 2)) { C.bsBest = dB; C.bsT = el; }
        const bsStuck = !BS0 && p.x < KIDO_F.x - 1 && Math.hypot(p.x - KIDO_F.x, p.z - KIDO_F.z) < 40 && el - (C.bsT ?? el) > 30;
        const inShino = (p.x > 102 && p.x < KIDO_F.x - 3.5 && Math.abs(p.z - KIDO_F.z) < (BS0 ? 9 : 16)) || bsStuck;
        if (C.viaKido && !inShino && Math.hypot(p.x - KIDO_F.x, p.z - KIDO_F.z) > 6 && p.x < KIDO_F.x - 1 && !BS0) { /* 木戸の前に着くまで印を戻さない */ } else
        if (inShino !== !!C.viaKido) { C.viaKido = inShino; rt.marker('dp', inShino ? (BS0 ? KIDO_F : KIDO_OUT) : C.at, inShino ? '篠曲輪の木戸の前' : '山王川の岸', { h: 3 }); }
      }
      // 同じ流しで、印を木戸の前へ移しても本人は六十秒動かず、二十五m 内に打って出の残り（篠曲輪の侍・鉄砲 attack 一人ずつ）が残っていた。
      //   退けの下知の後は、打って出の組と篠曲輪の鉄砲は刃を収めて城へ退く（陣を回る段の fleeSweep と同じ扱いを、この段の初めから）
      if (!((C.sweepT ?? -1) > el)) { C.sweepT = el + 1;
        for (const g of rt.army.groups) if (g.team === 1 && !g.fixed && !g.kaijoColumn && !g._brBack && /^篠曲輪の(侍|二番手|三番手|鉄砲)$|^篠曲輪から打って出た北条勢$/.test(g.name || '')) {
          g._brBack = true; g.peaceful = true; g.fire = false; g.focus = null; g.aggro = 0; g.seekRange = 0;
          for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.noTarget = true; }
        } }
      return step.tick(rt, C, m, ctx, el, dt);
    },
  };
}

function requiredStep(step) {
  // 12/12 11:45 UTC クラウド小田原の持ち主（K582）：act bot --mobile 1126 の二本目、評定の段（649秒〜）で本人が篠曲輪の木戸の内 (116,-62) で
  //   北条の侍に六百秒打ち掛かられ続け、井伊の陣へ戻れず 1260秒の時切れ（任務失敗）。評定を聞く間は城の内の場面なので、
  //   木戸の四十五m 内に残る北条の組は報の段（上の 902 行）と同じく斬らず・的にもさせず城の口へ退かせる（一秒に一度）
  if (step.kind === 'rest') return step.key === 'hyojo' ? { ...step, idleAdvance: false, noHardCap: true, limit: Infinity,
    tick(rt, C, m, ctx, el, dt) {
      if (C.arrived == null && !((C.kidoT ?? -1) > el)) { C.kidoT = el + 1;
        for (const g of rt.army.groups) {
          // 12/23 10:35 UTC クラウド小田原の一時間の持ち主（K582）：act bot --mobile 1012 で評定の段（525秒〜）に本人が木戸の前 (120,-65) で篠曲輪の守り（fixed・曲輪の際 (114,-64)）の侍に
          //   三秒ごとに斬られ続け（受けた傷の跡 kesa）、act の脳が斬り返して井伊の陣へ歩かず 1260秒の時切れ（任務失敗）。持ち場の組（fixed）は動かさず、斬らず・的にもさせない（?k1223hy=0 で前）
          if (g.team === 1 && g.fixed && !K1223HY0 && !g._hyCalm && g.count) { const c = g.center(); if (Math.hypot(c.x - KIDO_F.x, c.z - KIDO_F.z) <= 45) { g._hyCalm = true; g.peaceful = true; g.fire = false; g.aggro = 0; g.focus = null;
            for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.noTarget = true; } } }
          // 12/25 04:40 UTC クラウド小田原の一時間の持ち主（K582）：act bot 0427 の一戦目も評定の段（591秒〜）に本人が木戸の内 (118,-64) で六百秒、三秒ごとに突かれ続けて時切れ。
          //   崩れた組・筋書きの組（上の二つの篩に掛からない）が本人の十二m 内に残っていた。この段は、本人の十二m 内の北条の組はどれも斬らず・的にもさせない（?k1225bs=0 で前）
          if (g.team === 1 && g.count && !g._hyNear && !(typeof location !== 'undefined' && /[?&]k1225bs=0(&|$)/.test(location.search))) { const c = g.center(), pp = rt.player.u.pos; if (Math.hypot(c.x - pp.x, c.z - pp.z) <= 12) { g._hyNear = true; g.peaceful = true; g.fire = false; g.aggro = 0; g.focus = null;
            for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.noTarget = true; } } }
          if (g.team !== 1 || g.routed || g.fixed || g.noAI || g.kaijoColumn || !g.count || g._hyBack) continue;
          const c = g.center(); if (Math.hypot(c.x - KIDO_F.x, c.z - KIDO_F.z) > 45) continue;
          g._hyBack = true; g.peaceful = true; g.fire = false;
          g.fleePath = [[KIDO_F.x, KIDO_F.z], [KIDO.x, KIDO.z]]; g.noRout = false; g.morale = 0; g.order = 'retreat'; g.aggro = 0; g.seekRange = 0; g.focus = null;
          for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.noTarget = true; }
        }
      }
      // 同じ照らしで、組を静めても北条の兵（総構えの守り・崩れの段の「逃げて来た北条の兵」）は毎コマ本人を的に取り直した。評定を聞く間（城の内の場面）は、
      //   使いの段の ceasefire と同じく本人を的にさせない。段の終わりに元へ戻す（?k1223hy=0 で前）
      const P = rt.player?.u;
      if (P && !K1223HY0) { if (C._pNT == null) C._pNT = !!P.noTarget; P.noTarget = true;
        if (!((C.tgT ?? -1) > el)) { C.tgT = el + 0.5; for (const u of rt.army.units) if (u.alive && u.team === 1 && u.target === P) { u.target = null; u.atk = null; u.swing = null; u.bind = null; } } }
      const done = step.tick(rt, C, m, ctx, el, dt);
      if (done && P && C._pNT != null) P.noTarget = C._pNT;
      return done;
    } } : step;
  const tick = step.tick;
  // 共通の四分・七分の打ち切りでも、未達の目標を済ませない。
  // 12/29 見届けの段が 30〜150 秒 余計に待った根：共通の決め（k1489_task.js の歩きの段）は、段に組が居ると伏兵と見て「二人討つまで」済まさない。
  //   ここの組は降って出る列で、討てない。戦の間に一人も討っていない本人は百五十秒の抜け道まで待ち、戦の刻限で負けた。
  //   本人が印に居て列が降りたのを見届けた事を、この段の本人の働きとして渡す（?k1756oda=0 で前）
  return { ...step, ...(step.key === 'kaijo' && mito.ON ? { didMission: (rt, C) => !!C.kjDone } : null), idleAdvance: false, noHardCap: true, limit: Infinity,
    tick(rt, C, m, ctx, el, dt) {
      const done = tick(rt, C, m, ctx, el, dt);
      // 独自の道順は各地点への到着を段自身が確かめる。共通の到着印も立て、
      // 全地点を回った後に共通の本人確認で止まらないようにする。
      if (done && step.kind === 'move' && ['jinmawari', 'junkai', 'fushinRoad', 'fushinReturn', 'kaijo'].includes(step.key)) C.arr = true;
      if (done && step.key === 'kaijo') C.kjDone = true;
      if (step.kind === 'fight') {
        backPress(rt, C, el);
        // 打って出の残兵は、塀を横切る向きへ逃がさず、自分の城の口へ返す。
        // 新手にも戦っている間に退路を渡し、段の終わりより先に崩れた兵も通す。
        if (C.later) for (const g of C.groups || []) if (!g.fleePath) {
          g.fleePath = [[KIDO_F.x, KIDO_F.z], [KIDO.x, KIDO.z],
            [SHINO_C.x, SHINO_C.z], [100, SANNO.z], [SANNO_IN.x, SANNO_IN.z]];
        }
        const p = rt.player.u.pos;
        // 11/21 11:10 UTC クラウド小田原の持ち主（K582 の関所）：act bot 崩れの段で本人が木戸の口 (117,-62・岸から二十七歩) で斬り続け1500秒の時切れ。
        //   kuzure.js は済む形が揃えば岸から離れていても済ませるが、ここの「岸の十八歩内」で止まっていた。済んで二十秒たてば岸に居なくても次へ
        // 普請の物見を退けた後、追って林へ出た場合も段側の完了条件を尊重する。
        // 打って出の段も、退却後に岸の近くまで戻ったことを段側で確認している。
        // 西岸からの帰還を認める条件を、ここで十八歩以内に狭め直さない。
        const near = Math.hypot(p.x - C.at.x, p.z - C.at.z) < (step.key === 'ishigaki' ? 24 : 18) || (step.key === 'sortie' && done) || ((step.key === 'kuzure' || step.key === 'ishigaki') && C.done != null && el - C.done > 20);
        // 共通の「敵 ○／○人」だけでは、残りか退けた数か分からない。
        // 共通処理と同じく、崩れた組・二人以下の組は退けた数に含める。
        if (C.later) {
          let remaining = 0;
          for (const g of C.groups || []) {
            const n = g.count;
            if (!gone(g) && n > 2 && !g.units.every((u) => !u.alive || u.fleeing)) remaining += n;
          }
          const total = C.nTot || 0;
          rt.objProgress('dp', `退けた ${Math.max(0, total - remaining)}／${total}人${C.later.length ? '・まだ来る' : ''}`);
        }
        // 打って出の段は全滅を待たない。上限を無効にした後も、現地で
        // 元の刻限まで持ちこたえれば、塀に残った兵は end の下知で退く。
        // 普請の物見は独自の撤退条件を持つため、この数え方には入れない。
        if (C.later && C.later.length === 0 && near && rt.player.u.alive) C.repulseHold = (C.repulseHold || 0) + dt;
        // 木戸や塀の奥に残った敵を追わせず、刻限後は守る場所を示す。
        // 持ち場で耐えた時間だけを数えるため、陣で待つだけでは済まない。
        if (C.later && ((C.later.length === 0 && el >= step.max && !done) || (done && !near))) {
          C.goal = C.at;
          // 共通処理は残兵の組が替わるたび印を替え、全て退くと消す。
          // その場合も本人が戻る持ち場の印を保つ。
          if (!C.repulseMarked || C.repulseEnemy !== C.marked) {
            C.repulseMarked = true;
            C.repulseEnemy = C.marked;
            rt.unmark('dp');
            rt.marker('dp', C.at, '篠曲輪の木戸の前', { h: 3 });
          }
        }
        // 11/19 cloud-21（小田原の持ち主）：本人が敵を追って木戸から離れると持ちこたえの刻が進まず、段が101→231秒に延びた（act bot 討ち取り14・退屈）。
        //   六秒離れたら行き先の印を木戸の前へ戻し、直政が呼び戻す（字の案内は足さない）
        if (C.later && !near && rt.player.u.alive) {
          C.farT = (C.farT || 0) + dt;
          // 敵を追って離れた後は、共通の戦闘処理が敵へ戻した行き先も持ち場へ戻す。
          if (C.farT > 6) C.goal = C.at;
          if (C.farT > 6 && (!C.farMarked || C.farEnemy !== C.marked)) { C.farMarked = true; C.farEnemy = C.marked; rt.unmark('dp'); rt.marker('dp', C.at, '篠曲輪の木戸の前', { h: 3 }); }
          if (C.farT > 6 && (C.farSayT ?? -99) + 15 < rt.t) { C.farSayT = rt.t; rt.say('井伊直政', '持ち場を離れるな！　木戸の前へ戻れ', 3.4); }
        } else if (C.later) { C.farT = 0; C.farMarked = false; }
        // 11/19 cloud-21：持ちこたえの刻を刻限（105秒）まで求めると、木戸の前に居た時だけ数えるので段が87〜155秒に延びた（act bot 討ち取り5〜7の回）。三番手が出た後、木戸の前で三十秒持ちこたえれば退かせる（六十秒では残兵が曲輪の内に掛かり四十五秒何も起きない間が残った）
        const repulsed = C.later?.length === 0 && C.repulseHold >= Math.min(step.max, 30);
        // 木戸の前で三十秒守った実績を、共通の本人確認にも渡す。
        if (step.key === 'kuzure' && near && rt.player.u.alive) C.bankHold = (C.bankHold || 0) + dt;
        if (repulsed || (step.key === 'ishigaki' && done && C.guardHold >= 20) || (step.key === 'kuzure' && done && C.bankHold >= 20)) C.nearT = Math.max(C.nearT || 0, el * 0.5);
        if (repulsed && !done && !C.repulseOrdered) {
          C.repulseOrdered = true;
          rt.say('井伊直政', '北条勢が退くぞ。追うな、山王川の岸へ戻れ！', 3.6);
        }
        // 味方だけが木戸の敵を返しても、本人が陣に残ったまま達成にしない。
        if (done && !near) {
          C.goal = C.at;
          rt.objProgress('dp', step.key === 'ishigaki' ? '石垣山の普請場へ戻れ' : step.key === 'sortie' || step.key === 'kuzure' ? '山王川の岸へ戻れ' : '篠曲輪の木戸の前へ戻れ');
        }
        return (done || repulsed) && near;
      }
      if (step.kind !== 'hold') return done;
      const p = rt.player.u.pos;
      const near = Math.hypot(p.x - C.at.x, p.z - C.at.z) < 17;
      if (near) C.flagHold = (C.flagHold || 0) + dt;
      // 守った時間は達成の判定だけに使い、画面には場所と行いを示す。
      rt.objProgress('dp', !near ? '篠曲輪の井伊の旗のそばへ戻れ' : C.flagHold < 80 ? '篠曲輪の井伊の旗を守れ' : '山王口から来た残りの北条勢を押し返せ');
      return done && near && C.flagHold >= 80;
    },
  };
}

// 11/6 kaito（史実・二2・一3）：開城を説く使いの道で斬り合いにしない（前は「抗う北条の侍」が三度寄せ、門の前で血と死体が出た）。
//   北条方は使いを通す：山王口の番が道を開け、本丸の門から出迎えの侍が来て先に立つ。本丸の旗本は門の前に並んで迎える
function ceasefire(rt) {
  // 使いの供は三人だけ。後から編成した本人の組も、城外の持ち場に留める。
  // 到着の札を出す五秒間も、直前の移動・追従の命令を残さない。
  const F = rt.flags;
  const waiting = F.envoyWait ||= [...new Set([F.mine, F.ii, F.ii2, F.yasu, ...(rt.squadGroups || [])])]
    .filter((g) => g && !gone(g)).map((g) => ({ g, at: { ...g.center() } }));
  if (waiting) for (const g of rt.squadGroups || []) {
    if (g && !gone(g) && !waiting.some((w) => w.g === g)) waiting.push({ g, at: { ...g.center() } });
  }
  for (const { g, at } of waiting || []) {
    g.order = 'hold'; g.ai = false; g.noAI = true; g.fixed = true;
    g.aggro = 0; g.focus = null; g.onArrive = null;
    g.anchor.x = at.x; g.anchor.z = at.z;
  }
  for (const u of rt.army.units) if (u.alive) {
    u.target = null; u.atk = null; u.swing = null; u.bind = null;
    u.noTarget = true; u.invuln = true;
    if (u.group) { u.group.peaceful = true; u.group.fire = false; }
  }
}

// 12/31 K1756-113：使いの段で組むと、共通の「見える所に出さない」（spawn_hide.js）が官兵衛を百m 余り先（海辺 (150,18)・南の端 (172,-190)）へ移し、本人は隣に居るはずの官兵衛を探して
//   九十秒さまよい、抜け道（iT2>90）で終わっていた（11 本中 5 本が 90 秒ちょうど）。供の侍三人も兵の上限で零だった。
//   「井伊の陣へ官兵衛が来た」の札の間に、陣の近くの画に映らない所（陣幕の陰・本人の後ろ）へ組み、使いの段は隣から始める。?k1756kb=0 で前
const KANBE = !/[?&]k1756kb=0(&|$)/.test(globalThis.location?.search || '');
function envoyParty(rt, at) {
  const g = allyGroup(rt, { faction: 'oda', name: '黒田官兵衛の使い', anchor: { ...at }, fixed: true, fullStrength: true, noGuard: true, noAI: true, facing: -Math.PI / 2, formation: 'column', colW: 1, order: 'move', aggro: 0, noRout: true, morale: 100, ...(KANBE ? { popOk: true, capKeep: 3, capKeepWait: true, noSleepFar: true } : {}) },
    dress([{ type: 'busho', n: 1, o: { name: '黒田官兵衛', ...CALM, kosodeCol: 0x2e2c2a } }, { type: 'samurai', n: 3, o: { ...CALM, kosodeCol: 0x3a3630 } }], KURODA));   // 供は少なく（説きに入る使い）
  const k = g.units.find((u) => u.name === '黒田官兵衛') || g.units[0];
  k.maxHp = (k.maxHp || 100) * 3; k.hp = k.maxHp;
  for (const u of g.units) u.invuln = true;
  return g;
}
function envoyArrive(rt) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (!KANBE || F.kanPre || !P) return;
  let best = null, bs = 1e9;
  for (let r = 8; r <= 26; r += 3) for (let a = 0; a < 16; a++) {
    const x = P.x + Math.sin(a * Math.PI / 8) * r, z = P.z + Math.cos(a * Math.PI / 8) * r, q = { x, z };
    if (rt.world.walkable?.(x, z) === false || rt.world.waterDepthAt?.(x, z) > 0.2 || crossesWall(P, q) || rt.army.wallBetween(P, -1, q) || k1228View(rt, x, z, 3)) continue;
    const sc = Math.hypot(x - ENVOY[0].x, z - ENVOY[0].z) + r * 0.5;   // 行き先の側・本人の近く
    if (sc < bs) { bs = sc; best = q; }
  }
  if (best) F.kanPre = envoyParty(rt, best);
}

function escort() {
  return {
    kind: 'escort', max: 300, idleAdvance: false,   // 使いは自分が付き添う間だけ歩く。止まった間に段を飛ばして負けにしない
    start(rt, C) {
      const F = rt.flags;
      const st = ENVOY[0];
      C.at = st; C.goal = st; C.i = 1; C.met = false;
      F.envoy = F.kanPre || envoyParty(rt, st);
      F.envoy.fixed = false;
      F.kanU = F.envoy.units.find((u) => u.name === '黒田官兵衛') || F.envoy.units[0];
      // 山王口の番（槍を立てて口の内の両脇に並ぶ。使いが来ると道を開ける）
      F.sannoBan = enemyGroup(rt, { faction: 'hojo', name: '山王口の番', anchor: { x: SANNO_IN.x - 2, z: SANNO_IN.z - 6 }, facing: Math.PI / 2, width: 6, fixed: true, noAI: true, noRout: true, order: 'hold', aggro: 0 },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], HOJO));
      for (const u of F.sannoBan.units) u.invuln = true;
      kaijoSt.prep(rt, F.endH);   // 城を出る兵は、扉の閉じた本丸の内に先に並べておく（?k1756oj=0 で前）
      ceasefire(rt);
      sfx('horagai', 0.6);
      rt.say('黒田官兵衛', '刀は預けて参る。氏政殿・氏直殿に会うて、城を開くよう説く', 4);
      rt.after(4.6, () => rt.say('井伊直政', `${nm(rt)}殿、黒田殿の供をいたせ。こちらから手を出すな`, 4));
      rt.obj('dp', '黒田官兵衛を本丸の門まで送り届けよ', 'main');
      C.near = true;
      // 塀を横切る最短線ではなく、使いと通る木戸・辻を順に示す。
      // 11/18 クラウド小田原の持ち主（18:10 JST）：act bot 1500秒の時切れ（920秒から官兵衛へ18mより寄れず、本人は総構えの土塁の際 (91,-73〜-82) を行き来）。
      //   離れた時の印が官兵衛の居所そのもので、間に土塁・塀がある時は本人を塀へ直進させていた。塀を挟む時は、官兵衛が通った木戸・辻のうち見通せる一番先を示す
      const backPin = C.backPin = () => {
        const p = rt.player.u.pos, k = F.kanU.pos;
        if (rt.army.time - (C.bpT ?? -9) < 0.5 && C.bp) return C.bp;
        C.bpT = rt.army.time; C.bp = k;
        const wb = (a, q) => crossesWall(a, q) || rt.army.wallBetween(a, -1, q);
        if (wb(p, k)) {
          // 口の内外と官兵衛の道の辻のうち、本人から見通せる所。官兵衛も見通せる所を先に、無ければ官兵衛に一番近い所
          let best = null, bs = 1e9;
          for (const c of SQUAD_WAY) if (!wb(p, c)) {
            const sc = Math.hypot(c.x - p.x, c.z - p.z) + Math.hypot(c.x - k.x, c.z - k.z) * (wb(c, k) ? 3 : 1);
            if (sc < bs) { bs = sc; best = c; }
          }
          if (best) C.bp = best;
          // 11/18 20:30 UTC クラウド小田原の持ち主：act bot 1500秒の時切れ（二本とも）＝本人が山王口の外の南の門柱の際 (93,-66) に五百秒。
          //   印が口の内 (84,-62) で、本人は門柱の角へ斜めに押し付けて抜けられなかった。口の外の近くにいる時は、まず口の正面（土橋の上）へ
          if (best && best.x < SANNO.x && p.x > SANNO.x - 0.5 && Math.abs(p.z - SANNO.z) > 1.6 && Math.hypot(p.x - SANNO.x, p.z - SANNO.z) < 14) C.bp = SANNO_MOUTH;
        }
        return C.bp;
      };
      rt.marker('dp', () => (C.near ? ENVOY[Math.min(C.i, ENVOY.length - 1)] : backPin()),
        () => (!C.near ? '黒田官兵衛' : C.i <= 2 ? '山王川の渡り場' : C.i === 3 ? '篠曲輪の木戸' : C.i === 4 ? '篠曲輪' : C.i === 5 ? '篠曲輪の西の口' : C.i === 6 ? '山王口' : C.i < ENVOY.length - 1 ? '本丸への道' : '本丸の門'), { h: 3 });
    },
    tick(rt, C, m, ctx, el, dt = 0) {
      const F = rt.flags, k = F.kanU;
      // 討たれた使いを到着扱いにせず、update の任務失敗へ渡す。
      if (!k.alive) { F.envoyDone = false; return false; }
      // 使いが山王口に近づくと、口の番は道の脇へ退いて通す。本丸の門から出迎えの侍が来て先に立つ
      if (!C.met && Math.hypot(k.pos.x - SANNO.x, k.pos.z - SANNO.z) < 22) {
        C.met = true;
        if (F.sannoBan) F.sannoBan.anchor = { x: SANNO_IN.x - 3, z: SANNO_IN.z - 9 };
        F.demukae = enemyGroup(rt, { faction: 'hojo', name: '北条の出迎え', anchor: { x: KGATE.x + 2, z: KGATE.z + 2 }, facing: Math.PI / 2, width: 4, noAI: true, noRout: true, order: 'hold', aggro: 0 },
          dress([{ type: 'samurai', n: 3 }], HOJO));
        for (const u of F.demukae.units) u.invuln = true;
        F.demukae.anchor = { x: ENVOY[6].x - 2, z: ENVOY[6].z - 4 };
        rt.say('山王口の番', '黒田殿の使いじゃ。道を開けい。手を出すな', 3.4);
        rt.after(4, () => rt.say('北条の侍', '黒田殿か。氏直様がお待ちでござる。こちらへ', 3.6));
      }
      // 出迎えの侍は使いの少し先を歩いて本丸の門へ案内する
      if (F.demukae && C.i >= 6) { const nx = ENVOY[Math.min(C.i + 1, ENVOY.length - 1)]; F.demukae.anchor = { x: nx.x, z: nx.z }; }
      // 自分が近くにいる間だけ、使いは前へ進む
      const p = rt.player.u.pos, tgt = ENVOY[Math.min(C.i, ENVOY.length - 1)];
      // 11/18 18:45 UTC クラウド小田原の持ち主：act bot 1500秒の時切れ（899秒から印「本丸への道」へ27mより寄れず、本人は総構えの土塁の外 (91,-94〜-104) を六百秒行き来）。
      //   官兵衛が山王口の内へ入った後、本人が土塁の外で十八mの内にいると「近い」とされ、印が土塁の向こうの辻のままだった。土塁・塀を挟めば近いと見ない（印は口・辻へ回す backPin）
      // 11/19 00:05 UTC クラウド小田原の持ち主：act bot 1500秒の時切れ（21:45・23:35 と同じ残り）＝本人が篠曲輪の東の木戸の内 (115,-66) に五百秒、
      //   印が「篠曲輪」と「黒田官兵衛（木戸の外の辻）」の間を行き来した。木戸の口を挟んで二人とも口の八歩の内なら、塀越しと見ず近いと見る
      // 12/05 19:40 UTC クラウド小田原の持ち主：act bot 18:34 の流しで、使いの段に本人が東の木戸の口 (115,-62)・官兵衛が曲輪の内（西の口へ）にいて、
      //   口の門柱が線を切るたび塀越しと見られ、印が「篠曲輪の西の口」と「黒田官兵衛」（木戸の外の辻）の間を行き来した。二人とも曲輪の内か木戸の口なら塀越しと見ない
      const atKido = (q) => Math.hypot(q.x - KIDO.x, q.z - KIDO.z) < 8 || (q.x > SHINO.x0 - 1 && q.x < SHINO.x1 + 3 && q.z > SHINO.z0 && q.z < SHINO.z1);
      // 11/19 cloud-21（小田原の持ち主）：act bot 3回中1回、本人が篠曲輪の木戸の内 (115,-64) に止まり、印が官兵衛と次の辻を行き来して1500秒の時間切れ（813秒から）。
      //   同じ印のまま四十秒進まず、本人が官兵衛の三十歩の内にいれば、塀越しでも近いと見て官兵衛を先へ歩かせる（本人は印を追って口を回る）
      if (C.iAt !== C.i) { C.iAt = C.i; C.iT = rt.t; }
      const slow = rt.t - (C.iT ?? rt.t) > 40 && Math.hypot(p.x - k.pos.x, p.z - k.pos.z) < 30;
      // 11/19 04:35 UTC クラウド小田原の持ち主：act bot 1038秒 印「黒田官兵衛」で六秒なにも起きない＝本人は官兵衛の十m内だが塀を挟み、見通せる辻が無く印が官兵衛のまま。
      //   塀越しに十m内で二秒たてば近いと見る（官兵衛が次の印へ歩き、印の名が替わる。本人は口を回る）
      const wallNear = Math.hypot(p.x - k.pos.x, p.z - k.pos.z) < 10 && C.bp === k;
      C.wallNearT = wallNear ? (C.wallNearT || 0) + dt : 0;
      // 土塁だけでなく板塀も挟んでいれば、使いへの道を示す。
      const blocked = crossesWall(p, k.pos) || rt.army.wallBetween(p, -1, k.pos);
      // 12/05 09:15 UTC クラウド小田原の持ち主（K175）：act bot 743秒 印「黒田官兵衛」に着いて六秒なにも起きない（離れた時の印の上で、官兵衛は塀越しの三十歩より遠い）。
      //   離れた時の印の八m内に四秒いれば近いと見る（官兵衛が次の印へ歩き、印の名が替わる）
      //   近いと見るのは八秒続ける（一コマで戻ると印が行き来する）
      C.pinWaitT = !C.near && C.goal && Math.hypot(p.x - C.goal.x, p.z - C.goal.z) < 8 ? (C.pinWaitT || 0) + dt : 0;
      if (C.pinWaitT > 4) { C.pinWaitT = 0; C.pinNearTo = rt.t + 8; }
      const near = C.near = (Math.hypot(p.x - k.pos.x, p.z - k.pos.z) < 18 && (!blocked || (atKido(p) && atKido(k.pos)))) || slow || C.wallNearT > 2 || rt.t < (C.pinNearTo ?? -1);
      // 使いを先頭の一列にし、野戦の「将は兵の後ろ」の判断を使わない。
      // 隊の要だけが先へ飛ばず、官兵衛が歩いた分だけ次の持ち場へ進める。
      const g = F.envoy, prev = ENVOY[C.i - 1];
      g.facing = Math.atan2(tgt.x - prev.x, tgt.z - prev.z);
      if (near) {
        const dx = tgt.x - k.pos.x, dz = tgt.z - k.pos.z, d = Math.hypot(dx, dz);
        const lead = Math.min(2, d) / (d || 1);
        g.anchor.x = k.pos.x + dx * lead; g.anchor.z = k.pos.z + dz * lead;
      } else if (!C.waiting) { g.anchor.x = k.pos.x; g.anchor.z = k.pos.z; }
      C.waiting = !near;
      // 11/19 02:45 UTC クラウド小田原の持ち主：act bot 1500秒の時切れ（使いの段 895秒〜）＝官兵衛が篠曲輪の木戸の外 (119,-64) で六百秒動かず、
      //   本人は木戸の内 (114,-66) で印が官兵衛と西の口を行き来した（POSLOG。打って出の段の逃げ手二人と本人が狭い木戸の口を塞ぐ）。
      //   本人のそばで官兵衛が六秒進めなければ、そばの逃げ手を城へ退かせ、十秒なら官兵衛を持ち場の方へ一足ずつ通す（歩ける所だけ）
      { const mv = C.kp ? Math.hypot(k.pos.x - C.kp.x, k.pos.z - C.kp.z) : 9;
        if (!near || mv > 1) { C.kp = { x: k.pos.x, z: k.pos.z }; C.kStall = 0; } else C.kStall = (C.kStall || 0) + dt;
        if (C.kStall > 6) for (const u of rt.army.units.slice()) if (u.team === 1 && u.alive && !u.gone && u.fleeing && Math.hypot(u.pos.x - k.pos.x, u.pos.z - k.pos.z) < 12) rt.army.despawn(u);
        if (C.kStall > 10) { const ax = g.anchor.x - k.pos.x, az = g.anchor.z - k.pos.z, d = Math.hypot(ax, az), st = Math.min(d, 1.2 * dt);
          const nx = k.pos.x + ax / (d || 1) * st, nz = k.pos.z + az / (d || 1) * st;
          if (d > 0.3 && rt.world?.walkable?.(nx, nz) !== false) { k.pos.x = nx; k.pos.z = nz; C.kp.x = nx; C.kp.z = nz; } } }
      // 11/18 15:30 UTC クラウド小田原の持ち主：act bot 922秒、離れて土塁を挟んだ時の印（口・辻）に本人が着いても、官兵衛が十八mより遠く六秒なにも起きなかった。
      //   口・辻の印で二秒待てば、官兵衛が一言返してその口へ歩いて来る（本人を土塁越しに直進させない作りのまま）
      const bp = !near && C.bp && C.bp !== k ? C.bp : null;
      C.bpWaitT = bp && Math.hypot(p.x - bp.x, p.z - bp.z) < 6 ? (C.bpWaitT || 0) + dt : 0;
      if (C.bpWaitT > 1.5) {
        g.anchor.x = bp.x; g.anchor.z = bp.z;
        if (C.bpWaitT - (C.bpSaidT ?? -9) > 5.5) { C.bpSaidT = C.bpWaitT; const w = [['黒田官兵衛', 'そこにおったか。口を回って参る、待っておれ'], ['黒田官兵衛', '土塁を越えては行けぬ。今そちらへ回る']]; const [who, text] = w[((C.bwn = (C.bwn || 0) + 1) - 1) % w.length]; rt.say(who, text, 3.2); }
      } else if (!C.bpWaitT) C.bpSaidT = -9;
      // 二人とも門と辻を通ってから次を示す。片方が門の外にいる間は
      // 印を先へ送らず、本人を総構えの板塀へ直進させない。
      // 11/18 クラウド k365-cloud-45：act bot 四回に一回、山王口（ENVOY[6]）で本人が印の上に立ち、官兵衛が出迎え・番の兵に
      // 押されて 2.5m の内へ入れず、672秒から1500秒の打ち切りまで止まった。六メートルの内で五秒進めなければ着いた事にする。
      const dk = Math.hypot(k.pos.x - tgt.x, k.pos.z - tgt.z);
      // 門の脇で行き来すると、距離が少し縮むたび待ち時間が消え、
      // 官兵衛も本人も印の近くにいるのに先へ進めない。三秒半の間に
      // 一歩も近づけなかった時だけ、従来どおり到着を認める。
      if (!near || dk >= 6 || Math.hypot(p.x - tgt.x, p.z - tgt.z) >= 8 || C.stuckI !== C.i) {
        C.stuckT = 0; C.stuckI = C.i; C.lastDk = dk;
      } else if (dk < C.lastDk - 1) {
        C.stuckT = 0; C.lastDk = dk;
      } else C.stuckT = (C.stuckT || 0) + dt;
      // 11/18 17:35 UTC クラウド小田原の持ち主：act bot 986秒 印「本丸への道」で六秒なにも起きない＝官兵衛は印に着き、本人が印から五〜十m（印に着いた扱いの内）で止まっていた。
      //   官兵衛が着いていれば、本人は九mの内で次へ進める
      // 11/19 05:10 UTC クラウド小田原の持ち主：act bot 810秒 印「篠曲輪の西の口」で六秒なにも起きない＝官兵衛は印の二歩半の内、本人は印の九〜十m。
      //   次へ進むのは九m内・待つ一言は官兵衛が二歩半より遠い時だけで、間に落ちていた。着いた扱い（十m）に揃える
      if (near && ((dk < 2.5 && Math.hypot(p.x - tgt.x, p.z - tgt.z) < 10) || C.stuckT >= 3.5) && C.i < ENVOY.length - 1) {
        C.i++; C.stuckT = 0; C.lastDk = null;
        // 11/18 テ四：木戸・曲輪・西の口を黙って歩くと、札も台詞も変わらない時が長い。通る所ごとに一言（一度ずつ）
        const sp = { 3: ['黒田官兵衛', '木戸を過ぎる。井伊殿の旗を左に見て進め'], 4: ['井伊直政', '篠曲輪の内じゃ。雨で足元が悪い、遅れるな'], 5: ['黒田官兵衛', '西の口から山王口へ。城の者に目を合わせるな'],
          // 11/18 クラウド小田原の持ち主：山王口の印に着いて六秒、札も台詞も変わらなかった（act bot 860秒）。口から先も一言ずつ
          7: ['北条の侍', '本丸へはこの道を。番の者には槍を伏せさせてござる'], 8: ['黒田官兵衛', '町の者が戸の陰から見ておる。急ぐな、ゆるりと歩け'], 9: ['北条の侍', 'あれが本丸の門でござる'] }[C.i];
        if (sp && !(C.said ||= {})[C.i]) { C.said[C.i] = 1; rt.say(sp[0], sp[1], 3.4); }
      }
      // 11/18 クラウド小田原の持ち主（13:30 JST）：act bot 879秒、本人が先に印「篠曲輪」へ着き、官兵衛がまだ後ろで六秒なにも起きなかった。
      //   本人が印で待つ間は、印ごとに一度、官兵衛が一言返す（着いた事が分かるように）
      // 11/18 15:50 UTC：act bot 934秒 印「山王口」で六秒なにも起きない＝本人が印から五〜七m（印に着いた扱いの内）で待ち、ここの「待つ」に入らなかった。七mまで広げる
      // 11/19 04:20 UTC クラウド小田原の持ち主：act bot 918秒 印「篠曲輪」で六秒なにも起きない＝本人は印の七〜十m（木戸の内）で待ち、ここの「待つ」に入らなかった。着いた扱い（十m）に揃える
      const waitHere = near && dk >= 2.5 && Math.hypot(p.x - tgt.x, p.z - tgt.z) < 10;
      C.waitT = waitHere ? (C.waitT || 0) + dt : 0;
      if (!C.waitT) C.waitSaidT = -3.5;   // 11/19 04:35 UTC：同じ印で二度目に待つと一言が五秒半まで出ず、act bot 1078秒 印「山王口」で六秒なにも起きなかった。待ち始めの二秒で返す
      // 11/18 17:50 JST クラウド小田原の持ち主：act bot 891秒、印「篠曲輪の西の口」で本人が待ち、六秒なにも起きなかった（その印の一言は先に済み、官兵衛は六mより遠くで止まり押されの救いも効かない）。
      //   待つ間は五秒半ごとに一言を返し、九秒待っても官兵衛が来なければ印を次へ送る（官兵衛は次の印へ歩き直す）
      if (C.waitT > 9 && C.i < ENVOY.length - 1) { C.i++; C.waitT = 0; C.stuckT = 0; C.lastDk = null; rt.say('黒田官兵衛', '回り道じゃ。先へ進め、すぐ追いつく', 3.2); }
      if (C.waitT > 2 && (!(C.waited ||= {})[C.i] || C.waitT - (C.waitSaidT || 0) > 5.5)) {
        C.waited[C.i] = 1; C.waitSaidT = C.waitT;
        const w = [['黒田官兵衛', '先に立ってくれたか。この足では駆けられぬ、今参る'], ['黒田官兵衛', 'そこで待て。城の者に、使いの歩みを見せておるのじゃ'], ['黒田官兵衛', '慌てるな。ゆるりと歩くのも、説きのうちよ']];
        const [who, text] = w[((C.wn = (C.wn || 0) + 1) - 1) % w.length];
        rt.say(who, text, 3.2);
      }
      const left = Math.hypot(k.pos.x - KGATE.x, k.pos.z - KGATE.z);
      // 11/22 12:40 UTC クラウド小田原の持ち主（K582）：act bot 6本に1本、使いの段 856秒から1500秒の時切れ＝本人が篠曲輪の木戸の口 (115,-62) に六百秒、
      //   休みの間なのに斬り付けられ続けた（受け流し11回）。休みの後に城から出た者が本人を狙う形が残る＝一秒ごとに敵の狙いを解く。
      //   それでも百八十秒で印が進まなければ、官兵衛は北条の出迎えに伴われて門へ着いた事にする（次の段の印「本丸の門の前」で本人を呼ぶ）
      C.t0 ??= rt.t;
      if (rt.t - (C.peaceT ?? -9) > 1) { C.peaceT = rt.t; const pu = rt.player.u; pu.noTarget = true; pu.invuln = true;
        for (const u of rt.army.units) if (u.alive && u.team === 1 && (u.target === pu || !u.noTarget)) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.noTarget = true; u.invuln = true; } }
      if (C.iAt2 !== C.i) { C.iAt2 = C.i; C.iT2 = rt.t; }
      // 12/05 08:30 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot で同じ印のまま百八十秒待つ回が出た（印「本丸への道」(74,-80) へ総構えの東の内から寄れず・使いの段 330秒）。九十秒に詰める
      if (rt.t - C.iT2 > 90) {
        k.pos.x = KGATE.x + 1; k.pos.z = KGATE.z + 1; C.i = ENVOY.length - 1;
        rt.say('黒田官兵衛', '出迎えの侍に伴われて門へ参った。そなたも本丸の門の前へ来い', 4);
        return (F.envoyDone = true);
      }
      C.goal = !near ? C.backPin() : tgt;
      // 11/21 クラウド小田原の持ち主：act bot 805秒 印「篠曲輪の西の口」で六秒なにも起きない（上の待つ・回り道の一言の条件の間に落ちた）。
      //   近い・遠いを問わず、今の印の十m内に三秒半いて、その印でまだ一言も無ければ、官兵衛が一言返す（印ごとに一度）
      { const mp = C.goal, key = `${C.i}:${near ? 1 : 0}:${Math.round(mp.x)},${Math.round(mp.z)}`;
        if (C.arrKey !== key) { C.arrKey = key; C.arrT = 0; }
        C.arrT = Math.hypot(p.x - mp.x, p.z - mp.z) < 10 ? C.arrT + dt : 0;
        if (C.arrT > 3.5 && !(C.arrSaid ||= {})[key]) {
          C.arrSaid[key] = 1;
          const w = [['黒田官兵衛', 'よし、そこで良い。城の者の目がある、並んで歩こう'], ['黒田官兵衛', '雨で道がぬかる。足を取られるな、すぐ追いつく'], ['黒田官兵衛', '槍は伏せておけ。使いの供じゃ、構えるでないぞ']];
          const [who, text] = w[((C.an = (C.an || 0) + 1) - 1) % w.length];
          rt.say(who, text, 3.2);
        } }
      rt.objProgress('dp', near ? '黒田官兵衛を本丸の門まで送り届けよ' : '黒田官兵衛のそばへ戻れ');
      // 一目盛りは約八メートル。十二では門から約百メートル手前でも
      // 交渉が済んでしまうので、最後は官兵衛本人の門前への到着を待つ。
      return (F.envoyDone = near && C.i >= ENVOY.length - 1 && (left < 4 || (left < 8 && C.stuckT >= 5)));
    },
    end(rt, C) {
      const F = rt.flags;
      rt.unmark('dp');
      if (F.kanU.alive && F.envoyDone) { rt.objDone('dp'); rt.award((t) => t.side.push('開城の使いを送り届けた'), '開城の使いを送り届けた'); }
    },
  };
}

// 篠曲輪の守り：東の木戸の内の板塀に鉄砲と槍が並び、寄せる者を撃つ（城そのものが兵器・kaito BA5）
// 暗転の間に、本人と組を次の場所へ置き直す（t12_odawara/ の段。時が飛ぶ所だけ）
function warpTo(rt, x, z, heading, label, opts) {
  // K667：遠い移しは勝手にせず、書いたボタンを押した時だけ（近ければ今まで通り）
  askThen(rt, x, z, label || '次の場所へ移る', () => warpToNow(rt, x, z, heading), opts);
}
function warpToNow(rt, x, z, heading) {
  const P = rt.player, u = P.u;
  // 11/29 クラウド小田原の持ち主：ボタンで陣へ戻った時、組の者の移しが act bot の「兵が一息で飛んだ」★（23回）に数えられた。押した移しの印を付ける
  const put = (o, px, pz) => { o.warpedOnce = true; o.pos.set(px, rt.world.heightAt(px, pz), pz); if (o.vel) o.vel.x = o.vel.y = o.vel.z = 0; if (o.mesh) o.mesh.position.copy(o.pos); o.target = null; };
  put(u, x, z);
  u.heading = heading; P.yaw = heading; P.camYawOff = 0;
  (rt.squad || []).forEach((o, i) => { if (o.alive && !o.gone) put(o, x - Math.sin(heading) * (2 + (i >> 2)) + ((i % 4) - 1.5) * 1.3, z - Math.cos(heading) * (2 + (i >> 2))); });
}

function shinoGuard(rt) {
  const F = rt.flags;
  F.shinoGuns = enemyGroup(rt, { faction: 'hojo', name: '篠曲輪の鉄砲', anchor: { x: SHINO.x1 - 2.2, z: SHINO_C.z }, facing: Math.PI / 2, width: 12, fixed: true,
    noRout: true, order: 'hold', aggro: 0, formation: 'line', morale: 80, dmgMult: 0.2, fire: true },
  // 雨の夜は火縄と口薬が湿り、鉄砲は撃ちにくい（篠曲輪の夜討ちは六月二十二日の夜半の雨）。狭間は弓を主に、鉄砲は雨覆いの三挺だけ
  // 守りの将は山角康定（その子と助勢の高橋高盛も籠った。康定は生き延びて戦の後も仕えたので討てない）
  // 狭い出丸の守りなので康定は徒（馬は曲輪に入らない）。そばに子と家来の侍を固めて置く（kaito 一2）
  dress([{ type: 'busho', n: 1, o: { name: '山角康定', hat: 'kabuto_m', invuln: true, horse: false } }, { type: 'samurai', n: 5 }, { type: 'bow', n: 6 }, { type: 'gun', n: 3, o: { gunRainCover: true } }], HOJO));
  F.shinoGuns.secKind = 'bow';
  // 12/12 14:55 UTC クラウド小田原の持ち主（台帳 11:20 の残り）：携帯（tight）で組が三人を割ると、名のある将の「一人で残らず味方の大きな隊の後ろへ」（army_think.js K468）が
  //   康定を曲輪の外の総構えの土塁の内 (88,-30) へ歩かせ、供の侍四人と石垣山の段まで立たせた（_odawara_lone.mjs QS=&tight=1：130〜380秒）。
  //   康定は篠曲輪の守りの将で、曲輪に籠ったまま生き延びた。曲輪を離れさせない（?apx k1212sk=0 で前）
  if (!(typeof window !== 'undefined' && window.__apx?.k1212sk === 0)) F.shinoGuns.noLone = true;
  // 11/9 二巡：討てない康定に斬りかかっても傷がつかず「不死身」に見えた。狙いの的にせず、旗本の後ろに置く（斬り合う相手は供の侍と弓）
  for (const u of F.shinoGuns.units) if (u.name === '山角康定') u.noTarget = true;
}

// 11/18 夜50-43（K281・指示書 2:30〜5:00「堀・土塁・鉄砲・弓・柵・門・櫓」）：井伊の足軽が「土塁の上に鉄砲が並んでおる」と言うのに、
//   山王口の北と南の総構えの土塁の上は空だった（200秒に本人から30〜60mの北条の兵が7人）。土塁の上（板塀の前の一列。塀の内では弾が塀に止まった）に北条の鉄砲・弓・槍を四組並べる。
//   堀の向こうなので斬り合わない（狙いの的にせず・撃たない）。七月の使いの段で clearFoes が下げる
function sogamaeGuard(rt) {
  const F = rt.flags;
  const at = (z) => { for (let i = 1; i < SOGAMAE_E.length; i++) { const [x0, z0] = SOGAMAE_E[i - 1], [x1, z1] = SOGAMAE_E[i]; if ((z - z0) * (z - z1) <= 0) return x0 + (x1 - x0) * (z - z0) / (z1 - z0) + 0.9; } return SOGAMAE_E[0][0]; };
  F.sogamaeBan = [[-95, 15, [{ type: 'samurai', n: 2 }, { type: 'gun', n: 6 }, { type: 'bow', n: 3 }, { type: 'ashigaru', n: 4 }]],
    [-113, 14, [{ type: 'samurai', n: 2 }, { type: 'gun', n: 5 }, { type: 'ashigaru', n: 7 }]],
    [-148, 14, [{ type: 'samurai', n: 2 }, { type: 'gun', n: 4 }, { type: 'bow', n: 2 }, { type: 'ashigaru', n: 6 }]],   // 前田・上杉の陣を回る道（x140〜150）からも見える
    [-31, 13, [{ type: 'samurai', n: 2 }, { type: 'gun', n: 5 }, { type: 'bow', n: 2 }, { type: 'ashigaru', n: 4 }]]].map(([z, w, list]) => {
    const g = enemyGroup(rt, { faction: 'hojo', name: '総構えの守り', anchor: { x: at(z), z }, facing: Math.PI / 2, width: w, fixed: true, noAI: true, noRout: true, order: 'hold', aggro: 0, formation: 'line' },
      dress(list, HOJO));
    g.peaceful = true; g.dmgMult = 0.35;   // 弾は sogamaeFire が撃つ時だけ（本人へ一発で一割ほど）
    for (const u of g.units) { u.invuln = true; u.noTarget = true; }
    return g;
  });
}

// 11/18 夜50-43（act bot 3回「歯ごたえがない・19〜38人を無傷で討った」＝15分で一度も傷を受けない）：
//   指示書「堀・土塁・鉄砲・弓…から一気に射撃、豊臣兵が止まる」。堀へ寄せる段・木戸の前の段・岸へ退く段だけ、土塁の上の鉄砲が
//   25〜70m の本人を間を置いて撃つ（命が七割五分を切ったら撃たない＝傷を負って斬り合いから退かせない。槍の届かない所からの傷で、正面からは落とせないと体で分かる）
function sogamaeFire(rt, F, dt) {
  if ((F._sgFireT = (F._sgFireT ?? 6) - dt) > 0) return;
  F._sgFireT = 4.5 + Math.random() * 3;
  const P = rt.player?.u, di = F.dp?.on ? F.dp.i : -1;
  if (!P?.alive || F.envoy || F.ending || !(di >= 1 && di <= 3) || P.hp < P.maxHp * 0.75 || !F.sogamaeBan || rt.t - (F.dp.cur?.t0 ?? rt.t) > 90) return;   // 一つの段で九十秒まで
  // 二、三挺がほぼ揃って撃つ（一斉の筒音と煙で、どこから撃たれたか分かる）。動く的には弾の飛ぶ間（160m/秒）の先を狙う
  const ready = [];
  for (const g of F.sogamaeBan) for (const u of g.units) {
    if (!u.alive || u.type !== 'gun' || u.reload) continue;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d > 25 && d < 70) ready.push([d + Math.random() * 12, u]);
  }
  ready.sort((a, c) => a[0] - c[0]);
  ready.slice(0, 2 + (Math.random() < 0.5 ? 1 : 0)).forEach(([, u], k) => rt.after(k * 0.25, () => {
    if (!u.alive || !P.alive || P.hp < P.maxHp * 0.75) return;
    const fl = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) / 160, v = P.vel || { x: 0, z: 0 };
    const aim = { x: P.pos.x + v.x * fl, y: P.pos.y, z: P.pos.z + v.z * fl };
    u.gunAmmo = 20;
    u.heading = Math.atan2(aim.x - u.pos.x, aim.z - u.pos.z);
    if (u.mesh) u.mesh.rotation.y = u.heading;
    if (rt.army.fireGun(u, P, null, aim)) rt.army.startReload(u);
  }));
}

// 11/18 21:30 UTC クラウド小田原の持ち主：act bot 186秒、名無しの遠くの備（足軽7）が hold のまま (67,-15) で4組重なった（20:40 に umi を通りへ移した後も）。
//   東を向く備は南北に一列に並ぶので、東西の通りの上に置いても列の両端が背中合わせの町家に入り、押し出された兵が一点に寄る。
//   北条の待ちの備の持ち場が町家から四m 内なら、同じ z の南北の小路（x -18・42。町家を建てない筋）へ寄せる（三秒ごと・一度だけ）
// 12/19 07:30 UTC クラウド小田原の持ち主（act bot --mobile 587・612秒★★「徳川の後詰 一 一・二（20人）が号令 move で (89〜96,-135〜-158) に一点に重なる」）：
//   描かずの捕え（dest の書き手）で、全戦共通の前線を張る下知（all_out.js frontSpread・12/14）が東岸の後詰 一・六・旗本の後ろ 西を城（51,-131）へ歩かせ、
//   山王川と総構えの堀に阻まれて重なっていた（後詰 六 二は一戦で77度）。小田原は秀吉が総攻めを禁じた囲みで、囲みの諸将は持ち場に居た（history・下の fujinWakeHold と同じ考え）。
//   豊臣方の布陣の表の備に「史実で留まった印」（histStay・stayFirm）を半秒ごとに付け、もう前線へ送られていた備はその場で構えさせる。?k1219ohs=0 で前
const K1219II2 = typeof location === 'undefined' || !/[?&]k1219ii2=0(&|$)/.test(location.search);
const K1219OHS = typeof location === 'undefined' || !/[?&]k1219ohs=0(&|$)/.test(location.search);
function siegeHistStay(rt) {
  const F = rt.flags;
  if (!K1219OHS || rt.t < (F._ohsT ?? 0)) return;
  F._ohsT = rt.t + 0.5;
  const me = rt.player?.u?.team ?? 0;
  for (const g of rt.army.groups) {
    if (g.histStay || !g._fjR || g.team !== me || !g.count) continue;
    g.histStay = true; g.stayFirm = true;
    if (g._allOut === 'front' && g.order === 'move') { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g._allOut = null; }
  }
}

function townHoldFix(rt) {
  const F = rt.flags, L = F.townList;
  if (!L || rt.t < (F._thT ?? 0)) return;
  F._thT = rt.t + 3;
  // 12/05 09:20 UTC クラウド小田原の持ち主：act bot 567秒、山王口の内 (74,-66) で遠くの備（侍3・足軽4）が号令 move・行き先無しのまま4組重なって止まった。
  //   行き先の無い move の北条の備は、その場を持ち場にして待たせる（兵は持ち場の並びへ散る）
  // 12/05 12:20 UTC 同じ持ち主：act bot --mobile 567秒★★ 徳川の後詰 五 二（6人）も号令 move・行き先無しで山王川の岸 (160,-54) に重なって止まった（三度目）。
  //   本人の組を除き、豊臣方の備も同じくその場で待たせる
  const myG = rt.player?.u?.group;
  for (const g of rt.army.groups) {
    if (g === myG || g.order !== 'move' || g.dest || g.path || g.fixed || g.routed || !g.count) { g._noDestN = 0; continue; }
    if ((g._noDestN = (g._noDestN || 0) + 1) < 2) continue;   // 三秒あけて二度続けて行き先が無い時だけ
    const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.depthFree = true;
  }
  // 12/05 15:20 UTC クラウド小田原の持ち主（K582・13:50 の残り）：act bot --mobile（POSLOG_X に組の名）で、退く段から陣を回る段の始め（168〜249秒）に
  //   本人が篠曲輪の内 (110〜113,-66) で八十秒速さ0。三m 内に立つのは動かない印の付いた「徳川の先手 北 一・二」（hold・持ち場 (98,-56)）と井伊勢の残り。
  //   13:50 の控えは陣を回る段の始めに一度だけで、動かない組を外していた。退く段から陣を回る段の間、本人が曲輪の内にいれば三秒ごとに、
  //   本人の三歩半の内に立つ味方の組（本人の組と斬り合いの最中の組は除く）を曲輪の西の縁（本人の後ろ・通り道の外）へ控えさせる
  { const D = F.dp, ix = F.dpIx, P = rt.player?.u?.pos;
    if (D?.on && ix && P && D.i > (ix.sortie ?? 99) && D.i <= (ix.junkai ?? -1) && P.x > 100 && P.x < 121 && Math.abs(P.z + 64) < 10) {
      let k = 0;
      for (const g of rt.army.groups) {
        if (g === myG || g.isPlayerSquad || g.team !== (rt.player.u.team ?? 0) || !g.count || g.routed || (g._shinoAsideT ?? -99) > rt.t) continue;
        if (!g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 3.5)) continue;
        if (g.units.some((u) => u.alive && u.atk)) continue;
        const dest = { x: Math.min(P.x - 6, 104) - Math.floor(k / 2) * 2.5, z: k % 2 ? -70 : -58 }; k++;
        if (rt.world?.walkable?.(dest.x, dest.z) === false) continue;
        g._shinoAsideT = rt.t + 20; g.fixed = false; g.stay = false; g.focus = null; g.order = 'move'; g.dest = dest; g.path = null;
        g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.anchor = { x: dest.x, z: dest.z }; };
        for (const u of g.units) { u.target = null; u.atk = null; }
      }
    } }
  // 12/05 15:50 UTC 同じ持ち主：act bot --mobile 15:04〜15:28 の流しで三度★★「徳川の先手 北 一・二（6〜7人）が篠曲輪の内 (106〜114,-58〜-70) で一点に重なる」（386・446・496秒）。
  //   布陣の表の持ち場は東岸 (152,-34)。打って出の段より後、本人が四十m より遠い時だけ、篠曲輪の内に残った布陣の表の豊臣方の組を表の持ち場へ歩いて帰す
  { const D = F.dp, ix = F.dpIx, P = rt.player?.u?.pos;
    if (D?.on && ix && P && D.i > (ix.sortie ?? 99)) for (const g of rt.army.groups) {
      // 12/19 17:40 UTC クラウド小田原の一時間の持ち主：act bot --mobile 1717 の 471秒★★「井伊勢の二の手」7人が篠曲輪の西の隅 (103,-72) で move のまま重なり4組。
      //   二の手は布陣の表に結ばれず（_fjR 無し）この帰しから漏れていた。初めの持ち場（_odHome）を帰り先にする（?k1219ii2=0 で前）
      const r = g._fjR || (K1219II2 ? g._odHome : null); if (!r || g.team !== (rt.player.u.team ?? 0) || !g.count || g.routed || (g._fjHomeT ?? -1e9) > rt.t - 45 || !Number.isFinite(r.x)) continue;
      const c = g.center(); if (!(c.x > 95 && c.x < 121 && c.z > -75 && c.z < -52) || Math.hypot(c.x - P.x, c.z - P.z) < 40) continue;
      // 12/12 09:10 UTC クラウド持ち主：act bot --mobile 296秒「榊原康政の備 二」9人が篠曲輪の内 (115,-69) で attack・行き先1m のまま重なり5組（★★）。
      //   帰すのが一度きり（_fjHomeBack）で、帰した後にまた曲輪へ寄った組はそのまま残っていた。四十五秒ごとに何度でも帰す
      g._fjHomeT = rt.t; g.fixed = false; g.stay = false; g.focus = null; g.aggro = 0; g.seekRange = 0; g.order = 'path'; g.pathIdx = 0;
      g.path = [[KIDO.x, KIDO.z], [KIDO_F.x, KIDO_F.z], [r.x, r.z]];
      g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.anchor = { x: r.x, z: r.z }; q.stay = true; };
      for (const u of g.units) { u.target = null; u.atk = null; }
    } }
  for (const g of rt.army.groups) {
    if (g._townFixed || g.order !== 'hold' || g.fixed || !g.anchor || g === F.hojo || g.team === rt.player?.u?.team) continue;
    const { x, z } = g.anchor;
    if (!L.some((it) => Math.abs(it.x - x) < it.w / 2 + 4 && Math.abs(it.z - z) < it.d / 2 + 4)) continue;
    const ax = Math.abs(x - 42) < Math.abs(x + 18) ? 42 : -18;
    if (Math.abs(ax - x) > 40 || rt.world?.walkable?.(ax, z) === false) continue;
    // 11/19 02:20 UTC クラウド小田原の持ち主：act bot 256秒に (65,-15) で遠くの備8人が11組重なった（三度目）。小路へ移しても、depth_real.js の keep が
    //   六m 離れた持ち場を考えの側の位置（町家の並みの中）へ毎回引き戻していた。depthFree で台本が持ち場を受け取った備にする
    g._townFixed = true; g.depthFree = true; g.anchor.x = ax;   // 兵は待ちの持ち場の並びへ自ら歩いて戻る
  }
}

// 11/18 夜50-43（act bot 1500秒の失敗：「山王川の岸まで退け」の段で、遊び手が篠曲輪の内 (114,-67) から岸へまっすぐ歩き、
//   東の土塁（木戸の三m南）に突っかかったまま二十分動けなかった。前の見回りの 921秒/1500秒 の失敗も同じ所）：
//   曲輪の内にいて行き先が曲輪の外なら、先に近い方の口（東の木戸・西の口）へ向ける（b_depth の steerRing と同じ役）
function shinoSteer(b, inp) {
  if (!inp.k.has('KeyW')) return;
  const p = b.player, u = p.u, C = b.flags.dp?.cur, q = C && (C.goal || C.at);
  if (!q || u.pos.x < SHINO.x0 - 0.5 || u.pos.x > SHINO.x1 + 0.5 || u.pos.z < SHINO.z0 - 0.5 || u.pos.z > SHINO.z1 + 0.5) return;
  if (q.x >= SHINO.x0 && q.x <= SHINO.x1 && q.z >= SHINO.z0 && q.z <= SHINO.z1) return;
  const east = q.x > SHINO_C.x, gx = east ? SHINO.x1 : SHINO.x0, sgn = east ? 1 : -1;
  // 口の筋（z が口の幅の内）に乗るまでは口の内側の一点へ、乗ったら外へ抜ける
  const inLane = Math.abs(u.pos.z - SHINO_C.z) < 2;
  const tx = inLane ? gx + sgn * 4 : gx - sgn * 2.5, tz = SHINO_C.z;
  p.yaw = Math.atan2(tx - u.pos.x, tz - u.pos.z);
}

// K661：豊臣方の井伊直政・松平康頼の手（元の戦の setup の頭と同じ。h10 では側を入れ替えて呼ぶ）
function toyoForces(...a) { return drainSteps(toyoForcesK(...a)); }
function* toyoForcesK(rt) {
  const F = rt.flags;
  // ---- 豊臣方：自分の手勢と、井伊直政の手（赤備え） ----
  F.mine = yield* allyGroup.k(rt, { faction: 'oda', name: SH.flip ? '井伊の寄せ手' : '手勢', anchor: { x: II_JIN.x - 4, z: II_JIN.z + 8 }, facing: -Math.PI / 2, width: 12, aggro: 9, noRout: true, formation: 'yari' },
    dress([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 14 }, { type: 'bow', n: 3 }, { type: 'gun', n: 2 }], TOYO));   // 雨の夜討ちは寄せ手も火縄が湿る。飛び道具は弓を主に
  F.ii = yield* allyGroup.k(rt, { faction: 'oda', name: '井伊勢', anchor: { x: II_JIN.x - 6, z: II_JIN.z - 6 }, facing: -Math.PI / 2, width: 14, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'busho', n: 1, o: { name: '井伊直政', hat: 'kabuto', haori: 0, horse: true, invuln: true } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: 20 }, { type: 'bow', n: 4 }, { type: 'gun', n: 2 }], II));
  F.naomasa = F.ii.units[0];   // 11/18 クラウド act bot：二の手の横一列の南の半ばが松平の陣幕（z−118〜−110）の内に立ち、足軽が二十秒動かなかった。列を幕の北へ
  yield 1; F.ii2 = yield* allyGroup.k(rt, { faction: 'oda', name: '井伊勢の二の手', anchor: { x: II_JIN.x - 2, z: II_JIN.z - 12 }, facing: -Math.PI / 2, width: 12, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 16 }], II));
  F.ii2._odHome = { x: II_JIN.x - 2, z: II_JIN.z - 12 };   // 12/19 17:40 UTC：篠曲輪に残った時に帰す先（布陣の表に結ばれない組）
  // 松平康頼の手（史実：井伊と共に篠曲輪へ寄せた。前は名も旗も無かった）   11/18 クラウド act bot：組の東の端が陣幕（x157〜167）の内に立ち、侍二人が幕に阻まれて二十秒動かなかった（14回）。幕の西へ出して置く
  yield 1; F.yasu = yield* allyGroup.k(rt, { faction: 'oda', name: '松平康頼の手', anchor: { x: YASU_JIN.x - 12, z: YASU_JIN.z }, facing: -Math.PI / 2, width: 12, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'busho', n: 1, o: { name: '松平康頼', hat: 'kabuto_m', horse: true, invuln: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 16 }, { type: 'bow', n: 3 }], TOKU));
  for (const g of [F.mine, F.ii, F.ii2, F.yasu]) { g.defMult = 1.2; g.dmgMult = 0.8; }
}

// 本陣の将は後ろで旗本に守られ、前へ出ない（kaito AR3・AV7）。家康は東の本陣、北条の当主は本丸
function seats(...a) { return drainSteps(seatsK(...a)); }
function* seatsK(rt) { seatsIeyasu(rt); seatHojo(rt); }
function seatsIeyasu(rt) {
  const F = rt.flags;
  F.ieyasu = allyGroup(rt, { faction: 'oda', name: '家康の旗本', anchor: { x: IE_JIN.x - 2, z: IE_JIN.z }, facing: -Math.PI / 2, width: 8, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold' },
    dress([{ type: 'busho', n: 1, o: { name: '徳川家康', hat: 'kabuto_m', invuln: true, horse: true } }, { type: 'samurai', n: 22 }, { type: 'ashigaru', n: 30 }, { type: 'gun', n: 8 }], TOKU));
  for (const u of F.ieyasu.units) u.invuln = true;
  // 出す時に場内へ収めた持ち場を保つ。元の座標へ戻すと後列が東の端へ歩き直す。
  F.ieyasuHome = { ...F.ieyasu.anchor };
  // 総大将は本陣の床几に座る（kaito AV7。b_tottori の seatedCamp と同じ印）
  const sit = (u) => { if (u) { u._crouch = true; u._nest = true; } };
  sit(F.ieyasu.units[0]);
}
function seatHojo(rt) {
  const F = rt.flags;
  const sit = (u) => { if (u) { u._crouch = true; u._nest = true; } };
  F.hojo = enemyGroup(rt, { faction: 'hojo', name: '北条の本丸', anchor: { ...CASTLE }, facing: Math.PI / 2, width: 8, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold' },
    dress([...['北条氏直', '北条氏政', '北条氏照'].map((name) => ({ type: 'busho', n: 1, o: { name, hat: 'kabuto_m', invuln: true, horse: false } })), { type: 'samurai', n: 18 }, { type: 'ashigaru', n: 22 }, { type: 'gun', n: 6 }], HOJO));
  // 本丸の奥の当主は堀の向こうで討てない。遠くから名札と命の棒を出さない（kaito AS：討てない総大将を討てる所に見せない）
  for (const u of F.hojo.units) {
    u.invuln = true;
    if (u.name) u.isSub = true;
    // 氏直らは討ち取る相手ではなく、開城を決める当主。名札だけを
    // 隠すと近寄った兵が斬り続けるため、康定と同じく狙いから外す。
    if (u.type === 'busho') u.noTarget = true;
  }
  for (const u of F.hojo.units) if (u.type === 'busho') sit(u);
}

// 時が飛ぶ所：夜討ちの残りの北条勢は城の中へ引き揚げた（本丸の当主と旗本は残す）
function clearFoes(rt) {
  const keep = new Set(rt.flags.hojo ? rt.flags.hojo.units : []);
  for (const u of rt.army.units.slice()) if (u.team === 1 && !u.gone && !keep.has(u)) rt.army.despawn(u);
}

// 川を渡る足の水しぶき。共通の粒の固定枠を使い、兵ごとの歩幅だけを覚える。
function riverFeet(rt) {
  const F = rt.flags, W = rt.world;
  if (rt.t < (F.riverFootAt || 0)) return;
  F.riverFootAt = rt.t + 0.12;
  let emitted = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.mounted || distToPolyline(u.pos.x, u.pos.z, SANNOGAWA) > 5) { u.odawaraFootX = undefined; continue; }
    const moved = u.odawaraFootX === undefined ? 0 : Math.hypot(u.pos.x - u.odawaraFootX, u.pos.z - u.odawaraFootZ);
    u.odawaraFootX = u.pos.x; u.odawaraFootZ = u.pos.z;
    if (moved > 2 || W.waterFootDepthAt(u.pos.x, u.pos.z, u.pos.y) < 0.05) { u.odawaraStride = 0; continue; }
    u.odawaraStride = (u.odawaraStride || 0) + moved;
    if (u.odawaraStride < 0.6 || emitted >= 2) continue;
    u.odawaraStride %= 0.6;
    W.spray(u.pos.x, u.pos.z, 3); emitted++;
  }
}
const t12_odawara = {
  // 12/19 05:40 UTC クラウド小田原の持ち主（act bot 0418 の★★「兵が戦場の外に出た」61回・184秒 味方の侍 (230,53)＝布陣の表のどの陣とも合わない）：
  //   前を埋める新手は見えない所 q に生まれて持ち場 p を anchor に持つので、端の群れ・陣へ移す時に「群れ＋(q−p)」へずれて東の端の外に立っていた（伏見・道明寺と同じ元）。
  //   このコマに出た兵の真ん中から測る共通の直し（spawn_hide.js f11Edge）をこの戦でも入れる（?f11edge=0 で前）
  f11Edge: true,
  realCap: IMAC_TOUCH ? 250 : 250 + fujinRealN('t12_odawara'),   // 11/19 iMac army-10（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す。携帯は今まで
  noPursuit: true,   // 11/18 iMac の検品：囲む・攻め上る戦（開城・落城）なのに「〜、追撃」の知らせが出た。城攻めの戦（太田・千石堀・小谷）と同じく追撃の知らせを出さない
  lethal: true,   // 命懸けの戦場（lethal.js。先取り 11/9 豊臣B）
  victoryTitle: '小田原城、開城',
  victoryCaption: '北条氏直が降伏',
  spawn: { x: II_JIN.x + 2, z: II_JIN.z + 4, heading: -Math.PI / 2 },
  marchIn: { road: [[166, -14], [166, -50], [166, -80]], facing: -1.846 },   // 11/20 K474：始めを北へ七十歩ずらし、道を南へ下って入る（敵の陣は西）
  noWake: true,
  introText: '二十万の豊臣勢が小田原城を囲む。雨の夜、井伊直政の手に加わり、山王川を渡って篠曲輪を攻めよ。',   // 11/17 クラウド k365-26：始めの説明（誰が・どこで・なぜ・自分の役目）
  minutes: 17,
  // 11/9 軍勢の厚み（docs/army_depth_howto.md）：囲みの陣立て。どちらの備も自分からは出ない（hold。秀吉の「城は攻めるな」）。
  //   東の酒匂川の側は徳川勢の備が層をなし、総構えの内は北条の備が口ごとに固める。本物の隊は bind で結ぶ（描かず、本物から読む）
  depth: {
    A: { name: '豊臣', facing: -Math.PI / 2, honjin: { x: IE_JIN.x, z: IE_JIN.z }, mpu: 8, formation: '包囲', terrain: 'plain', flag: 'tokugawa', armor: 0x1f1e1c, openAt: 9999, attrition: 0,
      sonae: [
        { id: 'ii', layer: 'sakite', wing: 'center', men: 3000, taisho: '井伊直政', flag: 'ii', bind: (rt) => rt.flags.ii, hold: true },
        { id: 'yasu', layer: 'ichi', wing: 'right', men: 1500, taisho: '松平康頼', bind: (rt) => rt.flags.yasu, hold: true },
        { id: 'honda', layer: 'ichi', wing: 'left', men: 3000, taisho: '本多忠勝', flag: 'honda', at: { x: 150, z: -186 }, hold: true },
        { id: 'toku2', layer: 'ni', wing: 'right', men: 4000, taisho: '', at: { x: 178, z: -118 }, hold: true },
        { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 18500, taisho: '徳川家康', bind: (rt) => rt.flags.ieyasu, hold: true },
      ] },
    B: { name: '北条', facing: Math.PI / 2, honjin: { x: CASTLE.x, z: CASTLE.z }, mpu: 8, formation: '方円', terrain: 'castle', flag: 'hojo', armor: 0x2e2a24, openAt: 9999, attrition: 0,
      sonae: [
        { id: 'sanno', layer: 'ichi', wing: 'center', men: 3000, taisho: '', at: { x: SANNO_IN.x - 10, z: SANNO_IN.z }, hold: true },
        { id: 'kita', layer: 'ichi', wing: 'left', men: 4000, taisho: '', at: { x: 74, z: -160 }, hold: true },
        // 11/18 20:40 UTC クラウド小田原の持ち主：act bot 246秒 この備8人が (66,-15)・(65,-41) で hold のまま重なり6組（散らしの四秒後に戻る）。
        //   持ち場 (66,-40) が町家の並び（townBlocks は塀と同じく通れない）の中で、並びの席が家に入り、押し出された兵が一点に寄っていた。東西の通り（z -48）の上へ
        { id: 'umi', layer: 'ni', wing: 'right', men: 3000, taisho: '', at: { x: 66, z: -47.8 }, hold: true },
        { id: 'hon', layer: 'hatamoto', wing: 'center', men: 16000, taisho: '北条氏直', bind: (rt) => rt.flags.hojo, hold: true },
      ] },
    honjinView: { A: false, B: false },   // 陣幕と本丸は戦のファイルが作る
  },
  // 包囲と開城は刻限で失敗する任務ではない。各段の行動を終えるまで待つ。
  pacingWait: () => true,
  // 城の出現を見届ける間の操作のない時間を、次の戦闘開始時の任務放棄と誤認させない。
  // 各段は requiredStep で本人の到着・防衛を確認する。
  k780off: true,
  noFrontFill: true,         // 見える兵は全部本物（奥の軽い乱戦を置かない。11/3 p100）
  kumiLead: false,           // 行き先の印は今の目標の金の▼一つだけ（kaito AV15）
  noGoalCount: true,
  // 全件で画面を埋めず、今の目標から五件を順番どおりに並べる。
  goalsVisibleRows: 5,
  goalCountLabel: '退けた',   // 討死だけでなく退いた敵も数える。数字だけの札にしない。
  goalSignNameOnly: true,
  noLeaderFollow: true,
  // 雨の夜討ちの弓・雨覆いの鉄砲と、狭い出丸の徒歩の守りを共通の兵種補充で替えない。
  keepMix: true,
  // 白い旗のピンは出さない（kaito AV15・⑧）。12/29 K1756-113：行き先の▼は全戦でやめた（K1380）のに、ここでピンの元まで切ったままだったので、
  //   地面の矢印も出ず、始めから行き先が画面に一つも無かった（印の通りに歩く試し 601秒 印 0）。定義を置かず、共通の道（任務の印から矢印）に任せる。?k1756b=0 で前
  //   歩く段で着いた後に段の敵が残る間（堀の前の番：着いたまま百九十秒、行き先も相手も示されなかった）は、七十 m 内の一番近い相手を指す
  missionPinFallback: K1756B,
  missionPin: !K1756B ? () => null : (rt) => {
    const D = rt.flags.dp, C = D?.on ? D.cur : null, P = rt.player?.u?.pos;
    if (!P || rt.over || C?.s?.kind !== 'move' || !C.arr || !C.groups?.length) return undefined;
    let best = null, bd = 70;
    for (const g of C.groups) if (g && !g.routed) for (const u of g.units) {
      if (!u.alive || u.fleeing || u.gone || u.dying) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; best = u; }
    }
    return best ? { x: best.pos.x, z: best.pos.z, unit: best, enemy: true, r: 8, hide: 0 } : undefined;
  },
  introMapPlaces: hojin.places(),   // 開戦前の地図に囲みの大名の名
  world: {
    // 11/18 17:20 JST クラウド小田原の持ち主：act bot「無傷で38人」。描かずの数え＝本人を狙う敵の振りは本人の突きで崩され（stagger）、枠を待つ者は正面に並ぶだけ。
    //   有岡と同じく、順を待つ者の三人に一人を脇へ回し（flankWaiters）、振りかぶりの間も本人へ向き直らせる（closeCombatAssist）。
    flankWaiters: true,
    closeCombatAssist: true,
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    namedKacchu: { ...TOYO_MAEDA_KACCHU, ...TOYO_GAMO_KACCHU },
    // 昼の包囲中と味方の打って出では、近い主人公にも撃ち止めの下知を守る。
    strictFireOrders: true,
    // 夜の篠曲輪で、倒れた兵から外れた陣笠が黒い皿のように散らばって見えた（critic60 小田原 29）。この戦は笠を落とさない
    hatDropRate: 0,
    // 東の端の陣も、旗本の後列まで戦場の内に収めて出す（全戦の通し確認）。
    keepSpawnInside: true,
    // 12/12 11:30 UTC クラウド小田原の持ち主（K582）：段の寄せ（堀の前の北条の番・篠曲輪から打って出た北条勢ほか）が出たその一コマに、
    //   崩れた手を助ける共通の仕組み（army_relief.js send）に拾われ、堀の前 (125,-76) から北の (106,-50) へ持ち場を替えられていた（描かずの照らし _odawara_spawnprobe.mjs 87秒）。
    //   遅い流し（act bot --mobile）では城の内 (65,-128) へ送られて塀に掛かり二十秒動かない。今の段の敵の組は加勢・前線の濃さで動かさない（段が持ち場を決める）
    // 12/12 13:55 UTC クラウド小田原の持ち主：段が済んだ後の残り（堀の前の北条の番）も城の内 (64,-128) へ送られ、行き先 (88,-108) へ二十秒動かなかった（act bot --mobile 246秒）。
    //   段の寄せの名の組は、段が済んだ後も加勢で動かさない（退きは段のファイルが決める）
    frontlineDensity: { canSend: (rt, g) => !(g.team === 1 && (rt.flags.dp?.cur?.groups?.includes(g) || /^篠曲輪の(侍|二番手|三番手)$|^篠曲輪から打って出た北条勢$|^堀の前の北条の番$/.test(g.name || ''))) },
    seed: 1590,
    battleViewDistance: 110,
    // K146：昼は晴れた空気で、総構えの向こうの囲みの陣の帯（西の宇喜多・北の秀次の幟）まで霞に消さない。夜の闇・兵を描く遠さ・敵の見通しは同じ
    clearAir: true,
    landmarkViewFar: 280,   // K146：カメラの奥（既定 150m）で、総構えの向こうの囲みの陣の帯と石垣山を切らない。草木と兵を描く遠さは増やさない
    // 六月二十二日の夜半の雨（梅雨）：夜の暗さと雨。前は 'storm'（昼の曇り）だけで、雨も降らず昼の明るさだった
    time: 'night',
    nightLift: 3.6,
    nightFogFar: 110,
    unitNightScale: 0.8,   // 雨の夜も赤備えと北条の黒の色を残す（11/8 critic60 小田原 5：0.4 では兵が色の無い黒い影のマネキンに見えた。兵の補光を倍に）
    nightLight: { cover: 0.95, cloud: 0, top: 0x0e1218, sky: 0x1c232c, fog: 0x262d36 },   // 雲に覆われ、月も星も見えない
    wetStart: 0.7,
    noGroundArrows: true,   // 水中の川床へ矢を立てない。人や塀に刺さった矢は残す
    moveWay: shinoWay,      // 篠曲輪の堀の内と外は木戸の前の切れ目を通る
    paths: [[[II_JIN.x + 20, II_JIN.z], [II_JIN.x, II_JIN.z + 2], [KIDO_F.x + 4, KIDO_F.z], [KIDO.x, KIDO.z], [SHINO_C.x, SHINO_C.z], [SANNO.x, SANNO.z], [SANNO_IN.x, SANNO_IN.z], [74, -80], [60, -98], [KGATE.x, KGATE.z]],
      [[II_JIN.x, II_JIN.z], [IE_JIN.x, IE_JIN.z]],
      // 開城の後列も門内から土橋を通す。縦隊の道筋の判定で本丸の坂を避け続けないようにする。
      [[KGATE.x, KGATE.z - 23], [KGATE.x, KGATE.z + 16]]],
    // 12/09 クラウドか K834：地形・色・平らにする所・木の濃さの式は広げる前の物差しのまま書き、広げた所（x < −60・z > 50）は写し（OB）で
    //   読み戻して伸ばす（総構え・城下・篠曲輪・東の陣は箱の内なので前のまま）。地面の広さと動ける端も広げる（OB_WORLD）
    ...OB_WORLD,
    height: OB.k > 1 ? (x, z) => height(OB.ux(x), OB.uz(z)) : height,
    tint(x, z, h, c) {
      x = OB.ux(x); z = OB.uz(z);
      // 海と浜
      const cz = coastZ0(x);
      if (z > cz - 4) { const k = clamp01((z - cz + 4) / 6); c.setRGB(c.r * (1 - k) + 0.16 * k, c.g * (1 - k) + 0.24 * k, c.b * (1 - k) + 0.28 * k); return; }
      if (z > cz - 12) { const k = 0.6; c.setRGB(c.r * (1 - k) + 0.55 * k, c.g * (1 - k) + 0.5 * k, c.b * (1 - k) + 0.4 * k); return; }
      // 土塁の土と堀の泥（西と東の総構え・篠曲輪の縁）
      const ds = Math.min(distToPolyline(x, z, SOGAMAE), distToPolyline(x, z, SOGAMAE_E), Math.abs(rectD(SHINO, x, z) + 1));
      const dm = Math.min(distToPolyline(x, z, MOAT), distToPolyline(x, z, MOAT_E));
      if (ds < 4.5) c.setRGB(c.r * 0.7 + 0.12, c.g * 0.68 + 0.09, c.b * 0.6 + 0.05);
      else if (dm < 3.6) c.setRGB(c.r * 0.45 + 0.08, c.g * 0.48 + 0.09, c.b * 0.45 + 0.07);
      // 早川と山王川の河原
      if (distToPolyline(x, z, HAYAKAWA0) < 6 || distToPolyline(x, z, SANNOGAWA) < 4.5) c.setRGB(c.r * 0.5 + 0.25, c.g * 0.5 + 0.24, c.b * 0.5 + 0.21);
      if (h > 8) c.setRGB(c.r * 0.84, c.g * 0.93, c.b * 0.82);
    },
    clear(x, z) { x = OB.ux(x); z = OB.uz(z); return (x > -130 && x < 40 && z > -120 && z < 30) || (x > -92 && x < -36 && z > 76 && z < 125) || rectD(HON, x, z) < 7 || (x > 40 && x < 178 && z > -176 && z < -20); },
    // K1756-113 12/30 クラウド aimi（文句「胸まで水に入って川をまっすぐ渡る」「前へ進めない所」）：本人は二つの川を毎戦 五〜九回 渡るのに、深さ 0.9〜1.0m で、歩ける深さの限り 0.85 も超えていた。膝上の浅瀬にする。?k1756odm=0 で前
    streams: [{ pts: HAYAKAWA, w: 5, depth: K1756ODM ? 0.6 : 1.0 }, { pts: HON_HORI, w: 2.2, depth: 1.6, still: true, levelAt: () => honMoatGround() - 0.35 }, { pts: SANNOGAWA, w: 4.4, depth: K1756ODM ? 0.6 : 1.1 },
      ...SHINO_HORI.map((pts) => ({ pts, w: 2.4, depth: 1.2, still: true })),
      // 総構えの水堀。山王口と早川口の土橋には水を張らない。
      ...[ [...MOAT_E.slice(0, 4), [100, -65]], [[100, -59], ...MOAT_E.slice(4)],
        [...MOAT.slice(0, 5), [-36.6286, -27]], [[-37.6571, -33], ...MOAT.slice(5)]
      ].map((pts) => ({ pts, w: 2.4, depth: 1.6, still: true }))   // still：水堀は流れない静かな水面（world_water.js）
      // 通し確認の堀の浮いた板：水際を岸の土へ沈め、浅瀬の模様で縁をなじませる。
      // 水位・深さ・土橋の切れ目は保ち、既存の水面だけを細分する。
    ].map((st) => ({ ...st, buryBanks: true, softBanks: true })),
    trees: 380,
    tufts: 3600,
    // 石垣山の曲輪と北の面（小田原から見える側）は clear で伐られた後にする（伐る前の林は ichiyajo の杉）
    treeDensity: (x, z) => (x = OB.ux(x), z = OB.uz(z), (z > coastZ0(x) - 8 || kakoi.clearAt(x, z) ? 0 : Math.hypot(x - ISHI0.x, z - ISHI0.z) < 55 ? 0.9 : x < -130 || z < -150 ? 0.8 : 0.15)),
    groves: [{ ...OB.fw(-150, -80), r: 16 * OB.k, n: 22 }, { ...OB.fw(-60, 70), r: 12 * OB.k, n: 16 }, { ...OB.fw(ISHI0.x + 30, ISHI0.z + 10), r: 14 * OB.k, n: 18 }],
    // 北条方は総構えの内へ、豊臣方は東の端へ逃げ切る
    fleeOut: (x, z, team) => (team === 1 ? x < SANNO.x - 10 : x > 176),
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    const W = rt.world, F = rt.flags;
    F.ek = 0; F.ak = 0; F.ending = false; F.day = 0; F.keisen = 100;   // 北条の継戦の見込み（画面には出さない。支城・石垣山・伊達・評定で下がる）
    shSide(!!rt.def?.sideFlip);   // K661：元の戦は側を入れ替えない（豊臣 0・北条 1）
    yield 1; yield* toyoForcesK(rt);
    // 11/28 クラウド小田原の持ち主（K582 の act bot・874×402・465秒の囲み）：中央の青い札（.cc.blue）が右上の地図 #jk-map に重なった。桶狭間と同じく、この戦では青い札を出さない（戦の名で絞るので離れれば戻る）
    yield 1; if (!document.getElementById('t12-cc-style')) { const st = document.createElement('style'); st.id = 't12-cc-style'; st.textContent = 'html:root body #hud:has(#h-prog[data-battle="t12_odawara"]) #center-call .cc.blue { display:none !important; }'; yield 1; document.head.appendChild(st); }
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: II_JIN.x + 2, z: II_JIN.z + 10 }, -Math.PI / 2, [{ kind: 'spear', n: Math.min(n, 16) }]);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; yield* campsK(rt);
    yield* ODAWARA_FIELD.castle(rt);   // K651：総構え・城下・塀・石垣山の一夜城・海の船・囲みの陣（戦場を建てる所。北条編 h10 も同じ物を呼ぶ）
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; shinoGuard(rt);
    yield 1; sogamaeGuard(rt);
    yield 1; yield* seatsK(rt);

    // 11/8 15分の構成：始めは六月の初めの昼（陣を回る段）。六月二十二日の雨の夜は sortie.js の night の段で
    yield 1; rt.world.setTime('day', true);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.world.setRainTarget(0); rt.world.rainLevel = 0;
    if (W.mountains) W.mountains.visible = true;
    F.day = -1;
    this.shinoArm(rt, false);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.setPhase('brief');
    rt.obj('main', '囲みを保ち、小田原城を開かせる', 'main');   // 戦の全体の目当て（段ごとの行き先は depth の 'dp'。前は一つ目の段の字が最後まで残った）
    // 戦の前（使番が石垣山の殿下の下知を伝える。秀吉はここにいない）
    yield 1; rt.say('使番', `${nm(rt)}殿は井伊直政殿の手に加われ。家康殿の本陣へ下知を受けに参られよ`, 4.5);
    rt.after(5, () => rt.say('井伊直政', '天正十八年の夏。殿下の囲みは、もう二月になる', 4));
    rt.after(9.5, () => this.begin(rt));
  },

  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true;
    rt.setPhase('siege');
    sfx('taiko', 0.8);
    const friends = () => [F.mine, F.ii, F.ii2, F.yasu].filter((g) => !gone(g));
    // 段のファイル（t12_odawara/*.js）へ渡す場所と道具
    const H = F.endH = { IE_FRONT: { x: IE_JIN.x - 18, z: IE_JIN.z + 6 }, IE_WAY: { x: 146, z: -114 }, LOOKOUT: { x: 138, z: -96 }, KGATE, WATCH: { x: KGATE.x + 6, z: KGATE.z + 10 }, II_JIN, ISHI, CASTLE, SANNO_IN, KIDO_F, BANK: { x: 136, z: -78 }, RIVER_X: 131,
      FUSHIN: OB.fw(-64, 82), SCOUT_FROM: [OB.fw(-36, 56), OB.fw(-24, 74), OB.fw(-46, 50)],   // 12/09 K834：広げた戦場の所
      MAEDA_JIN: { x: 142, z: -150 }, UJINORI: { x: 152, z: -170 }, UESUGI_JIN: { x: 150, z: -134 }, BEACH: { x: 150, z: -58 }, IE_VIEW: { x: 140, z: -100 },
      // 12/24 18:15 UTC クラウド小田原の一時間の持ち主（K582）：act bot 1805 の POSLOG で石垣山の物見が一組一人（t1・普請場の百二十五m 先）。capKeep は出した時に一度で 0 に戻り、
      //   lord_retinue の swapFar（本人の百五十m より遠く映らない小さな組から一人ずつ、一人きりの将の供へ移す）が物見・浜の小勢・追っ手を一人まで抜いていた。
      //   筋書きで本人が討つ組（_odaKeep）は出た後も capKeep を立てたままにして抜かせない（数は書いた通り）。?k1224sw=0 で前
      keep: (rt2) => { if (typeof location !== 'undefined' && /[?&]k1224sw=0(&|$)/.test(location.search)) return; for (const g of rt2.army.groups) if (g._odaKeep && !g.capKeep && g.units.length) g.capKeep = 1; },
      HOJO, TOYO, dress, clearFoes, warp: (rt2, x, z, h, label, opts) => warpTo(rt2, x, z, h, label, opts), shinoArm: (rt2, on) => this.shinoArm(rt2, on),
      // 開城の段（kaijo.js）：塀を挟む時は、官兵衛が通った木戸・辻のうち見通せる一番先を示す
      // 12/25 04:35 UTC クラウド小田原の一時間の持ち主（K582）：act bot 0420 の一戦目、評定の段（628秒〜）に本人が篠曲輪の内 (116,-61) に六百秒残り 1260秒の時切れ（井伊の陣へ最も寄れて五十六m）。
      //   曲輪の内から陣への真っ直ぐは木戸の南の土塁（壁の測りに掛からない）。曲輪の内にいる間は木戸の前を示す（岸へ退く段の 04:25 の箱と同じ・陣が東の時だけ・?k1225bs=0 で前）
      // 12/25 07:20 UTC クラウド小田原の一時間の持ち主（K582）：act bot 0704 の一戦目、評定の段 599秒に印「井伊の陣」に着いて六秒なにも起きない＝本人が経由の点（ENVOY）に立つと、
      //   その点から陣が壁越しのままなら同じ点を選び直し、印が足元から動かなかった。四m 内の経由の点（着いた点）は選ばない（?k1225wy=0 で前）
      wayTo: (rt2, p, q) => { if (q.x > KIDO_F.x && p.x > 102 && p.x < KIDO_F.x - 3.5 && Math.abs(p.z - KIDO_F.z) < 16 && !(typeof location !== 'undefined' && /[?&]k1225bs=0(&|$)/.test(location.search))) return KIDO_OUT;   // 04:45：木戸の前（四m 先）では着いたと見て立ち止まった（act bot 0432）→木戸を抜けた六m 先
        const wb = (a2, b2) => crossesWall(a2, b2) || rt2.army.wallBetween(a2, -1, b2); if (!wb(p, q)) return q; let best = q, bs = 1e9; const wyS = typeof location !== 'undefined' && /[?&]k1225wy=0(&|$)/.test(location.search); for (const c of ENVOY) if ((wyS || Math.hypot(c.x - p.x, c.z - p.z) > 4) && !wb(p, c)) { const sc = Math.hypot(c.x - p.x, c.z - p.z) + Math.hypot(c.x - q.x, c.z - q.z) * (wb(c, q) ? 3 : 1); if (sc < bs) { bs = sc; best = c; } } return best; } };
    depthStart(rt, { faction: 'hojo', flag: 'hojo', armor: HOJO.armor, friends, look: (list) => dress(list, HOJO), scale: 1.4, mass: 0, backing: false, fixedSpawn: true, dmg: 0.6, botSteer: shinoSteer,
      // 12/20 04:50 UTC クラウド小田原の一時間の持ち主（K582・12/20 02:10 の [未] の①）：打って出の組（篠曲輪の侍・二番手・三番手）は木戸の内で本人に見えると、
      //   共通の隠し（spawn_hide）で西の端の陣 (-190,-150)（本人から三百m）へ移され、百秒歩く間に間引かれて段の間だれも来なかった（照らし七本のうち三本）。
      //   木戸から打って出るのが筋なので、木戸の内から曲輪の奥へ向かって今の画面に映らない一番手前の所に組み、その場に出す（popOk＝foeBorn）。どこも映るなら曲輪の奥 (52,-78)。?k1220sb=0 で前
      ...(K1220SB_OFF ? {} : { foeBorn: (rt2, from, spec) => sortieBorn(rt2, from, spec) }) }, [
      jinmawari.step(H),
      // 11/10 指示書（docs/odawara_spec_1109.md 2:30〜5:00）：総構えへ近づき、正面からは無理だと自分で確かめる（昼。城内へは入らない）
      DP.move({ to: KIDO_F, obj: '北条方の防御線を確かめよ。山王川を渡り、総構えの堀の前まで寄せよ', label: '総構えの堀', r: 7, max: 90, noCheck: !K1225QD_OFF,
        say: [['井伊直政', '殿下は城を攻めるなと仰せじゃ。されど堀と土塁を、この目で確かめて参れ'], ['足軽', '土塁の上に鉄砲が並んでおる……']],
        // 12/12 クラウド小田原の持ち主：天王寺の関所 62点（堀へ寄せる段は斬り合い0・敵の見える数が薄い）。指示書 2:30〜5:00「北条は強い・堀の前で豊臣兵が止まる」に合わせ、
        //   堀と山王川の間に出ている北条の番（足軽・鉄砲・侍のまとまった一組）が寄せる手を迎え撃つ。木戸の口を塞がないよう木戸の南の堀際から出し、本人が堀の五十五m に入った所で出る（三十m では着くまで間に合わず斬り合い0）
        ambush: { d: 55, say: ['手勢の侍', '土塁と櫓から一斉に撃って来る！　伏せよ！'],
          foes: () => [{ name: '堀の前の北条の番', from: { x: 125, z: -76 }, noGuard: true, width: 7, dmg: 0.3, say: ['井伊の足軽', '堀の前に北条の番が出ておる！　槍を揃えよ！'],
            // 12/12 13:40 UTC クラウド小田原の持ち主：act bot --mobile 二本に一本、走って疲れた（気力41）まま番に囲まれ 98〜100秒の二秒で三打（33ずつ）を受けて倒れた＝打ちを 0.45→0.3（数は同じ）
            // 鉄砲は入れない（土塁の上の鉄砲 sogamaeFire に加えて十m の一発で命の三割＝act bot が 107秒で倒れた）。槍の番だけ
            list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 13 }] }] } }),
      sortieKey(allyHold(DP.fight({ at: KIDO_F, title: '北条勢が打って出た', sub: '篠曲輪の木戸から', obj: '木戸から打って出た北条勢を、堀の前で押し返せ。城内へは入るな',
        say: [['井伊直政', '返せ！　ただし木戸へは入るな。深入りすれば、総構えの鉄砲の的じゃ']],
        // 11/18 クラウド小田原の持ち主：斬り合いが薄い（12分で討ち取り7・sortie.js は段の並びに入っておらず効いていなかった）→ この段を厚くする。
        //   一番手を侍4・足軽14に、二番手は本人へ打ち掛かる（hunt）、三番手を木戸から。打ちは 0.45→0.55。
        // 11/18 14:30 JST クラウド小田原の持ち主：act bot 3戦とも「無傷で20〜27人」（受けた傷の記録が空）。描かずの数え＝本人の三m内に敵が居た二百四十秒のうち
        //   打ち掛かったのは六度だけ（足軽の槍は本人の槍の正面で柄を叩かれて止まる）。侍（刀）を増やし、三番手も本人へ打ち掛からせる。総数は同じ。
        //   弓は入れない（曲輪の内に留まって撃ち、act bot が曲輪の中へ誘い込まれて浜の段で千秒止まった・11/18 01:04 の二本目）
        // 11/18 17:35 JST クラウド小田原の持ち主：描かずの数え＝本人の四m内の北条勢の半ばが味方を狙い、本人への振りは二本で三度・一本で零。一番手の侍だけ本人へ向ける（足軽は井伊の槍と組む）。
        // 11/19 02:30 UTC クラウド小田原の持ち主：前の持ち主が直した sortie.js は並びに入っておらず効いていなかった。打って出の三つの手は共通の決まり（guardSpawn）で
        //   見えない町の奥へずらされ、木戸まで歩く間に四十六秒だれも討たれない（act bot 140秒 idleObj）。木戸から打って出る形なので曲輪の内から出す（noGuard）
        // 12/05 21:15 UTC クラウド小田原の持ち主：act bot「54人を無傷・歯ごたえがない」（この段で33人）。描かずの数え（_odawara_hurt.mjs）＝この段の六十秒で
        //   本人の受けた傷は五十五・命の底は八十六。指示書「北条は強い（弱兵に描かない）」→侍の組（篠曲輪の侍・二番手の侍大将の組）の打ちを 0.55→0.72（足軽は据え置き）
        // 12/23 09:50 UTC クラウド小田原の一時間の持ち主（K582・05:40 の残り「篠曲輪の侍 6→2」）：寄せは表の順に上限の空きを取るので、足軽の北条勢（12）が先に空きを使い、
        //   本人へ打ち掛かる侍（hunt）が二人で出ていた。侍を先に立てる（数・強さは同じ・?k1223sam=0 で前の順）
        foes: () => { const a = [{ name: '篠曲輪から打って出た北条勢', from: { x: SHINO_C.x + 2, z: SHINO_C.z }, noGuard: true, width: 7, dmg: 0.55, list: [{ type: 'ashigaru', n: 12 }] },
          { name: '篠曲輪の侍', from: { x: SHINO_C.x + 2, z: SHINO_C.z + 1.5 }, noGuard: true, width: 4, dmg: 0.72, hunt: true, list: [{ type: 'samurai', n: 6 }] }]; return K1223SAM0 ? a : [a[1], a[0]]; },
        later: [{ t: 22, whenClear: true, foes: () => [{ name: '篠曲輪の二番手', from: { x: SHINO_C.x, z: SHINO_C.z + 3 }, noGuard: true, width: 6, dmg: 0.72, hunt: true, list: [{ type: 'busho', n: 1, o: { name: '篠曲輪の侍大将', hat: 'kabuto_m' } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 8 }] }], say: ['井伊の足軽', '兜の侍大将が出て来た！　お頭を狙うておる！'] },   // 11/19 02:30 UTC クラウド小田原の持ち主：act bot「名のある将 本人0」「もっと強い奴と斬り合いたい」・受けた傷 侍0 →二番手に本人を狙う侍大将を一人（名は推さず役目で）
          { t: 45, foes: () => [{ name: '篠曲輪の三番手', from: { x: SHINO_C.x + 1, z: SHINO_C.z - 3 }, noGuard: true, width: 6, dmg: 0.55, hunt: true, list: [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 9 }] }], say: ['井伊の足軽', '三番手じゃ！　まだ出て来る！'] }],
        // 12/12 10:55 UTC クラウド小田原の一時間の持ち主：描かずの通し（PC）で一番手を討った後 144→149秒、二番手の後 160→170秒、次の組を待つ空きがあった。先の組が皆崩れたら刻を待たずに二番手を出す（whenClear・手取川と同じ。三番手にも付けると二番手と同じコマに出て三つの波が二つになったので、三番手は刻のまま）
        // 11/19 cloud-21（小田原の持ち主）：allyHold で残る北条勢が堀際・木戸の内に掛かり、三番手の後に四十五秒動きの無い間ができた（act bot 139・148秒・段が99→177秒）。刻限を150→105秒に（三番手45秒＋六十秒）
        max: 105, noRefill: true, reward: '打って出た北条勢を返した', onEnd: (rt2) => rt2.player.treatWounds(0.3) }))),
      bankRetreat(DP.move({ to: H.BANK, obj: '前衛を退かせろ。山王川の東の岸まで退け', label: '山王川の岸', r: 24, max: 80, noCheck: !K1225QD_OFF,
        say: [['使番', '深入りするな！　殿下の下知じゃ。岸まで退け！'], ['手勢の侍', 'あの堀と土塁……正面から攻めれば、何千と死ぬ'], ['井伊直政', 'それゆえの囲みよ。城は攻めずに、心を折る']] })),
      shijo.step(H),
      junkai.step(H),
      // 六月二十四日の巡回の後なので、四月へ時を戻さず、普請の歩みを報告する。
      DP.rest({ dur: 13, heal: 0, fn: (rt2) => {
        // 共通の休息は印を消すので、経過を聞く間も次の行き先を示す。
        // 11/28 20:15 UTC クラウド小田原の持ち主：中学生 bot（携帯）2戦とも 369秒の「石垣山の普請場」の印へ百八十秒で四十一m より寄れず
        //   （普請場への直線は総構えの南の土塁に当たる）。次の段で実際に歩く浜の道の一つ目を示す
        rt2.marker('dp', FUSHIN_COAST[0], '浜沿いの道', { h: 3 });
        rt2.banner('石垣山普請の歩み', '四月、笠懸山の林の中で普請を始めた');
        rt2.after(4.3, () => rt2.banner('石垣山普請の歩み', '五月、林に隠れて石垣を積んだ'), true);
        rt2.after(8.6, () => rt2.banner('石垣山普請の歩み', '六月、櫓と白壁、陣幕が揃った'), true);
      }, say: [['普請の奉行', '小田原の側の林は残せ。城の中から見えてはならぬ', 4], ['普請の奉行', '人足四万、八十日。……あと一晩で仕上げる', 4]] }),
      fushinRoad(H),
      ishigakiSt.step(H),
      fushinRoad(H, true),
      // ⑥ 六月二十六日：井伊の陣から石垣山の城を見届ける。
      // 11/6 kaito 二4：前は 12 秒で過ぎ、城が写らなかった（陣から石垣山は約三百 = 実の二・四km で、全戦で描く遠さ 150 の外だった）。
      //   場面を長くし、城は視点から同じ向き・同じ見かけの大きさのまま百の内へ縮めて置く（update の ichiyaView）
      castleReveal(DP.rest({ dur: 26, banner: ['六月二十六日', '石垣山の林が伐られ、山の上に白い城が現れた'],
        fn: (rt2) => {
          rt2.flags.day = 1; rt2.world.setTime('morning', true); rt2.world.setRainTarget(0); rt2.world.rainLevel = 0;   // 雨は上がり、土だけ湿る
          if (rt2.world.mountains) rt2.world.mountains.visible = true;
          const I = rt2.flags.ichiya; if (I) { I.castle.visible = true; I.wood.visible = false; }
          // 南西の山の上の城へ行き先の印を立てる（カメラは勝手に回さない。印と目標で振り向かせる）
          // 前の段で南の浜を回り、井伊の陣へ歩いて戻っている。
          const atCamp = () => Math.hypot(rt2.player.u.pos.x - II_JIN.x, rt2.player.u.pos.z - II_JIN.z) < 28;   // 11/19 cloud-21：中学生 bot が陣の二十一m で止まり、城を見届ける待ちが七十秒の打ち切りまで延びた。二十八mで陣に着いた事にする
          rt2.marker('dp', () => atCamp() ? { x: ISHI.x - 4, z: ISHI.z, y: rt2.world.heightAt(ISHI.x - 4, ISHI.z) + 21 } : II_JIN,
            () => atCamp() ? '石垣山の城' : '井伊の陣', { h: 3 });
          sfx('horagai', 0.7);
          rt2.flags.keisen = Math.max(0, (rt2.flags.keisen ?? 100) - 25);
          // 伊達政宗の参陣：北から新しい旗の列がまた豊臣方へ（戦わせない。遠くに見せるだけ）
          rt2.after(12, () => {
            const g = allyGroup(rt2, { faction: 'oda', name: '伊達の列', anchor: { x: 160, z: -172 }, facing: Math.PI * 0.75, width: 3, formation: 'column', aggro: 0, noRout: true, noAI: true, fullStrength: true,
              order: 'move', dest: { x: 146, z: -166 }, speed: 2 },   // 11/16 iMac：前は戦場の端（176）の外 (172,-226)→(176,-176) を歩き、外に出た兵と数えられた（act bot 717秒 8回）。南の端から内へ
            dress([{ type: 'busho', n: 1, o: { name: '伊達政宗', hat: 'kabuto_m', horse: true, invuln: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 10 }], { flag: 'date', armor: 0x1e1e22 }));
            g.peaceful = true; for (const u of g.units) { u.invuln = true; u.noTarget = true; }
            rt2.flags.dateCol = g;
          });
        },
        say: [['北条の兵（土塁の上）', '山の上に城が……！　一夜で、城が建ったぞ！'], ['手勢の侍', '昨日まで林だった所に、石垣と白壁と、殿下の旗……'], ['井伊直政', '北条の者は、戦わずに見せつけられた。……もう逃げ道は無い'],
          ['使番', '奥州の伊達政宗殿の勢、なお続々と着到！　北の道を来られる'], ['手勢の侍', 'まだ増えるのか……東北の果てまで、殿下に従うたか'], ['使番', '海は九鬼殿の船が塞いだ。陸も海も、囲みは閉じた']] })),
      // 11/18 クラウド小田原の持ち主：斬り合いが木戸の前の一度（六十秒ほど）しかなく「斬り合う相手が少なくて退屈」（act bot 4本とも）。
      //   作ってあったが並びに入っていなかった「城の心が折れる」段（kuzure.js：逃げて来る北条の兵と、追って出た城の追っ手を山王川の岸で討つ）を、城が現れた朝の後に置く
      kuzure.step(H),
      hyojo.step(H),
      // ⑦ 七月の初め：時が飛ぶ。官兵衛が井伊の陣に来て、主人公と城へ歩く
      //   官兵衛（孝高）は六月二十四日から滝川雄利と開城を説き、肩衣・袴で刀を帯びずに城へ入って氏政・氏直に会った（黒田家譜）。日は伝わらないので「七月の初め」。開城の申し出は七月五日
      DP.rest({ dur: 5, heal: 1, banner: ['七月の初め', '井伊の陣へ黒田官兵衛が来た'],
        fn: (rt2) => {
          const F2 = rt2.flags; F2.day = 2; rt2.world.setTime('day');
          // 11/19 06:40 UTC クラウド小田原の持ち主：act bot 772秒（開城の段）「突撃の号令で組の多くが逃亡」＝岸の斬り合いで崩れた組が、
          //   時が十日ほど飛んだ後も三百歩余り先を逃げ続けていた（頭は討たれ・士気0）。陣へ戻って立て直した事にし、崩れた者を本人の後ろへ集める
          { const P = rt2.player.u, hd = P.heading || 0; let i = 0;
            for (const g of rt2.squadGroups || []) { if (!g.routed && !g.units.some((u) => u.alive && u.fleeing)) continue;
              g.routed = false; g.rallied = true; g.order = 'follow'; g.focus = null; g._routAt = undefined; g.morale = Math.max(g.morale || 0, 60); g.wavered = false; g.marching = false; g.dest = null; g.path = null;
              g.anchor = { x: P.pos.x, z: P.pos.z };
              for (const u of g.units) { if (!u.alive || u.gone || u.woundOut || u.rearWound) continue;
                if (u.fleeing || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 40) { const x = P.pos.x - Math.sin(hd) * (3 + (i >> 2)) + ((i % 4) - 1.5) * 1.3, z = P.pos.z - Math.cos(hd) * (3 + (i >> 2)); i++;
                  u.pos.set(x, rt2.world.heightAt(x, z), z); u.warpedOnce = true; if (u.vel) u.vel.x = u.vel.y = u.vel.z = 0; if (u.mesh) u.mesh.position.copy(u.pos); }   // 11/19 クラウドさ：十日飛ぶ札の間の集め直し（audit の「一息で飛んだ」に数えない）
                u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; } } }
          // 使いが来るまでの五秒間も、合流する場所の印を切らさない。
          rt2.marker('dp', ENVOY[0], '井伊の陣', { h: 3 });
          clearFoes(rt2);   // 瞬時に移さない（kaito 二6）。夜討ちの残りの北条勢は城へ引き揚げた。主人公は井伊の陣のまま
          envoyArrive(rt2);
          ceasefire(rt2);   // 使いの到着の札を出す五秒間も、夜討ちの狙いと振りかぶりを残さない
        },
        say: [['使番', '黒田勘解由殿が刀を帯びず、氏直殿に城を開くよう説きに参られる', 4]] }),
      escort(),
      kaijoSt.step(H),
    ].map(requiredStep).map(quietStep).map((s0, i) => (s0.title ? s0 : { ...s0, title: `${i + 1}${s0.key ? '・' + s0.key : '・' + s0.kind}` })), (rt2) => this.win(rt2));   // 11/18 19:20 UTC クラウド小田原の持ち主：act bot の段ごとの討ち取り（playbot は段の title で分ける）が siege 一つにまとまり、斬り合いの薄い段が見えなかった
    F.dpIx = Object.fromEntries(F.dp.steps.map((s0, i) => [s0.key || i, i]));
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    // 勝ちは目標とひもづける（kaito AW4）：官兵衛が本丸の門に着いた時だけ
    if (!F.kanU || !F.kanU.alive || !F.envoyDone) return this.lose(rt, F.kanU && F.kanU.alive ? 'late' : 'dead');
    F.ending = true;
    rt.setPhase('end');
    rt.objDone('main');
    rt.award((t) => { t.main = true; t.special = { label: '小田原開城', pts: 60 }; }, '小田原城が開いた');
    sfx('horagai', 0.9);
    rt.banner('小田原城　開城', '天正十八年七月五日　氏直が城を出て降る');
    rt.player.u.invuln = true;
    // 戦の後：北条の旗が下がり、天下統一の日本地図、家康の「次は、関八州か。」（t12_odawara/tenka.js）
    tenka.ending(rt, F.endH || { IE_VIEW: { x: 140, z: -100 }, CASTLE, warp: warpTo });
    rt.finish({}, 54);
  },

  lose(rt, why = 'dead') {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.unmark('dp');
    rt.objFail('main');
    rt.tracker.main = false;
    const late = why === 'late';
    rt.banner('任務失敗', late ? '官兵衛が本丸の門に着けなかった' : '開城の使いが討たれた');
    rt.say('使番', late ? '日が暮れた。開城の話は、振り出しじゃ' : '黒田殿が討たれた……開城の話は、振り出しじゃ', 4);
    rt.finish({ failureReason: late ? '官兵衛を本丸の門まで届けられなかった' : '開城の使いの官兵衛が討たれた' }, 6);
  },

  // 11/18 クラウド小田原の持ち主（K363・k365-cloud-14「resumeSteps が無く、途中から続けるの札が出ない」）：段の流れ（b_depth）の①〜⑮の始まりから続ける。
  //   段の番号は F.dp.i（0 陣回り・1 堀へ寄せる・2 打って出・3 岸へ退く・4 支城の報・5 巡回・6 普請の歩み・7 浜の道・8 石垣山の夜・9 陣へ戻る・
  //   10 城が現れた朝・11 城の心が折れる・12 評定・13 七月の初め・14 官兵衛の使い・15 開城）。時と雨は各段の始まりが決めるので、順に流せば揃う。
  //   飛ばした段で開いた関東の図（支城の報）は閉じる。打って出の鉄砲（shinoArm）は毎コマ段の番号から決まる
  checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
  resumeSteps: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((k) => [k, function (rt) {
    const F = rt.flags;
    if (!F.begun) this.begin(rt);
    if (!F.dp?.on) return;
    if (F.kantoClose) { F.kantoClose(); F.kantoClose = null; }
    rt.scene.visible = true;
    // 開城からの再開には使者の到着記録と本人が必要。使者の段からやり直す。
    depthJump(rt, k === 15 ? 14 : k);
  }]),

  // 総構えの偵察・打って出の間は狭間から撃ち、撤退と開城の使いの道では止める。
  shinoArm(rt, on) {
    const G = rt.flags.shinoGuns;
    if (!G) return;
    G.fire = !!on;
    // 撃ち止めは下知だけで制御する（strictFireOrders）。弾を零にすると
    // 共通の兵の判断が刀へ持ち替え、再開しても鉄砲へ戻らなくなる。
    // 再開のたびに残弾を補充せず、実際に使った弾数も保つ。
  },

  // 11/21 14:20 UTC クラウド小田原の持ち主（K582）：act bot 3回とも siege の段（823秒ほど）で味方の侍が (182,-61) に出た（48〜54回）＝update の引き戻しの後に
  //   共通の刻み（布陣・加勢・新手）が端の外へ動かしていた。一コマの終わり（lateUpdate）でも同じ線で枠の内へ戻す
  lateUpdate(rt) {
    const L = (rt.world?.def?.moveLim || 176) - 5;
    for (const u of rt.army.units) { if (!u.alive || u.gone || !u.pos || u.isPlayer) continue; const x = Math.max(-L, Math.min(L, u.pos.x)), z = Math.max(-L, Math.min(L, u.pos.z)); if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; } }
  },
  update(rt, dt) {
    yoiTick(rt, dt, YOI);   // 1/01 一コマの山：陣を回る段の将の兜・立物・陣幕の絵を先に一つずつ
    const F = rt.flags;
    // 12/23 05:40 UTC クラウド小田原の一時間の持ち主（K582）：K1270 で上限が 150 になり、斬り合いの段の寄せ（打って出の北条勢・篠曲輪の侍・二番手）が units.js で上限まで削られて
    //   2〜10人で出た（描かずの照らし：討てない飾り・遠くの見張り・布陣の備で 150 が埋まり、下の間引きは上限を越えないと動かない）。斬り合いの段の間は三十人分の空きを保つ（見えない遠くの名の無い兵から・?k1223room=0 で前）
    // 12/24 07:40 UTC クラウド小田原の一時間の持ち主（K582）：陣を回る段（junkai・kind move）の浜の小勢（十人）が上限で削られ二人で出て、本人の討ち取り0（act bot 0730 の POSLOG：304秒 raid2）。この段も三十人分の空きを保つ（?k1224jk=0 で前）
    const _st = F.dp?.on ? F.dp.steps?.[F.dp.i] : null, _room = !K1223ROOM0 && (_st?.kind === 'fight' || F.dp?.steps?.[F.dp.i + 1]?.kind === 'fight' || (!K1224JK0 && _st?.key === 'junkai')) ? 30 : 0;   // 段の寄せは段の始めの一コマに立つので、一つ前の段から空ける
    tedoMemCap(rt, dt, realCapOf(rt.def) - _room);   // 11/30 stall_kick 係（K659）：見えない所で待つ名の無い兵だけ外す（携帯だけ）
    // 11/30 stall_kick 係 iMac（K659）：北条の本丸・家康の旗本・総構えの守りは討てない飾り（invuln）で共通の間引きに掛からず、98秒・190秒に 253〜267。
    //   携帯で上限を越える時だけ、誰もが本人とカメラから八十m 外の組の名の無い兵を十二人まで残して外す（将・旗は残す）
    odawaraSeatCap(rt, dt, _room ? { room: _room } : undefined);
    // 11/21 cloud-21（司令塔：豊臣編の章の通し（通しの身分）で二回とも打って出の段の92・120秒に倒れた＝篠曲輪の侍と打って出た北条勢に囲まれる）：
    //   敵は弱めず本人側で。斬り合いの段（fight）に入る時に命を九割まで息を継がせ、深手で囲まれたら近くの味方の組が本人の脇へ寄る（共通の sideGuard）
    // 11/21 22:25 UTC クラウド小田原の持ち主：act bot 632秒、道の始めの行軍の列（飾りの味方十八人・march_open.js）が段の掛け替えで「攻め」にされ、
    //   (90,-118) で一点に重なって止まる（四回）。始めの百二十秒を過ぎ、列の誰もが本人の七十m の外なら外す（佐和山・関ヶ原・真田丸と同じ手。数の札は despawn で足し戻る）
    { const mg = F.marchG, MP = rt.player?.u;
      if (mg && !F._mgOff && rt.t > 120 && MP?.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        else if (!us.some((u) => Math.hypot(u.pos.x - MP.pos.x, u.pos.z - MP.pos.z) < 70)) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
      } }
    { const D = F.dp; if (D?.on && D.i !== F._k21StepI) { F._k21StepI = D.i; const st = D.steps?.[D.i], u = rt.player.u; if (st?.kind === 'fight' && u?.alive && u.hp < u.maxHp * 0.9) u.hp = u.maxHp * 0.9; } }
    //   通しの身分で打って出の段の始め（86〜92秒）に二人に囲まれた所で四太刀続けて倒れた＝命七割五分・四m 内に二人の所から、六十m 内の組を寄せる
    sideGuard(rt, { shot: true, key: '_odSG', hp: 0.75, nearN: 1, nearR: 4, R: 60, cd: 12, max: window.__apx?.k1212sg ? undefined : 3 });   // 12/12 20:40 UTC：近い三組まで（六十m 内の備が皆一つ所へ寄って重なった・?apx k1212sg で前）   // 二度目の通しの身分では篠曲輪の侍一人に二十ずつ八太刀（108秒）→一人に打たれても寄せる
    ichiyaView(rt);
    // 11/19 00:45 UTC クラウド小田原の持ち主：act bot 1500秒の時切れ二つ（追っ手の段 713秒〜・使いの段 973秒〜）はどちらも本人が篠曲輪の東の木戸 (115〜118,-65) に詰まり、
    //   そばに打って出の段で崩れた篠曲輪の侍が一人、逃げ道の木戸の口で動けず残っていた（POSLOG「篠曲輪の侍:flee逃1」寄2）。木戸の十歩の内で八秒動けない逃げ手は城へ退いた事にする
    if (((F._kidoT = (F._kidoT || 0) + dt)) > 1) { F._kidoT = 0;
      for (const u of rt.army.units.slice()) { if (u.team !== 1 || !u.alive || u.gone || !u.fleeing || Math.hypot(u.pos.x - KIDO.x, u.pos.z - KIDO.z) > 10) { if (u._kidoP) u._kidoP = null; continue; }
        // 12/05 11:45 UTC クラウド小田原の持ち主：act bot --mobile 659〜728秒、使いの段で本人が木戸の内 (116,-67) に七十秒、打って出の段の逃げ手二人が木戸の口で
        //   一秒に一m 余り行き来して（1.2m の内に留まらず）八秒の数えが毎度戻っていた。三m の内を行き来するだけなら動けない者と数える
        if (!u._kidoP || Math.hypot(u.pos.x - u._kidoP.x, u.pos.z - u._kidoP.z) > 3) { u._kidoP = { x: u.pos.x, z: u.pos.z, n: 0 }; continue; }
        if (++u._kidoP.n >= 8) rt.army.despawn(u); }
      // 12/05 12:45 UTC 同じ持ち主：act bot --mobile 二戦目、篠曲輪の三番手の逃げ手二人が陣を回る段（219秒）から使いの段（735秒）まで五百秒残り、
      //   本人は木戸の内 (117,-67) に七十秒止まった（木戸の十歩の外か、三m より大きく行き来）。打って出の組の逃げ手は、逃げて三十秒たち本人から八歩より遠ければ城へ退いた事にする
      // 12/12 10:55 UTC クラウド小田原の一時間の持ち主：描かずの通し（_odawara_spawnpos.mjs・携帯）で、堀へ寄せる段の「堀の前の北条の番」の逃げ手一人が 114〜169秒の五十五秒、
      //   堀と山王川の間を逃げ回って残った（この組は上の決まりの名に入っていなかった）。同じく逃げて三十秒・本人から八歩より遠ければ城へ退いた事にする
      for (const u of rt.army.units.slice()) { if (u.team !== 1 || !u.alive || u.gone || !u.fleeing || !/^篠曲輪の(侍|二番手|三番手)$|^篠曲輪から打って出た北条勢$|^堀の前の北条の番$/.test(u.group?.name || '')) { if (u._flN) u._flN = 0; continue; }
        const P = rt.player?.u?.pos; if ((u._flN = (u._flN || 0) + 1) >= 30 && P && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 8) rt.army.despawn(u); } }
    // 11/19 03:10 UTC クラウド小田原の持ち主：act bot 164秒（打って出の段の終わり）「すぐそばの敵が6秒以上なにもしない」＝篠曲輪の侍大将（号令 flee）。
    //   崩れた組の中で背を向けずに本人の四歩内で後ずさりだけして止まる者は、一秒半で背を向けて木戸へ逃げる（逃げ道は fleePath）
    if (((F._stillFleeT = (F._stillFleeT || 0) + dt)) > 0.5) { const sdt = F._stillFleeT; F._stillFleeT = 0; const me = rt.player.u;
      for (let _a = rt.army.units, _k = 0; _k < _a.length; _k++) { const u = _a[_k]; if (u.team !== 1 || !u.alive || u.gone || u.fleeing || u.isPlayer) continue; const g = u.group;
        if (!g || (!g.routed && g.order !== 'flee') || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 4.5 || u.target || u.atk) { u._stillFlee = 0; continue; }
        if ((u._stillFlee = (u._stillFlee || 0) + sdt) >= 1.5) { u._stillFlee = 0; u.routIn = undefined; u.fleeing = true; u.fleeT = rt.army.time; u.swing = null; u.bind = null; u.charging = false; } } }
    // 11/17 クラウドテ四：戦場の端（moveLim）の外へ押された兵を枠の内へ引き戻す（act bot 小田原で『戦場の外に出た』(177,-57) 23回） ／11/18 テ四：174 では (177,-71) が残った（押す力が 3 を越える）ので 171 へ
    // 12/01 K738 小田原（stall_kick 係 Mac）：毎コマ全兵を巡るので、for…of と Math.max/min の数の箱を作らず番号と比べで読む（同じ順・同じ答え）
    { const L = (rt.world?.def?.moveLim || 176) - 5; for (let _a = rt.army.units, _k = 0; _k < _a.length; _k++) { const u = _a[_k]; if (!u.alive || u.gone || !u.pos || u.isPlayer) continue; const px = u.pos.x, pz = u.pos.z, x = px > L ? L : px < -L ? -L : px, z = pz > L ? L : pz < -L ? -L : pz; if (x !== px || z !== pz) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; } } }
    // 11/18 クラウド小田原の持ち主：外に置いた味方の新手が敵を追って総構えの内の町 (49〜53,-7) へ入り、一点に重なって止まった（act bot 658・684秒）。
    //   豊臣方は総構えに入らない（史実：小田原の陣で城へ攻め入ったのは篠曲輪の一度だけ）。町の内へ入った新手は、本人から四十歩より遠ければ外す
    // 11/18 16:20 UTC クラウド小田原の持ち主：敵を追って山王川を西へ渡った新手の一人が篠曲輪の土塁の際 (104,-59) で二十秒以上止まった（act bot 261〜281秒・本人は前田の陣）。
    //   川の西（堀と川の間・篠曲輪の際）に残った新手も、本人から四十歩より遠ければ外す（置く時の reserveOk と同じ線）
    if (!(F.townSweepAt > rt.t)) {
      F.townSweepAt = rt.t + 1;
      const me = rt.player.u.pos;
      // 11/18 17:30 UTC クラウド小田原の持ち主：外へ歩かせた新手が西の土塁の外 (-23〜-52,51〜73) と山王川の東 (138,-49) に着いて hold のまま、
      //   土塁の向こうの敵を前に二十秒止まった（act bot 461〜754秒・2戦で十一回）。着いた後は本人から四十歩より遠ければ外す（目の前では消さない）
      //   置かれたまま hold で十五秒だれも斬り合わない新手（同じ二戦の型=筋書き・遠くの本物）も同じに扱う
      // 11/19 04:25 UTC クラウド小田原の持ち主：act bot 572秒、石垣山の普請場 (-48,81) で新手八人が attack のまま一点に重なり六組（★★）＝追っていた物見が尽き、狙う敵の無い attack に留まった。
      //   二十五歩内に敵が無く五秒だれも斬り合わなければ hold へ戻す（hold の散らしと、下の外しが効く）
      for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手' && g.order === 'attack' && g.count) {
        const c = g.center(), busy = g.units.some((u) => u.alive && !u.gone && (u.target?.alive || u.atk)) || rt.army.units.some((u) => u.alive && !u.gone && u.team === 1 && !u.isStruct && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 25);
        if (busy) { g._odaAtkIdle = rt.t; continue; }
        if (rt.t - (g._odaAtkIdle ?? (g._odaAtkIdle = rt.t)) < 5) continue;
        g.order = 'hold'; g.focus = null; g.dest = null; g.path = null; g.anchor.x = c.x; g.anchor.z = c.z; g._odaIdle = rt.t;
      }
      for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手' && g.order === 'hold' && g.count) {
        const busy = g.units.some((u) => u.alive && !u.gone && (u.target || u.atk));
        if (busy) { g._odaIdle = rt.t; continue; }
        if (!g._odaOut && rt.t - (g._odaIdle ?? (g._odaIdle = rt.t)) < 15) continue;
        for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 40) rt.army.despawn(u);
      }
      for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手' && g.count) for (const u of g.units)
        // 11/18 16:30 UTC 続き：浜の波打ち際 (74,21) で狙いの届かない一人が九十秒「着いて待つ」まま（act bot 648〜738秒）→波打ち際も同じに扱う
        if (u.alive && !u.gone && (inSogamae(u.pos.x, u.pos.z) || westOfSanno(u.pos.x, u.pos.z) || u.pos.z > coastZ(u.pos.x) - 2)) {
          if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 40) { rt.army.despawn(u); continue; }
          // 11/18 16:35 UTC 続き：本人の四十歩の内（石垣山の普請で物見を追う間）だと外せず、総構えの西の端 (-3,40) に一人が六十秒止まった（act bot 371〜431秒）。
          //   内で八秒動かなければ狙いを捨て、総構えの外（西の土塁の外か山王川の東）へ歩かせる。目の前で消さない
          const k = u._odaIn || (u._odaIn = { x: u.pos.x, z: u.pos.z, t: rt.t });
          if (Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1.2) { k.x = u.pos.x; k.z = u.pos.z; k.t = rt.t; }
          else if (rt.t - k.t > 8) {
            const out = u.pos.x < 40 ? OB.fw(-30, 58) : { x: 138, z: -50 };   // 西の土塁の外（普請場の道）か、山王川の東の岸（波打ち際より上）
            u.target = null; u.atk = null; g.focus = null; g.order = 'move'; g.dest = out; g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.anchor = { ...q.dest }; q._odaOut = true; };
            k.t = rt.t;
          }
        }
    }
    tenka.tick(rt);
    mito.tick(rt);
    if (F.settleKaijo) F.settleKaijo();
    // 終幕の間も号令で武装した手勢が使いの道へ動き出さないようにする。
    if (F.ending) { if (F.envoy) ceasefire(rt); return; }
    depthTick(rt, dt);
    riverFeet(rt);
    townHoldFix(rt);
    siegeHistStay(rt);
    if (F.envoy) ceasefire(rt);
    // 本陣の将と旗本は持ち場を離れない（共通の寄せ・助けの下知が掛かっても、毎コマ本丸・本陣へ戻す。kaito AR3）
    for (const [g, at] of [[F.hojo, CASTLE], [F.ieyasu, F.ieyasuHome]]) {
      if (!g) continue;
      g.order = 'hold'; g.aggro = 0; g.focus = null; g.onArrive = null; g.anchor.x = at.x; g.anchor.z = at.z;
      for (const u of g.units) if (u.alive && u.target && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > 10) { u.target = null; u.atk = null; }
    }
    // 夜討ちの段を外した後も、偵察で近づいた寄せ手を実際に狙う。
    const G = F.shinoGuns;
    // 11/18 17:40 UTC クラウド小田原の持ち主：act bot 52秒、篠曲輪の侍が水堀の向こうの井伊勢（十一m）を追い、曲輪の際 (119,-64) で二十秒止まった。
    //   篠曲輪の侍と槍は曲輪の内で守る：六mより遠い相手は追わない（鉄砲・弓は撃つ）
    if (G) for (const u of G.units) if (u.alive && u.target && u.type !== 'gun' && u.type !== 'bow' && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 6) { u.target = null; u.atk = null; }
    // 11/19 cloud-21：act bot 94秒、篠曲輪の侍が本人の三歩半の内で六秒以上何もしなかった（組の aggro 0 で、すぐそばの本人も的にしない）。塀を挟まず四歩の内に来た本人は斬りかかる（堀へ寄せる〜打って出の段だけ。官兵衛と城へ入る和睦の道では斬りかからない：act bot 905秒に西の口で斬り合いになり1500秒の時間切れ）
    { const P = rt.player?.u; if (G && P?.alive && !P.noTarget && !F.envoy && !F.ending && F.dp?.on && F.dp.i <= 3) for (const u of G.units) if (u.alive && !u.target && !u.noTarget && u.type !== 'gun' && u.type !== 'bow' && Math.hypot(P.pos.x - u.pos.x, P.pos.z - u.pos.z) < 4 && !rt.army.wallBetween(u.pos, -1, P.pos)) u.target = P; }
    const firing = !F.envoy && F.dp?.on && (F.dp.i === 1 || F.dp.i === 2);
    if (G && G.fire !== !!firing) this.shinoArm(rt, !!firing);
    sogamaeFire(rt, F, dt);
    if (F.kanU && !F.kanU.alive) this.lose(rt);
  },

  onKill(rt, v) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
  },
  onRout(rt, g) {
    const F = rt.flags;
    // 開城の列や停戦後の隊にも、共通処理から崩れの知らせが届く。
    // 使いの道と終幕では、戦っていない兵を「崩れた」と告げない。
    if (F.envoy || F.ending || g.peaceful) return;
    if (g === F.demukae || g === F.sannoBan || g === F.hojo) return;   // 出迎え・口の番・本丸は戦っていない（勝ちの後に「崩れた」と言わない）
    if (g.team === 1 && g.name) rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },
};

// 布陣図（docs/fujin/t12_odawara.md「全軍は二十二万」）どおり（K205 11/14）
t12_odawara.force = (rt) => ({ a: Math.round(220000 - (rt.flags.ak || 0) * 30), a0: 220000, b: Math.max(0, 50000 - (rt.flags.ek || 0) * 40), b0: 50000 });
// 北条の出撃は木戸の二陣と普請の物見だけ。印の近くにも補充し続けると、
// 物見を退けた後まで斬り合いになり、普請への移動と開城の交渉が止まる。
// 待つ備と前を埋める仕組みの両方を止め、元からの城兵・射撃・波は保つ。
t12_odawara.reserveNoEnemy = true;
// 11/18 クラウド小田原の持ち主：味方の新手が総構えの内の町 (47,-6) に置かれ、二十秒立ち尽くした（act bot 349秒・石垣山の普請へ歩く間）。
//   豊臣方の新手は総構えの外（土塁の西の一辺より西・東の一辺の堀より東）だけに置く
const polyX = (pts, z) => { for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i]; if ((z - z0) * (z - z1) <= 0 && z0 !== z1) return x0 + (x1 - x0) * (z - z0) / (z1 - z0); } return null; };
//   東の一辺は浜の手前（−22）まで。その南は海まで同じ x
const inSogamae = (x, z) => { const w = polyX(SOGAMAE, z), e = polyX(SOGAMAE_E, Math.min(z, -22)); return w != null && e != null && x > w - 4 && x < e + 10 && z < coastZ(x); };
// 11/18 続き：堀と山王川の間（篠曲輪の前）に置かれた新手は、堀の向こうの篠曲輪の鉄砲へかかれのまま総構えの堀端 (91,-69) で二十秒止まった。川の西には置かない
const westOfSanno = (x, z) => { const r = polyX(SANNOGAWA, z); return r != null && x < r + 3 && inSogamae(Math.min(x, 60), z); };
// 11/18 cloud-21：石垣山の夜（ishigaki）と岸の追っ手（kuzure）の段では、味方の新手が物見・追っ手を本人の三十〜五十歩手前で討ち切り、
//   描かずの通しで両段とも本人の討ち取り0（act bot の「斬り合う相手が少なくて退屈」・討ち取り11の回）。この二段では新手を置かない
// 12/23 10:45 UTC クラウド小田原の一時間の持ち主（K582・05:40 の room の続き）：描かずの照らし（MOBILE=1・_odawara_sortie_cnt）で、堀へ寄せる段の終わり（100秒）に味方の新手が十二人立ち、
//   斬り合いの段の三十人の空きを先に食った（生きた兵 146→148・篠曲輪の侍 6→3）。斬り合いの段とその一つ前の段は味方の新手を立てない（?k1223room=0 で前）
const noRsvStep = (rt) => { const D = rt.flags?.dp; const k = D?.on && D.steps?.[D.i]?.key; return k === 'ishigaki' || k === 'kuzure' || (!K1223ROOM0 && !!D?.on && (D.steps?.[D.i]?.kind === 'fight' || D.steps?.[D.i + 1]?.kind === 'fight')); };
t12_odawara.reserveOk = (rt, p, foe) => !foe && !inSogamae(p.x, p.z) && !westOfSanno(p.x, p.z) && !noRsvStep(rt);
// 11/21 04:40 UTC クラウド小田原の持ち主：act bot 668秒、全戦共通の K457 の起こし（fujin_wake.js）が西の囲みの諸将（宇喜多の二の手ほか）を「かかれ」で城へ向けて歩かせ、
//   総構えの外 (-6,5) で六人が一点に重なって止まった（★★）。東岸の大久保忠世の備も山王川を越えて篠曲輪の木戸 (97,-27) へ寄り、逃げる二番手を追って二十秒止まった（237秒）。
//   小田原は秀吉が総攻めを禁じた囲みの陣で、篠曲輪の夜討ちも井伊・松平康頼だけで後押しは無かった（history）。布陣の表の囲みの備は持ち場から出さない（斬り合いは筋書きの井伊勢・手勢・新手が受け持つ）
t12_odawara.fujinWakeHold = () => true;
// 12/05 05:30 UTC クラウド小田原の持ち主（act bot --mobile 587秒★★「徳川の後詰 五 二 6人 (160,-61) attack・一点に重なって止まる」）：起こしは止めてあったが、
//   武将に付けた塊（fujin_place.js の K466）が、武将の斬り合いに付いて持ち場 (112,-186) から百二十m 余り岸まで駆け、崩れの段の山王川の岸で重なった
//   （描かずの印で 559〜771秒に後詰 五・二の備 北・井伊の後ろの備が繰り返し「かかれ」）。囲みの備は武将に付いても持ち場で待つ（上の起こしと同じ考え）
t12_odawara.fujinFollowHold = () => true;
t12_odawara.noTaishoRaid = true;   // 本丸の当主の旗本は本丸を出ない（本陣の将は前に出ない・kaito AR3）
t12_odawara.sides = { a: { name: '豊臣軍', mon: 'toyotomi' }, b: { name: '北条軍', mon: 'hojo' } };
t12_odawara.date = (rt) => { const d = rt.flags.day; return d === 3 ? '天正十八年（1590）七月五日　開城' : d === 2 ? '天正十八年（1590）七月の初め　初秋・晴' : d === 1 ? '天正十八年　六月二十六日　朝' : d === 0.5 ? '天正十八年　六月二十五日　夜' : d === -0.5 ? '天正十八年　六月二十四日　昼' : d === -1 ? '天正十八年（1590）六月の初め　昼' : '天正十八年　六月二十二日　雨の夜'; };
t12_odawara.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '下知まで待つ' : '');
t12_odawara.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
t12_odawara.history = '天正十八年（1590）、豊臣秀吉はおよそ二十一万の軍で関東の北条氏を攻めた。前の年、北条方が真田の名胡桃城を奪ったことが、秀吉の裁き（惣無事）を破ったとされ、戦の発端となった。徳川家康・前田利家・上杉景勝・宇喜多秀家・小早川隆景ら全国の大名が加わり、九鬼嘉隆・長宗我部元親らの水軍が海を塞いだ。北条氏政・氏直は、城下の町ごと堀と土塁で囲んだ小田原城の総構え（およそ九km）に、五万余りで籠もった。秀吉は総攻めをせず、城を見下ろす石垣山に城を築いた。家康は城の東、山王川と酒匂川の間に陣を置いた。六月二十二日の雨の夜、家康の家臣の井伊直政と松平康頼が堀を渡り、山王口の外の出丸・篠曲輪を攻めて旗を立てたが、城中から出た北条勢に防がれ、後押しも無く退いた。小田原の陣で城へ攻め入ったのは、ほぼこの一度だけである。二十六日ごろ、石垣山の城のまわりの木を伐り、一夜で現れたように見せたと伝わる（実は八十日ほどかけて築いた）。その間に山中・韮山・松井田・鉢形・八王子などの支城が次々に落ち、重臣の松田憲秀の内通も露見して城の中は揺れた。黒田官兵衛（孝高）・滝川雄利らが開城を説き（官兵衛は肩衣と袴で刀を帯びずに城へ入ったと伝わる）、七月五日に氏直が自らの命と引き換えに城の者を助けるよう申し出て降った。十一日に氏政と弟の氏照は腹を切り、氏直は高野山へ送られた。十三日に秀吉が城に入り、北条の旧領の関東は徳川家康に与えられ、家康は江戸へ移った。\n篠曲輪の形、井伊勢と篠曲輪の守りの人数、主人公が井伊の手に加わること、官兵衛を本丸の門まで送る道筋は遊びのための復元である。両軍の人数は推定で、北条方の数には別の伝えもある。';
t12_odawara.bushou = [{ name: '井伊直政', g: /直政/ }, { name: '黒田官兵衛', g: /官兵衛/ }];

// 素直な遊び手：段の頭（depthBot）に任せる。段の前は陣のそばで待つ
t12_odawara.botBrain = (b, inp, { goTo }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  if (!u.alive || F.ending) return;
  // 人が印を見て振り向くのと同じく、自動の遊び手だけが城へ向く。
  // 休む段には歩く行き先が無いため、段の頭だけでは城を見ないまま止まる。
  if (F.dp?.on && F.dp.cur?.s.key === 'ichiya') {
    inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
    inp.leftPressed = false; inp.guardHold = false; inp.runHeld = false; inp.chargeHold = false;
    if (Math.hypot(u.pos.x - II_JIN.x, u.pos.z - II_JIN.z) >= 20) {
      const back = { x: II_JIN.x - 2, z: II_JIN.z + 6 };
      goTo(p, inp, back.x, back.z, 4);
    } else {
      p.yaw = Math.atan2(ISHI.x - 4 - u.pos.x, ISHI.z - u.pos.z);
      p.camYawOff = 0;
      p.pitch = Math.atan2(b.world.heightAt(ISHI.x, ISHI.z) + 24 - u.pos.y - 1.6,
        Math.hypot(ISHI.x - 4 - u.pos.x, ISHI.z - u.pos.z));
    }
    return;
  }
  if (F.dp && F.dp.on) { depthBot(b, inp, goTo); return; }
  inp.k.delete('KeyW');
  goTo(p, inp, II_JIN.x, II_JIN.z + 4, 3);
};

// bot は打ち込みを見て構えてから、この戦の頭へ（toyo_bot.js）
withGuard(t12_odawara);
t12_odawara.holdUnstack = true;   // 11/18 夜50-23：act bot 3回中2回、(66,-15) の遠くの備8人が hold のまま重なり6〜8組（171・261秒 siege）。共通の渦の散らし（depth_reserve の holdUnstack）を使う
// 12/12 クラウド持ち主（重さ・perf_1211 の表 小田原 携帯 120回）：陣幕・板屋根の倉・小屋は材質ごとに升（32m）に六つ未満で束にならず、
//   一つずつ描いていた（LOD の子が十八回）。携帯（MEM_TIGHT）だけ升を128m・最少2つにする（束は一つずつ見えない物を省く）。携帯 60秒・同じ種で描く回数 120→105・三角 40万で同じ。?sbcell=0 で前の通り
if (MEM_TIGHT && !/[?&]sbcell=0/.test(typeof location !== 'undefined' ? location.search : '')) { t12_odawara.staticBatchCell = 128; t12_odawara.staticBatchMinN = 2; }

// ---- K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：小田原の陣の戦場を建てる所だけを出す ----
//   北条家編 h10 は odawaraField(rt) を呼び、同じ総構え・城下・石垣山・海の船・囲みの陣の中で、総構えの内（北条の側）から戦う。
//   元の豊臣の戦は setup の同じ所で camps(rt)（陣幕＋見張りの兵）と castle(rt) を呼ぶ（順も中身も前と同じ）。地形は ODAWARA_WORLD
// 12/14 クラウドわ（全アカウントの最優先＝重さ）：豊臣編の小田原の両軍の布陣（ODAWARA_ARMY）を写したもしも編 if12・北条編 h10 は、この間引きを呼ばず
//   討てない飾り（invuln）の北条の本丸・家康の旗本が残って携帯の生きた兵が 30〜130秒ずっと 257〜312（上限 250）だった。共通にして両戦からも呼ぶ（?k1214osc=0 で前）
const K1214BAN0 = typeof location !== 'undefined' && /[?&]k1214ban=0\b/.test(location.search);
//   12/14 21 UTC クラウドわ：banLo の時（if12・h10）、北条の本丸・家康の旗本（討てない飾り）も百五十m 外なら六人まで、囲みの陣の見張り（討てない飾り）も banLo まで減らす（名の有る将・旗持ちは残す・?k1214w=0 で前）
const K1214W0 = typeof location !== 'undefined' && /[?&]k1214w=0\b/.test(location.search);
//   12/14 20 UTC クラウドわ：o.banLo（if12・h10 だけ渡す）＝総構えの土塁の守り（討てない飾り・四組 計45）は、誰もが本人とカメラから百五十m 外の時、組を banLo 人まで減らす
//   （if12 は石垣山から遠く、携帯で上限 250 に 45 人のまま越えていた。豊臣編 t12 は堀へ寄せる段で撃たせるので渡さない＝前のまま・?k1214ban=0 で前）
export function odawaraSeatCap(rt, dt, o) {
  const F = rt.flags;
  if (IMAC_TOUCH && (F._seatCapT = (F._seatCapT || 0) - dt) <= 0) {
    F._seatCapT = 0.25;   // 新手が一度に立つ一秒の越えも拾う（数えるだけで軽い）
    let over = (o?.room || 0) - realCapOf(rt.def); for (let _a = rt.army.units, _k = 0; _k < _a.length; _k++) { const u = _a[_k]; if (u.alive && !u.gone && u.type !== 'porter') over++; }   // K738：番号で読む（同じ数）
    if (over > 0) {
      const me = rt.player?.u?.pos, cam = rt.camera?.position;
      //   12/23 05:50 UTC（K582）：o.room（斬り合いの段の空き）の時は、六十m 外で画面に映らない組まで六人に減らす（見えている兵は消さない）
      const fD = o?.room ? 60 : 80;
      const far = (p) => me && Math.hypot(p.x - me.x, p.z - me.z) > fD && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > fD) && (fD >= 80 || !seenSpot(rt, p.x, p.z, 2));
      const farB = (p) => me && Math.hypot(p.x - me.x, p.z - me.z) > 150 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 150);
      const ban = o?.banLo && !K1214BAN0, wl = ban && !K1214W0;
      for (const g of [F.hojo, F.ieyasu, ...(F.sogamaeBan || []), ...(wl ? F.watch || [] : [])]) {
        if (over <= 0) break;
        const us = (g?.units || []).filter((u) => u.alive && !u.gone);
        const lo = ban && (wl || (g !== F.hojo && g !== F.ieyasu)) && us.every((u) => farB(u.pos)) ? (wl && (g === F.hojo || g === F.ieyasu) ? 6 : o.banLo) : o?.room ? 6 : 12;
        if (us.length <= lo || !us.every((u) => far(u.pos))) continue;
        const cut = us.filter((u) => !u.name && u.type !== 'busho' && !u.stdHeld && !u.isStandard).reverse();
        for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
      }
    }
  }
}
export const ODAWARA_FIELD = {
  campsLook,
  *castle(rt) {
    // 雲に覆われた雨の夜：支度の時から星と月を出さず、遠くの山並み（白く浮いて雪山に見えた・稜線がはっきり見えた）も雲に隠す（critic60 小田原 21）。二十六日の朝に戻す
    { const W0 = rt.world; if (W0.stars) W0.stars.visible = false; if (W0.moon) W0.moon.visible = false; if (W0.mountains) W0.mountains.visible = false; }
    yield 1; sogamae(rt);
    yield 1; odawaraTown(rt);
    yield 1; yield* sogamaeWallK(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; yield* ichiyajoK(rt);
    yield 1; fleet(rt);
    yield 1; hojin.place(rt, { CASTLE });   // 11/9 布陣図（docs/fujin/t12_odawara.md）：石垣山の秀吉・早川口の宇喜多・北の秀次ら
    yield 1; yield* kakoi.placeK(rt);   // K146 囲みの陣の帯：東の徳川の陣から見回すと、総構えの外を大名の幟の列が一回りしている
  },
  // 石垣山の一夜城を見せる（林を払う）・遠い眺めの写し（毎コマ）
  reveal(rt) { const I = rt.flags.ichiya; if (I) { I.castle.visible = true; I.wood.visible = false; } },
  view: ichiyaView,
};
// ---- K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」）：小田原の陣の両軍の布陣を出す ----
//   元の戦の setup が同じ順で呼ぶ物（toyoForces＝井伊・松平の手 → campWatch＝囲みの陣の見張り → shinoGuard＝篠曲輪の鉄砲 →
//   sogamaeGuard＝総構えの土塁の上の守り → seats＝家康の旗本と北条の本丸）と、陣立ての表（ODAWARA_DEPTH）。
//   側は t12_odawara/side.js の shSide（h10 は北条が team 0）。e06 は豊臣の陣の兵だけ（toyo・watch・ieyasu）を使う。
//   篠曲輪の鉄砲は元の戦と同じく撃ち止め（fire=false）で置く（元の戦は段の間だけ撃たせる＝本人へ向けた筋）
export const ODAWARA_ARMY = {
  toyo: toyoForces,
  watch: campWatch,
  shino(rt) { shinoGuard(rt); const G = rt.flags.shinoGuns; if (G) G.fire = false; },
  sogamae: sogamaeGuard,
  ieyasu: seatsIeyasu,
  hojoHon: seatHojo,
  all(rt) { ODAWARA_ARMY.toyo(rt); ODAWARA_ARMY.watch(rt); ODAWARA_ARMY.shino(rt); ODAWARA_ARMY.sogamae(rt); seats(rt); },
  // 他家の戦（h10・e06）用：元の戦では筋書きが下知を出すまで、豊臣の手は陣で待つ（井伊・松平の手・見張り・家康の旗本）。
  //   筋書きの無い他家の戦では、共通の総掛かり・前線の寄せ・味方の目当てへの寄せに入れず、陣の持ち場に留める
  hold(rt) {
    const F = rt.flags;
    for (const g of [F.mine, F.ii, F.ii2, F.yasu, F.ieyasu, ...(F.watch || [])]) {
      if (!g) continue;
      g.fixed = true; g.stay = true; g.order = 'hold'; g.noFrontline = true; g.noHunt = true; g.guard = true; g.noAllyGoal = true; g.aggro = Math.min(g.aggro ?? 6, 6); g.seekRange = 0;
    }
    // h10 では見張りは本人の敵：討てない兵にしない（元の戦では味方の陣の飾りなので討たれない）
    if (SH.flip) for (const g of F.watch || []) for (const u of g.units) u.invuln = false;
  },
};
export const ODAWARA_DEPTH = (flip, noHojo) => sideDepth(t12_odawara.depth, flip, noHojo);
export { SH as ODAWARA_SH, shSide as odawaraSide };
export function* odawaraField(rt) { ODAWARA_FIELD.campsLook(rt); yield* ODAWARA_FIELD.castle(rt); }
export const ODAWARA_WORLD = t12_odawara.world;
// 行き先を置く物差し：本丸・本丸の門・石垣山・早川口・山王口・篠曲輪・西と東の総構えの線・早川・海の岸の z
export const ODAWARA_AT = { fw: OB.fw, castle: CASTLE, kgate: KGATE, ishi: ISHI, gate: GATE, sanno: SANNO, sannoIn: SANNO_IN, shino: SHINO_C, sogamae: SOGAMAE, sogamaeE: SOGAMAE_E, moat: MOAT, hayakawa: HAYAKAWA, coastZ, hachiman: HACHIMAN };
import { keepOwnAllies } from './k1211t_keep.js';
import { drainSteps } from './setup_steps.js';
const YOI = { bowls: ['toppai', 'noshi_eboshi', 'zunari', 'suji'], crests: ['kagekatsu_nichirin', 'chosokabe_katabami', 'kuwa_wide'], mons: ['maeda', 'uesugi', 'chosokabe'], fuki: ['hojo'] };   // 前田利家・上杉景勝・北条氏規・長宗我部元親（junkai.js）
keepOwnAllies(t12_odawara);   // 12/11 kaito_play_1211 の 29〜31：筋書きの本人の側の組を眠らせない（?k1211t=0 で前）
export { t12_odawara };
// 12/25 K1325：小田原城の開城の後の逆寄せの呼び名（def.k780Foe・k780_jikan.js）
t12_odawara.k780Foe = '開城を知らぬ城兵';
export default t12_odawara;
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t12_odawara, [['小田原城', CASTLE], ['石垣山', ISHI], ['山王口', SANNO], ['早川口', GATE], ['篠曲輪', SHINO_C]]);
