import { kiriOff } from './far_sight.js';
import { makuAke } from './t7_maku.js';
import { f96On, F96_HYO } from './f96_hata.js';
import { placeHonTenshu, castleView } from './hon_tenshu.js';
import { F63UI as F63UI_B } from './mission_pin_target.js';
import { autoFarSight } from './far_sight.js';
import { ckSteps } from './props.js';
import { astcQHold, astcQStep } from './astc_rt.js';
import { drainSteps } from './setup_steps.js';
const F88NO = (typeof location !== 'undefined' && (location.search.match(/[?&]f88no=([a-z,]+)/) || [0, ''])[1]) || '';   // 12/26 F88：?f88tkf の部分ごとの切り（確かめの道具だけ）
const K341R = typeof location !== 'undefined' && /[?&]k341r=1(&|$)/.test(location.search);   // 12/30 K341-2（号令「続け・かかれ」を百五十m までは四秒以内・既定は切）
const EIRAKU1230 = typeof location === 'undefined' || !/[?&]eiraku1230=0(&|$)/.test(location.search);   // 12/30 K1986（1570 年より前の戦の永楽銭の旗を木瓜に・?eiraku1230=0 で前）
const F88SYNC = typeof location !== 'undefined' && /[?&]f88sync=1(&|$)/.test(location.search);   // 12/26 F88（見せの兵の置き場を updateHumans の後で決める・既定は切）
const F88TKF_B = typeof location !== 'undefined' && !/[?&]f88tkf=0(&|$)/.test(location.search);   // 12/26 F88（warmStep の竹束の見本・既定は入・?f88tkf=0 で前）   // 12/28 重さの残りの係：関所（日英218戦）を通った後も切だったので既定を入に（?f88tkf=0 で前）
const F82PRE = typeof location !== 'undefined' && /[?&]f82pre=1(&|$)/.test(location.search);   // 12/24 F82（K697 の写しの作り置きだけ）   // 12/23 F63 ?f63ui の口（warmStep の写しの作り置き）
import { holdDeathLine } from './k516_said.js';
import { needCueTick } from './need_cue.js';
import { k1438On } from './k1438_buttons.js';
import { k1345PrewarmSteps, k1345Prewarm, k1345Kind, k1345Geos } from './k1345_buhin.js';
import { f73FallTick, f73FallSetGeos, f73FallHold } from './army_ground.js';
const F41D07_B = typeof location !== 'undefined' && /[?&]f41d07=2(&|$)/.test(location.search);   // 12/25 F41：d07 の def.f41Pre（赤備えの束の姿を札の裏で）
const F41MNR_B = typeof location !== 'undefined' && !/[?&]f41mnr=0(&|$)/.test(location.search);   // 12/31 既定を入（?f41mnr=0 で前）   // 12/25 F41：戦の def.f41Pre（稲葉山の屋形の焦げ色の材質の作り置き）を札の裏で
const F73ARI_B = typeof location !== 'undefined' && /[?&]f73ari=1(&|$)/.test(location.search);   // 12/25 F73：戦の def.f73Pre（有岡の騎馬の細かい形の作り置き）を札の裏で
const F73FALL_B = typeof location !== 'undefined' && /[?&]f73fall=1(&|$)/.test(location.search);   // 12/24 F73：倒れた K697 の体の形を戦の中で一歩に一つずつ先に作る
if (F73FALL_B) f73FallSetGeos(k1345Geos);
const F73D15 = typeof location !== 'undefined' && /[?&]f73d15=1(&|$)/.test(location.search);   // 12/24 F73：d15 の 20 秒台の山（K697 の座り姿の写し）を札の裏へ
import { ARMY_STRENGTH } from './army_scale.js';   // 12/22 K1234 兵の多い戦の濃さ
import { f66StdOn, f66Std, f66StdFinal } from './f66_std.js';
import { fillGateGaps } from './gate_fill.js';   // K665・K666 門の脇の隙間
import { F63LEAK, runBattleExit } from './f63_leak.js';
import { F24PROG, f24ProgWarm } from './f24_prog.js';   // 12/25 F24（?f24prog=1）：戦の中で組まれていた描き方を札の裏で先に組む
import { F44LEAK, runF44Exit } from './f44_leak.js';
import { F76PROG, f76ProgWarm } from './f76_prog.js';   // 12/25 F76（?f24prog=1）：具足・兵の束・木の束の描き方を札の裏で先に組む
import { F73LEAK, runF73Exit } from './f73_leak.js';
import { F84LEAK, runF84Exit, F84CTX } from './f84_leak.js';   // 12/23 F84（?f84leak=1）
// 12/20 クラウド F72（K564 戦をまたいで溜まる記憶・?f72leak=1 の時だけ・既定は切）：下の update が戦の定め（this.def＝戦の並びの表の中の物で戦をまたいで残る）へ
//   一太刀の床（floorGmMin）を、戦の中で作った関数で書いていた。その関数は update の中で作るので戦（this）を閉じ込め、定めに残って前の戦を丸ごと掴んだ
//   （今川 i10 桶狭間を一戦出入りした後のヒープの写しで Battle を掴む道＝ def.floorGmMin の閉じ包み → Battle。?f44leak 入りでも Battle 1・Object3D 2 万が残った）。
//   同じ答えを返す外の関数にする（戦を閉じ込めない）。毛利・上杉・武田の信長回（3034 行）も同じ型
import { F72LEAK } from './f72_rows.js';
const F72_FLOOR_LORD = (rt) => (rt.G.lord ? 0.25 : 0.5), F72_FLOOR_IMA = () => 0.25;   // 12/19 F44（?f44leak=1）：前の戦を掴む模様の中の控えを放す
import { fenceBusyTick } from './fence_busy.js';
import { mikataMichiTick } from './mikata_michi.js';
import { sideGuard } from './guard_refill.js';   // 11/27 cloud-21：通しの身分の本人の脇の味方
import { showUchijini, hideUchijini } from './battle_uchijini.js';
import { shirizokuTell } from './shirizoku.js';
import { enemyGroup, allyGroup } from './bhelp.js';
import { autoReserve, engageNear, unstackAfterOver } from './depth_reserve.js';
import { warpGuard } from './warp_guard.js';
import { popWatch } from './pop_watch.js';   // 12/16 Kaito：見える所の湧き・消え・飛び・回りを数える（bot・描かずの時だけ）   // 12/16 Kaito：全217戦の報告「兵が一息で飛んだ」を一か所で
import { lullPushTick, massPushTick } from './lull_push.js';   // 12/16 Kaito：全217戦の報告「斬り合う相手が少なくて退屈」「着いて6秒なにも起きない」を一か所で
import { bashoTick } from './basho_oshi.js';   // 12/31 Kaito：場面の据え（本来の場面の表 basho_hyo.js と違う所を今居る兵で寄せ直す。城を攻める敵・前に立つ将・囲まれる将・本人の脇の味方）。?basho=0 で前
import { sceneBeats } from './scene_beats.js';
import { autoTalkTick } from './auto_talk.js';
import { fujinTick, fujinIdleFar, fujinFor, blockFlagsTick, fujinLeaders } from './fujin_place.js';
import { wideLeaders } from './wide_field.js';
import { regroupTick } from './regroup.js';   // 11/21 K466：斬り合いの後に攻めの組が旗の下へ寄り直す（全戦）
import { fujinWakeTick } from './fujin_wake.js';
import { depthRealTick } from './depth_real.js';
import { sayaTick } from './k1858_saya.js';   // K1858 行軍の槍の鞘（?k1858m=1）
import { depthLeadTick } from './depth_lead.js';   // 12/31 K1996：陣立ての備の大将を名の武将として立てる
import { fujinLeashTick } from './fujin_leash.js';   // K815：遠い持ち場の塊は持ち場の前で戦う（全戦共通）
import { atariTick } from './atari.js';   // renraku 12/09 kaito「誰が誰と戦うかを全戦で」：表の相手の組へ寄せる（?atari=0 で前）
import { fujinLightTick } from './fujin_light.js';   // K794：まだ立たない布陣の行に軽い描き（立てば入れ替わる）
import { teppoFarTick } from './teppo_far.js';   // 12/15 kaito「鉄砲の射撃が少ない」：遠くの備も物頭の号令で一斉射
import { idleParkTick } from './idle_park.js';
import { noboriForestTick, forestKinds } from './nobori_forest.js';
import { encircleTick } from './encircle_signal.js';   // P3 包囲の合図（K406・K425）
import { fujinLook, bossLook } from './fujin_read.js';
import { withBushou } from './bushou_roster.js';
const MK1228H = typeof globalThis.__k71off === 'function' ? !globalThis.__k71off('mk1228h') : (typeof location !== 'undefined' && /[?&](try|mk1228h)=1(&|$)/.test(location.search) && !/[?&]mk1228h=0(&|$)/.test(location.search));   /* 01/02：皆の既定へ（index.html の MK・?mk1228h=0 で前・紙 docs/specs/monku7c_kitei_0102.md） */   // 12/28 kaito2 文句の束7 (4) C：下の squadBehindAtStart
const MK1228H2 = MK1228H && !(typeof location !== 'undefined' && /[?&]mk1228h2=0(&|$)/.test(location.search));   // 12/28 kaito2 束7 (4) C 四本目：真後ろが塞がる戦は左右へ
import { unmirror } from './units_look.js';
import { victoryMoment } from './victory_moment.js';
import { goalsKill, fiveGoals, stagesLeft } from './goals5.js';
import { encounterTick, encounterDispose } from './battle_encounter.js';
import { reserveLaterSteps, warmWaveLooks, warmNamedLaterSteps, f41RsvRelease } from './army_reserve.js';
// 12/12 F20（?f20prep=1・既定は切・司令塔）：d07 の開戦の一番長いコマ（近い名のある将と馬の細かい形を一コマに重ねて作る 126ms）の根を支度へ移す。
//   本人から R m 内の名のある将（騎馬は馬も）の、まだ作っていない細かい形（lodSwapLazy の lod[0]）を、近い順に、足した配列が 3MB に届くまで作る。
//   作る関数・形・使い始める距離は同じ（作る時が支度へ前へずれるだけ）。数・ms・MB は window.__f20prep
const F20PREP = () => typeof location !== 'undefined' && (/[?&]f20prep=1(&|$)/.test(location.search) || !!window.__apx?.f20prep);
function f20Prep(rt, R = 80, capBytes = 3 * 1048576) {
  const P = rt.player?.u?.pos; if (!P || !rt.army) return;
  const t0 = performance.now(), S = { n: 0, units: 0, bytes: 0, ms: 0, skipped: 0 };
  const geoBytes = (g) => { let b = 0; const seen = new Set(); for (const k in g.attributes) { const a = g.attributes[k]; if (a && a.array && !seen.has(a.array)) { seen.add(a.array); b += a.array.byteLength; } } if (g.index?.array) b += g.index.array.byteLength; return b; };
  const list = rt.army.units.filter((u) => u.alive && !u.isPlayer && (u.name || u.isSub || u.type === 'busho')).map((u) => [Math.hypot(u.pos.x - P.x, u.pos.z - P.z), u]).filter((x) => x[0] <= R).sort((a, b) => a[0] - b[0]);
  for (const [, u] of list) {
    if (S.bytes >= capBytes) { S.skipped++; continue; }
    S.units++;
    for (const root of [u.mesh, u.horse, u.human?.root]) {
      if (!root || !root.traverse) continue;
      root.traverse((o) => { const L = o.userData?.lod; if (!L || !L.peekHi || L.peekHi() || S.bytes >= capBytes) return; const g = L[0]; if (g) { S.n++; S.bytes += geoBytes(g); } });
    }
  }
  S.ms = Math.round(performance.now() - t0); S.mb = +(S.bytes / 1048576).toFixed(2);
  if (typeof window !== 'undefined') window.__f20prep = S;
}
const F21LATE = typeof location !== 'undefined' && /[?&]f21late=[12](&|$)/.test(location.search);
const F51LEAK = typeof location !== 'undefined' && !/[?&]f51leak=0(&|$)/.test(location.search);   // 12/23 F51：戦の後に溜まる将の具足の控えを手放す（busho3d.js の __f51leakHooks）
const F41FJL = typeof location !== 'undefined' && /[?&]f41fjl=1(&|$)/.test(location.search);   // 12/19 F41：広い戦場の行の大将も支度で温める（wide_field.js wideLeaders・既定は切）   // 12/12 F21：布陣の表の大将も支度で温める（既定は切）
import { preSpareHorses } from './horse_more.js';
import { simpleControls } from './simple_controls.js';
import { cmdTier, cmdAllowed } from './command_rank.js';
import { retryTick, offerRetry, disposeRetry } from './battle_retry.js';
import { checkpointTick } from './battle_checkpoint.js';
import { heardRecently, saidEnough, noteHeard, relayNotice, roughPeople } from './notice_source.js';
import { nanbanAfter } from './nanban.js';
import { officerBroken } from './officer.js';
import { meritHit, meritKill, finishMerit, meritPose, disposeMerit, meritBreak, meritHorseStop, meritFirstIn } from './battle_merit.js';
import { timeLimitTick, timeLimitHide } from './time_limit.js';
import { botInput } from './bot_input.js';
let HOLD_INPUT = null;
import { tegaraKill } from './merit.js';
import { namedKill } from './victory_flow.js';
import { stageNow } from './stages.js';
import { k780Tick } from './k780_guard.js';
import { gateTick, gateFrozen } from './k1489_gate.js';   // K1489：本人が討つまで筋書きを止める関
import { veilBegin, veilEnd } from './veil_pause.js';   // 12/04 kaito 宇佐山⑬：画面が見えない間は戦を止める
import { sweepAfterUpdate } from './k1305_field.js';
import { ataruTick } from './ataru_foe.js';   // 12/28 退く敵・控えの敵にも本人の刃を当てる（?k1228ataru=0 で前）
import { sekiTick, nearTopTick, waveTick } from './k1433_seki.js';   // K1433：上限 150 の席を、遠い味方を眠らせて近くの敵へ回す（?try=1・?k1433seki=0 で前）
import { jikanTick, jikanAfter, jikanHold, jikanFrozen, jikanRescue } from './k780_jikan.js';
import { doneLog } from './k1756c4.js';
import { owariHold, owariTick } from './k1228_owari.js';   // K1228 決着の関所：勝ちを結果へ進める前の共通の決まり（?k1228end=0 で前）
import { arriveTick } from './k1253_arrive.js';
import { arrowTick, arrowHide } from './k1268_arrow.js';
import { nameTick, nameHide } from './k1297_name.js';
import { nagareTick } from './sen_nagare.js';   // 12/07 K793 戦の流れ帳の史実の出来事を段に合わせて（?nagare1207=0 で前）
import { showVictory, DUTY } from './victory_card.js';
// 締めの場面の長さ（秒）。本人は動ける
const NOOP = function () {};
const BATTLE_KEEP = new Set(['flags', 'def', 'G', 'index', 'timers', 'cleanupTasks', 'squad', 'squadGroups', 'tomoUnits', 'noboriFlags', '_spWalk', 'tracker', 'stats', 'result', 'objectives', 'realm', 'withdrawal', 'titlesAtStart', 'mon', 'loseReason', 'downReason', '_trace', '_rr']);   // 片付けの後も空の入れ物で残す（遅れた呼び出しが .length などを読む）
// 11/21 クラウド 長篠城：戦功の記録（tracker）と数（stats）は小さな値だけの入れ物。片付けで外すと終わった後に読む所（bot の記録・b.tracker.total()）が null で落ちた
const CLOSING_SEC = 14;
function closingScene(rt) {
  const me = rt.player.u.team;
  rt.player.u.invuln = true;
  if (DUTY.has(rt.def.key)) {
    // 退き口の戦：味方の隊は退く（本人もついて退ける）。敵は追い立てる
    for (const g of rt.army.groups) if (g.team === me && !g.isPlayerSquad && !g.civ && !g.routed && g.count > 0 && g.order !== 'retreat' && !g.stay) g.order = 'retreat';
    return;
  }
  // 勝った戦：勝ち鬨を上げ、敵は総崩れで退く
  // kaito_play_1211 の16（12/11 kaito「まだ目の前に敵がたくさんいるのに『合戦に勝利』。敵を追い払う等、気持ちよく終わらせる」・全戦共通・?k1211_16=0 で前）：
  //   士気を0にするだけでは、頭が生きている・兵が二割より多い組は崩れず目の前で斬り合い続けていた（army_groups の崩れの決まり）。
  //   締めでは敵の組を必ず背を向けさせ（winRout）、勝ち鬨は本人の二十五m の内の敵が逃げ散ってから（長くて九秒待つ）上げる
  if (!K1211_16) victoryMoment(rt, '勝利');
  winRoutFoes(rt);
  if (K1211_16 && rt._closing) rt._closing.from = rt.t;
}
const K1211_16 = !(typeof location !== 'undefined' && location.search.includes('k1211_16=0'));
function winRoutFoes(rt) {
  const me = rt.player.u.team;
  for (const g of rt.army.groups) if (g.team !== me && !g.civ && !g.routed && g.count > 0) { g.noRout = false; g.morale = 0; if (K1211_16) g.winRout = true; }
}
// 締めの間：目の前の敵が逃げ散ったら勝ち鬨（その後五秒は締めずに追い払う所を見せる）
function closingFoesTick(rt) {
  const c = rt._closing;
  if (!K1211_16 || !c || c.from == null || rt.flags.victoryShown || DUTY.has(rt.def.key)) return;
  const P = rt.player.u, me = P.team;
  let near = 0;
  rt.army.forNear(P.pos.x, P.pos.z, 25, (o) => {
    if (o.alive && o.team !== me && !o.fleeing && !o.dying && !o.woundOut && !o.civ && !o.isStruct && !o.noTarget && !o.group?.routed &&
      Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) <= 25) near++;
  });
  if (near === 0 || rt.t >= c.from + 9) { victoryMoment(rt, '勝利'); c.at = Math.max(c.at, rt.t + 5); }
}
import { intelTick, intelMarker, intelReport, intelText } from './battle_intel.js';
import { replayTick } from './replay_map.js';
import { replay3dTick } from './replay_3d.js';
import * as THREE from 'three';
import { disposeAstcWorker } from './astc_rt.js';
import { assetOwner } from './asset_registry.js';
import { noteBattleEnd } from './crash_note.js';
import { disposeBodiesWorker } from './army_bodies_worker.js';
import { battleResources } from './battle_resources.js';
import { sharedUnitResources, HORSE_HOOK } from './units_model.js';
import { sharedNatureResources } from './nature.js';
import { sharedFlagResources, enemyFlagKinds, allyFlagKinds, releaseFlagGpu, dropFlagCache } from './textures.js';
import { disposeBattleFlags, flagMatsRelease } from './units_flags.js';
import { disposeBattleGround } from './army_ground.js';
import { sharedArmorResources } from './armor_wear.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { World, WIND_STATE } from './world.js';
import { flagBlocksView, fadedWeapon, K758, MUD_LIFT_GLSL } from './units_flags.js';
import { Army, buildModel, buildHorse, animateHorse, poseArms, seatLegs, UNIT_WET, GENERALS, FACTION, distToSeg, segScratchClear, soloRelease, unitDrawView } from './units.js';
import { P as UNIT_P, MAT as UNIT_MAT, MK as UNIT_MK } from './units_model.js';
import { drawMon, setFlagEra, eraFlagKind, warmFlagTex, yoseFlagKinds } from './textures.js';
// 12/12 クラウドか（重さ・武田の布陣の戦）：布陣の表の武田の行を遠くの軽い描きで足す時（fujin_light → addDistantArmy → yoseFlagTexture）、
//   寄せの六色の幟の布（赤・橙・黒・風林）を戦の途中で初めて作り 33ms（箕輪 12秒 126〜142ms・蒲原 10秒 100〜128ms）。支度の F53 の温めに六色の布も入れる。?k1212yw=0 で前
const K1212YW = !(typeof location !== 'undefined' && /[?&]k1212yw=0(&|$)/.test(location.search));
import { tagOf, TAG_COL, groupKind, groupGeneral } from './hud.js';
import { updateHumans, disposeBattleHumans, sharedHumanResources, humanCaches, releaseHorseStyles } from './humans.js';
import { staticBatchTick, staticBatchDispose } from './static_batch.js';
import { dropFgIdle } from './props_batch.js';
import { gpuGcTick, hookGpuGeometries } from './gpu_gc.js';
import { memGuardTick, memShedEnd } from './mem_guard.js';
hookGpuGeometries();
import { Player, RADIAL, GROUP_NAME, ORDER_NAME, releaseLiveKeyMats } from './player.js';
import { MeritTracker, RANKS, scenario, TOMO, tomoAlive, tomoCap, tomoPromote, tomoRoleName, BATTLES, relOf } from './state.js';
import { weatherPlanWorld, weatherPlanTick } from './weather_plan.js';
import { kisetsuJimen } from './kisetsu_1227.js';
import { kisetsuWorld } from './k1895_kisetsu.js';
import { kokuOfDef } from './koku_1227.js';
import { aftermathStart, aftermathInput, aftermathDispose } from './battle_aftermath.js';
import { marchSoundTick } from './march_sound.js';
import { sfx, setCrowd, setRain, setNearbyBattleSound, ambience, setScene, afterBattle, silence, farNext, deafen, hush, fadeAway, playMusic, setWarStage, setWarTune, setEveHush, setCalmSound } from './audio.js';
import { preludeStart, preludeTick } from './prelude.js';
import { sightPoint, calmPhase } from './battle_sight.js';
import { createWarVoices } from './war_voice.js';
import { createWarSpeech } from './war_speech.js';
import { createBattleSound } from './battle_sound.js';
import { createSoundFronts } from './sound_front.js';
import { shimeOver, shimeTag } from './shime_1231.js';
import { f91SubShow } from './f91_sub.js';
import { maeSub } from './cleared.js';   // K1832 前の戦から続く一言は字幕の無い戦でも字で届ける
import { showSub } from './sound_k782.js';   // K782 大事な台詞だけの字幕   // K749 戦線ごとの戦況の段と遠い音・使番・鬨の場面・曲の下げ
import { nameCry, nameLine, cryCaption, beforeMelee, killCry, deathName, deathOnce } from './battle_cries.js';
import { BattleEnvironment } from './battle_environment.js';
import { S, QUALITY, DIFFICULTY, hintSeen, markHint, K } from './settings.js';
import { F57LEAK, releaseNear10 } from './near10.js';
import { markInBattle } from './device_tier.js';
import { TITLES, scenarioKey } from './state.js';
import { uesamaFix } from './mibun.js';
import { ninmuBattle } from './ninmu10.js';
import { Commander } from './ai.js';
import { allyOrdersTick, allyPlace } from './ally_orders.js';
import { subBegin, subMark, subEnd, subEvery } from './sub_prof.js';
import { psB, psE } from './perf_sec.js';
import { battleOwner } from './resource_owner.js';
import { runScriptOrders, relaySpeech, relayObjective } from './script_orders.js';
import { stripOps, noOps, cleanBattleSpeech, battleVoiceLines, battleSpeechAllowed, battleDialogueMuted, varyBattleBark } from './speech_clean.js';
import { f88TabaPrep } from './taketaba.js';   // 12/26 F88 ?f88tkf：城攻めの戦の竹束の材質を札の裏で組む（既定は切）
import { F41PRE, F41_PRE, K0101_PRE, f41PreRun } from './f41_pre.js';   // 12/25 F41 ?f41pre：開戦すぐに出る兵の姿を札の裏で（既定は切）
import { K0101Y } from './k697_body.js';   // 1/01 一コマの山（f41_pre.js K0101_PRE）
import { f73PreRows, f73PreRun } from './f73_d15_pre.js';   // 12/25 F73 ?f73d15：d15 の途中から出る兵の形と旗を札の裏で（束の姿は作らない＝答え同じ）
import { sendOrder, preSpareRunner } from './denrei.js';
import { courierTick } from './courier.js';
import { notice } from './senkyo.js';
import { isTouch } from './touch.js';
import { SOLIDS } from './props.js';
import { nakaReset, nakaTick, nakaPrepare, nakaPrepareSteps, NAKA } from './naka.js';
import { resetGates } from './siege_gate.js';
import { reset as flReset, FL } from './floors.js';
import { updateLadders, resetLadders, ladderRetryState, wallClimbing } from './siege_ladder.js';
import { helpSeen } from './first_help.js';
import { kumiList, kamaeTick, shitaKind } from './kumi.js';
import { taishoInit, taishoTick, taishoKill, taishoPrepare } from './taisho.js';
import { taishoGuardTick } from './taisho_guard.js';
import { allyChargeTick } from './ally_charge.js';
import { bushoShiniTick } from './busho_shini.js';   // 12/23 kaito「史実で死んでいない武将は死なない・前に出過ぎない」
import { moushouAutoTick } from './moushou_charge.js';   // 12/16 kaito「強い武将の突撃感がたりない」
import { allOutTick } from './all_out.js';
import { tsureTick } from './k0101_tsure.js';   // 1/1 自動の目 根①：守る札・走る札に味方の組と寄せ手を付ける（?k0101tsure=1 の時だけ）
import { farBoxHopTick } from './far_box_hop.js';
import { seenSpot } from './spawn_sight.js';   // 12/26 K1226TW 置き直しの先が画の中か
import { spawnHide } from './spawn_hide.js';   // 12/14 見える所の急な湧きを画面の外へ
import { pursuitTick, pursuitKill } from './pursuit.js';
import { goalFoeTick } from './goal_foe.js';
import { allyGoalTick } from './ally_goal.js';
import { k1834Tick } from './k1834_dekiru.js';
import { k1886Kumi, k1886Narabe, k1886Tick } from './k1886_kumi.js';
import { k1842Squad, k1842Init, k1842Tick, seatYield } from './k1842_kiku.js';
import { siegePathAutoTick } from './siege_path.js';
import { avHostInit, avHostTick } from './av_host.js';
import { lordRetinueTick, warmRetinueLooks } from './lord_retinue.js';
import { honjinGuardTick } from './honjin_guard.js';
import { allyCover } from './ally_cover.js';
import { armyHeadTick } from './armyhead.js';
import { lethalStoryTick, lethalStoryKill } from './lethal_story.js';
import { F12SHI, shiDead, shiGate } from './f12_shi.js';   // 12/27 K1725：一人の死に知らせ一つ（?f12shi=1）
import { campLifeInit, campLifeTick, campLifeDispose } from './camp_life.js';
import { distantBattleInit, distantBattleTick } from './distant_battle.js';
import { frontFill } from './front_fill.js';
import { frontlineDensityTick } from './frontline_density.js';
import { foeLullTick } from './foe_lull.js';
import { reliefTick } from './army_relief.js';
import { kumiLeadTick } from './kumi_lead.js';
import { squadHeadTick } from './squad_head.js';
import { retreatStart, retreatTick } from './battle_retreat.js';
import { battlePacingTick } from './battle_pacing.js';
import { backTick } from './b_nagashinojo.js';
import { realmBattle } from './realm.js';
import { pickLine, monOf, generalSituation } from './lines_data.js';
import { gateGuideTick } from './gate_guide.js';
import { siegeFeelTick } from './siege_feel.js';
import { siegeYoseTick } from './siege_yose.js';
import { fieldFrontTick } from './field_front.js';   // 12/18 Kaito：野戦の前線が止まらず押し・押し返す共通の部品（?front=0 で前）   // 束01（K486・K487・K499）寄せ手の竹束の陰の撃ち返しと柵を叩く
import { siegeKitFromDef } from './siege_kit.js';
import { missionGuideTick, missionGuideDispose } from './mission_guide.js';
import { leaderFollowTick, leaderFollowDispose } from './leader_follow.js';
import { goalCountTick, goalCountDispose } from './goal_count.js';
import { rescueDamage, retreatRequired, rescueTarget } from './battle_danger.js';
import { tacticsCueTick, tacticsCueBarkAllowed } from './battle_tactics_cue.js';
import { StaticFreezer } from './static_freeze.js';
import { castleFallStart, castleFallTick } from './castle_fall.js';
import { fallIntercept, fallTick } from './castle_state.js';
import { lethalSetup, lethalPant, lethalDownDelay } from './lethal.js';
import { missileSetup } from './missile.js';
import { cgtBind } from './cgt.js';
import { jkRelease, jkPrepare } from './hud_jk.js';
import { gpuGcRelease } from './gpu_gc.js';
import { noboriForget, noboriMatsRelease, flagBatchDraw, warmNobori } from './props.js';
import { kumiRelease } from './kumi_lead.js';
import { vatReset } from './crowd_vat.js';
import { ghostDepthTick } from './ghost_depth.js';
import { goalSignRelease } from './goal_sign.js';
import { goalRingRelease } from './goal_ring.js';
import { orphanFlagTick } from './orphan_flags.js';
import { fieldMapRelease } from './field_map.js';
import { marchSpawn, marchOpen, marchAuto } from './march_open.js';
import { prologueStart, prologueTick, prologueSkip } from './march_prologue.js';   // 12/08 kaito 進軍の序：出発して隊列で進み、配置につく所から   // K474 進軍から始める
import { chokuCut } from './choku.js';   // K598 直属兵
import { nagareHousesTick } from './nagare_houses.js';   // K793 戦の流れ帳の出来事（織田・豊臣・徳川のほかの編・もしも編。?nagare1207=0 で前）
import { gateAutoTick } from './gate_auto.js';   // K747 自分の側の城の門の開け閉め（全部の城の戦）
import { battleEvent, battleEventsStart, battleEventsTick, EVENT_FLAG_FALL, EVENT_COMMANDER_KILLED, EVENT_VOLLEY, EVENT_UNIT_BREAK, EVENT_GATE_BREAK, EVENT_MESSENGER } from './battle_events.js';
import { hinstBefore, hinstAfter, hinstRelease } from './horse_inst.js';
import { f12HorseAhead } from './humans_horses.js';   // 12/12 F12：近づく馬の手放した細かい形を空いたコマで先に作り直す（?f12ahead=1・既定は切）
import { hvatRelease } from './horse_vat.js';
import { kibaFarRelease } from './k697_kiba_far.js';
import { memGuardReset } from './mem_guard.js';
import { tick as senjoKoe } from './senjo_koe.js';   // 12/09 kaito 戦場の武将が斬り合いで自分の一言を叫ぶ（?senkoe=0 で前）
import { tick as kakareTick } from './kakare.js';   // 12/09 kaito 関ヶ原「ゆっくり進軍→かかれで走り出す」（?kakare=0 で前）
import { tickDrums } from './jindaiko_uchi.js';   // 12/10 クラウドせ：陣太鼓の打ち手を全戦の本陣に（?taikouchi=k06 で前の関ヶ原だけ）
import { tick as yariMaeTick } from './yari_mae.js';   // 12/09 kaito 関ヶ原「弓・鉄砲を3倍・槍、前へ」（?yarimae=0 で前）
import { tick as bushoHanashi } from './busho_hanashi.js';   // 12/09 kaito 侍大将以上で武将が向いて話しかける（?bhanashi=0 で前）
import { stockSpent, addStock } from './stock_lines.js';   // おかしい所 根3：決まり文句は一戦に一度まで（?k_ne3=0 で前）   // K809c 近い骨入りの馬の体と鬣を同じ毛色ごとに骨の絵の束で（?k809c=0 で前）
import { monoGroup, monoCount } from './k1212_mono.js';   // 12/12 物差し 問い1：細かい段の札を3〜6の任務にまとめる（def.missionGroups・?k1212mono=0 で前）
import { BattleShape, fastProps } from './obj_shape.js';
const F41PROTO = typeof location !== 'undefined' && /[?&]f41proto=1(&|$)/.test(location.search);   // 12/27 F41：def の据え直しを止める（下の update0）   // 12/16 クラウドわ：戦を V8 の速い形に
import { addNatureSolids, natureRecheck } from './nature_solids.js';   // 12/18 野の岩と木の幹の当たり（?k1218solid=0 で前）
import { F12RNG, simRun, simReseed, visWrap, f12UuidGuard } from './f12_rng.js';   // 12/24 F12：戦の乱数と見た目の乱数を分ける（?f12rng）
import { ROOT1227, rootWarm, rootWarmIdle } from './root1227.js';   // 12/28 重さの根 R4：札の裏の温め（?root1227=1 の時だけ）
import { k705MoptWarm } from './k705_bushou.js';   // 12/13 クラウドか：武将の中の段の軽い形を読み込みの間に
const F18LEAK = typeof location !== 'undefined' && !/[?&]f18leak=0(&|$)/.test(location.search);   // 12/19 F18：戦の後に前の戦を掴むモジュールの変数を外す（F56 の手放しも一緒に）
const F56LEAK = typeof location !== 'undefined' && !/[?&]f56leak=0(&|$)/.test(location.search);   // 12/19 F56：戦を出た後に掴まれ続ける控えを片付けで空にする
const K269 = !/[?&]k269=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search || '');   // おかしい所 269：勝ち戦の怯えの声
const K578 = !/[?&]k578=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search || '');   // おかしい所 578：両軍の数で勝っている時の「味方がもう持たぬ」
const sharedAssets = assetOwner();
if (typeof window !== 'undefined') window.__sharedAssets = sharedAssets;   // 12/19 F57：量り用（K564）
const RETRY_SPACE = { floors: FL, interiors: NAKA, ladders: ladderRetryState };
const TOFF = typeof location !== 'undefined' && /[?&]toff\b/.test(location.search);   // 試し：緊迫の仕組みを切る
// 共有素材の並びは整理を始める時だけ作る。毎コマの配列づくりを避ける。
function gpuResourceCaches() {
  return [...sharedUnitResources(), ...sharedHumanResources(), ...sharedNatureResources(), ...sharedFlagResources(), ...sharedArmorResources(), ...humanCaches()];
}

// 遠くまで届く音：音の名 → 半分ほどの大きさに落ちる遠さ（m）。ここに無い音は 55m で聞こえなくなる
// 稲葉山の懸かり・退き・備え・集合も、単独の法螺と同じく遠くの組まで届かせる。
const FAR_SOUND = { bellRapid: 120, sig_toki: 55, sig_eiei: 55, sig_susume: 160, sig_tomare: 120, sig_hike: 120, sig_kakari: 160, sig_nobiki: 160, sig_hajime: 160, sig_atsumare: 160, sig_hora: 160, sig_atsume: 120, tramp: 40, gun: 55, volley: 80, horagai: 160, taiko: 90, jindaiko: 110, kane: 120, gallop: 45, hooves: 26, eshout: 40, eshoutOrder: 40, shout: 45, toki: 55, tokiOrder: 55, eiei: 55, cry: 24, neigh: 35, thunder: 400 };
// 手取川の太鼓だけの合図も、通常の陣太鼓と同じ遠さまで届く。
FAR_SOUND.sig_kakari_taiko = FAR_SOUND.sig_kakari;
FAR_SOUND.sig_nobiki_taiko = FAR_SOUND.sig_nobiki;
// 雨夜の専用音も元の鬨・蹄と同じ距離で弱める。音色の違いで届く範囲を切らない。
FAR_SOUND.tedo_toki = FAR_SOUND.toki;
FAR_SOUND.gallopWet = FAR_SOUND.gallop;
FAR_SOUND.hoovesWet = FAR_SOUND.hooves;
FAR_SOUND.hoovesWalkWet = FAR_SOUND.hooves;
FAR_SOUND.hoovesWade = FAR_SOUND.hooves;
FAR_SOUND.hoovesWadeQuick = FAR_SOUND.hooves;
// 雑賀の退き・停止も後陣から東岸へ届かせる。
FAR_SOUND.sig_saika_nobiki = FAR_SOUND.sig_nobiki;
FAR_SOUND.sig_saika_tomare = FAR_SOUND.sig_tomare;
// 信貴山：敵の鬨と天守の爆ぜる音も遠くまで届かせる。田野：谷に残る銃声の尾。
FAR_SOUND.sig_enemyToki = FAR_SOUND.sig_toki;
FAR_SOUND.tenshuBlast = 160;
FAR_SOUND.gunValleyTail = FAR_SOUND.gun;
// 近くで鳴ると画面が揺れる音：[揺れの強さ, 届く遠さ m]
const SHAKE_SOUND = { volley: [0.07, 22], gun: [0.025, 9], gallop: [0.05, 18], hooves: [0.018, 8], crash: [0.12, 26], doorSlam: [0.1, 22] };
// すぐそばで鳴ると耳が遠くなる音：届く遠さ m
const DEAF_SOUND = { volley: 11, gun: 4.5 };
// 雑賀の小組も実際の一挺の発砲。合成音だけを別名にして、
// 対岸まで届く銃声と、すぐそばの発砲の響きは通常の鉄砲とそろえる。
FAR_SOUND.saika_gun = FAR_SOUND.gun;
SHAKE_SOUND.saika_gun = SHAKE_SOUND.gun;
DEAF_SOUND.saika_gun = DEAF_SOUND.gun;

// 状況に応じて一度だけ出すヒント
const HINTS = {
  // 技の出し方（三度ふるった時に一度だけ）。押す向き・長押し・連打で技が変わる


  get move() { return ['↑ ← ↓ → で歩く', `${K('run')}で走る。手元の操作器で見回す`]; },
  practice: ['藁人形で試し突き。左押しで突き、素早く3回押すと連続突き（3回目は強い）', '味方と肩を並べて戦う'],
  get attack() { return ['敵が近い。照準が朱色になったら槍が届く間合い', '相手を向いて攻撃を押す']; },
  run: ['走ると気力を使う。味方の後ろで休むと戻る', ''],
  get squad() { return [`組を率いている。${K('follow')} ついて来い／${K('hold')} 待て／${K('attack')} 突撃／${K('retreat')} 退け`, `${K('command')} を開くと全ての号令と説明が見られる`]; },
  get rally() { return ['組の士気が下がっている', '士気が尽きた組は崩れて逃げ出す']; },
  get far() { return [`組と離れすぎている。${K('follow')} で「ついて来い」`, '']; },
  get head() { return ['首は討ち取った証になる', `倒れた敵のそばで「首を袋に納める」が出たら、${K('use')}を3秒長押し。敵が近い時は退き、任務を先に果たせ`]; },
  get map() { return [`${K('map')} で戦術地図。${K('log')} で会話の記録`, '']; },
  get bows() { return [`弓・鉄砲・騎馬の隊は ${K('command')} の号令の輪を開いて、号令先を切り替えて動かせる`, '弓隊は敵に詰め寄られると下がって間合いを取る']; },
  blocked: ['正面の突きは防がれることがある', '少し横へ回り、隙を突く'],
  tooClose: ['敵に懐へ入られると、槍は力が出ない', '一歩下がって間合いを取るか、打刀に持ち替える。味方と肩を並べると槍は強い'],
  get ride() { return [`馬上にいる。${K('forward')} で並足、${K('run')} で駆ける。向きは馬が少しずつ変える`, `駆けて突けば重い一撃。${K('mount')} で降りる`]; },
  get dismount() { return ['馬を降りた。馬はその場で待つ', `近くで ${K('mount')} を押すと乗る。遠ければ ${K('mount')} で口笛を吹いて呼ぶ`]; },
  get gun() { return ['鉄砲は狙いを定めるのに時間がかかり、撃てば長い装填に入る', '射線から横へ歩くか、装填の間に詰め寄れ。散開すると当たりにくい']; },
  alt: ['Altを押している間、自分の組の居場所と名前が頭上に出る', '乱戦で組を見失ったときに'],
  roster: ['部下には名前がある。生き残った者は次の戦で古参となり、強くなる', '城下の「組」で名簿を見られる'],
  // 初めて出会った時だけの短い札（二度目からは出さない）
  fence: ['柵の隙間から槍で突ける。柵に取り付いた敵を突き落とせ', '柵の外へ出ると、騎馬と鉄砲の的になる'],
  yarifusuma: ['槍衾：槍先を揃えた列。正面から突っ込むと串刺しになる', '横か後ろへ回るか、弓・鉄砲で列を崩してから寄れ'],
};
// 指で遊ぶ端末のヒント（キーの名前を、右下の丸の名前に。null は出さない）
const HINTS_TOUCH = {


  move: ['左の親指で画面をなぞって歩く。外まで押し込むと走る', '画面の右側をなぞって見回す'],
  practice: ['藁人形で試し突き。「突く」を押す。素早く3回で連続突き（3回目は強い）', '敵の打ちは「構え」で受ける'],
  attack: ['敵が近い。照準が朱色になったら槍が届く間合い', '相手を向いて攻撃を押す'],
  squad: ['組を率いている。「号令」を押して、ついて来い・待て・突撃・退けを選ぶ', '「号令」を押したまま指を滑らせても選べる'],
  rally: ['組の士気が下がっている', '士気が尽きた組は崩れて逃げ出す'],
  far: ['組と離れすぎている。「号令」から「ついて来い」', ''],
  head: ['首は討ち取った証になる', '倒れた敵のそばで「首を袋に納める」を3秒長押し。敵が近い時は退き、任務を先に果たせ'],
  map: ['左上の「地図」で戦術地図が開く', '字幕を押すと、会話の記録が開く'],
  bows: ['弓・鉄砲・騎馬の隊は、右下の隊の札を押して号令先を切り替えて動かせる', '弓隊は敵に詰め寄られると下がって間合いを取る'],
  blocked: ['少し横へ回り、隙を突く', ''],
  tooClose: ['敵に懐へ入られると、槍は力が出ない', '一歩下がって間合いを取るか、「持替」で打刀に持ち替える。味方と肩を並べると槍は強い'],
  ride: ['馬上にいる。左の親指で進む。外まで押し込むと駆ける', '駆けて突けば重い一撃。移動を緩めると止まる。「降りる」で馬を降りる'],
  dismount: ['馬を降りた。馬はその場で待つ', '近くで「乗る」を押すと乗る。遠ければ「乗る」で口笛を吹いて呼ぶ'],
  gun: ['鉄砲は狙いを定めるのに時間がかかり、撃てば長い装填に入る', '射線から横へ歩くか、装填の間に詰め寄れ。散開すると当たりにくい'],
  alt: ['下の組の札を長押しすると、組の兵の居場所と名が頭の上に出る', '乱戦で組を見失ったときに'],
};
// 手ほどきの間でも、すぐに出すヒント（戦いの最中の大事な事）
const HINT_NOW = new Set(['attack', 'guard', 'counter', 'gun', 'tooClose', 'blocked', 'far', 'rally', 'head', 'ride', 'dismount']);

// K1675（kaito 12/27）：手ほどきの言い回しは武家の口調で（k1395_kunren.js の K1675 と同じ旗・?k1675=0 で前）
const K1675 = !(typeof location !== 'undefined' && /[?&]k1675=0(&|$)/.test(location.search));
// 初めての戦の手ほどき：字を読ませず、やって覚える。一度に一つだけ、短い札を出し、やれば「よし」で消える
// 次の札は、行軍を少し進めてから（COACH_GAP 秒）。先にやってしまった段は、黙って済ませる
// 済んだ段は二度と出さない（設定の「ヒントをもう一度すべて表示する」で戻る）
// [id, する事, PC での操作, 指での操作]。操作は一言（キーか、押す丸の名）
const COACH = () => [
  ['c_move', K1675 ? '歩を進めよ' : '歩く', '↑ ← ↓ →', '左をなぞる'],
  ['c_follow', K1675 ? '組の旗に続け' : '組の旗について行く', '旗へ歩く', '旗へ歩く'],
  ['c_swing', K1675 ? '敵に向かって突け' : 'てきに むかって つく', '左押し', ''],
  ['c_cmd', K1675 ? '味方に下知せよ' : '味方に指図する', `${K('command')}で号令を開き、一つ選ぶ`, '「号令」を押し、一つ選ぶ'],
];
const COACH_GAP = { c_follow: 0.5, c_guard: 0.5, c_swing: 0.5 };
// 戦ごとの手ほどき（tutStart）の操作を、指の言葉に
const TUT_TOUCH = {
  move: '左の親指でなぞる', run: '棒を外まで押し込む', thrust: '「突く」を押す', combo: '「突く」を素早く3回', charged: null,
  cmd_follow: '「号令」から選ぶ', cmd_hold: '「号令」から選ぶ', cmd_retreat: '「号令」から選ぶ', radial: '「号令」を押す',
  cmd_yari: '「号令」から「槍衾」', cmd_fire: null, group: '右下の隊の札を押す',
};


// ---------------- 軍勢の印（隊旗・行き先の小旗・使番） ----------------
// 布の絵は一度描いたら使い回す
const STD_CACHE = new Map();
// K643（11/24 クラウド Sanae）：隊旗の布・竿の形の控えを戦を出る時に手放す（家ごとの布の canvas が戦ごとに溜まっていた）
function stdCacheRelease() {
  for (const v of STD_CACHE.values()) {
    if (v && v.isMaterial) { if (v.map && v.map.isCanvasTexture) v.map.dispose(); v.dispose(); }
    else if (v && v.isBufferGeometry) v.dispose();
  }
  STD_CACHE.clear();
}
// 話し手付きの文（「組頭「…」」）は二重に括らない（B002）
const quoteLine = (who, line) => (/^[^「」]{1,8}「/.test(line) ? line : `${who}「${line}」`);

function stdMat(key, w, h, draw, o = {}) {
  if (STD_CACHE.has(key)) return STD_CACHE.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  // 使い込んだ布：裾の汚れと織り目
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.02})`; g.fillRect(0, y, w, 1); }
  const gr = g.createLinearGradient(0, h * 0.55, 0, h);
  gr.addColorStop(0, 'rgba(66,50,32,0)'); gr.addColorStop(1, 'rgba(66,50,32,.32)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = S.simpleMaterials
    ? new THREE.MeshPhongMaterial({ map: t, side: THREE.DoubleSide, shininess: 4, specular: 0x171717, alphaTest: o.alpha ? 0.5 : 0, transparent: !!o.transparent })
    : new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.95, alphaTest: o.alpha ? 0.5 : 0, transparent: !!o.transparent });
  m.userData.nbInst = true;   // 隊旗の竿と布は束で描いてよい（props.js flagBatchDraw）
  m.userData.soloPrep = true;   // 旗持ちの一人だけの束（units.js soloDraw）の描き方も支度で作る
  // 12/07 K809c1：透けない隊旗の布は、同じ大きさの絵の重ね絵から読む一つの束へ（props.js stdArrPut）。写し（clone）の JSON に絵を入れない印
  if (!o.transparent) Object.defineProperty(m.userData, 'stdArr', { value: { map: t, w, h }, enumerable: false, configurable: true, writable: true });
  STD_CACHE.set(key, m);
  return m;
}
function plainMat(key, color, o = {}) {
  if (STD_CACHE.has(key)) return STD_CACHE.get(key);
  const m = o.basic ? new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: !!o.opacity, opacity: o.opacity ?? 1, depthWrite: !o.opacity })
    : new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, side: THREE.DoubleSide });
  m.userData.nbInst = true;   // 隊旗の竿と布は束で描いてよい（props.js flagBatchDraw）
  m.userData.soloPrep = true;   // 旗持ちの一人だけの束（units.js soloDraw）の描き方も支度で作る
  STD_CACHE.set(key, m);
  return m;
}
// 人数の札は色だけの白板にしない。絵が完成した材質だけ返し、失敗も覚えて作り直しを避ける。
const TAG_MATS = new Map();
function tagMaterial(kind) {
  if (TAG_MATS.has(kind)) return TAG_MATS.get(kind);
  let mat = null, tex = null;
  try {
    const c = document.createElement('canvas'); c.width = 136; c.height = 96;
    const g = c.getContext('2d');
    if (g) {
      const text = { ok: '十分', mid: '減少', low: 'わずか', gone: '離散' }[kind];
      if (text) {
        g.fillStyle = TAG_COL[kind]; g.fillRect(4, 4, 128, 88);
        g.strokeStyle = '#1a1510'; g.lineWidth = 6; g.strokeRect(7, 7, 122, 82);
        g.fillStyle = kind === 'low' || kind === 'gone' ? '#fff4df' : '#1a1510';
        g.font = 'bold 36px "Hiragino Mincho ProN", "Yu Mincho", serif';
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 68, 48, 112);
        tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
        mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, alphaTest: 0.5 });
      }
    }
  } catch (e) { if (tex) tex.dispose(); /* 絵を作れない札は出さない */ }
  TAG_MATS.set(kind, mat);
  return mat;
}
// 倒れた旗：布は泥に落ちて濡れ、汚れて暗い（空を映して白く光る板にしない）。材質ごとに一つ作って使い回す
// 11/18 K364：弱く持つ。材質ごとの戦の材質（関数が戦を閉じ込める物もある。森部の布）を Map で強く持つと、終わった戦がまるごと記憶に残った
const MUD_STD = new WeakMap();
const K1219SM_OFF = typeof location !== 'undefined' && /[?&]k1219sm=0(&|$)/.test(location.search);
const STD_MUD_TINT = new THREE.Color().setRGB(0.5, 0.44, 0.36);
const STD_MUD_DARK = new THREE.Color().setRGB(0.16, 0.13, 0.09);   // 泥（線形）
// 12/12 F20：倒れた旗の泥の材質を作る（stdMud から分けた・中身は同じ）。支度の見本（battle_programs.js ?f20comp）からも呼ぶ
export function stdMudMat(m) {
  if (!MUD_STD.has(m)) {
    const f = m.clone();
    // 12/19 クラウドさ：three の clone は onBeforeCompile・鍵・足した defines を写さず、倒れた旗は元の継ぎ足し（布の揺れ止め・古び・火の照り）の無い素の描き方を戦の中で組んでいた（_sa_cloneobc.mjs）。元のを引き継ぐ（?k1219sm=0 で前）
    if (!K1219SM_OFF) {
      //   地に伏せた布ははためかせない（units_flags.js muddyFlag と同じ uFlagStill）
      const mob = m.onBeforeCompile, mck = m.customProgramCacheKey;
      if (mob !== THREE.Material.prototype.onBeforeCompile) f.onBeforeCompile = (sh, r) => { mob.call(m, sh, r); if (sh.uniforms.uFlagStill) sh.uniforms.uFlagStill.value = 1; };
      if (mck !== THREE.Material.prototype.customProgramCacheKey) f.customProgramCacheKey = () => 'stdmud|' + mck.call(m);
      if (m.defines) f.defines = Object.assign({}, m.defines, f.defines);
    }
    // 11/18 クラウドす：0x6e6252 は線形へ直すと約0.12倍になり、倒れた旗が地に黒い板として浮いた（真田丸の竹束の陣の写真）。線形の値で半分ほどの泥の色に
    if (f.color) f.color.multiply(STD_MUD_TINT);
    // 11/19 cloud-05（司令塔：高遠の大手門の脇に黒い板が浮く）：黒地の幟（武田の黒など）は掛けるとさらに黒くなり、紋の見えない黒い板として地に浮いた。
    //   暗い布は泥の色へ寄せる（timeslip_field の倒れた旗と同じ作法）。明るい布は今まで通り
    if (f.color && f.color.r + f.color.g + f.color.b < 0.12) f.color.lerp(STD_MUD_DARK, 0.6);
    if ('roughness' in f) { f.roughness = 1; f.metalness = 0; f.envMapIntensity = 0.25; }
    // 12/10 クラウドさ（おかしい所 758・759）：黒さが絵の側にある黒地の幟も、暗い所を泥の濃い茶へ（units_flags.js MUD_LIFT_GLSL・?k758=0 で前）
    if (K758 && f.map) {
      const ob = f.onBeforeCompile, ok = f.customProgramCacheKey;
      f.onBeforeCompile = (sh, r) => { ob.call(f, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', MUD_LIFT_GLSL + '\n#include <alphamap_fragment>'); };
      f.customProgramCacheKey = () => 'k758|' + ok.call(f);
    }
    MUD_STD.set(m, f);
  }
  return MUD_STD.get(m);
}
function stdMud(s, on) {
  s.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (on) {
      if (o.userData.cleanMat) return;
      const m = o.material;
      stdMudMat(m);
      o.userData.cleanMat = m; o.material = MUD_STD.get(m);
    } else if (o.userData.cleanMat) { o.material = o.userData.cleanMat; o.userData.cleanMat = null; }
  });
}
// 布の板：竿の側（左の縁）を原点に、上の縁から下へ垂れる。竿から離れるほど少し波打つ
function clothGeo(w, h, bend = 0.06) {
  const k = `cloth${w}|${h}|${bend}`;
  if (STD_CACHE.has(k)) return STD_CACHE.get(k);
  const geo = new THREE.PlaneGeometry(w, h, 10, 8);
  geo.translate(w / 2, -h / 2, 0);
  const pa = geo.attributes.position;
  // なびきは止めた（kaito 10/24）。大きなうねりに、上から垂れた細かい縦の襞を重ねて板に見せない
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), y = pa.getY(i), u = x / w, v = -y / h;
    pa.setZ(i, (Math.sin(u * Math.PI * 1.5) * bend + Math.sin(u * Math.PI * 5.2 + v * 1.6) * bend * .35 * (.3 + v * .7)) * u);
  }
  geo.computeVertexNormals();
  STD_CACHE.set(k, geo);
  return geo;
}
const FALLEN_CLOTH = new WeakMap();
function fallenCloth(geo) {
  if (FALLEN_CLOTH.has(geo)) return FALLEN_CLOTH.get(geo);
  const g = geo.clone(), pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), y = pa.getY(i);
    // 寝た竿の下へ布が落ち、地に残る小さな皺だけが盛り上がる。
    pa.setZ(i, -0.014 + Math.abs(Math.sin(x * 24 + y * 13)) * 0.028);
  }
  g.computeVertexNormals(); FALLEN_CLOTH.set(geo, g);
  return g;
}
function poleGeo(h, r = 0.028) {
  const k = `pole${h}|${r}`;
  if (STD_CACHE.has(k)) return STD_CACHE.get(k);
  const geo = new THREE.CylinderGeometry(r * 0.8, r, h, 5);
  geo.translate(0, h / 2, 0);
  STD_CACHE.set(k, geo);
  return geo;
}
// 家紋の幟（縦長。上の三分の一に紋）
function noboriMat(mon) { mon = eraFlagKind(mon); return stdMat('nobori|' + mon, 96, 288, (g, w, h) => drawMon(g, mon, w, h)); }
// 鉄砲の小旗：墨の地に白い帯と白抜きの丸に紋（遠目に黒い四角）
function gunFlagMat(mon) {
  mon = eraFlagKind(mon);   // 戦ごとの旗の替え（flagEra）を隊旗にも
  return stdMat('gunflag|' + mon, 128, 112, (g, w, h) => {
    g.fillStyle = '#1b1915'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e6dfcf'; g.fillRect(0, h * 0.08, w, h * 0.1);
    g.save(); g.beginPath(); g.arc(w / 2, h * 0.58, h * 0.3, 0, 7); g.clip();
    // 紋（96×288 の幟の上の方に描かれる）を丸の中へ縮めて写す
    const sc = h * 0.3 * 0.9 / (96 * 0.34);
    g.translate(w / 2 - 48 * sc, h * 0.58 - 288 * 0.32 * sc);
    g.scale(sc, sc);
    drawMon(g, mon, 96, 288);
    g.restore();
  });
}
// 騎馬の吹流し：縦の縞（家の色）
function streamerMat(fac) {
  const cols = { takeda: ['#a8261a', '#e6dfcf', '#1b1915'], akazonae: ['#a8261a', '#1b1915', '#a8261a'], tokugawa: ['#e6dfcf', '#1b1915', '#e6dfcf'], oda: ['#c9a24a', '#1b1915', '#e6dfcf'], imagawa: ['#e6dfcf', '#6b2a1c', '#e6dfcf'] }[fac] || ['#e6dfcf', '#1b1915', '#a8261a'];
  return stdMat('streamer|' + fac, 128, 64, (g, w, h) => { cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 3, 0, w / 3 + 1, h); }); });
}
// 透明で両面の材質は、three が裏・表の二度描きにして毎コマ material.needsUpdate を立てる（program の取り直し・鍵の文字列のゴミが毎秒二千回。携帯で中身が落ちる元の一つ。10/19 測る）。
//   旗・指物・甲冑の汚れ・薄れた物は板なので一度描きでよい。奥行きのある物（透けた水・炎：alphaTest も map も無く不透明度だけ）は元のまま
function singlePassSweep(scene, walk) {
  if (!scene) return;
  // 全景の再帰巡回を百二十コマごとに固めない。枝と材質の配列も一手ずつ進める。
  // 入れ物は戦ごとに使い回し、子が何千個ある節でも一括で積まない。
  const nodes = walk.nodes, next = walk.next;
  if (!nodes.length) { nodes.push(scene); next.push(-1); }
  const start = performance.now();
  for (let steps = 0; nodes.length && steps < 128; steps++) {
    if (steps && steps % 16 === 0 && performance.now() - start >= 0.5) break;
    if (walk.materials) {
      const m = walk.materials[walk.materialIndex++];
      if (m) singlePassOne(m);
      if (walk.materialIndex >= walk.materials.length) walk.materials = null;
      continue;
    }
    const depth = nodes.length - 1, o = nodes[depth], i = next[depth];
    if (i === -1) {
      next[depth] = 0;
      const m = o.material;
      if (Array.isArray(m) && m.length) { walk.materials = m; walk.materialIndex = 0; }
      else if (m && !Array.isArray(m)) singlePassOne(m);
    } else if (i < o.children.length) {
      next[depth] = i + 1;
      nodes.push(o.children[i]); next.push(-1);
    } else { nodes.pop(); next.pop(); }
  }
}
function singlePassOne(m) {
  if (!m.transparent || m.side !== THREE.DoubleSide || m.forceSinglePass) return;
  if (m.alphaTest > 0 || m.map || m.alphaMap || m.userData.faded || m.userData.dither != null) m.forceSinglePass = true;
}
// 行き先の小旗：白地に墨の縁（戦術マップの旗と同じ見た目）
function destFlagMat(op = 1) {
  const m = stdMat('destflag', 64, 48, (g, w, h) => { g.fillStyle = '#f1e9d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1510'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); });
  if (op >= 1) return m;
  const k = 'destflag' + op;
  if (!STD_CACHE.has(k)) { const c = m.clone(); c.transparent = true; c.opacity = op; c.depthWrite = false; STD_CACHE.set(k, c); }
  return STD_CACHE.get(k);
}

// 隊旗を作る。kind：spear・bow（幟）、gun（小旗）、cavalry（吹流し）、honjin（大旗）
// 自分の組の隊旗には、旗の下に数の札（白・黄・朱）と、号令先に選んだ時の金の印をつける
// 12/12 JPjoy（8761）：隊旗を一度の見回りで作るのは六本まで（長島の始めに全部を一コマで作り 44ms）。残りは 0.1 秒後に続ける。?k1212sd=0 で前
const K1212SD = typeof location === 'undefined' || !/[?&]k1212sd=0(&|$)/.test(location.search);
const F41STD_ON = typeof location === 'undefined' || !/[?&]f41std=0\b/.test(location.search);
const F41STD = () => F41STD_ON;   // 12/12 F41：束で描く旗持ちの体の根を兵の位置へ写す（既定は入・?f41std=0 で前の通り）
const F08HONJIN = typeof location === 'undefined' || !/[?&]f08honjin=0(&|$)/.test(location.search);
// 12/11 クラウド F53（1.11「持ち手の無い旗と竿」端の場面・桶狭間の開幕 22 秒の写真 docs/status/f53_hata/：霧の奥 183m に隊旗の竿だけが立つ）：
//   隊旗は 320m（本陣の大旗は 900m）まで出すが、旗持ちの体は霧・遠さ（150m）・丘の陰・カメラのすぐ前で描かれなくなる（u.camHidden）。その間、隊旗は
//   「旗持ちが軽い絵に替わっても場に立て直す」道で場に立ち、兵のいない所に旗と竿だけが残っていた。旗持ちが描かれていない間は隊旗も描かない（描き方だけ・数や動きは同じ）。
//   本陣の大旗も同じ（下の「旗持ちの体が描かれている間」の決まりの通りにする。桶狭間の開幕 22 秒：旗持ちの描かれていない隊旗 18 本が 124〜185m に見えていた → 0）。?f53std=0 で前
const K1225SW37 = typeof location === 'undefined' || !/[?&]k1225sw37=0(&|$)/.test(location.search);
const F53STD = typeof location === 'undefined' || !/[?&]f53std=0(&|$)/.test(location.search);
// 12/19 クラウド F53（1.11「持ち手の無い旗と竿」・伊達 郡山 e04 300 秒：蘆名の手の旗持ちが退いて場から外された〔u.gone・体は描かれない〕のに、その隊旗だけ場に立ったまま。カメラ 70m・一番近い兵まで 21m）：
//   旗持ちが場から外されている間は、その隊旗も描かない（上の F53STD と同じ考え。旗持ちが戻れば次のコマで出る。兵の数・動き・旗の形と色は同じ）。?f53gone=1 で入る・既定は切
const F53GONE = typeof location !== 'undefined' && /[?&]f53gone=1(&|$)/.test(location.search);
// 12/12 F12（1.11 消える兵・鳥取 92 秒）：幕・暗転の間は兵を止める（veil_pause.js）ので、幕の内で本人と組を遠くへ置き直す戦（鳥取のひと月の日送り 105m）では、
//   兵ごとの「霧の見通しの内か」が置き直す前の遠い所のまま残り、幕が明けた初めの一コマ〜二コマ組下 24 人が消え、そのうち 17 人はカメラの 12m 内の戻しの待ち（0.8 秒）で
//   一秒ほど消えたまま、そこから一度に現れた。?f12veil=1 の時だけ、幕が明けたコマで霧の見通しと戻しの待ちを調べ直させる（既定は切＝前の通り）
const F12VEIL = typeof location !== 'undefined' && /[?&]f12veil=1(&|$)/.test(location.search);
// 12/27 立身 束3（文句表「倒れた旗が竿ごと宙に浮いて斜めに止まる」信貴山・姉川・高遠・根来・千石堀・小牧ほか）：倒れる隊旗は竿の根元と先の二点だけで坂を測り、
//   間の地面が窪む・根元が段の縁にかかる時に竿の中ほどが 0.3〜1.7m 宙に浮いた（mk3_ukimono.mjs で信貴山 120 秒に四本）。落とした幟（army_combat.js dropWeapon の K1224SS）と同じく、
//   竿の下の九点を測り、竿が一番高い所に乗る傾きにして、宙の隙が一番浅い向きへ少し回す。?mk1227m=0 で前
//   12/29 kaito2：皆の既定へ（今の main の旗なしの頁で 倒れた隊旗の 0.6m 超の浮き 岩村 2・信貴山 1 本→入 0 本。紙 docs/specs/monku_taba3b_1227.md の 12/29 の章）
const MK1227M = typeof location !== 'undefined' && !/[?&]mk1227m=0(&|$)/.test(location.search);
const MK1227M_KEEP = typeof location !== 'undefined' && /[?&]mk1227mk=1(&|$)/.test(location.search);   // 前より浅くならない時は前のまま（試し用・既定は切）
const STD_SEAT_YAW = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.57, -1.57];
function seatFallenStd(world, s, d, at) {
  // 地形の高さで測る（前の置き方と同じ。床の高さ groundAt は屋根・櫓の上を拾い 30〜40m 宙へ上げた一本があった＝12/27 岩村）
  const gnd = (x, z) => world.heightAt(x, z) + 0.025;
  const y0 = gnd(at.x, at.z), base = s.rotation.y, H = d.H;
  d.seat0 = [base, d.fallAngle, s.position.y];   // 前の置き方（mk3_ukimono_shot.mjs が同じ旗で前後を撮る）
  // 布は竿の脇（局所 x）へ張る。寝た時は竿と同じ面に横たわるので、布の外の縁の下の地面も測る
  const cg = d.cloth?.geometry; if (cg && !cg.boundingBox) cg.computeBoundingBox();
  const bb = cg?.boundingBox, cx = d.cloth ? d.cloth.position.x : 0, cy = d.cloth ? d.cloth.position.y : H;
  const cws = bb ? [bb.min.x + cx, bb.max.x + cx].filter((w) => Math.abs(w) > 0.05) : [];
  const cl0 = bb ? Math.max(0, Math.min(H, cy + bb.min.y)) : H, cl1 = bb ? Math.max(0, Math.min(H, cy + bb.max.y)) : H;
  const pts = [];   // [竿に沿う長さ, 横の離れ]（竿の九点と布の両の縁の五点）
  for (let k = 1; k <= 8; k++) pts.push([H * k / 8, 0]);
  const overAt = (a, th) => { const sx = -Math.sin(a), sz = -Math.cos(a), px = Math.cos(a), pz = -Math.sin(a), c = Math.cos(th), sn = Math.sin(th); let m = -Infinity, gap = 0;
    for (const [l, w] of pts) { const r = l * c, y = y0 + l * sn, g = gnd(at.x + sx * r + px * w, at.z + sz * r + pz * w); m = Math.max(m, g - y); gap = Math.max(gap, y - g); }
    return [m, gap]; };
  const gap0 = overAt(base, d.fallAngle + Math.PI / 2)[1];   // 前の置き方の隙（同じ物差しで）
  let best = null;
  for (const off of STD_SEAT_YAW) {
    const a = base + off;
    // 竿は根元を軸に倒れ、竿（と布）の下で一番高い所に乗る傾き th を二分で探す
    const over = (th) => overAt(a, th);
    let lo = -1.2, hi = 1.2;
    for (let n = 0; n < 14; n++) { const mid = (lo + hi) / 2; if (over(mid)[0] > 0) lo = mid; else hi = mid; }
    const th = hi, raw = over(th)[1];
    if (raw < 0.08) { best = { gap: raw, raw, a, th }; break; }   // 宙の隙が無ければ、初めに近い向きのまま
    const gap = raw + Math.abs(th) * 0.1;   // 隙が同じほどなら、急な坂を這い上がる竿より平らに寝る向き
    if (!best || gap < best.gap - 0.02) best = { gap, raw, a, th };
  }
  // 前より 0.1m 以上浅くならないなら、前の置き方のまま（12/27 信貴山で 0.36→0.64m と悪くした一本があった）
  if (MK1227M_KEEP && best.raw >= 0.08 && best.raw > gap0 - 0.05) best = { a: base, th: d.fallAngle + Math.PI / 2 };
  else { s.position.y = y0; s.rotation.y = best.a; d.fallAngle = -Math.PI / 2 + best.th; }
  // 布は竿の脇に板のまま張られ、竿を軸に回らないので、横の坂では外の縁が宙に 1〜2m 浮いた（12/27 信貴山の自然の浮き 12 本のうち 9 本は布）。
  //   布を竿の軸のまわりに回して、外の縁を下の地面へ寝かせる（布の形・色は同じ）
  d.clothRoll = 0;
  if (bb && d.cloth && cws.length) {
    // 寝た姿の行列で布の外の縁（三点）の高さを実際に測り、地面との差が一番小さい回しを選ぶ
    const keepX = s.rotation.x, keepR = d.cloth.rotation.y, v = new THREE.Vector3(), pole = s.children[0] !== d.cloth ? s.children[0] : null;
    s.rotation.x = d.fallAngle;
    const xe = bb.max.x, ys = [bb.min.y, (bb.min.y + bb.max.y) / 2, bb.max.y];
    let bestR = 0, bestG = Infinity;
    for (let k = -12; k <= 12; k++) {
      const r = k * 0.1; d.cloth.rotation.y = r; if (pole) pole.rotation.y = r; s.updateMatrixWorld(true);
      let g = 0; for (const y of ys) { v.set(xe, y, 0).applyMatrix4(d.cloth.matrixWorld); g = Math.max(g, Math.abs(v.y - gnd(v.x, v.z))); }
      if (g < bestG - 0.01 || (Math.abs(g - bestG) <= 0.01 && Math.abs(r) < Math.abs(bestR))) { bestG = g; bestR = r; }
    }
    s.rotation.x = keepX; d.cloth.rotation.y = keepR; if (pole) pole.rotation.y = 0; s.updateMatrixWorld(true);
    d.clothRoll = bestR;
  }
}
function buildStandard(kind, mon, fac, own, grounded = false, clothScale = 1) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const H0 = { spear: 4.5, bow: 4.5, gun: 3.7, cavalry: 5.4, honjin: 4.8 }[kind] || 4.5;
  // 12/28 F58（K1226c・j を F96 から引き継ぎ・?f96hata=1 の中・既定は切）：隊旗の布（組 3.2m・本陣 3.6m）の下の縁が竿の 1.2〜1.4m まで下がり、持ち手の手が布の下の縁の内に入っていた
  //   （桶狭間 60 秒・iPhone 874：布の下の縁から手まで −0.23〜+0.25m）。布の大きさはそのままに竿を伸ばし、布の下の縁を地から 1.8m（手の上 0.3m 余り）へ上げる
  const H = f96On() && kind !== 'gun' && kind !== 'cavalry' ? Math.max(H0, F96_HYO[kind === 'honjin' ? 'honjin' : 'kumi'][0] + 1.88) : H0;
  const wood = plainMat('pole', 0x2a1d12);
  root.add(new THREE.Mesh(poleGeo(H, grounded ? 0.055 : 0.018), wood));
  let cloth, clothTop = H - 0.08, clothH = 0;
  if (kind === 'gun') {
    clothH = f96On() ? F96_HYO.teppo[0] : 0.72;   // 12/27 F96（?f96hata=1）：鉄砲組の小旗も表の大きさへ
    cloth = new THREE.Mesh(clothGeo(f96On() ? F96_HYO.teppo[1] : 0.84, clothH, 0.05), gunFlagMat(mon));
  } else if (kind === 'cavalry') {
    // 吹流し：竿の先の輪から風下へ流れる筒
    const geo = STD_CACHE.get('streamerGeo') || (() => { const g0 = new THREE.CylinderGeometry(0.22, 0.05, 2.4, 10, 1, true); g0.rotateZ(Math.PI / 2); g0.translate(1.2, 0, 0); STD_CACHE.set('streamerGeo', g0); return g0; })();
    cloth = new THREE.Mesh(geo, streamerMat(fac));
    clothH = 0.5;
  } else {
    // 幟は幅約六十センチ・長さ三〜四メートル。本陣も同じ幅にそろえる。
    // 蜂須賀の卍は史実の紋を残し、幟は普通の大きさ（幅五十センチ・長さ二メートル余り）にする
    const hachi = mon === 'hachisuka';
    // 狭い谷では布だけ小さくし、竿の高さと旗持ちの動きを保つ。指定のない戦は従来の寸法。
    const f96 = f96On() ? F96_HYO[kind === 'honjin' ? 'honjin' : 'kumi'] : null;   // 12/27 F96（?f96hata=1）：隊旗の布は戦ごと・家ごとの倍率を止めて表の大きさ一つへ
    const w = f96 ? f96[1] : (hachi ? 0.5 : 0.6) * clothScale, h = f96 ? f96[0] : (hachi ? 2.4 : kind === 'honjin' ? 3.6 : 3.2) * clothScale;
    clothH = h;
    cloth = new THREE.Mesh(clothGeo(w, h, kind === 'honjin' ? 0.1 : 0.06), noboriMat(mon));
    // 横手（布の上の縁を張る横木）
    const bar = new THREE.Mesh(STD_CACHE.get('barGeo' + w) || (() => { const g0 = new THREE.CylinderGeometry(0.014, 0.014, w + 0.06, 4); g0.rotateZ(Math.PI / 2); g0.translate(w / 2, 0, 0); STD_CACHE.set('barGeo' + w, g0); return g0; })(), wood);
    bar.position.y = clothTop;
    // 横手は竿と同じ材質なので、竿の形へ合わせて一つにする（隊旗一本で描く回数を一つ減らす）
    const pole = root.children[0], pk = 'poleBar|' + pole.geometry.uuid + '|' + w + '|' + clothTop;
    let pg = STD_CACHE.get(pk);
    if (!pg) {
      const bg = bar.geometry.clone().translate(0, clothTop, 0);
      pg = mergeGeometries([pole.geometry.index ? pole.geometry.toNonIndexed() : pole.geometry, bg.index ? bg.toNonIndexed() : bg]) || null;
      STD_CACHE.set(pk, pg);
    }
    if (pg) pole.geometry = pg; else root.add(bar);
  }
  // 画質「低」：竿は兵の材質の形にして、兵の束（Army.batchDraw）で全部の隊旗の竿を一度に描く（隊旗一本ごとに一回描いていた）
  if (false) {
    const pole = root.children[0], uk = 'unitPole|' + pole.geometry.uuid;
    let ug = STD_CACHE.get(uk);
    if (!ug) { ug = UNIT_P(pole.geometry.clone(), 0x2a1d12, { mk: UNIT_MK.wood, reg: 'wood', dirt: 0.3 }); STD_CACHE.set(uk, ug); }
    pole.geometry = ug; pole.material = UNIT_MAT;
  }
  cloth.position.set(0.03, clothTop, 0);
  cloth.castShadow = true;
  root.add(cloth);
  const ud = { cloth, clothGeo: cloth.geometry, H, kind, own: !!own, lean: 0, dipT: 0, low: 0 };
  if (own) {
    // 数の札：旗の下、竿に結んだ小さな板
    const tag = new THREE.Mesh(STD_CACHE.get('tagGeo') || (() => { const g0 = new THREE.PlaneGeometry(0.34, 0.24); g0.translate(0.2, 0, 0); STD_CACHE.set('tagGeo', g0); return g0; })(), wood);
    tag.visible = false;   // 人数に合った札の絵が完成するまで隠す
    tag.position.y = clothTop - clothH - 0.34;
    root.add(tag);
    ud.tag = tag;
    // 号令先の印：竿の先の金の宝珠と、短い金の房
    const sel = new THREE.Group();
    const gold = plainMat('gold', 0xc9a24a, { metal: 0.6, rough: 0.35 });
    const ball = new THREE.Mesh(STD_CACHE.get('ballGeo') || (() => { const g0 = new THREE.SphereGeometry(0.09, 10, 8); STD_CACHE.set('ballGeo', g0); return g0; })(), gold);
    ball.position.y = H + 0.08;
    const tassel = new THREE.Mesh(clothGeo(0.07, 0.7, 0), plainMat('goldcloth', 0xd8b04a, { basic: true }));
    tassel.position.set(-0.06, H, 0);
    tassel.rotation.y = Math.PI;
    sel.add(ball, tassel);
    sel.visible = false;
    root.add(sel);
    ud.sel = sel;
  }
  ud.mon = mon; root.userData.std = ud;   // 旗の家（戦ごとの旗の一覧の確かめ・K360③）
  return root;
}

// 号令の中身（使番が届けるまで、前の号令のままにしておくため）

// ---- 戦の声の束：場面ごとの言葉。同じ言葉が続かないよう、近くに使った物は避けて選ぶ ----
// 家ごとの口ぐせ（敵の声に混ぜる）。鍵は戦の定義の sides.b.mon
const FOE_TONGUE = {
  takeda: { waver: ['甲斐の者が退くか！', 'お屋形様の御前ぞ、踏みとどまれ！'], push: ['風林火山の旗を見よ！', '甲斐の武者に続け！'] },
  imagawa: { waver: ['駿河の衆、崩れるな！', 'ここは御本陣の前ぞ！'], push: ['駿河勢の数を見よ！', '尾張の小勢、踏み潰せ！'] },
  saito: { waver: ['美濃の者が逃げるか！', '城へ戻れ、城へ！', '稲葉山まで退け！'], push: ['美濃の地ぞ、追い返せ！', '尾張のうつけの兵ぞ、恐れるな！', '美濃の衆、押し出せ！'] },
  azai: { waver: ['近江の者、退くな！', '小谷の殿に顔向けできぬ！', '姉川を渡って退け！'], push: ['浅井の意地を見せよ！', '裏切り者の織田を討て！', '近江の衆、押し込め！'] },
  asakura: { waver: ['越前へ戻るぞ！', '一乗谷まで持たぬ……！', '国へ帰らせてくれ……！'], push: ['越前の衆、かかれ！', '朝倉の名にかけて！', '三つ盛木瓜の旗に続け！'] },
  namu: { waver: ['南無阿弥陀仏……！', '退けば地獄ぞ、退くな！'], push: ['進めば極楽、退けば地獄！', '南無阿弥陀仏！'] },
  mori: { waver: ['安芸の者、崩れるな！', '船へ戻れ、船へ！'], push: ['毛利の旗の下に集え！', '毛利の衆、肩を並べて押せ！'] },
  uesugi: { waver: ['毘の旗を守れ！', '越後へ引け！'], push: ['毘沙門天の加護ぞ！', '越後の衆、かかれ！', '懸かり乱れ龍の旗ぞ！'] },
  miyoshi: { waver: ['阿波へ戻れ！', '畿内を捨てるか……！'], push: ['三好の衆、押し返せ！', '都は渡さぬ！'] },
  akechi: { waver: ['惟任の衆、退くな！', '坂本へ引け！'], push: ['寺へ押し込め！', '桔梗の旗に続け！', '天下はもう我らの物ぞ！'] },
};
const VOICE = {
  waverA: ['持たぬ……！', '押されておるぞ！', '下がれ、下がれ！', '足が止まらぬ……！', 'だめじゃ、押し返せぬ！', '列が崩れる！'],
  waverB: ['崩れるぞ！', 'だめじゃ、逃げろ！', '持ちこたえられぬ！', '退け、退けい！', '命あっての物種じゃ！', '槍を捨てて逃げろ！'],
  allyFall: ['皆やられる……！', '横の者がばたばた倒れていく！', 'だめじゃ、押し潰される……！', '誰か、誰か来てくれ！', 'ここはもう持たぬぞ！'],
  fear: ['も、もう持ちませぬ……', '数が違いすぎる……', 'このままでは皆、討たれまする……', '嫌じゃ、死にとうない……', '国の母に、なんと言えば……', '手が震えて槍が持てぬ……'],
  fearMore: ['ま、また一人……', '{boss}、我らだけでは……', '次は、わしか……', '数が減っていく……'],
  subDie: ['{boss}、お先に…', '不覚…！', 'む、無念…', '母上……'],
  shaky: ['お、おう……', '……は、はい', 'う、承知……', 'は、ははっ……'],
  rout: ['敵は総崩れじゃ！', '敵が背を見せた！　追え！', '敵が崩れた！　今ぞ、押せ！', '敵が槍を捨てた！'],
  regroup: ['敵が下がった！　備えが戻る前に押せ！', '敵が退いて列を組み直す。休ませるな！', '敵が息を継いでおる。今のうちに寄せよ！', '敵の列が乱れておる。組み直す前に突け！'],
  gunLine: ['鉄砲衆が並んで構えた！　物陰へ、味方の陰へ！', '鉄砲の列が火蓋を切るぞ！　身を低く！', '筒先が揃うた！　撃たれる前に伏せよ！', '火縄の煙が上がる……一斉に来るぞ！'],
  gunOne: ['敵の鉄砲が構えた！　伏せよ！', '火縄の匂いじゃ……撃って来るぞ！', '鉄砲が狙っておる！　伏せよ！'],
  gunAtMe: ['鉄砲じゃ！　狙われておるぞ', '鉄砲がこちらを狙っておる！', '筒先がこっちを向いた！', '狙い撃ちじゃ、足を止めるな！'],
  reload: ['玉込めの隙じゃ！　詰めよ！', '玉込めの隙じゃ！　一気に寄せよ！', '次の玉まで間がある、走れ！', '撃ち終えたぞ！　今のうちに寄せよ！'],
  encircle2: ['囲まれた！　退き口が塞がる、一点を破って抜けよ！', '四方から敵じゃ！　一所を破って抜けよ！', '後ろにも敵じゃ！　固まって一方を破れ！', '取り籠められた！　薄い所を突き抜けよ！'],
  encircle1: ['左右へ回られた！　退き口を空けよ！', '横へ回られるぞ！　囲まれる前に動け！', '敵が脇へ回るぞ！　退き口を見ておけ！', '脇へ回る敵がおる！　背を取られるな！'],
  arrow: ['矢が来る！', '矢じゃ、顔を上げるな！', '矢の雨じゃ！', '笠を傾けよ、矢じゃ！'],
  cavStop: ['騎馬を槍衾で止めたぞ！', '馬が止まった！　槍で突き落とせ！', '馬が棹立ちじゃ！　引きずり下ろせ！', '槍の穂先に馬がひるんだ！'],
  cavStopFence: ['騎馬が柵に当たって止まった！　今じゃ、突け！', '馬が柵で足を止めた！　突き伏せよ！', '柵の前で馬が詰まった！　隙間から突け！'],
  cavCome: ['騎馬が来るぞ！', '騎馬じゃ！　槍を揃えよ！', '馬蹄の音じゃ……騎馬が来る！'],
  leader: ['組頭を倒した！　敵が乱れたぞ！', '敵の頭を討った！　敵が浮き足立つ！', '頭を失うて、敵がうろたえておる！', '敵の組頭が倒れた！　押し込め！'],
  focusDone: ['討ち取り申した！', '首尾よく仕留め申した！', 'あやつを討ち取った！'],
  praise: ['ようやった！', '見事じゃ！', 'よい働きじゃ！', '天晴れじゃ！', 'その槍、見事なり！', 'それでこそ男じゃ！'],
  praiseLord: ['お見事にござる！', '殿、さすがの御働き！', '殿に続け！　押せ押せ！', '敵が崩れまするぞ！', '天晴れ、殿！'],
  retreatMe: ['下がれ！　死ぬぞ！', '一人で出るな、下がれ！', '死に急ぐな、下がれ！', '深入りじゃ、戻れ！'],
  flag: ['旗を守れ！　旗を立てよ！', '旗を倒すな！　立てい！', '旗が傾いた！　誰ぞ支えよ！', '旗を拾え！　皆の目印ぞ！'],
  // 開戦（はじめて槍を合わせた時）。低い身分は組頭が、高い身分は組の者が言う
  openLow: ['槍を揃えよ！　かかれ！', '腰を落とせ、ひるむな！', '突け、突け！　一人で出るな！', '肩を並べよ、ここが死に場所ぞ！'],
  openHigh: ['{boss}に続け！', '{boss}に遅れるな！', 'かかれ、かかれい！', '一番槍は我らの組ぞ！'],
  openLord: ['殿の御前ぞ、かかれ！', '織田の旗を前へ！', '者ども、殿に遅れるな！', '木瓜の旗に続け！'],
  // 押す（敵がひるんだ時）
  push: ['押せ、押せ！', '敵は崩れかけておる！', 'もう一押しじゃ！', '今ぞ、槍を入れよ！', '足を止めるな、押し込め！'],
  // 武将を討った時（味方の喜び）
  bushoKilled: ['敵の大将が倒れたぞ！', '名のある武者を討ったり！', '旗が倒れた！　敵が崩れる！', '大将首じゃ！　皆に知らせよ！'],
  // 味方の武将が倒れた時
  allyBushoFall: ['味方の侍大将が討たれた……！', 'お味方の旗が倒れたぞ！', '大将が……持ちこたえよ！', '馬印が倒れた！　踏みとどまれ！'],
  // 勝ち（主の任務が済み戦が終わる時）
  winLow: ['生きておるか。勝ち戦ぞ！', 'ようやった。皆、よう生き残った', '勝った……勝ったぞ！', '槍を立てよ。勝鬨じゃ！'],
  winHigh: ['{boss}、勝ち戦にござる！', '敵は退き申した、{boss}！', 'ご無事で何より。勝ち戦じゃ！', '{boss}の采配のおかげにござる！'],
  // 退く（味方の隊が崩れた時・負け戦）
  withdraw: ['退き口を守れ、背を見せるな！', '固まって退け！　散れば討たれる！', '殿を残して下がれ！', '無駄死にするな、引け！', '負傷の者を担げ、置いて行くな！'],
};
// 兵の声の話し手：どちらの家の兵か分かるように（10/10 kaito「敵の兵『助けろ！』」では誰の声か分からない）
const SPEAKER_HOUSE = { nobukatsu: '信勝方', oda: '織田', imagawa: '今川', rokkaku: '六角', saito: '斎藤', mori: '毛利', azai: '浅井', asakura: '朝倉', uesugi: '上杉',
  honganji: '本願寺', ikko: '一向衆', tokugawa: '徳川', takeda: '武田', akazonae: '武田', akechi: '明智', miyoshi: '三好', kitabatake: '北畠', matsunaga: '松永', saika: '雑賀', bessho: '別所', enryakuji: '延暦寺', araki: '荒木',
  toyotomi: '豊臣', otani: '大谷', ishida: '石田', ukita: '宇喜多', shimazu: '島津' };
function speakerName(rt, u) {
  const g = u && u.group, mine = u && rt.player && u.team === rt.player.u.team;
  if (g && /小姓/.test(g.name || '')) return mine ? '味方の小姓' : '敵の小姓';
  // 戦の定義が家の名を替える（豊臣編の『織田』の家を『豊臣』に、柴田方を『柴田』に。def.speakerHouse）
  const house = g && (rt.def?.speakerHouse?.[g.faction] || SPEAKER_HOUSE[g.faction]);
  const lf = rt.G?.lordFaction || 'oda';
  if (mine) return house && house !== (rt.def?.speakerHouse?.[lf] || SPEAKER_HOUSE[lf]) ? `味方の${house}の兵` : '味方の兵';
  return house && house !== '織田' ? `${house}の兵` : '敵の兵';
}
const SOLDIER_LINES = {
  advance: ['前へ進め！', '旗に続け！'], enemy: ['敵じゃ！', '敵が来たぞ！'],
  retreat: ['退け！', '下がれ、退け！'], lordFall: ['殿が討たれた！', '殿が倒れたぞ！'],
  spear: ['槍を構えよ！', '穂先をそろえよ！'], fire: ['放て！', '今ぞ、放て！'],
  help: ['助けろ！', '手を貸してくれ！'], flee: ['逃げろ！', 'ここから逃げろ！'],
  push: ['押せ！', '押せ、押せ！'], gate: ['門を破れ！', '門を打ち破れ！'],
  headquarters: ['本陣へ！', '本陣へ進め！'],
};
// 近くに使った言葉を避けて一つ選ぶ（鍵ごとに、束の半分まで覚える）。{boss} は呼び名に替える
addStock(VOICE);   // 根3：型の声の束も決まり文句に数える
function voice(rt, key, extra = null, boss = '') {
  const base = battleVoiceLines(rt, key, 'ally') ?? VOICE[key] ?? [];
  const L = extra && extra.length ? base.concat(extra) : base;
  if (!L.length) return '';
  const R = rt.voiceRecent || (rt.voiceRecent = {});
  const used = R[key] || (R[key] = []);
  const free = L.filter((x) => !used.includes(x));
  const w = (free.length ? free : L)[Math.floor(Math.random() * (free.length || L.length))];
  used.push(w); while (used.length > Math.max(1, Math.floor(L.length / 2))) used.shift();
  return w.replace('{boss}', boss);
}
// 敵の家の口ぐせ（場面 k：'waver'・'push'）
function foeTongue(rt, k) { const custom = battleVoiceLines(rt, k); if (custom !== null) return custom; const m = rt.def && rt.def.sides && rt.def.sides.b && rt.def.sides.b.mon; return (FOE_TONGUE[m] && FOE_TONGUE[m][k]) || null; }
const ORDER_KEYS = ['order', 'facing', 'formation', 'focus', 'seekRange', 'aggro', 'speed', 'onArrive'];
function snapOf(g) {
  const s = {};
  for (const k of ORDER_KEYS) s[k] = g[k];
  s.anchor = { x: g.anchor.x, z: g.anchor.z };
  s.dest = g.dest ? { x: g.dest.x, z: g.dest.z } : null;
  return s;
}
function applySnap(g, s) {
  for (const k of ORDER_KEYS) g[k] = s[k];
  g.anchor = { x: s.anchor.x, z: s.anchor.z };
  g.dest = s.dest ? { x: s.dest.x, z: s.dest.z } : null;
}
const V1KK = typeof location === 'undefined' || !/[?&]v1kk=0(&|$)/.test(location.search);
const K3412 = typeof location === 'undefined' || !/[?&]k3412=0(&|$)/.test(location.search);
const K3412B = K3412 && (typeof location === 'undefined' || !/[?&]k3412b=0(&|$)/.test(location.search));   // sendRunner の注
const RELAYED = new Set(['follow', 'hold', 'attack', 'retreat', 'focus', 'move', 'yari', 'face', 'gather']);

// 線分 (a→b) と柵の線分 seg が交わるか（湧く所をずらす時、柵や塀の向こうへ出さない）
function segX(ax, az, bx, bz, [cx, cz, dx, dz]) {
  const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  return d1 * d2 < 0 && d3 * d4 < 0;
}
// 囲まれる前の知らせ（units.js の playerMobSoon）。味方の向きに印を出し、同じ文は八秒に一度まで。
const MOB_AKA = !/[?&]k1756r=0(&|$)/.test(globalThis.location?.search || '');
function mobSoonTick(rt) {
  const a = rt.army;
  if (rt.over || !rt.player.u.alive || !(a.playerMobSoon >= a.time - 0.3) || (rt.mobSoonT ?? -99) + 8 > rt.t) return;
  rt.mobSoonT = rt.t;
  const u = rt.player.u;
  let best = 60 * 60, ang = null;
  for (const o of a.units) {
    if (o === u || !o.alive || o.team !== u.team || o.isStruct || o.noTarget || o.fleeing || o.type === 'dummy') continue;
    const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d2 = dx * dx + dz * dz;
    if (d2 < best) { best = d2; ang = Math.atan2(dx, dz); }
  }
  if (ang != null && !MOB_AKA) rt.hud.damageFrom(ang - rt.player.yaw);   // 12/31 K1756-60：縁の赤は「打たれた・危ない向き」の印なのに、ここだけ味方の向きを赤くしていた（囲まれそうの知らせは左右の縁の墨が出す。?k1756r=0 で前）
  // 11/8 critic60 刀根坂（五1「案内の字は出さない」）：字は def.mobSoonWords の戦だけ。ほかは縁の赤で味方の向きを示す
  if (rt.def.mobSoonWords) rt.bark(ang != null ? '囲まれるぞ。味方の方へ退け' : '囲まれるぞ。来た道へ退け', true);
}

const VICTORY_TASKS = {
  inou: '名塚砦で味方と向き直り、柴田勢を押し返す',
  okehazama: '義元の討ち取り後、組と帰る',
  moribe: '墨俣への道で両将の殿を討ち破る',
  sunomata: '三度の寄せから柵を守り抜く',
  shitaragahara: '柵を守り、追い討ちを終える',
  anegawa: '浅井の寄せを退ける',
};

// 開戦の詰め（kaito 11/3・11/6 K204「始まりで10秒動かないとバグと思われる」）：持ち場で構えて待つ味方の備（stay・hold）が
//   開戦から一歩も動かないので、本人から 60m 内の備だけ、持ち場ごと 2.5m 前へ詰めさせる（陣形は崩さない・一度だけ）。
//   動かない作り：本陣（大将のいる備）・円陣・鉄砲（柵の後ろ）・据えた備（fixed）・def.noOpenStep の戦
// 何もしなくても物語は進む（kaito 11/3 夜 K203）：本人が三十秒より長く何も押していない間は、味方の備（本人の組と本陣を除く）を
//   強く・崩れにくくして、討つ・木戸を破る等の段の仕事を味方が果たせるようにする（木ノ芽：立つだけの本人の前で先手が討ち負け、木戸に誰も届かず止まった 11/14）。
//   本人が何か押せばすぐ元に戻す。一秒に一度だけ見る。def.noIdleAid の戦は切る
// 12/19 kaito2 毎時（K203→K780 kaito 12/06「何もしなくても段が進む、は不可」）：手を離した間の味方の援けも既定で切る（自動の歩み K203_LEAD と同じ扱い）。?k203aid で前の通り
const K203_AID = typeof location !== 'undefined' && /[?&]k203aid\b/.test(location.search);
function idleAid(rt, dt) {
  if (!K203_AID) return;
  if ((rt._idleAidT = (rt._idleAidT || 0) - dt) > 0) return;
  rt._idleAidT = 1;
  const P = rt.player, me = P?.u;
  if (!me || !rt.army?.groups) return;
  const on = !rt.def.noIdleAid && !rt.def.town && !rt.def.dojo && !rt.over && (P.idleIn || 0) > 30;
  for (const g of rt.army.groups) {
    if (g.team !== me.team || g.civ) continue;
    if (on && !g._idleAid) {
      if (g.isPlayerSquad || g.units.some((u) => u.isTaisho)) continue;
      g._idleAid = { dmg: g.dmgMult, def: g.defMult, noRout: g.noRout };
      g.dmgMult = (g.dmgMult ?? 1) * 2.5; g.defMult = (g.defMult || 1) * 2.5; g.noRout = true;
    } else if (!on && g._idleAid) {
      const o = g._idleAid; g._idleAid = null;
      g.dmgMult = o.dmg; g.defMult = o.def; g.noRout = o.noRout;
    }
  }
}

function openStep(rt) {
  rt._openStep = true;
  const me = rt.player?.u;
  if (!me || rt.def.noOpenStep || rt.def.town || rt.def.dojo || !rt.army?.groups) return;
  for (const g of rt.army.groups) {
    // 11/18 長篠城の持ち主：塀に付いて守る組（wallGuard）は塀の内一m に据えてあり、二・五m 前へ出すと持ち場が塀の外になって皆が塀に押し付けられ重なった
    if (g.team !== me.team || g.isPlayerSquad || g.civ || g.isGun || g.wallGuard || g.routed || g.formation === 'ring' || !(g.stay || g.order === 'hold') || !g.anchor) continue;
    if (g.units.some((u) => u.isPlayer || (u.isTaisho && !g.fixed))) continue;   // 据えた槍衾（fixed）は大将入りでも半歩詰める（三方ヶ原の平手・佐久間。11/14）
    if (Math.hypot(g.anchor.x - me.pos.x, g.anchor.z - me.pos.z) > (g.fixed ? 120 : 60)) continue;
    const f = g.forward(), st = g.fixed ? 1.5 : 2.5;
    g.anchor = { x: g.anchor.x + f.x * st, z: g.anchor.z + f.z * st };
  }
}

// K288 の行き先の札の字から「〇m」を外す包み。戦の組み立て（constructor）の中で作ると、包みが組み立ての場（this＝戦）を抱え、
//   戦の定義（読み込んだまま残る物）を通して閉じた戦が丸ごと記憶に残っていた（11/17 記憶の測り）。外で作る
function noMetres(f) {
  const w = function (...a) { const r = f.apply(this, a); return typeof r === 'string' ? r.replace(/まで\s*(?:あと|約)?\s*\d+\s*m(?![A-Za-z])/g, 'へ').replace(/[、。・]?\s*(?:あと|約)?\s*\d+\s*m(?![A-Za-z])/g, '').replace(/へへ/g, 'へ').trim() : r; };
  return w;
}
// 12/05 F03：読み込みの札の裏で済ませる時を進めない一歩（Battle.warmStep）
const K1212FW = typeof location === 'undefined' || !/[?&]k1212fw=0\b/.test(location.search);   // 12/12 クラウドし：warmStep で始めの布陣の備も立て切る
const K1212W4 = typeof location === 'undefined' || !/[?&]k1212w4=0\b/.test(location.search);   // 12/12 クラウドさ：warmStep で四コマ目までの初めの組みも済ませる
const F03_WARM = !(typeof location !== 'undefined' && /[?&]f03warm=0/.test(location.search));
const F03_IDLE_INPUT = { dx: 0, dy: 0, wheel: 0, leftPressed: false, rightPressed: false, axis: null, lockPressed: false, quickCmd: null, runHeld: false, left: false, right: false, k: new Set(), e: new Set(), key() { return false; }, pressed() { return false; } };
const K1284 = typeof location === 'undefined' || !/[?&]k1284=0/.test(location.search);
const OKURE_OFF = /[?&]okure=0(&|$)/.test(globalThis.location?.search || '');
const K0101AS_OFF = typeof location !== 'undefined' && /[?&]k0101as=0(&|$)/.test(location.search);   // 軽い戦の討つ段の助太刀の数え（onKill）
const K1226HS_OFF = /[?&]k1226hs=0(&|$)/.test(globalThis.location?.search || "");   // 12/26 クラウド 杭瀬川の持ち主：?k1226hs=0 で長押し中の首を保たない（前）
const K1225RS = typeof location !== 'undefined' && /[?&]k1225rs=1\b/.test(location.search);   // K435：ずらして出す所から持ち場までの道に建物・塀が無い事も見る（旗の陰・既定は切）
const K1224GS = !(typeof location !== 'undefined' && /[?&]k1224gs=0\b/.test(location.search));   // 12/24 見える所に湧かせないずらしを、組を出し切るまで効かせる（guardSpawn）
// K1756-58：印を出す目標（'main' は文の字で・他は id で）
const K1231PICK = { k06_sekigahara: /藤下で宇喜多|島左近|松尾山|笹尾山を登り|首実検/, k17_shuumaku: /^u(2|3|6|7|10)$/, k05_ueda: /^s(1|3|4|5|7)$/ };

const HIT_TRI = !/[?&]k1889m=0(&|$)/.test(globalThis.location?.search || '');
const K0101FB = !/[?&]k0101fb=0(&|$)/.test(globalThis.location?.search || '');   // 01/01 初陣の打ちかかる数の絞りを、初陣の印が立った所で掛ける（下の firstBattle の setter）
export class Battle extends BattleShape {
  // 12/16 クラウドせ：はじめての戦の印。稲生は始まりの札を読む間だけ伏せる（_fbIntro。前は戦ごとに defineProperty で getter に掛け替え、戦の物が辞書の形へ落ちた）
  get firstBattle() { const v = this._fb; return this._fbIntro ? v && !globalThis.window?.__game?.hud?.introWaiting : v; }
  // 01/01 iMac JPjoy 六十二本目：初陣の「本人へ同時に打ちかかる数」の絞り（下の constructor・maxAttackers 二＝player_pressure.js で三人まで）は、昔の一戦目の桶狭間の名で掛けてある。
  //   今の一戦目は稲生（main.js startBattle が戦を作った後に b.firstBattle を立てる）なので、本当の初陣の稲生には絞りが掛からず四人が同時に打っていた。
  //   印が立った所（皆が通るこの一か所）で同じ絞りを掛ける。印を下ろす時・桶狭間の前からの絞りは触らない（?k0101fb=0 で前）
  set firstBattle(v) { this._fb = v; if (v && K0101FB && this.army && this.army.maxAttackers != null) { this.army.maxAttackers = Math.min(this.army.maxAttackers, 2); this.army.combatStage = 0; } }
  constructor(game, index, def, opts = null) {
    super();   // 12/16 クラウドわ：持ち物を先に揃えた形（obj_shape.js・?k1216as=0 で前）
    this.cleanupTasks = new Set();
    this.owner = battleOwner();   // 12/11 改修02：戦の持ち物の持ち主（resource_owner.js）。cleanupTasks は script の子が預かり、dispose で逆順に返す
    this.game = fastProps(game);   // 12/16 クラウドわ：__game も戦の始めに速い形へ（?k1216df=0 で前）
    this.G = game.G;
    this.index = index;
    // 戦の年（具足の時代分け。named_kacchu.js の家康の前立）
    //   豊臣・徳川編の戦は年が数（1590 など）か def.year にある（人物の札の身分もこの年で書く。battle_welcome.js）
    globalThis.__battleTitle = [BATTLES[index]?.name || '', BATTLES[index]?.year || ''];   // 布陣図の左上の札（12/07）
    globalThis.__battleYear = +(/（(\d{4})）/.exec(BATTLES[index]?.year || '')?.[1] || 0) || +(String(def.year || BATTLES[index]?.year || '').match(/\d{4}/)?.[0] || 0) || undefined;
    // 戦の定義の def.bushou（武将の名簿の名）を、名のある武将（def.famous）へ一度だけ足す（bushou_roster.js）
    this.def = fastProps(withBushou(def));   // 12/16 クラウドわ：定めを速い形に（?k1216df=0 で前）
    // K288（kaito 11/7「距離45m を書かない」）：戦ごとの行き先の札の字（travelGuideLabel など）からも「〇m」を外す。一度だけ包む（MB係四 11/13）
    for (const k of ['travelGuideLabel', 'waitTravelLabel', 'guardTravelLabel', 'distanceText']) {
      const f = this.def[k];
      if (typeof f !== 'function' || f.noMetres) continue;
      const w = noMetres(f);
      w.noMetres = true; this.def[k] = w;
    }
    // 行き先は頭上の金の▼一つだけ（旗と上向きの矢印のピン・輪を重ねない。kaito 五3「矢印は使わない」・11/5 共通の係）。
    //   これまで戦ごとに goalSignOnly を立てていたのを全戦の既定に。町・道場・教えの戦と、自分の印の型（missionStyle・地面のピン）を持つ戦は除く
    if (this.def.goalSignOnly === undefined && !this.def.town && !this.def.dojo && !this.def.teach && !this.def.missionStyle && !this.def.goalSignGroundPin) this.def.goalSignOnly = true;
    // 豊臣編の天正十三年（1585）より前の戦（山崎・賤ヶ岳・小牧）の羽柴の旗は五三桐（五七桐は関白の後）
    //   def.flagEra：戦ごとの旗の替え（三木は羽柴の手だけの戦なので織田の木瓜を五三桐に。11/6 共通の係・鳥取の頼み）
    //   織田家編の戦（金ヶ崎〜本能寺）の秀吉も同じ。前は鍵が t の戦だけで、刀根坂・小谷・手取川・信貴山・天王寺の秀吉に五七桐が立った（K365 11/18）
    //   12/04 kaito（長篠）：本能寺（1582）より前の秀吉は織田家の部将。羽柴の旗も織田の木瓜に（三木・鳥取のように織田を五三桐に替える戦はそれに揃える）
    //   12/30 K1986（史実の集め・docs/specs/shijitsu/eiraku_1230.md）：信長の永楽銭の旗は、絵に出るのが長篠（1575）の屏風（江戸の写し）からで、
    //   1569 年までの戦に使った確かな記録が見つからない。1570 年より前の戦は永楽銭を織田木瓜に（稲生の 11/5 の決めと同じ）。?eiraku1230=0 で前
    { const fy = Number(String(def.year || BATTLES[index]?.year || '').match(/\d{4}/)?.[0] || 9999), fe = def.flagEra || {};
      setFlagEra({ ...(fy < 1582 ? { toyotomi: fe.oda || 'oda' } : fy < 1585 ? { toyotomi: 'kiri53' } : {}), ...(EIRAKU1230 && fy < 1570 ? { eiraku: 'oda' } : {}), ...fe }, BATTLES[index]?.id || def.id || def.key); }   // 二つ目＝戦の id（01/02 文句の束5：丸で代えた旗をその家の紋へ・textures.js MARU_KAE）
    this.hud = game.hud;
    this.camera = game.camera;
    // 11/21 クラウド36：カメラは戦をまたいで同じ物を使う。fov は毎コマ決め直すが zoom は決め直さないので、前の戦の寄せ（比叡山の鶴の画など）が途中で終わると次の戦に残る。始めに 1 へ戻す
    if (this.camera && this.camera.zoom !== 1) { this.camera.zoom = 1; this.camera.updateProjectionMatrix(); }
    this.warVoices = createWarVoices(this);
    this.warSpeech = createWarSpeech(this);
    this.scene = new THREE.Scene();
    this._spWalk = { nodes: [], next: [], materials: null, materialIndex: 0 };
    cgtBind(this.scene, def.spawn);   // 買った素材の形の舞台と面の予算（cgt.js）。予算は持ち場に近い物から
    const Q = QUALITY[S.quality] || QUALITY.high;
    // 12/23 K285・K1233（kaito 11/13「全ての戦において・本物の兵しか映したらいけない」・12/20「近づくと兵が消えるのとか治ってないし」）：noFake を書いていない戦（関ヶ原編の関ヶ原ほか）は、
    //   本物に替わらない軽い兵（大将の守りの輪・旗本の備・隊の後ろの控え・遠くの軍勢）が 60m の輪で消えていた（描かずの数え kieru_walk.mjs：関ヶ原 束 357 人）。全戦の既定を noFake に（書いた false は守る・オンラインは別）。?k1223nf=0 で前
    if (def.world && def.world.noFake === undefined && !def.world.flatOnlineOk && !def.flatOnlineOk && !(typeof location !== 'undefined' && /[?&]k1223nf=0\b/.test(location.search))) def.world.noFakeAuto = true;   // 書いた noFake とは分ける（depth_real.js の本物の立て替えはしない＝重さを増やさない。world_army_scene.js noFakeAuto）
    const wdef = { ...def.world, stepBuild: !!(opts && opts.split), battleKey: def.key, battleId: BATTLES[index]?.id || def.id, survives: def.survives, trees: Math.round((def.world.trees ?? 520) * Q.trees), tufts: Math.round((def.world.tufts ?? 5000) * Q.tufts) };
    // 12/26 クラウド 樫井の持ち主：戦の頭に書いた def.playerGunGap（樫井4・今福1.5・根来1.2＝本人が弾を受けた直後の次の弾はかすり）を、読む側の army_ranged（world.def＝def.world）が見ず効いていなかった。world へも渡す（?k1226gg=0 で前）
    if (def.playerGunGap && wdef.playerGunGap == null && !/[?&]k1226gg=0\b/.test(globalThis.location?.search || '')) wdef.playerGunGap = def.playerGunGap;
    { const kk = kokuOfDef(def, this, wdef.battleId); if (kk) wdef.koku = kk; }   // 12/27 束11：札の刻（明け方ほか）を世界へ渡す（koku_1227.js・?try=1 の陰）
    weatherPlanWorld(BATTLES[index]?.id, wdef);   // 史実の霧・前夜の雨（weather_plan.js）
    { let d = def.date; try { if (typeof d === 'function') d = d(this); } catch (e) { d = null; }   // K1895：戦の日付の月 → 舞う物と桜（k1895_kisetsu.js）
      kisetsuWorld(typeof d === 'string' && /月/.test(d) ? d : BATTLES[index]?.year, wdef, def.kisetsuTown); }
    kisetsuJimen(BATTLES[index], wdef);   // 文句表の束10：札の月から地面の草の割合・草の株の色・玉石を決める（kisetsu_1227.js・?try=1 か ?mk1227j=1 の陰・K1895 の雪と冬の印の後で読む）
    // 12/22 K1234 kaito（12/20「兵がごちゃごちゃ・兵数が多い戦は密度を半分に」）：両軍あわせて一万を超える戦は、本物の兵の隊の並びを開き濃さを半分に
    //   （units_group.js layout の k1234。横 1.2 倍・段 1.67 倍＝面積二倍で列が見える。隊の正面の幅は少しだけ広げ、隊と隊の間を残す）。openOrder の戦（関ヶ原・杭瀬川）は既に開いているので触らない。?k1234=0 で前
    if (!/[?&]k1234=0\b/.test(globalThis.location?.search || '') && !wdef.openOrder) {
      let tot = 0;
      try { const F = typeof def.force === 'function' ? def.force({ flags: {}, t: 0, def }) : def.force; if (F) tot = (F.a0 ?? F.a ?? 0) + (F.b0 ?? F.b ?? 0); } catch (e) { tot = 0; }
      if (!(tot > 0)) { const s = ARMY_STRENGTH[def.key]; if (s) tot = s[0] + s[1]; }
      if (tot > 10000) wdef.k1234 = { sp: 1.2, sd: 1.67 };
    }
    const BP = {}, bt0 = performance.now(); let bt = bt0; const blap = (k) => { const n = performance.now(); BP[k] = Math.round(n - bt); bt = n; };   // 組み立ての内訳（実機の測り）
    if (window.__loadTimes) window.__loadTimes.buildParts = BP;
    this.world = new World(this.scene, wdef); blap('world');
    // K626（App Store 星1「合戦準備から固まった」）：描く支度（opts.split）では、World の後の組み立て（軍・本人・戦の setup の前まで）を
    //   function* にして段ごとに一コマ返す（finishBuild(true) が回す）。ほかの呼び手は今までどおりこの場で一度に組む
    const buildMid = function* () {
    if (this.world._buildSteps) { const ws = this.world._buildSteps; this.world._buildSteps = null; yield; yield* ws; if (this.earlyBuild && (def.timeslip || BATTLES[index]?.id === 't04_negoro')) yield* ckSteps(); }   // K626：World の部品も一コマずつ
    this.world.onWet = (w) => { UNIT_WET.value = w; };
    UNIT_WET.value = 0;
    this.applyQuality();
    this.stats = { commands: 0, kills: 0, taken: 0, blocks: 0, parries: 0, thirds: 0, dist: 0, guarded: 0 };
    this.D = DIFFICULTY[this.G.difficulty] || DIFFICULTY.normal;
    this.titlesAtStart = [...(this.G.titles || [])];
    this.frustum = new THREE.Frustum();
    this.projView = new THREE.Matrix4();
    this.army = new Army(this.scene, this.world, {
      def: this.def,   // 12/28 K1749：戦ごとの印（kieruKeep）を軍が読む
      nanban: nanbanAfter(def, BATTLES[index]),
      // 戦の年（名のある武将の具足を年代で替える。units.js の eraKacchu）
      year: Number(String(def.year || BATTLES[index]?.year || '').match(/\d{4}/)?.[0] || 0),
      nobunaga: !!this.G.lord,
      onSignal: (g, kind, at) => {
        // 忍んで進む時は旗だけ。町・稽古では戦の合図を鳴らさない。
        if (this.def.armySignals === false || this.def.town || this.def.dojo || this.over) return false;
        if (this.flags.quiet || g.hidden || g.hideFlags) return;
        const key = `${g.team}:${kind}`;
        const calls = this.signalCalls || (this.signalCalls = Object.create(null));
        if ((calls[key] ?? -99) + 3 > this.t) return;
        calls[key] = this.t;
        // 隊の合図は音の約束をそろえる（kaito 11/1）：法螺貝＝進め・陣太鼓＝退け・鉦＝集まれ（止まれ・槍衾も鉦）。
        let snd = kind === 'susume' ? 'hora' : kind === 'hike' ? (this.def.nobiki ? 'nobiki' : 'nobiki_taiko') : kind === 'tomare' || kind === 'atsumare' ? 'atsume' : kind;
        if (snd !== kind) {
          const k2 = `${g.team}:${snd}`;
          // 長い合図は二十秒に一度まで。間に合わない時は別の音へ替えず、鳴らさない（音の約束を崩さない）。
          if ((calls[k2] ?? -99) + 20 > this.t) return; calls[k2] = this.t;
        }
        this.army.playFar(`sig_${snd}`, at, 0.9);
        if (snd === 'hora' && (g.order === 'attack' || g.assault) && g.isPlayerSquad && (this.cueAt?.squadBark ?? -99) + 40 < this.t) {
          (this.cueAt || (this.cueAt = {})).squadBark = this.t;
          this.after(0.9, () => { if (!this.over) this.bark('法螺貝が鳴る！　懸かれ！'); });
        }
        // 合図は音と隊旗で伝える。繰り返す字幕で下知を埋めない。
      },
      onKill: (v, k) => this.onKill(v, k),
      now: () => this.t,
      beforeMelee: (u, target) => beforeMelee(this, u, target),
      // 足音と同じ方向の印を出す。知らせの間引きは初撃の猶予と分ける。
      onRearApproach: (u, target) => {
        this.def.onRearApproach?.(this, u, target);
        this.warnRear(u, target);
      },
      // 戦固有の接近の知らせが初回だけでも、打ち込みの予告は毎回出す。
      onRearStrike: (u, target) => Battle.prototype.warnRear.call(this, u, target, true),
      onWindup: (u, target) => {
        this.army.rearWindup(u, target, true);
        this.warnRear(u, target);
      },
      onMeritHit: (v, k, kind, amount) => meritHit(this, v, k, kind, amount),
      onHorseStop: (v) => meritHorseStop(this, v),
      canDuel: () => !this.over && !this.choice && !this.def.dojo && !this.def.duel,
      onDuelStart: (foe) => {
        foe.announced = true; foe.annT = this.t;
        nameCry(this, foe);
        this.uninteract('nanori');
        const duel = this.army.duel;
        this.after(1.2, () => { if (!this.over && this.army.duel === duel) { this.warVoices.call('nanori', this.player.u.pos); cryCaption(this, this.player.u.pos, nameLine(this, this.player.u)); } });
        // 見出しは「一騎打ち」の一語だけ。説明の字は添えず、戦ごとの見出しの絞り（bannerAllowed）も通す（五1）
        if (!this.duelBannerShown && (!this.def.bannerAllowed || this.def.bannerAllowed(this, '一騎打ち'))) {
          this.duelBannerShown = true;
          this.hud.banner('一騎打ち');
        }
        this.hud.cineFlash(2.4);
      },
      onDuelEnd: (foe, won, reason) => {
        if (!won) { if (reason && !this.over) this.bark(reason); return; }
        this.banner('敵将が倒れた');
        this.hud.cineFlash(2.2);
        if (!S.reduceMotion) this.player.cine = { x: foe.pos.x, z: foe.pos.z, t: 1.4 };
      },
      onFlank: (g, src) => this.onFlank(g, src),
      onFlankHit: (g) => this.onFlankHit(g),
      onRout: (g) => this.onRout(g),
      onFlee: (u) => this.onFlee(u),
      onShirizoku: (u, k) => shirizokuTell(this, u, k),
      onPlayerLanded: (t) => { if (HIT_TRI && !this.def.inouReactSigns) t.inouHitUntil = this.t + 0.9;   /* K1889 陸の手応え：当てた相手の頭上の▼を少しの間大きく（稲生は自分の決めのまま）。?k1889m=0 で前 */ this.hud.hitMarker(); if (!S.reduceMotion) this.game.hitstop = Math.max(this.game.hitstop || 0, 0.055); },
      onWaver: (g) => {
        // 頭（侍大将・組頭）が生きて退く下知も無い組は背を向けない。その組に「逃げろ」と叫ばせない（11/6 共通の係・背を向ける）
        const L = g.leader;
        if (L && L.alive && !L.fleeing && !L.woundOut && g.order !== 'retreat' && g.order !== 'flee') return;
        generalSituation(this, g.team === this.player.u.team ? 'breaking' : 'pushing', g.anchor);
        const extraB = g.team === 0 ? null : (foeTongue(this, 'waver') || []).concat([pickLine(this, 'breaking', 'enemy', monOf(this))].filter(Boolean));
        const line = g.team === 0 ? voice(this, 'waverA') : voice(this, 'waverB', extraB);
        this.bark(`${g.team === 0 ? '味方' : '敵'}の足軽「${line}」`, g.team === 0);
        if (g.team !== 0 && (this.pushSayT ?? -99) + 20 < this.t && this.distTo(g.center()) < 50) { this.pushSayT = this.t; this.after(1.8, () => { if (!this.over) this.bark(`味方「${voice(this, 'push')}」`); }); }
        const u = g.units.find((x) => x.alive);
        if (u) this.army.play('cry', u.pos, 0.9);
      },
      rescueDamage: (u, a) => rescueDamage(this, u, a),
      playerDamage: (a, s) => { const kind = this.player.u.hitKind, horse = this.player.u.hitHorse && this.player.mounted; const taken = this.player.takeDamage(a, s); const d = horse ? taken : rescueDamage(this, this.player.u, taken); this.stats.taken += d; if (d > 0 && !horse) {
        const hit = this.player.lastHit;
        if (hit) hit.amount = d;
        const key = kind === 'gun' ? 'gunTaken' : kind === 'arrow' ? 'arrowTaken' : s?.mounted || s?.type === 'cavalry' ? 'horseTaken' : (s?.wpnKind || s?.lookWeapon) === 'sword' ? 'swordTaken' : 'spearTaken';
        this.stats[key] = (this.stats[key] || 0) + d; const pos = this.player.u.pos; this.hud.damageNotice(this.player.u.hitIncoming ? Math.atan2(-this.player.u.hitIncoming.x, -this.player.u.hitIncoming.z) - this.player.yaw : s?.pos ? Math.atan2(s.pos.x - pos.x, s.pos.z - pos.z) - this.player.yaw : 0, s, kind); } return d; },
      volumeAt: (p) => this.volumeAt(p),
      panAt: (p) => this.panAt(p),
      onBlocked: () => { this.hud.hitMarker(true); this.stats.guarded++; this.hud.flash('防がれた', 'dim'); this.hint('blocked'); },
      onLeaderKilled: (g, k) => { if (g.team !== 0 && k && (k.isPlayer || k.isSub)) { this.bark(voice(this, 'leader')); } },
      // 矢の知らせは初めの三度は4秒おき、あとは15秒おき（同じ声が続きすぎないように）
      onArrowAtPlayer: () => { if (this.t < 10) return; const n = this.arrowWarnN || 0; if ((this.arrowWarnT || -99) + (n < 3 ? 4 : 15) < this.t) { this.arrowWarnT = this.t; this.arrowWarnN = n + 1; this.bark(voice(this, 'arrow'), true); } },
      // 矢の雨の下にいる時：空の黒い群れと地面の影を知らせる（8 秒に一度）
      // 画面の上の端に「矢の雨」の印を落ちるまで出し、落ちる一秒前に一瞬だけ空を見上げる
      onArrowRain: (V, under) => {
        if (!under || this.t < 5 || this.over || this.ended) return;
        // 独立した四枚目の札は作らず、共通の三枠に入れる。
        if ((this.rainWarnT ?? -99) + 8 > this.t) return;
        this.rainWarnT = this.t;
        this.hud.notices.push('矢が来る！ 輪の外へ', 110, Math.max(0.5, V.T - V.t + 0.6), 'warn',
          () => !this.over && !this.ended && this.player.u.alive && V.t < V.T + 0.6 &&
            Math.hypot(this.player.u.pos.x - V.x, this.player.u.pos.z - V.z) < V.r + 2);
        if (!S.reduceMotion) this.after(Math.max(0, V.T - 1.2), () => {
          const p = this.player;
          if (!p || p.aimK || this.over || !p.u.alive) return;
          const before = p.pitch, raised = Math.min(0.3, before + 0.16);
          p.pitch = raised;
          if (S.shake) p.fovKick = Math.min(p.fovKick || 0, -2);
          // 一瞬だけ見上げて元へ。本人が目線を動かした時は、その操作を保つ。
          this.after(0.65, () => { if (Math.abs(p.pitch - raised) < 0.01) p.pitch = before; });
        });
      },
      // 名のある部下が深手を負うと、隣の者が名を呼ぶ（乱戦の中で誰が危ないか、声で分かる）
      onSubWounded: (u) => { if ((this.subWoundT ?? -99) + 10 < this.t || u.name) { this.subWoundT = this.t; this.bark(`${u.name || '部下'}が傷を負った`, true); } if (u.name && (this.woundCallT ?? -99) + 12 < this.t) { this.woundCallT = this.t; this.say('足軽', `${u.name}！　傷は浅いぞ、気を確かに！`, 1.6); } },
      onSquadFlanked: () => { if ((this.flankWarnT || -99) + 8 < this.t) { this.flankWarnT = this.t; this.bark('組が横から突かれている！　向きを変えよ', true); } },
      onRegroupReady: (g) => { if (this.distTo(g.anchor) < 40) this.bark('恐れは鎮まった。減った人数で備えを守れ！'); },
      onRallyUnable: (g) => { if (this.distTo(g.anchor) < 40) this.bark('人数が足りぬ。旗を守って退け！'); },
      onRegroup: (g) => { if (this.distTo(g.center()) < 60) this.bark(this.def.holdLine ? (typeof this.def.holdLine === 'string' ? this.def.holdLine : '敵が退いても持ち場を離れるな！　備えを保て！') : voice(this, 'regroup')); },
      // 騎馬が止まった知らせは、一度言ったら 25 秒は黙る（寄せが続くと同じ声が並ぶので）
      onCavalryStopped: (u, by) => { this.stats.cavStops = (this.stats.cavStops || 0) + 1; if ((this.cavStopT ?? -99) + 25 > this.t) return; this.cavStopT = this.t; this.bark(voice(this, by && by.isStruct ? 'cavStopFence' : 'cavStop')); },
      onGunAtPlayer: () => { this.aimedT = Math.max(this.aimedT || 0, 2.5); if ((this.gunWarnT ?? -99) + 8 < this.t) { this.gunWarnT = this.t; this.bark(voice(this, 'gunAtMe'), true); this.hint('gun'); } },
      // 敵の鉄砲組が「構え」た：火蓋を切る音が列に揃い、射線にいれば縁が赤く。撃ち終わりの弾込めの間は詰める好機
      onFoeVolleyCall: (g, L, wait) => {
        const u = this.player.u;
        if (!u.alive || this.over) return;
        const fx = Math.sin(L.heading), fz = Math.cos(L.heading), dx = u.pos.x - L.pos.x, dz = u.pos.z - L.pos.z, d = Math.hypot(dx, dz) || 1;
        const inLine = (dx * fx + dz * fz) / d > 0.55;
        const gun = g.units.filter((x) => x.alive && x.type === 'gun');
        for (let i = 0; i < Math.min(5, gun.length); i++) { const o = gun[Math.floor(Math.random() * gun.length)]; this.after(0.15 + i * 0.12 + Math.random() * 0.1, () => this.army.play('hizara', o.pos, 0.9)); }
        if (!inLine && d > 35 || d > 70) return;
        for (const o of gun) o.shotWarnUntil = this.army.time + wait + 0.5;
        this.aimedT = Math.max(this.aimedT || 0, wait + 0.3);
        // 放つ前の張り詰めた間：曲が引き、火蓋を切る音だけが揃う
        if (d < 70) hush(wait + 0.6);
        if ((this.volleyWarnT ?? -99) + 14 < this.t) { this.volleyWarnT = this.t; this.bark(voice(this, gun.length >= 12 ? 'gunLine' : 'gunOne'), true); }
        if (d < 50 && (this.reloadCallT ?? -99) + 25 < this.t) {
          this.reloadCallT = this.t;
          this.after(wait + 1.6, () => { if (g.count > 2 && this.player.u.alive && !this.over && this.distTo(g.center()) < 55) this.bark(voice(this, 'reload')); });
        }
      },
      onGunMisfire: () => { if (!this.misfireNoted) { this.misfireNoted = true; this.bark('敵の鉄砲、火縄が湿って撃てぬらしい'); } },
      // 敵の鉄砲組が一斉に放った後の、弾込めの間（近い時だけ。詰めて槍を入れる好機）
      onFoeReload: (g) => { const c = g.center(), P = this.player.u; if (this.t > 30 && P.alive && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 70) this.after(1.2, () => this.bark('敵の鉄砲は弾込めの間じゃ！　今のうちに詰めよ！')); },
      // 味方の武将が危なくなって隊の後ろへ下がる時の一声（同じ武将は 20 秒に一度）
      onGeneralBack: (u) => { if (Math.hypot(u.pos.x - this.player.u.pos.x, u.pos.z - this.player.u.pos.z) < 40) { this.genBackN = (this.genBackN || 0) + 1; this.say(u.name.replace(/^.* /, ''), ['手傷じゃ。者ども、ここを支えよ！', 'ちと退く。旗本、続け！', '息を入れてすぐ戻る。列を崩すな！'][(this.genBackN - 1) % 3], 2.5); } },
      onFocusDone: (g) => { this.unmark('focus'); this.bark(`足軽たち「${voice(this, 'focusDone')}」`); g.order = 'follow'; },
      onStructHit: (s) => this.def.onStructHit && this.def.onStructHit(this, s),
      onStructDestroyed: (s) => {
        if (!s.openGentle && (/門|木戸/.test(s.name || '') || s.gate !== undefined)) {
          const at = s.pos || (s.seg ? { x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 } : null);
          battleEvent(this, EVENT_GATE_BREAK, at, null, s.team, true);
        }
        if (this.def.onStructDestroyed) this.def.onStructDestroyed(this, s);
      },
    });
    // 11/17 K364：町・陣中・道場（戦の外）では隊を崩れさせない（組の者が陣中で崩れて槍と笠を捨て、道の脇に落ちたまま残った）
    if (def.town || def.dojo) { this.army.noRout = true; this.army.noLitter = true; }
    if (this.extraBodies) this.army.extraBodies = this.extraBodies;
    this.army.ieSides = def.sides || null;   // 12/29 T7 K1687：旗の表に無い家の兵の紋（units.js）
    //   12/31 K1687-b：武田編・上杉編（d・u の鍵）は織田家の出ない編。家を書かない隊の旗を織田にしない（units.js K1687B・織田が出る側は sides の mon が 'oda' なので替わらない）
    if (/^[du]\d\d_/.test(def.key || '')) this.army.ieDefOda = false;
    // 豊臣編・徳川編の戦（t01_・k01_ の鍵）には織田の家はいない（11/3 kaito AV5・AQ4）。家の決まらない隊はその側の家に（units.js addGroup）
    if (/^[tk]\d\d[a-z]?_/.test(def.key || '')) {   // t03b_・t04a_・t04b_ も（K197 11/13：長久手二・千石堀・太田で織田の旗が出ていた）
      const S = def.sides || {}, fa = S.a?.faction || S.a?.mon || (/^k/.test(def.key) ? 'tokugawa' : 'toyotomi');
      const fb = S.b?.faction || S.b?.mon || (fa === 'tokugawa' ? 'toyotomi' : 'tokugawa');
      //   def.keepOda：本物の織田家の側（関ヶ原の前の織田秀信方など。['b']）は木瓜を桐・永楽銭に替えない（11/6 共通の係・河田の頼み）
      //   sides の mon が 'oda' の側（岐阜城の織田秀信方）も同じに扱う
      const keep = def.keepOda || [];
      const keepA = keep.includes('a') || S.a?.mon === 'oda', keepB = keep.includes('b') || S.b?.mon === 'oda';
      this.army.noOda = [fa === 'oda' && !keepA ? 'toyotomi' : fa, fb === 'oda' && !keepB ? 'toyotomi' : fb];
      this.world.noOda = this.army.noOda;
    }
    // 布陣の表（fujin_table.js）の家の旗を備ごとに（まず織田の戦の六つ。fujin_read.js・K292）
    ninmuBattle(scenarioKey(), BATTLES[index]?.id || def.id);   // K669 任務の字（見せる時だけ）
    this.army.fujinLook = fujinLook(def.id, GENERALS) || fujinLook(def.key, GENERALS) || fujinLook(BATTLES[index]?.id, GENERALS);
    // 12/27 文句表の束5：将の名の無い味方の組は上官（戦の並びの boss）の旗に（fujin_read.js bossLook・?try=1 の陰・?mk1227e=0 で前）
    if (this.army.fujinLook && !this.G?.lord) this.army.fujinLook.boss = bossLook(GENERALS, BATTLES[index]?.boss);
    // 表のある戦は 備を厚い四角の塊に・無名の足軽・鉄砲はみな家の幟に（備が8〜20人と小さく、二人に一人では塊ごとに幟が数本しか立たない）（K292 司令塔「図鑑の塊」。天王寺・関ヶ原・設楽原と同じ。戦が決めた値は残す）
    if (this.army.fujinLook && !this.army.fujinLook.generalsOnly && this.world.def) { this.world.def.blockForm ??= true; this.world.def.noboriBand ??= 1; }
    // 戦の側の音：どの音かを覚えてから鳴らす（遠くまで届く音の大きさと、届くまでの遅れを決めるため）
    // 近くの一斉射撃・騎馬の駆け抜けは、足もとが震えるように画面も小さく揺れる
    const play0 = this.army.play.bind(this.army);
    this.battleSound = createBattleSound(this);
    this.soundFronts = createSoundFronts(this);
    this.army.play = (name, pos, vol = 1) => {
      // 余韻の間は近くの戦の音を止め、遠くの音だけ小さく残す。
      if (this.aftermath) {
        if (!pos || this.distTo(pos) < 45) return;
        vol *= 0.15;
      }
      // K749 16-2：近くの隊が槍衾に構える時は、組頭の「槍を構えよ！」から（柄と石突の音は audio.js の yariBrace が続ける）
      if (name === 'yariBrace' && pos && this.distTo(pos) < 30 && this.soundFronts?.on) this.warSpeech?.bark?.('槍を構えよ！');
      if (name === 'dieVoice') { if (pos && this.distTo(pos) < 30) this.warSpeech?.die?.(pos, vol); return; }   // K635③：倒れる者の声（割合は army_combat）
      // K635③ 声の束：傷の声・掛け声は録音から。鳴らせない時（声の束が無い戦・間を空けている時）は息で
      if (name === 'hurtVoice' || name === 'kiaiVoice') { if (!pos || this.distTo(pos) > 25) return; if (name === 'hurtVoice' ? this.warSpeech?.hurt?.(pos) : this.warSpeech?.kiai?.(pos)) return; name = name === 'hurtVoice' ? 'hurtGasp' : 'soldierBreath'; }
      const sound = this.battleSound.route(name, pos, vol);
      if (!sound) return;
      name = sound.name; pos = sound.pos; vol = sound.vol;
      // 隊の音へまとめた後も、箕作の鬨は札と同じ合成音へ渡す。
      const rallyCry = this.def.syntheticRallyCries && (name === 'toki' || name === 'eiei' ||
        (this.def.keepCompanyVoices && sound.grouped));
      if (!rallyCry) {
        // 日本語の鬨が鳴った時は、同じ声の合成を重ねない。
        if (!sound.grouped && this.warSpeech.crowd(name, pos, vol)) return;
        if (this.warVoices.play(name, pos, vol)) return;
      }
      if (!pos) return play0(name, pos, vol);
      if (name === 'gun' || name === 'volley' || name === 'string') this.soldierCall('fire', pos);
      this.sndName = name;
      try { play0(name, pos, vol); } finally { this.sndName = null; }
      if (name === 'volley') battleEvent(this, EVENT_VOLLEY, pos);
      // 三発以上が短い間に重なった音も、実際の一斉射撃として拾う。
      if (name === 'gun' && this.army.sndBunch && this.army.sndBunch.gun && this.army.sndBunch.gun.n === 3) battleEvent(this, EVENT_VOLLEY, pos);
      const q = SHAKE_SOUND[name];
      if (q && this.player && this.camera) {
        const c = this.camera.position, d = Math.hypot(pos.x - c.x, pos.z - c.z);
        if (d < q[1]) this.player.addShake(q[0] * (1 - d / q[1]) * Math.min(1.5, vol));
        // すぐそばの鉄砲は耳が遠くなる
        const dz = DEAF_SOUND[name];
        if (dz && d < dz) deafen((1 - d / dz) * 0.8);
      }
    };
    this.army.shadows = Q.shadows;
    this.army.shadowDist = Q.shadowDist;
    this.army.blobShadows = !Q.shadows;
    this.army.maxAttackers = this.D.attackers;
    // 設楽原を最初に選んだ人にも、桶狭間と同じ傷の軽減と構えの案内を使う。
    // 通しで戦歴がある時は、設楽原本来の強さを保つ。信長での出陣も同じ判定。
    const firstShitaragahara = BATTLES[index]?.id === 'shitaragahara' && !this.G.history?.some(Boolean);
    this.firstBattle = !def.dojo && !def.mapCastle && (BATTLES[index]?.id === 'okehazama' || firstShitaragahara);
    this.army.combatStage = this.firstBattle ? 0 : Math.min(1, 0.35 + Math.max(0, index - 1) * 0.09);
    // 足軽の手ほどきと、戦闘の強さは別に扱う。
    this.firstFights = this.D === DIFFICULTY.normal && index <= 1 && !this.G.lord && !def.dojo && !def.mapCastle && (this.G.rank || 0) === 0;
    if (this.firstBattle) this.army.maxAttackers = Math.min(this.army.maxAttackers, 2);
    this.army.mobCapMax = this.firstBattle ? 3 : 4;
    this.tracker = new MeritTracker(def.trackerIndex ?? index);
    this.objectives = [];
    this.markers = [];
    this.interacts = [];
    this.timers = [];
    this.squad = [];
    this.squadGroups = [];
    this.rings = [];
    this.hostGroup = null;
    this.t = 0;
    this.phase = '';
    this.pt = 0;
    this.over = false;
    this.flags = {};
    this.warnT = {};
    this.hintQ = [];      // 後に回したヒント
    this.holdLeft = 0;    // 手ほどきの間に、敵の寄せを遅らせてよい残りの秒
    blap('army');
    yield;
    if (this.earlyBuild) yield* k1345PrewarmSteps();
    this.player = new Player(this, marchSpawn(def)); blap('player');
    yield;
    this.world.spawnAt = this.player.u?.pos || def.spawn;   // 敵の後詰めを本人の見える所へ寄せる目当て（world_army.js foeHostPlace）
    // 描く直前（行列を新しくした後）に、遠い軽い兵の部品をまとめる（Army.batchDraw）
    // 12/09 F21（k06 の一番長いコマ 47ms）：左下の顔を撮る描き（hud_jk.js capturePortrait。写すのは本人の層だけ）でも兵のまとめ・旗・馬を作り直していた。顔の描きの間は飛ばす（?f21face=0 で前の通り）
    { const ob = this.scene.onBeforeRender; this.scene.onBeforeRender = (r, sc, cam, rt) => { ob.call(sc, r, sc, cam, rt); if (globalThis.__f21face) return; this.world.flameBatch(); if (this.army) this.army.batchDraw(cam); flagBatchDraw(r, sc, this.army?.groups, this.camera); hinstBefore(r, sc, cam, this.army?.playerUnit?.horse, this.camera); if (cam === this.camera) f12HorseAhead(this.army, cam); }; }
    { const oa = this.scene.onAfterRender; this.scene.onAfterRender = (r, sc, cam) => { if (globalThis.__f21face) { oa.call(sc, r, sc, cam); return; } hinstAfter(); if (this.army) this.army.restoreBatchRoots(); oa.call(sc, r, sc, cam); }; }
    // 馬上で始まるときは、乗り方を一度だけ教える
    if (this.player.mounted) this.after(4, () => { if (this.player.mounted) this.hint('ride'); });   // 町では始めに馬を降りるので、降りていれば出さない
    this.army.playerUnit = this.player.u;
    this.army.playerRankFn = () => (this.G.lord ? 9 : this.G.rank || 0);   // 出世するほど敵に狙われやすい（kaito 11/3 AW 9）
    lethalSetup(this);   // 命懸けの戦場（lethal.js・docs/lethal_howto.md）
    missileSetup(this);   // 弓・鉄砲の「どこから飛んでくるか分からない怖さ」（missile.js・docs/missile_spec_1109.md）
    // 血は設定の「血の見せ方」に従って出す（kaito 10/23 稲生 10「倒した時に血しぶきが出ない」）
    this.army.hideBlood = false;
    this.hud.reset();
    this.hud.rt = this; // 戦の支度中の直接の台詞も、同じ表示の決まりで扱う。
    this.ready = false;
    // 戦ごとの環境音：川・夜・嵐と、下知に限って合図を鳴らす戦の決まり。
    // K1360：札の間の前倒し（main.js earlyStart）で組む時は、札と会話の曲・声を止めず、『出陣』で札を開ける時に鳴らし始める
    const sound = () => {
    silence();
    // silence は戦の曲も止める。出陣の時（main.js startBattle）に鳴らし始めた戦の曲をここで掛け直す（消えたままだと戦の中は曲が無かった。11/2）
    setEveHush(false); setCalmSound(false);
    if (!def.town) { setWarStage(0); setWarTune(def.key || def.id || def.name, def.key || def.id || BATTLES[index]?.id); playMusic(def.dojo ? 'dojo' : (typeof def.quietOpen === 'function' ? def.quietOpen(this.G) : def.quietOpen) ? null : 'prebattle'); }   // quietOpen：戦の前の章から始まる戦は、法螺と陣太鼓を章が終わるまで鳴らさない（章の側が鳴らす）
    this.soundScene();
    };
    if (game.earlyHush) this.earlySound = () => { sound(); try { setEveHush(calmPhase(this) || !!this.flags.beforeWar || !!this.flags.hush); } catch (e) { /* 音が無くても */ } }; else sound();
    // 建物・陣幕・置き物の当たり：この戦で置く物だけにして、人と馬を押し戻す（units.js collide）
    SOLIDS.length = 0;
    globalThis.__K665 = { walls: [], gates: [], done: 0, owner: this };   // K665：この戦の塀と門を集める（gate_fill.js が組み終えた時と、後で門が建った時に門の脇の隙間を埋める）
    nakaReset();   // 天守・櫓・御殿の中（naka.js）
    this.castleSeat = null;   // 城主の居場所（castle_plan.js の plan.lordSeat。taisho.js が総大将をこの中へ）
    this.army.solids = SOLIDS;
    flReset();   // 床の層（floors.js）：この戦で城の部品が置いた分だけ使う。置かなければ decks は空のまま＝今までと同じ速さ
    resetLadders();
    this._issuingOrders = true;
    enemyFlagKinds.clear(); allyFlagKinds.clear();
    if (def.sides?.b?.mon) enemyFlagKinds.add(def.sides.b.mon);
    if (def.sides?.a?.mon) allyFlagKinds.add(def.sides.a.mon);
    blap('misc');
    // K112（小谷の11秒の固まり）：戦の支度（main.js startBattle）は、ここで一度コマを返してから残り（戦ごとの setup 以降）を組む
    //   （opts.split）。押した札の「閉じる」などが組み立ての間ずっと効かなかった。ほかの呼び手は今までどおり一度に組む
    // 戦の setup は、段に分けたい戦は function* にして間に yield を置ける（K112）。一度に組む時はその場で回し切り、
    //   分けて組む時（finishBuild(true)）は段ごとに一コマ返す。ふつうの setup（関数）は今までどおり
    let setupSteps = null;
    const setupHead = (stepped = false) => {
      try {
        kiriOff();   // 12/28：前の戦の城の霧を切る（城のある戦は設営の中で点け直す・far_sight.js）
        const r = def.setup(this);
        if (r && typeof r.next === 'function') { setupSteps = r; return; }
      } catch (e) { this._issuingOrders = false; throw e; }
      setupTail(stepped);
    };
    const setupDrain = () => { try { for (let st = setupSteps.next(); !st.done; st = setupSteps.next()); } catch (e) { this._issuingOrders = false; throw e; } setupTail(); };
    const setupTail = (stepped = false) => {
      try {
        // 城攻めの部品（def.siegeKit・siege_kit.js）。組めなくても戦は始める
        try { this.siegeKit = siegeKitFromDef(this, def); } catch (e) { console.error(e); this.siegeKit = null; }
        try { placeHonTenshu(this); } catch (e) { console.error(e); }
        try { castleView(this); } catch (e) { console.error(e); }   // 12/28 F85 ?f85mieru=1（既定切・K1713）：的の城までの見通しを霧とカメラの下限に（hon_tenshu.js）   // 12/28 F85 ?f85shiro=1（既定切）：本丸に天守の無い城へ天守（hon_tenshu.js）
      } finally { this._issuingOrders = false; }
      try { makuAke(this); } catch (e) { console.error(e); }   // 12/29 T7 K1714：本陣の幕を的の城の側へ開ける（t7_maku.js・?t7maku=0 で前）
      // K411・K445（12/23 mi-d）：前夜の静けさ（eveHush）は毎コマの音の見回りで立つので、組み立ての直後から最初の見回りまでの一秒に
      //   本能寺の前夜でも陣太鼓が一打鳴った（honnoji_flow_shot の記録 t=1 zenya taiko）。組み終えた所で同じ決まりで先に立てる。?k411t0=0 で前
      if (!/[?&]k411t0=0\b/.test(typeof location !== 'undefined' ? location.search : '')) try { setEveHush(calmPhase(this) || !!this.flags.beforeWar || !!this.flags.hush); } catch (e) { /* 音が無くても */ }
      if (!stepped) { this.drainSetupLater(); try { fillGateGaps(this); } catch (e) { console.error(e); } }   // 戦の定義が後回しにした飾りの組み（setupLater）。描く支度で分ける時は finishBuild が setupLaterStep を一つずつ。K665 組み終えたら門の脇の隙間を袖塀で埋める
    };
    this._setupStepper = () => setupSteps;
    this._setupHead = setupHead; this._setupDrain = setupDrain; this._setupTail = setupTail;
    // K626：組み立ての残り（setup の後）も function*。描く支度は段ごとに一コマ返す（finishBuild(true)）
    const buildRest = function* (stepped = false) {
    if (!stepped) { setupHead(); if (setupSteps) setupDrain(); }
    blap('setup');
    try { autoFarSight(this); } catch (e) { console.error(e); }   // 12/27 文句の束12：動かない高い形（櫓・天守・山上の塀）を霧の壁に沈めない（far_sight.js・?mk1227l=1 の時だけ）
    let pro = false; try { pro = prologueStart(this, BATTLES[this.index]?.id); } catch (e) { console.error(e); }   // 12/08 進軍の序（def.shingun）。動いた戦は古い進軍の列を足さない
    yield 1;
    if (!pro) try { if (def.marchIn) marchOpen(this); else marchAuto(this); } catch (e) { console.error(e); }   // K474：def.marchIn の戦は道の始めから味方の列と陣へ上がる
    yield 1;
    while (this._kLate > 0) yield;
    yield* reserveLaterSteps(this); blap('reserve');
    yield 1;
    if (!(typeof window !== 'undefined' && (window.__apx?.nof41busho || window.__apx?.f41busho === 0))) { try { this.namedWarm = yield* warmNamedLaterSteps(this, ((F21LATE || this.def.fujinWarm) || F41FJL) ? [...((F21LATE || this.def.fujinWarm) ? fujinLeaders(this) : []), ...(F41FJL ? wideLeaders(this).filter((s) => !(F21LATE || this.def.fujinWarm) || !fujinLeaders(this).some((q) => q.o.name === s.o.name)) : [])] : null); } catch (e) { console.error(e); } blap('namedWarm'); }   // 12/05 F41：段の途中で出る名のある将の形を支度で温める（?apx nof41busho で前）
    yield 1;
    try { this.noboriWarm = warmNobori(forestKinds(this)); } catch (e) { console.error(e); }
    yield 1;
    try { const T = fujinFor(this), ks = []; for (const r of T?.noLight ? [] : T?.rows || []) { const f = r.flag; if (!f) continue; const fam = ['takeda', 'akazonae', 'furin'].includes(f); ks.push(fam && r.cav ? (f === 'furin' ? 'furin_kiba' : 'takeda_kiba') : this.world?.def?.armyFlagKinds?.[f] || f); if (K1212YW && fam && !r.cav && !this.world?.def?.armyFlagKinds && !ks.includes('yose_takeda_red')) ks.push(...yoseFlagKinds('takeda')); } this.flagWarm = warmFlagTex(ks); } catch (e) { console.error(e); }   // 12/12 F53：布陣の表の軽い描きの旗の絵を支度で先に（既定入り・?f53pre=0 で前・textures.js warmFlagTex）   // 12/12 F21：幟の林の旗を支度で先に（?f21nobori=1 の時だけ）
    yield 1;
    try { this.retWarm = warmRetinueLooks(this); } catch (e) { console.error(e); } blap('retWarm');   // 12/09 F19：将の供回りの姿の形を支度で温める（lord_retinue.js・x_noretwarm で前）
    yield 1;
    try { preSpareHorses(this); } catch (e) { console.error(e); } blap('spareH');   // 12/09 F41：本陣の替え馬三頭を支度で作る（開戦4秒の山）
    yield 1;
    try { preSpareRunner(this); } catch (e) { console.error(e); } blap('spareRunner');   // 12/12 クラウドさ：使番の一騎目を支度で作り置く（denrei.js・?k1212dr=0 で前）
    yield 1;
    if (F20PREP()) { try { f20Prep(this); } catch (e) { console.error(e); } blap('f20prep'); }   // 12/12 F20（?f20prep=1・既定は切）：開戦すぐ近くに来る名のある将の細かい形を支度で作る   // 12/09 F41：本陣の替え馬三頭を支度で作る（開戦4秒の山）
    yield 1;
    if (typeof window !== 'undefined' && (window.__apx?.f41waveres || (this.def.waveWarm && !window.__apx?.k1212ww0))) { try { this.waveWarm = warmWaveLooks(this); } catch (e) { console.error(e); } blap('waveWarm'); }   // 12/05 F41：湧く兵の姿の形を支度で温める（?apx f41waveres）。12/12 クラウド k15持ち主：戦の定義の def.waveWarm の戦は常に（?apx k1212ww0 で前）   // 後から出る名のある武将を作り置く（army_reserve.js）
    yield 1;
    if (stepped) yield;
    this.buildCouriers(wdef);
    yield 1;
    this.taisho = taishoInit(this);   // 両軍の総大将（taisho.js）
    yield 1;
    avHostInit(this);   // 大軍の戦の本陣・先手の厚み（av_host.js・11/3 AV）
    yield 1;
    this.environmentSound = new BattleEnvironment(this);
    yield 1;
    // 戦が始まった後に出る敵は、見える所（カメラから 60m 内で画面の中）に湧かせない（guardSpawn）
    this.army.spawnGuard = (g, list) => this.guardSpawn(g, list);
    this.army.seatYield = (n) => seatYield(this, n);
    this.army.nearMe = (g, r) => { const p = this.player?.u?.pos, a = g.anchor; return !!p && !!a && Math.hypot(a.x - p.x, a.z - p.z) <= r; };   // 1/01 雲JP95 K0101NS：組の持ち場が本人からその m の内か（units.js spawnSteps の席の条が読む）
    // 12/26 K1226TW：units.js の出し終わりの置き直しが、置き直しの先が画の中かを聞く（開戦の前は false＝前のまま置き直す）
    this.army.spawnSeen = (x, z) => this.t > 0 && !this.hud.introWaiting && seenSpot(this, x, z, 1);
    // 隊を動かす大将の頭（ai.js）。戦の定義の下知の中で、寄せ・回り込み・入れ替わりを決める
    this.ai = new Commander(this); blap('ai');
    if (stepped) yield;
    // 侍大将（出世の道の四段目）で出たときは、鉄砲隊と騎馬隊も率いる。組の無い戦でも槍・弓の組をつける
    // 信長で遊ぶ戦が供の数を決めている時（def.lordHata：本能寺のわずかな供など）は足さない
    if (this.G.trialStep >= 3 && !def.dojo && !(this.G.lord && def.lordHata)) {
      const p = this.player.u.pos, h = this.player.u.heading || 0;
      const back = { x: p.x - Math.sin(h) * 6, z: p.z - Math.cos(h) * 6 };
      // ついてくる組は合わせて20人まで（kaito 10/2。10/1 は30人）。戦の定義の組は makeSquad で10人までに縮めてある
      this._samBudget = Infinity;   // ここからは自分の組の足し分（縮めない）
      if (!this.squad.length) this.makeSquad(back, h, [{ kind: 'spear', n: 6 }, { kind: 'bow', n: 4 }]);
      this.makeSquad(back, h, [{ kind: 'gun', n: 6, ranks: 2 }, { kind: 'cavalry', n: 4 }]);
    }
    try { k1886Kumi(this); } catch (e) { console.error(e); }   // K1886：組の無い戦・位に足りない組は、近くの今いる味方を付け替える（兵は足さない）
    // 供（ともの者）：問屋で雇った家来が、自分のすぐ後ろについて戦う（組とは別。稽古場・信長・地図の城攻めでは出さない）
    this.tomoUnits = [];
    if (!def.dojo && !def.mapCastle && !this.G.lord) this.makeTomo();
    if (!def.dojo && !def.mapCastle && !this.G.lord) this.makeHorseTomo();
    if (stepped) yield;
    realmBattle(this);
    if (stepped) yield;
    try { frontFill(this); } catch (e) { console.error(e); }   // 左右の奥の軽い乱戦（front_fill.js）
    yield 1;
    distantBattleInit(this);
    if (stepped) yield;
    campLifeInit(this);
    // K1360：yield 1＝軽い区切り（finishBuild の run：前倒しの時だけ、続けて 45ms を超えたらコマを返す）
    yield 1;
    // 12/17 11 UTC クラウドわ（重さ全戦共通・三木 miki 2.2秒）：見通しの抜きの最初の巡り（prepareCameraBlocks の中の camBlockHitNow が全場面を一度に回す）が
    //   中の作り（nakaPrepare）より先に走り、読み込みで組んだ堂・櫓の中だけ抜きの付かない描き方で支度に組まれ、開戦0.05〜0.2秒の巡りで抜きが付いて
    //   十六の材質を裏で組み直していた（2.2秒に切り替え）。中の作りを先に組み、最初の巡りで抜きを付けてから支度で組む（?k1217nko=0 で前）
    const NKO = !(typeof location !== 'undefined' && /[?&]k1217nko=0(&|$)/.test(location.search));
    if (NKO) for (const _ of nakaPrepareSteps(this)) yield 1;
    yield 1;
    yield* this.player.prepareCameraBlocksSteps();
    yield 1;
    addNatureSolids(this.world, SOLIDS, BATTLES[this.index]?.id);   // 12/18 kaito「岩とかすり抜けちゃう」：野の岩と木の幹も同じ当たりへ（戦ごとの岩の間引き・木払いの後。nature_solids.js・?k1218solid=0 で前）
    yield 1;
    this.army.prepareCollisionGrids();
    if (!NKO) nakaPrepare(this);
    if (stepped) yield;
    this.ready = true;
    k1842Init(this);   // K1842 能力カード（k1842_kiku.js・?k1842=0 で前）
    if (MK1228H) this.squadBehindAtStart();
    taishoPrepare(this);
    yield 1;
    jkPrepare(this);   // 左上の地図の地形の下絵を支度で描く（11/19 K374）
    // 櫓の上の守りも読み込みの間に置く（志賀で一コマ目に作り、150ms 止まっていた。11/1）
    if (this.perch && !this.perch.started) this.perch.tick(0);
    // 名のある武将の一回目の配置も読み込みの間に（三方ヶ原で一コマ目に作り、130ms 止まっていた。11/1）
    if (this.def.famous) { this.famousT = 1.5; this.placeFamous(); }
    // 12/12 クラウドし：本人の回りの兵の笠・兜の形を読み込みの間に先に作る（開戦 0.9〜3秒の hatWarmTick の山・army_combat.js hatWarmPre）
    try { const hw = this.army.hatWarmPre?.(); if (hw) for (let st = hw.next(); !st.done; st = hw.next()) if (stepped) yield; } catch (e) { console.error(e); }
    // 12/13 クラウドか：武将の中の段の軽い形（meshopt）も読み込みの間に作る（初めて着せるコマの 18〜22ms・k705_bushou.js k705MoptWarm）
    try { for (const st of k705MoptWarm()) if (stepped) yield; } catch (e) { console.error(e); }
    battleEventsStart(this);
    if (stepped) yield;
    this.tracker.subsInit = this.squad.length;
    // 幟をはためかせる
    this.noboriFlags = [];
    this.scene.traverse((o) => { if (o.userData && o.userData.flag) this.noboriFlags.push(o.userData.flag); });
    // 初めての戦なら、手ほどきを一つずつ出す（済んでいれば、歩き方のヒントだけ）
    if (!this.coachStart()) this.hint('move');
    preludeStart(this);
    // 開戦の瞬間：題の札が出ている間、斜め横の少し離れた所から、ゆっくり自分の背へ寄る（映画の頭の一場面）
    this.player.introT = 0;
    this.hud.progress(this);
    if (!TOFF) this.despairShot();
    // 雷鳴：落ちた遠さの分だけ遅れ、近い雷は裂ける音、遠い雷は低い唸りだけ
    this.world.onBolt = (d = 900) => { this.after(Math.min(8, d / 343), () => { if (d < 900) sfx('crack', 1.2 - d / 900); sfx('thunder', Math.min(1, 0.35 + 350 / d)); }); };
    if (this.squad.length) this.after(12, () => this.hint('squad'));
    // この身分で新しく使えるようになった号令を、戦の始めに一度だけ知らせる（号令の輪にも「新」）
    if (this.squad.length) {
      const nw = cmdTier(this) === 2 ? RADIAL.filter((it) => ['move', 'retreat', 'focus'].includes(it.id) && cmdAllowed(this, it.id)).map((it) => it.label) : [];
      if (nw.length) this.after(9, () => this.hud.toast(0, `新しく使える号令：${nw.join('・')}`));
    }
    this.after(40, () => this.hint('map'));
    };
    this._buildRest = (stepped = false) => buildRest.call(this, stepped);
    };
    this.earlyBuild = !!game.earlyHush; this._earlyG = game;   // K1360：前倒しの印は地形・草木を組む前に（区切りがそこから効く）
    const mid = buildMid.call(this);
    if (opts && opts.split) this._buildMid = mid;
    else { for (let st = mid.next(); !st.done; st = mid.next()); this.finishBuild(); }
  }
  // 組み立ての残り（opts.split の時に呼び手が一コマ後に呼ぶ）
  // stepped（main.js の描く支度）の時は、段に分けた setup を一コマずつ進めてから残りを組む（Promise を返す）
  finishBuild(stepped = false) {
    const drain = (it) => { for (let st = it.next(); !st.done; st = it.next()); };
    if (!stepped) {
      const m = this._buildMid; this._buildMid = null; if (m) drain(m);
      const f = this._buildRest; this._buildRest = null; if (f) drain(f(false));
      return null;
    }
    if (!this._buildMid && !this._buildRest) return null;
    // K626：一段ごとに支度の見張り（main.js）へ「進んだ」を知らせる（組み立ての段は円の割合が動かないので）
    const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))).then(() => { if (typeof window !== 'undefined') window.__ldBeat = (window.__ldBeat || 0) + 1; });
    // K626：段ごとの時間を残す（window.__loadTimes の midSteps・setupSteps・restSteps・ms。重い段を見つけて細かく割る）
    const LTs = typeof window !== 'undefined' ? window.__loadTimes : null;
    const run = async (it, key) => {
      const SS = LTs ? (LTs[key] = []) : null; let ts = performance.now();
      for (let st = it.next(); !st.done; st = it.next()) {
        if (this.earlyBuild ? performance.now() - ts < (st.value === 1 ? 45 : 25) : st.value === 1) continue;   // K1360：yield 1＝軽い区切り。札・会話の間の前倒しで、続けて 24ms（『出陣』を押した後は 60ms）を超えた時だけコマを返す（ほかは今までどおり素通り）
        if (SS) SS.push(Math.round(performance.now() - ts)); await frame(); if (this.earlyBuild && astcQStep()) await frame(); ts = performance.now();
      }
      if (SS) SS.push(Math.round(performance.now() - ts));
    };
    // K1360：札の間は、絵の圧縮の読み出し（astc_rt.js）も一コマ一枚ずつに分ける
    if (this.earlyBuild) astcQHold(true);
    return (async () => { try {
      const m = this._buildMid; this._buildMid = null;
      if (m) { await run(m, 'midSteps'); await frame(); }
      const f = this._buildRest; this._buildRest = null;
      if (!f) return;
      this._setupHead(true);
      const it = this._setupStepper();
      if (it) {
        try { await run(it, 'setupSteps'); } catch (e) { this._issuingOrders = false; throw e; }
        this._setupTail(true);
      }
      // 後回しの飾り（setupLater）も一つずつ組み、間に一コマ返す（11/18 K112・小谷）
      while (this._setupLater?.length) { await frame(); const r = this.setupLaterStep(true); if (r?.next) try { await run(r, 'laterSteps'); } catch (e) { console.error(e); } }   // K1360：区切れる形（K）は途中でもコマを返す
      try { fillGateGaps(this); } catch (e) { console.error(e); }   // K665 門の脇の隙間を袖塀で埋める
      await frame();
      await run(f(true), 'restSteps');
      while (this.earlyBuild && astcQStep()) await frame();
    } finally { if (this.earlyBuild) astcQHold(false); } })();
  }

  // 11/18 K112（小谷の setup 4.4秒の一続き）：戦の定義の setup が、兵や任務に関わらない飾りの組みを後回しにする。
  //   既定は setup の直後に全部組む（drainSetupLater）。描く支度が一つずつ組み、間にコマを返す時は setupLaterStep
  setupLater(fn) { (this._setupLater ||= []).push(fn); }
  setupLaterStep(step = false) { const f = this._setupLater?.shift(); if (!f) return false; try { const r = f(); if (r?.next) { if (step) return r; drainSteps(r); } } catch (e) { console.error(e); } return true; }
  drainSetupLater() { while (this.setupLaterStep()); }

  // 開戦の見せ場：題の札の間に、膝の高さから敵の大軍を望遠で数秒見せる（地平まで埋まる旗と兵が、ゆっくり動く）
  // 敵の一番大きな隊（か大軍どうしの押し合いの敵方）を見る。敵がはっきり多い戦は、組の者が数に息をのむ
  despairShot() {
    const P = this.player, u = P.u, def = this.def;
    // 朝霧の戦（world.mist）は、霧で敵が見えないので撮らない（見えない怖さの方を生かす）
    if (S.reduceMotion || def.dojo || def.noDespair || P.camShot || (this.G.lord && def.lordHata) || (def.world && def.world.mist)) return;
    let best = null, foe = 0, own = 0;
    for (const g of this.army.groups) {
      if (!g.count) continue;
      if (g.team === u.team) { own += g.count; continue; }
      const c = g.center(), d = Math.hypot(c.x - u.pos.x, c.z - u.pos.z);
      if (d > 420) continue;
      foe += g.count;
      if (!best || g.count > best.n) best = { x: c.x, z: c.z, n: g.count, d };
    }
    // 本物の敵がまだ遠い・いない大軍の戦（def.force がある）：向いている先の遠景の大軍を見る
    if ((!best || best.d > 300 || foe < 25 || (this.world.clashes || []).length) && def.force) {
      const h = u.heading || 0;
      best = { x: u.pos.x + Math.sin(h) * 150, z: u.pos.z + Math.cos(h) * 150, n: 200, d: 150 };
    }
    if (!best || best.d < 30 || foe + (best.n >= 200 ? 200 : 0) < 25) return;
    const F = def.force ? def.force(this) : null;
    const many = F ? F.b > F.a * 1.2 : foe > own * 1.3;
    const dx = (best.x - u.pos.x) / best.d, dz = (best.z - u.pos.z) / best.d, sx = dz, sz = -dx;
    // 味方の一番前の列より 6m 前へ出て、敵だけが画面を埋めるように（味方の背で塞がれない）
    let front = 8;
    for (const o of this.army.units) {
      if (!o.alive || o.team !== u.team || o.isStruct) continue;
      const ox = o.pos.x - u.pos.x, oz = o.pos.z - u.pos.z, a = ox * dx + oz * dz;
      if (a > front && a < best.d * 0.6 && Math.abs(ox * dz - oz * dx) < 25) front = a;
    }
    const k = Math.min(best.d * 0.6, front + 6);
    const from = { x: u.pos.x + dx * k + sx * 5, z: u.pos.z + dz * k + sz * 5 };
    const at = { x: best.x, z: best.z };
    if (!P.showShot(from, at, 2.6, { h: 0.75, lookH: 2.4, drift: 0.9, ang: Math.atan2(-sz, -sx), zoom: 32 })) return;
    P.introT = 6.4;   // 見せ場の後、いつもの開戦の引きへつなぐ
    this.hud.shotBars(2.6);   // 見せ場の間は画面の札を消し、上下に黒い帯（映画の一場面）
    this.flags.despair = true;
    if (this.prelude) this.prelude.look = 2;
    else {
      this.after(0.4, () => this.army.play('jindaiko', at, 1.3));
      this.after(1.6, () => this.army.play('tramp', at, 1.4));
      this.after(2.6, () => this.army.play('toki', at, 1.3));
    }
    if (many) {
      this.hud.peekArmy(12);
      const n = this.squad.filter((x) => x.alive).length;
      this.after(3.2, () => this.bark(n ? '組の者「……な、なんという数じゃ」' : '味方の足軽「……あれが皆、敵か」', true));
    }
  }

  // 囲み：自分の 45m 内の敵を 16 の向きに分け、敵のいない向きの一番広い開き（退き口）を測る
  // 退き口が 135 度を切れば「囲まれつつある」、70 度を切れば「囲まれた」。画面の縁に敵のいる向きを赤く（hud.js）
  checkEncircle() {
    const u = this.player.u, N = 16, sec = new Array(N).fill(0);
    let n = 0;
    this.army.forNear(u.pos.x, u.pos.z, 45, (o) => {
      if (!o.alive || o.team === u.team || o.isStruct || o.fleeing || o.type === 'dummy' || o.type === 'porter') return;
      const a = Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      sec[Math.min(N - 1, Math.floor((a + Math.PI) / (2 * Math.PI) * N))]++; n++;
    });
    let gap = 0, run = 0;
    const occ = sec.map((c) => c >= 2);
    if (!occ.some(Boolean)) gap = N;
    else for (let i = 0; i < 2 * N; i++) { if (!occ[i % N]) { run++; gap = Math.max(gap, run); } else run = 0; }
    const gapDeg = Math.min(N, gap) * 360 / N;
    const lv = n < 10 ? 0 : gapDeg <= 70 ? 2 : gapDeg <= 135 ? 1 : 0;
    const prev = this.encircle ? this.encircle.lv : 0;
    this.encircle = { sec, lv, n };
    if (lv > prev && (this.encSayT ?? -99) + 30 <= this.t) {
      this.encSayT = this.t;
      this.bark(voice(this, lv === 2 ? 'encircle2' : 'encircle1'), true);
      this.army.play('toki', { x: u.pos.x - Math.sin(this.player.yaw) * 30, z: u.pos.z - Math.cos(this.player.yaw) * 30 }, 1.1);
    }
  }

  // 組の減り方（0＝皆いる、1＝皆討たれた）。半分より減ると声が怯える
  squadFear() {
    const n0 = this.tracker.subsInit || 0;
    if (!n0) return 0;
    return 1 - this.squad.filter((x) => x.alive).length / n0;
  }

  // 倒れる寸前の一撃：時が一瞬止まり、耳が遠のき、闇が画面を覆って引く。鼓動が一つ大きく鳴る
  brink() {
    this.game.hitstop = Math.min(0.06, Math.max(this.game.hitstop || 0, 0.14));
    this.player.addShake(0.3);
    deafen(0.9);
    sfx('heart', 1.4);
    this.hud.brink();
    if ((this.brinkSayT ?? -99) + 25 < this.t) { this.brinkSayT = this.t; this.bark('あと一太刀で倒れる……！', true); }
  }

  applyQuality() {
    const Q = QUALITY[S.quality] || QUALITY.high;
    const sm = (window.__apx && window.__apx.sm) ? Math.min(Q.shadowMap, window.__apx.sm) : Q.shadowMap;
    this.world.sun.castShadow = Q.shadows;
    if (this.world.sun.shadow.mapSize.x !== sm) {
      this.world.sun.shadow.mapSize.set(sm, sm);
      if (this.world.sun.shadow.map) { this.world.sun.shadow.map.dispose(); this.world.sun.shadow.map = null; }
    }
    if (this.army) { this.army.shadows = Q.shadows; this.army.shadowDist = Q.shadowDist; }
  }

  // ---------------- 進行の道具 ----------------
  setPhase(p) {
    // 行軍の始まりは、法螺と陣太鼓で「出陣」を知らせ、周りの味方が一斉に槍を立てて応える
    if (p === 'march' && this.phase !== 'march' && this.ready) {
      sfx('sig_susume', 0.6);
      const P = this.player.u.pos;
      this.army.forNear(P.x, P.z, 25, (o) => { if (o.alive && o.team === 0 && !o.isPlayer) this.after(0.4 + Math.random() * 0.6, () => { if (o.alive && !o.atk) o.cheer = 0.8; }); });
      this.after(0.8, () => { if (!this.warSpeech.crowd('toki', this.player.u.pos, 0.6)) this.warVoices.play('toki', this.player.u.pos, 0.5); });
    }
    if (p === 'end' && this.phase !== 'end') memShedEnd(this);   // 12/03 締めの入り口で描いていない形を返す（mem_guard.js）
    this.phase = p; this.pt = 0;
  }
  after(sec, fn, local = false, duringPrelude = false) {
    const at = this._noticeAt;
    if (at) { const next = fn; fn = (...args) => { const old = this._noticeAt; this._noticeAt = at; try { return next(...args); } finally { this._noticeAt = old; } }; }
    const script = this._issuingOrders && !local;
    fn = shimeTag(this, fn);   // 締めの台詞の印（?k1231shime=1・shime_1231.js）
    this.timers.push({ t: sec, fn: script ? (rt) => runScriptOrders(rt, fn) : fn, duringPrelude });
  }
  // 同じ文の間引きは、知らせと台詞に共通の仕組みで行う。
  say(sp, text, dur = 4) {
    text = uesamaFix(text);   // 12/31 天正より前の戦の「上様」→「殿様」（mibun.js・?mibun=1 の時だけ）
    if (holdDeathLine(this, text, () => this.say(sp, text, dur))) return;
    if (deathOnce(this, text)) return;   // 一人の死に知らせは一つ（?death1227=1・battle_cries.js）   // K516 12/24：倒れる前に討死を言わない（?try=1）
    // 戦では字幕を出さない。名のある将の日本語の声が有る台詞だけ、声でその場に届く（字は足さない）
    // 字幕の無い戦でも、声は字幕の戦と同じ門を通す（討たれた将・逃げた将の声、嘆きの時の外れ、同じ声の二十秒の繰り返しを鳴らさない。11/6 共通の係）
    if (battleDialogueMuted(this)) {
      if (!sp || !text || this.over && !shimeOver(this, sp, text)) return;   // 締めの台詞だけは終わった後も通す（?k1231shime=1・shime_1231.js）
      if (f91SubShow(this, sp, cleanBattleSpeech(this, roughPeople(text)), text)) return;   // ?f91sub=1：名場面の声の無い台詞も字幕（f91_sub.js）
      const said = cleanBattleSpeech(this, roughPeople(text));
      if (!said || !battleSpeechAllowed(this, sp, said, undefined, true) || saidEnough(this, 'v:' + said) || stockSpent(this, said)) return;
      if (F12SHI && sp === '使番' && !shiGate(this, said)) return;   // K1725：使番の運び直しも同じ名の死は一度だけ（字幕の無い戦）
      noteHeard(this, 'v:' + said);
      this.warSpeech?.line(sp, said);
      showSub(this, sp, said, false, maeSub(this));   // K782 30章：大事な台詞だけ字幕（話者名・所属・台詞）。兵の力み・ざわめきは出さない
      return;
    }
    text = cleanBattleSpeech(this, roughPeople(text));
    if (!text || !battleSpeechAllowed(this, sp, text)) return;
    // 武将の台詞に操作の名・キーの名を入れない。言い添えは小さな手ほどきの札へ。
    if (sp && !this.def.dojo && !this.def.town && !this.tut) { const c = stripOps(text); text = c.text; if (c.how && S.hints && !this.over && this.teachOn()) this.hud.hint(c.how, null); }
    text = this.plainOps(text);
    if (relayNotice(this, sp, text, () => this.say('使番', text, dur))) return;
    if (relaySpeech(this, sp, text, dur)) return;
    const now = this.t || 0;
    // 同じ秒に何行も積まない（A008）：1.4 秒ずつ順に出す。6 秒以上待つ物は捨てる
    const slot = Math.max(now, this._sayGate || 0);
    if (slot - now > 6) return;
    if (this.def.noticeOnce) {
      const seen = this._noticeOnce || (this._noticeOnce = new Set());
      if (seen.has(text)) return;
      seen.add(text);
    }
    // 同じ知らせ・台詞は二十秒に一度まで（討死の知らせの三秒ごとの繰り返し・船頭の呼び声の十秒ごとの繰り返し。11/6 木津川口の頼み）
    if (saidEnough(this, text) || stockSpent(this, text)) return;   // 12/29 K1756-49：何度目かで間を延ばす
    if (F12SHI && sp === '使番' && !shiGate(this, text)) return;   // K1725：見出し・知らせを使番が運び直す時も、同じ名の死は一度だけ
    this._sayGate = slot + 1.4;
    noteHeard(this, text);
    if (slot - now < 0.05) { intelReport(this, sp, text); if (this.hud.say(sp, text, dur)) this.warVoices.command(sp, text); }
    else this.after(slot - now, () => { if (!this.over && battleSpeechAllowed(this, sp, text)) { intelReport(this, sp, text); if (this.hud.say(sp, text, dur)) this.warVoices.command(sp, text); } });
  }
  // 操作を教える戦か（尾張統一戦・稽古場・城下）。ほかの戦では、操作のやり方の札・言い添えを出さない（kaito 10/20）
  teachOn() { return !!(this.def.teach || this.def.dojo || this.def.town); }
  plainOps(t) { return this.teachOn() || typeof t !== 'string' ? t : noOps(t); }
  banner(t, s) {
    if (holdDeathLine(this, String(t ?? '') + String(s ?? ''), () => this.banner(t, s))) return;
    deathOnce(this, String(t ?? '') + String(s ?? ''), true);
    if (this.def.diedHere) for (const nm of this.def.diedHere) if (String(t ?? '').includes(nm) && /討死|討たれ|討ち取/.test(String(t ?? ''))) (this._diedSaid ||= new Set()).add(nm);
    // 戦ごとに、見出しを大きな出来事（討ち取り・勝ち）だけに絞れる。指示の見出しは出さない（kaito 10/23「字は使わない」）。
    if (this.def.bannerAllowed && !this.def.bannerAllowed(this, String(t ?? ""))) return;
    t = this.plainOps(t); s = this.plainOps(s);
    const prevBanner = this._lastBanner;
    this._lastBanner = { t: String(t ?? ''), s: s ? String(s) : '', at: this.t };
    if (prevBanner && prevBanner.t === this._lastBanner.t && prevBanner.s === this._lastBanner.s && this.t - prevBanner.at < 8) return;
    if (relayNotice(this, '', String(t) + '。' + (s || ''), () => this.say('使番', roughPeople(String(t) + '。' + (s || ''))))) return;
    if (F12SHI && !shiGate(this, String(t ?? '') + ' ' + String(s ?? ''))) return;   // K1725：同じ名の死の知らせは一度だけ
    this._bannerT = this.t; this.hud.banner(roughPeople(t), roughPeople(s));
    noteHeard(this, String(t));   // 見出しで出した討死を、使番が遅れて運び直さない（11/6 鴫野の頼み）
  }
  // 声は全体で八秒あけ、近くの兵だけ。知らせの文字も同じ節を続けない。
  soldierCall(key, pos, who = '兵') {
    if (this.over || this.def.dojo || !this.player || !this.player.u.alive || !pos || this.distTo(pos) > 40 || (this.soldierCallT ?? -99) + 8 > this.t) return;
    if ((key === 'flee' || key === 'retreat') && this._reasonSeen?.has(who.startsWith('味方') ? 'allyFlee' : 'enemyFlee')) return;
    const lines = SOLDIER_LINES[key];
    if (!lines) return;
    // 同じ用向きの声は、近くの兵でも一分に一度まで（逃げろ・押せの繰り返し）
    const keyAt = this.soldierKeyT || (this.soldierKeyT = {});
    if ((keyAt[key] ?? -99) + (key === 'flee' || key === 'retreat' ? 75 : 40) > this.t) return;
    keyAt[key] = this.t;
    this.soldierCallT = this.t;
    this.lastSoldierCall = key;
    const recent = this.soldierRecent || (this.soldierRecent = {});
    const n = recent[key] === undefined ? Math.floor(Math.random() * 2) : 1 - recent[key];
    recent[key] = n;
    this.warSpeech.at(pos);
    if (key === 'help') { if (!this.warSpeech.ready) this.warVoices.call('help', pos); }
    else this.army.play('soldier_' + key, pos, 0.9);
    this.bark(`${who}「${lines[n]}」`);
  }
  soldierVoiceTick() {
    if (this.over || this.def.dojo || this.t < 6 || (this.soldierScanT ?? -99) + 3 > this.t || (this.soldierCallT ?? -99) + 8 > this.t) return;
    this.soldierScanT = this.t;
    let speaker = null, key = '', best = -1;
    // 三秒に一度だけ、既存の兵と目標を読む。配列や位置を毎コマ作らない。
    for (const u of this.army.units) {
      if (!u.alive || u.isPlayer || u.civ || u.noTarget || u.type === 'dummy' || this.distTo(u.pos) > 35) continue;
      const g = u.group, target = u.target;
      if (!g) continue;
      let call = '', priority = 0;
      if (u.fleeing || g.routed) { call = 'flee'; priority = 7; }
      else if (g.order === 'retreat') { call = 'retreat'; priority = 6; }
      else if (target && target.alive) {
        const p = target.pos || target;
        const d = target.seg ? distToSeg(u.pos.x, u.pos.z, target.seg) : Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
        if (!(d < 35)) continue;
        if (u.hp < u.maxHp * 0.3) { call = 'help'; priority = 5; }
        else if (target.isStruct && (target.gate !== undefined || /門/.test(target.name || ''))) { call = 'gate'; priority = 4; }
        else if (/本陣|本丸/.test(target.name || '') || (target.group && /本陣|本丸/.test(target.group.name || ''))) { call = 'headquarters'; priority = 3; }
        else if (target.mounted || g.order === 'yari' || g.formation === 'yari') { call = 'spear'; priority = 3; }
        else if (d < 6) { call = 'push'; priority = 2; }
        else if (d < 30) { call = 'enemy'; priority = 1; }
      } else if (g.order === 'move' || g.order === 'path' || g.order === 'attack' || g.order === 'assault') { call = 'advance'; }
      if (!call || (this.soldierKeyT?.[call] ?? -99) + (call === 'flee' || call === 'retreat' ? 75 : 40) > this.t) continue;
      // 危ない場面を先にし、同じ緊急度なら前の声と違う用向きを選ぶ。
      const score = priority * 3 + (call !== this.lastSoldierCall ? 1 : 0) + Math.random();
      if (score > best) { best = score; speaker = u; key = call; }
    }
    if (speaker) {
      this.lastSoldierCall = key;
      this.soldierCall(key, speaker.pos, speakerName(this, speaker));
    }
  }
  warnRear(u, target, striking = false) {
    if (!target.isPlayer || !target.alive || this.over || u.team === target.team ||
        !this.army.behindOf(target, u) || !striking && (this.rearWindupT ?? -99) + 20 > this.t) return;
    this.rearWindupT = this.t;
    const angle = Math.atan2(u.pos.x - target.pos.x, u.pos.z - target.pos.z) - this.player.yaw -
      (this.def.rearAdviceView && !MOB_AKA ? this.player.camYawOff || 0 : 0);
    this.hud.damageFrom(angle);
    if (striking) this.army.play('eshout', u.pos, 1.1);
    // 押せる防御札が出ている間は、同じ指図の声札を重ねない。
    if (this.hud.defendEnemy?.alive || this.hud.waitGuardButton && !this.hud.waitGuardButton.hidden) return;
    // 打たれた向きは画面の縁の赤み（damageFrom）で見せ、「〜を向いて、ふせごう」の字は出さない（kaito 10/23）。
  }
  bark(text, warn) {
    if (battleDialogueMuted(this)) return;
    if (deathOnce(this, text)) return;
    text = this.plainOps(text);
    if (!tacticsCueBarkAllowed(this, text, warn)) return;
    text = cleanBattleSpeech(this, text);
    if (!text) return;
    if (relayNotice(this, '足軽', text, () => this.say('使番', roughPeople(text)))) return;
    if (stockSpent(this, text)) return;
    text = varyBattleBark(this, roughPeople(text));
    if (this.def.noticeOnce) {
      const seen = this._noticeOnce || (this._noticeOnce = new Set());
      if (seen.has(text)) return;
      seen.add(text);
    }
    if (F12SHI && !shiGate(this, text)) return;   // K1725
    this.hud.bark(text, warn);
  }
  // 場面の声（開戦・勝ち）：殿なら旗本、組があれば組の者、無ければ組頭が言う。言葉づかいは身分で変える
  cry(k) {
    const lord = !!this.G.lord, sub = this.squad && this.squad.find((x) => x.alive);
    const boss = lord ? '殿' : this.G.rank >= 4 ? '御大将' : this.G.rank >= 3 ? 'お頭' : '組頭';
    const who = lord ? '旗本' : sub ? (sub.name || '組の者') : '組頭';
    const key = k + (lord && k === 'open' ? 'Lord' : lord || sub ? 'High' : 'Low');
    this.say(who, voice(this, key, null, boss), 2);
  }

  hint(id) {
    if (['guard', 'counter', 'dodge', 'lock'].includes(id)) return;
    if (/^waza/.test(id) || simpleControls(this) && ['squad', 'rally', 'far', 'map', 'bows', 'alt', 'ride', 'dismount'].includes(id)) return;
    if (this.def.scriptedLessons) return; // 戦の定義が操作の順番と札を持つ
    // 教えの戦でない戦は、操作の札を出さない（柵・槍衾・名簿のような、操作でない心得だけ残す）
    if (!this.teachOn()) return;
    // 初陣の操作は手ほどきの一枚にまとめる。
    if (this.tut?.auto || this.tutPause?.t.auto) return;
    // この三つも初めの一言と記録を共通にし、前の長い助けを重ねない。
    if (id === 'ride' || id === 'gun' || id === 'map') {
      if (!S.hints || helpSeen(id)) return;
      if (!this.hud.playHelp(id) && !this.hintQ.some((q) => q.id === id)) this.hintQ.push({ id, t: this.t });
      return;
    }
    if (!S.hints || hintSeen(id) || !HINTS[id]) return;
    const h = isTouch && id in HINTS_TOUCH ? HINTS_TOUCH[id] : HINTS[id];
    if (!h) { markHint(id); return; }
    // 札は一度に一つ。手ほどきの間や、別のヒントが出ている間は、急ぎでないものを後に回す
    if (!HINT_NOW.has(id) && (this.tut || this.tutPause || this.hud.hintBusy())) { if (!this.hintQ.some((q) => q.id === id)) this.hintQ.push({ id, t: this.t }); return; }
    markHint(id);
    this.hud.hint(h[0], h[1], /^waza/.test(id) ? 11000 : 0);
  }

  // ---------------- 手ほどき（一つずつ出す札） ----------------
  // items：[id, 文]。文の「（…）」は操作の説明として分けて出す。指の端末では TUT_TOUCH の言葉に
  tutStart(title, items, onDone, o = {}) {
    if (!this.teachOn()) return false;
    // 初めて遊ぶ人には、任意の稽古の長い札（九つの段）を出さない。代わりに初めての手ほどき（一つずつ・短く）を出す
    if (!o.auto && /任意/.test(title) && this.firstCoach()) return false;
    const list = [];
    for (const [id, label, pc, touch] of items) {
      if (['charged', 'sweep', 'slam', 'butt', 'spin', 'guard', 'parry', 'dodge', 'c_guard', 'c_dodge'].includes(id) || simpleControls(this) && /^(c_cmd|cmd_|radial|group)/.test(id)) continue;
      const m = label.match(/^(.*?)（(.*)）$/);
      let how = pc !== undefined ? pc : m ? m[2] : '';
      if (isTouch) how = touch !== undefined ? touch : id in TUT_TOUCH ? TUT_TOUCH[id] : how;
      if (how === null) continue;   // 指の端末ではできない事
      list.push({ id, label: m && pc === undefined ? m[1] : label, how, done: false });
    }
    if (!list.length) return false;
    this.tut = { title, items: list, onDone, auto: !!o.auto };
    this.hud.renderTut(this.tut);
    return true;
  }
  tutMark(id) {
    const t = this.tut || (this.tutPause && this.tutPause.t);
    if (!t) return;
    // 号令はどれをしても「号令」の段は済み
    if (t.auto && (/^cmd_/.test(id) || id === 'radial')) id = 'c_cmd';
    // 構えの練習は、実際に受け流せた一撃だけで済ませる。
    if (t.auto && id === 'parry' && t.items.find((x) => !x.done)?.id === 'c_guard') id = 'c_guard';
    const it = t.items.find((x) => x.id === id && !x.done);
    if (!it) return;
    it.done = true;
    if (t.auto) {
      markHint(id);
      // 手ほどきで覚えた事は、同じ中身のヒントを出さない
      for (const h of { c_look: ['move'], c_guard: ['guard'], c_swing: ['practice'], c_cmd: ['squad'] }[id] || []) markHint(h);
    }
    sfx('merit', 0.6);
    // 間を置いている間に先にやった段は、札を出さずに済ませる
    if (!this.tut) {
      if (t.items.every((x) => x.done)) { this.tutPause = null; this.hud.flash('手ほどき　済み', 'gold'); if (t.onDone) t.onDone(); }
      return;
    }
    // いま出している段が済んだら、少しの間「よし」を見せてから次へ
    const cur = t.items.find((x) => !x.done || x === it);
    if (cur === it) { t.ok = t.auto && id === 'c_guard' ? (K1675 ? '見事な受け流し！' : 'うまく受け流せた！') : it.label; t.okT = t.auto ? 0.8 : 1.1; }
    this.hud.renderTut(t);
    if (t.items.every((x) => x.done)) {
      this.hud.flash(t.auto ? '手ほどき　済み' : '手ほどき　皆伝', 'gold');
      t.okT = Math.max(t.okT || 0, 1.2);
      if (t.onDone) t.onDone();
    }
  }
  // 「よし」を見せる間（after の時計は手ほどきの間ゆっくりなので、ここで数える）
  tutTick(dt) {
    const t = this.tut;
    if (!t || !(t.okT > 0)) return;
    t.okT -= dt;
    if (t.okT > 0) return;
    t.ok = null;
    if (t.items.every((x) => x.done)) this.tut = null;
    else if (t.auto) {
      // 次の札までは何も出さず、行軍を進ませる（札が消えたら、やった事は覚えた）
      const nx = t.items.find((x) => !x.done);
      const gap = COACH_GAP[nx.id] || 0;
      if (gap > 0) { this.tut = null; this.tutPause = { t, left: gap }; }
    }
    this.hud.renderTut(this.tut);
  }
  // 間が明けたら、次の札を出す
  tutPauseTick(dt) {
    const w = this.tutPause;
    if (!w) return;
    if (this.tut || this.choice) return;
    w.left -= dt;
    if (w.left > 0) return;
    const next = w.t.items.find((x) => !x.done);
    // 敵のいない行軍中に、空振りや構えを求めない。
    if (next && (next.id === 'c_swing' || next.id === 'c_guard') && !this.coachEnemy) return;
    if (next?.id === 'c_cmd' && (this.coachEnemy || !this.squad.some((u) => u.alive))) return;
    this.tutPause = null;
    if (w.t.items.some((x) => !x.done)) { this.tut = w.t; this.hud.renderTut(this.tut); }
  }
  // 戦の定義が終わらせるのは、その戦の手ほどき（稽古）だけ。初めての手ほどきは、行軍の間も続ける
  tutEnd() { if (this.tut && this.tut.auto) return; this.tut = null; this.hud.renderTut(null); }
  // まだ一度も手ほどきを済ませていない人か
  firstCoach() { return !!S.hints && !hintSeen('c_move') && !this.def.dojo && !(this.G && this.G.lord) && !(this.index > 0); }

  // 初めての戦の手ほどき（まだ済ませていない段だけ）。始めたら true
  coachStart() {
    if (this.def.scriptedLessons) return false;
    if (!this.def.teach) return false;
    if (!S.hints || this.def.dojo || this.player.mounted || this.tut) return false;
    // 攻撃と号令は、まだ済ませていなければ後の戦でも一度だけ案内する。
    const steps = COACH().filter(([id]) => !hintSeen(id) &&
      (this.index === 0 || id === 'c_swing' || id === 'c_cmd') &&
      (id !== 'c_cmd' || !simpleControls(this) && this.squad.some((u) => u.alive)));
    if (!steps.length) return false;
    const ok = this.tutStart('手ほどき', steps, null, { auto: true });
    // 初陣で元から用意している猶予は保つ。後の戦には足さない。
    if (ok) { this.holdLeft = this.index === 0 ? this.def.tutorialHold || 0 : 0; this.coachSwing = this.player.u.swing; this.coachLook = 0; this.coachView = S.view; }
    return ok;
  }
  // 手ほどきの段が済んだかを、プレイヤーの動きから見る
  coachTick(dt, input) {
    const t = this.tut || (this.tutPause && this.tutPause.t);
    if (!t || !t.auto) return;
    const p = this.player;
    // 構えと突きは敵が来てから。敵探しは四分の一秒に一度。
    if (!(this.coachEnemyAt > this.t)) {
      this.coachEnemyAt = this.t + 0.25;
      this.coachEnemy = !!this.army.nearestEnemy(p.u, 10);
    }
    const current = t.items.find((it) => !it.done);
    if (current?.id === 'c_cmd' && this.tut === t && !t.ok &&
      (this.coachEnemy || !this.squad.some((u) => u.alive))) {
      this.tutPause = { t, left: 0 }; this.tut = null; this.hud.renderTut(null);
    }
    // 桶狭間では敵が去ったら戦い方の札を休める。再び敵が来れば同じ段から戻す。
    // 済ませた印は付けず、帰陣や雨待ちの任務を隠し続けない。
    if (this.def.contextualCoach && this.tut === t && !t.ok && !this.coachEnemy &&
      (current?.id === 'c_guard' || current?.id === 'c_swing')) {
      this.tutPause = { t, left: 0 }; this.tut = null;
      this.hud.renderTut(null);
    }
    if (!t.ok && current?.id === 'c_follow' && this.phase !== 'brief' && p.movedAcc > 8 && this.hostGroup) {
      const c = this.hostGroup.center();
      if (Math.hypot(c.x - p.u.pos.x, c.z - p.u.pos.z) < 18) this.tutMark('c_follow');
    }
    if (p.movedAcc > 6) this.tutMark('c_move');
    this.coachLook += Math.abs(input.dx || 0) + Math.abs(input.dy || 0);
    if (this.coachLook > 120) this.tutMark('c_look');
    if (!t.ok && current?.id === 'c_swing' && p.u.swing && p.u.swing !== this.coachSwing) this.tutMark('c_swing');
    this.coachSwing = p.u.swing;
    if (p.dodgeT > 0.05) this.tutMark('c_dodge');
    if (S.view !== this.coachView || k1438On(this) || globalThis.document?.documentElement.matches('.touch.k1860')) this.tutMark('c_view');   // K1438：視点の釦が無いので教えは済みにする
    // 号令は、どの号令でも済み（キーの号令・輪の号令・指の号令のどれでも。自分が出した号令だけを見る）
    const lc = this.player.lastCmd;
    if (lc && lc !== this.coachCmd && this.coachCmd !== undefined) this.tutMark('c_cmd');
    this.coachCmd = lc || null;
  }

  // 戦の中の選択（1・2 のキーで選ぶ。選ばなければ既定の方）
  // 斬り合いの最中（敵が近い・打たれた直後）は判断の札を出さず、落ち着いてから出す（邪魔にならないように）
  choose(title, options, onPick, timeout = 25) {
    // 戦の画面では選ぶ札を出さず、一つめ（本来の流れ）で進める（kaito 10/23「選ぶ画面は要らない」）。
    if (!this.def.town && !this.def.dojo) { this.after(0, () => { if (!this.ended) onPick(0); }, true, true); return; }
    if (this.player && this.player.inCombatT > 0) { this.pendingChoice = { title, options, onPick, timeout, at: this.t }; return; }
    this.choice = { title, options, onPick, t: timeout };
    this.hud.renderChoice(this.choice);
    sfx('obj');
  }
  pickChoice(i) {
    const c = this.choice;
    if (!c || !c.options[i]) return;
    this.choice = null;
    this.hud.renderChoice(null);
    sfx('ui');
    c.onPick(i);
  }

  // 号令への返事
  // 遠くの道を行き交う伝令の騎馬（戦には加わらない。戦場が自分の周りだけでないことを見せる）
  buildCouriers(wdef) {
    this.couriers = [];
    // 11/12 kaito 天王寺 遊び5-29：陣を駆け巡る伝令。戦ごとに道（courierPath）と数（courierN）を決められる
    const path = this.def.courierPath || (wdef.paths || [])[0];
    if (this.def.dojo || this.def.noCouriers || wdef.noHorse || this.def.noHorse) return;
    // 点だけの道では騎馬は走れない。走れる区間を先に固定し、重なる点も除く。
    const segments = [];
    let total = 0;
    for (let i = 1; path && i < path.length; i++) {
      const [ax, az] = path[i - 1], [bx, bz] = path[i];
      const length = Math.hypot(bx - ax, bz - az);
      if (!length) continue;
      segments.push({ ax, az, bx, bz, length });
      total += length;
    }
    const g = this.army.addGroup({ team: 0, faction: this.def.sides?.a?.faction || scenario().faction || 'oda', name: '使番', noAI: true, noRout: true, people: true, isRunner: true });
    // 11/12：天王寺岡山は始めから本物の兵が 325 人いて、250 の上限で伝令が一騎も作られていなかった（遊び5-29 の写真で 0 騎）。courierN を決めた戦は、その数だけ上限を越えてよい
    const courierCap = 250 + (this.def.courierN ? this.def.courierN : 0), courierFrom = this.army.units.length;
    for (let k = 0; k < (this.def.courierN || 2) && (this.def.courierN ? this.army.units.length - courierFrom < this.def.courierN : this.army.units.length < courierCap); k++) {
      const u = this.army.addUnit(g, { type: 'cavalry', horse: true, real: true, officer: true, haori: 0x34302a, flag: null, weapon: 'none', horo: (this.def.sides?.a?.faction || scenario().faction || 'oda') === 'oda' ? 0x9a2418 : 0xd8d0bc });
      u.isCourier = true; u.noTarget = true; u.civ = true; u.invuln = true;
      u.pos = u.mesh.position;
      // 使番は家の色の母衣を背負う（遠目にも使番と分かる。denrei.js と同じ色）。胴丸・兜と本物の馬を通常の上限内で描く。
      const m = u.mesh, h = u.horse;
      this.couriers.push({ m, h, u, segments, total, s: k * 0.5 / Math.max(1, (this.def.courierN || 2) / 2), dir: k % 2 ? -1 : 1, speed: 9 + (k % 3) * 1.5 });
    }
    this.updateCouriers(0);
  }

  // 使番の騎馬：本陣で命を受け → 部隊の頭へ駆け → 伝えて → 本陣へ戻る（courier.js）
  updateCouriers(dt) { courierTick(this, dt); }

  // 号令への返事：号令ごとに言葉を変え、同じ返事を続けない
  // 遠くの隊へは使番が走る。その時は使番の声がすぐ、隊の返事は届いてから
  ack(id, groups = null) {
    const alive = this.squad.filter((s) => s.alive);
    if (!alive.length) return;
    if (!this.over) this.stats.commands++;
    const W = {
      attack: ['参る！', '押せ押せっ！', '応っ、かかれ！', 'えいやっ、突っかかれ！', '遅れを取るな！', '一番槍はわしじゃ！', '突っ込めえっ！'], retreat: ['退けっ！', '下がれ、下がれ！', '承知、退きまする！', '背を見せるな、構えて退け！'],
      hold: ['承知！', 'ここで踏みとどまる！', 'はっ！', '一歩も退かぬ！', '心得た！'], follow: ['応！', 'お供いたす！', '続けっ！', '遅れるな！', 'お頭に続け！', '離れるな！'],
      yari: ['槍を揃えよ！', '応っ、槍衾！', '穂先を揃えい！'], focus: ['あやつか、承知！', '狙うぞ！', '首はもろうた！'], move: ['進めっ！', '応！', '足を急げ！'],
      face: ['向き直れっ！', '応、こちらじゃ！', '向きを変えい！'], gather: ['集まれ、集まれ！', 'お頭のもとへ！', '寄れ、寄れい！'],
    }[id] || ['おう！', '承知！', 'はっ！', '応っ！'];
    // 号令の種類を問わない短い返事も混ぜる（同じ返事ばかりにしない）
    W.push(...['おう！', '承知！', '応っ！', 'はっ、ただいま！', 'おおーっ！', '合点じゃ！', '心得た！'].filter((x) => !W.includes(x)).slice(0, 4));
    // 身分の高い主には、返事も改まる
    if (this.G.lord || this.G.rank >= 4) W.push(...({ attack: ['ははっ、参りまする！'], hold: ['御意！'], follow: ['お供仕る！'], retreat: ['承知仕った！'] }[id] || ['御意！']));
    let w = W[Math.floor(Math.random() * W.length)];
    if (w === this.lastAck && W.length > 1) w = W[(W.indexOf(w) + 1) % W.length];
    this.lastAck = w;
    // 返事は号令を受けた組の士気で変わる：意気盛んは力強く、動揺は弱く、崩れかけは返事が無い
    const gs = this.squad.length ? (groups || this.player.selectedGroups()).filter((g) => g.count > 0) : [];
    const mg = gs.length ? gs : this.squadGroups;
    const mor = mg.length ? mg.reduce((a, g) => a + g.morale, 0) / mg.length : 100;
    if (mor < 35) w = voice(this, 'shaky');
    const dl = RELAYED.has(id) && gs.length ? Math.min(...gs.map((g) => this.orderDelay(g, id))) : 0;
    // 操作への返事は雑談の間引きと分ける。届く前には「届いた」と言わない。
    const order = ORDER_NAME[id] || '号令';
    if (dl > 0) this.hud.flash(`「${order}」を伝え中`);
    if (dl > 0) {
      const who = gs.length === 1 && this.squadGroups.length > 1 ? (GROUP_NAME[gs[0].kind] || '組') : '組';
      if ((this.runnerSayT || -99) + 6 < this.t) { this.runnerSayT = this.t; this.bark(`使番「${who}へ、しかと伝えまする！」`); }
      if (!this.flags.quiet) sfx('ack', 0.35);
    }
    // 台詞と声は、その隊へ号令が届いた時の旗の合図とそろえる。
    for (const g of gs) {
      const ld = g.leader;
      const who = ld && ld.alive && ld.name && !ld.isPlayer ? ld.name.replace(/^.* /, '') : (GROUP_NAME[g.kind] || '足軽たち');
      g._commandStatus = RELAYED.has(id) && this.orderDelay(g, id) > 0 ? '伝え中' : '号令中';
      const reply = g._commandReply = { who, word: w, order };
      // 射撃と陣形には使番の待ちが無い。こちらも旗で返事をする。
      if (!RELAYED.has(id)) this.after(0.3, () => { if (g._commandReply === reply) this.replyGroup(g, false, true); });
    }
  }

  obj(id, text, kind = 'main', local = false) {
    text = this.plainOps(text);
    // 12/12 物差し 問い1：def.missionGroups に合う主の札は、まとめた任務の名と id へ（数え札は進みの字へ）
    if (kind === 'main' && this.def.missionGroups && !String(id).startsWith('mono')) {
      const g = monoGroup(this.def.missionGroups, text);
      const al = this._monoAlias || (this._monoAlias = new Map());
      if (g) {
        al.set(id, g.gid);
        if (this._monoCur && this._monoCur !== g.gid) { const p = this.objectives.find((x) => x.id === this._monoCur); if (p && !p.state) { this.toruLabel(p); p.state = 'done'; this.lastMainDone = p.text; } }
        this._monoCur = g.gid;
        const o = this.obj(g.gid, g.title, kind, local);
        const n = monoCount(text); if (n) this.objProgress(g.gid, n);
        return o;
      }
      al.delete(id);
    }
    // そばの組頭の下知は、その場で札にする。古い使番の札も取り消す。
    const incoming = local ? null : relayObjective(this, id, text, kind);
    // 使番が札を運ぶ間も、本陣の太鼓・法螺は先に聞こえる。
    if (incoming) { if (incoming.cueText !== text) { incoming.cueText = text; this.signalCue({ kind, text }); } return incoming; }
    const pending = this.orderObjectives?.get(id);
    if (pending && text !== `使番「${pending.text}」`) this.orderObjectives.delete(id);
    const o = this.objectives.find((x) => x.id === id);
    if (o) {
      const changed = o.text !== text;
      if (this.missionGuide && (changed || o.state || o.kind !== kind)) this.missionGuide.scan = 0;
      o.text = text; o.kind = kind; o.state = ''; if (changed) { o.t = this.t; o.progress = ''; this.signalCue(o); }
      return o;
    }
    if (this.missionGuide) this.missionGuide.scan = 0;
    const n = { id, text, kind, state: '', progress: '', t: this.t };
    this.objectives.push(n);
    this.signalCue(n);
    return n;
  }
  // 懸かれ・退けの下知が札に出たら、本陣の合図を鳴らす（総懸かり＝陣太鼓の早打ち、退き＝法螺貝と退き太鼓）
  signalCue(o) {
    if (o.kind !== 'main' || this.def.town || this.def.dojo || this.def.armySignals === false || this.over || this.flags?.quiet) return;
    const t = o.text;
    const kakari = /懸かれ|かかれ|総攻め|総がかり|総懸かり|突撃|斬り込め|攻め入れ|攻め上れ|乗り込め|押し出せ|突き崩せ/.test(t) && !/果たせず|受け止め|防げ|支えよ/.test(t);
    // 退く敵を追う目標（「越前へ退く朝倉を追え」）で、味方の退き太鼓を鳴らさない（11/6 刀根坂の頼み）
    const nobiki = !kakari && !/追え|追う|追い|追撃|討て|討ち取|突き破|破れ|破る|払え|払う|蹴散/.test(t) && (/退け|退き口|へ退く|引き上げ|撤退|落ち延び/.test(t) || this.def.nobiki && /殿|しんがり|逃れ/.test(t));
    if (!kakari && !nobiki) return;
    const kind = kakari ? 'kakari' : 'nobiki';
    if ((this.cueAt?.[kind] ?? -99) + 30 > this.t) return;
    (this.cueAt || (this.cueAt = {}))[kind] = this.t;
    o.cue = kakari ? '合図：陣太鼓の早打ち。総懸かり' : '合図：法螺貝と退き太鼓。退け';
    o.cueT = this.t;
    const P = this.player?.u?.pos;
    if (P && this.army) this.army.playFar('sig_' + kind, { x: P.x, z: P.z - 45 }, 1);
    else sfx('sig_' + kind, 0.8);
    this.after(kakari ? 2.2 : 2.8, () => { if (!this.over) this.bark(kakari ? '陣太鼓の早打ちだ！　総懸かりの合図ぞ！' : '法螺貝と退き太鼓……退けの合図だ！'); });
  }
  // 12/12 クラウド 木津川口（徳川編）の持ち主（物差し 問い1「同じ任務が二度出ない」）：def.monoKeepOpen に挙げたまとめた任務（'mono4' など）は、
  //   中の細かい段が済んでも〔済〕にせず（音だけ鳴らす）、次のまとめた任務に替わる時に済にする（済→同じ札が出直す、を無くす。挙げない戦は前のまま）
  // K1756-58（12/31 長の決め・K1497）：一戦の〔済〕の印は五つまで。続きの段（'dp'）は途中の段が三つまで・最後は四つまで（締めの印に残す）・前の印から90秒未満は出さない・
  //   四十秒未満で討ち0の段は出さない・歩くだけ待つだけ（討ち0）は二つまで。出さない段も済みの記録と進みは残す。?k1231in=0 で前
  _k1231Hide() {
    const D = this.flags.dp, C = D?.cur, t = C ? this.t - C.t0 : 999, k = C ? (this.stats?.kills || 0) - (C.k0 || 0) : 1;
    const n = this.flags.k1231N || 0, last = !!(D && D.i >= D.steps.length - 1), idle = k <= 0 && C?.s?.kind !== 'fight';
    const hide = last ? n >= 4 : (t < 40 && k <= 0) || n >= 3 || (idle && n >= 2) || this.t - (this.flags.k1231T ?? -999) < 90;
    (this.flags.k1231Log || (this.flags.k1231Log = [])).push([Math.round(this.t), C?.s?.kind || '', Math.round(t), k, hide ? 1 : 0]);
    return hide;
  }
  objDone(id) {
    // K1756-58（12/31 長）：段の印でなく戦の自前の任務の多い戦は、節目だけ画に印（音と「済」）を出す。段・台詞・褒美・右上の行は同じに進む。?k1231in=0 で前
    const pick = K1231PICK[BATTLES[this.index]?.id];
    if (pick && !/[?&]k1231in=0\b/.test(globalThis.location?.search || '')) {
      const o = this.objectives.find((x) => x.id === (this._monoAlias?.get(id) || id));
      if (o && o.state !== 'done' && !pick.test(o.id === 'main' ? o.text : o.id)) { this.objProgress(o.id, ''); if (this.missionGuide) this.missionGuide.scan = 0; this.toruLabel(o); o.state = 'done'; o.quiet = o.text; doneLog(this, o); if (o.kind === 'main') this.lastMainDone = o.text; return; }
    }
    if ((id === 'dp' || id === 'k780j') && !this._monoAlias?.get(id) && !/[?&]k1231in=0\b/.test(globalThis.location?.search || '')) {
      const o = this.objectives.find((x) => x.id === id);
      if (o && o.state !== 'done' && this._k1231Hide()) { this.toruLabel(o); o.state = 'done'; doneLog(this, o); if (o.kind === 'main') this.lastMainDone = o.text; this.objRemove(id); return; }
    }
    id = this._monoAlias?.get(id) || id; if (this.missionGuide) this.missionGuide.scan = 0; this.objProgress(id, '');
    if (this.def.monoKeepOpen?.includes(id) && this._monoCur === id) { sfx('obj', 0.8); return; } const incoming = this.orderObjectives?.get(id); if (incoming) incoming.state = 'done'; const o = this.objectives.find((x) => x.id === id); if (o && o.state !== 'done') { this.toruLabel(o); o.state = 'done'; doneLog(this, o); if (o.kind === 'main') this.lastMainDone = o.text; sfx('obj', 0.8); this.flags.k1231N = (this.flags.k1231N || 0) + 1; this.flags.k1231T = this.t; } }
  // K835 の19番（任務と中身の不一致・12/27）：「討つ」の済は討った時だけ。名のある敵が目的語の札（「〇〇を討て」）で、その者が生きたまま段が締まる回
  //   （退いた・打ち切り）は「〇〇を退けた」で済にする（「〇〇の手勢を討て」のように相手が隊の札は変えない）。札を済にする口は objDone と mono の切り替えの二つ。?k835o=0 で前
  toruLabel(o) {
    const text = o.text || '';
    if (!/を(討ち取れ|討て|討つ)/.test(text) || /[?&]k835o=0(&|$)/.test(globalThis.location?.search || '')) return;
    const mine = this.player?.u?.team;
    for (const v of this.army?.units || []) {
      if (!v.alive || !v.name || v.team === mine) continue;
      const hit = ['を討ち取れ', 'を討て', 'を討つ'].find((k) => text.includes(v.name + k));
      if (hit) { o.text = text.replace(v.name + hit, v.name + 'を退けた'); return; }
    }
  }

  objFail(id) { id = this._monoAlias?.get(id) || id; if (this.missionGuide) this.missionGuide.scan = 0; const incoming = this.orderObjectives?.get(id); if (incoming) incoming.state = 'fail'; const o = this.objectives.find((x) => x.id === id); if (o && o.state !== 'fail') { o.state = 'fail'; sfx('neg', 0.8); } }
  // 12/12 20:35 UTC クラウド 木津川口の持ち主：続きの段（b_depth の 'dp'）の札を消す時、monoKeepOpen のまとめた任務ごと消して右上の一覧から⑤が抜けていた→まとめた任務は消さない
  objRemove(id) { const ma = this._monoAlias?.get(id); if (ma && this.def.monoKeepOpen?.includes(ma)) return; id = ma || id; if (this.missionGuide) this.missionGuide.scan = 0; this.orderObjectives?.delete(id); this.objectives = this.objectives.filter((x) => x.id !== id); }
  objProgress(id, s) {
    id = this._monoAlias?.get(id) || id;
    s = this.plainOps(s);
    // 11/2：任務の下の「〇〇まで約40歩」「あと12歩」の数の字は出さない（行き先はピンと矢印で分かる。kaito 10/23 字より絵）
    if (!this.teachOn() && typeof s === 'string' && /\d\s*歩/.test(s)) {
      s = s.replace(/まで\s*(?:道なりに)?\s*(?:約|あと)?\s*\d+\s*歩/g, 'へ').replace(/[、。・]?\s*(?:あと|約)?\s*\d+\s*歩/g, '').replace(/へへ/g, 'へ').trim();
    }
    // 11/13 K288（kaito 11/7「距離45m を書かない」）：戦ごとの「〇〇まで あと40m」「退き口 35m」も、任務の下の字から外す（行き先はピンと矢印。MB係四）
    if (typeof s === 'string' && /\d\s*m(?![A-Za-z])/.test(s)) {
      s = s.replace(/まで\s*(?:あと|約)?\s*\d+\s*m(?![A-Za-z])/g, 'へ').replace(/[、。・]?\s*(?:あと|約)?\s*\d+\s*m(?![A-Za-z])/g, '').replace(/へへ/g, 'へ').trim();
    }
    // 「あと4秒」が次の見え方で2秒へ飛ばない：数は一秒に一つずつだけ減らす（kaito 11/4「4・3・2・1 と一秒ずつ」）
    if (typeof s === 'string' && /あと\d+秒/.test(s)) {
      const cd = this._cdShown || (this._cdShown = {}), m = s.match(/あと(\d+)秒/), n = +m[1], c = cd[id], now = this.t || 0;
      if (c && n < c.n && now - c.t < 30) {
        const shown = Math.max(n, c.n - Math.floor(now - c.t + 0.15));
        if (shown !== c.n) { c.n = shown; c.t = now; }
        s = s.replace(/あと\d+秒/, `あと${c.n}秒`);
      } else cd[id] = { n, t: now };
    }
    // 11/9 kaito（天王寺の遊び4の16・K036 全戦）：人数は「総数分の残り」で出す。「残り5人」→「残り 12分の5」。総数はその任務で出した一番大きな数
    if (typeof s === 'string') {
      const cm = this._cntMax || (this._cntMax = {});
      if (!s) { for (const k in cm) if (k.startsWith(id + '|')) delete cm[k]; }
      else if (/\d\s*人/.test(s) && !/\d\s*人中|分の/.test(s)) s = s.replace(/(残り(?:の[^\d\s、。・]{1,4})?|残る[^\d\s、。・]{0,6}?|あと)\s*(\d+)\s*人/g, (m, pre, d) => {
        const k = id + '|' + pre, n = +d, M = Math.max(cm[k] || 0, n); cm[k] = M;
        return `${pre} ${M}分の${n}`;
      });
    }
    const incoming = this.orderObjectives?.get(id);
    if (incoming) incoming.progress = incoming.state ? '' : s;
    const o = this.objectives.find((x) => x.id === id);
    // 次の札を運んでいる間は、今見えている札へ次の人数を書かない。
    const waiting = incoming && o && o.text !== incoming.text && o.text !== `使番「${incoming.text}」`;
    if (o) o.progress = o.state || waiting ? '' : s;
  }

  marker(id, pos, label, o = {}) {
    if (!this.teachOn()) { const L0 = label; label = typeof L0 === 'function' ? (...a) => this.plainOps(L0(...a)) : this.plainOps(L0); }
    if (this.missionGuide) this.missionGuide.scan = 0;
    this.unmark(id);
    const m = { id, label, ...o, intelPos: pos };
    if (m.guidePerson && m.guideTalk === undefined) m.guideTalk = /話す|話を聞く|話す相手/.test((typeof label === 'string' ? label : '') + (m.guideName || ''));
    // 名の無い印は地図・床・画面の端にも出さない。関数が名を消す場合も同じ。
    const name = m.label;
    const clean = value => typeof value === 'string' && value.trim() && value !== 'null' && value !== 'undefined' ? value : '';
    m.label = typeof name === 'function' ? () => clean(name()) : clean(name);
    intelMarker(this, m);
    m.pos = () => m.intelHidden || !(typeof m.label === 'function' ? m.label() : m.label) ? null : typeof pos === 'function' ? pos() : pos;
    this.markers.push(m);
  }
  unmark(id) { if (this.missionGuide) this.missionGuide.scan = 0; this.markers = this.markers.filter((m) => m.id !== id); }

  // o.prio：近くにほかの物（首など）があっても、この m だけ近いものとして先に選ぶ（筋書きの大事な長押し）
  addInteract(id, pos, label, fn, o = {}) { this.interacts.push({ id, pos, label, fn, r: o.r || 3, ttl: o.ttl ?? Infinity, hold: o.hold || 0, prio: o.prio || 0, gone: o.gone || null }); }
  uninteract(id) { this.interacts = this.interacts.filter((i) => i.id !== id); }

  // 地面に描く輪（指示地点・号令先など）
  ring(x, z, r, color = 0xc2a25a, opacity = 0.55, segments = 48, narrow = this.world.def.battleKey === 'shigisan' || this.def.softGuideRings, width = 0.12) {
    // 案内には塗る面を持たせない。斜面や近い視点でも兵と道を覆わない線の輪にする。
    const points = new Float32Array(segments * 3);
    for (let i = 0; i < segments; i++) {
      const angle = i / segments * Math.PI * 2;
      points[i * 3] = Math.cos(angle) * r;
      points[i * 3 + 2] = Math.sin(angle) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
    const m = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: narrow && color === 0xc2a25a ? 0xc7c6b7 : color, transparent: true, opacity: narrow ? Math.min(opacity, 0.18) : opacity, depthWrite: false }));
    m.position.set(x, this.world.heightAt(x, z) + 0.15, z);
    // 兵や部隊、指示地点の輪は描かない。行き先は共通のピンだけ。
    m.material.visible = false;
    m.renderOrder = 2;
    this.scene.add(m);
    return m;
  }
  // 地面の輪を坂に沿わせる（平らな輪は坂で地面に埋まる）。動いた時だけ頂点の高さを直す
  drapeRing(m, x, z) {
    const y0 = this.world.heightAt(x, z);
    m.position.set(x, y0 + 0.15, z);
    const d = m.userData;
    if (d.dx != null && Math.abs(d.dx - x) < 0.2 && Math.abs(d.dz - z) < 0.2) return;
    d.dx = x; d.dz = z;
    const pos = m.geometry.attributes.position;
    if (!d.base) d.base = Float32Array.from(pos.array);
    for (let i = 0; i < pos.count; i++) {
      const bx = d.base[i * 3], bz = d.base[i * 3 + 2];
      pos.setY(i, this.world.heightAt(x + bx, z + bz) - y0);
    }
    pos.needsUpdate = true;
  }
  zone(id, x, z, r) {
    this.unzone(id);
    const segments = Math.min(192, Math.max(48, Math.ceil(2 * Math.PI * r / 0.75)));
    const m = this.ring(x, z, r, 0xc2a25a, 0.18, segments, true);
    // 到着範囲は道に見える長い金線にせず、地形に沿う細い点線で示す。
    // 設置時だけ頂点を直し、遠い部分は薄くする。到着判定は変えない。
    this.drapeRing(m, x, z);
    m.position.y = this.world.heightAt(x, z) + 0.025;
    m.geometry.computeBoundingSphere();
    m.material.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 vGuideView; varying vec2 vGuideLocal;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\nvGuideView = mvPosition.xyz; vGuideLocal = position.xz;');
      shader.fragmentShader = 'varying vec3 vGuideView; varying vec2 vGuideLocal;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>', `#include <color_fragment>
        diffuseColor.a *= 1.0 - smoothstep(20.0, 50.0, length(vGuideView));
        float arc = (atan(vGuideLocal.y, vGuideLocal.x) + 3.14159265) * ${r.toFixed(3)};
        if (mod(arc, 1.8) > 0.65) discard;`);
    };
    m.material.customProgramCacheKey = () => 'groundGuideRing|' + r;
    m.userData.id = id; m.userData.zoneRing = true;   // 12/12 F44：やり直しの掃きの印（battle_retry.js）
    this.rings.push(m);
  }
  unzone(id) {
    // 外した輪の形と材質も返す。同じ id を張り直すたびに GPU の形が一つずつ残った（11/21 K564 sune の mem_cycle）
    for (const m of this.rings.filter((r) => r.userData.id === id)) { this.scene.remove(m); m.geometry?.dispose(); m.material?.dispose(); }
    this.rings = this.rings.filter((r) => r.userData.id !== id);
  }

  nearestInteract() {
    const p = this.player?.u?.pos;
    if (!p) return null;   // 戦を捨てた後・戻しの合間の残りのコマで主人公が空の時（K313）
    if (this.flags?.departing) return null;   // 出陣の場面（town_depart）の間は「話す」などの札を出さない（K364）
    let best = null, bd = Infinity;
    for (const it of this.interacts) {
      if (it.hold && /火/.test(it.label) &&
          (retreatRequired(this) && !this.def.fireWorkAllowed?.(this, it) || rescueTarget(this) && !this.def.fireRescueAllowed?.(this, it))) continue;
      const q = typeof it.pos === 'function' ? it.pos() : it.pos;
      if (!q) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      // 押している作業は届く間だけ保つ。近くの落とし物で札と進みを切り替えない。
      if (d < it.r && it.hold && this.hud.workHoldId === it.id) return it;
      // 12/26 クラウド 杭瀬川の持ち主（せっかち bot 0140：②で足元の首が五つ六つ重なり、押されて一番近い首が入れ替わるたび長押しが0へ戻って、袋0のまま四十五秒立った）：
      //   長押しを始めた首は届く間だけ保つ（?k1226hs=0 で前）
      if (d < it.r && it.hold && this.holdId === it.id && this.holdT > 0 && !K1226HS_OFF) return it;
      // 柵に向かって歩けない時は、足元の品より柵を使う札を優先する。
      const priority = it.id === 'fence' && (this.player.blockedWalkT >= 0.7 || this.holdId === 'fence') ? 10 : it.prio || 0;
      if (d < it.r && d - priority < bd) { bd = d - priority; best = it; }
    }
    return best;
  }

  // 戦功を加算して差分を通知する（逓減・上限を反映した実際の増分を出す）
  award(fn, label, pos) {
    const before = this.tracker.raw();
    const tk = this.tracker, big0 = tk.busho.length + tk.c.flag + tk.c.capture;
    fn(this.tracker);
    // 要件17：下知に背いてから二分のうちに敵将・敵旗・拠点を取れば、背いた分は抜け駆けの功名に変わる（一つの違反に一度）
    if (this.violPend && this.t - this.violPend.t < 120 && tk.busho.length + tk.c.flag + tk.c.capture > big0) {
      this.violPend = null; tk.boldWins = (tk.boldWins || 0) + 1;
      const bi = BATTLES[this.index];
      if (bi && bi.boss && !this.over) this.after(2.2, () => { if (!this.over) this.say(this.G.lord ? '近習' : '組頭', this.G.lord ? '殿、抜け駆けなれど見事な御働き' : '勝手をしおって……だが、見事な働きじゃ', 2.5); });
    }
    const diff = this.tracker.raw() - before;
    if (diff !== 0) {
      // 点数は戦後に確かめる。その場では働きの内容だけを知らせる。
      if (label) {
        if (diff < 0) this.bark(label, true);
        else {
          // 手柄は小さな札へ。既存の知らせ欄で同じ文を八秒あけ、同時に三つまでにする。
          // 「敵の横に出た」のような動きの説明は出さない（五1）。戦ごとの見出しの絞り（bannerAllowed）も通す
          const text = label === '敵足軽撃破' ? '敵の足軽を倒した' : label === '敵侍撃破' ? '敵の侍を倒した' : label === '側面攻撃成功' ? '' : label;
          if (text && (!this.def.bannerAllowed || this.def.bannerAllowed(this, text))) this.hud.bark(roughPeople(text));
        }
      }
      // 大きな働きの直後は、上役がひと言かける（一分に一度まで）
      const bi = BATTLES[this.index], boss = bi && bi.boss;
      // 下知を守り通した褒美には、上役の一言を必ず添える
      // 信長で遊ぶ時は、上役（足軽の時の上役）が主君を褒める形にする
      // 褒める声は声の届く所（三十五歩）にいる上役だけ。遠い本陣の大将の名では言わせず、組頭が言う（11/6 鳥取の頼み・共通の係）
      const nearBoss = (name) => {
        if (this.G.lord) return '近習';
        if (!name) return '組頭';
        const P = this.player.u.pos;
        const u = this.army.units.find((x) => x.alive && x.name === name && x.team === this.player.u.team);
        return u && (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < 1225 ? name : '組頭';
      };
      if (diff > 0 && boss && /下知を守/.test(label || '')) this.after(1.2, () => this.say(nearBoss(boss.replace(/^.*\s/, '')), this.G.lord ? '殿、お見事な采配にござる' : 'よう下知を守った。それでこそ武者じゃ', 2.5));
      else if (diff >= 15 && boss && !this.over && this.stats.kills > 0 && (this.praiseT ?? -99) + 60 < this.t) {
        this.praiseT = this.t;
        const who = this.G.lord ? '近習' : nearBoss(this.flags.bossName || boss.replace(/^.*\s/, ''));   // flags.bossName：その場の上役（本能寺では森蘭丸など）
        this.after(1.4, () => { if (!this.over) this.say(who, voice(this, this.G.lord ? 'praiseLord' : 'praise'), 2); });
      }
    }
    return diff;
  }

  violation(reason, scold) {
    this.award((t) => t.violations.push(reason), `命令違反：${reason}`);
    this.violPend = { t: this.t };
    // 叱りの言葉が決まっていなければ、上役がその場で理由を言って叱る（なぜ減ったかがその場で分かる）
    if (!scold) { const bi = BATTLES[this.index]; if (bi && bi.boss && (this.scoldT ?? -99) + 15 < this.t) { this.scoldT = this.t; scold = this.G.lord ? ['近習', `殿、${reason}は、御下知に背きまする`] : [bi.boss.replace(/^.*\s/, ''), `${this.G.name}、勝手をするな！　${reason}は下知に背くぞ`]; } }
    if (scold) {
      this.say(scold[0], scold[1], 3.5);
      // 叱る上役がこちらを見ている事が分かるように：上役がこちらへ向き直り、戦っていなければ目がそちらへ向く
      const P = this.player.u.pos;
      const who = this.army.units.find((u) => u.alive && u.team === 0 && !u.isPlayer && u.name && (u.name === scold[0] || u.name.endsWith(scold[0])));
      if (who && Math.hypot(who.pos.x - P.x, who.pos.z - P.z) < 80) {
        who.heading = Math.atan2(P.x - who.pos.x, P.z - who.pos.z);
        if (!this.player.lock && !(this.player.inCombatT > 0)) this.player.cine = { x: who.pos.x, z: who.pos.z, t: 0.9 };
      }
    }
  }

  groupAlive(g) { return g.count > 0 && !g.routed; }

  distTo(p) { const u = this.player.u.pos; return Math.hypot(p.x - u.x, p.z - u.z); }
  // 敵の新手・待ち伏せが、目の前の何もない所から湧かないように：
  //   出る所がカメラから 60m 内で画面に入る（または 28m 内）なら、見えない所（画面の外か 60m より遠く）まで出る所をずらし、
  //   そこから元の持ち場へ駆けて来させる。ずらす時は、その向きから鬨の声・土煙と「どちらから来る」の知らせで接近を分からせる
  //   軽い兵を本物に替えた隊（wake・合戦の備の兵）は、見えている軽い兵の場所に立つのでずらさない。戦の定義は g.noGuard で外せる
  guardSpawn(g, list) {
    // 味方の新手（備の軽い兵が本物に替わる等）も、敵と同じく目の前に突然湧かせない。
    // 自分の供回り（makeSquad・makeTomo の isPlayerSquad・isTomo）はすぐ後ろに付くのが前提なのでそのまま
    if (this.t < 1 || this.over || g.noGuard || !this.player || g.isPlayerSquad || g.isTomo) return list;
    // 部隊の軽い兵を本物へ替える時は、既に見えていた兵を同じ場所で引き継ぐ。
    // 新手として遠くへ移すと、近くの敵が減り、部隊の中心も急に飛んでしまう。
    if (g.butai && g.butai.light) return list;
    if (g.name === '備の兵' || g.name === '陣の者' || g.name === '本陣の旗本') return list;
    const cam = this.camera; if (!cam) return list;
    // 出る所の真ん中（持ち場か、置き場を決めた兵の真ん中）と広がり
    let cx = 0, cz = 0, k = 0;
    for (const s of list) if (s.o && s.o.x != null) { cx += s.o.x; cz += s.o.z; k++; }
    if (k) { cx /= k; cz /= k; } else { cx = g.anchor.x; cz = g.anchor.z; }
    const n = list.reduce((a, s) => a + s.n, 0);
    const rad = 3 + Math.min(14, Math.sqrt(n) * 1.3);
    cam.updateMatrixWorld(); this.projView.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.projView);
    const c = cam.position, sph = this._gsS || (this._gsS = new THREE.Sphere());
    const hidden = (x, z) => {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d >= 62 + rad) return true;
      if (d < 28 + rad) return false;
      sph.center.set(x, this.world.heightAt(x, z) + 1, z); sph.radius = rad + 2;
      return !this.frustum.intersectsSphere(sph);
    };
    if (hidden(cx, cz)) return list;
    // 見えない所を探す：元の所から離れる向き（カメラから外へ）を先に、近い所から
    const L = (this.world.def.moveLim || 176) - 4, away = Math.atan2(cx - c.x, cz - c.z);
    const cross = (ax, az, bx, bz) => (this.army.structs || []).some((s) => s.alive && s.seg && segX(ax, az, bx, bz, s.seg));
    // 隠れていても、堂の中や急斜面には出さない。全員の並びと兵の半径を確かめる。
    const canStand = (x, z) => {
      if (Math.abs(x) > L || Math.abs(z) > L || !this.world.walkable(x, z)) return false;
      for (const w of this.army.solids || []) {
        if (x < w.x0 - 1.3 || x > w.x1 + 1.3 || z < w.z0 - 1.3 || z > w.z1 + 1.3) continue;
        if (w.k === 'r') {
          const dx = x - w.x, dz = z - w.z;
          if (Math.abs(dx * w.c - dz * w.s) < w.hw + 1.3 && Math.abs(dx * w.s + dz * w.c) < w.hd + 1.3) return false;
        } else return false;
      }
      return true;
    };
    const slots = [];
    for (let i = g.units.length; i < g.units.length + n; i++) slots.push(g.slotPos(i, g.units.length + n));
    let best = null, bestFar = null;
    // 12/24：全員をずらすので、元の持ち場まで真っすぐ歩けない所（川向こう・崖・堀の外）は選ばない。歩ける所が無い時だけ前の選び方・前の出し方（始めのコマの兵だけ）に戻す
    //   （今福 act 100秒：12人が鯰江川の向こう (-110,47) に出て四十秒そこから動けなかった）
    const reach = (x, z) => {
      const m = Math.ceil(Math.hypot(x - cx, z - cz) / 2);
      for (let i = 0; i < m; i++) { const px = x + (cx - x) * i / m, pz = z + (cz - z) * i / m; if (!this.world.walkable(px, pz) || this.world.waterDepthAt?.(px, pz) > 0.6) return false; }
      return true;
    };
    // K435（?k1225rs=1）：ずらした所から元の所まで真っすぐの道に、建物・塀の当たり（army.solids）が無いか。選びかけた所だけを照らす
    const lineFree = (x, z) => {
      const S = this.army.solids || [], m = Math.ceil(Math.hypot(x - cx, z - cz) / 1.2);
      for (let i = 1; i < m; i++) { const px = x + (cx - x) * i / m, pz = z + (cz - z) * i / m;
        for (const w of S) { if (w.playerOnly || px < w.x0 || px > w.x1 || pz < w.z0 || pz > w.z1) continue;
          if (w.k === 'r') { const dx = px - w.x, dz = pz - w.z; if (Math.abs(dx * w.c - dz * w.s) < w.hw + 0.3 && Math.abs(dx * w.s + dz * w.c) < w.hd + 0.3) return false; } else return false; } }
      return true;
    };
    // 11/3 kaito AV8「敵が横や後ろから湧くのはおかしい」：敵の新手は、本人から見て元の出る所と同じ向き（奥）へだけずらす。
    //   横・後ろへ回して出さない（見つからなければ、その向きのもっと奥から駆けて来る）
    const PP = this.player.u.pos, foeG = g.team !== this.player.u.team, bx = cx - PP.x, bz = cz - PP.z, bl = Math.hypot(bx, bz) || 1;
    const sameWay = (x, z) => { const ax = x - PP.x, az = z - PP.z; return (ax * bx + az * bz) > 0.8 * bl * Math.hypot(ax, az); };
    for (const r of foeG ? [20, 30, 42, 56, 72, 90, 110, 130] : [20, 30, 42, 56, 72, 90]) {
      for (const da of foeG ? [0, 0.35, -0.35, 0.7, -0.7] : [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
        const x = cx + Math.sin(away + da) * r, z = cz + Math.cos(away + da) * r;
        if (Math.abs(x) > L || Math.abs(z) > L || !hidden(x, z) || cross(x, z, cx, cz)) continue;
        if (foeG && !sameWay(x, z)) continue;
        // 任務へ寄せる物見は、出る所を隠す時も通じる道と到着の距離を守る。
        if (g.spawnPointOK && !g.spawnPointOK(x, z)) continue;
        // 11/18 レ三（小牧 act bot：味方の新手が見えない壁の外 z=127 に湧き一息で壁へ飛んだ）：戦の reserveBound（置けない所・壁の外）の外へは隠し先にしない
        // 12/05 クラウドか（小牧の持ち主の連絡帳 08:35）：本能寺・志賀・山崎・根来・樫井・野田福島は reserveBound を戦の def の上だけに書き world に無く、
        //   ずらした出所が壁・川・戦場の端の外へ出ていた→ world に無い時は戦の def の境を見る（全戦共通で一度に）
        { const rb = this.world.def.reserveBound || this.def.reserveBound; if (rb && !g.isPlayerSquad) { const q = rb({ x, z }); if (!q || Math.abs(q.x - x) > 0.5 || Math.abs(q.z - z) > 0.5) continue; } }
        const far = K1224GS && !k && !reach(x, z); if (far && bestFar) continue;
        if (k ? !list.every((s) => !s.o || s.o.x == null || canStand(s.o.x + x - cx, s.o.z + z - cz)) : !slots.every((p) => canStand(p.x + x - cx, p.z + z - cz))) continue;
        if (far) { bestFar = { x, z }; continue; }
        // K435 本能寺：『御所の門の守り』が御所の内へずらされ、塀の向こうの持ち場へ歩けず一点に重なって立った。塞がる所しか無い時は前の出し方
        if (K1225RS && K1224GS && !k && !lineFree(x, z)) { if (!bestFar) bestFar = { x, z }; continue; }
        best = { x, z }; break;
      }
      if (best) break;
    }
    const near = !!best; if (!best) best = bestFar;
    if (!best) return list;
    const dx = best.x - cx, dz = best.z - cz;
    // 持ち場はそのまま（ずらした所から歩いて来る）。置き場を決めた兵も同じだけずらす
    if (!k) { const a0 = { ...g.anchor }; g.anchor = { x: a0.x + dx, z: a0.z + dz }; this.after(0, () => { if (g.anchor.x === a0.x + dx && g.anchor.z === a0.z + dz) g.anchor = a0; }); }
    const out = list.map((s) => (s.o && s.o.x != null ? { ...s, o: { ...s.o, x: s.o.x + dx, z: s.o.z + dz } } : s));
    // 12/24 kaito2：一コマ二人ずつ出す組（units.js queueSpawn）は、上の持ち場のずらしが次のコマに戻るため、始めの二人だけが隠れた所に出て、残りは見える元の持ち場に出ていた。
    //   持ち場（g.anchor）は今まで通り一コマで戻し、並べる時だけ使う出す所を一覧に添える（units.js spawnSteps がこの一覧の兵を出し切るまで使う）。
    //   持ち場を長くずらさないので、途中で組が消えても・戦が終わっても・やり直しても・次のずらしが来ても、戻し忘れが無い。?k1224gs=0 で前
    if (K1224GS && !k && near) out.spawnAt = { ...g.anchor };
    // 駆けて来る（着くまで少し速く）
    const sp0 = g.speed; g.speed = Math.max(sp0, 3.3); this.after(Math.hypot(dx, dz) / 3.3 + 2, () => { g.speed = sp0; });
    // 接近の知らせ：その向きから鬨の声と土煙、少し遅れて「どちらから来る」
    this.army.play('toki', best, 1.5);
    if (n >= 8) this.army.play('tramp', best, 1.2);
    if (!(this.world.rainLevel > 0.4)) { this.world.dustCloud(best.x, best.z, n >= 10); this.world.dustCloud(best.x + dz * 0.1, best.z - dx * 0.1, false); }
    // 11/21 K365 クラウド34：前夜・目覚めの章（戦の前）は『〇〇から味方が来るぞ』を言わない（茶会の34秒・目覚めの133秒に出ていた）
    if ((this.approachSaid ?? -99) + 8 < this.t && !this.flags.beforeWar && this.flags.k15stage !== 'zenya' && this.flags.k15stage !== 'shizuka') {
      this.approachSaid = this.t;
      const P = this.player.u, a = Math.atan2(best.x - P.pos.x, best.z - P.pos.z) - (P.heading || 0);
      const w = Math.atan2(Math.sin(a), Math.cos(a));
      const dir = Math.abs(w) < 0.6 ? '前' : Math.abs(w) > 2.4 ? '後ろ' : w > 0 ? '左手' : '右手';
      const who = g.team === this.player.u.team ? '味方' : '敵';
      this.after(0.8, () => { if (!this.over) this.bark(`${dir}から${who}が来るぞ！`, true); });
    }
    return out;
  }

  // 左右の定位（カメラの右が +1）
  panAt(p) {
    const c = this.camera.position;
    const dx = p.x - c.x, dz = p.z - c.z;
    const d = Math.hypot(dx, dz) || 1;
    // 戦の側の音（army.play）は、遠さの分だけ遅れて、こもって届く（audio.js の withPan が使う）
    if (this.sndName) {
      // カメラの向きと比べて、後ろの音か
      const fx = Math.sin(this.player.yaw), fz = Math.cos(this.player.yaw);
      farNext(d, Math.max(0, -(dx * fx + dz * fz) / d), p, c, this.world, WIND_STATE, this.sndName);
    }
    const yaw = this.player.yaw;
    const rx = -Math.cos(yaw), rz = Math.sin(yaw);
    return ((dx * rx + dz * rz) / d) * 0.7;
  }

  // 称号（その場で得られるもの）
  grantTitle(id) {
    const G = this.G;
    if (!TITLES[id] || G.titles.includes(id)) return;
    G.titles.push(id);
    this.hud.toast(0, `称号「${TITLES[id].name}」`);
    sfx('flute', 0.6);
  }

  volumeAt(p) {
    const c = this.camera.position;
    const d = Math.hypot(p.x - c.x, p.z - c.z);
    // 大きな音（鉄砲・法螺・太鼓・鬨の声・騎馬の地鳴り）は遠くまで届く。遠いほどゆるやかに小さく
    const R = FAR_SOUND[this.sndName];
    if (R) return d > R * 9 ? 0 : 1 / (1 + Math.pow(d / R, 1.35));
    return Math.max(0, 1 - d / 55) ** 1.5;
  }

  // 戦術マップで選んだ地点へ組を向かわせる
  commandMoveTo(pt) {
    if (!this.squad.some((s) => s.alive)) return;
    if (cmdTier(this) < 2) return;
    this.ack('move');
    for (const g of this.player.selectedGroups()) {
      const before = snapOf(g);
      g.focus = null;
      g.order = 'move'; g.dest = { x: pt.x, z: pt.z }; g.speed = 4.0;
      g.facing = Math.atan2(pt.x - g.center().x, pt.z - g.center().z);
      g.onArrive = (gg) => { gg.order = 'hold'; gg.aggro = 7; };
      for (const u of g.units) u.aiT = 0;
      this.relayOrder(g, 'move', before);
    }
    this.say(this.G.name, 'あそこまで進め！', 2);
    sfx('taiko', 0.35);
  }

  // 12/28 kaito2 文句の束7 (4) C（始まりの画面を味方の長柄が縦に切る・10 件 10 戦）：戦ごとの makeSquad の置き場と向きが本人の向きと合わず（手取川＝組の向き 0・本人 3.0）、
  //   組が本人の周りとカメラ（後ろ 4.4m）の間にこちら向きで立ち、立てた長柄がカメラの前の扇に入っていた（手取川 5 人／20）。開戦の前（一コマも描く前）に一度だけ、
  //   「ついて来い」の号令（player_command.js）と同じ持ち場＝本人の後ろ 7m（弓・鉄砲 9.5m・騎馬 8m）・本人と同じ向きへ並べ直す。持ち場の一つでも歩けない・壁越し・段差 2.5m 超なら、その組は戦の置いたまま。
  //   ?try=1 か ?mk1228h=1 の時だけ（?mk1228h=0 で前）。物差し prototype/tools/mk7_hajime.mjs
  squadBehindAtStart() {
    const P = this.player, u = P?.u; if (!u || !this.squadGroups?.length || this.t > 0.5) return 0;
    const h = P.yaw ?? u.heading, W = this.world, tmp = { x: 0, z: 0 }; let moved = 0;
    const why = this._mk1228hWhy = [];   /* 物差し mk7_hajime.mjs が読む＝どの守りで外れたか */
    for (const g of this.squadGroups) {
      if (g.order !== 'follow' || !g.anchor || g.formation === 'ring' || Math.hypot(g.anchor.x - u.pos.x, g.anchor.z - u.pos.z) > 14) { why.push(g.order !== 'follow' ? 'order:' + g.order : !g.anchor ? 'anchor無' : g.formation === 'ring' ? 'ring' : '遠' + Math.hypot(g.anchor.x - u.pos.x, g.anchor.z - u.pos.z).toFixed(0)); continue; }
      const us = g.units.filter((o) => o.alive && !o.mounted === (g.kind !== 'cavalry')); if (!us.length || us.length !== g.units.filter((o) => o.alive).length) { why.push('乗り混じり' + us.length + '/' + g.units.length); continue; }
      const back = g.kind === 'bow' || g.kind === 'gun' ? 9.5 : g.kind === 'cavalry' ? 8 : 7;
      const a0 = { x: g.anchor.x, z: g.anchor.z }, f0 = g.facing;
      /* 12/28 四本目（?mk1228h2=0 で三本目まで）：真後ろが塞がる戦（三方ヶ原＝浜松城の門の内壁・志賀と信貴山＝崖）は、前のままカメラと本人の間に組が立ち長柄が画面を縦に切る（三方ヶ原 扇 10／20）。真後ろが駄目なら、同じ守りを通る本人の左右（カメラの扇の外）を順に試す。横の持ち場は一人でも扇に入るなら採らない */
      const cands = MK1228H2 ? [[0, back], [-8, 8], [8, 8], [-9, 3], [9, 3], [-12, 5], [12, 5], [-15, 2], [15, 2]] : [[0, back]];
      const sh = Math.sin(h), ch = Math.cos(h), camB = u.mounted ? 6.2 : 4.4, cx = u.pos.x - sh * camB, cz = u.pos.z - ch * camB;
      let to = [], ok = false, why0 = null;
      for (let ci = 0; ci < cands.length && !ok; ci++) {
      const lat = cands[ci][0], bk = cands[ci][1];
      g.anchor.x = u.pos.x - sh * bk + ch * lat; g.anchor.z = u.pos.z - ch * bk - sh * lat; g.facing = h;
      to = []; ok = true;
      for (const o of us) {
        const q = g.slotPos(o.slot, g.initial, tmp), x = q.x, z = q.z, y = W.heightAt(x, z);
        /* 12/28 二本目：高さの差 2.5m の守りは坂の戦（金ヶ崎 2.6・志賀 2.8・信貴山 -2.6）を僅かの差で外していた。坂は良く、崖（1.5m 歩いて 1.2m 超の段）と 6m 超だけ外す */
        let gake = Math.abs(y - u.pos.y) > 6; for (let k = 1, n = Math.ceil(Math.hypot(x - u.pos.x, z - u.pos.z) / 1.5), py = u.pos.y; k <= n && !gake; k++) { const cy = W.heightAt(u.pos.x + (x - u.pos.x) * k / n, u.pos.z + (z - u.pos.z) * k / n); if (Math.abs(cy - py) > 1.2) gake = true; py = cy; }
        /* 12/28 三本目：持ち場が戦場の端（world.def.moveLim）の外か水の帯（world.def.water）の中だと、units.js _unitStep が毎コマ岸へ留め、組が本人の 2m 後ろ＝カメラの前に一列で立つ（比叡山：本人 x=195・琵琶湖の岸 197。扇 0 と出るのに絵は柄 十二本）。端の外・水の中は並べ直さない */
        const wt = W.def?.water, hashi = Math.max(Math.abs(x), Math.abs(z)) > (W.def?.moveLim || 176) - 0.5 || (!!wt && x > wt.x - 1 && x < (wt.x2 ?? Infinity) + 1);
        const cf = (x - cx) * sh + (z - cz) * ch, cr = (x - cx) * ch - (z - cz) * sh, ougi = ci > 0 && cf > 0.2 && cf < 14 && Math.abs(cr) < cf * 1.15 + 1.5;   /* 携帯の横長は視野の半分が 45 度ほど */
        if (hashi || ougi || !W.walkable(x, z, y) || gake || this.army.wallBetween(u.pos, -1, { x, y, z })) { ok = false; if (!ci) why0 = hashi ? '端' : !W.walkable(x, z, y) ? '歩けない' : gake ? '崖' + (y - u.pos.y).toFixed(1) : '壁' + this._mk1228hKabe(u.pos, x, z); break; }
        to.push(x, y, z);
      }
      if (ok && ci) why.push('横' + lat);
      }
      if (!ok) { g.anchor.x = a0.x; g.anchor.z = a0.z; g.facing = f0; why.push(why0); continue; }
      us.forEach((o, i) => { o.pos.x = to[i * 3]; o.pos.y = to[i * 3 + 1]; o.pos.z = to[i * 3 + 2]; o.heading = h; if (o.mesh) { o.mesh.position.set(o.pos.x, o.pos.y, o.pos.z); o.mesh.rotation.y = h; } });
      moved++; why.push('並べた' + us.length);
    }
    if (!this.squadGroups.length) why.push('組無');
    return moved;
  }

  /* 物差し用：本人と持ち場の間を塞ぐ柵・塀の名と持ち主（team）と本人からの離れ。開戦の一度だけ */
  _mk1228hKabe(p, x, z) {
    const rX = x - p.x, rZ = z - p.z;
    for (const s of this.army.structs || []) {
      const g = s.seg; if (!g || !s.alive || s.opened) continue;
      const sX = g[2] - g[0], sZ = g[3] - g[1], den = rX * sZ - rZ * sX; if (Math.abs(den) < 1e-9) continue;
      const qx = g[0] - p.x, qz = g[1] - p.z, hu = (qx * sZ - qz * sX) / den, hv = (qx * rZ - qz * rX) / den;
      if (hu >= 0 && hu <= 1 && hv >= 0 && hv <= 1) return '(' + (s.name || s.type || '?') + '・team' + s.team + '・' + (hu * Math.hypot(rX, rZ)).toFixed(1) + 'm)';
    }
    return '(内壁)';
  }

  // 自分の組を編成
  makeSquad(center, facing, list) {
    const flag = this.G.aijirushi || 'ichimonji';
    // 本人の馬印は本人の背に付けず、組の徒の一人（馬印持ち）に持たせる。一度だけ（組を組み直した時に、まだ持つ者がいなければ）
    let umaLeft = this.player?.u?.look?.uma && !this.squad.some((u) => u.alive && u.look?.uma) ? this.player.u.look.uma : null;
    const lead = 1 + 0.08 * (this.G.stats.lead - 1);   // 陣羽織の効き目は、下の組の士気（+5）で出す
    const assigned = new Set(this.squad.filter((u) => u.roster).map((u) => u.roster.id));
    const roster = (this.G.roster || []).filter((r) => r.alive && !r.sitOut && !assigned.has(r.id)).sort((a, b) => Number(!!b.nagaya) - Number(!!a.nagaya));
    // 城下・出陣の前で決めた組の中身（G.kumi）があれば、戦の定義の決め打ちより優先する（侍大将の試しは除く）
    const explicit = list.some((s) => s.members);
    const km = this.G.trialStep >= 3 || explicit ? null : kumiList(this.G, list.reduce((a, s) => a + (s.n || 0), 0));
    if (km) list = km;
    // K598：討たれて補充していない直属兵の分だけ組を減らす（問屋で雇い直せば戻る・一つの戦で一度）
    if (!explicit && !this._chokuCut) { this._chokuCut = true; list = chokuCut(this.G, list); }
    // 馬を置かない戦（def.noHorse：本能寺の変。寺の中で戦う）：騎馬の組は徒の槍に替える
    if (this.def.noHorse) list = list.map((s) => (s.kind === 'cavalry' ? { ...s, kind: 'spear' } : s));
    // 侍大将で出た時は、戦の定義が組を作っても10人まで（あとで鉄砲・騎馬の10人を足して20人）
    if (this.G.trialStep >= 3 && !this.ready) {
      if (this._samBudget == null) this._samBudget = 10;
      list = list.map((s) => { const n = Math.min(s.n || 0, this._samBudget); this._samBudget -= n; return { ...s, n }; });
    }
    if (!explicit) list = k1842Squad(this, list);   // K1842 能力カードの動員：始まりの組だけ二割多く
    for (const spec of list) {
      if (!spec.n) continue;
      const g = this.army.addGroup({ team: 0, faction: this.G.lordFaction || scenario().faction, order: 'follow', formation: this.G.rank >= 2 && this.G.kumi?.formation === 'column' ? 'column' : 'line', facing, anchor: { ...center }, isPlayerSquad: true, dmgMult: lead, aggro: 8, spacing: 1.6 });
      g.kind = spec.kind;
      g.fire = true;
      // 上役に尊敬されているほど、自分の組の士気が上がる（人間関係を戦に効かせる。既定の尊敬40を基準に）
      const bi0 = BATTLES[this.index], relR = bi0 && bi0.rel ? relOf(this.G, bi0.rel) : null;
      g.morale = Math.min(100, 90 + (this.G.stats.lead - 1) * 3 + (this.G.equip.coat ? 5 : 0) + (this.G.feast ? 10 : 0) + (relR ? Math.round((relR.respect - 40) * 0.25) : 0));
      // 組の種類：spear（槍）・bow（弓）・gun（鉄砲。二段で入れ替わる）・cavalry（騎馬）
      if (spec.ranks) g.ranks = spec.ranks;
      const type = { bow: 'bow', gun: 'gun', cavalry: 'cavalry' }[spec.kind] || 'ashigaru';
      const pool = roster.filter((r) => !assigned.has(r.id));
      const matching = pool.filter((r) => shitaKind(this.G, r) === spec.kind).sort((a, b) => Number(!!b.nagaya) - Number(!!a.nagaya) || Number(!!this.G.kumi?.orders?.[b.id]) - Number(!!this.G.kumi?.orders?.[a.id]));
      const mine = spec.members || (km ? [...matching, ...pool.filter((r) => !matching.includes(r) && !r.nagaya && !this.G.kumi?.orders?.[r.id])].slice(0, spec.n) : matching.slice(0, spec.n));
      for (const r of mine) assigned.add(r.id);
      const spawnList = [];
      for (let i = 0; i < spec.n; i++) {
        const uo = umaLeft && type === 'ashigaru' ? { flag: null, uma: umaLeft, weapon: 'none', dmg: 0 } : { flag };
        if (uo.uma) umaLeft = null;
        spawnList.push({ type, n: 1, o: { ...uo, face: mine[i]?.face } });
      }
      const units = this.army.spawn(g, spawnList);
      units.forEach((u, i) => {
        u.isSub = true;
        // 名簿の者を割り当てる。古参ほど強い
        const r = mine[i];
        const vet = r ? Math.min(3, r.battles + (r.drill || 0)) : 0;
        // 初めての組（組頭候補）は選りすぐりの兵を預ける。最初の組をすぐ失わないように
        const first = this.G.rank <= 1 ? 1.3 : 1;
        u.hp = u.maxHp = u.maxHp * 1.15 * (1 + 0.08 * vet) * first;
        u.dmg *= 1 + 0.08 * vet;
        u.kills = 0;
        if (r) { u.name = r.name; u.roster = r; }
      });
      // 副頭：組でいちばん古参の者（五人より多い組だけ）。生きていれば、自分が離れても組をまとめる（updateFuku）
      if (units.length >= 5 && !this.squadGroups.some((q) => q.fuku)) {
        const fu = units.reduce((a, u) => ((u.roster ? u.roster.battles || 0 : -1) > (a.roster ? a.roster.battles || 0 : -1) ? u : a), units[0]);
        g.fuku = fu; fu.fuku = true;
        // 「（離れても組が崩れにくい）」の説明の括弧は出さない（五1・11/6 志賀の頼み）
      }
      this.squad.push(...units);
      this.squadGroups.push(g);
      // 号令先を示す輪（待て・前進・槍衾・退け のとき）と、選択中の組を示す輪
      this.makeSquadRings(g);
    }
    if (this.squadGroups.length > 1) this.after(20, () => this.hint('bows'));
    if (this.G.feast) { this.after(3, () => this.bark('振る舞いの酒が効いて、組は意気盛んだ')); this.G.feast = false; }
    this.after(30, () => this.hint('roster'));
    this.after(55, () => this.hint('alt'));
    // 弓の射程と、前進先の予告を示す輪
    this.bowRing = this.ring(0, 0, 34, 0x9ab0c8, 0.3); this.bowRing.visible = false;
    this.moveRing = this.ring(0, 0, 2.4, 0xece4d2, 0.4); this.moveRing.visible = false;
  }

  // 初めの組も補充の組も、登録時に同じ輪をそろえる。
  makeSquadRings(g) {
    g.orderRing = this.ring(0, 0, 2.4, 0xc2a25a, 0.5);
    g.orderRing.visible = false;
    g.selRing = this.ring(0, 0, 3.4, 0xd8b04a, 0.3);
    g.selRing.visible = false;
  }

  // 供を出す：一人ずつ名簿（G.tomo）の者。身分で連れて行ける数が決まる。討たれたら戦の後に名簿から外す（main.js）
  makeTomo() {
    const T = tomoAlive(this.G).slice(0, tomoCap(this.G));
    if (!T.length) return;
    const P = this.player.u, h = P.heading || 0;
    const g = this.army.addGroup({ team: 0, faction: this.G.lordFaction || scenario().faction, name: '供', order: 'follow', formation: 'line', facing: h,
      anchor: { x: P.pos.x - Math.sin(h) * 2.4, z: P.pos.z - Math.cos(h) * 2.4 }, noAI: true, noRout: true, aggro: 7, spacing: 1.4, width: 3, morale: 100 });
    g.kind = 'tomo'; g.isTomo = true; g.fire = true;
    for (const t of T) {
      const td = TOMO[t.kind] || TOMO.yarimochi;
      const [u] = this.army.spawn(g, [{ type: td.type, n: 1, o: { flag: null } }]);
      u.tomo = t; u.isTomo = true; u.name = t.name; u.kills = 0;
      // 古参ほど強い（戦歴一つにつき 8%、三つまで）
      const vet = Math.min(3, t.battles || 0);
      u.hp = u.maxHp = u.maxHp * 1.25 * (1 + 0.08 * vet);
      u.dmg *= 1 + 0.08 * vet;
      // 名のある配下（kaito 11/11 要件20）：性格・負傷・組頭への昇格。名簿の者に足す印だけ（保存の形は触らない）
      if (!t.trait) t.trait = ['standard', 'bold', 'wary', 'veteran'][Math.floor(Math.random() * 4)];
      if (t.trait === 'bold') { u.dmg *= 1.1; u.maxHp *= 0.95; u.hp = u.maxHp; }
      else if (t.trait === 'wary') { u.maxHp *= 1.1; u.hp = u.maxHp; }
      else if (t.trait === 'veteran') { u.hp = u.maxHp = u.maxHp * (1 + 0.04 * vet); }
      if (t.wound) { u.hp = u.maxHp = u.maxHp * 0.85; u.dmg *= 0.92; }   // 前の戦の傷が残る
      if (tomoPromote(t)) { u.isKumigashira = true; u.hp = u.maxHp = u.maxHp * 1.15; u.dmg *= 1.1; }
      // 性格を恐れの増え方・戻り方（army_morale の temper）と恐れの動き（lethal.js）につなぐ。組頭は古参の落ち着き
      u.temper = u.isKumigashira ? 'vet' : { standard: 'std', bold: 'hot', wary: 'coward', veteran: 'vet' }[t.trait] || 'std';
      this.tomoUnits.push(u);
    }
    this.tomoGroup = g;
    this.after(6, () => this.bark(`供の${T.map((t) => t.kumigashira ? tomoRoleName(t) + 'の' + t.name : t.name).join('・')}が後ろに付き従う`));
  }

  // 11/21 cloud-19（司令塔の決め②・docs/status/rank_diff_c19.md）：野戦で本人が騎乗の時は、騎馬の供（足軽大将 二騎・侍大将 三騎・その上 四騎）が
  //   本人の脇に付いて走り、先に当たる（army_retinue.js の供の判断＝主に斬りかかる敵を先に討つ・主の身の回りに立つ）。名簿の供とは別の名無しの騎馬。
  //   前は騎乗の本人が徒の組より先に敵の中へ一人で駆け込み、囲まれて倒れた（根来・長久手 二・真田丸・道明寺・設楽原・武田 d12〜d15）。敵は変えない
  makeHorseTomo() {
    const P = this.player;
    if (!P || !P.canRide || !P.mounted) return;
    const n = Math.max(2, Math.min(4, (P.step || 2)));
    const u0 = P.u, h = u0.heading || 0;
    const g = this.army.addGroup({ team: 0, faction: this.G.lordFaction || scenario().faction, name: '騎馬の供', order: 'follow', formation: 'line', facing: h,
      anchor: { x: u0.pos.x - Math.sin(h) * 4, z: u0.pos.z - Math.cos(h) * 4 }, noRout: true, aggro: 8, seekRange: 10, spacing: 3, width: n, morale: 100 });
    g.kind = 'tomo'; g.isTomo = true; g.horseTomo = true;
    // 12/3 H5（youken「騎馬武者に旗印が無い」）：騎馬の供は flag: null で背が空だった。並の騎馬と同じ家の指物を背負わせる（形・材質は共有）。?h5=0 で前
    this.army.spawn(g, [{ type: 'cavalry', n, o: typeof location !== 'undefined' && /[?&]h5=0/.test(location.search) ? { flag: null } : {} }]);
    for (const u of g.units) { u.isTomo = true; u.hp = u.maxHp = u.maxHp * 1.2; }
    this.horseTomoGroup = g;
    // 半秒ごとに、本人の向きの左右五〜八 m を持ち場にする（『ついて来い』は組だけの動きなので、持ち場を本人に付けて走らせる）。
    //   本人が馬を降りた・戦が終わった時はやめる。斬り合いは持ち場の内（seekRange 10）で
    // 12/27 21時 クラウド諏訪原 K1227SW12（act bot --mobile 2111 信長で出陣 96〜137秒：騎馬の供が ord=attack のまま (0,21) に四十秒「着いて待つ」＝
    //   半秒ごとの持ち場の付け直しが一度の「数0・崩れ」（眠らせ・総懸かりの崩れの印など）で止まり、二度と本人に付かなかった）：
    //   一人でも生きている間は付け直しを続け、数0・崩れの間だけ休む。?k1227ht=0 で前
    const K1227HT = !(typeof location !== 'undefined' && /[?&]k1227ht=0\b/.test(location.search));
    const tick = () => {
      if (this.over || (K1227HT ? !g.units.some((x) => x.alive) : (!g.count || g.routed))) return;
      if (K1227HT && (!g.count || g.routed)) { this.after(0.5, tick); return; }
      const p = this.player?.u;
      if (p?.alive) {
        const hh = p.heading || 0, side = 6.5;
        g.order = 'hold'; g.facing = hh;
        g.anchor = { x: p.pos.x - Math.sin(hh) * 2, z: p.pos.z - Math.cos(hh) * 2 };
        g.width = Math.max(g.count, 2); g.spacing = (side * 2) / Math.max(1, g.count - 1);
      }
      this.after(0.5, tick);
    };
    g.order = 'hold'; this.after(0.5, tick);
  }

  // 稽古相手：ゆっくり打ちかかってくる（受け流しの練習用。傷は浅い）
  sparring(x, z) {
    const g = this.army.addGroup({ team: 1, faction: 'oda', order: 'attack', seekRange: 7, noRout: true, anchor: { x, z }, facing: Math.PI });
    const u = this.army.addUnit(g, { type: 'ashigaru', x, z, flag: null, name: '古参の八助', armor: 0x5a4a38, lace: 0x7a6a44 });
    u.noTarget = true; u.noHead = true;
    u.hp = u.maxHp = 99999; u.dmg = 1.5; u.windup = 0.95; u.cdBase = 2.4;
    // 稽古相手は、自分から寄って来た時だけ打ちかかる（初めの話の最中に後ろから突かれないように）
    g.order = 'hold'; g.seekRange = 0; this.sparG = g;
    return u;
  }

  // 藁人形（試し突き用）
  dummy(x, z, facing = 0) {
    const g = this.army.addGroup({ team: 1, faction: 'oda', order: 'hold', aggro: 0, noRout: true, anchor: { x, z }, facing });
    const u = this.army.addUnit(g, { type: 'dummy', x, z, heading: facing, flag: null, armor: 0x9c8a5a, lace: 0x7a6a44, hat: 'none', weapon: 'none' });
    u.noTarget = true;
    u.noHead = true;
    return u;
  }

  // ---------------- 各種フック ----------------
  onKill(v, k) {
    // 敵の武将を味方に横取りされない：自分が命の三分の一より多く削っていれば、止めを刺したのが味方でも自分の手柄（11/2 tarapon さん）
    if ((v.type === 'busho' || this.def.heroAssist) && k && !k.isPlayer && this.player.u.alive && v.team !== this.player.u.team && (v.heroDmg || 0) >= (v.maxHp || 1) / (v.type === 'busho' ? 3 : 4)) k = this.player.u;
    // 01/01 K0101AS（kaito「任務は本人がやらないと進まない」）：軽い戦の討つ段（needHand 'light'）は、本人が当てて八秒の内に倒れた敵を本人の討ちに数える
    //   （前は味方がとどめを刺すと本人の討0のまま段が済んだ）。味方の助太刀は止めない・当てていない敵は数えない。?k0101as=0 で前
    if (k && !k.isPlayer && v.team !== this.player?.u?.team && !v.civ && !v.isStruct && v.type !== 'dummy' && this.flags.dp?.cur?.s?.needHand === 'light'
      && this.player.u.alive && v.heroHitAt != null && this.t - v.heroHitAt <= 8) { this._k0101as = (this._k0101as || 0) + 1; if (!K0101AS_OFF) k = this.player.u; }
    // 11/18 クラウド11：def.heroAssist の戦（今福）は名無しの兵は四分の一で（味方の縦隊が本人の突いた相手のとどめを取り、47突きで討ち取り4だった）
    if (v.name && !v.civ && !v.isStruct) (this._deadSpeakers || (this._deadSpeakers = new Map())).set(v.name, v);
    if (F12SHI && v.name && !v.civ && !v.isStruct) shiDead(this, v.name);
    if (v.team === this.player.u.team && !v.civ && !v.isStruct) this._allyDeathAt = this.t;
    deathName(this, v); killCry(this, v, k);
    if (v.isPlayer) return;
    lethalStoryKill(this, v, k);
    goalsKill(this, v, k);   // 目標5つ：自分で討った名のある者（goals5.js）
    if (v.type === 'busho' && !v.civ) battleEvent(this, EVENT_COMMANDER_KILLED, v.pos, v.group, v.team, true, `${v.name || (v.team === 0 ? '味方の大将' : '敵の大将')}が討たれた`);
    // 近くの味方が討たれる：断末魔と、少し遅れて体が地に崩れる音。一息に何人も倒れれば、周りが怯える
    // （城下で斬った町の人 v.civ は「味方を失った」とは数えない）
    if (v.team === this.player.u.team && !v.civ && !v.isStruct && this.player.u.alive && this.distTo(v.pos) < 24) {
      // 悲しみの声は、その将の組の兵が戦って討たれた時だけ（始まりの置き物・台本の片付けでは言わない。11/6 森部・野田福島の頼み）
      if (this.t > 15 && v.type !== 'dummy' && !v.noTarget && v.group) generalSituation(this, 'allyDown', v.pos, v.group);
      if ((this.allyCryT ?? -99) + 0.5 < this.t) { this.allyCryT = this.t; this.army.play('cry', v.pos, 0.8 + Math.random() * 0.3); }
      this.after(0.35 + Math.random() * 0.3, () => this.army.play('thud', v.pos, 0.8));
      const A = this.allyDeaths = (this.allyDeaths || []).filter((t) => this.t - t < 6); A.push(this.t);
      if (A.length >= 4 && (this.allyFallT ?? -99) + 30 < this.t && !this.over) {
        this.allyFallT = this.t;
        this.bark(`味方の足軽「${voice(this, 'allyFall')}」`, true);
      }
    }
    if (k && (k.isSub || k.isTomo)) k.kills = (k.kills || 0) + 1;
    if (v.kerai) { this.bark(`家臣の${v.name}が討たれた。もう戻らない`, true); this.say(this.G.name, `${v.name}……共に立てた手柄は忘れぬ`, 2.5); }
    else if (v.isTomo) { this.bark(`供の${v.name}が討たれた`, true); this.say(this.G.name, `${v.name}……！`, 2); }
    if (v.roster?.nagaya) { v.roster.alive = false; this.bark(`${v.name}が討たれた。もう長屋には戻らない`, true); }
    if (v.isSub && !v.kerai) {
      // 死傷が重なる時は八秒の束にして、人数を失わず一度だけ知らせる。
      this.squadDeadPending = (this.squadDeadPending || 0) + 1;
      if (!this.squadDeadQueued) {
        this.squadDeadQueued = true;
        this.after(8, () => {
          const n = this.squadDeadPending; this.squadDeadPending = 0; this.squadDeadQueued = false;
          if (this.over || !n) return;
          const remaining = this.squad.filter((s) => s.alive && !s.woundOut).length;
          const number = n === 1 ? '一人' : n === 2 ? '二人' : n === 3 ? '三人' : `${n}人`;
          this.bark(`組の${number}が討たれた（戦える者は${remaining}人）`, true);
        });
      }
      if (v.roster && v.roster.special === 'yashichi') this.say(this.G.name, '弥七……！', 2.5);
    }
    // 11/20 K401・K440：名のある武将が討たれたら、画面の真ん中に「〇〇 討ち死に」（同じ文は八秒に一度）。周りの同じ側の隊の士気が落ちる（全戦共通）
    if (v.name && (v.type === 'busho' || v.isTaisho) && !v.civ && !v.isStruct && !v.isSub && !v.isTomo && !v.kerai && v.type !== 'dummy' && !this.over) {
      const text = `${v.name.replace(/足軽 /g, '')} 討ち死に`;
      const said = (this._uchijini ||= new Map());
      if (F12SHI) this.after(1.2, () => { if (!this.over && this.t - (said.get(text) ?? -99) >= 8 && shiGate(this, text, v.name)) { said.set(text, this.t); (this._diedSaid ||= new Set()).add(v.name); showUchijini(this, text); noteHeard(this, text); } }, true);   // K1725：戦ごとの見出し（討った時か 0.6 秒後）を先に出し、同じ名の死の知らせが出ていれば出さない
      else if (this.t - (said.get(text) ?? -99) >= 8) {
        said.set(text, this.t);
        (this._diedSaid ||= new Set()).add(v.name);
        showUchijini(this, text);
        noteHeard(this, text);
      }
      for (const g of this.army.groups) {
        if (!g.count || g.team !== v.team || g.civ || g === v.group || g.noRout) continue;
        const c = g.center();
        if (Math.hypot(c.x - v.pos.x, c.z - v.pos.z) <= 60) g.morale = Math.max(0, g.morale - 6);
      }
    }
    // 名のある武将が討たれると、周りの旗本が叫び、その隊の旗が一斉に傾く
    if (v.name && v.type === 'busho') {
      const witness = v.group && v.group.units.find((u) => u.alive && !u.isPlayer);
      if (witness) this.soldierCall('lordFall', witness.pos, speakerName(this, witness));
      this.army.play('cry', v.pos, 1.3); this.after(0.35, () => this.army.play('eshout', v.pos, 1.2));
      if (this.distTo(v.pos) < 70) { this.hud.cineFlash(2.2); if ((this.hushT ?? -99) + 20 < this.t) { this.hushT = this.t; hush(2.5); } }
      for (const st of (v.group && v.group.stds) || []) if (st.userData && st.userData.std) st.userData.std.dipT = 1.6;
      if (!this.over && (this.bushoSayT ?? -99) + 10 < this.t && this.distTo(v.pos) < 90) {
        this.bushoSayT = this.t;
        if (v.team !== 0) this.after(1.4, () => { if (!this.over) this.bark(`味方「${voice(this, 'bushoKilled')}」`); });
        else this.after(0.8, () => { if (!this.over) this.bark(`味方の足軽「${voice(this, 'allyBushoFall')}」`, true); });
      }
    }
    // 討ち取りの寄りと遅回しは、共通の見せ場で八秒に一度にまとめる。
    if (k && k.isPlayer && v.team !== 0) {
      this.stats.kills++;
      // 12/29：逆寄せの波の「本人の討」は、今の波の兵を討った数（k780_jikan.js waveTick が読む）。全部の討ちの差で数えると、前の波の残りを討つだけで次の波が済んだ
      { const wv = this._k780j?.wave; if (wv && v.group === wv.g) wv.pk = (wv.pk || 0) + 1; }
      // 12/25（?okure=0 で前）：討ち取りの「手を下した刻」は、討たれた刻でなく本人が最後に当てた刻（深手の者は三十〜五十秒後に死ぬ）。段の関所が読む
      this.killHitT = OKURE_OFF ? this.t : v.heroHitAt ?? this.t;
      this.ownHitT = Math.max(this.ownHitT ?? -1, this.killHitT);
      { const w = this.player && this.player.weapon; if (w) { const by = this.stats.by || (this.stats.by = {}); by[w] = (by[w] || 0) + 1; } }   // K503：得物ごとの討ち取り（今日のお題「鉄砲で十人」）
      tegaraKill(this, v);
      pursuitKill(this, v);   // 背を向けた敵を討った手柄・逃げる旗持ちなら敵旗（要件16）
      if (this.index === 0 && !this.G.lord && this.stats.kills === 1) {
        if (!S.reduceMotion) this.game.hitstop = Math.max(this.game.hitstop || 0, 0.07);
        this.hud.flash('初めての討ち取り　１人', 'gold');
        this.say('組頭', '一人討ち取ったか。でかした', 3);   // 今の言い回し「その調子じゃ」をやめる（11/6 桶狭間の学び）
      }

      // 討ち取った一撃は、時が一瞬止まり（名のある者ほど長く）、視野がわずかにすぼまる
      if (!S.reduceMotion) this.game.hitstop = Math.max(this.game.hitstop || 0, 0.07);
      if (!S.reduceMotion) this.player.fovKick = Math.min(this.player.fovKick || 0, -1.8);
      sfx('kill', 0.8);
      // 名のある将を討った瞬間は 止めずに（kaito 11/3 AV14）自分の声が「討ち取ったり」（AY7：名のある将だけ）。足軽の悲鳴（「うわ」と聞こえる今の言葉の叫び）は鳴らさない（kaito 11/6 BZ）
      const named = !!v.name && (v.type === 'busho' || v.type === 'samurai') && !!v.isTaisho;
      if (named && !v.civ && !v.isStruct) {
        this.after(0.12, () => { if (!this.over) this.warSpeech?.kill('named', v.pos); });
      }
      // 少し遅れて、相手の体が地に崩れる音（倒した事が耳で分かる）
      this.after(0.5, () => this.army.play('thud', v.pos, 0.9));
      if (this.def.dojo) this.grantTitle('firstBlood');
      if (v.type === 'busho') {
        if (this.def.dojo) this.grantTitle('busho');
        // 名を呼ばわる大きな字は victory_flow.js が出す
      }
      if (this.def.dojo) {
        const at = { x: v.pos.x, y: v.pos.y, z: v.pos.z };
        if (v.type === 'samurai') this.award((t) => t.c.samurai++, '敵侍撃破', at);
        else if (v.type === 'busho') this.award((t) => t.busho.push((v.dupOf ? '' : v.name) || '敵武将'), `敵武将撃破：${v.dupOf ? '' : v.name || ''}`, at);   // 12/12 F41：厚みの写しの将（dupOf）は名で記録しない
        else this.award((t) => t.c.ashigaru++, '敵足軽撃破', at);
      }
    } else if (k && k.isSub && v.team !== 0) {
      if (this.def.dojo) this.award((t) => t.c.subKills++, '部下の撃破');
      // 自分の鉄砲組の一斉射撃で倒れた数をまとめて知らせる（間が空いたら、その時までの数で出す）
      if (k.type === 'gun') {
        this.volleyKillN = (this.volleyKillN || 0) + 1;
        const tok = (this.volleyKillTok = (this.volleyKillTok || 0) + 1);
        this.after(0.4, () => { if (this.volleyKillTok === tok && this.volleyKillN > 0 && !this.over) { this.bark(`鉄砲組が${this.volleyKillN}人を倒した`); this.volleyKillN = 0; } });
      }
    }
    meritKill(this, v, k);
    namedKill(this, v);
    // 12/22 遊んだ人の声 P24（誰が討ち取ったのか分からない）：名のある将を本人以外が討った時、討った者がその場で得物を掲げる（字は足さない・?p24=0 で前）
    if (k && !k.isPlayer && k.alive && v.name && (v.type === 'busho' || v.type === 'samurai') && !/[?&]p24=0/.test(location.search)) k.cheer = Math.max(k.cheer || 0, 2.4);
    if (!this.over && this.def.onKill) {
      const old = this._noticeAt; this._noticeAt = v.pos;
      try { this.def.onKill(this, v, k); } finally { this._noticeAt = old; }
    }
    taishoKill(this, v, k);
  }

  onFlank(g) {
    if (g.flankAwarded || g.flankHits < 6) return;
    g.flankAwarded = true;
    this.award((t) => t.c.flank++, '側面攻撃成功');
    if (this.tracker.c.flank >= 2) this.grantTitle('flank2');
    // 横から突いた時だけの声。戦が def.noFlankCry で止められる（堤・城の中など横の無い所）。言い方は短く（11/6 共通の係）
    // 「横槍じゃ」は史実の横槍（姉川の稲葉など）と取り違えるので言わない。始まって一分より後、二分に一度まで（11/6 姉川・長島の頼み）
    if (!this.def.noFlankCry && this.t > 60 && (this._flankCryT ?? -999) + 120 < this.t) { this._flankCryT = this.t; this.say('足軽', '横から突いたぞ！', 2.5); }
  }

  onFlankHit(g) {
    if (g.flankAwarded) return;
    const now = this.t;
    // 「横腹を突いている（n/6）」の数の小札は説明の字なので出さない（kaito 五1・11/6 共通の係・忍城の頼み）
    if (!g.flankBarkT || now - g.flankBarkT > 2.5) g.flankBarkT = now;
  }

  onRout(g) {
    // 崩れの知らせは同じ側で一秒に一度・同じ隊で八秒に一度にまとめる（11/6 有岡：一秒に二十回呼ばれていた）
    const rk = g.team === 0 ? '_routEvt0' : '_routEvt1';
    const evt = this.t - (this[rk] ?? -99) >= 1 && this.t - (g._routEvtT ?? -99) >= 8;
    if (evt) { this[rk] = this.t; g._routEvtT = this.t; }
    if (evt) generalSituation(this, g.team === this.player.u.team ? 'breaking' : 'enemyFlee', g.anchor);
    if (evt) battleEvent(this, EVENT_UNIT_BREAK, g.center(), g, g.team, g.initial >= 12);
    if (g.team !== this.player.u.team) meritBreak(this, g);
    if (g.team !== 0) {
      // 「敵が背を見せた」は、崩れた隊が見える所（七十歩の内）の時だけ。遠くの見えない崩れで叫ばない（11/6 共通の係・背を向ける）
      // 小さな隊（三十人足らず）が崩れただけで「敵は総崩れじゃ」と言わない（比叡山 K109 四「総崩れが出るのが早すぎる」。11/14 クラウドF）
      if (this.distTo(g.center()) < 70) { const vl = voice(this, 'rout'); notice(this, `rout:${g.id}`, (g.initial || 0) < 30 && /総崩れ/.test(vl) ? '敵が崩れた！　今ぞ、押せ！' : vl); }
      // 崩れた敵勢の悲鳴が乱れて聞こえる
      const c = g.center();
      this.army.play('cry', c, 1.6);
      this.after(0.3, () => this.army.play('cry', c, 1.2));
    }
    else if (!this.over && (this.withdrawT ?? -99) + 25 < this.t && this.distTo(g.center()) < 60) { this.withdrawT = this.t; this.bark(`味方の侍「${voice(this, 'withdraw')}」`, true); }
    if (!this.over && this.def.onRout) {
      const old = this._noticeAt; const c = g.center(); this._noticeAt = { x: c.x, y: this.world.heightAt(c.x, c.z), z: c.z };
      try { this.def.onRout(this, g); } finally { this._noticeAt = old; }
    }
  }

  // 名のある武将が、退いて地図の外・遠景の手前へ消えた（討たれたのではない）。戦功・任務の数えには入れない
  onFlee(u) {
    // 11/19 根来の持ち主（cloud-05 の見回り：『岩室坊、落ち延びた』の後に『敵将岩室坊、討死』も出た）：落ち延びた将の名を覚え、後の討死の知らせを出さない（senkyo.js）
    if (u.name) (this._fledNames ||= new Set()).add(u.name);
    // 11/19 cloud-05（歴史好きの見回り）：史料でこの戦に討死した将（def.diedHere）は、退いて場を去っても『落ち延びた』と言わない
    // 討死の見出しを先に出した将（天王寺の信繁）は、去る時にもう一度言わない
    if (!this.over && !(this.def.diedHere?.includes(u.name) && (this._diedSaid ||= new Set()).has(u.name))) this.bark(this.def.diedHere?.includes(u.name) ? `${u.name}、乱戦の中で討死したとの知らせ` : `${u.name}、落ち延びた`, true);
    if (!this.over && this.def.onFlee) this.def.onFlee(this, u);
  }

  onPlayerHit(t) {
    if (t.team !== this.player?.u?.team && !t.isStruct && !t.civ) this.playerHitN = (this.playerHitN || 0) + 1;   // 本人が敵に当てた数（戦う段の本人の手・b_depth.js／k1211_jibun.js／k780_jikan.js）
    if (t.type === 'dummy') { this.flags.dummyHits = (this.flags.dummyHits || 0) + 1; }
    if (this.def.onPlayerHit) this.def.onPlayerHit(this, t);
  }
  onSquadCommand(id, target) {
    // 号令は隊ごとに届く（遠い隊ほど遅れる）
    if (RELAYED.has(id) && this.squad.length) for (const g of this.player.selectedGroups()) if (g.count) this.relayOrder(g, id, g._snap);
    if (id === 'focus' && target) this.marker('focus', () => (target.alive ? { x: target.pos.x, z: target.pos.z, y: target.pos.y } : null), '狙え', { red: true, h: 2.6 });
    if (this.def.onSquadCommand) this.def.onSquadCommand(this, id, target);
  }

  interact() {
    const it = this.nearestInteract();
    // 長押しが要るもの（首・旗）は update で進める
    if (it && !it.hold) it.fn(this);
  }

  // 長押しの進み具合（首取りなど。その間は無防備）
  updateHold(dt, input) {
    const it = this.nearestInteract();
    const held = input.key('KeyE') || (!!it && this.hud.workHoldId === it.id);
    const head = it?.id.startsWith('head');
    const u = this.player.u;
    const hurt = this.headHoldTaken !== this.stats.taken;
    this.headHoldTaken = this.stats.taken;
    const canHold = !head || (u.alive && !this.over && !this.player.mounted && !u.moving && !u.pAtk && !u.swing && !u.stagger && !this.player.guard && !input.left && !hurt);
    if (it && it.hold && canHold && held) {
      this.holdT = (this.holdId === it.id ? this.holdT : 0) + dt;
      this.holdId = it.id;
      if (this.holdT >= it.hold) { this.holdT = 0; this.holdId = null; it.fn(this); }
    } else { this.holdT = 0; this.holdId = null; }
    this.holdPct = it && it.hold && this.holdId === it.id ? this.holdT / it.hold : 0;
  }

  // 名のある武将（def.famous）：史実でその場にいた武将を、その家の隊に一人ずつ加える
  //   一つ：{ name, team: 0|1, g: /隊の名/, loose, at: 秒, line, horse, mortal, near, lord }
  //   shared：同じ隊で最大五人。invuln：敵でも討たれない（名簿の敵の大将）。flag：軍の合印。faction：家を限定。keepGroup：遠景へ戻さない。fall：史料にある討死の場面。
  //   隊は「名にその武将の名を含む隊」→ g に合う隊 → いちばん大きな隊の順で選ぶ。まだ隊が無ければ、出るまで待つ
  //   戦が始まった後の敵は、自分から 45m 内の隊には加えない（目の前に湧かせない）。味方は討たれない（mortal で討たれる）
  placeFamous() {
    if (this.over) return;
    // 史料で討死した味方は、その戦の退き・炎上の場面で倒れる。一人ずつ知らせを間引く。
    for (const u of this.famousFalls || []) {
      if (!u.alive || !u.historyFall(this) || (this.famousFallT ?? -99) + 9 > this.t) continue;
      this.famousFallT = this.t;
      u.invuln = false;
      this.army.kill(u, null);
      // K708：倒れるのは近くの敵の本物の一撃が当たった時だけ（army.kill が撃たせる）。知らせは本当に倒れてから
      if (!u.alive) this.say('味方の兵', `${u.name}殿が討たれた！`, 3);
      else { const nm = u.name; this.after(3, () => { if (!u.alive && !this.over && !u._k708Said) { u._k708Said = true; this.say('味方の兵', `${nm}殿が討たれた！`, 3); } }); }
      break;
    }
    const L = this.famousLeft || (this.famousLeft = this.def.famous.map((e) => ({ ...e })));
    if (!L.length || this.over) return;
    const p = this.player.u.pos, used = this.famousGroups || (this.famousGroups = new Set());
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i], team = e.team ?? 1;
      if ((e.lord === false && this.G.lord) || (e.lord === true && !this.G.lord)) { L.splice(i, 1); continue; }
      if (e.fall && e.fall(this)) { L.splice(i, 1); continue; }   // その場面を過ぎた小姓や援軍は、後の戦場へ出さない。
      if (e.at && this.t < e.at) continue;
      //   11/30 クラウドわ（K659 設楽原）：遠くで休む組（army.parked・設楽原の farpark・木津川口の沖の船団）の将は兵の並びに居ないので、
      //   百七十m 外へ休んだ榊原康政・本多忠勝が本人の前の柵の鉄砲衆へもう一人ずつ足され（同じ将が二か所・旗本の輪の八人も足され携帯の本物の兵が上限越え）。休む兵も見る
      if (this.army.units.some((u) => u.name === e.name) || this.army.parked?.some((u) => u.alive && u.name === e.name)) { L.splice(i, 1); continue; }
      const ok = (g) => g.team === team && !g.routed && !g.isPlayerSquad && (!g.recyclable || e.keepGroup) && (e.shared || !used.has(g)) && g.count >= 4
        && (!e.faction || g.faction === e.faction)
        && (e.shared ? g.units.filter((u) => u.alive && u.name && (u.type === 'busho' || u.type === 'samurai')).length < 5 : !g.units.some((u) => u.alive && u.type === 'busho' && u.name))
        && !(team !== 0 && !e.near && this.t > 1 && Math.hypot(g.center().x - p.x, g.center().z - p.z) < 45);
      const gs = this.army.groups.filter(ok);
      const g = (!e.only && gs.find((x) => x.name && x.name.includes(e.name))) || (e.g && gs.filter((x) => e.g.test(x.name || '')).sort((a, b) => b.count - a.count)[0])
        || (!e.g || e.loose ? gs.sort((a, b) => b.count - a.count)[0] : null);
      if (!g) continue;
      if (this.army.units.reduce((n, u) => n + (u.alive ? 1 : 0), 0) >= 250) break;
      const ng = g.noGuard; g.noGuard = true;
      const [u] = this.army.spawn(g, [{ type: 'busho', n: 1, o: { name: e.name, flag: e.flag, horse: this.def.noHorse ? false : e.horse, invuln: e.invuln ?? (team === 0 && !e.mortal), mustLive: !!e.mustLive } }]) || [];   // 11/19 cloud-05：mustLive＝史料で生き延びる敵の将（刃で倒れず手傷で退く）
      g.noGuard = ng;
      const lead = u || g.units[g.units.length - 1];
      if (!lead || lead.name !== e.name) continue;
      if (e.line) lead.nanori = e.line;
      if (team === 0) lead.allyLine = e.line || `${e.name}の手、ここにあり。遅れを取るな！`;
      if (team === 0) g.historicalOrders = true;
      if (e.fall) { lead.historyFall = e.fall; (this.famousFalls || (this.famousFalls = [])).push(lead); }
      if (e.keepGroup) g.recyclable = false;   // 奉行を付けた鉄砲組は、遠景の兵への入れ替えで消さない。
      if (!e.shared || !g.leader) g.leader = lead;
      used.add(g); L.splice(i, 1);
      // 12/12 クラウド 設楽原の持ち主（重さ・全戦）：戦の途中は一コマに一人だけ組み、残りは〇・一秒後の次のコマへ（設楽原 1.3秒 真田信綱と兄弟を一コマで組み 59ms）。読み込みの間（t≦1）は今まで通り。?apx の k1212fam0 で前
      if (this.t > 1 && !(typeof window !== 'undefined' && window.__apx?.k1212fam0)) { this.famousT = 0.1; break; }
    }
  }
  // 味方の名のある武将：そばへ寄ると一声かける（一人に一度）
  allyHail(p) {
    for (const u of this.army.units) {
      if (!u.alive || !u.allyLine || u.hailed || u.team !== this.player.u.team) continue;
      if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 16) continue;
      if ((this.hailT ?? -99) + 12 > this.t) return;
      u.hailed = true;
      this.hailT = this.t;
      this.say(u.name, /なり|が家来|名乗れ/.test(u.allyLine) ? '列を離れるな。隣の者と息を合わせよ！' : u.allyLine, 3);
      return;
    }
  }

  // 名乗り返せるのは、近くで一騎打ちをしている相手だけ。
  checkNanori() {
    if (this.over || this.def.town || this.def.dojo || this.flags.quiet) return;
    if (this.def.famous) this.allyHail(this.player.u.pos);
    const p = this.player.u.pos;
    // 12/13 クラウド 越前の持ち主（重さ・全アカウントの最優先）：一騎打ちの相手でなければ名乗りは出ないので、先に一騎打ちの相手と間合いを見て、
    //   重い塀の見通し（wallBetween）は最後の一人だけにする（_f19 描かず 越前 55.6秒 checkNanori 48ms の一コマ。決まりの中身は同じ）
    const foe = this.army.duel?.foe;
    if (!foe) return;
    for (const u of this.army.units) {
      if (u !== foe) continue;
      if (!u.alive || u.fleeing || u.group?.routed || u.team === 0 || u.type !== 'busho' || u.invuln || u.announced) continue;
      if (u.isTaisho || (u.isOfficer && !officerBroken(u))) continue;
      if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 24) continue;
      if (this.army.wallBetween(p, 0, u.pos)) continue;
      nameCry(this, u);
      // 組を持つ身分なら、名乗り返せる（4 秒のうちに）。名乗り合えば組の士気が上がる
      if (this.squad.length && !this.def.dojo) {
        this.uninteract('nanori');
        this.addInteract('nanori', () => ({ x: this.player.u.pos.x, z: this.player.u.pos.z }), '名乗り返す', () => {
          this.uninteract('nanori');
          this.warVoices.call('nanori', this.player.u.pos);
          cryCaption(this, this.player.u.pos, nameLine(this, this.player.u));
          for (const g of this.squadGroups) g.morale = Math.min(100, (g.morale || 0) + 15);
          this.hud.flash('名乗り返した（組の士気が上がる）', 'gold');
        }, { r: 99, ttl: 4 });
      }
      return;
    }
  }

  // 組の輪と警告
  updateSquadAids(dt) {
    const p = this.player;
    if (!this.def.town && !this.def.dojo) {
      if (this.lockRing) this.lockRing.visible = false;
      // 撃つ先の赤い輪（aimRing）は消さない：弓・鉄砲を構え引いている間だけ player_ranged.js の aimMark が出し入れする（kaito 11/3 Z・K233）
      if (this.reachRing) this.reachRing.visible = false;
      if (this.dodgeRing) this.dodgeRing.visible = false;
      for (const ring of this.army._rain?.rings || []) ring.visible = false;
    }
    // 足元の輪は紋や方位盤に見えるため描かない。狙いは頭上の札で示す。
    p.reachT = Math.max(0, p.reachT - dt);
    // 攻撃範囲の朱の弧は、足元から突き出す帯に見えるため全戦で描かない。
    // 攻撃判定と、画面の端に出す危険の警告はそれぞれの処理に任せる。
    if (this.selFlashT > 0) this.selFlashT -= dt;
    for (const g of this.squadGroups) {
      g.orderRing.visible = false;
      g.selRing.visible = false;
    }
    if (this.bowRing) this.bowRing.visible = false;
    // 前進の行き先の下見：照準の先に薄い白い小旗（決めた後の小旗と同じ形）
    const wantMove = (this.def.town || this.def.dojo) && this.G.rank >= 2 && (p.cmdOpen || (p.radial && p.radialSel >= 0 && RADIAL[p.radialSel].id === 'move'));
    if (this.moveRing) this.moveRing.visible = false;
    if (wantMove && !this.ghostFlag) { this.ghostFlag = this.buildDestFlag(0.45); this.ghostFlag.route.visible = false; }
    if (this.ghostFlag) this.ghostFlag.root.visible = wantMove;
    if (wantMove) {
      const a = p.aimPoint(), hy = this.world.heightAt(a.x, a.z);
      this.moveRing.position.set(a.x, hy + 0.2, a.z);
      this.ghostFlag.root.position.set(a.x, hy, a.z);
    }
    if (this.dodgeGuide && !this.dodgeGuide.arrived) {
      if (this.reachRing) this.reachRing.visible = false;
      if (this.lockRing) this.lockRing.visible = false;
      if (this.aimRing) this.aimRing.visible = false;
      if (this.bowRing) this.bowRing.visible = false;
      if (this.moveRing) this.moveRing.visible = false;
      for (const g of this.squadGroups) { g.orderRing.visible = false; g.selRing.visible = false; }
      for (const ring of this.army._rain?.rings || []) ring.visible = false;
    }
    if (this.stats.parries >= 10) this.grantTitle('parry10');
    if (!this.squad.length) return;
    const alive = this.squad.filter((s) => s.alive);
    if (!alive.length) return;
    const g0 = this.squadGroups[0];
    const c = g0.center();
    const far = Math.hypot(c.x - p.u.pos.x, c.z - p.u.pos.z);
    const warn = (id, cond, fn, every = 25) => {
      if (!cond) return;
      if ((this.warnT[id] || -99) + every > this.t) return;
      this.warnT[id] = this.t;
      fn();
    };
    warn('far', far > 38 && g0.order !== 'follow', () => { this.bark('組と離れすぎている', true); this.hint('far'); });
    const mor = this.squadGroups.reduce((a, g) => a + g.morale, 0) / this.squadGroups.length;
    warn('mor', mor < 45, () => { this.bark('組が動揺している！', true); this.hint('rally'); });
  }

  // ---------------- 更新 ----------------
  // 柵を使う：近くの柵を引き倒す（長押し）、倒れた味方の柵を立て直す（長押し）。一番近い柵一つだけを 0.5 秒ごとに選び直す
  updateFences(dt) {
    this.fenceT = (this.fenceT || 0) - dt;
    if (this.fenceT > 0) return;
    this.fenceT = 0.5;
    this.uninteract('fence');
    const P = this.player.u;
    if (!P.alive || this.over || this.player.mounted) return;
    if (this.def.fenceUseOK && !this.def.fenceUseOK(this)) return;
    let best = null, bd = 2.6;
    for (const s of this.army.structs) {
      if (!s.seg || !/柵/.test(s.name || '') || s.maxHp > 1e8 || s.burn >= 3 || s.gate !== undefined) continue;
      if (!s.alive && s.team !== P.team) continue;   // 立て直せるのは味方の柵だけ
      if (s.alive && s.team === P.team && !this.def.pullOwnFences) continue;   // 味方の柵は引き倒させない（墨俣・設楽原の守る柵の前で「柵を引き倒す」が出ていた。10/2）
      const d = distToSeg(P.pos.x, P.pos.z, s.seg);
      if (d < bd) { bd = d; best = s; }
    }
    if (!best) return;
    const s = best, mid = { x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 };
    // 「柵の陰に入った。ここなら弾や矢が通りにくい」の説明の小札は出さない（kaito 五1・11/6 共通の係・忍城の頼み）
    // 札の置き場は柵の上の、本人にいちばん近い所（ほかの札より近いとは限らない）
    const [ax, az, bx, bz] = s.seg, dx = bx - ax, dz = bz - az, tt = Math.max(0, Math.min(1, ((P.pos.x - ax) * dx + (P.pos.z - az) * dz) / (dx * dx + dz * dz || 1)));
    const cp = { x: ax + dx * tt, z: az + dz * tt };
    if (s.alive) {
      this.addInteract('fence', cp, '柵を引き倒す', () => {
        if (!s.alive) return;
        s.hitFrom = { x: P.pos.x, z: P.pos.z }; s.alive = false; s.hp = 0;
        this.army.structFall(s);
        // 打ち壊した時と同じく、戦の定義にも知らせる（柵を破る任務などが進むように）
        if (this.army.hooks && this.army.hooks.onStructDestroyed) this.army.hooks.onStructDestroyed(s);
        this.bark('柵を引き倒した');
      }, { r: 3, hold: 1.2 });
    } else {
      this.addInteract('fence', cp, '柵を立て直す', () => {
        if (s.alive) return;
        s.alive = true; s.hp = s.maxHp * 0.6; s.wearLv = 0; s.tiltA = 0; s.knock = 0;
        if (this.army.falling) this.army.falling = this.army.falling.filter((F) => F.s !== s);
        const m = s.mesh;
        if (m) {
          // 束ねた柵は Object3D ではない。既存の傾きの窓口から実体の行列も戻す。
          if (m.isBatchedPart) this.army.structTilt(s, 0);
          else if (m.isObject3D) { m.matrix.identity(); m.matrixAutoUpdate = true; m.updateMatrix(); m.matrixWorldNeedsUpdate = true; }
          m.visible = true;
        }
        this.army.play('knock', mid, 0.8);
        this.bark('柵を立て直した（まだ緩い）');
      }, { r: 3, hold: 1.8 });
    }
  }

  // 後詰：本人のまわり（80m）の本物の味方が 10 人を割ったら、本人の後ろ（敵と反対）から後詰の足軽が駆けつける（全戦共通。45 秒に一度、五度まで）
  //   戦の定義が def.noReserve を立てた戦（籠城・一騎駆けの筋書きなど）では出さない
  updateReserves() {
    const P = this.player.u;
    if (this.over || !P.alive || this.def.noReserve || this.def.noWake || this.def.dojo || this.army.duel || this.phase === 'duel' || this.t < 30) return;
    if ((this.resT || 0) > this.t || (this.resN || 0) >= 5) return;
    this.resT = this.t + 3;
    let near = 0, all = this.army.pendingSpawn;
    for (const u of this.army.units) {
      if (!u.alive) continue;
      all++;
      if (u.team === P.team && !u.isPlayer && !u.fleeing && Math.abs(u.pos.x - P.pos.x) + Math.abs(u.pos.z - P.pos.z) < 110) near++;
    }
    if (near >= 10 || all > 215) return;
    const foe = this.army.nearestEnemy(P, 60, (o) => !o.fleeing);
    if (!foe) return;
    this.resT = this.t + 45; this.resN = (this.resN || 0) + 1;
    const dx = P.pos.x - foe.pos.x, dz = P.pos.z - foe.pos.z, dl = Math.hypot(dx, dz) || 1;
    let x = Math.max(-165, Math.min(165, P.pos.x + dx / dl * 32)), z = Math.max(-165, Math.min(165, P.pos.z + dz / dl * 32));
    // def.reserveSpot(rt, P, foe)：戦の筋に合う出所（{x, z, name, bark}）。強右衛門の脱出では武田の陣の奥に湧かず、川を下って来る（11/18 クラウド sune）
    const spot = this.def.reserveSpot?.(this, P, foe);
    if (spot) { x = spot.x; z = spot.z; }
    const ref = this.army.groups.find((g) => g.team === P.team && !g.isPlayerSquad && g.faction) || this.squadGroups[0];
    // 武将一人の旗印（sashi:）は足軽へ写さない
    const flagU = this.army.units.find((u) => u.team === P.team && !u.isPlayer && u.look && u.look.flag && !String(u.look.flag).startsWith('sashi:'));
    const face = Math.atan2(-dx, -dz);
    const g = this.army.addGroup({ team: P.team, faction: (ref && ref.faction) || this.G.lordFaction || scenario().faction, name: spot?.name || '後詰の足軽', order: 'attack', formation: 'line',
      anchor: { x, z }, facing: face, width: spot?.width || 8, ...(spot?.spacing ? { spacing: spot.spacing } : {}), aggro: 14, seekRange: 50, morale: 85, speed: 3.2 });
    const o = flagU ? { flag: flagU.look.flag } : {};
    this.army.queueSpawn(g, [{ type: 'samurai', n: 1, o }, { type: 'ashigaru', n: 9, o }]);
    this.bark(spot?.bark || '後詰の足軽が駆けつけてきた！');
  }
  // 自分の組が崩れた（動ける者が一人以下）：近く（45m）の味方の隊から、名の無い兵を組へ回して立て直す（30 秒に一度）
  regroupSquad() {
    const P = this.player.u;
    if (!this.squadGroups.length || this.over || !P.alive || (this.regroupT || 0) > this.t) return;
    if (this.squad.filter((s) => s.alive && !s.fleeing && !s.woundOut && !s.rearWound).length > 1) return;
    this.regroupT = this.t + 3;
    let best = null, bd = 45, bestReady = 0;
    for (const g of this.army.groups) {
      // def.noRegroupFrom(rt, g)：戦の筋で数を数える組（金ヶ崎の殿など）からは抜かない
      if (g.team !== P.team || g.isPlayerSquad || g.routed || g.count < 4 || g.guard || g === this.tomoGroup || g === this.hostGroup || this.def.noRegroupFrom?.(this, g)) continue;
      let ready = 0, helpers = 0;
      for (const u of g.units) {
        if (!u.alive || u.fleeing || u.woundOut || u.rearWound || u.downed || u.noTarget || u.dropped || u.dragging) continue;
        ready++;
        if (!u.name && !u.invuln && u.type !== 'busho' && u !== g.leader && !u.mounted) helpers++;
      }
      if (ready < 4 || helpers < 2) continue;
      const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
      if (d < bd) { bd = d; best = g; bestReady = ready; }
    }
    if (!best) return;
    const want = Math.min((RANKS[this.G.rank] && RANKS[this.G.rank].squad) || 5, Math.floor(bestReady / 2));
    const take = best.units.filter((u) => u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && !u.dropped && !u.dragging && !u.name && !u.invuln && u.type !== 'busho' && u !== best.leader && !u.mounted).slice(0, want);
    if (take.length < 2) return;
    this.regroupT = this.t + 30;
    // 元の組の死傷・逃亡は残す。補充兵は別の組にし、過去の死傷率で即座に崩さない。
    const old = this.squadGroups.find((q) => q.kind === 'spear' || !q.kind) || this.squadGroups[0];
    const g = this.army.addGroup({ team: P.team, faction: old.faction, order: 'follow', formation: 'line', facing: this.player.yaw, anchor: { x: P.pos.x, z: P.pos.z }, isPlayerSquad: true, dmgMult: old.dmgMult, aggro: 8, spacing: 1.6 });
    g.kind = 'spear'; g.fire = true;
    this.makeSquadRings(g);
    this.squadGroups.push(g);
    for (const u of take) {
      best.units.splice(best.units.indexOf(u), 1);
      u.group = g; u.slot = g.units.length; g.units.push(u);
      u.isSub = true; u.target = null; u.atk = null; u.aiT = 0;
      this.squad.push(u);
    }
    // 補充された者も組へ加わった人数に含める。生き残りが元の人数を超えないようにする。
    this.tracker.subsInit += take.length;
    // 組替えは死傷ではない。送り出した隊の死傷率に補充兵を含めない。
    best.initial = Math.max(0, best.initial - take.length);
    for (let i = 0; i < best.units.length; i++) best.units[i].slot = i;
    g.initial = Math.max(g.initial || 0, g.units.length);
    g.routed = false; g.rallied = true; g.order = 'follow'; g.focus = null;
    g.morale = Math.max(g.morale, 70);
    g.anchor = { x: P.pos.x, z: P.pos.z };
    this.bark(`${best.name || '味方の隊'}から ${take.length} 人が組に加わった`);
  }

  // 開戦前の下稽古（main.js の支度）：兵・景色・遠くの戦・景物の束ね・人の見た目だけを少し進める。戦の時計・台詞・段取りは進めない
  // 11/12 設楽原の重いコマ：大将の見定めと近習・旗本の輪（addDistantArmy 十余り）は最初の一コマで作られ、
  //   支度の描き方の用意より後なので、開戦の一コマに形づくりと描き方の組み立てが重なっていた（描かずに 0.5〜0.6 秒・CPU4倍で数秒）。
  //   最初のコマと同じ仕事を、絵の支度の前に済ませる（中身は変えない。dt は 0）
  primeOpening() {
    if (this.ended || this.aftermath || !this.army || !this.player?.u) return;
    try { taishoTick(this, 0); taishoGuardTick(this, 0); } catch (e) { console.warn('開戦の大将まわりの支度', e); }
  }
  // part：1＝兵・景色まで・2＝人（骨の人）から後・無し＝両方（11/22 K626：一コマに重ねず、間で一コマ譲れるように二つに分けた）
  rehearseLook(dt, input, part = 0) {
    if (part !== 2) this.rehearseWorld(dt, input);
    if (part !== 1) this.rehearseHumans(dt);
  }
  rehearseWorld(dt, input) {
    if (input && this.player.u.alive) this.player.update(dt, input);
    this.army.update(dt, this.player.u.pos, this.camera.position, this.frustum);
    this.world.update(dt, this.player.u.pos);
    distantBattleTick(this, dt);
    if (!this.freezer) this.freezer = new StaticFreezer(this.scene, this.world.def.compactScenery, () => this.army.structs || []);
    this.freezer.tick(dt);
    this.player.updateCamera(dt, this.camera); this.army._rbLate?.(this.camera);
    this.updateArmyAids(dt);
  }
  rehearseHumans(dt) {
    updateHumans(this, dt);
    missionGuideTick(this, dt);
    this.hud.update(dt, this);
    // 夜の火の照りは戦の中で少しずつ見回って足す。下稽古で出た人も含め、ここで全部に足してから描く（小谷：開戦0.1秒に人の材質が十余り組み直されていた）
    this.scene.traverse((o) => { if (o.material) this.world.prepareFireMaterial(o); });
  }
  // 12/05 F03（重さ・全戦）：開戦の一歩目は兵・HUD・戦の段の更新が全部初めて走るので一番重い（箱の高遠で 250〜400ms・二歩目から 50〜70ms）。
  //   読み込みの札を閉じる直前に、時を進めない一歩（dt 0・何も押さない入力）を一度だけ済ませ、その重さを読み込みの札の裏へ移す（main.js）。
  //   音・声は出ない（量りで 0）。任務の字などは一歩目で出る物と同じ。?f03warm=0 で前
  warmStep() {
    if (this._f03warm || !F03_WARM || this.t !== 0 || !this.army || this.over || this.ended) return;
    this._f03warm = true; const iw = this.hud.introWaiting; this.hud.introWaiting = false;
    try {
      this.update(0, F03_IDLE_INPUT, 0);
      // 12/12 クラウドし（重さ・全戦・開戦の一歩目〜三歩目）：布陣の表が一コマの枠（fujin_place.js BUD・fjMs）で次のコマへ回した始めの備（_fjNext）を、
      //   同じ時を進めない一歩をあと数度（四度・400ms まで）回して札の裏で立てる。一コマずつ立てるのと同じ道（一歩ごとに数え直す）なので、立つ備・人数・並びは前と同じ。
      //   天王寺 iPhone 真似：一歩目〜三歩目 140・59・83ms（内藤・榊原の備）→ 札の裏へ。?k1212fw=0 で前
      if (K1212FW) { const t0 = performance.now(); for (let k = 0; k < 4 && this.flags._fjNext?.length && !this.over && performance.now() - t0 < 400; k++) this.update(0, F03_IDLE_INPUT, 0); }
      // 12/12 クラウドさ（重さ・全戦）：開戦の三コマ目・四コマ目に回していた近い備（depthRealTick）・布陣の行の軽い描き（fujinLightTick）・幟の林（noboriForestTick）の
      //   初めての組みも、同じ時を進めない一歩をあと数度（四コマ目を越えるまで・400ms まで）回して札の裏で済ませる（戸次川 iPhone 真似の開戦 0.05秒 83〜135ms）。
      //   開戦前の段（beforeWar）の戦は数えが進まないので何もしない。立つ物・数・場所は一コマずつ回すのと同じ。?k1212w4=0 で前
      if (K1212W4) { const t1 = performance.now(); for (let k = 0; k < 4 && !this.flags.beforeWar && (this._warF || 0) <= 4 && !this.over && performance.now() - t1 < 400; k++) this.update(0, F03_IDLE_INPUT, 0); }
      // 12/23 クラウド F63（?f63ui=1・既定は切）：馬に乗る将・侍の K697 の写し（k1345Geo）を札の裏で先に作る。乱数の並びは k1345_buhin.js の空引きで前と同じ
      // 12/24 F82（重さ e09・?f82pre=1・既定は切）：上の写しの作り置きだけを入れる口（?f63ui は札の重なり避けの直しも一緒に入るので、作り置きだけを量れるように）。
      //   松川で援軍の一騎目の作り 80ms→8ms（描いて量った・乱数の並びは k1345_buhin.js の空引きで同じ）
      //   ?f82pre の座り姿は侍の形（騎馬・侍・将は侍の形＝援軍の騎馬も）と、今もう馬に乗っている兵の形だけ（使わない足軽の座り姿を作らない）
      if (F73FALL_B) { try { f73FallHold(k1345Geos()); } catch (e) { /* 12/25 F73 ?f73fallcp（既定は切）：控えられなければ戦の中で前のとおり読み戻す */ } }
      if (K0101Y && K0101_PRE[this.def?.key]) { try { f41PreRun(this, K0101_PRE[this.def.key]); } catch (e) { /* 作れなければ戦の中で前のとおり */ } }   // 1/01 一コマの山
      if (F41PRE && F41_PRE[this.def?.key]) { try { f41PreRun(this, F41_PRE[this.def.key]); } catch (e) { /* 12/25 F41 ?f41pre（既定は切）：作れなければ戦の中で前のとおり */ } }
      if (F88TKF_B && !F88NO.includes('t')) { try { f88TabaPrep(this); } catch (e) { /* 12/26 F88 ?f88tkf（既定は切）：城攻めの戦の竹束の材質を札の裏で組む。組めなければ戦の中で前のとおり（taketaba.js） */ } }
      if (this.def?.k564Pre) { try { this.def.k564Pre(this); } catch (e) { /* 12/31 K564：戦ごとの描き方の先組み（稲葉山の焼け跡）。組めなければ戦の中で前のとおり */ } }
      if ((F41MNR_B || F41D07_B) && this.def?.f41Pre) { try { this.def.f41Pre(this); } catch (e) { /* 12/25 F41 ?f41mnr（既定は切）：作れなければ戦の中で前のとおり */ } }
      if (F73ARI_B && this.def?.f73Pre) { try { this.def.f73Pre(this); } catch (e) { /* 12/25 F73 ?f73ari（既定は切）：作れなければ戦の中で前のとおり */ } }
      if (F63UI_B || F73D15) { try { k1345Prewarm(); } catch (e) { /* 戦の中で作る */ } }
      if (F73D15 && f73PreRows(this)) { try { f73PreRun(this, f73PreRows(this)); } catch (e) { /* 12/25 F73 ?f73d15（既定は切）：作れなければ戦の中で前のとおり */ } }
      else if (F82PRE) { try { const sk = new Set(['s']); for (const u of this.army?.units || []) if (u.mounted && u.look) { const D = k1345Kind(u.look, u); if (D) sk.add(D.key); } k1345Prewarm(sk); } catch (e) { /* 戦の中で作る */ } }
      if (F24PROG) { try { f24ProgWarm(this); } catch (e) { /* 12/25 F24 ?f24prog（既定は切）：組めなければ戦の中で前のとおり */ } }
      // 12/24 クラウド F73（?f73fall=1・既定は切）：K697 の体の倒れた形（四方向）を札の裏で先に作る（army_ground.js f73FallPrewarm・乱数は空引きで前と同じ・形は同じ）
      //   （読み込みの札の裏では作らない。戦の中で一歩に一つずつ作る＝f73FallTick。読み込みはどの戦でも延びない）
      // 12/24 クラウド F73（?f73d15=1・既定は切）：d15 天目山の 20.2 秒の山（一歩 153〜276ms＝途中の騎馬を馬に乗せる所で K697 の座り姿の写しを初めて作る 164ms）を、
      //   上の F63 の作り置き（k1345Prewarm・乱数の並びは空引きで前と同じ）で札の裏へ回す。写しの式も ?f73kgeo と同じ速い道にする（形は同じ）
      if (ROOT1227) { try { rootWarm(this, F03_IDLE_INPUT); rootWarmIdle(this, F03_IDLE_INPUT); } catch (e) { /* 12/28 重さの根 R4（?root1227=1・既定は切）：温められなければ前のとおり */ } }
      try { k1886Narabe(this); } catch (e) { console.error(e); }   // K1886：近くに味方が足りない戦は、後ろの備の者を画に出る前に組の置き場へ
      if (F76PROG) { try { f76ProgWarm(this); } catch (e) { /* 12/25 F76 ?f24prog（既定は切）：具足・兵の束・木の束の描き方を札の裏で組む。組めなければ戦の中で前のとおり */ } }
    } catch (e) { console.error(e); } finally { this.hud.introWaiting = iw; }
  }
  // 12/11 改修17 t45：部品ごとの時間（sub_prof.js・window.__subprof で入る）。本の update は _update
  update(dt, input, controlDt = dt) {
    // 12/24 F12（?f12rng・?f12kiba）：戦の更新の間は戦の乱数、その中の見た目の所（仕草・土ぼこり・しぶき・カメラ）は見た目の乱数（f12_rng.js）
    if (F12RNG) { if (!this._f12w) { this._f12w = 1; simReseed(); f12UuidGuard(THREE); visWrap(this.army, 'idleFx'); visWrap(this.world, 'puff'); visWrap(this.world, 'spray'); visWrap(this.world, 'addDistantArmy'); visWrap(this.player, 'updateCamera'); } return simRun(this.update1, this, [dt, input, controlDt]); }
    return this.update1(dt, input, controlDt);
  }
  update1(dt, input, controlDt = dt) {
    // 12/14 spawn_hide.js：一コマの終わり（描く前）に、見える所へ新しく出た敵を画面の外へ移す
    try { return this.update0(dt, input, controlDt); } finally { if (F73FALL_B) { try { f73FallTick(this); } catch (e) { /* 次の歩で */ } }   // 12/24 F73 ?f73fall：K697 の体の倒れた形を一歩に一つずつ先に作る（この歩の更新が 12ms を越えていれば次の歩）
       if (f66StdOn()) { try { f66StdFinal(this); } catch (e) { /* 12/23 F59：寄せ直せなければ前のまま */ } } try { spawnHide(this); } catch (e) { /* 移せなければ元のまま */ } try { warpGuard(this); } catch (e) { /* 12/16 Kaito：一コマの飛びの見張り（warp_guard.js）が出来なくても戦は進む */ } try { popWatch(this); } catch (e) { /* 数えられなくても戦は進む */ }
      try { this.army?._rbLate?.(this.camera); } catch (e) { /* 次のコマで返る */ }   // 12/29 kaito2 T1：体を返した後に台本が視点を大きく振る戦（野田福島の開戦の引き）で、34m 先の兵が一コマだけ体の無いまま映った → 視点が最後に動いた後（どの帰り道でも通る一か所）でもう一度返す
      try { unitDrawView(this.camera); } catch (e) { /* 次のコマで */ }   // 12/30 zenbu-v1：カメラが最後に動いた後の視界を units.js の行列の省きへ渡す（?v1gai=0 で前）
    }
  }
  update0(dt, input, controlDt = dt) {
    // 12/16 クラウドせ：戦の定義（def）を V8 の速い形へ（obj_shape.js fastProps・始めと三秒ごと・?k1216df=0 で前）
    // 12/27 F41（?f41proto=1・既定は切）：三秒ごとの据え直しは、そのたびに def を原型に据え直して V8 の「原型の確かめ」を消し、戦の中で毎回 150〜600 の手の最適化をまとめて捨てさせていた
    //   （稲葉山 60 秒で捨て 2,705→1,970・Android の掃除の元）。始めの一度（battle.js 929 行）だけにして据え直さない（def の中身・読みの答えは同じ）
    if (!F41PROTO && !(this._dfT > this.t - 3 && this._dfT <= this.t)) { this._dfT = this.t; fastProps(this.def); }
    this._f41u0 = performance.now();   // 12/13 F41：このコマの更新の始まり（hud_jk の ?f41portrait が、重いコマに顔の撮りを重ねないために見る）
    subBegin();
    try { return this._update(dt, input, controlDt); } finally { subMark('残り（音・印・HUD）'); subEnd(); }
  }
  _update(dt, input, controlDt = dt) {
    this.army.ctlDt = controlDt;   // 12/15 本人の馬の脚を実際の経過で回す（army_anim）
    if (globalThis.__K665 && globalThis.__K665.owner === this && globalThis.__K665.done < globalThis.__K665.gates.length) { try { fillGateGaps(this); } catch (e) { console.error(e); } }   // K665 段の途中で建った門の脇も埋める
    if (this.ended) return;
    // 12/01 K564 全戦共通の記憶の見張り（一秒ごとに測り、天井の手前で描いていない物から返す）。戦ごとの早い return（退き口・終幕・前置き）の前に置き、どの場面でも回す
    //   場面から外れた形の GPU の buffer を数コマに分けて返す掃除（gpu_gc）も同じ所で回す（金ヶ崎の退き口など、下の早い return の場面では回っていなかった）
    { let t0 = psB(); gpuGcTick(this, dt, gpuResourceCaches); psE('gpuGc', t0); t0 = psB(); memGuardTick(this, dt, this.game?.renderer); psE('memoryGuard', t0); }   // 改修26 の測り（perf_sec.js・普段は何もしない）
    // 11/27 K716/K723：毛利・上杉（11/27 クラウドわ：武田 d も同じ型で d06 87秒・d13 108秒で倒れたので足す）の「信長で出陣」回は、本人（総大将）が先手より前で囲まれて一分で倒れる。敵の組の本人への倍だけ0.05に（一太刀の床も def.floorGmMin で0.25まで下げる）和らげる（味方との斬り合いは今のまま・戦が自分で決めた倍は上書きしない）
    if ((this.G.lord ? /^(m\d\d_|u\d\d_|d\d\d_)/ : /^m09_/).test((BATTLES[this.index] && BATTLES[this.index].id) || this.def.id || '') && ((this._lordSoftT = (this._lordSoftT || 0) - dt) <= 0)) { if (this.def.floorGmMin === undefined) this.def.floorGmMin = F72LEAK ? F72_FLOOR_LORD : (rt) => (rt.G.lord ? 0.25 : 0.5); this._lordSoftT = 1; for (const g of this.army.groups) if (g.team !== this.player.u.team && g.dmgMultPlayer == null) g.dmgMultPlayer = 0.05; }
    // 11/27 K719：今川 i07 寺部・i10 桶狭間・i11 刈谷は、通常回も信長で出陣回も本人が囲まれて倒れる。毛利・上杉の信長回と同じく、敵の組の本人への倍を0.15に・一太刀の床を下げる（味方との斬り合いは今のまま）
    if (/^i(07|10|11)_/.test((BATTLES[this.index] && BATTLES[this.index].id) || this.def.id || '') && ((this._imaSoftT = (this._imaSoftT || 0) - dt) <= 0)) { if (this.def.floorGmMin === undefined) this.def.floorGmMin = F72LEAK ? F72_FLOOR_IMA : (rt) => 0.25; this._imaSoftT = 1; { const pu = this.player.u; if (pu?.alive && pu.maxHp && pu.hp < pu.maxHp * 0.28) pu.hp = pu.maxHp * 0.28; } for (const g of this.army.groups) if (g.team !== this.player.u.team && g.dmgMultPlayer == null) g.dmgMultPlayer = this.G.lord ? 0.06 : 0.15; }
    // 出陣札を読む間は兵と任務を止める。有岡は直接刻む試走でも開戦札を待つ。
    if (this.hud.introWaiting && (this.game.battle === this || (this.def.waitForIntro && !this.over))) return;
    // 12/10 JPjoy t8（試し遊び「出陣の札の間も裏で戦が進む・森部は任務4まで」）：出陣の釦の札が見えている間は、待ちの印が下りていても戦を止める（全戦）
    if (this.game.battle === this && typeof document !== 'undefined' && !this._goGateOff) { const ig = document.getElementById('intro-go'); if (ig && !document.getElementById('intro')?.hidden) return; }
    // 初めの振り向く練習では、兵・飛び道具・任務の時計をまとめて止める。
    const practice = this.turnPractice;
    if (practice?.active && !this.over && this.player.u.alive && !this.choice) {
      this.player.updateLook(dt, input);
      practice.swipe += Math.abs(input.touchDx || input.dx || 0);
      this.player.updateCamera(dt, this.camera); this.army._rbLate?.(this.camera);
      // 11/7 kaito（始まってすぐ動かせないとバグと思われ離脱）：棒・鍵で歩こうとした時と、三秒たった時も練習を閉じて動かす
      practice.t = (practice.t || 0) + dt;
      const walk = input.key?.('KeyW') || input.key?.('KeyA') || input.key?.('KeyS') || input.key?.('KeyD') || (input.axis && Math.hypot(input.axis.x, input.axis.y) > 0.18);
      if (practice.swipe >= 64 || walk || practice.t > 3) { practice.active = false; practice.done = true; }
      this.hud.update(0, this);
      return;
    }
    veilEnd(this); const veiled = veilBegin(this);
    // F12VEIL：幕が明けたコマか、前に見た時から本人が 15m 超えて置き直されたコマ（幕でない止め＝出陣の札・前置きの間の置き直しも）に、霧の見通しと戻しの待ちを決め直す
    if (F12VEIL) { const pu = this.player?.u?.pos, mv = pu && this._f12Px !== undefined && (pu.x - this._f12Px) ** 2 + (pu.z - this._f12Pz) ** 2 > 225;
      //   置き直した初めのコマはカメラがまだ前の遠い所にあり（追いつくのは描く時）、山の陰を前のカメラから決めてしまうので、続く三コマも決め直す
      if ((this._f12Veil && !veiled) || mv) this._f12N = 4;
      if (this._f12N > 0 && !veiled && this.army) { this._f12N--; for (const u of this.army.units) { u._fogSeeAt = 0; u._chT = 0; } }
      this._f12Veil = veiled; if (pu) { this._f12Px = pu.x; this._f12Pz = pu.z; } }   // 12/04 kaito 宇佐山⑬：暗転・幕・黒い場面の間は兵を止め、本人は傷を受けない（筋書きの時計は進む）
    if (F84CTX && this.resumeCp && (this.resumeCp.t ?? this.resumeCp.t0 ?? 0) > 0 && this._prologue && !this._prologue.done) { try { prologueSkip(this); this.flags.f84ctxPro = 1; } catch (e) { /* 飛ばせなければ前のまま */ } }   // 12/25 F84 ?f84ctx=1：段の記録から続ける時は進軍の序を繰り返さない（f84_leak.js）
    checkpointTick(this);   // 戦の途中の保存：初めのコマで保存した段から続け、段が進むたびに書く（battle_checkpoint.js）
    if (!(window.__apx && window.__apx.noretry) && retryTick(this, input, RETRY_SPACE, dt)) return;   // x_noretry：実機で写しを切って比べる
    if ((this._spTick = (this._spTick | 0) + 1) % 120 === 1 || this._spWalk.nodes.length) singlePassSweep(this.scene, this._spWalk);
    this.environmentSound.tick(dt);
    // 11/7 kaito（全戦）：戦の間は陣太鼓がどんどん鳴る（九〜十五秒ごとに遠くの備から。町・稽古・def.noWarDrum の戦は鳴らさない）
    // 11/20 本能寺の通し（K445）：前夜の章（flags.beforeWar）と、夜明けの静かな本能寺（k15stage zenya・shizuka）の間は陣太鼓を鳴らさない。能の間に太鼓が鳴っていた
    if (!this.over && !this.withdrawal && !this.def.town && !this.def.dojo && !this.def.noWarDrum && !this.flags.beforeWar && !this.flags.hush && this.flags.k15stage !== 'zenya' && this.flags.k15stage !== 'shizuka') {
      this._drumT = (this._drumT ?? 5) - dt;
      // P1 戦の音の層（11/20 kaito「何も無いのに鳴る太鼓を消す」）：本物の打ち合いがある時だけ、その戦の方角から打つ。
      //   近くで打ち合えば本人の側の備から、遠くだけなら遠くの打ち合いの真ん中から。打ち合う兵が多いほど詰めて打つ。
      if (this._drumT <= 0) {
        const R = this.battleSound.real, P = this.player.u.pos, nearFight = this._nearFightN > 1;
        if (nearFight || R.fight > 2 || R.clash) {
          const many = Math.min(1, (R.fight + (this._nearFightN || 0)) / 40);
          this._drumT = 15 - many * 6 + Math.random() * 6;
          const at = nearFight || !(R.fight > 2 || R.clash) ? null : R.fight > 2 ? { x: P.x + R.dx, y: P.y, z: P.z + R.dz } : { x: P.x + R.clashDx, y: P.y, z: P.z + R.clashDz };
          if (at) this.army.play('jindaiko', at, 0.9); else sfx('jindaiko', 0.5);
        } else this._drumT = 2;
      }
    }
    if (this.world?.natureSolids && !(this._natReT > this.t)) { this._natReT = this.t + 2; natureRecheck(this.world); }   // 12/18 描かれない岩・木の当たりを外す（nature_solids.js）
    if (!this.startTreesCleared && this.player?.u && this.world.clearTreesAround) { this.startTreesCleared = true; this.world.clearTreesAround(this.player.u.pos.x, this.player.u.pos.z, 22); }
    // 読んでいるだけの開戦で倒れない（三戦の指定）。ただし戦場は止めない（K204 kaito 11/3・11/6「始まりから全員が動く・
    //   始まりで10秒動かない／20秒でバグと思われ離脱」）：本人が動くまでは本人を狙わせず（invuln）、二十秒で待ちを終える。
    //   字の案内（動くと、戦が始まる）は出さない（10/23 字を出さない）。
    if (this.def.waitForPlayer && !this.flags.playerReady && !this.over) {
      const P = this.player.u;
      if (this._waitInv == null) { this._waitInv = !!P.invuln; P.invuln = true; }
      this._waitT = (this._waitT || 0) + dt;
      const ready = input.left || input.right || input.quickCmd || input.pressed('KeyE') ||
        input.key('KeyW') || input.key('KeyA') || input.key('KeyS') || input.key('KeyD') ||
        (input.axis && Math.hypot(input.axis.x, input.axis.y) > 0.18) || this._waitT > 20;
      if (ready) { this.flags.playerReady = true; P.invuln = this._waitInv; }
    }
    if (this.withdrawal) {
      this.endT -= dt;
      // 追手が近ければ退き口を少し延ばす。四十秒で追撃の場面を閉じる。
      // 勝った戦の追い討ちは八秒まで（kaito 11/2 P「戦が終わった後の、何もできない待ちが長すぎる。すぐ結果へ」）
      if (this.endT <= 0 && this.withdrawal.elapsed < (this.withdrawal.losing === 1 ? 8 : 40) && this.player.u.alive && this.army.nearestEnemy(this.player.u, 28)) this.endT = 2;
      if (this.endT <= 0) {
        this.tracker.subsAlive = this.squad.filter((s) => s.alive || (s.gone && s.fleeing && s.hp > 0)).length;
        if (this.tracker.histLoss && this.player.u.alive && !this.result?.down) this.tracker.retreatOk = true;
        this.tracker.finalized = true;
        // 勝った戦は、すぐに結果へ行かず、静かになった戦場を少し歩ける（battle_aftermath.js）
        if (aftermathStart(this)) return;
        afterBattle(true, !this.result.down && this.tracker.main === true);
        this.ended = true; this.game.endBattle(this); return;
      }
      this.t += dt; this.pt += dt;
      this.army.rain = this.world.kisetsuAme ? 0 : this.world.rainLevel;
      for (let i = this.timers.length - 1; i >= 0; i--) {
        const tm = this.timers[i];
        tm.t -= dt;
        if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn(this); }
        if (this.ended || this.aftermath) return;
      }
      if (this.player.u.alive) this.player.update(dt, input);
      this.army.update(dt, this.player.u.pos, this.camera.position, this.frustum);
      this.world.update(dt, this.player.u.pos);
      castleFallTick(this, dt);   // 追撃の間も城は燃え広がる
      if (this.player.u.alive && this.player.u.hp <= 0) this.playerDown();
      if (this.player.u.alive) retreatTick(this, dt);
      this.updateArmyAids(dt);
      distantBattleTick(this, dt);
      const a = this.withdrawal.sound;
      a.heat = this.player.inCombatT > 0 ? 0.7 : 0.2;
      a.calm = this.player.inCombatT <= 0;
      a.hurt = this.player.u.hp < this.player.u.maxHp * 0.3;
      a.rain = this.world.rainLevel > 0.2;
      a.battleCalls = !this.def.allowAmbientBattleCalls || this.def.allowAmbientBattleCalls(this);
      a.campSignals = this.def.ambientCampSignals !== false;
      ambience(dt, a, this.world, this.player.u.pos, WIND_STATE.gust, this.player.yaw);
      this.player.updateCamera(dt, this.camera); this.army._rbLate?.(this.camera);
      updateHumans(this, dt);
      missionGuideTick(this, dt);
      this.hud.update(dt, this);
      return;
    }
    if (this.aftermath) {
      this.endT -= dt;
      aftermathInput(this, input, dt);
      if (this.endT <= 0) { aftermathDispose(this); afterBattle(true, true); this.ended = true; this.game.endBattle(this); return; }
      // 終幕の景色だけ進め、決着した戦の時計は止める。自分は歩いて戦場を見て回れる。
      if (this.player.u.alive) this.player.update(dt, input);
      this.world.update(dt, this.player.u.pos);
      this.army.update(dt, this.player.u.pos, this.camera.position, this.frustum);
      castleFallTick(this, dt);   // 終幕の景色の中で城が燃え落ちる
      const a = this.aftermathSound;
      a.rain = this.world.rainLevel > 0.2;
      a.flap = this.environmentSound.ctx && !this.environmentSound.dead ? 0 : (this.flagNear ? Math.max(0, WIND_STATE.gust - 0.6) : 0);
      a.pant *= Math.exp(-dt * 0.3);
      a.battleCalls = !this.def.allowAmbientBattleCalls || this.def.allowAmbientBattleCalls(this);
      a.campSignals = this.def.ambientCampSignals !== false;
      ambience(dt, a, this.world, this.player.u.pos, WIND_STATE.gust, this.player.yaw);
      this.player.updateCamera(dt, this.camera); this.army._rbLate?.(this.camera);
      updateHumans(this, dt);
      missionGuideTick(this, dt);
      this.hud.update(dt, this);
      return;
    }
    // 決着したのに閉じる時計が無いまま（終幕の途中の誤りなど）なら、三十秒で結果へ進める（金ヶ崎の負けで戦が終わらず止まった。10/28）
    if (this.over && this.endT === undefined && !this.retryOpen) { this._overWait = (this._overWait || 0) + dt; if (this._overWait > 30) this.endT = 0.1; }
    if (this.over && this.endT !== undefined) {
      // 倒れた後は Q を押したらすぐ結果へ（kaito 11/9「Q を押してから敗北画面までが長い」）
      if (this.result?.down && this.endT > 0.4 && input && input.pressed && input.pressed('KeyQ')) this.endT = 0.3;
      this.endT -= dt;
      if (this.endT <= 0 && !this.ended) { this.ended = true; this.game.endBattle(this); return; }
      // 重傷・討死の終幕も近くの戦場を映し、暗みと結果へ渡す時計を進める。
      if (this.result?.down) { this.player.updateCamera(dt, this.camera); this.army._rbLate?.(this.camera); this.hud.update(dt, this); return; }
    }
    if (!this.freezer) this.freezer = new StaticFreezer(this.scene, this.world.def.compactScenery, () => this.army.structs || []);
    subMark('頭（GC・保存・写し・太鼓）');
    this.freezer.tick(dt);
    this.updateFences(dt);
    this.updateReserves();
    this.regroupSquad();
    kamaeTick(this);
    squadHeadTick(this);
    // 退き口の時計は上の専用処理で進む。決着済みの終幕は待ち時間だけ進める。
    const pro = prologueTick(this, dt);   // 12/08 進軍の序の間は戦の時計・筋書き・大将の頭を止める（着いた所から今の戦が始まる）
    if (!this.over && !pro) { this.t += dt; this.pt += dt; }
    this.soldierVoiceTick();
    weatherPlanTick(this, BATTLES[this.index]?.id);   // 戦の途中の雨・夕暮れ
    if (!this.openSaid && this.player.inCombatT > 0 && this.t > 4 && !this.over && !this.def.dojo) {
      this.openSaid = true; this.cry('open');
    }
    // ざわめき：戦況の知らせが無い間、たまに足軽の呟きを短く挟む（8秒に一度までの決まりよりずっとまばら）
    // 11/17 K364：町・陣中（戦の外）では戦場の呟き（「来るぞ、構えよ」など）を挟まない
    if (!this.over && !this.def.town && !this.def.dojo && !this.flags.quiet && !this.flags.beforeWar && !this.flags.hush && this.flags.k15stage !== 'shizuka' && this.player.inCombatT <= 0 && !this.player.u.mobbed && this.t > 6 && this.hud.subT <= 0 && this.hud.subQ.length === 0 && (this.ambLineT ?? -99) + 30 + Math.random() * 16 < this.t) {
      this.ambLineT = this.t;
      // 敵の呟きは、敵が声の届く所（50m）にいる時だけ（陣の中で敵の声が聞こえると、敵が近いと思い違える）
      const side = Math.random() < 0.5 && this.army.nearestEnemy(this.player.u, 50, (o) => o.type !== 'dummy') ? 'enemy' : 'ally';
      this.bark(quoteLine(`${side === 'ally' ? '味方' : '敵'}の足軽`, pickLine(this, 'ambient', side, side === 'enemy' ? monOf(this) : null)));
    }
    // 手ほどきの間は、戦の段取り（after の時計）をゆっくり進め、敵の寄せを遅らせる（def.tutorialHold の秒まで）
    let tdt = dt;
    const pre = pro || preludeTick(this, dt);   // 開戦の溜め（prelude.js）：溜めの間は筋書きの時計と AI を止める
    if (pre) tdt = 0;
    if (this.holdLeft > 0 && !pre) {
      if (this.tut && this.tut.auto && !this.over) { tdt = dt * 0.3; this.holdLeft -= dt - tdt; }
      else this.holdLeft = 0;
    }
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const tm = this.timers[i];
      // 12/11：時計の中身（tm.fn）が時計を空にすると（battle_pacing・battle_retreat）、次の番号が無く tm.t で落ちた（信貴山の締めの描かずの通し）
      if (!tm) continue;
      // 溜めでも使番の足は進む。戦の筋書きの時計は待つ。
      tm.t -= pre && tm.duringPrelude ? dt : tdt;
      if (tm.t <= 0) {
        this.timers.splice(i, 1); tm.fn(this);
        // 決着・片付けで時計が消えたら、同じ輪もここで終える。
        if (this.over || this.aftermath || this.ended) return;
      }
    }
    for (let i = this.interacts.length - 1; i >= 0; i--) {
      const it = this.interacts[i];
      it.ttl -= dt;
      // K662 11/30：もう出ない札（亡骸の片付いた首など）は o.gone で外す。外さないと討ち取りの数だけ溜まり、毎コマ見回される
      if (it.ttl <= 0 || (it.gone && it.gone())) this.interacts.splice(i, 1);
    }
    // 溜めていた判断は、斬り合いが落ち着いたら出す（時間切れは待っている間は進めない）
    // 斬り合いが長く続いても 6 秒で出す（出さずに待つと、筋書きが止まって任務が空になり、古い判断が後から出る）
    if (this.pendingChoice && (!(this.player.inCombatT > 0) || this.t - (this.pendingChoice.at ?? this.t) > 6)) {
      const p = this.pendingChoice; this.pendingChoice = null;
      this.choice = { title: p.title, options: p.options, onPick: p.onPick, t: p.timeout };
      this.hud.renderChoice(this.choice);
      sfx('obj');
    }
    if (this.choice) {
      // 読む間も戦と期限を進める。押さなければ最初の選びで閉じる。
      this.choice.t -= dt;
      if (input.pressed('Digit1')) { this.pickChoice(0); input.edge?.delete('Digit1'); }
      else if (input.pressed('Digit2')) { this.pickChoice(1); input.edge?.delete('Digit2'); }
      else if (this.choice && this.choice.t <= 0) this.pickChoice(0);
      else if (this.choice) this.hud.choiceTime(this.choice.t);
    }
    this.army.rain = this.world.kisetsuAme ? 0 : this.world.rainLevel;
    this.updateHold(dt, input);
    if (!((this.nanoriT = (this.nanoriT || 0) - dt) > 0)) { this.nanoriT = 0.5; this.checkNanori(); }
    if (this.def.famous && !((this.famousT = (this.famousT || 0) - dt) > 0)) { this.famousT = 1.5; this.placeFamous(); }
    this.tutTick(dt);
    if (!this.def.dojo && !this.def.town) gateGuideTick(this, dt);
    // 行軍で列から遅れた：列の頭に印を出し、組頭が呼ぶ（どちらへ行けばよいか分からず野に立ち尽くさない）
    const hg = this.hostGroup;
    if (hg && hg.order === 'path' && !this.over && this.player.u.alive && !this.player.mounted && hg.count) {
      const c = hg.center(), d = Math.hypot(c.x - this.player.u.pos.x, c.z - this.player.u.pos.z);
      if (!this.colMk && d > 24 && !this.markers.some((m) => m.red)) {   // 敵を討てという赤い印がある間は呼ばない
        this.colMk = true;
        this.marker('_col', () => { const k = hg.center(), u0 = hg.units.find((x) => x.alive); return u0 ? { x: k.x, z: k.z, y: u0.pos.y } : null; }, '組の列');
        // 遅れた時の台詞は、任務の手引きで一度だけ知らせる。
      } else if (this.colMk && d < 12) { this.colMk = false; this.unmark('_col'); }
    } else if (this.colMk) { this.colMk = false; this.unmark('_col'); }
    // 稽古相手：4m まで寄れば稽古を始める（離れれば、また待つ）
    if (this.sparG) {
      const sg = this.sparG, su = sg.units[0];
      if (!su || !su.alive) this.sparG = null;
      else {
        const d = Math.hypot(su.pos.x - this.player.u.pos.x, su.pos.z - this.player.u.pos.z);
        if (!sg.focus && d < 4) { sg.focus = this.player.u; sg.order = 'attack'; }
        else if (sg.focus && d > 9) { sg.focus = null; sg.order = 'hold'; }
      }
    }
    this.tutPauseTick(dt);
    this.coachTick(dt, input);
    // 台詞の間など、戦の定義が操作を止める時（rt.flags.holdPlayer）は空の入力を渡す
    //   11/7 kaito（始まってすぐ動かせないとバグと思われ離脱）：止めている間も、動こうとして一秒半たてば止めを解いて動かす（台詞は流れたまま）
    let hold = !!this.flags.holdPlayer;
    if (hold) {
      const tryMove = input.key?.('KeyW') || input.key?.('KeyA') || input.key?.('KeyS') || input.key?.('KeyD') || (input.axis && Math.hypot(input.axis.x, input.axis.y) > 0.18);
      this._holdTry = tryMove ? (this._holdTry || 0) + dt : Math.max(0, (this._holdTry || 0) - dt * 0.5);
      if (this._holdTry > 0.25) hold = false;   // 11/8 kaito：始まって1秒以内に動かせる（止めは動こうとして0.25秒で解く）
    } else this._holdTry = 0;
    if (this.player.u.alive) this.player.update(dt, hold || veiled ? (HOLD_INPUT || (HOLD_INPUT = botInput())) : input, controlDt);
    if (!this._prologue) { jikanTick(this, dt); jikanAfter(this); }
    if (!this._prologue) { sekiTick(this, dt); nearTopTick(this, dt); waveTick(this, dt); }
    if (!this._prologue) arriveTick(this, dt);
    nameTick(this);   // K1297：戦の名を下の真ん中に（k1297_name.js）
    arrowTick(this, dt);   // K1268：行き先を指す大きな矢印（k1268_arrow.js・?k1268arrow=0 で前）   // K1253：行き先に着いて何も変わらない時は任務の札を光らせる（k1253_arrive.js）   // K780 遊び時間：敵の山と段を数え、終の逆寄せの波を回す（k780_jikan.js）
    if (!this._prologue) gateTick(this, dt, hold || veiled);
    if (!this._prologue) owariTick(this);   // K1228 決着の関所（k1228_owari.js）
    if (!this._prologue) k780Tick(this, dt, hold || veiled);   // K780：本人が何もしないまま段が進んだら、進めず負けで締める（k780_guard.js）
    this.army.playerRunning = this.player.running && Math.hypot(this.player.u.vel.x, this.player.u.vel.z) > 3;
    // 後に回したヒントを、手ほどきが済んでから一つずつ
    // 古くなったヒント（60秒より前の事）は捨てる
    if (this.hintQ.length && !this.tut && !this.tutPause && !this.hud.hintBusy() && (this.hintGapT = (this.hintGapT || 0) + dt) > 3) {
      this.hintGapT = 0;
      while (this.hintQ.length && this.t - this.hintQ[0].t > 60) this.hintQ.shift();
      if (this.hintQ.length) this.hint(this.hintQ.shift().id);
    }
    this.camera.updateMatrixWorld();
    this.projView.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projView);
    subMark('本人・時計・札');
    if (this.ai && !this.over && !veiled && !this._prologue && !(this.prelude && this.prelude !== 'done')) this.ai.update(dt);
    subMark('軍の頭（ai）');
    if (!veiled) this.army.update(dt, this.player.u.pos, this.camera.position, this.frustum);
    subMark('兵（army.update）');
    if (!veiled && !F88SYNC) ghostDepthTick(this, dt);   // 12/26 F88 ?f88sync：下の updateHumans の後へ移す（確かめでは効かず＝元は順のずれでなく軽い大軍の動きのずれ・?f88rad）。12/15 kaito「武将の所に数人しかいない」：近さで消える軽い兵の所に見せの兵（ghost_depth.js・?ghd=0 で前）
    ataruTick(this);
    mikataMichiTick(this);   // K1756-36：塀や崖の手前で立つ味方の組に、敵へ回る道を歩かせる（全戦）
    fenceBusyTick(this, dt);   // K713：敵の柵の前で止まった兵を動かす（全戦）
    mobSoonTick(this);
    meritPose(this);
    meritFirstIn(this);   // 12/30 K1976：一番乗り（敵の城の曲輪へ味方で一番先に入った者・?k1976nori=0 で前）
    if (this.perch) this.perch.tick(dt);   // 櫓の上の守り（perch.js）
    nakaTick(this, dt);   // 天守・櫓・御殿の中：近い時だけ中を描く・中の兵の印・中の暗さ
    if (FL.ladders.length || wallClimbing()) updateLadders(this.army, dt);   // 床の層：梯子を登っている兵を進める（docs/castle-design.md 4章）
    if (!this.over && !this._prologue && !(this.prelude && this.prelude !== 'done')) backTick(this);
    this.world.update(dt, this.player.u.pos);
    nightNotice(this);
    this.updateCouriers(dt);
    this.missionFightTick(dt);
    this.goalsDoneTick(dt);
    this.dangerTick(dt);
    subMark('世界・使番・任務');
    if (!this.over && !this.pacingExpired && !this._prologue && !jikanFrozen(this) && !gateFrozen(this)) {
      // 12/11 改修07 t45：戦ごとの段取り（def.update）の一コマの ms を輪の入れ物に残す（scriptStats(rt) で中央・p95）
      const st0 = performance.now(), ps0 = psB();
      // 戦の定義に scriptHz（回/秒）を書いた戦だけ、段取りをその回数に（溜めた dt を渡す）。rt.scriptKick = true で次のコマにすぐ回す（出来事の時）
      const sHz = this.def.scriptHz;
      if (!sHz || this.scriptKick || subEvery(this, 'script', sHz, dt)) {
        let sdt = dt;
        if (sHz && !this.scriptKick) sdt = this._subDt.script;
        else if (sHz && this._subAcc) { sdt = dt + (this._subAcc.script || 0); this._subAcc.script = 0; }
        this.scriptKick = false;
        runScriptOrders(this, this.def.update, sdt);
      }
      const SM = this._scriptMs || (this._scriptMs = new Float32Array(256));
      SM[(this._scriptMsN = (this._scriptMsN | 0) + 1) & 255] = performance.now() - st0;
      psE('script', ps0);
    } else if (!this.over && gateFrozen(this) && this.def.k89HoldTick) {
      // 12/28 K1227GZ：K1489 の関が筋書きを止めている間も、戦が def.k89HoldTick（守りの縛りなど）を書いた時だけ毎コマ回す（逆寄せの k780HoldTick と同じ形）。書かない戦は前のまま
      try { this.def.k89HoldTick(this, dt); } catch (e) { /* そのまま */ }
    }   // K780：終の逆寄せの間は、締めた筋書きを止める（win の呼び直しを防ぐ）
    needCueTick(this);   // 本人の働きだけを待つ段の印と一声（need_cue.js）
    subMark('段取り（def.update）');
    if (!this.over && !this._prologue) senjoKoe(this, dt);   // 12/09 kaito 戦場の武将の声（senjo_koe.js）
    kakareTick(this, dt);   // 12/09 kaito 「かかれ」までは歩いて寄せ、号令で駆け出す（kakare.js）
    yariMaeTick(this);   // 12/09 kaito「槍、前へ」の叫び（yari_mae.js）
    if (!this._prologue) try { tickDrums(this, dt); } catch (e) { /* 太鼓が打てなくても戦は進む */ }   // 12/09 kaito「太鼓持ちが太鼓鳴らす」を全戦へ（jindaiko_uchi.js）
    if (!this.over && !this._prologue) bushoHanashi(this, dt);   // 12/09 kaito 侍大将以上で武将が本人へ向いて話しかける（busho_hanashi.js）
    if (!this.pacingExpired && !this._prologue) nagareHousesTick(this, dt, BATTLES[this.index]?.id);   // K793：流れ帳の台詞・遠くの音・狼煙（表の無い戦は何もしない）
    if (!this._prologue) try { nagareTick(this, dt); } catch (e) { /* 流れの出来事が起こせなくても戦は進む */ }
    gateAutoTick(this, dt);   // K747：自分の側の城の門の前で「門を開ける／閉める」
    // 11/27 cloud-21（司令塔・徳川編の章の通しで負ける戦が回ごとに入れ替わり、ほぼ全部が通しの身分の本人の倒れ）：敵は弱めず AW9 も緩めず、
    //   通しの身分（侍大将以上・練習でない）の時だけ、深手で囲まれたら近くの味方の組が本人の脇へ寄る（guard_refill.js の sideGuard）。戦の紙が自分で呼ぶ戦とは重ねない
    if (!this.over && !this.G.practice && !this.G.lord && (this.G.rank || 0) >= 4 && !this.def.town && !this.def.dojo && !(this._sgOwnT > this.t - 1)) sideGuard(this, { shot: true, key: '_cmSG' });
    // K1284（kaito 12/21「味方が戦おうとしない、自分だけが戦っている」）：本人が斬り合っている（六m 内に敵二人）間は、命に関わらず、
    //   三十五m 内の近い味方の組を二つまで本人の横へ寄せて掛からせる（共通の sideGuard。敵は弱めない・兵は足さない・十秒ごと）。?k1284=0 で前
    if (K1284 && !this.over && !this.G.lord && !this.def.town && !this.def.dojo && !this.def.noAllyJoin) sideGuard(this, { hp: 1.01, nearR: 6, nearN: 2, R: 35, max: 2, cd: 10, key: '_k1284SG', skipGroup: (g) => g.noAI || g.scriptWatch || g.fixed || g.civ });
    if (this.over) { try { unstackAfterOver(this); } catch (e) { /* 終幕の散らしが出来なくても終わりの画は進む */ } }
    // 11/19 kaito（本能寺「戦が始まる前と始まった後の区別がついていない」）：戦の前の章（前夜の茶会など。flags.beforeWar）の間は、布陣の表・陣立て・新手・場面の兵を立てない。章が終わってから立てる
    // 11/21 k365-cloud-23（立ち上げの分け）：始めの一コマに重い仕事が重なる（布陣・近い備・地図・幟の林）。三コマ目から近い備、四コマ目から幟の林を立てる
    if (!this.flags.beforeWar) this._warF = (this._warF || 0) + 1;
    if (!this.over && !this.pacingExpired && !this.flags.beforeWar) { try { fujinTick(this, enemyGroup, allyGroup); fujinWakeTick(this, !!fujinFor(this)?.stayPut); fujinLeashTick(this, dt); atariTick(this, dt); if (this._warF > 2) { sayaTick(this); depthRealTick(this, enemyGroup, allyGroup); depthLeadTick(this, enemyGroup, allyGroup); } if (this._warF > 3) { fujinLightTick(this); try { teppoFarTick(this, dt); } catch (e) { this._tpFarErr = String(e && e.stack || e).slice(0, 300); } } idleParkTick(this); fujinIdleFar(this); autoReserve(this, enemyGroup, allyGroup); engageNear(this); regroupTick(this); } catch (e) { this._waitErr = String(e && e.stack || e).slice(0, 300); /* 待つ備が作れなくても戦は進む */ }
      try { blockFlagsTick(this); } catch (e) { this._waitErr = String(e && e.stack || e).slice(0, 300); }   // K470：塊の幟は上の誤りに巻き込まれず毎回
      try { autoTalkTick(this); } catch (e) { /* 会話が出なくても戦は進む */ }
      try { sceneBeats(this, enemyGroup, allyGroup); } catch (e) { /* 場面が作れなくても戦は進む（K306） */ }
      if (this._warF > 3) try { noboriForestTick(this, dt); } catch (e) { /* 幟が立てられなくても戦は進む（幟の林・nobori_forest.js） */ }
      try { encircleTick(this, dt); } catch (e) { /* 包囲の合図が出せなくても戦は進む（encircle_signal.js） */ } }
    subMark('声・流れ・布陣・場面');
    try { lullPushTick(this); } catch (e) { /* 12/16 Kaito：間が空いた時の押し寄せ（lull_push.js）が出来なくても戦は進む */ }
    try { massPushTick(this); } catch (e) { /* K467 の寄せの厚み（lull_push.js）が出来なくても戦は進む */ }
    try { bashoTick(this); } catch (e) { /* 場面の据え（basho_oshi.js）が出来なくても戦は進む */ }
    battlePacingTick(this);
    timeLimitTick(this, tdt);
    frontlineDensityTick(this, dt);
    foeLullTick(this, dt);   // 間の寄せ：本人のまわりに斬り合う敵が二十秒いなければ、近い組から三人を向ける（foe_lull.js・def.lullDraw=false で切る）
    reliefTick(this, dt);   // 崩れた隊を次の隊が助けに来る（army_relief.js）
    kumiLeadTick(this, dt);   // 足軽は組頭に従う（kumi_lead.js）
    siegeFeelTick(this, dt);
    siegeYoseTick(this, dt);
    try { fieldFrontTick(this, dt, (BATTLES[this.index] && BATTLES[this.index].id) || this.def.id || ''); } catch (e) { /* 前線の部品が出来なくても戦は進む */ }
    if (this.siegeKit && !this.over) this.siegeKit.tick(dt);
    castleFallTick(this, dt);
    fallTick(this, dt);   // 落城の流れ（castle_state.js）
    allyOrdersTick(this, dt);
    if (this.aftermath) return;
    taishoTick(this, dt);
    this.army.playerUnit = this.player?.u || null;   // 味方の隊が自分と同じ速さで進むため（army_groups.js・BH）
    taishoGuardTick(this, dt);   // 大将を囲む近習・旗本（kaito_play O）
    if (!this.def.dojo && !this.def.town && !this.over && this.player?.u) allyCover(this, this.player.u, { below: 1.01, reach: 7, near: 16, ...(this.def.allyCover || {}) });   // def.allyCover：戦ごとに受けの始まりを変える（上田 11/18）   // 自分が攻められたら家臣が囲んで受ける（BH）
    lordRetinueTick(this, dt);   // 名のある将の供回り・敵の将の救援（lord_retinue.js）
    honjinGuardTick(this, dt);   // 本陣の構え：敵が寄ると守りが円陣と槍衾に固まる（honjin_guard.js・P5）
    avHostTick(this, dt);   // 本陣・先手に本物の兵と近づくと本物になる控えの段・絵だけの大軍を隠す（av_host.js）
    allyChargeTick(this, dt);   // 本人と一緒に味方が突っ込み、敵の備も迎えに出る（ally_charge.js・11/3 AP）
    moushouAutoTick(this, dt, (BATTLES[this.index] && BATTLES[this.index].id) || this.def.id || '');
    bushoShiniTick(this, dt, (BATTLES[this.index] && BATTLES[this.index].id) || this.def.id || '');   // 12/23 討ち死にの表（busho_shini.js・docs/specs/busho_shini.md）   // 12/16 猛将の突撃（moushou_charge.js・全戦）
    pursuitTick(this, dt);   // 追い討ちの危うさ：離れて追うと恐れ・窮鼠・下知なき深追いは叱られる（pursuit.js・要件16/18）
    farBoxHopTick(this);   // 12/26 遠い兵の箱詰まりを画面の外で解く（far_box_hop.js・docs/specs/far_box_hop_1226.md）
    tsureTick(this, dt);
    allOutTick(this, dt);   // 敵も味方も全力：見える敵へ寄せる・後ろも加わる・本陣を救う・追い討ち・後詰（all_out.js・11/9）
    goalFoeTick(this, dt);   // 目標に書いた敵が行き先へ来ない時は、近い敵の備を寄せる（goal_foe.js・11/5 BQ）
    siegePathAutoTick(this, dt);   // 城攻めで行き先へ二十五秒近づけないと、使番→大旗→矢印の順に案内を強める（siege_path.js・11/10）
    k1886Tick(this);   // K1886：開戦から数秒で立つ後備えから、足りない分の組を付ける
    k1834Tick(this, dt);   // K1834：指図で借りた味方の隊を、期限が来たら前の下知へ返す
    k1842Tick(this, dt);   // K1842 能力カード（札の無い戦では何もしない）
    allyGoalTick(this, dt);   // 本人が目標へ向かうと、近くの味方の備も隊のまま一緒に進む（ally_goal.js・九-4）
    intelTick(this);
    replay3dTick(this);   // 勝った後の 3D の見返しのため、一秒に八度、自分の周りの兵の姿を決まった輪に書く（replay_3d.js・Q7）
    replayTick(this);   // 勝った後の振り返りの地図のため、二秒ごとに両軍の備の位置と人数だけを覚える（replay_map.js）
    armyHeadTick(this, dt);   // 軍の頭（士気の上下・連鎖崩壊・使番の知らせ。armyhead.js）
    battleEventsTick(this, dt);
    orphanFlagTick(this);   // K391：兵のいない幟を出さない（orphan_flags.js）
    lethalStoryTick(this, dt);   // 戦場の圧力・旗・味方の声・損耗・台本に見えない死（lethal_story.js・11/8）
    distantBattleTick(this, dt);
    campLifeTick(this, dt);
    this.updateSquadAids(dt);
    this.updateArmyAids(dt);
    subMark('寄せ・将・援け');
    // 敵が近づいたら戦い方のヒント
    if (!this.flags.hintAtk && this.army.nearestEnemy(this.player.u, 10, (o) => o.type !== 'dummy')) { this.flags.hintAtk = true; this.hint('attack'); }
    // 初めて見る物：柵のそば・敵の槍衾（一秒ごとに見る）
    if ((this.hintSeeT = (this.hintSeeT || 0) - dt) <= 0) {
      this.hintSeeT = 1;
      const P = this.player.u.pos;
      if (!this.flags.hintFence && (this.army.structs || []).some((st) => st.alive && st.seg && /柵/.test(st.name || '') && Math.hypot((st.seg[0] + st.seg[2]) / 2 - P.x, (st.seg[1] + st.seg[3]) / 2 - P.z) < 7)) { this.flags.hintFence = true; this.hint('fence'); }
      if (!this.flags.hintYari && (this.army.groups || []).some((g) => g.team !== 0 && g.formation === 'yari' && g.count > 3 && !g.routed && (() => { const c = g.center(); return Math.hypot(c.x - P.x, c.z - P.z) < 22; })())) { this.flags.hintYari = true; this.hint('yarifusuma'); }
    }
    // 危ない時（深手に近い・背後から打たれた）は、一度だけ組頭が一声かける
    if (!this.flags.dangerTip && !this.over && this.player.u.alive) {
      const pu = this.player.u, lh = this.player.lastHit;
      const low = pu.hp > 0 && pu.hp <= pu.maxHp * (this.firstBattle ? 0.65 : 0.4);
      const back = lh && lh.back && this.t - lh.t < 1.5;
      if (low || back) {
        this.flags.dangerTip = true;
        // 背中から打たれた時は「振り向け」（下がれ、ではない）。深手に近い時は「構えて下がれ」
        const ranged = lh && lh.ranged && this.t - lh.t < 6;
        // 遊び方の説明の字幕は出さず、組頭の一声だけ（五1）
        this.say('組頭', ranged ? '矢玉じゃ。物陰へ寄れ' : back && !low ? '後ろじゃ！' : '退け。列の内へ戻れ', 3);
        if (this.def.onDanger) this.def.onDanger(this);
      }
    }
    // 死が近い：大きく削られて一割八分を切った一撃は、倒れる寸前として大きく知らせる
    {
      const pu = this.player.u, ph = this.prevHp ?? pu.hp;
      if (pu.alive && pu.hp > 0 && pu.hp < ph - 1 && pu.hp < pu.maxHp * 0.18 && ph >= pu.maxHp * 0.18) this.brink();
      if (!pre && !this.over && pu.alive && pu.hp < ph - 1) sfx('woundPulse', Math.min(0.8, 0.25 + (ph - pu.hp) / Math.max(1, pu.maxHp) * 2));
      this.prevHp = pu.hp;
      this.aimedT = Math.max(0, (this.aimedT || 0) - dt);
    }
    // 重傷
    if (this.player.u.alive && this.player.u.hp <= 0) this.playerDown();
    // 本人が倒れたのに決着の札が来ない（崖・水・落石で討たれた扱いになった等）：六秒待って重傷の決着へ
    else if (!this.player.u.alive && !this.over && !this.retryOpen && !(this.t - (this._downT ?? -99) < 30)) {
      this.lostT = (this.lostT || 0) + dt;
      // 倒れた間は左下の命の棒も空にする（命が八割のまま「敗北」になって訳が分からなかった。11/8 critic60 八王子）
      if (this.player.u.hp > 0) this.player.u.hp = 0;
      if (this.lostT > 6) { this.lostT = 0; this.player.u.alive = true; this.player.u.hp = 0; this.playerDown(); }
    } else this.lostT = 0;
    // 戦場の喧噪と環境音
    let near = 0, marching = 0, allies = 0, foes = 0, horses = 0;
    this.army.forNear(this.player.u.pos.x, this.player.u.pos.z, 25, (o) => {
      if (!o.alive) return;
      if (o.target || o.atk) near++;
      if (o.isPlayer) return;
      if (o.team === this.player.u.team) allies++; else foes++;
      if (o.mounted) horses++; else if (o.moving > 0.3) marching++;
    });
    // 11/20 K411 本能寺：前夜（茶会・能・寝所）と夜明け前の静けさは、戦の足音・鬨・鎧の音を一切出さない
    const hushNight = calmPhase(this);   // K699：本能寺の前夜に加え、戦の定義の calmStage・flags.calm も静かな段
    const mute = pre || this.over || hushNight;
    this._nearFightN = mute ? 0 : near;
    setCalmSound(hushNight);
    setEveHush(hushNight || !!this.flags.beforeWar || !!this.flags.hush);   // 12/08 flags.hush：関ヶ原の霧の対陣（口火まで戦の音を立てない）   // K445 前夜は太鼓を止める（能の囃子だけ）
    setNearbyBattleSound(mute ? 0 : allies, mute ? 0 : foes, mute ? 0 : marching, mute ? 0 : horses, mute ? 0 : near);
    marchSoundTick(this, near);   // K474 進軍の段の音（march_sound.js）
    const heat = Math.min(1, near / 12);
    // 遠くの大軍どうしのぶつかり合い（world の clash）も、遠い唸りとして喧噪に混ぜる（近いほど大きく）
    let farHeat = 0;
    for (const c of this.world.clashes || []) {
      if (c.phase === 'wait') continue;
      const d = Math.hypot(c.x - this.player.u.pos.x, c.z - this.player.u.pos.z);
      farHeat = Math.max(farHeat, Math.max(0, 1 - d / 260) * 0.55);
    }
    const farSoldiers = this.battleSound.tick(dt, !mute && !this.flags.quiet && !this.flags.beforeWar && !this.flags.hush);
    this.soundFronts.tick(dt, !mute && !this.flags.quiet && !this.flags.beforeWar && !this.flags.hush, !mute && !this.flags.quiet && !this.flags.hush);
    setCrowd(mute ? 0 : Math.max(heat, farHeat, farSoldiers));
    setRain(this.world.rainLevel);
    const u = this.player.u;
    // 大勢が歩けば足音と小札の擦れる音、夕暮れは虫の音（audio.js の ambience）
    // 山場：名のある敵の武将と 25m 以内で向き合っている間は、盛り上がりの曲（climax）へ
    this.climaxT = (this.climaxT || 0) - dt;
    if (this.climaxT <= 0) {
      this.climaxT = 0.5;
      this.climax = this.t < (this.meibaUntil || 0) || u.alive && this.army.units.some((o) => o.alive && o.team !== u.team && o.type === 'busho' && o.name && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 25);
      // 12/31 クラウド v1（長の頼み・小谷の離れ）：「かかれ」のまま本人が組の真ん中から 30m より離れて二秒たったら、組を「ついて来い」へ戻す（跳ばさず歩かせる・手元 2.5m の敵とは打ち合う）。?v1kk=0 で前
      if (V1KK && u.alive && !this.over) for (const g of this.squadGroups) {
        if (g.order !== 'attack' || g.pending || g.focus || g.routed || !g.count) { g._v1kkN = 0; continue; }
        const c = g.center();
        if ((c.x - u.pos.x) ** 2 + (c.z - u.pos.z) ** 2 < 900) { g._v1kkN = 0; continue; }
        if ((g._v1kkN = (g._v1kkN || 0) + 1) < 4) continue;
        g._v1kkN = 0; g.order = 'follow'; g.dest = null; g.onArrive = null; g._gather = false; g._catchUp = true; g._deployT = -99;
        const h = this.player.travelH ?? u.heading;
        g.anchor.x = u.pos.x - Math.sin(h) * 7; g.anchor.z = u.pos.z - Math.cos(h) * 7; g.facing = h;
        for (const s of g.units) { if (!s.alive) continue; s.watch = null; s.moveTo = null; s.pressBack = null; const t = s.target?.pos; if (t && Math.hypot(t.x - s.pos.x, t.z - s.pos.z) > 2.5) { s.target = null; s.atk = null; s.charging = false; } }
      }
      // 「ついて来い」のまま組が 25m 以上遅れたら、どの組か言う
      // 11/21 K365 クラウド34：本能寺の前夜・目覚めの章（戦の前の静かな章）は『組が遅れている』を言わない
      if (u.alive && !this.flags.beforeWar && this.flags.k15stage !== 'zenya' && this.flags.k15stage !== 'shizuka' && (this.lagWarnT ?? -99) + 30 <= this.t) {
        const lag = this.squadGroups.find((g) => g.count > 0 && g.order === 'follow' && !g.pending && Math.hypot(g.center().x - u.pos.x, g.center().z - u.pos.z) > 25);
        if (lag) { this.lagWarnT = this.t; this.bark(`${this.squadGroups.filter((g) => g.count > 0).length > 1 ? GROUP_NAME[lag.kind] || '組' : '組'}が遅れている（待つか、道を空けて呼べ）`, true); }
      }
      // 動いている隊の後ろに土煙の帯（乾いた日だけ。騎馬は大きく、駆けるほど多く）。遠くの隊の動きも土煙で分かる
      const W = this.world;
      const dry = !(W.rainLevel > 0.4 || (W.wetness || 0) > 0.5 || (W.def.muddy || 0) > 0.5);
      {
        for (const g of this.army.groups) {
          if (!g.count || g.count < 4) continue;
          const c = g.center(), pc = g._dustC || (g._dustC = { x: c.x, z: c.z });
          const mdx = c.x - pc.x, mdz = c.z - pc.z, v = Math.hypot(mdx, mdz) / 0.5; pc.x = c.x; pc.z = c.z;
          if (v < 1.6 || v > 30 || Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > 220) continue;
          const cavalryN = g.units.reduce((n, x) => n + (x.alive && x.mounted ? 1 : 0), 0);
          const cav = cavalryN >= 4;
          // 寄せてくる敵の隊は、姿より先に足音・蹄の地鳴りで分かる（遠いほど遅れて、こもって届く）
          if (g.team !== 0 && Math.random() < 0.45) this.army.play(cav ? 'gallop' : 'tramp', c, Math.min(1.4, 0.5 + g.count / 40));
          // 大きな敵の隊がこちらへ寄せて来る：戦っていなければ、膝の高さから迫る隊を数秒見せる（一戦に二度まで、90 秒あけて）
          if (g.team !== 0 && !g.routed && g.order !== 'retreat' && g.order !== 'flee' && g.count >= 25 && sightPoint(this, c, 150) && u.alive && !this.over && (this.approachN || 0) < 2 && (this.approachT ?? -99) + 90 < this.t && !(this.player.inCombatT > 0) && !this.player.lock && !this.player.camShot) {
            const dd = Math.hypot(c.x - u.pos.x, c.z - u.pos.z);
            if (dd > 45 && dd < 150 && ((u.pos.x - c.x) * mdx + (u.pos.z - c.z) * mdz) / (dd * (Math.hypot(mdx, mdz) || 1)) > 0.7) {
              const ex = (c.x - u.pos.x) / dd, ez = (c.z - u.pos.z) / dd;
              if (this.player.showShot({ x: u.pos.x + ex * 3 - ez * 2.5, z: u.pos.z + ez * 3 + ex * 2.5 }, () => g.center(), 3.4, { h: 0.6, lookH: 1.8, drift: 0.5, ang: Math.atan2(ex, -ez), zoom: 18 })) {
                this.approachT = this.t; this.approachN = (this.approachN || 0) + 1;
                // 稲葉山など、台詞と任務札で伝える合図に接近演出の音を重ねない。
                if (W.def.ambientSignals !== false) this.army.play('jindaiko', c, 1.2);
                if (W.def.ambientWarCalls !== false) this.after(1.2, () => {
                  if (!this.over && !this.aftermath && W.def.ambientWarCalls !== false) this.army.play('toki', c, 1.3);
                });
                this.bark(cavalryN >= 25 ? '騎馬の大軍が来る……！' : cav ? '騎馬を交えた敵の隊が寄せて来る！' : '敵の隊が寄せて来る！', true);
                // 寄せて来る敵勢の鬨の中に、その家の言葉が混じって聞こえる
                const ft = (foeTongue(this, 'push') || []).concat([pickLine(this, 'pushing', 'enemy', monOf(this))].filter(Boolean));
                if (ft.length) this.after(2.6, () => { if (!this.over) this.bark(`敵勢「${ft[Math.floor(Math.random() * ft.length)]}」`); });
              }
            }
          }
          const n = Math.min(3, Math.floor((cav ? 1.5 : 0.6) + v / (cav ? 4 : 5) + g.count / 40));
          const ml = Math.hypot(mdx, mdz) || 1, f = { x: mdx / ml, z: mdz / ml }, sx = -f.z, sz = f.x;
          for (let i = 0; i < (dry ? n : 0); i++) {
            const lat = (Math.random() - 0.5) * Math.min(24, 4 + g.count * 0.35), back = 2 + Math.random() * 5;
            W.dustCloud(c.x - f.x * back + sx * lat, c.z - f.z * back + sz * lat, cav && v > 5);
          }
        }
      }
      // 近くに隊旗（幟・指物）があれば、風で布が鳴る（突風ほど強く）
      this.flagNear = this.army.groups.some((g) => g.team === 0 && g.count > 0 && (g.stds || []).length && Math.hypot(g.center().x - u.pos.x, g.center().z - u.pos.z) < 18);
      // 周りで戦う兵の声：近くで斬り合っている者から、ときどき掛け声や叫びが上がる（字は出さず、音の向きと遠さで）
      this.shoutT = (this.shoutT || 0) - 0.5;
      if (this.shoutT <= 0) {
        const cand = [];
        this.army.forNear(u.pos.x, u.pos.z, 22, (o) => { if (o.alive && !o.isPlayer && (o.atk || o.target) && cand.length < 12) cand.push(o); });
        if (cand.length) {
          this.shoutT = 1.2 + Math.random() * 2.2 - Math.min(0.8, cand.length * 0.06);
          const o = cand[Math.floor(Math.random() * cand.length)];
          // K635③（音の要件書「普段の戦いは短い息と掛け声」）：多くは息と力み、大きな声は時々だけ（前は1〜3秒ごとに鬨か叫び）
          { const r = Math.random(); this.army.play(r < 0.5 ? 'kiaiVoice' : r < 0.85 ? 'soldierBreath' : 'eshout', o.pos, 0.45 + Math.random() * 0.3); }   // 掛け声（声の束）半分・息・時々大きい声
        } else this.shoutT = 2;
      }
      // 深手で新たに打たれた時だけ退くよう呼ぶ。同じ声は三回の再掲まで。
      if (u.alive && !this.over && u.hp < u.maxHp * 0.3 && u.lastHitT < 8 && (this.retreatCallN || 0) < 4 && (this.retreatCallT ?? -99) + 30 <= this.t) {
        this.retreatCallT = this.t; this.retreatCallN = (this.retreatCallN || 0) + 1;
        const boss = this.G.rank >= 4 ? '御大将' : this.G.rank >= 3 ? 'お頭' : '組頭';
        const sub = this.squad.find((x) => x.alive && this.distTo(x.pos) < 25);
        if (sub) { this.bark(`${sub.name || '組の者'}「${boss}、退かれよ！　お命が！」`, true); this.army.play('eshout', sub.pos, 0.6); }
        else if (this.army.units.some((o) => o.alive && o.team === u.team && !o.isPlayer && this.distTo(o.pos) < 15)) this.bark(`味方の足軽「${voice(this, 'retreatMe')}」`, true);
      }
      // 囲まれつつあるか（四方の敵の並びと、残る退き口の広さ）
      if (u.alive && !this.over) this.checkEncircle(); else this.encircle = null;
      // 自分を狙って火蓋を切ろうとしている敵の鉄砲がいれば、画面の縁が赤く脈打つ
      if (u.alive) this.army.forNear(u.pos.x, u.pos.z, 60, (o) => { if (o.alive && o.type === 'gun' && o.team !== u.team && o.atk && o.atk.ranged && o.atk.target === u) this.aimedT = Math.max(this.aimedT || 0, 0.7); });
      // 組が半分より減ったら、戦いの合間に怯えた声が漏れる
      // おかしい所 269 稲葉山（12/10 クラウドす）：一万を超える勝ち戦（味方が敵の倍）でも「皆、討たれまする」「死にとうない」が続いた。
      //   両軍の数（def.force）で味方が敵の倍を越える間は怯えの声を出さない（全戦共通・?k269=0 で前）
      const winBig = () => { if (!K269) return false; try { const f = this.def.force?.(this); return !!f && f.a > 0 && f.b >= 0 && f.a >= f.b * 2; } catch (e) { return false; } };
      if (u.alive && !this.over && this.player.inCombatT > 0 && this.squadFear() > 0.5 && (this.fearT ?? -99) + 35 < this.t && !(winBig() && (this.fearT = this.t - 25, true))) {   // 勝ち戦の間は十秒おきに見直す
        const sub = this.squad.find((x) => x.alive && this.distTo(x.pos) < 25);
        if (sub) {
          this.fearT = this.t;
          this.say(sub.name || '組の者', voice(this, 'fear'), 2);
          this.army.play('umeki', sub.pos, 0.4);
        }
      }
      // 騎馬の突撃が初めてこちらへ来た時だけ、その方へ目を向けさせる（どこから来るか分かるように）
      if (u.alive && !this.cavSeen && !this.player.lock) {
        const cv = this.army.units.find((o) => o.alive && o.team !== u.team && o.charging && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 32);
        if (cv) { this.cavSeen = true; this.player.cine = { x: cv.pos.x, z: cv.pos.z, t: 0.9 }; this.bark(voice(this, 'cavCome'), true); }
      }
    }
    // この刻の背後・包囲の知らせを先に扱ってから、隊への助言を選ぶ。
    tacticsCueTick(this, dt);
    const lowK = u.alive && u.hp < u.maxHp * 0.3 ? 1 - u.hp / (u.maxHp * 0.3) : 0;
    // 11/11 要件9：主人公の恐れ（ゲージなし）。中＝息が上がる・高＝ときどき細い耳鳴りと音のこもり（二十秒に一度まで）
    const dread = u.alive && !this.over ? this.player.dread || 0 : 0;
    if (dread > 0.65 && !(this.dreadRingT > this.t)) { this.dreadRingT = this.t + 20; deafen(0.15 + (dread - 0.65) * 0.6); }
    ambience(dt, { heat, calm: near === 0, rain: this.world.rainLevel > 0.2, hurt: u.alive && u.hp < u.maxHp * 0.3, hurtK: lowK, march: Math.min(1, marching / 20), night: this.world.timeKey === 'dusk' || this.world.timeKey === 'night', climax: this.climax && !this.over,
      battleCalls: !this.def.allowAmbientBattleCalls || this.def.allowAmbientBattleCalls(this),
      campSignals: this.def.ambientCampSignals !== false,
      wet: this.world.rainLevel > 0.3 || (this.world.wetness || 0) > 0.5 || (this.world.def.muddy || 0) > 0.5,
      flap: this.environmentSound.ctx && !this.environmentSound.dead ? 0 : (this.flagNear ? Math.max(0, WIND_STATE.gust - 0.6) : 0),
      // 息は乱戦の必死さにも合わせる（囲まれると荒く、斬り合いの間は浅く。kaito 11/1「兵の声」）
      summer: this.isSummer ?? (this.isSummer = /夏/.test(this.def.date ? this.def.date(this) : '')), after: this.world.timeKey === 'after',
      pant: u.alive && !this.player.mounted ? Math.max(0, 1 - this.player.sta / (this.player.maxSta * 0.45), u.hp < u.maxHp * 0.3 ? 0.45 + lowK * 0.5 : 0, u.mobbed ? 0.5 : this.player.inCombatT > 0 ? 0.22 : 0, lethalPant(this.army), dread > 0.35 ? (dread - 0.35) * 0.9 : 0) : 0 }, this.world, u.pos, WIND_STATE.gust, this.player.yaw);
    encounterTick(this, dt);
    this.player.updateCamera(controlDt, this.camera);
    this.army._rbLate?.(this.camera);   // 12/27 根の直し②二段目（?root1227=1 の時だけ在る・heichou_army.js）：動かした後のカメラに映る兵へ、描く前に体を返す
    // def.camSway(rt, camera)：船の上の戦など、視点そのものを揺らす（11/8 critic60 木津川「船が動いていない」）。毎コマ lookAt で作り直すので積もらない
    if (this.def.camSway && !S.reduceMotion) { this.def.camSway(this, this.camera); this.camera.updateMatrixWorld(); }
    // 11/21 cloud-05：def.lateUpdate(rt, dt)：一コマの終わり（兵を描く前）に戦の側で一度だけ走らせる（本能寺：本物の数の上限を、波・布陣・新手が足した後に守る）
    if (this.def.lateUpdate && !this.over) { try { this.def.lateUpdate(this, dt); } catch (e) { /* 上限の見張りが走らなくても戦は進む */ } }
    updateHumans(this, dt);   // 近くの兵を骨の入った人で描く（humans.js）
    // 12/26 F88（?f88sync=1・既定は前のまま）：見せの兵の置き場（ghost_depth.js）を、本物の点（REAL_PTS）と軽い兵を押し出す輪の中心（ARMY_P）を書き直した後の同じコマで決める。
    //   前は兵が動いた直後（army.update の後）に決め、その後で本物がさらに動き・カメラが動いてから updateHumans が REAL_PTS を書き直していた。本物が一コマで 1.5m の内へ入ると、
    //   見せの兵は「軽い大軍が描く」と見て返し、軽い大軍は「本物が立つ所」と見て描かず、一人消えた（もしも if13 関ヶ原 932・docs/status/f88_near/k844_932/README.md）
    if (F88SYNC && !veiled) ghostDepthTick(this, dt);
    staticBatchTick(this);   // 動かない物を材質ごとの束で描く（static_batch.js）
    if (!this._openStep && this.t >= 1.2) openStep(this);   // 開戦の詰め（K204）
    idleAid(this, dt);   // 本人が手を離している間の味方の救い（K203）
    missionGuideTick(this, dt);
    leaderFollowTick(this, dt);   // ついていく相手の青い印と離れすぎの知らせ（全戦）
    goalCountTick(this, dt);   // 目標の数（先手 18／30）と討つ相手の居場所（全戦）
    veilEnd(this);   // 宇佐山⑬：見えない間に減った本人の命を戻す
    // 端末がかなり熱い時は、画面の札の更新を毎秒十回に（毎秒二十枚の間は二コマに一度。遅れた分の時間はまとめて渡す）
    if ((window.__heatBackgroundLevel || 0) >= 2 && dt > 0) {
      this._hudAcc = (this._hudAcc || 0) + dt;
      if ((this._hudN = (this._hudN || 0) + 1) % 2) return;
      dt = this._hudAcc; this._hudAcc = 0;
    }
    this.hud.update(dt, this);
  }

  // 戦ごとの音の決まり（川・夜・風・寒さ・台詞の鳴らし方）。silence は全部を既定へ戻すので、開戦と「直前から再開」の後に掛け直す
  //   （K313 11/15：再開で silence だけが走り、夜の戦に昼の鳥が鳴き、川の音が消え、決めた台詞だけの戦に周りの声が混ざった）
  soundScene() {
    const def = this.def;
    setScene({ locatedBattleVoices: !!def.world?.locatedBattleVoices, noAmbientCalls: !!def.noAmbientCalls, scriptedBattleVoices: !!def.scriptedBattleVoices,
      syntheticBattleSound: !!def.syntheticBattleSound });
    setScene({ syntheticSound: !!def.world?.syntheticSound, river: (def.world && (def.world.water || (def.world.streams && def.world.streams.length))) ? 0.5 : 0, night: def.world && (def.world.time === 'dusk' || def.world.time === 'night'), wind: def.world && def.world.time === 'storm' ? 1 : 0.3, cold: !!(def.world && def.world.snow) });
  }

  playerDown() {
    const u = this.player.u;
    this._downT = this.t; this.hud?.saigoAka?.();   // 1/1 雲JP48：hud の無い呼び手（試しの見本）でも落ちない
    // 倒れた姿を残して、同じ戦の中で戻る所を選べるようにする。
    u.hp = 0;
    u.alive = false;
    u.fall = 1; u.deadT = 0;
    if (this.D.perma) {
      fadeAway(4);
      this.banner('討たれた。命を落とした', this.player.downCause() || `${this.G.name}、この地に果てる`);
      // 討死でも「誰に・何で・どこから」を一行で（重傷の時と同じ手がかり。kaito 10/1）
      const lhp = this.player.lastHit;
      let whyP = false;
      if (lhp && this.t - lhp.t < 14) {
        this.killerUnit = lhp.source?.alive ? lhp.source : null;   // 倒れた後、討った敵の頭上に大きな▼（何にやられたかを絵で。kaito 墨俣）
        const who = lhp.name || { ashigaru: '敵の足軽', samurai: '敵の侍', busho: '敵の武将', bow: '敵の弓', gun: '敵の鉄砲', cavalry: '敵の騎馬' }[lhp.type] || '敵';
        const how = lhp.kind === 'fire' ? '焼かれた' : lhp.kind === 'rock' ? '打たれた' : lhp.ranged ? lhp.kind === 'arrow' || lhp.type === 'bow' ? '矢を射込まれた' : '撃たれた' : lhp.mounted ? '馬上から突かれた' : lhp.back ? '背後から突かれた' : lhp.side ? '横から突かれた' : '正面から打ち負けた';
        this.downReason = `${who}に${how}。`;
        this.say('', this.downReason, 3.2);
        whyP = true;
      }
      this.say('', '――槍を握ったまま、膝が崩れた。', 4);
      this.finish({ down: true, dead: true }, this.def.downDelay ?? lethalDownDelay(this.army) ?? (whyP ? 7 : 5));
      return;
    }
    this.G.injured = true;
    fadeAway(3.5);   // 戦場の音が遠のく
    this.banner('討たれた。もう戦えない', this.player.downCause() || '味方に担がれ、後方へ送られた');
    // 何にやられたかを一行で（次にどうすればよいかの手がかりも添える）。そのあと遠のく音の一行
    const lh = this.player.lastHit;
    let why = false;
    if (lh && this.t - lh.t < 14) {
      this.killerUnit = lh.source?.alive ? lh.source : null;
      const who = lh.name || { ashigaru: '敵の足軽', samurai: '敵の侍', busho: '敵の武将', bow: '敵の弓', gun: '敵の鉄砲', cavalry: '敵の騎馬' }[lh.type] || '敵';
      const how = lh.kind === 'fire' ? '焼かれた' : lh.kind === 'rock' ? '打たれた' : lh.ranged ? lh.kind === 'arrow' || lh.type === 'bow' ? '矢を射込まれた' : '撃たれた' : lh.mounted ? '馬上から突かれた' : lh.back ? '背後から突かれた' : lh.side ? '横から突かれた' : '正面から打ち負けた';
      // 次の手の説明（「次は：…」）は添えない（五1）
      this.downReason = `${who}に${how}。`;
      this.say('', this.downReason, 3.2);
      why = true;
    }
    this.say('', '――戦場の音が遠のいていく……', 3);
    this.finish({ down: true }, this.def.downDelay ?? lethalDownDelay(this.army) ?? (why ? 7 : 5));
  }

  // 行軍・待ちを飛ばす
  skip() {
    const msg = this.def.canSkip && this.def.canSkip(this);
    // 飛ばせる場面でなければ、いま出ている台詞を一つ送る（長い台詞の列を読み終えたら先へ）
    if (!msg) { this.hud.nextSub(); return; }
    // 飛ばした場面の台詞は捨てる（「ここで待て」の後に「かかれ」が重なって、どちらか分からなくならないように）
    this.hud.subQ.length = 0; this.hud.subT = 0;
    this.def.skip(this);
  }

  // 負ける前の危うさ：味方の戦える者が山の半分・三割を切り、敵より少ない時、組頭が声で知らせる（二度まで）。
  // 戦ごとの負けの条件は様々なので、数の崩れだけを見る。味方の旗の向きも添えて、どこへ戻ればよいかを言う。
  dangerTick(dt) {
    if (this.over || this.def.dojo || this.def.town || !this.player.u.alive || this.t < 30) return;
    if ((this._dangerScan = (this._dangerScan || 0) - dt) > 0) return;
    this._dangerScan = 2;
    let A = 0, E = 0;
    // 戦の定義が帰した（despawn で消えた）味方は「討ち減らされた」と数えない（11/5 小牧で見つけた・全戦）
    const seen = this._dangerSeen || [], now = new Set(this.army.units);
    let gone = 0;
    for (const o of seen) if (!now.has(o)) gone++;
    const alive = [];
    for (let _a = this.army.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
      if (!o.alive || o.isStruct || o.civ || o.fleeing || o.type === 'dummy' || o.type === 'porter' || o.isPlayer) continue;
      if (o.team === 0) { A++; alive.push(o); } else E++;
    }
    this._dangerSeen = alive;
    if (gone) this._dangerPeak = Math.max(A, (this._dangerPeak || 0) - gone);
    this._dangerPeak = Math.max(this._dangerPeak || 0, A);
    const step = this._dangerStep || 0, peak = this._dangerPeak;
    const want = A < peak * 0.3 ? 2 : A < peak * 0.5 ? 1 : 0;
    if (want <= step || E <= A || (this._dangerT ?? -99) + 40 > this.t) return;
    // おかしい所 578 岩村城（12/10 クラウドわ）：味方29,120・敵1,992 の時に組頭「味方がもう持たぬ！このままでは戦が崩れる」。
    //   本物の兵だけを数えるので、画面の両軍の数（def.force）で味方が敵の倍を越える間は危うさの声を出さない（全戦共通・?k578=0 で前）
    if (K578) { try { const f = this.def.force?.(this); if (f && f.a > 0 && f.b >= 0 && f.a >= f.b * 2) return; } catch (e) { /* 数が取れない戦は前のまま */ } }
    this._dangerStep = want; this._dangerT = this.t;
    this.missionDangerUntil = Math.max(this.missionDangerUntil || 0, this.t + 12);
    // 説明の札は戦が自分の文を書いた時だけ（五1）。ふつうは組頭の声だけで知らせる
    const dangerText = this.def.missionDangerText?.(this);
    if (dangerText) this.hud.notices.push(dangerText, 95, 12, 'warn', () => !this.over && this.t < this.missionDangerUntil);
    const u = this.player.u.pos;
    let best = null, bd = 1e9;
    for (let _a = this.army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
      if (g.team !== 0 || g.routed || !g.count || g.isPlayerSquad) continue;
      const c = g.center(), d = Math.hypot(c.x - u.x, c.z - u.z);
      if (d > 12 && d < bd) { bd = d; best = c; }
    }
    // 向きは本人の見ている向きで言う（東西南北は地図の北と食い違う戦がある。11/6 真田丸の「北の味方の旗へ寄れ」が敵の丸だった）。「味方」の字も使わない（五1）
    const dir = best ? allyPlace(best.x, best.z, u, this.player.yaw + (this.player.camYawOff || 0)) : '';
    const where = best && bd < 120 ? `${dir}の旗へ寄れ` : '組を寄せて列を保て';
    this.say('組頭', this.def.missionDangerSpeech?.(this) || (want === 2 ? `味方がもう持たぬ！　このままでは戦が崩れる。${where}` : `味方が討ち減らされておる。${where}`), 3.5);
  }

  // 負けの理由：落とした任務・直前の知らせ・その時の自分の居場所から、一続きの文にする
  loseReason() {
    const clean = (t) => String(t || '').replace(/^使番「|」$/g, '').replace(/。$/, '');
    const fail = [...this.objectives].reverse().find((o) => o.state === 'fail' && o.kind === 'main') || [...this.objectives].reverse().find((o) => o.state === 'fail');
    const B = this._lastBanner && this.t - this._lastBanner.at < 25 ? this._lastBanner : null;
    let s = '';
    if (B) s += `${clean(B.t)}${B.s ? '。' + clean(B.s) : ''}。`;
    if (fail) s += `任務「${clean(fail.text)}」を果たせなかった。`;
    const g = this.missionGuide, far = g && g.marker && g.distance > 40;
    const u = this.player.u;
    let mates = 0;
    this.army.forNear(u.pos.x, u.pos.z, 15, (o) => { if (o.alive && o.team === 0 && !o.isPlayer && !o.fleeing && !o.isStruct) mates++; });
    s += far ? `その時、任務の印「${g.label}」から${Math.round(g.distance)}歩離れていた。印のそばで戦おう。` : mates < 3 ? 'その時、そばに味方がほとんどいなかった。味方の列から離れずに戦おう。' : '味方の旗のそばで、任務の札に書かれた事を先にしよう。';
    return s;
  }

  // 敵が見えない待ち時間は、任務をしくじる時間に数えない。
  // 見える寄せを受けてから三十秒は、動く・構える・戦う猶予を残す。
  missionFightTick(dt) {
    if (this.over || this.def.dojo || this.def.town || this.missionFightAt !== undefined) return;
    this.missionFightScan = (this.missionFightScan || 0) - dt;
    if (this.missionFightScan > 0) return;
    this.missionFightScan = 0.5;
    const enemy = this.army.nearestEnemy(this.player.u, 28,
      (u) => u.type !== 'dummy' && !u.isStruct && sightPoint(this, u.pos, 28));
    if (enemy) this.missionFightAt = this.t;
  }

  // 右の目標を全部果たしたら、その場で締めて数秒で勝利へ（kaito 11/3 BD：果たしたのに歩き回らせない）
  goalsDoneTick(dt) {
    if (this._closing && !this.over) {
      closingFoesTick(this);
      if (this.t >= this._closing.at) { const c = this._closing; this._closingDone = true; this._closing = null; this.finish(c.info, Math.min(c.delay, 6)); }
      return;
    }
    if (this.over || this.def.dojo || this.def.town || this.tracker.main === false || this.t < 20 || !this.player.u.alive) return;
    // 止めておいた勝ちは、残る段が無くなった所で締める
    if (this.heldWin) { if (this.tracker.main === true && !stagesLeft(this)) { const h = this.heldWin; this.heldWin = null; this.finish(h.info, h.delay); } return; }
    if (stagesLeft(this) > 0) { this.goalsDoneT = 0; return; }
    const mains = this.objectives.filter((o) => o.kind === 'main');
    if (!mains.length || mains.some((o) => o.state !== 'done') || (this.orderObjectives?.size && [...this.orderObjectives.values()].some((o) => !o.state))) { this.goalsDoneT = 0; return; }
    // 11/8（App Store「森部　目標の武将を倒すと敗北」・全戦）：勝ちの印（tracker.main）が立たないまま締めると負けになる。
    //   名のある将を討った時に共通の namedKill が札を済みにしただけの時は締めず、戦固有の勝ちの判定を待つ。
    if (this.tracker.main !== true) { this.goalsDoneT = 0; return; }
    this.goalsDoneT = (this.goalsDoneT || 0) + dt;
    if (this.goalsDoneT < 2.5) return;
    this.flags.goalsClosed = true;
    this.finish({}, 4.5);
  }

  canFailMission() {
    if (this.player.u.alive && this.t < (this.missionDangerUntil || 0)) return false;
    return this.def.dojo || this.def.town || !this.player.u.alive ||
      (this.missionFightAt !== undefined && this.t - this.missionFightAt >= 30);
  }

  victoryText() {
    const stage = stageNow(this);   // 戦の段階（stages.js）：右上の一行と同じ
    if (stage) return stage.line;
    if (VICTORY_TASKS[this.def.key]) return VICTORY_TASKS[this.def.key];
    const main = this.objectives.find((o) => o.kind === 'main' && !o.state);
    return main ? main.text.replace(/^使番「|」$/g, '').split(/[。／]/)[0] : '下知の任務を最後まで果たす';
  }

  finish(info = {}, delay = 6) {
    // 12/05 F19 K746（kaito「武田側でプレイしてるのにミッション失敗が『門へ進む味方が崩れ、攻めを続けられなくなった』。織田視点」）：
    //   側を入れ替えた写し（def.sideFlip：d07・d10・d11・d14・c15）は元の戦の update を丸ごと呼ぶので、元の本人の側の負け（tracker.main＝false で締める）が
    //   そのまま出ていた。元の本人の負け＝入れ替えた本人の側の勝ちなので、写しの勝ち（dWin）で締め直す。本人が討たれた時（down）と、写しが自分で決めた勝ち負けはそのまま
    if (this.def.sideFlip && !this.over && !info.down && !info.flipOwn && this.tracker.main === false && !this.flags.dWon && typeof this.def.dWin === 'function' && this.player?.u?.alive) {
      this.tracker.main = null;
      this.def.dWin(this);
      // 写しの勝ちが締めまで行かなかった時（元の戦が先に F.ending を立てていた等）は、ここで勝ちとして締める
      if (this.tracker.main === true) {
        if (!this.over && !this._closing && !this.heldWin) return this.finish({ flipOwn: true }, delay);
        return;
      }
      this.tracker.main = false;   // 写しが勝ちにしなかった時は元の通り
    }
    // 負けの理由を札に残す（戦ごとの文が無い時は、落とした任務と直前の知らせから組む）
    if (!info.down && this.tracker.main === false && !info.failureReason && !this.over) info.failureReason = this.loseReason();
    if (jikanRescue(this, info)) return;   // K780：終の逆寄せの間に負けで締めかけたら、逆寄せを締めて勝ちのまま（k780_jikan.js）
    if (offerRetry(this, info, delay)) return;
    // K780 遊び時間（kaito 12/06「少しの戦いでステージが終わってしまう」）：十二分より前の勝ちは、締める前に敵の新手の逆寄せを本人が退ける（k780_jikan.js）
    if (jikanHold(this, info, delay)) return;
    // 目標の段を全部果たすまで勝ちに締めない（kaito 十1・11/5 小谷「京極丸に上がっただけで合戦に勝利」・全戦）。
    //   大将を討った・数を減らした等で勝ちが立っても、残る段がある間は戦を続け、最後の段に入った所で締める（heldWinTick）。
    //   戦固有の終幕（scriptedEnd）は戦が自分の段を締めた物なので止めない。
    if (!this.over && !info.down && !info.scriptedEnd && this.tracker.main === true && !this.def.dojo && !this.def.town && stagesLeft(this) > 0) {
      if (!this.heldWin) console.warn('目標の段が残るまま勝ちに締めかけた', this.def.key, stageNow(this)?.i);
      this.heldWin = { info, delay };
      return;
    }
    // K1228 決着の関所（kaito 12/27「突然ゲームが終わったらおかしい」・k1228_owari.js）：本人が最後の一手をしていない勝ち・目の前で敵が斬り合うままの勝ちは、まだ結果へ進めない
    if (owariHold(this, info, delay)) return;
    // 落城（docs/castle_fall_spec_1107.md）：城の戦は大将を倒しても札を出さず、崩れ・旗・結末・余韻を流してから締める
    if (fallIntercept(this, info, delay)) return;
    // 締めの場面（十四4・BV kaito 11/6「目標を果たしたら急に『務めを果たした』で締めず、その戦の締めの場面まで遊ばせる」）：
    //   勝った戦は勝ち鬨と敵の総崩れ、退き口の戦（DUTY）は味方と退く所を、本人が動ける間（CLOSING_SEC 秒）見せてから札と結果へ。
    //   戦固有の終幕（scriptedEnd）は戦が自分で締めるので重ねない。締めの間に来た勝ち負けの知らせは受けない
    if (this._closing && !this.over) return;
    if (!this.over && !info.down && !info.scriptedEnd && !info.noClosing && !this._closingDone && this.tracker.main === true && !this.def.dojo && !this.def.town && this.player.u.alive) {
      this._closing = { at: this.t + CLOSING_SEC, info, delay };
      closingScene(this);
      return;
    }
    if (this.over) {
      // 勝敗が決まった後の追撃でも本人の討死・重傷を結果へ残す。
      if (this.withdrawal && info.down) { this.result = { ...this.result, ...info, outcomeReason: 'あなたが討たれた' }; this.tracker.main = false; this.endT = delay; }
      return;
    }
    memShedEnd(this);   // 12/03 勝ち負けの演出・曲の替わりより先に、描いていない形を返す（実機 道明寺は勝った0.15秒後に落ちた。mem_guard.js）
    // K1756-76（b2）：目標を全部果たしたかを戦功の帳へ渡す（上官の評価の上がり幅の決め・state.js superiorDelta）
    if (this.tracker.main === true) this.tracker.allGoals = !!fiveGoals(this)?.rows?.every((r) => r.done);
    this.over = true;
    if (!info.down) castleFallStart(this);
    // 最後の目標を済ませたら止まらず勝利の場面へ（戦固有の終幕は指定どおり）
    if (!info.down && !info.scriptedEnd && this.tracker.main === true && !this.def.dojo && !this.def.town) {
      victoryMoment(this, '勝利'); delay = Math.min(delay, 4.5);
      // 締めの前に置いた戦固有の終幕（開城・和睦の札と台詞の after）が八秒以内にあれば、それが出るまで結果の札を待たせる（11/5 大河内で見つけた・全戦）
      //   11/6 共通の係：十二秒まで待つ。下の endT の四秒半の上限がこの待ちを消していたので、待ちの長さを覚えて上限にする（一宮城・山崎・伊賀の頼み）
      const pend = this.timers.reduce((m, tm) => tm.t <= 12 ? Math.max(m, tm.t) : m, 0);
      if (pend) delay = Math.max(delay, Math.min(13.5, pend + 1.5));
      this._endCap = delay;
    }
    document.getElementById('rain-mark')?.remove();
    if (this.world.dayClock) this.world.dayClock.stopped = true;
    // 戦の後の静けさ（太鼓が止み、烏と遠いうめき声と風）
    // 戦固有の終幕は指定した秒数で閉じる。終幕の後に共通の追撃を重ねない。
    // 勝った戦は追い討ちと余韻を挟まず、勝ちの札を見せてすぐ結果へ（kaito 11/2 P「何もできない待ちが長すぎる」）
    const retreat = !info.down && !info.scriptedEnd && this.tracker.main === false && !this.def.dojo && !this.def.town;
    if (!retreat) afterBattle(true, !info.down && this.tracker.main === true);
    if (!info.down && this.tracker.main === true && this.def.dojo) {
      sfx('victory', 0.9); this.army.celebrate(0);
      // 勝鬨：「えい、えい、おう」を三度。生き残った味方が多いほど厚く
      const n = this.army.units.filter((o) => o.alive && o.team === 0).length;
      const v = 0.55 + Math.min(0.55, n / 160);
      for (const t of [1.1, 3.3, 5.5]) this.after(t, () => { this.warSpeech.crowd('eiei', this.player.u.pos, v); this.warVoices.play('eiei', this.player.u.pos, v); });
      if (!this.def.dojo) this.after(2, () => this.cry('win'));
    } else if (!info.down && this.tracker.main === false && !info.defeatSignalsHandled && !info.retreatSignalHandled && !(info.scriptedEnd && this.world.def.scriptedBattleSignals) && !(info.scriptedEnd && this.def.scriptedEndSignals)) {
      // 負け戦：退き太鼓が鳴り、遠くで敵の勝鬨が上がる（退く戦は法螺貝と退き太鼓）
      if (!this.def.onRetreatSignal) {
        const retreatSound = this.def.nobiki ? 'sig_nobiki' : 'sig_nobiki_taiko';
        const retreatSource = this.def.retreatSignalSource?.(this);
        // 距離の遅れは音の出口で一度だけ付ける。戦が生存者を探しても見つからない時は、耳元に架空の合図を足さない。
        if (retreatSource) this.army.play(retreatSound, retreatSource, 0.7);
        else if (!this.def.retreatSignalSource) sfx(retreatSound, 0.7);
        this.after(1, () => this.bark(`味方の侍「${voice(this, 'withdraw')}」`, true));
        this.after(2.4, () => {
          hush(4);
          // 田野など、実兵の音だけで描く戦には架空の遠い戦闘音を足さない。
          if (!this.world.def.localBattleSound) sfx('far', 0.8);
        });
      }
    }
    this.tutEnd();
    if (this.pendingChoice) { const p = this.pendingChoice; this.pendingChoice = null; p.onPick(0); }
    if (this.choice) this.pickChoice(0);
    this.result = info;
    if (this.def.onFinish) this.def.onFinish(this, info);
    if (info.down) this.tracker.main = false;
    const won = this.tracker.main === true;
    const wins = {
      inou: '林勢は崩れ、手負いの柴田勝家は残兵をまとめて退いた',
      okehazama: '毛利新介が今川義元を討ち取った',   // 足軽に毛利新介の手柄を数えない（11/6 桶狭間の頼み）
      moribe: '長井・日比野の両将を討ち、斎藤勢を墨俣へ退けた',
      sunomata: '三度の寄せから柵を守り抜いた',
      shitaragahara: '柵を守り、武田勢を退けた',
      anegawa: '浅井の寄せを退けた',
    };
    info.outcomeReason = info.down ? 'あなたが討たれた' : info.taisho === 'a' ? '味方の大将が討たれた'
      : won ? (info.taisho === 'b' ? info.capture ? '敵の大将を捕らえた' : '敵の大将が討たれた' : '') || wins[this.def.key] || (this.lastMainDone ? `「${this.lastMainDone.split(/[。／]/)[0]}」を果たした` : '主の任務を果たした')
      : String(info.failureReason || '主の任務を果たせなかった').split(/[。！？\n]/)[0];
    finishMerit(this, info);
    // 負けても、果たした目標（①〜⑤）は一つ十点の戦功に数える（11/8 上田「①〜④を果たしても戦功0点」）
    if (!won && !this.tracker.specials.some((sp) => sp.goalSteps)) {
      try { const done = (fiveGoals(this)?.rows || []).filter((r) => r.done).length; if (done) this.tracker.specials.push({ label: `果たした目標（${done}つ）`, pts: done * 10, goalSteps: true }); } catch (e) { /* 目標の無い戦 */ }
    }
    this.tracker.subsAlive = this.squad.filter((s) => s.alive).length;
    this.tracker.finalized = true;
    // 戦固有の締め（scriptedEnd）は戦の指定した長さのまま。共通の締めは四秒半か、上で待つと決めた終幕の長さまで
    this.endT = won && !info.down && !info.scriptedEnd ? Math.min(delay, Math.max(4.5, this._endCap || 0)) : delay;
    if (won && !info.down) { if (K1211_16 && !info.scriptedEnd && !this.def.dojo && !this.def.town && !DUTY.has(this.def.key)) winRoutFoes(this); showVictory(this); }
    if (retreat) retreatStart(this, BATTLES[this.index]?.id);
    // 勝った時は、どの戦も「合戦に勝利」を大きく一度（勝鬨・味方の方を向く。戦が自分の見せ場を持つ時はそちら。退き口の戦は勝ちと呼ばない）
    if (won && !info.down && !this.flags.victoryShown && !this.def.dojo && !['kanegasaki', 'mikatagahara', 'honnoji'].includes(BATTLES[this.index]?.id)) victoryMoment(this, this.def.victoryTitle || '合戦に勝利');
    // 退き口へ移る際の古い待ちの破棄を済ませてから、固有の合図を予約する。
    if (!info.down && this.tracker.main === false && this.def.onRetreatSignal) this.def.onRetreatSignal(this);
  }

  defer(ms, fn) {
    if (this.disposed) return;
    const cancel = () => clearTimeout(timer);
    const timer = setTimeout(() => { this.cleanupTasks.delete(cancel); if (!this.disposed) fn(); }, ms);
    this.cleanupTasks.add(cancel);
    return timer;
  }

  dispose() {
    try { arrowHide(); nameHide(); } catch (e) { /* 片付け */ }   // K1268・K1297：戦を出たら上の矢印と下の戦の名を隠す
    if (this.disposed) return;
    timeLimitHide();
    try { hideUchijini(); } catch (e) { /* 札が無くても片付けは進む */ }
    this.disposed = true;
    this.scene.userData.battleDisposed = true;
    try { f41RsvRelease(this.army); } catch (e) { /* 片付けは進む */ }   // 12/25 F41（?f41rsv の時だけ）：表の将のために作った顔の絵を手放す
    // 12/19 K365 F56（K564 続けて遊ぶ記憶・?f56leak=1 で入・既定は切）：戦を出た後も、部品の外の並び（humans_runtime の WANT_U・main.js の _inst0・f10_texfree の見回りの途中）が
    //   兵・形を掴み、Battle と型付き配列（約 200MB）が次の戦まで残っていた。片付けの時に、その控えを空にする（描く物は変わらない）
    // 12/19 K365 F18（?f18leak=1・既定は切）：F56 の手放しに加え、モジュールの変数（world_water の F41W_DEF・b_shitaragahara の shArmy）が前の戦の定め・軍勢を掴んでいたのも外す
    if (F18LEAK) for (const f of (globalThis.__f18leakHooks || [])) { try { f(this); } catch (e) { /* 手放せなくても片付けは進む */ } }
    if (F51LEAK) for (const f of (globalThis.__f51leakHooks || [])) { try { f(this); } catch (e) { /* 手放せなくても片付けは進む */ } }   // 12/23 F51：将ごとの具足の控えを手放す（busho3d.js）
    if (F56LEAK || F18LEAK) for (const f of (globalThis.__f56leakHooks || [])) { try { f(this); } catch (e) { /* 手放せなくても片付けは進む */ } }
    this.ended = true;
    if (!this.earlySound)   // earlySound が残る＝札を開けずに捨てた前倒し（K1360）。戦の中の印に触らず、下で家の曲も止めない
    if (!this.game.battle || this.game.battle === this) { markInBattle(false); noteBattleEnd(); }
    const errors = [];
    const clean = (fn) => { try { fn(); } catch (error) { errors.push(error); } };
    // 描く側から先に外す。終了した戦を同じコマの残りでも更新しない。
    if (!this.game.battle || this.game.battle === this) { clean(disposeAstcWorker); if (!this.earlySound) clean(silence); }
    clean(() => this.game.releaseBattleFrame?.(this));
    for (const fn of this.cleanupTasks) this.owner.script.own(fn);
    this.cleanupTasks.clear();
    clean(() => this.owner.dispose());
    // 12/11 改修02：前の戦を掴み続ける模様の外の控え（mem_chain の MC_RETAIN=Battle で見つけた道）を戦と一緒に放す
    clean(hinstRelease); clean(hvatRelease); clean(kibaFarRelease);
    if (F63LEAK || F18LEAK) clean(runBattleExit);   // 12/19 F18：?f18leak=1 は F56・F63 の手放しも一緒に入れる。F63：戦の外の控えが前の戦を掴む道を断つ（?f63leak=1・F56 の ?f56leak と重ならない物・f63_leak.js に足した放す手を全部呼ぶ。紙 docs/status/f63_leak_1219.md）
    if (F84LEAK) clean(runF84Exit);   // 12/23 F84：fence_busy.js の柵の控え ほか（f84_leak.js）
    if (F73LEAK) clean(runF73Exit);   // 12/23 F73：props.js の高井楼の形の控え（f73_leak.js・?f73leak=1）
    if (F44LEAK) clean(runF44Exit);   // 12/19 F44：all_out.js の rankMap ほか（f44_leak.js）
    if (F57LEAK) clean(releaseNear10);   // 12/19 F57：最後の十人の兵（__near10.list）が戦ごと残る道を断つ（?f57leak=1）
    clean(() => { const M = globalThis.__memGuard; if (M && M.rt === this) memGuardReset(); });
    if (globalThis.__K665?.owner === this) globalThis.__K665 = null;   // K665 塀と門の記録を戦と一緒に捨てる（終えた戦を掴み続けない）
    clean(() => disposeBodiesWorker(this.army));
    this._spWalk.nodes.length = this._spWalk.next.length = 0;
    this._spWalk.materials = null;
    // 素材の収集は片付け時だけ。支度中の全走査と、使わなくなった素材の抱え込みを避ける。
    const resources = battleResources([sharedUnitResources(), sharedHumanResources(), sharedNatureResources(), sharedFlagResources(), sharedArmorResources()], sharedAssets);
    resources.add(this.scene);
    resources.add(HORSE_HOOK.made); HORSE_HOOK.made.length = 0;
    // 遠さで切り替える形など、場面から外れている物も拾う。
    resources.add({ ...this.world });
    resources.add(this.flags);
    for (const u of this.army.units) resources.add([u.mesh, u.human?.root]);
    this.army.spawnJobs.length = 0;
    this.army.pendingSpawn = 0;
    document.getElementById('rain-mark')?.remove();
    this.timers.length = 0;
    clean(() => { soloRelease(this.army); });   // 11/30 K481：兵の形が前の戦の束を掴まないよう、預けた配列を戻す（GPU の束を返す前に）
    clean(() => { disposeRetry(this); });
    clean(() => { aftermathDispose(this); });
    clean(() => { disposeMerit(this); });
    clean(() => { missionGuideDispose(this); encounterDispose(this); leaderFollowDispose(this); goalCountDispose(this); });
    clean(() => { if (this.dodgeRing) {
      this.scene.remove(this.dodgeRing); this.dodgeRing.geometry.dispose(); this.dodgeRing.material.dispose(); this.dodgeRing = null;
    } });
    clean(() => { this.environmentSound.dispose(); });
    clean(() => { this.warVoices.dispose(); });
    clean(() => { this.warSpeech.dispose(); });
    clean(() => { staticBatchDispose(this); });
    // 軽い描き方（VAT）の控えも外す。lastArmy が戦の兵の表をつかみ、描く時は戦がまるごと残った（11/8 docs/crash_1108.md）
    clean(() => { vatReset(null, null); });
    clean(() => { disposeBattleHumans(this, resources); });
    clean(() => { disposeBattleFlags(resources); });
    clean(() => { document.getElementById('rangedui')?.remove(); });
    clean(() => { this.army.disposeRangedFx(); });
    clean(() => { this.army.disposeStains(); });
    clean(() => { campLifeDispose(this); });
    clean(() => { if (this.world.dispose) this.world.dispose(); });
    clean(() => { dropFgIdle(null); });   // K626（11/23 クラウドわ）：戦を出たら面の束の待ちを全部捨てる（作った world が this.world と違う時も前の戦を掴ませない）
    clean(() => { disposeBattleGround(resources); });
    // 人や旗の表を空にした後の共用品だけ残す。外れた素材は次の戦を待たず返す。
    clean(() => { resources.protect([sharedUnitResources(), sharedHumanResources(), sharedNatureResources(), sharedFlagResources(), sharedArmorResources()]); });
    clean(() => { releaseHorseStyles(); });   // 11/19 k365-cloud-43：戦ごとに増える毛色・馬具の形を返す
    clean(() => { releaseFlagGpu(); });
    // K643（11/24 クラウド Sanae）：同じ頁で戦を続けると、家ごとの旗の布・材質が戦ごとに溜まった（十戦で材質 230→577・絵 152→311）。
    //   ほかの戦が生きていなければ、旗の表をまるごと手放す（次の戦は初めの戦と同じに描き直す）
    clean(() => { if (!this.game?.battle || this.game.battle === this) { flagMatsRelease(); noboriMatsRelease(); stdCacheRelease(); dropFlagCache(); } });   // 11/19 k365-cloud-43：戦に出ない家の旗の布が GPU に残るのを返す
    clean(() => { resources.dispose(); });
    this.scene.clear();
    this.scene.background = this.scene.environment = null;
    // 矢の関数（=>）は this（この戦）をつかむので、戦をつかまない空の関数を使う（cgt.js が場面を持ち続けると戦がまるごと残った。11/8）
    this.scene.onBeforeRender = this.scene.onAfterRender = NOOP;
    clean(() => cgtBind(null)); clean(jkRelease); clean(fieldMapRelease); clean(gpuGcRelease); clean(noboriForget); clean(kumiRelease); clean(segScratchClear); clean(() => goalSignRelease(this)); clean(() => goalRingRelease(this)); clean(releaseLiveKeyMats);
    SOLIDS.length = 0; nakaReset(); flReset(); resetLadders();
    resetGates();   // 城門の記録（siege_gate.js の REG）も閉じた戦の分を手放す。次の城攻めまで閉じた戦が丸ごと残っていた（11/17 記憶の測り）
    clean(() => this.game.renderer?.renderLists.dispose());
    this.world.onWet = this.world.onBolt = null;
    this.world.scene = null;
    this.scene = null;
    this.world = null;
    this.army.spawnJobs.length = 0;
    this.army.onKill = this.army.onSignal = this.army.play = this.army.seatYield = this.army.spawnGuard = this.army.spawnSeen = null;
    this.ai = null;
    this.noboriFlags.length = 0;
    this.pendingChoice = this.choice = null;
    this.flags = {};
    this.army.units.length = this.army.groups.length = 0;
    this.army.scene = this.army.world = null;
    this.army = this.player = this.environmentSound = this.warVoices = this.warSpeech = null;
    this.squad.length = this.squadGroups.length = this.tomoUnits.length = 0;
    this.game = this.hud = this.camera = null;
    // 11/21 cloud-28（K481 戦→ホーム→次の戦で JS が戦ごとに増えた）：戦の定義の中に閉じた戦（rt）を持ち続ける所がある
    //   （例 b_okehazama.js の OKE_RT）。この戦が残っても、言う・寄せの圧・固め（freezer）などの関数や入れ物から
    //   兵・地形・場面が丸ごと残らないよう、残りの持ち物を外す。関数は空の関数に替え、遅れて呼ばれても落ちない。
    for (const k of Object.keys(this)) {
      if (BATTLE_KEEP.has(k)) continue;
      const v = this[k];
      if (typeof v === 'function') this[k] = NOOP;
      else if (v && typeof v === 'object') this[k] = null;
    }
    if (errors.length) console.error('戦の片付けで失敗しました', errors);
  }

  // ---------------- 軍勢の印：隊旗・号令の届き・行き先 ----------------
  // 号令が届くまでの間（近い隊はすぐ、遠い隊ほど遅い）
  orderDelay(g, id) {
    // 乱戦の声が届く所だけ直に命じる。遠方は使番の足で決まる。
    // 11/18 K365：「ついて来い」「集まれ」は組頭の背と旗が見える六十m までは使番を待たずに動く（天王寺の打って出・追い討ちで、遅れた組へ使番が回る間、組がその場に残った）
    // 11/18 クラウド kaito2：組の真ん中だけで測ると、置き去りの兵がいて真ん中が12m を越えた時、本人の3m 先の兵にも使番を待たせていた
    //   （河田の浅瀬の段・act bot：「突撃」から3秒で手勢5人とも動かず、号令は follow・使番待ちのまま）。声の届く兵が一人でもいれば直に伝える
    const reach = id === 'follow' || id === 'gather' ? 60 : (id === 'move' || id === 'attack') ? 25 : 12;
    let d = this.distTo(g.center());
    if (d > reach) for (const u of g.units) if (u.alive && !u.gone) { const e = this.distTo(u.pos); if (e < d) d = e; if (d <= reach) break; }
    // 11/19 K365：「ついて来い」「集まれ」は使番の足で九十 m 先まで十秒待たせない（長久手：本人が先へ出て組が遠い時、follow が最大10秒遅れた）。四秒で頭打ち
    // 12/30 K341-2（号令で組が動かない・残り＝遠い組が使番の分だけ遅れる）：「かかれ」「進め」「退け」ほかも d/9 秒の頭打ちが無く、
    //   九十 m の組で十秒・二百 m で二十二秒、本人が号令しても組が立ったままだった。どの号令も使番の待ちは六秒で頭打ち（?k3412=0 で前）
    if (d <= reach) return 0;
    if (id === 'follow' || id === 'gather') return Math.min(4, d / 9);
    return K3412 ? Math.min(6, d / 9) : d / 9;
  }
  // 号令を隊に伝える。遠い隊は前の号令に戻し、使番が着いた時に切り替える
  relayOrder(g, id, before) {
    const dl = this.orderDelay(g, id);
    if (dl <= 0 || !before) {
      if (g.pending) g.pending = null;
      const reply = g._commandReply;
      this.after(0.3, () => { if (!g.pending && g._commandReply === reply) this.replyGroup(g, false, true); });
      return 0;
    }
    const now = snapOf(g);
    applySnap(g, before);
    // 同じ号令を重ねて出しても、走っている使番の着く時は変えない
    if (g.pending && g.pending.id === id) {
      const st = g.pending.st;
      if (ORDER_KEYS.every((k) => st[k] === now[k]) && st.dest?.x === now.dest?.x && st.dest?.z === now.dest?.z && st.anchor.x === now.anchor.x && st.anchor.z === now.anchor.z) return g.pending.t;
    }
    // 12/30 K341-2（?k341r=1・既定は切）：「続け・かかれ」（move・attack）は使番の足（距離÷9 秒＝九十m で十秒）を待たせず、陣太鼓と法螺貝の合図として
    //   百五十m までは四秒以内に届ける（follow・gather の四秒の頭打ちと同じ。使番の馬は出さない）。それより遠い組は今まで通り使番
    if (K341R && (id === 'move' || id === 'attack') && dl <= 150 / 9) {
      const t4 = Math.min(4, dl), tag = { id, st: now, t: t4 };
      tag.apply = () => {
        if (g.pending !== tag) return;
        g.pending = null;
        if (!g.count || g.routed) { g._commandStatus = '届かず'; g._commandReply = null; return; }
        applySnap(g, tag.st);
        for (const u of g.units) if (u.alive) u.aiT = 0;
        this.replyGroup(g, false, true);
      };
      g.pending = tag;
      this.after(t4, tag.apply);
      return t4;
    }
    g.pending = { id, st: now, t: dl };
    this.sendRunner(g, dl);
    return dl;
  }
  // 号令の前の隊の様子を覚えておく（遠い隊へは使番が届けるまで前のまま。player.command が号令を変える直前に呼ぶ。
  //   毎コマ全隊の写しを作っていたのをやめた＝ごみを減らす。10/21）
  snapSquadGroups() { for (const g of this.squadGroups) g._snap = snapOf(g); }
  // 号令を取り消す時のために、組の今の号令を覚える・戻す（player.command）
  squadSnaps() { return this.squadGroups.map((g) => [g, snapOf(g)]); }
  restoreSquad(list) {
    for (const [g, st] of list || []) {
      if (!g.count) continue;
      g.pending = null; g._gather = false; g._commandReply = null;
      g._commandStatus = '取消済';
      applySnap(g, st);
      this.replyGroup(g, true);
    }
  }
  // 隊の返事：隊旗が一斉に前へ傾き、兵が「応」と槍を上げる
  //   返事は士気で変わる：崩れかけの隊は旗が揺れるだけで槍も上がらず、動揺した隊は控えめに
  replyGroup(g, soft, command = false) {
    if (!g.count) return;
    const reply = command ? g._commandReply : null;
    if (command) g._commandReply = null;
    if (reply) {
      const unable = g.team === 0 && g.morale < 18;
      g._commandStatus = unable ? '怯える' : '届いた';
      const who = GROUP_NAME[g.kind] || '組';
      this.hud.flash(unable ? `${who}は怯えて動けない` : `${who}に「${reply.order}」が届いた`);
    }
    if (g.team === 0 && g.morale < 18) {
      if (reply) this.bark(`${reply.who}は怯えている`, true);
      return;
    }
    if (g.morale < 35) soft = true;
    for (const s of g.stds || []) s.userData.std.dipT = 0.9;
    let k = 0;
    for (const u of g.units) {
      if (!u.alive || u.target || u.atk || u.isPlayer) continue;
      const d = (k++ % 5) * 0.06 + Math.random() * 0.1;
      this.after(d, () => { if (u.alive && !u.atk) u.cheer = soft ? 0.6 : 0.85; });
    }
    // 忍んで進む間（戦の定義が flags.quiet を立てる）は声を出さない。返事は旗の動きと字幕だけ
    if (this.flags.quiet) { if (reply) this.bark(`${reply.who}「……承知」`); return; }
    if (reply) {
      this.bark(`${reply.who}「${reply.word}」`);
      this.army.play('fukusho', g.center(), soft ? 0.35 : g.morale > 70 ? 0.85 : 0.7);
    } else sfx('ack', 0.2 + 0.35 * this.volumeAt(g.center()));
  }
  // 隊旗を持たせる者：旗持ちか、隊の真ん中の後ろ寄りで動ける者
  pickCarrier(g, avoid, at) {
    const p = this.player.u;
    // 名のある武将・馬上の者には持たせない（武将は采配を執る。旗は旗持ちが持つ）
    const c = g.center(), f = g.forward();
    let best = null, bs = Infinity;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer || u === avoid || u.stdHeld || u.stdPickup || u.fleeing || u.noTarget || u.name || u.type === 'busho' || u.type === 'porter' || u.type === 'dummy' || u.woundOut || u.rearWound || u.downed || u.dropped || u.dragging || u.climb || u.perch || u.pinT > this.army.time || u.stagger > 0) continue;
      if (u.mounted && g._kind !== 'cavalry') continue;
      const dx = u.pos.x - c.x, dz = u.pos.z - c.z;
      let sc = at ? Math.hypot(u.pos.x - at.x, u.pos.z - at.z) : Math.abs(dx * f.z - dz * f.x) + Math.max(0, dx * f.x + dz * f.z) * 0.8;
      if (at && (sc > 12 || Math.abs(u.pos.y - at.y) > 1.8 || this.army.wallBetween(u.pos, -1, at))) continue;
      // 開戦時は、自分から離れた者を優先する。落ちた旗を拾う時は近さを守る。
      if (!at && g.team === p.team) sc += Math.max(0, 4.5 - Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z)) * 10;
      // 既に旗を担う兵を優先し、組頭は最後に選ぶ。
      if (!at) sc += u.banner || u.isStandard ? -20 : u === g.leader ? 20 : 0;
      if (sc < bs) { bs = sc; best = u; }
    }
    return best;
  }
  attachStd(s, u) {
    const d = s.userData;
    if (MK1227M && d.std?.clothRoll && s.children[0]) s.children[0].rotation.y = 0;   // 寝た時に回した竿（横手）を戻す
    if (d.carrier && !d.std.down) d.carrier.stdHeld = false;
    d.carrier = u; u.stdHeld = true;
    u.stdPickup = null;
    if (d.std.picker) d.std.picker.stdPickup = null;
    d.std.picker = null; d.std.down = false; d.std.downT = 0;
    stdMud(s, false); d.std.cloth.geometry = d.std.clothGeo; d.std.cloth.visible = true; s.rotation.z = 0;
    u._stdMove = u._stdMove || { x: u.pos.x, z: u.pos.z };
    u.mesh.add(unmirror(s));   // 兵の根は左右に映してある（units_look.js）。幟の字は映し返す
    s.userData.std.baseY = u.mounted ? 1.05 : 0.1;
    s.position.set(0.34, s.userData.std.baseY, -0.06);
    s.rotation.set(0, 0, 0);
    // 兵の体格の違いで旗の高さが変わらないように
    s.scale.set(1 / u.mesh.scale.x, 1 / u.mesh.scale.y, 1 / u.mesh.scale.z);
  }
  // 隊旗は開戦後に一秒ごとに持たせる（scanStandards）。支度（battle_programs.js）で同じ材質の描き方を先に作るための見本（11/17 K365：開戦0秒に隊旗の束の描き方が組まれて止まっていた）
  standardProgramSamples() {
    if (this.def.dojo) return [];
    const mon = this.def.sides ? this.def.sides.a.mon : scenario().mon, scale = this.def.standardClothScale ?? 1, gr = this.def.groundStandards;
    // 布の絵の汚れは Math.random で描く。見本で乱数の並びをずらさない（後の兵の姿・家紋の選びが変わり、支度に無い姿が開戦に出ていた）
    const rnd = Math.random; let seed = 7;
    Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
    try { return [buildStandard('spear', mon, 'oda', true, gr, scale), buildStandard('gun', mon, 'oda', false, gr, scale), buildStandard('cavalry', mon, 'oda', false, gr, scale), ...(F41PRE ? [buildStandard(this.def.standardKinds?.honjin || 'honjin', mon, 'oda', false, gr, scale)] : [])]; } finally { Math.random = rnd; }   // 12/25 F41 ?f41pre：本陣の旗の見本も
  }
  // 新しい隊に隊旗を持たせる（一秒ごとに見る）。背の指物とは別に備の目印を一つ置く。
  scanStandards() {
    const sideMon = this.def.sides ? this.def.sides.a.mon : scenario().mon;
    let built = 0;
    for (const g of this.army.groups) {
      if (g._stdChecked || !g.units.length || this.def.dojo) continue;
      if (K1212SD && built >= 6) { this.stdScanT = 0.1; return; }
      g._stdChecked = true;
      g.stds = [];
      if (g.units.every((u) => u.type === 'dummy' || u.type === 'porter' || u.noTarget)) continue;
      const kind = g._kind = groupKind(g);
      const gen = kind === 'honjin' ? groupGeneral(g) : null;
      // 隊の家紋（g.mon）があれば、それを隊旗に（FACTION の表に無い家も織田の旗にしない。kaito 11/3 AQ4）
      // 11/17 kaito K360③：家の無い隊は織田に落としていた（徳川編・豊臣編の敵味方に永楽銭の旗）。味方はその戦の自分の側、敵は相手の側か無地の旗。
      const fac = g.mon || (FACTION[g.faction] || {}).flag || (g.team === 0 ? sideMon : (this.def.sides?.b?.mon || 'enemy'));
      // 12/05 F08（1.11 取りこぼし・設楽原 武田側 45 秒）：武将の表の mon: 'none' は「羽織・陣笠に家紋を描かない」印なのに、本陣の大旗の家にそのまま使い、
      //   家紋の無い灰白の大旗（幅 0.6m・長さ 3.6m）が兵の上に灰色の板のように立っていた（真田信綱・昌輝隊の本陣の旗二本・五回の流しで五回）。
      //   'none' の時は隊の家の旗（fac）にする。?f08honjin=0 で前
      const gmon = gen ? (GENERALS[gen.name.replace(/^.* /, '')] || {}).mon : null;
      const mon = g.isPlayerSquad ? sideMon : gen ? ((gmon === 'none' && F08HONJIN ? null : gmon) || fac) : fac;
      let n = 0;
      if (g.isPlayerSquad) n = 1;
      else if (kind === 'honjin') n = this.def.honjinStandards?.(g) ?? (mon === 'hachisuka' ? 1 : 2);   // 戦ごとに本陣の旗の数を増やせる（桶狭間の義元の旗本 K087）
      else if (g.initial >= 6) n = 1;
      for (let i = 0; i < n; i++) {
        const u = this.pickCarrier(g) || (gen && gen.alive && !gen.stdHeld ? gen : null);
        if (!u) break;
        const s = buildStandard(this.def.standardKinds?.[kind] || kind, mon, g.faction, g.isPlayerSquad, this.def.groundStandards, this.def.standardClothScale ?? 1);
        if (this.def.fadeCloseStandards && g.team === 0) {
          const d = s.userData.std;
          d.fullClothMat = d.cloth.material; d.faintClothMat = fadedWeapon(d.fullClothMat);
          // 近い隊旗は透かさずに布と竿を隠す（半透明の白い板を写さない）。裸の横木も残さない。
          d.fadedFrame = s.children.filter((m) => m.isMesh && m !== d.cloth && m !== d.tag)
            .map((mesh) => ({ mesh, full: mesh.material, faint: mesh.material }));
        }
        s.userData.std.commander = g.leader;
        this.attachStd(s, u);
        g.stds.push(s); built++;
      }
    }
  }
  updateStandards(dt) {
    this.stdScanT = (this.stdScanT || 0) - dt;
    if (this.stdScanT <= 0) { this.stdScanT = 1; this.scanStandards(); }  // 作り残しがあれば scanStandards が 0.1 に縮める
    const t = this.t, cam = this.camera.position, wind = S.flagMotion ? Math.atan2(WIND_STATE.dirX, WIND_STATE.dirZ) : 0;
    const p = this.player;
    // 12/01 K738：毎コマの巡りは for…of・閉じた関数でなく番号で読む（入れ物を作らない・同じ順・同じ値）
    const sq = this.squadGroups, ag = this.army.groups;
    let living = 0, selHit = false;
    for (let i = 0; i < sq.length; i++) { const g = sq[i]; if (g.kind === p.selGroup) selHit = true; if (g.hasLive()) living++; }
    const selectedAll = p.selGroup === 'all' || !selHit;
    const many = living > 1;
    for (let gi = 0; gi < ag.length; gi++) {
      const g = ag[gi];
      if (!g.hasLive() && !(g.stds && g.stds.length)) continue;
      // 士気で旗の姿勢を変える：落ちると揺らいで下がり、崩れかけは大きく傾き、潰走では倒れかける
      const m = g.morale;
      const L = g.routed ? 0.85 : m < 30 ? 0.32 : m < 55 ? 0.13 : 0;
      const low = g.routed ? 1.3 : m < 30 ? 0.8 : m < 55 ? 0.3 : 0;
      const amp = !S.flagMotion || S.reduceMotion ? 0 : g.routed ? 0.2 : m < 30 ? 0.14 : m < 55 ? 0.07 : 0.025;
      const fq = m < 30 ? 2.6 : m < 55 ? 1.7 : 1.1;
      // 兵の背の指物も、乱れた隊では傾いて揺れる（近い兵だけ）
      if (L > 0 || g._tilted) {
        g._tilted = L > 0;
        for (let ui = 0, us = g.units; ui < us.length; ui++) {
          const u = us[ui];
          if (!u.alive || !u.flag || u.offscreen || u.isPlayer) continue;
          u.flag.rotation.x = g._tilted ? -L * (0.5 + (u.id % 3) * 0.25) + Math.sin(t * fq + u.id) * amp : 0;
        }
      }
      if (!g.stds) continue;
      for (let i = g.stds.length - 1; i >= 0; i--) {
        const s = g.stds[i], d = s.userData.std, u = s.userData.carrier;
        // 12/12 F41（1.11 持ち手の無い旗・岐阜の本多忠勝の備・浅野幸長の備）：旗持ちが束（VAT・crowd_vat.js）で描かれる間、体の根（u.mesh）の位置が
        //   置いた時のまま止まり、根の子の隊旗だけが持ち手から 4〜8m 離れた所（家の中）に立って屋根を抜けて見えた。束の間（体は隠れている）は根を兵の位置へ写す。?apx f41std の時だけ（既定は切）
        if (F41STD() && u && u.vatOn && u.alive && !d.down && u.mesh && (Math.abs(u.mesh.position.x - u.pos.x) > 0.05 || Math.abs(u.mesh.position.z - u.pos.z) > 0.05)) { u.mesh.position.copy(u.pos); u.mesh.rotation.y = u.heading; }
        // 大将の討死でも旗が倒れ、指揮を失った場所が見える。拾い直しは一度落としてから。
        const lost = d.commander && !d.commander.alive;
        // 刀根坂では深手で倒れた旗持ちも旗を落とす。生死や退避の状態は変えない。
        const unable = this.def.woundedStandardsFall && u && (u.woundOut || u.rearWound || u.downed || u.gone);
        if (!d.down && (!u || !u.alive || lost || unable)) {
          d.commander = null; d.down = true; d.downT = 0;
          if (u) u.stdHeld = false;
          this.scene.add(s); s.scale.set(1, 1, 1);
          const at = u ? u.pos : g.anchor;
          s.position.set(at.x, this.world.heightAt(at.x, at.z) + 0.025, at.z);
          s.rotation.set(0, (u ? u.heading : g.facing) + (Math.random() - 0.5) * 0.5, 0);
          // 竿の根元と先を地に合わせる。布の縮み・風向きは立っていた時から戻す。
          const tipX = at.x - Math.sin(s.rotation.y) * d.H, tipZ = at.z - Math.cos(s.rotation.y) * d.H;
          d.fallAngle = -Math.PI / 2 + Math.atan2(this.world.heightAt(tipX, tipZ) + 0.025 - s.position.y, d.H);
          if (MK1227M) seatFallenStd(this.world, s, d, at);
          d.cloth.scale.set(1, 1, 1); d.nk = 1; d.cloth.rotation.set(0, 0, 0); d.cloth.visible = true;
          if (MK1227M && d.clothRoll) { d.cloth.rotation.y = d.clothRoll; if (s.children[0] !== d.cloth) s.children[0].rotation.y = d.clothRoll; }   // 布と横手（竿に一つにした形）を一緒に回す
          if (d.kind !== 'cavalry') d.cloth.geometry = fallenCloth(d.clothGeo);
          if (d.fadedFrame) {
            d.cloth.material = d.fullClothMat;
            for (const f of d.fadedFrame) { f.mesh.visible = true; f.mesh.material = f.full; }
          }
          stdMud(s, true);
          if (d.sel) d.sel.visible = false;
        }
        // 旗持ちが討たれたら、旗はしばらく倒れたまま。やがて隣の者が拾い上げる
        if (d.down) {
          // 12/01 K564（実機 clear32 の山崎 1055秒の落ち）：討たれ尽くした備の倒れた隊旗が戦の終わりまで場に残り、描かずの山崎で
          //   150秒 36本→600秒 377本と増え続けた（備の数 72→489）。拾う者のいない備の旗で、本人から百五十m より遠く倒れて二十秒たった物は場から下ろす
          //   （近くの倒れた旗は今まで通り残す。百五十m 先の地に伏せた布は画面で一画素ほど）
          if (d.downT > 20 && !g.hasLive() && Math.hypot(s.position.x - cam.x, s.position.z - cam.z) > 150) {
            s.parent?.remove(s); g.stds.splice(i, 1); continue;
          }
          if (!d.downT) battleEvent(this, EVENT_FLAG_FALL, u ? u.pos : g.anchor, g, g.team);
          d.downT = (d.downT || 0) + dt;
          s.rotation.x = d.fallAngle * (S.reduceMotion ? 1 : Math.min(1, d.downT * 1.5));
          s.visible = !g.hidden && !g.hideFlags && Math.hypot(s.position.x - cam.x, s.position.z - cam.z) < 320;
          if (d.picker && (!d.picker.alive || d.picker.fleeing || d.picker.noTarget || d.picker.woundOut || d.picker.rearWound || d.picker.downed || d.picker.dropped || d.picker.dragging || d.picker.climb || d.picker.perch || d.picker.pinT > this.army.time || d.picker.stagger > 0 || g.routed || d.picker.group !== g || Math.hypot(d.picker.pos.x - s.position.x, d.picker.pos.z - s.position.z) > 15)) {
            d.picker.stdPickup = null; d.picker = null;
          }
          if (d.downT > 2.4) {
            // 探すのは一秒に一度。近くの者が歩いて来てから拾う（遠くへ瞬間移動させない）。
            d.pickT = (d.pickT || 0) - dt;
            if (!d.picker && g.count && !g.routed && d.pickT <= 0) {
              d.pickT = 1; d.picker = this.pickCarrier(g, u, s.position);
              if (d.picker) { d.picker.stdPickup = s.position; d.picker.aiT = 0; }
            }
            const nu = d.picker;
            if (nu && !nu.target && !nu.atk && !nu.swing && Math.abs(nu.pos.y - s.position.y) < 1.8 && !this.army.wallBetween(nu.pos, -1, s.position) && Math.hypot(nu.pos.x - s.position.x, nu.pos.z - s.position.z) < 1.2) {
              d.downT = 0; this.attachStd(s, nu); d.dipT = 0.9; d.lean = 0.6;
              // 旗を拾い上げた所から「旗を守れ！」の声（近い味方の旗なら字でも）
              this.army.play('eshout', nu.pos, 1.1);
              if (g.team === 0 && this.distTo(nu.pos) < 30 && (this.flagCallT ?? -99) + 20 < this.t) { this.flagCallT = this.t; this.bark(`足軽「${voice(this, 'flag')}」`); }
            }
          }
          continue;
        }
        const dc = Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z);
        // 旗持ちが軽い絵に替わっても、隊旗は備の場所を示し続ける。
        if (this.def.groundStandards) {
          // 比叡山の隊旗：兵の体の傾きや古い高さを引き継がず、竿の位置の地面へ置く。
          if (s.parent !== this.scene) { this.scene.add(s); s.scale.set(1, 1, 1); }
          const x = u.pos.x + Math.cos(u.heading) * 0.34, z = u.pos.z - Math.sin(u.heading) * 0.34;
          s.position.set(x, this.world.heightAt(x, z), z);
          s.rotation.set(0, u.heading, 0);
        } else if (d.kind === 'honjin' || u.imp || !u.mesh.visible || s.parent === this.scene) {
          if (u.imp || !u.mesh.visible) {
            if (s.parent !== this.scene) { this.scene.add(s); s.scale.set(1, 1, 1); }
            s.position.set(u.pos.x + Math.cos(u.heading) * 0.34, u.pos.y + (d.baseY || 0.1), u.pos.z - Math.sin(u.heading) * 0.34);
            s.rotation.y = u.heading;
          } else if (s.parent !== u.mesh) this.attachStd(s, u);
        }
        // 本陣の大旗は霧の奥まで残す（大将の居場所が遠くから分かる。旗持ちの体が描かれている間）
        s.visible = !g.hidden && !g.hideFlags && dc < (d.kind === 'honjin' ? 900 : 320);
        if (F53STD && s.visible && u.camHidden && !u.imp) s.visible = false;   // 旗持ちの体が描かれていない間は隊旗も本陣の大旗も描かない
        // 12/25 K1225SW37（諏訪原 二の門）：カメラのすぐ前（横二・四m 内で布の高さの間）の隊旗は描かない。旗持ちの体は描かれたままで、
        //   カメラの〇・六m 前に布が来て画面の四割が黒い板で塞がった（兵の体を消す 2.2m の決まりと同じく、旗だけ。?k1225sw37=0 で前）
        if (K1225SW37 && s.visible && dc < 5 && u !== this.player) { const e = s.matrixWorld.elements, vy = cam.y - e[13]; if (Math.hypot(e[12] - cam.x, e[14] - cam.z) < 2.4 && vy > -0.5 && vy < 5.5) s.visible = false; }
        if (F53GONE && s.visible && u.gone && !u.imp) s.visible = false;   // 12/19 F53：旗持ちが場から外されている間も描かない（?f53gone=1）
        // 本陣の印は、本当に将と旗本が残っている所だけ（誰もいない跡に残さない。kaito 11/3 BH）
        if (s.visible && d.kind === 'honjin' && g.units.length) {
          let lord = 0, guard = 0;
          for (let vi = 0, vs = g.units; vi < vs.length; vi++) { const v = vs[vi]; if (v.alive && !v.gone && !v.fleeing && !v.isStandard && !v.stdHeld) { if (v.type === 'busho') lord++; else guard++; } }
          if (!lord || !guard) s.visible = false;
        }
        if (!s.visible) continue;
        d.lean += (L - d.lean) * Math.min(1, dt * 1.2);
        d.low += (low - d.low) * Math.min(1, dt * 1.2);
        let dip = 0;
        if (d.dipT > 0) { d.dipT -= dt; dip = S.reduceMotion ? 0 : Math.sin(Math.max(0, d.dipT) / 0.9 * Math.PI) * 0.45; }
        const ph = u.id * 1.7;
        // 下知を継ぐ旗の振り。前へ一振り・立てて止める・後ろへ三振り。
        const age = this.army.time - (g.signalStart ?? -99);
        const waving = !g.routed && age >= 0 && age < 1.6 && !S.reduceMotion;
        const wave = waving ? Math.sin(age / 1.6 * Math.PI) * (g.signalKind === 'hike' ? -Math.abs(Math.sin(age * 6)) * 0.55 : g.signalKind === 'tomare' ? -0.25 : 0.55) : 0;
        if (!this.def.groundStandards) {
          // 戦前の陣中（prelude.js が u._chore='banner'）：寝かせて担いだ旗を、決めた時から起こして立てる
          const jc = u._chore === 'banner' && u.jinchu && !u.jinchu.standing ? u.jinchu : null;
          d.lay = (d.lay || 0) + ((jc ? -1.25 * (1 - Math.max(0, Math.min(1, (jc.t - u._choreT) / 2.6))) : 0) - (d.lay || 0)) * Math.min(1, dt * 6);
          s.rotation.x = -d.lean + dip + wave + Math.sin(t * fq + ph) * amp + d.lay;
          s.rotation.z = Math.sin(t * fq * 0.7 + ph * 1.3) * amp * 0.8 - d.lean * 0.3;
          s.position.y = d.baseY - (f66StdOn() && u.stdHeld ? 0 : d.low) + (s.parent === this.scene ? u.pos.y : 0);   // 12/27 F58（?f66std の中）：持たれた隊旗は士気で竿を地へ沈めない（焼きの旗持ちは f66Std が掛からず、竿の根が地面より 1.2m 下・三方ヶ原 d07）
          if (f66StdOn() && s.parent === u.mesh && u.human && u.human.bones && u.human.drove && !u.human.poseHidden && u.human.root?.visible !== false) f66Std(u, u.human.bones, u.wpnKind || u.lookWeapon);   // 12/19 F66：傾き・振りを付けた後に竿を手へ（?f66std=1）
        }
        if (dc < 150) {
          // 布は風に振れる。吹流しは風下へ流れる
          if (d.kind === 'cavalry') { d.cloth.rotation.y = wind - u.heading - Math.PI / 2 + (!S.flagMotion || S.reduceMotion ? 0 : Math.sin(t * 1.9 + ph) * 0.3); d.cloth.rotation.z = -0.2 + (!S.flagMotion || S.reduceMotion ? 0 : Math.sin(t * 2.7 + ph) * 0.06); }
          else d.cloth.rotation.y = wind - u.heading - Math.PI / 2 + (!S.flagMotion || S.reduceMotion ? 0 : Math.sin(t * 1.3 + ph) * 0.18 * WIND_STATE.gust);
        }
        // 隊旗も、視線を塞ぐ布だけ隠す。近いだけでは大きさを変えない。
        d.cloth.visible = !(dc < 9 && flagBlocksView(d.cloth, cam, p.u.pos));
        if (d.faintClothMat && dc < 12) d.cloth.visible = false;
        if (d.fadedFrame) for (let fi = 0, ff = d.fadedFrame; fi < ff.length; fi++) ff[fi].mesh.visible = d.cloth.visible;
        if (!this.def.town && !this.def.dojo) {
          if (d.tag) d.tag.visible = false;
          if (d.sel) d.sel.visible = false;
          continue;
        }
        if (d.tag) {
          const k = tagOf(g);
          if (d.tagK !== k) {
            d.tagK = k;
            const mat = tagMaterial(k);
            d.tag.visible = !!mat;
            if (mat) d.tag.material = mat;
          }
        }
        if (d.sel) d.sel.visible = many && (selectedAll || g.kind === p.selGroup) && !g.routed;
      }
    }
  }
  // 号令も本陣の下知と同じ使番で運ぶ。秒数だけでは届かない。
  sendRunner(g, t) {
    const tag = g.pending;
    tag.runner = sendOrder(this, this.player.u, g, { id: tag.id, apply: tag.apply = () => {
      if (g.pending !== tag) return;
      g.pending = null;
      if (!g.count || g.routed) { g._commandStatus = '届かず'; g._commandReply = null; return; }
      applySnap(g, tag.st);
      for (const u of g.units) if (u.alive) u.aiT = 0;
      this.replyGroup(g, false, true);
    } }, { team: 0, faction: g.faction, name: GROUP_NAME[g.kind] || '組', onLost: () => {
      if (g.pending !== tag) return;
      g.pending = null; g._commandReply = null; g._gather = false;
      g._commandStatus = '届かず';
      // 遠くの討死はその場からは分からない。戻らぬ使番を自分で見切って送り直す。
    } });
    // 12/31 K341-2：上の orderDelay の六秒の頭打ちは見積もりの数だけで、下知は使番が着くまで届かなかった（十四戦で 25m より遠い組 38 回のうち 6 回は 14 秒たっても届かず）。
    //   使番が着かなくても、見積もりの秒（六秒・ついて来いは四秒）で下知が届く。使番はそのまま走る。?k3412b=0 で前
    if (K3412B) this.after(t, () => { if (g.pending === tag) tag.apply(); });
  }
  // 副頭：自分が 20m より離れている間、副頭が生きていれば組の士気をゆっくり支える。討たれると組がざわつく
  updateFuku(dt) {
    if ((this.fukuT = (this.fukuT || 0) - dt) > 0) return;
    this.fukuT = 1;
    for (const g of this.squadGroups) {
      const f = g.fuku;
      if (!f || g.fukuGone) continue;
      if (!f.alive) {
        g.fukuGone = true;
        if (g.count) { g.morale = Math.max(0, g.morale - 8); this.bark(`副頭の${f.name || '古参'}が討たれた！　組がざわつく`, true); }
        continue;
      }
      if (g.count && !g.routed && g.morale < 70 && this.distTo(g.center()) > 20) g.morale = Math.min(70, g.morale + 0.8);
    }
  }
  // 行き先の小旗（戦術マップの旗と同じ白い小旗）と、地面に引く薄い点線の道筋
  buildDestFlag(op = 1) {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(poleGeo(1.9, 0.022), plainMat('pole', 0x2a1d12)));
    const cloth = new THREE.Mesh(clothGeo(0.62, 0.44, 0.04), destFlagMat(op));
    cloth.position.set(0.02, 1.88, 0);
    root.add(cloth);
    this.scene.add(root);
    if (!STD_CACHE.has('dashGeo')) { const g0 = new THREE.PlaneGeometry(0.22, 0.8); g0.rotateX(-Math.PI / 2); STD_CACHE.set('dashGeo', g0); }
    const route = new THREE.InstancedMesh(STD_CACHE.get('dashGeo'), plainMat('dash', 0xf1e9d6, { basic: true, opacity: 0.55 }), 64);
    route.count = 0; route.frustumCulled = false; route.renderOrder = 2;
    this.scene.add(route);
    return { root, cloth, route, t: 0, op };
  }
  updateDestMarks(dt) {
    const M = this._m4 || (this._m4 = new THREE.Matrix4());
    const wind = S.flagMotion ? Math.atan2(WIND_STATE.dirX, WIND_STATE.dirZ) : 0;
    for (const g of this.squadGroups) {
      // 使番が走っている間の前進も、決めた行き先として見せる（少し薄く）
      const pend = g.pending && g.pending.st.order === 'move' ? g.pending.st : null;
      const dest = pend ? pend.dest : g.order === 'move' ? g.dest : null;
      const show = (this.def.town || this.def.dojo) && !!dest && g.count > 0;
      if (!g.destFlag) { if (!show) continue; g.destFlag = this.buildDestFlag(); }
      const F = g.destFlag;
      F.root.visible = show; F.route.visible = show;
      if (!show) continue;
      F.root.position.set(dest.x, this.world.heightAt(dest.x, dest.z), dest.z);
      F.cloth.rotation.y = wind - Math.PI / 2 + Math.sin(this.t * 1.4) * 0.25;
      F.cloth.material = destFlagMat(pend ? 0.6 : 1);
      F.t -= dt;
      if (F.t > 0) continue;
      F.t = 0.1;
      // 着くまでの道筋（隊は真っすぐ進む）
      const c = g.center();
      const dx = dest.x - c.x, dz = dest.z - c.z, L = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      let n = 0;
      for (let s = 2.4; s < L - 1.4 && n < 64; s += 1.7) {
        const x = c.x + dx / L * s, z = c.z + dz / L * s;
        M.makeRotationY(ang); M.setPosition(x, this.world.heightAt(x, z) + 0.13, z);
        F.route.setMatrixAt(n++, M);
      }
      F.route.count = n;
      F.route.instanceMatrix.needsUpdate = true;
    }
  }
  updateArmyAids(dt) {
    const p = this.player;
    // G で号令先を切り替えたら、選んだ隊が「応」と槍を上げ、旗が傾いて返事
    if (this.lastSel !== p.selGroup) {
      if (this.lastSel !== undefined && this.squad.length) {
        this.selFlashT = 4;
        for (const g of p.selectedGroups()) this.replyGroup(g, true);
      }
      this.lastSel = p.selGroup;
    }
    // 残り秒は目安だけ。動く隊を追う使番の現在地から求める。
    // 11/18 クラウドす（真田丸 214秒・act bot 874×402）：号令の時に12m より遠かった組が、前の号令のまま本人の8m まで来ても使番を待ち、「突撃」から3秒動かなかった。
    //   声の届く所へ来た組には、使番を待たずにその場で伝える
    for (const g of this.squadGroups) if (g.pending?.apply && this.orderDelay(g) <= 0) g.pending.apply();
    for (const g of this.squadGroups) if (g.pending?.runner) g.pending.t = g.pending.runner.eta();
    // 「集まれ」で呼び戻した組は、集まり終えたら「ついて来い」に戻す
    for (const g of this.squadGroups) if (g._gather && !g.pending && g.order !== 'retreat') { g._gather = false; if (g.order === 'hold') g.order = 'follow'; }
    this.updateFuku(dt);
    this.updateStandards(dt);
    this.updateDestMarks(dt);
  }

  rankName() { return RANKS[this.G.rank].name; }
}

// 12/20 遊んだ人の声「急に画面が暗くなり夜になる。これで正しいのか分からない」：戦の途中で夜・夕へ移る時、
//   戦がその時に見出しを出していなければ、時の移ろいを見出しで一度だけ知らせる（始まりの札の夜・夕は数えない）。?nn1220=0 で前
const NN1220 = typeof location === 'undefined' || !/[?&]nn1220=0(&|$)/.test(location.search);
function nightNotice(b) {
  const k = b.world?.timeKey;
  if (b._nnKey === undefined) { b._nnKey = k; return; }
  if (k === b._nnKey) return;
  const prev = b._nnKey; b._nnKey = k;
  if (!NN1220 || b.over || b.t < 15 || (k !== 'night' && k !== 'dusk') || prev === 'night') return;
  if (b._bannerT != null && b.t - b._bannerT < 6) return;
  if (k === 'night') b.banner('日が暮れた', '夜の戦になる');
  else b.banner('日が傾く', 'まもなく夜になる');
}
sweepAfterUpdate(Battle);   // K1305：一コマの終わりに戦場の端の外の兵を内へ（k1305_field.js・?k1305=0 で前）
