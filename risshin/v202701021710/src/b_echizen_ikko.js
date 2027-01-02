import { UX } from './unit_x.js';
import { instLod } from './inst_lod.js';
import { isTouch as IK_TOUCH } from './touch.js';
import { fujinRealN } from './fujin_layout.js';
import { rosterPlan } from './jinkei_roster.js';
import * as THREE from 'three';
import { flagMaterial, umaGeometry } from './units_flags.js';
import { NAMED_GEAR } from './named_gear.js';
import { ECHIZEN_IKKO_KACCHU } from './kacchu_data.js';
import { stoneTex, woodTex } from './nature.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sendOrder } from './denrei.js';
import { isEn, addEn } from './i18n.js';
// 12/26 クラウドし（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：遅れた味方・止まった小隊・迷った兵・逃げる一揆・筋に着かぬ兵を
//   本人から二十五〜六十m で、画面に映っていても場から下げていた→画面の枠の外か霧の奥の時だけ下げる（映っている者は残し、次の見回りで照らす）。?ikmiru=0 で前
const IKMIRU_OFF = typeof location !== 'undefined' && /[?&]ikmiru=0\b/.test(location.search);
const ikMieru = (rt, x, z, r = 1.5) => !IKMIRU_OFF && inFrameSpot(rt, x, z, r);
// K516 英語版：英語の時だけ大滝寺の字の表を読む（日本語の時は読まない）。戦の解説は足し終えた後の全文を英文に。クラウド 越前一向の持ち主 11/21
if (isEn()) import('./i18n_echizen_ikko.js').then((m) => { addEn(m.default); if (echizen_ikko.history) addEn([[echizen_ikko.history, m.HISTORY]]); }).catch(() => {});
// ======================================================================
// 山岳戦　越前一向一揆の山の寺（大滝寺）攻め（late6-1573-1575-spec 80-96。「夜討ち」は GAME_C、焼き討ちは史実）
// 天正三年（1575）八月。信長は大軍で越前へ攻め入り、一向一揆は山々の寺に拠って抗った。
// 大瀧神社の由緒は滝川一益による堂塔の焼失を伝える。夜・霧・局地の兵数と道は遊び用の補い。
// 信長公記巻八の府中龍門寺への夜襲とは別の戦。紙の里は景色で、攻める的にしない。
// 攻め方の作戦四つ（参道・谷の道・森の小道・火攻め）で結果が変わる（木ノ芽峠 b_kinome.js の F9 と同じ仕組み）。
// 比叡山（b_hiei_mtn.js）を手本に、使い回しで作った。
//
// 守る側の山（寄せ手を押し返す、もしもの型）は、同じ縄張り・同じ部品で、同じファイルの中の切り替えで
// 作る（window.__echizenMode==='defend'）。
// b_sunomata.js の「守る砦」と同じ組み合わせ）。lord.js・battles.js には攻め手の一戦だけを登録する。
// ======================================================================
import { kabukimon, hut, tawara, sakamogi, village, scaffold, kagaribi, campfire, palisade, ishigaki, makeKitBatch, finalizeKitBatch, kitFence, bobosaku, tateNarabi, jinmaku, nobori, solidCircle, SOLIDS } from './props.js';
import { S as SETTINGS } from './settings.js';
import { kura, monomidai, shoro } from './temple_parts.js';
import { ringBell } from './temple1571.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { allyGroup, enemyGroup, nm, unitPos, wallLine } from './bhelp.js';
import { sightPoint } from './battle_sight.js';
import { battleEvent, showGateBreak, EVENT_FIRE_START, EVENT_UNIT_BREAK, EVENT_RETREAT } from './battle_events.js';
import { distToPolyline } from './world.js';
import { buildCastlePlan, inPoly } from './castle_plan.js';
import { kido, goten } from './castle_parts.js';
import { reset as flReset, addDeck, groundAt } from './floors.js';
import { timeslipField } from './timeslip_field.js';
import { ishidoro } from './gap_scene.js';
import { nakaRoomAt } from './naka.js';
import { interiorWaypoint } from './interior_layouts.js';
import { makeSiegeZones, ZONE_STATE, zoneWord, siegeFighter } from './siege_zones.js';
import { makeMountainAmbush, makeMountainDefense, makeDefenseAI } from './siege_ai.js';
import { siegeStages } from './siege_stages.js';
import { WIND_STATE } from './world.js';
import { attachFireSpread } from './siege_fire.js';
import { nightAccuracyMult } from './siege_vis.js';
import { drawGroundAt, avoidCameraBodies } from './render_camera.js';
import { cloneRoomNearMaterial } from './player.js';
import { makeButai, butaiTick } from './butai.js';
import { tickTabas, tabaInteractTick, makeTabaAdvance } from './taketaba.js';
import * as IK_YAMA from './echizen_ikko/yamagari.js';
import { allyFollowTick, foeWakeHold } from './ally_follow.js';   // 12/11 kaito_play_1211 の30・31
const IK_YAMA_BACK = { x: 0, z: -165 };   // 山狩りの間の退き先（yamagari.js の麓の参道の集まり場と同じ）
import * as IK_OKU from './echizen_ikko/okunoin.js';
import { tick as hondoSweep, sweepGroup, leaveForMe } from './echizen_ikko/hondo_sweep.js';   // 本堂に動けない衆徒が残って止まらないように（二巡）
import * as IK_SANMON from './echizen_ikko/sanmon.js';
import * as IK_PRESS from './echizen_ikko/press.js';   // 寺の段で本人へ掛かる敵が八秒いない時、十六m 内の三人が向き直る（11/18 19:30）
import { MEM_BUDGET as IK_MEM, realCapOf } from './device_tier.js';   // 11/22 K564 記憶3GB の携帯（予算180）だけ、麓の槍の二組を薄く
import { ikkoMemCap } from './echizen_ikko/memcap.js';   // K564 記憶4GB 以下の携帯で本物の兵を予算（205）の内へ（11/22）
import * as IK_GEZAN from './echizen_ikko/gezan.js';   // 外堂の段で本人の前に相手が残らない時、縁の下から三人（11/18 15:20）
import { seenSpot, k830WaveSpot, inFrameSpot } from './spawn_sight.js';   // 12/25 逆寄せの出所を見えない所に（?k1225ikwp）
import {
  ECHIZEN_IKKO_PLAN, VILLAGE, GOKA_MURA, GATE_SOMON, GATE_SANMON, OKUYAMA,
  FOREST_POLY, FOREST2_POLY, SANDO, VALLEY_ROAD, FOREST_ROAD, OKU_ROAD, TEMPLE_ROADS, TEMPLE_RIMS,
} from './castles/echizen_ikko.js';

// kaito 10/31：寄せる敵は、ほかの者より本人を多く狙う。本人から三十歩内で打ちかかる組を本人へ向ける
//   （三歩半内の別の敵には先に応じる）。四十歩離れたら通常の相手探しへ戻す。
//   本人が深手の時と、門・櫓へ向けた組、指揮役を含む組は外す。共通の兵の考えは触らない。
// 11/18 03:20 UTC クラウド echizen_ikko 持ち主（act bot 0310：336秒 山門の段で「続け」を出した組の七人中五人が逃げたまま）：
//   越前（b_echizen.js squadMendMid・squadSteady）と同じ手。本人が組の四十m内で命四割より多い間は組を崩さない（傷・倒れは今のまま）。
//   動ける組が四分の一以下で八秒続いたら、後から登る味方から組に入れる（段ごとに二度まで・三十秒あけ）。逃げた名無しは名簿から外す。
function ikSquadSteady(rt, dt) {
  const F = rt.flags, P = rt.player?.u;
  if ((F._sqSteadyT = (F._sqSteadyT || 0) - dt) > 0 || !P) return;
  F._sqSteadyT = 1;
  // 11/19 00:55 UTC 持ち主（act bot 0048：573秒 締め（任務の済んだ後）で組4人のうち逃2・傷1のまま「突撃」★）：締めの間も組を崩さない
  const strong = P.alive && P.hp > (P.maxHp || 110) * 0.4;
  for (const g of rt.squadGroups || []) {
    // 11/19 08:00 UTC 持ち主（act bot 0737：284秒 山門の段で組の二人が敵から二百二十m 離れて逃げたまま「崩れ」★）：
    //   共通の立て直し（army_groups.js rallySquad）は得物を捨てた者を拾わない。越前（b_echizen.js squadRally）と同じく、
    //   本人が強く六十m 内で、組の十二m 内に敵がいない時が四秒続けば、脇差を抜かせて「ついて来い」に戻す
    if (g.routed) {
      const al = strong ? g.units.filter((u) => u.alive && !u.downed && !u.dying && !u.woundOut && !u.rearWound && !u.noTarget) : [];
      let ok = al.length > 0;
      if (ok) {
        let x = 0, z = 0;
        for (const u of al) { x += u.pos.x; z += u.pos.z; }
        x /= al.length; z /= al.length;
        ok = Math.hypot(x - P.pos.x, z - P.pos.z) < 60 && !rt.army.units.some((o) => o.alive && o.team !== g.team && !o.fleeing && !o.civ && !o.noTarget && Math.abs(o.pos.x - x) < 12 && Math.abs(o.pos.z - z) < 12);
      }
      g._ikRallyT = ok ? (g._ikRallyT || 0) + 1 : 0;
      if (g._ikRallyT < 4) continue;
      g._ikRallyT = 0; g.routed = false; g.rallied = true; g.morale = Math.max(g.morale || 0, 50); g.order = 'follow'; g.focus = null; g._routAt = undefined;
      g.anchor = { x: P.pos.x, z: P.pos.z };
      for (const u of al) {
        if (u.fleeing && (u.wpnKind === 'none' || !u.wpn || u.dropped)) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
        u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null; u.fright = 0; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.5;
        if (rt.squad && !rt.squad.includes(u)) rt.squad.push(u);
      }
      if (!F._ikRallySaid || rt.t - F._ikRallySaid > 30) { F._ikRallySaid = rt.t; rt.say('組の者', '面目ない。戻りました！', 2.6); }
      continue;
    }
    const c = g.center();
    // 07:50 持ち主（act bot 0728：244秒 登りの段で組が本人から四十m余り遅れ、敵から44m で七人とも崩れて「突撃」が空振り★）：登りで遅れる組も六十m まで崩さない。
    g.noRout = strong && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 60;
  }
  // 12/05 08:35 UTC クラウド 越前一向の持ち主（K582 台帳②：act bot 0809 323秒 奥の院「突撃」で組4人のうち逃3★・位置の記録 0812-1：
  //   初めの組（二十人）の名簿持ちの残り一人が 251秒に崩れ、本人の六十m 外で士気二分のまま終わりまで二百三十秒逃げ続けた。
  //   上の立て直しは六十m 内だけ・名簿持ちは名簿から外せない）：越前（b_echizen.js squadSteady）と同じく、逃げて八秒・十五m 内に敵のいない名簿持ちは
  //   遠さを問わず脇差を抜いて崩れていない本人の組へ移る（家来は主の元へ帰る）。兵の数は増やさない。
  const home = strong && !rt.lord && (rt.squadGroups || []).find((g) => !g.routed && g.units.some((q) => q.alive && !q.fleeing && !q.isPlayer));
  if (home && rt.squad) for (const u of rt.squad) {
    if (!u.alive || u.isPlayer || !u.roster || !u.fleeing || u.downed || u.dying || u.woundOut || u.rearWound || u.dragging || u.group === home) { if (u.alive) u._ikRosT = 0; continue; }
    if ((u._ikRosT = (u._ikRosT || 0) + 1) <= 8) continue;
    if (rt.army.units.some((o) => o.alive && o.team !== u.team && !o.fleeing && !o.civ && !o.noTarget && Math.abs(o.pos.x - u.pos.x) < 15 && Math.abs(o.pos.z - u.pos.z) < 15)) continue;
    if (u.wpnKind === 'none' || !u.wpn || u.dropped) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
    const og = u.group; if (og?.units) og.units = og.units.filter((q) => q !== u);
    u.group = home; home.units.push(u); home.initial = Math.max(home.initial || 0, home.units.length);
    const used = new Set(home.units.filter((q) => q !== u && q.alive && !q.gone).map((q) => q.slot));
    let s = 0; while (used.has(s)) s++; u.slot = s; home._slotChkAt = 0; home._fitAt = 0;
    u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null; u.fright = 0; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.5; u._ikRosT = 0;
  }
  // 03:40 同じ持ち主（act bot 0324：327秒「続け」の組が二人とも逃げたまま）：逃げて得物を捨てた名無しの者は、補いを待たず組の名簿から外す（ただの退く味方）。
  // 11/22 05:40 UTC クラウド 越前一向の持ち主（K582：信長で出陣の act bot 4回とも sanmon の段で「倒れた」＝命は八十余りのまま、
  //   旗本百人がこの名簿外しで十人を切り lord.js の「本陣崩る」で負けていた）：信長の旗本（rt.lord）は名簿から外さない
  if (rt.squad && !rt.lord) for (let i = rt.squad.length - 1; i >= 0; i--) { const u = rt.squad[i]; if (u.alive && u.fleeing && !u.roster && !u.isPlayer) rt.squad.splice(i, 1); }
}
// 12/24 21:00 UTC クラウド 越前一向の持ち主（act bot --mobile 1844 の 492秒・2046 の 408秒 奥の院「続け」★：組9人のうち後傷8＝奥の院は三百秒余り続き、
//   残党の斬り込みが重なって十度の補いを使い切った後に組が崩れたまま）：七割より多くが崩れた時の奥の院の補いを十六度までに（六秒の間は同じ・?k1224ism2=0 で前）
const IK_FW_OFF = typeof location !== 'undefined' && /[?&]k1226ikfw=0(&|$)/.test(location.search || '');
const IK_ISM2_OFF = typeof location !== 'undefined' && /[?&]k1224ism2=0(&|$)/.test(location.search || '');
const IK_ISM_OFF = typeof location !== 'undefined' && /[?&]k1223ism=0(&|$)/.test(location.search || '');
function ikSquadMend(rt, dt) {
  const F = rt.flags, want = Math.min(RANKS[rt.G?.rank]?.squad || 0, 12);
  // 11/18 20:35 UTC 持ち主（act bot 2030：404秒 締めの段で組が逃げた一人きりのまま「続け」★）：締め（F.ending）の間も補う
  // 11/22 クラウド 越前一向の持ち主：信長で出陣の旗本は足軽の組でないので、外し・消し・補いをしない（上の ikSquadSteady と同じ訳）
  if (want < 2 || rt.over || !rt.squad || rt.lord || F.mode !== 'attack') return;
  // 11/18 19:45 UTC 持ち主（act bot 1933・1934：321秒 本堂の段で組が一人きり・その一人も手負いか逃げたまま「突撃」★）：段2 は山門と本堂の二つの場を含み、
  //   山門で二度補うと本堂で補えなかった。山門が破れた後は別の数えにする
  const key = 'ik_' + (F.step || 0) + (F.step === 2 && F.gateSanmon && !F.gateSanmon.struct?.alive ? 'h' : '');
  // 12/26 14:00 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず 1335 の 310秒 oku「続け」★：組六人のうち後傷五＝山門の段の終わりに
  //   補った直後で六秒の間に掛かり、後送・手負いの退きの者が名簿に残ったまま号令を受けた）：奥の院と終の段では、後送・手負いの退きに入った名無しの組の者を
  //   その場で組の名簿から外す（本人の後ろへ下がる歩きはそのまま・兵を消さない・兵の数は同じ）。外した数は三十秒の間、下の補いの数え（崩れ）に入れる（?k1226ikcut=0 で前）
  let cutN = 0;
  if (!(typeof location !== 'undefined' && /[?&]k1226ikcut=0(&|$)/.test(location.search || '')) && (rt.phase === 'oku' || rt.phase === 'end')) {
    const C = F._ikCut || (F._ikCut = []);
    for (let i = rt.squad.length - 1; i >= 0; i--) { const u = rt.squad[i]; if (u.alive && (u.rearWound || u.woundOut) && !u.roster && !u.isPlayer) { rt.squad.splice(i, 1); C.push(rt.t); } }
    while (C.length && rt.t - C[0] > 30) C.shift();
    cutN = C.length;
  }
  // 11/18 21:25 UTC 持ち主（act bot 2115：382秒 奥の院の段で組4人のうち後傷3のまま「続け」★）：段で二度補った後や三十秒の間でも、
  //   動ける者が一人以下なら三度まで・十五秒の間で補う
  {
    let few = 0;
    for (const u of rt.squad) if (u.alive && !u.downed && !u.fleeing && !u.rearWound && !u.woundOut && !u.dying) few++;
    // 12/26 01:40 UTC クラウド 越前一向の持ち主（act bot --mobile 0123 の二秒刻み：締めの逆寄せ 616〜750秒、組の者は皆 討たれて名簿から消え、
    //   本人ひとりが新手二十五人を受けて命 23 まで削られた＝本人も few に数わり「一人きり」の六度で尽き、討たれた者は gone に数わらず many にもならなかった）：
    //   本人の外に動ける組の者が一人もいない時は、本人を数えず few＝0（八度）とし、奥の院（段3）では十六度・十秒の間まで補う（?k1226ikfw=0 で前）
    if (!IK_FW_OFF && few > 0 && !rt.squad.some((u) => u.alive && !u.isPlayer && !u.downed && !u.fleeing && !u.rearWound && !u.woundOut && !u.dying)) few = 0;
    let gone = 0;
    for (const u of rt.squad) if (u.alive && !u.isPlayer && (u.fleeing || u.rearWound || u.woundOut)) gone++;
    gone += cutN;
    const low = few <= 1 || gone >= 2 && gone >= (gone + few) * 0.6;
    // 11/18 22:50 UTC 持ち主（act bot 2238：391秒 奥の院で組4人のうち後傷3のまま「続け」★／2240：組が崩れて逃3）：奥の院の段は残党の斬り込みが二度あり三度では足りなかった。低い時は四度・十秒の間
    // 11/19 00:35 UTC 持ち主（act bot 0024：502秒 奥の院で組が後傷の一人きりのまま「突撃」★）：動ける者が一人もいない時は八度まで
    // 11/28 20:50 UTC クラウド 越前一向の持ち主（act bot 携帯 2034 353秒 奥の院：組7人のうち後傷4・傷1で動けない★）：奥の院の段は低い時も六度まで
    // 12/23 19:40 UTC クラウド 越前一向の持ち主（act bot --mobile 1932 371秒 奥の院「突撃」で組8人のうち後傷6★＝残党の斬り込みが重なり、
    //   六度・十秒の枠の中で組が一度に崩れた）：組の七割より多くが後傷・手負い・逃げの時は、奥の院で十度・六秒の間まで補う（?k1223ism=0 で前）
    const many = !IK_ISM_OFF && gone >= 3 && gone >= (gone + few) * 0.7;
    if (((F.squadMend ||= {})[key] || 0) >= (few === 0 ? (!IK_FW_OFF && F.step === 3 ? 16 : 8) : low ? (F.step === 3 ? (many ? (IK_ISM2_OFF ? 10 : 16) : 6) : 4) : 2) || rt.t - (F._mendAt ?? -99) < (many ? 6 : low ? 10 : 30)) return;
  }
  // 11/18 20:35 UTC 持ち主（act bot 2019：379秒 山門の段で「続け」★＝組10人のうち8人が外堂の脇 (-10,-65) に、本人から52m 離れたまま一歩も動かない）：
  //   本人から四十m より遠くで二十秒動かない名無しの組の者は、そこの守りに残した事にして組の名簿から外す（下の補いが本人の後ろから足す）。
  {
    const P = rt.player.u.pos;
    for (let i = rt.squad.length - 1; i >= 0; i--) {
      const u = rt.squad[i];
      if (!u.alive || u.roster || u.isPlayer || u.target || u.atk) { if (u._ikLag) u._ikLag = null; continue; }
      const m = u._ikLag || (u._ikLag = { x: u.pos.x, z: u.pos.z, t: rt.t });
      if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 40 || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1.5) { m.x = u.pos.x; m.z = u.pos.z; m.t = rt.t; continue; }
      // 11/19 06:50 UTC 持ち主（act bot 0637：301〜361秒 外した一人が「味方の新手」の一人きりの隊のまま講堂の脇 (15,-55) で塀に塞がれ六十秒★）：
      //   外す者の二十m 内に敵がいなければ、守りに残った事にして場から下げる（本人から四十m 外・雨の中）
      if (rt.t - m.t > 20) {
        if (ikMieru(rt, u.pos.x, u.pos.z)) { m.t = rt.t; continue; }
        rt.squad.splice(i, 1); u._ikLag = null;
        let foe = false;
        for (const o of rt.army.units) if (o.alive && o.team !== u.team && !o.civ && Math.abs(o.pos.x - u.pos.x) < 20 && Math.abs(o.pos.z - u.pos.z) < 20) { foe = true; break; }
        if (!foe) try { rt.army.despawn(u); } catch (e) { /* 下げられなければそのまま */ }
      }
    }
  }
  let able = 0;
  // 11/18 夜50-06（act bot 395秒 奥の院「続け」：組8人のうち後傷5で動けず、補いも掛からなかった）：後送・手負いの退き・倒れかけも動ける数に入れない
  for (const u of rt.squad) if (u.alive && !u.downed && !u.fleeing && !u.rearWound && !u.woundOut && !u.dying) able++;
  // 11/18 21:40 UTC 持ち主（act bot 2134：467秒 組4人のうち後傷・手負い3のまま「続け」★）：組の六割が逃げ・手負いなら、数が足りていても二秒で補う
  let out = 0;
  for (const u of rt.squad) if (u.alive && !u.isPlayer && (u.fleeing || u.rearWound || u.woundOut)) out++;
  out += cutN;
  const mostOut = out >= 2 && out >= (out + able) * 0.6;
  F._mendT = able * 4 > want && !mostOut ? 0 : (F._mendT || 0) + dt;
  // 11/18 18:40 UTC 持ち主（act bot 1818・1831：奥の院と締めで組が一人きり・その一人も後傷のまま「続け」★）：動ける者が一人もいない時は二秒で補う
  // 11/18 20:40 UTC 持ち主（act bot 2036：301秒 山門の段で組5人のうち後傷4のまま「続け」★）：一人きりなら四秒で補う
  if (F._mendT < (mostOut || !able ? 2 : able > 1 ? 8 : 4)) return;
  F._mendT = 0; F.squadMend[key] = (F.squadMend[key] || 0) + 1; F._mendAt = rt.t;
  if (F._ikCut) F._ikCut.length = 0;
  const p = rt.player.u.pos, a = rt.player.yaw || 0;
  for (let i = rt.squad.length - 1; i >= 0; i--) { const u = rt.squad[i]; if (u.alive && (u.fleeing || u.rearWound || u.woundOut) && !u.roster && !u.isPlayer) rt.squad.splice(i, 1); }
  try { rt.makeSquad({ x: p.x - Math.sin(a) * 5, z: p.z - Math.cos(a) * 5 }, a, [{ kind: 'spear', n: want - able, members: [] }]); } catch (e) { /* 呼べなければ今の組のまま */ }
}

// 11/18 07:40 UTC 持ち主：山門の段（描かずの通し 300〜395秒）で崩れた外堂の守りの衆徒五〜七人が、山門の脇の切岸の際
//   (-18,-21)(-25,-24)(29,-24)(9,22) に逃げる向きのまま六十秒余り立ち尽くした（崩れた兵が棒立ちに見える）。
//   名の無い逃げる一揆は、十二秒で一歩も進めなければ左右の森（x の外）へ向きを替え、それでも十二秒動けず本人から二十五m より遠ければ森へ逃げ去った事にする。
// 11/22 02:40 UTC 持ち主（act bot 0226：183秒 登りの段で谷筋へ回る手（槍）の二人が隊から離れた東の谷 (47,-126)・(56,-122) に残り、
//   行き先 (0,-89) へ二十秒動かない★★。描かずの記録では再現せず・地形は歩ける）：谷筋・森へ回る別手の名無しの兵が、
//   隊の真ん中から二十五m・本人から四十m より遠くで二十秒一歩も動かず、二十m 内に敵がいなければ、谷の見張りに残した事にして場から下げる（三秒に一度）。
// 11/22 08:50 UTC 持ち主（act bot 信長の版 0833 445秒 奥の院：谷筋の槍の一人が塀越し五十m の衆徒を的に持ったまま (-16,-15) へ二十秒動かない★）：的を持つ兵も同じく数える（二十m 内に敵がいれば下げない）。
function ikFlankStray(rt, dt) {
  const F = rt.flags;
  if ((F._ikFsT = (F._ikFsT || 0) - dt) > 0) return;
  F._ikFsT = 3;
  const P = rt.player.u.pos;
  // 12/12 21:10 UTC クラウド 越前一向の持ち主（act bot --mobile 2049 241〜301秒 sanmon：布陣図の「前田の手 一」の残り一人が惣門の口 (0,-87) で
  //   attack・的の組（focus）を持ったまま、誰にも打ち掛からず着いて待つ六十秒）：生きた兵が二人までの味方の組（本人の組を除く）が、
  //   打ち掛からずに十五秒一歩半も動かなければ、的（focus）を本人に一番近い敵へ替える（?apx ik_lone=0 で前・兵の数と強さは同じ）
  if (!(typeof window !== 'undefined' && window.__apx?.ik_lone === 0)) {
    let foeG;
    for (const g of rt.army.groups) {
      if (g.team !== 0 || g.routed || (g.order !== 'attack' && (IK_LONE2_OFF || g.order !== 'hold')) || (!g.focus && (IK_LONE3_OFF || g.order !== 'attack')) || (rt.squadGroups || []).includes(g)) continue;
      let n = 0, busy = false;
      for (const u of g.units) if (u.alive && !u.gone) { n++; if (u.target || u.atk || u.isPlayer || u.roster) busy = true; }
      if (!n || n > 2 || busy) { g._ikLone = null; continue; }
      const c = g.center(), m = g._ikLone || (g._ikLone = { x: c.x, z: c.z, t: rt.t });
      if (Math.hypot(c.x - m.x, c.z - m.z) > 1.5) { m.x = c.x; m.z = c.z; m.t = rt.t; continue; }
      if (rt.t - m.t < (IK_LONE3_OFF ? 15 : 9)) continue;
      m.t = rt.t;
      if (foeG === undefined) {
        const e = rt.army.nearestEnemy(rt.player.u, 45, (o) => !o.isStruct && !o.fleeing && !o.civ && !o.noTarget && (!o.group || !o.group.routed));
        foeG = e || null;
      }
      // 12/27 01:30 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず 0115 三本：物見の生き残り一人が的（focus）を持ったまま
      //   86〜152秒 山狩りの谷 (−1〜16,−160〜−140) で attack の着いて待つ・633〜734秒 外堂 (12,−61) で hold の持ち場で待つ＝「敵を前に20秒止まった」五回。
      //   本人の四十五m 内の敵が今の的と同じか居ない時は替わらず、塀の向こうの的を持ったまま近くの敵に打ち掛からなかった）：
      //   替える的が無ければ、その組の兵の二十五m 内で塀を挟まない敵へ替え、それも無ければ的を外して持ち場の応戦に任せる（hold の組も見る・?k1227iklo=0 で前・兵の数と強さは同じ）
      // 12/27 04:40 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず 0416 三本：物見の一人が山狩りの谷 (−5,−150) で attack の着いて待つ 81・101秒、
      //   前田の手 一 の一人が的無しの attack で (27,−121) に着いて待つ 142秒、の「敵を前に20秒止まった」三回。本人の近くの敵が塀の向こうでも的に替えて歩けず、
      //   十五秒の見張りでは二度目の替えが二十秒に間に合わず、的の無い attack の組は見ていなかった）：本人の近くの敵はその組から塀を挟まない時だけ替え、
      //   見張りを九秒に、的の無い attack の組も同じく見る（?k1227iklo3=0 で前・兵の数と強さ・湧き・出し入れは同じ）
      let u0 = null; for (const u of g.units) if (u.alive && !u.gone) { u0 = u; break; }
      let pick = foeG && foeG !== g.focus && (IK_LONE3_OFF || (u0 && !rt.army.wallBetween?.(u0.pos, u0.team, foeG.pos))) ? foeG : null;
      if (!g.focus && !pick && !IK_LONE3_OFF) {
        const e = u0 && rt.army.nearestEnemy(u0, 25, (o) => !o.isStruct && !o.fleeing && !o.civ && !o.noTarget && (!o.group || !o.group.routed) &&
          !rt.army.wallBetween?.(u0.pos, u0.team, o.pos) && (IK_LONE_HT_OFF || Math.abs(o.pos.y - u0.pos.y) <= 3));
        if (e) { g.focus = e; for (const u of g.units) if (u.alive) u.aiT = 0; }
        continue;
      }
      if (!pick && !IK_LONE2_OFF) {
        const e = u0 && rt.army.nearestEnemy(u0, 25, (o) => !o.isStruct && !o.fleeing && !o.civ && !o.noTarget && (!o.group || !o.group.routed) &&
          !rt.army.wallBetween?.(u0.pos, u0.team, o.pos) && (IK_LONE_HT_OFF || Math.abs(o.pos.y - u0.pos.y) <= 3));
        if (e && e !== g.focus) { pick = e; if (g.order === 'hold') g.order = 'attack'; }   // 0147-2 322〜382秒：外堂の物見の一人が hold のまま的を替えても六十秒立った（hold の組は的へ歩かない）＝二十五m 内の塀の無い敵へは掛かりに替える
        else if (!e) { g.focus = null; for (const u of g.units) if (u.alive) u.aiT = 0; continue; }
        // 12/27 15:05 UTC クラウド 越前一向の一時間の持ち主（12/27 06:35 の［未］：0619 山門の段 247〜267秒、生き残り一人の『滝川の手 麓の西 二』が
        //   石段の下 (−1,−48) で attack・的（focus）を持ったまま着いて待つ二十秒。二十五m 内の塀を挟まない一番近い敵が今の的と同じだと、替えも外しもせず立った）：
        //   同じ的のまま九秒動かず誰にも打ち掛からなければ、兵に直にその敵を的（target）として持たせて掛からせる（?k1227ikst=0 で前・兵の数と強さ・湧き・出し入れ・描く物は同じ）
        else if (e && e === g.focus && !IK_LONE_ST_OFF) { for (const u of g.units) if (u.alive && !u.gone && !u.isPlayer && !u.roster) { u.target = e; u.moveTo = null; u.aiT = 0; } continue; }
      } else if (!pick && g.order !== 'attack') continue;
      if (pick) { g.focus = pick; for (const u of g.units) if (u.alive) u.aiT = 0; }
    }
  }
  for (const b of [F.flankSpear, F.flankBow]) {
    const g = b?.real;
    if (!g || g.routed || !g.units?.length) continue;
    const c = g.center();
    // 12/12 20:50 UTC クラウド 越前一向の持ち主（act bot --mobile 2036 441〜703秒 oku：谷筋へ回る手（槍）の残り二人が小山の南東の足 (28,-97) で
    //   order move・遠い兵のまま四分余り動かない。二人だけの隊なので「隊の真ん中から二十五m」の見張りに掛からなかった）：
    //   生きた兵が四人までの隊は、隊ごと三十秒一歩半も動かず、本人から六十m より遠く、二十m 内に敵がいなければ谷の見張りに残した事にして場から下げる（?ik_fs4=0 で前）
    if (!(typeof window !== 'undefined' && window.__apx?.ik_fs4 === 0) && rt.flags.step >= 3) {
      let n = 0; for (const u of g.units) if (u.alive && !u.gone) n++;
      const m = b._ikGs || (b._ikGs = { x: c.x, z: c.z, t: rt.t });
      if (n > 4 || Math.hypot(c.x - m.x, c.z - m.z) > 1.5 || Math.hypot(c.x - P.x, c.z - P.z) < 60) { m.x = c.x; m.z = c.z; m.t = rt.t; }
      else if (rt.t - m.t > 30) {
        m.t = rt.t;
        let foe = false;
        for (const o of rt.army.units) if (o.alive && o.team !== 0 && !o.civ && !o.isStruct && Math.abs(o.pos.x - c.x) < 20 && Math.abs(o.pos.z - c.z) < 20) { foe = true; break; }
        if (!foe && !ikMieru(rt, c.x, c.z, 8)) { for (const u of [...g.units]) if (u.alive && !u.gone && !u.isPlayer && !u.roster) try { rt.army.despawn(u); } catch (e) { /* そのまま */ } continue; }
      }
    }
    for (const u of [...g.units]) {
      if (!u.alive || u.gone || u.isPlayer || u.roster || u.atk || u.fleeing) { if (u._ikStray) u._ikStray = null; continue; }
      const m = u._ikStray || (u._ikStray = { x: u.pos.x, z: u.pos.z, t: rt.t });
      if (Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 25 || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 40 || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1.5) { m.x = u.pos.x; m.z = u.pos.z; m.t = rt.t; continue; }
      if (rt.t - m.t <= 20) continue;
      u._ikStray = null;
      let foe = false;
      for (const o of rt.army.units) if (o.alive && o.team !== u.team && !o.civ && Math.abs(o.pos.x - u.pos.x) < 20 && Math.abs(o.pos.z - u.pos.z) < 20) { foe = true; break; }
      if (!foe && !ikMieru(rt, u.pos.x, u.pos.z)) try { rt.army.despawn(u); } catch (e) { /* 下げられなければそのまま */ }
    }
  }
}
// 12/05 19:20 UTC クラウド 越前一向の持ち主（act bot 携帯 1912 398秒 oku：号令 flee の組の侍が、窮鼠で向き直った後に的を失い、
//   本人の三m 半の内で行き先四m のまま六秒★）：長久手（b_t03b_nagakute.js wakeBeside）と同じく、三歩半の内で狙いの無い敵
//   （逃げる者・手傷で下がる者・脇差の無い鉄砲弓は除く）は、塀を挟まなければ本人へ打ちかかる。敵の数・刃は変えない
const IK_WO_OFF = typeof location !== 'undefined' && /[?&]k1223ikw=0(&|$)/.test(location.search);
function ikWakeBeside(rt) {
  const F = rt.flags; if ((F._ikWakeAt || 0) > rt.t) return; F._ikWakeAt = rt.t + 0.5;
  const P = rt.player?.u; if (!P?.alive || P.noTarget) return;
  const us = rt.army.units;
  for (let i = 0; i < us.length; i++) { const u = us[i];
    if (!u.alive || u.gone || u.team === P.team || u.fleeing || u.noTarget || u.target || u.atk || u.civ || u.isStruct || u.downed || u.dying || (!u.sidearm && (u.type === 'gun' || u.type === 'bow'))) continue;
    if (Math.abs(u.pos.x - P.pos.x) > 3.6 || Math.abs(u.pos.z - P.pos.z) > 3.6) { if (UX(u)._ikWoT) UX(u)._ikWoT = 0; continue; }
    // 12/23 01:30 UTC クラウド 越前一向の持ち主（act bot --mobile 0120 356秒 oku：号令 flee の組の侍二人が手傷で下がる途中（woundOut）、
    //   行き先十二〜十九m のまま本人の三m 半の内で六秒立ち尽くす★★）：手傷で下がる者は今まで外していたが、
    //   三歩半の内で三秒一歩も動けなければ追い詰められた者として本人へ打ちかかる（窮鼠・敵の数と刃は変えない・?k1223ikw=0 で前）
    if (u.woundOut) {
      if (IK_WO_OFF || Math.hypot(u.vel?.x || 0, u.vel?.z || 0) > 0.15) { UX(u)._ikWoT = 0; continue; }
      if ((UX(u)._ikWoT = (UX(u)._ikWoT || 0) + 0.5) < 3) continue;
      u.woundOut = null; u.lastStand = true; UX(u)._ikWoT = 0;
    }
    if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.6 && Math.abs(u.pos.y - P.pos.y) < 3 && !rt.army.wallBetween?.(u.pos, u.team, P.pos)) {
      if (u.group?.order === 'flee') u.lastStand = true;   // 崩れた組のまま斬り返す者は死ぬまで斬る者（崩れの戦いに数えない）
      u.target = P; u.aiT = 0;
    }
  }
}
// 12/12 クラウド 越前一向の持ち主（重さ）：麓の陣所の旗本の組かを、毎コマ全員の組の名を字で探さず、組ごとに名が変わった時だけ調べて覚える
function ikHataG(g) {
  if (!g) return false;
  if (g._ikHN !== g.name) { g._ikHN = g.name; g._ikH = !!g.name?.includes('陣所と旗本'); }
  return g._ikH;
}
function ikFleeUnstick(rt, dt) {
  const F = rt.flags;
  if ((F._ikFuT = (F._ikFuT || 0) - dt) > 0) return;
  // 12/05 13:30 UTC クラウド 越前一向の持ち主（act bot 1315-1 353秒 oku：逃げる侍が本人のそば・行き先二十七m のまま六秒★＝二秒刻みの見張りと五秒の待ちで七秒近く掛かった）：
  //   見張りを一秒ごと・本人の十二m 内の窮鼠は三秒で向き直る
  F._ikFuT = 1;
  const P = rt.player?.u, now = rt.t;
  // 11/29 07:45 UTC 同じ持ち主（act bot 携帯 0734 376秒 奥の院：「衆徒 山の西 上 一」の五人が逃げた先の西の森 (-101,53) で
  //   号令 move・行き先無しのまま九組重なって止まる★★＝逃げ終えた後に崩れが解けて立ち尽くした）：奥の院より後の段で、
  //   行き先の無い move の衆徒の隊が本人から六十m より遠くで十二秒一歩半も動かなければ、逃げる者と同じく山林へ退いた事にする（下の二度目で下げる）
  // 12/05 クラウド 越前一向の持ち主（act bot 携帯 0317-3 341秒 oku：「衆徒 山の西 上 二」五人が (-100,54) で号令 attack・行き先無しのまま四組重なって止まる★★）：
  //   崩れが解けて attack に戻った後も、相手も行き先も無ければ同じく見る
  const stray = (u) => F.step >= 3 && u.group && (u.group.order === 'move' || u.group.order === 'attack' && !u.group.focus) && !u.group.dest && !u.target && P &&
    Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 60;
  // 12/05 20:55 UTC クラウド 越前一向の持ち主（17:55 の［未］③：act bot 301秒 oku「衆徒 山の東 上 二」五人が (20,44) で号令 attack・
  //   相手も行き先も無いまま重なって止まる★★。本人から六十m 内なので上の stray に入らなかった）：奥の院より後の段で、本人の六十m 内の
  //   相手も行き先も無い attack の衆徒が十二秒一歩半も動かなければ、本人へ掛かる（敵の数・強さは変えない）
  const idleNear = (u) => F.step >= 3 && !u.fleeing && !u.woundOut && !u.noTarget && u.group && u.group.order === 'attack' && !u.group.focus && !u.group.dest && !u.target && !u.atk &&
    P?.alive && !P.noTarget && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) <= 60;
  // 12/23 04:40 UTC クラウド 越前一向の持ち主（12/23 01:50 の残り★：act bot 0138-2 429秒 oku「谷奥の一揆」の足軽一人＝近い兵が奥の院の切岸 (-27,43) で
  //   行き先十三m のまま二十秒止まる★）：奥の院より後の段で、行き先が三m より遠い一揆の近い兵が十二秒一歩半も動かず六m 内に刃の敵もいなければ、
  //   本人の四十五m 内なら本人へ掛からせ、それでも十二秒動けず本人から二十五m より遠ければ山林へ退いた事にする（兵の数・強さは同じ・?k1223iks=0 で前）
  const iksOn = !(typeof location !== 'undefined' && /[?&]k1223iks=0\b/.test(location.search));
  const stuckMv = (u) => iksOn && F.step >= 3 && !u.fleeing && !u.woundOut && !u.noTarget && !u.qualityAbstract && !u.atk && u.moveTo && P?.alive &&
    (!u.target || (u.target === P && u._ikFu?.sm)) && Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) > 3;
  for (const u of rt.army.units) {
    const fl = u.fleeing;
    const near = !fl && idleNear(u);
    const sm = !fl && !near && u.team === 1 && stuckMv(u);
    if (u.team !== 1 || !u.alive || u.gone || !(fl || near || sm || stray(u)) || u.name || u.isStruct || u.downed || u.dying || !u.pos) continue;
    const m = u._ikFu || (u._ikFu = { x: u.pos.x, z: u.pos.z, t: now, n: 0 });
    if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1.5) { m.x = u.pos.x; m.z = u.pos.z; m.t = now; continue; }
    if (near) { if (now - m.t >= 12) { m.t = now; u.target = P; u.aiT = 0; } continue; }
    if (sm) {
      if (now - m.t < 12) continue;
      let foe = false;
      for (const o of rt.army.units) if (o.alive && o.team !== u.team && !o.isStruct && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 6 && Math.abs(o.pos.z - u.pos.z) < 6) { foe = true; break; }
      m.t = now; if (foe) continue;
      const dP = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      if (!m.sm && dP <= 45) { m.sm = 1; u.target = P; u.moveTo = null; u.aiT = 0; continue; }
      if (dP > 25 && !ikMieru(rt, u.pos.x, u.pos.z)) rt.army.despawn(u);
      continue;
    }
    // 12/05 10:50 UTC クラウド 越前一向の持ち主（act bot 1015-3 412秒・1030-2 391秒 奥の院：崩れて逃げる「谷奥の一揆」の侍が本人の六m 内で
    //   行き先四十四m のまま六秒余り立ち尽くす★★）：本人の十二m 内で逃げ道が塞がり五秒動けない者は、追い詰められて本人へ向き直り打ち掛かる（窮鼠）
    // 12/05 18:25 UTC 同じ持ち主（act bot 携帯 1819 389秒 oku：逃げる衆徒が奥の院の台の南の切岸 (-12〜-18,40) に積もり、本人の六m 内で六秒★）：
    //   一度横へ逃がしても詰まったままの者が本人の十二〜二十五m にいると、窮鼠にも下げにもならず止まり続けていた
    //   → 横へ逃がした後（二度目から）は二十五m 内なら窮鼠で向き直る（それより遠ければ今までどおり山へ下げる）
    const nearP = fl && P?.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < (m.n >= 1 ? 25 : 12);
    if (now - m.t < (nearP ? 3 : 12)) continue;
    m.t = now; m.n++;
    // 12/05 12:30 UTC 同じ持ち主（act bot 1213 三本とも「崩れた部隊が、また戦っている」★〜★★：向き直った者が崩れた組のまま相手を持った）：
    //   窮鼠の者は死ぬまで斬ると決めた者（u.lastStand・army_desperate と audit が崩れの戦いに数えない印）にする
    if (nearP && u.hp > 0) { u.fleeing = false; u.lastStand = true; u.routIn = undefined; u.fleePath = null; u.moveTo = null; u.watch = null; u.target = P; u.pullUntil = (rt.army.time || 0) + 6; u.aiT = 0; continue; }
    if (m.n === 1 && u.fleeing) { const sx = u.pos.x >= 0 ? 1 : -1; u.moraleFleeDir = { x: sx * 0.95, z: (u.id & 1 ? 0.3 : -0.3) }; u.fleePath = null; u.aiT = 0; continue; }
    if (P && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 25 && !ikMieru(rt, u.pos.x, u.pos.z)) rt.army.despawn(u);
  }
}

// 11/28 09:40 UTC クラウド 越前一向の持ち主（K582：足軽の版 携帯 act bot 0923 222秒 登りの段：滝川一益の手（槍）の二人が山門の西の切岸 (-17,-13) に重なり、
//   行き先 (1,-18)・(-5,-16) へ二十秒一歩も動かない★。塀越し十八〜二十m の外堂の守りを的に持ったまま）：
//   同じ日 09:45（act bot 0928 594秒 奥の院：名無しの味方二人が石段の下の東 (9,-42) に重なり行き先 (3,-36)・(-7,-20) へ二十秒止まる★）：箱を z −46 まで広げる。
//   石段の脇の切岸（|x| 8〜30・z −46〜0）で名の無い味方が十二秒一歩半も動かなければ、石段の筋（|x| 4）へ秒に二・五m で横へ歩かせる（六m 内に敵がいる間は斬り合いのまま）。
// 11/28 13:20 UTC 同じ持ち主（act bot 携帯 1311 406秒 奥の院：谷筋へ回る手（弓）十四人が (8,-26) に二十二組重なって止まる★★）：
//   横へ歩かせる兵が |x| 8 を切った所で見張りの輪が印を消し、皆 x 8 の一筋に積もっていた。歩き出した兵は石段の筋まで見張りから外し、
//   行き先の筋を兵ごとに三〜五・七m にばらす。遠くで考えを省く兵（qualityAbstract・動かないのが常）は数えない。十二秒で歩き終える。
// 11/28 17:30 UTC 同じ持ち主（act bot 携帯 1711 416秒 奥の院：麓の後備えの一人が石段の東 (6,-20) で行き先 (0,-9) へ二十秒止まる★）：
//   石段の脇の z −22〜−18 は x 4〜9 が歩けない切岸で、横へ歩かせた行き先 x 3〜5.7 がその中に落ち、|x| 8 の内なので見張りも外れていた。
//   行き先の筋を石段の際の歩ける帯（|x| 1.2〜2.7）にし、|x| 3.2〜8 でも歩けない所に立つ兵は見張る。
// 12/05 クラウド 越前一向の持ち主（act bot 携帯 0329-c 385秒 oku：家来の久蔵が follow のまま (-11,-47) で四m 先の行き先 (-7,-46) へ二十秒止まる★）：
//   上の見回りは名簿持ちを外す。本人の組の者が八m 内の行き先へ十秒一歩半も動かず、六m 内に敵がいなければ、塀に遮られない一歩先が歩ける時だけ秒に一m ずつ寄せる
function ikSquadNudge(rt, dt) {
  const F = rt.flags;
  if ((F._ikSnT = (F._ikSnT || 0) - dt) > 0 || !rt.squad) return;
  F._ikSnT = 1;
  const now = rt.t, W = rt.army.world;
  for (const u of rt.squad) {
    if (!u.alive || u.gone || u.isPlayer || u.atk || u.target || u.fleeing || u.downed || u.dying || u.mounted || u.perch || u.climb || !u.pos) { if (u._ikSn) u._ikSn = null; continue; }
    const mt = u.moveTo, d = mt ? Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) : 0;
    if (!mt || d < 1.6 || d > 8) { if (u._ikSn) u._ikSn = null; continue; }
    const m = u._ikSn || (u._ikSn = { x: u.pos.x, z: u.pos.z, t: now });
    if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1.5) { m.x = u.pos.x; m.z = u.pos.z; m.t = now; continue; }
    if (now - m.t < 10) continue;
    let foe = false;
    for (const o of rt.army.units) if (o.alive && o.team !== u.team && !o.isStruct && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 6 && Math.abs(o.pos.z - u.pos.z) < 6) { foe = true; break; }
    if (foe) continue;
    const k = Math.min(1, d - 1) / d, p = { x: u.pos.x + (mt.x - u.pos.x) * k, y: u.pos.y, z: u.pos.z + (mt.z - u.pos.z) * k };
    if (rt.army.wallBetween?.(u.pos, u.team, p) || W?.walkable?.(p.x, p.z, W.heightAt(p.x, p.z)) === false) continue;
    u.pos.x = p.x; u.pos.z = p.z; u.aiT = 0;
  }
}
// 12/05 08:35 UTC クラウド 越前一向の持ち主（act bot 0816 428秒 oku★・0538・0636 にも同じ所：滝川一益の手（槍）の遠い兵が
//   外堂の脇 (9,-42) で行き先 (0,-35) へ二十秒・態[遠止箱]＝僧坊・講堂の角で一歩を塞がれて止まる）：忍城（b_t10_oshi.js）・八王子と同じく、
//   本人の味方の遠い兵が四秒塞がれたら、置き物の端への歩き道（army.solidGap）を探す。戦の全体の回り道（def.farDetour）は立てない。
const IK_IN_OFF = typeof location !== 'undefined' && /[?&]k1226ikin=0(&|$)/.test(location.search || '');
function ikFarBoxWay(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!P || F._ikFarWayT > rt.t || !rt.army.solidGap) return;
  F._ikFarWayT = rt.t + 2;
  for (const g of rt.army.groups) {
    // 12/19 16:35 UTC クラウド 越前一向の持ち主（act bot --mobile 1620 311秒 oku ★★：布陣図の『衆徒 山の西 上 一』19人＝遠い兵（qualityAbstract18）が (-21,-13) で
    //   号令 move・行き先四十m のまま二十三組重なって止まる）：一揆（本人の敵）の遠い兵も、塞がれたら同じく口・端を探す（近い兵の寄せは味方だけのまま・?k1219ikf=0 で前）
    const own = g.team === P.team;
    if ((!own && (g.team == null || g.team === 2 || (typeof location !== 'undefined' && /[?&]k1219ikf=0\b/.test(location.search)))) || g.routed || !/^(attack|move|path)$/.test(g.order)) continue;
    for (const u of g.units) {
      if (!own && !u.qualityAbstract) continue;
      // 12/05 19:35 UTC 同じ持ち主（act bot 携帯 1923 356秒 oku：布陣図の「不破の手 二」六人＝遠い兵が外堂の東 (15,-60) で
      //   行き先二十八m のまま六組重なって止まる★★・散らしても戻る）：塞がれた訳が「箱」でなく塀の線・歩けない一歩の時は見張りに入らなかった。
      //   訳を問わず、行き先が三m より遠いのに八秒一歩半も動かない遠い兵も同じく口・端を探す
      // 12/12 23:10 UTC 同じ持ち主（act bot --mobile 2109 外堂の東 (15,-59)→(4,0)・2302 209秒 sanmon (39,-77)→(8,-2)：谷筋へ回る手（槍）の
      //   近い兵（考えを省かない兵）が行き先六十〜八十m のまま二十秒止まる★）：上の見張りは遠い兵だけ見ていた。近い兵も十秒一歩半も動かず
      //   六m 内に刃の敵がいなければ、柵の口・置き物の端の回り道（u.stk.wp＝近い兵の歩きが使う点）を探し、無ければ本人から三十m より遠い時だけ
      //   塀を挟まず歩ける一m 先へ寄せる（越前一向 ikSquadNudge と同じ型・兵の数と強さは同じ）。?apx ik_nb=0 で前
      if (u.alive && !u.gone && !u.qualityAbstract && !u.isPlayer && !(typeof window !== 'undefined' && window.__apx?.ik_nb === 0)) { ikNearBoxWay(rt, u, P); continue; }
      if (!u.alive || u.gone || !u.qualityAbstract || !u._farWant) { if (u._ikBoxAt) u._ikBoxAt = 0; u._ikStall = null; continue; }
      const st = u._ikStall || (u._ikStall = { x: u.pos.x, z: u.pos.z, t: rt.t });
      if (Math.hypot(u.pos.x - st.x, u.pos.z - st.z) > 1.5) { st.x = u.pos.x; st.z = u.pos.z; st.t = rt.t; }
      const stalled = rt.t - st.t >= 8 && Math.hypot(u._farWant.x - u.pos.x, u._farWant.z - u.pos.z) > 3;
      if (u._farWhy !== '箱' && !stalled) { if (u._ikBoxAt) u._ikBoxAt = 0; continue; }
      if (!u._ikBoxAt) { u._ikBoxAt = rt.t; if (!stalled) continue; }
      if (!stalled && rt.t - u._ikBoxAt < 4) continue;
      if (stalled) st.t = rt.t;
      // 12/26 04:30 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0400 547秒 oku ★：滝川一益の手（槍）の遠い軽い兵が (-7,-27) で行き先 (-1,-35) へ二十秒・速さ0。
      //   描かずの図で (-10〜-4,-24〜-30) は歩けない升の塊で、兵はその中に立っていた＝どの一歩も歩けず、口・端の探しも効かない）：
      //   止まった遠い兵が歩けない所に立つ時は、六m 内の一番近い歩ける所へ一m ずつ寄せる（遠い兵だけ・兵の数と強さは同じ・?k1226ikin=0 で前）
      if (stalled && !IK_IN_OFF) {
        const Wd = rt.army.world;
        if (Wd?.walkable && Wd.walkable(u.pos.x, u.pos.z, Wd.heightAt(u.pos.x, u.pos.z)) === false) {
          let bx = 0, bz = 0, bd = 1e9;
          for (let r = 1; r <= 6 && bd > 1e8; r++) for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8, x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
            if (Wd.walkable(x, z, Wd.heightAt(x, z)) === false || rt.army.wallBetween?.(u.pos, u.team, { x, y: u.pos.y, z })) continue;
            if (r < bd) { bd = r; bx = x; bz = z; }
          }
          if (bd < 1e8) {
            const k = Math.min(1, bd) / bd;
            u.pos.x += (bx - u.pos.x) * k; u.pos.z += (bz - u.pos.z) * k; u.pos.y = Wd.heightAt(u.pos.x, u.pos.z); u.aiT = 0;
            continue;
          }
        }
      }
      const way = u._farGap || (u._farGap = { x: u.pos.x, z: u.pos.z, t: 0, wp: null, wpT: 0, wpSolid: null });
      // 12/05 17:50 UTC 同じ持ち主（act bot r1 456秒 oku：谷筋へ回る手（槍）が外堂の東 (15,-56) で行き先 (0,-39) へ二十秒・態[遠止箱]・間に塀★）：
      //   真田丸（b_osaka.js osFarBoxWay）と同じく、先に塀・柵の口（army.fenceGap）を探し、無ければ置き物の端へ
      if (!way.wp && !(rt.army.fenceGap && rt.army.fenceGap(u, u._farWant, way))) rt.army.solidGap(u, u._farWant, way);
      u._ikBoxAt = rt.t;
    }
  }
}
// 12/26 12:10 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1142 の★★ 317秒 oku：『衆徒 山の西 上 一』八人・絵の兵5 が
//   号令 move・行き先9m のまま奥の院の台の南の切岸の下 (-25,38) で六組重なって止まる・散らし九秒前＝0658 の 318秒と同じ所の前からの別件）：
//   共通の散らしの後も十秒重なったまま一歩半も動かない一揆の組の、考えを省いた兵（振っていない者）を、その場の歩けて塀を挟まない席へ渦の形に並べ直す
//   （奥の院と終の段だけ・今の所も移す先も画面の枠の外の者だけ・兵の数と強さは同じ・兵を消さない・?k1226iksr=0 で前）
const IK_SR4_OFF = typeof location !== 'undefined' && /[?&]k1227iksr4=0(&|$)/.test(location.search || '');
const IK_SR3_OFF = typeof location !== 'undefined' && /[?&]k1226iksr3=0(&|$)/.test(location.search || '');
const IK_SR_OFF = typeof location !== 'undefined' && /[?&]k1226iksr=0(&|$)/.test(location.search || '');
function ikStackRespread(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (IK_SR_OFF || !P || F._ikSrT > rt.t || (rt.phase !== 'oku' && rt.phase !== 'end')) return;
  F._ikSrT = rt.t + 2;
  const W = rt.army.world, A = rt.army;
  if (!W?.walkable) return;
  for (const g of A.groups) {
    // 12/26 14:05 UTC 同じ持ち主（1350 の 557秒 end『滝川一益の手の追手』五人が move・行き先11m のまま (-13,59) で六組重なる★★）：
    //   本人の組でない味方の組も同じく並べ直す（?k1226iksr3=0 で前）
    if ((g.team !== 1 && !(g.team === 0 && !IK_SR3_OFF && !(rt.squadGroups || []).includes(g))) || g.routed || g.isPlayerSquad || !/^(move|attack|hold)$/.test(g.order)) { g._ikSr = null; continue; }
    const al = [];
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.downed && !u.dying && !u.atk && !u.perch && !u.climb && !u.name && (u.qualityAbstract || u.farSim)) al.push(u);
    // 12/27 12:45 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず 1227-2 の★★ 422秒 oku：『衆徒 山の西 上 二』五人（考えを省いた兵は四人）が
    //   台の西の縁 (-22,41) で attack・行き先5m のまま六組重なって止まり、散らしも並べ直しも掛からなかった＝並べ直しは考えを省いた兵が五人より少ない組を見ていなかった）：
    //   四人の組も同じく並べ直す（兵の数と強さ・湧き・出し入れ・描く物は同じ・?k1227iksr4=0 で前）
    if (al.length < (IK_SR4_OFF ? 5 : 4)) { g._ikSr = null; continue; }
    let close = 0, cx = 0, cz = 0;
    for (let i = 0; i < al.length; i++) { cx += al[i].pos.x; cz += al[i].pos.z; for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; } }
    cx /= al.length; cz /= al.length;
    if (close <= al.length * 0.5) { g._ikSr = null; continue; }
    const m = g._ikSr || (g._ikSr = { x: cx, z: cz, t: rt.t });
    if (Math.hypot(cx - m.x, cz - m.z) > 1.5) { m.x = cx; m.z = cz; m.t = rt.t; continue; }
    if (rt.t - m.t < 10) continue;
    m.t = rt.t;
    // 席の元は組の真ん中。真ん中が歩けない所（切岸の帯）なら、四m 内の一番近い歩ける所
    // 12/26 13:50 UTC 同じ持ち主（1205 の 369秒 oku『衆徒 山の東 上 一』の鉄砲・弓が六m 超の一息の飛び★）：席の元を八m から四m 内に絞り、
    //   今いる所から五m より遠い席へは移さない（並べ切れない者はそのまま次の二秒を待つ・?k1226iksr2=0 で前）
    const SR2 = !(typeof location !== 'undefined' && /[?&]k1226iksr2=0(&|$)/.test(location.search || ''));
    let ox = cx, oz = cz;
    if (W.walkable(ox, oz, W.heightAt(ox, oz)) === false) {
      let bd = 1e9;
      for (let r = 1; r <= (SR2 ? 4 : 8) && bd > 1e8; r++) for (let i = 0; i < 16; i++) { const x = cx + Math.cos(i * Math.PI / 8) * r, z = cz + Math.sin(i * Math.PI / 8) * r; if (W.walkable(x, z, W.heightAt(x, z)) !== false && r < bd) { bd = r; ox = x; oz = z; } }
      if (bd > 1e8) continue;
    }
    const h0 = W.heightAt(ox, oz), o = { x: ox, y: h0, z: oz };
    let k = 0;
    for (const u of al) {
      if (ikMieru(rt, u.pos.x, u.pos.z, 2)) continue;
      for (; k < al.length * 5; k++) {
        const r = 1.3 * Math.sqrt(k + 0.5), a = k * 2.4, x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r, h = W.heightAt(x, z);
        if ((SR2 && Math.hypot(x - u.pos.x, z - u.pos.z) > 5) || W.walkable(x, z, h) === false || Math.abs(h - h0) > 2 || A.wallBetween?.(o, g.team, { x, z }) || A.solidBlocked?.(u, x, z) || ikMieru(rt, x, z, 2)) continue;
        u.pos.x = x; u.pos.z = z; u.pos.y = h; u._cpx = undefined; u.aiT = 0;
        if (u.mesh) { u.mesh.position.x = x; u.mesh.position.z = z; }
        if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
        if (u.stk) u.stk.wp = null;
        u._ikStall = null;
        k++; break;
      }
    }
  }
}
const IK_ENC_OFF = typeof location !== 'undefined' && /[?&]k1226ikenc=0(&|$)/.test(location.search || '');
function ikNearBoxWay(rt, u, P) {
  const mt = u.moveTo;
  if (!mt || u.target?.alive || u.atk || u.fleeing || u.downed || u.dying || u.mounted || u.perch || u.climb || u.naka || !u.pos) { u._ikNb = null; return; }
  const d = Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z);
  if (d < 3) { u._ikNb = null; return; }
  const m = u._ikNb || (u._ikNb = { x: u.pos.x, z: u.pos.z, t: rt.t, s: rt.t });
  if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1.5) { m.x = u.pos.x; m.z = u.pos.z; m.t = rt.t; m.s = rt.t; return; }
  if (rt.t - m.t < 10) return;
  for (const o of rt.army.units) if (o.alive && o.team !== u.team && !o.isStruct && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 6 && Math.abs(o.pos.z - u.pos.z) < 6) return;
  // 12/26 09:45 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 0916 の止まりの数え：262〜462秒、一人きりの『味方の新手』が
  //   奥の院の堂の中 (-8,62) で attack のまま二百秒『塀に塞がれ』＝描かずの図でそこは歩けるが、堂の内の壁（INTERIOR_WALLS）が東・南・北のどの向きの線も塞ぐ。0922 でも別の一人が (-10,56〜59) に入った）：
  //   口・端の探しが二度空振りした後も（十八秒）、二人までの組の名無しの味方（本人の組を除く）が行き先との間を塀に塞がれていれば、十四m 内で行き先まで塀の無い歩ける所へ移す
  //   （今の所も移す先も画面の枠の外の時だけ・兵の数と強さは同じ・兵を消さない・?k1226ikenc=0 で前）
  if (!IK_ENC_OFF && rt.t - (m.s ?? m.t) >= 18 && !u.roster && !(rt.squad && rt.squad.includes(u)) && rt.army.wallBetween?.(u.pos, u.team, mt)) {
    let n = 0;
    for (const a of (u.group?.units || [])) if (a.alive && !a.gone) n++;
    if (n && n <= 2) {
      const W = rt.army.world;
      let best = null;
      if (W?.walkable) for (let r = 2; r <= 14 && !best; r += 2) for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r, h = W.heightAt(x, z);
        if (W.walkable(x, z, h) === false || Math.abs(h - u.pos.y) > 4) continue;
        const p = { x, y: h, z };
        if (rt.army.wallBetween(p, u.team, mt) || rt.army.solidBlocked?.(u, x, z)) continue;
        best = p; break;
      }
      if (best && !ikMieru(rt, u.pos.x, u.pos.z, 3) && !ikMieru(rt, best.x, best.z, 3)) {
        u.pos.x = best.x; u.pos.z = best.z; u.pos.y = best.y; u._cpx = undefined; u.aiT = 0;
        if (u.mesh) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; }
        if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
        if (u.stk) u.stk.wp = null;
        m.x = u.pos.x; m.z = u.pos.z; m.t = rt.t; m.s = rt.t;
        return;
      }
    }
  }
  const S = u.stk;
  if (S && !S.wp && ((rt.army.fenceGap && rt.army.fenceGap(u, mt, S)) || rt.army.solidGap(u, mt, S))) { m.t = rt.t - 6; return; }
  if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 30) return;
  const W = rt.army.world, p = { x: u.pos.x + (mt.x - u.pos.x) / d, y: u.pos.y, z: u.pos.z + (mt.z - u.pos.z) / d };
  if (rt.army.wallBetween?.(u.pos, u.team, p) || W?.walkable?.(p.x, p.z, W.heightAt(p.x, p.z)) === false || rt.army.solidBlocked?.(u, p.x, p.z)) return;
  u.pos.x = p.x; u.pos.z = p.z; u.aiT = 0;
}
function ikStepSideSlide(rt, dt) {
  const F = rt.flags, now = rt.t, W = rt.army.world;
  if ((F._ikSsT = (F._ikSsT || 0) - dt) <= 0) {
    F._ikSsT = 1;
    for (const u of rt.army.units) {
      if (u._ikSs?.go) continue;
      if (u.team !== 0 || !u.alive || u.gone || u.isPlayer || u.name || u.roster || u.isStruct || u.fleeing || u.downed || u.dying || !u.pos || (u.qualityAbstract && !(u.pos.z > -24 && u.pos.z < -16 && Math.abs(u.pos.x) < 9))) { if (u._ikSs) u._ikSs = null; continue; }
      // 12/05 05:50 UTC クラウド 越前一向の持ち主（act bot 携帯 0538 417秒 oku：滝川一益の手（槍）の遠い兵が石段の東の切岸 (6,-20) で行き先 (-1,-9) へ二十秒・態[軽外]★）：
      //   切岸の帯（z −24〜−16・|x| 9 より内）だけは遠い兵（qualityAbstract）も見張り、横へ歩かせる
      const ax = Math.abs(u.pos.x);
      // 11/29 07:50 UTC 同じ持ち主（act bot 携帯 0728 408秒 奥の院：滝川一益の手（槍）の一人が石段の東 (6,-20) で行き先 (1,-9) へ二十秒止まる★）：
      //   (6,-20) は切岸の際の歩ける一点で見張りから外れていた。z −24〜−16 の切岸の帯では、歩ける所に立つ兵も見張る（十二秒一歩半も動かない時だけ歩かせる）
      const ledgeBand = u.pos.z > -24 && u.pos.z < -16;
      if ((ax < 8 && (ax < 3.2 || !ledgeBand && W.walkable(u.pos.x, u.pos.z, W.heightAt(u.pos.x, u.pos.z)))) || ax > 30 || u.pos.z < -46 || u.pos.z > 0) { if (u._ikSs) u._ikSs = null; continue; }
      const m = u._ikSs || (u._ikSs = { x: u.pos.x, z: u.pos.z, t: now, go: false });
      if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1.5) { m.x = u.pos.x; m.z = u.pos.z; m.t = now; continue; }
      if (now - m.t < 12) continue;
      let foe = false;
      // 11/29 07:50 UTC（act bot 携帯 0739 462秒 奥の院：谷筋へ回る手（槍）が (9,-42) で二十秒止まる★・五m 先の敵は逃げる衆徒）：逃げる敵は斬り合いに数えない
      for (const o of rt.army.units) if (o.alive && o.team !== u.team && !o.isStruct && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 6 && Math.abs(o.pos.z - u.pos.z) < 6) { foe = true; break; }
      if (foe) { m.t = now; continue; }
      m.go = true; m.tx = 1.2 + (u.id % 4) * 0.5; m.end = now + 12; m.ab = !!u.qualityAbstract;
      (F._ikSsL || (F._ikSsL = [])).push(u);
    }
  }
  // 12/12 クラウド 越前一向の持ち主（重さ）：毎コマ全員を見ず、横へ寄せている者の並び（F._ikSsL）だけを見る
  const L = F._ikSsL;
  if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const u = L[i], m = u._ikSs;
    if (!m?.go || !u.alive || u.gone) { L.splice(i, 1); continue; }
    const ax = Math.abs(u.pos.x);
    // 11/28 20:35 UTC クラウド 越前一向の持ち主（act bot 携帯 2011 728秒 奥の院：谷筋へ回る手（槍）の一人が石段の下の東 (9,-42) で行き先 (-1,-17) へ二十秒止まる★）：
    //   横へ歩かせても十二秒で筋に着かない（切岸に押し戻される）兵は、本人から二十五m より遠ければ山へ退かせて消す（逃げる一揆の扱いと同じ）
    if (now > m.end && ax > m.tx + 1 && !u.qualityAbstract) {
      const P = rt.player?.u;
      if (P?.pos && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 25 && !ikMieru(rt, u.pos.x, u.pos.z)) { u._ikSs = null; rt.army.despawn(u); continue; }
    }
    if (ax <= m.tx || now > m.end || (u.qualityAbstract && !m.ab)) { u._ikSs = null; u.aiT = 0; continue; }
    u.pos.x -= Math.sign(u.pos.x) * Math.min(ax - m.tx, 2.5 * dt);
  }
}

// 11/28 13:30 UTC クラウド 越前一向の持ち主（act bot 携帯 1311 406秒・1319 376秒 奥の院：本堂に残す谷筋へ回る手（弓）が (8,-26)・(14,-30) に
//   七〜十四人・九〜二十二組重なって二十秒止まる★★。遠くで考えを省く兵（qualityAbstract）は押し合いが効かず、持ち場の一点に積もる）：
//   谷筋へ回る二手の徒歩の兵は、七十cm より近い兵どうしを秒に一・二m で押し離す（四十人ほど・コマごと）。
// 11/28 18:40 UTC 同じ持ち主（act bot 携帯 1826 481秒 奥の院：滝川一益の手（槍）三十人が (13,-34) で二十六組重なって止まる★★・遠くで考えを省く兵24）：
//   滝川一益の手（槍）も同じく押し離す。石段の脇の切岸へ押し出さないよう、押した先が歩けない兵は動かさない（この手だけ）。
function ikFlankSpread(rt, dt) {
  const F = rt.flags, W = rt.army.world;
  const st = 1.2 * Math.min(dt, 0.1);
  for (let bi = 0; bi < 3; bi++) {
    const b = bi === 0 ? F.flankSpear : bi === 1 ? F.flankBow : F.mainSpear;
    const chk = b === F.mainSpear;
    const g = b?.real;
    if (!g || !g.units?.length) continue;
    // 12/12 クラウド 越前一向の持ち主（重さ）：毎コマの並びの作り直しをやめて使い回し、横に七十cm より離れた二人は先に外す
    const al = F._ikSpreadA || (F._ikSpreadA = []); al.length = 0;
    for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.climb && !u.perch && !u.naka && u.pos) al.push(u);
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) {
      const a = al[i], c = al[j];
      let dx = a.pos.x - c.pos.x;
      if (dx >= 0.7 || dx <= -0.7) continue;
      let dz = a.pos.z - c.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= 0.49 || Math.abs(a.pos.y - c.pos.y) > 1.5) continue;
      let d = Math.sqrt(d2);
      if (d < 1e-3) { const r = ((a.id * 7 + c.id * 13) % 628) / 100; dx = Math.cos(r); dz = Math.sin(r); d = 1; }
      const k = Math.min(st, (0.7 - Math.sqrt(d2)) / 2) / d;
      if (chk) {
        const ax = a.pos.x + dx * k, az = a.pos.z + dz * k, cx = c.pos.x - dx * k, cz = c.pos.z - dz * k;
        if (W.walkable(ax, az, W.heightAt(ax, az))) { a.pos.x = ax; a.pos.z = az; }
        if (W.walkable(cx, cz, W.heightAt(cx, cz))) { c.pos.x = cx; c.pos.z = cz; }
        continue;
      }
      a.pos.x += dx * k; a.pos.z += dz * k; c.pos.x -= dx * k; c.pos.z -= dz * k;
    }
  }
}

// 11/28 14:30 UTC クラウド越前一向（act bot 携帯 1410 三本：外堂の段 116秒で本人の討ち取り0〜1・味方は124・「斬り合う相手が少なくて退屈」）：
//   外堂・本堂の段も奥の院の残党と同じく、本人の三十m 内で本人と斬り合っていない守りへの味方の狙いを本人に残す（組の者は一人だけ付く）。
//   命が四割を切ったら譲らない（299秒 山門の前で外堂の弓と薙刀に倒れた件）。兵は足さない。
function ikLeaveHall(rt, dt) {
  const F = rt.flags, me = rt.player.u;
  if (F.mode !== 'attack' || F.ending || (F.step !== 1 && F.step !== 2) || !me?.alive || me.hp < me.maxHp * 0.4) return;
  if ((F._ikLeaveT = (F._ikLeaveT || 0) - dt) > 0) return;
  F._ikLeaveT = 0.25;
  const mine = F._ikLeaveGroups || (F._ikLeaveGroups = []), sq = rt.squadGroups || [];
  mine.length = 0;
  for (const g of rt.army.groups) if (g.team === me.team && g !== me.group) mine.push(g);
  leaveForMe(rt, F.step === 1 ? F.ikkoGezanSpear?.real : F.ikkoHondoMain?.real, mine, sq);
  leaveForMe(rt, F.step === 1 ? F.ikkoGezanBow?.real : F.ikkoHondoBow?.real, mine, sq);
}
function huntPlayer(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  if (!P?.alive) return;
  const weak = P.hp < P.maxHp * 0.4;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.noHunt) continue;
    const mine = g.focus === P;
    if (g.focus && !mine) continue;
    const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    // 11/18 14:40 UTC 持ち主（act bot 1412〜1426：外堂の段の討ち取り0〜1が五回に三回・本人の突きが七分で二十回ほど）：
    //   堂を守る（hold）組も、本人が二十二m 内に来たら本人へ打ちかかる（考えを止めた門・櫓の守りは外す）。離れたら持ち場の考えへ
    const holdNear = g.order === 'hold' && !g.noAI && d < 22;
    if (g.routed || weak || (g.order !== 'attack' && !(holdNear || mine && g.order === 'hold')) || g.isPlayerSquad || g.assault ||
        g.units.some((u) => u.alive && (u.type === 'busho' || u.isLord))) { if (mine) g.focus = null; continue; }
    if (g.order === 'hold') { if (!mine && holdNear) g.focus = P; else if (mine && d > 32) g.focus = null; continue; }
    // 11/18 夜50-06（act bot『斬り合う相手が少なくて退屈』9分で7〜9人・味方の討ち取りは70）：本人を狙う組の輪を三十→四十歩に広げる（深手の間は今のまま寄せない）
    //   命が六割を切ったら、遠い組（三十歩より先）は呼ばない（act bot 475秒 奥の院の衆徒に囲まれ倒れた）
    const far = P.hp > P.maxHp * 0.6 ? 40 : 30;
    if (!mine && d < far) g.focus = P;
    else if (mine && d > far + 10) g.focus = null;
  }
}

// 10/31 mini の点付け：開戦25秒の本人の位置と向きは流すたびに変わり、決まった所に置いた押し合いが画面から外れた。
// 開戦から win 秒の間、本人の前（カメラの向く先）の foeD 歩へ近い敵の組を、allyD 歩へ味方の組を寄せ続け、
// 画面の正面で斬り合わせる。兵は足さず、瞬間移動もしない（歩いて寄る）。時が過ぎたら元の下知へ戻す。
function heroFrontClash(rt, dt, o = {}) {
  const F = rt.flags, P = rt.player.u;
  const H = F._hfc || (F._hfc = { t: 0, t0: rt.t, saved: new Map() });
  if (H.done || (H.t -= dt) > 0) return;
  H.t = 0.5;
  if (rt.t - H.t0 > (o.win ?? 50) || rt.over || F.ending || !P?.alive || (o.active && !o.active(rt))) {
    for (const [g, s] of H.saved) {
      // 逃げ始めた組や、新しい下知を受けた組を古い待機へ戻さない。
      if (g.routed || g.order !== 'hold' || !g.noAI) continue;
      g.order = s.order; g.noAI = s.noAI; g.aggro = s.aggro;
      g.anchor.x = s.x; g.anchor.z = s.z; g.facing = s.facing;
      // 寄せている間に部隊の下知（参道の道のり）が進んだ組は、今の下知へ掛け直す。
      //   開戦前の「待て」へ戻すと、先手の槍が麓で立ち尽くしていた（11/4 check60 一-5）。
      if (g.butai?._route && g.butai.cmd) g.butai.order(g.butai.cmd);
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
      // 職人・僧・里の者や、退く組を斬り合いへ呼び込まない。
      if (g.civ || g.people || g.order === 'flee' || !g.units.some(siegeFighter)) continue;
      if (g.assault || g.siegeAI || g.units.some((u) => u.alive && (u.type === 'busho' || u.isLord || u === rt.flags.nb))) continue;
      const c = g.center(), r = Math.hypot(c.x - x, c.z - z);
      // 塀・柵・門の向こうの組は寄せない（壁に詰まって突っ立つ）
      if (r < (o.reach ?? 70) && !rt.army.wallBetween({ x: c.x, y: P.pos.y, z: c.z }, -1, { x, y: P.pos.y, z })) list.push([r, g]);
    }
    list.sort((a, b) => a[0] - b[0]);
    const out = []; let n = 0;
    for (const [, g] of list) { if (n >= want) break; out.push(g); n += g.count; }
    out.forEach((g, k) => {
      if (!H.saved.has(g)) H.saved.set(g, { order: g.order, noAI: g.noAI, aggro: g.aggro, x: g.anchor.x, z: g.anchor.z, facing: g.facing });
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
// 見張り（山門番・番所・鐘楼・簡易見張り台）。城の物見櫓は置かない（late6-1573-1575-spec 80-96）
const MONOMI_R = { x: 30, z: -34 };   // 右（谷川沿い）を見おろす見張り台
const MONOMI_L = { x: -26, z: -36 };  // 左（森の小道・五箇の里の裏）を見おろす見張り台
const SHORO_POS = { x: 17, z: -45 };  // 外堂の鐘楼（警報の鐘）

const hi = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
// 白山信仰の寺を本願寺の旗で表さない。丸の旗は遊び用の目印。
// 一揆の旗は長島・天王寺と同じ六字名号（南無阿弥陀仏）。紋の無い白地の丸は当時の門徒の旗に無い。
const IKKO = { armor: 0x2a2622, flag: 'namu' };
// 11/6 fixc2103：寺へ逃げ込んだ門徒は素の小袖に鉢巻（織田の足軽と同じ陣笠・桶側胴にしない。越前・木ノ芽峠と同じ作り）。侍だけ暗い腹巻
const IKKO_KOSODE = { kosode: 1, kosodeCol: 0x484339, cloth: 0x34332e, hat: 'hachimaki', sode: false, kote: 0, menpo: 0, doStyle: undefined, haori: 0, horo: 0, ikkiEmono: 1 };   // ikkiEmono：部隊で立つ槍の足軽は竹槍・薙刀（K1538・ikki_emono.js）
const IKKO_SAMURAI = { armor: 0x3a342c, hat: 'hachimaki', lace: 0x5a5040, cloth: 0x4a4236 };
const ODA = { armor: 0x211c18, flag: 'takigawa' };
const ROAD_HOLD = 90;
// 外壁は残し、堂内にいる間だけ目の直前の格子や梁を避ける。
const templeSolid = { value: 0 }, templeHallMaterials = new WeakMap();
function templeHallMaterial(source) {
  if (!templeHallMaterials.has(source)) {
    const mat = cloneRoomNearMaterial(source, templeSolid);
    // 光源を受けない室内部品にも夜の暗さを付ける。灯明の透けと光だまりは残す。
    if (mat.isMeshBasicMaterial && !mat.transparent && mat.colorWrite) mat.color.multiplyScalar(.28);
    templeHallMaterials.set(source, mat);
  }
  return templeHallMaterials.get(source);
}
const TEMPLE_HALL_IDS = ['gezan', 'hondo', 'oku'];
// 右上の目標（番号つき・時と場所と行い）。stages.js の echizen_ikko と同じ字。信長公記巻八の順：
//   十五日の風雨の昼に越前へ入る → その夜、府中の龍門寺に火（山門の段で夜へ）→ 十六日から山狩り（山門が破れて朝へ）。
// 11/6 時の順：十五日は峠越えと府中の夜襲（木ノ芽峠の戦）。山へ逃げた一揆の山狩りは十六日から（信長公記）。
// 11/9：寺攻めの前に山狩りの段（echizen_ikko/yamagari.js）。右上の並びは山狩り＋この五つ
// 12/11 クラウド（kaito_play_1211 の5「戦が始まる前なのに敵が数人いる」）：麓の見張り六人が本人の出だし（0,−202）の二十五m 先（z −174）に立ち、始まった一枚目から
//   敵が目の前にいた（描かずの記録：0秒 25m）。参道を十四m 上（z −160・出だしから四十二m）へ。?k1211ik=0 で前
const IK_1211_OFF = typeof location !== 'undefined' && /[?&]k1211ik=0(&|$)/.test(location.search);
const IK_AIDF_OFF = typeof location !== 'undefined' && /[?&]k1219ia=0(&|$)/.test(location.search);   // 12/19 05:40 続きの段の援けを本人に付ける
const IK826_OFF = typeof location !== 'undefined' && /[?&]ik826=0(&|$)/.test(location.search);   // 12/12 07:15：奥の院の段から塀の撃ち手（K826）を退かせる。?ik826=0 で前
const IK_EDGE_OFF = typeof location !== 'undefined' && /[?&]k1219ie=0(&|$)/.test(location.search);   // 12/19：歩けない切岸に立ち止まった本人を近くの歩ける所へ滑らせる。?k1219ie=0 で前
const TABA_BACK_OFF = typeof location !== 'undefined' && /[?&]ik_tababack=0(&|$)/.test(location.search);   // 12/12 惣門の段：本人より門から遠い竹束を追わせない
// 麓の塊が寺へ上がる道：参道（x 0）の惣門（z −86）・山門（z −6）の口を通る。本人の来た側は南（−z）
const IK_FOLLOW = { back: Math.PI, want: 90, via: (c, to) => { const p = []; if (c.z < -112 && to.z > -108) p.push([0, -118]); if (c.z < -80 && to.z > -84) { if (c.z < -91) p.push([0, -93]); p.push([0, -79]); } if (c.z < -1 && to.z > -4) { if (c.z < -11) p.push([0, -13]); p.push([0, 1]); } if (c.z < 16 && to.z > 22) { p.push([0, 20]); if (to.z > 40) p.push([0, 36]); } return p; } };   // 奥の院へは本堂の裏の山道（BOT_OKU_ROUTE）を通る
const IK_RH_OFF = typeof location !== 'undefined' && /[?&]k1219rh=0(&|$)/.test(location.search);
const IK_HOP_OFF = typeof location !== 'undefined' && /[?&]k1219hop=0(&|$)/.test(location.search);
// 12/19 07:20 UTC クラウド 越前一向の持ち主（act bot 0634 二本目：奥の院の段で付いて来る組が麓 (z −110〜−150) から百五十m 余りを歩くうちに尽き、748秒から本人の四十五m 内の味方0）：
//   奥の院の段だけ、本人から百十m より遠く九十m より下の組を、参道・山道の上で本人の七十m ほど下（本人の見ていない後ろ）へ移してから歩かせる（越前 b_echizen.js の EC_FOLLOW.hop と同じ・兵は足さず減らさず）。?k1219hop=0 で前
const IK_HOP_ROAD = [[0, -150], [-2, -110], [0, -79], [2, -46], [0, -20], [0, 1], [0, 20], [0, 36]];
const IK_CAM_DIR = new THREE.Vector3();
const IK_FOLLOW_OKU = { ...IK_FOLLOW, rehome: 40, rt: null, hop: (c, to, P) => {
  if (IK_HOP_OFF || Math.hypot(c.x - P.x, c.z - P.z) < 110 || c.z > P.z - 90) return null;
  const cam = IK_FOLLOW_OKU.rt?.camera;
  if (cam?.getWorldDirection) { cam.getWorldDirection(IK_CAM_DIR); if (IK_CAM_DIR.z < 0.2) return null; }   // 後ろを見ている時は移さない（目の前に湧かせない）
  let best = null, bd = Infinity;
  for (const [x, z] of IK_HOP_ROAD) { if (z <= c.z + 20 || Math.hypot(x - P.x, z - P.z) < 62) continue; const d = Math.abs(z - (P.z - 70)); if (d < bd) { bd = d; best = { x, z }; } }
  return best;
} };
const IK_OKU_LONE_OFF = typeof location !== 'undefined' && /[?&]k1219iko=0(&|$)/.test(location.search);
// 12/19 18:10 UTC クラウド 越前一向の持ち主（act bot --mobile 1803 POSLOG：奥の院の段 417〜508秒 本人が (-14,33) で『森の残党』『衆徒 山の東 上 二』に
//   一〜二m で寄られ十五m 内に敵六〜十人なのに、印は「参道へ戻る」・札は「敵を追わず、参道へ戻れ」のまま＝背を向けて歩かされ、段3〜6 の討ち 0〜2）：
//   山狩りの段（step 3）だけ、本人を的にした敵か三m 内の敵が六m 内にいる間は、参道へ戻る案内を止め、その敵を印で指す（区域・数・寄せは同じ・?k1219iknf=0 で前）。
const IK_NEARFOE2_OFF = typeof location !== 'undefined' && /[?&]k1219iknf2=0(&|$)/.test(location.search);
const IK_NEARFOE_OFF = typeof location !== 'undefined' && /[?&]k1219iknf=0(&|$)/.test(location.search);
const IK_NEARFOE3_OFF = typeof location !== 'undefined' && /[?&]k1224iknf=0(&|$)/.test(location.search);
function ikOkuNearFoe(rt) {
  const F = rt.flags;
  // 12/24 02:50 UTC クラウド 越前一向の持ち主（act bot --mobile 0242 POSLOG：外堂の段 115〜160秒 本人が参道の脇 (-4,-78) で外堂の守り（薙刀）八〜十四人に
  //   囲まれ命 110→63 まで削られても、印は「参道へ戻る」「外堂への参道」を行き来し、bot も区域の外の敵を拾わず段3 討0）：奥の院と同じく、
  //   門を破った後の外堂・本堂の段でも、打ちかかって来る近い敵を先に拾う（?k1224iknf=0 で前の奥の院だけ）
  const hallStep = !IK_NEARFOE3_OFF && (F.step === 1 && !F.gateSomon?.struct.alive || F.step === 2 && !F.gateSanmon?.struct.alive);
  if (IK_NEARFOE_OFF || F.step !== 3 && !hallStep || F.mode !== 'attack' || F.ending) return null;
  if (rt.t < (F.ikNearFoeAt || 0)) return F.ikNearFoe?.alive && !F.ikNearFoe.fleeing ? F.ikNearFoe : null;
  F.ikNearFoeAt = rt.t + .5;
  const me = rt.player.u, P = me.pos;
  // 12/19 18:50 UTC クラウド 越前一向の持ち主（act bot --mobile 1834 POSLOG：奥の院の段 304〜438秒 本人が森 (-19,11)〜(21,9)〜(-12,26) で
  //   二十五m 内に衆徒三十〜四十人（山の東 上 一 が attack 十六人）なのに、六m の外で寄って来ないため印は「参道へ戻る」と「奥の院へ」を行き来し、
  //   百三十秒 討ち 13 のまま）：的にして来る敵は九m まで、四m 内の敵は的に関わらず拾う（?k1219iknf2=0 で前の六m・三m）
  const wide = !IK_NEARFOE2_OFF;
  let best = null, bd = wide ? 9 : 6;
  for (const e of rt.army.units) {
    if (e.team !== 1 || !e.alive || e.fleeing || e.isStruct || e.woundOut || e.noTarget) continue;
    const dx = e.pos.x - P.x, dz = e.pos.z - P.z;
    if (Math.abs(dx) > bd || Math.abs(dz) > bd) continue;
    const d = Math.hypot(dx, dz);
    if (d < bd && (e.target === me || d < (wide ? 4 : 3)) && (!wide || Math.abs(e.pos.y - P.y) < 3 && !rt.army.wallBetween(P, -1, e.pos))) { bd = d; best = e; }
  }
  F.ikNearFoe = best;
  return best;
}
const IK_HONDO_LONE_OFF = typeof location !== 'undefined' && /[?&]k1227ikhl=0(&|$)/.test(location.search);
const IK_GEZAN_LONE_OFF = typeof location !== 'undefined' && /[?&]k1227ikgl=0(&|$)/.test(location.search);
function ikOkuLone(rt) {
  const F = rt.flags, u = rt.player?.u;
  F._ikLoT = rt.t + 1;
  if (!u?.pos) return;
  let e6 = 0, e12 = 0, a10 = 0;
  // 12/27 08:40 UTC クラウド 越前一向の持ち主（act bot --mobile 0720：182秒 外堂の段 (-5,-74) で本人だけ味方より前へ出て外堂の守り（薙刀）七人に
  //   十五秒囲まれ退けず倒れた・0755-2 の足跡でも同じ形〔六m 内七人・味方十m 内一人〕）：奥の院だけだった「独りで囲まれた時の一太刀を四割」を、
  //   惣門を破った後の外堂の段にも効かせる（兵の数・強さの既定・湧き・描く物は同じ。味方が三人寄れば戻る・?k1227ikgl=0 で前）
  const gezanLone = !IK_GEZAN_LONE_OFF && F.step === 1 && F.gateSomon && !F.gateSomon.struct?.alive;
  // 12/27 11:20 UTC クラウド 越前一向の持ち主（act bot --mobile 1100：山門を破った後の本堂の段 283〜319秒、本人が本堂の前 (-3,-1) で
  //   本堂の衆徒（鉄砲）・大滝寺の衆徒・奥の院の衆徒の十四〜十八人に独りで囲まれ、命 105→0 で倒れた＝外堂と同じ形で本堂の段だけ和らげが無かった）：
  //   山門を破った後の本堂の段にも同じ和らげを効かせる（兵の数・強さの既定・湧き・描く物は同じ。味方が三人寄れば戻る・?k1227ikhl=0 で前）
  const hondoLone = !IK_HONDO_LONE_OFF && F.step === 2 && F.gateSanmon && !F.gateSanmon.struct?.alive;
  const on = u.alive && !F.ending && (F.ikOku || rt.phase === 'oku' || gezanLone || hondoLone);
  if (on) for (const q of rt.army.units) {
    if (!q.alive || q.gone || q.isStruct || q.civ || q === u) continue;
    const dx = Math.abs(q.pos.x - u.pos.x), dz = Math.abs(q.pos.z - u.pos.z);
    if (q.team !== u.team && !q.fleeing && dx < 12 && dz < 12) { if (dx < 6 && dz < 6) e6++; e12++; }
    else if (q.team === u.team && dx < 10 && dz < 10) a10++;
  }
  // 12:55 act bot 1235 の二本（702秒・1286秒で倒れた）：十四〜二十五m の弓・侍に削られ、六m 内の四人を越えず和らげに入らなかった→十二m 内の敵が六人より多い時も入れる
  const lone = on && (e6 > 4 || e12 > 6) && a10 < 3;
  for (const g of rt.army.groups) {
    if (g.team === u.team || !g.units) continue;
    const near = lone && g.units.some((q) => q.alive && Math.abs(q.pos.x - u.pos.x) < 30 && Math.abs(q.pos.z - u.pos.z) < 30);
    if (near && !g._ikLo) { g._ikLo = g.dmgMult ?? 1; g.dmgMult = g._ikLo * 0.4; }
    else if (!near && g._ikLo) { g.dmgMult = g._ikLo; g._ikLo = 0; }
  }
}
const IK_WATCH_LOW_Z = typeof location !== 'undefined' && /[?&]k1211ik=0(&|$)/.test(location.search) ? -174 : -160;
const IKKO_GOALS = ['十六日の昼、竹束に続き惣門を掛矢で破る', '惣門の先の外堂を味方と押さえる', 'その夜、石段の上の山門を掛矢で破る', '十七日の朝、本堂を味方と押さえる', '奥の院の森で、味方と一揆を狩り出す'];
const TEMPLE_HALL_NAMES = { gezan: '外堂', hondo: '本堂', oku: '奥の院' };
// 坊は参道の西に寄せ、中央の道を兵と遊び手に共用する。
const OUTER_ROUTE = SANDO.slice(1, 5);
const INNER_ROUTE = SANDO.slice(4);
const BOT_SOMON_ROUTE = OUTER_ROUTE.slice(0, 3);
const BOT_SANMON_ROUTE = INNER_ROUTE.slice(0, 3);
const BOT_OKU_ROUTE = [[0, 20], [0, 36], [0, 55]];
// 平場の横へ押し出された時は、下の門口から入り直す。直前の坂だけでは切岸に遮られる。
const HALL_ENTRY_ROUTES = [SANDO.slice(0, 5), SANDO, [...SANDO, ...BOT_OKU_ROUTE.slice(1)]];
const GATE_ENTRY_ROUTES = [SANDO.slice(0, 4), SANDO.slice(0, 7)];
const GUARD_UPPER_ROUTE = [[0, 20], [0, 36], ...OKU_ROAD];
const OUTER_POS = { x: 2, z: -46 };
const INNER_POS = { x: 0, z: 20 };
const OKU_POS = { x: 0, z: 55 };
// 五箇の紙漉きと山麓・山上の堂は由緒に基づく。民の居所と避難路は地形に合わせた補完。
// https://okamoto-ootakijinja.jp/
// 紙の里の西縁から麓へ。寄せ手の参道・谷川・閉じた山門を通らない。
const PEOPLE_FOOT_ROUTE = [[-58, -174], [-60, -196], [-70, -218]];
const PEOPLE_TEMPLE_ROUTE = [[-20, -38], [-20, -60], [-26, -108], [-30, -150], ...PEOPLE_FOOT_ROUTE];
const PEOPLE_UPPER_ROUTE = [[0, 60], ...OKU_ROAD.slice(1), [-52, 144], [-70, 212]];
const PEOPLE_BANDS = [
  { x: -58, z: -155, kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'],
    route: PEOPLE_FOOT_ROUTE.map(([x, z]) => ({ x, z })) },
  { x: -54, z: -195, kinds: ['merchant', 'townsman', 'woman', 'child'],
    route: [[-60, -202], [-70, -218]].map(([x, z]) => ({ x, z })) },
  { x: -11, z: -51, mode: 'inside', kinds: ['monk', 'monk', 'elder'],
    route: [[-18, -51], ...PEOPLE_TEMPLE_ROUTE.slice(1)].map(([x, z]) => ({ x, z })) },
  { x: -10, z: 55, mode: 'inside', kinds: ['monk', 'woman', 'child'],
    route: [[-4, 55], ...PEOPLE_UPPER_ROUTE].map(([x, z]) => ({ x, z })) },
];
const PEOPLE_PATHS = PEOPLE_BANDS.map((b) => [[b.x, b.z], ...b.route.map((p) => [p.x, p.z])]);
// 提灯は初めに組み、形と材質を寺と里で使い回す。新しい光源は増やさない。
let lanternBody, lanternRim, lanternPaper, lanternWood, templeUmaMat, templeUmaLashingGeo, templeUmaRope;
function templeLantern(rt, x, z) {
  if (!lanternBody) {
    lanternBody = new THREE.CylinderGeometry(.18, .18, .42, 8);
    lanternRim = new THREE.CylinderGeometry(.2, .2, .04, 8);
    lanternPaper = new THREE.MeshBasicMaterial({ color: 0xffd99a });
    // 戸口で目線が灯りへ寄った時だけ紙を抜く。白い面で戦場を覆わない。
    // 全ての提灯で一つの材質を使い、灯りや柱の位置は変えない。
    lanternPaper.onBeforeCompile = (shader) => {
      shader.vertexShader = 'varying float vTempleLanternDistance;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\nvTempleLanternDistance = length(mvPosition.xyz);');
      shader.fragmentShader = 'varying float vTempleLanternDistance;\n' + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vTempleLanternDistance < 0.7) discard;');
    };
    lanternPaper.customProgramCacheKey = () => 'templeLanternNear';
    lanternWood = new THREE.MeshLambertMaterial({ color: 0x493823 });
  }
  lanternPaper.color.setHex(templeNight ? 0xffd99a : 0x8a8270);
  const y = rt.world.heightAt(x, z) + 1.9;
  const body = new THREE.Mesh(lanternBody, lanternPaper);
  body.position.set(x, y, z); rt.scene.add(body);
  for (const dy of [-.22, .22]) {
    const rim = new THREE.Mesh(lanternRim, lanternWood);
    rim.position.set(x, y + dy, z); rt.scene.add(rim);
  }
  // 道端の提灯には台と吊り腕を付け、灯りだけが宙に浮かないようにする。
  if (!templePoleGeo) templePoleGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  const post = new THREE.Mesh(templePoleGeo, lanternWood);
  post.position.set(x + .3, y - .85, z); post.scale.set(.035, 2.1, .035);
  const arm = new THREE.Mesh(templePoleGeo, lanternWood);
  arm.rotation.z = Math.PI / 2; arm.position.set(x + .15, y + .22, z);
  arm.scale.set(.025, .36, .025);
  rt.scene.add(post, arm);
  // 火芯は紙の内に収め、夜だけ灯す。昼と翌朝は紙の色だけでなく炎と照りも消す。
  rt.world.addFire(x, z, { torch: true, nightOnly: true, h: 1.87, size: .08, smoke: false,
    lightRadius: 4, lightStrength: .7 });
}
// 11/01 点付け「建物が箱で平ら」：遠見の堂の瓦・板壁と石灯籠の石肌を、小さなキャンバスの絵一枚ずつで描く（初めに一度だけ。使い回す）。
let templeTexCache;
function templeTex() {
  if (templeTexCache) return templeTexCache;
  const mk = (w, h, draw, rx, ry) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rx, ry);
    return t;
  };
  // 本瓦：丸瓦の列（中が照り、両脇が陰）と、段ごとの重なりの影
  const tile = mk(64, 64, (g, w, h) => {
    for (let x = 0; x < w; x++) {
      const k = Math.cos(((x % 16) / 16 - .5) * Math.PI);
      const v = Math.round(110 + 120 * k * k);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h);
    }
    for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + 3, w, 2); }
  }, 22, 6);
  // 板壁：縦板の目地・板ごとの色むら・貫・上の軒の影
  const wall = mk(128, 64, (g, w, h) => {
    for (let x = 0; x < w; x += 8) { const v = 150 + ((x * 37) % 50); g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x, 0, 8, h); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, 0, 1, h); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 22, w, 5); g.fillStyle = 'rgba(255,230,200,.15)'; g.fillRect(0, 21, w, 1);
    const eave = g.createLinearGradient(0, 0, 0, 20); eave.addColorStop(0, 'rgba(0,0,0,.8)'); eave.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = eave; g.fillRect(0, 0, w, 20);
  }, 3, 1);
  // 石灯籠の石肌：風化の斑と苔
  const stone = mk(64, 64, (g, w, h) => {
    g.fillStyle = 'rgb(200,196,186)'; g.fillRect(0, 0, w, h);
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 200; i++) { const x = rnd() * w, y = rnd() * h, s = 1 + rnd() * 3;
      const v = rnd() < .5 ? 90 : 230;
      g.fillStyle = rnd() < .12 ? `rgba(90,100,70,${.1 + rnd() * .12})` : `rgba(${v},${v - 4},${v - 12},${.08 + rnd() * .12})`;
      g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); }
  }, 1, 1);
  return (templeTexCache = { tile, wall, stone });
}
function weatherToro(mesh) {
  if (!mesh) return;
  mesh.material.map = templeTex().stone; mesh.material.color.setHex(0x6b665c); mesh.material.needsUpdate = true;
}
// 石灯籠と提灯の火は夜だけ。風雨の昼と十六日の朝に、火袋が黄色い板のように光らない（11/6 時代考証）。
let toroGlowMat = null, templeNight = false;
function templeToro(rt, spots) {
  const mesh = ishidoro(rt, spots);
  weatherToro(mesh);
  if (!mesh) return;
  if (!toroGlowMat) toroGlowMat = new THREE.MeshBasicMaterial({ color: 0xffa94a });
  toroGlowMat.visible = templeNight;
  // 火袋の窓の奥だけを灯す（石の箱の内に収め、表へ板を出さない）
  const glow = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .14, .3), toroGlowMat, spots.length), m = new THREE.Object3D();
  spots.forEach(([x, z, r = 0], i) => { m.position.set(x, rt.world.heightAt(x, z) - .04 + 1.5, z); m.rotation.set(0, r, 0); m.updateMatrix(); glow.setMatrixAt(i, m.matrix); });
  rt.scene.add(glow);
}
let farGlowMats = [];
function templeNightLights(night) {
  templeNight = night;
  if (toroGlowMat) toroGlowMat.visible = night;
  // 11/6 kaito：昼の遠見の本堂が、金の角と光る窓の天守に見えた。篝火と灯明の発光は夜だけ。
  for (const m of farGlowMats) m.visible = night;
  if (lanternPaper) lanternPaper.color.setHex(night ? 0xffd99a : 0x8a8270);
}
// 露天の松明と篝火は雨で弱まる。堂の焼き討ちの火とは分ける。
function templeRainTorches(world) {
  const wet = Math.max(0, Math.min(1, world.rainLevel || 0));
  for (const fire of world.fires) {
    if (!fire.torch && !fire.nightOnly) continue;
    fire.templeDrySize ??= fire.size;
    fire.templeDryLight ??= fire.lightStrength ?? 6;
    const strength = 1 - wet * .75;
    fire.size = fire.templeDrySize * strength;
    // 共通の更新は炎の大きさから灯りを求めない。雨で小さくなった火の照りも弱める。
    fire.lightStrength = fire.templeDryLight * strength * strength;
  }
}
// この寺だけの石段。踏面と暗い蹴上げを分け、斜面の下まで石を埋めて隙間を塞ぐ。
let templeStoneGeo, templeStoneFar, templeStoneMats, templePoleGeo;
function templeSteps(W, ax, az, bx, bz, width = 3.2) {
  if (!templeStoneGeo) {
    // 平らな踏面を残し、縁だけ削った石を全段で共用する。
    // 11/19 K374 クラウド12（三角の数・石段 1800個×192三角）：十八 m より遠い石は、同じ削りの縁で分割を二つにした形（48三角）
    const roundBox = (seg) => {
      const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg), pos = g.attributes.position;
      const v = new THREE.Vector3(), core = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i); core.copy(v).clampScalar(-.46, .46);
        v.sub(core).normalize().multiplyScalar(.04).add(core);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      // 11/21 K564 クラウド越前一向（draw_probe 200・330秒）：面ごとの二つの材質で一つの石段が六回描かれ（影も六回）、
      //   石段三本で一コマ四十回ほど。踏面の明るさは頂点の色に移し、一つの材質・一回で描く（色は前の踏面 aaa797・蹴上げ 929084 の比）
      // K1756-70（文句表 大滝寺：石段が黒い大きな板の坂に見える）：踏面 1.13・蹴上げ 1.0 では夜と雨で明暗が無く、段の切れ目が読めなかった。
      //   蹴上げと脇の面を暗く、踏面を明るくして段の縁を出す（形・三角・描く回数は同じ・?k1756b1=0 で前）
      const k1756 = !/[?&]k1756b1=0(&|$)/.test(globalThis.location?.search || '');
      const col = new Float32Array(pos.count * 3).fill(k1756 ? .5 : 1), top = g.groups[2], tc = k1756 ? 1.45 : 1.13;
      for (let k = top.start; k < top.start + top.count; k++) { const i = g.index.getX(k); col[i * 3] = tc; col[i * 3 + 1] = tc; col[i * 3 + 2] = tc - .01; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.clearGroups();
      return g;
    };
    templeStoneGeo = roundBox(4); templeStoneFar = roundBox(2);
    templeStoneMats = new THREE.MeshLambertMaterial({ color: 0x929084, emissive: 0x292821, map: stoneTex(), vertexColors: true });
  }
  // 下端を一歩ぶん坂へ延ばす。門直後の切岸に高い最初の段を残さない。
  const approach = Math.hypot(bx - ax, bz - az);
  ax -= (bx - ax) / approach * .8; az -= (bz - az) / approach * .8;
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  const ux = dx / len, uz = dz / len;
  // 中心線だけでなく、実際に描く踏面の全幅で段差を測る。
  // 三角形の山肌が横へ傾く所も、一段を二十センチ以内へ分ける。
  let n = Math.max(2, Math.ceil(len / .5)), tops;
  for (let pass = 0; pass < 6; pass++) {
    tops = new Float64Array(n);
    const depth = len / n;
    let rise = 0;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, cx = ax + dx * t, cz = az + dz * t;
      let top = -Infinity;
      for (let j = 0; j <= 4; j++) for (const end of [-1, 0, 1]) {
        const offset = (j / 4 - .5) * width;
        top = Math.max(top, W.heightAt(cx + uz * offset + ux * end * depth / 2,
          cz - ux * offset + uz * end * depth / 2));
      }
      tops[i] = top + .12;
      if (i) rise = Math.max(rise, Math.abs(tops[i] - tops[i - 1]));
    }
    if (rise <= .2 || pass === 5) break;
    n *= Math.ceil(rise / .2);
  }
  const depth = len / n;
  const steps = new THREE.InstancedMesh(templeStoneGeo, templeStoneMats, n * 4);
  const stone = new THREE.Object3D(), color = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, cx = ax + dx * t, cz = az + dz * t;
    const front = W.heightAt(cx - ux * depth / 2, cz - uz * depth / 2);
    const back = W.heightAt(cx + ux * depth / 2, cz + uz * depth / 2);
    const top = tops[i];
    // 描いた踏面を足場にもする。斜面だけを歩くと兵の腰まで石へ埋まる。
    addDeck({ cx, cz, rot: Math.atan2(dx, dz), x0: -width / 2, x1: width / 2,
      z0: -depth / 2, z1: depth / 2, y: top + .016, pad: .01, name: '寺の石段' });
    for (let j = 0; j < 4; j++) {
      // 縦の目地を一段おきにずらす。端は石段の幅にそろえ、石の数は増やさない。
      const joint = i % 2 ? .1 : 0;
      const left = j === 0 ? -.5 : j / 4 - .5 + joint;
      const right = j === 3 ? .5 : (j + 1) / 4 - .5 + joint;
      const stoneWidth = (right - left) * width;
      const offset = (left + right) * width / 2;
      const x = cx + uz * offset, z = cz - ux * offset;
      let bottom = Math.min(front, back, W.heightAt(x, z));
      // 石の四隅も地面へ埋め、坂の下側に浮く縁を残さない。
      for (const side of [-1, 1]) for (const end of [-1, 1]) {
        bottom = Math.min(bottom, W.heightAt(x + uz * side * stoneWidth / 2 + ux * end * depth / 2,
          z - ux * side * stoneWidth / 2 + uz * end * depth / 2));
      }
      bottom -= .3;
      // 切石を一直線の板に見せず、踏面の差は二センチ未満に収める。
      const stoneTop = top + ((i * 13 + j * 7) % 5 - 2) * .008;
      stone.position.set(x, (stoneTop + bottom) / 2, z);
      stone.rotation.y = Math.atan2(dx, dz);
      stone.scale.set(stoneWidth - .012, stoneTop - bottom, depth - .008);
      stone.updateMatrix(); steps.setMatrixAt(i * 4 + j, stone.matrix);
      color.setScalar(.88 + ((i * 7 + j * 3) % 5) * .03);
      steps.setColorAt(i * 4 + j, color);
    }
  }
  steps.castShadow = steps.receiveShadow = true;
  if (W.scene) instLod(W.scene, steps, templeStoneFar.clone());
  return steps;
}
// 参道の口の木の鳥居（明神鳥居。風雨に黒ずんだ檜の丸柱・反った笠木・貫・額束）。柱だけを当たりにする。
function templeTorii(W, x, z) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: .85, map: woodTex() });
  const dark = new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: .7 });
  const g = new THREE.Group(), y0 = W.heightAt(x, z);
  const add = (geo, mat, px, py, pz, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.z = rz; m.castShadow = m.receiveShadow = true; g.add(m); };
  const H = 5.3, half = 2.7;
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(.26, .32, H, 12), wood, s * half, H / 2, 0, s * .03);
    add(new THREE.CylinderGeometry(.42, .46, .5, 12), dark, s * half, .25, 0);   // 根巻
    solidCircle(x + s * half, z, .4);
  }
  add(new THREE.BoxGeometry(6.8, .3, .46), wood, 0, H - .9, 0);          // 貫
  add(new THREE.BoxGeometry(.5, .9, .3), dark, 0, H - .3, 0);            // 額束
  add(new THREE.BoxGeometry(7.5, .32, .58), wood, 0, H + .25, 0);        // 島木
  add(new THREE.BoxGeometry(7.7, .3, .68), dark, 0, H + .55, 0);         // 笠木
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(1.5, .3, .72), dark, s * 4.4, H + .68, 0, s * .2);   // 反り
  g.position.set(x, y0 - .05, z);
  return g;
}
// K564（iPhone 高の描く回数）：提灯の紙・縁・台と吊り腕、馬防ぎの木組みは一本ずつ場へ置いていた（200秒で百十本・一本一回の描き）。
//   置いた後は動かさないので、材質と影の有無ごとに一つの形へ束ねる（見た目・位置は同じ）。
function bakeTempleWood(rt) {
  const geos = new Set([templePoleGeo, lanternRim, lanternBody].filter(Boolean));
  const mats = new Set([lanternWood, lanternPaper].filter(Boolean));
  const groups = new Map();
  for (const o of rt.scene.children) {
    if (!o.isMesh || o.isInstancedMesh || o.children.length || !geos.has(o.geometry) || !mats.has(o.material) || !o.visible) continue;
    const k = (o.material === lanternWood ? 'w' : 'p') + (o.castShadow ? 's' : '');
    (groups.get(k) || groups.set(k, []).get(k)).push(o);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const parts = list.map((o) => { o.updateMatrix(); return o.geometry.clone().applyMatrix4(o.matrix); });
    const geo = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    if (!geo) continue;
    const m = new THREE.Mesh(geo, list[0].material);
    m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow;
    for (const o of list) rt.scene.remove(o);
    rt.scene.add(m);
  }
}
// 僧兵の指物には共用の背竿が無い。この戦だけ旗の左端に竿と横手を付ける。
function templeFlagPoles(b) {
  if (!templePoleGeo) templePoleGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  for (const u of b.real?.units || []) {
    const flag = u.flag;
    if (!flag || flag.userData.templePole) continue;
    flag.userData.templePole = true;
    const mat = lanternWood || (lanternWood = new THREE.MeshLambertMaterial({ color: 0x493823 }));
    const top = flag.position.y + .36 * flag.scale.y;
    // 旗の子にして、旗の拡大を打ち消す。裹頭や袖の動きに干渉しない。
    // 共用の布は横幅の中心でなく、左端が原点。竿をその端へ結ぶ。
    // K564：竿と横手は一本ずつ描いていた（僧兵三十三人で六十六回＋影）。同じ寸法の旗どうしで一つの形を使い回し、一人一回にする。
    const sx = flag.scale.x, sy = flag.scale.y, sz = flag.scale.z, py = flag.position.y;
    const key = [sx, sy, sz, py].map((v) => v.toFixed(3)).join(',');
    let geo = templeFlagPoleGeos.get(key);
    if (!geo) {
      const pole = new THREE.Object3D();
      pole.position.set(0, ((top + .85) / 2 - py) / sy, 0);
      pole.scale.set(.018 / sx, (top - .85) / sy, .018 / sz);
      const bar = new THREE.Object3D();
      bar.rotation.z = Math.PI / 2;
      bar.position.set(.18, .36, 0);
      bar.scale.set(.015 / sy, .4, .015 / sz);
      const parts = [pole, bar].map((o) => { o.updateMatrix(); return templePoleGeo.clone().applyMatrix4(o.matrix); });
      geo = mergeGeometries(parts);
      for (const g of parts) g.dispose();
      templeFlagPoleGeos.set(key, geo);
    }
    const poles = new THREE.Mesh(geo, mat);
    poles.castShadow = true;
    flag.add(poles);
  }
}
const templeFlagPoleGeos = new Map();
// 外どうしの移動でも、途中に堂があれば軒の角を回る。
// 壁と柵の細道から敵へ向かう時に、壁へ直進し続けない。
function templeHallBetween(army, from, to) {
  let nearest = 1, hall = null;
  if (!army.world.templeHalls) return null;
  for (const b of army.world.templeHalls) {
    if (!b.struct.alive) continue;
    const I = b.I, lv = I.levels[0];
    const fx = from.x - I.x, fz = from.z - I.z;
    const dx = to.x - from.x, dz = to.z - from.z;
    let lo = 0, hi = 1;
    for (let axis = 0; axis < 2; axis++) {
      const start = axis ? fx * I.s + fz * I.c : fx * I.c - fz * I.s;
      const delta = axis ? dx * I.s + dz * I.c : dx * I.c - dz * I.s;
      const half = (axis ? lv.d : lv.w) / 2 + .3;
      if (Math.abs(delta) < .000001) {
        if (Math.abs(start) > half) { hi = -1; break; }
      } else {
        const a = (-half - start) / delta, c = (half - start) / delta;
        lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c));
        if (lo > hi) break;
      }
    }
    if (lo <= hi && hi >= 0 && lo < nearest) { nearest = lo; hall = I; }
  }
  return hall;
}
// 開いた門でも、横へ広がった持ち場へ直進すると左右の柵に突き当たる。
// 門を横切る兵だけ、手前から中央へ寄せて通す。入れ物は兵ごとに使い回す。
function templeOpenGateWay(army, u, goal) {
  if (u.isPlayer || u.fleeing) return goal;
  let nearest = Infinity, gate = null, side = 0;
  for (const st of army.templeGates || []) {
    if (st.alive) continue;
    const x = (st.seg[0] + st.seg[2]) / 2, z = (st.seg[1] + st.seg[3]) / 2;
    const from = u.pos.z - z, to = goal.z - z;
    if (from * to >= 0 || Math.abs(from) >= nearest) continue;
    const crossX = u.pos.x + (goal.x - u.pos.x) * -from / (to - from);
    if (Math.abs(crossX - x) <= 1.4) continue;
    nearest = Math.abs(from); gate = st; side = from < 0 ? -1 : 1;
  }
  if (!gate) return goal;
  const x = (gate.seg[0] + gate.seg[2]) / 2, z = (gate.seg[1] + gate.seg[3]) / 2;
  const point = u._templeGateWay || (u._templeGateWay = { x: 0, y: 0, z: 0 });
  point.x = x;
  point.z = z + (Math.abs(u.pos.x - x) > 1.2 ? side : -side) * 3;
  point.y = army.world.heightAt(point.x, point.z);
  return point;
}
// 11/18 クラウド持ち主：平場の柵の外の兵が、柵越しの行き先へまっすぐ押して20秒止まった
//   （act bot 199秒：麓の後備えが外堂の東の柵の外 (37,-77) で行き先 (16,-52) の手前に詰まる）。
//   堂も門も間に無く柵だけが塞ぐ時は、道が柵を抜ける口（参道・谷道・森道の切れ目）の手前と奥を経て回す。
const RIM_PASS = (() => {
  const out = [];
  for (const k of ECHIZEN_IKKO_PLAN.kuruwa) for (let i = 0; i < k.poly.length; i++) {
    const [ax, az] = k.poly[i], [bx, bz] = k.poly[(i + 1) % k.poly.length];
    for (const pts of TEMPLE_ROADS) for (let j = 1; j < pts.length; j++) {
      const [px, pz] = pts[j - 1], [qx, qz] = pts[j];
      const rx = qx - px, rz = qz - pz, ex = bx - ax, ez = bz - az, den = rx * ez - rz * ex;
      if (Math.abs(den) < 1e-6) continue;
      const t = ((ax - px) * ez - (az - pz) * ex) / den, s = ((ax - px) * rz - (az - pz) * rx) / den;
      if (t < 0 || t > 1 || s < 0 || s > 1) continue;
      const len = Math.hypot(rx, rz), cx = px + rx * t, cz = pz + rz * t;
      for (const f of [-3, 3]) out.push({ x: cx + rx / len * f, y: 0, z: cz + rz / len * f, botRadius: .35 });
    }
  }
  return out;
})();
function rimCrossed(a, b) {
  for (const k of ECHIZEN_IKKO_PLAN.kuruwa) for (let i = 0; i < k.poly.length; i++) {
    const [ax, az] = k.poly[i], [bx, bz] = k.poly[(i + 1) % k.poly.length];
    const rx = b.x - a.x, rz = b.z - a.z, ex = bx - ax, ez = bz - az, den = rx * ez - rz * ex;
    if (Math.abs(den) < 1e-6) continue;
    const t = ((ax - a.x) * ez - (az - a.z) * ex) / den, s = ((ax - a.x) * rz - (az - a.z) * rx) / den;
    if (t >= 0 && t <= 1 && s >= 0 && s <= 1) return true;
  }
  return false;
}
function templeRimWay(army, u, goal) {
  if (u.isPlayer || u.fleeing) return goal;
  const R = u._templeRim || (u._templeRim = { at: -1, gx: 0, gz: 0, p: null });
  const now = army.world.time;
  if (now < R.at && Math.hypot(R.gx - goal.x, R.gz - goal.z) < 2) {
    if (R.p && Math.hypot(u.pos.x - R.p.x, u.pos.z - R.p.z) > 1.2) return R.p;
    if (!R.p) return goal;
  }
  R.at = now + 1; R.gx = goal.x; R.gz = goal.z; R.p = null;
  // 平場の縁をまたぐ時だけ回す（谷や森の岩・竹束に阻まれた兵まで寺の口へ引き寄せない）。
  if (!rimCrossed(u.pos, goal)) return goal;
  let best = Infinity;
  for (const c of RIM_PASS) {
    const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z);
    if (d < 1.2 || d > 60) continue;
    const score = d + Math.hypot(c.x - goal.x, c.z - goal.z);
    if (score >= best) continue;
    c.y = army.world.heightAt(c.x, c.z);
    if (army.wallBetween(u.pos, -1, c) || army.wallBetween(c, -1, goal)) continue;
    best = score; R.p = c;
  }
  return R.p || goal;
}
// 11/18 クラウド持ち主：山門の石段（幅3.2m）の脇の切岸にいる槍が、石段の上の門前 (0,-9) へ斜めに登ろうとして20秒止まった
//   （act bot 0125・0128：(6,-20)・(9,-42)）。行き先が石段の上の筋なら、石段の外の兵は先に石段の足もとか、同じ高さの石段の上へ寄せる。
const TEMPLE_STAIRS = [{ z0: -34, z1: -4 }, { z0: 20, z1: 44 }];
// 11/18 03:50 UTC 持ち主（act bot 0339：330秒 石段の脇の切岸 (6,-20) の槍が、真横の石段 (0,-19) へ寄れず20秒止まった）：
//   真横の一歩が切岸に当たる時は、斜面を下って石段の足もとへ回す。
function stairSideClear(W, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .5);
  for (let k = 1; k < n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (!W.walkable(x, z, W.heightAt(x, z))) return false; }
  return true;
}
// 11/28 18:40 UTC クラウド 越前一向の持ち主（K582：act bot 携帯 1817 659秒 続きの段『滝の前の殿』：本人が奥の院の平場 (10,70) から
//   段の行き先 (2,11) へまっすぐ下ろうとして平場の縁の切岸（z 33〜40・石段の脇）に当たり「前へ進めない」★★）：
//   石段の上の平場から下の行き先へ下る時、まっすぐの線が切岸に当たるなら、先に石段の上の口 (0, 石段の上+1) へ寄せる（本人も兵も）。
const IK_SD_ON = !(typeof location !== 'undefined' && /[?&]k1225iksd=0(&|$)/.test(location.search));
function templeStairDown(u, goal, W) {
  if (!W || u.fleeing || Math.abs(u.pos.x) <= 1.4 || Math.abs(u.pos.x) > 40) return null;
  for (const s of TEMPLE_STAIRS) {
    if (s.z0 < 0) continue;   // 奥の院の石段だけ（山門の石段の上は門と塀の案内に任せる）
    // 12/25 15:10 UTC クラウド 越前一向の持ち主（act bot --mobile POSLOG_X 1443 の 669〜706秒・1209 も同じ所：終の逆寄せの二十余人が台の縁 (-8〜-10,40)（高さ 98〜99）から
    //   切岸の下の本人 (-7,36)（高さ 93）へ真南に押して切岸に当たり、六m 内に十四人いて四十秒討4。下限 z43 のため台の縁の兵は回されなかった。図 _eikko_okuprobe.mjs）：
    //   台の縁の西（x <−5・z 39.5〜43）の兵も見て、まっすぐの線が切岸に当たるなら石段の脇の坂の上 (-3,41) へ寄せてから下ろす（本人は今まで通り）。?k1225iksd=0 で前
    const west = IK_SD_ON && !u.isPlayer && u.pos.x < -5 && u.pos.z < s.z1 - 1;
    if (u.pos.z < (west ? 39.5 : s.z1 - 1) || u.pos.z > s.z1 + 60 || goal.z > s.z1 - 3) continue;
    // 線の調べ（半m ごとの歩ける調べ）は一人に半秒に一度だけ（兵の数が多い奥の院の段で重くしない）
    const q = u._templeStairDn || (u._templeStairDn = { x: 0, z: 0, botRadius: .6, at: -1, on: false });
    const now = W.time || 0;
    if (now >= q.at) { q.at = now + .5; q.on = !stairSideClear(W, u.pos.x, u.pos.z, goal.x, goal.z); }
    if (!q.on) return null;
    if (west) { q.x = -3; q.z = 41; } else { q.x = 0; q.z = s.z1 + 1; }
    return q;
  }
  return null;
}
// 11/28 21:20 UTC クラウド 越前一向の持ち主（K582：act bot 携帯 2111 643秒 奥の院の段：本人が石段の西の斜面 (-13,33) から
//   上の平場の行き先 (-4,62) へまっすぐ上ろうとして平場の縁の切岸に当たり「前へ進めない」★★）：
//   下りの templeStairDown の逆。石段の脇の斜面から上の平場へ上る時、まっすぐの線が切岸に当たるなら、石段の上の口へ寄せる
//   （横の一歩が石段まで通れば石段の上り口の少し上、通らなければ石段の足もと）。本人も兵も。
// 12/26 21:45 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 2057-2 の 681秒★★16回：続きの段『滝の前の殿』で本人が切岸の下 (-13,32) から
//   台の西の縁に立つ殿 (-12,40) へ八m を歩けず押し付き、段が六百十六秒続いた。台の上の行き先は z 40 より北だけを見ていたので、縁ちょうど（z 38.5〜40）の殿へは
//   石段へ回す案内が掛からず、印も本人も切岸へまっすぐ向かっていた）：台の縁（z 38.5 より北）の行き先も石段から上らせ、石段の上の本人も上り切らせる（?k1226iksu=0 で前）
const IK_SU_OFF = typeof location !== 'undefined' && /[?&]k1226iksu=0(&|$)/.test(location.search || '');
const IK_OKU_TOPZ = IK_SU_OFF ? 40 : 38.5;
function templeStairUp(u, goal, W) {
  if (!W || u.fleeing || Math.abs(u.pos.x) <= 1.4 || Math.abs(u.pos.x) > 40) return null;
  for (const s of TEMPLE_STAIRS) {
    if (s.z0 < 0) continue;   // 奥の院の石段だけ
    // 11/29 07:40 UTC：台の上（z 40 より北・|x| 20 の内）へ上げた行き先も、石段から上る（下の okuLedgeGoal）
    if (u.pos.z < s.z0 - 16 || u.pos.z > s.z1 || goal.z < s.z1 + 3 && !(goal.z > IK_OKU_TOPZ && Math.abs(goal.x) < 20)) continue;
    const q = u._templeStairUp || (u._templeStairUp = { x: 0, z: 0, botRadius: .6, at: -1, on: false, side: false });
    const now = W.time || 0;
    if (now >= q.at) {
      q.at = now + .5;
      q.on = !stairSideClear(W, u.pos.x, u.pos.z, goal.x, goal.z);
      q.side = q.on && u.pos.z >= s.z0 - .5 && stairSideClear(W, u.pos.x, u.pos.z, Math.sign(u.pos.x) * 1.4, Math.min(s.z1, u.pos.z + .6));
    }
    if (!q.on) return null;
    q.x = 0; q.z = u.pos.z < s.z0 - .5 || !q.side ? s.z0 - 1 : Math.min(s.z1 + 1, u.pos.z + .6);
    return q;
  }
  return null;
}
// 11/29 07:40 UTC クラウド 越前一向の持ち主（K582：act bot 携帯 0712 411秒 奥の院：「衆徒 山の西 上 二」の遠い兵が (-28,37) で
//   行き先 (-10,39) へ二十秒動かない★）：(-10,39) は奥の院の台の南の切岸（x −29〜−7・z 33〜40 の歩けない帯）の中で、どこからも着けない。
//   兵の行き先がこの帯の歩けない所に落ちたら、真上の台の縁 (x, 40.8) へ上げる（台へは石段から上る＝templeStairUp）。
function okuLedgeGoal(u, goal, W) {
  if (!W || u.isPlayer || goal.z < 32.5 || goal.z >= 40.8 || goal.x < -30 || goal.x > 21) return goal;
  if (W.walkable(goal.x, goal.z, W.heightAt(goal.x, goal.z)) !== false) return goal;
  const q = u._okuLedgeGoal || (u._okuLedgeGoal = { x: 0, y: 0, z: 0, botRadius: goal.botRadius ?? .35 });
  q.x = Math.max(-19, Math.min(19, goal.x)); q.z = 40.8; q.y = W.heightAt(q.x, q.z);
  return q;
}
function templeStairWay(u, goal, W) {
  if (!u.fleeing) goal = okuLedgeGoal(u, goal, W);
  const dn = templeStairDown(u, goal, W);
  if (dn) return dn;
  const up = templeStairUp(u, goal, W);
  if (up) return up;
  // 11/29 07:40：石段の上にいて、台の上の脇（|x| 3 より外）へ行く兵は、まっすぐの線が切岸に当たる間は石段を上り切る
  if ((!u.isPlayer || !IK_SU_OFF) && !u.fleeing && W && Math.abs(u.pos.x) <= 1.4 && Math.abs(goal.x) > 3 && goal.z > IK_OKU_TOPZ) {
    for (const s of TEMPLE_STAIRS) {
      if (s.z0 < 0 || u.pos.z < s.z0 - 1 || u.pos.z > s.z1 - .5) continue;
      if (stairSideClear(W, u.pos.x, u.pos.z, goal.x, goal.z)) break;
      const q = u._templeStair || (u._templeStair = { x: 0, z: 0, botRadius: .35 });
      q.x = 0; q.z = Math.min(s.z1 + 1, u.pos.z + .6);
      return q;
    }
  }
  if (u.isPlayer || u.fleeing || Math.abs(u.pos.x) <= 1.4 || Math.abs(goal.x) > 3) return goal;
  for (const s of TEMPLE_STAIRS) {
    if (goal.z < s.z0 + 1 || goal.z > s.z1 + 6 || u.pos.z >= goal.z - 1.5 || u.pos.z < s.z0 - 16 || u.pos.z > s.z1) continue;
    const q = u._templeStair || (u._templeStair = { x: 0, z: 0, botRadius: .35 });
    q.x = 0; q.z = u.pos.z < s.z0 - .5 ? s.z0 - 1 : u.pos.z + .6;
    if (W && u.pos.z >= s.z0 - .5 && !stairSideClear(W, u.pos.x, u.pos.z, Math.sign(u.pos.x) * 1.4, q.z)) q.z = s.z0 - 1;
    return q;
  }
  return goal;
}
// 11/18 02:10 クラウド持ち主：惣門の東の脇（x 4〜23・z −90〜−82）は急な小山（傾き0.9超）で、
//   麓の後備え・谷筋へ回る手が小山の縁から向こうの行き先（惣門前 (0,−89)・外堂 (1,−67)）へまっすぐ押し、
//   坂に阻まれて70秒立ち尽くした（act bot 282秒・描かずの測りで再現）。この辺りの兵だけ、
//   行き先への線が坂に当たる時は、1m 目の足場の網を幅で探して小山を回る道の、見通せる一番先の点へ歩かせる（一人一秒に一度）。
// 11/18 03:40 UTC 同じ持ち主：外堂の中（(-5,-55)・(15,-57)）でも谷筋へ回る手の槍が行き先 (9,-28)・(11,-61) へ押して20秒止まった（act bot 0316・0328）。
//   網を西へ6m・北へ外堂と本堂の下（z −24）まで広げる（升は約3500）。
const LEDGE = { x0: -12, z0: -98, nx: 52, nz: 94, walk: null };   // 03:50 石段の脇（z −4 まで）も／11/19 持ち主：東の谷側 x 40 まで（act bot 0142 362秒 (33,-14) の味方の足軽が網の端の外で二十秒動かない★）
function ledgeWalk(W, x, z) {
  const i = Math.round(x - LEDGE.x0), j = Math.round(z - LEDGE.z0);
  if (i < 0 || j < 0 || i >= LEDGE.nx || j >= LEDGE.nz) return true;
  if (!LEDGE.walk) {
    LEDGE.walk = new Uint8Array(LEDGE.nx * LEDGE.nz);
    for (let b = 0; b < LEDGE.nz; b++) for (let a = 0; a < LEDGE.nx; a++) {
      const px = LEDGE.x0 + a, pz = LEDGE.z0 + b;
      // 升の真ん中と四方0.45m がみな歩ける時だけ足場にする（坂の際の細い歩ける筋へ行き先を置かない）。
      let ok = 1;
      for (const [ox, oz] of [[0, 0], [.45, 0], [-.45, 0], [0, .45], [0, -.45]]) if (!W.walkable(px + ox, pz + oz, W.heightAt(px + ox, pz + oz))) { ok = 0; break; }
      LEDGE.walk[b * LEDGE.nx + a] = ok;
    }
  }
  return LEDGE.walk[j * LEDGE.nx + i] === 1;
}
function ledgeClear(W, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(Math.min(d, 30) / .6);
  for (let k = 1; k <= n; k++) if (!ledgeWalk(W, ax + (bx - ax) * k / n * Math.min(1, 30 / d || 1), az + (bz - az) * k / n * Math.min(1, 30 / d || 1))) return false;
  return true;
}
const LEDGE_PREV = new Int16Array(LEDGE.nx * LEDGE.nz), LEDGE_Q = new Int16Array(LEDGE.nx * LEDGE.nz);
function templeLedgeWay(army, u, goal) {
  if (u.isPlayer || u.fleeing) return goal;
  const { x0, z0, nx, nz } = LEDGE;
  if (u.pos.x < x0 + 1 || u.pos.x > x0 + nx - 2 || u.pos.z < z0 + 1 || u.pos.z > z0 + nz - 2) return goal;
  const W = army.world, now = W.time;
  const R = u._templeLedge || (u._templeLedge = { at: -1, gx: 0, gz: 0, p: null });
  if (now < R.at && Math.hypot(R.gx - goal.x, R.gz - goal.z) < 2) return R.p && Math.hypot(u.pos.x - R.p.x, u.pos.z - R.p.z) > 1 ? R.p : goal;
  R.at = now + 1; R.gx = goal.x; R.gz = goal.z; R.p = null;
  ledgeWalk(W, 0, 0);
  if (ledgeClear(W, u.pos.x, u.pos.z, goal.x, goal.z)) return goal;
  // 自分の足もとの升（歩けなければ近い歩ける升）から幅で探す。
  let s = -1;
  for (let r = 0; r <= 4 && s < 0; r++) for (let dj = -r; dj <= r && s < 0; dj++) for (let di = -r; di <= r; di++) {
    const i = Math.round(u.pos.x - x0) + di, j = Math.round(u.pos.z - z0) + dj;
    if (i >= 0 && j >= 0 && i < nx && j < nz && LEDGE.walk[j * nx + i]) { s = j * nx + i; break; }
  }
  if (s < 0) return goal;
  LEDGE_PREV.fill(-1); LEDGE_PREV[s] = s; LEDGE_Q[0] = s;
  let head = 0, tail = 1, best = s, bestD = Infinity;
  while (head < tail) {
    const c = LEDGE_Q[head++], ci = c % nx, cj = (c - ci) / nx;
    const ex = x0 + ci - goal.x, ez = z0 + cj - goal.z, d = ex * ex + ez * ez;   // 二乗で比べる（同じ答え・hypot が重い）
    if (d < bestD) { bestD = d; best = c; }
    if (bestD < .5625) break;   // 11/21 持ち主（K564）：行き先の升に着いたら網の残りを探さない（携帯 330秒の CPU の写しでこの戦の紙の一番上）
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = ci + di, j = cj + dj;
      if ((!di && !dj) || i < 0 || j < 0 || i >= nx || j >= nz) continue;
      const n = j * nx + i;
      if (LEDGE_PREV[n] >= 0 || !LEDGE.walk[n] || di && dj && (!LEDGE.walk[cj * nx + i] || !LEDGE.walk[j * nx + ci])) continue;
      LEDGE_PREV[n] = c; LEDGE_Q[tail++] = n;
    }
  }
  if (best === s && Math.hypot(u.pos.x - (x0 + s % nx), u.pos.z - (z0 + (s - s % nx) / nx)) < 1) return goal;
  // 道の上で、今の所から見通せる一番先の升を行き先にする。
  // 坂の際の細い筋に立つ兵は、先に一番近い足場の升（s）へ寄せる。
  let c = best, pick = s;
  const chain = [];
  while (c !== s && chain.length < 200) { chain.push(c); c = LEDGE_PREV[c]; }
  for (let k = chain.length - 1; k >= 0; k--) {
    const ci = chain[k] % nx, cj = (chain[k] - ci) / nx;
    if (!ledgeClear(W, u.pos.x, u.pos.z, x0 + ci, z0 + cj)) break;
    pick = chain[k];
  }
  // 塀・柵は網に入れていない。塀越しの点なら回さず、元の案内（門・柵の口）へ任せる。
  if (army.wallBetween(u.pos, -1, { x: x0 + pick % nx, y: u.pos.y, z: z0 + (pick - pick % nx) / nx })) return goal;
  let pi = pick % nx, pj = (pick - pi) / nx;
  // 11/18 09:25 UTC クラウド持ち主：講堂の脇 (5,-55) で滝川一益の手の槍16人（遠い軽い兵15）が同じ升へ寄り、升の内の0.3m のずらしでは
  //   重なりのまま二十秒止まった（act bot 0920 326秒 sanmon・重なり16組）。持ち場の番号で隣の歩ける升（周り八つ）へ分ける（見通せる升だけ）
  { const k = Math.abs(u.slot ?? u.id) % 9, di = (k % 3) - 1, dj = ((k / 3) | 0) - 1, i = pi + di, j = pj + dj;
    if ((di || dj) && i >= 0 && j >= 0 && i < nx && j < nz && LEDGE.walk[j * nx + i] && ledgeClear(W, u.pos.x, u.pos.z, x0 + i, z0 + j)) { pi = i; pj = j; } }
  const q = u._templeLedgeP || (u._templeLedgeP = { x: 0, y: 0, z: 0, botRadius: .35 });
  // 同じ升へ皆が寄って一点に重ならないよう、一人ごとに升の内で少しずらす。
  q.x = x0 + pi + ((u.id % 3) - 1) * .3; q.z = z0 + pj + (((u.id / 3 | 0) % 3) - 1) * .3; q.y = W.heightAt(q.x, q.z);
  R.p = q;
  return q;
}
const IK_SW_OFF = typeof location !== 'undefined' && /[?&]k1225iksw=0(&|$)/.test(location.search || '');
const IK_HF_OFF = typeof location !== 'undefined' && /[?&]k1224hf=0(&|$)/.test(location.search || '');
// 堂に入った兵も、自分も、外の印へ壁を突き抜けず戸口から戻る。
function templeWay(army, u, goal) {
  // 12/05 14:40 UTC クラウド 越前一向の持ち主（act bot 1413-2・-3・1421-3：谷筋へ回る手（弓）が小山の南の足 (13〜25,-84〜-108) で
  //   北東の行き先 (31,−79)・(28,−62) へ秒に一m 足らずで右往左往し、百〜二百三十秒★。小山の北東の張り出し（x 17〜26・z −81〜−83）が
  //   まっすぐの筋を塞ぎ、網は z −98 より南を見ない）：小山の南の足にいて行き先が小山の北東の兵は、先に小山の東の筋（x 29〜31）へ横に歩かせる。
  if (!u.isPlayer && !u.fleeing && u.pos.x > 8 && u.pos.x < 27 && u.pos.z > -112 && u.pos.z < -84 && goal.z > -84 && goal.x > 4) {
    const q = u._ikHillFoot || (u._ikHillFoot = { x: 0, y: 0, z: 0, botRadius: .35 });
    q.x = 29 + (u.id % 3); q.z = Math.max(-100, Math.min(-88, u.pos.z + 2)); q.y = army.world.heightAt(q.x, q.z);
    return q;
  }
  // 12/24 07:50 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0724・POSLOG 0738：谷筋へ回る手（槍・弓）の遠い軽い兵が小山の東の足
  //   (25.6〜28.5,−87〜−96) で百二十〜四百秒うろうろした。遠い兵の行き先（_farWant）が、x 27 より西では上の筋 (29〜31, z+2)、
  //   x 27 より東では惣門の口 (0,−90)（小山を西へ突っ切る）へ交互に切り替わり、往き来していた）：
  //   小山の東の筋（x 27〜35・z −100〜−78）にいて行き先が小山の北の兵は、筋をそのまま北の口 (31〜32.4, −76) へ上らせる（?k1224hf=0 で前）
  if (!IK_HF_OFF && !u.isPlayer && !u.fleeing && u.pos.x >= 27 && u.pos.x < 35 && u.pos.z > -100 && u.pos.z < -78 && goal.z > -84 && goal.x > 4) {
    const q = u._ikHillFoot || (u._ikHillFoot = { x: 0, y: 0, z: 0, botRadius: .35 });
    q.x = 31 + (u.id % 3) * .7; q.z = Math.min(-76, Math.max(goal.z, u.pos.z + 3)); q.y = army.world.heightAt(q.x, q.z);
    return q;
  }
  const room = nakaRoomAt(u.pos.x, u.pos.z, u.pos.y);
  const targetRoom = nakaRoomAt(goal.x, goal.z, goal.y ?? u.pos.y);
  // 戸をまたいだ直後も、階段の下まで出てから次の道へ渡す。
  // 堂内判定だけで切り替えると、出口の味方や敵を追って中へ戻り続ける。
  const leaving = u._templeExit;
  if (leaving && !room) {
    const out = leaving.doorOut;
    const dx = u.pos.x - out.x, dz = u.pos.z - out.z;
    const ahead = leaving.door.side * (dx * leaving.s + dz * leaving.c);
    // 歩みを止める半径（三十五センチ）より先に案内を渡す。
    if (!leaving.disabled && targetRoom?.I !== leaving && ahead < -.5 &&
        Math.hypot(dx, dz) < leaving.R + 3) return out;
    u._templeExit = null;
  }
  if (!room) {
    if (!targetRoom) goal = templeStairWay(u, goal, army.world);
    // 12/25 18:05 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 1753・1757 の止まり見張り：滝川一益の手（槍）・追手（弓）の遠い軽い兵が
    //   山門の石段の西の斜面 (−10〜−11,−31〜−49) で、塀の向こうの持ち場 (−7,−1)・(−20,−29) へ五十〜三百六十秒立ち尽くす。行き先の x が石段から三m より外なので
    //   上の石段の案内が見ず、足場の網（塀を知らない）が一・六m 先の升を返し続けていた）：山門の塀の向こうの行き先で塀に塞がれた兵は、石段を上り切らせる（石段の筋の上の兵はそのまま上へ・?k1225iksw=0 で前）
    if (!targetRoom && !IK_SW_OFF && !u.isPlayer && !u.fleeing && u.pos.x > -25 && u.pos.x < 25 && u.pos.z > -50 && u.pos.z < -6 && goal.z > -5 && Math.abs(goal.x) < 30 && army.wallBetween(u.pos, -1, goal)) {
      const X = UX(u), q = X.ikSw || (X.ikSw = { x: 0, y: 0, z: 0, botRadius: .35 });
      q.x = 0; q.z = Math.abs(u.pos.x) > 1.4 && (u.pos.z < -34.5 || !stairSideClear(army.world, u.pos.x, u.pos.z, Math.sign(u.pos.x) * 1.4, u.pos.z + .6)) ? -35 : Math.min(-3, u.pos.z + .6); q.y = army.world.heightAt(q.x, q.z);
      return q;
    }
    if (!targetRoom) goal = templeLedgeWay(army, u, goal);
    if (!targetRoom) goal = templeOpenGateWay(army, u, goal);
    if (!targetRoom && !army.wallBetween(u.pos, -1, goal)) return goal;
    const I = targetRoom?.I || templeHallBetween(army, u.pos, goal);
    if (!I) return templeRimWay(army, u, goal);
    const out = targetRoom ? I.templeDoorOut || (I.templeDoorOut = {
      x: I.doorOut.x, z: I.doorOut.z, y: army.world.heightAt(I.doorOut.x, I.doorOut.z),
    }) : goal;
    if (targetRoom) {
      const dx = u.pos.x - I.x, dz = u.pos.z - I.z;
      const lx = dx * I.c - dz * I.s, lz = dx * I.s + dz * I.c;
      const outZ = (out.x - I.x) * I.s + (out.z - I.z) * I.c;
      // 戸外の点から離れても、戸口を通り切るまで中へ進む。
      // 半径だけで切り替えると、石段の途中で戸外へ引き返し続ける。
      // 側面・裏面は含めず、戸口に正対した細い通路だけをつなぐ。
      const entering = Math.abs(lx - I.door.lx) < .4 &&
        I.door.side * lz <= I.door.side * outZ &&
        I.door.side * lz >= I.levels[0].d / 2 - .05;
      if (entering || Math.hypot(u.pos.x - out.x, u.pos.z - out.z) < 1.3) return I.doorIn;
    }
    if (!army.wallBetween(u.pos, -1, out)) return out;
    // 戸口が堂の裏側なら軒の外を回る。角と距離の入れ物は堂ごと・兵ごとに使い回す。
    let corners = I.templeCorners;
    if (!corners) {
      const lv = I.levels[0], w = lv.w / 2 + 1.4, d = lv.d / 2 + 1.4;
      corners = I.templeCorners = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => {
        const px = I.x + x * I.c + z * I.s, pz = I.z - x * I.s + z * I.c;
        // 角の通過判定（六十センチ）より手前で到着にしない。
        // 既定の一歩で止まると、角を通る案内が同じ所を示し続ける。
        return { x: px, y: army.world.heightAt(px, pz), z: pz, botRadius: .35 };
      });
    }
    const route = u._templeDoorRoute || (u._templeDoorRoute = {
      at: -1, I: null, next: null, dist: new Float64Array(4), first: new Int8Array(4), used: new Uint8Array(4),
    });
    // 12/19 04:45 UTC クラウド 越前一向の持ち主（act bot --mobile 0422：奥の院の段 742〜1206秒、本人が本堂の東の角 (12,22) で
    //   印「参道へ戻る」@(13,22)＝軒の外を回る角の点の一m 手前に速さ0 のまま四百八十秒立ち、段が進まず時切れ〔失〕）：
    //   角の点に六十センチまで寄れない所（軒・縁・段差）で止まると、同じ角を指し続けた。角は一m 二十センチ内で通った事にする（?k1219tc=0 で前）
    const cR = typeof location !== 'undefined' && /[?&]k1219tc=0(&|$)/.test(location.search) ? .6 : 1.2;
    if (route.I === I && army.world.time < route.at && route.next &&
        Math.hypot(u.pos.x - route.next.x, u.pos.z - route.next.z) > cR) return route.next;
    route.I = I; route.at = army.world.time + .5; route.next = null;
    const { dist, first, used } = route;
    used.fill(0);
    for (let i = 0; i < 4; i++) {
      dist[i] = army.wallBetween(u.pos, -1, corners[i]) ? Infinity : Math.hypot(u.pos.x - corners[i].x, u.pos.z - corners[i].z);
      first[i] = Math.hypot(u.pos.x - corners[i].x, u.pos.z - corners[i].z) < cR + .1 ? -1 : i;
    }
    let best = Infinity;
    for (let k = 0; k < 4; k++) {
      let i = -1;
      for (let j = 0; j < 4; j++) if (!used[j] && (i < 0 || dist[j] < dist[i])) i = j;
      if (i < 0 || !Number.isFinite(dist[i])) break;
      used[i] = 1;
      const c = corners[i], total = dist[i] + Math.hypot(c.x - out.x, c.z - out.z);
      if (total < best && !army.wallBetween(c, -1, out)) { best = total; route.next = first[i] < 0 ? out : corners[first[i]]; }
      for (let j = 0; j < 4; j++) {
        if (used[j] || (j !== (i + 1) % 4 && j !== (i + 3) % 4)) continue;
        const n = corners[j], length = dist[i] + Math.hypot(c.x - n.x, c.z - n.z);
        if (length < dist[j] && !army.wallBetween(c, -1, n)) { dist[j] = length; first[j] = first[i] < 0 ? j : first[i]; }
      }
    }
    return route.next || out;
  }
  const { I, lv } = room;
  const dx = u.pos.x - I.x, dz = u.pos.z - I.z;
  const ux = dx * I.c - dz * I.s, uz = dx * I.s + dz * I.c;
  // 戸口の内側の点から三十五センチ手前で歩みを止めても、外へ案内を渡す。
  // 以前は切り替えが二十センチ手前で、点に着いた扱いのまま堂を出られなかった。
  const atDoor = Math.abs(ux - I.door.lx) < .4 && I.door.side * uz >= lv.d / 2 - 1.9;
  u._templeExit = targetRoom?.I === I ? null : I;
  // 11/21 07:50 UTC 持ち主（act bot 0711：本人が外堂の中 (-13,-62) で「堂の戸口を出る」の印が足元を指したまま三百秒立った）：
  //   戸口の内の点に着いても atDoor の細い帯から外れていると、内の点を指し続けて出られなかった。内の点の六十センチ内なら外の点へ渡す
  const nearIn = Math.hypot(u.pos.x - I.doorIn.x, u.pos.z - I.doorIn.z) < .6;
  const target = targetRoom?.I === I ? goal : atDoor || nearIn ? I.doorOut : I.doorIn;
  const q = u._templeWay || (u._templeWay = { x: 0, z: 0, botRadius: .35 });
  const tx = target.x - I.x, tz = target.z - I.z;
  interiorWaypoint(lv.layout, ux, uz,
    tx * I.c - tz * I.s, tx * I.s + tz * I.c, q);
  // 通路の角は余白の外へ八センチだけ離してある。手前で止まると
  // 次の経路が家具の余白の中から始まり、足元を指して進めなくなる。
  q.botRadius = .07;
  const rects = lv.layout.paths?.rects;
  if (rects && Math.hypot(q.x - ux, q.z - uz) < .01 && Math.hypot(target.x - u.pos.x, target.z - u.pos.z) > .3) {
    // 押し合いで余白へ入った時は、同じ側の通れる縁へ一歩戻る。
    // 本物の壁を横切る候補は捨て、座標の入れ物は兵ごとに使い回す。
    const probe = u._templeEscape || (u._templeEscape = { x: 0, y: 0, z: 0 });
    // 12/23 03:45 UTC クラウド 越前一向の持ち主（act bot --mobile 0332：山門の段 161〜247秒、本人が外堂の中 (-13.8,-62.4) で
    //   「堂の戸口を出る」の印が二十センチ南（余白の縁へ戻る点）を指したまま八十秒立った。描かずの調べで同じ所に三十七秒）：
    //   縁の点が家具の当たりの内にあり、一歩も寄れなかった。同じ縁の点に一秒半寄れなければ、その点を三秒捨てて次に近い縁を指す（?k1223esc=0 で前）
    const esc = u._templeEscStall || (u._templeEscStall = { x: u.pos.x, z: u.pos.z, t: army.world.time, bx: NaN, bz: NaN, banT: 0, lx: NaN, lz: NaN });
    const escOn = !(typeof location !== 'undefined' && /[?&]k1223esc=0(&|$)/.test(location.search));
    if (army.world.time - (esc.seen ?? -9) > .6) { esc.x = u.pos.x; esc.z = u.pos.z; esc.t = army.world.time; }
    esc.seen = army.world.time;
    if (escOn && Math.hypot(u.pos.x - esc.x, u.pos.z - esc.z) > .15) { esc.x = u.pos.x; esc.z = u.pos.z; esc.t = army.world.time; }
    else if (escOn && army.world.time - esc.t > 1.5 && Number.isFinite(esc.lx)) { esc.bx = esc.lx; esc.bz = esc.lz; esc.banT = army.world.time + 3; esc.t = army.world.time; }
    let best = Infinity;
    for (const r of rects) {
      if (ux <= r.x0 || ux >= r.x1 || uz <= r.z0 || uz >= r.z1) continue;
      for (let k = 0; k < 4; k++) {
        const x = k === 0 ? r.x0 - .18 : k === 1 ? r.x1 + .18 : ux;
        const z = k === 2 ? r.z0 - .18 : k === 3 ? r.z1 + .18 : uz;
        if (Math.abs(x) > lv.w / 2 - .3 || Math.abs(z) > lv.d / 2 - .3) continue;
        let blocked = false;
        for (const other of rects) if (x > other.x0 && x < other.x1 && z > other.z0 && z < other.z1) { blocked = true; break; }
        if (blocked) continue;
        if (escOn && army.world.time < esc.banT && Math.abs(x - esc.bx) < .05 && Math.abs(z - esc.bz) < .05) continue;
        probe.x = I.x + x * I.c + z * I.s; probe.z = I.z - x * I.s + z * I.c; probe.y = lv.y;
        const d = Math.hypot(x - ux, z - uz);
        if (d < best && !army.wallBetween(u.pos, -1, probe)) { best = d; q.x = x; q.z = z; }
      }
    }
    if (best < Infinity) { esc.lx = q.x; esc.lz = q.z; } else esc.lx = NaN;
  }
  // 通路の点が足元（五センチ内）のまま行き先が離れている時は、行き先を直に指す（印が足元を指して止まらない）
  if (Math.hypot(q.x - ux, q.z - uz) < .05 && Math.hypot(target.x - u.pos.x, target.z - u.pos.z) > .5) { q.x = tx * I.c - tz * I.s; q.z = tx * I.s + tz * I.c; }
  const lx = q.x, lz = q.z;
  q.x = I.x + lx * I.c + lz * I.s; q.z = I.z - lx * I.s + lz * I.c;
  q.y = lv.y;
  return q;
}
// 寄せている間は門の向こうでなく、実際に歩く竹束の後ろを指す。
// 据えたら既存の隙間の案内へ渡す。点は使い回し、兵の進路は変えない。
function templeTabaFollow(rt) {
  const F = rt.flags, P = rt.player.u.pos;
  if (F.mode !== 'attack' || F.step !== 1 || !F.gateSomon.struct.alive ||
      Math.hypot(P.x - GATE_SOMON.x, P.z - GATE_SOMON.z) < 10) return null;
  const it = F.TA?.items.find((item) => item.g === F.mainSpear);
  if (!it || (it.st !== 'ready' && it.st !== 'push')) return null;
  let tb = null, nearest = Infinity;
  for (const t of it.tabas) {
    const d = Math.hypot(t.x - P.x, t.z - P.z);
    if (d < nearest) { tb = t; nearest = d; }
  }
  if (!tb) return null;
  // 12/05 08:40 UTC クラウド 越前一向の持ち主（act bot 0832-3 145〜151秒★★「竹束の後ろへ」の印に着いても六秒なにも起きない）：
  //   先手の槍が見張りと打ち合って止まると、竹束は「構え」のまま進まず、本人は印の上で待つだけだった。
  //   本人が止まった竹束の後ろ三m 内に三秒半いれば、組頭が門へ先に寄れと言い、二十五秒は印を門（竹束の間・惣門）へ移す。
  if (rt.t < (F._tabaSkipUntil || 0)) return null;
  const q = F.tabaFollow || (F.tabaFollow = { x: 0, y: 0, z: 0 });
  q.x = tb.x - Math.sin(tb.rot) * 1.4;
  q.z = tb.z - Math.cos(tb.rot) * 1.4;
  q.y = groundAt(rt.world, q.x, q.z);
  // 12/12 03:50 UTC クラウド 越前一向の持ち主（act bot --mobile 0308-2・0320-3：惣門の段で千三百秒止まり「23分で0〜1人」★）：
  //   先手の槍三十人は縦隊（一人三・六m 後ろ）で、竹束は隊の真ん中（頭から五十m 下）の前に立つ。印がその後ろを指すので、本人は門の手前から
  //   麓 (−25,−150) まで引き戻され、隊は本人へ寄り、また印が下がる…を繰り返し、惣門へ着かなかった（位置の記録 pos3・pos6・pos8）。
  //   竹束の後ろが本人より六m 以上門から遠い時は、竹束を追わせず門の案内へ渡す（?ik_tababack=0 で前）。
  if (!TABA_BACK_OFF && Math.hypot(q.x - GATE_SOMON.x, q.z - GATE_SOMON.z) > Math.hypot(P.x - GATE_SOMON.x, P.z - GATE_SOMON.z) + 6) { F._tabaWaitT = null; return null; }
  if ((it.st === 'ready' || K1328) && Math.hypot(P.x - q.x, P.z - q.z) < 3) {   // K1328：竹束が押し進む間（push）も、輪の中で三秒半なにも起きなければ門へ
    if (F._tabaWaitT == null) F._tabaWaitT = rt.t;
    else if (rt.t - F._tabaWaitT > 3.5) {
      F._tabaWaitT = null; F._tabaSkipUntil = rt.t + 25;
      templeSay(rt, '組頭', '竹束は動かすな。脇から惣門へ寄れ！', 3);
      return null;
    }
  } else F._tabaWaitT = null;
  return q;
}
// 据えた竹束の隙間を先に指す。印を追って竹の正面へ突き当たらない。
function templeGateEntry(rt) {
  const F = rt.flags, P = rt.player.u.pos;
  if (F.step !== 1 || !F.gateSomon.struct.alive) return null;
  // 門打ちの間合いへ着いたら、竹束の零歩の印より門を先に示す。
  if (Math.hypot(P.x - GATE_SOMON.x, P.z - GATE_SOMON.z) < 4) return null;
  const it = F.TA?.items.find((item) => item.g === F.mainSpear);
  if (!it || (it.st !== 'cover' && it.st !== 'free') || it.tabas.length < 2) return null;
  const mid = it.tabas[Math.floor(it.tabas.length / 2)], fx = Math.sin(mid.rot), fz = Math.cos(mid.rot);
  const ahead = (P.x - mid.x) * fx + (P.z - mid.z) * fz;
  if (ahead > 1.2 || Math.hypot(P.x - mid.x, P.z - mid.z) > 18) return null;
  const side = (P.x - mid.x) * fz - (P.z - mid.z) * fx < 0 ? -1 : 1;
  const across = (P.x - mid.x) * fz - (P.z - mid.z) * fx;
  // まず楯の裏で隙間へ横に寄る。前の一点へ斜めに進むと中央の竹束へ当たる。
  const forward = ahead < .8 && Math.abs(across - side * 1.6) > .2 ? -2 : 1.5;
  const q = F.tabaPass || (F.tabaPass = { x: 0, y: 0, z: 0 });
  q.botRadius = forward < 0 ? .1 : .5;
  q.x = mid.x + fz * side * 1.6 + fx * forward;
  q.z = mid.z - fx * side * 1.6 + fz * forward;
  // 11/19 00:55 UTC 持ち主（act bot 0024 系：155秒「竹束の間を通る」の印が歩けない地面に立った）：歩けない時は横へ二・二〜二・八m、それでも駄目なら反対の脇
  if (rt.world.walkable && rt.world.walkable(q.x, q.z) === false) {
    for (const [sd, w] of [[side, 2.2], [side, 2.8], [-side, 1.6], [-side, 2.2]]) {
      const x = mid.x + fz * sd * w + fx * forward, z = mid.z - fx * sd * w + fz * forward;
      if (rt.world.walkable(x, z) !== false) { q.x = x; q.z = z; break; }
    }
  }
  q.y = rt.world.heightAt(q.x, q.z);
  // 隙間を通れたら惣門を示す。零歩の中継点で足を止めない。
  if (forward > 0 && Math.hypot(P.x - q.x, P.z - q.z) < 1.2) return null;
  return q;
}
// 11/21 持ち主 クラウド：山門が破れた後、山門より下（外堂の辺り）に降りて斬り合う山の斜面の衆徒の塊（起きた ecI）と、本人より三十m 南の塊は山へ散る
//   （史実：一揆は総崩れで山林へ逃げた）。逃げる向きは持ち場の斜面の側（参道から外へ）。本人を本堂・奥の院の段で麓へ引き戻さない
function ikkoSlopeScatter(rt) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (!P || rt.t < (F.slopeScatterAt || 0)) return;
  F.slopeScatterAt = rt.t + 2;
  if (!(F.step >= 3 || (F.step === 2 && !F.gateSanmon?.struct.alive))) return;
  for (const g of F._fj || []) {
    const r = g?._fjR;
    if (!r || g.team !== 1 || !g._fjWoke || g.routed || !(g.count > 0) || !/^ecI/.test(r.key || '')) continue;
    const c = g.center?.(); if (!c || (c.z > -20 && c.z > P.z - 30)) continue;   // 山門（z −6）より下に降りた塊と、本人の三十m 後ろの塊
    const sx = Math.sign(r.x) || 1, dl = Math.hypot(sx, .5);
    g.routed = true; g.order = 'flee'; g.fleeSet = true; g.fleeDir = { x: sx / dl, z: .5 / dl }; g.morale = 0;
    for (const u of g.units) if (u.alive) { u.fleeing = true; u.aiT = 0; u.target = null; u.atk = null; }
  }
}
// 11/28 08:20 UTC 持ち主（act bot 0810-2：239秒 climb で「衆徒 山の西 下 二」が本人のすぐそばで号令 move のまま六秒なにもしない★）：
//   斜面の衆徒の塊（ecI）は伏せの間や寄せの途中も、本人が五m 内に来た兵だけは本人を的にする（塊の持ち場・数・起こし方は変えない）
// 11/28 08:30 UTC 持ち主（act bot 0818：山門の段 242〜279秒、本人が外堂の下の坂 (−1〜−8,−76〜−86) まで退いても
//   外堂の守り（薙刀・弓）が追って四十秒斬り続け倒れた＝06:55 の【未】と同じ）：山門の段で外堂を取った後、外堂の守りが外堂の下（z −66 より南）の
//   本人の二十m 内まで降りて来たら、その組は山へ崩れて逃げる（史実：一揆は総崩れで山林へ逃げた・ikkoSlopeScatter と同じ逃げ方）
// 11/29 09:40 UTC クラウド 越前一向の持ち主（K582 一戦の長さ・act bot 携帯 0918 三本とも外堂の段が百八〜百十四秒で、段1の始めから百五十秒の時切れで送られた）：
//   描かずの記録（_gz）で、惣門が破れた後の百秒、外堂の守り（薙刀）は堂の下の坂の縁 (0,-66) に立ち続け、味方の槍と本人は惣門の内の坂の下 (−2,−81) で
//   谷筋の伏兵と縁の下の衆徒と斬り合い、外堂の区域へ入った味方は0人だった（守りの名目 46→33）。
//   惣門が破れてから四十五秒（四分半過ぎは三十秒）経っても守りが堂に残る時は、外堂の守りが総崩れで山へ逃げる（ikkoGezanChaseBreak と同じ逃げ方・史実：一揆は山林へ逃げた）
function ikkoGezanLateBreak(rt) {
  const F = rt.flags;
  if (F.step !== 1 || F.somonOpenT == null || F.gezanLateT != null || rt.t - F.somonOpenT < (rt.t > 270 ? 30 : 45)) return;
  F.gezanLateT = rt.t;
  for (const b of [F.ikkoGezanSpear, F.ikkoGezanBow]) {
    const g = b?.real;
    if (!g || g.routed || !(g.count > 0)) continue;
    const sx = (b === F.ikkoGezanBow ? 1 : -1), dl = Math.hypot(sx, .5);
    g.routed = true; g.order = 'flee'; g.fleeSet = true; g.fleeDir = { x: sx / dl, z: .5 / dl }; g.morale = 0;
    for (const u of g.units) if (u.alive) { u.fleeing = true; u.aiT = 0; u.target = null; u.atk = null; }
  }
  templeSay(rt, '伝令', '外堂の衆徒が山へ退いた！　山門へ進め！', 3);
}
function ikkoGezanChaseBreak(rt) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (!P || F.step !== 2 || rt.t < (F.gezanChaseAt || 0) || P.z > -66) return;
  F.gezanChaseAt = rt.t + 1;
  for (const b of [F.ikkoGezanSpear, F.ikkoGezanBow]) {
    const g = b?.real;
    if (!g || g.routed || !(g.count > 0)) continue;
    if (!g.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 20)) continue;
    const sx = (b === F.ikkoGezanBow ? 1 : -1), dl = Math.hypot(sx, .5);
    g.routed = true; g.order = 'flee'; g.fleeSet = true; g.fleeDir = { x: sx / dl, z: .5 / dl }; g.morale = 0;
    for (const u of g.units) if (u.alive) { u.fleeing = true; u.aiT = 0; u.target = null; u.atk = null; }
  }
}
function ikkoSlopeNearPlayer(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!me?.alive || rt.t < (F.slopeNearAt || 0)) return;
  F.slopeNearAt = rt.t + .5;
  const P = me.pos;
  for (const g of F._fj || []) {
    const r = g?._fjR;
    if (!r || g.team !== 1 || g.routed || !(g.count > 0) || !/^ecI/.test(r.key || '')) continue;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.atk || (u.target && u.target.alive)) continue;
      if (Math.abs(u.pos.x - P.x) > 5 || Math.abs(u.pos.z - P.z) > 5 || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 5) continue;
      if (u._kyk) { u._kyk = false; u.idleSkip = false; if (u.mesh && !u.mesh.parent && u._kyParent) { u._kyParent.add(u.mesh); u._kyParent = null; } }
      u.keepReal = true; u.target = me; u.aiT = 0;
    }
  }
}
// 12/25 19:30 UTC クラウド 越前一向の持ち主（act bot --mobile 1907：本堂の後の続きの三段（谷奥・滝の前・山道の首魁）の 556〜678秒、
//   続きの段の印（谷奥の一揆・滝の前の一揆）と一緒に、奥の院の段の古い印「参道へ戻る」(0,29) が出続けて、行き先の印が二つ並んだ）：
//   続きの段（b_depth の段）が動いている間は、寺の参道の印を出さない（印は続きの段の一つだけ・?k1225ikdp=0 で前）
const IK_DPPIN_OFF = typeof location !== 'undefined' && /[?&]k1225ikdp=0(&|$)/.test(location.search || '');
function templeTaskPoint(rt) {
  const F = rt.flags, foe = F.hallFoe;
  if (!IK_DPPIN_OFF && F.dp?.on) { F.hallEntry = null; F.hallEntryAt = 0; F.hallEntryReturning = false; return null; }
  // 平場へ入った直後も古い参道の印へ引き返させない。札と印で同じ区域を読む。
  const zone = F.SZ?.byId[F.step === 1 ? 'gezan' : F.step === 2 ? 'hondo' : F.step === 3 ? 'oku' : ''];
  const gate = F.step === 1 ? F.gateSomon : F.step === 2 ? F.gateSanmon : null;
  if (zone && !gate?.struct.alive) templeEntry(rt, zone);
  const goal = templeTabaFollow(rt) || templeGateEntry(rt) || templeGateApproach(rt) || F.hallEntry || (foe && siegeFighter(foe) ? foe.pos : ikOkuNearFoe(rt)?.pos || F.target);
  // 任務の印も兵と同じ戸口を通す。堂の中から壁の向こうを直接指さない。
  const pt = goal ? templeWay(rt.army, rt.player.u, goal) : goal;
  // 12/23 23:40 UTC クラウド 越前一向の持ち主（act bot 1913：奥の院の段 396秒、印が「歩けない地面」に立った＝森の斜面に立つ敵の足元を
  //   そのまま指した）：指す点が歩けない地面なら、直前の歩ける点を指し続ける。歩ける点が無い時は前の通り（?k1223ikwp=0 で前）
  if (!pt || IK_WP_OFF) return pt;
  const L = F.ikWalkPt || (F.ikWalkPt = { x: 0, y: 0, z: 0, has: false, at: -9, ok: true });
  // 地面の調べは半秒に一度だけ（印は毎コマ読まれる・重さの帳）
  // 12/26 19:50 UTC クラウド 越前一向の持ち主（act bot 1935：366秒 印「奥の院へ」が歩けない地面に立った）：半秒の間に指す点が
  //   遠くへ跳ぶと、前の点の「歩ける」をそのまま使い、新しい点の最初のコマで歩けない地面を指していた。点が二m 動いたら調べ直し、
  //   前の歩ける点が遠い時は、指す点の周り（三〜二十四m）で一番近い歩ける点を指す（調べは点が変わった時だけ・?k1226ikwp3=0 で前）
  const W2 = !IK_WP3_OFF;
  if (!(rt.t - L.at < .5) || (W2 && Math.hypot((L.cx ?? 1e9) - pt.x, (L.cz ?? 1e9) - pt.z) > 2)) {
    L.at = rt.t; L.cx = pt.x; L.cz = pt.z; L.alt = null;
    try { L.ok = rt.army.world.walkable(pt.x, pt.z) !== false; } catch (e) { L.ok = true; }
    if (W2 && !L.ok && !(L.has && Math.hypot(L.x - pt.x, L.z - pt.z) < 25)) {
      try {
        for (let r = 3; r <= 24 && !L.alt; r += 3) for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6, x = pt.x + Math.cos(a) * r, z = pt.z + Math.sin(a) * r;
          if (rt.army.world.walkable(x, z) !== false) { L.alt = { x, y: pt.y ?? 0, z }; break; }
        }
      } catch (e) { L.alt = null; }
    }
  }
  const ok = L.ok;
  if (ok) { L.x = pt.x; L.y = pt.y ?? 0; L.z = pt.z; L.has = true; return pt; }
  if (L.has && Math.hypot(L.x - pt.x, L.z - pt.z) < 25) return L;
  return L.alt || pt;
}
const IK_WP3_OFF = typeof location !== 'undefined' && /[?&]k1226ikwp3=0(&|$)/.test(location.search || '');
const IK_WP_OFF = typeof location !== 'undefined' && /[?&]k1223ikwp=0(&|$)/.test(location.search || '');
function templeGateLabel(rt, label) {
  const P = rt.player.u.pos;
  return nakaRoomAt(P.x, P.z, P.y) ? '堂の戸口を出る' : label;
}
// 山門前でも、戸口を出る・応戦する・門を打つの順で同じ下知を出す。
function templeSanmonTask(rt) {
  const P = rt.player.u.pos;
  if (nakaRoomAt(P.x, P.z, P.y)) return '戸口から堂を出よ。山門へ進め';
  if (templeGateApproach(rt)?.returning) return '敵を追うな。参道から山門へ進め';
  if (templeInMelee(rt)) return '味方のそばで構え、近くの敵を押し返せ';
  return Math.hypot(P.x - GATE_SANMON.x, P.z - GATE_SANMON.z) < 4
    ? '「掛矢で山門を打つ」を長押し' : '石段を上り、山門へ寄れ';
}
// 門攻め中に追う相手は参道の上だけ。山腹の兵を追って列と竹束から離れない。
// 門の向こうの守りは門を破ってから相手にする。配列は既存の道を使い回す。
function templeGateRoadFoe(F, u) {
  const gate = F.step === 1 ? GATE_SOMON : GATE_SANMON;
  const road = F.step === 1 ? SANDO : INNER_ROUTE;
  return u.pos.z <= gate.z + 1 && distToPolyline(u.pos.x, u.pos.z, road) <= 3.8;
}
// 槍の届く敵がいる間は、両手をふさぐ竹束・柵の操作を勧めない。
// 近場だけを半秒おきに調べ、二つの操作で同じ結果を使う。
function templeInMelee(rt) {
  const F = rt.flags;
  if (rt.t < (F.meleeCheckAt || 0)) return F.inMelee;
  F.meleeCheckAt = rt.t + .5;
  const P = rt.player.u;
  F.inMelee = !!rt.army.nearestEnemy(P, 6, (u) => !u.isStruct && siegeFighter(u) &&
    u.type !== 'bow' && u.type !== 'gun' && Math.abs(u.pos.y - P.pos.y) < 3 &&
    !rt.army.wallBetween(P.pos, -1, u.pos));
  return F.inMelee;
}
// 寺の戦の決まった知らせ（「本丸」「城主」でなく、寺の言葉で）
const TEMPLE_MSG = {
  retreat: (name) => `衆徒が${name}へ退く`,
  honmaruOpen: () => '本堂への道が開いた',
  honmaruFall: () => '本堂に踏み込んだ',
  surrender: () => '衆徒が降った',
  commanderDown: () => '衆徒の大将が討たれた',
  flee: () => '衆徒の大将が奥山へ逃げた',
};

// 携帯の任務札は見出しを先に出す。人数や待ち時間を補足だけに隠さない。
// 一秒ごとの区域点検から呼び、制圧や勝敗の条件は変えない。
// 柵の外では堂の中心へ直行させず、通れる参道の途中を先に示す。
// 印と遊び手の道案内で同じ点を使い、半秒ごとに既存の入れ物へ書く。
function templeWalkClear(rt, from, to) {
  if (rt.army.wallBetween(from, -1, to)) return false;
  // 壁が無くても切岸は登れない。本人と同じ一歩の判定で石段・坂をたどる。
  // 一歩の中へ石段を何段もまとめると、歩ける参道も九十一センチの壁になる。
  // 本人の移動と同じ短い刻みで足場を拾い、途中の切岸は従来どおり止める。
  const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / .2));
  let x = from.x, z = from.z, y = from.y;
  for (let i = 1; i <= n; i++) {
    const nx = from.x + (to.x - from.x) * i / n, nz = from.z + (to.z - from.z) * i / n;
    if (!rt.player.canStep(x, z, nx, nz, y)) return false;
    y = groundAt(rt.world, nx, nz, y); x = nx; z = nz;
  }
  return true;
}
// 門への案内にも同じ通行確認を使う。堂の制圧用の記録とは分けて保つ。
function templeGateApproach(rt) {
  const F = rt.flags, P = rt.player.u.pos;
  const gate = F.step === 1 ? F.gateSomon : F.step === 2 ? F.gateSanmon : null;
  if (F.mode !== 'attack' || !gate?.struct.alive || nakaRoomAt(P.x, P.z, P.y)) return null;
  const cache = F.gateRoadState || (F.gateRoadState = {});
  return templeEntry(rt, null, GATE_ENTRY_ROUTES[F.step - 1], cache);
}
function templeEntry(rt, zone, road = HALL_ENTRY_ROUTES[rt.flags.step - 1], cache = rt.flags) {
  const F = cache, P = rt.player.u.pos, step = rt.flags.step;
  const end = road[road.length - 1];
  if ((zone ? zone.test(P.x, P.z) : Math.hypot(P.x - end[0], P.z - end[1]) < 4) || zone && ikOkuNearFoe(rt)) {
    F.hallEntry = null; F.hallEntryAt = 0; F.hallEntryReturning = false; return null;
  }
  // 押し合いで道の端をまたいでも、戻る札と進む札を繰り返さない。
  const wasReturning = F.hallEntryStep === step && F.hallEntryReturning;
  const roadDist = distToPolyline(P.x, P.z, road);
  // 11/19 02:40 UTC 持ち主（act bot 0225 位置の記録：外堂の段 184〜221秒 本人が (-3,-76) で味方三十人に押され、道から二m 余りのまま
  //   「参道へ戻る」の印が足元に止まり、四十秒立ち尽くして外堂の段の討ち取り0）：戻りが四秒続いても道の三m 半の内なら、戻り終えた事にする。
  if (!wasReturning || F.hallEntryRetT == null) F.hallEntryRetT = rt.t;
  // 11/28 19:50 UTC クラウド 越前一向の持ち主（act bot --mobile 1934：634秒 奥の院で「参道へ戻る」の印に着いても六秒なにも起きない★★）：
  //   道から一m 半〜三m 半の所で印（道の一番近い歩ける点）に着いても、四秒待つまで戻る札のままだった。印の三m 内に着けば、すぐ戻り終えた事にする
  const atRetPt = wasReturning && F.hallEntryPoint && Math.hypot(P.x - F.hallEntryPoint.x, P.z - F.hallEntryPoint.z) < 3;
  const returning = wasReturning ? roadDist > 1.5 && !atRetPt && !(roadDist < 3.5 && rt.t - F.hallEntryRetT > 4) : roadDist >= 3.5;
  if (!returning) F.hallEntryRetT = null;
  if (rt.t < (F.hallEntryAt || 0) && F.hallEntryStep === step && F.hallEntryReturning === returning) return F.hallEntry;
  F.hallEntryAt = rt.t + .5; F.hallEntryStep = step; F.hallEntryReturning = returning;
  const point = F.hallEntryPoint || (F.hallEntryPoint = { x: 0, y: 0, z: 0, i: 0 });
  const probe = F.hallEntryProbe || (F.hallEntryProbe = { x: 0, y: 0, z: 0 });
  let best = Infinity;
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1], b = road[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((P.x - a[0]) * dx + (P.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    // 直近の道が切岸や柵の向こうなら、四歩ごとの途中の口も探す。
    const divisions = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 4));
    for (let k = 0; k <= divisions + 1; k++) {
      const f = k === 0 ? t : (k - 1) / divisions;
      probe.x = a[0] + dx * f; probe.z = a[1] + dz * f;
      probe.y = groundAt(rt.world, probe.x, probe.z, P.y);
      const d = Math.hypot(probe.x - P.x, probe.z - P.z);
      if (d >= best || !templeWalkClear(rt, P, probe)) continue;
      best = d; point.x = probe.x; point.y = probe.y; point.z = probe.z; point.i = i;
    }
  }
  // 11/19 08:05 UTC 持ち主（act bot 0743：221秒 山門の段の初めに「参道へ戻る」の印が百八十秒動かず、本人は三十六m より近づけなかった）：
  //   道のどの点にも真っ直ぐ歩けない時、印が前の段（惣門の道）の古い点に残っていた。その時は道の一番近い点を指し、道筋は templeWay に任せる
  if (best === Infinity) {
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1], b = road[i], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((P.x - a[0]) * dx + (P.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(x - P.x, z - P.z);
      if (d >= best) continue;
      best = d; point.x = x; point.z = z; point.y = groundAt(rt.world, x, z, P.y); point.i = i;
    }
  }
  point.returning = returning;
  if (best < Infinity && !returning) {
    // 道に乗った後は八歩先へ案内する。近い門の点へ毎回戻すと、門の四歩先で往復してしまう。
    let remaining = 8;
    for (let i = point.i; i < road.length && remaining > .001; i++) {
      const end = road[i], dx = end[0] - point.x, dz = end[1] - point.z;
      const len = Math.hypot(dx, dz);
      if (len < .001) continue;
      const travel = Math.min(len, remaining), ax = point.x, az = point.z;
      let walked = 0, blocked = false;
      // 八歩先だけを調べると、途中の曲がり角や段差で失敗した時に
      // 足元の印が残る。一歩ずつ調べ、通れる最後の所まで印を進める。
      for (let d = Math.min(1, travel); ; d = Math.min(d + 1, travel)) {
        probe.x = ax + dx * d / len; probe.z = az + dz * d / len;
        probe.y = groundAt(rt.world, probe.x, probe.z, P.y);
        if (!templeWalkClear(rt, P, probe)) { blocked = true; break; }
        point.x = probe.x; point.y = probe.y; point.z = probe.z; walked = d;
        if (d >= travel) break;
      }
      remaining -= walked;
      if (blocked || travel < len) break;
    }
    // 11/18 15:45 UTC 持ち主（act bot 1540：奥の院の段で印「奥の院への参道」が山門の上 (0,-7) の本人の足元に止まり、
    //   一歩先が門の残骸で通れぬと見なされ、本人が百三十秒立ったまま矢で倒れた。09:50 の 492秒の倒れも同じ所）。
    //   印が本人の一m 半より近くに止まった時は、道の次の角を印にする（歩く道は既存の経路探しに任せる）。
    if (Math.hypot(point.x - P.x, point.z - P.z) < 1.5) {
      for (let i = point.i; i < road.length; i++) {
        const c = road[i];
        if (Math.hypot(c[0] - P.x, c[1] - P.z) < 3) continue;
        point.x = c[0]; point.z = c[1]; point.y = groundAt(rt.world, c[0], c[1], P.y); point.i = i;
        break;
      }
    }
  }
  F.hallEntry = best < Infinity ? point : null;
  return F.hallEntry;
}
function templeOccupation(rt, zone, name) {
  const F = rt.flags;
  const P = rt.player.u.pos;
  const entry = templeEntry(rt, zone);
  // 見通せる残敵を先に示す。堂の中だけに残った時は敵の位置でなく戸口へ案内する。
  // 区域の点検と同じ一秒ごとの処理。兵も座標の入れ物も増やさない。
  // 討死動作中・後送中の兵へ残敵の案内と援軍を向けない。
  F.hallFoe = null;
  F.hallDoor = false;
  F.hallExit = false;
  F.hallAround = false;
  if (zone.test(P.x, P.z) && zone.enemies > 0) {
    let nearest = 24;
    for (const u of rt.army.units) {
      if (u.team === rt.player.u.team || !siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound || !zone.test(u.pos.x, u.pos.z) ||
          Math.abs(u.pos.y - P.y) > 3) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
      if (d < nearest && templeWalkClear(rt, P, u.pos)) { nearest = d; F.hallFoe = u; }
    }
    if (!F.hallFoe && !nakaRoomAt(P.x, P.z, P.y)) {
      for (const u of rt.army.units) {
        if (u.team === rt.player.u.team || !siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound || !zone.test(u.pos.x, u.pos.z) ||
            Math.abs(u.pos.y - P.y) > 3 || !nakaRoomAt(u.pos.x, u.pos.z, u.pos.y)) continue;
        const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
        if (d < nearest && templeWalkClear(rt, P, templeWay(rt.army, rt.player.u, u.pos))) {
          nearest = d; F.hallFoe = u; F.hallDoor = true;
        }
      }
    }
    // 戸口から出た敵や、庭の壁の向こうに残る敵も中心の印に取り残さない。
    if (!F.hallFoe) {
      nearest = Infinity;
      let reachable = false;
      for (const u of rt.army.units) {
        if (u.team === rt.player.u.team || !siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound || !zone.test(u.pos.x, u.pos.z)) continue;
        const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
        // 壁の見通しだけでは、堂の脇の切岸を歩けるとは限らない。
        // 戸口や角への一歩を先に調べ、通れる残敵を距離より優先する。
        const clear = templeWalkClear(rt, P, templeWay(rt.army, rt.player.u, u.pos));
        if ((clear && !reachable) || (clear === reachable && d < nearest)) {
          reachable = clear; nearest = d; F.hallFoe = u;
        }
      }
    }
    if (F.hallFoe) {
      const room = nakaRoomAt(P.x, P.z, P.y);
      const targetRoom = nakaRoomAt(F.hallFoe.pos.x, F.hallFoe.pos.z, F.hallFoe.pos.y);
      F.hallExit = !!room && room.I !== targetRoom?.I;
      F.hallDoor = !room && !!targetRoom;
      F.hallAround = !room && !targetRoom && !!templeHallBetween(rt.army, P, F.hallFoe.pos)
        && rt.army.wallBetween(P, -1, F.hallFoe.pos);
    }
  }
  const text = !zone.test(P.x, P.z) && nakaRoomAt(P.x, P.z, P.y) ? `堂を出て、参道から${name}へ`
    : entry?.returning ? `参道の印へ戻れ。味方と${name}へ`
    : !zone.test(P.x, P.z) ? `参道の印から${name}へ。味方と入れ`
    : F.hallExit ? `堂を出て残る敵へ（あと${zone.enemies}人）`
    : F.hallDoor ? `堂の戸口から中の敵へ（あと${zone.enemies}人）`
    : F.hallAround ? `堂の脇から残る敵へ（あと${zone.enemies}人）`
    : zone.enemies > 0 ? `${name}の敵を味方と払え（あと${zone.enemies}人）`
    : zone.owner === ZONE_STATE.FRIEND ? `${name}の印へ、味方と進め`
    : zone.friends < zone.need ? `${name}で味方を待て（あと${zone.need - zone.friends}人）`
    : rt.t < zone.quietUntil ? `${name}で反撃に備えよ（あと${Math.ceil(zone.quietUntil - rt.t)}秒）`
    : `${name}を守れ（あと${Math.max(0, Math.ceil(zone.hold - zone.holdT))}秒）`;
  // 行き方や残敵の変化では目標の場所と行いを言い替えない。
  rt.obj('main', rt.def.missionHeading(rt), 'main', true);
  // 接近戦の手ほどきが出ても、堂の制圧がどこまで進んだか残す。
  rt.objProgress('main', zone.test(P.x, P.z) && zone.enemies > 0 ? `残る敵 ${zone.enemies}人。味方と押し返せ`
    : zone.owner !== ZONE_STATE.FRIEND && zone.friends < zone.need
      ? `堂の庭へ入れ（味方${zone.friends}人／必要${zone.need}人）` : '');
}

// 麓の後備えや、前の堂に残した守りを制圧の援軍に数えない。
// 先手が減った時だけ必要人数を下げる。敵を払う条件と守る秒数は保つ。
function templeHallNeed(rt) {
  const F = rt.flags;
  if (F.mode !== 'attack' || F.step < 1 || F.step > 3 || !F.SZ ||
      rt.t < (F.hallNeedAt || 0)) return;
  F.hallNeedAt = rt.t + 1;
  const zone = F.SZ.byId[TEMPLE_HALL_IDS[F.step - 1]];
  // 11/9 三巡（織田G）：谷道や森で止まった遠い組まで数えると、堂に本人と数人しか居ないまま
  //   「組を呼び寄せよ」が刻限まで続いた（bot：本堂・奥の院で八分）。堂の中心から三十歩の内に居る味方だけを数える（敵を払い切る条件と守る秒数はそのまま）。
  let available = 0;
  for (const u of rt.army.units) {
    if (u.team !== rt.player.u.team || !siegeFighter(u)) continue;
    const b = u.group?.butai;
    if (b === F.reserve || F.step >= 2 && b === F.scout || F.step === 3 && b === F.flankBow) continue;
    if (zone.pos && Math.hypot(u.pos.x - zone.pos.x, u.pos.z - zone.pos.z) > 30) continue;
    available++;
  }
  zone.need = Math.max(1, Math.min(F.step === 1 ? 5 : F.step === 2 ? 7 : 4, available));
}

// 門を破った後は、残る鉄砲・弓の組も堂へ集める。
// 本堂のために外堂の物見を引き抜かず、麓の後備えも持ち場に残す。
function rallyTempleHall(rt) {
  const F = rt.flags;
  if (F.mode !== 'attack' || F.step < 1 || !F.SZ ||
      (F.step === 1 ? F.gateSomon.struct : F.step === 2 ? F.gateSanmon.struct : null)?.alive ||
      rt.t < (F.hallRallyAt || 0)) return;
  F.hallRallyAt = rt.t + 10;
  if (F.step >= 4) {
    // 下知どおり、物見・弓・別手の槍がそれぞれの堂の残敵を払う。
    // 山道の本人を百歩以上引き返させず、既存の兵と戸口の案内を使う。
    for (let i = 0; i < TEMPLE_HALL_IDS.length; i++) {
      const zone = F.SZ.byId[TEMPLE_HALL_IDS[i]];
      const guard = i === 0 ? F.scout : i === 1 ? F.flankBow : F.flankSpear;
      if (!guard?.real || guard.real.routed || guard.real._pinH || guard._route ||
          !guard.real.units.some(siegeFighter)) continue;
      let foe = null, nearest = Infinity;
      for (const u of rt.army.units) {
        if (u.team !== 1 || !siegeFighter(u) || !zone.test(u.pos.x, u.pos.z)) continue;
        const d = Math.hypot(u.pos.x - guard.pos.x, u.pos.z - guard.pos.z);
        if (d < nearest) { nearest = d; foe = u; }
      }
      if (foe) setRoute(guard, [[foe.pos.x, foe.pos.z]], true);
      else if (zone.owner !== ZONE_STATE.FRIEND || zone.friends < zone.need) {
        setRoute(guard, [[zone.pos.x, zone.pos.z]], true);
      }
    }
    return;
  }
  const zone = F.SZ.byId[F.step === 1 ? 'gezan' : F.step === 2 ? 'hondo' : 'oku'];
  // 奥の院へ進んでも、外堂の物見と本堂の弓は守りに残す。
  const stays = (b) => b === F.reserve || F.step >= 2 && b === F.scout || F.step === 3 && b === F.flankBow;
  if (zone.enemies > 0 && F.hallFoe && siegeFighter(F.hallFoe) && F.hallFoe.hp > 0 &&
      !F.hallFoe.dying && !F.hallFoe.rearWound && zone.test(F.hallFoe.pos.x, F.hallFoe.pos.z)) {
    // 人数が足りても、庭の端に残った敵を中央の槍の組が見落とすことがある。
    // 堂内の敵にも一組だけ寄せる。兵ごとの戸口案内を使い、壁を通り抜けない。
    const foe = F.hallFoe;
    const inside = !!nakaRoomAt(foe.pos.x, foe.pos.z, foe.pos.y);
    let support = null, nearest = 40, needsRoute = false;
    for (const b of F.attackers) {
      if (stays(b) || b.kind !== 'ashigaru' || b._route ||
          !b.real || b.real.routed || b.real._pinH ||
          (b.real.order !== 'hold' && b.real.order !== 'attack') ||
          !b.real.units.some(siegeFighter)) continue;
      // 隊の中心が区域外でも、庭へ入った兵は支援できる。
      // 名簿の先頭が壁の裏にいるだけで、通れる仲間まで待たせない。
      for (const mate of b.real.units) {
        // 制圧人数が足りても、門のすぐ外で止まった槍の組は残敵へ合流させる。
        if (!siegeFighter(mate)) continue;
        const d = Math.hypot(mate.pos.x - foe.pos.x, mate.pos.z - foe.pos.z);
        if (d >= nearest || Math.abs(mate.pos.y - foe.pos.y) >= 3) continue;
        const way = templeWay(rt.army, mate, foe.pos);
        if (!rt.army.wallBetween(mate.pos, -1, way)) {
          nearest = d; support = b;
          // 壁越しに四歩以内でも、戸口や角へ回る下知が要る。
          // 直線の距離だけで待機させると、近い一組が遠い援軍も呼べなくする。
          needsRoute = inside || d > 4 || Math.hypot(way.x - foe.pos.x, way.z - foe.pos.z) > .1;
        }
      }
    }
    if (support) {
      if (needsRoute) setRoute(support, [[foe.pos.x, foe.pos.z]], true);
      // 残敵と向き合う一組だけで、後続を呼ぶ処理まで止めない。
      // 既に間合いにいる少人数の組が毎回選ばれると、人数不足のまま退き陣になる。
      if (zone.friends >= zone.need) return;
    }
  }
  if (zone.friends >= zone.need) return;
  let support = null, most = 0;
  for (const b of F.attackers) {
    if (stays(b) || b._route || !b.real || b.real.routed || b.real._pinH) continue;
    let outside = 0;
    for (const u of b.real.units) if (siegeFighter(u) && !zone.test(u.pos.x, u.pos.z)) outside++;
    // 一人だけ残った槍の組を毎回呼び直し、弓や鉄砲を取り残さない。
    if (outside > most) { most = outside; support = b; }
  }
  if (!support) return;
  const road = F.step === 1 ? OUTER_ROUTE : F.step === 2 ? INNER_ROUTE : BOT_OKU_ROUTE;
  let i = 0;
  while (i < road.length - 1 && road[i][1] < support.pos.z - 4) i++;
  setRoute(support, road.slice(i), true);
  templeSay(rt, '組頭', `${support.kind === 'gun' ? '鉄砲' : support.kind === 'bow' ? '弓' : '槍'}の組、${TEMPLE_HALL_NAMES[zone.id]}へ集まれ`, 4);
}

// 守る側（defend）に切り替える時だけ使う（sim・bot の確かめ用。既定は攻め手）
function mode() { return window.__echizenMode === 'defend' ? 'defend' : 'attack'; }

function baseTerrain(x, z) {
  let h = 0.5 * Math.sin(x * 0.05 - 0.2) * Math.cos(z * 0.04) + 0.3 * Math.sin(z * 0.045 + x * 0.03);
  h += Math.max(0, z + 205) * 0.38;      // 麓から山上へ。実測の縄張りがないため縮めた斜面（+z が登り）
  const dv = distToPolyline(x, z, VALLEY_ROAD);
  h -= Math.max(0, 14 - dv) * 0.35;      // 谷の道の周りはいくらか窪む（伏兵に向く）
  // 周囲の尾根。麓・寺域・谷川の比高を変えない遠景の山（位置と高さは推定）。
  h += 45 * Math.exp(-(((Math.abs(x) - 130) / 48) ** 2) - ((z - 65) / 100) ** 2);
  return h;
}
// 平場の外側は短い土の切岸。登り道だけは別に均し、縁の段差を残さない。
const TERRACES = ECHIZEN_IKKO_PLAN.kuruwa.map((k) => ({
  x0: Math.min(...k.poly.map((p) => p[0])), x1: Math.max(...k.poly.map((p) => p[0])),
  z0: Math.min(...k.poly.map((p) => p[1])), z1: Math.max(...k.poly.map((p) => p[1])), y: k.level(baseTerrain),
}));
function terraceHeight(x, z) {
  let total = baseTerrain(x, z), weight = 1;
  for (const k of TERRACES) {
    const d = Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));
    if (d === 0) { total = k.y; weight = 1; break; }
    // 平場と山肌を四歩で結ぶと、人の背丈を越す壁が道の脇へ立つ。
    // 堂・門の高さは保ち、外側の肩だけを広げて土へつなぐ。
    // 隣の平場の肩が重なっても、順番に上書きしない。
    // 平場へ近づくほどその高さを優先し、縁の内外で同じ高さへつなぐ。
    if (d < 24) {
      const t = d / 24, s = t * t * (3 - 2 * t), w = (1 - s) / s;
      total += k.y * w; weight += w;
    }
  }
  let h = total / weight;
  // 土塁は描いた柵と同じ線から盛る。道の口では零に戻る。
  let bank = 0;
  for (const r of TEMPLE_RIMS) bank = Math.max(bank, 1.1 * Math.max(0, 1 - distToPolyline(x, z, r.pts) / 2.8));
  h += bank;
  for (const ditch of ECHIZEN_IKKO_PLAN.hori) {
    const d = distToPolyline(x, z, ditch.pts);
    h -= ditch.deep * Math.max(0, 1 - d / (ditch.w / 2));
  }
  // 道と堂の平場を避け、山腹だけに浅い土の段を残す。
  let roadD = Infinity, terraceD = Infinity;
  for (const road of TEMPLE_ROADS) roadD = Math.min(roadD, distToPolyline(x, z, road));
  for (const k of TERRACES) terraceD = Math.min(terraceD,
    Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1)));
  const edge = Math.max(0, Math.min(1, (Math.min(roadD, terraceD) - 8) / 6));
  const band = (z + .12 * Math.abs(x)) / 9;
  const phase = band - Math.floor(band);
  h += edge * .8 * (phase - phase * phase * (3 - 2 * phase));
  return h;
}

// 山腹の露岩。地面へ半分埋め、形と材質を一束で共有する。通る道には置かない。
const F54_TRI = !(typeof location !== 'undefined' && /[?&]f54tri=0/.test(location.search));
let slopeRockGeo, slopeRockMat, retainingGeo, retainingMat;
function templeSlopeRocks(rt) {
  if (!slopeRockGeo) {
    slopeRockGeo = new THREE.IcosahedronGeometry(1, 0);
    // 12/11 クラウド F54（1.11 黒い三角）：参道の肩の小石は、束の色（0x9e957d・0x697552）と材質の色と石の絵の三つが掛かり、
    //   嵐の暗い光の下で真っ黒の平たい欠片（地面の黒い三角）に写っていた。同じ寺の石（templeStoneMats・首塚）と同じく底の明るさを足し、色の掛け合わせを一段浅くする（形・数は同じ）。?f54tri=0 で前
    slopeRockMat = new THREE.MeshLambertMaterial(F54_TRI ? { color: 0xd8d4c4, emissive: 0x292821, map: stoneTex() } : { color: 0x8b8974, map: stoneTex() });
  }
  const rocks = new THREE.InstancedMesh(slopeRockGeo, slopeRockMat, 256);
  const stone = new THREE.Object3D(), color = new THREE.Color();
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const x = 26 + (i * 17 % 63), z = -146 + (i * 37 % 210);
    if (TEMPLE_ROADS.some((road) => distToPolyline(x, z, road) < 8) ||
        ECHIZEN_IKKO_PLAN.kuruwa.some((k) => inPoly(k.poly, x, z))) continue;
    const w = .8 + (i % 5) * .3, h = .65 + (i % 3) * .25;
    // 回した岩の裾を全周で調べる。坂の斜め下側にも土が接し、宙に浮く縁を残さない。
    const yaw = i * 2.4, c = Math.cos(yaw), s = Math.sin(yaw);
    let y = rt.world.heightAt(x, z);
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4, dx = Math.cos(a) * w, dz = Math.sin(a) * w * .8;
      y = Math.min(y, rt.world.heightAt(x + dx * c + dz * s, z - dx * s + dz * c));
    }
    stone.position.set(x, y - .15, z); stone.rotation.set(0, yaw, 0);
    stone.scale.set(w, h, w * .8); stone.updateMatrix();
    rocks.setMatrixAt(n, stone.matrix);
    color.setScalar(.8 + (i % 4) * .07); rocks.setColorAt(n++, color);
  }
  // 参道の両肩に埋まった小石。広い山腹だけでなく、乱戦する足元にも土の起伏を残す。
  for (let i = 0; i < 192; i++) {
    const road = TEMPLE_ROADS[i % TEMPLE_ROADS.length];
    const j = (i * 7) % (road.length - 1), a = road[j], b = road[j + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len < .01) continue;
    const t = ((i * 53) % 191) / 191, side = i % 2 ? 1 : -1;
    const offset = side * (4.4 + (i % 9) * .32);
    const x = a[0] + dx * t + dz / len * offset, z = a[1] + dz * t - dx / len * offset;
    if (ECHIZEN_IKKO_PLAN.kuruwa.some((k) => inPoly(k.poly, x, z))) continue;
    const w = .12 + (i % 7) * .045;
    const y = Math.min(rt.world.heightAt(x, z), rt.world.heightAt(x + w, z),
      rt.world.heightAt(x - w, z), rt.world.heightAt(x, z + w), rt.world.heightAt(x, z - w));
    stone.position.set(x, y - .04, z); stone.rotation.set(.1 * (i % 3), i * 2.4, .12);
    stone.scale.set(w * 1.3, w * .55, w); stone.updateMatrix();
    rocks.setMatrixAt(n, stone.matrix);
    color.setHex(F54_TRI ? (i % 3 ? 0xd6cfba : 0xa3ae8c) : i % 3 ? 0x9e957d : 0x697552); rocks.setColorAt(n++, color);
  }
  rocks.count = n; rocks.receiveShadow = rocks.castShadow = true;
  rt.scene.add(rocks);
}
// 参道の脇の首塚（docs/layout-ref/echizen_ikko/01.jpg）。花崗岩の角柱の碑、一段の石の台、
// 半円の龕に座る石仏が大小二つ。碑の字は刻まない。形は一度だけ組んで一つの形にまとめる。
let kubizukaGeo, kubizukaMat;
function templeKubizuka(rt, x, z, yaw) {
  const W = rt.world;
  if (!kubizukaGeo) {
    // 部品ごとの明るさを頂点の色で持たせる（龕の奥を暗く、石仏を明るく。同じ材質のまま一枚の板に見せない）。
    const parts = [], at = (g, px, py, pz, k = 1) => { g.translate(px, py, pz); g = g.toNonIndexed();
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(k), 3)); parts.push(g); };
    // 角の欠けた石。縁だけ丸め、面は平らに残す。
    const block = (w, h, d, r = .025) => {
      const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)));
        v.sub(c); if (v.lengthSq() > 1e-6) v.normalize().multiplyScalar(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z);
      }
      return g;
    };
    at(block(3.4, .32, 2.2, .04), 0, .16, 0, .7);                     // 石の台
    at(block(.42, 2.05, .42, .03), -1.15, .32 + 1.02, .45);       // 角柱の碑
    // 龕：背と両の壁と半円の屋根。前は開け、中は暗く残す。
    const niche = (s, px, pz) => {
      at(block(.9 * s, 1.0 * s, .12 * s), px, .32 + .5 * s, pz - .35 * s, .32);
      for (const sx of [-1, 1]) at(block(.12 * s, 1.0 * s, .7 * s), px + sx * .39 * s, .32 + .5 * s, pz, .8);
      const roof = new THREE.CylinderGeometry(.45 * s, .45 * s, .7 * s, 12, 1, false, -Math.PI / 2, Math.PI);
      roof.rotateX(-Math.PI / 2); at(roof, px, .32 + 1.0 * s, pz, .75);
      at(block(.9 * s, .1 * s, .7 * s), px, .32 + .05 * s, pz, .6);
      // 座る石仏：台座・組んだ膝・胴・丸い頭。
      const lap = new THREE.CylinderGeometry(.3 * s, .32 * s, .16 * s, 10); lap.scale(1, 1, .7); at(lap, px, .32 + .18 * s, pz + .12 * s, 1.1);
      const body = new THREE.SphereGeometry(.22 * s, 10, 8); body.scale(1, 1.35, .8); at(body, px, .32 + .42 * s, pz + .06 * s, 1.1);
      const head = new THREE.SphereGeometry(.12 * s, 10, 8); at(head, px, .32 + .78 * s, pz + .06 * s, 1.15);
    };
    niche(1.25, .75, .1);
    niche(.85, -.3, .2);
    kubizukaGeo = mergeGeometries(parts);
    kubizukaGeo.computeVertexNormals();
    // 灯籠の火が届かない側でも、花崗岩の白っぽさと石仏の丸みが夜目に残る明るさ。
    kubizukaMat = new THREE.MeshLambertMaterial({ color: 0xb2ae9f, emissive: 0x24231e, map: stoneTex(), vertexColors: true });
  }
  // 台の四隅のいちばん低い所に据え、坂の下側に浮く縁を残さない。
  const c = Math.cos(yaw), s = Math.sin(yaw);
  let y = W.heightAt(x, z);
  for (const [dx, dz] of [[-1.7, -1.1], [1.7, -1.1], [-1.7, 1.1], [1.7, 1.1]]) y = Math.min(y, W.heightAt(x + dx * c + dz * s, z - dx * s + dz * c));
  const mesh = new THREE.Mesh(kubizukaGeo, kubizukaMat);
  mesh.position.set(x, y - .12, z); mesh.rotation.y = yaw;
  mesh.castShadow = mesh.receiveShadow = true;
  rt.scene.add(mesh);
  return mesh;
}
// 参道の脇の土に苔の島と杉の落ち葉。地面の一色の茶を、足元の近くだけ崩す（平たい円盤を地へ沿わせる。光は足さない）。
function templeForestFloor(rt, cx, cz, r) {
  const W = rt.world;
  const disc = new THREE.CircleGeometry(1, 9);
  disc.rotateX(-Math.PI / 2);
  // 縁をいびつにし、丸い札に見せない。
  const p = disc.attributes.position;
  for (let i = 1; i < p.count; i++) { const k = .7 + .3 * Math.abs(Math.sin(i * 2.7)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: stoneTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const N = 420, mesh = new THREE.InstancedMesh(disc, mat, N);
  const o = new THREE.Object3D(), color = new THREE.Color();
  let n = 0;
  for (let i = 0; i < N * 3 && n < N; i++) {
    const a = i * 2.39996, d = r * Math.sqrt(((i * 37) % 997) / 997);
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    // 石段の上は踏まれて残らない。
    if (distToPolyline(x, z, [[-.8, -165], [-1.6, -124]]) < 2.1) continue;
    const moss = i % 3 === 0, w = moss ? .2 + (i % 7) * .05 : .18 + (i % 5) * .08;
    o.position.set(x, W.heightAt(x, z) + .02, z);
    o.rotation.set(Math.atan2(W.heightAt(x, z + .5) - W.heightAt(x, z - .5), 1) * -1, i * 1.7, Math.atan2(W.heightAt(x + .5, z) - W.heightAt(x - .5, z), 1));
    o.scale.set(w, 1, w * (.6 + (i % 4) * .12)); o.updateMatrix();
    mesh.setMatrixAt(n, o.matrix);
    // 苔は湿った暗い緑、落ち葉は杉の赤茶と朽ちた焦げ茶。
    // 石の絵の暗さを打ち消す倍率で、まわりの土と同じ明るさにそろえる。
    if (moss) color.setRGB(.8, 1.05, .5); else if (i % 4 === 1) color.setRGB(1.35, .9, .55); else color.setRGB(1.15, .78, .5);
    mesh.setColorAt(n++, color);
  }
  mesh.count = n; mesh.receiveShadow = true;
  rt.scene.add(mesh);
}
// 耐久の区画は保ち、横木の形だけ短く割って切岸の地面へ追従させる。
function templeFence(world, seg, opt) {
  const [ax, az, bx, bz] = seg, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
  const parts = [];
  for (let i = 0; i < n; i++) parts.push(palisade(world,
    [ax + (bx - ax) * i / n, az + (bz - az) * i / n,
      ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n], { ...opt, batch: null }));
  const geo = mergeGeometries(parts.map((p) => p.geometry));
  for (const p of parts) p.geometry.dispose();
  // 寺の柵の区画も入れ物へ積み、一つずつ描かない（四十回ほど描いていた）
  const part = kitFence(opt.batch, geo, parts[0].material);
  if (part) return part;
  const mesh = new THREE.Mesh(geo, parts[0].material);
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.camBlock = true;
  return mesh;
}
// 写真の井楼を手本にした臨時の物見。城の屋根付き櫓を山寺へ持ち込まない。
// 二台とも単位形と材質を共有し、柱・横木・縄・板・木口を五回で描く。
let fieldBoxGeo, fieldLogGeo, fieldMats;
// 割った板と皮付き丸太を同じ木目にしない。樹皮の縦割れは小さな絵一枚で共用する。
function fieldBarkTex() {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#a69b89'; ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 160; i++) {
    const x = (i * 47) % 128, y = (i * 83) % 256, length = 12 + i % 43;
    ctx.strokeStyle = i % 3 ? '#786e60' : '#c6baa4';
    ctx.lineWidth = 1 + i % 3;
    // 上下の継ぎ目にも同じ割れを回す。
    for (const offset of [-256, 0]) {
      ctx.beginPath(); ctx.moveTo(x, y + offset);
      ctx.lineTo(x + (i % 5 - 2), y + length / 2 + offset);
      ctx.lineTo(x, y + length + offset); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// 板囲いは丸太と別の薄い木肌。縦の割れと裾の雨染みを一枚に描き、二台で共用する。
// 12/12 10:50 UTC 重さ：井楼と荷の板で二度描いて同じ絵が二枚あった（絵の数え）→一枚を使い回す
let fieldBoardTexCache = null;
function fieldBoardTex() {
  if (fieldBoardTexCache) return fieldBoardTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ded8c9'; ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 72; i++) {
    const x = (i * 47) % 128, y = (i * 83) % 256;
    ctx.strokeStyle = i % 3 ? 'rgba(89,79,62,.18)' : 'rgba(255,249,223,.3)';
    ctx.lineWidth = i % 7 ? 1 : 2;
    for (const offset of [-256, 0]) {
      ctx.beginPath(); ctx.moveTo(x, y + offset);
      ctx.lineTo(x + i % 3 - 1, y + 18 + i % 53 + offset); ctx.stroke();
    }
  }
  const stain = ctx.createLinearGradient(0, 190, 0, 256);
  stain.addColorStop(0, 'rgba(67,62,45,0)');
  stain.addColorStop(1, 'rgba(67,62,45,.32)');
  ctx.fillStyle = stain; ctx.fillRect(0, 190, 128, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return (fieldBoardTexCache = tex);
}
// 12/12 重さ：二つの井楼（左右の見張り台）は材質が同じなので、into に渡すと五つの束へ足すだけにする（描く回数は塔の数によらず五回）。
function fieldLookout(world, x, z, into = null) {
  if (!fieldBoxGeo) {
    fieldBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    fieldLogGeo = new THREE.CylinderGeometry(1, 1.12, 1, 6);
    fieldMats = [0x5a4b39, 0x847259, 0xb09b70, 0xa28c66, 0x9a896b].map((color, k) =>
      new THREE.MeshLambertMaterial({ color, map: k === 0 ? fieldBarkTex() : k === 3 ? fieldBoardTex() : k === 2 || k === 4 ? null : woodTex() }));
  }
  const root = new THREE.Group(), rows = [[], [], [], [], []], y0 = world.heightAt(x, z);
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const box = (k, px, py, pz, w, h, d, rot = 0) => {
    dummy.position.set(px, py, pz); dummy.rotation.set(0, rot, 0);
    dummy.scale.set(w, h, d); dummy.updateMatrix(); rows[k].push(dummy.matrix.clone());
  };
  const log = (k, ax, ay, az, bx, by, bz, r) => {
    a.set(ax, ay, az); b.set(bx, by, bz).sub(a);
    dummy.position.copy(a).addScaledVector(b, .5);
    dummy.quaternion.setFromUnitVectors(up, b.clone().normalize());
    dummy.scale.set(r, b.length(), r); dummy.updateMatrix(); rows[k].push(dummy.matrix.clone());
    if (k === 0 && r >= .07) {
      // 樹皮と同じ色だった切り口を分ける。写真の横木の突き出しを木地で読ませる。
      const length = b.length();
      for (const t of [0, 1]) {
        dummy.position.copy(a).addScaledVector(b, t ? 1 + .003 / length : -.003 / length);
        dummy.scale.set(r * (t ? 1 : 1.12), .009, r * (t ? 1 : 1.12));
        dummy.updateMatrix(); rows[4].push(dummy.matrix.clone());
      }
    }
  };
  const H = 4.2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const bottom = world.heightAt(x + sx * .9, z + sz * .9) - y0 - .25;
    log(0, sx * .9, bottom, sz * .9, sx * .9, H + 1.2, sz * .9, .13);
    solidCircle(x + sx * .9, z + sz * .9, .18);
  }
  for (let y = .55; y < H; y += .72) for (const side of [-1, 1]) {
    log(0, -1.16, y, side * .9, 1.16, y, side * .9, .075);
    log(0, side * .9, y + .14, -1.16, side * .9, y + .14, 1.16, .075);
    for (const end of [-1, 1]) {
      // 太い一塊の筒だった縄を三巻きに分け、交わる横木にも斜めに掛ける。
      for (const dy of [-.045, .005, .055])
        log(2, end * .9, y + dy, side * .9, end * .9, y + dy + .025, side * .9, .154);
      for (const sg of [-1, 1])
        log(2, end * .9 - .09, y - sg * .1, side * 1.005,
          end * .9 + .09, y + sg * .1, side * 1.005, .013);
    }
  }
  // 写真の井楼のように、横木だけの梯子状の脚へ斜めの筋交いを渡す。
  // 南の梯子口は空け、背面と両側面の上下二段を交互に支える。
  for (let tier = 0; tier < 2; tier++) {
    const low = .69 + tier * 1.44, high = low + 1.44, sign = tier ? -1 : 1;
    log(0, -sign * .9, low - .14, -.99, sign * .9, high - .14, -.99, .055);
    for (const side of [-1, 1])
      log(0, side * .99, low, -sign * .9, side * .99, high, sign * .9, .055);
  }
  // 写真の床下の根太と方杖。張り出す板の端を、横木二本だけで浮かせない。
  // 梯子のある南面は空け、左右の柱から外へ突き出す桁を支える。
  for (const side of [-1, 1]) {
    log(0, -1.3, H - .27, side * .9, 1.3, H - .27, side * .9, .105);
    for (const end of [-1, 1])
      log(0, end * .9, H - 1.1, side * .9, end * 1.22, H - .27, side * .9, .065);
  }
  for (const px of [-.85, 0, .85])
    box(1, px, H - .11, 0, .11, .14, 2.3);
  // 張り出した床は板の継ぎ目を残す。南面の中央は梯子口。
  for (let i = 0; i < 9; i++) box(1, (i - 4) * .255, H, 0, .245, .1, 2.3);
  for (const side of [-1, 1]) {
    box(1, 0, H - .15, side * .8, 2.6, .18, .14);
    for (let i = 0; i < 7; i++) {
      const p = (i - 3) * .3;
      if (!(side === 1 && Math.abs(p) < .45)) {
        // 狭間は黒塗りにせず上下の板を分けて抜く。
        if (i === 1 || i === 5) {
          box(3, p, H + .35, side * 1.08, .285, .6, .05);
          box(3, p, H + .98, side * 1.08, .285, .26, .05);
        } else box(3, p, H + .58, side * 1.08, .285, 1.06, .05);
      }
      // 横面にも二つの四角い狭間。写真と同じく板そのものを上下へ分ける。
      if (i === 1 || i === 5) {
        box(3, side * 1.08, H + .35, p, .285, .6, .05, Math.PI / 2);
        box(3, side * 1.08, H + .98, p, .285, .26, .05, Math.PI / 2);
      } else box(3, side * 1.08, H + .58, p, .285, 1.06, .05, Math.PI / 2);
    }
    for (const y of [H + .25, H + .92]) {
      box(1, side * 1.04, y, 0, .07, .07, 2.14);
      // 正面と背面の板も内側の横桟へ留める。梯子口は塞がない。
      if (side === -1) box(1, 0, y, side * 1.04, 2.14, .07, .07);
      else for (const end of [-1, 1]) box(1, end * .78, y, side * 1.04, .58, .07, .07);
      // 四角い縄の塊を、板と横桟を挟む三巻きと交差する結びへ替える。
      // 南の中央の梯子口を避け、板囲いの端だけを留める。
      for (const end of [-1, 1]) {
        for (const offset of [-.025, 0, .025]) {
          log(2, side * 1.12, y - .065, end * .8 + offset,
            side * 1.12, y + .065, end * .8 + offset, .012);
          log(2, end * .8 + offset, y - .065, side * 1.12,
            end * .8 + offset, y + .065, side * 1.12, .012);
          for (const dy of [-.065, .065]) {
            log(2, side * 1.005, y + dy, end * .8 + offset,
              side * 1.12, y + dy, end * .8 + offset, .012);
            log(2, end * .8 + offset, y + dy, side * 1.005,
              end * .8 + offset, y + dy, side * 1.12, .012);
          }
        }
        for (const sg of [-1, 1]) {
          log(2, side * 1.118, y - .06, end * .8 - sg * .045,
            side * 1.118, y + .06, end * .8 + sg * .045, .011);
          log(2, end * .8 - sg * .045, y - .06, side * 1.118,
            end * .8 + sg * .045, y + .06, side * 1.118, .011);
        }
      }
    }
  }
  const footZ = 2.9, footY = world.heightAt(x, z + footZ) - y0;
  for (const side of [-1, 1]) log(0, side * .29, footY, footZ, side * .29, H + .1, .92, .045);
  for (let i = 1; i <= 12; i++) {
    const t = i / 13;
    log(1, -.32, footY + (H - footY) * t, footZ + (.92 - footZ) * t,
      .32, footY + (H - footY) * t, footZ + (.92 - footZ) * t, .025);
  }
  const out = into || [[], [], [], [], []], at = new THREE.Matrix4().makeTranslation(x, y0, z);
  rows.forEach((list, k) => list.forEach((matrix, i) => {
    // 板ごとの灰褐色のむらと、土へ埋まる柱の暗さ。材質と描画回数は共用のまま。
    let shade = k === 2 ? 1 : .88 + ((i * 7) % 6) * .025;
    if (k === 0 && i < 4) shade *= .86;
    out[k].push([into ? matrix.premultiply(at) : matrix, shade]);
  }));
  if (into) return null;
  fieldLookoutMeshes(root, out);
  root.position.set(x, y0, z);
  return root;
}
function fieldLookoutMeshes(root, rows) {
  const color = new THREE.Color();
  rows.forEach((list, k) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(k === 0 || k === 2 || k === 4 ? fieldLogGeo : fieldBoxGeo, fieldMats[k], list.length);
    list.forEach(([matrix, shade], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, color.setScalar(shade)); });
    mesh.computeBoundingSphere?.();
    mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
  });
  return root;
}
function fieldLookouts(world, spots) {
  const rows = [[], [], [], [], []];
  for (const [x, z] of spots) fieldLookout(world, x, z, rows);
  return fieldLookoutMeshes(new THREE.Group(), rows);
}
// 台は水平に保ち、四本の脚をそれぞれの地面へ埋める。斜面へ台ごと傾けない。
function templeLookout(world, x, z) {
  return fieldLookout(world, x, z);
  const tower = monomidai(world, x, z, 0);
  for (const post of tower.children.slice(0, 4)) {
    const bottom = world.heightAt(x + post.position.x, z + post.position.z) - tower.position.y - .2;
    const length = Math.max(.2, 4.2 - bottom);
    post.scale.y = length / 4.2;
    post.position.y = 4.2 - length / 2;
  }
  return tower;
}
// 鐘楼も近景の木造建物と同じ板葺きへ。鐘と四本柱、当たりは既存の物を使う。
// 復元図のない山寺なので、写真の簡素な切妻・押さえ木を手本に補う。
let bellRoofGeo, bellRoofMat;
function templeBellTower(world, x, z) {
  const tower = shoro(world, x, z, 0);
  const oldRoof = tower.children.find((m) => m.geometry?.type === 'ConeGeometry');
  if (oldRoof) { tower.remove(oldRoof); oldRoof.geometry.dispose(); }
  if (!bellRoofGeo) {
    bellRoofGeo = new THREE.BoxGeometry(1, 1, 1);
    bellRoofMat = new THREE.MeshLambertMaterial({ color: 0x80715d, map: woodTex() });
  }
  const rows = [], shades = [], dummy = new THREE.Object3D();
  const put = (px, py, pz, w, h, d, angle, shade) => {
    dummy.position.set(px, py, pz); dummy.rotation.set(0, 0, angle);
    dummy.scale.set(w, h, d); dummy.updateMatrix();
    rows.push(dummy.matrix.clone()); shades.push(shade);
  };
  const run = 1.85, rise = 1.05, angle = Math.atan2(rise, run), slope = Math.hypot(run, rise);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      put(side * run / 2, 3 + rise / 2 + (i % 3) * .006, (i - 4.5) * .32,
        slope + .06, .09, .312, -side * angle, .85 + (i % 4) * .06);
    for (const t of [.3, .78])
      put(side * run * t, 3 + rise * (1 - t) + .1, 0, .09, .1, 3.32, 0, .64);
    // 妻端の破風と軒下の垂木を屋根と一緒に一回で描く。
    for (const zz of [-1.62, -1, 0, 1, 1.62])
      put(side * run / 2, 3 + rise / 2 - .1, zz, slope + .12, .14, .1, -side * angle, .68);
  }
  put(0, 4.16, 0, .25, .14, 3.45, 0, .66);
  const roof = new THREE.InstancedMesh(bellRoofGeo, bellRoofMat, rows.length), color = new THREE.Color();
  rows.forEach((matrix, i) => { roof.setMatrixAt(i, matrix); color.setScalar(shades[i]); roof.setColorAt(i, color); });
  roof.castShadow = roof.receiveShadow = true;
  tower.add(roof);
  return tower;
}
// 倉の寸法と戸口を保ち、灰色の一枚面と石置きを、写真の茶褐色の板・押さえ木へ替える。
function templeStore(world, x, z, rot) {
  const store = hut(world, x, z, 5, 4, rot, { h: 2.6, ita: true, wall: 0x6a5c48,
    boardRoof: true, weatheredBoards: true, boardRoofColors: [0x786550, 0x685944, 0x89745b, 0x72614c] });
  store.userData.flammable = true;
  return store;
}
// 写真の井楼・裏方小屋と同じ、丸太・割板・縄で組んだ荷置き場。
// 寸法と置き場所は補完。遠くでは小屋と荷の輪郭だけ、近くでは板目・縄・桶の内側を見せる。
let fieldSupplyGeo, fieldSupplyMats;
function fieldSupplies(rt, x, z, shelter = false) {
  if (!fieldSupplyGeo) {
    fieldSupplyGeo = [new THREE.BoxGeometry(1, 1, 1),
      new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.TorusGeometry(1, .035, 3, 12)];
    fieldSupplyMats = [
      new THREE.MeshLambertMaterial({ color: 0x78634b, map: woodTex() }),
      new THREE.MeshLambertMaterial({ color: 0xa99672, map: fieldBoardTex() }),
      new THREE.MeshLambertMaterial({ color: 0x9b8863 }),
      new THREE.MeshLambertMaterial({ color: 0x38382e }),
    ];
  }
  const W = rt.world, y0 = W.heightAt(x, z), near = new THREE.Group(), far = new THREE.Group();
  const rows = new Map(), coarse = new Map(), dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  const ground = (px, pz) => W.heightAt(x + px, z + pz) - y0;
  const save = (geo, mat, distant) => {
    dummy.updateMatrix();
    const key = geo * 4 + mat;
    if (distant !== 2) {
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key).push(dummy.matrix.clone());
    }
    if (distant) {
      if (!coarse.has(key)) coarse.set(key, []);
      coarse.get(key).push(dummy.matrix.clone());
    }
  };
  const box = (mat, px, py, pz, w, h, d, tilt = 0, distant = false) => {
    dummy.position.set(px, py, pz); dummy.rotation.set(tilt, 0, 0);
    dummy.scale.set(w, h, d); save(0, mat, distant);
  };
  const pole = (mat, ax, ay, az, bx, by, bz, radius, distant = false) => {
    direction.set(bx - ax, by - ay, bz - az);
    const length = direction.length();
    dummy.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    dummy.quaternion.setFromUnitVectors(up, direction.normalize());
    dummy.scale.set(radius, length, radius); save(1, mat, distant);
  };
  const hoop = (px, py, pz, radius, horizontal = true) => {
    dummy.position.set(px, py, pz); dummy.rotation.set(horizontal ? Math.PI / 2 : 0, 0, 0);
    dummy.scale.setScalar(radius); save(2, 2, false);
  };
  if (shelter) {
    // 背の低い片流れ。幕の裏へ納め、陣の中央と大将の退路は空ける。
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const bottom = ground(sx * 1.35, sz * .85) - .12;
      pole(0, sx * 1.35, bottom, sz * .85, sx * 1.35, 1.9 - sz * .18, sz * .85, .065, true);
      for (const dy of [-.035, 0, .035]) hoop(sx * 1.35, 1.72 + dy - sz * .18, sz * .85, .09);
    }
    for (const sz of [-1, 1]) pole(0, -1.55, 1.9 - sz * .18, sz * .85,
      1.55, 1.9 - sz * .18, sz * .85, .075, true);
    // 遠景専用の一枚屋根は近景へ重ねない。
    for (let i = 0; i < 12; i++) box(0, (i - 5.5) * .27, 1.98, 0, .258, .065, 2.3, .21);
    box(0, 0, 1.98, 0, 3.25, .065, 2.3, .21, 2);
    for (const pz of [-.66, .66]) box(0, 0, 1.98 - pz * .21 + .065, pz, 3.4, .065, .07);
    // 裏の筋交いと横木。正面を開け、布の天幕に見える細い脚だけの形を避ける。
    pole(0, -1.35, .3, -.85, 1.35, 1.95, -.85, .04, true);
    pole(0, -1.35, 1, -.85, 1.35, 1, -.85, .05, true);
    for (let i = 0; i < 9; i++) box(0, (i - 4) * .3, ground((i - 4) * .3, 0) + .025,
      0, .28, .04, 1.45);
  }
  // 薪は小さな三角積み。断面を明るくし、帯で縛った棒の塊にしない。
  for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 4 - tier; i++) {
    const px = -.7 + (i - (3 - tier) / 2) * .2, pz = -.12;
    const py = ground(px, pz) + .14 + tier * .17;
    pole(0, px, py, pz - .58, px, py, pz + .58, .095, true);
    pole(1, px, py, pz - .589, px, py, pz - .575, .083);
    pole(1, px, py, pz + .575, px, py, pz + .589, .083);
  }
  // 水桶は底・箍・十二枚の側板で開口を残す。黒い円板を水面にしない。
  for (let n = 0; n < 2; n++) {
    const px = .65 + n * .65, pz = n ? .45 : -.25, bottom = ground(px, pz) + .04;
    pole(0, px, bottom, pz, px, bottom + .05, pz, .255);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      dummy.position.set(px + Math.cos(a) * .25, bottom + .24, pz + Math.sin(a) * .25);
      dummy.rotation.set(0, -a, 0); dummy.scale.set(.035, .46, .126); save(0, 0, false);
    }
    for (const dy of [.08, .37]) hoop(px, bottom + dy, pz, .272);
    // 遠くでは蓋付きの荷として閉じ、近くの開いた桶と切り替える。
    dummy.position.set(px, bottom + .23, pz); dummy.rotation.set(0, 0, 0);
    dummy.scale.set(.27, .46, .27); save(1, 0, 2);
    if (!n) {
      pole(3, px, bottom + .12, pz, px, bottom + .135, pz, .23);
      pole(0, px - .3, bottom + .51, pz, px + .3, bottom + .51, pz, .025);
    } else box(0, px, bottom + .51, pz, .54, .045, .48, .16);
  }
  // 門攻め用の予備縄。毎コマ動かさず、交差した巻きと端だけを描く。
  for (let i = 0; i < 4; i++) hoop(.4, ground(.4, 1.05) + .035 + i * .022, 1.05, .23 - i * .025);
  pole(2, .55, ground(.55, 1.12) + .04, 1.12, .95, ground(.95, 1.3) + .04, 1.3, .013);
  const bake = (lists, group) => {
    const color = new THREE.Color();
    for (const [key, matrices] of lists) {
      if (!matrices.length) continue;
      const mesh = new THREE.InstancedMesh(fieldSupplyGeo[Math.floor(key / 4)], fieldSupplyMats[key % 4], matrices.length);
      matrices.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix); color.setScalar(.83 + (i * 7 % 6) * .035); mesh.setColorAt(i, color);
      });
      // 小物は影の再描画を増やさず、月光と既存の篝火を受ける。
      mesh.receiveShadow = true; group.add(mesh);
    }
  };
  bake(rows, near); bake(coarse, far);
  const lod = new THREE.LOD();
  lod.position.set(x, y0, z); lod.addLevel(near, 0); lod.addLevel(far, 32, .15);
  // 夜霧の向こうは省く。切り替えには幅を持たせ、境界でちらつかせない。
  lod.addLevel(new THREE.Group(), 85, .15); rt.scene.add(lod);
}
// 寄せ手の控えの両翼だけを備える。参道・谷道と里の避難路を横切らない。
// 滝川勢の紋は兵と同じ物。寺の衆徒へ本願寺の紋を借りない。
function fieldCamp(rt) {
  const W = rt.world, cx = VILLAGE.x - 16, cz = VILLAGE.z;
  // 控えの幕を左右に分け、中央四歩を陣の出入りと大将の退路に残す。
  for (const side of [-1, 1]) rt.scene.add(jinmaku(W, cx + side * 4.5, cz - 2, 5, 6, 5, { mon: ODA.flag, contour: true, fieldHem: true }));
  for (const [ax, az, bx, bz] of [[8, -177, 18, -177], [39, -177, 49, -177]]) {
    // 線の左手が敵側。山上（+z）へ横木と乱杭、麓側へ控えと塹壕を向ける。
    rt.scene.add(bobosaku(W, [bx, bz, ax, az]));
  }
  // 写真の置き楯は、窓も紋も無い縦板二枚と黒い上帯。
  // 二枚ずつ据え、間の通り口も当たりと一致させる。支えは麓側。
  for (const [ax, bx] of [[8, 12], [45, 49]]) rt.scene.add(tateNarabi(W, bx, -181, ax, -181, { fieldPairs: true, fieldTimber: true }));
  // 写真の指物の列を手本に、一段おきに半歩外へ振る。
  // 同じ滝川の紋を保ち、竿を直立させて前後の布が重なり切らないようにする。
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const flag = nobori(W, cx + side * (8 + (i % 2) * 1.2), cz - 5 + i * 3.2, ODA.flag, 4.2);
    flag.rotation.x = flag.rotation.z = 0;
    flag.scale.y = 4.2 / 4;   // 11/22 幟の形は半メートル刻みの高さ（props.js nobori）。4.2 の丈は縦の伸びで写す
    rt.scene.add(flag);
  }
  fieldSupplies(rt, cx - 7, cz - 10, true);
}
// 道の横傾きを削り、切岸と土塁の口も歩ける地面にそろえる。
// 同じ高さの目安を全ての道に使い、分かれ道で段差を作らない。
const ROAD_LEVELS = [[-220, baseTerrain(0, -220)], [-150, baseTerrain(0, -150)], [-110, baseTerrain(0, -110)],
  [-70, TERRACES[0].y], [-34, TERRACES[0].y], [-4, TERRACES[1].y],
  [20, TERRACES[1].y], [44, TERRACES[2].y], [70, TERRACES[2].y], [118, baseTerrain(0, 118)]];
// 本堂の南端で平場に着く。中央だけ低いまま二十歩先まで登らせると、
// 堂の横に深い溝ができ、兵が道の側壁へ取り付いていた。
function height(x, z) {
  const ground = terraceHeight(x, z);
  let best = Infinity;
  for (const road of TEMPLE_ROADS) best = Math.min(best, distToPolyline(x, z, road));
  if (best >= 22) return ground;
  let roadY = baseTerrain(0, z);
  for (let i = 1; i < ROAD_LEVELS.length; i++) {
    const a = ROAD_LEVELS[i - 1], b = ROAD_LEVELS[i];
    if (z >= a[0] && z <= b[0]) { roadY = a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); break; }
  }
  // 押し合う列の足元は幅七・六歩で均し、外側は二十二歩まで緩い肩を残す。
  // 列の幅を保ったまま、狭い帯の端に幹のような崖が戻るのを防ぐ。
  const shoulder = Math.max(0, best - 3.8) * .45;
  const graded = Math.max(roadY - shoulder, Math.min(roadY + shoulder, ground));
  const t = Math.max(0, Math.min(1, (22 - best) / 12));
  return ground + (graded - ground) * t * t * (3 - 2 * t);
}

// 部隊の多点の道。確保する堂では到着後に構え、次の下知まで持ち場を離れない。
// 途中から続ける（resumeSteps）：前の段の門を音もなく破り、取った堂を味方の物にしてから次の段へ入る
function ikkoResumeTo(rt, def, step) {
  const F = rt.flags;
  if (F.step >= step) return;
  if (F.step < 1) def.assault(rt);
  const hud = rt.hud, keep = { say: rt.say, banner: rt.banner, bark: hud.bark };
  rt.say = () => {}; rt.banner = () => {}; hud.bark = () => {};
  try {
    for (const [need, gate, id] of [[2, F.gateSomon, 'gezan'], [3, F.gateSanmon, 'hondo']]) {
      if (step < need) continue;
      const st = gate?.struct;
      if (st?.alive) rt.army.damage(st, (st.hp + 1) / Math.max(0.05, 1 - (st.armor || 0)), rt.player.u, { kind: 'ram' });
      const z = F.SZ?.byId?.[id];
      if (z) { z.owner = ZONE_STATE.FRIEND; z.fallen = true; }
    }
  } finally { rt.say = keep.say; rt.banner = keep.banner; hud.bark = keep.bark; }
  for (let s = Math.max(2, F.step + 1); s <= step; s++) def.nextAttack(rt, s);
}

// 組がもう過ぎた道の点を前から捨てる（下って戻らない）。最後の一点は残す。
function templeRouteAhead(b, pts) {
  const p = b.real?.count ? b.real.center() : b.pos;
  let i = 0;
  while (i < pts.length - 1) {
    const a = pts[i], n = pts[i + 1];
    if (Math.hypot(p.x - n[0], p.z - n[1]) < Math.hypot(a[0] - n[0], a[1] - n[1])) i++; else break;
  }
  return pts.slice(i);
}
function setRoute(b, pts, hold = false, facing = null) {
  b._columnRoad = b._columnRoad ? [...b._columnRoad, ...pts] : [[b.pos.x - Math.sin(b.facing) * (b.lightDepth || 8), b.pos.z - Math.cos(b.facing) * (b.lightDepth || 8)], [b.pos.x, b.pos.z], ...pts];
  b._gateWait = false; b._arriveHold = hold; b._arriveFacing = facing; b._route = pts; b._i = 0; advance(b);
}

// 軽い兵も一人ずつ道の曲がりへ沿わせる。背丈・肩幅と置き換え済みの席は保つ。
// 行列の後ろが曲がり角を抜けるまでは、堂へ着いた先頭と同じ点へ瞬間移動させない。
function mountainColumn(b) {
  const L = b.light;
  // 視野の外の遠景は形を作らない（emptyDistantArmy）。部品の無い隊は沿わせない。
  if (!L || !L.army?.parts?.body) return;
  const A = L.army, P = A.parts, base = new Float32Array(A.n * 16);
  const meshes = [P.body, P.flags, P.shade].filter(Boolean);   // 共通の隊に影の板は無いので、無い部品は更新しない。
  const m = new THREE.Matrix4(), turn = new THREE.Matrix4(), inv = new THREE.Matrix4(), p = new THREE.Vector3();
  const size = new THREE.Vector3();
  let front = 0;
  for (let i = 0; i < A.n; i++) {
    const saved = A.saved?.get(i);
    if (saved) m.copy(saved[0][2]); else P.body.getMatrixAt(i, m);
    m.toArray(base, i * 16);
    front = Math.max(front, (m.elements[12] - A.cx) * Math.sin(A.face0) + (m.elements[14] - A.cz) * Math.cos(A.face0));
  }
  const tick = A.tick;
  let wait = 0, elapsed = 0, drawn = null;
  A.tick = (dt) => {
    tick(dt);
    elapsed += dt;
    wait -= dt;
    const road = b._columnRoad;
    if (wait > 0 || !road || A.rout) return;
    wait = .25;
    L.updateWorldMatrix(true, false); inv.copy(L.matrixWorld).invert();
    p.set(A.cx + A.off.x, 0, A.cz + A.off.z).applyMatrix4(L.matrixWorld);
    let progress = 0, best = Infinity, length = 0, gateAt = Infinity;
    const gate = b._routeGate;
    for (let j = 1; j < road.length; j++) {
      const a = road[j - 1], c = road[j], dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
      if (!len) continue;
      const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (len * len)));
      const d = Math.hypot(p.x - a[0] - dx * t, p.z - a[1] - dz * t);
      if (d < best) { best = d; progress = length + len * t; }
      length += len;
      if (gate?.alive && c[0] === (gate.seg[0] + gate.seg[2]) / 2 && c[1] === (gate.seg[1] + gate.seg[3]) / 2) gateAt = length;
    }
    progress = Math.min(progress, gateAt - front - 1);
    if (drawn === null) drawn = Math.min(b.lightDepth || 8, progress);
    drawn += Math.max(-elapsed * 1.3, Math.min(elapsed * 1.3, progress - drawn));
    progress = drawn; elapsed = 0;
    for (let i = 0; i < A.n; i++) {
      if (A.taken[i] || A.hid[i] > 0) continue;
      m.fromArray(base, i * 16);
      // 人と旗は同じ直立の座標を使う。坂や元の傾きを継ぎ足して裏返さない。
      size.set(Math.hypot(m.elements[0], m.elements[1], m.elements[2]),
        Math.hypot(m.elements[4], m.elements[5], m.elements[6]),
        Math.hypot(m.elements[8], m.elements[9], m.elements[10]));
      const along = (m.elements[12] - A.cx) * Math.sin(A.face0) + (m.elements[14] - A.cz) * Math.cos(A.face0);
      const across = (m.elements[12] - A.cx) * Math.cos(A.face0) - (m.elements[14] - A.cz) * Math.sin(A.face0);
      let at = progress + along;
      let x = road[0][0], z = road[0][1], yaw = A.face0;
      for (let j = 1; j < road.length; j++) {
        const a = road[j - 1], c = road[j], dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
        if (!len) continue;
        if (at <= len || j === road.length - 1) { yaw = Math.atan2(dx, dz); x = a[0] + dx * at / len; z = a[1] + dz * at / len; break; }
        at -= len;
      }
      x += Math.cos(yaw) * across; z -= Math.sin(yaw) * across;
      p.set(x, 0, z).applyMatrix4(inv).sub(A.off);
      turn.makeRotationY(yaw - L.rotation.y);
      m.copy(turn).scale(size).setPosition(p);
      for (const mesh of meshes) { mesh.setMatrixAt(i, m); mesh.instanceMatrix.needsUpdate = true; }
      if (P.banners) { const j = P.bearers.indexOf(i); if (j >= 0) { P.banners.setMatrixAt(j, m); P.banners.instanceMatrix.needsUpdate = true; } }
      if (A.base) A.base.set(m.elements, i * 16);
    }
    // 行列は元の長方形より広がるため、古い外接球で途中の兵を消さない。
    for (const mesh of L.children) mesh.frustumCulled = false;
  };
}

// 段が変わったら、前の段で待っていた声を取り消す。
function resetTempleSpeech(rt) {
  rt.flags.speechEpoch = (rt.flags.speechEpoch || 0) + 1;
  rt.flags.speechAt = rt.t;
}

// 合図も生きた隊から出す。位置付きの共用音で距離・向き・遅れを付ける。
// 段の切り替えだけで鳴らし、毎コマ音や位置の入れ物を作らない。
function templeSignal(rt, b, sound, vol = .8) {
  const g = b?.real;
  if (!g || g.routed) return;
  let from = b.taishoU || g.leader;
  if (!from?.alive || from.fleeing || from.woundOut) {
    from = null;
    for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.noTarget && !u.isStruct) {
      from = u; break;
    }
  }
  if (from) rt.army.play(sound, from.pos, vol);
}

// 声は生きた現場の兵からだけ聞こえる。遠い陣所の知らせは既存の徒歩の使番に運ばせる。
function templeSay(rt, who, text, seconds, remind = false) {
  const P = rt.player.u, F = rt.flags;
  // 出来事は一度だけ。迷っている時の手ほどきは八秒以上あけて伝え直す。
  const said = F.templeSaid || (F.templeSaid = new Set());
  const reminders = F.templeReminders || (F.templeReminders = new Map());
  if (remind ? rt.t < (reminders.get(text) ?? -Infinity) + 8 : said.has(text)) return;
  if (who === '伝令') {
    const from = F.reserve?.taishoU;
    if (from?.alive && !from.fleeing && !from.woundOut) sendOrder(rt, from, P, { id: 'templeNews', apply: () => {
      if (!rt.over && P.alive && !said.has(text)) { said.add(text); rt.say('伝令', text, seconds); }
    } }, { team: P.team, faction: F.mode === 'attack' ? 'oda' : 'ikko' });
    return;
  }
  const team = who === '大滝寺の衆徒' || who === '衆徒の大将' || who === '職人' ? (F.mode === 'defend' ? 0 : 1) : P.team;
  // 下知は組頭の口から。近くに組頭がいる時は足軽に言わせない（足軽が「門を打て」と命じない）。
  if (who === '組頭') for (const u of rt.army.units) {
    if (u === P || !u.alive || u.team !== team || u.woundOut || u.isStruct || u.fleeing || u.noTarget || u !== u.group?.leader) continue;
    if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) <= 30 && Math.abs(u.pos.y - P.pos.y) < 8 && !rt.army.wallBetween(u.pos, -1, P.pos)) {
      if (remind) reminders.set(text, rt.t);
      else said.add(text);
      rt.say('組頭', text, seconds); return;
    }
  }
  for (const u of rt.army.units) {
    if (u === P || !u.alive || u.team !== team || u.woundOut || u.isStruct) continue;
    if (who === '職人' ? !u.group?.name.includes('職人') : u.fleeing || u.noTarget) continue;
    if (who === '滝川一益' && u !== F.reserve?.taishoU) continue;
    if (who === '衆徒の大将' && u !== (F.ikkoHondoMain || F.ikkoMain)?.taishoU) continue;
    if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) <= 30 && Math.abs(u.pos.y - P.pos.y) < 8 && !rt.army.wallBetween(u.pos, -1, P.pos)) {
      if (remind) reminders.set(text, rt.t);
      else said.add(text);
      // 組頭が見えない時も、下知は組頭の声として届ける（足軽の名で命じさせない）。
      rt.say(who, text, seconds); return;
    }
  }
}
function advance(b) {
  if (!b._route || b._i >= b._route.length) {
    const post = b._arriveHold && b._route?.[b._route.length - 1];
    b.order({ id: b._arriveHold ? 'hold' : 'attack', form: b.kind === 'gun' || b.kind === 'bow' ? 'line' : 'yari' });
    // 縦隊の中心は到着点より後ろにある。待機で中心へ戻すと、
    // 石段を上った兵まで区域外へ下り、味方を待つ任務が終わらなくなる。
    if (post && b.real) { b.real.anchor.x = post[0]; b.real.anchor.z = post[1]; }
    if (b._arriveFacing != null) { b.facing = b._arriveFacing; if (b.real) b.real.facing = b._arriveFacing; }
    b._route = null; b._arriveHold = false; b._arriveFacing = null;
    return;
  }
  const [x, z] = b._route[b._i++];
  // 12/26 16:50 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 1640 242・262秒：物見の生き残り一人が縦隊の move のまま (2,−134) で
  //   持ち場の一・六m 手前に立ち、一つ目の点 (−2,−110) へ二十秒歩かなかった＝一人の縦隊は組の先が兵を待ち兵が先を待つ）：
  //   生き残りが一人の味方の組は縦隊にせず槍の並びで行き先へ歩かせる（兵の数・湧き・出し入れは触らない・?k1226ikc1=0 で前）
  let one = false;
  if (!IK_C1_OFF && b.team === 0 && b.real?.units) { let n = 0; for (const u of b.real.units) if (u.alive && !u.gone && ++n > 1) break; one = n === 1; }
  b.order({ id: 'move', to: { x, z }, form: one ? 'yari' : 'column' });
  compactColumn(b.real);
}
const IK_OPEN_OFF = typeof location !== 'undefined' && /[?&]k1227ikop=0(&|$)/.test(location.search || '');
const IK_LONE2_OFF = typeof location !== 'undefined' && /[?&]k1227iklo=0(&|$)/.test(location.search || '');
// 12/27 06:35 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 0619 247〜267秒：『滝川の手 麓の西 二』の一人が石段の下 (−1,−48) で的を持ったまま着いて待つ）：
//   二人までの組の替えの的（二十五m 内・塀を挟まない敵）は、高さが三m より違わない敵だけにする（切岸の上下は塀でなくても歩いて届かない）。
//   届く敵が無ければ的を外して持ち場の応戦に任せる（兵の数・強さ・湧き・出し入れ・描く物は同じ・?k1227ikht=0 で前）
const IK_LONE_HT_OFF = typeof location !== 'undefined' && /[?&]k1227ikht=0(&|$)/.test(location.search || '');
const IK_LONE_ST_OFF = typeof location !== 'undefined' && /[?&]k1227ikst=0(&|$)/.test(location.search || '');
const IK_LONE3_OFF = typeof location !== 'undefined' && /[?&]k1227iklo3=0(&|$)/.test(location.search || '');
const IK_C1_OFF = typeof location !== 'undefined' && /[?&]k1226ikc1=0(&|$)/.test(location.search || '');
// 11/18 07:55 UTC 持ち主（描かずの通し 252〜324秒）：山門の段で滝川一益の手（槍）の残り六人が、山門へ向かう縦隊の下知のまま
//   参道を六十m 下（-52→-120）へ歩き去った。縦隊の持ち場は始めの三十人の番号のまま（頭から一人三・六m 後ろへ）で、
//   討たれて空いた前の番号を詰めないため、後ろの番号の者ほど惣門の下へ置かれていた。縦隊の下知の度に、生きている者の番号を前から詰める。
function compactColumn(g) {
  if (!g?.units) return;
  const al = g.units.filter((u) => u.alive && !u.gone && u.slot >= 0).sort((a, c) => a.slot - c.slot);
  let changed = false;
  al.forEach((u, i) => { if (u.slot !== i) { u.slot = i; changed = true; } });
  if (changed) g._mix = null;
}
const IK_RCW_OFF = typeof location !== 'undefined' && /[?&]k1223rcw=0(&|$)/.test(location.search || '');
// 12/25 00:50 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0032 181〜361秒：前を埋める「味方の新手」（depth_reserve の frontFill）三組が
//   惣門の東の急な小山の南の足 (21〜27,−89〜−91) に湧き、行き先無しの move のまま百八十秒止まった＝「敵を前に20秒止まった」19回の全部）：
//   新手の真ん中がこの小山の南の足の箱にいれば、一度だけ東の歩ける筋 (33,−90)→(32,−76) を回して谷道 (28,−62)・(16,−26) へ送り、着いたら掛からせる（?k1225apk=0 で前）
const IK_APK_OFF = typeof location !== 'undefined' && /[?&]k1225apk=0(&|$)/.test(location.search || '');
const IK_FE_OFF = typeof location !== 'undefined' && /[?&]k1227ikfe=0(&|$)/.test(location.search || '');
const IK_FP_OFF = typeof location !== 'undefined' && /[?&]k1226ikfp=0(&|$)/.test(location.search || '');
const F_STEP = (rt) => rt.flags.step ?? 0;
const IK_EG2_OFF = typeof location !== 'undefined' && /[?&]k1226ikeg2=0(&|$)/.test(location.search || '');
const IK_EG_OFF = typeof location !== 'undefined' && /[?&]k1226ikeg=0(&|$)/.test(location.search || '');
// 12/27 13:08 UTC クラウド 越前一向の一時間の持ち主：終の段の味方の組（味方の新手・府中の三人の手）が着いて待つ時の掛からせを一か所にした。
//   誰も六m 内の相手と斬り合わず（届かない遠い的を持つ者も数える）十二秒に二m も動かず本人から二十五m より遠ければ、本人の所へ寄せる。
//   塀と石段の向こうからは本人の後に付く道（IK_FOLLOW.via・参道の石段の口 (0,−40)）を通し、着いたら掛かる。働いたら true。
function ikEndJoin(rt, g, me, key) {
  if (g.order === 'path' && IK_PT_OFF || g.units.some((x) => x.alive && (x.atk || x.target?.alive && x.target.pos && Math.hypot(x.target.pos.x - x.pos.x, x.target.pos.z - x.pos.z) < 6))) return false;
  const c = g.center(g._apkProbe || (g._apkProbe = {}));
  const st = g[key] || (g[key] = { x: c.x, z: c.z, t: rt.t });
  if (Math.hypot(c.x - st.x, c.z - st.z) > 2) { st.x = c.x; st.z = c.z; st.t = rt.t; return false; }
  if (rt.t - st.t <= 12 || Math.hypot(c.x - me.pos.x, c.z - me.pos.z) <= 25) return false;
  // 01/02 14:30 UTC：道（path）の途中で十二秒動かない組は、一度目は今の所から道を引き直し、二度目は道を使わず本人の所へ直に掛からせる（?k0102ikpt=0 で前）
  const pathStuck = g.order === 'path' && (st.n = (st.n || 0) + 1) >= 2;
  st.t = rt.t; g.fixed = false; g.stay = false; g.focus = null; g.path = null; g.onArrive = null;
  g.anchor = { x: me.pos.x, z: me.pos.z }; g.order = 'attack'; g.seekRange = 30; g.calm = false;
  const via = pathStuck ? [] : IK_FOLLOW.via(c, me.pos);
  if (via.length) {
    if (c.z < -36 && c.z > -80 && via[0][1] > -36) via.unshift([0, -40]);
    const ax = me.pos.x, az = me.pos.z;
    g.order = 'path'; g.path = [...via, [ax, az]]; g.pathIdx = 0;
    g.onArrive = (h) => { h.order = 'attack'; h.anchor = { x: ax, z: az }; };
  }
  for (const u of g.units) if (u.alive) u.aiT = 0;
  return true;
}
function ikAllyPocket(rt) {
  if (IK_APK_OFF || rt.t - (rt.flags._apkT ?? -9) < 1) return;
  rt.flags._apkT = rt.t;
  const me = rt.player?.u; if (!me) return;
  // 12/26 14:40 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 1422 282秒：『府中の三人の手』の残り三人が同じ小山の南の足 (23,−89) で hold のまま
  //   持ち場へ歩けず二十秒＝新手と同じ箱）：府中の三人の手も、この箱で二十秒に二m も動かなければ同じ東の筋を一度だけ回して掛からせる（?k1226ikfp=0 で前・兵の数と描く物は同じ）
  const fp = !IK_FP_OFF && rt.flags.fuchuSan;
  if (fp && !fp._ikApk2 && !fp.routed && fp.count && fp.order !== 'path' && fp.units) {
    const c = fp.center(fp._apkProbe || (fp._apkProbe = {}));
    if (c.x > 12 && c.x < 31 && c.z > -100 && c.z < -80) {
      if (fp._apkSx == null || Math.hypot(c.x - fp._apkSx, c.z - fp._apkSz) > 2) { fp._apkSx = c.x; fp._apkSz = c.z; fp._apkSt = rt.t; }
      else if (rt.t - fp._apkSt > 20) {
        fp._ikApk2 = true; fp.fixed = false; fp.stay = false;
        fp.order = 'path'; fp.path = [[33, -90], [32, -76], [28, -62], [16, -26]]; fp.pathIdx = 0;
        fp.onArrive = (h) => { h.order = 'attack'; };
      }
    } else {
      fp._apkSx = null;
      // 1432 122秒：参道の下 (−12,−145) で hold のまま二十五m 内に敵がいて二十秒打ち掛からない（aggro 4）＝持ち場で待つ。十五秒一歩半も動かず二十五m 内に敵がいれば、一度だけ掛かりの広さを二十二m に
      if (!fp._ikFpAg && fp.order === 'hold') {
        if (fp._fpSx == null || Math.hypot(c.x - fp._fpSx, c.z - fp._fpSz) > 1.5) { fp._fpSx = c.x; fp._fpSz = c.z; fp._fpSt = rt.t; }
        else if (rt.t - fp._fpSt > 15 && rt.army.nearestEnemy({ pos: c, team: me.team }, 25, (o) => !o.fleeing && !o.isStruct && !o.civ && !o.noTarget)) {
          fp._ikFpAg = true; fp.aggro = Math.max(fp.aggro || 0, 22); fp.seekRange = Math.max(fp.seekRange || 0, 25);
        }
      }
    }
    // 12/27 12:40 UTC クラウド 越前一向の一時間の持ち主（12/27 11:35 の行：act bot --mobile 1112・1126 の 660〜760秒、終の逆寄せの頃に
    //   『府中の三人の手』の生き残り一人・二人が山門の下の斜面 (−28〜−32,−44〜−70) で attack・的無しのまま九十秒立つ＝着いて待つ。下の新手の掛からせ（k1226ikeg2）は新手だけだった）：
    //   終の段（end）で府中の三人の手も、誰も斬り合わず十二秒に二m も動かず本人から二十五m より遠ければ、本人の所を的に掛からせる（兵の数・湧き・出し入れ・描く物は触らない・?k1227ikfe=0 で前）
    if (fp && !IK_FE_OFF && !fp.routed && fp.count && fp.units && rt.phase === 'end') ikEndJoin(rt, fp, me, '_ikFe');
  }
  for (const g of rt.army.groups) {
    if (g._ikApk2 || g.team !== me.team || g.name !== '味方の新手' || g.routed || !g.count || g.order === 'path') continue;
    if (g._ikApk && !(F_STEP(rt) >= 3)) continue;
    const c = g.center(g._apkProbe || (g._apkProbe = {}));
    // 12/25 04:00 UTC 持ち主（act bot 0332 705秒：外堂の上の参道 (13,−59) で行き先 (39,−33) のまま二十秒・12/24 22:05 の行の (11,−58) と同じ型）：
    //   本堂の段より後、外堂の上の参道の箱 (5〜30,−40〜−66) で二十秒に二m も動かない新手は、一度だけ谷道 (28,−62)→(16,−26) へ回して掛からせる（?k1225apk=0 で前）
    if (!g._ikApk2 && F_STEP(rt) >= 3 && c.x > 5 && c.x < 30 && c.z > -66 && c.z < -40) {
      if (g._apkSx == null || Math.hypot(c.x - g._apkSx, c.z - g._apkSz) > 2) { g._apkSx = c.x; g._apkSz = c.z; g._apkSt = rt.t; }
      else if (rt.t - g._apkSt > 20) {
        g._ikApk2 = true;
        g.order = 'path'; g.path = c.x < 24 ? [[28, -62], [16, -26]] : [[16, -26]]; g.pathIdx = 0;
        g.onArrive = (h) => { h.order = 'attack'; };
      }
      continue;
    }
    // 12/26 10:45 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1033-2 618秒 end ★★：前を埋める『味方の新手』八人が
    //   西の森 (-95,30) で move の行き先一m に着いたまま一点に重なって止まった＝終の逆寄せの間は本人から遠い行き先に着いた新手に次の行き先が無い）：
    //   終の段（end）で、本人から二十五m より遠く十二秒に二m も動かない move の新手は、本人の所を的に掛からせる（兵の数・湧き・出し入れは触らない・?k1226ikeg=0 で前）
    // 12/26 18:30 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1824 482〜638秒：一人きりの『味方の新手』が外堂の上 (-13,-68) で
    //   attack のまま持ち場（anchor）に着いて誰とも斬り合わず百六十秒＝「敵を前に20秒止まった」8回の全部。上の掛からせは move の新手だけで、attack で着いた者は拾わなかった）：
    //   終の段で attack の新手も、組の誰も相手を持たず斬り合っていなければ同じく本人の所を的にする（兵の数・湧き・出し入れ・描く物は触らない・?k1226ikeg2=0 で前）
    // 12/27 13:08 UTC 同じ持ち主：新手も府中の三人の手と同じ一つの掛からせ（ikEndJoin）を通す＝届かない遠い的を持つ者も「斬り合わず」に数え、塀の向こうからは本人の後に付く道で寄せる（?k1227ikfe=0 で前）
    if (!IK_FE_OFF && !IK_EG_OFF && rt.phase === 'end' && (g.order === 'move' || g.order === 'attack' && !IK_EG2_OFF)) { if (ikEndJoin(rt, g, me, '_ikEg')) continue; }
    const egAtk = IK_FE_OFF && !IK_EG2_OFF && g.order === 'attack' && !g.units.some((x) => x.alive && (x.atk || x.target?.alive));
    if (IK_FE_OFF && !IK_EG_OFF && rt.phase === 'end' && (g.order === 'move' || egAtk)) {
      const st = g._ikEg || (g._ikEg = { x: c.x, z: c.z, t: rt.t });
      if (Math.hypot(c.x - st.x, c.z - st.z) > 2) { st.x = c.x; st.z = c.z; st.t = rt.t; }
      else if (rt.t - st.t > 12 && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 25) {
        st.t = rt.t; g.anchor = { x: me.pos.x, z: me.pos.z }; g.order = 'attack'; g.seekRange = 30; g.calm = false;
        continue;
      }
    }
    if (g._ikApk || !(c.x > 12 && c.x < 31 && c.z > -100 && c.z < -80)) continue;
    g._ikApk = true;
    g.order = 'path'; g.path = [[33, -90], [32, -76], [28, -62], [16, -26]]; g.pathIdx = 0;
    g.onArrive = (h) => { h.order = 'attack'; };
  }
  // 01/02 12:55 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1235-2 の「止まり」：『谷筋へ回る手（槍）』の生き残り一人が
  //   山門の下 (2,−10) で attack・的無しのまま 377〜452秒 立つ＝終の段の「着いて待つ」。掛からせ（ikEndJoin）は新手と府中の三人の手だけだった）：
  //   終の段で、ほかの味方の組も生き残り三人までの小さな残りは同じ一か所（ikEndJoin）で本人の所へ寄せる。hold・stay・組の者・旗本は触らない。
  //   重さ：一秒に一度・組の数だけの輪（毎コマ new 無し・兵の数・湧き・出し入れ・描く物は同じ）。?k0102ikej=0 で前
  // 01/02 14:30 UTC 同じ持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 POSLOG_X 1400：『滝川一益の手（鉄砲）』の生き残り一人が外堂の上 (10〜12,−54) で
  //   奥の院の段の 368秒から終の段の 642秒まで path（道の途中）のまま立つ＝上の掛からせは attack の組だけで、道の途中で詰まった組は拾わなかった）：
  //   道の途中で十二秒動かない小さな残りも同じ掛からせを通し、奥の院の段（oku）でも三人までの残りと追手は同じ一か所で本人の所へ寄せる（?k0102ikpt=0 で前）
  // 01/02 14:25 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1412-2：奥の院の段 330〜443秒、『滝川一益の手』二十二人が
  //   外堂の上の参道 (7,−50) で attack・斬り合わずのまま百十秒立ち、本人（奥の院 (−7〜−40,64〜85)）は味方一〜七人で殿と首魁の組に当たった。1412 も 482〜539秒 奥の院の郭の味方 0。
  //   奥の院は『味方四人・敵0 を十二秒』で取る郭なので、着いて待つ組は段を延ばす根でもある（13:15 の 565・600秒））：
  //   奥の院の段（oku）では上の三人までの絞りも外し、同じ一か所（ikEndJoin：十二秒に二m も動かず斬り合わず本人から二十五m より遠い時だけ・参道の石段の道で寄せる）を人数を問わず通す。
  //   hold・stay・組の者・旗本・新手・府中の三人は前のまま。重さ：一秒に一度・組の数だけの輪（new 無し・兵の数・湧き・出し入れ・描く物は同じ）。?k0102ikeo=0 で前
  const okuJ = !IK_EO_OFF && rt.phase === 'oku';
  if (!IK_FE_OFF && !IK_EJ_OFF && (rt.phase === 'end' || rt.phase === 'oku' && (!IK_PT_OFF || okuJ))) {
    const sq = rt.squadGroups || [];
    for (const g of rt.army.groups) {
      if (g.team !== me.team || g === me.group || g.routed || !g.count || g.count > 3 && g.name !== IK_AID_NAME && !okuJ || g.stay || g.order !== 'attack' && (IK_PT_OFF || g.order !== 'path') || g === fp || g.name === '味方の新手' || sq.includes(g) || !g.units) continue;
      ikEndJoin(rt, g, me, '_ikEj');
    }
  }
}
//   1245 の「止まり」で『滝川一益の手の追手』（oda_more2.js の aid・本人に付いて助ける組・六〜七人）も本堂の西 (−17,−11) で attack のまま 447〜698秒 立った→本人に付く組なので人数を問わず同じ掛からせを通す
const IK_AID_NAME = '滝川一益の手の追手';
const IK_PT_OFF = typeof location !== 'undefined' && /[?&]k0102ikpt=0(&|$)/.test(location.search || '');
const IK_EO_OFF = typeof location !== 'undefined' && /[?&]k0102ikeo=0(&|$)/.test(location.search || '');
const IK_EJ_OFF = typeof location !== 'undefined' && /[?&]k0102ikej=0(&|$)/.test(location.search || '');
function tickRoutes(list, T = 0, gateOpen = false) {
  for (const b of list) {
    if (!b._route || b.aliveNominal() <= 0 || b.real && (b.real.routed || b.real._pinH)) continue;
    const [x, z] = b._route[b._i - 1];
    // 門の点を通過扱いにして、閉じた門の奥へ行かせない。槍の隊が破ってから先へ進む。
    const gate = b._routeGate;
    if (gate && gate.alive && x === (gate.seg[0] + gate.seg[2]) / 2 && z === (gate.seg[1] + gate.seg[3]) / 2) {
      const order = b.kind === 'gun' || b.kind === 'bow' ? 'hold' : 'assault';
      // 竹束の陰で待つ間は道を進めない。待機が終わったら門攻めの下知を保つ。
      if ((!b._gateWait || b.real && b.real.order !== order) && Math.hypot(b.pos.x - x, b.pos.z - z) < 10) { b._gateWait = true; b.order({ id: order, form: 'column' }); b.light?.halt(); }
      continue;
    }
    if (b._gateWait && gate && !gate.alive) { b._gateWait = false; advance(b); continue; }
    // 堂の最後の点は中まで進む。十歩手前で待つと、門に列が残り守りの人数も足りない。
    const lastHold = b.team === 0 && b._arriveHold && b._i === b._route.length;
    const arrived = b.real?.order === 'hold' &&
      Math.hypot(b.real.anchor.x - x, b.real.anchor.z - z) < 1;
    // 石段では曲がり点まで進む。十歩手前で次へ向くと、段の脇の切岸を横切ってしまう。
    const onSteps = b.team === 0 && z >= -34;
    // 12/05 20:40 UTC クラウド 越前一向の持ち主（act bot 携帯 2014 201秒・341秒：谷筋へ回る手（弓・槍）が小山の東 (28,-86)・(24,-76) で二十秒★。
    //   描かずの図（_eikko_bowtrace.mjs）で、頭は道の点 (29,-62) に着いて立ち止まり、縦隊（一人三・六m 後ろ）の中心は二十四m 後ろのまま十m の輪に入らず、
    //   十秒の止まりの見張りまで隊ごと待っていた）：石段の外の味方の縦隊は、頭（一番前の番号の生きた兵）が点の五m 内に着いたら次の点へ向ける
    let headIn = false;
    if (!arrived && !lastHold && !onSteps && b.team === 0 && b.real?.order === 'move' && b.real.units) {
      let hd = null; for (const u of b.real.units) if (u.alive && !u.gone && u.slot >= 0 && (!hd || u.slot < hd.slot)) hd = u;
      headIn = !!hd && Math.hypot(hd.pos.x - x, hd.pos.z - z) < 5;
    }
    if (arrived || headIn || Math.hypot(b.pos.x - x, b.pos.z - z) < (lastHold || onSteps ? (onSteps && b.team === 0 && b._i >= b._route.length && z > -12 ? 8 : 3) : 10)) { b._stuckAt = null; advance(b); continue; }   // 11/17 ウ四：山門前の最後の点(0,-9)に味方が詰まり、尻の組が12m手前で20秒動かない（act bot 326秒）→ 最後の点だけ8mで着いた事にして列を伸ばす
    // 11/17 クラウド持ち主：講堂（11,-56）の脇で谷筋の別手が道の点へ進めず、一点に重なって止まった（act bot 401秒・sanmon）。
    //   味方の隊が道の点へ十秒で一歩半も寄れなければ、その点を通った事にして次の点へ向ける（敵の隊はそのまま）。
    if (b.team !== 0 || b.real?.order !== 'move') { b._stuckAt = null; continue; }
    // 11/19 06:40 UTC 持ち主（act bot 0620・0624 の位置の記録：谷筋へ回る手（槍・弓）が谷道 (34,-104) から外堂の東 (28,-62) へ向かう間に
    //   惣門の東の急な小山（x 4〜25・z −90〜−82 は歩けない）の南の足 (21〜23,-88〜-92) へ寄り、北の行き先へ押して百〜百八十秒止まった★）。
    //   隊の真ん中がこの小山の南の足にいて行き先が小山の北なら、小山の東の歩ける筋（x 31〜32）を回る二点を差し込む（十五秒に一度まで）。
    //   11/21 04:35 UTC 持ち主（描かずの記録：谷筋へ回る手（弓）十四人が小山の南の足より二〜三m 南 (16〜19,-98〜-100) で
    //   行き先が (16,-26)・(6,2) へ進んだまま百秒、その後 惣門の東 (4〜7,-88〜-99) で北の行き先へ押して六十秒止まった）：
    //   南の足の箱を z −103 まで、x 2 まで広げ、x 12 より西で惣門が破れていれば門の口（0,−86）を通す二点にする。
    //   12/05 14:30 UTC クラウド 越前一向の持ち主（act bot 1413-2・-3：弓の別手が (21〜24,-89〜-94) で百〜二百三十秒★。行き先が既に回り道の点 (31,−79) でも
    //   十五秒ごとに同じ二点を差し込み、(32,−94) へ引き戻し続けていた：道は十点→十六点）：行き先が回り道の点の時は差し込まない（十秒の止まりの見張りで次へ進む）。
    if (b.pos.x > 2 && b.pos.x < 27 && b.pos.z > -103 && b.pos.z < -83 && z > -83 && !(x === 31 && z === -79) && !(x === 0 && z === -78) && !(T < (b._pocketT ?? -99))) {
      b._pocketT = T + 15; b._stuckAt = null;
      const viaGate = b.pos.x < 12 && gateOpen;
      b._route.splice(b._i - 1, 0, ...(viaGate ? [[0, -96], [0, -78]] : [[32, -94], [31, -79]])); b._i -= 1; advance(b); continue;
    }
    //   11/21 04:45 UTC 持ち主（act bot 0436 二回：山狩りの後の麓の後備え七人が小山の東の足 (21〜25,-88〜-91) で、
    //   西の惣門 (0,−86) へまっすぐ押して止まった）：小山の南の足から西の行き先（x 4 より西・z −83 より南）へは、小山の南の裾 (12,−100) を通す。
    if (b.pos.x > 12 && b.pos.x < 30 && b.pos.z > -95 && b.pos.z < -80 && x < 4 && z <= -83 && z > -100 && !(T < (b._pocketT ?? -99))) {
      b._pocketT = T + 15; b._stuckAt = null;
      b._route.splice(b._i - 1, 0, [14, -100]); b._i -= 1; advance(b); continue;
    }
    // 12/23 19:30 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 1913・1919：谷筋へ回る手（槍）十八人が小山の東の足 (26〜27,−84〜−86) で
    //   move のまま 469〜645秒（百八十秒）止まった。下の止まりの見張りは隊の点 b.pos で測るが、b.pos は動く行き先（anchor が (21,−71)〜(25,−81) を往き来）
    //   に付いて一歩半ずつ縮み、見張りが毎回やり直されていた）：本物の兵の中心で測り、十五秒で行き先へ二m も縮まなければ、小山の東の足なら東の筋 (33,−90)→(32,−76)
    //   を回る二点を差し込み、ほかは次の点へ送る（?k1223rcw=0 で前）。
    // 兵の中心は半秒に一度だけ測る（毎コマ兵を数えない・重さの帳）
    if (!IK_RCW_OFF && b.real?.units?.length && !(T - (b._rcLast ?? -9) < .5)) {
      b._rcLast = T;
      let sx = 0, sz = 0, n = 0; for (const u of b.real.units) if (u.alive && !u.gone) { sx += u.pos.x; sz += u.pos.z; n++; }
      if (n) {
        const cx = sx / n, cz = sz / n;
        const rd = Math.hypot(cx - x, cz - z);   // 兵が押し合って中心が二m ほど揺れるので、行き先へ縮んだ分で測る（1931：揺れで見張りがやり直された）
        if (b._rcAt == null || b._rcI !== b._i || b._rcR !== b._route || rd < b._rcD - 2) { b._rcAt = T; b._rcI = b._i; b._rcR = b._route; b._rcD = rd; }
        else if (T - b._rcAt > 15) {
          b._rcAt = null; b._stuckAt = null;
          // 12/24 01:30 UTC 持ち主：回り道の二点は一つの隊に一度だけ差し込む（往き来して道が伸び続け、回った兵がまた戻る重さの疑い・00:45 の gate ✕）
          if (!b._rcDone && cx > 18 && cx < 31 && cz > -95 && cz < -78 && z > -82 && !(x === 32 && z === -76) && !(x === 33 && z === -90)) {
            b._rcDone = true;
            b._route.splice(b._i - 1, 0, [33, -90], [32, -76]); b._i -= 1;
          }
          advance(b); continue;
        }
      }
    }
    const now = T, d = Math.hypot(b.pos.x - x, b.pos.z - z);
    if (b._stuckAt == null || b._stuckI !== b._i || d < b._stuckD - 1.5) { b._stuckAt = now; b._stuckI = b._i; b._stuckD = d; }
    else if (now - b._stuckAt > 10) { b._stuckAt = null; advance(b); }
  }
}
// 先手が見張りを払っても、竹束を待つ本人の前を空け続けない。
// 一秒ごとに既存の守りだけを寄せる。逃げた組や、閉じた門の向こうの組は呼び戻さない。
function closeTempleGap(rt) {
  const F = rt.flags, P = rt.player.u.pos;
  if (F.step < 1 || F.step >= 5) return;
  for (const u of rt.army.units) {
    if (u.team !== rt.player.u.team && siegeFighter(u) && u.hp > 0 && !u.dying && !u.rearWound &&
        !u.civ && u.type !== 'dummy' &&
        Math.hypot(u.pos.x - P.x, u.pos.z - P.z) <= 25) { F.emptyRoadT = null; return; }
  }
  if (F.emptyRoadT == null) F.emptyRoadT = rt.t;
  if (rt.t - F.emptyRoadT < 6) return;
  const road = F.step >= 3 ? GUARD_UPPER_ROUTE : P.x < -10 ? FOREST_ROAD : P.x > 14 ? VALLEY_ROAD : SANDO;
  let best = Infinity, x = P.x, z = P.z;
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1], b = road[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((P.x - a[0]) * dx + (P.z - a[1]) * dz) / (len * len || 1)));
    const d = Math.hypot(P.x - a[0] - dx * t, P.z - a[1] - dz * t);
    if (d >= best) continue;
    best = d;
    const ahead = Math.min(1, t + 16 / (len || 1));
    x = a[0] + dx * ahead; z = a[1] + dz * ahead;
  }
  if (best > 12 || Math.hypot(x - P.x, z - P.z) > 22) return;
  let guard = null, distance = 60;
  const goal = F.guardRoadGoal || (F.guardRoadGoal = { x: 0, z: 0 });
  goal.x = x; goal.z = z;
  if (rt.army.wallBetween(P, -1, goal)) return;
  // 境内で迎える下知の隊は、道の空白を埋めるために門前へ引き出さない。
  for (const b of F.defenders) {
    if (b.kind !== 'ashigaru' || b._route || b._templeIntercept || b._templeRetired || b._templeBroken ||
        !b.real || b.real.stay || b.real.routed || b.real.order !== 'hold' || b.real._pinH ||
        b.pos.z < P.z || b === F.ikkoAmbush || F.roadWaves?.includes(b) && !b._nightReleased ||
        !b.real.units.some((u) => siegeFighter(u) && u.hp > 0 && !u.dying && !u.rearWound)) continue;
    const d = Math.hypot(b.pos.x - P.x, b.pos.z - P.z);
    if (d >= distance || rt.army.wallBetween(b.pos, -1, goal)) continue;
    guard = b; distance = d;
  }
  if (!guard) return;
  guard._templeIntercept = true;
  setRoute(guard, [[x, z]], true, Math.PI);
  F.emptyRoadT = rt.t;
}
// 門には城攻めと同じ掛矢を置く。槍だけで延々と削らせず、任務の門を自分でも打てる。
function gateWork(rt, gate, at) {
  rt.uninteract('templeGate');
  if (rt.flags.mode !== 'attack') return;
  const name = at === GATE_SANMON ? '山門' : '惣門';
  const hit = () => {
    if (!gate.alive || rt.flags.ending || rt.over || !rt.player.u.alive) return;
    // 11/8 critic60（p59）：主人公が槍のまま門を壊していた。打つ間は槍を納め、手に掛矢（木づち）を持って振り下ろす
    { const F = rt.flags, u = rt.player.u;
      if (KAKeyaHandle && u.hand) {
        if (!F.playerMallet) { F.playerMallet = new THREE.Group(); F.playerMallet.add(new THREE.Mesh(KAKeyaHandle, KAKeyaMat), new THREE.Mesh(KAKeyaHead, KAKeyaMat)); u.hand.add(F.playerMallet); }
        F.playerMallet.visible = true; if (u.wpn) u.wpn.visible = false;
        F.playerMallet.rotation.x = -1.2; rt.after(.18, () => { if (F.playerMallet) F.playerMallet.rotation.x = .5; });
        const tok = F.malletTok = (F.malletTok || 0) + 1; rt.after(1.1, () => { if (tok !== F.malletTok) return; if (F.playerMallet) F.playerMallet.visible = false; if (u.wpn) u.wpn.visible = true; });
      } }
    rt.army.damage(gate, 42, rt.player.u, { kind: 'gateWork' });
    rt.army.play('knock', at, 1.2);
    rt.game.hitstop = 0.05;
  };
  // 作業点は門の二歩手前。有効な打撃は門から四歩以内なので、届かない位置では打たせない。
  rt.addInteract('templeGate', { x: at.x, z: at.z - 2 }, `掛矢で${name}を打つ`, hit, { r: 2, hold: 0.7, prio: 14 });
  rt.flags._k1328gw = { hit, at, gate };
}
// 12/22 K1328（遊んだ人の doc「任務の輪に入ってチェックしているのに、次の任務に進まない」）：門の段の輪（門の前 四歩）に入って着いた印が出ても、
//   掛矢は門の二歩手前で長押ししないと打てず、輪の中で待つ人には何も起きなかった（描かずの bot：惣門の輪に十五秒立ったまま）。
//   輪の中（門から五歩）に一秒半立てば、本人が自分で掛矢を一・三秒ごとに振る（長押しと同じ一打）。?k1328=0 で前
const K1328 = typeof location === 'undefined' || !/[?&]k1328=0\b/.test(location.search);
function k1328AutoMallet(rt, dt) {
  const W = rt.flags._k1328gw, u = rt.player?.u;
  if (!K1328 || !W || !u?.alive || !W.gate.alive || rt.over || rt.flags.mode !== 'attack' || !rt.interacts?.some((x) => x.id === 'templeGate')) { if (W) W.inT = 0; return; }
  const inR = Math.hypot(u.pos.x - W.at.x, u.pos.z - (W.at.z - 2)) < 5 && !u.atk && !(u.climb);
  W.inT = inR ? (W.inT || 0) + dt : 0;
  if (W.inT < 1.5) return;
  W.cd = (W.cd || 0) - dt;
  if (W.cd > 0) return;
  W.cd = 1.3;
  u.heading = Math.atan2(W.at.x - u.pos.x, W.at.z - u.pos.z);
  W.hit();
}
let KAKeyaHandle, KAKeyaHead, KAKeyaMat;
// 既存の先手から打ち手を選ぶ。兵を足さず、門へ届いた掛矢の作業だけで傷める。
function prepareGateWorkers(rt) {
  if (!KAKeyaHandle) {
    KAKeyaHandle = new THREE.CylinderGeometry(.035, .035, 1.1, 6); KAKeyaHandle.rotateX(Math.PI / 2); KAKeyaHandle.translate(0, 0, .35);
    KAKeyaHead = new THREE.CylinderGeometry(.14, .14, .36, 8); KAKeyaHead.rotateZ(Math.PI / 2); KAKeyaHead.translate(0, 0, .85);
    KAKeyaMat = new THREE.MeshLambertMaterial({ color: 0x6b4d2b });
  }
  const F = rt.flags;
  // 掛矢と竹束への矢玉が重なっても、木を打つ音を連続させない。
  const play = rt.army.play;
  let knockAt = -Infinity;
  rt.army.play = function(name, at, vol) {
    if (name === 'knock') {
      if (rt.t < knockAt) return;
      knockAt = rt.t + 1.4;
    }
    return play.call(this, name, at, vol);
  };
  F.gateWorkers = [];
  for (const b of F.attackers) {
    if (b === F.reserve || b.kind === 'gun' || b.kind === 'bow') continue;
    // 後備えにも門の的を渡す。突撃だけでは門前で持ち場へ戻ってしまう。
    b.assault = () => b._routeGate?.alive ? b._routeGate : null;
    const u = b.real?.units.find(IK_SANMON.workerReady);
    if (!u) continue;
    const tool = new THREE.Group(); tool.add(new THREE.Mesh(KAKeyaHandle, KAKeyaMat), new THREE.Mesh(KAKeyaHead, KAKeyaMat));
    tool.visible = false; u.hand.add(tool);
    F.gateWorkers.push({ b, u, tool, t: 0 });
  }
  // 二門は掛矢だけで破る。通常の突きを兵同士の受けへ進めると、
  // 門には pos が無いため behindOf で落ちる。掛矢の打撃は下の damage へ直接渡す。
  const strike = rt.army.strike;
  rt.army.strike = function(u, t, near, mult = 1, sw = null) {
    if (t === F.gateSomon.struct || t === F.gateSanmon.struct) {
      if (sw) sw.res = 'armor';
      return;
    }
    return strike.call(this, u, t, near, mult, sw);
  };
  const damage = rt.army.damage;
  rt.army.damage = function(t, amount, src, opts = {}) {
    if (t === F.gateSomon.struct || t === F.gateSanmon.struct) {
      const x = (t.seg[0] + t.seg[2]) / 2, z = (t.seg[1] + t.seg[3]) / 2;
      // 11/18 クラウドか：筋書きの「掛矢組が破った」（kind 'ram'・echizen_ikko/sanmon.js と段送り）はここで弾かない。
      //   前は 'ram' も鎧で弾かれ、救いが一度も効かず、山門が hp180 のまま奥の院の段まで残った。
      if (opts.kind !== 'ram' && (opts.kind !== 'gateWork' || !src?.alive || src.team === t.team || Math.hypot(src.pos.x - x, src.pos.z - z) > 4)) {
        if (opts.out) opts.out.res = 'armor'; return;
      }
    }
    // 本人の有効な掛矢も記録し、破門の知らせで自分の働きが分かるようにする。
    if (opts.kind === 'gateWork' && src?.isPlayer && t.alive &&
        (t === F.gateSomon.struct || t === F.gateSanmon.struct)) {
      // 01/02 07:40 UTC クラウド 越前一向の持ち主（act bot 01/02 0316：218秒 印『山門を破る』に着いて六秒なにも起きない＝本人は輪の中で掛矢を振り始めたが、
      //   台詞も敵も無く、打った事が声で返らなかった）：本人の一打目が門に入った時だけ、掛矢組の声で返す（門ごとに一度・?k0102ikgw=0 で前）
      if (!t._templePlayerWorked && !/[?&]k0102ikgw=0(&|$)/.test(globalThis.location?.search || '')) rt.say('足軽', t === F.gateSanmon.struct ? '山門に掛矢が入ったぞ！皆で打て！' : '惣門に掛矢が入ったぞ！続けて打て！', 2.5);
      t._templePlayerWorked = true;
    }
    return damage.call(this, t, amount, src, opts);
  };
  const ignite = rt.army.igniteStruct;
  rt.army.igniteStruct = function(s, p) {
    if (s.paperWetUntil > rt.t) return;
    return ignite.call(this, s, p);
  };
}
function tickGateWorkers(rt, dt) {
  const F = rt.flags;
  const pickWorker = rt.t >= (F.pickGateWorkerAt || 0);
  if (pickWorker) F.pickGateWorkerAt = rt.t + 1;
  for (const w of F.gateWorkers) {
    if (!IK_SANMON.workerReady(w.u)) {
      const next = w.b.real?.units.find(IK_SANMON.workerReady);
      w.tool.visible = false;
      if (w.u.wpn) w.u.wpn.visible = true;
      w.t = 0;
      if (next && next !== w.u) { next.hand.add(w.tool); w.u = next; }
    }
    const gate = w.b._routeGate;
    // 門に届いた兵へ掛矢を渡す。列の後ろの一人が着くまで、全隊を待たせない。
    if (pickWorker && !w.tool.visible && gate?.alive && w.b._gateWait) {
      const x = (gate.seg[0] + gate.seg[2]) / 2, z = (gate.seg[1] + gate.seg[3]) / 2;
      const gateY = rt.world.heightAt(x, z);
      let next = null, nearest = 3.5;
      for (const mate of w.b.real?.units || []) {
        if (!IK_SANMON.workerReady(mate) || mate.stagger > 0) continue;
        // 石段の下の兵へ渡すと、門前に仲間がいても高さが届かず打撃が止まる。
        if (Math.abs(mate.pos.y - gateY) >= 2) continue;
        const d = Math.hypot(mate.pos.x - x, mate.pos.z - z);
        if (d > nearest) continue;
        // 最も近い兵が応戦中でも、安全な仲間へ掛矢を渡して門攻めを続ける。
        // 作業を止める条件とそろえ、壁越し・段違い・倒れた敵では交代を妨げない。
        let fighting = false;
        for (const foe of rt.army.units) {
          if (foe.team !== mate.team && siegeFighter(foe) && foe.hp > 0 && !foe.dying && !foe.rearWound &&
              Math.abs(foe.pos.y - mate.pos.y) <= 1.8 &&
              Math.hypot(foe.pos.x - mate.pos.x, foe.pos.y - mate.pos.y, foe.pos.z - mate.pos.z) < 3 &&
              !rt.army.wallBetween(mate.pos, -1, foe.pos)) { fighting = true; break; }
        }
        if (!fighting) { nearest = d; next = mate; }
      }
      if (next && next !== w.u) {
        if (w.u.wpn) w.u.wpn.visible = true;
        next.hand.add(w.tool); w.u = next; w.t = 0;
      }
    }
    const u = w.u;
    let work = !F.ending && IK_SANMON.workerReady(u) && !(u.stagger > 0) && !w.b.real.routed && gate?.alive && w.b._gateWait;
    if (work) {
      const x = (gate.seg[0] + gate.seg[2]) / 2, z = (gate.seg[1] + gate.seg[3]) / 2;
      work = Math.hypot(u.pos.x - x, u.pos.z - z) <= 3.5 && Math.abs(u.pos.y - rt.world.heightAt(x, z)) < 2;
      // 倒れた敵・後送中の敵・石段の上下で刃の届かない敵は、掛矢を止めない。
      if (work) for (const foe of rt.army.units) if (foe.team !== u.team && siegeFighter(foe) && foe.hp > 0 && !foe.dying && !foe.rearWound && Math.abs(foe.pos.y - u.pos.y) <= 1.8 && Math.hypot(foe.pos.x - u.pos.x, foe.pos.y - u.pos.y, foe.pos.z - u.pos.z) < 3 && !rt.army.wallBetween(u.pos, -1, foe.pos)) { work = false; break; }
    }
    w.tool.visible = !!work;
    if (u.wpn) u.wpn.visible = !work;
    if (!work) { w.t = 0; continue; }
    w.t += dt; w.tool.rotation.x = -.5 + Math.sin(w.t * Math.PI / .8) * .5;
    if (w.t >= 1.6) { w.t = 0; rt.army.damage(gate, 42, u, { kind: 'gateWork' }); }
  }
}
// 各隊の本物は14人まで。攻めの13隊182人＋見張り18人＋自分の組最大30人＋景色10人。残りは既存の軽い軍勢
// 寺の守り：衆徒は既存の目窓付き裹頭と袈裟。生成りと茶で袖・手・襟の輪郭を残す。
function mkB(rt, o) {
  const monk = /衆徒|薙刀|衆|僧/.test(o.name || '') && o.kind !== 'bow' && o.kind !== 'gun';
  // 本の陣笠・雑兵の図に合わせ、僧以外は漆塗りの円錐笠。味方の小袖は茶（紺は夜に青い味方に見える。10/29）。
  // 裹頭の僧は保ち、形・材質は既存の貸し具足を使う。
  const look = monk ? { sohei: 1, soheiV: 2, monk: 1, tier: 0, hat: 'kato', kato: 0xbab3a2, kesa: 0x93734d, cloth: 0x756d5c, skin: 0xc49a77, dirt: .25, kote: 0, sode: false, haori: 0, horo: 0, menpo: 0, tenugui: false, saya: false, trim: 0, left: null, haramaki: false } : o.faction === 'ikko' ? { ...IKKO_KOSODE } : { hat: 'jingasa', hatColor: 0x191613, lace: 0x5a5040, cloth: 0x3a2e24, doStyle: 'okegawa', haori: 0, horo: 0 };
  const b = makeButai(rt, { real: Math.min(14, o.nominal), maxReal: 14, nearReal: 14, farReal: 14, lightWidth: 10, lightDepth: Math.max(8, Math.ceil(o.nominal / 5) * 1.6), look: { ...look, horse: false }, ...o });
  if (b.light) { b.light.army.team = o.team; b.light.army.noWake = true; b.light.army.keepNear = false; }
  mountainColumn(b);
  const grow = b.growReal;
  if (monk && o.faction === 'ikko') templeFlagPoles(b);
  b.growReal = function(k) {
    if (this._templeBroken || this.real && (this.real.routed || this.real.order === 'flee')) return 0;
    // 12/12 10:40 UTC クラウド 越前一向の持ち主（重さ・全アカウントの最優先）：描かずの通しの測り（Profiler）で、筋書きの一コマが 10〜14ms に跳ねる山は
    //   みな butaiTick → growReal の本物の兵の作り（一度に六人・同じ時に作った備の 1.2 秒の時計が揃い、二つ三つの備が同じコマで作る）だった。
    //   一コマに作るのは一つの備の二人まで、残りは 0.1 秒後に続けて作る（出る人数と場所の決まりは同じ・揃うまでの間が一秒ほど延びるだけ）。?apx ikGrow0 で前
    if (!(typeof window !== 'undefined' && window.__apx?.ikGrow0) && rt.t > 0) {
      if (rt.flags._ikGrowT === rt.t) { this._swT = 0.1; return 0; }
      if (k > 2) { k = 2; this._swT = 0.1; }
      rt.flags._ikGrowT = rt.t;
    }
    const n = grow.call(this, k);
    if (monk && o.faction === 'ikko') templeFlagPoles(this);
    // 11/4 check60（一-1）：三万余の織田の先手は、内から崩れた一揆の前で隊ごと逃げ出さない（討たれる兵は討たれる）。
    if ((o.faction === 'oda' && o.team === 0 || o.holdGround && !this._nightReleased) && this.real) this.real.noRout = true;
    if (o.stay && !this._nightReleased && this.real) this.real.stay = true;
    return n;
  };
  if ((o.faction === 'oda' && o.team === 0 || o.holdGround) && b.real) b.real.noRout = true;
  if (o.stay && b.real) b.real.stay = true;
  const update = b.update;
  b.update = function(dt) {
    if (this.real && !this.real.count && this._prevRealAlive > 0) {
      this.lost = Math.min(this.nominal, this.lost + this._prevRealAlive); this._prevRealAlive = 0;
    }
    if (!this._templeBroken && (this.real?.routed || this.real?.order === 'flee')) {
      this._templeBroken = true; this.light?.rout({ hideAfter: 0 });
    }
    update.call(this, dt);
  };
  if (b.real) { b.real.width = 5; b.real.spacing = 1.6; b.real.noGuard = true; }
  if (b.taishoU) b.taishoU.isLord = true;
  // 不明な将の紋を作らず、既存の丸の指物を大きくする。
  if (b.taishoU && o.general === '衆徒の大将' && b.taishoU.flag) b.taishoU.flag.scale.multiplyScalar(1.6);
  if (b.taishoU && o.general === '滝川一益') {
    b.taishoU.mustLive = true; b.taishoU.invuln = true;
    // 山道へ持ち込まず、麓の陣所に馬印を据える。兵数・戦う役目はそのまま。
    // 形は共通の結合済み馬印。金球と竿の頂点色を保つ材質も、初めに一度だけ作る。
    const mark = new THREE.Mesh(umaGeometry(NAMED_GEAR[o.general].campUma),
      templeUmaMat || (templeUmaMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })));
    const mx = o.at.x - 3, mz = o.at.z;
    // 据えた馬印の支持具は復元。三つ団子の重みを、十字の台と四方の筋交いで受ける。
    // 台の両端を地面に合わせ、既存の共用の竿と木の材質だけで組む。
    const baseY = rt.world.heightAt(mx, mz);
    mark.position.set(mx, baseY + .1 - .9, mz);
    mark.castShadow = true; rt.scene.add(mark);
    // 筋交いの上端を竿へ縛る。結び方も復元で、当日の据え台の仕様を示すものではない。
    // 三巻きを一つの形へ結合し、攻め・守りの作り直しでも形と材質を共用する。
    if (SETTINGS.quality === 'high') {
      if (!templeUmaLashingGeo) {
        const turns = [];
        for (let i = 0; i < 3; i++) {
          const turn = new THREE.TorusGeometry(.035, .011, 4, 10);
          turn.rotateX(Math.PI / 2); turn.translate(0, .91 + i * .02, 0);
          turns.push(turn);
        }
        templeUmaLashingGeo = mergeGeometries(turns);
        for (const turn of turns) turn.dispose();
        templeUmaRope = new THREE.MeshLambertMaterial({ color: 0x89734f });
      }
      const lashing = new THREE.Mesh(templeUmaLashingGeo, templeUmaRope);
      lashing.position.set(mx, baseY, mz); lashing.castShadow = true;
      rt.scene.add(lashing);
    }
    if (!templePoleGeo) templePoleGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
    const wood = lanternWood || (lanternWood = new THREE.MeshLambertMaterial({ color: 0x493823 }));
    const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
    const timber = (ax, ay, az, bx, by, bz, radius) => {
      const beam = new THREE.Mesh(templePoleGeo, wood);
      direction.set(bx - ax, by - ay, bz - az);
      beam.scale.set(radius, direction.length(), radius);
      beam.quaternion.setFromUnitVectors(up, direction.normalize());
      beam.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      beam.castShadow = true; rt.scene.add(beam);
    };
    for (let axis = 0; axis < 2; axis++) {
      const dx = axis ? 0 : .7, dz = axis ? .7 : 0;
      const ay = rt.world.heightAt(mx - dx, mz - dz) + .04;
      const by = rt.world.heightAt(mx + dx, mz + dz) + .04;
      timber(mx - dx, ay, mz - dz, mx + dx, by, mz + dz, .06);
      for (const side of [-1, 1]) {
        timber(mx + side * dx, side < 0 ? ay : by, mz + side * dz, mx, baseY + .95, mz, .025);
      }
    }
  }
  return b;
}

// 大滝寺の焼失は由緒、夜討ち・持ち場・兵数は補完。衆徒の将名と家紋は不明。
// 布陣表の旗も、戦場の門徒と同じ六字名号にそろえる。
function templeJin(defend) {
  const row = (id, role, general, soldiers, x, z, flag, bind) => [id, role, general, soldiers, x, z, flag, flag, 0, { bind }];
  return [
    rosterPlan('参道と谷道の寄せ', defend ? 1 : 0, VILLAGE, 0, defend ? [
      row('main', '参道の仕寄り', '滝川一益の配下（名は不明）', 100, VILLAGE.x, VILLAGE.z + 12, 'takigawa', 'odaMain'),
      row('gun', '参道の鉄砲', '滝川一益の配下（名は不明）', 40, VILLAGE.x + 14, VILLAGE.z, 'takigawa', 'odaGun'),
      row('flank', '谷道の別手', '滝川一益の配下（名は不明）', 90, VILLAGE.x + 30, VILLAGE.z + 12, 'takigawa', 'odaFlank'),
      row('reserve', '麓の陣所と守り', '滝川一益', 30, VILLAGE.x - 16, VILLAGE.z, 'takigawa', 'reserve'),
    ] : [
      row('scout', '参道の物見', '滝川一益の配下（名は不明）', 14, VILLAGE.x, VILLAGE.z + 38, 'takigawa', 'scout'),
      row('main', '参道の仕寄り', '滝川一益の配下（名は不明）', 150, VILLAGE.x, VILLAGE.z + 12, 'takigawa', 'mainSpear'),
      row('gun', '参道の鉄砲', '滝川一益の配下（名は不明）', 50, VILLAGE.x + 14, VILLAGE.z, 'takigawa', 'mainGun'),
      row('flank', '谷道の別手', '滝川一益の配下（名は不明）', 100, VILLAGE.x + 30, VILLAGE.z + 12, 'takigawa', 'flankSpear'),
      row('bow', '谷道の弓', '滝川一益の配下（名は不明）', 40, VILLAGE.x + 44, VILLAGE.z + 12, 'takigawa', 'flankBow'),
      row('reserve', '麓の陣所と旗本', '滝川一益', 30, VILLAGE.x - 16, VILLAGE.z, 'takigawa', 'reserve'),
      row('rearSupport', '麓の後備え', '滝川一益の配下（名は不明）', 30, VILLAGE.x - 10, VILLAGE.z + 8, 'takigawa', 'rearSupport'),
    ], '大瀧神社の由緒、越前和紙の案内。各備えの兵数・攻め口・陣所は仮定。越前へ侵攻した全軍の数ではない'),
    rosterPlan('堂と山道の守り', defend ? 0 : 1, INNER_POS, Math.PI, defend ? [
      row('main', '本堂', '衆徒の大将（名は不明）', 70, 0, 6, 'namu', 'ikkoMain'),
      row('gun', '本堂の鉄砲', '衆徒の大将（名は不明）', 20, -10, 24, 'namu', 'ikkoBow'),
      row('valley', '谷道の伏せ勢', '衆徒の大将（名は不明）', 24, 28, -66, 'namu', 'ikkoAmbushD'),
    ] : [
      row('watchLower', '麓の見張り', '見張り役（名は不明）', 6, 0, IK_WATCH_LOW_Z, 'namu', 'ikkoWatchLower'),
      row('watchMiddle', '参道の見張り', '見張り役（名は不明）', 6, 0, -138, 'namu', 'ikkoWatchMiddle'),
      row('watchGate', '惣門前の見張り', '見張り役（名は不明）', 6, 0, -102, 'namu', 'ikkoWatchGate'),
      row('outer', '外堂の薙刀', '衆徒の大将（名は不明）', 46, 0, -58, 'namu', 'ikkoGezanSpear'),
      row('bow', '外堂の弓', '衆徒の大将（名は不明）', 16, 10, -54, 'namu', 'ikkoGezanBow'),
      row('main', '本堂', '衆徒の大将（名は不明）', 60, 0, 4, 'namu', 'ikkoHondoMain'),
      row('gun', '本堂の鉄砲', '衆徒の大将（名は不明）', 16, -10, 24, 'namu', 'ikkoHondoBow'),
      row('oku', '奥の院', '衆徒の大将（名は不明）', 42, 0, 49, 'namu', 'ikkoOkuLast'),
      row('rear', '山道の守り', '衆徒の大将（名は不明）', 6, -14, 86, 'namu', 'ikkoCounter'),
      row('rear2', '山道の後備え', '衆徒の頭（名は不明）', 8, -20, 98, 'namu', 'roadSecond'),
      row('rear3', '奥山の後備え', '衆徒の頭（名は不明）', 8, -26, 110, 'namu', 'roadThird'),
      row('valley', '谷道の伏せ勢', '衆徒の大将（名は不明）', 26, 30, -70, 'namu', 'ikkoAmbush'),
    ], '大滝寺の要件と既存の堂の並び。戦う衆徒の数・将・布陣は不明'),
  ];
}
const TEMPLE_JIN = templeJin(false), TEMPLE_DEFEND_JIN = templeJin(true);

// 夜の木だけを調整する。共通の葉の揺れと幹の近距離の抜きは残す。
function templeNightTrees(rt) {
  const player = { value: new THREE.Vector3().copy(rt.player.u.pos) };
  rt.flags.treePlayer = player;
  const mats = new Map();
  for (const mesh of rt.world.treeMeshes || []) {
    const base = mesh.material;
    let mat = mats.get(base.uuid + (mesh.userData.treeFoliage ? '|leaves' : ''));
    if (!mat) {
      mat = base.clone();
      const leaves = !!base.alphaTest || !!mesh.userData.treeFoliage;
      // 10/30 vis_h：杉は比叡山・木ノ芽峠と同じ写真の葉房（def.cedarBoughs）。写真は後から元の材質へ届くので、写しも元の絵を読む（絵は増やさない）。
      const photo = leaves && base.userData.leafPhoto === 'cedar';
      if (photo) for (const k of ['map', 'alphaMap']) Object.defineProperty(mat, k, { get: () => base[k], set: () => {}, configurable: true });
      mat.color.setHex(leaves ? 0x496647 : 0x8b7d6c);
      mat.emissive.setHex(leaves ? 0x142014 : 0x17130f);
      if (leaves) {
        // 束にした木は一本ずつ半透明の順を並べられない。葉の隙間だけ抜き、奥の山へ重ねる。
        mat.transparent = false; mat.opacity = 1; mat.depthWrite = true;
        mat.alphaTest = .3;
      }
      const key = base.customProgramCacheKey();
      mat.customProgramCacheKey = () => key + (leaves ? photo ? '|templeNightLeavesP' : '|templeNightLeaves' : '|templeNightBark');
      mat.onBeforeCompile = (shader) => {
        base.onBeforeCompile(shader);
        if (!leaves) return;
        shader.uniforms.uTemplePlayer = player;
        shader.vertexShader = 'varying vec2 vTempleLeafXZ;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 templeLeaf = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            templeLeaf = instanceMatrix * templeLeaf;
          #endif
          vTempleLeafXZ = (modelMatrix * templeLeaf).xz;
          // 11/01 点付け「木が切り絵」：同じ色の板の重なりに見えた。株ごとの濃淡と、樹冠の下ほど暗い奥行きを付ける（頂点だけ・数は同じ）。
          vec3 templeRoot = vec3(0.0);
          #ifdef USE_INSTANCING
            templeRoot = instanceMatrix[3].xyz;
          #endif
          vTempleTree = vec2(fract(sin(dot(templeRoot.xz, vec2(12.9898, 78.233))) * 43758.5453), clamp((templeLeaf.y - templeRoot.y) / 14.0, 0.0, 1.0));`);
        shader.vertexShader = 'varying vec2 vTempleTree;\n' + shader.vertexShader;
        shader.fragmentShader = 'uniform vec3 uTemplePlayer; varying vec2 vTempleLeafXZ; varying vec2 vTempleTree;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', `
          diffuseColor.rgb *= mix(vec3(0.72, 0.76, 0.7), vec3(1.12, 1.1, 0.96), vTempleTree.x) * (0.62 + 0.5 * smoothstep(0.05, 0.85, vTempleTree.y));
          // 葉の絵の隙間と、本人の近くで視線を空ける処理を保つ。
          #ifdef USE_MAP
            diffuseColor.a = texture2D(map, vMapUv).a * opacity;
          #endif
          ${photo ? `#ifdef USE_ALPHAMAP
            diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).g;
          #endif
          #ifdef USE_MAP
          // 写真の杉の葉房が平らな板に見えないよう、夜の杉は房の根元ほど黒く、重なりの斑を入れる（刀根坂の夜の杉と同じ式）。
          { float tk = 0.58 + 0.32 * smoothstep(0.1, 0.8, abs(vMapUv.y - 0.5) * 2.0) + 0.08 * sin(vMapUv.x * 23.0 + vMapUv.y * 17.0);
            diffuseColor.rgb *= tk * vec3(0.8, 0.86, 0.84); }
          #endif` : ''}
          diffuseColor.a *= mix(0.08, 1.0, smoothstep(3.0, 16.0, length(vViewPosition)));
          diffuseColor.a *= smoothstep(3.0, 10.0, distance(vTempleLeafXZ, uTemplePlayer.xz));
          #include <alphatest_fragment>`);
      };
      mats.set(base.uuid + (mesh.userData.treeFoliage ? '|leaves' : ''), mat);
    }
    mesh.material = mat;
  }
}

// 竹束の傾きも含めて視線を調べる。兵と矢除けは動かさず、視点だけ手前へ寄せる。
const templeTabaFrom = new THREE.Vector3(), templeTabaTo = new THREE.Vector3();
const templeTabaInverse = new THREE.Quaternion();
function templeTabaCameraFraction(tabas, from, to, pad = 0) {
  let nearest = null;
  for (const tb of tabas || []) {
    if (!tb.m.visible) continue;
    templeTabaInverse.copy(tb.m.quaternion).invert();
    const a = templeTabaFrom.copy(from).sub(tb.m.position).applyQuaternion(templeTabaInverse);
    const b = templeTabaTo.copy(to).sub(tb.m.position).applyQuaternion(templeTabaInverse);
    let lo = 0, hi = 1;
    for (let axis = 0; axis < 3; axis++) {
      const start = axis === 0 ? a.x : axis === 1 ? a.y : a.z;
      const delta = (axis === 0 ? b.x : axis === 1 ? b.y : b.z) - start;
      // 四束の竹に目線の幅も空ける。後ろの低い支えは、陰にいる本人を囲まない。
      const min = (axis === 0 ? -1.15 : axis === 1 ? -.2 : -.4) - pad;
      const max = (axis === 0 ? 1.15 : axis === 1 ? 2.35 : .4) + pad;
      if (Math.abs(delta) < .000001) {
        if (start < min || start > max) { hi = -1; break; }
      } else {
        const enter = (min - start) / delta, exit = (max - start) / delta;
        lo = Math.max(lo, Math.min(enter, exit)); hi = Math.min(hi, Math.max(enter, exit));
        if (lo > hi) break;
      }
    }
    if (lo <= hi && hi >= 0 && lo < 1 && (nearest === null || lo < nearest)) nearest = lo;
  }
  return nearest;
}
// 寄りの視点と地面補正の後に、画面の手前の幅も竹束の外へ出す。
// 中心の線だけでは横長画面の端と、竹束の裏の控えが取り残される。
function templeTabaCameraClear(tabas, camera) {
  const half = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
  const pad = Math.max(.25, Math.hypot(half * camera.aspect, half, camera.near) + .08);
  let moved = false;
  for (const tb of tabas || []) {
    if (!tb.m.visible) continue;
    templeTabaInverse.copy(tb.m.quaternion).invert();
    const p = templeTabaFrom.copy(camera.position).sub(tb.m.position).applyQuaternion(templeTabaInverse);
    if (p.x <= -1.15 - pad || p.x >= 1.15 + pad || p.y <= -.2 - pad ||
        p.y >= 2.35 + pad || p.z <= -.4 - pad || p.z >= 1.55 + pad) continue;
    // 後ろの控えへ押し戻すと坂の補正と競合する。束の上へ一度だけ抜く。
    // 傾いた束の座標を往復しても、丸め誤差で同じ縁へ入り直さない。
    p.y = 2.35 + pad + .01;
    camera.position.copy(p).applyQuaternion(tb.m.quaternion).add(tb.m.position);
    moved = true;
  }
  return moved;
}
// 板の裏側や格子の隙間でも、外の視点を堂の軒へ潜り込ませない。
// 箱は堂を組む時だけ作り、交点は数値だけで求める。
function templeCameraHeight(b) {
  // 焼失後も堂は二秒余りかけて潰れ、瓦礫の形が残る。
  // 命の有無で判定を外さず、描く形の縮みに合わせて箱も低くする。
  const mesh = b.struct.mesh;
  const scale = b.scaleY ? mesh.scale.y / b.scaleY : 1;
  const origin = mesh.position.y;
  b.drawY0 = origin + (b.y0 - origin) * scale;
  b.drawY1 = origin + (b.y1 - origin) * scale;
}
function templeCameraFraction(boxes, from, to, pad = 0) {
  let nearest = null;
  let room;
  const x0 = Math.min(from.x, to.x) - pad, x1 = Math.max(from.x, to.x) + pad;
  const z0 = Math.min(from.z, to.z) - pad, z1 = Math.max(from.z, to.z) + pad;
  for (const b of boxes) {
    // 視線が届かない堂は高さ・室内・交点を調べない。端に触れる箱は残す。
    if (x1 < b.x0 || x0 > b.x1 || z1 < b.z0 || z0 > b.z1) continue;
    if (room === undefined) room = nakaRoomAt(from.x, from.z, from.y) || null;
    if (room?.I === b.I || !b.struct.mesh?.parent || !b.struct.mesh.visible) continue;
    templeCameraHeight(b);
    // 11/17 クラウド持ち主：本人の目が壁から余白の内（0.6m 足らず）にあると、どの向きへの線も当たり0になり、
    // 視点が本人の頭まで縮んで壁の中だけが映った（講堂の南の壁際・200秒）。目が余白の内なら、その箱は余白無しで測る。
    const p = pad > 0 && from.x > b.x0 - pad && from.x < b.x1 + pad && from.y > b.drawY0 - pad && from.y < b.drawY1 + pad &&
      from.z > b.z0 - pad && from.z < b.z1 + pad ? 0 : pad;
    let lo = 0, hi = 1;
    for (let axis = 0; axis < 3; axis++) {
      const start = axis === 0 ? from.x : axis === 1 ? from.y : from.z;
      const delta = (axis === 0 ? to.x : axis === 1 ? to.y : to.z) - start;
      const min = (axis === 0 ? b.x0 : axis === 1 ? b.drawY0 : b.z0) - p;
      const max = (axis === 0 ? b.x1 : axis === 1 ? b.drawY1 : b.z1) + p;
      if (Math.abs(delta) < .000001) {
        if (start < min || start > max) { hi = -1; break; }
      } else {
        const a = (min - start) / delta, c = (max - start) / delta;
        lo = Math.max(lo, Math.min(a, c)); hi = Math.min(hi, Math.max(a, c));
        if (lo > hi) break;
      }
    }
    if (lo <= hi && hi >= 0 && lo < 1 && (nearest === null || lo < nearest)) nearest = lo;
  }
  return nearest;
}

// 目線自体が壁の余白に入ると、線の交点は零になり同じ所へ戻り続ける。
// 外の視点だけを一番近い箱の外へ出す。箱と数値を使い回し、壁は消さない。
function templeCameraClear(boxes, camera, eye = camera.position) {
  const p = camera.position;
  const half = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
  const pad = Math.hypot(half * camera.aspect, half, camera.near) + .1;
  for (const b of boxes) {
    if (!b.struct.mesh?.parent || !b.struct.mesh.visible) continue;
    // 外壁では薄い面を抜けるだけでなく、一歩ぶん離して本人と戸口を映す。
    const sidePad = Math.max(pad, b.wallClearance || 0);
    if (p.x <= b.x0 - sidePad || p.x >= b.x1 + sidePad ||
        p.z <= b.z0 - sidePad || p.z >= b.z1 + sidePad) continue;
    templeCameraHeight(b);
    const x0 = b.x0 - sidePad, x1 = b.x1 + sidePad, y0 = b.drawY0 - pad, y1 = b.drawY1 + pad;
    const z0 = b.z0 - sidePad, z1 = b.z1 + sidePad;
    if (p.x <= x0 || p.x >= x1 || p.y <= y0 || p.y >= y1 || p.z <= z0 || p.z >= z1) continue;
    // 本人が箱の外なら、本人から視点への線を手前の面で止める。
    // 面までの距離だけで選ぶと、角に近い本人から見えない側へ視点が出る。
    if (eye.x < x0 || eye.x > x1 || eye.y < y0 || eye.y > y1 || eye.z < z0 || eye.z > z1) {
      const dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z;
      let enter = 0;
      if (eye.x < x0) enter = Math.max(enter, (x0 - eye.x) / dx);
      else if (eye.x > x1) enter = Math.max(enter, (x1 - eye.x) / dx);
      if (eye.y < y0) enter = Math.max(enter, (y0 - eye.y) / dy);
      else if (eye.y > y1) enter = Math.max(enter, (y1 - eye.y) / dy);
      if (eye.z < z0) enter = Math.max(enter, (z0 - eye.z) / dz);
      else if (eye.z > z1) enter = Math.max(enter, (z1 - eye.z) / dz);
      const t = Math.max(0, enter - .02 / Math.max(.01, Math.hypot(dx, dy, dz)));
      p.set(eye.x + dx * t, eye.y + dy * t, eye.z + dz * t);
      continue;
    }
    // 本人の側へ出す。視点だけに近い面を選ぶと、壁の反対側へ押し出し、
    // 本人を見るはずの画面に外壁を大写しにしてしまう。
    let distance = Math.abs(eye.x - x0), axis = 0, edge = x0;
    if (Math.abs(x1 - eye.x) < distance) { distance = Math.abs(x1 - eye.x); edge = x1; }
    if (!b.wallClearance && Math.abs(eye.y - y0) < distance) { distance = Math.abs(eye.y - y0); axis = 1; edge = y0; }
    if (!b.wallClearance && Math.abs(y1 - eye.y) < distance) { distance = Math.abs(y1 - eye.y); axis = 1; edge = y1; }
    if (Math.abs(eye.z - z0) < distance) { distance = Math.abs(eye.z - z0); axis = 2; edge = z0; }
    if (Math.abs(z1 - eye.z) < distance) { axis = 2; edge = z1; }
    if (axis === 0) p.x = edge; else if (axis === 1) p.y = edge; else p.z = edge;
  }
  camera.updateMatrixWorld();
}

// 本人が堂内なら、直接切り替えた視点も壁・梁の内側に収める。
// 屋根の箱を除外するだけでは、描く直前の視点が軒の裏へ残る。
function templeRoomCamera(room, camera, foot) {
  if (!room) return;
  const { I, lv } = room, p = camera.position;
  const half = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
  const pad = Math.hypot(half * camera.aspect, half, camera.near) + .08;
  const margin = Math.max(.3, pad + .12);
  const mx = Math.max(0, lv.w / 2 - margin), mz = Math.max(0, lv.d / 2 - margin);
  const dx = p.x - I.x, dz = p.z - I.z;
  let x = Math.max(-mx, Math.min(mx, dx * I.c - dz * I.s));
  let z = Math.max(-mz, Math.min(mz, dx * I.s + dz * I.c));
  // 直接切り替えた視点も本人と同じ側へ収め、間仕切りを透かさずに見せる。
  const fx = foot.x - I.x, fz = foot.z - I.z;
  const ux = fx * I.c - fz * I.s, uz = fx * I.s + fz * I.c;
  const vx = x - ux, vz = z - uz;
  let first = 1;
  for (const w of lv.layout.walls) {
    if (w.guideOnly) continue;
    const sx = w.bx - w.ax, sz = w.bz - w.az, len = Math.hypot(sx, sz);
    if (len < .001) continue;
    const tx = sx / len, tz = sz / len;
    const ax = ux - w.ax, az = uz - w.az;
    // 線を横切らなくても、格子と平行に寄った視点の端が木へ入る。
    // 端まで含む厚みのある箱で、本人から視点までを調べる。
    let lo = 0, hi = first;
    for (let axis = 0; axis < 2; axis++) {
      const start = axis ? -ax * tz + az * tx : ax * tx + az * tz;
      const delta = axis ? -vx * tz + vz * tx : vx * tx + vz * tz;
      const min = axis ? -pad - .12 : -pad;
      const max = axis ? pad + .12 : len + pad;
      if (Math.abs(delta) < .000001) {
        if (start < min || start > max) { hi = -1; break; }
      } else {
        const a = (min - start) / delta, b = (max - start) / delta;
        lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
        if (lo > hi) break;
      }
    }
    if (lo <= hi && hi >= 0 && lo < first) first = lo;
  }
  if (first < 1) {
    const t = Math.max(0, first - .03 / Math.max(.01, Math.hypot(vx, vz)));
    x = ux + vx * t; z = uz + vz * t;
  }
  p.x = I.x + x * I.c + z * I.s; p.z = I.z - x * I.s + z * I.c;
  p.y = Math.max(lv.y + .5, Math.min(lv.y + Math.max(.5, lv.h - Math.max(.8, pad + .45)), p.y));
  camera.updateMatrixWorld();
}

// 声の束は初めに作り、守る側で遊ぶ時も敵味方の呼び掛けを取り違えない。
const TEMPLE_VOICES = {
  ambient: ['参道に寄せ手がおる。物音を聞け', '堂の前を空けるな。隣の者と槍をそろえよ'],
  nanori: ['大滝寺の衆ぞ。ここは通さぬ！'],
  openLow: ['山門を守れ！　一人で出るな！'],
  openHigh: ['堂の前で支えよ！　脇を抜かせるな！'],
  openLord: ['堂を守れ！　列を離れるな！'],
  order: ['参道の旗の前に立て。堂から離れるな'],
  push: ['押し返せ！　山門から離れるな！'],
  pushing: ['穂先をそろえよ！　道で押し返せ！'],
  waver: ['支えきれぬ！　堂の陰へ下がれ！'],
  breaking: ['道を空けろ！　手負いが通るぞ！'],
  withdraw: ['奥山へ退け！　手負いを置くな！'],
  rout: ['追うな！　山門の列へ戻れ！'],
};
const ODA_VOICES = {
  ambient: ['山道では前の仲間に続け', '堂の陰で構えよ。火縄を絶やすな'],
  nanori: ['滝川勢ぞ！　先手に続け！'],
  order: ['先手に続け。狭い道で列を割るな'],
  push: ['先手を支えよ！　隣の者と押せ！'],
  pushing: ['列を詰めよ！　堂へ寄せよ！'],
  waver: ['押されるぞ！　参道で支えよ！'],
  breaking: ['麓へ下がれ！　道を塞ぐな！'],
  withdraw: ['手負いを連れ、麓へ退け！'],
  rout: ['深追いするな！　堂の陰で構えよ！'],
};
const ATTACK_VOICES = { lines: { ally: ODA_VOICES, enemy: TEMPLE_VOICES } };
const DEFEND_VOICES = { lines: { ally: TEMPLE_VOICES, enemy: ODA_VOICES } };

// 山上から見下ろしても遠景の四角い端を空へさらさない。
// 既存の遠景の縁から尾根へつなぐ一枚だけ。歩く地面と兵の当たりは変えない。
function templeFarRidges(W) {
  if (!W.farLand || !W.farH) return;
  W.farLand.geometry.computeBoundingBox();
  const edge = W.farLand.geometry.boundingBox.max.x - .5;
  const bands = [0, 90, 240, 520], n = 48, stride = n * 4;
  const pos = [], colors = [], indices = [];
  for (let row = 0; row < bands.length; row++) {
    const half = edge + bands[row];
    for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) {
      const t = -1 + 2 * i / n;
      const ux = side === 0 ? t : side === 1 ? 1 : side === 2 ? -t : -1;
      const uz = side === 0 ? -1 : side === 1 ? t : side === 2 ? 1 : -t;
      const x = ux * half, z = uz * half, bx = ux * edge, bz = uz * edge;
      // 縁の高さは共用の遠景と一致。先だけに丸い山腹を盛る。
      const blend = Math.min(1, bands[row] / 90);
      const ridge = blend * (65 + 22 * Math.sin(x * .012 + z * .007)
        + 14 * Math.cos(z * .017 - x * .009));
      const y = W.farH(bx, bz) + baseTerrain(x, z) - baseTerrain(bx, bz) + ridge - .08;
      pos.push(x, y, z);
      const shade = .9 + .1 * Math.sin(x * .03 + z * .02);
      colors.push(.14 * shade, .17 * shade, .12 * shade);
      if (row < bands.length - 1) {
        const a = row * stride + side * n + i, b = row * stride + (side * n + i + 1) % stride;
        indices.push(a, b, a + stride, b, b + stride, a + stride);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const ridge = new THREE.Mesh(geometry, W.farLand.material);
  W.scene.add(ridge);
}

// 山上でも空の球の境目を映さない。越前の平野と同じ背景の描き方を、この戦だけに使う。
function templeSky(W, camera) {
  const uniforms = { ...W.skyMat.uniforms,
    passProjection: { value: camera.projectionMatrixInverse }, passView: { value: camera.matrixWorld } };
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, fog: false,
    vertexShader: `uniform mat4 passProjection, passView; varying vec3 vP;
      void main() {
        vP = mat3(passView) * (passProjection * vec4(position.xy, 1.0, 1.0)).xyz;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragmentShader: W.skyMat.fragmentShader,
  });
  W.sky.geometry.dispose();
  W.sky.geometry = new THREE.BufferGeometry();
  W.sky.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  W.sky.material = material; W.sky.frustumCulled = false;
  W.sky.onBeforeRender = (_renderer, _scene, cam) => {
    uniforms.passProjection.value = cam.projectionMatrixInverse;
    uniforms.passView.value = cam.matrixWorld;
  };
}

// 写真の直接描画でも、視点と手前の九点を石段の上へ出す。
// 堂内の床や天井は室内の視点に任せ、地面と石段だけを補正する。
// 視点の足元が土の上でも、間の切岸で本人が隠れる。最初に遮る坂の手前へ寄せる。
// この山寺の外だけで使い、描いた地面の高さを既存の表から読む。
function templeSlopeCamera(W, eye, camera) {
  if (nakaRoomAt(eye.x, eye.z, eye.y)) return;
  const p = camera.position, dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z;
  const length = Math.hypot(dx, dy, dz);
  const samples = Math.min(24, Math.max(2, Math.ceil(length / .5)));
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    if (eye.y + dy * t >= drawGroundAt(W, eye.x + dx * t, eye.z + dz * t) + .3) continue;
    let lo = (i - 1) / samples, hi = t;
    for (let j = 0; j < 5; j++) {
      const mid = (lo + hi) / 2;
      if (eye.y + dy * mid < drawGroundAt(W, eye.x + dx * mid, eye.z + dz * mid) + .3) hi = mid;
      else lo = mid;
    }
    p.lerpVectors(eye, p, Math.max(0, lo - .15 / Math.max(.01, length)));
    camera.updateMatrixWorld();
    return;
  }
}
function templeCameraGround(W, camera) {
  if (!camera.isPerspectiveCamera || nakaRoomAt(camera.position.x, camera.position.z, camera.position.y)) return;
  camera.updateMatrixWorld();
  const p = camera.position, e = camera.matrixWorld.elements;
  const h = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
  let lift = 0;
  for (let i = 0; i < 10; i++) {
    const dx = i ? ((i - 1) % 3 - 1) * h * camera.aspect : 0;
    const dy = i ? (Math.floor((i - 1) / 3) - 1) * h : 0;
    const dz = i ? -camera.near : 0;
    const x = p.x + e[0] * dx + e[4] * dy + e[8] * dz;
    const y = p.y + e[1] * dx + e[5] * dy + e[9] * dz;
    const z = p.z + e[2] * dx + e[6] * dy + e[10] * dz;
    const ground = Math.max(drawGroundAt(W, x, z), groundAt(W, x, z, y));
    lift = Math.max(lift, ground + .65 - y);
  }
  if (lift > 0) { p.y += lift; camera.updateMatrixWorld(); }
}

// 十六日から山林へ逃げた者を探す山狩り（史実）。焼き討ちは大滝の言い伝え。山門が破れた時に一度だけ朝へ移る。
function echizenIkkoMorning(rt) {
  const F = rt.flags;
  if (F.mountainHunt) return;
  F.mountainHunt = true;
  rt.world.setTime('morning', true);
  templeNightLights(false);
  rt.banner('十七日の朝、山狩り', '本堂に籠る者を押さえる');
  IK_OKU.morning(rt);   // 夜明けまでに手当て（echizen_ikko/okunoin.js）
  // 山門が破れると、奥の院の衆徒が石段を駆け下りて本堂を取り返しに来る（寺の守りの最後の逆襲・補い）。
  //   本堂を押さえる段が、着いて数秒待つだけで終わらないように（4〜7分・二-7 の白熱）。
  // 12/05 クラウド 越前一向の持ち主：十二秒後では、本堂を押さえる段が六秒で終わった後に下りて来た（act bot 0308 段5＝218→224秒）→ 四秒で下ろす
  rt.after(4, () => {
    const b = F.ikkoOkuLast, c = F.C?.kuruwa?.hondo?.centroid;
    if (!b || !c || rt.over || F.ending || b.aliveNominal() <= 0 || b.real?.routed) return;
    if (b.real) b.real.stay = false;
    setRoute(b, [[0, 36], [c.x, c.z + 6]], false);
    templeSay(rt, '衆徒の大将', '奥の院の衆、本堂へ下りて取り返せ！', 4);
  });
}
// 11/18 K358 クラウド kaito2（全戦の長さ合わせ・一戦4〜7分）：段ごとの逃げ道を五分→三分に。五分の時でも段が止まった時は三段で十五分になった（act bot 764〜994秒）
const IK_STEP_MAX = 150;   // 11/17 20:30 二分半（act bot 3本の一本が847秒。止まった段を早く送り、600秒以下に）
// 11/21 07:40 UTC 持ち主（長さ 7分越え・act bot 0711 604秒・05:18 の3回のうち2回 598・618秒）：一つの段の時切れを、戦の経った時に合わせて縮める。
//   五分までは二分半のまま、五分を過ぎたら八十秒、六分半を過ぎたら四十五秒で次の段へ送る（門と堂の取りの条件は変えず、止まった時の上限だけ）
const ikStepMax = (rt) => rt.t > 360 ? 45 : rt.t > 270 ? 70 : IK_STEP_MAX;   // 07:55 四分半過ぎ七十秒・六分過ぎ四十五秒に詰めた（act bot 4回 413〜524秒の残り）
// 12/05 クラウド 越前一向の持ち主：山門が破れて二十二秒は、奥の院の逆襲の組が残る間は本堂の段を送らない（段5が1〜6秒で飛んだ・act bot 0308/0313）
const ikHondoCounterOn = (rt) => {
  const F = rt.flags, b = F.ikkoOkuLast;
  return F.sanmonOpenT != null && rt.t - F.sanmonOpenT < 22 && b?.aliveNominal() > 0 && !b.real?.routed;
};
// 12/26 17:40 UTC クラウド 越前一向の一時間の持ち主（K1497 易しい段を続けない・act bot --mobile 1720 820秒 達成：段5『本堂を味方と押さえる』が240→250秒の十秒・本人の討0で済んだ）：
//   山門が破れて三十二秒の内は、本人の命が六割ある間だけ、本人がこの段で二人討つまで、本人の三十m 内に斬り合える敵が残る間は本堂の段を送らない（敵が近くに無ければ今まで通り送る＝着いて待つ間は作らない。
//   兵の数・湧き・出し入れ・描く物は触らない・?k1226ikhdf=0 で前）
const IK_HDF_OFF = typeof location !== 'undefined' && /[?&]k1226ikhdf=0(&|$)/.test(location.search || '');
const ikHondoFightOn = (rt) => {
  const F = rt.flags;
  if (IK_HDF_OFF || F.sanmonOpenT == null || rt.t - F.sanmonOpenT >= 32) return false;
  if ((rt.stats?.kills || 0) - (F.ikHondoK0 ?? 0) >= 2) return false;
  const me = rt.player.u, p = me.pos;
  if (me.hp < me.maxHp * 0.6) return false;   // 深手の本人を逆襲の中に留めない（1734 で 306秒に囲まれて倒れた）
  for (const u of rt.army.units) {
    if (u.team === me.team || !siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound) continue;
    if (Math.abs(u.pos.x - p.x) < 30 && Math.abs(u.pos.z - p.z) < 30 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30) return true;
  }
  return false;
};
// 12/26 20:50 UTC クラウド 越前一向の一時間の持ち主（K1497 易しい段を続けない・act bot --mobile 2039 二本 達成：段3『外堂を味方と押さえる』が五十二秒・本人の討1〜2で済んだ）：
//   本堂の段（k1226ikhdf）と同じ形。惣門が破れて六十秒の内は、本人の命が六割ある間だけ、本人がこの段で三人討つまで、本人の三十m 内に斬り合える敵が残る間は外堂の段を送らない
//   （敵が近くに無ければ今まで通り送る＝着いて待つ間は作らない・段の上限 ikStepMax は今まで通り効く。兵の数・湧き・出し入れ・描く物は触らない・?k1226ikgdf=0 で前）
const IK_GDF_OFF = typeof location !== 'undefined' && /[?&]k1226ikgdf=0(&|$)/.test(location.search || '');
const ikGezanFightOn = (rt) => {
  const F = rt.flags;
  if (IK_GDF_OFF || F.somonOpenT == null || F.ikGezanK0 == null || rt.t - F.somonOpenT >= 60) return false;
  if ((rt.stats?.kills || 0) - F.ikGezanK0 >= 3) return false;
  const me = rt.player.u, p = me.pos;
  if (me.hp < me.maxHp * 0.6) return false;
  for (const u of rt.army.units) {
    if (u.team === me.team || !siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound) continue;
    if (Math.abs(u.pos.x - p.x) < 30 && Math.abs(u.pos.z - p.z) < 30 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30) return true;
  }
  return false;
};
// 12/01 K738：missionSignTarget の中身（毎回全兵を回して今の答えを出す）。戦の進みはこちらを直に呼ぶ。
const IK_WP2_OFF = typeof location !== 'undefined' && /[?&]k1226ikwp2=0(&|$)/.test(location.search || '');
function ikSignTargetNow(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    if (F.ending || rt.over || !F.step && F.mode !== 'defend') return null;
    const zone = F.SZ?.byId[F.mode === 'defend' ? 'hondo' : TEMPLE_HALL_IDS[F.step - 1]];
    const gate = F.step === 1 ? F.gateSomon : F.step === 2 ? F.gateSanmon : null;
    if (F.mode === 'attack' && F.step === 4) return null;
    // 最後の斬り込みは境内の外の森からも来る。勝つ条件に残る敵を、境内の四角だけで案内から除かない。
    const hunting = F.mode === 'attack' && F.step === 3 && zone?.owner === ZONE_STATE.FRIEND;
    const hunt = hunting ? F.ikAmbush?.g : null;
    if (F.mode === 'attack' && zone && !gate?.struct.alive && !zone.test(p.x, p.z) && !hunting) return null;
    let best = null, distance = Infinity;
    // 12/12 12:58 UTC クラウド 越前一向の持ち主（重さ）：山狩りの組と夜の寄せの兵を、敵一人ごとに units.includes で探していた（敵×組の人数・行き先の印の一コマ 32ms）。
    //   先に一度だけ印の表へ入れて引く（選ぶ相手は同じ）
    let huntSet = null;
    if (hunting) {
      huntSet = F._ikHuntSet || (F._ikHuntSet = new Set()); huntSet.clear();
      if (hunt) for (const u of hunt.units) huntSet.add(u);
      if (F.roadWaves) for (const b of F.roadWaves) if (b._nightReleased && !b.real?.routed && b.real) for (const u of b.real.units) huntSet.add(u);
    }
    for (const u of rt.army.units) {
      if (u.team === rt.player.u.team || !siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound) continue;
      if (F.mode === 'defend' ? !zone?.test(u.pos.x, u.pos.z)
        : gate?.struct.alive ? !templeGateRoadFoe(F, u)
          : F.step === 5 ? Math.hypot(u.pos.x - OKUYAMA.x, u.pos.z - OKUYAMA.z) >= 18
            : !zone?.test(u.pos.x, u.pos.z) && !huntSet?.has(u)) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (gate?.struct.alive && d > 12) continue;
      if (d < distance) { distance = d; best = u; }
    }
    return best;
}
const echizen_ikko = {
  // 12/12 11:50 UTC クラウド 越前一向の持ち主（重さ）：寺の九棟の中（外堂の番所・講堂・外堂の僧坊・本堂・護摩堂・奥の坊と社）を読み込みの間に組む。
  //   前は本人が寄った 168〜205秒に一棟ずつ buildInside が 52〜78ms 止めていた（_eikko_subspike の naka の山）。中の形は寄れば結局組むので終わりの記憶は同じ。?nonakapre で前
  nakaPre: [[-12, -63], [11, -56], [-11, -46], [-11, 6], [11, 20], [10, 49], [-10, 45], [-10, 60], [10, 65]],
  // 11/19 iMac army-04（天王寺レベルの軍勢）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す。携帯は今まで
  realCap: IK_TOUCH ? 250 : 250 + fujinRealN('echizen_ikko'),
  // 稲生の型。進軍・敵・持ち場を同じ一行とピンで示す（全部の戦の札は今は一行の型・hud_cards.js の battleOrder）。
  missionSingleLine: true,
  reserveSize: 16, reserveLimit: 3,   // 11/18 K358 クラウド kaito2：十組だと外堂と石段の下に新手が九十人溜まり、本人が山門へ行けず段が三つとも時切れ。三組・十六人に。元は 新手は一組二十人・十組まで（外堂の中に三十七人立ち、味方が崩れて山門へ進めなかった。11/13 クラウドG）
  reserveDmgMult: 0.5,   // 待つ備の新手は本人へ駆けるので、一太刀を半分に（11/13 クラウドG：act bot が新手に囲まれ外堂の段で倒れた）
  reserveFrom: 30,   // 待つ備を登り口から立てる（90秒で 30〜60m に敵40人。11/13 クラウドG）
  // 11/18 K358 クラウド kaito2：山門の段（夜・石段の上の門）で、待つ備と前を埋める新手（30人余り）が後ろの外堂へ湧いて本人を引き戻し、
  //   山門は一度も打たれず五分の時切れで次の段へ（act bot：惣門・山門・奥の院の三段とも300秒の時切れ・1050秒）。山門が立つ間は新手を出さず、待つ備も放たない
  //   前を埋める新手も共通の既定（三十組まで）だと、惣門の前で新手が九十人余り溜まり、本人が門へ寄れず惣門の段も時切れ。小さな山寺なので四組・一組十六人まで
  frontFillLimit: 4, frontFillSize: 16,
  frontFillWhen: (r) => !(r.flags.step === 2 && r.flags.gateSanmon?.struct?.alive),
  reserveRelease: (r) => !(r.flags.step === 2 && r.flags.gateSanmon?.struct?.alive),
  // 11/18 K358 クラウド kaito2（長さ合わせ）：それでも惣門の段に立った新手が六十〜七十人、石段の下に居残り、山門は一度も打たれず五分の時切れ（今の main の act bot 3回とも）。
  //   山門が立つ間は待つ備を畳む（寺の奥へ逃がし、離れたら消す・岩村の追い討ちと同じ共通の手）
  // 　山門を破った後もまた新手が六十人立ち、奥の院の段も時切れになった。布陣図（docs/fujin/echizen_ikko.md）どおり小さな山寺に大軍は置かない：敵の待つ備と前を埋める新手を出さない（寺の守りの備はそのまま）
  reserveNoEnemy: true,
  reserveFold: (r) => r.flags.step === 2 && !!r.flags.gateSanmon?.struct?.alive,
  // 11/21 持ち主 クラウド（act bot 0311・0316：626・約620秒＝外堂から先の三段とも時切れ。位置の記録で本人は本堂・奥の院の段も外堂の南 z −52〜−107 に居残り、
  //   山の斜面の衆徒（fujin_layout.js ecI・11/19 の軍勢足し）が起きて外堂の下まで降り、本人の八m 内に十六〜十九人が八十秒群がって討ち取り0）：
  //   衆徒の塊は本人が持ち場の斜面の七十m 内に来た時だけ起こす（上の塊が山門より先に麓へ降りない）・本人より二十五m 南（後ろ）に持ち場のある塊も起こさない
  fujinWakeHold: (rt, g) => {
    const r = g._fjR, P = rt.player?.u?.pos;
    if (g.team !== 1 || !P || !/^ecI/.test(r?.key || '')) return false;
    if (r.z < P.z - 25 || Math.hypot(r.x - P.x, r.z - P.z) > 70) return true;
    // 12/11 クラウド（kaito_play_1211 の30・31）：山門の段で斜面の衆徒の塊が次々起き、本人の三十m 内が 味方0・衆徒24〜59 で五百五十秒進まなかった（描かずの act）。
    //   起こすのは近くの味方の数まで（ally_follow.js）。?k1211ik=0 で前
    return !IK_1211_OFF && foeWakeHold(rt, g);
  },
  keepBattleSigns: true, // 行き先の▼を出す間も、滝川一益らの名札と両軍の人数を残す。
  // 共通の行き先印へ一本化する。印を無効にすると敵を指す間も案内が消えてしまう。
  // 退避先を探している間も行き先を残し、有効な退避の印が出てから切り替える。
  goalSignOff: (rt) => !!(rt.hud.retreatGuide?.active && rt.hud.retreatGuide.valid),
  // 12/24 21:45 UTC クラウド 越前一向の持ち主（act bot --mobile 2122 582〜779秒：『滝川一益の陣所と旗本』が号令 move のまま (-15,-138) で二百秒止まる／
  //   2130 の罠：77秒に all_out.js の前線を張る手（frontSpread→sendFront）が旗本を (0,-57) へ送り、麓の陣所に据える stay と引き合って参道の途中で止まり、178秒に陣所へ戻された）：
  //   総大将の旗本は、退く前（generalRetired 前）は全力の寄せに使わない（数と持ち場は同じ・?k1224ikao=0 で前）
  allOutSkip: (rt, g) => !rt.flags.generalRetired && ikHataG(g) && !(typeof location !== 'undefined' && /[?&]k1224ikao=0\b/.test(location.search)),
  goalSignOnly: true,
  goalSignNavigation: true,
  goalSignDistanceAlways: true,
  // 戸口へ回る途中も、名を出した目的地までの距離を表示する。
  goalSignDistance: (_rt, pin, distance) => pin.destinationDistance ?? distance,
  // 参道の途中も同じ▼で案内し、足元の矢印へ替えない。場所名と距離を残す。
  pinOnlyDestination: true,
  goalSignTriangle: true,
  distanceUnit: 'metres',
  hideMissionDots: true,
  hideGuideSteps: true,
  // 11/8 critic60（九3）：字の▼（hud_cards）と頭上の▼（field_signs）が重なり、狙った一人だけに二つ出ていた。共通の頭上の▼一つで全員に付ける
  enemyTriangleSigns: false,
  nearbyAllySignLimit: 0,
  noDodgeCard: true,
  noSiegeCards: true,
  noPlayerFoot: true,
  quietMiss: true,
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  // 11/5 check60：時の移り（風雨の昼→府中の夜襲→十六日の山狩り）の札は出す。
  bannerAllowed: (rt, text) => rt.over || !!rt.flags.ending || /討ち取|討死|勝|破られ|落ちた|雨の昼|夜討ち|山狩り/.test(text) && !/隊が崩れた/.test(text),   // 11/8 critic60：「敵の隊が崩れた」の字は出さない
  // kaito 物差し 三：時・場所・行いの一行に番号。右上に戦の間ずっと同じ並び（stages.js の echizen_ikko と同じ字）。
  //   手負いの退きは足元の印が示し、右上の目標は替えない。
  missions: [IK_YAMA.GOAL, ...IKKO_GOALS],
  mapBack: true, mapRange: 170,   // 11/15 K338（天王寺の物差し・K315）：右上の地図を戻し、遠い備も点で見せる
  stageGoalsOnly: true, missionAlways: true,
  goalsVisibleRows: 5, // 導入を含む六つは順番を保ち、今の目標を含む五つまで表示する。
  goalsAllRows: true, // 11/8 critic60：①〜④を最初から全部並べ、済んだ物に印（右上の「①1／4」の二重もやめる）
  goalsKeepCompleted: true, // 全達成後の三十六秒の余韻も、達成した目標と同じ札に兵数を残す。
  missionOf(rt) {
    const F = rt.flags;
    // 0 は寺攻めの前の山狩り。寺攻めの五つは 1〜5
    if (F.mode === 'defend') return 4;
    if (!F.step) return 0;
    if (F.step >= 3 || F.ending && F.step >= 2) return 5;
    if ((F.step || 0) <= 1) return F.gateSomon?.struct.alive === false ? 2 : 1;
    return F.gateSanmon?.struct.alive === false ? 4 : 3;
  },
  missionHeading(rt) {
    if (rt.flags.mode === 'defend') return '本堂を守り、織田勢を押し返す';
    // 番号は右上の札が付ける（①と「2／4」を二重にしない）。
    return this.missions[this.missionOf(rt)];
  },
  // 接近戦や竹束への追従で、右上の下知を別の文へ言い替えない。
  taskText(rt) { return this.missionHeading(rt); },
  // 討った本人を次の描画へ残さず、今の持ち場の最寄りを選ぶ。
  // 12/01 K738 stall_kick 係 Mac（alloc_prof の一位 missionSignTarget 2.2MB/30コマ＝画面の札・印・地図から一コマに十回余り全兵を回していた）：
  //   画面から呼ぶ分は同じコマ（rt.t・段・兵の数が同じ）の答えを使い回す。選んだ相手が倒れていれば探し直す。戦の進み（update・bot）は ikSignTargetNow を毎回直に呼ぶ。
  missionSignTarget(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !F.step && F.mode !== 'defend') return null;
    const c = F._ikSignC || (F._ikSignC = { t: -1, step: -1, mode: '', n: -1, u: null });
    const n = rt.army.units.length, u = c.u;
    if (c.t === rt.t && c.step === F.step && c.mode === F.mode && c.n === n && (!u || u.hp > 0 && !u.dying && !u.rearWound)) return u;
    c.t = rt.t; c.step = F.step; c.mode = F.mode; c.n = n;
    return (c.u = ikSignTargetNow(rt));
  },
  commanderTarget(rt) {
    const F = rt.flags;
    const u = (F.mode === 'defend' ? F.reserve : F.ikkoHondoMain)?.taishoU;
    return u && this.missionSignTarget(rt) === u ? u : null;
  },
  namedGuideTarget(rt) { return this.commanderTarget(rt); },
  // 12/12 12:50 UTC クラウド 越前一向の持ち主（重さ）：行き先の印は一コマに四〜六度（HUD・印の的・直前の写し・本人の歩み）呼ばれ、
  //   毎回 templeWay（塀の見通し・石段・堂の角）を引き直していた（三百秒で 3.7万回・一コマ最長 6.9ms）。同じ時・同じ足もと・同じ段なら前の答えを返す（?apx ikPin0 で前）
  missionPin(rt) {
    const F = rt.flags, p = rt.player.u.pos, rg = rt.hud?.retreatGuide;
    const c = F._ikPinC || (F._ikPinC = { t: NaN, x: NaN, z: NaN, step: -1, mode: '', rg: -1, v: null });
    const rk = (rg?.active ? rg.valid ? 2 : 1 : 0) + (F.ending || rt.over || !rt.player.u.alive ? 4 : 0);
    if (c.t === rt.t && c.x === p.x && c.z === p.z && c.step === F.step && c.mode === F.mode && c.rg === rk && !(typeof window !== 'undefined' && window.__apx?.ikPin0)) return c.v;
    c.t = rt.t; c.x = p.x; c.z = p.z; c.step = F.step; c.mode = F.mode; c.rg = rk;
    return (c.v = this.missionPinNow(rt));
  },
  missionPinNow(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    if (F.ending || rt.over || !rt.player.u.alive) return null;
    // 有効な退避の印が出たら一本化する。退避先が見つからない間は行き先を消さない。
    const retreat = rt.hud.retreatGuide;
    if (retreat?.active && retreat.valid) return null;
    const pin = F.standardPin || (F.standardPin = { x: 0, z: 0 });
    const enemy = this.missionSignTarget(rt);
    const zone = F.SZ?.byId[F.mode === 'defend' ? 'hondo' : TEMPLE_HALL_IDS[F.step - 1]];
    const gate = F.step === 1 ? F.gateSomon : F.step === 2 ? F.gateSanmon : null;
    const defend = F.mode === 'defend' || F.step === 5 || !!zone && !gate?.struct.alive && !enemy && zone.test(p.x, p.z);
    const hunt = IK_YAMA.active(rt);
    let goal;
    if (hunt) goal = IK_YAMA.pin(rt);
    else if (F.mode === 'defend') goal = zone?.pos || INNER_POS;
    else if (F.step >= 4) goal = OKUYAMA;
    else if (enemy) goal = enemy.pos;
    else if (gate?.struct.alive) goal = templeTaskPoint(rt);
    else if (zone) goal = templeEntry(rt, zone) || zone.pos;
    else goal = F.localPoint || F.scout?.pos;
    // 12/26 16:45 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1621 ★★ 789秒 end「行き先の印に着いても六秒なにも起きない」：
    //   八波目が 743秒に四十二m に立ったのに、印は奥山道（OKUYAMA）のままで、本人は印へ歩いて波から 58→61→63m と離れ、印に着いても敵が来なかった）：
    //   終の逆寄せの波が立っている間、本人の二十m 内に敵の的が無く、波の兵が本人から二十m より遠い時は、印を波の一番近い兵へ向ける（波の寄せる先は三秒ごとに本人へ寄るので互いに寄る）。
    //   兵の数・湧き・出し入れ・描く物は触らない・?k1226ikwp2=0 で前
    if (!IK_WP2_OFF && goal && !hunt && F.mode === 'attack' && (!enemy || Math.hypot(enemy.pos.x - p.x, enemy.pos.z - p.z) > 20)) {
      const Wg = rt._k780j?.wave?.g;
      if (Wg && !Wg.routed && Wg.units) {
        let bu = null, bd = 1e9;
        for (const u of Wg.units) if (u.alive && !u.gone && !u.fleeing && !u.surrender && !u.dying) { const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; bu = u; } }
        if (bu && bd > 20) goal = bu.pos;
      }
    }
    if (!goal) return null;
    const way = templeWay(rt.army, rt.player.u, goal);
    const route = Math.hypot(way.x - goal.x, way.z - goal.z) > .5;
    pin.x = way.x; pin.z = way.z;
    // 堂内の床・戸口・石段で選んだ高さも保つ。平面だけ渡すと別の足場へ印が落ちる。
    // 高さのない参道へ戻る時は、使い回した前の堂の高さを残さない。
    pin.y = way.y;
    // 敵の頭上の▼とは別に、場所名と距離の行き先を保つ。
    // 敵用の印へ渡すと、見通しの判定で消え、場所名も「ねらい」に替わっていた。
    pin.unit = null;
    pin.flagDestination = true;
    pin.enemy = false; pin.route = route;
    pin.r = route ? .5 : defend ? F.step === 5 ? 18 : 6 : enemy ? 3 : 4;
    // 到着しても制圧・待機が済むまでは持ち場を示す。到着半径と表示の有無を分ける。
    pin.hide = 0; pin.hideDistance = 0; pin.always = true;
    pin.waiting = defend && !route;
    // 山の斜面や堂の向こうへ囲みを透かさず、持ち場は一つの印で示す。
    pin.defend = false;
    pin.arrived = pin.waiting && Math.hypot(p.x - goal.x, p.z - goal.z) < pin.r;
    pin.silent = true;
    pin.destinationName = hunt ? F.ikYama.s <= 1 ? '森の小道' : F.ikYama.s <= 3 ? '谷筋' : '麓の参道'
      : F.mode === 'defend' ? '本堂' : F.step >= 4 ? '奥山道'
      : gate?.struct.alive ? F.step === 1 ? '惣門' : '山門'
        : TEMPLE_HALL_NAMES[TEMPLE_HALL_IDS[F.step - 1]];
    pin.label = pin.destinationName;
    // 竹束への追従・門前の敵への接近は途中の案内。札に出す門までの距離と混ぜない。
    const destination = !hunt && gate?.struct.alive ? F.step === 1 ? GATE_SOMON : GATE_SANMON
      : !hunt && zone && F.step < 4 ? zone.pos : goal;
    pin.destinationDistance = Math.round(Math.hypot(destination.x - p.x, destination.z - p.z));
    pin.name = ''; pin.approach = false; pin.arrow = false;
    return pin;
  },
  get battleVoices() { return mode() === 'defend' ? DEFEND_VOICES : ATTACK_VOICES; },
  // 攻め・守りの両方で共通の軽い民を使う。兵の名簿・総勢・戦功には加えない。
  civilianCrowd: { bounds: { minX: -220, maxX: 220, minZ: -222, maxZ: 220 }, bands: PEOPLE_BANDS },
  clampCamera(rt, pos) {
    if (rt.game?.photo || nakaRoomAt(rt.player.u.pos.x, rt.player.u.pos.z, rt.player.u.pos.y)) return;
    // 石段の側へ回った視点も、描いた踏面の下に残さない。
    pos.y = Math.max(pos.y, groundAt(rt.world, pos.x, pos.z, pos.y) + .65);
  },
  get jinkei() { return mode() === 'defend' ? TEMPLE_DEFEND_JIN : TEMPLE_JIN; },
  nearSpearFade: false, // 槍を一斉に縮めず、視線を塞ぐ柄だけ共通の判定で避ける。
  nearSceneryScreenCut: false, // 堂の壁を長方形に切り抜かず、視点のすぐ前だけ避ける。
  nearLongWeaponRadius: 10, // 急坂では手元と視点の高低差も開く。近い長柄と旗竿を既存の処理で避ける。
  nearGroundSpearRadius: 10, // 斜面へ横たわる落ち槍も、目の前を塞ぐ時だけ避ける。
  fadeCloseStandards: true,
  fadeCloseStandardFrame: true, // 近い隊旗は布と横木を一緒に透かし、裸の太い棒を残さない。
  nearHatFadeRadius: 0, // 笠と顔を別々に透かさず、既存の全身よけを使う。
  nearHatAtHead: true, // 足元でなく笠の位置で測り、坂上の笠も視点の直前だけ透かす。
  nearSelfHatFadeRadius: 1.2, // 肩越しの視点へ本人の笠が入った時も同じ材質を使う。
  nearAllySolidBody: true, // 視点を味方の体から避け、顔・首・具足を別々に透かさない。
  nearAllyWholeOcclusion: true, // 本人への視線を塞ぐ味方も全身で避け、透けた首や胴の内側を残さない。
  nearAllyFadeRadius: 2.2, // 11/18 K358 クラウド kaito2（一枚表 ③：200秒の写真がカメラの前の味方の脚だけで本人が隠れた）：共通の既定 2.2 へ（元 1.1：視点に触れる一人だけを避ける）
  nearAllySightWidth: 1.1, // 戸口で横へ重なる肩と笠も、本人への視線で拾う。
  compactIntro: true, // 長い戦名で、勝つ条件が釦の下へ切れないようにする。
  introTaskFirst: true,
  introKeepControls: true, // 初見の門打ちの長押しは、手ほどきを省く設定でも読む。
  // 11/6 kaito（critic60・五4）：始まりの札は戦の名・年・両軍の数・二三行と「戦いを始める」だけ。「人物と戦場の説明を読む」の畳みを出さない
  introPeople: [],
  keepTaskLabel: true, // 敵一人への手ほどきで、堂を押さえる下知を消さない。
  keepDestinationTask: true, // 「もんへ」の短縮で、石段・山門名・門打ちの下知を消さない。
  keepCombatTask: true,
  keepCombatTaskDetail: true, // 接近戦でも残る敵・味方待ち・守る秒数を消さない。
  keepCombatTaskHeading: true, // 門や堂への下知を残し、同じ「なぞる」の案内を二段に出さない。
  keepTaskWithGuard: true, // 門前で構えても、堂へ進む下知を残す。
  keepTaskWithDodge: true, // 矢を避けている間も、戻る参道を見失わせない。
  keepTaskWithRain: true, // 矢除けへの操作中も、堂と山門への下知を残す。
  pauseTurnPractice: false, // 見回す練習で兵と任務の時計を止めない。
  dodgeTurnDuration: 3.5, // 一度の振り向く案内を出し続けない。
  dodgeAvoidNotices: true,
  dodgeTurnLabel: (_rt, right, touch) => touch
    ? `${right ? '右' : '左'}へなぞって振り向く`
    : `手元の操作器を${right ? '右' : '左'}へ動かして振り向く`,
  dodgeGuideLabel: (_rt, reached, rain) => rain
    ? reached ? '矢に備え、動きを止めるな' : '矢の降る場所から離れよう'
    : reached ? '敵を向いて構えよう' : '味方の後ろへよけよう',
  taskDetails: true,
  taskDetail(rt, title, progress) {
    const F = rt.flags;
    // 退避の札へ門打ちの長押しを併記しない。今できる動作だけを伝える。
    const cue = rt.hud.retreatGuide;
    if (cue?.active && cue.valid) return cue.treatment
      ? '手当てが済んだら、参道の任務へ戻ろう'
      : '敵を向いて構えよう。離れたら参道へ戻ろう';
    if (F.mode !== 'attack' || F.step < 1 || F.step > 3) return progress;
    const gate = F.step === 1 ? F.gateSomon : F.step === 2 ? F.gateSanmon : null;
    if (gate?.struct.alive) {
      const P = rt.player.u.pos;
      if (nakaRoomAt(P.x, P.z, P.y)) return 'まず戸口の印へ。堂の壁は通れない';
      if (templeInMelee(rt)) return '敵を追わず、味方のそばで槍をそろえよう';
      if (F.step === 1 && templeTabaFollow(rt)) return '竹束を盾に、惣門へ進もう';
      return progress;
    }
    const zone = F.SZ?.byId[TEMPLE_HALL_IDS[F.step - 1]];
    if (!zone) return progress;
    const P = rt.player.u.pos;
    if (!zone.test(P.x, P.z) && nakaRoomAt(P.x, P.z, P.y)) return 'まず戸口の印へ。堂を出て参道へ戻ろう';
    if (!zone.test(rt.player.u.pos.x, rt.player.u.pos.z)) return F.hallEntry
      ? F.hallEntry.returning ? '敵を追わず、参道の印へ戻ろう'
        : '参道の印をたどり、味方と堂へ進もう' : progress;
    const place = TEMPLE_HALL_NAMES[zone.id] || TEMPLE_HALL_NAMES[TEMPLE_HALL_IDS[F.step - 1]];
    if (zone.enemies > 0) return `${place}に敵があと${zone.enemies}人。味方と進もう`;
    if (zone.owner === ZONE_STATE.FRIEND) return `${place}を押さえた。次の印へ進もう`;
    if (zone.friends < zone.need) return `${place}の印で味方を待とう。あと${zone.need - zone.friends}人`;
    if (rt.t < zone.quietUntil) return `${place}で反撃に備えよう。あと${Math.ceil(zone.quietUntil - rt.t)}秒`;
    return `${place}を味方と守ろう。あと${Math.max(0, Math.ceil(zone.hold - zone.holdT))}秒`;
  },
  immediateTaskChanges: true, // 戸口・堂の脇・残り人数を、古い下知からすぐ切り替える。
  introSides: { a: '滝川一益の手', b: '大滝寺の守り' },
  introText: (rt) => rt.flags.mode === 'defend'
    ? '本堂の持ち場へ進もう。寄せてくる織田勢を押し返し、寺を守ろう。'
    : '信長が越前の一向一揆を攻める。滝川一益に従え。雨の森と谷筋で門徒を狩れ。その後、寺の惣門へ進め。',   // 11/17 クラウド k365-26：誰が・なぜを足す（山狩りの一行は任務の札に残る）
  spacedCombatCues: true, // 戸口の振り向き札は照準の上へ寄せる。
  reserveCombatCues: true, // 道の印を間合いの札と重ねない。
  clearTravelGuide: true, // 携帯でも道の矢印と到着の輪を案内札で隠さない。
  compactDestinationSign: true, // 道の旗で兵や戸口を隠さず、足元の印は残す。
  cornerEnemyGuide: true, // 描画側と同じ指定で四隅を示し、槍と味方を長い金枠で囲まない。
  playerFootSignOnly: true, // 本人とずれる白い人型を重ねず、足元の輪で居場所を伝える。
  teamSignsOnly: true, // 周りの兵も人型で囲まず、頭上の丸と交差した刀で両軍を分ける。
  compactFlagFrames: true, // 開戦・待機・退避の囲みを、実物の旗の布へ寄せる。
  subtleTargetFrames: true, // 最初の隊旗も細い印で示す。
  compactFlagEmphasis: true, // 開戦の強調でも、旗を縦長の白い輪で囲まない。
  cornerFlagFrames: true,
  subtleFlagFrames: true,
  compactGroundGoalRing: true, // 到着地点は小さな輪で残す。
  compactTravelArrow: true, // 坂の先へ伸びる大きな矢印を、行き先の短い印にする。
  compactDodgeGuide: true, // 急坂で逃げ先の輪が大きく広がり、兵や道を覆うのを抑える。
  coverGuidePlace: true, // 射線を避ける物陰を、進軍の旗と異なる矢印で示す。
  coverGuideLabel: '矢や鉄砲を避け、物かげへ', // 柵操作の有無だけで「しるしまで」に丸めない。
  coverGuideTouchLabel: '長押しで\n物かげへ移動',
  namedGuideMarkers: true,
  travelGuideLabel(rt) {
    const F = rt.flags;
    if (F.mode !== 'attack') return '守りの所へ';
    if (!F.step) return '先手に続く';
    if (F.localRoad || F.step === 1 && F.approachShown) return '参道を進む';
    if (templeTabaFollow(rt)) return '竹束に続く';
    const gateAlive = F.step === 1 ? F.gateSomon.struct.alive : F.step === 2 && F.gateSanmon.struct.alive;
    if (!gateAlive && F.step <= 3) {
      if (F.hallEntry) return F.hallEntry.returning ? '参道へ戻る' : `${TEMPLE_HALL_NAMES[F.step === 1 ? 'gezan' : F.step === 2 ? 'hondo' : 'oku']}への参道`;
      if (F.hallExit) return '堂の外へ';
      if (F.hallDoor) return '堂の戸口へ';
      if (F.hallAround) return '堂の脇を回る';
    }
    if (F.step === 1) return F.gateSomon.struct.alive ? '惣門へ進む' : '外堂へ進む';
    if (F.step === 2) return F.gateSanmon.struct.alive ? '山門へ進む' : '本堂へ進む';
    return F.step === 3 ? '奥の院へ' : '奥山道へ';
  },
  staminaLabel: '気力', // 照準脇の青い輪の意味を字でも示す。
  meleeApproachLabel(rt) {
    const F = rt.flags;
    if (F.hallEntry?.returning) return '敵を追わず、参道へ戻れ';
    if (F.mode !== 'attack') return '味方と持ち場を守れ';
    if (F.step === 1 && F.gateSomon.struct.alive) return '竹束のそばで敵を払え';
    if (F.step === 2 && F.gateSanmon.struct.alive) return '山門の手前で敵を払え';
    const name = TEMPLE_HALL_NAMES[TEMPLE_HALL_IDS[F.step - 1]];
    return name ? `味方と${name}の敵へ` : '味方と奥山道を守れ';
  },
  // 止血後の小さな打撲で、敵へ近づくたびに後退の札へ戻さない。
  // 手足の深い傷・出血・瀕死は退避を保ち、傷の歩速・攻撃への影響も変えない。
  woundRetreatNeeded(rt) {
    const u = rt.player.u;
    return u.wounds?.bleed > .0001 || u.hp < u.maxHp * .3 ||
      (u.woundSlow >= .25 || u.armWound >= .25) && templeInMelee(rt);
  },
  keepRetreatReason: true,
  keepRetreatGestureReason: true, // 携帯のなぞる向きで退く理由を上書きしない。
  keepWoundRetreatReason: true, // 負傷中も旗への集合でなく、味方の後ろへ退く目的を伝える。
  compactRetreatSign: true,
  retreatArrowLength: 72, // 退く向きだけ足元へ示し、兵と道を長い白線で横切らない。
  retreatStepsNewLine: true, // 残りの歩数を分け、一文字だけの折り返しを減らす。
  compactFloorGuides: true,
  retreatGuideLabel: (_rt, reached) => reached ? 'ここで構え、敵を防ぐ' : '味方の後ろへ下がる',
  treatmentApproachLabel: '十字の印へ下がって手当て',
  treatmentTaskGuidance: true,
  treatmentCrossSign: true,
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.treatmentReady) return p.treating ? '手当てを押し続けよう' : '「手当て」を三秒長押し';
    if (!cue?.valid) return '構えて、参道の味方へ下がろう';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
      return '十字の印へ下がって手当て';
    if (p.treatmentNext > rt.t) return `ここで待とう。手当てまであと${Math.ceil(p.treatmentNext - rt.t)}秒`;
    return 'ここで止まり、構えと狙いを解こう';
  },
  // 画面の退く印も本人の一歩で確かめ、途中の柵や切岸を横切らせない。
  // 共通の候補探しは半秒ごと。歩幅・床の入れ物は既存のものを使う。
  retreatPathAllowed(rt, point) {
    return templeWalkClear(rt, rt.player.u.pos, point);
  },
  // 自動の遊び手にも、画面の印と同じ道幅・通行条件を使う。
  botRetreatStepAllowed(rt, point) {
    return rt.def.retreatPointAllowed(rt, point) && rt.def.retreatPathAllowed(rt, point);   // 外から this なしで呼ばれる
  },
  botRetreatWay(rt, back) {
    // 後退中も画面と同じ旗を目指す。近い味方の入れ替わりで山腹へ逸れない。
    const cue = rt.hud.retreatGuide;
    // 11/18 03:40 UTC クラウド echizen_ikko 持ち主（act bot 0321：山狩りの「右の谷筋」の段で深手の本人が、惣門の下 (-4,-84) にいた先手の列へ退き、
    //   外堂の守りと見張りの矢に三十秒射られて161秒で倒れた）。山狩りの間は寺の麓の線（z −118）より上へ退かず、麓の参道の集まり場へ退く。
    if (IK_YAMA.active(rt) && back.z > -118) return templeWay(rt.army, rt.player.u, IK_YAMA_BACK);
    // 通れるかは既存の半秒ごとの旗探しと、一歩ごとの判定で確かめる。
    return cue?.active && cue.valid && !cue.treatment
      ? cue : templeWay(rt.army, rt.player.u, back);
  },
  botTreatmentPoint(rt) {
    const cue = rt.hud.retreatDestination(rt, null, true);
    return cue?.valid && templeWalkClear(rt, rt.player.u.pos, cue) ? cue : null;
  },
  // 逃げ先の自動案内で、参道や堂の平場から谷へ下り続けない。
  // 平場と三つの道は保ち、兵の移動や戦の進行は変えない。
  retreatPointAllowed(rt, point) {
    // 谷道から川床へ近づく手当ての案内を避ける。川へ押し出された時は岸へ退く道を残す。
    const p = rt.player.u.pos;
    for (const stream of rt.world.def.streams || []) {
      const bank = stream.w + 1.2;
      const from = distToPolyline(p.x, p.z, stream.pts);
      const to = distToPolyline(point.x, point.z, stream.pts);
      if (to < Math.min(bank, from) - .01) return false;
    }
    // 道から近くても切岸の途中は退き先にしない。石段の登りは通す。
    if (rt.world.slopeTan(point.x, point.z) > rt.world.def.climbTan) return false;
    // 山狩りの間（寺攻めの前）は、寺の平場と惣門の下（z −118 より上）を退き先にしない（見張りと外堂の矢の下になる）。
    if (IK_YAMA.active(rt) && point.z > -118) return false;
    for (const k of ECHIZEN_IKKO_PLAN.kuruwa) if (inPoly(k.poly, point.x, point.z)) return true;
    const F = rt.flags;
    if (F.retreatRoadAt === undefined || rt.t >= F.retreatRoadAt) {
      F.retreatRoadAt = rt.t + .5;
      let current = Infinity;
      for (const road of TEMPLE_ROADS) current = Math.min(current, distToPolyline(p.x, p.z, road));
      // 均した道の半幅まで。既に外れた時も、それ以上山腹へ離れない。
      F.retreatRoadDistance = Math.max(3.5, current);
    }
    for (const road of TEMPLE_ROADS) {
      if (distToPolyline(point.x, point.z, road) <= F.retreatRoadDistance) return true;
    }
    return false;
  },
  noticeOnce: false, // 必要な手ほどきは八秒以上あけて伝え直す。
  noDistantBattle: true, // 登録した備え以外の大軍・本陣を自動で足さない。
  noTaisho: true, // 局地の陣所は後備えに結び、全軍の信長をここに置かない。
  noHorse: true,
  noWake: true,
  botOrders: true, // 山道・門・退き口を、性格の突進で上書きしない。
  // 堂を押さえる下知で、遠い別手の旗へ案内を逸らさない。
  guideMarker(rt) {
    const F = rt.flags;
    if (F.mode !== 'attack') return 'main';
    if (!F.step) return 'main';
    if (F.localRoad) return 'localRoad';
    if (F.step === 1 && F.approachShown) return 'approach';
    return 'path';
  },
  // 守る側（defend）は本堂の内（castles/echizen_ikko.js の hondo の中ほど）から始める。攻め手は山麓の村から
  // 身の回りの当時の場（timeslip_field.js）。天正三年八月の夜は今の九月半ば・晩夏の山寺。
  // 参道は湿った土と苔、脇は丈の伸びた夏草と葦。惣門・山門・本堂と攻め上った所ほど、
  // 倒れた槍と薙刀・一揆方の白い旗・刺さった矢が多い。堂の板の間や台の上には置かない。
  timeslip: {
    wet: 0.4, dust: 0.15, trample: 0.25, debris: 1, arrows: 0.5,
    grass: 0x6f8a4c, grassTints: [0xffffff, 0xe2ecc8, 0xc8d4a0], grassH: 1.1, tallGrass: 0.8,
    flagColors: [0xece8dc, 0x24221e, 0xd9b23a],
    fights: [[GATE_SOMON.x, GATE_SOMON.z, 26], [OUTER_POS.x, OUTER_POS.z, 22], [GATE_SANMON.x, GATE_SANMON.z, 24], [INNER_POS.x, INNER_POS.z, 22], [OKU_POS.x, OKU_POS.z, 20]],
  },
  playerRegen: 0.025,   // 10/28：近くで止まった敵が構え直す直しの後、山門の前で囲まれて倒れる回が増えた   // 斬り合いの合間は命が少しずつ戻る
  playerTaken: 0.32,   // 11/9 二巡（織田H）：本堂の段で bot が二回続けて倒れたので 0.42→0.32。狭い惣門の前で四方から突かれ、二分で倒れていた（bot 10/26）。人数と斬り合いは減らさない
  // 視線は本人の操作に任せ、惣門へ自動で振り向かせたり見上げさせたりしない。
  get spawn() { return mode() === 'defend' ? { x: 0, z: 10, heading: Math.PI } : { x: VILLAGE.x, z: VILLAGE.z - 2, heading: 0 }; },
  // 11/1：共通の既定（本人へ四人が同時に打つ・構えずに受けた一太刀は命の五割）で bot が倒れて負けた。寄せる数・敵の強さ・大軍の見た目は変えず、
  //   一太刀を二割五分（侍は三割）に、刃を受けた後の3秒は次の刃を通さない（同じ一瞬に二太刀・三太刀を浴びない）。
  cutFloor: 0.5,
  // 11/29 クラウド 越前一向の持ち主（act bot 326秒 倒れ (9,-42)）：burnFloor が world の中にあり rt.def.burnFloor として読まれず、焼ける外堂の熱で命が0まで減っていた。外の段へ移す（world 側の注は下）
  burnFloor: 0.25,
  meleeGrace: { rate: 1, burst: 1, interval: 3 },
  world: {
    noboriBand: 2, blockForm: true,   // 11/14 K292（司令塔：陣の厚みの共通の手を四戦に）：無名の足軽・鉄砲の二人に一人を幟に・備を厚い四角の塊に（設楽原・天王寺と同じ。クラウドG）
    noFake: true,   // 11/13 K285：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    seed: 15750,
    // 近景・遠景とも、この戦の復元装備を使う。不破の個人旗・馬印は未確認なので所属旗だけにする。
    namedKacchu: { ...ECHIZEN_IKKO_KACCHU,
      '不破光治': { ...ECHIZEN_IKKO_KACCHU['不破光治'], flag: 'oda', uma: null } },
    blockedHint: () => '急な坂や柵は越えられない。参道の印へ戻れ',
    groundHalf: 240, // 麓（-200）と移動範囲（±220）を本物の地面に収め、遠景の林を視点の後ろへ退ける。
    terrainTriangles: true, // 岩・足・柵の高さを、実際に描く山肌の三角形へ合わせる。
    keepTerrainGrid: true, // 携帯でも足場と描く山肌を同じ格子にし、門脇の土が目線を覆わないようにする。
    terrainContactView: true, // 直接描く写真の視点も含め、地面の裏側を見せない。
    // 11/18 夜50-06（act bot 326秒 倒れ：焼ける外堂の脇 (9,-42) で敵と斬り合ううち、炎の熱だけで命64→0・受けた傷の記録は33だけ「何でやられたか分からない」）：
    //   燃える堂の熱では命の四分の一より下げない（熱・咳・画面の赤みは残す。本能寺と同じ共通の burnFloor）
    moveLim: 220,   // 山麓の村（z≈-200）から始まる。既定の 176 だと村の者と自分が戦場の外の扱いで引き戻されていた（見回り 10/2）
    // 12/19 05:35 UTC クラウド 越前一向の持ち主（act bot --mobile 0510-2 の 124秒「兵が戦場の外に出た」(-101,-236)・「一息で飛んだ」→端 -220 37回。03:30・04:55 の［未］と同じ）：
    //   前を埋める味方の新手を端の群れへ移すずれを持ち場から測り、外へ出ていた。伏見・道明寺と同じく spawn_hide.js F11 の直しを入れる（?f11edge=0 で前）
    f11Edge: true,
    time: 'storm', // 11/6：十六日の雨の昼から（十五日は峠越え）。山門の段で夜、本堂の段で十七日の朝へ移る。
    stormLight: { sunI: 0, hemiI: 2.3 }, // 風雨の昼は直射光を消して日の影を出さず、空の散る光で照らす。
    windStrength: 1.6, // 風雨の強い風（旗・煙・火が流れる）
    noHorse: true, // 増援や名付きの兵も、狭い山寺では馬を下りる。
    playerHorse: false, // 11/18 K358 クラウド kaito2（検品の写真）：本人だけ馬で堂の壁際や石段に乗り上げ、組を置き去りにした。山寺の石段を攻め上る戦なので本人も徒歩（元 11/10 関所の5：組頭以上は本人の馬に乗れる。軍勢と名のある将は山寺で徒歩のまま。
    nearAllyFadeRadius: 2.2, // 兵の更新側でも、描画直前の全身よけへ任せる。
    wind: [-0.3, -0.95], // 夜の風向は補完。寺から紙の里へ火の粉が飛ぶ場合がある。
    // 11/6 kaito「その夜なのに昼のように明るい」：4.6 では夜が曇りの昼に見えた。大坂木津・有岡と同じ夜の闇へ（篝火の輪の外は暗い）。
    nightLift: 1.5, nightFill: 0.35, nightMoonMin: 0.5,
    unitNightScale: 0, // 兵だけの白い縁取りを止め、地面と同じ月光と灯明で照らす。
    roundedFire: true, // 共用の丸い火の舌を使い、大きな三角の板に見える炎を抑える。
    fireLightLift: .9, // 戸口で顔と紙が白く飛ばない強さ。携帯の光源数は増やさない。
    mist: true,
    groundMistScale: .15, // 夏の夜の山を白い雪面にせず、低い霧だけ残す。
    fogTint: 0x29272a, // 遠い木と山を明るい青の切り絵にしない。11/01：紺でなく月夜の灰へ（青くしない・暗すぎない）。
    nightLight: { sky: 0x3a3b40, top: 0x15171c, fog: 0x2e2d30, sun: 0xd2ccbf, hemiSky: 0x9c9a98, hemiGround: 0x4a4030 }, // 11/01 点付け「暗くて見えない」：信貴山の月夜を手本に、紺の空と青い月を灰と暖かみへ
    fogTintStrength: 1, // 夜の青白い既定色を残さず、空に近い暗い霧へそろえる。
    mistFar: 140, // 麓の最初の霧で先手と門が白い壁に隠れない距離。
    clearAir: true, // 昼の雨でも遠景を灰色一色にしない。夜の闇・敵の発見距離・兵の描画距離は保つ。
    smokeFogFloor: 60, // 火と鉄砲の煙は残し、目前の先手と参道を白い壁で隠さない。
    muddy: 0.1,
    patchyGround: true, // 土の斑と草の株を同じ分布にし、道肩に踏み荒らされた裸地を残す。
    roadsideGrass: true, // 草の本数を増やさず、参道の外の斜面へ群落を寄せる。
    softEarthCrust: true, // 土塊の陰を塊の縁へ絞り、参道と堂前の裸地を四角い敷石に見せない。
    softPathSoil: true, // 道肩の土と泥を連続して混ぜ、格子ごとの色の段を残さない。
    stableSlopeGrain: true, // 山肌の向きが変わっても模様を連続させ、細い縞へ引き伸ばさない。
    subtleMudRelief: true, // 泥の窪みは踏まれた所へ絞り、裸地を同じ丸い穴で埋めない。
    groundedSlopeRocks: true, // 坂に埋まる露岩も閉じた形で描き、黒い穴や薄い破片に見せない。
    // 山道でも兵数・間隔・技の時計は保ち、足の踏み替えと槍衾の呼吸だけをずらす。
    variedMarch: true,
    variedInfantry: true,
    variedLoanArmor: true, // 六組の傷み・威・笠の色を共有し、貸し具足の同じ姿をほぐす。
    variedHeadgear: true,
    meleeGroundedFeet: true, // 突き・受け・押し合いの草鞋を、石段と山肌へ接地させる。
    livingSpearHedge: true,
    rearSpearSupport: true, // 二列目も前列の攻防へ構え、直立した柄だけの列にしない。
    reachableSpearGrip: true, // 頭越しの構えでも槍を腕の届く位置へ寄せる。
    fallPaceSpread: .35, // 同時に討たれても、膝が折れる速さを人ごとに変える。
    groundedFallImpact: true, // 討たれた瞬間ではなく、体が地を打つ時に音を出す。
    wetEarthBursts: true, // 湿った参道では、白く高い埃でなく低い土粒を散らす。
    groundedFalls: true, // 横倒しの胴の厚みを支え、落ちた槍も体に沿わせる。
    slopeContactFalls: true, // 坂へ寝かせた胴の真下に接地させ、亡骸が宙へ浮かないようにする。
    settleSideFalls: true, // 横に崩れた肩を斜面へ寝かせる。
    slopeForest: .65,
    cliffRock: .16,
    // 切岸の岩と苔も固定した座標で混ぜ、石段脇で法線ごとに裂ける模様を抑える。
    stableCliffGrain: true,
    stableRockProjection: true,
    streams: [{ pts: [[34, -34], [44, -70], [50, -108], [44, -150], [36, -180], [42, -218]], w: 2.2, depth: 0.8 }],   // 谷川（夜の川音）
    terrainTags: true,   // 急斜面・石段・細道・森で速さ・向き変え・疲れ・当たりが変わる（terrain_tags.js）
    climbTan: .9, // 参道・谷道・森道は通し、道の外の切岸を駆け上がらせない。
    paths: TEMPLE_ROADS,
    moveWay: templeWay,
    moveWayOnMountain: true,   // 11/19 持ち主（act bot 0110・0129：谷筋へ回る手（槍）24人が山道の回り道の行き先のまま (21,-88) で塀に塞がれ百秒止まる）：山道の行き先にも寺の道（石段・足場の網・門の口）を通す（三木と同じ）
    // 11/18 09:20 UTC クラウド持ち主：遠い軽い兵（qualityAbstract）は石段・堂の角・惣門の口（templeWay）を皆同じ一点で受け取り、谷筋へ回る手が
    //   一点に重なって二十秒止まった（act bot 167・252・317秒 qualityAbstract 13〜20／14〜24・散らしても0.6秒で同じ点へ戻る）。箕作と同じく持ち場の番号で一歩ずつずらす
    farSpread: 'all',
    interiorMaterial: templeHallMaterial,
    // 12/05 05:40 UTC クラウド 越前一向の持ち主：外堂の脇 (9,-42) で遠い兵が堂の箱に塞がれる★のため farDetour を試したが、
    //   act bot 0534 三本が討ち取り5・6・3（奥の院の段で討1〜2）に落ちたので入れない（外すと 0538 三本 討17・15・15）。
    height,
    tint(x, z, h, c) {
      if (inPoly(FOREST_POLY, x, z) || inPoly(FOREST2_POLY, x, z)) c.setRGB(c.r * 0.68, c.g * 0.8, c.b * 0.68);
      // 麓の足元も含め、湿った土と落ち葉を大小の斑に混ぜる。
      const soil = .5 + .5 * Math.sin(x * .31 + z * .18) * Math.cos(z * .27);
      c.setRGB(c.r * .62 + .075 + soil * .06, c.g * .65 + .055, c.b * .56 + .035);   // 10/30 vis_h：橙の一色に寄せない（落ち葉の土の写真の色を残す）
      // 山腹が一色の茶に見えないよう、六〜十メートルほどの草の濃淡と落ち葉の暗がりを重ねる（頂点色だけ。数は増えない）。
      const m1 = Math.sin(x * .63 + Math.sin(z * .21) * 1.8) * Math.sin(z * .47 - x * .29);
      const m2 = Math.sin(x * 1.07 + z * .71) * Math.sin(z * .93 - x * .38);
      const n = m1 * .65 + m2 * .35, grass = Math.max(0, n);
      c.setRGB(c.r * (1 - grass * .16 + Math.min(0, n) * .08), c.g * (1 + grass * .25 + Math.min(0, n) * .1) + grass * .025, c.b * (1 - grass * .08 + Math.min(0, n) * .08));
    },
    // 道の中央は土、道端と山腹は草・落ち葉を混ぜる。株数は増やさず分布を戻す。
    grassMix(x, z, pathDistance) {
      const edge = Math.max(0, Math.min(1, (pathDistance - 1) / 2));
      return edge * (.48 + .3 * (.5 + .5 * Math.sin(x * .18 + Math.sin(z * .11) * 2.4) * Math.cos(z * .16)));
    },
    // 出陣時の引いた視点も空ける。枝葉の透けだけに頼って近い木を残さない。
    clear: (x, z) => PEOPLE_BANDS.some((b) => Math.hypot(x - b.x, z - b.z) < 5) || PEOPLE_PATHS.some((p) => distToPolyline(x, z, p) < 3) || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 24 || distToPolyline(x, z, SANDO) < (z > -178 && z < -96 ? 8.5 : 16) ||  /* 麓から惣門までの参道は杉並木（10/28） */ distToPolyline(x, z, VALLEY_ROAD) < 12 || distToPolyline(x, z, FOREST_ROAD) < 12 || distToPolyline(x, z, OKU_ROAD) < 6 || ECHIZEN_IKKO_PLAN.kuruwa.some((k) => inPoly(k.poly, x, z)),
    roundNeedles: true,
    nearTreeFadeRadius: 7,
    templeNeedles: true, // この寺だけ、近景と遠景を低い枝のある丸い層にする。
    // 10/30 vis_h：杉が板に見えた（点付け）。杉だけ比叡山・木ノ芽峠と同じ写真の葉房へ（形と絵は共用。雑木・松の葉房はそのまま）。
    // 10/31 点付け「杉が平たい」：寝かせた房（1.3）が水平の棚板に重なり、横から平たい板に見えた。房を斜め上へ起こし幅を広げ、
    //   段ごとに円錐の量感のある樹冠にする（形・数・絵は同じ）。幹も手本の参道の杉の太さへもう一段。
    cedarBoughs: true, nearCedarBranches: true, cedarBoughPitch: 0.95, cedarBoughWidth: 1.35, farCedarPitch: 0.85,
    keepNeedleLayers: true, layeredNeedles: true, raggedNeedles: true, brokenNeedleTiers: true,
    // 地が茶の一色だった（点付け）。土の絵を金ヶ崎と同じ森の落ち葉の土の写真（Poly Haven forest_leaves_02・CC0）に。泥も同じ写真（絵の数は同じ）。
    groundPhoto: { dirt: 'kanegasaki', mudFromSoil: true },
    branchFoliage: true, // 不透明な多面体の樹冠を、隙間と枝先のある共通の葉房へ替える。
    foldedNeedleCards: true,
    unevenCrowns: true,
    closedFarCrowns: true, // 遠景の枝葉も同じ頂点を一緒に動かし、空へ裂ける面を残さない。
    plantedArrows: true, // 地面の矢は羽を見せ、鏃を斜めに埋める。
    keepPinnedArrowSize: true, // 大きさの違う兵へ刺さっても矢の実寸を保ち、戸口へ長い柄を突き出さない。
    noArrowRain: true, // 山寺の少人数の弓組は実際の一射だけ。別枠の斉射と三百六十本の残り矢を重ねない。
    naturalArrowRain: true, // 遠い矢を太い黒棒にせず、細い矢と控えめな影で見せる。
    enemyArrowWarnings: true, // 味方の斉射で参道から退かせず、敵の矢には従来どおり逃げ先を示す。
    arrowRainAreaShadow: false, // 坂を横切る大きな平面の影を外す。矢ごとの小さな影と退避案内は残す。
    arrowRainGroundCue: false, // 大きな発光の輪で山道を囲まない。影・警告・逃げ先の案内は残す。
    arrowRainPerBow: 1, // 少人数の山寺の弓組に合わせ、一射で一人から何本もの矢を増やさない。
    tabaSlopeGround: true, // 竹束の裾と後ろの支えを山肌へ合わせる。この戦だけ。
    tabaDeckGround: true, // 石段では土の坂でなく、兵と同じ踏面へ竹束の脚を据える。
    denseTabaBundles: true, // 写真の細竹を詰めた束。近くのみ詳しくし、遠くは七本の形へ戻す。
    trees: 1500,
    treeTrunkScale: 1.8, // 10/31 杉の幹が細い棒だった。手本の参道の杉の太さへ（形・数は同じ）。
    tuftTint: 0x817d5f,
    nearGrassTint: 0x817d5f, // 足元に追加する草にも同じ色を掛け、白い粒の帯にしない。
    tufts: 2400,
    // 資料との差（10/28）：山寺は杉の森に囲まれる。本数は同じまま、寺の山腹（参道の脇）へ寄せ、遠くを減らす。
    treeDensity: (x, z) => (inPoly(FOREST_POLY, x, z) || inPoly(FOREST2_POLY, x, z) ? 1.6 : Math.abs(x) < 95 && z > -175 && z < 90 ? 1.25 : 0.4),
    sugiAt: (x, z) => (Math.abs(x) < 110 && z > -180 && z < 110 ? 0.85 : 0.3),
    // 追加の林は通路の空け幅を無視して生えるため使わない。通常の千五百本で山林を残す。
    fleeOut: (x, z) => Math.abs(x) > 214 || z < -215 || z > 210,
  },

  prelude: false, // この戦の使番と下知で開戦を伝え、共通の待ちを重ねない。
  // 攻め手の参道は初めから空いている。開いた門の脇で柵倒しへ誘わない。
  fenceUseOK: (rt) => rt.flags.mode === 'defend' && !templeInMelee(rt),
  // 堂を取り合う最中に、通る仲間の前で戸を閉める案内を出さない。
  doorCloseOK: (rt) => rt.flags.mode === 'defend' || !(rt.flags.step >= 1 && rt.flags.step <= 3),
  // 11/18 16:30 UTC クラウド echizen_ikko 持ち主（K363・k365-cloud-14 の連絡「resumeSteps が無く、途中から続けるが出ない」）：
  //   段（F.step 1 惣門と外堂・2 山門と本堂・3 奥の院の山狩り）を作り直す。前の段の門は音もなく破り、取った堂は味方の物にしてから次の段へ。
  //   守る側（もしも）は段が一つなので、続ける時も初めから。
  resumeSteps: [
    [1, function (rt) {
      const F = rt.flags;
      if (F.mode !== 'attack') return;
      if (!F.ikYama) F.ikYama = { s: 5, at: rt.t, t0: rt.t, ctx: {}, done: true };
      else F.ikYama.done = true;
      rt.unmark('ikYama');
      this.assault(rt);
    }],
    [2, function (rt) { if (rt.flags.mode === 'attack') ikkoResumeTo(rt, this, 2); }],
    [3, function (rt) { if (rt.flags.mode === 'attack') ikkoResumeTo(rt, this, 3); }],
  ],
  // 続ける時の本人の置き場：山門の段は外堂の参道（山門の石段の下）、奥の院の段は本堂の前
  resumeAt(rt, step, from) {
    if (rt.flags.mode !== 'attack') return from;
    if (step === 2) return { x: 2, z: -40 };
    if (step === 3) return { x: 0, z: 14 };
    return from;
  },
  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    const P = rt.player, takeDamage = P.takeDamage, cutFloor = rt.def.cutFloor;
    P.takeDamage = function(amount, src) {
      const kind = this.u.hitKind;
      let damage = takeDamage.call(this, amount, src);
      // 共通の一太刀の最低傷が矢にも掛かるため、小さな矢傷を侍の一太刀にしない。
      // 鉄砲の部位別の傷と、接近戦の重さは従来どおり。
      if (kind === 'arrow' && src && !src.isStruct && damage > 0)
        damage = Math.min(damage, amount * rt.def.playerTaken);
      if (kind === 'gun' || kind === 'arrow')
        return damage > 0 && (rt.flags.step === 2 || rt.flags.step === 3 ||
          (rt.flags.step === 1 && this.u.hp < this.u.maxHp * .45)) ? damage * .4 : damage;   // 11/21 クラウド持ち主（K582：act bot 0514 外堂の段 237秒、深手で惣門の下に詰まった本人が外堂の守り（弓）に三十秒射られて倒れた）
      if (src && !src.isStruct && damage > 0)
        return damage * cutFloor * (rt.flags.step === 2 || rt.flags.step === 3 ? .7 : 1)   // 11/18 クラウド02：奥の院の段（3）も七割（奥の院の衆徒の床の一太刀22で倒れた）
          * (rt.flags.step === 3 && this.u.hp < this.u.maxHp * .5 ? .7 : 1)
          * ((rt.flags.step === 1 || rt.flags.step === 2) && this.u.hp < this.u.maxHp * .45 ? .6 : 1);   // 11/21 クラウド持ち主（K582：act bot 0511 山門の段 250秒、深手で退く本人が外堂の守りの薙刀に三太刀で倒れた）：外堂・山門の段も深手なら一太刀を六割
      // 11/19 持ち主：奥の院で命が半ばより下なら一太刀をさらに七割（act bot 0110 の倒れ＝二十を五度続けて受けた）
      return damage;
    };
    const W = rt.world;
    const F = rt.flags;
    rt.def.timeslip.skip =(x, z) => groundAt(W, x, z, W.heightAt(x, z) + 30) > W.heightAt(x, z) + 0.25;   // 堂の板の間・台の上は床に隠れる
    yield 1; { const skip = rt.def.timeslip.skip, def = rt.def; rt.cleanupTasks?.add(() => { if (def.timeslip.skip === skip) delete def.timeslip.skip; }); }   // 戦を出たら外す（小谷・箕作と同じ。閉じた戦が残らないように。11/17 記憶の測り）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・夏草（def.timeslip）
    // 参道の両脇の石灯籠（資料との差 10/28：山寺の参道に灯籠が無かった）。夜討ちの夜は寺が火を入れている。位置は推定。
    yield 1; {
      const spots = [];
      for (const z of [-104, -74, -58, -34, -16, 10]) for (const side of [-1, 1]) spots.push([side * 3.6, z, 0]);
      yield 1; templeToro(rt, spots);
    }
    // 麓から惣門と本堂の大屋根を見せる遠見の影（10/28）。見通しは八十メートルに抑えるので、
    // 遠い間だけ同じ向きの手前へ縮めて置き、篝火に照らされた軒と黒い屋根の形で山上の寺を示す。近づけば本物に任せる。
    {
      // 屋根は夜空より明るい月明かりの瓦の灰。真っ黒だと夜空に溶けて大屋根の形が読めなかった（10/28 点付け）。
      const roofMat = new THREE.MeshBasicMaterial({ color: 0x4a4f58, map: templeTex().tile, fog: false, side: THREE.DoubleSide });
      const ridgeMat = new THREE.MeshBasicMaterial({ color: 0x4a5260, fog: false });
      const wallMat = new THREE.MeshBasicMaterial({ color: 0x4a3020, map: templeTex().wall, fog: false });
      yield 1; const glowMat = new THREE.MeshBasicMaterial({ color: 0xffa24a, fog: false });
      // 寄棟の大屋根：軒の四隅（±1, 0, ±1）から棟（±.47, 1, 0）へ。四角錐だと壁より狭い尖った天幕に見えていた（10/28 撮り直し）。
      const roofGeo = new THREE.BufferGeometry();
      {
        // 11/01：平らな四枚の板に見えた。軒から棟へ反る（下ほど緩く上ほど急な）面と、四隅の軒先の跳ね上がりを付ける。
        const A = .47, T = [0, .14, .32, .56, .8, 1], N = 6, pos = [], uv = [], idx = [];
        for (const t of T) {
          yield 1; const hx = 1 - t * (1 - A), hz = 1 - t, y = Math.pow(t, 1.45);
          for (let side = 0; side < 4; side++) for (let i = 0; i < N; i++) {
            const q = i / N, c = Math.abs(2 * q - 1), lift = .11 * c * c * c * (1 - t) * (1 - t);
            const x = side === 0 ? -hx + 2 * hx * q : side === 1 ? hx : side === 2 ? hx - 2 * hx * q : -hx;
            const z = side === 0 ? -hz : side === 1 ? -hz + 2 * hz * q : side === 2 ? hz : hz - 2 * hz * q;
            pos.push(x, y + lift, z); uv.push(side % 2 ? z : x, t);
          }
        }
        const R = 4 * N;
        yield 1; for (let r = 0; r < T.length - 1; r++) for (let i = 0; i < R; i++) {
          const a0 = r * R + i, a1 = r * R + (i + 1) % R, b0 = a0 + R, b1 = a1 + R;
          idx.push(a0, a1, b1, a0, b1, b0);
        }
        roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        roofGeo.setIndex(idx);
      }
      // 切妻の屋根：底の幅 1・高さ 1 の三角の棟（x の向きに長い）
      yield 1; const gableGeo = new THREE.CylinderGeometry(1, 1, 1, 3, 1); gableGeo.rotateZ(Math.PI / 2); gableGeo.rotateX(-Math.PI / 2);
      gableGeo.translate(0, .5, 0); gableGeo.scale(1, 1 / 1.5, 1 / 1.732);
      const flameGeo = new THREE.ConeGeometry(.5, 1, 6, 1);
      const litMat = new THREE.MeshBasicMaterial({ color: 0x3e2a1a, fog: false });  // 篝火の照る木（明るすぎると光る縁取りに見えた。10/29 差の表）
      const stoneMat = new THREE.MeshBasicMaterial({ color: 0x4b4640, fog: false });  // 篝火に照る基壇の石
      yield 1; const seamMat = new THREE.MeshBasicMaterial({ color: 0x1c1915, fog: false });   // 石の目地・柱の陰
      const postMat = new THREE.MeshBasicMaterial({ color: 0x33221a, fog: false });   // 陰の側の柱
      const doorMat = new THREE.MeshBasicMaterial({ color: 0x2e1c10, fog: false });
      const eaveMat = new THREE.MeshBasicMaterial({ color: 0x3f2c1c, fog: false });   // 軒先は照らされた古材の色。橙の発光の縁にしない
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe6a8, fog: false });
      farGlowMats = [glowMat, coreMat]; glowMat.visible = coreMat.visible = templeNight;
      yield 1; const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const part = (g, geo, mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); };
      const fars = [], farGeos = [];
      const hillGeo = new THREE.CylinderGeometry(.24, 1, 1, 7, 1);
      const hillMat = new THREE.MeshBasicMaterial({ color: 0x0e1217, fog: false }); // 夜空より暗く、屋根の黒より明るい
      const sugiMat = new THREE.MeshBasicMaterial({ color: 0x111d17, fog: false }); // 月明かりの杉の影（土手より僅かに明るい緑の黒）
      const far = (x, z, near, build) => {
        const g = new THREE.Group(); build(g); g.visible = false; rt.scene.add(g);
        // 11/22 K564：遠見の本堂・惣門は八十ほどの小さな箱を一つずつ描き、330秒ごろ麓へ戻ると描く回数が 280 すれすれに跳ねた。
        // 形は動かないので、同じ材質の部品を一つの形へ束ねる（見た目は同じ・描く回数は材質の数だけ）。
        const byMat = new Map();
        for (const m of g.children) {
          m.updateMatrix();
          const geo = m.geometry.clone().applyMatrix4(m.matrix); geo.deleteAttribute('normal');
          if (!byMat.has(m.material)) byMat.set(m.material, []);
          byMat.get(m.material).push(geo);
        }
        g.clear();
        for (const [mat, list] of byMat) {
          const geo = mergeGeometries(list); list.forEach((q) => q.dispose());
          if (!geo) continue;
          farGeos.push(geo); g.add(new THREE.Mesh(geo, mat));
        }
        fars.push({ g, near, real: new THREE.Vector3(x, W.heightAt(x, z), z) });
      };
      // 本堂（寄棟の大屋根・灯明の戸口）。実寸より一回り大きく、遠くでも形が読めるように。
      yield 1; far(-11, 6, 98, (g) => {
        // 本堂の建つ山の黒い影。宙に浮いた堂に見せない。
        part(g, hillGeo, hillMat, 64, 26, 44, 0, -12.6, 6);
        // 惣門の上へ持ち上げた時、堂の下に夜空が抜けて宙に浮いて見えた（10/28 撮り直し）。堂の下を山の土手で埋め、石の基壇に載せる。
        // 四角い黒い板に見えた（10/29 差の表）。裾の広がる土手の形にする。
        part(g, hillGeo, hillMat, 36, 14, 26, 0, -6.9, 2);
        // 石積みの基壇（高さ一・八メートル）。堂を地に据え、宙に浮く光る箱に見せない（10/29 差の表）。
        part(g, boxGeo, stoneMat, 19.5, 1.8, 14.5, 0, -.3, 0);
        for (const y of [-.75, -.15, .45]) part(g, boxGeo, seamMat, 19.6, .07, 14.6, 0, y, 0);
        for (let i = 0; i < 9; i++) part(g, boxGeo, seamMat, .07, .55, .1, -8.6 + i * 2.15 + (i % 2) * .5, -.45 + (i % 2) * .6, -7.27);
        part(g, boxGeo, wallMat, 16, 4, 11, 0, 2.6, 0);
        // 壁を一枚の箱にせず、四周に柱を立てる（正面は照る柱、側と背は陰の柱）。
        for (const dx of [-5.05, 5.05]) part(g, boxGeo, litMat, .45, 3.8, .45, dx, 2.5, -5.8);
        for (const dz of [-5.4, -1.8, 1.8, 5.4]) for (const dx of [-8.05, 8.05]) part(g, boxGeo, postMat, .45, 3.8, .45, dx, 2.5, dz);
        part(g, boxGeo, postMat, 16.6, .35, .5, 0, 4.15, -5.75);   // 頭貫
        // 壁より二メートル張り出す深い軒と、その軒裏の暗がり（寺の大屋根の重さ）
        part(g, boxGeo, doorMat, 20, .5, 14.8, 0, 4.35, 0);
        part(g, roofGeo, roofMat, 10, 5.6, 7.4, 0, 4.6, 0);
        part(g, boxGeo, ridgeMat, 9.5, .8, 1, 0, 10.2, 0);   // 月に照る大棟
        for (const dx of [-5.1, 5.1]) part(g, boxGeo, ridgeMat, .7, 1.5, .9, dx, 10.5, 0);   // 大棟の両端の鬼板
        for (const dx of [-10, 10]) part(g, boxGeo, eaveMat, .3, .3, 14.8, dx, 4.6, 0);   // 左右の軒先も篝火に照る
        for (const dx of [-5, 0, 5]) part(g, boxGeo, glowMat, 1, 1.6, .3, dx, 1.8, -5.7);
        for (const dx of [-7.6, -2.5, 2.5, 7.6]) part(g, boxGeo, litMat, .45, 3.8, .45, dx, 2.5, -5.8);   // 篝火に照る正面の柱
        part(g, boxGeo, eaveMat, 20, .3, .3, 0, 4.6, -7.4);   // 軒先の照り
        part(g, boxGeo, litMat, 17.5, .3, 1.4, 0, 1, -6.2);   // 縁
        for (let i = 0; i < 4; i++) part(g, boxGeo, stoneMat, 6, .45, 1.1, 0, -.95 + i * .45, -9.2 + i * .55);   // 正面の石段
        for (const dx of [-3.1, 3.1]) part(g, boxGeo, seamMat, .12, 1.9, 2.4, dx, -.25, -8.4);
        // 堂の下の土手が角の立った黒い板に見えた（10/28 夜）。両肩に杉の木立の影を立て、木の茂る山に見せる。
        for (const [dx, by, h, w, dz] of [[-12.5, -3, 13, 3.4, -1], [-15.5, -5, 15, 4, 3], [-19, -7, 12, 3.6, 0], [-23, -9, 13, 4.2, 4], [12.8, -3.5, 12, 3.2, 1], [15.8, -5, 16, 4, -1], [19.5, -7.5, 13, 3.8, 3], [23.5, -9.5, 12, 4, 0]]) {
          part(g, flameGeo, sugiMat, w, h, w, dx, by + h / 2, dz);
        }
        for (const dx of [-9.5, 9.5]) {
          part(g, flameGeo, glowMat, 1, 1.8, 1, dx, 1.6, -7);
          part(g, flameGeo, coreMat, .5, 1.1, .5, dx, 1.4, -7.05);
        }
      });
      // 惣門（二本の柱と切妻の屋根・両脇の篝火）。篝火に照らされた柱・扉・軒裏の明るい木の色で、
      // 夜空の黒に屋根の形が抜けて読めるようにする（10/28 点付け「惣門が画面に無い」）。
      yield 1; far(GATE_SOMON.x, GATE_SOMON.z, 70, (g) => {
        const S = 1.05;
        // 門の建つ石段と土手の黒い影。宙に浮いた門に見せない（10/28 撮り直し：門の下が夜空だった）。
        part(g, hillGeo, hillMat, 15 * S, 7 * S, 9 * S, 0, -3.5 * S, 1.5 * S);
        part(g, boxGeo, litMat, 4.6 * S, .25 * S, 1.4 * S, 0, .12 * S, -2.6 * S);   // 篝火に照る石段の踏み面
        for (const dx of [-2.7, 2.7]) part(g, boxGeo, litMat, .6 * S, 4.4 * S, .6 * S, dx * S, 2.2 * S, 0);
        for (const dx of [-1.25, 1.25]) part(g, boxGeo, doorMat, 2.3 * S, 3.6 * S, .2 * S, dx * S, 1.8 * S, -.1 * S);
        part(g, boxGeo, litMat, 7 * S, .45 * S, .5 * S, 0, 4.1 * S, -.2 * S); // 冠木
        part(g, gableGeo, roofMat, 8.2 * S, 1.6 * S, 4.2 * S, 0, 4.5 * S, 0); // 切妻
        part(g, boxGeo, eaveMat, 8 * S, .18 * S, .25 * S, 0, 4.45 * S, -2.05 * S); // 軒先の照り
        for (const [dx, h] of [[-7.4, 8], [-9.6, 10], [7.6, 9], [9.8, 7.5]]) part(g, flameGeo, sugiMat, 2.6 * S, h * S, 2.6 * S, dx * S, (h / 2 - 1.5) * S, 1.5 * S);   // 門の両脇の杉の影
        for (const dx of [-1, 1]) {
          // 篝火：鉄の籠の柱と炎
          part(g, boxGeo, roofMat, .15 * S, 1.6 * S, .15 * S, dx * 4.6 * S, .8 * S, -3 * S);
          part(g, flameGeo, glowMat, .7 * S, 1.3 * S, .7 * S, dx * 4.6 * S, 2.1 * S, -3 * S);
          part(g, flameGeo, coreMat, .35 * S, .8 * S, .35 * S, dx * 4.6 * S, 1.95 * S, -3.05 * S);
        }
      });
      F.templeFars = fars;
      yield 1; const farNdc = new THREE.Vector3(), farUp = new THREE.Vector3();
      F.templeFar = (cam) => {
        for (const f of fars) {
          const dx = f.real.x - cam.position.x, dy = f.real.y - cam.position.y, dz = f.real.z - cam.position.z;
          const d = Math.hypot(dx, dy, dz);
          // 11/8 critic60（p10・p15・p16・p69）：昼に、大きく持ち上げた遠見の本堂が天守の楼閣に見え、着いた本物と別の建物に見えた。遠見の絵は夜だけ（昼は本物を霞越しに見せる）
          f.g.visible = templeNight && d > 78;
          if (!f.g.visible) continue;
          // 遠いほど手前（惣門は七十・本堂は百メートル弱）へ寄せ、見かけを実寸より大きく（最大二倍余り）する。
          // 実寸の見かけでは麓から豆粒になり、杉と鳥居に埋もれていた（10/28）。
          // 本堂は惣門より一回り大きく（麓では惣門の後ろに重なって一つの小屋に見えていた）。
          const k = Math.min(1, f.near / d), boost = 1 + Math.min(1, (d - 78) / 60) * (f === fars[0] ? 1.5 : 1.3);
          f.g.position.set(cam.position.x + dx * k, cam.position.y + dy * k, cam.position.z + dz * k);
          f.g.scale.setScalar(k * boost);
        }
        // 麓からは参道の真っすぐ奥で、本堂が惣門の真後ろに重なる。惣門が見える間だけ、
        // 本堂を画面の上へ持ち上げ、惣門の屋根の上に山上の大屋根が抜けて見えるようにする。
        const hall = fars[0], gate = fars[1];
        if (hall.g.visible && gate.g.visible && cam.isPerspectiveCamera) {
          cam.updateMatrixWorld();
          // 本堂の足もとを惣門の屋根の上へ。門の屋根と本堂の壁が重なって一つの小屋に見えていた（10/28 撮り直し）。
          const gy = farNdc.set(0, 6.6, 0).multiplyScalar(gate.g.scale.x).add(gate.g.position).project(cam).y - .2;
          const hy = farNdc.copy(hall.g.position).project(cam).y;
          const dGate = gate.real.distanceTo(cam.position);
          const want = Math.min(.62, gy + .22), fade = Math.min(1, Math.max(0, (dGate - 78) / 8));
          if (hy < want && fade > 0) {
            const depth = farNdc.copy(hall.g.position).applyMatrix4(cam.matrixWorldInverse).z;
            const t = Math.tan(cam.fov * Math.PI / 360) / cam.zoom;
            farUp.setFromMatrixColumn(cam.matrixWorld, 1);
            hall.g.position.addScaledVector(farUp, (want - hy) * -depth * t * fade);
          }
        }
        // 持ち上げた本堂の大屋根が画面の上で切れ、壁と灯明だけに見えていた（10/28 撮り直し）。
        // 屋根の頂が画面の上の端より下に来るよう、本堂を足もとを軸に縮める。
        if (hall.g.visible && cam.isPerspectiveCamera) {
          cam.updateMatrixWorld();
          const s = hall.g.scale.x;
          const base = farNdc.copy(hall.g.position).project(cam).y;
          const top = farNdc.set(0, 11 * s, 0).add(hall.g.position).project(cam).y;
          // 縮めすぎると惣門の陰に隠れて本堂が消えた（10/28 採点「本堂が画面に無い」）。惣門より広い大屋根の軒が左右に出る大きさは残す。
          if (top > .97 && top > base && base < .97) hall.g.scale.setScalar(s * Math.max(.8, (.97 - base) / (top - base)));
        }
      };
      yield 1; const disposeFar = rt.dispose.bind(rt);
      rt.dispose = () => { farGeos.forEach((q) => q.dispose()); stoneMat.dispose(); seamMat.dispose(); postMat.dispose(); roofGeo.dispose(); gableGeo.dispose(); flameGeo.dispose(); litMat.dispose(); doorMat.dispose(); eaveMat.dispose(); coreMat.dispose(); hillGeo.dispose(); hillMat.dispose(); boxGeo.dispose(); roofMat.dispose(); ridgeMat.dispose(); wallMat.dispose(); glowMat.dispose(); disposeFar(); };
    }
    const hudRoot = rt.hud.root;
    hudRoot.dataset.echizenIkko = '';
    // 坂を埋める白い矢の列を残さない。この戦の外れ矢だけ短時間・少数に限る。
    const pinArrow = rt.army.pinArrow, bakeArrow = rt.army.bakeArrow;
    rt.army.pinArrow = function(a, life, parent, support = null) {
      if (!parent && !support) {
        let count = 0;
        for (const other of this.arrows) if (other.groundPinned && other.life > 0) count++;
        if (count >= 24) { a.life = 0; return false; }
        life = Math.min(life, 12);
      }
      return pinArrow.call(this, a, life, parent, support);
    };
    rt.army.bakeArrow = function(a) { if (!a.groundPinned) bakeArrow.call(this, a); };
    // 横長の携帯では、矢の警告を右の任務札と中央の照準から離す。
    yield 1; const rainLayout = document.createElement('style');
    rainLayout.textContent = `
      /* 人数の欄だけでは残数の棒が隠れたまま。大滝寺でも両軍の棒を一本につなぐ。 */
      html:root body #hud#hud#hud[data-echizen-ikko].battle-order #h-prog#h-prog #armybar#armybar .gauge.one {
        display:block !important; grid-column:1 / -1; width:100%;
      }
      /* 構える釦は右下へ固定し、右上の任務と中央の敵を隠さない。 */
      @media (max-height:500px) {
        html.touch body #hud[data-echizen-ikko] #wait-guard {
          left:auto !important; right:calc(16px + env(safe-area-inset-right, 0px)) !important;
          top:auto !important; bottom:calc(24px + env(safe-area-inset-bottom, 0px)) !important;
        }
        /* 構えの説明を二枚重ねず、任務は上の欄に残す。 */
        html body #hud[data-echizen-ikko].wait-guard-active #objectives:not(.expand) .battle-action {
          display:none !important;
        }
        html.touch body #hud[data-echizen-ikko].wait-guard-active #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
          left:auto !important; right:calc(88px + env(safe-area-inset-right, 0px)) !important;
          top:calc(16px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important;
          transform:none !important;
        }
        /* 手・盾・本文を枠内で分け、長い物陰の説明が右端から切れないようにする。 */
        html body #hud[data-echizen-ikko] button.cover-guide.hold-cover {
          width:220px; max-width:calc(100vw - 48px); }
        html body #hud[data-echizen-ikko] button.cover-guide.hold-cover span {
          flex:1 1 0; min-width:0; width:auto; white-space:pre-line;
          overflow-wrap:anywhere; }
      }
      /* 出陣前は説明だけを読み、背後の任務や行き先の印を重ねない。 */
      html body #hud[data-echizen-ikko]:has(#intro:not([hidden]))
        :is(#h-prog,#goal-sign,#mission-goal,#mission-flag-frame,#mission-target-lines) {
        display:none !important; }
      /* 出陣の釦は固定し、下知と勝つ条件は最後まで送って読める。 */
      html body #hud[data-echizen-ikko] #intro > .card.card {
        display:flex; flex-direction:column; gap:8px; }
      #hud[data-echizen-ikko] #intro .intro-reading {
        flex:1 1 auto; min-height:0; overflow-y:auto; touch-action:pan-y;
        pointer-events:auto; overscroll-behavior:contain;
        scroll-padding-bottom:16px; padding-bottom:16px; }
      #hud[data-echizen-ikko] #intro-go { flex-shrink:0; }
      @media (orientation:landscape) and (max-height:500px) {
        html body #hud[data-echizen-ikko] #intro > .card.card {
          width:min(600px, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
          height:calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
          max-height:calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important; }
      }
      @media (min-height:501px) {
        html body #hud[data-echizen-ikko] #intro > .card.card { height:min(600px, 72dvh); }
      }
      /* 作業札は任務欄の先頭に収める。古い下端指定で欄外へ押し出さない。 */
      html body #hud[data-echizen-ikko].working #battle-notices #prompt.work-action:not([hidden]) {
        position:relative !important; inset:auto !important; }
      #hud[data-echizen-ikko] #prompt button[data-work] {
        min-width:0; width:100%; max-width:100%; }
      #hud[data-echizen-ikko] #prompt button[data-work] span {
        min-width:0; white-space:normal; word-break:normal; overflow-wrap:anywhere; }
      /* 開戦の旗を囲む線は残し、大きな二重枠とひし形で兵を隠さない。 */
      #hud[data-echizen-ikko] #battle-opening .opening-flag-frame {
        border-width:3px; box-shadow:0 0 0 2px #14120f; }
      #hud[data-echizen-ikko] #battle-opening .opening-flag-frame::before {
        font-size:32px; }
      /* 普段の下知は短い帯。大きな字では折り返し、詳しい任務は札を開いて読む。 */
      html body #hud[data-echizen-ikko] #battle-notices:not(.choosing) #objectives:not(.expand) {
        min-height:44px; height:auto !important;
        max-width:100% !important; padding:4px 8px !important; }
      html body #hud[data-echizen-ikko] #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur :is(small,.opb) {
        display:none !important; }
      /* この戦の札だけを同じ欄へ収め、長い下知も縦に折り返す。 */
      html body #hud[data-echizen-ikko] #battle-notices:not(.choosing) #objectives:not(.expand),
      html body #hud[data-echizen-ikko] #battle-notices #battle-message,
      html body #hud[data-echizen-ikko] #battle-notices :is(#banner,#subtitle,#tutorial,.battle-notice) {
        position:relative !important; inset:auto !important; transform:none !important;
        width:100% !important; min-width:0 !important; max-width:100% !important;
        height:auto !important; max-height:none !important; margin:0 !important;
        box-sizing:border-box; flex:0 0 auto; white-space:normal !important;
        overflow-wrap:anywhere; overflow:visible !important; }
      /* 道案内・接近戦に替わっても本文を一文字幅へ縮めず、距離を別の行で読む。 */
      html body #hud[data-echizen-ikko] #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur,
      html body #hud[data-echizen-ikko] #battle-notices:not(.choosing) #objectives:not(.expand) li.cur :is(.obj-text,.obj-now) {
        display:block !important; position:static !important; width:auto !important;
        min-width:0 !important; max-width:100% !important; height:auto !important;
        max-height:none !important; overflow:visible !important;
        -webkit-line-clamp:unset !important; line-clamp:unset !important;
        white-space:normal !important; overflow-wrap:anywhere !important;
        word-break:normal !important; line-height:1.4 !important; }
      html body #hud[data-echizen-ikko] #battle-notices #objectives:not(.expand) li.cur small {
        position:static !important; width:auto !important; max-width:100%;
        white-space:normal !important; overflow-wrap:anywhere; }
      /* 突き・構えの手ほどきと、堂を押さえる任務を一枚の札で読む。 */
      html body #hud[data-echizen-ikko] #battle-notices #objectives.keep-combat-task:not(.expand) #obj-list {
        display:block !important; }
      html body #hud[data-echizen-ikko] #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand):has(.battle-action:not([hidden])) #obj-list,
      html body #hud[data-echizen-ikko] #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand):has(.battle-action:not([hidden])) #obj-list li.cur .obj-text {
        display:block !important; }
      /* 見回す手ほどきで欄全体が隠れても、今の下知だけは残す。 */
      html body #hud[data-echizen-ikko]:is(.touch-turn-coach,.dodge-turn-coach,.wait-guard-active,.dodge-active) #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand):not([hidden]):not(.notice-muted) {
        display:block !important; visibility:visible !important; pointer-events:auto; }
      html body #hud[data-echizen-ikko] #battle-notices #objectives.keep-combat-task:not(.expand) li.cur small:not(.goal-place) {
        display:block !important; font-size:max(12px, calc(13px * var(--text-scale, 1)));
        line-height:1.5; }
      html body #hud[data-echizen-ikko] #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) #obj-list li.cur > small:not(.goal-place):not(.obj-cue) {
        display:block !important; }
      html body #hud[data-echizen-ikko] #battle-notices #banner .brush {
        display:block; font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
        line-height:1.5; white-space:normal !important; overflow-wrap:anywhere; }
      /* 後退の操作を本文の途中へ割り込ませず、退き陣の理由も携帯で残す。 */
      html body #hud[data-echizen-ikko].single-guide #battle-notices:not(.choosing) #objectives.keep-combat-task.travel-retreat:not(.expand) #obj-list li.cur .obj-now {
        white-space:pre-line !important; }
      html body #hud[data-echizen-ikko].single-guide #battle-notices:not(.choosing) #objectives.keep-combat-task.travel-retreat:not(.expand) #obj-list li.cur .retreat-caption {
        display:block !important; margin-top:4px;
        font-size:max(13px, calc(13px * var(--text-scale, 1))) !important;
        line-height:1.5 !important; white-space:normal !important; }
      html body #hud[data-echizen-ikko] #battle-notices #objectives .retreat-gesture {
        width:32px; height:32px; }
      html body #hud[data-echizen-ikko][data-temple-retreat] #battle-notices #banner small {
        display:block !important; line-height:1.5; }
      @media (min-height:501px) {
        /* 共通の「任務あり」の右寄せより優先し、地図と下知を離す。 */
        html body #hud[data-echizen-ikko] #battle-notices:not(.choosing),
        html body #hud[data-echizen-ikko].mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
          left:calc(16px + env(safe-area-inset-left, 0px)) !important; right:auto !important;
          top:calc(104px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important;
          width:min(320px, 30vw) !important; display:flex; flex-direction:column; gap:8px;
          max-height:calc(100% - 260px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
          overflow-y:auto; }
      }
      @media (max-height:500px) {
        #rain-mark.temple-rain { left:calc(16px + env(safe-area-inset-left, 0px)) !important;
          top:calc(64px + env(safe-area-inset-top, 0px)) !important; transform:none !important;
          max-width:calc(40vw - 24px); padding:6px 8px !important;
          font-size:14px !important; letter-spacing:0 !important; }
        html body #hud[data-echizen-ikko] #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
          left:auto !important; right:calc(88px + env(safe-area-inset-right, 0px)) !important;
          top:calc(16px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important;
          width:min(300px, 36vw) !important; display:flex; flex-direction:column; gap:8px;
          max-height:min(40dvh, calc(100dvh - 160px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))) !important;
          pointer-events:auto; }
      }`;
    yield 1; document.head.appendChild(rainLayout);
    const dispose = rt.dispose.bind(rt);
    rt.dispose = () => {
      rainLayout.remove(); delete hudRoot.dataset.echizenIkko; delete hudRoot.dataset.templeRetreat; dispose();
    };
    const arrowRain = rt.army.hooks.onArrowRain;
    rt.army.hooks.onArrowRain = (volley, under) => {
      if (volley.team === rt.player.u.team) return;
      arrowRain(volley, under);
      // この戦は落下範囲の輪を描かない。出していない輪や矢印へ誘わない。
      for (const notice of rt.hud.notices.queue) {
        if (notice.text === '矢が来る！ 輪の外へ') notice.text = '矢が来る！ その場を離れよ';
      }
      const mark = document.getElementById('rain-mark');
      if (under && mark && !mark.hidden) { mark.classList.add('temple-rain'); mark.textContent = '▲ 矢が降る　その場を離れよ'; }
    };
    // 地面の tint は草・土の配分用。描く土の色はこの戦の材質へ直接掛ける。
    // K1756-70（文句表 大滝寺：奥の院の境内が真っ白で駐車場のよう）：上の 0xc5b294 は夜の場で石敷きのように白く返った。踏み固めた土の色へ落とす。?k1756b1=0 で前。
    yield 1; if (W.terrain) W.terrain.material.color.setHex(/[?&]k1756b1=0(&|$)/.test(globalThis.location?.search || '') ? 0xc5b294 : 0x998463);
    // 視点を追う標高零の山並みは、山寺の足元より低く入り裏面をさらす。
    // 寺を囲む尾根は本物の地形と遠景の地面で描く。
    W.mountains.visible = false;
    templeFarRidges(W);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    templeSky(W, rt.camera);
    const beforeTerrain = rt.scene.onBeforeRender;
    const tabaCameraEye = new THREE.Vector3(), tabaCameraStart = new THREE.Vector3();
    const tabaCameraLook = new THREE.Vector3(), tabaCameraDirection = new THREE.Vector3();
    yield 1; const tabaCameraTilt = new THREE.Vector3(), tabaCameraSwing = new THREE.Vector3();
    // 後ろが堂で塞がった時に回り込む向き（近い角度から順に。毎コマ同じ順で選び、揺れを抑える）
    const TEMPLE_SWING = [.5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.6, -2.6, Math.PI];
    const templeFallbackSwing = [0, ...TEMPLE_SWING];
    // 描く前の補正は、戦の更新が置いた視点に一度だけ掛ける。更新が止まったまま描画だけが続くと
    // （一時停止・撮影の道具）、前のコマの補正の上に毎コマ重ねて、視点が地の下へ沈み夜空だけを映した（10/29 採点）。
    const camIn = { p: new THREE.Vector3(), q: new THREE.Quaternion(), ok: false };
    yield 1; const camOut = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    rt.scene.onBeforeRender = function (renderer, scene, camera, target) {
      const playing = camera.isPerspectiveCamera && !rt.game?.photo;
      if (playing) {
        if (camIn.ok && camera.position.distanceToSquared(camOut.p) < 1e-10 && Math.abs(camera.quaternion.dot(camOut.q)) > 1 - 1e-9) {
          camera.position.copy(camIn.p); camera.quaternion.copy(camIn.q); camera.updateMatrixWorld();
        }
        camIn.p.copy(camera.position); camIn.q.copy(camera.quaternion); camIn.ok = true;
      }
      const playerPos = rt.player.u.pos;
      templeSolid.value = playing && nakaRoomAt(playerPos.x, playerPos.z, playerPos.y) ? 1 : 0;
      if (playing) {
        tabaCameraStart.copy(camera.position);
        tabaCameraEye.copy(rt.player.u.pos); tabaCameraEye.y += 1.45;
        // 見ていた点を先に保つ。位置だけを補正すると、坂や竹束の上から
        // 同じ角度で空を見続け、本人と参道が画面の下へ消えてしまう。
        camera.getWorldDirection(tabaCameraDirection);
        const depth = Math.max(2, tabaCameraLook.copy(tabaCameraEye).sub(camera.position).dot(tabaCameraDirection) + 3);
        tabaCameraLook.copy(camera.position).addScaledVector(tabaCameraDirection, depth);
        // 麓から惣門への急な参道では、目線を坂の上へ少し上げる。下を向いたままだと
        // 鳥居の先の石段・惣門・山腹の堂が画面の上へ外れていた（10/28）。本人は画面の下寄りに残る。
        const P = rt.player.u.pos;
        // 11/18 クラウド持ち主：惣門を抜けた後の山門への石段（200秒）も、下を向いたままだと画面が石段だけで山門が上へ外れた。同じく目線を上げる。
        if (F.mode === 'attack' && (P.z < GATE_SOMON.z - 8 || (P.z > GATE_SOMON.z + 6 && P.z < GATE_SANMON.z - 8)) && !nakaRoomAt(P.x, P.z, P.y)) {
          const rise = W.heightAt(P.x, P.z + 30) - P.y;
          // 山門の石段は少し強く上げる（0.9m では石段しか映らず、強すぎると本人が画面の下へ外れる）。
          F.slopeLift = Math.min(P.z > GATE_SOMON.z ? 1.25 : .9, Math.max(0, rise) * (P.z > GATE_SOMON.z ? .14 : .09));
        } else F.slopeLift = 0;
      }
      // 惣門までの登りでは、肩越しの視点を目の高さへ下げる。上から本人の頭を見下ろすと、
      // 山腹の惣門と本堂の屋根が画面の上へ外れていた（10/28）。後の補正が本人の目線へ向け直す。
      if (playing) {
        const P = rt.player.u.pos;
        // 山門の石段でも同じく目の高さへ下げる（上から見下ろすと石段だけで山門が映らない・11/18）。
        const k = P.z > GATE_SOMON.z + 6 && P.z < GATE_SANMON.z - 8 ? Math.max(0, Math.min(1, (P.z - GATE_SOMON.z - 6) / 8))
          : Math.max(0, Math.min(1, (GATE_SOMON.z - 6 - P.z) / 10));
        if (k > 0 && !nakaRoomAt(P.x, P.z, P.y)) {
          const low = Math.max(tabaCameraEye.y - .1, drawGroundAt(W, camera.position.x, camera.position.z) + .9);
          if (low < camera.position.y) { camera.position.y += (low - camera.position.y) * k * .85; camera.updateMatrixWorld(); }
        }
      }
      // 直接切り替えた視点も、堂の屋根や竹束の向こうから本人を映さない。
      // いつもの肩越し視点と同じ体積判定を使い、堂と兵は動かさない。
      if (playing) {
        const hit = W.cameraBlockFraction?.(tabaCameraEye, camera.position) ?? null;
        if (hit !== null) {
          const length = tabaCameraEye.distanceTo(camera.position);
          // 11/17 クラウド持ち主：堂の壁際（講堂・番所・僧坊）で後ろが塞がると、視点が本人の頭まで縮み
          // 本人が消えて壁の中だけが映った（200秒・検品の写真）。縮む時は同じ距離のまま横へ回り込む。
          // 一番遠くまで見通せる向きを選び、3m 見通せたらそこで止める（前から本人を映す向きまで試す）。
          let swung = false;
          if (hit * length < 2) {
            const dx = camera.position.x - tabaCameraEye.x, dz = camera.position.z - tabaCameraEye.z;
            const dy = Math.max(.6, camera.position.y - tabaCameraEye.y), r = Math.max(3.6, Math.hypot(dx, dz)), a0 = Math.atan2(dx, dz);
            let best = hit * length;
            for (const off of TEMPLE_SWING) {
              const a = a0 + off;
              tabaCameraSwing.set(tabaCameraEye.x + Math.sin(a) * r, tabaCameraEye.y + dy, tabaCameraEye.z + Math.cos(a) * r);
              const len = tabaCameraEye.distanceTo(tabaCameraSwing);
              let f = W.cameraBlockFraction(tabaCameraEye, tabaCameraSwing) ?? 1;
              if (f < 1) f = Math.max(0, f - .3 / len);
              // 地面の下へ入る手前で止める
              for (let s = 4; s >= 1; s--) {
                const t = f * s / 4, x = tabaCameraEye.x + (tabaCameraSwing.x - tabaCameraEye.x) * t, z = tabaCameraEye.z + (tabaCameraSwing.z - tabaCameraEye.z) * t;
                if (tabaCameraEye.y + dy * t < drawGroundAt(W, x, z) + .65) f = t * .75;
              }
              if (f * len <= best + .4) continue;
              best = f * len; tabaCameraLook.lerpVectors(tabaCameraEye, tabaCameraSwing, f); swung = true;
              if (best >= 3) break;
            }
            if (swung) camera.position.copy(tabaCameraLook);
          }
          if (!swung) camera.position.lerpVectors(tabaCameraEye, camera.position, Math.max(0, hit - .2 / Math.max(.01, length)));
          camera.updateMatrixWorld();
        }
      }
      // 軒を避けて手前へ寄せると、別の段の土へ戻ることがある。
      // 向きを戻した後の画面の四隅も測り直す。動かなければ二回で終え、最大三回まで。
      for (let pass = 0; pass < (playing ? 3 : 1); pass++) {
        const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
        if (playing) templeSlopeCamera(W, tabaCameraEye, camera);
        templeCameraGround(W, camera);
        if (playing && templeTabaCameraClear(F.tabas, camera)) {
          templeCameraGround(W, camera);
          camera.updateMatrixWorld();
        }
        if (playing) {
          const P = rt.player.u.pos, room = nakaRoomAt(P.x, P.z, P.y);
          if (room) templeRoomCamera(room, camera, P);
          else {
            // 地面や竹束を避けて持ち上げた後も、画面の四隅を軒へ入れない。
            const half = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
            const pad = Math.hypot(half * camera.aspect, half, camera.near) + .08;
            const hit = W.templeCameraFraction(tabaCameraEye, camera.position, pad);
            if (hit !== null) {
              const length = tabaCameraEye.distanceTo(camera.position);
              camera.position.lerpVectors(tabaCameraEye, camera.position, Math.max(0, hit - .2 / Math.max(.01, length)));
              camera.updateMatrixWorld();
            }
            W.templeCameraClear(camera, tabaCameraEye);
          }
          // 坂・竹束・門柱を避けた先にも兵がいる。直接切り替えた視点も
          // 普段の肩越し視点と同じ判定で体の外へ戻す。
          avoidCameraBodies(rt.army.units, rt.player.u, tabaCameraEye, camera.position);
          // 兵を避けた先で竹束へ戻る場合も、画面の手前の幅を含めて調べ直す。
          // 初めの中心線だけでは、横長の画面の端へ竹と控えが大写しに残る。
          const half = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
          const pad = Math.hypot(half * camera.aspect, half, camera.near) + .08;
          const hit = templeTabaCameraFraction(F.tabas, tabaCameraEye, camera.position, pad);
          if (hit !== null && hit > 0) {
            const length = tabaCameraEye.distanceTo(camera.position);
            camera.position.lerpVectors(tabaCameraEye, camera.position, Math.max(0, hit - .2 / Math.max(.01, length)));
          }
          // 本人の目線も束の余白に入る時は、零距離へ縮めず束の上へ抜く。
          templeTabaCameraClear(F.tabas, camera);
          // 兵や束を避けた最後の位置も堂の壁・格子で確かめる。
          // ここを省くと、先に壁を避けても兵の押し出しで壁の裏へ戻る。
          if (room) templeRoomCamera(room, camera, P);
          else {
            const wallHit = W.templeCameraFraction(tabaCameraEye, camera.position, pad);
            if (wallHit !== null && wallHit > 0) {
              const length = tabaCameraEye.distanceTo(camera.position);
              camera.position.lerpVectors(tabaCameraEye, camera.position, Math.max(0, wallHit - .2 / Math.max(.01, length)));
            }
            W.templeCameraClear(camera, tabaCameraEye);
          }
        }
        if (playing) {
          if (camera.position.distanceToSquared(tabaCameraStart) > .000001) {
            // 遮りを避けた近い視点では、まず本人を中央に戻す。
            // 二歩先まで延ばすと、急坂や屋根だけを映して本人が下端へ消える。
            tabaCameraLook.copy(tabaCameraEye);
          }
          // 外壁を避けた後、二歩先の注視点だけが堂内に残ると壁の拡大になる。
          // 本人までの見通しを保ち、壁の向こうへ目線を延ばさない。
          if (W.templeCameraFraction(tabaCameraEye, tabaCameraLook) !== null) {
            tabaCameraLook.copy(tabaCameraEye);
          }
          // 戸口で目線まで寄った時は、同じ一点を向く計算にしない。
          if (Math.hypot(camera.position.x - tabaCameraLook.x, camera.position.z - tabaCameraLook.z) < .65) {
            // 戸口で目線の真上へ寄せられても、床を真下に見下ろさない。
            const length = Math.hypot(tabaCameraDirection.x, tabaCameraDirection.z);
            const yaw = rt.player.yaw;
            tabaCameraLook.set(camera.position.x + (length > .01 ? tabaCameraDirection.x / length : Math.sin(yaw)) * 2,
              camera.position.y, camera.position.z + (length > .01 ? tabaCameraDirection.z / length : Math.cos(yaw)) * 2);
            // 壁へ寄せられた直後に元の向きを戻すと、再び壁だけを映す。
            // 堂内では室内の中央へ、外では本人の側へ向き直る。
            const room = nakaRoomAt(playerPos.x, playerPos.z, playerPos.y);
            if (room) {
              const dx = tabaCameraLook.x - room.I.x, dz = tabaCameraLook.z - room.I.z;
              const lx = dx * room.I.c - dz * room.I.s, lz = dx * room.I.s + dz * room.I.c;
              if (Math.abs(lx) > room.lv.w / 2 - .4 || Math.abs(lz) > room.lv.d / 2 - .4)
                tabaCameraLook.set(room.I.x, camera.position.y, room.I.z);
            } else if (W.templeCameraFraction(camera.position, tabaCameraLook) !== null) {
              tabaCameraLook.set(camera.position.x + tabaCameraEye.x - tabaCameraLook.x,
                camera.position.y, camera.position.z + tabaCameraEye.z - tabaCameraLook.z);
            }
          }
          // 坂と矢除けの補正後も木や柱を垂直に映す。
          camera.up.set(0, 1, 0);
          camera.lookAt(tabaCameraTilt.copy(tabaCameraLook).setY(tabaCameraLook.y + (F.slopeLift || 0)));
          camera.updateMatrixWorld();
        }
        if (pass > 0 && Math.abs(camera.position.x - cx) + Math.abs(camera.position.y - cy) +
            Math.abs(camera.position.z - cz) < .00001) break;
      }
      // 11/18 クラウド持ち主（iMac 検品①）：段1の雨の森の横斜面（14〜16秒・(-15,-175)）で、
      // 坂と低い視点の補正が重なり視点が本人から1.4m まで詰まり、体が画面の外へ消えて足もとの輪だけが映った。
      // 全部の補正の後も2.4m より近い時は、少し高い3.6m の所を後ろから横へ順に試し、地面・堂・竹束に当たらない所へ置く。
      if (playing && !nakaRoomAt(playerPos.x, playerPos.z, playerPos.y) &&
        Math.hypot(camera.position.x - tabaCameraEye.x, camera.position.z - tabaCameraEye.z) < 2.4) {
        let dx = tabaCameraStart.x - tabaCameraEye.x, dz = tabaCameraStart.z - tabaCameraEye.z;
        if (Math.hypot(dx, dz) < .3) { dx = -Math.sin(rt.player.yaw); dz = -Math.cos(rt.player.yaw); }
        const a0 = Math.atan2(dx, dz);
        for (const off of templeFallbackSwing) {
          const a = a0 + off;
          tabaCameraSwing.set(tabaCameraEye.x + Math.sin(a) * 3.6, tabaCameraEye.y + 1.1, tabaCameraEye.z + Math.cos(a) * 3.6);
          let clear = true;
          for (let s = 1; s <= 8 && clear; s++) {
            const t = s / 8;
            if (tabaCameraEye.y + 1.1 * t < drawGroundAt(W, tabaCameraEye.x + Math.sin(a) * 3.6 * t, tabaCameraEye.z + Math.cos(a) * 3.6 * t) + .45) clear = false;
          }
          if (!clear || W.cameraBlockFraction?.(tabaCameraEye, tabaCameraSwing) != null ||
            templeTabaCameraFraction(F.tabas, tabaCameraEye, tabaCameraSwing) !== null) continue;
          camera.position.copy(tabaCameraSwing);
          camera.up.set(0, 1, 0);
          camera.lookAt(tabaCameraTilt.copy(tabaCameraEye).setY(tabaCameraEye.y + (F.slopeLift || 0)));
          camera.updateMatrixWorld();
          break;
        }
      }
      if (playing) { camOut.p.copy(camera.position); camOut.q.copy(camera.quaternion); }
      beforeTerrain.call(this, renderer, scene, camera, target);
    };
    F.tabaUseOptions = { allowPush: false, team: 0 };
    // 夏の夜の星を雪の粒に見せない。この戦の空だけを控えめにする。
    yield 1; if (W.stars) {
      W.stars.geometry.setDrawRange(0, 240);
      W.stars.material.size = .65; W.stars.material.opacity = .25;
    }
    // 引いた出陣の視点も空ける。遠景の木も含め、この戦の始点だけを整える。
    const start = this.spawn;
    W.clearTreesAround(start.x, start.z, 38);
    templeNightTrees(rt);
    templeSlopeRocks(rt);
    F.step = 0; F.ek = 0; F.ak = 0;
    F.rescued = true; rt.firstBattle = false; rt.firstFights = false;
    F.fow = true;
    F.mode = mode();
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.quiet = F.mode === 'attack';
    // 届いた声だけを四秒おきに並べる。使番への受け渡しは元の say に任せる。
    yield 1; const say = rt.say.bind(rt), speech = new Map();
    F.speechAt = rt.t; F.speechEpoch = 0;
    rt.say = (who, text, seconds = 4) => {
      text = text.replace(/影から出よ/g, '矢が落ちる所を離れよ');
      const key = who === '使番' && text.startsWith('殿の下知にござる。') ? '下知の使番' : who + '：' + text;
      if (rt.t < (speech.get(key) ?? -Infinity) + 8) return;
      const slot = Math.max(rt.t, F.speechAt);
      // 今の戦況を優先する。声を長く積んで、昔の下知を流さない。
      if (slot - rt.t > 8) return;
      speech.set(key, slot);
      const epoch = F.speechEpoch;
      F.speechAt = slot + 4;
      if (slot <= rt.t) say(who, text, Math.min(seconds, 4));
      else {
        const delivered = rt._deliveredNotice;
        rt.after(slot - rt.t, () => {
          if (rt.over || !rt.player.u.alive || epoch !== F.speechEpoch) return;
          const before = rt._deliveredNotice;
          rt._deliveredNotice = delivered;
          try { say(who, text, Math.min(seconds, 4)); }
          finally { rt._deliveredNotice = before; }
        });
      }
    };
    // 矢の言い換え三種を一つの知らせにまとめる。
    rt.army.hooks.onArrowAtPlayer = () => {
      if (F.arrowTold || rt.t < 10) return;
      F.arrowTold = true;
      rt.say('足軽', '矢が来るぞ。竹束の陰へ入れ', 4);
    };
    // 旗の材質はこの戦の味方だけ写し、同じ材質を使い回す。
    yield 1; F.moonFlagMats = new Map();
    F.lightFlag = (flag, kind) => {
      if (!flag || flag.userData.templeMoon) return;
      flag.userData.templeMoon = true;
      const base = kind === 'takigawa' ? flagMaterial(kind) : flag.material;
      let mat = F.moonFlagMats.get(base);
      if (!mat) {
        mat = base.clone();
        mat.onBeforeCompile = (shader) => {
          base.onBeforeCompile(shader);
          shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
            #ifdef USE_MAP
              float edge = 1.0 - smoothstep(0.0, 0.055, min(min(vMapUv.x, 1.0 - vMapUv.x), min(vMapUv.y, 1.0 - vMapUv.y)));
              outgoingLight += vec3(0.03, 0.04, 0.05) * edge;
            #endif
            #include <opaque_fragment>`);
        };
        mat.customProgramCacheKey = () => 'templeMoonFlag';
        F.moonFlagMats.set(base, mat);
      }
      flag.material = mat;
    };
    // この山だけ補光を削っていた処理を外し、月の散乱光を屋根の裏にも回す。
    // 夜討ちの味方は旗で合図する。敵の警鐘は残す。
    const onSignal = rt.army.hooks.onSignal;
    rt.army.hooks.onSignal = (g, kind, at) => {
      if (F.mode === 'attack' && g.team === rt.player.u.team) return false;
      return onSignal?.(g, kind, at);
    };
    rt.__fireZones = {};
    yield 1; flReset();

    yield 1; const C = F.C = yield* buildCastlePlanK(rt, ECHIZEN_IKKO_PLAN, { baseHeight: baseTerrain, edgeW: 3, skipWalls: ['gezan', 'hondo', 'oku'] });
    yield 1; const templeTeam = F.mode === 'defend' ? 0 : 1;
    const rimBatch = makeKitBatch();
    yield 1; for (const r of TEMPLE_RIMS) yield* wallLineK(rt, r.pts, { team: templeTeam, hp: 160, segLen: 8, name: '寺の守りの柵', mesh: templeFence, meshOpt: { h: 1.8, mound: false, noBrace: true, batch: rimBatch } });
    // 幅4.8の木戸の内側へ柵を張り出させない。門を破った後も口が狭まり、列が詰まっていた。
    // 谷道・森の別手の口は残す。
    yield 1; for (const [z, mouth, end] of [[-86, 2.4, 12], [-6, 2.4, 3.4]]) for (const side of [-1, 1])
      yield* wallLineK(rt, [[side * mouth, z], [side * end, z]], { team: templeTeam, hp: 160, name: '木の柵', mesh: templeFence, meshOpt: { h: 1.8, mound: false, noBrace: true, batch: rimBatch } });
    // 山門脇の留め石は坂に沿う短い段。両面と端を積み、薄い板の裏を見せない。
    if (!retainingGeo) {
      retainingGeo = new THREE.BoxGeometry(1, 1, 1);
      retainingMat = new THREE.MeshLambertMaterial({ color: 0x625e51, map: stoneTex() });
    }
    // 留め石の内側へ裏込めを置く。短い区画の石同士に空洞を残さない。
    yield 1; const fill = new THREE.InstancedMesh(retainingGeo, retainingMat, 16);
    const block = new THREE.Object3D(); let fillI = 0;
    for (const x of [-4.4, 4.4]) for (let z = -11; z < -3; z++) {
      const pts = [[x - .4, z], [x + .4, z], [x + .4, z + 1], [x - .4, z + 1], [x - .4, z]];
      const topY = Math.max(...pts.map(([px, pz]) => W.heightAt(px, pz))) + .35;
      const bottom = Math.min(...pts.map(([px, pz]) => W.heightAt(px, pz))) - .4;
      block.position.set(x, (topY - .08 + bottom) / 2, z + .5);
      block.scale.set(.7, topY - .08 - bottom, 1.02);
      block.updateMatrix(); fill.setMatrixAt(fillI++, block.matrix);
      ishigaki(W, pts, { topY, minH: .8, maxH: 1.3, lean: .1, big: .6, out: -1, noKit: true, batch: rimBatch });
    }
    fill.castShadow = fill.receiveShadow = true; yield 1; rt.scene.add(fill);
    yield 1; yield* finalizeKitBatchK(rt, rimBatch);
    // 入れる堂は共通の床・戸口・和の部屋（0_naibu）を使う。板葺きは推定。
    yield 1; const cameraHalls = [];
    // 入れない倉と鐘楼も、実物の箱を支度中に一度だけ測る。
    // 焼失の知らせだけで壁を透過せず、実際に残っている形の外へ目線を戻す。
    const cameraProp = (mesh, clearance = .65) => {
      mesh.updateWorldMatrix(true, true);
      const bounds = new THREE.Box3().setFromObject(mesh);
      cameraHalls.push({ I: null, struct: { alive: true, mesh }, wallClearance: clearance,
        x0: bounds.min.x - .08, x1: bounds.max.x + .08,
        z0: bounds.min.z - .08, z1: bounds.max.z + .08,
        y0: bounds.min.y - .08, y1: bounds.max.y + .08 });
    };
    W.templeHalls = [];
    W.templeCameraFraction = (from, to, pad) => templeCameraFraction(cameraHalls, from, to, pad);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    W.templeCameraClear = (camera, eye) => templeCameraClear(cameraHalls, camera, eye);
    W.cameraBlockFraction = (from, to) => {
      const hall = templeCameraFraction(cameraHalls, from, to);
      const taba = templeTabaCameraFraction(F.tabas, from, to);
      return hall === null ? taba : taba === null ? hall : Math.min(hall, taba);
    };
    const hall = (x, z, w, d, name, kind = 'chudo', hp = 150) => {
      // 床の上げ幅を引く。外の屋根より室内の天井が高いと、視点が梁へ入り込む。
      const b = goten(rt, x, z, { w, d, name, kind, profile: 'echizen_ikko', tile: false, templeBoardRoof: true, naka: true, templePaper: true, interiorH: 2.35, door: -1, doorX: 0, doorFire: false, team: templeTeam, hp });
      // 視点は壁と天井の内へ収める。戸口から見る屋根も距離で切り抜かない。
      b.mesh.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(templeHallMaterial) : templeHallMaterial(mesh.material);
      });
      // 戸口の宙に炎だけを浮かせず、道端の支柱付き提灯で入口を照らす。
      for (const side of [-1, 1]) templeLantern(rt, x + side * 1.8, z - d / 2 - 1.5);
      b.naka.levels[0].cameraClearance = .8;
      b.naka.projectileCeiling = true; // 堂の板天井で矢玉を止める。戸口と窓の射線は残す。
      b.naka.templePaper = true;
      b.naka.lampGlowScale = .24; // 灯明の光を器に寄せ、戸口に大きな光の玉を浮かせない。
      W.templeHalls.push({ I: b.naka, struct: b.struct });
      const y = b.naka.levels[0].y - .55;
      cameraHalls.push({ I: b.naka, struct: b.struct, scaleY: b.mesh.scale.y, wallClearance: .9, x0: x - w / 2 - .15, x1: x + w / 2 + .15,
        z0: z - d / 2 - .15, z1: z + d / 2 + .15, y0: y + .45, y1: y + 3.08 });
      // 反り・棟木・垂木まで実物から測る。寸法だけの箱では棟と軒先がはみ出す。
      // 組み立て時に一度だけ測り、毎コマは既存の箱を使い回す。
      b.mesh.updateWorldMatrix(true, true);
      const roofBounds = new THREE.Box3().setFromObject(b.mesh);
      cameraHalls.push({ I: b.naka, struct: b.struct, scaleY: b.mesh.scale.y,
        x0: roofBounds.min.x - .08, x1: roofBounds.max.x + .08,
        z0: roofBounds.min.z - .08, z1: roofBounds.max.z + .08,
        y0: y + 2.8, y1: roofBounds.max.y + .08 });
      // 板の絵は面の実寸で繰り返す。共有材質や他の堂の形は変えない。
      b.mesh.traverse((m) => {
        if (!m.isMesh || !m.material.map || m.userData.templePaper || m.userData.templeBoard) return;
        const g = m.geometry, uv = g.attributes.uv, pos = g.attributes.position, normal = g.attributes.normal;
        if (!uv || !normal) return;
        for (let i = 0; i < pos.count; i++) {
          const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i));
          uv.setXY(i, (nx > .5 ? pos.getZ(i) : pos.getX(i)) / 1.5, (ny > .5 ? pos.getZ(i) : pos.getY(i)) / 1.5);
        }
        uv.needsUpdate = true;
      });
      b.struct.flammable = true;
      return b;
    };
    const gezanC = C.kuruwa.gezan.centroid, hondoC = C.kuruwa.hondo.centroid, okuC = C.kuruwa.oku.centroid;

    // ---- 板葺きの堂と僧坊：外堂（講堂・僧坊）・本堂（中心伽藍）・奥の院 ----
    yield 1; hall(gezanC.x - 11, gezanC.z + 6, 7, 5, '外堂の僧坊', 'sobo');
    hall(gezanC.x + 11, gezanC.z - 4, 8, 6, '講堂');
    F.gezanKura = templeStore(W, gezanC.x + 7, gezanC.z + 8, 0.1);
    rt.scene.add(F.gezanKura);
    cameraProp(F.gezanKura);
    F.gezanKuraStruct = rt.army.addStruct({ x: gezanC.x + 7, z: gezanC.z + 8, r: 3, solidR: 3, hp: 150, maxHp: 150, armor: 0, team: templeTeam, name: '外堂の倉', moraleOnBurn: 'small', flammable: true });

    const mainHall = hall(hondoC.x - 11, hondoC.z - 8, 14, 10, '本堂', 'hondo', 260);
    F.hondoBldg = mainHall.mesh; F.hondoStruct = mainHall.struct;
    yield 1; hall(hondoC.x + 11, hondoC.z + 6, 7.5, 6, '護摩堂');
    // 外堂の平場から本堂の平場までを石段にし、門の下に裸の急坂を残さない。
    rt.scene.add(templeSteps(W, 0, -34, 0, -4, 3.2));
    rt.scene.add(templeSteps(W, 0, 20, 0, 44, 3.2));
    // 麓の村から見上げる参道（持ち場から最初に見える所。10/28）。大滝寺は大瀧神社と一つの神仏習合の山寺なので、
    // 参道の口に木の鳥居、急な登りは石段、両脇に火を入れた石灯籠、鳥居の脇に篝火。位置と寸法は推定。
    {
      // 鳥居は参道の口より少し手前へ。25秒の肩越しのすぐ脇に柱と笠木が額縁のように残らないようにする（10/28 点付け）。
      rt.scene.add(templeTorii(W, 0, -177));
      rt.scene.add(templeSteps(W, -.8, -164, -1.6, -124, 3.6));
      const spots = [];
      yield 1; for (const z of [-192, -180, -158, -144, -130, -118]) for (const side of [-1, 1]) spots.push([side * 3.3 + (z > -130 ? -1.6 : z > -165 ? -1 : 0), z, 0]);
      templeToro(rt, spots);
      for (const x of [-4.6, 4.6]) { yield 1; rt.scene.add(kagaribi(W, x, -175)); W.addFire(x, -175, { torch: true, nightOnly: true, h: 1.35 }); }
      // 登り口の左の杉の下に首塚。持ち場から25秒の登りで、石段の左の視野に入る（10/30）。
      templeKubizuka(rt, 5.9, -157.6, 2.85);
      templeForestFloor(rt, 2, -156, 11);
    }
    // 夜でも寺の形が見えるよう、本堂・外堂のまわりに篝火を置く（B021・B022）
    // 南と北の薪火は登り道の斜面から平場へ寄せる。石段と堂の戸口は空ける。
    for (const [x, z] of [[hondoC.x - 18, hondoC.z - 2], [hondoC.x + 8, hondoC.z - 12], [hondoC.x + 16, hondoC.z - 6], [hondoC.x - 8, hondoC.z + 10], [gezanC.x - 14, gezanC.z + 2], [gezanC.x + 14, gezanC.z + 4]]) {
      yield 1; const logs = campfire(W, x, z);
      // 薪の底を山肌に沿わせる。炎も薪に見合う小ささにする。
      logs.rotation.x = -Math.atan2(W.heightAt(x, z + .4) - W.heightAt(x, z - .4), .8);
      logs.rotation.z = Math.atan2(W.heightAt(x + .4, z) - W.heightAt(x - .4, z), .8);
      // 露天の薪火も昼の風雨では消し、夜は松明と同じ雨の弱まりを受ける。
      rt.scene.add(logs); W.addFire(x, z, { h: .08, size: .65, nightOnly: true });
    }

    F.soboStruct = hall(okuC.x - 10, okuC.z + 5, 6.5, 5, '奥の僧坊', 'sobo', 110).struct;
    yield 1; F.okuBoStruct = hall(okuC.x + 10, okuC.z - 6, 5, 4, '奥の坊', 'sobo', 90).struct;
    // 山頂付近の二社という伝承を、小さな板葺きの社で示す。戦国期の寸法は不明。
    hall(-10, 45, 4, 3, '奥の院の社', 'shrine', 90);
    hall(10, 65, 4, 3, '紙祖神の社', 'shrine', 90);
    // 建物ごとの延焼：僧坊・奥の坊を燃える的にし、外堂の倉→本堂→僧坊→奥の院と火が寺院群へ広がる道を作る（siege_fire.js の燃え移り）
    // 夜の灯明：本堂の前に灯り（灯りが夜の目印）
    for (const [dx, dz] of [[-6, 4], [6, 4]]) templeLantern(rt, hondoC.x + dx, hondoC.z + dz);
    // 屋外の火は強い雨の昼に焚かず、夜討ちで灯す。
    // 門の篝火（寺の見張りが焚く。夜の山で門の場所が遠くから分かり、門の前が照らされる）
    // 講堂の西壁から離し、戸口へ回る兵と肩越しの視点を火床へ重ねない。
    yield 1; for (const [x, z] of [[GATE_SOMON.x - 4.5, GATE_SOMON.z - 4], [GATE_SOMON.x + 4.5, GATE_SOMON.z - 4], [GATE_SANMON.x - 4.5, GATE_SANMON.z - 4], [GATE_SANMON.x + 4.5, GATE_SANMON.z - 4], [gezanC.x + 5, gezanC.z - 11], [hondoC.x + 3, hondoC.z - 5], [okuC.x - 4, okuC.z - 4], [okuC.x + 4, okuC.z + 8]]) {
      yield 1; rt.scene.add(kagaribi(W, x, z)); W.addFire(x, z, { torch: true, nightOnly: true, h: 1.35 });
    }
    // 麓から見上げた山腹の火（惣門の篝火・参道の石灯籠）。夜の霞に消されず、点々と登る灯で寺の在りかを示す（10/28）。
    // 霞を受けない小さな光の粒だけ。近づけば本物の火に任せて消す。
    {
      const pts = [];
      for (const dx of [-4.5, 4.5]) pts.push(GATE_SOMON.x + dx, W.heightAt(GATE_SOMON.x + dx, GATE_SOMON.z - 4) + 1.5, GATE_SOMON.z - 4);
      for (const z of [-104, -74, -58, -34, -16]) for (const s of [-1, 1]) pts.push(s * 3.6, W.heightAt(s * 3.6, z) + 1.5, z);
      yield 1; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const g2 = c.getContext('2d'), gr = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(.3, 'rgba(255,150,60,.55)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
      g2.fillStyle = gr; g2.fillRect(0, 0, 32, 32);
      yield 1; const tex = new THREE.CanvasTexture(c);
      const dots = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.5, map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      dots.visible = templeNight; dots.renderOrder = 2; rt.scene.add(dots); F.fireDots = dots;
    }
    for (const [x, z] of [[VILLAGE.x - 5, VILLAGE.z + 4], [GOKA_MURA.x + 2, GOKA_MURA.z + 10],
      [gezanC.x - 9.5, gezanC.z + 3], [gezanC.x + 12.5, gezanC.z - 7]]) templeLantern(rt, x, z);
    yield 1; F.gezanBoStruct = hall(gezanC.x - 12, gezanC.z - 11, 5, 4, '外堂の番所', 'bansho', 90).struct;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.scene.add(tawara(W, gezanC.x - 16, gezanC.z - 5, 0, 2));
    rt.scene.add(fieldLookouts(W, [[MONOMI_R.x, MONOMI_R.z], [MONOMI_L.x, MONOMI_L.z]]));   // 12/12 重さ：二つの井楼を五つの束で（前は十）
    yield 1; fieldCamp(rt);
    // 東の倉脇に消火と炊事の備え。堂の戸口・鐘楼・参道から離れた二歩四方だけを使う。
    yield 1; fieldSupplies(rt, 15, -38);
    F.shoroStruct = rt.army.addStruct({ x: SHORO_POS.x, z: SHORO_POS.z, r: 2, solidR: 2, hp: 90, maxHp: 90, armor: 0, team: templeTeam, name: '鐘楼', moraleOnBurn: 'small', flammable: true });
    yield 1; const bellTower = templeBellTower(W, SHORO_POS.x, SHORO_POS.z);
    rt.scene.add(bellTower);
    // 四本柱の間は見通せる。鐘楼全体を一つの壁にせず、柱・鐘・屋根を別々に測る。
    for (const part of bellTower.children) cameraProp(part, 0);
    for (const [x, z, r] of [[GATE_SANMON.x - 8, GATE_SANMON.z - 2, 0.2], [GATE_SANMON.x + 8, GATE_SANMON.z - 2, -0.2]]) rt.scene.add(sakamogi(W, x, z, r, 4));

    // ---- 五箇の和紙の里（寺と一体。家屋・紙漉き場・乾燥棚・倉。紙と木の家は火が広がりやすい） ----
    const villageSolidStart = SOLIDS.length;
    yield 1; const paperVillage = village(W, GOKA_MURA.x, GOKA_MURA.z, { n: 5, r: 15, rot: 0, fields: 3, bamboo: 0, smoke: 0, seed: 575, cameraWalls: true });
    rt.scene.add(paperVillage);
    // 一括描画の家も一軒ずつ囲う。村全体を一箱にすると家の間の道まで視点を押し戻す。
    // 足元の当たりに軒と棟の高さを加え、近い面が屋根の内へ入る場合も既存の補正で外へ出す。
    for (let i = villageSolidStart; i < SOLIDS.length; i++) {
      yield 1; const s = SOLIDS[i];
      if (s.k !== 'r') continue;
      const y = W.heightAt(s.x, s.z);
      const eave = Math.abs(s.c) + Math.abs(s.s);
      cameraHalls.push({ I: null, struct: { alive: true, mesh: paperVillage }, wallClearance: .65,
        x0: s.x0 - eave, x1: s.x1 + eave, z0: s.z0 - eave, z1: s.z1 + eave,
        y0: y - .08, y1: y + 7 });
    }
    F.gokaKura = templeStore(W, GOKA_MURA.x + 14, GOKA_MURA.z - 4, 0.2);
    rt.scene.add(F.gokaKura);
    yield 1; cameraProp(F.gokaKura);
    // 里の小屋も倉と同じ判定へ入れ、森・谷へ向く視点を壁や屋根へ埋めない。
    for (const [x, z, w, d, rot] of [
      [GOKA_MURA.x - 10, GOKA_MURA.z + 8, 4, 3.4, .15],
      [GOKA_MURA.x + 2, GOKA_MURA.z + 12, 4, 3, -.2],
    ]) {
      yield 1; const home = hut(W, x, z, w, d, rot);
      rt.scene.add(home); cameraProp(home);
    }
    // 紙漉き場・楮（こうぞ）・乾燥棚：紙と木の家は火が広がりやすい（建物ごとの的にして、延焼の道に並べる）
    const paperHouse = hut(W, GOKA_MURA.x - 2, GOKA_MURA.z - 8, 5, 3.6, 0.1, { wall: 0x8a7a5a, h: 2.2 });
    rt.scene.add(paperHouse, tawara(W, GOKA_MURA.x + 4, GOKA_MURA.z - 7, 0.3, 4), tawara(W, GOKA_MURA.x - 8, GOKA_MURA.z - 4, 0.1, 3));
    cameraProp(paperHouse);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; rt.scene.add(scaffold(W, GOKA_MURA.x - 14, GOKA_MURA.z - 10, 0.2), scaffold(W, GOKA_MURA.x - 14, GOKA_MURA.z - 14, 0.2));
    F.kamisukiStruct = rt.army.addStruct({ x: GOKA_MURA.x - 2, z: GOKA_MURA.z - 8, r: 3, solidR: 3, hp: 100, maxHp: 100, armor: 0, team: templeTeam, name: '紙漉き場', noTarget: true, invuln: true, fireProof: false, flammable: true });
    F.kansoStruct = rt.army.addStruct({ x: GOKA_MURA.x - 14, z: GOKA_MURA.z - 12, r: 3, solidR: 3, hp: 70, maxHp: 70, armor: 0, team: templeTeam, name: '紙の乾燥棚', noTarget: true, invuln: true, fireProof: false, flammable: true });
    yield 1; F.gokaKuraStruct = rt.army.addStruct({ x: GOKA_MURA.x + 14, z: GOKA_MURA.z - 4, r: 3, solidR: 3, hp: 120, maxHp: 120, armor: 0, team: templeTeam, name: '五箇の紙倉', noTarget: true, invuln: true, fireProof: false, flammable: true });

    F.paperWorks = [F.kamisukiStruct, F.kansoStruct, F.gokaKuraStruct];
    F.generalSafe = { x: VILLAGE.x - 16, z: VILLAGE.z - 14 };
    F.withdrawRoad = [...SANDO, [0, 55], ...OKU_ROAD.slice(1)].reverse();
    // ---- 木戸（惣門・山門） ----
    // 五歩幅の先手が柱へ詰まらない口を取る。実測の寸法ではなく、この山寺だけの補完。
    // 均した参道の内側に収め、扉と残る門構えの幅をそろえる。
    yield 1; F.gateSomon = kido(rt, GATE_SOMON.x, GATE_SOMON.z, 4.8, 0, { team: templeTeam, hp: 150, name: GATE_SOMON.name, gate: 0, frame: false });
    F.gateSanmon = kido(rt, GATE_SANMON.x, GATE_SANMON.z, 4.8, 0, { team: templeTeam, hp: 180, name: GATE_SANMON.name, gate: 1, frame: false });
    rt.army.templeGates = [F.gateSomon.struct, F.gateSanmon.struct];
    // 11/6 fixc2103（critic60「惣門が黒い板の小屋（バツの板）で寺の門に見えない」）：寺の表門は四本の柱を大きな板葺きの切妻で覆う薬医門。
    //   控柱は門の内（北）へ。扉は八双金物の表を寄せ手の側（南）へ向け、筋交いの裏を内へ（前は裏の筋交いが参道から見えていた）。
    yield 1; for (const [gate, at] of [[F.gateSomon, GATE_SOMON], [F.gateSanmon, GATE_SANMON]]) {
      yield 1; gate.frame = kabukimon(W, at.x, at.z, 4.8, Math.PI, { doors: false, yakui: true });
      rt.scene.add(gate.frame); gate.frame.updateMatrixWorld(true);
      gate.mesh.rotation.y = Math.PI;
    }
    // 扉が倒れても屋根は残る。堂と同じ視点の判定へ加え、通過時に屋根で前を覆わない。
    for (const gate of [F.gateSomon, F.gateSanmon]) {
      if (!gate.frame) continue;
      const roof = new THREE.Box3().setFromObject(gate.frame);
      cameraHalls.push({ I: null, struct: { alive: true, mesh: gate.frame },
        x0: roof.min.x, x1: roof.max.x, z0: roof.min.z, z1: roof.max.z,
        y0: gate.frame.position.y + 3.2, y1: roof.max.y });
      // 屋根だけでは、本柱と控柱の間へ目線が入り、黒い木材で前が塞がる。
      // この二門は幅4.8・向き零。左右だけを囲い、中央の通り口は空ける。
      for (const side of [-1, 1]) {
        const x = gate.frame.position.x + side * (4.8 / 2 + .17);
        const z = gate.frame.position.z;
        cameraHalls.push({ I: null, struct: { alive: true, mesh: gate.frame },
          x0: x - .24, x1: x + .24, z0: z - .25, z1: z + 1.85,
          y0: Math.min(W.heightAt(x, z), W.heightAt(x, z + 1.6)) - .3,
          y1: gate.frame.position.y + 3.3, wallClearance: .65 });
      }
    }

    // ---- 区域の網と退路（siege_zones.js） ----
    const okuyamaTest = (x, z) => Math.hypot(x - OKUYAMA.x, z - OKUYAMA.z) < 22;

    yield 1; if (F.mode === 'attack') {
      // ===== 攻め手（player＝滝川一益の手）：越前一向一揆の山の寺を攻め落とす =====
      // 麓から惣門まで三十六歩おき。六人ずつの実兵だけで、堂の守りを増やしすぎない。
      const watch = (name, z) => mkB(rt, { name, team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 6, holdGround: true, armor: IKKO.armor, flag: IKKO.flag, at: { x: 0, z }, facing: Math.PI });
      yield 1; F.ikkoWatchLower = watch('麓の見張り', IK_WATCH_LOW_Z);
      yield 1; F.ikkoWatchMiddle = watch('参道の見張り', -138);
      F.ikkoWatchGate = watch('惣門前の見張り', -102);
      F.watchPosts = [F.ikkoWatchLower, F.ikkoWatchMiddle, F.ikkoWatchGate];
      // 11/8 critic60（p21・p59）：見張りが寄せる前に「崩れた」と背を向けて山へ歩いていた。持ち場で槍を合わせ、討たれるまで退かない
      // 惣門の門前に固まって門を守る一揆勢（本物の兵二十四人。持ち場から動かず、寄せ手が近づいた時だけ槍を合わせる）。
      // 惣門の下の参道の坂に置き、麓の持ち場から松明と篝火に照らされた群れと、その奥の惣門が一緒に見える。人数と位置は推定（10/29）。
      yield 1; F.ikkoGateCrowd = yield* enemyGroupK(rt, { faction: 'ikko', fixed: true, name: '惣門前の一揆勢', anchor: { x: GATE_SOMON.x, z: GATE_SOMON.z - 30 }, facing: Math.PI, width: 12, aggro: 7, formation: 'yari' },
        [{ type: 'ashigaru', n: 12, o: { armor: IKKO.armor, flag: IKKO.flag, ...IKKO_KOSODE } }, { type: 'samurai', n: 2, o: { flag: IKKO.flag, ...IKKO_SAMURAI } }]);
      // 10/30 bot：竹束より先へ出た本人が、門前の群れと参道の見張りに一人で囲まれ七十秒で倒れた。
      // 坂の上から突き下ろす槍は浅く、組頭の先手が追い付くまで持ちこたえられるようにする（数と並びは変えない）。
      F.ikkoGateCrowd.dmgMult = .4;
      F.ikkoGateCrowd.noRout = true;   // 11/8 critic60：①の惣門で戦にならず崩れていた。門前の群れは門を背に退かない
      yield 1; for (const b of F.watchPosts) if (b.real) b.real.dmgMult = .5;
      // 惣門前の一揆勢の両脇に篝火の台を二つ（麓の側から火が当たり、顔・笠・槍が浮かぶ）
      for (const dx of [-5.5, 5.5]) { yield 1; const x = GATE_SOMON.x + dx, z = GATE_SOMON.z - 33; rt.scene.add(kagaribi(W, x, z)); W.addFire(x, z, { torch: true, nightOnly: true, h: 1.35 }); }
      // 惣門前の一揆勢が掲げる松明（竹の柄の先に火。柄の形と材質は一つを使い回す）。数と並びは推定。
      {
        const poleGeo = new THREE.CylinderGeometry(.025, .035, 2.1, 5), poleMat = new THREE.MeshStandardMaterial({ color: 0x3a2c1e, roughness: .9 });
        for (const [dx, dz] of [[-6, -1.8], [-3.2, -2.4], [-.6, -1.6], [2.4, -2.3], [5.2, -1.7], [-4.4, 1], [3.6, 1.2]]) {
          yield 1; const x = GATE_SOMON.x + dx, z = GATE_SOMON.z - 30 + dz, y = W.heightAt(x, z);
          const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.set(x, y + 1.05, z); pole.rotation.z = dx * .02; rt.scene.add(pole);
          W.addFire(x, z, { torch: true, nightOnly: true, h: 2.1, size: .45 });
        }
      }
      for (const b of F.watchPosts) {
        yield 1; rt.scene.add(kagaribi(W, b.pos.x + 4, b.pos.z));
        W.addFire(b.pos.x + 4, b.pos.z, { torch: true, nightOnly: true, h: 1.35 });
      }
      // 外堂の守りは境内で迎える。共通の自動出撃で閉じた惣門へ下り、一点に詰まらせない。
      yield 1; F.ikkoGezanSpear = mkB(rt, { name: '外堂の守り（薙刀）', stay: true, team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 46, armor: IKKO.armor, flag: IKKO.flag, at: { x: gezanC.x, z: gezanC.z - 6 }, facing: Math.PI });
      yield 1; F.ikkoGezanBow = mkB(rt, { stay: true, real: 8, maxReal: 8, nearReal: 8, farReal: 8, name: '外堂の守り（弓）', team: 1, faction: 'ikko', kind: 'bow', nominal: 16, armor: IKKO.armor, flag: IKKO.flag, at: { x: gezanC.x + 10, z: gezanC.z - 2 }, facing: Math.PI });
      // 石段の先鋒は山門の手前で構える。本堂の奥だけに置いて長い空白を作らない。
      yield 1; F.ikkoHondoMain = mkB(rt, { stay: true, name: '大滝寺の衆徒', general: '衆徒の大将', mix: { ashigaru: 0.85, samurai: 0.15 }, team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 60, armor: IKKO.armor, flag: IKKO.flag, at: { x: 0, z: -20 }, facing: Math.PI });
      // 11/8 critic60（p31・p32）：鉄砲の衆徒が柵の外の斜面に一列で立っていた。本堂の縁の脇（境内の内）から撃つ
      F.ikkoHondoBow = mkB(rt, { stay: true, real: 8, maxReal: 8, nearReal: 8, farReal: 8, name: '本堂の衆徒（鉄砲）', team: 1, faction: 'ikko', kind: 'gun', nominal: 16, armor: IKKO.armor, flag: IKKO.flag, at: { x: hondoC.x - 4, z: hondoC.z + 3 }, facing: Math.PI });
      yield 1; F.ikkoOkuLast = mkB(rt, { name: '奥の院の衆徒', real: 6, maxReal: 6, nearReal: 6, farReal: 6, team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 42, armor: IKKO.armor, flag: IKKO.flag, at: { x: okuC.x, z: okuC.z - 6 }, facing: Math.PI });
      // 奥の院の先、道の曲がりで迎える。道を登る間も二十五歩内に守りが見える。
      // 同じ二十二人を三段に分ける。一度に十四人の実兵が襲う終盤にしない。
      F.ikkoCounter = mkB(rt, { name: '山道の守り', stay: true, holdGround: true, real: 3, maxReal: 3, nearReal: 3, farReal: 3, team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 6, armor: IKKO.armor, flag: IKKO.flag, at: { x: -14, z: 86 }, facing: Math.PI });
      yield 1; F.roadWaves = [F.ikkoCounter,
        mkB(rt, { name: '山道の後備え', stay: true, holdGround: true, real: 3, maxReal: 3, nearReal: 3, farReal: 3, team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 8, armor: IKKO.armor, flag: IKKO.flag, at: { x: -20, z: 98 }, facing: Math.PI }),
        mkB(rt, { name: '奥山の後備え', stay: true, holdGround: true, real: 3, maxReal: 3, nearReal: 3, farReal: 3, team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 8, armor: IKKO.armor, flag: IKKO.flag, at: { x: -26, z: 110 }, facing: Math.PI })];
      F.roadSecond = F.roadWaves[1]; F.roadThird = F.roadWaves[2];
      yield 1; F.ikkoAmbush = mkB(rt, { real: 10, maxReal: 10, nearReal: 10, farReal: 10, name: '谷筋の伏兵', team: 1, faction: 'ikko', kind: 'ashigaru', nominal: 26, armor: IKKO.armor, flag: IKKO.flag, at: { x: 30, z: -70 }, facing: -Math.PI / 2 });
      // 11/4 check60（一-1）：織田は三万余、一揆は内から崩れていた。この戦で槍を合わせない奥の院・山道の備えは本物を少なくし、
      //   その分を滝川の先手の槍へ回す（本物の合計は butai.js の上限のまま）。
      F.defenders = [F.ikkoWatchLower, F.ikkoWatchMiddle, F.ikkoWatchGate, F.ikkoGezanSpear, F.ikkoGezanBow, F.ikkoHondoMain, F.ikkoHondoBow, F.ikkoOkuLast, ...F.roadWaves, F.ikkoAmbush];
      yield 1; F.defendTotal = F.defenders.reduce((s, b) => s + b.nominal, 0);
      F.civ = [];
      // 家や堂の中に埋めず、道端に置く。遠い堂の者まで最初の鐘で消え去らせない。
      yield* kCall(this, 'civ', rt, -10, GOKA_MURA.z + 12, 4, '逃げる和紙の職人', { x: 0, z: -1 },
        [[-8, -174], [-8, -194], [-10, -210], [-30, -218]]);
      yield* kCall(this, 'civ', rt, -3, gezanC.z + 14, 3, '逃げる僧', { x: -1, z: -1 }, PEOPLE_TEMPLE_ROUTE);
      yield* kCall(this, 'civ', rt, 4, okuC.z + 11, 3, '山へ逃れる里の者', { x: 0, z: 1 },
        [...OKU_ROAD.slice(1), [-52, 144], [-70, 212]]);

      // 11/4 check60（一-1・一-5）：作る時の見える所（world.lastFocus）は寺の中ほど。麓の村の先手は140歩の外で
      //   軽い兵が空のまま作られ、本物にも替われず、槍の先手しか寄せていなかった。麓を見る所で作る（army_jindate.js と同じやり方）。
      const camFocus = W.lastFocus; W.lastFocus = { x: VILLAGE.x, z: VILLAGE.z + 40 };
      // 11/22 K564 クラウド 越前一向の持ち主：記憶3GB の携帯（?mem=3・予算180）で 30〜270秒に本物の兵が 183〜220（本人と並ぶ槍の二組 30・24 が大半）。その端末だけ 22・18 に
      const ikSp = IK_MEM.real && IK_MEM.real <= 180 ? [22, 18] : [30, 24];
      yield 1; F.scout = mkB(rt, { name: '物見', team: 0, faction: 'oda', kind: 'ashigaru', nominal: 14, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x, z: VILLAGE.z + 38 }, facing: 0 });
      yield 1; F.mainSpear = mkB(rt, { real: ikSp[0], maxReal: ikSp[0], nearReal: ikSp[0], farReal: ikSp[0], name: '滝川一益の手（槍）', team: 0, faction: 'oda', kind: 'ashigaru', nominal: 150, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x, z: VILLAGE.z + 12 }, facing: 0 });
      F.mainGun = mkB(rt, { name: '滝川一益の手（鉄砲）', team: 0, faction: 'oda', kind: 'gun', nominal: 50, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x + 14, z: VILLAGE.z }, facing: 0 });
      yield 1; F.flankSpear = mkB(rt, { real: ikSp[1], maxReal: ikSp[1], nearReal: ikSp[1], farReal: ikSp[1], name: '谷筋へ回る手（槍）', team: 0, faction: 'oda', kind: 'ashigaru', nominal: 100, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x + 30, z: VILLAGE.z + 12 }, facing: 0 });
      F.flankBow = mkB(rt, { name: '谷筋へ回る手（弓）', team: 0, faction: 'oda', kind: 'bow', nominal: 40, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x + 44, z: VILLAGE.z + 12 }, facing: 0 });
      // 後備えだけを送り出し、一益と旗本は陣所に残す。実兵の合計十四人と名目六十人は増やさない。
      yield 1; F.reserve = mkB(rt, { real: 7, maxReal: 7, nearReal: 7, farReal: 7, name: '滝川一益の陣所と旗本', general: '滝川一益', mix: { ashigaru: 0.8, samurai: 0.2 }, team: 0, faction: 'oda', kind: 'ashigaru', nominal: 30, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x - 16, z: VILLAGE.z }, facing: 0 });
      yield 1; F.rearSupport = mkB(rt, { real: 7, maxReal: 7, nearReal: 7, farReal: 7, name: '麓の後備え', team: 0, faction: 'oda', kind: 'ashigaru', nominal: 30, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x - 10, z: VILLAGE.z + 8 }, facing: 0 });
      W.lastFocus = camFocus;
      // 11/1 kaito の紙：府中から前田利家・佐々成政・不破光治（後の府中三人衆）も残党の掃討に加わる（頭上に名・麓の後ろで控える）
      yield 1; F.fuchuSan = yield* allyGroupK(rt, { faction: 'oda', name: '府中の三人の手', fixed: true, fullStrength: true, noGuard: true, anchor: { x: VILLAGE.x - 30, z: VILLAGE.z - 8 }, facing: 0, width: 5, aggro: 4, order: 'hold' },
        [{ type: 'busho', n: 1, o: { name: '前田利家', invuln: true, horse: true, weapon: 'spear' } }, { type: 'busho', n: 1, o: { name: '佐々成政', invuln: true, horse: true } },
          // 個人の旗印・馬印は未確認。織田方の所属旗だけを使い、固有の印を補わない。
          { type: 'busho', n: 1, o: { name: '不破光治', invuln: true, horse: true, flag: 'oda', uma: null } }, { type: 'ashigaru', n: 3 }]);
      yield 1; F.attackers = [F.scout, F.mainSpear, F.mainGun, F.flankSpear, F.flankBow, F.reserve, F.rearSupport];
      yield 1; F.attackTotal = F.attackers.reduce((s, b) => s + b.nominal, 0);
      for (const b of F.attackers) b.order({ id: 'hold' });
      for (const b of F.defenders) b.order({ id: 'hold' });

      F.SZ = makeSiegeZones(rt, {
        msg: TEMPLE_MSG, farInterval: 0.5, quietRange: [0, 0],
        // 残敵の案内・終戦と同じく、討死動作中や後送中の者は堂の戦力に数えない。
        unitFilter: (u) => u.hp > 0 && !u.dying && !u.rearWound,
        zones: [
          { id: 'gezan', name: '外堂（講堂・僧坊）', test: C.kuruwa.gezan.test, pos: gezanC, need: 1, hold: 14, next: 'hondo' },
          { id: 'hondo', name: '本堂（中心伽藍）', test: C.kuruwa.hondo.test, pos: hondoC, need: 1, hold: 20, gate: GATE_SANMON.name, next: 'oku' },
          { id: 'oku', name: '奥の院', test: C.kuruwa.oku.test, pos: okuC, need: 4, hold: 12, next: 'okuyama' },
          { id: 'okuyama', name: OKUYAMA.name, test: okuyamaTest, pos: OKUYAMA, need: 3, hold: 8 },
        ],
        links: [['gezan', 'hondo'], ['hondo', 'oku'], ['oku', 'okuyama']],
        friendTeam: 0, enemyTeam: 1,
        totalDefenders: F.defendTotal,
        noReinforce: () => true,
        escape: { zoneId: 'okuyama', rally: { x: OKUYAMA.x - 24, z: OKUYAMA.z + 14 } },
        onFall: (id) => this.onZoneFall(rt, id),
      });
      // 堂の区域は戦の間変わらない。残敵の点検用の配列を毎コマ作らない。
      yield 1; F.okuSweepContext = { zones: TEMPLE_HALL_IDS.map((id) => F.SZ.byId[id]).filter(Boolean) };

      // 城攻めの段（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：惣門 → 外堂 → 山門と本堂 → 奥の院。
      //   今の段の守りだけが打って出て、奥は持ち場で構えて待つ。段が長引けば使番が知らせる（11章）
      F.stages = siegeStages(rt, [
        // 寺攻めの step は外堂までが1、本堂までが2、奥の院が3。門の破壊と堂の制圧を別々に読む。
        { get groups() { return [F.ikkoGateCrowd, ...F.watchPosts.map((b) => b.real)].filter(Boolean); }, at: { x: GATE_SOMON.x, z: GATE_SOMON.z + 8 }, done: () => !F.gateSomon.struct.alive || F.step >= 2, report: '惣門、まだ破れず！', reportAfter: 80 },
        { get groups() { return [F.ikkoGezanSpear?.real, F.ikkoGezanBow?.real].filter(Boolean); }, at: gezanC, done: () => !!F.gezanFell || F.step >= 2, report: '外堂の衆徒、退きませぬ！', reportAfter: 70 },
        { get groups() { return [F.ikkoHondoMain?.real, F.ikkoHondoBow?.real].filter(Boolean); }, at: hondoC, done: () => F.step >= 3, report: '本堂を攻めあぐねております！', reportAfter: 70 },
        { get groups() { return [F.ikkoOkuLast?.real].filter(Boolean); }, at: okuC, done: () => false },
      ], { runner: '使番' });

      // 山の頭（siege_ai.js）：夜と霧は伏兵に近付くまで気付きにくい（revealRange を nightAccuracyMult ぶん縮める）
      yield 1; const nmul = nightAccuracyMult(W);
      F.AMB = makeMountainAmbush(rt, {
        zones: F.SZ,
        posts: [{ id: 'valley', butai: F.ikkoAmbush, at: { x: 28, z: -66 }, cover: '谷筋・霧の中', revealRange: 20 * nmul, routeZoneId: 'gezan', concentrateShare: 0.35, side: 'flank' }],
      });
      const ikGezanHold = /[?&]k1224ikgh=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '') ? null
        : () => F.mode !== 'defend' && !F.ending && (!F.step || F.step === 1 && F.gezanLateT == null && (F.somonOpenT == null || rt.t - F.somonOpenT < 30));
      // 12/25 04:55 UTC 越前一向の一時間の持ち主（act bot --mobile 描かず 0443・0447 の三秒刻みの記録：段5 本堂の本人の討0）：
      //   本堂の弓は外堂の段のうち（140秒）に、本堂の薙刀は山門が破れて二十九秒（239秒）に、本人が山門の内 (0,−23) に入った頃に兵の減り・士気で
      //   持ち場を退き (0,36)→(8,55) へ歩き去っていた＝本堂の段が斬り合い無しで済む。外堂と同じく、本堂の守りは山門の段の終わりまでと、
      //   山門が破れてから四十五秒は持ち場を退かない（刻限の送り・火は前のまま）。?k1225ikhh=0 で前
      yield 1; const ikHondoHold = /[?&]k1225ikhh=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '') ? null
        : () => F.mode !== 'defend' && !F.ending && ((F.step ?? 0) < 2 || F.step === 2 && (F.sanmonOpenT == null || rt.t - F.sanmonOpenT < 45));
      F.MD = makeMountainDefense(rt, {
        // 共通の退路処理は全隊を奥山へ送る。この戦は次の堂で列を立て直す。
        zones: { retreatFate: (b) => {
          if (b.real?.routed || b.aliveNominal() <= 0) return;
          b._templeRetired = true;
          if (b === F.ikkoGezanSpear || b === F.ikkoGezanBow)
            // 山門は閉じているので、守りも谷道の口から本堂へ退く。
            setRoute(b, [[16, -26], [6, 2], [b === F.ikkoGezanBow ? 8 : 0, 18]], true, Math.PI);
          else if (b === F.ikkoHondoMain || b === F.ikkoHondoBow)
            setRoute(b, [[0, 36], [b === F.ikkoHondoBow ? 8 : 0, 55]], true, Math.PI);
          else F.SZ.retreatFate(b);
        } },
        posts: [
          // 12/24 23:00 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず 2241・2250 の一秒半刻みの記録：段3 外堂の本人の討0・0）：
          //   外堂の守り（薙刀・弓）は惣門が破れる前（134秒・薙刀の本物五人）に兵の減り・士気で持ち場を退き、谷道の口から本堂 (0,18) へ歩き去っていた。
          //   本人が外堂へ着いた時には区域の敵0 で、段3 は三十秒余りで「押さえた」になり斬り合いが無かった。
          //   外堂の守りは惣門の段の間と、門が破れてから三十秒は持ち場を退かない（刻限の崩れ ikkoGezanLateBreak・火は前のまま）。?k1224ikgh=0 で前
          { id: 'gezan_s', butai: F.ikkoGezanSpear, at: gezanC, next: 'hondo_s', fireZoneId: 'gezan', holdWhile: ikGezanHold },
          { id: 'gezan_b', butai: F.ikkoGezanBow, at: gezanC, next: 'hondo_s', fireZoneId: 'gezan', holdWhile: ikGezanHold },
          { id: 'hondo_s', butai: F.ikkoHondoMain, at: hondoC, next: 'oku_s', fireZoneId: 'hondo', holdWhile: ikHondoHold },
          { id: 'hondo_b', butai: F.ikkoHondoBow, at: hondoC, next: 'oku_s', fireZoneId: 'hondo', holdWhile: ikHondoHold },
          // 11/19 07:40 UTC 持ち主（act bot 0714・0714-3：227・265秒 山門の石段の脇 (3,-17) に奥の院の衆徒が20秒止まる★）：描かずの記録で、
          //   奥の院の衆徒が外堂の段のうちに士気の減りで「退く」になり（97秒）、山門の外まで駆け下りて味方の新手と斬り合い、崩れていた。
          //   奥の院は山狩りの段（step 3）までは持ち場を動かない（布陣図の後詰・奥の院の最後の守り）
          { id: 'oku_s', butai: F.ikkoOkuLast, at: okuC, fireZoneId: 'oku', holdWhile: () => F.step < 3 },
        ],
        // 山道の守りは終盤に動かす。序盤の逆襲には使わない。
      });
      yield 1; F.FS = attachFireSpread(rt, { onGranary: (r, st) => {
        if (st === F.gezanKuraStruct) r.__fireZones.gezan = true;
        if (st === F.hondoStruct) r.__fireZones.hondo = true;
      } });

      const n = RANKS[rt.G.rank].squad || 0;
      rt.makeSquad({ x: VILLAGE.x - 4, z: VILLAGE.z - 4 }, 0, [{ kind: 'spear', n }]);

      rt.world.setTime('storm', true); // 開戦から風雨の光にする。四十秒の移ろいで晴天の光を残さない。
      // 11/8 critic60 越前一向一揆（p15〜p19）：風雨なのに雨が見えなかった。初めから強い雨を降らせる（日の影は stormLight で弱める）
      yield 1; rt.world.setRainTarget(0.85); rt.world.rainLevel = 0.85;
      templeNightLights(false);
      rt.setPhase('brief');
      // 12/27 03:45 UTC クラウド 持ち主（act bot 0333：任務の流れが「0s 惣門を破る → 5s 雨の森の左の小道」。
      //   開戦の五秒は先手の旗と惣門を指し、5.5秒に滝川が「惣門を破れ」、5秒に組頭が「左の森道へ入れ」と食い違った）：
      //   山狩りは毎回この五秒の後に始まるので、初めから山狩りの札と森の小道の入り口を出し、惣門の下知は寺攻めの段（assault）に任せる（?k1227ikop=0 で前）
      if (IK_OPEN_OFF) {
        rt.obj('main', IKKO_GOALS[0], 'main');
        F.target = GATE_SOMON;
        templeSay(rt, '滝川一益', '府中は落ちた。山寺に逃げた一揆を狩り出せ', 5);
        rt.after(5.5, () => templeSay(rt, '滝川一益', `${nm(rt)}、惣門を破り、先手と外堂へ進め`, 5));
        templeSay(rt, '組頭', 'この参道を登るぞ。先手の旗に続け', 4);
        rt.marker('main', unitPos(F.mainSpear.real.units[0]), '先手の旗', {});
      } else {
        rt.obj('main', '雨の森の左の小道で、一揆の残党を狩る', 'main');
        F.target = GATE_SOMON;
        templeSay(rt, '滝川一益', '府中は落ちた。山寺に逃げた一揆を狩り出せ', 5);
        rt.marker('main', { x: -30, z: -150 }, '森の小道', {});
      }
      yield 1; rt.banner('八月十六日、雨の昼', '府中を追われた一揆が山の寺に籠る');
      // ---- 竹束の寄せ（taketaba.js）：参道・谷の道の先手は竹束を押し立て、ゆっくり寄せ場まで登って撃ち合う ----
      const SANDO_YOSE = { x: GATE_SOMON.x, z: GATE_SOMON.z - 6 };
      const somonOpen = () => F.gateSomon.struct.hp <= 0, sanmonOpen = () => F.gateSanmon.struct.hp <= 0;
      // 門前へ届いた竹束は据える。応戦で先手が下がっても、案内ごと麓へ戻さない。
      const somonCoverReady = () => somonOpen() || F.TA?.items[0].tabas.some((tb) =>
        Math.hypot(tb.x - GATE_SOMON.x, tb.z - GATE_SOMON.z) < 8);
      const flankYose = (dx) => () => (F.strategy === 'front' ? { x: SANDO_YOSE.x + dx, z: SANDO_YOSE.z } : F.strategy === 'forest' ? { x: -20 + dx, z: -34 } : { x: 20 + dx, z: -34 });
      yield 1; F.TA = makeTabaAdvance(rt, {
        max: 3, // 三つの楯で道幅を守り、兵が抜ける隙間を残す。
        holdMelee: 2, // 槍の先手は竹束を据えたら門へ寄る。鉄砲の待機は保つ。
        items: [
          { g: F.mainSpear, yose: SANDO_YOSE, until: somonCoverReady, facing: 0 }, { g: F.mainGun, yose: { x: 5, z: -114 }, until: somonOpen, facing: 0 },
          { g: F.flankSpear, yose: flankYose(0), until: () => (F.strategy === 'front' ? somonOpen() : sanmonOpen()) },
          { g: F.flankBow, yose: flankYose(6), until: () => (F.strategy === 'front' ? somonOpen() : sanmonOpen()) },
        ],
        avoid: [this.spawn],
      });
      yield 1; for (const it of F.TA.items) it.tabas.forEach((tb, i) => { tb.off = (i - (it.tabas.length - 1) / 2) * 3.2; });
      // 寺攻めの前に、雨の森と谷筋の山狩り（echizen_ikko/yamagari.js）。済んだら寺攻めへ
      rt.after(5, () => IK_YAMA.start(rt, { look: IKKO_KOSODE, done: () => this.assault(rt) }));
    } else {
      // ===== 守る側（defend）：越前一向一揆として、本堂を守り、寄せ手を押し返す（もしも） =====
      F.ikkoMain = mkB(rt, { name: '大滝寺の衆徒', general: '衆徒の大将', mix: { ashigaru: 0.85, samurai: 0.15 }, team: 0, faction: 'ikko', kind: 'ashigaru', nominal: 70, armor: IKKO.armor, flag: IKKO.flag, at: { x: hondoC.x, z: hondoC.z - 8 }, facing: Math.PI });
      yield 1; F.ikkoBow = mkB(rt, { name: '本堂の衆徒（鉄砲）', team: 0, faction: 'ikko', kind: 'gun', nominal: 20, armor: IKKO.armor, flag: IKKO.flag, at: { x: hondoC.x - 10, z: hondoC.z + 10 }, facing: Math.PI });
      F.ikkoAmbushD = mkB(rt, { name: '衆徒の伏兵（谷筋）', team: 0, faction: 'ikko', kind: 'ashigaru', nominal: 24, armor: IKKO.armor, flag: IKKO.flag, at: { x: 28, z: -66 }, facing: -Math.PI / 2 });
      F.defenders = [F.ikkoMain, F.ikkoBow, F.ikkoAmbushD];
      yield 1; F.defendTotal = F.defenders.reduce((s, b) => s + b.nominal, 0);
      for (const b of F.defenders) b.order({ id: 'hold' });

      F.odaMain = mkB(rt, { name: '滝川一益の手（槍）', team: 1, faction: 'oda', kind: 'ashigaru', nominal: 100, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x, z: VILLAGE.z + 12 }, facing: 0 });
      F.odaGun = mkB(rt, { name: '滝川一益の手（鉄砲）', team: 1, faction: 'oda', kind: 'gun', nominal: 40, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x + 14, z: VILLAGE.z }, facing: 0 });
      yield 1; F.odaFlank = mkB(rt, { name: '谷筋へ回る手', team: 1, faction: 'oda', kind: 'ashigaru', nominal: 90, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x + 30, z: VILLAGE.z + 12 }, facing: 0 });
      F.reserve = mkB(rt, { name: '滝川一益の陣所と守り', general: '滝川一益', mix: { ashigaru: 0.8, samurai: 0.2 }, team: 1, faction: 'oda', kind: 'ashigaru', nominal: 30, armor: ODA.armor, flag: ODA.flag, at: { x: VILLAGE.x - 16, z: VILLAGE.z }, facing: 0 });
      F.attackers = [F.odaMain, F.odaGun, F.odaFlank, F.reserve];
      yield 1; F.attackTotal = F.attackers.reduce((s, b) => s + b.nominal, 0);
      for (const b of F.attackers) b.order({ id: 'hold' });

      F.SZ = makeSiegeZones(rt, {
        msg: TEMPLE_MSG, farInterval: 0.5,
        unitFilter: (u) => u.hp > 0 && !u.dying && !u.rearWound,
        zones: [{ id: 'hondo', name: '本堂', test: C.kuruwa.hondo.test, pos: hondoC, need: 1, hold: 8, start: ZONE_STATE.FRIEND }],
        friendTeam: 0, enemyTeam: 1,
        noReinforce: () => true,
      });
      yield 1; F.DA = makeDefenseAI(rt, {
        posts: [{ id: 'hondo', butai: F.ikkoMain, at: hondoC, ambush: false }, { id: 'valley', butai: F.ikkoAmbushD, at: { x: 28, z: -66 }, ambush: true, revealRange: 20 * nightAccuracyMult(W) }],
        reserves: [F.ikkoBow],
        fallback: { x: okuC.x, z: okuC.z },
      });
      // 攻め手（村で勢揃いしてから、参道・谷の道を本堂まで歩く＝攻め手の assault() と同じ setRoute／tickRoutes を使う。
      // 門は槍の先手が破る。谷の別手は決めた道から進む。
      rt.after(10, () => {
        if (F.ending) return;
        F.odaMain._routeGate = F.odaGun._routeGate = F.gateSomon.struct;
        F.odaMain.assault = () => F.odaMain._routeGate.alive ? F.odaMain._routeGate : null;
        for (const b of [F.odaMain, F.odaGun]) setRoute(b, OUTER_ROUTE, true);
        setRoute(F.odaFlank, [...VALLEY_ROAD]);
      });

      const n = RANKS[rt.G.rank].squad || 0;
      yield 1; rt.makeSquad({ x: hondoC.x + 4, z: hondoC.z + 4 }, Math.PI, [{ kind: 'spear', n }]);

      rt.world.setTime('night', true);
      templeNightLights(true);
      rt.setPhase('brief');
      rt.obj('main', '本堂を守り、寄せ手を押し返せ（もしも）', 'main');
      templeSay(rt, '大滝寺の衆徒', `${nm(rt)}、山門を固めよ。織田勢を本堂へ通すな`, 5);
      rt.marker('main', hondoC, '本堂', { red: false });

    }
    // 山道の槍は縦列、鉄砲は横列。攻守を替えても既存の隊と下知を保つ。
    for (const b of F.attackers) b.setForm('column');
    yield 1; for (const b of F.defenders) b.setForm(b.kind === 'gun' || b.kind === 'bow' ? 'line' : 'yari');
    F.reserve.setForm('yari');
    if (F.mode === 'attack' && !rt.G.lord) {
      const routes = [{ id: 'localFront', x: -4, name: '参道から先手に続け', pts: SANDO }, { id: 'localValley', x: 2, name: '右の谷道で別手に続け', pts: VALLEY_ROAD }, { id: 'localForest', x: 8, name: '左の森道で別手に続け', pts: FOREST_ROAD }];
      for (const route of routes) rt.addInteract(route.id, { x: route.x, z: VILLAGE.z + 2 }, route.name, () => {
        if (F.ending || rt.over || !rt.player.u.alive || F.step > 1) return;
        F.localRoad = route.pts; F.localRoadI = 0; F.localPoint = { x: route.pts[0][0], z: route.pts[0][1] };
        for (const q of routes) rt.uninteract(q.id);
        rt.marker('localRoad', () => F.localPoint, '先手に続く道'); templeSay(rt, '組頭', route.name + '。外堂で落ち合え', 4);
      }, { r: 2.8, hold: 1 });
    }
    yield 1; for (const b of F.roadWaves || []) if (b.real) b.real.siegeAI = true;
    const gun = F.ikkoHondoBow || F.ikkoBow;
    if (gun) gun.setForm('line');
    prepareGateWorkers(rt);
    bakeTempleWood(rt);
    // 12/18 03 UTC クラウドか（重さ・開戦 2.4秒／5.2秒に nearflagtempleMoonFlag の描き方が 41〜42ms で組まれていた）：月の縁の旗は戦の一コマ目から
    //   付けていたため、支度の近い布の見本（humans_prepare.js NFPREP）に載らなかった。支度の前に味方の旗へ先に付けておく（?k1218ikf=0 で前）
    if (typeof location === 'undefined' || !/[?&]k1218ikf=0(&|$)/.test(location.search)) {
      for (const u of rt.army.units) if (u.team === rt.player.u.team) { F.lightFlag(u.flag, u.look?.flag); F.lightFlag(u.standardFlag); }
    }
  },

  // ① 物見を先に出し、作戦に応じて参道（表）・谷の道に分かれる（木ノ芽峠 b_kinome.js F9 と同じ三択）
  assault(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    if (F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 1; F.assaultT = rt.t; F.stepT = rt.t;
    F.watchNext = 0; F.watchAt = rt.t;
    rt.setPhase('climb');
    rt.marker('approach', { x: 0, z: -150 }, '里を抜け、参道へ'); F.approachShown = true;
    rt.unmark('main');
    rt.banner('麓から寄せる', '惣門を破り、外堂へ入る');
    templeSay(rt, '組頭', '声を落とせ。竹束に続いて惣門へ寄れ', 4);
    rt.obj('main', IKKO_GOALS[0], 'main');
    rt.marker('path', () => templeTaskPoint(rt), () => F.gateSomon.struct.alive ? templeGateLabel(rt, templeTabaFollow(rt) ? '竹束の後ろへ' : templeGateEntry(rt) ? '竹束の間を通る' : '惣門を破る') : F.hallEntry ? F.hallEntry.returning ? '参道へ戻る' : '外堂への参道' : F.hallFoe && siegeFighter(F.hallFoe) ? F.hallExit ? '堂を出て、残る敵へ' : F.hallDoor ? '堂の戸口へ' : F.hallAround ? '堂の脇を回る' : '外堂の敵へ' : '外堂へ', { groundGuide: true });
    setRoute(F.scout, [[20, -150], [24, -106]]);
    const strat = F.strategy = F.strategy || 'valley';
    F.mainSpear._routeGate = F.mainGun._routeGate = F.gateSomon.struct;
    F.mainSpear.assault = () => F.mainSpear._routeGate.alive ? F.mainSpear._routeGate : null;
    F.flankSpear.assault = () => F.flankSpear._routeGate?.alive ? F.flankSpear._routeGate : null;
    gateWork(rt, F.gateSomon.struct, GATE_SOMON);
    // 11/18 20:15 UTC 持ち主（act bot 2012：山狩りの間に先手の槍は参道の z−126 まで上がっていたのに、
    //   寄せの道が z−150 から始まるので十二m 下って戻り、竹束が惣門へ着くまで二十秒余り無駄にした）。
    //   もう過ぎた道の点は飛ばす（組の今の所が次の点に近い間は、前の点を捨てる）。
    setRoute(F.mainSpear, templeRouteAhead(F.mainSpear, OUTER_ROUTE), true);
    // 講堂（東の十一歩）と倉（東の七歩）を避け、参道の内側へ据える。
    setRoute(F.mainGun, templeRouteAhead(F.mainGun, [...OUTER_ROUTE.slice(0, -1), [-3, -60]]), true);
    const flank = strat === 'front' ? OUTER_ROUTE : strat === 'forest' ? FOREST_ROAD.slice(0, 3) : VALLEY_ROAD.slice(0, 3);
    for (const b of [F.flankSpear, F.flankBow]) {
      b._routeGate = strat === 'front' ? F.gateSomon.struct : null;
      const stand = b === F.flankBow ? [-9, -55] : [6, -47];
      // 別手は坊と倉を横切らず、北の柵の口から中央の参道へ回る。
      const entry = strat === 'forest' ? [[-20, -38], [-20, -26], [-3, -30]]
        : [[16, -26], [3, -30]];
      setRoute(b, strat === 'front' ? [...flank.slice(0, -1), stand] : [...flank, ...entry, stand], true);
    }
    // 11/19 08:40 UTC 持ち主（描かずの記録 135〜175秒：谷筋へ回る手（弓）の行き先は谷道 (34,-104)→(28,-62) へ進むのに、
    //   兵は参道 (-4,-120) で惣門前の見張りを射続けて一歩も谷へ向かわず、竹束の押しの時切れで惣門の前に据えられた。
    //   外堂の横を突く別手が谷に一度も現れない）：谷筋・森へ回る間は弓を射させず（間近の敵だけ）、谷の道の三つ目の点を過ぎたら射させる。
    if (strat !== 'front' && F.flankBow.real) { F.flankBowFire = F.flankBow.real.fire; F.flankBow.real.fire = false; F.flankBowMarch = true; }
    templeSay(rt, '組頭', strat === 'front' ? '槍は参道へ。鉄砲は後ろから門前を狙え' : strat === 'forest' ? '別手は左の森へ。外堂の横を突け' : '物見は先へ。別手は右の谷から外堂を突け', 4);
    rt.marker('gezan', OUTER_POS, '外堂の守り', { red: true });
  },

  // 火は到達してから。麓にいるうちに離れた堂を燃やさない。
  burn(rt, id, s) {
    if (!s.alive || s.fireF || rt.__fireZones[id]) return;
    let reached = false;
    for (const u of rt.army.units) {
      if (u.alive && u.team === 0 && !u.fleeing && !u.noTarget && !u.isStruct &&
          Math.hypot(u.pos.x - s.x, u.pos.z - s.z) < (s.solidR || s.r || 3) + 2 &&
          !rt.army.wallBetween(u.pos, -1, s)) { reached = true; break; }
    }
    if (!reached) return;
    s.burn = Math.max(s.burn || 0, 2);
    rt.army.igniteStruct(s, s);
    if (!s.fireF) return;
    rt.__fireZones[id] = true;
    battleEvent(rt, EVENT_FIRE_START, s, null, 1, true, `${s.name}に火の手。守りが山の上へ退く`);
  },

  // 見張りに見つかる→鐘（ringBell）→寺内が警戒。潜入から戦いへ変わる一度きりの出来事
  alarm(rt) {
    const F = rt.flags;
    if (F.alarmed) return;
    F.alarmed = true;
    resetTempleSpeech(rt);
    F.quiet = false;
    ringBell(rt, F.shoroStruct);
    rt.banner('鐘が鳴る', '警鐘が響く。衆徒が門を固める');
    templeSay(rt, '大滝寺の衆徒', '寄せ手じゃ！　門を固めよ！', 3.5);
    // 潜入中には鳴らさず、見つかった時に初めて寄せ手が合図と鬨で応じる。
    if (F.mode === 'attack') {
      templeSignal(rt, F.mainSpear, 'sig_susume');
      templeSay(rt, '組頭', '鬨を上げよ！　竹束に続け！', 4);
      if (F.step === 1) rt.obj('main', IKKO_GOALS[0], 'main', true);
      const epoch = F.speechEpoch;
      rt.after(2, () => {
        if (!F.ending && !rt.over && rt.player.u.alive && epoch === F.speechEpoch)
          templeSignal(rt, F.mainSpear, 'toki', .65);
      });
    }
    for (const b of F.defenders) if (b.real) b.real.morale = Math.min(100, b.real.morale + 8);
  },

  // 区域の確保だけでは終わらない。自分も次の印へ進む。
  onZoneFall(rt, id) {
    const F = rt.flags;
    if (F.mode !== 'attack' || F.ending) return;
    const z = F.SZ.byId[id];
    if (!z || z.owner !== ZONE_STATE.FRIEND) return;
    if (id === 'gezan' && !F.gezanFell) {
      F.gezanFell = true;
      rt.unmark('gezan');
    }
  },

  nextAttack(rt, step) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || step <= F.step) return;
    // 惣門・山門・本堂に続き、奥の院の山狩りまで果たして終える。
    if (step === 4) {
      // 11/28 23:45 UTC クラウド 越前一向の持ち主（K582 一戦の長さ：act bot 携帯 2329 三本とも奥の院の段が百五十三秒）：段の送り（ikStepMax・五分過ぎ七十秒、六分過ぎ四十五秒）は
      //   ここへ来ても、締めは固定の百五十秒を見ていて、残党の二の手の後も段が百五十秒まで延びた → 締めも戦の経った時に合わせる（残党二手と戦う間に三十秒を足す）
      if (rt.t - F.stepT > ikStepMax(rt) + 30) { this.win(rt, true); return; }
      // 奥の院を先に取っても、山道の守りが着いただけでは終戦にしない。
      // 三組とも退け、本堂の焼き討ちを見る間を残す。奥山道を守る経路と同じく四分未満では終えない。
      // 制圧済みの堂へ残兵が戻っても、全滅を待たない。
      // 敵に堂を奪い返された時は、守りを取り戻してから終える。
      if (TEMPLE_HALL_IDS.some((id) => F.SZ.byId[id].owner !== ZONE_STATE.FRIEND)) return;
      if (IK_OKU.blockWin(rt)) return;   // 森の残党の斬り込みを崩すまで（echizen_ikko/okunoin.js）
      if (rt.t < 240 || rt.t - F.stepT < 15 || F.huntWavesPending > 0 || F.roadWaves.some((b) =>
        !b.real?.routed && (b._route && b.aliveNominal() > 0 || b.aliveNominal() > b.nominal * 0.3))) return;
      this.win(rt, true); return;
    }
    // 11/18 16:20 UTC クラウドか（【難】山門の口で本人が北へ抜けられない・ledger 908）：act bot 1601 で山門の段が上限（150秒）で
    //   奥の院の段へ送られた時、山門は打たれず hp180 のまま残り、本人は門の扉の前 (0,-6) で「建物や柵」に当たって
    //   百五十秒左右に揺れ続けた（掛矢組の救いは段が変わると止まる）。段を送る時、まだ立つ門は掛矢組が破った事にする。
    for (const [need, gate, word] of [[2, F.gateSomon, '惣門'], [3, F.gateSanmon, '山門']]) {
      const st = gate?.struct;
      if (step < need || !st?.alive) continue;
      rt.say('組頭', `${word}が破れたぞ！　掛かれ！`, 3.4);
      rt.army.damage(st, (st.hp + 1) / Math.max(0.05, 1 - (st.armor || 0)), rt.player.u, { kind: 'ram' });
    }
    F.step = step; F.stepT = rt.t; F.retreatWarned = false;
    F.hallEntry = null; F.hallEntryAt = 0; F.hallFoe = null; F.hallDoor = false;
    resetTempleSpeech(rt);
    rt.unmark('path');
    if (step === 2) {
      this.burn(rt, 'gezan', F.gezanKuraStruct);
      rt.setPhase('sanmon');
      F.target = GATE_SANMON;
      gateWork(rt, F.gateSanmon.struct, GATE_SANMON);
      templeSignal(rt, F.mainSpear, 'sig_susume');
      rt.obj('main', IKKO_GOALS[2], 'main', true);
      rt.marker('path', () => templeTaskPoint(rt), () => F.gateSanmon.struct.alive ? templeGateLabel(rt, '山門を破る') : F.hallEntry ? F.hallEntry.returning ? '参道へ戻る' : '本堂への参道' : F.hallFoe && siegeFighter(F.hallFoe) ? F.hallExit ? '堂を出て、残る敵へ' : F.hallDoor ? '堂の戸口へ' : F.hallAround ? '堂の脇を回る' : '本堂の敵へ' : '本堂へ', { groundGuide: true });
      // 史実：十五日の夜、府中の龍門寺に夜襲と火。背後を突かれた一揆は崩れた。
      rt.world.setTime('night', true);
      templeNightLights(true);
      rt.banner('その夜、山門へ夜討ち', '篝火の下、石段を上る');
      templeSay(rt, '組頭', '槍を揃え、石段の上の山門へ掛かれ！', 4);
      for (const b of [F.mainSpear, F.mainGun, F.reserveSent ? F.rearSupport : null]) {
        if (!b) continue;
        b._routeGate = F.gateSanmon.struct;
        // 遅れた槍・鉄砲も惣門と参道を順に通す。外堂からの経路だけに替えると、
        // 麓から切岸へ直進して止まる。既に通った点には引き返させない。
        const road = SANDO.slice(1);
        if (b === F.mainGun) road[road.length - 1] = [0, 8];
        let i = 0;
        while (i < road.length - 1 && road[i][1] < b.pos.z - 4) i++;
        setRoute(b, road.slice(i), true);
      }
      setRoute(F.scout, [...OUTER_ROUTE.slice(1, 3), [8, -46]], true);
      const route = F.strategy === 'front' ? INNER_ROUTE : F.strategy === 'forest' ? FOREST_ROAD.slice(3) : VALLEY_ROAD.slice(3);
      for (const b of [F.flankSpear, F.flankBow]) {
        b._routeGate = F.strategy === 'front' ? F.gateSanmon.struct : null;
        // 先手が外堂を取っても、別手はまだ谷や森の曲がりを登っている。
        // 次の道との合流点まで、未通過の点を残して切岸への直進を防ぐ。
        const from = Math.max(0, (b._i || 1) - 1);
        const join = b._route?.findIndex((p, i) => i >= from && p[0] === route[0][0] && p[1] === route[0][1]) ?? -1;
        const approach = join >= from ? b._route.slice(from, join) : [];
        setRoute(b, [...approach, ...route], true);
      }
      F.reserve.order({ id: 'hold', form: 'yari' });
      rt.marker('hondo', INNER_POS, '本堂の守り', { red: true });
    } else if (step === 3) {
      rt.setPhase('oku');
      F.target = OKU_POS;
      rt.unmark('hondo');
      rt.obj('main', IKKO_GOALS[4], 'main', true);
      rt.marker('path', () => templeTaskPoint(rt), () => F.hallEntry ? F.hallEntry.returning ? '参道へ戻る' : '奥の院への参道' : F.hallFoe && siegeFighter(F.hallFoe) ? F.hallExit ? '堂を出て、残る敵へ' : F.hallDoor ? '堂の戸口へ' : F.hallAround ? '堂の脇を回る' : '奥の院の敵へ' : '奥の院へ', { groundGuide: true });
      rt.banner('山狩り', '奥の院の森へ逃げた一揆を狩り出す');
      IK_OKU.onOku(rt);   // 本堂の衆徒は森へ散る・本人は息を整える（echizen_ikko/okunoin.js）
      // 12/25 17:15 UTC クラウド 越前一向の持ち主（act bot 1706：本堂の段の終わりに命二割七分・息3 のまま奥の院の段へ入り、森から下りた奥の院の衆徒六人に
      //   本堂の東の縁 (21,−3) で囲まれ、308秒で倒れて戦が終わった。「息を整える」は札の上だけで、命も息も戻していなかった）：
      //   段の変わり目に一度だけ、命を四割五分・息を六割まで戻す（それより多ければそのまま・敵と兵の数は同じ）。?k1225ikob=0 で前
      if (!/[?&]k1225ikob=0(&|$)/.test(globalThis.location?.search || '')) {
        const mu = rt.player?.u, pl = rt.player;
        if (mu?.alive && mu.hp < mu.maxHp * 0.45) mu.hp = mu.maxHp * 0.45;
        if (pl && pl.maxSta && pl.sta < pl.maxSta * 0.6) pl.sta = pl.maxSta * 0.6;
      }
      templeSay(rt, '組頭', `${nm(rt)}、本堂を焼け。敵を奥の院の森へ追え`, 4);
      rt.after(4.5, () => templeSay(rt, '滝川一益', '山へ逃げた者を残らず狩り出せ。上様の御下知じゃ', 4));
      // 山道の守り（奥へ逃げた一揆）が奥の院の森から下りて来て、先手とぶつかる。目標に書いた敵を必ず出す。
      F.huntWavesPending = 0;
      for (const [i, b] of (F.roadWaves || []).entries()) {
        if (!b || b.aliveNominal() <= 0 || b.real?.routed) continue;
        // 合図の時刻までは森の持ち場に残す。先に崩れて山狩りから消えない。
        F.huntWavesPending++;
        rt.after(2 + i * 6, () => {
          F.huntWavesPending--;
          if (!F.ending && !rt.over && !b.real?.routed && b.aliveNominal() > 0) {
            if (b.real) { b.real.stay = false; b.real.noRout = false; }
            b._nightReleased = true;
            setRoute(b, [[OKU_POS.x + (i - 1) * 4, OKU_POS.z]], false);
          }
        });
      }
      this.burn(rt, 'hondo', F.hondoStruct);
      //   15:45 同じ持ち主（act bot 1523：406秒 奥の院の段で滝川の鉄砲五人が石段の下 (-1,-42) に重なって止まる★★）：先手の槍・鉄砲も同じく参道を順に通す。
      const okuRoad = (b, tail) => {
        const road = [...SANDO.slice(1, -1), ...tail];
        let i = 0;
        while (i < road.length - 1 && road[i][1] < b.pos.z - 4) i++;
        setRoute(b, road.slice(i), true);
      };
      okuRoad(F.mainSpear, BOT_OKU_ROUTE);
      // 11/28 15:35 UTC クラウド越前一向（act bot 1517：416秒 奥の院の段で麓の後備え七人が外堂の東 (16,-54) に重なって止まる★★）：
      //   遅れて外堂に残った後備えは、山門の段と同じく参道を順に通す（奥の院の点へ直に向けると切岸で止まる）。通った点には引き返させない。
      if (F.reserveSent) okuRoad(F.rearSupport, BOT_OKU_ROUTE);
      okuRoad(F.mainGun, [[0, 20], [0, 36], [0, 43]]);
      // 本堂を先手が取っても、別手はまだ谷道を登っていることがある。
      // 未通過の曲がりを捨てると、平場の切岸へ直行して一団が詰まる。
      const flankRest = F.flankSpear._route?.slice(Math.max(0, F.flankSpear._i - 1)) || [];
      // 東の坊（10,49）を横切らず、中央の石段から北側へ回る。
      setRoute(F.flankSpear, [...flankRest, ...BOT_OKU_ROUTE, [8, 55]], true);
      // 弓の別手は本堂、物見は外堂に残す。奥の院には槍の別手を残す。
      //   12/05 14:30 UTC クラウド 越前一向の持ち主（act bot 1413-3：奥の院の段で、まだ小山の南の足 (23,-92) にいた弓三人へ (8,8) を直に向け、
      //   小山と外堂の塀に阻まれて終わりまで百七十秒★）：槍の別手と同じく、まだ通っていない谷道の点を残してから本堂へ。
      const bowRest = F.flankBow.pos.z < -40 ? (F.flankBow._route?.slice(Math.max(0, F.flankBow._i - 1)) || []).filter((p, i, a) => !(i && p[0] === a[i - 1][0] && p[1] === a[i - 1][1])) : [];
      setRoute(F.flankBow, [...bowRest, [8, 8]], true);
    } else if (step === 4) {
      rt.setPhase('mountainRoad');
      F.target = OKUYAMA;
      rt.obj('main', '奥山道へ進み、道を塞げ', 'main');
      rt.marker('path', OKUYAMA, '奥山道の旗へ行く', {});
      templeSay(rt, '組頭', '奥山道を塞げ。敵が引き返してくるぞ', 4);
      // 本堂まで来た後備えも先手に続く。置き去りにすると、先手が減った時に道の三人が集まらない。
      for (const b of [F.mainSpear, F.mainGun, F.reserveSent ? F.rearSupport : null]) {
        if (b) setRoute(b, OKU_ROAD.slice(1), true);
      }
      for (const b of [F.flankSpear, F.flankBow, F.scout]) if (!b._route) b.order({ id: 'hold' });
      templeSay(rt, '組頭', '物見は外堂、弓は本堂を守れ。別手の槍は奥の院へ', 4);
      battleEvent(rt, EVENT_RETREAT, OKU_POS, F.ikkoOkuLast.real, 1, true, '寺の守りが山道へ退く');
      F.ikkoCounter.order({ id: 'hold' });
    } else if (step === 5) {
      rt.setPhase('roadHold');
      F.holdT = 0;
      // 早く登り切っても、開戦から四分になるまで山道を守る。敵と味方の条件は省かない。
      F.roadHoldSeconds = Math.max(rt.t > 330 ? 45 : ROAD_HOLD, Math.ceil(240 - rt.t));   // 11/21 持ち主：五分半を過ぎて着いたら守りは四十五秒（長さ 7分越えの直し）
      // kaito 10/31：山道の守りと後備え二組を三十秒ずつ分けない。一つの群れで一斉に山から攻め返す。
      F.roadWaveNext = 1; F.roadWaveAt = rt.t + 2;
      rt.obj('main', IKKO_GOALS[4], 'main', true);
      rt.objProgress('main', '奥山道を守れ。敵が来たら押し返せ');
      rt.marker('path', () => templeWay(rt.army, rt.player.u, OKUYAMA), '奥山道を守る');
      rt.banner('山道の旗を守る', '山から戻る敵を止める');
      templeSay(rt, '組頭', '奥山道で迎え撃つぞ。深追いするな', 4);
      for (const b of [F.mainSpear, F.mainGun, F.reserveSent ? F.rearSupport : null]) {
        if (!b) continue;
        setRoute(b, [[OKUYAMA.x + (b === F.mainGun ? 5 : -3), OKUYAMA.z - (b === F.mainGun ? 7 : 3)]], true);
      }
      // 通常の突撃は敵を探す下知で、指定地点までの行軍にはならない。道へ寄せてから斬り込む。
      F.ikkoCounter._nightReleased = true;
      setRoute(F.ikkoCounter, [[OKUYAMA.x, OKUYAMA.z]]);
      templeSay(rt, '組頭', '先手、集まれ。槍は道へ、鉄砲は後ろへ', 4);
    }
  },

  win(rt, hondo = false) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    resetTempleSpeech(rt);
    for (const s of F.paperWorks) { rt.unmark('paper' + s.name); rt.uninteract('paper' + s.name); }
    rt.setPhase('end');
    rt.unmark('localRoad'); rt.unmark('approach');
    for (const id of ['localFront', 'localValley', 'localForest']) rt.uninteract(id);
    rt.objProgress('main', ''); rt.uninteract('templeGate');
    for (const id of ['main', 'gezan', 'hondo', 'path', 'oku', 'road']) rt.unmark(id);
    // 結果の札の「〜を果たした」は、右上の最後の目標と同じ字にする（途中の待ちの一行を残さない）。
    if (F.mode === 'attack') rt.obj('main', IKKO_GOALS[IKKO_GOALS.length - 1], 'main', true);
    rt.objDone('main');
    rt.tracker.main = true;
    const what = hondo ? '大滝寺の本堂を焼き、奥の院の一揆を狩り出した' : '大滝寺の堂と山道を押さえた';
    rt.award((t) => { t.main = true; t.special = { label: what, pts: 22 }; }, what);
    sfx('kane', 0.5);
    rt.banner('大滝寺の山狩り、終わる', '手負いを連れて麓へ戻る');
    // 12/11 kaito 実機 16「まだ目の前に敵がたくさんいるのに勝利」：勝ちの時に残る一揆勢は、武器を捨てて奥の山へ逃げ散る（目の前で突っ立たせない）
    for (const g of rt.army.groups || []) {
      if (g.team === rt.player.u.team || g.routed || !g.units?.some((q) => q.alive && !q.isStruct && !q.civ)) continue;
      g.routed = true; g.order = 'flee'; g.morale = 0; g.noRout = false; g.focus = null; g.fire = false; g.fleeDir = { x: 0, z: 1 };
      for (const q of g.units) if (q.alive && !q.isStruct) { q.fleeing = true; q.target = null; q.atk = null; q.swing = null; q.aiT = 0; }
    }
    // 11/1 kaito の紙：滝川一益の大滝寺の焼き討ち（史実）。堂に火を放ち、燃える寺で終わる。
    if (F.mode === 'attack') {
      for (const st of [F.hondoStruct, F.gezanKuraStruct]) if (st?.alive && !st.fireF) { st.burn = 3; rt.army.igniteStruct(st, st); }
      const hc = F.C?.kuruwa?.hondo?.centroid;
      if (hc) for (const [dx, dz, sz] of [[-11, -8, 3.4], [11, 6, 2.4], [-2, 10, 2]]) rt.world.addFire(hc.x + dx, hc.z + dz, { size: sz, blackSmoke: true });
      // 「物語の作り」の断りは戦の中に出さない（kaito 五-1）。言い伝えの断りは始まりの札と戦の後の史実（after_history.js）で。
    }
    templeSay(rt, '組頭', hondo ? '残党は府中の衆に任せよ。手負いを連れ、麓へ戻れ' : '道は守った。手負いを連れ、麓へ戻れ', 4);
    if (F.mode === 'attack') {
      // 余韻：燃える本堂の前で遅れて勝鬨、越前の制圧の知らせ（echizen_ikko/okunoin.js）
      IK_OKU.yoin(rt);
      rt.finish({}, IK_OKU.LEN);
    } else {
      rt.after(4, () => templeSay(rt, '組頭', '麓で人数を確かめよ。戦はまだ続くぞ', 4));
      rt.finish({}, 10);
    }
  },

  // 守る側は架空の援軍を出さず、実際に寄せ手を退けた時だけ局地の勝ち。
  defendWin(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    resetTempleSpeech(rt);
    rt.setPhase('end');
    rt.unmark('localRoad'); rt.unmark('approach');
    for (const id of ['localFront', 'localValley', 'localForest']) rt.uninteract(id);
    rt.objDone('main');
    rt.tracker.main = true;
    rt.objProgress('main', ''); rt.uninteract('templeGate');
    for (const id of ['main', 'gezan', 'hondo', 'path', 'oku', 'road']) { rt.unmark(id); rt.unzone(id); }
    for (const z of F.SZ.zones) rt.unzone(z.id);
    rt.award((t) => { t.main = true; t.special = { label: 'もしもの局地防衛で、大滝寺の寄せを退けた', pts: 22 }; }, '局地防衛・今の寄せを退けた');
    rt.banner('今の寄せを退けた', '本堂を守り抜いた（もしもの戦）');
    rt.finish({}, 10);
  },

  lose(rt, text) {
    if (!rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.hud.root.dataset.templeRetreat = '';
    resetTempleSpeech(rt);
    for (const s of F.paperWorks) { rt.unmark('paper' + s.name); rt.uninteract('paper' + s.name); }
    rt.setPhase('end');
    rt.unmark('localRoad'); rt.unmark('approach');
    for (const id of ['localFront', 'localValley', 'localForest']) rt.uninteract(id);
    rt.tracker.main = false;
    rt.objProgress('main', ''); rt.uninteract('templeGate');
    for (const id of ['main', 'path', 'gezan', 'hondo', 'oku', 'road']) rt.unmark(id);
    rt.banner('退き陣', text);
    // 札から鳴る共用の退き合図と重ねず、現場の隊の位置から一度だけ鳴らす。
    (rt.cueAt || (rt.cueAt = {})).nobiki = rt.t;
    templeSignal(rt, F.mode === 'attack' ? F.mainSpear : F.ikkoMain, 'sig_nobiki');
    rt.obj('main', F.mode === 'attack' ? '手負いを連れ、麓へ退け' : '奥山道へ退け', 'main', true);
    rt.objFail('main');
    templeSay(rt, F.mode === 'attack' ? '組頭' : '大滝寺の衆徒', F.mode === 'attack' ? '手負いを連れ、麓へ退け！' : 'ここは守りきれぬ。奥山道へ退け！', 4);
    // 結果の紙にも、門・堂・山道のどこで退いたかを残す。
    rt.finish({ failureReason: text }, 8);
  },

  update(rt, dt) {
    if (!rt.flags._ikFsInit) { rt.flags._ikFsInit = 1; this._ikFsOn = false; }
    // 12/23 09:50 UTC クラウド 越前一向の持ち主（act bot --mobile 0935：段2 惣門の五十秒で本人の討0・0939 では討7＝山狩りの間に門前の一揆勢十四人を
    //   先手の槍と矢が先に削り、本人が着いた時に残る数で斬り合いの有無が決まる）：門が立つ間、本人が門前の群れの二十五m 内へ来るまでは
    //   群れが本人でない者から受ける傷を二割に。来てからは五割（味方も手を貸すが、本人の前に相手が残る）。数と並びは変えない。?k1223igc=0 で前
    if (!IK_GC_OFF && rt.flags.ikkoGateCrowd) ikGateCrowdGuard(rt);
    // 12/19 03 UTC クラウド 越前一向の持ち主（act bot --mobile 0317：奥の院の段 896〜1380秒、本人が外堂の東の切岸 (35,-74)＝歩けない斜面に
    //   速さ0のまま四百八十秒立ち、囲んだ衆徒四十人も届かず斬り合い無しのまま時切れで〔失〕。共通の slideOffEdge は「歩こうとして二秒止まった時・二m 内の低い側」だけで、
    //   二m 内に低い歩ける所が無く、止まって構える間は掛からなかった）：歩けない所に三秒立ち止まったら、四m 内で一番近い歩ける所（段差二・五m 内・塀を挟まない）へ〇・二五秒で滑らせる
    if (!IK_EDGE_OFF) ikEdgeFree(rt, dt);
    // 12/11 kaito_play_1211 の30・31：麓の織田の塊（滝川・前田・金森・不破・府中三人衆の手）が参道を歩いて本人の後ろへ付いて来る（ally_follow.js）
    // 12/19 06:35 UTC クラウド 越前一向の持ち主（act bot 0623・0628：奥の院の段で本人が上り下りする間、付いて来る組は前の行き先へ歩き続けて本人から五十〜百五十m・四十五m 内の味方6〜23）
    //   → 奥の院の段（oku）だけ、歩いている組の行き先が本人から四十m より離れたら引き直す（ally_follow の rehome）。?k1219rh=0 で前
    if (!IK_1211_OFF && rt.flags.mode === 'attack') { IK_FOLLOW_OKU.rt = rt; allyFollowTick(rt, null, !IK_RH_OFF && rt.phase === 'oku' ? IK_FOLLOW_OKU : IK_FOLLOW); IK_FOLLOW_OKU.rt = null; }
    // 12/19 12:40 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 1224-2：奥の院の段の 621〜658秒、本人が山道 (-17,84) で
    //   「衆徒 山の西 上 二」「奥の院の衆徒」「山に潜む一揆の残党」に一人で囲まれ（囲）命 31→0 で倒れた＝三本に一本）：
    //   越前（木ノ芽）の木戸の段の和らげ（b_echizen.js の k1219ekd）と同じ型で、奥の院の段から後に限り、本人の十m 内の味方が三人より少なく
    //   六m 内に敵が四人より多い間だけ、本人の三十m 内に兵のいる一揆の組の刃を四割に（十二m 内の敵が六人より多い時も）（数と寄せは変えない・味方が寄れば元へ・?k1219iko=0 で前）
    if (!IK_OKU_LONE_OFF && rt.flags.mode === 'attack' && !(rt.flags._ikLoT > rt.t)) ikOkuLone(rt);
    // 12/19 05:40 UTC クラウド 越前一向の持ち主（続きの段の援け（oda_more2.js MORE2.echizen_ikko.aid）が段の場所に立ち、退いた本人から離れて味方0 のまま）：
    //   援けの組が本人から十二m より離れたら、三秒ごとに本人の所へ寄せて攻めさせる（逆寄せの間も）。?k1219ia=0 で前
    if (!IK_AIDF_OFF && rt.flags.dp && rt.t >= (rt.flags._ikAidT || 0)) {
      rt.flags._ikAidT = rt.t + 3;
      const g = rt.flags.dp.ctx?.aidG, P = rt.player?.u;
      if (g && g.count && !g.routed && P?.alive) {
        const c = g.center();
        if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 12) { g.anchor = { x: P.pos.x, z: P.pos.z }; g.order = 'attack'; g.seekRange = 30; g.calm = false; }
      }
    }
    // 12/12 07:15 UTC クラウド 越前一向の持ち主（act bot --mobile 0700・0706 の二本が奥の院の段で倒れた＝818秒の傷の七割が共通の K826『塀の裏の城方の鉄砲衆』（wall_volley.js）で、
    //   取った後の惣門・外堂の塀 (-4〜3,-18〜-27) から本人を撃ち続けた）：寺の下の構えを取った後（奥の院の段＝F.step 3 から）は塀の撃ち手を据え直さず、据えた組は山へ退かせる。?ik826=0 で前
    if (!IK826_OFF && rt.flags.mode === 'attack' && rt.flags.step >= 3 && rt._k826) {
      rt._k826.made = 3;
      for (const g of rt.army.groups) if (g.k826 && !g.routed && g.count) { g.order = 'flee'; g.routed = true; g.focus = null; rt.army.routStep?.(g, 0); }
    }
    // 12/05 08:45 UTC クラウド 越前一向の持ち主（K582 台帳②：act bot 0836-3 285秒 奥の院「続け」で組5人のうち後傷4★・0545 324秒 組13人のうち後傷9）：
    //   深手で列の後ろ七歩へ下がる間（十四秒・army_combat.js subFallBack）に号令が出ると、組の多くが戦列にいなかった。
    //   本人の「続け」「突撃」などの号令の時、命が四割半より多く三m 内に敵のいない下がりの者は、組頭の声で列へ戻る（越前の squadCallBack と同じく号令に添える）。
    if (rt.player && !rt.player._ikCallBack) {
      const cmd = rt.player.command?.bind(rt.player);
      if (cmd) {
        rt.player._ikCallBack = true;
        rt.player.command = (id, ...a) => {
          try {
            if (['follow', 'attack', 'focus', 'yari', 'rally'].includes(id) && rt.squad && !rt.over) for (const u of rt.squad) {
              if (!u.alive || u.isPlayer || !u.rearWound || u.fleeing || u.downed || u.dying || u.hp <= (u.maxHp || 100) * 0.45) continue;
              if (rt.army.nearestEnemy?.(u, 3)) continue;
              u.rearWound = null; u.subBack = false; u.target = null; u.atk = null; u.aiT = 0;
            }
          } catch (e) { /* 号令は通す */ }
          return cmd(id, ...a);
        };
      }
    }
    huntPlayer(rt, dt);
    ikLeaveHall(rt, dt);
    ikFleeUnstick(rt, dt);
    ikWakeBeside(rt);
    ikSquadNudge(rt, dt);
    ikFlankStray(rt, dt);
    ikStepSideSlide(rt, dt);
    ikFarBoxWay(rt);
    ikStackRespread(rt);
    if (rt.flags.step > 1) IK_GEZAN.tick(rt, null, null);   // 12/05 段1の後も、縁の下と潜り戸の衆徒を深手の本人から下げる
    ikFlankSpread(rt, dt);
    // K659 11/30 stall_kick 係 Mac：刈りは三秒ごとなので、その間の湧き（90〜100秒で六人）で mem_budget 300 --mobile の山 256。上限より八人下を狙い、山も 250 の内へ
    // K659 11/30 stall_kick 係 Mac：ikkoMemCap は荷を運ぶ者（porter・7人）を数えないが、携帯の本物の兵の山（mem_budget の peakU）には入る。開戦5秒で 252（荷7）＝荷の分も上限から引く
    // 12/12 クラウド 越前一向の持ち主（重さ）：荷を運ぶ者の数えを毎コマ全員から一秒ごとへ（荷の者は七人で増えない）
    if (rt.army && rt.t >= (rt.flags._ikPorterAt || 0)) { rt.flags._ikPorterAt = rt.t + 1; let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type === 'porter') n++; rt.flags._ikPorters = n; }
    ikkoMemCap(rt, dt, realCapOf(rt.def) - 8 - (rt.flags._ikPorters || 0));   // K564 11/28：記憶の多い携帯でも本物の兵を上限（250）の内へ（mem_budget --mobile 300秒の山 281 だった）
    // 11/18 ウ四：旗本の兵が army.update の中で持ち場の綱の外（80〜110m）へ一息に出る（act bot 大滝寺 193・234・304秒）。army.update の後でも綱の内へ収める。
    // 11/18 05:35 UTC 持ち主：旗本・後備えの備（mkB・本物7人）は遠くで軽い兵に替わり、近づくと軽い兵の居た所に本物を出し直す。
    //   その軽い兵が戦場の端の外 (-97〜-104,-235〜-244) にいて、出したての侍が端の外に立ち、次のコマに端 (-220) へ一息に15〜24m引き戻されていた
    //   （act bot 0508・0515・0520 の 180〜248秒。army.update の前後と筋書きの前後で位置を比べ、出し直しの時だけ外にいるのを確かめた）。出す時に端の内（±218）へ収める。
    if (!rt.flags.spawnInside && rt.army?.spawn) {
      rt.flags.spawnInside = true;
      const sp = rt.army.spawn.bind(rt.army), L = (rt.world?.def?.moveLim || 220) - 2;
      rt.army.spawn = (...a) => {
        const made = sp(...a);
        // K659 11/30 stall_kick 係 Mac：出し直しで一度に二十人ほど出て（開戦3〜6秒）三秒ごとの刈りの間に山 253。出した次のコマで刈る
        if (made && made.length) rt.flags._ikCapT = 0;
        for (const u of made || []) {
          if (!u?.pos || (Math.abs(u.pos.x) <= L && Math.abs(u.pos.z) <= L)) continue;
          u.pos.x = Math.max(-L, Math.min(L, u.pos.x)); u.pos.z = Math.max(-L, Math.min(L, u.pos.z));
          u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.mesh?.position.copy(u.pos);
        }
        return made;
      };
    }
    if (rt.flags.mode === 'attack' && !rt.flags.hatamotoLate && rt.army?.update) {
      rt.flags.hatamotoLate = true;
      const au = rt.army.update.bind(rt.army);
      rt.army.update = (...a) => {
        const r = au(...a);
        const hx = VILLAGE.x - 16, hz = VILLAGE.z + 7; // 持ち場は陣幕の前（下の綱と同じ・11/18 04:50）
        for (const u of rt.army.units) {
          if (u.team !== 0 || !u.alive || u.isPlayer || !u.pos || !ikHataG(u.group)) continue;
          const dx = u.pos.x - hx, dz = u.pos.z - hz, d = Math.hypot(dx, dz);
          // 遠くから途中で加わった侍は縁へ置かず、下の綱で走って戻す（11/18 04:55 持ち主）
          if (d > 56 && u._ikTethD != null && u._ikTethD <= 57) { u.pos.x = hx + dx / d * 55; u.pos.z = hz + dz / d * 55; }
          // 11/18 05:30 UTC 持ち主：±205 へ一コマで置いていたので、端 (-75,-223) の旗本の侍が (-75,-204) へ19m飛んだ（act bot 0508・0512 の 201〜210秒）。秒に八mで内へ歩かせる。
          const st = 8 * (+a[0] || 0.016);
          if (Math.abs(u.pos.x) > 205) u.pos.x -= Math.sign(u.pos.x) * Math.min(Math.abs(u.pos.x) - 205, st); if (Math.abs(u.pos.z) > 205) u.pos.z -= Math.sign(u.pos.z) * Math.min(Math.abs(u.pos.z) - 205, st);
        }
        return r;
      };
    }
    // 11/18 ウ四：印（外堂への参道など）に着いても6秒なにも起きない（act bot 大滝寺 345秒）。段ごとに一度、着いた所で組頭が声をかける。
    if (rt.flags.mode === 'attack' && rt.flags.step >= 1 && rt.flags.step <= 3 && rt.t >= (rt.flags.arriveSayAt || 0)) {
      rt.flags.arriveSayAt = rt.t + 1;
      const AS = rt.flags.arriveSaid || (rt.flags.arriveSaid = {});
      if (!AS[rt.flags.step]) { const tp = templeTaskPoint(rt), P = rt.player.u.pos; if (tp && Math.hypot(tp.x - P.x, tp.z - P.z) < 10) { AS[rt.flags.step] = 1; AS.at = rt.t; templeSay(rt, '組頭', rt.flags.step === 1 ? '竹束に続け。惣門から外堂へ進め' : rt.flags.step === 2 ? '組を揃え、石段から山門へ上れ' : '組を連れ、奥の院の森へ進め', 4); } }
      // 11/18 夜50-06（act bot 194秒 印「外堂へ」に二度目に着いて六秒なにも起きない）：同じ段の二度目からは、印に四秒立てば三十秒に一度、組頭が先の敵を指す
      // 12/12 19時 UTC クラウド持ち主（重さ）：二度目からの見回りは、毎秒 templeTaskPoint（戸口・石段の道の引き直し・一度に約4.5ms）を先に引いていた。
      //   本人が四秒止まり三十秒たった時だけ引く（印は毎コマ marker が同じ物を引くので、ここで先に引かなくても答えは同じ）。?apx ikArrive0 で前
      else { const P = rt.player.u.pos, S = AS.still || (AS.still = { x: P.x, z: P.z, t: rt.t });
        if (Math.hypot(P.x - S.x, P.z - S.z) > 2) { S.x = P.x; S.z = P.z; S.t = rt.t; }
        const old = typeof window !== 'undefined' && window.__apx?.ikArrive0, tp = old || (rt.t - S.t >= 4 && rt.t - (AS.at || 0) >= 30) ? templeTaskPoint(rt) : null;
        if (tp && Math.hypot(tp.x - P.x, tp.z - P.z) < 6 && rt.t - S.t >= 4 && rt.t - (AS.at || 0) >= 30 && !rt.army.nearestEnemy?.(rt.player.u, 12)) { AS.at = rt.t; templeSay(rt, '組頭', rt.flags.step === 1 ? '外堂の陰に敵がおる。脇へ回れ' : rt.flags.step === 2 ? '本堂の庭へ進め。残る衆徒を押し返せ' : '奥の院の森へ分け入れ。残党を狩り出せ', 4); } }
    }
    ikSquadSteady(rt, dt);
    ikSquadMend(rt, dt);
    // 11/22 05:55 UTC クラウド 越前一向の持ち主（K582：信長で出陣の act bot 6回とも 213〜336秒で「倒れた」＝命は八十余り、
    //   旗本の鉄砲百人のうち八十八人が谷の伏兵・外堂の守りに討たれ lord.js の「本陣崩る」で負け）：山狩りの旗本は具足の固い馬廻。命を倍にする（一度だけ）
    if (rt.lord && !rt.flags._ikHataHp && rt.squad?.length > 20) {
      rt.flags._ikHataHp = true;
      for (const u of rt.squad) if (u.alive && !u.isPlayer) { u.maxHp *= 2; u.hp *= 2; }
      // 11/22 06:35 UTC 同じ持ち主（命を倍にした後も act bot で旗本百のうち二十六人が外堂の守り（薙刀）との斬り合いで討たれ、奥の院の段で十五を切って負け）：
      //   旗本の組は斬り合いの傷を四割に（g.defMult。鉄砲の撃ち合い・矢の傷はそのまま）
      for (const g of rt.squadGroups || []) g.defMult = Math.max(g.defMult || 1, 2.5);
    }
    // 11/22 10:30 UTC クラウド 越前一向の持ち主（K582：今の main で信長の版 act bot 3本のうち1本が 478秒 奥の院で倒れた。
    //   「続け」の組十三人は 291秒に皆 逃げ、信長は (3〜27,-7〜-10) で「衆徒 山の東 上 一・二」に一人で囲まれ足軽の傷183）。
    //   越前（b_echizen.js の 06:30 の直し）と同じく、信長で遊ぶ時、旗本の中ほどが四十m より後ろの間だけ、本人の三十m 内の衆徒の刃を四割に
    //   （六m 内に七人より多い時は二割半）。数と寄せは変えない。旗本が追いつけば元へ。ほかの倍率（惣門の群れ・物見・新手）は元の値に掛ける
    // 11/28 06:45 UTC 同じ持ち主（K582：足軽の版 act bot 携帯 3本のうち2本が倒れた。238秒 外堂で薙刀と矢に削られ・387秒 奥の院で外堂の守り（薙刀）に三十秒で命百→零）：
    //   足軽の版にも同じ手当てを当てる。組の中ほどが四十m より後ろか、本人の六m 内に敵が七人より多い時だけ（数と寄せは変えない）
    if (rt.player?.u?.pos && !(rt.flags._ikLoneT > rt.t)) {
      rt.flags._ikLoneT = rt.t + 1;
      const pu = rt.player.u;
      let sx = 0, sz = 0, n = 0;
      for (const q of rt.squad || []) if (q.alive && !q.isPlayer && !q.fleeing) { sx += q.pos.x; sz += q.pos.z; n++; }
      let e6 = 0;
      if (pu.alive) for (const q of rt.army.units) if (q.alive && q.team === 1 && !q.isStruct && Math.abs(q.pos.x - pu.pos.x) < 6 && Math.abs(q.pos.z - pu.pos.z) < 6) e6++;
      const lone = pu.alive && (n === 0 || Math.hypot(sx / n - pu.pos.x, sz / n - pu.pos.z) > 40 || (!rt.lord && e6 > 6));
      const k = e6 > 6 ? 0.25 : 0.4;
      for (const g of rt.army.groups) {
        if (g.team !== 1) continue;
        const near = lone && g.units.some((q) => q.alive && Math.abs(q.pos.x - pu.pos.x) < 30 && Math.abs(q.pos.z - pu.pos.z) < 30);
        if (near && !g._ikLone) g._ikLone = g.dmgMult ?? 1;
        if (near) g.dmgMult = g._ikLone * k;
        else if (g._ikLone) { g.dmgMult = g._ikLone; g._ikLone = 0; }
      }
    }
    // 11/17 クラウドあ：戦場の端（moveLim 220）の外へ押された兵を枠の内へ引き戻す（act bot 大滝寺『戦場の外に出た』(-166,-262) 186秒・一息で42m 飛ぶ）
    { const L = (rt.world?.def?.moveLim || 220) - 2; for (const u of rt.army.units) { if (!u.alive || u.gone || !u.pos || u.isPlayer) continue; if (Math.abs(u.pos.x) > L) u.pos.x -= Math.sign(u.pos.x) * Math.min(Math.abs(u.pos.x) - L, 8 * dt); if (Math.abs(u.pos.z) > L) u.pos.z -= Math.sign(u.pos.z) * Math.min(Math.abs(u.pos.z) - L, 8 * dt); } }
    // 11/18 04:50 UTC 持ち主：上の引き戻しは一コマで縁へ置いていたので、端の外 (-112,-239) へ逃げた侍が組に戻る時に23m飛んだ（act bot 0438）。秒に八mで内へ歩かせる（四十m/秒では早回しの bot で一コマ13m 動いた・0443）。
    // 11/17 ウ四：麓の陣所の旗本（hold）が持ち場 (-16,-200) から80m西南 (-96,-233) まで流れ、戦場の端で引き戻されて一息に15m飛ぶ（act bot 大滝寺 299秒）。持ち場から30m離れたら下知を打ち直して歩いて戻す。
    if (rt.flags.mode === 'attack' && rt.flags.reserve?.real && rt.t >= (rt.flags.reserveHomeAt || 0)) {
      rt.flags.reserveHomeAt = rt.t + 2;
      const R = rt.flags.reserve, an = R.real.anchor, hx = VILLAGE.x - 16, hz = VILLAGE.z + 7; // 11/18 04:50 持ち主：持ち場は陣幕の前。幕の間 (-16,-200) へ戻すと七人が右の幕の内 (-10,-200) に重なって止まった（act bot 0426 217秒）
      if (an && R.real.order === 'hold' && !R.real.routed && (Math.hypot(R.pos.x - hx, R.pos.z - hz) > 30 || Math.hypot(an.x - hx, an.z - hz) > 12)) { an.x = hx; an.z = hz; R.order({ id: 'move', to: { x: hx, z: hz }, form: 'yari' }); R._homeBack = true; }
      else if (R._homeBack && Math.hypot(R.pos.x - hx, R.pos.z - hz) < 8) { R._homeBack = false; R.order({ id: 'hold', form: 'yari' }); }
    }
    // 同じ件：組は戻っても、侍の一人二人が敵を追って80m先まで流れる。持ち場から40m離れた兵は、毎コマ四歩の速さで歩いて戻す（一息に飛ばさない）。
    if (rt.flags.mode === 'attack') {
      const hx = VILLAGE.x - 16, hz = VILLAGE.z + 7;
      for (const u of rt.army.units) {
        if (u.team !== 0 || !ikHataG(u.group)) continue;
        if (!u.alive || u.gone || u.dying || u.isPlayer || !u.pos) continue;
        // 11/18 ウ四：逃げ出した旗本の兵も持ち場の綱から外さない（逃げて80m先の戦場の端へ流れ、引き戻されて一息に飛ぶ・大滝寺 159秒 (-95,-224)→(-70,-211)）
        // 11/18 03:45 UTC 持ち主：逃げた旗本の侍は上の引き戻しから外れ、遠景の逃げ先 (-154,-247) まで流れて戦場の外に出た後、逃げが解けた時に55mの縁へ一息に83m飛んだ（act bot 0316・0336）。
        //   麓の陣所の旗本は持ち場の四十m より遠くへは逃げず、そこで踏み止まって歩いて戻る。
        if (u.fleeing) { if (Math.hypot(hx - u.pos.x, hz - u.pos.z) <= 40) continue; u.fleeing = false; u.target = null; u.aiT = 0; }
        const dx = hx - u.pos.x, dz = hz - u.pos.z, d = Math.hypot(dx, dz);
        if (d > 40) { const st = Math.min(d - 39, (d > 60 ? 12 : 4) * dt); u.pos.x += dx / d * st; u.pos.z += dz / d * st; }
        // 11/18 04:45 UTC 持ち主：逃げて戦場の端 (-97,-234) まで流れた他の組の侍が、途中から旗本の組に加わると、初めて綱に掛かったコマに55mの縁へ一息に26〜66m飛んでいた
        //   （act bot 0347・0419・0430：位置の書き換えを罠で追い、この行だけが動かしていたのを確かめた）。前のコマに縁の内にいた者だけを縁で止め、遠くから加わった者は走って戻す。
        const wasIn = u._ikTethD != null && u._ikTethD <= 57;
        if (d > 55 && wasIn) { u.pos.x = hx - dx / d * 55; u.pos.z = hz - dz / d * 55; } // 毎コマ引くので一息の飛びにならない（敵を追う旗本の侍は持ち場から55mまで）
        u._ikTethD = Math.hypot(hx - u.pos.x, hz - u.pos.z);
        // 11/18 ウ四：戦場の端（±218）へ押された旗本が一息に引き戻されて19m飛ぶ（act bot 大滝寺 179秒 (-109,-237)→(-109,-218)）。端の手前200mを越えたら歩いて内へ戻す。
        const EL = 200; if (Math.abs(u.pos.x) > EL) u.pos.x -= Math.sign(u.pos.x) * Math.min(Math.abs(u.pos.x) - EL, 8 * dt); if (Math.abs(u.pos.z) > EL) u.pos.z -= Math.sign(u.pos.z) * Math.min(Math.abs(u.pos.z) - EL, 8 * dt);
      }
    }
    // 11/17 ウ四：谷筋の別手（弓・槍）が講堂の脇などの一点に重なって20秒止まる（act bot 大滝寺 296秒・弓10人 重なり16組）。八秒重なったまま動かなければ、近い所へ輪に広げる（壁を挟む所へは動かさない）。
    // 11/18 08:40 UTC クラウド持ち主：惣門へ寄る段（climb・step 1）でも谷筋へ回る手（槍）24人が (19,-82) で重なり20秒止まった（act bot 0833 221秒 ★★）。段1から見る
    // 11/18 夜50-06：山狩りの間（段0・70秒）にも、陣所へ寄る旗本7人が (-14,-200) で十五組重なり止まった（act bot）。攻めの戦は段0から見る
    if (rt.t >= (rt.flags.stackFixAt || 0) && (rt.flags.step >= 1 || rt.flags.mode === 'attack')) {
      rt.flags.stackFixAt = rt.t + 2;
      const SF = rt.flags.stackFix || (rt.flags.stackFix = new Map());
      for (const g of rt.army.groups) {
        if (!g?.units || g.civ || g.people) continue;
        const al = rt.flags._ikStackUnits || (rt.flags._ikStackUnits = []); al.length = 0;
        for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.woundOut) al.push(u);
        if (al.length < 5) { SF.delete(g); continue; }
        let cx = 0, cz = 0, close = 0;
        for (const u of al) { cx += u.pos.x; cz += u.pos.z; }
        cx /= al.length; cz /= al.length;
        // 重なりが半数を超えるかだけを使う。答えが決まった後の総当たりを省く。
        countClose: for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) {
          const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z;
          if (dx * dx + dz * dz < 0.25 && ++close > al.length * .5) break countClose;
        }
        if (close / al.length <= 0.5) { SF.delete(g); continue; }
        const k = SF.get(g);
        if (!k || Math.hypot(cx - k.x, cz - k.z) > 1.5) { SF.set(g, { t: rt.t, x: cx, z: cz }); continue; }
        if (rt.t - k.t < 5) continue;
        SF.set(g, { t: rt.t, x: cx, z: cz });
        // 縦隊の行き先の一点に詰まった槍は、横隊の並びへ替えて着く（11/18 ウ四）
        if (g.butai?.cmd?.id === 'move' && g.butai.cmd.form === 'column' && g.butai.kind === 'ashigaru') g.butai.order({ ...g.butai.cmd, form: 'yari' });
        // 11/19 クラウド持ち主（act bot 0211 206秒 ★★：惣門前の見張り5人が門の内 (-17,-42) で「move・行き先無」のまま重なり、輪に広げても同じ点へ戻る）：
        //   行き先の無い move は持ち場の並びが一点に潰れている。その場を持ち場にして「待て」に替え、陣形の並びに立たせる。
        else if (g.order === 'move' && !g.dest && !g.isPlayerSquad) { g.anchor = { x: cx, z: cz }; g.order = 'hold'; }
        al.forEach((u, i) => {
          // 11/18 ウ四：惣門の脇（10,-51）で槍22人が壁に阻まれ広がれず20秒止まった。向きを四つ・半径を半分ずつ縮めて、壁を挟まぬ所へ必ず広げる
          const r0 = 0.9 * Math.sqrt(i + 1);
          for (let tr = 0; tr < 8; tr++) {
            const r = r0 * (tr < 4 ? 1 : 0.5), a = i * 2.4 + (tr % 4) * 1.57, to = { x: u.pos.x + Math.cos(a) * r, z: u.pos.z + Math.sin(a) * r };
            if (!rt.army.wallBetween(u.pos, -1, to)) { u.pos.x = to.x; u.pos.z = to.z; break; }
          }
        });
      }
    }
    // 11/16 iMac n-kwatch（K338）：共通の待つ備から出る敵の「新手」が全力の一太刀で攻め手の備を溶かし、上の味方の数が 仮3万→72 まで落ちた
    //   （描かずの討たれ記録：攻め手の討たれの大半が「新手」から・450秒で攻め手の本物 約270→約50）。姉川・金ヶ崎と同じく新手の一太刀を軽くする（数と寄せ方は変えない）
    if (rt.t >= (rt.flags.ekReserveTuneAt || 0)) {
      rt.flags.ekReserveTuneAt = rt.t + 1;
      for (const g of rt.army.groups) if (g.team === 1 && g.name === '新手' && !g.ekReserveTuned) { g.ekReserveTuned = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.45); }
    }
    // 25秒の間は描く輪が止まり、カメラの行列が古いまま。カメラの位置から本人への向きを前とする（10/31）。
    //   滝川一益の陣所の兵（旗本の輪と後備え）は前へ寄せない。寄せると総大将の備えが惣門の前まで出て、
    //   見張りに触れて「後備えが危うい」と麓へ退いていた（kaito 一-2：総大将は後方の本陣）。
    heroFrontClash(rt, dt, rt.flags._ikFrontOptions || (rt.flags._ikFrontOptions = { dir: (r) => {
      if (!r.camera) return null;
      const d = r.flags._ikFrontDir || (r.flags._ikFrontDir = { x: 0, z: 0 });
      d.x = r.player.u.pos.x - r.camera.position.x; d.z = r.player.u.pos.z - r.camera.position.z;
      return d;
    },
      // 森と谷を捜す間は、寺の見張りと先手を本人の前へ呼び出さない。
      active: (r) => !IK_YAMA.active(r),
      // 境内で待つ守りを演出の斬り合いへ呼ぶと、閉じた惣門の裏へ押し寄せて重なる。
      skip: (g, foe) => foe ? !!g.stay : g.taishoGuard || g.butai === rt.flags.reserve || g === rt.flags.reserve?.real }));
    // 11/4 check60（一-6）：山寺の四方に作り物の乱戦（addClash）を置かない。戦うのは登録した備えだけ。
    const F = rt.flags, W = rt.world;
    // 共通の炎の更新は size を読み、近くの炎も遠くの炎も同じ雨量で縮める。
    templeRainTorches(W);
    F.treePlayer.value.copy(rt.player.u.pos);
    // 遠見の灯も夜だけ。昼の強い雨の中で火の粒を光らせない。
    if (F.fireDots) F.fireDots.visible = templeNight && rt.player.u.pos.z < GATE_SOMON.z - 40;
    if (F.templeFar && rt.camera) F.templeFar(rt.camera);
    // 昼・夜・朝の光は時刻と雨の共通処理に任せる。
    // 夜の半球光を毎コマ昼以上へ戻すと、門や具足の陰と篝火の明暗が消える。
    if (rt.t >= (F.flagLightAt || 0)) {
      F.flagLightAt = rt.t + 1;
      for (const u of rt.army.units) if (u.team === rt.player.u.team) {
        F.lightFlag(u.flag, u.look?.flag); F.lightFlag(u.standardFlag);
      }
    }
    butaiTick(rt, dt);
    if (F.ending || rt.over || !rt.player.u.alive) return;
    IK_YAMA.tick(rt);   // 寺攻めの前の山狩り（echizen_ikko/yamagari.js）
    // 12/05 17:30 UTC 越前一向の持ち主（K495・K564）：act bot 1713 の数えで、60秒（山狩り）に本堂の鉄砲4・山道の守りと後備え二組の9が、
    //   織田の先手から百五十m より奥で一度も戦わず立つ（敵の23%）。出番の前で本人から七十m より遠い間は本物を軽い兵へ戻す
    //   （本堂の鉄砲は山狩りの間・山道の三組は奥の院の段まで。近い・掛かる時は butai.js の nearReal で本物に戻る。数・強さは変えない）
    { const yama = IK_YAMA.active(rt), late = (F.step || 0) >= 3;
      if (F.ikkoHondoBow) F.ikkoHondoBow.farReal = yama ? 0 : 8;
      // 17:40 同じ持ち主：直した後の三本（1718）で60秒の残りが奥の院の衆徒4（寺の一番奥・山狩りの間は持ち場）＝同じく山狩りの間だけ
      if (F.ikkoOkuLast) F.ikkoOkuLast.farReal = yama ? 0 : 6;
      for (const b of F.roadWaves || []) b.farReal = late || b._nightReleased ? 3 : 0; }
    IK_OKU.ambushTick(rt, { look: IKKO_KOSODE });
    // 11/19 07:50 UTC 持ち主（描かずの記録：231〜271秒 外堂の段で、共通の加勢（army_relief.js）が奥の院の衆徒を崩れた外堂の守りの前へ送り、
    //   石段を駆け下りて惣門の内まで出ていた＝山門の石段の脇 (3,-17) の20秒止まり★の元）：奥の院は山狩りの段まで加勢・前線埋めに使わない
    { const og = F.ikkoOkuLast?.real; if (og) og.noFrontline = (F.step || 0) < 3; }
    // 12/05 05:00 UTC クラウド 越前一向の持ち主（act bot 0408 三本とも本堂の段が6秒で飛ぶ）：描かずの記録で、12/04 の共通の「薄い時に新手を足す」
    //   （depth_reserve.js frontFill の thin）が場を空けるため、本人の後ろ百m 外の奥の院の衆徒を三秒ごとに間引き、名目 42→0 を190秒までに溶かしていた
    //   （斬られた者0・逆襲の組が無く ikHondoCounterOn が効かない）。間引きの守り（scriptedGroups）は flags の並びの組を見るので、堂の守りの組をここへ並べる
    // 12/12 クラウド 越前一向の持ち主（重さ・全アカウントの最優先）：毎コマ並びを二つ作っていたのを、同じ並びを使い回して中身だけ入れ替える（読む側は一秒ごと）
    { const hk = F.ikHallKeep || (F.ikHallKeep = []); hk.length = 0;
      if (F.ikkoGezanSpear?.real) hk.push(F.ikkoGezanSpear.real); if (F.ikkoGezanBow?.real) hk.push(F.ikkoGezanBow.real);
      if (F.ikkoHondoMain?.real) hk.push(F.ikkoHondoMain.real); if (F.ikkoHondoBow?.real) hk.push(F.ikkoHondoBow.real); if (F.ikkoOkuLast?.real) hk.push(F.ikkoOkuLast.real); }
    ikkoSlopeScatter(rt);
    ikkoSlopeNearPlayer(rt);
    ikkoGezanChaseBreak(rt);
    k1328AutoMallet(rt, dt);   // K1328：門の輪に立てば掛矢を振る
    IK_SANMON.tick(rt, dt);   // 夜の山門が打たれずに止まった時、掛矢組が破る（echizen_ikko/sanmon.js）
    if (F.okuSweepContext) IK_OKU.tick(rt, dt, F.okuSweepContext);   // 山狩りの段で堂に残って動けない兵（echizen_ikko/okunoin.js）
    if (rt.t >= (F.civCheckAt || 0)) {
      F.civCheckAt = rt.t + .5;
      for (const c of F.civ || []) if (!c.routed) {
        let danger = false;
        // 警鐘前でも兵が迫れば逃げる。斬り合いは双方の兵を見て早めに察知する。
        for (const u of rt.army.units) {
          if (u.alive && !u.group?.civ && !u.group?.people && u.type !== 'dummy' && u.type !== 'porter' &&
              !u.woundOut && !u.isStruct && !u.noTarget &&
              Math.hypot(u.pos.x - c.anchor.x, u.pos.z - c.anchor.z) < (u.atk || u.swing || u.target?.alive ? 34 : 14) &&
              Math.abs(u.pos.y - height(c.anchor.x, c.anchor.z)) < 8 &&
              !rt.army.wallBetween(u.pos, -1, c.anchor)) { danger = true; break; }
        }
        if (!danger) for (const s of rt.army.burning || []) if (s.fireF && Math.hypot(s.x - c.anchor.x, s.z - c.anchor.z) < 35) { danger = true; break; }
        if (!danger) for (const s of F.paperWorks) if (s.paperWarned && Math.hypot(s.x - c.anchor.x, s.z - c.anchor.z) < 35) { danger = true; break; }
        if (danger) {
          c.routed = true; c.order = 'flee'; c.noAI = false; c.morale = 0;
          for (const u of c.units) { u.fleeing = true; u.aiT = 0; }
        }
      }
    }
    if (F.approachShown && (rt.player.u.pos.z >= -150 || F.step > 1)) { F.approachShown = false; rt.unmark('approach'); }
    if (F.localRoad && rt.t >= (F.localRoadAt || 0)) {
      F.localRoadAt = rt.t + 0.5;
      const p = rt.player.u.pos, road = F.localRoad;
      while (F.localRoadI < road.length && Math.hypot(p.x - road[F.localRoadI][0], p.z - road[F.localRoadI][1]) < 8) F.localRoadI++;
      if (F.localRoadI >= road.length || F.step > 1) { F.localRoad = null; rt.unmark('localRoad'); }
      else { F.localPoint.x = road[F.localRoadI][0]; F.localPoint.z = road[F.localRoadI][1]; }
    }
    if (F.TA) F.TA.tick(dt);
    tickTabas(rt, dt);
    // 門を破ったら先へ進む。置き終えた竹束の押し直しへ引き戻さない。
    F.tabaUseOptions.allowPush = F.mode === 'attack' &&
      (F.step === 1 && F.gateSomon.struct.alive || F.step === 2 && F.gateSanmon.struct.alive) && !templeInMelee(rt);
    tabaInteractTick(rt, F.tabaUseOptions);
    templeHallNeed(rt);
    rallyTempleHall(rt);
    // 奥の院へ、既存の先手から一隊ずつ寄せる。
    if (F.mode === 'attack' && F.step >= 3 && F.SZ && rt.t >= (F.okuGuardAt || 0)) {
      F.okuGuardAt = rt.t + 1;
      const zone = F.SZ.byId.oku;
      // 奥山道へ進んだ後も、従来どおり残る兵数に合わせる。
      if (F.step >= 4 && rt.t >= (F._okuRemAt || 0)) {   // 12/12 クラウド 越前一向の持ち主（重さ）：残る兵の数えは半秒ごと
        F._okuRemAt = rt.t + 0.5;
        let remaining = 0;
        for (const u of rt.army.units) if (u.team === 0 && !u.isPlayer && siegeFighter(u)) remaining++;
        zone.need = Math.max(1, Math.min(4, remaining));
      }
      // 既存の先手から一隊ずつ寄せる。行軍中の隊を毎秒呼び直さない。
      if ((zone.friends || 0) < zone.need) {
        for (const b of F.attackers) {
          if (b === F.reserve || b === F.scout || b === F.flankBow ||
              F.step >= 4 && (b === F.mainSpear || b === F.mainGun || F.reserveSent && b === F.rearSupport) || b._route || b.real?.routed) continue;
          let guards = 0, outside = 0;
          for (const u of b.real?.units || []) if (siegeFighter(u)) {
            guards++; if (!zone.test(u.pos.x, u.pos.z)) outside++;
          }
          if (!guards || !outside) continue;
          const road = b.pos.z < 20 ? [...INNER_ROUTE, ...BOT_OKU_ROUTE] : BOT_OKU_ROUTE;
          let i = 0;
          while (i < road.length - 1 && road[i][1] < b.pos.z - 4) i++;
          setRoute(b, road.slice(i), true);
          break;
        }
      }
    }
    if (F.SZ) F.SZ.tick(dt);
    if (F.ending) return;
    // 合流・到着は一秒ごとの知らせを待たず、その場で次の段へ渡す。
    if (F.mode === 'attack' && F.step >= 1 && F.step <= 4) {
      const p = rt.player.u.pos;
      const zone = F.SZ.byId[TEMPLE_HALL_IDS[F.step - 1]];
      const gate = F.step === 1 ? F.gateSomon : F.step === 2 ? F.gateSanmon : null;
      // 別手が先に本堂を取った時も、一秒ごとの点検より先に奥の院へ進んで夜明けを飛ばさない。
      if (F.step === 2 && !gate.struct.alive) echizenIkkoMorning(rt);
      if (F.step === 4 ? Math.hypot(p.x - OKUYAMA.x, p.z - OKUYAMA.z) < 14
        : !gate?.struct.alive && zone.owner === ZONE_STATE.FRIEND && zone.test(p.x, p.z) && !ikSignTargetNow(rt) && !(F.step === 2 && ikHondoCounterOn(rt))) {
        this.nextAttack(rt, F.step + 1);
      }
    }
    if (F.AMB) F.AMB.tick(dt);
    if (F.MD) F.MD.tick(dt);
    if (F.DA) F.DA.tick(dt);
    if (F.FS) F.FS.tick(dt);
    if ((F.mode === 'attack' && F.step >= 1) || F.mode === 'defend') tickRoutes(F.attackers, rt.t, !F.gateSomon?.struct?.alive);
    if (F.mode === 'attack' && F.step >= 1) ikAllyPocket(rt);
    if (F.mode === 'attack') tickRoutes(F.defenders);
    tickGateWorkers(rt, dt);
    if (F.mode === 'attack') {
      const P = rt.player.u.pos;
      // 奥の院を取った後も、山道で止まった既存の守りを戸口・石段へ戻す。
      // 最終段で点検を止めると、到着しない一組を待って終戦できなくなる。
      // 合図前の後備えは持ち場に残し、交戦中・敗走中の兵には触れない。
      if (F.step >= 3) for (const b of F.roadWaves) if (b._nightReleased) sweepGroup(rt, b.real);
      // kaito 10/31：見張りを三十秒ずつ一組ずつ出さない。三つの見張りを開戦すぐに一斉に参道へ下ろし、一つの群れで寄せ手を迎える。
      if (F.step === 1 && F.watchNext < F.watchPosts.length && rt.t >= F.watchAt) {
        const b = F.watchPosts[F.watchNext++];
        F.watchAt = rt.t;
        if (!b._templeBroken && !b.real?.routed && b.aliveNominal() > 0 && P.z < b.pos.z + 18) {
          setRoute(b, [[0, Math.min(b.pos.z, P.z + 12)]], false, Math.PI);
        }
      }
      // kaito 10/31：山道の守りに続き、後備え二組も一斉に攻め返す。
      if (F.step === 5 && F.roadWaveNext < F.roadWaves.length && rt.t >= F.roadWaveAt) {
        const b = F.roadWaves[F.roadWaveNext++];
        F.roadWaveAt = rt.t; b._nightReleased = true;
        if (!b._templeBroken && !b.real?.routed && b.aliveNominal() > 0) {
          setRoute(b, [[OKUYAMA.x + (F.roadWaveNext - 2) * 3, OKUYAMA.z]]);
          if (F.roadWaveNext === 2 && sightPoint(rt, b.pos)) templeSay(rt, '組頭', '山から敵の後備えが来るぞ。奥山道で押し返せ', 4);
        }
      }
      if (F.step >= 1 && !F.alarmed) {
        // 麓の見張りと斬り合った時も警鐘を鳴らす。門前まで戦いを無視しない。
        let found = P.z > -104 || F.mainSpear.pos.z > -104 || F.flankSpear.pos.z > -104;
        for (const b of F.watchPosts) {
          if (found) break;
          if (b.real?.routed || b.lost > 0) { found = true; break; }
          for (const u of b.real?.units || []) if (u.alive && !u.fleeing &&
              (u.atk || u.swing || u.target?.alive && u.target.team !== u.team &&
                Math.hypot(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) < 18 &&
                !rt.army.wallBetween(u.pos, -1, u.target.pos))) { found = true; break; }
        }
        if (found) this.alarm(rt);
      }
      // 札・区域の読み取りは一秒ごと。位置や配列を毎コマ作らない。
      F.checkT = (F.checkT || 0) - dt;
      if (F.checkT <= 0) {
        F.checkT = 1;
        closeTempleGap(rt);
        this.paperFire(rt);
        if (F.step === 2) templeSay(rt, '衆徒の大将', '石段を守れ！　本堂へ通すな！', 4);
        const reserve = F.reserve;
        // 後備えを送り出した後も、総大将と旗本は麓の陣所に据える。
        if (!F.generalRetired && reserve.real && !reserve.real.stay) reserve.real.stay = true;
        if (!F.generalRetired && reserve.taishoU?.alive) {
          let danger = false;
          // 倒れた兵や討死の動作中の兵を、陣所へ迫る敵と数えない。
          // 陣所の中心だけで判定すると、壁の向こうの残党でも退きの知らせが出る。
          // 一益本人まで遮られずに迫れる敵だけを数える。
          const general = reserve.taishoU.pos;
          for (const u of rt.army.units) if (u.team !== reserve.team && siegeFighter(u) &&
              u.hp > 0 && !u.dying && !u.rearWound &&
              Math.hypot(u.pos.x - general.x, u.pos.z - general.z) < 18 &&
              !rt.army.wallBetween(u.pos, -1, general)) {
            danger = true; break;
          }
          // 遠景への切替で実兵が減っても退かない。陣所へ敵が迫った時だけ退く。
          if (danger) {
            F.generalRetired = true; reserve.order({ id: 'move', to: F.generalSafe, form: 'yari' });
            if (reserve.real) reserve.real.stay = false;
            templeSay(rt, '伝令', '滝川殿は麓へ退いた！　先手は持ち場を守れ', 4);
          }
        }
        // 12/19 16:30 UTC クラウド 越前一向の持ち主（act bot --mobile 1620-2 126秒 climb ★★：『滝川一益の陣所と旗本』12人が (-6,-154) で号令 move・行き先2m のまま十組重なって止まる）：
        //   旗本の組が move のまま行き先の三m 内に四秒いれば、着いたとして持ち場の構え（hold・yari）に戻す（数と持ち場は同じ・?k1219ikr=0 で前）
        const RG = reserve.real;
        if (RG && !(typeof location !== 'undefined' && /[?&]k1219ikr=0\b/.test(location.search)) && RG.order === 'move' && RG.dest && RG.center) {
          const c = RG.center();
          if (Math.hypot(c.x - RG.dest.x, c.z - RG.dest.z) < 3) { if ((F._ikRgT = (F._ikRgT || 0) + 1) >= 4) { F._ikRgT = 0; reserve.order({ id: 'hold', form: 'yari' }); } } else F._ikRgT = 0;
        }
        if (!F.woundWarned && rt.player.u.hp < rt.player.u.maxHp * 0.55) {
          F.woundWarned = true;
          templeSay(rt, '組頭', '手負いじゃな。竹束の陰へ退け。傷口を縛れ', 4);
        }
        if (F.gezanFell || F.step === 1 && F.strategy === 'fire') this.burn(rt, 'gezan', F.gezanKuraStruct);
        if (F.step >= 3) this.burn(rt, 'hondo', F.hondoStruct);
        // 鉄砲や自分の組の一人が残る間も、槍の先手が薄くなれば既存の後備えを送る。
        // 全滅を待つと麓からの到着が間に合わず、本人だけが堂で囲まれる。
        let spears = 0;
        for (const b of F.attackers) {
          if (b === F.reserve || b === F.rearSupport || b.kind !== 'ashigaru') continue;
          // 麓や前の堂で止まった槍まで数えて、山門の先手を孤立させない。
          for (const u of b.real?.units || []) if (siegeFighter(u) &&
              (F.step < 2 || b !== F.scout && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 40)) spears++;
        }
        if (F.step <= 2 && P.z > -150 && spears <= 12 && !F.reserveSent &&
            !F.generalRetired && !F.rearSupport.real?.routed &&
            F.rearSupport.real?.units.some((u) => siegeFighter(u))) {
          F.reserveSent = true; F.reserveSentAt = rt.t; F.rearSupport.real.stay = false;
          F.rearSupport._routeGate = (F.step === 1 ? F.gateSomon : F.gateSanmon).struct;
          setRoute(F.rearSupport, F.step === 1 ? SANDO.slice(0, 5) : SANDO, true);
          templeSay(rt, '伝令', '先手が手薄じゃ。後備え、前へ出よ！', 3);
        }
        const zones = F.SZ.byId;
        // 12/05 14:30 UTC クラウド 越前一向の持ち主（act bot 1413 の記録：回り道の二点を差し込むと「三つ目の点」が小山の南の足 (32,−94) になり、
        //   弓がそこで射始めて谷道の伏せ勢を狙ったまま小山の足に百秒余り留まった）：射させるのは小山を越えた（z −72 より北）か、道が尽きた時。
        if (F.flankBowMarch && (!F.flankBow._route || F.flankBow.pos.z > -72 || F.step >= 3)) {
          F.flankBowMarch = false;
          if (F.flankBow.real) F.flankBow.real.fire = F.flankBowFire;
        }
        const near = (at, r) => Math.hypot(P.x - at.x, P.z - at.z) < r;
        // 守りは交戦の損害や組頭の討死で崩れる。門を破ってからの時刻だけで逃がさない。
        const zoneNear = (z) => z.test(P.x, P.z) || Math.hypot(P.x - z.pos.x, P.z - z.pos.z) < 22;
        if (F.step === 1) {
          F.target = F.gateSomon.struct.alive ? GATE_SOMON : OUTER_POS;
          if (!F.gateSomon.struct.alive) {
            rt.uninteract('templeGate');
            if (!F.somonTaskChanged) {
              F.somonTaskChanged = true;
              F.somonOpenT = rt.t;
              F.ikGezanK0 = rt.stats?.kills || 0;   // 12/26 k1226ikgdf：外堂の段で本人が討った数の起点
              rt.obj('main', IKKO_GOALS[1], 'main', true);
            }
            ikkoGezanLateBreak(rt);
          }
          // 別手が外堂を取っても、惣門の打ち手を置き去りにして次の門へ向かわせない。
          // 堂の区域へ入れば合流。四角い庭の隅を中央からの円で除くと、
          // 制圧済みでも「先手と合流できず」の退き陣になってしまう。
          // 制圧を済ませて本人が合流したら次へ。後から入った残兵の全滅を待たない。
          // 11/18 21:15 UTC 持ち主（act bot 2109：181〜187秒 印「外堂へ」に着いても六秒なにも起きない★★）：区域を取る数えの間（味方N人・敵0 を数秒）を
          //   本人が堂の中で待たされていた。門が破れ、本人が堂の区域にいて区域の敵0が三秒続けば押さえた事にする（奥の院の okuClearT と同じ）
          F.gezanClearT = !F.gateSomon.struct.alive && zones.gezan.test(P.x, P.z) && zones.gezan.enemies === 0 ? (F.gezanClearT ?? rt.t) : null;
          // 11/19 02:45 UTC 持ち主（act bot 0237 位置の記録：外堂の薙刀・弓の守りが 203〜231秒に皆崩れた後も、区域に逃げ遅れの一人が残り
          //   本人は外堂の脇 (-10,-65) で三十秒余り待たされ、段が 264秒まで続いた）：外堂の守りが二組とも崩れ、本人が外堂の近くにいて六秒なら押さえた事に。
          const gezanBroken = [F.ikkoGezanSpear?.real, F.ikkoGezanBow?.real].every((g) => !g || g.routed || g.order === 'flee' || !g.units.some((u) => u.alive && !u.fleeing && !u.woundOut));
          F.gezanRoutT = !F.gateSomon.struct.alive && gezanBroken && zoneNear(zones.gezan) ? (F.gezanRoutT ?? rt.t) : null;
          // 11/29 09:40 UTC クラウド 越前一向の持ち主（K582 一戦の長さ）：刻限で崩れた時は、本人が外堂から離れていても六秒で次の段へ（山門の印が行き先を示す）
          if (F.gezanLateT != null && gezanBroken) F.gezanRoutT ??= F.gezanLateT;
          if ((!ikGezanFightOn(rt) && ((!F.gateSomon.struct.alive && zones.gezan.owner === ZONE_STATE.FRIEND && zoneNear(zones.gezan)) || (F.gezanClearT != null && rt.t - F.gezanClearT > 3) || (F.gezanRoutT != null && rt.t - F.gezanRoutT > 6))) || (rt.t - F.stepT > ikStepMax(rt) && !F.gateSomon.struct.alive && zoneNear(zones.gezan))) this.nextAttack(rt, 2);   // 11/15 クラウド：bot が外堂へ入らず惣門の段が千秒続いた。五分で次へ
          else if (F.gateSomon.struct.alive) {
            IK_GEZAN.tickGate(rt, GATE_SOMON, IKKO_KOSODE);   // 12/05 惣門の前で相手が五十五秒いない（K582）
            // 足元の経路案内が変わっても、目標の場所と行いは言い替えない。
            const text = IKKO_GOALS[0];
            if (F.somonGuide !== text) {
              F.somonGuide = text;
              rt.obj('main', text, 'main', true);
              rt.objProgress('main', '');
            }
          }
          else templeOccupation(rt, zones.gezan, '外堂');
          if (!F.gateSomon.struct.alive) {
            hondoSweep(rt, 1, zones.gezan, zoneNear(zones.gezan));
            // 通し確認の重なり（-4,-83）は外堂の区域（z=-70〜-34）の外。
            // 区域内だけの点検では拾えないため、門を破った後は薙刀の組も調べる。
            // 交戦中・敗走中・討死の動作中の兵は既存の点検で除く。
            sweepGroup(rt, F.ikkoGezanSpear?.real);
            IK_GEZAN.tick(rt, zones.gezan.pos, IKKO_KOSODE);
            IK_PRESS.tick(rt);
          }
        } else if (F.step === 2) {
          F.target = F.gateSanmon.struct.alive ? GATE_SANMON : INNER_POS;
          if (!F.gateSanmon.struct.alive) {
            rt.uninteract('templeGate');
            if (!F.sanmonTaskChanged) {
              F.sanmonTaskChanged = true;
              F.sanmonOpenT = rt.t;
              F.ikHondoK0 = rt.stats?.kills || 0;   // 12/26 k1226ikhdf：本堂の段で本人が討った数の起点
              echizenIkkoMorning(rt);
              rt.obj('main', IKKO_GOALS[3], 'main', true);
            }
          }
          // 本堂の制圧と本人の到着で山狩りへ進む。残兵は消さず、次の段でも戦わせる。
          // 11/18 16:40 UTC クラウドさ（【難】残り・ledger 917）：山門が上限の150秒まで立ち、段ごと奥の院へ送られて本堂の段が飛んだ（act bot 4回中4回）。
          //   山門は七十五秒で掛矢組が破り（echizen_ikko/sanmon.js）、本堂の時切れは門が破れた時から二分で数える
          // 11/18 21:15 UTC 持ち主：外堂と同じく、本人が本堂の区域にいて区域の敵0が三秒続けば押さえた事にする（着いて何も起きない間を作らない）
          F.hondoClearT = !F.gateSanmon.struct.alive && zones.hondo.test(P.x, P.z) && zones.hondo.enemies === 0 ? (F.hondoClearT ?? rt.t) : null;
          // 12/05 クラウド 越前一向の持ち主：門が破れて六秒で本堂の段が終わり、奥の院の逆襲と斬り合う前に送られた → 逆襲の組が残る間は門から二十二秒は送らない
          const counterOn = ikHondoCounterOn(rt);
          if (!counterOn && !ikHondoFightOn(rt) && ((!F.gateSanmon.struct.alive && zones.hondo.owner === ZONE_STATE.FRIEND && zoneNear(zones.hondo)) || (F.hondoClearT != null && rt.t - F.hondoClearT > 3)) ||
            (F.sanmonOpenT != null && rt.t - F.sanmonOpenT > Math.max(30, ikStepMax(rt) - 30) && Math.hypot(P.x - zones.hondo.pos.x, P.z - zones.hondo.pos.z) < 50)) this.nextAttack(rt, 3);   // 12/11 kaito 実機 1・17：刻限で送るのは、門が破れ本人が本堂の五十m 内に来た時だけ
          else if (F.gateSanmon.struct.alive) {
            IK_GEZAN.tickGate(rt, GATE_SANMON, IKKO_KOSODE, { step: 2, gateObj: F.gateSanmon, key: 'ikSanKuguri' });   // 12/05 山門の段の討ち取り0（K582）
            const text = IKKO_GOALS[2];
            if (F.sanmonGuide !== text) {
              F.sanmonGuide = text; rt.obj('main', text, 'main', true);
            }
            rt.objProgress('main', nakaRoomAt(P.x, P.z, P.y) || templeInMelee(rt)
              ? '' : near(GATE_SANMON, 4) ? '味方と門を打とう' : '門の前に着いたら、掛矢を使おう');
          }
          else templeOccupation(rt, zones.hondo, '本堂');
          if (!F.gateSanmon.struct.alive) { hondoSweep(rt, 1, zones.hondo, zoneNear(zones.hondo)); IK_PRESS.tick(rt); IK_GEZAN.tick(rt, zones.hondo.pos, IKKO_KOSODE, { step: 2, gateObj: F.gateSanmon, key: 'ikHondoAmb' }); }   // 12/05 本堂の段の討ち取り0（K582）
        } else if (F.step === 3) {
          // 11/15 クラウド：act bot で奥の院の山狩りが 612→1080 秒終わらず失敗した。段が五分を過ぎたら締める（nextAttack の側も同じ）
          // 11/18 K358 クラウド kaito2：味方が四人そろわないと区域が「味方」にならず、本人が奥の院に立って敵が一人もいなくても五分の時切れまで進まなかった（act bot）。
          //   本人が奥の院に入り、区域の敵が0のまま10秒たてば押さえたと見なす
          const okuIn = zones.oku.test(P.x, P.z);
          F.okuClearT = okuIn && zones.oku.enemies === 0 ? (F.okuClearT ?? rt.t) : null;
          // 11/18 19:40 UTC クラウド持ち主（act bot 1926）：本人が奥の院の印に着いても、残る衆徒が崖の上・森の際から本人を狙ったまま寄らず、
          //   本人の八m 内の敵0のまま百三十秒、段の時切れまで立ち尽くした。奥の院の中で八m 内に敵が二十秒いなければ押さえたと見なす
          // 11/21 持ち主 クラウド（act bot 0337 位置の記録 523〜560秒：討てない（noTarget）名無しの組の侍二〜四人が本人の一〜四m に hold のまま立ち、二十秒の数えが始まらず百五十秒の時切れ）：討てる敵（siegeFighter）だけ数える
          const okuNear = okuIn && rt.army.units.some((o) => o.team !== rt.player.u.team && siegeFighter(o) && o.hp > 0 && !o.dying && (o.pos.x - P.x) ** 2 + (o.pos.z - P.z) ** 2 < 64);
          F.okuQuietT = okuIn && !okuNear ? (F.okuQuietT ?? rt.t) : null;   // K1328：輪に入って何も起きない間を二十秒から八秒へ（?k1328=0 で前）
          if ((zones.oku.owner === ZONE_STATE.FRIEND && okuIn) || (F.okuClearT != null && rt.t - F.okuClearT > 10) || (F.okuQuietT != null && rt.t - F.okuQuietT > (K1328 ? 8 : 20)) || (rt.t - F.stepT > ikStepMax(rt) && zoneNear(zones.oku))) this.nextAttack(rt, 4);   // 12/11 kaito 実機 1・17：刻限で送るのは本人が奥の院の近くの時だけ
          else templeOccupation(rt, zones.oku, '奥の院');
          // 最後の堂でも、戸口や切岸で止まった衆徒の経路を引き直す。
          hondoSweep(rt, 1, zones.oku, zoneNear(zones.oku));
          IK_PRESS.tick(rt);
        } else if (F.step === 4) {
          if (near(OKUYAMA, 14)) this.nextAttack(rt, 5);
          else rt.objProgress('main', '槍の列に続き、奥山道へ進め');
        }
        if (F.step === 5) {
          F.roadContested = false;
          let friends = 0, available = 0;
          for (const u of rt.army.units) {
            // 討死の動作中・後送中の者は、道を守る人数にも妨害する敵にも数えない。
            if (!siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound) continue;
            const d = Math.hypot(u.pos.x - OKUYAMA.x, u.pos.z - OKUYAMA.z);
            if (u.team === 1 && d < 10) F.roadContested = true;
            if (u.team === 0 && !u.isPlayer) { available++; if (d < 18) friends++; }
          }
          const need = 3;
          // 一度退けた寄せは記録する。九十秒の間に立て直しても、達成を取り消さない。
          if (F.roadWaveNext === F.roadWaves.length && F.roadWaves.every((b) => b.real?.routed || b.aliveNominal() <= b.nominal * 0.3)) F.counterRepelled = true;
          // 外堂の物見を引き抜かず、道へ向かった先手を呼び戻す。
          if (friends < need && rt.t >= (F.roadRallyAt || 0)) {
            F.roadRallyAt = rt.t + 10;
            for (const b of [F.mainSpear, F.mainGun, F.reserveSent ? F.rearSupport : null]) {
              if (!b || b._route || !b.real || b.real.routed || b.real._pinH ||
                  !b.real.units.some((u) => siegeFighter(u) && u.hp > 0 && !u.dying && !u.rearWound &&
                    Math.hypot(u.pos.x - OKUYAMA.x, u.pos.z - OKUYAMA.z) >= 18)) continue;
              setRoute(b, [[OKUYAMA.x, OKUYAMA.z]], true);
            }
          }
          F.roadSupported = friends >= need;
          if (!available && !F.attackers.some((b) => b.aliveNominal() > 0)) { this.lose(rt, '山道を守る味方が尽きた'); return; }
        }

        // 門は届いた掛矢、堂は味方の人数と保持で取る。
        // 経過時間だけで守りを逃がしたり、本人だけで制圧済みにしたりしない。
      }
      // 道へ入った兵をその回に数える。堂が奪い返された間も守り直す。
      if (F.step === 5) {
        let friends = 0;
        F.roadContested = false;
        for (const u of rt.army.units) {
          if (!siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound) continue;
          const d = Math.hypot(u.pos.x - OKUYAMA.x, u.pos.z - OKUYAMA.z);
          if (u.team === 1 && d < 10) F.roadContested = true;
          if (u.team === 0 && !u.isPlayer && d < 18) friends++;
        }
        F.roadSupported = friends >= 3;
        F.roadHall = null;
        for (const id of TEMPLE_HALL_IDS) {
          const zone = F.SZ.byId[id];
          if (zone.owner !== ZONE_STATE.FRIEND) { F.roadHall = zone; break; }
        }
        for (const u of rt.army.units) {
          if (F.roadHall) break;
          if (u.team !== 1 || !siegeFighter(u) || u.hp <= 0 || u.dying || u.rearWound) continue;
          for (const id of TEMPLE_HALL_IDS) {
            const zone = F.SZ.byId[id];
            if (zone.test(u.pos.x, u.pos.z)) { F.roadHall = zone; break; }
          }
        }
        F.hallsHeld = !F.roadHall;
        // 目標の場所と行いは保ち、止まった理由と残り時間だけを進み具合へ出す。
        if (rt.t >= (F.roadGuideAt || 0)) {
          F.roadGuideAt = rt.t + 1;
          const remaining = Math.max(0, Math.ceil(F.roadHoldSeconds - F.holdT));
          const text = Math.hypot(P.x - OKUYAMA.x, P.z - OKUYAMA.z) >= 18 ? '奥山道へ戻り、味方と道を守れ'
              : F.roadContested ? '奥山道の敵を押し返せ'
                : F.roadHall ? `道を守れ。${TEMPLE_HALL_NAMES[F.roadHall.id]}は別手が押さえる`
                : !F.roadSupported ? `味方を道へ集めよ。あと${3 - friends}人`
                  : remaining > 0 ? '味方三人と道を守れ'
                    : !F.counterRepelled ? '奥山道を守り、山から来る敵を退けよ' : '道と堂の守りを保て';
          rt.objProgress('main', `${text}。守りの残り${remaining}秒`);
        }
      }
      if (F.step === 5 && F.hallsHeld && F.roadSupported && !F.roadContested && Math.hypot(P.x - OKUYAMA.x, P.z - OKUYAMA.z) < 18) {
        F.holdT += dt;
        if (F.holdT >= F.roadHoldSeconds && F.SZ.byId.gezan.owner === ZONE_STATE.FRIEND && F.SZ.byId.hondo.owner === ZONE_STATE.FRIEND && F.SZ.byId.oku.owner === ZONE_STATE.FRIEND && F.counterRepelled) this.win(rt);
      }
      else if (F.step === 5 && (!F.hallsHeld || F.roadContested || !F.roadSupported || Math.hypot(P.x - OKUYAMA.x, P.z - OKUYAMA.z) >= 18)) {
        // 反撃中は時計を止める。押し返せば、それまで守った時間から再開する。
        if (F.holdT > 0 && rt.t >= (F.holdResetAt || 0)) {
          F.holdResetAt = rt.t + 8;
          templeSay(rt, '組頭', F.roadHall ? `${TEMPLE_HALL_NAMES[F.roadHall.id]}の敵は別手に任せよ。先手は道を守れ` : F.roadContested ? '敵が道へ戻ったぞ！　槍を揃えて押し返せ' : Math.hypot(P.x - OKUYAMA.x, P.z - OKUYAMA.z) >= 18 ? '持ち場を離れるな。奥山道へ戻れ' : '道の守りが手薄じゃ。組を呼び戻せ', 4, true);
        }
      }
      // 惣門の印に着いて門が破れるのを待つ間も、五秒ごとに声を替えて次の動きを知らせる（見回り 11/17：着いて6秒何も起きない）。
      if (F.step === 1 && F.gateSomon.struct.alive && rt.t >= (F.gateWaitAt || 0)) {
        const tp = templeTaskPoint(rt);
        if (tp && Math.hypot(P.x - tp.x, P.z - tp.z) < 12) {
          F.gateWaitAt = rt.t + 5; F.gateWaitN = (F.gateWaitN || 0) + 1;
          const L = ['竹束の陰で、掛矢の者を守れ', '門が軋んでおる。打ち続けよ', '破れたら一気に入るぞ。槍を揃えよ'];
          templeSay(rt, '組頭', L[F.gateWaitN % L.length], 4, true);
        }
      }
      // 時間だけで勝たせない。長引いた時は次の仕事を声で伝える。
      if (F.step >= 1 && rt.t - F.stepT > 35 && rt.t >= (F.longAt || 0)) {
        F.longAt = rt.t + 35;
        const gate = F.step === 1 ? F.gateSomon : F.step === 2 ? F.gateSanmon : null;
        const zone = F.SZ.byId[F.step === 1 ? 'gezan' : F.step === 2 ? 'hondo' : 'oku'];
        templeSay(rt, '組頭', gate?.struct.alive ? F.step === 2 ? templeSanmonTask(rt)
          : nakaRoomAt(P.x, P.z, P.y) ? '戸口から堂を出よ。惣門へ寄れ'
          : templeInMelee(rt) ? '味方のそばで構え、近くの敵を押し返せ' : '惣門へ寄り、掛矢で打て'
          : F.step === 5 ? F.roadHall ? `${TEMPLE_HALL_NAMES[F.roadHall.id]}は別手が押さえる。先手は道を守れ` : F.roadContested ? '道の敵を押し返せ。堂にも守りを残せ' : !F.roadSupported ? '本隊を道へ集めよ。別手は堂を守れ' : '奥山道を守れ。山から寄せる敵を退けよ'
          : F.step === 4 ? '奥山道へ進め'
          : zone.owner === ZONE_STATE.FRIEND ? '堂は取れたぞ。組を連れ、奥山道へ進め'
          : zone.enemies > 0 ? '堂に敵が残る。味方と押し返せ' : '堂の守りが手薄じゃ。組を呼び寄せよ', 4, true);
      }
      // 長引いた時も下知を知らせるだけ。操作せず待った時間で任務を失敗にしない。
      if (F.step >= 1 && (rt.t - F.stepT >= 240 || rt.t >= 360) && !F.retreatWarned) {
        F.retreatWarned = true;
        templeSay(rt, '組頭', '組を揃えて進め', 4);
      }
    } else {
      F.checkT = (F.checkT || 0) - dt;
      if (F.checkT > 0) return;
      F.checkT = 1;
      const z = F.SZ.byId.hondo;
      if (!F.defendClimb && !F.gateSomon.struct.alive && Math.hypot(F.odaMain.pos.x - OUTER_POS.x, F.odaMain.pos.z - OUTER_POS.z) < 16) {
        F.defendClimb = true;
        F.odaMain._routeGate = F.odaGun._routeGate = F.gateSanmon.struct;
        for (const b of [F.odaMain, F.odaGun]) setRoute(b, INNER_ROUTE);
      }
      rt.objProgress('main', sightPoint(rt, INNER_POS) ? `本堂を守れ・${zoneWord(z)}（退くまで${Math.max(0, Math.ceil(420 - rt.t))}秒）` : '本堂へ戻り、守りに加われ');
      if (z.owner !== ZONE_STATE.FRIEND) this.lose(rt, '本堂を失い、山へ退く');
      else if (F.attackers.every((b) => b === F.reserve || b.aliveNominal() <= b.nominal * 0.3 || b.real && b.real.routed)) this.defendWin(rt);
      else if (rt.t > 420) this.lose(rt, '寄せ手を押し返せず、山へ退く');
    }
  },

  // 強い風下へ飛ぶ火の粉は、里へ届くまで予告し、放火とは別の作業にする。
  paperFire(rt) {
    const F = rt.flags, rain = rt.world.rainLevel || 0;
    for (const s of F.paperWorks) {
      if (!s.alive) continue;
      if (s.paperWetUntil > rt.t) { s.emberT = 0; continue; }
      let ember = false;
      for (const source of rt.army.burning || []) {
        if (!source.fireF || source === s) continue;
        const dx = s.x - source.x, dz = s.z - source.z, d = Math.hypot(dx, dz);
        if (d < 180 && d > 0 && (dx * WIND_STATE.dirX + dz * WIND_STATE.dirZ) / d > 0.75 && (WIND_STATE.gust || 1) > 1.15 && rain < 0.4) ember = true;
      }
      s.emberT = ember ? (s.emberT || 0) + 1 : Math.max(0, (s.emberT || 0) - 1);
      if ((s.emberT >= 5 || s.fireF) && !s.paperWarned) {
        s.paperWarned = true;
        rt.marker('paper' + s.name, s, `${s.name}の火の粉を払う`);
        rt.addInteract('paper' + s.name, s, '水を掛け、火の粉を払う', () => {
          if (F.ending || rt.over || !rt.player.u.alive || !s.alive) return;
          s.paperWetUntil = rt.t + 45; s.paperWarned = false; s.emberT = 0; s.burn = 0;
          const burning = rt.army.burning || [], i = burning.indexOf(s); if (i >= 0) burning.splice(i, 1);
          if (s.fireF) { rt.world.removeFire(s.fireF); s.fireF = null; }
          rt.unmark('paper' + s.name); rt.uninteract('paper' + s.name);
        }, { r: 5, hold: 2 });
        if (rt.t >= (F.paperNoticeAt || 0)) { F.paperNoticeAt = rt.t + 8; templeSay(rt, '職人', '紙に火の粉が！　水を掛けてくれ！', 4); }
        for (const c of F.civ || []) if (c.name.includes('職人')) { c.fleeDir.x = -0.7; c.fleeDir.z = -0.7; }
      }
      if (!s.fireF && s.emberT >= 25) { s.burn = 3; rt.army.igniteStruct(s, s); }
    }
  },

  // 逃げる職人・僧・里の者（戦わない。討てば下知違反）。b_hiei_mtn.js の civ() と同じ作り
  civ: kStep(function* (rt, x, z, n2, name, dir, path) {
    const F = rt.flags;
    const monk = name.includes('僧');
    const c = yield* enemyGroupK(rt, { faction: 'ikko', fixed: true, name, anchor: { x, z }, facing: Math.atan2(dir.x, dir.z), width: 4, aggro: 0, morale: 0, fleeDir: dir, speed: 2.5 },
      [{ type: 'porter', n: n2, o: monk ? { sohei: 1, flag: null, hat: 'none', armor: 0x1e1c1a, lace: 0x2a2826, cloth: 0x24221f, haori: null, mon: null } : { flag: null, hat: 'none', armor: 0x4a4034, lace: 0x5a4e3c, cloth: 0x6a5a44, haori: null, mon: null } }]);
    c.routed = false; c.order = 'hold'; c.noAI = true; c.morale = 100;
    c.fleePath = path;
    yield 1; for (const u of c.units) { u.fleeing = false; u.noTarget = true; u.dmg = 0; u.aiT = Infinity; }
    c.civ = true;
    (F.civ = F.civ || []).push(c);
    return c;
  }),

  onStructDestroyed(rt, s) {
    const F = rt.flags;
    if (s !== F.gateSomon?.struct && s !== F.gateSanmon?.struct) return;
    // 共通の割れ木・土煙・落下の仕組みを使う。扉を戻さないと共通側が消したままになる。
    if (s._templeFallen) return;
    s._templeFallen = true;
    s.mesh.userData.fall?.();
    s.mesh.userData.noFreeze = true;
    // 扉を左右へ倒し、門の中央に歩ける隙間を残す。共用の門には触らない。
    for (const [i, leaf] of (s.mesh.userData.leaves || []).entries()) {
      const side = i ? 1 : -1;
      leaf.rotation.set(-Math.PI / 2, -side * .65, 0);
      leaf.position.x += side * .35;
    }
    // 倒れた扉を坂へ寝かせる。共用の扉の形は複製し、この二枚だけ地面へ沿わせる。
    // 凍結中の子の行列も、倒した後の位置で一度だけ更新する。
    s.mesh.traverse((node) => {
      node.updateMatrix(); node.matrixWorld.multiplyMatrices(node.parent.matrixWorld, node.matrix);
    });
    const point = new THREE.Vector3(), inverse = new THREE.Matrix4();
    for (const leaf of s.mesh.userData.leaves || []) leaf.traverse((m) => {
      if (!m.isMesh) return;
      m.geometry = m.geometry.clone();
      const pos = m.geometry.attributes.position;
      inverse.copy(m.matrixWorld).invert();
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        // 坂の上端からの高低差を厚みに混ぜない。板の表裏だけ薄く残す。
        // 板・貫・金物の厚さを残す。表裏を二つの高さへ潰すと筋交いが黒い裂け目になる。
        const thickness = .09 - pos.getZ(i);
        point.y = rt.world.heightAt(point.x, point.z) + .04 + thickness;
        point.applyMatrix4(inverse); pos.setXYZ(i, point.x, point.y, point.z);
      }
      pos.needsUpdate = true;
      m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    });
    // 11/8 critic60（p30）：寝かせた後に共通の倒れの動きで門の行列が動き、扉が柱から斜めに宙へ浮いた。寝かせた時の行列で止める
    for (const leaf of s.mesh.userData.leaves || []) leaf.traverse((n) => { n.matrixAutoUpdate = false; n.matrixWorldAutoUpdate = false; });
    const x = (s.seg[0] + s.seg[2]) / 2, z = (s.seg[1] + s.seg[3]) / 2;
    // 篝火から散った火の粉。既存の粒の入れ物へ一度だけ入れる。
    const W = rt.world;
    if (!W.embers) W.buildEmbers();
    const E = W.embers, y = W.heightAt(x, z);
    for (let k = 0; k < 18; k++) {
      const i = E.i = (E.i + 1) % E.N, j = i * 3;
      E.pos[j] = x + (Math.random() - .5) * 3;
      E.pos[j + 1] = y + .5 + Math.random() * 2;
      E.pos[j + 2] = z;
      E.vel[j] = (Math.random() - .5) * 2;
      E.vel[j + 1] = 1 + Math.random() * 2;
      E.vel[j + 2] = 1 + Math.random();
      E.life[i] = 1 + Math.random();
    }
    E.pts.geometry.attributes.position.needsUpdate = true;
    E.pts.geometry.attributes.life.needsUpdate = true;
    if (Math.hypot(rt.player.u.pos.x - x, rt.player.u.pos.z - z) < 24) rt.player.addShake(.14);
    // 共通の出来事に寺の門名を渡す。同じ門を門案内でもう一度知らせない。
    rt._gg?.seen.delete(s);
    showGateBreak(rt, `${s.name}、破れる`, F.mode === 'attack' ? s._templePlayerWorked ? 'おぬしの掛矢が効いた。先手と堂へ進め' : '門が開いた。先手と堂へ進め' : '寄せ手が来る。堂を守れ');
    if (F.mode !== 'attack' || F.ending) return;
    const somon = s === F.gateSomon.struct;
    if (F.step !== (somon ? 1 : 2)) return;
    F[somon ? 'somonTaskChanged' : 'sanmonTaskChanged'] = true;
    if (!somon) { F.sanmonOpenT = rt.t; echizenIkkoMorning(rt); } else F.somonOpenT ??= rt.t;   // 11/29 09:55 外堂の守りの刻限（ikkoGezanLateBreak）の起点
    F.target = somon ? OUTER_POS : INNER_POS;
    rt.uninteract('templeGate');
    rt.obj('main', IKKO_GOALS[somon ? 1 : 3], 'main', true);
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.group && v.group.civ) {
      if (k && (k.isPlayer || k.isSub || rt.squad.includes(k)) && !F.civHurt) { F.civHurt = true; rt.objFail('civ'); }
      return;
    }
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
  },
  onRout(rt, g) {
    // 敗走は兵と旗の動きで示す。見出しを止めても、各隊の台詞で同じ知らせを重ねない。
    if (g.team === 1 && !g.civ && sightPoint(rt, g.anchor)) battleEvent(rt, EVENT_UNIT_BREAK, g.anchor, g, 1, false, '寺の守りが崩れ、山の上へ退く');
  },
};

// 12/12 05:55 UTC クラウド 越前一向の持ち主（act bot --mobile 0545：達成 788秒だが、終の逆寄せ（k780_jikan.js）の一波目二十五人を
//   共通の k830WaveSpot が山の斜面の九十五m 先に立て、組の中心が 96→115→89m で八十秒余り止まり、本人は待つだけだった）：
//   新手は寺の道（参道・本堂の裏の山道・奥の院の道）の上で、本人から四十〜六十m の所に立てる。道の上の方（奥山の側）を先に選ぶ（逃げた一揆が取って返す）。
//   ?ik_wave=0 で前の通り（共通の k830WaveSpot）
const IK_WAVE_ROAD = (() => {
  const line = [...SANDO, ...BOT_OKU_ROUTE.slice(1), ...OKU_ROAD.slice(1), [-52, 144], [-70, 212]], out = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 4));
    for (let k = 0; k < n; k++) out.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n });
  }
  return out;
})();
const IK_WAVE_OFF = typeof location !== 'undefined' && /[?&]ik_wave=0/.test(location.search || '');
// 12/25 08:20 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 0754：逆寄せの三波目は山道の四十〜六十m に立てたのに、
//   画面に見える所だったので共通の隠し（spawn_hide.js）が陣へ移し、本人の百十三m 先から七十五秒歩いてやっと着いた（617→692秒・その間なにも起きない）。
//   一・二・四波は見えない所で五十m 前後のまま）：山道の点は今の画面に見えない所だけ選び、無ければ共通の k830WaveSpot（四十〜九十五m・見えない・歩ける）を高さ十八m 内で使う。
//   選んだ所は見えないので、その場に組む（k780PlacePop・信貴山・設楽原と同じ）。数・強さ・刻は同じ。?k1225ikwp=0 で前
const IK_RING_OFF = typeof location !== 'undefined' && /[?&]k1225ikring=0(&|$)/.test(location.search || '');
const IK_WPS_OFF = typeof location !== 'undefined' && /[?&]k1225ikwp=0(&|$)/.test(location.search || '');
// 12/26 04:00 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 0344＝831秒 任務達成：逆寄せの五波・六波は本人の四十五m に立ち、
//   山の坂を秒に一m 足らずで 45→38→30→24m・45→30→18→6m と四十五秒かけて寄り、その間の本人の討0＝波ごとに四十秒ほど何も起きない）：
//   見えない所の輪を四十〜六十m から三十〜四十二m に寄せる（見えない・歩ける・塀を挟まない・高さの決まりは同じ。数・強さ・刻も同じ）。?k1226ikwn=0 で前
const IK_WNR_OFF = typeof location !== 'undefined' && /[?&]k1226ikwn=0(&|$)/.test(location.search || '');
const IK_WD0 = IK_WNR_OFF ? 40 : 30, IK_WD1 = IK_WNR_OFF ? 60 : 42, IK_WRING = IK_WNR_OFF ? [46, 54, 40, 60] : [34, 38, 30, 42];
echizen_ikko.k780WavePlace = (rt, p) => {
  if (IK_WAVE_OFF || !p) return null;
  const W = rt.world, py = W?.heightAt ? W.heightAt(p.x, p.z) : 0;
  for (let i = IK_WAVE_ROAD.length - 1; i >= 0; i--) {
    const q = IK_WAVE_ROAD[i], d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < IK_WD0 || d > IK_WD1) continue;
    if (W?.heightAt && Math.abs(W.heightAt(q.x, q.z) - py) > 18) continue;
    if (!IK_WPS_OFF && seenSpot(rt, q.x, q.z)) continue;
    return { x: q.x, z: q.z };
  }
  if (IK_WPS_OFF) return null;
  // 12/25 12:05 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1149 POSLOG：五波目は山道に見えない点が無く、
  //   共通の k830WaveSpot が遠い方（九十五m）から探すので本人の九十五m 先に立ち、着くまで四十六秒なにも起きなかった（638→684秒））：
  //   共通へ渡す前に、本人の四十〜六十m の輪で、歩ける・道の途中も歩ける・塀を挟まない・高さ十八m 内・見えない所を近い方から探す。?k1225ikring=0 で前
  if (!IK_RING_OFF && W?.walkable && rt.camera) {
    const cam = rt.camera, a0 = Math.atan2(p.z - cam.position.z, p.x - cam.position.x) + Math.PI;
    const lim = Math.min(rt.def?.moveLim || 1e9, (W.half || 1e9) - 4) - 6;
    for (const k of IK_WRING) for (let i = 0; i < 16; i++) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
      const q = { x: p.x + Math.cos(a) * k, z: p.z + Math.sin(a) * k };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || W.walkable(q.x, q.z, W.heightAt(q.x, q.z)) === false || Math.abs(W.heightAt(q.x, q.z) - py) > 18) continue;
      let walk = true;
      for (let j = 1; j < 12 && walk; j++) { const x = q.x + (p.x - q.x) * j / 12, z = q.z + (p.z - q.z) * j / 12; if (W.walkable(x, z, W.heightAt(x, z)) === false) walk = false; }
      if (!walk) continue;
      try { if (rt.army?.wallBetween?.(q, -1, p)) continue; } catch (e) { continue; }
      if (seenSpot(rt, q.x, q.z)) continue;
      return q;
    }
  }
  let q = null;
  try { q = k830WaveSpot(rt, true); } catch (e) { q = null; }
  if (q && W?.heightAt && Math.abs(W.heightAt(q.x, q.z) - py) > 18) q = null;
  return q;
};
if (!IK_WPS_OFF) echizen_ikko.k780PlacePop = true;
// 12/12 06:40 UTC 同じ持ち主（act bot 0612：四波目の組の中心が本人から 54→106m へ離れた＝寄せる先（anchor）が出所のままで、波が出所の辺りの味方を追った）：
//   上田・河田と同じく三秒ごとに波の寄せる先を本人の辺りへ。?ik_wt=0 か ?ik_wave=0 で前
const IK_WT_OFF = typeof location !== 'undefined' && /[?&]ik_wt=0/.test(location.search || '');
const IK_WTB_OFF = typeof location !== 'undefined' && /[?&]ik_wtb=0/.test(location.search || '');
const IK_ARR_OFF = typeof location !== 'undefined' && /[?&]k1224ika=0/.test(location.search || '');
const IK_LEAD_OFF = typeof location !== 'undefined' && /[?&]k1224iklead=0/.test(location.search || '');
const IK_K0_OFF = typeof location !== 'undefined' && /[?&]k1225ikk0=0(&|$)/.test(location.search || '');
const IK_PREV_OFF = typeof location !== 'undefined' && /[?&]k1224ikprev=0/.test(location.search || '');
echizen_ikko.k780WaveTick = (rt, W, dt) => {
  if (IK_WAVE_OFF || IK_WT_OFF || !W?.g || W.g.routed) return;
  echizen_ikko._ikFsOn = true;
  // 12/24 03:50 UTC クラウド 越前一向の持ち主（act bot --mobile 0327・0332 の逆寄せ：新手は本人の四十〜六十m の山道に立つので、立った時から「着いた」と数えられ、
  //   山の坂を二十〜三十秒かけて寄る間に共通の四十五秒が減り、本人と斬り合えたのは一波あたり十〜二十秒・波の討 0〜3・侍大将は一度も討てず）：
  //   新手の中心が本人の二十m 内に来るまでは「着いた」時刻を今に置き直す（四十五秒は斬り合いが始まってから数える。百十秒の上限と十三分の締めは同じ）。?k1224ika=0 で前
  if (!IK_ARR_OFF && !W.ikArr) {
    const P0 = rt.player?.u?.pos, c = P0 && W.g.count && W.g.center ? W.g.center() : null;
    if (c && Math.hypot(c.x - P0.x, c.z - P0.z) < 20) W.ikArr = true;
    else W.arr = rt.t;
  }
  // 12/24 05:45 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0534 POSLOG・0415 の★：逆寄せの新手二十四人は本人の四十〜六十m の山道に立つのに、
  //   侍大将だけは共通の見えない所への移し（spawn_hide.js lastGate）で麓の陣 (-56〜-69,-25〜-34)＝本人の百二十m 先・三十m 下へ飛ばされ、
  //   惣門の塀 (-13,-8) で止まって三波とも本人の所へ来ず「侍大将を討て」が一度も果たせなかった）：
  //   波の頭の二十秒のうちに、侍大将が自分の組の兵の中心から三十五m より離れていたら、組の中心に一番近い兵の脇へ戻す（組と同じく見えない山道から寄る）。?k1224iklead=0 で前
  if (!IK_LEAD_OFF && W.lead && !W.ikLeadOk && rt.t - (W.t0 || 0) < 20) {
    const L = W.lead;
    if (!L.alive || L.gone) W.ikLeadOk = true;
    else {
      let cx = 0, cz = 0, n = 0;
      for (const u of W.g.units) if (u !== L && u.alive && !u.gone) { cx += u.pos.x; cz += u.pos.z; n++; }
      if (n >= 3) {
        cx /= n; cz /= n;
        if (Math.hypot(L.pos.x - cx, L.pos.z - cz) <= 35) W.ikLeadOk = true;
        else {
          let best = null, bd = 1e9;
          for (const u of W.g.units) if (u !== L && u.alive && !u.gone) { const d = Math.hypot(u.pos.x - cx, u.pos.z - cz); if (d < bd) { bd = d; best = u; } }
          const Wd = rt.army.world || rt.world, x = best.pos.x + 1, z = best.pos.z;
          const ok = !Wd?.walkable || Wd.walkable(x, z, Wd.heightAt(x, z)) !== false;
          L.pos.x = ok ? x : best.pos.x; L.pos.z = ok ? z : best.pos.z; L.pos.y = Wd?.heightAt ? Wd.heightAt(L.pos.x, L.pos.z) : best.pos.y;
          L.mesh?.position.copy(L.pos);
          L.moveTo = null; L.fleePath = null; L.aiT = 0; if (L.stk) L.stk.wp = null;
          L.warpedOnce = true;   // 12/24 06:05 同じ持ち主（act bot 0601 ★「兵が一息で飛んだ」＝この戻しを audit が数えた）：組と一緒に出た事にする（b_tano・b_odani と同じ印）
          W.ikLeadOk = true;
        }
      }
    }
  }
  // 12/24 14:20 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1404 POSLOG：三波目・四波目は時切れ（着いて四十五秒）で次へ移るのに、
  //   前の波の残り（取って返す新手）が退かずに本人の辺りへ寄せ続け、本人の二十五m 内の敵が五十四〜八十九人に積もった。本人は命の下限二割六分・息0〜12 のまま
  //   囲みの退き（避）を八十秒続けて討0＝波ごとに斬り合う流れが崩れた）：新しい波が立った時、前の波の組の残りは山の上へ退かせる（崩れとして扱い、討ち取りの数は同じ）。?k1224ikprev=0 で前
  if (!IK_PREV_OFF && !W.ikPrevDone) {
    W.ikPrevDone = true;
    for (const g of rt.army.groups || []) {
      if (g === W.g || g.routed || g.team !== W.g.team || g.name !== W.g.name || !(g.count > 0)) continue;
      g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false;
      rt.army.routStep?.(g, 0);
    }
  }
  // 12/25 08:15 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 0808 の逆寄せ：上の退かせで前の波の残りが本人の辺りを逃げる間に、
  //   本人がその逃げる兵を討った数まで新しい波の「本人の討ち取り」に数えられ、四波目は立って十一秒で済み（討6・波の兵は一人も討たず）、
  //   続く五〜八波は兵の上限で八・一・一・八人しか立たず三十三秒で四波を使い切った＝波ごとに斬り合う流れが崩れた）：
  //   新しい波の「本人の討ち取り」は、その波の組から減った人数より多く数えない（数・強さ・刻は同じ）。?k1225ikk0=0 で前
  if (!IK_K0_OFF && W.n > 0) {
    const k = rt.stats?.kills || 0, lost = Math.max(0, W.n - (W.g.count || 0));
    if (k - (W.k0 || 0) > lost) W.k0 = k - lost;
  }
  W.ikAimT = (W.ikAimT || 0) - (dt || 0);
  if (W.ikAimT > 0) return;
  W.ikAimT = 3;
  const P = rt.player?.u, p = P?.pos;
  if (p) W.g.anchor = { x: p.x, z: p.z };
  // 12/12 07:55 UTC 同じ持ち主（act bot 0723：二波とも二十五人が本人の十五m 内に四十五秒いて討0。描かずの調べ _eikko_waveprobe.mjs WIN=1 で
  //   波の兵の相手は全員味方（k781solo で近い味方へ）で、本人に掛かる者が0だった）：本人の三十m 内・高さ四m 内の波の兵から、
  //   本人に掛かる者が四人になるまで近い順に本人を相手にさせる（敵の数・強さは同じ）。?ik_wt=0 で前
  if (!P?.alive || P.noTarget) return;
  const us = W.g.units || [];
  // 12/23 11:25 UTC クラウド 越前一向の持ち主（act bot --mobile 1113 545秒 ★「すぐそばの敵が6秒以上なにもしない」＝逆寄せ二波の侍が本人の三・五m 内で
  //   狙い無し・号令 attack：本人に掛かる四人の枠が埋まると、すぐ脇の波の兵が誰も狙わず立つ）：四m 内で狙いも振りも無い波の兵は、枠の外でも本人へ掛からせる。?ik_wtb=0 で前
  if (!IK_WTB_OFF) for (const u of us) {
    if (!u.alive || u.fleeing || u.downed || u.dying || u.target || u.atk) continue;
    if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 4 && Math.abs(u.pos.y - p.y) < 3) { u.target = P; u.aiT = 0; }
  }
  let on = 0;
  for (const u of us) if (u.alive && !u.fleeing && u.target === P) on++;
  if (on >= 4) return;
  const cand = [];
  for (const u of us) {
    if (!u.alive || u.fleeing || u.downed || u.dying || u.target === P) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d < 30 && Math.abs(u.pos.y - p.y) < 4) cand.push([d, u]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, u] of cand) { if (on >= 4) break; u.target = P; u.atk = null; u.aiT = 0; on++; }
};

// 12/24 18:45 UTC クラウド 越前一向の持ち主（act bot --mobile 1459 714秒 ★★・0843 769秒 ★★：終の逆寄せ「取って返す新手」十八〜二十五人が
//   本人から遠い粗い動き（qualityAbstract）で行き先を失い (-9,33)・(-13,26) の一点に重なったまま立つ。敵の遠い兵の重なりは共通の K1252（味方だけ）では解かれない）：
//   関ヶ原・岐阜・山中城と同じく、攻める組の遠い兵の重なりを解く（army_move.js farSeparateIdleAttack・守りの立ち位置は動かさない）。?k1224ikfs=0 で前
const IK_FS_ON = !(typeof location !== 'undefined' && /[?&]k1224ikfs=0\b/.test(location.search));
// 12/24 20:45 UTC クラウド 越前一向の持ち主（19:05 の残り：重さの帳 gate ✕ の疑い）：重なりを解く手は終の逆寄せの波が立ってからだけ効かせる
//   （それまでの山狩り・惣門・外堂・本堂の間は前のまま＝遠い兵の見回りを足さない）。戦の始めに update で切る
Object.defineProperty(echizen_ikko, 'farSeparateIdleAttack', { configurable: true, get() { return IK_FS_ON && this._ikFsOn === true; } });

echizen_ikko.force = (rt) => {
  const F = rt.flags;
  const a = (F.attackers || []).reduce((s, b) => s + b.aliveNominal(), 0);
  const b = (F.defenders || []).reduce((s, b) => s + b.aliveNominal(), 0);
  // 両軍の数は史実の規模で（K196）：越前攻めの織田三万余・一揆勢二万（木ノ芽峠の戦と同じ目安・仮）を100%に、局地の名目の残りの割合で減らす
  const ra = Math.min(1, a / (F.attackTotal || 1)), rb = Math.min(1, b / (F.defendTotal || 1));
  // 11/18 K358 クラウド kaito2（初めての目の写真）：右上の「仮30,000人」の「仮」が何か分からない。字を外す（数はそのまま）
  // 11/18 クラウド kaito2（K365 両軍の人数）：局地の名目の割合をそのまま掛けると、一揆を討ち平らげた織田が七分で 30,000→14,493 と半分に減って見えた（史実の織田の損は少なく、一揆は数万が討たれた）。織田の減りは三割に
  // 12/31 調べ物の帳 O4（K1985）：三万は越前攻めの全軍。大滝寺の山狩りは滝川の一手なので一桁下げる（数は史料に無く推し）。?sj1984b=0 で前
  const SJ84 = (typeof location === 'undefined' || !/[?&]sj1984b=0(&|$)/.test(location.search)), N0A = SJ84 ? 3000 : 30000, N0B = SJ84 ? 2000 : 20000;
  const A = { v: Math.round(N0A * (1 - (1 - ra) * 0.3)), v0: N0A }, B = { v: Math.round(N0B * rb), v0: N0B };
  return F.mode === 'attack' ? { a: A.v, a0: A.v0, b: B.v, b0: B.v0, casualtiesCounted: true } : { a: B.v, a0: B.v0, b: A.v, b0: A.v0, casualtiesCounted: true };
};
// 11/22 07:30 UTC クラウド 越前一向の持ち主（K582：信長で出陣の版が act bot で 0/4＝全員鉄砲の旗本百が本人について外堂・本堂の衆徒の薙刀と斬り合い、一割五分を切って「本陣崩る」）：
//   山狩りの供は槍を前に立てる（諏訪原・田野と同じ）。供の数を戦で決めるので、負けは信長が討たれた時だけ
echizen_ikko.lordHata = { spear: 30, gun: 20 };
echizen_ikko.sides = { a: { name: '織田軍・滝川一益の手', mon: 'takigawa' }, b: { name: '大滝寺の守り', mon: 'namu' } };
echizen_ikko.date = () => '天正三年 八月十六日〜十七日';
echizen_ikko.history = '天正三年（1575）の越前攻め。信長公記巻八は八月十五日の風雨の進軍と、同夜の府中龍門寺への潜入・奪取と近辺への放火、それに続く一揆勢の退却を記す。大滝寺は府中の東の白山信仰の寺で、龍門寺や豊原寺とは別の場所。大瀧神社の由緒と越前和紙の案内は、滝川一益が堂塔を焼き払ったと伝える。大滝寺での夜討ちの日時・霧・局地の兵数・布陣は確認できず、参道から山上を押さえる遊び用の補いとした。画面の兵数もこの場の仮の数。神社庁の由緒にある六、七百の社僧は鎌倉期の記述で、この戦の兵数には使わない。国交省の古社寺案内では兵火を天正九年ともする。信長公記は十五日の後、山林へ逃げた者を「男女を隔てず斬り捨てよ」と山狩りさせたと記す。遊びはこの十六日からの山狩りの中に大滝寺を置き、手向かう衆徒だけを的にする。';
// 装備の復元上の留保を、作り手向けの注記だけでなく戦の解説にも残す。
echizen_ikko.history += '滝川一益の筋兜・黒漆の具足・刀は、当日の所用品を特定した姿ではなく復元案。銀水牛の脇立・黒糸威・赤地の陣羽織は時代祭の復元装束に見られる姿を参考にしたもので、この戦での着用を裏付けるものではない。陣羽織は展示紹介の立四窠紋を参考に、外丸のない四弁の竪木瓜で補い、隊旗の丸に竪木瓜と分けた。展示品の細部や当日の着用を確定したものではない。脇立の角の輪郭と寸法は展示の姿を参考にした補完。面頬を省いた姿も当日の非着用を示すものではない。丸に竪木瓜は滝川家の目印として使うが、この場の旗の色や寸法は仮定。金の三つ団子の馬印は伝承にちなみ、三球の大きさ・並べ方と麓の据え方は復元した。大滝寺の守将名は確認できないため、ほかの戦場の武将や豪傑の逸話は加えていない。';

echizen_ikko.history += '銀水牛脇立の丸い縁と、根元から先へ薄くなる断面は、立体として見せるための補完で、伝来品の実測に基づくものではない。';
echizen_ikko.history += '脇差の鍔は打刀と揃う薄い鉄の縦長形で補い、切羽と柄の縁も厚みに合わせた。刀剣博物館の実用刀の材料の説明を参考にした復元案で、一益の所用品の材質・形・寸法を特定したものではない。';
echizen_ikko.history += '脇立の根元には兜へ留める受け金と鋲を補った。取り付け方・寸法・金具の色は復元上の仮定で、一益の所用品の構造を確認したものではない。';
echizen_ikko.history += '陣羽織の前身頃・裏地・胸の留め紐も着衣としての形を補った復元案で、一益の所用品の寸法や仕立てを示すものではない。';
echizen_ikko.history += '前身頃の襟元・前端・脇・裾は表地と裏地をつなぎ、布の厚みを補った。これも復元上の補完で、伝来品の縫製を再現したものではない。';
echizen_ikko.history += '兜を顎の下で留める忍緒を補った。色・通し方・結び方は復元案で、一益の所用品を確認したものではない。';
echizen_ikko.history += '刀の下緒と栗形は納刀して指揮する間も残す。刀剣博物館の刀装部位の説明を参考にした一般的な拵えの補完で、一益の所用品の色や結び方を示すものではない。';
echizen_ikko.history += '胴の裾には刀の下緒を受ける上帯を補った。名古屋刀剣博物館の着付け解説を参考にした復元案で、帯の色・幅・結び方は一益の所用品を確認したものではない。';
echizen_ikko.history += '刀剣博物館が説明する反りのある日本刀を参考に、長い鞘にも反りを補った。反りの量と拵えは既存の刀身に合わせた復元案で、一益の所用品の実測ではない。';
echizen_ikko.history += '大小の鞘は刀身を納める扁平な断面で補い、長い鞘の鯉口と鐺も同じ厚みにそろえた。刀装部位は刀剣博物館の説明を参考にしたが、断面の厚みの比率は復元上の仮定で、一益の所用品の実測ではない。';
echizen_ikko.history += '脇差の鞘にも浅い反りと鐺を補った。大小の柄は扁平な断面とし、長い刀の縁と脇差の縁・頭を補った。刀剣博物館の大小と刀装の解説を参考にした復元案で、当日の一益の所用品や反りの量・断面の比率・金具の仕様を確認したものではない。';
echizen_ikko.history += '腰の大小の柄には、菱巻の窓から鮫皮がのぞく形を補った。刀剣博物館の刀装解説を参考にした一般的な復元で、柄巻の色・巻き方は一益の所用品を特定したものではない。';
echizen_ikko.history += '腰の大小にも目貫を補った。刀剣博物館の刀装解説を参考にした簡素な金具の復元で、意匠・材質・表裏の位置は一益の所用品を確認したものではない。長い刀を抜いた時はその柄と目貫を腰に重複させず、脇差は残す。';
echizen_ikko.history += '長い鞘の栗形には紐を通す穴を設け、下緒を鞘の外側から上帯へ返す形に改めた。刀剣博物館の刀装部位の説明を参考にした一般的な構造の補完で、穴の向き・寸法・結び方は一益の所用品を確認したものではない。';
echizen_ikko.history += '脇差にも穴のある栗形と上帯へ返す下緒を補い、長い刀を抜いた間も残す。刀剣博物館の打刀拵の解説を参考にした復元案で、脇差の栗形の位置・緒の長さ・結び方は一益の所用品を確認したものではない。';

echizen_ikko.history += '腰の大小には鍔の両面を受ける切羽を補った。刀剣博物館の刀装具の解説を参考にした一般的な構造の復元で、厚み・輪郭・銅色は一益の所用品を確認したものではない。長い刀を抜いた時は腰に切羽を重複させず、脇差には残す。';
echizen_ikko.history += '納刀時の大小にも鯉口の縁を補った。刀剣博物館の打刀拵の部位解説を参考にした復元案で、縁の色・厚みは一益の所用品を確認したものではない。脇差の縁は長い刀を抜いた間も残す。';
echizen_ikko.history += '腰の大小には、茎を柄へ固定する目釘を目貫と別に補った。名古屋刀剣博物館の刀装具解説を参考にした一般的な構造の復元で、位置・太さ・色は一益の所用品を確認したものではない。長い刀の抜刀中は腰の柄とともに隠し、脇差には残す。';
echizen_ikko.history += '長い刀の鍔は納刀中も抜刀中と同じ薄い縦長の鉄鍔とし、切羽と縁をその厚みにつないだ。刀装の部位は刀剣博物館の解説を参考にしたが、鍔の輪郭・寸法・鉄の質感は既存の刀に合わせた復元案で、一益の所用品を確認したものではない。';
echizen_ikko.history += '打刀の柄頭も納刀中と抜刀中で鉄色にそろえ、腰の脇差と合わせた。刀剣博物館の実用刀の材料の説明を参考にした復元案で、一益の所用品の材質を特定したものではない。';
echizen_ikko.history += '大小の鞘尻を覆う鐺も、鍔・縁・頭とそろう鉄色に改めた。刀剣博物館の実用刀の材料の説明を参考にした復元案で、一益の所用品が鉄製だったと確認したものではない。納刀中と抜刀中で同じ鞘を使う。';
echizen_ikko.history += '抜刀した打刀の鯉口には、外面の裏が透けないよう木の内壁を補った。刀剣博物館の木製の鞘の説明を参考にした復元案で、内壁の色・厚みは一益の所用品を確認したものではない。';
echizen_ikko.history += '抜刀中の鞘本体の口側を塞いでいた面を除き、反りに沿う内壁と暗い奥を補った。内側の深さ・色は見た目のための復元で、一益の所用品の実測ではない。';
echizen_ikko.history += '筋兜の八幡座の中央には天辺の穴と内壁・暗い裏地を補い、遠景でも座と穴を残した。福岡市博物館の筋兜の解説を参考にした構造の復元で、穴径・金具・裏地の色は一益の所用品を確認したものではない。';
echizen_ikko.history += '筋兜の鉢には、矧板の縁を折り立てた筋を黒漆の立体で補った。千葉県立中央博物館大多喜城分館の解説を参考にした一般的な構造の復元で、三十二間という数・筋の高さは一益の所用品を確認したものではない。';
echizen_ikko.history += '筋兜の後頭部には、笠印を付ける鐶と座金・留め軸を補った。千葉県立中央博物館大多喜城分館の筋兜の解説を参考にした一般的な構造の復元で、鐶の寸法・色・留め方は一益の所用品を確認したものではない。';

echizen_ikko.history += '錣の裾には交差する菱縫の緒を補った。刀剣ワールド所蔵の黒漆塗本小札紺糸威丸胴具足の錣を参考にした一般的な構造の復元で、緒の色・数・縫い方は一益の所用品を確認したものではない。';
echizen_ikko.history += '兜の前面の篠垂は鉢の曲面に沿う薄い筋金で補った。山口県の文化財解説を参考にした一般的な構造の復元で、金色・幅・本数は一益の所用品を確認したものではない。';
echizen_ikko.history += '眉庇には裏面と板の小口を補った。千葉県立中央博物館の鉄板製の真向の解説を参考にした構造の復元で、板厚は一益の所用品の実測ではない。';
echizen_ikko.history += '錣は高画質の近景・遠景とも四段を保ち、札の裏面と上下・左右の小口を補った。千葉県立中央博物館の札の解説を参考にした復元案で、段数・板厚・裏の仕上げは一益の所用品を確認したものではない。';
echizen_ikko.history += '陣羽織の背面も、高画質の近景・遠景とも裏地を残し、肩口・裾・脇で表地とつなぐ袷仕立てとして補った。東京国立博物館所蔵の陣羽織の仕立てを参考にした一般的な復元で、色・厚み・裁ちは一益の所用品を確認したものではない。';
echizen_ikko.history += '吹返しには無地の包革と上下の覆輪を補い、高画質の遠景でも縁の金具を残した。千葉県立中央博物館の革所と金具廻りの解説を参考にした一般的な復元で、革の色・金具の仕様は一益の所用品を確認したものではない。';
echizen_ikko.history += '眉庇と吹返しの表裏には無地の包革を補い、眉庇の覆輪も高画質の遠景で保った。千葉県立中央博物館の金具廻りを表裏とも革で包む解説を参考にした復元案で、革の色・文様の有無・覆輪の仕様は一益の所用品を確認したものではない。';

echizen_ikko.history += '肩上と胸板の鐶をつなぐ高紐を補い、高画質の近景・遠景とも留める構造を残した。刀剣ワールド桑名・多度別館の甲冑の部位解説を参考にした一般的な復元で、色・通し方・寸法は一益の所用品を確認したものではない。';
echizen_ikko.history += '袖の裾板には補強の菱縫を補い、高画質の遠景でも段板と吊り紐を保った。福井市立郷土歴史博物館の甲冑解説を参考にした一般的な構造の復元で、黒い緒の色・交差の数・寸法は一益の所用品を確認したものではない。';
echizen_ikko.history += '草摺も高画質の近景・遠景とも七間五段の板の形を保った。以前に参考とした京都国立博物館所蔵の紺糸威鉄二枚胴具足は十八世紀の作例で、天正三年の装備の根拠にはしない。七間五段の構成は文化庁が紹介する桃山期の本多忠勝所用の黒糸威胴丸具足でも確認できるが、忠勝の具足を一益の所用品とみなすものではない。草摺の裏面と縁にも厚みを補った。段数・色・寸法・板厚・裏の仕上げは一益の所用品を確認したものではなく復元案。';

echizen_ikko.history += '黒糸威の胴には右脇の合わせと引合緒・内側の鎧下を補い、高画質の近景・遠景とも着脱する構造を残した。兵庫県立歴史博物館の胴丸の解説を参考にした一般的な復元で、合わせの幅・緒の数や位置は一益の所用品を確認したものではない。';
echizen_ikko.history += '袖の冠板には裏面と上下・左右の小口を補い、高画質の近景・遠景で板の厚みを保った。千葉県立中央博物館の鉄板製の金具廻りの解説を参考にした一般的な構造の復元で、板厚・寸法・黒漆は一益の所用品を確認したものではない。';
echizen_ikko.history += '草摺の裾板にも、補強と装飾を兼ねる菱縫の緒を補った。福井市立郷土歴史博物館の解説を参考にした一般的な構造の復元で、黒い緒の色・数・寸法は一益の所用品を確認したものではない。';

echizen_ikko.history += '一益の臑当の上下の緒には、後ろで留める結びと短い端を補い、高画質の遠景でも緒を残した。名古屋刀剣博物館の小具足の解説を参考にした一般的な構造の復元で、緒の色・位置・結び方は一益の所用品を確認したものではない。';
echizen_ikko.history += '佩楯には小札を支える家地の裏面と縁を補い、高画質の近景・遠景で残した。名古屋刀剣博物館の佩楯の解説を参考にした一般的な構造の復元で、黒い家地の色・厚みは一益の所用品を確認したものではない。家地は別の武将の威色と混ざらないように共有する。';
echizen_ikko.history += '一益の籠手は、高画質の遠景でも肘金と三本の篠を保ち、手甲と同じ黒漆で補った。名古屋刀剣博物館の籠手の解説を参考にした一般的な仕上げの復元で、篠の数・寸法・黒漆は本人の所用品を確認したものではない。黒い家地と漆の部品は色を含めて共有し、別の武将の威色を混ぜない。';
echizen_ikko.history += '一益の袖の小札板の両端には耳糸を補い、高画質の近景・遠景とも袖と一緒に動かす。福井市立郷土歴史博物館「甲冑の美」の解説を参考にした一般的な構造の復元で、黒い緒の色・通し方・寸法は本人の所用品を確認したものではない。';
echizen_ikko.history += '一益の草摺の小札板の両端にも耳糸を補い、五段の折り返しに沿わせた。高画質の近景・遠景とも腰の形へ結合して使い回す。福井市立郷土歴史博物館「甲冑の美」の解説を参考にした一般的な構造の復元で、黒い緒の色・通し方・太さは本人の所用品を確認したものではない。';

// 軍議（gungi.js と同じ考え方。b_kinome.js F9・b_hiei_mtn.js と同じ作り）：四つの作戦から一つを選ぶ
//   ①front：参道一本で真っ直ぐ本堂へ（早いが、本堂の守りが厚いまま）
//   ②valley（既定）：別手が谷の道から回り込み、本堂を挟み撃つ（伏兵に遭いやすいが崩しやすい）
//   ③fire：先に外堂へ火を放ち、煙と夜霧に紛れて進む（守りの士気を削るが、攻め手も見通しが悪くなる）
echizen_ikko.gungi = (rt) => {
  const F = rt.flags;
  if (F.mode !== 'attack' || !rt.G.lord) return null;   // 守る側は作戦を選ばない（AI 任せ。setRoute で参道・谷の道を歩かせる）
  const G = {
    center: { x: 0, z: -60 }, dist: 110,
    units: [{ id: 'plan', name: '攻め方（滝川一益の手）', group: () => F.mainSpear && F.mainSpear.real, nominal: () => (F.mainSpear ? F.mainSpear.aliveNominal() : 0) }],
    routes: [
      { id: 'front', name: '参道から本堂へ攻め上る' },
      { id: 'valley', name: '谷の道から回り込み、本堂を挟み撃つ' },
      { id: 'forest', name: '五箇の里裏の森から回り込む' },
      { id: 'fire', name: '外堂へ寄って火を放ち、守りを退かせる' },
    ],
    default: { plan: 'valley' },
    enemy: [
      { name: '外堂の守り（数は不明）', known: false },
      { name: '大滝寺の衆徒（本堂）', known: false },
      { name: '谷筋の守り（様子は不明）', known: false },
    ],
    onStart: (assign) => echizen_ikko.onGungiStart(rt, assign),
  };
  const auto = window.__echizenStrategy || (/[?&]bot/.test(location.search) ? 'valley' : null);
  if (auto) { echizen_ikko.onGungiStart(rt, { plan: auto }); return null; }
  return G;
};
echizen_ikko.onGungiStart = (rt, assign) => {
  rt.flags.strategy = (assign && assign.plan) || 'valley';
};

// 素直な遊び手：門前でも打ち手に応戦する。退避・傷を縛る判断は playbot の共通処理に任せる。
// 12/19 19:00 UTC クラウド 越前一向の持ち主（act bot --mobile 1851 POSLOG_X：奥の院の段 285〜523秒 息 6〜15 の bot が退き（避・庇）で
//   味方の方へ下がり続け、本堂の下 (-4,-29) から麓 (-30,-153) まで百二十m 余り山を下りて二百五十秒 討1・段が七百秒・13分で討4）：
//   山狩りの段（step 3）で奥の院から四十五m より下（麓の側）へ下がった後は、命が三割五分あるうちは退かずに受けて立つ（それより上では今まで通り）。?k1219ikd=0 で前
const IK_DUEL_OFF = typeof location !== 'undefined' && /[?&]k1219ikd=0(&|$)/.test(location.search);
// 12/20 03:50 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず POSLOG 0337：達成 707秒 討33 のうち段2〜5（惣門・外堂・山門・本堂 76〜306秒）は討0。
//   その間 bot は命 108〜110（満ち）のまま、外堂の衆徒・『衆徒 山の西 下 一』十九人に寄られて囲みの退き（避）を続けた＝人の遊び方と違う）：
//   惣門〜本堂の段（step 1・2）は、命が多いうちは囲まれても退かずに受けて立つ。?k1220ikd=0 で前
// 12/23 01:30 UTC クラウド 越前一向の持ち主（12/20 0401：本堂で命53まで斬り合って奥の院へ入り、息の切れた避けのまま削られて倒れた）：
//   惣門・外堂（step 1）は六割、本堂（step 2）は七割を割れば今まで通り退く＝奥の院へ命を残して入る
const IK_DUEL12_OFF = typeof location !== 'undefined' && /[?&]k1220ikd=0(&|$)/.test(location.search);
// 12/24 04:35 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0421 POSLOG：終の逆寄せの一波目二十五人が本人の十四m まで寄った 518〜538秒、
//   bot は命 102〜110（満ち）のうちから囲みの退き（避）に入り、(19,40) で速さ0 のまま息 2〜9 で削られ命 110→24、波は討0 のまま時切れで退いた＝
//   人の遊び方と違い、逆寄せで斬り合わない）：逆寄せの波の間は、命が五割あるうちは囲まれても退かずに受けて立つ（botBrain の波の頭が突く）。?k1224ikwd=0 で前
const IK_WAVEDUEL_OFF = typeof location !== 'undefined' && /[?&]k1224ikwd=0(&|$)/.test(location.search);
echizen_ikko.botDuel = (b) => {
  const F = b.flags, u = b.player?.u, oku = F?.SZ?.byId?.oku?.pos;
  if (!IK_WAVEDUEL_OFF && u && F?.mode === 'attack' && b._k780j && !b._k780j.done && b._k780j.wave) return u.hp > u.maxHp * 0.5;
  if (!IK_DUEL12_OFF && u && F?.mode === 'attack' && !F.ending && (F.step === 1 || F.step === 2)) return u.hp > u.maxHp * (F.step === 2 ? 0.7 : 0.6);
  if (IK_DUEL_OFF || !u || !oku || F.mode !== 'attack' || F.step !== 3 || F.ending) return false;
  return u.pos.z < oku.z - 45;
};
// 12/19 21:20 UTC クラウド 越前一向の持ち主（19:05 の［未］act bot 1856-2：山狩りの段で鉄砲・弓の避け足（playbot の cover・botCovering）が
//   射手と直角へ三歩ずつ横へ逃げ、山の斜面では毎回 麓の側（z の小さい側）へ流れて z −66 まで下がり、奥の院の段が四百九十秒に延びた。botDuel は退きだけで避け足は外）：
//   山狩りの段（step 3）だけ、避け足の一歩が今より一m 余り麓の側へ下がる向きなら塞がった扱いにする（逆の側が通ればそちら・両方麓なら避けない）。?k1219ikc=0 で前
const IK_COVER_OFF = typeof location !== 'undefined' && /[?&]k1219ikc=0(&|$)/.test(location.search);
echizen_ikko.botCoverBlocked = (b, from, to) => {
  const F = b.flags;
  if (IK_COVER_OFF || F?.mode !== 'attack' || F.step !== 3 || F.ending) return false;
  return to.z < from.z - 1;
};
const IK_GC_OFF = typeof location !== 'undefined' && /[?&]k1223igc=0(&|$)/.test(location.search || '');
const IK_GC2_OFF = typeof location !== 'undefined' && /[?&]k1225ikgc=0(&|$)/.test(location.search || '');
function ikGateCrowdGuard(rt) {
  const F = rt.flags, g = F.ikkoGateCrowd.real || F.ikkoGateCrowd;
  if (rt.t < (F.ikGcT || 0)) return;
  F.ikGcT = rt.t + 1;
  const alive = F.gateSomon?.struct?.alive, me = rt.player?.u, a = g.anchor;
  if (alive && me && a && Math.hypot(me.pos.x - a.x, me.pos.z - a.z) < 25) F.ikGcNear = true;
  // 12/25 01:40 UTC クラウド 越前一向の持ち主（act bot --mobile 0114・0119：二割でも山狩りの段（step 0）の71〜86秒に麓の後備え・村の兵・鉄砲が
  //   群れ十二人を討ち尽くし（kill の src を POSLOG で見た）、惣門の段は本人の前に一人も残らず討0）：本人が来るまでは三分に（0136：惣門の段で一割でも本人が竹束の後ろを登る十秒に味方の槍が四人を討った）。
  //   数と並びと本人の刃は同じ。?k1225ikgc=0 で前（二割）
  //   もう一つの根：山狩りの間に本人が群れの二十五m 内を通り過ぎると ikGcNear が立ったまま五割に戻り、そのまま削られていた（0126・0129 の kill の割合 0.5）。
  //   五割は、惣門の段（step 1）で本人が今 二十五m 内に居る時だけにする（立てっぱなしにしない）。
  const nowNear = me && a && Math.hypot(me.pos.x - a.x, me.pos.z - a.z) < 25;
  // 12/25 16:50 UTC クラウド 越前一向の持ち主（act bot 1646：本人が群れの二十五m 内へ入った124〜150秒に、五割で滝川一益の手・谷筋へ回る手・麓の後備えが
  //   十二人のうち十人を討ち、本人の討1）：近い時も一割二分にして、群れを本人の刃に残す。?k1225iknr=0 で前（五割）
  const k = !alive ? null : IK_GC2_OFF ? (F.ikGcNear ? 0.5 : 0.2) : F.step && nowNear ? (IK_NR_OFF ? 0.5 : 0.12) : 0.03;
  for (const u of g.units || []) if (u.alive && u.takeNonPlayer !== k) u.takeNonPlayer = k ?? undefined;
  // 12/25 15:55 UTC クラウド 越前一向の持ち主（act bot 1521・1535：段2 の本人の討0＝門前の群れが山狩りの46〜59秒に共通の総掛かり（all_out.js）に押され、
  //   惣門の前から参道を二十m 下りて府中三人衆・前田の手に呑まれていた）：門が立つ間は持ち場を崩さぬ備（stay・stayFirm）にし、門が破れたら戻す。?k1225ikst=0 で前
  if (!IK_ST_OFF) {
    if (alive) { if (!g.stayFirm) { g._ikSt = { stay: g.stay, firm: g.stayFirm }; g.stay = true; g.stayFirm = true; } }
    else if (g._ikSt) { g.stay = g._ikSt.stay; g.stayFirm = g._ikSt.firm; g._ikSt = null; }
  }
}
const IK_NR_OFF = typeof location !== 'undefined' && /[?&]k1225iknr=0(&|$)/.test(location.search || '');
const IK_ST_OFF = typeof location !== 'undefined' && /[?&]k1225ikst=0(&|$)/.test(location.search || '');
// 12/24 08:40 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0818：任務達成 475秒の後の逆寄せで、侍大将（命倍）と二十五人の波を三つ受けるうちに
//   命が削られ続け、561秒で命二割を切って組頭が『退』で締め＝一戦 9分台（K804 の十二〜十八分に届かず）。もう一本 0818-2 は 762秒。前の 0610 も 586秒）：
//   天王寺（b_tennoji.js k780HoldTick）と同じく、十二分までは逆寄せの間の命の下限を二割六分に（『退』にしない）、波と波の間（「息を整えよ」）は命を五割五分まで戻す。
//   波の上限は八→十二（信貴山と同じ・締めは十三分の刻のまま・波の大きさと強さは同じで重さは変わらない）。?k1224ikhp=0 で前
const IK_HP_OFF = typeof location !== 'undefined' && /[?&]k1224ikhp=0(&|$)/.test(location.search);
if (!IK_HP_OFF) {
  echizen_ikko.k780MaxWaves = 12;
  echizen_ikko.k780HoldTick = (rt, dt) => {
    // 12/26 01:50 UTC クラウド 越前一向の持ち主（act bot --mobile 0134 の二秒刻み：終の逆寄せの 577〜819秒、戦の update が止まる（jikanFrozen）ので
    //   組の立て直し・補い（ikSquadSteady・ikSquadMend）も二百四十秒回らず、組の者は皆 討たれて本人ひとりが新手二十五人の波を三つ受け命 25 まで削られた）：
    //   止まっている間だけ、ここから組の立て直しと補いを回す（中身は同じ・兵の数は組の上限まで・?k1226ikfw=0 で前）
    if (!IK_FW_OFF && rt._k780j && (rt._k780j.frozen && !rt._k780j.done || rt._k780j.frozenEnd) && !rt.over) { try { ikSquadSteady(rt, dt || 0); ikSquadMend(rt, dt || 0); } catch (e) { /* そのまま */ } }
    if ((rt.t || 0) >= 720) return;
    const mu = rt.player?.u, S = rt._k780j;
    if (!mu?.alive || rt.G?.lord) return;
    const lo = S && !S.wave && S.gap != null ? 0.55 : 0.26;
    if (mu.hp < mu.maxHp * lo) mu.hp = mu.maxHp * lo;
  };
}
echizen_ikko.botDuringEnding = (b) => !!(b._k780j && !b._k780j.done && b._k780j.wave);   // 12/12：逆寄せの波の間は締めでも下の頭を回す
echizen_ikko.botBrain = (b, inp, { goTo, patientStrike, strikeTarget, canStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  inp.leftPressed = false; inp.chargeHold = false;
  // 12/12 06:10 UTC クラウド 越前一向の持ち主（act bot --mobile 0558：終の逆寄せの四つの波が本人の十〜十七m まで来ても、締め（F.ending）に入った bot の頭は何もせず、波で討ち取り0）：
  //   逆寄せの波の間だけ、四十m 内の敵へ寄って突く（k15 と同じ。人の遊び方と同じ）
  if (u.alive && b._k780j && !b._k780j.done && b._k780j.wave) {   // 波の間は締めの前（任務の済んだ後の頭）でも同じ
    const e = b.army.nearestEnemy(u, 40, (o) => !o.fleeing && !o.isStruct && !o.noTarget && !o.invuln && o.type !== 'dummy');
    if (e) { const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z); if (d > 2.6) goTo(p, inp, e.pos.x, e.pos.z, 2); else { p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); if (patientStrike) patientStrike(p, inp, e, d); else if (Math.random() < 0.5) inp.leftPressed = true;
      // 12/13 00:50 UTC クラウド 越前一向の持ち主（12/12 23:15 の［未］逆寄せで本人の討ち0〜1）：波の二十余人がみな本人を狙うので、patientStrike は
      //   『自分を狙う相手には打たない』で一度も突かなかった（道明寺 k13KeepStrike と同じ根）。命が半分より多ければ、届けば隙を待たずに突く
      //   （遊び手の側だけ・敵は弱めない・?ik_ks=0 で前）
      if (!inp.leftPressed && !/[?&]ik_ks=0/.test(globalThis.location?.search || '') && u.hp > u.maxHp * 0.5 &&
          d < (p.weapon === 'sword' ? 1.9 : 2.8) && (!canStrike || canStrike(p, e)) && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35 &&
          (p.weapon === 'sword' || (!p.guard && p.time - (p.guardOffT ?? -9) > 0.45))) inp.leftPressed = true;
      if (!inp.leftPressed && d < 2.6 && p.weapon !== 'sword' && p.guard && u.hp > u.maxHp * 0.5) inp.guardHold = false;
    } return; }
  }
  if (!u.alive || F.ending) return;
  const squad = b.squadGroups.find((g) => !g.routed && g.units.some((s) => s.alive && !s.fleeing && !s.woundOut && !s.rearWound));
  // 崩れる前に鼓舞する。逃亡・深手の兵へ突撃を繰り返しても戻らない。
  // 鼓舞は無くした（稲生 55）。
  const back = F.mode === 'attack' ? (F.target || VILLAGE) : (F.ikkoMain ? F.ikkoMain.pos : { x: u.pos.x, z: u.pos.z });
  // 麓での下知が済むまでは先手を待つ。門だけを目指して一人で走り出さない。
  if (IK_YAMA.active(b)) { IK_YAMA.bot(b, inp, { goTo, patientStrike, strikeTarget }); return; }
  if (F.mode === 'attack' && !F.step) {
    inp.guardHold = false; inp.leftPressed = false; inp.chargeHold = false;
    return;
  }
  const marchingToGate = F.mode === 'attack' && (F.step === 1 && F.gateSomon.struct.alive ||
    F.step === 2 && F.gateSanmon.struct.alive);
  const taskZone = F.mode === 'attack' && !marchingToGate && F.step >= 1 && F.step <= 3
    ? F.SZ.byId[F.step === 1 ? 'gezan' : F.step === 2 ? 'hondo' : 'oku'] : null;
  // 奥の院を取った後は森の残党も任務の相手。印が指す敵を境内の外という理由で追跡から外さない。
  const huntTarget = F.step === 3 && taskZone?.owner === ZONE_STATE.FRIEND
    ? ikSignTargetNow(b) : null;
  const returningToHall = taskZone && !huntTarget && !taskZone.test(u.pos.x, u.pos.z) && !ikOkuNearFoe(b);
  // 区域外の応戦も下の受け流し判断へ通す。構えを飛ばして突き続けない。
  // 任務の区域を外れた堂でも、壁へ歩き続けず戸口から参道へ戻る。
  if ((marchingToGate || taskZone && !taskZone.test(u.pos.x, u.pos.z)) &&
      (nakaRoomAt(u.pos.x, u.pos.z, u.pos.y) || u._templeExit)) {
    const way = templeWay(b.army, u, huntTarget?.pos || back);
    inp.guardHold = templeInMelee(b); inp.runHeld = false;
    if (p.lock) inp.e.add('KeyQ');
    goTo(p, inp, way.x, way.z, way.botRadius ?? .35);
    return;
  }
  // 先手は竹束を押してゆっくり寄せる。自分だけ門へ直行すると、楯を置き去りにして矢を浴びる。
  const cover = templeTabaFollow(b);
  if (cover &&
      !b.army.nearestEnemy(u, 12, (o) => !o.isStruct && !o.fleeing && !o.noTarget &&
        o.type !== 'bow' && o.type !== 'gun' && Math.abs(o.pos.y - u.pos.y) < 3 &&
        (templeGateRoadFoe(F, o) || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 3.5) &&
        !b.army.wallBetween(u.pos, -1, o.pos))) {
    b.botFollowingTaba = true;
    inp.runHeld = false; inp.guardHold = false;
    goTo(p, inp, cover.x, cover.z, 0.5);
    return;
  }
  // 堂を押さえた後は、残敵を追って任務の山道から離れない。道の折れ目を順に歩く。
  if (F.mode === 'attack' && F.step >= 4) {
    inp.guardHold = false;
    if (F.step === 4) {
      if (F.botRoadStep !== F.step) { F.botRoadStep = F.step; F.botRoadI = 0; }
      let at = OKU_ROAD[F.botRoadI];
      if (F.botRoadI < OKU_ROAD.length - 1 && Math.hypot(u.pos.x - at[0], u.pos.z - at[1]) < 5) at = OKU_ROAD[++F.botRoadI];
      // 堂内で制圧が終わっても、戸口と石段を通って山道へ出る。
      // 経由点は使い回し、戸口では案内側の小さい到着半径を守る。
      const goal = F.botRoadGoal || (F.botRoadGoal = { x: 0, z: 0 });
      goal.x = at[0]; goal.z = at[1];
      const way = templeWay(b.army, u, goal);
      goTo(p, inp, way.x, way.z, way.botRadius ?? (way === goal ? 3 : .35));
      return;
    }
    if (Math.hypot(u.pos.x - OKUYAMA.x, u.pos.z - OKUYAMA.z) > 12) {
      const way = templeWay(b.army, u, OKUYAMA);
      goTo(p, inp, way.x, way.z, way.botRadius ?? (way === OKUYAMA ? 3 : .35));
      return;
    }
  }
  // 近いだけの敵より、今こちらへ打ち込む敵を受ける。向きと構えを当たるまで保つ。
  const gate = F.mode === 'attack' ? (F.step === 1 ? F.gateSomon.struct : F.step === 2 ? F.gateSanmon.struct : null) : null;
  const gatePos = F.step === 1 ? GATE_SOMON : GATE_SANMON;
  const atGate = gate?.alive && Math.hypot(u.pos.x - gatePos.x, u.pos.z - gatePos.z) < 4;
  // 門前では目前の打ち手に応戦する。遠い守りを追うたび掛矢の長押しを取り消さない。
  let attacker = null, attackDist = atGate ? 4 : 10, soonest = Infinity;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.fleeing || o.noTarget || o.type === 'bow' || o.type === 'gun' ||
        Math.abs(o.pos.y - u.pos.y) >= 3 || b.army.wallBetween(o.pos, -1, u.pos, (o.wpnKind || o.lookWeapon) === 'spear')) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    const charge = o.charging && o.target === u;
    const swing = o.swing && !o.swing.done && o.swing.target === u;
    const atk = o.atk && o.atk.target === u && !o.atk.bow;
    if (!charge && !swing && !atk) continue;
    const soon = charge ? 0 : swing ? Math.max(0, o.swing.dur * o.swing.at - o.swing.t) : o.atk.t + 0.2;
    if (d < (atGate ? 4 : 10) && (soon < soonest || soon === soonest && d < attackDist)) { attacker = o; attackDist = d; soonest = soon; }
  }
  // 構えを解く半秒の間は同じ相手を保つ。近い兵への選び直しで突きを取り消さない。
  let candidate = attacker || strikeTarget(b, atGate ? 4 : 12);
  // 堂の中心を敵兵と間違えて追わない。放火と門打ちは戦の専用処理に任せる。
  if (candidate && (candidate.isStruct || b.army.wallBetween(u.pos, -1, candidate.pos) || marchingToGate &&
      (nakaRoomAt(candidate.pos.x, candidate.pos.z, candidate.pos.y) || !attacker && !templeGateRoadFoe(F, candidate)))) candidate = b.army.nearestEnemy(u, atGate ? 4 : 12, (o) =>
    !o.isStruct && !o.fleeing && !o.noTarget && !o.invuln && !o.woundOut &&
    !(marchingToGate && (nakaRoomAt(o.pos.x, o.pos.z, o.pos.y) || !templeGateRoadFoe(F, o))) &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos));
  // 目の前の打ち込みには応戦するが、堂の制圧中は山腹の残敵を追わない。
  if (candidate && taskZone && !attacker && candidate !== huntTarget && candidate !== ikOkuNearFoe(b) && !taskZone.test(candidate.pos.x, candidate.pos.z)) candidate = null;
  if (!candidate && !attacker && ikOkuNearFoe(b) && !b.army.wallBetween(u.pos, -1, F.ikNearFoe.pos)) candidate = F.ikNearFoe;
  // 十二歩より遠い庭の残敵も、任務の印と同じ相手へ向かう。
  // 戸口の敵だけに限ると、参道の終点で止まり、残る三人を探しに行かない。
  if (!candidate && !attacker && huntTarget) candidate = huntTarget;
  if (!candidate && !attacker && taskZone && !returningToHall && F.hallFoe &&
      siegeFighter(F.hallFoe) && taskZone.test(F.hallFoe.pos.x, F.hallFoe.pos.z)) candidate = F.hallFoe;
  // 任務の残敵へ選び直した後にも通行を確かめる。
  // 先に調べると、通れないと除いた同じ敵を選び直し、切岸へ歩き続ける。
  let blockedHallApproach = false;
  if (candidate && taskZone && !attacker) {
    if (F.botHallFoe !== candidate || b.t >= (F.botHallCheckAt || 0)) {
      F.botHallFoe = candidate; F.botHallCheckAt = b.t + .5;
      F.botHallClear = templeWalkClear(b, u.pos, templeWay(b.army, u, candidate.pos));
    }
    if (!F.botHallClear) { candidate = null; blockedHallApproach = true; }
  }
  // 区域の外から中の敵へ直進すると、柵の側面で足が止まる。
  // 目前の打ち込みだけ受け、参道へ戻るまでは敵を追わない。
  // 12/05 09:50 UTC クラウド 越前一向の持ち主（印を付けた act bot 0935 三本：外堂の段で縁の下の衆徒が本人を狙って二〜五m に付いて来るのに、
  //   本人は区域の外（外堂の下の坂 z −72〜−83）にいて「参道へ戻る」が先に立ち、打ち込まれるまで相手にせず二十秒余り坂を上り下りした・外堂の段の討ち取り0）：
  //   本人を狙って四m 内まで来た相手（高さ二・五m 内・塀の向こうでない）は、戻る途中でも相手にする
  if (candidate && returningToHall && (!attacker || Math.hypot(candidate.pos.x - u.pos.x, candidate.pos.z - u.pos.z) > 3.5) &&
    !(candidate.target === u && Math.hypot(candidate.pos.x - u.pos.x, candidate.pos.z - u.pos.z) < 4 && Math.abs(candidate.pos.y - u.pos.y) < 2.5)) candidate = null;
  const e = F.step !== 5 || candidate && Math.hypot(candidate.pos.x - OKUYAMA.x, candidate.pos.z - OKUYAMA.z) < 15 ? candidate
    : b.army.nearestEnemy(u, 12, (o) => !o.fleeing && !o.noTarget && !o.invuln &&
      Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos) &&
      Math.hypot(o.pos.x - OKUYAMA.x, o.pos.z - OKUYAMA.z) < 15);
  const passage = templeGateEntry(b);
  const approach = marchingToGate && templeGateApproach(b);
  // 道から離れた時と、遠い敵を追う前は、画面と同じ参道の印へ戻る。
  // すぐそばの打ち込みは下の受けに通し、背を向けて歩かせない。
  if (approach && !passage && !cover &&
      (!attacker || attackDist > 3.5) && (!e || Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 3.5)) {
    inp.guardHold = false; inp.runHeld = false;
    if (p.lock) inp.e.add('KeyQ');
    goTo(p, inp, approach.x, approach.z, .7);
    return;
  }
  if (passage && !attacker && (!e || Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 3.5)) {
    inp.guardHold = false; inp.runHeld = false;
    if (p.lock) inp.e.add('KeyQ');
    goTo(p, inp, passage.x, passage.z, passage.botRadius ?? .5);
    return;
  }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    inp.runHeld = false;
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 刀は槍より短い。槍の間合いで止まると刀が届く前に打たれ続ける。
    const reach = p.weapon === 'sword' ? 1.7 : 2.6;
    // 堂の外からの打ち込みはここで受ける。攻撃の予備動作を追って切岸へ降りない。
    const holdHall = taskZone && !returningToHall && e !== huntTarget && !taskZone.test(e.pos.x, e.pos.z) ||
      marchingToGate && !templeGateRoadFoe(F, e);
    const way = templeWay(b.army, u, e.pos);
    if (!holdHall && Math.hypot(way.x - e.pos.x, way.z - e.pos.z) > .1) {
      inp.guardHold = false; inp.runHeld = false;
      if (p.lock) inp.e.add('KeyQ');
      goTo(p, inp, way.x, way.z, way.botRadius ?? .5, true);
      return;
    }
    if (d > reach && !holdHall) goTo(p, inp, e.pos.x, e.pos.z, reach);
    // 構えた槍の攻撃は払いになり、突きの三倍の気力を使う。打ち込みを受けてから突く。
    if (attacker) {
      // 溜めの初めから構えると、穂先が届く前に受け流しの間が終わる。
      inp.guardHold = !!e.charging || !!(e.swing && !e.swing.done && soonest <= p.parryWin() * 0.35);
      if (inp.guardHold) p.botStrikeUntil = 0;
      else if (d < reach && soonest > 0.85 && e.atk?.t > 0.65) patientStrike(p, inp, e, d, true);
    } else patientStrike(p, inp, e, d);
    // 四秒以内の同じ号令は取り消しになる。行軍中の突撃も出し直さない。
    if (squad && squad.order !== 'attack' && squad.order !== 'move' && squad.order !== 'assault' && !(b.botCmdT > b.t)) { inp.e.add('KeyC'); b.botCmdT = b.t + 5; }
    return;
  }
  // 近くの敵を払ってから門を打つ。門だけを向いて横からの槍を浴びない。
  if (passage) {
    inp.guardHold = false; inp.runHeld = false;
    if (p.lock) inp.e.add('KeyQ');
    goTo(p, inp, passage.x, passage.z, .5);
    return;
  }
  if (atGate) {
    inp.guardHold = false;
    if (p.lock) inp.e.add('KeyQ');
    p.yaw = Math.atan2(gatePos.x - u.pos.x, gatePos.z - u.pos.z);
    // 扉の中心へ歩き続けず、手前で止まって掛矢を打つ。
    goTo(p, inp, gatePos.x, gatePos.z - 2, 1);
    const work = b.interacts.find((it) => it.id === 'templeGate');
    // 札が届く所なら打ち始める。門や柱ぎわで、必要以上に扉へ詰めて止まらない。
    if (work && Math.hypot(u.pos.x - work.pos.x, u.pos.z - work.pos.z) < work.r) {
      inp.k.delete('KeyW'); inp.k.add('KeyE');
    }
    return;
  }
  inp.guardHold = false;
  if (p.lock) inp.e.add('KeyQ');
  if (squad && squad.order !== 'follow' && !(b.botCmdT > b.t)) { inp.e.add('KeyZ'); b.botCmdT = b.t + 5; }
  if (returningToHall) {
    const entry = templeEntry(b, taskZone);
    if (entry) {
      inp.runHeld = false;
      goTo(p, inp, entry.x, entry.z, .7);
      return;
    }
  }
  if (blockedHallApproach) {
    // 庭の四角の内でも、切岸の縁は中央へ直進できない。
    // 区域への到着扱いを使わず、通れる参道へ戻って石段から入り直す。
    const cache = F.botHallReturn || (F.botHallReturn = {});
    const entry = templeEntry(b, null, HALL_ENTRY_ROUTES[F.step - 1], cache);
    if (entry) {
      inp.runHeld = false;
      goTo(p, inp, entry.x, entry.z, .7);
      return;
    }
  }
  // 門の前後で同じ道の折れ目を歩く。印への直行では外堂の坊に突き当たる。
  if (F.mode === 'attack' && (F.step === 1 || F.step === 2 || F.step === 3)) {
    const road = F.step === 1 ? (gate?.alive ? BOT_SOMON_ROUTE : OUTER_ROUTE)
      : F.step === 3 ? BOT_OKU_ROUTE : gate?.alive ? BOT_SANMON_ROUTE : INNER_ROUTE;
    if (F.botTempleRoad !== road) {
      F.botTempleRoad = road; F.botTempleI = 0;
      let nearest = Infinity;
      for (let i = 0; i < road.length; i++) {
        const d = Math.hypot(u.pos.x - road[i][0], u.pos.z - road[i][1]);
        if (d < nearest) { nearest = d; F.botTempleI = i; }
      }
    }
    // 敵を追って道から離れた後は、前に通った口へ戻る。
    // 古い進み具合のまま堂へ直進し、柵を横切ろうとしない。
    if (returningToHall && distToPolyline(u.pos.x, u.pos.z, road) >= 2.5) {
      let nearest = Infinity;
      for (let i = 0; i < road.length; i++) {
        const at = road[i];
        const d = Math.hypot(u.pos.x - at[0], u.pos.z - at[1]);
        const goal = F.botReturnGoal || (F.botReturnGoal = { x: 0, z: 0 });
        goal.x = at[0]; goal.z = at[1];
        if (d < nearest && !b.army.wallBetween(u.pos, -1, goal)) { nearest = d; F.botTempleI = i; }
      }
    }
    let at = road[F.botTempleI];
    // 11/29 04:45 UTC クラウド 越前一向の持ち主（描かずの測り：奥の院の段 390〜414秒、本人が (0,40) で W を押したまま二十五秒動かない）：
    //   道の点 (0,36) からちょうど四m で「四m 未満」に入らず、区域の内では後ろの (0,36)、外では前の (0,48) へ一コマごとに向き直っていた。
    //   次の点の方が今の点より近ければ、今の点は通り過ぎた事にして進める。
    while (F.botTempleI < road.length - 1) {
      const nx = road[F.botTempleI + 1];
      if (Math.hypot(u.pos.x - at[0], u.pos.z - at[1]) >= 4 &&
          Math.hypot(u.pos.x - nx[0], u.pos.z - nx[1]) >= Math.hypot(at[0] - nx[0], at[1] - nx[1])) break;
      at = road[++F.botTempleI];
    }
    goTo(p, inp, at[0], at[1], 3);
    return;
  }
  goTo(p, inp, back.x, back.z, 3);
};

echizen_ikko.withdrawRoute = (rt, g) => {
  if (rt.flags.mode !== 'attack' || g.team !== 0) return null;
  const road = rt.flags.withdrawRoad, c = g.center();
  let i = 0, best = Infinity;
  for (let k = 0; k < road.length; k++) { const d = Math.hypot(c.x - road[k][0], c.z - road[k][1]); if (d < best) { best = d; i = k; } }
  return road.slice(i);
};
// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。
// 11/4 check60（一-2）：柴田勝家は鳥羽野城へ向かい大滝にはいない。前に出て叫ぶ将を足さない（滝川一益は麓の陣所）。
echizen_ikko.bushou = [];
// 命懸けの戦場（lethal.js・docs/lethal_howto.md。11/9 係A：山門と本堂で bot が倒れる回があるので soft）
echizen_ikko.lethal = echizen_ikko.lethal ?? { soft: true };
export { echizen_ikko };
// 12/19 クラウド 越前一向の持ち主：歩けない切岸に立ち止まった本人を、四m 内の一番近い歩ける所へ滑らせる（update の頭の注）
function ikEdgeFree(rt, dt) {
  const P = rt.player, u = P?.u, W = rt.world;
  if (!u?.alive || u.mounted || u.climb || !W?.walkable || typeof P.glideTo !== 'function' || P.escGlide) return;
  const S = rt.flags._ikEdge || (rt.flags._ikEdge = { x: u.pos.x, z: u.pos.z, t: 0, chk: 0 });
  if ((S.chk -= dt) > 0) return;
  S.chk = 0.5;
  if (W.walkable(u.pos.x, u.pos.z, u.pos.y) !== false || Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 0.6) { S.t = 0; S.x = u.pos.x; S.z = u.pos.z; return; }
  if ((S.t += 0.5) < 3) return;
  S.t = 0;
  const x0 = u.pos.x, z0 = u.pos.z, y0 = u.pos.y, q = { x: 0, y: 0, z: 0 };
  for (const r of [1, 1.5, 2, 2.5, 3, 3.5]) for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8; q.x = x0 + Math.sin(a) * r; q.z = z0 + Math.cos(a) * r; q.y = W.heightAt(q.x, q.z);
    if (Math.abs(q.y - y0) > 2.5 || W.walkable(q.x, q.z, q.y) === false || rt.army.wallBetween(u.pos, -1, q, false)) continue;
    P.glideTo(q.x, q.z); rt.flags._ikEdgeN = (rt.flags._ikEdgeN || 0) + 1; return;
  }
}
// 11/15 K338：山狩りの段（雨の森と谷筋）は組で潜む残党を狩る小さな戦。前を埋める味方の新手が惣門の外の谷筋の上（38,-79）に置かれ、
//   塀と斜面に阻まれて 20 秒動かない兵が 42 回出た（act bot）。山狩りの間だけ味方の新手を出さない（敵の新手と寺攻めの厚みはそのまま）。
{ const prevNoAlly = echizen_ikko.reserveNoAlly;
// 12/05 07:45 UTC クラウド 越前一向の持ち主（K582 act bot 0545 ③「味方の新手が麓 (-3,86) で行き先 (4,-19)・塀ありのまま二十秒」・0721 401秒 ★★「味方の新手 8人が奥の院 (-18,-16) で一点に重なって止まる」）：
//   奥の院の段（step 3・締めと続きの段は除く）は森へ逃げた残党を狩る小さな戦で、味方は既に八十人余り討つ厚みがある。新手は堂と塀の向こうの遠い所に湧き、塀に阻まれて重なっていた。奥の院からも味方の新手を出さない
  echizen_ikko.reserveNoAlly = (rt) => IK_YAMA.active(rt) || (rt.flags?.step === 3 && !rt.flags.ending) || !!prevNoAlly?.(rt); }

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2, MORE2 as IK_MORE2 } from "./oda_more2.js";
import { kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { wallLineK, enemyGroupK, allyGroupK } from './bhelp.js';
import { finalizeKitBatchK } from './props.js';
import { buildCastlePlanK } from './castle_plan.js';
// 12/28 09:50 UTC クラウド 越前一向の一時間の持ち主（K1497・act bot --mobile 0911/0915 五本：続きの段8『滝の前の殿』が本人の討0 のまま五秒で〔済〕＝援けと味方が先に崩す）：
//   天王寺・雑賀・設楽原と同じ共通の口（tokugawa_more.js moreSteps）を足す＝本人が一人討つまで刻切れを五十秒まで延ばす・近くに居た秒で済ませない・討0 の刻切れは〔済〕無し・
//   本人でない刃を三割五分・〔済〕は終いの段だけ。敵の数・強さ・湧き・兵の出し入れ・描く物は同じ。紙 docs/specs/echizen_ikko_kf_1228.md・?k1228ikkf=0 で前
if (!/[?&]k1228ikkf=0(&|$)/.test(globalThis.location?.search || '') && IK_MORE2.echizen_ikko) Object.assign(IK_MORE2.echizen_ikko, { killFirst: 50, nearKill: true, timeoutNoMark: true, npcTake: 0.35, quietWin: true });
odaMore2(echizen_ikko, 'echizen_ikko', (rt) => !rt.flags.ending);
// K1756-70（文句表 大滝寺：「7 谷の奥に潜む一揆の残党を討て」で道を外すと戻る手がかりが無い）：根＝行き先の印（missionPin）と頭上の印の的は戦の定義が決めていて、
//   勝った後の続きの段の間も前の段の「奥山道」や寺の敵を指していた。木ノ芽峠（b_echizen.js）・三木と同じく、続きの段の間は段の一番近い敵を指す（描く物・兵の数は同じ・?k1756b1=0 で前）
if (!/[?&]k1756b1=0(&|$)/.test(globalThis.location?.search || '')) {
  const pin0 = echizen_ikko.missionPin, sign0 = echizen_ikko.missionSignTarget;
  const dpFoe = (rt) => {
    const P = rt.player.u.pos; let best = null, bd = 1e9, run = null, rd = 90;
    for (const g of rt.flags.dp?.cur?.groups || []) for (const u of g.units || []) {
      if (!u.alive || u.gone || u.noTarget || u.woundOut || (u.invuln && !u.allyOk)) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
      if (!u.fleeing) { if (d < bd) { bd = d; best = u; } } else if (d < rd) { rd = d; run = u; }   // 戦える者が尽きたら九十 m 内の逃げる者（追い討ち）
    }
    return best || run;
  };
  // 場所へ向かう段・休みの段と、敵の居ない時は戦の元の行き先を残す（消すと戻る手がかりが無くなる）。
  const fightFoe = (rt) => /^(move|rest)$/.test(rt.flags.dp?.cur?.s?.kind || '') ? null : dpFoe(rt);
  echizen_ikko.missionPin = function (rt, ...a) {
    if (rt.flags.k652m !== 'on') return pin0.call(this, rt, ...a);
    if (rt.over || !rt.player.u.alive || rt.hud.retreatGuide?.active && rt.hud.retreatGuide.valid) return null;
    const u = fightFoe(rt); if (!u) return pin0.call(this, rt, ...a);
    const q = rt.flags.dpPin || (rt.flags.dpPin = { x: 0, z: 0, r: 3, hide: 3 }); q.x = u.pos.x; q.z = u.pos.z; return q;
  };
  echizen_ikko.missionSignTarget = function (rt, ...a) { return (rt.flags.k652m === 'on' && fightFoe(rt)) || sign0.call(this, rt, ...a); };
}
// 12/26 03:25 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0308 の779秒★★：終の逆寄せの間に『味方の新手』十一人が外堂の上の参道 (13,−59) で
//   行き先十一m のまま一点に重なった＝12/25 04:00 の ikAllyPocket と同じ所・同じ型。逆寄せの間は戦の update が止まる（jikanFrozen）ので、その見直しが一度も回らなかった）：
//   逆寄せの間も毎コマ回る口（k780HoldTick）から ikAllyPocket を回す（中は一秒ごとに間引き済み・兵の出し入れは触らない・?k1226ikhpk=0 で前）
const IK_HPK_OFF = typeof location !== 'undefined' && /[?&]k1226ikhpk=0(&|$)/.test(location.search || '');
if (!IK_HPK_OFF) {
  const prevHT = echizen_ikko.k780HoldTick;
  echizen_ikko.k780HoldTick = (rt, dt) => {
    if (prevHT) prevHT(rt, dt);
    if (rt.flags?.mode === 'attack' && F_STEP(rt) >= 1) ikAllyPocket(rt);
  };
}
// 12/26 07:00 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 0642 の見張り：逆寄せの一波目は輪の見えない所 (-56,6)＝本人の三十四m に
//   選ばれたのに、組は出た時から (-76,6)＝五十四m に立ち、本人へ寄るまで十五秒かかった。山道の点から選んだ二〜五波は選んだ所のまま）：
//   新手が揃った最初のコマに、組の中心が選んだ所から十二m より離れ、しかも選んだ所より本人から遠い（八m 超）時だけ、組をまるごと選んだ所へ寄せる（今の所も行き先も画面に見えない時だけ・兵の数と強さは同じ・
//   兵を消さない・?k1226ikpl=0 で前）
const IK_PL_OFF = typeof location !== 'undefined' && /[?&]k1226ikpl=0(&|$)/.test(location.search || '');
if (!IK_PL_OFF && echizen_ikko.k780WavePlace && echizen_ikko.k780WaveTick) {
  const place0 = echizen_ikko.k780WavePlace, tick0 = echizen_ikko.k780WaveTick;
  echizen_ikko.k780WavePlace = (rt, p) => { const q = place0(rt, p); echizen_ikko._ikPlace = q ? { x: q.x, z: q.z } : null; return q; };
  echizen_ikko.k780WaveTick = (rt, W, dt) => {
    if (W && !W.ikPl && W.g?.units) {
      W.ikPl = true;
      const q = echizen_ikko._ikPlace; echizen_ikko._ikPlace = null;
      if (q) {
        let cx = 0, cz = 0, n = 0;
        for (const u of W.g.units) if (u.alive && !u.gone) { cx += u.pos.x; cz += u.pos.z; n++; }
        if (n) {
          cx /= n; cz /= n;
          const dx = q.x - cx, dz = q.z - cz;
          const P = rt.player?.u?.pos;
          if (P && Math.hypot(dx, dz) > 12 && Math.hypot(cx - P.x, cz - P.z) > Math.hypot(q.x - P.x, q.z - P.z) + 8) {
            let ok = true;
            try { for (const u of W.g.units) if (u.alive && !u.gone && (seenSpot(rt, u.pos.x, u.pos.z) || seenSpot(rt, u.pos.x + dx, u.pos.z + dz))) { ok = false; break; } } catch (e) { ok = false; }
            if (ok) for (const u of W.g.units) if (u.alive && !u.gone) {
              u.pos.x += dx; u.pos.z += dz; u._cpx = undefined; u.warpedOnce = true;
              if (rt.world?.heightAt) u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
              if (u.mesh) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; }
              if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
            }
          }
        }
      }
    }
    // 12/26 10:55 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 1044-2 ★★ 805秒 end「行き先の印に着いても六秒なにも起きない」：
    //   五波目が 736秒に四十八m に立ってから 811秒まで四十八〜六十一m のまま本人へ寄らず、印に着いた本人の所へ敵が来なかった＝出所の的（anchor）のまま近くの味方と斬り合っていた）：
    //   送った波の組の中心が本人から四十m より遠く、二十秒で五m も縮まない時は、的を本人の所へ移して寄せる（二秒ごとに測る・兵の数・湧き・出し入れは触らない・?k1226ikwa=0 で前）
    if (!IK_WA_OFF && W?.g?.units && !W.g.routed && rt.player?.u?.alive && !(rt.t - (W.ikWaT ?? -9) < 2)) {
      W.ikWaT = rt.t;
      let cx = 0, cz = 0, n = 0;
      for (const u of W.g.units) if (u.alive && !u.gone) { cx += u.pos.x; cz += u.pos.z; n++; }
      const P = rt.player.u.pos;
      if (n) {
        const d = Math.hypot(cx / n - P.x, cz / n - P.z);
        if (d <= 40 || W.ikWaD == null || d < W.ikWaD - 5) { W.ikWaD = d; W.ikWaS = rt.t; }
        else if (rt.t - W.ikWaS > 20) { W.ikWaD = d; W.ikWaS = rt.t; W.g.anchor = { x: P.x, z: P.z }; W.g.order = 'attack'; W.g.fixed = false; }
      }
      // 12/27 00:40 UTC クラウド 越前一向の一時間の持ち主（12/26 23:45 の未の行：着いた波の真ん中が本人の十m 先で八〜十五m 下（奥の院の平場の切岸の下）に立ち、
      //   切岸の上下に分かれて斬り合えず『了着』＝波の本人の討0）：着いた後、波の真ん中が本人の十八m 内で高さ六m 以上離れたまま十秒なら、
      //   画面に映っていない波の兵だけを本人と同じ高さ（三m 内）の歩ける・塀を挟まない・映らない所（本人の八〜十六m）へ移す（映っている兵は動かさない＝消えない・
      //   兵の数と強さは同じ・一波に二度まで・?k1227ikhd=0 で前）
      if (!IK_HD_OFF && n && W.arr != null && (W.ikHdN || 0) < 2 && rt.world?.heightAt && rt.world.walkable) {
        const Wd = rt.world, cxn = cx / n, czn = cz / n, Py = Wd.heightAt(P.x, P.z);
        if (Math.hypot(cxn - P.x, czn - P.z) < 18 && Math.abs(Wd.heightAt(cxn, czn) - Py) >= 6) {
          if (W.ikHdS == null) W.ikHdS = rt.t;
          else if (rt.t - W.ikHdS >= 10) {
            W.ikHdS = null; W.ikHdN = (W.ikHdN || 0) + 1;
            const spots = [];
            const a0 = Math.atan2(cam0(rt).z - P.z, cam0(rt).x - P.x);
            for (const k of [9, 12, 15]) for (let i = 0; i < 24; i++) {
              const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12;
              const q = { x: P.x + Math.cos(a) * k, z: P.z + Math.sin(a) * k }, h = Wd.heightAt(q.x, q.z);
              if (Math.abs(h - Py) > 3 || Wd.walkable(q.x, q.z, h) === false) continue;
              try { if (seenSpot(rt, q.x, q.z, 1.5) || rt.army?.wallBetween?.(q, -1, P)) continue; } catch (e) { continue; }
              spots.push(q); if (spots.length >= 6) break;
            }
            let moved = 0;
            if (spots.length) for (const u of W.g.units) {
              if (!u.alive || u.gone || u.fleeing || Math.abs(u.pos.y - Py) < 6) continue;
              try { if (seenSpot(rt, u.pos.x, u.pos.z, 1.5)) continue; } catch (e) { continue; }
              const q = spots[moved % spots.length], j = (moved / spots.length | 0) * 1.1;
              u.pos.x = q.x + Math.cos(moved * 2.4) * j; u.pos.z = q.z + Math.sin(moved * 2.4) * j; u.pos.y = Wd.heightAt(u.pos.x, u.pos.z);
              u._cpx = undefined; u.warpedOnce = true;
              if (u.mesh) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; }
              if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
              moved++;
            }
            if (moved) { W.g.anchor = { x: P.x, z: P.z }; W.g.order = 'attack'; W.g.fixed = false; }
            if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:寄高${moved}`);   // 記録だけ
          }
        } else W.ikHdS = null;
      }
    }
    return tick0(rt, W, dt);
  };
}
const IK_WA_OFF = typeof location !== 'undefined' && /[?&]k1226ikwa=0(&|$)/.test(location.search || '');
// 12/27 06:00 UTC クラウド 越前一向の持ち主（K1497・act bot --mobile 0552：807秒 達成 問題0 だが、終の逆寄せ十一波のうち九波が『了将』で、
//   本人の波ごとの討0＝味方が波の侍大将を討って二十五〜三十秒ごとに次の波へ。12/26 の eikko-ls-1226 は main に入らなかった）：
//   須野原・雑賀・今福・有岡と同じ共通の def.k780LeadSec（k780_jikan.js）を二十五秒に。人数・強さ・湧き・出し入れ・描く物は同じ。?k1227ikls=0 で前
if (!/[?&]k1227ikls=0(&|$)/.test(globalThis.location?.search || '')) echizen_ikko.k780LeadSec = 25;
// 12/27 09:40 UTC クラウド 越前一向の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL --speed=4 0917 854秒 達成 問題0 の逆寄せの記録：七波目は本人の六十m に立ち
//   60→40→27m と三十秒歩き、その後四十五秒、組の中心が本人の二十三〜二十七m に留まった＝前の兵だけが本人と斬り合い、後ろは歩いて少しずつ来た〔ちょびちょび〕）：
//   根＝上の k1224ika が中心の二十m 内に来るまで W.arr を毎コマ今に置くので、共通の K511「着くまで五十m より遠い兵は駆ける」（W.arr == null の間）が一度も効かなかった。
//   上田・沢山・信貴山・根来と同じ共通の def.k780RunFar（k780_jikan.js）で、本人の二十二m より遠い波の兵は駆けて寄る（人数・強さ・湧き・出し入れ・描く物は同じ）。?k1227ikrf=0 で前
if (!/[?&]k1227ikrf=0(&|$)/.test(globalThis.location?.search || '')) echizen_ikko.k780RunFar = 22;
const IK_HD_OFF = typeof location !== 'undefined' && /[?&]k1227ikhd=0(&|$)/.test(location.search || '');
function cam0(rt) { return rt.camera?.position || rt.player.u.pos; }
// 12/27 23:00 の k780FocusMe（着いた波を本人へ寄せる）は 23:50 に外した：前後の act bot で了着が減らず（前 0・0・3／後 1・0・4・2・2）、討も同じ（前 平均89／後 平均91）。台帳 12/27 23:55
