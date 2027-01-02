import { onF84Exit } from './f84_leak.js';   // 12/23 F84（?f84leak=1）
import { k1444s } from './k1444s.js';
import { instLod } from './inst_lod.js';
import { bigPushOn, byMission } from './oogassen.js';   // 12/16 大合戦の押し寄せ
import { aheadOf } from './scene_beats.js';
import { retreatRunFromBlade, retreatAttacker, retreatLeavesBlades } from './bot_retreat.js';
import { bodyGeometry } from './units_model.js';
import { isTouch } from './touch.js';
import { fujinRealN } from './fujin_layout.js';
import { lodSwap, muddyFlag, umaGeometry } from './units_flags.js';
import { rockShape } from './rock_shape.js';
import { woodTex, barkTex } from './nature.js';
import { rosterPlan, rosterBuild } from './jinkei_roster.js';
// ======================================================================
// 織田家編　手取川の戦い（天正五年九月二十三日）
// 能登の七尾城を助けに、柴田勝家を大将とする織田勢が加賀へ入り、手取川を越えた。
// 七尾城は七つの尾根に広がる巨大な山城。上杉謙信が重臣を寝返らせて落とし、勝家の救援は間に合わなかった。
// その知らせから退き口を始める。七尾は能登にあり、加賀の川岸に天守・白壁・高い石垣の城を置かない。
// 足軽は柴田勝家の手。①退き始めと川の詰まり ②柴田の殿→逆襲→本隊を渡す→三本の線で退く
// ③最後に自分の組も増えた川を渡る ④南の岸で遅れた殿の列を待ち、退く
// 秀吉の離陣は開戦前の知らせで振り返る。勝利は討取りではなく、味方を生きて渡すこと。
// 大軍は初めから備えごとに置く。上杉の射手は北岸から渡り口を狙う
// 戦の大きさには諸説あり、ここでは退き口として描く
// 向き：南（+z）の岸が味方の退く先。川は南東から北西へ流れる。北（-z）から上杉勢が来る
// ======================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { distToPolyline } from './world.js';
import { nobori, tawara, campfire, solidCircle, solidRect, solidSeg, hut, dou,
  bobosaku, hiraTateGeo, yagura, makeSimpleBatch, finalizeSimpleBatch, hasa, kagaribiBatch, kagaribiShared } from './props.js';
import { tabaGeo, tabaMat } from './taketaba.js';
import { RANKS } from './state.js';
import { S as SETTINGS } from './settings.js';
import { unitPos } from './bhelp.js';
import { allyGroup, enemyGroup, SH, shSide } from './tedorigawa/side.js';   // K661：織田方・上杉方の組（u12 は側を入れ替える）
import { dress, gone } from './b_inabayama.js';
import { KIT } from './b_nagashinojo.js';
import { depthStart, depthTick, hold, depthBot } from './b_depth.js';
import { uS, uA, uC, round, gunLine, camp } from './b_mid.js';
import { sightUnit, sightScreenUnit, sightPoint } from './battle_sight.js';
import { VIEW } from './viewport.js';
import { goalTarget } from './goals5.js';
import { goalsTick } from './hud_goals.js';
import { timeslipField } from './timeslip_field.js';
import { liteMat, sway } from './world_vegetation_materials.js';
import { TEDORIGAWA_KACCHU } from './kacchu_data.js';
import { NAMED_GEAR } from './named_gear.js';
import { dressStage } from './stage_dress.js';
import { sfx } from './audio.js';
import { install as installNanao } from './tedorigawa/nanao.js';   // 0〜3分：物見と荷駄を焼き捨てる退き始め
import { install as installKonzatsu, prep as prepKonzatsu } from './tedorigawa/konzatsu.js';   // 3〜6分：増水と渡り口の混雑・横から来る騎馬
import { install as installYoin, YOIN_SEC } from './tedorigawa/yoin.js';
import { kenshinStep } from './tedorigawa/kenshin.js';
import { place as placeUesugiBushou } from './tedorigawa/bushou.js';   // 上杉の後方の指揮役
import { monogashiraDuel, monogashiraWalk } from './tedorigawa/monogashira.js';   // 南岸の殿の段：上杉の物頭の名乗り
import { tedoIdleFar, tedoMemCap } from './tedorigawa/yasumi.js';
import { MEM_BUDGET, realCapOf, REALCAP_Q } from './device_tier.js';
import { sleepFarFor } from './real_focus.js';
// 11/22 クラウド 手取川の持ち主（K564）：記憶4GB 以下の携帯だけ、渡る段で足す南岸の後続と濁流の列の足軽を三分の二に（mem=4 の数え 270秒 241＝予算205越え）。名のある将・旗・鉄砲はそのまま
const memN = (n) => (isTouch && MEM_BUDGET.real ? Math.round(n * 0.65) : n);   // 遠くで持ち場に立つだけの組を休ませる（重さ）
import { install as installFurikiru, stage as stageFuriCav } from './tedorigawa/furikiru.js';   // 最後の段：追手を振り切る（12〜13分）   // 北岸の殿の三つ目の持ち場：謙信の旗本（9〜11分）   // 渡った後の余韻（最後の30秒）
import { sideGuard } from './guard_refill.js';   // 11/21：深手で囲まれたら近い味方の組が横を守る
// 11/21 K516：英語の時だけ字の表を読む（i18n_tedorigawa.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
import { TK as TD_K, TD_HALF, TD_SEG, TD_AREA } from './tedorigawa/wide.js';   // 12/09 クラウドし K834：地面の端だけ東西と南へ
if (isEn()) import('./i18n_tedorigawa.js').then((m) => addEn(m.default)).catch(() => {});
// 12/16 14 UTC クラウドわ（Opus・重さ）：渡りの段の入り（cross）で南岸の三組・濁流の二列（約48人・侍と騎馬）を一コマで作り 94ms 止まっていた（_f19 139.2秒）。
//   五つとも一コマ二人ずつ組む（allyGroup の queue・数・並び・持ち場は同じ）。?k1216tdq=0 で前
const TDQ = !(typeof location !== 'undefined' && /[?&]k1216tdq=0/.test(location.search)) ? { queue: true } : {};
// 11/19 03:40 UTC 手取川の持ち主（act bot 0335：命六割ほどで渡りの段に入り、北の水際で二の手と騎馬に背から囲まれ二十七秒で倒れた）：
//   渡りの段で追手の刃を七割にするのを、命四割を切ってから→六割を切ってからに（南岸の段・味方への刃は素のまま）
const CROSS_LOW = 0.6;
const TD_BOWSIDE = typeof location === 'undefined' || !/[?&]k1224tdbs=0/.test(location.search);
const TD_CROSSDMG = typeof location === 'undefined' || !/[?&]k1224tdcd=0/.test(location.search);
// 12/24 08:00 UTC クラウド手取川の持ち主（04:10・06:30 の【未】段2『北岸の篝火』で本人の討ちが 2・2・0 と少ない＝波は篝火の味方の列に討ち減らされ、本人の二十五歩内の上杉は三〜四人）：
//   段2 で本人の命が半ばより上、十八歩内に向けられる上杉が三人に満たない時だけ、四十歩内の手の空いた徒を二人まで本人へ呼ぶ（兵は足さず減らさず・?k1224tdfd=0 で前）
const TD_FEED2 = typeof location === 'undefined' || !/[?&]k1224tdfd=0/.test(location.search);
const TD_BOWFWD = typeof location === 'undefined' || !/[?&]k1224tdbf=0/.test(location.search);
// 12/24 12:05 UTC クラウド 手取川の持ち主（act bot 1141 の覗き：段1〜2 の 54〜139秒、弓組三人のうち後ろの二人が十七〜二十二歩先の上杉を前に的無しで立った＝川岸の土手の縁が見通し（terrainSees）を切り、前の一人だけが射ていた）：?k1224tdbr=0 で前
// 12/24 14:35 重さの帳 gate 二回とも ✕（描く回数 +10%・一コマ中央 +10〜12%・矢が増えた見込み）＝山なりの射は既定で切る（?k1224tdbr=1 で入れる）
const TD_BOWARC = typeof location !== 'undefined' && /[?&]k1224tdbr=1/.test(location.search);
// 12/24 14:05 UTC クラウド 手取川の持ち主（act bot 1151 の覗き：段2 の 170〜285秒、脇差を抜いた弓二人が組の的（g.focus・生きた上杉）を持ったまま浅瀬の口 (-1,-32)/(1,-32) で
//   百十五秒歩まなかった＝的が持ち場（anchor）から十四歩より外で、据えた組の綱に止められて寄れない）：渡りの前は、持ち場から十四歩より外の的を弓組から外す（?k1224tdbfo=0 で前）
const TD_BOWFOCUS = typeof location === 'undefined' || !/[?&]k1224tdbfo=0/.test(location.search);
const TD_BOWFOC = typeof location === 'undefined' || !/[?&]k1224tdbg=0/.test(location.search);
// 12/25 00:20 UTC クラウド 手取川の持ち主（act bot 2347：段2 の北岸 (-1,-30) で『柴田の弓組』が ord=attack・的無しのまま『着いて待つ』八回＝持ち場が殿の列（z-52）の二十二歩後ろで、
//   殿と斬り合う上杉が雨の届き（射程×0.65）の外・土手越しで見通しも切れる。矢は増やさない）：渡りの前、組の弓が六秒続けて的無しで六十歩内に上杉がいる時は、
//   持ち場を殿の列の八歩後ろ（z-44）へ一度だけ前へ出す（?k1225tdba=0 で前）
const TD_BOWADV = typeof location === 'undefined' || !/[?&]k1225tdba=0/.test(location.search);
const TD_BOWADV2 = typeof location === 'undefined' || !/[?&]k1225tdb2=0/.test(location.search);
const TD_BOWRALLY = typeof location === 'undefined' || !/[?&]k1225tdbr=0/.test(location.search);
const TD_HUNTKEEP = typeof location === 'undefined' || !/[?&]k1225tdhk=0/.test(location.search);
const TD_BOWFSTK = typeof location === 'undefined' || !/[?&]k1225tdfs=0/.test(location.search);
const TD_BOWLAST = typeof location === 'undefined' || !/[?&]k1225tdbl=0/.test(location.search);
const TD_BOW60 = !/[?&]k1226tdb6=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 弓組が十四秒的無し・歩かずなら六十歩内の上杉を的に渡す

// kaito 10/31：寄せる敵は、ほかの者より本人を多く狙う。本人から三十歩内で打ちかかる組を本人へ向ける
//   （三歩半内の別の敵には先に応じる）。本人が深手の時と、定義が門・櫓へ向けた組は外す。共通の兵の考えは触らない。
function huntPlayer(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  if (!P) return;
  // 個人の追加追撃と同じく、決着・一騎打ち・無敵中は隊全体にも本人を追わせない。
  // 渡河中も岸の下知を優先し、本人狙いで待つ備えまで川へ引き込まない。
  // 前の狙いも下の走査で外し、ほかの味方を攻める隊の狙いは保つ。
  const weak = !P.alive || P.invuln || rt.over || F.ending || rt.army.duel || F.step === 3 || F.paceFurikiru || P.hp < P.maxHp * 0.4;
  // 11/6 kaito 一4：敵は味方の兵も攻める。本人へ向けるのは一番近い一組だけ。
  let best = null, bestD = 30, held = null;
  for (const g of rt.army.groups) {
    if (g.team !== 1) continue;
    // 一騎打ちの相手の隊は狙いを外さない（外すと army_duel.js が「間合いが離れた」で勝負を即やめる。11/18 描かずの照らしで物頭の名乗りが六秒で消えた）
    if (rt.army.duel && rt.army.duel.foe.group === g) continue;
    // 12/25 18:10 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 1754 の POSLOG：続きの段の寄せ（hunt＝本人を狙う組・?k1225tdhn）が、出た時から
    //   本人を狙っていない＝この見回りが『振り切りの段（paceFurikiru）』『本人から四十五歩より遠い』で毎回狙いを外し、最後の組は退き口の旗の所に立ったまま
    //   百m 先の本人へ来ず、本人は討0 で〔失〕・五本に一本）：続きの段（k652m）の寄せの組は、この見回りで触らない（狙いは共通の b_depth の hunt のまま）。?k1225tdhk=0 で前
    if (TD_HUNTKEEP && rt.flags.k652m === 'on' && rt.flags.dp?.cur?.groups?.includes(g)) continue;
    const mine = g.focus === P;
    // 追わせない下知へ替わった隊にも、直前の本人狙いを残さない。
    // 共通の思考は focus を先に使うため、走査から外すだけでは追撃が続く。
    if (!g.count || g.noHunt || g.tedoRelieved || g.retreatOnly || g.tedoFrom && !g.tedoActive) {
      if (mine) g.focus = null;
      continue;
    }
    if (g.focus && !mine) continue;
    if (g._tdLsUntil > rt.t) { if (mine) g.focus = null; continue; }   // 12/19 tedoLeash：持ち場の外まで深追いした隊は三秒本人を追わない
    if (g.routed || weak || g.order !== 'attack' || g.isPlayerSquad) { if (mine) g.focus = null; continue; }
    const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (mine && d > 45) { g.focus = null; continue; }
    if (mine && !held) { held = g; continue; }
    if (mine) g.focus = null;
    if (d < bestD) { best = g; bestD = d; }
  }
  if (!held && best) best.focus = P;
}
// 11/15 K340（all_gate「cross 406秒で自分のそばの敵が6秒以上何もしない」）：持ち場の段の外（渡河・退き口）では pressPlayer が止まり、
//   道筋（path）で追う上杉が本人の肩の横を素通りしていた。三歩半の内で何もしていない者だけ、二人まで本人へ向ける（持ち場の守り・逃げる者は除く）
function besidePlayer(rt, dt) {
  const F = rt.flags;
  if ((F._besideT = (F._besideT || 0) - dt) > 0) return;
  F._besideT = 0.5;
  const P = rt.player.u, A = rt.army, now = A.time;
  if (!P?.alive || P.hp <= 0 || P.invuln || P.noTarget || rt.over || F.ending || A.duel || F.step === 3 && rt.world.inWaterAt(P.pos.x, P.pos.z)) return;
  // 11/18 22:45 持ち主（act bot 段2の138〜150秒「上杉の騎馬の後続が本人のそばで六秒動かない」二回）：持ち場の段は徒を pressPlayer が向けるが、
  //   騎馬（mounted）はそちらで外され、ここも段の間は止めていた。持ち場の段では騎馬だけをここで向ける
  const dpOnly = (F.step === 2 || F.step === 4) && F.dp?.on;
  let n = 0;
  for (const o of A.units) if (o.target === P && o.pullUntil > now && o._beside) n++;
  // 11/19 クラウド 手取川の持ち主（act bot 0154 段2の161秒：二人を向けた後の三人目の騎馬が肩の横で六秒立った）：持ち場の段の騎馬は三人まで
  const cap = dpOnly ? 3 : 2;
  for (let pass = 0; pass < (dpOnly ? 2 : 1); pass++) {
  F._besideFoot = pass === 1;
  // 徒は同時に一人まで（本人へ寄る数を増やしすぎない）
  let foot = 0;
  if (F._besideFoot) for (const o of A.units) if (o.target === P && o.pullUntil > now && o._beside && !o.mounted && o.type !== 'cavalry') foot++;
  for (const o of A.units) {
    if (n >= cap) break;
    // 12/24 03:50 UTC クラウド手取川の持ち主（00:08 の【未】act bot 2358 の407秒 南岸の段の入り：『渡ってくる上杉勢』の侍が本人のすぐそばで
    //   号令 path のまま六秒・訳 行1m・押1。17:10 の『侍大将が本人の三・五 m で六秒』と同じ形）：持ち場の段の二巡目は徒を一人までにしていたので、
    //   一人目が向いた後の二人目は、道（path）を押し合いで進めず本人の二歩半の内に立っていても狙いに入らなかった（pressPlayer は path の組を外す）。
    //   押されて止まった path の徒だけは、徒の一人の枠の外でも本人へ向ける（三人の上限の内・?k1224tdpj=0 で前）
    if (F._besideFoot && foot >= 1 && !(TD_PATHJAM && o.group?.order === 'path' && (o.jammed || o.jamT > 0) && Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) <= 2.5)) continue;
    // 騎馬の兵（type cavalry）も。pressPlayer は近い四人までで、五人目より外の騎馬が肩の横で立った（22:58 act bot 173秒）
    // 11/19 クラウド k365-cloud-03（cloud-37 の act bot 147秒：上杉の騎馬の後続の侍（徒）が本人のそばで六秒何もしない）：
    //   pressPlayer の近い四人の外の徒も同じ穴。持ち場の段でも、そばで手の空いた徒を一人ずつ向ける（騎馬を先に・三人の上限の内）
    if (dpOnly && !o.mounted && o.type !== 'cavalry' && !F._besideFoot) continue;
    if (!o.alive || o.hp <= 0 || o.dying || o.gone || o.team === P.team || o.isStruct || o.fleeing || o.noTarget || o.woundOut || o.rearWound || o.downed || o.target || o.atk ||
        o.type === 'gun' || o.type === 'bow' || o.group?.order === 'hold' || o.group?.routed || o.group?.noHunt || o.group?.tedoRelieved || o.group?.retreatOnly || o.group?.tedoFrom && !o.group.tedoActive) continue;
    if (Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) > 3.5 || Math.abs(o.pos.y - P.pos.y) > 1.8) continue;
    o.target = P; o.pullUntil = now + 3; o.watch = null; o._beside = true; n++; if (F._besideFoot) foot++;
  }
  }
  F._besideFoot = false;
}
// 11/17 持ち主（見回りの act bot：結末の余韻で上杉の足軽の新手が本人の四歩先で立ち止まる）：
//   win の時に南岸にいなかった備え（決着の間際に湧いた新手）は川へ引き返す道を持たない。
//   余韻の間、本人の六歩内にいる上杉の備えは一秒ごとに見て、同じく北岸の渡り口へ戻す。
function tedoEndingSendBack(rt, dt) {
  const F = rt.flags;
  if ((F._endBackT = (F._endBackT || 0) - dt) > 0) return;
  F._endBackT = 1;
  const P = rt.player.u, now = rt.army.time;
  if (!P?.alive || rt.over) return;
  // 11/18 K365 cloud-32（act bot 289秒 余韻：上杉の新手の足軽が南岸 (-9,38) で北岸への道を八秒以上進めず二十秒立った・4回）：
  //   川へ戻す道（path）の上杉の組で、八秒一 m も進めない兵がいれば、その組は今いる所で立って待つ（勝ち戦の余韻なので立っていて自然）
  for (const g of rt.army.groups || []) {
    if (!g || g.team === P.team || g.order !== 'path' || !g.retreatOnly) continue;
    let stuck = false;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing) continue;
      const k = u._tedoEndK || (u._tedoEndK = { x: u.pos.x, z: u.pos.z, t: now });
      if (Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1) { k.x = u.pos.x; k.z = u.pos.z; k.t = now; } else if (now - k.t > 8) stuck = true;
    }
    if (!stuck) continue;
    const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z;
    g.order = 'hold'; g.onArrive = null; g.path = null; g.noEngage = true;   // 立つだけ。『近い敵とは必ず打ち合う』で余韻の本人へ斬り掛からない
    for (const u of g.units) if (u.alive) { u.moveTo = null; u.target = null; u.watch = null; }
  }
  for (const o of rt.army.units) {
    const g = o.group;
    if (!g || g._tedoEndBack || g.retreatOnly || g.routed || o.team === P.team || !o.alive || o.gone || o.isStruct || o.fleeing) continue;
    if (Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) > 6) continue;
    g._tedoEndBack = true;
    g.focus = null; g.noHunt = true; g.fixed = false; g.retreatOnly = true; g.aggro = 0; g.seekRange = 0;
    g.order = 'path'; g.formation = 'column'; g.colW = 3;
    g.path = o.pos.z > FORD.z ? [[3, FORD.z + 10], [FORD.x + 6, FORD.z - 8]] : [[FORD.x + 6, FORD.z - 14]];
    g.pathIdx = 0;
    g.onArrive = (q) => { q.order = 'hold'; q.facing = 0; };
    for (const u of g.units) if (u.alive) { u.target = null; u.pullUntil = now; u.watch = null; u.moveTo = null; }
  }
  // 12/05 11:40 UTC クラウド手取川の持ち主（act bot 1133 の648秒 余韻：川へ引き返す『松林の鉄砲組』の足軽が本人の三歩半の内で六秒立った）：
  //   勝ち戦の余韻で引き返す上杉の兵は斬り掛からない決まり。本人の四歩内で狙いの無い者は、本人から離れる向きへ六歩よけて（二秒）から道へ戻る
  for (const o of rt.army.units) {
    const g = o.group;
    if (!g || !g.retreatOnly || o.team === P.team || !o.alive || o.gone || o.isStruct || o.fleeing) continue;
    // 12/23 14:30 UTC クラウド手取川の持ち主（act bot 0843 の698秒 振り切り：『松林の鉄砲組』の鉄砲が本人の1.2m で六秒立った）：
    //   引き返す組の鉄砲・弓が本人でない的を握ったまま（狙い・込め）だと、よけの外になって本人に重なって立つ。本人の四歩内なら的と込めを捨ててよける（?k1223tdgg=0 で前）
    const ranged = TD_GIVEGUN && (o.type === 'gun' || o.type === 'bow') && o.target !== P && !(o.swing && !o.swing.done);
    if (!ranged && (o.target || o.atk)) continue;
    const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 4 || Math.abs(o.pos.y - P.pos.y) > 3) continue;
    if (ranged && (o.target || o.atk || o.reload)) { o.target = null; o.atk = null; o.swing = null; o.reload = null; o.watch = null; }
    const ax = d > 0.2 ? dx / d : Math.sin(P.heading ?? 0), az = d > 0.2 ? dz / d : Math.cos(P.heading ?? 0);
    const m = o._tedoGive || (o._tedoGive = { x: 0, z: 0 });
    m.x = P.pos.x + ax * 7; m.z = P.pos.z + az * 7;
    if (rt.world.walkable?.(m.x, m.z) === false) { m.x = P.pos.x - az * 7; m.z = P.pos.z + ax * 7; }
    o.moveTo = m; o.aiT = 2;
  }
}
// 11/6 critic60：殿と南岸の持ち場で、三十歩内に上杉が二十人いても本人へ斬りかかる者がいなかった（命が一度も減らない）。
//   持ち場では十八歩内の近い四人（深手なら二人）。渡河の段は岸で接触した二人だけが応戦する。
// 渡りの段で本人が川の中にいる間は先へ延ばす（TD_WETCALM）。段が替われば・岸へ上がればすぐ行う
function tdAfterDry(rt, sec, fn) {
  const go = () => {
    const P = rt.player.u;
    if (TD_WETCALM && rt.flags.step === 3 && P?.alive && rt.world.inWaterAt(P.pos.x, P.pos.z) && !rt.over) rt.after(1, go);
    else fn();
  };
  rt.after(sec, go);
}
function pressPlayer(rt, dt) {
  const F = rt.flags;
  const P = rt.player.u, A = rt.army, W = rt.world, now = A.time;
  // 道順を持つ先手も岸では応戦する。川へ入った本人には狙いを残さず、渡河を優先する。
  const bankContact = F.step === 3 && P && !W.inWaterAt(P.pos.x, P.pos.z);
  const defending = (F.step === 2 || F.step === 4) && F.dp?.on;
  if (!P?.alive || P.hp <= 0 || P.noTarget || P.invuln || rt.over || F.ending || !(defending || bankContact) || A.duel) {
    for (const o of F._pressed || []) {
      if (o.target === P && o.pullUntil > now) { o.target = null; o.pullUntil = now; }
    }
    if (F._pressed) F._pressed.length = 0;
    F._pressT = 0;
    return;
  }
  if ((F._pressT = (F._pressT || 0) - dt) > 0) return;
  F._pressT = 0.4;
  // 11/21 クラウド 手取川の持ち主（act bot 0543：手負いで浅瀬を渡り南岸へ着いた八秒後、命三割で上杉の後備え二組に三秒で三度打たれ倒れた）：
  //   南岸へ着いて十二秒は、深手の本人へ向ける上杉を一人まで（本隊が篝火へ上がるまでの間）。
  const fresh = F.step === 4 && rt.t - F.stepT < 12;
  const max = bankContact ? (P.hp < P.maxHp * 0.35 ? 1 : 2) : P.hp < P.maxHp * 0.35 ? (fresh ? 1 : 2) : 4;
  const feed = TD_FEED2 && F.step === 2 && P.hp > P.maxHp * 0.5;
  let held = 0;
  const pick = F._pressPick || (F._pressPick = []);
  F._pressed ||= [];
  pick.length = 0;
  // 前の選び直しで向けた者も数える。十八歩を外れたり本人が深手になった時に、
  // 四秒残る狙いへ別の四人を重ねず、近い四人（深手なら二人）までに戻す。
  for (const o of F._pressed) {
    if (o.target === P && o.pullUntil > now) { o.target = null; o.pullUntil = now; }
  }
  F._pressed.length = 0;
  for (const o of A.units) {
    // 待機中は▼も出さない追手。本人が近づいても、出発の下知より先に引き出さない。
    // 持ち場を守る備えも、隊の「追わせない」下知を個人追撃で破らない。
    if (o.group?.noHunt || o.group?.retreatOnly || o.group?.tedoRelieved || o.group?.tedoFrom && !o.group.tedoActive) continue;
    // 後送中・倒れかけの兵は、通常の歩みを止めていても追加追撃で動いてしまうため外す。
    if (!o.alive || o.hp <= 0 || o.dying || o.gone || o.team === P.team || o.isStruct || o.fleeing || o.woundOut || o.rearWound || o.downed || o.dragging || o.noTarget || o.name || o.mounted ||
        o.type === 'gun' || o.type === 'bow' || o.type === 'busho' || o.group?.routed ||
        o.group?.order === 'retreat' || o.group?.order === 'flee' ||
        o.group?.order === 'path' && !bankContact) continue;
    const d = Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z);
    if (d > (bankContact ? 6 : feed ? 40 : 18) || Math.abs(o.pos.y - P.pos.y) > 1.8) continue;
    if (d > 18 && (o.atk?.target && o.atk.target !== P || o.swing && !o.swing.done)) continue;   // 遠くで味方と斬り結ぶ者は引き抜かない
    // 水中の追手を岸へ引き戻さず、壁越しの相手にも追加の狙いを与えない。
    if (bankContact && W.inWaterAt(o.pos.x, o.pos.z) ||
        A.wallBetween(o.pos, o.team, P.pos, (o.wpnKind || o.lookWeapon) === 'spear')) continue;
    // 通常の戦いで既に本人を狙う者も、距離順と追加追撃の人数制限を通す。
    // 先に数えると、深手でも四人以上へ追加の歩みを与えてしまう。
    o._pressD = d; pick.push(o);
  }
  if (held >= max || !pick.length) return;
  pick.sort((a, b) => a._pressD - b._pressD);
  let near18 = 0;
  for (const o of pick) if (o._pressD <= 18) near18++;
  for (let i = 0, far = 0; i < pick.length && held < max; i++, held++) {
    const o = pick[i];
    if (o._pressD > 18 && (near18 >= 3 || ++far > 2)) break;
    if (o.atk && o.atk.target !== P && o.swing && !o.swing.done) { held--; continue; }
    o.target = P; o.pullUntil = now + (bankContact ? 0.5 : 4); o.watch = null; o.moveTo = null;
    if (!F._pressed.includes(o)) F._pressed.push(o);
  }
}
// 12/13 00:30 UTC クラウド手取川の持ち主（act bot --mobile 描かず 0001-2：南岸の篝火の段 516〜523秒、命三割を切った本人が『東へ回る上杉勢』『渡ってくる上杉勢』の
//   足軽四〜五人に背と横から続けて打たれ、崩れ（よろめき）が切れぬまま倒れた＝何でやられたか分からない倒れ方）：南岸と退き道の持ち場で本人が命三割五分を切ったら、
//   本人へ刃を向ける徒の上杉は近い二人まで。三人目からは本人から離れる向きへ六歩下がらせ、一秒半あとに戻す（兵は足さず減らさず・名のある将と騎馬はそのまま・?k1213tdbr=0 で前）
// 12/19 07:40 UTC クラウド手取川の持ち主（act bot --mobile 描かず 0735：南岸の段 441〜459秒、命半ばを切って東へ退く本人が、北岸の段から残る
//   『上杉の弓衆の二の矢・三の矢』『南の岸への二の矢』に十三〜二十八歩から続けて射られ、受けた傷 384 の内 弓 138＝背の矢で何にやられたか分からない倒れ方）：
//   刃は cutFloor で 0.4 倍なのに矢は素のままだった。南岸と退き道の持ち場（段4）で命が半ばを切った間だけ、矢の傷を半ばに（矢の数・音・警告は同じ・?k1219tdar=0 で前）
const TD_GIVEGUN = !/[?&]k1223tdgg=0(&|$)/.test(globalThis.location?.search || '');
const TD_PATHJAM = !/[?&]k1224tdpj=0(&|$)/.test(globalThis.location?.search || '');
const TD_ARROW = !/[?&]k1219tdar=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 13:40 UTC クラウド手取川の持ち主（act bot 1152：渡りの段で倒れ・受けた傷の内 弓131＝渡りの段の矢は素のままだった）：渡りの段（段3）でも命が半ばを切った間だけ矢の傷を半ばに（?k1219tdar3=0 で前）
const TD_ARROW3 = !/[?&]k1219tdar3=0(&|$)/.test(globalThis.location?.search || '');
const TD_BANKWALK = !/[?&]k1219tdbw=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 南岸の追手を北の水際へ寄せるのは本人が浅瀬へ入ってから
const TD_RECOVER_FORD = !/[?&]k1219rec=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 南岸へ戻る印の真南が深みなら浅瀬の中央へ横に寄せる
const TD_BREATH = !/[?&]k1213tdbr=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 16:50 UTC クラウド手取川の持ち主（act bot --mobile 描かず 1636：段2 の終わりに命110→37 のまま渡りの段へ入り、浅瀬の口 (9,-23) で
//   『浅瀬を渡る上杉の新手・二番手』『回り込む上杉勢』『渡る上杉の最後の追手』に背と横から続けて打たれ、口の東の北岸へ押し出されて 276秒に倒れた
//   （受けた傷 足軽137・崩れの囲み）。段4 の『近い二人まで』を渡りの段（段3）にも効かせる（兵は足さず減らさず・名のある将と騎馬はそのまま・?k1219tdbr3=0 で前）
const TD_BREATH3 = !/[?&]k1219tdbr3=0(&|$)/.test(globalThis.location?.search || '');
const TD_HOLDSOUTH = !/[?&]k1219tdhs=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 南岸の追手は出番まで共通の総掛かりに入れない
// 12/25 クラウド手取川の持ち主（act bot --mobile 描かず 2358 の407秒・12/23 17:10 の(2)：南岸の段の入りに『渡ってくる上杉勢』の侍が本人のすぐそばで
//   号令 path のまま六秒（押し合いで道を進めず、本人を狙いに入れない）：南岸へ渡る追手の組は、誰かが本人の三 m 内に二秒いたら、道の残りを捨てて
//   その場で着いた事にし（onArrive＝持ち場で斬り掛かる。的・寄る輪は着いた時と同じ）（兵の数・刃・出る刻は同じ・?k1225tdpn=0 で前）
const TD_PATHNEAR = !/[?&]k1225tdpn=0(&|$)/.test(globalThis.location?.search || '');
const TD_SEEK60 = !/[?&]k1224tdsk=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 旗に着いた後、攻めの号令で立つ味方の組の寄る間合いを六十歩に
const TD_SEEK60B = !/[?&]k1225tdsk2=0(&|$)/.test(globalThis.location?.search || '');
const TD_SEEK60C = !/[?&]k1226tdsc=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 南岸の段（退き口の旗の前）の攻めの組にも六十歩の広げを掛ける
const TD_SEEK60D = !/[?&]k1226tdsd=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 六十歩に広げた後も十秒的の無い攻めの組には一番近い上杉を的に渡す
// 12/19 16:15 UTC クラウド手取川の持ち主（act bot --mobile 描かず 1610：南岸の篝火の段 503〜539秒、命三割を切って南へ退いた本人を、
//   『渡る上杉の旗本』の騎馬の侍と『東へ回る上杉勢』が篝火 (4,32) から六十五歩南の (31,97) まで追い、囲んで倒した＝持ち場の外まで追手が離れずに付いて来る）：
//   史実も上杉勢は川を越えて深追いせず（信長公記 巻十）。南岸と退き道の持ち場（段4・振り切りの前）で、持ち場から三十六歩より南（外）へ出た本人を追う上杉は、
//   本人を放して持ち場の方へ八歩戻る（騎馬も同じ・兵は足さず減らさず・名乗った物頭との一騎打ちはそのまま・?k1219tdls=0 で前）
const TD_LEASH = !/[?&]k1219tdls=0(&|$)/.test(globalThis.location?.search || '');
function tedoLeash(rt, dt) {
  const F = rt.flags, P = rt.player?.u, C = F.dp?.cur;
  if ((F._tdLsT = (F._tdLsT || 0) - dt) > 0) return;
  F._tdLsT = 0.5;
  if (F.step !== 4 || !F.dp?.on || !C?.at || F.paceFurikiru || !P?.alive || rt.over || F.ending || rt.army.duel) return;
  const ax = C.at.x, az = C.at.z;
  if (Math.hypot(P.pos.x - ax, P.pos.z - az) < 36) return;
  const now = rt.army.time;
  for (const o of rt.army.units) {
    if (!o.alive || o.gone || o.team === P.team || o.isStruct) continue;
    if (o.target !== P && o.atk?.target !== P) continue;
    const dx = ax - o.pos.x, dz = az - o.pos.z, d = Math.hypot(dx, dz);
    if (d < 30) continue;
    if (o.swing && !o.swing.done) continue;
    const m = o._tdLsM || (o._tdLsM = { x: 0, z: 0 });
    m.x = o.pos.x + dx / d * 8; m.z = o.pos.z + dz / d * 8;
    o.target = null; o.atk = null; o.pullUntil = now; o.watch = null; o.moveTo = m; o.aiT = 2;
    const g = o.group;
    if (g) { if (g.focus === P) g.focus = null; g._tdLsUntil = rt.t + 3; }
  }
}
// 12/19 18:30 UTC クラウド手取川の持ち主（act bot --mobile 描かず 1819：渡りの段 302〜338秒、本人が渡り口から東へ二十五歩の北岸 (26〜31,−18) に残り、
//   『追いすがる上杉の殿』『西へ回る上杉勢』『景勝の備え』など十九〜二十六人に一度に狙われ、命が半ばより上のまま 314〜326秒の十二秒で 105→28 を削られ倒れた
//   ＝命三割五分を切る前の一息で潰れ、上の『近い二人まで』が間に合わない）。渡りの段で本人が渡り口から二十歩より離れた間は、
//   命に関わらず六歩内で本人へ刃を向ける名の無い徒を近い三人までに（上杉の本隊は浅瀬を渡る列を追い、離れた一人へ群がらない・兵は足さず減らさず・?k1219tdst=0 で前）
const TD_STRAY3 = !/[?&]k1219tdst=0(&|$)/.test(globalThis.location?.search || '');
// 12/20 01:50 UTC クラウド手取川の持ち主（act bot --mobile 描かず 0059：渡りの段 293〜303秒、浅瀬の中 (-6,-11) の本人が、布陣の照らしで足した
//   『上杉景勝の景勝の備え』の侍と景勝本人（名のある将）ら九人に一度に狙われ、命が半ばより上のまま十秒で 80→7＝上の『名の無い徒は三人まで』が名のある将と侍に効かず潰れた）：
//   渡りの段で本人が川の水の中にいる間は、名のある将と侍も数に入れ、六歩内で本人へ刃を向ける徒の上杉を近い三人までに（騎馬はそのまま・兵は足さず減らさず・?k1220tdwet=0 で前）
const TD_NBOW = !/[?&]k1220tdbw=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 南岸の段の『北の岸の弓衆』は北岸に置く
const TD_WET3 = !/[?&]k1220tdwet=0(&|$)/.test(globalThis.location?.search || '');
// 12/28 16:30 UTC クラウド 手取川の持ち主（act bot --mobile 描かず 1628：渡りの段 310秒に入り、本人が浅瀬の口の東の川の中 (12,-15) にいる間、
//   段の入りに八秒だけ止めた『上杉の先手』が八秒後に狙いを戻し、川の中まで追って一・六m から十秒斬り続け 335秒に倒れた＝指示書「北岸の追撃は水際まで・謙信は川へは来ない」と違う）：
//   渡りの段の入りに止めた上杉の狙いは、本人が川の中にいる間は戻さず、岸へ上がってから戻す（兵は足さず減らさず・岸の上の強さは同じ・?k1228tdwc=0 で前）
const TD_WETCALM = !/[?&]k1228tdwc=0(&|$)/.test(globalThis.location?.search || '');
// 12/28 16:30 UTC クラウド 手取川の持ち主（照らし 1636：渡りの段で本人が浅瀬の口の東の北岸の陸 (42,-26) にいると、行き先の印が口 (2,-27) でなく
//   真北の岸 (42,-30) を指し、z −28 を越えると口へ、戻るとまた北へ、と一・二秒ごとに替わり、本人は口から百五十m 東 (160,-16) まで流れた）：
//   口の外の北岸の陸なら z を問わず口 (2,-27) へまっすぐ寄せる（11/17 の「陸のまま口へまっすぐ」を z −28 より南の帯にも・?k1228tdbp=0 で前）
const TD_BANKPIN = !/[?&]k1228tdbp=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 07:45 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 描かず 0729：南岸の段 399〜419秒、足し直しで十騎に戻った『上杉の騎馬の二番手』が
//   浅瀬を越えて本人へ続けて当たり、命110 から騎馬の刃32 が二秒で二つ（110→65→23）＝上の『近い二人まで』は徒だけで命三割五分から・騎馬は誰も数えず、
//   何にやられたか分からない倒れ方で倒れた（受けた傷 騎馬87）。渡りと南岸の持ち場（段3〜4）では、本人へ刃を向ける騎馬を近い一騎までにし、
//   二騎目からは本人から離れる向きへ十歩駆け抜けさせ、二秒あとに戻す（騎馬の数・刃・出る刻は同じ・史実も騎馬は一騎ずつ駆け抜けて当たる・?k1227tdh1=0 で前）
const TD_HORSE1 = !/[?&]k1227tdh1=0(&|$)/.test(globalThis.location?.search || '');
function tedoHorse1(rt, P) {
  const F = rt.flags, L = F._tdH1L || (F._tdH1L = []);
  L.length = 0;
  for (const o of rt.army.units) {
    if (!o.mounted || !o.alive || o.gone || o.team === P.team || o.isStruct || o.name) continue;
    if (o.target !== P && o.atk?.target !== P) continue;
    const d = Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z);
    if (d > 9) continue;
    o._tdH1D = d; L.push(o);
  }
  if (L.length <= 1) return;
  L.sort((a, b) => a._tdH1D - b._tdH1D);
  const now = rt.army.time;
  for (let i = 1; i < L.length; i++) {
    const o = L[i];
    if (o.swing && !o.swing.done) continue;
    const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, d = Math.max(0.3, o._tdH1D);
    const m = o._tdH1M || (o._tdH1M = { x: 0, z: 0 });
    m.x = P.pos.x + dx / d * 10; m.z = P.pos.z + dz / d * 10;
    if (rt.world.walkable?.(m.x, m.z) === false) { m.x = o.pos.x; m.z = o.pos.z; }
    o.target = null; o.atk = null; o.pullUntil = now; o.moveTo = m; o.aiT = 2;
  }
}
function tedoBreath(rt, dt) {
  const F = rt.flags, P = rt.player?.u;
  if ((F._tdBrT = (F._tdBrT || 0) - dt) > 0) return;
  F._tdBrT = 0.5;
  if (!P?.alive || P.hp <= 0 || rt.over || F.ending || rt.army.duel) return;
  if (TD_HORSE1 && (F.step === 3 || F.step === 4 && F.dp?.on)) tedoHorse1(rt, P);
  const wet = TD_WET3 && F.step === 3 && !!rt.world.inWaterAt?.(P.pos.x, P.pos.z);
  const stray = TD_STRAY3 && F.step === 3 && Math.hypot(P.pos.x - FORD.x, P.pos.z - FORD.z) > 20 || wet;
  if (!stray && (!(F.step === 4 && F.dp?.on || TD_BREATH3 && F.step === 3) || P.hp >= P.maxHp * 0.35)) return;
  const keep = stray && P.hp >= P.maxHp * 0.35 ? 3 : 2;
  const L = F._tdBrL || (F._tdBrL = []);
  L.length = 0;
  for (const o of rt.army.units) {
    if (!o.alive || o.gone || o.team === P.team || o.isStruct || !wet && (o.name || o.type === 'busho') || o.mounted || o.type === 'bow' || o.type === 'gun') continue;
    if (o.target !== P && o.atk?.target !== P) continue;
    const d = Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z);
    if (d > 6) continue;
    o._tdBrD = d; L.push(o);
  }
  if (L.length <= keep) return;
  L.sort((a, b) => a._tdBrD - b._tdBrD);
  const now = rt.army.time;
  for (let i = keep; i < L.length; i++) {
    const o = L[i];
    if (o.swing && !o.swing.done) continue;
    const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, d = Math.max(0.3, o._tdBrD);
    const m = o._tdBrM || (o._tdBrM = { x: 0, z: 0 });
    m.x = P.pos.x + dx / d * 6; m.z = P.pos.z + dz / d * 6;
    if (rt.world.walkable?.(m.x, m.z) === false) { m.x = o.pos.x; m.z = o.pos.z; }
    o.target = null; o.atk = null; o.pullUntil = now; o.moveTo = m; o.aiT = 1.5;
  }
}
// 11/7（check60 二3・本人の命が減らない）：雨の泥で寄る足が秒 1.5m ほどと遅く、本人へ向けた上杉が動く本人に追いつかなかった。
//   本人へ向けた者だけ、刃の届く間合い（二m）までの寄りを秒 2.4m 足す。深い水の中・本人が深手の時は足さない。共通の足は変えない。
function pressStep(rt, dt) {
  const F = rt.flags, P = rt.player.u, list = F._pressed;
  if (!list?.length) return;
  // 持ち場を終えて渡る間は、直前の狙いが残っていても追加で寄せない。
  if (!(F.step === 2 || F.step === 4) || !F.dp?.on || P.invuln || rt.army.duel) return;
  const now = rt.army.time, W = rt.world, weak = P.hp < P.maxHp * 0.35;
  for (let i = list.length - 1; i >= 0; i--) {
    const o = list[i];
    // 渡河の猶予や退く下知を、前の四秒の狙いで取り消さない。
    // 退き道を歩き終えて hold に替わった隊も、個人追撃へ戻さない。
    if (o.group?.noHunt || o.group?.retreatOnly || o.group?.tedoRelieved || o.group?.tedoFrom && !o.group.tedoActive) {
      if (o.target === P && o.pullUntil > now) { o.target = null; o.pullUntil = now; }
      list.splice(i, 1); continue;
    }
    if (!o.alive || o.hp <= 0 || o.dying || o.gone || o.fleeing || o.woundOut || o.rearWound || o.downed || o.dragging || o.noTarget || o.group?.routed || o.group?.order === 'path' || o.target !== P || !(o.pullUntil > now) || !P.alive || P.hp <= 0 || rt.over || F.ending) {
      // 選び直しの前に後送や敗走へ移った兵にも、四秒の狙いを残さない。
      // 名簿から外すだけでは、通常の戦いが古い狙いを使ってしまう。
      if (o.target === P && o.pullUntil > now) { o.target = null; o.pullUntil = now; }
      list.splice(i, 1); continue;
    }
    // 救助は通常の後送に任せる。鍔迫り合い・接触で足を止める間も追加の歩みで滑らせない。
    // 攻撃の予備動作中は共通の歩みが減速する。追加追撃でその制限を打ち消さない。
    // 矢に伏せる間と打たれたよろめきも同じ。
    // 狙いは保ち、立ち直ってから追撃を再開する。
    if (weak || o.atk || o.bind || o.contactFrozen || o.contactStopT > 0 || o.pinT > now || o.stagger > 0 || o.swing && !o.swing.done) continue;
    // 深みにいる者を追加の歩みで岸へ引き上げず、川の押し流しに任せる。
    if (W.inWaterAt(o.pos.x, o.pos.z) && W.waterDepthAt(o.pos.x, o.pos.z) > 0.5) continue;
    const dx = P.pos.x - o.pos.x, dz = P.pos.z - o.pos.z, d = Math.hypot(dx, dz);
    if (d < 2 || d > 20) continue;
    const step = Math.min(d - 2, 3.4 * dt), nx = o.pos.x + dx / d * step, nz = o.pos.z + dz / d * step;
    if (W.inWaterAt(nx, nz) && W.waterDepthAt(nx, nz) > 0.5) continue;
    // 通常移動と同じく、歩ける岸から急斜面へは踏み込まない。
    if (!W.walkable(nx, nz) && W.walkable(o.pos.x, o.pos.z)) continue;
    o._cpx = o.pos.x; o._cpz = o.pos.z;
    o.pos.x = nx; o.pos.z = nz;
    // 通常の歩みと同じ当たりを通し、薪・柵・川岸をすり抜けない。
    rt.army.collide(o, dt);
  }
}
// 足軽大将候補より上（信長で遊ぶ時は除く）：任務の文を「一手を預かる」者の役目に
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
const ABSENCE_LINES = ['列を離れるな！　篝火へ戻れ', '深追いするな！　篝火へ戻り、退く者を守れ', '殿が手薄じゃ！　組の者と持ち場へ戻れ'];
const DEEP_LIMIT = 0.65; // 膝の浅瀬まで。足の届かない所へ進ませない。
const FLOOD_RISE = 0.15; // 渡り道は増水しても膝ほどに保つ。
const BREACH_LIMIT = 12; // 列を立て直す猶予の後は、包囲される前に渡り口へ退く。
const ISOLATION_LIMIT = 8; // 警告を読み、構えた歩みで隣の列へ戻る猶予。居残れば持ち場を捨てて渡る。
const RETREAT_HP = 0.35; // 11/6 BT：上杉が強くなり、かすり傷で北岸の殿が一分で終わっていた。深手（三割五分）で初めて先に渡す。 // 半分の命で居残る下知を続けず、浅瀬まで歩く余力を残す。
// 本人の出血は二十秒で半減する。かすり傷だけで殿を失敗にしない。
// 出血中は七割五分、止血済みなら六割で、渡る余力を残して退く。
function needsWoundedRetreat(u) {
  return u.hp < u.maxHp * (u.wounds?.bleed > 0.0001 ? 0.45 : RETREAT_HP);
}

function needsNorthRetreat(rt) {
  const F = rt.flags, u = rt.player.u;
  // 本隊を渡し終えた後は、出血した手負いを次の火へ居残らせない。
  // 初めの防戦・逆襲の条件は保ち、退く線で命が八割五分になったら先に渡す。
  return needsWoundedRetreat(u) || F.mainCross >= 100 && !!F.dp?.cur?.s?.tedoLine &&
    u.wounds?.bleed > 0.0001 && u.hp <= u.maxHp * .85;
}

// 本隊を渡した後、または味方と持ち場を支えている時の負傷は、傷だけで失敗にしない。
// 列が残っていれば手負いを先に渡し、南岸で本隊と遅れた者を迎える。崩壊・包囲は保つ。
function heldBeforeWound(rt) {
  const F = rt.flags, C = F.dp?.cur;
  // 立て直す猶予の途中で傷を受けても、猶予を飛ばして失敗にしない。
  if (F.failedHold || F.lineBroken || !C || C.broken || C.timeout ||
      C.breachT >= BREACH_LIMIT || C.isolatedT >= ISOLATION_LIMIT) return false;
  if (F.mainCross >= 100 && C.s?.tedoLine) return true;
  // 段が替わると接敵時間は零に戻る。前の持ち場で守った働きは引き継ぐ。
  // 追手を退けて接触が途切れた時も、味方と列に残っていれば手負いを渡す。
  return C.allies >= 3 && (F.heldNorthLine || C.inT >= 8 && tedoHeld(C, F)) &&
    Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < C.botRadius;
}

// 12/29 K1756-95（文句表のまとめ 2-1 手取川「始まりに白い太い線と渦が画面を横切る」）：本流の白い瀬の板が長さ最大九m・幅0.6mで、
//   雨夜の寝た目線では画面の端から端までの白い線に見えた。長さを六割・幅を少し細くする（数・描く回数は同じ。三分の一まで短くすると北岸から川が泥に見えた）。?k1756b4=0 で前
const K1756B4 = !/[?&]k1756b4=0(&|$)/.test(globalThis.location?.search || '');
const RIVER = [[-240, -22], [-120, -10], [0, 2], [120, 14], [240, 26]];
// 川筋は全区間が一直線。草の判定は両端への射影一回で同じ距離を求める。
// 四区間の走査と平方根を、足元の株を置き直す度に繰り返さない。
function riverGrassClear(x, z) {
  const t = Math.max(0, Math.min(1, ((x + 240) * 480 + (z + 22) * 48) / 232704));
  const dx = x + 240 - 480 * t, dz = z + 22 - 48 * t;
  return dx * dx + dz * dz < 676;
}
const FLOW = RIVER.slice(1).map((b, i) => {
  const a = RIVER[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  return { ax: a[0], az: a[1], dx, dz, len2: len * len, x: -dx / len, z: -dz / len };
});
// 11/20 K458（kaito「大軍の戦は戦場と布陣の間を広げる」）：上杉の奥（謙信の陣幕・後方の指揮役・後備え）を、柴田の本陣（0,−66）を原点に 1.6倍の間に広げる。
//   布陣図 docs/fujin/tedorigawa.md の備の前・横の比はそのまま。北岸の殿・渡り口・川・南岸は今の縮尺のまま（追手の本物の寄せは変えない）
export const UW = 1.6;
export const uw = (x, z) => ({ x: x * UW, z: -66 + (z + 66) * UW });
const EHON = uw(64, -206);                  // 上杉謙信の本陣の陣幕（前は 64,−206）
const FORD = { x: 0, z: -26 };              // 北の岸の渡り口
// 12/12 クラウド手取川（重さ・draw_probe 渡り口の乱戦で「篝火の並び 4回」）：北岸の脇の篝火二つと奥の上杉の篝火八つが別々に鉄と薪の束を二つずつ作っていた。
//   同じ場面の一つの鉄と一つの薪の束へ足す（共通の kagaribiShared・岩村と同じ。形・材質・置き場所は同じ）。?tdkaga=0 で前
const TD_KAGA = !(typeof location !== 'undefined' && /[?&]tdkaga=0(&|$)/.test(location.search));
// 12/12 15時 クラウド持ち主（重さ）：岸の松明の映り六本・焚き火四つを、それぞれ一つの形へ束ねる（描く回数 −4〜−8・形と置き場所は同じ）。?tdone=0 で前
const TD_ONE = !(typeof location !== 'undefined' && /[?&]tdone=0(&|$)/.test(location.search));
const tdKaga = (scene, W, pts) => (TD_KAGA && kagaribiShared(scene, W, pts)) || kagaribiBatch(W, pts);
const TD_PUSH = !(typeof location !== 'undefined' && /[?&]tdpush=0(&|$)/.test(location.search));   // 12/12 南岸の段で北岸に残る上杉の組を渡らせる（?tdpush=0 で前）
const TD_WOUND = !(typeof location !== 'undefined' && /[?&]tdwound=0(&|$)/.test(location.search));   // 12/12 手負いで退く者を渡り口の順番待ちに入れない（?tdwound=0 で前）
const TD_GOAL_LOOK = !(typeof location !== 'undefined' && /[?&]k1212tg=0(&|$)/.test(location.search));
const SOUTH = { x: 4, z: 34 };
// 11/15 K324 クラウドさ（kaito 11/15「隣の隊でも相当離れている」）：丹羽・前田の備えは柴田の本陣から30m で一つの塊に見えた。左右へ倍の60m に離す
const NIWA_C = { x: -60, z: -60 }, MAEDA_C = { x: 64, z: -62 };              // 南の岸（退く先）
// 右上の目標は退き口の旗まで初めから並べ、戦の間は言い替えない。
// 12/27 クラウド 手取川の一時間の持ち主（K1497 kaito 12/25「達成しやすく、チェックマークが頻繁に現れると簡単すぎて離脱される」）：
//   右上の六行のうち「柴田の旗へ集まれ」「浅瀬を渡れ」は歩くだけで ✓ が付いた。歩く行を戦う行に畳み、✓ を四つ（物見と焼き討ち・北岸の殿・渡って南岸の守り・退き口）にする。
//   段の進み・勝ちの決め・行き先のピンは同じ（見せる行だけ）。?k1227tdg=0 で前の六行
const TD_GOAL_FOLD = !(typeof location !== 'undefined' && /[?&]k1227tdg=0(&|$)/.test(location.search));
const TEDO_GOALS = ['水島の柴田勝家の旗へ集まれ', '北岸の篝火で謙信の追手を止めよ', '二本の旗の間の浅瀬を渡れ', '南岸の篝火で渡る味方を守れ', '南の退き口の旗まで退け'];
const TEDO_ACTIONS = ['柴田の旗へ進め', '北岸の篝火へ退け', '北岸の篝火で追手を止めよ', '二本の旗の間の浅瀬を渡れ', '南岸の篝火で渡る味方を守れ', '北岸の篝火で追手を討て', '北岸の篝火へ退け'];
const BANK_Z = SOUTH.z - 8;                // 南岸の土手の登り（z 26 から乾いた土手。11/4：手前の斜面で守っても数えない食い違いをなくす）
// 増水で水の回った手取川の古い流れ筋（霞堤の内へ逆流した分流）。持ち場から北を向いた画面の手前に見せる（10/28 点付け：川が画面に無い）。
// 川床は浅く掘るだけ（膝より下）。水深の当たりや渡河の判定には入れない。道の所は浅瀬の砂の色。
const CHANNEL = [[-96, -46], [-60, -48], [-28, -52], [4, -55], [34, -53], [64, -50], [100, -45]];
const CHANNEL_W = 4;
const RIVER_TINT = { r: 0.42, g: 0.42, b: 0.36 };
const STUBBLE_TINT = { r: 0.33, g: 0.315, b: 0.2 }; // 雨に濡れた刈田の藁と田土（新暦十一月初め）
const ODA = { flag: 'oda' };
const UESUGI = { flag: 'uesugi', armor: 0x24221f };   // 11/8 critic60 四3：上杉の足軽の貸し具足を赤茶でなく黒の漆に
let niwaUmaMat;

// 退き口に着いてからも操作できる余韻の間は、列を組み直す旗を示す。
// 北岸や南岸の古い持ち場へ戻さず、到着済みの旗を同じ場所に保つ。
function tedoRegroupTarget(rt) {
  const F = rt.flags, u = rt.player.u, at = F.paceFurikiru?.target;
  if (!F.furikiruDone || !at || rt.over || !u.alive || u.hp <= 0 || rt.result?.down) return null;
  return F.tedoRegroupTarget ||= { x: at.x, z: at.z, label: at.name,
    action: '手負いを連れ、南の退き口の旗で列を組め',
    r: 0, hide: 0, always: true, waiting: true, silent: true };
}

// 追加の下知が出ている間は、集合済みの柴田の旗や北岸の篝火へ呼び戻さない。
function tedoPaceMarker(rt) {
  if (rt.over || rt.flags.ending) return null;
  // 最後の退却では、前の段に残った印より退き口を優先する。
  if (rt.flags.paceFurikiru) return rt.markers.find((m) => m.id === 'furikiru' && m.pos()) || null;
  return rt.markers.find((m) =>
    (m.id === 'nanaoLook' || m.id === 'nanaoCargo' || m.id === 'konzatsuW' ||
     m.id === 'konzatsuR' || m.id === 'konzatsuC' || m.id === 'furikiru') && m.pos()) || null;
}

// 下知の音は生きた味方から。退陣済みの将や無人の火を音源にしない。
// 合図の時だけ探し、座標と合成音は既存のものを使う。
function tedoSignal(rt, kind, at, vol = 0.8, leader = null, speech = null) {
  // 手負いで持ち場を早く切り上げても、早打ちと退きの二つ打ちを重ねない。
  // 最新の太鼓・集合を覚え、次の半秒の走査で生きた兵から鳴らし直す。
  const drum = kind === 'nobiki' || kind === 'kakari';
  if (drum || kind === 'atsumare') {
    const next = rt.flags.tedoQueuedSignal;
    next.kind = kind; next.at.x = at.x; next.at.z = at.z;
    next.vol = vol; next.leader = leader; next.speech = speech;
    next.step = rt.flags.step; next.post = rt.flags.dp?.cur; next.ending = rt.flags.ending;
  }
  // 待っている退き・突撃・集合の下知を、停止の鉦で先取りしない。
  else if (rt.flags.tedoQueuedSignal.kind) return false;
  // 合図役が岸へ着くまで下知を残す。新しい下知が来たら置き換える。
  // 法螺・鉦も共通の合図枠を八秒使う。その間に太鼓を送ると、
  // 音側で断られたのに鳴った扱いになり、退きの合図が失われる。
  // 鬨・いななきも届いてから聞き終えるまで待つ。合図だけが声へ割り込まない。
  if (rt.t < (rt.flags.tedoSignalUntil || 0) || rt.t < (rt.flags.tedoCallUntil || 0)) return false;
  // 停止の鉦はその持ち場に着いた兵だけ。遠い列から「ここで止まれ」と鳴らさない。
  // 集合・突撃・退きは、同じ岸の離れた備えからも下知を継ぐ。
  let caller = null, nearest = 24, relay = null, relayDist = kind === 'tomare' ? 24 : 80;
  for (const u of rt.army.units) {
    if (u.team !== 0 || !u.alive || u.gone || u.fleeing || u.woundOut ||
        u.downed || u.rearWound || u.isPlayer || u.isStruct || u.noTarget || u.group?.routed) continue;
    // 打たれてよろめく者や身を伏せている者には吹かせず、別の兵が合図を継ぐ。
    // 継ぐ兵がいない時は、太鼓・法螺と説明の台詞を保留する。
    if (u.pinT > rt.army.time || u.stagger > 0) continue;
    // 槍を振る・射る・鍔迫り合い・騎馬突撃の最中は楽器を扱えない。
    // 兵の戦いは止めず、手の空いた味方へ合図を継ぐ。いなければ既存の再送を待つ。
    if (u.atk || u.swing || u.bind || u.charging) continue;
    // 斜めの川筋に沿って、持ち場と同じ岸の近い兵から鳴らす。
    if ((u.pos.z > 24 + u.pos.x * 0.1) !== (at.z > 24 + at.x * 0.1)) continue;
    // 浅瀬を渡る兵は手を空ける。太鼓・鉦・法螺は岸に残る者が継ぐ。
    if (rt.world.inWaterAt(u.pos.x, u.pos.z)) continue;
    const d = Math.hypot(u.pos.x - at.x, u.pos.z - at.z);
    // 将が先に渡った後は、北岸に残る兵が下知を継ぐ。
    if (u === leader && d < 24) { caller = u; break; }
    // 同じ備えが退いた時は、同じ岸の近い味方が合図を継ぐ。
    // 遊び手の居場所へ音源を移さず、下知が出た側の岸を保つ。
    if (d < relayDist) { relay = u; relayDist = d; }
    if (leader && u.group !== leader.group) continue;
    if (d < nearest) { caller = u; nearest = d; }
  }
  // 生きた兵がいなければ、無人の旗や退陣済みの座標からは鳴らさない。
  // この戦では集合は法螺、突撃は早打ち、退きは間のある二つ打ち、停止は鉦二つ。
  // 退き太鼓に鉦の乱打を混ぜず、札と台詞で伝えた合図を聞き分けられるようにする。
  const sound = kind === 'nobiki' || kind === 'kakari' ? 'sig_' + kind + '_taiko' : 'sig_' + kind;
  if (!caller && !relay) return false;
  const source = caller || relay, p = rt.player.u.pos;
  const distance = Math.hypot(source.pos.x - p.x, source.pos.z - p.z);
  // 遠い合図は軍の音待ちと同じ速さで届く。到着前から八秒を数えない。
  const delay = distance < 25 ? 0 : distance / 340;
  rt.army.playFar(sound, source.pos, vol * (caller ? 1 : 0.8));
  rt.flags.tedoSignalKind = kind;
  rt.flags.tedoSignalStep = rt.flags.step;
  rt.flags.tedoSignalPost = rt.flags.dp?.cur;
  rt.flags.tedoSignalAt = rt.t + delay;
  rt.flags.tedoSignalUntil = rt.t + delay + 8;
  if (drum) {
    rt.flags.tedoDrumUntil = rt.flags.tedoSignalUntil;
    rt.flags.tedoLastDrum = kind;
    rt.flags.tedoDrumAt = rt.t + delay;
    rt.flags.tedoDrumSpeaker = source === rt.flags.shibaU ? '柴田勝家' : '組頭';
  }
  rt.flags.tedoQueuedSignal.kind = null;
  rt.flags.tedoQueuedSignal.speech = null;
  if (speech) {
    // 集合の説明は十秒。合図の八秒枠が明けても、台詞が終わるまで次の報せを待つ。
    rt.flags.tedoCallUntil = rt.t + delay + (speech[2] || 3.5);
    const speaker = speech[0] === '柴田勝家' && source !== rt.flags.shibaU ? '組頭' : speech[0];
    const step = rt.flags.step, post = rt.flags.dp?.cur, ending = rt.flags.ending;
    if (delay) rt.after(delay, () => {
      // 音が届く前に渡河や次の持ち場へ移ったら、古い下知で呼び戻さない。
      // 終幕から出した最後の退きの下知は、同じ終幕の間だけ伝える。
      if (rt.player.u.alive && !rt.result?.down && rt.flags.step === step &&
          rt.flags.dp?.cur === post && rt.flags.ending === ending)
        rt.say(speaker, speech[1], speech[2]);
    });
    else rt.say(speaker, speech[1], speech[2]);
  }
  return true;
}

// 補足の台詞で、鳴っている合図の説明を消さない。
// 半秒ごとの予約だけで待ち、段が替われば古い行き先の案内は捨てる。
function tedoAside(rt, who, text, dur = 4) {
  const F = rt.flags, step = F.step, post = F.dp?.cur;
  const deliver = () => {
    if (F.ending || rt.over || !rt.player.u.alive || rt.player.u.hp <= 0 ||
        F.step !== step || F.dp?.cur !== post) return;
    if (F.tedoQueuedSignal.kind || rt.t < (F.tedoSignalUntil || 0) ||
        rt.t < (F.tedoCallUntil || 0)) {
      rt.after(0.5, deliver);
      return;
    }
    rt.say(who, text, dur);
    // 補足も使番・鬨・次の下知と同じ枠を使い、表示した直後に消されないようにする。
    F.tedoCallUntil = rt.t + dur;
  };
  deliver();
}


// 終幕は戦の時計が止まるため、待っている合図を終幕の予約へ移す。
// 古い突撃・集合の下知は捨て、残る兵がいる岸から最後の退きを知らせる。
function tedoEndSignal(rt, at, vol, order) {
  const F = rt.flags, wait = Math.max(0, (F.tedoSignalUntil || 0) - rt.t,
    (F.tedoCallUntil || 0) - rt.t);
  F.tedoQueuedSignal.kind = null; F.tedoQueuedSignal.speech = null;
  let tries = 0;
  const speech = ['組頭', '退き太鼓じゃ！　' + order, 4];
  const call = () => {
    if (!rt.player.u.alive || rt.result?.down) return;
    // 止まった戦の時計では声の期限も進まない。予約で待ち終えてから両方を解く。
    F.tedoSignalUntil = rt.t; F.tedoCallUntil = rt.t;
    // 渡河中の兵が岸へ着くのを二秒まで待つ。終幕では通常の再送走査は止まる。
    if (tedoSignal(rt, 'nobiki', at, vol, F.shibaU, speech)) return;
    F.tedoQueuedSignal.kind = null; F.tedoQueuedSignal.speech = null;
    if (tries++ < 4) rt.after(0.5, call);
  };
  rt.after(wait + 0.1, call);
  return wait;
}

// 北の松任城と川岸を同じ場所に縮めない。城下の住民を渡り口へ自動配置しない。
// 白山市「松任城と手取川の戦い」を土地の背景に参照。
// https://www.city.hakusan.lg.jp/bunka/bunkashinko/1002820.html
// 以下の在所・小堂・人数・細道は、扇状地の暮らしを補う仮置き。実在の村・寺の復元ではない。
// 両岸の人は同じ岸の横道へ逃げ、増水した川と中央の軍道を横切らない。
const PEOPLE_PATHS = [
  [[-96, -44], [-132, -44], [-172, -48]],
  [[-118, -59], [-132, -52], [-151, -48], [-172, -48]],
  [[-142, -83], [-158, -76], [-172, -72]],
  [[96, 48], [136, 48], [172, 64]],
  [[118, 68], [136, 62], [172, 64]],
];
const PEOPLE_SITES = [[-118, -64], [-142, -88], [118, 76]];
const PEOPLE_BANDS = [
  { x: -96, z: -44, kinds: ['farmer', 'woman', 'child', 'elder'] },
  { x: -118, z: -59, mode: 'inside', kinds: ['farmer', 'woman', 'child'] },
  { x: -142, z: -83, mode: 'inside', kinds: ['farmer', 'woman', 'elder'] },
  { x: 96, z: 48, kinds: ['townsman', 'merchant', 'farmer', 'woman', 'child'] },
  { x: 118, z: 68, mode: 'inside', kinds: ['monk', 'monk', 'farmer'] },
].map((b, i) => ({ ...b, route: PEOPLE_PATHS[i].slice(1).map(([x, z]) => ({ x, z })) }));

function peopleClearing(x, z) {
  for (const [sx, sz] of PEOPLE_SITES) if (Math.hypot(x - sx, z - sz) < 12) return true;
  for (const path of PEOPLE_PATHS) if (distToPolyline(x, z, path) < 5) return true;
  return false;
}

// 雨夜の増水で、北岸の刈田の低い所に濁った水が溜まる（10/28 資料との差：持ち場の奥に水面が無い）。
// 持ち場から北を向いた画面に入る刈田だけ。道・本陣は外す。足を取る当たりは足さない（見た目だけ）。
// 一枚の形と材質を準備時に一度だけ作る。
function floodedStubble(rt) {
  const W = rt.world, C = 2.4, pos = [], col = [], idx = [];
  const wet = (x, z) => 0.55 * Math.sin(x * 0.083 + 1.3) * Math.cos(z * 0.061 - 0.4) + 0.3 * Math.sin(x * 0.19 + z * 0.13) + 0.15 * Math.cos(x * 0.31 - z * 0.27);
  for (let z = -150; z < -58; z += C) for (let x = -90; x < 90; x += C) {
    const cx = x + C / 2, cz = z + C / 2;
    if (Math.abs(cx - 2) < 9 || peopleClearing(cx, cz) || distToPolyline(cx, cz, RIVER) < 30 || distToPolyline(cx, cz, CHANNEL) < 8) continue;
    if (wet(cx, cz) < 0.42) continue;
    const ys = [[x, z], [x + C, z], [x, z + C], [x + C, z + C]].map(([px, pz]) => W.heightAt(px, pz));
    if (Math.max(...ys) - Math.min(...ys) > 0.35) continue;
    const n = pos.length / 3;
    for (const [px, pz] of [[x, z], [x + C, z], [x, z + C], [x + C, z + C]]) {
      pos.push(px, W.heightAt(px, pz) + 0.07, pz);
      const k = Math.min(1, (wet(px, pz) - 0.42) * 3);
      col.push(0.42 + 0.12 * k, 0.43 + 0.12 * k, 0.40 + 0.12 * k);
    }
    idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  if (!idx.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x737b80, emissive: 0x161d22, vertexColors: true, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.9, depthWrite: false, envMapIntensity: 1.6 }));
  m.receiveShadow = true; m.renderOrder = 1;
  rt.scene.add(m);
}

// 古い流れ筋の水面が暗い帯にしか見えなかった（10/28 点付け：川の水面が画面に無い）。
// 同じ形に、濁りの色・雨の波紋・空の照りを加算で重ね、岸の松明の火を水に細長く映す。形と材質は準備時に一度だけ作り、毎コマは絵のずらしだけ。
// 照りの板：目から 5m を過ぎると薄れ、30m でほぼ消える（遠い川面の白い縞を消す。形・描く回数は同じ）
function sheenFade(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a *= 1.0 - 0.9 * smoothstep(5.0, 30.0, gl_FragCoord.z / gl_FragCoord.w);\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'tedoriSheenFade';
  return mat;
}
function channelSheen(rt, g, pos, cols) {
  const uv = [], n = pos.length / 3;
  let along = 0;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), j = i % cols;
    if (j === 0 && r > 0) { const a = (r - 1) * cols * 3, b = r * cols * 3; along += Math.hypot(pos[b] - pos[a], pos[b + 2] - pos[a + 2]); }
    uv.push(along / 6, j / (cols - 1));
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  // 下地の持ち上げは小さく。一様に明るい灰の帯（白い板）でなく、暗い濁りに照りの筋と波紋だけが光る水面に（10/28）。
  x.fillStyle = 'rgb(16,14,10)'; x.fillRect(0, 0, 128, 128);
  let s = 4271; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { // 流れに沿った照りの筋
    x.fillStyle = `rgba(158,146,116,${0.3 + R() * 0.45})`;
    x.fillRect(R() * 128, R() * 128, 10 + R() * 34, 0.6 + R() * 1.1);
  }
  x.lineWidth = 1;
  for (let i = 0; i < 40; i++) { // 雨の波紋
    const px = R() * 128, py = R() * 128, r = 2 + R() * 5;
    x.strokeStyle = `rgba(150,142,118,${0.25 + R() * 0.35})`;
    x.beginPath(); x.ellipse(px, py, r * 1.6, r * 0.6, 0, 0, Math.PI * 2); x.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  // 11/17 K169（クラウド kaito2）：寝た目線では、流れに沿った短い照りの筋が縮んだ絵の段で横へならされ、
  //   川面を横切る白い長い縞が何本も通って見えた（足し算の板を隠すと縞は消える）。斜めからも筋を伸ばさず、遠いほど照りを薄める。
  tex.anisotropy = 8;
  // 11/8 critic60 八1：雨夜の地面が白く光る・南岸に白い筋がくねる。加算の照りを三分の一ほどに
  const sheen = new THREE.Mesh(g, sheenFade(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.35,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); // 夜の霧で消えないよう、霧は掛けない
  sheen.position.y = 0.02; sheen.renderOrder = 2;
  sheen.onBeforeRender = () => { tex.offset.x = -(rt.t || 0) * 0.07; };
  rt.scene.add(sheen);
  // 岸の松明の映り：水面に細長い橙の帯（形と材質は一つ）。
  const rc = document.createElement('canvas'); rc.width = 16; rc.height = 64;
  const rx = rc.getContext('2d'), gr = rx.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(255,150,60,0)'); gr.addColorStop(0.5, 'rgba(255,140,50,0.9)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
  rx.fillStyle = gr; rx.fillRect(0, 0, 16, 64);
  const hg = rx.createLinearGradient(0, 0, 16, 0);
  hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(0.5, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,1)');
  rx.globalCompositeOperation = 'destination-out'; rx.fillStyle = hg; rx.fillRect(0, 0, 16, 64);
  const streakGeo = new THREE.PlaneGeometry(0.9, CHANNEL_W * 1.3); streakGeo.rotateX(-Math.PI / 2);
  const streakMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(rc), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const streakParts = [];
  for (const tx of [-48, -30, -12, 14, 30, 48]) { // 岸の松明の横
    let cz = CHANNEL[0][1];
    for (let i = 0; i < CHANNEL.length - 1; i++) {
      const [ax, az] = CHANNEL[i], [bx, bz] = CHANNEL[i + 1];
      if (tx >= ax && tx <= bx) { cz = az + (bz - az) * (tx - ax) / (bx - ax); break; }
    }
    let y = -Infinity;
    for (let i = 0; i < n; i++) if (Math.abs(pos[i * 3] - tx) < 2.5 && Math.abs(pos[i * 3 + 2] - cz) < 3) y = Math.max(y, pos[i * 3 + 1]);
    if (!Number.isFinite(y)) continue;
    if (TD_ONE) { streakParts.push(streakGeo.clone().translate(tx, y + 0.04, cz)); continue; }
    const st = new THREE.Mesh(streakGeo, streakMat);
    st.position.set(tx, y + 0.04, cz); st.renderOrder = 3;
    rt.scene.add(st);
  }
  if (streakParts.length) {   // 12/12 15時 クラウド持ち主：六本の映りを一つの形で一回に描く（一本ずつ六回だった）
    const st = new THREE.Mesh(mergeGeometries(streakParts), streakMat); streakParts.forEach((g2) => g2.dispose());
    st.renderOrder = 3; rt.scene.add(st);
  }
  return tex;
}

// 本流の水面も、持ち場から南を向いた25秒の画面で暗い帯に沈んでいた（10/28 点付け：手取川の水面が画面に無い）。
// 古い流れ筋と同じ絵（濁り・雨の波紋・照りの筋）を本流の水の上だけに加算で重ねる。形は準備時に一度だけ。
function riverSheen(rt, tex) {
  const W = rt.world, pos = [], col = [], uv = [], idx = [];
  const lv = (x) => 0.05 + x * 0.0006, zc = (x) => {
    for (let i = 0; i < RIVER.length - 1; i++) {
      const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1];
      if (x >= ax && x <= bx) return az + (bz - az) * (x - ax) / (bx - ax);
    }
    return 0;
  };
  const xs = [], os = [];
  for (let x = -66; x <= 72; x += 3) xs.push(x);
  for (let o = -25; o <= 25; o += 2.5) os.push(o);
  for (const x of xs) {
    const fade = Math.min(1, (72 - Math.abs(x - 3)) / 30);
    for (const o of os) {
      const z = zc(x) + o, y = lv(x), d = y - W.heightAt(x, z);
      const k = Math.max(0, Math.min(1, d / 0.35)) * fade * 0.6;
      pos.push(x, y + 0.04, z); col.push(k, k, k); uv.push(x / 6, o / 4);
    }
  }
  const cols = os.length;
  for (let r = 0; r < xs.length - 1; r++) for (let j = 0; j < cols - 1; j++) {
    const a = r * cols + j, b = a + cols; idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, sheenFade(new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, opacity: 0.26,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })));
  m.renderOrder = 2;
  m.onBeforeRender = () => { tex.offset.x = -(rt.t || 0) * 0.07; };
  rt.scene.add(m);
}

// 本流の川岸（10/29 点検表 3・4：持ち場から南を向いた25秒の画面で、水面と葦が分からなかった）。
// ①南岸の水際に松明を並べ、暗い水の帯の向こう岸を示す ②両岸の水際に穂の付いた枯れ葦の株。形と材質は準備時に一度だけ。
// 退く織田勢を軽い作りで南岸に置いても、本人から60mの内は描かれず、外は雨夜の霞に沈んで見えなかった（10/29 試し）。
function riverBanks(rt) {
  const W = rt.world;
  const zc = (x) => {
    for (let i = 0; i < RIVER.length - 1; i++) {
      const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1];
      if (x >= ax && x <= bx) return az + (bz - az) * (x - ax) / (bx - ax);
    }
    return 0;
  };
  // ① 南岸の水際の松明。
  const torches = [-46, -28, -16, 20, 32, 46];
  for (const x of torches) W.addFire(x, zc(x) + 15, { torch: true, h: 1.6 });
  // ①' 増水が北岸の川原へあふれた濁り水の溜まり（10/29 15:10 採点：奥の水面が写真に写らない）。
  // 本流は持ち場から45m先で細い線にしか写らないので、持ち場の前15〜35mの低い川原に浅い溜まりを広げる。
  // 縁は透かしてぼかし、四角い板にしない。殿の道と渡り口（x≈2）は空ける。見た目だけで、歩きと深さは変えない。
  const pool = (x, z) => {
    // 18:10 採点：水面が写らない。持ち場のすぐ前（z -46〜-30）の空いた泥にも雨水の溜まりを広げ、殿の足もとの道（x≈2±4）だけ空ける。
    // 本流の岸（z -20 より奥）は溜まりを途切れさせず、あふれた本流の水へつなげて奥の川を太く見せる。
    const gap = z < -30 ? 4 : 8, brim = Math.max(0, Math.min(1, (z + 22) / 8)) * 0.6;
    const band = Math.min(1, (z + 48) / 4, (-7 - z) / 3) * Math.min(1, (Math.abs(x - 2) - gap) / 3) * Math.min(1, (52 - Math.abs(x)) / 8);
    const n = 0.5 * Math.sin(x * 0.13 + 0.7) * Math.cos(z * 0.21 - 1.1) + 0.3 * Math.sin(x * 0.31 - z * 0.17) + 0.2 * Math.cos(x * 0.53 + z * 0.41);
    return Math.max(0, Math.min(1, band)) * Math.max(0, Math.min(1, (n + brim + 0.05) / 0.25));
  };
  {
    const C = 1.2, xs = [], zs = [], pos = [], col = [], idx = [];
    for (let x = -52; x <= 52; x += C) xs.push(x);
    for (let z = -48; z <= -7; z += C) zs.push(z);
    for (const z of zs) for (const x of xs) {
      const h = W.heightAt(x, z), sl = Math.abs(W.heightAt(x + 1, z) - h) + Math.abs(W.heightAt(x, z + 1) - h);
      const a = pool(x, z) * Math.max(0, Math.min(1, (0.5 - sl) / 0.3));
      pos.push(x, h + 0.05, z); col.push(1, 1, 1, a);
    }
    const nx = xs.length;
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const q = j * nx + i;
      if (col[q * 4 + 3] + col[(q + 1) * 4 + 3] + col[(q + nx) * 4 + 3] + col[(q + nx + 1) * 4 + 3] <= 0) continue;
      idx.push(q, q + nx, q + 1, q + 1, q + nx, q + nx + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    g.setIndex(idx); g.computeVertexNormals();
    // 映り込みは弱く（空の灰白を映さない）、周りの泥より一段暗い濁り水の茶に。照りは薄い雨の光だけ。
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3a2c1c, vertexColors: true, roughness: 0.2, metalness: 0,
      envMapIntensity: 0.35, transparent: true, opacity: 0.9, depthWrite: false }));
    m.receiveShadow = true; m.renderOrder = 1;
    rt.scene.add(m);
  }
  // 川辺の茎と穂は厚みのある細い形。尖った円錐の面を並べない（全戦通しの手取川の指摘）。
  // ② 水際の枯れ葦：細い葉の束に、垂れた穂。渡り口（x≈2）と人の通り道は空ける。
  const parts = [];
  for (let b = 0; b < 9; b++) {
    const h = 1.7 + (b % 4) * 0.28, geo = new THREE.CylinderGeometry(0.008, 0.022, h, 3, 2);
    geo.translate(0, h / 2, 0); geo.rotateZ((b - 4) * 0.08); geo.rotateY(b * 0.8);
    geo.translate(Math.cos(b * 2.3) * 0.22, 0, Math.sin(b * 2.3) * 0.22); parts.push(geo);
    if (b % 2) continue;
    const plume = new THREE.SphereGeometry(0.035, 4, 3);
    plume.scale(1, 6, 1);
    plume.rotateZ(Math.PI * 0.8); plume.translate(0.12, h + 0.02, 0);
    plume.rotateZ((b - 4) * 0.08); plume.rotateY(b * 0.8);
    plume.translate(Math.cos(b * 2.3) * 0.22, 0, Math.sin(b * 2.3) * 0.22); parts.push(plume);
  }
  const clump = mergeGeometries(parts);
  // 11/19 K374 クラウド12（三角の数）：十八 m より遠い株は、茎の段を一つ・端の蓋無し・穂の球を粗くした同じ置きの形（242→84 三角）
  const farParts = [];
  for (let b = 0; b < 9; b++) {
    const h = 1.7 + (b % 4) * 0.28, geo = new THREE.CylinderGeometry(0.008, 0.022, h, 3, 1, true);
    geo.translate(0, h / 2, 0); geo.rotateZ((b - 4) * 0.08); geo.rotateY(b * 0.8);
    geo.translate(Math.cos(b * 2.3) * 0.22, 0, Math.sin(b * 2.3) * 0.22); farParts.push(geo);
    if (b % 2) continue;
    const plume = new THREE.SphereGeometry(0.035, 3, 2);
    plume.scale(1, 6, 1);
    plume.rotateZ(Math.PI * 0.8); plume.translate(0.12, h + 0.02, 0);
    plume.rotateZ((b - 4) * 0.08); plume.rotateY(b * 0.8);
    plume.translate(Math.cos(b * 2.3) * 0.22, 0, Math.sin(b * 2.3) * 0.22); farParts.push(plume);
  }
  const farClump = mergeGeometries(farParts);
  for (const g of farParts) g.dispose();
  const N = 560, reeds = new THREE.InstancedMesh(clump, sway(liteMat({ color: 0x9a8c62, roughness: 0.95 }), 0.12, 0.45), N);
  const d = new THREE.Object3D(), c = new THREE.Color();
  let s = 23417, k = 0;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let tries = 0; tries < 340 * 4 && k < 340; tries++) {
    const x = -70 + R() * 140, side = R() < 0.5 ? -1 : 1, z = zc(x) + side * (10.5 + R() * 4.5);
    if (Math.abs(x - 2) < 10 || peopleClearing(x, z)) continue;
    if (W.inWaterAt(x, z) && W.waterDepthAt(x, z) > 0.5) continue;
    d.position.set(x, W.heightAt(x, z) - 0.08, z);
    d.rotation.set((R() - 0.5) * 0.3, R() * 6.28, (R() - 0.5) * 0.3);
    d.scale.setScalar(0.8 + R() * 0.55);
    d.updateMatrix(); reeds.setMatrixAt(k, d.matrix);
    reeds.setColorAt(k, c.setHex(0xa29468).multiplyScalar(0.7 + R() * 0.45)); k++;
  }
  // 溜まりの縁にも葦の株（持ち場の前に写る）。
  for (let tries = 0; tries < 2400 && k < N; tries++) {
    const x = -52 + R() * 104, z = -36 + R() * 27, p = pool(x, z);
    // 11/17 K358 写真：北岸の火の持ち場（RG）で斬り合う本人の前に人の背より高い葦の束が立ち、山場の画面を黒い茎が塞いだ。持ち場の輪の内は空ける。
    if (p < 0.05 || p > 0.45 || peopleClearing(x, z) || Math.hypot(x - RG.x, z - RG.z) < 16) continue;
    d.position.set(x, W.heightAt(x, z) - 0.08, z);
    d.rotation.set((R() - 0.5) * 0.3, R() * 6.28, (R() - 0.5) * 0.3);
    d.scale.setScalar(0.75 + R() * 0.5);
    d.updateMatrix(); reeds.setMatrixAt(k, d.matrix);
    reeds.setColorAt(k, c.setHex(0xa29468).multiplyScalar(0.7 + R() * 0.45)); k++;
  }
  reeds.count = k; reeds.instanceMatrix.needsUpdate = true;
  if (reeds.instanceColor) reeds.instanceColor.needsUpdate = true;
  reeds.castShadow = false; reeds.receiveShadow = true;
  rt.scene.add(reeds);
  instLod(rt.scene, reeds, farClump);
  // ③ 本流の白い瀬と岸の砂利（10/30 採点：奥の本流が細い灰の線で、濁った流れに見えない）。
  // 持ち場から見える x -50〜55 の本流に、流れの向きに細長い白い波頭を散らし、北岸の水際に濁り水に洗われた砂利の帯を敷く。
  // 瀬は霧で消えないよう霧を掛けず、薄く加算。形と材質は一つずつ、作る時だけ。
  const lv = (x) => 0.05 + x * 0.0006;
  const foamGeo = new THREE.PlaneGeometry(4.5, 0.32); foamGeo.rotateX(-Math.PI / 2);
  const fc = document.createElement('canvas'); fc.width = 64; fc.height = 8;
  const fx = fc.getContext('2d'), fg = fx.createLinearGradient(0, 0, 64, 0);
  fg.addColorStop(0, 'rgba(210,205,190,0)'); fg.addColorStop(0.3, 'rgba(210,205,190,0.9)'); fg.addColorStop(1, 'rgba(210,205,190,0)');
  fx.fillStyle = fg; fx.fillRect(0, 2, 64, 4);
  const foam = new THREE.InstancedMesh(foamGeo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 520);
  let fi = 0;
  for (let t = 0; t < 3200 && fi < 520; t++) {
    const x = -60 + R() * 125, o = (R() * 2 - 1) * 14, z = zc(x) + o;
    // 瀬は渡り口の浅瀬と流れの芯の荒れた所に寄せる。
    if (R() > 0.35 + (Math.abs(x - 2) < 8 ? 0.5 : 0) + (Math.abs(o) < 5 ? 0.2 : 0)) continue;
    d.position.set(x, lv(x) + 0.09, z); d.rotation.set(0, Math.atan2(-12, 120) + (R() - 0.5) * 0.2, 0);
    d.scale.set(K1756B4 ? 0.45 + R() * 0.75 : 0.6 + R() * 1.4, 1, K1756B4 ? 0.65 + R() * 0.8 : 0.7 + R() * 1.2); d.updateMatrix(); foam.setMatrixAt(fi++, d.matrix);
  }
  foam.count = fi; foam.renderOrder = 3;
  // 11/6 BT：瀬が止まって見えた。北西へ流れ下る（一巡りの間に五歩流れ、薄れて元へ戻る）。
  //   半巡りずらした二枚を重ね、瀬が一斉に消えない。
  const foam2 = new THREE.InstancedMesh(foamGeo, foam.material.clone(), foam.count);
  foam2.instanceMatrix = foam.instanceMatrix; foam2.count = foam.count; foam2.renderOrder = 3;
  for (const [m, sh] of [[foam, 0], [foam2, 0.5]]) m.onBeforeRender = () => {
    const ph = ((rt.t || 0) * 0.32 + sh) % 1;
    m.position.set(-0.995 * ph * 5 + sh * 2, 0, -0.0995 * ph * 5 + sh * 1.5);
    m.material.opacity = 0.6 * Math.sin(Math.PI * ph);
  };
  rt.scene.add(foam, foam2);
  const gravel = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.22, 0), liteMat({ color: 0x8a8070, roughness: 0.6 }), 700);
  let gi = 0;
  for (let t = 0; t < 4000 && gi < 700; t++) {
    const x = -52 + R() * 108, z = zc(x) - 10.5 - R() * 3.5;
    if (Math.abs(x - 2) < 6 || peopleClearing(x, z)) continue;
    d.position.set(x, W.heightAt(x, z) - 0.05, z); d.rotation.set(R() * 3, R() * 3, R() * 3);
    const sc = 0.4 + R() * 1.1; d.scale.set(sc * (1 + R() * 0.6), sc * 0.55, sc); d.updateMatrix(); gravel.setMatrixAt(gi, d.matrix);
    gravel.setColorAt(gi++, c.setHex(0x8a8070).multiplyScalar(0.55 + R() * 0.6));
  }
  gravel.count = gi; if (gravel.instanceColor) gravel.instanceColor.needsUpdate = true;
  gravel.receiveShadow = true; rt.scene.add(gravel);
}

// 古い流れ筋の濁った水面と岸の葦。水面は本流の材質（濁りと流れの筋）を使い回し、形は準備時に一度だけ作る。
function floodChannel(rt, mat) {
  const W = rt.world, pos = [], flow = [], col = [], idx = [], cross = [-1.45, -0.7, 0, 0.7, 1.45], cols = cross.length;
  let n = 0;
  for (let i = 0; i < CHANNEL.length - 1; i++) {
    const [ax, az] = CHANNEL[i], [bx, bz] = CHANNEL[i + 1], L = Math.hypot(bx - ax, bz - az), steps = Math.ceil(L / 2.5);
    const nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let k = i ? 1 : 0; k <= steps; k++) {
      const t = k / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      let y = Infinity;
      for (const o of [-0.45, 0, 0.45]) y = Math.min(y, W.heightAt(x + nx * CHANNEL_W * o, z + nz * CHANNEL_W * o));
      y += 0.3;
      for (const o of cross) {
        pos.push(x + nx * CHANNEL_W * o, y, z + nz * CHANNEL_W * o);
        flow.push(-(bx - ax) / L, -(bz - az) / L); col.push(1, 1, 1);
      }
      if (n) for (let j = 0; j < cols - 1; j++) { const a = (n - 1) * cols + j, b = a + cols; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      n++;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('waterFlow', new THREE.Float32BufferAttribute(flow, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1;
  rt.scene.add(m);
  riverSheen(rt, channelSheen(rt, g, pos, cols));
  // 岸の葦：細い葉を束ねた株。道の渡り（x≈2）と陣の前は空ける。
  const blades = [];
  for (let b = 0; b < 7; b++) {
    const h = 1.3 + (b % 3) * 0.35, geo = new THREE.CylinderGeometry(0.008, 0.022, h, 3, 2);
    geo.translate(0, h / 2, 0); geo.rotateZ((b - 3) * 0.09); geo.rotateY(b * 0.9);
    geo.translate(Math.cos(b * 2.1) * 0.18, 0, Math.sin(b * 2.1) * 0.18); blades.push(geo);
  }
  const clump = mergeGeometries(blades);
  // 11/19 K374 クラウド12：十八 m より遠い株は茎の段を一つ・端の蓋無しの同じ置きの形（126→42 三角）
  const farBlades = [];
  for (let b = 0; b < 7; b++) {
    const h = 1.3 + (b % 3) * 0.35, geo = new THREE.CylinderGeometry(0.008, 0.022, h, 3, 1, true);
    geo.translate(0, h / 2, 0); geo.rotateZ((b - 3) * 0.09); geo.rotateY(b * 0.9);
    geo.translate(Math.cos(b * 2.1) * 0.18, 0, Math.sin(b * 2.1) * 0.18); farBlades.push(geo);
  }
  const farClump = mergeGeometries(farBlades);
  for (const g of farBlades) g.dispose();
  const N = 260, reeds = new THREE.InstancedMesh(clump, sway(liteMat({ color: 0x7d7650, roughness: 0.95 }), 0.1, 0.4), N);
  const d = new THREE.Object3D(), c = new THREE.Color();
  let s = 15791, k = 0;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let tries = 0; tries < N * 4 && k < N; tries++) {
    const seg = Math.floor(R() * (CHANNEL.length - 1)), t = R();
    const [ax, az] = CHANNEL[seg], [bx, bz] = CHANNEL[seg + 1], L = Math.hypot(bx - ax, bz - az);
    const side = R() < 0.5 ? -1 : 1, off = side * CHANNEL_W * (0.75 + R() * 0.9);
    const x = ax + (bx - ax) * t - (bz - az) / L * off, z = az + (bz - az) * t + (bx - ax) / L * off;
    if (Math.abs(x - 2) < 7 || Math.hypot(x - 6, z + 48) < 6 || Math.hypot(x - RG.x, z - RG.z) < 16 || peopleClearing(x, z)) continue;
    d.position.set(x, W.heightAt(x, z) - 0.05, z);
    d.rotation.set((R() - 0.5) * 0.25, R() * 6.28, (R() - 0.5) * 0.25);
    d.scale.setScalar(0.75 + R() * 0.6);
    d.updateMatrix(); reeds.setMatrixAt(k, d.matrix);
    reeds.setColorAt(k, c.setHex(0x8a8258).multiplyScalar(0.75 + R() * 0.4)); k++;
  }
  reeds.count = k; reeds.instanceMatrix.needsUpdate = true;
  if (reeds.instanceColor) reeds.instanceColor.needsUpdate = true;
  reeds.castShadow = false; reeds.receiveShadow = true;
  rt.scene.add(reeds);
  instLod(rt.scene, reeds, farClump);
}

function riverVillage(rt) {
  const W = rt.world;
  // 同じ民家は形と材質を共有し、当たりだけを別の位置へ置く。
  const home = hut(W, -118, -64, 6, 5), other = home.clone();
  // 複製先も民家共通の四隅の高さに合わせる。元の家の土台の差を持ち込まない。
  let base = W.heightAt(-142, -88);
  for (const sx of [-3, 3]) for (const sz of [-2.5, 2.5])
    base = Math.max(base, W.heightAt(-142 + sx, -88 + sz));
  other.position.set(-142, base, -88);
  solidRect(-142, -88, 6.18, 5.18).civilianSite = 'home';
  rt.scene.add(home, other, dou(W, 118, 76, 8, 6, Math.PI, { h: 2.8 }));
}

// 雨夜の在所と陣の裏方。写真の皮付き丸太・板囲いを小さな炊事場へ置き換える。
// 建物の復元ではない。村の避難路と両本陣の口を避け、四か所の脇だけに置く。
function riverStores(rt) {
  const W = rt.world, tint = new THREE.Color();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const makeKit = kitchen => {
    const parts = [], outline = [];
    const add = (geo, hex, coarse = false, farOnly = false) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (g !== geo) geo.dispose();
      const p = g.attributes.position, colors = new Float32Array(p.count * 3);
      // 足元の泥と、木地・藁の微かな濃淡。乱数や毎コマの染め直しは使わない。
      for (let i = 0; i < p.count; i++) {
        const grain = Math.sin(p.getX(i) * 19 + p.getZ(i) * 31) * .045;
        tint.setHex(hex).multiplyScalar((p.getY(i) < .18 ? .68 : .94) + grain);
        colors.set([tint.r, tint.g, tint.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      if (coarse) outline.push(g.clone());
      if (farOnly) g.dispose();
      else parts.push(g);
    };
    const box = (x, y, z, w, h, d, color, coarse = false, farOnly = false) => {
      const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); add(g, color, coarse, farOnly);
    };
    const pole = (ax, ay, az, bx, by, bz, r, color, coarse = false) => {
      direction.set(bx - ax, by - ay, bz - az);
      const g = new THREE.CylinderGeometry(r * .86, r, direction.length(), 5);
      rotation.setFromUnitVectors(up, direction.normalize()); g.applyQuaternion(rotation);
      g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); add(g, color, coarse);
    };
    // 薪は切り口を暗い樹皮から分ける。小さな山一つを四か所で使い回す。
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
      const x = -.65 + (i - (3 - row) / 2) * .23, y = .14 + row * .2;
      pole(x, y, .25, x, y, 1.35, .12, 0x4b4031);
      const end = new THREE.CircleGeometry(.094, 5);
      end.translate(x, y, 1.355); add(end, 0x9c8862);
    }
    box(-.65, .32, .8, 1, .6, 1.15, 0x594b35, true, true);
    // 水桶の板と二本の箍。中を塗り潰さず、雨水の暗い面を口より下へ置く。
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      const stave = new THREE.BoxGeometry(.17, .62, .055);
      stave.translate(0, .34, .28); stave.rotateY(a); stave.translate(.7, 0, .9);
      add(stave, i % 3 ? 0x7b6b50 : 0x988262);
    }
    for (const y of [.15, .51]) {
      const band = new THREE.TorusGeometry(.29, .022, 3, 10);
      band.rotateX(Math.PI / 2); band.translate(.7, y, .9); add(band, 0x403a2d);
    }
    const water = new THREE.CircleGeometry(.25, 10);
    water.rotateX(-Math.PI / 2); water.translate(.7, .43, .9); add(water, 0x343d39);
    if (kitchen) {
      // 背の低い片流れの陣小屋。四本柱と板の風除けで、幕の本陣と見分ける。
      for (const x of [-1.6, 1.6]) for (const z of [-1.1, 1.45]) {
        const top = z < 0 ? 2.65 : 2.15;
        pole(x, 0, z, x, top, z, .075, 0x66543c, true);
      }
      for (const z of [-1.1, 1.45])
        pole(-1.75, z < 0 ? 2.65 : 2.15, z, 1.75, z < 0 ? 2.65 : 2.15, z, .075, 0x806b4b);
      for (let i = 0; i < 12; i++) {
        box(-1.5 + i * .27, .77, 1.48, .25, 1.5, .055, i % 3 ? 0x756347 : 0x8d7957);
      }
      const roof = new THREE.BoxGeometry(3.8, .14, 3.05);
      roof.rotateX(Math.atan2(.5, 2.55)); roof.translate(0, 2.41, .17);
      add(roof, 0x827553, true);
      // 藁屋根を押さえる細い竹。遠くでは屋根の外形だけにする。
      for (const x of [-1.45, -.48, .48, 1.45])
        pole(x, 2.76, -1.32, x, 2.17, 1.65, .025, 0x514c32);
      // 石の竈と掛けた鉄鍋。大雨の中なので新しい裸火や乾いた土埃は足さない。
      for (const x of [-.46, .46]) box(x, .2, -.62, .32, .4, .6, 0x58584e);
      const pot = new THREE.LatheGeometry([
        new THREE.Vector2(.06, 0), new THREE.Vector2(.38, .08),
        new THREE.Vector2(.44, .38), new THREE.Vector2(.41, .44),
        new THREE.Vector2(.36, .42), new THREE.Vector2(.32, .12),
      ], 10);
      pot.translate(0, .28, -.62); add(pot, 0x302f2a);
      const handle = new THREE.TorusGeometry(.38, .024, 3, 10, Math.PI);
      handle.translate(0, .69, -.62); add(handle, 0x454239);
    } else {
      // 刈田から取り込んだ藁。収穫期の補完で、雨中に稲を干す架け方にはしない。
      for (const x of [-1.25, 0, 1.25]) {
        const stack = new THREE.CylinderGeometry(.34, .6, 1.35, 7);
        stack.translate(x, .71, -1.1); add(stack, 0x92805a, true);
        const cap = new THREE.ConeGeometry(.49, .65, 7);
        cap.translate(x, 1.65, -1.1); add(cap, 0x9c8960, true);
        for (const y of [.43, 1.03]) {
          const tie = new THREE.TorusGeometry(y < .5 ? .53 : .41, .025, 3, 7);
          tie.rotateX(Math.PI / 2); tie.translate(x, y, -1.1); add(tie, 0x5b5036);
        }
      }
    }
    const near = mergeGeometries(parts), far = mergeGeometries(outline);
    parts.forEach(g => g.dispose()); outline.forEach(g => g.dispose());
    return { near, far };
  };
  const village = makeKit(false), kitchen = makeKit(true);
  for (const [x, z, angle, kit] of [
    [-121, -71, .12, village], [-145, -95, -.2, village],
    // 南岸は撤去済みの陣屋を台所の小屋で戻さない。台所は上杉本陣の脇だけ。
    [78, -218, 0, kitchen],
  ]) {
    const lod = new THREE.LOD(), near = new THREE.Mesh(kit.near, material);
    const far = new THREE.Mesh(kit.far, material);
    near.receiveShadow = far.receiveShadow = true;
    lod.addLevel(near, 0); lod.addLevel(far, 42); lod.addLevel(new THREE.Group(), 110);
    // 平らな台を敷かず、四隅の低い側へ合わせ、柱と薪が宙に出ないよう土へ沈める。
    let ground = Infinity;
    for (const sx of [-1.9, 1.9]) for (const sz of [-1.5, 1.7])
      ground = Math.min(ground, W.heightAt(x + sx, z + sz));
    lod.position.set(x, ground, z); lod.rotation.y = angle; rt.scene.add(lod);
    solidRect(x, z, 3.8, 3.4, angle);   // 薪の山を回した向きに当たりもそろえる。
  }
}

// 写真の野戦道具を参考にした仮設の備え。手取川での設置位置は復元ではなく補完。
// 城や攻城用の台車は置かず、払いかけの北岸と両本陣の脇だけに据える。
function riverFieldworks(rt) {
  const W = rt.world, batch = makeSimpleBatch(), pose = new THREE.Object3D();
  const detailed = true;
  // 幟は紋と風を保ち、布の裾と雨筋だけ染める。共有元には書き込まない。
  const flagGeos = new Map(), flagMats = new Map();
  const wetStandard = root => {
    if (!detailed) return root;
    const flag = root.userData.flag;
    if (!flag) return root;
    const source = flag.geometry, base = flag.material;
    if (!flagGeos.has(source)) {
      const geo = source.clone(), uv = geo.attributes.uv;
      const colors = new Float32Array(uv.count * 3), color = new THREE.Color();
      const linen = new THREE.Color(0xd6cebb), stain = new THREE.Color(0x89755a);
      for (let i = 0; i < uv.count; i++) {
        const rain = .5 + .5 * Math.sin(uv.getX(i) * 37 + uv.getY(i) * 3);
        const hem = Math.max(0, 1 - uv.getY(i) / .2);
        color.copy(linen).lerp(stain, hem * (.25 + rain * .3)).multiplyScalar(.96 + rain * .04);
        colors.set([color.r, color.g, color.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); flagGeos.set(source, geo);
    }
    if (!flagMats.has(base)) {
      const mat = base.clone(); mat.vertexColors = true;
      mat.onBeforeCompile = base.onBeforeCompile; mat.customProgramCacheKey = base.customProgramCacheKey;
      flagMats.set(base, mat);
    }
    flag.geometry = flagGeos.get(source); flag.material = flagMats.get(base);
    return root;
  };
  // 共通の七本束を芯に、細竹を外周へ詰める。写真の密な束の木口を近景だけで見せる。
  // 追加分も一つの形へ結合し、十六枚の竹束で使い回す。
  let bambooGeo = tabaGeo();
  if (detailed) {
    // K659 d14 の weldExact で携帯の tabaGeo は索引付きになる。非索引の細竹と結合できず失敗するので非索引へ戻す（頂点の数は元と同じ）。
    const base = bambooGeo.clone(), parts = [base.index ? base.toNonIndexed() : base], color = new THREE.Color();
    const tint = (geo, hex) => {
      color.setHex(hex);
      const colors = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) colors.set([color.r, color.g, color.b], i);
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      parts.push(geo);
    };
    for (let b = 0; b < 4; b++) for (let i = 0; i < 12; i++) {
      const a = (i + .5) * Math.PI / 6, x = (b - 1.5) * .46 + Math.cos(a) * .173;
      const z = Math.sin(a) * .173, h = 1.69 + ((b + i) % 4) * .035;
      const pole = new THREE.CylinderGeometry(.023, .026, h, 5, 2).toNonIndexed();
      // 外周の細竹も接地する二十二センチだけ泥を吸う。中間の輪を根元へ寄せる。
      const points = pole.attributes.position;
      for (let v = 0; v < points.count; v++)
        if (Math.abs(points.getY(v)) < .001) points.setY(v, -h / 2 + .22);
      pole.translate(x, h / 2, z); tint(pole, i % 3 ? 0x85834a : 0x9b975e);
      const colors = pole.attributes.color, mud = new THREE.Color(0x625838);
      for (let v = 0; v < points.count; v++) if (points.getY(v) < .01)
        colors.setXYZ(v, mud.r, mud.g, mud.b);
      // 外へ詰めた細竹にも節を通す。縄の三段とは高さを分け、滑らかな棒に見せない。
      // 節は側面八面だけを共通形へ結合し、個別の描画や更新を増やさない。
      for (const y of [.61, 1.21]) {
        const node = new THREE.CylinderGeometry(.029, .03, .018, 4, 1, true).toNonIndexed();
        node.translate(x, y + ((b + i) % 3 - 1) * .018, z); tint(node, 0xa09b60);
      }
      const mouth = new THREE.CircleGeometry(.016, 5).toNonIndexed();
      mouth.rotateX(-Math.PI / 2); mouth.translate(x, h + .001, z); tint(mouth, 0x443e25);
      // 芯の太竹と同じく、暗い空洞の周りに淡い竹肉を残す。
      const rim = new THREE.RingGeometry(.016, .023, 5).toNonIndexed();
      rim.rotateX(-Math.PI / 2); rim.translate(x, h + .002, z); tint(rim, 0xc4b78a);
    }
    bambooGeo = mergeGeometries(parts); parts.forEach(geo => geo.dispose());
  }
  const shieldMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: detailed ? woodTex() : null });
  const coarseMat = new THREE.MeshLambertMaterial({ color: 0x6d7048 });
  const coarseBamboo = new THREE.BoxGeometry(1.85, 1.75, .42);
  coarseBamboo.translate(0, .875, 0);
  // 盾は紋を借りず、二枚板と黒い帯、裏の控え棒を見せる。
  // 高画質の板だけ根元に頂点の段を持つ形を使う。泥色を背丈いっぱいに補間しない。
  const shieldGeo = detailed ? hiraTateGeo('field', true).clone() : hiraTateGeo('stripe', true);
  if (detailed) {
    // 写真の置楯は人の肩幅より広い。共通の細い手楯は変えず、雨の泥は下端だけに入れる。
    shieldGeo.scale(1.4, 1, 1);
    const colors = shieldGeo.attributes.color, points = shieldGeo.attributes.position;
    const dirt = new THREE.Color(0x40392b), faded = new THREE.Color(0xb9aa84), color = new THREE.Color();
    for (let i = 0; i < points.count; i++) {
      color.fromBufferAttribute(colors, i);
      if (color.r + color.g + color.b > .18) color.lerp(faded, .22);
      const mud = points.getY(i) < .01 ? 1 : 0;
      color.lerp(dirt, mud * .62);
      colors.setXYZ(i, color.r, color.g, color.b);
    }
  }
  const sites = [
    { x: -54, z: -64, front: -1 }, { x: 54, z: -66, front: -1 },
    { x: 34, z: 104, front: -1 }, { x: EHON.x, z: EHON.z, front: 1 },
  ];
  for (const site of sites) {
    const { x, z, front } = site, angle = front < 0 ? Math.PI : 0;
    // 固定柵は上杉本陣だけ。敵地を行軍して退く織田の三か所には築かず、下の置楯と竹束で守る。
    // 四間ほどの柵を左右へ分け、中央十八メートルは幕の口と旗本の道に残す。
    if (front > 0) for (const side of [-1, 1]) {
      const ax = x + side * 10, bx = x + side * 16, fz = z + front * 9;
      const seg = front < 0 ? [Math.min(ax, bx), fz, Math.max(ax, bx), fz] :
        [Math.max(ax, bx), fz, Math.min(ax, bx), fz];
      // 写真の仮設柵のように短い丸太を杭で継ぎ、段ごとに継ぎ目をずらす。
      bobosaku(W, seg, { batch, noMound: true, noTrench: true, fieldSplices: detailed });
      Object.assign(solidSeg(...seg, .18), { missileH: 2.1, missileType: 'wood' });
    }
    // 竹四束を縄で三段に締めた防壁。近くは節・木口、遠くは一枚の外形。
    // 地形に沿った行列を組み立て時に一度だけ作り、形・材質は全陣で共有する。
    const lod = new THREE.LOD(), y = W.heightAt(x, z);
    const near = new THREE.InstancedMesh(bambooGeo, tabaMat(), 4);
    const far = new THREE.InstancedMesh(coarseBamboo, coarseMat, 4);
    const shields = new THREE.InstancedMesh(shieldGeo, shieldMat, 8);
    let bi = 0, si = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const px = x + side * (10.4 + i * 2.05), pz = z + front * 6.8;
        pose.position.set(px - x, W.heightAt(px, pz) - y, pz - z);
        // 竹束の控えは局所の +z。盾と逆向きにして内側へ置く。
        pose.rotation.set(0, angle + Math.PI, 0); pose.updateMatrix();
        near.setMatrixAt(bi, pose.matrix); far.setMatrixAt(bi++, pose.matrix);
        Object.assign(solidRect(px, pz, 1.9, .6, angle), { missileH: 1.7, missileType: 'wood' });
      }
      for (let i = 0; i < 4; i++) {
        // 写真のように二枚ずつ組にする。組の間を広げ、楯の端をわずかに重ねる。
        // 全体の幅と枚数を保ち、通路側へ張り出さない。
        const pair = Math.floor(i / 2);
        const px = x + side * (9.7 + (detailed ? pair * 2 + (i % 2) * .7 : i * .56));
        const pz = z + front * (4.4 + (detailed ? pair * .22 + (i % 2) * .08 : 0));
        pose.position.set(px - x, W.heightAt(px, pz) - y, pz - z);
        pose.rotation.set(0, angle + (i % 2 ? .025 : -.025), 0); pose.updateMatrix();
        shields.setMatrixAt(si++, pose.matrix);
        if (detailed) Object.assign(solidRect(px, pz, .77, .28, pose.rotation.y),
          { missileH: 1.6, missileType: 'wood' });
      }
      if (!detailed) Object.assign(solidRect(x + side * 10.54, z + front * 4.4, 2.24, .28),
        { missileH: 1.6, missileType: 'wood' });
    }
    near.castShadow = true; near.receiveShadow = far.receiveShadow = true;
    shields.castShadow = shields.receiveShadow = true;
    lod.addLevel(near, 0); lod.addLevel(far, detailed ? 55 : 75); lod.position.set(x, y, z);
    shields.position.set(x, y, z); rt.scene.add(lod, shields);
  }
  finalizeSimpleBatch(rt, batch);
  // 本の井楼の四本柱・突き出た横木・縄結び・狭間楯。雨除けの城櫓にはしない。
  // 幕の外の脇へ置き、退く軍道、民家の逃げ道、後ろの控えの列から離す。
  // 謙信の本陣脇は竹に雀の家紋旗から、伝来する軍旗「毘」へ替える。
  // 米沢市上杉博物館「戦う上杉氏」：
  // https://www.denkoku-no-mori.yonezawa.yamagata.jp/012tatakau.htm
  // 手取川での掲揚位置・筆形は復元案。既存の幟を替え、形・材質を共有する。
  // K1991-K1985（12/30 docs/specs/shijitsu/tedorigawa.md 6章・城と砦の寸法）：夜の追撃の戦で、上杉の野の陣に井楼を建てた史料は無い。
  //   ?sj1985yg=1 の時だけ井楼を建てない（本陣の毘・龍の幟は 1494 行で別に立つので残る。描く物が減るだけ）。既定は前と同じ
  const SJ1985_YG = typeof location !== 'undefined' && /[?&]sj1985yg=1(&|$)/.test(location.search);
  const towers = SJ1985_YG ? [] : [
    // 11/6 critic60：織田は敵地を退く途中で、南岸に櫓も陣屋も建てていない（battle_refs の陣城・柵）。井楼は上杉の本陣脇だけ。
    yagura(W, 42, -212, { height: 6.4, boarded: false, fieldFrame: true, fieldGallery: detailed, fieldDetail: detailed, fieldLashings: detailed, mon: 'uesugi_bi', team: SH.ue }),
  ];
  if (detailed) {
    // 伐り出した皮付きの四本柱。横木と楯は木地のまま、柱だけに樹皮を被せる。
    // 二基で形・材質を共有し、遠景では既存の粗い井楼だけを描く。
    const bark = barkTex(), mat = new THREE.MeshLambertMaterial({ map: bark, vertexColors: true });
    const geo = new THREE.CylinderGeometry(.146, .15, 1, 6, 4, true);
    const uv = geo.attributes.uv, p = geo.attributes.position;
    const colors = new Float32Array(p.count * 3), color = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      uv.setY(i, uv.getY(i) * 3.4);
      color.setHex(0xbbb2a0).multiplyScalar(.52 + .48 * Math.min(1, (p.getY(i) + .5) * 6));
      colors.set([color.r, color.g, color.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    // 張り出し床は隙間のある短い板組み。楯の巻き縄も指定付きの共通形へまとめる。
    // 手取川では結び目と伐った横木の木口だけを補い、縄を二重に重ねない。
    const fittings = [];
    const addFitting = (g, hex) => {
      const shape = g.index ? g.toNonIndexed() : g;
      if (shape !== g) g.dispose();
      color.setHex(hex);
      const colors = new Float32Array(shape.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) colors.set([color.r, color.g, color.b], i);
      shape.setAttribute('color', new THREE.BufferAttribute(colors, 3)); fittings.push(shape);
    };
    // 写真の張り出し床は柱から斜めの支え木で受ける。中央の梯子口へは通さない。
    // 縦格子は既存の指定付き井楼を使い、支え八本も二基で一つの結合形へまとめる。
    const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
    const lower = new THREE.Vector3(), upper = new THREE.Vector3(), rotation = new THREE.Quaternion();
    const galleryY = 6.4 * .68;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const axis of ['x', 'z']) {
      lower.set(sx * 1.3, galleryY - 1.25, sz * 1.3);
      upper.set(sx * (axis === 'x' ? 1.75 : 1.3), galleryY - .16,
        sz * (axis === 'z' ? 1.75 : 1.3));
      direction.subVectors(upper, lower);
      const brace = new THREE.CylinderGeometry(.055, .065, direction.length(), 5);
      rotation.setFromUnitVectors(up, direction.normalize()); brace.applyQuaternion(rotation);
      brace.translate((lower.x + upper.x) / 2, (lower.y + upper.y) / 2, (lower.z + upper.z) / 2);
      addFitting(brace, axis === 'x' ? 0x756348 : 0x69583f);
    }
    for (let face = 0; face < 4; face++) for (let i = 0; i < 5; i++) {
      if (face === 0 && i === 2) continue; // 梯子の口
      const offset = face === 0 ? Math.sign(i - 2) * (.75 + (Math.abs(i - 2) - 1) * .56) : (i - 2) * .56;
      for (const h of [.35, 1.35]) for (const side of [-1, 1]) {
        const knot = new THREE.BoxGeometry(.06, .04, .025);
        knot.translate(offset + side * .18, 6.4 + h, 1.478);
        knot.rotateY(face * Math.PI / 2); addFitting(knot, 0x8e7c58);
      }
    }
    for (let y = .45; y < 6.4; y += .8) for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const capX = new THREE.CircleGeometry(.092, 6);
      capX.rotateY(end * Math.PI / 2); capX.translate(end * 1.661, y, side * 1.3);
      addFitting(capX, 0xa49270);
      const capZ = new THREE.CircleGeometry(.092, 6);
      if (end < 0) capZ.rotateY(Math.PI);
      capZ.translate(side * 1.3, y + .22, end * 1.661); addFitting(capZ, 0x998769);
    }
    const fittingGeo = mergeGeometries(fittings); fittings.forEach(g => g.dispose());
    const fittingMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const weathered = new Map(), faded = new THREE.Color(0x9c957d);
    for (const tower of towers) {
      tower.traverse(child => { if (child.userData.flag) wetStandard(child); });
      // 写真の木地の楯囲いを、雨夜の濡れと板ごとの褪せに合わせる。
      // 共通の井楼の形は書き換えず、二基で同じ頂点色の複製を使う。遠景にも同じ色を残す。
      const lod = tower.children.find(child => child.isLOD);
      for (const level of lod.levels) {
        const mesh = level.object, source = mesh.geometry;
        if (!weathered.has(source)) {
          const worn = source.clone(), points = worn.attributes.position, tint = worn.attributes.color;
          for (let i = 0; i < points.count; i++) {
            const y = points.getY(i);
            if (y < 6.42) continue;
            const along = Math.abs(points.getZ(i)) > 1.35 ? points.getX(i) : points.getZ(i);
            const board = Math.floor((along + 1.7) / .56);
            color.fromBufferAttribute(tint, i).lerp(faded, .24);
            color.multiplyScalar(.8 + ((board + 9) % 3) * .07);
            tint.setXYZ(i, color.r, color.g, color.b);
          }
          weathered.set(source, worn);
        }
        mesh.geometry = weathered.get(source);
      }
      const trunks = new THREE.InstancedMesh(geo, mat, 4);
      let i = 0;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        // 本体は垂直な通し柱。樹皮も同じ軸・上下端にそろえ、二股の柱にしない。
        pose.position.set(sx * 1.3, 3.925, sz * 1.3);
        pose.rotation.set(0, 0, 0);
        pose.scale.set(1, 8.65, 1); pose.updateMatrix();
        trunks.setMatrixAt(i++, pose.matrix);
      }
      trunks.castShadow = trunks.receiveShadow = true;
      lod.levels[0].object.add(trunks);
      const detail = new THREE.LOD(), mesh = new THREE.Mesh(fittingGeo, fittingMat);
      mesh.receiveShadow = true;
      detail.addLevel(mesh, 0); detail.addLevel(new THREE.Group(), 40);
      lod.levels[0].object.add(detail);
    }
  }
  if (towers.length) rt.scene.add(...towers);
  for (const [x, z, mon, front] of [[34, 104, 'takigawa', -1], [EHON.x, EHON.z, 'uesugi', 1]])
    for (const side of [-1, 1]) {
      if (!detailed) rt.scene.add(nobori(W, x + side * 6, z - 9, mon, 5.2));
      else for (let i = 0; i < 3; i++)
        // 写真の旗列のように同じ家の幟を等間隔に。幕の口と槍隊の正面には置かない。
        // 謙信の本陣には毘・龍も掲げる。手取川での本数と配置は復元案。
        rt.scene.add(wetStandard(nobori(W, x + side * 17.8, z - front * (3 + i * 3.2),
          mon === 'uesugi' && i === 0 ? (side < 0 ? 'uesugi_bi' : 'uesugi_ryu') : mon, 5.2)));
    }
}

// 両本陣の仮設の設え。史料で確定した建物ではなく、雨夜の指揮所を遊ぶための補い。
// 陣幕の口と中央の通路は空け、床几の上だけに布の雨除け、足元に筵を置く。
function riverCampShelters(rt, camps, campRoots) {
  const W = rt.world, pose = new THREE.Object3D();
  if (true) {
    // 両本陣の布だけを生成時に染める。家紋の絵と風の仕組みはそのまま使う。
    // 裾の泥跳ねと折り目に沿う雨筋を頂点色で入れ、追加の面や毎コマの処理を増やさない。
    const color = new THREE.Color(), dry = new THREE.Color(0xc6bda6), mud = new THREE.Color(0x66543b);
    for (const root of campRoots) root.traverse(mesh => {
      if (!mesh.isMesh || !mesh.geometry.attributes.jpin) return;
      const geo = mesh.geometry, uv = geo.attributes.uv, p = geo.attributes.position;
      const colors = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const stripe = .5 + .5 * Math.sin(uv.getX(i) * 43 + p.getZ(i) * .7);
        const hem = Math.max(0, 1 - uv.getY(i) / .38);
        color.copy(dry).lerp(mud, hem * (.38 + stripe * .28));
        color.multiplyScalar(.94 + .06 * stripe);
        colors.set([color.r, color.g, color.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      mesh.material.vertexColors = true; mesh.material.needsUpdate = true;
    });
  }
  const weave = document.createElement('canvas'); weave.width = weave.height = 128;
  const ink = weave.getContext('2d');
  ink.fillStyle = '#756044'; ink.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) {
    ink.fillStyle = i % 8 ? '#635039' : '#93805b'; ink.fillRect(0, i, 128, 2);
    ink.fillStyle = '#50432f'; ink.fillRect(i, 0, 1, 128);
  }
  // 筵の端を縄でかがる。畳や御殿の床にはしない。
  ink.strokeStyle = '#3e3425'; ink.lineWidth = 3; ink.strokeRect(2, 2, 124, 124);
  const texture = new THREE.CanvasTexture(weave); texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshLambertMaterial({ map: texture, side: THREE.DoubleSide });
  const cloth = new THREE.MeshLambertMaterial({ color: 0x938775, side: THREE.DoubleSide });
  const wood = new THREE.MeshLambertMaterial({ color: 0x453728 });
  const roof = new THREE.InstancedMesh(new THREE.PlaneGeometry(7.6, Math.hypot(2.2, .65)), cloth, camps.length * 2);
  const frame = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wood, camps.length * 11);
  const floor = new THREE.PlaneGeometry(1.7, 2.1, 4, 4); floor.rotateX(-Math.PI / 2);
  let ri = 0, fi = 0;
  const beam = (x, y, z, w, h, d) => {
    pose.position.set(x, y, z); pose.rotation.set(0, 0, 0); pose.scale.set(w, h, d);
    pose.updateMatrix(); frame.setMatrixAt(fi++, pose.matrix);
  };
  for (const c of camps) {
    const x = c.pos.x, z = c.pos.z - 3;
    let top = W.heightAt(x, z) + 3.2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      top = Math.max(top, W.heightAt(x + sx * 3.4, z + sz * 2.2) + 3.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = x + sx * 3.4, pz = z + sz * 2.2, ground = W.heightAt(px, pz);
      beam(px, (ground + top) / 2, pz, .1, top - ground, .1);
      solidCircle(px, pz, .08);
    }
    for (const sz of [-1, 1]) beam(x, top, z + sz * 2.2, 7, .12, .12);
    beam(x, top + .65, z, 7.6, .1, .1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pose.position.set(x + sx * 3.4, top + .325, z + sz * 1.1);
      pose.rotation.set(sz * Math.atan2(.65, 2.2), 0, 0);
      pose.scale.set(.12, .12, Math.hypot(2.2, .65));
      pose.updateMatrix(); frame.setMatrixAt(fi++, pose.matrix);
    }
    for (const sz of [-1, 1]) {
      pose.position.set(x, top + .325, z + sz * 1.1);
      pose.rotation.set(-Math.PI / 2 + sz * Math.atan2(.65, 2.2), 0, 0);
      pose.scale.set(1, 1, 1); pose.updateMatrix(); roof.setMatrixAt(ri++, pose.matrix);
    }
    for (const sx of [-1, 0, 1]) {
      const geo = floor.clone(), p = geo.attributes.position, mx = x + sx * 2.4;
      for (let i = 0; i < p.count; i++)
        p.setY(i, W.heightAt(mx + p.getX(i), z + p.getZ(i)) + .025);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat); mesh.position.set(mx, 0, z);
      mesh.receiveShadow = true; rt.scene.add(mesh);
    }
  }
  floor.dispose(); roof.castShadow = frame.castShadow = true;
  roof.userData.camBlock = true; rt.scene.add(roof, frame);
}

// 南岸へ斜めに進むと深みへ出る。北岸を通って、幟の間へ入る。
// 印と自動の遊び手は同じ行き先を使い、入れ物は一つだけ。
function crossingTarget(rt) {
  const p = rt.player.u.pos, F = rt.flags;
  const q = F.crossGuideAt || (F.crossGuideAt = { x: 2, z: -30 });
  // 川へ入った後は北岸へ戻さない。斜めの川筋に沿って岸を判定する。
  // 浅瀬の端から斜めに入らず、まず中央へそろえる。
  const bank = p.z - (2 + p.x * 0.1);
  // 浅瀬の外で水際まで押された時も、深みへ斜めに進ませない。
  // 川幅は片側三十歩。岸の外へ出てから横へ寄り、同じ印で手動の遊び手も案内する。
  const outsideFord = Math.abs(p.x - 2) > 8;
  F.crossRecoverSouth = outsideFord && bank >= 0 && bank < 34;
  F.crossViaBank = F.crossRecoverSouth ||
    (p.z < -24 + p.x * 0.1 || outsideFord && bank < 0) && Math.abs(p.x - 2) > 2;
  F.crossEntering = !F.crossViaBank && p.z < -24 + p.x * 0.1;
  F.crossInFord = !F.crossViaBank && !F.crossEntering && p.z < 28;
  q.x = F.crossViaBank && (F.crossRecoverSouth ? bank < 33 : bank > -33) ? p.x :
    F.crossViaBank || F.crossEntering || F.crossInFord ? 2 : SOUTH.x;
  // 入り口に着くまでは近い浅瀬を示す。対岸だけを示して敵の列へ迷い込ませない。
  // 二歩手前で止まっても次の区間へ入れるよう、印を境目より先へ置く。
  // 川の入口そのものを示すと、入口の二歩手前で同じ印を指し続ける。
  q.z = F.crossViaBank ? 2 + q.x * 0.1 + (F.crossRecoverSouth ? 36 : -36) : F.crossEntering ? -18 : SOUTH.z;
  // 11/17 K358：浅瀬の口の脇（中央から二〜八歩）に北岸から着いた時、上の岸沿いの印が北へ四歩戻る所（z≈-34）を指し、
  //   退き太鼓の直後に上杉の群れ（六歩内に三十人）の中へ戻されて倒れた（act bot 5回）。この時は北へ戻さず、口の中央（x=2）へ横に寄せる。
  if (F.crossViaBank && !F.crossRecoverSouth && !outsideFord) { q.x = 2; q.z = Math.max(p.z, -27); }
  // 口から八歩より外（東西）の北岸の陸にいる時も、岸沿いの遠回りをさせず、陸のまま浅瀬の口（2,-27）へまっすぐ寄る（川筋は z≈-24 より南で、この筋は陸を通る）。
  //   act bot 11/17：口の十二歩東から岸沿いに回る間に上杉の二の手に囲まれ、204秒で倒れた。
  else if (!F.crossRecoverSouth && outsideFord && (p.z < -28 || TD_BANKPIN && bank < 0 && !rt.world.inWaterAt(p.x, p.z))) { q.x = 2; q.z = -27; }
  // 川の中で流れに押されて口の東西へ外れた時も、北岸（上杉の群れ）へ戻さない。浅瀬の中央へ横に寄り、少し南へ（act bot 11/17 265秒で倒れた）。
  else if (!F.crossRecoverSouth && outsideFord && p.z >= -28 && rt.world.inWaterAt(p.x, p.z)) { q.x = 2; q.z = Math.min(SOUTH.z, p.z + 3); }
  // 12/19 act bot 0848（490秒 倒れ）：口の東の川の中 (13,7) で南岸へ戻る印が真南を指したが、三歩先の真南が深み（DEEP_LIMIT）で一歩も出られず、
  //   上杉の騎馬に囲まれた。三歩先の真南が深い時は、浅瀬の中央 (2, p.z+3) へ横に寄せる（上の川の中の形と同じ）。?k1219rec=0 で前
  else if (TD_RECOVER_FORD && F.crossRecoverSouth && rt.world.waterDepthAt(p.x, p.z + 3) > DEEP_LIMIT) { q.x = 2; q.z = Math.min(SOUTH.z, p.z + 3); }
  return q;
}

// 11/28 クラウド手取川の持ち主（act bot 描かず --mobile 764秒・振り切り・3回：布陣の表の「安藤・金森の備 二」と「上杉の後備え 東 二」が
//   戦場の東の端の外 (195,-43) に出て、寄る所 (181,-63) も外のまま二十秒動かなかった）：手取川は北へ野を延ばすため moveLim 360 だが、
//   東西に歩ける幅は ±168（world.walkable の fieldNorth）。共通の寄せ・新手の置き場は moveLim で縁を切るので、東西の外へ出た兵は
//   十m の内に歩ける所が無く（farUnstick）立ち尽くす。手取川だけ：寄る所・行き先を東西 ±158 の内へ寄せ、外に出た兵は縁の内へ歩いて戻す（跳ばさない）
const TEDO_EDGE_X = TD_HALF - 22;   // 12/09 K834：広げた時は端の分だけ外へ（前は 158）
function tedoEdgeReturn(rt) {
  const F = rt.flags;
  if ((F.tedoEdgeAt || 0) > rt.t) return;
  F.tedoEdgeAt = rt.t + 1;
  const cl = (q) => { if (q && Math.abs(q.x) > TEDO_EDGE_X) q.x = Math.sign(q.x) * TEDO_EDGE_X; };
  for (const g of rt.army.groups) {
    if (!g.count) continue;
    cl(g.anchor); cl(g.dest);
    for (const u of g.units) {
      if (!u.alive || u.gone || u.isPlayer || u.isStruct || Math.abs(u.pos.x) <= TD_HALF - 14) continue;
      if (rt.world.walkable?.(u.pos.x, u.pos.z) !== false) continue;
      cl(u.moveTo);
      const e = u._farEsc;
      if (!e || Math.abs(e.x) > TD_HALF - 14) u._farEsc = { x: Math.sign(u.pos.x) * (TEDO_EDGE_X + 4), z: u.pos.z };
    }
  }
}

// 12/19 08:30 UTC クラウド手取川の持ち主（act bot --mobile 0816 の 433秒 南岸の段★★：上杉景勝の備えの侍二人が態[軽外浅]のまま
//   川の芯 (-55,-12) で行き先 (2,-12) へ二十秒動かなかった＝増水した川の中で足の届く所が共通の farUnstick の十m の内に無く、浅瀬への寄せ（fordWay）も
//   川の中を東へ指すので一歩も出られない）：手取川だけ、軽い兵（遠く・画面の外）が深みで二秒止まったら、同じ x の近い岸（南北に二十六m まで）を
//   抜け出す所（_farEsc）に渡す。数・強さ・行き先は変えない。?k1219deep=0 で前
const TD_DEEP = !/[?&]k1219deep=0(&|$)/.test(globalThis.location?.search || '');
function tedoDeepReturn(rt) {
  const F = rt.flags;
  if (!TD_DEEP || (F.tedoDeepAt || 0) > rt.t) return;
  F.tedoDeepAt = rt.t + 1;
  const W = rt.world;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.isStruct || !(u.qualityAbstract || u.farSim)) { if (u._tdDeepT) u._tdDeepT = 0; continue; }
    if (Math.hypot(u.vel.x, u.vel.z) > 0.15 || W.waterDepthAt(u.pos.x, u.pos.z) <= DEEP_LIMIT || W.walkable?.(u.pos.x, u.pos.z) !== false) { u._tdDeepT = 0; continue; }
    if ((u._tdDeepT = (u._tdDeepT || 0) + 1) < 2) continue;
    const e = u._farEsc;
    if (e && W.walkable?.(e.x, e.z) !== false) continue;
    for (let r = 2; r <= 26; r += 2) {
      const zs = u.team ? [u.pos.z - r, u.pos.z + r] : [u.pos.z + r, u.pos.z - r];   // 上杉は北の岸、織田方は南の岸を先に
      const z = zs.find((z) => W.walkable?.(u.pos.x, z) !== false && W.waterDepthAt(u.pos.x, z) <= DEEP_LIMIT);
      if (z != null) { u._farEsc = { x: u.pos.x, z }; u._farEscAt = rt.t + 6; break; }
    }
  }
}

// 渡りと南岸の段の本人への刃の倍（命六割を切ったら七割・南岸は八割）を上杉の隊に付ける。
// 12/24 クラウド 手取川の持ち主（act bot 0648：485秒 南岸の段で『上杉の後備え 東の端 二』（布陣図の奥の備・後から起こす tLazy）の足軽に囲まれ、
//   刃26 が八つ続いて倒れた＝渡りの入りの一度だけ付けていたので、後から起きた布陣の備・新手には倍が無かった）：段3〜4 の間は毎秒、倍の無い隊に付ける（?k1224tdcd=0 で前）
function tedoCrossDmg(rt) {
  for (const g of rt.army.groups) {
    if (g.team !== 1 || Object.getOwnPropertyDescriptor(g, 'dmgMultPlayer') || g.dmgMultPlayer != null) continue;
    Object.defineProperty(g, 'dmgMultPlayer', { configurable: true, get: () => {
      const P = rt.player.u;
      // 11/28 15:50 クラウド手取川の持ち主（act bot 1544：南岸の段 398〜411秒、命110 から「浅瀬を駆ける上杉の騎馬」三騎の刃21が続き十三秒で倒れた）：
      //   南岸の段（step 4）は味方の槍の列の内で受ける。本人への刃は八割（騎馬の隊は七割）、命六割を切ったらさらに七割（味方への刃は素のまま）
      //   1553 は騎馬の隊でない「西の浅瀬の勢」「最後の追手」の馬上の侍の刃21でも447秒で倒れた＝段の全部の隊に掛ける
      const st = rt.flags.step, low = P.hp < P.maxHp * CROSS_LOW;
      return (g.dmgMult ?? 1) * ((st === 3 || st === 4) && low ? 0.7 : 1) * (st === 4 ? (g.tedoRole === 'horse' ? 0.7 : 0.8) : 1);
    }, set() {} });
  }
}

// 12/05 17:40 UTC クラウド 手取川の持ち主（act bot 1731：311秒 段2 の北岸で「柴田の弓組」三人が ord=attack のまま狙う相手も行き先も無く、
//   九歩内の上杉（restThreat）を前に二十秒立ち尽くした）：雨夜の乱戦で射手の前に敵が詰まると、矢を番えられず（四歩内は放たない）、
//   脇差は三歩半の内に来るまで抜かない。手取川の弓組は、六歩内に敵が二秒いて矢を放っていなければ脇差を抜いて斬り合う（筒の拾い直しは無い弓だけ）。
// 12/26 15:05 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 1439-2 の覗き：段2 の 216秒、初めの持ち場 (0,-31) の『柴田の弓組』四人が
//   三十八歩先の上杉を前に『行き先無し』＝山なりの矢（TD_BOWARC）が三秒だけ的を持たせては外すので、前へ出す手（TD_BOWADV・ADV2）の
//   「的無しの秒」が毎回 0 へ戻り、六秒に届かず前へ出なかった）：六十歩内に上杉がいる間は、的を持った秒で数えを 0 に戻さず止めるだけにする
//   （前へ出る所・矢・兵の数と出し入れは同じ・?k1226tdbi=0 で前）
const TD_BOWIDLE = !/[?&]k1226tdbi=0(&|$)/.test(globalThis.location?.search || '');
function tedoBowFoe(g, A) {
  const b0 = g.units.find((u) => u.alive && !u.gone && u.type === 'bow');
  return !!(b0 && A.nearestEnemy(b0, 60, (o) => !o.isStruct && !o.fleeing && !o.noTarget));
}
// 12/26 16:00 UTC クラウド 手取川の一時間の持ち主（15:15 の【未】段1 の 30〜91秒、初めの持ち場 (0,-31) の『柴田の弓組』が『行き先無し』＝
//   上杉は組の真ん中から六十歩内だが、先の弓一人からは六十歩より先なので、前へ出す手の数えが進まなかった）：
//   前へ出す手の「六十歩内に上杉」は、先の弓からに加えて組の真ん中からも見る（前へ出る所・矢・兵の数と出し入れは同じ・?k1226tdbc=0 で前）
const TD_BOWCTR = !/[?&]k1226tdbc=0(&|$)/.test(globalThis.location?.search || '');
function tedoBowNear(g, A, b0) {
  const f = (o) => !o.isStruct && !o.fleeing && !o.noTarget;
  if (A.nearestEnemy(b0, 60, f)) return true;
  if (!TD_BOWCTR || !g.center) return false;
  const c = g.center();
  return !!(c && A.nearestEnemy({ pos: c, team: b0.team }, 60, f));
}
function tedoBowClose(rt) {
  const F = rt.flags, g = F.rgun;
  if (!g || !g.count || F.ending || (F.bowCloseAt || 0) > rt.t) return;
  F.bowCloseAt = rt.t + 0.5;
  const A = rt.army;
  // 12/24 08:50 UTC クラウド 手取川の持ち主（act bot 0829-3：段4 の 436〜511秒、殿の篝火へ寄せた（tedoRallyGo）弓組の二人が南岸 (17,39) で ord=attack・的ありのまま立った＝寄せの「動きを守る」印が渡りの後も残り、攻めの歩みが止められた）：
  //   渡りの段から後は寄せの印を外す
  if (TD_BOWFWD && F.step >= 3 && g.keepMoveOrder && g._tedoRally) { g.keepMoveOrder = false; g._tedoRallyDone = true; }
  if (TD_BOWFOCUS && F.step != null && F.step <= 2 && g.focus && g.focus.alive && g.anchor && g.order !== 'retreat' &&
      Math.hypot(g.focus.pos.x - g.anchor.x, g.focus.pos.z - g.anchor.z) > 14) {
    g.focus = null; g._retFocus = null;
    for (const u of g.units) if (u.alive && u.moveTo && !u.atk && !u.swing) { u.moveTo = null; u.aiT = 0; }
  }
  // 12/25 18:00 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 1748 の 75秒・前の回の 70〜141秒：初めの持ち場 (0,-31) の『柴田の弓組』四人が
  //   ord=attack・組の的（focus）ありのまま、誰も狙わず行き先も無い『行き先無し』＝的は持ち場の十四歩内でも雨の見通しの外で、据えた組の綱が的へ寄る歩みを止める）：
  //   渡りの前、組の的があるのに四秒続けて弓の誰も狙わず歩みもしない時は、的を外して（近い敵を自分で狙う）、まだなら持ち場を一度前へ出す（?k1225tdfs=0 で前）
  if (TD_BOWFSTK && g.focus && F.step != null && F.step <= 2 && g.order !== 'retreat' && !g.routed) {
    const busy = g.units.some((u) => u.alive && u.type === 'bow' && (u.target || u.atk || u.swing || u.moveTo));
    g._tedoFsT = busy ? 0 : (g._tedoFsT || 0) + 0.5;
    if (g._tedoFsT >= 4) {
      g._tedoFsT = 0; g.focus = null; g._retFocus = null;
      if (TD_BOWADV && !g._tedoBowAdv && !g._tedoRally && g.anchor) { g._tedoBowAdv = true; g.anchor.z = Math.min(g.anchor.z, RG.z - 6); }
      for (const u of g.units) if (u.alive && !u.atk && !u.swing) { u.moveTo = null; u.aiT = 0; }
    }
  }
  if (TD_BOWADV && !g._tedoBowAdv && F.step != null && F.step <= 2 && g.anchor && g.order !== 'retreat' && !g._tedoRally && !g.routed) {
    const idle = !g.units.some((u) => u.alive && u.type === 'bow' && (u.target || u.atk || u.swing));
    const b0 = idle && g.units.find((u) => u.alive && !u.gone && u.type === 'bow');
    const near = b0 && tedoBowNear(g, A, b0);
    g._tedoBowIdleT = near ? (g._tedoBowIdleT || 0) + 0.5 : TD_BOWIDLE && !idle && tedoBowFoe(g, A) ? (g._tedoBowIdleT || 0) : 0;
    if (g._tedoBowIdleT >= 6) { g._tedoBowAdv = true; g._tedoBowIdleT = 0; g.anchor.z = Math.min(g.anchor.z, RG.z - 6); for (const u of g.units) if (u.alive && !u.atk && !u.swing) { u.moveTo = null; u.aiT = 0; } }
  }
  // 12/25 13:40 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 1321：段2 の 251〜356秒、一度前へ出た『柴田の弓組』三人が (2,-41) で ord=attack・的無しの
  //   『着いて待つ』六回＝殿と斬り合う上杉が土手の縁の向こうで見通しが切れたまま）：前へ出た後も八秒続けて的無しで六十歩内に上杉がいる時は、
  //   もう一度だけ殿の列の二歩後ろ（z-50）まで出て土手の縁から射る（矢は増やさない・兵の数も同じ）。?k1225tdb2=0 で前
  if (TD_BOWADV2 && g._tedoBowAdv && !g._tedoBowAdv2 && F.step != null && F.step <= 2 && g.anchor && g.order !== 'retreat' && !g._tedoRally && !g.routed) {
    const idle = !g.units.some((u) => u.alive && u.type === 'bow' && (u.target || u.atk || u.swing));
    const b0 = idle && g.units.find((u) => u.alive && !u.gone && u.type === 'bow');
    const near = b0 && tedoBowNear(g, A, b0);
    g._tedoBowIdleT = near ? (g._tedoBowIdleT || 0) + 0.5 : TD_BOWIDLE && !idle && tedoBowFoe(g, A) ? (g._tedoBowIdleT || 0) : 0;
    if (g._tedoBowIdleT >= 8) { g._tedoBowAdv2 = true; g.anchor.z = Math.min(g.anchor.z, RG.z - 12); for (const u of g.units) if (u.alive && !u.atk && !u.swing) { u.moveTo = null; u.aiT = 0; } }
  }
  // 12/25 15:25 UTC クラウド 手取川の一時間の持ち主（act bot 1349：段2 で殿の篝火の東 (10,-33) へ寄せた『柴田の弓組』が hold の「持ち場で待つ」六回＝
  //   寄せの後は構え（hold）のまま、四十歩より先の上杉を射られずに立つ）：寄せ終えた弓組が段2 で八秒続けて的無し・六十歩内に上杉がいれば、
  //   一度だけ構えを攻めへ戻し、持ち場を殿の列の二歩後ろ（z-50）へ出す（矢・兵の数は同じ・?k1225tdbr=0 で前）
  if (TD_BOWRALLY && g._tedoRallyDone && !g._tedoBowRal && F.step != null && F.step <= 2 && g.anchor && g.order === 'hold' && !g.routed) {
    const idle = !g.units.some((u) => u.alive && (u.target || u.atk || u.swing));
    const b0 = idle && g.units.find((u) => u.alive && !u.gone);
    const near = b0 && A.nearestEnemy(b0, 60, (o) => !o.isStruct && !o.fleeing && !o.noTarget);
    g._tedoBowRalT = near ? (g._tedoBowRalT || 0) + 0.5 : 0;
    if (g._tedoBowRalT >= 8) { g._tedoBowRal = true; g.order = 'attack'; g.anchor.z = Math.min(g.anchor.z, RG.z - 12); for (const u of g.units) if (u.alive && !u.atk && !u.swing) { u.moveTo = null; u.aiT = 0; } }
  }
  // 12/25 20:50 UTC クラウド 手取川の一時間の持ち主（18:25 の【未】前へ出た後も『柴田の弓組』が北岸 (-1,-46)・南岸 (5,32) で『着いて待つ』＝前へ出す手を使い切っても
  //   雨と土手で見通しが切れたまま・act bot 2049 では寄せの印の残る組が (0,-44) で前へ出す手に掛からず百秒）：段4 まで、弓の誰も十二秒続けて狙わず、三十五歩内に上杉がいれば、
  //   的の無い弓は脇差を抜いてその上杉へ斬り掛かる（矢・兵の数は同じ・?k1225tdbl=0 で前）
  if (TD_BOWLAST && g.order !== 'retreat' && !g.routed && F.step != null && F.step <= 4) {
    const idle = !g.units.some((u) => u.alive && (u.target || u.atk || u.swing));
    const b0 = idle && g.units.find((u) => u.alive && !u.gone && u.type === 'bow' && !u.sidearm);
    const near = b0 && A.nearestEnemy(b0, 35, (o) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - b0.pos.y) < 3);
    g._tedoBowLT = near ? (g._tedoBowLT || 0) + 0.5 : 0;
    if (g._tedoBowLT >= 12) {
      g._tedoBowLT = 0; g.focus = null; g._retFocus = null;
      // act bot 2059：殿の篝火へ寄せる途中（ord=move・動きを守る印）で (-7,-44) に着いたまま百秒＝寄せを済ませて攻めへ戻す
      if (g.keepMoveOrder && g._tedoRally) { g.keepMoveOrder = false; g._tedoRallyDone = true; g.dest = null; g.onArrive = null; g.order = 'attack'; }
      // 12/25 23:20 UTC：重さの帳 gate の 95% ✕（斬り合いが一度に増えた）＝一組二人まで
      let nb = 0;
      for (const u of g.units) {
        if (nb >= 2) break;
        if (!u.alive || u.gone || u.type !== 'bow' || u.sidearm || u.mounted || u.fleeing || u.target || u.atk || u.swing || !u.hand) continue;
        const e = A.nearestEnemy(u, 35, (o) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3);
        if (e) { A.drawSidearm(u); u.target = e; u.watch = null; u.moveTo = null; u.aiT = 0; nb++; }
      }
    }
    // 12/26 14:20 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 1401：段2 の 196〜316秒、『柴田の弓組』三人が北岸 (-1,-47) で ord=attack・
    //   的無し・着いた行き先（二歩内）のまま百二十秒の『着いて待つ』＝上の脇差の手は三十五歩内・高さの差三まで、山なりの手は四十歩内で、
    //   六十歩内の上杉は土手の上下か四十歩より先にいて、どの手にも掛からなかった）：段4 まで、弓組の誰も的を持たず歩かずに十四秒たてば、
    //   各兵に六十歩内の一番近い上杉を的として渡す（弓はそのまま射る・脇差の者は寄る。兵の数・出し入れは同じ・?k1226tdb6=0 で前）
    if (TD_BOW60 && g.order !== 'retreat' && !g.routed && F.step != null && F.step <= 4) {
      const still = !g.units.some((u) => u.alive && (u.target || u.atk || u.swing || u.moveTo && Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) > 2));
      g._tedoB60T = still ? (g._tedoB60T || 0) + 0.5 : 0;
      if (g._tedoB60T >= 14) {
        g._tedoB60T = 0;
        // act bot 1411：的を渡しても四十歩より先の上杉は射られず、次の考えで的が外れてまた立った＝一番近い上杉が二十八歩より先なら、
        //   組の持ち場をその上杉の二十五歩手前（歩ける所・深い水でない所）へ出す
        const c = g.center(), e0 = A.nearestEnemy({ pos: c, team: g.team }, 60, (o) => !o.isStruct && !o.fleeing && !o.noTarget && !o.gone);
        const W = rt.world, d0 = e0 ? Math.hypot(c.x - e0.pos.x, c.z - e0.pos.z) : 0;
        if (e0 && d0 > 28 && g.anchor) {
          const ax = e0.pos.x + (c.x - e0.pos.x) * 25 / d0, az = e0.pos.z + (c.z - e0.pos.z) * 25 / d0;
          if (W?.walkable?.(ax, az) !== false && (W?.waterDepthAt?.(ax, az) || 0) <= 0.3) { g.anchor.x = ax; g.anchor.z = az; }
        }
        for (const u of g.units) {
          if (!u.alive || u.gone || u.isPlayer || u.fleeing) continue;
          const e = A.nearestEnemy(u, 60, (o) => !o.isStruct && !o.fleeing && !o.noTarget && !o.gone);
          if (e) { u.target = e; u.keepTgtUntil = A.time + 8; u.watch = null; u.moveTo = null; u.aiT = 0; }
        }
      }
    }
  }
  for (const u of g.units) {
    // 12/24 クラウド 手取川の持ち主（act bot 0648 の覗き：脇差を抜いた弓二人が、討たれた的（focus）を持ったまま十歩内の上杉の侍・騎馬を前に
    //   的も無く百秒立った＝「着いて待つ」）：脇差を抜いて的の無い弓は、十二歩内の敵へ自分で斬り掛かる（?k1224tdbs=0 で前）
    if (TD_BOWSIDE && u.alive && !u.gone && u.type === 'bow' && u.sidearm && !u.fleeing && !u.target && !u.atk && !u.swing) {
      const e = A.nearestEnemy(u, 12, (o) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 1.8);
      // 12/24 11:35 UTC クラウド 手取川の持ち主（act bot 1125 の POSLOG：段4 の 395〜524秒、脇差の弓が南岸 (12,37) で十歩内に上杉がいるのに、
      //   組の的（focus）が二十二〜七十五歩先の雨夜の見通し（四十二歩）の外で、army_think が毎回 target を消して的へ歩ませ、百三十秒立った）：
      //   十二歩内に敵がいて組の的が二十歩より遠い時は、組の的を外して目の前の敵へ斬り掛かる（?k1224tdbg=0 で前）
      if (e) { if (g.focus && (!g.focus.alive || TD_BOWFOC && Math.hypot(g.focus.pos.x - u.pos.x, g.focus.pos.z - u.pos.z) > 20)) g.focus = null; u.target = e; u.watch = null; u.aiT = 0; }
      continue;
    }
    if (!u.alive || u.gone || u.type !== 'bow' || u.sidearm || u.mounted || u.fleeing || !u.hand || u.atk || u.swing) { u._tedoBowT = 0; continue; }
    // 弓は土手越しに山なりに射る：渡りの前（段2 まで）、的の無い弓は、四十歩内で組の前の上杉（見通しは問わず・高さの差は四まで）を的に取り三秒保つ
    if (TD_BOWARC && F.step != null && F.step <= 2 && !u.target && (!g.focus || !g.focus.alive) && g.order !== 'retreat' && g.fire !== false) {
      let best = null, bd = 40 * 40;
      for (const o of A.units) {
        if (!o.alive || o.team === u.team || o.isStruct || o.fleeing || o.noTarget || o.gone || Math.abs(o.pos.y - u.pos.y) > 4) continue;
        const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d2 = dx * dx + dz * dz;
        if (d2 < bd && d2 > 25) { bd = d2; best = o; }
      }
      if (best) { u.target = best; u.keepTgtUntil = A.time + 3; u.watch = null; u.moveTo = null; u._tedoBowT = 0; continue; }
    }
    const e = A.nearestEnemy(u, 6, (o) => !o.isStruct && !o.fleeing && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 1.8);
    if (!e) { u._tedoBowT = 0; continue; }
    if ((u._tedoBowT = (u._tedoBowT || 0) + 0.5) < 2) continue;
    A.drawSidearm(u); u.target = e; u.watch = null; u.aiT = 0; u._tedoBowT = 0;
  }
}

// 12/05 17:55 UTC クラウド 手取川の持ち主（act bot 1736 二本：北岸の段1〜2 の 161〜271秒に、布陣図の『柴田の旗本の後ろ 東 一・西 二』
//   『安藤・金森の備 一・二』『前田利家の後備え 東 二』の生き残り一〜二人が ord=attack のまま北の奥 (38,-100)・(-38,-127)・(126,-101) で
//   六十〜百秒動かなかった＝組が崩れても攻めの下知だけ残り、一人で寄る相手が決まらない）：
//   北岸の段（渡りの前）で、一〜二人に減って十秒歩まない布陣の組は、殿の篝火の左右へ下がって殿の列に加わる（崩れた備の者が殿に寄る）。
//   着いたら持ち場で構える（hold・生き残り一二人は三十二歩内の敵へ自分で出る＝army_think の決まり）。渡りの段の退き（cross）は前のまま。
const TD_LONEHOLD = !/[?&]k1225tdlh=0(&|$)/.test(globalThis.location?.search || '');
const TD_LONEFAR = !/[?&]k1226tdlr=0(&|$)/.test(globalThis.location?.search || '');
const TD_LONESTK = !/[?&]k1226tdls=0(&|$)/.test(globalThis.location?.search || '');
function tedoRallyGo(g, at) {
  g._tedoRally = true; g._tedoRallyTo = at; g._fjR = null; g._fjGo = false;   // 布陣の見回り（fujin_place）が毎秒「攻め」へ戻さないよう、表の持ち場から外す
  g.fixed = false; g.stay = false; g.focus = null; g.formation = 'column'; g.colW = 2; g.speed = 2.6;
  g.order = 'move'; g.dest = { x: at.x, z: at.z }; g.keepMoveOrder = true;
  g.onArrive = (q) => { q._tedoRallyDone = true; q.keepMoveOrder = false; q.order = 'hold'; q.facing = Math.PI; q.anchor.x = at.x; q.anchor.z = at.z; q.formation = 'yari'; q.width = 3; };
  for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.watch = null; u.moveTo = null; }
}
function tedoLoneRally(rt) {
  const F = rt.flags;
  if (F.ending || F.step == null || F.step > 2 || (F.loneRallyAt || 0) > rt.t) return;
  F.loneRallyAt = rt.t + 1;
  // 12/23 04:10 UTC クラウド 手取川の持ち主（act bot 0351：段2 の 182秒に『柴田の弓組』の弓が三人を切って組ごと崩れ（headUp は四人から）、
  //   残った安藤守就が一騎で北岸を東の (113,-5) まで逃げ、西へ戻って (-136,44) まで四百秒さまよった＝名のある将が戦場の外を走り回る）：
  //   渡りの前に弓組が崩れたら、崩れを解いて殿の篝火の東へ寄せ、殿の列に加える（以後は崩れない。渡りの段の退き 3629 行は前のまま）
  const rg = F.rgun;
  if (rg && rg.routed && rg.count && !rg._tedoRally) {
    rg.routed = false; rg.noRout = true; rg.fleeSet = false; rg.noAI = false; rg.morale = Math.max(rg.morale || 0, 40);
    for (const u of rg.units) if (u.alive) { u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null; u.fright = 0; u.confused = 0; }
    tedoRallyGo(rg, { x: RG.x + 11, z: RG.z - 2 });
  }
  for (const g of rt.army.groups) {
    // 起こしの見回り（fujin_wake・b_depth）が着く前に「攻め」へ戻した時は、篝火への寄せを掛け直す
    if (g._tedoRally && !g._tedoRallyDone && g.count && !g.routed && !g.retreatOnly && g.order === 'attack' && g._tedoRallyTo) { tedoRallyGo(g, g._tedoRallyTo); continue; }
    // 12/25 04:50 UTC クラウド 手取川の一時間の持ち主（act bot 0308：段2 の北岸 (-11,-28)〜(-13,-30) で『柴田の旗本の後ろ 西 二／東 一』の
    //   一人だけの組が ord=attack・的無しで二十秒ずつ六度立ち尽くした＝殿の列へ寄せ終えた後（_tedoRallyDone）に、別の見回りが「攻め」へ戻し、
    //   寄せの掛け直しは「寄せ終えていない組」だけなので戻らない。攻めの寄る輪は十四歩に絞られ、一人では相手が決まらない）：
    //   寄せ終えた一〜二人の組が攻めのまま八秒動かず的も無い時は、殿の列の持ち場で構え（hold）に戻し、三十二歩内の敵へ自分で出る（数は変えない）。?k1225tdlh=0 で前
    // 12/25 05:05 UTC 同（act bot 0500：206秒『柴田の旗本の後ろ 東 一』の一人が寄せの途中 (-11,-63) で ord=move のまま、目の前の上杉（restThreat）に
    //   足を止められて二十秒立った＝一人では敵を背に歩けない）：寄せの途中の一〜二人の組が八秒動かず十二歩内に敵がいる時は、その場で構えて斬り合う（寄せは終えた扱い）
    if (TD_LONEHOLD && g._tedoRally && !g._tedoRallyDone && g.count && g.count <= 2 && !g.routed && !g.retreatOnly && g.order === 'move') {
      const c = g.center();
      const mv = g._tedoLmP ? Math.hypot(c.x - g._tedoLmP.x, c.z - g._tedoLmP.z) : 99;
      if (mv > 2) { g._tedoLmP = { x: c.x, z: c.z }; g._tedoLmT = rt.t; continue; }
      if (rt.t - g._tedoLmT < 8) continue;
      const u0 = g.units.find((u) => u.alive && !u.gone);
      // 12/26 02:40 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 0220-2：段2 の 341〜381秒、脇差を抜いた『柴田の弓組』二人が寄せの途中 (0,-46) で
      //   ord=move・動きを守る印のまま『着いて待つ』三回＝敵は十二歩より先で、脇差の弓は TD_BOWLAST（脇差を抜いていない弓だけを見る）にも掛からない）：
      //   八秒動かない寄せの途中の一〜二人の組は、三十二歩内に敵がいればその場で構える（兵の数・出し入れは同じ・?k1226tdlr=0 で前の十二歩）
      // 12/26 16:05 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 1556-2：段2 の 291〜351秒、寄せの途中の『柴田の弓組』二人が (0,-35) で
      //   ord=move・動きを守る印のまま『着いて待つ』四回＝上杉は組の真ん中から六十歩内だが三十二歩より先で、上の構えにも掛からず、篝火にも着かない）：
      //   十六秒動かない寄せの途中の一〜二人の組は、敵が遠くてもその場で寄せを済ませて構える（三十二歩内へ自分で出る・兵の数と出し入れは同じ・?k1226tdls=0 で前）
      if (!u0 || !rt.army.nearestEnemy(u0, TD_LONEFAR ? 32 : 12, (o) => !o.isStruct && !o.fleeing && !o.noTarget)) { if (!TD_LONESTK || rt.t - g._tedoLmT < 16) continue; }
      g._tedoLmP = null; g._tedoRallyDone = true; g.keepMoveOrder = false; g.dest = null; g.onArrive = null; g.formation = 'yari'; g.width = 3;
      g.order = 'hold'; g.anchor.x = c.x; g.anchor.z = c.z; g.aggro = Math.max(g.aggro || 0, 32); g.seekRange = Math.max(g.seekRange || 0, 32);
      g._tedoRallyTo = { x: c.x, z: c.z };
      continue;
    }
    if (TD_LONEHOLD && g._tedoRally && g._tedoRallyDone && g.count && g.count <= 2 && !g.routed && !g.retreatOnly && g.order === 'attack' && g._tedoRallyTo &&
      !g.units.some((u) => u.alive && u.target && u.target.alive)) {
      const c = g.center();
      const mv = g._tedoLhP ? Math.hypot(c.x - g._tedoLhP.x, c.z - g._tedoLhP.z) : 99;
      if (mv > 2) { g._tedoLhP = { x: c.x, z: c.z }; g._tedoLhT = rt.t; continue; }
      if (rt.t - g._tedoLhT < 8) continue;
      g._tedoLhP = null; const at = g._tedoRallyTo;
      if (Math.hypot(c.x - at.x, c.z - at.z) > 6) { tedoRallyGo(g, at); continue; }
      g.order = 'hold'; g.anchor.x = at.x; g.anchor.z = at.z; g.facing = Math.PI; g.aggro = Math.max(g.aggro || 0, 32); g.seekRange = Math.max(g.seekRange || 0, 32);
      continue;
    }
    // 12/05 19:55 UTC 同：act bot 1943 で『稲葉・氏家の後備え 二』四人が北の奥 (84,-103) に ord=attack のまま百四十一〜三百十六秒立ち尽くした＝四人まで同じく殿の篝火へ寄せる
    if (g.team !== rt.player.u.team || g.isPlayerSquad || g.retreatOnly || g._tedoRally || !g.count || g.count > 4 ||
      g.order !== 'attack' || !/の後備え|の旗本の後ろ|の備 |の後詰/.test(g.name || '')) continue;
    const c = g.center();
    const moved = g._tedoLoneP ? Math.hypot(c.x - g._tedoLoneP.x, c.z - g._tedoLoneP.z) : 99;
    if (moved > 2) { g._tedoLoneP = { x: c.x, z: c.z }; g._tedoLoneT = rt.t; continue; }
    if (rt.t - g._tedoLoneT < 10) continue;
    const sd = c.x < RG.x ? -1 : 1, at = { x: RG.x + sd * (9 + (g.id % 3) * 2), z: RG.z - 2 };
    tedoRallyGo(g, at); g.routed = false; g.noAI = false;
  }
}

// 12/05 18:40 UTC クラウド 手取川の持ち主（act bot 1831：376〜698秒に『柴田の殿』の生き残り二人が ord=attack のまま、
//   南岸の篝火・退き道の旗で六十歩内の上杉を前に二十秒ずつ六度立ち尽くした＝寄る輪が十六歩のまま）：
//   殿が一〜二人に減ったら、持ち場の生き残りと同じく三十二歩内の敵へ自分で斬り込む（army_think の hold の決まりに揃える）。
function tedoRearLone(rt) {
  const g = rt.flags.rear;
  //   （attack の寄る輪は六十歩内に敵が群れるまで十四歩に絞られる＝army_think。持ち場の構え hold に替えて三十二歩の決まりを使う。持ち場はそのまま）
  if (!g || !g.count || g.count > 4 || (g.order !== 'attack' && g.order !== 'hold')) return;
  // 少人数の殿は、退く道の途中の下知を妨げず、持ち場に着いた後も近い追手に応じる。
  g.order = 'hold'; g.aggro = Math.max(g.aggro || 0, 32); g.seekRange = Math.max(g.seekRange || 0, 32);
}

// 共通の新手にも殿の渡河命令を渡す。元の隊だけを退かせると北岸で攻め続け、
// 待つ備の置き直しと食い違って、行き先があるのに足が止まる。
function reserveCrossing(rt) {
  const F = rt.flags;
  if (F.step < 3 || F.ending || F.paceFurikiru || rt.over || F.reserveCrossAt > rt.t) return;
  F.reserveCrossAt = rt.t + 1;
  for (const g of rt.army.groups) {
    if (g.team !== 0 || !(g.isReserve || g._rsv) || !g.count || g.routed || g.tedoCrossing) continue;
    // 渡る下知を出した備は、共通の待機位置へ戻さない。
    const waiting = F._dr?.A, idx = waiting ? waiting.indexOf(g) : -1;
    if (idx >= 0) waiting.splice(idx, 1);
    g.tedoCrossing = true; g.fixed = false; g.stay = false; g.retreatOnly = true;
    g.focus = null; g.aggro = 0; g.seekRange = 0; g._apCharge = false;
    g.order = 'path'; g.dest = null; g.formation = 'column'; g.colW = 2; g.speed = 2;
    const c = g.center(), x = SOUTH.x + 12 + (g.id % 3) * 10, z = SOUTH.z + 12;
    // 横から濁流を横切らず、北岸沿いに浅瀬へ入り、南岸で列を組み直す。
    g.path = c.z < -24 + c.x * 0.1 ?
      [[c.x, -32 + c.x * 0.1], [2, -32], [2, SOUTH.z], [x, z]] :
      c.z < BANK_Z ? [[2, SOUTH.z], [x, z]] : [[x, z]];
    g.pathIdx = 0;
    g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; q.formation = 'yari'; q.yariRanks = 2; };
    for (const u of g.units) if (u.alive && !u.gone) {
      u.target = null; u.pullUntil = rt.army.time; u.watch = null; u.moveTo = null;
    }
    // 順番待ちの枠も、生きて渡った数も、既存の列と同じ判定を使う。
    if (!F.crossGroups.includes(g)) { F.crossGroups.push(g); F.crossInitial += g.count; }
  }
}

// 12/12 11時 クラウド手取川の持ち主（_tedo_shibawatch 0955・_tedo_farwatch：南岸の段 501〜595秒に、共通の depth_real が北岸に立てた
//   織田方の本物の備（陣立ての表の備・F._dReal）九人が北の渡り口の東 (13〜14,−42〜−38) に hold のまま百秒立ち、本隊も殿も渡った後の北岸に味方が残った）：
//   南岸の段（段4）から、北岸に残る味方の陣立ての備にも浅瀬を渡る道を渡す。渡った数・渡れない数（crossGroups）には入れない（任務の数は前のまま）。
//   depthFree で陣立ての持ち場へ引き戻さない。?k1212tdr=0 で前
const K1212TDR = typeof location === 'undefined' || !/[?&]k1212tdr=0(&|$)/.test(location.search);
function depthRealCrossing(rt) {
  const F = rt.flags, S = F._dReal;
  if (!K1212TDR || !S || F.step < 4 || F.ending || rt.over || F.depthCrossAt > rt.t) return;
  F.depthCrossAt = rt.t + 1;
  farRemnantGone(rt);
  for (const g of S.m.values()) {
    if (!g || g.team !== 0 || !g.count || g.routed || g.tedoCrossing || g.order === 'flee') continue;
    const c = g.center();
    // 渡り口から四十五m の外の備は渡らせない（act bot 1133 の718秒：(64,−74) の遠くの備六人が道を受け取ったまま、遠くで考えを間引かれて一点に重なり止まった★★）
    if (c.z >= BANK_Z || Math.hypot(c.x - FORD.x, c.z - FORD.z) > 45) continue;
    g.tedoCrossing = true; g.depthFree = true; g.fixed = false; g.stay = false; g.retreatOnly = true;
    g.focus = null; g.aggro = 0; g.seekRange = 0;
    g.order = 'path'; g.dest = null; g.formation = 'column'; g.colW = 2; g.speed = 2;
    const x = SOUTH.x - 14 - (g.id % 3) * 8, z = SOUTH.z + 10;
    g.path = c.z < -24 + c.x * 0.1 ? [[c.x, -32 + c.x * 0.1], [2, -32], [2, SOUTH.z], [x, z]] : [[2, SOUTH.z], [x, z]];
    g.pathIdx = 0;
    g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; q.anchor.x = x; q.anchor.z = z; };
    for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.pullUntil = rt.army.time; u.watch = null; u.moveTo = null; }
  }
}

// 12/24 22 UTC クラウド 手取川の一時間の持ち主（act bot 2157：708〜849秒、北岸の奥 (−1,−83) に織田方の『遠くの備』の生き残り一人が
//   ord=attack のまま相手も行き先も無く百四十秒立った＝渡り口から四十五m の外なので上の渡しを受け取らず、本隊が退き終えた後も上杉の地に一人残る）：
//   南岸の段から、北岸（土手より北）で渡り口から四十五m の外にいる名の無い味方の陣立ての備のうち二人以下に減った組を、
//   本人から百m・カメラから九十m より遠い時に限って静かに外す（散り散りに落ちた扱い。見える所では消さない）。?k1224tdfr=0 で前
const K1224TDFR = typeof location === 'undefined' || !/[?&]k1224tdfr=0(&|$)/.test(location.search);
// 12/25 11時 UTC クラウド 手取川の持ち主（全アカウントの一番の禁止・kaito 12/25「映っている兵が近づくと消えるのは一切禁止」）：
//   この戦だけで兵を外す所（遠くの備の生き残り・去った羽柴の手）が、画面の中で霧の果てより手前の兵も外していた（カメラ九十m・本人六十m だけで見ていた）。
//   共通の tdCut（tedorigawa/yasumi.js K1225TD）と同じ物差しで、画面の中・霧の手前の兵は外さず、画面の外か霧の奥へ出てから次の見回りで外す。?k1225tdv=0 で前
const K1225TDV = typeof location === 'undefined' || !/[?&]k1225tdv=0(&|$)/.test(location.search);
function tdSeen(rt, u) {
  if (!K1225TDV || !u || !u.mesh || u.offscreen) return false;
  const cam = rt.camera?.position, d = u.camD ?? (cam ? Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) : 0);
  return d < Math.max(90, (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 0) + 5);
}
function farRemnantGone(rt) {
  const A = rt.army, me = rt.player?.u?.pos, cam = rt.camera?.position;
  if (!K1224TDFR || !A || !A.despawn || !me) return;
  for (const g of A.groups) {
    if (!g || g.team !== rt.player.u.team || g.isPlayerSquad || g.name !== '遠くの備' || g.order === 'flee') continue;
    const live = g.units.filter((u) => u.alive && !u.gone);
    if (!live.length || live.length > 2 || live.some((u) => u.name || u.isPlayer || u.stdHeld || u.isStandard)) continue;
    const c = g.center();
    if (c.z >= BANK_Z || Math.hypot(c.x - FORD.x, c.z - FORD.z) <= 45) continue;
    if (Math.hypot(c.x - me.x, c.z - me.z) < 100 || (cam && Math.hypot(c.x - cam.x, c.z - cam.z) < 90)) continue;
    if (live.some((u) => tdSeen(rt, u))) continue;   // 12/25 映っている兵は消さない
    for (const u of live) { try { A.despawn(u); } catch (e) { /* そのまま */ } }
    rt.flags.tdFarGoneN = (rt.flags.tdFarGoneN || 0) + live.length;
  }
}

function crossingRoute(rt) {
  const F = rt.flags;
  return F.crossViaBank ? F.crossGuideAt.x === rt.player.u.pos.x ?
    (F.crossRecoverSouth ? '川から離れ、南岸の道へ' : '川から離れ、北岸の道へ') : '戦わず、北岸を通って二本の旗へ' :
    F.crossEntering ? '戦わず、二本の旗の間から川へ' :
      F.crossInFord ? '向こう岸の二本の旗へ渡れ' : '川を出て、南岸の篝火へ';
}

function riverRecoveryText(rt) {
  const F = rt.flags;
  if (F.step === 0) return '立ったら、柴田勝家の旗へ';
  if (F.step === 1) return '立ったら、北岸の篝火へ退け';
  if (F.step >= 4) return '立ったら、南岸の味方へ';
  if (F.step !== 3) return '立ったら、味方と列を守れ';
  // 起き上がる間も、渡る時と同じ道順を示す。深みへの直進を促さない。
  crossingTarget(rt);
  return F.crossRecoverSouth ? '立ったら、南岸の道へ' : F.crossViaBank ? '立ったら、岸に沿って浅瀬へ' :
    F.crossEntering ? '立ったら、川辺の二本の旗の間へ' :
      F.crossInFord ? '立ったら、浅瀬をまっすぐ渡れ' : '立ったら、南岸の篝火へ';
}

// 手取川だけの見た目。兵の数・戦力・任務の数え方は変えない。
function riverSoldiers(rt) {
  const A = rt.army, W = rt.world;
  const skins = [0xb58c68, 0xa87f5c, 0xc49a76], faces = [1, 5, 9];
  // 添付の着装写真：黒漆に交じる赤褐色の陣笠。形は共通の浅い円錐を使う。
  const hats = [0x24221e, 0x71352c, 0x171919], lengths = [0.8, 1.2, 1.6];
  // 低画質でも小袖と漆の胴を一色にそろえない。既存の三組で形を共有する。
  const cloths = [0x26354b, 0x59402e, 0x555348], armors = [0x191b1b, 0x493129, 0x232629];
  const addUnit = A.addUnit, addGroup = A.addGroup;
  // 遠い槍組までほぼ全員が指物を背負うと、竿と布が一枚の壁になる。
  // この川原の控えだけ旗持ちを間引く。人数・槍・本物へ替える控えは保つ。
  const addDistantArmy = W.addDistantArmy;
  W.addDistantArmy = function (o) {
    // 11/6 kaito BT・十二2：追う上杉の遠い軍勢は、閲兵のような旗の列でなく、寄せる群れの形（yose）で旗を減らす。
    const chase = o.team === 1 && !o.people;
    return addDistantArmy.call(this, o.kind === 'spear' && !o.people ?
      { ...o, flagRate: o.flagRate ?? (chase ? 0.12 : 0.28), yose: o.yose ?? (chase || undefined), banners: o.banners ?? Math.max(1, Math.min(3, Math.round((o.w || 20) / 12))) } : o);
  };
  A.addUnit = function (g, o) {
    const v = g.initial % 3;
    if (!o.name && o.type !== 'player' && o.type !== 'dummy') {
      const flag = o.standard || o.flag;
      // 大きな白い馬印は布の指物へ。普通の兵も背丈の内に収める。
      o = { ...o, standard: null, flag: flag === 'oda' ?
        (g.name.includes('丹羽') ? 'sujikai' : g.name.includes('柴田') ? 'kari' : flag) : flag,
        flagScale: o.standard || o.flagScale >= 1.8 ? 1.8 : 1,
        skin: skins[v], face: faces[v], hatColor: hats[v] };
      if (o.type === 'ashigaru' || o.type === 'bow' || o.type === 'gun') {
        o.cloth ??= cloths[v]; o.armor ??= armors[v];
      }
      if (o.type === 'ashigaru' && !o.weapon) {
        o.spear = null; o.weaponExtra = lengths[v];
      }
    }
    return addUnit.call(this, g, o);
  };
  A.addGroup = function (o) {
    const g = addGroup.call(this, o), layout = g.layout;
    g.layout = function (n) {
      const q = layout.call(this, n);
      if (!this.cav && !this.isGun && q.f !== 'column' && q.f !== 'march') {
        q.sp *= 1.18; q.sd *= 1.45;
      }
      return q;
    };
    const slotJit = g.slotJit;
    g.slotJit = function (i, salt) {
      // 槍衾を半歩ずらす。渡河の縦列は既存の道幅を保つ。
      const stagger = this.formation === 'yari' && !this.marching && salt === 2 ?
        (i % 2 ? 0.35 : -0.35) / 0.025 : 0;
      return slotJit.call(this, i, salt) + stagger;
    };
    return g;
  };
  // 槍の向きは共通の構えに任せる。肩避けと石突の接地を計算した後に
  // 手だけを回すと、立てた長柄が後ろへ倒れ、石突の接地もずれてしまう。
  const animDeath = A.animDeath, moveAid = A.moveAid;
  const pose = new THREE.Object3D(), inverse = new THREE.Matrix4();
  A.moveAid = function (u, dt) { moveAid.call(this, u, dt); u.death.crawl = 0; };
  A.animDeath = function (u, dt, near) {
    const D = u.death;
    // 傷の向き・膝の崩れ・斬られた肩のひねりは、共通の倒れ方をそのまま使う。
    const impact = D.impactPending;
    animDeath.call(this, u, dt, near);
    // 接地した時だけ低い泥粒を跳ねる。既存の粒を使い、雨夜に乾いた煙を足さない。
    if (impact && !D.impactPending && !u.gone && near && u.camD < 35 && !D.floor &&
        this.time >= (this.tedoLandAt || 0)) {
      this.tedoLandAt = this.time + 0.12;
      W.puff(u.mesh.position.x, u.mesh.position.z, 2);
    }
    if (u.gone || D.t < 0.9 || !u.flag || D.carry > 0) return;
    if (!u.iwaFlagRig) {
      // 共通の骨の処理にも「落ちた旗」を知らせ、背中へ戻さない。
      const rig = new THREE.Group(); rig.matrixAutoUpdate = false;
      rig.add(u.flag); u.mesh.add(rig); u.iwaFlagRig = rig;
      u.flag.position.set(0, 0, 0); u.flag.rotation.set(0, 0, 0);
      u.flag.material = muddyFlag(u.flagMat || u.flag.material);
      const look = { ...u.look, pole: false }, key = u.body.userData.lookKey + '|tedoFallen';
      lodSwap(u.body, bodyGeometry(key, look, true, 'nohead'), bodyGeometry(key, look, false, 'nohead'));
    }
    const x = u.mesh.position.x + Math.cos(u.heading) * 0.85;
    const z = u.mesh.position.z - Math.sin(u.heading) * 0.85;
    pose.position.set(x, (D.floor ? u.pos.y : W.heightAt(x, z)) + 0.06, z);
    pose.rotation.set(-Math.PI / 2, u.heading, 0, 'YXZ');
    pose.updateMatrix(); u.mesh.updateMatrix();
    u.iwaFlagRig.matrix.copy(inverse.copy(u.mesh.matrix).invert()).multiply(pose.matrix);
    u.iwaFlagRig.matrixWorldNeedsUpdate = true;
  };
}

// 雨夜の背後の敵は足音と声で知らせる。光源と無関係な四角い影は描かない。
function riverRear(rt) {
  const F = rt.flags, army = rt.army, rear = army.hooks.onRearApproach,
    rearStrike = army.hooks.onRearStrike, dispose = rt.dispose;
  const warn = (u, target) => {
    if (u.rearWarned && u.rearGraceUntil > army.time) {
      if (!u.tedoRearHeard) { u.tedoRearHeard = true; army.play('stepWet', u.pos, 1.2); }
      if (target === rt.player.u && rt.t >= (F.rearCallAt || 0)) {
        F.rearCallAt = rt.t + 8;
        const crossing = F.step === 3;
        rt.hud.notices.push(crossing ? '後ろに追手！　槍を向けたまま浅瀬へ退け' : '後ろに追手！　振り向き、味方と並べ', 110, 3, 'warn',
          () => target.alive && u.alive && !rt.over && !u.fleeing &&
            (F.step === 3) === crossing &&
            army.behindOf(target, u) && Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) < 8);
      }
    }
  };
  army.hooks.onRearApproach = (u, target) => { warn(u, target); rear?.(u, target); };
  army.hooks.onRearStrike = (u, target) => { warn(u, target); rearStrike?.(u, target); };
  rt.dispose = function () {
    army.hooks.onRearApproach = rear;
    army.hooks.onRearStrike = rearStrike;
    this.dispose = dispose; return dispose.call(this);
  };
}

// この戦の深みだけで働く。岸と渡り口の歩み、他の戦の人の処理は変えない。
// 12/01 クラウドわ K738：兵の足元の深さを、同じコマ・同じ所・同じ水位なら覚えた数を返す（swimming と waterPose が
//   一人に毎コマ三度 waterDepthAt を呼び、その度に数の箱を作り捨てていた。所か時か水位が変われば読み直すので答えは同じ）
function unitDepth(rt, u) {
  const st = rt.world.def.streams && rt.world.def.streams[0], lv = st && st.mesh ? st.mesh.position.y : 0;
  let c = u.tedoWd;
  if (c && c.x === u.pos.x && c.z === u.pos.z && c.t === rt.t && c.lv === lv) return c.d;
  if (!c) c = u.tedoWd = { x: 0, z: 0, t: 0, lv: 0, d: 0 };
  c.x = u.pos.x; c.z = u.pos.z; c.t = rt.t; c.lv = lv; c.d = rt.world.waterDepthAt(u.pos.x, u.pos.z);
  return c.d;
}
function swimming(rt, u) {
  return u.alive && !u.isStruct && unitDepth(rt, u) > 1.8;
}
function waterPose(rt, u) {
  if (!u.mesh || !u.alive) return;
  // 12/01 クラウドわ K738：深さを一度だけ読む（swimming と同じ答え・兵ごとに毎コマ二度呼ぶので使い捨ての数の箱を減らす）
  const depth = u.isStruct ? 0 : unitDepth(rt, u);
  const wet = depth > 1.8;
  if (wet) {
    u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z) + depth - (u.mounted ? 0.9 : 0.75);
    u.mesh.position.copy(u.pos);
    u.mesh.rotation.order = 'YXZ';
    u.mesh.rotation.x = u.mounted ? -0.12 : -0.6;
    u.tedoWaterPose = true;
  } else if (u.tedoWaterPose) {
    u.mesh.rotation.x = 0; u.tedoWaterPose = false;
  }
}
function waterActions(rt) {
  const A = rt.army, P = rt.player, W = rt.world;
  const act = A.act, animate = A.animate, update = P.update, updateCamera = P.updateCamera;
  const waterLook = new THREE.Vector3();
  const updateTake = P.updateTake;
  P.updateTake = function (dt) {
    // 渡河の下知中は空馬より退路を先に見せる。南岸へ着けば案内を戻す。
    if (rt.flags.step === 3) {
      if (this.takeO) {
        rt.uninteract('horse-take'); rt.unmark('horse-loose'); this.takeO = null;
      }
      return;
    }
    return updateTake.call(this, dt);
  };
  // 渡る兵の処理は保つ。遊び手には本当の水深で深みの壁を付ける。
  const footDepth = W.waterFootDepthAt, canStep = P.canStep, collide = A.collide, steer = A.steer;
  W.waterFootDepthAt = function (x, z, y) {
    const d = footDepth.call(this, x, z, y);
    return this.tedoMoving ? Math.min(0.85, d) : d;
  };
  P.canStep = function (x0, z0, x, z, y) {
    if (W.waterDepthAt(x, z) > DEEP_LIMIT) {
      if (rt.t >= (rt.flags.deepWallAt || 0)) {
        rt.flags.deepWallAt = rt.t + 8;
        const step = rt.flags.step;
        rt.say('組頭', step === 3 ? 'そこは深い！　幟の間の浅瀬を通れ' :
          step >= 4 ? 'そこは深い！　南岸の篝火へ戻れ' :
            step === 0 ? 'そこは深い！　まだ渡るな。柴田様の旗へ戻れ' :
              'そこは深い！　まだ渡るな。北岸の篝火を守れ', 4);
      }
      return false;
    }
    return canStep.call(this, x0, z0, x, z, y);
  };
  A.collide = function (u, dt) {
    const before = W.tedoMoving; W.tedoMoving = true;
    try { return collide.call(this, u, dt); } finally { W.tedoMoving = before; }
  };
  A.steer = function (u, dt, want, speed, face) {
    const before = W.tedoMoving; W.tedoMoving = true;
    try { return steer.call(this, u, dt, want, speed, face); } finally { W.tedoMoving = before; }
  };
  A.act = function (u, dt, near) {
    if (!swimming(rt, u)) return act.call(this, u, dt, near);
    u.target = u.atk = u.swing = u.bind = null; u.charging = false;
    u.reload = null; u.guarding = 0;
    // 隊の進む向きは保つ。岸へ出るまで戦わず、足の届かぬ具足は速く泳げない。
    const at = u.tedoSwimTo || (u.tedoSwimTo = { x: u.pos.x, z: u.pos.z });
    if (u.fleeing || u.group?.routed) { at.x = 2; at.z = u.team ? -30 : SOUTH.z; }
    else { const q = u.moveTo || u.group.anchor; at.x = q.x; at.z = q.z; }
    this.steer(u, dt, at, u.mounted ? 0.65 : 0.45, null);
    u.moving = 0;
  };
  A.animate = function (u, dt, near) {
    const moving = u.moving;
    if (swimming(rt, u)) u.moving = 0;
    // 肩越しのカメラに近い騎馬も、脚と手綱の構えを省かない。
    animate.call(this, u, dt, near || (u.mounted && u.camD < 30)); u.moving = moving;
    waterPose(rt, u);
  };
  P.update = function (dt, input) {
    const x = this.u.pos.x, z = this.u.pos.z, wasDeep = swimming(rt, this.u);
    if (W.waterDepthAt(x, z) <= DEEP_LIMIT) {
      this.u.tedoSafeX = x; this.u.tedoSafeZ = z;
    }
    if (swimming(rt, this.u)) {
      this.cancelAttack(); this.shot = null; this.draw = 0;
      this.guardOn = this.guard = this.aiming = this.u.guard = false;
    }
    update.call(this, dt, input);
    if (swimming(rt, this.u)) {
      this.cancelAttack(); this.shot = null; this.draw = 0;
      this.guardOn = this.guard = this.aiming = this.u.guard = false;
    }
    if (this.u.alive && (wasDeep || swimming(rt, this.u))) {
      const dx = this.u.pos.x - x, dz = this.u.pos.z - z, d = Math.hypot(dx, dz);
      const cap = (this.mounted ? 0.65 : 0.45) * dt;
      if (d > cap) { this.u.pos.x = x + dx * cap / d; this.u.pos.z = z + dz * cap / d; }
      this.u.moving = 0;
    }
    // 斬撃の押し出しなど、一歩の判定を通らない移動も深みへ出さない。
    if (W.waterDepthAt(this.u.pos.x, this.u.pos.z) > DEEP_LIMIT && this.u.tedoSafeX != null) {
      this.u.pos.x = this.u.tedoSafeX; this.u.pos.z = this.u.tedoSafeZ;
      this.u.pos.y = W.heightAt(this.u.pos.x, this.u.pos.z);
      this.u.mesh.position.copy(this.u.pos);
    }
    waterPose(rt, this.u);
  };
  // 川床でなく水面の上から肩越しに見る。視点用の入れ物は毎回作らない。
  P.updateCamera = function (dt, camera) {
    updateCamera.call(this, dt, camera);
    const u = this.u, depth = W.waterDepthAt(u.pos.x, u.pos.z);
    if (!u.alive || depth < 0.8 || this.fpK >= 0.5) return;
    const surface = W.heightAt(u.pos.x, u.pos.z) + depth;
    const camDepth = W.waterDepthAt(camera.position.x, camera.position.z);
    const camSurface = W.heightAt(camera.position.x, camera.position.z) + camDepth;
    camera.position.y = Math.max(camera.position.y, surface + 2, camDepth > 0 ? camSurface + 1.5 : -Infinity);
    if (this.camPos) this.camPos.copy(camera.position);
    waterLook.set(u.pos.x + Math.sin(this.yaw) * 4, Math.max(surface + 0.25, u.pos.y + 1.1),
      u.pos.z + Math.cos(this.yaw) * 4);
    camera.lookAt(waterLook);
  };
  // 当たりを付ける直前にも水深を読む。入水した一コマだけ斬撃が通ることを防ぐ。
  for (const key of ['strike', 'fireShot', 'looseArrow']) {
    const action = P[key];
    P[key] = function (a, b, c, d) {
      if (swimming(rt, this.u)) return;
      const result = action.call(this, a, b, c, d);
      const target = this.u.swing?.target;
      if (key === 'strike' && target?.team === 1 && this.u.swing.done) rt.flags.playerHelp = true;
      return result;
    };
  }
}

// 持ち場の大きさは変えず、手取川だけ細い点線で示す。
function riverZones(rt) {
  const vertices = [];
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, b = a + Math.PI / 40;
    const ax = Math.cos(a), az = Math.sin(a), bx = Math.cos(b), bz = Math.sin(b);
    vertices.push(ax, 0, az, bx, 0, bz, ax * 0.994, 0, az * 0.994,
      bx, 0, bz, bx * 0.994, 0, bz * 0.994, ax * 0.994, 0, az * 0.994);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const mat = new THREE.MeshBasicMaterial({ color: 0xc2a25a, transparent: true, opacity: 0.24,
    depthWrite: false, side: THREE.DoubleSide });
  // 12/17 18 UTC クラウドわ：最初の輪は 27秒に出て、映った 36.6秒にこの材質の描き方が戦の中で組まれ 67ms 止まっていた（この箱）。
  //   見えない見本を一つ場に置き、支度（battle_programs.js の場の見回り・画質の一回描き）で先に組む。描く数は 0。?k1217tz=0 で前
  if (!(typeof location !== 'undefined' && /[?&]k1217tz=0(&|$)/.test(location.search))) {
    const sample = new THREE.Mesh(geo, mat); sample.visible = false; sample.renderOrder = 2; rt.scene.add(sample);
  }
  rt.zone = function (id, x, z, r) {
    this.unzone(id);
    const m = new THREE.Mesh(geo.clone(), mat);
    m.scale.set(r, 1, r); m.renderOrder = 2; m.userData.id = id;
    // 土手でも途切れないよう、点線の高さを地面に合わせる。
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, this.world.heightAt(x + pos.getX(i) * r, z + pos.getZ(i) * r) + 0.08);
    m.position.set(x, 0, z);
    this.scene.add(m); this.rings.push(m);
  };
  const unzone = rt.unzone;
  rt.unzone = function (id) {
    for (const m of this.rings) if (m.userData.id === id) m.geometry.dispose();
    unzone.call(this, id);
  };
}

// 矢を放つ構えの時点で知らせる。姿が見えなくても射手の方角が分かる。
function arrowWarning(rt) {
  const F = rt.flags, p = rt.player.u;
  if (!p.alive || rt.t < (F.arrowWarnAt || 0)) return;
  for (const u of rt.army.units) {
    const a = u.atk;
    if (!u.alive || u.team !== 1 || !a || !(a.bow || a.ranged) || a.target !== p) continue;
    const dx = u.pos.x - p.pos.x, dz = u.pos.z - p.pos.z;
    const side = Math.abs(dx) > Math.abs(dz) ? dx < 0 ? '西' : '東' : dz < 0 ? '北' : '南';
    F.arrowWarnAt = rt.t + 8;
    // 渡河中に横へ寄せると深みに出る。札と同じ浅瀬の道を伝える。
    rt.bark(F.step === 3 ? `${side}から矢！　浅瀬を外れず南岸へ急げ` :
      `${side}から矢！　味方の列へ寄れ`, true);
    break;
  }
}

function messengerNews(rt, target, text) {
  const F = rt.flags, g = F.runner;
  if (!g?.count || !target.alive || F.ending || F.step >= 3) return;
  // 集合中の下知を、持ち場に着いた後まで届けない。
  const news = { target, text, at: rt.t, untilStep: F.step };
  if (F.runnerNews || rt.t < (F.runnerVoiceAt || 0) || F.runnerQueue?.length) {
    const queue = F.runnerQueue || (F.runnerQueue = []);
    if (queue.length < 4) queue.push(news);
    return;
  }
  F.runnerNews = news;
  // 行き先は組を作った直後には無い。知らせを届ける間は同じ入れ物を使う。
  g.dest ??= { x: 0, z: 0 };
  g.order = 'move'; g.dest.x = target.pos.x; g.dest.z = target.pos.z;
}
function messengerExpired(rt, n) {
  return rt.flags.ending || rt.flags.step > n.untilStep || rt.t - n.at > 30 || !n.target.alive;
}
function messengerTick(rt) {
  const F = rt.flags, g = F.runner;
  // 北岸の知らせを、渡河や南岸の下知に重ねない。待ち行列でも古くなる。
  while (F.runnerQueue?.length && messengerExpired(rt, F.runnerQueue[0])) F.runnerQueue.shift();
  if (F.runnerNews && messengerExpired(rt, F.runnerNews)) {
    F.runnerNews = null;
    g.anchor ??= { x: 0, z: 0 };
    g.order = 'hold'; g.anchor.x = g.units[0].pos.x; g.anchor.z = g.units[0].pos.z;
  }
  if (!F.runnerNews && rt.t >= (F.runnerVoiceAt || 0) && F.runnerQueue?.length) {
    F.runnerNews = F.runnerQueue.shift();
    g.order = 'move';
  }
  const n = F.runnerNews;
  if (!n) return;
  const man = g.units[0];
  if (!g.count || !man.alive || man.fleeing || man.woundOut || !n.target.alive || rt.t - n.at > 30) { F.runnerNews = null; return; }
  const c = man.pos, p = n.target.pos;
  if (Math.hypot(c.x - p.x, c.z - p.z) <= 4) {
    // 法螺・太鼓・鉦と下知の台詞を、到着した使番の報せで消さない。
    // 合図役待ちと遠い音の到着待ちも含め、同じ使番が報せを持って待つ。
    if (F.tedoQueuedSignal.kind || rt.t < (F.tedoSignalUntil || 0) ||
        rt.t < (F.tedoCallUntil || 0)) return;
    // 倒れたり矢に伏せたりしている間は、立ち直ってから報せを届ける。
    if (man.downed || man.rearWound || man.pinT > rt.army.time || man.stagger > 0) return;
    rt.say('使いの者', n.text, 3.5); F.runnerNews = null; F.runnerVoiceAt = rt.t + 8;
    // 報せの途中にも鬨やいななきを重ねず、次の下知は聞き終えてから。
    F.tedoCallUntil = rt.t + 3.5;
    if (!F.nanaoHeard && n.text.includes('七尾城')) { F.nanaoHeard = true; rt.banner('手取川の北の岸', '雨の夜、七尾落城の報せ'); }
    g.anchor ??= { x: 0, z: 0 };
    g.order = 'hold'; g.anchor.x = c.x; g.anchor.z = c.z;
  } else {
    g.dest ??= { x: 0, z: 0 };
    g.dest.x = p.x; g.dest.z = p.z;
  }
}

function shelterGeneral(g, general) {
  if (!general) return;
  const i = g.units.indexOf(general), mid = Math.floor(g.units.length / 2);
  if (i < 0) return;
  [g.units[i], g.units[mid]] = [g.units[mid], g.units[i]];
  g.leader = general;
  for (let k = 0; k < g.units.length; k++) {
    const u = g.units[k], p = g.slotPos(k, g.initial);
    u.slot = k; u.pos.x = p.x; u.pos.z = p.z;
  }
}

function height(x, z) {
  let h = 0.35 * Math.sin(x * 0.03 + 0.2) * Math.cos(z * 0.028) + 0.25 * Math.sin(z * 0.07 + x * 0.02);
  // 川原は低く、岸は砂礫州。整備された左右対称の連続堤防にしない。
  // 国土交通省「手取川『霞堤』が土木遺産に認定」：古くは洪水ごとに幾筋も流路が変わった。
  // https://www.hrr.mlit.go.jp/kanazawa/mb2_jigyo/river/dobokuisan/dobokuisan.html
  const bank = z - (2 + x * 0.1);
  // 浅瀬だけ水面が落ちると、川床が三角の板として露出する。
  // 川の芯は水面と同じ緩い勾配へそろえ、岸の起伏へ滑らかにつなぐ。
  // 深さを決める共通の掘り下げと浅瀬の持ち上げは、この後で適用する。
  const shore = Math.max(0, Math.min(1, (Math.abs(bank) - 18) / 8));
  h = (0.05 + x * 0.0006) * (1 - shore * shore * (3 - 2 * shore)) +
    h * shore * shore * (3 - 2 * shore);
  // 渡り口の高さと幅は保ち、その外側で州の位置・高さ・幅をずらす。
  const edge = Math.min(1, Math.max(0, (Math.abs(x - 2) - 14) / 36));
  const north = 27 + edge * (3 * Math.sin(x * 0.041) + 2 * Math.sin(x * 0.093));
  const south = 29 + edge * (4 * Math.sin(x * 0.033 + 1) + Math.sin(x * 0.081));
  h += (1.4 - edge * (0.4 + 0.3 * Math.sin(x * 0.057))) * Math.exp(-((bank + north) ** 2) / (32 + edge * 20));
  h += (1.4 - edge * (0.45 + 0.3 * Math.cos(x * 0.043))) * Math.exp(-((bank - south) ** 2) / (32 + edge * 30));
  // 古い流れ筋：中ほど0.75m掘り下げ、岸はなだらかに。
  { const d = distToPolyline(x, z, CHANNEL) / (CHANNEL_W * 1.7); if (d < 1) h -= 0.75 * (1 - d * d) ** 1.5; }
  // 川沿いの平野。白山を数百歩先の丘として置かない。
  return h;
}

// 手取川の参照表・北国出陣の将名。特定の陣名と上杉の各備の将は伝わらない。
// 南向きに退く織田、北から南へ追う上杉。秀吉は離陣の振り返りだけで本戦の人数に含めない。
const xz = (x, z) => { const q = uw(x, z); return [q.x, q.z]; };   // K458：上杉の備は 1.6倍の間へ
const JIN = [
  rosterPlan('川を背にした備え', 0, { x: 0, z: -66 }, 0, [
    ['shibata', '本陣', '柴田勝家', 8000, 0, -66, 'kari', 'kari', 0, { bind: 'shiba' }],
    ['niwa', '西の備え', '丹羽長秀', 5000, -30, -60, 'sujikai', 'sujikai', 0, { bind: 'others.0' }],
    ['maeda', '東の備え', '前田利家', 4000, 32, -62, 'maeda', 'maeda', 0, { bind: 'others.1' }],
    ['inaba', '西の渡河列', '稲葉良通・氏家直昌・安藤守就', 7000, -8, -80, 'oda', 'oda', 120, { w: 4, d: 64, facing: 0, host: false }],
    ['sassa', '東の渡河列', '佐々成政・不破光治・金森長近', 3000, 8, -110, 'oda', 'oda', 100, { w: 4, d: 56, facing: 0, host: false }],
    ['takigawa', '南岸の受け取り', '滝川一益', 3000, 34, 104, 'takigawa', 'takigawa', 0, { bind: 'honjin' }],
  ], '野戦の参照表・手取川。総勢三万を仮置き（四万とも）、各備の兵数と並びは補完'),
  rosterPlan('追撃の備え', 1, EHON, 0, [
    ['kenshin', '本陣', '上杉謙信', 2000, EHON.x, EHON.z, 'uesugi_bi', 'uesugi', 0, { bind: 'ehon' }],
    ['front', '先手', '上杉謙信の配下（名は不明）', 6000, ...xz(-6, -150), 'uesugi', 'uesugi', 180, { w: 40, d: 24, kind: 'spear', host: false, armor: 0x2a2a2a }],
    ['right', '東の脇備え', '上杉謙信の配下（名は不明）', 4000, ...xz(96, -160), 'uesugi', 'uesugi', 120, { w: 28, d: 22, kind: 'spear', host: false, armor: 0x2a2a2a }],
    ['second', '後備え', '上杉謙信の配下（名は不明）', 5000, ...xz(0, -190), 'uesugi', 'uesugi', 140, { w: 30, d: 28, kind: 'spear', host: false, armor: 0x2a2a2a }],
    ['left', '西の脇備え', '上杉謙信の配下（名は不明）', 3000, ...xz(-70, -180), 'uesugi', 'uesugi', 100, { w: 26, d: 22, kind: 'spear', host: false, armor: 0x2a2a2a }],
  ], '野戦の参照表・手取川。謙信直率八千・全軍二万とも。合戦の規模には異説'),
];
// この戦の松明には木の柄と巻いた燃料を付ける。形と材質は全ての火で共有する。
function riverTorches(W) {
  const addFire = W.addFire;
  const stemGeo = new THREE.CylinderGeometry(0.045, 0.065, 1, 5);
  // 火元を一塊の黒い角柱にしない。細い割木と結び縄を一つの形にまとめる。
  const parts = [], color = new THREE.Color();
  const tint = (geo, hex) => {
    color.setHex(hex);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([color.r, color.g, color.b], i);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); parts.push(geo);
  };
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI / 3, radius = i === 6 ? 0 : .065;
    const geo = new THREE.CylinderGeometry(.021, .03, .3 + (i % 3) * .025, 5, 2).toNonIndexed();
    geo.translate(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    tint(geo, i % 2 ? 0x69503a : 0x846346);
    const points = geo.attributes.position, colors = geo.attributes.color;
    color.setHex(0x30251d);
    for (let v = 0; v < points.count; v++) if (points.getY(v) > .1) colors.setXYZ(v, color.r, color.g, color.b);
  }
  for (const y of [-.1, -.035]) {
    const geo = new THREE.TorusGeometry(.087, .009, 3, 10).toNonIndexed();
    geo.rotateX(Math.PI / 2); geo.translate(0, y, 0); tint(geo, 0x9a8056);
  }
  const headGeo = mergeGeometries(parts); parts.forEach(geo => geo.dispose());
  const stemMat = new THREE.MeshLambertMaterial({ color: 0x493326 });
  const headMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  W.addFire = function (x, z, o = {}) {
    // 松明は小さな火口に収める。人の頭ほどの炎で笠や追手を隠さない。
    // 雨の川原一面を橙色にせず、松明と篝火の近くへ照りを収める。
    // 光の升と点光源は同じ半径を使う。持ち場の広さ・炎の目印は保つ。
    const f = addFire.call(this, x, z, {
      ...o, ...(o.torch ? { size: o.size || 0.42 } : {}),
      lightRadius: o.lightRadius ?? (o.torch ? 5 : 8),
    });
    // 脇の炎を火元へ重ねる。離れた三枚の札に見せず、大小の舌を一塊にする。
    // この戦で置く火だけ、組み立て時に既存の形の位置と幅を整える。
    for (const tongue of f.flame.children) {
      tongue.position.x *= 0.4; tongue.position.z *= 0.4;
      tongue.scale.x *= 0.8;
    }
    if (!o.torch) return f;
    // 11/22 K564 手取川：松明の柄と火口は一本ずつ二回描いていた（渡り口から見える三本で六回）→ 全部の松明を柄と火口の二つの束にまとめる（形・色・置き場は同じ）
    const h = o.h || 0.15, y0 = this.heightAt(x, z);
    let T = this._tedoTorchIM;
    if (!T) {
      T = this._tedoTorchIM = { stem: new THREE.InstancedMesh(stemGeo, stemMat, 48), head: new THREE.InstancedMesh(headGeo, headMat, 48) };
      for (const im of [T.stem, T.head]) { im.count = 0; im.frustumCulled = false; im.name = 'tedoTorch'; this.scene.add(im); }
    }
    if (T.stem.count >= 48) return f;
    const m4 = new THREE.Matrix4();
    m4.makeScale(1, h, 1).setPosition(x, y0 + h / 2, z); T.stem.setMatrixAt(T.stem.count++, m4); T.stem.instanceMatrix.needsUpdate = true;
    m4.makeTranslation(x, y0 + h, z); T.head.setMatrixAt(T.head.count++, m4); T.head.instanceMatrix.needsUpdate = true;
    return f;
  };
}

// 持ち場では、近くに見えている追手へ向き直る。遠い追手を探して回らせない。
function riverFacingHint(rt, C) {
  if (!rt.flags.dp?.on || !C?.at || C.isolatedT > 0 || C.breachT > 0) return false;
  // 南岸では上陸を先にし、着いてから実際の追手へ向き直らせる。
  if (C.at.z >= 0 && (rt.player.u.pos.z < BANK_Z ||
      rt.world.inWaterAt(rt.player.u.pos.x, rt.player.u.pos.z))) return false;
  // 遠い射手だけでは向き直らせず、持ち場と渡る味方の案内を残す。
  if (C.faceYaw == null || !(C.nearFoes > 0 || C.frontThreat)) return false;
  // 押す列が足りない間は、向き直りより味方と並ぶ下知を先にする。
  if (C.s.tedoPush && C.allies < 3) return false;
  const radius = C.postRadius || (C.s.tedoPush ? 9 : C.s.tedoLine ? 6 : 12);
  const yaw = rt.player.yaw + (rt.player.camYawOff || 0);
  return Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < radius &&
    Math.cos(yaw - (C.faceYaw ?? Math.PI)) < .35;
}

function riverTurnText(rt, C) {
  // 視点は横へ払った向きと逆へ回る。追手までの短い回り方を示す。
  const side = Math.sin((C.faceYaw ?? Math.PI) - rt.player.yaw - (rt.player.camYawOff || 0)) >= 0 ? '左' : '右';
  return document.documentElement.classList.contains('touch') ?
    `画面を${side}へなぞり、追手を見よ` : `手元の操作器を${side}へ動かし、追手を見よ`;
}

function riverGuardText(push = false, guarding = false) {
  const touch = document.documentElement.classList.contains('touch');
  // 携帯の近接には構えの釦がない。使える攻撃で追手を止める道を伝える。
  if (touch) return '近い追手へ向き、攻撃を長押しして離せ';
  // 既に構えている時は、切り替えの再操作ではなく列へ並ぶ下知を出す。
  if (guarding) return '構えたまま、味方と列をそろえよ';
  const control = SETTINGS.guardToggle ? '右クリックで構え' : '右ボタンを押し続け';
  return control + (push ? '、八秒守れ' : '、列を守れ');
}


// kaito_play_1211 の7・18：「待て」の札を行いの字へ（?k1211te=0 で前）
const K1211TE = typeof location === 'undefined' || !/[?&]k1211te=0(&|$)/.test(location.search);
// kaito_play_1211 の16・17「何もしないのに勝手に済む」：篝火への退きの六十秒・南岸の崩れの百秒の刻限は、本人が持ち場の近くに来ている時だけ（?k1211tw=0 で前）
const K1211TW = typeof location === 'undefined' || !/[?&]k1211tw=0(&|$)/.test(location.search);

function riverPushText(rt, C) {
  const touch = document.documentElement.classList.contains('touch');
  // 遠い射手だけの時は、届かない攻撃や構えを続けさせない。
  if (!C.meleeContact && !C.nearFoes && !C.melee)
    return (K1211TE ? '篝火で北を向き、追手を討て。深追いするな' : '篝火で北を向き、追手を待て。深追いするな');
  if (!C.nearPlayer) return touch ? (K1211TE ? '篝火で槍を構え、組と追手を倒せ' : '篝火で追手を待て。来たら組と倒せ') : (K1211TE ? '篝火で構え、追手を八秒止めよ' : '篝火で追手を待て。来たら八秒構えよ');
  if (!C.frontThreat) return '篝火を離れず、近い追手へ向き直れ';
  if (touch) return riverGuardText(true);
  // 切り替え式で構えている者へ、もう一度押して構えを解かせない。
  if (rt.player.guard) return `追手に向けて構え、あと${Math.max(0, Math.ceil(8 - (C.supportT || 0)))}秒守れ`;
  return riverGuardText(true);
}

function riverDangerText(rt) {
  // 渡った後に、共通の人数警告で北岸の旗へ呼び戻さない。
  return rt.flags.step === 3 ? '味方が減った。戦わず浅瀬を渡れ' :
    rt.flags.step === 4 ? '味方が減った。南岸の篝火で追手を止めよ' :
    '味方が減った。持ち場の篝火で列を守れ';
}

// 右上に目標①〜⑤（済んだ物に印）。両軍の今の兵の数の棒を上に常に出す。
//   一行の任務札（missionSingleLine）の作りは残し、目標の札を描く時だけ外す（雑賀・志賀と同じ）。言い替わる一行の札は隠す。
//   四十 m 内の見える敵には一人残らず赤い▼（共通の▼は近い数人だけ）。印は使い回し、毎コマ作らない。
function installTedoGoals(rt) {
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
html:root body #hud#hud#hud.tedo-goals:not(.photo) #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.tedo-goals #armybar .clock { visibility:hidden !important; }
/* 全戦の通し記録：瀕死の暗転が目標・人数・命と疲れを覆わないようにする。 */
html:root body #hud#hud#hud.tedo-goals :is(#armybar, #h-prog, #jk-prog, #jk-vit) { z-index:1; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.tedo-goals #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.tedo-goals #battle-notices #objectives:not(.expand) { display:none !important; }
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.tedo-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em) { display:none !important; }`;
  document.head.appendChild(style); hud.root.classList.add('tedo-goals');
  rt.dispose = function () {
    hud.progress = hudProgress;
    style.remove(); hud.root.classList.remove('tedo-goals');
    this.dispose = dispose; return dispose.call(this);
  };
}

// 雨夜の遠い頭上に▼だけ並べない。兵の胴が見え、姿を読める大きさの時に出す。
function tedoEnemySignVisible(rt, u) {
  return !rt.flags.ending && !u.noTarget && tedoPersonVisible(rt, u);
}
// 武将名も胴の見通しへ合わせる。余韻で退く将の名は、姿が見える間は残す。
function tedoPersonVisible(rt, u) {
  // 命が尽きてから倒れる印が付くまでの間も、空いた頭上へ札を残さない。
  // 攻撃対象にしない本陣の武将も、姿が見える間は名を示す。待機中の無名の追手は隠す。
  if (!u.alive || u.hp <= 0 || u.dying || u.gone || u.noTarget && !u.name) return false;
  // 親ごと姿を隠した時も、名札と▼だけを空中に残さない。
  if (!u.mesh?.parent) return false;
  for (let part = u.mesh; part; part = part.parent) if (part.visible === false) return false;
  if (u.group?.tedoFrom && !u.group.tedoActive || !sightScreenUnit(rt, u)) return false;
  const camera = rt.camera, p = u.pos, e = camera.matrixWorldInverse.elements;
  const depth = -(e[2] * p.x + e[6] * (p.y + 0.9) + e[10] * p.z + e[14]);
  if (depth <= 0 || (u.bodyHeight || 1.72) * VIEW.h * camera.projectionMatrix.elements[5] / (2 * depth) < 16) return false;
  return sightPoint(rt, p, 55, true, u.mounted ? 2 : 1.2);
}

const tedorigawa = {
  // 11/19 係（天王寺レベルの軍勢）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す＝筋書きの空きは前と同じ。携帯は今まで
  realCap: isTouch ? 250 : 250 + fujinRealN('tedorigawa'),
  resumeSteps: [[1, 'retreat'], [2, 'rearguard'], [3, 'cross'], [4, 'south']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  // 稲生と同じ一行・ピン一本。退き口なので謙信の討取りを任務にはしない。
  missionSingleLine: true,
  goalsAllRows: true,
  // 11/15 K340（act bot：振り切りの段で「味方の新手」が北岸の水際 (-20,-19)(-5,-13) に湧き、行き先の3m手前で二十秒立ち尽くした・5回）：
  //   手取川は破れて退く戦。退く柴田勢に新手は来ない（金ヶ崎の殿と同じく、退くほど味方が減って見える）。味方の新手（depth_reserve）は出さない
  reserveNoAlly: () => true,
  // 共通の後詰も川の中へ現れて岸まで飛ぶことがある。退く戦ではこちらも出さない。
  noReserve: true,
  goalSignOnly: true, // 行き先と下知は一つの札へ。大きい矢印でその文字を覆わない。
  hideMissionDots: true,
  hideGuideSteps: true,
  enemyTriangleSigns: true,
  // 印は共通の赤い▼一本。専用の補助印を重ねず、体の見通しをカメラから確かめる。
  keepBattleSigns: true,
  enemySignVisible: tedoEnemySignVisible,
  nameTagVisible: tedoPersonVisible,
  nearbyAllySignLimit: 0,
  noLeaderFollow: true, // 11/4：印は一つだけ（AL・BH6）。行き先のピンに青い▼を重ねない
  noDodgeCard: true,
  noPlayerFoot: true,
  quietMiss: true,
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  missionTimeText: () => '',
  bannerAllowed: (rt) => rt.over || !!rt.flags.ending,
  // 殿を果たしても織田の勝ちではない。終幕と戦後の札も退き口の結末にそろえる。
  winWord: '手取川を渡り、生還',
  victoryCaption: '上杉が手取川を制した。柴田勢は南へ退いた',
  // 11/4：どこで何をするかを書く（AR1。「ここ」「待て」にしない）
  missions: ['水島の柴田勝家の旗へ集まれ', '渡り口の北の篝火へ退け', '北岸の篝火で謙信の追手を止めよ', '二本の旗の間の浅瀬を渡れ', '南岸の篝火で渡る味方を守れ', '北岸の篝火で上杉の足軽を討て', '渡り口の北の篝火へ退け'],
  // ①〜⑤は初めから全部並べ、果たした物に印。追手と渡河の流れで進み、目標ごとの時切れの ✕ は付けない。
  goals5(rt) {
    const F = rt.flags, won = () => rt.tracker?.main === true;
    return [
      // 12/12 物差し問1（t68）：物見と荷駄の段（tedorigawa/nanao.js）の間も右上が「集まれ」のままで、札と行き先が食い違った→物見の行を足し、集まれは物見が始まった時に済へ（?k1212tg=0 で前）
      ...(TD_GOAL_LOOK ? [
        ...(TD_GOAL_FOLD ? [] : [{ kind: 'stage', k: 0, text: TEDO_GOALS[0], check: () => won() || (F.step || 0) >= 1 || !!F.paceNanao }]),
        { kind: 'stage', k: 0.5, text: '北の塚で敵を見よ。陣の荷を焼き、渡り口へ退け', check: () => won() || (F.step || 0) >= 1 || !!F.nanaoDone },
      ] : [{ kind: 'stage', k: 0, text: TEDO_GOALS[0], check: () => won() || (F.step || 0) >= 1 }]),
      { kind: 'stage', k: 1, text: TEDO_GOALS[1], check: () => won() || (F.step || 0) >= 3 && !F.failedHold, fail: () => !!F.failedHold },
      ...(TD_GOAL_FOLD ? [
        { kind: 'stage', k: 3, text: '浅瀬を渡り、南岸の篝火で渡る味方を守れ', check: () => won() || !!F.paceFurikiru },
      ] : [
        { kind: 'stage', k: 2, text: TEDO_GOALS[2], check: () => won() || (F.step || 0) >= 4 },
        { kind: 'stage', k: 3, text: TEDO_GOALS[3], check: () => won() || !!F.paceFurikiru },
      ]),
      { kind: 'stage', k: 4, text: TEDO_GOALS[4], check: won },
    ];
  },
  missionOf(rt) {
    const F = rt.flags;
    if (F.step === 0 && F.shibaU && Math.hypot(rt.player.u.pos.x - F.shibaU.pos.x, rt.player.u.pos.z - F.shibaU.pos.z) < 8) return 6;
    if (F.step === 1 && Math.hypot(rt.player.u.pos.x - RG.x, rt.player.u.pos.z - RG.z) < 7) return 2;
    if (F.step === 3 && Math.hypot(rt.player.u.pos.x - SOUTH.x, rt.player.u.pos.z - SOUTH.z) < 8 && !rt.world.inWaterAt(rt.player.u.pos.x, rt.player.u.pos.z)) return 4;
    return F.step === 2 && this.missionSignTarget(rt) ? 5 : Math.min(F.step || 0, 4);
  },
  missionHeading(rt) {
    const marker = tedoPaceMarker(rt);
    if (marker) {
      const id = marker.id.startsWith('nanao') || marker.id === 'furikiru' ? 'main' :
        marker.id === 'konzatsuW' ? 'konzatsu' : marker.id === 'konzatsuR' ? 'konzatsu2' : 'konzatsu3';
      const objective = rt.objectives.find((o) => o.id === id && !o.state);
      if (objective) return objective.text;
    }
    return rt.flags.paceFurikiru ? TEDO_GOALS[4] : this.missions[this.missionOf(rt)];
  },
  // 11/4：頭上の札は「篝火」の火の字で「印へ進め」にならないよう、段ごとの行いで書く（AR1）。
  goalTargetOverride(rt) {
    // 退き口への到着後、終幕を待つ間に南岸の持ち場へ呼び戻さない。
    if (rt.flags.furikiruDone) return tedoRegroupTarget(rt);
    const marker = tedoPaceMarker(rt);
    if (marker) {
      const at = marker.pos();
      return { x: at.x, z: at.z, label: typeof marker.label === 'function' ? marker.label() : marker.label,
        action: this.missionHeading(rt) };
    }
    if (rt.flags.paceFurikiru && !rt.flags.furikiruDone) {
      return rt.flags.paceFurikiru.target;
    }
    const d = rt.def, own = d.goalTargetOverride;
    d.goalTargetOverride = null;
    try {
      const t = goalTarget(rt);
      if (t && !t.unit) t.action = TEDO_ACTIONS[d.missionOf(rt)] || t.action;
      return t;
    } finally { d.goalTargetOverride = own; }
  },
  // 地図と戦場の大将印だけに使う。無敵の本陣へ討取りのピンを向けない。
  commanderSignTarget(rt) {
    const u = rt.flags.ehon?.general;
    return !rt.over && !rt.flags.ending && u?.alive && u.hp > 0 && !u.gone && !u.dying && !u.fleeing && !u.woundOut ? u : null;
  },
  missionSignTarget(rt) {
    const F = rt.flags, C = F.dp?.cur;
    if (rt.over || F.ending || !F.dp?.on || !C?.s.tedoPush || F.playerHelp) return null;
    // 殿の列を離れて追わせない。持ち場に来た追手だけから最寄りを選ぶ。
    let nearest = null, best = Infinity;
    const p = rt.player.u.pos;
    for (const g of C.groups) {
      if (g.routed || g.tedoBow) continue;
      for (const u of g.units) {
        // 倒れる印の更新前でも、命が尽きた追手へ任務の印を残さない。
        if (!u.alive || u.hp <= 0 || u.gone || u.dying || u.fleeing || u.woundOut || u.rearWound || u.downed || u.dragging || u.noTarget || u.isStruct || u.team === rt.player.u.team ||
            Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) >= C.botRadius) continue;
        const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
        // 11/28 クラウド手取川（act bot 602〜612秒・5回）：南岸の段の印が川の深み（歩けない所）に立つ上杉の騎馬に付き、本人が寄れなかった。
        //   歩けない所に立つ追手は印の先にしない（岸へ上がれば、また最寄りに入る）
        if (d < best && !rt.world.inWaterAt(u.pos.x, u.pos.z) && rt.world.walkable?.(u.pos.x, u.pos.z) !== false) { nearest = u; best = d; }
      }
    }
    return nearest;
  },
  missionPin(rt) {
    const F = rt.flags, C = F.dp?.cur;
    if (F.furikiruDone) return tedoRegroupTarget(rt);
    if (rt.over || F.ending || !rt.player.u.alive) return null;
    const marker = tedoPaceMarker(rt);
    if (marker) {
      const at = marker.pos(), q = F.tedoPacePin || (F.tedoPacePin = {});
      q.x = at.x; q.z = at.z;
      // 退き口の旗は九歩以内で到着。実物の案内がある通常経路でも判定とそろえる。
      q.r = q.hide = marker.id === 'furikiru' ? 9 : 2; q.enemy = !!marker.red;
      return q;
    }
    const q = F.tedoPin || (F.tedoPin = { x: 0, z: 0, r: 7, hide: 7 });
    const u = this.missionSignTarget(rt), p = rt.player.u.pos;
    const at = F.paceFurikiru ? F.paceFurikiru.target : F.step === 3 ? crossingTarget(rt) : F.dp?.on && C?.at ? C.at :
      F.step === 0 ? F.shibaU?.pos : F.step === 1 ? RG : SOUTH;
    if (!at) return null;
    const hold = F.step !== 3 && !F.paceFurikiru;
    // 持ち場の範囲を画面上の太い破線の輪で囲まない（10/28 白い太線が川原を横切って見えた）。行き先は小旗と足元の印で示す。
    q.unit = u; q.enemy = !!u; q.defend = false;
    q.waiting = hold && !u; q.always = hold && !u; q.silent = true;
    q.x = u ? u.pos.x : at.x; q.z = u ? u.pos.z : at.z;
    // 南岸の持ち場は、岸へ上がって初めて着いた扱い（川原の手前で「着いた」と見せて守りを数えない食い違いをなくす。bot 11/4）。
    const offBank = C?.s.tedoWaitCross && (p.z < BANK_Z || rt.world.inWaterAt(p.x, p.z));
    // 到着の印は実際の守備範囲へ合わせる。自動操作が寄る狭い範囲で、列の端から火の中心へ呼び戻さない。
    q.r = q.hide = u ? 2 : F.paceFurikiru ? 9 : F.dp?.on && C ? offBank ? 2 : C.postRadius : F.step === 3 ? .75 : F.step === 0 ? 8 : 7;
    q.arrived = !u && hold && !offBank && Math.hypot(p.x - at.x, p.z - at.z) < q.r;
    // K473（12/05 kaito2 毎時二・act bot 91秒の北岸の篝火・552秒の南岸の持ち場で「着いても何も起きない」）：持ち場に着いたら
    //   持ち場のピンを外し、二十五m 内に寄せる上杉がいれば▼をその者へ（守りの数えはそのまま）。誰もいなければピンを消して待たせる。
    //   持ち場の半径の一・五倍より離れたら、ピンを持ち場へ戻す（輪の縁でピンが点いたり消えたりしない）
    const atKey = Math.round(at.x) + ':' + Math.round(at.z);
    if (q.arrived) F.tedoArrAt = atKey;
    if (!u && hold && !offBank && F.tedoArrAt === atKey && Math.hypot(p.x - at.x, p.z - at.z) < (K6KAWA ? q.r + 3 : q.r * 1.5)) {
      let near = null, best = 625;
      for (const e of rt.army.units) {
        if (!e.alive || e.team === rt.player.u.team || e.fleeing || e.downed || e.isStruct || e.noTarget || rt.world.inWaterAt(e.pos.x, e.pos.z)) continue;
        const d = (e.pos.x - at.x) ** 2 + (e.pos.z - at.z) ** 2;
        if (d < best) { best = d; near = e; }
      }
      if (!near) return null;
      const w = F.tedoArrPin || (F.tedoArrPin = { r: 2, hide: 2, silent: true });
      w.unit = near; w.enemy = true; w.x = near.pos.x; w.z = near.pos.z;
      return w;
    }
    return u &&rt.player.inRange && rt.player.rangeCueTarget === u ? null : q;
  },
  introTaskFirst: true,
  // 布陣図でも北岸の織田勢と南の退き口を隔てる川を示す。戦場と同じ流路を使う。
  // 12/05 クラウド手取川の持ち主（1000秒の地図の写真）：流路は地形の外（x ±240）まで延びるので、地図の川の線が地形の四角の外へ突き出ていた。地形の端（world_common の HALF ±180）で切る。
  introMapLines: [{ kind: 'river', pts: TD_K === 1 ? [[-180, -16], [-120, -10], [0, 2], [120, 14], [180, 20]] : [[-TD_HALF, -21], [-120, -10], [0, 2], [120, 14], [TD_HALF, 25]] }],   // 12/09 K834：広げた時は広げた端で切る
  introMapPlaces: [{ x: -45, z: -3, name: '手取川' }],
  introBriefOnly: true, // 出陣の札は年月日・戦名・両軍の数・短い下知だけにする。
  introPeopleFolded: true, // 退き方を先に読み、人物の説明は開いて最後まで読めるようにする。
  // 11/8 critic60 五4：人物の欄に帰ってしまう秀吉が載り、大将の柴田が載らなかった。この戦の二人だけに
  introPeople: [{ id: '柴田勝家', name: '柴田勝家', note: '北国の大将。雨の夜、手取川を背に退く' }, { id: '上杉謙信', name: '上杉謙信', note: '七尾を落とし、南へ追って来る' }],
  introSides: { a: '織田 約三万', b: '上杉 約二万' },
  compactIntro: true,
  contextualCoach: true, // 追手が遠い間は突きの稽古を休め、集合・持ち場・渡河の下知を読ませる。
  pauseTurnPractice: false, // 携帯の見回し待ちで使番・追手・退く下知の時計を止めない。
  dodgeTurnDuration: 3, // 大きな指の案内は短くし、持ち場と退き道を再び見せる。
  // 謙信は本隊から追撃を命じる。主人公を追い回す将ではなく、退路を読んだ指揮官として示す。
  introText: () => '七尾城は落ちた。上杉謙信は撤退を見抜き、雨の中で追手を送る。' +
    '背後は増水した手取川。篝火で追手を止め、合図で浅瀬を渡れ。',
  keepTaskLabel: true, // 近い敵一人への案内で、持ち場を守る・川を渡る下知を消さない。
  keepFlagTravelTask: true, // 歩数で「追手へ構えよ」「列を保て」を置き換えない。
  keepFlagArrivalTask: true,
  hideArrivedDestination: true, // 持ち場に入ったら中心へ戻す矢印を畳み、追手を見る。
  keepWoundTaskLabel: true, // 軽傷でも今の火と渡河の下知を残す。深手の退く下知はこの戦で切り替える。
  recoveryTaskLabel: riverRecoveryText,
  missionDangerText: riverDangerText,
  missionDangerSpeech: riverDangerText,
  woundRetreatNeeded(rt) {
    // 渡河中は浅瀬の下知を優先する。止血後に残る足・腕の傷だけで
    // 共通の退避先へ戻さず、深手の目安はこの戦の渡河判定とそろえる。
    const u = rt.player.u;
    return rt.flags.step !== 3 && (rt.flags.step === 2 ? needsNorthRetreat(rt) : needsWoundedRetreat(u));
  },
  keepGuardTaskLabel: true, // 接敵しても、一人へ近づく案内で殿の下知を置き換えない。
  keepCombatTask: true, // 構えている間も、守る進み具合を読めるようにする。
  keepCombatTaskDetail: false, // 任務の一行に操作や残り秒数を重ねない。
  hideEdgeGoalDistance: true, // 火の中心への直線歩数を、持ち場へ着いた後の下知に重ねない。
  guidanceDistanceFirst: true,
  distanceText(rt, distance) {
    if (rt.flags.furikiruDone) return '';
    const marker = rt.missionGuide?.marker;
    if (!marker) return '';
    const pace = tedoPaceMarker(rt);
    if (pace) {
      const name = typeof pace.label === 'function' ? pace.label() : pace.label;
      return `${name} ${Math.max(1, Math.ceil(distance))}m`;
    }
    // 働きを数える持ち場の端までを示す。中心まで歩き直させない。
    const remaining = distance - (marker.guideRadius || 8);
    const F = rt.flags;
    const place = F.step === 0 ? '柴田勝家の旗' : F.step === 1 ? '北岸の篝火' :
      F.step === 3 ? F.crossViaBank && F.crossGuideAt.x === rt.player.u.pos.x ? (F.crossRecoverSouth ? '南岸の道' : '北岸の道') :
        F.crossViaBank || F.crossEntering ? '浅瀬の入口' : '南岸の篝火' :
        F.step === 4 ? '南岸の篝火' : '北岸の篝火';
    return remaining < 0 ? '' : `${place} ${Math.max(1, Math.ceil(remaining))}m`;
  },
  routeGuidePriority(rt) {
    const F = rt.flags;
    // 南岸では軽い出血のうちから手当てへ案内する。深手になるまで任務で隠さない。
    if (!F.ending && F.step === 4 && tedorigawa.treatmentGuideNeeded(rt)) return false;
    // 開幕の集合から火へ着いた後まで下知を優先する。共通の退避先を探すと、
    // 槍列の脇を往復させ、振り向く案内で任務と持ち場の印まで隠してしまう。
    // 包囲・深手ならこの戦の判定が浅瀬へ退かせる。矢の落下範囲の警告は共通側で残る。
    return F.ending || F.step === 0 || F.step === 1 || F.step === 3 || !!F.dp?.on;
  },
  guideMarker(rt) {
    const F = rt.flags;
    if (F.furikiruDone) return tedoRegroupTarget(rt) && F.ending ? 'regroup' : null;
    if (!rt.player.u.alive || F.ending) return null;
    const pace = tedoPaceMarker(rt);
    if (pace) return pace.id;
    if (F.shallowMarked) return 'shallow';
    if (F.dp?.on) {
      // 到着後は火へ進ませず、追手を見る場所を空ける。離れたら同じ印へ戻す。
      const C = F.dp.cur, m = rt.markers.find((mark) => mark.id === 'dp');
      if (C?.at && m?.hideNear && Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < m.hideNear) return null;
      return 'dp';
    }
    return F.step === 1 ? 'ford' : F.step === 3 ? 'crossing' : F.step === 4 ? 'south' : 'shiba';
  },
  taskText(rt, text) {
    const F = rt.flags, C = F.dp?.cur;
    if (F.ending) return text;
    // 集合済みなら、同じ旗へ歩かせず次の下知を聞かせる。
    if (F.step === 0 && text === rt.objectives.find((o) => o.id === 'main' && !o.state)?.text &&
        Math.hypot(rt.player.u.pos.x - F.shibaU.pos.x, rt.player.u.pos.z - F.shibaU.pos.z) < 8)
      return '旗のそばで、退く下知を聞け';
    // 渡り道は札も印も同じ位置から読む。対岸への直進で深みへ入らせない。
    if (F.step === 3 && text === rt.objectives.find((o) => o.id === 'main' && !o.state)?.text) {
      crossingTarget(rt);
      return crossingRoute(rt);
    }
    // 任務札の文と照合し、終わった段や別の手ほどきには下知を重ねない。
    if (text === rt.objectives.find((o) => o.id === 'dp' && !o.state)?.text) {
      // 南岸の守りでも、流されて川へ戻ったら上陸を先にする。
      if (F.dp?.on && C?.s.tedoWaitCross &&
          (rt.player.u.pos.z < BANK_Z || rt.world.inWaterAt(rt.player.u.pos.x, rt.player.u.pos.z)))
        return '川から上がり、南岸の篝火へ戻れ';
      // 列が危ない時は、普段の待機や槍の案内より立て直しを先に伝える。
      if (F.dp?.on && C?.isolatedT > 0) return '囲まれるぞ！　槍を向けたまま味方へ下がれ';
      if (F.dp?.on && C?.breachT > 0) return '追手が列を割る！　味方と押し返せ';
      // 持ち場を離れた時は、遠い追手へ向かせず今の火へ戻す。
      if (F.dp?.on && C?.at &&
          Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) >= C.postRadius)
        return C.s.tedoPush ? '味方と前の篝火へ進め' : '持ち場の篝火へ戻れ。深追いするな';
      if (rt.flags.dp?.on && C?.s.tedoPush && C.allies < 3 &&
          !(C.isolatedT > 0) && !(C.breachT > 0) &&
          Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < 9)
        return '篝火のそばで味方と並べ';
      if (riverFacingHint(rt, C)) return riverTurnText(rt, C);
      // 北岸の防戦でも、目前の槍には待機より身を守る下知を先に出す。
      if (F.dp?.on && C && !C.s.tedoPush && C.frontThreat && !rt.player.guard)
        return riverGuardText();
      // 押し返した後は、古い攻撃の下知を残さず列を守る役目へ替える。
      if (F.dp?.on && C?.s.tedoPush && F.playerHelp &&
          Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < 9) {
        if (F.pushTime < 8) return '追手を討った。組と篝火を守れ';
        return C.waveIdx < C.waves.length ? '篝火で組と次の追手に備えよ' :
          !tedoHeld(C, F) ? '組と近い追手を止めよ。深追いするな' :
          '追手を討った。組と篝火を守れ';
      }
      // 逆襲は今の追手と働きに合わせる。待つ下知で構える案内を隠さない。
      if (rt.flags.dp?.on && C?.s.tedoPush && !rt.flags.playerHelp &&
          !(C.isolatedT > 0) && !(C.breachT > 0) &&
          Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < 9)
        return riverPushText(rt, C);
      if (F.dp?.on && C?.at && C.at.z < 0 && !C.nearPlayer &&
          !(C.isolatedT > 0) && !(C.breachT > 0) &&
          Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < C.postRadius) {
        // 押し返す操作の案内を先にし、待つ間は本隊の渡河と次の役目を伝える。
        if (C.waveIdx < C.waves.length) return '次の追手が来る。篝火で北を向け';
        if (tedoWithdrawing(C, F)) return '追手が離れた。列をそろえて退け';
        if (!tedoHeld(C, F)) return '篝火で北を向き、味方と追手を止めよ';
        if (C.s.tedoLine) return C.s.tedoLastLine ?
          '篝火で組の列を保て。「渡れ」の合図で浅瀬へ' : '篝火で組の列を保て。合図で次の篝火へ下がれ';
        if (F.mainCross < 35) return '本隊が渡り始めた。篝火で北を向き、追手に備えよ';
        if (F.mainCross < 100) return '篝火で北を向き、川を渡る本隊を守れ';
        return (K1211TE ? '本隊は渡った。篝火で列を保ち、近い追手を討て' : '本隊は渡った。篝火で列を保ち、合図で退け');
      }
      // 南岸でも目前の追手には操作を伝える。渡る人数は補足に残す。
      // 上陸と持ち場への移動は上で先に案内し、川の中で構えさせない。
      if (F.dp?.on && C?.s.tedoWaitCross) {
        if (C.frontThreat && !rt.player.guard) return riverGuardText();
        if (F.mainCross >= 100 && !F.crossRemaining)
          return F.crossStranded > 0 ? '動ける者は渡った。南岸の篝火で追手を止めよ' :
            '味方は渡った。南岸の篝火で追手を止めよ';
        return text;
      }
      if (F.dp?.on && C?.s.tedoMain && F.mainCross >= 100)
        return C.frontThreat && !rt.player.guard ? riverGuardText() :
          '本隊は渡った。殿の退き道を守れ';
      // 着いた後は「下がれ」を続けず、働きを数える輪の中で守らせる。
      if (rt.flags.dp?.on && C?.s.tedoLine &&
          Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < C.postRadius)
        return '篝火のそばで、追手へ槍を向けよ';
    }
    if (F.dp?.on && C?.s?.tedoPush && !F.playerHelp &&
        text === '組と前の火へ。近い追手を倒すか、構えて止めよ')
      return Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < 9 ?
        C.allies < 3 ? '篝火で味方三人と列をそろえよ' :
          riverPushText(rt, C) : '味方と前の篝火へ進め';
    return text;
  },
  taskDetail(rt, _title, progress) {
    const F = rt.flags, C = F.dp?.cur;
    if (F.step === 3) {
      // 11/6 BT：渡る刻限は無い（十二3）。注意だけを出す。
      const hint = rt.player.u.wounds?.bleed > 0.0001 ? '血が出ている。戦わず南岸へ急げ' :
        F.crossInFord ? '左右は深い。浅瀬を外れるな' :
          F.failedHold ? '殿は支えきれぬ。戦わず南岸へ退け' : '追手と戦わず、南岸の篝火へ';
      return hint;
    }
    if (!F.dp?.on || !C) return progress;
    if (C.isolatedT > 0) return `味方の列へ戻れ。あと${Math.max(1, Math.ceil(ISOLATION_LIMIT - C.isolatedT))}秒で渡る下知`;
    if (C.breachT > 0) return `組と押し返せ。あと${Math.max(1, Math.ceil(BREACH_LIMIT - C.breachT))}秒で列が崩れる`;
    // 構えて支えている間は、既に守った秒数を札にも反映する。
    // 列を離れた時は元の呼び戻しを残し、守る条件そのものは変えない。
    if (C.s.tedoPush && !F.playerHelp && C.allies >= 3 && C.frontThreat && rt.player.guard &&
        Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < C.postRadius &&
        !riverFacingHint(rt, C)) {
      const remaining = Math.max(0, Math.ceil(8 - (C.supportT || 0)));
      const left = Math.max(0, Math.ceil(C.s.max - (rt.t - C.t0)));
      const detail = `組と構え、あと${remaining}秒守れ`;
      return left <= 30 ? `${detail}。刻限まで${left}秒` : detail;
    }
    // 向き直り・構えの下知は本文に残し、補足で渡る列の様子を伝える。
    // 川の中や持ち場の外では、元の上陸・呼び戻しを優先する。
    if (Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < C.postRadius &&
        (!C.s.tedoWaitCross || rt.player.u.pos.z >= BANK_Z &&
          !rt.world.inWaterAt(rt.player.u.pos.x, rt.player.u.pos.z)) &&
        (riverFacingHint(rt, C) || C.frontThreat && !rt.player.guard)) {
      const crossing = F.mainCross < 100 ? `本隊の渡河 ${Math.floor(F.mainCross / 10)}割` :
        C.s.tedoWaitCross && F.crossRemaining > 0 ? `渡る味方はあと${F.crossRemaining}人` :
          '味方の退き道を守れ。合図で退くぞ';
      const left = Math.max(0, Math.ceil(C.s.max - (rt.t - C.t0)));
      return left <= 30 ? `${crossing}。刻限まで${left}秒` : crossing;
    }
    // 上段は行うこと、下段は渡る本隊の様子。同じ下知を二度重ねない。
    if (progress === '本隊が渡り始めた。組と火を守れ') return '本隊が渡り始めた';
    if (progress === '本隊は川の中。組と火を守れ') return '本隊は川の中';
    if (progress === '本隊の後続が渡る。組と火を守れ') return '本隊の後続が渡る';
    if (progress === '本隊は渡った。下知まで列を保て') return '本隊は渡った。殿の退き道を守れ';
    return progress;
  },
  // 救助と渡り口の混雑では物見だけが来る。後の追手や後備えを先に起こして重ねない。
  wakeOK: (rt) => rt.flags.step >= 1 && rt.t >= 30 && (!rt.flags.paceKonzatsu || rt.flags.konzatsuDone),
  botOrders: true, // 殿の持ち場・退避・渡河を、遊び手の突進で上書きしない
  armySignals: false, // 札の文から合図を重ねず、この戦の下知ごとに発信元から一度鳴らす。
  frontlineDensity: {
    // 寄せる順と行き先はこの戦の下知で決める。接敵を増やす共通処理が、
    // 待機中の後続や押し返された列まで本人へ呼び、退き道を埋めないようにする。
    gap: false,
    canSend: (_rt, g) => !g.tedoFrom || g.tedoActive && !g.tedoRelieved,
  },
  jinkei: JIN,
  lethal: { max: 3, firstAt: 150, gap: 60 },   // 命懸けの戦場（docs/lethal_howto.md）。実在の将は筋書きのまま
  noAllyReports: true, // 遠い武将の独り言を使番に読み直させない。下知はこの戦の使いが届ける。
  noTaisho: true, // 本人と護衛はこの戦で置く。謙信の討取りで決着させない。
  teamSignsOnly: true, // 丸と三角で両軍を示す。屈む兵や騎馬を立った足軽の線で覆わない。
  noUnitContrast: true, // 自分も足元の印で見分ける。体とずれる白い人型を重ねない。
  nearbyEnemySignRange: 24, // 遠い追手の刀印を味方の槍列へ重ねず、近づいた敵だけ示す。
  compactPlayerSign: true, // 本人は小さな足元の輪とひし形で見分ける。
  playerSignScale: 0.3, // 雨夜の足元を白い輪で覆わず、本人を見分ける印だけ残す。
  playerSignMinScale: 0.3, // 小さい下限も指定し、共通の下限で元の大きさへ戻されないようにする。
  playerSignBodyScale: 0, // 足元の小輪を残し、具足に白い人型の絵を重ねない。
  compactDestinationArea: true, // 持ち場の円が画面を覆う時は省く。到着の判定と旗は残す。
  compactHoldGuide: true, // 待機中も持ち場全体を大輪で囲まず、地面の小旗で待つ場所を示す。
  compactDestinationSign: true, // 火へ退く印を小さくし、追手の姿を空ける。
  compactRetreatSign: true,
  compactDodgeGuide: true, // 矢を避ける輪も小さくし、殿の持ち場の大きさと混同させない。
  singleRetreatArrow: true, // 渡り口や回避先までの点線を、一本の短い矢印にまとめる。
  keepTaskWithDodge: true,
  keepTaskWithGuard: true, // 回避札と構えの札が同時に出ても、殿の下知を選ぶ。
  keepTaskWithRain: true, // 矢をよけた後の持ち場・渡河の下知も一行残す。
  dodgeActionHalfWidth: 116, // 短い操作文に合わせ、携帯の左下を覆う札を狭める。
  dodgeActionText: '長押しで よける',
  // 回避先へ動く下知と、その後に持ち場へ戻る下知を一文で混ぜない。
  escapePlaceLabel: (rt, rain, side) => rt.flags.step === 3 ? `${side}へよけ、南岸へ` :
    rain ? `${side}へ動き、矢をよけよ` : `${side}の味方へよけよ`,
  keepDodgeGuideLabel: true, // 画面外でも「旗まで何歩」だけにせず、矢をよける理由を残す。
  dodgeMoveCaption: (rt, side, rain) => rt.flags.step === 3 ? `${side}へなぞり、浅瀬へ` :
    rain ? `${side}へなぞり、矢をよけよ` : `${side}へなぞり、味方の列へ`,
  rainDodgeGuideLabel: (rt, arrived) => rt.flags.step === 3 ? '矢をよけ、浅瀬を進め' :
    arrived ? rt.flags.step === 0 ? '矢をよけたら、柴田の旗へ' : '矢をよけたら、持ち場の篝火へ' : '矢が来る。印の方へ動け',
  dodgeGuideLabel(rt, arrived) {
    if (rt.flags.step !== 3) return arrived ? '追手に向けて構え、列を守れ' : '味方の列へ下がれ';
    crossingTarget(rt);
    return crossingRoute(rt);
  },
  dodgePointAllowed: (rt, point) => rt.world.waterDepthAt(point.x, point.z) <= DEEP_LIMIT,
  keepRetreatReason: true,
  keepRetreatGestureReason: true, // なぞる向きは補足に残し、上段の渡河・退避の下知を消さない。
  keepWoundRetreatReason: true, // 出血時にも理由と火への下知を残し、「この旗」だけに替えない。
  retreatGuideLabel(rt) {
    if (rt.flags.step !== 3) return '味方と篝火のそばへ下がれ';
    crossingTarget(rt);
    return crossingRoute(rt);
  },
  retreatDestinationLabel(rt) {
    if (rt.flags.step !== 3) return '持ち場の篝火へ';
    crossingTarget(rt);
    return rt.flags.crossViaBank || rt.flags.crossEntering ? '二本の旗の間へ' : '浅瀬を通って南岸へ';
  },
  treatmentGuideNeeded(rt) {
    // 渡河中に手当ての場所を探すと、浅瀬から外れる。岸に着いてから案内する。
    const p = rt.player;
    return rt.flags.step !== 3 && p.treatmentLeft > 0 &&
      (p.u.wounds?.bleed > 0.0001 || p.u.hp < p.u.maxHp * .6);
  },
  treatmentMoveCaption: '丸から印へ なぞって下がる',
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.mounted) return '馬を降りて手当て';
    if (p.treating) return '手当てを押し続けよ';
    if (p.treatmentReady) return '「手当て」を三秒長押し';
    if (!cue?.valid) return '味方の後ろへ下がれ';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
      return '手当ての印へ下がれ';
    if (p.treatmentNext > rt.t) return `次の手当てまであと${Math.ceil(p.treatmentNext - rt.t)}秒`;
    return '足を止め、手当てを待て';
  },
  singleDestinationArrow: true, // 同じ火へ向かう道筋と矢印を重ねない。
  noTravelArrow: true, // 通し確認で残っていた足元の矢印を消し、行き先の印にそろえる。
  subtleTargetFrames: true,
  namedGuideMarkers: true,
  travelGuideLabel(rt) {
    if (rt.flags.paceFurikiru) return '南の退き口の旗へ';
    return rt.flags.step === 0 ? '柴田勝家の旗へ' : rt.flags.step === 1 || rt.flags.step === 2 ? '北岸の篝火へ' :
      rt.flags.step === 3 ? '幟の間から南岸の篝火へ' : '南岸の篝火へ';
  },
  rearThreatFrame: true,
  enemyCornerGuide: true, // 敵の胴を太い箱で覆わず、細い四隅で攻防を見せる。
  groundCombatMarkers: true, // 足元の大きな金の輪を、小さな地面の印へ替える。
  compactCombatGuides: true, // 相手への向きも小さな矢印にし、槍先を隠さない。
  groundLockRing: true, // 川原の起伏へ狙いの輪を沿わせる。
  pauseRetry: true, // 重傷後にやり直しを選ぶ間、残る殿の戦況を進めない。
  edgeBehindWaymarks: true, // 背後の渡り口の札は端へ寄せ、本人と追手の姿を空ける。
  playerTaken: 0.8,   // 11/14 クラウド：act bot が渡河の段で上杉の連絡役の備え・二の手の侍に囲まれ 285 秒に倒れた（侍の一太刀 26）。受ける傷を八割に
  reserveCombatCues: true, // 行き先の札は、気力や間合いの字も避ける。
  avoidWaymarkThreats: true, // 追手の予告札も、行き先の旗と振り向く案内を避ける。
  standardClothScale: 0.72, // 持ち場へ寄っても、隊旗の布で追手の顔と槍先を隠さない。
  groundStandards: true, // 走る旗持ちの体に竿を傾けず、川原へ根元を合わせる。
  nearSpearFade: false, // 八歩以内の槍をまとめて縮めず、視線を塞ぐ柄だけ既存の判定で避ける。
  nearLongWeaponRadius: 10, // 後列から視点へ差し込む長柄と旗竿も、描く間だけ避ける。
  nearGroundSpearRadius: 12, // 落ち槍の持ち手が離れていても、目前へ届く長柄を拾う。
  nearGroundSpearClearance: 3, // 視線より下で退き道を横切る落ち槍も、描く間だけ避ける。
  nearHoroRadius: 5.5,
  nearCourierHoroHide: false, // 使番の一体の母衣から布だけを消さず、竹籠と布をそろえて残す。
  nearHoroWhole: true, // 目の前の母衣は布と籠をまとめて避け、体と当たりは保つ。
  nearHoroMergedFadeRadius: 3.8, // 遠目用の具足と一体の母衣も、視点のすぐ前だけ避ける。
  nearHoroMergedWhole: true, // 一体の母衣を上半身だけ透かさず、視線を塞ぐ時だけ全身をそろえて避ける。
  nearAllyWholeOcclusion: true, // 本人を隠す味方は描く間だけ全身を避け、鎧の内側を大写しにしない。
  nearAllySolidBody: true, // 視線の外の兵は透かさず、目が体へ入る距離だけ避ける。
  nearAllyFadeRadius: 2, // 馬の胴と母衣は徒歩の肩幅より広い。視点のすぐ横から覆う姿も避ける。
  nearAllySightWidth: 1.4, // 近景の騎馬が本人の脇へ重なる時も、描く間だけ視線を空ける。
  nearAllyHorseFade: true, // 騎手より低い視点も馬の胴で拾う。
  nearHatFadeRadius: 1.8, // 目のすぐ前の笠だけ透かす。数歩先の兵まで顔が笠を突き抜けた姿にしない。
  nearFlagFadeRadius: 6,
  fadeCloseStandards: true,
  fadeCloseStandardFrame: true, // 手前の味方の大旗は竿と横木も薄め、追手を見る窓を空ける。
  noDespair: true, // 開幕は肩越しに川と味方の旗を見る。遠い敵への共通の見せ場で退き道を隠さない。
  noticeLimit: 2, // 任務と台詞を先に出し、操作の札で退き道を塞がない。
  taskDetails: true, // 一撃・受け止め・持ち場へ戻るなど、いまの働きも携帯に残す。
  immediateTaskChanges: true, // 同じ任務の札でも、退く下知に替わったらすぐ見せる。
  noAmbientCalls: true, // 太鼓と法螺は台詞・任務に沿う下知だけを鳴らす。
  syntheticBattleSound: true, // 雨夜の退き口は、合図・兵・馬・環境を合成音でそろえる。
  scriptedBattleVoices: true, // 鬨と馬の声は、実際に寄せる兵の位置と下知の間隔に合わせる。
  scriptedEndSignals: true, // 終幕も殿の退き太鼓だけ。共通の退き鉦を重ねない。
  noDistantBattle: true, // 備えにない軍勢を自動で追加しない。
  civilianCrowd: { bands: PEOPLE_BANDS }, // 民は兵の名簿・戦功・渡河人数に入れない。
  noWake: false, // 近くの軽い兵は同じ場所で本物へ替え、遠くへ戻せる兵の枠を回す。
  wakeRoom: 240, // 本人・供の余地を残し、共通の二百五十人の上限内で替える。
  // 初めの集合先は北の柴田の旗。旗を正面にして、背後を探させない。
  noCouriers: true,  // 戦に加わらない伝令の騎馬は置かない（稲生の標準。kaito 10/24「動かない味方と敵は一切排除」）
  noControlsHelp: true, // 操作の字（なぞって動く・つく）は出さない（操作は尾張の戦で覚える。kaito 10/20）
  spawn: { x: 6, z: -48, heading: Math.PI },
  hideArmyPeek: false, // 11/6 kaito 九3・十二1：両軍の今の兵の数の棒を上に常に出す（史実の規模の数で）。
  noHorse: true, // 雨夜の増水の川原を徒歩で退く。左下に馬の息の帯（字）を出さない（10/28 資料との差）。
  // 身の回りの当時の場（timeslip_field.js）。天正五年九月二十三日は今の十一月初め・雨で川が増した夜。
  // 刈り取った後の田と枯れかけた尾花、岸には葦。渡り口へ退く道はぬかるみ、水たまりが続く。殿の持ち場ほど倒れた槍と矢が多い。
  timeslip: {
    // poolDim：雨夜の草地で水たまりが白い雪の染みに見えないよう映りを落とす。
    wet: 1, pools: 2.2, poolDim: 0.42, dust: 0, trample: 0.35, debris: 1, arrows: 0.7, reeds: 1,
    // 川辺は riverBanks・riverRear の細い茎を使う。共通の幅広い板草を重ねない。
    noGrass: (x, z) => distToPolyline(x, z, RIVER) < 36 || distToPolyline(x, z, CHANNEL) < 14,
    grass: 0x8c8656, grassTints: [0xffffff, 0xe0d4a8, 0xc8bc8c], grassH: 1.05, tallGrass: 0.8,
    flagColors: [0xe2ded2, 0x24221e, 0x2e3a5a],
    fights: () => [[RG.x, RG.z, 30], [PUSH.x, PUSH.z, 30], [FORD.x, FORD.z, 22], [SOUTH.x, SOUTH.z, 24]],
  },
  // 11/1 merge_1101d：共通の一太刀五割・六割（kaito 11/1 C）はそのまま、この戦だけ刃の一太刀を0.4倍に、刃を受けた後の3秒は次の刃を通さない（bot が一太刀・続けての太刀で倒れて負けた）
  cutFloor: 0.4,
  meleeGrace: { rate: 1, burst: 1, interval: 1.6 },   // 11/6 critic60：殿で囲まれても命が減らなかった。刃の後の猶予を三秒から縮める
  world: {
    noFake: true,   // 11/13 K285：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    noHaori: true, // 添付の着装写真・図に合わせ、袖と胴を陣羽織で覆わない。
    namedKacchu: TEDORIGAWA_KACCHU,
    seed: 15777,
    ...(TD_K === 1 ? {} : { groundHalf: TD_HALF, groundSeg: TD_SEG }),   // 12/09 クラウドし K834：地面の端だけ東西と南へ 230（tedorigawa/wide.js）。北の奥は下の fieldNorth のまま
    // 12/19 06 UTC クラウド手取川の持ち主（act bot 0515 の★★★ 354秒 南岸の段：『新手』の侍二人が北の外 (-51,-384) に立ち、端 −360 へ一息に引き戻された）：
    //   湧かせる所は端の 2m 内へ収める（units.js）のに、その後の spawn_hide が端の群れへ移すずれを持ち場（anchor）から測り、
    //   持ち場と離れて生まれた兵を端のさらに外へ押し出していた（伏見・道明寺・越前一向と同じ形）→ ずれを生まれた所から測る（?f11edge=0 で前）
    f11Edge: true,
    moveLim: 360,   // K458：上杉の奥を 1.6倍に広げた分 230→360（後備えの塊 z−338 まで）。置いた兵が 176 の端に貼り付いていた（見回り 10/2）
    fieldNorth: -390,   // K458：北（上杉の側）だけ野を延ばす（天王寺と同じ手。格子・草木の数は増やさない）
    time: 'night',
    nightLift: 2.7, // 雨雲の夜に刈田全体を昼のように持ち上げず、火と近くの列を目じるしにする。10/31 敵の群れの形と具足の色が読める所まで（2.3 は暗かった）
    nightFill: 0.45,
    drawTimeUnitParts: true, // 移動後の骨と具足を描く時にそろえ、手を離れた槍の束や浮く笠を残さない。
    humanSpearBatch: true, // 11/22 K564：近くの骨入りの人の槍（しなる三つの節）を一本ずつ描かず兵の束へ（渡り口の乱戦で M:spear 21回）
    lifeSizePinnedArrows: true, // 胴や骨の倍率を刺さった矢へ重ねず、飛来時の長さを保つ。
    pinnedArrowAxisScale: true,
    fullTipMatrices: true, // 遠い騎手も手首と指を同時に動かし、古い指先へ皮膚を引き伸ばさない。
    movingHiddenBones: true, // 画面外へ動く騎手も骨を根元へ合わせ、近景へ戻る時の体の帯を防ぐ。
    shadowBoneOrder: true, // 胴丸の影にも、体と同じ骨番号を使う。
    kasaDrape: false, // 資料本の戦国期の足軽に合わせ、映画風の長い陣笠の縁布を外す。
    unitNightScale: 0.38, // 10/31 縁の照り（0.4 から）を出さない強さ。0.6 では騎馬の脚・腹帯と奥の群れの輪郭が白い線になり、骨の絵のように崩れて見えた。明るさは nightLift で補う
    // 加賀の川原の遠山。東〜南東の山地へ寄せ、西の日本海側を開く。
    mountainScale: 0.22,
    mountainHaze: 0.8,
    roundedFire: true,
    smoothGroundFire: true, // 火の届く距離を地面の画素で測り、橙色の三角の板をなくす。
    fieldStage: 'stubble', // 秋の刈田は推定。春の苗を置かない。
    autumn: true, autumnLeafMix: .45, // 新暦十一月初めの加賀。川原の草を夏の緑にせず、枯れかけた尾花と刈田の色に。
    tuftTint: 0x8a8067, // 雨夜の刈り株を白い花畑にしない。
    muddy: 1,
    // 殿の持ち場の前後は、雨と人馬に踏まれた濡れた田土（10/29 点検表6：手前が緑の平らな一枚だった）。
    // 草の割合を持ち場の帯だけ下げ、踏み跡の濡れと溝・こね返した泥を出す。外の刈田は今の草のまま。
    grassMix(x, z) {
      const u = Math.max(Math.abs(x) / 46, Math.abs(z + 44) / 30);
      const k = Math.max(0, Math.min(1, (u - 0.7) / 0.3));
      return 0.12 + 0.1 * Math.sin(x * 0.37 + z * 0.23) * Math.cos(z * 0.41) + k * 0.6;
    },
    wetFieldRuts: 'wear',
    // 雨の刈田に雪の砂利写真を混ぜない。同梱の田土を道と泥で共用する。
    groundPhoto: { dirt: 'paddy_soil', mudFromSoil: true, scale: 0.3 },
    trampledField: [0, -44, 40, 26],
    // 11/18 持ち主：雨夜の踏み跡の水溜りが灰白の固定色（0.10）で、南岸の道が雪の帯に見えた（tcset_after_200s）。濁った泥水の暗い茶に沈める。照りは共通のまま
    poolTone: [0.05, 0.045, 0.036],
    pathEdgeGrass: (typeof location !== 'undefined' && /[?&]tdedge=1/.test(location.search)) ? 1 : 0,   // 12/12 クラウド手取川：南岸の道の縁の枯れ草が雨夜に白い筋に見えた（?tdedge=1 で前）
    churnedMud: true,
    softPathSoil: true, // 土と泥の境をぼかす。地形の格子や描画の数は増やさない。
    stableSlopeGrain: true, // 川岸の細かな起伏で泥の模様の向きを切り替えない。
    subtleMudRelief: true, // 並んだ窪みの濃淡を抑え、踏まれた泥だけに残す。
    livingSpearHedge: true, // 穂先の高さを保ち、人ごとの呼吸と押し返しをずらす。
    contactFalls: true, // 倒れ始めではなく、胴が地へ着いた瞬間に重みを鳴らす。
    groundedFalls: true,
    slopeLitter: true, // 川岸に落ちた武具は、握りの前後の高さへ合わせる。
    longitudinalSpearFalls: true, // 長柄の石突と穂先で傾きを測り、中央の法線で宙へ持ち上げない。
    settleSideFalls: true, // 横斬りのひねりを途中に残し、最後は肩から地へ寝かせる。
    fallPaceSpread: 0.32, // 同時に倒れても、膝が抜ける間までそろえない。
    rainSplashScale: 0.4, // 雨夜の小さな跳ね。白い草のような冠にしない。
    naturalArrowRain: true, // 雨夜の矢を、空に太い黒線を描く見せ方にしない。
    arrowRainPerBow: 1, // 六人の弓衆から数十本の飾り矢を重ねない。本物の矢と当たりは残す。
    arrowRainGroundCue: false, // 追手を白黒の大輪で囲まない。矢音・影・警告と回避先は残す。
    noGroundArrows: true, // 雨の川原を白い矢羽の林にしない。飛ぶ矢・被害・体や楯の矢は残す。
    waterSlow: true,
    clothFolds: true,
    ordinaryFlagStride: 3, // 無名の長柄足軽の指物を間引き、追手の槍先と列の隙間を見せる。
    longHoro: 'round', // 前田の赤母衣は、背の竹籠に布を張った丸い形を使う。
    // 渡り口は遊び用の復元。深みは止め、浅瀬には水深に応じた減速を使う。
    riverCross: false,
    // 共通の川床の浅瀬は約三十五センチ。広い川床を残し、列の幅だけを狭める。
    streams: [{ pts: RIVER, w: 30, depth: 2, fords: [{ x: 2, w: 12 }],   // 11/6 BT：増水した手取川。幅を 24 から 30 に、深みを 2m に
      levelAt: (x) => 0.05 + x * 0.0006 }],
    riverRush: 1, // 雨夜の増水。岸へ近づくほど低い濁流の音が届く。
    closeCombatAssist: true,
    paths: [[[0, -200], [2, -60], [FORD.x, FORD.z], [SOUTH.x, SOUTH.z], [6, TD_K === 1 ? 160 : TD_HALF - 6]], ...(TD_K === 1 ? PEOPLE_PATHS : PEOPLE_PATHS.map((p) => [...p, [Math.sign(p[p.length - 1][0]) * (TD_HALF + 4), p[p.length - 1][1]]]))],   // 12/09 K834：広げた時は細道を新しい端まで描く（人の逃げ道は前のまま）
    height,
    // 川原の色も北西へ続く川筋に沿わせる。東西の帯を残さない。
    // 川原の外は刈田と枯れかけの尾花。夏の芝の緑を抑え、刈り株の藁色と湿った田土を斑に混ぜる。
    tint(x, z, h, c) {
      if (distToPolyline(x, z, RIVER) < 17) { c.lerp(RIVER_TINT, 0.4); return; }
      const k = 0.5 + 0.5 * Math.sin(x * 0.11 + 1.7) * Math.cos(z * 0.09);
      c.lerp(STUBBLE_TINT, 0.5 + 0.2 * k);
    },
    // 両本陣の幕と井楼の足元に樹木を重ねない。乱戦の兵と隊列の密度はそのまま。
    clear: (x, z) => (Math.abs(x) < 110 && z > -120 && z < 80) ||
      Math.hypot(x - 34, z - 104) < 27 || Math.hypot(x - EHON.x, z - EHON.z) < 27 || peopleClearing(x, z),
    trees: Math.round(320 * TD_AREA),   // 12/09 K834：広げた面積の分だけ（林の濃さは前のまま）
    treeVariants: 2,   // K564 11/22：杉・松・雑木の形の替えを二つずつに（渡り口の乱戦の一コマ 314 回で上限280越え・木の束が49回の元）
    get tufts() { return Math.round(5200 * TD_AREA); },
    treeDensity: (x, z) => (Math.abs(x) < 120 && z > -130 && z < 90 ? 0.1 : 0.8),
    groves: [{ x: -60, z: -60, r: 12, n: 16 }, { x: 70, z: -40, r: 12, n: 14 }],
    // 11/28 クラウド手取川の持ち主（act bot 1232 の位置の記録）：逃げる兵（柴田勝家の手・謙信の旗本の槍）が東西の端 x±170 に着いても場を出られず、
    //   端に沿って z −19 → −342 を三百秒歩き続けた。東西の端（歩ける幅 ±168 の際）へ着いた逃げる兵も、北の奥と同じく場の外へ出たとする
    fleeOut: (x, z, team) => team === 1 && z < -150 || Math.abs(x) >= TD_HALF - 15,   // 12/09 K834：広げた時は端の分だけ外へ（前は 165）
  },

  prelude: false, // この戦の使番と下知で開戦を伝え、共通の待ちを重ねない。
  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    shSide(!!rt.def?.sideFlip);   // K661：元の戦は側を入れ替えない（織田 0・上杉 1）
    tedoLive = typeof WeakRef === 'function' ? new WeakRef(rt) : null;   // 弱く持つ（閉じた戦が丸ごと残らないように。11/17 記憶の測り）
    // 11/10 指示書「見た瞬間に怖い濁流」：増水の手取川の水面を、明るい灰でなく暗い泥色の濁りに（この戦の川だけ。共通の水は触らない）。
    TEDO_FIELD.water(rt);   // K651（上杉編 u12 と共有）：戦場を建てる所は下の TEDO_FIELD に分けた。順は前のまま
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); if (m && TD_ARROW && d > 0 && (rt.flags.step === 4 || TD_ARROW3 && rt.flags.step === 3) && !rt.flags.ending && this.u.hp < this.u.maxHp * 0.5) return d * 0.5; return s && !s.isStruct && !m && d > 0 ? d * (rt.flags.step === 4 && !rt.flags.ending && this.u.hp > this.u.maxHp * 0.5 ? k * 1.5 : k) : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（この戦だけ）
    // 12/05 14:50 UTC クラウド手取川の持ち主（act bot 1434・1439・1443：南岸の段で受けた傷 18〜104・受け流し19〜29回で『簡単すぎる・もっと強い奴と斬り合いたい』）：
    //   南岸の段（段4）だけ、命が半ばより上の間は刃を 0.4→0.6 倍に。半ばを切れば今までどおり 0.4（渡りの段・退き口は素のまま）
    const W = rt.world;
    const F = rt.flags;
    F.tedoQueuedSignal = { kind: null, at: { x: 0, z: 0 }, vol: 0, leader: null, speech: null,
      step: null, post: null, ending: null };
    // 札の文から作る共通の合図は重ねない。手取川は下知ごとに発信元から鳴らす。
    rt.signalCue = () => {};
    const onSignal = rt.army.hooks.onSignal;
    rt.army.hooks.onSignal = (g, kind, at) => {
      // 退く列の move・path を「進め」と鳴らさない。聞き分けの待ち時間は保つ。
      // 自分の組へ直接出した号令と、敵の合図は共通の仕組みで伝える。
      if (g.team === 0 && (!g.isPlayerSquad || g.order === 'move' || g.order === 'path')) return;
      // 下知の途中に別の号令を鳴らすと、音の共通枠で次の退き太鼓が消える。
      // 組への指図と隊旗はそのまま通し、音だけ下知の待ち時間を守る。
      if (F.tedoQueuedSignal.kind || rt.t < (F.tedoSignalUntil || 0) ||
          rt.t < (F.tedoCallUntil || 0)) return;
      const key = `${g.team}:${kind}`, previous = rt.signalCalls?.[key];
      const result = onSignal(g, kind, at);
      // 共通側が実際に受け付けた号令だけ数える。退きの法螺・鉦の尾も待つ。
      // 以後の下知は既存の保留処理へ入り、札と台詞も合図待ちになる。
      if (rt.signalCalls?.[key] !== previous && rt.signalCalls?.[key] === rt.t) {
        const p = rt.player.u.pos, distance = Math.hypot(at.x - p.x, at.z - p.z);
        F.tedoSignalUntil = rt.t + (distance < 25 ? 0 : distance / 340) + 10;
      }
      return result;
    };
    yield 1; yield* kCall(TEDO_FIELD, 'look1', rt);   // K651：身の回りの場・稲架・雨夜の葉・白山側の山（下の TEDO_FIELD）
    // 止血の行き先と実際の長押しを同じ条件にする。川中で布を巻かせず、
    // 渡った者を北岸の護衛へ呼び戻さない。この戦の本人だけに適用する。
    yield 1; const treatmentShelter = rt.player.treatmentShelter;
    rt.player.treatmentShelter = function (pos) {
      if (W.inWaterAt(pos.x, pos.z) || F.step >= 4 && pos.z < 28) return false;
      return treatmentShelter.call(this, pos);
    };
    // 出陣前の説明だけ読みやすく保ち、戦中は共通の右上の一行を使う。
    const style = document.createElement('style');
    style.textContent = `
      /* 作業札の透明な余白で左下の歩く棒を塞がない。作業釦だけが指を受ける。 */
      html.touch body #hud.tedo-notices #prompt.work-action { pointer-events:none; }
      html.touch body #hud.tedo-notices #prompt.work-action button[data-work] {
        pointer-events:auto; max-width:min(300px, 34vw);
      }
      @media (min-height:501px) {
        html body #hud.tedo-notices #intro[data-battle="tedorigawa"] > .card.card {
          width:min(560px, calc(100vw - 32px)); height:min(680px, 80dvh);
          max-height:80dvh !important;
        }
      }
      html body #hud.tedo-notices #intro[data-battle="tedorigawa"] .intro-reading {
        flex:1 1 auto; min-height:0; overflow-y:auto; touch-action:pan-y; pointer-events:auto;
        overscroll-behavior:contain; padding-bottom:16px; scroll-padding-bottom:16px; scrollbar-gutter:stable;
      }
      html body #hud.tedo-notices #intro[data-battle="tedorigawa"] .intro-reading p { margin:12px 0; }
      html body #hud.tedo-notices #intro[data-battle="tedorigawa"] .card .date { letter-spacing:.08em; }
      html body #hud.tedo-notices #intro[data-battle="tedorigawa"] .intro-people summary {
        box-sizing:border-box; min-height:44px; padding:10px 8px; margin-top:8px;
        color:#f2cd72; font-size:max(15px, calc(15px * var(--text-scale, 1))); line-height:1.6;
        text-decoration:underline; cursor:pointer;
      }
      html body #hud.tedo-notices #intro[data-battle="tedorigawa"] .intro-people summary:focus-visible {
        outline:3px solid var(--kin); outline-offset:-3px; box-shadow:0 0 0 2px #14120f;
      }
      html body #hud.tedo-notices #intro[data-battle="tedorigawa"] #intro-go { flex-shrink:0; }
      @media (max-height:500px) {
      html body #hud.tedo-notices #intro[data-battle="tedorigawa"] .intro-reading p { margin:6px 0; }
      html body #hud.tedo-notices #battle-notices #objectives#objectives:not(.expand) #obj-list li.cur .obj-now {
        font-size:max(20px, calc(20px * var(--text-scale, 1))) !important;
      }
      /* 任務表示中も高さを三分の一以内に収め、戦場を空ける。 */
      html body #hud.tedo-notices.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)),
      html body #hud.tedo-notices #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
        left:max(12px, env(safe-area-inset-left, 0px)) !important; right:auto !important;
        top:max(12px, env(safe-area-inset-top, 0px)) !important;
        width:min(272px, 32vw) !important; transform:none !important;
        max-height:min(33vh, calc(100% - 12px - env(safe-area-inset-top, 0px) - max(104px, var(--notice-floor, 104px)))) !important;
      }
      html body #hud.tedo-notices #battle-notices:not(.choosing):not(:has(#objectives.expand)) > :is(#objectives,#battle-message) {
        position:relative !important; inset:auto !important; transform:none !important;
        width:100% !important; min-width:0; max-width:100%; box-sizing:border-box; flex:0 0 auto;
      }
      /* 地面の印用・片手案内用の共通指定より優先し、殿の下知を左上の幅で読む。 */
      html:root body #hud.tedo-notices #battle-notices:not(.choosing) #objectives#objectives:not(.expand) {
        position:relative !important; inset:auto !important; transform:none !important;
        width:100% !important; max-width:100% !important; height:auto !important;
        max-height:none !important; box-sizing:border-box;
      }
      html:root body #hud.tedo-notices #battle-notices #objectives#objectives:not(.expand) #obj-list li.cur :is(.obj-text,.obj-now) {
        width:100% !important; max-width:100% !important; box-sizing:border-box;
        word-break:normal !important; line-break:strict;
      }
    }`;
    yield 1; document.head.appendChild(style); rt.hud.root.classList.add('tedo-notices');
    const dispose = rt.dispose;
    rt.dispose = function () {
      style.remove(); this.hud.root.classList.remove('tedo-notices');
      this.hud.say = hudSay; this.hud.update = hudUpdate;
      this.dispose = dispose; return dispose.call(this);
    };
    installTedoGoals(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    riverSoldiers(rt);
    // 刺さった矢の長さは、共通の矢の行列更新で最後の骨の倍率に合わせる。
    yield 1; riverRear(rt);
    yield 1; yield* kCall(TEDO_FIELD, 'look2', rt);   // K651：岸の松明・川岸・在所・水を張った刈田・地面の色・川筋の草（下の TEDO_FIELD）
    yield 1; riverZones(rt);
    F.rescued = true; // 倒れてから担ぎ起こして戦へ戻さない。
    yield* TEDO_FIELD.look3(rt);   // K651：雨夜の雨・星と月を消す・濁流の水面と古い流れ筋（下の TEDO_FIELD）
    F.step = 0; F.ek = 0; F.ak = 0; F.crossRemaining = 30;
    F.pushTime = 0; F.reliefUntil = 0; F.mainCross = 0; F.heldNorthLine = false;
    // この戦の声だけを整理する。運ぶ下知と隊の移動は止めない。
    const say = rt.say, spoken = new Map();
    yield 1; const fleeingLines = new Set(['敵が逃げた！　勝手に持ち場を離れるな！', '追い散らすな！　槍の列を保て！', '敵は逃げ腰じゃ！　まず備えを固めろ！']);
    rt.say = function (who, text, dur) {
      if (who === '使番' && /殿より。[「『]/.test(text)) return;
      // 局地の敵が逃げても、退き太鼓の後に共通の居残りの下知を重ねない。
      if (F.step === 3 && who === '柴田勝家' && fleeingLines.has(text))
        text = '深追いするな！　幟の間を渡り、南岸の篝火へ退け！';
      const key = String(text).replace(/[\s、。！!？?「」]/g, '');
      if (rt.t - (spoken.get(key) ?? -Infinity) < 8) return;
      spoken.set(key, rt.t);
      const step = F.step, post = F.dp?.cur, firstTimer = rt.timers.length;
      const result = say.call(this, who, text, dur);
      // 声の順番待ち中に持ち場が替わったら、古い下知は読まない。
      // 隊の移動など、台詞以外の予約はそのまま進める。
      for (let i = firstTimer; i < rt.timers.length; i++) {
        const timer = rt.timers[i], speak = timer.fn;
        timer.fn = (...args) => {
          if (F.step === step && F.dp?.cur === post) return speak(...args);
        };
      }
      return result;
    };
    const hudSay = rt.hud.say;
    rt.hud.say = function (who, text, dur, urgent, detail) {
      const regret = /無念/.test(text);
      if (regret && F.regretHeard) return false;
      const accepted = hudSay.call(this, who, text, dur, urgent, detail);
      if (regret && accepted) F.regretHeard = true;
      if (accepted) {
        const line = this.log[this.log.length - 1];
        line.tedoStep = F.step; line.tedoPost = F.dp?.cur;
      }
      return accepted;
    };
    // 声の予約だけでなく、字幕の順番待ちも今の下知にそろえる。
    // 持ち場が替わったら古い声を畳み、川から北岸へ呼び戻さない。
    const hudUpdate = rt.hud.update;
    rt.hud.update = function (dt, battle) {
      for (let i = this.subQ.length - 1; i >= 0; i--) {
        const line = this.subQ[i];
        if (line.tedoStep !== undefined &&
            (line.tedoStep !== F.step || line.tedoPost !== F.dp?.cur)) this.subQ.splice(i, 1);
      }
      const line = this.shownLine;
      if (line?.tedoStep !== undefined &&
          (line.tedoStep !== F.step || line.tedoPost !== F.dp?.cur)) {
        this.nextSub(); this.subT = 0; this.shownLine = null;
      }
      return hudUpdate.call(this, dt, battle);
    };
    // 離れた組頭の傷だけで、目の前が危ないとは知らせない。
    const noticePush = rt.hud.notices.push;
    rt.hud.notices.push = function (text, priority, seconds, kind, valid) {
      // 退き口の殿へ、共通の大将討取りの案内を重ねない。
      if (text.includes('敵の大将が前へ出た')) text = F.step === 3 ?
        '追手の大将が出た。列を離れず、浅瀬を渡れ' : '追手の大将が出た。味方と篝火のそばを守れ';
      // 矢の危険は下知と同じ二枠へ。別の中央札で任務を覆わない。
      if (/矢が来る|矢じゃ|矢の雨|笠を傾け|矢が降る|岸に射手/.test(text) &&
          rt.t < (F.rainNoticeUntil || 0) && text !== F.rainNoticeText) return;
      if (text.startsWith('血が止まらない') || text === '味方の後ろで休もう' ||
          text === '味方の列の後ろへ退け。布を巻く間は動けない') {
        // 川の中で止血を促さない。岸で出た古い助言も、渡る下知で畳む。
        text = F.step === 3 ? '血が出ている。川では止まらず、南岸の味方へ退け' :
          rt.player.treatmentLeft <= 0 ? '布は使い切った。味方の後ろへ退け' :
          rt.player.treatmentNext > rt.t ? '味方の後ろへ退け。次の手当てまで休め' :
          '味方の後ろへ退け。「手当て」を三秒長押し';
        const before = valid, step = F.step;
        valid = () => F.step === step && (!before || before());
      }
      if (kind === 'warn' && text.startsWith('危ない！')) {
        if (!F.nearThreat) return;
        text = F.step === 3 ? '追手が迫る！　浅瀬を渡り、南岸の篝火へ' :
          F.step === 2 ? '味方の列へ寄れ！　追手へ槍を向けよ' : '追手が迫る！　組頭のそばへ';
        const before = valid;
        const step = F.step;
        valid = () => F.step === step && F.nearThreat && (!before || before());
      }
      return noticePush.call(this, text, priority, seconds, kind, valid);
    };
    // 歩けない深みを回避先にしない。途中の道も共通の探索が同じ判定で調べる。
    rt.army.hooks.rainEscapePointAllowed = (point) => tedorigawa.dodgePointAllowed(rt, point);
    rt.army.hooks.onArrowRain = (volley, under) => {
      if (!under || rt.t < 5 || rt.over || F.ending || !rt.player.u.alive ||
          rt.t < (F.rainNoticeAt || 0)) return;
      F.rainNoticeAt = rt.t + 8; F.rainNoticeUntil = rt.t + volley.T + 0.4;
      const step = F.step;
      // 渡る間は横が深み。岸での避け方を浅瀬の列へ出さない。
      F.rainNoticeText = step === 3 ? '矢が降る！　浅瀬を外れず、南岸へ急げ' : '矢が降る！　横へよけよ';
      rt.hud.notices.push(F.rainNoticeText, 110, volley.T + 0.4, 'warn',
        () => F.step === step && !F.ending && !rt.over && rt.player.u.alive);
    };
    // 古い札は記録へ残し、いま読む未読の札は新しい三件まで。
    const updateLogEntry = rt.hud.updateLogEntry;
    rt.hud.updateLogEntry = function () {
      let unread = 0;
      for (let i = this.orderLog.length - 1; i >= 0; i--) {
        const line = this.orderLog[i];
        if (!line.read && rt.t - line.t < 60 && ++unread > 3) line.read = true;
      }
      return updateLogEntry.call(this);
    };
    F.ford = { width: 8, capacity: 24, inside: 0, queue: 0, pressure: 0, jam: 0, cargoUntil: 0 };
    // 渡る口は毎秒の数えで入れる人数を決める。兵の行き先は使い回す。
    W.def.moveWay = (army, u, want) => {
      // 11/28 クラウド手取川の持ち主（act bot 1232：安藤・金森の備が攻め（attack）の寄る所 (188〜195,−42) を毎コマ東の端の外に取り直し、
      //   一秒ごとの tedoEdgeReturn の寄せが追いつかず、兵の行き先が x183〜190 のまま縁で止まった）：本人の外の兵の行き先は毎回 ±158 の内へ
      if (!u.isPlayer && Math.abs(want.x) > TEDO_EDGE_X) {
        const e = u._tedoEdgeQ || (u._tedoEdgeQ = { x: 0, z: 0 });
        e.x = Math.sign(want.x) * TEDO_EDGE_X; e.z = want.z; want = e;
      }
      if (u.team !== 0 || u.isPlayer || F.ending || u.pos.z < -42 || u.pos.z >= -24 || want.z <= -24 ||   // 本人は渡り口の順番待ちに入れない（数えの外なので、入れると北岸で止まったままになった。bot 10/26）
          u.tedoAdmitUntil > rt.t || Math.abs(u.pos.x - 2) > 12) return want;
      // 11/6：入る枠は path の隊にだけ配る。先頭が南岸に着いて hold に変わった隊の遅れた者（丹羽長秀の馬など）を、北岸で待たせ続けない。
      if (u.group?.order !== 'path') return want;
      // 11/11 クラウドす：先に退く足軽は渡る数の勘定の外。枠が配られず、列の後ろの者が z -25 で待ち続け、隊が十五秒止まっていた。
      if (u.group === F.earlyRetreat) return want;
      // 11/18 クラウド 手取川の持ち主（act bot「北の後衛 ord=path n=1 at(0,-29)」が191〜331秒立ち尽くす）：破られて逃げる北の後衛も渡る数の外で枠が配られず、
      //   生き残りが渡り口の北の端で百四十秒待っていた。同じく待たせない。
      if (u.group && u.group === F.koei) return want;
      // 12/05 クラウド手取川の持ち主（渡り口の見張り _tedo_fordwatch2：滝川の後詰 二 の足軽が (5,-27) で二十秒余り歩み0＝渡る組の名簿の外で、
      //   fordTick が枠を配らないのに、ここで待たされ続けていた）：枠を配られる組（tedoCrossing・crossGroups）だけ待たせる
      if (!u.group?.tedoCrossing && !F.crossGroups?.includes(u.group)) return want;
      // 12/12 クラウド手取川の持ち主（act bot 0945 の止まり『柴田の殿 ord=path n=1 at(-1,-25)』406〜486秒・見張り _tedo_shibawatch で 400〜596秒の二百秒）：
      //   手負いで退く者（woundOut・noTarget など）は fordTick が枠を配らないのに、ここで口の手前に待たされ続けた。枠を配らない者は待たせない。?tdwound=0 で前
      if (TD_WOUND && (u.woundOut || u.fleeing || u.rearWound || u.downed || u.dragging || u.noTarget || u.dying || u.group.routed)) return want;
      const q = u.tedoWait;
      if (!q) return want;
      q.x = Math.max(2 - F.ford.width / 2, Math.min(2 + F.ford.width / 2, u.pos.x));
      // 同じ見張り：待つ所が今いる所のままで、列の後ろ（z −35〜−42）の者が前へ詰めずに立ち尽くした。口の手前（−26.5〜−29）まで詰めて待つ
      q.z = Math.min(-25, Math.max(u.pos.z, -26.5 - (u.id % 4) * 0.9));
      return q;
    };
    // 岸の石と接地の影は、それぞれ一つの描画で置く。
    yield 1; const shape = new THREE.Object3D();
    const stones = new THREE.InstancedMesh(rockShape(),
      new THREE.MeshLambertMaterial({ vertexColors: true }), 72);
    // 接地の影は一枚の絵を使い回す。影用の光や描画の回数を兵ごとに増やさない。
    const shadowCloth = document.createElement('canvas'); shadowCloth.width = shadowCloth.height = 64;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const shadowInk = shadowCloth.getContext('2d'), shade = shadowInk.createRadialGradient(32, 32, 4, 32, 32, 32);
    yield 1; shade.addColorStop(0, 'rgba(15,18,20,0.5)'); shade.addColorStop(1, 'rgba(15,18,20,0)');
    shadowInk.fillStyle = shade; shadowInk.fillRect(0, 0, 64, 64);
    const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCloth), transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 72);
    for (let i = 0; i < 72; i++) {
      // 石積みの護岸に見える等間隔の列を避け、両岸の砂礫州へ散らす。個数は保つ。
      yield 1; const x = -210 + Math.floor(i / 2) * 12 + Math.sin(i * 2.17) * 4;
      const z = 2 + x * 0.1 + (i % 2 ? 29 : -27) + Math.sin(i * 1.73) * 5;
      // 11/8 critic60 八1：角の丸いのっぺりした塊に見えた。川原の玉石らしく、半ば埋めて平たく、一つずつ濡れの濃淡を替える
      shape.position.set(x, W.heightAt(x, z) - 0.16, z);
      shape.rotation.set(Math.sin(i) * 0.3, i * 1.3, 0.1 + Math.cos(i * 1.7) * 0.25);
      shape.scale.set(0.55 + i % 3 * 0.3, 0.38 + i % 4 * 0.08, 0.6 + (i * 7 % 5) * 0.12);
      shape.updateMatrix(); stones.setMatrixAt(i, shape.matrix);
      stones.setColorAt(i, new THREE.Color().setScalar(0.55 + ((i * 37) % 11) / 22));
      shape.position.set(x, W.heightAt(x, z) + 0.035, z);
      shape.rotation.set(-Math.PI / 2, 0, i * 1.3);
      shape.scale.set(0.85 + i % 3 * 0.25, 0.95, 1);
      shape.updateMatrix(); shadows.setMatrixAt(i, shape.matrix);
    }
    yield 1; rt.scene.add(stones, shadows);
    // 川の中の白く光る杭は残さず、両岸を布と紋のある幟で示す。
    for (const z of [-26, 30]) for (const x of [-6, 10]) rt.scene.add(nobori(W, x, z, 'oda', 4.2));
    F.postFlag = nobori(W, RG.x - 3, RG.z + 1, 'kari', 3.4);
    F.postFlag.visible = false; rt.scene.add(F.postFlag);
    // 雨夜を保ち、甲冑と馬の輪郭に月明かりを足す。影の計算は増やさない。
    // 10/31 刈田が白く平らに浮き、兵が黒く沈んでいた。上からの空の返りを弱め、土からの返りを暗くする（兵は面の補光で読む）。
    rt.scene.add(new THREE.HemisphereLight(0xa8bce0, 0x3a3328, 0.5));
    // 敗走中に共通の救済兵を足元へ出さない。
    rt._rfN = 3;
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完）。表には出さない
    F.hist = { river: 'HIST_A', flood: 'HIST_B', honjinOda: 'HIST_B', mizushima: 'HIST_B', honjinUesugi: 'GAME_C', fordMain: 'GAME_C' };
    // 北岸の退き口。水島の陣所を川岸の数十歩先と確定しない。
    // ---- 北の岸の陣（払いかけ） ----
    // この地点で確かめられない小屋を置かず、払いかけの陣は旗と荷駄で示す。
    yield 1; rt.scene.add(tawara(W, -14, -64, 0.3, 5), tawara(W, 20, -60, -0.2, 4));
    F.cargo = tawara(W, 8, FORD.z - 2, 0.2, 4); rt.scene.add(F.cargo);
    // 柴田の雁金、丹羽の筋違、前田の梅鉢を各備えの両脇へ並べ、中央の渡河列を空ける。
    for (const [x, z, mon] of [[0, -64, 'kari'], [NIWA_C.x, NIWA_C.z, 'sujikai'], [MAEDA_C.x, MAEDA_C.z, 'maeda']])
      for (const side of [-1, 1]) rt.scene.add(nobori(W, x + side * 8, z, mon, 5.4));
    // 丹羽の備えの脇に、伝承の「竹に金の短冊」の馬印を補う。
    // 当日の使用と配置は未確認。払いかけの陣の据物として置き、渡河列・斬り合う兵は保つ。
    // 結合済みの形と材質を使い回し、更新処理や当たりは足さない。
    yield 1; const niwaUma = new THREE.Mesh(umaGeometry(NAMED_GEAR['丹羽長秀'].campUma),
      niwaUmaMat || (niwaUmaMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })));
    niwaUma.position.set(NIWA_C.x - 7, W.heightAt(NIWA_C.x - 7, -63) - .9, -63);
    niwaUma.castShadow = true; rt.scene.add(niwaUma);
    // ---- 総大将の護衛、丹羽・前田の渡河列 ----
    // 信長公記巻十の北国出陣名簿にある四将を、既存の侍四人と置き換える。
    // 氏家左京亮・原彦二郎も同書の出陣衆。足軽二人を侍二人へ替え、戦う総数は保つ。
    // 柴田・丹羽の列と殿への配置は退き口を描く補い。個人の旗・馬印は未確認なので足さない。
    yield 1; yield* kCall(TEDO_ARMY, 'oda', rt);   // K661：柴田・丹羽・前田の手と殿・弓組（下の TEDO_ARMY）
    yield 1; const n = RANKS[rt.G.rank].squad;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (n) rt.makeSquad({ x: 10, z: -58 }, 0, [{ kind: 'spear', n }]);
    F.rearFriends = [F.rear, ...(rt.squadGroups || [])];
    // 11/19 07:05 UTC クラウド 手取川の持ち主（戦略家 bot 171秒：号令「槍衾」を出したのに本人の組九人が皆 士気0で逃げていた）：
    //   本人の組は殿の手（退き太鼓まで火で踏みとどまる役）なので崩れて逃げない。手負いの後送はそのまま。
    for (const g of rt.squadGroups || []) { F.crossInitial += g.count; g.noRout = true; }
    // 先に退く足軽の一手（10/29 点検表5：持ち場から南を向いた25秒の画面に、退く織田勢の群れが無かった）。
    // 本物の兵で、北岸の水際を渡り口へ寄せ、浅瀬を南岸へ渡らせる（持ち場の兵の陰にならない右手の岸から）。殿の数・渡る数の勘定には入れない。
    // 軽い兵は本人から60mの内を描かないため、持ち場の前30〜50mは本物で埋める。
    // 11/11 クラウドす：水際（z -18 から南が川）の一歩手前を歩かせると、三列の幅が川に掛かって一列へ細り、
    //   最後尾が西へ十五歩戻っては三列へ戻る並び直しを繰り返し、先頭が二十秒止まっていた。三歩北の岸を歩かせる。
    yield 1; TEDO_ARMY.retreat(rt);   // K661：先に退く足軽と北の後衛
    // ---- 大軍（軽い作り）：南の岸へ渡っていく織田の本隊、北から来る上杉の大軍 ----
    yield 1; TEDO_ARMY.hosts(rt);   // K661：陣立ての表の遠景の大軍（織田の渡河列・上杉の先手と脇備え）
    TEDO_FIELD.scenery(rt);   // K651：上杉の篝火の列・北岸の松明・渡り口の幟（下の TEDO_FIELD）
    // 北の上杉謙信の本陣（遠く。見に行けば謙信と旗本がいる）
    // 南の岸の織田の本陣（滝川一益が退く列を受け取る）
    // この戦での両将の馬印は未確認。共通の金扇を借りず、陣幕と隊旗で本陣を示す。
    // 本人の兜・陣羽織は名のある武将の装備表に揃える。
    yield* TEDO_ARMY.camps(rt);   // K661：滝川と謙信の本陣・謙信の馬廻（段の間の一コマ返しも中に）
    yield 1; yield* kCall(TEDO_FIELD, 'yard', rt);   // K651：在所の小物・陣の普請（下の TEDO_FIELD）

    yield 1; TEDO_ARMY.guards(rt);   // K661：両本陣の旗本の持ち場・南北の後詰の大軍
    // 替えた兵と台本の追手を合わせて近さを数える。遠景の軍勢はそのまま残す。
    F.tedoWakeArmies = [...F.main, ...F.host, ...F.host2, ...F.reserves];
    yield 1; yield* kCall(TEDO_ARMY, 'pursuit', rt);   // K661：上杉の追手の列（闇で出番を待つ）と後方の将
    // 先手の足軽・二の手・騎馬に一本ずつ。兵を増やさず、動く列を旗で見せる。
    // 手に結び付かない追手の松明は置かず、川岸の据えた火を道じるしにする。
    yield 1; const cloth = document.createElement('canvas'); cloth.width = 128; cloth.height = 256;
    yield 1; const ink = cloth.getContext('2d');
    ink.fillStyle = '#eee5cc'; ink.fillRect(0, 0, 128, 256);
    ink.fillStyle = '#161820'; ink.font = 'bold 100px serif'; ink.textAlign = 'center';
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    ink.fillText('毘', 64, 145);
    const bi = new THREE.CanvasTexture(cloth); bi.colorSpace = THREE.SRGBColorSpace;
    F.pursuitSigns = [];
    F.biMat = null;   // 謙信の毘の大旗（kenshinRide の2）に使い回す
    for (const role of ['front', 'second', 'horse']) {
      yield 1; const g = F.pursuit.find((q) => q.tedoBank === 0 && q.tedoRole === role);
      if (!g) continue;
      const u = g.units[Math.floor(g.units.length / 2)];
      const flag = nobori(W, u.pos.x, u.pos.z, 'uesugi', 5.6);
      const old = flag.userData.flag.material, mat = F.biMat || old.clone();
      if (!F.biMat) {
        yield 1; mat.map = bi; mat.emissive.setHex(0x383021);
        mat.onBeforeCompile = old.onBeforeCompile; mat.customProgramCacheKey = old.customProgramCacheKey;
        F.biMat = mat;
      }
      flag.userData.flag.material = mat;
      rt.scene.add(flag);
      flag.visible = false;
      F.pursuitSigns.push({ g, role, flag });
    }
    F.runner = yield* allyGroup.k(rt, { fixed: true, fullStrength: true, name: '退き口の使番',
      anchor: { x: -8, z: -82 }, facing: 0, formation: 'column', aggro: 0, seekRange: 0, noAI: true },
    dress([{ type: 'samurai', n: 1, o: { weapon: 'none' } }], ODA));
    F.runner.isRunner = true; F.runner.speed = 4;
    // 移動の目当てと水の状態は準備時に作って使い回す。
    yield 1; for (const u of rt.army.units) {
      u.tedoSwimTo = { x: u.pos.x, z: u.pos.z };
      u.tedoWait = { x: u.pos.x, z: u.pos.z };
    }
    // 25秒の時、主人公は持ち場の北（z≈-42）で北の上杉方を向く。足もとから正面の川原を緑の一枚にせず、
    // 雨の踏み跡と泥の窪み、半ば埋まった玉石を左右に。行軍の退き口に、すり抜ける材木の山や大桶を置かない。
    dressStage(rt, { at: { x: 1, z: -46 }, heading: 0, seed: 1577, flag: false, huts: 0, fence: false, yagura: false, clutter: 0, rocks: 12, fire: false,
      wet: 1, trodden: 0.9, radius: 40 });
    // 開戦25秒の画面（本人は殿の持ち場へ寄り、渡り口の方＝南を向く）の真ん中右に、川沿いを回り込んだ上杉の先手が、
    //   渡り口の手前へ下がる柴田の手（-8, -38）へ斬り込んで押し合う（10/30 実機の門：25秒の画面に敵が写らない）。
    //   軽い大軍はカメラの48m内に描かれないので本物の兵で。人数は十人に絞る（本物の兵は合わせて250人ほど）。渡り口の中ほど（x≈0〜4）は空ける。
    // 11/6 kaito 十二2：初めから渡り口（織田の背）に上杉勢を置かない。物見の先手は北の闇から、退く下知の後に寄せる。
    yield 1; if (!rt.G.lord) prepKonzatsu(rt, { dress, ODA });   // 12/31 K1756：流された足軽と岸の仲間は始めから水際に
    yield 1; TEDO_ARMY.fordFoe(rt);   // K661：上杉の物見の先手
    {
      // 押し合いの外の脇を篝火で照らす（雨の夜）
      const fp = [[16, -28.5], [-15, -28]];
      rt.scene.add(tdKaga(rt.scene, W, fp));
      for (const [x, z] of fp) W.addFire(x, z, { h: 0.9, size: 1.8, lightRadius: 20, lightColor: 0xff8a3a, lightStrength: 2, lightDecay: 0 });
    }
    waterActions(rt);
    rt.setPhase('brief'); rt.objProgress('main', '');
    tedoSignal(rt, 'atsumare', F.shibaU.pos, 0.8, F.shibaU,
      ['組頭', '集合のほら貝じゃ！　柴田様の旗へ！', 4]);
    yield 1; rt.obj('main', '水島の柴田勝家の旗へ集まれ', 'main');
    rt.banner('背は手取川、北には上杉', '退く味方を守り、最後に川を渡る');
    rt.marker('shiba', unitPos(F.shibaU), '柴田勝家', {});
    rt.after(6, () => {
      if (F.ending || rt.over || F.step !== 0) return;
      messengerNews(rt, F.shibaU, '七尾城は落ちました！　謙信の軍が南へ来ます！');
    });
    // kaito 11/1 の紙：秀吉は必ず出す。勝家と意見が合わず、手勢を連れて南へ去る姿を見せる（離陣）。
    // K1444（史実の照らし 12/25）：秀吉の無断の帰陣は八月で、九月二十三日の戦場にはいない（信長公記 巻十）。?try=1 では手勢を出さず、使番の言葉だけ。?k1444s=0 で前
    yield 1; if (!k1444s()) TEDO_ARMY.hideyoshi(rt);   // K661：羽柴秀吉の手（離陣は下の筋）
    else rt.after(3, () => { if (!F.ending && !rt.over) rt.say('柴田勝家', '羽柴は八月のうちに陣を払うた。残る者で退き道を守るぞ', 4.5); });
    rt.after(3, () => {
      if (F.ending || rt.over || !F.hideyoshiG) return;
      rt.say('羽柴秀吉', '勝家殿とは意見が合わぬ。手勢を連れて退くぞ', 4);
      rt.after(4, () => rt.say('柴田勝家', '残る者は列を保て。退き道を守るぞ', 4));
      const g = F.hideyoshiG; g.fixed = false; g.retreatOnly = true; g.order = 'path';
      g.path = [[50, -66], [110, -60], [190, -40]]; g.pathIdx = 0; g.speed = 3;   // 渡り口を塞がず、川上の別の瀬へ回って去る
      g.onArrive = (q) => { q.order = 'hold'; };
      // 12/05 19:50 UTC クラウド 手取川の持ち主：act bot 1932 で、去った手の十五人が川上の (151,-40) で path のまま二百十六〜二百七十一秒立ち尽くしていた（止まりの記録 三件）。
      //   帰った手は戦に残さない：東へ百二十五歩を越えて本人から六十歩より遠い者から、見えない所で戦の外へ出す（百二十秒を過ぎたら、遠い者は場所を問わず）。
      const A = rt.army, t0 = rt.t;
      const leave = () => {
        if (rt.over) return;
        const P = rt.player.u?.pos;
        for (const u of g.units.slice()) {
          if (u.gone || !u.alive) continue;
          const far = !P || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 60;
          if (!far || (u.pos.x < 125 && rt.t - t0 < 120) || tdSeen(rt, u)) continue;   // 12/25 映っている兵は消さない
          if (u.mesh) rt.scene.remove(u.mesh);
          const i = A.units.indexOf(u); if (i >= 0) A.units.splice(i, 1);
          u.alive = false; u.gone = true; u.evacuatedWound = true;
        }
        // 組の名簿からは抜かない（空の組を作らない。倒れた者と同じく alive=false で数えられない）
        if (g.units.some((u) => u.alive && !u.gone)) rt.after(2, leave);
      };
      rt.after(20, leave);
    });
    yield 1; rt.after(14, () => {
      if (F.ending || rt.over || F.step !== 0) return;
      tedoAside(rt, '組頭', k1444s() ? '殿はわしらが務めるぞ' : '秀吉様は退かれた。殿はわしらが務めるぞ');
    });
    // 0〜3分：七尾落城の報せの後、物見と荷駄の焼き捨て（tedorigawa/nanao.js）。済んだら退き始め
    rt.after(22, () => {
      if (F.ending || rt.over || F.step !== 0) return;
      if (rt.G.lord) return this.retreat(rt);
      if (!F.paceNanao) F.paceNanao = installNanao(rt, { next: () => this.retreat(rt) });
    });
    // 12/19 クラウド手取川の持ち主（重さ・K564）：進軍の序（march_prologue.js）の間は def.update が止まり tedoMemCap が回らない。
    //   携帯の見なし（描かず）で序の百秒、生きた兵が 292〜296（上限 250。序の『行軍の列』二十五人が上に乗る）のままだった。
    //   序の間も半秒ごとに同じ上限の間引きを回す（遠い待ちの組だけ。開戦の一コマ目に同じ間引きが入るのを序の初めへ早めるだけ）。?k1219pro=0 で前
    yield 1; if (!/[?&]k1219pro=0/.test(globalThis.location?.search || '')) {
      const proCap = () => { if (rt.over || rt.t > 0 || rt._prologue?.done) return; if (rt._prologue) tedoMemCap(rt, 0.5, realCapOf(rt.def)); rt.after(0.5, proCap, true, true); };
      rt.after(0.2, proCap, true, true);
    }
  },

  // ① 渡り口まで退く
  retreat(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step >= 1) return;
    // 物見と荷駄の段（tedorigawa/nanao.js）が済むまで待つ（追手が早く見えても、先にこの段を始める）
    if (!rt.G.lord && !F.nanaoDone) { if (!F.paceNanao) F.paceNanao = installNanao(rt, { next: () => this.retreat(rt) }); return; }
    F.step = 1; F.stepT = rt.t;
    if (!rt.G.lord) F.paceKonzatsu = installKonzatsu(rt, { dress, ODA, UESUGI, FORD, next: () => { F.konzatsuPursue?.(); F.konzatsuPursue = null; this.rearguard(rt); } });   // 3〜6分：増水と渡り口の混雑
    rt.setPhase('retreat'); rt.objProgress('main', '');
    rt.unmark('shiba');
    // 本陣からの退きの下知。札の自動合図の待ち時間には任せない。
    // 旗へ早く着くと使番の報せは段替わりで消える。退く理由を下知に継ぐ。
    const retreatOrder = F.nanaoHeard ? '退き太鼓じゃ！　北岸の篝火へ退け！' :
      '七尾城は落ちた！　北岸の篝火へ退け！';
    F.nanaoHeard = true;
    // 追手に早く出会い、集合の法螺がまだ響く時も、台詞は退き太鼓を待つ。
    tedoSignal(rt, 'nobiki', F.shibaU.pos, 0.8, F.shibaU,
      ['柴田勝家', retreatOrder, 4]);
    // 12/11 kaito 紙18「〜の後を歩け等、意味の分からない任務をやめる」：組頭に続けではなく、行く所だけを言う。?k1211td=0 で前
    rt.obj('main', /[?&]k1211td=0(&|$)/.test(location.search) ? '殿は組頭に続き、北岸の篝火へ退け' : '殿は北岸の篝火へ退け', 'main');
    // 11/10 指示書：上杉が動いた事を、姿より先に音で知らせる（遠い法螺・早鐘・馬蹄・雷）。
    if (!rt.G.lord) {
      const far = (t, fn) => rt.after(t, () => { if (!F.ending && !rt.over && rt.player.u.alive) fn(); });
      far(5, () => sfx('horagai', 0.3));
      far(8, () => sfx('kane', 0.25));
      far(10, () => sfx('kane', 0.22));
      far(12, () => sfx('hooves', 0.35));
      far(13.5, () => tedoAside(rt, '足軽', '……来たぞ。', 2.5));
      far(18, () => sfx('thunder', 0.5));
    }
    // 組の行き先・印・到着の判定を、最初に守る持ち場へそろえる。
    // 救助・騎馬・荷の任務中は、その行き先を先に示す。篝火の印へ着いても段はまだ進めない。
    rt.marker('ford', () => F.paceKonzatsu && !F.konzatsuDone ? null : RG, '北岸の篝火', { h: 2, guideRadius: 7 });
    rt.zone('ford', RG.x, RG.z, 7);
    F.shiba.formation = 'column'; F.shiba.colW = 2;
    // 初めの陣の場所だけを固定する。退く列は小屋を避けて持ち場を詰める。
    F.shiba.fixed = false; F.shiba.retreatOnly = false;
    F.shiba.order = 'move'; F.shiba.dest = { x: -8, z: -38 }; F.shiba.speed = 2; F.shiba.aggro = 5;
    F.shiba.onArrive = (g) => { g.order = 'hold'; g.facing = Math.PI; g.formation = 'yari'; g.width = 10; };
    F.rear.order = 'move'; F.rear.dest = RG; F.rear.onArrive = (g) => { g.order = 'hold'; g.facing = Math.PI; };
    // 雨と川の音で下知が届かず、一手は止まり、一手は横へ走る。
    messengerNews(rt, rt.player.u, '川音で声が届かぬ！　北岸の篝火へ集まれ！');
    F.others[0].order = 'hold'; F.others[0].morale = 55;
    F.others[1].order = 'move'; F.others[1].dest = { x: 60, z: -44 }; F.others[1].speed = 3.2; F.others[1].morale = 45;
    F.others[1].onArrive = (g) => { g.order = 'hold'; };
    F.others.forEach((g, i) => rt.after(8 + i * 14, () => {
      if (F.ending || rt.over) return;
      // 川の中では中央の渡り口を通る。左右へ列を分けるのは南の岸へ上がってから。
      g.fixed = false; g.retreatOnly = true;
      g.order = 'path'; g.path = [[i ? 4 : 0, -44], [i ? 4 : 0, FORD.z], [i ? 4 : 0, SOUTH.z], [SOUTH.x + (i ? 16 : -16), SOUTH.z + 20], [SOUTH.x + (i ? 20 : -20), 90]];
      // 12/26 21時 クラウド 手取川の持ち主（act bot 2024-3 の128秒：段1 の『前田利家の手』足軽が path のまま (5,-39) で二十秒・二回）：
      //   道の (4,-44)→(4,-26) が、殿の持ち場 RG (0,-38) に三段の槍で立つ『柴田の殿』（幅十四＝x −7〜7）の真ん中を抜けていて、槍衾に押し返されて詰まった。
      //   前田の列だけ殿の東の肩（x 10）を回ってから渡り口の列へ入る（兵の数・出し入れ・刻は同じ・?k1226tdmr=0 で前）
      if (i && TD_MAEDA_SKIRT) g.path.splice(0, 1, [10, -44], [10, -31], [4, -28]);
      g.pathIdx = 0; g.speed = 1.8; g.colW = 2; g.formation = 'column'; g.aggro = 0;
      g.onArrive = (q) => { q.order = 'hold'; };
      const lord = g.leader || g.units[0];
      if (sightUnit(rt, lord)) rt.say(i ? '前田利家' : '丹羽長秀', i ? '列を離れるな！　手負いも連れて渡るぞ！' : '渡り口へ続け！　荷より人を先に通せ！', 4);
      else messengerNews(rt, lord, i ? '前田の兵は渡り口へ！　南岸へ退け！' : '丹羽の兵は渡り口へ退け！');
    }));
    // 大軍も中央の渡り口へ寄せてから縦列で渡す。
    F.main.forEach((m, i) => rt.after(12 + i * 22, () => {
      if (F.ending || rt.over) return;
      m.moveTo(i ? 4 : 0, i ? -76 : -54, 24);
    }));
    for (const h of F.host) h.advance(60, 60);
    for (const h of F.host2 || []) h.advance(45, 50);
    for (const h of F.pursuitBackdrop) h.advance(32, 45);
    // 持ち場へ着くのを待たず追撃する。下知を聞き逃しても、敵が来ないまま止まらない。
    // 11/9：増水と混雑の段（tedorigawa/konzatsu.js）がある時は、その段が済んでから追手を出す（混雑の間に殿の列を削らない）
    const pursue = () => {
    rt.after(4, () => {
      if (F.ending || rt.over || F.step < 1 || F.step > 2) return;
      tedoAside(rt, '組頭', F.step === 1 ? '北から追手じゃ！　北岸の篝火まで退け！' : '北から追手じゃ！　北岸の篝火で槍をそろえよ！', 3.5);
      for (const g of F.northSteps[0].tedoWaves[0].groups) advancePursuit(g, RG, true);
    });
    rt.after(12, () => {
      if (F.ending || rt.over || F.step < 1 || F.step > 2) return;
      for (const g of F.northSteps[F.northSteps.length - 1].tedoWaves[0].groups) advancePursuit(g, RG, true);   // 後続の二の手（謙信の旗本の段を挟んでも同じ隊）
    });
    rt.after(6, () => kenshinRide(rt, 1));
    if (F.fordFoe) advancePursuit(F.fordFoe, RG, true);
    };
    if (F.paceKonzatsu) F.konzatsuPursue = pursue; else pursue();
    messengerNews(rt, rt.player.u, '渡り口が詰まった！　北岸で追手を止めよ！');
    for (const g of rt.squadGroups || []) { g.order = 'move'; g.dest = RG; g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; }; }
  },

  // ② 殿：追手を食い止める
  rearguard(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    if (F.paceKonzatsu && !F.konzatsuDone) return;   // 増水と混雑の段（tedorigawa/konzatsu.js）が済むまで待つ
    F.step = 2; F.stepT = rt.t;
    rt.setPhase('rear'); rt.objProgress('main', '');
    rt.unmark('ford'); rt.unzone('ford');
    rt.banner('北の岸の殿', '雨の闇に向け、槍をそろえる');
    rt.objRemove('main');
    F.waves = [];
    koeiBreak(rt);
    // 近くの兵は準備時の備えから来る。接触の時に別の大軍を湧かせない。
    // 殿の持ち場は狭い。槍と弓で、渡る時を稼ぐ
    depthStart(rt, tedoCtx(rt), F.northSteps, () => this.cross(rt));
  },

  // ③ 川を渡る
  cross(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t;
    // 11/21 クラウド 手取川の持ち主（act bot「北の後衛 ord=attack n=1 at(-14,-12) 兵=woundOut」が渡りの段から百五十秒、川の中に立ち尽くした）：
    //   崩れの下知の前に生き残りだけになった北の後衛も、渡りの段に入ったら本隊と同じく浅瀬を渡って南岸へ退く。
    const kg = F.koei;
    if (kg?.count && !kg.routed && kg.order !== 'path') {
      kg.tedoBroke = true; kg.fixed = false; kg.retreatOnly = true; kg.noHunt = true; kg.focus = null;
      kg.aggro = 0; kg.seekRange = 0; kg.formation = 'column'; kg.colW = 2; kg.speed = 3.4; kg.arriveNoncombat = true;
      const c = kg.center();
      kg.order = 'path'; kg.path = (c.z < FORD.z ? [[-7, FORD.z - 1]] : []).concat([[0, Math.max(c.z, FORD.z + 6)], [2, SOUTH.z], [SOUTH.x - 14, SOUTH.z + 22]]); kg.pathIdx = 0;
      kg.onArrive = (q) => { q.order = 'hold'; };
      for (const u of kg.units) if (u.alive) { u.target = null; u.atk = null; u.watch = null; u.moveTo = null; u.noTarget = true; if (u.woundOut) u.woundOut.stay = false; }
    }
    // 12/05 クラウド 手取川の持ち主（act bot 0528：布陣図の『丹羽長秀の後備え 西 一』『柴田の旗本の後ろ 東 一』が斬り合いで一人だけ残り、
    //   北岸の奥 (27,-122)・(15,-117) に 281〜466秒立ち尽くした）：渡りの段に入ったら、北岸に残る一〜三人の織田の組も浅瀬を渡って南岸へ退く（史実：殿の後は皆渡った）。
    for (const g of rt.army.groups) {
      if (g.team !== rt.player.u.team || g.isPlayerSquad || g.routed || g.retreatOnly || !g.count || g.count > 3 || !/の後備え|の旗本の後ろ|の備 |の後詰/.test(g.name || '')) continue;
      const c = g.center();
      if (c.z > FORD.z - 4) continue;
      g.fixed = false; g.retreatOnly = true; g.noHunt = true; g.focus = null; g.aggro = 0; g.seekRange = 0;
      g.formation = 'column'; g.colW = 2; g.speed = 3; g.arriveNoncombat = true;
      g.order = 'path'; g.path = [[c.x < 0 ? -7 : 7, FORD.z - 1], [c.x < 0 ? -2 : 2, SOUTH.z], [SOUTH.x + (c.x < 0 ? -18 : 18), SOUTH.z + 24]]; g.pathIdx = 0;
      g.onArrive = (q) => { q.order = 'hold'; };
      for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.watch = null; u.moveTo = null; }
    }
    // 深手で段を中断した時も、古い持ち場の旗・輪・行き先を残さない。
    if (F.dp) F.dp.on = false;
    F.postFlag.visible = false;
    rt.unmark('dp'); rt.unzone('dp');
    // 南岸用の追手は南岸の防戦で出す。手負いの渡河中に先回りさせない。
    rt.unmark('shiba');
    for (let i = 0; i < RETREAT_LINES.length; i++) rt.unmark('line' + i);
    releaseShibata(rt, true);
    // 11/10 指示書：謙信は北岸の高みで止まり、渡る織田をただ見る（川へは来ない）。
    kenshinRide(rt, 2);
    // 11/18 クラウド：南岸の追手は北の闇（z -84）で待ったままだと、南岸の殿の段が始まってから百歩余りを歩き、
    //   段の初めの三、四十秒は南岸に敵が一人も来なかった（200秒の写真・本人の三十歩内の上杉1）。
    //   渡る間に北の水際（渡り口の北十八歩）まで寄せて待たせる。狙いは付けず、川へは段の下知まで入れない。
    // 12/19 08:50 UTC クラウド手取川の持ち主（act bot --mobile 描かず 0832・0834：渡りの段の入り 244・305秒に倒れた。
    //   段の入りに本人がまだ北の水際 (9〜28,−18〜−37) にいる間に、南岸・退き道の段の追手『西へ回る上杉勢』『追いすがる上杉の殿』が
    //   渡り口の北十八歩（本人の十歩余り）へ着いて本人を斬った＝出番の前の追手が本人を囲む）：寄せるのは本人が浅瀬へ入ってから（二十五秒で必ず）。?k1219tdbw=0 で前
    F.tdBankWalk = () => {
      F.tdBankWalk = null;
      (F.pursuit || []).filter((g) => g.tedoBank === 1 && !g.tedoActive && g.count && !g.routed).forEach((g, i) => {
        const x = 2 + (i % 2 ? 1 : -1) * (6 + (i >> 1) * 7);
        g.fixed = false; g.order = 'move'; g.speed = 4.2; g.formation = 'column'; g.colW = 3;   // 奥の闇（z -114）から七十歩を早足で
        g.dest = { x, z: FORD.z - 18 };
        g.onArrive = (q) => { q.order = 'hold'; q.anchor.x = x; q.anchor.z = FORD.z - 18; q.facing = 0; q.formation = 'yari'; };
      });
    };
    if (!TD_BANKWALK) F.tdBankWalk();
    // 北岸の追撃は水際まで。川では濁流を越え、南岸では別の追手を迎える。
    // 近い二組を渡らせると、手負いの本人が川の中で囲まれ続けていた。
    const chasers = (F.pursuit || []).filter((g) => g.tedoActive && !g.routed && g.count && !g.tedoBow && !g.tedoBank);
    if (F.fordFoe?.count && !F.fordFoe.routed) chasers.push(F.fordFoe);
    chasers.forEach((g, i) => {
      g.noHunt = true; g.tedoRelieved = true;
      g.order = 'path'; g.formation = 'yari'; g.speed = 3;
      // 11/17 K358：退き太鼓の後も水際の追手が本人を囲み続け、渡り口の十歩手前で手負いのまま倒れた（act bot 3回）。
      //   追手は八秒、岸の持ち場へ下がる間は新たに斬り掛からない（史実も謙信は川へは追わない）。その後は岸の際だけを守る。
      g.aggro = 0; g.seekRange = 0; g.focus = null;
      tdAfterDry(rt, 8, () => { if (!g.routed) { g.aggro = 3; g.seekRange = 3; } });
      // 北岸の案内（中央の浅瀬へ寄る道）に騎馬と槍列を並べない。
      // 隊ごとに両脇へ分け、渡り口までの十歩を空ける。追撃の強さは変えない。
      const bankX = (i % 2 ? 1 : -1) * (22 + Math.floor(i / 2) * 12);
      g.path = [[bankX, FORD.z - 16]]; g.pathIdx = 0;
      g.onArrive = (q) => { q.order = 'hold'; q.facing = 0; q.anchor.x = bankX; q.anchor.z = FORD.z - 16; };
      for (const u of g.units) {
        u.target = null; u.pullUntil = rt.army.time; u.watch = null; u.moveTo = null;
      }
      g.signalSerial = (g.signalSerial || 0) + 1;
    });
    for (const g of F.rearFriends) if (!F.crossGroups.includes(g)) F.crossGroups.push(g);
    if (!F.crossGroups.includes(F.rgun)) F.crossGroups.push(F.rgun);
    // 追撃の表に無い上杉の備え（共通の新手・岸の備え）も、本人の二十歩内にいる物は同じ八秒だけ新たに斬り掛からない。
    {
      const pu = rt.player.u.pos;
      for (const g of rt.army.groups || []) {
        if (!g || g.team !== 1 || !g.count || g.routed || chasers.includes(g)) continue;
        if (!g.units.some((o) => o.alive && Math.hypot(o.pos.x - pu.x, o.pos.z - pu.z) < 20)) continue;
        const keep = { aggro: g.aggro, seek: g.seekRange };
        g.aggro = 0; g.seekRange = 0; g.focus = null;
        for (const o of g.units) if (o.alive && o.target === rt.player.u) { o.target = null; o.pullUntil = rt.army.time; }
        tdAfterDry(rt, 8, () => { if (!g.routed && g.aggro === 0) { g.aggro = keep.aggro; g.seekRange = keep.seek; } });
      }
    }
    // 11/17 K358 照らし直し（cloud-07・200秒の写真）：渡る段で本人が南を向くと、南岸は滝川の本陣が遠くにあるだけの空の河原で、
    //   三万の退き口に見えなかった（柴田の手は五人まで減っている）。南岸の篝火の後ろに、渡りを受け取る柴田の後続の本物の塊（二十四人・旗）を置く。
    //   一度だけ・北を向いて構えるだけ（追手が岸へ来た時だけ応じる）。本物の兵の数は始まりより少ないまま。
    if (!F.southWall) {
      // 南岸の篝火で北（川）を向く本人の左右の水際に二つ。浅瀬の出口（x≈2）は空ける。
      // 11/19 08:55 UTC クラウド 手取川の持ち主（描かずの数え・中学生と歴史好き bot）：z 22 の置き場は川の中（深さ 0.5〜1.2）で、
      //   二組とも腰まで水に浸かって槍を構え、前の列は深みへ押し出されて流れに揉まれていた。前の列（三歩北）が膝より浅い所まで南へ下げる。
      const dryZ = (x) => { let z = SOUTH.z - 12; while (z < SOUTH.z - 2 && rt.world.waterDepthAt(x, z - 3) > 0.25) z += 1; return z; };
      F.southWall = [-1, 1].map((sd) => allyGroup(rt, { fixed: true, noRout: true, name: '南岸で受け取る柴田の後続', anchor: { x: 2 + sd * 11, z: dryZ(2 + sd * 11) }, facing: Math.PI,   // 11/18 K365 cloud-32（一枚表③✕・司令塔）：本人の左右（±15・同じ高さ）では北を向く後ろからの写真の外に出て、渡り場が空に見えた。本人の前・水際寄り（±11・12m 北）へ。浅瀬の出口（x≈2 の±5）は空けたまま
        width: 12, aggro: 4, seekRange: 8, formation: 'yari', yariRanks: 3, ...TDQ },
        dress([{ type: 'samurai', n: 1, o: { horse: sd > 0, flag: sd > 0 ? 'kari' : 'oda' } }, { type: 'ashigaru', n: memN(9) }, { type: 'gun', n: 2 }], ODA)));
      for (const g of F.southWall) if (g) { g.fire = false; g.noAI = true; g.order = 'hold'; g.defMult = 1.8; }   // 11/18 クラウド：水際の二塊が南岸の段の半ばで一人ずつまで討たれ本人が孤立した→槍を揃えて受ける列は固く   // 雨で火縄が湿る（上の柴田勢と同じ）。隊の判断で持ち場を離れて北へ斬り込まない（11/18 200秒の写真で岸から消えていた）
      // 南岸で南（退く先）を向いた時も空の野にしない：篝火の二十歩ほど南・退き口の旗へ走る道の西脇に、退いて列を組み直す柴田の本隊の塊（二十四人・旗）。
      const main = allyGroup(rt, { fixed: true, noRout: true, name: '南岸で列を組み直す柴田の本隊', anchor: { x: SOUTH.x - 17, z: SOUTH.z + 24 }, facing: Math.PI,
        width: 14, aggro: 3, seekRange: 6, formation: 'yari', yariRanks: 3, ...TDQ },
        dress([{ type: 'samurai', n: 1, o: { horse: true, flag: 'kari' } }, { type: 'samurai', n: 1, o: { flag: 'oda' } }, { type: 'ashigaru', n: memN(18) }, { type: 'gun', n: 4 }], ODA));
      if (main) { main.fire = false; main.noAI = true; main.order = 'hold'; F.southWall.push(main); }
    }
    // 本人が渡る時、前の濁流の中を先に渡る味方の列（本物十八人）。浅瀬の西寄り（x≈-3）を南へ歩き、南岸で列を組む。
    //   指示書「馬・槍・旗が川へ…前に濁流・後ろに上杉・味方は川へ」。渡り口の中央（x≈2）は本人のために空ける。
    if (!F.fordColumn) {
      // 浅瀬の中央（x≈2）を本人のために空け、西（x≈-4）と東（x≈9）の二列で渡らせる（11/18 東の列を足した：川の中が一列だけで三万の退き口に見えなかった）。
      F.fordColumn = [[-4, -10, -5, 'kari'], [9, -14, 13, 'oda']].map(([x, z, sx, flag]) => {   // 上がった先は南岸の篝火の本人の左右（x -5・13）
        // fixed で出す：fixed でないと隠れ場（hiddenFrom）へ回され、南岸（z≈25）に湧いて川を北へ戻ってから渡っていた（11/18 クラウド）。
        const g = allyGroup(rt, { fixed: true, noRout: true, name: '濁流を渡る柴田の列', anchor: { x, z }, facing: 0, width: 4,
          aggro: 0, seekRange: 0, formation: 'column', colW: 3, ...TDQ },
          dress([{ type: 'samurai', n: 1, o: { horse: true, flag } }, { type: 'ashigaru', n: memN(15) }, { type: 'gun', n: 2 }], ODA));
        if (g) {
          g.fixed = false; g.fire = false; g.retreatOnly = true; g.noHunt = true; g.noAI = true;
          // 11/18 クラウド：上がった後は篝火の十歩南（z≈44）で後ろ向きに立ち、南岸の殿の段で本人の十歩内の味方が三〜五人だった。
          //   本人の左右の水際（篝火の高さ）で北を向く槍の列に組み直し、寄せる上杉に応じる。
          g.order = 'path'; g.path = [[x, 4], [sx, SOUTH.z - 3]]; g.pathIdx = 0; g.speed = 1.3;
          g.onArrive = (q) => {
            q.order = 'hold'; q.facing = Math.PI; q.anchor.x = sx; q.anchor.z = SOUTH.z - 3;
            q.formation = 'yari'; q.yariRanks = 3; q.width = 7;
            q.retreatOnly = false; q.aggro = 3; q.seekRange = 6;
            q.defMult = 1.8;   // 南岸の殿の段の四十秒で十九人が四人まで討たれ、段の終わりに本人が一人で上杉に囲まれた。水際で槍を揃えて受ける列は固く
          };
        }
        return g;
      });
    }
    // 振りかけの刃は退き太鼓の一瞬で止まらない。二秒だけ本人への打ち込みを鎧で受ける。
    // 11/19 クラウド 手取川の持ち主（act bot 0134：命42で渡りの段に入り、三秒後から囲む足軽と騎馬の刃で十三秒目に倒れた）：命が半ばを切って入った時は四秒受ける
    rt.player.u.graceUntil = Math.max(rt.player.u.graceUntil || 0, rt.army.time + (rt.player.u.hp < rt.player.u.maxHp * 0.5 ? 4 : 2));
    // 11/18 23:40 手取川の持ち主（act bot 210秒 渡りの段の入りで倒れた・命35で北岸 (10,-57) から渡る背に謙信の旗本の槍67・旗本の騎馬36の刃）：
    //   七割の倍は初めに置いた追手（先手・騎馬・二の手）だけで、三つ目の持ち場で湧く謙信の旗本には付いていなかった。
    //   渡りの段に入った時、本人への倍を持たない上杉の隊にも同じ「命四割を切ったら七割」を付ける（南岸の段・味方への刃は素のまま）。
    tedoCrossDmg(rt);
    rt.setPhase('cross'); rt.objRemove('dp'); rt.objProgress('main', '');
    for (let i = 0; i < 3; i++) rt.unmark('w' + i);
    if (!F.failedHold && !F.lineBroken) rt.award((t) => t.side.push('殿を務め、追手を食い止めた'), '殿を務めた');
    // 本隊が川の中なら、殿の残り人数だけで「味方は渡った」と知らせない。
    const stillCrossing = F.mainCross < 100 || F.crossRemaining > 0;
    rt.banner(F.woundedRetreat ? '手負いは浅瀬へ退け' : F.lineBroken ? '殿の列が切れた' : stillCrossing ? '殿も退け' : '残る味方は渡った', F.woundedRetreat ? '持ち場へ戻らず、組と南岸へ渡れ' : F.lineBroken ? '持ち場を捨て、南岸へ渡って生きて退け' : stillCrossing ? '旗の間を渡れ。南岸で味方を迎えよ' : '殿も渡れ。浅瀬にも濁流が走る');
    rt.obj('main', F.woundedRetreat ? '手負いは浅瀬を渡り、南岸へ退け' : F.lineBroken ? '浅瀬を渡り、南岸へ退け' : '浅瀬を渡り、南岸の篝火へ退け', 'main');
    // 渡る下知は札と台詞で伝える。古い持ち場へ戻す補足は残さない。
    rt.objectives.find((o) => o.id === 'main').cue = '';
    const crossOrder = F.woundedRetreat ? '持ち場へ戻るな。組と浅瀬を渡れ！' : F.lineBroken ? '押し返すな！　組と幟の間へ退け！' : F.failedHold ? '持ち場へ戻るな！　組と浅瀬を渡れ！' : F.crossRemaining ? '殿も渡れ。南岸で遅れた者を迎えよ！' : 'よう持ちこたえた。殿も浅瀬を渡れ！';
    tedoSignal(rt, 'nobiki', FORD, 0.8, F.shibaU,
      ['組頭', '退き太鼓じゃ！　' + crossOrder, 4]);
    // 11/10 指示書：濁流を前に味方が止まる→後ろから上杉の鬨→「これを渡るしかない。」
    if (!rt.G.lord) {
      tedoAside(rt, '足軽', 'これを……渡るのか。', 2.5);
      rt.after(7, () => { if (!F.ending && !rt.over) { rt.army.play?.('toki', { x: FORD.x, z: FORD.z - 34 }, 1.2); sfx('toki', 0.5); } });
      rt.after(8.5, () => tedoAside(rt, '組頭', 'この川を渡るしかない。', 3));
    }
    // 負傷や包囲の案内もこの退き道へそろえ、北岸へ戻さない。
    rt.marker('crossing', () => crossingTarget(rt), () => {
      crossingTarget(rt);
      return crossingRoute(rt);
    }, { h: 2, guideArea: 'retreat', guideRadius: 0.75 });
    crossingTarget(rt);
    F.crossRoute = crossingRoute(rt); F.crossRouteAt = rt.t + 8;
    rt.zone('south', SOUTH.x, SOUTH.z, 8);
    F.rear.fixed = false; F.rear.retreatOnly = true;
    if (F.rgun) { F.rgun.fixed = false; F.rgun.retreatOnly = true; }
    F.rear.order = 'path'; F.rear.path = [[FORD.x, FORD.z], [SOUTH.x, SOUTH.z + 6]]; F.rear.pathIdx = 0; F.rear.speed = 2; F.rear.formation = 'column'; F.rear.colW = 2; F.rear.onArrive = (g) => { g.retreatOnly = false; g.order = 'hold'; g.facing = Math.PI; };
    for (const g of rt.squadGroups || []) {
      g.fixed = false; g.retreatOnly = true; g.order = 'path';
      g.path = [[2, FORD.z], [2, SOUTH.z], [SOUTH.x, SOUTH.z + 8]]; g.pathIdx = 0;
      g.speed = 2; g.formation = 'column'; g.colW = 2;
      g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; q.formation = 'yari'; q.yariRanks = 2; q.anchor.x = SOUTH.x + 12 + (q.id % 3) * 10; q.anchor.z = SOUTH.z + 12; };
    }
    for (const h of F.host) h.advance(40, 30);
    for (const h of F.host2 || []) h.advance(20, 30);
    if (F.rgun && F.rgun.count) { const g = F.rgun; g.order = 'path'; g.path = [[FORD.x + 4, FORD.z], [4, SOUTH.z], [SOUTH.x + 8, SOUTH.z + 4]]; g.pathIdx = 0; g.speed = 2; g.formation = 'column'; g.colW = 2; g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; }; }
  },

  // 南の岸に着いたら：遅れた列と殿が渡るまで岸を支える
  south(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    if (F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 4; F.stepT = rt.t;
    F.faceFord = { t0: rt.t };
    rt.setPhase('south');
    // 北岸を支えられなくても、実際に退いてから失敗の結果へ進む。
    if (F.failedHold) { this.lose(rt); return; }
    if (!F.crossGroups.includes(F.rear)) F.crossGroups.push(F.rear);
    if (F.rgun && !F.crossGroups.includes(F.rgun)) F.crossGroups.push(F.rgun);
    for (const g of rt.squadGroups || []) if (!F.crossGroups.includes(g)) F.crossGroups.push(g);
    F.crossCheckT = 0;
    rt.unzone('south');
    rt.unmark('crossing');
    rt.objRemove('main');
    // 南岸の殿の後、追手を振り切る段（tedorigawa/furikiru.js）を挟んで勝ちへ
    depthStart(rt, tedoCtx(rt), F.southSteps, () => {
      if (F.failedHold || !rt.player.u.alive) return this.win(rt);
      F.paceFurikiru = installFurikiru(rt, { dress, UESUGI, SOUTH, FORD, next: () => this.win(rt) });
    });
  },

  lose(rt) {
    const F = rt.flags;
    // 移動の刻限と持ち場の失敗はこの戦の下知。敵を見ずに遠くへ逸れても終わらせる。
    const missedOrder = F.failedHold;
    if (!missedOrder && !rt.canFailMission()) return;
    if (F.ending) return;
    F.ending = true; if (F.dp) F.dp.on = false; rt.tracker.main = false;
    rt.setPhase('end'); rt.objRemove('dp');
    rt.unmark('crossing');
    rt.unmark('south'); rt.unzone('south'); rt.unmark('dp'); rt.unzone('dp'); rt.unmark('ford'); rt.unzone('ford'); rt.unmark('shiba');
    for (let i = 0; i < RETREAT_LINES.length; i++) rt.unmark('line' + i);
    const reason = F.failedHold ? F.holdReason || '殿の列が崩れた。残る味方と退け' : F.step === 1 ? '北岸の持ち場へ間に合わなかった' : F.step === 3 ? '刻限までに南岸へ渡れなかった' : F.crossed < Math.ceil(F.crossInitial * 0.6) ? '渡った味方が少なく、列を支えられなかった' : F.crossRemaining > 0 ? '渡れない味方が残った。退き口を守れなかった' : '南岸の持ち場を保てなかった';
    rt.obj('main', reason, 'main'); rt.objFail('main');
    rt.banner('渡り口を支えられなかった', reason);
    // 決着で戦の時計が止まっても、直前の早打ちや鉦が終わってから退き太鼓を継ぐ。
    const endSignalWait = tedoEndSignal(rt, F.step >= 4 ? SOUTH : F.step >= 3 ? FORD : RG, 0.8,
      '支えきれぬ。残る味方と退け！　敵に背を見せるな！');
    // 渡河までがこの戦の退き口。決着後に共通の追撃で列を組み替えない。
    rt.finish({ scriptedEnd: true, failureReason: reason }, Math.max(8, endSignalWait + 8));
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    // 命切れから生存の印が落ちるまでの間も、生還の締めへ入れない。
    if (!rt.player.u.alive || rt.player.u.hp <= 0 || rt.result?.down) return;
    if (F.failedHold) { this.lose(rt); return; }   // 南岸の持ち場を守り切った後に追手を追って岸を離れても、勝ちを取り消さない
    F.ending = true;
    // 退き口まで逃げ切った後の三十秒は、追撃の狙いを余韻へ持ち越さない。
    // 敗走にはせず、南へ出た上杉の先手だけ浅瀬を通して北岸へ戻す。
    // 11/17 K358：南の退き口で列を組み直した七秒後、余韻の間に「上杉の脇備えの将の備え」に討たれた（act bot 323秒）。
    //   追撃の表に無い上杉の備えも、南岸へ出ている物は同じく川へ引き返させる。
    const tedoFoes = new Set([...(F.pursuit || []), F.fordFoe]);
    for (const g of rt.army.groups || []) if (g && g.team === 1 && g.units?.some((u) => u.alive && !u.gone && u.pos.z > FORD.z)) tedoFoes.add(g);
    rt.player.u.graceUntil = Math.max(rt.player.u.graceUntil || 0, rt.army.time + 3);
    for (const g of tedoFoes) if (g && g.count && !g.routed) {
      g.focus = null; g.noHunt = true; g.fixed = false; g.retreatOnly = true;
      g.aggro = 0; g.seekRange = 0;
      if (g.units.some((u) => u.alive && !u.gone && u.pos.z > FORD.z)) {
        const c = g.center();
        g.order = 'path'; g.formation = 'column'; g.colW = 3;
        g.path = c.z > SOUTH.z - 4 ? [[4, SOUTH.z - 4], [3, FORD.z + 10], [FORD.x + 6, FORD.z - 8]] :
          [[FORD.x + 6, FORD.z - 8]];
        g.pathIdx = 0;
        g.onArrive = (q) => { q.order = 'hold'; q.facing = 0; };
      } else {
        const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z;
        g.order = 'hold'; g.onArrive = null;
      }
      for (const u of g.units) if (u.alive) {
        u.target = null; u.pullUntil = rt.army.time; u.watch = null; u.moveTo = null;
      }
    }
    rt.setPhase('end'); rt.objRemove('dp');
    const regroup = tedoRegroupTarget(rt);
    rt.obj('main', regroup ? regroup.action : '手負いを連れて南へ退け', 'main');
    if (regroup) rt.marker('regroup', regroup, regroup.label, { h: 3, guideAlways: true, guidePriority: 450 });
    rt.unmark('south'); rt.unzone('south');
    rt.objDone('main');
    // 決着後は戦の更新と rt.t が止まる。待機中の太鼓は終幕の時計へ渡す。
    // 本陣へ遠ざけず、渡り終えた殿と同じ南岸の兵から最後の下知を継ぐ。
    const endSignalWait = tedoEndSignal(rt, SOUTH, 0.5, '手負いを連れ、南へ退け！');
    // 八割の渡河で後続へ任せる時も、まだ渡っている生存者を討死と知らせない。
    rt.banner('手取川を渡った', F.crossStranded > 0 ? '北岸に渡れぬ味方が残る。殿は南へ退く' : F.crossRemaining > 0 ? `渡る味方はあと${F.crossRemaining}人。後続に任せ、殿は南へ退く` : F.crossed < Math.ceil(F.crossInitial * 0.6) ? '戻らぬ味方は多い。北岸は上杉の手にある' : '殿は南へ退く。北岸には上杉の旗が残る');
    // 退く下知は最後の太鼓が届いてから。ここで同じ下知を先に重ねない。
    // 戦功と織田軍の勝敗を分ける。史実の札は台詞と時間をずらす。
    // 決着の後は戦の時計が止まるので、謙信の声はすぐに出す（上杉が戦場を制す）。
    rt.say('上杉謙信', '敵は退いた。兵をまとめよ', 4);
    rt.after(4, () => { if (!rt.over && rt.player.u.alive && rt.player.u.hp > 0 && !rt.result?.down) rt.banner('上杉が手取川を制した', '織田勢は退いた。雨の北岸に上杉の旗が残る'); });
    // 11/6 critic60：負け戦の締め。勝家が南岸に兵を残して退く（十月三日、御幸塚・大聖寺に守りを置いて帰陣）。
    rt.after(8, () => { if (!rt.over && rt.player.u.alive && rt.player.u.hp > 0 && !rt.result?.down) rt.say('柴田勝家', 'この戦は負けじゃ。御幸塚に兵を残し、退くぞ', 4); });
    // 殿の成功で上杉軍を敗走させず、南岸へ退いた結末を保つ。
    installYoin(rt, { FORD });   // 約30秒の余韻（tedorigawa/yoin.js）
    // finish は直ちに over を立て、勝家の下知と余韻の声を止めてしまう。
    // 退く場面の間は操作と音声を保ち、最後の声が終わってから結果へ進む。
    rt.after(Math.max(YOIN_SEC, endSignalWait + 8), () => {
      if (rt.over || !rt.player.u.alive || rt.player.u.hp <= 0 || rt.result?.down) return;
      // 共通の目標完了処理にも、余韻の途中で勝ちを締めさせない。
      rt.award((t) => { t.main = true; t.special = { label: '手取川の殿を務め、生きて渡った', pts: 20 }; }, '殿の働き・手取川を渡った');
      rt.unmark('regroup');
      rt.finish({ scriptedEnd: true }, 0.1);
    });
  },

  update(rt, dt) {
    const F = rt.flags;
    // 11/21 cloud-06（司令塔：K474 の act bot で89秒 退きで上杉の物見の騎馬・足軽に囲まれて倒れた）：本人が深手で三人以上に囲まれたか撃たれ続けたら、近い味方の組を本人の横へ寄せて守らせる
    //   （共通の sideGuard・guard_refill.js。敵は弱めない・兵は足さない）
    sideGuard(rt, { key: '_tdGdT', shot: true });
    // 重傷の決着とやり直しは共通の処理へ渡す。倒れた本人へ次の下知を出さない。
    if (!rt.player.u.alive || rt.player.u.hp <= 0) {
      if (!F.downOrdersCleared) {
        F.downOrdersCleared = true; F.ending = true;
        if (F.dp) F.dp.on = false;
        rt.tracker.main = false;
        for (const id of ['main', 'dp', 'konzatsu', 'konzatsu2', 'konzatsu3']) rt.objRemove(id);
        // 物見・救援・最後の退却で追加した印も、倒れた後の下知として残さない。
        for (const id of ['shiba', 'ford', 'dp', 'south', 'shallow', 'crossing',
          'nanaoLook', 'nanaoCargo', 'konzatsuW', 'konzatsuR', 'konzatsuC', 'furikiru', 'furikiruC', 'regroup']) { rt.unmark(id); rt.unzone(id); }
        for (let i = 0; i < RETREAT_LINES.length; i++) rt.unmark('line' + i);
        F.postFlag.visible = false;
        // 倒れた処理は一度だけ。共通側が先に知らせた重傷を呼び直さない。
        // 再試行の札が閉じた後も、決着までの時計を進める。
        if (!rt.over && !rt.retryOpen) rt.playerDown();
      }
      return;
    }
    // 11/29 04:15 クラウド手取川の一時間の持ち主（K582 act bot 0402 の★ 298・314秒：手負いで退く鬼小島弥太郎（mustLive・woundOut・命13/170）が、
    //   狙われぬ印（noTarget）を何かに外され本人の一〜二歩で打たれ続け、よろめき（stagger）が切れず退けずに十六秒立った）：
    //   手負いで退く名のある敵は、一秒に一度 狙われぬ印を戻す（退く道を空ける・討たれぬ将を刺し続けない）
    if ((F._tdWoT = (F._tdWoT || 0) - dt) <= 0) { F._tdWoT = 1; for (const u of rt.army.units) if (u.woundOut && u.mustLive && u.alive && !u.isPlayer && !u.noTarget && u.team !== rt.player.u.team) { u.noTarget = true; u.target = null; u.atk = null; } }
    tedoIdleFar(rt); tedoMemCap(rt, dt, realCapOf(rt.def));   // K564 11/28：織田編も記憶の多い携帯で本物の兵を上限（250）の内へ（mem_budget 4分 415・山 521 だった）
    // 終幕後に共通の新手が来る間は ending が一時的に外れる。
    // 済んだ南岸の持ち場や追手を再開せず、新手との戦いだけを続ける。
    if (rt._k780j?.ending && !rt._k780j.done) { this.flood(rt, dt); return; }
    // 南岸の寄せに遠い控えが選ばれると、攻撃命令のまま北の陣で敵を待ち続ける。
    // 浅瀬を歩いて持ち場へ向かわせ、着いてから戦わせる。
    if (F.step === 4 && F.dp?.on && rt.t >= (F.tedoApproachAt || 0)) {
      F.tedoApproachAt = rt.t + 2;
      const C = F.dp.cur;
      // 12/13 00:20 UTC クラウド手取川の持ち主（act bot --mobile 描かず 2354：退き道の旗の段 435〜442秒、北の奥から寄せさせた『上杉の後備え 東 一・二』が
      //   段の波の残りに重なり、崩れた本人を囲んで倒した）：渡らせる組（k1212tdpc）と同じく、本人の二十五歩内に上杉が二十人より多い間は
      //   遠い控えを歩かせ始めない（二秒ごとに見直す・兵は足さず減らさず・?k1213tdap=0 で前）
      let crowd = 0;
      if (C?.at && C.at.z > 0 && !/[?&]k1213tdap=0(&|$)/.test(location.search)) {
        const P = rt.player.u.pos, me = rt.player.u.team;
        for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && u.team !== me && Math.abs(u.pos.x - P.x) < 25 && Math.abs(u.pos.z - P.z) < 25 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 25) crowd++;
      }
      if (C?.at && C.at.z > 0 && crowd <= 20) for (const g of C.groups) {
        if (!g.count || g.routed || g.order !== 'attack' || g.tedoApproaching) continue;
        const p = g.center();
        if (p.z >= -40 || Math.hypot(p.x - C.at.x, p.z - C.at.z) < 80) continue;
        g.tedoApproaching = true; g.fixed = false; g.stay = false;
        g.order = 'path'; g.path = [[2, -32], [2, SOUTH.z], [C.at.x, C.at.z]]; g.pathIdx = 0; g.speed = 3;
        g.onArrive = (q) => { q.tedoApproaching = false; q.order = 'attack'; };
      }
    }
    // 12/12 クラウド 手取川の持ち主（天王寺の関所 ✕ 点66：南岸の段 218秒の間、本人の百m 内の上杉 117 のうち斬り合うのは 4。
    //   北岸の段の先手・二の手・騎馬の後続（五十余り）が北岸の持ち場に立ったまま見ているだけだった）：南岸の段の三十秒から二十五秒ごとに、
    //   北岸に残る上杉の組を一つずつ浅瀬を渡らせて南岸の篝火へ寄せる（史実の夜通しの追い討ち・兵は足さず今いる組を動かすだけ）。?tdpush=0 で前
    if (F.step === 4 && !F.ending && !F.paceFurikiru && TD_PUSH && rt.t - F.stepT > 30 && rt.t >= (F.tdPushAt || 0)) {
      F.tdPushAt = rt.t + 25;
      const me = rt.player.u.team;
      // 12/12 22:30 UTC クラウド手取川の持ち主（act bot --mobile 描かず 2203・2215：南岸の段で、渡らせた北岸の『上杉の先手』（馬上の侍大将 一撃 21）や後備えが
      //   段の波の残りに重なり、本人の二十五歩内の上杉が三十人を越えて囲まれ倒れた）：段の波の foeCap と同じく、二十五歩内に上杉が二十人より多い間は
      //   渡らせる組を待たせる（三秒ごとに見直す・兵は足さず減らさず・?k1212tdpc=0 で前）
      let crowd = 0;
      if (!/[?&]k1212tdpc=0(&|$)/.test(location.search)) {
        const P = rt.player.u.pos;
        for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && u.team !== me && Math.abs(u.pos.x - P.x) < 25 && Math.abs(u.pos.z - P.z) < 25 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 25) crowd++;
      }
      if (crowd > 20) F.tdPushAt = rt.t + 3;
      else {
      let best = null, bn = 0;
      for (const g of rt.army.groups) {
        if (g.team === me || g.routed || g.tdPushed || g.isPlayerSquad || g.order !== 'hold' || !g.count) continue;
        const c = g.center();
        if (c.z > FORD.z + 6 || Math.hypot(c.x - FORD.x, c.z - FORD.z) > 90) continue;
        let n = 0; for (const u of g.units) if (u.alive && !u.gone && !u.noTarget) n++;
        if (n > bn) { bn = n; best = g; }
      }
      if (best && bn >= 4) {
        best.tdPushed = true; best.fixed = false; best.stay = false;
        best.order = 'path'; best.path = [[FORD.x, FORD.z - 4], [2, SOUTH.z - 14], [SOUTH.x, SOUTH.z - 4]]; best.pathIdx = 0; best.speed = 3;
        best.onArrive = (q) => { q.order = 'attack'; q.aggro = Math.max(q.aggro || 0, 24); q.seekRange = Math.max(q.seekRange || 0, 24); };
        rt.say('足軽', '上杉が北岸から渡ってくる！　槍を揃えよ！', 3);
      }
      }
    }
    // 11/18 検品（南岸の篝火の段で味方も敵も見えない）：岸へ上がった時は南を向いたまま。渡る味方と北の追手が見える渡り口へ一秒で向き直る。
    if (F.faceFord && !F.ending) {
      const p = rt.player, u = p.u, k = Math.min(1, (rt.t - F.faceFord.t0) / 1.2);
      const want = Math.atan2(FORD.x - u.pos.x, FORD.z - u.pos.z);
      let d = want - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      p.yaw += d * Math.min(1, dt * 6) * (k < 1 ? 1 : 0);
      if (k >= 1 || Math.abs(d) < 0.03) { p.camYawOff = 0; F.faceFord = null; }
    }
    // 命が尽きたコマでは、物見・救援・退却の達成や追加追撃を先に進めない。
    F.paceNanao?.update(dt); F.paceKonzatsu?.update(dt); F.paceFurikiru?.update(dt);
    huntPlayer(rt, dt);
    pressPlayer(rt, dt);
    besidePlayer(rt, dt);
    pressStep(rt, dt);
    if (TD_BREATH) tedoBreath(rt, dt);
    if (TD_LEASH) tedoLeash(rt, dt);
    // 余韻では退いた殿を南岸の持ち場へ戻さず、川と退く列を残す。
    if (rt.flags.ending) { tedoEndingSendBack(rt, dt); this.flood(rt, dt); return; }
    reserveCrossing(rt);
    depthRealCrossing(rt);
    tedoEdgeReturn(rt);
    tedoDeepReturn(rt);
    tedoBowClose(rt);
    if ((rt.flags.step === 3 || rt.flags.step === 4) && !rt.flags.ending && TD_CROSSDMG && (rt.flags.crossDmgAt || 0) <= rt.t) { rt.flags.crossDmgAt = rt.t + 1; tedoCrossDmg(rt); }
    tedoLoneRally(rt);
    tedoRearLone(rt);
    // 11/6 BT：謙信と馬廻は水際の浅瀬まで。斬り合いに釣られて濁流を南岸まで越えない（越えた者は北の水際へ戻す）。
    {
      const F = rt.flags, g = F.kenshinG;
      //   殿の火から東西へ四十歩より遠く（秀吉の手や前田の列など）へも、謙信と馬廻は追い離れない。
      if (g && F.kenshinPhase >= 1 && rt.t >= (F.kenClampAt || 0)) {
        F.kenClampAt = rt.t + 0.5;
        for (const u of g.units) if (u.alive && u.group === g && (u.pos.z > FORD.z + 18 || Math.abs(u.pos.x - 2) > 40)) {
          const back = KENSHIN_WATCH[F.kenshinPhase === 2 ? 1 : 0];
          g.order = 'move'; g.aggro = 0; g.seekRange = 0; g.dest = { ...back };
          g.onArrive = (q) => { q.order = 'hold'; q.facing = 0; };
          for (const v of g.units) if (v.alive) { v.target = v.atk = null; v.charging = false; }
          break;
        }
      }
    }
    // 11/4：旗に着いて使番の報せを聞いたら、すぐ退きを始める（待つだけの目標にしない・AW3）
    if (rt.flags.step === 0 && rt.t > 9 && rt.flags.shibaU && rt.player.u.alive &&
        Math.hypot(rt.player.u.pos.x - rt.flags.shibaU.pos.x, rt.player.u.pos.z - rt.flags.shibaU.pos.z) < 8) tedorigawa.retreat(rt);
    // 11/6 kaito 十二2：本人の見る先の前へ敵味方の組を寄せる作り（frontRig）はやめる。
    //   敵は北、味方は南の渡り口の側に分かれたまま、戦の形（退く・追う）どおりに動かす。
    // 川沿いの上杉勢は開戦四十秒まで崩れない（10/30 測り：弓組に削られ二十秒で崩れて逃げ、25秒の画面から消えた）。その後は普通に崩れる。
    if (F.fordFoe && F.fordFoe.noRout && rt.t > 40) F.fordFoe.noRout = false;
    if (rt.t >= (F.threatScanAt || 0)) {
      F.threatScanAt = rt.t + 0.5; F.nearThreat = false;
      const next = F.tedoQueuedSignal;
      // 持ち場を離れた後に、待っていた古い突撃や集合を鳴らさない。
      // 新しい持ち場の鉦を、古い合図役待ちで塞がない。
      if (next.kind && (next.step !== F.step || next.post !== F.dp?.cur || next.ending !== F.ending)) {
        next.kind = null; next.speech = null;
      }
      if (next.kind && rt.t >= (F.tedoSignalUntil || 0) && rt.t >= (F.tedoCallUntil || 0))
        tedoSignal(rt, next.kind, next.at, next.vol, next.leader, next.speech);
      // 十歩手前では槍の届かない所で列が止まる。先頭が五歩まで
      // 歩いてから攻撃へ替える。後続全員の到着は待たない。
      for (const g of F.pursuit) {
        if (!g.tedoActive || g.routed || g.tedoBow || g.order !== 'move' || !g.dest || g.dest.z > 0) continue;
        if (!g.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut &&
            Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) < 5)) continue;
        g.anchor.x = g.dest.x; g.anchor.z = g.dest.z;
        g.order = 'attack'; g.formation = 'yari'; g.yariRanks = 2; g.onArrive = null;
      }
      let openingThreat = false;
      let allies = 0, foes = 0, pursuitVoice = null, pursuitHorse = null, voiceD = 48, horseD = 40;
      let walkingHorse = null, hoofD = 32;
      const p = rt.player.u.pos;
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.fleeing || u.woundOut || u.noTarget || u.isStruct || u.group?.routed) continue;
        // 出発前の控えに近づいても、追手が迫った知らせや退く下知を先走らせない。
        if (u.group?.tedoFrom && !u.group.tedoActive) continue;
        const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
        // 印の見通しと近くの戦力を分ける。背後や闇の兵も枠に数え、
        // 見回すだけで遠景から兵を足したり、追手の警告を消したりしない。
        if (d < 60) { if (u.team === 0) allies++; else if (u.team === 1) foes++; }
        if (u.team === 1 && d < 25) F.nearThreat = true;
        if (u.team === 1 && d < 12) openingThreat = true;
        // 戦力の数え方は保ち、倒れた兵だけは声と馬の音の発信元から外す。
        if (u.downed || u.rearWound) continue;
        // 持ち場へ着く前と渡河中にも、近づいた追手の声は背後から届く。
        // 矢に伏せる者や打たれてよろめく者には鬨を上げさせず、動ける兵が継ぐ。
        if ((F.step === 1 || F.step === 3) && u.team === 1 && u.group?.tedoActive && !u.group.tedoBow &&
            !(u.pinT > rt.army.time) && !(u.stagger > 0) &&
            !u.group.tedoVoiceHeard && d < voiceD) { pursuitVoice = u; voiceD = d; }
        // 川を渡る間も、姿を見る前から迫る騎馬の声で知らせる。
        if ((F.step === 1 || F.step === 3) && u.team === 1 && u.group?.tedoActive && u.mounted &&
            !u.group.tedoHorseHeard && d < horseD) { pursuitHorse = u; horseD = d; }
        // 川原を退く味方と歩く追手に濡れた蹄。速い駆け足は共通の蹄音に任せる。
        // 既存の半秒の走査にまとめ、止まった馬や深手の馬からは鳴らさない。
        // 自分の馬は歩調ごとの蹄と馬具が鳴る。群れの蹄を重ねて二頭に聞こえさせない。
        if (!F.ending && F.step >= 1 && F.step <= 4 &&
            (u.team === 0 || (u.team === 1 && u.group?.tedoActive)) &&
            !u.isPlayer && u.mounted && d < hoofD &&
            u.vel.x * u.vel.x + u.vel.z * u.vel.z > 0.64 &&
            u.vel.x * u.vel.x + u.vel.z * u.vel.z <= 36) { walkingHorse = u; hoofD = d; }
      }
      // 敵の寄せは止めず、鬨だけは味方の法螺・太鼓・鉦が終わってから届ける。
      // 待った備えの印は付けず、次の走査でも近くに生きた追手がいれば鳴らす。
      if (pursuitVoice && rt.t >= (F.tedoCallUntil || 0) && rt.t >= (F.pursuitVoiceAt || 0) &&
          rt.t >= (F.tedoSignalUntil || 0) && !F.tedoQueuedSignal.kind) {
        // 発信からではなく、声が届いてから八秒空ける。持ち場の寄せも同じ間隔を使う。
        rt.army.playFar('tedo_toki', pursuitVoice.pos, 0.85);
        pursuitVoice.group.tedoVoiceHeard = true;
        F.pursuitVoiceAt = rt.t + (voiceD < 25 ? 0 : voiceD / 340) + 8;
        F.tedoCallUntil = rt.t + (voiceD < 25 ? 0 : voiceD / 340) + 4;
      }
      // いななきも下知が届いてから。馬の移動と濡れた蹄の音は止めない。
      if (pursuitHorse && rt.t >= (F.tedoCallUntil || 0) && rt.t >= (F.pursuitHorseAt || 0) &&
          rt.t >= (F.tedoSignalUntil || 0) && !F.tedoQueuedSignal.kind) {
        rt.army.playFar('neigh', pursuitHorse.pos, 0.6);
        pursuitHorse.group.tedoHorseHeard = true;
        F.pursuitHorseAt = rt.t + (horseD < 25 ? 0 : horseD / 340) + 8;
        F.tedoCallUntil = rt.t + (horseD < 25 ? 0 : horseD / 340) + 4;
      }
      if (walkingHorse && rt.t >= (F.pursuitHoofAt || 0)) {
        F.pursuitHoofAt = rt.t + 4;
        // 並足の四拍と速い馬の三拍を分け、退く列の速さを耳でも伝える。
        const speed2 = walkingHorse.vel.x * walkingHorse.vel.x + walkingHorse.vel.z * walkingHorse.vel.z;
        // 浅瀬でも速さに合わせて水を蹴る間隔を変え、岸では元の歩調を保つ。
        const sound = rt.world.inWaterAt(walkingHorse.pos.x, walkingHorse.pos.z) ?
          (speed2 <= 6.25 ? 'hoovesWade' : 'hoovesWadeQuick') :
          speed2 <= 6.25 ? 'hoovesWalkWet' : 'hoovesWet';
        rt.army.playFar(sound, walkingHorse.pos, 0.55);
      }
      // 待つ二十二秒より早く追手に出会ったら、集合の下知を退き口の下知へ替える。
      if (!F.ending && F.step === 0 && openingThreat) this.retreat(rt);
      let allyArmy = null, foeArmy = null, allyDist = Infinity, foeDist = Infinity;
      for (const m of F.tedoWakeArmies) {
        const a = m.army;
        a.noWake = true;
        if (a.rout || !a.mesh.visible || !a.mesh.parent || !a.mesh.left(p.x, p.z, 60)) continue;
        // 渡る本隊は軽い列のまま。狭い浅瀬で足元へ新しい兵を重ねない。
        if (F.step >= 3 && p.z < SOUTH.z &&
            (a === F.main[0].army || a === F.main[1].army)) continue;
        const d = a.wakeDistance ?? Math.hypot(a.mesh.position.x + a.cx + a.off.x - p.x,
          a.mesh.position.z + a.cz + a.off.z - p.z);
        if (a.team === 0 && d < allyDist) { allyArmy = a; allyDist = d; }
        else if (a.team === 1 && d < foeDist) { foeArmy = a; foeDist = d; }
      }
      // 一度に一つずつ替え、四つの敵の備えが同時に近くの枠を埋めないようにする。
      if (allyArmy && allies < 48) allyArmy.noWake = false;
      // 持ち場には初めから置いた追手が順に寄せる。遠景の兵まで重ねて
      // 狭い退き道を埋めない。渡河中も替えず、既にいる追手は残す。
      if (foeArmy && foes < 40 && !F.dp?.on && F.step !== 3) foeArmy.noWake = false;
      // 三本の旗を、次に寄せる生きた列へ渡す。描く物は増やさない。
      for (const sign of F.pursuitSigns) {
        let nearest = Infinity;
        for (const g of F.pursuit) {
          if (!g.tedoActive || g.routed || g.tedoBank !== 0 || g.tedoRole !== sign.role) continue;
          for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut &&
              !u.downed && !u.rearWound && !u.noTarget && !u.isStruct) {
            const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
            if (d < nearest) { nearest = d; sign.g = g; }
          }
        }
      }
    }
    // 旗は生きている列に付く。使い回す入れ物の位置だけを動かす。
    for (const sign of F.pursuitSigns) {
      const g = sign.g;
      let bearer = null;
      // 退陣・倒れた兵の位置に火のはぜる音を残さず、動ける兵へ松明を渡す。
      // lit は共通の火音にも使われる。担い手がいなければ音と炎を一緒に止める。
      for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut &&
          !u.downed && !u.rearWound && !u.noTarget && !u.isStruct) { bearer = u; break; }
      const visible = !!bearer && g.tedoActive && !g.routed && !rt.world.inWaterAt(bearer.pos.x, bearer.pos.z);
      sign.flag.visible = visible;
      if (!visible) continue;
      const p = bearer.pos;
      // 幟の竿は川原に合わせる。
      sign.flag.position.set(p.x - 0.5, rt.world.heightAt(p.x - 0.5, p.z), p.z);
    }
    messengerTick(rt);
    if (!F.ending) arrowWarning(rt);
    KIT.backTick(rt);
    // 替えた兵も元の備えの役目を保つ。渡る味方を戦いへ引き戻さない。
    for (const g of rt.army.groups) if (g.woke && !g.tedoDressed) {
      g.tedoDressed = true; g.formation = g.team ? 'yari' : 'column';
      g.yariRanks = 3; g.colW = 2;
      if (!g.team && (g.woke === F.main[0].army || g.woke === F.main[1].army)) {
        const lane = g.woke === F.main[1].army ? 4 : 0;
        g.retreatOnly = true; g.aggro = 0; g.seekRange = 0; g.focus = null;
        g.tedoCrossing = true; g.order = 'path'; g.pathIdx = 0; g.speed = 1.8;
        // すでに川に入った列は北岸へ戻さない。渡り終えた列は南へ抜ける。
        g.path = g.anchor.z < FORD.z ? [[lane, FORD.z], [lane, SOUTH.z], [lane, 90]] :
          g.anchor.z < SOUTH.z ? [[lane, SOUTH.z], [lane, 90]] : [[lane, 90]];
        // 1/02 クラウド 手取川の一時間の持ち主（act bot 0520・0528 の 558・574秒 furikiru：渡り終えた侍と足軽が (3,86)・(5,86) で行き先 (2,91)・(7,91) を前に二十秒、三回）：
        //   足し直して起きた組は皆 (0,90)・(4,90) の同じ一点へ着こうとし、先に着いた組と退き口に立つ本人に塞がれて、持ち場の三 m 半へ六割が入れず path のまま立った。
        //   渡り終えた後の終わりの一点だけ、起きた順に左右七 m・奥へ五 m ずらして組ごとの置き場にする（浅瀬の筋・兵の数・出し入れは同じ・?k0102tdend=0 で前）
        if (TD_END_SPREAD) {
          const k = F.tdEndK = (F.tdEndK || 0) + 1, last = g.path[g.path.length - 1];
          last[0] = lane + ((k % 4) - 1.5) * 7; last[1] = 90 - (Math.floor(k / 4) % 3) * 5;
          g.arriveRadius = 5;
        }
        g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; };
        for (const u of g.units) {
          u.target = u.atk = u.swing = null; u.charging = false;
          u.tedoWait = { x: u.pos.x, z: u.pos.z };
        }
      } else { g.aggro = 6; g.seekRange = 18; }
    }
    const hit = rt.player.lastHit;
    if (hit?.blocked && rt.t - hit.t < 1 && !hit.ranged) F.playerHelp = true;
    if (!F.ending && rt.player.u.alive && hit && rt.t - hit.t < 2 &&
        needsWoundedRetreat(rt.player.u) && rt.t >= (F.woundHintAt || 0)) {
      F.woundHintAt = rt.t + 12;
      rt.say('組頭', F.step >= 4 ? '手負いじゃ！　南岸の味方の列へ下がれ！' : F.step === 3 ? '手負いは浅瀬を渡れ！　持ち場へ戻るな！' : hit.ranged ? '手負いじゃ！　味方の列へ下がれ' :
        hit.back || hit.side ? '敵へ向き直れ！　槍を構えよ！' : '手負いじゃ！　槍を向けたまま味方の列へ退け！', 4);
    }
    // 渡り終えた数は、生きた兵の位置から数える。毎秒一度だけ。
    if (F.step >= 1 && rt.t >= (F.crossCheckT || 0)) {
      F.crossCheckT = rt.t + 1;
      fordTick(rt);
      tedoCrossCount(rt);
    }
    if (TD_PATHNEAR && F.step >= 4 && rt.t >= (F.tdPathNearT || 0)) {
      F.tdPathNearT = rt.t + 0.5;
      const P = rt.player.u, p = P.pos;
      for (const g of F.pursuit || []) {
        if (!g.tdBankPath || g.order !== 'path' || g.routed || !g.count || !g.onArrive) continue;
        let near = false;
        if (P.alive && p.z > FORD.z + 6) for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.downed || u.noTarget) continue;
          if (Math.abs(u.pos.x - p.x) < 3 && Math.abs(u.pos.z - p.z) < 3) { near = true; break; }
        }
        if (!near) { g.tdNearSince = 0; continue; }
        if (!g.tdNearSince) { g.tdNearSince = rt.t; continue; }
        if (rt.t - g.tdNearSince < 2) continue;
        g.tdNearSince = 0; g.path = []; g.pathIdx = 0;
        const fn = g.onArrive; g.onArrive = null; fn(g);   // 狙いの的・寄る輪は着いた時と同じ（本人へ寄せ続けない＝振り切りの段で囲まない）
      }
    }
    // 南岸を守る間だけ列を篝火へそろえる。退き口へ着いた殿を岸へ呼び戻さない。
    if (F.step === 4 && !F.paceFurikiru) {
      // 11/21 クラウド 手取川の持ち主（act bot 二回：南岸の段で追手が岸へ上がるのが段の四十秒過ぎ・六十秒の崩れまで斬り合い十五秒・段4の討ち取り 0〜2・
      //   その間は北岸の矢だけ受けて命110→36）：本人の十五 m 内に追手が五人以上いた時を数え、崩れはその斬り合いが二十五秒続いてから（下の rout）。
      if (rt.t >= (F.southScanT || 0)) {
        F.southScanT = rt.t + 0.5;
        const p = rt.player.u.pos; let near = 0;
        for (const o of rt.army.units) {
          if (o.team === rt.player.u.team || !o.alive || o.gone || o.fleeing || o.isStruct || o.noTarget) continue;
          if (Math.abs(o.pos.x - p.x) < 15 && Math.abs(o.pos.z - p.z) < 15 && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 15 && ++near >= 5) break;
        }
        if (near >= 5) F.southClashT = (F.southClashT || 0) + 0.5;
      }
      const g = F.rear;
      if (F.dp?.cur?.s?.tedoWaitCross && g.order === 'hold' && g.anchor.z >= SOUTH.z) { g.anchor.x = SOUTH.x; g.anchor.z = SOUTH.z + 4; g.formation = 'yari'; g.yariRanks = 2; }
    }
    // 手負いの本人へ居残る下知を重ねない。列を下げる段と同じ傷で浅瀬へ退く。
    // 味方と列を保つ者は負傷だけで失敗にしない。南岸で本隊を迎える任務は残す。
    // 11/19 クラウド 手取川の持ち主：せっかち bot（0740）が退く線で手負いになり、北岸の火に着いた86秒のその場で浅瀬へ回され、
    //   北岸の殿（先手・謙信の旗本）を一太刀も振らずに飛ばして南岸で百四十秒待った。火に着いて十五秒の内に一度だけ、
    //   組頭が布で傷を縛る（血を止め命を六割まで）。二度目の深手からは今までどおり先に渡す。
    if (!F.ending && F.step === 2 && !F.tedoBound && needsNorthRetreat(rt) && F.dp?.cur?.s?.tedoOpening && rt.t - F.dp.cur.t0 < 15 && rt.player.u.alive) {
      const u = rt.player.u;
      F.tedoBound = true;
      if (u.wounds) u.wounds.bleed = 0;
      u.hp = Math.max(u.hp, u.maxHp * 0.6);
      tedoAside(rt, '組頭', '傷口に布を巻け！　北岸の篝火を守れ。まだ渡るな！', 3.5);
    }
    if (!F.ending && F.step === 2 && needsNorthRetreat(rt)) {
      const held = heldBeforeWound(rt);
      F.woundedRetreat = true;
      // 11/2：持ち場を保てぬうちの負傷も、失敗にせず浅瀬へ退かせる（bot が38〜89秒で任務失敗になっていた）。深手で倒れた時は共通の敗けが働く。
      void held;
      if (F.dp) F.dp.on = false;
      this.cross(rt);
    }
    if (!F.ending && !F.failedHold) depthTick(rt, dt);
    if (!F.ending && F.failedHold) {
      if (F.step === 2) {
        rt.objRemove('dp');
        this.cross(rt);
      } else if (F.step !== 3) { this.lose(rt); return; }
    }
    // 崩れた隊の印は消す（古い印が「あちらじゃ」の行き先にならないように）
    for (let i = rt.markers.length - 1; i >= 0; i--) {
      const m = rt.markers[i];
      if (m.group && gone(m.group)) rt.unmark(m.id);
    }
    if (!F.ending) this.flood(rt, dt);
    monogashiraWalk(rt, dt);   // 一騎打ちの間、物頭を本人へ歩ませる
    if (F.ending || rt.over || !rt.player.u.alive) return;
    const p = rt.player.u.pos;
    if (F.step === 0) {
      const d = Math.hypot(p.x - F.shibaU.pos.x, p.z - F.shibaU.pos.z);
      // 集合すれば八秒で退く。遠くにいる者にも、下知が出るまでの猶予を伝える。
      rt.objProgress('main', d >= 8 ?
        rt.t >= 14 && rt.t < 21 ? `旗へ急げ。あと${Math.ceil(22 - rt.t)}秒で退く下知` :   // K442：0秒の後も下知は旗に着くまで出ない。0秒を出したまま待たせない
          '柴田勝家の旗へ急げ。下知を聞いて退くぞ' :
        rt.t < 8 ? `集合した。あと${Math.ceil(8 - rt.t)}秒で退くぞ` :
          '退く合図じゃ。北岸の篝火へ退け');
      if (d < 8 && rt.t >= 8) this.retreat(rt);
    }
    if (F.step === 1) {
      const d = Math.hypot(p.x - RG.x, p.z - RG.z);
      const left = Math.max(0, Math.ceil(60 - (rt.t - F.stepT)));
      const busy = F.paceKonzatsu && !F.konzatsuDone;   // 増水と混雑の段の間は、その段の札を先にする
      rt.objProgress('main', busy ? '' : d < 7 ? '槍をそろえ、追手に備えよ' : '北岸の篝火へ退け。追手が迫るぞ');
      // 11/6 BT 十二3：刻限で負けにしない。遅れても殿の段は始まり（物語は進む）、上杉は北から寄せて来る。
      // 11/13 bot：足軽を引き上げた後、騎馬が来るまでの間に篝火へ着くと六秒なにも起きなかった。着いたら騎馬をすぐ出す（tedorigawa/konzatsu.js）。
      if (busy && d < 10) F.konzatsuRiders?.();
      if (d < 7 || rt.t - F.stepT > 60 && (!K1211TW || d < 25)) this.rearguard(rt);
      // 迷った者へ退き先を伝える。合図の説明を聞き終えてから、二十秒おきに呼ぶ。
      else if (!busy && rt.t - F.stepT >= 12 && rt.t >= (F.fordCallAt || 0) &&
          !F.tedoQueuedSignal.kind && rt.t >= (F.tedoSignalUntil || 0) &&
          rt.t >= (F.tedoCallUntil || 0)) {
        F.fordCallAt = rt.t + 20;
        rt.say('組頭', left <= 30 ? '遅れるな！　北岸の篝火へ急げ！' :
          '深追いするな！　北岸の篝火へ退け！', 3.5);
      }
    }
    if (F.step === 3) {
      const d = Math.hypot(p.x - SOUTH.x, p.z - SOUTH.z);
      if (F.tdBankWalk && (p.z > FORD.z + 3 || rt.t - F.stepT > 25)) F.tdBankWalk();
      // 南岸の守備として数える範囲に上がれば渡河を終える。篝火の八歩内だけを
      // 待つと、追手に横へ押されたまま渡河の案内が続き、守備の時間が始まらない。
      const landed = d < 22 && p.z >= BANK_Z && !rt.world.inWaterAt(p.x, p.z);
      crossingTarget(rt);
      // 先へ離れすぎた殿は歩みを緩め、南岸へ着いたら元の歩調へ戻す。
      if (F.rear.order === 'path') {
        const ahead = F.rear.anchor.z > p.z + 4;
        // 北岸で本人を待ち続けると入口の許可枠を握り、後続も渡れない。
        // 先行する列は歩みを緩めるだけにし、浅瀬を空けてから南岸で待つ。
        F.rear.speed = ahead && p.z < SOUTH.z - 4 ? 1 : 2;
        // 11/18 クラウド：本人が濁流を急いで渡ると、殿の組（歩み2）と渡る二列（歩み1.3）を置き去りにし、
        //   南岸の手前（z≈22）で本人の十歩内の味方が十二→三人になった（「夜の浅瀬に本人一人」✕）。
        //   本人より三歩以上後ろの組は、本人の渡る足（約2.5）より少し速く歩かせて追いつかせる。
        if (F.rear.anchor.z < p.z - 3) F.rear.speed = 2.8;
      }
      for (const g of F.fordColumn || []) {
        if (!g || g.order !== 'path' || !g.count) continue;
        g._tailCheckAt = Infinity; g._tailLag = 0;   // 濁流で遅れる兵を頭が待たない（列が伸びて本人の左右に兵が残る）
        // 列の頭（anchor）を本人の五〜十二歩前に保つ：兵は頭の後ろへ六列ほど続くので、列の胴が本人の左右に来る。
        g.speed = g.anchor.z >= SOUTH.z ? 1.3 : g.anchor.z < p.z + 5 ? 2.9 : g.anchor.z > p.z + 12 ? 0.6 : 1.5;
      }
      const route = crossingRoute(rt);
      rt.objProgress('main', route);
      // 道が変われば札と同じ案内を伝える。立ち止まった時は二十秒あける。
      // 岸の境を往復しても八秒はあけ、既に渡った者を入口へ呼び戻さない。
      if (!landed && !F.tedoQueuedSignal.kind && rt.t >= (F.tedoCallUntil || 0) &&
          rt.t >= (F.tedoSignalUntil || 0) && rt.t >= (F.crossRouteAt || F.stepT + 8) &&
          (F.crossRoute !== route || rt.t >= F.crossRouteAt + 12)) {
        F.crossRoute = route; F.crossRouteAt = rt.t + 8;
        rt.say('組頭', route + '！', 3.5);
      }
      // 川の中で南岸の守りへ切り替えない。
      // 11/6 BT 十二3：渡る刻限での負けはやめる。北岸に居残れば、上杉の追手がそのまま襲う。
      if (landed) this.south(rt);
    }
    // 11/18 クラウド：南岸の殿の段の終わり（段の四十秒過ぎ）に水際の列が討たれ、本人の十歩内の味方が二〜六・上杉が十四〜十七になった。
    //   篝火の二十歩南で列を組み直していた柴田の本隊を、水際の列が六人を割ったら篝火のすぐ後ろ（六歩南）へ一度だけ上げる。
    // 11/18 クラウド 手取川の持ち主（描かずの通し）：段の長さは百秒余りあるのに、水際の列が六人を割るのを待つと上がるのは段の七十五秒過ぎ（288秒）で、
    //   それまで本隊九人は篝火の二十五歩南で背を向けた持ち場に立ったまま、本人の後ろの南岸が空いていた。段の三十秒で必ず上げ、早く減った時は二十秒から上げる。
    // 11/21 クラウド 手取川の持ち主（act bot 0429 396秒：前田利家の後備え 東の生き残り二人が南岸 (10,32) に着いて立ったまま、二十五歩内の上杉を前に二十秒動かなかった）：
    //   南岸の段で、行き先に着いて立つ生き残り一人二人の味方の組は持ち場で構える（hold）＝三十二歩内の敵へ自分で斬り掛かる（army_think の持ち場の決まり）。
    if (F.step === 4 && !F.ending && rt.t >= (F.fewHoldT || 0)) {
      F.fewHoldT = rt.t + 1;
      for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.noAI && !g.retreatOnly && !g.routed &&
        (g.order === 'move' || g.order === 'attack' && g.name === '丹羽長秀の手') && g.count > 0 && g.count <= 2 && !g.marching &&
        g.units.every((u) => !u.alive || !u.moveTo)) {
        g.order = 'hold'; g.aggro = Math.max(g.aggro || 0, 32); g.seekRange = Math.max(g.seekRange || 0, 32);
      }
    }
    // 12/26 22時 クラウド 手取川の一時間の持ち主（act bot 2154 の BOT_PROBE：南岸の段 595秒・746秒に『柴田の殿』の生き残り二人が北岸 (-18,-35)・(-8,-19) へ
    //   戻って立ち、21:45 の行の『前田利家の手』の生き残り一人も北岸の水際 (-10,-21) に 622〜779秒 hold のまま立った＝渡り終えた筈の味方の一二人が
    //   南岸の段で川の北に取り残され、上杉の中で持ち場へ歩けない）：南岸の段の間、川の北に残った四人以下の味方の組は、渡り口を通って南岸の篝火の後ろへ渡す
    //   （道を進む組・本人の組・筋書きの組は触らない・兵の数と出し入れは同じ・?k1226tdns=0 で前）
    if (TD_NORTHSTRAY && F.step >= 4 && !F.ending && rt.t >= (F.northStrayT || 0)) {
      F.northStrayT = rt.t + 2;
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.isPlayerSquad || g.noAI || g.routed || !g.count || g.count > 4 || g.order === 'path' || g.order === 'retreat' || g.tdNorthStray) continue;
        const c = g.center();
        if (c.z > FORD.z + 8 || Math.abs(c.x) > 40) continue;
        g.tdNorthStray = true; g.fixed = false; g.stay = false; g.focus = null; g.keepMoveOrder = false;
        const sx = SOUTH.x + (g.id % 2 ? 6 : -6);
        g.order = 'path'; g.path = [[FORD.x + 2, FORD.z + 2], [SOUTH.x, SOUTH.z], [sx, SOUTH.z + 6]]; g.pathIdx = 0; g.speed = 2.6; g.formation = 'column'; g.colW = 2; g.aggro = 4;
        g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; q.anchor.x = sx; q.anchor.z = SOUTH.z + 6; q.formation = 'yari'; q.aggro = 32; q.seekRange = 32; };
        for (const u of g.units) if (u.alive && !u.isPlayer) { u.target = null; u.watch = null; u.moveTo = null; }
      }
    }
    // 12/24 17:40 UTC クラウド 手取川の持ち主（act bot 1719：退き口の旗に着いた後の続きの段 627秒・748秒、『丹羽長秀の手』五人・四人が
    //   ord=attack のまま (-8,73)・(-3,91) で二十秒立った＝攻めの号令で兵が寄るのは 35歩（seekRange）内の敵だけで、組の六十歩内に上杉が居ても
    //   行き先が無かった）：旗に着いた後、攻めの号令のまま誰も的を持たず六秒動かない味方の組は、寄る間合いを六十歩に広げる（兵は足さず減らさず）。?k1224tdsk=0 で前
    // 12/26 13:25 UTC クラウド 手取川の一時間の持ち主（act bot 1311：526秒、南岸の段（退き道の旗）で『前田利家の手』四人が ord=attack・的無しのまま (23,87) で
    //   二十秒立った＝六十歩の広げは退き口の旗に着いた後（furikiruDone）だけで、南岸の段の攻めの組には掛からなかった）：南岸の段も二十秒過ぎからは同じ広げを掛ける
    //   （構えの組・殿の列は触らない・兵は足さず減らさず出し入れもしない）。?k1226tdsc=0 で前
    if (TD_SEEK60 && (F.furikiruDone || TD_SEEK60C && F.step === 4 && rt.t - (F.stepT || 0) > 20) && !F.ending && rt.t >= (F.seek60T || 0)) {
      F.seek60T = rt.t + 2;
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.isPlayerSquad || g.noAI || g.routed || !g.count || g.order !== 'attack' || g.marching || g.retreatOnly) continue;
        // 12/26 13:45 UTC クラウド 手取川の一時間の持ち主（act bot 1320：556秒 南岸 (-16,90) で『丹羽長秀の手』三人が六十歩に広げた後も ord=attack の『着いて待つ』で二十秒）：
        //   広げた後も十秒誰も的を持たず動かない組は、各兵に六十歩内の一番近い上杉を的として渡す（兵は足さず減らさず出し入れもしない）。?k1226tdsd=0 で前
        if ((g.seekRange || 0) >= 60) {
          if (!TD_SEEK60D || g.units.some((u) => u.alive && (u.target || u.atk || u.moveTo && Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) > 2))) { g.tdSk60d = 0; continue; }
          if ((g.tdSk60d = (g.tdSk60d || 0) + 2) < 10) continue;
          g.tdSk60d = 0;
          for (const u of g.units) {
            if (!u.alive || u.gone || u.isPlayer || u.fleeing) continue;
            const e = rt.army.nearestEnemy(u, 60, (o) => !o.isStruct && !o.fleeing && !o.noTarget && !o.gone);
            if (e) { u.target = e; u.watch = null; u.moveTo = null; u.aiT = 0; }
          }
          continue;
        }
        // 12/25 14:00 UTC クラウド 手取川の一時間の持ち主（act bot 1330：708秒 (0,38) で『丹羽長秀の手』二人が ord=attack・行き先に着いた（二歩内）まま的無しの
        //   『着いて待つ』＝着いた行き先（moveTo）が消えずに残り、上の六十歩の広げが「歩いている」と見て掛からなかった）：二歩内に着いた行き先は歩いていないと見る（?k1225tdsk2=0 で前）
        if (g.units.some((u) => u.alive && (u.target || u.moveTo && !(TD_SEEK60B && Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) <= 2)))) { g.tdSk60 = 0; continue; }
        if ((g.tdSk60 = (g.tdSk60 || 0) + 2) < 6) continue;
        g.seekRange = 60; g.aggro = Math.max(g.aggro || 0, 30); g.fixed = false;
        for (const u of g.units) if (u.alive) u.aiT = 0;
      }
    }
    // 11/21 クラウド 手取川の持ち主（act bot 0543：手負いの本人が南岸へ着いた八秒後に倒れた）：本人が命四割五分を切って着いた時は、本隊を待たせず段の初めに篝火へ上げる。
    const southWeak = rt.player.u.hp < rt.player.u.maxHp * 0.45;
    if (F.step === 4 && !F.ending && !F.paceFurikiru && !F.southMainUp && F.southWall?.[2]?.count && (rt.t - F.stepT > 20 || southWeak)) {
      let near = 0;
      for (const g of F.southWall.slice(0, 2).concat(F.fordColumn || [])) if (g) for (const o of g.units) if (o.alive && !o.gone && Math.hypot(o.pos.x - SOUTH.x, o.pos.z - SOUTH.z) < 14) near++;
      if (near < 6 || rt.t - F.stepT > 30 || southWeak) {
        const g = F.southWall[2];
        F.southMainUp = true;
        g.fixed = false; g.order = 'move'; g.speed = 3; g.dest = { x: SOUTH.x - 2, z: SOUTH.z + 2 };
        g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; q.anchor.x = SOUTH.x - 2; q.anchor.z = SOUTH.z + 2; q.formation = 'yari'; q.yariRanks = 3; q.defMult = 1.8; };
        rt.say('組頭', '本隊から加勢じゃ！　篝火を守れ', 3);
      }
    }
    // 11/18 クラウド 手取川の持ち主：段の終わり（276〜294秒）に上げた本隊も十三人から三人に討たれ、本人の十歩内の味方が二〜五・上杉が八〜十四になった。
    //   段の五十秒を過ぎて篝火の十四歩内の味方が六人を割ったら、退き口から引き返した柴田の後詰（十二人）を一度だけ篝火の左右へ走らせる。
    if (F.step === 4 && !F.ending && !F.paceFurikiru && F.southMainUp && !F.southReserve && rt.t - F.stepT > 50 &&
      Math.hypot(rt.player.u.pos.x - SOUTH.x, rt.player.u.pos.z - SOUTH.z) < 14) {   // 本人が篝火を離れて退き口へ走った後は出さない   // 振り切る段（退き口へ走る間）には出さない
      let near = 0;
      for (const g of F.southWall.concat(F.fordColumn || [])) if (g) for (const o of g.units) if (o.alive && !o.gone && Math.hypot(o.pos.x - SOUTH.x, o.pos.z - SOUTH.z) < 14) near++;
      if (near < 6) {
        F.southReserve = true;
        const g = allyGroup(rt, { fixed: true, noRout: true, name: '退き口から引き返した柴田の後詰', anchor: { x: SOUTH.x + 3, z: SOUTH.z + 34 }, facing: Math.PI,
          width: 10, aggro: 4, seekRange: 8, formation: 'yari', yariRanks: 2 },
          dress([{ type: 'samurai', n: 1, o: { flag: 'oda' } }, { type: 'ashigaru', n: 11 }], ODA));
        if (g) {
          g.fire = false; g.noAI = true; g.defMult = 1.8;
          g.fixed = false; g.order = 'move'; g.speed = 3.2; g.dest = { x: SOUTH.x + 3, z: SOUTH.z + 3 };
          g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; q.anchor.x = SOUTH.x + 3; q.anchor.z = SOUTH.z + 3; q.formation = 'yari'; q.yariRanks = 2; q.defMult = 1.8; };
          F.southWall.push(g);
          rt.say('組頭', '後詰が戻った！　篝火を守れ', 3);
        }
      }
    }
  },

  // 増水の川の怖さ：濁流が川の中の者を北西へ流す（馬は強く流され、重い具足の者ほど足を取られる）。流れてくる材木が川面を下る
  flood(rt, dt) {
    const F = rt.flags;
    // 水位は少しずつ上がる。渡り道は足首から膝の浅瀬を保つ。
    { const st = rt.world.def.streams && rt.world.def.streams[0]; if (st && st.mesh) st.mesh.position.y = Math.max(0, Math.min(1, (rt.t - 40) / 140)) * FLOOD_RISE; }
    if (!F.logs) {
      F.logs = [];
      // 白い板の波筋と四角いしぶきは置かず、共通の粒のしぶきを使う。
      const mat = new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 1 });
      const geo = new THREE.CylinderGeometry(0.22, 0.26, 4.2, 6);
      geo.rotateZ(Math.PI / 2);
      // 七本の当たりと流れ方は保ち、描く形だけを一つの束にする。
      F.logMesh = new THREE.InstancedMesh(geo, mat, 7);
      F.logMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      F.logMesh.frustumCulled = false; // 流れる度に囲みの球を作り直さない。
      rt.scene.add(F.logMesh);
      for (let i = 0; i < 7; i++) {
        const m = new THREE.Object3D();
        const lg = { m, x: -200 + i * 62, dz: (i % 2 ? -1 : 1) * 10, sp: 2.2 + (i % 3) * 0.5, r: i * 0.7, dx: 0, dzStep: 0, alongX: 1, alongZ: 0, wrapped: false, placed: false };
        F.logs.push(lg);
      }
    }
    let logIndex = 0;
    for (const lg of F.logs) {
      const px = lg.m.position.x, pz = lg.m.position.z;
      lg.x -= lg.sp * dt;
      lg.wrapped = lg.x < -230;
      if (lg.wrapped) lg.x = 230;
      let z = 0, yaw = 0;
      for (const q of FLOW) if (lg.x >= q.ax && lg.x <= q.ax + q.dx) {
        z = q.az + q.dz * (lg.x - q.ax) / q.dx;
        yaw = -Math.atan2(q.dz, q.dx);
        break;
      }
      lg.m.position.set(lg.x, rt.world.heightAt(lg.x, z + lg.dz) + rt.world.waterDepthAt(lg.x, z + lg.dz) - 0.1 + Math.sin(rt.t * 1.3 + lg.r) * 0.06, z + lg.dz);
      lg.m.rotation.y = yaw + Math.sin(rt.t * 0.5 + lg.r) * 0.3;
      // 初めの配置は流れた距離に数えない。つかまった兵を原点からの差だけ飛ばさない。
      lg.dx = lg.wrapped || !lg.placed ? 0 : lg.m.position.x - px;
      lg.dzStep = lg.wrapped || !lg.placed ? 0 : lg.m.position.z - pz;
      // 流路の継ぎ目で流木の位置が跳んでも、つかまった兵まで飛ばさない。
      if (Math.hypot(lg.dx, lg.dzStep) > lg.sp * dt + 0.5) {
        lg.dx = 0; lg.dzStep = 0;
      }
      lg.placed = true;
      lg.alongX = Math.cos(lg.m.rotation.y); lg.alongZ = -Math.sin(lg.m.rotation.y);
      lg.m.updateMatrix(); F.logMesh.setMatrixAt(logIndex++, lg.m.matrix);
    }
    F.logMesh.instanceMatrix.needsUpdate = true;
    if (F.step < 1) return;
    F.floodT = (F.floodT || 0) - dt;
    for (const u of rt.army.units) {
      if (!u.alive || !u.pos) continue;
      if (u.flag && rt.world.inWaterAt(u.pos.x, u.pos.z)) u.flag.visible = false;
      const oldX = u.pos.x, oldZ = u.pos.z;
      if (u.isPlayer && rt.world.waterDepthAt(oldX, oldZ) <= DEEP_LIMIT) {
        u.tedoSafeX = oldX; u.tedoSafeZ = oldZ;
      }
      if (u.fordEscort) {
        const e = u.fordEscort;
        e.active = F.step >= 1 && u.group.order === 'path' && u.pos.z < SOUTH.z - 4 && u.pos.z > FORD.z - 8;
        // 11/19 06:00 UTC クラウド 手取川の持ち主（act bot 0547 204秒：前田利家が北岸の渡り口 (4,-29) で南岸の持ち場 (2,83) へ二十秒進めず・近い味方1.3m）：
        //   渡る将が六秒一 m も進めない時は、そばの一番近い味方と逆の脇へ二歩・前へ一歩よけてから、また浅瀬の筋へ戻る（army_think の fordEscort）
        if (e.active && !e.lord && !u.target) {
          const now = rt.army.time, k = e.stillK || (e.stillK = { x: u.pos.x, z: u.pos.z, t: now });
          if (Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1) { k.x = u.pos.x; k.z = u.pos.z; k.t = now; }
          else if (now - k.t > 6 && !(e.nudgeUntil > now)) {
            let o = null, od = 9;
            for (const v of rt.army.units) {
              if (v === u || !v.alive || v.team !== u.team || !v.pos) continue;
              const d = Math.abs(v.pos.x - u.pos.x) + Math.abs(v.pos.z - u.pos.z);
              if (d < od) { od = d; o = v; }
            }
            const side = o ? (o.pos.x > u.pos.x ? -1 : 1) : (u.pos.x > 2 ? -1 : 1);
            e.nudge = { x: u.pos.x + side * 2, z: u.pos.z + 1 }; e.nudgeUntil = now + 2.5; k.t = now;
          }
        }
      }
      if (distToPolyline(u.pos.x, u.pos.z, RIVER) > 24 || !rt.world.inWaterAt(u.pos.x, u.pos.z)) {
        u.tedoLog = null;
        u.tedoBreath = Math.max(0, (u.tedoBreath || 0) - dt * 2);
        waterPose(rt, u);
        if (u.isPlayer) {
          F.playerDeep = false; F.shallowSince ??= rt.t;
          if (rt.t - F.shallowSince >= 8) F.deepWarned = false;
          if (F.shallowMarked) { rt.unmark('shallow'); F.shallowMarked = false; }
        }
        continue;
      }
      const k = (u.mounted ? 1.2 : 1) * (u.type === 'samurai' || u.type === 'busho' ? 1.3 : 1);
      // 渡り口の流れまで深みと同じ力にすると、減速した兵が流れに勝てず退路を外れる。
      // 12/01 クラウドわ K738：同じ所の深さを current と shallow で一度だけ読む（同じ答え）
      const wd = unitDepth(rt, u);
      const current = Math.min(1, wd / 1.5);
      let flow = FLOW[0], best = Infinity;
      for (let fi = 0; fi < FLOW.length; fi++) {
        const q = FLOW[fi];
        const t = Math.max(0, Math.min(1, ((u.pos.x - q.ax) * q.dx + (u.pos.z - q.az) * q.dz) / q.len2));
        const dx = u.pos.x - q.ax - q.dx * t, dz = u.pos.z - q.az - q.dz * t, d = dx * dx + dz * dz;
        if (d < best) { best = d; flow = q; }
      }
      const shallow = wd <= DEEP_LIMIT;
      const force = shallow ? (u.mounted ? 0.32 : 0.18) : 0.905;
      u.pos.x += flow.x * force * k * current * dt; u.pos.z += flow.z * force * k * current * dt;
      // 深みで流された味方は、川上の浅瀬へ流れに逆らって歩かず（20秒止まった・bot 11/18）、流れを斜めに切って近い岸へ泳ぎ上がる。
      //   流れの中ほどより北にいる者は北岸へ（救いを待つ据えの組は動かさない）。
      //   上杉の兵も同じ（後備えの侍が (-48,1) の深みで浅瀬 (2,1) へ逆らって20秒止まった・act bot 11/18 04:59）。
      if (!shallow && !u.isPlayer && !u.group?.fixed) {
        const side = (u.pos.x - flow.ax) * flow.z - (u.pos.z - flow.az) * flow.x >= 0 ? 1.1 : -1.1;
        u.pos.x += flow.z * side * dt; u.pos.z -= flow.x * side * dt;
      }
      u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
      // 深みに押し出された者は、すぐには死なず息を失う。岸へ戻れば回復する。
      const deep = !shallow;
      // 四歩の材木を線分として当てる。形を増やさず、同じ七本を調べる。
      let log = u.tedoLog;
      if (log && (log.wrapped || rt.t >= u.tedoGripUntil)) { u.tedoLog = log = null; u.tedoLogAt = rt.t + 8; }
      if (!log && rt.t >= (u.tedoLogAt || 0)) for (let li = 0; li < F.logs.length; li++) {
        const lg = F.logs[li];
        const dx = u.pos.x - lg.m.position.x, dz = u.pos.z - lg.m.position.z;
        const along = Math.max(-2.1, Math.min(2.1, dx * lg.alongX + dz * lg.alongZ));
        if (Math.hypot(dx - along * lg.alongX, dz - along * lg.alongZ) > (u.mounted ? 0.85 : 0.55)) continue;
        u.tedoLogAt = rt.t + 8;
        if (deep && !u.mounted && !u.woundOut && u.hp > u.maxHp * 0.3) {
          u.tedoLog = log = lg; u.tedoGripUntil = rt.t + 3;
          if (u.isPlayer) rt.bark('流木に巻き込まれるぞ！　岸へ寄れ');
        } else {
          u.stagger = Math.max(u.stagger || 0, 0.6);
          if (u.push) { u.push.x += flow.x * 1.2; u.push.z += flow.z * 1.2; }
          if (!u.invuln) u.hp = Math.max(0, u.hp - u.maxHp * 0.03);
          if (u.isPlayer) {
            rt.player.knockT = Math.max(rt.player.knockT || 0, 0.6);
            if (rt.t >= (F.logWarnAt || 0)) { F.logWarnAt = rt.t + 8; rt.bark('流木に打たれた！　すぐ離れよ', true); }
          }
        }
        break;
      }
      if (log) { u.pos.x += log.dx; u.pos.z += log.dzStep; }
      // 濁流・流木による押し流しも、通常の歩みと同じ岸の障害物を通す。
      // 追加移動だけ当たりを省くと、川際の岩や建物へ押し込まれてしまう。
      if (u.pos.x !== oldX || u.pos.z !== oldZ) {
        u._cpx = oldX; u._cpz = oldZ;
        rt.army.collide(u, dt);
      }
      // 流れと流木も深みの壁を越えさせない。岸へ戻る移動は妨げない。
      if (u.isPlayer && rt.world.waterDepthAt(u.pos.x, u.pos.z) > DEEP_LIMIT && u.tedoSafeX != null) {
        u.pos.x = u.tedoSafeX; u.pos.z = u.tedoSafeZ;
        u.tedoLog = null;
      }
      u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
      if (u.hp <= 0 && !u.invuln) {
        if (u.isPlayer) { rt.playerDown(); return; }
        rt.army.kill(u, null); continue;
      }
      // 馬は岸では速いが、流れで足並みが乱れる。転びは八秒以上あける。
      if (!u.invuln && !u.isPlayer && rt.t >= (u.tedoSlipAt || 0) &&
          (deep || u.mounted) && Math.random() < dt * (u.mounted ? 0.08 : 0.025)) {
        u.tedoSlipAt = rt.t + 8; u.stagger = Math.max(u.stagger || 0, u.mounted ? 1.2 : 0.8);
        u.confused = Math.max(u.confused || 0, 2);
      }
      u.tedoBreath = deep ? (u.tedoBreath || 0) + dt * k * (log ? 0.35 : 1) : Math.max(0, (u.tedoBreath || 0) - dt * 2);
      // 名乗る物頭は川で溺れさせない（act bot 11/18 17:28：本人の五十五歩先の深みで溺れ、名乗りが出ず名のある将 本人0）
      //   先手大将まで溺れさせないと、北岸から浅瀬を渡る本人を追い続け倒した（act bot 18:15・武将21）。先手大将は溺れてよい
      if (u.tedoBreath > 10 && !u.invuln && !u.tedoNoDrown) {
        u.hp = Math.max(0, u.hp - u.maxHp * 0.08 * dt);
        if (u.hp <= 0) {
          if (u.isPlayer) { rt.bark('深みで息が続かず、溺れた', true); rt.playerDown(); return; } else rt.army.kill(u, null);
        }
      }
      if (u.isPlayer) {
        if (deep) {
          F.shallowSince = null;
          if (!F.deepWarned) {
            F.deepWarned = true;
            rt.bark('深みじゃ！　幟の間の砂色の浅瀬へ戻れ', true);
            rt.marker('shallow', { x: 2, z: Math.max(-20, Math.min(24, u.pos.z)) }, '幟の間の浅瀬', { h: 2 });
            F.shallowMarked = true;
          }
        } else {
          F.shallowSince ??= rt.t;
          if (rt.t - F.shallowSince >= 8) F.deepWarned = false;
          if (F.shallowMarked) { rt.unmark('shallow'); F.shallowMarked = false; }
        }
        F.playerDeep = deep;
      }
      waterPose(rt, u);
    }
  },

  onRout(rt, g) {
    if (g.team !== 1 || Math.hypot(g.center().x - rt.player.u.pos.x, g.center().z - rt.player.u.pos.z) > 35 || rt.t < (rt.flags.routSayT || 0)) return;
    rt.flags.routSayT = rt.t + 10;
    rt.say('足軽', `${String(g.name).replace(/（[^）]*）/g, '')}が退いたぞ！`, 2.5);
  },
};

// ---------------- 殿の段（北の岸）と、南の岸の段 ----------------
// 到着を判定する火（-36）のそばで槍をそろえる。川際だけに本人を残さない。
const TD_NORTHSTRAY = !/[?&]k1226tdns=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 南岸の段で川の北に残った一二人を渡す
const TD_END_SPREAD = !/[?&]k0102tdend=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 起きた渡りの組の終わりの一点を組ごとにずらす
const TD_MAEDA_SKIRT = !/[?&]k1226tdmr=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 前田の列は殿の槍衾の東を回って渡り口へ
const TD_CROSS_KEEP = !/[?&]k0102tdnc=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 渡る三つの手（柴田・丹羽・前田）を序の上限の間引きで削らない
const RG = { x: 0, z: -38 };                 // 殿の持ち場（渡り口の前）
const RR = round(RG, Math.PI, 56);           // 北から来る上杉の寄せ口（左右とも北の岸）
const PUSH = { x: 0, z: -48 };
const RETREAT_LINES = [{ x: 0, z: -46 }, { x: 0, z: -36 }, { x: 0, z: -27 }];
const RETREAT_NAMES = ['一つ目の篝火', '二つ目の篝火', '渡り口の篝火'];

// 謙信は馬廻を連れて北岸から指揮し、追手の圧力で織田を川へ追い込む。
//   1：先手の後ろで追撃を命じる。2：渡河を北岸の高みから見届ける。本人は斬り合わない。
function kenshinRide(rt, phase) {
  const F = rt.flags, g = F.kenshinG;
  const active = () => !rt.over && !F.ending && !rt.result?.down && rt.player.u.alive && rt.player.u.hp > 0;
  if (!g || !g.count || !active() || (F.kenshinPhase || 0) >= phase) return;
  F.kenshinPhase = phase;
  g.fixed = false; g.retreatOnly = false; g.noHunt = true; g.noRout = true; g.speed = 3;
  // 全員を非戦闘扱いにしても、高所に着いたら移動を終え、南を向いて待機する。
  g.arriveNoncombat = true;
  g.signalSerial = (g.signalSerial || 0) + 1;
  // 11/10 docs/tedorigawa_spec_1109.md：謙信は前線で斬り合わない。高所から追撃を差し向け、最後は北岸の高みで渡る織田を見ているだけ。
  g.aggro = 0; g.seekRange = 0; g.noRun = false; g.path = null; g.formation = 'line';
  for (const v of g.units) { v.noTarget = true; v.target = v.atk = null; v.charging = false; }
  if (phase === 1) {
    // 中盤＝大旗：殿の火の北の闇（先手の列の後ろ）で馬を止め、追手を差し向ける。
    g.order = 'move'; g.speed = 4.5; g.dest = { ...KENSHIN_WATCH[0] };
    g.onArrive = (q) => { q.order = 'hold'; q.facing = 0; };
    // 追撃の AI の④：一揆勢が横へ回り、渡り口の西の脇から逃げ道を狭める（渡り口そのものは塞がない）。
    const ik = F.kagaIkki;
    if (ik?.count) { ik.fixed = false; ik.order = 'move'; ik.speed = 2.6; ik.dest = { x: -44, z: -48 }; ik.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI / 2; }; }
    rt.after(10, () => {
      if (!active() || F.step > 2) return;
      rt.say('上杉謙信', '乱れた敵を追え。川へ追い込め', 4.5);
      rt.after(5, () => { if (active() && F.step <= 2) tedoAside(rt, '足軽', 'あの大旗……謙信の本隊じゃ', 3.5); });
    });
  } else {
    // 最後＝馬上の謙信を一度だけしっかり：渡り口の北の岸の高み。濁流へは入らず、ただ見ている（上杉の大軍は川の北に残る）。
    g.order = 'move'; g.speed = 5; g.dest = { ...KENSHIN_WATCH[1] };
    g.onArrive = (q) => { q.order = 'hold'; q.facing = 0; };
    if (F.biMat && !F.kenshinFlag) {
      const at = KENSHIN_WATCH[1], flag = nobori(rt.world, at.x - 4, at.z - 3, 'uesugi', 7.5);
      flag.userData.flag.material = F.biMat;
      rt.scene.add(flag); F.kenshinFlag = flag;
    }
    rt.after(9, () => { if (active()) tedoAside(rt, '組頭', '……謙信は岸の上で、こちらを見ておる', 4); });
  }
}
// 謙信の見る場所：中盤は殿の火の北の闇、最後は渡り口の北の岸（川の外）。
const KENSHIN_WATCH = [{ x: 24, z: -76 }, { x: -18, z: -33 }];

function releaseShibata(rt, crossing = false) {
  const F = rt.flags, g = F.shiba;
  if (F.shibaReleased) return;
  F.shibaReleased = true;
  // ここは柴田の旗本だけを渡す。南岸への追手は本人の渡河の下知後に出す。
  // 最初の火へ下がる段で出すと、残る二つの持ち場の間に追手が重なってしまう。
  g.fixed = false; g.retreatOnly = true; g.formation = 'column'; g.colW = 2;
  g.order = 'path'; g.path = [[0, FORD.z], [2, SOUTH.z], [20, 94]]; g.pathIdx = 0; g.speed = 2;
  g.aggro = 0; g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; };
  // 本隊が渡った知らせも、持ち場の退き太鼓が鳴った後の組頭の下知にまとめる。
}

// 川の口と追手の役目を一秒ごとに数える。川の中の兵は止めない。
function fordTick(rt) {
  const F = rt.flags, f = F.ford, relief = rt.t < F.reliefUntil;
  monogashiraDuel(rt);
  const rise = Math.max(0, Math.min(1, (rt.t - 40) / 140));
  f.width = 8 - rise * 2; f.capacity = Math.floor(f.width * 4);
  // 川床は初めに描いた幅のまま。列の詰まりで浅瀬そのものを深くしない。
  f.inside = 0; f.queue = 0; f.pressure = 0;
  let weak = null, weakScore = Infinity, fordTarget = null, targetScore = Infinity;
  for (const u of rt.army.units) {
    // 救助待ちの深手と後送中の介助者は通常の列で歩けない。詰まりや追手の狙いに数えない。
    if (!u.alive || u.dying || u.gone || u.woundOut || u.rearWound || u.downed || u.dragging || u.noTarget || u.isStruct) continue;
    if (u.team === 1) {
      // 後送中・転倒中・出発前の追手は、渡り口を押す戦力に数えない。
      if (!u.fleeing && !u.rearWound && !u.downed && !u.noTarget && !u.group?.routed &&
          (!u.group?.tedoFrom || u.group.tedoActive) &&
          u.pos.z > -58 && u.pos.z < -24 && Math.abs(u.pos.x) < 24) f.pressure++;
      continue;
    }
    if (!u.tedoWait) u.tedoWait = { x: 0, z: 0 };
    if (u.pos.z > -24 && u.pos.z < 28 && Math.abs(u.pos.x - 2) < 12) f.inside++;
    if (u.group?.order === 'path' && u.pos.z >= -42 && u.pos.z <= -24 && Math.abs(u.pos.x - 2) < 12) f.queue++;
    if (u.isPlayer || u.fleeing || u.invuln || u.pos.z >= 28 || u.pos.z < -75) continue;
    const score = u.hp / u.maxHp + (u.group?.morale || 0) / 100;
    if (score < weakScore) { weakScore = score; weak = u; }
    const d = Math.abs(u.pos.z + 10) + Math.abs(u.pos.x - 2);
    if (d < targetScore) { targetScore = d; fordTarget = u; }
  }
  // 荷駄が押されると口が八秒塞がる。押し返せば詰まりがほどける。
  if (!F.cargoCleared && f.queue >= 6 && f.cargoUntil === 0) f.cargoUntil = rt.t + 8;
  // 荷を落とす任務の間は、本人が実物の荷へ着くまで片付いた知らせを出さない。
  if (!F.cargoCleared && (!F.paceKonzatsu || F.konzatsuDone) && (relief || (f.cargoUntil > 0 && rt.t >= f.cargoUntil))) {
    F.cargoCleared = true;
    messengerNews(rt, rt.player.u, '荷をどけた！　列が動いたぞ。北岸を守れ！');
  }
  const cargo = !F.cargoCleared && f.cargoUntil > rt.t;
  f.jam = Math.max(0, f.queue - 8) + (cargo ? 8 : 0) + (relief ? 0 : f.pressure);
  // 川中の先頭は後列を待つ。川中の人数で後列の入場まで止めると、
  // 両方が待ち続ける。入口の流量だけを絞り、浅瀬へ順に歩かせる。
  let room = relief ? 5 : cargo ? 1 : 3;
  // 後ろの隊の渡河許可も先に数える。隊の順で枠を超えて兵を入れない。
  // 一巡目は残る許可を数え、二巡目だけ空いた枠を配る。
  // 12/05 クラウド手取川の持ち主（_tedo_fordwatch2：枠が組の順に配られ、列の後ろ (−7,−35) の者が枠を六秒持ったまま歩み0.0〜0.4、
  //   口の前の者が十数秒待った）：二巡目は待つ者を集め、口に近い（z の大きい）者から枠を配る
  const cand = F._fordCand || (F._fordCand = []);
  cand.length = 0;
  for (let pass = 0; pass < 2; pass++) for (const g of rt.army.groups) {
    if (!g.tedoCrossing && !F.crossGroups.includes(g)) continue;
    for (const u of g.units) {
      // 順番待ちをしない本人と、入口の外にいる兵には渡る枠を配らない。
      // moveWay の待機範囲にそろえ、離れた列が入口の三人分を使い切るのを防ぐ。
      // 逃走・後送・転倒中の兵に枠を預けず、歩ける後続を先に渡す。
      // 立ち直った兵は次の確認で改めて順番に入る。
      if (!u.alive || u.dying || u.gone || u.woundOut || u.fleeing || u.rearWound || u.downed || u.dragging || u.noTarget ||
          u.isPlayer || g.routed || g.order !== 'path' ||
          u.pos.z < -42 || u.pos.z >= -24 || Math.abs(u.pos.x - 2) > 12) continue;
      if (u.tedoAdmitUntil > rt.t) { if (pass === 0) room--; continue; }
      if (pass === 1) cand.push(u);
    }
  }
  while (room > 0 && cand.length) {
    let bi = 0;
    for (let i = 1; i < cand.length; i++) if (cand[i].pos.z > cand[bi].pos.z) bi = i;
    cand[bi].tedoAdmitUntil = rt.t + 6; room--;
    cand[bi] = cand[cand.length - 1]; cand.length--;
  }
  cand.length = 0;
  // 殿が先に退く場合も、本隊の後続を川の途中で止めない。
  // 大軍は軽い列のまま。押した時が、渡る列の歩みに変わる。
  if (F.step >= 2 && F.step <= 4 && F.mainCross < 100) {
    F.mainCross = Math.min(100, F.mainCross + (relief ? 2 : f.jam > 10 ? 1 : 1.4));
    for (let i = 0; i < F.main.length; i++) F.main[i].moveTo(i ? 4 : 0, -54 + F.mainCross * 1.46, 1.2);
  }
  if (F.step === 2 && !F.shibaReleased) {
    const g = F.shiba, lord = F.shibaU;
    const danger = rt.army.nearestEnemy(lord, 6, (o) => !o.fleeing && !o.woundOut);
    if (danger || lord.hp < lord.maxHp * 0.5) {
      // K365 クラウド（途中から続けるの通し）：段2から続けると柴田の手の行き先（dest）が無く、ここで落ちて戦が止まった。無ければ作る
      // 12/05 18:55 UTC クラウド 手取川の持ち主（act bot 1836 二本：196〜261秒、柴田勝家の手 八人が (-8,-29) に着いたまま
      //   毎秒 move を掛け直され、六十歩内の上杉を前に二十秒ずつ三度立ち尽くした）：着いた後は持ち場で北へ槍を向けて構える（hold の寄る輪で斬り合う）
      //   （危なさが去った後も move のまま残るので、危なさの有無に関わらず着いたら構えに替える）
      if (Math.hypot(g.center().x + 8, g.center().z + 28) >= 3.5) { g.order = 'move'; if (g.dest) { g.dest.x = -8; g.dest.z = -28; } else g.dest = { x: -8, z: -28 }; g.speed = 2.5; }
    }
    if (g.order === 'move' && g.dest && g.dest.z === -28 && g.dest.x === -8 && Math.hypot(g.center().x + 8, g.center().z + 28) < 3.5) {
      g.order = 'hold'; g.facing = Math.PI; g.formation = 'yari'; g.width = 10; g.anchor.x = -8; g.anchor.z = -28;
    }
  }
  if (F.step === 2 && !relief && f.queue > 10 && f.pressure > 3 && weak &&
      rt.t >= (F.panicAt || 0) && (F.panicN || 0) < 4) {
    F.panicAt = rt.t + 12; F.panicN = (F.panicN || 0) + 1;
    weak.fleeing = true;
    weak.moraleFleeDir = { x: weak.pos.x < 2 ? -0.15 : 0.15, z: 1 };
    rt.say('足軽', '後ろから来る！　押すな、川へ落ちるぞ！', 3);
  }
  for (const g of F.pursuit || []) {
    if (!g.tedoActive || g.routed) continue;
    if (rt.army.duel && rt.army.duel.foe.group === g) continue;   // 一騎打ちの相手の隊の狙いは保つ
    // 渡河の経路や川岸で待つ下知を、毎秒の狙い直しで破らない。
    // 北岸の手負いを再び狙うと、渡る先手が引き返し、待つ後続も列を離れる。
    if (g.noHunt || g.retreatOnly || g.order === 'path') { g.focus = null; continue; }
    if (g.order === 'attack' && !g.tedoRelieved) {
      if (g.tedoRole === 'ranged') { g.focus = fordTarget; continue; }
      if (g.tedoRole === 'second') { g.focus = weak; continue; }
      if (g.tedoRole === 'horse') g.focus = weakScore < 1.5 ? weak : null;
    } else g.focus = null;
    if (g.tedoRole === 'front' || g.tedoRole === 'horse') {
      if (relief && F.step === 2 && !g.tedoRelieved) {
        g.tedoRelieved = true; g.order = 'hold'; g.aggro = 3;
        g.anchor.x = g.units[0].pos.x; g.anchor.z = Math.min(-64, g.units[0].pos.z); g.focus = null;
      } else if (!relief && g.tedoRelieved) {
        g.tedoRelieved = false; g.order = 'attack'; g.aggro = 8;
        const at = F.dp?.cur?.at || RG; g.anchor.x = at.x; g.anchor.z = at.z;
      }
    }
  }
}
// 11/11 クラウドす：後衛が先手を少し受けて崩れる（止める→崩れる→殿の火で止める）。
//   崩れた兵は振り返らず渡り口へ走り、使番の「後衛、破られました！」で殿の火が二の線だと分かる。
function koeiBreak(rt) {
  const F = rt.flags, g = F.koei;
  if (!g || g.tedoBroke) return;
  const live = () => !F.ending && !rt.over && rt.player.u.alive && g.count && !g.tedoBroke;
  rt.after(22, () => {
    if (!live()) return;
    g.tedoBroke = true;
    g.fixed = false; g.retreatOnly = true; g.noHunt = true; g.focus = null;
    g.aggro = 0; g.seekRange = 0; g.formation = 'column'; g.colW = 2; g.speed = 3.4;
    // 11/15 K340（bot「rear で20秒止まる兵」）：殿の槍列（x-7〜7・z-52）と弓組の真ん中を抜けようとして詰まり、百秒で数歩しか進まなかった。列の西の脇を回って渡り口へ
    g.order = 'path'; g.path = [[-17, -58], [-15, -40], [-7, FORD.z - 1], [0, FORD.z + 6], [2, SOUTH.z], [SOUTH.x - 14, SOUTH.z + 22]]; g.pathIdx = 0;
    g.onArrive = (q) => { q.order = 'hold'; };
    // 11/18 クラウド 手取川の持ち主（act bot）：狙われぬ者（noTarget）は着いた数えの外で、南岸の行き先 (-10,56) の二歩手前で path のまま立ち続けた。着いた数えに入れる
    g.arriveNoncombat = true;
    for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.pullUntil = rt.army.time; u.watch = null; u.moveTo = null; u.noTarget = true; }
    sfx('messenger', 0.8);
    rt.say('使番', '後衛が崩れました！　上杉が来ます！', 3.5);
    F.tedoCallUntil = Math.max(F.tedoCallUntil || 0, rt.t + 3.5);
    rt.after(4, () => { if (!F.ending && !rt.over && rt.player.u.alive) tedoAside(rt, '組頭', '次の篝火で槍をそろえ、退く味方を通せ！', 3.5); });
  });
}
// この戦だけ、刻限で殿を下げる。共通の段が敵を自動で敗走させる処理は使わない。
function* preparePursuitK(rt, steps, bank) {
  const all = rt.flags.pursuit || (rt.flags.pursuit = []);
  for (const s of steps) for (const w of s.tedoWaves || []) {
    w.groups = [];
    const front = w.foes(rt, { tdPush: true }), back = w.foes(rt, { tdPush: false });
    for (let i = 0; i < front.length; i++) {
      const sp = front[i], other = back[i] || sp;
      // 11/19 06:55 UTC クラウド 手取川の持ち主（act bot の記録 7〜31秒：南岸の段まで出番を待つ追手四組・約五十人が、柴田の本陣の旗 (0,-74) の十歩北 (2,-84) の一点に重なって棒立ち＝本陣の目の前に討てない敵の塊）：
      //   南岸の追手は謙信の馬廻 (20,-100) より奥の闇（z -114〜-118）に左右へ散らして待たせる。渡りの段で早足に北の水際へ寄せる（下の forEach）。
      const nb = bank ? all.filter((q) => q.tedoBank === 1).length : 0;
      // 12/05 クラウド 手取川の持ち主（描かずの記録：段2の入りに謙信の先手が z -157＝火から百二十 m 北に出た）：
      //   all には前の段の追手も入るので、最初の段の組の順は最初の段の組だけで数える（前は all.length で数え、先に組が多いと闇の奥へ押し出された）。
      const no = s.tedoOpening ? all.filter((q) => q.tedoOpening).length : 0;
      yield 1; const g = yield* enemyGroup.k(rt, { fixed: true, faction: 'uesugi', name: sp.name,
        // 柴田の旗本から北へ離し、集合中に待機中の追手を討たせない。
        // 先手は東、騎馬は西へ分け、下知で寄せる時も中央の縦列と重ねない。
        // 最初の二隊だけ十二メートル近づけ、殿が接敵前に刻限を迎える待ちを減らす。
        anchor: { x: bank ? 2 + (nb % 2 ? 1 : -1) * (8 + (nb >> 1) * 12) : s.tedoOpening ? (no === 0 ? 18 : -18) : /回り込む/.test(sp.name) ? 22 : sp.from.x * 0.3,
          // 11/19 クラウド 手取川の持ち主：段1の 60・90秒に本人の三十〜六十歩の敵が 33〜35人（物差し四十）。先手・騎馬が北の闇（z -92）で本人から六十五歩の外に待っていた。
          //   最初の二隊をさらに六歩寄せる（z -86・北の塚から二十歩余り・闇で待つ列の z -84 より北のまま）。
          z: bank ? -114 - (nb >> 1) * 4 : s.tedoOpening ? -86 - Math.min(no, 2) * 14 : -100 - all.length * 3 }, facing: 0,
        order: 'hold', noAI: true, fire: false, aggro: 0, seekRange: 0, width: sp.width || 12, formation: sp.formation || 'yari', morale: 100, noRout: true }, dress(sp.list, UESUGI));
      g.tedoOpening = s.tedoOpening;
      g.tedoSpec = sp.list; PURSUIT_RT = rt;   // 12/12 出番で作りの数まで足し直す（tedoRefill）
      // 11/6 BT：七尾を落とした勢いの上杉は、雨の夜に退く織田より強い（小勢が殿に討ち減らされて逃げる形をやめる）。
      g.dmgMult = 1; g.defMult = 1.7; g.tedoBank = bank; g.tedoFlank = /回り込む/.test(sp.name); all.push(g); g.tedoBow = sp.kind === 'bow';
      // 12/19 19:55 UTC クラウド手取川の持ち主（act bot --mobile 描かず 1949 の見張り：南岸の段の追手『渡ってくる上杉勢』『東へ回る上杉勢』『西の浅瀬を渡る上杉勢』
      //   『浅瀬を渡る上杉の新手・二番手』『北の岸の弓衆』が、出番の前の 80〜82秒に共通の総掛かり（all_out.js の前線を張る・見える敵へ）で闇の奥 (z−114) から北岸へ出され、
      //   北岸の篝火の段の 130〜245秒に本人の二十五歩内で四〜十組が斬り掛かり、渡りの段の入りで倒れた（1945・1934 の二本）。南岸の段の波が先に北岸で使われ尽くす元でもある）：
      //   南岸の追手は出番（tedoActive）まで総掛かりに入れない（兵の数・強さ・出る刻は同じ・?k1219tdhs=0 で前）
      if (bank && TD_HOLDSOUTH) g.histStay = true;
      g.tedoRole = g.tedoBow ? 'ranged' : sp.list.some((q) => q.type === 'cavalry') ? 'horse' : /二の手|回り込む/.test(sp.name) ? 'second' : 'front';
      // 11/18 クラウド 手取川の持ち主（act bot 325秒 達成・受けた傷56「ちょっと簡単すぎ。もっと強い奴と斬り合いたい」）：
      //   北岸の火で受ける謙信の先手と騎馬の刃だけ、本人へは1.3倍（味方への刃は素のまま。渡りと南岸の段は変えない）
      // 11/18 クラウド 手取川の持ち主（act bot 200秒で倒れた・浅瀬を渡る段で侍と騎馬の刃21が続いた）：
      //   隊は渡りの段へも追って来るので、1.3倍は北岸の火の段（step 2 まで）だけに。渡りと南岸では素のまま。
      // 11/18 クラウド 手取川の持ち主（act bot 186秒で倒れた・北岸の火の段の終わりに命五割を切ってから侍21の刃が四つ続いた）：命が半分を切ったら素の刃に戻す。
      // 11/18 21:58 手取川の持ち主（act bot 201秒 渡りの段の入りで倒れた・北の水際 (9,-33) で上杉の騎馬と二の手に背から囲まれ、侍21の刃が十七秒に八つ）：
      //   渡りの段（step 3）で本人の命が四割を切ったら、追手の刃を本人へだけ七割に（倒れずに濁流へ入り切れる間を残す。南岸の段・味方への刃は素のまま）
      if (!bank && (g.tedoRole === 'front' || g.tedoRole === 'horse' || g.tedoRole === 'second')) {
        const strong = g.tedoRole !== 'second';
        Object.defineProperty(g, 'dmgMultPlayer', { configurable: true, get: () => {
          const P = rt.player.u, low = P.hp < P.maxHp * CROSS_LOW;
          if (rt.flags.step === 3 && low) return 0.7;
          return strong && rt.flags.step < 3 && P.hp >= P.maxHp * 0.5 ? 1.3 : 1;
        }, set() {} });
      }
      g.tedoFrom = [sp.from, other.from];
      // 11/10：出番を待つ闇の追手は討つ的にしない（七尾の報の間に本人が斬り込み、待つ列と斬り合って倒れていた。指示書「始めはまだ敵が来ず静か」）。
      for (const v of g.units) v.noTarget = true;
      w.groups.push(g);
    }
  }
}
// 初めから置いた隊を動かす。段が替わっても出発済みの隊を引き戻さない。
// 12/12 17時 クラウド 手取川の持ち主（kaito「敵はちょびちょび湧かせず、まとまった数で押し寄せる」）：描かず・携帯の見なしの 268秒（南岸の段）に、
//   出番の追手が 土手を越える上杉勢 2（作り 13）・西へ回る上杉勢 2（13）・追いすがる上杉の殿 4（16）・浅瀬を渡る上杉の新手 2 だった。
//   preparePursuit が全部の波を開幕に作り、tedoMemCap（携帯の上限 250）が開幕に待つ組を二人まで削るため。生きた兵は上限いっぱい（249）で、
//   内 七十余人は本人から遠くで休む兵（tedoIdleFar・idle_park）。出番の時に、本人から百m より遠く・カメラから九十m より遠くで休む名の無い徒の兵を
//   （一組三人は残して）同じ数だけ外し、作りの数まで名の無い兵を足し直す（queueSpawn＝一コマ二人ずつ・見える所には湧かせない）。生きた数は変えない＝重さは増えない。?tdrefill=0 で前
let PURSUIT_RT = null;
onF84Exit(() => { PURSUIT_RT = null; });   // 12/23 F84（?f84leak=1 の時だけ呼ばれる）：題へ戻った後も前の戦（Battle）を丸ごと掴み、次の戦の後まで残った（全戦の一回ずつの流し・ヒープの写しの根からの道はこれ一本）。出番で必ず置き直す
const TD_LATER2 = !(typeof location !== 'undefined' && /[?&]k1228tdl2=0\b/.test(location.search));   // 12/28 下の tedoRefill の注
const TD_SEAT = !(typeof location !== 'undefined' && /[?&]k1227tdseat=0\b/.test(location.search));
const TD_REFILL = !(typeof location !== 'undefined' && /[?&]tdrefill=0\b/.test(location.search));
function tedoRefill(g) {
  const rt = PURSUIT_RT, A = rt?.army, spec = g.tedoSpec;
  if (!TD_REFILL || !A || !spec || rt.over || rt.flags.ending || !A.queueSpawn || !rt.player?.u) return;
  const want = spec.reduce((a, q) => a + (q.n ?? 1), 0);
  let have = 0; for (const u of g.units) if (u.alive && !u.gone) have++;
  g._tdMore = false;
  let need = want - have - (TD_LATER2 ? g._tdPend || 0 : 0);
  if (need < 2) { g._tdRefilled = true; return; }
  const base = spec.filter((q) => !q.o?.name && q.type !== 'busho').sort((a, b) => (b.n ?? 1) - (a.n ?? 1))[0];
  if (!base) return;
  let live = 0; for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter') live++;
  // 12/27 05:20 UTC クラウド 手取川の一時間の持ち主（03:55 の【未】一つ目の段の追手が出番に 1人・0人／段2 で本人の二十五m に敵0 が二百秒）：
  //   act bot --mobile 描かず 0507 の数え（t95）で、生きた兵 150 のうち上杉 61 人が四十余りの組に一〜五人ずつ散り、北岸の波は作り 13〜25 に対し 0〜2 人、
  //   段2 は 79〜270秒 本人の二十五m に敵0・討0。空きを 250（realCapOf）で数えて足りると見て足し、出す所（units.js spawnSteps）が上限 150 で 0 人に削っていた。
  //   上限は 150 で数え、足りない分は ①遠くで休む兵 ②出番を待つ南岸の追手（闇の奥・カメラから九十m より遠く・映っていない名の無い兵・一組一人は残す。出番で同じ足し直しで戻る）
  //   ③共通の眠らせ（sleepFarFor・画面の外の遠い組）の順で空け、足す数は capKeep で削らせない。兵の数の上限は同じ・?k1227tdseat=0 で前
  const seat = TD_SEAT && REALCAP_Q;
  let room = (seat ? Math.min(realCapOf(rt.def), REALCAP_Q) : realCapOf(rt.def)) - live - (A.pendingSpawn || 0) - (seat ? 2 : 4);
  if (room < need) {
    const me = rt.player.u.pos, cam = rt.camera?.position, left = new Map();
    for (const u of A.units) {
      if (room >= need) break;
      const q = u.group;
      if (!u.alive || u.gone || !u.idleSkip || u.name || u.mounted || u.type === 'busho' || u.isPlayer || u.stdHeld || u.isStandard || !q || q === g || q.isPlayerSquad) continue;
      if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 100 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 90) || tdSeen(rt, u)) continue;   // 12/25 映っている兵は消さない
      let n = left.get(q); if (n == null) { n = 0; for (const v of q.units) if (v.alive && !v.gone) n++; }
      if (n <= 3) continue;
      try { A.despawn(u); left.set(q, n - 1); room++; } catch (e) { /* そのまま */ }
    }
    if (seat && room < need) {
      const cam = rt.camera?.position;
      for (const q of rt.flags.pursuit || []) {
        if (room >= need) break;
        if (q === g || q.tedoActive || q.routed || q.tedoBank !== 1) continue;
        let n = 0; for (const v of q.units) if (v.alive && !v.gone) n++;
        for (const u of q.units) {
          if (room >= need || n <= 1) break;
          if (!u.alive || u.gone || u.name || u.mounted || u.type === 'busho' || u.stdHeld || u.isStandard) continue;
          if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 70 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 90) || tdSeen(rt, u)) continue;
          try { A.despawn(u); n--; room++; } catch (e) { /* そのまま */ }
        }
      }
      // 12/28 10:20 UTC クラウド 手取川の一時間の持ち主（08:55 の【未】TD_LATER は段2 の討ち 6→12〜21 だが重さの帳 95% +12〜20%・一コマ中央は同じ）：
      //   中央が同じで 95% だけ上がる＝続く重さでなく一コマに寄った山。08:55 の版は出番の来ていない北岸の後の持ち場の兵を一コマで二十人余り外していた（外す所は数に上限が無い）。
      //   TD_LATER2：同じ空け（出番の来ていない北岸の組・本人七十m・カメラ九十m より遠い・映っていない・一組一人は残す）を、一度の呼びで三人まで・一秒ごとに続けて空け、
      //   空いた分だけ足す（足す所 queueSpawn は一コマ二人・四ms まで）。足した数は待ちの数（_tdPend）で数え、二重に足さない。?k1228tdl2=0 で前
      if (TD_LATER2 && room < need) {
        let k = 0;
        for (const q of rt.flags.pursuit || []) {
          if (room >= need || k >= 3) break;
          if (q === g || q.tedoActive || q.routed || q.tedoBank !== 0) continue;
          let n = 0; for (const v of q.units) if (v.alive && !v.gone) n++;
          for (const u of q.units) {
            if (room >= need || n <= 1 || k >= 3) break;
            if (!u.alive || u.gone || u.name || u.mounted || u.type === 'busho' || u.stdHeld || u.isStandard) continue;
            if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 70 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 90) || tdSeen(rt, u)) continue;
            try { A.despawn(u); n--; room++; k++; } catch (e) { /* そのまま */ }
          }
        }
        if (k >= 3) g._tdMore = true;
      }
      if (room < need && !g._tdMore) room += sleepFarFor(rt, need - room, 90);
    }
  }
  const add = Math.min(need, room);
  if (add < 2) return;
  if (seat) g.capKeep = add;
  if (TD_LATER2 && seat) {
    g._tdPend = (g._tdPend || 0) + add;
    A.queueSpawn(g, dress([{ ...base, n: add }], UESUGI), () => { g._tdPend = Math.max(0, (g._tdPend || 0) - add); });
    rt.flags.tdRefillN = (rt.flags.tdRefillN || 0) + add;
    if (add >= need) g._tdRefilled = true;
    return;
  }
  A.queueSpawn(g, dress([{ ...base, n: add }], UESUGI));
  rt.flags.tdRefillN = (rt.flags.tdRefillN || 0) + add;
  g._tdRefilled = true;
}
// 12/27 02:20 UTC クラウド 手取川の一時間の持ち主（台帳 12/26 23:45 の【未】①：北岸の篝火の一つ目の持ち場で九十秒から八百秒余り本人の二十五m に敵0）：
//   POSLOG_X（0202-2）で照らすと、一つ目の段の追手は出番の時に生きた兵が上限いっぱいで tedoRefill の空きが二人に足りず足し直されず、
//   一組は 0人・もう一組は 1人（北の (8,-83) で動けず）のまま 141〜451秒続いた＝寄せる兵が居ないので本人の働きで段が閉じなかった。
//   出番の一度きりで諦めず、足し直せるまで四秒ごとに（最長四十秒）試し直す。足すのは一度だけ（討たれた兵の補いはしない）・
//   外すのは今まで通り本人から百m・カメラから九十m より遠い映っていない休む兵だけ（?k1227tdrr=0 で前）
const TD_REFILL_RETRY = !(typeof location !== 'undefined' && /[?&]k1227tdrr=0\b/.test(location.search));
function tedoRefillRetry(g) {
  const rt = PURSUIT_RT;
  if (!TD_REFILL_RETRY || !rt || g._tdRefilled || g._tdRetry) return;
  g._tdRetry = true;
  let n = 0;
  const again = () => {
    if (g._tdRefilled || !g.tedoActive || g.routed || rt !== PURSUIT_RT || rt.over || rt.flags.ending || ++n > (TD_SEAT && REALCAP_Q ? (TD_LATER2 ? 90 : 30) : 10)) return;   // 12/27 05:40 TD_SEAT：0529 で一つ目の段の騎馬の後続が四十秒の内に空かず 0 人のまま（段の 150 秒）→ 百二十秒まで試す
    tedoRefill(g);
    if (!g._tdRefilled) rt.after(TD_LATER2 && g._tdMore ? 1 : 4, again);   // 12/28 TD_LATER2：三人ずつ空けている間は一秒ごと
  };
  rt.after(4, again);
}
const TD_RUN = !(typeof location !== 'undefined' && /[?&]k1227tdrun=0\b/.test(location.search));
function advancePursuit(g, at, push) {
  // 12/27 05:35 UTC クラウド 手取川の一時間の持ち主（act bot 0507・0516 の組ごとの数え）：開幕に上限で 0 人に削られた波（上杉の騎馬の後続・上杉の旗本・上杉の騎馬の二番手）は
  //   !g.count で出番に一度も起きず、足し直し（tedoRefill）にも届かず、北岸の段の騎馬の群れが丸ごと出なかった。作り（tedoSpec）のある組は 0 人でも出番に起こして足し直す（?k1227tdseat=0 で前）
  if (g.tedoActive || g.routed || (!g.count && !(TD_SEAT && REALCAP_Q && g.tedoSpec))) return;
  g.tedoActive = true; g.fixed = false; g.fire = true; g.aggro = 8; g.seekRange = 28;
  if (TD_HOLDSOUTH && g.tedoBank === 1) g.histStay = false;
  tedoRefill(g); tedoRefillRetry(g);
  for (const v of g.units) v.noTarget = false;
  // 控えは待機を保ち、出発した追手だけは前線の隙へ寄せる。
  g.frontlineMobilize = true;
  if (g.tedoFlank) {
    g.order = 'path'; g.formation = 'column'; g.colW = 2;
    g.path = [[push ? -26 : 26, -58], [push ? -18 : 18, -40]]; g.pathIdx = 0;
    g.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.anchor.x = at.x; q.anchor.z = at.z; };
  } else if (g.tedoBow) {
    g.order = 'move'; g.dest = { x: 16, z: -46 };
    g.onArrive = (q) => { q.order = 'hold'; q.anchor.x = 16; q.anchor.z = -46; };
  } else if (at.z > 0) {
    // 11/19 02:55 UTC クラウド 手取川の持ち主：南岸の段 200秒（段の二十秒）に本人の六十歩内の敵 3人・追手は皆まだ北の水際（七十歩）。
    //   南岸の追手は北の水際から駆け足で浅瀬を渡る（3→4.2）。勝ちに乗った追い討ちの速さ。段の波も三秒ずつ早める（5・12・14→3・9・11秒）。
    g.order = 'path'; g.formation = 'column'; g.colW = 2; g.aggro = 2; g.speed = 4.2;
    // 11/21 クラウド 手取川の持ち主（act bot 描かずの記録：南岸の新手三組 31人が川の半ば z 8〜13 で流され溺れて一組 3〜4人まで減り、
    //   本人の十五 m 内の敵が段の間ずっと 0〜1・段4の討ち取り 0〜1）：四人に三人は濁流を押し切って南岸へ上がる。残りは今までどおり流れに呑まれうる。
    g.units.forEach((v, i) => { if (i % 4) v.tedoNoDrown = true; });
    // 11/21 クラウド 手取川の持ち主（act bot：南岸の段の新手が段の四十〜八十秒まで本人の三十歩の外）：浅瀬の半ばから上がる新手も
    //   北岸の渡り口（z−26）へ一度戻ってから南へ来ていた。もう渡り口より南にいる組は、そのまま南岸へ渡る。
    const c0 = g.center();
    // すでに南岸にいる退き道の追手は、浅瀬へ引き返さず旗へ向かう。
    g.path = c0.z >= SOUTH.z ? [] : c0.z > FORD.z + 10 ? [[c0.x * 0.5 + 2, Math.max(c0.z, 12)], [4, SOUTH.z]] : [[2, FORD.z], [4, SOUTH.z]]; g.pathIdx = 0;
    // 12/05 07:55 UTC クラウド手取川の持ち主（act bot を描かずに見張った記録：段4の後半『退き道の旗』(4,64) の百十秒、
    //   本人の一番近い敵が二十〜三十九歩・討ち取り0）：退き道の旗の追手も道の終わりと持ち場が南岸の篝火 (4,34) のままで、旗の三十歩北で止まっていた。
    //   持ち場が南岸の篝火より十歩以上南の時は、篝火の先の土手を越えて旗の六歩北まで寄せ、そこを持ち場にする（兵の数・刃は同じ）。
    const far = at.z > SOUTH.z + 10, ax = far ? at.x : SOUTH.x, az = far ? at.z - 6 : SOUTH.z;
    // 12/05 08:50 UTC：土手の半ば（南岸の篝火の際より南）へ移した組は、篝火へ戻らずそのまま旗の前へ。
    if (far && c0.z > SOUTH.z - 4) { g.path = [[ax, az]]; g.pathIdx = 0; }
    else if (far || !g.path.length) g.path.push([ax, az]);
    g.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.anchor.x = ax; q.anchor.z = az; };
    g.tdBankPath = true;
  } else {
    // 遠い寄せ口で攻撃の間合いを待たせず、まず殿の列へ歩かせる。
    g.order = 'move'; g.speed = 3; g.formation = 'yari'; g.yariRanks = 2;
    g.dest = { x: at.x, z: at.z };
    // 12/05 クラウド 手取川の持ち主（描かずの記録：段2の入り 119〜164秒、謙信の先手が火の四十 m 北 (17,-77) で
    //   退く味方の列に掛かって止まり、火の本人の二十五歩内の敵 0 が三十秒余り続いた）：最初の段の先手と騎馬は、
    //   行く道では十歩内の者だけを相手にして火の列まで寄せ、着いてから二十八歩の追いに戻す（兵の数・刃は同じ）。
    //   待つ間に闇の奥（z -125）まで下がっていた組は、勝ちに乗った追い討ちの駆け足（南岸の追手と同じ 4.2）で寄せる。
    if (g.tedoOpening) { g.seekRange = 10; const c0 = g.center(); if (Math.hypot(c0.x - at.x, c0.z - at.z) > 60) g.speed = 4.2; }
    // 12/27 06:20 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 描かず 0558 の組ごとの数え：段2 の 85〜190秒 本人の二十五m に敵 0〜1・討0。
    //   出番の『上杉の騎馬の後続』『上杉の二の手』が本人から百〜百三十五m の闇の奥（足し直しの兵は見えない所に出る）から歩み 3 で寄せ、着くのに四十秒余り）：
    //   最初の段の組でない北岸の波も、行き先から六十m より遠い時は最初の段と同じ追い討ちの駆け足（4.2）で寄せる（兵の数・刃・出る刻は同じ・?k1227tdrun=0 で前）
    else if (TD_RUN) { const c0 = g.count ? g.center() : g.anchor; if (c0 && Math.hypot(c0.x - at.x, c0.z - at.z) > 60) g.speed = 4.2; }
    g.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.anchor.x = at.x; q.anchor.z = at.z; if (q.tedoOpening) q.seekRange = 28; };
  }
}
// 12/05 08:50 UTC クラウド手取川の持ち主（act bot を描かずに組ごとに見張った記録：段4の後半『退き道の旗』(4,60) で、
//   波の組は渡りの段から北の水際 (x,-44) で待ち、波の下知で百歩余りを浅瀬と土手を越えて歩き、旗に着くのが段の百秒前後＝
//   旗の八十秒、本人の一番近い敵が十八〜四十三歩・討ち取りがほぼ増えない）：退き道の旗へ出る波の組が、まだ川の北にいて、
//   今いる所も筋書きの出所『土手の半ば』(from) も絵に映らない時（目の後ろか七十歩より遠い）だけ、組ごと from へ移す。
//   映る時は今まで通り北から歩かせる（目の前で急に現れる形にしない・K153）。兵の数・刃・出る刻は同じ。
function tedoUnseenAt(rt, x, z) {
  const cam = rt.camera;
  if (!cam) return false;
  const e = cam.matrixWorldInverse.elements, y = rt.world.heightAt(x, z) + 0.9;
  const depth = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
  return depth < -6 || Math.hypot(x - cam.position.x, z - cam.position.z) > 70;
}
function tedoStageUnseen(rt, g, push) {
  const fr = g.tedoFrom?.[push ? 0 : 1];
  if (!fr || g.tedoActive || g.tedoBank !== 1 || !g.count) return;
  const c = g.center();
  if (c.z > 0 || !tedoUnseenAt(rt, c.x, c.z)) return;
  const w = Math.max(4, g.halfWidth ? g.halfWidth() : 6);
  // 12/05 クラウド手取川：本人が旗で北を向くと土手の半ば (from) が映り、最初の波が北の水際から百歩歩いていた。
  //   from が映る時は、北の水際から from への道の途中で映らない一番近い所（四分の三・半ば・三分の一）まで移す
  let tx = 0, tz = 0, ok = false;
  for (const f of [1, 0.75, 0.65, 0.5, 0.33]) {
    tx = c.x + (fr.x - c.x) * f; tz = c.z + (fr.z - c.z) * f;
    // 12/12 16:00 UTC クラウド手取川の持ち主（描かずの組の見張り・南岸の段 230〜256秒）：『浅瀬を渡る上杉の二番手』が出所 (−8,2) の深み（深さ 1.6〜2.0m）へ
    //   移され、浅瀬に入れず濁流に西へ流され続けた（中心 x −8→−21・二十五秒斬り合い0・本人の百m 内に敵二百人で斬り合い0〜1の元の一つ）。
    //   移す先が腰より深い時は、浅瀬の芯（x≈2）へ寄せて膝ほどの所に置く（出る刻・兵の数は同じ・?k1212tdsh=0 で前）。
    if (!/[?&]k1212tdsh=0(&|$)/.test(location.search)) for (let k = 0; k < 10 && rt.world.waterDepthAt(tx, tz) > 0.8; k++) tx += (2 - tx) * 0.3;
    if ([[0, 0], [-w, 0], [w, 0], [0, -6], [0, 6]].every(([ox, oz]) => tedoUnseenAt(rt, tx + ox, tz + oz))) { ok = true; break; }
  }
  if (!ok) return;
  const dx = tx - c.x, dz = tz - c.z;
  for (const u of g.units) {
    if (!u.alive || u.gone) continue;
    u.pos.x += dx; u.pos.z += dz; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
    u._cpx = undefined; u._farGap = null; u.tedoBreath = 0; u.warpedOnce = true;   // 映らない所の置き直しは「一息で飛んだ」に数えない（本能寺・田野と同じ印）
    u.mesh?.position.set(u.pos.x, u.pos.y, u.pos.z);
  }
  if (g.anchor) { g.anchor.x += dx; g.anchor.z += dz; }
  g.tedoStaged = true;
}
// 合図役の到着待ちでも、鉦や退き太鼓の台詞だけを先に出さない。
function tedoStopSay(rt, o, m) {
  // 遠い鉦も太鼓と同じく、遊び手へ届いてから説明する。
  const wait = o.stopSignal ? Math.max(0, (rt.flags.tedoSignalAt || 0) - rt.t) : 0;
  if (wait) {
    const post = rt.flags.dp?.cur, step = rt.flags.step;
    rt.after(wait, () => {
      // 渡河へ移ると持ち場の記録は残る。古い鉦の台詞で北岸へ呼び戻さない。
      if (rt.player.u.alive && !rt.over && !rt.flags.ending && rt.flags.step === step &&
          rt.flags.dp?.on && rt.flags.dp.cur === post)
        tedoStopSay(rt, o, m);
    });
    return;
  }
  for (const [who, text, dur] of o.say || []) {
    const line = typeof text === 'function' ? text(rt, m) : text;
    if (line) {
      rt.say(who, line, dur || 3.5);
      rt.flags.tedoCallUntil = Math.max(rt.flags.tedoCallUntil || 0, rt.t + (dur || 3.5));
    }
  }
}
function tedoHold(o) {
  // 下知はこの戦の発信元から鳴らす。共通の単打を退き太鼓や鉦に重ねない。
  const s = hold({ ...o, say: o.stopSignal || o.line !== undefined ? [] : o.say, waves: [], startDrum: false }), start = s.start;
  s.tedoLine = o.line !== undefined; s.tedoPush = !!o.push; s.tedoWaitCross = !!o.waitCross;
  s.tedoLastLine = o.line === RETREAT_LINES.length - 1;
  s.tedoOpening = !!o.opening;
  s.tedoMain = !!o.readyMain && !o.waitCross;
  // 篝火での防戦は静止して守る。共通の放置判定で六十秒過ぎに打ち切ったり、
  // 味方を勝手に突撃させず、この段の接敵・渡河・刻限の判定で退く。
  s.idleAdvance = false;
  // 南岸に遅れて着いた時は、この段自身の刻限延長を共通の上限より優先する。
  if (o.waitCross) s.noHardCap = true;
  if (o.skip) s.skip = o.skip;
  s.tedoWaves = o.waves || []; s.max = o.dur + 60;
  s.start = (rt, C, m, ctx) => {
    s.max = o.dur + 60;
    start(rt, C, m, ctx);
    // 渡る列と、踏みとどまる殿を鉦二つで分ける。札と台詞も同じ合図を伝える。
    C.stopPending = !!o.stopSignal && !tedoSignal(rt, 'tomare', C.at);
    if (o.stopSignal && !C.stopPending) tedoStopSay(rt, o, m);
    // 敵を迎える範囲も札の持ち場に合わせる。働きを数える広い範囲まで
    // 追うと、本人だけが列を離れ「旗へ戻れ」との往復になる。
    C.botRadius = o.push ? 9 : o.line !== undefined ? 6 : (o.r || 14);
    // 殿は火の周りを守る。共通の十六歩の追撃で、敵と一緒に持ち場を離れない。
    for (const g of ctx.friends(rt)) if (g.count && !g.routed && g.order === 'hold') {
      g.aggro = 6; g.seekRange = 10; g.facing = Math.PI;
    }
    const flag = rt.flags.postFlag;
    // 旗は持ち場の脇に立てる。中心へ寄る本人の頭と進路に竿を重ねない。
    flag.position.set(C.at.x - 3, rt.world.heightAt(C.at.x - 3, C.at.z + 1), C.at.z + 1);
    flag.visible = true;
    // 札・印・輪を、実際に働きを数える広さへそろえる。
    // 列の端で守る者を、火の中心へ呼び戻さない。逆襲だけは九歩以内。
    C.postRadius = o.push ? 9 : (o.r || 14) + 8;
    rt.marker('dp', C.at, o.label || '持ち場', { h: 3, guideRadius: C.postRadius, hideNear: C.postRadius, hideOnArrival: true });
    rt.zone('dp', C.at.x, C.at.z, C.postRadius);
    rt.obj('dp', typeof o.obj === 'function' ? o.obj(rt, m) : o.obj, 'main');
    C.waves = s.tedoWaves; C.waveIdx = 0; C.foughtT = 0; C.emptyT = 0; C.clashAt = null;
    C.lineStopped = false; C.lineCaller = null;
    if (o.push) {
      rt.flags.playerHelp = false; // 前の持ち場の一撃だけで逆襲の手柄にしない。
      // 将が渡り始めても、突撃する北岸の持ち場から合図を継ぐ。
      tedoSignal(rt, 'kakari', C.at, 0.9, rt.flags.shibaU);
      C.pushSayPending = true;
      // 実際に早打ちを鳴らした時刻から待つ。合図役の到着待ちでも声を先に出さない。
      C.pushShoutPending = true; C.pushSignalAt = rt.t;
    }
    if (o.line !== undefined) {
      // 柴田が先に渡った後も、その持ち場と同じ岸の兵が退き太鼓を継ぐ。
      C.retreatSayPending = true; C.retreatSignalAt = rt.t;
      tedoSignal(rt, 'nobiki', C.at, 0.8, rt.flags.shibaU);
      if (o.line === 0) releaseShibata(rt);
      // 行き先は今の持ち場の印だけ。先の火へ飛ばして退かせない。
      rt.unmark('line' + o.line);
    }
    for (const g of rt.flags.pursuit || []) if (g.tedoActive && !g.routed && !g.tedoBow &&
      (g.order === 'attack' || g.order === 'move')) {
      if (C.at.z <= 0) {
        g.anchor.x = C.at.x; g.anchor.z = C.at.z;
        if (g.order === 'move') {
          g.dest ??= { x: 0, z: 0 }; g.dest.x = C.at.x; g.dest.z = C.at.z;
          g.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.anchor.x = C.at.x; q.anchor.z = C.at.z; };
        }
      }
      else if (g.tedoBank === 0) { const c = g.center(); g.order = 'hold'; g.anchor.x = c.x; g.anchor.z = Math.min(-30, c.z); }
    }
  };
  s.tick = (rt, C, m, ctx, el, dt) => {
    // 接敵が途切れても後の波を前倒ししない。遠くにいる追手を待つ間に
    // 全ての波が重なると、南岸で囲まれ、兵の数も一度に増えてしまう。
    while (C.waveIdx < C.waves.length && el >= C.waves[C.waveIdx].t) {
      // 待たされた複数の追手が同じ刻に重なり、南岸の本人を一度に囲まないようにする。
      if (o.waitCross && C.lastWaveAt != null && el - C.lastWaveAt < 3) break;
      // K564：騎馬の後続は、前の騎馬が減るまで（最長 maxWait 秒）待つ。二つの群れが重なり渡り口に馬が二十頭余り並ぶと携帯の描く回数が上限を超える
      const nw = C.waves[C.waveIdx];
      // 前の波に待たされた時間を、この波の待ち時間に数えない。
      // 同じ波が先頭にある間だけ刻み、次の波へ進んだら始め直す。
      if (C.waitWaveIdx !== C.waveIdx) { C.waitWaveIdx = C.waveIdx; C.waitWaveAt = el; }
      if (nw.mountedCap != null && el < C.waitWaveAt + (nw.maxWait ?? 15)) {
        let mounted = 0;
        for (const g of C.groups) for (const u of g.units) if (u.mounted && u.alive && !u.gone && !u.fleeing) mounted++;
        if (mounted > nw.mountedCap) break;
      }
      // 11/28 クラウド手取川の持ち主（act bot 1351・1359：南岸の段 400〜470秒、味方は渡りの列（path）で篝火に二人ほど、
      //   西の浅瀬の勢・騎馬・三の矢が前の波の残りに重なって本人の周りに敵三十五人、十二〜三十秒で倒れた（7本に2本））：
      //   foeCap の波は、この段の敵が本人の二十五歩内に foeCap 人より多い間、最長 maxWait 秒待つ（兵は減らさない・出る順も同じ）
      if (nw.foeCap != null && el < C.waitWaveAt + (nw.maxWait ?? 20)) {
        const P = rt.player.u; let near = 0;
        for (const g of C.groups) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 25) near++;
        if (near > nw.foeCap) break;
      }
      const w = C.waves[C.waveIdx++];
      C.lastWaveAt = el;
      w.sent = true; w.seen = !w.say;
      // 弓だけの寄せは実際の弦音と矢音で知らせ、突撃の鬨を付けない。
      w.heard = w.groups.every(g => g.tedoBow) || w.groups.some(g => !g.tedoBow && g.tedoVoiceHeard);
      w.soundScanAt = 0; C.emptyT = 0;
      w.horseHeard = w.groups.some(g => g.tedoHorseHeard) || !w.groups.some(g => g.units.some(u => u.mounted));
      for (const g of w.groups) {
        // 12/05 10:55 UTC クラウド手取川の持ち主（act bot を描かずに見張った記録 aw：段4『南岸の篝火』の初めの四十秒、本人の一番近い敵が 68→44歩・誰も来ない）：
        //   南岸の段の波も北の闇 (z−114) から百五十歩歩いていた。映らない時だけ、浅瀬の出所 (from) への道の途中の映らない一番近い所まで組ごと移す（映る所へは出さない＝K153）。
        if (C.at.z > SOUTH.z + 10 || o.waitCross) tedoStageUnseen(rt, g, m.tdPush !== false);
        advancePursuit(g, C.at, m.tdPush !== false);
        C.groups.push(g);
      }
    }
    // 早打ちの後は味方が先に鬨を合わせる。追手の鬨に声の枠を取らせない。
    // 半秒の走査と八秒の間隔を保ち、味方がいなければ追手の声を妨げない。
    if (rt.t >= (C.scanAt || 0) && C.pushShoutPending && !C.reliefPending && rt.flags.tedoLastDrum === 'kakari' &&
        rt.flags.tedoDrumAt >= C.pushSignalAt && rt.t >= rt.flags.tedoDrumUntil &&
        rt.t >= (rt.flags.tedoCallUntil || 0) &&
        rt.t >= (rt.flags.tedoSignalUntil || 0) && rt.t >= (rt.flags.pursuitVoiceAt || 0) &&
        !rt.flags.tedoQueuedSignal.kind) {
      let caller = null, nearest = 20;
      for (const g of rt.flags.rearFriends) {
        if (g.routed) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.woundOut || u.downed || u.rearWound ||
              u.isPlayer || u.noTarget || u.isStruct || rt.world.inWaterAt(u.pos.x, u.pos.z)) continue;
          // 太鼓役と同じく、伏せたりよろめいたりしている間は別の味方が鬨を継ぐ。
          if (u.pinT > rt.army.time || u.stagger > 0) continue;
          // 渡り終えた別岸の兵ではなく、突撃する持ち場の兵が声を合わせる。
          if ((u.pos.z > 24 + u.pos.x * 0.1) !== (C.at.z > 24 + C.at.x * 0.1)) continue;
          const d = Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z);
          if (d < nearest) { caller = u; nearest = d; }
        }
      }
      if (caller) {
        rt.army.playFar('tedo_toki', caller.pos, 0.75); C.pushShoutPending = false;
        const p = rt.player.u.pos, distance = Math.hypot(caller.pos.x - p.x, caller.pos.z - p.z);
        const delay = distance < 25 ? 0 : distance / 340;
        // 味方と追手の鬨は同じ間隔を使い、雨夜でもどちらの声か聞き分ける。
        rt.flags.pursuitVoiceAt = rt.t + delay + 8;
        rt.flags.tedoCallUntil = rt.t + delay + 4;
        C.waveSayAt = rt.t + delay + 8;
        const announce = () => {
          // 届く前に持ち場が替わった時は、古い突撃の下知へ呼び戻さない。
          if (!rt.player.u.alive || rt.flags.ending || !rt.flags.dp?.on ||
              rt.flags.dp.cur !== C || C.reliefPending || C.retreatSayPending) return;
          rt.obj('dp', '篝火で組をそろえ、追手を止めよ', 'main', true);
          rt.say('組頭', '篝火で槍をそろえよ！　深追いするな！', 4);
        };
        if (delay) rt.after(delay, announce); else announce();
      }
    }
    for (const w of C.waves) if (w.sent && !(w.seen && w.heard && w.horseHeard) && rt.t >= w.soundScanAt) {
      // 雨夜でも声と馬の気配は背後から届く。姿を見た時の台詞とは別に数える。
      // 半秒ごとに近い生存者を探し、遠い控えや倒れた兵からは鳴らさない。
      w.soundScanAt = rt.t + 0.5;
      let caller = null, heard = null, horse = null, voiceD = 48, horseD = 40;
      const p = rt.player.u.pos;
      for (const g of w.groups) {
        if (g.routed) continue;
        for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.gone && !u.downed && !u.rearWound) {
          const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
          // 前の持ち場や、同時に寄せた別の備えの鬨と重ねない。
          // 声だけを保留し、馬の気配と姿を見た知らせはそのまま届ける。
          // 渡河中や前の持ち場ですでに聞いた備えは、同じ鬨を繰り返さない。
          // まだ声を上げていない別の備えは、下知の後で引き続き探す。
          if (!w.heard && !g.tedoVoiceHeard && !g.tedoBow && !u.noTarget && !u.isStruct &&
              !(u.pinT > rt.army.time) && !(u.stagger > 0) && rt.t >= (rt.flags.pursuitVoiceAt || 0) &&
              rt.t >= (rt.flags.tedoCallUntil || 0) &&
              rt.t >= (rt.flags.tedoSignalUntil || 0) && !rt.flags.tedoQueuedSignal.kind && d < voiceD) { heard = u; voiceD = d; }
          // 最初に見えた兵が徒歩でも、同じ備えの騎馬からいななきを出す。
          // 前の持ち場で知らせた騎馬を、新しい寄せとして鳴らし直さない。
          if (!w.horseHeard && !g.tedoHorseHeard && !u.noTarget && !u.isStruct && u.mounted &&
              rt.t >= (rt.flags.tedoCallUntil || 0) &&
              rt.t >= (rt.flags.pursuitHorseAt || 0) &&
              rt.t >= (rt.flags.tedoSignalUntil || 0) && !rt.flags.tedoQueuedSignal.kind &&
              d < horseD) { horse = u; horseD = d; }
          // 寄せる兵は止めず、姿を見た台詞だけ下知の後へ回す。
          // 太鼓役待ちや伝わる途中にも、停止・突撃・退きの説明を先に届ける。
          if (!w.seen && w.say && !caller && rt.t >= (C.waveSayAt || 0) &&
              rt.t >= (rt.flags.tedoCallUntil || 0) &&
              rt.t >= (rt.flags.tedoSignalUntil || 0) && !rt.flags.tedoQueuedSignal.kind &&
              !C.stopPending && !C.pushSayPending && !C.retreatSayPending && !C.reliefPending &&
              sightUnit(rt, u)) caller = u;
        }
      }
      if (heard) {
        rt.army.playFar('tedo_toki', heard.pos, 0.85); w.heard = true;
        heard.group.tedoVoiceHeard = true;
        rt.flags.pursuitVoiceAt = rt.t + (voiceD < 25 ? 0 : voiceD / 340) + 8;
        rt.flags.tedoCallUntil = rt.t + (voiceD < 25 ? 0 : voiceD / 340) + 4;
      }
      // 同じ走査で見つけた鬨といななきも、届いた後に四秒ずつ空ける。
      if (horse && rt.t >= (rt.flags.tedoCallUntil || 0)) {
        rt.army.playFar('neigh', horse.pos, 0.6); w.horseHeard = true;
        horse.group.tedoHorseHeard = true;
        rt.flags.pursuitHorseAt = rt.t + (horseD < 25 ? 0 : horseD / 340) + 8;
        rt.flags.tedoCallUntil = rt.t + (horseD < 25 ? 0 : horseD / 340) + 4;
      }
      // 同じ走査で鬨や馬声を鳴らした場合も、発見の台詞は次の走査へ残す。
      if (!caller || rt.t < (rt.flags.tedoCallUntil || 0)) continue;
      w.seen = true; C.waveSayAt = rt.t + 8; rt.say(w.say[0], w.say[1], 3.5);
      rt.flags.tedoCallUntil = rt.t + 3.5;
    }
    // 持ち場に立つだけでは成功にしない。追手が列を割って居座れば失敗。
    if (rt.t >= (C.scanAt || 0)) {
      C.scanAt = rt.t + 0.5; C.inside = 0; C.allies = 0; C.contact = 0; C.meleeContact = 0; C.melee = false; C.nearPlayer = false; C.nearFoes = 0; C.frontThreat = false;
      // 本人だけが先着した時は、同じ岸へ味方が上がってから鉦を継ぐ。
      // 毎コマ探さず、既存の半秒の走査で一度だけ鳴らす。
      if (C.stopPending && tedoSignal(rt, 'tomare', C.at)) {
        C.stopPending = false; tedoStopSay(rt, o, m);
      }
      // 前の鉦の余韻や合図役を待つ間は黙り、この持ち場の二つ打ちに下知を合わせる。
      if (C.retreatSayPending && rt.flags.tedoLastDrum === 'nobiki' &&
          rt.flags.tedoDrumAt >= C.retreatSignalAt && rt.t >= rt.flags.tedoDrumAt && !rt.flags.tedoQueuedSignal.kind) {
        C.retreatSayPending = false; tedoStopSay(rt, o, m);
      }
      // 合図役を待った場合も、実際の早打ちに台詞を合わせる。
      if (C.pushSayPending && !C.reliefPending && rt.flags.tedoLastDrum === 'kakari' &&
          rt.flags.tedoDrumAt >= C.pushSignalAt && rt.t >= rt.flags.tedoDrumAt && !rt.flags.tedoQueuedSignal.kind) {
        C.pushSayPending = false;
        rt.say(rt.flags.tedoDrumSpeaker, '太鼓が鳴った！　前の篝火で追手を止めよ！', 4);
        rt.flags.tedoCallUntil = Math.max(rt.flags.tedoCallUntil || 0, rt.t + 4);
      }
      C.closeFoes = 0; C.closeAllies = 0; C.closeFoeSectors = 0;
      C.lineCaller = null; C.lineCallerD = o.r || 14;
      C.faceYaw = null; C.faceDistance = 25;
      // 倒れかけ・救助中・戦わない将や物を列の支えや包囲に数えない。
      // 控えの追手も出発までは接敵と扱わない。
      for (const u of rt.army.units) if (u.alive && u.hp > 0 && !u.dying && !u.dragging && !u.noTarget && !u.isStruct &&
        !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.gone && !u.group?.routed &&
        (!u.group?.tedoFrom || u.group.tedoActive) &&
        (u.pos.z > 24) === (C.at.z > 0)) {
        const d = Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z);
        // 下がった先の火に実際の味方が着いてから、そこを鉦の発信元にする。
        if (o.line !== undefined && !C.lineStopped && u.team === 0 && !u.isPlayer &&
            !u.noTarget && !u.isStruct && !u.downed && !u.rearWound && !u.group?.routed &&
            !rt.world.inWaterAt(u.pos.x, u.pos.z) &&
            rt.flags.rearFriends.includes(u.group) && d < C.lineCallerD) {
          C.lineCaller = u; C.lineCallerD = d;
        }
        // 火の周りの人数だけでは、少し手前で取り残された本人の包囲を見落とす。
        if (!u.noTarget && !u.isStruct && !u.isPlayer && u.type !== 'bow' && u.type !== 'gun' &&
            Math.abs(u.pos.y - rt.player.u.pos.y) < 1.8 &&
            Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 7) {
          if (u.team === 1) {
            C.closeFoes++;
            // 周囲を四方向に分け、正面の一列を「包囲」と取り違えない。
            const angle = Math.atan2(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z);
            const sector = Math.floor((angle + Math.PI + Math.PI / 4) / (Math.PI / 2)) & 3;
            C.closeFoeSectors |= 1 << sector;
          }
          else if (u.team === 0) C.closeAllies++;
        }
        if (u.team === 1) {
          if (d < 7) C.inside++; if (d < 22) C.contact++;
          if (d < 22 && !u.noTarget && !u.isStruct && u.type !== 'bow' && u.type !== 'gun') C.meleeContact++;
          if (Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 25) {
            C.nearPlayer = true;
            // 二十五歩先の槍列だけでは、目の前の追手が足りているとは数えない。
            if (!u.noTarget && !u.isStruct && u.type !== 'bow' && u.type !== 'gun' &&
                Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 12) C.nearFoes++;
          }
          const p = rt.player.u, dx = u.pos.x - p.pos.x, dz = u.pos.z - p.pos.z;
          const reach = Math.hypot(dx, dz);
          // 槍を向ける案内は近接の追手へ。近い弓衆に向き直らせて、
          // 斬りかかる敵へ背を向けさせない。矢の注意は別の知らせで伝える。
          const attackingPlayer = reach < 8 && (u.target === p || u.atk?.target === p || u.swing?.target === p);
          if (!u.noTarget && !u.isStruct && u.type !== 'bow' && u.type !== 'gun' && reach < C.faceDistance &&
              Math.abs(u.pos.y - p.pos.y) < 1.8 &&
              (sightUnit(rt, u) || attackingPlayer && !rt.army.wallBetween(u.pos, u.team, p.pos))) {
            C.faceDistance = reach; C.faceYaw = Math.atan2(dx, dz);
          }
          if (!u.noTarget && !u.isStruct && u.type !== 'bow' && u.type !== 'gun' &&
              Math.abs(u.pos.y - p.pos.y) < 1.8 && reach < Math.max(p.reach, u.reach) + 1.5 &&
              !rt.army.wallBetween(u.pos, u.team, p.pos) &&
              dx * Math.sin(p.heading) + dz * Math.cos(p.heading) > reach * 0.5) C.frontThreat = true;
        }
        else if (d < 12) C.allies++;
        const a = u.atk && !u.atk.ranged && !u.atk.bow ? u.atk : u.swing && !u.swing.done ? u.swing : null;
        const target = a?.target || u.bind?.o;
        if (d < 22 && target?.alive && target.hp > 0 && !target.dying && !target.gone && !target.noTarget && target.team !== u.team &&
            Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) <= u.reach + 0.8) C.melee = true;
      }
    }
    // 二十二歩先に槍が見えるだけでは接敵にしない。打ち合いも接近もなければ寄せ直す。
    // 一人の騎馬や味方の打ち合いは待ち、遠射する弓衆だけでは寄せ直しを止めない。
    C.emptyT = C.frontThreat || C.melee ? 0 : C.emptyT + dt;
    // 斬り合いが途切れたら、既に出発した近い備えを寄せ直す。
    if (C.emptyT >= 8 && rt.t >= (C.pursuitAt || 0)) {
      C.pursuitAt = rt.t + 8;
      let next = null, nearest = Infinity;
      for (const g of rt.flags.pursuit || []) {
        if (g.routed || !g.count || g.tedoBow || g.tedoRelieved || g.tedoBank !== (C.at.z > 0 ? 1 : 0)) continue;
        // どの持ち場でも出発済みの追手だけ寄せ直す。未出発の隊は各段の
        // 下知で出す。待ち時間だけで後の全ての備えを呼ぶと、退き口を塞いでしまう。
        if (!g.tedoActive) continue;
        // 近くで止まった先手を寄せ直す。攻撃待ちというだけで遠い控えを
        // 優先すると、目前は静かなまま後続だけが重なってしまう。
        const c = g.center(), d = Math.hypot(c.x - C.at.x, c.z - C.at.z);
        if (d < nearest && g.units.some((u) => u.alive && !u.fleeing && !u.woundOut)) { next = g; nearest = d; }
      }
      if (next && C.at.z <= 0) {
        advancePursuit(next, C.at, m.tdPush !== false);
        next.tedoRelieved = false; next.focus = null; next.order = 'move'; next.speed = 3;
        next.dest ??= { x: 0, z: 0 }; next.dest.x = C.at.x; next.dest.z = C.at.z;
        next.onArrive = (g) => { g.order = 'attack'; g.aggro = 8; };
      }
    }
    // 突き合いだけでなく、味方と並び目前の追手へ構えた時間も殿の働き。
    // 敵のいない場所や、背を向けた待機は数えない。
    const guardingLine = C.frontThreat && rt.player.guard && C.allies >= 3;
    if ((C.melee || guardingLine) && Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < C.postRadius) {
      C.clashAt ??= rt.t; C.foughtT += dt;
    }
    // 味方が三人残っていても、火の内側を倍以上の敵に埋められたら列は保てない。
    // 一時の寄せは立て直せるが、厚い敵の中へ居残る任務を続けない。
    const brokenLine = C.inside >= 4 && C.allies < 3 || C.inside >= 8 && C.inside >= C.allies * 2;
    C.breachT = brokenLine ? (C.breachT || 0) + dt : 0;
    // 北岸で本人の支えが失われたら、深手になる前に渡河の下知へ切り替える。
    // 一瞬の接近や、遠くの敵の人数だけでは退かせない。南岸の迎えの任務は既存の判定を保つ。
    // 押し出されて持ち場の外へ出た本人も数える。輪の外だからと戻らせると、
    // 追手の中を往復させる。既に川へ入った者には北岸へ退く下知を出さない。
    // 三方向、または向かい合う二方向を塞がれたら包囲。正面の一列では退かせない。
    // 人数比を保ち、警告後に下がる猶予を置く。挟まれた本人を持ち場へ戻さない。
    const sectors = C.closeFoeSectors, otherSectors = sectors & (sectors - 1);
    const surrounded = (otherSectors & (otherSectors - 1)) !== 0 ||
      (sectors & 5) === 5 || (sectors & 10) === 10;
    const isolated = surrounded && C.at.z < 0 && rt.player.u.pos.z < -24 + rt.player.u.pos.x * 0.1 &&
      C.closeFoes >= 4 && C.closeFoes >= Math.max(1, C.closeAllies) * 2;
    // 半秒ごとの人数の揺れで警告を毎回取り消さない。列へ戻れば速やかに解く。
    C.isolatedT = isolated ? (C.isolatedT || 0) + dt : Math.max(0, (C.isolatedT || 0) - dt * 2);
    if (C.isolatedT >= 0.5 && rt.t >= (C.isolationWarnAt || 0)) {
      C.isolationWarnAt = rt.t + 8;
      rt.bark('囲まれるぞ！　構えたまま味方の列へ下がれ', true);
    }
    if (C.isolatedT >= ISOLATION_LIMIT) {
      C.broken = true; C.arrivedHold = 20; rt.flags.lineBroken = true;
      rt.flags.holdReason = '北岸で追手に囲まれ、殿の持ち場を守れなかった';
      return true;
    }
    if (C.breachT >= 2 && !isolated && rt.t >= (C.breachWarnAt || 0)) {
      C.breachWarnAt = rt.t + 8;
      rt.bark('列が切られる！　味方の列へ戻り、追手を押し返せ', true);
    }
    // 列が切れても負けにはしない。持ち場を捨て、南岸へ渡って生きて退く（史実の退き口）。
    // 北岸の崩れは渡河の下知。南岸ではこれを達成扱いにせず、防戦と味方の渡河を待つ。
    if (C.at.z < 0 && C.breachT >= BREACH_LIMIT) { C.broken = true; C.arrivedHold = 20; rt.flags.lineBroken = true; rt.flags.holdReason = '追手に持ち場を破られ、味方の列が切れた'; return true; }
    // 遅れて追手が来ても、構えて八秒守る前に刻限を迎えないようにする。
    // 最初の防戦も含め、延長は三十秒まで。追手が来ないままなら元の刻限で退く。
    if (C.clashAt !== null && C.clashAt - C.t0 > s.max - 24)
      s.max = Math.max(s.max, Math.min(o.dur + 90, C.clashAt - C.t0 + 24));
    // 遅れて南岸へ着いた者にも、札にある持ち場を守る時間を残す。
    // 初めて着いた時だけ延ばし、出入りで刻限が延び続けないようにする。
    if (o.waitCross && C.southArrival == null && tedoSouthPost(rt, C)) {
      C.southArrival = el;
      s.max = Math.max(s.max, el + o.dur * 0.5);
    }
    // 退き道の旗にも、遅れて到着した本人が守る時間を残す。
    // 到着前に刻限が尽きた場合は従来どおり失敗し、延長は一度だけ。
    if (s.tedoRetreatPost && C.retreatArrival == null &&
        Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < C.postRadius) {
      C.retreatArrival = el;
      s.max = Math.max(s.max, el + o.dur * 0.5);
    }
    if (el > s.max) {
      // 南岸で追手を止め続けたのに、川で詰まった遅れの数人だけで負けにしない（bot 10/26）。残りは岸の味方が引き上げる。
      // 南岸へ遅れて着いた時も、八秒だけで防戦を終えず、持ち場を守る時間は保つ。
      // 追手が川で止まった時は接敵を求め続けない。全ての寄せを出し、
      // 岸の持ち場を刻限の半ばまで守った本人へ退く下知を出す。
      // この回の守備時間は下で加算するため、刻限ちょうどの一コマも数える。
      const p = rt.player.u.pos, guarding = o.waitCross && tedoSouthPost(rt, C);
      const defendedSouth = o.waitCross && p.z >= BANK_Z && !rt.world.inWaterAt(p.x, p.z) &&
        Math.max(C.inT, C.southT || 0) + (guarding ? dt : 0) >= o.dur * 0.5;
      // 本隊の進みが止まっても、守り抜いた本人を取り残さない。
      // 後続は撤退扱いとし、波と持ち場の防戦は省かない。
      if (defendedSouth && C.waveIdx === C.waves.length) {
        if (guarding) C.southT = (C.southT || 0) + dt;
        C.crossWaived = true; return true;
      }
      if (defendedSouth && C.waveIdx < C.waves.length) {
        // 後続が人数制限で出番を待つ間に刻限を迎えても、防戦を済ませた人を次へ送らない。
        // 各波の待ちは上の maxWait で終わるので、出し終えてから渡河待ちを切り上げる。
      }
      else if (o.waitCross && C.southArrival != null && el < s.max + o.dur * 0.5) {
        // 一度持ち場に着いた後、追手に押されて一瞬輪の外へ出ても、残る刻限で戻って守れる。
      }
      else { C.timeout = true; return true; }
    }
    const p = rt.player.u.pos;
    // 殿は討取りだけが働きではない。目の前の追手へ槍を構え、味方三人と八秒列を保つ。
    // 遠くの斬り合いや、敵のいない持ち場で構えるだけでは数えない。
    if (o.push && !rt.flags.playerHelp) {
      const inLine = C.allies >= 3 && C.breachT === 0 && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 9;
      // 構え直しや敵の半歩の後退では、既に守った働きを消さない。列を離れたらやり直す。
      if (!inLine) C.supportT = 0;
      else if (C.frontThreat && rt.player.guard) C.supportT = Math.min(8, (C.supportT || 0) + dt);
      if (C.supportT >= 8) {
        rt.flags.playerHelp = true;
        // 構えて守った八秒を、渡り口を支えた八秒にも数える。
        // この後さらに八秒待たせると、案内どおり守っても刻限で失敗する。
        rt.flags.pushTime = Math.max(rt.flags.pushTime, C.supportT);
      }
    }
    // 組が先に追手を退けた時も、列をそろえて渡り口を空けられる。
    if (o.push && tedoCleared(C) && C.allies >= 3 && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 9) rt.flags.playerHelp = true;
    // 槍を構える働きと、その後に列を保つ働きを同じ八秒に見せない。
    if (o.push && rt.flags.playerHelp && !C.supportCalled) {
      C.supportCalled = true;
      rt.obj('dp', '篝火で組と列を保て', 'main');
      // 八秒の支えまで済んだ時は、下の渡河の知らせ一つにまとめる。
      if (rt.flags.pushTime < 8)
        tedoAside(rt, '組頭', '追手を抑えた！　篝火で組と列を保て！', 4);
    }
    if (o.push && el >= 8 && rt.flags.playerHelp && C.breachT === 0 && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 9 && C.allies >= 3 &&
        (C.contact > 0 || rt.t < rt.flags.reliefUntil || tedoCleared(C)) && rt.flags.pushTime < 30) {
      rt.flags.pushTime = Math.min(30, rt.flags.pushTime + dt);
      if (rt.flags.pushTime >= 8) {
        rt.flags.reliefUntil = rt.t + 8;
      }
    }
    // 守る八秒で働きを終えた場合も、停止の合図へ進める。
    if (o.push && rt.flags.playerHelp && rt.flags.pushTime >= 8 && !C.reliefSaid)
      C.reliefPending = true;
    // 押し返す三十秒を過ぎても、岸へ来る合図役と早打ちの余韻を待つ。
    // 守った時間や渡河の猶予は増やさず、停止の下知だけを引き継ぐ。
    if (C.reliefPending && rt.t >= (C.reliefSignalAt || 0)) {
      C.reliefSignalAt = rt.t + 0.5;
      if (tedoSignal(rt, 'tomare', C.at, 0.8, null,
          ['組頭', '鉦二つ！　篝火で渡る味方を守れ！', 4])) {
        C.reliefPending = false; C.reliefSaid = true;
        C.pushShoutPending = false; C.pushSayPending = false;
        rt.obj('dp', '篝火で追手を止め、本隊を守れ', 'main', true);
      }
    }
    const F = rt.flags;
    // 退き太鼓の余韻と重ねない。到着後の下知は各持ち場で一度だけ。
    const caller = C.lineCaller;
    if (o.line !== undefined && !C.lineStopped && el >= 8 &&
        rt.t >= (F.tedoSignalUntil || 0) && !F.tedoQueuedSignal.kind &&
        Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 14) &&
        caller?.alive && !caller.gone && !caller.fleeing && !caller.woundOut &&
        !caller.downed && !caller.rearWound && !caller.group?.routed &&
        !rt.world.inWaterAt(caller.pos.x, caller.pos.z) &&
        Math.hypot(caller.pos.x - C.at.x, caller.pos.z - C.at.z) < (o.r || 14) &&
        tedoSignal(rt, 'tomare', C.at, 0.8, caller,
          ['組頭', `鉦二つ！　${RETREAT_NAMES[o.line]}で北へ槍を向けよ！`, 4])) {
      C.lineStopped = true;
      rt.obj('dp', `${RETREAT_NAMES[o.line]}で踏みとどまり、退く味方を守れ`, 'main', true);
    }
    // 南岸では川へ戻ったまま守備を終えない。決着時の上陸判定とそろえる。
    const onSouthBank = !o.waitCross || p.z >= BANK_Z && !rt.world.inWaterAt(p.x, p.z);
    // 呼び戻しは印と札の範囲にそろえる。逆襲の九歩の外で黙って待たせない。
    const inRing = onSouthBank && Math.hypot(p.x - C.at.x, p.z - C.at.z) < C.postRadius;
    if (inRing) C.inT += dt;
    // 11/10：南岸の持ち場は、土手の上で篝火から二十二歩内にいる時間も数える（追手を払いに数歩出ても持ち場を捨てた事にしない）。
    const guardingSouth = o.waitCross && tedoSouthPost(rt, C);
    if (guardingSouth) C.southT = (C.southT || 0) + dt;
    // 土手で守った時間も共通の持ち場達成判定に渡す。刻限の延長で必要時間が増え続けるのを防ぐ。
    if (o.waitCross && C.southT >= o.dur * 0.5) C.arrivedHold = 20;
    C.awayT = inRing || guardingSouth ? 0 : (C.awayT || 0) + dt;
    // 持ち場の火で踏みとどまるのが殿の働き。共通の「止まったまま四十五秒」の時間切れで負けにしない（bot 11/4：南岸で守って「取り残された」で失敗）。
    // 土手の端で迎え撃つ時間も守備に数える。そこで足を止めた者だけを放置扱いにしない。
    if ((inRing || guardingSouth) && rt._idleP) rt._idleP.t = rt.t;
    // 迷ったままでも呼び戻す。川の中では下の上陸の声だけにし、重ねない。
    if (onSouthBank && el > 8 && C.awayT > 8 && rt.t >= (F.absenceAt || 0) &&
        !F.tedoQueuedSignal.kind && rt.t >= (F.tedoSignalUntil || 0) && rt.t >= (F.tedoCallUntil || 0)) {
      F.absenceAt = rt.t + 30;
      rt.say('組頭', o.push ? '組と前の篝火へ！　北へ槍を向けよ！' : ABSENCE_LINES[(F.absenceN || 0) % ABSENCE_LINES.length], 4);
      F.absenceN = (F.absenceN || 0) + 1;
    }
    if (!onSouthBank && rt.t >= (F.bankCallAt || 0)) {
      F.bankCallAt = rt.t + 12;
      rt.say('組頭', '川から上がれ！　南岸の篝火で北を向け！', 3.5);
    }
    if (inRing && el >= 8 && !C.postCalled && !F.tedoQueuedSignal.kind &&
        rt.t >= (F.tedoSignalUntil || 0) && rt.t >= (F.tedoCallUntil || 0)) {
      C.postCalled = true;
      rt.say('組頭', o.readyMain && F.mainCross < 100 ? '本隊が渡るまで、追手を止めよ！' : o.waitCross ?
        F.crossRemaining > 0 ? '北を向け。渡る味方を守れ！' : '北の追手を止め、退き道を守れ！' :
        o.push ? F.playerHelp ? '篝火で列を保て！　深追いするな！' :
          riverPushText(rt, C) + '！' : '篝火で北の追手を止めよ。深追いするな！', 3.5);
    }
    // 秒数だけでは、接敵や持ち場での働きが足りない理由が伝わらない。
    // 全ての寄せを退けた後は、残り秒数だけの居残りを求めない。
    // 次の寄せが残る間と、持ち場での働きが足りない間は待つ。
    const cleared = tedoCleared(C);
    const postTime = o.waitCross ? Math.max(C.inT, C.southT || 0) : C.inT;
    const holdLeft = Math.max(0, Math.ceil(Math.max(cleared ? 0 : o.dur - el, o.dur * 0.5 - postTime)));
    const deadline = Math.max(0, Math.ceil(s.max - el));
    // 構えも斬り合いと同じ働き。渡河の人数を残したまま、操作と残り秒数を伝える。
    const holdProgress = tedoWithdrawing(C, F) ?
      `組とあと${Math.max(0, Math.ceil(Math.max(8 - C.emptyT, 8 - C.inT)))}秒列を保ち、${s.tedoLastLine ? '合図で浅瀬へ' : '次の篝火へ'}` :
      !tedoHeld(C, F) ?
      (guardingLine ? `追手に向けて構え、あと${Math.max(0, Math.ceil(8 - C.foughtT))}秒列を守れ` :
        C.melee ? `組とあと${Math.max(0, Math.ceil(8 - C.foughtT))}秒追手を止めよ` :
        C.frontThreat ? riverGuardText(false, rt.player.guard) :
        C.contact > 0 || C.nearPlayer ? '篝火で追手を止めよ。深追いするな' : '篝火で北を向き、次の追手に備えよ') :
      C.waveIdx < C.waves.length ? 'まだ追手が来る。篝火で北を向け' :
      holdLeft > 0 ? `篝火であと${holdLeft}秒列を保て` : '列を保て。合図で退くぞ';
    const crossingProgress = F.mainCross >= 100 ? '本隊は渡った。' :
      F.mainCross < 35 ? '本隊が渡り始めた。' :
      `本隊の渡河は${Math.floor(F.mainCross / 10)}割。`;
    const pushProgress = Math.hypot(p.x - C.at.x, p.z - C.at.z) >= 9 ? '篝火へ戻れ。遠くの追手を追うな' :
      C.allies < 3 ? '篝火で味方三人と列をそろえ、追手を止めよ' :
      F.playerHelp ? F.pushTime < 8 ? `味方と篝火を守れ。あと${Math.ceil(8 - F.pushTime)}秒` : crossingProgress + holdProgress :
      !C.meleeContact && !C.nearFoes && !C.melee ? crossingProgress + riverPushText(rt, C) :
      riverPushText(rt, C);
    // 渡河の残りと持ち場の働きを分け、渡り終えた後も残る理由を伝える。
    if (o.waitCross) {
      const waiting = o.readyMain && F.mainCross < 100 || F.crossRemaining > 0;
      // 渡河の人数が変わった時だけ札を書き替え、終わった役目を残さない。
      if (C.waitingCross !== waiting) {
        const wasWaiting = C.waitingCross;
        C.waitingCross = waiting;
        rt.obj('dp', waiting ? '南岸の篝火で北を向き、渡る味方を守れ' : '南岸の篝火で北を向き、追手を止めよ', 'main');
        if (wasWaiting && !waiting) rt.say('組頭', !onSouthBank ? '川から上がれ！　南岸の篝火へ戻れ！' :
          !inRing ? '動ける者は渡った。南岸の篝火へ戻れ！' :
          F.crossStranded > 0 ? '動ける者は渡った。篝火で追手を止めよ！' :
          tedoHeld(C, F) && holdLeft > 0 ? '味方は渡った！　合図まで篝火で列を守れ！' :
            '味方は渡った！　残る追手を止め、列をそろえよ！', 3.5);
      }
    }
    const crossProgress = o.readyMain && F.mainCross < 100 ?
      crossingProgress + holdProgress : F.crossRemaining ?
      `渡河は残り${F.crossRemaining}人。` +
        (!tedoHeld(C, F) || holdLeft > 0 ? holdProgress : '北を向き、渡る列を守れ') :
      (F.crossStranded > 0 ? `北岸に動けぬ味方${F.crossStranded}人。` : '味方は渡った。') + holdProgress;
    // 渡河待ちにも進み具合と刻限を出し、居残る理由を伝える。
    const mainProgress = crossingProgress + holdProgress;
    // 火から離れても、渡る列を守る役目と残り人数を札から消さない。
    const returnProgress = (o.push ? '味方と前の篝火へ進め。' : `${o.label || '持ち場の篝火'}へ戻れ。`) +
      (o.waitCross ? o.readyMain && F.mainCross < 100 ? `本隊の渡河は${Math.floor(F.mainCross / 10)}割。岸で守れ` : F.crossRemaining > 0 ? `渡る味方はあと${F.crossRemaining}人` : F.crossStranded > 0 ? '動ける味方は渡った。北の追手を止めよ' : '味方は渡った。北の追手を止めよ' :
        o.readyMain ? `本隊の渡河 ${Math.floor(F.mainCross / 10)}割` : '北を向き、組と追手を止めよ');
    const progress = !onSouthBank ? '川から上がり、南岸の篝火へ戻れ' : C.isolatedT > 0 ? '囲まれるぞ！　槍を向けたまま味方へ下がれ' : C.breachT > 0 ? '追手が列を割る！　味方と押し返せ' : !inRing && !guardingSouth ? returnProgress :
      // 近い追手へ向き直り、渡河の残りと守る働きを同じ札で伝える。
      riverFacingHint(rt, C) ? riverTurnText(rt, C) :
      C.frontThreat && !rt.player.guard ? riverGuardText(!!o.push && !F.playerHelp) :
      o.push ? pushProgress : o.waitCross ?
      crossProgress :
      o.readyMain ?
      mainProgress : C.at.z < 0 && !s.tedoLine ? mainProgress : holdProgress;
    // 持ち場の外や南岸でも、残る働きと刻限を同じ札に収める。
    rt.objProgress('dp', deadline <= 30 ? `${progress}。刻限まで${deadline}秒` : progress);
    // 本隊が渡った後の退く線では、敵の来ない火へ居残らせない。
    // 追手を出し終え、味方と持ち場を保って八秒静かなら、次の火へ列を下げる。
    // 列の端も札と同じ持ち場に数える。中心へ戻る見えない条件を作らない。
    // 初めの防戦・逆襲・南岸の迎えは、元の接敵と渡河の条件を保つ。
    C.orderlyWithdrawal = tedoWithdrawing(C, F) && C.emptyT >= 8 && C.inT >= 8 && inRing;
    if (C.orderlyWithdrawal) return true;
    // 指示書どおり、動ける味方の八割が渡れば残る列は後続へ任せる。
    // 防戦・持ち場・本隊の渡河は省かず、最後の一人の足止まりだけを待たない。
    const crossReady = F.crossRemaining === 0 || F.crossed >= Math.ceil((F.crossed + F.crossRemaining) * 0.8);
    // 土手で守った時間と範囲も、刻限後の判定・守備の記録とそろえる。
    return onSouthBank && (!o.waitCross || inRing || guardingSouth) && C.waveIdx === C.waves.length && (el >= o.dur || cleared) && tedoHeld(C, rt.flags) && postTime >= o.dur * 0.5 && (!o.push || rt.flags.playerHelp && rt.flags.pushTime >= 8) && (!o.waitCross || crossReady) && (!o.readyMain || rt.flags.mainCross >= 100);
  };
  s.end = (rt, C) => {
    rt.flags.postFlag.visible = false;
    rt.unmark('dp'); rt.unzone('dp');
    // 11/6 kaito 十二3・十一1：主人公のせいでない事（追手が来ない・本隊や遅れた味方が渡りきらない・列が破られた）で任務失敗にしない。
    //   失敗は、主人公が持ち場を離れて守らなかった時だけ。列が破られたら、そこで持ち場を捨てて渡る（史実の崩れ）。
    //   11/6 BT：上杉の大きな寄せに押し出され、川へ追われるのは主人公のせいではない。持ち場に一度でも四秒立てば守った事にする。
    //   11/9 織田F：南岸も同じ。篝火の持ち場に刻限の半ばまで立てば守った事にする（本隊や遅れた味方が渡りきらない・追手が来ないのは主人公のせいでない）。
    //   11/10：終わりの瞬間に篝火の輪の外（追手を払いに数歩出た等）でも、南岸に上がっていれば守った事にする（指示書の詰まり防止）。
    const pp = rt.player.u.pos;
    const present = o.waitCross ? pp.z >= BANK_Z && !rt.world.inWaterAt(pp.x, pp.z) && Math.max(C.inT, C.southT || 0) >= o.dur * 0.5 :
      C.orderlyWithdrawal || C.broken || C.inT >= Math.min(o.dur * 0.5, 4);
    const won = !rt.flags.failedHold && present;
    if (won && C.broken) { rt.objDone('dp'); const D = rt.flags.dp; D.steps.length = D.i + 1; return; }   // 残りの火は飛ばし、done（渡河・勝ち）へ進む
    if (won) {
      if (C.at.z < 0) rt.flags.heldNorthLine = true;
      rt.objDone('dp'); rt.award((t) => t.side.push(o.reward), o.reward);
    }
    else { if (C.at.z >= 0) rt.flags.holdReason = o.waitCross ? '南岸の篝火を離れ、渡る味方を守れなかった' : '';   // 北岸の崩れの字を南岸の失敗に持ち越さない
      rt.flags.holdReason ||= o.push && !rt.flags.playerHelp ? '追手を押し返せぬまま、退く時が来た' : !tedoHeld(C, rt.flags) ? '追手を抑えきれず、列が乱れた' : o.push && rt.flags.pushTime < 8 ? '列を保てず、渡り口が詰まった' : o.readyMain && rt.flags.mainCross < 100 ? '本隊が川に取り残された' : C.timeout && o.waitCross && rt.flags.crossRemaining > 0 ? '遅れた味方が川に取り残された' : '持ち場が空き、殿の列が乱れた'; rt.flags.failedHold = true; rt.objFail('dp'); rt.say('組頭', rt.flags.holdReason + '。残る味方と退け！', 4); }
    if (!won) { const D = rt.flags.dp; D.steps.length = D.i + 1; D.done = null; }
    // 段が替わっても追手を消さず、損害による敗走も回復させない。
  };
  return s;
}
// 寄せを早く退けても、斬り合う秒数の不足で失敗にはしない。
function tedoSouthPost(rt, C) {
  const p = rt.player.u.pos;
  // 土手で守った時間を数える範囲と、刻限後に守備を続けられる範囲をそろえる。
  // 火の輪の外でも二十二歩内なら、遅れて着いた者の防戦を途中で失敗にしない。
  return p.z >= BANK_Z && !rt.world.inWaterAt(p.x, p.z) &&
    Math.hypot(p.x - C.at.x, p.z - C.at.z) < 22;
}
function tedoCleared(C) {
  if (C.waveIdx !== C.waves.length || !C.groups.length) return false;
  let pursuers = false;
  for (const g of C.groups) {
    // 岸の弓衆を討ち尽くすのは殿の役目ではない。槍の追手を退けた働きを認める。
    // 弓衆だけの段を、何もせず守り切ったとは扱わない。
    if (g.tedoBow) continue;
    pursuers = true;
    if (!g.routed) for (const u of g.units)
      // 倒れかけ・後送・救助中の者は追撃できない。生存だけで待ち続けない。
      if (u.alive && !(u.hp <= 0) && !u.dying && !u.gone && !u.fleeing && !u.woundOut &&
          !u.rearWound && !u.downed && !u.dragging && !u.noTarget) return false;
  }
  return pursuers;
}
// 追手が離れた退き口では、接敵を求めず列をそろえる。札と進む条件をそろえる。
function tedoWithdrawing(C, F) {
  return C.s.tedoLine && F.mainCross >= 100 && C.waveIdx === C.waves.length &&
    C.allies >= 3 && !C.contact && !C.breachT && !C.isolatedT;
}
function tedoHeld(C, F) {
  return C.foughtT >= 8 || tedoCleared(C);
}
function tedoCtx(rt) {
  const F = rt.flags;
  return { calmRest: false, botTreatAt: 0.75, friends: () => F.rear.order === 'path' ? NO_FRIENDS : F.rearFriends };
}
function tedoA() {
  // 11/6 kaito BT・十二4：上杉は小勢を一組ずつ寄せて崩れるのでなく、謙信を先頭に大きな群れで一度に押し寄せる。
  //   北岸の持ち場は二つだけ（先手を受け止める → 後続に押されて崩れる）。列が破られたら、そこで背を向けて渡る（史実の崩れ）。
  return [
    tedoHold({ at: RG, dur: 60, r: 12, opening: true, stopSignal: true, title: '謙信の先手を受け止める', sub: '前は上杉、背は濁流', label: '北岸の篝火', obj: '北岸の篝火で、謙信の先手を止めよ',
      say: [['組頭', '鉦二つ！　篝火で北へ槍を向けよ！']],
      waves: [
        { t: 2, say: ['組頭', '上杉の先手じゃ！　川へ通すな！'], foes: () => [{ name: '上杉の先手', from: RR.front, list: [{ type: 'busho', n: 1, o: { name: '上杉の先手の侍大将', horse: true } }, uS(2), uA(22)] }] },   // K338：天王寺の物差しで、先手は馬上の大将が率いて厚く寄せる
        { t: 3, say: ['足軽', '騎馬が来る！　槍を構えよ！'], foes: () => [{ name: '上杉の騎馬', from: RR.fl, list: [uS(1, { horse: true }), uC(12)] }] },
        { t: 16, mountedCap: 6, maxWait: 16, say: ['組頭', '騎馬の後続じゃ！　篝火で迎え撃て！'], foes: () => [{ name: '上杉の騎馬の後続', from: RR.front, list: [{ type: 'busho', n: 1, o: { name: '上杉の騎馬の侍大将', horse: true } }, uC(10), uA(8)] }] },   // K338：騎馬が一度で済まず、群れで押し寄せる
      ], reward: '謙信の先手を受け止めた' }),
    tedoHold({ at: RG, dur: 150, r: 12, stopSignal: true, title: '押し寄せる上杉', sub: '崩れぬ上杉の後続', label: '北岸の篝火', obj: '北岸の篝火で、川を渡る本隊を守れ',
      say: [['組頭', '本隊を先に渡す！　槍をそろえて追手を止めよ！']],
      waves: [
        { t: 3, say: ['足軽', '奥にも槍の列が！　まだ来るぞ！'], foes: () => [{ name: '上杉の二の手', from: RR.fr, list: [uS(1), uA(15)] }] },
        { t: 6, say: ['組頭', '横から来る！　列を切らせるな！'], foes: () => [{ name: '回り込む上杉勢', from: RR.left, list: [uS(1), uA(10)] }] },
        { t: 8, say: ['組頭', '弓衆じゃ！　渡り口を狙っておる！'], foes: () => [gunLine('上杉の弓衆', RR.fr, FORD, 6, { list: [uS(1), { type: 'bow', n: 6 }], kind: 'bow' })] },
        // 11/25 ハ三 K658（手取川は301秒で15分に足りない）：史実は夜の増水した川を背に、勝家の本隊が退くまで殿が上杉の追撃を受け続けた。
        //   北岸の持ち場を延ばし、騎馬の旗本・右からの回り込み・二度目の矢の三つを重ねて足す（兵の型は上と同じ物の使い回し）。
        { t: 28, say: ['足軽', '騎馬の旗本じゃ！　毘の旗が見える！'], foes: () => [{ name: '上杉の旗本', from: RR.front, list: [{ type: 'busho', n: 1, o: { name: '上杉の旗本の侍大将', horse: true } }, uS(1, { horse: true }), uC(10)] }] },
        { t: 45, say: ['組頭', '右から来る！　篝火を背に槍を向けよ！'], foes: () => [{ name: '右へ回る上杉勢', from: RR.fl, list: [uS(1), uA(12)] }] },
        { t: 62, say: ['足軽', '雨の中から矢じゃ！　身を低くせよ！'], foes: () => [gunLine('上杉の弓衆の二の矢', RR.fr, FORD, 6, { list: [uS(1), { type: 'bow', n: 6 }], kind: 'bow' })] },
        // 11/26 けクラウド K658（手取川は405秒で15分に足りない）：史実は夜通し、上杉の追撃が殿の柴田勢へ波のように続いた。
        //   北岸の持ち場に、二番手の騎馬・三度目の矢・殿の備えの三つを重ねる（兵の型は上と同じ物の使い回し）。
        { t: 80, say: ['足軽', '毘の旗が二つ！　騎馬の後続じゃ！'], foes: () => [{ name: '上杉の騎馬の二番手', from: RR.fl, list: [{ type: 'busho', n: 1, o: { name: '上杉の騎馬の侍大将', horse: true } }, uS(1, { horse: true }), uC(8)] }] },
        { t: 98, say: ['組頭', '矢が来るぞ！　渡る味方を守れ！'], foes: () => [gunLine('上杉の弓衆の三の矢', RR.fr, FORD, 6, { list: [uS(1), { type: 'bow', n: 6 }], kind: 'bow' })] },
        { t: 116, say: ['組頭', '上杉の後備えじゃ！　本隊を守れ！'], foes: () => [{ name: '上杉の後備え', from: RR.front, list: [uS(2), uA(16)] }] },
      ], reward: '崩れぬ上杉を背に本隊を渡した' }),
  ];
}
// 渡り終えた数を生きた兵の位置から数える（毎秒の見回りと、南岸の段の入りの札の言い分けで同じ数を使う）
function tedoCrossCount(rt) {
  const F = rt.flags;
  F.crossRemaining = 0; F.crossed = 0; F.crossStranded = 0;
  // 倒れる最中は alive が残る。南岸の位置だけで生還に数えず、
  // 八割の渡河条件にも、渡れない味方の人数にも加えない。
  for (const g of F.crossGroups || []) for (const u of g.units) if (u.alive && !u.dying && u.hp > 0 && !u.gone) {
    if (u.pos.z >= BANK_Z && !rt.world.inWaterAt(u.pos.x, u.pos.z)) F.crossed++;
    else if (u.woundOut || u.fleeing || u.rearWound || u.downed || u.dragging || u.noTarget || g.routed) F.crossStranded++;
    else F.crossRemaining++;
  }
  // 南岸の段で一度渡り終えたら、川へ押し戻された者で「渡る味方を守れ」へ戻さない
  //   （act bot 11/18 17:35：308〜325秒に任務の札が「追手を止めよ」と「渡る味方を守れ」を五度行き来した）
  if (F.step === 4) {
    if (F.mainCross >= 100 && (F.crossRemaining === 0 || F.crossed >= Math.ceil((F.crossed + F.crossRemaining) * 0.8))) F.crossClear = true;
    if (F.crossClear) { F.crossStranded += F.crossRemaining; F.crossRemaining = 0; }
  }
}
// 11/19 クラウド 手取川の持ち主：南岸の段の入りに札が「追手を止めよ」→同じ秒に「渡る味方を守れ」と二度替わった（act bot 0032）＝
//   入りの札は一秒前の数で決め、段の見回りは今の数で決めていた。入りの札を書く前に数え直す。
function tedoSouthWaiting(rt) {
  tedoCrossCount(rt);
  return rt.flags.mainCross < 100 || rt.flags.crossRemaining > 0;
}
function tedoB() {
  const S = { x: SOUTH.x, z: SOUTH.z - 2 };
  return [
    tedoHold({ at: S, dur: 120, waitCross: true, readyMain: true, stopSignal: true, r: 14, title: '南の岸の殿', sub: '北へ槍を向け、退き道を守る', label: '南岸の篝火',
      obj: (rt) => tedoSouthWaiting(rt) ? '南岸の篝火で北を向き、渡る味方を守れ' : '南岸の篝火で北を向き、追手を止めよ',
      say: [['組頭', (rt) => rt.flags.mainCross < 100 || rt.flags.crossRemaining > 0 ? '南岸の篝火で北を向け！　後続を守れ！' :
        rt.flags.crossStranded > 0 ? '動ける者は渡った！　南岸の篝火で追手を止めよ！' : '味方は渡った！　南岸の篝火で追手を止めよ！']],
      waves: [
        // 11/18 クラウド 手取川の持ち主（act bot「簡単すぎる・もっと強い奴と斬り合いたい」・名のある将 本人0／0／0）：
        //   南岸へ最初に渡る上杉勢の先頭を、討てる上杉の物頭（足軽を率いる頭・名は役目だけで実名は作らない）に。南岸で本人へ名乗る（tedorigawa/monogashira.js）。
        //   三十秒の新手に置いた時は、南岸に着くのが段の終わり（三百七秒）で名乗りが退く段と重なった（描かずの照らし）。
        { t: 3, say: ['足軽', '追手も渡ってくる！　先頭は物頭じゃ！'], foes: () => [{ name: '渡ってくる上杉勢', from: { x: -10, z: -24 },
          list: [{ type: 'busho', n: 1, o: { name: '上杉の物頭', dmg: 14, hat: 'kabuto_m' } }, uA(8)], mass: 220 }] },
        { t: 8, say: ['足軽', '北の岸から矢じゃ！　川へ戻らず、味方の列へ！'], foes: () => [gunLine('北の岸の弓衆', { x: 10, z: -34 }, S, 5, { list: [uS(1), { type: 'bow', n: 5 }], kind: 'bow',
          // 12/20 02:25 UTC クラウド手取川の持ち主（act bot --mobile 0146 487秒 南岸の段で倒れ★★：持ち場が gunLine の off で川の芯 (7,1) になり、
          //   『北の岸の弓衆』の侍と弓が南岸まで渡って本人を斬り囲んだ）：持ち場を名のとおり北岸 (10,−20) に置き、川越しに射る（?k1220tdbw=0 で前）
          ...(TD_NBOW ? { off: { x: 6, z: -50 }, seek: 58 } : null) })] },
        // 11/19 クラウド 手取川の持ち主（厚みの測り 250秒：本人の六十歩内の敵 2人・六十〜百歩に 91人＝追手が皆まだ川の中）：
        //   新手は北岸からでなく、浅瀬の幟の間を半ばまで渡った所から上がらせ、段の十二秒で岸の際の斬り合いにする
        //   （二十秒の時の測り：段の十秒 185秒に本人の六十歩内の敵 9人＝物頭が上がる前の二十秒が空いた）
        { t: 9, say: ['組頭', '浅瀬に敵じゃ！　岸へ上がらせるな！'], foes: () => [{ name: '浅瀬を渡る上杉の新手', from: { x: 3, z: 8 }, list: [uS(1), uA(12)], mass: 220 }] },
        // 11/19 02:50 UTC クラウド 手取川の持ち主（厚みの測り：南岸の段 185〜215秒に本人の六十歩内の敵 22〜30人・物差し四十）：
        //   新手の後ろに、浅瀬の西の縁から二番手の槍（十人）を続けて上げ、岸の際を二つの塊で押す（大軍の追い討ちの厚み）。
        { t: 11, foes: () => [{ name: '浅瀬を渡る上杉の二番手', from: { x: -8, z: 2 }, list: [uS(1), uA(10)], mass: 220 }] },
        // 11/19 04:45 UTC クラウド 手取川の持ち主（厚みの測り 200秒：本人の三十〜六十歩の敵 27・三十歩内 0＝物差し四十に足りない）：
        //   浅瀬の東の縁からも三番手の槍（侍一・足軽十二）を上げ、岸の際を西・中・東の三つの塊で押す。
        { t: 13, foes: () => [{ name: '浅瀬を渡る上杉の三番手', from: { x: 12, z: 4 }, list: [uS(1), uA(12)], mass: 220 }] },
        // 11/26 ハ三 K658（手取川は331秒で15分に足りない）：史実は渡った柴田勢が御幸塚・大聖寺に兵を残して退く間も、上杉の追撃は夜の川を越えて続いた。
        //   南岸の段を延ばし、騎馬の旗本・東へ回る足軽・二度目の矢の三つを重ねる（兵の型は上と同じ物の使い回し）。
        { t: 30, say: ['足軽', '毘の旗じゃ！　旗本も川を渡るぞ！'], foes: () => [{ name: '渡る上杉の旗本', from: { x: 0, z: 6 }, list: [{ type: 'busho', n: 1, o: { name: '上杉の旗本の侍大将', dmg: 14, horse: true } }, uS(3, { horse: true }), uA(8)], mass: 220 }], foeCap: 20, maxWait: 20 },   // 12/12 22:15 UTC クラウド手取川（act bot 2156×3 の倒れ二本：南岸の段 70〜105秒に前の三つの塊が残る所へ旗本・東へ回る波が重なり囲まれた）→ 二十人より多い間は最長二十秒待つ
        { t: 48, say: ['組頭', '東から回り込む！　列の脇へ槍を向けよ！'], foes: () => [{ name: '東へ回る上杉勢', from: { x: 14, z: 6 }, list: [uS(1), uA(12)], mass: 220 }], foeCap: 20, maxWait: 20 },
        { t: 64, say: ['足軽', '退き道にも矢が来るぞ！'], foes: () => [gunLine('南の岸への二の矢', { x: 10, z: -34 }, S, 5, { list: [uS(1), { type: 'bow', n: 6 }], kind: 'bow' })] },
        // 11/26 けクラウド K658：南岸の段にも、夜の追い討ちの三つの波（西の浅瀬・旗本の騎馬・三度目の矢）を重ねる。
        { t: 82, say: ['足軽', '西の浅瀬からも渡ってくる！'], foes: () => [{ name: '西の浅瀬を渡る上杉勢', from: { x: -12, z: 4 }, list: [uS(1), uA(14)], mass: 220 }], foeCap: 20, maxWait: 25 },
        { t: 102, say: ['組頭', '浅瀬に騎馬の新手じゃ！　槍をそろえよ！'], foes: () => [{ name: '浅瀬を駆ける上杉の騎馬', from: { x: 2, z: 8 }, list: [{ type: 'busho', n: 1, o: { name: '上杉の騎馬の侍大将', dmg: 14, horse: true } }, uS(2, { horse: true }), uC(8)], mass: 220 }], foeCap: 10, maxWait: 30 },   // 14:59 act bot：前の波が二十人より少し下で残る所へ騎馬が来て囲まれ倒れた（騎馬の傷 90）→ 騎馬だけは十人より多い間待つ
        { t: 112, say: ['足軽', '矢が続くぞ！　列の後ろへ回れ！'], foes: () => [gunLine('南の岸への三の矢', { x: 10, z: -34 }, S, 5, { list: [uS(1), { type: 'bow', n: 6 }], kind: 'bow' })] },
        { t: 120, say: ['組頭', '追手を押し返し、退き道の旗へ下がれ！'], foes: () => [{ name: '渡る上杉の最後の追手', from: { x: 6, z: 6 }, list: [uS(2), uA(14)], mass: 220 }], foeCap: 20, maxWait: 25 },
      ], reward: '南の岸で退く列を支えた' }),
    tedoRetreatPost(),
  ];
}
// 11/26 クラウドせ K658（手取川は479秒で15分に足りない・波を足しても場が空くと八秒で次が出て延びない）：
//   持ち場そのものを一つ足す。史実は手取川を渡った柴田勢が御幸塚に兵を残し、大聖寺へ退いた（信長公記 巻十）。
//   南岸の殿の後、南へ三十歩の退き道の旗まで組と下がり、川を越えて追いすがる上杉勢を止める（歩く間と、新しい場の斬り合い）。
//   兵の型は上の段と同じ物の使い回し（携帯の記憶を増やさない）。
const RETREAT_POST = { x: SOUTH.x, z: SOUTH.z + 30 };
function tedoRetreatPost() {
  const at = RETREAT_POST;
  const s = tedoHold({ at, dur: 90, r: 12, stopSignal: true, title: '退き道の殿', sub: '御幸塚へ退く道で、追いすがる上杉を止める', label: '退き道の旗',
    obj: '退き道の旗で北を向き、上杉の追手を止めよ',
    say: [['組頭', '退き道の旗へ下がれ！　北を向いて追手を止めよ！']],
    waves: [
      // 11/28 クラウド 手取川の持ち主（act bot 0441 二本とも：旗に着いて六秒なにも起きない＝着くのが段の八秒・最初の波が十四秒に川の際 z36 から二十八歩歩く）：
      //   最初の波を段の六秒に、土手の半ば z44 から上げ、着いてすぐ追手が見えるように。
      { t: 6, say: ['足軽', '上杉が土手を越えて追ってくる！'], foes: () => [{ name: '土手を越える上杉勢', from: { x: -4, z: 44 }, list: [uS(1), uA(12)], mass: 220 }] },
      { t: 30, say: ['組頭', '退き道に騎馬じゃ！　槍を向けよ！'], foes: () => [{ name: '退き道へ回る上杉の騎馬', from: { x: 16, z: 38 }, list: [{ type: 'busho', n: 1, o: { name: '上杉の騎馬の侍大将', dmg: 14, horse: true } }, uS(2, { horse: true }), uC(8)], mass: 220 }] },
      { t: 50, say: ['足軽', '土手の上から矢じゃ！　旗のそばで身を低くせよ！'], foes: () => [gunLine('土手の上の弓衆', { x: 8, z: 30 }, at, 5, { list: [uS(1), { type: 'bow', n: 6 }], kind: 'bow' })] },
      { t: 72, say: ['組頭', '西からも来る！　列を切らせるな！'], foes: () => [{ name: '西へ回る上杉勢', from: { x: -14, z: 40 }, list: [uS(1), uA(12)], mass: 220 }] },
      // 11/26 クラウドせ K658（553秒・まだ15分に足りない）：退き道の段にも、雨の土手を越える二つの波を重ねる。
      { t: 82, say: ['足軽', '東の土手にも敵じゃ！'], foes: () => [{ name: '東の土手を越える上杉勢', from: { x: 14, z: 34 }, list: [uS(1), uA(10)], mass: 220 }] },
      { t: 90, say: ['組頭', '追手を押し返せ！　御幸塚へ退くぞ！'], foes: () => [{ name: '追いすがる上杉の殿', from: { x: 2, z: 34 }, list: [uS(2), uA(14)], mass: 220 }] },
    ], reward: '退き道で追手を止め、御幸塚へ下がった' });
  s.tedoRetreatPost = true;
  // 12/27 クラウド 手取川の一時間の持ち主（K1497）：次の振り切りの段の騎馬を、この段の入りに北岸の浅瀬の北口へ立てて待たせる（tedorigawa/furikiru.js stage）
  const st0 = s.start;
  s.start = (rt, C, m, ctx) => { st0(rt, C, m, ctx); stageFuriCav(rt, { dress, UESUGI, FORD }); };
  // 11/28 05:45 UTC クラウド 手取川の持ち主（act bot 0532：519秒に旗へ着いて六秒なにも起きない＝最初の波の台詞が鬨・下知の間で待たされた）：
  //   本人が旗に着いた時にまだ最初の波が出ていなければ、その場で出し、組頭の一声で北を向かせる（一度だけ）。
  const tick = s.tick;
  s.tick = (rt, C, m, ctx, el, dt) => {
    //   act bot 0610：場が空いて最初の波が着く前に出ていた回は声が出なかった→声は波の出た後でも出す。
    if (!C.postArrived) {
      const p = rt.player.u.pos;
      // 印に着いたと見なす十歩より少し外（十二歩）で出す。
      if (Math.hypot(p.x - at.x, p.z - at.z) < 12) {
        C.postArrived = true;
        // 11/28 14:50 UTC クラウド手取川の持ち主（act bot 1434：南岸の待ちで遅れて 443秒に段が始まり、459秒に着くと最初の波は他所で斬り合い、
        //   二十歩内に敵がいないまま次の波は 473秒＝六秒なにも起きない）：着いた時に二十五歩内に敵がいなければ、次の波をその場で出す（兵の数は同じ）。
        if (C.waveIdx === 0 || !rt.army.nearestEnemy(rt.player.u, 25)) C.emptyT = 8;
        rt.say('組頭', '北を向け！　土手の追手をここで止めよ！', 3.5);
        rt.flags.tedoCallUntil = Math.max(rt.flags.tedoCallUntil || 0, rt.t + 3.5);
      }
    }
    return tick(rt, C, m, ctx, el, dt);
  };
  return tedoFallBack(s, at);
}
// 前の持ち場から次の旗へ組と下がる段の入り
//   11/27 クラウドせ：御幸塚の柵の段も足して測ったら1258秒（21分・振り切る段だけで309秒）で長すぎたので外した。
function tedoFallBack(s, at) {
  const start = s.start;
  s.start = (rt, C, m, ctx) => {
    start(rt, C, m, ctx);
    // 南岸で残った追手は、増水の川を背に一度引く（史実の崩れ・上の rout と同じく名のある者は残す）。
    //   act bot 11/26：引かせないと、手負いの本人が退き道の旗へ歩く背を斬られ602秒で倒れた。
    // 12/12 18:05 UTC クラウド手取川の持ち主（act bot --mobile 描かず 1741・1745-2・1751×3・1755：七本に五本が 311〜381秒、退き道の旗へ歩く本人が
    //   『渡ってくる上杉勢』『追いすがる上杉の殿』に背を斬られ倒れた）：ここで引かせた追手は、共通の組の立て直し（army_morale.js squadRally）で
    //   四秒ほどで旗持ちの所へ戻り、また本人を追っていた→引かせた兵の立て直しの見張りを十二秒止める（旗へ歩く八〜十秒の間は戻らない・?k1212tdfr=0 で前）。
    const fr = !/[?&]k1212tdfr=0(&|$)/.test(location.search) ? rt.army.time + 12 : 0;
    for (const g of rt.flags.pursuit || []) if (g.tedoActive && !g.routed) for (const u of g.units)
      if (u.alive && !u.gone && !u.name && u.type !== 'busho') { u.fleeing = true; u.target = null; if (fr) { u.squadRallyCheck = fr; u.squadRallySince = null; u.squadRallyTo = null; } }
    const P = rt.player.u;
    P.graceUntil = Math.max(P.graceUntil || 0, rt.army.time + 6);
    // 南岸へ移動中の組も含め、退き道の旗へ一緒に下がる。
    let i = 0;
    for (const g of ctx.friends(rt)) if (g.count && !g.routed && (g.order === 'hold' || g.order === 'path' || g.order === 'attack')) {
      const dx = (i++ % 3 - 1) * 5, dz = -2;
      g.order = 'move'; g.dest = { x: at.x + dx, z: at.z + dz };
      g.onArrive = (q) => { q.order = 'hold'; q.anchor.x = at.x + dx; q.anchor.z = at.z + dz; q.facing = Math.PI; };
    }
  };
  return s;
}

// 両軍の総勢（柴田勝家の軍 三万ほど、上杉勢 二万ほど。数と戦の大きさには諸説ある）
// 11/6 kaito 十二1：描く兵の数（百数十）でなく史実の規模で出す。目の前の一人は、闇の中の何十人分の損と数える。
//   謙信書状写の「千余人を討ち取り」に合わせ、織田の減りは討たれた数で千ほどになる重さ。
// 一つの戦に場面を詰める（台帳 K306）：殿の退きの途中で上杉の物見と小競り合い（崩れて逃げる）・渡りの間に北岸から弓衆の一斉の矢音（雨で火縄は撃てない）・南岸に着くと追いすがる上杉勢が増水の川で引く（崩れ）
tedorigawa.beats = [
  { kind: 'skirmish', name: '上杉の物見', n: 6, life: 30, dmg: 0.4, when: (rt) => rt.flags.step === 1 && rt.t - rt.flags.stepT > 18, at: (rt) => aheadOf(rt, 28, 9) },
  // 11/19 05:55 UTC クラウド 手取川の持ち主：大雨の夜で柴田勢の火縄は湿って撃てない（上の g.fire = false）のに、渡りの段の合図だけ北岸から鉄砲の一斉の音と煙だった。
  //   上杉の側も同じ雨の中なので、北岸からの合図は弓衆の一斉の矢音にする（煙は出さない）。
  { kind: 'volley', sound: 'arrowRain', when: (rt) => rt.flags.step === 3 && rt.t - rt.flags.stepT > 6, at: (rt) => aheadOf(rt, 70) },
  // 11/19 クラウド k365-26（受け持ちの濃さ）：二十秒で退かせると、南岸の段の追手の波（五・三十秒）と斬り合う前に引き、段4・5の討ち取りが0（act bot 357秒）。南岸で一度ぶつかってから川へ引く
  // 11/19 04:55 UTC クラウド 手取川の持ち主（act bot 五回とも段4の本人の討ち取り 2〜4・「もっと重く斬り合いたい」）：三番手まで上げた塊と岸の際で斬り合う間を五十秒→六十秒に（七十秒では段4の討ち取り 17〜34・「簡単すぎる」）。
  // 11/21 クラウド 手取川の持ち主：追手が岸へ上がるのが遅い時に、斬り合い十五秒で崩れていた→六十秒を過ぎ、かつ本人の前の斬り合いが二十五秒続いてから（遅くとも百秒）。
  { kind: 'rout', r: 40, when: (rt) => rt.flags.step === 4 && rt.t - rt.flags.stepT > 60 && ((rt.flags.southClashT || 0) >= 25 || rt.t - rt.flags.stepT > 100 && (!K1211TW || Math.hypot(rt.player.u.pos.x - SOUTH.x, rt.player.u.pos.z - SOUTH.z) < 25)) },
];
tedorigawa.onKill = (rt, v, k) => {
  const F = rt.flags;
  if (!v || v.isStruct) return;
  // 損害の数え直しで、本人が追手を討って押し返した働きを消さない。
  if (v.team === 1 && k === rt.player.u) F.playerHelp = true;
  if (v.team === 1) F.ek = (F.ek || 0) + 1; else if (v.team === 0) F.ak = (F.ak || 0) + 1;
};
tedorigawa.force = (rt) => {
  const F = rt.flags, A0 = 30000, B0 = 20000;
  const a = A0 - (F.ak || 0) * 14, b = B0 - (F.ek || 0) * 6;
  return { a: Math.max(0, a), a0: A0, b: Math.max(0, b), b0: B0 };
};
tedorigawa.sides = { a: { name: '織田軍', mon: 'oda' }, b: { name: '上杉軍', mon: 'uesugi' } };
// 上杉の追撃隊の将名は補わない。出陣名簿の味方三将は、初期の侍を置き換えている。
tedorigawa.famous = [];
tedorigawa.date = () => '天正五年九月二十三日　秋・夜';
// 集合後は自動で退く下知へ進むため、待ちを切る操作札は出さない。
// 出典：信長公記 巻十『柴田北国相働之事』。https://ja.wikisource.org/wiki/信長公記
tedorigawa.history = '天正五年（1577）、信長は柴田勝家を大将として、丹羽長秀・前田利家・羽柴秀吉らを加賀へ出した。信長公記には、織田勢が手取川を越えて各地を焼き払い、秀吉が信長に届けず帰陣して怒りを買ったとある。秀吉は勝家と言い争って陣を離れたともいうが、言い争いの細かな経緯や台詞は同書にない。秀吉の離陣は合戦より前（八月の出陣のさなか）だが、遊びでは水島の陣を去る姿を開幕に縮めて見せ、本戦には置かない。七尾城が落ちた後、織田勢が雨で増えた手取川で上杉勢に追われたとも伝わるが、信長公記には、この合戦や敗北の記述はない。下知が届かぬ混乱と殿の持ち場は、退き口を遊ぶための補い。斎藤朝信は謙信の書状写では末森の守りに置かれており、追撃の先手としては出さない。水島・松任の陣所と川岸の正確な距離は復元していない。謙信が馬廻を連れて北岸の高みから追撃を指揮する姿は、書状写の夜の追撃をもとに描いた創作。謙信・滝川の局地の陣、各将の渡る順、殿の組頭、雨中の弓、渡り口や進行の間隔は創作。川の幅と傾きは局地の仮置きで、当時の実測ではない。目の前で戦う兵と、遠くに続く軽い作りの大軍で退き口を描く。兵数は織田三万・上杉二万を仮置きし、織田四万などの異説もある。戦の大きさ、日付、兵の数には諸説ある。';

// 素直な遊び手：渡り口まで退き、岸で追手と戦い、川を渡る
// 退く下知の間は共通の退避や性格の突進で、居残る味方・敵の方へ引き戻さない。
const NO_FRIENDS = [];
// 本人と行き先が川の別の側にあり、渡り口の筋から外れている時は、まず自分の側の岸へ上がり、渡り口の筋へ寄る（bot だけの道順）。
function tedoFordDetour(b, inp, goTo, at) {
  if (!at) return false;
  const u = b.player.u, bank = (x, z) => z - (2 + x * 0.1);
  const pb = bank(u.pos.x, u.pos.z), tb = bank(at.x, at.z);
  if (Math.sign(pb) === Math.sign(tb) && Math.abs(pb) > 22) return false;
  if (Math.abs(u.pos.x - 2) <= 5 || Math.abs(pb) < 4 && Math.abs(tb) < 4) return false;
  const side = pb >= 0 ? 1 : -1, dry = side * 31;
  // 前の戦いの移動入力を残すと、浅瀬への回り道と打ち消し合う。
  inp.axis = null; inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = true;
  if (Math.abs(pb) < 24) goTo(b.player, inp, u.pos.x, 2 + u.pos.x * 0.1 + dry, 1.5);
  else goTo(b.player, inp, 2, 2.2 + dry, 2);
  // 川へ押し戻された後も、岸への道順だけで追手への向きを上書きしない。
  const face = retreatAttacker(b, true);
  if (face) {
    const walking = inp.k.delete('KeyW'), retreatYaw = b.player.yaw;
    if (b.player.lock) inp.e.add('KeyQ');
    b.player.yaw = Math.atan2(face.pos.x - u.pos.x, face.pos.z - u.pos.z);
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
    inp.guardHold = !retreatRunFromBlade(b, inp, tedorigawa.dodgePointAllowed, walking ? retreatYaw : null) || !retreatLeavesBlades(b, inp);
  }
  return true;
}
tedorigawa.botEvacuating = (b) => {
  const C = b.flags.dp?.cur;
  return !!b.flags.paceFurikiru || b.flags.step === 1 || b.flags.step === 3 || (b.flags.step === 2 && C?.at &&
    // 包囲の警告中は近い敵を追わず、持ち場の味方へ構えたまま下がる。
    (C.isolatedT >= 0.5 ||
    // 追手を探す範囲より狭い、実際の火の持ち場まで移る。札と同じ距離を使う。
    (C.s.tedoLine || C.s.tedoPush) &&
    Math.hypot(b.player.u.pos.x - C.at.x, b.player.u.pos.z - C.at.z) > (C.s.tedoPush ? 9 : 6)));
};
// 12/31 kyou6（南岸の篝火で倒れる・本人が川を戻る）：討たずに渡り終えると、共通の関（k1489_gate.js）が閉じて九十m 内の一番近い敵＝北岸の上杉を「敵」の印で指し、
//   「南岸で守れ」の札のまま本人を川の北の大軍へ戻していた（35 本中 7 本）。退く段と、近い敵がまだ川より北に居る間は、関を閉じず貸しを持ち越す
//   （共通の口 k89Skip・k89Open＝上田・木津川口と同じ。数・強さ・出し入れは同じ）。持ち場の半径（二十二m）の外では旗のピンも戻す（前は三十三m まで何も指さなかった）。?k6kawa=0 で前
const K6KAWA = !/[?&]k6kawa=0(&|$)/.test(globalThis.location?.search || '');
const tedoFoeOverRiver = (rt) => {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (!P || F.step === 1 || F.step === 3 || F.paceFurikiru && !F.furikiruDone) return true;   // 「退け」の段（退き口へ走る間も）
  if (F.step !== 4) return false;
  for (const u of rt.army.units) if (u.alive && u.team !== rt.player.u.team && !u.gone && !u.fleeing && !u.noTarget && !u.isStruct &&
    u.pos.z > BANK_Z - 4 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 40) return false;
  return true;
};
if (K6KAWA) { tedorigawa.k89Skip = tedoFoeOverRiver; tedorigawa.k89Open = tedoFoeOverRiver; }
let tedoLive = null;
// 11/10：殿の持ち場（北岸・南岸）の間は、bot の共通の逃げ足で六十歩も南へ離れない（命が三割を切れば共通の退避に任せる）。
Object.defineProperty(tedorigawa, 'botDefendsFort', { configurable: true, get() {
  const rt = tedoLive?.deref();
  if (!rt || rt.def !== tedorigawa || rt.over || rt.flags.ending) return false;
  return !!rt.flags.dp?.on && (rt.flags.step === 2 || rt.flags.step === 4);
} });
tedorigawa.botBrainDepth = true;   // 段の間も下の頭で渡り口の筋を通す
tedorigawa.botBrain = (b, inp, { goTo }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  // 前の構えで押した後ろ・横の足が残ると、前進と打ち消し合って動かなくなる。
  inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
  if (!u.alive || F.ending) return;
  // 11/18 22:50 持ち主：物頭と一騎打ちに入っても、段の的（退き口）へ歩き続け五十秒余り勝負がつかなかった（act bot の記録）。勝負の間は相手へ向き打ち合う
  //   名乗った物頭だけ（渡る段の手前で向き合う上杉の侍と打ち合うと、渡れず倒れた：act bot 201・213秒）
  const df = b.army.duel?.foe;
  if (df && df === F.monoU && F.dp?.on && F.dp.cur?.s?.tedoWaitCross && !F.paceFurikiru && df.alive && Math.hypot(df.pos.x - u.pos.x, df.pos.z - u.pos.z) < 14) {
    const d = Math.hypot(df.pos.x - u.pos.x, df.pos.z - u.pos.z);
    p.yaw = Math.atan2(df.pos.x - u.pos.x, df.pos.z - u.pos.z);
    inp.runHeld = false; inp.chargeHold = false; inp.axis = null;
    if (d > 2.6) inp.k.add('KeyW');
    inp.guardHold = !!(df.atk || df.swing && !df.swing.done) && Math.random() < 0.7;
    if (d < 3.2 && !inp.guardHold && Math.random() < 0.5) inp.leftPressed = true;
    return;
  }
  const pace = tedoPaceMarker(b);
  // 荷駄を壊す赤い的だけは攻撃を保ち、道の案内は下の退却処理へ渡す。
  if (pace?.red) {
    const at = pace.pos();
    b.botRest = false; inp.guardHold = false;
    inp.runHeld = false; inp.leftPressed = false; inp.chargeHold = false;
    goTo(p, inp, at.x, at.z, 2);
    if (Math.hypot(at.x - u.pos.x, at.z - u.pos.z) < 3.2) inp.leftPressed = true;
    return;
  }
  if (pace || tedorigawa.botEvacuating(b)) {
    b.botRest = false; F.dpBack = false;
    const q = pace ? pace.pos() : F.paceFurikiru ? F.paceFurikiru.target : F.step === 1 ? FORD : F.step === 3 ? crossingTarget(b) : F.dp.cur.at;
    const z = !pace && F.step === 1 ? FORD.z - 10 : q.z;
    const stopRadius = F.paceFurikiru ? 7 : F.step === 3 ? 0.75 : 2;
    // 退き口への途中で川へ押し戻されたら、深みを横切らず浅瀬へ回る。
    if (F.paceFurikiru && tedoFordDetour(b, inp, goTo, q)) return;
    // 12/31 kyou6（bot だけ）：退き口の旗に着いた後も刃から横へ逃げ続け、旗から百〜二百m 離れて倒れ・打ち切りになった（act 683・1399 秒）。
    //   下知は「旗の前で槍をそろえて払え」。旗へ一度寄った後と、寄った所から十五m 離れた時は、近い敵を突きながら旗へ戻る
    if (F.paceFurikiru) {
      const d = Math.hypot(q.x - u.pos.x, q.z - u.pos.z);
      b._furiNear = Math.min(b._furiNear ?? 1e9, d);
      if (b._furiNear < 9 || d > b._furiNear + 15) {
        const e = d < 25 ? b.army.nearestEnemy(u, 8, (o) => !o.fleeing) : b.army.nearestEnemy(u, 3.2, (o) => !o.fleeing);
        inp.axis = null; inp.chargeHold = false; inp.runHeld = !e && d > 8;
        if (!e) { inp.guardHold = false; goTo(p, inp, q.x, q.z, stopRadius); return; }
        const r = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
        p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
        inp.guardHold = !!(e.atk || e.swing && !e.swing.done) && Math.random() < 0.7;
        if (r > 2.6) inp.k.add('KeyW');
        if (r < 3.2 && !inp.guardHold && Math.random() < 0.5) inp.leftPressed = true;
        return;
      }
    }
    inp.axis = null;
    goTo(p, inp, q.x, z, stopRadius);
    const walking = inp.k.has('KeyW'), retreatYaw = p.yaw;
    inp.leftPressed = false; inp.chargeHold = false;
    // 四歩で打ち切らず、実際に届く長槍と追手から離れる。
    // 二秒ごとに追手を無視すると、刃も兵も調べず背を向けてしまう。
    // 今は構え続けず隙間へ駆け退くので、退却中も同じ検査を続ける。
    const face = retreatAttacker(b, true);
    inp.guardHold = !!face; inp.runHeld = !face && walking;
    if (face) {
      if (p.lock) inp.e.add('KeyQ');
      p.yaw = Math.atan2(face.pos.x - u.pos.x, face.pos.z - u.pos.z);
      inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
      // 構えた歩みで追手の刃に居残らず、道の曲がりと浅瀬を守って隙間へ退く。
      // 渡り口で深手を負った時や長槍の内側では、退きながら次の突きを受ける。
      inp.guardHold = !retreatRunFromBlade(b, inp, tedorigawa.dodgePointAllowed, walking ? retreatYaw : null) || !retreatLeavesBlades(b, inp);
    }
    return;
  }
  // 段（b_depth.js）が動いている間は、そちらの的へ向かう
  // 11/10：退いて川の向こうへ出た後、浅瀬でない所から戻ろうとして深みで止まらない。川を越える時は渡り口の筋（x≈2）を通る。
  if (F.dp && F.dp.on) {
    if (tedoFordDetour(b, inp, goTo, F.dp.cur?.at)) return;
    // 南岸の持ち場では土手の上（z≥BANK_Z）に立つ。際で押されて川へ戻ったまま「持ち場を離れた」にしない。
    const at = F.dp.cur?.at;
    if (at && at.z > 0 && (u.pos.z < BANK_Z + 2 || b.world.inWaterAt(u.pos.x, u.pos.z))) { inp.runHeld = true; goTo(p, inp, at.x, at.z + 1, 1.5); return; }
    // 11/17 K358：北岸の火の持ち場から上杉の先手を追って二十歩も北へ出て、囲まれて一息に倒れた（act bot 158秒）。
    //   持ち場の輪（十歩）の外へ出たら、追わずに火の前の味方の列へ戻る。
    if (at && at.z < 0 && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > 10) {
      inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = true;
      goTo(p, inp, at.x, at.z + 2, 3); return;
    }
    depthBot(b, inp, goTo); return;
  }
  const c = F.shiba.center();
  const e = b.army.nearestEnemy(u, 12, (o) => !o.fleeing);
  if (e && F.step >= 2) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.6) inp.k.add('KeyW');
    if (d < 3.2 && Math.random() < 0.5) inp.leftPressed = true;
    inp.guardHold = (b.army.threats || []).length > 0 && Math.random() < 0.85;
    return;
  }
  inp.guardHold = false;
  if (F.step === 2) { const q = (F.waves || []).find((x) => !gone(x)); if (q) { const t = q.center(); if (t.z > -60) { goTo(p, inp, t.x, t.z, 2); return; } } goTo(p, inp, FORD.x + 2, FORD.z - 16, 2); return; }
  goTo(p, inp, c.x + 2, c.z - 4, 3);
};

tedorigawa.withdrawRoute = (rt, g) => {
  if (g.team !== 0) return null;
  const c = g.center();
  return c.z < SOUTH.z - 4 ? [[2, Math.max(c.z, FORD.z)], [2, SOUTH.z], [20, 104]] : [[20, 104]];
};
tedorigawa.withdrawTick = (rt, dt) => tedorigawa.flood(rt, dt);
// 1/02 04:30 UTC クラウド 手取川の一時間の持ち主（act bot 0404-3 の163秒★「行き先があるのに20秒動かない兵」前田利家 (5,-28)・詰1）：
//   POSLOG で flood の呼ばれた数を数えると、0422-2 は 92〜171秒の八十秒 0 回＝K1489 の関（本人が二人討つまで筋書きの def.update を止める・k1489_gate.js）が
//   筋書きと一緒に川の働き（流れ・溺れ・将と旗本の浅瀬の歩み fordEscort・川の中の旗を隠す）まで止め、渡り口の前田利家が八十秒 (5.7,-28.3) に立った。
//   川は筋書きでなく世界の働きなので、関が閉じている間も flood だけは回す（段・台詞・兵の出し入れは止めたまま・毎コマの仕事は関の外の時と同じ・?k0102tdfl=0 で前）
if (!/[?&]k0102tdfl=0(&|$)/.test(globalThis.location?.search || '')) tedorigawa.k89HoldTick = (rt, dt) => { if (!rt.flags.ending) tedorigawa.flood(rt, dt); };
// ======================================================================
// K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：手取川の戦場を建てる所だけを出す。
//   上杉編 u12 は tedoField(rt) 一つを呼び、遊ぶ側（上杉の追手）・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。
//   中身は織田の setup にあった行を移しただけ（兵・組・台詞・段・遊びの旗は作らない）。織田の setup は同じ所で呼ぶので順も遊びも前のまま
export const TEDO_FIELD = {
  water(rt) {
    const W = rt.world;
    for (const st of rt.world.def?.streams || []) if (st.mesh?.material?.color) { st.mesh.material.color.setHex(0x8c7254); st.mesh.material.opacity = 0.9; }
  },
  look1: kStep(function* (rt) {
    const W = rt.world;
    yield* timeslipFieldK(rt);   // 身の回りのぬかるみ・倒れた槍と旗・岸の葦（def.timeslip）
    // 刈田の畦に稲架（はさ）。加賀の秋の取り入れの後。退き口の道・渡り口・両岸の組の持ち場と民の道からは離す（数と位置は推定）。
    for (const [x, z, rot] of [[-62, -86, 0], [-78, -98, 0.1], [64, -88, -0.08], [82, -102, 0], [-70, 64, 0.06], [74, 70, 0]]) {
      yield 1; if (distToPolyline(x, z, RIVER) < 30 || PEOPLE_PATHS.some((p) => distToPolyline(x, z, p) < 8)) continue;
      rt.scene.add(hasa(W, x, z, rot, 8));
    }
    // 出陣の札を読む間は世界の更新が止まる。初期値の白い霞を雨夜の霧へ合わせる。
    W.mountU.hazeCol.value.copy(rt.scene.fog.color);
    // 雨夜の葉を雪色に浮かせない。この戦で作った葉の材質だけを一度染める。
    // 幹・影用の材質・他の戦は変えず、近景と遠景で共有する材質も一度だけ扱う。
    const wetLeaves = new Set();
    for (const tree of [...(W.treeMeshes || []), ...(W.farTreeMeshes || [])]) {
      yield 1; const mat = tree.material;
      if (!tree.userData.treeFoliage && !mat?.alphaTest) continue;
      if (!mat?.color || wetLeaves.has(mat)) continue;
      wetLeaves.add(mat);
      mat.color.multiplyScalar(0.48);
      if (mat.envMapIntensity !== undefined) mat.envMapIntensity = 0.05;
    }
    // 下流の扇状地を山の輪で囲まない。既存の三層と頂点を初期化時だけ整える。
    // 白山側（東〜南東）を残す。局地の方角の補完で、当時の山容の実測ではない。
    for (const mountain of W.mountains.children) {
      yield 1; const pos = mountain.geometry.attributes.position, uv = mountain.geometry.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), radius = Math.hypot(x, z);
        const t = Math.max(0, Math.min(1, ((x + z * 0.6) / radius - 0.05) / 0.75));
        const y = -12 + (pos.getY(i) + 12) * t * t * (3 - 2 * t);
        pos.setY(i, y); uv.setY(i, y);
      }
      pos.needsUpdate = uv.needsUpdate = true;
      mountain.geometry.computeVertexNormals();
      mountain.geometry.computeBoundingSphere();
    }
  }),
  look2: kStep(function* (rt) {
    const W = rt.world;
    riverTorches(W);
    riverBanks(rt);
    riverVillage(rt);
    floodedStubble(rt);
    // 写真を道だけで差し替えると、泥の側に雪の砂利が残る。
    // 色寄せもこの戦の均一変数だけで濡れた灰褐色へそろえる。
    const grade = W.groundU?.groundGrade;
    if (grade) {
      grade.uLsGradeS0.value.setHex(0x51493b);
      grade.uLsGradeS1.value.setHex(0x6b6050);
    }
    // 近くの草も川筋から外す。増水後や格子の境目に白い草の先を残さない。
    const grassAt = W.grassAt;
    W.grassAt = function (x, z) {
      return riverGrassClear(x, z) ? 0 : grassAt.call(this, x, z);
    };
    W.nearCell = null;
    yield 1; if (W.nearGrass) W.nearGrass.material.color.setHex(W.def.tuftTint);
  }),
  *look3(rt) {
    const W = rt.world;
    W.setRainTarget(0.9);   // 夜の明るさと雨を分ける。昼の雷雨の空にはしない。
    W.rainLevel = 0.9; // 増水した川の退き口は、出陣時から雨夜。
    // 雨量と増水は保ち、月明かりのない夜の雨筋を白い傷にしない。
    W.rain.material.color.setHex(0x667680);
    W.rainNear.material.uniforms.color.value.setHex(0x74828b);
    W.splashPts.material.color.setHex(0x7d898d);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    W.splashPts.material.opacity = 0.18;
    // 厚い雨雲の夜に、雲の手前の星と月を描かない。この戦の材質だけに適用。
    if (W.stars) W.stars.material.opacity = 0;
    if (W.moon) W.moon.material.opacity = 0;
    // この川だけ、濁りと波筋を流木・兵の流れる北西向きにそろえる。
    const riverMesh = W.def.streams[0].mesh;
    if (riverMesh) {
      // 世界の座標で塗る。粗い水面の頂点色では浅瀬の幅が深みへにじむ。
      const mat = riverMesh.material, ripple = mat.onBeforeCompile;
      mat.color.setHex(0x89918a);
      mat.roughness = 0.42; // 10/31 水面が平ら：値だけ変えて空の照りと筋を出す
      mat.envMapIntensity = 0.3;
      mat.onBeforeCompile = function (sh, renderer) {
        ripple.call(this, sh, renderer);
        // 軽い材質の空の反射も雨夜へ。世界の半球光の色は共有して変えない。
        sh.uniforms.uWaterSky.value = new THREE.Color(0x4c4a42); // 濁り水に映る雨雲。青くしない（10/29）
        // 砂色は足の届く中央の川床に合わせる。
        sh.uniforms.uTedoFord = { value: 8 };
        sh.fragmentShader = 'uniform float uTedoFord;\n' + sh.fragmentShader;
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          // 砂の色の境だけを崩す。通れる浅瀬の幅と深さは変えない。
          float fordEdge = sin(vWPw.z * 0.7) * 0.35 + sin(vWPw.z * 1.9) * 0.18;
          float ford = 1.0 - smoothstep(uTedoFord - 3.0, uTedoFord, abs(vWPw.x - 2.0) + fordEdge);
          // 川筋に沿って流れる濁りと短い波頭。川床・水位・当たりは動かさない。
          vec2 flow = normalize(vWaterFlow + vec2(0.00001));
          float along = dot(vWPw.xz, flow) - uTime * 2.6;   // 11/8 critic60：氾濫の速い流れ
          float across = dot(vWPw.xz, vec2(-flow.y, flow.x));
          float silt = texture2D(tMacro, vec2(along * 0.055, across * 0.24)).r;
          float crest = sin(along * 3.6 + sin(across * 1.7) * 1.1);
          float broken = smoothstep(0.52, 0.72, silt);
          // 浅瀬は細かい波、深みは崩れる波頭。色だけに頼らず渡る筋を見分ける。
          float foam = smoothstep(0.62, 1.0, crest) * smoothstep(0.38, 0.7, silt) * (1.0 - ford * 0.45);   // 11/6 BT：増水の荒れた波頭がはっきり見えるように
          float nearWater = 1.0 - smoothstep(35.0, 95.0, length(vWPw - cameraPosition));
          // 線形の明るさで控える。雨夜の川を白い氷の板にしない。
          vec3 riverColor = mix(vec3(0.075, 0.058, 0.036), vec3(0.15, 0.118, 0.072), ford);   // 泥を巻いた濁流の茶
          riverColor *= 0.7 + silt * 0.6;
          riverColor = mix(riverColor, vec3(0.36, 0.34, 0.29), foam * nearWater * 0.85);
          diffuseColor.rgb = riverColor;`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += riverColor * 0.04;`);
        // 持ち場から40〜70m先の本流が、霞に塗りつぶされて淡い灰の帯にしか見えなかった（10/28 点付け：手取川の水面が画面に無い）。
        // 水面だけ霞を半分ほどに。暗い濁りと流れの筋が奥に残る。
        sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>',
          THREE.ShaderChunk.fog_fragment.replace('float fogFactor = max(', 'float fogFactor = 0.3 * max('));
      };
      mat.customProgramCacheKey = () => '手取川の雨夜の浅瀬と濁流';
      mat.userData.waterSurfaceOverlay = true;   // 共通の水（波・映り・泡）を上に重ねる
      // 12/05 クラウド手取川 ⑥（南岸から北を見る写真・874×402）：上塗りの空の映りが一面の灰に雲のざらつきを乗せ、増水の川が濡れた砂利の野に見えた。
      //   映りを半分ほどに・雲の濃淡を穏やかに・映る空に泥の黄土を帯びさせ、下の濁流の茶を見せる（波頭と泡は荒れたまま。形・描く回数は同じ）。
      mat.userData.surfacePatch = (fs) => fs.replace('(0.72 + sfCloud * 0.56)', '(0.86 + sfCloud * 0.22)')
        .replace('sfFres * 0.60 * sfFacet', 'sfFres * 0.3 * sfFacet').replace('sfSky *= 0.55;', 'sfSky *= 0.55 * vec3(0.98, 0.86, 0.66);')
        // 仕上がりの灰を、泥を巻いた濁流の暗い茶へ寄せる（岸の濡れた刈田と見分ける）。
        .replace('#include <opaque_fragment>', 'outgoingLight *= vec3(0.8, 0.66, 0.46);\n#include <opaque_fragment>');
      mat.needsUpdate = true;
      const flow = riverMesh.geometry.attributes.waterFlow;
      if (flow) { for (let i = 0; i < flow.array.length; i++) flow.array[i] *= -1; flow.needsUpdate = true; }
      floodChannel(rt, mat);
    }
  },
  scenery(rt) {
    const W = rt.world;
    // 雨の夜の奥：上杉の篝火を横一列に。その火に照らされて、鉄砲足軽の列と旗の列が浮かぶ（どれも軽い作り）
    // 中ほどは織田の渡河列が通るので空け、左右に分ける
    const beacons = []; for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const x = sd * (26 + k * 20); beacons.push([x, -88 + Math.cos(x * 0.3) * 1.5]); }
    rt.scene.add(tdKaga(rt.scene, W, beacons));
    for (const [x, z] of beacons) W.addFire(x, z, { h: 0.9, size: 2.4, lightRadius: 18, lightColor: 0xff8a3a, lightStrength: 1.6, lightDecay: 0 });
    // 炎のまわりの暈と、濡れた地面の照り返し（加算の板。素材と形は一つを使い回す）
    {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,180,90,1)'); gr.addColorStop(0.3, 'rgba(255,110,30,0.4)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(c);
      // 11/8 critic60 八1：霧の掛からない九歩の光の板が、遠くで空に浮く赤い大きなしみに見えた。霧を掛け、六歩に
      const halo = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
      // 八枚とも従来の暈と同じく視点へ正対させ、一つの束で描く。
      // 霧・深度・加算の順序は保ち、視点が動いても行列を転送し直さない。
      halo.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `
          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mvPosition.xy += position.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
          gl_Position = projectionMatrix * mvPosition;`);
      };
      halo.customProgramCacheKey = () => '手取川の篝火の暈の束';
      const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), halo, beacons.length);
      const haloPose = new THREE.Object3D(); haloPose.scale.set(6, 6, 1);
      halos.renderOrder = 4;
      // 炎の暈だけでなく地面の照り返しも霧に隠す。遠い篝火の下だけ赤い板を残さない。
      const pool = new THREE.MeshBasicMaterial({ map: tex, color: 0xff9a50, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
      // 11/22 K564：照り返しの板は八枚を一つの形にまとめて一回で描く（一枚ずつ描いていた）
      const discs = [];
      let haloIndex = 0;
      for (const [x, z] of beacons) {
        const y = W.heightAt(x, z);
        haloPose.position.set(x, y + 2.3, z); haloPose.updateMatrix();
        halos.setMatrixAt(haloIndex++, haloPose.matrix);
        const d = new THREE.PlaneGeometry(22, 16); d.rotateX(-Math.PI / 2); d.translate(x, y + 0.06, z - 1.5); discs.push(d);
      }
      halos.computeBoundingSphere(); rt.scene.add(halos);
      const m = new THREE.Mesh(mergeGeometries(discs), pool); discs.forEach((d) => d.dispose()); m.renderOrder = 1; rt.scene.add(m);
      // 11/4：人のいない火縄の火の点の列はやめる（AF：いない所に見せない）
    }
    // 11/4：撃たない鉄砲の列（本物に替わらない軽い作り）はやめる（AF）。篝火の後ろは寄れば本物になる追撃の備えだけ。
    for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) rt.scene.add(nobori(W, sd * (28 + k * 12), -98, 'uesugi', 5.4));
    for (const at of RETREAT_LINES) W.addFire(at.x + 8, at.z, { torch: true, h: 1.6 });
    const fires = [];   // TD_ONE：焚き火を一つの形へ（下の渡り口の二つも）
    const addCamp = (x, z) => { const m = campfire(W, x, z); if (!TD_ONE) { rt.scene.add(m); return; } m.updateMatrix(); fires.push(m); };
    for (const [x, z] of [[-20, -80], [24, -84]]) { addCamp(x, z); W.addFire(x, z); }
    // 闇の中の目じるし：北の岸の松明の列（B051）と、渡り口の旗と篝火（B053）
    // 11/6：丹羽・前田の馬の鼻先の松明（-30,-58・30,-60）で馬上の将が向き直れず、戦の間ずっと動けなかった。柱を備えの脇へ外す。
    for (const [x, z] of [[-54, -50], [-50, -70], [52, -70], [56, -52], [-12, -40], [14, -42]]) W.addFire(x, z, { torch: true, h: 1.6 });
    // 幟の間を浅瀬の中央にそろえる。三十歩の広い門で深みまで渡り道に見せない。
    for (const sd of [-1, 1]) {
      const x = 2 + sd * 6;
      rt.scene.add(nobori(W, x, FORD.z - 4, 'oda', 6)); addCamp(x + sd * 2, FORD.z - 6);
      W.addFire(x + sd * 2, FORD.z - 6);
    }
    if (fires.length) {
      const one = new THREE.Mesh(mergeGeometries(fires.map((m) => m.geometry.clone().applyMatrix4(m.matrix))), fires[0].material);
      one.receiveShadow = true; rt.scene.add(one);
    }
    // 対岸にも入口と同じ幅の二本を置く。水の中でも出口の向きを見失わせない。
    for (const sd of [-1, 1]) rt.scene.add(nobori(W, 2 + sd * 6, SOUTH.z + 6, 'oda', 6));
    W.addFire(8, SOUTH.z + 6, { torch: true, h: 1.6 });
  },
  yard: kStep(function* (rt) {
    const W = rt.world;
    riverFieldworks(rt);
    riverStores(rt);
  }),
};
// ---- K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」）：手取川の両軍の布陣を出す ----
//   元の戦の setup が同じ順で呼ぶ（中身は前のまま・側は tedorigawa/side.js の SH。元の戦は SH.oda=0・SH.ue=1 で前と同じ値）。
//   上杉家編 u12 は shSide(true)（上杉が team 0）で同じ物を呼ぶ＝本物の兵・鉄砲・組の数と置き場が元と同じ。
export const TEDO_ARMY = {
  advance: advancePursuit,   // 闇で待つ追手の列を寄せる（元の段の下知と同じ）
  // 遠景の大軍を本物へ替える決まり（元の update の「一度に一つずつ・本人の六十m 内の味方48・敵40 まで」と同じ。側は本人から見る）。u12 が毎コマ呼ぶ
  wake(rt) {
    const F = rt.flags, P = rt.player?.u; if (!P || !F.tedoWakeArmies) return;
    const p = P.pos, me = P.team;
    let allies = 0, foes = 0;
    for (const u of rt.army.units) { if (!u.alive || u.gone || u.isStruct) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < 60) { if (u.team === me) allies++; else foes++; } }
    let allyArmy = null, foeArmy = null, allyDist = Infinity, foeDist = Infinity;
    for (const m of F.tedoWakeArmies) {
      const a = m.army;
      a.noWake = true;
      if (a.rout || !a.mesh.visible || !a.mesh.parent || !a.mesh.left(p.x, p.z, 60)) continue;
      const d = a.wakeDistance ?? Math.hypot(a.mesh.position.x + a.cx + a.off.x - p.x, a.mesh.position.z + a.cz + a.off.z - p.z);
      if (a.team === me && d < allyDist) { allyArmy = a; allyDist = d; }
      else if (a.team !== me && d < foeDist) { foeArmy = a; foeDist = d; }
    }
    if (allyArmy && allies < 48) allyArmy.noWake = false;
    if (foeArmy && foes < 40) foeArmy.noWake = false;
  },
  oda: kStep(function* (rt) {
    const W = rt.world, F = rt.flags;
    F.shiba = yield* allyGroup.k(rt, { fixed: true, name: '柴田勝家の手', anchor: { x: 0, z: -66 }, facing: 0, width: 14, aggro: 3, noRout: false, formation: 'column', colW: 5 },
      dress([{ type: 'busho', n: 1, o: { name: '柴田勝家', invuln: true, horse: true, flag: 'kari' } },
        { type: 'samurai', n: 1, o: { name: '不破光治', horse: true } }, { type: 'samurai', n: 1, o: { name: '佐々成政', horse: true, flag: 'shuro' } },
        { type: 'samurai', n: 1, o: { name: '金森長近', horse: true } }, { type: 'samurai', n: 1, o: { name: '原彦二郎', horse: true } }, { type: 'ashigaru', n: 17 }, { type: 'gun', n: 4 }], ODA));
    // 11/17 K358 写真：始まりの柴田の手が二列の細い縦列で、雨の闇に溶けて「旗の下に誰もいない」に見えた。退く前は五列の太い塊（退く段で二列へ戻す）。
    F.shibaU = F.shiba.units[0];
    if (TD_CROSS_KEEP) { F.shiba.noMemCut = true; F.shiba.noSleepFar = true; }
    yield 1; shelterGeneral(F.shiba, F.shibaU);
    F.others = [
      (yield* allyGroup.k(rt, { fixed: true, name: '丹羽長秀の手', anchor: NIWA_C, facing: 0, width: 12, aggro: 3, noRout: false, formation: 'column', colW: 5 }, dress([{ type: 'samurai', n: 1, o: { name: '丹羽長秀', invuln: true, horse: true, flag: 'sujikai' } }, { type: 'samurai', n: 1, o: { name: '氏家直昌' } }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 3 }], ODA))),
      (yield* allyGroup.k(rt, { fixed: true, name: '前田利家の手', anchor: MAEDA_C, facing: 0, width: 12, aggro: 3, noRout: false, formation: 'column', colW: 5 }, dress([{ type: 'busho', n: 1, o: { name: '前田利家', invuln: true, horse: true } }, { type: 'ashigaru', n: 11 }, { type: 'gun', n: 3 }], { flag: 'maeda' }))),
    ];
    if (TD_CROSS_KEEP) for (const g of F.others) { g.noMemCut = true; g.noSleepFar = true; }
    yield 1; for (const g of F.others) shelterGeneral(g, g.units[0]);
    for (const g of [F.shiba, ...F.others]) { g.defMult = 1; g.dmgMult = 1; }
    // 天正五年の柴田勢にも鉄砲足軽はいる（kaito の表で一割五分）。ただし雨で増水した夜は火縄が湿って撃てない。
    // 筒は担いで退き、追手には腰の刀で応じる（雨中の射撃は殿の弓組だけ。歴史の説明と同じ）。
    for (const g of [F.shiba, ...F.others]) g.fire = false;
    // 殿だけは二十人を保つ。敗走の連鎖を防ぎ、白兵の傷を軽くする。討死は残る。
    F.rear = yield* allyGroup.k(rt, { fixed: true, fullStrength: true, noRout: true, defMult: 1.2, name: '柴田の殿', anchor: { x: 0, z: -52 }, facing: Math.PI, width: 14, aggro: 6, seekRange: 16, formation: 'yari', yariRanks: 3 },
      // 公記巻十の稲葉伊予・伊賀伊賀守を、既存の侍と同数で置き換える。
      // 殿・弓組への配置は創作。個人の旗・馬印は補わず、斬り合う人数と兵種を保つ。
      // 12/12 クラウド 手取川の持ち主（天王寺の関所 ✕＝指物無し 6・ikusa_rules 九「全ての兵が家の指物」・K483）：個人の旗は補わないが、
      //   flag: null で家の指物（織田）まで外していた侍七人（不破・原・氏家・斎藤・稲葉・安藤・先に退く組と北の後衛の侍）に家の指物を戻す（形・色は替えない）
      dress([{ type: 'samurai', n: 1, o: { name: '斎藤利治', horse: true } }, { type: 'samurai', n: 1, o: { name: '稲葉良通', horse: true } }, { type: 'ashigaru', n: 18 }], ODA));
    yield 1; F.rgun = yield* allyGroup.k(rt, { fixed: true, name: '柴田の弓組', anchor: { x: RG.x, z: RG.z + 7 }, facing: Math.PI, width: 6, aggro: 4, formation: 'line' },
      dress([{ type: 'samurai', n: 1, o: { name: '安藤守就', horse: true } }, { type: 'bow', n: 6 }], ODA));
    F.crossGroups = [F.shiba, ...F.others];
    // 1/02 06:40 UTC クラウド 手取川の一時間の持ち主（POSLOG 0629：『前田利家の手』が序の一コマ目に 14→3 人・199秒まで三人のまま渡った）：
    //   根＝序の上限の間引き（proCap → tedoMemCap）が、本人の百m 外で hold の組を遠い順に三人まで削り、削った分の戻し（tdRefill）は
    //   path の組を本人の百三十m 内でも画面に映る間は戻さないので、列は将と旗本二人のまま渡り口を歩いた（将が一人で歩くように見えた）。
    //   一か所＝この三つの手は八〜三十六秒に本人の前で渡る筋書きの組なので、間引き（tedoMemCap）と共通の眠らせ（sleepFarFor）から外す（兵の数の上限は同じ・他の組から削る・?k0102tdnc=0 で前）
    if (TD_CROSS_KEEP) for (const g of F.crossGroups) { g.noMemCut = true; g.noSleepFar = true; }   // 作った所でも付ける（下の二か所）
    // 将と左右の旗本は、浅瀬の幅の中を歩く。流れも傷も歩兵と同じまま。
    for (const g of F.crossGroups) {
      yield 1; const lord = g.units.find((u) => u.name && u.invuln);
      if (!lord) continue;
      lord.fordEscort = { active: false, at: { x: 2, z: SOUTH.z }, lord: null, side: 0 };
      let side = -1;
      const mid = g.units.indexOf(lord);
      for (const i of [mid - 1, mid + 1]) {
        const u = g.units[i];
        if (!u || u.name) continue;
        u.fordEscort = { active: false, at: { x: 2, z: SOUTH.z }, lord, side };
        side += 2;
      }
    }
    yield 1; F.crossInitial = F.crossGroups.reduce((n, g) => n + g.count, 0) + F.rear.count + F.rgun.count;
  }),
  retreat(rt) {
    const W = rt.world, F = rt.flags;
    F.earlyRetreat = allyGroup(rt, { fixed: false, name: '先に退く足軽', anchor: { x: -18, z: -22 }, facing: 0, width: 6, aggro: 0, noRout: true, formation: 'column', colW: 3 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }], ODA));
    {
      const g = F.earlyRetreat;
      g.fire = false; g.retreatOnly = true; g.seekRange = 0;
      g.order = 'path'; g.path = [[-8, -22], [2, -20], [2, 6], [2, SOUTH.z], [SOUTH.x - 18, SOUTH.z + 22], [-24, 92]];   // 11/6：川幅 30 に合わせ、岸を歩いてから浅瀬へ
      g.pathIdx = 0; g.speed = 1; g.formation = 'column'; g.colW = 3;
      g.onArrive = (q) => { q.order = 'hold'; };
    }
    // 11/11 クラウドす：指示書 5:30「最初の崩れ」。古い流れ筋の北に、退く列の後ろを守る後衛の一手を置く。
    // 追手の先手がまずここへ当たり、少し持って崩れ、逃げる兵が殿の火の脇を渡り口へ走る（rearguard の koeiBreak）。
    // 殿の数・渡る数の勘定には入れない。出番を待つ闇の追手（noTarget）には斬り掛からない。
    F.koei = allyGroup(rt, { fixed: true, name: '北の後衛', anchor: { x: -16, z: -76 }, facing: Math.PI, width: 10, aggro: 4, seekRange: 10, noRout: true, formation: 'yari', yariRanks: 2 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }], ODA));
    F.koei.fire = false;
  },
  hosts(rt) {
    const W = rt.world, F = rt.flags;
    const hosts = rosterBuild(rt, SH.flip ? JIN.map((p) => ({ ...p, team: 1 - p.team })) : JIN), ho = hosts[SH.oda], hu = hosts[SH.ue];
    F.main = [ho.inaba, ho.sassa];
    F.host = [hu.second, hu.left];
    F.host2 = [hu.front, hu.right];
    for (const m of [...F.main, ...F.host, ...F.host2]) m.army.noWake = false;
    // 先手の背後を左右の槍の大軍で埋める。本物への置き換えは既存の備えだけで行う。
    F.pursuitBackdrop = [-1, 1].map((side) => W.addDistantArmy({
      x: side * 44, z: -112, facing: 0, team: SH.ue, flag: 'uesugi', armor: 0x2a2a2a,
      count: 240, w: 38, d: 30, kind: 'spear', host: false, seed: 15777 + side,
    }));
    // 11/4：先手の後ろに本当にいる上杉勢なので、寄れば本物の兵に替える（AA・AF：近づくと消える軍勢にしない）
    for (const m of F.pursuitBackdrop) m.army.noWake = false;
  },
  *camps(rt) {
    const W = rt.world, F = rt.flags;
    const campStart = rt.scene.children.length;
    yield 1; F.honjin = yield* campK(rt, { x: 34, z: 104, facing: Math.PI, team: SH.oda, faction: 'oda', mon: 'takigawa', noUma: true, tate: false, general: { name: '滝川一益' }, guard: 8, reserve: 0, runTo: { x: SOUTH.x, z: SOUTH.z + 10 } });
    yield 1; F.ehon = yield* campK(rt, { x: EHON.x, z: EHON.z, facing: 0, team: SH.ue, faction: 'uesugi', mon: 'uesugi', noUma: true, tate: false, armor: 0x2a2a2a, guard: 8, reserve: 0, runTo: { x: 0, z: -150 } });
    yield 1; F.ehon.guard.name = '上杉謙信の旗本';
    // 11/15 bot（クラウドせ）：滝川の座の組（供回りを足すと九人）が150秒ごろ「敵が来た」で attack になり、届かない敵を指して幕の前 (27〜41,99) を行き来し重なった（★★）。座は持ち場のまま。
    { const hg = F.honjin.general?.group; if (hg) { hg.stay = true; hg.order = 'hold'; } }
    // 11/6 kaito 十二4：謙信は馬上で、自ら先頭に立って追い討ちに来る（陣幕の床几に座らせない）。
    //   馬廻の騎馬を連れ、陣幕の前で待つ。討てない（伝わる討死は無い）。謙信が先頭で川岸まで追ったかは軍記と伝承の筋で、書状写は追い討ちを伝えるだけ。
    // 11/6 BT：陣幕（北東の奥）から駆けて来るのでは殿の火へ着くまで二分かかった。上杉の先手のすぐ後ろ（闇の中）で待たせる。
    yield 1; F.kenshinG = yield* enemyGroup.k(rt, { fixed: true, faction: 'uesugi', name: '上杉謙信の馬廻', anchor: { x: 20, z: -100 }, facing: 0, order: 'hold',
      aggro: 4, seekRange: 0, width: 8, formation: 'line', morale: 100, noRout: true },
    dress([{ type: 'busho', n: 1, o: { name: '上杉謙信', invuln: true, horse: true } }, uS(10, { horse: true })], UESUGI));
    yield 1; F.kenshinG.noHunt = true; F.kenshinG.defMult = 1.6;
    // 11/10 指示書：謙信と馬廻は初めから斬り合わない（追撃を差し向けて見ているだけ）。闇の奥の持ち場から、本人を追って来ない。
    F.kenshinG.aggro = 0; F.kenshinG.seekRange = 0; F.kenshinG.noWake = true;
    // 11/18 クラウド 手取川の持ち主：共通の総掛かり（all_out）が16秒で謙信の馬廻を「かかれ」に替え、見張りの場（KENSHIN_WATCH）へ戻す留め（kenClamp）と
    //   取り合って、謙信が闇の持ち場を離れ浅瀬（-17,-15）まで出入りしていた。持ち場を守る隊にして、総掛かりと大軍の寄せに入れない。
    F.kenshinG.guard = true; F.kenshinG.noFrontline = true;
    // 1/02 立身の係：勝った側の謙信と馬廻が、続きの段の始まり（敵は皆逃げの下知・tokugawa_more.js）で岸から走り去り、締めの「敵は退いた。兵をまとめよ」が誰も居ない岸から流れていた。岸に残す（?k0102kn=0 で前）
    if (!/[?&]k0102kn=0(&|$)/.test(globalThis.location?.search || '')) F.kenshinG.keepOnWin = true;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const v of F.kenshinG.units) v.noTarget = true;
    F.ehon.general = F.kenshinG.units.find((u) => u.name === '上杉謙信') || null;
    if (F.ehon.general) F.kenshinG.leader = F.ehon.general;
    riverCampShelters(rt, [F.ehon], rt.scene.children.slice(campStart));   // 南岸（滝川）に陣屋を建てない（critic60）
  },
  guards(rt) {
    const W = rt.world, F = rt.flags;
    // 幕の口でなく敵の側を守る。雨中の旗本は槍と侍を主にする。
    for (const c of [F.honjin, F.ehon]) {
      const g = c.guard;
      g.formation = 'yari'; g.yariRanks = 3; g.aggro = 6; g.seekRange = 18;
      g.order = 'move'; g.dest = { x: c.pos.x, z: c.pos.z + (g.team === SH.ue ? 12 : -12) };
      // 11/13 bot：滝川の旗本は幕の後ろ（南）に生まれ、北の持ち場へ真っすぐ行くと幕に突き当たり、十五人が一点に重なって止まった。幕の東の脇を回る。
      if (g.team === SH.oda) { g.order = 'path'; g.path = [[c.pos.x + 14, g.anchor.z], [c.pos.x + 14, g.dest.z], [g.dest.x, g.dest.z]]; g.pathIdx = 0; }
      g.onArrive = (q) => { q.order = 'hold'; };
    }
    F.reserves = [
      W.addDistantArmy({ x: 34, z: 134, facing: Math.PI, team: SH.oda, flag: 'takigawa', count: 120, w: 34, d: 24, kind: 'spear', host: false }),
      W.addDistantArmy({ ...uw(100, -206), facing: 0, team: SH.ue, flag: 'uesugi', count: 180, w: 36, d: 28, kind: 'spear', host: false }),
    ];
    for (const m of F.reserves) m.army.noWake = false;
  },
  pursuit: kStep(function* (rt) {
    const W = rt.world, F = rt.flags;
    F.northSteps = tedoA(); F.southSteps = tedoB();
    if (!rt.G.lord) F.northSteps.splice(1, 0, kenshinStep({ tedoHold, RG, RR }));   // 先手の後、後続の前に謙信の旗本（tedorigawa/kenshin.js）
    yield* preparePursuitK(rt, F.northSteps, 0); yield* preparePursuitK(rt, F.southSteps, 1);
    F.uesugiBushou = placeUesugiBushou(rt, { dress, UESUGI });   // docs/generals_oda_1108 の必須の将（tedorigawa/bushou.js）
  }),
  fordFoe(rt) {
    const W = rt.world, F = rt.flags;
    F.fordFoe = enemyGroup(rt, { fixed: true, faction: 'uesugi', name: '上杉の物見の先手', anchor: { x: -14, z: -98 }, facing: 0,
      order: 'hold', width: 11, formation: 'yari', aggro: 10, seekRange: 14, morale: 100, noRout: true, fleeDir: { x: -1, z: -1 } },
    dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }], UESUGI));
    // 開戦25秒の乱戦（10/30 夜）：殿の列の背（持ち場の前五〜十歩）へ寄せ、殿と組み合わせる。二十八秒まで討たれにくく、先に退く足軽を追って離れない（兵の数は同じ）
    F.fordFoe.defMult = 2.2; rt.after(28, () => { if (F.fordFoe) F.fordFoe.defMult = 1; });
  },
  hideyoshi(rt) {
    const W = rt.world, F = rt.flags;
    F.hideyoshiG = allyGroup(rt, { fixed: true, noHunt: true, name: '羽柴秀吉の手', anchor: { x: 16, z: -64 }, facing: Math.PI, width: 4, aggro: 0, noRout: true, formation: 'column', colW: 2 },
      // 11/4：将一人に足軽四人ではなく、旗本と足軽の手勢で去る（AQ3）
      dress([{ type: 'busho', n: 1, o: { name: '羽柴秀吉', invuln: true, horse: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 11 }], ODA));
  },
};

export function* tedoField(rt) {
  const T = TEDO_FIELD;
  T.water(rt); T.look1(rt);
  yield;
  T.look2(rt);
  yield* T.look3(rt);
  T.scenery(rt); T.yard(rt);
}
export const TEDO_WORLD = tedorigawa.world;
export const TEDO_TIMESLIP = tedorigawa.timeslip;
// 行き先を置く物差し（手で数を写さない）。−z が北の岸（上杉の寄せる側）、+z が南の岸（織田の退く先）
export const TEDO_AT = { ford: FORD, south: SOUTH, river: RIVER, ehon: EHON, rearguard: RG, push: PUSH };

export { tedorigawa };

// 10/31 点付け：開戦25秒の本人の位置と向きは流すたびに変わり、決まった所へ置いた乱戦と大軍が画面から外れた。
// 置き場を決め打ちにせず、本人の見る先（カメラから本人への向き）の前 8〜25m へ敵味方の組を寄せて斬り合わせ、
// その奥 30〜60m に旗の林立する敵の大軍（軽い作り）を置く。本物の兵は足さない。
// o：{ until（組を寄せる秒）, defMult, release(rt)（寄せ終えた後の後始末）, hostUntil, host（addDistantArmy の設定）, hostOk(x, z), meleeOk(x, z), meleeR, foes(rt), allies(rt) }
function frontRig(rt, dt, o) {
  const F = rt.flags, P = rt.player.u, cam = rt.camera, W = rt.world;
  if (!P?.alive || !cam || rt.over) return;
  const R = F.frontRig || (F.frontRig = { t: 0 });
  if ((R.t -= dt) > 0) return;
  R.t = 0.5;
  let fx = P.pos.x - cam.position.x, fz = P.pos.z - cam.position.z;
  const fl = Math.hypot(fx, fz);
  if (fl < 0.5) return;
  fx /= fl; fz /= fl;
  if (o.host && rt.t < (o.hostUntil || 120)) {
    // カメラは斬り合いの中で大きく振れる。大軍は本人の周り四方（90度おき）に置き、本人の歩みに付いて歩かせる
    //   （どちらを向いても、どれか一つが画面の奥に入る。向きが変わるたびに大軍を滑らせない）。
    if (!R.hosts) { R.base = Math.atan2(fx, fz); R.hosts = []; R.aims = []; R.px = R.pz = 1e9; }
    if (Math.hypot(P.pos.x - R.px, P.pos.z - R.pz) > 8) {
      R.px = P.pos.x; R.pz = P.pos.z;
      for (let k = 0; k < 4; k++) {
        const a = R.base + k * Math.PI / 2, s = rigSpot(W, P.pos, Math.sin(a), Math.cos(a), o.hostR || [46, 40, 52, 36, 58, 32], o.hostOk, false);
        if (s) R.aims[k] = { x: s.x, z: s.z, facing: Math.atan2(-s.fx, -s.fz) };
      }
    }
    for (let k = 0; k < 4; k++) {
      const at = R.aims[k];
      if (!at || R.hosts[k]) continue;
      const h = R.hosts[k] = W.addDistantArmy({ kind: 'spear', flagRate: .6, detailMiddle: 76, count: 130, w: 44, d: 14, ...o.host, seed: (o.host.seed || 1) + k, x: at.x, z: at.z, facing: at.facing, host: false });
      if (h?.army) {
        h.army.noWake = true;
        // 軽い兵は本人から六十歩の内を描かない。本人の周りの大軍だけ、その輪を狭める（近い所は本物の組が埋める）。
        if (h.army.U) h.army.U.uRealNear = { value: 24 };
        h.follow(() => (rt.t < (o.hostUntil || 120) ? R.aims[k] : null), { gap: 0, speed: 4 });
      }
    }
  }
  if (!o.foes) return;
  if (rt.t > (o.until || 45)) {
    // 寄せる間だけ崩れず討たれにくくした組を、元へ戻す（一度だけ）
    if (R.kept) { for (const [g, k] of R.kept) { g.noRout = k.noRout; g.defMult = Math.min(k.defMult ?? 1, g.defMult ?? 1); g.aggro = k.aggro; g.seekRange = k.seekRange; g.retreatOnly = k.retreatOnly; } R.kept = null; if (o.release) o.release(rt); }
    return;
  }
  const ok = (g) => g && g.count && !g.routed;
  const foes = o.foes(rt).filter(ok), allies = (o.allies ? o.allies(rt) : []).filter(ok);
  let M = null;
  R.kept = R.kept || new Map();
  for (const g of [...foes, ...allies]) {
    // 25秒の画面まで斬り合いが続くよう、寄せる間は崩れず討たれにくく（兵の数は変えない）
    if (!R.kept.has(g)) {
      R.kept.set(g, { noRout: g.noRout, defMult: g.defMult, aggro: g.aggro, seekRange: g.seekRange, retreatOnly: g.retreatOnly });
      g.noRout = true; g.defMult = Math.max(g.defMult || 1, o.defMult || 2.4); g.aggro = Math.max(g.aggro || 0, 10); g.seekRange = Math.max(g.seekRange || 0, 14); g.retreatOnly = false;
    }
    const c = g.center(), dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz);
    let eng = false;
    for (const u of g.units) {
      const t = u.target;
      if (u.alive && t?.alive && t.pos && t.team !== u.team && !t.isStruct && Math.abs(t.pos.x - u.pos.x) + Math.abs(t.pos.z - u.pos.z) < 6) { eng = true; break; }
    }
    const seen = d > (o.seenR?.[0] ?? 6) && d < (o.seenR?.[1] ?? 26) && dx * fx + dz * fz > d * 0.82;
    if (g._rig) {
      // 着いた・斬り合いになった：その場で打ち合う
      if (eng && seen || !g.dest || Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 4) {
        g._rig = false; g.order = 'attack'; g.march = false; g.signalSerial = (g.signalSerial || 0) + 1;
        for (const u of g.units) if (u.alive) u.aiT = 0;
        continue;
      }
    } else if (seen || (g._rigAt || 0) > rt.t) continue;   // 見えない所で斬り合う組も、四秒おきに見る先へ寄せ直す
    M = M || rigSpot(W, P.pos, fx, fz, o.meleeR || [14, 12, 17, 10, 20], o.meleeOk, true);
    if (!M) return;
    const k = foes.includes(g) ? 2 : -2, x = M.x + M.fx * k, z = M.z + M.fz * k;
    if (g._rig && g.dest && Math.hypot(g.dest.x - x, g.dest.z - z) < 5) continue;
    g.order = 'move'; g.dest = { x, z }; g.march = false; g.path = null; g.onArrive = null; g.focus = null;
    if (g.anchor) { g.anchor.x = x; g.anchor.z = z; }
    g._rig = true; g._rigAt = rt.t + 4; g.signalSerial = (g.signalSerial || 0) + 1;
    for (const u of g.units) if (u.alive) u.aiT = 0;
  }
}
function rigSpot(W, p, fx, fz, rs, ok, walk) {
  for (const r of rs) for (const turn of [0, .2, -.2, .4, -.4, .6, -.6]) {
    const c = Math.cos(turn), s = Math.sin(turn), ax = fx * c + fz * s, az = -fx * s + fz * c;
    const x = p.x + ax * r, z = p.z + az * r, y = W.heightAt(x, z);
    if (Math.abs(y - p.y) > (walk ? 4 : 12) || W.inWaterAt?.(x, z) || ok && !ok(x, z)) continue;
    if (walk && W.walkable && !W.walkable(x, z, y)) continue;
    return { x, z, fx: ax, fz: az };
  }
  return null;
}

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2 } from "./oda_more2.js";
odaMore2(tedorigawa, 'tedorigawa', (rt) => { const F = rt.flags; return !F.ending && rt.player.u.alive && rt.player.u.hp > 0 && !rt.result?.down && !F.failedHold; });

// 12/16 大合戦の押し寄せ（kaito「数人殺しただけなのになんで引くの　プレイヤーは大合戦を楽しみたい」・oogassen.js・docs/status/big_battle_1216.md・?oog=0 で前）
bigPushOn(tedorigawa, { when: byMission(/北岸の篝火で謙信の追手/), title: '大合戦', sub: '退く織田の殿へ、上杉の本隊が押し寄せる',
  // K1985（12/30 史実の紙 docs/specs/shijitsu/tedorigawa.md 6章）：直江景綱は戦の前に没、斎藤朝信は末森の守り（謙信の書状）、柿崎景家は没年に説が割れる＝当夜の名は分からない。
  //   名を言い切らず「上杉の先手」などに替える（字だけ・重さは同じ）。?sj1985=0 で前の名
  names: (typeof location !== 'undefined' && /[?&]sj1985=0(&|$)/.test(location.search))
    ? ['柿崎景家の手', '斎藤朝信の手', '本庄繁長の手', '直江景綱の手', '上杉の騎馬', '甘粕景持の手', '上杉謙信の旗本', '上杉の後の手']
    : ['上杉の先手', '上杉の二の手', '本庄繁長の手', '上杉の脇備え', '上杉の騎馬', '甘粕景持の手', '上杉謙信の旗本', '上杉の後の手'],
  say: [['組頭', '上杉の本隊じゃ！　川へ追い込まれる前に止めよ！', 3.2]] });

// 12/19 22:40 UTC クラウド手取川の持ち主（act bot --mobile 描かず 1937 POSLOG：続きの段で南岸の退き道 (6,81) にいた本人が、北の向こう岸に湧いた『上杉の先手』を追って
//   浅瀬を北へ渡り返し、松林・退き口の二段も北岸 (74,−22) で戦って 761秒に倒れた＝退く織田が川を渡り戻る）：続きの段の出所が本人との間に深い水（0.3m 超）を挟む時は、
//   本人との間を二m 置きに見て深い水も歩けない所も挟まない同じ岸を選び直す（見えない所を先に。どこも無ければ前の出所）。共通の oda_more2.js に書くと重さの帳が九戦を測るので、
//   田野と同じく手取川の fromAt の外から包む（20:05 の枝 claude/tedo-holdsouth-1219 の oda_more2.js の四行をここへ移した・?k1219tdbk=0 で前）
import { MORE2 as TD_MORE2 } from './oda_more2.js';
import { seenSpot as tdSeenSpot } from './spawn_sight.js';
import { kStep, kCall } from './setup_steps.js';
import { campK } from './b_mid.js';
import { timeslipFieldK } from './timeslip_field.js';
const TD_SAMEBANK = !/[?&]k1219tdbk=0(&|$)/.test(globalThis.location?.search || '');
// 12/20 01:10 UTC クラウド手取川の持ち主（act bot --mobile 描かず 0042 POSLOG：続きの段『浅瀬を越えて来る上杉の先手』の出所が北の奥 (-81,-181) に立ち、
//   南の退き口 (4,89) の本人との間の線が西の浅い所（深さ 0.3 の内）を通るので上の『深い水を挟まない』を抜け、本人は浅瀬を北へ渡り返して
//   松林・退き口の二段も北岸 (-99,-81) で戦い、退き口の旗 (4,96) の北百四十歩で戦が終わった）：川の芯（RIVER）から十五歩より外の岸どうしで、
//   本人と出所が向こう岸どうしなら選び直す（?k1220tdbk2=0 で前）
const TD_SAMEBANK2 = !/[?&]k1220tdbk2=0(&|$)/.test(globalThis.location?.search || '');
function tdRiverZ(x) { for (let i = 1; i < RIVER.length; i++) { const [x0, z0] = RIVER[i - 1], [x1, z1] = RIVER[i]; if (x <= x1 || i === RIVER.length - 1) { const t = Math.max(0, Math.min(1, (x - x0) / (x1 - x0))); return z0 + (z1 - z0) * t; } } return 0; }
function tdBank(p) { const dz = p.z - tdRiverZ(p.x); return dz > 15 ? 1 : dz < -15 ? -1 : 0; }
function tdClearWay(W, P, q) {   // 本人と出所の間を二m 置きに：歩けない所・深い水を挟まない
  if (TD_SAMEBANK2) { const a = tdBank(P), b = tdBank(q); if (a && a !== b) return false; }
  const n = Math.max(2, Math.ceil(Math.hypot(q.x - P.x, q.z - P.z) / 2));
  for (let i = 1; i < n; i++) { const x = P.x + (q.x - P.x) * i / n, z = P.z + (q.z - P.z) * i / n;
    if (W.walkable?.(x, z) === false || (W.waterDepthAt?.(x, z) || 0) > 0.3) return false; }
  return true;
}
// 12/24 18:25 UTC クラウド 手取川の持ち主（act bot --mobile 描かず 1758：835秒、続きの最後の段『退き口を追う上杉の最後の組を討ち払え』が百秒の刻限で〔失〕＝
//   十四分戦った後の最後の一段で戦が負けになる。五本に一本）：最後の段だけ、刻が来たら残りの上杉は川の北へ退いて済み（timeoutWin・上田・木津川口と同じ）。
//   史実でも謙信は手取川から先を深追いせず退いた。刻限・数・強さは同じで、刻の内に六割を崩せば前のとおり早く済む（?k1224tdlw=0 で前）
const TD_LASTWIN = !/[?&]k1224tdlw=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 00:40 UTC クラウド 手取川の持ち主（act bot --mobile 0014：続きの一段目『浅瀬を越えて来る上杉の先手を河原で止めよ』で、出所が見えない五十歩先に立ち、
//   本人は河原 (-42,20) で四十秒振り続けても相手が寄らず、この段で討0 のまま K780『持ち場の務めを果たせず』で〔失〕＝五本に一本）：小牧・一宮と同じく、
//   鉄砲の無い続きの段（河原の先手・退き口の最後の組）の初めの組は本人へ寄せる（hunt）。段の数・敵の数・強さ・刻限は同じ。松林の鉄砲組は寄せない（撃ち続けるので）。?k1225tdhn=0 で前
if (!/[?&]k1225tdhn=0(&|$)/.test(globalThis.location?.search || '') && TD_MORE2?.tedorigawa?.rows) {
  for (const r of TD_MORE2.tedorigawa.rows) { const f = r.fight?.foes?.[0]; if (f && !f.hunt && !(f.list || []).some((e) => e.type === 'gun' || e.type === 'bow')) f.hunt = true; }
}
// 12/26 08:50 UTC クラウド 手取川の一時間の持ち主（K1497 易しすぎ・07:10 の【未】『浅瀬を越えて来る上杉の先手』が五秒・『松林の鉄砲組』が二十三秒で済む回）：
//   続きの段の初めの組は出所が画面に見えると立てるのを待つ（b_depth.js holdInView→C.pend）。その間は場の組が0 なので、後の寄せの whenClear
//   （先の組が皆崩れたら刻を待たず出す）が段の始めに即座に掛かり、二つの寄せが一度に出て「まだ来る寄せ」が無くなり、十三分過ぎの一人で済む決め（k1489_task.js）で
//   一太刀で段が済んでいた。手取川の続きの段は、先の組が立つのを待つ間（C.pend）だけ whenClear で出さない（clearNoPend・b_depth.js）。whenClear を丸ごと外すと
//   寄せが重なって重さの帳 gate で95% が +30〜50%（12/26 09:58）だったので、外さずに待つ間だけ止める。
//   敵の数・強さ・刻限・兵の出し入れは同じ。?k1226tdwc=0 で前
if (!/[?&]k1226tdwc=0(&|$)/.test(globalThis.location?.search || '') && TD_MORE2?.tedorigawa?.rows) {
  for (const r of TD_MORE2.tedorigawa.rows) for (const w of r.fight?.later || []) if (w.whenClear) w.clearNoPend = true;
}
if (TD_LASTWIN && TD_MORE2?.tedorigawa?.rows) { const fr = TD_MORE2.tedorigawa.rows.filter((r) => r.fight); if (fr.length) fr[fr.length - 1].fight.timeoutWin = true; }
if (TD_SAMEBANK && TD_MORE2?.tedorigawa?.fromAt) { const f0 = TD_MORE2.tedorigawa.fromAt;
  TD_MORE2.tedorigawa.fromAt = (rt, P, d) => { const q0 = f0(rt, P, d), W = rt.world, A = rt.army;
    const Q = rt.player?.u?.alive ? rt.player.u.pos : P;
    if (!W || !q0 || tdClearWay(W, Q, q0)) return q0;
    for (const unseen of [true, false]) for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.6, -2.6, Math.PI])
      for (const r of (unseen ? [52, 44, 58, 36] : [36, 44, 28, 52, 58])) {
        const q = { x: Q.x + Math.sin(d + da) * r, z: Q.z + Math.cos(d + da) * r };
        if (W.walkable?.(q.x, q.z) === false || (W.waterDepthAt?.(q.x, q.z) || 0) > 0.3) continue;
        if (W.slopeTan && W.slopeTan(q.x, q.z) > 0.7) continue;
        if (A?.wallBetween && A.wallBetween(Q, -1, q)) continue;
        if (W.heightAt && Math.abs(W.heightAt(q.x, q.z) - W.heightAt(Q.x, Q.z)) > 5) continue;
        if (!tdClearWay(W, Q, q)) continue;
        if (unseen && tdSeenSpot(rt, q.x, q.z, 8)) continue;
        return q;
      }
    return q0; }; }
// 12/25 06:30 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 描かず 0616 三本のうち二本が続きの段で K780『持ち場の務めを果たせず』〔失〕：
//   一本目は一段目『河原の先手』で本人が段の場から五十m 外の河原 (-38〜-44,20) で百秒の内六十秒近く刃を振り続け、討1・場の秒0。二本目は二段目『松林の鉄砲組』で (-58〜-63,16) で同じ）：
//   続きの段の間、本人が上杉の兵の十二m 内で（止まらず・刃を振って）戦った秒を数え、場に居た秒と合わせて段の半分（十五秒以上）あれば務めたとする（岩村 12/12 の iwDpChase と同じ型）。
//   討ち取り・数・刻限は同じ。何もせず立つ本人・敵の居ない所で振るだけの本人は数えない（K780）。?k1225tdch=0 で前
const TD_CHASE = !/[?&]k1225tdch=0(&|$)/.test(globalThis.location?.search || '');
if (TD_CHASE) {
  const up1 = tedorigawa.update;
  tedorigawa.update = function (rt, dt) {
    const r = up1 ? up1.call(this, rt, dt) : undefined;
    const F = rt.flags, C = F.dp?.cur, s = C?.s, me = rt.player?.u;
    if (F.k652m !== 'on' || !C || !s || s.kind !== 'fight' || !me?.alive) return r;
    if (!s._tdChase) {
      s._tdChase = true;
      const prev = s.didMission;
      s.didMission = (r2, c) => !!prev?.(r2, c) || ((c.nearT || 0) + (c._tdChaseT || 0)) >= Math.max(15, (r2.t - c.t0) * 0.5);
    }
    const ip = rt._idleP;
    if (!(me.swing || !ip || rt.t - ip.t < 20)) return r;
    if (C.at && Math.hypot(me.pos.x - C.at.x, me.pos.z - C.at.z) < 44) return r;   // 場の内は共通の nearT が数える（二重に数えない）
    if ((F._tdChT = (F._tdChT || 0) - dt) > 0) { if (F._tdChNear) C._tdChaseT = (C._tdChaseT || 0) + dt; return r; }
    F._tdChT = 0.25;
    let near = false;
    for (const u of rt.army?.units || []) {
      if (!u.alive || u.gone || u.team === me.team || u === me) continue;
      const dx = u.pos.x - me.pos.x, dz = u.pos.z - me.pos.z;
      if (dx > -12 && dx < 12 && dz > -12 && dz < 12 && dx * dx + dz * dz < 144) { near = true; break; }
    }
    F._tdChNear = near;
    if (near) C._tdChaseT = (C._tdChaseT || 0) + dt;
    return r;
  };
}
// 12/25 07:55 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 描かず 0743：826秒〔失〕＝続きの二段目『松林で追う上杉の鉄砲組を討て』で、鉄砲組は寄せない（hunt 無し）ので
//   本人の見えない四十〜五十歩先に立って撃ち、本人は西の河原 (-48〜-58,17〜20) で百秒振り続け、組の二十五m 内にも上杉の十二m 内にも入らず K780『持ち場の務めを果たせず』）：
//   鉄砲・弓の居る続きの段で、出て二十五秒たっても本人が場にも組にも寄れていない（場の秒＋寄りの秒が五秒未満）時だけ、その段の組を本人へ寄せる（狙い＝本人・持ち場を二秒ごとに本人の所へ）。
//   退く織田を松林まで追う鉄砲組が、撃ちながら詰めて来る形。数・強さ・刻限は同じ。?k1225tdgf=0 で前
const TD_GUNFOLLOW = !/[?&]k1225tdgf=0(&|$)/.test(globalThis.location?.search || '');
const TD_HUNTKEEP2 = !/[?&]k1225tdhk=0(&|$)/.test(globalThis.location?.search || '');
const TD_GUNPIN = !/[?&]k1225tdgp=0(&|$)/.test(globalThis.location?.search || '');
const TD_HUNTWAKE = !/[?&]k1226tdhw=0(&|$)/.test(globalThis.location?.search || '');
const TD_HUNTMOVE = !/[?&]k1226tdhm=0(&|$)/.test(globalThis.location?.search || '');
const TD_PINALL = !/[?&]k1226tdpa=0(&|$)/.test(globalThis.location?.search || '');
if (TD_GUNFOLLOW) {
  const up2 = tedorigawa.update;
  tedorigawa.update = function (rt, dt) {
    const r = up2 ? up2.call(this, rt, dt) : undefined;
    const F = rt.flags, C = F.dp?.cur, s = C?.s, me = rt.player?.u;
    if (F.k652m !== 'on' || !C || !s || s.kind !== 'fight' || !me?.alive || !C.groups?.length) return r;
    if ((F._tdGfT = (F._tdGfT || 0) - dt) > 0) return r;
    F._tdGfT = 2;
    // 12/25 18:10 UTC クラウド 手取川の一時間の持ち主（act bot 1754・1800 の POSLOG：続きの段の寄せは hunt の印があっても、出た時から本人を狙っていない
    //   （共通の見回りのどこかで狙いが外れ、最後の組は百m 先の退き口の旗に立ったまま来ず本人は討0 で〔失〕）：鉄砲・弓の無い寄せの組で、
    //   攻めの下知のまま狙いの無い組は二秒ごとに本人を狙い直す（数・強さ・刻限は同じ・?k1225tdhk=0 で前）
    if (TD_HUNTKEEP2) for (const g of C.groups) if (g && g.count && !g.routed && !g.focus && g.order === 'attack' && !g.units?.some((u) => u.alive && (u.type === 'gun' || u.type === 'bow'))) g.focus = me;
    // 12/26 01:05 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 描かず 0044・0049 の POSLOG：最後の段『退き口を追う上杉の最後の組を討ち払え』の
    //   『上杉の追手』十人が、戦の始めに先に置かれた所（preFoes・本人の九十m 先・(−4,−5) の川の際）で hold のまま起きず狙い無し、本人は百秒寄れず
    //   刃を空振りして K780『持ち場の務めを果たせず』〔失〕＝四本に一本）：鉄砲・弓の無い寄せの組が段が出て三秒たっても hold（持ち場で待つ）のままなら、
    //   攻めの下知で本人を狙わせる（兵は足さず減らさず・出し入れは触らない・数・強さ・刻限は同じ・?k1226tdhw=0 で前）
    // 12/26 04:25 UTC クラウド 手取川の一時間の持ち主（act bot --mobile 描かず 0414-2 の POSLOG：最後の段の二番手『岸の上杉勢』六人が、本人の九十m 先 (-118,-43) に出て
    //   ord=move のまま (-28,-20) へ歩き続け本人へ来ず、本人は百秒で討1・場3秒で K780『持ち場の務めを果たせず』〔失〕＝六本に二本）：
    //   鉄砲・弓の無い寄せの組が move のまま六秒たったら、hold と同じく攻めの下知で本人を狙わせる（兵の数・出し入れは同じ・?k1226tdhm=0 で前）
    if (TD_HUNTWAKE && rt.t - C.t0 > 3) for (const g of C.groups) {
      if (!g || !g.count || g.routed || g.units?.some((u) => u.alive && (u.type === 'gun' || u.type === 'bow'))) continue;
      if (g.order === 'move' && TD_HUNTMOVE) { if (!g._tdMv0) g._tdMv0 = rt.t; if (rt.t - g._tdMv0 < 6) continue; g.keepMoveOrder = false; g.dest = null; g.onArrive = null; }
      else if (g.order !== 'hold') continue;
      g.order = 'attack'; g.focus = me; g.stay = false; g.fixed = false; g.ambush = false;
      g.aggro = Math.max(g.aggro || 0, 6); g.seekRange = Math.max(g.seekRange || 0, 30);
    }
    if (!C._tdGf) {
      if (rt.t - C.t0 < 25 || (C.nearT || 0) + (C._tdChaseT || 0) >= 5) return r;
      if (!C.groups.some((g) => g && g.count && !g.routed && g.units?.some((u) => u.alive && (u.type === 'gun' || u.type === 'bow')))) {
        // 12/26 06:40 UTC クラウド 手取川の一時間の持ち主（act bot 0604-2：戦が西の奥へ流れ、最後の段『退き口を追う上杉の最後の組』で本人の二十五歩内に上杉0 のまま八十秒＝K780〔失〕）：
        //   鉄砲・弓の無い続きの段でも、出て二十五秒たって場の秒＋寄りの秒が五秒未満なら、段のピンを本人に一番近い上杉の組の所へ移す
        //   （TD_GUNPIN と同じ型・組は動かさず兵の出し入れは触らない・描く兵の数は同じ・?k1226tdpa=0 で前）
        if (!TD_PINALL) return r;
        let best = null, bd = 1e9;
        for (const g of C.groups) {
          if (!g || !g.count || g.routed) continue;
          const c = g.center(), d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
          if (d < bd) { bd = d; best = c; }
        }
        if (best) { C.at = { x: best.x, z: best.z }; C.goal = C.at; }
        return r;
      }
      C._tdGf = true;
    }
    if (TD_GUNPIN) {
      // 12/25 13:40 UTC 同（枝 claude/tedo-gunf-1225 の gate ✕ 二度＝組を本人へ寄せると描く兵が増えて一コマ +13%）：組は動かさず、段の場（K780 の四十四m・ピン）を
      //   本人に一番近い鉄砲・弓の組の所へ移す（本人が歩いて行く。描く兵の数は変わらない）。?k1225tdgp=0 で前（組を寄せる）
      let best = null, bd = 1e9;
      for (const g of C.groups) {
        if (!g || !g.count || g.routed || !g.units?.some((u) => u.alive && (u.type === 'gun' || u.type === 'bow'))) continue;
        const c = g.center(), d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
        if (d < bd) { bd = d; best = c; }
      }
      if (best) { C.at = { x: best.x, z: best.z }; C.goal = C.at; }
      return r;
    }
    for (const g of C.groups) {
      if (!g || !g.count || g.routed) continue;
      g.focus = me; g.stay = false; g.order = 'attack';
      g.anchor = { x: me.pos.x, z: me.pos.z };
    }
    return r;
  };
}
// 12/26 08:55 UTC クラウド 手取川の一時間の持ち主（K1497 kaito 12/25「チェックマークが頻繁に現れると簡単すぎて離脱される」・12/26 07:10 の【未】の続き）：
//   描かずの通し（k1489_flow bot 二本・objDone を数えた）で、一戦に達成の印〔済〕が十二回出ていた（北岸の三つの持ち場・南岸・退き道・退き口へ歩く・続きの三段・終わり）。
//   同じ場で続く持ち場の前半（北岸の先手・旗本）、続きの前の二段（河原の先手・松林の鉄砲組）、退き道の旗は
//   〔済〕の印と音を出さず、黙って次の札へ替える（段の中身・敵の数・刻限・進み方は同じ。印だけ）。残る印は渡り口の二つ・北岸の本隊・南岸・退き口へ歩く・最後の組・終わりの七つ（歩く段は右上の一行を切らさないため残す）。?k1226tdqw=0 で前
const TD_QUIET = !/[?&]k1226tdqw=0(&|$)/.test(globalThis.location?.search || '');
const TD_QUIET_TXT = ['謙信の先手を止めよ', '謙信の旗本を止めよ', '退き道の旗で北を向き', '浅瀬を越えて来る上杉の先手', '松林で追う上杉の鉄砲組'];
if (TD_QUIET) {
  const up3 = tedorigawa.update;
  tedorigawa.update = function (rt, dt) {
    if (!rt._tdQuiet && typeof rt.objDone === 'function') {
      rt._tdQuiet = true;
      const od = rt.objDone;
      rt.objDone = function (id, ...a) {
        const o = this.objectives?.find((x) => x.id === id);
        const tx = typeof o?.text === 'string' ? o.text : '';
        if (id === 'dp' && o && o.state !== 'done' && tx && TD_QUIET_TXT.some((k) => tx.includes(k)) && !tx.startsWith('手負い')) { this.objProgress?.(id, ''); return this.objRemove(id); }
        return od.call(this, id, ...a);
      };
    }
    return up3 ? up3.call(this, rt, dt) : undefined;
  };
}
