// ======================================================================
// 徳川編 11　真田丸の戦い（慶長十九年 1614・十二月四日）　大坂冬の陣でいちばん大きな戦
// 筋書きの正：docs/chapter3_tokugawa.md の「11. 真田丸」
// 真田信繁が大坂城の南（惣構の外）に出丸を築いた。外に柵、その内に空堀、土塁の上に塀と櫓。
// 徳川方は南へ回り、前田利常・井伊直孝・松平忠直が前面に並ぶ。前の篠山から撃たれていた前田勢が篠山を取りに出て、
// 真田の挑発に乗って丸へ攻めかかる。堀・土塁・柵で詰まった所へ、塀と櫓から一斉射撃と横矢。
// 城の中で火薬が爆ぜたのを内応の合図と思った井伊・松平も堀へ殺到し、撃ち崩される。真田が打って出る。
// 家康は力攻めをやめ、大筒で城を撃つことにする。
// 主人公は前田利常の先手（山崎長徳の組）。史実どおり攻めは失敗する。勝ち方＝味方を退かせ、生きて退き口まで戻る（殿）。
// 段：①篠山を取る ②挑発に乗り丸の柵へ ③堀の前で一斉射撃に耐え、柵を破る（井伊・松平の殺到）④真田の打って出を受け、退き口へ
// 負け方：討たれる。刻限は段ごと（全体の刻限は無い。AP8）。見せかけの軍勢は出さない（AA・AF・AQ6）：出る兵は全部本物。
// 総大将の家康は茶臼山の陣で戦場にいない（下知は使番）。信繁は丸の中の本陣。打って出るのは大助と伊木遠雄（docs/battle_refs/k11_sanadamaru.md）。
// 向き：北が -z（大坂城）。寄せ手は南（+z）から北へ。真田丸は円の中心 C の南へ開いた弧。
// 地形：国土地理院の標高（dem_sanadamaru.js・tools/dem.mjs の sanadamaru）。ゲームの 1 が実の 4m。丸の周りは平らに均す。
// ======================================================================
const K1211T = !(typeof location !== 'undefined' && /[?&]k1211_18=0\b/.test(location.search));   // kaito 12/11（kaito_play_1211.md 18）任務の札を、何をすればよいか分かる字に
// kaito 12/11（kaito_play_1211.md 15・19）クラウドさ：⑦の追い討ちの槍が本人の十八〜二十二m の画面の中に湧いていた→見えていれば丸の東の口から打って出る形に／柵を破る段の印・?k1211sa=0 で前
const K11FFQ = !(typeof location !== 'undefined' && /[?&]k11ffq=0\b/.test(location.search));
const K11JIKAN = !(typeof location !== 'undefined' && /[?&]k11jikan=0\b/.test(location.search));
const K11SALLY = !(typeof location !== 'undefined' && /[?&]k11sally=0\b/.test(location.search));
const K11SALLYP = typeof location !== 'undefined' && /[?&]k11sally=2\b/.test(location.search);   // 丸から打って出る出所（試し・既定は切り）
const K11FUMOTO = !(typeof location !== 'undefined' && /[?&]k11fumoto=0\b/.test(location.search));
const K1211SA = !(typeof location !== 'undefined' && /[?&]k1211sa=0\b/.test(location.search));
const K1756B10 = !/[?&]k1756b10=0\b/.test(globalThis.location?.search || '');
const K1225TD = !(typeof location !== 'undefined' && /[?&]g1225td=0\b/.test(location.search));   // 12/25 ④「前線を整理」は本人が何かした時だけ自ら退いて成功（?g1225td=0 で前）
import { F84EXIT } from './f84_leak.js';
import { UX } from './unit_x.js';
import { inViewSpot, seenSpot, inFrameSpot } from './spawn_sight.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import DEM from './dem_sanadamaru.js';
import { demSample } from './dem.js';
import { probeWall } from './gap_probe.js';
import { nobori as noboriRaw, tawara, hut, stumps, ishigaki, dobei, sumiyagura, kabukimon, tobira, solidSeg, solidRect, jinmaku, palisade, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { osakaFar } from './osaka_far.js';
import { whenCgt } from './cgt.js';
import { RANKS } from './state.js';
import { STAGES } from './stages.js';
import { cpCue } from './checkpoint_chain.js';
// 12/25 クラウド 真田丸の一時間の持ち主（K1497 kaito 12/25「走っただけでミッションクリア…１０こミッションがあるなら１０チェックしかいらない」）：
//   描かずの数え（_k11_checkcount.mjs）で七つの任務の間に真ん中の済の印が十四出ていた（行き先の丸に着く・退けの印に着く・西の柵へ寄るなど）。
//   徳川編だけ、印は七つの任務が一つ果てた時（F.step が進んだ時）に一度だけ出し、着いただけの所では黙って次の札へ替える（段の進み方・兵の数と強さは同じ・?k11nc=0 で前）
const K11S1N = !/[?&]k11s1n=0(&|$)/.test(globalThis.location?.search || '');   // 01/02：①の槍を十二m まで歩ませ・印を一番近い立つ者に
const K1756KW = !/[?&]k1756kw=0(&|$)/.test(globalThis.location?.search || '');
const K11NC_OFF = typeof location !== 'undefined' && /[?&]k11nc=0(&|$)/.test(location.search || '');
const k11nc = (rt) => !K11NC_OFF && (rt?.def === k11_sanadamaru || rt?.def?.k11ncAlso === true);   // k11ncAlso：同じ段を借りる前田編（b_osaka.js）も同じ印の出し方に
// 12/25 クラウド K1497（kaito「走っただけでミッションクリア」）：①「篠山の頂まで登れ」は着くだけで済んでいた（殿は兵の上限で二人しか立たず本人を素通り）。
//   徳川編だけ、頂に着いたら丸の側の画面の外から「篠山を取り返しに来た真田の槍」が本人へ懸かり、本人が二人討つ（一人討って四十m 内に残りがいなくても可）まで段を終えない。
//   九十秒で打ち切って次へ（戦は止めない）が、本人の討ち0なら①の済の印は出さない。?try=1 の陰（?k1497x=0 で前）
// ?k11s6w=0 で前（⑥の追い縋る槍の出し所を広く探す・下の k1497s6）
// 12/26 クラウド 真田丸の一時間の持ち主（台帳 16344：既定の回の⑥が五〜三十五秒・討0）：⑥の追い縋る槍（k1497s6）だけは ?try=1 が無くても徳川編で懸ける（?k11s6d=0 で前）
const K11S6D = typeof location !== 'undefined' && !/[?&]k11s6d=0(&|$)/.test(location.search || '');
const K11S6W = typeof location !== 'undefined' && !/[?&]k11s6w=0(&|$)/.test(location.search || '');
// k11s6r（12/28 13 UTC・?k11s6r=0 で前・紙 docs/specs/k11s6r_1228.md）：⑥『麓へ追い縋る真田の槍』は三十〜四十八m の輪が全部画面の中か柵の内だと十秒探して懸けずに段を閉じ、
//   ⑥が十三〜十六秒・本人の討0 で済む回が残った（12/28 10:24 の行・0944・0956-3）→ 近い輪が全部だめな時だけ五十六・六十四・七十二m の画面の外も探す（遠い所は一秒ごとの寄せの的で歩いて来る）。数・強さ・刻は同じ。K11S6L は botStat の『⑥槍』
const K11S6R = typeof location !== 'undefined' && !/[?&]k11s6r=0(&|$)/.test(location.search || '');
const K11S6L = [];
// 12/26 09:40 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0910・0922：既定の回は①が五十二秒・本人の討0＝着くだけで済む易しい段が残る・K1497）：
//   ?try=1 の陰だった K1497X を既定に（12/26 08:29 の三本と徳川編一本で達成・①の本人の討2〜3 を確かめ済み）。?k1497x=0 で前
const K1497X = typeof location !== 'undefined' && !/[?&]k1497x=0(&|$)/.test(location.search || '');
import { sfx, setWarStage } from './audio.js';
import { gauss, enemyGroup, allyGroup, nm, wallLine, prewarmLooks } from './bhelp.js';
import { KIT } from './b_nagashinojo.js';
import { camp } from './b_mid.js';
import * as DP from './b_depth.js';
import { depthStart, depthTick, depthBot } from './b_depth.js';
import { farSight } from './far_sight.js';
import { timeslipField } from './timeslip_field.js';
import { goalsTick } from './hud_goals.js';
import { fujinRealN, FUJIN } from './fujin_layout.js';
// 11/30 08:30 UTC クラウドし（K659）：携帯は布陣の表の空き −6→−18。−6 だと本人の八十m 内の備（寄せ手の後備え・前田の旗本の六人の塊）が上限＋六まで立ち、
//   開戦二十秒の山 257〜261 が残った（描かず半秒ごとの数え）。近い備は上限＋十二まで立つので、−18 で 250 の内に収まる。パソコンは tRoomPC 0 のまま
if (isTouch && FUJIN.k11_sanadamaru) FUJIN.k11_sanadamaru.tRoom = -18;
import { isTouch } from './touch.js';
import { sightScreenUnit } from './battle_sight.js';
import { revealName } from './battle_intel.js';
import { GENERALS } from './units_data.js';
import { KACCHU } from './kacchu_data.js';
import { addMissileCover, projectileCover } from './projectile_cover.js';
import { install as wagi } from './k11/wagi.js';
import { jikanHold, jikanOn, jikanPin } from './k780_jikan.js';
import { REALCAP_Q } from './device_tier.js';
// 12/23 02:40 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0211＋_k11_wave.mjs：逆寄せの二波目が三人・三波目は九人が百四十m 離れた二所から＝討4・段6/7 で討0）：
//   本物の兵の上限は 12/21 K1270 から既定 150（device_tier.js REALCAP_Q）なのに、逆寄せの枠を空ける k780Live・k780Room は 250 で数え、何も空けずに
//   新手を立て、spawnSteps が 150 の内へ削って一〜三人の波になっていた（12/24 0054 も三波目から一人ずつ）→ 枠を空ける数え方を今の上限にそろえる。?k11cap=0 で前
//   生きた兵の数は共通の上限 150 の内のまま（遠くの手の空いた味方を下げて新手に回すだけ）
const K11CAPN = typeof location !== 'undefined' && /[?&]k11cap=0\b/.test(location.search) ? 250 : (REALCAP_Q || 250);
// 12/23 11:20 UTC 同：上限150 の内で逆寄せの波に空ける枠は十七（一波十五人ほど）。?k11keep=24 で前の二十四
const K11KEEP = (typeof location !== 'undefined' && +(/[?&]k11keep=(\d+)/.exec(location.search) || [])[1]) || 17;
import { KW } from './k11/wide.js';   // 12/09 クラウドか K834：丸と惣構は絵図のまま・丸の前の寄せ手の野を伸ばす写し（?k824=0 で前）   // 冬の陣の中間の場面（大筒・和議・堀が埋まる・丸の破却）
const K1305 = !(typeof location !== 'undefined' && /[?&]k1305=0\b/.test(location.search));   // K1305 残りの直し
import { frontFill, pruneFar, seenNow } from './depth_reserve.js';   // 11/13 K285 前の厚み
const K11S3H = !(typeof location !== 'undefined' && /[?&]k11s3h=0\b/.test(location.search || ''));   // 12/26 ③の予備の槍の寄せ直し（本人の手）
const K11PV = !(typeof location !== 'undefined' && /[?&]k11pv=0\b/.test(location.search || ''));   // 12/26 一番の禁止：口・行軍の列の片付けも映る兵は消さない
import { lethalNearMiss } from './lethal.js';   // 命懸けの戦場：一斉射の制圧
import { localClear } from './army_local_way.js';
import { isEn as k11IsEn, addEn as k11AddEn } from './i18n.js';
// K516 徳川編 英語の関所（kaito2 毎時 12/01）：真田丸の任務・隊の名の英訳（i18n_sanadamaru.js）は b_osaka.js だけが読んでいて、徳川編の真田丸では日本語のまま出た。英語の時だけ読む
if (k11IsEn()) { try { k11AddEn((await import('./i18n_sanadamaru.js')).default); } catch (e) {} }

// 慶長十九年の名乗りは前田筑前守利光（利常に改めたのは寛永六年。高岡市立博物館の「筑前守利光」の書状）。顔と具足は利常の物を使う（専門家の目 11/6）
if (GENERALS['前田利常'] && !GENERALS['前田利光']) GENERALS['前田利光'] = GENERALS['前田利常'];
if (KACCHU['前田利常'] && !KACCHU['前田利光']) KACCHU['前田利光'] = KACCHU['前田利常'];

// ---- 縄張り：真田丸の中心 C。手本は二つの復元模型（docs/sanadamaru_1102/ の ref_kaito_model2.jpg を主に、段々は ref_kaito_model.jpg）：半円に近い出丸。
//   塀は WALL_R の段の縁。外へ二段の段々（空堀の段。STEP1・STEP2）と各段の柵、いちばん外に柵 FENCE_R。
//   「半径」は角の丸い四角（超楕円 PW）の物差し：polar(a, r) は四角の縁の点、rOf はその逆。角は +z から測り、北（城の側）は開く ----
const C = { x: 0, z: -40 };
const PW = 2.5;                             // 角の丸み（2 で円、大きいほど四角）。二枚目の模型の半円に寄せ、一枚目の角を少し残す
const WALL_R = 30, STEP1 = { r0: 33.5, r1: 37 }, STEP2 = { r0: 40, r1: 43.5 }, FENCE_R = 46;
const MOAT = { r0: STEP1.r0, r1: STEP2.r1 };
const LV = { maru: 5, s1: 2.8, s2: -2.6 };
// 12/05 クラウドせ（kaito の手本の空撮 sanadamaru_tehon.jpg：塀の下は深く暗い空堀）：上から見ると底が野から浅い茶の帯にしか見えなかった。底を一段深く掘る。?k11fukasa=0 で前
if (!/[?&]k11fukasa=0/.test(globalThis.location?.search || '')) LV.s2 = -4.4;  // 丸の内・上の段・空堀の底の高さ（空堀は野より深く掘り下げる。AV9「堀がある・簡単に入れない」）
const MUSHA_H = 1.65, MUSHA_H2 = 2.35;    // K362：塀の裏の武者走り（狭間の衆）と二段目の台。塀の際の土塁（+0.6）と塀（2.3）の上へ肩から上を出す（0.95 では下から笠木に隠れた）
const PERCH_A = 1.05;                       // 塀の内の西・東の鉄砲衆の持ち口の端
const SPAN = 2.45;
const GATE = 0.97, GATE_W = 0.08;           // 左右の口（角の脇。東の口は石垣の虎口）
const SASA0 = { x: 22, z: 50, r: 9 }, SASA = { ...SASA0, ...KW.fw(SASA0.x, SASA0.z), r: 9 * KW.k };   // 12/09 K834：SASA0 は地形の式（前の物差し）、SASA は広げた戦場の所        // 篠山（丸の前の小さな丘。塀の南 約 240m＝60。手本メモの布陣）
const RETREAT0 = { x: 6, z: 96 }, RETREAT = KW.fw(RETREAT0.x, RETREAT0.z);            // 退き口（篠山の南の竹束の列）
const HACHI = { x: -62, z: -106 };          // 八丁目口（丸の西の惣構の口。城内の爆発はここ）
const TOWERS = [-1.55, -Math.PI / 4, 0, Math.PI / 4, 1.55];   // 角の櫓・正面と横の櫓

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const trap = (d, hw, edge) => { const t = clamp01((hw - d) / edge); return t * t * (3 - 2 * t); };
const ss = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const sq = (a) => 1 / Math.pow(Math.abs(Math.sin(a)) ** PW + Math.abs(Math.cos(a)) ** PW, 1 / PW);
const polar = (a, r) => ({ x: C.x + Math.sin(a) * r * sq(a), z: C.z + Math.cos(a) * r * sq(a) });
const angOf = (x, z) => Math.atan2(x - C.x, z - C.z);
// 12/10 クラウドか：本の逸話（k11/itsuwa.js）に渡す丸の形
const K11_ITSU = { C, WALL_R, FENCE_R, MUSHA_H2, PERCH_A, polar, angOf,
  wallUnits: (F) => [...(F.wallG?.units || []), ...(F.perch || []).flatMap((g) => g.units)] };
const K11S3ARC = !/[?&]k11s3arc=0/.test(globalThis.location?.search || '');   // 12/27 ③横の鉄砲衆へ回る弧の印を柵から十二m 外へ
const K11S3TK = !/[?&]k11s3tk=0/.test(globalThis.location?.search || '');   // 01/02 ③の横の鉄砲衆は本人でない者の傷を三割五分に（紙 docs/specs/k11s3tk_0102.md）
const K11S3PL = !/[?&]k11s3pl=0/.test(globalThis.location?.search || '');   // 01/02 ③の間、柵の外へ出た惣構の備を三秒ごとに口へ引かせる（紙 docs/specs/k11s3pl_0102.md）
const rOf = (x, z) => Math.pow(Math.abs(x - C.x) ** PW + Math.abs(z - C.z) ** PW, 1 / PW);
const gone = (g) => !g || g.count === 0 || g.routed || g.spent;   // spent：兵を失い将一人で竹束の陣へ下がった組
// 櫓の狙撃も一斉射も、退走・戦闘不能・戦場を離れた者には撃たせない。
const K11LOS = !/[?&]k11los=0/.test(globalThis.location?.search || '');
const canShoot = (u) => u.alive && u.type === 'gun' && !u.gone && !u.dying && !u.downed && !u.noTarget && !u.evacuatedWound && !u.fleeing && !u.woundOut && !u.group?.routed && !u.group?.home && !u.group?.peaceful && u.group?.fire !== false;
const K11HIRA = !/[?&]k11hira=0/.test(globalThis.location?.search || '');   // 12/06 クラウドわ 真田丸の手本⑮丸の内の地
const K11KUZURE = !/[?&]k11kuzure=0/.test(globalThis.location?.search || '');   // 12/06 クラウドわ 真田丸の手本㉕
const K11MURA = !/[?&]k11mura=0/.test(globalThis.location?.search || ''), K11DIRT = new THREE.Color(0x9a8566);   // 12/05 クラウドわ：空堀の暗い土の帯にむら
const K752_ON = !/[?&]k752=0/.test(globalThis.location?.search || '');   // K752：塀の際・空堀の底を死角にしない
const K752_ALLY = K752_ON && !/[?&]k752ally=0/.test(globalThis.location?.search || '');   // K752：堀の中の味方の寄せ手も死角にしない（12/24 既定で入・?k752ally=0 で前）
// K752：塀の際・堀の底の的へは、塀の折れと櫓から堀に沿って掛ける横矢で撃ち下ろす（真っ直ぐの筋は笠木・段の柵・切岸の土に止まる死角だった）。
//   今撃った弾を、撃ち手の側の堀に沿った二・五m 手前の上から的の胸へ向け直す（散り〇・二五m）。人や竹束には今まで通り止まる
// k11s2need（12/26 23:25 UTC）：②の柵は番の槍が残る間 本人が一人討つまで味方の手で倒さない。K11S2NL は botStat の『②縛』
const K11S2NEED = !/[?&]k11s2need=0(&|$)/.test(globalThis.location?.search || '');
const K11S2NL = [];
const K11S2NR = !/[?&]k11s2nr=0(&|$)/.test(globalThis.location?.search || '');
const K11S2AB = !/[?&]k11s2ab=0(&|$)/.test(globalThis.location?.search || '');   // k11s2ab：②の縛りの間 番の槍は本人でない刃で三割五分より下がらない
// k11s2pre（12/28 09:15 UTC・?k11s2pre=0 で前・紙 docs/specs/k11s2pre_1228.md）：act bot 0858・0902×2 の三本とも『②縛 討0・0秒・尽』＝番の槍は柵の段の前（竹束で寄せの間・本人は百四十m 余り後ろ）に
//   味方の先手の刃で四人討たれて崩れ、縛りが始まる時には一人も立っていなかった → 置いた時から縛りが解けるまで k11s2nr・k11s2ab と同じ守り（崩れない・本人でない刃で三割五分より下がらない）を掛ける
const K11S2PRE = !/[?&]k11s2pre=0(&|$)/.test(globalThis.location?.search || '');
function k11s2Guard(g) {
  if (!g || g._k11pre) return;
  g._k11pre = { nr: g.noRout }; if (!g.routed) g.noRout = true;
  for (const u of g.units) if (u.alive && !u._k11ab) { const pv = u._k780cap; u._k11ab = pv || 1; u._k780cap = (am, sr) => { if (pv) am = pv(am, sr); return sr && sr.isPlayer ? am : Math.min(am, Math.max(0, u.hp - u.maxHp * 0.35)); }; }
}
function k11s2Free(g) {
  if (!g || !g._k11pre) return;
  g.noRout = g._k11pre.nr; g._k11pre = null;
  for (const u of g.units) if (u._k11ab) { u._k780cap = u._k11ab === 1 ? null : u._k11ab; u._k11ab = 0; }
}
const K752N = { all: 0, pit: 0 };   // botStat：塀の煙の一人（K484）の数と、そのうち堀の中の者
function k752Yokoya(rt, u, T) {
  const ball = rt.army.bullets.find((o) => o.live && o.u === u && o.distance === 0 && o.t === T);
  if (!ball) return;
  const a = angOf(T.pos.x, T.pos.z), tx = Math.cos(a), tz = -Math.sin(a), sd = (u.pos.x - T.pos.x) * tx + (u.pos.z - T.pos.z) * tz < 0 ? -1 : 1;
  const ox = T.pos.x + tx * sd * 2.5, oz = T.pos.z + tz * sd * 2.5, oy = T.pos.y + 2.7;
  const gs = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.4;
  const ax = T.pos.x + gs() * tz, az = T.pos.z - gs() * tx, ay = T.pos.y + 1.2 + gs();
  const L = Math.hypot(ax - ox, ay - oy, az - oz) || 1;
  ball.x = ball.ox = ox; ball.y = oy; ball.z = ball.oz = oz; ball.vx = (ax - ox) / L * 160; ball.vy = (ay - oy) / L * 160; ball.vz = (az - oz) / L * 160;
}
// 退きの下知では古い狙いも解く。移動だけ替えると、狙った敵へ寄り直して陣へ戻れない。
// 柵の外で働く味方（先手・二の手）：attack のまま柵の向こうの敵へ寄って柵に張り付かないよう、柵の外の際で構えさせて撃たせる
// 11/28 19:25 UTC 真田丸の持ち主（K564）：段5 の打って出（真田大助の隊・伊木遠雄の隊）が立つと、携帯の本物の兵が二百八十〜二百九十六（描かずの流し四本）。
//   打って出は丸の内の兵が出た物なので、丸の内の真田の予備（三十二人）のうち、斬り合っていず本人から二十m より遠い者を、遠い順に打って出の分だけ外す（八人は残す）。攻めの数は変えない
function sallyFromReserve(rt, n, extra = 0) {
  // 19:55 UTC：予備は四組（携帯は八人ずつ）に分かれている。一組目だけ見ると八人で止まり、一人も外れていなかった → 全組の兵を合わせて見る
  const all = (rt.army.groups || []).filter((q) => q.name === '丸の内の真田の予備').flatMap((q) => q.units || []);
  if (!all.length) return roomFar(rt, extra);
  const P = rt.player.u.pos;
  let live = all.filter((u) => u.alive && !u.gone).length;
  const d = (u) => Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
  for (const u of all.filter((v) => v.alive && !v.gone && !v.name && v.type !== 'busho' && !v.atk && d(v) > 20).sort((a, c) => d(c) - d(a))) {
    if (n <= 0 || live <= 8) break;
    if (seenNow(rt, u)) continue;   // K1225PF：映っている兵は外さない
    try { rt.army.despawn(u); n--; live--; } catch (e) { /* そのまま */ }
  }
  // 20:05 UTC：外した後、下の埋め（八人に満たない組を埋める）で四十秒のうちに三十二人へ戻っていた → 外した組は外した後の人数までしか埋めない
  for (const q of (rt.army.groups || []).filter((q) => q.name === '丸の内の真田の予備')) q._cap = Math.min(q._cap ?? 8, (q.units || []).filter((u) => u.alive && !u.gone).length);
  roomFar(rt, extra);
}
const K11SCK_ON = !/[?&]k11sck=0\b/.test(globalThis.location?.search || '');
function roomFar(rt, extra) {
  // 20:55 UTC 持ち主（K564）：予備が八人まで減った後も、伊木遠雄の隊と槍の二番手が立つと携帯の本物の兵が二百九十（描かずの流し・段5『持ちこたえろ』）。
  //   越えた分は、本人から百三十m（足りなければ九十m）より遠く斬り合っていない名の無い味方（後ろに控えた徳川の後備え・伊達・南部など）を外して空ける（越前・諏訪原と同じ手）。前線の兵と打って出は減らさない
  const me = rt.player?.u;
  if (!me) return;
  let tot = 0; for (const u of rt.army.units) if (u.alive && !u.gone) tot++;
  // 12/23 20:50 UTC クラウド 真田丸の一時間の持ち主：本物の兵の上限は K1270 で既定 150 になったのに、ここは 250 で見ていて一人も空けず、
  //   打って出の組を書いた人数まで出すと（capKeep・?k11sck）⑤の生きた兵が 193 まで上がった（描かずの探り）→ 今の上限（REALCAP_Q）で空ける（?k11sck=0 で前）
  const capNow = K11SCK_ON && REALCAP_Q ? Math.min(REALCAP_Q, rt.def?.realCap ?? 250) : (rt.def?.realCap ?? 250);
  let over = tot + (extra || 0) - capNow;   // 11/30 クラウドし（K659）：携帯の本物の兵は上限 250 の内に（前は＋十五まで許して山 266）
  const idle = (u) => u.team === me.team && !u.group?.isPlayerSquad && !u.atk && !u.target;
  if (over > 0) over -= pruneFar(rt, me, over, idle, 130);
  if (over > 0) over -= pruneFar(rt, me, over, idle, 90);
  if (over > 0 && K11SCK_ON && REALCAP_Q) over -= pruneFar(rt, me, over, idle, 60);   // 12/23：上限 150 の時は六十m より遠い手の空いた味方も外す（?k11sck=0 で前）
  // 11/30 クラウドし（K659）：味方の遠い名無しが尽きても開戦から 265・段の替わり目に 264〜271（描かず半秒ごとの数え）。
  //   残りは丸の内（本人から百m より遠い塀の内）で待つ真田の予備（三十二人）。斬り合っていない名無しを遠い順に、八人は残して外す（打って出の元は残る）
  if (over > 0) {
    const R = (rt.army.groups || []).filter((q) => q.name === '丸の内の真田の予備');
    const all = R.flatMap((q) => q.units || []);
    let live = all.filter((u) => u.alive && !u.gone).length;
    const d = (u) => Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    for (const u of all.filter((v) => v.alive && !v.gone && !v.name && v.type !== 'busho' && !v.atk && !v.target && d(v) > 100).sort((a, c) => d(c) - d(a))) {
      if (over <= 0 || live <= 8) break;   // 11/30 08:10 UTC クラウドし（K659）：十六→八（打って出の元と同じ。十六だと開戦二十秒の山 257 が残った＝遠くは将の備・撃ち手・櫓だけで外せる名無しが尽きる）
      if (seenNow(rt, u)) continue;   // K1225PF
      try { rt.army.despawn(u); over--; live--; } catch (e) { /* そのまま */ }
    }
    for (const q of R) q._cap = Math.min(q._cap ?? 8, (q.units || []).filter((u) => u.alive && !u.gone).length);
  }
  // 残りは塀の内の遠い真田の名無し（斬り合っていない・据えた撃ち手は pruneFar が外さない）
  if (over > 0) over -= pruneFar(rt, me, over, (u) => u.team !== me.team && !u.atk && !u.target, 120);
  // それでも越える時（打って出・新手の立つ一瞬に 270〜285）：筋書きの組も含め、本人から六十m より遠く斬り合っていない名無しを遠い順に外す。
  //   一組は四人まで残す（組が空になって段の進みを止めない）。将の備・名のある者・撃ち手・本人の組は外さない
  if (over > 0) {
    const L = [], left = new Map();
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.atk || u.target || u.group?.isPlayerSquad || u.type === 'gun' || u.type === 'bow') continue;
      if (K11S2GN && u.group && u.group === rt.flags.s2G && (rt.flags.step || 0) <= 2) continue;
      if (K11S3GD && u.group && u.group === rt.flags.flankGuard && (rt.flags.step || 0) === 3) continue;   // 12/25：③の槍の守りは③の間は外さない   // 12/25：②の東の口の番の槍は柵を引く時まで外さない（下の K11S2GN）
      const dd = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (dd > 60) L.push([dd, u]);
    }
    L.sort((a, c) => c[0] - a[0]);
    for (const [, u] of L) {
      if (over <= 0) break;
      const g = u.group;
      // 11/30 08:20 UTC クラウドし（K659）：将の備（旗本・越前勢・赤備え）も十人は残して外す（前は一人も外さず、開戦二十秒の山 257 が残った）。将と名のある者は上で外さない
      if (g && !left.has(g)) { const n = (g.units || []).filter((v) => v.alive && !v.gone).length; left.set(g, (g.units || []).some((v) => v.alive && !v.gone && (v.name || v.type === 'busho')) ? n - 6 : n); }
      if (g && left.get(g) <= 4) continue;
      if (seenNow(rt, u)) continue;   // K1225PF
      try { rt.army.despawn(u); over--; if (g) left.set(g, left.get(g) - 1); } catch (e) { /* そのまま */ }
    }
  }
}
// 11/28 21:15 UTC 持ち主（K564）：退く段（⑥⑦）の山（携帯の本物の兵 278〜285）は、⑤で打って出た隊（大助・伊木・槍の二番手・東の口）が丸へ引いた後も立ったまま残り、
//   その上に取り残された組・追い討ち・竹束の陣の備が立つ分。打って出は丸の内へ戻った物なので、越えた分だけ、本人から六十m より遠い名の無い者を外す（本人の目の届かない丸の内の際）（将と名のある者は残す）
const K11FQ = new WeakMap();   // 12/23 逃げる行き先を端の内に留める時の入れ物（兵に字を足さない）
// 12/24 21:40 UTC クラウド 真田丸の一時間の持ち主（台帳 14641「立つのは四人のまま」・_k11_s2cap）：①の間（本人が口から百m 余り）に置いた東の口の番の槍九人のうち五人を、
//   打って出の後片付け（sallyHome・本物の兵が上限を越えたら本人の六十m より遠い打って出の兵を外す）が外していた（名が SALLY_RE に入る）。
//   ②が済むまでこの組は外さない（置く時に丸の内の予備から同じ数を外し済み＝山は増えない）。
//   もう一つ：残った四人は鉄砲二・弓二だった（共通の飛び道具の混ぜが槍の足軽を替えた）ので、口から二十五m で立ち止まって撃ち、本人へ寄らなかった。
//   「槍が出てきた」の筋どおり、この組の足軽は替えない（o.keep・数は同じ）。?k11s2kp=0 で前
const K11S2KP = !(typeof location !== 'undefined' && /[?&]k11s2kp=0\b/.test(location.search));
// 12/25 00:30 UTC クラウド 真田丸の一時間の持ち主（14854 の残り「_spawnN 9 なのに立つのは四人」・新しい _k11_s2gone.mjs で despawn の呼び元を書いた）：
//   置いたその半秒に、roomFar の終いの外し（本人から六十m より遠い名無しを遠い順・一組四人まで残す）が九人のうち五人を外し、
//   続いて共通の遠い組の眠らせ（real_focus の sleepFarFor・fujin_place の freeRoom から）がもう一人を眠らせ、柵を引く前に三〜四人しか残らなかった。
//   sallyHome と同じく②が済むまでこの組は外さない・眠らせない（noSleepFar）。置く時に丸の内の予備から同じ数を外し済み＝上限の内のまま。?k11s2gn=0 で前
const K11S2GN = !(typeof location !== 'undefined' && /[?&]k11s2gn=0\b/.test(location.search));
// 01/02 13:40 UTC クラウド 真田丸の一時間の持ち主：④の待ちの印を打って出た槍の所へ置く比べが、段の C（C.x＝undefined）で城の要の C を見ておらず NaN＝いつも柵前だった（紙 docs/specs/k11s4sc_0102.md）
const K11S4SC = !(typeof location !== 'undefined' && /[?&]k11s4sc=0\b/.test(location.search));
// 01/02 15:00 UTC クラウド 真田丸の一時間の持ち主：k11s4sc の後も、④の待ちの印が湧いたばかりの槍（本人から八十m・act 1340 の 522秒 (-96,-40)）を指し、
//   本人が柵前を離れて遠い湧き所へ歩いた。一番近い槍でも四十五m より遠い間は印を柵前に置いたまま（槍が柵前へ寄って来る）。敵の数・強さ・刻・湧く所は同じ。?k11s4far=0 で前（紙 docs/specs/k11s4far_0102.md）
const K11S4FAR = !(typeof location !== 'undefined' && /[?&]k11s4far=0\b/.test(location.search));
const K11S4LEAD = !(typeof location !== 'undefined' && /[?&]k11s4lead=0\b/.test(location.search));   // 12/28：④の打って出の槍は本人の行く手へ回り込む（紙 docs/specs/k11s4lead_1228.md）
const K11S4NL = !(typeof location !== 'undefined' && /[?&]k11s4nl=0\b/.test(location.search));   // 12/28：④の整理する組が無い道でも k11s4hold の待ちを掛ける
const K11S4HOLD = !(typeof location !== 'undefined' && /[?&]k11s4hold=0\b/.test(location.search));   // 12/28：④は整理の後も打って出た槍が本人の六十m 内に居る間は閉じない（紙 docs/specs/k11s4hold_1228.md）
// 12/28 15:20 UTC クラウド 真田丸の一時間の持ち主（14:17 の行の POSLOG 1409-2：④の間 打って出た槍四人が本人の三〜六m に付くのに、本人の脇に味方が一人も居ず
//   一対四で受けずに退き続けた＝④の討0 が六本に三本）：④の間、打って出た槍が二人以上生きて本人の二十五m 内に居る間だけ、先手と二の手の持ち場を本人の左右五m へ移し
//   一緒に受ける（⑤の k11line と同じ型）。槍が離れたら元の持ち場と下知へ戻す。敵の数・強さ・湧き・刻・描く物・兵の出し入れは同じ。?k11s4esc=0 で前（紙 docs/specs/k11s4esc_1228.md）
const K11S4E = { sec: 0 };   // botStat：④で左右に付けた秒
const K11S4ESC = !(typeof location !== 'undefined' && /[?&]k11s4esc=0\b/.test(location.search));
const K11S4ME = !(typeof location !== 'undefined' && /[?&]k11s4me=0\b/.test(location.search));
const K11S4RNG = !(typeof location !== 'undefined' && /[?&]k11s4rng=0\b/.test(location.search));   // 12/27 19時：④の打って出の槍は九十m まで本人を先に（紙 docs/specs/k11s4rng_1227.md）   // 12/27：④の西の口の槍は本人を先に狙う（紙 docs/specs/k11s4me_1227.md）
const K11S3GD = !(typeof location !== 'undefined' && /[?&]k11s3gd=0\b/.test(location.search));   // 12/25：③の西の土塁の槍の守りを上限で削らない（flankFire）
const SALLY_RE = /^(真田大助の隊|伊木遠雄の隊|真田の槍の二番手|東の口の真田の兵|東の口の番の槍)$/;
function sallyHome(rt) {
  const me = rt.player?.u;
  if (!me) return;
  let tot = 0; for (const u of rt.army.units) if (u.alive && !u.gone) tot++;
  let over = tot - (rt.def?.realCap ?? 250);   // 11/30 クラウドし（K659）：＋二十を外し上限の内へ
  if (over <= 0) return;
  const L = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.name || u.type === 'busho' || u.target === me || !SALLY_RE.test(u.group?.name || '')) continue;
    if (K11S2KP && u.group === rt.flags.s2G && (rt.flags.step || 0) <= 2) continue;   // 12/24 21:40：②の東の口の番の槍は柵を引く時まで外さない（下の K11S2KP）
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (d > 60) L.push([d, u]);
  }
  L.sort((a, c) => c[0] - a[0]);
  for (const [, u] of L) { if (over <= 0) break; if (seenNow(rt, u)) continue; try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }   // K1225PF
}
function outsideFence(friends, fa) {
  friends.forEach((f, i) => { if (gone(f) || f.order !== 'attack') return; f.order = 'hold'; f.focus = null; f.fire = true; f.anchor = polar(fa + (i ? 0.12 : -0.12), FENCE_R + 6); });
}
// 12/20 01 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0122-3・562〜587秒 ★★「行き先があるのに20秒動かない兵」九回 前田の新手の足軽 (-14,152)・
//   行き先 (-11,128)・態[軽外・遠止箱]）：上の退きの行き先の寄せ（前の物差し z 101）は、手前の竹束の列（z 98・x −36〜8）と奥の列（z 104・x −40〜2）に
//   前後を塞がれた袋の中で、次の段で前へ出す時に手前の列に塞がれて立った → 袋の x の内は手前の列の前（z 96＝退き口）に置く（数・強さは同じ・?k11wdz2=0 で前）
const K11WDZ2 = !/[?&]k11wdz2=0/.test(globalThis.location?.search || '');
function withdraw(g, dest) {
  g.fixed = false; g.focus = null; g.assault = null; g.keepMoveOrder = true; g.aggro = 3;
  g.fire = false;   // 攻めの合間も射撃を止め、狙い直して柵前に残らない。
  // 11/18 クラウドす（renraku 1955）：要を行き先そのものに置くと、army_groups の move は要が着いた物と見て遠くの兵が持ち場を引かれず立ち尽くす。
  //   要は今いる所の写しにして、行き先へ歩かせる（b_osaka.js の anchorWalk と同じ）
  const c = g.count ? g.center() : dest;
  // 12/19 15:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1509-3・822秒 ★「行き先があるのに20秒動かない兵」山崎長徳の組の侍・move・
  //   行き先 (-7,160)・(-14,152)・態[軽外・遠止箱]）：竹束の陣への退きの行き先（RETREAT0.z＋6〜8）が奥の竹束の列（前の物差し z 104・x −40〜2）の上に
  //   落ち、当たりの箱に塞がれた → 列の上に落ちる行き先は、手前の列（z 98）との間の空き（前の物差し z 101）へ寄せる（数・強さは同じ・?k11wdz=0 で前）
  if (dest && dest.x > -43 && dest.x < 5 && dest.z > KW.wz(102.3) && dest.z < KW.wz(106) && !/[?&]k11wdz=0/.test(globalThis.location?.search || '')) dest = { x: dest.x, z: KW.wz(K11WDZ2 && dest.x > -36 && dest.x < 8 ? 96 : 101) };
  //   同じ流し 1519-2・623秒：井伊直孝の赤備えの侍が置盾の列（前の物差し z 108・x −62〜−44）の手前 (-49,167) で、列の奥の行き先 (-48,179) へ塞がれた
  //   → 置盾の列の奥へ落ちる行き先は、列の手前（前の物差し z 106）に置く
  if (dest && dest.x > -65 && dest.x < -41 && dest.z > KW.wz(107) && !/[?&]k11wdz=0/.test(globalThis.location?.search || '')) dest = { x: dest.x, z: KW.wz(106) };
  g.order = 'move'; g.dest = dest; g.anchor = { x: c.x, z: c.z };
  // 11/11 bot act：柵を打つ段の外で柵を破る組が全軍の寄せ（all_out）に拾われ、東の柵の前 (46,-38) で二十秒以上止まった。打つ下知までは持ち場に置く
  if (g.name === '柵を破る組') g.stay = true;
  for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
}
// 攻めの合間も最後の撤収も、自分の組に残った攻撃命令を解いて本人へ戻す。
function recallSquad(rt) {
  for (const g of rt.squadGroups || []) if (g.count) {
    g.order = 'follow'; g.focus = null; g.assault = null;
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
  }
}
// 休みの段（立て直し）で、自分の組の手負いを手当てして旗の元へ戻す。後ろへ下がった兵が残ったまま次の攻めに入ると、
// 「突撃」を出しても組の四人とも動けない（11/18 クラウドす：act bot 183・310・317秒、三回に二回）
function tendSquad(rt) {
  for (const g of rt.squadGroups || []) if (g.count) for (const u of g.units) {
    if (!u.alive || u.gone || u.dying || u.isPlayer) continue;
    // 11/18 クラウドす act bot：西の横矢で組の三人とも逃げ・浅手で離れ、190秒の「突撃」に一人も付かなかった。
    //   攻めの合間の立て直しで、逃げた者は旗のもとへ戻し、浅手で下がった者は列へ（天王寺の合流と同じ。倒れて手当てを待つ者はそのまま）
    if (u.fleeing) { u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined; }
    if (u.woundOut && u.woundOut.t !== Infinity && !u.invuln) { u.woundOut = null; u.noTarget = false; }
    if (u.rearWound) { u.rearWound = null; u.target = null; u.atk = null; u.aiT = 0; }
    u.subBack = false;
    if (u.hp < u.maxHp * 0.6) u.hp = u.maxHp * 0.6;
  }
}
// 攻めの最中（②〜⑤の段）に逃げた組の者を、十秒おきに旗のもとへ呼び戻す（手当てはしない）。
//   11/18 クラウド 持ち主 act bot 235秒：西の横矢で組の六人のうち逃げ二・手負い四で、「突撃」に一人も付かなかった（休みの段まで戻らない）
// 11/18 22:50 クラウド持ち主 act bot：討ち取り14でも受けた傷は鉄砲32・刃0（刃の行方 {}）。本人の四歩内の真田の槍が、
//   本人より遠い味方を狙ったまま本人の脇を素通りしていた（寄った訳「的味3〜6 attack」）。前田編（b_osaka.js closeSwing）と同じく、
//   三歩半内で本人より遠い味方を狙う兵は、二人まで本人へ向き直る（命が五割半を割ったら向けない・塀越しは向けない・②〜⑤だけ）
function closeSwing(rt, dt) {
  const F = rt.flags;
  if ((F._csT = (F._csT || 0) - dt) > 0) return;
  F._csT = 0.5;
  const P = rt.player && rt.player.u, A = rt.army;
  if (!P || !P.alive || F.ending || F.step < 2 || F.step > 5 || P.hp < P.maxHp * 0.55) return;
  let n = 0;
  const cand = [];
  for (const u of A.units) {
    if (!u.alive || u.team !== 1 || u.isStruct || u.fleeing || u.woundOut || u.downed) continue;
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z;
    if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
    if (u.target === P) { n++; continue; }
    if (!u.sidearm && (u.type === 'gun' || u.type === 'bow')) continue;
    const g = u.group;
    if (!g || g.routed || g.stay || g.noEngage || g.peaceful || g.home || (g.order !== 'attack' && g.order !== 'hold')) continue;
    const d = Math.hypot(dx, dz), t = u.target;
    // 目の前で狙いを失った槍兵も応戦する。退く組や持ち場を離れない組は追わせない。
    if (d > 3.5 || (t && (t.isStruct || t.isPlayer || Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < d + 1.5))) continue;
    if (A.wallBetween && A.wallBetween(u.pos, u.team, P.pos)) continue;
    cand.push(u);
  }
  for (const u of cand) { if (n >= 2) break; u.target = P; u.watch = null; u.aiT = 1.2; n++; }
}

// 11/18 23:20 クラウド持ち主 act bot 251秒：西の (-70,46) で名の無い守りの円陣が四人に減っても円陣のまま attack で二十秒立った
//   （前田編 b_osaka.js smallRing と同じ）。四人では大将を囲めない→円陣をやめ、槍の横の列で打って出る形に返す
function smallRing(rt) {
  const F = rt.flags;
  if (F._smallRingT != null && rt.t - F._smallRingT < 2) return;
  F._smallRingT = rt.t;
  for (const g of rt.army.groups || []) {
    if (g.team !== 0 || g.formation !== 'ring' || !g.count || g.count > 4 || g.isPlayerSquad) continue;
    g.noRing = true; g.formation = 'yari';
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
}

function rallySquad(rt) {
  let n = 0;
  // 11/18 クラウドす act bot 354秒：十五人の組が二人まで減り頭も討たれると、呼び戻した同じコマで共通の崩れ判定（生き残り÷初めの人数）が
  //   また崩し、二人は129秒から丸の外を逃げ続けて「突撃」に付かなかった→ 呼び戻した残りを一つの小さな組に数え直す（初めの人数を詰める）
  for (const g of rt.squadGroups || []) if (g.count && g.routed) {
    g.routed = false; g.rallied = true; g.morale = Math.max(g.morale || 0, 60); n++;
    // 11/18 23:15 クラウド持ち主 act bot 163秒：七人のうち手負いで退いた二人も生き残りに数えて初めの人数を詰め、共通の崩れ判定（傷で退いた者は
    //   数えない・士気＝100−130×欠け）が士気二十余りで同じ組をすぐまた崩した（逃6・敵との距離75m）→ 傷で退いた者を除いて数え、七割で詰める
    const alive = g.units.filter((u) => u.alive && !u.gone && !u.woundOut && !u.downed).length;
    if (alive && g.initial > alive) g.initial = Math.min(g.initial, Math.ceil(alive / 0.7));
  }
  for (const g of rt.squadGroups || []) if (g.count) for (const u of g.units) {
    if (!u.alive || u.gone || u.dying || u.isPlayer || !u.fleeing) continue;
    u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined;
    u.target = null; u.moveTo = null; u.aiT = 0;
    n++;
  }
  if (n) for (const g of rt.squadGroups || []) if (g.count) { g.morale = Math.max(g.morale || 0, 60); if (g.order !== 'attack') g.order = 'follow'; }
  return n;
}
// 12/27 17:15 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず speed4 1707：④の入り (380秒) に本人の息 10・④の百秒ずっと 2〜15、
//   打って出た槍七人に二〜五m で追われ命百のまま『疲れ』で退き続けて④の討0）：息継ぎの段（rest）で命は九割へ戻すのに息は戻さず、段の五秒を歩くと息は戻らなかった。
//   この戦の息継ぎの段の入りで、息も八割五分まで整える（敵・数・刻・描く物は同じ・?k11rsta=0 で前・紙 docs/specs/k11rsta_1227.md）
const K11RSTA = !/[?&]k11rsta=0\b/.test(globalThis.location?.search || '');
const rest = (o) => { const fn = o.fn; return DP.rest({ ...o, fn: (rt2, m) => { tendSquad(rt2); if (K11RSTA && o.heal !== 0) { const pl = rt2.player; if (pl?.u?.alive && pl.maxSta) pl.sta = Math.max(pl.sta || 0, pl.maxSta * 0.85); } if (fn) fn(rt2, m); } }); };
// 柵の外の行き先へは、柵を横切る弦でなく外周を歩く。
// 位置を少し滑らせるだけでは、次の歩みが元の行き先へ戻してしまう。
function fenceWay(army, u, want) {
  const g = u.group;
  if (!want || u.team !== 0 || u.isPlayer || u.fleeing || u.downed || u.woundOut || u.climb || u.perch ||
      !g || g.fixed || g.stay || g.order === 'assault' || u.atk || u.swing) return want;
  if (u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < (u.range || u.reach || 2) + 2) return want;
  const r = rOf(u.pos.x, u.pos.z), a = angOf(u.pos.x, u.pos.z);
  if (r < FENCE_R || r > FENCE_R + 24 || Math.abs(a) > SPAN) return want;
  const q = UX(u)._fenceWay || (UX(u)._fenceWay = { x: 0, z: 0, y: 0, at: -1, gx: Infinity, gz: Infinity, active: false });
  let goal = want;
  // 追従の避け足が現在地を返した時も、本人の組の持ち場を見失わない。
  if (g.isPlayerSquad && g.order === 'follow' && Math.hypot(want.x - u.pos.x, want.z - u.pos.z) < 0.8) {
    goal = g.slotPos(u.slot, g.initial, UX(u)._sanadaFollow || (UX(u)._sanadaFollow = { x: 0, z: 0 }));
  }
  if (rOf(goal.x, goal.z) < FENCE_R || Math.hypot(goal.x - u.pos.x, goal.z - u.pos.z) < 1) return want;
  if (q.at > army.time && Math.hypot(goal.x - q.gx, goal.z - q.gz) < 1 && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 0.8) return q.active ? q : want;
  q.at = army.time + 0.4; q.gx = goal.x; q.gz = goal.z; q.active = false; q.y = u.pos.y;
  let da = angOf(goal.x, goal.z) - a;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  // 中心の線が通っても、柵すれすれの弦では兵や馬の幅が当たる。
  const brushes = Math.abs(da) > 0.18 && rOf((u.pos.x + goal.x) / 2, (u.pos.z + goal.z) / 2) < FENCE_R + 2;
  if (!brushes && localClear(army, u.pos, goal)) {
    if (goal === want) return want;
    q.x = goal.x; q.z = goal.z; q.active = true; return q;
  }
  const nextA = a + Math.sign(da) * Math.min(Math.abs(da), 0.12);
  const nextR = Math.max(r, FENCE_R + 6), scale = nextR * sq(nextA);
  q.x = C.x + Math.sin(nextA) * scale; q.z = C.z + Math.cos(nextA) * scale;
  // 門・破れ口へ直に通れる時は上で通す。迂回でも柵や土塁を越えない。
  q.active = localClear(army, u.pos, q);
  return q.active ? q : want;
}
// 破城隊は遠い敵を追わず柵へ取り付く。目の前の敵への応戦は共通の門破り判断に任せる。
function ramOrder(g, T) {
  g.fixed = false; g.far = false; g.focus = null; g.keepMoveOrder = false; g.stay = false;
  g.order = 'assault'; g.formation = 'line'; g.aggro = 2; g.dmgMult = 2.2;
  const a = angOf((T.seg[0] + T.seg[2]) / 2, (T.seg[1] + T.seg[3]) / 2);
  g.anchor = polar(a, FENCE_R + 5); g.dest = null; g.facing = a + Math.PI;
  // 前の攻め口から呼び戻した兵も、柵の内を横切らず外の弧から取り付く。
  g.assault = (u) => {
    if (!T.alive || T.invuln) return null;
    if (!u) return T;
    const ua = angOf(u.pos.x, u.pos.z), da = a - ua;
    if (Math.abs(da) > 0.2) {
      const q = UX(u)._ramWay || (UX(u)._ramWay = { x: 0, z: 0 });
      const na = ua + Math.sign(da) * Math.min(0.16, Math.abs(da));
      const nr = Math.max(FENCE_R + 7, rOf(u.pos.x, u.pos.z)) * sq(na);
      q.x = C.x + Math.sin(na) * nr; q.z = C.z + Math.cos(na) * nr; return q;
    }
    return T;
  };
  g.assault.gateOnly = true;
  for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
}
const PORT = (s) => polar(s * GATE, FENCE_R + 1);
// 12/05 08:40 UTC クラウド b_osaka 持ち主（07:57 の残り・⑤の伊木の討ち取り0〜1）：一秒ごとの記録で伊木遠雄の隊は西の口の外 (-54,-25) から
//   持ちこたえる本人 (20,20) へまっすぐ向かい、その線が丸の南西の外の柵を横切るので柵に当たって四十秒で十m しか寄れなかった（81〜94m のまま）。
//   口を出たら柵の外の南西 (-30,14) へ回ってから本人へ掛かる（人数・強さ・出所は同じ・?k11iki=0 で前）
const IKI_WP = KW.fw(-30, 14);
const IKI_ON = !/[?&]k11iki=0/.test(globalThis.location?.search || '');
const DAI_ON = !/[?&]k11dai=0/.test(globalThis.location?.search || '');
// 12/23 クラウド b_osaka 持ち主：打って出た槍の組を、駆け足の move で本人の八m 手前まで寄せてから attack で掛からせる（attack の据えは歩みが遅く、四十m 先で段が切れていた）
// 12/23 07:30 同じ持ち主：via（通り道の点）を渡すと、まずその点を順に回ってから本人へ寄る（口の脇から真っすぐ寄ると柵に当たって詰まる・ikiRoute と同じ訳）
function chargeToPlayer(rt, g, dur, via, lead) {
  const P0 = () => rt.player?.u;
  g._chArr = false;
  const way = (via || []).slice(), n0 = g.count;
  const back = () => { if (g._chArr || gone(g)) return; g._chArr = true; g.noFrontline = false; g.noNudge = false; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; const P = P0(); if (P?.alive) g.focus = P; for (const u of g.units) { u.moveTo = null; u.aiT = 0; } };
  const go = () => { if (g._chArr) return; const P = P0(); if (!P?.alive || gone(g)) return back(); const c = g.center(), dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
    if (via && g.count <= n0 - 2) return back();   // 寄る間に二人討たれたら、その場で斬り返す（move の間は手向かわず、味方に削られていた）
    while (way.length && Math.hypot(c.x - way[0].x, c.z - way[0].z) < 10) way.shift();
    if (d < 12) return back();
    // k11s4lead：本人が段の印へ歩いている時は、本人の背でなく本人の行く手（印へ向けて十m 先）へ回り込ませる（追うだけだと同じ向きに離れて間が縮まらない）
    const L = !way.length && lead ? lead() : null, ld = L ? Math.hypot(L.x - P.pos.x, L.z - P.pos.z) : 0;
    const w = way.length ? way[0] : ld > 8 ? { x: P.pos.x + (L.x - P.pos.x) / ld * Math.min(ld, 10), z: P.pos.z + (L.z - P.pos.z) / ld * Math.min(ld, 10) } : { x: P.pos.x + dx / d * 8, z: P.pos.z + dz / d * 8 };
    g.fixed = false; g.noFrontline = true; g.noNudge = true; g.order = 'move'; g.dest = w; g.anchor = { x: w.x, z: w.z }; g.keepMoveOrder = true; g.focus = null;
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; } };
  for (let k = 0; k * 1.5 < dur; k++) rt.after(k * 1.5, go);
  rt.after(dur, back);
}

function ikiRoute(rt) {
  const g = (rt.army.groups || []).find((q) => q.team === 1 && !gone(q) && q.name === '伊木遠雄の隊');
  if (!g || g._ikiGo || rt.flags.step !== 5) return;
  // 08:50 の流し：口の外 (r47) に生まれて本人の持ち場へ向かうと、口の脇から柵の輪の内（空堀の柵と外の柵の間）へ入り、輪の外し（_ringOut）で
  //   (-38,-15) に詰まって段の終わりまで出られなかった。輪の内に居れば輪の外しに任せて待ち、外なら まず口の真外 (r55)、次に南西 (-30,14) へ
//   08:53 の流し：r47 で立てても組の広がりで輪の内へ入ったので、出所も口の真外 r54（本人から七十m 余り・柵の外）にした
  if (g._ringOut) { if ((g._ikiW = (g._ikiW || 0) + 1) < 16) rt.after(1, () => ikiRoute(rt)); return; }
  g._ikiGo = true;
  // 12/05 09:20 UTC クラウド b_osaka 持ち主（09:03 の残り・着くのが段の三十秒目）：出所はもう口の真外なので一つ目の点（r55）を外し、
  //   南西の点の後は「本人の八m 手前」まで駆け足の move で寄せてから掛かる（attack の寄りは遅く、六十m 手前で段が切れていた）
  //   一秒ごとの記録：口を出て四秒で前線の組み合わせ（frontline_density の clash）が move を attack に替え…と見たが、替えていたのは段の寄せ直し（b_depth.js nudge・八秒ごとに段の場所から三十m 外の組を attack へ）。回る間は両方から外す
  const ord = g.order, t0 = rt.t, way = [IKI_WP, null];
  const nearP = () => { const P = rt.player?.u; if (!P?.alive) return IKI_WP; const dx = IKI_WP.x - P.pos.x, dz = IKI_WP.z - P.pos.z, d = Math.hypot(dx, dz) || 1; return { x: P.pos.x + dx / d * 8, z: P.pos.z + dz / d * 8 }; };
  let k = 0;
  const back = () => { if (g._ikiArr) return; g._ikiArr = rt.t; g.noFrontline = false; g.noNudge = false; if (g._ringOut) return; g.order = ord === 'move' ? 'attack' : ord; g.dest = null; g.keepMoveOrder = false; g.onArrive = null; const P = rt.player?.u; if (P?.alive) g.focus = P; for (const u of g.units) { u.moveTo = null; u.aiT = 0; } };
  const go = () => { const w = way[k] || nearP(); g.noFrontline = true; g.noNudge = true; g.order = 'move'; g.dest = { x: w.x, z: w.z }; g.anchor = { x: w.x, z: w.z }; g.keepMoveOrder = true; g.focus = null; for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; } };
  go();
  const tick = () => {
    if (g._ikiArr || gone(g)) return;
    if (g._ringOut || rt.t - t0 > 24 || rt.flags.step !== 5) { back(); return; }
    const c = g.center(), w = way[k] || nearP();
    if (!way[k]) { g.dest = { x: w.x, z: w.z }; g.anchor = { x: w.x, z: w.z }; }   // 本人が動けば一秒ごとに追う
    if (Math.hypot(c.x - w.x, c.z - w.z) < 7) { if (++k >= way.length) { back(); return; } go(); }
    rt.after(1, tick);
  };
  rt.after(1, tick);
}
const L_FENCE = [-0.84, -0.72];                     // 第二の攻めで打ち倒しかける西の柵の一間（角）
// K486（kaito 11/20「正面に突っ込んでも何もできない。竹束を持って皆で前へ進み、柵を壊す」）：第一の攻め（②）で竹束の組と引き倒す正面の東の一間
const F3_FENCE = [0.14, 0.26];
const K486R = !/[?&]k486ram=0\b/.test(globalThis.location?.search || '');   // 12/19：柵を破る組を①から本人と一緒に進める（begin の注）
// K486 12/25 kaito2 毎時二（描かずの記録 _k486_probe.mjs・今の main）：①が短くなり（篠山まで二十三秒）、柵を破る組は歩み（一秒に二m 足らず）のまま本人の駆けに置いて行かれ、
//   ②の寄せの間ずっと本人の五十七〜七十六m 後ろに居た（十五m 内に竹束の居たコマ 44 中 16・それも後から出る二つ目の組）。
//   → ①と②の寄せの間、本人から十六m より離れた組は駆け足（u._catchRun・g.footRunCap 5.2）で追い付き、十一m 内に戻れば歩みへ戻る。数・強さは同じ（?k486b=0 で前）
const K486B = !/[?&]k486b=0\b/.test(globalThis.location?.search || '');
function ramCatch(rt) {
  const F = rt.flags, g = F.ram, on = K486B && F.step <= 2 && !F.breaking && !F.ending && !gone(g);
  let run = false;
  if (on) { const c = g.center(), p = rt.player.u.pos, d = Math.hypot(c.x - p.x, c.z - p.z); run = d > (g._k486run ? 11 : 16); }
  //   要の歩み（army_groups の move・控えの滑り）は g.speed までなので、駆ける間は g.speed も上げる（戻す時に元へ）
  if (g && !!g._k486run !== run) { g._k486run = run; g.footRunCap = run ? 5.2 : 0; if (run) { g._k486sp = g.speed; g.speed = 5.2; } else g.speed = g._k486sp; for (const u of g.units) u._catchRun = run ? 5.2 : 0; }
  //   ①の間は、始めの陣からまっすぐ北 (34,150) で陣の置き物に塞がれて十秒余り足踏みしていた（半秒ごとの記録：歩みは一秒に四m・心は動かず）
  //   → 行き先を篠山の陰に決め打ちせず、本人の右後ろ七m を付いて歩く（篠山の南の陰より先へは出ない＝12/19 と同じ止まり）
  if (on && F.step === 1 && !F._k486rest) {
    const p = rt.player.u.pos;
    g.stay = true; g.fixed = false; g.order = 'hold'; g.focus = null; g.dest = null; g.keepMoveOrder = false; g.facing = Math.PI;
    g.anchor = { x: p.x + 7, z: Math.max(p.z + 4, SASA.z + SASA.r + 2) };
  }
  if (on) rt.after(0.5, () => ramCatch(rt));
}
// 正面の一間を倒す：消さずに外へ倒れたまま残す（柵の当たりは残り、柵の内の帯へは入れない。11/21 act bot：消した破れ口から本人が帯へ入り、③で塀の下に留まって撃ち倒された）
function fell3(rt) {
  const T = rt.flags.target3;
  if (!T || !T.alive || T.fallen) return;
  T.fallen = true; T.invuln = true; T.hp = Math.max(1, T.maxHp * 0.1);
  sfx('wood', 1.2); rt.unmark('fence');
  rt.say('足軽', '柵が倒れたぞ！　……じゃが倒れた杭と堀で前が詰まる！', 3);
}
// 退く段で本人が外の柵の内（堀と柵の間・塀の足元）にいる時の、外への道の一歩。ピンと素直な遊び手（withdrawWay）が同じ道を使う。
//   11/18 クラウド 持ち主 act bot（1080秒の失敗が二度）：⑦で本人が塀の足元 (-30,-38) から丸の裏 (10,-70) へ塀沿いに回り続け、竹束の陣へ戻れなかった。
//   遊び手はピン（破れた柵）でなく行き先へまっすぐ歩き、柵に当たるたびに横へ逸れて輪を回っていた → 輪の内側（柵の内の際）を破れ口まで歩き、そこから外へ
const K11OUTEND = !/[?&]k11outend=0\b/.test(globalThis.location?.search || '');
function outStep(F, p, q = {}) {
  const r = rOf(p.x, p.z), a = angOf(p.x, p.z);
  if (!(r < FENCE_R - 0.5 && r > WALL_R - 1.5)) return null;
  // 11/18 クラウド 持ち主 act bot（773秒で倒れた）：退く段で本人が空堀の底の柵（STEP2.r0+0.8・壊せない）の内＝塀の足元と一の堀に入ると、
  //   外の柵の破れ口へ外向きに歩いて底の柵に当たり、柵沿いを二百秒這って東の口の槍衆に囲まれた（跡 (33,-51)→(31,-27)）。
  //   底の柵の切れ目（左右の口の前・両の端）まで堀の中の段を回り、そこから外の帯へ出る（外の帯からは下の破れ口への道）
  // 11/19 クラウド 持ち主 act bot（1080秒の失敗）：⑦で本人が東の石垣の虎口の前の堀の底 (38,-14) に十分余り留まった。東の口の前は
  //   外の帯の上りが石垣の崖（FENCE_R-1.6〜-0.6）で、口の道の一歩（STEP2.r1+1.2）が崖の中＝登れず滑り戻り、帯の道（STEP2.r1+0.8）も崖の足で滑って
  //   口の枝と帯の枝を行き来した → 口の枝は底の柵の線の際（STEP2.r0+1.4 より内）だけ、東の石垣の前は堀の底（STEP2.r1-0.4）を歩く
  // 11/19 05:50 UTC クラウド 持ち主（b_osaka 持ち主の 05:42 の見立て）：判定が角0.17〜1.77 と広く、正面の脇 (13,4)（角0.29）でも帯の道を堀の底に置き、そこで二百秒動けなかった
  //   → 崖の石垣（下の stone(FENCE_R-0.6, GATE-0.05, GATE+0.4)）の掛かる角だけに絞る
  const eastStone = a > GATE - 0.1 && a < GATE + 0.45, bandR = eastStone ? STEP2.r1 - 0.4 : STEP2.r1 + 0.8;
  if (r < STEP2.r0 + 0.2 || r < STEP2.r0 + 1.4 && Math.abs(Math.abs(a) - GATE) < 0.09) {
    let ca = GATE, cd = Infinity;
    // k11outend（12/27 12:40 UTC クラウド 真田丸の一時間の持ち主・act bot --mobile 1217 の失敗 1261秒）：⑤の「避」で東の口から堀の底へ入った本人が、
    //   丸の裏の端 (31,-70)（角2.34）で六百秒動けなかった。底の柵の端（SPAN-0.04）は K362 の帯を閉じる柵（±(SPAN-0.1)・塀の足元〜外の柵）の向こうで、
    //   退きの印『破れた柵』が閉じた柵の奥 (27,-70) を指し続けた → 端の出口は外し、左右の口だけを出口にする（?k11outend=0 で前・紙 docs/specs/k11outend_1227.md）
    for (const g of K11OUTEND ? [GATE, -GATE] : [GATE, -GATE, SPAN - 0.04, 0.04 - SPAN]) { const d = Math.abs(Math.atan2(Math.sin(g - a), Math.cos(g - a))); if (d < cd) { cd = d; ca = g; } }
    const dc = Math.atan2(Math.sin(ca - a), Math.cos(ca - a));
    if (Math.abs(dc) < 0.07) return Object.assign(q, polar(ca, ca > 0 && Math.abs(ca - GATE) < 0.8 ? STEP2.r1 - 0.4 : STEP2.r1 + 1.2));
    return Object.assign(q, polar(a + Math.sign(dc) * Math.min(Math.abs(dc), 0.3), Math.min(Math.max(r, STEP1.r1 + 0.6), STEP2.r0 - 0.4)));
  }
  const gaps = [];
  if (F.target && !F.target.alive) gaps.push(0);
  if (F.target2 && !F.target2.alive) gaps.push((L_FENCE[0] + L_FENCE[1]) / 2);
  for (const g of F.extraGaps || []) gaps.push(g);   // 11/19 前田編（b_osaka.js の outUnstick）：退く段で柵の際に詰まった本人の脇で引き倒した一間
  if (!gaps.length) gaps.push(0);
  let ba = gaps[0], bd = Infinity;
  for (const g of gaps) { const d = Math.abs(Math.atan2(Math.sin(g - a), Math.cos(g - a))); if (d < bd) { bd = d; ba = g; } }
  let da = Math.atan2(Math.sin(ba - a), Math.cos(ba - a));
  if (Math.abs(da) < 0.04) return Object.assign(q, polar(ba, FENCE_R + 5));
  const o = polar(a + Math.sign(da) * Math.min(Math.abs(da), 0.3), eastStone ? bandR : Math.min(Math.max(r, bandR), FENCE_R - 1.5));
  return Object.assign(q, o);
}
const RALLY0 = { x: 12, z: 32 }, RALLY = KW.fw(RALLY0.x, RALLY0.z);                     // 攻めの合間に退いて組を立て直す所（篠山の北の麓。櫓の狙いの外）
const LIVE_MAX = 250;                               // 本物の兵は両軍で二百五十ほどまで
// 生存したまま搬送された者・戦闘不能の者は、戦う兵の枠を空ける。
const liveN = (rt) => rt.army.units.reduce((n, u) => n + (u.alive && !u.gone && !u.dying && !u.downed && !u.evacuatedWound && !u.woundOut && !u.isStruct && !u.isPlayer ? 1 : 0), 0);

// 家ごとの見た目（足軽は御貸具足の色。名のある武将は kacchu_data の甲冑）
const SANADA = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };
const MAEDA = { flag: 'maeda' };
const II = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'ii' };
const ECHI = { flag: 'tokugawa' };
const TK = 0x24221f;
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));

// ---- 地形：上町台地の起伏（国土地理院）に、真田丸の土塁・空堀・惣構の堀を削り込む ----
const XY = 4, DEM0 = demSample(DEM, C.x * XY, C.z * XY);
function natural(x, z) {
  const h = (demSample(DEM, x * XY, z * XY) - DEM0) * 0.32;
  // 丸と寄せ手の地（篠山まで）は均して、起伏は外側だけ
  const near = clamp01((rOf(x, z) - 70) / 60) * clamp01((Math.hypot(x - SASA0.x, z - SASA0.z) - 40) / 50);
  return h * Math.max(near, 0.15);
}
function height(x, z) {
  let h = natural(x, z) + 0.25 * Math.sin(x * 0.04) * Math.cos(z * 0.03) + 0.15 * Math.sin(z * 0.06 + x * 0.02);
  h += 6 * gauss(x, z, SASA0.x, SASA0.z, 260);
  // K355（11/17 iMac n-look-face・真田図鑑）：徳川方は丸からの鉄砲を避けるため、前に築山を盛った。西の野に一つ
  //   （篠山・退き口・攻め手の道から離し、塀と櫓の撃ち下ろしは変えない）
  h += 1.8 * gauss(x, z, -52, 66, 55);   // ゲームの 1 は実の 4m：高さ約7m・差し渡し約30m
  const r = rOf(x, z), a = Math.abs(angOf(x, z));
  const inArc = clamp01((SPAN + 0.15 - a) / 0.2);
  // 段々：丸の内（LV.maru）→ 切岸 → 上の段 → 切岸 → 下の段 → 外の野。塀の足もとは土塁で少し高い。段の面は内へわずかに凹む（空堀の底）
  // 東の石垣の虎口の前だけ、切岸を石垣の丈で切り立てる（11/14 クラウドさ K289：なだらかな土の斜面が石の面を覆い、石が切れ端に見えた）
  const wE = clamp01((0.75 - Math.abs(angOf(x, z) - GATE)) / 0.2);
  const sE = (a, b, a2, b2) => ss(a, b, r) * (1 - wE) + ss(a2, b2, r) * wE;
  const st = LV.s2 * (1 - sE(STEP2.r1, FENCE_R - 0.6, FENCE_R - 1.6, FENCE_R - 0.6)) + (LV.s1 - LV.s2) * (1 - sE(STEP1.r1, STEP2.r0, STEP1.r1, STEP1.r1 + 1)) + (LV.maru - LV.s1) * (1 - sE(WALL_R + 0.6, STEP1.r0, WALL_R + 0.6, WALL_R + 1.6))
    + 0.6 * clamp01(1 - Math.abs(r - WALL_R) / 1.6) - 0.35 * trap(Math.abs(r - (STEP1.r0 + STEP1.r1) / 2), 1.2, 1) - 0.35 * trap(Math.abs(r - (STEP2.r0 + STEP2.r1) / 2), 1.2, 1);
  // 丸の後ろ（北）：丸の台は四方とも同じ高さで、後ろにも空堀を巡らす（『諸国古城之図』「摂津真田丸」は丸を堀で囲んだ独立の城に描く。
  //   千田嘉博の復元も独立した丘の上の城。11/6 BV「後ろから真田丸に入れてしまう」）
  const back = (LV.maru + 0.6 * clamp01(1 - Math.abs(r - WALL_R) / 1.6)) * (1 - ss(WALL_R + 0.6, WALL_R + 4, r)) - 3.2 * trap(Math.abs(r - (WALL_R + 8)), 3, 2);
  h += st * inArc + back * (1 - inArc);
  h -= 4 * trap(Math.abs(z + 92), 6, 3) * (Math.abs(x) > 18 ? 1 : 0);   // 惣構の堀（丸の後ろ）
  return h;
}

// ---- 城の小道具（形は束ねて一つに） ----
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function mesh(parts, block = true) {
  const m = new THREE.Mesh(mergeGeometries(parts), MAT);
  m.castShadow = true; m.receiveShadow = true; m.userData.camBlock = block;
  return m;
}
// 惣構の土塀と隅櫓（丸の後ろ）。大坂城の本丸・二の丸と五重の天守は osaka_far.js（中井家の本丸図・『大坂冬の陣図屏風』）で北の奥に大きく
// 12/12 重さ（全アカウント最優先）真田丸の持ち主：近い形は東西の塀と櫓六つを一つに束ね（三角 14.2万・六回）、本人が西の端から七十m に居るだけで
//   二百m 先の東の塀まで細かい形で描いていた（200秒の draw_probe で一コマ 73万三角の二割）。東と西で別の LOD にし、遠い側は粗い形に（?k1212sg=0 で前）
const SG2 = !/[?&]k1212sg=0/.test(globalThis.location?.search || '');
function osakaCastle(...a) { return drainSteps(osakaCastleK(...a)); }
function* osakaCastleK(world) {
  if (!SG2) return osakaCastleHalf(world, [[-170, -22], [22, 170]], [-150, -90, -30, 30, 90, 150]);
  const out = new THREE.Group(), W = osakaCastleHalf(world, [[-170, -22]], [-150, -90, -30]), E = osakaCastleHalf(world, [[22, 170]], [30, 90, 150]);
  out.add(W, E); out.userData.lod = [{ ...W.userData.lod, x0: -170, x1: -22 }, { ...E.userData.lod, x0: 22, x1: 170 }]; out.userData.noFreeze = true;
  return out;
}
function osakaCastleHalf(world, walls, towers) {
  const g = new THREE.Group();
  // 惣構の土塀は抜けられない（前は形だけで、塀を抜けて隅櫓の裏へ回れた。一8・十一2）
  for (const [a, b] of walls) { g.add(dobei(world, [a, -100, b, -100], { hikae: -1, shikkui: true, noKit: true })); solidSeg(a, -100, b, -100, 0.35); }
  // 戸口と石段は城の内（北）へ向ける。前は南（徳川の側）に付き、惣構の外から敵の櫓へ入れた（十一2）
  for (const wx of towers) g.add(sumiyagura(world, wx, -102.5, { w: 6, d: 5, base: 1.4, rot: Math.PI, noKit: true }));
  // 11/22 K564 真田丸の持ち主：部品の棚（kit）は面の予算で八つの内の一つ（東の土塀・細かい形12.7万面・粗い形6.7万面）だけが入り、西の土塀と隅櫓六つは手作りのまま。
  //   本人から二百m 先の塀一本に一コマ九万面を描き、東西で塀の見た目も違った。八つとも手作りの形に揃える（noKit）
  for (const m of [g, ...g.children]) m.userData.camBlock = false;
  // 11/22 K564 真田丸の持ち主：八つで約十五万面（土塀一本 3.8万・隅櫓一つ 1.3万）。本人は多くの時を丸の南（百二十〜二百四十m 先）で過ごし、
  //   その先の塀に一コマ十五万面（影も。束ね一つで縁が画面の外でも描く）。遠い時は同じ寸法・同じ色の粗い形（塀・笠・腰の石・櫓の二重と屋根）に替える（sogamaeLod）
  const out = new THREE.Group(), near = mergeSameMat(g), far = sogamaeFar(world, walls, towers);
  far.visible = false; out.add(near, far); out.userData.lod = { near, far };
  out.userData.noFreeze = true;   // 止まった物の束ね（static_freeze）に入ると、二つの形の出し入れが効かない
  return out;
}
// 惣構の遠い時の形：土塀は九m ごとに腰の石・漆喰の壁・長押・切妻の瓦の笠・棟、隅櫓は石の台・一重・屋根・二重・屋根
function sogamaeFar(world, walls, towers) {
  const parts = [], H = 2.3;
  const box = (hex, x, y, z, w, h, d, rx = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (rx) b.rotateX(rx); b.translate(x, y, z); parts.push(paint(b, hex)); };
  for (const [a, b] of walls) {
    const n = Math.round((b - a) / 9);
    for (let i = 0; i < n; i++) {
      const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n, mx = (x0 + x1) / 2, L = x1 - x0 + 0.04, y = world.heightAt(mx, -100);
      box(0x8f897c, mx, y + 0.22, -100, L, 1.05, 0.62);
      box(0x9a948a, mx, y + 0.3, -100, L, 1.1, 0.4);
      box(0xc9c2b0, mx, y + 0.85 + (H - 0.85) / 2, -100, L, H - 0.85, 0.36);
      box(0x2c2622, mx, y + H - 0.12, -100, L, 0.1, 0.38);
      for (const sd of [1, -1]) { const r = new THREE.BoxGeometry(L, 0.07, 0.62); r.translate(0, 0, sd * 0.29); r.rotateX(sd * 0.42); r.translate(mx, y + H + 0.16, -100); parts.push(paint(r, 0x4b4c50)); }
      box(0x3e3f44, mx, y + H + 0.37, -100, L, 0.07, 0.2);
    }
  }
  const hip = (hex, x, y, z, w, d, h) => { const c = new THREE.ConeGeometry(Math.SQRT1_2, h, 4, 1); c.rotateY(Math.PI / 4); c.scale(w, 1, d); c.translate(x, y + h / 2, z); parts.push(paint(c, hex)); };
  for (const wx of towers) {
    const w = 6, d = 5, base = 1.4, z = -102.5, y = world.heightAt(wx, z) - 0.3;
    box(0x8f897c, wx, y + (base + 0.3) / 2 - 0.3, z, w + 1.2, base + 0.6, d + 1.2);
    let yy = y + base;
    box(0x5a5048, wx, yy + 1.0, z, w, 2.0, d); box(0xcdc6b4, wx, yy + 2.5, z, w, 1.0, d);
    hip(0x4b4c50, wx, yy + 3.0, z, w + 1.8, d + 1.8, 0.9);
    yy += 3.35;
    const w2 = w * 0.72, d2 = d * 0.72;
    box(0x5a5048, wx, yy + 0.35, z, w2 + 0.02, 0.7, d2 + 0.02); box(0xd0c9b8, wx, yy + 1.1 + 0.35, z, w2, 1.5, d2);
    hip(0x4b4c50, wx, yy + 2.2, z, w2 + 1.9, d2 + 1.9, 1.5);
  }
  const m = new THREE.Mesh(mergeGeometries(parts), MAT);
  m.castShadow = true; m.receiveShadow = true; m.userData.camBlock = false;
  parts.forEach((x) => x.dispose());
  const g = new THREE.Group(); g.add(m); return g;
}
// 本人が惣構の塀から八十m より離れたら粗い形、七十m より寄ったら細かい形（間で行き来してちらつかない）。
//   八十七m で両方を撮って比べ、霞の中で見分けが付かない（reports/shot_near・shot_far。三角 42.4万→28.4万）
let SOGAMAE = null;
function sogamaeLod(rt) {
  const p = rt.player?.u?.pos;
  if (!SOGAMAE || !p) return;
  for (const L of Array.isArray(SOGAMAE) ? SOGAMAE : [SOGAMAE]) {
    const dx = L.x0 == null ? Math.max(0, Math.abs(p.x) - 170) : Math.max(0, L.x0 - p.x, p.x - L.x1), d = Math.hypot(dx, p.z + 100), far = L.far.visible ? d > 70 : d > 80;
    if (far !== L.far.visible) { L.far.visible = far; L.near.visible = !far; }
  }
}
// 11/22 K564 真田丸の持ち主：惣構の土塀二本と隅櫓六つは材質が同じ五つ。組ごとに描くと一コマ二十回ほど（影も）。材質ごとに一つに束ねて五回にする（形・色・当たりは同じ）
function mergeSameMat(g) {
  g.updateMatrixWorld(true);
  const by = new Map(), out = new THREE.Group();
  g.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || Array.isArray(m.material)) return;
    const k = m.material.uuid + '|' + m.castShadow + m.receiveShadow;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(m);
  });
  const keep = [];
  for (const list of by.values()) {
    const geos = list.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld));
    const mg = geos.length > 1 ? mergeGeometries(geos) : null;
    if (geos.length > 1 && !mg) { geos.forEach((x) => x.dispose()); keep.push(...list); continue; }
    const o = new THREE.Mesh(mg || geos[0], list[0].material);
    o.castShadow = list[0].castShadow; o.receiveShadow = list[0].receiveShadow; o.userData = { ...list[0].userData };
    if (mg) geos.forEach((x) => x.dispose());
    out.add(o);
  }
  // 束ねられなかった物はそのままの位置で残す
  for (const m of keep) { const c = m.clone(); m.matrixWorld.decompose(c.position, c.quaternion, c.scale); out.add(c); }
  out.userData = { ...g.userData };
  return out;
}
// 空堀の縁の柵：見た目どおりの当たり（BV 続き kaito 11/6「中の柵がすり抜けられる」。十四8）。矢玉も止める
function innerFence(world, spans, R) {
  const parts = [], post = new THREE.CylinderGeometry(0.1, 0.13, 2.6, 5), C0 = [0x5c4a34, 0x4e3e2c];
  for (const [a0, a1] of spans) {
    const n = Math.round((a1 - a0) * R / 1.1);
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const q = polar(a0 + (a1 - a0) * i / n, R), y = world.heightAt(q.x, q.z);
      parts.push(paint(post.clone().translate(q.x, y + 1.1, q.z), C0[i % 2]));
      if (prev) Object.assign(solidSeg(prev.x, prev.z, q.x, q.z, 0.15), { missileH: 2.1, missileType: 'wood' });
      if (prev) for (const hh of [0.8, 1.9]) {
        const dx = q.x - prev.x, dz = q.z - prev.z, L = Math.hypot(dx, dz);
        const g = new THREE.BoxGeometry(0.07, 0.1, L + 0.2);
        g.rotateY(Math.atan2(dx, dz)); g.translate((q.x + prev.x) / 2, (y + prev.y) / 2 + hh, (q.z + prev.z) / 2);
        parts.push(paint(g, 0x6a5640));
      }
      prev = { x: q.x, z: q.z, y };
    }
  }
  return mesh(parts, false);
}
// 破る柵（外の柵の正面の一間）：鉤縄を二本掛けた柵。打つたびに揺れ、傷むほど外へ傾く（11/6 BV「柵がどこか、どう倒すか分からない」・十四5）。
//   柵の真ん中を軸にした入れ物に入れて、傾ける
const K1212KOYA = !/[?&]k1212koya=0/.test(globalThis.location?.search || '');
const HF_MAT = {};   // 破る柵の縄と鉤の材質（三つの柵で使い回す・?k1212hf）
function hookFence(world, seg, o = {}) {
  const [ax, az, bx, bz] = seg, mx = (ax + bx) / 2, mz = (az + bz) / 2, y = world.heightAt(mx, mz);
  const g = new THREE.Group(), m = palisade(world, seg, o);
  m.userData.camBlock = false;   // 杭だけがカメラの前で薄く消え、鉤と縄が宙に残っていた（11/18 見回りの写真）
  m.position.set(-mx, -y, -mz); g.position.set(mx, y, mz); g.add(m);
  const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx;   // 外（寄せ手の側）は左手
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8a7650, roughness: 1 });
  g.userData.ropes = [];
  g.userData.ropeInverse = new THREE.Quaternion();
  g.userData.ropeEnd = new THREE.Vector3();
  g.userData.ropeDir = new THREE.Vector3();
  g.userData.ropeUp = new THREE.Vector3(0, 1, 0);
  // 12/12 クラウド 真田丸の持ち主（全アカウント最優先の重さ・描く回数）：破る柵三つが縄二本・鉤二つを一つずつ、柵ごとに別の材質で描き一コマ十二回（各 20〜64 三角）。
  //   縄は柵ごとに二本で一つの束（InstancedMesh・動きは同じ）、鉤は二つを一つの形に束ね、材質は三つの柵で使い回す（形・色・動きは同じ・描く回数 −6）。?k1212hf=0 で前
  const HF1 = !/[?&]k1212hf=0/.test(globalThis.location?.search || '');
  // 12/12 12時 クラウド 真田丸の持ち主（続き・描く回数）：上の束ねの後も、縄の束と鉤の形が柵ごとに一つずつで一コマ六回。
  //   縄と鉤は柵の入れ物の子の置き場（形を持たない物）として残し、三つの柵の縄六本・鉤六つを戦に一つずつの束（hfShare）で描く（描く回数 −4・形・色・動きは同じ）。?k1212hf2=0 で前
  if (HF1 && HF2) return hookFence2(world, g, mx, mz, y, L, tx, tz, nx, nz);
  const ropeIM = HF1 ? new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), HF_MAT.rope ||= new THREE.MeshStandardMaterial({ color: 0x8a7650, roughness: 1 }), 2) : null, hookGeos = [];
  if (ropeIM) { ropeIM.frustumCulled = false; g.add(ropeIM); g.userData.ropeIM = ropeIM; }
  for (const t of [-0.28, 0.28]) {
    const p = new THREE.Vector3(tx * L * t, 1.9, tz * L * t), q = new THREE.Vector3(tx * L * t + nx * 4.2, world.heightAt(mx + tx * L * t + nx * 4.2, mz + tz * L * t + nz * 4.2) - y + 0.05, tz * L * t + nz * 4.2);
    const d = q.clone().sub(p), dl = d.length(), rope = HF1 ? new THREE.Object3D() : new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, d.length(), 5), ropeMat);
    rope.position.copy(p).addScaledVector(d, 0.5); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    if (HF1) { rope.scale.y = dl; rope.updateMatrix(); ropeIM.setMatrixAt(hookGeos.length, rope.matrix); rope.userData.ri = hookGeos.length; }
    if (HF1) { const hg = new THREE.TorusGeometry(0.12, 0.03, 4, 8, Math.PI * 1.3); hg.rotateY(Math.atan2(nx, nz)); hg.translate(p.x, p.y, p.z); hookGeos.push(hg); }
    else {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 4, 8, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.6, metalness: 0.5 }));
      hook.position.copy(p); hook.rotation.y = Math.atan2(nx, nz);
      g.add(rope, hook);
    }
    g.userData.ropes.push({ rope, hook: p, ground: q, length: HF1 ? 1 : p.distanceTo(q) });
  }
  if (HF1) { g.add(new THREE.Mesh(mergeGeometries(hookGeos), HF_MAT.hook ||= new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.6, metalness: 0.5 }))); for (const hg of hookGeos) hg.dispose(); ropeIM.instanceMatrix.needsUpdate = true; }
  g.userData.axis = new THREE.Vector3(tx, 0, tz); g.userData.camBlock = false;
  return g;
}

const HF2 = !/[?&]k1212hf2=0/.test(globalThis.location?.search || '');
function hookFence2(world, g, mx, mz, y, L, tx, tz, nx, nz) {
  const D = g.userData; D.hfRopes = []; D.hfHooks = [];
  for (const t of [-0.28, 0.28]) {
    const p = new THREE.Vector3(tx * L * t, 1.9, tz * L * t), q = new THREE.Vector3(tx * L * t + nx * 4.2, world.heightAt(mx + tx * L * t + nx * 4.2, mz + tz * L * t + nz * 4.2) - y + 0.05, tz * L * t + nz * 4.2);
    const d = q.clone().sub(p), rope = new THREE.Object3D(), hook = new THREE.Object3D();
    rope.position.copy(p).addScaledVector(d, 0.5); rope.scale.y = d.length(); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); rope.updateMatrix();
    hook.position.copy(p); hook.rotation.y = Math.atan2(nx, nz); hook.updateMatrix();
    D.hfRopes.push(rope); D.hfHooks.push(hook);
    D.ropes.push({ rope, hook: p, ground: q, length: 1 });
  }
  D.axis = new THREE.Vector3(tx, 0, tz); D.camBlock = false;
  return g;
}
// 三つの柵の縄と鉤を一つずつの束で描く。毎コマ描く前に柵の入れ物の行列（傾き・倒れ・沈み）を写し、柵が見えない時はその縄と鉤を潰す
const _hfM = new THREE.Matrix4(), _hfZ = new THREE.Matrix4().makeScale(0, 0, 0);
function hfShare(rt, fences) {
  const G = fences.map((s) => s?.mesh).filter((g) => g?.userData?.hfRopes);
  if (!G.length) return;
  const ropeGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 5), hookGeo = new THREE.TorusGeometry(0.12, 0.03, 4, 8, Math.PI * 1.3);
  const mk = (geo, mat, key) => {
    const im = new THREE.InstancedMesh(geo, mat, G.length * 2);
    im.frustumCulled = false; im.matrixAutoUpdate = false; im.userData.noMerge = true; im.userData.noFreeze = true; im.userData.camBlock = false;
    im.onBeforeRender = () => {
      let i = 0;
      for (const g of G) {
        let v = true, o = g;
        for (; o && o !== rt.scene; o = o.parent) if (!o.visible) { v = false; break; }
        if (!o) v = false;
        for (const c of g.userData[key]) im.setMatrixAt(i++, v ? _hfM.multiplyMatrices(g.matrixWorld, c.matrix) : _hfZ);
      }
      im.instanceMatrix.needsUpdate = true;
    };
    im.onBeforeRender();
    rt.scene.add(im);
    return im;
  };
  mk(ropeGeo, HF_MAT.rope ||= new THREE.MeshStandardMaterial({ color: 0x8a7650, roughness: 1 }), 'hfRopes');
  mk(hookGeo, HF_MAT.hook ||= new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.6, metalness: 0.5 }), 'hfHooks');
}

// 柵だけを傾け、鉤縄の地面側は据えた所に留める。入れ物ごと回すと縄の端が宙へ浮く。
function fenceRopes(g) {
  const D = g.userData;
  D.ropeInverse.copy(g.quaternion).invert();
  for (const r of D.ropes) {
    D.ropeEnd.copy(r.ground).applyQuaternion(D.ropeInverse);
    D.ropeDir.copy(D.ropeEnd).sub(r.hook);
    r.rope.position.copy(r.hook).addScaledVector(D.ropeDir, 0.5);
    r.rope.scale.y = D.ropeDir.length() / r.length;
    r.rope.quaternion.setFromUnitVectors(D.ropeUp, D.ropeDir.normalize());
    if (D.ropeIM) { r.rope.updateMatrix(); D.ropeIM.setMatrixAt(r.rope.userData.ri, r.rope.matrix); }
    else if (D.hfRopes) r.rope.updateMatrix();
  }
  if (D.ropeIM) D.ropeIM.instanceMatrix.needsUpdate = true;
}

// 遠景の大坂城を、描く距離（奥 150）の外でも見せる：遠い山（world_sky）と同じく奥の深さへ置き、手前の物には必ず隠れる。
//   深さは距離の順のまま細い帯に詰め（城の中の前後は崩さない）、霞は四割弱まで。束（static_batch）には入れない
//   （osaka_far の遠景の作りのままでは、この戦の写真で城が一度も写らなかった。11/6 BV）
//   陰影と霞は頂点の色へ一度だけ焼く（照らす材質は戦の共通の描き方の差し替えで奥の深さが外れ、写真に一度も写らなかった。11/6 BV）
let FAR_CASTLE = null;
function farCastle(grp) {
  if (!FAR_CASTLE) {
    FAR_CASTLE = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    // 深さは画面の仕上げ（post.js）が「空」と見なす奥に置く（手前の物には必ず隠れる。山並みと同じ）。距離の順は保つ
    FAR_CASTLE.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.z = gl_Position.w * (0.99998 + 0.0000018 * clamp((-mvPosition.z - 150.0) / 450.0, 0.0, 1.0));');
    };
    FAR_CASTLE.customProgramCacheKey = () => 'k11の遠景の城';
  }
  const L = new THREE.Vector3(-0.35, 0.8, 0.5).normalize(), haze = new THREE.Color(0xb4b8ba);
  grp.traverse((m) => {
    m.userData.noBatch = true; m.userData.camBlock = false;
    if (!m.isMesh || m.material === FAR_CASTLE || !m.geometry.attributes.color) return;
    const g = m.geometry, C0 = g.attributes.color, N = g.attributes.normal;
    for (let i = 0; i < C0.count; i++) {
      const k = N ? 0.5 + 0.55 * Math.max(0, N.getX(i) * L.x + N.getY(i) * L.y + N.getZ(i) * L.z) : 0.8;
      C0.setXYZ(i, C0.getX(i) * k * 0.8 + haze.r * 0.2, C0.getY(i) * k * 0.8 + haze.g * 0.2, C0.getZ(i) * k * 0.8 + haze.b * 0.2);
    }
    C0.needsUpdate = true;
    m.material = FAR_CASTLE; m.renderOrder = -0.5; m.frustumCulled = false; m.castShadow = m.receiveShadow = false;
  });
}

// 段の縁の塀：赤茶の板塀（模型）。縦板の濃淡・朱の笠木と腰の貫・柱・外の面の狭間（四角の鉄砲狭間と縦長の矢狭間）・内の控え柱。
//   seg は丸の角の小さい順に並べる（外の向き＝左手）。wallLine の mesh として一間ずつ作る
// 12/05 クラウドわ 真田丸の手本⑫塀の色：手本の空撮の丸の塀は灰白の壁に黒い笠の一筋で、その前に赤い幟が並んで赤が浮き立つが、
//   こちらは塀が赤茶の暗い板で、幟の赤と土の茶に溶けて上から塀の輪が見えなかった → 板を灰白の古びた色・笠木を黒へ（形・描く回数は同じ）。?k11hei=0 で前
const K11HEI = !/[?&]k11hei=0/.test(globalThis.location?.search || '');
const HEI_ITA = K11HEI ? [0xaaa498, 0xb3ada1, 0xa29c90, 0xafa99c] : [0x5a3f2c, 0x644632, 0x4e3626, 0x5e422e];
function itabei(world, seg, o = {}) {
  const [ax, az, bx, bz] = seg, len = Math.hypot(bx - ax, bz - az), parts = [];
  if (len < 0.05) return new THREE.Group();
  const H = o.h || 2.3, rot = Math.atan2(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, nx = -tz, nz = tx;
  const at = (t) => ({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, y: world.heightAt(ax + (bx - ax) * t, az + (bz - az) * t) - 0.25 });
  const put = (g, hex, t, y, off = 0) => { const p = at(t); g.rotateY(rot); g.translate(p.x + nx * off, p.y + y, p.z + nz * off); parts.push(paint(g, hex)); };
  const nb = Math.max(2, Math.round(len / 0.5));
  // 西側の負の座標でも四色の範囲へ収め、未指定の色で白い板にしない。
  for (let i = 0; i < nb; i++) put(new THREE.BoxGeometry(0.09, H, len / nb + 0.01), HEI_ITA[((i + Math.round(ax * 7)) % 4 + 4) % 4], (i + 0.5) / nb, H / 2);
  for (const [y, h, d] of [[H + 0.06, 0.2, 0.26], [0.55, 0.12, 0.16]]) put(new THREE.BoxGeometry(d, h, len + 0.04), y > 1 ? (K11HEI ? 0x2e2b29 : 0x7e3a2c) : (K11HEI ? 0x5c554c : 0x4a3022), 0.5, y);   // 朱の笠木・腰の貫（⑫：黒い笠・灰の貫）
  const np = Math.max(1, Math.round(len / 1.8));
  for (let i = 0; i <= np; i++) {
    put(new THREE.BoxGeometry(0.16, H + 0.2, 0.16), K11HEI ? 0x4a4038 : 0x4a2c22, i / np, (H + 0.2) / 2);
    if (i % 2 === 0) { const k = new THREE.BoxGeometry(0.1, 2.1, 0.1); k.rotateX(0.5); k.rotateY(Math.PI / 2); put(k, 0x4a3426, i / np, 0.9, -0.55); }   // 内の控え柱
  }
  const nh = Math.max(1, Math.round(len / (o.samaStep || 1.6)));
  for (let i = 0; i < nh; i++) {
    const ya = i % 3 === 1;
    put(new THREE.BoxGeometry(0.03, ya ? 0.5 : 0.2, ya ? 0.12 : 0.2), 0x120c0a, (i + 0.5) / nh, ya ? 1.45 : 1.15, 0.06);
  }
  return mesh(parts, true);
}
// 塀の角と口の櫓：塀の上に張り出した一重の小さな櫓（模型）。四本の柱に床、赤茶の板壁に狭間、板葺きの寄棟。rot は塀に沿う向き
// K362⑤（11/18 クラウド イ四・難）：kaito「真田丸が小さい」。縄張りの差し渡しは地図の物差し（1＝実の4m）で既に実の大きさ（塀の内 約240m）で、
//   人の背（約1.7）に比べて小さく見える。輪を広げると、塀の外の寄せ手の持ち場・西へ回る道など約三十の決め打ちの点が空堀と柵の内へ入り、
//   丸の内の兵（本物の上限250の内）も薄まって①「ぎっしり」とぶつかるので、輪はそのまま。代わりに正面と角の櫓を二重にして、寄せ手から仰ぐ丸の嵩を上げる
//   （大坂冬の陣図屏風の出丸の櫓と井楼の高さに寄せる。射手は今の一重の床 +2.5 のまま）。
// 12/06 クラウドわ 真田丸の手本⑲櫓の屋根：手本の空撮の丸は塀の上の櫓も小屋も陣屋も晒れた灰の板葺きだが、櫓（角・正面・塀沿いの小櫓 十七）だけ
//   黒に近い焦げ茶（0x3a332c）の屋根で、⑭⑯で灰にした小屋の列の縁に暗い塊が輪に並んで見えた → 陣屋と同じ晒れた板の灰（0x9a9282）へ。形の数・描く回数は同じ。?k11yagura=0 で前
const YAGURA_YANE = /[?&]k11yagura=0/.test(globalThis.location?.search || '') ? 0x3a332c : 0x9a9282;
// 12/06 クラウドわ 真田丸の手本⑳櫓の壁の色：手本の空撮の丸の塀は灰白の壁に黒い笠で、塀の上の櫓も同じ晒れた灰の板と灰の屋根だが、
//   こちらは櫓だけ赤茶の暗い箱で、⑫で灰白にした塀の輪の上に焦げ茶の塊が二十ほど並んで浮いていた → 壁を塀と同じ灰白・帯を黒・柱と床を灰へ（屋根は⑲の灰）
//   （形・描く回数は同じ）。?k11yag=0 で前
const K11YAG = !/[?&]k11yag=0/.test(globalThis.location?.search || '');
const YC = K11YAG ? { hashira: 0x4a4038, yuka: 0x4a443c, kabe: 0xa9a396, obi: 0x2e2b29, yane: 0x77716a } : { hashira: 0x5a2a1e, yuka: 0x3e2a1e, kabe: 0x58402e, obi: 0x7e3a2c, yane: 0x3a332c };
function maruYagura(world, x, z, rot, w = 3.4, two = false) {
  const parts = [], y = world.heightAt(x, z) - 0.2, c = Math.cos(rot), s = Math.sin(rot);
  const put0 = (g, hex, lx, yy, lz) => { g.rotateY(rot); g.translate(x + lx * c + lz * s, y + yy, z - lx * s + lz * c); parts.push(paint(g, hex)); };
  const CM = { 0x5a2a1e: YC.hashira, 0x3e2a1e: YC.yuka, 0x58402e: YC.kabe, 0x7e3a2c: YC.obi };   // 屋根は⑲の YAGURA_YANE
  const put = (g, hex, lx, yy, lz) => put0(g, CM[hex] ?? hex, lx, yy, lz);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(new THREE.BoxGeometry(0.22, 2.6, 0.22), 0x5a2a1e, dx * (w / 2 - 0.2), 1.3, dz * (w / 2 - 0.2));
  put(new THREE.BoxGeometry(w + 0.3, 0.2, w + 0.3), 0x3e2a1e, 0, 2.6, 0);
  put(new THREE.BoxGeometry(w, 1.7, w), 0x58402e, 0, 3.55, 0);
  put(new THREE.BoxGeometry(w + 0.06, 0.16, w + 0.06), 0x7e3a2c, 0, 4.36, 0);
  for (const [lx, lz, ry] of [[0, w / 2 + 0.02, 0], [0, -w / 2 - 0.02, 0], [w / 2 + 0.02, 0, Math.PI / 2], [-w / 2 - 0.02, 0, Math.PI / 2]])
    for (const o of [-0.7, 0.7]) { const g = new THREE.BoxGeometry(0.5, 0.36, 0.03); g.rotateY(ry); put(g, 0x140e0a, lx + (ry ? 0 : o), 3.6, lz + (ry ? o : 0)); }
  if (!two) { const roof = new THREE.ConeGeometry(w * 0.86, 1.5, 4, 1); roof.rotateY(Math.PI / 4); put(roof, YAGURA_YANE, 0, 5.15, 0); return mesh(parts, true); }
  // 二重：一重目は低い腰屋根（四方へ張り出す）、その上に一回り小さい二重目と、本の屋根
  const w2 = w * 0.68;
  const koshi = new THREE.CylinderGeometry(w2 * 0.62, w * 0.86, 0.9, 4, 1, true); koshi.rotateY(Math.PI / 4); put(koshi, YAGURA_YANE, 0, 4.85, 0);
  put(new THREE.BoxGeometry(w2, 1.5, w2), 0x58402e, 0, 6.0, 0);
  put(new THREE.BoxGeometry(w2 + 0.06, 0.14, w2 + 0.06), 0x7e3a2c, 0, 6.72, 0);
  for (const [lx, lz, ry] of [[0, w2 / 2 + 0.02, 0], [0, -w2 / 2 - 0.02, 0], [w2 / 2 + 0.02, 0, Math.PI / 2], [-w2 / 2 - 0.02, 0, Math.PI / 2]]) { const g = new THREE.BoxGeometry(0.6, 0.34, 0.03); g.rotateY(ry); put(g, 0x140e0a, lx, 6.05, lz); }
  const roof = new THREE.ConeGeometry(w2 * 0.9, 1.4, 4, 1); roof.rotateY(Math.PI / 4); put(roof, YAGURA_YANE, 0, 7.5, 0);
  return mesh(parts, true);
}
// 竹束の胴：面ごとに青竹一本ずつの濃淡を付け、束ねた竹の筋に見せる（平らな筒に見せない）
function stalks(geo, hex) {
  const g = geo.toNonIndexed(), P = g.attributes.position, n = P.count, a = new Float32Array(n * 3);
  const base = new THREE.Color(hex), c = new THREE.Color();
  for (let t = 0; t < n; t += 3) {
    const k = Math.floor(((Math.atan2(P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2), P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) + Math.PI) / (Math.PI * 2)) * 12);
    c.copy(base).multiplyScalar([1.2, 0.62, 1.0, 0.74][k % 4]);
    for (let j = 0; j < 3; j++) { a[(t + j) * 3] = c.r; a[(t + j) * 3 + 1] = c.g; a[(t + j) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
// 寄せ手の竹束と置き盾の列。kind：'take' 竹束／'tate' 置き盾
function siegeRow(world, pts, kind, solid = false) {
  const parts = [];
  for (const [x, z, rot] of pts) {
    const y = world.heightAt(x, z);
    const put = (g, hex) => { g.rotateY(rot); g.translate(x, y, z); parts.push(paint(g, hex)); };
    if (kind === 'take') {
      // 竹束：青竹を丸く束ねて縄で二か所締め、敵の方へ傾けて立てる（一列の平らな竹の簾に見せない）。三束を並べて一組
      //   11/18 クラウド 持ち主（⑥340秒の写真）：二束の組が二・六〜三・二歩おきに離れて立ち、竹の壁でなく一本ずつの緑の柱に見えた
      //   → 一組を三束（幅 約一・九m）にし、列の隙間を撃ち手の覗く間（約〇・七m）だけにする
      for (const ox of [-0.62, 0, 0.62]) {
        for (let i = 0; i < 7; i++) {
          const a = i * 1.047, r = i === 6 ? 0 : 0.17;
          const g = new THREE.CylinderGeometry(0.085, 0.095, 2.2 - (i % 3) * 0.12, 5);
          g.translate(ox + Math.cos(a) * r, 1.05, Math.sin(a) * r); g.rotateX(-0.2);
          put(g, [0x7c7a48, 0x6e6c3e, 0x86804e, 0x74703f][(i + (ox > 0 ? 1 : 0)) % 4]);
        }
        for (const yy of [0.5, 1.45]) { const b = new THREE.CylinderGeometry(0.27, 0.27, 0.07, 7); b.translate(ox, yy, 0); b.rotateX(-0.2); put(b, 0x3a2c1c); }
      }
      for (const kx of [-0.5, 0.5]) { const k = new THREE.CylinderGeometry(0.04, 0.04, 1.6, 4); k.rotateX(0.6); k.translate(kx, 0.7, 0.6); put(k, 0x5a4a30); }
    } else {
      // 置き盾：縦の板五枚を横の桟二本で留め、裏の支え棒で傾けて立てる（一枚の平らな箱に見せない）
      const lean = -0.12, hs = [1.62, 1.7, 1.66, 1.72, 1.6];
      for (let i = 0; i < 5; i++) {
        const b = new THREE.BoxGeometry(0.27, hs[i], 0.06); b.translate((i - 2) * 0.29, hs[i] / 2, 0); b.rotateX(lean);
        // 西側の負の座標でも五色の範囲に収める。負の余りは未定義の色（白い板）になる。
        put(b, [0x6e5a3e, 0x5e4c34, 0x766046, 0x584832, 0x6a563c][((i + Math.round(x)) % 5 + 5) % 5]);
      }
      for (const yy of [0.35, 1.3]) { const c = new THREE.BoxGeometry(1.5, 0.1, 0.05); c.translate(0, yy, 0.06); c.rotateX(lean); put(c, 0x3e3022); }
      const k = new THREE.BoxGeometry(0.08, 1.5, 0.08); k.rotateX(0.6); k.translate(0, 0.65, 0.45); put(k, 0x4a3a28);
    }
  }
  const out = mesh(parts, false);
  // 玉と矢を止める所（据えた所の位置と向き。BV「竹束の後ろに隠れれば本当に防げる・矢が刺さる」）
  out.userData.covers = pts.map(([x, z, rot]) => ({ team: 0, x, z, rot, hw: kind === 'take' ? 0.92 : 0.76, hd: 0.26, h: kind === 'take' ? 2.1 : 1.62 }));
  // 12/06 K168 クラウドか：真田丸の寄せ手の竹束・置盾の列（z 98〜108）に体の当たりが無く、collide_audit の疑い47の上位が全部この列だった
  //   （高さ二m余りの竹の束を兵と本人が素通りした）→ 一組ごとに足もとの四角の当たり。組の間（竹束〇・八m・置盾一m 弱）は空けて、撃ち手が覗き・兵が抜けられる。
  //   前田編（b_osaka.js westTake）の通り道の竹束は二m おきに重ねた陰の列なので当たりは付けない（solid を渡さない）。?k11takesolid=0 で前
  if (solid && !/[?&]k11takesolid=0/.test(globalThis.location?.search || '')) for (const [x, z, rot] of pts) solidRect(x, z + (kind === 'take' ? 0.15 : 0.1), kind === 'take' ? 1.75 : 1.4, kind === 'take' ? 0.6 : 0.45, rot);
  return out;
}
const row = (W, z0, x0, x1, dx, k) => { const pts = []; for (let x = x0; x <= x1; x += dx) pts.push([...KW.fp([x + Math.sin(x * 1.7) * 0.6, z0 + Math.cos(x * 0.9) * 1.2]), Math.PI + Math.sin(x * 0.7) * 0.12]); return siegeRow(W, pts, k, true); };   // 12/09 K834：広げた野へ写す

// ---- 段の敵（b_depth.js）：真田の兵は塀の内から、左右の口から出ては引く ----
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n }), uB = (n) => ({ type: 'bow', n });

import DEPTH_K11 from './k11/depth.js';
import { tick as k11Itsuwa } from './k11/itsuwa.js';   // 12/10 クラウドか：本の逸話 信繁の嘲りと城兵の大笑い（居合わせた時だけ・?k11itsu=0 で前）   // 軍勢の厚み・陣立ての表（army_depth）
const NEAR = {};   // botStat の刃の寄りの数え（段ごと）
// botStat：本人を狙って四歩内に居るのに振らない敵の訳（間合いの外か・向きか・足が止まっているか）
function NEAR_GAP(A, u, P, d) {
  const reach = Math.min(u.reach * 0.92, P.mounted && (u.wpnKind || u.lookWeapon || u.weapon) === 'spear' ? 3.3 : 2.6), fa = Math.atan2(P.pos.x - u.pos.x, P.pos.z - u.pos.z);
  let da = Math.abs(u.heading - fa) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da;
  return (d <= reach ? '届' : d < 3.2 ? '半歩外' : '外') + (da >= 0.6 ? '背' : '') + (Math.hypot(u.vel?.x || 0, u.vel?.z || 0) < 0.3 ? '止' : '') + (u.combatRetreat ? '退' : '') + (u.jammed ? '詰' : '') + (Math.abs(P.pos.y - u.pos.y) > 1 ? '段' : '') + (A.wallBetween(u.pos, u.team, P.pos) ? '壁' : '');
}
// botStat：四歩内に居て本人を狙わない敵の刃の訳（army_think の本人を選ぶ所の条件を上から順に）
function NEAR_WHY(A, u, P) {
  const g = u.group || {};
  if (u.name || u.isLord || u.stdHeld || u.banner || u.type === 'busho' || u.mounted) return '将旗馬';
  for (const k of ['guardOn', 'noEngage', 'hidden', 'ambush', 'peaceful', 'stay', 'retreatOnly', 'interiorHold', 'routed']) if (g[k]) return k;
  if (g.order === 'retreat' || g.order === 'assault' || g.order === 'path' || g.order === 'flee') return g.order;
  if (g._ai?.ambushWait || g._ai?.mode === 'withdraw' || g._ai?.mode === 'rally') return 'ai';
  if (u.fleeing || u.woundOut || u.rearWound || u.downed || u.climb || u.perch) return '退傷';
  if (P.noTarget || P.invuln && !P.allyOk || A.duel || P.soloFor && P.soloFor !== u && P.soloFor.alive) return '本人外';
  if (u.atk && u.atk.target !== P) return '振他';
  if (u.swing && !u.swing.done) return '振中';
  if (u.bind) return '組合';
  if (!(u.pullUntil > A.time) && (A.playerPullN || 0) >= (A.playerPullMax || 3)) return '枠満' + (A.playerPullMax || 3);
  if (Math.abs(P.pos.y - u.pos.y) >= 2) return '高';
  if (A.wallBetween(u.pos, u.team, P.pos, (u.wpnKind || u.lookWeapon) === 'spear')) return '壁';
  const t = u.target, d = Math.hypot(P.pos.x - u.pos.x, P.pos.z - u.pos.z);
  return '?' + (d < 2.5 ? '近' : '') + (!t ? '的無' : t.isStruct ? '的構' : '的味' + Math.round(Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z))) + (u.atk ? 'A' : '') + (u.cd > 0 ? 'c' : '') + (u.moveTo ? 'm' : '') + (u.aiT > 1 ? '考' + Math.min(9, Math.round(u.aiT)) : '') + (u.qualityTier === 1 ? 'q' : '') + (g.order || '');
}
// 11/21 クラウド真田丸の持ち主（K564・iPhone 高 68秒の描く回数 358・幟の束だけで 171）：幟は高さごとに別の形で、塀の裏の一周（4.3〜4.6 の
//   連なり）などで高さが数十通りあり、幟の束（props.js noboriBatch）が高さ×布の三形ずつに割れていた。形は一つの高さ（4.5）で作り、
//   元の高さは組の縦の伸び縮みで写す（見た目の高さは今まで通り。高遠の持ち主と同じ手）
// 11/22 K564（大坂の真田丸 iPhone 高 309秒）：備の幟（k11/depth.js flagHeight 4.8＝形は5）と高さ4.5の形が別で、竿と布の束が三つ余分に割れていた。
//   形を備の幟と同じ5にそろえる（4.8 を渡し props.js で5へ丸める。見た目の高さは縦の伸び縮みで今まで通り）
const K11_NB_H = 4.8;
function nobori(world, x, z, kind, h = 5) { const g = noboriRaw(world, x, z, kind, K11_NB_H); if (h !== K11_NB_H) g.scale.y *= h / K11_NB_H; return g; }
// 12/12 18 UTC クラウド 真田丸の一時間の持ち主（16:40 の残り［未］「逆寄せの波が九十五m 先で止まり本人の討0」・前田編の osk780Ally と同じ型を徳川編へ）：
//   逆寄せの間は戦の update が止まり、竹束の陣へ退いた味方の組は move・hold のまま立ち、波は本人一人か退く味方の端に当たっていた。
//   波が本人の四十m 内へ来たら、本人の四十五m 内の味方の組（四人以上・崩れていない・二組まで）を波の塊へ寄せて斬り合わせ、波を割る。
//   敵の数・強さ・出所は同じ。逆寄せが済めば元の下知へ戻す。前田編（b_osaka.js）は自分の osk780Ally を回すので、ここは徳川編だけ。?k11ally=0 で前
// 既定は切り：act bot 1754 の二本で波が七十m に出たが五人ほどで出所の近くの味方にすぐ討たれ、八波が九十秒で尽きて 614・777秒で締まった（本人の討0〜1 は変わらず・戦が短くなる）。?k11near=1 の試しだけ
const K11NEAR = typeof location !== 'undefined' && /[?&]k11near=1\b/.test(location.search);
const K11FA = !(typeof location !== 'undefined' && /[?&]k11fa=0\b/.test(location.search));
const K11LIVE = !(typeof location !== 'undefined' && /[?&]k11live=0\b/.test(location.search));
const K11S2ME = !(typeof location !== 'undefined' && /[?&]k11s2me=0\b/.test(location.search));
// 12/23 クラウド kaito2 毎時（台帳 12003・12075：段2「柵を引き倒せ」の討0・act bot --mobile 描かず 二秒ごとの足跡 1045）：東の口の槍（侍1・足軽8）は、
//   携帯では枠が足りず組頭の二人だけが先に置かれ（b_depth の先置き・_preRest）、その二人も残りの七人も本人から見える口（六十〜百十八m）に出るので
//   共通の隠し（spawn_hide）が端の百m 余り先へ移し、柵を引く二十秒に刃の届く敵が居なかった（討0）。
//   正面の攻めの始め、本人がまだ口から百二十五m より遠いうちに、丸の内の予備から同じ数を外して九人を口の番として立たせ、段の時にその組を起こす（adopt・数・強さ・出る刻は同じ・見える所に湧かせない）。?k11s2in=0 で前
//   本物の兵の上限（K1270・既定 150）を越えている時は空の組に二人しか出ないので、この九人は capKeep で出し、同じ数を丸の内の予備から外す（山は増やさない）
const K11S2IN = !(typeof location !== 'undefined' && /[?&]k11s2in=0\b/.test(location.search));
// 12/24 17:55 UTC クラウド 真田丸の一時間の持ち主（台帳 14484「②柵を引き倒せの刃の寄り 内0／狙0」・_k11_s2probe：起こした東の口の槍は attack・的＝本人の号令の後も
//   口 (38,-9) の脇の寄せ手と組み合って十八〜二十秒動かず、本人の三十m 外のまま柵を引く二十秒が終わった）。起こした後は本人の居所へ駆け足で行軍（move・道中で脇の兵と組まない）させ、
//   本人の九m 内・十四秒のどちらかで元の attack・的＝本人へ戻す。数・強さは同じ（?k11s2mv=0 で前）
const K11S2MV = !(typeof location !== 'undefined' && /[?&]k11s2mv=0\b/.test(location.search));
// 12/24 21:25 UTC クラウド 真田丸の一時間の持ち主（台帳 14641 の続き・_k11_s2cap の二秒ごとの記録）：行軍の号令の後も隊は毎秒〇・八m ほどしか進まなかった。
//   訳＝口（chokes）で兵が一人でも詰まると要の歩みが g.speed の四分の一（3.4×0.25）に落ち、隊列の遅れ待ち（marchPace の六・五m で止まる）も重なった。
//   行軍の間だけ遅れた兵を待たず（共通の paceFree）、要を半秒ごとに本人の方へ一・七m（毎秒三・四m）押す。兵は駆けて要へ追う。数・強さは同じ（?k11s2pf=0 で前）
const K11S2PF = !(typeof location !== 'undefined' && /[?&]k11s2pf=0\b/.test(location.search));
function k11s2March(rt, g) {
  if (!g || !g.count || g.routed || !rt.player?.u?.alive) return;
  const P = rt.player.u, sp0 = g.speed, t0 = rt.t || 0;
  const c0 = g.center ? g.center() : g.anchor;
  if (Math.hypot(c0.x - P.pos.x, c0.z - P.pos.z) < 10) return;
  const ag0 = g.aggro, ne0 = g.noEngage;
  g.order = 'move'; g.dest = { x: P.pos.x, z: P.pos.z }; g._k11s2mv = true; g.aggro = 0; g.noEngage = true;   // 行軍の間は脇の寄せ手と組まない（army_think の『近い敵へ必ず出る』も外す）
  if (!g.noRun && sp0 < 3.4) g.speed = 3.4;
  const pf0 = g.paceFree; if (K11S2PF) g.paceFree = true;
  const tick = () => {
    if (!g._k11s2mv) return;
    const c = g.center ? g.center() : g.anchor;
    const done = !g.count || g.routed || !P.alive || (rt.t || 0) - t0 > 14 || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 9;
    if (done && K11S2PF) g.paceFree = pf0;
    if (!done && K11S2PF && g.anchor) { const ax = P.pos.x - g.anchor.x, az = P.pos.z - g.anchor.z, ad = Math.hypot(ax, az); if (ad > 3) { const k = Math.min(ad - 3, 1.7) / ad; g.anchor.x += ax * k; g.anchor.z += az * k; } }
    if (done) { g._k11s2mv = false; g.aggro = ag0; g.noEngage = ne0; if (g.order === 'move') { g.order = 'attack'; g.dest = null; } g.anchor = { x: P.pos.x, z: P.pos.z }; g.focus = P; if (g.speed === 3.4) g.speed = sp0; return; }
    g.dest = { x: P.pos.x, z: P.pos.z };
    rt.after(0.5, tick);
  };
  rt.after(0.5, tick);
}
const K11S3ME = !(typeof location !== 'undefined' && /[?&]k11s3me=0\b/.test(location.search));
const K11ALLY = !(typeof location !== 'undefined' && /[?&]k11ally=0\b/.test(location.search));
// 12/19 17:50 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1739 二本・_k11_wave.mjs の二秒ごとの記録）：逆寄せの二十人の波は本人一人を的に
//   寄せ（四〜七m の兵の的が全部本人）、本人の脇に味方が居ないので、囲まれた本人は退き続けて一太刀も返せず（討0）、後から来た味方が波を討っていた（二本で討 1・16）。
//   味方を寄せる輪を四十→七十五m に広げ、波が十八m より遠い間は味方の二組を本人の脇（波の側四m・左右六m）に構えさせ、本人と並んで波を受ける。波の数・強さ・出所は同じ。?k11al2=0 で前
const K11AL2 = !(typeof location !== 'undefined' && /[?&]k11al2=0\b/.test(location.search));
function k11Ally(rt, W) {
  const me = rt.player?.u; if (!me || !W?.g?.count || W.g.routed) return;
  if ((W._k11aT ?? -9) > rt.t - 2) return; W._k11aT = rt.t;
  const c = W.g.center(), dc = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (dc > (K11AL2 ? 75 : 40)) return;
  const F = rt.flags, L = (F._k11aL || (F._k11aL = []));   // 波をまたいで同じ組を寄せ直す（前の波の塊に残さない）
  for (let i = L.length - 1; i >= 0; i--) if (!L[i].count || L[i].routed) L.splice(i, 1);
  if (L.length < 2) {
    const cand = [];
    for (const g of rt.army?.groups || []) {
      if (g.team !== me.team || g.isPlayerSquad || g.routed || g.civ || (g.count || 0) <= 3 || g._k11a) continue;
      const q = g.center(), d = Math.hypot(q.x - me.pos.x, q.z - me.pos.z);
      if (d < 45) cand.push({ g, d });
    }
    cand.sort((a, b) => a.d - b.d);
    for (const { g } of cand) {
      if (L.length >= 2) break;
      g._k11o = { order: g.order, dest: g.dest, anchor: g.anchor, keepMoveOrder: g.keepMoveOrder, aggro: g.aggro, seekRange: g.seekRange, stay: g.stay, fixed: g.fixed };
      g._k11a = true; L.push(g);
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
    }
  }
  for (const g of L) {
    if (!g.count || g.routed) continue;
    // 12/19 17:50 UTC（K11AL2）：波が本人の十八m より遠い間は、本人の脇（波の側へ四m・組ごとに左右へ六m）で構えて待つ。着いたら波の塊へ
    //   波の塊が丸の柵の際より内（崩れて丸へ逃げ戻る残り）なら追わず、本人の脇で構える（act bot 1749：山崎長徳の組が丸の内 (7,1) を行き先に塀の前で二十秒立った）
    if (K11AL2 && (dc > 18 || rOf(c.x, c.z) < FENCE_R + 8)) {
      const ux = (c.x - me.pos.x) / dc, uz = (c.z - me.pos.z) / dc, sd = L.indexOf(g) ? 6 : -6;
      g.order = 'hold'; g.dest = null; g.anchor = { x: me.pos.x + ux * 4 - uz * sd, z: me.pos.z + uz * 4 + ux * sd };
      g.keepMoveOrder = false; g.stay = false; g.fixed = false; g.aggro = 8; g.seekRange = 12;
      continue;
    }
    g.order = 'attack'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = false; g.stay = false; g.fixed = false; g.aggro = 25; g.seekRange = 40;
  }
}
// 12/13 01 UTC クラウド 真田丸の一時間の持ち主（00:36 の残り［未］「逆寄せの本人の討ち 0〜1」・波の兵が減る訳）：
//   act bot --mobile 描かず 二本（0057・波の兵の死に方を army.kill で記録）＝波の兵は崩れて逃げず（逃0）、ほぼ全部が本人の四〜十三m 内で
//   味方の槍に討たれていた（一本目 槍5・射8、二本目 槍19・二十五人の波が十五秒で八人に）。本人が着いて構える間に、そばの味方が先に斬り切る。
//   → 本人の二十五m 内にいる波の兵だけ、本人でない者からの傷を三割五分に（共通の t.takeNonPlayer・天王寺の殿と同じ型）。遠い兵は今まで通り味方が討つ。
//   波の数・強さ・出所・本人の受ける傷は同じ。徳川編だけ。?k11tnp=0 で前
const K11TNP = !(typeof location !== 'undefined' && /[?&]k11tnp=0\b/.test(location.search));
const K11TNP2 = !(typeof location !== 'undefined' && /[?&]k11tnp2=0\b/.test(location.search));
const K11TNPR = typeof location !== 'undefined' && /[?&]k11tnp40=0\b/.test(location.search) ? 25 : 40;
function k11Tnp(rt, W) {
  const me = rt.player?.u; if (!me || !W?.g?.units) return;
  if ((W._k11tT ?? -9) > rt.t - 1) return; W._k11tT = rt.t;
  for (const u of W.g.units) {
    if (!u.alive || u.gone) continue;
    if (u.takeNonPlayer != null && !UX(u)._k11tnp) continue;   // 筋書きが付けた印は触らない
    // 12/19 16:20 UTC 同じ持ち主（act bot --mobile 描かず 1601・1602 三本：逆寄せの波が本人の十五〜四十m に十五秒居る間に二十五→十三人へ減り、本人の討0〜1）：
    //   波の塊は二十五m の輪の外（二十五〜四十m）に多く残り、そこで味方の槍に討たれていた → 輪を遊び手が波へ寄る四十m（botBrain の k11botw2）にそろえる（波の数・強さは同じ・?k11tnp40=0 で前）
    const near = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < K11TNPR && !u.fleeing;
    // 12/25 20:25 UTC 同じ持ち主（act bot --mobile 2013 三本・k11rf で波が本人の八〜十五m まで寄るようになった後も、波の二十人が四十五秒で四人まで味方に討たれ本人の討0〜3）：
    //   本人の輪の内の波の兵が本人でない者から受ける傷を三割五分→二割に（遠い兵は今まで通り・数・強さは同じ）。?k11tnp2=0 で前
    if (near && !UX(u)._k11tnp) { UX(u)._k11tnp = true; u.takeNonPlayer = K11TNP2 ? 0.2 : 0.35; }
    else if (!near && UX(u)._k11tnp) { UX(u)._k11tnp = false; u.takeNonPlayer = undefined; }
  }
}
// 12/27 02 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0206・達成 799秒：締めの逆寄せ 719〜749秒に『敵を前に20秒止まった』十回
//   ＝山崎長徳の組 (-15,108)・本多政重の二の手 (16,88)・取り残された本多の組 (-11,79) が竹束の陣で ord=move keep=true のまま〔型 着いて待つ・行き先無し〕）：
//   逆寄せの始めの pullBack（withdraw＝move・keep・aggro 3）で陣へ着いた後も、六十m 内に打って出た真田の新手が来る間ずっと退きの歩きの形で立つ。
//   → 波の間、陣に着いた（行き先まで五m 内・行き先無し）徳川方の組は、その場で構えの形（hold・要は今いる所・aggro 10）に替える。
//   歩かせない・消さない・数と強さは同じ。本人の四十m 内の波の兵は k11Tnp で味方の刃が二割のまま（本人の斬り合いを奪わない）。?k11camp=0 で前
const K11CAMP = !(typeof location !== 'undefined' && /[?&]k11camp=0\b/.test(location.search));
function k11Camp(rt, W) {
  if ((W._k11cT ?? -9) > rt.t - 2) return; W._k11cT = rt.t;
  const tm = rt.player?.u?.team ?? 0;
  for (const g of rt.army?.groups || []) {
    if (g.team !== tm || gone(g) || !g.count || g.routed || g.isPlayerSquad || g._k11a || g.noAI) continue;
    if (g.order !== 'move' || !g.keepMoveOrder) continue;
    const c = g.center();
    if (g.dest && Math.hypot(g.dest.x - c.x, g.dest.z - c.z) > 5) continue;
    if (!rt.army.nearestEnemy?.({ pos: c, team: tm }, 60, (o) => !o.fleeing && !o.noTarget)) continue;
    g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = false; g.fixed = false; g.stay = false; g.aggro = 10; g.seekRange = 18;
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
}
function k11AllyBack(rt) {
  if (rt.flags) rt.flags._k11aL = null;
  for (const g of rt.army?.groups || []) {
    if (!g._k11a) continue;
    g._k11a = false;
    const o = g._k11o; g._k11o = null; if (o && !g.routed) Object.assign(g, o);
  }
}

const k11_sanadamaru = {
  realCap: isTouch ? 250 : 250 + fujinRealN('k11_sanadamaru'),   // 11/19 iMac army-13（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表の分を上限に足す。携帯は今まで
  playerTaken: 0.7,   // 11/14 クラウド：act bot が堀の前で櫓・小櫓・塀の内の鉄砲に二十〜四十m から八〜二十四ずつ撃たれ続け 488 秒に倒れた（鉄砲 200）。受ける傷を七割に（弾にも効く）
  depth: DEPTH_K11,
  lethal: true,   // 命懸けの戦場（lethal.js）：流れ弾・突然の負傷と討死・制圧・恐怖・孤立
  resumeSteps: [[1, 'begin'], [2, 'attack1'], [3, 'attack2'], [4, 'rush'], [5, 'assault'], [6, 'collapse'], [7, 'withdraw']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  // 身の回りの合戦の跡（timeslip_field.js）。真田丸：十二月初めの冬の朝。霜枯れの草、撃ち込まれた矢・倒れた槍と旗
  timeslip: {
    wet: 0.25, dust: 0.3, trample: 0.35, debris: 1.4, arrows: 1.3, maxSlope: 0.25,
    grass: 0xa8a070, grassTints: [0xffffff, 0xeee4c4, 0xd4c8a4], grassH: 1, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.8,
    // 11/17 クラウド kaito2（K365 874×402）：白い布は泥の色と混ざって灰色の無地の板に見えた。前田・松平の旗の紺と、真田の赤・黒に
    flagColors: [0x2e3a52, 0x24211e, 0x8e1f16],
    // 空堀と切岸には倒れた長物を置かない。縁をまたぐ布や竿が斜めの板として浮くのを防ぐ。
    skip: (x, z) => rOf(x, z) > WALL_R - 4 && rOf(x, z) < FENCE_R + 6,
  },
  // 11/6 描いて遊んだ：篠山の段が二十秒で済み、もぬけの「あれ？」を感じる間が無かった（二2）。前田の竹束の陣（仕寄り）から出て、撃たれながら篠山へ登る
  spawn: { ...KW.fw(SASA0.x - 6, SASA0.z + 62), heading: Math.PI + 0.3 },   // 少し北西へ向ける：篠山（右前）と、左前に井伊・越前の陣が城を背に並んで見える（11/14 司令塔 K286①）
  // 12/07 クラウドわ K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）は、十二月四日に真田丸と八丁目口・谷町口へ寄せた
  //   前田・井伊・松平（越前）と、八丁目口を守った長宗我部（布陣の表では南の堀ぞいの後藤の備・長宗我部の旗）を先に。
  //   伊達・秀忠（岡山）・家康（茶臼山）はこの日寄せなかった（docs/fujin/k11_sanadamaru.md）ので斬り合わせず二線に
  sayu: {
    first: /前田|井伊|松平|長宗我部|後藤/,
    still: (name) => /伊達|秀忠|家康/.test(name),
  },
  noWake: true,
  // 撤収と和議の後に共通の逆寄せを重ねると、停戦後に戦いが再開して結果まで進めなくなる。
  // 12/23 クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0645・1080秒〔失〕：続きの段②が 543秒から打ち切りまで進まず＝続きの段（ownTick）の間に共通の逆寄せ（jikanHold）が始まると戦の update が止まり段の刻限も回らない）
  //   → 続きの段の間（k652m＝on）は共通の逆寄せを始めない（逆寄せは続きの段が済んだ後の winEnd から・兵を増やさない・?k11dpjk=0 で前）
  //   12/24 main へ（12/23 13:30 の gate 通 -19%・act bot 三本達成）
  // 12/25 20:20 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 2005：締めの逆寄せ『侍大将を討て』で「四十五秒なにも起きない」★が二回・段が百三十〜三百秒）：
  //   信貴山・上田・根来と同じ共通の口で、波が本人の五十m に着いた後も本人から十八m より遠い波の兵は駆けて寄せる（数・刃・強さ・刻は同じ）。?k11rf=0 で前
  ...(/[?&]k11rf=0(&|$)/.test(globalThis.location?.search || '') ? {} : { k780RunFar: 18 }),
  k780NoEndWave: (rt, info) => !!rt.flags.returned && !!info?.scriptedEnd || rt.flags.k652m === 'on' && !/[?&]k11dpjk=0/.test(globalThis.location?.search || ''),
  // 続きの段の後に始めた逆寄せ（winEnd）が済んだら、撤収と和議の締めへ戻る
  //   act bot --mobile（12/12 0346・801秒）：逆寄せの間は戦の update が止まり、柵の内の輪に入った前田の寄せ手十五人が一点に重なって攻めのまま立った → 始めに竹束の陣へ退かせる
  //   act bot --mobile 0407：兵の上限（250）で新手が五〜七人しか立たず、九十五m 先から寄せる間に退く味方に討たれ、本人は八十秒余り斬らずに八波が尽きた（討0）
  //   → 始めに、本人から百m より遠く画面の外にいる退いた味方（筋書きの名のある将・本人の組は外さない）を三十人まで陣の奥へ下げて（despawn）新手の枠を空ける。?k11jikan=0 で前
  //   （逆寄せの間も update を回す試し＝0417：丸へ引かせる筋書きが新手を百七十m 先へ連れ戻し、699秒に「消」で締まった→ 止めたまま）
  //   act bot --mobile 0412（769秒）：止めた間に丸の内の惣構の備十九人が攻めのまま行き先無しで一点に重なった → 始めに丸の内の真田方の組をその場で構えさせる（締めの大助・伊木と同じ）
  k780Start(rt) { this.pullBack?.(rt); this.k780Room?.(rt); this.k780Hold?.(rt); rt.say('足軽', '真田が丸から打って出たぞ！　竹束の陣を守れ！', 3.4); },
  k780Resume: (rt) => { const F = rt.flags; if (K11ALLY) k11AllyBack(rt); if (!F.k11AwaitWave) return false; F.k11AwaitWave = false; rt.def.winEnd.call(rt.def, rt); return true; },
  stageGoalsOnly: true,        // 右上の目標は四つの段だけ（「敵を八人討つ」で埋めない。三1）
  goalsAllRows: true,          // 九1・十1：五つの場所と行いを最初から並べ、済んだ物に印を付ける。
  goalsVisibleRows: 5,
  enemyTriangleSigns: true, keepBattleSigns: true, // 見える敵全員に共通の赤い▼。行き先のピンと併せて表示する。
  // 塀や土塁に胴が隠れた兵は、頭上の印だけを空へ出さない。見通しは共通側で五分の一秒ごとに記憶する。
  enemySignVisible: (rt, u) => sightScreenUnit(rt, u),
  nearbyAllySignLimit: 0,      // 味方の頭上に白い丸を出さない（意味の分からない印。五2）
  noFlankCry: true,            // 撃ち崩された寄せ手に、共通の側面攻撃の声を重ねない。
  nearFlagScreenArea: 0.05,    // 11/19 クラウドす【難】写真の目：302秒の正面で近い兵の大きな幟（2.6倍）が画面の右の一割近くを覆った→画面の五分を越えて写る近い幟と竿は描く間避ける。
  // 見出しの札は終わりと討ち取りだけ（「敵の隊が崩れた」や段の見出しは案内の字。kaito 五1）。流れは台詞と動きで分かる
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /討ち取|討死/.test(t),
  introText: '大坂城の南に、真田信繁が出丸を築いた。前田利常の先手として、まず前の篠山を取れ。',   // 11/17 クラウド k365-26：始めの説明（誰が・どこで・なぜ・自分の役目）
  minutes: 15,
  foeHit: 1.05,
  // 11/16 K338（天王寺の出来に上げる）：右上の地図を戻し、遠くの寄せ手の陣（井伊・越前・前田）も点で見せる。陣の名札は遠目でも出す。兵の歩ける枠を地面（260）の内まで広げる
  mapBack: true, mapRange: 170, nameRange: 280, nameRangeSamurai: true, moveLim: 240,
  world: {
    // 12/05 クラウドわ（kaito の手本の空撮 sanadamaru_tehon.jpg：塀の内に赤い幟がびっしり）：開戦の後に見通し（world.vis）が 144→68m に縮み、
    //   寄せ手の側（丸から約九十m）では塀の内の真田の兵の体が消え、持たせた幟も一緒に隠れていた（描かずの60秒 真田の幟の見える数 131→45・霧の描く遠さは 296m）。
    //   本能寺（bodySight 130）にならい、丸の奥の塀まで体と幟を描く（遠い兵は軽い兵の束で描く）。?k11sight=0 で前
    bodySight: (typeof location !== 'undefined' && /[?&]k11sight=0/.test(location.search)) ? 0 : 150,
    // 12/06 クラウドわ 真田丸の手本㉒野の霜：手本の空撮の野は乾いた砂色の土に冬枯れの草だが、こちらは冬の朝の霜（groundFrost 既定 0.55）の白い斑が一面に載り、
    //   丸の前の野が青白い霜の板に見えた（木津川口 12/05 と同じ根）→ 霜を薄く 0.1（冬枯れの色はそのまま）。?k11shimo=0 で前
    ...(/[?&]k11shimo=0/.test(globalThis.location?.search || '') ? {} : { groundFrost: 0.1 }),
    winter: true,   // 11/19 史実照らし（docs/reki_sky_1119.md）：太陽暦の十二月〜一月。冬枯れの草と木
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    // 11/8 critic60 九6：倒れる味方が宙で二つ折れの人形に見えた。本能寺と同じく、倒れを地面で受け、遠目の亡骸の腰と胸も地へ着ける
    groundedFalls: true, contactFalls: true, settleSideFalls: true, settleFallenLimbs: true, settleFallenBody: true, fallPaceSpread: 0.35,
    seed: 1614124,
    time: 'morning',
    // 冬の朝。靄は薄く、丸の上から寄せ手の陣と篠山まで見通せる（11/6 BV「真田丸から外を見ると霧で何も見えない」）
    mist: false, battleViewDistance: 140,
    // 11/14 K292 クラウドし（図鑑の「色の島」）：無名の足軽・鉄砲の三人に一人を家の幟に（真田の赤地に六連銭・前田・井伊の赤・松平の家の旗が塊ごとに立つ）。
    //   厚い四角（blockForm）は付けない＝柵と土塁に沿って並ぶ真田の守り手の列を崩さない。霧の端だけを空気の見通しへ（兵を描く遠さと数は同じ）
    noboriBand: 3, noboriScale: 2.6, clearAir: true,
    // 上町台地の南は住吉・堺まで平らな野。東の生駒は七里の先で低く霞む（11/6 遊んだ：高い山が間近に迫り、大坂が山の盆地に見えた）
    mountainScale: 0.16, mountainHaze: 0.85,
    farReliefScale: 0.12,   // 地図の外の野は低く平らに（北の大坂城の石垣と天守を隠さない）
    groundHalf: 260,
    moveLim: 240,   // 11/16 K338：176 では篠山の南の寄せ手と城の後ろが縁へ寄せられた（天王寺 K315 と同じ手）
    // 12/23 12:55 UTC クラウド 真田丸の一時間の持ち主（_k11_edge.mjs・描かず act bot --mobile 482〜492秒）：崩れて逃げる兵の行き先が戦場の端の外へ伸び、
    //   真田大助の隊の弓が北東の隅 (239,-239) に十秒余り張り付いた（12/20 0400-2 の★★「兵が戦場の外に出た」味方の (-35,241) も同じ型）→ 逃げる行き先は端の十五m 内に留める（?k11flim=0 で前）
    ...(/[?&]k11flim=0\b/.test(globalThis.location?.search || '') ? {} : { fleeWay: (army, u, q) => { if (!q || Math.abs(q.x) <= 225 && Math.abs(q.z) <= 225) return q; let o = K11FQ.get(u); if (!o) K11FQ.set(u, o = { x: 0, z: 0 }); o.x = Math.max(-225, Math.min(225, q.x)); o.z = Math.max(-225, Math.min(225, q.z)); return o; } }),
    paths: [[[0, 190], [4, 140], [10, 106], [SASA0.x - 4, SASA0.z + 10]].map(KW.fp)],
    height: KW.on ? (x, z) => { const p = KW.fu(x, z); return height(p.x, p.z); } : height,   // 12/09 K834：地形は前の物差しの式を写しで読み戻す
    moveWay: fenceWay,
    tint(x, z, h, c) {
      if (KW.on) ({ x, z } = KW.fu(x, z));
      const r = rOf(x, z), a = Math.abs(angOf(x, z));
      if (r < FENCE_R + 1.5 && a < SPAN + 0.2) {
        // 段の面は踏み固めた明るい土、切岸は削った濃い土（模型の段々の明暗）
        const slope = (r > WALL_R + 0.6 && r < STEP1.r0) || (r > STEP1.r1 && r < STEP2.r0) || (r > STEP2.r1 && r < FENCE_R - 0.6);
        // 11/6 遊んだ：切岸が白い土の崖に見え、空堀が見えなかった（八3）。切岸は削った上町台地の褐色の土、空堀の底は日の届かない濃い土
        const floor = r > STEP2.r0 - 0.4 && r < STEP2.r1 + 0.4;
        if (slope) c.setRGB(c.r * 0.06 + 0.115, c.g * 0.05 + 0.088, c.b * 0.04 + 0.064);   // K442：目標の画の暗い空堀に寄せて一段暗く   // 緑を勝たせない（草を生やさない）
        else if (floor) c.setRGB(c.r * 0.08 + 0.12, c.g * 0.07 + 0.1, c.b * 0.06 + 0.078);
        else c.setRGB(c.r * 0.2 + 0.4, c.g * 0.16 + 0.33, c.b * 0.14 + 0.26);
        return;
      }
      // 丸の後ろの台と空堀（褐色の土）
      if (r < WALL_R + 12 && a >= SPAN + 0.2) { c.setRGB(c.r * 0.12 + (r < WALL_R + 1 ? 0.4 : 0.24), c.g * 0.1 + (r < WALL_R + 1 ? 0.33 : 0.19), c.b * 0.08 + (r < WALL_R + 1 ? 0.26 : 0.14)); return; }
      // 冬枯れの野と刈田（十二月四日は今の暦の一月三日。緑を残さず、明るさだけ借りて枯れ草の色に）
      const l = (c.r + c.g + c.b) / 3;
      c.setRGB(l * 0.45 + 0.25, l * 0.42 + 0.2, l * 0.36 + 0.12);
      if (Math.abs(z + 92) < 8 && Math.abs(x) > 18) c.setRGB(c.r * 0.6, c.g * 0.6, c.b * 0.6);
    },
    clear: (x, z) => (({ x, z } = KW.fu(x, z)), Math.abs(x) < 95 && z > -95 && z < 160),
    trees: 260,
    tufts: 2600,
    treeDensity: (x, z) => (({ x, z } = KW.fu(x, z)), Math.abs(x) > 105 || z > 160 ? 1 : 0.15),
    groves: [{ ...KW.fw(-84, 62), r: 12 * KW.k, n: 16 }, { ...KW.fw(92, 44), r: 12 * KW.k, n: 16 }, { ...KW.fw(SASA0.x + 13, SASA0.z + 11), r: 4 * KW.k, n: 6 },
      // 12/06 クラウドわ 真田丸の手本⑰丸の西の林：手本の空撮は丸の西の空堀の端の脇に濃い緑の松林が帯に茂るが、こちらは丸の西が低い藪だけで緑が無かった。
      //   描かずの480秒の数えで兵の一度も通らない西（x −106〜−66, z −59〜−37）に松を二十四本（共通の木・形と描く回数は同じ）。?k11hayashi=0 で前
      ...(/[?&]k11hayashi=0/.test(globalThis.location?.search || '') ? [] : [{ x: -86, z: -48, r: 14, sx: 1.4, sz: 0.8, n: 24, kind: 'matsu' }])],   // 篠山の木立は頂の南東の縁へ（11/14 クラウドす：頂 (30,56) に置くと、頂に立った本人のカメラが木立の中に入り、黒い葉の塊が宙に浮いて写った）
    // 逃げる真田の兵は、柵の内へ入ったら丸の中へ消える（遊び手を塀の下まで釣り出さない）
    fleeOut: (x, z, team) => (team === 1 ? (rOf(x, z) < FENCE_R - 1 && Math.abs(angOf(x, z)) < SPAN + 0.1) || (rOf(x, z) < FENCE_R + 3 && Math.abs(Math.abs(angOf(x, z)) - GATE) < 0.12) : z > KW.wz(200)),
  },

  *setup(rt) {
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const W = rt.world, F = rt.flags;
    for (const k in NEAR) delete NEAR[k]; K752N.all = K752N.pit = 0;
    F.step = 0; F.ek = 0; F.ak = 0; F.ending = false; F.returned = false; F.begun = false; F.shot = 0;
    // 共通の「横槍が入ったぞ！敵が崩れる！」は言わせない：この日、崩れたのは寄せ手の方（11/6 遊んだら五秒おきに三度出た）
    const say0 = rt.say;
    rt.say = function (who, text, ...rest) { return typeof text === 'string' && /横槍/.test(text) ? false : say0.call(this, who, text, ...rest); };
    // ---- 真田丸：土塁の上の塀（壊せない）・外の柵（正面の一間だけ破れる）・櫓・空堀の縁の柵 ----
    const maru0 = rt.scene.children.length;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    const arc = (r, a0, a1, n) => { const pts = []; for (let i = 0; i <= n; i++) { const q = polar(a0 + (a1 - a0) * i / n, r); pts.push([q.x, q.z]); } return pts; };
    const along = (a) => { const p = polar(a - 0.01, WALL_R), q = polar(a + 0.01, WALL_R); return Math.atan2(-(q.z - p.z), q.x - p.x); };
    // 段の縁の赤茶の板塀（左右の口で切る）
    const G0 = GATE - GATE_W, G1 = GATE + GATE_W;
    // 後ろ（北）も塀で閉じる：丸は堀と塀で四方を囲んだ独立の城（『諸国古城之図』。11/6 BV「後ろから入れてしまう」）
    // 11/10 重さ：壊れない塀の区画（九十余り）を一つずつ描かず、一つの形にまとめて描く（区画の当たりはそのまま。和議で沈める時も一つで沈む）
    yield 1; { const wallGeos = [];
      const itabeiOne = (world, seg, o) => { const m = itabei(world, seg, o); if (m.isMesh) wallGeos.push(m.geometry); const e = new THREE.Object3D(); e.isBatchedPart = true; return e; };
      for (const [a0, a1, n] of [[-SPAN, -G1, 22], [-G0, G0, 30], [G1, SPAN, 22], [SPAN, Math.PI * 2 - SPAN, 24]]) {
        yield 1; yield* wallLineK(rt, arc(WALL_R, a0, a1, n), { team: 1, hp: 1e9, name: '塀', mesh: itabeiOne, segLen: 5, sama: 1.6, h: 2.3 });
        // K666：この戦だけの板塀も門の隙間の物差し（gap_probe.js）に記録する（形・当たりは変えない）
        if (globalThis.__K665 || globalThis.__K666) probeWall('itabei', arc(WALL_R, a0, a1, n));
      }
      if (wallGeos.length) { rt.scene.add(mesh(wallGeos, true)); for (const g of wallGeos) g.dispose(); } }
    const GATES = [];
    // 左右の口：冠木門に閉じた扉を描く（前は開いた扉の絵で、通ろうとすると見えない塊で止められた。11/6 BV・十四8）。東の口は石垣を積んだ虎口（模型）
    yield 1; for (const sd of [-1, 1]) {
      yield 1; const p = polar(sd * G0, WALL_R), q = polar(sd * G1, WALL_R), m = polar(sd * GATE, WALL_R);
      // 当たりで塞ぐ口は扉を閉じて描く（開いた扉の絵に見えない塊で塞がない。BV 続き kaito 11/6・十四8）
      const gw = Math.hypot(q.x - p.x, q.z - p.z) - 0.5;
      const gk = kabukimon(W, m.x, m.z, gw, along(sd * GATE), { doors: false }), gt = tobira(W, m.x, m.z, gw, along(sd * GATE));
      rt.scene.add(gk, gt); GATES.push(gk, gt);
      Object.assign(solidSeg(p.x, p.z, q.x, q.z, 0.3), { missileH: 3, missileType: 'wood' });
    }
    // 12/12 18 UTC クラウド 真田丸の一時間の持ち主（重さ・描く回数）：左右の口の冠木門と閉じた扉（この戦では開けない）は同じ材質のまま柱・扉・閂が一つずつ描かれ、二つの口で一コマ十余り。
    //   LOD の内の物を除き、材質ごとに世界の座標へ焼いて一つへ束ねる（形・色は同じ・形の揃わない物は束ねずそのまま）。
    //   12/12 20 UTC 同じ持ち主の続き：前の試し（?k11gt=1）は冠木門の本体（根の Mesh）ごと抜いて、その子の屋根と LOD まで場から消していた（冠木門は買った部品の門に
    //   入れ替わり根が隠れるので、描く物は扉だけ）。扉の二枚と閂（二つの口で六回・同じ材質）だけを世界の座標へ焼いて一つへ束ねる（形・色・当たり〔camBlock〕は同じ・
    //   この戦では開けも倒しもしない）。六→一（影の描きも四→一）。?k11gt=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k11gt=0\b/.test(location.search))) {
      const L = [];
      for (const g of GATES) {
        if (!g.userData?.leaves) continue;
        g.updateMatrixWorld(true);
        g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.geometry.index) L.push(o); });
      }
      const geos = L.filter((o) => o.material === L[0]?.material).map((o) => { const q = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); return q; });
      let mg = null;
      yield 1; if (geos.length === L.length && L.length >= 2) { try { mg = mergeGeometries(geos); } catch (e) { mg = null; } }
      geos.forEach((q) => q !== mg && q.dispose());
      if (mg) {
        mg.computeBoundingSphere();
        const o = new THREE.Mesh(mg, L[0].material); o.name = '真田丸の左右の口の扉'; o.castShadow = true; o.receiveShadow = true; o.userData.camBlock = true;
        for (const q of L) q.parent.remove(q);
        rt.scene.add(o);
      }
    }
    // 11/14 クラウドさ（K289 真田丸の四枚）：石垣の丈が切岸より低く（最大2.6m）、5m の切岸の途中で石が切れて土の斜面に石の切れ端が浮いて見えた。
    //   丈を切岸の底まで届かせ、空堀の外の縁（下の段の外の上り）は丸の側へ向けて積む（前は外向きで、上りの土に埋もれて欠けて見えた）
    const STONES = [], stone = (r, a0, a1, top = 0.3, maxH = 3.6, out = 1) => { const s = ishigaki(W, arc(r, a0, a1, Math.max(2, Math.round((a1 - a0) * r * 1.2 / 4))), { kind: 'nozura', top, minH: 1.2, maxH, out }); rt.scene.add(s); STONES.push(s); };
    yield 1; stone(WALL_R + 0.9, G1 + 0.01, GATE + 0.5); stone(WALL_R + 0.9, GATE - 0.32, G0 - 0.01);
    stone(STEP1.r1 + 0.4, GATE - 0.12, GATE + 0.55, 0.3, 6.2); stone(FENCE_R - 0.6, GATE - 0.05, GATE + 0.4, 0.2, 3.4, -1);
    // 12/12 クラウド b_osaka 持ち主（重さ・描く回数）：東の口の石垣四本は、買った部品（kit）が読めると石垣ごとに材質二つの束を足し（kitAttach）、一コマ八回描いていた。
    //   部品が付いた後に、四本の部品を材質ごとに一つの形へ焼いて束ねる（形・色・当たりは同じ・和議では丸の物と一緒に沈む）＝8→2。?k1212ishi=0 で前
    if (!/[?&]k1212ishi=0/.test(globalThis.location?.search || '')) {
      const sc = rt.scene, tryMerge = (n) => {
        if (!STONES.every((s) => s.parent === sc)) return;
        const kits = STONES.flatMap((s) => s.children.filter((c) => c.userData?.cgt));
        if (kits.length < STONES.length && n < 40) { setTimeout(() => tryMerge(n + 1), 250); return; }
        if (kits.length < 2) return;
        const by = new Map();
        for (const k of kits) { k.updateMatrixWorld(true); k.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material)) return; const key = m.material.uuid + '|' + m.castShadow + m.receiveShadow; if (!by.has(key)) by.set(key, []); by.get(key).push(m); }); }
        const out = new THREE.Group(); out.name = '真田丸の東の口の石垣（部品）'; out.userData.cgt = true;
        for (const L of by.values()) {
          const geos = L.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld)), mg = mergeGeometries(geos);
          geos.forEach((g) => g !== mg && g.dispose()); if (!mg) return;
          mg.computeBoundingSphere(); const o = new THREE.Mesh(mg, L[0].material);
          o.castShadow = L[0].castShadow; o.receiveShadow = L[0].receiveShadow; o.userData = { ...L[0].userData }; out.add(o);
        }
        for (const k of kits) { k.parent.remove(k); k.traverse((m) => m.isMesh && m.geometry.dispose()); }
        sc.add(out); if (F.maruObjs) F.maruObjs.push(out);
      };
      yield 1; Promise.resolve().then(() => whenCgt(() => setTimeout(() => tryMerge(0), 300)));
    }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    // 12/12 クラウド k11 持ち主（重さ・描く回数）：wallLine は線を一本引くごとに自分の束（BatchedMesh）を一つ作るので、外の柵八本と空堀の底の柵三本が
    //   同じ材質のまま十余りの束に割れ、一コマ十回ほど描いていた（120 秒の測りで名の無い粗い形つきの束が十）。柵を一つの束（FB）へ積み、最後に一度だけ束ねる
    //   （区画ごとの当たり・壊れ方・傾きは同じ。和議で丸の物と一緒に消える）。?k11fb=0 で前
    const FB = (typeof location !== 'undefined' && /[?&]k11fb=0\b/.test(location.search)) ? null : makeSimpleBatch(), FO = FB ? { meshOpt: { batch: FB } } : {};
    yield 1; F.fence = [
      // 外の柵は切れ目なく巡らす（前は左右の口の前が開いていて、柵の内へ入ると出られなくなった）。真田の兵は口の前の木戸から出入りする
      // 西の一間（L_FENCE）は第二の攻めで打ち倒しかける柵（真田の予備が押し返し、傾いたまま残る。docs/sanadamaru_spec_1109.md）
      ...(yield* wallLineK(rt, arc(FENCE_R, -SPAN + 0.1, L_FENCE[0], 30), { team: 1, hp: 1e9, name: '柵', segLen: 6, ...FO })),
      ...(yield* wallLineK(rt, arc(FENCE_R, L_FENCE[1], -0.05, 14), { team: 1, hp: 1e9, name: '柵', segLen: 6, ...FO })),
      ...(yield* wallLineK(rt, arc(FENCE_R, 0.05, F3_FENCE[0], 2), { team: 1, hp: 1e9, name: '柵', segLen: 6, ...FO })),
      ...(yield* wallLineK(rt, arc(FENCE_R, F3_FENCE[1], SPAN - 0.1, 42), { team: 1, hp: 1e9, name: '柵', segLen: 6, ...FO })),
      // K362（kaito「真田丸の裏に容易に入れる」）：外の柵は前の弧（±(SPAN-0.1)）で終わり、その端から北の惣構の堀までの二十歩ほどが開いていて、丸の後ろへ歩いて回れた。
      //   柵の両端から北の惣構の堀の際まで柵を一本ずつ延ばして、丸の裏を閉じる（丸の後ろは城の内から入る所）
      ...[-1, 1].flatMap((sd) => { const e = polar(sd * (SPAN - 0.1), FENCE_R); return wallLine(rt, [[e.x, e.z], [e.x + sd * 4, -91]], { team: 1, hp: 1e9, name: '柵', segLen: 6, ...FO }); }),
      // 11/19 05:55 UTC クラウド 持ち主（b_osaka 持ち主 05:42 ②）：前田編 act bot の1080秒の失敗で、⑦の本人が西の堀の帯を北へ回り (-41,-33) から
      //   帯の端（柵の終わり ±(SPAN-0.1)）をそのまま抜けて丸の裏 (-7,-89) へ出た。外の柵の端から塀の足元まで、帯を横切る柵を一間ずつ立てて裏を閉じる
      ...[-1, 1].flatMap((sd) => { const a = polar(sd * (SPAN - 0.1), WALL_R + 0.8), b = polar(sd * (SPAN - 0.1), FENCE_R); return wallLine(rt, [[a.x, a.z], [b.x, b.z]], { team: 1, hp: 1e9, name: '柵', segLen: 5, ...FO }); }),
    ];
    // 破る柵：正面の一間。鉤縄を掛け、打つと揺れて傾く（どこを・どう倒すかが一目で分かる。十四5）
    yield 1; F.target = (yield* wallLineK(rt, arc(FENCE_R, -0.05, 0.05, 1), { team: 1, hp: 520, name: '真田丸の柵', segLen: 6, mesh: hookFence }))[0];
    F.target.armor = 0.2; F.target.lastHp = F.target.hp;
    F.fence.push(F.target);
    F.target2 = (yield* wallLineK(rt, arc(FENCE_R, L_FENCE[0], L_FENCE[1], 1), { team: 1, hp: 380, name: '真田丸の西の柵', segLen: 6, mesh: hookFence }))[0];
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.target2.armor = 0.2; F.target2.lastHp = F.target2.hp;
    yield 1; F.fence.push(F.target2);
    // K486：②で竹束の組と引き倒す正面の東の一間（鉤縄の柵。倒れたまま残り、⑤の正面の一間は別に破る）
    F.target3 = (yield* wallLineK(rt, arc(FENCE_R, F3_FENCE[0], F3_FENCE[1], 1), { team: 1, hp: 600, name: '真田丸の正面の柵', segLen: 6, mesh: hookFence }))[0];
    // 12/25 19:10 UTC 真田丸の一時間の持ち主（K1497・_k11_s3probe ST=2 TG=target3）：②の正面の柵は組の四人の刃だけで八秒で半ば（倒れ）に届き、
    //   「柵を引き倒せ」が九秒で済んでいた → 固さを二割→七割に（組の取り付き四十秒・本人の九十秒の決めは前のまま）。?k11s2a=0 で前
    F.target3.armor = /[?&]k11s2a=0/.test(globalThis.location?.search || '') ? 0.2 : 0.7; F.target3.lastHp = F.target3.hp; F.target3.quick = 40;
    F.fence.push(F.target3);
    hfShare(rt, [F.target, F.target2, F.target3]);   // 12/12 ?k1212hf2：三つの柵の縄と鉤を一つずつの束で
    // 11/18 クラウドす（見回り）：騎馬の本人が外の柵に沿って駆けると、馬の芯が杭の線から0.7mまで寄り、杭と横木が馬の胴と鞍に刺さって見えた。馬だけ0.3m離す（徒歩の兵の寄りは今のまま）
    // 破る二間（鉤縄の柵）も同じ（見回りの測りで本人の馬が西の柵の0.67mまで寄っていた）
    yield 1; for (const s of F.fence) s.mountPadding = 0.3;
    // 塀の角と横・正面の櫓（塀に跨る一重の櫓）
    // 12/12 18 UTC クラウド 真田丸の一時間の持ち主（重さ・描く回数）：draw_probe（iPhone 932×430 高・SEED=1 WARM=60 BT=1・120秒・徳川編）で、塀の櫓（角と横・正面の櫓と小さな櫓）が
    //   同じ材質（MAT）のまま一棟ずつ別に描かれ一コマ十一回（各 192〜272 三角）。全部を一つの形へ焼いて束ねる（形・色・当たり〔camBlock〕は同じ・和議では丸の物と一緒に消える）。?k11yg=0 で前
    const YG = (typeof location !== 'undefined' && /[?&]k11yg=0\b/.test(location.search)) ? null : [];
    const addYg = (m) => { if (YG && m.isMesh) YG.push(m.geometry); else rt.scene.add(m); };
    yield 1; for (const a of TOWERS) { yield 1; const q = polar(a, WALL_R - 0.6); addYg(maruYagura(W, q.x, q.z, along(a), Math.abs(Math.abs(a) - Math.PI / 4) < 0.01 ? 4 : 3.4, Math.abs(a) < 1)); }   // 正面と角は二重（K362⑤）
    // 塀に沿って並ぶ小屋掛けの小さな櫓（二枚目の模型：塀の上に櫓がたくさん）
    for (let a = -2.1; a <= 2.11; a += 0.35) {
      yield 1; if (TOWERS.some((t) => Math.abs(t - a) < 0.18) || Math.abs(Math.abs(a) - GATE) < 0.18) continue;
      const q = polar(a, WALL_R - 0.6); addYg(maruYagura(W, q.x, q.z, along(a), 2.6));
      if (Math.abs(a) < 1.9) (F.smallT ||= []).push(a);
    }
    if (YG?.length) { const m = mesh(YG, true); m.name = '真田丸の塀の櫓'; rt.scene.add(m); for (const g of YG) g.dispose(); }
    // 各段の柵の列（切岸の足もと）
    rt.scene.add(innerFence(W, [[-SPAN + 0.12, -GATE - 0.1], [-GATE + 0.1, GATE - 0.1], [GATE + 0.1, SPAN - 0.12]], STEP1.r0 + 0.8));
    // 空堀の底の柵（壊せない）：堀へ降りた寄せ手は、ここで止まって上の段から撃たれる（簡単に入れない）
    yield 1; for (const [a0, a1, n] of [[-SPAN + 0.12, -GATE - 0.1, 8], [-GATE + 0.1, GATE - 0.1, 16], [GATE + 0.1, SPAN - 0.12, 8]]) yield* wallLineK(rt, arc(STEP2.r0 + 0.8, a0, a1, n), { team: 1, hp: 1e9, name: '柵', segLen: 5, ...FO });
    yield 1; if (FB) yield* finalizeSimpleBatchK(rt, FB);
    yield 1; { yield 1; const oc = yield* osakaCastleK(W); yield 1; rt.scene.add(oc); SOGAMAE = oc.userData.lod; }
    // K442（目標の画：塀の下は暗く深い空堀）：地面の色は土の写真の混ぜで決まり、tint では空堀が暗くならなかった（野と同じ明るさ）。
    //   切岸と空堀の底に、地面に沿う暗い土の帯を一枚（形は一つ・当たり無し）。段の上は少し明るく残す。和議の土の帯（k11/wagi.js）はこの上に盛る
    // 12/05 クラウドわ 真田丸の手本⑪堀の土の色：手本の空撮の空堀は灰色がかった乾いた土（切岸は灰褐色・底は煤けた灰）だが、こちらは赤茶の黒で、
    //   上から見ると堀だけ茶色い穴に見えた → 明るさはほぼ同じまま、色味だけ灰の土へ寄せる（形・描く回数は同じ）。?k11hai=0 で前
    yield 1; const K11HAI = !/[?&]k11hai=0/.test(globalThis.location?.search || '');
    // 12/06 クラウドわ 真田丸の手本⑱空堀の明るさ：手本の空撮の空堀は暗い灰の土で、切岸の削り跡と底のむらが見えるが、こちらは帯の色に深い堀の掛け算（0x6e6a66）が
    //   重なり、上から見ると切岸も底も墨を流した真っ黒の帯で、⑧⑪のむらも土の色も見えなかった → 掛け算を浅くし、暗い灰の土の明るさへ（形・描く回数は同じ）。?k11sumi=0 で前
    const K11SUMI = !/[?&]k11sumi=0/.test(globalThis.location?.search || '');
    const OSK_AK = rt.world.def.battleKey === 'sanadamaru' && !/[?&]osk1224ak=0/.test(globalThis.location?.search || '');
    yield 1; { const KEY = K11HAI ? [[WALL_R + 0.7, 0x57534c], [STEP1.r0 - 0.2, 0x4b4741], [STEP1.r0 + 0.5, 0x635e55], [STEP1.r1 - 0.4, 0x635e55], [STEP1.r1 + 0.2, 0x42403b],
        [STEP2.r0 - 0.3, 0x33322f], [(STEP2.r0 + STEP2.r1) / 2, 0x2d2c2a], [STEP2.r1 + 0.3, 0x33322f], [FENCE_R - 0.5, 0x4a4640]]
      : [[WALL_R + 0.7, 0x56483a], [STEP1.r0 - 0.2, 0x4a3d30], [STEP1.r0 + 0.5, 0x625342], [STEP1.r1 - 0.4, 0x625342], [STEP1.r1 + 0.2, 0x40352a],
        [STEP2.r0 - 0.3, 0x2e261e], [(STEP2.r0 + STEP2.r1) / 2, 0x271f18], [STEP2.r1 + 0.3, 0x2e261e], [FENCE_R - 0.5, 0x46392c]];
      yield 1; const DIRT = K11HAI ? new THREE.Color(0x8f897d) : K11DIRT;
      // 切岸の上で地面が帯より上へ出ないよう、輪を半歩おきに細かく取る（色は前後の要の輪から混ぜる）
      const RS = []; for (let k = 0; k < KEY.length - 1; k++) { yield 1; const [r0, h0] = KEY[k], [r1, h1] = KEY[k + 1], n = Math.max(1, Math.ceil((r1 - r0) / 0.5));
        for (let j = 0; j < n; j++) RS.push([r0 + (r1 - r0) * j / n, new THREE.Color(h0).lerp(new THREE.Color(h1), j / n).getHex()]); }
      RS.push(KEY[KEY.length - 1]);
      const NA = 170, a0 = -SPAN - 0.08, a1 = SPAN + 0.08, pos = [], col = [], idx = [], cc = new THREE.Color();
      // 12/06 クラウドわ 真田丸の手本㉑切岸の白い楔：外の切岸の立った所で、地面の粗い格子の斜めの辺が帯の点の間から上へ抜け、黒い帯に野の色の細い楔（白い筋）が刺さって見えた。
      //   帯の点の高さを、その点と周りの四つ（0.7m 先）の地の高さの一番高い所に取り、格子の辺が帯の上へ出ないようにする（形・描く回数は同じ）。?k11suji=0 で前
      yield 1; const K11SUJI = !/[?&]k11suji=0/.test(globalThis.location?.search || ''), hMax = (x, z) => Math.max(W.heightAt(x, z), W.heightAt(x + 0.7, z), W.heightAt(x - 0.7, z), W.heightAt(x, z + 0.7), W.heightAt(x, z - 0.7));
      for (let i = 0; i <= NA; i++) { yield 1; const a = a0 + (a1 - a0) * i / NA;
        for (const [r, hex] of RS) { const q = polar(a, r); pos.push(q.x, (K11SUJI ? hMax(q.x, q.z) : W.heightAt(q.x, q.z)) + (LV.s2 < -3 ? 0.42 : 0.18), q.z); /* 12/05 深い空堀：切岸の急な所で地面の粗い格子が帯を抜いて白い筋に出た */ cc.setHex(hex);
          // 12/05 クラウドわ（手本の空撮：堀の底は踏み荒らされた土のむらと、切岸から崩れた明るい土の筋がある）：上から見ると帯が一色の平らな黒い板だった。
          //   帯の色に、角と半径で変わる土のむら（踏み跡の明るい斑・湿った暗い斑・切岸を縦に落ちる崩れの筋）を掛ける。形と描く回数は同じ。?k11mura=0 で前
          if (K11MURA) { const x = q.x, z = q.z, n1 = Math.sin(x * 0.21 + z * 0.13) * Math.sin(z * 0.27 - x * 0.09), n2 = Math.sin(x * 0.63 - z * 0.47 + 1.7) * Math.sin(x * 0.41 + z * 0.71),
              sl = Math.max(0, Math.sin(a * 37 + Math.sin(a * 11) * 2.3)) ** 6 * (r < STEP2.r0 + 0.5 || r > STEP2.r1 - 0.5 ? 1 : 0.35)
            /* 12/06 クラウドわ 真田丸の手本㉕切岸の光の幕：崩れの筋が 6.8m おきに同じ太さ・同じ明るさで並び、切岸に縦の光の幕（カーテン）が規則正しく下りて見えた（手本は暗い切岸に崩れが所々）。
               筋の太さを細く、明るさを角のむらで所々だけ残す（三本に一本ほど）。形と描く回数は同じ。?k11kuzure=0 で前 */
            const slK = K11KUZURE ? Math.max(0, Math.sin(a * 37 + Math.sin(a * 11) * 2.3)) ** 14 * clamp01(Math.sin(a * 5.3 + 1.1) * Math.sin(a * 13.7 + 0.4) * 2.2 + 0.1) * 0.75 * (r < STEP2.r0 + 0.5 || r > STEP2.r1 - 0.5 ? 1 : 0.35) : sl;
            const t = Math.min(0.75, Math.max(0, 0.32 * n1 + 0.18 * n2 + 0.08 + 0.7 * slK)); cc.lerp(DIRT, t).multiplyScalar(0.92 + 0.16 * n2); }
          // 12/24 21:50 クラウド b_osaka 持ち主（前田編・874×402 の写し：柵の三m 外に立つと、柵の向こうの外の切岸と空堀の底が墨の黒い壁で、土塁の上の塀も柵の内の敵も見えなかった）：
          //   人の目の高さから見る前田編だけ、外の切岸と空堀の底を二倍ほど・内の切岸を一倍半明るい灰の土へ（暗い堀の濃淡は残す・形と描く回数は同じ）。?osk1224ak=0 で前
          if (OSK_AK) cc.multiplyScalar(r > STEP2.r1 ? 2.1 : r > STEP1.r1 ? 1.8 : 1.5);
          col.push(cc.r, cc.g, cc.b); } }
      const NR = RS.length;
      yield 1; for (let i = 0; i < NA; i++) for (let j = 0; j < NR - 1; j++) { const p = i * NR + j, q = p + NR; idx.push(p, q, p + 1, p + 1, q, q + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]])); yield 1; g.computeVertexNormals(); }
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, color: LV.s2 < -3 ? (K11SUMI ? 0xc4c0ba : 0x6e6a66) : 0xffffff, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.receiveShadow = true; m.userData.camBlock = false; m.userData.passable = true; /* 地に貼った土の色の帯で壁ではない（collide_audit が数えない・12/06 クラウドか） */ m.name = '空堀の暗い土'; rt.scene.add(m); }
    // 12/06 クラウドわ 真田丸の手本⑮丸の内の地：手本の空撮の丸の内は踏み固めた砂色の土に、冬枯れの草の斑と踏み跡の暗い斑が混じるが、
    //   こちらは野と同じ白っぽい灰で、上から見ると平場が無地の板だった（地の色は土の写真の混ぜで決まり tint では変わらない）。
    //   塀の内に地面に沿う一枚を掛け算で重ね、下の土の写真の肌理は残したまま砂色・草の斑・踏み跡の斑へ寄せる（当たり無し・影無し・描く回数 +1）。?k11hira=0 で前
    yield 1; if (K11HIRA) {
      const NA = 96, RR = [], pos = [], col = [], idx = [], cc = new THREE.Color(), SAND = new THREE.Color(1, 0.9, 0.7), GRASS = new THREE.Color(0.66, 0.84, 0.46), FOOT = new THREE.Color(0.7, 0.63, 0.5), ONE = new THREE.Color(1, 1, 1);
      for (let r = 0; r < WALL_R - 0.3; r += 1.2) RR.push(r); RR.push(WALL_R - 0.3);
      const NR = RR.length;
      for (let i = 0; i <= NA; i++) { yield 1; const a = -SPAN + 2 * SPAN * i / NA, ea = Math.min(1, (SPAN - Math.abs(a)) / 0.25);
        for (const r of RR) { const q = polar(a, r); pos.push(q.x, W.heightAt(q.x, q.z) + 0.1, q.z);
          const x = q.x, z = q.z, n1 = Math.sin(x * 0.19 + z * 0.13) * Math.sin(z * 0.23 - x * 0.15), n2 = Math.sin(x * 0.53 - z * 0.37 + 0.9) * Math.sin(x * 0.29 + z * 0.61);
          cc.copy(SAND);
          const gr = Math.min(0.9, Math.max(0, (n1 - 0.05) * 2.4 + 0.25 * n2)); if (gr > 0) cc.lerp(GRASS, gr);
          const tr = Math.min(0.8, Math.max(0, -n1 - 0.25) * 1.6 + Math.max(0, n2 - 0.5) * 0.8); if (tr > 0) cc.lerp(FOOT, tr);
          cc.lerp(ONE, 1 - Math.min(ea, Math.min(1, (WALL_R - 0.3 - r) / 1.5)));
          col.push(cc.r, cc.g, cc.b); } }
      yield 1; for (let i = 0; i < NA; i++) for (let j = 0; j < NR - 1; j++) { const p = i * NR + j, q = p + NR; idx.push(p, q, p + 1, p + 1, q, q + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.renderOrder = -1; m.userData.camBlock = false; m.raycast = () => {}; m.name = '丸の内の地の斑'; yield 1; rt.scene.add(m); }
    // 12/05 クラウドわ 真田丸の手本⑬堀の底の水溜り：手本の空撮は空堀の底の低い所に雨水が溜まり、空を映して白く光るが、こちらは底が乾いた土だけだった。
    //   底の帯（STEP2）の二か所に、底に沿う浅い水溜りを一枚の形で敷く（当たり無し・影無し・描く回数 +1・口と寄せの道は避ける）。?k11mizu=0 で前
    if (!/[?&]k11mizu=0/.test(globalThis.location?.search || '')) {
      const pos = [], idx = [], rm = (STEP2.r0 + STEP2.r1) / 2, hw = (STEP2.r1 - STEP2.r0) / 2 - 0.35;
      for (const [ac, da] of [[0.52, 0.16], [-1.45, 0.11], [1.45, 0.33]]) { /* 三つ目（12/05 クラウドわ 二人目）：手本の右下＝東の口より奥の底の平らな所（角 1.8 より先は底が崩れて上下する） */ yield 1; const NA = 18, NR = 5, b = pos.length / 3;
        for (let i = 0; i <= NA; i++) { const u = i / NA * 2 - 1, a = ac + da * u, w = hw * Math.sqrt(Math.max(0, 1 - u * u)) * (0.85 + 0.15 * Math.sin(i * 1.7));
          for (let j = 0; j <= NR; j++) { const q = polar(a, rm + w * (j / NR * 2 - 1)); pos.push(q.x, W.heightAt(q.x, q.z) + 0.5, q.z); } }
        for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) { const p = b + i * (NR + 1) + j, q = p + NR + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); } }
      yield 1; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.getY(9 * 6 + 2) < 0) { g.setIndex(idx.map((v, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]])); g.computeVertexNormals(); }   // 向きは一つ目の真ん中の点で見る（端の点は幅0で法線が無い）
      const mz = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8a9598, emissive: 0x2f3638, roughness: 0.3, metalness: 0,   /* 映す空の絵（envMap）が無いので金気は黒く沈む→灰青の色と少しの光で空の照り */ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      mz.userData.camBlock = false; mz.name = '空堀の水溜り'; yield 1; rt.scene.add(mz); }
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 大坂城：真田丸の北の上町台地の北の端（実の一・五 km を一・二 km ほどに寄せ、天守は実の割りより大きく）。丸の上から振り返ると、惣構の向こうに本丸の石垣と天守が大きく見える
    //   （11/6 BV「後ろに大坂城が大きく見えないと、ただの丸い砦」）。遠景で当たりは無い。地図の外の野を城の下に敷く
    try {
      F.osaka = osakaFar(rt, { x: -40, z: -290, s: 2, big: 3.6, land: [[-520, -760, 440, -259]], clipField: 140 });
      farCastle(F.osaka.group);
      // 12/05 クラウドせ（kaito の手本の空撮 docs/kaito_refs_all/20261204/sanadamaru_tehon.jpg：丸の奥に大坂の城下町が地平まで続く）：
      //   地面の格子の外（z −262 より北）の野に、城の東西へ町家の屋根を辻ごとに並べる。遠景の城と同じ奥の深さ（farCastle）で、手前の物と地面には必ず隠れ、
      //   地面の向こうの地平にだけ屋根の海が見える。屋根は口の開いた四角錐（四面）だけ・全部で一つの形（描く回数 +1）。?jokamachi=0 で前
      yield 1; if (!/[?&]jokamachi=0/.test(globalThis.location?.search || '')) {
        const lb = new THREE.Box3().setFromObject(F.osaka.group.children[F.osaka.group.children.length - 1]), ly = lb.min.y + 0.3;
        const hsh = (i) => { const v = Math.sin(i * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
        const haze = new THREE.Color(0x9a9c94), ROOFS = [0x4b4b4e, 0x55524c, 0x6a5c44, 0x434346, 0x5c5850].map((h) => new THREE.Color(h).multiplyScalar(0.7));
        yield 1; const pos = [], col = [], cone = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).toNonIndexed(); cone.rotateY(Math.PI / 4);
        const P = cone.attributes.position, v = new THREE.Vector3();
        let k = 0;
        // 東（城の東の外）と西（城の西の外）。城の形の箱（x −270〜130）は空ける。遠いほど町家を大きく粗く（奥の地平で屋根が潰れて点にならない）
        for (const [x0, z0, x1, z1] of [[134, -262, 440, -560], [-520, -262, -276, -560]]) for (let z = z1; z < z0; ) {
          const st = 6 + (z0 - z) * 0.012; let x = x0;
          for (; x < x1; x += st) {
            k++; if (Math.round((x - x0) / st) % 6 === 5 || Math.round(-z / st) % 5 === 4 || hsh(k * 1.31) < 0.18) continue;   // 辻と空き地
            const big = hsh(k + 23) < 0.025, w = (big ? 2.4 : 1) * st * (0.62 + hsh(k + 7) * 0.2), d = (big ? 2 : 1) * st * (0.58 + hsh(k + 11) * 0.2);
            const h = w * (big ? 0.3 : 0.22), px = x + (hsh(k + 3) - 0.5) * st * 0.2, pz = z + (hsh(k + 5) - 0.5) * st * 0.2, c = ROOFS[big ? 4 : k % 4], rot = (hsh(k + 9) - 0.5) * 0.12;
            for (let i = 0; i < P.count; i++) {
              v.fromBufferAttribute(P, i); v.x *= w + 0.6; v.z *= d + 0.6; v.y = (v.y + 0.5) * h; v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, rot);
              pos.push(px + v.x, ly + 0.6 + v.y, pz + v.z); const s = v.y > h * 0.9 ? 1.12 : (i % 3 ? 1 : 0.86); col.push(c.r * s, c.g * s, c.b * s);
            }
          }
          z += st * 1.15;
        }
        yield 1; cone.dispose();
        const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.computeVertexNormals();
        const town = new THREE.Group(); town.name = '大坂の城下町（遠景）'; town.add(new THREE.Mesh(tg, MAT)); farCastle(town);
        town.children[0].renderOrder = -0.45;   // 奥の深さが詰まる遠い所で、城の下の野より後に描いて屋根を野の上に残す
        rt.scene.add(town);
      }
      // 12/12 クラウド b_osaka 持ち主（全アカウント最優先の重さ・描く回数）：遠景の城（三つ）と城下町（一つ）は同じ材質（FAR_CASTLE・頂点の色・照らさない）で、
      //   一コマ四回に分けて描いていた → 世界の座標へ焼いて一つの形へ束ねる（城を先・町を後の順のまま＝町の屋根は城の下の野より後に描かれる。描く回数 −3）。?k1212far=0 で前
      yield 1; if (!/[?&]k1212far=0/.test(globalThis.location?.search || '')) {
        rt.scene.updateMatrixWorld(true);
        const ms = [], gs = [];
        const pick = (root) => root && root.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.material === FAR_CASTLE && m.geometry.attributes.color) ms.push(m); });
        pick(F.osaka.group); pick(rt.scene.children.find((o) => o.name === '大坂の城下町（遠景）'));
        for (const m of ms) {
          yield 1; const s = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          const g = new THREE.BufferGeometry(); g.setAttribute('position', s.attributes.position); g.setAttribute('color', s.attributes.color);
          g.applyMatrix4(m.matrixWorld); gs.push(g);
        }
        const mg = ms.length > 1 ? mergeGeometries(gs) : null;
        if (mg) {
          for (const m of ms) { yield 1; m.parent.remove(m); m.geometry.dispose(); }
          const one = new THREE.Mesh(mg, FAR_CASTLE); one.name = '大坂城（遠景）'; one.renderOrder = -0.5; one.frustumCulled = false;
          one.castShadow = one.receiveShadow = false; one.userData.noBatch = true; one.userData.camBlock = false;
          rt.scene.add(one);
        }
        for (const g of gs) g.dispose();
      }
      // K442（目標の画：丸の後ろに大坂の町）：惣構の内の東、城の二の丸の外に町家を辻ごとに並べる（基本形の箱と寄棟・当たり無し）。
      //   osaka_far の遠景の深さで描くと野の地面の後ろに隠れたので、地面に置く普通の形に。五十歩四方ごとに一つへ束ね、遠い塊は描く距離（150）で外れる。
      //   惣構の備（smO・x 90〜130, z −110〜−142）は避ける
      yield 1; { const hsh = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
        const WALLS = [0x8a7a62, 0x7a6c58, 0x948670, 0x6c604f], ROOFS = [0x4b4b4e, 0x55524c, 0x6a5c44, 0x434346], chunks = new Map();
        let k = 0;
        // 12/05 クラウドわ（kaito の手本の空撮 sanadamaru_tehon.jpg：丸の奥は惣構の内の全幅に町家が続く）：空撮の同じ角度で撮ると、町は東だけで西（八丁目口の奥）は野のままだった。
        //   東と同じ並べ方で西にも町を置く（惣構の備 smO1・smO5 の x −130〜−90 と八丁目口 (−62,−106) の火は避ける）。当たり無し・五十歩四方ごとに一つ。?k11west=0 で前
        const RECTS = [[86, -250, 236, -148], [138, -146, 236, -106]];
        yield 1; if (!/[?&]k11west=0/.test(globalThis.location?.search || '')) RECTS.push([-236, -250, -86, -150], [-236, -146, -138, -106]);
        // 12/05 クラウドわ 真田丸の手本⑨丸の真後ろの町：同じ南の空撮で撮ると、東西の町の間（丸の真後ろ x −86〜86・惣構の塀の北）が野のまま帯に空き、
        //   手本の「丸の奥に町が地平まで続く」が真ん中で切れていた → 真ん中にも同じ並べ方で町家（城へ通る大通り |x|<5 と八丁目口 (−62,−106) の火の回りは空ける）。
        //   惣構の塀（z −100）の北の城の内で兵は入らない・当たり無し・五十歩四方ごとに一つ。?k11naka=0 で前
        const naka = !/[?&]k11naka=0/.test(globalThis.location?.search || '');
        yield 1; if (naka) RECTS.push([-84, -250, 84, -110]);
        const kiOn = !/[?&]k11ki=0/.test(globalThis.location?.search || ''), KI = [0x3a4a2e, 0x445236, 0x33422c];
        for (const [x0, z0, x1, z1] of RECTS) for (let z = z0; z < z1; z += 4) for (let x = x0; x < x1; x += 3.8) {
          k++; if (Math.round((x - x0) / 3.8) % 5 === 4 || Math.round((z - z0) / 4) % 4 === 3) continue;   // 辻
          if (x0 === -84 && (Math.abs(x) < 5 || Math.hypot(x - HACHI.x, z - HACHI.z) < 20)) continue;   // ⑨ 大通りと八丁目口の火
          if (hsh(k * 1.37) < 0.15) {   // 空き地
            // 12/05 クラウドわ 真田丸の手本⑩町の木立：手本の城下町は屋根の間に寺社と屋敷の木立が濃い緑で点々と混じるが、こちらは灰色の屋根と空き地の地の色だけで
            //   町が一色の板に見えた → 空き地の三つに二つへ丸い樹冠を一本（同じ塊の形へ束ねる・描く回数は同じ・当たり無し）。?k11ki=0 で前
            if (kiOn && hsh(k + 23) < 0.67) {
              const px = x + (hsh(k + 29) - 0.5) * 0.8, pz = z + (hsh(k + 31) - 0.5) * 0.8, r = 1.5 + hsh(k + 37) * 0.9, y = W.heightAt(px, pz);
              const ck = Math.floor(px / 50) + ',' + Math.floor(pz / 50); if (!chunks.has(ck)) chunks.set(ck, []);
              const c = new THREE.SphereGeometry(1, 7, 4); c.scale(r, r * (0.8 + hsh(k + 41) * 0.35), r); c.translate(px, y + r * 1.15, pz); chunks.get(ck).push(paint(c, KI[k % 3]));
            }
            continue;
          }
          const w = 2.4 + hsh(k + 7) * 0.9, d = 2.2 + hsh(k + 11) * 0.8, h = 0.8 + hsh(k + 13) * 0.4, px = x + (hsh(k + 3) - 0.5) * 0.5, pz = z + (hsh(k + 5) - 0.5) * 0.4, y = W.heightAt(px, pz) - 0.15;
          const ck = Math.floor(px / 50) + ',' + Math.floor(pz / 50); if (!chunks.has(ck)) chunks.set(ck, []); const L = chunks.get(ck);
          const b = new THREE.BoxGeometry(w, h, d); b.translate(px, y + h / 2, pz); L.push(paint(b, WALLS[k & 3]));
          const r = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); r.rotateY(Math.PI / 4); r.scale(w + 0.5, 0.9 + hsh(k + 17) * 0.3, d + 0.5); r.translate(px, y + h + 0.45, pz); L.push(paint(r, ROOFS[(k >> 2) & 3]));
        }
        yield 1; for (const L of chunks.values()) { yield 1; const m = mesh(L, false); m.castShadow = false; m.name = '大坂の町'; rt.scene.add(m); for (const g of L) g.dispose(); } }
    } catch (e) { console.warn(e); }
    // 丸の中：真田の陣屋と小屋・俵、塀の内にぐるりと並ぶ旗
    // 真ん中の本陣：白い幕の囲いの中に陣屋（二枚目の模型）
    // 12/06 クラウドわ 真田丸の手本⑯陣屋の屋根：手本の空撮の丸の内は小屋も陣屋も晒れた灰の板葺きだが、陣屋と小屋の六つだけ茅葺きの焦げ茶で、
    //   灰の小屋の列の中に大きな暗い塊が四つ浮いていた → 石置きの板葺き（ita・屋根は晒れた灰 0x9a9282）へ。形の数・描く回数は同じ。?k11ita=0 で前
    const ITA = /[?&]k11ita=0/.test(globalThis.location?.search || '') ? {} : { ita: true };
    // 12/12 クラウド b_osaka 持ち主（重さ・描く回数）：陣屋と小屋の六つは一棟ごとに板と屋根の二つの材質で描き、一コマ十二回（各 200〜3500 三角）。
    //   六つを材質ごとに一つの形へ束ねる（mergeSameMat・当たりは hut の solidRect のまま一棟ずつ・和議で沈むのは束ごと）＝描く回数 −10。?k1212hut=0 で前
    yield 1; const HUTS = [hut(W, 9, -60, 7, 4, Math.PI / 2, ITA), hut(W, -20, -56, 7, 4, Math.PI / 2, ITA), hut(W, 20, -56, 7, 4, Math.PI / 2, ITA), hut(W, -24, -36, 4, 10, 0, ITA),
      // 小屋は旗本（0,-54〜-67）と口の内の槍衆（±13〜16,-21〜-26）の湧く所から外す（11/11 すり抜けの洗い出しで834回埋まっていた）
      hut(W, -15, -31, 5, 3.5, 0.1, ITA), hut(W, 15, -31, 5, 3.5, -0.1, ITA)];
    if (/[?&]k1212hut=0/.test(globalThis.location?.search || '')) rt.scene.add(...HUTS);
    else { const hg = new THREE.Group(); yield 1; hg.add(...HUTS); const hm = mergeSameMat(hg); hm.name = '真田丸の陣屋と小屋'; rt.scene.add(hm); }
    rt.scene.add(jinmaku(W, 0, -59, 13, 8, 4), tawara(W, 10, -46, 0.3, 5), tawara(W, -8, -64, 0.2, 4));
    // 12/05 クラウドわ（kaito の手本の空撮 sanadamaru_tehon.jpg「塀の内に小屋が建ち並ぶ」）：丸の内は小屋が七つだけで、上から見ると平場が地の色で空いていた。
    //   描かずの600秒の数え（丸の内 2m 四方ごとの兵の居た回数）で一度も兵の通らない東と西の平場に、板屋根の長屋（陣小屋）を列に建てる。
    //   形は箱と切妻の板で一つへ束ね（描く回数+1）、当たりは長屋ごとに一つ。和議の後は丸の物と一緒に壊す（maruObjs）。?maruKoya=0 で前
    yield 1; if (!/[?&]maruKoya=0/.test(globalThis.location?.search || '')) {
      const P = [], hs = (i) => { const v = Math.sin(i * 91.7 + 13.3) * 43758.5; return v - Math.floor(v); };
      // 12/05 クラウドわ 真田丸の手本⑭小屋の屋根：手本の空撮の丸の内の小屋は雨風に晒れた明るい灰の板葺きで、赤い幟と土の間に白っぽい屋根の列が見えるが、
      //   こちらは黒に近い灰で屋根が平場に沈み一つの暗い塊に見えた → 晒れた板の灰へ（形・描く回数は同じ）。?k11yane=0 で前
      const YANE_ON = !/[?&]k11yane=0/.test(globalThis.location?.search || '');
      const KABE = [0x6b5640, 0x5e4b37, 0x735d45], YANE = YANE_ON ? [0x8a847a, 0x7c776e, 0x958f84] : [0x4a4540, 0x3f3b37, 0x55504a];
      yield 1; [[10.5, -38, 6], [18, -38, 6], [10.5, -44, 6], [18, -44, 6], [10.5, -50, 6], [16.5, -50, 4.5], [-15, -36, 7], [-15, -41, 7]].forEach(([x, z, L], k) => {
        const D = 2.6, H = 1.9, rot = (hs(k) - 0.5) * 0.06; let y = W.heightAt(x, z);
        for (const [cx, cz] of [[-L / 2, -D / 2], [L / 2, -D / 2], [L / 2, D / 2], [-L / 2, D / 2]]) y = Math.max(y, W.heightAt(x + cx, z + cz));
        const put = (g) => { g.rotateY(rot); g.translate(x, y, z); P.push(g); };
        put(paint(new THREE.BoxGeometry(L, H + 0.3, D).translate(0, (H + 0.3) / 2 - 0.3, 0), KABE[k % 3]));
        const run = Math.hypot(D / 2 + 0.35, 0.75);
        for (const sd of [-1, 1]) {   // 切妻の板屋根（棟は長屋の長さの向き・軒を少し出す）
          const r = new THREE.BoxGeometry(L + 0.5, 0.09, run); r.rotateX(sd * Math.atan2(0.75, D / 2 + 0.35)); r.translate(0, H + 0.21, sd * (D / 2 + 0.35) / 2);
          put(paint(r, YANE[(k + (sd > 0 ? 1 : 0)) % 3]));
        }
        { const a = L / 2, h = 0.6, d = D / 2, v = [-a, 0, d, -a, h, 0, -a, 0, -d, a, 0, -d, a, h, 0, a, 0, d];   // 妻の三角の板壁（両の端）
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
          g.computeVertexNormals(); g.translate(0, H, 0); put(paint(g, KABE[(k + 1) % 3])); }
        put(paint(new THREE.BoxGeometry(L + 0.1, 0.12, 0.12).translate(0, H + 0.62, 0), 0x2f2b27));   // 棟木
        solidRect(x, z, L + 0.18, D + 0.18, rot);
      });
      // 12/12 クラウド b_osaka 持ち主（重さ・描く回数）：陣小屋は同じ材質（MAT）の小屋掛けと一つの形へ束ねる（下の小屋掛けで一緒に出す・描く回数 −1）。?k1212koya=0 で前
      yield 1; if (K1212KOYA) F._jinP = P;
      else { const m = mesh(P, false); m.name = '真田丸の陣小屋'; rt.scene.add(m); for (const g of P) g.dispose(); }
    }
    // 12/05 クラウド 真田丸の持ち主（kaito の手本の空撮 docs/kaito_refs_all/20261204/sanadamaru_tehon.jpg「塀の内に小屋が建ち並ぶ」）：
    //   手本は塀の内の平場に板葺きの低い小屋掛け（兵の詰め小屋）が列をなして並ぶが、こちらは陣屋と小屋が七つだけで平場が地の色に空いていた。
    //   塀の撃ち手の台（WALL_R−3 より外）・予備の四組と陣幕・今の小屋と幟・口へ出る道（予備→左右の口）を空けて、残りの空きに小さな切妻の小屋を並べる。
    //   形は全部で一つ（描く回数 +1）・当たりは小屋ごとの四角（すり抜けない）。和議の後は丸の物と一緒に壊す（maruObjs）。?k11koya=0 で前（クラウドわの陣小屋八棟〔?maruKoya=0〕の所は空ける）
    yield 1; if (!/[?&]k11koya=0/.test(globalThis.location?.search || '')) {
      const hsh = (i) => { const v = Math.sin(i * 57.3 + 91.1) * 43758.5453; return v - Math.floor(v); };
      const boxes = [[7.5, -51.3, 21, -36.7], [-18.5, -42.3, -11.5, -34.7], [-16, -50, 16, -23], [-9, -64.5, 9, -53.5], [6, -63, 12, -57], [-12, -63, -6, -57], [17.5, -59, 22.5, -53], [-22.5, -59, -17.5, -53],
        [-26.5, -41.5, -21.5, -30.5], [-18, -33.5, -12, -28.5], [12, -33.5, 18, -28.5], [8, -48, 12, -44], [-10, -66, -6, -62]];
      const pts = [[0, -68], [-8, -53], [8, -53], [-8, -65], [8, -65], [-14, -40], [14, -40]];
      yield 1; for (const sd of [-1, 1]) for (const [x, z] of [[19, -22], [22, -27], [17, -40], [21, -45], [24, -50], [18, -51], [12, -50.5]]) pts.push([sd * x, z]);
      const lane = (x, z) => { for (const sd of [-1, 1]) { const ax = sd * 8, az = -27, bx = sd * 28, bz = -21, t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
        if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < 3) return true; } return false; };
      const free = (x, z, hw, hd) => rOf(x, z) + Math.max(hw, hd) < WALL_R - 3.4 && !lane(x, z)
        && !boxes.some(([x0, z0, x1, z1]) => x + hw > x0 - 0.5 && x - hw < x1 + 0.5 && z + hd > z0 - 0.5 && z - hd < z1 + 0.5)
        && !pts.some(([px, pz]) => Math.abs(px - x) < hw + 0.6 && Math.abs(pz - z) < hd + 0.6);
      yield 1; const WALLS = [0x4f4234, 0x463b2e, 0x5a4b39], ROOFS = /[?&]k11yane=0/.test(globalThis.location?.search || '') ? [0x48464a, 0x524f4b, 0x3f3e3d] : [0x8e887e, 0x9a948a, 0x7f7a71], L = [];   // ⑭ 晒れた板葺きの灰（上の陣小屋と同じ）
      let k = 0;
      for (let z = -69; z <= -12; z += 3.1) for (let x = -27; x <= 27; x += 3.8) {
        k++; if (hsh(k) < 0.12) continue;   // ところどころ空き地（焚き火・荷の置き場）
        const w = 2.8 + hsh(k + 3) * 0.6, d = 1.9 + hsh(k + 5) * 0.3, px = x + (hsh(k + 7) - 0.5) * 0.5, pz = z + (hsh(k + 9) - 0.5) * 0.4;
        if (!free(px, pz, w / 2, d / 2)) continue;
        let y = Infinity; for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) y = Math.min(y, W.heightAt(px + cx * w / 2, pz + cz * d / 2));
        const eave = 1.45 + hsh(k + 11) * 0.25, rise = 0.75, sl = Math.hypot(d / 2 + 0.3, rise), th = Math.atan2(rise, d / 2 + 0.3);
        const b = new THREE.BoxGeometry(w, eave + 0.3, d); b.translate(px, y - 0.3 + (eave + 0.3) / 2, pz); L.push(paint(b, WALLS[k % 3]));
        for (const s of [-1, 1]) {
          const r = new THREE.BoxGeometry(w + 0.5, 0.09, sl); r.rotateX(s * th); r.translate(px, y + eave + rise / 2, pz + s * (d / 2 + 0.3) / 2);
          L.push(paint(r, ROOFS[(k + (s > 0 ? 0 : 1)) % 3]));
        }
        // 妻の三角（棟の下の切妻）：三面の柱を横に寝かせ、角を上へ（底は軒の高さ・頂は棟）
        const gab = new THREE.CylinderGeometry(1, 1, 1, 3, 1); gab.rotateY(Math.PI / 2); gab.rotateZ(Math.PI / 2); const sy = rise / 1.5;
        gab.scale(w, sy, (d / 2) / 0.866); gab.translate(px, y + eave + 0.5 * sy - 0.02, pz); L.push(paint(gab, WALLS[(k + 1) % 3]));
        Object.assign(solidRect(px, pz, w + 0.2, d + 0.2, 0), { missileH: eave + rise, missileType: 'wood' });
      }
      yield 1; if (L.length) { F.koyaN = L.length / 4; globalThis.__k11koya = F.koyaN; const J = F._jinP || []; F._jinP = null; const LL = [...J, ...L]; const m = mesh(LL, false); m.name = '丸の内の小屋掛け'; rt.scene.add(m); for (const g of LL) g.dispose(); }
    }
    if (F._jinP) { const P = F._jinP; F._jinP = null; const m = mesh(P, false); m.name = '真田丸の陣小屋'; rt.scene.add(m); for (const g of P) g.dispose(); }
    // 幟は一丈二尺〜一丈五尺（4m 余り）。人の何倍もの幟を立てない（11/6 遊んだ。四5）
    // 赤い旗（真田の赤備え）：塀の内にずらり、本陣の周り、外の柵の一隊。幟は横木で張るので、寄せ手（南）へ布の面を向ける
    F.wallFlags = [];   // 12/05 クラウドせ：塀の幟（下の塀の撃ち手に先に持たせる）
    const flag = (x, z, h) => { const f = nobori(W, x, z, 'sanada', h); f.rotation.y = Math.sin(x * 3.1 + z) * 0.25; rt.scene.add(f); F.wallFlags.push(f); };
    yield 1; for (let a = -2.25; a <= 2.26; a += 0.3) { yield 1; if (Math.abs(Math.abs(a) - GATE) < 0.1) continue; const q = polar(a, WALL_R - 1.6); flag(q.x, q.z, 4.5); }
    // K442（kaito 11/20「真田丸これくらいを考えてる」・目標の画 docs/kaito_refs_all/20261120/sanadamaru_goal.jpg）：塀の全周に赤い幟がびっしり。
    //   塀の裏（武者走りの後ろ）に、前の弧は三尺おきほど・後ろは間を空けて一周。幟は束（InstancedMesh）で描くので重さはほぼ増えない
    for (let a = -Math.PI; a < Math.PI; a += Math.abs(a) <= SPAN ? 0.075 : 0.16) {
      yield 1; if (Math.abs(Math.abs(a) - GATE) < 0.13) continue;
      const q = polar(a, WALL_R - 2.4); flag(q.x, q.z, 4.3 + 0.3 * Math.abs(Math.sin(a * 7.3)));
    }
    for (const [x, z] of [[-8, -53], [8, -53], [-8, -65], [8, -65], [-14, -40], [14, -40]]) flag(x, z, 4.2);
    rt.scene.add(nobori(W, 0, -68, 'toyotomi', 4.8));
    // 丸の塀・櫓・柵は、篠山の下からでも霧に沈めない（丸の土塁と櫓の並びが見える）
    farSight(rt.scene.children.slice(maru0), { W, ground: { x: C.x, z: C.z, r: 60 } });
    // 和議の後に壊す丸の物（塀・櫓・柵・旗）。遠景の城は外す（k11/wagi.js）
    yield 1; { const bx = new THREE.Box3(), v = new THREE.Vector3();
      F.maruObjs = rt.scene.children.slice(maru0).filter((o) => o !== F.osaka?.group && Math.hypot((bx.setFromObject(o).getCenter(v)).x - C.x, v.z - C.z) < 52); }
    // 12/05 クラウドわ（kaito の手本の空撮 sanadamaru_tehon.jpg：丸の西と東の砂がちの野に、冬枯れの低い藪が群れて点々と続く）：
    //   こちらは丸の左右が枯れ草の色の平らな野で、上から見ると何も無かった。丸の柵・空堀・篠山・木立・八丁目口・惣構の前の道を避け、
    //   丸の東西（|x| 50〜150）に、低い枯れ藪（腰より下・当たり無し・影を落とさない）を群れごとに置く。形は全部で一つ（描く回数 +1）。
    //   和議で壊す丸の物（maruObjs）の後に足す（丸の物と一緒に消さない）。?k11yabu=0 で前
    // 12/12 クラウド b_osaka 持ち主（重さ・描く回数）：この冬枯れの藪と下の丸の東西の藪は同じ材質・影無し・どちらも戦場いっぱいに広がり毎コマ両方描かれていた
    //   → 形を一つに束ねる（描く回数 −1・形と色は同じ。冬枯れの藪の uv は材質に絵が無く使わないので外す）。?k11yabu1=0 で前
    let yabu1 = null;
    yield 1; if (!/[?&]k11yabu=0/.test(globalThis.location?.search || '')) {
      const hy = (i) => { const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
      const patch = (x, z) => Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06 - 0.7) + 0.6 * Math.sin((x + z) * 0.11 + 2.1);
      const groves = [{ x: -84, z: 62, r: 12 }, { x: 92, z: 44, r: 12 }];   // 前の物差し（藪の所は前の物差しで選び、置く時に写す）
      // 12/25 クラウド b_osaka 持ち主（描く act bot --mobile 874×402 の締めの写真）：竹束の陣の北の野に、この藪が暗いオリーブの錐の開いた株で
      //   霞の明るい枯れ野に「黒い三角・とげ」に浮いて見えた（12/25 02:05 の【未】③）。冬枯れの藁と枯れ枝の色（野の色より一段濃いだけ）にし、
      //   錐を細くして一本ずつの枯れ枝に見せる（三角の数・置く所は同じ。?osk1225yabu=0 で前）
      yield 1; const Y25 = !/[?&]osk1225yabu=0/.test(globalThis.location?.search || '');
      const YABU = Y25 ? [0x8c7b55, 0x7a6a49, 0x9a8760, 0x6e6043, 0x88714e] : [0x55533b, 0x4a4934, 0x625b42, 0x3f3e2e, 0x5b5039], P = [], CAP = isTouch ? 260 : 420;
      let k = 0, n = 0;
      for (let z = -88; z <= 70 && n < CAP; z += 4.6) for (let x = 50; x <= 150 && n < CAP; x += 4.6) for (const sd of [-1, 1]) {
        k++;
        let px = sd * x + (hy(k) - 0.5) * 3.6, pz = z + (hy(k + 1) - 0.5) * 3.6;
        if (patch(px * sd, pz) < 0.35 || hy(k + 2) < 0.35) continue;   // 群れ（間の野は空ける）
        if (rOf(px, pz) < FENCE_R + 5 || Math.abs(pz + 92) < 7 || Math.hypot(px - SASA0.x, pz - SASA0.z) < SASA0.r + 5
          || Math.hypot(px - HACHI.x, pz - HACHI.z) < 16 || groves.some((g) => Math.hypot(px - g.x, pz - g.z) < g.r + 3)) continue;
        ({ x: px, z: pz } = KW.fw(px, pz));   // 12/09 K834：広げた野へ写して置く
        const y = W.heightAt(px, pz), s = 0.45 + hy(k + 3) * 0.5;
        for (let j = 0; j < 4; j++) {   // 枯れ枝の束：細い錐を外へ開いて四本（上から見ると星形のささくれた株。丸い塊にすると石に見えた）
          const h = s * (0.7 + hy(k + 4 + j) * 0.5), g = new THREE.ConeGeometry(s * (Y25 ? 0.11 + hy(k + 8 + j) * 0.07 : 0.22 + hy(k + 8 + j) * 0.12), h, 5, 1, true);
          g.translate(0, h / 2, 0); g.rotateZ((0.35 + hy(k + 12 + j) * 0.45) * (j % 2 ? 1 : -1)); g.rotateY(j * 1.57 + hy(k + 16) * 6.28);
          g.translate(px + (hy(k + 20 + j) - 0.5) * s * 0.8, y - 0.05, pz + (hy(k + 24 + j) - 0.5) * s * 0.8);
          P.push(paint(g, YABU[(k + j) % YABU.length]));
        }
        n++;
      }
      yield 1; if (P.length && !/[?&]k11yabu1=0/.test(globalThis.location?.search || '')) { for (const g of P) g.deleteAttribute('uv'); yabu1 = P; }
      else if (P.length) { const m = mesh(P, false); m.castShadow = false; m.name = '真田丸の冬枯れの藪'; rt.scene.add(m); for (const g of P) g.dispose(); }
    }

    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 12/05 クラウドわ（kaito の手本の空撮 docs/kaito_refs_all/20261204/sanadamaru_tehon.jpg：丸の西の砂地と東の野に低い藪が点々と茂る）：
    //   こちらは丸の東西の野が草の筋だけの平らな地で、空撮では一枚の板に見えた。描かずの480秒の数え（4m 四方ごとの兵の居た回数）で
    //   一度も兵の通らない西（x −108〜−64, z −88〜−32）・東の手前（x 48〜108, z −88〜−78）・東（x 76〜108, z −20〜28）に冬枯れの低い藪（高さ 0.5〜1.1m）を置く。
    //   当たり無し・全部で一つの形（描く回数 +1・影を落とさない）。丸の物ではないので和議でも残す。?k11yabu=0 で前
    yield 1; if (!/[?&]k11yabu=0/.test(globalThis.location?.search || '')) {
      const P = [], hs = (i) => { const v = Math.sin(i * 57.3 + 7.7) * 43758.5; return v - Math.floor(v); }, COL = [0x3c4524, 0x4a4c28, 0x56502c, 0x5c4a2e, 0x434a2a];   // 冬でも葉の残る笹・灌木の暗い緑と枯れ葉の茶（灰に見えると石になる）
      // 12/06 クラウドわ 真田丸の手本㉓藪の色：手本の空撮の藪は日の当たるくすんだ鶯色だが、こちらは暗い緑が空撮の目では霞の青灰に沈み、丸の東西に石の群れのような青黒い塊が並んで見えた
      //   → 少し明るく黄みを足した枯れた鶯色・枯れ葉の茶へ（形と描く回数は同じ）。?k11yabuiro=0 で前
      if (!/[?&]k11yabuiro=0/.test(globalThis.location?.search || '')) COL.splice(0, 5, 0x5a5e22, 0x666226, 0x70602a, 0x6a522c, 0x545e22);
      yield 1; const ball = (() => { const g = new THREE.IcosahedronGeometry(1, 1); g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g);
        // 12/12 クラウド b_osaka 持ち主（重さ・iPhone 932×430 高 120秒：この藪が一つで 3.2万三角＝見える三角の一割近く）：玉の芯は地の上 0.55 の高さで、
        //   一番高い頂が −0.5 より下の面（下の蓋 八面）は地に埋まるか真下を向き、上からも横からも見えない → 落とす（80→72面・形と色は同じ）。?k11yabucap=0 で前
        if (!/[?&]k11yabucap=0/.test(globalThis.location?.search || '')) { const p = m.attributes.position, a = m.index.array, keep = [];
          for (let i = 0; i < a.length; i += 3) if (Math.max(p.getY(a[i]), p.getY(a[i + 1]), p.getY(a[i + 2])) >= -0.5) keep.push(a[i], a[i + 1], a[i + 2]);
          m.setIndex(keep); }
        return m; })();   // 継ぎ目の無い玉（滑らかな影で葉の塊に。角張ると石に見えた）
      let k = 0, lx = 0, lz = 0;
      yield 1; for (const [x0, z0, x1, z1, n] of [[-108, -88, -64, -32, 78], [48, -88, 108, -78, 22], [76, -20, 108, 28, 34]]) {
        yield 1; for (let i = 0; i < n; i++) {
          k++;
          // 群れて茂る：半分は一つ前の藪の近くに寄せる
          const near = i > 0 && hs(k + 41) < 0.5, qx = near ? Math.min(x1, Math.max(x0, lx + (hs(k + 3) - 0.5) * 6)) : x0 + hs(k + 1) * (x1 - x0);
          const qz = near ? Math.min(z1, Math.max(z0, lz + (hs(k + 5) - 0.5) * 6)) : z0 + hs(k + 2) * (z1 - z0);
          lx = qx; lz = qz;
          const { x: px, z: pz } = KW.fw(lx, lz);   // 12/09 K834：広げた野へ写して置く
          const R = 0.6 + hs(k + 7) * 0.8, H = 0.5 + hs(k + 9) * 0.6, y = W.heightAt(px, pz) - 0.12;
          for (let j = 0; j < 3; j++) {   // 一株は三つの潰れた玉。頂を揺らして葉の塊のでこぼこに
            const a = hs(k * 4 + j) * 6.28, o = j ? R * 0.6 : 0, s = j ? 0.66 : 1;
            const g = ball.clone(), q = g.attributes.position;
            for (let v = 0; v < q.count; v++) { const e = 0.78 + hs(k * 13 + j * 5 + v * 1.7) * 0.4; q.setXYZ(v, q.getX(v) * e, q.getY(v) * e, q.getZ(v) * e); }
            g.scale(R * s, H * s, R * s * 0.9); g.rotateY(a); g.translate(px + Math.cos(a) * o, y + H * s * 0.55, pz + Math.sin(a) * o);
            g.computeVertexNormals();
            const pg = paint(g, COL[(k + j) % COL.length]), pp = pg.attributes.position, cc = pg.attributes.color;
            for (let v = 0; v < pp.count; v++) { const f = 0.62 + 0.45 * Math.min(1, Math.max(0, (pp.getY(v) - y) / (H * 1.1))); cc.setXYZ(v, cc.getX(v) * f, cc.getY(v) * f, cc.getZ(v) * f); }   // 株の下は暗く・頂は明るく
            if (pg !== g) g.dispose();
            P.push(pg);
          }
        }
      }
      yield 1; ball.dispose();
      if (yabu1) P.push(...yabu1);
      const m = mesh(P, false); m.castShadow = false; m.name = '丸の東西の藪'; rt.scene.add(m); for (const g of P) g.dispose();
    }
    // ---- 寄せ手の陣：前田の竹束と置き盾の列、本陣 ----
    const rows = [row(W, 104, -40, 2, 2.6, 'take'), row(W, 108, -62, -44, 2.4, 'tate'), row(W, 98, -36, 8, 2.6, 'take'), row(W, 98, 34, 52, 2.6, 'take')];
    rt.scene.add(...rows);
    for (const r of rows) for (const c of r.userData.covers) addMissileCover(rt.army, c);
    yield 1; const mc = yield* campK(rt, { ...KW.fw(-14, 140), facing: Math.PI, team: 0, faction: 'tokugawa', mon: 'maeda', armor: TK,
      general: { name: '前田利光', hat: 'kabuto_m', haori: 0x3a2e24 }, guard: 14, reserve: 0, runTo: KW.fw(0, 120) });
    yield 1; if (mc.general) mc.general._crouch = true;   // 前田利光は本陣の床几に座る（前に出ない）
    // 本陣の組（利光と供回り）と旗本は全軍の寄せ（all_out・mass_assault）に加えない。11/11 bot act：号令 attack に替わると、
    //   陣幕の南の幕（口は北）に阻まれ、供回り八人・旗本十五人が幕の内（z135）で一点に重なって止まった
    yield 1; for (const g of [mc.general?.group, mc.guard]) if (g) g.stay = true;
    // 11/8 critic60 十5：白地の前田の幟が霧の中で「真っ白な柱」に見えた。布を一度だけ写して、霧の中でも白く飛ばない生成りに沈める
    const maedaCloth = new Map();
    for (const [x, z, k, h] of [[-26, 150, 'maeda', 4.8], [-2, 118, 'maeda', 4.2], [14, 116, 'maeda', 4.2]].map(([x, z, ...o]) => [...KW.fp([x, z]), ...o])) {
      yield 1; const f = nobori(W, x, z, k, h);
      f.traverse((o) => { if (o.isMesh && o.material?.map && !Array.isArray(o.material)) { if (!maedaCloth.has(o.material)) { const m = o.material.clone(); m.color.setHex(0x8f8670); maedaCloth.set(o.material, m); } o.material = maedaCloth.get(o.material); } });
      rt.scene.add(f);
    }
    KIT.farVillage(rt, ...KW.fp([130, 170]), { rot: Math.PI, n: 6, fields: 8, seed: 52 });

    // 見せかけの軍勢（軽い作り）は置かない（AA・AF・AQ6）。家康は茶臼山の陣にいて、この戦場にはいない（AR3・AT3）。
    // 11/19 cloud-05（歴史好きの見回り）：信繁・大助・伊木遠雄は翌年の夏の陣まで生きる（伊木は夏の陣・信繁と大助は天王寺口と城で最期）。冬の陣では討たれず手傷で退く（mustLive）
    // 真田丸の中：信繁の本陣と旗本（侍）。塀の内に構え、外へは出ない（総大将は討てる所に出さない）
    yield 1; F.nobu = yield* enemyGroupK(rt, { faction: 'toyotomi', name: '真田信繁の旗本', anchor: { x: 0, z: -54 }, facing: 0, width: 8, aggro: 0, noRout: true, fixed: true, order: 'hold' },
      dress([{ type: 'busho', n: 1, o: { name: '真田信繁', mustLive: true, hat: 'kabuto_sanada', haori: 0x7a1a12 } }, uS(6), uG(2)], SANADA));
    yield 1; for (const u of F.nobu.units) u.speed = u.run = 0;
    F.nobu.stay = true;   // 11/11 bot act：動けない旗本が全軍の寄せ（all_out）で号令 attack に替わり、丸の奥 (0,-60〜-67) で百四十回止まった扱いに。持ち場を守らせる
    if (F.nobu.units[0]) F.nobu.units[0]._crouch = true;   // 信繁は丸の本陣で床几に座る

    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // ---- 味方：前田の先手（山崎長徳の組）・二の手（本多政重）・柵を破る組。槍衾の陣形で並ぶ ----
    yield 1; F.yam = yield* allyGroupK(rt, { faction: 'tokugawa', name: '山崎長徳の組', anchor: { x: SASA.x - 4, z: KW.wz(SASA0.z + 54) }, facing: Math.PI, width: 14, aggro: 8, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '山崎長徳', invuln: true, horse: true } }, uS(4), uA(20), uG(7)], MAEDA));
    yield 1; F.second = yield* allyGroupK(rt, { faction: 'tokugawa', name: '本多政重の二の手', anchor: { x: -10, z: KW.wz(SASA0.z + 58) }, facing: Math.PI, width: 14, aggro: 8, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '本多政重', invuln: true, horse: true } }, uS(3), uA(16), uB(5)], MAEDA));
    yield 1; F.ram = yield* allyGroupK(rt, { faction: 'tokugawa', name: '柵を破る組', anchor: { x: SASA.x + 12, z: KW.wz(SASA0.z + 60) }, facing: Math.PI, width: 5, aggro: 3, noRout: true, formation: 'column' },
      // 仕寄り：前の六人は竹束を抱えて柵へ寄る（共通の tatake。束は本当に玉と矢を止め、矢が刺さる。十四3）
      // 竹束の人数は共通の味方削減で減らさず、前を覆う六人を保つ。
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6, o: { hat: 'jingasa_n', tatake: true, keep: true } }, { type: 'ashigaru', n: 8, o: { hat: 'jingasa_n' } }], MAEDA));
    F.ram.stay = true;   // 柵を打つ段までは全軍の寄せに加えない（上の withdraw の注）
    F.rams = [F.ram];
    // 井伊（八丁目口の前）と越前松平（谷町口の前）：前田の西に初めから陣を構え、城内の爆発まで動かない（湧かせない。布陣図どおり）
    F.surge = [];
    yield 1; for (const [ax, az, lk, nmx, gen, hat] of [[-70, 40, II, '井伊直孝の赤備え', '井伊直孝', 'kabuto_tentsuki'], [-150, 22, ECHI, '松平忠直の越前勢', '松平忠直', 'kabuto_shika']].map(([x, z, ...o]) => [...KW.fp([x, z]), ...o])) {
      yield 1; const g = yield* allyGroupK(rt, { faction: 'tokugawa', name: nmx, anchor: { x: ax, z: az }, fixed: true, facing: Math.PI, width: 16, aggro: 0, speed: 4.2, morale: 90, fleeDir: { x: -0.2, z: 1 }, formation: 'yari' },
        dress([{ type: 'busho', n: 1, o: { name: gen, invuln: true, horse: true, hat } }, uS(4), uA(isTouch ? 8 : 16), uG(3)], lk));
      yield 1; rt.scene.add(nobori(W, ax, az + 8 * KW.k, lk.flag, 4.5));
      F.surge.push(g);
    }
    for (const g of [F.yam, F.second]) { g.defMult = 1.5; g.dmgMult = 1.1; g.aggro = 24; }
    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n) rt.makeSquad({ x: SASA.x + 4, z: KW.wz(SASA0.z + 58) }, Math.PI, [{ kind: 'spear', n: Math.min(n, 16) }]);

    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 12/12 22時 クラウド k11 持ち主（全アカウント最優先・重さ）：段5 で打って出る真田大助（馬上・真田の兜・赤の羽織）と伊木遠雄（馬上）の一人目の作りが
    //   戦の中で一コマ 27ms・15ms（描かず iPhone 見なし _f19_hikkakari SEED=1 450秒 373.3秒 48ms・376.3秒）。井伊の赤備えの馬上の侍も 196秒に 8〜10ms。
    //   読み込みの間に同じ姿を一度作って消す（共通の prewarmLooks・前田編 b_osaka.js は自分で作るので徳川編だけ・数・強さ・出る時は同じ）。?k11pw=0 で前
    yield 1; if (rt.def?.key === 'k11_sanadamaru' && !/[?&]k11pw=0/.test(globalThis.location?.search || '')) {
      try { yield 1; yield* prewarmLooksK(rt, [{ team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'busho', n: 1, o: { name: '真田大助', horse: true, hat: 'kabuto_sanada', haori: 0x7a1a12 } }, { type: 'cavalry', n: 1 }] },
        { team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'busho', n: 1, o: { name: '伊木遠雄', horse: true, hat: 'kabuto_m' } }] },
        { team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'samurai', n: 1, o: { ...II, horse: true } }] }]); } catch (e) { /* 出る時に作る */ }
      // 22:50 同じ持ち主：作って消すだけでは、大助は形の置き場から追い出されて戦の中で 17〜22ms のまま（流し三本）。名のある二人だけは
      //   共通の作り置き（army_reserve.js・F41 の f41pwres と同じ道）に一組残し、打って出る時にそれを渡す（姿・数・強さは同じ。持つのは二人分だけ）。?k11pw=1 で作って消すだけ
      yield 1; if (!/[?&]k11pw=1/.test(globalThis.location?.search || '') && typeof window !== 'undefined') {
        const ap = window.__apx || (window.__apx = {}), o0 = ap.f41pwres; ap.f41pwres = 1;
        try { yield 1; yield* prewarmLooksK(rt, [{ team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'busho', n: 1, o: { name: '真田大助', mustLive: true, horse: true, hat: 'kabuto_sanada', haori: 0x7a1a12 } }] },
          { team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'busho', n: 1, o: { name: '伊木遠雄', mustLive: true, horse: true, hat: 'kabuto_m' } }] }]); } catch (e) { /* 出る時に作る */ } finally { if (o0 === undefined) delete ap.f41pwres; else ap.f41pwres = o0; }
      }
      // 12/12 23時 クラウド k11 持ち主：布陣の表の後立ち（fujin_place.js tLazy・本人の百四十m 内で立つ）の徳川家康の本陣の大将の一人目の作りが
      //   戦の中で 31〜42ms（_f19_hikkakari SEED=1 386〜415秒・add 徳川家康 馬）。表の大将と同じ指定（名と _fjLeader）で作り置きに一人残す。?k11ie=0 で前
      yield 1; if (!/[?&]k11ie=0/.test(globalThis.location?.search || '') && typeof window !== 'undefined') {
        const ap = window.__apx || (window.__apx = {}), o0 = ap.f41pwres; ap.f41pwres = 1;
        try { yield 1; yield* prewarmLooksK(rt, [{ team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'busho', n: 1, o: { name: '徳川家康', _fjLeader: true } }] }]); } catch (e) { /* 出る時に作る */ } finally { if (o0 === undefined) delete ap.f41pwres; else ap.f41pwres = o0; }
      }
      yield;
    }
    // ---- 真田方：塀の内の鉄砲と弓、櫓の上の射手（横矢）、篠山の鉄砲 ----
    yield 1; F.wallG = yield* enemyGroupK(rt, { faction: 'toyotomi', name: '塀の内の鉄砲', anchor: { x: C.x, z: C.z + WALL_R - 4 }, facing: 0, width: 16, spacing: 2.4, aggro: 0, noRout: true },
      dress([uS(2), uG(10), uB(6)], SANADA));
    F.mushaSpots = [];
    // K362：塀の内の鉄砲は前の正面の弧の後ろ（WALL_R-3.4）に、一段高い台（1.7）で並べる。前の狭間の衆の頭越しに撃つ二段の撃ち手
    F.wallG.units.forEach((u, k, all) => { const a = -PERCH_A + (2 * PERCH_A) * (k + 0.5) / all.length, q = polar(a, WALL_R - 3.4); const y = W.heightAt(q.x, q.z) + MUSHA_H2; u.pos.set(q.x, y, q.z); u.perch = { x: q.x, y, z: q.z }; u.perchVat = true; u.heading = Math.atan2(q.x - C.x, q.z - C.z); u.speed = u.run = 0; F.mushaSpots2 = F.mushaSpots2 || []; F.mushaSpots2.push(q); });
    F.towerU = [];
    F.snipeReady = []; F.snipeDistances = [];
    yield 1; TOWERS.forEach((a, i) => {
      // 櫓（maruYagura）の床の上：塀に跨る櫓の真ん中に立ち、板壁の狭間から撃つ（屋根の上に浮かせない。11/6 遊んだ）
      const q = polar(a, WALL_R - 0.6);
      const g = enemyGroup(rt, { faction: 'toyotomi', name: '櫓', anchor: q, facing: a, width: 2, spacing: 1.1, aggro: 0, noRout: true },
        dress([uG(2), i % 2 ? uG(1) : uB(1)], SANADA));
      g.units.forEach((u, k) => { const r = along(a), o = (k - 1) * 0.7; u.tower = { x: q.x + Math.cos(r) * o, z: q.z - Math.sin(r) * o }; u.pos.x = u.tower.x; u.pos.z = u.tower.z; u.speed = u.run = 0; F.towerU.push(u); });
    });
    // 塀に沿う小さな櫓にも鉄砲を一人ずつ（塀の上に櫓がたくさん。どの櫓からも撃ってくる）
    yield 1; {
      const g = yield* enemyGroupK(rt, { faction: 'toyotomi', name: '小櫓の鉄砲', anchor: polar(0, WALL_R - 0.6), facing: 0, width: 4, aggro: 0, noRout: true }, dress([uG(F.smallT.length)], SANADA));
      g.units.forEach((u, k) => { const q = polar(F.smallT[k], WALL_R - 0.6); u.pos.x = q.x; u.pos.z = q.z; u.speed = u.run = 0; u.tower = q; F.towerU.push(u); });
    }
    // 塀の内の西・東の鉄砲と弓：塀の狭間に付いて撃つ（前は塀の外の上の段に立ち、斬って倒せた。11/6 BV「建物・塀の内から撃つ」・十四3）
    F.perch = [];
    yield 1; for (const [a0, a1, nmx] of [[-PERCH_A - 0.5, -0.12, '塀の内の西の鉄砲衆'], [0.12, PERCH_A + 0.5, '塀の内の東の鉄砲衆']]) {
      yield 1; const q0 = polar((a0 + a1) / 2, WALL_R - 3);
      const g = yield* enemyGroupK(rt, { faction: 'toyotomi', name: nmx, anchor: q0, facing: (a0 + a1) / 2, width: 8, spacing: 1.4, aggro: 0, noRout: true },
        dress([uS(1), uG(9), uB(4)], SANADA));
      // 狭間へ置いた後に隊の長方形の持ち場へ歩き戻らせない。櫓と同じく射撃と向き直りだけを行う。
      // K362（11/17 kaito「鉄砲が壁から出ていても中身が無いからフェイク」）：塀（2.3m）の陰の地面に立たせると頭まで隠れ、筒だけが狭間から出て見えた。
      //   塀の裏の武者走り（高さ1.65の台）に上げ、肩から上を塀の上に出して撃たせる（u.perch で足もとを止める）
      g.units.forEach((u, k) => { const q = polar(a0 + (a1 - a0) * (k + 0.5) / g.units.length, WALL_R - 1.1); const y = W.heightAt(q.x, q.z) + MUSHA_H; u.pos.set(q.x, y, q.z); u.perch = { x: q.x, y, z: q.z }; u.perchVat = true; u.heading = Math.atan2(q.x - C.x, q.z - C.z); u.speed = u.run = 0; F.mushaSpots.push(q); });
      g.fire = false;
      F.perch.push(g);
    }
    // 12/05 クラウドせ（kaito の手本の空撮 docs/kaito_refs_all/20261204/sanadamaru_tehon.jpg「塀の内に赤い幟が隙間なく」）：塀の幟は持つ兵の手に付く決まり（orphan_flags.js・9m 内の一人）で、
    //   開戦の時に塀の近くにいた平場の控えの兵が正面の幟を先に取り、奥へ持ち去っていた（正面の弧の撃ち手は指物だけで、塀の上に幟がほとんど無い）。
    //   塀の撃ち手（据えた台の上で動かない）に、いちばん近い塀の幟を先に一本ずつ持たせ、布の面を寄せ手へ向ける（orphan_flags.js follow は
    //   歩く兵の幟と同じく布を兵の後ろへ流していたので、正面の弧の幟は外の寄せ手・空撮からは縁しか見えなかった）。兵も幟も足さない。?wallflag=0 で前
    yield 1; if (!/[?&]wallflag=0/.test(globalThis.location?.search || '')) {
      const free = F.wallFlags.slice();
      for (const u of [...F.wallG.units, ...F.perch.flatMap((g) => g.units)]) {
        yield 1; u.k2FlagFace = 0;   // 持つ幟の布の面を寄せ手へ（前は布が兵の後ろへ流れる向きで、正面の弧の幟は外から見ると縁しか見えなかった）
        if (!u.alive || u._k2Flag || u.look?.flag !== 'sanada') continue;
        let bi = -1, bd = 81;
        for (let i = 0; i < free.length; i++) { const p = free[i].position, d = (p.x - u.pos.x) ** 2 + (p.z - u.pos.z) ** 2; if (d < bd) { bd = d; bi = i; } }
        if (bi < 0) continue;
        const g = free.splice(bi, 1)[0]; u._k2Flag = g; g.userData.k2Holder = u;
      }
    }
    // 11/19 K362 iMac n-hetsugi（kaito「真田丸から鉄砲が撃たれない」）：塀の撃ち手（塀の内の鉄砲・櫓・小櫓・西と東の狭間の衆）六十一人が、
    //   開戦六十秒までに全員、遠い名無しの間引き（depth_reserve.js pruneFar）で消えていた（討たれた者0）。撃ち手は持ち場を守る本物なので外さない
    yield 1; for (const g0 of rt.army.groups) if (['塀の内の鉄砲', '櫓', '小櫓の鉄砲', '塀の内の西の鉄砲衆', '塀の内の東の鉄砲衆'].includes(g0.name)) for (const u of g0.units) u.keepReal = true;
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // K362：武者走り（狭間の衆の踏み台）と二段の台。一人ずつの板の台を一つの形にまとめて描く（当たりは要らない：兵は台の上に据えてある）
    { const parts = [];
      // 11/17：明るい大きな箱の柱に見えた（寄りの写真）→細く低い板の色に（幅0.9・奥行0.8・焦げ茶）
      // 12/05 クラウドわ（kaito の手本 docs/kaito_refs_all/20261204/sanadamaru_tehon.jpg の空撮で見比べ）：一人ずつの箱の台が、上から見ると
      //   塀の内に黒い柱が点々と立つ塊に見えた（兵の居ない時・遠くでは特に）。→ 隣り合う台を板の床で繋いだ一続きの足場（武者走り）に：
      //   床板（厚さ0.14）を撃ち手から撃ち手へ渡し、各撃ち手の下に細い柱を二本。兵の立つ高さは前と同じ。?wamusha=0 で前の箱
      let oldBox = false; yield 1; try { oldBox = new URLSearchParams(location.search).get('wamusha') === '0'; } catch (e) { /* 無ければ新しい足場 */ }
      for (const [list, h, w] of [[F.mushaSpots, MUSHA_H, 0.9], [F.mushaSpots2 || [], MUSHA_H2, 0.85]]) {
        yield 1; if (oldBox) { yield 1; for (const q of list) {
          const a = Math.atan2(q.x - C.x, q.z - C.z), y0 = W.heightAt(q.x, q.z);
          const b = new THREE.BoxGeometry(w, h + 0.3, 0.8); b.rotateY(a); b.translate(q.x, y0 + (h - 0.3) / 2, q.z); parts.push(paint(b, h > 2 ? 0x2e2118 : 0x382819));
        } continue; }
        const L = list.map((q) => ({ q, a: Math.atan2(q.x - C.x, q.z - C.z), y: W.heightAt(q.x, q.z) + h })).sort((p, r) => p.a - r.a);
        L.forEach((p, i) => {
          const r = L[i + 1], ra = p.a;
          // 床：次の撃ち手まで 4.5m 内なら渡す（端は一人分の板）
          const ok = r && Math.hypot(r.q.x - p.q.x, r.q.z - p.q.z) < 4.5;
          const ex = ok ? r.q.x : p.q.x, ez = ok ? r.q.z : p.q.z, len = ok ? Math.hypot(ex - p.q.x, ez - p.q.z) + 0.5 : 0.9;
          const dk = new THREE.BoxGeometry(w, 0.14, len); dk.rotateY(ok ? Math.atan2(ex - p.q.x, ez - p.q.z) : ra + Math.PI / 2);
          dk.translate((p.q.x + ex) / 2, (ok ? (p.y + r.y) / 2 : p.y) - 0.07, (p.q.z + ez) / 2); parts.push(paint(dk, 0x6a4f36));
          // 柱：撃ち手の下に内と外の二本（丸の中心へ向けた奥行の両端）
          const y0 = W.heightAt(p.q.x, p.q.z), sx = Math.sin(ra), sz = Math.cos(ra);
          for (const o of [-w * 0.42, w * 0.42]) { const po = new THREE.BoxGeometry(0.13, h, 0.13); po.translate(p.q.x + sx * o, y0 + h / 2 - 0.1, p.q.z + sz * o); parts.push(paint(po, 0x3e2c1f)); }
        });
      }
      yield 1; if (parts.length) rt.scene.add(mesh(parts, false)); }
    // 丸の内の槍衆：左右の口の内に構えて、打って出る時を待つ（丸の中にこそ大勢。11/6 BV）
    for (const sd of [-1, 1]) {
      yield 1; const q = polar(sd * (GATE - 0.25), WALL_R - 9);
      const gi = yield* enemyGroupK(rt, { faction: 'toyotomi', name: sd < 0 ? '西の口の内の槍衆' : '東の口の内の槍衆', anchor: q, fixed: true, order: 'hold', facing: sd * GATE, width: 7, spacing: 1.3, aggro: 6, noRout: true, formation: 'yari' },
        dress([uS(1), uA(9)], SANADA));
      gi.stay = true;   // 11/11 bot act：全軍の寄せで号令 attack に替わり、東の口の槍衆が丸の内を西へ渡って (-24,-20) で重なり、西の柵の前の本人を突き倒した。口を守らせる
    }
    // K362（kaito「中に誰もいない、スカスカ」）：丸の内の平場（信繁の本陣と塀の間）に、打って出を待つ予備の侍と槍衆を二組（十二人ずつ）。
    //   持ち場を守り外へは出ない（stay）。上から・柵越しに見て、丸の中に兵が詰まって見えるように
    F.maruRes = [];
    // 11/17：上から見て平場がまだ空いて見えたので、本陣の後ろの左右にも二組（計四組・四十八人）
    //   左右に寄せると左の組は主殿の屋根の陰に隠れ、平場の真ん中が空いて見えた→平場の真ん中寄り（左右六歩・前後二列）
    yield 1; for (const [sd, dz] of [[-1, 12], [1, 12], [-1, -2], [1, -2]]) {
      yield 1; const q = { x: C.x + sd * 6, z: C.z + dz };
      // 11/17：十二人の塊四つでは平場（六十×四十歩）が空いて見えた（寄りの写真）→二十人に・横に広げる
      const g = yield* enemyGroupK(rt, { faction: 'toyotomi', name: '丸の内の真田の予備', anchor: q, fixed: true, order: 'hold', facing: 0, width: 9, spacing: 1.4, aggro: 4, noRout: true, formation: 'yari' },
        dress([uS(2), uA(18)], SANADA));   // 12/04 kaito2（K362「中に誰もいない、スカスカ」）：携帯も二十人を初めから立てる（11/21 の八人＋控えは平場が空いて見えた）
      g.stay = true; F.maruRes.push(g);
      // 11/21 kaito2（司令塔の決め：敵の総数は減らさず、同時に立つ数をずらす・携帯の最多270以内）：携帯は前の八人だけ立て、
      //   残りの十二人（侍1・足軽11）は丸の内の奥に控え、前の者が討たれた分だけ出て埋める（refillMaru・総数は同じ二十）
      // （11/21 の携帯の控え g._pool は外した＝二十人とも初めから立つ）
      // 11/19 03:20 UTC 持ち主 POSLOG：四組六十四人が開戦三十秒で全部消えていた（frontFill の遠い名無しの間引き＝depth_reserve.js pruneFar）。
      //   kaito「中に誰もいない、スカスカ」の直しが遊ぶ時には無かった → 口に近い前の二組（三十二人）は外さない（後ろの二組は今のまま上限の枠を譲る）
      // 11/19 04:55 UTC 持ち主：thickness 90・200秒で本人から30〜60m の敵の本物が32人（K281 の四十に届かない）＝後ろの二組が間引かれていた → 四組とも外さない
      for (const u of g.units) u.keepReal = true;
    }
    // 11/18 イ四・難（K362 残り「ぎっしり」）：上から見ると予備の組の頭の間と平場の左右（小屋の間）が地の色で空いて見えた。
    //   本物の兵は上限の内なので数は足さず、組ごとの旗（赤い幟）を後ろの列に林のように立て、左右の空きには控えの小屋の幟の群れを置く。
    //   幟は束（InstancedMesh）で描くので重さはほぼ増えない。和議の後は丸の物と一緒に壊す（maruObjs）
    yield 1; { const nb = (x, z, h) => { const f = nobori(W, x, z, 'sanada', h); f.rotation.y = Math.sin(x * 2.3 + z * 1.7) * 0.3; rt.scene.add(f); F.maruObjs.push(f); };
      for (const g of F.maruRes) { yield 1; const a = g.anchor || g.center || { x: 0, z: 0 }; for (let k = -2; k <= 2; k++) nb(a.x + k * 2.6 + (k & 1) * 0.4, a.z - 5.2 - (k & 1) * 0.9, 4 + ((k + 4) % 3) * 0.25); }
      for (const sd of [-1, 1]) for (const [x, z] of [[19, -22], [22, -27], [17, -40], [21, -45], [24, -50], [18, -51], [12, -50.5]]) nb(sd * x, z, 3.9 + ((x + z) & 1) * 0.4); }
    // 篠山の鉄砲：丘の上で南へ構え、寄せが登り始めると丸の東の口へ引き揚げる（史実：篠山はもぬけの殻）
    const pq = PORT(1);
    F.sasa = yield* enemyGroupK(rt, { faction: 'toyotomi', name: '篠山の真田の鉄砲', anchor: { x: SASA.x, z: KW.wz(SASA0.z - 2) }, fixed: true, facing: Math.PI, width: 7, spacing: 1.6, aggro: 0, noRout: true, keepMoveOrder: true,
      fleeDir: { x: (pq.x - SASA.x) / 80, z: (pq.z - SASA.z) / 80 } }, dress([uS(1), uG(7)], SANADA));
    F.sasa.fire = false;
    // 12/05 14:15 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 3本とも①の討ち取り0）：①の殿は本人が四十八歩に来た刻に湧かせていたが、
    //   K712（近くに湧かせない）で百二十m 先へ立ち直され、頂に着いて十四秒の段の終わりまで本人の四十m 余りの所を歩くだけだった（POSLOG 二本）。
    //   → 殿は戦の初めから篠山の北の肩に伏せて置き（しゃがんで旗を倒す）、四十八歩で立たせる（数・強さは同じ。?k11shin=0 で前）
    yield 1; if (!/[?&]k11shin=0/.test(globalThis.location?.search || '')) {
      F.sasaShin = yield* enemyGroupK(rt, { faction: 'toyotomi', name: '篠山の真田の殿', anchor: { x: SASA.x - 2, z: KW.wz(SASA0.z - 6) }, facing: Math.PI, width: 8, aggro: 0, order: 'hold', seekRange: 6, noRout: true, ambush: true }, dress([uS(3), uA(14)], SANADA));
      F.sasaShin.dmgMult = 0.4;
    }
    rt.scene.add(nobori(W, SASA.x + 3, KW.wz(SASA0.z - 5), 'sanada', 4.5));
    for (const u of [...F.wallG.units, ...F.towerU, ...F.perch.flatMap((g) => g.units), ...F.sasa.units]) { u.group.dmgMult = 0.4; if (u.type === 'gun') u.dmg *= 0.4; }
    // 持ち口は増減しないので、射撃・狙い・補給に同じ一覧を使う。
    yield 1; F.fireGroups = [F.wallG, ...F.perch, ...new Set(F.towerU.map((u) => u.group))];
    // 塀と櫓の射手は狭間を守る。全軍の寄せで突撃へ替えると、塀際へ詰まり、
    // 動けない櫓の兵にも追い討ち・帰還の下知が出て射撃が止まる。
    for (const g of F.fireGroups) g.stay = true;
    // 第一〜最大の攻め（②〜⑤）は「完全失敗にせず、損害が増えて退く・押し戻される」（指示書）。塀・櫓の矢玉だけでは命の一割五分（⑤は一割）より下へ削らない。
    //   11/14 クラウドゆ act bot：②の柵前で櫓と塀の鉄砲に四発続けて撃たれ 134秒で倒れた・⑤でも 514秒で塀の鉄砲に倒れた。刃（打って出の槍）では今まで通り倒れる
    const dmg0 = rt.army.damage;
    rt.army.damage = function (t, amount, src, opts = {}) {
      if (t?.isPlayer && src && src.team === 1 && (opts.kind === 'gun' || opts.kind === 'arrow') && F.step >= 2 && F.step <= 5 && !F.ending) {
        amount = Math.min(amount, Math.max(0, t.hp - t.maxHp * (F.step === 5 ? 0.1 : 0.15)));
        if (!(amount > 0)) return;
      }
      if (t?.isPlayer && src && src.team === 1 && opts.kind !== 'gun' && opts.kind !== 'arrow') {
        // botStat：本人へ振られた刃の行方（当たり・外れ・構え）を数える
        const o = opts.out || (opts.out = {}); o.res = ''; const r = dmg0.call(this, t, amount, src, opts);
        NEAR.res ||= {}; const kk = (o.res || '無') + (t.lastHit?.guard ? '構' : ''); NEAR.res[kk] = (NEAR.res[kk] || 0) + 1; return r;
      }
      return dmg0.call(this, t, amount, src, opts);
    };
    // 11/19 07:00 クラウド kaito2 持ち主 act bot 3回：討ち取り12〜20でも本人へ振られた刃は0〜4（刃の行方 {}・{block:4}・{block:1}）。
    //   一秒ごとの記録で、本人を狙う真田の槍の足軽が二歩半〜三歩半に寄ったまま振らなかった（本人へは間合いを二歩六分に詰める決まり）。
    //   八尾若江（同じ大坂の陣の打ち合い）と同じく、四歩内の本人へ槍で応戦させる（closeCombatAssist）。前田編（b_osaka）は刃が届いているので徳川編だけ
    if (rt.world.def.battleKey === 'k11_sanadamaru') rt.world.def.closeCombatAssist = true;
    F.wallG.fire = false;
    yield 1; for (const u of F.towerU) u.group.fire = false;

    rt.world.setTime('morning');
    // 靄の朝は日が薄い：くっきりした木漏れ日の影を落とさない（11/6 遊んだ。八1）
    if (rt.world.sun) rt.world.sun.intensity *= 0.55;
    if (rt.world.hemi) rt.world.hemi.intensity *= 1.15;
    this.goalsHud(rt);
    rt.setPhase('brief');
    rt.obj('main', '篠山の頂まで登れ', 'main');
    rt.marker('dp', { x: SASA.x, z: SASA.z }, '篠山', { h: 3 });   // 行き先のピンは戦の始めから切らさない（関所3）
    // 戦の前：信繁が南に出丸を築いた。徳川は南へ回った
    yield 1; rt.banner('真田丸', '慶長十九年十二月　大坂城の南');
    rt.say('山崎長徳', '見よ、城の南に突き出た出丸を。真田左衛門佐が築いたものじゃ', 4.4);
    rt.after(4, () => rt.say(nm(rt), '外に柵、その内に空堀。土塁の上に塀と櫓……', 3.6));
    rt.after(7, () => rt.say('前田利光', '大御所様は、仕寄りを掘り進めよ、攻めかかるなと仰せじゃ。井伊と越前の松平殿は西に並ぶ', 4.4));
    rt.after(11, () => rt.say('山崎長徳', 'じゃが篠山から真田の鉄砲に撃たれて、仕寄りが進まぬ。篠山だけは取る', 4.2));
    rt.after(14.5, () => this.begin(rt));
  },

  // 右上の目標：①〜⑤を最初から全部並べ、済んだ物に印（九1・十1）。段の刻限の時計は出さない（段は柵を破るまで続く）
  goals5() {
    // 11/18 クラウド 持ち主（874×402 の写真）：⑦の行き先の▼の札が目標の字の頭から取った「味方」になり、本人の頭上に「味方」と出た。
    //   ▼の札は行き先の名（ピンと同じ。②「真田丸の正面」・⑦「竹束の陣」）にする
    const NOUN = { 1: '真田丸の正面', 6: '竹束の陣' };
    return STAGES.k11_sanadamaru.map(([text], k) => ({ kind: 'stage', k, text, ...(NOUN[k] ? { noun: NOUN[k] } : {}),
      check: (rt) => (k < STAGES.k11_sanadamaru.length - 1 ? (rt.flags.step || 0) >= k + 2 : !!rt.flags.returned) }));
  },
  // 共通の任務札は今の一行だけなので、この戦では目標の札（hud_goals）を重ねて置き換え、両軍の兵の数の棒（armybar）も上に出す（九1・九3・十二1）。
  //   森部（b_moribe.js）と同じ作り。戦が終われば元へ戻す
  goalsHud(rt) {
    const hud = rt.hud;
    if (!hud || !hud.root || typeof document === 'undefined') return;
    hud.root.classList.add('sanada-goals');
    const st = document.createElement('style');
    st.textContent = `
html:root body #hud#hud#hud.sanada-goals:not(.ending):not(.photo) #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }   /* 11/15 クラウドさ：決着の後（.ending）は共通どおり棒を消す（act bot 874×402 の終わりで右上の札と十回重なった） */
html:root body #hud#hud#hud.sanada-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.sanada-goals :is(#armybar, #h-prog) { visibility:hidden !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode .pg-goals li { display:flex !important; white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.sanada-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em.tm) { display:none !important; }
html:root body #hud#hud#hud.sanada-goals .sanada-progress { margin:4px 0 0; font-size:13px; color:#f3e2b4; }`;
    document.head.appendChild(st);
    // 人数と整理した組だけを添える。柵の傷みは傾き・木屑で伝え、残り％の字を重ねない。
    const progress = document.createElement('p');
    progress.className = 'sanada-progress'; progress.hidden = true;
    const hudProgress = hud.progress;
    hud.progress = function (battle) {
      const out = hudProgress.call(this, battle);
      if (battle === rt && this.prog && !rt.over) {
        goalsTick(this.prog, rt);
        const box = this.prog.querySelector('.pg-goals');
        if (box && progress.parentNode !== box) box.appendChild(progress);
        const objective = rt.objectives.find((o) => o.id === 'dp' && !o.state);
        const text = !rt.flags.ending && objective?.progress || '';
        const visible = /^(残り \d+人|整理した組 \d+\/\d+)$/.test(text);
        progress.hidden = !visible;
        if (progress.textContent !== (visible ? text : '')) progress.textContent = visible ? text : '';
      } else progress.hidden = true;
      return out;
    };
    const dispose = rt.dispose;
    rt.dispose = function () {
      hud.progress = hudProgress;
      if (hud.prog) hud.prog.classList.remove('goal-mode');
      hud.root.classList.remove('sanada-goals'); st.remove(); progress.remove();
      return dispose.call(this);
    };
  },

  // ---- 流れ（kaito 11/9 夜 docs/sanadamaru_spec_1109.md「攻めても進めない戦をつまらなくしない」）----
  //   ① 篠山（見る・支度）→ ② 正面の攻め（引きつけての一斉射）→ ③ 西から回り込む（横矢・横の鉄砲衆・柵を倒しかけて予備の槍に押し返される）
  //   → ④ 味方の先走りの渋滞を整理する（信繁を遠くに見せる）→ ⑤ 最大の攻め（柵を破ると中の二の構えと打って出の罠）
  //   → ⑥ 攻撃中止・味方を退かせる → ⑦ 撤収戦（取り残された味方を救い、竹束の陣へ）。毎回ちがう理由で止められ、毎回少し奥まで進む。
  //   段ごとに depthStart をし直す（途中の保存は段の関数を順に流して作り直す：resumeSteps）

  // 段の共通の作り（一度だけ作って使い回す）
  ctx(rt) {
    const F = rt.flags;
    if (F.ctx) return F.ctx;
    // backing: false … 段の敵の後ろに見せかけの控えを付けない（AA）。数は本物の兵で出す
    // fixedSpawn：打って出る兵は丸の左右の口から出る（見えない所から湧かせない。九2）
    // K582 11/22 06:50 UTC クラウド 真田丸の持ち主 act bot --mobile 3本のうち2本（271・363秒）：②正面の柵で撃たれた命が立て直しの手当てだけでは戻らず、
    //   ③の始めに bail3（命二十五未満）が掛かって西へ回り込む第二の攻めの小段五つが一秒で全部飛んだ。立て直しの段で命を八割半まで戻す（前田編・関ヶ原の大谷と同じ restHp 0.85・敵は弱めない）
    // 12/23 19:10 UTC クラウド 真田丸の一時間の持ち主（_k11_s5probe.mjs・⑤の刃の寄り 内0 の訳）：丸の口から打って出る組（東の口の真田の兵・大助・伊木・槍の二番手）を
    //   共通の出し方（spawn_hide.js の端の群れ）が城の奥の端 (±110,-116) へ移し、伊木の隊は丸の裏 (-107,-100) で詰まって本人から百七十m、東の口の兵は端で消え、
    //   ⑤の四十四秒に本人の五m 内へ来た敵が一人も居なかった。口から出る組は ctx.foeBorn で出所（口）のまま組む（popOk・2659 行の土塁の組と同じ・数と強さは同じ・?k11gate=0 で前）
    const K11GATE = !/[?&]k11gate=0\b/.test(globalThis.location?.search || '');
    // 12/23 20:40 UTC クラウド 真田丸の一時間の持ち主（19:35 の残り）：口から出た打って出の組（大助・伊木・槍の二番手・東の口の真田の兵）が、本物の兵の上限 150 で二人ずつしか立たず
    //   （大助の隊も二人）、⑤「打って出た大助の隊を押し返せ」に本人へ寄る刃が足りなかった。この組だけ書いた人数まで出す（共通の capKeep・山中城と同じ手。
    //   一コマ二人ずつの残りを積む時 queueSpawn に capKeep を戻す）。同じ数を sallyFromReserve が丸の内の予備から外すので山は増やさない（?k11sck=0 で前）
    const K11SCK = !/[?&]k11sck=0\b/.test(globalThis.location?.search || '');
    const A0 = rt.army;
    if (K11SCK && A0 && A0.addGroup && !A0._k11Sck) {
      A0._k11Sck = true;
      const ag = A0.addGroup, qs = A0.queueSpawn;
      //   人数は大助十六・伊木十・槍の二番手と東の口は八（二十四ずつでは⑤の生きた兵が 185 まで上がった・描かずの探り 20:41）
      const SCK_N = { 真田大助の隊: 16, 伊木遠雄の隊: 10, 真田の槍の二番手: 8, 東の口の真田の兵: 8 };
      A0.addGroup = function (o) { if (o && o.team !== 0 && !o.capKeep && SCK_N[o.name || '']) { const k = SCK_N[o.name]; o = { ...o, capKeep: k, ck0: k }; } return ag.call(this, o); };
      if (qs) A0.queueSpawn = function (g, list, done) { if (g && g.ck0) { g.capKeep = g.ck0; g.ck0 = 0; } return qs.call(this, g, list, done); };
    }
    F.ctx = { faction: 'toyotomi', flag: 'sanada', armor: SANADA.armor, dmg: 0.4, mass: 0, restHp: 0.85, backing: false, scale: 1.2, fixedSpawn: true, look: (l) => dress(l, SANADA),
      ...(K11GATE ? { foeBorn: (rt2, from, spec) => (/口|大助|伊木|二番手|丸の内/.test(spec?.name || '') ? { x: from.x, z: from.z } : null) } : {}),
      // 撤収の段は withdraw の移動命令を守る。共通の move が先手を「持ち場を守れ」に戻さない。
      friends: () => F.step >= 6 ? [] : [F.yam, F.second, F.flankAid].filter((g) => g && g.count && !g.routed && !g.spent), botSeek: 40,
      // 11/19 クラウド sanadamaru 持ち主 chu bot：③の西へ回り込む間に息が切れると、竹束の陣へ退く先手の組を追って四百秒南へ歩き、印 66m 先のまま立った。
      //   ③では本人から二十歩より遠い退き先を選ばない（近くに無ければ、その場で息を整えて任務の印へ戻る）
      // K582 11/21 クラウド 持ち主 act bot（354秒・270秒で倒れた）：③で命が二十五を割ると、二十歩内に退き先が無く柵の外の際 (-35,-2)・(-27,5) で息を整えて立ち、塀の鉄砲に撃ち倒された
      //   → 四十五歩内で丸から六歩より遠ざかる退き先なら選ぶ（塀の鉄砲の届く所で立ち止まらない。四百秒南へ歩く元の失敗は四十五歩で切る）
      botBackAllowed: (b, x, z) => { const u = b.player && b.player.u; if (F.step !== 3 || !u) return true; const d = Math.hypot(x - u.pos.x, z - u.pos.z); return d < 20 || (d < 45 && rOf(x, z) > rOf(u.pos.x, u.pos.z) + 6); },
      // 退く段で柵の内に居る素直な遊び手は、ピンと同じ破れ口への道を歩く（outStep）
      withdrawWay: (army, u, goal) => { if (F.step < 6 || rOf(goal.x, goal.z) < FENCE_R + 1) return goal; const q = outStep(F, u.pos, F._botOut || (F._botOut = { botRadius: 1.5 })); return q || goal; },
      // 素直な遊び手：柵を打つ段は、目の前に敵がいなければ竹束の陰から柵を打つ（持ち場で南を向いて立ち尽くさない。九7）
      botSteer: (b, inp) => {
        const T = F.breakT, u = b.player.u;
        // 鉄砲のまま槍の間合いへ入らない。近くの敵への受けと反撃は共通の判断を守る。
        const foe = b.army.nearestEnemy(u, 4, (o) => !o.isStruct && !o.noTarget && !o.woundOut && !o.fleeing && !o.invuln && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos));
        if (foe) {
          if (b.player.weapon === 'gun' || b.player.weapon === 'bow') inp.e.add('Digit1');
          return;
        }
        // 11/18 22:15 UTC クラウド 持ち主 act bot（568秒で倒れた）：⑥で麓に着いた後、丸の東の口へ引く大助の隊を追って外の柵の内 (15,2) へ入り、
        //   塀の内の敵に刃が届かず百二十秒立ったまま塀と櫓の鉄砲に撃たれ続けた → 退く段は、柵の六歩外より内へは敵を追わず、柵の内なら破れ口の道で外へ、外なら段の印へ歩く
        //   （22:25 同じ回 act bot：柵の六歩外の境目 (25,9)〜(36,2) で口の内の大助の隊へ寄っては戻され、百三十秒留まった → 一度退き始めたら、その段の印の六歩内まで退き続ける）
        const pin = F.step >= 7 ? RETREAT : RALLY;
        if (F.step >= 6 && !F.ending && (rOf(u.pos.x, u.pos.z) < FENCE_R + 6 || F._botBack === F.step && Math.hypot(pin.x - u.pos.x, pin.z - u.pos.z) > 6)) {
          F._botBack = F.step;
          const q = outStep(F, u.pos, F._botOut || (F._botOut = { botRadius: 1.5 })) || pin;
          if (b.player.lock) inp.e.add('KeyQ');
          inp.leftPressed = false; inp.guardHold = false;
          inp.k.delete('KeyA'); inp.k.delete('KeyS'); inp.k.delete('KeyD');
          b.player.yaw = Math.atan2(q.x - u.pos.x, q.z - u.pos.z); inp.k.add('KeyW');
          return;
        }
        if (!F.breaking || !T || !T.alive || T.invuln) return;
        if (b.player.lock) inp.e.add('KeyQ');
        if (b.player.weapon !== 'spear') inp.e.add('Digit1');
        inp.guardHold = false;
        inp.k.delete('KeyA'); inp.k.delete('KeyS'); inp.k.delete('KeyD');
        const fx = (T.seg[0] + T.seg[2]) / 2, fz = (T.seg[1] + T.seg[3]) / 2;
        // 柵の外（丸から遠い側）の竹束の陰へ寄る。近い束を一つ選ぶだけで、配列を毎コマ作らない
        const rf = rOf(fx, fz);
        let cover = null, best = Infinity;
        for (const g of F.rams) for (const a of g.units) {
          // 搬送済み・倒れて救援を待つ者の古い位置へは寄らない。竹束を構えている兵だけを頼る。
          if (!a.alive || a.gone || a.dying || a.downed || !a.tatake || a.fleeing || a.woundOut || rOf(a.pos.x, a.pos.z) < rf || Math.hypot(a.pos.x - fx, a.pos.z - fz) > 12) continue;
          const d = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z);
          if (d < best) { best = d; cover = a; }
        }
        if (inp.leftPressed && !cover) return;
        let tx = fx, tz = fz;
        if (cover) { const ca = angOf(cover.pos.x, cover.pos.z), q = polar(ca, rOf(cover.pos.x, cover.pos.z) + 1.6); tx = q.x; tz = q.z; }
        else { const q = polar(angOf(fx, fz), rf + 1.2); tx = q.x; tz = q.z; }
        const d = Math.hypot(tx - u.pos.x, tz - u.pos.z);
        if (cover && d > 0.25) { inp.leftPressed = false; b.player.yaw = Math.atan2(tx - u.pos.x, tz - u.pos.z); inp.k.add('KeyW'); return; }
        const vx = T.seg[2] - T.seg[0], vz = T.seg[3] - T.seg[1];
        const along = clamp01(((u.pos.x - T.seg[0]) * vx + (u.pos.z - T.seg[1]) * vz) / (vx * vx + vz * vz || 1));
        const ax = T.seg[0] + vx * along, az = T.seg[1] + vz * along;
        if (cover && Math.hypot(ax - u.pos.x, az - u.pos.z) > 3) { inp.k.delete('KeyW'); inp.leftPressed = false; return; }
        b.player.yaw = Math.atan2(ax - u.pos.x, az - u.pos.z);
        if (d > 2.2) inp.k.add('KeyW'); else { inp.k.delete('KeyW'); inp.leftPressed = b.player.cd <= 0 && !b.player.pending && b.player.sta >= 18; }
      } };
    return F.ctx;
  },

  // 共通の放置・刻限による段飛ばしで、着いた・守ったことにしない。
  steps(rt, list, done) {
    depthStart(rt, this.ctx(rt), list, done);
    for (const s of rt.flags.dp.steps) {
      s.idleAdvance = false; s.noHardCap = true;
      if ((s.kind === 'fight' || s.kind === 'hold') && !Number.isFinite(s.limit)) { s.limit = 240; s.hardLimit = true; }
      if (s.kind === 'move' && s.limit == null) s.limit = Infinity;
      // 段が終了を返しても本人の務めが足りない場合、共通の判定は終了を取り消す。
      // その状態では共通の刻限が動かないため、四分で未達として戦を終えられるようにする。
      if (s.kind === 'fight' || s.kind === 'hold' || s.kind === 'move') {
        const tick = s.tick;
        s.tick = (rt2, C, m, ctx, el, dt) => {
          const done = tick(rt2, C, m, ctx, el, dt);
          if (el >= 240 && (!done || !DP.depthDid(rt2, C, s))) { C.timeout = true; return true; }
          return done;
        };
      }
    }
    // 11/28 06時 K582：上の行が③「西の柵の前まで寄せよ」の七十五秒（段に直に付けた上限）まで消し、act bot --mobile で242秒（戦869秒）→ 決めた上限は残す
  },

  // 味方の先手と二の手を、行き先の脇へ連れて行く（共通の sendFriends と同じ並び）
  // walk：撃ち合わずに行き先まで歩く（西へ回り込む道で、鉄砲と弓が塀の内を撃つたびに組が止まり、一秒に一歩しか進まなかった。11/18 クラウド 持ち主）
  lead(rt, at, walk = false) {
    const fr = this.ctx(rt).friends(rt);
    // 11/18 クラウド 持ち主（物差し⑥）：組をピンの後ろ（南）に置くと、本人の背の後ろに五十人いても前を撮る絵には一人も映らず
    //   「一人で真田丸へ歩く」に見えた（66秒の写真）。ピンより4m丸寄り（柵の 3m 外まで）の左右へ並べ、本人の前に寄せの列が見える
    const a0 = angOf(at.x, at.z), r0 = rOf(at.x, at.z);
    fr.forEach((g, i) => { const k = i - (fr.length - 1) / 2; g.calm = false; g.fire = !walk; g.anchor = polar(a0 + (k * 14) / Math.max(r0, 20), Math.max(FENCE_R + 3, r0 - 4) + (i % 2) * 2); g.order = 'hold'; g.aggro = walk ? 5 : 16; });
  },

  // 進む段：行き先のピンを一つずつ奥へ。stop が真なら（損害が増えた・刻が過ぎた）そこで退きの下知
  push(o) {
    const self = this;
    return { kind: 'push', max: o.max || 200, limit: o.limit ?? Infinity,
      start(rt, C) {
        C.k = 0; rt.obj('dp', o.obj, 'main');
        C.pin = (k) => { C.at = o.pins[k]; C.goal = C.at; rt.marker('dp', C.at, o.label, { h: 3 }); rt.zone('dp', C.at.x, C.at.z, o.r || 5); self.lead(rt, C.at, o.walk && k === 0); };
        C.pin(0);
        // 11/29 00:10 UTC 真田丸の一時間の持ち主 act bot --mobile（POSLOG）：③の始め (3,15) から西の脇の印へまっすぐ行くと、道が丸の柵（四十六）の角を割り（四十四・九）、
        //   本人が柵の際 (-36,-2) に二十七秒押し付けられたまま塀の内の鉄砲に撃たれ（命七十九→三十四）、深手の退きで西の柵の三つの小段が一度に飛んだ（三本とも）
        //   → 組は今まで通り西の脇へ歩かせ、本人の印だけ先に柵の外の通り道（via）へ出し、十m 内か二十秒で西の脇の印へ移す（待ちは足さない）
        if (o.via) { C.viaOn = true; C.at = o.via; C.goal = C.at; rt.marker('dp', C.at, o.label, { h: 3 }); rt.zone('dp', C.at.x, C.at.z, o.r || 5); }
        for (const [w, t, d] of o.say || []) rt.say(w, t, d || 3.4);
      },
      tick(rt, C, m, ctx, el) {
        // 行軍中の新手による共通の刻限延長で、寄せが長く止まらないようにする。
        if (Number.isFinite(o.limit) && el > o.limit) { C.timeout = true; return true; }
        if (C.viaOn) {
          const q = rt.player.u.pos, dv = Math.hypot(q.x - o.via.x, q.z - o.via.z);
          // 12/05 18:15 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 1805）：前田編（b_osaka.js 14:45）と同じ崩れが徳川編にも。通り道の印が二十秒で
          //   遠い西の脇 (-67,-21) へ替わり、まだ丸の正面の東 (22,14) に居た本人は丸の東を回って (37,-5) へ行き、続く「横の鉄砲衆を抑えよ」も東から正面を渡った（その小段 91秒）。
          //   本人が通り道より二十m 以上東に居る間は、三十五秒の刻限まで通り道の印のまま（刻限・数・強さは同じ。?k11via=0 で前）
          const viaHold = el < 35 && q.x > o.via.x + 20 && !/[?&]k11via=0/.test(globalThis.location?.search || '');
          if (dv > 10 && (el < 20 || viaHold)) { rt.objProgress('dp', `あと ${Math.round(dv + Math.hypot(o.via.x - o.pins[0].x, o.via.z - o.pins[0].z))}m`); return false; }
          C.viaOn = false; C.at = C.goal = o.pins[0]; C.pinT = el; rt.marker('dp', C.at, o.label, { h: 3 }); rt.zone('dp', C.at.x, C.at.z, o.r || 5);
        }
        const p = rt.player.u.pos, d = Math.hypot(p.x - C.at.x, p.z - C.at.z);
        // 11/14 クラウドわ bot act：この戦は台詞が声だけで、足軽の声は鳴らない。印の手前 5〜10m で味方に詰まって止まると、任務札も段も変わらず「着いて6秒なにも起きない」（60・69・190・239秒）。
        // 着いたと見なすのは印の 10m 内（味方の列で詰まる柵の前でも届く）。着いたら任務札の進み具合を「味方を待つ」の秒読みに替える
        // 11/20 kaito2（act bot 真田丸 段3 が 400〜950 秒：西の脇へ寄せ手の塊と柵前の乱戦に阻まれ、最も近くて 38〜80m で止まった）：
        //   一つのピンに六十秒いても着けない時は、着いたと見なす輪を 25m に広げる（敵は弱めない・道は変えない。組の寄せの場へ本人が入れば次へ）
        const ra = el - (C.pinT || 0) > (o.wideT || 60) ? 25 : Math.max((o.r || 5) + 5, 10);
        // 深手で退く場合も、本人が正面へ寄せた後だけ退きの段へ進む。陣で待った刻だけでは攻めを果たさない。
        if (rt.player.u.alive && d < (o.r || 5) + 7) C.engaged = true;
        // 一人で駆け抜けない：味方の先手が寄るか、そのピンで十五秒待つまで次へ進まない（攻め一回を二分余りに。11/10 関所の流しで十四秒で済んだ）
        const yc = gone(rt.flags.yam) ? null : rt.flags.yam.center();
        const w8 = el - (C.pinT || 0);
        // kaito 12/11（kaito_play_1211.md 7「待つ時間があり何をすればいいか分からない。〜を待つ任務はやめる」）：印に着く度に「味方の寄せを待つ あと十秒」の秒読みで
        //   十〜十五秒立たせていた。待ちは四秒（味方が遠い時は八秒）に詰め、札は秒読みでなく行い（竹束の陰で槍を構えよ）に。?k1211k11=0 で前
        const K1211W = !/[?&]k1211k11=0\b/.test(globalThis.location?.search || '');
        const WAIT = K1211W ? 4 : 10, WAIT2 = K1211W ? 8 : 15;
        const mates = !yc || Math.hypot(yc.x - C.at.x, yc.z - C.at.z) < 18 || w8 > WAIT2;
        const here = C.k < o.pins.length && (d < ra || el - (C.pinT || 0) > 120);   // 二分着けなければ、組の着いた所から次へ（段が止まらない）
        if (here) rt.objProgress('dp', K1211W ? '竹束の陰で槍を構えよ' : `味方の寄せを待つ あと${Math.max(1, Math.ceil(Math.max(10 - w8, mates ? 0 : 15 - w8)))}秒`);
        else rt.objProgress('dp', `あと ${Math.round(d)}m`);
        // 到着の声は待ち時間の後でなく、初めて印へ着いた時に一度だけ出す。
        if (here && C.arrivedK !== C.k) {
          C.arrivedK = C.k;
          const w = o.at && o.at[C.k];
          if (w) w(rt, C);
          else rt.say('山崎長徳', K1211W ? '組が着いたぞ！　身を低うして、次の竹束へ移れ！' : '組が着いたぞ！　身を低うして、後の手を待て！', 2.6);
        }
        if (here && mates && w8 > WAIT) {
          C.k++; C.pinT = el;
          if (C.k >= o.pins.length) { if (!o.stop) return true; rt.objProgress('dp', 'あと少し……'); }
          else C.pin(C.k);
        }
        return !!(o.stop && C.engaged && el >= (o.minT || 0) && o.stop(rt, C, el));
      },
      end(rt, C) { rt.unmark('dp'); rt.unzone('dp'); if (C.timeout) rt.objFail('dp'); else rt.objDone('dp'); if (o.onEnd) o.onEnd(rt, C); },
    };
  },

  // 段の短さの下限：着いても el 秒までは済ませない（撤収は一分半ほど続く。11/10 関所の流しで五秒で済んだ）
  // sec 秒を過ぎたら、行き先の r 歩内で着いた事にする
  wideArr(st, sec, r) {
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      if (tick(rt, C, m, ctx, el, dt)) return true;
      const p = rt.player.u;
      if (el > sec && p.alive && Math.hypot(p.pos.x - C.at.x, p.pos.z - C.at.z) < r) { C.arr = true; return true; }   // 着いた事にする（済の印。失した音を鳴らさない）
      return false;
    };
    return st;
  },

  // K1497：①は頂に着いた後、取り返しに来た槍を本人が払うまで済まない（上の K1497X）
  k1497s1(st) {
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      let H = C.k1497;
      if (!H) {
        if (!tick(rt, C, m, ctx, el, dt)) return false;
        if (!(K1497X || rt.def?.k1497xAlso === 'def') || (rt.def !== k11_sanadamaru && !rt.def?.k1497xAlso) || !rt.player.u.alive) return true;   // 12/26 b_osaka 持ち主：前田編は k1497xAlso==='def' で ?try=1 無しでも（act bot 0257＝①は五十二秒で着いただけ討0）   // 12/25 クラウド b_osaka 持ち主：前田編（sanadamaru）も def.k1497xAlso で同じ段に
        const P = rt.player.u.pos, q = PORT(1), a0 = Math.atan2(q.x - P.x, q.z - P.z);
        let at = null, far = null;
        for (const r of [34, 40, 46]) {
          for (const da of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, Math.PI]) {
            const x = P.x + Math.sin(a0 + da) * r, z = P.z + Math.cos(a0 + da) * r;
            if (rOf(x, z) < FENCE_R + 6) continue;
            far ||= { x, z };
            if (!inViewSpot(rt, x, z) && !seenSpot(rt, x, z)) { at = { x, z }; break; }
          }
          if (at) break;
        }
        at ||= far || { x: SASA.x, z: SASA.z + 40 };
        const g = enemyGroup(rt, { faction: 'toyotomi', name: '篠山を取り返す真田の槍', anchor: at, popOk: true, k712here: true, capKeep: 8, order: 'attack', facing: Math.atan2(P.x - at.x, P.z - at.z), width: 7, spacing: 1.4, aggro: 60, seekRange: 90, noRout: true }, dress([uS(2), uA(6)], SANADA));
        if (!g) return true;
        g.dmgMult = 0.4; g.noSleepFar = true; g.focus = rt.player.u;
        // 寄せ手の大勢に届く前に斬り尽くされないよう、本人が払い終えるまでは本人の刃と玉だけが通る
        const Hk = rt.army.hooks, prev = Hk.rescueDamage;
        // 12/26 16時 クラウド 真田丸の一時間の持ち主（docs/specs/k11s1ally_1226.md）：味方の刃を 0 にしていたので、本人の三〜八m で味方四十人が囲んで突いても槍七人が三十秒余り命満ちたまま歩いた（不死の兵に見える）。
        //   味方の刃は半分で通し、命の五割より下へは削らない（止めは本人。数・強さ・討ちの数え方は同じ）。?k11s1ally=0 で前
        Hk.rescueDamage = (v, amt, src) => { amt = prev ? prev(v, amt, src) : amt; const h = rt.flags.k1497s1; if (!(h && v.group === h.g && !h.over && !src?.isPlayer)) return amt; return K11S1A ? Math.max(0, Math.min(amt * 0.5, v.hp - v.maxHp * 0.5)) : 0; };
        // 12/31：共通の一撃（12/27 army_combat.js IK1227）は上の下限の後で効くので、味方が槍を十秒で全員倒し、討つ相手のいない段が九十秒の打ち切りまで残った → 味方の刃だけ一撃から外す（元からある takeNonPlayer の口）
        if (K1756KW) for (const u of g.units) u.takeNonPlayer ??= 1;
        H = C.k1497 = { g, t: el, k0: rt.stats?.kills || 0, say: el };
        NEAR.k1 = { d0: Math.round(Math.hypot(at.x - P.x, at.z - P.z)), n0: g.count, dmin: 999, s: 0, ...(C.k1re ? { re: NEAR.k1?.re } : {}) };   // botStat：①の取り返しの槍の湧き・寄り・終わり
        rt.flags.k1497s1 = H;
        rt.unzone('dp');
        rt.obj('dp', '篠山を取り返しに来た真田の槍を討て', 'main');
        rt.say('足軽', '真田の槍が篠山を取り返しに来た！　迎え討て！', 3.4);
      }
      const g = H.g, P = rt.player.u;
      // k11s1bot：本人の刃で倒れかけ・手負いで退いた槍（dying・woundOut・本人が当てた印 heroHitAt）も討ちに数え、残りから外す（深手の者は三十〜五十秒後に死に、討ちの数に入るのが遅れる）
      const down = (u) => K11S1W && u.heroHitAt != null && (u.dying || u.woundOut || !u.alive);
      const got = K11S1W ? Math.max((rt.stats?.kills || 0) - H.k0, g.units.filter(down).length) : (rt.stats?.kills || 0) - H.k0;
      const near = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !(K11S1W && (u.dying || u.woundOut)) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40).length;
      { const K = NEAR.k1; let dm = 999; for (const u of g.units) if (u.alive && !u.gone) dm = Math.min(dm, Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z)); K.now = dm; K.dmin = Math.min(K.dmin, Math.round(dm)); K.s = Math.round(el - H.t); K.got = got; K.n = g.count; if (dm < 6 && K.t6 == null) K.t6 = K.s; }
      // 12/31 クラウド aimi（道案内の抜け探し・紙 docs/specs/michi_nuke_1231.md）：遠くに出た槍は本人の七十m 内で行軍を解かれ（spawn_hide の walk）、気づく遠さ六十m の外で
      //   立ち止まるので、頂で待つ本人の七十二m 先 (98,67) に槍が立ったまま九十秒が過ぎ、一人も討てずに段が流れた → 三十m より遠い間は本人の前まで歩かせ続ける。?k1756kw=0 で前
      if (K1756KW && P.alive && g.count) {
        // 01/02 13:00 UTC クラウド 真田丸の一時間の持ち主（bot --mobile 描かず speed4 1239・1245：①が 68〜177秒・act の t6 46＝三十四m に湧いた槍が六m へ来るまで四十六秒）：
        //   三十m で歩ませを解くと attack の寄りが遅く、本人の前で足踏みする → 十二m まで歩ませる（数・強さ・刻限は同じ・?k11s1n=0 で前・紙 docs/specs/k11s1n_0102.md）
        if (NEAR.k1.now > (K11S1N ? 12 : 30)) {
          if (!(H.walkAt > el)) {
            H.walkAt = el + 3; const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z) || 1;
            g.dest = { x: P.pos.x + (c.x - P.pos.x) / d * 6, z: P.pos.z + (c.z - P.pos.z) / d * 6 }; if (g.order === 'attack' || g.order === 'hold') { g.order = 'move'; g.path = null; g.stay = false; H.walk = true; }
          }
        } else if (H.walk && g.order === 'move') { H.walk = false; g.order = 'attack'; g.dest = null; }
      }
      if (got >= 2 || (got >= 1 && !near)) { H.done = true; H.over = true; return true; }
      // 01/02 04:15 UTC クラウド 真田丸の一時間の持ち主（せっかち bot --mobile 描かず speed4 0358：①槍 n0 8・六m に四十六秒で寄ったが got 0・n 0＝槍八人が本人の手でなく尽き、
      //   討つ相手のいないまま段が百五十秒残り「百一秒 任務札が変わらず敵もいない」★★）→ 本人が一人も討たずに槍の組が尽きたら、一度だけ画面の外から新しい槍を懸け直す
      //   （上の湧きの所をそのまま通す・数と強さは同じ）。二度目も尽きたら待たずに段を閉じる（済の印は出さない）。?k11s1re=0 で前
      if (K11S1RE && got < 1 && !g.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.dying && !u.woundOut)) {   // 深手で倒れかけ（dying）・手負いで退く者は三十〜五十秒 count に残るので、立って戦える者で見る
        if (!C.k1re && P.alive) { C.k1re = true; H.over = true; C.k1497 = null; NEAR.k1.re = Math.round(el - H.t); return false; }
        H.none = true; H.over = true; C.timeout = true; return true;
      }
      if (el - H.t > 90) { H.none = got < 1; H.over = true; C.timeout = true; return true; }
      // 同じ回：印を組の真ん中（手負いで丸へ退く者を含む）に付けると、残りが散った時に印が本人から九十m 先 (155,5) へ飛び、敵のいない所を指した（1245 の 144秒）
      //   → 立って戦える者のうち本人に一番近い者に付ける（?k11s1n=0 で前）
      let mk = null;
      if (K11S1N && P.alive) { let bd = 1e9; for (const u of g.units) { if (!u.alive || u.gone || u.fleeing || u.dying || u.woundOut) continue; const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z); if (d < bd) { bd = d; mk = u.pos; } } }
      if (P.alive && g.count) { g.focus = P; rt.marker('dp', mk || g.center(), '真田の槍', { h: 3 }); }
      rt.objProgress('dp', `あと${Math.max(1, 2 - got)}人`);
      if (el - H.say > 20) { H.say = el; rt.say('山崎長徳', '槍を合わせよ！　この丘を渡すな！', 2.6); }
      return false;
    };
    const end = st.end;
    st.end = (rt, C, m) => { if (C.k1497 && C.timeout && !C.k1497.none) C.timeout = false; end(rt, C, m); };
    return st;
  },

  // 12/25 16時 クラウド 真田丸の一時間の持ち主（K1497「走っただけでミッションクリア」・15617 の残り「段6 も走って十三秒で済む」）：
  //   ⑥「篠山の北の麓へ味方を退かせろ」は麓に着いて四秒で済んでいた。徳川編だけ、麓に着いたら丸の側の画面の外から「麓へ追い縋る真田の槍」が本人へ懸かり、
  //   本人が二人討つ（一人討って四十m 内に残りがいなくても可）まで段を終えない。六十秒で打ち切って⑦へ（戦は止めない）が、本人の討ち0なら⑥の済の印は出さない。
  //   ①の K1497X と同じ ?try=1 の陰（?k1497x=0 で前）。百五十秒の居残りの打ち切り（C.timeout）の時は懸けない
  k1497s6(st) {
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      let H = C.k1497;
      if (!H) {
        if (!tick(rt, C, m, ctx, el, dt)) return false;
        if ((!K1497X && !K11S6D) || rt.def !== k11_sanadamaru || C.timeout || !rt.player.u.alive || rt.flags.ending) return true;
        const P = rt.player.u.pos, q = PORT(1), a0 = Math.atan2(q.x - P.x, q.z - P.z);
        let at = null, far = null;
        // 12/25 21時 クラウド 真田丸の一時間の持ち主（act bot 2123・探り _k11_s6probe_b：⑥が六秒で済み「追い縋る槍」が一度も懸からない＝丸の側の
        //   ±九十度の所が全部画面の中か柵の内で、!at のまま段を終えていた）→ 横から後ろ（±二・二〜π）と四十八m も探し、それでも無ければ十秒まで次のコマで探し直す
        const RS = K11S6W ? (K11S6R ? [30, 36, 42, 48, 56, 64, 72] : [30, 36, 42, 48]) : [30, 36, 42], AS = K11S6W ? [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 2.7, -2.7, Math.PI] : [0, 0.5, -0.5, 1, -1, 1.6, -1.6];
        for (const r of RS) {
          for (const da of AS) {
            const x = P.x + Math.sin(a0 + da) * r, z = P.z + Math.cos(a0 + da) * r;
            if (rOf(x, z) < FENCE_R + 6) continue;
            far ||= { x, z };
            if (!inViewSpot(rt, x, z) && !seenSpot(rt, x, z)) { at = { x, z }; break; }
          }
          if (at) break;
        }
        if (!at) { C.k6look = (C.k6look || 0) + dt; const q6 = !K11S6W || C.k6look > 10; if (q6) K11S6L.push('無'); return q6; }   // 画面の外に出せる所が無ければ懸けない（湧いて見えるのは不可）
        const g = enemyGroup(rt, { faction: 'toyotomi', name: '麓へ追い縋る真田の槍', anchor: at, popOk: true, k712here: true, capKeep: 6, order: 'attack', facing: Math.atan2(P.x - at.x, P.z - at.z), width: 6, spacing: 1.4, aggro: 60, seekRange: 80, noRout: true }, dress([uS(1), uA(5)], SANADA));
        if (!g) { K11S6L.push('空'); return true; }
        g.dmgMult = 0.4; g.noSleepFar = true; g.focus = rt.player.u;
        // 描かずの探り _k11_s6probe（12/25 16時）：下の「砦を守る AI」（⑥の後は seekRange 四十以上の attack の組を丸へ引かせる）に生まれてすぐ move で引かされ、
        //   麓の味方に八人が二十秒で二人に斬られ本人の討ちは一 → この組は丸へ引かせず（g._k1497）、本人が払い終えるまでは本人の刃と玉だけが通る（①と同じ）
        g._k1497 = true;
        const Hk = rt.army.hooks, prev = Hk.rescueDamage;
        Hk.rescueDamage = (v, amt, src) => { amt = prev ? prev(v, amt, src) : amt; const h = rt.flags.k1497s6; return h && v.group === h.g && !h.over && !src?.isPlayer ? 0 : amt; };
        H = C.k1497 = { g, t: el, k0: rt.stats?.kills || 0, say: el };
        rt.flags.k1497s6 = H;
        K11S6L.push(`${Math.round(Math.hypot(at.x - P.x, at.z - P.z))}m`);
        rt.unzone('dp');
        rt.obj('dp', '麓へ追い縋る真田の槍を払え', 'main');
        rt.say('足軽', '真田の槍が麓まで追うてきた！　振り向いて払え！', 3.2);
      }
      const g = H.g, P = rt.player.u, got = (rt.stats?.kills || 0) - H.k0;
      const near = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40).length;
      if (got >= 2 || (got >= 1 && !near)) { H.over = true; g._k1497 = false; return true; }   // 払い終えたら残りは常の砦の AI（丸へ引く）へ
      if (el - H.t > 60 || !P.alive) { H.none = got < 1; H.over = true; g._k1497 = false; return true; }
      if (P.alive && g.count) { g.focus = P; rt.marker('dp', g.center(), '真田の槍', { h: 3 }); }
      // 12/25 21時 持ち主（探り _k11_s6probe_b・?try=1）：槍が本人の三十m 手前 (20,12) で三十秒立ち止まり、六十秒の刻に本人の討0 のまま⑥が切れた
      //   → 寄せの的（anchor）を一秒ごとに本人の所へ移し、歩いて間合いを詰めさせる（?k11s6w=0 で前）
      if (K11S6W && P.alive && g.count && el - (H.chase ?? -9) >= 1) { H.chase = el; g.anchor = { x: P.pos.x, z: P.pos.z }; g.order = 'attack'; }
      rt.objProgress('dp', `あと${Math.max(1, 2 - got)}人`);
      if (el - H.say > 18) { H.say = el; rt.say('山崎長徳', '背を見せるな！　槍を合わせて払え！', 2.6); }
      return false;
    };
    return st;
  },

  // 段の上限を戦の側で必ず切る（共通の上限は行軍中の組の待ち K712 で延びる）
  //   11/29 クラウド 真田丸の持ち主 act bot --mobile：③「西の柵の前まで寄せよ」が上限五十秒のまま百四十三秒（222→365秒）続き、戦が六百三十四秒（関所の六百秒越え）
  capEl(st, sec) {
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      if (tick(rt, C, m, ctx, el, dt)) return true;
      if (el > sec) { C.timeout = true; return true; }
      return false;
    };
    return st;
  },

  // 着いた後の待ち伏せの待ち（共通は二十五秒）を sec 秒で切る
  capArr(st, sec) {
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => tick(rt, C, m, ctx, el, dt) || (C.arr && el - C.arrT > sec);
    return st;
  },

  minEl(st, sec, label, radius = 9) {
    // 共通の放置・刻限による段送りでは、帰陣の判定を飛ばさない。
    // 陣を離れて救援中でも段を保ち、本人が戻った時に完了させる。
    st.idleAdvance = false; st.limit = Infinity; st.noHardCap = true;
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      const done = tick(rt, C, m, ctx, el, dt);
      // 着いた後も行き先のピンは切らさない（関所3）
      if (C.arr && !rt.markers.some((q) => q.id === 'dp')) rt.marker('dp', C.at, label, { h: 3 });
      // 一度着いても、救援へ戻っている間は段を終えない。留守中に終えると、帰陣の判定が一度だけ走って以後進まなくなる。
      const p = rt.player.u;
      const present = p.alive && Math.hypot(p.pos.x - C.at.x, p.pos.z - C.at.z) < radius;
      if (C.arr && present && el < sec) {
        if (!C.returnSaid) {
          C.returnSaid = true;
          rt.say('山崎長徳', '陣に着いたぞ！　後続が退くまで備えよ。手負いの組もまだ残っておる！', 3.4);
        }
        rt.objProgress('dp', `後続の撤収 あと${Math.ceil(sec - el)}秒`);
      }
      // 12/12 クラウド 真田丸の一時間の持ち主（act bot --mobile 0351）：⑥で麓の印に 442秒に着いた後、十五秒の刻まで台詞も段も変わらず「6秒なにも起きない」★★
      //   → 麓へ退く段は、着いて四秒その場に居れば次（⑦の撤収）へ。?k11fumoto=0 で前
      if (K11FUMOTO && label === '篠山の北の麓' && C.arr && present && el - (C.arrT ?? el) >= 4) return true;
      // K362 11/17：麓へ退く段は、本人が戻れずに居残っても 150 秒で次へ（bot act で 620 秒この札のまま止まった）。竹束の陣（帰陣で勝ち）はそのまま
      if (label === '篠山の北の麓' && el >= Math.max(sec, 0) + 150) { C.timeout = true; return true; }
      // 11/28 11:00 UTC 真田丸の一時間の持ち主 act bot --mobile 三本：⑥「麓へ味方を退かせろ」が58〜78秒（持ち場から麓まで十二m なのに、打って出の槍と斬り合ったまま十一m の輪へ入らず）
      //   → ⑥だけ、三十五秒を過ぎたら麓から三十m 内で着いた事に（退きの下知は届いた。⑦の竹束の陣への退きはそのまま）
      //   ③の「西の脇の窪地まで退け」も act bot で62秒の回（斬り合いながら輪へ入らず）→ 同じく三十五秒・三十m
      //   11/28 17:10 UTC 持ち主 act bot --mobile 九本：③の窪地への退きが四本〔失〕（三十一m で斬り合ったまま刻切れ・右上に失が出る）→ ③の窪地だけ三十六m 内なら着いた事に
      if ((label === '篠山の北の麓' && rt.flags.step === 6 || label === '西の脇の窪地') && el >= 35 && p.alive && Math.hypot(p.pos.x - C.at.x, p.pos.z - C.at.z) < (label === '西の脇の窪地' ? 36 : 30)) { C.arr = true; return true; }   // 11/28 17:55 UTC 持ち主 act bot：C.arr を立てずに返すと段の終わり（DP.move の end）が objFail で右上に〔失〕（263→298秒）→ 着いた事にする時は C.arr も立てる
      // 11/29 07:55 UTC 真田丸の一時間の持ち主 act bot --mobile 三本（571・642・698秒）：⑦の竹束の陣に一度着いた後、追いの槍と輪（十一m）の外で斬り合い、
      //   次の段まで三十〜四十二秒なにも起きなかった → 一度着いて刻（二十五秒）を過ぎたら、陣から三十m 内で済みに（win の輪も同じ三十m）
      if (label === '竹束の陣' && C.arr && el >= sec && p.alive && Math.hypot(p.pos.x - C.at.x, p.pos.z - C.at.z) < 30) return true;
      // 帰陣できないまま無限に戦が続かないよう、十分に救援する時間を残して撤収失敗とする。
      if (label === '竹束の陣' && el >= 240 && p.alive) { C.timeout = true; rt.flags.retreatFailed = true; return true; }
      return done && present && el >= sec;
    };
    return st;
  },

  // 退きの下知：撃たれながら篠山の北の麓まで退いて、組を立て直す
  back(rt, who, text, o = {}) {
    // K362 11/17：西の回り込みの後は、篠山の麓まで戻らず西の脇（櫓の届く柵前 6m の外）で組を立て直す（歩くだけの間を詰める）
    const to = o.to || RALLY, lab = o.label || '篠山の北の麓';
    const st = DP.move({ to, label: lab, r: 11, max: 160, obj: o.obj || lab + 'まで退け', say: [[who, text]], noCheck: k11nc(rt),
      onEnd: o.onEnd });
    const start = st.start, end0 = st.end;
    // 11/28 22:50 UTC 持ち主（連絡帳 21:50 前田編 act bot：段2「篠山の北の麓まで退け」で退く背を櫓に三十m で撃たれ、命23 で131秒に倒れた）：
    //   退きの段の間は櫓の狙い撃ちを間遠にし、命が半ばを割った者は狙わない（塀の一斉射はそのまま）
    st.end = (rt2, C, m) => { rt2.flags.backing = false; end0(rt2, C, m); };
    st.start = (rt2, C, m, ctx) => {
      start(rt2, C, m, ctx);
      rt2.flags.backing = true; rt2.flags.backStep = rt2.flags.step;
      // K582 11/21 19:57 UTC クラウド 持ち主 act bot（252秒で倒れた）：③の深手の退き（bail3）で西の脇の窪地 (-70,-9) へ柵沿いに歩き、
      //   柵の外の際で西の土塁の槍に組まれ、櫓の三十七m で撃ち倒された → 深手で退く時は丸から真っ直ぐ離れる篠山の北の麓へ（敵は弱めない）
      // 12/05 20:05 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 1952：③の深手の退きで (-49,-33) から篠山の北の麓へ九十m・五十七秒）：
      //   退く先（o.to）へのまっすぐの道が柵から八m より外を通る時は、深手でもそこへ退く（柵沿いを歩かない時だけ・?k11bail=0 で前）
      const nearOk = o.to && !/[?&]k11bail=0/.test(globalThis.location?.search || '') && (() => { const p = rt2.player.u.pos; for (let t = 0; t <= 1; t += 0.1) if (rOf(p.x + (o.to.x - p.x) * t, p.z + (o.to.z - p.z) * t) < FENCE_R + 8) return false; return true; })();
      if (o.bail && o.bail(rt2) && !nearOk) {
        C.at = C.goal = RALLY;
        rt2.obj('dp', '篠山の北の麓まで退け', 'main');
        rt2.marker('dp', RALLY, '篠山の北の麓', { h: 3 });
        rt2.zone('dp', RALLY.x, RALLY.z, 11);
      }
      const to = C.at;
      // K582 11/29 クラウド 真田丸の持ち主（前田編 act bot 131秒の倒れ：②「篠山の北の麓まで退け」で退く背を櫓に三十m で撃たれ尽きた）：
      //   退きの下知の間は、櫓の狙い撃ち（本人だけを狙う玉）を止める。麓に着くか三十秒で戻す。塀の内の鉄砲の横矢はそのまま
      rt2.flags.retreatT = rt2.t; rt2.flags.retreatTo = to;
      // 退き始めに狙いを解く。本人の帰着を待つと、援護の組が柵前に残り続ける。
      for (const [i, g] of [rt2.flags.yam, rt2.flags.second].entries()) if (!gone(g)) {
        withdraw(g, { x: to.x + (i ? 8 : -8), z: to.z + 6 });
      }
      for (const g of rt2.flags.rams) if (!gone(g)) withdraw(g, { x: to.x + 6, z: to.z + 10 });
      // 自分の組も柵前の「かかれ」を解いて本人に付いて退く。11/11 見回り：組が柵前に残り、
      // 深手の本人がその組のそばで撃たれ続けて二〜十分麓へ戻れなかった。
      recallSquad(rt2);
      // 本人を狙って来た組（hunt）は退く時に狙いを解く。解かないと次の段まで追い続け、⑤の東の口で槍衆と挟まれて倒れた（11/18 クラウド act bot）
      for (const g of rt2.army.groups) if (g.focus === rt2.player.u) g.focus = null;
    };
    // 帰着できない時は成功扱いにせず、退却の失敗として立て直しへ進む。
    this.minEl(st, 0, lab, 11);
    const tick = st.tick;
    st.tick = (rt2, C, m, ctx, el, dt) => {
      if (tick(rt2, C, m, ctx, el, dt)) return true;
      if (el > 120 && rt2.player.u.alive) {
        C.timeout = true;
        rt2.say('山崎長徳', '退ききれぬ！　残った者で組を立て直せ！', 3);
        return true;
      }
      return false;
    };
    return st;
  },

  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true; F.t0 = rt.t; F.step = 1;
    if (K11S2IN) {
      const place = () => {
        if (F.step > 2 || F.s2Sally || F.s2G) return;
        const me = rt.player?.u?.pos, q = PORT(1); if (!me) return;
        if (Math.hypot(q.x - me.x, q.z - me.z) < 125) { rt.after(1, place); return; }
        if (isTouch) sallyFromReserve(rt, 8, 8);
        F.s2G = enemyGroup(rt, { faction: 'toyotomi', name: '東の口の番の槍', anchor: { x: q.x - 3, z: q.z + 3 }, fixed: true, popOk: true, capKeep: 9, order: 'hold', facing: GATE, width: 5, spacing: 1.3, aggro: 6, morale: 90, formation: 'yari' }, dress([uS(1), K11S2KP ? { ...uA(8), o: { keep: true } } : uA(8)], SANADA));   // keep：共通の飛び道具の混ぜ（mixList・yari_mae の rangedList）で槍を鉄砲・弓に替えない（下の K11S2KP）
        if (F.s2G) { F.s2G.stay = true; if (K11S2GN) F.s2G.noSleepFar = true; if (K11S2PRE) k11s2Guard(F.s2G); }
      };
      rt.after(3, place);
    }
    // K486 12/19 kaito2 毎時（描かずの記録 _k486_probe.mjs）：K834 で寄せ手の野を伸ばした後も、柵を破る組（竹束の六人）は始めの陣 (34,175) に留まり、
    //   ②の始めに本人の百m 後ろから歩き出して、柵が倒れるまで本人の四十五m 内に一度も入らなかった（「竹束を持って皆で進む」が画に無い）。
    //   → ①の間に篠山の南の陰まで本人と一緒に進め、篠山を取った息継ぎの間に丘の北（本人の前）へ出す。数・強さは同じ（?k486ram=0 で前）
    if (K486R && !gone(F.ram)) withdraw(F.ram, { x: SASA.x + 12, z: SASA.z + SASA.r + 2 });
    if (K486R) ramCatch(rt);
    rt.setPhase('siege');
    // 始まりの「篠山の頂まで登れ」は段の札（dp）に任せる（右上が二行にならない。11/9 豊臣A）
    rt.objRemove('main');
    sfx('horagai', 0.8);
    rt.after(1.2, () => sfx('taiko', 0.8));
    // 攻めの間、本人の受ける傷は半分（一斉射は味方の寄せ手を薙ぐ場面。本人は「あと少し」を何度も味わって生き残る。11/9 見回り：③で必ず倒れた）
    if (!F.k11Shield) {
      F.k11Shield = true;
      const pl = rt.player, td = pl.takeDamage.bind(pl);
      // 11/10 bot act：③の横の鉄砲衆の前で、櫓と土塁の玉に317秒で倒れた。玉は三分の一ほどに（斬り合いは半分）
      pl.takeDamage = (a, src) => td(F.step >= 2 && F.step <= 6 && src && src.team !== pl.u.team ? a * (src.type === 'gun' ? 0.35 : 0.5) : a, src);
    }
    this.steps(rt, [
      // 11/28 08:50 UTC 真田丸の一時間の持ち主 act bot --mobile（503秒・7分を越す）：頂に着いてから殿が討たれるか二十五秒まで待ち、着いて次の札まで29秒の空き → 十四秒で次へ（殿は残れば丸へ引く・数と強さは同じ）
      this.k1497s1(this.capEl(this.capArr(this.wideArr(DP.move({ to: { x: SASA.x, z: SASA.z }, label: '篠山', r: 7, max: 240, obj: STAGES.k11_sanadamaru[0][0], noCheck: k11nc(rt),
        say: [['山崎長徳', '小さな出丸じゃ！　篠山の鉄砲を追い落とし、一気に落とすぞ！']],
        // 11/18 クラウドす act bot：0〜250秒は塀の内の鉄砲だけで刃の届く敵が居なかった（『斬り合う相手が少なくて退屈』）。
        //   篠山の鉄砲が丸へ引く間、丘の北の肩に残った真田の殿（侍2・槍8）が本人へ槍を入れて退きを守る（十五秒は崩れない）
        // 11/18 クラウド 持ち主 act bot：この段の本人の討ち取りは六回に五回 0（殿は先手の山崎・本多の組＝寄る間合い24歩に先に討たれた）。
        //   殿が出る間は先手の寄る間合いを八歩にし、殿を十五人に（本人の前の斬り合いを厚く）。段の終わりで戻す
        // 11/18 21:58 UTC クラウド 持ち主 act bot 四回：殿は本人が頂の三十歩内に入ってから隠れた所より出て、頂に着いて二十五秒で段が終わり皆逃げた（①の討ち取り四回とも0）
        //   → 四十八歩で出す（頂へ登る途中の斜面で殿と当たる）
        ambush: { d: 48, t: 75, say: ['足軽', '篠山に槍が残っておる！　鉄砲の退きを守る殿じゃ！'],
          if: (rt2) => { for (const g of [rt2.flags.yam, rt2.flags.second]) if (!gone(g)) g.aggro = 8; return true; },
          foes: () => [{ name: '篠山の真田の殿', from: { x: SASA.x - 2, z: KW.wz(SASA0.z - 6) }, list: [uS(3), uA(12)], seek: 40, dmg: 0.4, hunt: true, noRout: 15, adopt: (rt2) => rt2.flags.sasaShin }] },
        onEnd: (rt2) => { for (const g of [rt2.flags.yam, rt2.flags.second]) if (!gone(g) && g.aggro === 8) g.aggro = 24; this.taunt(rt2); } }), 60, 20), 14), 240)),
      // 印に着いて6秒なにも起きない（11/18 act bot 78秒）：休む間も声を出す
      rest({ dur: 6, heal: 0.9, say: [['山崎長徳', '篠山は取った！　息を継げ、次は真田丸の正面じゃ', 2.8], ['足軽', '塀の上が静かすぎる……', 2.6]], fn: (rt2) => { rt2.marker('dp', polar(0.06, FENCE_R + 20), '真田丸の正面', { h: 3 }); const q = polar(0.12, FENCE_R + 20); F._k486rest = true; if (K486R && !gone(F.ram)) withdraw(F.ram, { x: SASA.x + (q.x - SASA.x) * 0.6, z: SASA.z + (q.z - SASA.z) * 0.6 }); } }),
    ], (rt2) => this.attack1(rt2));
  },

  // 篠山の鉄砲：寄せの太鼓で撃ち始め、遊び手が丘へ近づくと丸の東の口へ引き揚げ、口に着いたら丸の中へ逃げ込む
  sasaTick(rt) {
    const F = rt.flags, g = F.sasa;
    if (!F.begun || gone(g)) return;
    const p = rt.player.u.pos, c = g.center();
    if (!F.sasaFire) { F.sasaFire = true; g.fire = true; }
    if (!F.sasaOff && (Math.hypot(p.x - SASA.x, p.z - SASA.z) < 34 || rt.t - F.t0 > 40)) {
      F.sasaOff = true; g.fire = false;
      // 退く前の狙いを残すと、丘へ寄せた主人公を追い直して篠山が空にならない。
      withdraw(g, PORT(1));
      rt.say('足軽', '篠山の鉄砲が丸へ引いていく……？', 3);
    }
    // 口に着いたかは、隊の真ん中でなく着いた兵の数で見る（遅れた一人が丘に残ると真ん中が口から外れ、口の前で move のまま立ち続けた。見回り 11/11 わ）
    if (F.sasaOff && !F.sasaIn) {
      const live = g.units.filter((u) => u.alive), at = live.filter((u) => Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) < 7).length;
      F.sasaOffT ??= rt.t;
      if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 6 || at * 2 >= live.length || rt.t - F.sasaOffT > 60) {
        // 頭（侍）が生きている組は士気 0 でも崩れない（共通の決まり）。口の前で move のまま柵へ押し続けず、外を向いて口を守る（細く並べて柵の内へ立ち位置を取らない）
        F.sasaIn = true; g.noRout = false; g.morale = 0;
        g.order = 'hold'; g.anchor = { x: g.dest.x, z: g.dest.z }; g.facing = GATE; g.width = 4;
      }
    }
  },

  // 守る段：指定した持ち場の内にいた刻だけを数える。寄せが丸へ引いて残っても、刻が過ぎれば済む（砦を守る AI の兵は追って来ない）
  // 11/21 kaito2（main の act 3回で2回、西の柵の前で塀の内の鉄砲と櫓に撃たれ続けて倒れた 358・546秒）：退きの道。
  //   ③の横の鉄砲・西の柵の段で本人の命が二十五を切ったら、残りの小段を飛ばして「柵まで行ったのに……退け」の窪地へ退く（敵は弱めない・撃ってくる所はそのまま）
  bail3(st, min = 0) {
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      const F = rt.flags, u = rt.player.u;
      // 11/28 21:55 UTC 真田丸の一時間の持ち主 act bot --mobile（POSLOG・戦 767秒）：②で命が四割まで減った本人が、③の間ずっと正面の柵前 (0,12) の竹束の陰に伏せ、
      //   西の脇へ行かないまま小段が刻限を待ち続けて③が二百六十三秒（153→416秒）→ 命が四割五分を割った本人が小段の印から三十m 外に二十秒いたら、深手の退きと同じく篠山の北の麓へ（敵は弱めない）
      if (F.step === 3 && !F.s3Bail && u.alive && u.hp < (u.maxHp || 100) * 0.45 && C.at && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > 30) F._s3AwayT = (F._s3AwayT || 0) + dt;
      else F._s3AwayT = 0;
      // 11/29 06:55 UTC 真田丸の一時間の持ち主 act bot --mobile 三本とも（POSLOG）：命四割五分を割った本人が「横の鉄砲衆」の印から三十m 外に二十秒いて退きが掛かり、
      //   「西の柵の前まで寄せよ」「打ち倒せ」「槍を受けよ」が同じ秒に飛んだ（③の山場が消える）→ 離れた刻はその小段だけを送る（二度まで。命二十五を割れば今まで通り退く・敵は弱めない）
      if (F.step === 3 && !F.s3Bail && (F._s3AwayT || 0) > 20 && (F._s3Skip || 0) < 2) { F._s3AwayT = 0; F._s3Skip = (F._s3Skip || 0) + 1; C.sanadaRetreat = true; st.kind = 'sanadaRetreat'; return true; }
      if (F.step === 3 && (F.s3Bail || (el >= min && u.alive && (u.hp < 25 || (F._s3AwayT || 0) > 20)))) {
        if (!F.s3Bail) { F.s3Bail = true; rt.say('足軽', '傷が深い……このままでは撃ち殺される！', 3); }
        C.sanadaRetreat = true; st.kind = 'sanadaRetreat';
        return true;
      }
      return tick.call(st, rt, C, m, ctx, el, dt);
    };
    const end = st.end;
    st.end = (rt, C, m, ctx) => { if (end) end(rt, C, m, ctx); if (C.sanadaRetreat) rt.objFail('dp'); };
    return st;
  },

  bail5(st, min, th = 25) {
    const tick = st.tick;
    st.tick = (rt, C, m, ctx, el, dt) => {
      const F = rt.flags, u = rt.player.u;
      // K582 11/21 19:44 UTC クラウド 持ち主 act bot（516秒で倒れた）：⑤の柵を破る小段で命が十九〜二十四のまま二十秒、柵の六歩外 (-27,8) で
      //   塀の内の鉄砲に撃たれ、持ちこたえろの小段へ移ってから十二秒の待ちの間に倒れた → 柵を破る小段も同じく退き、一度退いたら後の小段も飛ばす（敵は弱めない）
      if (F.step === 5 && el >= min && u.alive && (F.s5Bail || u.hp < th)) {
        if (!F.s5Bail) { F.s5Bail = true; rt.say('足軽', '傷が深い……押し戻される！', 3); }
        C.sanadaRetreat = true; st.kind = 'sanadaRetreat';
        return true;
      }
      return tick.call(st, rt, C, m, ctx, el, dt);
    };
    const end = st.end;
    st.end = (rt, C, m, ctx) => { if (end) end(rt, C, m, ctx); if (C.sanadaRetreat) rt.objFail('dp'); };
    return st;
  },

  holdStep(h, dur) {
    const tick = h.tick, end = h.end;
    h.limit = Infinity;
    h.tick = (rt, C, m, ctx, el, dt) => {
      const p = rt.player.u.pos;
      const present = rt.player.u.alive && Math.hypot(p.x - C.at.x, p.z - C.at.z) < C.botRadius;
      if (present) C.sanadaHoldT = (C.sanadaHoldT || 0) + dt;
      // 西の柵の前で受ける段も、先手が柵の向こうへ寄って (-45,-17) で attack のまま止まった（11/11 bot act）。柵の外の際で受ける
      if (rt.flags.step === 3) outsideFence(ctx.friends(rt), angOf(C.at.x, C.at.z));
      let done = tick(rt, C, m, ctx, el, dt) || el >= dur + 10;
      // 11/18 22:20 UTC クラウド 持ち主 act bot（POSLOG 四回）：③の西の口の予備は、段の二十秒を過ぎると共通の hold が士気を三十に落とし、
      //   組み合って十秒余りで十一人が一度に逃げ散った（寄せ手が「退け」と言う時に守り手が逃げる逆さの絵）→ ③の間は崩さず、段の終わりに口へ整って引く（下の end）
      if (rt.flags.step === 3 && C.groups) for (const g of C.groups) if (!gone(g) && g.count >= 4) { g.noRout = true; g.morale = Math.max(g.morale, 60); }
      // 11/18 17:58 クラウド 持ち主 act bot（424秒・段3 126秒で本人の四歩内の敵の刃 0）：西の口の予備は口から五十m余り歩いて着き、
      //   斬り合って六秒で段が終わっていた → 西の柵で受ける段は、予備と組み合ってから十二秒受けるまで済ませない（討ち尽くせば済む）
      if (rt.flags.step === 3 && C.groups) {
        const foes = C.groups.filter((g) => !gone(g));
        // 本人の八m内だけで数えると、味方の列が先に受け止めて本人へ届かず、四十五秒の上限まで待つだけになった（act bot 429・456秒）
        //   → 本人の八m内か味方の組の六m内で組み合ってから十二秒。四十秒で上限（本人へ刃が向かない訳は army_think の【難】で別に直す）
        const fr = ctx.friends(rt).filter((f) => !gone(f)).map((f) => f.center());
        const near = foes.some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing && (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 8
          || fr.some((c) => Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 6))));
        if (near) C.meetT = (C.meetT || 0) + dt;
        // 11/22 15:50 UTC クラウド 持ち主：③の槍の段と退きが 83秒 → 上限 四十→三十秒（組み合って十二秒は同じ）
        // 12/24 12 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 三本・戦 799〜848秒＝十五分に届かず・討ち取り 8〜13＝★「斬り合う相手が少ない」三本とも）：
        //   ③の槍の段は二十二秒で退きへ移り、出て来た十五人の多くを斬らずに離れていた。一戦十五分の物差し（K804）に余りがあるので、
        //   組み合って二十秒・上限四十五秒まで受ける（敵の数・強さは同じ・討ち尽くせば済む・?k11mt=0 で前）
        const k11Mt = !/[?&]k11mt=0/.test(globalThis.location?.search || '');
        if (foes.length && (C.meetT || 0) < (k11Mt ? 20 : 12) && el < (k11Mt ? 45 : 30)) done = false;
      }
      // 11/18 クラウド：本人が柵の前を離れたまま（塀の東の際などへ）だと 277→445 秒も段が終わらなかった。
      // 長く離れたら受けた事にして退きへ進む（物語は止めない・K203）
      // 11/22 16:15 UTC クラウド 持ち主：③の槍の段から④まで64〜79秒（戦 424〜523秒）。離れたままの待ち 四十五→二十五秒
      // 11/28 09:50 UTC 真田丸の一時間の持ち主 act bot --mobile：⑤の持ちこたえろで本人が輪（十四m）の外の敵を追い、七十五秒の刻限まで待った（361→436秒）
      //   → ⑤だけ離れたままの待ちを二十五→八秒（受ける刻 五十秒は同じ・敵の数と強さも同じ）
      if (el >= dur + (rt.flags.step === 5 ? 8 : rt.flags.step === 3 ? 15 : 25)) {
        // 持ち場を守っていなければ共通の判定に差し戻される。戻る時間を残し、九十秒で未達を明示する。
        if (!DP.depthDid(rt, C, C.s)) {
          if (el >= 90) { C.timeout = true; return true; }
          return false;
        }
        return true;
      }
      return done && present && (C.sanadaHoldT || 0) >= dur * 0.45;
    };
    h.end = (rt, state, m) => {
      // 寄せ手が持ちこたえた事と、守り手の敗走を混同しない。
      // 共通の終了処理には敵を渡さず、生き残った真田勢は左右の口へ引く。
      for (const g of state.groups) if (!gone(g)) {
        g.home = true;
        withdraw(g, PORT(g.center().x < C.x ? -1 : 1));
        g.aggro = 0;
      }
      end(rt, { ...state, groups: [] }, m);
    };
    return h;
  },

  // 柵を打つ段：T を打ち倒す（clamp なら三割で真田の予備が押し返し、倒れずに傾いたまま残る）まで済まない。札に柵の残り
  breakStep(h, T, clamp) {
    const start = h.start, t0 = h.tick, end = h.end;
    // 持ち場で必要な時間は元の守備時間から計算する。上限だけを延ばす。
    h.limit = 240; h.hardLimit = true;
    // 12/25 16:30 UTC クラウド 真田丸の一時間の持ち主（act bot --q=try=1 六本中三本で③「西の柵を打ち倒せ」が四百六十〜八百二十秒止まり二本は戦が千二百秒越えで失敗）：
    //   ?try=1 の共通の K1489（b_depth.js・守る段は本人が持ち場の十二m の輪に居た秒だけ進む）が、柵の前の詰まりで輪に入れない本人を待ち続けていた。
    //   柵を打つ段は下の tick が本人の働き（柵の三十歩内・組の取り付き）で決めるので、realHold と同じく K1489 の守る段の数えから外す（?try=1 無しは前と同じ・?k11bk89=0 で前）
    if (!/[?&]k11bk89=0/.test(globalThis.location?.search || '')) h.real89 = true;
    h.start = (rt, C, m, ctx) => {
      const F = rt.flags;
      start(rt, C, m, ctx);
      // 先に壊した柵を、もう一度打つ持ち場にはしない。
      if (!T.alive || T.invuln) return;
      F.breaking = true; F.breakT = T; F.clamp = clamp;
      // 遠くに残った組は退かせ、柵の近くの組（無ければ新しい組）で打つ
      const tx = (T.seg[0] + T.seg[2]) / 2, tz = (T.seg[1] + T.seg[3]) / 2;
      for (const g of F.rams) if (!gone(g)) { const c = g.center(); if (Math.hypot(c.x - tx, c.z - tz) > 50) { withdraw(g, { x: RALLY.x + 6, z: KW.wz(RALLY0.z + 10) }); g.far = true; } else g.far = false; }
      if (!F.rams.some((g) => !gone(g) && !g.far)) this.newRam(rt, T);
      for (const g of F.rams) if (!gone(g) && !g.far) ramOrder(g, T);
      // 持ち場の印と破る柵の印を重ねない
      rt.unmark('dp');
      rt.marker('fence', { x: (T.seg[0] + T.seg[2]) / 2, z: (T.seg[1] + T.seg[3]) / 2 }, T.name, { h: 3, ...(K1211SA ? { guidePriority: 50 } : {}) });   // 紙19：「柵を引き倒せ」の札が柵の印の名と合わず行き先が出なかった
    };
    h.tick = (rt, C, m, ctx, el, dt) => {
      t0(rt, C, m, ctx, el, dt);
      if (!T.alive) {
        // 最大の攻めより先に正面の柵を破っていても、二の構えと打って出は省かない。
        // 破壊時が第五段より前なら trap は保留されるので、この段で改めて起こす。
        if (T === rt.flags.target) this.trap(rt);
        return true;
      }
      if (T.invuln) return true;
      // 先手・二の手は柵の外から鉄砲で援ける。放置の後押し（共通の attack・seek 40）では柵の向こうの塀の内の鉄砲衆へ寄り、
      // 西の柵の前 (-38,-4)・(-46,-33) で attack のまま止まった（11/11 bot act）。柵の外の際へ戻して撃たせる
      outsideFence(ctx.friends(rt), angOf((T.seg[0] + T.seg[2]) / 2, (T.seg[1] + T.seg[3]) / 2));
      // 本人が柵の組を援護し、生きた破城隊が取り付いた刻だけ補う。陣で待つだけでは柵を破ったことにしない。
      const tx = (T.seg[0] + T.seg[2]) / 2, tz = (T.seg[1] + T.seg[3]) / 2, p = rt.player.u;
      const working = p.alive && Math.hypot(p.pos.x - tx, p.pos.z - tz) < 30 && rt.flags.rams.some((g) =>
        !gone(g) && !g.far && g.units.some((u) => u.alive && !u.gone && !u.dying && !u.downed && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - tx, u.pos.z - tz) < 12));
      // 12/25 18時 クラウド 真田丸の一時間の持ち主（K1497 の易しさ・act bot --q=try=1 で③「西の柵を打ち倒せ」が十秒＝寄せの間に組が傷めた柵が着いてすぐ三割へ落ちた）：
      //   ?try=1 の陰（?k1497x=0 で前）では、本人が柵の三十歩内で二十秒骨を折るまで、柵は三割二分で持ちこたえる（傾がない）。刻限百二十秒の退きは前のまま
      if (clamp && p.alive && Math.hypot(p.pos.x - tx, p.pos.z - tz) < 30) C.nearT = (C.nearT || 0) + dt;
      rt.flags.fenceHold = !!(clamp && K1497X && (C.nearT || 0) < 20);
      if (rt.flags.fenceHold && T.hp < T.maxHp * 0.32) T.hp = T.maxHp * 0.32;
      if (working) {
        C.ramWorkT = (C.ramWorkT || 0) + dt;
        // 援護して取り付いた組の仕事は、最後に一度だけでなく柵の傷みとして残す。
        C.ramHitT = (C.ramHitT || 0) + dt;
        if (C.ramHitT >= 1) {
          // 11/22 15:50 UTC クラウド 持ち主：③の西の柵（clamp）は打つ小段が52秒 → 組の削りを七十→四十五秒で三割へ（戦を 4〜7分に）
          rt.army.damage(T, T.maxHp * (clamp ? 0.7 / 45 : 1 / 150) * C.ramHitT, null, { kind: 'melee' });
          C.ramHitT = 0;
          if (!T.alive || T.invuln) return true;
        }
      }
      // 西の柵（②の寄り道）は傾げば済む。柵の組が倒れ続け本人が近くで斬り合う間に三分余り進まなかった（11/14 クラウドゆ act bot：段3 が 562秒）→ 本人が柵の 30m 内で 150秒たてば傾いだ事に
      // 11/28 15:05 UTC 真田丸の一時間の持ち主 act bot --mobile 三本：③の「西の柵を打ち倒せ」が30・50・81秒（戦 543〜595秒で7分を越す）
      //   → 組の削り（四十五秒で三割）と揃え、取り付いて四十五秒か、本人が柵の三十歩内で六十秒で傾ぐ
      if (clamp && !rt.flags.fenceHold && (C.ramWorkT > 45 || (el > 60 && p.alive && Math.hypot(p.pos.x - tx, p.pos.z - tz) < 30))) { T.hp = T.maxHp * 0.3; T.invuln = true; return true; }
      // 西の柵へ寄れず破城隊も取り付けない時は、柵を倒したことにせず攻撃を諦めて退く。
      if (clamp && el > 120 && p.alive) {
        rt.flags.s3Bail = true; C.timeout = true;
        rt.say('山崎長徳', '柵へ近づけぬ！　いったん退け！', 3);
        return true;
      }
      // K486：②の正面の一間（T.quick）は、組が取り付いて四十秒か、本人が柵の三十歩内で九十秒で倒れる（②を長くしない）
      // 12/05 09:10 UTC 真田丸の一時間の持ち主：東の口の槍（F.s2Sally）と斬り合う間は組の取り付きが遅れ、この小段が24→39〜41秒に伸びた → 槍が出た後は本人が柵の三十歩内で三十二秒で倒れる
      // k11s2need（12/26 23:25 UTC クラウド 真田丸の一時間の持ち主・K1497・act bot --mobile 2308 の②の本人の討0・刃の届く秒 四／九十六秒）：
      //   柵は竹束の組の取り付き（T.quick）か槍が出た後の三十二秒で倒れ、東の口の番の槍と刃を合わせずに済む回が四本に二本。前田編の osk2need と同じく、
      //   番の槍が崩れず残る間は本人が一人討つまで味方の手で倒さず（本人の刃で倒せば今まで通り・七十秒で打ち切り・命三割五分を割れば縛らない・負けにしない）、
      //   その間 番の槍は本人を六十歩まで先に狙う。槍の数・強さ・湧き・出し入れは同じ。徳川編だけ（前田編は osk2need が持つ）。?k11s2need=0 で前
      if (K11S2NEED && !clamp && T.quick && T.alive && rt.flags.step === 2 && rt.def === k11_sanadamaru) {
        const g2 = rt.flags.s2G;
        if (C._k11nk0 == null) C._k11nk0 = rt.stats?.kills || 0;
        const got = (rt.stats?.kills || 0) - C._k11nk0;
        const live = g2 ? g2.units.filter((x) => x.alive && !x.gone && !x.fleeing && !x.dying && !x.woundOut && !x.downed).length : 0;
        if (live > 0 && got < 1 && el < 70 && p.alive && p.hp >= p.maxHp * 0.35) {
          if (C.ramWorkT > T.quick - 1) C.ramWorkT = T.quick - 1;
          if (T.hp < T.maxHp * 0.2) T.hp = T.maxHp * 0.2;
          // k11s2nr（12/27 05:20 UTC・?k11s2nr=0 で前・紙 docs/specs/k11s2nr_1227.md）：act bot 0515 で番の槍九人が味方の寄せに二十四秒で崩れて逃げ、本人の刃の届く前に縛りが解けた（②の討0 が四本に二本）
          //   → 縛りの間だけ組の崩れ（敗走）を止める（一人ずつの傷・討たれはそのまま・数・強さは同じ・縛りが解ければ前の値へ戻す）
          if (!g2._k11need) { g2._k11need = true; g2._k11prev = { r: g2.focusMeRange, f: g2.focusMeFirst, nr: g2._k11pre ? g2._k11pre.nr : g2.noRout }; if (K11S2NR && !g2.routed) g2.noRout = true; }
          g2.focus = p; g2.focusMeFirst = true; g2.focusMeRange = 60;
          // k11s2ab（12/27 14:30 UTC・?k11s2ab=0 で前・紙 docs/specs/k11s2ab_1227.md）：act bot 1418 で『②縛 討0・24秒・尽』＝番の槍は崩れず（k11s2nr）とも味方の刃に討ち尽くされ、本人の刃の届く前に縛りが解けた
          //   → 縛りの間だけ番の槍は本人でない刃・矢玉で命三割五分より下がらない（共通の傷の上限の口 heroFinishCap の u._k780cap・前の口は包んで残す・縛りが解ければ外す）。数・強さ・描く物は同じ
          if (K11S2AB) for (const u of g2.units) if (u.alive && !u._k11ab) { const pv = u._k780cap; u._k11ab = pv || 1; u._k780cap = (am, sr) => { if (pv) am = pv(am, sr); return sr && sr.isPlayer ? am : Math.min(am, Math.max(0, u.hp - u.maxHp * 0.35)); }; }
          if (el >= 24 && !C._k11nsay) { C._k11nsay = true; rt.say('山崎長徳', '縄を引く者を槍から守れ！　東の口の槍を討て！', 3); }
          rt.objProgress('dp', `柵 残り${Math.max(1, Math.ceil(T.hp / T.maxHp * 100))}%`);
          return false;
        }
        k11s2Free(g2);   // k11s2pre：縛りに入らず（本人の命三割五分未満など）抜けた時も外す
        if (g2?._k11need) { g2._k11need = false; const q = g2._k11prev || {}; g2.focusMeRange = q.r; g2.focusMeFirst = q.f; if (K11S2NR) g2.noRout = q.nr; for (const u of g2.units) if (u._k11ab) { u._k780cap = u._k11ab === 1 ? null : u._k11ab; u._k11ab = 0; } }
        if (!C._k11nlog) { C._k11nlog = true; K11S2NL.push(`討${got}・${Math.round(el)}秒${live ? '' : '・尽'}`); }
      }
      if (!clamp && T.quick && T.alive && (C.ramWorkT > T.quick || (el > 90 || rt.flags.s2Sally && el > 32) && p.alive && Math.hypot(p.pos.x - tx, p.pos.z - tz) < 30)) { fell3(rt); return true; }
      // 正面に寄れず破城隊も届かない時は、倒したことにせず攻めを中止する。
      if (!clamp && T.quick && el > 120 && p.alive) {
        rt.flags.s2Bail = true; C.timeout = true;
        rt.say('山崎長徳', '柵へ近づけぬ！　一度退け！', 3);
        return true;
      }
      // 11/22 16:05 UTC クラウド 持ち主 act bot --mobile：⑤が137秒の回（組の削り 1/150 で百五十秒待ち・戦 586秒）→ 取り付いて七十五秒か、本人が柵の三十歩内で百秒で破れる（③の傾ぎと同じ形）
      // 11/28 15:10 UTC 真田丸の一時間の持ち主 act bot --mobile 三本：⑤『真田丸を突破せよ』が48・62・76秒（戦 573〜823秒）→ 五十五秒に（打って出の波は二十秒までに出る）
      // 11/29 09:15 UTC 真田丸の持ち主 act bot --mobile：⑤が百四十五秒の回（本人が柵の三十歩の外で斬り合い続け、組も取り付けず・戦 667秒）→ 百秒で必ず破れる（敵は弱めない）
      if (!clamp && !T.quick && T.alive && (C.ramWorkT > 55 || el > 55 && p.alive && Math.hypot(p.pos.x - tx, p.pos.z - tz) < 30)) { rt.army.damage(T, T.hp + 1, null, { kind: 'melee' }); return !T.alive; }
      // 柵に寄れず刻限を迎えたら、突破したことにせず攻撃を中止する。
      if (!clamp && !T.quick && T.alive && el > 100 && p.alive) {
        rt.flags.s5Bail = true; C.timeout = true;
        rt.say('山崎長徳', '柵へ近づけぬ！　攻撃を中止し、退け！', 3);
        return true;
      }
      rt.objProgress('dp', `柵 残り${Math.max(1, Math.ceil(T.hp / T.maxHp * 100))}%`);
      return false;
    };
    h.end = (rt, C, m) => { rt.flags.breaking = false; rt.unmark('fence'); C.inT = 1e9; end(rt, C, m); };
    return h;
  },

  // 柵を破る組（竹束を抱えた前の四人と槍）。倒れれば次の組が竹束の陣から来る
  newRam(rt, T) {
    const F = rt.flags;
    // K362（kaito「攻める徳川方を厚く、柵を壊す組も」）：liveN は戦全体（五百余り）を数え、二百五十からの余りがいつも0で、倒れた柵の組が二度と来なかった。十二人で出す
    // 12/05 07:55 UTC クラウド b_osaka 持ち主（K564）：携帯は上限＋二十の空きで出して 247→255（221秒）。先に十二人分を空けてから、上限の内の空きで出す（パソコンは前のまま）
    if (isTouch) roomFar(rt, 12);
    let live = 0;
    for (const u of rt.army.units) if (u.alive && !(u.isStruct && !isTouch) && !u.gone) live++;
    const room = Math.max(0, Math.min(12, (rt.def.realCap ?? 250) + (isTouch ? 0 : 20) - live));
    if (room < 4) {
      // 人数上限でも、前の攻めから退いた組を呼び戻せる。遠い組を除外したまま補充を待たない。
      const reserve = F.rams.find((g) => !gone(g) && g.far && g.units.some((u) => u.alive && !u.gone && !u.dying && !u.downed && !u.fleeing && !u.woundOut && u.tatake));
      if (reserve) ramOrder(reserve, T);
      return reserve || null;
    }
    const q = polar(angOf((T.seg[0] + T.seg[2]) / 2, (T.seg[1] + T.seg[3]) / 2), FENCE_R + 28);
    // 十二人分の空きを待たず、残る枠で引き継ぐ。守り手が生き残っていても補充を止めない。
    const cover = Math.min(4, room);
    const list = [{ type: 'ashigaru', n: cover, o: { hat: 'jingasa_n', tatake: true, keep: true } }];
    if (room > cover) list.push({ type: 'ashigaru', n: room - cover, o: { hat: 'jingasa_n' } });
    const g = allyGroup(rt, { faction: 'tokugawa', name: '柵を破る組', anchor: q, facing: Math.PI, width: 5, aggro: 2, noRout: true, order: 'assault' },
      dress(list, MAEDA));
    ramOrder(g, T);
    F.rams.push(g);
    return g;
  },

  // 篠山はもぬけの殻。真田の兵の挑発（必ず）
  taunt(rt) {
    rt.say('足軽', '頂は空じゃ……真田の兵は丸へ引いておった', 3);
    rt.after(3.2, () => rt.say('真田の兵', '篠山で雉狩りか！　暇ならこの丸へ来てみよ！', 4));
    rt.after(7.6, () => rt.say('足軽', 'あいつら、笑うておる……', 2.6));
  },

  // ② 第一の攻め：正面から。真田は近づくまで撃たない → 引きつけて一斉射。50m・30m・15m と寄せて、損害が増えて退きの下知
  attack1(rt) {
    const F = rt.flags;
    F.step = 2; F.holdFire = true;
    setWarStage(1);   // 戦の曲：寄せる所でテンポが上がる（music_war.js の段）
    for (const g of [F.yam, F.second]) if (!gone(g)) { g.formation = 'line'; g.facing = Math.PI; g.width = 22; }
    // 利光は軍令違反と見て引き戻そうとしたが、先手は止まらなかった（専門家の目 11/6）
    rt.say('前田の使番', '殿より！　丸へは寄せるな、仕寄りへ戻れとの仰せ！', 3.4);
    // 12/29 クラウド b10（K1756-124「寄せるなの直後に引き倒せ」）：返しで背くと言い切り、任務の字（kaito の字）と食い違わないように。?k1756b10=0 で前
    rt.after(K1756B10 ? 3.5 : 4.5, () => { if (F.step === 2) rt.say('山崎長徳', K1756B10 ? 'これほど笑われて戻れるか！　仰せは後じゃ、正面の柵へかかれ！' : 'ここまで笑われて戻れるか！　正面から真田丸へ寄せよ！', 3.6); });
    rt.after(9, () => { if (F.step === 2) rt.say('足軽', '小さな出丸じゃ。これなら一気に落とせる！', 3); });
    rt.after(24, () => { if (F.step === 2) rt.say('使番', '前田勢、真田丸へ寄せたり！　茶臼山の大御所様の陣へ注進！', 3.4); });
    // 退きの下知までの損害：一斉射の後、味方が十二人倒れるか、撃たれて五十秒
    // K486（kaito 11/20「正面に突っ込んでも何もできない。竹束を持って皆で前へ進み、柵を壊す」）：
    //   竹束の組と一緒に寄る → 柵（正面の東の一間）に取り付き、組も本人も打って引き倒す → 破れ口から堀へ押し込む所へ塀の一斉射 → 退きの下知
    const T3 = F.target3, T3at = polar((F3_FENCE[0] + F3_FENCE[1]) / 2, FENCE_R + 6);
    for (const g of F.rams) if (!gone(g)) { g.stay = false; g.fixed = false; g.order = 'hold'; g.anchor = polar((F3_FENCE[0] + F3_FENCE[1]) / 2, FENCE_R + 9); g.facing = Math.PI; }
    // K486 12/19 kaito2 毎時：柵を破る組は本人の九m 前（柵の側）を歩き、本人が束の陰に付いて一緒に寄る。組だけが先に走って柵を倒さない
    //   （描かずの記録：組が本人より十二秒早く着き、本人が十六m 手前に居る間に柵が倒れた）。柵を打つ下知（breakStep）で今まで通り取り付く。?k486ram=0 で前
    if (K486R) {
      const lim = polar((F3_FENCE[0] + F3_FENCE[1]) / 2, FENCE_R + 9), rLim = rOf(lim.x, lim.z);
      const pace = () => {
        const g = F.ram;
        if (F.step !== 2 || F.breaking || gone(g) || !T3 || !T3.alive || T3.fallen) return;
        const u = rt.player.u.pos, dx = T3at.x - u.x, dz = T3at.z - u.z, d = Math.hypot(dx, dz) || 1, k = Math.min(9, Math.max(0, d - 3));
        let ax = u.x + (dx / d) * k, az = u.z + (dz / d) * k;
        if (rOf(ax, az) < rLim) { ax = lim.x; az = lim.z; }
        g.stay = true; g.fixed = false; g.order = 'hold'; g.focus = null; g.dest = null; g.keepMoveOrder = false; g.anchor = { x: ax, z: az }; g.facing = Math.PI;
        rt.after(1, pace);
      };
      pace();
    }
    rt.after(2, () => { if (F.step === 2) rt.say('山崎長徳', '竹束を押し立てよ！　束の陰に入って皆で寄せる！', 3.2); });
    this.steps(rt, [
      // 11/28 真田丸の一時間の持ち主（act bot --mobile 六本でこの小段が29〜135秒・戦が595〜793秒で七分を越す）：着いたと見なす輪を広げるのを六十秒→四十秒に（③の西の脇と同じ）
      // 11/28 09:00 UTC 真田丸の一時間の持ち主 act bot --mobile 三本：輪を広げた後もこの小段が36〜99秒（一つのピンで四十秒ずつ待つ）→ 六十秒で次へ（③の西の脇と同じ）
      // 11/28 10:20 UTC 真田丸の一時間の持ち主 act bot --mobile 六本：この小段が22〜56秒（戦 512〜655秒）→ 輪を広げるのを二十五秒から・四十五秒で次へ
      this.push({ obj: '竹束の陰に入って柵へ寄れ', label: '真田丸の正面', max: 200, r: 5, wideT: 25, limit: 45,
        pins: [polar(0.12, FENCE_R + 20), polar(0.18, FENCE_R + 10)],
        at: [
          (rt2) => { if (!F.fireOn) { rt2.say('足軽', '……敵が撃ってこないぞ？', 3); rt2.after(3, () => { if (!F.fireOn) rt2.say('塀の上の声', '引きつけよ。まだ撃つな……', 3); }); } },
          (rt2) => rt2.say('足軽', '柵が目の前に……！　鉤縄を掛けよ！', 3),
        ] }),
      this.breakStep(DP.hold({ at: T3at, dur: 20, r: 12, noRefill: true, obj: '柵を引き倒せ',
        // 12/05 08:55 UTC 真田丸の一時間の持ち主 act bot --mobile（段2 の討ち取り0〜1・柵を引く二十秒に刃の届く敵が居ない）：
        //   柵に取り付いた寄せ手を払いに、東の口から真田の槍が少し出る（携帯は丸の内の予備から同じ数を外して出す・上限250の内）
        waves: [{ t: 6, say: ['山崎長徳', '皆で引け！　斬れ、縄を引けっ！'], foes: () => [] },
          // 12/05 13:05 UTC 真田丸の一時間の持ち主 act bot --mobile（一秒ごとの記録 1258×2）：九秒目に東の口を出た槍は本人まで四十m を二十秒余りかけて歩き、
          //   柵を引く二十秒の終わりに着いた（本人の十m 内に入るのは段の終わり・②の討ち取り 0〜2）→ 柵に取り付いて二秒で出す（数・強さは同じ。?k11s2=0 で前）
          { t: /[?&]k11s2=0/.test(globalThis.location?.search || '') ? 9 : 2, say: ['足軽', '東の口から槍が出てきた！　縄を引く者を突きに来るぞ！'], foes: () => { const g0 = K11S2IN ? F.s2G : null, ok = !!(g0 && g0.count && !g0.routed), real = !K11S2IN || (F.step === 2 && !!F.breaking); if (real) F.s2Sally = true; if (isTouch && !ok && real) sallyFromReserve(rt, 8, 8); if (K11S2IN && K11S2MV && ok && real) rt.after(0.05, () => k11s2March(rt, F.s2G)); return [{ name: '東の口の真田の兵', from: PORT(1), off: { x: -3, z: 3 }, list: [uS(1), uA(7)], seek: 40, dmg: 0.4, hunt: true, noRout: 12, ...(K11S2IN ? { adopt: () => (F.s2G && F.s2G.count && !F.s2G.routed ? F.s2G : null) } : {}) }]; } }] }), T3, false),
      Object.assign(this.holdStep(DP.hold({ at: T3at, dur: 10, r: 14, noRefill: true, obj: '倒した柵の前で踏みとどまれ',
        waves: [{ t: 1.5, say: ['塀の上の声', '柵の前に詰まったぞ、放て！'], foes: () => { F.volT = rt.t + 0.3; return []; } }] }), 10), { skip: () => F.s2Bail,
        // 12/19 04 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0415 の三本に一本・220秒で負け）：本人は倒した柵の前の印の四m 内 (14,10) に
        //   四十秒余り立ち、塀の上の一斉射を受け続けた（命100→50）が、この小段は寄せ手が出ない（撃たれて踏みとどまるだけ）ので刃を振る相手が居らず、
        //   共通の物差し（二十秒より長く動かず刃も振らない間は守った秒に数えない）で守り0のまま九十秒で「持ち場の務めを果たせず」の負けになった。
        //   この小段だけ、本人が印の輪（十四m）の内に十秒居れば踏みとどまった事に（一斉射・刻・敵は同じ・徳川編だけ）。?k11s2me=0 で前
        didMission: K11S2ME ? (rt2, C) => rt2.def === k11_sanadamaru && (C.sanadaHoldT || 0) >= 10 : undefined }),
      this.back(rt, '山崎長徳', '鉄砲が多すぎる！　一度退け、篠山の麓で組を立て直せ！'),
      rest({ dur: 5, heal: 0.9, say: [['足軽', '正面は無理じゃ……塀の上から撃ち下ろされる'], ['山崎長徳', '同じ道は二度と通らぬ。横じゃ、西へ回り込む']], // 11/18 クラウド 持ち主（look200 ③✕「原に本人一人」）：馬の本人は徒の先手と二の手を四十歩余り置き去りにして、西の脇へ一人で着いた。
      //   息を継ぐ間に組を先に西の脇へ歩かせ、本人が追い付いて一緒に寄せる
      fn: (rt2) => { rt2.marker('dp', polar(-1.2, FENCE_R + 30), '西の脇', { h: 3 }); this.lead(rt2, polar(-1.3, FENCE_R + 22), true); } }),
    ], (rt2) => this.attack2(rt2));
  },

  // ③ 第二の攻め：左（西）から回り込む。正面より楽に見える → 別の土塁と櫓から横矢 → 横の鉄砲衆を抑える → 柵を倒しかけると予備の槍が押し返す
  attack2(rt) {
    const F = rt.flags;
    F.step = 3;
    k11s2Free(F.s2G);   // k11s2pre：②を抜けたら番の槍の守りを外す
    // 11/18 cloud-27 の照らし（空を隠した撮り直しで ③✕：200秒「西へ回り込め」で原に本人一人）：正面の攻めで先手と二の手が減ると、西の脇へ並ぶ兵がいなかった。
    //   二組の残りが二十四人を割っていたら、前田の手の新手（侍2・足軽12）を本人の脇に立て、先手と一緒に西の脇へ連れて行く（lead が並べる）
    // 11/19 K362③ iMac n-hetsugi（長「西へ回る段も四十人ほどに・本人のまわりが薄く見える所を残さない」）：始めの決まり 24→40
    this.flankAidCheck(rt, 40);
    // 11/19 05:00 UTC 持ち主（K281 の厚み）：西の脇の段は本人が丸の真ん中から六十歩余り西にいて、丸の内の予備が六十〜百m に退いて見えた（thickness 200秒 30〜60m の敵12）。
    //   後ろの二組を西の口の内（口の槍衆の後ろ）へ寄せ、打って出を待つ槍が口に詰まって見えるように（真田は寄せの来る口へ予備を回した）
    F.maruRes.slice(2).forEach((g, i) => { if (!gone(g)) { g.anchor = polar(-0.95 + i * 0.25, 13); g.facing = -GATE; } });
    // 12/05 16:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 1551・1615）：③の始めに本人が丸の正面の東寄り（柵から十m 外）で、
    //   柵の外へ打って出た惣構の備（attack 二〜五人）と正面の鉄砲に囲まれ、九十秒立ち止まって命64→29（西へ回る段が本人抜きで過ぎた）。
    //   ③に入ったら、本人から三十m 内で柵の外に居る惣構の備は近い口へ引かせる（数・強さは同じ・?k11s3pull=0 で前）
    if (!/[?&]k11s3pull=0/.test(globalThis.location?.search || '')) {
      const pp = rt.player.u.pos;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1 || gone(g) || g.stay || !/惣構の備/.test(g.name || '')) continue;
        const c = g.center();
        if (rOf(c.x, c.z) > FENCE_R - 1 && Math.hypot(c.x - pp.x, c.z - pp.z) < 30) withdraw(g, PORT(angOf(c.x, c.z) < 0 ? -1 : 1));
      }
    }
    rt.say('山崎長徳', '少ない人数で、西の脇から寄せる。横は手薄じゃ', 3.4);
    const flankAt = polar(-1.72, FENCE_R + 7);
    this.flankPlace(rt, flankAt);
    const fenceAt = polar((L_FENCE[0] + L_FENCE[1]) / 2, FENCE_R + 5);
    this.steps(rt, [
      // K582 11/21 19:51 UTC クラウド 持ち主 act bot（268秒で倒れた・cloud-49 の 262秒も同じ）：西へ回る小段で命が二十三〜二十四のまま二十秒、
      //   柵の外の際 (-21,8) で塀の内の鉄砲と櫓に撃たれた。退きの道（bail3）はこの小段に無かった → 西へ回る小段にも付ける（敵は弱めない）
      // 11/22 15:10 UTC クラウド 持ち主 act bot --mobile：この小段が43〜111秒（寄せ手の塊に阻まれピンの手前で止まる）→ 着いたと見なす輪を広げるのを六十秒→四十秒に（③だけ）
      //   15:25 同じ流しで215秒の回（二つのピンで百二十秒ずつの待ち）→ この小段は九十秒で次へ（横の鉄砲衆は onEnd で撃ちかける）
      //   16:10 UTC 同じ持ち主：直した後も43〜80秒（戦 422〜501秒で7分を越す）→ 六十秒で次へ
      //   11/28 09:15 UTC 真田丸の一時間の持ち主 act bot --mobile 八本：この小段は八本とも六十秒の刻限まで（戦 528〜713秒）→ 四十五秒で次へ（横の鉄砲衆は一つ目の脇で撃ちかける）
      // 通り道の印を最大三十五秒保つため、その後に西の脇へ進む時間も残す。
      this.bail3(this.push({ obj: STAGES.k11_sanadamaru[2][0], label: '西の脇', max: 200, r: 6, walk: true, wideT: 30, limit: 90,
       
        pins: [polar(-1.3, FENCE_R + 22), polar(-1.4, FENCE_R + 15)],   // K362 11/17：一つ目の脇を 8m 近く
        via: polar(-0.6, FENCE_R + 18),   // 11/29：始めの道が柵の角を割らない通り道（③の始めから・西の脇へ、どちらも柵から九m 外）
        // K362（kaito「真田丸の西へ回り込めで何も起きない」）：一つ目の脇に着いて三秒で、西の土塁の鉄砲衆が撃ちかける（歩くだけの段にしない）
        at: [(rt2) => { rt2.say('足軽', '撃ってこぬ……正面より楽かもしれん', 3); rt2.after(3, () => { if (!rt2.over && F.step === 3) this.flankFire(rt2, flankAt); }); }],
        onEnd: (rt2) => this.flankFire(rt2, flankAt) })),
      // 横の鉄砲衆：西の土塁の上から撃つ。倒せる（無敵ではない）。半ばを倒せば崩れて塀の内へ引く
      this.bail3(this.subdue({ obj: '横の鉄砲衆を抑えよ', label: '横の鉄砲衆', max: 220 })),
      // 11/22 クラウド 持ち主：③の命の下限（三割）で退きが減った分、ここで百三十五秒長引いた act bot（③ 373秒→⑦が1080秒の時切れ）。七十五秒で次へ
      // 11/22 15:25 UTC クラウド 持ち主 act bot --mobile（この小段が357秒・戦818秒）：DP.move は o.limit を段へ渡さず、上の七十五秒が効いていなかった → 段に直に付ける
      // 11/28 09:10 UTC 真田丸の一時間の持ち主 act bot --mobile：柵の前の六m に味方と寄せ手が詰まり、本人が十m ほどで止まって七十五秒の刻限まで待つ回（③ 266秒）
      //   → 二十五秒を過ぎたら、次の「打ち倒せ」の輪（十二m）の内で着いた事にする
      // 12/05 06:05 UTC クラウド 真田丸の一時間の持ち主 act bot --mobile（★★ 220秒「真田丸の西の柵」に着いて十二秒 何も起きない）：
      //   柵の前の六m は味方と寄せ手で詰まり、本人は八〜十m で止まって二十五秒の広げを待っていた → 八秒を過ぎたら十m 内で着いた事に（次の「打ち倒せ」の輪は十二m）
      this.bail3(this.capEl(this.wideArr(this.wideArr(this.wideArr(Object.assign(DP.move({ to: fenceAt, label: '真田丸の西の柵', r: 6, max: 160, obj: '西の柵の前まで寄せよ', noCheck: k11nc(rt),
        say: [['足軽', 'ここなら崩せる！　柵を倒せ！']] }), { limit: 50 }), 8, 10), 25, 12), 40, 22), 60)),   // 11/28 10:15 UTC 持ち主：二十二m の輪の外のまま七十五秒の回（219→294秒）→ 刻限五十秒   // 11/28 09:50 UTC 持ち主 act bot --mobile：十二m の輪にも届かず七十五秒まで待った回（208→283秒）→ 四十秒を過ぎたら二十二m 内で着いた事に
      this.bail3(this.breakStep(DP.hold({ at: fenceAt, dur: 22, r: 12, noRefill: true, obj: '西の柵を打ち倒せ',
        waves: [{ t: 8, say: ['山崎長徳', '柵が傾いだ！　もう一押し！'], foes: () => [] }] }), F.target2, true)),
      // 倒れかけた所へ、丸の中から予備の槍と侍（「まだ予備がいる」）
      // 11/18 クラウドす act bot：西の口の予備も東の口の兵も、組み合って七秒・十五秒で逃げ散り、本人の刃の届く敵は八分で一分ほど。打って出の組は十五〜十八秒は崩れない（noRout）
      // 11/18 クラウド act bot：8分で討ち取り4・侍と足軽から受けた傷0（味方の寄せ手が先に組み合い、本人に刃が届かない）。予備の槍と伊木の隊は本人を狙って来る（hunt）
      this.bail3(this.holdStep(DP.hold({ at: fenceAt, dur: 20, r: 12, noRefill: true, needHand: true, obj: K1211T ? '柵の内から出た真田の槍を討て' : '押し返してくる真田の槍を受けよ',   // kaito 12/11 18：「受けよ」は何をするか分からない
        waves: [{ t: 0.5, say: ['足軽', '後ろから槍が！　真田にはまだ予備がおる！'], foes: () => { F.s3Push = true; if (isTouch) sallyFromReserve(rt, 15, 15); return [{ name: '西の口の真田の予備', from: PORT(-1), list: [uS(3), uA(12)], seek: 40, dmg: 0.4, hunt: true, noRout: 32 }]; } },
          // 12/26 13:40 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1321 の三本に二本・452秒で負け）：予備の槍は味方の寄せ手に崩され、
          //   深手で一度退いた本人が持ち場へ戻ると三十m 内は塀と櫓の内の撃ち手だけ（刃が届かず・振っても十二m 内に敵が居る扱い）。共通の needHand（本人の手）が
          //   付かないまま八十五秒で「持ち場の務めを果たせず」。本人がまだ何もしていず、予備の槍が三十m 内に居ない時だけ、二十五秒・五十秒に西の口から
          //   残りの槍を本人へ寄せる（携帯は丸の内の予備から同じ数を外す・上限の内・徳川編だけ）。?k11s3h=0 で前
          ...(K11S3H ? [25, 50].map((t) => ({ t, if: (rt2) => { const C = rt2.flags.dp?.cur, P = rt2.player.u.pos; return !!C && !C.hand && !rt2.army.units.some((x) => x.alive && !x.gone && x.team !== rt2.player.u.team && /西の口の真田の予備/.test(x.group?.name || '') && Math.hypot(x.pos.x - P.x, x.pos.z - P.z) < 30); },
            say: ['足軽', '口からまた槍が出たぞ！'], foes: () => { if (isTouch) sallyFromReserve(rt, 6, 6); return [{ name: '西の口の真田の予備 残り', from: PORT(-1), list: [uA(6)], seek: 60, dmg: 0.4, hunt: true, noRout: 20 }]; } })) : [])] }), 15), 8),   // 11/22 16:10 UTC クラウド 持ち主：③の槍と退きが55〜83秒・戦 422〜501秒 → 受ける刻 二十→十五秒（組み合って十二秒は同じ）
      // 12/05 20:00 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 三本・戦 565〜611秒）：西の柵 (-35,-5) から窪地 (-70,-9) へ三十五m 退き、
      //   ④「詰まった味方」（柵の正面・(-14,41) から寄る後の手）へ七十五m 歩き戻った（退き 13〜34秒・④の入り 21〜31秒）。
      //   退く先を同じ柵から七十m ほど外の西寄り（竹束の陣の西・④の寄る道の脇）に（櫓からの間は同じ・?k11back=0 で前）
      this.back(rt, '山崎長徳', '柵まで行ったのに……！　退け、退けっ！', { to: /[?&]k11back=0/.test(globalThis.location?.search || '') ? polar(-1.15, FENCE_R + 28) : polar(-0.65, FENCE_R + 27), label: '西の脇の窪地', bail: (rt2) => rt2.flags.s3Bail }),
      rest({ dur: 5, heal: 0.9, say: [['足軽', '横から撃たれた……どこから攻めても、別の所から撃たれる'], ['足軽', '今度こそ……今度こそじゃ']], fn: (rt2) => rt2.marker('dp', polar(0, FENCE_R + 8), '真田丸の正面', { h: 3 }) }),
    ], (rt2) => this.rush(rt2));
    // 12/27 04:20 UTC クラウド 真田丸の一時間の持ち主（K1497・01:12 の回の【未】「西へ回り込めの歩き九十秒で討0〜1」・紙 docs/specs/k11s3way_1227.md）：
    //   通り道（via -0.6）から西の脇（-1.3）への道は西の口（-0.97）の前を通る。歩きの二十秒・四十五秒に、本人の十八m 内に敵が居なければ、
    //   西の口の内から槍の一組（侍1・足軽5）が本人へ打って出る（携帯は丸の内の予備から同じ数を外す＝山は増やさない・傷は他の守りと同じ 0.4）。?k11s3way=0 で前
    if (!/[?&]k11s3way=0\b/.test(globalThis.location?.search || '')) {
      const t3 = rt.t;
      const way = (n) => {
        if (rt.over || F.step !== 3 || !rt.player?.u?.alive || F.flankG) return;   // 横の鉄砲衆が出た後（一つ目の脇に着いた後）は出さない
        const P = rt.player.u.pos;
        if (rt.army.units.some((x) => x.alive && !x.gone && x.team !== rt.player.u.team && Math.hypot(x.pos.x - P.x, x.pos.z - P.z) < 18)) return;
        if (isTouch) sallyFromReserve(rt, 6, 6);
        const q = polar(-GATE, FENCE_R - 3);
        const g = enemyGroup(rt, { faction: 'toyotomi', name: '西の口から打って出た槍', anchor: q, popOk: true, capKeep: 6, order: 'attack', facing: angOf(P.x - q.x, P.z - q.z), width: 4, spacing: 1.3, aggro: 18, seekRange: 40, morale: 80, formation: 'yari' },
          dress([uS(1), uA(5)], SANADA));
        if (!g) return;
        g.focus = rt.player.u; g.noSleepFar = true; g.npcTakeMult = 0.35; g.dmgMult = 0.4;
        g.noRout = true; rt.after(20, () => { g.noRout = false; });
        F.s3Way = (F.s3Way || 0) + 1;
        rt.say('足軽', n ? '口からまた出たぞ！' : '西の口が開いた！　槍が来るぞ！', 3);
      };
      rt.after(20, () => { if (rt.t - t3 < 25) way(0); });
      rt.after(45, () => { if (rt.t - t3 < 50) way(1); });
    }
  },

  // 段3の間、先手と二の手の残りが n 人を割ったら、前田の手の新手（侍2・足軽12）を本人の脇（丸寄り）に一度だけ立てる
  flankAidCheck(rt, n) {
    const F = rt.flags;
    if (F.step !== 3 || !rt.player?.u?.alive) return;
    // 討ち尽くされた新手は二十五秒あけて立て直す（三度まで）。撃ってくる真田（ほめた物）の強さは変えず、新手を少し固くする
    // 12/05 17:05 UTC クラウド 真田丸の一時間の持ち主（K362③ act bot --mobile POSLOG）：西の脇に着いた 207・227秒に本人の三十m 内の味方が四・九人。
    //   残った新手が四〜五人いると「二人より多い」で立て直さなかった → 本人の二十五m 内が十二人を割る時は、残りが七人以下でも立て直す（古い組は oldAids に入れて退きの下知に連れる）
    const PA = rt.player.u.pos; let nearA = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer && u.team === rt.player.u.team && Math.hypot(u.pos.x - PA.x, u.pos.z - PA.z) < 25) nearA++;
    const thinA = nearA < 12 && !/[?&]k11aid=0/.test(globalThis.location?.search || '');
    if (F.flankAid && (F.flankAid.count > (thinA ? 7 : 2) || (F.flankAidN || 0) >= 5 || rt.t - (F.flankAidT || 0) < 25)) return;   // 11/19 K362③：立て直しは五度まで
    const left = [F.yam, F.second].reduce((k, g) => k + (g && !g.routed ? g.count || 0 : 0), 0);
    // 11/19 K362③：先手と二の手の残りに加え、本人の25m内の味方が十二人を割った時も立てる（本人のまわりが二人まで薄くなっていた）
    const P1 = rt.player.u.pos; let near = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer && u.team === rt.player.u.team && Math.hypot(u.pos.x - P1.x, u.pos.z - P1.z) < 25) near++;
    if (left >= n && near >= 12) return;
    // 11/28 13:15 UTC 持ち主（K564）：段3 に新手の二十人が上限を見ずに立ち、携帯の本物の兵が二百七十五〜二百七十八。空き（realCap＋二十）の分だけで立てる（八人より少なければ次の回へ）
    // 11/29 08:50 UTC 持ち主（K564）：③の新手の前に、遠く斬り合っていない名の無い味方を外して空ける（③の入り 279 の山・前線の兵は減らさない）
    // 12/05 08:00 UTC クラウド b_osaka 持ち主（K564）：携帯の一秒ごとの数えで 247→257 が六秒（161秒）＝上限＋二十の空きで立てていた。携帯は二十人分空けて、上限の内の空きで立てる
    if (isTouch) roomFar(rt, 20);
    let liveA = 0; for (const u of rt.army.units) if (u.alive && !(u.isStruct && !isTouch) && !u.gone) liveA++;
    const roomA = Math.min(20, (rt.def.realCap ?? 250) + (isTouch ? 0 : 20) - liveA);
    if (roomA < 8) return;
    const P0 = rt.player.u.pos, a0 = angOf(P0.x, P0.z), r0 = rOf(P0.x, P0.z);
    const at = polar(a0 + 6 / Math.max(r0, 20), Math.max(FENCE_R + 6, r0 - 5));
    if (!gone(F.flankAid)) (F.oldAids = F.oldAids || []).push(F.flankAid);   // 12/05：残りの古い新手も退き・控えの下知に連れる
    // 12/12 23時 クラウド k11 持ち主（全アカウント最優先・引っかかり）：描かず iPhone 見なし（_f19_hikkakari SEED=1）で 202.5秒 一コマ 71ms（この新手 二十人を一コマで作り 36ms）
    //   → 携帯は一コマ二人ずつ組む（frontFill の K11FFQ と同じ queueSpawn・数・並び・強さは同じ）。?k11faq=0 で前
    const faq = isTouch && !/[?&]k11faq=0/.test(globalThis.location?.search || '');
    F.flankAid = allyGroup(rt, { faction: 'tokugawa', name: '前田の手の新手', anchor: at, facing: Math.PI, width: 9, aggro: 14, seekRange: 30, noRout: true, formation: 'yari', ...(faq ? { queue: true } : {}) },
      dress([uS(2), uA(roomA - 2)], MAEDA));   // 11/19 K362③：十四人→二十人（本人の脇が二人まで薄くなっていた）
    F.flankAid.fire = true; F.flankAid.order = 'attack'; F.flankAid.defMult = 2.2;
    F.flankAidN = (F.flankAidN || 0) + 1; F.flankAidT = rt.t;
    rt.say('足軽', '前田の手の新手が来たぞ！', 2.6);
  },

  // 西の土塁の鉄砲衆が横矢を放つ。西の櫓も本人を狙う
  // 01/02 07:40 UTC クラウド 真田丸の一時間の持ち主（せっかち bot --mobile 描かず speed4 0725 二本の POSLOG・紙 docs/specs/k11fpre_0102.md）：
  //   『横の鉄砲衆を抑えよ』の頭で、西の土塁の鉄砲衆の真ん中が持ち場 (-53,-48) でなく (-159,-48)・(-90,-48)＝共通の K1228（目の前に湧かせない）が
  //   本人の八十m 内で立てた組を画面の外から歩かせ、撃つ筈の土塁の上へ三十〜六十秒かけて歩いて来ていた（印がその間動き・0719 は小段百二十四秒で★★「八十五秒 任務札が変わらず敵もいない」）。
  //   筋は「西の土塁に初めから居た鉄砲が横から撃つ」なので、③の頭（本人が百m 離れた篠山の北の麓に居る間）に撃たずに据えておき、一つ目の脇で撃ちかける時に同じ組を使う
  //   （数・強さ・並び・刻限は同じ。据えられなかった時は今まで通り撃つ時に立てる・?k11fpre=0 で前）
  flankPlace(rt, at) {
    const F = rt.flags;
    if (!K11FPRE || F.flankG || F.flankPre) return;
    // 01/02 10:00 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず speed4 0950 の POSLOG 一秒・紙 docs/specs/k11fpb_0102.md）：
    //   据える時も本人は丸の正面 (-15,20)・持ち場から七十八m＝共通の K1228（八十m 内は見えない所に組ませて歩かせる）に掛かり、
    //   鉄砲衆は (-107,-143) に組まれて持ち場へ歩き、惣構の際 (-57,-101) で詰まって戦の終わりまで move のまま（持ち場から五十三m）。
    //   印は持ち場に付け替えられ（K11FA）、本人と先手は空の土塁の前で三十五秒寄せて『横の鉄砲衆を抑えよ』が閉じていた（鉄砲衆 8/8 生きたまま）。
    //   筋は「初めから西の土塁に居た鉄砲」なので、持ち場が画面の枠の外の時だけ共通の隠しを掛けずに持ち場に据える（枠の中なら一秒ずつ待つ・目の前に湧かせない決まりは守る）。
    //   数・強さ・並び・刻限は同じ・?k11fpb=0 で前
    let m;
    if (K11FPB && rt.def) {
      if (inFrameSpot(rt, at.x, at.z, 14)) { if (F.step === 3 && !F._fpbGaveUp) { F._fpbN = (F._fpbN || 0) + 1; if (F._fpbN < 60) rt.after(1, () => this.flankPlace(rt, at)); else F._fpbGaveUp = true; } return; }
      const d = rt.def, was = d.k1228Off; d.k1228Off = true;
      try { m = this.flankMake(rt, at); } finally { d.k1228Off = was; }
    } else m = this.flankMake(rt, at);
    if (!m) return;
    m.g.fire = false;
    if (m.gd) { m.gd._o = { order: m.gd.order, aggro: m.gd.aggro, seekRange: m.gd.seekRange }; m.gd.order = 'hold'; m.gd.aggro = 8; m.gd.seekRange = 12; }
    F.flankPre = m;
  },

  flankMake(rt, at) {
    const F = rt.flags;
    // K362（kaito「鉄砲衆が三人しかいない」）：liveN は戦全体（五百余り）を数え、二百五十からの余りがいつも負で下限の四人になっていた。十人で出す
    const n = 10;
    // 11/29 09:55 UTC 持ち主（K564）：鉄砲衆と槍の守り（十六人）が上限を見ずに立ち、携帯の山 278（165秒）→ 立てる前に遠い名無しの味方を外して空ける
    if (isTouch) roomFar(rt, 16);
    const g = enemyGroup(rt, { faction: 'toyotomi', name: '西の土塁の鉄砲衆', anchor: at, fixed: true, facing: angOf(at.x, at.z), width: 8, spacing: 1.5, aggro: 0, noRout: true, ...(K11S3GD ? { capKeep: n } : {}) },   // 12/25：上限で四人に削られていた（K362「三人しかいない」の戻り）→ 十人のまま
      dress([uG(n)], SANADA));   // 鉄砲だけ（11/10 bot act：抑えに寄ると付きの侍の一太刀 60 で倒れた）
    g.stay = true; g.fire = true; g.dmgMult = 0.4;
    for (const u of g.units) if (u.type === 'gun') u.dmg *= 0.4;
    // 12/19 05:15 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0455・0502 の五本に三本の★★「(-94,-101) で一点に重なる」・04:50 の［未］の本当の訳）：
    //   共通の出し方（spawn_hide.js・12/15〜）が、この土塁の上の撃ち手と槍の守りを城の奥の後詰の所 (-110,-114) へ移して持ち場へ歩かせ、
    //   惣構の際 (-86,-92)〜(-95,-101) で詰まって戦の終わりまで move のまま立っていた（印も寄せも届かない・引く道も歩けない）。
    //   spawn_hide は「塀・櫓・土塁の上に据える撃ち手」をそのまま置く決まり（WALLMAN）なので、名に「土塁の上」が無いこの二組にも同じ印（popOk）を付けて持ち場に出す（数・強さ・刻限は同じ・?k11pop=0 で前）
    const K11POP = !/[?&]k11pop=0\b/.test(globalThis.location?.search || '');
    if (K11POP) g.popOk = true;
    // 11/19 クラウドす act bot：0〜250秒に本人の刃の届く敵が居ない（鉄砲衆は aggro 0 で斬り返さない）。鉄砲衆の前に付きの槍の守り（侍1・槍5）を置き、
    //   寄せた本人・先手と組み合う。傷は 0.4 倍（前の回の付きの侍の一太刀 60 を繰り返さない）。十八秒は崩れず、鉄砲衆が引く時は一緒に西の口へ引く
    // 12/25 04:55 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0446・0448 二本の POSLOG：この槍の守りは六人のはずが二人しか立たず、
    //   ③の二百六十秒で本人の討ち取りは二〜〇＝★「斬り合う相手が少ない」）：本物の兵の上限（K1270・150）で立つ時に削られていた → 六人までは削らない（capKeep・上の roomFar で空け済み）、
    //   ③の間は遠い組の眠らせ・roomFar の外しに掛けない（noSleepFar・数・強さは同じ・?k11s3gd=0 で前）
    const gd = enemyGroup(rt, { faction: 'toyotomi', name: '西の土塁の槍の守り', anchor: polar(-1.72, FENCE_R + 11), fixed: true, facing: angOf(at.x, at.z), width: 6, spacing: 1.4, aggro: K11S3GD ? 16 : 10, order: 'attack', seekRange: K11S3GD ? 36 : 22, noRout: true, formation: 'yari', ...(K11S3GD ? { capKeep: 6, popOk: true } : {}) },   // 0500-1：本人が土塁の裾から五十m で退いている間、二十二m の輪では降りて来ず③の討ち取り0 → 三十六m で土塁を降りて槍を入れる
      dress([uS(1), K11S3GD ? { ...uA(5), o: { keep: true } } : uA(5)], SANADA));
    // 0452-2 の POSLOG：六人立っても先手と二の手の刃で二十秒のうちに崩れ、本人の討ち取りは③で0。本人の相手と決めた組として味方の刃は三分の一に（npcTakeMult・共通の口）、
    //   崩れない間を十八→三十秒に（数・強さは同じ）
    if (K11S3GD && gd) { gd.noSleepFar = true; gd.npcTakeMult = 0.35; }
    gd.dmgMult = 0.4; for (const u of gd.units) u.dmg *= 0.4;
    if (K11POP) gd.popOk = true;
    return { g, gd };
  },

  flankFire(rt, at) {
    const F = rt.flags;
    if (F.flankG) return;
    let m = K11FPRE && F.flankPre && !gone(F.flankPre.g) ? F.flankPre : null;
    F.flankPre = null;
    if (m) { m.g.fire = true; if (m.gd && m.gd._o) { Object.assign(m.gd, m.gd._o); m.gd._o = null; } }
    else m = this.flankMake(rt, at);
    const g = m.g, gd = m.gd;
    F.flankG = g; F.fireGroups.push(g); F.flankAt = { x: at.x, z: at.z };
    F.flankGuard = gd;
    // 01/02 14:40 UTC クラウド 真田丸の一時間の持ち主（K1497・checklist『③横の鉄砲衆を抑えよが六〜十三秒で閉じる』・紙 docs/specs/k11s3tk_0102.md）：
    //   act bot --mobile 描かず speed4 THREE_LOCAL 1411 三本で この小段 11・8・13秒（本人の討ち1）＝subdue に掛かった先手と二の手の玉と刃で
    //   八人の半ばが数秒で倒れ、本人が寄せる前に閉じていた → 徳川編だけ、この鉄砲衆は本人でない者の傷を三割五分に（共通の takeNonPlayer の口・
    //   槍の守り gd の npcTakeMult 0.35 と同じ割合）。数・強さ・刻限・閉じる決まり（半ば・寄せた三十五秒）は同じ・?k11s3tk=0 で前
    if (K11S3TK && rt.def === k11_sanadamaru && g) for (const u of g.units) if (u.takeNonPlayer == null) u.takeNonPlayer = 0.35;
    rt.after(K11S3GD ? 30 : 18, () => { if (!gone(gd)) gd.noRout = false; });
    sfx('volley', 0.9);
    rt.army.play('gun', at, 1.4);
    for (let i = 0; i < 6; i++) rt.army.smoke(at.x + (i - 3) * 1.4, rt.world.heightAt(at.x, at.z) + 1.6, at.z, 0.5, 0.5);
    rt.say('足軽', '横から撃たれた！　西の土塁にも鉄砲が！', 3);
  },

  // 横の鉄砲衆を抑える段：半ばを倒せば（崩れれば）済む
  subdue(o) {
    return { kind: 'fight', max: o.max, limit: Infinity,
      needHand: true,   // 戦う段：本人の手が要る（b_depth.js・?matsu=0 で前）
      // 12/19 04 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0408 の二本に一本・303秒で負け）：本人は③の 266〜303秒に
      //   鉄砲衆の印の十五〜二十m 内 (-33,-1) で撃たれ続け（命100→40）寄せていたが、討ちは1、共通の物差し（場に段の半分＝百二十秒の内六十秒）に届かず
      //   百二十秒の打ち切りで「持ち場の務めを果たせず」の負けになった。本人が二十八m 内に二十五秒寄せたら（一人討てば十二秒）この段の務めを果たした事に。
      //   鉄砲衆の数・強さ・刻限は同じ。徳川編だけ（前田編は b_osaka の持ち主）。?k11s3me=0 で前
      didMission: K11S3ME ? (rt, C) => rt.def === k11_sanadamaru && ((C.meT || 0) >= 25 || (C.meT || 0) >= 12 && (rt.stats?.kills || 0) - (C.k0 || 0) >= 1) : undefined,
      start(rt, C, m, ctx) {
        const g = rt.flags.flankG; C.n0 = g ? g.units.length : 0; C.k11sub = true; rt.obj('dp', o.obj, 'main'); C.at = g ? g.center() : RALLY; C.goal = C.at; rt.marker('dp', () => C.pin || C.at, o.label, { h: 3 });
        // 先手と二の手も横の鉄砲衆へかかる（本人ひとりに任せない。11/10 bot act：討てずに十二分止まった）
        if (g) for (const f of ctx.friends(rt)) { f.order = 'attack'; f.fire = true; f.seekRange = 40; f.anchor = { x: C.at.x, z: C.at.z + 6 }; f.focus = null; }
      },
      // 狙いは横の鉄砲衆に絞る。seek のままでは柵の向こうの塀の内の鉄砲衆・口の内の槍衆へ寄り、西の柵の外（-42,-16）・（-46,-37）で百回余り止まった（11/11 bot act）
      aim(rt, ctx, g) {
        const ok = (u) => u && u.alive && !u.gone && !u.woundOut && !u.fleeing;
        for (const f of ctx.friends(rt)) {
          if (gone(f) || f.far || f.order !== 'attack' && !f._arcWalk) continue;
          const c = f.center();
          let best = ok(f.focus) && f.focus.group === g ? f.focus : null;
          if (!best) { let bd = Infinity; for (const u of g.units) { if (!ok(u)) continue; const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < bd) { bd = d; best = u; } } }
          if (!best) {
            // 狙える鉄砲衆がいなくなったら、迂回の移動命令を残さない。
            if (f._arcWalk) { f._arcWalk = false; f.keepMoveOrder = f._arcKeep; f.order = 'attack'; f.dest = null; }
            f.focus = null;
            continue;
          }
          // 11/11 20:47 bot act：西の口の脇 (-39,-10)・(-41,-12) から土塁の鉄砲衆へまっすぐ寄ると、弦が柵の内を通って柵に当たり二十秒以上止まった。
          // 弦が柵の内を通る間は、柵の外の弧に沿う点（0.3 ずつ）へ歩かせ、弦が柵の外になったら狙いに戻す
          let cut = false;
          for (let t = 0.15; t < 0.9 && !cut; t += 0.15) cut = rOf(c.x + (best.pos.x - c.x) * t, c.z + (best.pos.z - c.z) * t) < FENCE_R + 1.5;
          if (cut) {
            const ac = angOf(c.x, c.z), at = angOf(best.pos.x, best.pos.z);
            const a = ac + Math.sign(at - ac) * Math.min(0.3, Math.abs(at - ac));
            if (!f._arcWalk || !f.dest || Math.abs(f._arcA - a) > 0.05 && Math.hypot(c.x - f.dest.x, c.z - f.dest.z) < 4) {   // 11/18 夜50-45 act bot：弧を歩く間に行き先が外れて（dest null）TypeError で戦が止まった（167秒）
              if (!f._arcWalk) f._arcKeep = f.keepMoveOrder;
              f.focus = null; f._arcWalk = true; f._arcA = a; f.keepMoveOrder = true;
              f.order = 'move'; f.dest = polar(a, FENCE_R + 6); f.anchor = f.dest;
            }
          } else {
            if (f._arcWalk) { f._arcWalk = false; f.keepMoveOrder = f._arcKeep; f.order = 'attack'; f.dest = null; }
            f.focus = best;
          }
        }
      },
      tick(rt, C, m, ctx, el, dt) {
        const g = rt.flags.flankG;
        if (gone(g)) { C.subdued = true; if (el >= 120 && !DP.depthDid(rt, C, C.s)) C.timeout = true; return true; }
        const n = g.units.filter((u) => u.alive && !u.gone && !u.woundOut && !u.fleeing).length;
        C.at = C.goal = g.center();
        // 12/19 04:50 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0433 の三本に一本・274秒で負け／0408-2 の★★ 361秒 も同じ組）：
        //   この鉄砲衆の真ん中が持ち場 (-52,-48) から八丁目口の外 (-94,-102) へ離れていて、印がそこへ付き、本人は (-72,-44) まで追って寄せられず百二十秒で負けた。
        //   持ち場から二十五m より離れていたら、持ち場を付け直して歩いて戻らせ、印と寄せの数えは持ち場に置く（数・強さ・刻限は同じ・?k11fa=0 で前）
        if (K11FA && rt.flags.flankAt && !g.home) {
          const fa = rt.flags.flankAt;
          if (!g.anchor || Math.hypot(g.anchor.x - fa.x, g.anchor.z - fa.z) > 3) { g.anchor = { x: fa.x, z: fa.z }; g.dest = null; g.order = 'hold'; }
          if (Math.hypot(C.at.x - fa.x, C.at.z - fa.z) > 25) { C.at = C.goal = { x: fa.x, z: fa.z }; C._faN = (C._faN || 0) + 1; }
        }
        // 12/05 11:50 UTC 真田丸の一時間の持ち主（act bot --mobile 1121-3）：正面の前 (-31,-1)〜(-37,-5) から印 (-52,-48) へまっすぐ向かうと、
        //   弦が柵の内（丸の角）を通り、柵の外の際に六十秒止まって塀と櫓の玉に命90→38。弦が柵の内を通る間は、印を柵の外の弧の上（0.35 ずつ先）に置いて道を見せる（?k11pin=0 で前）
        C.pin = null;
        const pu = rt.player.u;
        if (!/[?&]k11pin=0/.test(globalThis.location?.search || '') && pu && pu.alive) {
          let cut = false;
          for (let t = 0.15; t < 0.9 && !cut; t += 0.15) cut = rOf(pu.pos.x + (C.at.x - pu.pos.x) * t, pu.pos.z + (C.at.z - pu.pos.z) * t) < FENCE_R + 1.5;
          // 12/27 06:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず speed4 0612・0613 の三本に二本・298〜318秒で負け）：弧の印が柵から六m 外で、
          //   本人は丸の西の角 (-36,-6)〜(-28,1) で塀の内の鉄砲（二十五m 内に二〜六）と櫓に撃たれ、命が半ばを割ると下がり、また寄るのを百二十秒くり返した（寄せた秒 0〜1）。
          //   弧の印を柵から十二m 外へ（塀の鉄砲の届きの際を回る道。着く先の鉄砲衆・敵の数・強さ・刻限は同じ・?k11s3arc=0 で前・紙 docs/specs/k11s3arc_1227.md）
          if (cut) { const ac = angOf(pu.pos.x, pu.pos.z), at = angOf(C.at.x, C.at.z); C.pin = polar(ac + Math.sign(at - ac) * Math.min(0.35, Math.abs(at - ac)), FENCE_R + (K11S3ARC ? 12 : 6)); }
        }
        rt.objProgress('dp', `残り ${n}人`);
        this.aim(rt, ctx, g);
        // 12/26 13:55 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1332 の三本に二本・366・404秒で負け）：槍の守りは味方に崩され、
        //   鉄砲衆は塀の際で撃つだけ（刃が届かず）、本人は二十八m 内に居ても共通の needHand（本人の手）が付かず百二十秒で「持ち場の務めを果たせず」。
        //   本人がまだ何もしていず三十m 内に刃の届く敵が居ない時、四十秒から三十秒ごとに二度まで、西の口から槍を本人へ寄せる（史実：鉄砲衆を守りに丸から出た槍）。
        //   携帯は丸の内の予備から同じ数を外す（上限の内）。?k11s3h=0 で前
        if (K11S3H && !C.hand && pu?.alive && C.elT >= 40 && (C._hN || 0) < 2 && C.elT - (C._hT || 0) >= 30
          && !rt.army.units.some((x) => x.alive && !x.gone && !x.fleeing && x.team !== pu.team && x.type !== 'gun' && x.type !== 'bow' && !x.isStruct && rOf(x.pos.x, x.pos.z) > FENCE_R && Math.hypot(x.pos.x - pu.pos.x, x.pos.z - pu.pos.z) < 30)) {
          C._hN = (C._hN || 0) + 1; C._hT = C.elT;
          if (isTouch) sallyFromReserve(rt, 6, 6);
          const hg = enemyGroup(rt, { faction: 'toyotomi', name: '西の土塁の槍の守り 新手', anchor: PORT(-1), facing: angOf(pu.pos.x, pu.pos.z), width: 5, spacing: 1.4, aggro: 40, order: 'attack', seekRange: 60, noRout: true, formation: 'yari' }, dress([uA(6)], SANADA));
          if (hg) { hg._k1497 = true; hg.focus = pu; hg.npcTakeMult = 0.35; hg.noSleepFar = true; hg.dmgMult = 0.4; for (const u of hg.units) u.dmg *= 0.4; rt.after(20, () => { if (!gone(hg)) hg.noRout = false; }); rt.say('足軽', '西の口から槍が出たぞ！　鉄砲衆を守りに来る！', 3); }
        }
        // 陣で待つだけでは抑えたことにしない。本人か先手が実際に寄せた時間だけ数える。
        // 11/28 08:55 UTC 真田丸の一時間の持ち主 act bot --mobile（この小段 75秒の刻限まで・寄せた刻が三十五秒に届かず）：土塁の上の鉄砲衆の真ん中から二十m では土塁の裾に詰めても数えない → 二十八m（槍で土塁の裾へ取り付いた間合い）
        const pressing = (u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < 28;
        if (pressing(rt.player.u) || ctx.friends(rt).some((f) => !gone(f) && !f.far && f.units.some(pressing))) C.pressT = (C.pressT || 0) + dt;
        if (pressing(rt.player.u)) C.meT = (C.meT || 0) + dt;   // 本人が鉄砲衆の二十八m 内へ寄せた秒（didMission）
        // K1305（kaito 12/22「直していない所を全部」・K1303 の act bot 0055：本人が柵の外の弧の印 (-32,5) の二十m 手前で、丸の惣構の組と百秒斬り合い続け、
        //   鉄砲衆の二十八m 内へは一度も入れず百二十秒で「持ち場の務めを果たせず」で負け）：印（C.pin・無ければ持ち場）の二十五m 内で刃を振って斬り合った秒も
        //   寄せた秒の半分として数える（鉄砲衆へ向かう道で守りの兵を相手にした＝務めの途中。数・強さ・刻限は同じ・?k1305=0 で前）
        if (K1305 && !pressing(rt.player.u) && rt.player.u.alive && rt.player.u.swing) { const q = C.pin || C.at; if (q && Math.hypot(rt.player.u.pos.x - q.x, rt.player.u.pos.z - q.z) < 25) C.meT = (C.meT || 0) + dt * 0.5; }
        // 半ばを倒すか、実際に六十秒寄せれば、横の鉄砲衆は塀の内へ引く。
        // 11/22 14:50 UTC クラウド 持ち主 act bot --mobile 三本：③が204〜205秒（この小段だけで65〜76秒）・戦の全部が499〜566秒で、一つの戦 4〜7分を越えた。百秒→六十秒（鉄砲衆の強さ・数は同じ）
        // 11/22 15:50 UTC クラウド 持ち主 act bot --mobile（③ 244秒・戦 552秒＝7分を越す）：この小段 63秒 → 寄せた刻 六十→三十五秒（鉄砲衆の強さ・数は同じ）
        // 11/28 真田丸の一時間の持ち主（act bot --mobile 1080秒の時切れ：この小段だけ 249→1061秒＝八百十二秒、本人も先手も二十m 内へ寄れず pressT が貯まらなかった）：
        //   寄せが届かなくても七十五秒で鉄砲衆は塀の内へ引く（三の段の他の小段の刻限と同じ）
        // 11/28 07:50 UTC 真田丸の一時間の持ち主：刻限を五十秒に詰めた試しは、鉄砲衆が塀の内へ引き切らず次の「西の柵の前まで寄せよ」が七十五秒の刻限まで延びた（act bot 六本の二本）＝七十五秒に戻した
        C.elT = (C.elT || 0) + dt;
        // 刻限だけで任務を果たさない。本人が西の鉄砲衆の近くまで寄せた後なら、味方の攻撃が届かなくても退かせる。
        const p = rt.player.u;
        if (p.alive && Math.hypot(p.pos.x - C.at.x, p.pos.z - C.at.z) < 40) C.playerPressed = true;
        // 西へ寄せても柵や味方に阻まれて鉄砲衆へ届かない時は、抑えたことにせず攻撃を打ち切る。
        if (p.alive && Math.hypot(p.pos.x - C.at.x, p.pos.z - C.at.z) < 65) C.westReached = true;
        // 12/05 18:10 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 1749〜1801 四本：この小段 59・61・95・60秒・戦 567〜608秒）：
        //   95秒の回は、本人が西の脇 (-24,3) で道を塞ぐ惣構の備と斬り合い（討ち取り1→5）、鉄砲衆の四十m 内へ寄れず九十秒の打ち切りまで待った。
        //   西へ寄せた後、この小段で本人が三人討てば寄せた事に数える（鉄砲衆の数・強さ・刻限の六十秒は同じ・?k11s3f=0 で前）
        if (C.k0 == null) C.k0 = rt.stats?.kills || 0;
        if (C.westReached && !C.playerPressed && (rt.stats?.kills || 0) - C.k0 >= 3 && !/[?&]k11s3f=0/.test(globalThis.location?.search || '')) C.playerPressed = true;
        // 西へ届かないまま道を塞がれても、抑えた扱いにせず攻めを打ち切る。
        if ((C.westReached && C.elT >= 90 || C.elT >= 120) && !C.playerPressed && !(C.pressT >= 35) && n > Math.floor(C.n0 / 2)) { C.timeout = true; return true; }
        if (n <= Math.floor(C.n0 / 2) || C.pressT >= 35 || (C.playerPressed && C.elT >= 60)) {
          // 共通の本人の働きの判定を通る前に退却を予約すると、段が差し戻されるたびに予約が増える。
          // 働きが足りない間は待ち、長く届かなければ未達として打ち切る。
          if (!DP.depthDid(rt, C, C.s)) { if (C.elT >= 120) { C.timeout = true; return true; } return false; }
          C.subdued = true;
          // 士気を下げるだけでは撃ち続け、敗走先も丸の入口に定まらない。
          // 下知で撃ち方をやめ、残った鉄砲衆は西の口へ戻す。
          g.home = true;
          for (const f of ctx.friends(rt)) {
            if (!gone(f) && f.focus && f.focus.group === g) f.focus = null;
            if (f._arcWalk) { f._arcWalk = false; f.keepMoveOrder = f._arcKeep; f.order = 'attack'; f.dest = null; }
          }
          // 土塁は柵の外 (-1.72, FENCE_R+7)。西の口へまっすぐ引くと柵の弧を横切り (-46,-43) で柵に当たって止まった（11/11 bot act）。
          // 柵の外の弧に沿って口の脇へ寄ってから口へ入る
          // 11/11 19:21 bot act：十二秒で口へ向け直すと、口の脇まで来ていない兵が弦で柵を横切り (-46,-50) で二十秒以上止まった。
          // 弧に沿う点を着くたび（または十秒で）一つずつ進め、最後に口へ入る
          const ways = [-1.55, -1.38, -1.22, -1.08].map((a) => polar(a, FENCE_R + 5)).concat([PORT(-1)]);
          const step = (i, t0) => {
            if (gone(g) || i >= ways.length) return;
            if (t0 === 0) { withdraw(g, ways[i]); if (!gone(rt.flags.flankGuard)) withdraw(rt.flags.flankGuard, ways[i]); }
            const us = g.units.filter((u) => u.alive && !u.gone);
            const mx = us.reduce((a, u) => a + u.pos.x, 0) / (us.length || 1), mz = us.reduce((a, u) => a + u.pos.z, 0) / (us.length || 1);
            if (!us.length || Math.hypot(mx - ways[i].x, mz - ways[i].z) < 5 || t0 >= 10) rt.after(1, () => step(i + 1, 0));
            else rt.after(1, () => step(i, t0 + 1));
          };
          step(0, 0);
          // 11/18 クラウド act bot（187秒）：引く鉄砲衆が本人の 1.6m で六秒なにもしなかった（aggro 0）→ 二歩の内に寄られた時だけ向き直る（脇差を抜く者も出る）
          g.aggro = 2;
          return true;
        }
        return false;
      },
      end(rt, C) {
        rt.unmark('dp');
        for (const f of k11_sanadamaru.ctx(rt).friends(rt)) {
          if (f._arcWalk) { f._arcWalk = false; f.keepMoveOrder = f._arcKeep; f.order = 'attack'; f.dest = null; }
          if (f.focus && f.focus.group === rt.flags.flankG) f.focus = null;
        }
        if (!C.subdued) {
          rt.objFail('dp');
          rt.say('足軽', '横の鉄砲がまだ撃っておる！　退け！', 2.6);
        } else {
          rt.objDone('dp');
          rt.say('足軽', '横の鉄砲が黙った！', 2.6);
        }
      },
    };
  },

  // ④ 味方の先走り：「今度こそ」の焦りで後の手が下知の前に突っ込み、狭い攻め道が詰まる。本人は前線を整理する（退く兵の道を空け、左右へ分ける）
  rush(rt) {
    const F = rt.flags;
    F.step = 4;
    F.rushStart = rt.t;
    // 11/28 15:15 UTC 真田丸の一時間の持ち主 act bot --mobile（320秒で倒れた）：③の『押し返してくる真田の槍』（hunt）が退きの後も本人を追い、
    //   ④の始めの竹束の前 (-38,-1) で惣構の備と一緒に本人を囲んで倒した → ④に入ったら、③の西の口の予備と土塁の槍の守りは西の口へ引く（数・強さは同じ）
    for (const g of rt.army.groups) if (g.team === 1 && !gone(g) && /西の口の真田の予備|西の土塁の槍の守り/.test(g.name || '')) { withdraw(g, PORT(-1)); g.noRout = false; }
    F.jam = (F.jam || []).filter((g) => !gone(g));
    // 11/29 08:50 UTC 持ち主（K564）：④の入りで後の手（十四人×三組）が上限を見ずに立ち、携帯の本物の兵が二百八十を越えた → 立てる分だけ先に遠い名無しの味方を外す
    if (isTouch) roomFar(rt, 14 * (3 - F.jam.length) - 5);
    for (let i = F.jam.length; i < 3; i++) {
      const n = 14;   // K362：同じ数え違いで後の手が一組も出ていなかった（先走りで詰まる段が空だった）
      const x0 = [-14, 10, -2][i];
      // 11/18 クラウド 330秒の写真：退き口（丸から八十歩余り南）から出ると、整理の段の間ずっと本人の回りが空の野だった。柵前の二、三十歩後ろから突っ込ませ、詰まりを柵前に見せる
      const g = allyGroup(rt, { faction: 'tokugawa', name: ['前田の後の手', '本多の後の手', '富田の組'][i], anchor: { x: x0, z: C.z + FENCE_R + 32 - i * 4 }, facing: Math.PI, width: 6, aggro: 4, noRout: true, formation: 'column', speed: 4 },
        dress([uS(1), uA(n - 1)], MAEDA));
      // 要を行き先に置くと到着済みと判定され、後の手が出発地点に残る。
      g.order = 'move'; g.dest = polar((i - 1) * 0.1, FENCE_R + 6); g.keepMoveOrder = true;
      F.jam.push(g);
    }
    rt.say('足軽', '今度こそじゃ！　かかれっ！', 2.6);
    // 12/23 クラウド b_osaka 持ち主（④の斬0・台帳 12/20 05:40 の［未］）：後の手は戦場の端から歩くので、④の四十〜五十秒は本人の回りに敵がいなかった。
    //   本では詰まった前田勢へ丸から槍が打って出て突き崩す（戦百景 大坂冬の陣）。④の入りに西の口から槍の一組を柵前へ出し、詰まりを突かせる（本人も的）。
    //   丸の内の予備から出た物なので、その分の予備を外して数は増やさない。?osk4sally=0 で前
    if (!/[?&]osk4sally=0/.test(globalThis.location?.search || '')) rt.after(1.5, () => {
      if (F.step !== 4 || !rt.player?.u?.alive) return;
      const n = isTouch ? 10 : 13;
      sallyFromReserve(rt, n, n);
      // 12/23 07:30 同じ持ち主（07:08 の未・探り STEP=4）：口の脇 r47 に生まれた槍は attack の据えのまま五十五秒這い、④の間に本人へ届かなかった。
      //   口の真外 r55 に生み、柵の外の南西の点（IKI_WP）を通して駆け足で本人の八m 手前まで寄せてから掛かる（数・強さは同じ・?osk4run=0 で前）
      const run4 = !/[?&]osk4run=0/.test(globalThis.location?.search || '');
      const q = run4 ? polar(-GATE, FENCE_R + 9) : PORT(-1);
      const g = enemyGroup(rt, { faction: 'toyotomi', name: '西の口から打って出た槍', fixed: !run4, k712here: true, popOk: true, capKeep: n, anchor: { x: q.x - 2, z: q.z + 3 }, facing: Math.PI, width: 5, spacing: 1.3, aggro: 10, order: 'attack', seekRange: 40, noRout: true, formation: 'yari' },
        dress([uS(2), uA(n - 2)], SANADA));
      g.dmgMult = 0.4; g.focus = rt.player.u; g.dest = polar(-0.25, FENCE_R + 8);
      // 12/27 07:10 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0703：④ 三十秒・本人の討0・本人の二十五m 内に敵0）：
      //   この槍は focus だけで focusMeFirst が無く、手前の詰まった味方（noRout の後の手 十四人×三）に先に掛かり、味方の刃で減って本人へ届かなかった。
      //   b_osaka の osk4me と同じく、④の間だけ本人を六十m まで先に狙い、本人でない刃は三割だけ受ける（数・強さ・刻・描く物は同じ・⑤で戻す）。?k11s4me=0 で前
      if (K11S4ME) { g.focusMeFirst = true; g.focusMeRange = 60; g.npcTakeMult = 0.3; }
      // 12/27 19:00 UTC クラウド 真田丸の一時間の持ち主（17:30 の行の 1724-2：槍は寄る間に二人討たれて西で味方の新手と組み、本人の六十m の外で斬り合い続けた＝④の討0）：
      //   army_think の『手前三・五m の敵に先に応戦』は本人が focusMeRange 内の時だけ外れる。④の間だけ九十m へ広げ、味方と組んでも本人へ寄り直す（数・強さ・刻・描く物は同じ・⑤で十四へ戻す）。?k11s4rng=0 で前
      if (K11S4ME && K11S4RNG) g.focusMeRange = 90;
      rt.after(25, () => { g.noRout = false; });
      // 12/28 00:10 UTC クラウド 真田丸の一時間の持ち主（20:36 の行の POSLOG 2030：槍は本人の脇へ寄り直すが、本人が整理の印へ同じ向きに歩き去り間が二十八→二十九m のまま④が閉じた）：
      //   寄せの行き先を本人の行く手（整理の印へ向けて十m 先）にする。数・強さ・湧き・刻・描く物は同じ。?k11s4lead=0 で前（紙 docs/specs/k11s4lead_1228.md）
      if (run4) chargeToPlayer(rt, g, 26, [IKI_WP], K11S4LEAD ? () => (F.step === 4 ? F.s4Goal : null) : null);
      F.s4Sally = g;
      rt.say('足軽', '西の口から槍が出た！　詰まった所を突きに来るぞ！', 2.8);
    });
    rt.after(2.8, () => rt.say('山崎長徳', '待て！　下知はまだじゃ！　……ええい、後の手が勝手に出おった！', 3.6));
    rt.after(16, () => { if (F.step === 4) rt.say('足軽', '前が詰まってる！　下がれない！', 3); });
    rt.after(30, () => { if (F.step === 4) this.showNobu(rt); });
    rt.after(48, () => { if (F.step === 4) rt.say('使番', '茶臼山の本陣へ注進！　前田勢の手負い・討死、数知れず！', 3.4); });
    this.steps(rt, [
      this.tidy({ obj: STAGES.k11_sanadamaru[3][0], label: '詰まった味方', max: 200 }),
      rest({ dur: 6, heal: 0.9, say: [['山崎長徳', 'これが最後じゃ。鉄砲で援け、槍と柵を破る組と予備を、皆で同時に入れる'], ['使番', '西の井伊・越前勢も、寄せる構えにござる！']], fn: (rt2) => rt2.marker('dp', polar(0, FENCE_R + 10), '真田丸の柵', { h: 3 }) }),
    ], (rt2) => this.assault(rt2));
  },

  // 前線を整理する段：詰まった組の所へ行けば、その組は左右へ分かれて退き、道が空く。三組を整理すれば済む
  tidy(o) {
    return { kind: 'tidy', max: o.max, limit: Infinity,
      start(rt, C) { C.n = 0; C.p0 = { x: rt.player.u.pos.x, z: rt.player.u.pos.z }; C.acted = C.pHit = false; C.push = 0; C.pushAt = rt.t; rt.obj('dp', o.obj, 'main'); C.at = C.goal = C.front = polar(0, FENCE_R + 8); rt.marker('dp', C.at, o.label, { h: 3 }); },
      tick(rt, C, m, ctx, el) {
        const F = rt.flags, player = rt.player.u, p = player.pos;
        if (!player.alive) return false;
        const left = F.jam.filter((g) => !gone(g) && !g.tidied);
        let near = null, nearAt = null, nd = Infinity;
        // 柵前に着けない組も迎えに行けるよう、実際にいる味方へ印を置く。
        // 12/05 10:05 UTC クラウド 真田丸の一時間の持ち主 act bot --mobile（④で本人が詰まった組の真ん中から十五〜二十四m の (-22,3) に三十秒止まり、
        //   櫓と塀の内の鉄砲に命100→57 を削られて⑤へ入った＝⑤の山場の討ち取り0が四本に二本）：十四人の縦の組の真ん中は人垣の奥で着けない。
        //   組の誰か一人の四m 内に着けば、その組へ着いた事にする。
        // 印も手前の生存者へ置き、柵や人垣の奥にある組の中心を追い続けない。
        const tidyNear = !/[?&]k11tidy=0/.test(globalThis.location?.search || '');
        let nk = Infinity; const s4c0 = K11S4LEAD && F.s4Sally && !gone(F.s4Sally) && F.s4Sally.count >= 3 ? F.s4Sally.center() : null;
        const s4cAt = s4c0 && Math.hypot(s4c0.x - p.x, s4c0.z - p.z) < 60 ? s4c0 : null;
        for (const g of left) { const c = g.center(); let d = Math.hypot(c.x - p.x, c.z - p.z), at = c;
          if (tidyNear) for (const u of g.units) {
            if (!u.alive || u.gone || u.dying || u.downed || u.woundOut || u.fleeing) continue;
            const ud = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
            if (ud + 6 < d) { d = ud + 6; at = u.pos; }
          }
          // k11s4lead：打って出た槍が三人以上生きて本人の六十m 内なら、槍に近い組から整理させる（本人が槍に背を向けて北へ歩き去らない）
          const sc4 = s4cAt, sk = sc4 ? Math.hypot(at.x - sc4.x, at.z - sc4.z) : d;
          if (sk < nk) { nk = sk; nd = d; near = g; nearAt = at; } }
        // 足を押した秒（戦の時刻の差・一回の上限0.5秒）。合わせて十秒＝地形に引っかかって着けない人も「何もしていない」ではない
        if (rt.player.inX || rt.player.inZ) C.push += Math.min(0.5, rt.t - C.pushAt);
        C.pushAt = rt.t;
        // 12/25 K780（陣で待つだけでも七十五秒で成功になっていた）：本人がこの段で何かした印。柵前の輪か手前の詰まった組へ自分の足で十m 寄った（今の的までの距離を段の始めの所と比べる＝的だけが動いても数えない）・
        //   刃を当てた・討った・組を一つ整理した・足を十秒押した。何もしない人は段が進まず、共通の打ち切り（十八分・battle_pacing.js）へ
        const gained = (q) => !!q && Math.hypot(C.p0.x - q.x, C.p0.z - q.z) - Math.hypot(p.x - q.x, p.z - q.z) >= 10;
        if (C.push >= 10 || C.pHit || C.n > 0 || (rt.stats?.kills || 0) > (C.k0 || 0) || gained(C.front) || gained(nearAt)) C.acted = true;
        const acted = !K1225TD || C.acted;
        // 12/23 クラウド b_osaka 持ち主：後の手が戦場の端から歩く間（柵前の四十m より遠い）は印を柵前に置いたまま、本人を打って出た槍と柵前で戦わせる。
        //   前は印が後の手を追い、本人は百m 南の野へ歩いて④の四十〜五十秒が斬0 だった。二十五秒過ぎ・深手の時は前の通り迎えに行く。?osk4sally=0 で前
        // 12/23 05:55 同じ持ち主（描かずの探り _osk_s5probe STEP=4）：二十五秒目に印が百m 北の後の手 (-26,106) へ飛び、本人は打って出た槍と斬り合う最中に北へ四十五m 離れた。
        //   後の手は自分で柵前へ歩いて来る（三十秒で着く）ので、打って出た槍が三人以上生きている間は五十秒まで柵前で待つ。?osk4wait=0 で前（二十五秒）
        const s4g = F.s4Sally, s4Live = s4g && !gone(s4g) && s4g.count >= 3 && !/[?&]osk4wait=0/.test(globalThis.location?.search || '');
        // 12/27 01:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0123：④の二十秒目 393秒に柵前の印へ着いても六秒なにも起きず＝★★
        //   「着いても敵も寄らない」）：待ちの印（柵前・打って出た槍の所）の八m 内に着き、十六m 内に敵が一人も居ない間が三秒続けば、待ちをやめて
        //   印をすぐ手前の詰まった組へ移す（何かが起きる）。敵の数・強さは同じ。?k11wf=0 で前
        if (C.wasWait && C.wfOff !== true && !/[?&]k11wf=0/.test(globalThis.location?.search || '') && C.at && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 8) {
          let foe = false; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct && !u.gone && !u.fleeing && Math.abs(u.pos.x - p.x) < 16 && Math.abs(u.pos.z - p.z) < 16 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 16) { foe = true; break; }
          // k11s4far 二（act 1452：柵前で三秒静かだと印が八十m 北の後の手 (-15,79) へ飛び、その間に打って出た槍が柵前へ着いた）→ 槍が本人の六十m 内へ寄って来る間は静まったと見ない
          if (!foe && K11S4FAR && F.s4Sally && !gone(F.s4Sally)) for (const u of F.s4Sally.units) if (u.alive && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 60) { foe = true; break; }
          if (foe) C.wfQ = rt.t; else if (rt.t - (C.wfQ ?? (C.wfQ = rt.t)) > 3) { C.wfOff = true; rt.say('山崎長徳', '柵前は静まった！　後ろで詰まった組を左右へ分けよ！', 2.8); }
        } else if (C.at && Math.hypot(p.x - C.at.x, p.z - C.at.z) >= 8) C.wfQ = rt.t;
        const waitFront = near && !C.wfOff && !/[?&]osk4sally=0/.test(globalThis.location?.search || '') && el < (s4Live ? 50 : 25) && player.hp > player.maxHp * 0.5
          && Math.hypot(nearAt.x - C.front.x, nearAt.z - C.front.z) > 40;
        C.wasWait = waitFront;
        F.s4Goal = C.at;
        if (waitFront) {
          // 打って出た槍が生きていれば、その槍と柵前の味方が組み合う所へ印を置く（本人の刃が届く所。柵の外の際まで）
          const sg = F.s4Sally; let sc = sg && !gone(sg) && sg.count ? (K11S4SC ? null : sg.center()) : null;
          // k11s4sc：組の真ん中は遅れた者・逃げる者に引かれて九十m 先を指した（act 1326 の (-136,1)）→ 立って戦える者のうち本人に一番近い者へ
          if (K11S4SC && sg && !gone(sg)) { let bd = Infinity; for (const u of sg.units) { if (!u.alive || u.gone || u.dying || u.downed || u.woundOut || u.fleeing) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; sc = u.pos; } } if (K11S4FAR && bd > 45) sc = null; }
          const fr = sc && (K11S4SC ? rOf(sc.x, sc.z) : Math.hypot(sc.x - C.x, sc.z - C.z)) > FENCE_R + 2 ? { x: sc.x, z: sc.z } : C.front;
          C.at = C.goal = fr; rt.marker('dp', fr, o.label, { h: 3 });
        }
        else if (near) {
          C.at = C.goal = nearAt; rt.marker('dp', nearAt, o.label, { h: 3 });
          // 11/21 クラウド 持ち主（K582）：act bot 918秒の倒れ＝この段に356秒留まり鉄砲に削られた。
          //   一分半で迎えの輪を広げ、二分半で山崎の下知により残りの組が自ら左右へ退く（段が止まらない）
          // 11/28 真田丸の一時間の持ち主（act bot --mobile 六本でこの段が20〜84秒・戦が七分を越す）：輪を広げるのを九十→四十五秒、自ら退くのを百五十→七十五秒に
          const reach = el > 45 ? 22 : 10;
          // 11/21 11:55 UTC クラウド 持ち主（K582）：act bot --mobile 391秒の倒れ＝この段で詰まった組を追って西の柵前 (-45,6) へ入り、
          //   塀の内の鉄砲・櫓に百二十秒削られ命十三まで落ちても段が進まず倒れた。本人が深手（三割五分未満）なら二十秒の後に山崎の下知で残りが退き、手当ての休みへ進む（敵は弱めない）
          const deep = el > 20 && player.hp < player.maxHp * 0.35;
          if ((el > 75 || deep) && acted && !C.selfT) {
            C.selfT = true;
            if (deep) rt.say('足軽', '傷が深い……前が見えん', 2.4);
            rt.say('山崎長徳', '後の手、左右へ分かれて下がれ！　道を空けよ！', 3);
            left.forEach((g, i) => { g.tidied = true; C.n++; withdraw(g, { x: (i % 2 ? -1 : 1) * 34, z: KW.wz(RETREAT0.z - 10) }); });
            return true;
          }
          if (nd < reach) {
            near.tidied = true; C.n++;
            const sd = C.n % 2 ? -1 : 1;
            withdraw(near, { x: sd * 34, z: KW.wz(RETREAT0.z - 10) });
            rt.say(nm(rt), ['道を空けよ！　手負いを後ろへ！', '左右へ分かれよ！　柵際は鉄砲で援けよ！', '下がれ、下がって組を立て直せ！'][(C.n - 1) % 3], 2.8);
          }
        }
        // 全滅・敗走で整理する組が消えても、陣で待つだけでは前線整理を果たさない。
        // 生存者がいなければ柵前へ確かめに行く。特定の組の生存は条件にしない。
        const s4hold = () => {
          if (!(K11S4HOLD && el < 90 && player.hp >= player.maxHp * 0.35)) return false;
          const sg = F.s4Sally;
          if (sg && !gone(sg)) {
            let live = 0, cx = 0, cz = 0, nearIn = false;
            for (const u of sg.units) {
              if (!u.alive || u.gone || u.dying || u.downed || u.woundOut || u.fleeing) continue;
              live++; cx += u.pos.x; cz += u.pos.z;
              if (!nearIn && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 150) nearIn = true;
            }
            if (live >= 2 && nearIn) {
              F.s4HoldT = rt.t; sg.npcTakeMult = 0.1;
              if (!C.holdSaid) { C.holdSaid = true; rt.say('山崎長徳', '道は空いた！　打って出た槍を柵へ追い返せ！', 2.8); }
              C.at = C.goal = F.s4Goal = { x: cx / live, z: cz / live }; rt.marker('dp', C.at, o.label, { h: 3 });
              return true;
            }
          }
          return false;
        };
        // 12/28 10:15 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 0952-2：④が七秒・討0 で閉じた＝整理する組が初めから無い時の
        //   『柵前へ着けば済』の道は下の k11s4hold を通らず、打って出た槍四人が本人の百十四m 内に立っていても閉じた）→ その道でも同じ待ちを掛ける（?k11s4nl=0 で前）
        if (!left.length && !C.n) {
          C.at = C.goal = C.front;
          rt.marker('dp', C.at, o.label, { h: 3 });
          rt.objProgress('dp', '真田丸の柵前へ進め');   // 11/21 クラウド k365-cloud-10（K472）：着けば段が進む。「確かめよ」は何も起きないので行き先だけ
          // 味方が全滅した時も、柵前の混雑で印の十歩内に入れないことがある。
          // 長く探した後は、柵前の二十二歩内から状況を確かめられる。
          // 誰も残らず柵前にも着けない時は、整理を果たしたことにせず次の攻めへ移る。
          if (el > 120) { C.timeout = true; rt.say('山崎長徳', '前の組が見えぬ！　残った者で備え直せ！', 3); return true; }
          if (K11S4NL && s4hold()) return false;
          // k11s4sc 二（act 1336：整理する組が無い回に、打って出た槍が湧く一・五秒より前の三秒目に柵前へ着いて④が閉じた＝討0）→ 槍が湧くまで（四秒まで）閉じない
          if (K11S4SC && !F.s4Sally && el < 4 && !/[?&]osk4sally=0/.test(globalThis.location?.search || '')) return false;
          return Math.hypot(p.x - C.at.x, p.z - C.at.z) < (el > 45 ? 22 : 10);
        }
        // 全滅・敗走した組は整理の対象に残さず、今の達成条件と同じ残り数を示す。
        const remaining = left.filter((g) => !g.tidied).length;
        rt.objProgress('dp', `整理した組 ${C.n}/${C.n + remaining}`);
        // 整理を終えた後の空待ちは置かず、最後の攻めの支度へ進む。
        // 12/28 08:00 UTC クラウド 真田丸の一時間の持ち主（k11s4lead の後も④が十三秒で閉じ、槍は二十六m・三十六m 先＝八本に五本が討0）：
        //   槍は共通の『目の前に湧かせない』（bhelp K1228）で九十〜百六十m 先に立ち歩いて来るので、整理を終えても、槍が二人以上立って本人の百五十m 内に居る間は段を閉じず、
        //   印をその槍へ移す（本人と槍が向かい合って歩く）。待つ間は味方の刃を一割だけ受ける（本人が斬る前に味方に削られて消えた）。
        //   九十秒か深手（三割五分未満）で前の通り閉じる。敵の数・強さ・刻・描く物は同じ。?k11s4hold=0 で前（紙 docs/specs/k11s4hold_1228.md）
        if (remaining === 0 && s4hold()) return false;
        return remaining === 0;
      },
      end(rt, C) { k11_sanadamaru.showNobu(rt); rt.unmark('dp'); if (C.timeout) rt.objFail('dp'); else rt.objDone('dp'); },
    };
  },

  // 信繁は丸の本陣に留まり、遠くの六文銭の大旗で所在を知らせる。
  showNobu(rt) {
    const F = rt.flags;
    if (F.nobuShown) return;
    const u = F.nobu.units.find((q) => q.name === '真田信繁');
    // 先に討たれた将を、後の指揮の場面で立っている者として知らせない。
    if (!u || !u.alive || u.gone || u.woundOut) return;
    F.nobuShown = true;
    const q = u.anchorPos || u.pos;
    const flag = nobori(rt.world, q.x + 0.8, q.z - 0.6, 'sanada', 4.8);
    rt.scene.add(flag);
    // 途中で立てた大旗も、和議後は塀・櫓と一緒に撤去する。
    F.maruObjs.push(flag);
    revealName(rt, '真田信繁');
    rt.say('足軽', '丸の奥に六文銭の大旗……真田左衛門佐の本陣じゃ', 3.6);
  },

  // ⑤ 最大の攻め：鉄砲の援け・槍・柵を破る組・予備を同時に入れる。柵を破ると、中の二の構えと打って出の罠
  assault(rt) {
    const F = rt.flags;
    F.step = 5;
    this.fenceStart(rt);
    const at = { x: 6, z: KW.wz(C.z + FENCE_R + 10) };
    // 12/23 06:30 UTC クラウド b_osaka 持ち主（台帳 05:35 の未「act bot の討ちが少ない」の⑤の分）：描かずの探り _osk_s5probe STEP=5 で、
    //   ④で西の口から打って出た槍（PC13・携帯10）が fixed のまま西の口 (-37,11) に据わり、⑤の柵打ちと罠の八十秒を一人も減らず四十m 先で立っていた
    //   （本人の回りは東の口の二、三人だけ）。本では打って出た槍は寄せ手の詰まりへ突っ込む物なので、⑤の入りで据えを解き、柵前の本人へ寄せる（数・強さは同じ・?osk5s4=0 で前）
    const s4 = F.s4Sally;
    if (s4 && K11S4ME) { s4.npcTakeMult = null; s4.focusMeRange = 14; }   // k11s4me：④の倍を⑤へ持ち越さない
    if (s4 && !gone(s4) && s4.count && !/[?&]osk5s4=0/.test(globalThis.location?.search || '')) {
      //   attack の据えの持ち場を移すだけでは塊が動かなかった（探り）ので、伊木の隊の回り（ikiRoute）と同じく駆け足の move で本人の八m 手前へ寄せてから掛かる
      s4.noRout = 12; rt.after(22, () => { s4.noRout = false; });
      chargeToPlayer(rt, s4, 21);
    }
    this.steps(rt, [
      this.bail5(this.breakStep(DP.hold({ at, dur: 30, r: 16, noRefill: true, obj: STAGES.k11_sanadamaru[4][0],
        waves: [
          // 20:20 UTC 持ち主（K564）：この十五人が出た時に携帯の本物の兵が二百八十六（描かずの流し）。東の口の兵も丸の内から出た物なので、予備から十人外す
          // 深手で八秒後に押し戻される場合も、東の口の兵が出て戦う間を残す。
          { t: 3, say: ['足軽', '東の口から真田の兵が出てきた！　柵を破る組を狙っておる！'], foes: () => (sallyFromReserve(rt, 10, 15), [{ name: '東の口の真田の兵', from: PORT(1), list: [uS(2), uA(8)], seek: 40, noRout: 18 },
            // 11/18 21:50 UTC クラウド 持ち主 act bot：柵を打つ間（約三十秒）本人の回りに斬り合う敵が一人も来ず、⑤の山場で討ち取り0の回があった
            //   → 同じ十五人のうち五人は、柵に取り付いた本人へ向かう（数は増やさない）
            { name: '東の口の真田の兵', from: PORT(1), off: { x: -4, z: 2 }, list: [uA(5)], seek: 40, dmg: 0.4, hunt: true, noRout: 4 }]) },
          { t: 20, say: ['山崎長徳', '横の櫓からも撃ってくる！　竹束の陰に入れ！　込め直す間に寄せよ！'], foes: () => { F.volT = rt.t + 1; return []; } },
        ] }), F.target, false), 8),
      // 罠：柵が開いて殺到した所へ、中の二の構えの鉄砲と、六文銭の旗の下から打って出た槍。持ちこたえる
      // 11/18 クラウドし act bot：8分で本人の討ち取り7・総攻めの段は1（打って出の兵が味方の大勢に先に当たり、本人へ届く前に引いた）。
      // 大助の隊も本人を狙い、受ける間を長くして、口の内から槍の二番手を出す
      // K582 11/21 クラウド 持ち主 act bot（455秒で倒れた）：命が二十五を割ったまま持ちこたえる段で四十秒撃たれ続けた。
      //   ③の bail3 と同じく、打って出を十二秒受けた後に深手なら押し戻されて崩れの段へ（史実も寄せ手は押し戻された。敵は弱めない）
      this.bail5(this.holdStep(DP.hold({ at: { x: 8, z: KW.wz(C.z + FENCE_R + 14) }, dur: 44, r: 14, noRefill: true, needHand: true, obj: K1211T ? '打って出た大助の隊を押し返せ' : '持ちこたえろ',   // kaito 12/11 18：相手の分からない「持ちこたえろ」
        waves: [
          // 12/05 11:15 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 五本の二秒ごとの記録）：打って出の大助・伊木の隊（十八〜二十人）が着く刻、
          //   本人は持ち場 (8,20) に一人で、先手と二の手は十二m 前の破れ口（罠で殺到させた所）に固まっていた → 本人の八m 内に味方が居ず、
          //   命が満ちていても一人で二十人を受ける形になって列の後ろを探して東の麓へ退き、⑤の山場の討ち取り 0〜1（五本に四本）。
          //   打って出の合図の前に、先手と二の手を本人の左右（持ち場の線）へ引かせ、横一列で受ける（数・強さは同じ。?k11line=0 で前）
          { t: 3, foes: () => { if (/[?&]k11line=0/.test(globalThis.location?.search || '')) return [];
            const F2 = rt.flags; let k = 0;
            for (const g of [F2.yam, F2.second]) if (!gone(g)) { g.anchor = { x: 8 + (k++ ? 7 : -7), z: KW.wz(C.z + FENCE_R + 13) }; g.order = 'hold'; g.formation = 'line'; g.facing = Math.PI; g.width = 12; }
            F2.s5Line = true;
            return []; } },
          // 12/05 14:55 UTC クラウド 真田丸の一時間の持ち主（14:25 の試しの次の手）：⑤の罠の頃、先手は一〜三人・二の手は二〜八人しか残らず、
          //   本人の八m 内の味方が0〜8人で、打って出の大助の隊（二十人）を一人で受けて退き、⑤の討ち取り 0・0・0（act bot --mobile 三本）。
          //   → 打って出の合図の七秒前に、竹束の陣から前田の新手（上限の空きの内・八〜十四人）を駆け込ませ、本人の一歩前に並べて一緒に受ける
          //   （十六m 後ろから走らせる・一度きり＝K712 の同じ所で埋め続けるループにしない。敵の数・強さは同じ。?k11s5aid=0 で前）
          { t: 1, foes: () => { if (/[?&]k11s5aid=0/.test(globalThis.location?.search || '')) return [];
            const F2 = rt.flags, P5 = rt.player?.u;
            if (!P5 || !P5.alive || !gone(F2.s5Aid)) return [];
            if (isTouch) roomFar(rt, 14);
            let live5 = 0; for (const u of rt.army.units) if (u.alive && !(u.isStruct && !isTouch) && !u.gone) live5++;
            const room5 = Math.min(14, (rt.def.realCap ?? 250) + (isTouch ? 0 : 20) - live5);
            if (room5 < 6) return [];
            const from5 = { x: P5.pos.x, z: Math.min(P5.pos.z + 16, KW.wz(RETREAT0.z - 20)) };
            F2.s5Aid = allyGroup(rt, { faction: 'tokugawa', name: '前田の新手', anchor: from5, facing: Math.PI, width: 8, aggro: 12, seekRange: 22, noRout: true, formation: 'line' },
              dress([uS(2), uA(room5 - 2)], MAEDA));
            // 12/23 22:55 UTC クラウド 真田丸の一時間の持ち主（_k11_s5probe 描かず・携帯）：前田の新手が本人の十六m 後ろでなく、共通の隠し（spawn_hide）で
            //   竹束の陣の奥 (-39,150) へ移され、本人まで百四十m を歩いて⑤の四十四秒の内に着かなかった（並んで受ける手が効かない）。
            //   本人の後ろ（カメラの後ろ）に組むので隠しに掛けない（popOk・?k11aidpop=0 で前）
            if (!/[?&]k11aidpop=0/.test(globalThis.location?.search || '')) F2.s5Aid.popOk = true;
            F2.s5Aid.order = 'move'; F2.s5Aid.dest = { x: P5.pos.x, z: Math.max(P5.pos.z - 2, C.z + FENCE_R + 3) }; F2.s5Aid.anchor = F2.s5Aid.dest; F2.s5Aid.defMult = 2.2;
            rt.say('山崎長徳', '竹束の陣から新手が来たぞ！　並んで受けよ！', 2.8);
            return []; } },
          // 二の構えの斉射（破口から2.4秒）と打って出の合図（同7.4秒）の後に出る。
          { t: 8, say: ['足軽', '六文銭の旗！　真田が丸から打って出た！'], foes: () => (sallyFromReserve(rt, 14, 24), [{ name: '真田大助の隊', from: PORT(1), list: [{ type: 'busho', n: 1, o: { name: '真田大助', mustLive: true, horse: true, hat: 'kabuto_sanada', haori: 0x7a1a12 } }, { type: 'cavalry', n: 6 }, uS(5), uA(9), uG(2)], noRout: 50, seek: 130, dmg: 0.4, hunt: true }]) },
          { t: 11, say: ['足軽', '西の口からも！　伊木遠雄の隊じゃ！'], foes: () => (sallyFromReserve(rt, 10, 17), IKI_ON && rt.after(0.2, () => ikiRoute(rt)), [{ name: '伊木遠雄の隊', from: IKI_ON ? polar(-GATE, FENCE_R + 8) : PORT(-1), off: { x: -10, z: 0 }, list: [{ type: 'busho', n: 1, o: { name: '伊木遠雄', mustLive: true, horse: true, hat: 'kabuto_m' } }, { type: 'cavalry', n: 4 }, uS(4), uA(8)], noRout: 40, seek: 130, dmg: 0.4, hunt: true }]) },
          { t: 24, say: ['足軽', '東の口から槍がまだ出てくる！　こっちへ来るぞ！'], foes: () => (sallyFromReserve(rt, 12, 12), [{ name: '真田の槍の二番手', from: PORT(1), off: { x: 6, z: 0 }, list: [uS(3), uA(9)], noRout: 30, seek: 130, dmg: 0.4, hunt: true }]) },
          { t: 40, say: ['山崎長徳', '押し戻される……！　ここまで来たのに！'], foes: () => { F.volT = rt.t + 0.5; return []; } },
        ] }), 50), 18, 50),   // 深手でも大助と伊木の打って出を見てから押し戻される。命の下限と退きの条件はそのまま。
    ], (rt2) => this.collapse(rt2));
  },

  // 最大の攻めの始まり：柵を破る組・先手・二の手が同時に。井伊・松平も寄せ、城内の爆発で殺到する
  fenceStart(rt) {
    const F = rt.flags;
    F.fenceT = rt.t;
    setWarStage(1);
    this.openFire(rt);
    if (!F.rams.some((g) => !gone(g))) this.newRam(rt, F.target);
    // 先手と二の手は柵の前に横一列に並び、前の者が詰まって後ろから押される形に（九4）。鉄砲は塀を撃って援ける
    for (const g of [F.yam, F.second]) if (!gone(g)) { g.formation = 'line'; g.facing = Math.PI; g.width = 22; g.fire = true; }
    rt.say('山崎長徳', '今度こそじゃ！　鉄砲、放て！　柵を破る組、かかれっ！', 3.4);
    // 井伊・越前松平は前田の抜け駆けと見て、遅れまいと爆発より前に寄せ始めた（専門家の目 11/6）
    rt.after(6, () => {
      if (F.ending || F.blasted || F.step !== 5) return;
      F.surge.forEach((g, i) => { if (gone(g)) return; g.fixed = false; g.order = 'move'; g.dest = polar(-1.2 - i * 0.35, FENCE_R + 26); g.anchor = g.dest; });
      rt.say('足軽', '西の井伊と越前の勢も寄せてくる！', 3);
    });
    rt.after(18, () => { if (F.step === 5) this.blast(rt); });
    // 寄り道で先に破った柵はそのまま。二の構えと打って出は最大の攻めにそろえる。
    if (!F.target.alive) this.trap(rt);
  },

  // 塀・櫓・堀の内の鉄砲が撃ち始める（一度だけ）
  openFire(rt) {
    const F = rt.flags;
    if (F.fireOn) return;
    F.fireOn = true; F.fireT = rt.t; F.ak0 = F.ak || 0;
    // 引きつけてから：寄せが近づいて撃ち始めた時は、すぐに一斉射
    F.volT = rt.t + (F.holdFire ? 0.6 : 5);
    for (const g of F.fireGroups) g.fire = true;
    if (!F.holdFire) rt.say('塀の上の声', '寄せ手が近いぞ、放て！', 3);
  },

  // 城の中で火薬が爆ぜる → 内応の合図と思い込んだ井伊・松平が堀へ殺到（必ず）
  blast(rt) {
    const F = rt.flags;
    if (F.blasted || F.ending) return;
    F.blasted = true;
    sfx('thunder', 1); sfx('volley', 0.7);
    // 爆ぜたのは丸の西、惣構の八丁目口（石川康勝の持ち口の火薬。『山口休庵咄』）
    for (let i = 0; i < 8; i++) rt.army.smoke(HACHI.x + (Math.random() - 0.5) * 24, rt.world.heightAt(HACHI.x, HACHI.z) + 6 + Math.random() * 8, HACHI.z + (Math.random() - 0.5) * 10, 0, 1);
    if (rt.world.addFire) rt.world.addFire(HACHI.x, HACHI.z - 4, { h: 10 });
    rt.say('足軽', '西の惣構で火が上がった！　内応じゃ、裏切りの合図じゃ！', 3.5);
    rt.after(3.5, () => rt.say('井伊直孝', '遅れるな！　赤備え、堀へかかれ！', 3));
    rt.after(7, () => rt.say('松平忠直', '越前勢、井伊に先を越させるな！', 3));
    F.surge.forEach((g, i) => { if (gone(g)) return; g.fixed = false; g.aggro = 6; g.order = 'move'; g.dest = polar(-1.1 - i * 0.35, FENCE_R + 3); g.anchor = g.dest; });
    // K442：丸の前の野に立っていた寄せの塊（fujin_layout の smF・stay）も堀へ殺到し、柵を乗り越えて空堀の底に落ちて詰まる（上の tick で柵を越す）。
    //   行き先は空堀の底（STEP2.r0+0.8 の底の柵の外）。正面の破る柵の前（角 ±0.2）は本人と柵を破る組の場所なので空ける
    F.moatAt = rt.t; F.moatGs = rt.army.groups.filter((g) => g._fjR && /^smF/.test(g._fjR.key || '') && !gone(g));
    // 12/05 クラウドわ（kaito の手本の空撮 sanadamaru_tehon.jpg「堀へ寄せ手が雪崩れ込む」）：携帯は smF の塊が本人から八十m より遠く、上限が埋まっていて一度も立たず、
    //   爆発の後に堀へ落ちる寄せ手が0人だった（描かずの数え 325〜375秒 堀の中の徳川方 0〜3）。smF が二十四人に満たない時は、もう立っている徳川方の布陣の塊
    //   （前田の本隊・井伊・越前・浅野・篠山の東の後備えなど。丸に近い順）を代わりに堀へ駆け込ませる。兵は足さない（上限と重さは同じ）。?k11moat=0 で前
    if (!/[?&]k11moat=0/.test(globalThis.location?.search || '')) {
      const cnt = (g) => g.units.filter((u) => u.alive && !u.gone).length;
      let tot = F.moatGs.reduce((s, g) => s + cnt(g), 0);
      if (tot < 24) {
        const more = rt.army.groups.filter((g) => g._fjR && g._fjR.side === 0 && !/^smF/.test(g._fjR.key || '') && !gone(g) && !g.routed && cnt(g) >= 2 && Math.hypot(g._fjR.x - C.x, g._fjR.z - C.z) < 170)
          .sort((p, q) => Math.hypot(p._fjR.x - C.x, p._fjR.z - C.z) - Math.hypot(q._fjR.x - C.x, q._fjR.z - C.z));
        for (const g of more) { if (tot >= 48) break; F.moatGs.push(g); tot += cnt(g); }
      }
    }
    { const L = F.moatGs.filter((g) => g._fjR.x < 0), R = F.moatGs.filter((g) => g._fjR.x >= 0); F._moatSide = new Map(); for (const s of [L, R]) s.forEach((g, j) => F._moatSide.set(g, [j, s.length])); }
    F.moatGs.forEach((g) => { const [j, m] = F._moatSide.get(g), a = (g._fjR.x < 0 ? -1 : 1) * (0.3 + (m > 1 ? j / (m - 1) : 0.5) * 1.3);
      g.fixed = false; g.aggro = 0; g.order = 'move'; g.dest = polar(a, (STEP2.r0 + 0.8 + STEP2.r1) / 2 + 0.4); g.anchor = g.dest; g.keepMoveOrder = true; });
    // 行き先は柵の外の際（MOAT.r1+2 は柵の線の内で着けず、井伊が (-43,-18)・越前が (-45,-35) で柵に張り付き重なっていた。11/11 クラウドか）
  },

  // 一斉射撃（塀と櫓の鉄砲が揃えて放つ）。big：柵を破った直後の二の構えの近い一斉射（前列が一気に倒れる）
  volley(rt, big = false) {
    const F = rt.flags;
    // 生きた鉄砲衆だけが放つ（撃ち手がいなければ傷を出さない）
    let shooter = null;
    for (const g of [F.wallG, ...F.perch, F.inner]) {
      if (!g) continue;
      shooter = g.units.find(canShoot);
      if (shooter) break;
    }
    if (!shooter) shooter = F.towerU.find(canShoot);
    if (!shooter) return;
    F.shot++;
    sfx('volley', big ? 1.2 : 0.9);
    // K485（kaito 11/20「塀の上の鉄砲と弓の全員が撃つ（一斉射）」）：的を持たずに立つ塀・櫓・二の構えの撃ち手に、届いて見える近い寄せ手を渡し、
    //   弓の組は同じ一瞬に番えて放つ（鉄砲は込め終えた者から揃って放つ共通の一斉射のまま）。煙だけで撃たない者を残さない
    //   渡す的は本人以外（11/21 act bot：渡した的に本人が入り、④で塀と櫓の鉄砲に撃ち倒された）
    // 12/12 15時 クラウド 真田丸の一時間の持ち主（全アカウント最優先・引っかかり）：_f19_hikkakari（描かず・iPhone 横の真似・静かな箱）で 86.2秒の一コマ 51ms＝
    //   この一斉射の的渡し（撃ち手ごとに nearestEnemy と hiddenBehind）が一コマで 31ms。的を渡す撃ち手は同じ・同じ順のまま、今のコマは八人、
    //   残りを一コマ八人ずつ後のコマへ回す（〇・〇五秒おき・一斉射の煙と傷は今のコマのまま）。?k1212vq=0 で前
    { const A = rt.army, need = [], VQ = !/[?&]k1212vq=0/.test(globalThis.location?.search || '');
      for (const g of [...F.fireGroups, F.inner]) {
        if (!g || !g.count) continue;
        g.fire = true;
        if (g.units.some((u) => u.type === 'bow')) g.bowT = A.time;
        for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.fleeing && (u.type === 'gun' || u.type === 'bow') && !(u.target && u.target.alive && !u.target.isStruct)) need.push(u);
      }
      const aim = (u) => {
        if (!u.alive || u.gone || u.dying || u.fleeing || (u.target && u.target.alive && !u.target.isStruct)) return;
        const e = A.nearestEnemy(u, Math.min(u.range || 60, 80), (q) => !q.isPlayer && !q.isStruct && !q.noTarget && !q.civ && !q.fleeing && !q.woundOut && Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) > 4 && !A.hiddenBehind(u, q));
        if (e) u.target = e;
      };
      // 12/12 23時 クラウド k11 持ち主：八人ずつでも 160.7秒 一コマ 42ms（この的渡し 22ms・_f19_hikkakari SEED=1）→ 携帯は一コマ四人ずつ（〇・〇五秒おき・撃ち手と順は同じ）。?k11vq4=0 で八人
      const per = VQ && rt.after ? (isTouch && !/[?&]k11vq4=0/.test(globalThis.location?.search || '') ? 4 : 8) : need.length;
      for (let k = 0; k < need.length; k += per) {
        const part = need.slice(k, k + per);
        if (!k) part.forEach(aim); else rt.after(0.05 * (k / per), () => { if (!F.ending) part.forEach(aim); });
      } }
    for (let i = 0; i < 10; i++) {
      const a = -1.2 + i * 0.27, q = polar(a, WALL_R + 0.5);
      rt.army.smoke(q.x, rt.world.heightAt(q.x, q.z) + (i % 2 ? 3.5 : 1.6), q.z, Math.sin(a), Math.cos(a));   // 二階造りの塀：上下二段の狭間から
    }
    if (big) for (let i = 0; i < 12; i++) { const a = -0.45 + i * 0.08, q = polar(a, STEP1.r0 + 1.4); rt.army.smoke(q.x, rt.world.heightAt(q.x, q.z) + 1.5, q.z, Math.sin(a), Math.cos(a)); }
    if (F.blasted) for (const x of [-34, -60, -88, -116]) rt.army.smoke(x, rt.world.heightAt(x, -98) + 2.4, -98, 0.2, 1);
    for (let i = 0; i < 6; i++) {
      const a = (i < 3 ? -1.6 : 1.6) + (i % 3 - 1) * 0.22, q = polar(a, WALL_R + 0.5);   // 横の塀の横矢
      rt.army.smoke(q.x, rt.world.heightAt(q.x, q.z) + 1.6, q.z, Math.sin(a), Math.cos(a));
    }
    rt.army.play('gun', polar(0, WALL_R), big ? 2 : 1.5);
    for (const a2 of [-0.5, 0, 0.5]) { const q = polar(a2, FENCE_R - 2); try { lethalNearMiss(rt.army, q.x, q.z, 1, 'volley', 9); } catch (e) { /* 無くても一斉射は撃つ */ } }
    let fell = 0;
    const cap = big ? 18 : 10;
    // 毎射先頭から選ぶと、先に作られた本人の組・先手ばかりが損耗する。
    // 候補を回り始める位置だけ替え、被害の上限・確率・竹束の防御は保つ。
    const units = rt.army.units, first = Math.floor(Math.random() * units.length);
    for (let i = 0; i < units.length && fell < cap; i++) {
      const u = units[(first + i) % units.length];
      // 搬送済みの者や救援を待つ者の古い座標へ、筋書きの斉射を重ねない。
      if (!u.alive || u.gone || u.dying || u.downed || u.woundOut || u.evacuatedWound || u.noTarget || u.isStruct || u.team !== 0 || u.isPlayer || u.invuln || fell >= cap) continue;
      const ru = rOf(u.pos.x, u.pos.z);
      if (ru < FENCE_R + (big ? 14 : 10) && Math.abs(angOf(u.pos.x, u.pos.z)) < SPAN && Math.random() < (big ? 0.8 : ru < FENCE_R ? 0.7 : 0.35)) { rt.army.damage(u, u.maxHp * 0.9, shooter, { kind: 'gun', pierce: true }); fell++; }
    }
    const p = rt.player.u;
    const rp = rOf(p.pos.x, p.pos.z);
    // 柵の組の竹束の陰（三歩の内）に入れば弾はほとんど当たらない（十二3）
    const cover = F.rams.some((g) => g.units.some((u) => u.alive && !u.gone && !u.dying && !u.downed && !u.evacuatedWound && u.tatake && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 3 && rOf(u.pos.x, u.pos.z) < rp + 0.5));
    // 一斉射だけで討たれはしない（命を二割は残す）
    // 11/19 クラウド 持ち主 act bot（7分で6人・⑤の打って出の百秒で討ち取り2）：打って出の後も塀の斉射が本人の命を半ば未満へ削り、
    //   本人を狙う打って出の組の狙いが解けて斬り合いが消えていた。真田の兵と組み合う本人（六歩内に打って出の兵）へは、塀は味方撃ちを恐れて撃ち込まない
    //   （味方の寄せ手への斉射はそのまま。ほめた物 K266「撃ってくる所」は崩さない）
    const melee = F.sortieT && rt.army.units.some((u) => u.alive && u.team === 1 && !u.isStruct && !u.dying && u.type !== 'gun' && rOf(u.pos.x, u.pos.z) > WALL_R + 2 && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 6);
    const vd = melee ? 0 : Math.min(p.maxHp * (rp < FENCE_R ? 0.24 : 0.16), p.hp - p.maxHp * 0.2);
    if (p.alive && !p.invuln && vd > 0 && p.hp > p.maxHp * 0.3 && rp < FENCE_R + 6 && Math.abs(angOf(p.pos.x, p.pos.z)) < (big ? SPAN : 0.7) && Math.random() < (cover ? 0.12 : rp < FENCE_R ? 0.7 : 0.4)) rt.army.damage(p, vd, shooter, { kind: 'gun' });
    if (F.blasted) for (const g of F.surge) if (!gone(g)) g.morale -= 12;
    if (F.shot === 1) rt.say('塀の上の声', '今じゃ、放て！', 2.4);
    else if (F.shot === 2) rt.say('足軽', '前の者が……馬も倒れた！　身を低くせよ！', 3);
    else if (F.shot === 4) rt.say('足軽', '空堀で足が止まる……固まった所を撃たれる！', 3.2);
  },

  // 柵が破れた → 罠（必ず）：中の二の構えが立ち上がり近い一斉射、続いて真田が打って出る
  trap(rt) {
    const F = rt.flags;
    if (F.trapped || F.ending || F.step !== 5) return;
    F.trapped = true; F.trapT = rt.t;
    rt.say('足軽', '柵が開いた！　中が見える……入れるぞ！', 2.6);
    // 後の手も破れ口へ殺到する
    for (const g of [...(F.waves || []), F.yam, F.second]) if (!gone(g)) { g.anchor = polar((Math.random() - 0.5) * 0.2, FENCE_R + 2); g.order = 'hold'; }
    rt.after(2.4, () => {
      if (F.ending) return;
      // 二の構え：空堀の上の段で伏せていた鉄砲衆（外からは見えなかった。「まだこんなにいたのか」）
      const n = 16;   // K362：liveN の数え違い（戦全体を数え余りがいつも0）で、二の構えの鉄砲衆が一度も出ていなかった
      // 空きが一人なら鉄砲を一人。空きが無くても塀の鉄砲で斉射し、打って出まで進める。
      if (n) {
        const q = polar(0, STEP1.r0 + 1.2);
        const list = n > 1 ? [uS(1), uG(n - 1)] : [uG(1)];
        const g = enemyGroup(rt, { faction: 'toyotomi', name: '二の構えの鉄砲衆', anchor: q, fixed: true, facing: 0, width: 14, spacing: 1.2, aggro: 0, noRout: true }, dress(list, SANADA));
        g.stay = true; g.fire = true; g.dmgMult = 0.4;
        for (const u of g.units) if (u.type === 'gun') u.dmg *= 0.4;
        F.inner = g; F.fireGroups.push(g);
      }
      rt.say('塀の上の声', '二の構え、立て！　放てっ！', 2.4);
      this.volley(rt, true);
      F.volT = rt.t + 6;
      rt.after(3, () => rt.say('足軽', '罠じゃ……！　中にまだこんなに鉄砲が！', 3));
      rt.after(5, () => this.sortie(rt));
    });
  },

  // 真田の打って出（必ず）。外へ出るのはこの時が初めて
  sortie(rt) {
    const F = rt.flags;
    F.sortieT = rt.t;
    setWarStage(2);   // 真田が打って出る：低音と太鼓が前へ
    rt.unmark('fence');
    revealName(rt, '真田大助'); revealName(rt, '伊木遠雄');
    sfx('taiko', 1); sfx('horagai', 0.7);
    for (const g of F.rams) if (!gone(g)) withdraw(g, { x: 18, z: KW.wz(RETREAT0.z + 14) });
    for (let i = 0; i < 10; i++) rt.world.addCarrion(C.x + (Math.random() - 0.5) * 70, C.z + MOAT.r1 + Math.random() * 10);
  },

  // ⑥ 徳川の崩れ：使番「攻撃中止！」で任務が攻略から撤収へ。一斉に下がるので退き道が詰まる
  collapse(rt) {
    const F = rt.flags;
    F.step = 6; F.retreatOrder = true;
    recallSquad(rt);
    for (const g of rt.army.groups) if (g.focus === rt.player.u) g.focus = null;
    // 打って出の退却予約だけに頼らず、攻撃中止でも破城隊の
    // 古い柵への攻撃を解き、途中から再開した時も陣へ戻す。
    F.breaking = false;
    rt.unmark('fence');
    for (const g of F.rams || []) if (!gone(g)) {
      g.assault = null; g.fire = false;
      withdraw(g, { x: RETREAT.x + 12, z: KW.wz(RETREAT0.z + 14) });
    }
    // 攻撃中止で寄せ手が退く間、塀と櫓の鉄砲は追い撃ちを控える（退き道で一方的に削られ続けない）。
    for (const u of [...(F.wallG ? F.wallG.units : []), ...(F.towerU || [])]) if (u.group) u.group.fire = false;
    // 11/18 クラウドす：罠の二の構え（F.inner）だけ撃ち続け、麓へ退いた後に柵前へ戻った本人が撃たれて倒れた（580秒）。塀と同じく控える
    if (!gone(F.inner)) F.inner.fire = false;
    rt.say('使番', '攻撃中止！　大御所様の下知、力攻めはやめよ、寄せ手は引き揚げよ！', 4);
    rt.after(4.4, () => rt.say('山崎長徳', '攻撃中止だ！　負傷者を運べ！', 3));
    // 後の手と西の寄せ手も撃ち方をやめる。移動だけ替えると、弓・鉄砲は射程内の敵を狙って柵前に残る。
    for (const g of F.surge || []) if (!gone(g)) { g.fire = false; withdraw(g, { x: g.anchor.x, z: KW.wz(RETREAT0.z + 20) }); }
    [...(F.waves || []), ...(F.jam || [])].forEach((g, i) => { if (!gone(g)) { g.fire = false; withdraw(g, { x: RETREAT.x - 24 + (i % 4) * 16, z: KW.wz(RETREAT0.z + 14) }); } });
    for (const g of [F.yam, F.second]) if (!gone(g)) { g.fire = false; withdraw(g, { x: RALLY.x + (g === F.yam ? -8 : 8), z: KW.wz(RALLY0.z + 6) }); }
    if (!gone(F.s5Aid)) withdraw(F.s5Aid, { x: RALLY.x, z: KW.wz(RALLY0.z + 10) });   // 12/05 14:55 UTC：⑤の前田の新手も麓へ一緒に退く
    // k11s6back（12/27 12:30 UTC クラウド 真田丸の一時間の持ち主・act bot --mobile 1211 の ★「行き先があるのに20秒動かない兵」651秒
    //   西の口から打って出た槍の一人が塀の内 (6,-18) で、麓へ退く本人 (45,8) を attack のまま追い、塀に塞がれて立っていた）：
    //   攻撃中止で寄せ手が退く時、③④の打って出の槍の残りは西の口の外（出た所）へ引き揚げる（本の通り打って出は丸へ戻る。数・強さ・描く物は同じ・消さない・?k11s6back=0 で前・紙 docs/specs/k11s6back_1227.md）
    if (!/[?&]k11s6back=0\b/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) if (g.team === 1 && !gone(g) && g.name === '西の口から打って出た槍') { withdraw(g, polar(-GATE, FENCE_R - 3)); g.noRout = false; }
    this.steps(rt, [
      // 11/18 クラウド 持ち主 act bot（676秒）：麓の印の 9〜11m で退く味方に詰まって止まり、着いた判定に届かず 165 秒この札のままだった。竹束の陣と同じく 11m で着いたとする
      this.k1497s6(this.minEl(DP.move({ to: RALLY, label: '篠山の北の麓', r: 11, max: 160, obj: STAGES.k11_sanadamaru[5][0], noCheck: k11nc(rt),
        say: [['足軽', '下がれ、下がれっ！　後ろが詰まって退けぬ！', 3]] }), 15, '篠山の北の麓', 11)),
    ], (rt2) => this.withdraw(rt2));
  },

  // ⑦ 撤収戦：取り残された味方を救い（全員を救おうとすると危ない）、竹束の陣まで退く。真田は鉄砲と小さな追い討ちで押すだけ
  withdraw(rt) {
    const F = rt.flags;
    F.step = 7; F.backT = rt.t;
    recallSquad(rt);
    setWarStage(0);
    // 麓で殿を務めた先手と二の手も、最後は竹束の陣へ戻す。
    for (const g of [F.yam, F.second, F.flankAid, ...(F.oldAids || [])]) if (!gone(g)) withdraw(g, { x: RETREAT.x + (g === F.yam ? -8 : g === F.second ? 8 : 0), z: KW.wz(RETREAT0.z + 6) });   // 前田の手の新手（段3）も戻す
    rt.say('山崎長徳', '柵の前にまだ味方が残っておる！　救える者は救え。じゃが深入りはするな', 4);
    // 11/18 クラウド kaito2（iMac n-kwatch の検品「退く段（450秒）は味方が疎ら」）：退く先の竹束の陣に、退く者を受け止める前田の備（槍・鉄砲・幟）を立てる。
    //   本人が南へ退く間、行き先に塊と幟が見える。上限（realCap）に空きが無ければ立てない
    if (isTouch) sallyHome(rt);   // 11/28 21:15 UTC 持ち主（K564）：丸へ引いた打って出の遠い者を先に外す
    // 11/29 09:10 UTC 持ち主（K564）：五秒ごとの数えで⑦の山 279（竹束の陣の備十六・取り残された組十二・追い討ちが続けて立つ）→ 立てる分だけ先に遠い名無しの味方を外す
    if (isTouch) roomFar(rt, 23);
    if (!F.campGuard) {
      let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
      if (live + 16 <= (rt.def.realCap ?? 250) + (isTouch ? 0 : 20)) {   // 携帯では退きの備も兵の上限内に収める
        F.campGuard = allyGroup(rt, { faction: 'tokugawa', name: '竹束の陣の前田の備', fixed: true, anchor: { x: RETREAT.x, z: KW.wz(RETREAT0.z - 10) }, facing: Math.PI, width: 12, aggro: 6, seekRange: 10, noRout: true, order: 'hold', formation: 'line' },
          dress([uS(2), { type: 'ashigaru', n: 11, o: { flagScale: 1 } }, uG(3)], MAEDA));
        F.campGuard.fire = true;
      }
    }
    // 12/12 クラウド b_osaka 持ち主（全アカウント最優先の引っかかり）：描かずの iPhone の見なし（_f19・400秒）で、この下知の一コマに
    //   竹束の陣の備十六・取り残された組二つ・追い討ちの鉄砲八・追い討ちの槍六の四十人余りを作り、そのコマが 52ms（50ms 超）。
    //   備は今のコマ、残りは同じ順で一つずつ後のコマへ回す（〇・一秒おき。数・並び・置き場・台詞は同じ）。?k1212sdw=0 で前
    const WD1 = !/[?&]k1212sdw=0\b/.test(globalThis.location?.search || '');
    const later = (k, fn) => { if (!WD1) return fn(); rt.after(0.1 * k, () => { if (!F.ending) fn(); }); };
    F.stranded = (F.stranded || []).filter((g) => !gone(g));
    let sk = 0;
    for (const [a, r, nmx] of [[-0.42, FENCE_R + 10, '取り残された前田の組'], [0.48, FENCE_R + 12, '取り残された本多の組']]) {
      if (F.stranded.length + sk >= 2) break;   // K362：同じ数え違いで取り残された組が出ていなかった
      sk++; later(sk, () => {
      const q = polar(a, r);
      const g = allyGroup(rt, { faction: 'tokugawa', name: nmx, anchor: q, facing: Math.PI, width: 4, aggro: 6, noRout: true }, dress([uS(1), uA(5)], MAEDA));
      for (const u of g.units) u.hp = u.maxHp * 0.5;
      F.stranded.push(g);
      });
    }
    rt.after(9, () => { if (F.step === 7 && !F.ending) rt.say('足軽', '真田の鉄砲がまだ撃ってくる……槍は柵から遠くへは追うて来ぬ', 3); });
    // K355（11/17 クラウド k365-26）：絵で見る雑兵の本（大坂冬の陣図屏風：陣の中で商人が餅や煙草を売り、値は高い）を自分の言葉で
    rt.after(16, () => { if (F.step === 7 && !F.ending) rt.say('足軽', '竹束の陣の裏に餅売りが来ておった。京の倍の値じゃが……生きて戻らねば食えぬ', 3.4); });
    // K494 名場面：寄せ手が内応の合図と思った西の火は、城の中の石川康勝の持ち口で火薬が誤って爆ぜたもの。内応を約した南条元忠はその前に露見して討たれていた（『山口休庵咄』・通説。断定しない）
    rt.after(23, () => { if (F.step === 7 && !F.ending) rt.say('足軽', '西の火は内応ではなかったそうじゃ。城の中で火薬が誤って爆ぜただけと……', 3.6); });
    rt.after(27, () => { if (F.step === 7 && !F.ending) rt.say('山崎長徳', '内通を約した南条は、とうに城方に知れて腹を切らされておったと聞く。わしらは空の合図に乗せられたのよ', 4.2); });
    const pr = 8;   // K362：同じ数え違いで追い討ちの鉄砲が出ていなかった
    if (pr >= 4) later(3, () => {
      const q = PORT(1);
      const g = enemyGroup(rt, { faction: 'toyotomi', name: '追い討ちの真田の鉄砲', anchor: q, facing: 0, width: 6, aggro: 8, noRout: true, order: 'attack', seekRange: 40 }, dress([uS(1), uG(pr - 1)], SANADA));
      g.fire = true; g.dmgMult = 0.4; g.sortie = true;
    });
    // 11/19 クラウド 持ち主 act bot 三回：退く段（七十秒余り）は本人の刃の届く敵が三回とも0（指示書の「追い討ちの槍が背中に迫り、振り向いて払う」が無かった）。
    //   東の口から追い討ちの騎馬と槍（侍1・騎馬3・足軽2）が本人の背へ寄せる。柵から四十歩より先と、退きの下知から二十秒で丸へ引く（下の砦を守る AI のまま）
    if (!F.chaser) later(4, () => {
      if (F.chaser) return;
      if (isTouch) { sallyHome(rt); roomFar(rt, 1); }   // 11/29 09:10 UTC 持ち主（K564）：追い討ちの六人の前にも空ける（⑦の山）
      let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
      if (live + 6 <= (rt.def.realCap ?? 250) + 52) {   // 11/19 03:50 UTC 持ち主：本人が篠山の北の麓から退く回は +34 でも立たず（POSLOG で段7 に追いが無い）。六人だけなので上限より五十二まで   // 竹束の陣の備（十六人・上限より二十まで）の後に立てるので、その分を許す（11/19 持ち主：+26 では live270 で立たず段7の刃0の回があった。攻めの兵は十秒で四十減る）
        // 11/19 01:50 UTC 持ち主：柵の東の外（本人から四十五歩）に出すと、南へ退く本人が十二秒で陣に着き騎馬でも追い付かなかった（段7 の刃の内0）
        //   → 丸から本人を通る線の上、本人の十八歩後ろ（柵の六歩外より内へは入れない）に出し、背へ寄せる
        const pp = rt.player?.u?.pos || polar(0.55, FENCE_R + 8);
        const pa = angOf(pp.x, pp.z), pr0 = Math.max(FENCE_R + 6, rOf(pp.x, pp.z) - 18);
        let ca = polar(pa, pr0); if (K1211SA && inViewSpot(rt, ca.x, ca.z, 6)) ca = PORT(1);
        F.chaser = enemyGroup(rt, { faction: 'toyotomi', name: '追い討ちの真田の槍', anchor: ca, facing: 0, width: 3, aggro: 10, order: 'attack', seekRange: 30 }, dress([uS(1), { type: 'cavalry', n: 3 }, uA(2)], SANADA));   // 歩みの槍だけでは南へ退く本人に追い付けず、三回とも刃が届かなかった → 騎馬三騎を先に
        F.chaser.dmgMult = 0.4; F.chaser.sortie = true;
        // 11/19 04:15 持ち主：寄せた騎馬が退く味方の鉄砲と槍に三秒で討たれ、本人へ届かなかった → 追いの二十八秒は本人でない者からの傷を三割五分に（本人の手では常のまま）
        for (const u of F.chaser.units) u.takeNonPlayer = 0.35;
        // 11/19 02:20 UTC 持ち主：狙いを付けても三歩半内の退く味方と先に斬り合い（四歩内の刃0）、十四秒で崩れて逃げた → 三十歩内の本人へ先に打ち込み、二十八秒の追いの間は崩れない
        F.chaser.focusMeFirst = true; F.chaser.focusMeRange = 48;   // 11/19 04:10 持ち主：三十では本人が三十三歩先へ走ると三歩半内の退く味方に絡まれ、そのまま討たれた（段7 の刃0）
        // 11/19 07:10 クラウド kaito2 持ち主（POSLOG）：上の注の末に noRout が入って効かず、出て五秒で五人とも逃げていた（段7 の刃の内0〜9）
        F.chaser.noRout = true;
        if (rt.player?.u) F.chaser.focus = rt.player.u;
        rt.after(3, () => { if (F.step === 7 && !F.ending) rt.say('足軽', '後ろから槍が追うてくる！　振り向いて払え！', 3); });
      }
    });
    this.steps(rt, [
      // 11/15 クラウドさ bot act：印の10m内で止まると、着いた判定（9m）に届かず「着いて6秒なにも起きない」（676秒）。帰着は印の11m内
      this.minEl(DP.move({ to: { x: RETREAT.x, z: KW.wz(RETREAT0.z - 4) }, label: '竹束の陣', r: 11, max: 220, obj: STAGES.k11_sanadamaru[6][0], noCheck: k11nc(rt),
        say: [['山崎長徳', '退け！　退けっ！　手負いを担いで竹束の陣まで下がれ！']] }), 25, '竹束の陣', 11),
    ], (rt2) => rt2.flags.retreatFailed ? this.lose(rt2, '竹束の陣へ戻れなかった') : this.win(rt2));
  },

  // 救援の下知と撤収完了を分け、陣まで戻った生存者だけを戦功に数える。
  rescueTick(rt) {
    const F = rt.flags;
    if (F.step !== 7) return;
    // 追い討ちの槍：退きの下知から二十八秒は本人の背を追い（命が半ばを割れば狙いを解く。1915行と同じ）、過ぎたら丸へ引く
    const ch = F.chaser, pu = rt.player.u;
    if (ch && !gone(ch) && !ch.home) {
      if (rt.t - F.backT > 28 || !pu?.alive) {
        ch.home = true; ch.noRout = false; withdraw(ch, PORT(1)); ch.aggro = 0;
        // 11/19 07:25 クラウド kaito2 持ち主：noRout が効くようになると、引く追いの組は逃げずに東の口へ歩き、act bot の本人がそれを追って
        //   東の口の裏 (27,-66) で斬り合い続け1080秒失敗（三回に一回）→ 丸へ引く追いの組は狙わせない（本人の退きを東の口へ引かない）
        for (const u of ch.units) { u.takeNonPlayer = null; u.noTarget = true; if (pu?.target === u) pu.target = null; }
      }
      else { ch.focus = pu.hp >= pu.maxHp * 0.5 ? pu : null;
        // 11/28 11:05 UTC 持ち主：組の狙いを解いても一人ずつの狙い（u.target）が本人に残り、命十七の本人を騎馬が討った → 一人ずつの狙いも解く
        if (!ch.focus) for (const u of ch.units) if (u.target === pu) u.target = null; }
      // 11/19 03:50 UTC 持ち主：組の focus が本人でも、騎馬は狙いも行き先も無く柵の外に立ち止まった → 四十歩内なら一人ずつ本人を狙いに据える
      if (ch.focus === pu) for (const u of ch.units) if (u.alive && !u.fleeing && u.target !== pu && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 40) u.target = pu;
      //   騎馬は一度駆け抜けると組の持ち場（出した所）へ戻って（rally）立っていた → 追いの間は組の持ち場を本人の所へ付け替え、戻る先も本人の背にする
      if (ch.focus === pu) { const A = ch._chaseA || (ch._chaseA = { x: 0, z: 0 }); A.x = pu.pos.x; A.z = pu.pos.z; ch.anchor = A; }
      //   持ち場へ戻る並足（秒5）は退く本人（秒5.2）より遅く、二騎とも四十歩後ろに残った → 追いの間は戻らずにまた駆け寄せる
      if (ch.focus === pu) for (const u of ch.units) if (u.mounted && u.alive && !u.fleeing && (u.cv === 'rally' || u.cv === 'out' && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 10)) u.cv = 'in';   // 駆け抜けた先（out）で本人から十歩より離れたら、それも打ち切ってまた寄せる
    }
    // 11/19 05:15 UTC 持ち主（renraku 04:50：前田編 act bot 十三回に一回、本人が西の (-105〜-81, 61〜97) で斬り合い続けて竹束の陣へ戻れず1080秒失敗）：
    //   真田の兵は柵から遠くへは追わない（台詞の通り・史実も城外へ深追いせず）→ 退く段は丸の真ん中から百六歩（柵の六十歩外）より先へ出た真田方の組を口へ引かせる
    if (rt.t - (F._leashT || 0) > 1) {
      F._leashT = rt.t;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || gone(g) || g.home || g.fixed || !g.count) continue;
        const c = g.center();
        if (rOf(c.x, c.z) <= FENCE_R + 60) continue;
        g.home = true; g.noRout = false; g.aggro = 0; withdraw(g, PORT(c.x < 0 ? -1 : 1));
        // 砦へ帰る兵を追い続けると、撤収の印から離れて戻れなくなる。
        for (const u of g.units) { u.takeNonPlayer = null; u.noTarget = true; if (u.target === pu) u.target = null; if (pu?.target === u) pu.target = null; }
      }
    }
    let saved = 0;
    for (const g of F.stranded || []) {
      if (gone(g)) continue;
      if (!g.rescuing) {
        const c = g.center(), p = rt.player.u;
        if (!p.alive || Math.hypot(c.x - p.pos.x, c.z - p.pos.z) >= 7) continue;
        g.rescuing = true;
        withdraw(g, { x: RETREAT.x + 8, z: KW.wz(RETREAT0.z + 6) });
        rt.say('足軽', 'か、かたじけない……！', 2.4);
      }
      for (const u of g.units) {
        // 致命傷の倒れ中も alive は残る。自力で帰着した生存者と混ぜて戦功にしない。
        if (u.alive && !u.gone && !u.dying && !u.downed && !u.noTarget && !u.woundOut && !u.evacuatedWound && Math.hypot(u.pos.x - (RETREAT.x + 8), u.pos.z - (KW.wz(RETREAT0.z + 6))) < 12) saved++;
      }
    }
    F.saved = saved;
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending || !rt.player.u.alive || F.step !== 7 || Math.hypot(rt.player.u.pos.x - RETREAT.x, rt.player.u.pos.z - (KW.wz(RETREAT0.z - 4))) > 30) return;
    if (!F.k652m) this.rescueTick(rt);   // 救った数は竹束の陣に着いた時に数える（続きの段の間は数え直さない）
    this.winEnd(rt);
  },

  // 締め（K674 11/26 クラウドせ：win の位置の条件の後を分けた。tokugawa_more.js の続きの段はここに足す）
  winEnd(rt) {
    const F = rt.flags;
    if (F.ending) return;
    // 12/12 クラウド 真田丸の一時間の持ち主（K780・K804 kaito 12/07「15分くらいでいい」）：act bot 二本で 531・543秒（九分）で締まり、
    //   共通の逆寄せは和議の後に重ならないよう止めてあった（k780NoEndWave）→ 竹束の陣へ戻り続きの段が済んだ後・撤収と和議の前に、
    //   丸から打って出た真田の新手（史実も退く寄せ手を城兵が追い討った）を本人が退ける波を共通の逆寄せで回す。波が済めば締め（和議）へ。?k11jikan=0 で前
    if (F.k11AwaitWave) return;   // 逆寄せの間（戦の update は止めない）は締めない
    if (K11JIKAN && !F.k11Jikan && rt.player.u.alive) {
      F.k11Jikan = true;
      const m0 = rt.tracker.main; rt.tracker.main = true;
      if (jikanHold(rt, {}, 6)) { F.k11AwaitWave = true; return; }
      rt.tracker.main = m0;
    }
    F.ending = true;
    F.returned = true;
    rt.setPhase('end');
    // 11/18 クラウド 持ち主 act bot（493秒・end）：締めの間は update の柵の輪の外し（_ringOut）が回らず、帰りかけの伊木遠雄の隊の侍が
    //   柵の内の輪 (-22,-1) から東の行き先 (39,-10) へ move のまま二十秒立った → 締めでは打って出の組をその場で構えさせる
    for (const g of rt.army.groups) {
      if (g.team !== 1 || gone(g) || g.home || !/大助|伊木/.test(g.name || '')) continue;
      const c = g.center();
      g.order = 'hold'; g.fixed = true; g.focus = null; g.assault = null; g.keepMoveOrder = false; g.dest = null; g.anchor = { x: c.x, z: c.z };
      for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
    }
    // 11/19 03:12 UTC 持ち主 act bot（433秒・end）：撤収の後も前田の新手が attack のまま、塀の向こうの伊木遠雄の隊へ (-13,14) で二十秒立った
    //   → 締めでは柵の前に残る徳川方の攻めの組も竹束の陣へ退かせる（家康の下知で全軍が引いた。行き先は組ごとに横へずらし、一点に重ねない）
    this.pullBack(rt);
    // 帰陣後も締めの場面を遊べる間は、竹束の陣のピンを残す（関所3）。
    rt.marker('dp', { x: RETREAT.x, z: KW.wz(RETREAT0.z - 4) }, '竹束の陣', { h: 3 });
    this.winEndRest(rt);
  },

  k780Hold(rt) {
    for (const g of rt.army.groups) {
      if (g.team !== 1 || gone(g) || g.home || !g.count || g.order !== 'attack') continue;
      const c = g.center(); if (rOf(c.x, c.z) > FENCE_R + 6) continue;
      g.order = 'hold'; g.fixed = true; g.focus = null; g.assault = null; g.keepMoveOrder = false; g.dest = null; g.anchor = { x: c.x, z: c.z };
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
    }
  },

  // 12/12 14時 クラウド k11 持ち主（描かずの act bot・SEED=1 の 505〜714秒）：逆寄せの新手が八波とも五人ずつしか立たず（兵の上限で枠が空かない）、
  //   本人の後ろ（竹束の陣の側・丸と逆）の九十五m 先から湧いて、本人の手前の味方に討たれ続けた（本人の討ち取りは八波で0）。四〜六波は前田の陣の脇に湧き五秒で消えた
  //   → ①新手は丸から打って出る（丸と本人を結ぶ線の上・柵の外六m より先・本人から三十五〜七十五m・画面の外で見えない所。見つからなければ共通の出所）
  //   ②波ごとに、本人から百m より遠く画面の外の名の無い味方を下げて、新手の枠（二十人ほど）を空ける。?k11sally=0 で前
  //   act bot（14:54・①②とも入れた）：波は十〜二十五人に増えたが、①の出所の一波が本人から百六十七m に百秒留まった（本人は止まったまま）→ ①は ?k11sally=2 の試しだけにし既定は②のみ（訳は次の回）
  k780WavePlace(rt, P) {
    if (!K11SALLY || !(K11SALLYP || K11NEAR && this === k11_sanadamaru)) return null;
    const d = Math.hypot(P.x - C.x, P.z - C.z); if (d < FENCE_R + 30) return null;
    const a0 = Math.atan2(P.z - C.z, P.x - C.x);
    for (const da of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) for (let r = FENCE_R + 6; r < d; r += 6) {
      const q = { x: C.x + Math.cos(a0 + da) * r, z: C.z + Math.sin(a0 + da) * r }, k = Math.hypot(q.x - P.x, q.z - P.z);
      if (k > 75) continue; if (k < 35) break;
      if (rOf(q.x, q.z) < FENCE_R + 5 || rt.world?.walkable?.(q.x, q.z) === false) continue;
      try { if (rt.army.wallBetween(q, -1, P, false)) continue; } catch (e) { continue; }
      if (rt.camera && seenSpot(rt, q.x, q.z)) continue;
      return q;
    }
    return null;
  },
  k780WaveTick(rt, W) {
    if (K11ALLY && this === k11_sanadamaru) k11Ally(rt, W);
    if (K11CAMP && this === k11_sanadamaru) k11Camp(rt, W);
    if (K11TNP && this === k11_sanadamaru) k11Tnp(rt, W);
    // 12/12 18 UTC 同じ持ち主（act bot 1749 の二本：新手は九十五m 先の共通の出所から歩き、一本目の一波は本人から離れて百八m へ、本人の討0）：
    //   丸から打って出る出所（本人から三十五〜七十五m・画面の外）を徳川編の既定にし、出た波の寄せる先（anchor）を二秒おきに本人の辺りへ付け直す
    //   （14:54 の試しで一波が百六十七m に留まったのは、出所に anchor が残り本人へ歩かなかったため）。数・強さは同じ。?k11near=1 の試し（既定は切り・訳は K11NEAR の所）
    if (K11NEAR && this === k11_sanadamaru && rt.player?.u && W.g?.count && !W.g.routed && (W._k11nT ?? -9) <= rt.t - 2) {
      W._k11nT = rt.t;
      const P = rt.player.u.pos, c = W.g.center();
      if (Math.hypot(c.x - P.x, c.z - P.z) > 30) W.g.anchor = { x: P.x, z: P.z };
    }
    if (!K11SALLY || W._room) return;
    W._room = true; this.k780Room(rt, K11KEEP);
  },

  // 12/19 04:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0415・0419 の五本：逆寄せの波が四波の内二〜三波で五人ずつ＝★「斬り合う相手が少ない」）：
  //   枠を空ける k780Room は波が立った後（k780WaveTick）に回り、その波は兵の上限で六人ほどのまま。新手を立てる直前（共通の sendWave が数える所）にも空ける。
  //   百m より遠く画面の外の名の無い味方だけ（足りなければ七十m まで）。波の大きさの上限・強さ・出所は同じ。徳川編だけ・?k11live=0 で前
  k780Live(rt, live) {
    if (!K11LIVE || this !== k11_sanadamaru) return live;
    const before = live;
    this.k780Room(rt, K11KEEP);
    let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') n++;
    if (n > K11CAPN - K11KEEP - 2) { this.k780Room(rt, K11KEEP, 70); n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') n++; }
    if (n < before) { const S = rt._k780j; if (S?.log) S.log.push(`${rt.t | 0}:味空${before - n}`); }
    return n;
  },
  k780Room(rt, keep = 0, minD = 100) {
    const P = rt.player?.u?.pos, tm = rt.player?.u?.team; if (!P || !rt.army.despawn) return;
    let freed = 0, lim = 30;
    if (keep) { let live = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') live++; lim = live - (K11CAPN - keep - 2); if (lim <= 0) return; }
    for (const u of [...rt.army.units]) {
      if (freed >= lim) break;
      if (!u.alive || u.gone || u.team !== tm || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.isStandard || u.group?.isPlayerSquad) continue;
      if (!u.offscreen && (u.camD ?? 0) < 60) continue;
      if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < minD) continue;
      rt.army.despawn(u); freed++;
    }
  },

  // 柵の前に残る徳川方の攻めの組を竹束の陣へ退かせる（締めと、締めの前の逆寄せの始めで使う）
  pullBack(rt) {
    const F = rt.flags;
    let wk = 0;
    for (const g of rt.army.groups) {
      if (g.team !== 0 || gone(g) || g.isPlayerSquad || g.order !== 'attack') continue;
      const c = g.center();
      // 救援された組も陣へ戻る途中で攻撃の下知が残ることがある。
      if (rOf(c.x, c.z) > FENCE_R + 30 && g !== F.yam && g !== F.second && !(F.stranded || []).includes(g)) continue;
      withdraw(g, { x: RETREAT.x - 24 + (wk % 7) * 8, z: KW.wz(RETREAT0.z - 10) + Math.floor(wk / 7) * 6 });
      wk++;
    }
  },

  winEndRest(rt) {
    const F = rt.flags;
    const saved = F.saved || 0;
    rt.award((t) => { t.special = { label: saved ? `撤収の殿で味方 ${saved}人を救った` : '真田丸の前で殿を務めた', pts: 40 + saved * 4 }; }, '味方を退かせ、生きて戻った');
    rt.player.u.invuln = true;
    F.victoryShown = true;   // 勝鬨と勝ちの音は上げない（札は「務めを果たした」）
    rt.banner('真田丸 攻略 失敗', '徳川軍 撤収　任務 味方部隊撤収 達成');   // 合戦の結果と任務の結果を分ける
    rt.say('山崎長徳', '……攻め方を変えても、全部読まれておった。一歩も取れなんだ', 4.4);
    rt.after(4.6, () => rt.say(nm(rt), '振り返ると……六文銭の旗が、まだ立っている', 3.4));
    rt.after(8.4, () => rt.say('使番', '大御所様より：力攻めは無理だ。あの出丸は捨て置け', 3.4));
    // 続けて冬の陣の中間の場面（大筒・和議・堀が埋まる・丸の破却。k11/wagi.js）
    rt.after(12, () => {
      setWarStage(3);
      // 場面の支度に失敗しても、撤収後の結果まで進める。
      let end = 1;
      try { end = wagi(rt, { C, polar, MOAT, SPAN, FENCE_R, maru: F.maruObjs, osaka: F.osaka })?.end || 1; }
      catch (e) { console.error('和議の場面を用意できませんでした', e); }
      rt.after(end, () => {
        rt.award((t) => { t.main = true; });
        rt.obj('main', STAGES.k11_sanadamaru[6][0], 'main');
        rt.objDone('main'); rt.finish({ scriptedEnd: true }, 0);
      });
    });
  },

  // bot の報告に段ごとの刃の寄りを出す（段:秒・四歩内の敵の刃・本人を狙う敵）
  botStat() { const s = NEAR; return '塀の煙の一人 ' + K752N.all + '（うち堀の中 ' + K752N.pit + '）・刃の行方 ' + JSON.stringify(s.res || {}) + '・寄った訳 ' + JSON.stringify(s.why || {}) + '・①槍 ' + JSON.stringify(s.k1 || {}) + '・刃の寄り ' + Object.keys(s).filter((k) => k !== 'res' && k !== 'why' && k !== 'k1').map((k) => `段${k}:${s[k][0]}秒/内${s[k][1]}/狙${s[k][2]}`).join(' '); },

  lose(rt, why) {
    const F = rt.flags;
    if (F.ending || !rt.canFailMission()) return;
    F.ending = true;
    rt.setPhase('end');
    const k = Math.max(0, Math.min(6, (F.step || 1) - 1));
    if (!rt.objectives.some((o) => o.id === 'main')) rt.obj('main', STAGES.k11_sanadamaru[k][0], 'main');
    rt.objFail('main');
    rt.tracker.main = false;
    rt.banner('退き口を失った', '寄せ手は堀の前で崩れた');
    rt.say('山崎長徳', '退き口が……！　皆、散り散りに逃げよ！', 4);
    rt.finish({ failureReason: why }, 6);
  },

  update(rt, dt) {
    k11s6F = rt.flags;
    const F = rt.flags;
    if (k11nc(rt)) {   // K1497：七つの任務が一つ果てた時だけ真ん中の済の印（行き先の丸に着いた印は出さない）
      rt.def.goalRingNoCue = true;
      const s = F.step || 0;
      if (F.k11ncSt == null) F.k11ncSt = s;
      else if (s > F.k11ncSt) { if (F.k11ncSt >= 1 && F.k11ncSt <= 7 && !rt.def.k11ncSkip?.includes(F.k11ncSt) && rt.player?.u && !(F.k11ncSt === 1 && F.k1497s1?.none) && !(F.k11ncSt === 6 && F.k1497s6?.none)) cpCue(rt, rt.player.u.pos); F.k11ncSt = s; }
    }
    if (K11STK) k11Unstick(rt, dt);
    KIT.backTick(rt);
    sogamaeLod(rt);
    refillMaru(rt, dt);
    k11Strag(rt);
    // 本人の傷が鉄砲だけ（侍と足軽の刃が一度も当たらない）の訳を bot で見る数え：段ごとに、本人の四歩内の敵の刃の兵と本人を狙う兵を一秒おきに数える（botStat）
    if ((F._nearT = (F._nearT || 0) + dt) >= 1) {
      F._nearT = 0;
      const P = rt.player.u, s = NEAR, k = F.step || 0, r = (s[k] ||= [0, 0, 0]);
      if (P?.alive) { r[0]++; for (const u of rt.army.units) { if (!u.alive || u.team !== 1 || u.type === 'gun' || u.type === 'bow') continue; const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z); if (d < 4) { r[1]++; const W = (NEAR.why ||= {}); const A = rt.army; const w = u.stagger > 0 ? '崩' : u.guarding > 0 ? '構' : u.atk || u.swing ? '振' : A.playerCounterUntil > A.time ? '返' : !(u.playerMeleeUntil > A.time) && A.playerAttackers >= (A.playerAtkMax || 2) ? '枠' : u.target !== P ? '他' + NEAR_WHY(A, u, P) : u.cd > 0 ? '間' : u.playerQueue ? '待' : '他2' + NEAR_GAP(A, u, P, d); W[w] = (W[w] || 0) + 1; } if (d < 12 && u.target === P) r[2]++; } }
    }
    if (K11GS2 && F._gsTag) {   // 行き先の札が小さな地図に掛かる間だけ札を隠す（毎コマ・字の形は測らない）
      const r = F._gsTag.parentNode?._rect, m = F._gsMapR;
      const hit = !!(r && m && !F._gsTag.parentNode.hidden && r.left < m.r && r.right > m.l && r.top < m.b && r.bottom + 40 > m.t);
      if (hit !== F._gsHid) { F._gsHid = hit; F._gsTag.style.visibility = hit ? 'hidden' : ''; }
    }
    closeSwing(rt, dt);
    smallRing(rt);
    // 11/19 クラウド kaito2（cloud-29 の見回り：7分で本人の討ち取り7・斬り合う相手が少ない★）：本人を狙って打って出る組（hunt）は、
    //   本人へ届く前に寄せ手の大勢に斬り尽くされていた。その組の兵のうち本人の十四歩より外の者だけ、味方の刃と玉を弾く（八尾若江と同じ形）。
    //   本人の一撃は通る。組が崩れたら外す。城の射手（ほめた物）には触らない
    if ((F._huntShT = (F._huntShT || 0) - dt) <= 0) {
      F._huntShT = 0.5;
      const P = rt.player.u;
      // 12/23 16 UTC クラウド 真田丸の一時間の持ち主（12/20 0400-2 の 460秒 ★★「兵が戦場の外に出た」味方の侍と足軽 (-35,241) 九回＝寄せ手の後ろの端）：
      //   枠（moveLim 240）の六歩内へ引き戻す（天王寺 K278 と同じ手・この半秒の見回りに乗せて足しの重さ無し・?k11lim=0 で前）
      const LM = F._k11Lim ??= (/[?&]k11lim=0/.test(globalThis.location?.search || '') ? 1e9 : (rt.world?.def?.moveLim || 240) - 6);
      // 12/24 02:45 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0229 の 360秒 ★ HUD の札の重なり：行き先の札 .gs-tag と小さな地図 #jk-map・874×402 で三回）：
      //   山中城と同じ手で、札が地図に掛かる間だけ札を隠す（ピンの▼は残す・この半秒の見回りに乗せる・?k11gstag=0 で前）
      if (typeof document !== 'undefined' && !(F._gsOff ??= /[?&]k11gstag=0/.test(globalThis.location?.search || ''))) {
        const tag = document.querySelector('#goal-sign .gs-tag'), map = document.getElementById('jk-map');
        if (K11GS2) {
          // 12/24 08:50 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0829 の 596秒 ★ 同じ重なりが三回・隠しが効かない時がある）：
          //   札は敵に付いて毎コマ動くので、半秒おきの照らしでは間に地図へ入る。ここでは地図の四角だけを半秒おきに控え、
          //   札の四角は goal_sign.js が毎コマ控える #goal-sign._rect（形を測り直さない）で、下の毎コマの照らしで隠す（?k11gs2=0 で前）
          F._gsTag = tag; F._gsMapR = null;
          if (map && map.offsetParent !== null) { const m = map.getBoundingClientRect(); if (m.width > 0) F._gsMapR = { l: m.left - 6, r: m.right + 6, t: m.top - 6, b: m.bottom + 6 }; }
        } else if (tag) {
          let hit = false;
          if (map && map.offsetParent !== null) {
            tag.style.visibility = '';
            const a = tag.getBoundingClientRect(), m = map.getBoundingClientRect();
            hit = a.width > 0 && m.width > 0 && a.left < m.right && a.right > m.left && a.top < m.bottom && a.bottom > m.top;
          }
          tag.style.visibility = hit ? 'hidden' : '';
        }
      }
      for (const u of rt.army.units) {
        if (u.alive && !u.gone && u.pos && (u.pos.z > LM || u.pos.z < -LM || u.pos.x > LM || u.pos.x < -LM)) { u.pos.x = Math.max(-LM, Math.min(LM, u.pos.x)); u.pos.z = Math.max(-LM, Math.min(LM, u.pos.z)); }
        if (!u.alive || u.team !== 1 || u.gone) { if (UX(u)._sdSh) { UX(u)._sdSh = false; u.invuln = false; } continue; }
        const g = u.group, on = !!(P?.alive && g && g.focus === P && !g.routed && g.order !== 'flee' && !u.fleeing && !F.ending && F.step >= 2 && F.step <= 5);   // 退きの段（⑥⑦）は外す（弾く敵に味方が組み付いたまま竹束の陣へ戻れず、時切れの回があった）
        if (on && !UX(u)._sdSh && u.invuln) continue;   // 筋書きの無敵（大助・伊木など）はそのまま
        const want = on && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 14;
        if (want) { UX(u)._sdSh = true; u.invuln = true; } else if (UX(u)._sdSh) { UX(u)._sdSh = false; u.invuln = false; }
      }
    }
    // 11/22 14:00 UTC クラウド 真田丸の持ち主（act bot --mobile 三本とも：③で塀と土塁の鉄砲だけで命が二十五を割り、bail3 で
    //   「西の柵を打ち倒せ」「押し返してくる真田の槍を受けよ」が同じ秒に飛んだ＝③の斬り合いが消え、討ち取り1・4・7）：
    //   押し返しの槍が出るまでの③の間だけ、命の下限を三割に（鉄砲はそのまま撃ち、傷も受ける。岐阜・忍城の筋書きの段と同じ仕組み）
    { const PF = rt.player?.u;
      // 11/22 14:55 UTC クラウド 持ち主 act bot --mobile（332秒で倒れた）：槍が出て下限が三割から0に落ちた所で命三十余り、
      //   bail3 で窪地へ退く背を塀の内の鉄砲と櫓に撃たれ尽きた → 槍の後と退きの間も③の内は一割二分を残す（bail3 は二十五で掛かるので退きは同じ）
      // 11/28 06時 K582 act bot --mobile（421秒で倒れた）：⑥「攻撃中止」で篠山へ退く四秒目に、⑤で塀の鉄砲に削られた命を惣構の足軽に尽くされた → ⑥の退きも一割二分を残す
      // 11/28 11:05 UTC 真田丸の一時間の持ち主 act bot --mobile（417秒で倒れた）：⑥を詰めた後、命十七で⑦へ入り、追い討ちの騎馬に八秒で尽くされた → ⑦も一割二分を残す（敵は弱めない。11:20 の act bot で追いの後の四十秒に塀の内の鉄砲が五十五m から命十を尽くした一本があり、⑦の間は通しで）
      // ⑤で命が半ばを割った後、退きの判定が走る前に鉄砲と槍を続けて受けると倒れる。押し戻されるまで⑥と同じ下限を設ける。
      // ③の退き直後は深手のまま敵に囲まれる。④の整理で下知が出るまでの間だけ退きの下限を引き継ぐ。
      // 12/05 04:50 UTC クラウド 真田丸の一時間の持ち主 act bot --mobile（550秒 達成・9分で討ち取り5・★斬り合う相手が少ない）：
      //   「押し返してくる真田の槍を受けよ」が301秒に出て310秒に退き（槍と組む刻が九秒）。槍が出た刻に下限が三割から一割二分へ落ち、
      //   塀の一斉射で二十五を割って bail3 の八秒の待ちが明けると同時に退いていた → 徳川編では槍が出てから十五秒（この小段の刻）は三割を残す
      //   （鉄砲も槍もそのまま撃ち・突き、傷も受ける。敵は弱めない。前田編は b_osaka.js の八秒のまま）
      if (F.s3Push && F.s3PushK == null) F.s3PushK = rt.t;
      const push3 = this.update === k11_sanadamaru.update && F.s3Push && rt.t - F.s3PushK < 15;
      // 12/05 06:10 UTC クラウド 真田丸の一時間の持ち主（05:22・05:27 の未の続き）：⑤「突破せよ」の柵の際で塀の内の鉄砲に六秒で命74→21、
      //   「持ちこたえろ」に入った時はもう半ばを割っていて、打って出の三隊（大助・伊木・槍の二番手）の狙いが皆解け（hunt は半ば／三割五分で解く）、
      //   bail5 も十八秒で退いて⑤の討ち取り0が四本に三本 → 徳川編だけ、⑤の柵を破る間と打って出から二十八秒（三隊が出て届くまで）は命の下限を五割二分に
      //   （竹束を押し立てて柵に取り付く間。鉄砲も槍もそのまま撃ち・突き、傷も受ける。敵は弱めない。前田編は今のまま）
      // 12/05 11:10 UTC クラウド 真田丸の一時間の持ち主（10:25 の残り［未］⑤の討ち取り 1・4・0）：二秒ごとの傷の出所の記録（act bot --mobile 二本）＝
      //   「突破せよ」の二十八秒で塀の内の鉄砲・櫓・小櫓に命86→52（下限）まで削られ、打って出の大助・伊木の隊が着いた刻は五割二分に張り付いたまま
      //   → 六割を切った深手の足軽は布で縛るか味方の列へ下がり、山場の斬り合いに一度も加われなかった（討ち取り5 のまま⑤を終える・二本とも）。
      //   竹束を押し立てて柵に取り付く間の下限を六割二分に（鉄砲も槍もそのまま撃ち・突き、傷も受ける。敵は弱めない。?k11h5=0 で前の五割二分）
      const K11H5 = !/[?&]k11h5=0/.test(globalThis.location?.search || '');
      // 12/05 12:25 UTC クラウド 真田丸の一時間の持ち主 act bot --mobile（1219・422秒で倒れた）：④の整理が二十秒で済み、⑤の札が出るまでの五秒（入りから二十二秒を過ぎた所）で
      //   下限が0に落ち、③の退きで削られた命を惣構の備の足軽の四十ずつの突きに尽くされた → 徳川編は④の間ずっと一割二分を残す（敵は弱めない・?k11h4=0 で前）
      const K11H4 = this.update === k11_sanadamaru.update && !/[?&]k11h4=0/.test(globalThis.location?.search || '');
      const hold5 = this.update === k11_sanadamaru.update && F.step === 5 && !F.s5Bail && (!F.trapped || rt.t - F.trapT < 28);
      // 01/02 14:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず speed4 THREE_LOCAL 1402 の一本が 876秒で倒れた・紙 docs/specs/k11h8_0102.md）：
      //   竹束の陣の後の続きの段（F.step 8〜10・tokugawa_more2.js）は下限が0で、終いの『夜討ち』で夜討ちの組九と火付け六（どちらも hunt）に囲まれ、命91→2 を十一秒で尽くされた
      //   （⑥⑦の退きは一割二分を残すのに、その後の続きの段だけ無かった）→ 続きの段の間も⑥⑦と同じ一割二分を残す（敵の数・強さ・刻限は同じ・傷も受ける・?k11h8=0 で前）
      const K11H8 = this.update === k11_sanadamaru.update && F.step >= 8 && F.k652m === 'on' && /[?&]k11h8=1/.test(globalThis.location?.search || '');   // 01/02 14:50 効き目を数で確かめられず既定から外した（?k11h8=1 で入り・台帳 14:47 の行）
      if (PF) { const want = F.ending ? 0 : K11H8 ? 0.12 : hold5 ? (K11H5 ? 0.62 : 0.52) : F.step === 3 ? ((!F.s3Push || push3) && !F.s3Bail ? 0.3 : 0.12) : F.step === 4 && (rt.t - F.rushStart < 22 || K11H4) || F.step === 5 && PF.hp < PF.maxHp * 0.5 || F.step === 6 || F.step === 7 ? 0.12 : 0;
        if (want) { PF.hpFloor = want; F._s3Floor = true; } else if (F._s3Floor) { PF.hpFloor = 0; F._s3Floor = false; } } }
    // 12/05 11:25 UTC クラウド 真田丸の一時間の持ち主（11:15 の残り）：本人が持ち場の線から打って出の敵へ駆け出すと、引かせた先手・二の手が線に残り、
    //   破れ口の前 (14,8) で本人が一人になって退いた（act bot --mobile 三本に二本）→ ⑤の打って出の間、毎秒、本人の左右六m へ持ち場を移して一緒に受ける
    //   （柵の線より内へは入れない。数・強さは同じ。?k11line=0 で前）
    // k11s4esc：④の打って出た槍が本人の回りに居る間、先手と二の手を本人の左右へ（上の K11S4ESC の訳）
    if (K11S4ESC && (F.s4EscT = (F.s4EscT || 0) - dt) <= 0) { F.s4EscT = 1;
      const PU4 = rt.player?.u, sg = F.s4Sally;
      let near4 = 0;
      if (F.step === 4 && PU4 && PU4.alive && sg && !gone(sg)) for (const u of sg.units) {
        if (!u.alive || u.gone || u.dying || u.downed || u.woundOut || u.fleeing) continue;
        if (Math.hypot(u.pos.x - PU4.pos.x, u.pos.z - PU4.pos.z) < 25) near4++;
      }
      const on4 = near4 >= 2;
      if (on4) K11S4E.sec++;
      let k4 = 0;
      for (const g of [F.yam, F.second]) {
        if (gone(g) || g.spent || g.routed) continue;
        if (on4) {
          if (!g._s4Esc) { g._s4Esc = { order: g.order, anchor: g.anchor, dest: g.dest, keep: g.keepMoveOrder, formation: g.formation, width: g.width }; }
          const sx = k4++ ? 5 : -5;
          g.order = 'hold'; g.dest = null; g.keepMoveOrder = false; g.formation = 'line'; g.width = 8; g.facing = Math.PI;
          // 柵の輪の内へは入れない：輪の外三m より内なら、丸の中心から外へ押し出す
          let ax = PU4.pos.x + sx, az = PU4.pos.z + 1; const ar = rOf(ax, az);
          if (ar < FENCE_R + 3) { const kk = (FENCE_R + 3) / Math.max(ar, 1); ax = C.x + (ax - C.x) * kk; az = C.z + (az - C.z) * kk; }
          g.anchor = { x: ax, z: az };
        } else if (g._s4Esc) {
          const o4 = g._s4Esc; g._s4Esc = null;
          if (F.step === 4) { g.order = o4.order; g.anchor = o4.anchor; g.dest = o4.dest; g.keepMoveOrder = o4.keep; g.formation = o4.formation; g.width = o4.width; }
        }
      }
    }
    if (F.step === 5 && F.s5Line && !F.s5Bail && (F.s5LineT = (F.s5LineT || 0) - dt) <= 0) { F.s5LineT = 1;
      const PU5 = rt.player?.u; let k5 = 0;
      if (PU5 && PU5.alive) for (const g of [F.yam, F.second]) if (!gone(g)) { const sx = k5++ ? 6 : -6; g.anchor = { x: PU5.pos.x + sx, z: Math.max(PU5.pos.z + 2, C.z + FENCE_R + 3) }; }
      // 12/05 14:55 UTC：竹束の陣から来た前田の新手は本人の一歩前（丸寄り）に並べる（着くまでは move・着いたら hold で受ける）
      const A5 = F.s5Aid;
      if (PU5 && PU5.alive && !gone(A5)) { const c5 = A5.center(); A5.anchor = { x: PU5.pos.x, z: Math.max(PU5.pos.z - 2, C.z + FENCE_R + 3) }; A5.dest = A5.anchor;
        if (c5 && Math.hypot(c5.x - A5.anchor.x, c5.z - A5.anchor.z) < 6) { A5.order = 'hold'; A5.facing = Math.PI; } } }
    if (F.step === 3 && (F.aidT = (F.aidT || 0) - dt) <= 0) { F.aidT = 1; this.flankAidCheck(rt, 28);
      // 11/22 クラウド 真田丸の持ち主（look 163秒「西へ回り込め」で本人の15m内の味方1・前を向いた絵に一人も映らない）：前田の手の新手は
      //   立てた時の本人の脇（正面寄り）に持ち場が留まり、西へ回る本人に付いて来なかった（188秒 新手の持ち場 (8,26)・本人は西の脇へ）。
      //   本人から十二m 離れたら、毎秒、本人の少し前（丸寄り・左右へ六m）へ持ち場を移して一緒に寄せる。数・強さは変えない
      const fa = F.flankAid, PU2 = rt.player?.u;
      // 12/05 18:55 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 1847：③「西の柵の前まで寄せよ」で命三割半の本人が、
      //   西の脇に手当てのできる味方の陰（敵から十四m・味方の六歩内）が無く、東の竹束の陣の方へ五十秒歩いて戻った＝③が二百秒）
      //   → 本人が手当ての要る深手の間は、前田の手の新手を本人の後ろ（丸から遠い側・八m 外）へ回し、その場の近くで布を巻けるようにする（数・強さは同じ・?k11heal=0 で前）
      const PH = rt.player;
      if (!gone(fa) && PU2?.alive && !F.s3Bail && PH && PU2.hp < PU2.maxHp * 0.5 && PH.treatmentLeft > 0 && !PH.bandaged && !/[?&]k11heal=0/.test(globalThis.location?.search || '')) {
        const P2 = PU2.pos; fa.anchor = polar(angOf(P2.x, P2.z), Math.max(FENCE_R + 20, rOf(P2.x, P2.z) + 8)); fa.dest = fa.anchor; fa.order = 'hold'; fa.facing = angOf(P2.x, P2.z) + Math.PI; F._s3heal = true;
      } else if (!gone(fa) && PU2?.alive && !F.s3Bail) { const c = fa.center(), P2 = PU2.pos;
        if (F._s3heal) { F._s3heal = false; fa.order = 'attack'; }
        if (c && Math.hypot(c.x - P2.x, c.z - P2.z) > 12) { const a2 = angOf(P2.x, P2.z), r2 = rOf(P2.x, P2.z), ac = angOf(c.x, c.z);
          // 遠い間（三十m 超）は丸の正面の柵の際を横切らず（塀の鉄砲に十一人が五人まで減った）、柵の二十四m 外を回って寄る
          fa.anchor = Math.hypot(c.x - P2.x, c.z - P2.z) > 30 && Math.abs(a2 - ac) > 0.35 ? polar(ac + Math.sign(a2 - ac) * 0.35, FENCE_R + 24) : polar(a2 + 6 / Math.max(r2, 20), Math.max(FENCE_R + 6, r2 - 4)); } } }
    // K442（目標の画「寄せ手が空堀に落ちて詰まる」）：堀へ寄せる丸の前の塊（blast で _k442moat）は、外の柵の際まで来たら柵を乗り越えて空堀へ落ちる
    //   （柵は壊れないまま。一人ずつ柵の内の切岸の下へ移す）。堀の底の柵（STEP2.r0+0.8）で詰まり、塀と櫓の鉄砲（いつもの撃ち手）に撃たれる。〇・二五秒おき・数は増やさない
    if (F.moatGs && (F.moatT = (F.moatT || 0) - dt) <= 0) { F.moatT = 0.25;
      // 12/05 クラウドわ 真田丸の手本⑧：手本は寄せ手が雪崩れ込む空堀から灰色の砂煙が立ち上るが、こちらは落ちても何も立たなかった
      //   → 落ちた所に土埃（四つ）、一・五秒に一度、堀の中の者の足もとから低い煙の塊を一つ（粒の上限の内・新しい形は作らない）。?k11moatdust=0 で前
      const dustOn = !/[?&]k11moatdust=0/.test(globalThis.location?.search || '');
      let dustN = 0, inMoat = null;
      for (const g of F.moatGs) for (const u of g.units) {
        if (dustOn && u.alive && !u.gone && UX(u)._inMoat && !inMoat && Math.random() < 0.3) inMoat = u;
        if (!u.alive || u.gone || UX(u)._inMoat) continue;
        const r = rOf(u.pos.x, u.pos.z), a = angOf(u.pos.x, u.pos.z);
        if (Math.abs(a) > SPAN - 0.12 || Math.abs(Math.abs(a) - GATE) < 0.12) continue;
        if (r < FENCE_R - 0.5) { UX(u)._inMoat = true; continue; }
        // K582 11/21 クラウド 持ち主 act bot（482秒）：柵の二・六歩外から堀の底へ一息に七m 飛んで見えた（兵が一息で飛んだ ★★ 十回）
        //   → 柵の際（一・二歩内）まで来た者だけを、堀の底の外の際へ（一跳び五m 未満）
        if (r > FENCE_R + 1.2) continue;
        const q = polar(a, STEP2.r1 - 0.2 - Math.random() * 0.4); u.pos.x = q.x; u.pos.z = q.z; u.pos.y = rt.world.heightAt(q.x, q.z); UX(u)._inMoat = true;
        if (dustOn && dustN++ < 2) rt.army.projectileImpact(q.x, u.pos.y + 0.3, q.z, 'dust', 0, 0);
      }
      if (inMoat && (F.moatDustT = (F.moatDustT || 0) - 0.25) <= 0) { F.moatDustT = 1.5;
        const p = inMoat.pos; rt.army.smoke(p.x + (Math.random() - 0.5) * 3, p.y + 0.9, p.z + (Math.random() - 0.5) * 3, 0, 0.15, 0.6); } }   // 11/19 K362③：段の間の決まり 10→28
    // 攻めの段（②〜⑤）の間、逃げた組の者を十秒おきに旗のもとへ呼び戻す（11/18 クラウド 持ち主 act bot 235・270秒：組が逃げたままで「突撃」に誰も付かない）
    //   11/18 クラウド 持ち主 act bot（380秒）：⑤の終わりに組の四人とも逃げ、⑥の退きでもそのまま（突撃に誰も付かない）→ 退く段（⑥⑦）も旗のもとで退く
    if (F.step >= 2 && F.step <= 7 && !F.ending && (F.rallyT = (F.rallyT || 0) + dt) >= 5) {   // 十秒おきでは、逃げた直後の「突撃」に誰も付かない間が残った（357秒）→ 五秒おき
      F.rallyT = 0;
      if (rallySquad(rt) && F.rallySaid !== F.step) { F.rallySaid = F.step; rt.say('山崎長徳', F.step >= 6 ? '散るな！　旗のもとで固まって退け！' : '逃げるな！　旗のもとへ戻れ！', 2.6); }
    }
    // 11/18 クラウド 持ち主 act bot（746秒に倒れた）：⑤で破れた正面の柵から堀と柵の間へ入り、⑥⑦の退きで丸の東へ迷い込み、
    //   東の口の内の槍に突かれた。退きの段で本人が柵の内にいる間は、行き先のピンを堀の中の道沿いに破れた柵へ置き直し、出たら元へ戻す
    if (F.step >= 6 && !F.ending && (F._outK = (F._outK || 0) - dt) <= 0) {
      F._outK = 0.5;
      const p = rt.player.u.pos, cur = F.dp?.cur;
      // 11/18 クラウド 持ち主 act bot（672秒に倒れた）：正面の破れ口は角 ±0.05 の幅だけ。角 0.15〜0.3 の堀の中 (12,-1) から
      //   柵の外へまっすぐのピンを置くと、破れていない柵に当たって堀の中で四十秒撃たれ続けた → 破れ口の真後ろ（柵の内の際）へ寄ってから外へ（outStep）
      const q = cur && !cur.arr && cur.s?.kind === 'move' ? outStep(F, p) : null;
      if (q) {
        rt.marker('dp', q, '破れた柵', { h: 3 }); F.outWay = true;
      } else if (F.outWay) {
        F.outWay = false;
        if (cur && !cur.arr && cur.at) rt.marker('dp', cur.at, F.step === 6 ? '篠山の北の麓' : '竹束の陣', { h: 3 });
      }
    }
    // 本人を狙う組（hunt）は、本人が深手（命の半ば未満）なら狙いを解く。伊木の騎馬と槍に囲まれ 449 秒に倒れた（11/18 クラウド act bot）
    //   11/18 クラウド 持ち主 act bot 三回：⑤（柵を破る→持ちこたえろ）は塀の鉄砲で本人が半ばを割り、打って出の組の狙いが皆解けて本人の討ち取り0が三回とも。
    //   ⑤の打って出の後だけは三割五分まで狙いを残す（斬り合いの山場。ほかの段は今のまま半ば）
    { const pu = rt.player.u; if (pu.hp < pu.maxHp * (F.step === 5 && F.trapped ? 0.35 : 0.5) && rt.t - (F.huntT || 0) > 1) { F.huntT = rt.t; for (const g of rt.army.groups) if (g.focus === pu) g.focus = null; } }
    // 11/18 クラウド act bot：8分で討ち取り4・侍と足軽から受けた傷0（hunt の組も味方の寄せ手に先に組み合う）。
    //   柵の外で打ちかかる真田の組（鉄砲の組・持ち場の組は外す）を、本人から二十五歩内なら一つだけ本人へ向ける（越前の huntPlayer の小さい形）
    if ((F._huntK = (F._huntK || 0) - dt) <= 0) {
      F._huntK = 0.5;
      const P = rt.player.u;
      if (P?.alive && !F.ending && P.hp >= P.maxHp * (F.step === 5 && F.trapped ? 0.35 : 0.5)) {   // ⑤の打って出の後は狙いを解く所（1915行）と揃える
        let cur = null;
        for (const g of rt.army.groups) if (g.team === 1 && g.focus === P && g.count && !g.routed) { cur = g; break; }
        if (cur) {
          const c = cur.center();
          // 打って出の組（hunt）は口（本人の持ち場から約四十六歩）で生まれるので、四十歩で解くと出たとたんに狙いが消えた（11/18 クラウドす：⑤の本人の討ち取り0）
          if (cur.order !== 'attack' || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 62) cur.focus = null;
        } else {
          let best = null, bd = 25;
          for (const g of rt.army.groups) {
            if (g.team !== 1 || !g.count || g.routed || g.focus || g.order !== 'attack' || (g.fixed && g.order !== 'attack')) continue;
            const us = g.units.filter((u) => u.alive);
            if (!us.length || us.filter((u) => u.type === 'gun' || u.type === 'bow').length * 2 > us.length) continue;
            const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
            if (d < bd && !rt.army.wallBetween(c, -1, P.pos, false)) { best = g; bd = d; }
          }
          if (best) best.focus = P;
        }
      }
    }
    // 11/28 21:00 UTC 持ち主（K564）：段3・段5 の山（携帯の本物の兵 277〜285・描かずの流し三本）は、寄せの新手と打って出が立つ時に後ろの味方がそのまま残る分。
    //   三秒ごとに、上限＋二十を越えた分だけ本人から百三十m（足りなければ九十m）より遠く斬り合っていない名の無い味方を外す（sallyFromReserve と同じ手）
    // 11/29 09:55 UTC 持ち主（K564）：五秒ごとの数えで開戦 273（2秒）・③の小段 275（158秒）＝決めの 270 越えが残った → 開戦から⑧まで、二秒ごとに上限＋十五（265）で空ける（遠い名無しの味方だけ・前線と斬り合いは減らさない）
    if (isTouch && F.step >= 0 && F.step <= 8 && !F.ending && (F._roomT || 0) <= rt.t) { roomFar(rt, 0); if (F.step >= 6) sallyHome(rt); F._roomT = rt.t + 0.5; }   // 11/30 クラウドし（K659）：二秒→半秒ごと（新手が立った一瞬の越えを次の半秒で戻す）
    // 11/13 K285/K286：歩いて近づく間ずっと、前 60m に本物が 40 人以上（足りなければ前 45m に新手の備。depth_reserve.js frontFill）
    // 12/05 07:50 UTC クラウド b_osaka 持ち主（K564）：携帯の一秒ごとの数えで前田の新手（二十一人）が 235→256（325秒）・249→255（84秒）＝共通の空きの見積り十四より大きい組。
    //   新手の一組の人数（味方二十一・敵は三十二まで）を room で渡し、空かない時は足さない（前線と斬り合いは減らさない）
    frontFill(rt, { room: isTouch ? 32 : undefined, active: () => F.step >= 1 && F.step <= 5 && !F.ending,
      // 真田方は丸の内（塀の内）にだけ。柵の外の野に置くと史実に無い打って出になり、本人を斬り続けて倒した（11/13 クラウドせ act bot：598秒 受傷350 全部この新手）
      enemy: (r, at, face) => Math.hypot(at.x - C.x, at.z - C.z) > WALL_R - 4 ? null : enemyGroup(r, { fixed: true, faction: 'toyotomi', name: '真田の新手', anchor: at, facing: face, width: 18, aggro: 3, seekRange: 5, order: 'hold', morale: 100, noRout: true, ...(K11FFQ && isTouch && rt.t > 20 ? { queue: (g) => { if (g._afterFull) g._afterFull(); } } : {}) }, dress([uS(6), uA(20), uG(6)], SANADA)),
      // 12/12 クラウド 真田丸の持ち主（全アカウント最優先の重さ）：_f19（描かず・iPhone 横の真似）で 217秒『前田の新手』二十一人を一コマで作り 51ms
      //   → 携帯の戦の途中は一コマ二人ずつ組み、揃った時に塀・柵の箱の外へ（関ヶ原 spread21 と同じ。数・並び・強さは同じ）。?k11ffq=0 で前
      ally: (r, at, face) => allyGroup(r, { fixed: true, faction: 'tokugawa', name: '前田の新手', anchor: at, facing: face, width: 14, aggro: 3, seekRange: 5, order: 'hold', noRout: true, fullStrength: true, formation: 'yari', ...(K11FFQ && isTouch && rt.t > 20 ? { queue: (g) => { if (g._afterFull) g._afterFull(); } } : {}) }, dress([uS(4), uA(14), uG(3)], MAEDA)) });
    // 櫓の射手は櫓の床に立たせ、床から動かさない（11/6 BV の写真で塀の上に浮いた）
    for (const u of F.towerU) {
      // 倒れ中・搬送中の者まで床へ戻すと、負傷離脱の位置を毎コマ上書きする。
      // 12/19 10:25 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1002-2・790秒 end ★「兵が一息で飛んだ」櫓の鉄砲 (13,-13)・(25,-25)→(29,-39)）：
      //   和議（k11/wagi.js）の撃ち方やめで全員に noTarget が付き、ここの床への留めが外れて、櫓の床の撃ち手が塀に押し出されて飛んだ
      //   → 和議で鎮まった組（group.peaceful）の noTarget では留めを外さない（暗転で抜くまで床に立つ・?k11tw=0 で前）
      // 01/02 04:10 UTC クラウド 真田丸の一時間の持ち主（b_osaka の持ち主のせっかち 0322・0328 で「後ろ向きに進む兵 4（小櫓の鉄砲 hold）」）：
      //   ここで床へ戻すのは army の update の後なので、その間に組の持ち場（小櫓の組は一つの組で、持ち場は正面の真ん中）へ歩む mv が残り、外を向いたまま後ずさる兵に数えられていた
      //   → 床に立つ間は u.perch（units.js の櫓の留め：army の中で pos と mv を零に）も付け、留めを外す訳（倒れ・傷・和議でない noTarget・床を離れた）の時は perch も外す。数・強さ・湧き・描く物は同じ・?k11tp=0 で前
      const k11tp = !/[?&]k11tp=0/.test(globalThis.location?.search || '');
      if (!u.alive || u.gone || u.dying || u.downed || u.woundOut || u.evacuatedWound || UX(u)._twOff || u.noTarget && !(u.group?.peaceful && !/[?&]k11tw=0/.test(globalThis.location?.search || ''))) { if (k11tp && u.perch && UX(u)._k11tp) { u.perch = null; UX(u)._k11tp = false; } continue; }
      // 12/19 10:40 UTC 同じ持ち主（act bot --mobile 描かず 1012-2・811秒 ★ 櫓の鉄砲 (-27,-34)・(-26,-22)→(-29,-40)＝櫓の床へ一息に戻る）：
      //   傷で床を降りて丸の内へ運ばれた撃ち手が、傷が明けた所でここの留めに六〜十八m 引き戻されていた
      //   → 床から三m より離れた撃ち手は床へ戻さず、丸の内の兵としてその場に残す（数・強さは同じ・?k11tw=0 で前）
      // 01/02 04:20 UTC 同じ持ち主（せっかち 0408 二本の探り：後ろ向きの小櫓の鉄砲は床から 9.3m・一度も床に立っていない者＝生まれの置き直しで床に着く前に三m の外へ出て、下の「床を離れた」扱いで放たれ、組の持ち場へ後ずさり続けた）
      //   → 一度も床に立っていない者は放たず、床も今の所も画面の外になった時に床へ据える（画の中の間は触らずに待つ・?k11tp=0 で前）
      if (k11tp && !UX(u)._twOn && Math.hypot(u.pos.x - u.tower.x, u.pos.z - u.tower.z) > 3) { if (inViewSpot(rt, u.pos.x, u.pos.z) || inViewSpot(rt, u.tower.x, u.tower.z)) continue; u.pos.x = u.tower.x; u.pos.z = u.tower.z; }
      if (!/[?&]k11tw=0/.test(globalThis.location?.search || '') && Math.hypot(u.pos.x - u.tower.x, u.pos.z - u.tower.z) > 3) { UX(u)._twOff = true; continue; }
      if (k11tp) UX(u)._twOn = true;
      const y = rt.world.heightAt(u.tower.x, u.tower.z) + 2.5;
      u.pos.x = u.tower.x; u.pos.z = u.tower.z; u.pos.y = y;
      u.mesh.position.y = y;
      if (k11tp && (!u.perch || UX(u)._k11tp)) { const P = u.perch || (u.perch = { x: 0, y: 0, z: 0 }); P.x = u.tower.x; P.z = u.tower.z; P.y = y; UX(u)._k11tp = true; if (u.mv) { u.mv.x = 0; u.mv.z = 0; } }
    }
    // 本陣で指揮する信繁は持ち場から動かない
    if (F.nobuShown) { const u = F.nobu.units.find((q) => q.name === '真田信繁'); if (u && u.alive && u.anchorPos) { u.pos.x = u.anchorPos.x; u.pos.z = u.anchorPos.z; } }
    k11Itsuwa(rt, dt, K11_ITSU);   // 12/10 クラウドか：本の逸話（k11/itsuwa.js・docs/books/osaka_fuyu.md）
    if (F.ending) return;
    depthTick(rt, dt);
    this.sasaTick(rt);
    F.slowT = (F.slowT || 0) - dt;
    const slow = F.slowT <= 0;
    if (slow) {
      F.slowT = 0.4;
      // 柵の外の際に挟まった兵を外へ滑らせる：行き先が遠いのに八秒動けない者（柵の支柱に馬の頭を向けたまま回れない騎馬の将など）。
      //   11/11 bot act：本多政重が西の口の脇 (-43.7,-14.1) で三百秒余り・伊木遠雄の隊が口の外 (-41,-10) で二十秒余り、どの行き先へも動けなかった
      for (const u of rt.army.units) {
        if (!u.alive || u.isPlayer || u.isStruct || u.gone || u.fleeing || u.downed || u.woundOut || u.climb || u.perch || u.tower || !u.group || (u.group.fixed && u.group.order !== 'attack') || u.group.stay) continue;   // 放たれた新手（fixed のまま attack）も滑らせる（11/14 クラウドし act bot：前田の新手 (-45,-22) で16回）
        let mt = u.moveTo;
        const r = rOf(u.pos.x, u.pos.z);
        // 追従先への道が塞がると、共通の避け足は現在地を返す。本来の持ち場で詰まりを測る。
        if (u.group.isPlayerSquad && u.group.order === 'follow' && (!mt || Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 0.8)) {
          mt = u.group.slotPos(u.slot, u.group.initial, UX(u)._sanadaFollow || (UX(u)._sanadaFollow = { x: 0, z: 0 }));
        }
        const S = UX(u)._skF || (UX(u)._skF = { x: u.pos.x, z: u.pos.z, t: 0 });
        // 柵に貼り付いた者は、行き先が四歩の内でも滑らせる（11/15 クラウドす act bot：前田の新手 (-45,-24) が柵の際 r46 で、四歩先の持ち場 (-45,-20) へ出られず12回）
        // 11/18 クラウド kaito2（K365・まとめの枝の act bot）：狙いの相手に pos の無い物（柵・建物の的）が入ると TypeError で戦が止まり失敗した。pos のある時だけ測る
        const mtD = mt ? Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) : 0;
        if (!mt || r < FENCE_R || r > FENCE_R + 10 || u.atk || u.swing || (u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < (u.range || u.reach || 2) + 2) || (mtD < 4 && r > FENCE_R + 1.5) || mtD < 0.8 || Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 0.6) { S.x = u.pos.x; S.z = u.pos.z; S.t = 0; continue; }
        S.t += 0.4;
        if (S.t < 8) continue;
        // 行き先への直の道が柵を横切る時は、外へ押し出すだけだと同じ所へまた貼り付く（行き先 (-9,17)）→ 柵の外六歩の輪に沿って、行き先の側へ回す
        let cross = false;
        if (mtD > 4) for (let k = 1; k < 8 && !cross; k++) { const t = k / 8; cross = rOf(u.pos.x + (mt.x - u.pos.x) * t, u.pos.z + (mt.z - u.pos.z) * t) < FENCE_R; }
        const a0 = angOf(u.pos.x, u.pos.z);
        let a = a0;
        if (cross) { let da = angOf(mt.x, mt.z) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); a = a0 + Math.sign(da) * Math.min(Math.abs(da), 0.12); }
        let q = polar(a, FENCE_R + (cross ? 5.5 : 6.5)), dx = q.x - u.pos.x, dz = q.z - u.pos.z, d = Math.hypot(dx, dz);
        // 柵の外の輪の上で、前を味方・土塁の鉄砲衆に塞がれて止まる者は、少し外へ膨らみながら行き先の側へ回す
        //   （11/15 クラウドさ act bot：西の土塁の脇 (-50,-26) で行き先 (-50,-53) へ出られず・(-39,-9) で正面 (1,11) へ回れず、20秒動かない18回）
        if (!cross && (d < 0.3 || r > FENCE_R + 6)) {
          let da = angOf(mt.x, mt.z) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
          q = polar(a0 + Math.sign(da) * Math.min(Math.abs(da), 0.08), Math.min(FENCE_R + 10, r + 1.5));
          dx = q.x - u.pos.x; dz = q.z - u.pos.z; d = Math.hypot(dx, dz);
        }
        if (d < 0.3) { S.t = 0; continue; }
        const k = Math.min(1, 0.4 / d);
        // 回り道の補助でも柵・石垣・建物を越えない。通れる短い一歩だけ動かす。
        const next = UX(u)._sanadaStep || (UX(u)._sanadaStep = { x: 0, z: 0, y: 0 });
        next.x = u.pos.x + dx * k; next.z = u.pos.z + dz * k; next.y = u.pos.y;
        // 真っ直ぐの一歩が塞がる時は、斜め・横の一歩も試す（11/16 クラウドす act bot：西の口の外 (-41,-11) の前田の新手が
        //   行き先 (-14,6) へ二十秒動けず3回。外への一歩が味方と口の脇の柵に塞がれ、毎回やめていた）
        if (!localClear(rt.army, u.pos, next)) {
          let ok = false;
          for (const da of [0.7, -0.7, 1.5, -1.5]) {
            const cs = Math.cos(da), sn = Math.sin(da);
            next.x = u.pos.x + (dx * cs - dz * sn) * k; next.z = u.pos.z + (dx * sn + dz * cs) * k;
            if (rOf(next.x, next.z) >= FENCE_R + 0.5 && localClear(rt.army, u.pos, next)) { ok = true; break; }
          }
          if (!ok) continue;
        }
        u.pos.x = next.x; u.pos.z = next.z; S.x = u.pos.x; S.z = u.pos.z;
        u.heading = Math.atan2(mt.x - u.pos.x, mt.z - u.pos.z);
        if (u.stk) { u.stk.d = 0; u.stk.n = 0; }
      }
      // 兵を皆失って将一人になった二の手は、柵の前に残らず竹束の陣へ下がる（将は討たれない作りで、兵の無い馬上の将が
      //   柵の 15m 外で敵を前に立ち尽くした。11/18 夜50-45 act bot：本多政重の二の手 n=1 が (3,25)(2,25)(6,29)(4,44) で4回）
      for (const g of [F.yam, F.second]) {
        if (!g || !g.count || g.routed || F.step < 2) continue;
        // 撤収の途中で行き先だけ失った組は、下知を戻して竹束の陣へ向かわせる。
        if (F.step >= 6 && g.order === 'move' && g.keepMoveOrder && !g.dest && !g._arcWalk && !g._ringOut) {
          withdraw(g, { x: RETREAT.x + (g === F.yam ? -8 : 8), z: KW.wz(RETREAT0.z + 6) });
        }
        const men = g.units.some((u) => u.alive && !u.gone && u.type !== 'busho');
        // 後詰めが兵を足して組が立ち直ったら（共通の補い）、竹束の陣から寄せの列へ戻る
        if (g.spent) { if (men && F.step <= 5 && !F.ending) { g.spent = false; g.stay = false; g.peaceful = false; g._arcWalk = false; g.order = 'hold'; g.anchor = { x: RALLY.x + (g === F.yam ? -8 : 8), z: KW.wz(RALLY0.z + 6) }; g.dest = null; g.keepMoveOrder = false; } continue; }
        if (men) continue;
        g.spent = true; g.stay = true; g._arcWalk = false;
        withdraw(g, { x: RETREAT.x + (g === F.yam ? -10 : 10), z: KW.wz(RETREAT0.z + 8) });
        g.peaceful = true;
      }
      // 退いた先に着いた柵を破る組・将一人の組は move のまま行き先で立ち尽くさず、hold で控える（次の打つ下知・戻りの下知が来るまで）
      //   （11/18 夜50-45 act bot：柵を破る組の残り一人が退き先 (18,42)(-63,2) で move のまま 20秒止まり 1回に4回）
      //   11/18 15:00 UTC クラウド 持ち主 act bot：整理の段で左右へ分けた前田の後の手・富田の組が竹束の陣の手前 (-33,83) に着いても move のまま止まった（366〜371秒）→ 退いて着いた後の手も hold へ
      for (const g of [...(F.rams || []), F.yam, F.second, F.flankAid, ...(F.oldAids || []), ...(F.jam || []), ...(F.waves || []), ...(F.surge || [])]) {
        // 整理した後の手が持ち場のまま行き先を失った時も、撤収の下知を一度だけ戻す。
        if (F.step >= 6 && g && g.tidied && g.count && !g.routed && g.order === 'hold' && !g.dest && !g._retreatRestored) {
          g._retreatRestored = true;
          const c = g.center();
          withdraw(g, { x: Math.max(RETREAT.x - 24, Math.min(RETREAT.x + 24, c.x)), z: KW.wz(RETREAT0.z + 14) });
        }
        // 撤収中に行き先を失った後の手は、竹束の陣への下知を戻す。
        if (F.step >= 6 && g && g.count && !g.routed && g.order === 'move' && g.keepMoveOrder && !g.dest && !g._arcWalk && !g._ringOut) {
          const c = g.center();
          withdraw(g, { x: Math.max(RETREAT.x - 24, Math.min(RETREAT.x + 24, c.x)), z: KW.wz(RETREAT0.z + 14) });
        }
        if (!g || !g.count || g.routed || g.order !== 'move' || !g.dest || !(g.stay || g.spent || g.keepMoveOrder && (g.tidied || F.step >= 6 || (F.rams || []).includes(g) && !g._arcWalk && !g._ringOut))) continue;
        const c = g.center();
        // 整理で分けた組は竹束の列の端に掛かって行き先の六歩手前で止まる（11/18 15:10 act bot：富田の組 (-31,81)・行き先 (-34,86)）→ 八歩内なら着いた物とし、今いる所で控える
        const near8 = g.tidied && Math.hypot(c.x - g.dest.x, c.z - g.dest.z) <= 8;
        if (!near8 && Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 5) continue;
        g.order = 'hold'; g.anchor = near8 ? { x: c.x, z: c.z } : { x: g.dest.x, z: g.dest.z }; g.keepMoveOrder = false;   // dest は残す（_arcWalk が読む）
        for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      }
      // 11/18 17:25 UTC クラウド kaito2 持ち主 act bot：本多政重の二の手（兵一〜二人）が (-24,7)・(17,66)・(13,78)、柵を破る組（二人）が (1,9) で
      //   move・keep のまま行き先無し／着いて待つで二十秒立った（231・296・326・451秒）。上の「着いたら控え」は ⑤ までは stay・spent の組しか見ない
      //   → 二の手と柵を破る組は、敵と組まずに十二秒その場から動かなければ、今いる所で控える（次の下知が来れば元どおり動く）
      //   山崎長徳の組も、弧を歩く間（_arcWalk）でなければ同じ（同 act bot：兵一人の組が (-12,41) で move・keep のまま 296・316秒）
      if (!F.ending) for (const g of [F.second, F.yam, F.flankAid, ...(F.oldAids || []), ...(F.rams || []), ...(F.step >= 6 ? [...(F.waves || []), ...(F.jam || []), ...(F.surge || [])] : [])]) {
        if (!g || !g.count || g.routed || g.order !== 'move' || !g.keepMoveOrder || g._arcWalk) { if (g) g._stK = null; continue; }
        // 行き先を失った組は、戦闘中の兵がいても移動命令のまま立ち尽くさない。
        if (!g.dest && !g._ringOut && F.step < 6) {
          const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = false; g._stK = null;
          for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
          continue;
        }
        const c = g.center(), K = g._stK;
        // 遠い敵を狙ったままでも戦闘中とは数えない。退き先で止まった一人の柵破りが、届かない敵を見続けて控えに替われなかった。
        if (!K || Math.hypot(c.x - K.x, c.z - K.z) > 1.5 || g.units.some((u) => u.alive && (u.atk || u.swing || u.target?.alive && u.target.team !== g.team && u.target.pos && Math.hypot(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) < 8))) { g._stK = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - K.t < 12) continue;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = false; g._stK = null;
        for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      }
      // 11/18 17:30 UTC 同じ回 act bot：柵を破る組（四人）が ⑤ で打つ柵が討たれぬ作り（invuln）に替わった後、assault のまま狙いが無く (1,11) で二十秒立った（321秒）
      //   → 狙いの無い assault が十秒続けば、近くの打てる柵へ付け替える。打てる柵が無ければ今いる所で控える
      if (!F.ending) for (const g of F.rams || []) {
        if (!g || !g.count || g.routed || g.order !== 'assault' || (g.assault && g.assault()) || g.units.some((u) => u.alive && !u.gone && !u.woundOut && !u.downed && !u.dying && (u.atk || u.swing || u.target?.alive))) { if (g) g._noT = null; continue; }
        if (g._noT == null) { g._noT = rt.t; continue; }
        if (rt.t - g._noT < 10) continue;
        g._noT = null;
        const c = g.center();
        let T = null, bd = 40;
        for (const f of F.fence) { if (!f.alive || f.invuln) continue; const d = Math.hypot((f.seg[0] + f.seg[2]) / 2 - c.x, (f.seg[1] + f.seg[3]) / 2 - c.z); if (d < bd) { bd = d; T = f; } }
        if (T) ramOrder(g, T);
        else { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.assault = null; }
      }
      // 下がる途中で竹束・味方に引っ掛かって動けない将一人の組（馬が回れない）は、通れる短い一歩で脇へ抜ける
      //   （11/18 夜50-45 act bot：本多政重 n=1 が (-19,42) で move のまま 40秒）
      //   ⑥⑦で竹束の陣の裏へ退く柵を破る組・後の手も、竹束の列の端に引っ掛かって止まった（同 act bot：柵を破る組 n=3 が (1,82) で 40秒）
      for (const g of [F.yam, F.second, ...(F.step >= 6 ? [...(F.rams || []), ...(F.waves || []), ...(F.jam || []), ...(F.surge || [])] : [])]) {
        if (!g || !g.count || g.routed || g.order !== 'move' || !g.dest || !(g.spent || g.keepMoveOrder && F.step >= 6)) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.downed || u.dying || u.fleeing || u.woundOut || u.isPlayer || u.atk || u.swing) continue;
          const S = UX(u)._spF || (UX(u)._spF = { x: u.pos.x, z: u.pos.z, t: 0 });
          if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 0.6) { S.x = u.pos.x; S.z = u.pos.z; S.t = 0; continue; }
          S.t += 0.4;
          if (S.t < 6) continue;
          const dx = g.dest.x - u.pos.x, dz = g.dest.z - u.pos.z, d = Math.hypot(dx, dz);
          if (d < 3) continue;
          const nx = UX(u)._spStep || (UX(u)._spStep = { x: 0, z: 0, y: 0 });
          for (const da of [0, 0.7, -0.7, 1.5, -1.5]) {
            const cs = Math.cos(da), sn = Math.sin(da);
            nx.x = u.pos.x + (dx * cs - dz * sn) * 0.6 / d; nx.z = u.pos.z + (dx * sn + dz * cs) * 0.6 / d; nx.y = u.pos.y;
            if (localClear(rt.army, u.pos, nx)) { u.pos.x = nx.x; u.pos.z = nx.z; u.heading = Math.atan2(dx, dz); break; }
          }
        }
      }
      // 本人の組へ「かかれ」を出しても、狙う敵が柵・塀の内（破れ口が無い）なら届かない。柵の外で二十秒余り立ち尽くした
      //   （11/14 クラウドゆ act bot：味方の新六ら (25,2)・(24,19) で「行き先があるのに20秒動かない」132回）→ 本人に付いて来る形へ戻す
      if (!F.trapped) for (const g of rt.squadGroups || []) {
        if (!g.count || g.order !== 'attack') continue;
        const f = g.focus, fp = f && (f.pos || (f.center && f.center()));
        const c = g.center();
        const inner = (q) => q && rOf(q.x, q.z) < FENCE_R - 2;
        const out = rOf(c.x, c.z) > FENCE_R;
        const blocked = out && (inner(fp) || g.units.some((u) => u.alive && !u.gone && (inner(u.target?.pos) || inner(u.moveTo))));
        if (!blocked) { g._skIn = 0; continue; }
        g._skIn = (g._skIn || 0) + 0.4;
        if (g._skIn < 4) continue;
        g._skIn = 0;
        g.order = 'follow'; g.focus = null; g.assault = null;
        for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
      }
      // 味方の組（新手・先手）も、柵の内の敵や柵の線の上の行き先へ向かって柵の外で立ち尽くす（11/14 クラウドゆ act bot：
      //   前田の新手 (-43,-61) が attack で 65回・山崎長徳の組 (-45,-24) が move で行き先まで 2m のまま 82回）→ 柵の外六歩に持ち場を替えて射撃で援ける
      for (const g of rt.army.groups) {
        // 丸の内の真田の新手（frontFill の備）は、柵の外の寄せ手が十八歩に来ると斬り合いへ解かれ、塀の内で attack のまま立ち尽くした
        //   （11/14 クラウドゆ act bot：(-27,-33)・(-17,-55) で 36〜67回）。move のまま (-26,-24) で20秒立つ新手も同じ扱い（11/14 クラウドる act bot 35回）。柵が破れるまでは狭間の持ち場で撃つ
        if (g.team === 1 && g.count && (g.order === 'attack' || g.order === 'move') && !g.sortie && (g._far || g._rsv || g.isReserve || g.name === '真田の新手')) {
          const c = g.center();
          if (rOf(c.x, c.z) < FENCE_R - 2) { g.order = 'hold'; g.fixed = true; g.stay = false; g.keepMoveOrder = false; g.width = Math.min(g.width || 8, 8); g.anchor = { x: c.x, z: c.z }; g.dest = null; g.fire = F.step < 6; if (F.step >= 6) g.home = true; for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; } }
          continue;
        }
        if (F.trapped || g.team !== 0 || !g.count || g.routed || (g.fixed && g.order !== 'attack') || g.stay || g.home || (rt.squadGroups || []).includes(g) || F.rams.includes(g)) continue;
        // 11/18 クラウド 持ち主 act bot（256秒）：弧を歩き終えて hold に替わった山崎長徳の組（keep のまま・横一列22歩）の持ち場が柵の内へ掛かり、
        //   (-35,2) で二人が二十秒立った → keep の残る hold も、持ち場が柵の内の者だけを詰まりに数える
        const holdK = g.order === 'hold' && g.keepMoveOrder && !g.fixed;
        if (g.order !== 'attack' && g.order !== 'move' && !holdK) continue;
        let stuck = 0, n = 0;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.woundOut || u.downed) continue;
          n++;
          const r = rOf(u.pos.x, u.pos.z), mt = u.moveTo;
          // 柵の外十四〜十八歩で狙いの無いまま attack で立つ一人の組も拾う（11/16 クラウドす act bot：(-36,9) r61 で491〜592秒に6回）
          // 11/19 07:20 クラウド kaito2 持ち主 act bot 221秒：西の脇の外 (-68,-22) r70 で depth_reserve の味方の新手十一人が狙いの無い attack のまま二十秒立った
          //   （十八歩の外は拾っていなかった）→ 狙いの無い attack だけは三十歩まで拾う
          if (r < FENCE_R - 0.5 || r > FENCE_R + (g.order === 'attack' && !u.target ? 30 : 18) || u.atk || u.swing || Math.hypot(u.vel.x, u.vel.z) > 0.15) continue;
          // 狙う敵の無いまま attack で立つ者も詰まりに数える（11/14 クラウドし act bot：放たれた前田の新手が柵の外八〜十一歩 (-36,0)・(-55,-24) で行き先ありのまま13〜16回）
          // 11/18 クラウド イ四・難（台帳 K362 の残り）：放たれた前田の新手が柵の内（塀の内）の鉄砲衆を狙ったまま、柵が破れる前の柵の外で attack のまま20秒立った（3回に1回）
          //   → 柵の内の狙いも詰まりに数え、柵の外六歩の持ち場で撃って援ける形へ（柵が破れた後＝F.trapped は上で外れる）
          const tIn = g.order === 'attack' && u.target?.pos && rOf(u.target.pos.x, u.target.pos.z) < FENCE_R - 2;
          if (holdK ? (mt && rOf(mt.x, mt.z) < FENCE_R + 1) : (tIn || (g.order === 'attack' && !u.target) || (mt && (rOf(mt.x, mt.z) < FENCE_R + 1 || Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 4)))) stuck++;
        }
        if (!n || stuck * 2 < n) { g._skF = 0; continue; }
        g._skF = (g._skF || 0) + 0.4;
        if (g._skF < 6) continue;
        g._skF = 0;
        const c = g.center(), q = polar(angOf(c.x, c.z), FENCE_R + 6);
        if (g.order === 'move' && g.dest && rOf(g.dest.x, g.dest.z) > FENCE_R + 4) { for (const u of g.units) { u.moveTo = null; u.aiT = 0; } continue; }
        g.order = 'hold'; g.focus = null; g.fire = true; g.dest = null; g.anchor = q;
        // 横の列は柵に沿わせ（丸へ向く）、幅を詰めて持ち場が柵の内へ掛からないようにする
        if (holdK) { g.facing = Math.atan2(C.x - q.x, C.z - q.z); g.width = Math.min(g.width || 12, 12); g.keepMoveOrder = false; g._arcWalk = false; }
        for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
      }
      // 11/18 クラウド 持ち主 act bot（474秒）：退く下知（withdraw）で行き先に着いた味方の組が、move の下知のまま行き先で立ち尽くした
      //   （本多政重の二の手 n=9 が篠山の北の麓 (19,36) で421・441秒・後の手が竹束の陣の裏 (-1,109) で466・486秒）→ 着いたら城へ向いて構えて立つ
      for (const g of rt.army.groups) {
        // 攻めの段の行き先（柵の前で取り付く後の手・弧を歩く組・輪の外へ出る組）は触らない。退く段（⑥⑦）で柵から遠い行き先だけ
        if (F.step < 6 || g.team !== 0 || !g.count || g.routed || g.order !== 'move' || !g.keepMoveOrder || !g.dest || g._arcWalk || g._ringOut || (rt.squadGroups || []).includes(g)) continue;
        if (rOf(g.dest.x, g.dest.z) < FENCE_R + 12) continue;
        if (Math.hypot(g.anchor.x - g.dest.x, g.anchor.z - g.dest.z) > 0.5) continue;
        const c = g.center();
        if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 5) continue;
        g.order = 'hold'; g.anchor = { x: g.dest.x, z: g.dest.z }; g.facing = Math.PI;   // dest は残す（西の土塁へ弧を歩く組 _arcWalk は dest を読む）
      }
      // 真田は近づくまで撃たない：寄せ手（本人・先手・二の手）が柵の十五歩まで来たら撃ち始める
      if (!F.fireOn && F.begun && F.step >= 2) {
        let rmin = rOf(rt.player.u.pos.x, rt.player.u.pos.z);
        for (const g of [F.yam, F.second]) if (!gone(g)) { const c = g.center(); rmin = Math.min(rmin, rOf(c.x, c.z)); }
        if (rmin < FENCE_R + 15) this.openFire(rt);
      }
      // 篠山の段の前でも、丸に近づいた主人公は撃たれる（段より先に一人で寄っても無双させない）
      if (!F.fireOn && F.begun && F.step < 2 && rOf(rt.player.u.pos.x, rt.player.u.pos.z) < FENCE_R + 22) this.openFire(rt);
      // 口へ引いた真田の兵は、口に着いたら丸の内へ入ったものとして片付ける。
      //   口の外の際に立ち続けると口を塞ぎ、退く本人の組が五m先の敵に構えたまま (-41,-13) で二十秒余り止まった（11/11 bot act）
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.home || !g.count || !g.dest) continue;
        const pq = [PORT(-1), PORT(1)].find((q) => Math.hypot(q.x - g.dest.x, q.z - g.dest.z) < 0.5);
        if (!pq) continue;
        // 12/26 13:30 UTC クラウド 真田丸の持ち主（一番の禁止「映る兵が近づくと消える」）：口に着いた名無しは映っていれば消さず、
        //   その組ごと口の内の持ち場（名のある将と同じ所）へ入れて守らせる。映っていない者だけ片付ける。?k11pv=0 で前
        let seenAt = false;
        for (const u of [...g.units]) if (u.alive && !u.gone && !u.name && Math.hypot(u.pos.x - pq.x, u.pos.z - pq.z) < 4) { if (K11PV && seenNow(rt, u)) seenAt = true; else rt.army.despawn(u); }
        if (seenAt && !g._inGate) {
          g._inGate = true;
          const q = polar(Math.sign(angOf(pq.x, pq.z)) * (GATE - 0.12), WALL_R - 6);
          g.order = 'hold'; g.fixed = true; g.stay = true; g.dest = null; g.anchor = q; g.aggro = 4;
          for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
          continue;
        }
        // 11/18 クラウド act bot（459秒）：名のある将（真田大助・伊木遠雄）は片付けないので、口の外で move のまま六秒以上立ち尽くし、
        //   追った本人が口の内の槍衆に囲まれて倒れた（580秒）→ 口に着いた将は口の内の持ち場（槍衆の脇）へ入れて、そこで守らせる
        if (!g._inGate && g.units.some((u) => u.alive && !u.gone && u.name && Math.hypot(u.pos.x - pq.x, u.pos.z - pq.z) < 5)) {
          g._inGate = true;
          const q = polar(Math.sign(angOf(pq.x, pq.z)) * (GATE - 0.12), WALL_R - 6);
          g.order = 'hold'; g.fixed = true; g.stay = true; g.dest = null; g.anchor = q; g.aggro = 4;
          for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
        }
      }
      // 砦を守る AI：打って出た兵は、柵から四十歩より先へは追わず、口へ戻って口を守る
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.count || g.routed || g.home || F.k652m === 'on') continue;   // K674 続きの段の寄せ手は丸へ引かせない
        if (g.order !== 'attack' || (g.seekRange || 0) < 40 || g._k1497) continue;   // K1497 ⑥の追い縋る槍は本人へ懸かったまま（上の k1497s6）
        const c = g.center();
        // 丸の内に居る新手（待つ備から出た組）は口へ「戻す」と塀の内から出られず move のまま立ち尽くした（11/14 クラウドゆ act bot：(16,-67)・(-6,-56) で 71〜75回）→ その場で狭間を守る
        if (rOf(c.x, c.z) < FENCE_R - 2) { if (F.step >= 6) { g.home = true; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.fire = false; g.aggro = 0; for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; } } continue; }
        if (rOf(c.x, c.z) > FENCE_R + 40 || (F.step >= 6 && rt.t - (F.backT || F.sortieT || rt.t) > 20)) {
          // 鉄砲も撃ち方をやめて丸へ引く。射撃命令が残ると帰還より狙い直しを優先する。
          g.home = true;
          withdraw(g, PORT(c.x < C.x ? -1 : 1));
          g.aggro = 0;
        }
      }
      this.rescueTick(rt);
    }
    // 塀と櫓の鉄砲は、柵の前の寄せ手の群れを狙う（横矢）
    F.aimT = (F.aimT || 0) - dt;
    if (F.aimT <= 0 && F.fireOn) {
      F.aimT = 1.5;
      const pool = [...(F.surge || []), ...F.rams, ...(F.waves || []), ...(F.jam || []), ...(F.stranded || []), F.second, F.yam].filter((g) => g && g.count);
      const P = rt.player.u;
      for (const sg of F.fireGroups) {
        if (!sg || !sg.count || sg.routed || sg.home || !sg.fire) continue;
        const c = sg.center();
        let best = null, bd = 58;
        // 搬送済みの兵は古い座標が残るため、生存だけで狙うと射撃が空振りし続ける。
        for (const g of pool) for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.evacuatedWound && !u.noTarget) { const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < bd) { bd = d; best = u; } }
        // 近づいた主人公は必ず狙う（十四8）。出世するほど狙われる（一4）
        const dp = P.alive ? Math.hypot(P.pos.x - c.x, P.pos.z - c.z) : 1e9;
        if (dp < 62 && (dp < 30 || Math.random() < 0.55 + 0.05 * Math.min(6, rt.G?.rank || 0))) best = P;
        sg.focus = best;
      }
    }
    // 櫓の鉄砲は、丸の前に出た主人公を狙い撃つ（十四8）。弾は本物の玉で、竹束・柵・塀に当たれば止まる
    F.snipeT = (F.snipeT || 0) - dt;
    const PU = rt.player.u;
    if (F.backing && F.backStep !== F.step) F.backing = false;   // 退きの段が途中で切り替わった時に残さない
    // 11/22 14:15 UTC クラウド 真田丸の持ち主（act bot --mobile 618秒 倒れ：⑥「攻撃中止」で麓へ退く間に櫓の狙い撃ちで命90→12・529〜603秒に五発）：
    //   ⑥は塀と櫓が追い撃ちを控える段（collapse）なのに、櫓の狙い撃ちだけ止まっていなかった。⑥の間は狙い撃たない（⑦の撤収戦の鉄砲はそのまま）
    if (F.retreatTo && (rt.t - F.retreatT > 30 || Math.hypot(PU.pos.x - F.retreatTo.x, PU.pos.z - F.retreatTo.z) < 14)) F.retreatTo = null;
    // K752（12/05 kaito「なんで目の前にいるのに撃たれないの」）：塀の際（上の段）と空堀の底は、狭間の筒先から見て塀の笠木と切岸の土の陰になり、
    //   二十秒に十五発撃たれても当たりは〇〜一発（死角）だった。塀の際・空堀の中に居る間は、狭間の衆（塀の内の鉄砲・西と東の鉄砲衆）も櫓と一緒に真下を狙い、
    //   弾は狭間から下へ向けた筒の先（的の三m 手前の筋の上）から飛ばす。居続けるほど狙いが詰まる（十秒で間が半分）。K751 の西の十字射撃は変えない。?k752=0 で前
    const inPit = K752_ON && PU.alive && F.step !== 6 && (() => { const r = rOf(PU.pos.x, PU.pos.z); return r > WALL_R + 0.5 && r < STEP2.r1 + 1.5 && Math.abs(angOf(PU.pos.x, PU.pos.z)) < SPAN + 0.1; })();
    F.pitT = inPit ? (F.pitT || 0) + dt : 0;
    if (F.fireOn && F.snipeT <= 0 && PU.alive && !PU.invuln && F.step !== 6 && !F.retreatTo) {
      const rp = rOf(PU.pos.x, PU.pos.z), ap = Math.abs(angOf(PU.pos.x, PU.pos.z));
      // 12/05 11:35 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 1115-3：③「西へ回り込め」の入りに正面の前 (15,22) で櫓と塀に二十七・二十五ずつ撃たれ、
      //   命三割の下限で手当てと退きを繰り返して西へ一歩も行けず、③の小段が皆刻限で流れて討ち取り0）→ ③の槍が出るまでは、半ば（四割五分）を割った者を櫓は狙い撃たない
      //   （塀の一斉射・狭間の鉄砲はそのまま。手当てして西へ回る間を残す。?k11s3=0 で前の二割二分）
      const s3Spare = F.step === 3 && !F.s3Push && !/[?&]k11s3=0/.test(globalThis.location?.search || '');
      if (rp < 64 && ap < SPAN + 0.1 && PU.hp > PU.maxHp * (F.backing ? 0.5 : s3Spare ? 0.45 : 0.22)) {   // 深手（二割余り）の者は狙い撃たず、退いて手当てする間を残す
        F.snipeT = ((rp < 55 ? 0.85 : 1.4) + Math.random() * 0.5) * (PU.hp < PU.maxHp * 0.35 ? 2.2 : 1) * (F.step === 3 && !gone(F.flankG) || F.step === 5 && !F.trapped ? 2 : 1) * (F.backing ? 2 : 1);   // 柵を打つ間も（11/10 bot act：⑤で塀と櫓の玉に倒れた）   // 横の鉄砲衆と斬り合う間は、櫓の狙いを間遠に   // 深手の時は間を空け、退く間を残す（十一1）
        if (inPit) F.snipeT = Math.min(F.snipeT, (1.7 - Math.min(0.9, F.pitT * 0.09)) * (PU.hp < PU.maxHp * 0.35 ? 1.8 : 1));   // K752：塀の際・堀の底は間遠にしない（居続けるほど詰まる）
        // 通常射撃と狙撃で同じ筒の込め直しを共有する。別々に撃つと装填中にも玉が出る。
        // 近い八人だけを持つ配列を使い回し、候補全員の配列と並べ替えを作らない。
        const ready = F.snipeReady, distances = F.snipeDistances;
        ready.length = 0; distances.length = 0;
        for (const gunner of inPit ? [...F.towerU, ...F.wallG.units, ...F.perch.flatMap((g) => g.units)] : F.towerU) {
          if (!canShoot(gunner) || !(gunner.cd <= 0) || gunner.reload || gunner.atk || gunner.stagger > 0) continue;
          const d = Math.hypot(gunner.pos.x - PU.pos.x, gunner.pos.z - PU.pos.z);
          if (d >= 75) continue;
          // 12/05 クラウドわ（K743/K484）：櫓と小櫓の狙い撃ちの半分（三十一発中十六）が、筒先から本人への筋の途中の塀・置き物に止まり煙だけだった。
          //   塀の際・堀の底（inPit・K752 は筒先を狭間から下へ出す）を除き、筋の空いた撃ち手だけから選ぶ。?k11los=0 で前
          if (!inPit && K11LOS && projectileCover(rt.army, gunner.pos.x, gunner.pos.y + 1.46, gunner.pos.z, PU.pos.x, PU.pos.y + 1.2, PU.pos.z, gunner).q < 0.97) continue;
          let i = ready.length;
          while (i > 0 && distances[i - 1] > d) i--;
          if (i >= 8) continue;
          for (let j = Math.min(7, ready.length); j > i; j--) { ready[j] = ready[j - 1]; distances[j] = distances[j - 1]; }
          ready[i] = gunner; distances[i] = d;
        }
        const u = ready[Math.floor(Math.random() * Math.min(8, ready.length))];
        if (u) {
          u.heading = Math.atan2(PU.pos.x - u.pos.x, PU.pos.z - u.pos.z);
          const shot = rt.army.fireGun(u, PU);
          if (shot && inPit) k752Yokoya(rt, u, PU);
          rt.army.startReload(u);
        }
      } else F.snipeT = 0.8;
    }
    // K752 の続き（kaito「目の前にいるのに」・史実：冬の陣で塀際に取り付いた前田・井伊・松平の兵は石や木を落とされた）：本人が塀の真下（上の段）に居ると、
    //   塀の上から石を落とす（四〜六秒に一つ・居続けるほど詰まる）。石は見える形で落ち、足もとに砂煙。一m 内なら当たる（②〜⑤は鉄砲と同じ下限を守る）。形は一つを使い回す
    if (K752_ON) {
      F.stones = F.stones || [];
      for (const s of F.stones) if (s.live) {
        s.t += dt; const k = Math.min(1, s.t / s.T);
        s.m.position.set(s.x0 + (s.x1 - s.x0) * k, s.y0 + (s.y1 - s.y0) * k * k, s.z0 + (s.z1 - s.z0) * k); s.m.rotation.x += dt * 7;
        if (k >= 1) {
          s.live = false; s.m.position.y = s.y1 - 0.1;
          rt.army.projectileImpact(s.x1, s.y1, s.z1, 'dust', 0, 0); sfx('crash', 0.5);
          if (PU.alive && !PU.invuln && Math.hypot(PU.pos.x - s.x1, PU.pos.z - s.z1) < 0.85 && s.src?.alive) {
            let amt = 14;
            if (F.step >= 2 && F.step <= 5 && !F.ending) amt = Math.min(amt, Math.max(0, PU.hp - PU.maxHp * (F.step === 5 ? 0.1 : 0.15)));
            if (amt > 0) rt.army.damage(PU, amt, s.src, { kind: 'slam', pierce: true, yaguraDrop: true });
          }
          s.hideT = rt.t + 5;
        } else if (s.hideT && rt.t > s.hideT) { s.m.visible = false; s.hideT = 0; }
      } else if (s.hideT && rt.t > s.hideT) { s.m.visible = false; s.hideT = 0; }
      F.stoneT = (F.stoneT ?? 2) - dt;
      if (F.fireOn && inPit && rOf(PU.pos.x, PU.pos.z) < STEP1.r1 + 0.5 && F.stoneT <= 0 && PU.hp > PU.maxHp * 0.22 && !F.retreatTo) {
        F.stoneT = 4 + Math.random() * 2 - Math.min(2, F.pitT * 0.15);
        const a = angOf(PU.pos.x, PU.pos.z), w = polar(a, WALL_R + 0.3);
        let src = null, bd = 64;
        for (const g of F.perch.concat([F.wallG])) for (const u of g.units) if (u.alive && !u.gone) { const d = (u.pos.x - w.x) ** 2 + (u.pos.z - w.z) ** 2; if (d < bd) { bd = d; src = u; } }
        if (src) {
          let s = F.stones.find((o) => !o.live);
          if (!s && F.stones.length < 4) {
            if (!F.stoneGeo) { F.stoneGeo = new THREE.DodecahedronGeometry(0.26, 0); F.stoneMat = new THREE.MeshStandardMaterial({ color: 0x6d675d, roughness: 0.95 }); }
            s = { m: new THREE.Mesh(F.stoneGeo, F.stoneMat) }; s.m.castShadow = true; rt.scene.add(s.m); F.stones.push(s);
          }
          if (s) {
            const ox = (Math.random() - 0.5) * 1.8, oz = (Math.random() - 0.5) * 1.8;
            Object.assign(s, { live: true, t: 0, T: 0.75, src, hideT: 0, x0: w.x, z0: w.z, y0: rt.world.heightAt(w.x, w.z) + 3.2, x1: PU.pos.x + ox, z1: PU.pos.z + oz });
            s.y1 = rt.world.heightAt(s.x1, s.z1) + 0.2; s.m.visible = true; s.m.position.set(s.x0, s.y0, s.z0);
          }
        }
      }
    }
    // K752 の続き：堀の中の味方の寄せ手も同じ死角（鉄砲の狙いは土と塀の陰の的を取らない＝army_think）で、描かずの流しで十八人が百五十秒堀の底に居て撃たれたのは〇〜一発だった。
    //   ③〜⑤の間、塀の衆が二〜三秒に一発、堀の中の寄せ手（柵を破る組と名のある者は外す）へ同じ横矢を掛ける（史実：冬の陣の前田・井伊・松平の兵は堀で大きく討たれた）
    //   12/05 06:57 別に二〜三秒に一発を足す形は act bot 3回とも「斬り合う相手が少ない」・本人の討ち取り2〜5（入れる前 9〜14）で切のまま二十日置かれた。
    //   12/24 描かずの act bot で比べ直し：足した分だけ寄せ手が減り、後詰が入れ替わって敵を先に討つ（味方の討ち取り 95→153・本人 12→4）＝倒す数を足すのが元。
    //   → 足さない。下の K484（煙の向きの前の寄せ手を三割で一人）の一人を、③〜⑤の間は堀の中に居る者から先に選ぶ（倒す数は同じ・?k752ally=0 で前）
    // 塀の内の鉄砲・弓は玉薬と矢を運び込まれて、撃ち止まない（BV「鉄砲・弓が止まず」）
    F.ammoT = (F.ammoT || 0) - dt;
    if (F.ammoT <= 0) {
      F.ammoT = 4;
      for (const g of F.fireGroups) if (g) for (const u of g.units) if (u.alive) { if (u.gunAmmo !== undefined) u.gunAmmo = 20; if (u.arrowAmmo !== undefined) u.arrowAmmo = 24; }
    }
    // 塀の上の筒音と矢の音：狭間から撃つ音が絶えない
    if (F.fireOn && F.step >= 2) {
      F.popT = (F.popT || 0) - dt;
      if (F.popT <= 0) {
        F.popT = 0.5 + Math.random() * 1.1;
        let firing = F.wallG.units.some(canShoot) || F.towerU.some(canShoot);
        if (!firing) for (const g of F.perch) if (g.units.some(canShoot)) { firing = true; break; }
        if (firing) {
          const a = (Math.random() - 0.5) * 3.4, q = polar(a, WALL_R + 0.4);
          rt.army.play('gun', q, 0.7 + Math.random() * 0.5);
          rt.army.smoke(q.x, rt.world.heightAt(q.x, q.z) + 1.7, q.z, Math.sin(a), Math.cos(a));
          if (Math.random() < 0.35) sfx('arrowRain', 0.45);
          // K484（11/20 kaito「真田丸から撃たれても煙が出るだけで、自分も味方も傷を負わない」）：この筒音と煙は弾の無い飾りだった。
          //   描かずの数え（act bot 200秒）＝本物の玉は 108発で当たり 8、本人へは 2発・計17 だけ。煙の出た方角の前の寄せ手に本当に当てる：
          //   煙の向き（a）の前、柵の外 18m までの寄せ手を三割で一人倒す。本人がその向き（±0.45）の六十二歩内なら一割五分で命の八分を削る（深手三割より下は削らない・一斉射と同じ）
          const sh = F.wallG.units.find(canShoot) || F.towerU.find(canShoot);
          if (sh && Math.random() < 0.3) {
            const units = rt.army.units, n = units.length, s0 = Math.floor(Math.random() * n);
            const pitOn = K752_ALLY && F.step >= 3 && F.step <= 5 && !F.ending, rams = pitOn ? new Set((F.rams || []).flatMap((g) => g?.units || [])) : null;
            let first = null;
            for (let i = 0; i < n; i++) {
              const v = units[(s0 + i) % n];
              if (!v.alive || v.gone || v.dying || v.downed || v.woundOut || v.evacuatedWound || v.noTarget || v.isStruct || v.team !== 0 || v.isPlayer || v.invuln) continue;
              const rv = rOf(v.pos.x, v.pos.z);
              if (rv > WALL_R + 2 && rv < FENCE_R + 18 && Math.abs(angOf(v.pos.x, v.pos.z) - a) < 0.45) {
                if (!pitOn) { rt.army.damage(v, v.maxHp * 0.9, sh, { kind: 'gun', pierce: true }); K752N.all++; break; }
                if (!first) first = v;
                if (rv < STEP2.r1 + 1.5 && !v.name && !v.isTaisho && !rams.has(v)) { first = v; K752N.pit++; break; }
              }
            }
            if (first) { rt.army.damage(first, first.maxHp * 0.9, sh, { kind: 'gun', pierce: true }); K752N.all++; }
          }
          const p = rt.player.u, rp = rOf(p.pos.x, p.pos.z);
          if (sh && p.alive && !p.invuln && p.hp > p.maxHp * 0.3 && rp > WALL_R + 2 && rp < FENCE_R + 16 && Math.abs(angOf(p.pos.x, p.pos.z) - a) < 0.45 && Math.random() < 0.15 &&
              !(F.sortieT && rt.army.units.some((u) => u.alive && u.team === 1 && !u.isStruct && !u.dying && u.type !== 'gun' && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 6))) {
            rt.army.damage(p, Math.min(p.maxHp * 0.08, p.hp - p.maxHp * 0.3), sh, { kind: 'gun' });
          }
        }
      }
    }
    // 破る柵：打たれるたびに揺れ、木屑が飛び、傷むほど外へ傾く（十四5）。西の柵は三割で真田の予備が押し返し、傾いたまま残る（成果は残る）
    for (const T of [F.target, F.target2, F.target3]) {
      if (!T || !T.mesh || !T.alive) continue;
      if (T === F.target2 && F.clamp && F.breakT === T && !T.invuln && F.fenceHold && T.hp < T.maxHp * 0.32) T.hp = T.maxHp * 0.32;   // K1497（上の breakStep）：本人が二十秒骨を折るまで傾がない
      if (T === F.target2 && F.clamp && F.breakT === T && !T.invuln && T.hp < T.maxHp * 0.3) { T.hp = T.maxHp * 0.3; T.invuln = true; }
      if (T === F.target3 && !T.fallen && T.hp < T.maxHp * 0.5) fell3(rt);
      if (T.fallen) { T.mesh.quaternion.setFromAxisAngle(T.mesh.userData.axis, 1.3); fenceRopes(T.mesh); continue; }
      const hit = T.hp < T.lastHp - 0.5;
      if (hit) { T.shakeT = 0.35; T.lastHp = T.hp; const q = { x: (T.seg[0] + T.seg[2]) / 2, z: (T.seg[1] + T.seg[3]) / 2 }; rt.army.spark?.(q.x, rt.world.heightAt(q.x, q.z) + 1.1, q.z, 4); }
      T.shakeT = Math.max(0, (T.shakeT || 0) - dt);
      const lean = (1 - T.hp / T.maxHp) * 0.42 + Math.sin(rt.t * 40) * T.shakeT * 0.12;
      T.mesh.quaternion.setFromAxisAngle(T.mesh.userData.axis, lean);
      fenceRopes(T.mesh);
    }
    // 最大の攻め：前田・本多の後の手が竹束の陣から次々に柵へ寄せ、撃たれて倒れる（攻め手は一万を超える。十四6）
    if (F.step === 5 && !F.trapped) {
      F.waveT = (F.waveT ?? 4) - dt;
      // K362：liveN（戦全体の五百余り）+27 が二百五十を超え、最大の攻めの後の手が一組も出ていなかった。生きた後の手を同時に五組までに
      // 11/28 13:00 UTC 持ち主（K564）：描かずの携帯の通しで段5 の本物の兵が二百九十〜三百九（司令塔の決めの携帯の最多二百七十を越す）。
      //   後の手は上限（realCap＋二十）の空きの分だけの人数で出し、空きが十二より少ない間は四秒待って数え直す（攻めの厚みは空きの限り同じ）
      // 12/05 07:40 UTC クラウド b_osaka 持ち主（K564）：一秒ごとの数え（--mobile）で段5 の 302〜314秒に 261・318〜323秒に 257・333〜338秒に 258＝後の手を上限＋二十の空きで出し、
      //   立てた後の roomFar では外せる遠い名無しが足りず五〜十二秒越えたまま。携帯は先に二十七人分を空けてから数え、上限（250）の内の空きの分だけで出す（パソコンは前のまま）
      let liveW = 0; if (F.waveT <= 0) { if (isTouch && (F.waves || []).filter((g) => g.count > 0).length < 5) roomFar(rt, 27); for (const u of rt.army.units) if (u.alive && !(u.isStruct && !isTouch) && !u.gone) liveW++; }
      const roomW = (rt.def.realCap ?? 250) + (isTouch ? 0 : 20) - liveW;
      if (F.waveT <= 0 && roomW < 12) F.waveT = 4;
      else if (F.waveT <= 0 && (F.waves || []).filter((g) => g.count > 0).length < 5) {
        F.waveT = 16;
        F.waves = (F.waves || []).filter((g) => g.count);
        // 11/18 cloud-27 の照らし（200秒で本人の回りに兵が数人だけ・③✕）：後の手は本人の脇のすぐ後ろから湧かせ、本人を追い越して柵へ寄せる（目の前に塊と幟が見える）
        // 12/01 stall_kick 係 Mac（K659・一秒ごとの数え 300 --mobile：後の手の立つ 271〜278秒に 251〜254）：ほかの新手と同じく、立てる前に人数の分だけ遠い名無しを外して空ける（携帯だけ）
        const PP = rt.player.u.pos, k = F.waveN = (F.waveN || 0) + 1, x0 = Math.max(-60, Math.min(60, PP.x + [-20, 16, -10, 24, -14][k % 5]));
        const g = allyGroup(rt, { faction: 'tokugawa', name: k % 2 ? '前田の後の手' : '本多の後の手', anchor: { x: x0, z: Math.min(KW.wz(RETREAT0.z + 8), PP.z + 12) }, facing: Math.PI, width: 12, aggro: 10, noRout: true, formation: 'line', speed: 3.6 },
          dress(roomW >= 27 ? [uS(2), uA(18), uG(4), uB(3)] : [uS(2), uA(roomW - 9), uG(4), uB(3)], MAEDA));
        const a = Math.max(-0.85, Math.min(0.85, angOf(x0, 0) * 0.6 + (Math.random() - 0.5) * 0.3));
        g.order = 'move'; g.dest = polar(a, FENCE_R + 3); g.anchor = g.dest;
        F.waves.push(g);
        if (k === 1) rt.say('足軽', '後の手が竹束の陣から次々に寄せてくる……！', 3);
      }
      // 柵の前に着いた後の手は、近くの柵に取り付いて打ち続ける（柵の前で突っ立たない。BV）
      for (const g of [...(F.waves || []), ...(F.blasted ? F.surge || [] : [])]) {
        if (!g.count || g.order !== 'move' || !g.dest) continue;
        const c = g.center();
        if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) > 7) continue;
        let seg = null, nearest = Infinity;
        for (const f of F.fence) {
          if (!f.alive || f.invuln) continue;
          const d = Math.hypot((f.seg[0] + f.seg[2]) / 2 - c.x, (f.seg[1] + f.seg[3]) / 2 - c.z);
          if (d < nearest) { nearest = d; seg = f; }
        }
        if (seg) { g.order = 'assault'; g.assault = () => (seg.alive ? seg : F.target.alive ? F.target : null); for (const u of g.units) u.aiT = 0; }
      }
    }
    // 真田大助と伊木遠雄は、近くの主人公に馬を寄せて斬りかかる（十四8）
    if (F.trapped && F.step <= 6) for (const u of rt.army.units) {
      if (!u.alive || u.team !== 1 || (u.name !== '真田大助' && u.name !== '伊木遠雄') || !u.group || u.group.home) continue;
      const P = rt.player.u, d = Math.hypot(P.pos.x - u.pos.x, P.pos.z - u.pos.z);
      // 11/18 クラウド（前田編の持ち主から）：⑥の攻撃中止の後も二十六歩内の本人を狙い続け、退かない本人が大助・伊木と百二十秒斬り合って倒れた（466秒）。
      //   ⑥では九歩内まで寄った時だけ掛かり、退く本人は追わない
      // 12/05 08:05 UTC クラウド b_osaka 持ち主（K582・K362）：07:04 の一秒ごとの数えで伊木遠雄の隊は西の口で本人から五十四〜七十一m に生まれ、二十六歩の外で生まれた刻に狙いが消え、
      //   五本とも一度も本人へ来なかった（⑤の討ち取り0〜4）。⑤の伊木だけ、立ってから二十五秒は七十歩まで本人を狙う（人数・強さは同じ）
      if (UX(u)._k11Born == null) UX(u)._k11Born = rt.t;
      if (u.group._ikiGo && !u.group._ikiArr) continue;   // 柵の外を回る間は狙わない（上の ikiRoute）
      // 12/05 10:40 UTC クラウド b_osaka 持ち主：大助の隊も東の口で本人から五十m 余りに生まれ、生まれた刻に hunt の狙いが消えて
      //   ⑤の八十五秒で一度も本人を狙わず（二秒ごとの記録 _osk_s5.mjs：d54→24 で attack のまま狙い無し）。大助にも七十歩の窓（騎馬と徒が揃って寄るので四十秒＝「持ちこたえろ」の終わりまで・?k11dai=0 で前）
      const far = F.step === 5 && (u.name === '伊木遠雄' || DAI_ON && u.name === '真田大助') && (rt.t - UX(u)._k11Born < (u.name === '真田大助' ? 40 : 25) || (u.group._ikiArr && rt.t - u.group._ikiArr < 25)) ? 70 : 26;
      if (P.alive && d < (F.step === 6 ? 9 : far)) u.group.focus = P; else if (u.group.focus === P) u.group.focus = null;
    }
    // 11/11 22:55 bot act：打って出た大助の騎馬が破れ口から外の柵の内の輪 (29,-2) へ入り、柵の外 47m の敵へまっすぐ寄せて柵に当たり二十秒止まった。
    // 打って出の組が外の柵と空堀の柵の間にいる時は、破れ口（正面）の外まで歩かせてから掛からせる
    if (F.trapped) for (const g of rt.army.groups) {
      if (g.team !== 1 || gone(g) || g.home || !/大助|伊木/.test(g.name || '')) continue;
      const c = g.center(), r = rOf(c.x, c.z), a = angOf(c.x, c.z);
      const inRing = r > STEP2.r0 + 1.5 && r < FENCE_R - 0.3 && Math.abs(a) > 0.1 && Math.abs(a) < SPAN;
      // 11/19 03:22 クラウド持ち主 act bot：363秒 大助の騎馬が輪を回る move のまま本人のすぐ脇で六秒立った。
      //   本人が同じ輪の内の八歩内にいれば、回り道をやめてその場で本人に掛かる（柵越しの遠い敵へは今まで通り回らせる）
      const P = rt.player.u, pr = P && P.alive ? rOf(P.pos.x, P.pos.z) : -1;
      if (pr > STEP2.r0 && pr < FENCE_R && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 8) {
        if (g._ringOut) { g._ringOut = false; g.keepMoveOrder = g._ringKeep; g.order = 'attack'; g.dest = null; }
        g.focus = P;
        continue;
      }
      if (inRing && !g._ringOut) {
        g._ringOut = true; g._ringKeep = g.keepMoveOrder; g.focus = null; g.keepMoveOrder = true;
        g.order = 'move'; g.dest = polar(a - Math.sign(a) * Math.min(0.25, Math.abs(a)), (STEP2.r0 + FENCE_R) / 2 + 1); g.anchor = g.dest;
      } else if (g._ringOut && r > FENCE_R + 2) {
        g._ringOut = false; g.keepMoveOrder = g._ringKeep; g.order = 'attack'; g.dest = null;
      } else if (g._ringOut && r < FENCE_R && Math.abs(a) > 0.1) {
        // 輪の中では破れ口へ向けて弧に沿う（弦で空堀の柵を横切らない）
        const q = polar(a - Math.sign(a) * Math.min(0.25, Math.abs(a)), (STEP2.r0 + FENCE_R) / 2 + 1);
        if (!g.dest || (Math.hypot(g.dest.x - q.x, g.dest.z - q.z) > 2 && Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 4)) { g.dest = q; g.anchor = q; }
      } else if (g._ringOut && Math.abs(a) <= 0.1 && g.dest) { const o = polar(0, FENCE_R + 4); g.dest = o; g.anchor = o; }
    }
    // 11/28 クラウド b_osaka の持ち主（act bot --mobile 557秒 倒れ：⑥の 520〜557秒に塀の内・二の構え・櫓の玉）：一斉射（volley）は撃ち手の組の fire を立て直すので、
    //   ⑥「攻撃中止」（collapse）で控えさせた塀と二の構えが十二秒ごとに撃ち始めていた。⑥の間は一斉射をしない（⑦の撤収戦はそのまま）
    if (F.fireOn && F.step >= 2 && F.step !== 6 && rt.t > F.volT) { F.volT = rt.t + (F.step <= 5 ? 6 : 12) + Math.random() * 2; this.volley(rt); }   // K362：寄せの段は六〜八秒に一度（九〜十三秒では撃って来ないと感じた）
    // 柵を打つ段：竹束を持つ者が倒れた時も、次の組を補う
    const T = F.breakT;
    if (F.breaking && T && T.alive && !T.invuln) {
      let left = 0, covered = false;
      // 前の攻めから退いた組や戦闘不能の者は、今の柵を打つ人数に数えない。
      for (const g of F.rams) {
        if (gone(g) || g.far) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.dying || u.downed || u.fleeing || u.woundOut) continue;
          left++; if (u.tatake) covered = true;
        }
      }
      if ((left < 4 || !covered) && rt.t - (F.ramT ?? -99) > 8) {
        // 空きが無い時も試みた刻を残し、毎コマ全兵の数え直しと予備探しを繰り返さない。
        F.ramT = rt.t;
        if (this.newRam(rt, T)) rt.say('山崎長徳', '柵の者が討たれた！　次の者、行けっ！', 3);
      }
    }
  },

  onPlayerHit(rt, t) {
    const C = rt.flags.dp?.cur;
    if (C && t.team !== rt.player.u.team) C.pHit = true;
  },
  onKill(rt, v, killer) {
    // 柵の破壊は兵の討死ではない。兵数の棒と亡骸には加えない。
    if (v.isStruct) return;
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    KIT.carrion(rt, v);
    // 将を討っても、柵破り・殿・帰陣の務めは飛ばさない。
    if (v.name === '真田信繁' && !F.ending) {
      if (!killer?.isPlayer) rt.say('足軽', '真田左衛門佐、討死！', 3);
      return;
    }
    if (v.type === 'busho' && v.team === 1) {
      // 自分で討った時の名乗りは共通の仕組みに任せ、討死の知らせを重ねない。
      if (!killer?.isPlayer) rt.say('足軽', `${v.name}、討死！`, 3);
      if (v.group) { v.group.noRout = false; v.group.morale -= 40; }
      if (killer?.isPlayer) rt.award((t) => { t.special = { label: `${v.name}を討ち取った`, pts: 30 }; }, `${v.name}を討ち取った`);
    }
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (F.surge && F.surge.includes(g)) rt.say('足軽', `${g.name}が堀から逃げ戻ってくる……ひどい討たれようじゃ`, 3.5);
    // 新手の組に大助・伊木はいない（名のある将は二人に増やさない）。「新手の真田大助の隊」と、もう一人の大助がいるように言わない
    else if (g.team === 1 && g.name && g !== F.sasa) rt.say('足軽', g.name.startsWith('新手の') ? '真田の新手も丸へ引いていく！' : `${g.name}が丸へ引いていく！`, 2.5);
  },
  onStructHit(rt, s) {
    // 西の柵は倒しかけた所で予備に押し返される。毎コマの補正では、
    // 一撃で命が尽きた時の破壊判定に間に合わないので、打たれた直後に止める。
    if (s === rt.flags.target3 && s.hp < s.maxHp * 0.5) { fell3(rt); return; }   // 半ばで倒す（一撃で命が尽きて柵が消え、破れ口が開かないように）
    // 12/25 18:50 UTC 真田丸の一時間の持ち主（K1497・_k11_s3probe）：西の柵は「打ち倒せ」の段の前（西の脇・横の鉄砲衆・寄せよ）に
    //   味方の寄せ手の刃で 100→38% まで削れ、段に入って六秒で三割（傾ぎ）に届いて済んでいた（本人が骨を折らない段）。
    //   段（breakStep）に入るまでは寄せ手の打ちを九割で止める（柵は揺れる・木屑は飛ぶ）。?k11s3h=0 で前
    if (s === rt.flags.target2 && rt.flags.breakT !== s && !s.invuln && s.hp < s.maxHp * 0.9 && !/[?&]k11s3h=0/.test(globalThis.location?.search || '')) { s.hp = s.maxHp * 0.9; return; }
    if (s !== rt.flags.target2 || s.hp > s.maxHp * 0.3) return;
    s.hp = s.maxHp * 0.3;
    s.invuln = true;
  },
  onStructDestroyed(rt, s) {
    const F = rt.flags;
    // K486：②の正面の一間は消えずに倒れたまま残る（fell3）。それでも壊れた時は倒れた時と同じ声だけ
    if (s === F.target3) { fell3(rt); return; }
    if (s !== F.target) return;
    rt.scene.add(stumps(rt.world, s.seg));
    sfx('wood', 1.2);
    rt.unmark('fence');
    rt.award((t) => t.side.push('真田丸の柵を破った'), '真田丸の柵を破った');
    this.trap(rt);
  },
};

// 両軍の総勢：大坂を囲む徳川方およそ二十万のうち、真田丸の前に並んだ前田・井伊・松平らを三万。真田丸の兵は五千ほど
k11_sanadamaru.force = (rt) => {
  const F = rt.flags;
  const shot = (F.shot || 0) * 180 + (F.trapped ? Math.min(1, (rt.t - (F.trapT || rt.t)) / 40) * 1500 : 0);
  return { a: Math.max(0, Math.round(30000 - (F.ak || 0) * 30 - shot)), a0: 30000, b: Math.max(0, 5000 - (F.ek || 0) * 12), b0: 5000 };
};
k11_sanadamaru.sides = { a: { name: '徳川方', mon: 'tokugawa' }, b: { name: '豊臣方 真田丸', mon: 'sanada' } };
k11_sanadamaru.date = (rt) => `慶長十九年（1614）十二月四日　冬・${rt.t < 60 ? '夜明けの靄' : '朝'}`;
k11_sanadamaru.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '寄せの下知まで待つ' : '');
k11_sanadamaru.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
k11_sanadamaru.history = '慶長十九年（1614）の大坂冬の陣で、真田信繁は大坂城の南、惣構の外に出丸を築いた。のちに真田丸と呼ばれる。外に柵、その内に空堀、土塁の上に塀と櫓を備え、塀の内から鉄砲が並んだ。十二月四日、前の篠山から真田の鉄砲に妨げられていた前田利光（のちの利常）の兵が篠山へ寄せたが、真田の兵はすでに引いていた。挑発に乗った前田勢は丸の空堀まで押し寄せ、塀と櫓から撃たれて大きく損じた。城内で火薬が爆ぜたのを内応の合図と思い込んだ井伊直孝・松平忠直の兵も堀へ殺到し、同じく撃ち崩された。徳川方の損害は数千とも伝わるが、数には諸説がある。この後、家康は力攻めをやめ、大筒で城を撃って和議へ持ち込んだ。\n丸の寸法は遊びのために縮めて復元したもので、形（半円か方形か）には諸説がある。篠山の位置と挑発の言葉は伝えによる。';
k11_sanadamaru.bushou = [{ name: '真田信繁', g: /信繁/ }, { name: '真田大助', g: /大助/ }, { name: '伊木遠雄', g: /伊木/ }];

// 素直な遊び手：段の的へ。柵の内や堀の底へは入らない
let k11s6F = null;   // 今の戦の flags（update で毎コマ置く・遊び手の botBrainDepth の読み）
(globalThis.__f18leakHooks ||= []).push(() => { if (F84EXIT) k11s6F = null; });   // 12/27 F84 ?f84dom=1：戦を出る時に外す（k11s6F→flags.sasa._atFoT が真田丸の戦を題でも次の戦でも掴んでいた。null なら botBrainDepth は false）
const K11S6BOT = typeof location !== 'undefined' && !/[?&]k11s6bot=0(&|$)/.test(location.search || '');
// 12/26 14 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1345 三本の二本：①『篠山を取り返しに来た真田の槍』が二十九秒で本人の一〜二m に寄ったのに
//   九十秒の打ち切りまで本人の討0・八人とも生き残り〔①槍 got0・s90〕。POSLOG では槍の四m 内で本人は走り回り〔避・庇〕振らない＝⑥と同じ根〔段の頭の間は depthBot だけ〕）。
//   遊び手の側だけの直し（槍の数・強さは同じ）＝①の槍が立つ間も k11s6bot と同じく一番近い槍へ寄って突く。?k11s1bot=0 で前
const K11S1BOT = typeof location !== 'undefined' && !/[?&]k11s1bot=0(&|$)/.test(location.search || '');
const K11S2BOT = typeof location !== 'undefined' && !/[?&]k11s2bot=0(&|$)/.test(location.search || '');
const K11S3BOT = typeof location !== 'undefined' && !/[?&]k11s3bot=0(&|$)/.test(location.search || '');
const K11S6STA = typeof location !== 'undefined' && !/[?&]k11s6sta=0(&|$)/.test(location.search || '');
const K11S1A = typeof location !== 'undefined' && !/[?&]k11s1ally=0(&|$)/.test(location.search || '');
const K11S1W = typeof location !== 'undefined' && !/[?&]k11s1bot=0(&|$)/.test(location.search || '');
const K11FPB = typeof location !== 'undefined' && !/[?&]k11fpb=0(&|$)/.test(location.search || '');   // 01/02：③の鉄砲衆を枠の外なら持ち場に据える（共通の隠しで惣構の際に詰まらせない）
const K11FPRE = typeof location !== 'undefined' && !/[?&]k11fpre=0(&|$)/.test(location.search || '');   // 01/02：③の頭に西の土塁の鉄砲衆を撃たずに据えておく
const K11S1RE = typeof location !== 'undefined' && !/[?&]k11s1re=0(&|$)/.test(location.search || '');   // 01/02：①の槍が本人の手でなく尽きたら一度だけ懸け直す
const k11hLive = (H) => !!(H && !H.over && H.g.units.some((x) => x.alive && !x.fleeing && !x.gone && !x.dying && !x.woundOut));
const k11s6Live = (F) => !!(K11S6BOT && F && !F.ending && (F.step === 6 && k11hLive(F.k1497s6) || K11S1BOT && F.step === 1 && k11hLive(F.k1497s1)));
Object.defineProperty(k11_sanadamaru, 'botBrainDepth', { get() { return k11s6Live(k11s6F); }, configurable: true, enumerable: true });
const K11M2BOT = !/[?&]k11m2bot=0(&|$)/.test(globalThis.location?.search || '');
if (K11M2BOT) k11_sanadamaru.botOwnMore = true;   // 続きの段の間も戦の頭を通す（上の k11m2bot）
k11_sanadamaru.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  if (!u.alive || F.ending) return;
  // 12/26 クラウド 真田丸の一時間の持ち主（act bot 0152：⑥の追い縋る槍が六十秒立っても本人の討0）：⑥は段の頭（dp.on）の間で playbot は共通の depthBot だけを回し、
  //   槍へ振らなかった（前田編 b_osaka.js の osk6bot と同じ根）。遊び手の側だけの直し（槍の数・強さは同じ）＝槍が立つ間は戦の頭を通し、一番近い槍へ寄って突く（?k11s6bot=0 で前）
  const H6 = K11S6BOT && F.step === 6 ? F.k1497s6 : K11S6BOT && K11S1BOT && F.step === 1 ? F.k1497s1 : null;   // k11s1bot：①の取り返しの槍も同じ
  if (H6 && !H6.over && u.hp >= u.maxHp * 0.35) {
    let e = null, bd = 140;   // 四十m に限ると槍が四十五m に出た時に下の決まった所へ歩き去った（探り pos 0213）
    for (const x of H6.g.units) if (x.alive && !x.fleeing && !x.gone && !(K11S1BOT && (x.dying || x.woundOut))) { const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z); if (d < bd) { bd = d; e = x; } }
    if (e) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const reach = p.weapon === 'sword' ? 1.7 : 2.8;
      inp.guardHold = false;
      // k11s1bot：①は頂へ走って息が尽きた所へ槍が来る（探り pq1：sta 3〜16 で『避』のまま九十秒逃げ回り討0）→ 息が半分を切ったら走らず、槍を待ち受ける
      // k11s6sta（12/26 15 UTC・?k11s6sta=0 で前）：⑥『麓へ追い縋る真田の槍』も息が尽きて『避』で逃げ回った（1404 の一本 sta 8〜15）→ ①と同じく息で走りを止め、待ち受ける
      const staW = K11S1BOT && (F.step === 1 || K11S6STA && F.step === 6);
      if (bd > reach * 0.85) { inp.runHeld = bd > 8 && !(staW && p.sta < 50); if (staW && p.sta < 30 && bd > 6) { inp.k.delete('KeyW'); return; } goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85); return; }
      inp.k.delete('KeyW');
      patientStrike(p, inp, e, bd, true);
      return;
    }
  }
  // 12/26 04 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 0400：竹束の陣へ戻った後の続きの三段〔追う槍・人足狙いの鉄砲組・夜討ち〕で本人の討0、段7 は二百五十秒で討0）：
  //   続きの段の間は共通の包み（tokugawa_more.js）が depthBot だけを回し、寄せた組へ振らずに的の輪へ立っていた（⑥の k11s6bot と同じ根）。
  //   遊び手の側だけの直し（敵の数・強さ・兵の出し入れは同じ）＝続きの段の間は、柵の外で六十m 内の一番近い敵へ寄って突く。居なければ前の通り depthBot。?k11m2bot=0 で前
  if (K11M2BOT && F.k652m === 'on' && F.dp && F.dp.on) {
    inp.quickCmd = null;
    let e = null, bd = 60;
    if (u.hp >= u.maxHp * 0.35) for (const x of b.army.units) {
      if (!x.alive || x.team === u.team || x.fleeing || x.gone || x.dying || x.noTarget || x.perch || Math.abs(x.pos.y - u.pos.y) >= 3) continue;
      const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z);
      if (d < bd && !(b.army.wallBetween && b.army.wallBetween(x.pos, -1, u.pos, false))) { bd = d; e = x; }
    }
    if (e) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const reach = p.weapon === 'sword' ? 1.7 : 2.8;
      inp.guardHold = false;
      if (bd > reach * 0.85) { inp.runHeld = bd > 8; goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85); return; }
      inp.k.delete('KeyW');
      patientStrike(p, inp, e, bd, true);
      return;
    }
    depthBot(b, inp, goTo); return;
  }
  // 12/13 00 UTC クラウド 真田丸の一時間の持ち主（act bot 2308 三本：逆寄せの全波で本人の討ち0・波の間 bot が止まって 13〜52秒）：
  //   段の行き先が尽きた後の逆寄せでも、遊び手の頭は竹束の陣の前の決まった所へ歩いて立っていた（人はピン＝新手の一番近い兵へ向かう）。
  //   遊び手の側の直し（波の数・強さは同じ）：逆寄せの間は、新手が四十m 内に来れば既定の斬り合いへ譲り、遠ければピンへ走る。波の間は立つ。?k11botw=0 で前
  if (!/[?&]k11botw=0/.test(globalThis.location?.search || '') && jikanOn(b)) {
    const q = jikanPin(b);
    if (!q) { inp.k.delete('KeyW'); return; }
    if (u.hp < u.maxHp * 0.35) { inp.k.delete('KeyW'); return; }   // 深手は止まって命を戻す（共通の止血）
    // 12/19 08:25 UTC 同じ持ち主（act bot --mobile 描かず 0811・0818 四本に枝の印を付けて照らした：逆寄せの波の兵が本人の三〜五m に十五秒居ても、命 100 のまま討0）：
    //   ここで false を返すと既定の動きへ譲るが、この戦は柵（F.fence）を持つので既定の斬り合いの手前で設楽原の柵の頭（shitaraBrain）へ渡り、波を斬らずに立っていた。
    //   → 四十m 内では、ここで新手の一番近い兵（打ち込む兵が居ればそれ）へ寄って突く（人がピンの兵へ斬り掛かるのと同じ）。波の数・強さは同じ。?k11botw2=0 で前
    if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) <= 40) {
      if (/[?&]k11botw2=0/.test(globalThis.location?.search || '') || !strikeTarget || !patientStrike) return false;
      const e = strikeTarget(b, 6) || q.unit;
      if (!e || !e.alive) return false;
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const reach = p.weapon === 'sword' ? 1.7 : 2.8;
      if (d > reach * 0.85) { inp.runHeld = d > 8; goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85); return; }
      inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.k.delete('KeyW'); inp.runHeld = true; goTo(p, inp, q.x, q.z, 3); return;
  }
  // 11/21 kaito2（K582 関所：act bot は段3〜5 で柵の前に立ち続け、塀と櫓の鉄砲に撃たれて倒れた〔49 の表〕）：遊び手の側の直し（敵は弱めない）。
  //   命が五割半を切ったら、丸の中心から九十m の外（塀の鉄砲の届きの外）へ下がって命を戻し（共通の止血は止まって八秒）、八割まで戻ったら段の行き先へ戻る
  if (F.step === 3 || F.step === 5) {   // 段4（柵前の整理）は柵前に居ないと済まないので下がらない（段4が四百秒に延びた）
    const d = Math.hypot(u.pos.x - C.x, u.pos.z - C.z);
    if (u.hp < u.maxHp * 0.55) b._sdFall = true; else if (u.hp > u.maxHp * 0.8) b._sdFall = false;
    if (b._sdFall) {
      const k = 90 / Math.max(1, d), tx = C.x + (u.pos.x - C.x) * k, tz = C.z + (u.pos.z - C.z) * k;
      if (d < 88) { inp.runHeld = true; goTo(p, inp, tx, tz, 3); return; }
      inp.k.delete('KeyW'); return;   // 届きの外で止まって命を戻す
    }
  } else b._sdFall = false;
  // 11/21 kaito2（K582 act 491秒：段6「篠山の北の麓へ味方を退かせろ」で本人が (-18,3) に構えたまま留まり、味方0・大助と伊木と槍の二番手に囲まれて受け流し55回の末に倒れた。騎乗ではない）：
  //   遊び手の側の直し＝段6・7（退きの段）は走って退く（構えて留まらない）
  // 12/26 15:35 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1502・1507 の三本に二本〔失〕＝③『横の鉄砲衆を抑えよ』の百二十秒の打ち切り。
  //   POSLOG：本人は鉄砲衆の持ち場の二十一m 内へ入った後、共通の depthBot が惣構の組を追って東 (-29,15) まで六十m 離れ、寄せた秒〔meT〕が貯まらなかった）。
  //   遊び手の側だけの直し（鉄砲衆・守りの数・強さ・刻限・兵の出し入れは同じ）＝この小段の間は、持ち場の三十二m 内・柵の外・同じ高さの一番近い敵へ寄って突き、
  //   居なければ持ち場の十八m 内へ戻る。それより近ければ前の通り depthBot。?k11s3bot=0 で前
  // k11s2bot（12/26 15:40 UTC 同じ持ち主・?k11s2bot=0 で前）：②『柵を引き倒せ』も act bot 六本に四本で段2 の討0（東の口から出た槍が本人の脇に来ても depthBot は縄の印に立つだけ）
  //   → 柵を引く間は、印の十六m 内の同じ寄せで槍へ寄って突き、居なければ印の十m 内へ戻る（槍の数・強さ・刻は同じ）
  const C2 = K11S2BOT && F.dp && F.dp.on && F.step === 2 && F.breaking && F.dp.cur && F.dp.cur.at ? F.dp.cur : null;
  const C3 = C2 || (F.dp && F.dp.on && F.step === 3 && F.dp.cur && F.dp.cur.k11sub && F.flankG && !gone(F.flankG) ? F.dp.cur : null);
  if (C3 && (C2 || K11S3BOT) && C3.at && u.hp >= u.maxHp * 0.35) {
    const at = C3.at, rIn = C2 ? 16 : 32, rBack = C2 ? 10 : 18;
    let e = null, bd = 40;
    for (const x of b.army.units) {
      if (!x.alive || x.team === u.team || x.fleeing || x.gone || x.dying || x.woundOut || x.noTarget || x.perch || x.isStruct || Math.abs(x.pos.y - u.pos.y) >= 3) continue;
      if (rOf(x.pos.x, x.pos.z) < FENCE_R || Math.hypot(x.pos.x - at.x, x.pos.z - at.z) > rIn) continue;
      const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z);
      if (d < bd && !(b.army.wallBetween && b.army.wallBetween(x.pos, -1, u.pos, false))) { bd = d; e = x; }
    }
    if (e) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const reach = p.weapon === 'sword' ? 1.7 : 2.8;
      inp.guardHold = false;
      if (bd > reach * 0.85) { inp.runHeld = bd > 8 && p.sta >= 40; goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85); return; }
      inp.k.delete('KeyW');
      patientStrike(p, inp, e, bd, true);
      return;
    }
    if (Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > rBack) { const q = C3.pin || at; inp.guardHold = false; inp.runHeld = p.sta >= 40; goTo(p, inp, q.x, q.z, 3); return; }
  }
  if (F.dp && F.dp.on && !k11s6Live(F)) { depthBot(b, inp, goTo); if ((F.step === 6 && !(F.k1497s6 && !F.k1497s6.over)) || F.step === 7) { inp.guardHold = false; inp.runHeld = true; } return; }   // 共通の depthBot は敵が近いと構えて走らない＝退きの段だけ上書き
  inp.k.delete('KeyW');
  goTo(p, inp, SASA.x - 6, KW.wz(SASA0.z + 58), 3);
};

// 11/19 07:55 UTC クラウド 持ち主（act bot・POSLOG）：⑥『篠山の北の麓へ』の始めに本人は麓の印から十六歩 (11,16) だったのに、息が切れて避ける間、
//   東の口から追う大助の隊に押されて西の柵沿いへ下がり続け、(-45,-25)→(-53,-88)（惣構の前）まで出て⑥が百六十五秒・討ち取り0。
//   退く段（⑥⑦）で避けて下がる先は、退く先の印（麓・竹束の陣）より遠くへは取らない（印の方へ六歩・元の下がり先を三割まぜる）
// 12/24 10:10 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0958 の 713秒 ★★ 惣構の備 1 二・十五人・attack・行き先無・(-8,-6)・散らし四秒前）：
//   逆寄せの間は戦の update が止まり（jikanFrozen）、丸の内の惣構の備を持ち場に戻す見張りも散らしも回らない。始めの k780Hold の後に attack にされた組が一点に重なった
//   → 逆寄せの間だけ毎コマ回る口（k780HoldTick）で、二秒おきに k780Hold と同じく丸の内の斬り合っていない attack の組を持ち場（hold）に戻す（数・強さは同じ・?k11wvh=0 で前）
// 12/25 00:45 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0034・708秒 ★★ 惣構の備 1 二・九人・attack・行き先0m・(3,-19)・qualityAbstract8・重なり5組）：
//   上の見張りは的（g.focus）の有る組を外していたので、逆寄せの間に的へ向かう軽い兵の行き先で一点に重なったまま残った（12/24 11:30 の ?k11sf と同じ根の逆寄せの側）
//   → 的が有っても、斬り合っていず半分より多くが〇・五m 内に重なった組は的を外してその場を持ち場に（数・強さは同じ・?k11wvs=0 で前）
const K11WVF = !/[?&]k11wvf=0/.test(globalThis.location?.search || '');
const K11WVS = !/[?&]k11wvs=0/.test(globalThis.location?.search || '');
const K11WVM = !/[?&]k11wvm=0/.test(globalThis.location?.search || '');
function k11WvStack(g) {
  if (!K11WVS) return false;
  const us = g.units.filter((u) => u.alive && !u.gone);
  if (us.length < 5) return false;
  let close = 0;
  for (let i = 0; i < us.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(us[i].pos.x - us[j].pos.x, us[i].pos.z - us[j].pos.z) < 0.5) close++;
  return close * 2 >= us.length;
}
if (!/[?&]k11wvh=0/.test(globalThis.location?.search || '')) k11_sanadamaru.k780HoldTick = (rt) => {
  const F = rt.flags, t = rt.army?.time || 0; if (t < (F._k11WvhT || 0)) return; F._k11WvhT = t + 2;
  const pg = rt.player?.u?.group;
  for (const g of rt.army.groups) {
    // 12/26 04:20 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 0400 の 779秒 ★★ 榊原康勝の備・十七人・move・行き先無・(-7,215)・qualityAbstract16・重なり24組）：
    //   逆寄せの間は戦の update が止まり、徳川の後ろの備（k11/depth.js）が行き先を失った move のまま一点に重なって残った
    //   → 味方の組も、本人の組でなく斬り合っていず行き先の無い move で半分より多くが重なった時だけ、その場を持ち場に（数・強さは同じ・?k11wvm=0 で前）
    if (K11WVM && g && g.team === 0 && g !== pg && !gone(g) && g.count && g.order === 'move' && !g.dest && !g.units.some((u) => u.alive && u.atk) && k11WvStack(g)) {
      const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.focus = null;
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      continue;
    }
    if (!g || g.team !== 1 || gone(g) || g.home || !g.count || g.order !== 'attack' || g.dest || (g.focus && !k11WvStack(g)) || g.units.some((u) => u.alive && u.atk)) continue;
    // 12/25 20:30 UTC 同じ持ち主（act bot --mobile 2005-1 の 683秒 ★★ 惣構の備 6 二・五人・attack・行き先1m・(-155,-101)・重なり3組＝丸の外の惣構の内）：
    //   丸の外の惣構の表の備（1・4〜8）も、半分より多くが重なった時だけ同じくその場を持ち場に（数・強さは同じ・?k11wvf=0 で前）
    const c = g.center(); if (rOf(c.x, c.z) > FENCE_R + 6 && !(K11WVF && SOGA_FAR_RE.test(g.name || '') && k11WvStack(g))) continue;
    g.order = 'hold'; g.fixed = true; g.assault = null; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; g.focus = null;
    for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
  }
};
k11_sanadamaru.botRetreatWay = (b, back) => {
  const F = b.flags, u = b.player.u;
  let q = back;
  if ((F.step === 6 || F.step === 7) && !F.ending) {
    const pin = F.step === 6 ? RALLY : RETREAT;
    const dNow = Math.hypot(u.pos.x - pin.x, u.pos.z - pin.z);
    if (dNow > 8 && Math.hypot(back.x - pin.x, back.z - pin.z) > dNow - 1) {
      q = b._k11Back || (b._k11Back = { x: 0, z: 0 });
      q.x = u.pos.x + (pin.x - u.pos.x) / dNow * 6 + (back.x - u.pos.x) * 0.3;
      q.z = u.pos.z + (pin.z - u.pos.z) / dNow * 6 + (back.z - u.pos.z) * 0.3;
    }
  }
  return b.world.def.moveWay ? b.world.def.moveWay(b.army, u, q) : q;
};

const st = (k) => (rt) => (rt.flags.step || 0) >= k;
// 段の字は戦の中の目標の字と同じ（場所と行い。右上・終わりの札で言い替えない。十1）
// 丸の内の予備の控え（携帯）：二秒おきに、組の生きた兵が八人を割っていたら控えから一人ずつ出して埋める（総数は変えない）
const K11GS2 = !/[?&]k11gs2=0/.test(globalThis.location?.search || '');
const K11HS2 = !/[?&]k11hs2=0/.test(globalThis.location?.search || '');
const SOGA_FAR_RE = /惣構の備 [145678](\s|$)/;
// k11stk（01/02 06:00 UTC クラウド 真田丸の一時間の持ち主・01/02 05:22 の行の【未】『前田利光の旗本・本陣・寄せ手の後備え hold の後ろ向き 4〜6』）：
//   前田編（b_osaka の osk0102hs）の探りで、前田利光の本陣の幕・馬繋ぎの当たりの内に持ち場（slotPos）が掛かった者が、壁へ押し続けて
//   一歩も進まないまま歩む向き（mv）だけ後ろを指す足踏みになると分かった。この戦の本陣も同じ所（KW.fw(-14,140)）・同じ campK。
//   → 徳川方の hold の組のうち前田利光の本陣・旗本・寄せ手の後備えだけ、歩む力があるのに二秒続けて〇・一五m も進まない者の持ち場を
//   今の立ち所（要からの差）に替える（一秒に一度・十秒に一度組をなめる）。数・強さ・出し入れ・並びの形は同じ。共通は触らない。?k11stk=0 で前。紙 docs/specs/k11tp_0102.md の四
const K11STK = !/[?&]k11stk=0(&|$)/.test(globalThis.location?.search || '');
const K11STK_W = new WeakMap();   // 兵に字を足さない
const K11STK_RE = /^前田利光の(本陣|旗本)$|後備え/;
function k11Unstick(rt, dt) {
  const F = rt.flags;
  if ((F._k11StkT = (F._k11StkT || 0) + dt) < 1) return;
  F._k11StkT = 0;
  const gs = F._k11StkG || (F._k11StkG = []);
  if (!gs.length || (F._k11StkN = (F._k11StkN || 0) + 1) % 10 === 0) {
    for (const g of rt.army.groups || []) if (g && g.team === 0 && K11STK_RE.test(g.name || '') && !gs.includes(g) && typeof g.slotPos === 'function') {
      const orig = g.slotPos, ov = g._k11StkOv = new Map();
      g.slotPos = function (i, n, out) { const o = ov.get(i); if (o && this.order === 'hold') { out = out || {}; out.x = this.anchor.x + o.x; out.z = this.anchor.z + o.z; return out; } return orig.call(this, i, n, out); };
      gs.push(g);
    }
  }
  for (const g of gs) {
    if (g.order !== 'hold' || !g.anchor) continue;
    if (g._k11StkAx != null && (g._k11StkAx !== g.anchor.x || g._k11StkAz !== g.anchor.z)) g._k11StkOv.clear();   // 要が動いたら替えを捨てる
    g._k11StkAx = g.anchor.x; g._k11StkAz = g.anchor.z;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.target || u.atk || !(u.slot >= 0) || !u.mv) continue;
      let X = K11STK_W.get(u); if (!X) K11STK_W.set(u, X = { x: u.pos.x, z: u.pos.z, n: 0 });
      const walk = Math.hypot(u.mv.x, u.mv.z) > 0.8, still = Math.hypot(u.pos.x - X.x, u.pos.z - X.z) < 0.15;
      X.n = walk && still ? X.n + 1 : 0; X.x = u.pos.x; X.z = u.pos.z;
      if (X.n >= 2 && !g._k11StkOv.has(u.slot)) { g._k11StkOv.set(u.slot, { x: u.pos.x - g.anchor.x, z: u.pos.z - g.anchor.z }); X.n = 0; F._k11StkFix = (F._k11StkFix || 0) + 1; }
    }
  }
}
// 12/27 00:25 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 0010 の 593秒〔失〕：竹束の陣の後の続きの段『人足を狙う鉄砲組を討て』で、
//   組が二人に減ると共通の b_depth は崩れたとみなして（spent）行き先のピンを本人の足元の持ち場へ戻し、残りの二人は遠くに立ったまま。本人は相手が無く
//   七十秒立って K780 の打ち切りで負けた＝本人の落ち度でない〔失〕）：続きの段（step 8）で、本人がまだ一人も討たず、段の組が皆二人以下か崩れた時は、
//   残った兵（逃げていない者）を本人へ向けて寄せさせる（hunt と同じ focus）。数・強さ・刻限は同じ・?k11strag=0 で前
const K11STRAG_OFF = typeof location !== 'undefined' && /[?&]k11strag=0\b/.test(location.search || '');
function k11Strag(rt) {
  const F = rt.flags, C = F.dp?.on && F.dp.cur;
  if (K11STRAG_OFF || F.step !== 8 || !C || C.s?.kind !== 'fight' || !C.groups?.length || !rt.player?.u) return;
  if ((rt.t - C.t0) < 8 || (rt.stats?.kills || 0) - (C.k0 || 0) >= 1) return;
  if (C.groups.some((g) => g && g.count > 2 && !g.routed && !g._dpFill)) return;
  const P = rt.player.u;
  for (const g of C.groups) {
    if (!g || !g.count || g.routed || g._k11strag) continue;
    if (!g.units.some((u) => u.alive && !u.fleeing && !u.gone)) continue;
    g._k11strag = true; g.focus = P; g.order = 'attack'; g.fixed = false; g.noAI = false; g.keepMoveOrder = false; g.fire = false;
    g.seekRange = Math.max(g.seekRange || 0, 300); g.anchor = { x: P.pos.x, z: P.pos.z }; g.dest = null; g.path = null;
    for (const u of g.units) if (u.alive && !u.fleeing) { u.aiT = 0; u.moveTo = null; }
  }
}

function refillMaru(rt, dt) {
  const F = rt.flags;
  // 11/21 kaito2（K582 関所 act 351・406・491・496・536・698秒：惣構の内の遠い表の備〔far〕が、共通の goal_foe.js〔目標の敵を行き先へ呼ぶ〕に呼ばれ、
  //   惣構の塀に阻まれて号令 move のまま五人重なって止まった）：惣構の内の備は持ち場で待つ（stay＝goal_foe・all_out が呼ばない）。丸の内の備（far でない）は今のまま
  // 12/24 07:20 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0645 の 749秒 ★★ 惣構の備 6 一・move・(-154,-99) で重なる＝12/19・12/20 と同じ所の五度目）：
  //   描かずの探り（_k11_somv の写し・histStay も書く）で、後から立つ惣構の備（一・二に分かれた組・表の移り）は下の三秒おきの印より先に
  //   共通の前出し（all_out.js frontSpread）に拾われ、印の無いまま惣構の塀の向こうの寄せ手へ歩かされて塀に当たっていた（596秒 8 一・737秒 6 二・777秒 6 一）。
  //   ⑤で東の惣構から出た組を本人が百m 追って持ち場を外れた〔失〕（0548・449秒）も同じ根 → 惣構の内の表の備（1・4〜8）は名で拾い、毎コマ印を付ける（数・強さは同じ・?k11hs2=0 で前）
  if (K11HS2) for (const g of rt.army.groups) if (g && g.team === 1 && !g.histStay && g.name && g._k11hsN !== g.name) { g._k11hsN = g.name; if (SOGA_FAR_RE.test(g.name)) { g.histStay = true; g.stayFirm = true; } }
  if ((F._soT = (F._soT || 0) - dt) <= 0) {
    F._soT = 3;
    if (!/[?&]k11hs=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) if (g && g.team === 1 && !g.histStay && /惣構の備/.test(g.name || '') && Math.hypot((g._fjR?.x ?? g.anchor?.x ?? 0) - C.x, (g._fjR?.z ?? g.anchor?.z ?? 0) - C.z) > 60) { g.histStay = true; g.stayFirm = true; }
    for (const g of rt.army.groups) if (g && g.team === 1 && /惣構の備/.test(g.name || '') && !g.stay && Math.hypot((g.anchor?.x ?? 0) - C.x, (g.anchor?.z ?? 0) - C.z) > 60) {   // 表の塊は一・二に分かれ _fj に無い物もある＝名と持ち場（丸の中心から六十m 外＝惣構の内）で拾う g.stay = true; if (g.order === 'move') { g.order = 'hold'; g.dest = null; g.onArrive = null; } }
      // 12/05 07:12 UTC 持ち主 act bot --mobile（0706・486秒 ★★ 惣構の備 6 二・号令 attack・行き先無・(-155,-101) で五人重なる）：attack の遠い備も持ち場で待たせる
      g.stay = true; if (g.order === 'move' || g.order === 'attack' && !g.units.some((u) => u.alive && u.atk)) { g.order = 'hold'; g.dest = null; g.onArrive = null; }
      // 12/20 02:30 UTC クラウド 真田丸の一時間の持ち主（★★ 惣構の備 6 一・(-155,-101)・号令 move・行き先無 が四度目 0209-2・713秒）：描かずの探り（prototype/tools/_k11_somv.mjs）で、
      //   上の stay を共通の全力の前出し（all_out.js frontSpread・二十秒の後は stay を解く）が解き、塀の向こうの寄せ手 (-172,29) へ move で歩かせて
      //   惣構の塀に当たり一点に重なっていた（呼び元 sendFront）。惣構の内の備は史実でも惣構に籠もった（打って出たのは真田丸だけ）
      //   → 史実で留まった印（histStay・stayFirm）を付けて前出しから外す（t04a 仙石堀・t04b 太田城と同じ・数・強さは同じ・?k11hs=0 で前）
      //   （下の拾いは stay の付いた組を外すので、開戦から stay の組にも付くよう、この for の外の拾いで付ける）
    }
    // 12/19 10:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1017-3・637秒 ★★ 惣構の備 6 一・九人・号令 move・行き先無・(-154,-100) で重なる／08:25 の 0825-2 718秒 も同じ）：
    //   持ち場で待つ印（stay）の付いた後にまた move（行き先無し）にされた惣構の備は、上の拾い（!g.stay）にも下の九秒の見張りにも間に合わず重なったまま
    //   → 行き先の無い move の惣構の備は、三秒ごとにその場を持ち場（hold）に戻す（下の散らしが並べ直す・数・強さは同じ・?k11mv0=0 で前）
    // 12/19 15:10 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1501-1・451秒 ★★ 伊木遠雄の隊・五人・号令 move・行き先無・(-94,-101)・qualityAbstract5 で重なる）：
    //   打って出の組（大助・伊木・槍の二番手・東の口）も行き先の無い move のまま一点に立った → 同じくその場を持ち場に（数・強さは同じ・?k11mvs=0 で前）
    const k11Mvs = !/[?&]k11mvs=0/.test(globalThis.location?.search || '');
    if (!/[?&]k11mv0=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) {
      if (!g || g.team !== 1 || g.routed || g.order !== 'move' || g.dest || g.path?.length || g._fjMoving || g.march || !(/惣構の備/.test(g.name || '') || k11Mvs && SALLY_RE.test(g.name || '')) || !(g.count > 0)) continue;
      const c = g.center?.(); if (!c) continue;
      g.order = 'hold'; g.onArrive = null; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; g.stay = true; g._sdL = null;
    }
    // 12/20 02:45 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 0227-3・536秒 ★★ 伊木遠雄の隊 五人・move・行き先20m・(-88,-97)）：描かずの探り（_k11_somv.mjs・G=伊木…）で、
    //   退きの withdraw が西の口の前 (-41,-12) を行き先にしたが、隊は丸の裏（城の側・z −101）に居て、丸の塀に阻まれ 590〜747秒の二分半同じ所に立った
    //   → 行き先を持つ move の打って出の組が、斬り合わずに九秒（三秒おき三度）一・五m も動かなければ、その場を持ち場（hold）にする（数・強さは同じ・?k11sst=0 で前）
    if (!/[?&]k11sst=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) {
      if (!g || g.team !== 1 || g.routed || g.order !== 'move' || !g.dest || !SALLY_RE.test(g.name || '') || !(g.count > 0) || g.units.some((u) => u.alive && u.atk)) { if (g) g._k11Sst = null; continue; }
      const c = g.center?.(); if (!c) continue;
      const s0 = g._k11Sst;
      if (!s0 || Math.hypot(c.x - s0.x, c.z - s0.z) > 1.5) { g._k11Sst = { x: c.x, z: c.z, n: 0 }; continue; }
      if (++s0.n >= 3) { g._k11Sst = null; g.order = 'hold'; g.dest = null; g.onArrive = null; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z }; for (const u of g.units) if (u.alive) { u.moveTo = null; u.aiT = 0; } }
    }
    // 12/19 13 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1306・831秒 達成：味方の「越前勢の二の手」が号令 move・行き先無しのまま
    //   西の柵の外 (-44,-42) に 392〜512秒の二分立ち、寄る敵とも斬り合わなかった＝止まり四回の内三回）：上の惣構の備と同じ形の味方の組
    //   → 行き先も道も無い move の味方の組（自分の組・供・行軍は除く）は、九秒（三秒おき三度）続けばその場を持ち場（hold）にして斬り合わせる（数・強さは同じ・?k11mv1=0 で前）
    if (!/[?&]k11mv1=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) {
      if (!g || g.team !== 0 || g.isPlayerSquad || g.isTomo || g.routed) continue;
      if (g.order !== 'move' || g.dest || g.path?.length || g._fjMoving || g.march || g.onArrive || !(g.count > 0)) { g._k11Mv1 = 0; continue; }
      if ((g._k11Mv1 = (g._k11Mv1 || 0) + 1) < 3) continue;
      const c = g.center?.(); if (!c) continue;
      g._k11Mv1 = 0; g.order = 'hold'; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z };
      for (const u of g.units) if (u.alive) { u.moveTo = null; u.aiT = 0; }
    }
    // 12/25 05:50 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0548・679秒 ★「行き先があるのに20秒動かない兵」本多政重の二の手・move・
    //   竹束の陣の裏 (-14,152) から行き先 (-8,134) の十八m 手前・態[軽外・遠止箱]）：遠い兵の一歩が竹束の列の当たりの箱に塞がれ、共通の道探し（K108BOX）でも抜けない
    //   → 行き先を持つ move の味方の組で、行き先の二十二m 内に箱で止まる遠い兵が居て、それが九秒（三秒おき三度）続いたら、着いた事にしてその場を持ち場（hold）に
    //   （b_osaka.js の osk780Arrive と同じ見方・数・強さは同じ・?k11arr=0 で前）
    if (!/[?&]k11arr=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) {
      if (!g || g.team !== 0 || g.isPlayerSquad || g.isTomo || g.routed || g.civ || g.order !== 'move' || !g.dest || g.onArrive || g.march || !(g.count > 0)) { if (g) g._k11Arr = 0; continue; }
      let bn = 0;
      for (const u of g.units) if (u.alive && !u.gone && u._farWhy === '箱' && Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) < 22) bn++;
      if (!bn) { g._k11Arr = 0; continue; }
      if ((g._k11Arr = (g._k11Arr || 0) + 1) < 3) continue;
      const c = g.center?.(); if (!c) continue;
      g._k11Arr = 0; g.order = 'hold'; g.dest = null; g.keepMoveOrder = false; g.anchor = { x: c.x, z: c.z };
      for (const u of g.units) if (u.alive) { u.moveTo = null; u.aiT = 0; }
    }
    // 12/12 15:40 UTC クラウド 真田丸の一時間の持ち主 act bot --mobile（1524・850秒 ★「行き先があるのに20秒動かない兵」真田丸 惣構の備 2 一・号令 attack・
    //   行き先 (-28,2)＝丸の外・間に塀・隊速0）：丸の内の惣構の備（上の六十m 外の拾いに掛からない）が丸の外の行き先を持ったまま塀に阻まれて立った
    //   → 斬り合っていない attack の組が九秒（三秒おき三度）ほとんど動かなければ、その場を持ち場（hold）にして待たせる（数・強さは同じ・?k1212sh=0 で前）
    // 01/02 09:20 UTC クラウド 真田丸の一時間の持ち主（せっかち bot --mobile 描かず speed4 THREE_LOCAL 0907 の一本・紙 docs/specs/k11s3pl_0102.md）：
    //   ③『横の鉄砲衆を抑えよ』が 136秒（276→412）。本人は丸の正面の西寄り (-25,10)・道の弧の印の二十m 手前で、③の頭の後に柵の外へ出た
    //   惣構の備 1 一（attack）に付きまとわれ、退いては寄るを百秒余りくり返し討ち 0（07:36 の 133秒の回も同じ組）。③の頭の引かせ（k11s3pull）は一度きり
    //   → ③の間（柵の内の予備が押し返す F.s3Push の前まで）は三秒ごとに、本人から三十m 内で柵の外に出た attack の惣構の備を近い口へ引かせる（同じ withdraw・数・強さは同じ・?k11s3pl=0 で前）
    if (K11S3PL && F.step === 3 && !F.s3Push && rt.player?.u?.alive) {
      const pp = rt.player.u.pos;
      for (const g of rt.army.groups) {
        if (!g || g.team !== 1 || gone(g) || g.stay || g.routed || g.order !== 'attack' || !/惣構の備/.test(g.name || '')) continue;
        const c = g.center();
        if (rOf(c.x, c.z) > FENCE_R - 1 && Math.hypot(c.x - pp.x, c.z - pp.z) < 30) withdraw(g, PORT(angOf(c.x, c.z) < 0 ? -1 : 1));
      }
    }
    if (!/[?&]k1212sh=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) {
      if (!g || g.team !== 1 || g.routed || g.order !== 'attack' || !g.dest || g.focus || !/惣構の備/.test(g.name || '')) continue;
      const us = g.units.filter((u) => u.alive && !u.gone && !u.dying);
      if (!us.length || us.some((u) => u.atk)) { g._k11St = null; continue; }
      let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
      const s = g._k11St;
      if (!s || Math.hypot(cx - s.x, cz - s.z) > 1.5) { g._k11St = { x: cx, z: cz, n: 0 }; continue; }
      if (++s.n >= 3) { g.order = 'hold'; g.dest = null; g.onArrive = null; g.anchor = { x: cx, z: cz }; g.stay = true; g._k11St = null; }
    }
    // 12/19 12:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 1039・602秒／1012-3・713秒 ★「行き先があるのに20秒動かない兵」惣構の備 1 二 の一人・attack・
    //   行き先は丸の外 (12,61)・(-13,14)・(-18,1)・間に塀・隊速0）：組の真ん中は動いて見え、上の九秒の見張り（真ん中で測る）に掛からず、一人だけ塀の前で立った
    //   → 斬り合っていない attack の惣構の備の兵が、行き先との間に塀のまま十二秒（三秒おき四度）ほとんど動かなければ、組をその場の持ち場（hold）にして丸の内で待たせる
    //   （数・強さは同じ・?k11wu=0 で前）
    if (!/[?&]k11wu=0/.test(globalThis.location?.search || '')) for (const g of rt.army.groups) {
      if (!g || g.team !== 1 || g.routed || g.order !== 'attack' || !/惣構の備/.test(g.name || '') || g.units.some((u) => u.alive && u.atk)) continue;
      let hit = false;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.dying) continue;
        // 遠い軽い兵（qualityAbstract・farSim）は _farWant へ歩く（audit.js と同じ見方）。的あり（g.focus）の組も、的が塀の向こうなら同じく待たせる（act bot 1220-3・845秒）
        const mt = (u.qualityAbstract || u.farSim) ? u._farWant : u.moveTo;
        if (!mt || Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 1.6 || !rt.army.wallBetween?.(u.pos, -1, mt)) { UX(u)._k11Wu = null; continue; }
        const s = UX(u)._k11Wu;
        if (!s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1) { UX(u)._k11Wu = { x: u.pos.x, z: u.pos.z, n: 0 }; continue; }
        if (++s.n >= 4) { hit = true; break; }
      }
      if (!hit) continue;
      const c = g.center?.(); if (!c) continue;
      g.order = 'hold'; g.dest = null; g.onArrive = null; g.focus = null; g.anchor = { x: c.x, z: c.z }; g.stay = true; g._k11St = null;
      for (const u of g.units) { UX(u)._k11Wu = null; if (u.moveTo && rt.army.wallBetween?.(u.pos, -1, u.moveTo)) u.moveTo = null; }
    }
    // 道を歩いて出てくる惣構の備（画面の外から歩く _fjHid の道）が塀に阻まれ、move のまま九秒ほとんど動かなければ、その場で持ち場（hold）に
    for (const g of rt.army.groups) {
      // 遠くで思考を間引いた惣構の兵は、共通の散らしでは動かず重なり続ける。
      // 待機中の重なりだけを少しずつほどき、塀や歩けない場所は越えない。
      // 12/05 07:10 UTC クラウド 真田丸の一時間の持ち主 act bot --mobile（0653-2・421秒 ★★「隊が一点に重なって止まる」真田丸 惣構の備 1 二・五人・号令 attack・行き先3m・(-1,-16)）：
      //   丸の内へ戻った惣構の備は号令 attack のまま重なり、hold だけをほどくこの所に掛からなかった → 斬り合っていない attack の組も同じくほどく（数・強さは変えない）
      // 12/05 13:15 UTC クラウド 真田丸の一時間の持ち主 act bot --mobile（1302・256秒 ★「隊が一点に重なって止まる」西の土塁の槍の守り・五人・号令 attack・行き先無・(-46,-42)・qualityAbstract5）：
      //   ③の横の鉄砲衆の前に据えた槍の守り（fixed）も、遠くで思考を間引かれて一点に重なったまま二十秒 → 同じくほどく（持ち場へは変えず attack のまま・数・強さは同じ）
      // 12/12 16:10 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 1600・171秒 ★★ 前田の手の新手・八人・attack・行き先無・(30,-2)・qualityAbstract8・散らしの四秒後に重なり直す）：
      //   味方の新手（③の flankAid・古い新手 oldAids）も同じくほどく（号令は attack のまま・数・強さは同じ・?k1212aid=0 で前）
      const k11Aid = !!g && (g === rt.flags.flankAid || (rt.flags.oldAids || []).includes(g)) && !/[?&]k1212aid=0/.test(globalThis.location?.search || '');
      const k11Guard = g && (k11Aid || g === rt.flags.flankGuard && !/[?&]k11gd=0/.test(globalThis.location?.search || ''));
      // 12/23 15:50 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1523-2・698秒 ★★ 伊木遠雄の隊 七人・attack・行き先無・(-93,-97)・qualityAbstract6 で重なる）：
      //   打って出の組の行き先の無い attack は上の move の見張り（k11mv0・k11sst）に掛からず、この散らしも惣構の備だけだった → 打って出の組も同じく散らす（数・強さは同じ・?k11sat=0 で前）
      const k11Sat = g && g.team === 1 && SALLY_RE.test(g.name || '') && !/[?&]k11sat=0/.test(globalThis.location?.search || '');
      // 12/25 06:00 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0558・754秒 ★★ 取って返す新手 十七人・hold・行き先0m・(46,-84)・qualityAbstract15・散らし二秒前）：
      //   逆寄せの波の組（共通の k780 の新手）もこの散らしの外で、遠くで思考を間引かれて一点に重なったまま → 同じくほどく（数・強さは同じ・?k11wst=0 で前）
      const k11Wst = g && g.team === 1 && g.name === '取って返す新手' && !/[?&]k11wst=0/.test(globalThis.location?.search || '');
      if (g && (g.team === 1 || k11Aid) && (g.order === 'hold' || g.order === 'attack') && !g.routed && (/惣構の備/.test(g.name || '') || k11Guard || k11Sat || k11Wst)) {
        // 12/12 15:55 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 1535・201秒 惣構の備 1 二・八人・行き先無しの attack で重なる）：
        //   本人の近く（思考を間引かれない兵）は上の qualityAbstract の拾いに掛からず重なったまま → 組の誰も斬り合っていない時は近くの兵もほどく（数・強さは同じ・?k1212st=0 で前）
        const idle = !/[?&]k1212st=0/.test(globalThis.location?.search || '') && !g.units.some((u) => u.alive && u.atk);
        const us = g.units.filter((u) => u.alive && !u.gone && (u.qualityAbstract || idle) && !u.atk && !u.perch && !u.climb && !u.fleeing && !u.downed && !u.woundOut);
        let close = 0, cx = 0, cz = 0;
        for (let i = 0; i < us.length; i++) {
          cx += us[i].pos.x; cz += us[i].pos.z;
          for (let j = 0; j < i; j++) if (Math.hypot(us[i].pos.x - us[j].pos.x, us[i].pos.z - us[j].pos.z) < 0.5 && Math.abs(us[i].pos.y - us[j].pos.y) < 1.5) close++;
        }
        if (us.length >= 5 && close * 2 >= us.length) {
          cx /= us.length; cz /= us.length;
          // 12/05 08:10 UTC クラウド 真田丸の一時間の持ち主 act bot --mobile（0756・176秒 ★★ 惣構の備 1 二・五人・号令 attack・行き先無・(-6,-18)・散らしの二秒後）：
          //   attack のままでは三秒ごとに〇・六m ほどいても、狙いの無い寄りで同じ一点へ戻った → 斬り合っていない attack の組はその場を持ち場（hold）にして並ばせる
          // 12/24 11 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 0958・713秒 ★★ 惣構の備 1 二・十五人・attack・行き先無・(-8,-6)・行き先の種類13・持ち場15・散らし四秒前）：
          //   的（g.focus）の有る attack の組は上の持ち場への切り替えから外れ、三秒ごとに散らしても的へ向かう軽い兵の行き先で同じ一点へ戻り二十秒重なった
          //   → 散らした後、七秒内にまた重なった斬り合っていない惣構の備は、的が有っても外してその場を持ち場にする（数・強さは同じ・?k11sf=0 で前）
          const reStack = g._k11Sc != null && rt.t - g._k11Sc < 7 && !/[?&]k11sf=0/.test(globalThis.location?.search || '');
          g._k11Sc = rt.t;
          if (!k11Guard && g.order === 'attack' && !g.units.some((u) => u.alive && u.atk) && (!g.focus || reStack)) { g.order = 'hold'; g.dest = null; g.onArrive = null; g.focus = null; g.anchor = { x: cx, z: cz }; }
          for (let i = 0; i < us.length; i++) {
            const u = us[i], a = i * 2.4, r = 1.3 * Math.sqrt(i + 0.5);
            const dx = cx + Math.cos(a) * r - u.pos.x, dz = cz + Math.sin(a) * r - u.pos.z;
            const d = Math.hypot(dx, dz) || 1, k = Math.min(0.6 / d, 1);
            const x = u.pos.x + dx * k, z = u.pos.z + dz * k;
            if (rt.world.walkable?.(x, z) === false || rt.army.wallBetween?.(u.pos, -1, { x, z })) continue;   // 12/05 クラウドか K168：自軍の柵も越えない（u.team だと2.5m 内の味方の柵を通した）
            u.pos.x = x; u.pos.z = z;
            const h = rt.world.heightAt?.(x, z); if (Number.isFinite(h)) u.pos.y = h;
            u.moveTo = null; u._farWant = null;
          }
        }
      }
      // 11/28 真田丸の一時間の持ち主（act bot 431秒 惣構の備 5 一 が attack のまま (-32,-61) に五人重なり、共通の散らしの直後に塀へ押し戻された★★）：
      //   attack の惣構の備も、十秒内に散らされたのに九秒動かなければ、その場で持ち場（hold）に（07:19 の act bot 366秒：hold の 5 二 が四十m 先の持ち場へ押して (1,-68) に重なり直した＝hold も持ち場を今の所へ）
      //   11/28 16:55 UTC 持ち主（act bot 436秒：hold の 5 二 が (1,-68) で行き先三十六m のまま重なり★★・散らしの四秒後）：持ち場が二十m より遠い hold は散らしの有無に関わらず見る・二m 内の揺れも止まりと見る
      const farHold = !!g && g.order === 'hold' && g.anchor && g.center && (() => { const c0 = g.center(); return Math.hypot(c0.x - g.anchor.x, c0.z - g.anchor.z) > 20 && Math.hypot(c0.x - C.x, c0.z - C.z) > 60; })();   // 丸の柵前・丸の内の組は今のまま（⑤の破れ口の組を据えない）
      if (!g || g.team !== 1 || !(g.order === 'move' || farHold || ((g.order === 'attack' || g.order === 'hold') && g._sgAt != null && rt.t - g._sgAt < 10)) || !/惣構の備/.test(g.name || '') || !(g.count > 0)) continue;
      const c = g.center?.(); if (!c) continue;
      // 散らした直後も古い持ち場を目指すと、丸の内の塀際で再び重なる。
      if (g.order === 'hold' && g._sgAt != null && g._sdScatter !== g._sgAt) {
        g._sdScatter = g._sgAt; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.keepMoveOrder = false;
        for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
      }
      const L = g._sdL;
      if (L && Math.hypot(c.x - L.x, c.z - L.z) < (farHold ? 2 : 1)) { if ((L.n = (L.n || 0) + 1) >= 3) { g.order = 'hold'; g.dest = null; g.onArrive = null; g.path = null; g.anchor = { x: c.x, z: c.z }; g._sdL = null; continue; } }
      else g._sdL = { x: c.x, z: c.z, n: 0 };
    }
  }
  // 携帯：道の始めの行軍の列（飾りの列・筋書きに関わらない）は、段2からは本人が四十m 離れたら外す。井伊・越前の足軽は 16→8（味方だけ・敵は減らさない）
  const mg = F.marchG, P = rt.player?.u;
  // 11/29 UTC 真田丸の持ち主（K564）：①の篠山へ登る間も行軍の列が立ったまま開戦〜①が 274 → ①から外す（本人が四十m 離れた時だけ・今まで通り・枝 cloud/sanadamaru-room-0829 の直し）
  // 11/29 09:55 UTC 持ち主（K564）：五秒ごとの数えで開戦〜三十三秒が 273（決めの 270 越え）＝行軍の列の十八人 → 携帯は列の後ろの八人を始めに外す（侍と前の十人で列は残る）
  if (isTouch && mg && !F._mgTrim) {
    F._mgTrim = true;
    const us = (mg.units || []).filter((u) => u.alive && !u.gone && !u.name && u.type !== 'samurai');
    for (const u of us.slice(Math.max(0, us.length - 8))) { if (K11PV && seenNow(rt, u)) continue; try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }   // 12/26 k11pv：映る者は外さない
  }
  if (isTouch && mg && !F._mgOff && (F.step || 0) >= 1 && P?.alive) {
    const us = (mg.units || []).filter((u) => u.alive && !u.gone);
    if (!us.length) F._mgOff = true;
    else if (!us.some((u) => Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40)) { let left = 0; for (const u of us) { if (K11PV && seenNow(rt, u)) { left++; continue; } try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } if (!left) F._mgOff = true; }   // 12/26 k11pv：四十m は画面の内＝映る者は残し、外れた時に外す
  }
  if (!F.maruRes || (F._rmT = (F._rmT || 0) - dt) > 0) return;
  F._rmT = 2;
  for (const g of F.maruRes) {
    if (!g._pool || !g._pool.length || g.routed) continue;
    const live = (g.units || []).filter((u) => u.alive && !u.gone).length;
    if (live >= (g._cap ?? 8)) continue;
    // K712（kaito 11/26「兵が近くでループしてくるのはやめて」）：討たれた分を同じ所で埋めるのは、本人が組の持ち場から六十m より遠い時だけ（丸の柵前・丸の内では埋めない）
    const a = g.anchor, pp = rt.player?.u?.pos;
    if (a && pp && !(typeof location !== 'undefined' && /[?&]k712off\b/.test(location.search)) && Math.hypot(a.x - pp.x, a.z - pp.z) < 60) continue;
    const spec = g._pool.shift();
    try { const out = rt.army.spawn(g, [spec]); for (const u of (Array.isArray(out) ? out : g.units)) u.keepReal = true; } catch (e) { g._pool = null; }
  }
}

STAGES.k11_sanadamaru = [['篠山の頂まで登れ'], ['竹束で寄せ、正面の柵を引き倒せ', st(2)], ['真田丸の西へ回り込め', st(3)], ['真田丸の柵前で前線を整理せよ', st(4)], ['真田丸を突破せよ', st(5)], ['篠山の北の麓へ味方を退かせろ', st(6)], ['味方を竹束の陣へ退かせろ', st(7)]];

// K1756-124（文句表 24「柵に触っていないのに 引き倒せ 5/9 の数が増える」）：札の数は共通の決まり（goals5.js の FOE_VERB）が「引き倒せ」の「倒せ」に当たって
//   寄せて来た敵の討たれた数を出していた。②は柵が倒れると明ける段なので数を出さない（ほかの段は共通のまま）。?k1756saku=0 で前
if (!/[?&]k1756saku=0\b/.test(globalThis.location?.search || '')) k11_sanadamaru.stageFoeCount = (rt) => (rt.flags.step === 2 ? null : undefined);

// 待つ備・前の厚み（depth_reserve.js）の真田方の新手は丸の内（塀の内）にだけ置く。柵の外の野に湧くと、本人が柵前で新手に斬られ続けて倒れた（11/13 クラウドせ act bot：310秒 受傷480 が新手）
// 寄せ手の新手は南の攻め道に限り、隊の幅ぶん柵から離す。北の惣構の前へ置くと壁際で一点に重なり、攻めへ合流できない。
k11_sanadamaru.reserveOk = (rt, p, foe) => rt.flags.step < 6 && (foe
  ? Math.hypot(p.x - C.x, p.z - C.z) < WALL_R - 3
  : p.z >= C.z + 12 && rOf(p.x, p.z) > FENCE_R + 14);

// P7（K427）：塀の撃ち手の撃ち方は kaito がほめた物（真田丸の撃ってくる所）。共通の一斉射の号令（wall_volley.js）で待たせない
k11_sanadamaru.noWallVolley = true;
// 12/05 クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 1551）：③「西の柵の前まで寄せよ」の印「真田丸の西の柵」に着くと共通の K473 が③の呼び名「真田丸」で右上を④「柵前で前線を整理せよ」へ進め、
//   柵を打ち倒す・槍を受ける・退く間（254〜310秒）右上と段が食い違った。右上は段の旗（F.step）で決める（前田編の写しにも効く・?goalarr=1 で前）
k11_sanadamaru.goalArrOff = true;
k11_sanadamaru.botDbg = (b) => { const o = (b.objectives || []).find((x) => !x.state && x.kind !== 'side'); const m = b.markers.find((k) => !k.red); const q = m && (typeof m.pos === 'function' ? m.pos() : m.pos); const u = b.player.u, e = b.army.nearestEnemy(u, 12); let al = 0; for (const o of b.army.units) if (o.alive && o !== u && o.team === u.team && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 2.5) al++; return `${(o?.text || '-').slice(0, 8)}@${q ? q.x.toFixed(0) + ',' + q.z.toFixed(0) : '-'}e${e ? (e.group?.name || e.type).slice(0, 6) + Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z).toFixed(0) : '-'}a${al}w${b.player.weapon || ''}`; };   // K582 11/21 クラウド 持ち主：act bot が③で倒れた時の足跡に、今の任務と印の場所を残す

// K674（11/26 クラウドせ）：竹束の陣へ戻った後の冬の陣の続きの三段（tokugawa_more2.js）で一戦10任務に。前田編の写しには足さない
// 12/05 15:05 UTC クラウド 真田丸の一時間の持ち主（⑤の討ち取り0・act bot --mobile 三本の二秒ごとの記録）：罠の後の打って出（大助・伊木・槍の二番手・東の口）が
//   着くと、本人は命六割・気力満ちたままでも共通の survive の「避」（敵五m 内の数＞味方）で走って離れ、新手と先手の列から四十m 外れて⑤の討ち取り 0〜1。
//   前田編（b_osaka.js sanadamaru.botDuel）と同じ口：⑤の命の下限（hold5）が効いている間、打って出の組の槍・侍が八m 内に居れば受けて立つ（遊び手の側の直し・敵は弱めない）
// 12/26 22:00 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず --speed=4 POSLOG 2152：②『柵を引き倒せ』の 136〜173秒、東の口の番の槍五人が本人の脇に来ても
//   命四割八分で共通の survive の「避」が先に回り、k11s2bot の寄って突くが効かず段2 の討0・命 100→24）。⑤と同じ口で、柵を引く間だけ東の口の槍・侍が八m 内なら
//   命三割五分までは受けて立つ（'hard' でないので三割五分を割れば前の通り退く・槍の数・強さ・刻は同じ・遊び手の側だけ・?k11s2duel=0 で前・紙 docs/specs/k11s2duel_1226.md）
const K11S2DUEL = !/[?&]k11s2duel=0(&|$)/.test(globalThis.location?.search || '');
const K11S5DUEL = !/[?&]k11s5duel=0(&|$)/.test(globalThis.location?.search || '');
k11_sanadamaru.botDuel = (b) => {
  const F = b.flags, u = b.player && b.player.u;
  if (K11S2DUEL && K11S2BOT && u && u.alive && !F.ending && F.step === 2 && F.breaking && F.dp && F.dp.on)
    return b.army.units.some((e) => e.alive && !e.fleeing && !e.dying && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' && !e.isStruct &&
      /東の口/.test(e.group?.name || '') && Math.abs(e.pos.y - u.pos.y) < 3 && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 8);
  // 12/27 05:00 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず --speed=4 POSLOG 0452：⑤の罠から二十八秒で下限 hold5 が解けると、
  //   命十割のまま大助の隊六人が五m 内に来ても共通の survive の「避」（囲み）で四十m 離れ、⑤の討2 は全部打って出の前・⑥の討0）。
  //   下限が解けた後も⑤の間は、打って出の組の槍・侍が八m 内なら命三割五分までは受けて立つ（'hard' でないので割れば前の通り退く・遊び手の側だけ・
  //   敵の数・強さ・刻は同じ・?k11s5duel=0 で前・紙 docs/specs/k11s5duel_1227.md）
  if (K11S5DUEL && u && u.alive && !F.ending && F.step === 5 && !F.s5Bail && F.trapped && !(u.hpFloor > 0) && u.hp > u.maxHp * 0.35)
    return b.army.units.some((e) => e.alive && !e.fleeing && !e.dying && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' &&
      SALLY_RE.test(e.group?.name || '') && Math.abs(e.pos.y - u.pos.y) < 3 && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 8);
  // 12/27 04:40 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 0413・0420 の三本で⑥の討 0・0・2：『麓へ追い縋る真田の槍』五人が本人の脇に居る六十秒、
  //   息 5〜16 で共通の survive の「避」が先に回り逃げ回った＝②の k11s2duel と同じ根）。⑥の槍が八m 内なら命三割五分までは受けて立つ（遊び手の側だけ・槍の数・強さは同じ・?k11s6duel=0 で前）
  if (u && u.alive && !F.ending && F.step === 6 && F.k1497s6 && !F.k1497s6.over && !/[?&]k11s6duel=0(&|$)/.test(globalThis.location?.search || ''))
    return F.k1497s6.g.units.some((e) => e.alive && !e.fleeing && !e.dying && Math.abs(e.pos.y - u.pos.y) < 3 && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 8);
  if (!u || !u.alive || F.ending || F.step !== 5 || F.s5Bail || !F.trapped || !(u.hpFloor > 0)) return false;
  return b.army.units.some((e) => e.alive && !e.fleeing && !e.dying && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' &&
    SALLY_RE.test(e.group?.name || '') && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 8) ? 'hard' : false;
};
// 12/05 19:05 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile POSLOG 一秒ごと 1847〜1903 の五本に四本）：②「竹束の陰に入って柵へ寄れ」で
//   狙う敵も無いまま、塀の鉄砲の玉を避ける横歩き（いつも同じ側へ三歩）を繰り返し、印 (10,16) から東の口の外 (46〜57,-21〜7) まで四十m 流れて二十〜三十秒戻れなかった
//   → 段2・段3 で印から十m より遠い時は、印から遠ざかる横歩きをしない（逆の側を試し、それも遠ざかれば避けずに印へ歩く）。遊びの中身・敵は変えない（?k11cov=0 で前）
k11_sanadamaru.botCoverBlocked = (b, from, to) => {
  const F = b.flags, q = F?.dp?.cur?.at;
  if (b.def?.key !== 'k11_sanadamaru' || !q || !(F.step === 2 || F.step === 3) || /[?&]k11cov=0/.test(globalThis.location?.search || '')) return false;
  const d0 = Math.hypot(from.x - q.x, from.z - q.z);
  return d0 > 10 && Math.hypot(to.x - q.x, to.z - q.z) > d0 + 0.5;
};
import { moreSteps, MORE } from './tokugawa_more.js';
import { drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { campK } from './b_mid.js';
import { enemyGroupK, allyGroupK, prewarmLooksK, wallLineK } from './bhelp.js';
import { finalizeSimpleBatchK } from './props.js';
moreSteps(k11_sanadamaru, MORE.k11_sanadamaru);
// 12/26 ⑧の四十三：終の逆寄せの「侍大将を討て」は、侍大将が討たれ本人も戦った時だけ済の印（k780_jikan.js・前田編は前のまま・?matsu=0 で前）
k11_sanadamaru.k780NeedLead = k11_sanadamaru;
k11_sanadamaru.needHandDef = k11_sanadamaru;   // 段の needHand はこの戦だけ（b_depth.js・前田編は前のまま）

export { k11_sanadamaru, siegeRow };   // siegeRow：前田編（b_osaka.js）が③の西の通り道に竹束を立てる（12/05）
export default k11_sanadamaru;
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k11_sanadamaru, [['真田丸', KW.fw(C.x, C.z)], ['篠山', SASA], ['八丁目口', KW.fw(HACHI.x, HACHI.z)]]);
// 12/26 09:20 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず --speed=4 0910：締めの逆寄せの二度目が 774〜782秒に〔送1:1〕〔送2:1〕＝新手が一人・二人ずつ
//   九十五m 先に立つ＝ちょびちょび湧き）：枠を空ける k780Live（遠く画面の外の味方を下げる）で足りない時、共通の本物の兵の上限（K1270）で波が削られていた。
//   雑賀・岩村・賤ヶ岳と同じ共通の口（k780_jikan の def.k780CapKeep）で、波を十四人までは上限で削らない（携帯の上限 250 の内・数の書き・強さ・出所は同じ・?k11ck=0 で前）
if (!/[?&]k11ck=0(&|$)/.test(globalThis.location?.search || '')) k11_sanadamaru.k780CapKeep = 14;
// k11s2need の botStat（②の縛りが解けた時の本人の討・秒・尽＝番の槍が崩れた）
{ const bs6 = k11_sanadamaru.botStat; if (bs6) k11_sanadamaru.botStat = function (...a) { return bs6.apply(this, a) + (K11S6L.length ? '・⑥槍 ' + K11S6L.join(' ') : ''); }; }
if (K11S2NEED) { const bs0 = k11_sanadamaru.botStat; if (bs0) k11_sanadamaru.botStat = function (...a) { return bs0.apply(this, a) + (K11S2NL.length ? '・②縛 ' + K11S2NL.join(' ') : ''); }; }
{ const bs4 = k11_sanadamaru.botStat; if (bs4) k11_sanadamaru.botStat = function (...a) { return bs4.apply(this, a) + (K11S4ESC ? '・④脇 ' + K11S4E.sec + '秒' : ''); }; }
