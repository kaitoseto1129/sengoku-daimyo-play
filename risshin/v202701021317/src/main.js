import './nan_watch.js';   // 12/30 Kaito：?nanwatch=1 の時だけ NaN の形・undefined の色の元を window.__nanFindings へ（兵の行列の手より先に包むので一番上・無い頁は何もしない）
import './fast_hypot.js';   // 12/12 クラウドわ：Math.hypot を sqrt の小さな関数に（V8 で組み込めず箱を作る・一番先に読む・?k1212hy=0 で前）
import { installT2ama } from './t2_ama.js';
import { F84CTX, F84KOKOROE, F84FREE, F84NAKA2, F84EXIT } from './f84_leak.js';
import { taskHudDrop } from './k1489_task.js';   // 12/25 F84 ?f84ctx=1（文脈を失った後の戻り）
import './mat_f64.js';   // 12/12 クラウドわ：行列の中身を Float64Array に（V8 で数を書く度の箱の作り捨てを断つ・一番先に読む・?k1212f64=0 で前）
import './f72_perfmark.js';   // 12/27 F72 ?perfmark=1（既定は切・道具だけ）：実機で支度の段の秒と止まりを左上の小さな表に出す
import './geo_fast.js';   // 12/12 クラウドわ：形の囲みの箱・半径・法線を平らな属性では配列を直に読む（V8 で一点ごとの数の箱を断つ・答えは同じ・?k1212gf=0 で前）
import './pc_big.js';   // パソコン（横1400以上）で設定・心得・地図の欄を大きく（?pc1600=0 で前）
import { fastSkinSphere } from './skin_sphere_fast.js';   // 12/24 fps-c：骨の入った形の囲みの球を同じ式のまま速く（描く前の見回りの一度きりの長い止まり・?skinbs=0 で前）
import './automute.js';   // 確かめの道具で開いた時は音を出さない（12/20）
import './has_shim.js';   // CSS の :has() をクラスの付け外しへ（一番先に読む。10/24）
import './dom_guard.js';   // 12/05 owner-2：同じ値の書き換えをしない（画面の札の並びの計算を減らす・④）
import './gl_mem.js';   // 12/01 K564：WebGL の本当の持ち物（絵・束・描き先）をバイトで数える（文脈を作る前に入れる）
import { clearTeamCards } from './battle_cards.js';
import './i18n.js';   // K516 英語版の土台（?lang=en の時だけ画面の字を英へ・日本語の時は何もしない）
import { isEn, addEn, tr } from './i18n.js';
import { K1756C4, K1756W, OWARI } from './k1756c4.js';
// 12/25 改修15：関ヶ原・長篠の英語の表は、前は b_sekigahara.js・b_nagashinojo.js が起動の静的な読みに入っていたので起動で足されていた。
//   二つの戦の定義を出陣まで読まなくなったので、英語の時だけここで同じ表を足す（戦を読む前のホーム・選ぶ画面の字を前と同じにする）
if (isEn()) for (const p of [import('./i18n_sekigahara.js'), import('./i18n_nagashinojo.js')]) p.then((m) => addEn(m.default)).catch(() => {});
import { settleAllFlags, flagsReady } from './textures.js';
import { FLAG_FOCUS } from './units_flags.js';
import { fireFillMaterial, setFireRelease } from './world_common.js';
import { STAGES } from './stages.js';
import { goalsResult, firstGoalText } from './goals5.js';
import './title_font.js';   // 題字の明朝（同梱の字・11/1）
import { photoBlob, photoShare, photoTouch } from './photo_share.js';
import { simpleControls } from './simple_controls.js';
import { tinyCull } from './tiny_cull.js';
import { loadYumi } from './yumi.js';
import { loadPropsExt, loadBldg } from './props_ext.js';
import { loadPeopleDetail } from './people_tex.js';
import { loadWarSpeech, readyWarSpeech, T3KOE, releaseWarSpeech } from './war_speech.js';
import { assetsForBattle, prepareBattleAssets, releaseBattleAssets } from './asset_manifest.js';
import { cancelAssetReads, pendingAssetReads } from './asset_reader.js';
import { SAKI, sakiStart } from './saki_gumi.js';   // 12/28 描き方の先組み（?t3saki=1）
import { YOMI, NET, JOB_BYTES, idleTimer } from './net_beat.js';   // 12/26 素材の受け取りの進み（?yomi=0 で前）
import { rememberWounds, healAfterBattle } from './wounds.js';
import { recoverBattle, z1Settle } from './battle_retry.js';
import { takeCheckpoint, clearCheckpoint, writeCheckpoint, resumable, readCheckpoint, crashCheckpoint, cpReady, adoptCheckpoint } from './battle_checkpoint.js';
import { seisekiDrop } from './cp_seiseki.js';
import { readProgress, progressStored, deleteProgress, safeSave as save } from './save_guard.js';
import { stageText, giftLine } from './manpai.js';   // 廿九⑭ 満杯の端末では「城下の記録は残ります」と言わない（?manpai=0 で前）
import * as THREE from 'three';
import { installCanvasAstc } from './astc_rt.js';
import { GPU_GC } from './gpu_gc.js';
import { noboriCull, noboriArrSample, noboriArrFireSample } from './props.js';
import './hidden_skip.js';
import { installProgStr } from './k1226_ps.js';
import './mat_clone_fast.js';   // K736：材質の写しで userData の絵を PNG に書き出さない
import { sceneryCull } from './scenery_cull.js';
import { fieldCull } from './field_cull.js';
import { K1843 } from './k1843_daimyo.js';
import { newGame, settle, tomoPromote, BATTLES, RANKS, RANK_CEIL, TITLES, fillRoster, clearSave, setScenario, scenarioKey, SCENARIOS, ladderStep, markReady, usePre, ODA_LINE } from './state.js';
import { lendRank, returnRank } from './net_rank.js';
import { recordBattle } from './kiroku.js';
import { ronkoDeeds } from './ronko.js';
import { afterHistory } from './after_history.js';
import { sharedBattle, makeSharecard, mountSharecard } from './sharecard.js';
import { mountFeedback, askAfterCrash, onlyAtHome } from './feedback.js';
import { loadGusoku } from './gusoku_scan.js';
import { takeUnaskedCrash } from './crash_note.js';
import { mountSaved } from './victory_flow.js';
import { Hud } from './hud.js';
import { viewSync } from './viewport.js';
import { decisiveCameraSpeed } from './decisive_camera.js';
import { probeDraw, restoreProbeDraw } from './autoplay_probe.js';
import { guardDrawCamera } from './render_camera.js';
import { NAKA } from './naka.js';
import { introMap } from './intro_map.js';
import { replayMap } from './replay_map.js';
import { replay3d } from './replay_3d.js';
import { winFirstOn, winMapSnap, playWinMap, teardownNoReadback, WINMEM, cancelWinMap, winSnapPack, winSnapRevive, afterTeardown } from './k1223_winmem.js';
import { k0101msOn, k0101msDue } from './k0101_ms.js';   // 1/1 K0101MS：段の境が来ない長い段の中の読み直しの決め（既定は切）
import { winSliceTake, winSliceHeld, flushWinSlice, startWinSlice, WS as WINSLICE } from './k1225_winslice.js';   // 12/25 勝った直後の落ち：片付けで捨てる数を測り、?k1225ws=1 で数コマに分ける
import { setRenderer, FLAG_MOON } from './world.js';
import { installGrade } from './grade.js';
import { installCompileDefer, resetCompileDefer } from './compile_defer.js';
import { installOffInstSkip } from './offscreen_inst.js';   // 12/24 Kaito perf22：中が全部視野の外の数描き（InstancedMesh）を飛ばす（?k1224oi=0 で前）
import { ndWanted, ndContext, installNoDepthCanvas } from './k1225_nd.js';   // 12/25 Kaito perf22 K1225ND：画面の枠から深さを外し、JS の掃除（GC）の元を半分に（?k1225nd=1 の時だけ）
import { dryDraw, compileHidden, F73LINK, f73LinkLater, PROG_TICK } from './compile_wait.js';
import { K1360L, K1820PG, K1820T2, progPick, progWarm } from './k1360_prog.js';
import { yajiriPrep } from './k1510.js';
// K1502（kaito 12/25「ロード中が長すぎる、今すぐに修正して」）：支度が済んだら『出陣する』を待たずにすぐ戦へ入る・形の送りで前の組を描き直さない・
//   まだ映らない物の描き方の組みは布陣図の間へ回す。?try=1 の裏・?k1502=0 で前
const K1502 = !/[?&]k1502=0(&|$)/.test(globalThis.location?.search || '');
// K1517（kaito 12/25「読み込み中の画面が一生終わらずに、動画が流れ続けるからそれはやめて」）：支度は済んでいるのに、棒を 97% で止めたまま［出陣する］が押されるのをいつまでも待っていた。
//   済んだら棒を 100% にし、押さずに戦へ入る。予告の終わりを待つのも最長 4 秒。?k1517=0 で前
const K1517 = !/[?&]k1517=0(&|$)/.test(location.search);
const K1360 = !/[?&]k1360=0(&|$)/.test(location.search);   // 出陣までの読み込みを短く（PREP_FAST・dryDraw・描き方の後回し・予告の締め）
// K1360 三段目（12/25）：戦の前の話の札・会話の間に、その戦の定義と素材を先読みする（ホームの先読みは次の一戦だけだった）。
//   ?try=1 の端末だけ。?k1360c=0（または ?k1360=0）で前
const k1360c = () => K1360 && !(globalThis.__k71off ? globalThis.__k71off('k1360c') : true);
// K1360 五段目（12/26）：札・会話を読んでいる間に、素材だけでなく戦の組み立て・人の支度・兵の焼き・絵の支度まで裏で済ませる（startBattle を札を見せない形で先に走らせ、
//   『出陣』で開ける）。作る物・兵の数・見た目は同じで、作る時が札の間へずれるだけ。?try=1 の端末だけ。?k1360e=0（または ?k1360=0）で前
const earlyKey = (G) => JSON.stringify({ ...G, shitaku: undefined, kerai: G.kerai?.length ? G.kerai : undefined });   // 前倒しの写しと今の記録を比べる（家臣の空の列は支度の画面が足すだけなので無しと同じ。出陣の支度で選ぶ一つは後から入れる）
const k1360e = () => K1360 && !(globalThis.__k71off ? globalThis.__k71off('k1360e') : true);
import { compileBattleSlice } from './compile_wait.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { kasumiDraw } from './f76_kasumi.js';   // 12/28 F76 ?f76kasumi（既定切）
const F76KASUMI = /[?&]f76kasumi=1(&|$)/.test(location.search);
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { AdaptPass, FinishPass, clearEdgeDark } from './post.js';
import { hideSub } from './sound_k782.js';
import { initAudio, silence, sfx, setVolume, duck, townMusic, playMusic, stopMusic, releaseBattleAudio, preWarTune, winTrail } from './audio.js';
import { kubijikken } from './kubijikken.js';
import { titleScreen, storyCard, loadingStory, inkBand, evalScreen, spoilHorseInfo, aijirushiScreen, baseScreen, finalScreen, hideScreen, helpOverlay, settingsScreen, pauseMenu, notice, deathScreen, promoScreen, recordsScreen, dojoResult, epilogueScreen, ladderScreen } from './screens.js';
import { icloudInit } from './native_bridge.js';
try { icloudInit(); } catch (e) { /* iCloud が無くても遊べる */ }
import { pcqSample, pcqRatio, pcqNoShadow, pcHiRes } from './pc_autoq.js';
import { K1915, keiken } from './k1915_keiken.js';
import { hajimari, hajimariPrep, K1892F } from './k1851_hajimari.js';   // K1851 はじめて遊ぶ人に流す動画
import { playPV, endPV, dropPV, K1494 } from './k1304_pv.js';   // K1304 出陣の予告
import { S, QUALITY, saveSettings, canonical, K, reduceMotion, MEM_TIGHT, MEM_TIGHT_TEST, CPU_LEAN, K1220UI, ATO } from './settings.js';
import { TIER, noteGL, markInBattle, markCrashed, WEAK_TEX_MAX, battleDrawRatio, RELOADED_IN_BATTLE } from './device_tier.js';
import { noteBattleStart } from './crash_note.js';
import { HeatWatch } from './heat_watch.js';
const CMP_DEDUP = !/[?&]k1212cmp=0/.test(location.search);
const K1223_LOGIN = !/[?&]k1223login=0/.test(location.search);
// 12/25 実機の通し（docs/review/jikki_1224）：iPhone で森部が「人と鎧と武器を読み込んでいます」の一つの素材の読みが返らず45分止まり、
//   その間に端末が熱の段3（とても熱い）になって次の墨俣が162秒で落ちた。素材一つの読みを30秒で見切り、読めなかった時と同じ軽い形で続ける（ふだんは全部で4秒まで）。?k1225asto=0 で前
const K1225_ASTO = !/[?&]k1225asto=0/.test(location.search);
const ASSET_JOB_MS = 30000;
const K1753 = !/[?&]k1753=0(&|$)/.test(location.search);
const K175620 = !/[?&]k175620=0(&|$)/.test(location.search);   // 12/29 v3：本人の 3D の形を戦の前に待つ（下の startBattle）
const K1211_27 = !/[?&]k1211_27=0/.test(location.search),K1211_28 = !/[?&]k1211_28=0/.test(location.search);
// K1339（kaito 12/20）：戦の後の評定・戦功・実績を一枚の「結果」に。首実検の札と昇進の場面を挟まず、結果の一枚の釦は［次の戦へ］［もう一度］だけ（?k1339=0 で前）
const K1339 = !/[?&]k1339=0/.test(location.search);
// K1559（kaito 12/26「ホームへ戻るとか、戻るボタンがない」）：結果の札（勝ち・負け・全戦・全編）に［ホームへ戻る］をいつも並べる。?try=1 の裏・?k1559=0 で前
const K1559 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1559');
// 12/24 F64（?f64sakai=1・既定は切・K576）：章の境を一つの形に揃える。前は織田の最後（本能寺）→豊臣の頭だけ、結果の札も釦も支度の札も挟まず自動で山崎へ入った（11/24 L1）。kaito 12/11「戦の後、勝手に次の戦に出陣して始まる。おかしい」に合わせ、豊臣の最後→徳川の頭・本編の道と同じ「釦→支度の札→出陣」にし、釦の字も『豊臣編へ（山崎の戦い）』の一つの言い方に
const F64SAKAI = /[?&]f64sakai=1(&|$)/.test(location.search);
// 自動計測専用：x_pr75（倍率0.75。x_pr70も可）・x_noshadow・x_noai（兵の判断と当たりを停止）・x_noskin（骨を停止）・x_nosmoke（煙・炎・土埃なし）・x_simplemat（照明なし）。通常の高画質には適用しない。
// 既存の札：x_nopost・x_nobloom・x_sm1024・x_noao・x_nodof・x_norays・x_sec180・x_shfull・x_bloomblend。
const APX = (() => {
  const o = {};
  try {
    const src = String(window.__autoplay || new URLSearchParams(location.search).get('autoplay') || '');
    for (const w of src.split(',')) { const m = /^x_([a-z]+)(\d+)?$/.exec(w); if (m) o[m[1]] = m[2] ? +m[2] : true; }
  } catch (e) { /* 無ければ何もしない */ }
  if (o.pr) o.pr /= 100;
  window.__apx = o;
  return o;
})();
import { glossaryDialog, setGlossaryBeforeOpen } from './glossary.js';
import { realmAfter } from './realm.js';
import { hyojoScreen, shitakuScreen, hyojoOn, phase2HintScreen } from './hyojo.js';
import { BATTLE_IDS, TEST_BATTLE_IDS } from './battle_ids.js';
import { TOYOTOMI_LINE } from './toyotomi_line.js';
import { TOKUGAWA_LINE, tokuStep } from './tokugawa_line.js';
import { henApply } from './hen_step.js';   // K1833：足軽から始める編の段
import { UESUGI_LINE } from './uesugi_line.js';   // K563 上杉編
import { SHIMAZU_LINE } from './shimazu_line.js';   // H3 島津家編
import { MORI_LINE } from './mori_line.js';   // H3 毛利家編
import { IMAGAWA_LINE } from './imagawa_line.js';   // H3 今川家編
import { CHOSOKABE_LINE } from './chosokabe_line.js';   // H3 長宗我部家編（11/24）
import { HOJO_LINE } from './hojo_line.js';   // H3・H8 北条家編
import { markTokuWon, tokuWon } from './tokugawa_secret.js';
import { isLocked, isBattleLocked, showPaywall, K1230URI } from './paywall.js';
import { testQueryOk } from './platform.js';
import { showAfterWin } from './ads.js';
import { ADDITIONAL_TIPS, pickTip } from './tips.js';
import { loadWeapons, UNIT_NIGHT, UNIT_NIGHT_FOCUS, UNIT_FIRE_METAL, UNIT_NIGHT_SKY, UNIT_BACKLIT } from './units_model.js';
import { C2_ON, C2F, c2Fill } from './k1756c2.js';
// 題では戦の名前だけ登録する。中身と素材は出陣する時に読む。
markReady([...BATTLE_IDS, ...TEST_BATTLE_IDS]);
// 豊臣編（toyotomi_line.js）の戦も名前だけ先に登録する。中身は battles.js が出陣の時に読む
markReady([...TOYOTOMI_LINE, ...TOKUGAWA_LINE, ...UESUGI_LINE, ...SHIMAZU_LINE, ...MORI_LINE, ...IMAGAWA_LINE, ...CHOSOKABE_LINE, ...HOJO_LINE].map((b) => b.id));
// 編の最後の戦の後に続く編（侍大将で出陣の試しの続き）。織田→豊臣→徳川
const NEXT_CHAPTER = { oda: { scn: 'toyotomi', line: TOYOTOMI_LINE, label: '豊臣編へ' }, toyotomi: { scn: 'tokugawa', line: TOKUGAWA_LINE, label: '徳川編へ' } };
// 日本地図・城攻め・図鑑（名簿と顔）は重いので、最初には読まない。要る時に import() する（874・875）
let JPm = null, CBm = null, ZKm = null;
const jp = () => import('./japan.js').then((m) => (JPm = m));
const closeJapan = () => { if (JPm) JPm.closeJapan(); };
const zkLoad = () => import('./zukan.js').then((m) => (ZKm = m)).catch(() => null);
// 戦の定義（b_*.js 全部・約2.6万行）も重いので、最初には読まない。出陣する時に読む
let BTm = null, btPromise = null;
const REHEARSE_DEFAULT = 1;   // 下稽古の既定の回数（測って決める）
const btLoad = () => { if (!btPromise) btPromise = import('./battles.js').then((m) => (BTm = m)).catch((e) => { btPromise = null; throw e; }); return btPromise; };
// 12/27 F75（?f75en=2・既定切）：battles.js を通らない 3 戦（森部・桶狭間・稲生）も、英語の表が着くのを待ってから先へ進む（en_table_wait.js の一つの関数）
const f75enWait = (id, file) => (/[?&]f75en=2(&|$)/.test(location.search) && isEn() ? import('./en_table_wait.js').then((m) => m.f75EnWaitFile(id, file)).catch(() => {}) : null);
// 森部は共通の兵の道具と森部の地形だけを読む。全戦の定義を町へ連れてこない。
let moribeDefinition = null, moribePromise = null;
function moribeLoad() {
  if (!moribePromise) moribePromise = Promise.all([import('./b_moribe.js'), import('./army_jindate.js')]).then(async (r) => { await f75enWait('moribe', './b_moribe.js'); return r; }).then(([m, J]) => {
    m.moribe.key = 'moribe';
    J.installJindate({ moribe: m.moribe });   // 野戦の陣立て（battles.js を読まずに始まる戦も）
    moribeDefinition = m.moribe;
  }).catch((error) => { moribePromise = null; throw error; });
  return moribePromise;
}
// 桶狭間の支度では全戦の定義を読まず、この戦の陣立てと史実の将だけを整える。
let okehazamaDefinition = null, okehazamaPromise = null;
function okehazamaLoad() {
  if (!okehazamaPromise) okehazamaPromise = Promise.all([import('./b_okehazama.js'), import('./army_jindate.js'), import('./oda_history.js')]).then(async (r) => { await f75enWait('okehazama', './b_okehazama.js'); return r; }).then(([m, J, H]) => {
    m.okehazama.key = 'okehazama';
    H.addOdaHistory({ okehazama: m.okehazama });
    J.installJindate({ okehazama: m.okehazama });
    okehazamaDefinition = m.okehazama;
  }).catch((error) => { okehazamaPromise = null; throw error; });
  return okehazamaPromise;
}
let inouDefinition = null, inouPromise = null;
function inouLoad() {
  // 10/29 kaito の仕様の稲生（b_inou_spec.js）。前の稲生は battles.js の inou_old に残す
  if (!inouPromise) inouPromise = Promise.all([import('./b_inou_1109.js'), import('./army_jindate.js')]).then(async (r) => { await f75enWait('inou', './b_inou_1109.js'); return r; }).then(([m, J]) => {
    m.inou_1109.key = 'inou';   // 11/10 docs/ino_spec_1109.md の作り直し（前の b_inou_spec.js は battles.js の inou_spec に残す）
    J.installJindate({ inou: m.inou_1109 });   // 野戦の陣立て（battles.js を読まずに始まる戦も）
    inouDefinition = m.inou_1109;
  }).catch((error) => { inouPromise = null; throw error; });
  return inouPromise;
}
const battleDefinition = i => BATTLES[i]?.id === 'okehazama' ? okehazamaDefinition : BATTLES[i]?.id === 'inou' ? inouDefinition : BATTLES[i]?.id === 'moribe' ? moribeDefinition : BTm?.BATTLE_DEFS[i];
// 保存済みの設定や自動測定でも、画質は高を保つ。
S.quality = 'high';
// 戦の仕組み（battle.js。units・army・ai・siege など、題には要らない重い物を連れてくる）も、出陣する時に読む
let BM = null, bmPromise = null;
const bmLoad = () => { if (!bmPromise) bmPromise = import('./battle.js').then((m) => (BM = m)).catch((e) => { bmPromise = null; throw e; }); return bmPromise; };
// 戦を始める前の「支度中……」の一行（#tip の下）。失敗したら字とやり直しボタンに変える
// 円は実際の完了分、待つ目安は覚えた工程の所要時間で示す。
const LD_KEY = 'risshin-ld-ms';
const LD_DEF = { defs: 600, assets: 800, build: 1500, warm: 500, compile: 900, first: 400 };
let ldPlan = null, ldIv = 0, ldName = '戦の支度';
function ldStoreKey(battle = '') { return LD_KEY + (isTouchLd() ? '-t' : '') + (battle ? '-' + battle : ''); }
function ldLearned(battle = '') {
  try {
    const raw = JSON.parse(localStorage.getItem(ldStoreKey(battle)) || '{}');
    const clean = {};
    for (const key of Object.keys(LD_DEF)) if (typeof raw?.[key] === 'number' && Number.isFinite(raw[key]) && raw[key] >= 50 && raw[key] <= 60000) clean[key] = raw[key];
    return clean;
  } catch (e) { return {}; }
}
function isTouchLd() { return document.documentElement.classList.contains('touch'); }
// 段の並びを決めて、棒を 0 から始める。keys：この読み込みで通る段
function ldBegin(keys, battle = '') {
  // 前の支度に失敗した札を、新しい戦の支度へ持ち越さない。
  document.querySelectorAll('#loading .ld-actions').forEach((el) => el.remove());
  $('ld-stage')?.setAttribute('role', 'status');   // 札がまだ無い時（初めの戦）に戦が始まらず落ちた（11/9）
  const L = { ...ldLearned(), ...ldLearned(battle) }, mul = isTouchLd() ? 1.6 : 1;
  // 12/27 Web の「18% で止まる」（docs/specs/web_yomi_1227.md）：初めての人は素材の段の見込みが 0.8秒で短すぎ、円も段の数で等分して素材 約44MB の間 1/6 しか動かなかった。
  //   覚えた時間の無い素材の段は、受け取る量÷1.5MB/秒で見込み、円は段の見込み時間で割る。?ldw=0 で前のまま
  const ldAssetsGuess = LDW && YOMI && L.assets == null ? Object.values(JOB_BYTES).reduce((a, n) => a + n, 0) / 1.5e6 * 1000 : 0;
  ldPlan = { keys, battle, est: keys.map((k) => L[k] ?? (k === 'assets' && ldAssetsGuess ? ldAssetsGuess : (T3BAR ? T3BAR_DEF[k] ?? LD_DEF[k] : LD_DEF[k]) * mul)), cur: -1, part: 0, t: performance.now(), t0: performance.now(), hidden: document.hidden, progress: 0 };
  ldPlan.total = ldPlan.est.reduce((sum, ms) => sum + ms, 0);
  ldPlan.done = 0;
  const bar = document.querySelector('#loading .ldbar i');
  if (bar) { bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)'; }
  $('loading').style.setProperty('--ld-progress', '0%');
  $('loading').style.setProperty('--ld-stages', String(keys.length));
  $('loading').classList.remove('failed', 'ready');
  //   11/8 critic60（八王子・高遠・有岡・雑賀）：「人の姿（4/6）」「あと約2秒」などの支度の段の字と、操作・逸話の豆知識を出さない
  $('loading').classList.toggle('silent-preparation', ['inou', 'tennoji', 't08_nejirozaka', 'shiga', 't11_hachioji', 'takato', 'arioka', 'saika', 'nodafukushima', 'tano'].includes(battle));
  clearInterval(ldIv); ldIv = 0;
  document.getElementById('ld-map')?.remove();
  const actions = document.querySelector('#loading .ld-cancel');
  if (actions) actions.remove();
  const cancel = document.createElement('button');
  const pickBack = !!game.trialReturn || !!(game.G && !game.G.lord && !game.G.practice);
  // ホームの「稽古場」から来た時は、ホームへ戻す（11/17 クラウド25：題へ飛ばすと迷う）
  const dojoHome = game.lastStart?.fn === 'startDojo' && game.lastStart.args?.[0] == null && !!readProgress(S.slot).game;
  cancel.type = 'button'; cancel.className = 'btn small ld-cancel'; cancel.textContent = pickBack && !K1211_27 ? '戦を選び直す' : K1211_27 && pickBack ? 'ホームへ戻る' : (dojoHome || game.homeSaved()) ? 'ホームへ戻る' : 'タイトルへ戻る';
  cancel.style.cssText = 'display:block;min-height:44px;margin:16px auto 0';
  // 戻る釦は初めから出す（K215 kaito 11/9「戦の準備の画面に戻るボタンが無い」。11/8 critic60 の二十秒待ちより kaito を先に）。
  //   戦を選んで来た時は戦選びの格子へ、本編は城下（ホーム）へ。初陣・信長で遊ぶ時は題へ
  cancel.onclick = () => {
    game.startSeq = (game.startSeq || 0) + 1; hideLoading(); game.stopBattle?.();
    import('./phone_sword.js').then((m) => m.hideSwordPair()).catch(() => {});
    // 12/11 kaito_play_1211 の27「戦を選び直す」が選び直せない→その字は消し、ホーム（本陣の札）へ戻す
    if (K1211_27 && pickBack) { if (game.trialReturn) game.backToHub(); else game.hub(); return; }
    if (game.trialReturn) { game.backToHub(); game.pickBattles(); } else if (dojoHome) game.backToHub(); else if (pickBack) game.base(); else if (game.homeSaved()) game.backToHub(); else game.title();   // K496・K497：戻る先は城下（保存があれば題へ飛ばさない）
  };
  document.querySelector('#loading .ldbar').parentElement.appendChild(cancel);
  // 最初の工程へ入り、完了前の円を空で示す。
  stage('戦いの準備をしています', keys[0]);
  ldIv = setInterval(ldTick, 150);
  // K254 kaito 11/15「この準備中に QR を出そう」：支度の待ちの間に携帯を刀としてつなげるよう、支度の画面から隅の QR を出す
  // K496：読み込みの札に QR を重ねない。戦の前の一枚で出した QR はここで下げる（つながりは残る・11/25 kaito「自動で出す」は hub.js の戦の前の一枚）
  import('./phone_sword.js').then((m) => m.hideSwordPair(true)).catch(() => { /* 無くても支度は進む */ });
}
// 円は工程ごとに等分し、実際に完了した工程と素材の数だけで満たす。
// 待った時間だけでは進めず、処理中は外周の動きで示す。
function ldTick() {
  const P = ldPlan;
  if (!P || P.ready || $('loading').hidden) return;
  ldStallWatch(P);
  P.progress = Math.max(P.progress, Math.min(.98, T3BAR ? ldByTime(P) : LDW && P.total > 0 ? ldWeighted(P) : (Math.max(0, P.cur) + P.part) / Math.max(1, P.keys.length)));
  $('loading').style.setProperty('--ld-progress', `${P.progress * 100}%`);
  // 11/20 kaito「残り9秒で遊べると書いてあるのに、9秒待っても遊べない」で一度秒を消したが、12/13 kaito「ロードしてる時に後何秒か出るように」。
  //   見込みは覚えた段ごとの時間から出し、遅れている段は今の進みの速さで延ばし、済んだ段の遅れの割合を残りの段にも掛ける（0秒で止まって見せない）
  const left = $('ld-left');
  if (left && left.textContent) left.textContent = '';
  const mon = $('loading').querySelector('.ldmon');
  const s = ldLeftSec(P);
  if (mon && mon.getAttribute('data-sec') !== s) mon.setAttribute('data-sec', s);
  const ss = document.querySelector('#ld-story .ld-story-sec'), st = s === '0' ? '' : `あと約${s}秒`;
  if (ss && ss.textContent !== st) ss.textContent = st;
}
const LDW = !/[?&]ldw=0(&|$)/.test(location.search);
// 12/28 T3（12/29 から既定・?t3bar=0 で前）「98% で長く止まる」（docs/specs/web_yomi3_1228.md）：円が段の見込みだけで進み、初めての人は素材の段を 30 秒・
//   絵を整える段を 0.9 秒・最初の一枚を 0.4 秒と見ていたので、全 28.9 秒のうち 12.4 秒で 98% に着き、残り 16.5 秒を止まって見せていた（箱・稲生）。
//   円＝経った時間÷（経った時間＋残りの見込み）。残りの見込みは「あと約○秒」と同じ物（ldLeftMs）。見込みを越えた段は、残りも延びるので円は止まらずゆっくりになる
const T3BAR = (() => { try { const q = new URLSearchParams(location.search).get('t3bar'); return q !== '0'; } catch (e) { return false; } })();
const T3BAR_DEF = { build: 1500, warm: 2500, compile: 5000, first: 3500 };   // 覚えの無い人の見込み（端末で一度遊べば、覚えた時間に替わる）
let ldWork = 0;   // 描き方が組み上がった数（止まりの見張り ldStallWatch が「進んでいる」と見る）
PROG_TICK.on = () => { ldWork++; if (!T3BAR) return; const P = ldPlan, k = P?.keys[P.cur]; if (k === 'compile' || k === 'first') ldPart(k, P.part + (0.97 - P.part) * 0.08, 1); };   // 組み上がるたびに、段の残りを少しずつ詰める
function ldByTime(P) { const el = performance.now() - P.t0; return el / (el + Math.max(200, ldLeftMs(P))); }
function ldWeighted(P) {   // 済んだ段の見込みの和＋今の段の見込み×進み を、見込みの合計で割る
  const cur = Math.max(0, P.cur); let did = 0;
  for (let j = 0; j < cur && j < P.est.length; j++) did += P.est[j];
  return (did + (P.est[cur] || 0) * P.part) / P.total;
}
function ldLeftMs(P) {
  const now = performance.now(), cur = Math.max(0, P.cur), est = P.est[cur] || 0, inStage = P.cur < 0 ? 0 : now - P.t;
  let remCur = Math.max(est * (1 - P.part), est - inStage);
  if (inStage > est) remCur = P.part > 0.1 ? inStage * (1 - P.part) / P.part : Math.max(remCur, inStage * 0.5);
  let rest = 0; for (let j = cur + 1; j < P.est.length; j++) rest += P.est[j];
  const did = P.done + est * P.part, ratio = did > 300 ? Math.min(3, Math.max(0.7, (now - P.t0) / did)) : 1;
  return remCur + rest * ratio;
}
function ldLeftSec(P) {
  if (window.__loadTimes?.waitUser) return '0';
  const rem = ldLeftMs(P);
  if (P.shown == null || rem < P.shown || rem > P.shown + 1500) P.shown = rem;
  return String(Math.max(1, Math.ceil(P.shown / 1000)));
}
// 11/27 K727：支度が止まった時（円も段も一定の秒で動かない時）に「もう一度読み込む」を出す。
//   遊ぶ人の答えを待つ間（途中から続けるの札）と、裏に回っている間は数えない。押すと頁を読み直して同じ戦の支度から始める
const LD_STALL_MS = 25000;
// 12/23 kaito 決め K727：読み込みの失敗・止まりは札を出さず、自分で読み込み直す（同じ戦の支度から）。
//   同じ戦で十分の内に二度読み直しても止まる時だけ、前の札（戻る釦つき）を出す（読み直しの輪で抜けられなくしない）。?k727auto=0 で前のまま
const K727AUTO = !/[?&]k727auto=0(&|$)/.test(location.search);
function k727AutoRetry(battle) {
  // 12/23 クラウドさ：道具の頁（cdp.mjs が __toolNoStall を置く・draw_probe・snap ほか）は箱が遅く支度が25秒止まって見え、読み直して測りが途中で消えていた。道具では読み直さない
  if (!K727AUTO || isNorender() || /[?&]bot/.test(location.search) || window.__toolNoStall) return false;
  const KEY = 'risshin-k727auto', now = Date.now();
  let n = 0;
  try { const o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (o && o.b === battle && now - o.t < 10 * 60 * 1000) n = o.n || 0; } catch (e) { /* 覚えていない */ }
  if (n >= 2) return false;
  try { sessionStorage.setItem(KEY, JSON.stringify({ b: battle, n: n + 1, t: now })); sessionStorage.removeItem('risshin-autoretry'); } catch (e) { return false; }
  window.__ldAutoRetry = { battle, n: n + 1, at: now };
  if (!freshRetry()) location.reload();
  return true;
}
// 12/29 T3（?t3mihari=0 で前・docs/specs/web_yomi4_1229.md）「読み込みが始めからやり直しになる」：遅い端末では、絵を整える段で頁が 25 秒より長く手を離せない事が有る。
//   前は、その間も「止まり」に数え、手が空いたとたんに頁を開き直していた（二度まで＝始めから三度読む）。描き方が一本ずつ組み上がっていても、進みと見ていなかった。
//   今：①頁が答えられない間は一コマ 1 秒までしか数えない（本当に何も来ない待ちは、頁が動いているので前と同じ 25 秒で気付く） ②組み上がった数も進みと見る
const T3MIHARI = !/[?&]t3mihari=0(&|$)/.test(location.search);
// K1864（aimi 12/30「残り0になって、黒い画面に『支度しています』が出たのに、また1からおなじロードが始まった」・?k1864=0 で前）：
//   根＝読み終えた後の段（組み立て・描き方・最初の一枚）で 25 秒進みが無いと「止まった」と見て、頁を開き直していた（始めから読み直し）。
//   この段は通信を待っていないので、開き直しても同じ事をもう一度するだけ。ここでは 120 秒まで待つ（素材を受け取る段は前と同じ 25 秒）
const K1864 = !/[?&]k1864=0(&|$)/.test(location.search);
const LD_LATE = new Set(['build', 'compile', 'first']), LD_STALL_LATE_MS = 120000;
function ldStallWatch(P) {
  const now = performance.now(), sig = `${P.cur}|${P.part}|${NET.bytes}${T3MIHARI ? '|' + ldWork : ''}`;   // 素材を受け取っている間は止まりと数えない（12/26）
  P.stallMs = (P.stallMs || 0) + Math.min(1000, now - (P.stallTick ?? now)); P.stallTick = now;
  if (P.stallSig !== sig || document.hidden || window.__loadTimes?.waitUser) {
    // 12/04 K727 F24：遅いだけで止まっていなかった時（円がまた進んだ時）は、出した札を下げる（話の札の『出陣する』に重ねたままにしない）
    if (P.stallShown && P.stallSig !== sig) { ldStallOff(); P.stallShown = false; window.__ldStalled = null; }
    P.stallSig = sig; P.stallAt = now; P.stallMs = 0; return;
  }
  if (P.stallShown || (T3MIHARI ? P.stallMs : now - P.stallAt) < (K1864 && LD_LATE.has(P.keys[P.cur]) ? LD_STALL_LATE_MS : LD_STALL_MS)) return;
  P.stallShown = true;
  // 12/26：止まった段の名と秒を端末の中に残す（K581 と同じ記録・一件だけを上書き・外へは送らない）
  if (YOMI) try { localStorage.setItem('risshin-load-stall', JSON.stringify({ via: 'k727', battle: P.battle, phase: P.keys[P.cur] || '', part: P.part, ms: Math.round(now - P.t0), stageMs: Math.round(now - P.t), bytes: NET.bytes, at: new Date().toISOString() })); } catch (e) { /* 残せなくても続ける */ }
  if (k727AutoRetry(P.battle)) return;
  window.__ldStalled = { battle: P.battle, stage: P.keys[P.cur] || '', at: Date.now() };
  const box = document.createElement('div');
  box.className = 'ld-actions ld-stall';
  // 12/04 K727 F24（全戦を 874×402・744×1133 で照らした）：戦の前の話の札（#ld-story.reading・画面のほぼ全部を覆う・z 110）が始めから開くので、
  //   円の下に足したこの札は話の札の裏に隠れて見えず押せなかった（話の札の間は戻る釦も消してある＝止まると出口が無い）。
  //   画面の下に固定して話の札より上に出し、戻る釦（支度の札の戻る釦と同じ行き先）も並べる
  box.style.cssText = 'position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom, 0px));transform:translateX(-50%);z-index:130;box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);padding:12px 16px;text-align:center;background:var(--iro-sumi,#14120f);border:1px solid var(--iro-kin,#c2a25a);border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.6)';
  box.innerHTML = '<p style="margin:0 0 8px;font-size:15px;color:var(--washi)" role="status">読み込みが止まっているようです。</p><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button type="button" class="btn small primary" id="ld-reload" style="min-height:44px">もう一度読み込む</button><button type="button" class="btn small" id="ld-stall-back" style="min-height:44px"></button></div>';
  { const cancel = document.querySelector('#loading .ld-cancel'), back = box.querySelector('#ld-stall-back');
    if (cancel) { back.textContent = cancel.textContent; back.onclick = () => cancel.onclick?.(); cancel.style.visibility = 'hidden'; /* 同じ行き先の釦を二つ重ねない */ } else back.remove(); }
  const seq = game.startSeq;
  box.querySelector('#ld-reload').onclick = () => {
    box.querySelector('#ld-reload').disabled = true;
    if (seq !== game.startSeq) return;
    try { sessionStorage.removeItem('risshin-autoretry'); } catch (e) { /* 無くてもよい */ }
    if (!freshRetry()) location.reload();
  };
  $('loading').appendChild(box);
}
function ldStallOff() { document.querySelector('#loading .ld-stall')?.remove(); document.querySelector('#loading .ld-cancel')?.style.removeProperty('visibility'); }
function ldStep(key) {
  const P = ldPlan; if (!P) return;
  const i = P.keys.indexOf(key); if (i < 0 || i === P.cur) return;
  P.done = 0;
  for (let j = 0; j < i; j++) P.done += P.est[j];
  P.cur = i; P.part = 0; P.t = performance.now();
  ldTick();
}
// 素材や姿の支度も、実際に終わった分だけ同じ円へ足す。
function ldPart(key, done, total) {
  const P = ldPlan;
  if (!P || P.keys[P.cur] !== key || total <= 0) return;
  P.part = Math.max(P.part, Math.min(1, Math.max(0, done / total)));
  ldTick();
}
// 読み終わり：段ごとにかかった時間を覚える（次の見込みに使う。前の値と半々にならす）
function ldLearn(LT) {
  if (ldPlan?.hidden) return;
  try {
    const battle = ldPlan?.battle || '';
    const L = ldLearned(battle);
    for (const k of Object.keys(LD_DEF)) if (Number.isFinite(LT[k]) && LT[k] >= 50 && LT[k] <= 60000) L[k] = Math.round(L[k] != null ? (L[k] + LT[k]) / 2 : LT[k]);
    localStorage.setItem(ldStoreKey(battle), JSON.stringify(L));
  } catch (e) { /* 覚えられなくてもよい */ }
}
const earlyDiff = (src, G) => { const a = JSON.parse(src), b = JSON.parse(earlyKey(G)); return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).join(' '); };   // 捨てた訳（どの欄が違ったか）
let stageLast = ['', ''];   // K1360：札を開ける前に進んだ段（earlyOpen が札へ写す）
const stage = (t, key) => {
  stageLast = [t, key || stageLast[1]];
  if (!t) $('loading').classList.remove('first-battle');
  const LT = window.__loadTimes;
  if (LT && ldPlan?.battle === LT.battle) {
    LT.step = t;
    if (key) {
      LT.phase = key;
      (LT.stages ||= {})[key] = { at: new Date().toISOString(), ms: Math.round(performance.now() - LT.beganMs) };
    }
    window.dispatchEvent(new Event('risshin-preparation-progress'));
  }
  // 作りの言葉（当たり判定・地形と兵）は遊ぶ人に見せない（critic60 小田原 31・田野 31）。止まった時の札も「戦の支度」とだけ言う
  if (t) ldName = '戦の支度';
  let el = $('ld-stage');
  if (!el) { el = document.createElement('div'); el.id = 'ld-stage'; el.style.cssText = 'margin-top:10px;font-size:15px;color:var(--washi);text-align:center'; el.innerHTML = '<span role="status" aria-live="polite" aria-atomic="true"></span><span aria-live="off" id="ld-left" style="display:block;margin-top:8px"></span>'; document.querySelector('#loading .ldbar').after(el); }
  el.setAttribute('role', 'region');
  if (!$('ld-left')) el.innerHTML = '<span role="status" aria-live="polite" aria-atomic="true"></span><span aria-live="off" id="ld-left" style="display:block;margin-top:8px"></span>';
  // 初陣でも待つ目安を残す。工程名を畳む表示とは分ける。
  // 12/13 kaito「後何秒か出るように」：どの戦も円の中に秒を出す（ldTick）
  const left = $('ld-left');
  const quiet = ['inou', 'tennoji', 't08_nejirozaka', 'shiga'].includes(ldPlan?.battle);
  left.hidden = !t || quiet; left.style.display = t && !quiet ? 'block' : 'none';
  const i = ldPlan && key ? ldPlan.keys.indexOf(key) : -1;
  // 稲生の支度は進みの円だけ。工程を説明の番号に見せない。
  // 支度の札に工程の名（人とよろい・人の姿）や説明の字は出さない。進みは「戦の支度」と数だけ（五1・11/6 共通の係で全戦）
  el.firstChild.textContent = '';   // おかしい所100 の85：上の「戦いの準備中」と同じ意味の「戦の支度」を二度出さない   // 工程の番号（1／3）も出さない（critic60 小田原 31）。進みは円で
  if (key) ldStep(key);
  const remaining = $('ld-left');
  const showRemaining = !!t && !['inou', 'tennoji', 't08_nejirozaka', 'shiga'].includes(ldPlan?.battle);
  remaining.hidden = !showRemaining;
  remaining.style.display = showRemaining ? 'block' : 'none';
  if (t === '戦の支度ができました') {
    if (ldPlan) ldPlan.ready = true;
    clearInterval(ldIv); ldIv = 0;
    remaining.textContent = quiet ? '' : 'まもなく始まります';
    $('loading').querySelector('.ldmon')?.removeAttribute('data-sec');
  }
};
// 廿九⑭ の後：紹介の札（k1314_load.js の k24）が失敗の字と二つの釦を隠し、0% の絵で止まって見えた。出陣の予告（K1304）も上に残り、
//   流れ終わるまで釦が押せなかった。失敗の時は紹介と予告を畳む（?shippai=0 で前）
const SHIPPAI = !/[?&]shippai=0(&|$)/.test(location.search);
const stageError = (retry) => { if (k727AutoRetry(ldPlan?.battle || game.lastStart?.args?.[0] || '')) return; ldStallOff(); /* 12/04 K727 F24：失敗の札に止まりの札を重ねない */ game.loadingReader?.dispose(); game.loadingReader = null; const failedStage = ldName; $('loading').classList.add('failed'); if (SHIPPAI) { endPV(); $('k1314')?.remove(); $('loading').classList.remove('k1314'); } lockHint(false); document.querySelector('#loading .ld-cancel')?.remove(); $('loading').hidden = false; clearInterval(ldIv); ldIv = 0; ldPlan = null; stage(''); const el = $('ld-stage'); el.textContent = stageText(game, failedStage, `！ ${failedStage}の途中で止まりました。題へ戻っても城下の記録は残ります。もう一度お試しください。`); el.insertAdjacentHTML('beforeend', '<div class="ld-actions"><button class="btn small" id="ld-title">タイトルへ戻る</button><button class="btn small" id="ld-retry">もう一度支度する</button></div>'); el.setAttribute('role', 'alert'); $('ld-retry').onclick = async () => {
  $('ld-retry').disabled = true; $('ld-title').disabled = true;
  el.setAttribute('role', 'status'); sfx('ui');
  if (freshRetry()) return;
  let seq;
  try {
    const pending = retry();
    // やり直し自身が進めた出陣番号を覚える。次の戦の失敗札にはしない。
    seq = game.startSeq;
    await pending;
  } catch (e) {
    // 同期の失敗も受ける。支度済み・取消済みの札は開き直さない。
    if (seq === undefined) seq = game.startSeq;
    if (seq === game.startSeq && !$('loading').hidden) stageError(retry);
  }
}; $('ld-title').onclick = () => { hideLoading(); if (game.homeSaved()) game.backToHub(); else game.title(); }; $('ld-title').focus({ preventScroll: true }); };
try { if (/[?&]f62err=1/.test(location.search)) window.__f62stageError = stageError; } catch (e) { /* 12/19 F62：失敗の札の英語の写真を撮る試しの入口（既定は切・?f62err=1 の時だけ） */ }
// 「もう一度支度する」は頁を読み込み直して同じ所から始める（10/24 Lancers：Windows の Chrome で稲生の後の支度が何度押しても止まった）。
// 同じ頁のままだと、一度失敗した部品の読み込み（import の失敗・公開の版の入れ替えで消えた古い版）をブラウザが覚えていて、何度押しても同じ所で止まる
const freshRetry = () => { const ls = game.lastStart; reloadWhy = 'retry'; window.__rrWhy ||= 'retry'; return !!ls && !isNorender() && !/[?&]bot/.test(location.search) && resumeReload(game, ls.fn, ls.args); };
// 部品の読み込み（import）の失敗は、押してもらう前に一度だけ自分で読み込み直す（5分に一度まで）
const importFailed = (e) => /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch|素材を読めませんでした/i.test(String(e && e.message || e));
const autoFreshRetry = () => {
  try { const at = +sessionStorage.getItem('risshin-autoretry') || 0; if (Date.now() - at < 5 * 60 * 1000) return false; sessionStorage.setItem('risshin-autoretry', String(Date.now())); } catch (e) { return false; }
  return freshRetry();
};
// 裏の読み込みや組み立てで例外が出ても、「読み込み中」の札で固まらないように：失敗の札を出してやり直せるようにする
const guarded = (fn, retry) => { const seq = game.startSeq; return async () => {
  if (seq !== game.startSeq) return;
  try { return await fn(); }
  catch (e) { if (seq !== game.startSeq) return; preparationError('guarded', e.message || e, e.stack); console.error(e); game.lastError = `${e.message}\n${(e.stack || '').split('\n')[1] || ''}\n読み込みの失敗`; if (importFailed(e) && autoFreshRetry()) return; stageError(retry); }
}; };
// 画面に出ない失敗（開けない図鑑や地図など）は、知らせを出して題へ戻れるようにする
const loadFail = (what) => (e) => { console.error(e); game.lastError = `${e && e.message}\n${what}を開けなかった`; hideLoading(); notice(`${what}を開けませんでした。通信を確かめて、もう一度開いてください`); };
// K1494（kaito 12/25「戦いが始まる直前に画面がチカチカし始めるから」）：札を外した時、描く面はまだ黒（戦の一枚目が描けていない）で、明るい札→黒→戦の絵 と明滅していた。
//   hidden は前の通りすぐ立て（ほかの係の「札が閉じたか」の見分けは変えない）、見た目だけ残す。戦の絵が三枚描けたら 0.4 秒で薄くして消す（最長 6 秒）
const curtainK1494 = () => {
  const l = $('loading'); if (!l || !K1494 || isNorender()) return;
  const pv = dropPV(), top = pv || l, seq = game.startSeq, from = game.drawn | 0, t0 = performance.now();
  if (!pv) l.classList.add('k94');
  const end = () => { if (pv) pv.remove(); else l.classList.remove('k94'); };
  const look = () => {
    if (seq !== game.startSeq || !l.hidden) { end(); return; }   // やり直し・次の読み込みが始まった
    if ((game.drawn | 0) - from < 4 && performance.now() - t0 < 6000) { requestAnimationFrame(look); return; }
    top.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-in-out' }).finished.then(end, end);
  };
  requestAnimationFrame(look);
};
const hideLoading = () => { PREP_FAST.on = false; game.loadingReader?.dispose(); game.loadingReader = null; clearInterval(ldIv); ldIv = 0; ldPlan = null; const l = $('loading'); if (l) l.hidden = true; };
// 不具合の知らせ（window の error・unhandledrejection・戦の輪の失敗で同じ文と lastError を作る）
// 11/9 kaito 天王寺岡山：戦の途中の一度きりの誤りで一時停止の札を出し、「再開」で少し前へ巻き戻す（下馬・向き・時に話から）のをやめる。
//   誤りは記録して自動で送る（metrics.js が window の error を拾う）だけで、戦は止めずに続ける。
//   戦の輪が続けて投げて本当に進めない時（stuck）だけ、札を出して立て直す
function reportBug(message, where, stuck = false) {
  const b = game.battle;
  const msg = `${message}\n${where}\n戦：${b ? (BATTLES[b.index] ? BATTLES[b.index].name : '稽古') : '-'}　経過 ${b ? Math.round(b.t) : 0}秒　場面 ${b ? b.phase : '-'}`;
  if (!stuck) { (window.__battleErrors ||= []).push(msg.slice(0, 300)); if (window.__battleErrors.length > 20) window.__battleErrors.shift(); return; }
  game.lastError = msg;
  game.battleFault = b;
  crashNotice();
}
// 戦の定義・仕組みは、出陣する時に読み始める。
// 失敗したら（通信が不安定な端末など）次に押した時にまた読めるよう promise を捨て、字とやり直しボタンを出す
async function readyBattleCode(retry, withWeapons = true, id = '') {
  const seq = game.startSeq;
  const definitionsReady = id === 'town' || (id === 'inou' ? !!inouDefinition : id === 'moribe' ? !!moribeDefinition : id === 'okehazama' ? !!okehazamaDefinition : !!BTm);
  if (definitionsReady && BM) return true;
  stage('戦いの準備をしています', 'defs');
  // 武器素材は下の素材支度で読む。ここで待つと、携帯の待ち時間の上限も自動用の省略も効かない。
  try { await Promise.all([id === 'town' ? Promise.resolve() : id === 'inou' ? inouLoad() : id === 'moribe' ? moribeLoad() : id === 'okehazama' ? okehazamaLoad() : btLoad(), bmLoad(), withWeapons && !isNorender() ? loadWeapons() : Promise.resolve()]); try { sessionStorage.removeItem('risshin-reloaded'); } catch (e2) { /* なし */ } return seq === game.startSeq; }
  catch (e) {
    if (seq !== game.startSeq) return false;
    console.error(e);
    game.lastError = `${e.message}\n${(e.stack || '').split('\n')[1] || ''}\n戦の定義と仕組みの読み込みの失敗`;
    btPromise = null; bmPromise = null;
    // 読み込みに一度失敗した部品は、同じ頁のままでは何度押しても読めない（ブラウザが失敗を覚える）。
    // 公開の版が替わった直後や通信が途切れた時なので、一度だけ頁を読み直して新しい版で始め直す（同じ戦の札へ戻る）
    // 11/2：開いたままの頁が、公開で消えた古い版の部品を読みに行った時は、新しい版で読み直して同じ出陣から続ける
    if (importFailed(e) && autoFreshRetry()) return false;
    try {
      if (!sessionStorage.getItem('risshin-reloaded')) {
        sessionStorage.setItem('risshin-reloaded', String(Date.now()));
        try { sessionStorage.setItem('risshin-reload-why', String(e && e.message || e).slice(0, 200)); } catch (e3) { /* 記せなくてもよい */ }   // 自動遊びの記録に残す（autoplay.js）
        stage('もう一度読み込んでいます', 'defs');
        location.reload();
        return false;
      }
    } catch (e2) { /* 保存できない時は札でやり直す */ }
    stageError(retry);
    return false;
  }
}
import { odaTown } from './oda_town.js';
let townModule = null;
const townLoad = () => import('./town3d.js').then((m) => (townModule = m));
import { initTouch, touchFrame, isTouch, usesTouchControls } from './touch.js';
import { setupSideButtons } from './hud_side_buttons.js';
import { stuckGuard } from './play_voice_1218.js';   // 12/18 遊んだ人の声（?v1218=0 で前）
import { installVpack } from './k1820_vpack.js';   // 12/29 K1820
import { staticBatchPrepare } from './static_batch.js';   // 12/11 改修14
import { proWarm } from './f20_prowarm.js';   // 12/11 K727 F20：進軍の序の後の持ち場を支度の内に下稽古
import { fallenPrebake } from './army_ground.js';   // 12/11 改修13
import { k1345WarmSteps, k1345WarmLate, k1345Kind as f41K1345Kind, k1345Prewarm as f41K1345Prewarm } from './k1345_buhin.js';
import { f41WallGridAll as f41WallGridAllM } from './army_anim.js';   // 12/27 F41 ?f41gf：札の裏で待ちを挟まない
import { K697 as F41K697, K697S as F41K697S, K697_ON as F41K697_ON, loadK697 as f41LoadK697, loadK697S as f41LoadK697S } from './k697_body.js';   // 12/27 F41 ?f41k13：札の裏で待ちを挟まない   // 12/23 重さの係：K697 の写しの先作りを全戦へ
const K13WARM = !/[?&]k13warm=0(&|$)/.test(globalThis.location?.search || '');
import { retryBody, warmVatLooks, warmVatRig, HSTAT, humanBuilding, loadHumans, loadHorse, primeHorses, preparationFrame, PREP_FAST, realFrame, loadDomaru, loadKabuto, primeHumans, warmBattleFaces, prefetchHumanShapes, prebuildKeyMen, holdReserveShapes, warmBowls, warmBowlsLater, updateHumans, setHumanCompiler, humanShadowLod, horseShadowLod, vatBakePending, vatPrepPending, vatPrepSend, vatFarWarm, DOMARU as DOMd, HUM as HUMd } from './humans.js';
import { loadCgt, cgtOn, CGT_LATE } from './cgt.js';   // 買った素材（城の部品）。低・描かない時は読まない
import { lordGame, lordDef, lordOf, applyLord, lordFrame, LORD_BATTLES, lordList } from './lord.js';
import { toggleGunbai, gunbaiFrame, isGunbaiOpen, setGunbaiHooks } from './gunbai.js';
import { cmdTier } from './command_rank.js';
import { toggleRts, isRtsOn, rtsAvailable, initRtsInput } from './rts.js';
import { gungiAvailable, openGungi, closeGungi } from './gungi.js';   // 軍議の画面（砦の版）。def.gungi のある戦の始めにだけ挟む（F6）
import { initMetrics, metric } from './metrics.js';   // 遊びの数字（GA4。GA_ID が空なら送らない）
import { initCount } from './count.js';
import { initPlatform } from './platform.js';   // 12/01：Web の場ごとの SDK（Poki・CrazyGames ほか）と Stripe から戻った時
import { chokuTopUp } from './choku.js';   // K598 直属兵（問屋で補充）
import { hubScreen, pickScreen, pickRows, preCard, battleRows, nextRow, thumbURL, openIndex, markToyoWon, toyoWon } from './hub.js';
import { K1474, placeXY, placeMarks } from './k1474_place.js';
// K637（kaito 11/22「稲生→清洲→桶狭間前夜→…→清洲へ帰る→昇進を製品版の質で一本」・docs/k637_slice_plan.md）：
//   稲生の後と桶狭間の後は、本陣の札（ホーム）でなく歩ける清洲の城下へ帰る（町の噂・組頭と仲間の話・上官屋敷・問屋から出陣）。
//   前は「次の戦へ」で戦から戦へ飛び、「城下へ」もホームの札で、清洲の町は陣中のある戦の前にしか開かなかった
const KIYOSU_SLICE = new Set(['okehazama', 'moribe']);
function kiyosuBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'oda') return false;
  const row = ODA_LINE[openIndex(G)];
  return !!row && KIYOSU_SLICE.has(row.id) && row.town === '清洲';
}
// H1 武田編（11/24 Sanae）：川中島の前と後は、本陣の札でなく歩く甲府の城下へ（清洲の作りを使い回す。川中島の前は組頭から軍議の話を聞く・takeda_line.js の eve）
const KOFU_SLICE = new Set(['d01_kawanakajima', 'd02_minowa']);
function kofuBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'takeda') return false;
  const row = BATTLES[G.battle];
  return !!row && KOFU_SLICE.has(row.id) && row.town === '甲府';
}
// H2 上杉編（11/24 Sanae）：最初の川中島（布施）の前と後は、雪の春日山の城下を歩く（甲府と同じ手。布施の前は組頭から軍議の話を聞く・uesugi_line.js の eve）
const KASUGA_SLICE = new Set(['u01_fuse', 'u02_saigawa']);
function kasugaBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'uesugi') return false;
  const row = BATTLES[G.battle];
  return !!row && KASUGA_SLICE.has(row.id) && row.town === '春日山';
}
// H3 毛利家編（11/24 Sanae）：厳島の前と後は、夕刻の吉田郡山の城下を歩く（甲府・春日山と同じ手。厳島の前は組頭から評定の話を聞く・mori_line.js の eve）
function koriyamaBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'mori') return false;
  const row = BATTLES[G.battle];
  return !!row && row.town === '吉田郡山';
}
// H3 島津家編（11/24 Sanae）：木崎原の前と後は、夕刻の内城の城下を歩く（甲府・春日山と同じ手。木崎原の前は組頭から話を聞く・shimazu_line.js の eve。桜島は town_sakurajima.js）
function uchiBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'shimazu') return false;
  const row = BATTLES[G.battle];
  return !!row && row.town === '内城';   // 11/24 Sanae：s03〜s08 も内城の町を歩く（house_towns.js の噂と帰り道）
}
// H3 長宗我部家編（11/24 Sanae）：中富川の前と後は、夕刻の岡豊の城下を歩く（同じ手。前は組頭から阿波攻めの話・chosokabe_line.js の eve。山城は house_towns.js HOUSE_LOOK）
function okoBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'chosokabe') return false;
  const row = BATTLES[G.battle];
  return !!row && row.town === '岡豊';
}
// H3 今川家編（11/24 Sanae）：桶狭間の前と後は、夕刻の駿府の城下を歩く（甲府・春日山と同じ手。組頭から尾張の話を聞く・imagawa_line.js の eve）
function sunpuBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'imagawa') return false;
  const row = BATTLES[G.battle];
  return !!row && row.town === '駿府';
}
// H3・H8 北条家編（11/24 Sanae）：小田原城攻めの前と後は、夕刻の小田原の城下を歩く（同じ手。前は組頭から籠城の話を聞く・hojo_line.js の eve・噂と帰り道の声は house_towns.js）
function odawaraBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'hojo') return false;
  const row = BATTLES[G.battle];
  return !!row && row.town === '小田原';
}
// H3 伊達家編（11/24 Sanae）：摺上原の前と後は、米沢の城下を歩く（甲府・春日山と同じ手。摺上原の前は組頭から軍議の話を聞く・date_line.js の eve）
function yoneBefore(G) {
  if (!G || G.practice || G.lord || scenarioKey() !== 'date') return false;
  const row = BATTLES[G.battle];
  return !!row && !!row.town;   // 11/24 Sanae：全戦の前と後に本拠の町（米沢・黒川・岩出山・仙台）を歩く
}
// 徳川編・豊臣編（11/24 Sanae）：甲府・春日山と同じ手。徳川＝伏見の前は岡崎の城下（tokugawa_line.js townWalk・組頭から軍議の話。後は今までの清洲の陣）、
//   豊臣＝山崎の後の清洲会議（town_jinchu.js）の門を出ると、賤ヶ岳の前の長浜の城下（toyotomi_line.js・組頭から軍議の話）。山崎の前（姫路）と戦の中は触らない
const HOUSE_SLICE = { tokugawa: new Set(['k01_fushimi']), toyotomi: new Set(['t02_shizugatake']) };
const AFTER_JINCHU = new Set(['t02_shizugatake']);   // 陣中の門を出た後に、その戦の前の城下を続けて歩く
function houseBefore(G) {
  if (!G || G.practice || G.lord) return false;
  if (kofuBefore(G) || kasugaBefore(G) || yoneBefore(G) || uchiBefore(G) || koriyamaBefore(G) || okoBefore(G) || sunpuBefore(G) || odawaraBefore(G)) return true;
  const set = HOUSE_SLICE[scenarioKey()], row = BATTLES[G.battle];
  return !!(set && row && set.has(row.id));
}   // 本陣と戦を選ぶ（サムネの並び）
import { markCleared, markPassed, PASS_ON } from './cleared.js';   // 勝った戦を覚える
import { loreOf, rosterDepart } from './screens.js';
import { lethalStoryAfter } from './lethal_story.js';
import { playTalk } from './talk_scene.js';
import { seedBattleShapes } from './shape_seed.js';
import { installTexFree, F44REBUILD, f44Unrebuildable, f44Rebuild, f84FreeUnused } from './f10_texfree.js';
import { installCrashLog } from './f44_crashlog.js';   // 12/19 F44（?f44crashlog=1・既定は切）：きれいに閉じなかった回を IndexedDB へ（K576 の④を実機で数える）
import { installF72Rows } from './f72_rows.js';
import { f11Free } from './f11_free.js';   // 12/19 F11（?f11free・既定は切）：手放した配列の置き場をその場で返す
import { townTabOpen as hubTabOpen, K1220KUMI } from './town_unlock.js';   // 数え（github.io の時だけ GoatCounter へ送る）
import { installBackGuard } from './k1256_back.js';   // K1256（12/20 全戦の遊び H11）：Web の端末の「戻る」でゲームの外へ出ない（?k1256back=0 で前）
import { T7MIERU, mieruTick } from './t7_mieru.js';   // 12/28 T7 K1713：囲んでいる城を霧と切れ目の先でも見せる（?t7mieru=1・既定は切）
import { T7KAO, kaoBegin, kaoEnd } from './t7_kao.js';   // 12/28 T7 K1720：始めの札の間だけ戦の顔の引き（?t7kao=1・既定は切）
import { JIKAN } from './k780_jikan.js';   // 12/25 鳥取の係：段の境の読み直しの見込み（k1225Project）
import "./k1756_c1.js";   // 12/28 K1756 C1：画面の案内を削る（?k1756c1=1・既定は切）
installBackGuard();
// K836 待合（net_lobby.js）の旗：?lobby の時だけ、友達の入口を待合にする（?lobby=<番号> の招きの頁も同じ）
const LOBBY_ON = typeof location !== 'undefined' && !/[?&]lobby=0(&|$)/.test(location.search);   // mkpages.mjs：Web は待合が既定

const $ = (id) => document.getElementById(id);
// 動きを減らす：ゲームの設定か OS の設定（どちらかが入っていれば減らす。918）
const rmQ = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const RMm = reduceMotion;
// ?norender・window.__norender：裏の Chrome で bot・sim を流す時、3D の描画（renderer.render／composer.render と、その仕上げ）だけを飛ばす。
// 兵の動き・AI・任務・台詞・当たりは、いつもどおり進める（bhelp・battle.js の毎コマの update は呼んだまま）。写真を撮る道具（snap.mjs・shots.mjs）はこの札を付けない
const F63WARM = () => (typeof location !== 'undefined' && /[?&]f63warm=1(&|$)/.test(location.search)) || !!(typeof window !== 'undefined' && window.__apx?.f63warm);   // 12/24 F63 作り置きを札の前に待つ
const isNorender = () => window.__norender === true || /[?&]norender/.test(location.search);
// iPhone（MEM_TIGHT）は、前の戦の物が WebKit の GPU process・WebContent に残ったまま次の戦を組むと、二戦目の始まりで落ちる（reason=3）。
// 重い場面（戦・城下・道場・地図の戦）を一度組んだ後に次の重い場面へ入る時は、遊びを保存してページを読み込み直し、読み込み後に同じ所から続ける。
// 続きの印は sessionStorage に一つだけ置き、読み込み後に最初に消す（二度は読み込まない）。置けない環境では読み込み直さずにそのまま進む。
const MEM_RESUME_KEY = 'risshin-mem-resume';
// 11/1 実機：iPad（MEM_TIGHT でない）は戦を替えても読み込み直さず、10〜11戦続けた支度中に WebContent が落ちた（有岡・三木。三回続けて）。
//   iPad と iOS のアプリ（WKWebView）も、重い場面の間で読み込み直して、前の戦の GPU の物と記憶を確かに返す。
// 11/18 K364：Mac（触る画面の無い Mac も）も同じ。一つの頁で続けて遊ぶと、前の戦の形・絵の記憶が溜まり、約1時間（23〜26戦目）で頁が落ちた
//   （題からの通し・頁の記憶 0.7GB → 2.2GB）。戦の間で読み込み直して、前の戦の物を確かに返す
// 11/30 K733 Sanae：Android・Windows・Linux のパソコンも同じにする。同じ頁で稲生から続けると、戦の後の JS の山（GC の後）が 160MB→280MB 余りまで、
//   形の控え（兵・馬・建物の形の表）と走ったコードで増えた（mem_chain.mjs）。どの機械も戦の間で読み込み直し、前の戦の物を確かに返す（読み直しの間は今の「支度をしています」の札）。
//   ?keeppage=1 で前のまま（同じ頁で続ける。比べる時だけ）。箱の裏の Chrome（HeadlessChrome・写真や確かめの道具が一つの頁で戦を続けて始める）は前のまま。
//   ただし遊ぶ人と同じ道を通す ?walk（mem_chain.mjs の MC_RELOAD）は読み直す
const RELOAD_BETWEEN = typeof window !== 'undefined' && (!!window.__iosRecreate
  || typeof navigator !== 'undefined' && (/iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent))
  || typeof location !== 'undefined' && !/[?&]keeppage=1/.test(location.search)
    && (typeof navigator === 'undefined' || !/HeadlessChrome/.test(navigator.userAgent) || /[?&]walk\b/.test(location.search)));
// 12/16 Kaito（kaito の写真「小牧・長久手 二を選んだのに大返し（山崎）が始まった」・全217戦の報告 5章 ID 不一致）：
//   選んだ戦が今の並び（BATTLES）に無い時、前は Math.max(0, …) で黙って並びの一番目（豊臣編なら山崎の大返し）を始めていた。
//   筋書きにその戦があれば並びに入れ直して指し直し、それでも無ければ始めずに戻す（別の戦は決して始めない）
function battleIndexOf(k, id) {
  let i = BATTLES.findIndex((b) => b.id === id);
  if (i < 0 && SCENARIOS[k]?.battles?.some((b) => b.id === id)) { markReady([id]); i = BATTLES.findIndex((b) => b.id === id); }
  if (i < 0) console.error('[戦の取り違え] 選んだ戦が並びに無いので始めない', k, id, scenarioKey());
  return i;
}
// K1906（aimi 12/31「出陣をしようと思ったら、新規のプレイヤーじゃないのにずっとチュートリアルから始まるから直して」＝戦の前に歩く陣が手ほどきに見えた）：
//   出陣・次の戦へ・続きからを押した時に、歩く陣（town_jinchu.js の陣中・清洲・家）を間に挟まず、そのまま戦の支度へ。?k1906=0 で前
// K1922（aimi 12/31「この戦いで、出陣ができなく、初めてもチュートリアルになる」＝墨俣）：お試しの印（?try=1）を覚えた端末だけ、手ほどきを済ませるまでどの戦の出陣も手ほどきに替わっていた。
//   「全部の戦いにチュートリアルはいらないよ」：戦の出陣には稲生も含めてどこにも挟まない。手ほどきは［新しく始める］の直後（tutFirst）とホームの［手ほどき］だけ。?k1922=0 で前
const K1922OFF = typeof location !== 'undefined' && /[?&]k1922=0(&|$)/.test(location.search);
const K1906 = typeof location === 'undefined' || !/[?&]k1906=0(&|$)/.test(location.search);
const K1701MG = typeof location !== 'undefined' && /[?&]k1701mg=1(&|$)/.test(location.search);   // 12/29 K1701 戦と戦の間の読み直しを出陣の前の一度にまとめる（既定は切）
function memReloadGate(g, fn, args) {
  // 描かずの試しは読み込み直さない（?norender&walk の題からの通しだけは、遊ぶ人と同じく読み込み直す）
  if (!(MEM_TIGHT || RELOAD_BETWEEN) || isNorender() && !walkTest() || /[?&]bot/.test(location.search) || window.__noMemReload) return false;
  if (!g.memDirty && !g.battle) return false;
  // 12/29 K1701（お客さんの道・星1「支度をしていますの繰り返し」）：続けて遊ぶと戦と戦の間で 城下の前・出陣の前 の二度 読み直し、そのたび支度の札が出る。
  //   ?k1701mg=1（既定は切）：戦の後→歩く城下へ入る前の読み直しを一度だけ抜き（頁ごとに二つの口まで＝本陣・城下）、出陣の前の一度にまとめる。出陣の前（startBattle ほか）は前のまま必ず読み直す
  if (K1701MG && (fn === 'hub' || fn === 'hubNext' || fn === 'startTown') && g.townWalkOn?.() && (g._k1701mg = (g._k1701mg || 0) + 1) <= 2) return false;
  // app（iOS）は WKWebView ごと作り直す（GPU process に前の戦の分が残る。10/20）。その時は sessionStorage が消えるので localStorage に置く
  reloadWhy = 'between'; window.__rrWhy ||= 'between';
  return resumeReload(g, fn, args, !!window.__iosRecreate);
}
// 12/03 長い戦の途中の読み直し（iPhone・iPad・iOS のアプリだけ）：関ヶ原（二十分を超える）は実機で WebContent が戦の間に少しずつ伸び、
//   18分目に 1.67GB から数秒で 1.91GB へ跳ねて落ちた（rerun_1203c・xctrace）。頁を開いてから12分を過ぎたら、次の段の境（段の始まりを書いた直後）で
//   一度だけ頁を読み直し、その段の始まりから続ける（落ちた時の「つづき」と同じ道。画質は変えない）。勝ち・終わりの段では読み直さない
const STEP_RELOAD_SEC = 720;
const K0101RS = typeof location === 'undefined' || !/[?&]k0101rs=0(&|$)/.test(location.search), K0101RS_SEC = 300;
const K1231LV = !(typeof location !== 'undefined' && /[?&]k1231lv=0(&|$)/.test(location.search));   // 12/31 戦を出る時の頁の作り直し（iOS のアプリ・endBattle と autoplay.js）
const K1225SR = typeof location === 'undefined' || !/[?&]k1225sr=0(&|$)/.test(location.search);   // 12/25 段の境の読み直しは後片付けを飛ばしてすぐ作り直す（=0 で前）
const K1225HR = typeof location === "undefined" || !/[?&]k1225hr=0(&|$)/.test(location.search);   // 12/25 戦ごとの段の境の読み直しの早め（def.stepReloadSec。=0 で前）
// 12/25 1.14 の実機の通しの天王寺の落ち（205 秒目・iPhone 16 Pro・落ちた八戦は組んだ描き方が 377〜427 本）：携帯の見なしで天王寺の 200 秒目の描き方 389 本のうち 173 本は
//   一度も描くのに使われず、その 130 本は開戦前の compileHidden（場面の今は見えない物の全部を組む）だった。iOS では組んだ描き方が WebContent と GPU の記憶を持つので、
//   iPhone・iPad は隠れた物も後回しの見本（残り 104 本が 213 秒まで使われず）も開戦前に組まず、見えた時に組む。?k1225hid=0 で前・パソコンは前のまま（下の STEP_RELOAD_ON の後で決める）
// 12/10 クラウドか（renraku【一番・12/11 iMac の試し遊び】「段が変わるたび『戦いの準備中』に戻る」）：RELOAD_BETWEEN は Mac・パソコンの Chrome でも真なので、
//   iPhone・iPad のための段の境の読み直しが iMac・パソコンでも走り、戦の途中で読み込みの札に戻っていた。段の境の読み直しは iOS（アプリ・iPhone・iPad〔Mac の名を名乗る iPad は指の数で見分ける〕）と記憶の細い端末だけに。?kstepreload=all で前
const STEP_RELOAD_ON = typeof window !== 'undefined' && (!!window.__iosRecreate || MEM_TIGHT
  || typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  || typeof location !== 'undefined' && /[?&]kstepreload=all/.test(location.search) && RELOAD_BETWEEN);
const K1225HID = STEP_RELOAD_ON && !(typeof location !== 'undefined' && /[?&]k1225hid=0(&|$)/.test(location.search));
const K1881PC = !(typeof location !== 'undefined' && /[?&]k1881pc=0(&|$)/.test(location.search));   // K1881：パソコンも始まりの一分の描き方を札の裏で先に組む
const K1881PK = !/[?&]k1881pk=0(&|$)/.test(globalThis.location?.search || '');   // K1881（12/31）：パソコンの先組みの見本に、後ろで組む列の残り（携帯の道と同じ peek）も渡す。?k1881pk=0 で前
// 12/25 鳥取の係（1.14 の実機 iPhone 高・鳥取 tottori が戦の 694 秒〔頁の約13分半〕で WebContent ごと落ちた。JS・GL の数は平ら＝頁の長さで伸びる分）：
//   上の段の境の読み直しは「頁を開いて12分を過ぎた境」だけ。鳥取は最後の段（開城の使い）が頁の約440秒で始まり、その後は逆寄せ（k780_jikan・JIKAN.END まで）と
//   締めで6分を超えるのに段の境が無く、12分を過ぎても読み直す境が来ないまま落ちていた（落ちた後の続きも同じ段から）。
//   → 段の境で「今の頁の秒＋この戦の残りの見込み（JIKAN.END までと締めの45秒）」が12分を1分超えるなら、12分前でもその境で一度だけ読み直す（同じ戦は15分に一度まで）。
//   頁を開いて5分未満の境・逆寄せの無い戦（k780jikanOff）は前のまま。読み直しの道・続きの段は上と同じ（画質は変えない）。?k1225pj=0 で前
const K1225PJ_OFF = typeof location !== 'undefined' && /[?&]k1225pj=0\b/.test(location.search);
const K1225PJ_KEY = 'risshin-k1225pj';
function k1225Project(rt, pageSec) {
  if (K1225PJ_OFF || pageSec < 300 || rt.def?.k780jikanOff || rt.def?.dojo || rt.def?.town || rt.def?.tutorial) return 0;
  const end = pageSec + Math.max(0, JIKAN.END - (rt.t || 0)) + 45;
  if (end < STEP_RELOAD_SEC + 60) return 0;
  try { const o = JSON.parse(localStorage.getItem(K1225PJ_KEY) || 'null'); if (o && o.id === (rt.def?.id || null) && Date.now() - o.at < 15 * 60 * 1000) return 0; } catch (e) { return 0; }
  return end;
}
// 1/1 K0101PG（1.16 の最後の落ち・岐阜 初めの頁 184 秒・紙 docs/specs/gifu_ochi_prog_0101.md）：落ちた頁は段2 で描き方（program）256、
//   同じ段から続けた頁は 197〜222 で落ちない（段0〜1 の物の描き方が一つ 1〜1.5MB で残る）。段の境で描き方が K0101PG_N を超えたら、頁の秒を待たずその境で読み直す。
//   同じ戦は 30 分に一度まで・頁を開いて 60 秒未満と続けた頁（rt.resumedPage）では読み直さない。道は下の段の境の読み直しと同じ一つ（二重には読み直さない）。
//   ?k0101pg=1 で入（既定は切・携帯だけ）。?k0101pg=log は読み直さず段の境ごとの数だけ残す（localStorage risshin-k0101pg・どの端末でも）
const K0101PG_Q = typeof location !== 'undefined' ? (location.search.match(/[?&]k0101pg=(1|log)(&|$)/) || [])[1] : null;
const K0101PG_N = 230, K0101PG_KEY = 'risshin-k0101pg', K0101PG_ONCE = 'risshin-k0101pg-once';
function k0101pgWant(rt, pageSec) {
  if (!K0101PG_Q) return false;
  const n = game.renderer?.info?.programs?.length ?? 0, id = rt.def?.id || BATTLES[game.lastStart?.args?.[0]]?.id || rt.def?.key || null;
  try { const L = JSON.parse(localStorage.getItem(K0101PG_KEY) || '[]'); L.push([id, rt.flags?.step ?? null, n, Math.round(pageSec), rt.resumedPage ? 1 : 0]); localStorage.setItem(K0101PG_KEY, JSON.stringify(L.slice(-400))); } catch (e) { /* 残せなくてもよい */ }
  globalThis.__k0101pg = (globalThis.__k0101pg || []).concat([[id, rt.flags?.step ?? null, n, Math.round(pageSec)]]);
  if (K0101PG_Q !== '1' || !STEP_RELOAD_ON || n <= K0101PG_N || pageSec < 60 || rt.resumedPage) return false;
  try { const o = JSON.parse(localStorage.getItem(K0101PG_ONCE) || 'null'); if (o && o.id === id && Date.now() - o.at < 30 * 60 * 1000) return false; localStorage.setItem(K0101PG_ONCE, JSON.stringify({ id, at: Date.now(), step: rt.flags?.step ?? null, n })); } catch (e) { return false; }
  return true;
}
globalThis.__cpStepHook = (rt) => {
  const pgWant = rt === game.battle && !rt.over ? k0101pgWant(rt, performance.now() / 1000) : false;
  if (!STEP_RELOAD_ON || isNorender() || /[?&]bot/.test(location.search) || window.__noMemReload || window.__memReloading) return;
  if (/x_nostepreload/.test(String(window.__autoplay || ''))) return;
  if (rt !== game.battle || rt.over || rt.flags?.won || rt.flags?.ending || !rt.player?.u?.alive) return;
  const pageSec = performance.now() / 1000, pj = k1225Project(rt, pageSec);
  // 12/25 本能寺の実機：頁を開いて約 450 秒（本堂の段の入り）で落ちた。重い戦は def.stepReloadSec で早めに段の境で読み直す（?k1225hr=0 で前の 720 秒だけ）
  // 1/1 K0101RS：1.16 の実機の通し（Aaa）で、段の境で読み直した後の新しい頁が 509 秒（長島）・610 秒（有岡）で落ちた。先読み（k1225Project）は同じ戦で 15 分に一度なので、
  //   段の途中から続けた頁（rt.resumedPage・battle_checkpoint.js）は 720 秒を待たず 300 秒を過ぎた段の境で読み直す（?k0101rs=0 で前）
  const rsSec = K0101RS && rt.resumedPage ? K0101RS_SEC : Infinity;
  if (pageSec < Math.min(((K1225HR && rt.def?.stepReloadSec) || STEP_RELOAD_SEC), rsSec) && !pj && !pgWant) return;
  const ls = game.lastStart;
  if (!ls || ls.fn !== 'startBattle' || !BATTLES[ls.args?.[0]]?.id || rt.def?.mapCastle) return;
  if (pj && pageSec < STEP_RELOAD_SEC) { try { localStorage.setItem(K1225PJ_KEY, JSON.stringify({ id: BATTLES[ls.args?.[0]]?.id, at: Date.now(), step: rt.flags?.step ?? null, page: Math.round(pageSec), end: Math.round(pj) })); } catch (e) { return; } }
  setTimeout(() => {
    if (game.battle !== rt || rt.over || window.__memReloading) return;
    if (game.snapshot) { try { game.G = JSON.parse(game.snapshot); } catch (e) { /* 今の記録のまま */ } }
    window.__rrWhy = 'step';
    console.warn('[つづき] 長い戦の段の境で読み直す', rt.def?.key || rt.def?.id, rt.flags?.step, Math.round(performance.now() / 1000));
    reloadWhy = 'step';
    resumeReload(game, ls.fn, ls.args, !!window.__iosRecreate, BATTLES[ls.args?.[0]]?.id || null);
  }, 0);
};
// 1/1 K0101MID：1.16 の実機の通し（Aaa）で、小谷は一つの長い段（段 2）の途中、頁 571 秒・782 秒で落ちた。段の境が来ないので、段の境の読み直しでは救えない。
//   頁を開いて MID_SEC 秒を過ぎ、段の途中の一分ごとの書き足し（battle_checkpoint.js・IndexedDB へ書けた時）があり、本人の 16m 以内に敵がいない静かな時だけ、
//   止まりの見張りと同じ道で頁を作り直して、その所から続ける（落ちた時の「つづき」と同じ戻し方）。iPhone・iPad（段の境の読み直しの出来る端末）だけ。?k0101mid=0 で前
const K0101MID = STEP_RELOAD_ON && !(typeof location !== 'undefined' && /[?&]k0101mid=0(&|$)/.test(location.search)), K0101MID_SEC = 540;
globalThis.__cpMidHook = (rt) => {
  if (!K0101MID || isNorender() || /[?&]bot/.test(location.search) || window.__noMemReload || window.__memReloading) return;
  if (/x_nostepreload/.test(String(window.__autoplay || ''))) return;
  if (rt !== game.battle || rt.over || rt.flags?.won || rt.flags?.ending || !rt.player?.u?.alive || game.paused || game.starting || rt._closing) return;
  if (performance.now() / 1000 < K0101MID_SEC) return;
  const ls = game.lastStart, id = BATTLES[ls?.args?.[0]]?.id;
  if (!ls || ls.fn !== 'startBattle' || !id || rt.def?.mapCastle) return;
  const me = rt.player.u, R2 = 16 * 16;
  for (const u of rt.army?.units || []) if (u.alive && u.team !== me.team && (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 < R2) return;   // 斬り合いの最中は待つ（一分後にまた見る）
  if (game.snapshot) { try { game.G = JSON.parse(game.snapshot); } catch (e) { /* 今の記録のまま */ } }
  window.__rrWhy = 'mid';
  console.warn('[つづき] 長い段の途中で読み直す', rt.def?.key || id, rt.flags?.step, Math.round(performance.now() / 1000));
  reloadWhy = 'mid';
  setTimeout(() => { if (game.battle === rt && !rt.over && !window.__memReloading) resumeReload(game, ls.fn, ls.args, !!window.__iosRecreate, id); }, 0);
};
// 12/25 rel114 係（kaito 12/25「落ちた・止まった時のバックアップの手段は全部準備してる？」）：戦の途中で一コマが5秒を超えて止まったら、
//   今の所を書き残して頁を読み直し、同じ戦のその所から続ける（落ちた時の「つづき」・段の境の読み直しと同じ道）。
//   ①止まりから戻った最初のコマで5秒を超える間があった時 ②コマが来ないまま JS だけ動いている時（一秒ごとの見張り）の二つで見る。
//   裏に回っていた間・止めの画面・支度・勝ち負けの後は数えない。同じ戦は10分に一度まで（読み直しの輪を作らない）。iPhone・iPad（段の境の読み直しの出来る端末）だけ。?k1225stall=0 で前
const K1225STALL = STEP_RELOAD_ON && !(typeof location !== 'undefined' && /[?&]k1225stall=0(&|$)/.test(location.search));
const K1225STALL_MS = 5000, K1225STALL_KEY = 'risshin-k1225stall';
// 12/27 立身 K1227SS の続き（?k1227ss=1 で入・既定は切。星1「始まって30秒で止まる・その繰り返し」・docs/specs/start_stop_1227.md ⑧）：
//   止まりの見張りは、止まりが既に終わってコマが戻った時（frame）も頁を読み直していた（箱で 6 秒止めると読み直し→同じ所へ戻るまで 42 秒の支度）。
//   iPhone は操作の中央・通知の幕・電話の札を開く間も頁を隠さずにコマだけ止めるので、戻った途端に読み直していた（戦は止まっていない）。
//   → 戻った後（frame）は読み直さず記録だけ。コマが来ないまま JS だけ動く（noframe）時も、20 秒続き・その間に窓が離れていない時だけ読み直す
const k1227ssStall = () => typeof location !== 'undefined' && (/[?&]k1227ss=1(&|$)/.test(location.search) || /(^|,)x_ss1227(,|$)/.test(String(globalThis.__autoplay || '')));
const K1227SS_NOFRAME_MS = 20000, K1227SS_KEY = 'risshin-k1227ss';
const k1227ssNote = (what, o) => { try { const L = JSON.parse(localStorage.getItem(K1227SS_KEY) || '[]'); L.push({ at: Date.now(), what, ...o }); localStorage.setItem(K1227SS_KEY, JSON.stringify(L.slice(-20))); } catch (e) { /* 記録できなくても遊びは続ける */ } console.warn('[k1227ss]', what, JSON.stringify(o)); };
if (K1225STALL && typeof window !== 'undefined') {
  let lastFrame = 0, hiddenAt = 0, blurAt = 0;
  window.addEventListener('blur', () => { blurAt = Date.now(); });
  window.addEventListener('pagehide', () => { blurAt = Date.now(); });
  const live = () => { const rt = game.battle; return rt && (rt.t || 0) > 10 && !rt.over && !rt.flags?.won && !rt.flags?.ending && rt.player?.u?.alive && !game.paused && !game.starting && !window.__memReloading && !document.hidden && Date.now() - hiddenAt > K1225STALL_MS ? rt : null; };
  const fire = (rt, ms, how) => {
    if (isNorender() || /[?&]bot/.test(location.search) || window.__noMemReload) return;
    const ls = game.lastStart, id = BATTLES[ls?.args?.[0]]?.id;
    if (!ls || ls.fn !== 'startBattle' || !id || rt.def?.mapCastle) return;
    try { const o = JSON.parse(localStorage.getItem(K1225STALL_KEY) || 'null'); if (o && o.id === id && Date.now() - o.at < 10 * 60 * 1000) return; localStorage.setItem(K1225STALL_KEY, JSON.stringify({ id, at: Date.now(), ms: Math.round(ms), how, t: Math.round(rt.t || 0), step: rt.flags?.step ?? null })); } catch (e) { return; }
    try { writeCheckpoint(rt); } catch (e) { /* 書けなければ前の段の始めから */ }
    if (game.snapshot) { try { game.G = JSON.parse(game.snapshot); } catch (e) { /* 今の記録のまま */ } }
    window.__rrWhy = 'stall:' + how;
    console.warn('[つづき] 止まりの見張りで読み直す', id, how, Math.round(ms), rt.flags?.step);
    reloadWhy = 'stall:' + how;
    resumeReload(game, ls.fn, ls.args, !!window.__iosRecreate, id);
  };
  document.addEventListener('visibilitychange', () => { hiddenAt = Date.now(); lastFrame = 0; });
  // 確かめ：実機の自動の遊びに x_stalltest<秒> を付けると、その戦の秒で一度だけ6秒止める（見張りが読み直して同じ所から続くかを見る）
  const ST = /x_stalltest(\d+)/.exec(String(window.__autoplay || '')); let stDone = false;
  const tick = () => { if (ST && !stDone && game.battle && (game.battle.t || 0) >= +ST[1] && !localStorage.getItem(K1225STALL_KEY)) { stDone = true; console.warn('[つづき] 止まりの確かめ：6秒止める'); const e = performance.now() + 6000; while (performance.now() < e) { /* 止める */ } }
    const now = performance.now(), rt = live(); if (rt && lastFrame && now - lastFrame > K1225STALL_MS) { const ms = now - lastFrame; lastFrame = 0; if (k1227ssStall()) k1227ssNote('stall-frame', { id: BATTLES[game.lastStart?.args?.[0]]?.id || null, ms: Math.round(ms), t: Math.round(rt.t || 0) }); else fire(rt, ms, 'frame'); } lastFrame = rt ? now : 0; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  // 1/1 K0101MS（?k0101ms=1・自動の遊びの x_ms0101 の時だけ。既定は切）：段の境が来ないまま、境で読み直すはずの秒を 120 秒 過ぎた頁は、上の fire と同じ道で一度だけ読み直す
  //   （1.16 の実機の小谷：最後の境が戦の 95 秒・頁 571 秒で落ち。決めは k0101_ms.js・五秒に一度・同じ戦は fire の鍵で 10 分に一度まで・reload_log の why は stall:long）
  if (k0101msOn(location.search, window.__autoplay)) setInterval(() => { const rt = live(); if (rt && k0101msDue({ pageSec: performance.now() / 1000, stepReloadSec: rt.def?.stepReloadSec, resumed: !!rt.resumedPage, hr: K1225HR })) fire(rt, performance.now(), 'long'); }, 5000);
  setInterval(() => { const rt = live(); if (rt && lastFrame && performance.now() - lastFrame > K1225STALL_MS) { const ms = performance.now() - lastFrame; if (k1227ssStall() && (ms < K1227SS_NOFRAME_MS || Date.now() - blurAt < ms + 1000)) return; lastFrame = 0; fire(rt, ms, 'noframe'); } }, 1000);
}
// 12/28 ③読み直し 0（kaito 12/27「え？？？プレイ中にこうなったけど」）：頁を読み直す道は、読み直す前に必ずここで理由を一つの記録 reload_log に書く
//   （sessionStorage と、アプリの作り直しでも残る localStorage に 30 件まで・遊びの数字 metric にも）。why＝どの道か・id＝戦・step＝段・t＝戦の秒・page＝頁の秒・
//   tex/geo/prog＝GPU に置いた絵・形・描き方の数・jsMB＝JS の記憶・f10＝手放した絵の元（枚・圧縮の枚・MB）。見る：JSON.parse(sessionStorage.reload_log)
function reloadLog(why, extra) {
  try {
    const rt = game.battle, ls = game.lastStart, mem = performance.memory, tf = window.__f10tf;
    let info = null; try { info = renderer.info; } catch (e) { /* 描く物がまだ無い */ }
    const e = Object.assign({ why: String(why || '?'), at: Date.now(), id: rt?.def?.id || rt?.def?.key || (ls && /^start(Map)?Battle$/.test(ls.fn) ? BATTLES[ls.args?.[0]]?.id || ls.args?.[0] : null) || null,
      step: rt?.flags?.step ?? null, t: rt ? Math.round(rt.t || 0) : null, page: Math.round(performance.now() / 1000), inBattle: !!(rt && !rt.over && !rt.def?.town),
      tex: info?.memory?.textures ?? null, geo: info?.memory?.geometries ?? null, prog: info?.programs?.length ?? null, jsMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null,
      f10: tf ? { n: tf.n, cn: tf.cn, mb: Math.round((tf.bytes + tf.cbytes) / 1048576), reup: tf.reup || 0 } : null }, extra || {});
    window.__reloadLast = e;
    for (const k of ['sessionStorage', 'localStorage']) { try { const st = window[k], L = JSON.parse(st.getItem('reload_log') || '[]'); L.push(e); while (L.length > 30) L.shift(); st.setItem('reload_log', JSON.stringify(L)); } catch (e2) { /* 置けなくても読み直しは進める */ } }
    try { metric('reload_log', { why: e.why, battle: e.id, step: e.step, t: e.t, page: e.page, in_battle: e.inBattle ? 1 : 0, tex: e.tex, js_mb: e.jsMB }); } catch (e2) { /* noop */ }
  } catch (e) { /* 記録の失敗で読み直しを止めない */ }
}
let reloadWhy = '';
// 遊びを保存して頁を読み込み直し、読み込み後に同じ所（fn(args)）から続ける。続きの印を置けない時は false（読み込み直さない）
function resumeReload(g, fn, args, recreate = false, cpAuto = null, fast = false) {
  // 12/27 立身（App Store 星1「始まって30秒で止まる・支度をしていますの繰り返し」・docs/specs/start_stop_1227.md）：頁を読み直す訳を一行ずつ帳に残す（皆がここを通る）。
  //   why＝between（戦の間）・step（長い戦の段の境）・stall:*（止まりの見張り）・tf:*（絵の元の手放し f10texfree）・ctx（描く力を失った）・retry。直近 30 件・localStorage の risshin-reload-log。
  //   bt＝戦の秒（戦の途中の読み直しか）・ps＝頁を開いてからの秒。自動の目・実機の通しはこの帳で「戦の途中の読み直し 0」を数える（見るだけ。遊びは変えない）
  try { const why = window.__rrWhy || fn; window.__rrWhy = ''; const L = JSON.parse(localStorage.getItem('risshin-reload-log') || '[]'); L.push({ at: Date.now(), why, fn, id: fn === 'startBattle' ? BATTLES[args?.[0]]?.id || null : null, bt: g.battle && !g.battle.over ? Math.round(g.battle.t || 0) : null, ps: Math.round(performance.now() / 1000) }); localStorage.setItem('risshin-reload-log', JSON.stringify(L.slice(-30))); } catch (e) { /* 帳が書けなくても読み直す */ }
  try {
    const rec = JSON.stringify({ fn, args, cpAuto, cp: cpAuto ? readCheckpoint() || null : null, id: fn === 'startBattle' ? BATTLES[args?.[0]]?.id || null : null, G: g.G || null, mapSnap: g.mapSnap || null, mapFrom: g.mapFrom || null, scn: scenarioKey(), t: Date.now(), boot: window.__bootId || null, tr: g.trialReturn || '', coop: fn === 'startBattle' && window.__coop && !window.__coop.used ? { role: window.__coop.role, room: window.__coop.room, kind: window.__coop.kind, general: window.__coop.general || '', lobby: window.__coop.lobby || '', rank: window.__coop.rank ?? null } : null });   // tr：11/27 K728 試しの出陣の戻り先（iPad は戦の前に読み直すので、これが消えると勝っても「次の戦へ」が出なかった）
    const st = recreate ? localStorage : sessionStorage;
    st.setItem(MEM_RESUME_KEY, rec);
    if (st.getItem(MEM_RESUME_KEY) !== rec) return false;
  } catch (e) { return false; }
  if (g.G) save(g.G);   // 練習（G.practice）は save が何もしないので、続きの印の G だけで戻す
  reloadLog(reloadWhy || (cpAuto ? 'resume-cp' : 'resume:' + fn), { recreate: !!recreate }); reloadWhy = '';
  window.__memReloading = true;
  // 12/25 本能寺の実機（1.14 の通し）：長い戦の段の境の読み直し（cpAuto）で、後片付け（stopBattle・題の片付け）の間に WebContent が落ちた
  //   （「段の境で読み直す」の 0.7 秒後に terminated。作り直しの橋〔recreate〕まで届かず、落ちとして数えられた）。
  //   アプリ（recreate）は WKWebView ごと捨てるので、JS の後片付けは記憶を返さず、重い頁の上でさらに物を動かすだけ。
  //   GPU の物だけ返して、すぐに橋を呼ぶ。?k1225sr=0 で前
  if (recreate && (cpAuto || fast) && K1225SR) {
    try { markInBattle(false); } catch (e) { /* 印を消せなくても進む */ }
    g.paused = true;
    cancelAnimationFrame(loopFrame);
    try { g.renderer.dispose(); g.renderer.forceContextLoss(); } catch (e) { /* 返せなくても橋は呼ぶ */ }
    try { window.webkit.messageHandlers.native.postMessage("recreate"); setTimeout(() => location.reload(), 4000); return true; } catch (e) { /* 橋が無ければ下の前の道 */ }
  }
  // 次の画面を作る前に、古い戦と共有素材を含む描画領域を返す。
  // 頁の破棄任せだと、新しい支度と古い描画器の記憶が重なる。
  const release = (fn) => { try { fn(); } catch (e) { console.error('読み込み直す前の片付けで失敗しました', e); } };
  release(() => g.stopBattle());
  release(() => g.freeTitle());
  cancelAnimationFrame(loopFrame);
  release(() => g.renderer.dispose());
  release(() => g.renderer.forceContextLoss());
  g.paused = true;
  const card = document.createElement('div');
  card.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:var(--iro-sumi,#14110d);color:var(--iro-washi,#f1e6cf);font-size:18px;letter-spacing:.1em';
  card.textContent = '支度をしています';
  document.body.appendChild(card);
  // 12/04 K727 F24：アプリの作り直しの橋（recreate）が答えない時、この札（z 99999）のまま永久に止まる。四秒たっても頁が生きていれば、自分で読み直す
  //   （続きの印は localStorage に置いてあるので、読み直しでも同じ所から続く）
  setTimeout(() => { if (recreate) { try { window.webkit.messageHandlers.native.postMessage("recreate"); setTimeout(() => location.reload(), 4000); return; } catch (e) { /* 橋が無ければ読み込み直し */ } } location.reload(); }, 80);
  return true;
}
// 戦で使う素材を読む手の並び（出陣の支度と、ホームでの前もっての支度 prefetchBattle で同じ物を使う）
// 12/28 T3（?t3shiro=1・?try=1 の端末も。既定は切・?t3shiro=0 で前）：城の部品（cgt・cgt_naibu 5.65MB）を一つも使わない戦では、出陣で読まない。
//   表は 65 戦を数えて作った（道具 t3_shiro_kazoe.mjs・紙 docs/specs/web_sozai_1228.md）。部品を尋ねる所が一つでも有れば、その場で読み始めて CGT_LATE.asked に残る
const T3SHIRO = (() => { try { const q = new URLSearchParams(location.search).get('t3shiro'); return q !== null ? q === '1' : !!globalThis.__k71off && !globalThis.__k71off('t3shiro'); } catch (e) { return false; } })();
const T3SHIRO2 = (() => { try { return !/[?&]t3shiro2=0(&|$)/.test(location.search); } catch (e) { return true; } })();
// 1/1 iMac JPjoy：表の 14 戦を bot の頭で戦の終わりの方（800〜900 秒）まで進めて数え直した（道具 t3_shiro_tooshi.mjs）。森部・千石堀・太田は、組む時は 0 でも戦の途中で
//   家の中（畳・板の間・武具掛け・仏壇）の部品を 4〜5 種 引く＝12/28 の確かめ（開戦 6 秒まで）では見えなかった。この 3 戦は表から外した（残り 11 戦は 0）
const SHIRO_NASHI = new Set(['okehazama', 't03b_nagakute', 'k04_kuisegawa', 'k06_sekigahara', 'k12_kashii', 'k13_domyoji', 'k14_yao_wakae', 'k15_tennoji_okayama', 'k16_secret', 'k17_shuumaku', 'x15_sanada']);
function battleAssetJobs(id, start = false) {
  // 1/1 iMac JPjoy：前は出陣（start）の時だけ外していたので、ホームの先読み（prefetchBattle・下の 3389 行あたり）が同じ戦の城の部品を先に読んでしまい、
  //   ホームから出陣する客（ほぼ全員）では 5.65MB が減っていなかった。使わない戦は先読みでも読まない（?t3shiro2=0 で前＝出陣の時だけ）。尋ねが有ればその場で読む見張り（cgt.js lateAsk）は前のまま
  const nashi = (start || T3SHIRO2) && T3SHIRO && SHIRO_NASHI.has(id), shiroNashi = () => true;
  if (start) { CGT_LATE.on = nashi; CGT_LATE.asked = 0; CGT_LATE.names = []; window.__cgtLate = CGT_LATE; }
  return [['人', 'mhbody', loadHumans], ['具足', 'domaru', loadDomaru], ['武器', 'weapons', loadWeapons], ['城', 'cgt', nashi ? shiroNashi : loadCgt], ['兜', 'kabuto', loadKabuto], ['弓', 'yumi', loadYumi], ['馬', 'horse', loadHorse], ['道具', 'props_ext', loadPropsExt], ['建物', 'bldg', loadBldg], ['模様', 'tex_people', loadPeopleDetail], ['声', 'voice', start && T3KOE ? readyWarSpeech : loadWarSpeech]]   /* 12/28 T3：出陣では声を待たない（ホームの先読みは前の通り読む） */
    .filter(([, name]) => assetsForBattle(id).includes(name));
}
function memResume(g) {
  let rec = null;
  try {
    let s = sessionStorage.getItem(MEM_RESUME_KEY); sessionStorage.removeItem(MEM_RESUME_KEY);
    if (!s) { s = localStorage.getItem(MEM_RESUME_KEY); if (s) localStorage.removeItem(MEM_RESUME_KEY); }
    rec = s ? JSON.parse(s) : null;
  } catch (e) { return false; }
  // 同じ app の起動の中の続きだけ（前の起動の印は使わない）
  // K476 11/20：ホームへ戻る読み直し（hub・hubNext）は、起動の印がずれても捨てない（捨てると戦の途中でやめたのに題へ落ちる）。戦を始める印だけ厳しく見る
  if (rec && window.__bootId && rec.boot !== window.__bootId && rec.fn !== 'hub' && rec.fn !== 'hubNext' && rec.fn !== 'placeAfter') rec = null;
  if (!rec || typeof g[rec.fn] !== 'function' || !(Date.now() - rec.t < 10 * 60 * 1000)) return false;
  setScenario(rec.scn || (rec.G && rec.G.scenario));
  // 11/13 K181：読み込み直すと尾張統一戦の並び（preOn）が既定に戻り、番号がずれて別の戦が始まった（本能寺で稲生）。保存の G に並びを合わせ、戦は id で指し直す
  if (rec.G) { g.G = rec.G; usePre(rec.G); }
  if (rec.mapSnap) g.mapSnap = rec.mapSnap;
  if (rec.mapFrom) g.mapFrom = rec.mapFrom;
  if (rec.tr && rec.G?.practice) g.trialReturn = rec.tr;   // K728：試しの戦の戻り先（hub・samurai）を読み直しの後も保つ
  // K740 12/04：ID で招いた二人の戦（window.__coop）は、戦の前の読み直し（iPhone・iPad・Mac・Android はいつも）で消え、二人とも一人の戦になっていた。続きの印に持たせて戻す
  if (rec.coop && rec.fn === 'startBattle' && rec.coop.role && rec.coop.room) window.__coop = { role: rec.coop.role, room: rec.coop.room, kind: rec.coop.kind, general: rec.coop.general || '', lobby: rec.coop.lobby || '', rank: rec.coop.rank ?? null };
  g.bg = null;
  window.__memResumed = { fn: rec.fn, args: rec.args || [] };
  if (rec.cpAuto && rec.cp) adoptCheckpoint(rec.cp);   // 12/05 クラウドさ：読み直す前の IndexedDB の書き込みが済まずに消えても、続きの印の写しから同じ段へ（battle_checkpoint.js adoptCheckpoint）
  if (rec.cpAuto) window.__crashAuto = rec.cpAuto;   // 12/03 長い戦の段の境の読み直し（__cpStepHook）：札を出さず、その段の始まりから続ける
  initAudio();
  // 豊臣編などは戦のファイルを裏で読んでから並びに出る。番号で戦を指すので、読み終わるまで待つ（11/1 実機第5回）
  const run = () => {
    if (rec.fn === 'startBattle' && rec.id) { const i = BATTLES.findIndex((b) => b.id === rec.id); if (i >= 0) rec.args = [i]; }
    // 12/04 K727 F24：続きの始めが投げた時（戦の並びが替わって番号が合わない等）、読み込みの札や何も無い画面のまま止めない。札を閉じてホーム（無ければ題）へ
    try { g[rec.fn](...(rec.args || [])); }
    catch (e) { console.error('[つづき] 読み直した後の続きを始められない', rec.fn, e); try { hideLoading(); if (g.G && g.homeSaved()) g.backToHub(); else g.title(); } catch (e2) { try { g.title(); } catch (e3) { /* 題も出せなければそのまま */ } } }
  };
  // 11/25 K643 Sanae：読み直した直後は、前の頁の JS の物（戦の終わりで 1〜2GB）が同じ WebContent にまだ残っていて、
  //   WebKit の古い世代の片付けが走るまで約12秒返らない（WebKitGTK：桶狭間2分の後の読み直し 1213MB→直後 1435MB→12秒で 895MB）。
  //   すぐ次の戦を組むと前の戦の残りの上に積み、シミュレーターで 2051MB のまま稲葉山の支度に入って WebContent が落ちた。
  //   12/15 レビュー「すぐにホームに戻される」：片付けを促す256MB×四回の確保は、記憶が少ない時に更に山を作る。
  //   巨大な配列で片付けを促さず、三秒の待ちだけを残す（docs/specs/perf_audit_1211.md 改修21）。
  //   自動の遊びの x_noresumegc は待ち無しの比較用。
  //   12/04 K727 F24：戦のファイルの読みが返らない時も、八秒で先へ進む（始める時に loadBattleDefinition がもう一度待ち、止まれば支度の見張りが札を出す）
  const go = () => scenarioKey() === 'toyotomi' ? Promise.race([btLoad().then((m) => m.whenToyoReady()), new Promise((r) => setTimeout(r, 8000))]).then(run, run) : run();
  if ((MEM_TIGHT || RELOAD_BETWEEN) && !APX.noresumegc) {
    const card = document.createElement('div');   // 待つ間も読み直す前と同じ札を出す（何も無い画面にしない）
    card.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:var(--iro-sumi,#14110d);color:var(--iro-washi,#f1e6cf);font-size:18px;letter-spacing:.1em';
    card.textContent = '支度をしています';
    try { document.body.appendChild(card); } catch (e) { /* 出せなくても続ける */ }
    setTimeout(() => { card.remove(); go(); }, 3000);
  } else go();
  return true;
}
// ?speed=N・window.__speed：norender で早送りする時、1コマ（real の1フレーム）に b.update を N 回回す（既定 1・最大 8）。
// dt そのものを大きくすると当たりがすり抜けかねないので、刻みは normal の細かさのまま、回す回数だけ増やす
// 11/18 K364 試し専用：?norender&walk の時だけ、描かずでも遊ぶ人と同じ城下・陣中の道を通す（題から結果の釦で進む通しを描かずに回すため）。
//   ?bot（ほかの bot）と、walk の無い描かずの試しには効かない。普通の遊びは描くので関係しない
const walkTest = () => isNorender() && /[?&]walk\b/.test(location.search) && !/[?&]bot/.test(location.search);
const getSpeed = () => {
  const w = window.__speed;
  const m = /[?&]speed=([0-9.]+)/.exec(location.search);
  let n = w != null ? +w : (m ? +m[1] : 1);
  if (!Number.isFinite(n) || n < 1) n = 1;
  return Math.min(8, Math.round(n));
};
// 944：読み込み中の札と心得を読み上げる
try { $('loading').setAttribute('role', 'status'); $('loading').setAttribute('aria-live', 'polite'); } catch (e) { /* 無ければよい */ }

// ---------------- 描画 ----------------
const canvas = $('view');
let renderer;
// 12/25 Kaito perf22 K1225ND（?k1225nd=1 の時だけ・iPhone と iPad。既定は前の通り）：画面の枠（canvas）を先に「深さ・型抜き無し」で開いておく（three は下で同じ枠を
//   そのまま受け取る＝作る行は前のまま）。絵は自前の枠へ描いて描き終わりに色だけ写す（k1225_nd.js）。iOS の WebKit が画面へ出すたびに JS の置き場へ足す量
//   （枠の広さ×8 バイト）が半分になり、掃除の回数が減る。開けなければ前の通り。訳と数は docs/status/perf_1211.md 12/25 夜
const ndOn = ndWanted(MEM_TIGHT) && !!ndContext(canvas);
try {
  // iPhone は直接描画し、輪郭を滑らかにする追加の描画領域も持たない。
  // 記憶の少ない端末（device_tier.js）：絵の一辺の上限を 1024 と答え、three が 2048 の絵を送る時に半分へ縮める（GPU の絵が 1/4）
  if (TIER.weak) for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C || C.prototype.__weakMax) continue;
    const gp = C.prototype.getParameter; C.prototype.__weakMax = true;
    C.prototype.getParameter = function (p) { const v = gp.call(this, p); return p === 0x0D33 && TIER.weak ? Math.min(v, WEAK_TEX_MAX) : v; };
  }
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !MEM_TIGHT, powerPreference: 'high-performance' });
  noteGL(renderer.getContext());
  if (ndOn) installNoDepthCanvas(renderer, canvas);   // K1225ND：下の包みより先に付ける（一番内側）
  // 12/24 Kaito perf22（重さ全戦共通・描く数）：下の包みより先に付ける（一番内側＝GPU の掃除の印・材質の写し・待ちの描き方は今まで通り先に通る）。?k1224oi=0 で前
  installOffInstSkip(renderer);
  installProgStr(renderer);   // 12/26 K1226PS（1.14 落ち）：描き方を組む時の文字の写しを一回に（?k1226ps=0・x_psold で前）
  // 12/17 20 UTC クラウドか（重さ全戦共通・稲葉山の一コマの GL の呼びを uniform の名で割った続き）：three r160 は配列の uniform（影の行列
  //   directionalShadowMatrix[0] など）を前の値と比べずに、材質が替わるたびに送り直す（一コマ約 80 回の uniformMatrix4fv）。
  //   影の行列の名の置き場だけ前の値を覚え、同じ値なら送らない（値が変われば送る＝見た目は同じ・?k1217sm=0 で前）
  if (!/[?&]k1217sm=0(&|$)/.test(location.search)) {
    const gl0 = renderer.getContext(), gul = gl0.getUniformLocation, um4 = gl0.uniformMatrix4fv, smCache = new WeakMap(), SM = window.__k1217sm = { skip: 0 };
    gl0.getUniformLocation = function (p, name) { const l = gul.call(this, p, name); if (l && /Shadow(Matrix|Matrices)|spotLightMatrix/.test(name)) smCache.set(l, null); return l; };
    gl0.uniformMatrix4fv = function (l, tr, d) {
      if (l && smCache.has(l) && d && d.length && arguments.length === 3) {
        const c = smCache.get(l);
        if (c && c.length === d.length) { let i = 0; const n = d.length; while (i < n && c[i] === d[i]) i++; if (i === n) { SM.skip++; return; } c.set(d); }
        else smCache.set(l, Float32Array.from(d));
      }
      return um4.apply(this, arguments);
    };
  }
  // 11/17 n-map（全戦の重さの表・手取川の一コマ 550 回の描きを数えた）：中身が空（count 0）のまとめ描き（遠い草木・旗・兵の束・影の札）を
  //   毎コマ二十回ほど、シェーダと値の支度だけして何も描かずに通していた。空の束は支度ごと飛ばす（描く物・見た目は同じ。?noskip=1 で切って比べる）
  // 12/01 金ヶ崎の実機の落ち（clear32_2026-12-01・t≈679 の三の備）：ある形の属性の配列が、GPU へ送った後に大きさの違う物へ替わり、
  //   three が「Resizing buffer attributes is not supported」を毎コマ投げた（落ちる 1.7 秒前から 37 回。11/30 の桶狭間・高遠でも 30 秒余り）。
  //   投げると render の途中で抜け、three の renderStateStack・renderListStack が積まれたまま戻らず、毎コマ新しい描きの表と光の入れ物を作って
  //   記憶が膨らみ（実機で 2 秒足らずで WebContent が切れた）、画面もその形から先が描かれない。Chrome の iPhone 見なし（描く・自動遊び）でも
  //   金ヶ崎の三の備 t≈696 に同じ誤りが出た（二回に一度）。投げた形は、その場で値の配列を持つ属性を新しい属性へ載せ替えて（three が新しい
  //   buffer を作る）一度だけ描き直し、それでも投げる時はそのコマだけその物を描かない。render を途中で抜けさせない。画質は変えない
  const RBD_FIX = window.__rbdFix = { fixed: 0, skipped: 0, seen: [] };
  const rbdRepair = (g, o) => {
    let n = 0;
    const fresh = (a) => { const d = Object.getOwnPropertyDescriptor(a, 'array'); if (!d || !('value' in d) || !d.value) return null;   // GPU にだけある配列（取り出し口）はそのまま
      const na = new THREE.BufferAttribute(d.value, a.itemSize, a.normalized); na.setUsage(a.usage); na.name = a.name; if (a.keepCpu) na.keepCpu = true; if (a.gpuOnly) na.gpuOnly = true; n++; return na; };
    for (const k in g.attributes) { const a = g.attributes[k]; if (!a || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) continue; const na = fresh(a); if (na) g.attributes[k] = na; }
    if (g.index && !g.index.isInterleavedBufferAttribute) { const na = fresh(g.index); if (na) g.index = na; }
    if (RBD_FIX.seen.length < 8) { const path = []; for (let p = o; p && path.length < 5; p = p.parent) path.push((p.type || '') + ':' + (p.name || '')); RBD_FIX.seen.push(path.join('<')); console.warn('[rbdFix] 形の属性の大きさが替わった物を載せ替えた', n, path.join(' < '), Object.keys(g.attributes).join(','), o && o.isInstancedMesh ? 'IM' : o && o.isBatchedMesh ? 'BM' : '', String(g.userData?.ck || '').slice(0, 48), g._lazyRestored ? 'lazy' : ''); }
    return n;
  };
  const F58DC = /[?&]f58dc=1\b/.test(location.search), F58DC_N = window.__f58dc = { n: 0 };   // 12/19 F58：飛ばした描きの数（確かめ用）
  { const rbd = renderer.renderBufferDirect, skip = !/[?&]noskip=1/.test(location.search);
    renderer.renderBufferDirect = function (c, s, g, m, o, gr) {
      if (skip && o && o.isInstancedMesh && o.count === 0) return;
      // 12/19 F58（重さ e09 の GPU・?f58dc=1・既定は切）：何も描かない描きも、描き方の支度（setProgram・材質の値の送り）までしていた（e09 の一コマ 71 回のうち 3 回）。
      //   一つも描かない束（BatchedMesh の描く数 0）・描く範囲 0 の形・数 0 の instanced の形は、描き方を作り済みの時だけ飛ばす（描く物が無い＝画素は同じ。作るのは今まで通り最初に要る時）
      if (o && (F58DC || window.__apx?.f58dc) && (o.isBatchedMesh ? o._multiDrawCount === 0 : (g.drawRange.count === 0 || (gr && gr.count === 0) || (g.isInstancedBufferGeometry && !o.isInstancedMesh && g.instanceCount === 0) || (m.transparent && m.opacity === 0 && !m.isShaderMaterial && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && !m.depthWrite && !m.stencilWrite && !m.alphaToCoverage && (m.blending === THREE.NormalBlending || m.blending === THREE.AdditiveBlending)))) && this.properties.get(m).currentProgram) { F58DC_N.n++; return; }   // 透明度 0 で深さも書かない描き（通常・加算の混ぜ方は下の色を変えない）
      try { return rbd.call(this, c, s, g, m, o, gr); } catch (e) {
        if (!g || !/Resizing buffer attributes/.test(e && e.message)) throw e;
        if (g._rbdFixT !== game.drawn && rbdRepair(g, o)) { g._rbdFixT = game.drawn; RBD_FIX.fixed++; try { return rbd.call(this, c, s, g, m, o, gr); } catch (e2) { /* 下で飛ばす */ } }
        RBD_FIX.skipped++;
      }
    }; }
  // 遊ぶ時はシェーダの検査（getProgramInfoLog）を止める：検査は作りを待たせて戦の中の引っかかりになる（K073 プロファイル 2.5%）。bot・確かめでは残す
  renderer.debug.checkShaderErrors = /[?&](bot|debug)/.test(location.search);
  window.__tier = TIER;   // 確かめ用
  addEventListener('pagehide', () => markInBattle(false));
  try { installCrashLog(); } catch (e) { /* 数えられなくても遊ぶ */ }
} catch (e) {
  $('glfail').hidden = false;
  try { window.__bootDone && window.__bootDone(); } catch (e2) { /* noop */ }
  throw e;
}
// 描く力（WebGL）を失った時（Android の記憶不足で GPU が落ちる。10/24 Lancers Xperia：画面の物が消えて止まった）。
// 弱い端末は兵の形の CPU の写しを手放している（gpuOnly）ので、three の復帰では元に戻らない。
// 記録を守り、戦の始めの記録（snapshot）に戻して、同じ戦（城下なら城下）から頁を読み直して続ける。2 分に一度まで。
// 12/19 F44（K564 落ちない・?f44ctx=1 で入・既定は前のまま）：描く力を失った時の筋を二つ足す。
//   ① 戦の途中なら、まず今の体力まで段の記録を書く（読み直しになっても段の始まりから続く。前は読み直す直前に書いていた）。
//   ② 形と絵の CPU の写しを一つも手放していない時（手放した形 __gpuOnly.dropped と放した絵 __f10tf が 0。今の既定ではパソコンも F10 が絵を放すので、多くは読み直しの側）は、頁を読み直さずに描く力の戻り（webglcontextrestored）を十秒待ち、
//      戻れば three が全部の形と絵を送り直してその場で続ける（戦の進み・本人の位置・敵はそのまま）。戻らない・写しを手放している（iPhone）時は前の読み直し。
//   ③ 前は二分の内に二度目を失うと何もせず黒いまま止まった。十分に三度までは読み直しで続け、それを越えたら記録を書いて題へ戻す。
const F44CTX = /[?&]f44ctx=1(&|$)/.test(location.search) || (F44REBUILD && !/[?&]f44rebuild=1(&|$)/.test(location.search));   /* 12/28 ③読み直し 0 五回目：パソコンは既定で入（f10_texfree.js F44PC・?f44ctx=0 で前） */
const F44CTX_STAT = window.__f44ctx = { lost: 0, restored: 0, inPlace: 0, reload: 0, why: '' };
const f44ctxCanStay = () => {
  // 12/19 F44：その場の戻りは ?f44rebuild=1 の時だけ試す（画素の照らしで、地面・兵の絵と空の映りが戻らず暗い画になると分かった。docs/status/f44_k564_retry_mem.md）
  if (!F44REBUILD) return 'no-rebuild';
  if (F44REBUILD) {   // 12/19 F44 ?f44rebuild=1：手放した数の通算でなく、今の場に手放した形が有るかで見る（場の外で手放した物は返した形の写し）
    const sc0 = game.battle?.scene || game.scene; let n = 0;
    if (sc0) sc0.traverse((o) => { if (n) return; const g = o.geometry, A = g && g.attributes; if (A) for (const k in A) if (A[k] && A[k]._gpuRef) { n++; break; } });
    if (n) return 'dropped';
  } else if ((window.__gpuOnly?.dropped || 0) > 0) return 'dropped';
  const tf = window.__f10tf;
  if (F44REBUILD) { if (f44Unrebuildable() > 0) return 'texlost'; }   // 12/19 F44 ?f44rebuild=1：場所の分かる画像は戻った後に作り直す（f10_texfree.js f44Rebuild）
  else if (tf && (tf.n > 0 || tf.cn > 0)) return 'texfree';
  return '';   // gpuOnly の印は「手放してよい」の印で、手放した数は __gpuOnly.dropped に出る
};
canvas.addEventListener('webglcontextlost', () => {
  try {
    if (isNorender() || /[?&]bot/.test(location.search) || window.__memReloading) return;
    markCrashed();
    F44CTX_STAT.lost++;
    if (F44CTX && game.battle && game.lastStart?.fn === 'startBattle') {
      try {
        // 段の半ば（記録を書けない段）で失った時は、今ある同じ戦の記録の体力だけ今の値へ下げる（段の始まりから続けても、体力は失った時のまま）
        if (!writeCheckpoint(game.battle)) { const cp = readCheckpoint(), b = game.battle, u = b.player?.u; if (cp && u?.alive && cp.id === BATTLES[b.index]?.id || cp && u?.alive && cp.bid === BATTLES[b.index]?.id) { const h = Math.round(u.hp / (u.maxHp || 100) * 100) / 100; if (h < (cp.hp || 1)) { cp.hp = h; cp.at = Date.now(); F44CTX_STAT.cpHp = h; } } }
      } catch (e) { /* 記録が無ければ今まで通り */ }
    }
    if (F44CTX && !f44ctxCanStay()) {
      let done = false;
      const fallback = (why) => { if (done) return; done = true; F44CTX_STAT.why = why; f44ctxReload(); };
      // 戻りの知らせは頁が忙しいと遅れて届く（この箱で四秒を越えた）。十秒待ち、その時に描く力が戻っていれば戻った時と同じ道へ
      const tm = setTimeout(() => { try { if (!renderer.getContext().isContextLost()) { onBack(); return; } } catch (e) { /* noop */ } fallback('timeout'); }, 10000);
      const onBack = () => {
        clearTimeout(tm); if (done) return; F44CTX_STAT.restored++;
        k1606B = null;   // K1606：戻った絵の板は空。止めた画面の裏でも一度描き直す
        const why = f44ctxCanStay(); if (why) { fallback(why); return; }
        done = true;
        try { renderer.shadowMap.needsUpdate = true; } catch (e) { /* noop */ }
        // 12/28 ③読み直し 0（?f44rebake=0 で前）：描き先へ焼いた物（空の映り PMREM・止まった影 staticLight）は、失うと中身が消える（three が送り直すのは絵と形だけ）。
        //   その場で続ける時は焼き直す。焼かないと地面が真っ黒（八王子・PC：明るい画素 6427→2726／57600。焼き直すと 5987→5802・違う画素 28）
        const rebake = () => {
          if (/[?&]f44rebake=0(&|$)/.test(location.search)) return;
          try { const W = game.battle?.world; if (!W) return; W.updateEnv?.(); const SL = W.staticLight; if (SL) { if (SL.pending) { try { SL.pending.work.return(); } catch (e2) { /* noop */ } SL.pending = null; } SL.ready = false; } F44CTX_STAT.rebake = (F44CTX_STAT.rebake || 0) + 1;
            // 12/28 三回目：止めの画面の間（paused）は絵が変わらないので描かない作り。失った後は canvas が黒いまま残る（稲生・PC：明るさ 85→25）。戻った後に三度だけ描かせる
            for (const ms of [0, 400, 1600]) setTimeout(() => { sizeDirty = true; }, ms); } catch (e) { /* 焼き直せなければ次の焼きの時に戻る */ }
        };
        if (F44REBUILD && (window.__f10tf?.n || 0) > 0) {
          // 作り直しが済むまで描かない（印の絵を GL へ渡すと f10_texfree が頁を読み直す）。済めばその場で続け、読めない物があれば読み直す
          const r0 = renderer.render; renderer.render = function () {}; F44CTX_STAT.rebuilding = 1;
          f44Rebuild().then((ok) => { renderer.render = r0; F44CTX_STAT.rebuilding = 0; if (ok) { rebake(); F44CTX_STAT.inPlace++; F44CTX_STAT.rebuilt = (F44CTX_STAT.rebuilt || 0) + 1; } else { F44CTX_STAT.why = 'rebuild-fail'; f44ctxReload(); } },
            () => { renderer.render = r0; F44CTX_STAT.why = 'rebuild-err'; f44ctxReload(); });
        } else { rebake(); F44CTX_STAT.inPlace++; }
      };
      canvas.addEventListener('webglcontextrestored', onBack, { once: true });
      return;
    }
    if (F44CTX) F44CTX_STAT.why = f44ctxCanStay() || 'no-battle';
    f44ctxReload();
  } catch (e) { /* 読み直せなければ three の復帰に任せる */ }
});
function f44ctxReload() {
  try {
    if (F44CTX) {
      const now = Date.now(); let L = []; try { L = JSON.parse(sessionStorage.getItem('risshin-gl-lost3') || '[]').filter((t) => now - t < 10 * 60 * 1000); } catch (e) { L = []; }
      if (L.length >= 3) { F44CTX_STAT.why = 'too-many'; reloadLog('ctxlost:too-many'); try { if (game.G) save(game.G); } catch (e) { /* noop */ } setTimeout(() => location.replace(location.pathname), 80); return; }
      L.push(now); sessionStorage.setItem('risshin-gl-lost3', JSON.stringify(L)); sessionStorage.setItem('risshin-gl-why', F44CTX_STAT.why);
      F44CTX_STAT.reload++;
    } else {
    const at = +sessionStorage.getItem('risshin-gl-lost') || 0;
    if (Date.now() - at < 2 * 60 * 1000) return;   // 続けて失う時は読み直しを繰り返さない（題へは遊ぶ人が戻れる）
    sessionStorage.setItem('risshin-gl-lost', String(Date.now()));
    }
    const ls = game.lastStart;
    reloadWhy = 'ctxlost:' + (F44CTX_STAT.why || 'lost');
    if (game.battle && game.snapshot && ls && /^start(Map)?Battle$/.test(ls.fn)) { try { game.G = JSON.parse(game.snapshot); } catch (e) { /* 今の記録のまま */ } }
    // 12/05 クラウドさ（kaito 12/04 web「急に読み込みになって最初からやり直し」）：戦の途中で描く力を失った読み直しは、今まで続きの印に段の記録を持たせず、
    //   G を戦の始めに戻して頁を読み直すだけだった（記録が書けていなければ最初から）。今の体力まで書き足し、段の記録があればその段の始まりから札を出さずに続ける
    let cpAuto = null;
    if (game.battle && ls?.fn === 'startBattle') { try { writeCheckpoint(game.battle); if (crashCheckpoint(game.battle)) cpAuto = BATTLES[ls.args?.[0]]?.id || null; } catch (e) { /* 記録が無ければ今まで通り */ } }
    // 出陣の支度中は battle がまだ無い。描く力を失っても、選んだ戦の続きの印を残す。
    window.__rrWhy = 'ctx';
    if (ls && (game.battle || game.inTown || $('loading')?.hidden === false && /^start(Map)?Battle$/.test(ls.fn)) && resumeReload(game, ls.fn, ls.args, false, cpAuto)) return;
    // 12/25 F84 ?f84ctx=1（K564）：勝った後の結果の札・振り返りの地図の間（戦はもう片付けた）に失うと、記録だけ書いて題へ読み直していた。本編の記録ならホーム（hub）へ戻す
    if (F84CTX && game.G && !game.battle && !game.G.practice && !game.G.lord && Date.now() - (game._f84res || 0) < 10 * 60 * 1000 && !game.inTown) { try { save(game.G); } catch (e) { /* noop */ } if (resumeReload(game, 'hub', [])) return; }
    if (game.G && !game.battle) save(game.G);
    reloadLog(reloadWhy || 'ctxlost'); reloadWhy = '';
    setTimeout(() => location.reload(), 80);
  } catch (e) { /* 読み直せなければ three の復帰に任せる */ }
}
// iPhone：canvas に描いた絵は GPU へ送る時に ASTC へ圧縮する（astc_rt.js。?astc=1 でほかの機械でも試せる）
try { if (!/x_noastc/.test(String(window.__autoplay || ''))) installCanvasAstc(renderer, /[?&]astc=1/.test(location.search)); } catch (e) { /* 無ければそのまま */ }   // x_noastc：実機の記憶の切り分け（10/22）
// 12/01 本能寺の iPhone 実機の落ち（414秒・描き方 220→325）：three は材質ごとに、前に組んだ描き方を鍵が替わっても捨てるまで持つ（WebGLRenderer の
//   materialProperties.programs）。火の照りを足した材質は照り無しへ戻らないので、照り無しの描き方をその場で返す（同じ描き方を使う材質が残れば数を一つ減らすだけ。
//   three の releaseProgram と同じ手順）。描く物・見た目は同じ。?apx の firekeep で前の通り
setFireRelease((mat) => {
  if (window.__apx?.firekeep) return;
  const pr = renderer.properties.get(mat), P = pr && pr.programs;
  if (!P || !P.size) return;
  const all = renderer.info.programs;
  for (const p of P.values()) {
    if (--p.usedTimes > 0) continue;
    const i = all.indexOf(p); if (i >= 0) { all[i] = all[all.length - 1]; all.pop(); }
    p.destroy();
    FIRE_REL.n++;
  }
  P.clear(); pr.currentProgram = undefined;
});
const FIRE_REL = window.__fireRel = { n: 0 };
const BM0_ON = !/[?&]k1217bm0=0\b/.test(location.search);
// 一つも描く物が無い InstancedMesh（count 0）は、描く呼びかけごと省く（材質の準備だけで一回分の重さ。影の描きでも同じ）
{
  const rbd = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    if (object.isInstancedMesh && object.count === 0) return;
    // 12/17 クラウドし（重さ全戦共通・大河内 okawachi で一コマ 184 回のうち 8 回が三角 0）：中の実体が皆隠れた BatchedMesh（城の買った素材へ替えた後の kit:* の束・空の static-batch）も同じく省く。
    //   three r160 は数え（_multiDrawCount＝見える実体の数）が 0 でも材質の準備（描き方の切り替え・uniform・絵）をしてから何も描かずに戻る。数えは onBeforeRender で済んでいる。?k1217bm0=0 で前
    if (BM0_ON && object.isBatchedMesh && object._multiDrawCount === 0) return;
    geometry.userData.gpuUse = GPU_GC.clock;   // 描いた印（gpu_gc.js：iPhone は長く描かれない形を GPU から返す）
    // 火の照りを足した戦で、戦の途中に出た物は、照り無しで一度組んでから照り付きで組み直さず、初めて描く前に足す（11/17 K365 道明寺：開戦0〜2秒に三〜五組）
    //   12/05 F41：支度中（まだ game.battle に渡していない戦場）も同じ（scene.userData.fireWorld）
    if (material && scene) { const fw = scene.userData.fireWorld || (scene === game.battle?.scene ? game.battle.world : null); if (fw?.fireFill?.used) fireFillMaterial(material); }
    return rbd.call(this, camera, scene, geometry, material, object, group);
  };
  // 12/05 F41（1.11 重さ）：支度の組み（renderer.compile・compileAsync）も、描く時と同じく火の照りを足してから組む。
  //   照りを支度の時から足すようにした（world.js fireFill.used）ので、照り無しで組んだ材質が開戦後の最初の描きで照り付きに組み直されないように
  const rc = renderer.compile;
  renderer.compile = function (obj, camera, targetScene) {
    const fw = (targetScene || obj)?.userData?.fireWorld;
    if (fw?.fireFill?.used && obj?.traverse) obj.traverse((o) => { const m = o.material; if (Array.isArray(m)) { for (const x of m) fireFillMaterial(x); } else if (m) fireFillMaterial(m); });
    if (!CMP_DEDUP || !obj?.traverse) return rc.apply(this, arguments);
    // 12/12 クラウドし（K365 重さ・本能寺 30.6・136.8 秒の黒の間の組みで 33〜47ms）：three r160 の compile は同じ材質でも物ごとに描き方の鍵（getParameters）を作り直す。
    //   鍵が物から読むのは束・骨・点・形の変化・uv1〜3・接線・色の幅だけなので、材質とその印が同じ物は一つだけ渡す（出来る描き方は同じ）。光は元の場面から一度だけ数える。?k1212cmp=0 で前
    const seen = new Set(), list = [];
    obj.traverse((o) => {
      const m = o.material; if (!m) return;
      const g = o.geometry, a = g?.attributes || {}, mo = g?.morphAttributes || {}, mp = mo.position || mo.normal || mo.color;
      const sig = (o.isInstancedMesh ? (o.instanceColor ? 'I' : 'i') : '') + (o.isBatchedMesh ? 'B' : '') + (o.isSkinnedMesh ? 'S' : '') + (o.isPoints ? 'P' : '')
        + (mo.position ? 'p' : '') + (mo.normal ? 'n' : '') + (mo.color ? 'c' : '') + (mp ? mp.length : '') + (a.uv1 ? '1' : '') + (a.uv2 ? '2' : '') + (a.uv3 ? '3' : '') + (a.tangent ? 't' : '') + (a.color ? a.color.itemSize : '');
      const ms = Array.isArray(m) ? m : [m];
      let key = sig; for (const x of ms) key += '|' + x.id;
      if (!seen.has(key)) { seen.add(key); list.push(o); }
    });
    const pick = { traverse(cb) { for (const o of list) cb(o); }, traverseVisible(cb) { if (targetScene && targetScene !== obj) obj.traverseVisible(cb); } };   // 別の場面へ足す物の光は元どおり足す
    return rc.call(this, pick, camera, targetScene || obj);
  };
}
// 兵の形（units_model の merge の結果。gpuOnly の印）は、GPU へ送った後は CPU の配列を手放し、要る時だけ GPU から読み戻す。
// iPhone の WebContent は 2GB で切られ、兵 192 人の形の CPU の写し（約 250MB）が一番大きかった（10/19 実機）。
// 読み戻し（getBufferSubData）は束へ写す時・配列を書き換える時だけ起き、その後は普通の配列に戻る。
// iPhone：影の的（2048²）の深さの buffer を 24 bit → 16 bit に（8MB。影は RGBA に畳んだ深さを読むので、ここは描く順の判定にしか使わない）
if (MEM_TIGHT) {
  const gl = renderer.getContext();
  if (gl && gl.renderbufferStorage) {
    const rs = gl.renderbufferStorage.bind(gl);
    gl.renderbufferStorage = function (target, fmt, w, h) { if (fmt === gl.DEPTH_COMPONENT24 && w === h && w >= 2048) fmt = gl.DEPTH_COMPONENT16; return rs(target, fmt, w, h); };
  }
}
// 12/17 20 UTC クラウドわ（重さ全戦共通・稲葉山〔実機 Safari 10.6fps〕・さ／か 19 UTC の【未】一コマ directionalShadowMatrix 約 70〜80 回）：
//   three r160 は影の行列（配列の uniform・setValueM4Array）だけ前の値と比べず、描き方を替えるたびに全部の照る描き方へ送り直す
//   （日の影の行列はカメラが動いても段ごとにしか替わらない）。Safari は GL の一呼びが重い→同じ場所へ同じ値の 4×4 行列を送る時は飛ばす
//   （場所は描き方ごとの物なので、GPU に残っている値と同じ＝見た目は同じ・?k1217m4=0 で前）
if (!/[?&]k1217m4=0\b/.test(location.search)) {
  const gl = renderer.getContext();
  if (gl && gl.uniformMatrix4fv) {
    const um = gl.uniformMatrix4fv, last = new WeakMap(), M4 = window.__m4Skip = { sent: 0, skipped: 0 };
    gl.uniformMatrix4fv = function (loc, tr, data) {
      if (loc && arguments.length === 3 && data && data.length <= 64) {
        const p = last.get(loc);
        if (p && p.length === data.length) {
          let i = 0; const n = data.length;
          while (i < n && p[i] === data[i]) i++;
          if (i === n) { M4.skipped++; return; }
          p.set(data);
        } else last.set(loc, Float32Array.from(data));
      }
      M4.sent++;
      return um.apply(this, arguments);
    };
  }
}
{
  const gl = renderer.getContext();
  if (gl && typeof gl.getBufferSubData === 'function' && typeof gl.bindVertexArray === 'function') {
    if (MEM_TIGHT && (/[?&]k1820vp=1(&|$)/.test(location.search) || window.__apx?.vpack)) installVpack(THREE, gl);   // 12/29 K1820：向きと色を GPU の中だけ 4 バイトで持つ（この下の手放し・読み戻しからは今まで通りの小数に見える）。実機の自動の流しは x_vpack
    const bound = { buf: null, target: 0 };
    const ob = gl.bindBuffer.bind(gl);
    gl.bindBuffer = (t, b) => { bound.target = t; bound.buf = b; return ob(t, b); };
    // 11/12 天王寺岡山の重いコマ（CPU4倍で 0.8〜1.0 秒）：手放す前の gl.isBuffer は GPU の仕事が済むまで待つ問い合わせだった。消した buffer を手元で覚えて同じ判定にする
    const deadBuf = new WeakSet(), odb = gl.deleteBuffer.bind(gl);
    gl.deleteBuffer = (b) => { if (b) deadBuf.add(b); return odb(b); };
    const bufAlive = (b) => !!b && !deadBuf.has(b) && !gl.isContextLost();
    // 11/15 K314（クラウドわ）：読み戻しは GPU が前のコマの絵を描き終えた（空いた）コマに寄せる。描きかけの時に読むと、描き終わるまで
    //   一コマ丸ごと待つ（iPhone・パソコンとも）。前のコマの描きの後に印（fence）を置き、次のコマの頭で済んでいれば許す。
    //   空かない重い場面でも、四十五コマ（約1.5秒）待てば今までどおり読む（倒れた体の形・束へ写すのを止めない）
    let fence = null;
    const STAT = window.__gpuOnly = { dropped: 0, droppedMB: 0, readback: 0, readbackMB: 0, frame: 0, rb0: 0, ok: true, lastOk: 0, idleN: 0, busyN: 0,
      may: () => STAT.readback !== STAT.rb0 || STAT.ok,
      tick() {
        let idle = true;
        if (fence) { try { idle = gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED; } catch (e) { idle = true; } }
        STAT.idle = idle; if (idle) STAT.idleN++; else STAT.busyN++;
        const due = STAT.frame - STAT.lastOk;
        STAT.ok = idle ? due >= 15 : due >= 45;
        if (STAT.ok) STAT.lastOk = STAT.frame;
        STAT.flushDispose?.(false);
      },
      drawn() {
        if (typeof gl.fenceSync !== 'function') return;
        try { if (fence) gl.deleteSync(fence); fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); } catch (e) { fence = null; }
      } };
    const readBack = (attr) => {
      const g = attr._gpuRef; attr._gpuRef = null;
      if (!bufAlive(g.buf)) { WINMEM.dead++; if (!WINMEM.last) WINMEM.last = (new Error().stack || '').split('\n').slice(2, 9).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^)]*\/([\w.]+\.js)[^:]*:(\d+):\d+/, '$1:$2').slice(0, 50)).join(' < '); }   // 12/23 K564：返した後の形をもう一度使った数（0 のはず・k1223_winmem.js）
      if (window.__rbLog) { const k = (new Error().stack || '').split('\n').slice(3, 8).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^)]*\/([\w.]+\.js):(\d+):\d+/, '$1:$2').slice(0, 60)).join(' < '); window.__rbLog[k] = (window.__rbLog[k] || 0) + g.len * g.ctor.BYTES_PER_ELEMENT; }
      const a = readInto(g, new g.ctor(g.len));
      Object.defineProperty(attr, 'array', { value: a, writable: true, configurable: true, enumerable: true });
      return a;
    };
    // 手放した配列の一時の写し（attr の CPU の写しにはしない・static_batch.js が束から形の取り分を写し戻す時。消えた buffer は null）
    STAT.readCopy = (attr) => { const g = attr._gpuRef; return g && bufAlive(g.buf) ? readInto(g, new g.ctor(g.len)) : null; };
    // GPU の buffer を配列 a へ読む（a を返す。attr の CPU の写しにはしない）
    const readInto = (g, a) => {
      try {
        const prevVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
        if (g.target === gl.ELEMENT_ARRAY_BUFFER) gl.bindVertexArray(null);
        const prev = bound.buf, prevT = bound.target;
        ob(g.target, g.buf);
        gl.getBufferSubData(g.target, 0, a);
        ob(g.target, null);
        if (g.target === gl.ELEMENT_ARRAY_BUFFER) gl.bindVertexArray(prevVao);
        // 11/17 本人の体が消えて槍だけ（伊賀・鳥取・岐阜ほか携帯の軽い道 tight=1 の全戦）：番号の buffer は VAO の持ち物。
        //   前に覚えた番号の buffer（別の形の物）を戻した VAO へ結び直すと、今の VAO（本人の胴丸など）が別の形の番号で描かれ、
        //   数が合わずに描かれなくなっていた（描く数は出るのに絵が出ない。新しい描き方＝新しい VAO にすると出た）。番号は結び直さない
        if (prev && prevT === g.target && !(g.target === gl.ELEMENT_ARRAY_BUFFER && prevVao)) ob(prevT, prev);
        STAT.readback++; STAT.readbackMB += a.byteLength / 1048576;
      } catch (e) { /* 読み戻せない時は空の配列（描く分は GPU に残っている） */ }
      return a;
    };
    // 10/30 実機の落ち（iPhone 小谷・設楽原、iPad 大河内）：動かない形の CPU の写しが一戦 210〜290MB あった。弱い端末だけでなく iPhone・iPad でも手放す
    const DROP_ALL = MEM_TIGHT || (typeof navigator !== 'undefined' && (/iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) || /[?&]gpudrop=1/.test(location.search);
    const dropOn = () => TIER.weak || DROP_ALL;
    if (dropOn()) {
      // 返す形は先に読み戻す（共有の形は次の戦でまた送る。消えた GL の buffer からは読めない）
      const GP = THREE.BufferGeometry.prototype, gd = GP.dispose;
      // 11/23 クラウドか（K626）：二度と使わない形（userData.noRestore：戦を出る時に返す馬の毛色の形・人の骨の写し・束の入れ物）は読み戻さない。
      //   桶狭間で戦を出る時に約17MB を GPU から読み戻し、GPU 待ちと一時の記憶の山になっていた
      // 12/04 F20（d07 が重い・続き）：返す前の読み戻しは GPU がそこまでの絵を描き終えるまで戦を止めて待つ（三方ヶ原 113秒で 14〜25回＝残りで一番多い。人の体を返す時は一度に 6〜17回）。
      //   読み戻しの要る形は、GPU が空いたコマ（STAT.may）まで返すのを待たせ、空いたコマの頭で六つずつ返す（一秒半たてば空かなくても返す）。待つ間 GPU の分が残るだけで、
      //   返した後の中身（CPU の配列）は前と同じ。戦を出る時の大きな片付けは四十八個を超えた分を今までどおりその場で返す。?apx の nodeferdisp で前の通り
      const defQ = []; let flushing = false;
      const needsRestore = (g) => { for (const k in g.attributes) { const a = g.attributes[k]; if (a && a._gpuRef && !a.gpuOnly && !a._f02ref && a._borrowN === undefined) return true; } return !!(g.index && g.index._gpuRef && !g.index.gpuOnly); };
      STAT.deferred = 0;
      STAT.flushDispose = (all) => {
        if (!defQ.length || flushing) return;
        const age = STAT.frame - defQ[0]._dispDefer;
        if (!all && !STAT.ok && !(STAT.idle && age >= 20) && age < 90) return;
        flushing = true;
        try { for (let n = 0; defQ.length && (all || n < 6); n++) { const g = defQ.shift(); g._dispDefer = 0; try { g.dispose(); } catch (e) { /* 返し損ねても続ける */ } } } finally { flushing = false; }
      };
      // 12/11 改修01（docs/specs/perf_audit_1211.md 5 章）：戦の中で返す（dispose）形のうち、CPU の写しを手放した物は、読み戻して返すのをやめ、
      //   GPU に置いたまま控えて戦を出る時（gpu_gc.js gpuGcRelease → flushHeld）に返す。控えた形がまた使われれば送り直しも要らない。
      //   控えは 48MB まで（越えた分は今までどおり）。?apx の disprb で前の通り
      const held = []; let heldBytes = 0, heldFlushing = false;
      const gpuBytes = (g) => { let n = 0; for (const k in g.attributes) { const e = g.attributes[k]?._gpuRef; if (e) n += e.len * e.ctor.BYTES_PER_ELEMENT; } const e = g.index?._gpuRef; if (e) n += e.len * e.ctor.BYTES_PER_ELEMENT; return n; };
      STAT.held = 0; STAT.heldMB = 0;
      STAT.flushHeld = () => { if (!held.length) return; heldFlushing = true; winSliceHeld(held.length, heldBytes / 1048576); const L = held.splice(0); heldBytes = 0; STAT.heldMB = 0; try { for (const g of L) { g._held = 0; try { g.dispose(); } catch (e) { /* 返し損ねても続ける */ } } } finally { heldFlushing = false; } };
      const inBattle = () => { const b = window.__game?.battle; return !!(b && !b.ended && (b.t > 0 || !window.__apx?.dispt0)); };   // 12/11 t44：開戦の前（支度・語りの間）に待たせて戦の中で返す形も控える（?apx の dispt0 で前の通り）
      GP.dispose = function () {
        if (this.userData && this.userData.noRestore) return gd.call(this);
        if (this._held && !heldFlushing) return;
        if (winSliceTake(this)) return;   // 12/25：片付けの間の形は数え（?k1225ws=1 なら積んで後で数コマに分けて返す）   // 控えてある形（二度目の dispose）
        if (!heldFlushing && (!flushing || !window.__apx?.dispflushrb) && !window.__apx?.disprb && inBattle() && needsRestore(this)) { const n = gpuBytes(this); if (heldBytes + n <= 50331648) { this._held = 1; held.push(this); heldBytes += n; STAT.held++; STAT.heldMB = +(heldBytes / 1048576).toFixed(2); return; } }
        if (this._dispDefer && !flushing) return;   // 待たせてある形（二度目の dispose）
        if (!flushing && defQ.length < 48 && STAT.frame > 0 && !STAT.may() && !window.__apx?.nodeferdisp && !window.__k1223NoRb && needsRestore(this)) { this._dispDefer = STAT.frame; defQ.push(this); STAT.deferred++; return; }
        // 12/05 F02：GPU の中で写した形は、入れ物の場所がまだその形の物なら読み戻さず預けへ戻す（units.js の __soloRevert）
        for (const k in this.attributes) { const a = this.attributes[k]; if (a && a._gpuRef && !a.gpuOnly && a._borrowN === undefined && !(a._f02ref && window.__soloRevert?.(a))) { if (window.__k1223NoRb) { WINMEM.skipRb++; WINMEM.skipRbMB += a._gpuRef.len * a._gpuRef.ctor.BYTES_PER_ELEMENT / 1048576; } else void a.array; } }   // 12/23 K564：戦の片付けの間は読み戻さない（k1223_winmem.js）   // 倒れた体が借りた属性（army_ground.js の _borrowN）は buffer を残すので読み戻さない
        if (this.index && this.index._gpuRef && !this.index.gpuOnly) { if (window.__k1223NoRb) { WINMEM.skipRb++; WINMEM.skipRbMB += this.index._gpuRef.len * this.index._gpuRef.ctor.BYTES_PER_ELEMENT / 1048576; } else void this.index.array; }
        return gd.call(this);
      };
    }
    const P = THREE.BufferAttribute.prototype;
    // 記憶の少ない端末（device_tier.js）：兵の形だけでなく、一度だけ送る動かない形（地面・建物・木・束など 64KB 以上）も手放す。
    //   CPU の写しが 120〜160MB あった（10/23 計り：森部・稲葉山）。二度目に送る物（描き換える形）・兵の重ね（Instanced）は手放さない
    // 12/12 F21（K727・?f21geofree=1・既定は切）：手放しの下限 64KB を 16KB へ（稲葉山で 16〜64KB の動かない形が 6.8MB・高遠 5.6MB・関ヶ原 2.8MB CPU に残っていた）
    const F21GEOFREE = /[?&]f21geofree=1(&|$)/.test(location.search), DROP_MIN = F21GEOFREE ? 16384 : 65536;
    const weakDrop = (a, arr) => dropOn() && arr.byteLength >= DROP_MIN && a.usage === THREE.StaticDrawUsage && !a.isInstancedBufferAttribute && !a.isInterleavedBufferAttribute && (a._upN = (a._upN || 0) + 1) === 1;
    // 送ってすぐには手放さず、四秒待ってから手放す（10/27 tarapon「乱戦でカクつく」）。
    //   送った直後に束へ写す（units.js の soloDraw）・倒れた体を作る（army_ground.js）と、手放した配列を GPU から読み戻していた。
    //   読み戻しは GPU の仕事が済むまで待つので、乱戦の十二秒に二百回・一コマ数十 ms の固まりになっていた。待つ間に写せば読み戻さない
    //   待たせる配列は 24MB まで（iPhone の記憶。開戦の一斉の作りでは古い物から今までどおりすぐ手放す）
    const GRACE = 4000, PEND_MAX = 24 * 1048576, pend = new Map();
    let pendBytes = 0;
    // 位置の配列 → それを持つ形（囲みを先に作るため。弱い参照なので形を生かし続けない）
    const posOwner = new WeakMap(), GPs = THREE.BufferGeometry.prototype, setAttr = GPs.setAttribute;
    // 12/05 F20（全64戦の続き）：手放した位置の配列ごとの囲み（手放す前に作った物）。後から同じ配列を付けた形が囲みを求める時はこれを写す
    //   （岩崎：遠見 far_sight の兵の重ねの箱・骨の人の箱で一戦に二回 GPU から読み戻していた）。形の変わる物（morph）は前の通り求める
    const attrBounds = new WeakMap();
    for (const [fn, gk, k] of [['computeBoundingBox', 'boundingBox', 'b'], ['computeBoundingSphere', 'boundingSphere', 's']]) {
      const f0 = GPs[fn];
      GPs[fn] = function () { const p = this.attributes.position, ab = p?._gpuRef && !this.morphAttributes?.position && !window.__apx?.nopbox && attrBounds.get(p); if (ab) { if (this[gk] === null) this[gk] = ab[k].clone(); else this[gk].copy(ab[k]); return; } return f0.call(this); };
    }
    //   同じ位置の配列を使い回す形（色の表の組・共有の兵の形）もあるので、持ち主は四つまで覚える
    //   もう手放した位置の配列を新しい形に付ける時（遠くの兵の束を大きくし直す crowd_vat の growBatch など）は、同じ配列を持つ形の囲みを写す
    //   （新しい形には囲みが無く、描く順を決める囲みの球で GPU から読み戻していた。設楽原・高遠で一戦に一回 98KB）
    GPs.setAttribute = function (name, attr) {
      if (name === 'position' && attr && typeof attr === 'object') {
        let l = posOwner.get(attr); if (!l) posOwner.set(attr, l = []);
        if (attr._gpuRef && !window.__apx?.nopbox && (!this.boundingSphere || !this.boundingBox)) for (const r of l) { const o = r.deref(); if (o && o !== this && o.attributes.position === attr && o.boundingSphere && o.boundingBox) { if (!this.boundingBox) this.boundingBox = o.boundingBox.clone(); if (!this.boundingSphere) this.boundingSphere = o.boundingSphere.clone(); break; } }
        if (l.length < 4) l.push(new WeakRef(this)); else for (let i = 0; i < l.length; i++) if (!l[i].deref() || l[i].deref().attributes.position !== attr) { l[i] = new WeakRef(this); break; }
      }
      return setAttr.call(this, name, attr);
    };
    // 骨の入った形（SkinnedMesh）の囲みは、three が全部の頂点を骨で動かして求める（一度だけ求めて残す）。位置の配列を手放した後に求めると
    //   GPU から読み戻して描き終わりを待っていた（設楽原：馬上の本人の柵越しの長さ player_melee の馬の首の箱で一回 222KB）。手放した後は形の囲み（作りの姿勢）を使う。?apx の nopbox で前の通り
    if (THREE.SkinnedMesh) for (const [fn, gk] of [['computeBoundingBox', 'boundingBox'], ['computeBoundingSphere', 'boundingSphere']]) {
      const SP = THREE.SkinnedMesh.prototype, f0 = SP[fn];
      SP[fn] = function () { const g = this.geometry, A = g?.attributes, gone = A && (A.position?._gpuRef || A.skinIndex?._gpuRef || A.skinWeight?._gpuRef); if (gone && !g[gk] && !window.__apx?.nopbox && (!A.position._gpuRef || attrBounds.has(A.position))) g[fn](); if (gone && g[gk] && !window.__apx?.nopbox) { if (this[gk] === null) this[gk] = g[gk].clone(); else this[gk].copy(g[gk]); return; }
        // 12/24 fps-c：球は同じ式・同じ順の速い手で（skin_sphere_fast.js・答えは同じ数・?skinbs=0 で前）
        if (fn === 'computeBoundingSphere' && fastSkinSphere(this, f0)) return;
        return f0.call(this); };
    }
    const drop = (a, e) => {
      // 束（units.js の soloDraw）へ移して配列を手放した物（_poolRef）は、ここで array に触ると束から写し戻し、束の配列を GPU から読み戻していた（金ヶ崎 586KB。11/18 K365）。もう CPU の写しは無いので何もしない
      // 束に写して配列を手放した元の形（static_batch.js の _sbLean）も、ここで array に触ると束から写し戻すので触らない
      if (a._poolRef || a._gpuRef || a._sbLean || a.keepCpu) return;   // keepCpu：送った後に「手放さない」印が付いた物（馬具の形・12/04 F20）
      const arr = a.array;
      // 待つ間に捨てた（dispose）・送り直した物は手放さない（消えた buffer からは読み戻せない）
      if (a._gpuRef || !arr || arr.length !== e.len || arr.constructor !== e.ctor || !bufAlive(e.buf)) return;
      // 12/04 F20（d07 の続き）：位置の配列を手放す前に、その形の囲み（箱と球）を作っておく。手放した後に兵の重ね（InstancedMesh）の
      //   囲みの球などで求めると、描く途中で GPU から読み戻して描き終わりを待っていた（三方ヶ原 113秒で一回 98KB）。?apx の nopbox で前の通り
      if (!window.__apx?.nopbox && !a._f02fill) for (const r of posOwner.get(a) || []) { const pg = r.deref(); if (pg && pg.attributes.position === a) try { if (!pg.boundingBox) pg.computeBoundingBox(); if (!pg.boundingSphere) pg.computeBoundingSphere(); if (!attrBounds.has(a) && !pg.morphAttributes?.position && pg.boundingBox && pg.boundingSphere) attrBounds.set(a, { b: pg.boundingBox.clone(), s: pg.boundingSphere.clone() }); } catch (err) { /* 囲みが作れない形は今までどおり */ } }
      a._gpuRef = e;
      STAT.dropped++; STAT.droppedMB += arr.byteLength / 1048576;
      Object.defineProperty(a, 'array', {
        configurable: true, enumerable: true,
        get() { return readBack(this); },
        set(v) { this._gpuRef = null; Object.defineProperty(this, 'array', { value: v, writable: true, configurable: true, enumerable: true }); },
      });
      if (!a._f11viewed) f11Free(arr, 'drop');   // 12/19 F11（?f11free=1）：GPU から読み戻す道に替えた古い配列の置き場を、片付けを待たずに返す（元の形が取り分を指す束の位置＝_f11viewed は返さない）
    };
    // 四秒分を一度に解放せず、一コマ八配列・半ミリ秒までに分ける。
    // 待機中も描画の輪で進め、24MB の上限を超す時の即時解放は保つ。
    STAT.sweep = () => {
      if (!pend.size) return;
      const now = performance.now();
      let n = 0;
      for (const [a, e] of pend) {
        if (now - e.at < GRACE) break;
        pend.delete(a); pendBytes -= e.bytes; drop(a, e);
        if (++n >= 8 || performance.now() - now >= 0.5) break;
      }
    };
    // 束ねた形（BatchedMesh）の番号は、three が描くたびに番号の型を見るため array に触る（onBeforeRender）。手放すと見えるものが
    //   変わるたびに番号を丸ごと GPU から読み戻していた（11/18 K365 箕作）。番号は手放さない。
    //   描いた後にも形を書き足す入れ物（兵の部品の束など）は、書き足すたびに入れ物を丸ごと読み戻していたので、描いた後に書き足しが
    //   来た入れ物だけ全部の配列を手放さない（組んだきりの入れ物は今までどおり手放す。天王寺：全部残すと +35MB だった）
    const BM = THREE.BatchedMesh?.prototype, bmInit = BM?._initializeGeometry, bmDraw = BM?.onBeforeRender;
    if (bmInit && bmDraw) {
      BM._initializeGeometry = function (...a) { const r = bmInit.apply(this, a); if (this.geometry?.index) this.geometry.index.keepCpu = true;
        // 12/16 kaito 姉川の写真（馬の房と障泥が虹色・騎馬の武将が黒い破片）：CPU に残す束（馬具の束 tackKeep）は、初めの一つを入れる前に印を付ける。
        //   印が初めの一つの後だと、GPU だけの形から写す時（F02 の _f02pend）にその取り分の CPU の配列が仮の中身（使い回しの一時の配列＝前の形の法線・位置）のまま残り、
        //   二つ目を入れた時に配列ごと送り直されて、初めの馬具の色が法線の色（虹）・形が破片になっていた。印があれば仮の中身を使わず、元の形を読んで写す
        if (this.userData?.keepAllCpu && this.geometry) for (const k in this.geometry.attributes) this.geometry.attributes[k].keepCpu = true;
        return r; };
      // 捨てた束（BatchedMesh.dispose）の入れ物は使い直さないので、捨てる時に GPU から読み戻さない（K626 桶狭間 24MB）
      { const bmDisp = BM.dispose; if (bmDisp) BM.dispose = function (...a) { if (this.geometry && !window.__apx?.bmkeep) this.geometry.userData.noRestore = true; return bmDisp.apply(this, a); }; }
      // 12/05 F21：当たり用に 16bit へ写して元の番号を手放した城の束（player.js camIdxLean）は、描き前に番号の型だけ読むので、その間は空の同じ型を見せる（組み直さない）
      // 12/28 立身 4・5番（1.14 有岡・本能寺 signal 9・?r45lean=1 の時だけ）：当たり用の 16bit への写し（camIdxLean）は、カメラの見回し（player_view の十秒ごと）を待って
      //   開戦 10 秒に本能寺の寺の束の 32bit の番号 約 5MB を残していた。初めて描いた（送り終えた）次の間に一度だけ写す（写す決まり・照らしは camIdxLean のまま）
      const R45LEAN = !/[?&]r45lean=0(&|$)/.test(location.search); // 12/28 21時 UTC：既定を入へ（関所で決める・?r45lean=0 で前）
      BM.onBeforeRender = function (...a) { if (R45LEAN && !this._k365drawn && this.userData?.camBlock) { const me = this; setTimeout(() => { try { globalThis.__camIdxLean?.(me); } catch (e) { /* 写せない束は見回しに任せる */ } }, 0); }
        this._k365drawn = true; const lean = this.geometry?.index?._f21lean; if (!lean) return bmDraw.apply(this, a); globalThis.__f21bmDraw = true; try { return bmDraw.apply(this, a); } finally { globalThis.__f21bmDraw = false; } };
      // 11/23 K626（iPhone の桶狭間・墨俣の落ち）：描いた後の書き足しで、手放した入れ物の配列を丸ごと GPU から読み戻し、そのまま CPU に残していた
      //   （桶狭間120秒で約80MB。iOS は GPU と CPU の両方を WebContent に数える）。手放した入れ物へは、使い回しの下書きの配列に写させてから
      //   書いた場所（その形の取り分）だけを GPU へ直に送る。丸ごと送り直さず、CPU の写しも作らない。写す元の形が手放してある時も一時の配列へ読むだけ。
      //   まだ手放していない入れ物は今までどおり（描いた後に書き足しが来たら手放さない）。__apx.bmkeep で前の通り
      const dropNow = (bm) => { const g = bm.geometry; let n = 0; for (const k in g.attributes) { const at = g.attributes[k], e = pend.get(at); if (!e || at.keepCpu || at.isInterleavedBufferAttribute) continue; pend.delete(at); pendBytes -= e.bytes; drop(at, e); if (at._gpuRef) n++; } if (n) STAT.bmDropNow = (STAT.bmDropNow || 0) + n; return n > 0; };
      const keepAll = (bm) => { if (!bm._k365drawn || bm._k365kept) return; bm._k365kept = true; const g = bm.geometry; for (const k in g.attributes) if (!g.attributes[k]._gpuRef) g.attributes[k].keepCpu = true; };
      let scratch = null, wBm = null, wId = -1;
      const scratchOf = (ctor, len) => { const by = len * ctor.BYTES_PER_ELEMENT; if (!scratch || scratch.byteLength < by) scratch = new ArrayBuffer(Math.max(by, Math.ceil((scratch ? scratch.byteLength : 0) * 1.5))); return new ctor(scratch, 0, len); };
      const sendRange = (at, e) => {
        const R = wBm._reservedRanges, r = wId >= 0 ? R[wId] : R[R.length - 1];
        if (!r) return;
        const n = at.itemSize, start = r.vertexStart * n, len = Math.min(r.vertexCount * n, e.len - start);
        if (len <= 0) return;
        const prev = bound.buf, prevT = bound.target;
        try { ob(e.target, e.buf); gl.bufferSubData(e.target, start * e.ctor.BYTES_PER_ELEMENT, at.array, start, len);
          // 12/05 F02：写す元が GPU だけの形（入れ物の取り分・手放した形）なら、元の中身を GPU の中で写して上書きする（下書きの中身は元を読まずに作った仮の物）
          const gs = gpuSrc.get(at); if (window.__f02dbg) { (wBm._f02w || (wBm._f02w = {}))[r.vertexStart] = (gs ? 'S' : 'C') + (wId >= 0 ? 'r' : 'a'); } if (gs) { gpuSrc.delete(at); ob(gl.COPY_READ_BUFFER, gs.buf); gl.copyBufferSubData(gl.COPY_READ_BUFFER, e.target, gs.off, start * e.ctor.BYTES_PER_ELEMENT, Math.min(gs.bytes, len * e.ctor.BYTES_PER_ELEMENT)); ob(gl.COPY_READ_BUFFER, null);
            STAT.gpuCopy = (STAT.gpuCopy || 0) + 1; STAT.gpuCopyMB = (STAT.gpuCopyMB || 0) + gs.bytes / 1048576; STAT.gpuCopyW = (STAT.gpuCopyW || 0) + 1; if (window.__solo) { window.__solo.gpuCopy = STAT.gpuCopy; window.__solo.gpuCopyMB = STAT.gpuCopyMB; } }
          ob(e.target, null); } catch (err) { /* 送れない時は前の絵のまま */ }
        if (window.__apx?.bmcheck) { const t = new e.ctor(len); try { ob(e.target, e.buf); gl.getBufferSubData(e.target, start * e.ctor.BYTES_PER_ELEMENT, t); ob(e.target, null); } catch (err) {} let bad = 0; for (let i = 0; i < len; i++) if (t[i] !== at.array[start + i] && !(t[i] !== t[i] && at.array[start + i] !== at.array[start + i])) bad++; STAT.bmChk = (STAT.bmChk || 0) + 1; STAT.bmBad = (STAT.bmBad || 0) + (bad ? 1 : 0); }   // 確かめ用：送った所を読み直して比べる
        if (prev && prevT === e.target) ob(prevT, prev);
        STAT.gpuWriteMB = (STAT.gpuWriteMB || 0) + len * e.ctor.BYTES_PER_ELEMENT / 1048576;
      };
      const srcScratch = [], gpuSrc = new Map();   // F02：GPU の中で写す元（写す先の属性 → 元の buffer と取り分）
      const srcScratchOf = (j, ctor, len) => { const by = len * ctor.BYTES_PER_ELEMENT; let b = srcScratch[j]; if (!b || b.byteLength < by) b = srcScratch[j] = new ArrayBuffer(Math.max(by, Math.ceil((b ? b.byteLength : 0) * 1.5))); return new ctor(b, 0, len); };
      const gpuWrite = (bm, f, a, add) => {
        if (wBm) { if (!add) wId = a[0]; return f.apply(bm, a); }
        const g = bm.geometry, src = add ? a[0] : a[1], undo = [];
        let dst = false;
        for (const k in g.attributes) { const at = g.attributes[k], e = at._gpuRef; if (!e || at.isInterleavedBufferAttribute || !bufAlive(e.buf)) continue; dst = true;
          undo.push([at, Object.getOwnPropertyDescriptor(at, 'array'), true]);
          Object.defineProperty(at, 'array', { value: scratchOf(e.ctor, e.len), writable: true, configurable: true, enumerable: true });
          Object.defineProperty(at, 'needsUpdate', { configurable: true, set(v) { if (v === true) sendRange(at, e); } }); }
        // 12/01 K564：描いてから四秒待つ間（まだ手放す前）に書き足しが来た入れ物は、全部の配列を CPU に残し続けていた（本能寺120秒で兵の束の写し 22MB）。
        //   待っている配列（pend）をここで手放し、手放した入れ物と同じ道（下書きに写して取り分だけ GPU へ送る）で書く。__apx.bmkeepold で前の通り
        if (!dst && !window.__apx?.bmkeepold && dropNow(bm)) return gpuWrite(bm, f, a, add);
        // 12/05 F02（続き）：まだ一度も GPU へ送っていない新しい入れ物（CPU の配列）へ、GPU だけの形（入れ物の取り分・手放した形）を写す時は、読み戻さずに仮の中身で書き、
        //   その入れ物を初めて送った直後（onUploadCallback）に GPU の中で正しい中身を写す（_f02pend）。送った後に書き足しの来た入れ物は今まで通り（取り分を読む）
        if (!dst && src && (STAT.f02copy || STAT.bmGpuCp) && !window.__apx?.f02nopend) {
          const und = [], pd = []; let sj2 = 0;
          for (const k of Object.keys(g.attributes)) {
            const at = src.attributes[k], dt = g.attributes[k]; if (!at || !dt || dt._up || dt._gpuRef || dt.keepCpu || at.isInterleavedBufferAttribute || at.isInstancedBufferAttribute || dt.isInterleavedBufferAttribute) continue;
            const dc = dt.array && dt.array.constructor; if (!dc) continue;
            let gs = null; const ref = at._poolRef, sg = ref && ref.src && ref.src._gpuRef;
            if (at._gpuRef && at._gpuRef.target === gl.ARRAY_BUFFER && at._gpuRef.ctor === dc && bufAlive(at._gpuRef.buf)) gs = { buf: at._gpuRef.buf, off: 0, bytes: at._gpuRef.len * dc.BYTES_PER_ELEMENT, len: at._gpuRef.len };
            else if (sg && !ref.q && !ref.sub && sg.target === gl.ARRAY_BUFFER && sg.ctor === ref.ctor && ref.ctor === dc && bufAlive(sg.buf)) gs = { buf: sg.buf, off: ref.start * dc.BYTES_PER_ELEMENT, bytes: ref.len * dc.BYTES_PER_ELEMENT, len: ref.len };
            if (!gs) continue;
            und.push([at, Object.getOwnPropertyDescriptor(at, 'array')]);
            Object.defineProperty(at, 'array', { value: srcScratchOf(sj2++, dc, gs.len), writable: true, configurable: true, enumerable: true });
            pd.push([dt, gs]);
          }
          if (pd.length) {
            let ret; try { ret = f.apply(bm, a); } finally { for (const [at, d] of und) if (d) Object.defineProperty(at, 'array', d); }
            const R = bm._reservedRanges, r = add ? R[R.length - 1] : R[a[0]];
            if (r && window.__f02dbg) (bm._f02w || (bm._f02w = {}))[r.vertexStart] = 'P';
            if (r) for (const [dt, gs] of pd) { const B = dt.array.BYTES_PER_ELEMENT; (dt._f02pend || (dt._f02pend = [])).push({ buf: gs.buf, off: gs.off, dst: r.vertexStart * dt.itemSize * B, bytes: Math.min(gs.bytes, r.vertexCount * dt.itemSize * B) }); STAT.f02pend = (STAT.f02pend || 0) + 1; }
            return ret;
          }
        }
        if (window.__f02dbg && src) { for (const k in src.attributes) { const d = Object.getOwnPropertyDescriptor(src.attributes[k], 'array'); if (d && d.value && d.value._f02ph) STAT.f02phW = (STAT.f02phW || 0) + 1; } }
        if (!dst) { keepAll(bm); if (window.__f02dbg) { const ret = f.apply(bm, a), R = bm._reservedRanges, r = add ? R[R.length - 1] : R[a[0]]; if (r) (bm._f02w || (bm._f02w = {}))[r.vertexStart] = 'K'; return ret; } return f.apply(bm, a); }
        // 11/25 K643 Sanae：読む元の一時の配列も使い回す（桶狭間で描く2分に 91MB を作っては捨てていた。WebKit は捨てた大きな配列の頁をすぐ返さない）
        let sj = 0;
        // 12/05 F02：写す元の属性が GPU だけ（手放した形・GPU だけの入れ物の取り分）で、写す先も GPU だけ・同じ型なら、CPU へ読み戻さず GPU の中で写す（sendRange が上書き）。?f02gpucopy=0 で前の通り
        if (src && (STAT.f02copy || STAT.bmGpuCp)) for (const k of Object.keys(g.attributes)) {
          const at = src.attributes[k], dt = g.attributes[k], de = dt && dt._gpuRef; if (!at || !de || at.isInterleavedBufferAttribute || at.isInstancedBufferAttribute || !bufAlive(de.buf)) continue;
          let gs = null; const ref = at._poolRef, sg = ref && ref.src && ref.src._gpuRef;
          if (at._gpuRef && at._gpuRef.target === gl.ARRAY_BUFFER && at._gpuRef.ctor === de.ctor && bufAlive(at._gpuRef.buf)) gs = { buf: at._gpuRef.buf, off: 0, bytes: at._gpuRef.len * de.ctor.BYTES_PER_ELEMENT, len: at._gpuRef.len };
          else if (sg && !ref.q && !ref.sub && sg.target === gl.ARRAY_BUFFER && sg.ctor === ref.ctor && ref.ctor === de.ctor && bufAlive(sg.buf)) gs = { buf: sg.buf, off: ref.start * ref.ctor.BYTES_PER_ELEMENT, bytes: ref.len * ref.ctor.BYTES_PER_ELEMENT, len: ref.len };
          if (!gs) continue;
          undo.push([at, Object.getOwnPropertyDescriptor(at, 'array'), false]);
          Object.defineProperty(at, 'array', { value: srcScratchOf(sj++, de.ctor, gs.len), writable: true, configurable: true, enumerable: true });
          gpuSrc.set(dt, gs);
        }
        if (src) for (const at of [...Object.keys(g.attributes).map((k) => src.attributes[k]), src.index]) { const e = at && at._gpuRef; if (!e || at.isInterleavedBufferAttribute || !bufAlive(e.buf) || Object.prototype.hasOwnProperty.call(at, 'array') && !Object.getOwnPropertyDescriptor(at, 'array').get) continue;
          undo.push([at, Object.getOwnPropertyDescriptor(at, 'array'), false]);
          const t = readInto(e, srcScratchOf(sj++, e.ctor, e.len)); STAT.tempRbMB = (STAT.tempRbMB || 0) + t.byteLength / 1048576;
          Object.defineProperty(at, 'array', { value: t, writable: true, configurable: true, enumerable: true }); }
        wBm = bm; wId = add ? -1 : a[0];
        try { return f.apply(bm, a); } finally {
          wBm = null; wId = -1; gpuSrc.clear();
          for (const [at, d, isDst] of undo) { if (d) Object.defineProperty(at, 'array', d); if (isDst) delete at.needsUpdate; }
        }
      };
      for (const name of ['addGeometry', 'setGeometryAt']) { const f = BM[name]; if (f) BM[name] = function (...a) { if (window.__apx?.bmkeep) { keepAll(this); return f.apply(this, a); } return gpuWrite(this, f, a, name === 'addGeometry'); }; }
      // 12/11 改修01：束の中の一つずつの囲み（three の _bounds）は、描く時に初めて束の位置の配列から求めるので、手放した束では GPU から読み戻していた
      //   （関ヶ原 iPhone 120秒で 532KB・天王寺 421KB）。入れた時に、元の形の囲み（無ければ CPU の配列がある時だけ求める）を写して済ませる。囲みの求め方は three と同じ（箱の中心から一番遠い頂点）。?apx の bmbnd0 で前の通り
      for (const name of ['addGeometry', 'setGeometryAt']) { const f = BM[name]; if (f) BM[name] = function (...a) {
        const r = f.apply(this, a), id = name === 'addGeometry' ? r : a[0], src = name === 'addGeometry' ? a[0] : a[1], b = this._bounds && this._bounds[id];
        if (b && src && !window.__apx?.bmbnd0 && !src.morphAttributes?.position?.length) { const p = src.attributes?.position, ix = src.index;
          if ((!src.boundingBox || !src.boundingSphere) && p && !p._gpuRef && !p._poolRef && !p._sbLean && !p.isInterleavedBufferAttribute && !(ix && (ix._gpuRef || ix._poolRef))) { try { if (!src.boundingBox) src.computeBoundingBox(); if (!src.boundingSphere) src.computeBoundingSphere(); } catch (e) { /* 描く時に求める */ } }
          if (src.boundingBox && src.boundingSphere && !src.boundingBox.isEmpty()) { b.box.copy(src.boundingBox); b.boxInitialized = true; b.sphere.copy(src.boundingSphere); b.sphereInitialized = true; STAT.bmBnd = (STAT.bmBnd || 0) + 1; } }
        return r; }; }
      // 12/12 F19（?f19bmcp=1・既定は切・司令塔：束への書き込みの重さ）：一人描きの束（units.js soloReuse・soloDraw）へ形を写す時、色の配列（color・col2）が
      //   8 bit（正規化）で束の側が float だと、three の copyAttributeData は一つずつ getComponent（/255）→ setComponent で写す遅い道になっていた
      //   （d15 60〜80 秒の描く画面で 600 コマに 564 回）。同じ割り算（x/255・x/65535）で float の一時の配列に直してから渡し、three の速い道（array.set）で写す。
      //   一つずつの値は三通りとも float32(x/255) で同じ＝画素は同じ。GPU だけの形（配列が手放してある物）は触らない（前の通り）
      const F19BM = typeof location !== 'undefined' && /[?&]f19bmcp=1(&|$)/.test(location.search), f19Scr = {};
      const f19Plain = (at) => { if (!at || at._gpuRef || at._poolRef || at._sbLean || at.isInterleavedBufferAttribute) return false; const d = Object.getOwnPropertyDescriptor(at, 'array'); return !!(d && !d.get && d.value); };
      for (const name of ['addGeometry', 'setGeometryAt']) { const f = BM[name]; if (f) BM[name] = function (...a) {
        const src = name === 'addGeometry' ? a[0] : a[1];
        if (!(F19BM || window.__apx?.f19bmcp) || !src || !src.attributes) return f.apply(this, a);
        const g = this.geometry, undo = [];
        for (const k in g.attributes) {
          const s = src.attributes[k], d = g.attributes[k]; if (!s || !d || !s.normalized || d.normalized || s.itemSize !== d.itemSize || !f19Plain(s)) continue;
          const sa = s.array, k1 = sa instanceof Uint8Array ? 255 : sa instanceof Uint16Array ? 65535 : 0; if (!k1) continue;
          const dd = Object.getOwnPropertyDescriptor(d, 'array'), dc = d._gpuRef ? d._gpuRef.ctor : dd && !dd.get && dd.value ? dd.value.constructor : null; if (dc !== Float32Array) continue;
          const n = sa.length, by = n * 4; let buf = f19Scr[k]; if (!buf || buf.byteLength < by) buf = f19Scr[k] = new ArrayBuffer(Math.max(by, Math.ceil((buf ? buf.byteLength : 0) * 1.5)));
          const out = new Float32Array(buf, 0, n); for (let i = 0; i < n; i++) out[i] = sa[i] / k1;
          const t = new THREE.BufferAttribute(out, s.itemSize, false); undo.push([k, s]); src.attributes[k] = t;
        }
        if (!undo.length) return f.apply(this, a);
        if (window.__f19bm) window.__f19bm.n++;
        try { return f.apply(this, a); } finally { for (const [k, s] of undo) src.attributes[k] = s; }
      }; }
    }
    installT2ama(THREE, gl.canvas);   // 12/29 T2：束の CPU の写しの余りを持たない（t2_ama.js・?t2ama=0 で前）
    // 12/05 F02（K564【難】・司令塔の頼み）：一人描きの入れ物（units.js soloDraw）の配列を GPU だけに手放した時、預けた形を初めて送る（three が buffer を作る）時は、
    //   中身を CPU へ読み戻さず、GPU の中で入れ物の取り分から写す（copyBufferSubData）。three には同じ長さの空の配列を渡して buffer を作らせ、送った直後に写して GPU だけの形にする。
    //   CPU で読む人（囲みの計算・別の入れ物へ写す）には、その形の取り分だけを読み戻す（入れ物を丸ごと読み戻さない）。既定は切り（下）
    //   12/05 の量り（描く画面 60 秒）：入れ物の CPU の配列 佐和山 33〜34→17〜18MB・天王寺 19〜21→6MB・GPU の中で写した形は入れ物と全部同じ。ただ別の入れ物（CPU の物）へ写す時の
    //   取り分読みで読み戻しが 佐和山 26・45→49・76 回と増え、F20 の「読み戻しを増やさない」に届かないので、既定は切り（?f02gpucopy=1 か __apx.f02gpucopy で入る）。docs/status/f02_kioku_top.md 6章
    STAT.f02copy = (/[?&]f02gpucopy=1(&|$)/.test(location.search) || !!window.__apx?.f02gpucopy) && typeof gl.copyBufferSubData === 'function';
    // 12/11 改修01（t44）：束（BatchedMesh）へ GPU だけの形を入れる時の写しだけは、入れ物を手放す道（f02copy・units.js の soloGpuCopy）と分けて既定で GPU の中で写す
    //   （関ヶ原 150秒で setGeometryAt の読み戻し 0.6MB が残っていた）。?apx の bmgpucp0 で前の通り
    STAT.bmGpuCp = !window.__apx?.bmgpucp0 && !/[?&]bmgpucp=0(&|$)/.test(location.search) && typeof gl.copyBufferSubData === 'function';
    // 取り分だけ読む（g：入れ物の _gpuRef・start：要素の始め・out：読む先）
    STAT.readRange = (g, start, out) => {
      if (!g || !bufAlive(g.buf)) return false;
      if (window.__rbLog) { const k = '取り分 ' + (new Error().stack || '').split('\n').slice(2, 8).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^)]*\/([\w.]+\.js):(\d+):\d+/, '$1:$2').slice(0, 60)).join(' < '); window.__rbLog[k] = (window.__rbLog[k] || 0) + 1; }   // 量る道具（F21）：取り分の読み戻しの呼び元
      try { const prev = bound.buf, prevT = bound.target; ob(g.target, g.buf); gl.getBufferSubData(g.target, start * out.BYTES_PER_ELEMENT, out); ob(g.target, null); if (prev && prevT === g.target) ob(prevT, prev);
        STAT.readback++; STAT.readbackMB += out.byteLength / 1048576; STAT.rangeRb = (STAT.rangeRb || 0) + 1; return true; } catch (e) { return false; }
    };
    const gpuFill = (a, arr) => {
      const f = a._gpuFill; a._gpuFill = null;
      const dst = bound.buf, dT = bound.target;
      if (!dst || dT !== gl.ARRAY_BUFFER || !bufAlive(f.buf) || f.bytes !== arr.byteLength) { STAT.f02fb = (STAT.f02fb || 0) + 1; if (f.ref && STAT.readRange(f.ref, f.start, arr)) { try { gl.bufferSubData(dT, 0, arr); } catch (e) {} } else STAT.f02fail = (STAT.f02fail || 0) + 1; return; }
      try {
        ob(gl.COPY_READ_BUFFER, f.buf); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.ARRAY_BUFFER, f.off, 0, f.bytes); ob(gl.COPY_READ_BUFFER, null);
        STAT.gpuCopy = (STAT.gpuCopy || 0) + 1; STAT.gpuCopyMB = (STAT.gpuCopyMB || 0) + f.bytes / 1048576;
        if (window.__solo) { window.__solo.gpuCopy = STAT.gpuCopy; window.__solo.gpuCopyMB = STAT.gpuCopyMB; }
      } catch (e) { if (STAT.readRange(f.ref, f.start, arr)) { try { gl.bufferSubData(dT, 0, arr); } catch (e2) {} } return; }
      // 写した形は GPU だけの形に（CPU で読む人には今までどおり読み戻す）。空の配列はここで手放す
      a._f02fill = true; try { drop(a, { buf: dst, target: dT, ctor: arr.constructor, len: arr.length, at: performance.now(), bytes: arr.byteLength }); } finally { a._f02fill = false; }   // 空の配列で囲みを作らない
    };
    P.onUploadCallback = function () {
      const arr = this.array;
      if (this._gpuFill) { gpuFill(this, arr); return; }
      this._t2gone = 0; this._up = 1;   // F02：一度 GPU へ送った印（送った後の書き足しは仮の中身で書かない）
      // F02：送る前に仮の中身で書いた取り分へ、GPU の中で正しい中身を写す（元の buffer が既に無い時は数えるだけ＝STAT.f02lost）
      if (this._f02pend) { const L = this._f02pend; this._f02pend = null; const dst = bound.buf, okL = [];
        for (const p of L) { if (!dst || !bufAlive(p.buf)) { STAT.f02lost = (STAT.f02lost || 0) + 1; continue; }
          try { ob(gl.COPY_READ_BUFFER, p.buf); gl.copyBufferSubData(gl.COPY_READ_BUFFER, bound.target, p.off, p.dst, p.bytes); ob(gl.COPY_READ_BUFFER, null); okL.push(p); if (p.own) gl.deleteBuffer(p.buf); /* K1801：広げた束の古い buffer */ STAT.gpuCopy = (STAT.gpuCopy || 0) + 1; STAT.gpuCopyMB = (STAT.gpuCopyMB || 0) + p.bytes / 1048576; STAT.gpuCopyP = (STAT.gpuCopyP || 0) + 1; } catch (e) { STAT.f02lost = (STAT.f02lost || 0) + 1; } }
        // 12/16 kaito 姉川の写真（馬の房と障泥が虹色・騎馬の武将が黒い破片）：送る間に「CPU に残す」印が付いた入れ物（馬具の束 tackKeep・描いた後に書き足しの来た束 keepAll）は
        //   下で手放さないので、CPU の配列の取り分が仮の中身（使い回しの一時の配列＝前に読んだ別の形の法線・位置）のまま残り、次に形を入れた時に配列ごと送り直されて
        //   GPU の正しい中身が仮の中身で上書きされていた（色が法線の虹・形が破片）。写した取り分だけを CPU の配列へ読み戻して揃える（その時だけ・小さい）。?apx の k1216rb0 で前
        if (dst && arr && this.keepCpu && okL.length && !window.__apx?.k1216rb0) for (const p of okL) { const B = arr.BYTES_PER_ELEMENT; if (p.dst % B || p.bytes % B || p.dst + p.bytes > arr.byteLength) continue;
          try { gl.getBufferSubData(bound.target, p.dst, new arr.constructor(arr.buffer, arr.byteOffset + p.dst, p.bytes / B)); STAT.f02keepRb = (STAT.f02keepRb || 0) + 1; } catch (e) { /* 読めない時は前のまま */ } }
        if (window.__solo) { window.__solo.gpuCopy = STAT.gpuCopy; window.__solo.gpuCopyMB = STAT.gpuCopyMB; }
        // CPU の配列は仮の中身のままなので、すぐ GPU だけにする（このあと CPU の配列を丸ごと送り直されると、写した取り分が仮の中身で上書きされる）
        if (dst && arr && !this.keepCpu) { const e = { buf: dst, target: bound.target, ctor: arr.constructor, len: arr.length, at: performance.now(), bytes: arr.byteLength }; this._f02fill = true; try { drop(this, e); } finally { this._f02fill = false; } }
        if (!this._gpuRef) STAT.f02keep = (STAT.f02keep || 0) + 1;
        return; }
      // keepCpu：後で CPU で読んで写す型（胴丸・兜・具足のスキャン）は手放さない（手放すと写す時に GPU から読み戻し、描き終わりを待つ。11/18 K365 設楽原・本能寺）
      if (this.keepCpu) { if (bound.buf && arr && arr.byteLength >= 16384 && !this._keptN && (this.gpuOnly || weakDrop(this, arr))) { this._keptN = 1; STAT.keptMB = (STAT.keptMB || 0) + arr.byteLength / 1048576; } return; }   // keptMB：手放さずに残した分（記憶の確かめ）
      // 12/19 F44（?f44rebuild=1）：弱くない端末（dropOn が偽＝パソコン）は兵の形（gpuOnly）の配列も手放さない。描く力を失って戻った時に three が送り直せるように（その分の記憶は残る）。iPhone・弱い端末は今のまま
      if (!bound.buf || !arr || arr.byteLength < 16384 || this._gpuRef || !((this.gpuOnly && !(F44REBUILD && !dropOn())) || weakDrop(this, arr))) return;
      const old = pend.get(this); if (old) { pend.delete(this); pendBytes -= old.bytes; }
      pend.set(this, { buf: bound.buf, target: bound.target, ctor: arr.constructor, len: arr.length, at: performance.now(), bytes: arr.byteLength });
      pendBytes += arr.byteLength;
      while (pendBytes > PEND_MAX) { const [a, e] = pend.entries().next().value; pend.delete(a); pendBytes -= e.bytes; drop(a, e); }
    };
  }
}
// 影の描き方の選び直しを止める：three は一つの影用の材質を骨入り・束・複製・普通の物で使い回し、
// 物が入れ替わるたびに描き方を選び直す（getParameters＋文字列の鍵）。一コマに何百回も起き、
// 捨てる物が毎秒数十MBになって JSC の heap を押し上げていた（10/19 実機の落ちの調べ）。種類ごとに影用の材質を持つ。
{
  const mk = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.name = 'depth-kind'; return m; };
  const kinds = [[THREE.SkinnedMesh, mk()], [THREE.BatchedMesh, mk()], [THREE.InstancedMesh, mk()]];
  for (const [C, dm] of kinds) {
    if (!C || !C.prototype || Object.getOwnPropertyDescriptor(C.prototype, 'customDepthMaterial')) continue;
    Object.defineProperty(C.prototype, 'customDepthMaterial', {
      configurable: true,
      get() {
        if (this._cdm !== undefined) return this._cdm;
        const m = this.material;
        // 穴あき（alphaTest）の物は three の既定（材質ごとの写し）に任せる
        if (!m || Array.isArray(m) || (m.alphaTest > 0 && (m.map || m.alphaMap)) || m.displacementMap || m.clipShadows) return undefined;
        return dm;
      },
      set(v) { this._cdm = v; },
    });
  }
}
renderer.shadowMap.enabled = false;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// 影は形の転送前に軽くし、影を描き終えたら画面用へ戻す（影では onBeforeRender が呼ばれない）。
{
  const shadowHeld = [], shadowHidden = [];
  // 12/04 F19（1.11 重さ・影を二コマに一度をやめた代わり）：影を落とす物が一つも残らない枝（木・建物・遠い兵の飾り・印など）は、
  //   影を描く間だけ枝ごと隠して、three の影の巡回（renderObject）に二度目の全部の辿りをさせない。描く物は一つも変わらない（影の絵は同じ）。?apx の shwalkall で前の通り
  // 12/19 K365 F56（重さ d11・?f56shw=0 で前）：影を落とさない兵（shOn でない・討たれた・消えた）の体（u.mesh）は、
  //   中の部品を一つずつ辿って影を切り、最後に枝ごと隠していた（d11 で兵の体 176・部品 3,500 ほどを毎コマ）。その体の中に影を残す物
  //   （光・兵の影の束・別の兵）は無い（d11・k06 ほかで数えて 0）ので、体そのものの影だけ切って中は辿らずに返し、親が枝ごと隠す。
  //   影に描く物の並びは同じ（d11 で 560 件が一致）。shwalkall（全部辿る試し）の時は前の通り
  //   12/25：既定で入り（前は ?f56shw=1 と ?try=1 の端末だけ）。?f56shw=0 で前。関ヶ原の三つの時点で影に描く組は入・切で一致（docs/status/jpjoy/perf_c.md）
  const F56SHW = !/[?&]f56shw=0(&|$)/.test(location.search);
  if (F56SHW) window.__f56shw = { on: true };   // 確かめ用（同じ場面を入・切で比べる）
  let walkAllNow = false;
  const limitUnitShadow = (o, unit, flag = false) => {
    // 隠れた枝は影にも出ない。所属する兵は子へ渡し、部品ごとに親を探し直さない。
    if (!o.visible) return 0;
    if (F56SHW && !walkAllNow && window.__f56shw.on) {
      const u = o._armyUnit;
      if (u && u.mesh === o && o.children.length && (!u.shOn || !u.alive || u.dying || u.gone)) {
        if (o.castShadow && !o.isLight && !o.userData.unitShadowBatch) { shadowHeld.push(o); o.castShadow = false; }
        return o.isLight || o.castShadow && (o.isMesh || o.isLine || o.isPoints) ? 1 : 0;
      }
    }
    unit = o._armyUnit || unit;
    flag = flag || !!o.userData.flag;
    if (o.castShadow && !o.isLight && !o.userData.unitShadowBatch &&
        !(flag && !unit) && (!unit?.shOn || !unit.alive || unit.dying || unit.gone)) {
      shadowHeld.push(o); o.castShadow = false;
    }
    let n = o.isLight || o.castShadow && (o.isMesh || o.isLine || o.isPoints) ? 1 : 0;
    const children = o.children;
    for (let i = 0; i < children.length; i++) {
      const c = children[i], k = limitUnitShadow(c, unit, flag);
      if (k === 0 && c.visible && c.children.length && !shadowWalkAll()) { c.visible = false; shadowHidden.push(c); }
      n += k;
    }
    return n;
  };
  const shadowWalkAll = () => !!window.__apx?.shwalkall;
  const shadowRender = renderer.shadowMap.render;
  renderer.shadowMap.render = function (lights, scene, camera) {
    // 影を更新しないコマには、人の形の切替と場面の巡回も要らない。
    if (!this.enabled || !this.autoUpdate && !this.needsUpdate || lights.length === 0) {
      return shadowRender.call(this, lights, scene, camera);
    }
    try {
      // 景物・遠景・新しく追加された小道具も、動く影の描き込みへ入れない。
      if (scene.userData.limitedUnitShadows) {
        // 焼いた固定物は枝ごと外し、影の更新ではその子の行列や形も辿らない。
        for (const root of scene.children) {
          if (root.visible && (root.userData.bakedShadowRoot || root._sf || root.userData.staticMerged)) {
            root.visible = false; shadowHidden.push(root);
          }
        }
        if (F56SHW) walkAllNow = shadowWalkAll();
        limitUnitShadow(scene, null);
      }
      humanShadowLod(scene, true);
      if (game.battle?.scene === scene) horseShadowLod(true);
      return shadowRender.call(this, lights, scene, camera);
    } finally {
      horseShadowLod(false);
      humanShadowLod(scene, false);
      for (const o of shadowHeld) o.castShadow = true;
      shadowHeld.length = 0;
      for (const root of shadowHidden) root.visible = true;
      shadowHidden.length = 0;
    }
  };
}
const F76DRAW = /[?&]f76draw=1(?:&|$)/.test(location.search);   // 12/25 F76：空の BatchedMesh を描かない（既定切）
// 0 人の InstancedMesh（遠い軍勢の段落ち・影だけの束・数の尽きた木など）は描かない。three は 0 人でも描き方を整えて一回描く
//   （森部の乱戦で一コマ五十回ほどの空の描き。10/21）
{
  const rbd = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    if (object.isInstancedMesh && object.count === 0) return;
    // 12/25 F76（?f76draw=1・既定切）：部品ごとの視野外しで描く部品が 0 になった BatchedMesh（骨の人の部品の束 humanBatch）も描かない。
    //   three は 0 本の多重描きでも描き方を整えて一回出す（関ヶ原・天目山で一コマ 4〜8 回の空の描き）。数 0 の描きは何も描かないので絵は同じ
    if ((F76DRAW || window.__apx?.f76draw) && object.isBatchedMesh && object._multiDrawCount === 0) return;
    return rbd.call(this, camera, scene, geometry, material, object, group);
  };
}
// 一つの材質を、骨のある人と無い形・束（Instanced・Batched）と一つの形・色の四つ組と三つ組で使い回すと、three は描く物が替わるたびに
//   描き方を選び直す（getParameters と鍵の文字列づくり・値の送り直し）。稲生の乱戦で一秒に二百回余り、影の深さの材質でも起きていた（10/27 測り）。
//   物の作りごとに「元の材質を親にした写し」（Object.create。色・絵・透け・needsUpdate は元のまま届く）で描き、選び直しを無くす。見た目は同じ
{
  const rbd = renderer.renderBufferDirect;
  const VAR = new WeakMap();
  let varId = 1e7;
  const variantKey = (o, g) => {
    const a = g.attributes, m = g.morphAttributes;
    return (o.isInstancedMesh ? 1 : 0) | (o.isSkinnedMesh ? 2 : 0) | (o.isBatchedMesh ? 4 : 0) | (a.color && a.color.itemSize === 4 ? 8 : 0) |
      (o.isInstancedMesh && o.instanceColor ? 16 : 0) | (a.tangent ? 32 : 0) | (m.normal ? 64 : 0) | (m.color ? 128 : 0) | ((m.position ? m.position.length : 0) << 8);
  };
  const variantOf = (mat, o, g) => {
    if (!mat || mat.isShaderMaterial || !g) return mat;
    const k = variantKey(o, g);
    let e = VAR.get(mat);
    if (!e) { VAR.set(mat, { k, v: null }); return mat; }
    if (e.k === k) return mat;
    if (!e.v) {
      e.v = new Map();
      // 元を捨てる時は写しの描き方も返す
      mat.addEventListener('dispose', () => { for (const v of e.v.values()) v.dispatchEvent({ type: 'dispose' }); e.v.clear(); VAR.delete(mat); });
    }
    let v = e.v.get(k);
    if (!v) {
      v = Object.create(mat);
      Object.defineProperty(v, 'id', { value: varId++ });
      v._listeners = {};
      v.__variantOf = mat;
      e.v.set(k, v);
    }
    return v;
  };
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    if (!window.__apx?.novar) material = variantOf(material, object, geometry);
    return rbd.call(this, camera, scene, geometry, material, object, group);
  };
}
// 不透明な物は、同じ描き方（シェーダー）ごとに並べて描く（切り替えるたびに光・カメラの値を送り直す手間を減らす）。
//   three は材質の番号順に並べるので、同じシェーダーの材質（人ごとの顔・兵の材質など）が間に挟まって何度も切り替わっていた
if (!/[?&]nosort\b/.test(location.search)) {
  const PROPS = renderer.properties;
  const pid = (m) => { const p = PROPS.get(m).currentProgram; return p ? p.id : 0; };
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || pid(a.material) - pid(b.material) || a.material.id - b.material.id || a.z - b.z || a.id - b.id);
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
installGrade(renderer);
installF72Rows(THREE, renderer);   // 12/19 F72（?f72rows=1 の時だけ）：兵の束の行列の絵は使った行だけ送る（f72_rows.js）
// 戦の途中で初めて出る描き方は、裏で組み上がってから描く（走ると一コマ止まる。compile_defer.js）
installCompileDefer(renderer, (sc) => { try { return !!game.battle && sc === game.battle.scene && !game.starting && game.battle.t > 0.3; } catch (e) { return false; } }, THREE);
// 12/12 F10（既定は入・?f10texfree=0 で前）：送り終えて 30 秒変わらない絵の元（ImageBitmap・img）を JS から手放す。元が要る時（文脈を失って戻った・片付けた絵をもう一度使う）は、
//   描く力を失った時と同じ道（段の記録を書き、その段の始まりから頁を読み直す）で戻る
installTexFree(THREE, renderer, (why) => {
  console.warn('[f10texfree] 手放した絵の元が要るので頁を読み直す', why);
  if (window.__memReloading) return;
  reloadWhy = 'texfree:' + why;
  try {
    const ls = game.lastStart;
    if (game.battle && game.snapshot && ls && /^start(Map)?Battle$/.test(ls.fn)) { try { game.G = JSON.parse(game.snapshot); } catch (e) { /* 今の記録のまま */ } }
    let cpAuto = null;
    if (game.battle && ls?.fn === 'startBattle') { try { writeCheckpoint(game.battle); if (crashCheckpoint(game.battle)) cpAuto = BATTLES[ls.args?.[0]]?.id || null; } catch (e) { /* 記録が無ければ戦の始めから */ } }
    // 戦の支度の途中（game.battle がまだ無い）でも、始めようとしていた戦から続ける
    if (ls && (game.battle || game.inTown || /^start(Map)?Battle$/.test(ls.fn)) && resumeReload(game, ls.fn, ls.args, false, cpAuto)) return;
    if (game.G && !game.battle) save(game.G);
  } catch (e) { /* 読み直すだけ */ }
  reloadLog(reloadWhy || 'texfree:' + why); reloadWhy = '';
  window.__memReloading = true; setTimeout(() => location.reload(), 80);
});
// 12/18 K365 F56（重さ d11 の GPU の側・?f56gpu=1 で入・既定は切）：数 0 の InstancedMesh（兵の束・場の束で今は誰も入っていない物）が描く一覧に残り、
//   一コマに 1〜3 回、描き方の組み・材質の値の送り・0 本の描く命令を出していた（設楽原 30〜180秒で毎コマ・影の描きでも）。0 本は何も描かないので、
//   描き方がもう組まれている物（初めての組みを戦の中へ遅らせない）だけ、その一回をまるごと飛ばす（画素は同じ）
if (/[?&]f56gpu=1(&|$)/.test(location.search)) {
  const rbd = renderer.renderBufferDirect, props = renderer.properties; let on = true;
  window.__f56gpuSet = (v) => { const w = on; on = !!v; return w; };   // 確かめ用（同じ場面を入・切で描いて画素を比べる）
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    if (on && object.isInstancedMesh && object.count === 0 && props.get(material).currentProgram) return;
    return rbd.call(this, camera, scene, geometry, material, object, group);
  };
}
import('./textures.js').then((T) => T.f56AstcHook && T.f56AstcHook(renderer)).catch(() => {});   // 12/19 F56（?f56astcdrop=1 の時だけ働く）
setRenderer(renderer); window.__renderer = renderer; window.__drawScene = (s) => draw(s);   // 12/05 F08：道具が遊ぶ時と同じ仕上げ（重ね描き・色）で一コマ描く
if (/[?&]f76zero=1(&|$)/.test(location.search)) {   // 12/28 F76 ?f76zero：濃さ 0 の透ける板（火・雨の消えかけ）は描いても画素が変わらないので描かない。全部の描きが通る一か所（影の描き＝sc が null は元のまま。色の文を差し替えた材質＝雨の板は濃さを自前で決めるので外す）
  const rbd0 = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, sc, geo, mat, obj, grp) {
    if (sc && mat && mat.opacity === 0 && mat.transparent && mat.depthWrite === false && !mat.stencilWrite && !mat.isShaderMaterial && mat.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && (mat.blending === THREE.NormalBlending || mat.blending === THREE.AdditiveBlending)) { window.__f76zeroN = (window.__f76zeroN | 0) + 1; return; }
    return rbd0.call(this, cam, sc, geo, mat, obj, grp);
  };
}
const camera = new THREE.PerspectiveCamera(Math.min(S.fov, 54), 1, 0.1, 150);
// 戦の途中に作った人の材質は、描く前に絵の仕組みを作り始める（humans.js が呼ぶ。もう作ってある材質だけなら何もしない）
setHumanCompiler((obj) => {
  const sc = game?.battle?.scene;
  if (!renderer || !sc || isNorender() || window.__noPreCompile) return false;
  let fresh = false;
  fireReady(obj, game.battle);
  obj.traverse((o) => { const m = o.material; if (!m || fresh) return; for (const x of Array.isArray(m) ? m : [m]) { const pr = renderer.properties.get(x); if (!pr.currentProgram || pr.__version !== x.version) fresh = true; } });
  if (fresh) withBattleShadow(() => renderer.compile(obj, camera, sc));
  return fresh;
}, async (obj, scene) => {
  // 支度中は、まだ game.battle に渡していない戦場を使う。
  const sc = scene || game?.battle?.scene;
  if (!renderer || !sc || isNorender() || window.__noPreCompile) return;
  if (!scene) fireReady(obj, game.battle);
  await withBattleShadow(() => compileBattleSlice(renderer, obj, camera, sc, () => !sc.userData?.battleDisposed, 8000));
}, renderer);
// 12/12 mini JPjoy t72（ぬるぬる）：戦の途中に出来る景物の束（static_freeze.js）を、場に出す前に火の照り・見通しの抜きを付けて裏で組む。?sfprep=0 で前
const SF_PREP_OFF = /[?&]sfprep=0/.test(location.search);
const F88NO = (typeof location !== 'undefined' && (location.search.match(/[?&]f88no=([a-z,]+)/) || [0, ''])[1]) || '';   // 12/26 F88：?f88tkf の部分ごとの切り（確かめの道具だけ）
const F88TKF_M = !/[?&]f88tkf=0(&|$)/.test(location.search);   // 12/25 F88（既定は入・?f88tkf=0 で前）   // 12/28 重さの残りの係：関所（日英218戦）を通った後も切だったので既定を入に（?f88tkf=0 で前）
globalThis.__sfPrep = (obj, sc) => {
  if (SF_PREP_OFF || !renderer || !sc || isNorender() || window.__noPreCompile || !game.battle || game.battle.scene !== sc) return null;
  fireReady(obj, game.battle);
  if (obj.userData.camBlock && globalThis.__camNearMesh) globalThis.__camNearMesh(obj);
  const fp = F88TKF_M && !F88NO.includes('s') ? 1000 : 0;   // 12/25 F88 ?f88tkf：束の描き方の出来上がりの確かめを 1 秒後へ（組む命令は同じ時・入れ替えは出来上がりを見てから＝前と同じ順）
  return withBattleShadow(() => compileBattleSlice(renderer, obj, camera, sc, () => !sc.userData?.battleDisposed && game.battle?.scene === sc, 3000 + fp, null, fp));
};
// 12/16 23 UTC クラウドわ（重さ・岩石城 t07 の 64〜71秒に城の石垣・土・篝火の材質が四〜六つ戦の中で組まれ一コマ 0.2〜0.7 秒）：戦の中で材質を写して差し替えた場の物
//   （far_sight.js farSight の門の近くの拾い）は、隠れている間は組まれず、初めて映るコマで組んでいた。差し替えた時に火の照り・見通しの抜きを付けて裏で組む。?k1216fsp=0 で前
const FS_PREP_OFF = /[?&]k1216fsp=0/.test(location.search), FS_NB_OFF = /[?&]k1217fsn=0/.test(location.search), NB_POLE_OFF = /[?&]k1217nbp=0/.test(location.search);
// 12/25 F88（?f88tkf の高遠の竹束の写しが使う）：下の __inScenePrep が今組める（null を返さない）かだけを、組まずに答える（条件は同じ）
globalThis.__inScenePrepOk = () => { const b = game.battle, sc = b && b.scene; return !(FS_PREP_OFF || !renderer || !sc || isNorender() || window.__noPreCompile || game.starting || sc.userData?.battleDisposed); };
// 1/02 野田福島の一コマの止まり（戦の途中で組んだ家の中＝naka.js が値を渡さず、組む命令の直後の確かめで組み上がりを待っていた）：値を渡さない呼び手も、束・見通しの抜きと同じ 1 秒後に確かめる。
//   ?k0102ip=1 で入（既定は切）。0 と書いて渡す呼び手（支度の札の裏）はそのまま。紙 docs/specs/k0102_ip.md
const K0102IP = F88TKF_M && /[?&]k0102ip=1(&|$)/.test(location.search) ? 1000 : 0;
globalThis.__inScenePrep = (objs, firstPollMs = K0102IP, force = false) => {   // firstPollMs・force：12/25〜26 F88 ?f88tkf だけが渡す（force＝読み込みの札の裏で竹束の見本を組む時）
  const b = game.battle, sc = b && b.scene;
  if (FS_PREP_OFF || !renderer || !sc || isNorender() || window.__noPreCompile || (game.starting && !force) || sc.userData?.battleDisposed) return null;
  const list = [].concat(objs).filter((g) => g && g.traverse);
  if (!list.length) return null;
  for (const g of list) { fireReady(g, b); if (globalThis.__camNearMesh) g.traverse((o) => { if (o.material && (o.userData.camBlock || o.userData.camNear || o.userData.ext)) globalThis.__camNearMesh(o); }); }
  // もう場にある物なので、光は場から一度だけ数える（物の中の光を二度数えると光の数が違う描き方になる）
  //   兵の隊旗の束の元（army_batch.js が束で描き、元は描かない armyU）は組まない
  // 12/17 00 UTC クラウドわ（岩石城 39.9秒・72.3秒 nobori-near-1|…|目玉の霧…|fire-fill が戦の中で組まれた）：写した置き幟の布は、場で束（props.js nbArrPut）に詰めて描く。
  //   束の描き方（近い布・遠い布・火の照り付き）の見本も一緒に裏で組む（支度の battle_programs.js と同じ見本・場には置かない・?k1217fsn=0 で前）
  const nbx = [];
  if (!FS_NB_OFF) { const seen = new Set(); for (const g of list) g.traverse((o) => { const m = o.material;
    if (!o.isMesh || o.isInstancedMesh || !m || Array.isArray(m) || !(m.userData?.nbInst || o.parent?.userData?.std) || seen.has(m)) return; seen.add(m);
    // 12/17 01 UTC クラウドし：竿（nbInst の頂点色の材質）も束（一本の形の InstancedMesh）で描く。その描き方も（同じ岩石城 41.3秒に竿の束が組まれていた・?k1217nbp=0 で前）
    if (!NB_POLE_OFF && m.userData?.nbInst) { const pi = new THREE.InstancedMesh(o.geometry, m, 1); pi.castShadow = o.castShadow; pi.receiveShadow = o.receiveShadow; pi.frustumCulled = false; nbx.push(pi); }
    let qs = []; try { qs = [].concat(noboriArrSample(m, o.geometry) || [], b.world?.fireFill ? noboriArrFireSample(m, o.geometry, fireFillMaterial) || [] : []); } catch (e) { qs = []; }
    for (const q of qs) { const im = new THREE.InstancedMesh(q.g, q.m, 1); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); im.customDepthMaterial = q.depth; im.castShadow = o.castShadow; im.receiveShadow = o.receiveShadow; im.frustumCulled = false; nbx.push(im); } }); }
  const fake = { traverse(cb) { for (const g of list) g.traverse((o) => { if (!o.material?.userData?.armyU) cb(o); }); for (const im of nbx) cb(im); }, traverseVisible() {} };
  return withBattleShadow(() => compileBattleSlice(renderer, fake, camera, sc, () => !sc.userData?.battleDisposed && game.battle?.scene === sc, 3000 + firstPollMs, null, firstPollMs)).catch(() => false);
};
// 12/12 t72：もう描いている材質に戦の途中で見通しの抜きを足す時（player.js camNearMaterial）、写しの材質で裏で組んでから切り替える。?cnlate=0 で前
const CN_LATE_OFF = /[?&]cnlate=0/.test(location.search);
globalThis.__camNearLate = {
  has: (m) => !CN_LATE_OFF && !!renderer && !isNorender() && !window.__noPreCompile && !!game.battle && !game.starting && !!renderer.properties.get(m).currentProgram,
  q: new Map(),
  // 同じ材質を束（Instanced）と普通の形の両方で使う事がある（景物の束 static_freeze.js）。一コマに頼まれた材質をまとめ、場を一度だけ辿って、使う形の種類ごとに組む
  run(o, m, nearCompile, nearKey) {
    const Q = this.q;
    let r = Q.get(m);
    if (!r) { let res; const p = new Promise((ok) => { res = ok; }); r = { o, nearCompile, nearKey, p, res }; Q.set(m, r); }
    if (Q.size === 1) queueMicrotask(() => this.flush());
    return r.p;
  },
  flush() {
    const Q = this.q; this.q = new Map();
    const b = game.battle, sc = b && b.scene;
    if (!sc || sc.userData?.battleDisposed) { for (const r of Q.values()) r.res(false); return; }
    const users = new Map();
    for (const [m, r] of Q) users.set(m, new Map([[this.vsig(r.o), r.o]]));
    sc.traverse((x) => { const mm = x.material; if (!mm) return; for (const m of Array.isArray(mm) ? mm : [mm]) { const u = users.get(m); if (u) { const k = this.vsig(x); if (!u.has(k)) u.set(k, x); } } });
    for (const [m, r] of Q) {
      const c = m.clone();
      c.onBeforeCompile = r.nearCompile; c.customProgramCacheKey = r.nearKey;
      const list = [...users.get(m).values()].map((x) => Object.create(x, { material: { value: c, writable: true } }));
      const fake = { traverse(cb) { for (const x of list) cb(x); }, traverseVisible() {} };
      const fp = F88TKF_M && !F88NO.includes('c') ? 1000 : 0;   // 12/26 F88 ?f88tkf：見通しの抜きの写しの描き方の確かめを 1 秒後へ（小谷 0 秒に 28〜53ms×3・全戦の流し。差し替えは前と同じく出来上がりを見てから）
      const p = withBattleShadow(() => compileBattleSlice(renderer, fake, camera, sc, () => !sc.userData?.battleDisposed, 3000 + fp, null, fp)).catch(() => false);
      // 写しは本物が同じ描き方を拾うまで残す（先に捨てると描き方も捨てられ、本物が組み直す）
      p.then((v) => { r.res(v); setTimeout(() => c.dispose(), 20000); });
    }
  },
  vsig: (x) => (x.isInstancedMesh ? 'i' : '') + (x.instanceColor ? 'c' : '') + (x.isBatchedMesh ? 'b' : '') + (x.isSkinnedMesh ? 's' : '') + (x.receiveShadow ? 'r' : '') + (x.isPoints ? 'p' : '') + (x.isLine ? 'l' : '') +
    '|' + (x.geometry ? Object.keys(x.geometry.attributes).join(',') + (x.geometry.morphAttributes?.position ? 'm' + x.geometry.morphAttributes.position.length : '') : ''),
};
// 11/22 K626：人の材質の描き方が組み上がったか（下稽古で、組み上がる前に描いて待たないよう humans_runtime.js が見る）
HSTAT.humanReady = (root) => { let ok = true; root.traverse((o) => { if (!ok || !o.material) return; for (const x of Array.isArray(o.material) ? o.material : [o.material]) { const p = renderer.properties.get(x).currentProgram; if (p && p.isReady && !p.isReady()) { ok = false; return; } } }); return ok; };
// 夜の火の照りは、戦場を少しずつ見回って足している。途中で出た人は、組む前に足しておく（足す前に組むと、照りを足した時にもう一度組み直しになる）
function fireReady(obj, b) {
  const w = b && b.world;
  if (w && w.prepareFireMaterial) obj.traverse((o) => { if (o.material) w.prepareFireMaterial(o); });
}
// 支度中の人の下ごしらえは、題の画面の「影なし」のまま組むと、戦では影つきで全部組み直しになる（10/28 三方ヶ原：開戦0.1秒に目・髪・顔・具足など十余り）。
//   組む一瞬だけ戦と同じ影の有無にして、すぐ戻す（compile は同期で描き方を決める）
const battleShadowOn = () => S.quality !== 'low' && (window.__drawLow && MEM_TIGHT ? false : heatLevel < 3) && !APX.noshadow;   // 11/13 K073：重い戦（drawLow）は影を熱が 0 の間だけ（実機で約4ms）。ほかは段3から切る（11/23 K643：描く所（draw）が熱3で切るのに、ここが段2で切っていたため、熱2の端末では支度で影なしの描き方を組み、戦で影つきを組み直していた＝描き方が二重）
window.__battleShadow = battleShadowOn;   // 絵札を焼く所（efuda.js）も戦と同じ影の有無で組む
function withBattleShadow(work) {
  const prev = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = battleShadowOn();
  try { return work(); } finally { renderer.shadowMap.enabled = prev; }
}
// 上空視点（rts.js）：touch.js より先に付けて、開いている間は指・マウスの入力をそちらへ渡す（touch.js は直さない）
initRtsInput(canvas, () => game.battle, () => camera);
const HEAT_SCALE = [1.25, 1.0, 0.7, 0.6];   // iPhone の熱の段ごとの描画倍率の上限
let powerScale = MEM_TIGHT ? HEAT_SCALE[0] : 1;   // iPhone は上限、ほかの端末は従来の倍率（__iosPower が動かす）
let powerCap = 0, powerTold = false, heatLevel = 0, heatTarget = 0, heatChangedAt = 0, heatFrame = 0;   // 熱の段（heatStep）
// 12/25 F12 ?f12camd（確かめの道具だけ）：描く重さで測る熱さ（判断の間引きに入る）を戦に入れない
const F12CAMD_H = typeof location !== 'undefined' && /[?&]f12camd=1(&|$)/.test(location.search);
const heatWatch = new HeatWatch();
let backgroundHeat = 0;
function syncBackgroundHeat() {
  backgroundHeat = (APX.noheat || APX.nobgheat || F12CAMD_H) ? 0 : Math.max(heatLevel, iosHeat, heatWatch.level);
  window.__heatBackgroundLevel = backgroundHeat;
}
const resScale = 1;   // 描く画素の倍率は熱の段（powerScale）だけ。画質の自動（measureQuality・dynRes）は一度も走らない作りだったので消した（10/21 引き算）
// 描く回数の上限：設定の値と、端末が熱い時の 30（__iosPower）の小さい方
// iPhone は試しの指定や設定によらず毎秒三十枚まで。ほかの端末の試しの指定は従来どおり。
function fpsCapNow() { if (MEM_TIGHT) return iosHeat >= 3 ? 20 : 30;   // 11/13 司令塔：熱の段2は上限を落とさず、解像度7割・影なし・軽い帯一本で負荷を下げる。20 は段3だけ   // 端末が熱い（重い段）間は毎秒20枚で揃える（30と20の間を行き来するより滑らかで、熱も下がる）
   if (APX.cap != null) return APX.cap === true ? 30 : APX.cap; return powerCap && (!S.fpsCap || S.fpsCap > powerCap) ? powerCap : S.fpsCap; }
function applyRenderSettings() {
  const Q = QUALITY[S.quality] || QUALITY.high;
  renderer.shadowMap.enabled = false;
  camera.fov = Math.min(S.fov, 54);
  resize();
}
// 画面の仕上げ（画質「中」「高」）：実写の合戦映画のような画（中身は post.js）
// 中：明暗順応・色の作り・周辺減光・粒。高：それに加えて、明るい所のにじみ・接地の影・遠くのぼけ・速く振った時のぶれ
// 画質「低」は仕上げなしでそのまま描く
let composer = null, renderPass = null, bloomPass = null, adaptPass = null, finishPass = null, composerMS = -1, lastDraw = 0;
let composerWidth = 0, composerHeight = 0, composerRatio = 0;
// 題や前の戦の大きな描画領域を、次の素材の展開中まで持ち越さない。
// にじみの領域は composer.dispose では返らないので、各段も個別に返す。
function disposeFinish() {
  if (!composer) return false;
  renderPass.scene = null;
  composer.dispose(); bloomPass?.dispose(); adaptPass.dispose(); finishPass.dispose();
  composer = renderPass = bloomPass = adaptPass = finishPass = null;
  composerMS = -1; composerWidth = composerHeight = composerRatio = lastDraw = 0;
  window.__post = null;
  return true;
}
// 10/30 明るさの下限（全戦共通）：兵の面の補光の最低（縁の照りが出る 0.4 より下）と、夜の増感の最低
// 12/27 kaito2 文句の束11（夜が夕方ほど明るい・9 件）：夜だけ露出を 2.1〜2.3 倍に上げている（下の「夜の増感」。10/24 から全端末がこの道）。
//   夜の光は戦ごとの手書き（nightLift 1.35〜4.2・nightFill・nightMoonMin ほか二十あまり）で、同じ増感を掛けると地面の明るさが戦でばらばら（信貴山 43・小谷 65・有岡 75・鳥取 88／昼 99〜110）。
//   → 増感の一か所で、その時の光の合計（空の光＋夜の散る光＋月）が大きい夜ほど増感を絞る。もう暗い夜（信貴山）は触らない。光の数・影・描く物は変えない（掛け算だけ）。
//   ?try=1 か ?mk1227k=1 の陰（?mk1227k=0 で前）。道具は同じコマで globalThis.__mk11k（掛け目を直に）を替えて前後を撮る。紙 docs/specs/monku_taba11_koku_1227.md
const MK11_Q = typeof location === 'undefined' ? '' : location.search;
const MK11_ON = typeof globalThis.__k71off === 'function' ? !globalThis.__k71off('mk1227k') : (/[?&](try|mk1227k)=1(&|$)/.test(MK11_Q) && !/[?&]mk1227k=0(&|$)/.test(MK11_Q));   /* 12/29：夜の増感の絞りだけ皆の既定へ（index.html の MK・?mk1227k=0 で前）。明け方の見え方（koku_1227.js）は旗の陰のまま */
const mk11Lum = (c) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
const mk11Step = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function mk11NightK(W) {
  if (globalThis.__mk11k != null) return globalThis.__mk11k;
  if (!MK11_ON || !W || !W.hemi || !W.sun) return 1;
  const nf = W.nightFill;
  const P = W.hemi.intensity * (mk11Lum(W.hemi.color) + mk11Lum(W.hemi.groundColor)) * 0.5
    + (nf ? nf.intensity * (mk11Lum(nf.color) + mk11Lum(nf.groundColor)) * 0.5 : 0) + W.sun.intensity * mk11Lum(W.sun.color) * 0.3;
  return 1 - 0.6 * mk11Step(P, 0.42, 0.62) - 0.25 * mk11Step(P, 0.62, 0.8);
}
const UNIT_FILL_MIN = 0.36, NIGHT_EXPOSURE_MIN = 1.1, NIGHT_EXPOSURE_MAX = 1.3;   // 11/6 共通の係（四6「夜は夜」）：1.9→1.1・上限 1.3。露出 2.9 倍で月夜の地面と兵が曇りの昼の明るさに見えた（岩村・根白坂・有岡・木津川口ほか）   // 11/02 1.6→1.9：手取川・三木・鳥取の夜で兵の背と地形がまだ携帯で沈んだ（夜の背の空は別に持ち上げ済み）
   // 11/01 0.9→1.6：夜の兵・旗・地形の形が携帯で読める所まで（信貴山 2.5 が手本。明るい戦の指定はそのまま）
function useFinish() { return !!window.__apx?.postab; }   // 10/24 kaito：仕上げの描き直し（composer）をやめ、全端末で画面へ直接描く。12/11 改修05：?apx の postab は A/B の測りだけ（HalfFloat＋MSAA2 の前の道）
// 光の筋の計算に毎コマ使う入れ物（毎コマ new しない）
const _dSd = new THREE.Vector3(), _dFw = new THREE.Vector3(), _dP = new THREE.Vector3();
const _drawArea = new THREE.Vector4(), _drawSize = new THREE.Vector2(), _drawPixel = new Uint8Array(4);
// 開発用に game.measureDraw = true とした一コマだけ読む。通常は画素を読まない。
function measureSaikaPixels(measure, key) {
  const gl = renderer.getContext();
  renderer.getDrawingBufferSize(_drawSize);
  let dark = 0;
  for (let y = 1; y <= 3; y++) for (let x = 1; x <= 3; x++) {
    gl.readPixels(Math.floor(_drawSize.x * x / 4), Math.floor(_drawSize.y * y / 4), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, _drawPixel);
    if (Math.max(_drawPixel[0], _drawPixel[1], _drawPixel[2]) < 16) dark++;
  }
  measure[key] = dark;
}
// 画質「低」：両面の半透明（幟の布・炎の板・煙）は、裏と表の二回に分けて描かず一回で描く（平たい板なので見分けが付かない）。
// 新しい材質の確認は六十コマごとに始め、場全体を一コマで辿らない。
const _singlePass = new WeakSet();
const _singlePassScans = new WeakMap();
function singlePassMaterial(q) {
  if (!q || !q.transparent || q.side !== THREE.DoubleSide || _singlePass.has(q)) return;
  _singlePass.add(q);
  if (!q.forceSinglePass) { q.forceSinglePass = true; q.userData.lowSinglePass = true; }
}
function singlePassObject(o) {
  const m = o.material;
  if (Array.isArray(m)) { for (let i = 0; i < m.length; i++) singlePassMaterial(m[i]); }
  else singlePassMaterial(m); // 一つの材質を配列に包まず、毎回のごみを作らない。
}
function singlePassLow(scene) {
  // 全画質で同じ。最初の画面・明示した作り直しは幕の内で全部整える。
  let scan = _singlePassScans.get(scene);
  if (!scan || scene.userData.singlePassFresh) {
    if (!scan) { scan = { nodes: [], indices: [], wait: 60 }; _singlePassScans.set(scene, scan); }
    scan.nodes.length = scan.indices.length = 0; scan.wait = 60;
    scene.userData.singlePassFresh = false;
    scene.traverse(singlePassObject);
    return;
  }
  const nodes = scan.nodes, indices = scan.indices;
  if (!nodes.length) {
    if (--scan.wait > 0) return;
    nodes.push(scene); indices.push(-1); scan.wait = 60;
  }
  // 深さごとの入れ物を使い回す。幅広い場でも子をまとめて積まない。
  const start = performance.now();
  let visited = 0, steps = 0;
  while (nodes.length && visited < 256) {
    const top = nodes.length - 1, o = nodes[top];
    if (indices[top] === -1) { singlePassObject(o); indices[top] = 0; visited++; }
    if (indices[top] < o.children.length) {
      const child = o.children[indices[top]++];
      nodes.push(child); indices.push(-1);
    } else { nodes.pop(); indices.pop(); }
    // 親へ戻る手間も含め、一コマ一ミリ秒までで次のコマへ渡す。
    if (++steps % 32 === 0 && performance.now() - start >= 1) break;
  }
}
// 戦場の材質が持つ絵を、約 12MB ごとにコマを挟みながら GPU へ送る（最初の一枚での一括送りを避ける）。戻り値は送った枚数と MB
const PREFILE = /[?&]prefile=1(&|$)/.test(location.search);   // 12/05 F23b：この箱では WebContent の山が下がらず（+56MB）実機の量りの待ち＝試しの札だけ
async function paceTextureUploads(scene, current = () => true, extraMaterials = [], progress = null) {
  const texs = new Set(), PROPS = renderer.properties;
  const collect = (list) => {
    for (const m of list) {
      if (!m) continue;
      for (const k in m) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture) texs.add(v); }
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture && !v.isRenderTargetTexture) texs.add(v); }
    }
  };
  scene.traverse((o) => collect([].concat(o.material || [])));
  collect(extraMaterials);
  // 12/05 F23b（K727）：場面にまだ出ていない、ファイルから読んだ圧縮の絵も送る（送った後は bin_assets の仕掛けが JS の中身を手放す）。?prefile=1 の時だけ（docs/status/k727/README.md 12/05 F23b の表）
  if (PREFILE) { try { const { pendingFileTextures } = await import('./bin_assets.js'); for (const t of pendingFileTextures((x) => !!PROPS.get(x).__webglTexture)) texs.add(t); } catch (e) { /* 無くても前の通り */ } }
  let n = 0, bytes = 0, completed = 0;
  // 12MB ずつ：先にその組の jpg を裏の糸で解いておき（img.decode）、それから GPU へ送る（送る時に主の糸で解くと一枚ずつ待つ。10/28）
  const pending = [...texs].filter((t) => !PROPS.get(t).__webglTexture && t.image && t.image.width && t.image.height);
  for (let i = 0; i < pending.length && current();) {
    const group = [];
    for (let size = 0; i < pending.length && (size < 12 * 1048576 || !group.length); i++) { group.push(pending[i]); size += pending[i].image.width * pending[i].image.height * 4; }
    const imgs = group.map((t) => t.image).filter((im) => typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement && im.decode);
    if (imgs.length) await Promise.race([Promise.all(imgs.map((im) => im.decode().catch(() => { /* 送る時に解く */ }))), new Promise((r) => setTimeout(r, 1500))]);
    for (const t of group) {
      if (!current()) break;
      if (PROPS.get(t).__webglTexture) { completed++; continue; }
      try { renderer.initTexture(t); } catch (e) { continue; }
      n++; completed++; bytes += t.image.width * t.image.height * 4;
    }
    // 完了した組だけ円へ返す。取消後の支度で次の円を動かさない。
    if (current()) progress?.(completed, pending.length);
    if (i < pending.length) await realFrame();   // 絵の送りは一コマずつ（まとめると iPhone の写しが積み上がる）
  }
  await freeUploadedImages(scene, current);
  return { n, mb: Math.round(bytes / 1048576) };
}
// 11/22 K626（設楽原）：最初の一枚で形（頂点・番号）を 22〜30MB まとめて送り 0.37 秒止まっていた。見える物を約 6MB ずつの組に分け、
//   その組だけを見せて一枚ずつ描き（読み込みの札の下なので画面には出ない）、コマを挟む。描く道は戦と同じ（描き方を新しく組まない）。戻り値は組の数
async function paceGeometryUploads(scene, cam, current = () => true, drawFn) {
  const list = [], seen = new Set(), F = new THREE.Frustum(), M = new THREE.Matrix4();
  cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(M);
  // 11/23 クラウドか：束へ移して配列を手放した兵の形（_poolRef）の array に触ると束から写し戻し（soloRestore）、桶狭間で開戦ごとに約12MBの写しを作って持ち続けていた。数えるだけなので触らない
  const bytesOf = (g) => { if (!g || seen.has(g)) return 0; seen.add(g); let n = 0; for (const k in g.attributes) { const a = g.attributes[k], arr = a && (a._gpuRef || a._poolRef ? null : a.array); if (arr) n += arr.byteLength; } if (g.index?._f21lean) n += g.index._f21bytes || 0; else if (g.index && !g.index._gpuRef && !g.index._poolRef && g.index.array) n += g.index.array.byteLength; return n; };   // 12/28 立身 4・5番：16bit へ写した束の番号（_f21lean）は触ると組み直すので覚えた長さ
  scene.traverseVisible((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.geometry) return;
    if (o.frustumCulled && !o.isSprite) { try { if (!F.intersectsObject(o)) return; } catch (e) { return; } }
    list.push([o, bytesOf(o.geometry)]);
  });
  const groups = []; let cur = [], size = 0;
  for (const [o, n] of list) { cur.push(o); size += n; if (size >= 6 * 1048576) { groups.push(cur); cur = []; size = 0; } }
  if (groups.length < 2) return 0;   // 小さい戦は最初の一枚のままで軽い
  if (cur.length) groups.push(cur);
  const all = list.map((x) => x[0]);
  for (let gi = 0; gi < groups.length && current(); gi++) {
    const on = new Set(); for (let k = K1502 ? gi : 0; k <= gi; k++) for (const o of groups[k]) on.add(o);   // 前の組は送り済み（描いても送らない）
    const hid = [];
    for (const o of all) if (!on.has(o) && o.visible) { o.visible = false; hid.push(o); }
    // 影はこの組の描きでは更新しない（一部だけの影を焼き付けない。影は最初の一枚で全部から描く）
    const sm = renderer.shadowMap, need = sm.needsUpdate; sm.needsUpdate = false;
    try { drawFn(scene); } finally { for (const o of hid) o.visible = true; sm.needsUpdate = need || sm.needsUpdate; }
    await realFrame();
  }
  return groups.length;
}
// GPU へ送り終えた jpg の絵（userData.freeImage の印の texture）は、元の img を手放して解いた絵の写しを消す（WebKit は img を持つ限り解いた絵を残す）。
// 送り直しは起きない（静かな絵だけに印を付ける）。戻り値は手放した枚数
async function freeUploadedImages(scene, current = () => true) {
  const PROPS = renderer.properties, seen = new Set(), materials = new Set();
  let n = 0;
  const one = (t) => {
    if (!t || seen.has(t) || !t.userData || !t.userData.freeImage) return;
    seen.add(t);
    const im = t.image;
    if (!(im instanceof HTMLImageElement) || !PROPS.get(t).__webglTexture) return;
    t.image = { width: im.width, height: im.height };
    n++;
  };
  const material = (m) => {
    if (!m || materials.has(m)) return;
    materials.add(m);
    for (const k in m) { const v = m[k]; if (v && v.isTexture) one(v); }
    if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) one(v); }
  };
  // 十秒後・四十秒後の全場面巡回も分割する。子の一覧や材質の配列を節ごとに作らない。
  // 深さだけの入れ物を持ち、一コマ百二十八手・一ミリ秒を目安に次のコマへ渡す。
  const nodes = [scene], indices = [-1];
  while (nodes.length && current()) {
    const start = performance.now();
    let steps = 0;
    do {
      const top = nodes.length - 1, o = nodes[top];
      if (indices[top] === -1) {
        if (Array.isArray(o.material)) { for (const m of o.material) material(m); }
        else material(o.material);
        indices[top] = 0;
      }
      if (indices[top] < o.children.length) {
        nodes.push(o.children[indices[top]++]); indices.push(-1);
      } else { nodes.pop(); indices.pop(); }
      if (++steps % 16 === 0 && performance.now() - start >= 1) break;
    } while (nodes.length && steps < 128);
    if (nodes.length) await preparationFrame();
  }
  return n;
}
// 12/12 重さ（田野 iPhone 高・全戦共通）：数0の InstancedMesh（篝火の束・空の兵の束・散った血の束など）も、見えるままだと
//   一回ずつ（影も）描きに出ていた（田野の一コマ 98 回のうち 11 回）。描く間だけ隠して戻す（visible は描きの後に元へ・?autoplay=x_noinstz で前）
const _inst0 = { scene: null, list: [], n: 0, hid: [] };
const K1226EI = typeof location === 'undefined' || !/[?&]k1226ei=0(&|$)/.test(location.search);
(globalThis.__f56leakHooks ||= []).push(() => { _inst0.scene = null; _inst0.list.length = 0; _inst0.n = 0; });   // 12/19 F56（?f56leak=1 の時だけ）：前の戦の場面の束を掴まない
function hideEmptyInst(scene) {
  const Z = _inst0;
  if (Z.scene !== scene || ++Z.n >= 30) {   // 場の上の二段だけを三十コマごとに拾い直す（数はコマごとに見る）
    Z.scene = scene; Z.n = 0; Z.list.length = 0;
    for (const a of scene.children) { if (a.isInstancedMesh) Z.list.push(a); for (const b of a.children) if (b.isInstancedMesh) Z.list.push(b); }
  }
  //   12/26 クラウド⑬（kaito の一番の禁止）：軽い大軍の束（armyU）は、数を描く時（onBeforeRender）に決め、体は数 0 のまま子の写し（world_lod.js lodSplit）で兵を描く事もある。
  //   ここで隠すと全軍の束が辿らず、数が 0 のまま戻らない（親を隠すと写しも消える）＝軍勢がまるごと画面から消えた（山中城の近づく試し）。軍の束は隠さない（全軍の束が層を外すので描きの呼びは増えない）。?k1226ei=0 で前
  for (const m of Z.list) if (m.visible && m.count === 0 && !(K1226EI && m.material?.userData?.armyU)) { m.visible = false; Z.hid.push(m); }
}
function draw(scene, fresh = false) {
  if (T7MIERU && game.battle?.scene === scene && game.battle.player) mieruTick(game.battle, camera, !!game.hud.introWaiting || !!game.deployment);
  if (T7KAO && game.hud.introWaiting && !game.deployment && game.battle?.scene === scene && game.battle.player) {
    const rt = game.battle, back = kaoBegin(rt, camera);
    if (back) { try { return draw0(scene, fresh); } finally { kaoEnd(rt, camera, back); } }
  }
  return draw0(scene, fresh);
}
function draw0(scene, fresh) {
  if (!APX.noinstz) hideEmptyInst(scene);
  try {
    if (!APX.simplemat && !APX.nosmoke) return drawScene(scene, fresh);
    try { probeDraw(scene, game.battle, APX); return drawScene(scene, fresh); } finally { restoreProbeDraw(); }
  } finally { for (const m of _inst0.hid) m.visible = true; _inst0.hid.length = 0; }
}
function drawScene(scene, fresh = false) {
  if (game.battle && game.battle.scene === scene) { const T = window.__apSc; if (T) { const t0 = performance.now(); sceneryCull(game.battle, camera); T['r.scenery'] += performance.now() - t0; } else sceneryCull(game.battle, camera); }   // 12/13 F18：autoplay の量り（__apSc）がある時だけ時間を足す   // iPhone：霧の先の動かない建物・置き物は描かない
  if (game.battle && game.battle.scene === scene) fieldCull(game.battle);   // 12/05 F18：場じゅう一つの動かない形を見える所だけ送る（全戦・一度だけ）
  // 支度の一画素・前の戦の描画先と切り抜きを、全ての戦で持ち越さない。
  renderer.setRenderTarget(null);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
  if (APX.nodraw) return;   // 実機の試し：描かずに輪だけ回す（外の時間が描きの待ちかを見る）
  // 実機の試し x_hide<n>：種類ごとに隠して前後比べ（1＝幟の束 2＝VAT の群集 3＝馬 4＝頭の部品 5＝建物と地面以外の動かない物）。札が変わった時だけ全体を見直す
  if (window.__hideK !== (APX.hide || 0)) { window.__hideK = APX.hide || 0; const k = window.__hideK; scene.traverse((o) => { const t = o.userData || {}; const hit = k === 1 ? o.name === 'noboriBatch' || t.noboriBatch : k === 2 ? o.isInstancedMesh && /vatCrowd/.test(o.name || o.material?.name || '') : k === 3 ? !!t.horseCandidate : k === 4 ? o.name === 'sock:Head' : false; if (hit) { o.visible = !k ? true : false; (window.__hid ||= new Set()).add(o); } }); if (!k && window.__hid) { for (const o of window.__hid) o.visible = true; window.__hid.clear(); } }
  if (fresh) scene.userData.singlePassFresh = true;
  singlePassLow(scene);
  if (game.battle && game.battle.scene === scene) noboriCull(camera, scene);
  // 設定を直接切り替えた場合も、低で前の画質の影を描き続けない。熱 3 は影を描かない
  heatStep();
  const shadowWorld = game.battle?.scene === scene ? game.battle.world : null;
  if (shadowWorld) shadowWorld.staticLight.update(renderer, game.battle.army.structs);
  // 空の球（半径94m）は本人に付いて動く。写真方式・見せ場のカメラで視点だけ本人から遠く離れると、球の中心から外れて
  // 雲の写真が片側へ引き伸ばされた筋に見えた（K096 稲葉山の見上げ）。描く時は空の中心をいつも視点に置く（跳びが出ないよう閾は設けない）
  if (shadowWorld?.sky) shadowWorld.sky.position.copy(camera.position);
  // 11/14 K073：重い戦（drawLow）の携帯は影を描かない。ここが drawLow を見ておらず、天王寺の実機で影の描き（n.callSh 17回）が毎コマ残っていた
  renderer.shadowMap.enabled = !!shadowWorld && !(window.__drawLow && MEM_TIGHT) && S.quality !== 'low' && heatLevel < 3 && !APX.noshadow && !(!MEM_TIGHT && pcqNoShadow());
  // 固定物の絵は更新しない。動く影だけ、熱が上がった時は二コマに一度描き直す。
  renderer.shadowMap.autoUpdate = false;
  //   かなり熱い（2）は三コマに一度（影は消さない。熱 3 で初めて切る）
  // 12/04 F19：戦の定義の tightShadowEvery（熱が無くても動く影を二コマに一度）は全戦から外した。昼に馬で駆けると影が一コマ遅れて見え、
  //   画質「高」に当たる（docs/status/f19_d15.md の 4.）。熱が上がった時（下）だけ間引く
  renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled && (backgroundHeat < 1 || ++heatFrame % (backgroundHeat >= 2 ? 3 : 2) === 0);
  // 戦の側が光を直接変えた後にも、全画質で同じ夜の散乱光を当てる。
  const nightWorld = game.battle && game.battle.world;
  let drawMeasure = null;
  const probe = game.measureDraw === true && game.battle?.def.fullDrawArea && nightWorld?.scene === scene;
  if (game.battle?.def.fullDrawArea && nightWorld?.scene === scene) {
    drawMeasure = game.battle.flags.saikaDraw || (game.battle.flags.saikaDraw = {});
    renderer.getViewport(_drawArea);
    drawMeasure.x = _drawArea.x; drawMeasure.y = _drawArea.y;
    drawMeasure.width = _drawArea.z; drawMeasure.height = _drawArea.w;
    drawMeasure.scissor = renderer.getScissorTest();
    drawMeasure.offscreen = !!renderer.getRenderTarget();
    drawMeasure.contextLost = renderer.getContext().isContextLost();
    drawMeasure.fresh = fresh; drawMeasure.t = game.battle.t;
    drawMeasure.hold = game.battle.holdPct || 0;
    drawMeasure.frames = (drawMeasure.frames || 0) + 1;
    // 影や一画素の明暗順応の範囲を、画面の描画へ残さない。
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
  }
  // 描く直前に測るので、速回し・直接描画も同じ値になる。
  // flags.drawView に地面・水面までの最小の隙間、めり込みの回数と補正量を残す。
  if (nightWorld && nightWorld.scene === scene && !game.battle.def.town && !game.photo && !game.deployment && !NAKA.cur) {
    const measure = game.battle.flags.drawView || (game.battle.flags.drawView = { groundGap: 0, waterGap: 0, interpolationGap: 0, lift: 0 });
    const beforeX = camera.position.x, beforeY = camera.position.y, beforeZ = camera.position.z;
    guardDrawCamera(nightWorld, camera, measure);
    // 通常の視点は更新時に判定済み。最後の補正で動いた時だけ屋根・壁を調べ直す。
    if (camera.position.x !== beforeX || camera.position.y !== beforeY || camera.position.z !== beforeZ) {
      game.battle.player.clearDrawBuildings(camera);
    }
  } else camera.updateMatrixWorld();
  // 夜の散乱光にも、視点切替後の行列を渡す。低画質も同じ順にする。
  const night = nightWorld && nightWorld.scene === scene ? nightWorld.prepareNight() : 0;
  // 10/30 明るさの下限：戦ごとに兵の補光を 0 にすると、黒漆の具足が昼でも黒く潰れていた（伊賀・鳥取・三方ヶ原）。
  //   通常は縁の照りが出ない強さ（0.4 未満）まで面の補光を残す。戦が明示的に零を指定した時は下限も掛けない。
  UNIT_NIGHT.value = nightWorld && nightWorld.scene === scene && nightWorld.def.unitNightScale !== 0 ? Math.max(UNIT_FILL_MIN, nightWorld.def.unitCloudFill ?? 0.35, night * (nightWorld.def.unitNightScale ?? 1)) : 0;
  UNIT_NIGHT_SKY.value = nightWorld && nightWorld.scene === scene ? night : 0;   // 11/19 手取川：漆の映す空を夜の深さで沈める
  { const f = scene.fog?.color, l = f ? f.r * .3 + f.g * .59 + f.b * .11 : 1; (globalThis.__nbDark ??= { value: 0 }).value = Math.max(0, Math.min(1, (.3 - l) / .2)); }   // 1/02 kaito2 T3：立てる幟の夜の暗さ（props.js noboriMaterial・?k2nobori=1）。暗い霧の戦だけ 1
  if (C2_ON) UNIT_BACKLIT.value = 1 + (C2F.value = nightWorld && nightWorld.scene === scene ? c2Fill(nightWorld, camera, night) : 0);   // 12/28 K1756 C2：夜と逆光の兵の補光
  UNIT_FIRE_METAL.value = nightWorld && nightWorld.scene === scene ? night * (nightWorld.def.nightMetalness ?? 0) : 0;
  FLAG_MOON.value = night;
  if (UNIT_NIGHT.value) UNIT_NIGHT_FOCUS.value.copy(game.battle.player.u.pos).applyMatrix4(camera.matrixWorldInverse).multiplyScalar(-1);
  // 画質「低」は明暗順応が無いので、夜の戦はほぼ真っ黒に沈んでいた（携帯の小さな画面で何も見えない）。夜だけ露出を上げて、月明かりの青い夜に
  if (!useFinish()) {
    const e0 = renderer.toneMappingExposure;
    // 昼の雨も、中・高の明暗順応（暗い絵を最大1.3倍）が無い分だけ少し持ち上げる
    const wr = nightWorld && nightWorld.scene === scene ? Math.min(1, nightWorld.rainLevel || 0) * (1 - night) : 0;
    // 夜の増感にも下限（箕作 0.45 のように下げすぎると、夜の兵が形ごと沈む）。夜らしい青さは空と光の色で保つ。
    renderer.toneMappingExposure = e0 * (1 + night * (night > 0 ? mk11NightK(nightWorld) : 1) * Math.min(NIGHT_EXPOSURE_MAX, Math.max(NIGHT_EXPOSURE_MIN, nightWorld?.def.lowNightExposure ?? 1.25))) * (1 + wr * 0.15) * (S.brightness || 1);
    const lifted = night > 0 && nightWorld.liftNightBackdrop && nightWorld.liftNightBackdrop(night, renderer.toneMappingExposure / (e0 * (S.brightness || 1)));
    if (F76KASUMI) kasumiDraw(renderer, scene, camera); else renderer.render(scene, camera);   // 12/28 F76 ?f76kasumi：霞の粒だけ半分の板に描いて重ねる（既定切）
    if (lifted) nightWorld.dropNightBackdrop();
    renderer.toneMappingExposure = e0;
    if (probe) { measureSaikaPixels(drawMeasure, 'rawDark'); drawMeasure.finishDark = drawMeasure.rawDark; game.measureDraw = false; }
    return;
  }
  const Q = QUALITY[S.quality] || QUALITY.high;
  // 画質「中」は画素を増やさないので、縁のぎざぎざを重ね描きで消す
  const ms = 2;   // 10/24：縁の重ね描きは 2 に（4 は絵を描く側が重い）   // 「高」も縁を滑らかに（895）
  if (!composer || composerMS !== ms) {
    disposeFinish();
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: ms });
    // 画質「高」は深さも絵として残す（接地の影・遠くのぼけ・動きのぶれ・光の筋・焦点に使う）。「中」は使わないので作らない（軽く）
    if (!ms) {
      rt.depthTexture = new THREE.DepthTexture(1, 1);
      rt.depthTexture.type = THREE.UnsignedIntType;
    }
    composer = new EffectComposer(renderer, rt);
    composerMS = ms;
    renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    // にじみ自身が縦横半分へ縮めるので、元の寸法を渡す。画面回転・倍率変更も同じ扱い。
    // 10/24 kaito：光のにじみ（UnrealBloomPass）はやめる。明るさの慣れ（AdaptPass）も composer へ入れず、明るさは一定
    bloomPass = null;
    adaptPass = new AdaptPass();
    finishPass = new FinishPass(!ms);
    composer.addPass(finishPass);
    // 作った時点で描画器の倍率を引き継いでいる。支度中も同じ大きさで二度作り直さない。
    composerRatio = renderer.getPixelRatio();
    composerWidth = Math.max(1, window.innerWidth); composerHeight = Math.max(1, window.innerHeight);
    composer.setSize(composerWidth, composerHeight);
    window.__post = { composer, renderPass, bloomPass, adaptPass, finishPass };   // 開発用：仕上げの段を一つずつ切って確かめる
  }
  const now = performance.now(), dt = lastDraw ? Math.min(0.25, (now - lastDraw) / 1000) : 1 / 60;
  if (fresh) { adaptPass.fresh = true; finishPass.prevVP = null; }
  lastDraw = now;
  const hi = true, U = finishPass.uniforms;
  { const A2 = adaptPass.mat.uniforms; U.uBloomK.value = 0; U.tBloom.value = null; A2.uBloomK.value = 0; A2.tBloom.value = null; }
  // 夜の戦は中・高でも沈みすぎて何も見えなかった（大河内の夜の雨が真っ黒）。月明かりで兵と地形の形が読める所まで上げる
  U.toneMappingExposure.value = renderer.toneMappingExposure * (1 + night * 0.7) * (S.brightness || 1);
  U.uNight.value = night;
  adaptPass.mat.uniforms.uNight.value = night;
  if (!RMm() && !(freezeT && window.__apx?.freeze)) U.uTime.value = (U.uTime.value + 1 / 60) % 1000;
  renderer.getDrawingBufferSize(U.uRes.value);
  // game.postOff：開発用。{ ao, dof, grade } を true にすると、その仕上げだけ切る（見比べ用）
  const off = game.postOff || { ao: APX.noao, dof: APX.nodof, rays: APX.norays };
  U.uAO.value = 0;   // 仕上げの接地影も描かない。足もとの丸い板はそのまま。
  U.uDof.value = 0;   // 10/24：深さを使うぼけは止める
  U.uGrade.value = off.grade ? 0 : 1;
  U.uBlur.value = 0;   // 10/24：動きのぶれは止める
  U.tAdapt.value = adaptPass.texture;
  adaptPass.dt = dt;
  U.uAuto.value = 0;   // 10/24：明るさは一定（慣れの段を描かない）
  const A = adaptPass.mat.uniforms; A.uNear.value = camera.near; A.uFar.value = camera.far;
  finishPass.setCamera(camera);
  // 光の筋：日が画面の前の方にある時だけ（画質「高」、動きを減らす設定では切る）
  const W = game.battle && game.battle.world;
  U.uSunK.value = 0;
  if (false && hi && W && W.sunOffset && !off.rays) {   // 10/24：光の筋は止める
    const sd = _dSd.copy(W.sunOffset).normalize();
    const fwd = camera.getWorldDirection(_dFw);
    const facing = fwd.dot(sd);
    if (facing > 0.05 && sd.y > -0.02) {
      const p = _dP.copy(camera.position).addScaledVector(sd, 400).project(camera);
      U.uSunUV.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
      U.uSunCol.value.copy(W.sun.color);
      U.uSunK.value = THREE.MathUtils.smoothstep(facing, 0.05, 0.6) * Math.min(1, W.sun.intensity / 2.2) * (1 - (W.rainLevel || 0));
    }
  }
  renderPass.scene = scene;
  // 同じ視点・霧・空・影で、仕上げ前後を九か所ずつ比べる。撮影の損ないとも区別できる。
  if (probe) {
    renderer.render(scene, camera);
    measureSaikaPixels(drawMeasure, 'rawDark');
    drawMeasure.exposure = renderer.toneMappingExposure;
    drawMeasure.fogFar = scene.fog?.far;
    drawMeasure.shadow = renderer.shadowMap.enabled;
  }
  composer.render();
  if (probe) { measureSaikaPixels(drawMeasure, 'finishDark'); game.measureDraw = false; }
}
const F76INTRO = /[?&]f76intro=1(&|$)/.test(location.search);   // 12/28 F76 K1226q：始めの札の間は後ろを一枚の絵に（下の loop）
let sizeDirty = false;   // キャンバスの大きさを変えて、まだ描き直していない（setSize は絵を消す）
// K1606（稲生の真っ黒・K1475 の係の発見）：止めている間は 3D を描き直さないので、その戦を一度も本当に描いていない時（止まったまま始まった・
//   描く力を失って同じ場で戻った）は黒いまま残る。一度描かれる（info.render.frame が進む）までは止まっていても描く。?k1606=0 で前
const K1606 = typeof location === 'undefined' || !/[?&]k1606=0(&|$)/.test(location.search);
let k1606B = null, k1606F = 0;
function resize() {
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  // 大きな Android 画面でも仕上げを含め同じ画素数に収める。
  // 12/07 追加最適化3 対策2：戦の始めに端末が少し熱い（iOS の熱の申告 1 以上）なら、その戦は一段軽い倍率で描き始める（戦の最中には変えない）。?earlyheat=0 で前のまま
  const warmAtStart = !/[?&]earlyheat=0/.test(location.search) && (window.__iosPowerState?.thermal ?? 0) >= 1 ? 1 : 0;
  const ratio = battleDrawRatio(w, h, MEM_TIGHT, Math.max(heatLevel, warmAtStart)) * (MEM_TIGHT ? 1 : pcqRatio() * pcHiRes(w, h));   // K314 パソコンの自動の段
  renderer.getSize(_drawSize);
  // 倍率だけの変更も一度で済ませる。setPixelRatio の中でも setSize が呼ばれるため、
  // 両方呼ぶと同じコマでキャンバスと仕上げの寸法更新が重複していた。
  if (_drawSize.x !== w || _drawSize.y !== h || renderer.getPixelRatio() !== ratio) {
    sizeDirty = true;
    renderer.setDrawingBufferSize(w, h, ratio);
  }
  if (composer) {
    if (composerRatio !== ratio) {
      composer.setPixelRatio(ratio);
      composerRatio = ratio;
    }
    if (composerWidth !== w || composerHeight !== h) {
      composer.setSize(w, h);
      composerWidth = w; composerHeight = h;
    }
  }
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
// 11/18 クラウド（iPhone の箱の点検）：iOS の WKWebView・Safari は回した直後の resize で innerWidth・innerHeight が古いままの事がある（縦の寸法のまま横に描いて引き伸ばされる）。
//   回した後と、画面の見える所（visualViewport）が変わった時に、少し待ってもう一度測る
window.addEventListener('orientationchange', () => { for (const ms of [120, 400]) setTimeout(resize, ms); });
window.visualViewport?.addEventListener('resize', () => setTimeout(resize, 60));
applyRenderSettings();

// 設定が変わったときに即時反映
function onSettings(key) {
  if (['fov', 'quality', 'drawDist', 'all'].includes(key)) applyRenderSettings();
  if ((key === 'quality' || key === 'all') && game.battle) game.battle.applyQuality();
  if (['volume', 'volSfx', 'volAmb', 'volMusic', 'all'].includes(key)) setVolume(S.volume);
  if (key === 'townMusic' || key === 'all') {
    townMusic(S.townMusic && game.inTown, game.battle?.def.season, game.inTown);
  }
  if (['voice', 'volume', 'volVoice', 'all'].includes(key) && (S.voice === 'off' || S.volume === 0 || S.volVoice === 0)) window.speechSynthesis?.cancel();
  if (key === 'heatFloor' || key === 'all') applyHeatFloor();
  game.hud.applySettings();
}

// ---------------- 入力 ----------------
// K363：戦の前に、途中の記録から続けるかを選ばせる札（選ばなければ最初から）。押せる所は 44px 以上・字は何が起きるか
function askResume(cp) {
  return new Promise((done) => {
    const d = document.createElement('dialog');
    d.className = 'battle-resume';
    // 11/27 K727（遊び手のメール：落ちた後の稲葉山が読み込み「約18秒」の所で止まり、十分たっても始まらない・再起動しても同じ）：
    //   この札は戦の支度の途中（読み込みの札 #loading の上）で出るのに z-index 60 で、#loading（70）の裏に隠れて押せず、
    //   支度が札の答えを永久に待っていた。途中の記録は localStorage に残るので、アプリを開き直しても同じ戦だけ毎回止まった。読み込みの札より上に出す
    d.style.cssText = 'position:fixed;margin:0;z-index:100;inset:0;margin:auto;background:var(--iro-sumi,#14120f);color:var(--iro-washi,#ece4d2);border:2px solid var(--iro-kin,#c2a25a);border-radius:8px;box-sizing:border-box;width:min(320px,calc(100vw - 24px));padding:14px;';
    const where = cp.label ? `「${cp.label}」の始めから` : '前にやめた段の始めから';
    d.innerHTML = '<h2 style="font-size:19px;margin:0 0 6px">前の途中の記録があります</h2>'
      + '<p style="font-size:15px;line-height:1.5;margin:0 0 10px"></p>'
      + '<div style="display:flex;flex-direction:column;gap:8px">'
      + '<button class="btn primary" data-fresh style="min-height:44px">最初から始める</button>'
      + '<button class="btn" data-cont style="min-height:44px">途中から続ける</button></div>';
    d.querySelector('p').textContent = `途中から続けると、${where}遊べます。`;
    const end = (v) => { d.close(); d.remove(); done(v); };
    d.querySelector('[data-fresh]').onclick = () => end(false);
    d.querySelector('[data-cont]').onclick = () => end(true);
    d.addEventListener('cancel', (e) => { e.preventDefault(); end(false); });
    document.body.appendChild(d); d.setAttribute('open', '');
    d.querySelector('[data-fresh]').focus({ preventScroll: true });
  });
}
const input = {
  keys: new Set(), edge: new Set(), dx: 0, dy: 0, touchDx: 0, touchDy: 0, wheel: 0,
  mouseL: false, mouseR: false, padL: false, padR: false, leftPressed: false, rightPressed: false,
  axis: null, lockPressed: false, quickCmd: null, runHeld: false,
  get left() { return this.mouseL || this.padL || this.phoneAim; },   // phoneAim＝K316② 携帯を鉄砲に構えている間（phone_sword.js）
  get right() { return this.mouseR || this.padR; },
  key(c) { return this.keys.has(c); },
  pressed(c) { return this.edge.has(c); },
  endFrame() { this.edge.clear(); this.dx = 0; this.dy = 0; this.touchDx = 0; this.touchDy = 0; this.wheel = 0; this.leftPressed = false; this.rightPressed = false; this.lockPressed = false; this.quickCmd = null; },
  // 11/12 kaito k15 play5 の6「W を押しても進まない時がある」：戦の途中の消去（一時停止・札・場面の切り替え）で、押したままの W/A/S/D まで消えていた。
  //   指で押している歩きの鍵（heldMove）は残す。窓を離れた・裏へ回った時は heldMove を先に空にするので消える。
  clear() { this.keys.clear(); for (const c of heldMove) this.keys.add(c); this.mouseL = this.mouseR = this.padL = this.padR = this.runHeld = this.guardHeld = this.phoneAim = false; this.axis = null; this.touchMoving = false; this.endFrame(); },
};
window.__input = input;   // K254：携帯の刀（phone_sword.js）が振りを入れる所
const GAME_KEYS = new Set(['AltLeft', 'AltRight', 'Enter', 'KeyP', 'KeyU', 'KeyB', 'BracketLeft', 'BracketRight', 'Tab', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'KeyM', 'KeyH', 'KeyG', 'KeyQ', 'KeyR', 'KeyT', 'KeyL', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyN', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'ShiftLeft', 'ShiftRight']);
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
// 11/3 kaito「Web で最初に遊んだ時、移動の操作が効かなかった」：陣立ての地図・開戦の札の間に押した W/A/S/D は、地図を閉じる・
//   札を閉じる合図に使われ、閉じる時の入力の消去（input.clear）で消えて、押したまま／一度押した歩きが始まらなかった。
//   指で押している歩きの鍵を別に覚え、地図・札が終わった所で入れ直す。
const heldMove = new Set();
function restoreHeldMove() { for (const c of heldMove) input.keys.add(c); }
window.addEventListener('keyup', (e) => { heldMove.delete(canonical(e.code)); }, true);
window.addEventListener('blur', () => heldMove.clear());
function movementKeydown(e) {
  const code = canonical(e.code);
  if (MOVE_KEYS.has(code) && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement || e.target.isContentEditable)) heldMove.add(code);
  if (!MOVE_KEYS.has(code) || !$('loading').hidden || !game.battle || game.townShop) return;
  // 名前の入力や設定の変更中は、文字や値の操作を保つ。
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement || e.target.isContentEditable) return;
  if (game.deployment) { e.preventDefault(); game.deployment.jump(); return; }
  if (game.hud.introWaiting) $('intro-go')?.click();
  if (game.paused || game.photo || isRtsOn(game.battle)) return;
  e.preventDefault();
  game.hud.padMode = false;
  if (!e.repeat) input.edge.add(code);
  input.keys.add(code);
}
window.addEventListener('keydown', movementKeydown, true);
window.addEventListener('keydown', (e) => {
  if (!$('loading').hidden) return;
  if (game.deployment) {
    if (['Enter', 'Space', 'Escape'].includes(e.code)) { e.preventDefault(); if (!e.repeat) game.deployment.jump(); }
    return;
  }
  if (e.target.closest?.('.word-help') && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); e.stopImmediatePropagation(); e.target.closest('.word-help').click(); return;
  }
  if (game.hud.introWaiting) { if (e.code === 'Escape') { e.preventDefault(); setPause(true, USER); } return; }
  if (e.target.closest?.('#hud button, #hud summary, #hud [role=button], #hud [role=menuitem], #choice h5, .battle-retry button')) return;
  if (!game.battle || game.townShop) return;   // 城下の店の札を開いている間は、札の画面が鍵を使う
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement || e.target.isContentEditable) return;
  const code = canonical(e.code);
  if (GAME_KEYS.has(e.code) || GAME_KEYS.has(code)) e.preventDefault();
  if (code === null) return;
  if (simpleControls(game.battle) && ['KeyP', 'KeyL', 'KeyB', 'KeyU'].includes(code)) return;
  // 攻城などの上空視点（rts.js）：Tab で三人称と切り替え。開いている間は号令・武器・移動の鍵を通さない
  if (rtsAvailable(game.battle)) {
    if (code === 'Tab') { if (!e.repeat) toggleRts(game.battle); return; }
    if (isRtsOn(game.battle) && code !== 'Escape') return;
  }
  // 写真モード中は P で戻る
  if (game.photo) { if (code === 'KeyP' && !e.repeat) togglePhoto(); else if (!e.repeat) photoKey(e.code); input.keys.add(code); return; }
  if (e.code === 'KeyH' && !e.repeat) { toggleHelp(); return; }
  if (e.code === 'F1') { e.preventDefault(); game.hud.toggleCheat(); return; }
  // ポインタロックが使えない環境では Esc で一時停止
  // 軍議の間は時が止まったまま（game.paused が真のまま）なので、一時停止の札が出ているかで開け閉めを決める
  if (e.code === 'Escape' && !locked && !game.helpOpen) {
    if (game.gungiOn ? $('pause').hidden : !game.paused) setPause(true, USER);
    else resumePlay();
    return;
  }
  // 一時停止中の R は止めた所から続ける（R は馬の乗り降りの鍵。一からやり直さない。kaito 11/3 BK6）
  if (game.paused && code === 'KeyR' && !e.repeat) { if (!game.helpOpen && !locked) resumePlay(); return; }
  if (game.paused) return;
  game.hud.padMode = false;
  if (!e.repeat) input.edge.add(code);
  input.keys.add(code);
  if (code === 'KeyM' && !e.repeat) toggleBigMap();
  if (code === 'KeyL' && !e.repeat) game.hud.toggleLog();
  if (code === 'KeyB' && !e.repeat) game.hud.cycleMinimap();
  if (code === 'KeyU' && !e.repeat) { game.hud.root.classList.toggle('photo'); }
  if (code === 'KeyP' && !e.repeat) togglePhoto();
  if (code === 'Enter' && !e.repeat) game.battle.skip();
});
window.addEventListener('keyup', (e) => { const c = canonical(e.code); if (c) input.keys.delete(c); }, true);
window.addEventListener('blur', () => input.clear());
let locked = false;
// 12/18 PC の遊び手の意見（真っ白で操作できない・カメラがずっと回る・操作していないのに動く）の共通の直し。?k1218pc=0 で前の通り
const K1860LOCK = !/[?&]k1860=0(&|$)/.test(location.search);
const K1218PC_URL = !/[?&]k1218pc=0\b/.test(location.search), K1218PC_ON = /[?&]k1218pc=1\b/.test(location.search);
// 12/18 交互の測り（reports/rec/ab1218）で三木だけ中央値が +30%（揺れの内と見られるが決まりにより）：三木は ?k1218pc=1 の時だけ入れる
const K1218PC_OFF = new Set(['miki']);
const k1218On = () => K1218PC_URL && (K1218PC_ON || !(game.battle && K1218PC_OFF.has(BATTLES[game.battle.index]?.id)));
let unlockAt = -1e9;   // 捕まえが外れた時刻（Chrome は外れて約1秒は捕まえ直しを断る。その断りで noLock にしない）
let edgeX = null;   // ポインタロックが無い時のカーソルの横位置（端で回り続けるため）
function requestLock(force) {
  // 軍議の間は捕まえない（城を回す・札を押すのにマウスが要る）。攻め始めの釦だけは force で捕まえる
  if (usesTouchControls() || game.hud.introWaiting || game.noLock || (game.gungiOn && !force) || !canvas.requestPointerLock) return;
  autoTry = false;
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { if (!(k1218On() && performance.now() - unlockAt < 2500)) game.noLock = true; }); } catch (err) { game.noLock = true; }
}
// 出陣の釦を押した時（その押した勢いのうちに）マウスを捕まえる。だめでも noLock にはせず、下に小さな案内を出すだけ
// （しくじりは Promise と pointerlockerror の両方で届くことがあるので、次に自分で捕まえに行くまで「自動の試み」の印を残す）
let autoTry = false;
// K1886（12/31 乙）：城下・国元は固定中だと釦（出陣・止める・ホーム）が押せないので、自分では固定しない（画面を一押しすれば固定する）。?k1886=0 で前
const K1886TL = !/[?&]k1886=0(&|$)/.test(globalThis.location?.search || '');
function autoLock() {
  if (K1886TL && game.inTown) { if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* 放せなくても進む */ } return; }
  if (usesTouchControls() || game.hud.introWaiting || game.noLock || locked || !canvas.requestPointerLock) return;
  autoTry = true;
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { if (game.battle) lockHint(true); }); } catch (err) { /* 案内を出すだけ */ }
}
// 戦を始める：マウスを捕まえていれば（捕まえられない環境でも）そのまま始める。捕まえ損ねたら案内だけ出して始める
function beginPlay(afterView = false) {
  // 全部の戦の始めに、真上から見た陣立ての地図を五秒ほど流して今のカメラへ降りる（intro_map.js。kaito 11/3）
  // 11/6 crit_inou（kaito 五-4）：稲生も布陣図を出す（前は稲生だけ省いていた）
  // 途中から続ける時（battle_checkpoint.js）は布陣図を出さない（kaito 11/9 天王寺「また最初からかと思う」）
  if (!afterView && game.battle && !isNorender() && !game.battle.resumeCp && !game.battle.resumedFrom) {
    game.paused = true;
    game.hud.show(false);
    lockHint(false);
    const viewingBattle = game.battle, viewBegan = performance.now();
    const view = introMap(viewingBattle, camera, () => {
      if (viewingBattle.startTiming) viewingBattle.startTiming.deploymentMs = Math.round(performance.now() - viewBegan);
      game.deployment = null;
      input.clear(); input.endFrame(); input.axis = null; input.padL = input.padR = false;
      restoreHeldMove();
      game.hud.show(true);
      beginPlay(true);
    });
    if (view) {
      game.deployment = view;
      $('cine').classList.remove('on');
      $('pause').hidden = true;
      if (document.exitPointerLock && locked) document.exitPointerLock();
      return;
    }
    game.hud.show(true);
  }
  game.starting = false;
  setPause(false);
  if (game.battle) game.battle.begunAt = performance.now();
  if (game.battle) seedBattleShapes(game.battle);   // 12/12 クラウドし：後から足す持ち物を先に置き、戦の途中の最適化の取り消しの山を無くす（shape_seed.js・?k1212ss=0 で前）
  // 黒いチカチカ対策：場面が変わるたび、前の場面の明るさを引きずらず目の慣れをやり直す
  if (adaptPass) adaptPass.fresh = true;
  // 開戦の見出し（3.5秒）と重ならないよう、その後に出す
  if (!game.noLock && !locked) setTimeout(() => { if (game.battle && !game.hud.introWaiting && !game.noLock && !locked) lockHint(true); }, 4200);
}
// 画面の上寄りの小さな案内「クリックすると、マウスで見回せます」（下に出すと最初の台詞の字幕に重なる。大きな一時停止の画面にはしない）
function lockHint(on) {
  // 字の案内は出さない（kaito 10/23「字は一切使わない」）。押せばそのまま見回しと攻撃が始まる。
  on = false;
  // 初陣はピンと敵印だけで案内する。指の画面にもマウスの説明を重ねない。
  if (game.paused || game.helpOpen || !$('loading').hidden || game.battle?.def.missionStyle === 'lesson' || game.battle?.def.missionStyle === 'raid' || isTouch) on = false;
  let el = document.getElementById('lockhint');
  if (on && !el) {
    el = document.createElement('div');
    el.id = 'lockhint';
    el.setAttribute('role', 'status');
    el.textContent = '押すと、手元の操作器で見回せます';
    el.style.cssText = 'position:fixed;left:50%;top:24%;transform:translateX(-50%);z-index:30;pointer-events:none;padding:8px 16px;background:rgba(var(--iro-sumi-c,20,18,15),.86);color:var(--washi,var(--iro-washi,#ece4d2));border:1px solid var(--line,rgba(var(--iro-washi-c,236,228,210),.16));border-radius:4px;font-size:14px;line-height:1.5;letter-spacing:.06em;white-space:nowrap';
    document.body.appendChild(el);
  }
  if (el) el.hidden = !on;
}
canvas.addEventListener('mousedown', (e) => {
  // 指から届く互換のマウス通知で捕捉や二重の攻撃を始めない。
  if (e.sourceCapabilities?.firesTouchEvents || usesTouchControls()) return;
  if (!game.battle || game.paused) return;
  if (isRtsOn(game.battle)) return;
  initAudio();
  // ロックに一度しくじって noLock になっても、押すたびにもう一度捕まえに行く（成功すれば元の見回しに戻る。しくじれば押した動作はそのまま通す）
  if (game.noLock && !locked && canvas.requestPointerLock && !(game.hud.introWaiting)) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* そのまま続ける */ } }
  if (!locked && !game.noLock) {
    requestLock();
    // 初陣では、見回しを始める一押しも攻撃へ通す。接敵後も空振りに見せない。
    if (game.battle.def.missionStyle !== 'lesson') return;
  }
  if (e.button === 0) { input.mouseL = true; input.leftPressed = true; }
  if (e.button === 2) input.mouseR = true;   // 右のボタンを押している間は守る（kaito 11/1 M）
});
window.addEventListener('mouseup', (e) => { if (e.button === 0) input.mouseL = false; if (e.button === 2) input.mouseR = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { if (game.battle && !game.paused) { input.wheel += e.deltaY; e.preventDefault(); } }, { passive: false });
window.addEventListener('mousemove', (e) => {
  if (!game.battle || game.paused) return;
  if (isRtsOn(game.battle)) return;
  // ポインタロックが使えない環境ではマウス移動をそのまま視点に使う
  edgeX = e.clientX;
  if (locked || game.noLock || document.pointerLockElement === canvas) { input.dx += e.movementX || 0; input.dy += e.movementY || 0; if (Math.abs(e.movementX) > 2) game.hud.padMode = false; }
});
// 戦の途中でページを閉じようとしたら確かめる
// 戦の途中だけ「離れますか」を聞く（城下は戻るたびに保存してあるので聞かない）
window.addEventListener('risshin-hint-save-failed', () => notice('！ 手ほどきの記録を保存できませんでした。次に開くと説明が出直すことがあります'));
window.addEventListener('音が使えない', () => notice('音を出せませんでした。画面を押して、音の設定を確かめてください。台詞は字幕で読めます'));
window.addEventListener('beforeunload', (e) => { if (!window.__memReloading && game.battle && !game.battle.over && !(game.battle.def && game.battle.def.town)) { e.preventDefault(); e.returnValue = ''; } });
// 思わぬ不具合が起きたら知らせる
// 戦の途中で不具合が起きた時の知らせ（携帯と PC で同じ文。中断の札から立て直せる）
function crashNotice() { setPause(true, USER); }
function preparationError(type, message, source) {
  if (!window.__autoplay && !new URLSearchParams(location.search).has('autoplay')) return;
  const errors = window.__preparationErrors ||= [];
  errors.push({ type, at: new Date().toISOString(), ms: Math.round(performance.now()), battle: window.__loadTimes?.battle, phase: window.__loadTimes?.phase, message: String(message).slice(0, 500), source: String(source || '').slice(0, 500) });
  if (errors.length > 32) errors.shift();
  window.dispatchEvent(new Event('risshin-preparation-progress'));
}
window.addEventListener('error', (e) => {
  preparationError('window.onerror', e.message || e.error, `${e.filename || ''}:${e.lineno || 0}:${e.colno || 0}`);
  if (!game.battle) return;
  // ResizeObserver の「届けきれなかった」は害の無い知らせ。遊ぶ人に「問題が起きました」を出さない（10/11 木津川口で出た）
  if (/ResizeObserver loop/.test(e.message || '')) return;
  // 拡張機能や自動の操作の道具が差し込んだ字の失敗（よその出所・中身の見えない「Script error.」）は、ゲームの不具合として出さない（11/2 Lancers の自動で遊んだ人の「不具合が起きていました」）
  if (e.filename && !e.filename.startsWith(location.origin)) return;
  if (!e.filename && /^Script error\.?$/.test(e.message || '')) return;
  console.error(e.error || e.message);
  reportBug(e.message, `${(e.filename || '').split('/').pop()}:${e.lineno}`);
});
window.addEventListener('unhandledrejection', (e) => {
  preparationError('unhandledrejection', e.reason?.message || e.reason, e.reason?.stack);
  if (!game.battle) return;
  const r = e.reason;
  console.error(r);
  reportBug(String((r && r.message) || r), ((r && r.stack) || '').split('\n')[1] || '待ちの失敗');
});
let escAt = -1e9;
window.addEventListener('keydown', (e) => { if (e.code === 'Escape') escAt = performance.now(); }, true);
document.addEventListener('pointerlockchange', () => {
  const wasLocked = locked;
  locked = document.pointerLockElement === canvas;
  if (locked) { autoTry = false; lockHint(false); game.noLock = false; edgeX = null; }
  else if (wasLocked && k1218On()) { unlockAt = performance.now(); edgeX = null; }
  // 軍議の間（城を回して見る・始めの寄せ）は、マウスを放しても捕まえても一時停止の札を出し入れしない
  if (game.gungiOn || game.deployment || game.hud.introWaiting) return;
  // マウスの捕まえが外れただけでは止めない（Windows の Chrome で勝手に外れ、すぐ「一時中断」になって遊べなかった。Lancers 10/24）。
  // 自分で Esc を押して外した時だけ止める。外れた後は、画面をクリックすればまた捕まえる。
  if (!usesTouchControls() && wasLocked && !locked && performance.now() - escAt < 400 && !game.noLock && game.battle && !game.battle.over && !game.helpOpen && !game.mapOpen && !game.townShop) setPause(true, USER);
  // K694：遊んでいる間に捕まえ直しただけ（再開の後の最初の押し）なら止めの解き（input.clear）をしない。押している左の鍵まで消えて、構えが切れていた
  if (locked && !game.battleFault && (game.paused || game.pendingIntro)) setPause(false);
});
document.addEventListener('pointerlockerror', () => { if (autoTry) { autoTry = false; if (game.battle) lockHint(true); return; } if (k1218On() && performance.now() - unlockAt < 2500) return; game.noLock = true; });
// 12/18：カーソルが窓の外へ出た・窓を離れた時は、端に押し当てた回りを止める（外へ出た時の最後の位置が端のままで、カメラが回り続けていた）
if (K1218PC_URL) {
  document.addEventListener('mouseout', (e) => { if (k1218On() && !e.relatedTarget) edgeX = null; });
  window.addEventListener('blur', () => { if (k1218On()) edgeX = null; });
}
// 別のタブに移ったら止める
document.addEventListener('visibilitychange', () => {
  if (ldPlan && document.hidden) ldPlan.hidden = true;
  duck(document.hidden);
  if (document.hidden) { heldMove.clear(); input.clear(); window.speechSynthesis?.cancel(); if (k1218On()) edgeX = null; }
  if (document.hidden && game.battle && !game.battle.over && !game.battle.def?.pvpNet) setPause(true);   // 二人の対戦は止めない（相手の時は進む。cloud-26 11/21）
});
// iPhone・iPad のアプリ（ios/ の GameView.swift）から：裏へ回る・電話・コントロールセンターを開いた（false）／戻った（true）
// 戦は一時停止（戻ったら札の「再開する」で続ける）。城下を歩いている時は、その場で保存もする
window.__iosActive = (on) => {
  duck(!on);
  if (on) return;
  if (ldPlan) ldPlan.hidden = true;
  heldMove.clear(); input.clear(); window.speechSynthesis?.cancel();
  const b = game.battle;
  if (b && !b.over && !game.paused && !b.def?.pvpNet) setPause(true);   // 二人の対戦は止めない
  if (b && b.def.town && game.G) { try { save(game.G); } catch (e) { /* 書けなくても続ける */ } }
};
// 端末が熱い（thermal 1＝少し・2＝かなり・3＝とても）・低電力モード：段階的に軽くする（兵の数と密度は変えない。設定には書かない）。
//   少し熱い時と中央値の上がりは、遠い判断・煙・影の更新だけを軽くする。
//   iPhone の描画倍率は平常 1.25・かなり熱い 0.9・とても熱い 0.75。仕上げと影は既存の設定で切ったまま。
//   上がる時はすぐ、下がる時は一段ずつ（30 秒おき）。熱 3 のまま森部の乱戦を描くと GPU process ごと切られていた（10/20）
window.__heat = () => ({ level: heatLevel, target: heatTarget, background: backgroundHeat,
  beforeMs: heatWatch.before * 1000, recentMs: heatWatch.after * 1000, rise: heatWatch.rise });   // 確かめ用
function heatStep() {
  if (!MEM_TIGHT || APX.noheat || APX.noheatstep) return;   // 自動計測専用 x_noheat：熱の段を動かさない（熱で落ちる件の切り分け）   // 保存された軽量設定でも、パソコンの解像度・光・影は下げない。
  const now = performance.now();
  let lv = heatLevel;
  if (heatTarget > lv) lv = heatTarget;
  else if (heatTarget < lv && now - heatChangedAt > 30000) lv -= 1;
  if (lv === heatLevel) return;
  heatLevel = lv; heatChangedAt = now; window.__heatLevel = F12CAMD_H ? 0 : lv;
  syncBackgroundHeat();
  powerCap = lv >= 2 ? 30 : 0;
  if (lv < 2) { if (composer && !useFinish()) { /* 仕上げは次の draw が作り直す */ } }
  else disposeFinish();   // 仕上げの的（半精度・MSAA 4・約 25MB）も返す
  powerScale = MEM_TIGHT ? HEAT_SCALE[lv] : lv < 2 ? 1 : lv === 2 ? 0.75 : 0.6;
  // 戦の最中に描く画素の大きさを変えない（実機 iPhone 16 Pro で、熱の段2へ上がった約1分後に WebContent が落ちた。倍率は次の戦の始めに効く）
  if (!game.battle) applyRenderSettings();
  if (lv >= 2 && !powerTold && game.battle) { powerTold = true; notice('端末が熱くなってきたので、描き込みを軽くしました'); }
  if (lv < 2) powerTold = false;
}
window.__iosPower = (o) => {
  const t = Number.isInteger(o?.thermal) && o.thermal >= 0 && o.thermal <= 3 ? o.thermal : null;
  const low = !!o?.lowPower;
  window.__iosPowerState = { thermal: t, lowPower: low };   // 自動計測より先に届いた実機の熱も引き継ぐ
  if (t !== null) { if ((t >= 1) !== (iosThermal >= 1) && !game.battle) setTimeout(applyRenderSettings, 0); iosThermal = t; if (t === 0) heatWatch.reset(); }   // 対策2：次の戦の始めの倍率へ
  iosHeat = Math.max(iosThermal, low ? 2 : 0);
  // 少し熱い段は裏の仕事だけを減らす。近くの兵・甲冑・描画倍率は保つ。
  heatTarget = Math.max(iosHeat >= 2 ? iosHeat : 0, S.heatFloor || 0);
  heatStep();
  syncBackgroundHeat();
};
let iosHeat = 0, iosThermal = 0;
// 軽く遊ぶ段（設定の「軽く遊ぶ」・落ちた後の札）：熱の段をこの段から始める
function applyHeatFloor() { heatTarget = Math.max(iosHeat >= 2 ? iosHeat : 0, Math.min(3, S.heatFloor || 0)); heatChangedAt = -1e9; heatStep(); }

// 戦術マップ：開いている間はマウスを放し、クリックで組を向かわせる
function toggleBigMap() {
  // 信長で遊ぶ時は、味方の全部の隊を動かす「軍配の図」（gunbai.js）を開く
  // 足軽大将から（ladderStep 2 以上）は、自分の組と預かった隊を動かす小さな軍配（gunbai.js の M.own）
  if (game.battle && (game.battle.lord || cmdTier(game.battle) >= 2 || (game.G && ladderStep(game.G) >= 2))) {
    const open = toggleGunbai(game.battle);
    game.mapOpen = game.cmdMap = open;
    if (open && locked && document.exitPointerLock) document.exitPointerLock();
    return;
  }
  game.hud.toggleMap();
  game.mapOpen = game.hud.bigmap;
  if (game.mapOpen && locked && document.exitPointerLock) document.exitPointerLock();
  if (!game.mapOpen && !game.noLock) requestLock();
}
setGunbaiHooks({ onClose: () => { game.mapOpen = game.cmdMap = false; if (game.battle && !game.noLock) requestLock(); } });
$('bigmap').addEventListener('click', (e) => {
  if (!game.battle) return;
  const pt = game.hud.mapToWorld($('bigmap'), e.clientX, e.clientY);
  game.battle.commandMoveTo(pt);
});
$('bigmap').addEventListener('wheel', (e) => { e.preventDefault(); game.hud.zoomBigmap(e.deltaY); }, { passive: false });
// 写真モードではホイールで画角
canvas.addEventListener('wheel', (e) => { if (!game.photo) return; camera.fov = Math.max(20, Math.min(90, camera.fov + e.deltaY * 0.02)); camera.updateProjectionMatrix(); }, { passive: true });

// 写真モード：時を止め、HUDを消して自由に視点を動かす
const FILTERS = ['', 'sepia(.55) contrast(1.05)', 'grayscale(1) contrast(1.25) brightness(1.05)', 'saturate(1.3) sepia(.2) hue-rotate(-10deg) brightness(1.05)'];
const FILTER_NAMES = ['そのまま', '古い絵巻', '墨絵', '夕映え'];
function photoUi() {
  const ph = game.photo;
  const el = $('photoui');
  // 触る画面では字の案内を出さず、丸い印（撮る・戻る）だけ（photo_share.js）
  el.hidden = !ph || isTouchLd();
  if (ph && !el.hidden) el.innerHTML = `<b>写真方式</b>　${K('forward')}${K('left')}${K('back')}${K('right')} 移動・空白／${K('attack')} 上下・手元の操作器 見回す・回し車 画角<br>1〜4 色合い（いま：${FILTER_NAMES[ph.filter]}）・H 自分を隠す・G 構図の線・K 撮る・P 戻る`;
}
// force：一時停止の「写真を撮る」から。初めの三戦でも、止めた札から入る時は使える。
function togglePhoto(force = false) {
  if (simpleControls(game.battle) && !force && !game.photo) return;
  if (!game.battle) return;
  if (game.photo) {
    game.photo.touch?.dispose();
    game.photo = null; game.hud.root.classList.remove('photo'); canvas.style.filter = ''; document.querySelector('.photogrid')?.remove();
    if (game.battle) game.battle.player.u.mesh.visible = true;
    camera.fov = Math.min(S.fov, 54); camera.updateProjectionMatrix();
    photoUi(); notice('写真方式を終えました'); return;
  }
  const c = camera.position;
  game.photo = { x: c.x, y: c.y, z: c.z, yaw: game.battle.player.yaw, pitch: game.battle.player.pitch, filter: 0 };
  if (isTouchLd()) game.photo.touch = photoTouch(game.photo, photoShoot, () => togglePhoto());
  game.hud.root.classList.add('photo');
  photoUi();
}
// 写真モードの操作（色合い・自分を隠す・構図の線・撮る）
function photoKey(code) {
  const ph = game.photo;
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
  if (i >= 0) { ph.filter = i; canvas.style.filter = FILTERS[i]; photoUi(); }
  if (code === 'KeyH') { const m = game.battle.player.u.mesh; m.visible = !m.visible; }
  if (code === 'KeyG') { const g = document.querySelector('.photogrid'); if (g) g.remove(); else { const d = document.createElement('div'); d.className = 'photogrid'; document.body.appendChild(d); } }
  if (code === 'KeyK') photoShoot();
}
// 撮る：今の絵に色合いを焼き込み、共有の小窓（写真に保存）へ。使えない所では絵を出して長押しで保存。
function photoShoot() {
  const ph = game.photo;
  if (!ph || !game.battle) return;
  renderer.render(game.battle.scene, camera);
  const shot = photoBlob(renderer.domElement, FILTERS[ph.filter]);
  sfx('ui');
  shot.then((s) => photoShare(s));
}
function updatePhoto(dt) {
  const ph = game.photo;
  ph.yaw -= input.dx * 0.0024 * S.sens;
  ph.pitch = Math.max(-1.3, Math.min(1.2, ph.pitch - input.dy * 0.0022 * S.sens));
  const fx = Math.sin(ph.yaw), fz = Math.cos(ph.yaw);
  const sp = (input.key('ShiftLeft') ? 12 : 5) * dt;
  if (input.key('KeyW')) { ph.x += fx * sp; ph.z += fz * sp; }
  if (input.key('KeyS')) { ph.x -= fx * sp; ph.z -= fz * sp; }
  if (input.key('KeyA')) { ph.x += Math.cos(ph.yaw) * sp; ph.z -= Math.sin(ph.yaw) * sp; }
  if (input.key('KeyD')) { ph.x -= Math.cos(ph.yaw) * sp; ph.z += Math.sin(ph.yaw) * sp; }
  if (input.axis === padAxis) {   // ゲームパッドの左スティックでも写真の目が動く（キーの WASD と同じ）
    const ax = padAxis.x, ay = -padAxis.y;
    ph.x += (fx * ay + Math.cos(ph.yaw) * -ax) * sp; ph.z += (fz * ay + Math.sin(ph.yaw) * ax) * sp;
  }
  if (input.key('Space')) ph.y += sp;
  if (input.key('KeyC')) ph.y -= sp;
  ph.y = Math.max(game.battle.world.heightAt(ph.x, ph.z) + 0.4, ph.y);
  camera.position.set(ph.x, ph.y, ph.z);
  // 11/19 K365 クラウド38：写真の画面は時が止まり兵の更新（units.js の旗の目の所）が走らない。本人の所のままだと、目の前の旗を逃がす決まり
  //   （units_flags.js uFlagFocus）で寄って撮った味方の指物が消えた。目の所を本人の所にして、写真では旗を逃がさない
  FLAG_FOCUS.value.copy(camera.position);
  const cp = Math.cos(ph.pitch);
  camera.lookAt(ph.x + Math.sin(ph.yaw) * cp, ph.y + Math.sin(ph.pitch), ph.z + Math.cos(ph.yaw) * cp);
}

// ---------------- ゲームパッド ----------------
const padPrev = [];
// 12/18 PC の意見「カメラがずっと回る・操作していないのに動く」：パソコンには操作器として名乗る別の機器（ハンドル・足踏み・一部の音の機器）があり、
//   軸が真ん中でない所で止まっている物がある（-1 や 1 のまま）。つないだ時の軸を休みの値として覚え、釦を押すか、軸が休みから大きく動くまでは使わない。
//   使う時も、休みの値が端に張り付いた軸は数えない。?k1218pc=0 で前の通り
const padRest = new Map();
function padLive(p) {
  let r = padRest.get(p.index);
  if (!r || r.id !== p.id) { r = { id: p.id, axes: p.axes.map((v) => v || 0), live: false }; padRest.set(p.index, r); }
  if (!r.live && (p.buttons.some((x) => x.pressed) || p.axes.some((v, i) => Math.abs((v || 0) - r.axes[i]) > 0.5))) r.live = true;
  return r.live;
}
function padAx(gp, i) {
  const v = gp.axes[i] || 0;
  if (!k1218On()) return v;
  const r = padRest.get(gp.index), rest = r ? r.axes[i] || 0 : 0;
  return Math.abs(rest) > 0.5 ? 0 : v;
}
let padRun = false;
const padAxis = { x: 0, y: 0 };
function pollPad() {
  // Q3：コマの速さで変わらないよう、30fps の一コマ分（1/30秒）を 1 として時間で掛ける（60fps でも 30fps と同じ速さで回る）
  const nowPad = performance.now(), kPad = Math.max(0.25, Math.min(3, (nowPad - (pollPad.t || nowPad - 33.3)) / 33.3)); pollPad.t = nowPad;
  // ポインタロックが使えない時（noLock）は、カーソルが画面の端に着いてもそこで止まらず、端に押し当てている間は向きが回り続ける（左右とも360度向ける）
  if (game.noLock && !locked && game.battle && !game.paused && !isRtsOn(game.battle) && edgeX !== null && !isTouchLd()) {
    const w = window.innerWidth || 1, m = Math.min(48, w * 0.04);
    if (edgeX <= m) input.dx -= 9 * kPad * (1 + (m - edgeX) / m);
    else if (edgeX >= w - 1 - m) input.dx += 9 * kPad * (1 + (edgeX - (w - 1 - m)) / m);
  }
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null;
  for (const p of pads) if (p && p.connected && (!k1218On() || padLive(p))) { gp = p; break; }
  if (!gp) { if (input.axis === padAxis) input.axis = null; input.padL = input.padR = false; return; }
  const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v);
  const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
  const edge = (i) => b(i) && !padPrev[i];
  if (game.deployment) {
    if (edge(0) || edge(9)) game.deployment.jump();
    gp.buttons.forEach((bt, i) => { padPrev[i] = bt.pressed; });
    return;
  }
  // 戦の外（タイトル・城下・評価）と一時停止中は、十字キーで釦を選び A で押す
  const menuOpen = !game.battle || game.paused;
  if (menuOpen) {
    const root = glossaryDialog() || (!$('pause').hidden ? $('pause') : $('screen'));
    const items = [...root.querySelectorAll('button:not([disabled]), input, select, textarea, summary')].filter((e) => e.offsetParent !== null);
    if (items.length) {
      let idx = items.indexOf(document.activeElement);
      const move = (d) => { idx = idx < 0 ? 0 : (idx + d + items.length) % items.length; items[idx].focus({ preventScroll: true }); items[idx].scrollIntoView({ inline: 'nearest', block: 'nearest' }); sfx('hover'); };
      if (edge(13) || edge(15)) move(1);
      if (edge(12) || edge(14)) move(-1);
      if (edge(0) && document.activeElement && items.includes(document.activeElement)) document.activeElement.click();
      if (edge(1)) { if (glossaryDialog()) root.close(); else { const back = root.querySelector('#st-close, #help-close, #pm-resume, #go-no, #nc-no'); if (back) back.click(); } }
    }
  }
  if (edge(9)) { if (glossaryDialog()) glossaryDialog().close(); else if (game.battle && !game.battle.over) setPause(game.gungiOn ? $('pause').hidden : !game.paused); }
  if (!game.paused && game.battle) {
    padAxis.x = dz(padAx(gp, 0)); padAxis.y = dz(padAx(gp, 1));
    if (!input.touchMoving) input.axis = padAxis;
    input.dx += dz(padAx(gp, 2)) * 16 * S.padSens * kPad;
    input.dy += dz(padAx(gp, 3)) * 11 * S.padSens * kPad;
    input.padL = b(7) || b(5);
    if (edge(7) || edge(5)) input.leftPressed = true;
    if (gp.buttons.some((x) => x.pressed) || Math.hypot(input.axis.x, input.axis.y) > 0.3) { game.hud.padMode = true; game.pad = gp; }
    const map = { 2: 'KeyE', 3: 'Tab', 4: 'KeyF' };
    // Y は押している間も「Tab を押している」ことにする（長押しで号令の輪）
    if (b(3)) input.keys.add('Tab'); else if (padPrev[3]) input.keys.delete('Tab');
    for (const [i, code] of Object.entries(map)) if (edge(+i)) input.edge.add(code);
    const dpad = { 12: 'follow', 14: 'hold', 15: 'attack', 13: 'retreat' };
    for (const [i, id] of Object.entries(dpad)) if (edge(+i)) input.quickCmd = id;
    if (edge(10)) padRun = !padRun;
    if (!input.touchMoving) input.runHeld = padRun && Math.hypot(padAxis.x, padAxis.y) > 0.2;
    if (!input.runHeld && Math.hypot(padAxis.x, padAxis.y) < 0.2) padRun = false;
    // Steam・Q3：右スティック押し込み＝写真（キーの P）。写真の中は A＝撮る・B＝終える・LB/RB＝色合いを前後・Back＝構図の線・Y＝自分を隠す
    if (edge(11)) togglePhoto();
    else if (game.photo) {
      if (edge(0)) photoShoot();
      if (edge(1)) togglePhoto();
      if (edge(4) || edge(5)) { const ph = game.photo; ph.filter = (ph.filter + (edge(5) ? 1 : 3)) % 4; canvas.style.filter = FILTERS[ph.filter]; photoUi(); }
      if (edge(8)) photoKey('KeyG');
      if (edge(3)) photoKey('KeyH');
    } else if (edge(1)) input.edge.add('KeyR');   // B＝馬に乗る・降りる（キーの R）
    if (edge(8) && !game.photo) toggleBigMap();   // 922：キーの M と同じ道（信長の軍配・mapOpen もそろう）
  }
  gp.buttons.forEach((bt, i) => { padPrev[i] = bt.pressed; });
}
window.addEventListener('gamepadconnected', () => notice('手持ち操作器をつなぎました'));

// ---------------- 一時停止 ----------------
function resumePlay() {
  const b = game.battle;
  if (b && game.battleFault === b) {
    let recovered = false;
    try { recovered = b.resumeFault !== game.lastError?.split('\n戦：')[0] && recoverBattle(b); }
    catch (e) { console.error(e); }
    // 復元自身が失敗しても、閉じられない札と壊れた戦を残さない。
    if (!recovered) {
      // 11/9 kaito 天王寺 K046「再開で戦の前の話に戻る」：立て直せない時も、戦の前の話（読み込みの物語・開戦の札）は出さず、
      //   今の段の始まりから続ける（段の保存を書いてから組み直す。布陣図・開戦の札は途中からの時は出ない）
      try { writeCheckpoint(b); } catch (e) { /* 書けなければ段の保存のまま */ }
      game.G = JSON.parse(game.snapshot || 'null') || game.G;
      game.storyShownFor = b.index;
      game.startBattle(b.index);
      return;
    }
    b.resumeFault = game.lastError?.split('\n戦：')[0];
    game.battleFault = null;
    game.lastError = null;
  }
  game.starting = false;
  // 再開はマウスの捕捉を待たない。次に戦場を押した時に捕捉できる。
  if (!locked) game.noLock = true;
  setPause(false);
}
// 遊ぶ人が自分で止めた（Esc・用語・手引き）・不具合の知らせ。始まりの間の止めの見送り（下）を通さない
const USER = { user: true };
function setPause(on, opts = null) {
  if (!$('loading').hidden) { input.clear(); return; }
  // 城下から出陣すると、毎回いきなり一時停止の札が出た（kaito 11/2 W・iPad／アプリ）。読み込みが明けて戦が動き出した直後の三秒は、
  //   頁の入れ替え（読み込み直し・作り直し）の後に届く「裏へ回った」の知らせや、読み込みの札を押した指の遅れた押し（止める・戦の進行の釦）で止めない。
  //   本当に裏へ回った時（document.hidden）と、自分で止めた時（USER）は今までどおり止める
  const b0 = game.battle;
  // K1382：稲光の最中に止めると、光が引く前に時が止まり、画面が白く光ったまま残った。止める時は光を消す
  if (on && b0?.world?.flashT > 0 && !(globalThis.__k71off && globalThis.__k71off('k1382'))) { const W = b0.world; W.flashT = 0; if (W.skyMat) W.skyMat.uniforms.flash.value = 0; if (W.hemi && W.baseHemi) W.hemi.intensity = W.baseHemi; if (W.boltFlashOn) { W.hemi.color.copy(W.hemiCol0); W.boltFlashOn = false; } if (W.bolt) W.bolt.visible = false; }
  if (on && b0 && !opts?.user && !document.hidden && b0.begunAt && performance.now() - b0.begunAt < 3000) { input.clear(); return; }
  if (game.deployment) { input.clear(); return; }
  // 一時停止の札は戦の中だけ。ホーム・本陣・題など、画面（#screen）が前に出ている間は開かず、残っていれば閉じる（BI）
  if (on && (!game.battle || !$('screen').hidden)) { $('pause').hidden = true; input.clear(); return; }
  // 軍議（gungi.js）の間は、札を閉じても時は止めたまま（軍議の下で戦が動き出し、カメラが自分の目へ戻るのを防ぐ）
  game.paused = on || !!game.gungiOn;
  try { game.battle?.player?.pauseRanged?.(); } catch (e) { /* 本人がまだ無い時は何もしない */ }   // K694：止めた時・戻った時に押しかけの引き金を捨てる（全戦共通）
  if (on) lockHint(false);
  if (on && window.speechSynthesis) speechSynthesis.cancel();
  if (!on && game.pendingIntro && game.battle) { const f = game.pendingIntro; game.pendingIntro = null; f(); }
  const el = $('pause');
  el.hidden = !on;
  input.clear();
  // review_ledger G（さかなaca「急にメニューが出て戦に戻れない」12/27 立身）：マウスを捕まえたまま札が出ると（不具合の札・止まった時の立て直しなど、Esc を通らずに開いた時）、
  //   矢印が消えたままで押した所が戦場へ行き、「再開する」が押せなかった。札を開く時は皆ここで捕捉を外す（呼ぶ側ごとに外していた八か所を一つに。?rv1227lock=0 で前）
  if (on && locked && document.exitPointerLock && !(globalThis.__k71off && globalThis.__k71off('rv1227lock'))) document.exitPointerLock();
  if (on && game.battle) {
    const b = game.battle;
    pauseMenu(el, {
      settingsOnly: !!opts?.settings,
      error: game.lastError,
      hud: game.hud,
      battle: b,
      town: !!b.def.town,
      home: !!b.def.onlineQuit || !!game.trialReturn || !!game.homeSaved() || !!(game.G && !game.G.lord && !game.G.practice && !b.def.dojo),   // K215 kaito 11/9「一時停止から出る先は題の画面でなくホーム」
      title: game.starting ? `${b.def.title || BATTLES[b.index].name}　押して開始` : '一時停止',
      objectives: b.objectives, merit: b.tracker.total(), time: b.t, lines: b.tracker.lines(), difficulty: b.D.name,
      resume: resumePlay,
      help: () => { toggleHelp(); },
      // 写真の場面：戦を止めたまま、カメラを自由に動かして撮る（kaito 11/1）
      photo: b.def.town ? null : () => { setPause(false); togglePhoto(true); },
      onSettings,
      // 城攻めの型を使う筋書きの戦（稲葉山など）は地図の城攻めではないので、地図の写し（mapSnap）が無い時は戦の前の写しに戻す
      // 城下を歩いている時：やり直しは町に入り直し、タイトルへは保存してから
      // 戦の途中の保存：ここで書く（続ける時はこの段の始まりから。体力と討った将は今のまま）
      // 11/17 K363：戦を選び直すと必ず最初から始める（途中の保存は使わない）ので、「ここで保存」の釦は出さない（押しても続きから遊べず、紛らわしい）
      saveHere: null,
      retry: b.def.town ? () => game.startTown() : () => { clearCheckpoint(b); const fromMap = b.def.mapCastle && b.def.mapInfo && game.mapSnap; game.G = JSON.parse(game.snapshot) || game.G; if (fromMap) game.startMapBattle(b.def.mapInfo, true); else game.startBattle(b.index); },
      title2: b.def.town ? () => { save(game.G); game.base(); } : () => { const snap = (b.def.mapCastle && game.mapSnap) || game.snapshot; const G0 = snap ? JSON.parse(snap) : null; if (G0 && !game.trialReturn) { game.G = G0; save(game.G); } game.homeFromBattle(); },
    });
    silence();
    // メニューの外側をクリックしても再開できる
    el.onclick = (e) => { if (e.target === el) resumePlay(); };
  }
}
setGlossaryBeforeOpen(() => {
  input.clear();
  if (game.battle && !game.paused && !game.battle.over) {
    setPause(true, USER);
    if (document.exitPointerLock && locked) document.exitPointerLock();
  }
});
function toggleHelp() {
  game.helpOpen = !game.helpOpen;
  helpOverlay(game.helpOpen);
  input.clear();
  if (game.helpOpen) {
    lockHint(false);
    game.paused = true;
    $('pause').hidden = true;
    if (document.exitPointerLock && locked) document.exitPointerLock();
    const c = document.getElementById('help-close');
    if (c) c.onclick = () => toggleHelp();
  } else if (game.noLock) setPause(false);
  else setPause(true, USER);
}

// ---------------- 進行 ----------------
const STORY_BY = {
  nagashino: [
    (G) => ({ year: '天正三年（1575）五月　三河', title: '長篠城', text: [
      '甲斐の武田勝頼が一万五千の兵で三河へ攻め入り、寒狭川と宇連川の合わさる崖の上の城――長篠城を囲んだ。',
      '城を守るのは、武田から徳川へ寝返った若い城主・奥平信昌と、わずか五百の兵。',
      `その中に、名もなき足軽がひとり――${G.name}。`,
    ], button: '城の守りにつく' }),
    (G) => ({ year: '天正三年五月十四日　夜', title: '強右衛門', text: [
      '兵糧蔵を焼かれ、城は幾日も持たない。奥平信昌は、岡崎の家康へ後詰を願う使いを出すと決めた。',
      '名乗り出たのは、足軽の鳥居強右衛門。夜の闇にまぎれ、川に潜って武田の囲みをくぐるという。',
      `崖の下の川べりまで強右衛門を送った${G.name}に、信昌が命じる。「囲みの外まで供をせよ。見つかるな」`,
    ], button: '川へ入る' }),
    (G) => ({ year: '天正三年五月二十日　夜', title: '鳶ヶ巣山', text: [
      '織田信長と徳川家康の後詰が設楽原に着いた。軍議の席で、酒井忠次が進み出る。「長篠城を囲む鳶ヶ巣山の砦を、夜のうちに背から突きましょう」',
      '信長はその場では退けたが、夜になって忠次を呼び、自らの鉄砲衆を付けて送り出した。',
      `長篠城を抜けてきた${G.name}は、${RANKS[G.rank].name}として五人を預かり、その別働隊の中にいた。`,
    ], button: '夜の山へ' }),
    (G) => ({ year: '天正三年五月二十一日　朝', title: '長篠・設楽原の戦い', text: [
      '鳶ヶ巣山の砦が落ち、武田は背を断たれた。勝頼は退かず、前へ出ることを選んだ。',
      '連吾川の西、設楽原。川に沿って南北に長く、三重の馬防柵が結われている。鉄砲はその内に並ぶ。',
      G.rank === 0 ? `その柵の内に、槍を立てる徳川の足軽がひとり――${G.name}。` : `鳶ヶ巣山から駆け戻った${G.name}は、${RANKS[G.rank].name}として組を率い、大久保忠世の手で柵の内に立つ。`,
    ], button: '柵の内へ' }),
    (G) => ({ year: '天正三年（1575）八月　遠江', title: '諏訪原城', text: [
      '長篠で宿将の多くを失い、武田家中は揺れていた。家康はこの機を逃さず、遠江へ攻め入る。',
      '狙うは大井川を見下ろす台地の山城、諏訪原城。丸い馬出と三日月の堀に守られた、武田の遠江の要である。',
      `${G.name}は${RANKS[G.rank].name}として、城攻めの先手に加わった。`,
    ], button: '城を囲む' }),
  ],
};
const TIPS_BATTLE_BY = {
  nagashino: [
    `塀の内から槍で突け。兵糧蔵の火は${isTouch ? '「取る」を長押しして' : ' E を長押しして'}消せ。夜は強右衛門を川まで送り出せ`,
    '松明の扇に入らず、流れに身を沈めて下れ。走れば足音で気づかれる。鳴子の縄は番の目がそれた隙に切れ',
    '声を立てずに山を進み、法螺の合図で一斉にかかれ。木戸が破れるまでは矢の届かぬ控え場で待ち、砦は一つずつ落とせ',
    '柵の外へは出ず、柵に取り付いた敵を隙間から槍で突け。山県・内藤・真田の三つの寄せを凌げば勝頼は退く。追い討ちの下知があれば虎口から打って出よ',
    '丸馬出から打って出る敵を受け止め、門が破れたら組をまとめて本曲輪へ押し込め',
  ],
};
// 長篠のほかの三つの筋書き（今は幕開けの一戦ずつ）
STORY_BY.nobunaga_hoi = [
  (G) => ({ year: '元亀元年（1570）四月　越前', title: '金ヶ崎', text: [
    '織田信長は三万の兵で越前へ攻め入り、朝倉方の手筒山城と金ヶ崎城を落とした。一乗谷まで、あと一息。',
    'そこへ思いもよらぬ知らせが届く。妹・お市の夫、北近江の浅井長政が朝倉方についた――前に朝倉、後ろに浅井。',
    `信長はわずかな供で京へ逃れ、金ヶ崎には殿（しんがり）が残る。木下藤吉郎（のちの羽柴秀吉）の手に、名もなき足軽がひとり――${G.name}。`,
  ], button: '殿につく' }),
  (G) => ({ year: '元亀元年（1570）六月　近江', title: '姉川', text: [
    '越前の朝倉を攻めた信長は、義弟・浅井長政の裏切りにあい、金ヶ崎から命からがら京へ逃れた。',
    'ふた月の後、信長は徳川家康と共に近江へ攻め入る。浅井・朝倉は姉川の北に陣を布いた。川を挟んで、西の瀬に徳川と朝倉、東に織田と浅井。',
    `織田の幾重もの段の中、森可成の手に、名もなき足軽がひとり――${G.name}。`,
  ], button: '川原へ' }),
  (G) => ({ year: '元亀二年（1571）九月　近江', title: '比叡山', text: [
    '姉川の後も、浅井・朝倉は屈しなかった。前の年の秋、比叡山延暦寺は両家の兵を山にかくまい、織田勢は志賀で足止めされた。',
    '信長は延暦寺に、味方せぬならせめて中立を、と求めたが、山は応じなかった。そして九月、織田勢三万が坂本に集まる。',
    `明智光秀の手に、${G.rank ? `${RANKS[G.rank].name}となった` : '足軽の'}${G.name}がいた。`,
  ], button: '山道へ' }),
];
STORY_BY.sekigahara = [
  (G) => ({ year: '慶長五年（1600）九月十五日　美濃', title: '関ヶ原', text: [
    '太閤の死から二年。石田三成は毛利輝元を大将に立てて兵を挙げ、徳川家康は会津から軍を返した。東軍七万余、西軍八万余が、美濃の関ヶ原に集まる。',
    '夜来の雨が上がり、谷は深い朝霧に沈んでいる。南の松尾山には小早川秀秋の一万五千。東西どちらにつくのか、誰にも分からない。',
    `東軍の藤堂高虎の手に、名もなき足軽がひとり――${G.name}。`,
  ], button: '霧の中へ' }),
];
STORY_BY.osaka = [
  (G) => ({ year: '慶長十九年（1614）十二月　摂津', title: '真田丸', text: [
    '方広寺の鐘の銘をきっかけに、徳川と豊臣は手切れとなった。大坂城には浪人が集まり、徳川の大軍がそのまわりを埋めている。',
    '城の南、守りの薄い所に、真田信繁（幸村）が出丸を築いた。空堀と柵と櫓に鉄砲を並べた砦――のちに人は、それを真田丸と呼んだ。',
    `その正面に陣を構える前田利光の手に、${G.rank ? `${RANKS[G.rank].name}として組を率いる` : '名もなき足軽の'}${G.name}がいた。`,
  ], button: '篠山へ' }),
  (G) => ({ year: '慶長二十年（1615）五月六日　河内', title: '道明寺', text: [
    '冬の陣の和睦で、大坂城の堀は埋められた。裸の城では守れない。豊臣方は城を出て、大和から来る徳川勢を迎え撃つと決めた。',
    '先手の後藤又兵衛は、夜のうちに石川を渡って小松山に登った。続くはずの真田・毛利の兵は、濃い霧の中でまだ見えない。',
    `大和口の先手、水野勝成の手に、${G.rank ? `${RANKS[G.rank].name}として組を率いる` : '名もなき足軽の'}${G.name}がいた。`,
  ], button: '霧の中へ' }),
];
TIPS_BATTLE_BY.nobunaga_hoi = ['殿は勝つ戦ではなく退く戦。備を離れて追わず、「退け」の下知が出たら次の備へ走れ', '下知があるまで川を渡らず、森の備で槍を揃えて浅井を受け止めよ。下知が出たら浅い瀬を北へ渡れ', '門を破る組を守れ。刃向かう僧兵とだけ戦い、逃げる僧や里の者は追うな'];
// 豊臣編は戦の id で引く（まだ表の無い戦は決まりの札）。三1：場所と行いだけ
(TIPS_BATTLE_BY.toyotomi ||= {}).t03b_nagakute = '三河への道の徳川の番所を焼き、白山林で信吉様の陣を守る。檜ヶ根・仏ヶ根を経て細ヶ根の堀様の旗まで退く';
TIPS_BATTLE_BY.sekigahara = ['霧の中では藤堂の旗から離れるな。小早川が動いたら大谷勢を押し、島津の殿を崩せ'];
TIPS_BATTLE_BY.osaka = ['篠山の頂から真田丸の正面へ寄せ、次は西へ回り込む。柵の前の詰まりを捌いて柵を破り、攻撃中止の後は味方を竹束の陣へ退かせる','霧の中は水野の旗から離れるな。又兵衛の駆け下りは槍を揃えて受けよ。薄田の新手は瀬で止め、石川は渡るな'];
// 徳川編の秘密の戦（淀の野）は国持大名の総大将なので、上役の下知の決まりの札にしない（三1：場所と行いだけ）
(TIPS_BATTLE_BY.tokugawa ||= {}).k16_secret = '旗本を連れて京街道の土手を北へ押し、陣幕の口から入って床几の家康のもとへ届き、戦を終わらせる';
// 終幕（静かな城下・docs/finale_spec_1109.md）：戦は無い。字は少なく
TIPS_BATTLE_BY.tokugawa.k17_shuumaku = '城下を歩き、古い具足と槍に触れ、寺の墓に手を合わせ、丘から城下を見る';
(STORY_BY.tokugawa ||= {}).k17_shuumaku = (G) => ({ year: '数年後　春', title: '静かな城下', text: [
  '淀の野から、数年が過ぎた。',
  '市には商人の声がし、子どもが通りを走る。もう誰も、戦の支度をしていない。',
  `白髪の${G.name}は、具足を脱ぎ、城下を歩く。`,
], button: '城下を歩く' });
// 河田・米野：戦の中身（川を渡って米野と新加納を破る）と合う札と話（「下知を待て」の決まりの札にしない。11/6 kaito の目）
TIPS_BATTLE_BY.tokugawa.k02_kawada = '河田の浅瀬で木曽川の二筋を渡り、北岸の柵の木造勢を退かせ、米野村と新加納の砦の織田勢を破る';
(STORY_BY.tokugawa ||= {}).k02_kawada = (G) => ({ year: '慶長五年（1600）八月二十二日　尾張・河田', title: '河田の渡し', text: [
  '会津へ向かっていた東軍は、石田三成の挙兵を聞いて引き返し、清洲の城に集まった。美濃の岐阜城には、信長の孫の織田秀信が西軍について籠もっている。',
  '岐阜へ入るには、まず木曽川を越えねばならない。池田照政・浅野幸長らは上の河田の渡しから、福島正則らは下の尾越から渡ると決まった。',
  `夜明け前の河田の河原に、${RANKS[G.rank].name}として組を率いる${G.name}がいた。北の岸には、木瓜の旗と鉄砲が並んでいる。`,
], button: '河原へ出る' });
// 豊臣編の山崎・賤ヶ岳：「戦いの前の話を読む」が一行だけ（kaito 11/3 夜 AW「話が空」・台帳 K140）。戦の中身と同じ流れで短く
(STORY_BY.toyotomi ||= {}).t01_yamazaki = (G) => ({ year: '天正十年（1582）六月十三日　山城・山崎', title: '山崎', text: [
  '本能寺で信長様が討たれた。その報せは、備中高松の城を囲む羽柴秀吉の陣へ届いた。',
  '秀吉は毛利と和を結び、すぐに兵を返した。雨の中を夜も駆け、京へ近づくほど味方の旗は増えていった。',
  '明智光秀は、天王山と淀川の間の狭い野に陣を敷いて待つ。前には円明寺川が流れている。',
  `${RANKS[G.rank].name}の${G.name}も、泥にまみれて山崎の野へ着いた。`,
], button: '山崎の野へ出る' });
(STORY_BY.toyotomi ||= {}).t02_shizugatake = (G) => ({ year: '天正十一年（1583）四月二十日　近江・賤ヶ岳', title: '賤ヶ岳', text: [
  '信長様の後を争い、羽柴秀吉と柴田勝家は、余呉湖のまわりの山に砦を築いて睨み合った。',
  '秀吉は美濃へ出ていて、陣にいない。大岩山の砦は中川清秀、岩崎山は高山右近が守る。',
  '北の行市山には、柴田方の佐久間盛政がいる。鬼玄蕃と呼ばれる、恐ろしい武将だ。',
  `夜明け前、${G.name}は砦をつなぐ山道で見張りに立っていた。`,
], button: '山道へ出る' });
TIPS_BATTLE_BY.tokugawa.k14_yao_wakae = '南の八尾で長宗我部の横の備を突き破り、長瀬川の堤の伏せ槍を退け、使番の知らせで北の若江へ戻り、内藤・山口の隊を追い払い、堤の木村重成を討つ';
// 戦の並びは筋書きの「作り終えた戦」で変わるので、物語の札と心得は戦の id で引く
const IDS_BY = {
  nagashino: ['nagashinojo', 'sune', 'tobinosu', 'shitaragahara', 'suwahara'],
  nobunaga_hoi: ['kanegasaki', 'anegawa', 'hieizan'],
  sekigahara: ['sekigahara'],
  osaka: ['sanadamaru', 'domyoji'],
};
const idxIn = (i) => { const ids = IDS_BY[scenarioKey()]; return ids ? ids.indexOf(BATTLES[i].id) : i; };
// 織田家編のように戦の id で引く表（配列でない物）はそのまま id で。どちらにも無い戦（これから足す戦）は決まりの札
const byId = (tbl, i) => (tbl && !Array.isArray(tbl) && BATTLES[i] ? tbl[BATTLES[i].id] : undefined);
const storyOf = (i) => byId(STORY_BY[scenarioKey()], i) || (Array.isArray(STORY_BY[scenarioKey()]) && STORY_BY[scenarioKey()][idxIn(i)]) || ((G) => ({ year: BATTLES[i].year, title: BATTLES[i].name.replace(/の戦い$/, ''), text: [`${G.name}は${RANKS[G.rank].name}として、${String(BATTLES[i].place || BATTLES[i].name || '').replace(/の戦い$/, '').replace(/へ$/, '').trim() || '次の戦場'}へ向かう。`], button: '出陣' }));
const tipOf = (i) => byId(TIPS_BATTLE_BY[scenarioKey()], i) || (Array.isArray(TIPS_BATTLE_BY[scenarioKey()]) && TIPS_BATTLE_BY[scenarioKey()][idxIn(i)]) || firstGoalTip(i);
// 決まりの心得は右上の①と同じ言い方（「下知を待つ」は使わない。三1・11/6 共通の係・言葉）
function firstGoalTip(i) { const st = STAGES[BATTLES[i]?.id]; const g = st && st.find((x) => typeof x?.[0] === 'string' && x[0] !== '練習'); return g ? g[0] : firstGoalText(BATTLES[i]?.id) || ownGoalText(BTm?.defById?.(BATTLES[i]?.id) || BATTLES[i]) || '組頭と共に、この戦の目標を一つずつ果たせ'; }
// 11/19 k365-cloud-48：豊臣・徳川編の戦は右上の目標を def.goals5 に持つ。出陣の札の目的もその一つ目と同じ言い方にする（どの戦も同じ決まり文句だった）
function ownGoalText(def) { try { const L = typeof def?.goals5 === 'function' ? def.goals5(null) : null; const g = L && L.find((x) => x && typeof x.text === 'string' && x.text); return g ? g.text : ''; } catch (e) { return ''; } }
STORY_BY.okehazama = [
  (G) => ({ year: '永禄三年（1560）五月　尾張', title: '桶狭間', text: [
    '駿河・遠江・三河を治める今川義元が、二万を超える大軍で尾張へ攻め入った。',
    '迎え撃つ織田の兵は、二千に足らぬ。',
    '信長は敦盛を舞い、わずかな供と清洲の館を出た。',
    `その中に、名もなき足軽がひとり――${G.name}。`,
  ], button: '中島砦へ' }),
  (G) => ({ year: '翌年　永禄四年（1561）五月　美濃', title: '森部', text: [
    '美濃の斎藤義龍が急死した。信長はその機を逃さず、美濃へ兵を出す。',
    `桶狭間で働いた${G.name}は、組頭源八の槍組の足軽として出陣する。楡俣川を渡り、向こう岸の畦で組の列に付け。`,
  ], button: '出陣' }),
  (G) => ({ year: '五年後　永禄九年（1566）九月　美濃', title: '墨俣（武功夜話の伝え）', text: [
    '美濃攻めは難航していた。長良川の西岸、墨俣に砦を築く――その普請を任されたのは、木下藤吉郎という男であった。',
    `小競り合いを重ねた${G.name}は、${RANKS[G.rank].name}として${RANKS[G.rank].squad}人の組を率い、砦の守りにつく。`,
  ], button: '墨俣へ' }),
];

const TIPS = [
  '桶狭間では、信長が「首は取るな、討ち捨てにせよ」と命じたと『信長公記』は伝えています。',
  '敵足軽を倒すだけでは戦功に上限があります。任務・救援・側面攻撃のほうが大きな手柄です。',
  '士気が尽きた部隊は崩れて逃げ出します。横や後ろから突くと士気が大きく下がります。',
  `${K('lock')}で敵を狙い定めると、乱戦でも相手を見失いません。`,
  '深追いは「勝手な追撃」として減点されます。上官の言う線を越えないように。',
  '合印は組の旗印です。戦場で自分の後ろに並ぶ旗が、出世の証になります。',
  '森部の戦い（1561年）では、斎藤方の日比野下野守・長井甲斐守らが討ち取られました。',
  '墨俣の「一夜城」は伝承の色が濃い話です。このゲームでは「墨俣の砦普請」として扱っています。',
  '突く時は、敵へ向いて一度押すだけ。間合いを保ちましょう。',
  '生き残った部下は古参になり、次の戦で強くなります。城下の「組」で名簿を見られます。',
  '敵の武将が近くにいると、画面下に名前と体力が出ます。',
  '敵は正面からの突きを防ぎます。少し横へ回り、隙を突きましょう。',
  '「組の稽古」で部下全員の練度を上げられます（城下ごとに一度）。',
  '組頭（侍）を討つと、その部隊は混乱し、士気も大きく下がります。',
  '散開した組は矢に当たりにくく、縦陣は移動が速くなります。',
  '設定で釦割り当て・字と札の大きさ・色覚に配慮した配色を変えられます。',
  ...ADDITIONAL_TIPS,
];

// この戦の心得（物語の幕間に添える）
// 心得は一行で。キーの字は書かず、割り当てが変わっても困らない言い方に（長押しの物は EK() で出す）
TIPS_BATTLE_BY.okehazama = ['列を離れず合図を待て。首は取らず、本陣の旗本は味方と囲んで崩せ', '五人を指示地点に揃え、法螺貝を待ってから横腹を突け', '柵の内から槍で突け。二の手では南の門から出て荷駄を迎えよ'];
const EK = () => (isTouch ? '「取る」の長押し' : `${K('use')} の長押し`);

// ---------------- 織田家編：物語の札と心得（戦の id で引く。戦を足したら、ここにも一つ足す） ----------------
// 年・場所と約百六十字の要点を先に見せ、背景と心得は畳む。持ち場は遊びの復元を含む。
STORY_BY.oda = {
  inou: () => ({ battleId: 'inou', compact: true, boss: '隊長', year: "弘治二年（1556）八月二十四日　尾張・稲生", title: "稲生", sides: '味方：織田信長　敵：織田信勝（信行）方・柴田勝家・林美作守', text: [
    "父の信秀が亡くなり、尾張の織田家は割れた。家老の柴田勝家と林兄弟は、信長の弟の信勝を立てて背いた。あなたは名も無い足軽の一人。稲生村の街道で隊長について進み、稲生原で林勢を押し返せ。柴田勢が寄せたら名塚砦へ退き、信長の下知で味方と向き直れ。追撃を止める下知が出たら、稲生原の戦の跡を歩く。",
    "『信長公記』は、信長方七百足らず、柴田勢千・林勢七百と記す。信長の大声で柴田の兵が逃げ、美作守は信長が自ら討った。兵の配置と寄せ口、名塚の砦の形は遊びの補い。",
  ], button: "稲生の野へ進む" }),
  okehazama: () => ({ battleId: 'okehazama', compact: true, boss: '織田方の上役', year: "永禄三年（1560）五月十九日　尾張・桶狭間", title: "桶狭間", text: [
    "信長は敦盛を舞い、わずかな供と清洲の館を出た。あなたは織田の槍の足軽。中島砦から進んだ谷の出口で、組頭の下知を聞く。空が晴れ、合図が出たら味方の旗に続け。道の守りを崩し、本陣の幕の口へ寄せる。義元の旗本を味方と崩せ。討取りの後、組と谷を抜ければ任務達成。首取りに足を止めるな。",
    "昼までに丸根・鷲津を落とした今川は優勢だった。義元のねらいは国境の城を助けることだったと見る説がある。『信長公記』に背後への迂回は記されない。雨は信長勢の接近後に降り、攻めたのは空が晴れてから。主人公の持ち場と組の働きは、遊びのための補い。",
  ], button: "組の持ち場へ進む" }),
  moribe: () => ({ battleId: 'moribe', compact: true, boss: '織田方の上役', year: "永禄四年（1561）五月　美濃・森部", title: "森部", text: [
    "斎藤義龍の急死から三日。織田信長が美濃へ進み、墨俣から出た斎藤勢と森部でぶつかる。あなたは組頭源八の槍組の足軽。雨の楡俣川を腿までつかって渡り、向こう岸の畦で組の列に付け。法螺貝が鳴ったら前備に続いて斎藤の先手を押し、長い槍の押し合いを支える。長井・日比野の旗本へ攻め入り、墨俣へ退く殿を討ち破れば勝ち。",
    "信長公記は雨中の楡俣川渡河と長い槍戦、長井・日比野らの討死を伝える。細かな布陣や浅瀬は遊びの補い。",
  ], button: "森部へ出陣する" }),
  sunomata: () => ({ battleId: 'sunomata', compact: true, year: "永禄九年（1566）九月の伝承　美濃・墨俣", title: "墨俣築城防衛", text: [
    "岸の舟着きで材木を受ける人足を守り、南門を通って砦まで戻れ。続いて北と西の柵を守り、川からの上陸にも備える。三の手を退け、伏兵と西の柵の外で寄せ大将の最後の攻撃を退けよ。",
    "斎藤方は北と西から三度寄せ、舟でも川から上がって来る。人足が柵を仕上げる間、砦を守れ。寄せ手を退ければ、藤吉郎の砦は美濃攻めの足場になる。",
  ], button: "砦の守りにつく" }),
  inabayama: () => ({ battleId: 'inabayama', compact: true, year: "永禄十年（1567）　美濃・稲葉山城", title: "稲葉山城", text: [
    "西美濃三人衆が織田に付き、斎藤龍興の稲葉山城は孤立した。強い風の日、信長は井口の町に火を放ち、翌日に鹿垣で城を囲む。",
    "あなたは木下藤吉郎の手の足軽。町に火を放ち、打って出た城兵を退け、逃げる城兵に続いて七曲りを登る。",
  ], button: "戦いを始める" }),
  mitsukuri: () => ({ battleId: 'mitsukuri', compact: true, year: "永禄十一年（1568）九月十二日　近江・箕作城", title: "箕作城", text: [
    "足利義昭を京へ送る織田信長の前に、六角義賢・義治の城々が立ちはだかる。あなたは木下藤吉郎の手。申の刻に坂を登って三の郭を取る。日が暮れたら松明を灯し、二の丸の木戸へ詰める。打って出た城兵を討ち、続いて二の丸へ入り、夜半に本丸へ旗を立てる。",
    "箕作城は六角の本城・観音寺城を支える城。箕作城が夜のうちに落ちると、六角父子は観音寺城を捨てて甲賀へ退いた。信長公記は「申の刻より夜に入り攻め落とす」と書く。",
  ], button: "箕作山へ進む" }),
  okawachi: () => ({ battleId: 'okawachi', compact: true, year: "永禄十二年（1569）九月　伊勢・大河内城", title: "大河内城", text: [
    "織田信長が北畠具教・具房の大河内城を囲む。あなたは丹羽長秀の手で攻め口と退路を守る。九月八日の夜攻めは雨で鉄砲が使えず、押し返される。坂道を守って南の陣へ退き、兵糧の道を封じて和睦まで囲みを保てば勝ち。無理な総攻めはしない。",
    // 11/8 critic60 大河内（五1）：作りの断り（遊びでは〜）を遊ぶ人に見せない
    "夜攻めの後も囲みは一月余り続き、信長の子を北畠の養子にする和睦へ進んだ。",
  ], button: "大河内へ出陣する" }),
  kanegasaki: () => ({ battleId: 'kanegasaki', compact: true, year: "元亀元年（1570）四月　越前・金ヶ崎", title: "金ヶ崎", text: [
    "金ヶ崎の城は開いた。木ノ芽峠を越える支度の織田勢に、浅井の離反が届く。信長は朽木を越えて京へ退き、木下藤吉郎・池田勝正・明智光秀が殿（しんがり）に残る。あなたは木下の手。三つの備で朝倉の追手を止めながら、若狭への道へ退く。",
    "信長公記と一色藤長書状に拠る。三つの備の場所、笙の川の橋、狭路での徳川の加勢（地元の伝え）は遊びの復元。",
  ], button: "殿の持ち場につく" }),
  anegawa: () => ({ battleId: 'anegawa', compact: true, year: "元亀元年（1570）六月二十八日　近江・姉川", title: "姉川", text: [
    "横山城を囲む織田信長・徳川家康に、城を救おうと浅井・朝倉勢が迫る。あなたは森可成の手で織田の組を率いる。川原の正面で槍を合わせ、織田の列を深く破る浅井の先手を受け止める。回り込む敵にも備え、味方と押し返す。下知が出たら森の備と川を渡り、浅井の殿を崩せば勝ち。",
    "信長公記は、東の野村口に織田、西の三田村口に徳川が当たったと記す。磯野員昌が何段も破った話は後世の軍記による伝承。細かな陣形や主人公の持ち場、川幅・水深は遊びの復元。",
  ], button: "姉川の川原へ進む" }),
  nodafukushima: () => ({ battleId: 'nodafukushima', compact: true, year: "元亀元年（1570）九月　摂津・野田と福島", title: "野田・福島", text: [
    "織田信長が三好三人衆の野田・福島の砦を囲む。あなたは前田利家の手の攻め手。水路と湿地を越えて砦へ寄せるが、本願寺の参戦で横と後ろにも敵が現れる。早鐘が鳴ったら攻めをやめ、退路を守る。囲まれる前に味方と退ければ勝ち。",
    "本願寺の参戦に加え、浅井・朝倉が京へ迫ったため信長は摂津を退いた。舟や浅瀬、主人公が守る堤は遊びの復元。",
  ], button: "砦の攻め口へ進む" }),
  shiga: () => ({ battleId: 'shiga', compact: true, boss: '森可成', year: "元亀元年（1570）九月　近江・坂本と宇佐山城", title: "志賀の陣・宇佐山城", text: [
    "浅井・朝倉の大軍が坂本へ進み、森可成の少ない兵が迎え撃つ。あなたは森可成の手の守備兵。町口で先手を押し返した後、大軍を受けて南の坂から宇佐山城へ退く。端城が燃えても本丸を守り、信長の後詰が届くまで持ちこたえれば勝ち。",
    "まず北の湖の道の辻で敵の旗を見よ。朝倉の物見を追い払ったら、坂本の町口へ戻れ。十六日は先手を押し返せ。十九日は森可成と大軍を支え、退きの鉦に従って宇佐山城の大手木戸へ退け。二の丸・本丸の木戸を守り、二十四日に信長の後詰を迎えよ。",
  ], button: "湖の道の辻へ進む" }),
  hieizan: () => ({ battleId: 'hieizan', compact: true, year: "元亀二年（1571）九月十二日　近江・比叡山", title: "比叡山", text: [
    "織田信長が、浅井・朝倉を支えた比叡山を焼き討ちする。あなたは明智光秀の手で山道を進む兵。燃える堂と坂本の町を通り、刃向かう守りの兵を退けて上へ進む。手向かわぬ僧や里の者を討たず、下知された山道の掃討を終えれば勝ち。",
    "史実では僧だけでなく多くの人々が犠牲になった。遊びでは手向かわぬ者を討つと咎めを受ける。救出や一騎打ちを勝ちの条件にはしない。",
  ], button: "比叡山の山道へ進む" }),
  mikatagahara: () => ({ battleId: 'mikatagahara', compact: true, boss: '佐久間信盛', year: "元亀三年（1572）十二月二十二日　遠江・三方ヶ原", title: "三方ヶ原", text: [
    "徳川家康が浜松城を出て武田信玄を追い、台地で強い武田勢に包まれる。味方は徳川と織田の援軍。あなたは織田の加勢、平手汎秀の手の足軽。押し寄せる武田の各隊に飲まれぬよう槍をそろえる。崩れる味方と坂を下り、生きて浜松城へ戻るのが務め。",
    "日付は当時の暦。今の暦では1573年になる。武田を押し崩す戦ではなく、敗れる軍からの退却を描く。主人公の援軍内の持ち場は遊びの補い。",
  ], button: "台地へ出陣する" }),
  tonezaka: () => ({ battleId: 'tonezaka', compact: true, year: "天正元年（1573）八月　越前・刀根坂から一乗谷", title: "刀根坂・一乗谷", text: [
    "小谷の援軍に来た朝倉義景が越前へ退き、織田信長が追い討ちをかける。あなたは織田の先手に続く兵。峠道で朝倉の殿を崩し、立て直す敵にも足を止めず進む。街道から一乗谷の城下まで追い、朝倉方の抵抗を崩して道を押さえれば勝ち。",
    "刀根坂の敗走後、一乗谷が焼かれ、朝倉景鏡の離反で義景は追い詰められた。街道の長さや主人公の追撃の順は遊びの復元。",
  ], button: "刀根坂へ追撃する" }),
  odani: () => ({ battleId: 'odani', compact: true, year: "天正元年（1573）八月　近江・小谷城", title: "小谷城", text: [
    "朝倉が滅び、織田勢は小谷城を囲む。あなたは羽柴秀吉の手の兵。夜の清水谷を登り、大野木屋敷の庭を奪い、西木戸を破って京極丸を取る。尾根を北へ小丸の久政を攻め、南へ本丸の長政の旗本を破れば勝ち。",
    "信長公記は八月二十七日の夜中、秀吉が京極丸へ上って長政と久政の間を断ち、久政の小丸を取ったと記す。明くる日、信長も京極丸へ上がり、本丸を攻めさせた。",
  ], button: "小谷の尾根へ進む" }),
  nagashima: () => ({ battleId: 'nagashima', compact: true, year: "天正二年（1574）九月　伊勢・長島の輪中", title: "長島一向一揆", text: [
    "七月から陸の三方と九鬼の船で長島を囲んだ。八月二日に大鳥居、十二日に篠橋が落ち、九月二十九日、長島の城が降った。",
    "あなたは柴田勝家の手で、細い堤から砦と舟着場へ進む。武装した門徒を退け、水路を封じて囲みを保つ。",
  ], button: "輪中の岸へ進む" }),
  // 名は戦の一覧と揃え、目的は導入と柵破りを含む六つの目標と同じ順にする。
  shitaragahara: () => ({ battleId: 'shitaragahara', compact: true, year: "天正三年（1575）五月二十一日　三河・設楽原", title: "長篠・設楽原の戦い", text: [
    "武田勝頼が長篠城を囲む。織田信長と徳川家康は後詰に来て、連吾川の西の段に柵を結い、鉄砲衆を並べた。夜明け、武田勢が川向こうの段丘から寄せて来る。",
    "大宮前の柵の内で寄せる武田の物見を撃ち退け、真田隊を止めよ。大宮前と柳田前の間の破れ目で山県の赤備えを討ち、柳田前の柵で原・内藤隊を止め、破れ目の土屋隊を討て。進み太鼓で柳田前の虎口を出て連吾川を渡り、退き口の馬場信春の殿を討ち破れ。",
  ], button: "設楽原の柵へ向かう" }),
  echizen: () => ({ battleId: 'echizen', compact: true, year: "天正三年（1575）八月十五日", title: "越前・木ノ芽峠", text: [
    "風雨の中、織田勢三万余が敦賀から越前へ攻め入る。あなたは丹羽長秀の手、峠口の先手の足軽。",
    "観音丸の木戸前へ打って出た一揆勢を返し、退く敵に続いて郭へ入れ。木ノ芽峠城・西光寺丸・鉢伏城も味方と押さえ、峠道で西光寺真敬を討ち取り、残る一揆勢を追って討て。",
  ], button: "観音丸の木戸へ進む" }),
  echizen_ikko: () => ({ battleId: 'echizen_ikko', compact: true, boss: '滝川一益', year: "天正三年（1575）八月十六日〜十七日　越前・大滝寺", title: "越前・大滝寺の山狩り（伝承）", text: [
    "八月十五日、強い風雨の中を織田勢三万余が越前へ入った。その夜、府中の龍門寺が焼かれ、背後を突かれた一揆は崩れた。十六日から山狩りが続く。",
    "あなたは滝川一益の先手。雨の森と谷筋で残党を狩り、大滝寺へ寄せる。惣門と山門を木づちで破り、外堂と本堂を味方と押さえ、奥の院へ逃げた者を狩り出せ。",
  ], button: "大滝寺の麓へ進む" }),
  iwamura: () => ({ battleId: 'iwamura', compact: true, year: "天正三年（1575）十一月　美濃・岩村城と水晶山", title: "岩村城・水晶山", text: [
    "長篠の後、織田信忠が、武田の秋山虎繁の籠る岩村城を囲んで五月。",
    "十一月十日の夜、兵糧の尽きた城方が、水晶山の陣へ夜討ちをかける。",
    "あなたは河尻秀隆の手の者。柵に篝火を焚き、夜討ちを受け止める。",
  ], button: "戦いを始める" }),
  tennoji: () => ({ battleId: 'tennoji', compact: true, year: "天正四年（1576）五月七日　摂津・天王寺砦", title: "天王寺", text: [
    "あなたは信長の後詰の先手、佐久間信盛の手の足軽。住吉口から信長に続いて囲みを破り、砦の明智勢と合わさって打って出て、本願寺の城戸口まで追い崩せば勝ち。",
    "五月三日、原田直政は木津で討死。一万五千の本願寺勢が砦を四方から囲んだ。信長は三千で駆けつけ、足に鉄砲傷を負いながら囲みを破る。",
  ], button: "天王寺砦を救いに出る" }),
  saika: () => ({ battleId: 'saika', compact: true, year: "天正五年（1577）二月　紀伊・小雑賀川", title: "雑賀攻め・小雑賀川", text: [
    "織田信長は和泉で軍を山手と浜手に分けた。根来寺の杉之坊と、雑賀のうち味方についた三緘衆を案内に、山手勢が紀伊へ進む。あなたは堀秀政の先手。川底の杭を抜いて小雑賀川を渡るが、高い西岸の柵から鉄砲に撃たれて引き返す。東岸の竹束で列を整え、川上・川下から寄せる雑賀衆を返す。半月の対陣の後、雑賀の誓紙の使者を佐久間信盛の陣へ送る。",
    "信長公記の渡河、引き退き、川を挟んだ対陣を採る。杭や竹束、細かな回り込みは遊びの補い。渡河記事に兵数の記載はなく、表示は目の前の川岸に描く兵の目安。渡河の日・時刻・天気も不明で、昼の明るさと湿った岸、地形の寸法や東西の向きは復元。",
  ], button: "小雑賀川へ進む" }),
  tedorigawa: () => ({ battleId: 'tedorigawa', compact: true, year: "天正五年（1577）九月　加賀・手取川", title: "手取川", text: [
    "上杉謙信が七尾城を落とし、援軍に来た柴田勝家の織田勢へ迫る。あなたは柴田の手で最後尾を守る殿（しんがり）。雨で増える手取川へ味方が退く間、上杉の追撃を槍で止める。崩れる味方を渡らせ、自分も南の岸へ逃げ切れば勝ち。",
    "信長公記は北国出陣と秀吉の無断帰陣を記すが、この合戦や敗北は記さない。謙信の書状写が伝える夜の追撃と増水を芯に描く。規模や経過には諸説があり、浅瀬と主人公の殿の持ち場は遊びの補い。",
  ], button: "手取川の退路を守る" }),
  shigisan: () => ({ battleId: 'shigisan', compact: true, year: "天正五年（1577）十月　大和・信貴山城", title: "信貴山城", text: [
    "松永久秀が織田に背き、信貴山城へ籠もる。織田信忠の軍が城を囲み、筒井順慶も攻め手に加わる。あなたは筒井の手の兵。尾根道の伏兵を退け、大手の木戸を打つ。打って出た城兵を迎え撃ち、退く敵に続いて門の内へ。北の曲輪から本丸へ進み、最後の守りを崩して城を押さえれば勝ち。",
    "十月十日の夜攻めと落城を土台にした戦。尾根の伏兵や曲輪ごとの攻め方は推定の復元。松永久秀は天主に火を放ち、自害した。",
  ], button: "信貴山の尾根へ進む" }),
  kizugawa: () => ({ battleId: 'kizugawa', compact: true, year: "天正六年（1578）十一月六日　摂津・木津川口の沖", title: "第二次木津川口", text: [
    "九鬼嘉隆の大船六艘と滝川の白船が、本願寺へ兵糧を運ぶ毛利・村上の六百余艘に囲まれる。あなたは九鬼の大将船の兵。大筒で小早を撃ち、焙烙の火を消し、乗り口を守る。引き付けた大将船を撃てば船団は退く。",
    "織田　大船七艘　対　毛利　六百余艘。",
  ], button: "九鬼の大船に乗る" }),
  miki: () => ({ battleId: 'miki', compact: true, year: "天正七年（1579）九月十日　播磨・三木と大村坂", title: "三木城・大村の合戦", text: [
    "羽柴秀吉が別所長治の三木城を囲み、毛利方が兵糧を運び込もうとする。あなたは囲みを守る兵。大村道で荷の護衛を討ち、平田の木戸で城兵を止める。大村坂の下で駆けつけた秀吉の手と並び、大村坂で三太夫の勢を討つ。甚太夫を自分で討ち、五つの目標を果たせば勝ち。",
    "三木城への兵糧搬入と、付城をめぐる大村の合戦をまとめる。主人公の荷駄奪取や移動の道筋は遊びの復元。城の降伏は翌年。",
  ], button: "三木の付城へ進む" }),
  arioka: () => ({ battleId: 'arioka', compact: true, year: "天正七年（1579）十月　摂津・有岡城", title: "有岡城", text: [
    "織田に背いた荒木村重が有岡城を離れ、城内から織田へつく申し出が届く。味方は織田、敵は荒木方の城兵。あなたは滝川一益の手の攻め手。内応の合図を待ち、開いた木戸から城の町へ入る。守りを退け、入った木戸と道を固めれば勝ち。",
    "有岡城は町も囲む城。内応による城の町への攻め入りと、その後の城の抵抗を分ける。黒田官兵衛の救出を、この札の勝ちの条件にはしない。",
  ], button: "有岡の木戸へ進む" }),
  iga: () => ({ battleId: 'iga', compact: true, year: "天正九年（1581）九月　伊賀・比自山城", title: "天正伊賀の乱・比自山城", text: [
    "織田方が伊賀へ入り、比自山城の伊賀衆を囲む。あなたは丹羽長秀の先手の一組。着いた夜に夜討ちを防ぎ、翌朝に蒲生忠三郎の下知で南の土橋から攻めるが、城の強い守りに阻まれる。正面攻めをやめて麓を囲み、夜の出撃を退ける。伊賀衆が退いた後、空の曲輪を押さえれば勝ち。",
    "比自山の夜討ち・抵抗・退去は伊乱記の伝承で補う。信長公記の九月十一日の退去は佐奈具の事で、比自山へ移さない。細かな配置と消火は遊びの復元。",
  ], button: "比自山の南の陣につく" }),
  tottori: () => ({ battleId: 'tottori', compact: true, year: "天正九年（1581）九月〜十月　因幡・鳥取城と千代川", title: "鳥取城", text: [
    "羽柴秀吉が、毛利方の吉川経家が守る鳥取城を兵糧攻めにする。あなたは秀吉の手で千代川の岸を守る兵。河口は松井康之の舟手が塞いでいる。岸の兵糧舟を止め、城への荷を断つ。打って出る城兵を柵の前で受け止め、退く者を追わない。川と城の出口を守り、開城を迎えれば勝ち。",
    "数か月の包囲と兵糧攻めを短い一戦にまとめる。城内では飢えで多くの人が苦しんだ。舟や柵の局地戦、主人公の持ち場は遊びの復元。",
  ], button: "千代川の岸につく" }),
  takato: () => ({ battleId: 'takato', compact: true, year: "天正十年（1582）三月二日　信濃・高遠城", title: "高遠城", text: [
    "織田信忠が、武田方の仁科盛信が守る高遠城へ両口から攻めかかる。あなたは森長可の大手先手。夜明けに寄せ、打って出る城兵を退ける。三の丸から二の丸の空堀と土橋を越えて本丸へ進む。最後の備えを崩し、旗の周りを固めれば勝ち。",
    "信長公記の両口からの突入を土台にした一日攻め。大手は森ら、搦手は信忠の旗本が攻める。城の縮尺と局地の反撃の時間は遊びの復元。",
  ], button: "高遠の大手へ進む" }),
  tano: () => ({ battleId: 'tano', compact: true, year: "天正十年（1582）三月十一日　甲斐・田野、天目山の麓", title: "田野・天目山", text: [
    "織田方の滝川一益が、少ない供と逃れる武田勝頼を谷道で追い詰める。あなたは滝川の先手。田野へ続く谷道で滝川の先手に合流せよ。谷道の殿と四郎作の下手で武田の侍を退けよ。鉄砲の合図に続き、四郎作の崖道で小宮山友晴の衆を破れ。鳥居畑の柵の口へ攻め込め。田野の平屋敷で土屋昌恒の衆を退け、勝頼父子と北条夫人の最期を見届けよ。",
    "勝頼に最後まで従ったのは、土屋昌恒ら数十人だけだった。",
  ], button: "日川の谷へ進む" }),
  honnoji: () => ({ battleId: 'honnoji', compact: true, year: "天正十年（1582）六月二日　山城・京、本能寺と二条御所", title: "本能寺の変", text: [
    "明智光秀が織田信長に背き、夜明けの京へ大軍を入れる。味方は信長・信忠の少ない兵。あなたは本能寺の門を守る一人。信長のそばで戦い、奥へ退く時を稼ぐ。裏門から落ちのびた後は、二条御所で信忠を守る。御所が落ちたら、明智の兵で埋まった京の町を抜けて外れまで逃げ、町の使者の家で知らせを渡せば任務達成。",
    "史実では信長は本能寺、信忠は二条御所で亡くなった。主人公の持ち場と脱出は遊びのための補いで、信長や信忠を生き延びさせる筋ではない。",
  ], button: "夜明けの京へ進む" }),
};
TIPS_BATTLE_BY.oda = {
  inou: '稲生村の街道で隊長に続き、稲生原で林勢を押し返せ。柴田勢が寄せたら名塚砦へ退き、信長の下知で向き直れ。追撃停止の下知に従え',
  okehazama: TIPS_BATTLE_BY.okehazama[0], moribe: '楡俣川の浅瀬を渡り、北岸の畦で斎藤の先手を押し返す。長井・日比野の旗本へ攻め入り、墨俣へ退く殿を討ち破る', sunomata: '岸の舟着きから南門まで材木の人足を守る。北と西の柵で三度の寄せを止め、伏兵と西の柵の外で寄せ大将の最後の攻撃を退ける。柵の修理と点検を守り抜く',
  kanegasaki: TIPS_BATTLE_BY.nobunaga_hoi[0], anegawa: TIPS_BATTLE_BY.nobunaga_hoi[1], hieizan: '日吉社の鳥居の前の僧兵を退け、本坂を登って文殊楼の門を破り、燃える根本中堂の前の僧兵を退けよ。逃げる僧や里の者は追うな',
  inabayama: '井口の町の家三軒に火を放て。手向かわぬ町の者は討つな。打って出た斎藤勢を退けたら、逃げる城兵に続いて七曲りを登れ',
  mitsukuri: '柵の口から三の郭へ攻め上る。日暮れに松明へ火を移し、二の丸の木戸を打つ。打って出た城兵を討って二の丸へ入り、夜半に本丸へ旗を立てる',
  okawachi: '夜攻めが押し返されたら坂の退路を守り、南の陣へ退け。兵糧の道を封じ、囲みを保て',
  nodafukushima: '堤の井楼から砦の内へ鉄砲を撃ち込め。早鐘の後は堤で門徒を防ぎ、京の知らせで本陣へ退け',
  odani: '秀吉について清水谷を登り、大野木屋敷・西木戸・京極丸と取れ。京極丸から北の小丸、南の本丸へ攻めよ',
  nagashima: '前方の堤から第一砦へ進み、舟着場を押さえよ。在所の入口の武装した門徒を退け、南の舟入りを封鎖せよ。最後の突破を止め、南の堤へ進め',
  takato: '大手門を破る組を守り、三の丸・二の丸・本丸と一つずつ取れ。仁科の兵は降らない',
  honnoji: '表門を閉め、上様が奥へ退くまで寺を守れ。二条御所でも西の門を支えよ。最後は京の町を抜け、使者の家で知らせを渡せ',
  shitaragahara: '大宮前の柵で真田隊を、柳田前の柵で内藤隊を止めよ。柵は出るな。進み太鼓で連吾川を渡り、馬場の殿を討て',
  shiga: '北の湖の道の辻で敵の旗を見て、朝倉の物見を追い払え。坂本の町口で先手を押し返し、森可成と大軍を支えよ。坂道を宇佐山城の大手木戸へ退き、二の丸・本丸の木戸を守り、信長の後詰を迎えよ',
  tonezaka: '刀根坂の殿を崩し、街道から一乗谷まで追え。返し合わせにも足を止めず、道を押さえよ',
  echizen: '木戸前の一揆勢を返して観音丸へ入れ。木ノ芽峠城・西光寺丸・鉢伏城も味方と押さえ、峠道で西光寺真敬を討ち取り、残る一揆勢を追って討て',
  echizen_ikko: '竹束に続いて惣門を破り、外堂を取れ。夜に石段の山門を破り、本堂を押さえよ。奥の院へ逃げた者を狩り出せ',
  tennoji: '住吉口から信長に続いて天王寺砦の囲みを破れ。砦の明智勢と合わさったら、打って出て北の城戸口まで追い崩せ',
  tedorigawa: '浅瀬の口で殿を務め、騎馬には槍を揃えよ。味方が渡りきったら、止まらずに南の岸へ',
  shigisan: '尾根道の伏兵を討ち、大手の木戸を掛矢で打て。打って出た松永勢を土橋で迎え撃ち、退く敵に続いて門の内へ。下の曲輪から本丸の南口へ攻め入れ',
  miki: '大村道で荷駄の護衛を討ち、平田砦の木戸で城兵を止めよ。大村坂へ進み、別所勢を討て',
  arioka: `内応の合図で開いた木戸から入れ。城の町の守りを退け、木戸と道を固めよ`,
  iga: `夜討ちを防げ。南の守りが強ければ正面攻めをやめ、麓を囲め。敵の退去後に曲輪を押さえよ`,
  kizugawa: `甲板の火を消し、乗り込む敵を退けよ。大将船を引きつけ、合図で大筒をそろえて放て`,
  saika: `渡河が阻まれたら味方の射撃に合わせて戻れ。東岸の竹束を確かめ、川上・川下の寄せを払え`,
  tano: '田野へ続く谷道で滝川の先手に合流せよ。谷道の殿と四郎作の下手で武田の侍を退けよ。鉄砲の合図に続き、四郎作の崖道で小宮山友晴の衆を破れ。鳥居畑の柵の口へ攻め込め。田野の平屋敷で土屋昌恒の衆を退け、勝頼父子と北条夫人の最期を見届けよ',
  mikatagahara: '武田の先手を槍を揃えて受けよ。赤備えが来たら崩れる前に組をまとめ、退けの下知で浜松城へ走れ（生きて戻ることが任務）',
  tottori: `舟の番を退け、岸の兵糧舟に火をかけよ。打って出た城兵は柵の前で止め、逃げ帰る者は追うな`,
  iwamura: '柵の南と北の篝火を焚け。夜討ちは柵を背に槍を揃えて受け、崩れたら城の麓まで追え',
};

// どの遊び方でも、戦の始まりに視点の切り替えを知らせる
const VIEW_TIP = () => (matchMedia('(pointer: coarse)').matches ? '左上の「視点」で一人称・三人称' : `${K('view')} で一人称・三人称`);
const LORD_TIP = () => (matchMedia('(pointer: coarse)').matches ? '左上の「地図」で軍配の図（味方の全部の隊を動かす）、「使番」で近くの備へ下知' : `${K('map')} で軍配の図（味方の全部の隊を動かす）・じぇーで使番・${K('command')} で旗本へ号令`);

let curG = null;
const game = {
  // 遊ぶ保存が替わるたびに、その保存の筋書き（戦の並び）へ切り替える
  get G() { return curG; },
  set G(v) { curG = v; if (v) { usePre(v); setScenario(v.scenario || 'okehazama'); } },
  // 軍議（gungi.js）から呼ぶ：一時停止の札を開く・攻め始めの釦でマウスを捕まえる
  openPause: () => setPause(true), requestLock: () => requestLock(true), gungiOn: false,
  // やり直しの札から戻った時は、止めた時を必ず動かす（マウスを捕まえ直せなくても止まったままにしない。kaito 10/23 稲生 13・25）
  resumeBattleRetry: () => { input.clear(); silence(); clearEdgeDark(); game.starting = false; setPause(false); },
  hud: new Hud(), camera, battle: null, paused: false, helpOpen: false, lastResult: null, snapshot: null, noLock: false, hitstop: 0, hitCap: 0, starting: false, bg: null,

  // ゲームパッドの振動
  vibrate(strength, ms) {
    if (!S.vibrate || !this.pad || !this.pad.vibrationActuator) return;
    try { this.pad.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.6 }); } catch (e) { /* 非対応 */ }
  },

  // 題の 3D（木 260・草 3200・兵 28）は戦と城下の間は手放す。iPhone は WebContent の 2GB の壁があるので持ち越さない（題へ戻れば作り直す）
  freeTitle() {
    const bg = this.titleBg;
    if (!bg) return;
    this.titleBg = null;
    if (this.bg === bg) this.bg = null;
    try { bg.dispose && bg.dispose(); } catch (e) { /* 手放せなくてもよい */ }
    // 題からすぐ続ける時も、前の形の回収を待ってから町や戦を組む。題の 3D だけなら短く待つ（戦の後の回収より軽い。10/28）
    if (!this.battleReleasePending) this.battleReleasePending = 'title';
  },

  title(pick = '') {
    this.lastError = null; this.battleFault = null;
    this.trialReturn = '';
    // 題の画面では戦・人物の素材を読み始めない。
    closeJapan();
    cancelWinMap();   // 12/23 F51（?f51leak=1 の時だけ）：勝ちの後の地図の待ちを止める（k1223_winmem.js）
    this.stopBattle();
    this.inTown = false;
    townMusic(false);
    playMusic('title');
    // 題の 3D は一度だけ作って使い回す（戻るたびに木・草・兵を作り直さない。890）
    const saved = readProgress(S.slot).game;
    // 題は撮った一枚の絵（screens.css の title-charge）。後ろの 3D は絵に隠れるので作らない（iPhone の記憶を空ける）
    this.freeTitle(); this.bg = null;
    usePre(saved);
    if (saved) setScenario(saved.scenario || 'okehazama');
    this.prefetchBattleCode(!saved);
    keiken();   // K1915：枠を上書きする前に、遊んだ事のある端末かを覚える
    const fresh = [0, 1, 2].every((i) => { const r = readProgress(i); return !r.game && !r.bad; }); hajimariPrep(fresh);   // K1851：どの枠にも記録の無い人だけ
    titleScreen(saved,
      (name, diff, scn) => {
        initAudio(); this.G = newGame(name, diff, scn); save(this.G); this.bg = null;
        const go = () => { const f = () => { if (!this.homeFirst()) this.story(0); }; if (!this.placeTitle(f)) f(); };
        // 始めるを押したら、そのままホームへ進む。K1851：はじめての人には、その前に足軽から成り上がる動画を一度だけ
        hajimari(fresh || K1892F || K1915, () => this.tutFirst(go, K1915), K1915);   // K1915：「新しく始める」を押した人には必ず、動画→手ほどき（どちらも飛ばせる）
      },
      () => { initAudio(); this.G = saved; this.bg = null; this.tutFirst(() => { if (!this.placeTitle(() => this.resume())) this.resume(); }); },
      () => settingsScreen(onSettings, () => this.title()),
      async (G) => { initAudio(); G.slot = S.slot; this.G = G; setScenario(G.scenario); this.bg = null; const ok = await this.resume(); if (ok === false) return false; save(G); notice(progressStored(G) ? '保存文字列を確かめて再開し、端末へ保存しました' : '！ 再開しましたが、端末へ保存できませんでした。保存文字列を控えてください'); return true; },
      (i, del) => { if (del) { notice(deleteProgress(i) ? 'この枠の記録を消しました' : '！ 記録を消せませんでした。端末の保存の設定を確かめ、もう一度お試しください'); } S.slot = i; saveSettings(); this.title(); },
      (i) => {
        // 章を選んで遊ぶ（記録は残さない）
        initAudio();
        const G = JSON.parse(JSON.stringify(saved));
        G.practice = true; G.injured = false;
        // 前からの織田家編の保存で、新しい尾張統一戦（稲生）を遊ぶ：記録は残さず、この時だけ並びに入れる
        if (i === 'pre') { G.owari = 1; this.G = G; this.bg = null; this.story(0); return; }
        this.G = G; this.bg = null; this.story(i);
      },
      () => {
        // 練習は操作を覚える稲生へ。保存の身分や装備を持ち込まず、足軽から試す。
        initAudio();
        const G = newGame(saved?.name || '弥五郎', 'normal', 'oda');
        G.practice = true;
        this.G = G; this.bg = null;
        this.story(0);
      },
      () => recordsScreen(() => this.title()),
      () => this.ladder('title'),
      () => { initAudio(); this.japanMap('title'); },
      (k, id) => { initAudio(); this.startAsSamurai(k, id); },
      {
        // 織田信長で出陣（戦を選ぶ・視点を選ぶ）と、天下の地図で織田家を率いる
        get list() { return lordList(); },   // 侍大将で出陣と同じ戦の一覧。開く時に作る（題の画面の時はまだ戦の定義を読んでおらず、9戦だけになっていた）
        onBattle: (id, view) => { initAudio(); this.startAsNobunaga(id, view); },
        onMap: (k) => { initAudio(); this.japanAsLord(k); },
      }, pick);
    // 11/24 kaito「武田とか web で遊べるように」：Web だけ、題に「新しく始める」を出す（家選びの入口が隠れた nav の中にあって押せなかった。アプリの題は変えない）
    if (saved && !window.webkit?.messageHandlers?.autoplay) {
      const nb = document.getElementById('b-new'), act = document.querySelector('.title-act'), nc = document.getElementById('new-confirm');
      if (nb && act) { nb.classList.remove('small'); act.append(nb); if (nc?.closest('.tt-secondary')) act.after(nc); }
    }
  },

  // K214 kaito 11/9 夜「押した瞬間に遊べる・前もって支度」：ホーム・戦選びにいる間に、次に出る戦の仕組みと定義（コード）を先に読む。
  //   素材（人・鎧・城）は記憶を食うので読まない。出陣を押した時の「戦の定義を読む」段が無くなる
  prefetchBattle(i, done = null, wait = 1500) {
    clearTimeout(this.battlePrefetch);
    const id = BATTLES[i]?.id;
    if (!id || (MEM_TIGHT || RELOAD_BETWEEN) && (this.memDirty || this.battle)) return;
    const seq = this.startSeq;
    this.battlePrefetch = setTimeout(async () => {
      const idle = () => !this.battle && seq === this.startSeq && !document.hidden;
      try {
        if (!idle()) return;
        await bmLoad();
        if (!idle()) return;
        if (id === 'inou') await inouLoad(); else if (id === 'moribe') await moribeLoad(); else if (id === 'okehazama') await okehazamaLoad();
        else {
          await btLoad();
          // 12/26 K1360：標高を読んでから戦のファイルを開く（startBattle と同じ順）。比叡山（castles/hiei1571.js）・小谷は開いた時に平場の高さを決めるので、
          //   逆だと標高の無い高さ 0 が平場に焼き込まれ、堂と平場が 60m 沈んだ（ホームの先読みでも同じ事が起きていた）
          if (!idle() || !(await prepareBattleAssets(id, idle))) return;
          await BTm.loadBattleDefinition(id);
        }
        window.__battlePrefetched = id;
        // K214 11/17：ホームにいる間に、その戦の素材（人・具足・武器・城・馬…）も一つずつ読んでおく。出陣を押した時の「人と鎧と武器を読み込んでいます」が無くなる。
        //   iPhone・iPad は戦の後ホームへ戻る時に頁を読み直す（base）ので、ここで読んだ物は次の戦へそのまま持ち越し、二重にならない
        if (isNorender() || window.__noPrefetchAssets) return;
        if (!idle() || !(await prepareBattleAssets(id, idle))) return;
        for (const [, , load] of battleAssetJobs(id)) {
          if (!idle()) return;
          await Promise.resolve().then(load).catch(() => { /* 出陣の時にもう一度読む */ });
          await preparationFrame();
        }
        if (idle() && assetsForBattle(id).includes('mhbody')) await loadGusoku().catch(() => {});
        window.__battleAssetsPrefetched = id;
        if (done && idle()) done();
      } catch (e) { /* 出陣の時にもう一度読む */ }
    }, isNorender() ? 0 : wait);
  },
  // K1360 五段目：札・会話の間の前倒し。素材を読み終えたら、札を見せないまま startBattle を先へ進める。
  //   記録（G）は写しで組み、『出陣』の時に今の記録と一字も違わなければその写しへ差し替える（違えば捨てて普通に組む）。
  //   hold：戦の一枚（hub.js preCard）を見ているだけの間は、人の支度まで（絵を GPU へ送らない＝やめても頁の読み直しが要らない）。『戦いを始める』で先へ
  earlyStart(i, T = null, hold = false) {
    const G = this.G, id = BATTLES[i]?.id, off = globalThis.__k71off || (() => false);
    if (this.early && this.early.i === i && this.early.my === this.startSeq || this.earlyWant?.i === i && this.earlyWant.seq === this.startSeq) { if (!hold) this.earlyGo(); return; }   // 札と会話の二度目
    if (!k1360e() || !id || id === 'inou' || !G || G.lord || this.battle || isNorender() || /[?&](bot|autoplay|coop=)/.test(location.search)
      || window.__autoplay || window.__coop || window.__crashAuto || isLocked(i) || (MEM_TIGHT || RELOAD_BETWEEN) && this.memDirty) return;
    this.earlyDrop();
    const want = this.earlyWant = { i, seq: this.startSeq, go: !hold };
    globalThis.__k1360H ||= () => !!(this.earlyHush || this.earlyWant);   // 馬・具足の読み込みの途中の区切り（setup_steps.js kPause）
    const ok = () => this.earlyWant === want && want.seq === this.startSeq && this.G === G && !this.battle && !document.hidden;
    this.prefetchBattle(i, async () => {
      try {
        const g = T || JSON.parse(JSON.stringify(G));
        // 出陣の前に名を決める・心得を出す人は、その後で普通に始める
        if (!g.practice && !this.k1351Shown && !off('k1351')) { const M = await import('./k1351_tutorial.js'); if (M.needName?.() && !off('k1378') || M.K1351 && !M.tutDone()) return; }
        if (this.earlyBusy) await this.earlyBusy;   // 前に捨てた分の片付けと重ねない
        if (!ok() || !battleDefinition(i) || !BM) return;
        const E = this.early = { i, G: g, src: earlyKey(g), my: -1, open: false, go: want.go, at: performance.now() };
        E.gate = new Promise((r) => { E.release = r; });
        const snap = this.snapshot; this.G = g; this.earlyArg = E;
        try { E.promise = this.startBattle(i); } finally { this.G = G; E.snapshot = this.snapshot; this.snapshot = snap; }
        const busy = this.earlyBusy = E.promise; busy.finally(() => { if (this.earlyBusy === busy) this.earlyBusy = null; });
        // 読み込みの札の武将の絵（k1314_load.js）が始める具足の形の読みも、今のうちに裏で始める（札が短くなった分、読み終わりが戦の中へ漏れて引っかかった）
        Promise.all([import('./k697_body.js'), import('./k705_bushou.js')]).then(async ([A, K]) => { if (!A.K697.ready && !A.K697.err) await A.loadK697(); if (!K.K705.ready && !K.K705.err) await K.loadK705(); }).catch(() => { /* 札の間に読む */ });
      } catch (e) { console.warn('前倒しの支度を始められない', e); this.earlyDrop(); }
    }, 400);
  },
  // 戦の一枚（hub.js preCard）を開いた時：launchPick・nextBattle と同じ記録の写しで前倒しを始める
  earlyPick(r) {
    const G = this.G;
    if (!k1360e() || !G || G.lord || r.scn || r.j < 0) return;
    const T = JSON.parse(JSON.stringify(G)); let i = r.j;
    if (r.state === 'next' && !G.practice && r.j === openIndex(G)) { T.battle = i; rosterDepart(T); }
    else { T.practice = true; T.injured = false; i = BATTLES.findIndex((b) => b.id === r.b.id); if (i < 0) return; T.battle = i; }
    this.earlyStart(i, T, true);
  },
  earlyGo() { if (this.early) this.early.go = true; if (this.earlyWant) this.earlyWant.go = true; },
  // 『出陣』が押された：札を開け、済んだ所の続きから見せる。合わない時は捨てて null（普通の出陣へ）
  earlyOpen(i) {
    const E = this.early;
    if (E.i !== i || E.my !== this.startSeq || window.__coop || earlyKey(this.G) !== E.src) { (window.__earlyMiss ||= []).push(E.i !== i ? '戦' : '記録 ' + earlyDiff(E.src, this.G)); this.earlyDrop(); return null; }
    this.early = null; this.earlyWant = null; this.earlyHush = false;
    // 出陣の支度（hyojo.js）で選んだ一つは、組んだ後からこの戦へ効かせる（realm.js は前倒しの間は掛けない）
    if (this.G.shitaku) E.G.shitaku = this.G.shitaku;
    this.G = E.G; this.snapshot = JSON.stringify({ ...JSON.parse(E.snapshot), ...(E.G.shitaku ? { shitaku: E.G.shitaku } : {}) });
    E.open = true;
    const [step, key] = stageLast;
    markInBattle(true);
    E.face();
    if (key) stage(step, key);
    if (E.built) { E.built.earlySound?.(); E.built.earlySound = null; const hb = E.built.earlyHyojo; E.built.earlyHyojo = null; hb?.(); }
    E.seat?.();
    if (window.__loadTimes) window.__loadTimes.early = { lead: Math.round(performance.now() - E.at), step, ready: !!E.ready };
    E.release(true);
    return E.promise;
  },
  // 札から戻った・別の戦へ替えた：前倒しの分を片付ける（描く所まで組んだ戦は、普通の戦と同じく stopBattle が片付ける。その前なら startBattle の続きが自分で捨てる）
  earlyDrop() {
    this.earlyWant = null;
    const E = this.early; if (!E) return;
    this.early = null; this.earlyHush = false; PREP_FAST.on = false;
    if (this.startSeq === E.my) this.startSeq++;
    if (E.built) { this.battleReleasePending = true; this.earlyDrops = (this.earlyDrops || 0) + 1; }
    if (E.sent || this.earlyDrops >= 3) this.memDirty = true;   // 絵を GPU へ送った後か、三度捨てた後は、次の出陣の前に頁を読み直す（前からの決まり memReloadGate）
    if (E.b && !this.battle) this.battle = E.b;   // この後の stopBattle が普通の戦と同じ道で片付ける
    E.release(false);
    if (E.b && this.battle === E.b && !this.stopping) { this.stopBattle(); if (this.inTown && S.townMusic) playMusic('honjin'); }
  },
  // 題の画面で少し待ってから、戦の仕組みと最初の戦の定義（コードだけ。素材は読まない）を先に読んでおく。
  //   出陣の「戦の準備」が実機で 1.5 秒ほど縮む（10/28）。iPhone で戦の前に頁を読み直す時（前に戦をした後）は読まない（捨てるだけになる）
  prefetchBattleCode(first) {
    clearTimeout(this.codePrefetch);
    if (isNorender() || (MEM_TIGHT || RELOAD_BETWEEN) && (this.memDirty || this.battle)) return;
    const seq = this.startSeq;
    this.codePrefetch = setTimeout(() => {
      if (this.battle || seq !== this.startSeq || document.hidden) return;
      bmLoad().catch(() => { /* 出陣の時にもう一度読む */ });
      (first ? inouLoad() : btLoad()).catch(() => { /* 出陣の時にもう一度読む */ });
    }, first ? 0 : 2500);
  },

  resume() {
    const G = this.G;
    // K1445（12/24 夜「タイトル画面からすぐこの画面に行くように直して」）：続きからは、天下の地図の保存でも寄り道せずホームへ。?k1445=0 で前
    if (!(globalThis.__k71off ? globalThis.__k71off('k1445') : true) && !G.lord && !G.practice && G.battle > 0 && G.battle < BATTLES.length && !isNorender() && !/[?&]bot/.test(location.search)) return this.base();
    if (G.japan && !(K1843 && ladderStep(G) >= 5 && !G.lord && !G.practice)) return this.japanMap('title', true);   // K1843：大名の続きはホームから
    if (G.battle >= BATTLES.length) return finalScreen(G, () => this.title(), () => this.japanMap('final'), this.toyoNext());
    else if (G.battle === 0) return this.homeFirst() || this.story(0);
    else return this.base();
  },
  // 題の「始める」はホームへ（kaito 11/1）。最初の戦（稲生）もホームの出陣から。bot・描かない道具は今までどおり戦へ直に
  homeFirst() {
    if ((scenarioKey() !== 'oda' && !houseBefore(this.G)) || this.G?.lord || this.G?.practice || isNorender() || /[?&]bot/.test(location.search) || window.__cardTown) return false;
    this.base();
    return true;
  },

  story(i) {
    // 完全版の鍵：稲葉山（5戦目）から先は、買うまで札を出す（paywall.js）
    if (isLocked(i)) { $('pause').hidden = true; this.paused = true; return showPaywall(() => this.story(i), () => this.base()); }
    // やり直しでも、前の戦の一時停止札を出陣札の上へ残さない。
    $('pause').hidden = true;
    this.paused = true;
    if (k1360e()) this.earlyStart(i); else if (k1360c()) this.prefetchBattle(i);   // K1360：出陣の札・会話を読んでいる間に、その戦の定義と素材を先読みする（出陣を押すと止まる）
    // 初陣は題の旗を一度押すだけ。名と開戦の確認を挟まない。
    // 初陣の背景は支度中に読める。組の支度が要らなければ、そのまま戦へ。
    // 稲生は札の説明の画面を出さず、すぐ戦へ（kaito 10/23 稲生 15）。
    if (BATTLES[i]?.id === 'inou' || BATTLES[i]?.id === 'okehazama' || !this.G.lord && !RANKS[this.G.rank].squad) return this.departBattle(i);
    // 信長で遊ぶ時は、信長の立場の札
    const L = this.G.lord && lordOf(BATTLES[i].id);
    if (L) { storyCard({ year: L.year, title: L.name, text: L.goal ? [...L.text, `任務：${L.goal}`] : L.text, button: L.button, tips: L.tip }, () => { this.storyShownFor = i; this.startBattle(i); }); return; }   // 札で話を見せたので、支度の画面で同じ話（一行だけの空の箱）を開き直さない（11/19 k365-cloud-48）
    // この戦の働きで上がり得る身分（826）。城下から来た時は、城下へ戻れる（996）
    const G = this.G, nr = RANKS[G.rank + 1];
    const aim = G.practice || G.lord ? '' : i === 0 ? '生きて帰れ。働けば組頭の目に留まる' : nr && G.rank < (RANK_CEIL[i] ?? 9) ? `この戦の働き次第で「${nr.name}」に取り立てられる` : '';   // 11/8 critic60 大河内（五1）：上がらない戦に言い訳の一行を出さない
    const onBack = i > 0 && !G.practice && !G.lord && G.battle === i ? () => this.base() : null;
    // 出陣の札で話を見せた戦は、支度の画面に「戦いの前の話を読む」をもう一度出さない（11/8 鳥取 五1）
    storyCard({ ...storyOf(i)(this.G), battleId: BATTLES[i].id, tips: tipOf(i), aim, onBack, trial: G.practice === true && !G.lord }, () => { this.storyShownFor = i; this.departBattle(i); });
    // 出陣の札の下に、組の中身・家臣の支度の欄は出さない（kaito 11/5 BR「各画面の下の支度の絵は要らない」）。組の中身は城下の組の札で決める（kumi.js）
  },

  departBattle(i) {
    if (BATTLES[i]?.id === 'inou') return this.startBattle(i);
    if (k1360e()) this.earlyStart(i);   // K1360：札を挟まず会話へ来た時も
    // 戦の場所は支度の札にも示す。地図で出陣をもう一度押させない。
    // 出陣の前の会話の場面（織田家編。信長で遊ぶ時は出さない）
    if (scenarioKey() === 'oda' && !this.G.lord && BATTLES[i] && BATTLES[i].id !== 'inou') return playTalk(BATTLES[i].id, 'b', () => this.startBattle(i), { back: () => this.base() });
    return this.startBattle(i);
  },

  startBattle(i) {
    const E = this.earlyArg || null; this.earlyArg = null;   // E：K1360 五段目の前倒し（札を見せない。earlyStart が渡す）
    if (!E && memReloadGate(this, 'startBattle', [i])) return;
    // K1351（kaito 12/23）：初めての出陣の前に「出陣の心得」→［練習する］で少ない敵の稽古（本物の戦の画面・一つずつ止めて確かめる）。済ませた・とばした人には出さない。?k1351=0 で前
    // K1503：表（?try=1 なし）では、初めて遊ぶ人（稲生で、戦の記録がまだ無い）だけ
    const k1503first = !/[?&]k1503=0(&|$)/.test(location.search) && BATTLES[i]?.id === 'inou' && !this.G.history?.some(Boolean);
    if (!E && !this.G.practice && !this.G.lord && !this.k1351Shown && K1922OFF && (k1503first || !(globalThis.__k71off && globalThis.__k71off('k1351'))) && !/[?&](bot|autoplay|norender|k1351=0)/.test(location.search)) {
      this.k1351Shown = true;
      return import('./k1351_tutorial.js').then(async (T) => {
        if (T.needName?.() && !(globalThis.__k71off && globalThis.__k71off('k1378'))) await new Promise((r) => T.nameScreen(r));   // K1378：出陣の前に名を決める
        if (!T.K1351 || T.tutDone() || keiken()) return this.startBattle(i);
        const keep = this.G, back = () => { this.k1351Shown = true; this.G = keep; this.startBattle(i); };   // 稽古場は本編の写しで遊ぶので、戻る時に元の筋書きへ
        T.kokoroe(() => btLoad().then((BT) => this.startDojo(null, T.tutorialDef(BT.dojo, back))), back);
      }).catch(() => this.startBattle(i));
    }
    if (F84KOKOROE) document.querySelectorAll('.k51.kk').forEach((e) => e.remove());   // 12/26 F84 ?f84kokoroe=1：開戦の時に開いたままの心得・名の札を畳む（下から出陣された時に戦と結果の札へ重なって残らない）
    const note = () => {
    this.lastStart = { fn: 'startBattle', args: [i] };
    this.lastError = null; this.battleFault = null;
    if (!E || E.open) markInBattle(true);   // 戦の途中で頁が読み直されたら、次から記憶の少ない作りに（device_tier.js）
    try { localStorage.setItem('risshin-lastbattle', BATTLES[i]?.id || String(i)); localStorage.setItem('risshin-lastbattle-at', String(Date.now())); } catch (e) { /* 保存できなければ記さない */ }
    };
    if (!E) note();
    if (isLocked(i)) return showPaywall(() => this.startBattle(i), () => this.base());
    if (!E && this.early) { const r = this.earlyOpen(i); if (r) return r; if (memReloadGate(this, 'startBattle', [i])) return; }   // 札の間に進めてあれば、その続きから
    const firstBattle = BATTLES[i]?.id === 'inou' && !this.G.practice && !this.G.lord && !this.G.history?.some(Boolean);
    const quietDeparture = BATTLES[i]?.id === 'inou' || BATTLES[i]?.id === 'okehazama';
    const faceA = () => {
    $('loading').classList.toggle('first-battle', firstBattle);
    this.bg = null;
    this.freeTitle();
    this.inTown = false;
    townMusic(false);
    // K564 二本目（F44 12/11）：支度の間の曲を鳴らす前に、これからの戦の性格の曲を先に決める（前は野の合戦の曲 48秒＝16.5MB を一度解いて、戦が組めたら別の性格の曲へ替えていた）。?k564am=0 で前
    preWarTune(BATTLES[i]?.id);
    // 12/18 束20 K411・K445（kaito「何も無いのに太鼓が鳴る」）：本能寺は前夜の茶会から静かに始まる（quietOpen）のに、支度の札の間に法螺と陣太鼓が鳴っていた。
    //   静かに始まる戦は支度の間も鳴らさない（開戦の法螺と太鼓は zenya.js が朝の鉄砲の後に鳴らす。?k1218pd=0 で前）
    if (!(BATTLES[i]?.id === 'honnoji' && !this.G.lord && !/[?&]k1218pd=0(&|$)/.test(location.search))) playMusic('prebattle');
    };
    if (!E) faceA();
    // 組の名簿を身分の人数に合わせる
    const n = RANKS[this.G.rank].squad;
    if (n > 0) chokuTopUp(this.G, n, (k) => this.bowsFor(k, i));   // K598：討たれた直属兵は問屋で補充（練習・bot は今まで通り全部埋める）
    this.snapshot = JSON.stringify(this.G);
    const LB = this.G.lord && lordOf(BATTLES[i].id);
    const k1323 = !/[?&]k1323=0/.test(location.search);   // K1323（kaito 12/22「稲生の戦いのステージ紹介動画を作ってほしい」）：静かな出発の稲生・桶狭間にも戦の紹介の動画を流す
    const faceB = () => {
    // 読み込みの間：「いつ・どこ」を一行（永禄三年五月十九日 朝　尾張国 桶狭間）
    $('tip').innerHTML = quietDeparture ? '' : i === 0 && !LB && !this.G.practice && scenarioKey() === 'oda'
      ? `${BATTLES[0].name.replace(/の戦い$/, '')}へ出陣します。`
      // 支度の札は「いつ・どこ」だけ（五1・五4。心得・鍵の名・豆知識の説明の字は出さない。11/6 共通の係で全戦）
      : `${BATTLES[i] && BATTLES[i].year ? `<b style="font-size:1.15em;letter-spacing:.08em">${BATTLES[i].year.replace(/（\d+）/, '')}　${BATTLES[i].id === 'shiga' ? '<span style="display:inline-block;white-space:nowrap">近江国 坂本・宇佐山城</span>' : BATTLES[i].place || ''}</b>` : ''}`;
    // 何の戦かを大きく出す（kaito 11/3 AV17）
    {
      let nm = document.getElementById('ld-battle');
      if (!nm) { nm = document.createElement('div'); nm.id = 'ld-battle'; nm.setAttribute('aria-hidden', 'true'); const ld = document.querySelector('#loading .ld'); ld?.parentNode.insertBefore(nm, ld); }
      nm.textContent = (LB ? LB.id : BATTLES[i]?.id) === 'inou' ? '稲生の戦い' : (LB ? LB.name : BATTLES[i]?.name) || '';
    }
    $('loading').hidden = false;
    if (!quietDeparture || k1323) import('./k1314_load.js').then((m) => m.loadArt(LB ? LB.id : BATTLES[i]?.id, document.getElementById('ld-battle')?.textContent || '')).catch(() => {});   // K1314：読み込みの間に武将の絵と紹介
    hideScreen();
    };
    if (!E) faceB();
    if (!E) this.stopBattle(); else this.earlyHush = true;   // 前倒し：片付ける戦は無い（earlyStart が確かめ済み）。曲と音は札を開ける時に
    // 待合で「強さを揃える」を選んだ客だけ、この戦の間は主の身分（保存には本人の身分が残る）
    if (window.__coop && !window.__coop.used) lendRank(this.G, window.__coop.rank);
    // 12/09 クラウドか（おかしい所 1000 の「漏れ」000a：570・588・628・667・686・721・786・872・887・907・917・932・948・962・977「始まりの画面が前の戦の絵のまま」）：
    //   描く面は次の一コマを描くまで最後に描いた絵を見せ続ける。前の戦を片付けたら面を黒で一度消し、次の戦の最初の一コマまで前の戦の絵を出さない（?k5frame=0 で前）
    if (!E && renderer && !/[?&]k5frame=0(&|$)/.test(location.search)) {
      try { const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, true); renderer.setClearColor(cc, ca); } catch (e) { /* 消せなくても戦は始める */ }
    }
    if (!E) markInBattle(true);   // 12/04 youken E1：stopBattle が戦の外の印に戻すので、ここで戦の中の印を置き直す
    // マウスは出陣の釦で捕まえる。支度や下知の札では放しておく。
    // 読み込みの段（888）：何をしているかを札の下に一行出し、段ごとの時間を覚える（window.__loadTimes。確かめ係が端末で読む）
    const previousProfile = window.__loadTimes?.profile;
    const LT = window.__loadTimes = { battle: BATTLES[i] && BATTLES[i].id, quality: S.quality, beganAt: new Date().toISOString(), beganMs: performance.now(), stages: {} };
    // 12/25 F41（?f41k13=1）：K697S・K697 の形の読みを戦の支度の頭で始め、札の裏の作り置きで待たずに済むようにする（読む物は同じ・後で読むか先に読むかだけ）
    if (/[?&]f41k13=1(&|$)/.test(location.search)) import('./k697_body.js').then((KB) => { try { if (KB.K697_ON?.sam && !KB.K697S.ready) KB.loadK697S(); if (KB.K697_ON?.on && !KB.K697.ready) KB.loadK697(); } catch (e) { /* 後で読む */ } }, () => {});
    const t0 = performance.now();
    const my = this.startSeq = (this.startSeq || 0) + 1;
    if (E) E.my = my;
    // マウスを捕まえられない遊び手も、描く時は支度を省かない。
    const tool = isNorender() || /[?&]bot/.test(location.search);
    const keys = ['defs', 'assets', 'build', 'warm', 'compile', 'first'].filter((k) => (k !== 'defs' || !battleDefinition(i) || !BM) && (tool || isNorender() ? k === 'build' || k === 'first' || k === 'defs' : true));
    let reader = null, pvDone = null;
    const faceC = () => {
    ldBegin(keys, BATTLES[i].id);
    PREP_FAST.on = K1360; PREP_FAST.span = 40;
    const readingStory = LB ? { year: LB.year, title: LB.name, text: LB.goal ? [...LB.text, `任務：${LB.goal}`] : LB.text } : storyOf(i)(this.G);
    if (!quietDeparture || k1323) import('./k1314_load.js').then((m) => m.loadStory?.(readingStory)).catch(() => {});   // K1316：場所の札に年・両軍・話の一文
    // 12/04 K727 F24：落ちた後の自動の戻り（黒い幕「つづきから」の間）は、戦の前の話の札を出さない。前は幕の裏で話の札が『出陣する』を待ち、
    //   幕が消える一分の間、黒い画面のまま止まって見えた（描いて照らした・docs/status/k727/README.md）。話は落ちる前に読んでいる
    const storyShown = this.storyShownFor === i || window.__crashAuto === BATTLES[i]?.id; this.storyShownFor = null;
    reader = this.loadingReader = loadingStory(BATTLES[i], readingStory, LB ? LB.tip : tipOf(i), this.G, quietDeparture || storyShown, !storyShown && this.G.practice === true && !this.G.lord);   // 試しの戦（保存しない）の一行
    // K1304（kaito 12/22「戦いを押したら…映画の首のプロモーションビデオみたいな感じで流したい」）：支度の上に十三秒の予告を流す（支度は裏で進む）。出陣は予告が済んでから（?k1304=0 で前）
    pvDone = E?.ready ? Promise.resolve(false) : playPV(LB ? { ...BATTLES[i], name: LB.name || BATTLES[i].name } : BATTLES[i], { skip: tool || isNorender() || window.__crashAuto === BATTLES[i]?.id, story: () => readingStory });
    };
    if (!E) faceC();
    else { E.face = () => { note(); faceA(); faceB(); faceC(); }; PREP_FAST.on = K1360; PREP_FAST.span = 40; }   // 札を読んでいる間は 40ms ごとに画面へ返す（釦と会話の字を止めない）
    // K581（遊び手「比叡山の読み込みが1〜2割で止まって進まない」）：支度の初めの段（定義・標高・素材）で60秒なにも進まなければ、
    //   （Web は二分）止まった段と読みかけの素材を端末に残し（risshin-load-stall）、読みかけを断って、一度だけ自分で頁を読み直して同じ出陣から続ける。
    //   二度目（5分以内）は「もう一度支度する」の札を出す。円が回るだけで進まない形を残さない。
    // 11/22 K626（App Store 星1「合戦準備の時から固まった」）：見張りを支度の全部の段（組み立て・姿・絵の下ごしらえ・最初の送り）へ広げる。
    //   描き方の作りの完了待ち・絵の送りの待ちが端末で返らない時も、同じく記録して読み直す。途中から続けるかの札（人の答え待ち）の間は数えない
    if (!tool && !isNorender()) {
      let sig = '', since = performance.now();
      const dog = setInterval(() => {
        if (E && !E.open && my === this.startSeq) { since = performance.now(); return; }   // K1360：前倒しの間は見張らない（札が閉じてから数える）
        if (my !== this.startSeq || !['defs', 'assets', 'build', 'warm', 'compile', 'first'].includes(LT.phase) || this.battle) { clearInterval(dog); return; }
        if (document.hidden || LT.waitUser) { since = performance.now(); return; }   // 裏に回った間・人の答えを待つ間は数えない
        const now = `${LT.phase}|${LT.step ?? ''}|${LT.defs ?? ''}|${Object.keys(LT.assetsDetail || {}).length}|${ldPlan?.part ?? ''}|${window.__ldBeat || 0}|${NET.bytes}`;
        if (now !== sig) { sig = now; since = performance.now(); return; }
        if (performance.now() - since < (window.__iosRecreate ? 60000 : 120000)) return;   // Web は回線の遅い人もいるので二分
        clearInterval(dog);
        const rec = { battle: LT.battle, phase: LT.phase, step: LT.step, ms: Math.round(performance.now() - LT.beganMs), pending: pendingAssetReads(), assets: LT.assetsDetail || null, defs: LT.defs ?? null, part: ldPlan?.part ?? null, beat: window.__ldBeat || 0, build: LT.build ?? null, warmParts: LT.warmParts || null, at: new Date().toISOString() };
        try { localStorage.setItem('risshin-load-stall', JSON.stringify(rec)); } catch (e) { /* 残せなくても続ける */ }
        console.error('支度が60秒進みません', rec);
        this.startSeq = (this.startSeq || 0) + 1;
        cancelAssetReads();
        if (!autoFreshRetry()) stageError(() => this.startBattle(i));
      }, 5000);
    }
    // 開戦の確かめは、この戻り値を待ってから判定する。読み込み中に次の戦を予約すると、前の支度は取り消される。
    const run = async () => {
      if (my !== this.startSeq) return;
      if (!E && this.earlyBusy) { await this.earlyBusy; if (my !== this.startSeq) return; }   // K1360：捨てた前倒しの組み立てが済んで片付くまで、次の戦を組まない
      if (!E || E.open) markInBattle(true);   // J-3：閉じた前の札の片付けが「戦の中」の印を下ろすので置き直す
      // 前の戦を解放した後は、空のコマを挟んで自動回収へ時間を渡す。
      if (this.battleReleasePending) {
        const until = performance.now() + (MEM_TIGHT ? (this.battleReleasePending === 'title' ? 400 : 1500) : 250);
        while (performance.now() < until) {
          await preparationFrame();
          if (my !== this.startSeq) return;
        }
        this.battleReleasePending = false;
      }
      // 戦の定義と仕組みをここで初めて読み、次の戦では使い回す
      if (!battleDefinition(i) || !BM) {
        const tb = performance.now();
        if (!(await readyBattleCode(() => this.startBattle(i), false, BATTLES[i].id))) return;
        LT.defs = Math.round(performance.now() - tb);
        if (my !== this.startSeq) return;
      }
      if (!(await prepareBattleAssets(BATTLES[i].id, () => my === this.startSeq))) return;
      await Promise.all([globalThis.__moptReady, globalThis.__moptLodReady]);   // 12/25 mi-b：面を減らす道具（wasm）の用意。前は crowd_vat.js・mopt_lod.js が読み込みの時に待っていた
      // 稲生と森部は専用の定義で支度済み。全戦用の読み口はほかの戦だけで使う。
      if (!['moribe', 'inou', 'okehazama'].includes(BATTLES[i].id)) {
        await BTm.loadBattleDefinition(BATTLES[i].id);
        if (my !== this.startSeq) return;
        if (!(await prepareBattleAssets(BATTLES[i].id, () => my === this.startSeq))) return;
      }
      // 携帯も素材の完了まで支度の札で待ち、戦中の差し替えを避ける。
      // 12/28 T8（K1753「主人公が赤い仮の体から黒い本の体に替わる」）：描く自動の遊び手（?bot）も、人が遊ぶ時と同じくここで人・具足の素材を待つ。
      //   前は道具だけ待たずに始め、賤ヶ岳は時計 95 秒まで主人公も兵も古い部品の体で写り、文句表に「途中で体が替わる」が出た（人が遊ぶ道では 0 回）。描かない流しは前のまま・?botmatsu=0 で前
      if (!isNorender() && (!tool || !/[?&]botmatsu=0(&|$)/.test(location.search))) {
        stage('人と鎧と武器を読み込んでいます', 'assets');
        const tw = performance.now();
        // 素材ごとの完了時間も同じ読み込みの記録へ残す。
        LT.assetsDetail = {};
        const timed = (key, load) => {
          const began = performance.now();
          // 12/28 T8（K1753・司令塔の決め・?k1753=1・既定は切）：人・具足は届くまで戦を始めない。30 秒で待ち切ると仮の体で始まり、戦の中で本の体に替わった（または古い体のまま一戦）。
          //   読み損ねたら 1.5 秒おいて読み直す。通信が有るのにすぐ断られる（置き場に無い等）が 3 度続いたら、前と同じく軽い形で始める。長い待ちの札・戻る釦は ldStallWatch の物
          const body = K1753 && (key === '人' ? HUMd : key === '具足' ? DOMd : null);
          const job = body && body.on !== false ? (async () => { for (let quick = 0; ;) { const t0 = performance.now(); const v = await load(); if (body.ready || my !== this.startSeq) return v; quick = navigator.onLine !== false && performance.now() - t0 < 5000 ? quick + 1 : 0; if (quick >= 3) return v; await new Promise((r) => setTimeout(r, 1500)); if (my !== this.startSeq) return v; retryBody(); } })() : Promise.resolve().then(load);
          let stop;   // 30秒は、素材の受け取りが止まってから数える（12/26。?yomi=0 で前）
          const cut = K1225_ASTO && !body ? Promise.race([job, new Promise((_, no) => { stop = idleTimer(() => no(new Error(`${key}の読みが${ASSET_JOB_MS / 1000}秒返らない`)), ASSET_JOB_MS); })]) : job;
          return cut.finally(() => stop?.()).then((value) => {
            const failed = key === '人' ? HUMd.failed : key === '具足' ? DOMd.failed : key === '城' ? cgtOn() && !value : value === false;
            if (failed) throw new Error(key === '人' ? HUMd.err : key === '具足' ? DOMd.err : `${key}を読めませんでした`);
            LT.assetsDetail[key] = { ms: Math.round(performance.now() - began), ok: true }; }).catch((error) => { LT.assetsDetail[key] = { ms: Math.round(performance.now() - began), ok: false, reason: String(error?.message || error) }; if (key === '人' && !HUMd.ready) HUMd.gaveUp = true;   /* 待ち切った：出来るまで今の体で描く（humans_runtime.js formGuard） */ if (my === this.startSeq && !LT.assetNoticed) { LT.assetNoticed = true; console.warn('素材の一部を読めず、軽い形で続けます', key, error); /* 遊ぶ人には知らせない（kaito 10/22） */ } });
        };
        // 展開中の文字列・画像・形を重ねない。一種類ずつ終え、画面へ戻してから次を読む。
        const assetJobs = battleAssetJobs(BATTLES[i].id, true);
        // 円の中の束の取り分は、素材の大きさの割合（人 17MB も具足 0 も同じ一つ分にしない。?yomi=0 は束の数で等分）
        const weigh = (key) => (YOMI ? JOB_BYTES[key] || 1e5 : 1), all = assetJobs.reduce((sum, [key]) => sum + weigh(key), 0);
        let read = 0;
        for (const [key, , load] of assetJobs) {
          if (my !== this.startSeq) return;
          // 束の中の進みは、受け取った量で出す（読み終わるまで九割五分で止める。12/26）
          const got = NET.bytes, w = weigh(key);
          const tick = YOMI && JOB_BYTES[key] ? setInterval(() => { if (my === this.startSeq) ldPart('assets', read + Math.min(0.95 * w, NET.bytes - got), all); }, 300) : 0;
          await timed(key, load);
          clearInterval(tick);
          if (my !== this.startSeq) return;
          ldPart('assets', read += w, all);
          await preparationFrame();
        }
        // 11/8 critic60 真田丸 四4：本人の具足のスキャンを戦の前に読んでおく（始まりの三十秒は木の人形の胴、後で別の甲冑の姿に替わった）
        if (!isNorender() && assetsForBattle(BATTLES[i].id).includes('mhbody')) { const gs = loadGusoku().catch(() => {});
          // ほかの素材と同じく、受け取りが止まって 30 秒で待ちを切る。返事の来ない具足の絵を待ち続け、支度の札と読み直しを繰り返した（?sozai=0 で前）
          let stop; await (/[?&]sozai=0(&|$)/.test(location.search) ? gs : Promise.race([gs, new Promise((r) => { stop = idleTimer(r, ASSET_JOB_MS); })])); stop?.(); if (my !== this.startSeq) return; }
        LT.assets = Math.round(performance.now() - tw);
        if (my !== this.startSeq) return;
      }
      // 12/24 F88（?f88heap=1・既定は切）：読み込みの札の武将の絵（preview.js loadGeneral）が始めた具足の形（K697・K705・kacchu2 の七種の形と絵・k742 の後組み）の読み込みが
      //   戦の中まで続き、増援の頃（関ヶ原 85〜95秒・三方ヶ原 10〜20秒・高遠 45〜55秒）に一種ずつ読み終わって型付き配列 15〜25MB を足していた（JS の外の記憶＝古い置き場の掃除を呼ぶ・
      //   一種ごとの後組みが一歩 50〜160ms）。組み立ての前に読み終わるのを待つ（読む物・形・絵は同じ。待つのは読み込みの札の間）
      // 12/24 F88（?f88heap=2・既定は切）：=1 と同じ読み込みを、待たずに裏で始める（読み込みの札の組み立て・支度と並んで進み、札は延ばさない。最初の増援より前に読み終わる見込み）
      // 12/29 v3（K1756-20「主人公の具足が途中で変わる」・?k175620=0 で前）：本人も兵と同じ 3D の形（?f95hero・12/29 から既定）になったが、その形（K697 足軽・K697S 侍・K705 武将）は
      //   戦の初めの humansStep で読み始めるので、本人は 9 月の胴丸で組まれ、形が読めた時に一度作り直されていた（humans_runtime.js の f95wait）。自動の遊び手の頁は札が下りた後に替わった（樫井 1 回）。
      //   人・具足（K1753）と同じく、組み立ての前に読み終わりを待つ（読む物・形・絵は同じ。受け取りが 30 秒止まれば前の通り始める）。描かない流し・?botmatsu=0 は前のまま
      if (K175620 && !isNorender() && (!tool || !/[?&]botmatsu=0(&|$)/.test(location.search)) && /[?&]f95hero=[12](&|$)/.test(location.search)) {
        const t20 = performance.now();
        try { const [A, K] = await Promise.all([import('./k697_body.js'), import('./k705_bushou.js')]); const need = [];
          if (!/[?&]k1231yn=0(&|$)/.test(location.search)) { A.retryK697(); const k2 = K.retryK705(); if (k2) need.push(k2); }   // 12/31：前の戦や題の間に読み損ねた形は、ここで読み直す
          if (A.K697_ON.on && !A.K697.ready && !A.K697.err) need.push(A.loadK697());
          if (A.K697_ON.sam && !A.K697S.ready && !A.K697S.err) need.push(A.loadK697S());
          if (!K.K705.ready && !K.K705.err) need.push(K.loadK705());
          if (need.length) { let stop; await Promise.race([Promise.allSettled(need), new Promise((r) => { stop = idleTimer(r, ASSET_JOB_MS); })]); stop?.(); }
        } catch (e) { /* 戦の中で読む（前の通り） */ }
        LT.k175620 = Math.round(performance.now() - t20);
        if (my !== this.startSeq) return;
      }
      if (/[?&]f88heap=2(&|$)/.test(location.search)) { const t88 = performance.now(); Promise.all([import('./k697_body.js'), import('./k705_bushou.js')]).then(async ([A, K]) => { if (!A.K697.ready && !A.K697.err) await A.loadK697(); if (!K.K705.ready && !K.K705.err) await K.loadK705(); window.__f88heapMs = Math.round(performance.now() - t88); window.__f88heapT = window.__game?.battle?.t ?? -1; }).catch((e) => { window.__f88heapErr = String(e).slice(0, 200); /* 戦の中で読む（前の通り） */ }); window.__f88heap2 = 1; }
      if (/[?&]f88heap=1(&|$)/.test(location.search)) { const t88 = performance.now(); try { const [A, K] = await Promise.all([import('./k697_body.js'), import('./k705_bushou.js')]); if (!A.K697.ready && !A.K697.err) await A.loadK697(); if (!K.K705.ready && !K.K705.err) await K.loadK705(); } catch (e) { /* 戦の中で読む（前の通り） */ } window.__f88heapMs = Math.round(performance.now() - t88); if (my !== this.startSeq) return; }
      // 12/24 クラウド F63（?f63warm=1・__apx.f63warm も・既定は切）：裏で読む形（具足 kacchu2・K697 の体・K705 の将・録った動き）の読み終わりを、戦を組む前に待つ。
      //   読み終わる時刻で、組む時に使う形と描く仕組みの下ごしらえ（battle_programs）が回ごとに変わり、同じ種の戦の答えが分かれた（岐阜城 9 秒・27 秒）
      if (F63WARM() && !isNorender()) { try { const [K2m, A, K, MC] = await Promise.all([import('./kacchu2.js'), import('./k697_body.js'), import('./k705_bushou.js'), import('./humans_mocap.js')]);
        await Promise.allSettled([K2m.loadK2?.(), A.loadK697?.(), A.loadK697S?.(), A.loadK697T?.(), K.loadK705?.(), MC.loadMocap?.()].map((p) => Promise.resolve(p))); } catch (e) { /* 戦の中で読む */ } if (my !== this.startSeq) return; }
      stage('戦いの用意をしています', 'build');
      // K1360（12/26）：足軽と侍の新しい体（K697・K697S）は、人の支度の初めの updateHumans で読み始めていた。前倒しの道では侍の体が焼きの後に読み終わり、
      //   古い体の組を焼いた後で正しい組（sword||k6 ほか）をもう一度焼き、それが開戦後 1.5〜3 秒まで食い込んでいた（箕作・三木・岐阜・関ヶ原・佐和山）。
      //   前倒しの時だけ、組み立ての頭で読み始め、下の焼きの前に読み終わりを待つ（読む物・形・絵は同じ）
      const k697Go = E && !tool && !isNorender() ? import('./k697_body.js').then((A) => { const need = []; if (A.K697_ON.on && !A.K697.ready && !A.K697.err) need.push(A.loadK697()); if (A.K697_ON.sam && !A.K697S.ready && !A.K697S.err) need.push(A.loadK697S()); return Promise.allSettled(need); }).catch(() => 0) : null;
      if (!isNorender()) await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));   // 字を描いてから組み立てる
      if (my !== this.startSeq) return;
      const tB = performance.now();
      // 組み立てた戦は、絵の下ごしらえ（シェーダ）が済むまで描く輪に渡さない（描く輪が一度に全部を作って固まらないように）
      // K112：組み立てを二つに分け、間に一コマ返す（描かない道具は今までどおり一度に）
      const splitBuild = !tool && !isNorender() && !window.__noSplitBuild;
      const Gk = this.G; if (E && !E.open) this.G = E.G;   // 前倒しは写しの記録で組む（組み立てはここでだけ game.G を読む）
      let b;
      try { b = new BM.Battle(this, i, this.G.lord ? lordDef(battleDefinition(i), BATTLES[i].id) : battleDefinition(i), { split: splitBuild }); } finally { this.G = Gk; }
      if (E) E.built = b;
      if (splitBuild) {
        const tY = performance.now();
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        LT.buildYieldMs = Math.round(performance.now() - tY);
        { const pr = b.finishBuild(true); if (pr) await pr; }   // 段に分けた setup は一コマずつ。取り消された時も、組み終えてから片付ける（半分の戦を片付けない）
        if (my !== this.startSeq) { b.dispose(); return; }
      }
      LT.build = LT.buildOnly = Math.round(performance.now() - tB - (LT.buildYieldMs || 0));
      applyLord(b);
      // 11/17 K363 kaito（天王寺・岡山）「途中でやめて、もう一回プレイしようとしたら、本多忠朝が討死した状態・任務7から始まった。
      //   普通は途中からプレイを押していない限り、ゼロから（任務も全部リセット）始まる前提」：既定は必ず最初の段から。
      //   同じ戦の途中の記録がある時だけ、戦の前に「途中から続ける」「最初から始める」を選ばせ、続けるを選んだ時だけ記録を使う（保存は消さない）
      {
        const crashCp = window.__crashAuto === BATTLES[i]?.id ? crashCheckpoint(b) : null;   // 12/2 落ちの安全網：自動の試し遊びは保存の人と違うので、同じ戦の写しなら使う
        const offer = crashCp || takeCheckpoint(b); b.resumeCp = null;
        if (offer && E && !E.open) { await E.gate; if (my !== this.startSeq) { b.dispose(); return; } }   // 途中からかを聞く札は、『出陣』の後に出す
        if (offer && window.__crashAuto === BATTLES[i]?.id) { b.resumeCp = offer; window.__crashAuto = null; }   // 落ちた後の自動復帰：札を出さず途中から
        else if (offer && ((!tool && !window.__autoplay) || window.__askResume) && await (LT.waitUser = true, askResume(offer)).finally(() => { LT.waitUser = false; })) b.resumeCp = offer;   // 11/21 owner-2：実機の自動プレイ（window.__autoplay）は札を押す人がおらず、二度目の起動から「途中から続ける」の札で戦の支度が止まっていた（iPhone・iPad とも171〜196秒）。自動プレイは札を出さず最初から   // __askResume：確かめの道具で札を出させる時だけ
        if (window.__crashAuto === BATTLES[i]?.id) window.__crashAuto = null;   // 12/04 K727 F24：記録が無くて使わなかった印を残さない（残ると、次に同じ戦を選んだ時に札を出さず途中から始まる）
        if (my !== this.startSeq) { b.dispose(); return; }   // J-1：札の間に抜けたら、組んだ戦を片付ける
      }
      if (splitBuild) { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); if (my !== this.startSeq) { b.dispose(); return; } }   // 光の焼きの前にもう一コマ返す
      { const tS = performance.now(); if (!isNorender()) b.world.staticLight.update(renderer, b.army.structs); LT.staticLight = Math.round(performance.now() - tS); }
      b.startAutomatic = tool;
      b.firstBattle = firstBattle;
      // 11/4 kaito BL1：支度中の黒い箱の小さな布陣図は出さない（開戦前の布陣図をゆっくり見せる）。loadingMap は使わない。
      // 馬の読み込みは支度中に済ませる。開戦六秒後に形・動き・絵の仕組みをまとめて作らない。
      b.horseLoadPending = !tool && !isNorender();
      // 見渡しは今は停止中。出陣後へ映画の引き・見せ場を残さず、本人の視点で支度する。
      b.player.introT = 0; b.player.camShot = null; b.player.cine = null; b.player.shotZoom = 0;
      b.player.updateCamera(1, camera);
      // 組み立てで作った見えない兵の形の配列を、人・顔・絵の支度より先に手放す（支度中の山。11/10 iPhone・iPad の落ち）
      { const tD = performance.now(); LT.hiddenShapes = b.army.dropHiddenShapes?.() || 0; LT.hiddenShapesMs = Math.round(performance.now() - tD); }
      // 戦が始まってすぐ近くに来るはずの人を、幕の内で先に本物の人へ（humans.js の updateHumans を少し進める）。
      // ここをしないと、開戦直後に次々と人の形が変わるたびシェーダーを初めて作ることになり、一コマが0.5秒も固まって
      // 「重くてスロー・画面が黒くチカチカ」に見えていた（dynRes が跳ねてキャンバスの大きさが上下する。kaito 10/1）
      // 携帯も姿の種類ごとに作り置きし、戦中に新しい材質を作る山を減らす。
      if (!tool && !isNorender()) {
        // 12/26 F84 ?f84naka2=1：屋内を速く組み終えた分のごみ（組む間の作り捨て）が、回収される前に下の温めの作り捨てに重なって山が上がっていた。温めの前に、手の空いた時（requestIdleCallback）を二度待ってごみを先に回収させる
        if (F84NAKA2) for (let q = 0; q < 2; q++) await new Promise((r) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 60)));
        stage('近くの兵の姿を整えています', 'warm');
        await preparationFrame();
        const tH = performance.now(), cap = 400;
        const WP = LT.warmParts = {}; let wp = tH;
        const lap = (k) => { const n = performance.now(); WP[k] = Math.round(n - wp); wp = n; };   // 支度の内訳（実機の測り）
        const warmCurrent = () => my === this.startSeq;
        await primeHorses(b, warmCurrent); lap('horses');
        if (APX.f41horsewarm || window.__apx?.f41horsewarm) { LT.horseWarm = b.army.warmHorseShapes(); lap('horseWarm'); }   // 12/05 F41：湧く騎馬の馬の形を先に作る（?apx f41horsewarm）
        if (my !== this.startSeq) { b.dispose(); return; }
        ldPart('warm', 1, 4);
        b.horseLoadPending = false;
        // 携帯は顔の支度と同じ24人まで。残りは開戦後の小分け作成へ回す。
        // 戦中は updateHumans が制限を外すので、兵の人数・密度・画質は変えない。
        b.humanPreparationCap = firstBattle ? 4 : MEM_TIGHT ? 16 : 24;
        // 前の戦の人を片付け、初戦の primed 待ちを支度の中で解く。
        if (k697Go) { const tK = performance.now(); await Promise.race([k697Go, new Promise((r) => setTimeout(r, 4000))]); LT.k697Wait = Math.round(performance.now() - tK); if (my !== this.startSeq) { b.dispose(); return; } }   // K1360：正しい体の組だけを焼く
        for (let n = 0; n < 40 && this.earlyHush && warmVatLooks(b, 45 + n * 2); n++) { await realFrame(); if (my !== this.startSeq) { b.dispose(); return; } }   // K1360
        updateHumans(b, 0);
        lap('update0');
        if (HUMd.ready) await primeHumans(b, renderer, camera, b.humanPreparationCap, 1, warmCurrent).catch((error) => { LT.humanPrimeError = String(error?.message || error); });
        lap('prime'); WP.primeCopy = Math.round(HSTAT.primeCopyMs || 0); WP.primeShape = Math.round(HSTAT.primeShapeMs || 0); HSTAT.primeCopyMs = HSTAT.primeShapeMs = 0;
        if (my !== this.startSeq) { b.dispose(); return; }
        ldPart('warm', 2, 4);
        // 初陣は近くの兵の支度だけで始め、まだ見えない援軍の顔は共通の小分け作成へ任せる。
        // 11/6 kaito BX・五の4「始まりの待ちは15秒まで」：ここまでで六秒を越えた時は、今いる兵の顔も開戦の札と陣立ての地図を見せている間
        //   （戦の時計が止まっている間。下の warmBattleFaces(b, resting)）へ回し、支度の札を早く閉じる。
        const lateStart = () => performance.now() - t0 > 6000;
        if (K1360) { /* 顔の絵は札を閉じた後（下の warmLater） */ }
        else if (!firstBattle && !window.__nofw && HUMd.ready && warmCurrent() && !lateStart()) { const tF = performance.now(); LT.faces = await warmBattleFaces(b, warmCurrent, true).catch(() => -1); LT.facesMs = Math.round(performance.now() - tF); }
        // K315 11/15：支度が六秒を越えても、本人から 80m 内の名のある将の顔だけは先に作る（天王寺の携帯で、開戦の直後に家康・正純らの顔を
        //   一枚 140〜360ms ずつ遊ぶ間に作り、そのたびに固まっていた）。名のある将は数人なので待ちは少しだけ延びる
        else if (!firstBattle && !window.__nofw && HUMd.ready && warmCurrent()) { const tF = performance.now(); LT.facesNear = await warmBattleFaces(b, warmCurrent, true, 80).catch(() => -1); LT.facesNearMs = Math.round(performance.now() - tF); }
        lap('faces'); WP.faceWarm = Math.round(HSTAT.faceWarmMs || 0); WP.faceCopy = Math.round(HSTAT.faceCopyMs || 0); HSTAT.faceWarmMs = HSTAT.faceCopyMs = 0;
        if (my !== this.startSeq) { b.dispose(); return; }
        ldPart('warm', 3, 4);
        const tNear = performance.now();
        // 携帯でも心得を読んだり支度を取り消したりできるよう、一人ごとに画面へ戻す。
        //   三コマ続けて誰も作られず、作りかけも無ければ、待ち切らずに次へ（10/28：毎回 0.4 秒を使い切っていた）
        let idle = 0;
        // K1360（12/26）：上の一度目は体の形（K697 ほか）を読み終える前に済むことが多く、読み終えた後の初めの一コマで全員の姿を作って 400ms 止まった。ここでも区切って先に作る
        for (let n = 0; n < 40 && this.earlyHush && warmVatLooks(b, 45 + n * 2); n++) { await realFrame(); if (my !== this.startSeq) { b.dispose(); return; } }
        for (let n = 0; n < 60 && this.earlyHush && warmVatRig(b); n++) { await realFrame(); if (my !== this.startSeq) { b.dispose(); return; } }   // K1360：焼く作り物の人の支度も自分のコマで
        for (let n = 0; n < 200 && performance.now() - tNear < cap && idle < 3; n++) {
          if (my !== this.startSeq) { b.dispose(); return; }
          const made = HSTAT.makeN + (HSTAT.borrowN || 0);
          updateHumans(b, 0);
          idle = HSTAT.makeN + (HSTAT.borrowN || 0) === made && !humanBuilding.size ? idle + 1 : 0;
          await (this.earlyHush ? realFrame : preparationFrame)();   // K1360：札の間は、溜めずに一回ごとに画面へ返す
        }
        // 遠くの兵の動き（得物の組ごとに焼く）も読み込みの間に焼き切る。戦の途中で焼くと一コマ 3〜5ms 重くなる（10/28。一秒まで）
        // 12/05 F09（1.11「遠くの角ばった兵」）：一秒で打ち切ると、遅い携帯（CPU 四倍遅くの見なし）では焼きが残ったまま開戦し、遊ぶ間は一コマ 3ms ずつしか焼かないので、
        //   30〜80m の兵が前の部品の体（角ばった人形）で長く出た（川中島：開戦から戦の 48 秒まで束の兵 0・部品の体 最大 41 人）。読み込みの札を見せている間に六秒まで焼く。?f09bake=0 で前
        const bakeCap = /[?&]f09bake=0\b/.test(location.search) ? 1000 : 6000;
        for (let n = 0, tB = performance.now(); n < (bakeCap > 1000 ? 600 : 100) && vatBakePending() && performance.now() - tB < bakeCap; n++) {
          if (my !== this.startSeq) { b.dispose(); return; }
          updateHumans(b, 0);
          await preparationFrame();
        }
        // 指の端末：近くの兵の形だけは前もって作る（開戦後の一人ずつの形づくりを軽く。材質は作らないので固まらない）
        lap('near');
        if (!K1360 && !firstBattle && HUMd.ready && warmCurrent()) await prefetchHumanShapes(b, camera, lateStart() ? 250 : 700, warmCurrent);
        // K582（12/06）：名のある将・騎馬の侍（一人ずつ専用の人）を、遊ぶ間でなく読み込みの札の間に作る（humans_prepare.js prebuildKeyMen・?k582pre=0 で前）
        if (!firstBattle && HUMd.ready && warmCurrent()) { LT.keyPre = await prebuildKeyMen(b, lateStart() ? 600 : 1500, warmCurrent).catch(() => -1); lap('keyPre'); }
        // 12/11 F41：後から出る名のある将（def.reserve の same）の骨の人の部品の形を作ってつかむ（humans_prepare.js holdReserveShapes・?apx nof41res で前）
        if (!K1360 && !firstBattle && HUMd.ready && warmCurrent()) { LT.resHold = await holdReserveShapes(b, lateStart() ? 400 : 900, warmCurrent).catch(() => -1); lap('resHold'); }
        // 12/12 F21：兜の鉢の型を支度の間に先に作る（humans_prepare.js warmBowls・既定で入・?f21bowl=0 で前）
        if (!K1360 && HUMd.ready && warmCurrent()) { try { LT.bowlPre = warmBowls(b); } catch (e) { LT.bowlPre = -1; } }
        lap('shapes');
        // 12/23 重さの係（Kaito・本編 45〜65 戦目）：戦の途中に湧く騎馬の一騎目で、K1345 の K697 の座り姿の写し（三万二千の三角を骨で曲げる）をその一歩で作り、
        //   道明寺の 14 秒目の一コマが iPhone の真似（CPU 4 倍遅く）で 230〜730ms 止まっていた（湧きの一歩の内訳：馬の形 0ms・乗り手の部品 10ms・残りが写し）。
        //   賤ヶ岳だけにあった先作り（k1345WarmSteps）を全戦の読み込みの間に回す。形・見た目は同じ（置き場に先に入るだけ）。馬の出ない戦は立ち姿だけ。?k13warm=0 で前
        if (K13WARM && warmCurrent()) { try { const d = b.def || {}, sits = d.noHorse && !d.playerHorse && !d.namedHorse ? [false] : [false, true]; for (const _ of k1345WarmSteps(sits)) await preparationFrame(); k1345WarmLate(b); } catch (e) { /* 戦の中で作る */ } lap('k1345'); }
        if (my !== this.startSeq) { b.dispose(); return; }
        // まだ見えない兵の顔は、近づいた時に作る。全員分を開戦前に描かない。
        HUMd.primed = true;
        ldPart('warm', 4, 4);
        LT.warm = LT.humansWarm = Math.round(performance.now() - tH);
        if (my !== this.startSeq) { b.dispose(); return; }
      }
      b.primeOpening?.();   // 近習・旗本の輪を支度の内に作り、下の描き方の用意に入れる（11/12 設楽原）
      // 記憶の細い端末は、会話の顔の描き場（WebGL）が開いている間は絵を送り始めない（二つの描き場の山を重ねない）
      //   戦の一枚を見ているだけの間（E.go の前）も、ここで待つ
      if (E) { while (!E.open && my === this.startSeq && (!E.go || MEM_TIGHT && document.querySelector('.tk'))) await Promise.race([E.gate, new Promise((r) => setTimeout(r, 150))]); if (my !== this.startSeq) { b.dispose(); return; } E.sent = true; }
      // 887：絵の下ごしらえを、読み込みの札を見せている間に進める（compileAsync は並べて作れる端末では並べて作る）
      // K1849（12/29）：位の本人は、形（K697・K697S・K705＝中で kacchu2 も）を読み終える前に 9 月の甲冑で組まれ、読めた所で組み直される（humans_runtime.js の f95wait）。ふだんは読み込みの札の間に済むが、
      //   読みが遅れた回だけ、札が消えた後も 9 月の甲冑が映った。まだ読めていない回だけ、描き方を組む前のここで読み終わりを待って組み直す（読めている回は何もしない＝前と同じ道。上限 30 秒）。?k1849m=0 で前
      if (!tool && !isNorender() && b.player?.u?.human?.f95wait && !/[?&]k1849m=0(&|$)/.test(location.search)) { try {
        const [A, K] = await Promise.all([import('./k697_body.js'), import('./k705_bushou.js')]), sumi = () => [A.K697, A.K697S, K.K705].every((k) => k.ready || k.err), tM = performance.now(), pu = b.player.u;
        if (!sumi()) {
          while (!sumi() && my === this.startSeq && performance.now() - tM < ASSET_JOB_MS) await preparationFrame();
          for (let n = 0; n < 60 && sumi() && my === this.startSeq && (!pu.human || pu.human.f95wait); n++) { updateHumans(b, 0); await preparationFrame(); }
          LT.k1849Machi = Math.round(performance.now() - tM);
        } } catch (e) { /* 前の通り進む */ } if (my !== this.startSeq) { b.dispose(); return; } }
      if (!tool && !isNorender()) stage('絵を整えています', 'compile');
      const t1 = performance.now();
      // 戦の中と同じ影の有無で組む（題の画面は影を切っているので、そのまま組むと戦の最初の数十秒で全部の材質が影つきで組み直され、
      //   一つ 100〜200ms 止まっていた。10/26 測り：稲生で戦の途中に 70 余り）
      const battleShadow = () => { renderer.shadowMap.enabled = !(window.__drawLow && MEM_TIGHT) && S.quality !== 'low' && heatLevel < 3 && !APX.noshadow; };
      // 道具（自動の遊び・撮影）は、すぐ戦が要るので待たない・下ごしらえの遅れも気にしない
      if (tool || isNorender()) HUMd.primed = true;
      try {
        if (!tool && !isNorender()) {
          b.army.prepareDrawMaterials();
          b.army.prepareRangedFx();
          // 最初の斬り合いで跡32枚をまとめて作らない。隠れた材質と三種の絵も下の工程で先に整える。
          if (S.blood !== 'off') b.army.prepareStains();
          renderer.initTexture(b.army.flashTex);
          renderer.initTexture(b.army.smokeTex);
          if (b.army._rain) renderer.initTexture(b.army._rain.dots.material.map);
          battleShadow();
          const { prepareBattlePrograms } = await import('./battle_programs.js');
          // 初戦も隠れた姿・倒れ・具足・馬具まで用意する。
          // 姿をまとめて組み立て、完了を一度だけ待つ。端末が完了を返さない時は待ちを片付ける。
          const current = () => my === this.startSeq;
          LT.programs = await prepareBattlePrograms(renderer, b, camera, current, {
            offscreen: useFinish(), shadow: battleShadow, deferLater: !window.__noDeferLater,   // K214：倒れの描き方だけ開戦の札と布陣図を見ている間へ（人の見本・束は支度で組む）
            progress: (done, total) => { if (current()) ldPart('compile', done * .7, total); },
            uploadTextures: async (scene, materials) => {
              singlePassLow(scene);
              return paceTextureUploads(scene, current, materials,
                (done, total) => ldPart('compile', total * .7 + done * .2, total));
            },
          });
        }
      } catch (e) {
        // 絵の支度に失敗しても戦を始める。止まった同じ支度をもう一度待たない。
        b.humanPrimeError = LT.compileError = String(e?.message || e);
      }

      LT.compile = Math.round(performance.now() - t1);
      if (my !== this.startSeq) { b.dispose(); return; }
      ldPart('compile', 1, 1);
      // 読む札を開いている間も、戦の時刻と兵は止めたまま。
      this.paused = true;
      // 最初の一枚を描いてから表示（カメラが原点を向いた画面を見せない）。norender では描かない
      // 仕上げ（composer・影・にじみ等）を通して描く：その場のシェーダ作りを、札を見せている間に済ませてしまう
      // （前は renderer.render だけだったので、初めの実物のコマで仕上げの下ごしらえが起き、数百msのコマ落ちになっていた）
      stage('絵を画面へ送っています', 'first');
      // 絵（texture）は最初の一枚で一度に送らず、数コマに分けて先に送る。iPhone（WebKit）は一コマに 130MB を送ると
      // WebContent の作業用の写しが一度に積み上がり、2GB の壁を越えて落ちていた（10/19 実機で確かめ）
      // 分割転送の待ちで通常の描画が割り込むと、残りの絵を一括転送してしまう。
      // 転送と画像の片付けが済んでから、戦場を描く輪へ渡す。
      if (!tool && !isNorender()) { LT.texPace = await paceTextureUploads(b.scene, () => my === this.startSeq, [],
        (done, total) => ldPart('first', done * .8, total)); if (my !== this.startSeq) { b.dispose(); return; } }
      let hiddenLater = null;   // K1502
      const LT_SEEN = new WeakMap();   // K1360：空描きで見た材質（この戦の支度の間だけ）
      const seat = () => {
      this.battle = b;
      // kaito 11/15「QR は戦の前だけ。戦が始まってから出ると見づらい」：支度の画面で出した QR は、戦が始まったら下げる（つながりは残る）
      if (!tool && !isNorender()) import('./phone_sword.js').then((m) => m.hideSwordPair()).catch(() => { /* 無くても戦は進む */ });
      if (/[?&]coop=(host|guest)/.test(location.search) || window.__coop) import('./net_coop.js').then((m) => m.attachCoop(b, this)).catch((e) => { window.__coopErr = String((e && e.stack) || e); console.warn('オンラインの層を読めません', e); });   // ?coop= が付いた時だけ（ソロは読まない）
      noteBattleStart(BATTLES[i]?.id || b.def.key, BATTLES[i]?.name || b.def.name);   // 戦の途中で落ちたかの印（crash_note.js）
      this.hud.show(true);
      };
      // 前倒しの間は、戦を描く輪・札・操作に渡さない（E.b に控え、描く一枚の間だけ this.battle に置く）
      if (E && !E.open) { E.b = b; E.seat = seat; } else seat();
      const own = () => my === this.startSeq && (this.battle === b || !!E && !E.open && E.b === b);
      const withB = (fn) => { if (this.battle || !own()) return fn(); this.battle = b; try { return fn(); } finally { if (this.battle === b) this.battle = null; } };
      const drawB = (sc = b.scene, fresh) => withB(() => draw(sc, fresh));
      stage('最初の画面を描いています');
      // 解像度を戻すのは描く前（描いた後にキャンバスの大きさを変えると、その一枚が消えて黒いコマになる）
      
      // 11/22 K626：最初の一枚の前に、まだ組んでいない描き方（布陣の後に出来た物・初めて見える物）を裏で組んで出来上がりを待つ（描く所で組むと 0.3〜0.7 秒止まった。佐和山）
      // 12/11 改修14：動かない物の束（static_batch.js）を、開戦後でなくこの支度の間に作り切る（組みと送りも下の支度に乗る）
      if (!tool && !isNorender()) { const tS = performance.now(); try { await staticBatchPrepare(b, () => own(), preparationFrame); } catch (e) { LT.sbPrepErr = String(e?.message || e); } LT.sbPrep = Math.round(performance.now() - tS); { const tF = performance.now(); try { LT.fallenPre = await fallenPrebake(b.army, () => own(), preparationFrame); } catch (e) { LT.fallenPreErr = String(e?.message || e); } LT.fallenPreMs = Math.round(performance.now() - tF); } if (my !== this.startSeq) { b.dispose(); return; } }
      if (!tool && !isNorender() && !/[?&]k626old/.test(location.search)) {
        const tP = performance.now();
        try { withB(() => b.player?.liveWarmPrep?.()); } catch (e) { /* 0.4秒の裏組みに任せる（12/15 クラウドわ） */ }
        try { battleShadow(); if (K1360) LT.dry1 = await dryDraw(renderer, b.scene, camera, () => drawB(), () => own(), preparationFrame, LT_SEEN); else await compileBattleSlice(renderer, b.scene, camera, b.scene, () => my === this.startSeq, 4000); } catch (e) { /* 描く時に組む */ }
        LT.preFirstMs = Math.round(performance.now() - tP);
        if (own()) { const tG = performance.now(); try { LT.geoPace = await paceGeometryUploads(b.scene, camera, () => own(), drawB); } catch (e) { LT.geoPaceError = String(e?.message || e); } LT.geoPaceMs = Math.round(performance.now() - tG); }
        if (!own()) { if (my !== this.startSeq) b.dispose(); return; }
      }
      const t2 = performance.now();
      if (!isNorender()) drawB();
      LT.firstDraw = Math.round(performance.now() - t2); LT.rehearseSteps = [];
      // 11/22 K626（星1「支度で固まる」）：最初の一枚・下稽古（顔づくり）・二枚目を一続きにすると一つの止まりに重なっていた（本能寺 CPU3倍で 0.54 秒）。間で一コマずつ譲る
      const k626Gap = async () => { if (!tool && !isNorender() && !/[?&]k626old/.test(location.search)) await preparationFrame(); return own(); };
      // 下稽古（10/28）：兵・景色・人の見た目だけを六十分の一秒だけ進めてもう一枚描く。束ね・水面・近くの人の替わりで
      //   開戦の最初のコマに組まれていた描き方（三方ヶ原で十余り）を幕の内で済ませる。戦の時計・台詞・段取りは進めない
      if (!tool && !isNorender() && b.player?.u && !window.__noRehearse) {
        // 下稽古の回数（x_rehearse=N で替えて測る）。戦の最初の十秒に描き方が三十余り新しく組まれ、iPhone で 100〜200ms の止まりが出ていた
        //   （人・馬具・前立・建物の近くの変種が、現れた時に初めて描かれる）。幕の内で何コマか進めて先に組ませる。
        const rehearseN = Math.max(1, Math.min(60, ((window.__apx && window.__apx.rehearse) | 0) || +(/[?&]rehearse=(\d+)/.exec(location.search) || [])[1] || REHEARSE_DEFAULT));
        // 11/22 K626：下稽古では一コマに作る人を一人に絞り、作り残しがある間は下稽古を続ける（三十コマまで）。最初の一枚の止まりを 0.3 秒の内に
        const k626Slice = !/[?&]k626old/.test(location.search);
        if (k626Slice) HSTAT.formForce = 1;
        for (let rk = 0; rk < rehearseN || (k626Slice && HSTAT.formWant > 0 && rk < 30); rk++) {
          if (!await k626Gap()) break;
          let tR = performance.now(), tW = 0;
          try {
            if (k626Slice) { withB(() => b.rehearseLook(1 / 60, input, 1)); input.endFrame(); tW = performance.now() - tR; if (!await k626Gap()) break; tR = performance.now(); withB(() => b.rehearseLook(1 / 60, null, 2)); }
            else { withB(() => b.rehearseLook(1 / 60, input)); input.endFrame(); }
          } catch (e) { LT.rehearseError = String(e?.message || e); break; }
          const tL = performance.now();
          if (!await k626Gap()) break;
          const tD = performance.now();
          if (K1360) { LT.dryN = (LT.dryN || 0) + await dryDraw(renderer, b.scene, camera, () => drawB(), () => own(), preparationFrame, LT_SEEN); if (!own()) break; }
          else drawB();
          LT.rehearseSteps.push(Math.round(tW) + '/' + Math.round(tL - tR) + '/' + Math.round(performance.now() - tD));
          if (k626Slice) LT.rehearseN = rk + 1;
        }
        // 12/11 K727 F20：進軍の序のある戦は、序の後に立つ配置の所の見え方も先に下稽古する（束の入れ物・絵・描き方を開戦の一瞬に重ねない）。手取川で開戦の絵が増えたので既定は切（?f20pw=1 の時だけ動く）。終わりに出発の所の絵へ戻す
        try { LT.proWarm = await proWarm(b, camera, () => drawB(), k626Gap, HSTAT); if (LT.proWarm && await k626Gap()) { withB(() => b.rehearseLook(1 / 60, null)); if (await k626Gap()) drawB(); } } catch (e) { LT.proWarmErr = String(e?.message || e); }
        HSTAT.formForce = 0;
        // K1360：一人だけの形を大きな束へ詰める仕事（units.js soloDraw・一コマに少しずつ）を、札の裏で詰め終えてから始める。
        //   前は見本を何百回も描く間に詰まっていた。見本を後回しにした分だけ詰め残り、戦の最初の数秒の描く回数が一割余り多かった
        if (K1360 && b.army?.batchDraw && own()) try {
          const tS = performance.now(), A = b.army;
          // 束の兵の動きの焼き・姿・色を、ここで終わらせる（前は見本を何百回も描く間に済んでいた。残すと戦の中では一コマ 3ms ずつしか焼かず、稲葉山で五十人余りが角ばった体のまま始まった）
          let bk = 0;
          for (; bk < 400 && performance.now() - tS < 6000; bk++) {
            const more = vatPrepPending(); vatPrepSend(); updateHumans(b, 0); A.batchDraw(camera); A.restoreBatchRoots();
            if (!more && !vatPrepPending()) break;
            if (!await k626Gap()) break;
          }
          // 遠くの兵の軽い形（面の間引き・一つ 10〜40ms）も先に作る。残すと戦の始めの数秒に固まる
          { const tV = performance.now(); let fn = 0; while (performance.now() - tV < 2500 && vatFarWarm(camera)) { fn++; if (!await k626Gap()) break; } LT.farWarm = [fn, Math.round(performance.now() - tV)]; }
          LT.bakeEnd = [bk, +vatPrepPending(), Math.round(performance.now() - tS)];
          const tP = performance.now();
          const left = () => { const B = A.batch; let n = 0; if (B) for (const m of [B.map, B.mapM]) for (const e of m.values()) if (e.im.count > 0 && e.im.count <= 2) n++; return n; };
          let low = Infinity, still = 0, k = 0;
          for (; k < 90 && still < 10 && low > 0 && performance.now() - tP < 1200; k++) {
            A.batchDraw(camera); const n = left(); A.restoreBatchRoots();
            if (n < low) { low = n; still = 0; } else still++;
            if (!await k626Gap()) break;
          }
          LT.solo = [k, low, Math.round(performance.now() - tS)];
          if (own()) LT.dryN = (LT.dryN || 0) + await dryDraw(renderer, b.scene, camera, () => drawB(), () => own(), preparationFrame, LT_SEEN);
          { const tH = performance.now(); battleShadow();
            if (K1225HID && K1360L) {   // K1360（12/27）：この戦の始まりの一分に本当に描く物だけを、札の裏で組む（k1360_prog.js）
              if (K1820PG && own()) yajiriPrep(b.scene);   // K1820k：地面の矢印の板を先に作る（隠したまま）
              const { PROG_LIST } = await import('./k1360_prog_list.js'), pick = own() ? progPick(b.scene, [...(LT.programs?.peek?.() || []), ...(K1820T2 ? (b.standardProgramSamples?.() || []).map((o) => o?.isMesh ? o : o?.userData?.std?.cloth).filter((o) => o?.isMesh).concat((await import('./k1360_mihon.js')).bodySamples(b)) : [])], PROG_LIST[BATTLES[i]?.id]) : [];
              if (LT.programs) LT.programs.peek = null;
              const w = await progWarm(renderer, b.scene, camera, own, preparationFrame, pick);
              LT.hidden = w.stat;
              hiddenLater = async () => { await w.rest(() => my === this.startSeq && this.battle === b && !!this.deployment); await w.finish(() => own() && !b.over, realFrame); }; }
            else if (K1502) { const ex = K1225HID ? [] : LT.programs?.soon?.() || [];   // 布陣図を見ている間（戦の時計が止まっている間）に組む。戦が動き出したら止め、残りは映る時に組む
              // K1881（12/30）：パソコンは古い道（場の全部＝約 500 を布陣図の間だけ組む）で、戦が動き出すと残りを映った時に組んでいた（関ヶ原 50 秒で 19 本・2 秒）。
              //   携帯と同じ表（k1360_prog_list.js）の「始まりの一分に本当に描く物」を先に札の裏で組み、その後で今までの道を続ける。?k1881pc=0 で前
              let wPC = null;
              if (K1881PC && K1360L && !K1225HID && own()) { if (K1820PG) yajiriPrep(b.scene); const { PROG_LIST, PROG_LIST_PC } = await import('./k1360_prog_list.js'), bid = BATTLES[i]?.id; wPC = await progWarm(renderer, b.scene, camera, own, preparationFrame, progPick(b.scene, K1881PK ? ex.concat(LT.programs?.peek?.() || []) : ex, (PROG_LIST[bid] || '') + ' ' + (PROG_LIST_PC[bid] || ''))); LT.hiddenPC = wPC.stat; }
              hiddenLater = async () => { if (wPC) await wPC.rest(() => my === this.startSeq && this.battle === b && !!this.deployment); const t = performance.now(); LT.hidden = await compileHidden(renderer, b.scene, camera, () => my === this.startSeq && this.battle === b && !!this.deployment, preparationFrame, LT_SEEN, 8000, ex, K1225HID); LT.hidden.push(Math.round(performance.now() - t));  if (wPC) await wPC.finish(() => own() && !b.over, realFrame); }; }
            else { LT.hidden = await compileHidden(renderer, b.scene, camera, () => own(), preparationFrame, LT_SEEN, 6000, K1225HID ? [] : LT.programs?.soon?.() || [], K1225HID); LT.hidden.push(Math.round(performance.now() - tH)); } }
          LT.soloMs = Math.round(performance.now() - tS);
        } catch (e) { LT.soloErr = String(e?.message || e); }
      }
      // 12/27 クラウド F73（?f73face=2・既定は切）：今いる兵の顔（近くの名のある将 → 今いる全員）を、戦の中（warmLater）でなく読み込みの札を下ろす前に作る。
      //   戦の中では一段（stroke 一回 265ms・createImageBitmap 一回 200ms・iPhone 874 CPU 4 倍遅く）が描きのコマに乗り、250ms 超のコマが増えていた（d07・d15）。
      //   作る顔と絵は同じ（後の warmLater は作った顔を飛ばす）
      //   ?f73face=3：近くの名のある将（80m 内）だけ前倒しし、ほかの兵の顔は =1 と同じく戦の中で一段ずつ（読み込みの増えを小さく）
      if (/[?&]f73face=[23](&|$)/.test(location.search) && !tool && !isNorender() && !firstBattle && !window.__nofw && HUMd.ready && own()) { const tF = performance.now();
        try { LT.f73faceNear = await warmBattleFaces(b, () => own(), true, 80); if (own() && !/[?&]f73face=3(&|$)/.test(location.search)) LT.f73faces = await warmBattleFaces(b, () => own(), true); } catch (e) { LT.f73faceErr = String(e?.message || e); }
        LT.f73faceMs = Math.round(performance.now() - tF); }
      // 12/27 クラウド F73（?f73link=1・既定は切）：読み込みの札を下ろす前に、組み始めた描き方を全部繋ぐ（組み上がりを待つのは読み込みの間。開戦のコマでは待たない）。
      //   コマを譲らずにその場で繋ぐ（譲ると読み込みの間に描くコマが増え、布陣図の下の兵の絵の動きが進んで画素が替わった：仙石堀 184 画素・描いたコマ 3072→3108）。
      //   ?f73link=2：出来ていない物は一コマ譲って待つ（読み込みの札は動き続ける・最長 15 秒）
      if (F73LINK && !tool && !isNorender() && own()) { const tK = performance.now(); let nW = 0, k = 0; const yieldW = /[?&]f73link=2(&|$)/.test(location.search);
        for (; k < 3000 && performance.now() - tK < 15000; k++) { let wait = 0; for (const p of renderer.info.programs || []) { if (p.__f73k || !p.program) continue; if (!yieldW || p.isReady()) { try { p.getUniforms(); } catch (e) { /* 描く時に繋ぐ */ } p.__f73k = 1; } else wait++; } if (!wait) break; nW = Math.max(nW, wait); if (!await k626Gap()) break; }
        f73LinkLater(renderer.info.programs || []); LT.f73link = [nW, k, Math.round(performance.now() - tK)]; }
      LT.first = LT.renderOnly = Math.round(performance.now() - t2);
      LT.profile = { 読み込み: (LT.defs || 0) + (LT.assets || 0), 組立て: LT.buildOnly, 人の支度: LT.humansWarm || 0, 絵の支度: LT.compile, 描画: LT.renderOnly };
      if (previousProfile) { LT.previousProfile = previousProfile; LT.change = {}; for (const key of Object.keys(LT.profile)) LT.change[key] = LT.profile[key] - (previousProfile[key] || 0); }
      LT.total = Math.round(performance.now() - t0);
      // 開戦後に送られる絵（馬・具足）も、10 秒・40 秒後にもう一度手放す
      const freeLater = () => { for (const ms of [10000, 40000]) b.defer(ms, () => {
        if (!own()) return;
        freeUploadedImages(b.scene, () => own()).catch(() => { /* 手放せなくてもよい */ });
      }); };
      if (!E || E.open) freeLater(); else E.gate.then((ok) => { if (ok) freeLater(); });
      // 図鑑は地図の部品も読むので、戦ができる前の読み込みに重ねない。
      // 図鑑は開いた時に読む。戦場では地図の部品を先読みしない。
      b.startTiming = { loadingMs: LT.total, readingMs: 0, deploymentMs: 0, introMs: 0, ready: false };
      LT.startTiming = b.startTiming;
      console.info('読み込みの時間（千分の一歩秒）', JSON.stringify(LT));
      if (!tool && !isNorender() && !E) ldLearn({ defs: LT.defs, assets: LT.assets, build: LT.buildOnly, warm: LT.humansWarm, compile: LT.compile, first: LT.first });
      // 今いない顔の組（後から出る援軍の分）は、心得と開戦の札を読んでいる間（戦の時計が止まっている間）に作る。
      //   戦が動き出したら止め、残りは近づいた時に一コマ一つずつ作る（humans_runtime の crowdFace）。10/28
      if (!tool && !window.__nofw && HUMd.ready) {
        const resting = () => own() && (this.paused || this.hud.introWaiting || !!this.deployment || !!this.pendingIntro);
        // K1360：札の間にやっていた物（近くの名のある将の顔 → 今いる兵の顔 → 近くの兵の形 → 後詰の将の形 → 兜の型 → 残りの顔）を、布陣図の間に順に作る。
        //   戦が動き出したら、形と兜は止める（要る時に一人ずつ作る）
        const warmLater = async () => {
          const alive = () => own() && !b.over;
          if (K1360 && !firstBattle) {
            LT.facesNear = await warmBattleFaces(b, alive, true, 80);
            LT.faces = await warmBattleFaces(b, resting, true);
            if (resting()) await prefetchHumanShapes(b, camera, 700, resting);
            if (resting()) LT.resHold = await holdReserveShapes(b, 900, resting);
          }
          if (K1360 && resting()) { await realFrame(); LT.bowlPre = await warmBowlsLater(b, resting); }
          LT.facesLater = await warmBattleFaces(b, resting);
        };
        // 12/25 K1506①：足軽・雑兵・侍・武将の具足の軽い段（meshopt）も、形が読み終わり次第この札の間に一段ずつ作る（k705_bushou.js k705MoptLater・?k1506m=0 で前）
        import('./k705_bushou.js').then((K) => K.k705MoptLater(() => [...b.army.units, ...(b.army.reserveUnits || [])], resting, realFrame)).then((n) => { LT.moptLater = n; }).catch(() => { /* 着せる時に作る */ });
        { const wl = warmLater().catch(() => { /* 戦の中で作る */ }); if (F63WARM()) this._f63wl = wl; }
      }
      // K214「最小限で始め残りは遊びながら足す」：倒れの変種の描き方（討たれた時に要る）を、札と布陣図を見ている間に組む
      // 12/25 1.14 の実機の通しの天王寺の落ち（205 秒目・iPhone 16 Pro）：落ちた八戦は組んだ描き方が 377〜427 本。携帯の見なしで天王寺の 211 秒目は 385 本のうち 160 本（42%）が
      //   一度も描くのに使われていなかった（後回しの見本 543 個を戦の中で三コマに一つずつ組み続けるため）。iOS では組んだ描き方が WebContent と GPU の記憶を持つので、
      //   後回しの組みは休みの間（札・布陣図・止め）だけにし、戦が動き出したら止める（要る変種はその時に組む）。?k1225prog=0 で前・パソコンは前のまま
      const K1225PROG = STEP_RELOAD_ON && !/[?&]k1225prog=0(&|$)/.test(location.search);
      if (LT.programs?.later) { const later = LT.programs.later; LT.programs.later = null; const restingNow = () => this.paused || this.hud.introWaiting || !!this.deployment || !!this.pendingIntro; later(() => own() && !b.over && (!K1225PROG || restingNow()), () => this.paused || this.hud.introWaiting || !!this.deployment || !!this.pendingIntro).then((ms) => { LT.fallenLaterMs = ms; }).catch(() => { /* 戦の中で作る */ }); }
      if (E && !E.open) { E.ready = true; LT.earlyReady = Math.round(performance.now() - t0); await E.gate; if (my !== this.startSeq || this.battle !== b) return; }   // 支度は済んだ。『出陣』を待つ
      const readingBegan = performance.now();
      // 戦の支度は済んだ。話を読んでいる間に「あと約1秒」を残したまま止めない（11/8 墨俣 五4）
      if (ldPlan) { ldPlan.ready = true; clearInterval(ldIv); ldIv = 0; ldStallOff(); const left = $('ld-left'); if (left) left.textContent = ['inou', 'tennoji', 't08_nejirozaka', 'shiga'].includes(ldPlan.battle) ? '' : '支度ができました'; $('loading').querySelector('.ldmon')?.removeAttribute('data-sec'); }
      if (K1360) endPV();   // 支度が済んだら予告をそこで締める
      if (K1517) $('loading').style.setProperty('--ld-progress', '100%');
      else if (!K1502) await reader.wait();
      if (K1517) { let over = 0; await Promise.race([pvDone, new Promise((r) => { over = setTimeout(() => { LT.pvCut = 1; document.getElementById('k1304')?.remove(); r(); }, 4000); })]); clearTimeout(over); }
      else await pvDone;   // K1304：予告を見終える（▶▶ で飛ばせる）まで出陣しない
      b.startTiming.readingMs = Math.round(performance.now() - readingBegan);
      reader.dispose();
      if (this.loadingReader === reader) this.loadingReader = null;
      if (my !== this.startSeq) return;
      stage('戦の支度ができました');
      clearInterval(ldIv); ldIv = 0;
      $('loading').style.setProperty('--ld-progress', '100%');
      $('loading').classList.add('ready');
      const steps = $('ld-steps');
      if (steps) for (const step of steps.children) { step.classList.remove('current'); step.classList.add('done'); }
      { const bar = document.querySelector('#loading .ldbar i'); if (bar) { bar.style.transition = 'transform .3s linear'; bar.style.transform = 'scaleX(1)'; } if (!quietDeparture && !K1360) await new Promise((r) => setTimeout(r, 350)); }   // 残りを急に消さず、満ちてから閉じる（kaito 10/23 稲生 37）
      if (my !== this.startSeq) return;
      // K564：裏の糸（textures.js flagWorker）の旗の仕上げを待ってから、残りを主の糸で仕上げる（最長 2.5 秒）
      try { await (K1360 ? Promise.race([flagsReady(), new Promise((r) => setTimeout(r, 300))]) : flagsReady()); } catch (e) { /* 待たずに進む */ }
      if (my !== this.startSeq) return;
      try { settleAllFlags(); } catch (e) { /* 仕上げは後のコマでもよい */ }
      // 12/25 F41（K727 稲葉山の重さ・?f41k13=1・既定は切）：iPhone 874 見なし描かずの一番長い一歩（六本とも 1.6秒・230〜296ms）は、湧きの仕事で足す『佐久間信盛の備』の騎馬の将の
      //   addUnit 171〜233ms＝K697S（侍の形）の立ち姿と座り姿の写し（k1345Geo・三万二千の三角を骨で曲げる）を戦の中で初めて作る所。?f82pre の作り置きは、作る時に K697S がまだ読めておらず空だった（K1345_PRE 0件）。
      //   読み込みの札の裏で K697S・K697 の読みを待ち（最長 3 秒）、侍の形の立ち姿と座り姿・今馬に乗る兵の形を先に作る（乱数は k1345_buhin.js の空引きで前と同じ・形と見た目は同じ）
      // 12/27 F41（F75 の七旗の関所：?f41k13 単独で泗川 b 31→36・耳川 31→34）：前は札の裏で await import と読みの待ち（最長 3 秒）を挟み、その一休みの間に
      //   道具（all_battles）の流しが札の閉じる前に歩き始め、開戦の札・pendingIntro・beginPlay の順が旗なしと替わって、地図の駒と兵の居所がずれた（待ちを抜いても import の await だけで同じに出た）。
      //   読みは戦の支度の頭（上の ?f41k13 の早出し）で始めておき、ここでは待たない：K697S が読めていれば侍の形を今先に作り、読めていなければ戦の中で作る（前の通り）。await を一つも挟まない
      if (/[?&]f41k13=1(&|$)/.test(location.search)) { const tK = performance.now(); try { if (F41K697_ON?.sam && !F41K697S.ready) f41LoadK697S(); if (F41K697_ON?.on && !F41K697.ready) f41LoadK697(); if (F41K697S.ready || !F41K697_ON?.sam) { const sk = new Set(['s', 'a']); for (const u of b.army?.units || []) if (u.mounted && u.look) { const D = f41K1345Kind(u.look, u); if (D) sk.add(D.key); } f41K1345Prewarm(sk); } else if (window.__loadTimes) window.__loadTimes.f41k13skip = 1; } catch (e) { /* 戦の中で作る */ } if (window.__loadTimes) window.__loadTimes.f41k13 = Math.round(performance.now() - tK); }   // 読み込みが延びた ms（確かめの道具で読む）
      // 12/25 F41（?f41gcw=<ms>・既定は切）：開戦すぐ（3.4〜3.7秒）の一歩 126〜176ms は、読み込みの残りのごみの大きな掃除（一コマで山が 140MB 減る）。札を閉じる前に主の糸を空け（暇な間の掃除へ回す）、戦の中へ持ち込まない試し
      { const m = /[?&]f41gcw=(\d+)/.exec(location.search); if (m) { const tG = performance.now(), until = tG + Math.min(3000, +m[1]); while (performance.now() < until) await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 200 }) : setTimeout(r, 50))); if (window.__loadTimes) window.__loadTimes.f41gcw = Math.round(performance.now() - tG); if (my !== this.startSeq) return; } }
      // 12/24 クラウド F63（?f63warm=1・道具の __apx.f63warm も・既定は切）：読み込みの後の暇な間の作り置き（warmLater：顔・人の形・後詰の将の形・兜の鉢）を、
      //   札を閉じる前に終わりまで待つ。待たないと、作り置きの進み具合（実の時間）で形の控えの有る無しが回ごとに変わり、同じ種の戦の答えが分かれた（設楽原・岐阜城）
      if (F63WARM() && this._f63wl) { try { await this._f63wl; } catch (e) { /* 戦の中で作る */ } this._f63wl = null; if (my !== this.startSeq) return; }
      if (/[?&]f41gf=1(&|$)/.test(location.search)) { try { const t = performance.now(); f41WallGridAllM(b.army); if (window.__loadTimes) window.__loadTimes.f41gf = Math.round(performance.now() - t); } catch (e) { /* 戦の中で作る */ } }   // 12/25 F41：槍の壁の升を札の裏で作り切る（army_anim.js f41WallGridAll）
      if (/[?&]f63srcfree=1(&|$)/.test(location.search)) { try { (await import('./astc_rt.js')).f63SrcFree(); } catch (e) { /* 手放さずに続ける */ } }   // 12/25 F63（?f63srcfree・既定は切）：写しの元だけの ASTC の中身を支度の終わりに手放す（astc_rt.js f63SrcFree）
      try { b.warmStep?.(); } catch (e) { /* 一歩目でやる */ }   // 12/05 F03：開戦の一歩目の重さを読み込みの札の裏へ（battle.js warmStep）
      curtainK1494();
      hideLoading();
      const def = battleDefinition(i);
      // 開戦の大見出しは、始めの一時停止を解いた瞬間に出す
      this.pendingIntro = () => {
        // 支度を待たずに進める試走へ、開戦前の札を遅れて重ねない。
        // 通常の出陣は零秒のままなので、読む時間と開戦の停止を保つ。
        if (this.battle !== b || b.t > 0 || b._prologue?.t > 0.5 || b.over || b.ended) return;   // 12/08 進軍の序の間は戦の時計が 0 のまま。歩き出した後に札を重ねない
        // 11/6 crit_inou（kaito 五-4）：稲生も始まりの札（戦の名・年・両軍・二三行・始める釦）を出す（前は稲生だけ省いていた）
        // 途中の段から続ける時（保存・不具合からの組み直し）は、戦の前の話の札を出さず名だけ（K046「再開で戦の前の話に戻る」）
        const resuming = !!b.resumeCp || b.resumedFrom !== undefined;
        if (def.sides && !resuming) this.hud.intro(def.sides, BATTLES[i].name, def.date(b).split('　')[0]);
        else this.hud.banner(BATTLES[i].name, BATTLES[i].year);
        sfx('horagai', 0.6);
      };
      sfx('taiko', 0.8);
      // 砦の戦（def.gungi のある戦）だけ、開戦の前に軍議の画面を一度だけ挟む（ほかの戦・画面の流れは変えない）
      // 全軍の攻め口と布陣は総大将が決める。足軽大将も預かった一手の下知に従う。
      const canGungi = !!this.G.lord;
      if (gungiAvailable(def) && canGungi && !this.battle._gungiDone) { this.battle._gungiDone = true; openGungi(this, this.battle, beginPlay); } else beginPlay();
      if (hiddenLater) hiddenLater().catch(() => { /* 映る時に組む */ });
      window.__startFrames = [];
      return b;
    };
    // 前倒しの間の失敗は札を出さずに捨てる（『出陣』で普通に始め直す）
    const runEarly = async () => { try { return await run(); } catch (e) { if (E.open) throw e; console.warn('前倒しの支度を捨てる', e); (window.__earlyErrs ||= []).push(String(e?.stack || e).slice(0, 400)); if (this.early === E) this.earlyDrop(); } };
    return new Promise((resolve) => setTimeout(() => guarded(E ? runEarly : run, () => this.startBattle(i))().then(resolve), 60));
  },

  replayFirst(b) {
    if (isNorender() || b.def.dojo || b.def.mapCastle || b.def.town || this.G?.lord || b.tracker.main !== true || b.result?.down) return false;
    let view = null;
    const toResult = () => { this.deployment = null; this.endBattle(b, true); };
    // 地図を見終えたら、山場の数秒を HUD の無い 3D のスローで見返す（replay_3d.js・Q7/O5）。地図を触って飛ばした時は見せない
    const then3d = (skipped) => {
      let v3 = null;
      if (!skipped && this.battle === b) try { v3 = replay3d(b, this, toResult); } catch (e) { console.warn('3D の見返しを作れない', e); }
      if (v3) this.deployment = v3; else toResult();
    };
    try { view = replayMap(b, BATTLES[b.index]?.name || '', then3d); } catch (e) { console.warn('振り返りの地図を作れない', e); }
    if (!view) return false;
    this.deployment = view;
    this.hud.show(false);
    return true;
  },
  releaseBattleFrame(b) {
    if (this.battle !== b) return;
    resetCompileDefer();
    cancelAnimationFrame(loopFrame);
    resetCompileDefer();
    this.battle = null;
    loopBattle = null;
    if (disposeFinish()) this.battleReleasePending = true;
    loopFrame = requestAnimationFrame(loop);
  },

  stopBattle() {
    returnRank();   // 待合の「強さを揃える」で借りた身分を返す
    if (this.early) { this.stopping = true; try { this.earlyDrop(); } finally { this.stopping = false; } } this.earlyWant = null;
    const endedKey = this.battle?.def.key;
    markInBattle(false);   // 12/04 youken E1：戦の外へ出たら「戦の途中で落ちた」と見なさない（ホームで落ちて前の戦へ戻らないように）
    // K735：名前で招いた二人の戦は、この戦かぎり（次の戦は一人に戻す）。つながりも閉じる
    if (window.__coop?.used) { try { this.battle?.net?.dispose?.(); } catch (e) { /* 閉じられなくても進む */ } window.__coop = null; }
    document.getElementById('sword-pair')?.style.bottom && document.getElementById('sword-pair').remove();   // K254：戦の隅の QR を下げる
    const hadBattle = !!this.battle;
    cancelAssetReads((name) => name.startsWith('dem_') || name === 'voice');
    releaseWarSpeech();
    flushWinSlice();   // 12/25：前の片付けの残りを先に全部返す
    this.startSeq = (this.startSeq || 0) + 1;
    document.querySelectorAll('dialog.battle-resume').forEach((d) => d.dispatchEvent(new Event('cancel')));   // J-3：番号を進めた後で、待っている札を「最初から」で閉じる（J-1 が片付ける）
    this.loadingReader?.dispose(); this.loadingReader = null;
    clearTimeout(this.horseTimer); this.horseTimer = 0;
    if (this.deployment) { this.deployment.dispose(); this.deployment = null; }
    document.querySelectorAll('.rojo-screen').forEach((e) => (e.__close ? e.__close() : e.remove()));   // 籠城の日送りの札（鳥取城）を次の戦へ持ち越さない
    closeGungi();   // 軍議の途中で題へ戻る・やり直す時、軍議の札とカメラを閉じる（残ると題の画面を覆う）
    this.townShop = false;
    this.hud.root.classList.remove('town');
    if (this.battle) {
      try { releaseBattleAudio(); } catch (e) { /* 音の手放しで戦の後始末を止めない */ }
      this.memDirty = true;   // 重い場面を一度組んだ印（iPhone は次の重い場面の前に読み込み直す。memReloadGate）
      const scene = this.battle.scene;
      if (F84EXIT) { const B = this.battle, D = B.def; if (D) for (const k of Object.keys(D)) { const v = D[k]; if (v === B) { try { D[k] = null; } catch (e) {} } else if (v && typeof v === 'object' && v.rt === B) v.rt = null; } }   // 12/27 F84 ?f84dom=1：戦の定義（模組の中で次の戦まで残る）に掛けた手（山崎・八尾若江の monoKeepOpen の keep.rt）が前の戦を掴んでいたのを外す
      teardownNoReadback(this.battle, true);   // 12/23 K564：片付けの間は形を GPU から読み戻さない（k1223_winmem.js・下で下ろす）
      this.battle.dispose(); this.battle = null;
      if (F84EXIT) import('./gore_k786.js').then((m) => m.k786Reset()).catch(() => {});   // 12/27 F84 ?f84dom=1：切れた部位の残り（gore_k786 の G.live）が前の戦の army→rt を掴んでいた（k786Reset は誰も呼んでいなかった。静かな import は模組の読みの順を変えて busho3d の K697_B3OWN が初期化前になるので、後から読む）。Android の30戦で残った3戦の持ち主
      // 12/27 F84 ?f84dom=1：上の行は戦の定義に直に掛けた戦（天王寺岡山の ctx._okaRt＝okayamaguchi.js:275）も外す。外さないと、その戦は次に同じ戦を遊ぶまで題で残っていた（旗なしで +20MB・?f41ix の索引が付くと +56MB）
      if (F84EXIT) k1606B = null;   // 12/28 F84 ?f84dom=1：K1606 の「今の戦」の覚え（描く度に置く）が、前の戦を題でも次の戦の初めの描きまで掴んでいた（null なら次の戦で置き直すだけ）
      if (F84EXIT) taskHudDrop();   // 12/27 F84 ?f84dom=1：任務の帯（#k1491）が掴んでいた前の戦を外す
      if (F84FREE) f84FreeUnused();   // 12/26 F84 ?f84free=1（?f10tfheld=1 と組）：抜けた戦で使わなかった残しの絵を放す
      if (window.__k1223NoRb) { WINSLICE.flushAll++; window.__gpuOnly?.flushDispose?.(true); }   // 戦の中で後のコマへ回してあった形も、ここで読み戻さずに返す
      this.battleReleasePending = true;
      if (renderPass?.scene === scene) renderPass.scene = null;
      this.hud.reset();
      for (const k of ['allyCandidates', 'allyCandidatePool', 'unitOwn', 'unitAllies']) if (this.hud[k]) this.hud[k].length = 0;   // K643（11/24 Sanae）：名のある味方の札の控えが前の戦の隊（Unit の形ごと）を掴んでいた
      clearTeamCards();   // K626（11/23 クラウドわ）：隊の札の rtOf が前の戦の Battle を掴んだまま残っていた（mem-retain 設楽原・稲葉山）
      this.pendingIntro = null;
      loopBattle = null;
      if (performance.memory) {
        (window.__loadTimes ||= {}).afterDispose = {
          usedJSHeapSize: performance.memory.usedJSHeapSize,
          totalJSHeapSize: performance.memory.totalJSHeapSize,
          heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576),
        };
      }
    }
    releaseBattleAssets();
    if (disposeFinish()) this.battleReleasePending = true;
    teardownNoReadback(null, false);
    if (hadBattle) startWinSlice(endedKey);   // 12/25：片付けで捨てた数を記録し、?k1225ws=1 なら積んだ形・絵を数コマに分けて返す
    this.renderer.setRenderTarget(null);
    this.renderer.setScissorTest(false);
    // 12/09 おかしい所 000a（570・588・628・667・686・721・786・872・887・907・917・932・948・962・977）：次の戦の始まりに前の戦の絵が映った。
    //   戦を片付けても画面（キャンバス）には前の戦の最後の一枚が残り、次の戦の最初の一枚が出るまでそれが見えていた。片付けた時に黒で塗り消す（?k786=0 で前）
    if (hadBattle && !/[?&]k786=0/.test(location.search)) { try { const cc = this.renderer.getClearColor(new THREE.Color()), ca = this.renderer.getClearAlpha(); this.renderer.setClearColor(0x000000, 1); this.renderer.clear(true, true, true); this.renderer.setClearColor(cc, ca); } catch (e) { /* 塗れなくても進む */ } }
    this.renderer.shadowMap.autoUpdate = true;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.renderLists.dispose();
    clearEdgeDark();   // 深手・疲れで暗くなった四隅を、評価・城下の画面に持ち越さない
    lockHint(false);
    if (window.speechSynthesis) speechSynthesis.cancel();
    canvas.style.filter = ''; document.querySelector('.photogrid')?.remove(); $('photoui').hidden = true;
    this.photo = null; this.mapOpen = false; this.slowmo = 0;
    this.hud.root.classList.remove('photo');
    this.hud.show(false);
    silence();
    if (document.exitPointerLock && locked) document.exitPointerLock();
    $('pause').hidden = true; $('pause').innerHTML = '';   // 札・確認・任務の中身も空にする（BI）
    this.paused = false;
    if (!hadBattle) return;
    const memory = this.renderer.info.memory;
    const rows = (this.teardownMemory ||= []);
    rows.push({ battle: endedKey, geometries: memory.geometries, textures: memory.textures,
      programs: this.renderer.info.programs?.length ?? 0,
      heap: performance.memory?.usedJSHeapSize ?? null });
    if (rows.length > 3) rows.shift();
  },

  endBattle(b, replayed = false) {
    returnRank();   // 評定と出世は本人の身分で
    // 12/12 F11（K516×K728）：戦の字幕（sound_k782 の k782sub）は時計で消える（2〜4.5秒）ので、台詞の途中で戦が終わると結果の札・ホームの上に残り、札の目標の行を隠した。戦の終わりで消す。?k782hs=0 で前
    if (!/[?&]k782hs=0(&|$)/.test(location.search)) hideSub();
    // 11/21 クラウド k365-cloud-40（K587 合戦の終わり方の関所）：オンラインの模擬合戦は稽古場の形を借りる（def.dojo）ので、
    //   終わると稽古場の結果（討ち取り・第何陣・稽古場の最高記録の書き換え）と「もう一度＝稽古場」へ流れていた。勝ち負けの札を出してオンラインのホームへ戻す
    // K1351：出陣の稽古は結果の札を出さず、そのまま本来の出陣へ
    if (b.def.k1351) { const go = b.def.k1351go; this.stopBattle(); go?.(); return; }
    if (b.def.onlineMatch) {
      const M = b.flags?.match || {}, r = M.result || { winner: b.tracker?.main === true ? 0 : 1, why: null };
      const home = typeof M.o?.back === 'function' ? M.o.back : () => this.title();
      try { M.cmd?.dispose?.(); } catch (e) { /* 札は出す */ }
      try { const sv = readProgress(S.slot).game; if (sv) this.G = JSON.parse(JSON.stringify(sv)); } catch (e) { /* 写しのまま */ }   // 長 11/21：合戦の間の写し（名を大名に・位4）をホームに残さない（ホームの本人が『武将 武田信玄』になっていた）   // 命令の輪の釦も片付ける（終わり方によって二戦目に残り DOM が戦ごとに増えた・cloud-26 online_flow twice）
      this.stopBattle();
      import('./online/match_link.js').then(async (L) => { try { await L.matchSettle(M); } catch (e) { console.warn('試合の褒美を付けられなかった', e); } L.showMatchEnd(r, () => home(), !!M.o?.practice, !!(M.o?.npc || M.o?.foeNominal) && typeof M.o?.back === 'function'); }).catch(() => home());   // 褒美は一試合に一度（match_reward.js）。K618：諸大名・［敵を決める］は［対戦へ戻る］
      return;
    }
    // 勝った戦は途中の保存は要らない。負けた戦は残し、結果の「もう一度」で、倒れた段の始まりから続ける
    //   （K100 11/9 稲葉山のお客さん「少し前からやり直しても最初から」：結果へ進むと保存を消し、もう一度が戦の最初からになっていた）
    if (b.tracker?.main === true && !b.result?.down || /[?&]bot\b/.test(location.search)) clearCheckpoint(b);   // bot は従来どおり毎回最初から
    else seisekiDrop(b, readCheckpoint, adoptCheckpoint);   // 12/25：ここで精算する戦の数は、残した記録から外す（cp_seiseki.js）
    // 終幕（静かな城下・b_k17_shuumaku.js）は戦の結果の札を出さない。暗転と「戦国立身」の後、そのまま戻る（bot は結果を読むので通す）
    if (b.def.lifeEnd && !/[?&]bot/.test(location.search)) { this.stopBattle(); return this.leaveBattle(); }
    // 勝った戦は結果の前に、真上から見た点の地図で戦の流れを十秒ほど振り返る（replay_map.js。kaito 11/3）。触れば飛ばせる
    // 12/23 K564 伏見・岐阜の勝った直後の落ち（k1223_winmem.js）：記憶の細い端末は、戦を持ったまま地図と 3D の見返しを作らない。
    //   地図に要る物だけ小さく写して先へ進み、戦を片付けた後（下の showResult の前）で地図を見せる。?k1223win=0 で前
    const winSnap = !replayed ? winMapSnap(this, b) : null;
    if (!replayed && !winFirstOn() && this.replayFirst(b)) return;
    if (!b.def.mapCastle) rememberWounds(this.G, b.player.u, b.def);
    import('./k1842_kiku.js').then((k) => k.k1842Record(b.G, b.def, b.tracker, BATTLES[b.index]?.id)).catch(() => {});   // K1842 遊んだ戦と討った武将を能力カードの元に
    const zk = ZKm ? ZKm.zukanRecord(b, this.G) : null;   // 図鑑：会った武将と実績を記す（戦の始めに読み込んである）
    if (b.def.mapCastle) { this.endMapBattle(b); return; }
    const G = this.G;
    const i = b.index;
    // 徳川編の勝ちを覚える（15戦すべてで秘密の戦が開く。試しの出陣でも数える）
    if (G.scenario === 'tokugawa' && b.tracker.main === true && !b.result?.down) markTokuWon(BATTLES[i]?.id);
    if (G.scenario === 'toyotomi' && b.tracker.main === true && !b.result?.down) markToyoWon(BATTLES[i]?.id);
    // 勝った戦は戦選びで「攻略済み」にし、次の戦を開く（試しの戦でも。kaito 11/2 P）
    if (b.tracker.main === true && !b.result?.down && !b.def.dojo && !G.lord) markCleared(BATTLES[i]?.id);
    if (b.def.dojo) {
      const k = b.flags.kills || 0, w = b.flags.wave || 0, t = b.t;
      this.stopBattle(); b = null;
      const st = this.dojoStep;
      // ホームの「稽古場」から来た人（本編の保存がある）は、稽古の後もホームへ戻す。題へ飛ばすと迷う（11/17 初めての15分）
      const home = st == null && !!readProgress(S.slot).game;
      dojoResult(k, w, t, () => this.startDojo(st), home ? () => this.backToHub() : () => this.title(), st, st != null ? () => this.ladder() : null, home ? 'ホームへ戻る' : 'タイトルへ');
      return;
    }
    const lh = b.player.lastHit;
    const cause = b.player.downCause(15);
    const ahead = lh && b.t - lh.t < 15 && lh.allyLeadDistance >= 6
      ? `馬で味方の列より約${Math.round(lh.allyLeadDistance)}歩先へ出ていた。列へ戻り、肩を並べて進もう。` : '';
    const downInfo = b.result?.down ? {
      wound: b.result.dead ? '討たれた。命を落とした' : '討たれた。深手で戦を続けられない',
      attack: lh && b.t - lh.t < 15 ? `${lh.name || { ashigaru: '敵の足軽', samurai: '敵の侍', busho: '敵の武将', bow: '敵の弓兵', gun: '敵の鉄砲兵', cavalry: '敵の騎馬兵' }[lh.type] || '敵'}に${lh.ranged ? lh.kind === 'arrow' ? '矢を射込まれた' : lh.kind === 'gun' ? '鉄砲で撃たれた' : '矢玉を受けた' : lh.mounted ? '馬上から突かれた' : lh.back ? '背後から突かれた' : lh.side ? '横から突かれた' : '正面から打ち負けた'}` : '最後の攻撃は分からない',
      detail: cause + ahead,
      tip: lh?.kind === 'fire' ? '燃える場所から離れよう' : lh?.ranged ? '矢玉は物陰でよける' : lh?.mounted ? '騎馬は味方の槍の列で受ける' : '囲まれる前に味方の列へ戻る',
    } : null;
    // 戦場を片付ける前に一度だけ描き、同じ呼び出しの中で札へ写す。
    // 12/1 K564（stall_kick 係 Mac）：札を出すのは討死の時だけ（勝ちは下の void sharecard で出さない・kaito 11/2 P）。
    //   勝った時も一枚描き直して画面の絵を読み戻し PNG にしていて、実機（clear32 11/30）の山崎・小牧長久手二は勝ちの曲の0.1秒後に落ちた。
    //   一番記憶の高い戦の終わりに使わない札の分を足さない
    let sharecard = null;
    if (!isNorender() && b.result?.dead === true) {
      try { draw(b.scene); sharecard = makeSharecard(b, G, BATTLES[i], canvas); }
      catch (e) { /* 札の失敗で戦の評価を止めない */ }
    }
    // 難易度「難」の討死
    if (b.result && b.result.dead) {
      if (!G.practice) {
        G.history ||= [];
        G.history[i] = { battle: BATTLES[i].name };
        recordBattle(G, b, { mainDone: false, lines: b.tracker.lines() });
      }
      const last = { hit: b.player.lastHit ? { ...b.player.lastHit } : null, objectives: b.objectives.map((x) => ({ text: x.text, state: x.state })), time: b.t, stats: { ...b.stats } };
      this.stopBattle(); b = null;
      if (!G.practice) clearSave();
      playMusic('defeat');
      deathScreen(G, BATTLES[i].name, () => this.leaveBattle(), downInfo, last);
      if (sharecard) mountSharecard(sharecard, $('b-dead').parentElement);
      return;
    }
    const gBefore = JSON.parse(JSON.stringify(G));
    const prevTotal = i > 0 && G.history[i - 1] ? G.history[i - 1].total : undefined;
    // 供（ともの者）：討たれた者は名簿から外し、生き残りは戦歴+1（給金は settle が褒美から払う）
    const tomoFallen = [];
    // 退き口から逃げ切って描画を外れた者は、討死の名簿へ入れない。
    const survived = (u) => u.alive || (b.withdrawal && u.gone && u.fleeing && u.hp > 0);
    for (const u of b.tomoUnits || []) {
      if (!u.tomo) continue;
      u.tomo.kills = (u.tomo.kills || 0) + (u.kills || 0);
      if (survived(u)) { u.tomo.battles = (u.tomo.battles || 0) + 1; u.tomo.wound = u.alive && u.maxHp > 0 && u.hp < u.maxHp * 0.4 ? 1 : 0; tomoPromote(u.tomo); }
      else { u.tomo.alive = false; tomoFallen.push(u.tomo.name); }
    }
    // 討たれた供の名は、あとで雇う者に使わない
    if (tomoFallen.length) G.tomoDead = [...new Set([...(G.tomoDead || []), ...tomoFallen])];
    if (G.tomo) G.tomo = G.tomo.filter((t) => t.alive);
    const r = settle(G, b.tracker, i);
    z1Settle(b, G, r);   // K2011（?zeni1=1 の時だけ働く）：やり直しの付けを、この戦の褒美から引く
    if (!G.practice) import('./online/en_ikusa.js').then((m) => m.noteIkusa(BATTLES[i].name, SCENARIOS[G.scenario || 'okehazama']?.faction || '')).catch(() => {});   // K1534 登用の縁
    // 日々のお題と Game Center の点（失敗しても戦の評価は止めない）
    try {
      const wt = (G.equip && G.equip.weapon) || '';
      const ck = { kills: b.stats.kills || 0, time: b.t, id: BATTLES[i].id, win: !!r.mainDone, weapon: /gun|teppo/.test(wt) ? 'gun' : 'spear', by: b.stats.by || {}, grade: r.grade || '' };
      if (!G.practice) import('./daily.js').then((m) => m.dailyNote(ck, G)).catch(() => {});
      import('./native_bridge.js').then((m) => { m.gcScore(G.merit || 0); if (!G.practice) m.gcBattle(ck.id, ck.kills, ck.time, ck.win && !r.downInfo); m.icloudPush(); }).catch(() => {});
    } catch (e) { /* 失敗しても進める */ }
    const hit = b.player.lastHit;
    if (b.result?.down && hit) {
      const who = hit.name || { ashigaru:'敵の足軽', samurai:'敵の侍', busho:'敵の武将', bow:'敵の弓兵', gun:'敵の鉄砲足軽', cavalry:'敵の騎馬' }[hit.type] || '敵';
      const how = hit.ranged ? hit.kind === 'arrow' ? '矢を受けた' : hit.kind === 'gun' ? '鉄砲の弾を受けた' : '矢玉を受けた' : hit.mounted ? '馬上から突かれた' : hit.back ? '背後から突かれた' : hit.side ? '横から突かれた' : '正面から打ち負けた';
      const guard = hit.ranged ? '矢玉は物陰でよける。' : '囲まれる前に下がり、味方と肩を並べる。';
      const stance = hit.exhausted ? '息が切れていた。' : '';
      r.damageNote = `${who}に${how}。${cause}${ahead}${stance}${guard}`;
    }
    r.downInfo = downInfo;
    r.outcomeReason = b.result?.outcomeReason;
    r.failureReason = b.result?.failureReason || (!r.mainDone ? b.downReason || b.loseReason() : '');
    if (b.result && b.result.taisho === 'a') r.taishoLost = true;
    realmAfter(G, r, b, i);
    // 評価の巻物に、この戦だけの知行の増減と家臣の働きを渡す。
    if (G.dom) r.landChange = { before: gBefore.dom?.koku || 0, after: G.dom.koku || 0 };
    r.keraiLines = ((b.realm && b.realm.keraiUnits) || []).map(({ k, u }) => ({ name: k.name, kills: u.kills || 0, alive: !!u.alive, growth: u.alive ? k.lastGrowth || '' : '' }));
    r.tomoFallen = tomoFallen;
    r.takenSec = Math.round(b.t || 0);
    // 給金が払えなければ、最後に雇った供から暇を出す
    if (r.unpaid && G.tomo && G.tomo.length) { const t = G.tomo.pop(); r.tomoLeft = t.name; }
    r.prevTotal = prevTotal;
    r.stats = { ...b.stats, time: b.t, squad: b.squad.length, squadAlive: b.squad.filter(survived).length };
    // 結果の札の星（目標の三つ）に使う
    r.objs = (b.objectives || []).filter((o) => o && o.text).map((o) => ({ text: o.text, kind: o.kind, done: o.state === 'done' }));
    r.goals5 = goalsResult(b);   // 目標5つと星の数（goals5.js・kaito 11/2 Q）
    r.doneLog = b._k1756done;   // k1756c4.js ②
    { const F = b._fall?.F, w = F?.word || b.def.winWord || b.def.victoryTitle; r.midashi = w ? [w, F?.sub || b.def.victoryCaption || BATTLES[i].victoryCaption || OWARI[b.def.key]?.[1] || ''] : null; }   // k1756c4.js ③（?k1756c4=1 の時だけ読む）
    r.history = afterHistory(BATTLES[i].id, r.mainDone, b.def.history);
    // 長島・三木・鳥取：戦の中の包囲の値（kakoi.js）を、城下・地図で見える形で持ち越す（state.js には触れない自由な欄）
    // 11/18 K364：写すのは包囲の値（数・字）だけ。天王寺は同じ名の欄に鉄砲の煙の形と関数を置くので、丸ごと写すと記録に形が入り、終わった戦がまるごと記憶に残った
    const K0 = b.flags && b.flags.kakoi;
    if (K0 && typeof K0.morale === 'number') { G.kakoi = G.kakoi || {}; G.kakoi[BATTLES[i].id] = Object.fromEntries(Object.entries(K0).filter(([, v]) => v == null || ['number', 'string', 'boolean'].includes(typeof v))); r.kakoiId = BATTLES[i].id; }
    // 名簿を更新（生き残りは戦歴+1、討たれた者は名簿から外す）
    const fallen = [];
    let top = null;
    lethalStoryAfter(G, b, survived);   // 生存／軽傷／重傷／討死（lethal_story.js）
    for (const u of b.squad) {
      if (!u.roster) continue;
      u.roster.kills += u.kills || 0;
      if (survived(u)) u.roster.battles++;
      else { u.roster.alive = false; fallen.push(u.roster.name); if (u.roster.special === 'yashichi') { G.rel.yashichi.like = Math.max(0, G.rel.yashichi.like - 20); } }
      if (!top || (u.kills || 0) > (top.kills || 0)) top = u;
    }
    G.fallen = (G.fallen || []).concat(fallen);
    // 組の者一人ひとりの働き（評価に一行ずつ出す。812・813）
    r.squadLines = b.squad.filter((u) => u.roster).map((u) => ({ name: u.roster.name, kills: u.kills || 0, alive: !!survived(u), fate: u.roster.fate }));
    if (b.squad.length) r.squadReport = `${fallen.length ? `討たれた者：${fallen.join('、')}。` : '一人も欠けることなく戦い抜いた。'}${top && top.kills ? `一番の働きは${top.name}（${top.kills}人を討つ）。` : ''}`;
    if ((b.tomoUnits || []).length) r.tomoReport = `${r.tomoFallen.length ? `討たれた供：${r.tomoFallen.join('、')}。` : '供は皆、無事に付き従った。'}${r.tomoLeft ? `給金が払えず、${r.tomoLeft}に暇を出した。` : ''}`;
    // 称号（戦の終わりに判定するもの）
    const before = new Set(G.titles);
    G.life.parries += b.stats.parries; G.life.thirds += b.stats.thirds; G.life.kills += b.stats.kills; G.life.violations += b.tracker.violations.length;
    const grant = (id) => { if (!G.titles.includes(id)) G.titles.push(id); };
    if (b.squad.length && !fallen.length && r.mainDone) grant('allAlive');
    if (G.life.thirds >= 20) grant('combo');
    if ((G.roster || []).some((x) => x.alive && x.battles >= 3)) grant('veteran');
    if (i === BATTLES.length - 1 && G.life.violations === 0) grant('noViolation');
    if (G.rank >= 4) grant('taisho');
    void before;
    r.newTitles = G.titles.filter((id) => !b.titlesAtStart.includes(id));
    r.newMet = (zk && zk.met) || [];
    // 792：城下で稽古して伸ばした力が、この戦で効いた事を一行で
    if (G.trainedFor && G.trainedFor.battle === i) {
      const T = G.trainedFor, parts = [];
      if (T.spear) parts.push(`槍術 +${T.spear}（突きが重く、自ら${b.stats.kills || 0}人を討った）`);
      if (T.vit) parts.push(`体力 +${T.vit}（走っても息が上がりにくかった）`);
      if (T.lead) parts.push(`統率 +${T.lead}（組の槍が強く、士気が保った）`);
      if (T.drill) parts.push('組の稽古（組の者が押し負けにくかった）');
      if (parts.length) r.drillNote = `城下の稽古が効いた：${parts.join('・')}`;
    }
    delete G.trainedFor;   // 新たに会った武将（評価に顔の名を並べる。838）
    // 次の戦への心得（数から一つだけ選ぶ）
    const lines = r.lines;
    const has = (lb) => lines.some((l) => l.label === lb);
    if (b.squad.length && b.squad.filter((x) => x.alive).length / b.squad.length < 0.5) r.advice = '組の者と離れずに戦うと、生き残りの戦功が大きい。';
    else if (has('命令違反')) r.advice = '上官の下知に背くと、戦功も評価も下がる。合図を待つのも手柄のうち。';
    else if (b.squad.length && !has('側面攻撃成功')) r.advice = '敵の向きを見て、横や後ろから組ごと突くと「側面攻撃」の大きな戦功になる。';
    else if (b.stats.kills >= 20) r.advice = '敵足軽を討つ戦功には上限がある。任務や救援、指揮で手柄を稼ごう。';
    else r.advice = '見事な働き。この調子で組を育てよう。';
    // 上官のひとこと
    // 上官のひとこと：筋書きごとの顔ぶれ
    const BOSS_BY = { nagashino: ['奥平信昌', '奥平信昌', '酒井忠次', '大久保忠世', '大久保忠世'], nobunaga_hoi: ['木下藤吉郎', '森可成', '明智光秀'], sekigahara: ['藤堂高虎'], osaka: ['山崎長徳', '水野勝成'], okehazama: ['組頭 源八', '足軽大将 大沢勘兵衛', '木下藤吉郎'] };
    const boss = (BATTLES[i] && BATTLES[i].boss) || (BOSS_BY[scenarioKey()] || [])[idxIn(i)] || '上官';
    r.bossLine = G.lord ? ['家臣一同', !r.mainDone ? '……殿、ここは一度退いて立て直しましょうぞ' : r.total >= 130 ? '殿、お見事にございます。天下に名が響きましょう' : '殿、勝ち戦にございます'] : [boss, !r.mainDone ? '……次は、しかと務めを果たせ' : r.total >= 150 ? 'ようやった。これほどの働き、殿にも申し上げておく' : r.total >= 110 ? '見事じゃ。この調子で励め' : 'まずまずじゃな。まだ伸びる'];
    // 負けが続いたら「易しくして再挑戦」を示す
    this.fails = this.fails || {};
    if (!r.mainDone) this.fails[i] = (this.fails[i] || 0) + 1;
    // 日誌
    G.journal = G.journal || [];
    r.kansho = r.mainDone && !G.practice && !G.lord && ronkoDeeds(r).notable;
    // 行の頭に評定、後ろに討った数・討たれた者・銭の出入り（褒美と給金、城下での買い物）
    const spent = (G.spend || []).reduce((a, x) => a + x.kan, 0);
    const payIn = (r.pay || []).filter((l) => l.kan > 0).reduce((a, l) => a + l.kan, 0), payOut = (r.pay || []).filter((l) => l.kan < 0).reduce((a, l) => a + l.kan, 0);
    const dead = [...fallen, ...tomoFallen.map((n) => `供の${n}`)];
    G.journal.push({ m: b.def.sides ? b.def.sides.b.mon : undefined, t: `${BATTLES[i].year}　${BATTLES[i].name}`,
      s: `評定「${r.grade}」。戦功${r.total}・討ち取り${b.stats.kills || 0}人。${r.promoted ? `${RANKS[r.rankAfter].name}に取り立てられた。` : ''}${r.kansho ? `感状を賜った。${ronkoDeeds(r).deeds.join('')}` : ''}${dead.length ? `討死：${dead.join('、')}。` : ''}`,
      dead, ledger: { pay: payIn, wage: payOut, spent: -spent, items: (G.spend || []).map((x) => x.n) } });
    G.spend = [];
    G.best = G.best || [];
    r.best = G.best[i] || 0;
    G.best[i] = Math.max(G.best[i] || 0, r.total);
    recordBattle(G, b, r);
    b.player.rememberHorseCondition();
    this.lastResult = r;
    if (F84CTX) this._f84res = Date.now();   // 12/25 F84 ?f84ctx=1：結果の札の間に描く力を失った時の戻り先（f44ctxReload）
    r.spoilHorse = spoilHorseInfo(G, b.player);
    // 12/31 K1231LV（1.16 の実機の通し：金ヶ崎・岩村・長島の落ちは、勝った直後に重い頁の上で戦を片付けた 0.04〜0.97 秒後。段の境の読み直しの K1225SR と同じ根）：
    //   iOS のアプリは、戦の片付けを JS でせず WKWebView ごと作り直し、結果の札（と振り返りの地図）は読み直した頁で出す。次の画面の前の読み直し（memReloadGate）は
    //   新しい頁なので起きず、読み直しの数は前と同じ。?k1231lv=0 で前
    //   地図の写しが大きくて印に入らない時は、地図を抜いて作り直す（それも入らなければ前の道）
    if (this.k1231Leave('resultResume', [i, r, gBefore, this.snapshot, winSnapPack(winSnap)]) || winSnap && this.k1231Leave('resultResume', [i, r, gBefore, this.snapshot, null])) return;
    this.stopBattle();
    this.endBattleTail(G, r, gBefore, i, sharecard, winSnap);
  },

  // K1231LV：iOS のアプリで重い戦を出る時、JS の片付けをせず頁ごと作り直して fn(...args) へ続ける（作れない・印が要らない時は false）
  k1231Leave(fn, args = []) {
    if (!K1231LV || !window.__iosRecreate || !this.battle || isNorender() || /[?&]bot/.test(location.search) || window.__noMemReload || window.__memReloading) return false;
    reloadWhy = 'leave'; window.__rrWhy ||= 'leave';
    return resumeReload(this, fn, args, true, null, true);
  },
  // 読み直した頁で、勝ち負けの結果の札から続ける（endBattle の後半）
  resultResume(i, r, gBefore, snapshot, ws) {
    if (snapshot) this.snapshot = snapshot;
    this.lastResult = r;
    this._k0101fresh = true;   // 1/1：作り直した頁なので、片付けの後の一息は要らない
    this.endBattleTail(this.G, r, gBefore, i, null, winSnapRevive(ws));
  },
  // 自動の遊び（autoplay.js）が戦を出た後の続き：題へ
  apLeft() { this.title(); },

  endBattleTail(G, r, gBefore, i, sharecard, winSnap) {
    let b = null;
    G.battle = i + 1;
    G.actions = 2;
    G.talked = {};
    // 戦と戦の間（11/8）：討死した配下の代わりの新兵を、結果の札で見せるため先に補充する（城下でも同じ補充なので重ならない）
    if (!G.practice && (r.squadLines || []).some((x) => !x.alive)) {
      try { this.refillSquad(); r.recruits = [...String(G.recruitsNote || '').matchAll(/(?:：|、)([^（、：]+)（/g)].map((m) => m[1]); } catch (e) { /* 補充は城下でもう一度される */ }
    }
    const retry = { label: 'もう一度', confirm: true, fn: () => { this.G = JSON.parse(this.snapshot); this.story(i); } };
    // 12/04 kaito 窓口④（全戦）：負けた時も結果の画面に「もう一度挑む」＝その戦の始めからやり直す（続きからではない）。
    //   K648 で無くしたのは無料の『続きから』（直前から再開・段の始めから）で、始めからの挑み直しは戻す。負けた戦の途中の記録は消してから始める
    //   （消さないと出陣の前に「途中から続ける」の札が出て、続きから遊べてしまう）
    const again = { label: 'もう一度挑む', confirm: true, fn: () => { clearCheckpoint(null); this.G = JSON.parse(this.snapshot); this.story(i); } };
    const actions = [];
    // 分捕った馬は、評価の中の一行で持ち帰り（置いていくも選べる。801）
    // 評価の釦が同じ関数の環境を持っても、前の戦の中身を残さない。
    b = null;
    const show = () => {
      evalScreen(G, r, actions);
      // 戦果の札（残す・送る）は出さない（kaito 11/2 P：結果のボタンは三つ。感想を送るだけ端に小さく）
      void sharecard;
      // 勝利の画面：save を呼ぶだけで自動保存し、印と短い字を出す
      if (r.mainDone && !r.downInfo && !G.practice) {
        save(G);
        // 信貴山城の締めは勝利の余韻を保つ。保存処理は従来どおり行う。
        if (BATTLES[i].id !== 'shigisan') mountSaved($('ev-actions').parentElement, progressStored(G));
      }
      if (!G.practice) mountFeedback($('ev-actions').parentElement, BATTLES[i].name, !!r.mainDone);
    };
    // 結果の画面のボタンは三つだけ：次の戦へ・もう一度・ホームへ（kaito 11/2 P）
    const won = r.mainDone && !r.downInfo;
    if (G.practice) {
      const backTo = this.trialReturn;
      // 最終章（docs/finale_spec_1109.md）：天王寺・岡山の後は史実の終わりへ、淀の野の後は数年後の城下へ（次の戦の代わり）
      const fin = won && { k15_tennoji_okayama: ['史実の終わりへ', () => import('./finale.js').then((m) => m.historyEndScreen({ ...G, mainSave: readProgress(S.slot).game }, { onIF: () => this.startAsSamurai('tokugawa', 'k16_secret'), onHome: () => this.leaveBattle() }))], k16_secret: ['数年後へ', () => this.startAsSamurai('tokugawa', 'k17_shuumaku')] }[BATTLES[i].id];
      if (fin) actions.push({ label: fin[0], primary: true, fn: fin[1] });
      // 12/04 K728（F05・織田編の外）：編の最後の戦（武田の天目山・上杉の長谷堂・徳川の番外）で次の編も無い時は「次の戦へ」を出さない。
      //   前は釦が出て、押すと戦の一覧へ戻るだけだった（次の戦へ進まないように見える）。「戦の一覧へ戻る」の釦は今まで通りある
      else if (won && (backTo === 'hub' || backTo === 'samurai') && !(backTo === 'samurai' && !BATTLES[i + 1] && !NEXT_CHAPTER[scenarioKey()])) actions.push({ label: backTo === 'samurai' && !BATTLES[i + 1] && NEXT_CHAPTER[scenarioKey()] ? NEXT_CHAPTER[scenarioKey()].label + (F64SAKAI ? `（${NEXT_CHAPTER[scenarioKey()].line[0].name}）` : '') : '次の戦へ', primary: true, fn: () => this.nextFromResult(i) });
      actions.push(won ? retry : again);   // K648：負けた後は続きからでなく、始めからの『もう一度挑む』（12/04 kaito ④）
      if (K1559 && actions.length) actions.push({ label: 'ホームへ戻る', home: true, k1559: true, fn: () => (backTo || this.homeSaved() ? this.backToHub() : this.title()) });
      else if (!K1339 || !actions.length) actions.push({ label: '戦の一覧へ戻る', home: true, primary: !won, fn: () => (backTo || this.homeSaved() ? this.backToHub() : this.title()) });   // K476・K1339：次の戦が無い時だけ：試しの戦の後も、本編の保存があれば題でなくホーム
    // 11/21 cloud-41（章の通し）：豊臣・徳川・武田・上杉編の最初の戦の「しくじり」を G.rank === 0 で見ていたため、手柄の点（merit.js）で
    //   勝っても位が雑兵のまま（武田編・上杉編）だと、勝ったのに城下へ進む釦が出ず「もう一度・戦の一覧へ戻る」だけで止まった。任務を果たしたかで見る
    } else if (i === 0 && !r.mainDone) {
      // 最初の戦をしくじった時は、もう一度（織田家編は、しくじっても戦功なしで城下へ進める）
      // K648（kaito 11/25）：負けた後の無料の『もう一度』は出さない。城下へが主
      // 11/21 cloud-06（08 の章の通し：豊臣編の山崎に負けた後に止まった）：本編（practice でない）ではこの釦は城下へ進む（base）のに字が『戦の一覧へ戻る』で、
      //   遊ぶ人も bot も城下への道と読めず『もう一度』だけを押し続けた。本編の時は字を『城下へ』にする（中身は同じ）
      actions.push(again);   // 12/04 kaito ④：最初の戦に負けた時も、始めからの挑み直し
      actions.push({ label: K1559 ? 'ホームへ戻る' : (scenarioKey() === 'oda' || !G.practice) ? (K1211_28 ? 'ホームに戻る' : '城下へ') : '戦の一覧へ戻る', home: true, primary: true, k1559: K1559, fn: () => { save(G); if (scenarioKey() === 'oda' || !G.practice) { if (!K1559 && this.placeOn?.()) this.placeAfter(BATTLES[i].id, false, true); else this.base(); } else if (this.homeSaved()) this.backToHub(); else this.title(); } });   // K476：豊臣・徳川編の最初の戦の後も題でなくホームへ
    } else if (i === BATTLES.length - 1) {
      save(G);
      actions.push({ label: '後日譚へ', primary: true, fn: () => epilogueScreen(G, () => finalScreen(G, () => this.title(), () => this.japanMap('final'), this.toyoNext())) });
      actions.push(won ? retry : again);
      if (!K1339 || K1559) actions.push({ label: K1559 ? 'ホームへ戻る' : '戦の一覧へ戻る', home: true, k1559: K1559, fn: () => this.base() });
    } else {
      save(G);
      // 墨の帯で「清洲へ戻る」と一枚挟んでから城下へ（827）
      const toTown = () => inkBand(`${(BATTLES[G.battle] && BATTLES[G.battle].town) || '城下'}へ戻る`, BATTLES[i].name, () => this.base());
      const sign = (f, to) => () => (G.rank >= 1 && !G.aijirushi && !K1220KUMI ? aijirushiScreen(G, () => { save(G); f(); }, to) : f());
      // 12/11 kaito_play_1211 の28・29：戦の後は「ホームに戻る」が主。勝手に次の戦へ出ない（次の戦はホームの出陣から本人が選ぶ）
      if (K1339) {
        // K1339：［次の戦へ］が一番大きく、もう一つは［もう一度］。負けて次へ進めない時だけ［ホームに戻る］を残す（出口を無くさない）
        if (won) actions.push({ label: '次の戦へ', primary: true, fn: sign(() => this.nextFromResult(i), '次の戦の支度') });
        else if (PASS_ON && !G.lord && BATTLES[i + 1]) actions.push({ label: K1756C4 ? tr(K1756W.skip) : '次の戦へ', fn: sign(() => { markPassed(BATTLES[i].id); this.nextFromResult(i); }, '次の戦の支度') });
        actions.push(won ? retry : { ...again, primary: true });
        if (K1559 || (!won && !(PASS_ON && !G.lord && BATTLES[i + 1]))) actions.push({ label: K1559 ? 'ホームへ戻る' : 'ホームに戻る', home: true, k1559: K1559, fn: sign(() => (!K1559 && this.placeOn?.() ? this.placeAfter(BATTLES[i].id, false, true) : this.base())) });   // K1559：字の通りホームへ（地図・次の戦の札を挟まない）
      }
      else if (won && !K1211_28) actions.push({ label: '次の戦へ', primary: true, fn: sign(() => this.nextFromResult(i), '次の戦の支度') });
      // 12/10 試し遊びの人（稲葉山で詰まった）：勝てなくても次の戦へ進める（勝ちの印は付けず、次の戦の解禁にだけ数える・?k1210pass=0 で前）
      else if (!won && PASS_ON && !G.lord && BATTLES[i + 1] && !K1211_28) actions.push({ label: '次の戦へ進む', fn: sign(() => { markPassed(BATTLES[i].id); this.nextFromResult(i); }, '次の戦の支度') });
      if (K1211_28 && !K1339) actions.push({ label: 'ホームに戻る', home: true, primary: true, fn: sign(() => { if (!won && PASS_ON && !G.lord && BATTLES[i + 1]) markPassed(BATTLES[i].id); this.base(); }) });
      if (!K1339) actions.push(won ? retry : again);   // K648・12/04 kaito ④
      if (!K1211_28 && !K1339) actions.push({ label: '城下へ', home: true, primary: !won, fn: sign(toTown) });
      // 戦と戦の間の選び（11/8）：次の戦へが一番目立つ。装備と配下は城下の札をそのまま開く
      if (!G.lord && !K1339 && !K1220UI) {   // 12/20 kaito（UI-B）：城下の施設（装備変更・配下確認の札）へは入れない
        const tab = (t) => sign(() => baseScreen(G, G.battle, r, this, { tab: t, onLeave: () => this.base(), backLabel: '戻る' }));
        actions.push({ label: '装備変更', fn: tab('shop') });
        if (RANKS[G.rank].squad > 0) actions.push({ label: '配下確認', fn: tab('squad') });
      }
    }
    // 11/24 L1 頼む文4（本能寺→山崎を一続きに）：試しで本能寺に勝った時は、結果の札・章の札を挟まず、終幕の暗転のまま山崎の序（備中の夜）へ入る。
    //   織田編を終えていなくても『その日』を通しで遊べる。本編（後日譚へ進む）は元のまま
    if (!F64SAKAI && won && G.practice && !G.lord && BATTLES[i].id === 'honnoji') {
      const go = () => { initAudio(); this.startAsSamurai('toyotomi', 't01_yamazaki', true); };
      return isBattleLocked('toyotomi', 't01_yamazaki') ? showPaywall(go, () => this.backToHub(), 'toyotomi') : go();
    }
    // 戦ごとの順位表（Game Center・アプリだけ）を結果の画面から開く
    if (false && !G.practice && window.webkit?.messageHandlers?.gamecenter) {   // 結果のボタンは三つだけ（kaito 11/2 P）
      const gcId = BATTLES[i].id;
      actions.push({ label: '順位を見る', fn: () => import('./native_bridge.js').then((m) => m.gcShow(m.gcKillsBoard(gcId))).catch(() => {}) });
    }
    // 勝った後の広告（アプリだけ・一戦に一回）：結果の画面を閉じる主の釦で頼む。負け・練習・やり直しでは出さない（ads.js）
    if (r.mainDone && !r.downInfo && !G.practice) {
      const adId = BATTLES[i].id;
      for (const a of actions) if (a.primary && a !== retry) { const f = a.fn; a.fn = () => { showAfterWin(adId); f(); }; }
    }
    // 勝った時は、城下へ戻った後に App Store のレビューの窓を出す候補にする（review_ask.js）
    import('./review_ask.js').then((m) => (r.mainDone && !r.downInfo ? m.noteWin(G, { id: BATTLES[i].id, promoted: !!r.promoted }) : m.noteLoss())).catch(() => {});
    // 戦の後の曲：昇進なら華やかに、勝てば凱歌、しくじれば尺八の一節
    const afterMusic = () => playMusic(r.promoted ? 'promote' : r.mainDone ? 'victory' : 'defeat', { delay: 1 });   // 1/1：記憶の細い端末は片付けの一息の後（afterTeardown）
    // 戦の後の会話の場面：手柄と出世を言われる（織田家編・負けた戦は飛ばす。本能寺は勝てば使者の家の会話を戦の中で済ませたので、負けた時だけ）。取り立てられたら新しい位と姿も
    const talkAfter = (f) => (scenarioKey() === 'oda' && !G.practice && !G.lord && (BATTLES[i].id === 'honnoji' ? !r.mainDone : r.mainDone)
      ? playTalk(BATTLES[i].id, 'a', f, r.promoted ? { G, rank: r.rankNameAfter || RANKS[r.rankAfter]?.name, from: r.rankNameBefore || RANKS[r.rankBefore]?.name } : {}) : f());
    // 主君の前で手柄を読み上げてから、昇進と評定へ進む。
    const showResult = () => talkAfter(() => kubijikken({ ...r, shotId: BATTLES[i].id }, () => {
      // 段2の一歩目：昇進の後に「手柄の評定」で褒美を一つ選ぶ（hyojo.js）
      const reward = () => (r.mainDone && hyojoOn(G) && BATTLES[i].id !== 'honnoji' && i < BATTLES.length - 1 ? hyojoScreen(G, r, show, save) : show());
      const afterAward = () => {
        if (r.promoted && !G.lord && !K1339) promoScreen(gBefore, G, r, reward);   // K1339：出世は結果の一枚の褒美の列に出す
        else reward();
      };
      // 桶狭間に勝った時だけ、史実の札を一枚（義元の首・今川の退き・元康の自立。okehazama_after.js）
      if (BATTLES[i].id === 'okehazama' && r.mainDone && !G.practice && !G.lord && scenarioKey() === 'oda') {
        import('./okehazama_after.js').then((m) => m.okehazamaAfterScene(afterAward)).catch(afterAward);
        return;
      }
      // 12/30 K1990（?k1230uri=1・既定切）：墨俣に勝った時だけ、稲葉山の予告を一枚。買える場では、その場でまとめ買いの札（sunomata_after.js）
      if (K1230URI && BATTLES[i].id === 'sunomata' && r.mainDone && !G.practice && !G.lord && scenarioKey() === 'oda') {
        import('./sunomata_after.js').then((m) => m.sunomataAfterScene(afterAward)).catch(afterAward);
        return;
      }
      // 山崎（豊臣編）に勝った時だけ、史実の札を一枚（光秀の最期・清洲の評定。yamazaki_after.js）
      if (BATTLES[i].id === 't01_yamazaki' && r.mainDone && !G.practice && !G.lord) {
        import('./yamazaki_after.js').then((m) => m.yamazakiAfterScene(afterAward)).catch(afterAward);
        return;
      }
      // 主君の前の論功の札は出さない（kaito 11/1「戦の後のボタンが多すぎる。信長の許しなど何度も押させない」）。感状は記録に残す
      afterAward();
    }, { skip: G.practice || !!BATTLES[i].noKubi || K1339 }));   // K1339：首実検の読み上げの札も結果の一枚へまとめる   // noKubi：首実検を挟まない戦（淀の野。tokugawa_line.js）
    // 勝った後の版図の地図・稲生の後の史実の札は挟まない（kaito 11/1：戦の後に押させる数を減らす）。昇進の場面と結果の画面だけ
    const k0101fresh = this._k0101fresh; this._k0101fresh = false;
    (k0101fresh ? (f) => f() : afterTeardown)(() => {   // 1/1 1.16：片付けた同じコマで曲・地図・結果を一度に作らない（k1223_winmem.js の K0101・?k0101win=0 で前）
      afterMusic();
      if (winSnap) { winTrail('戦を片付けた'); playWinMap(winSnap, BATTLES[i]?.name || '', replayMap, showResult); }   // 12/23 K564：片付けた後に振り返りの地図（k1223_winmem.js）
      else showResult();
    });
  },

  base() {
    import('./review_ask.js').then((m) => m.maybeAskReview()).catch(() => {});
    // 開発用の試しを明示した時だけ補充する。通常の遊びでは昔の保存の印も効かせない。
    if (S.freeMoney === true && this.G) this.G.kan = Math.max(this.G.kan || 0, 99999);
    closeJapan();
    this.inTown = true;
    if (!isNorender()) { clearTimeout(this.horseTimer); this.horseTimer = setTimeout(() => { this.horseTimer = 0; if (this.inTown) loadHorse().catch(() => {}); }, 800); }
    // 城下の曲に、見出しの季節（春・夏・秋・冬）を渡す（640）
    const tw = scenarioKey() === 'oda' ? odaTown().TOWNS[this.G.battle] : null;
    townMusic(S.townMusic, tw && tw.season, true);
    healAfterBattle(this.G);   // 宿は無い。城下へ戻れば傷は癒える
    this.refillSquad();
    save(this.G);
    if (!progressStored(this.G) && !this.G.practice) notice('！ 城下の記録を保存できませんでした。題へ戻る前に、端末の保存の空きを確かめてください');
    // 稲葉山前の札は、歩く城下と札の城下のどちらでも一度だけ。
    // 稲葉山前の説明の札は出さない（kaito 11/1：先へ進むのに押させない）
    void phase2HintScreen;
    // 戦の後・続きからは本陣（絵の札の一画面）へ。bot・norender の道具は今までどおり城下の札
    if ((!isNorender() || walkTest()) && !/[?&]bot/.test(location.search) && !window.__cardTown) {
      this.stopBattle();
      // 11/18 K364（長・kaito K357「戦前の話を自動」）：次の戦の前に陣中（town_jinchu.js の JINCHU）がある時だけ、本陣の札でなく
      //   その陣中へ自動で入る（釦は足さない。陣中の「出陣の口」から次の戦へ）。陣中の無い戦は今までどおり本陣の札
      // 12/11 kaito_play_1211 の28「城下町は無くす→戦の後は『ホームに戻る』画面に」：戦の後・続きからは歩く城下・陣中へ入らず、ホーム（本陣の札）へ（?k1211_28=0 で前）
      if (!K1906 && !K1211_28 && S.townWalk !== 'cards' && !this.G?.practice) {
        const G0 = this.G;
        const hubGo = () => { if (!memReloadGate(this, this.goNext ? 'hubNext' : 'hub', [])) { if (this.goNext) this.hubNext(); else this.hub(); } };
        import('./town_jinchu.js').then((m) => { if (this.G !== G0) return; if (m.jinchuOf(G0) || kiyosuBefore(G0) || houseBefore(G0)) this.startTown(); else hubGo(); }).catch(hubGo);
        return;
      }
      // K214 kaito 11/9 夜「押した瞬間に遊べる・前もって支度」：iPhone・iPad の読み直し（前の戦の記憶を返す）を、出陣を押した時でなく、戦の後ホームへ戻る時に済ませる。
      //   ホームは軽い画面なので、読み直した後のホームで次の戦の定義と素材を先に読める（prefetchBattle）。出陣では読み直しも素材の読みも待たない
      if (memReloadGate(this, this.goNext ? 'hubNext' : 'hub', [])) return;
      return this.goNext ? this.hubNext() : this.hub();
    }
    // 城下を歩く（設定の既定）。すでに町にいれば、そのまま町へ戻る
    if (this.townWalkOn()) { if (this.battle && this.battle.def.town) { this.townResume(); return true; } return this.startTown(); }
    if (this.battle && this.battle.def.town) this.stopBattle();
    baseScreen(this.G, this.G.battle, this.lastResult, this);
  },

  // ---- 本陣：戦を選ぶ・武具屋・訓練所・出世の記録・設定と、脇道の町・天下の地図 ----
  // 12/20 kaito（UI-B）：友達（二人遊び）の入口を外す＝ホームの［友達］・戦の札の［友達を招待する］・待合（?k1220ui=0 で前）
  hubOpts() { const o = this.hubOpts0(); if (K1220UI) { o.lobby = false; if (o.on) delete o.on.tomo; } if (!/[?&](k1503|k1351)=0(&|$)/.test(location.search)) o.onTut = () => this.tutorialReplay(); return o; },
  // K1799（あいみ 12/29「手解きはタイトル画面で操作した直後に来るようにして」）：題の［始める］［続きから］を押した直後に手ほどきへ。済むか、とばしたらホームへ。
  //   根：手ほどきは startBattle（ホーム→戦の札→出陣の後）でしか呼ばれず、ホームを見た後に割り込んでいた。題の二つの釦が通るここ一か所で先に出す。
  //   出すのは前と同じ人だけ（まだ一戦も済ませず、手ほどきも済ませず・とばしてもいない人）。ここで済めば startBattle の方は出ない。?k1229t=0 で前
  tutFirst(next, iru = false) {
    const G = this.G;
    if (!G || G.practice || G.lord || G.japan || G.battle > 0 || G.history?.some(Boolean) || isNorender() || window.__autoplay || window.__coop
      || /[?&](bot|autoplay|norender|coop=|(k1229t|k1503|k1351)=0)/.test(location.search)) return next();
    let gone = false; const go = () => { if (gone) return; gone = true; this.G = G; next(); };
    return import('./k1351_tutorial.js').then((T) => {
      if (!T.K1351 || !iru && (T.tutDone() || keiken())) return go();
      T.kokoroe(() => btLoad().then((BT) => this.startDojo(null, { ...T.tutorialDef(BT.dojo, go), k1503home: true, k1229t: true })).catch(go), go, 'このまま進む');
    }).catch(go);
  },
  // K1503：ホームの［手ほどき］。本編の写しは触らず、終わったらホームへ戻る
  tutorialReplay() {
    initAudio();
    const keep = this.G, back = () => { this.G = keep; this.base(); };
    return import('./k1351_tutorial.js').then((T) => T.kokoroe(() => btLoad().then((BT) => this.startDojo(null, { ...T.tutorialDef(BT.dojo, back), k1503home: true })), () => {}, 'ホームへ戻る')).catch(() => notice('！ 手ほどきを読み込めませんでした。もう一度押してください'));
  },
  hubOpts0() {
    const G = this.G;
    const cards = (tab) => baseScreen(this.G, this.G.battle, this.lastResult, this, { tab, onLeave: () => this.base(), backLabel: 'ホームへ戻る' });
    return {
      lobby: LOBBY_ON,   // 12/18 K836：待合の時はホームに大きな［友達と出陣］（hub.js）
      mapOn: scenarioKey() === 'oda' && !G.lord && (G.rank >= 4 || G.battle >= BATTLES.length),
      realmOn: scenarioKey() === 'oda' && !G.lord && hubTabOpen(G, 'realm'),
      toiyaOn: hubTabOpen(G, 'toiya'),
      ranks: RANKS,
      noPreview: isNorender(),
      onTitle: () => this.title(),
      onBack: () => this.hub(),
      lore: loreOf,
      // 12/11 kaito_play_1211 の27「始めに『この戦はこういう筋』の紹介が欲しい」：戦の前の一枚に物語の札の一段目（年・場所・筋）を出す
      story: (id) => { const i = BATTLES.findIndex((b) => b.id === id); if (i < 0) return ''; try { const f = storyOf(i), st = typeof f === 'function' ? f(this.G) : f; return (st && Array.isArray(st.text) && st.text[0]) || ''; } catch (e) { return ''; } },
      onLaunch: (r) => this.launchPick(r),
      on: {
        realm: () => cards('realm'),
        toiya: () => cards('toiya'),
        shop: () => cards('shop'),
        train: () => (hubTabOpen(G, 'train') ? cards('train') : this.startDojo()),
        ladder: () => this.ladder('town'),
        // 城下町は問屋と武具屋を一つの画面に（kaito 11/3 AC）。天下の地図は内政にまとめ、ホームからは一旦外す
        town: () => cards('shop'),
        map: () => this.japanMap('town'),
        zukan: () => import('./zukan.js').then((m) => m.zukanOpen('busho')).catch(() => {}),
        // 「記録」は「設定」に名を変え、画面と音の設定もこの中から（kaito 11/3 AC）
        extra: () => import('./extras_screen.js').then((m) => m.extrasScreen(G, () => this.hub(), { settings: (back) => settingsScreen(onSettings, back) })),
        set: () => settingsScreen(onSettings, () => this.base()),
        // 11/19 クラウド kaito2（1.8 最優先④）：ホームの右上の今日のお題の絵から、お題の画面へ直に（戻るはホーム）
        daily: () => import('./extras_screen.js').then((m) => m.dailyScreen(G, () => this.hub())),
        // K595・K598（11/21 home_economy の修正版）：ホームの［武将登用］［オンライン対戦］［問屋］。オンラインは押した時に初めて読む
        toyo: () => import('./online/index.js').then((m) => m.openOnline(this, 'toyo', () => this.hub())).catch(() => this.hub()),
        // K603：ホームの［オンライン対戦］→［対戦］の入口（オンライン対戦・諸大名と戦う・模擬合戦）。入口が無い時は今まで通り相手探しへ
        match: () => import('./online/index.js').then((m) => (m.openTaisen ? m.openTaisen(this, () => this.hub()) : m.openOnline(this, 'match', () => this.hub()))).catch(() => this.hub()),
        gundan: () => import('./online/index.js').then((m) => (m.openGundan ? m.openGundan(this, () => this.hub()) : m.openOnline(this, 'match', () => this.hub()))).catch(() => this.hub()),   // 長 11/21（kaito）：ホームの［軍団］＝組み替え→布陣
        // 問屋の画面は k598-tonya の tonya.js（openTonya）。まだ無い時は今の問屋の札へ
        // K1526：右の列の［友達とプレイ］。次に遊ぶ戦の部屋をすぐ作り、招く札（番号・LINE・QR・番号で入る）を出す。K1220UI が消すのは tomo だけ
        coop: () => import('./net_lobby.js').then((m) => {
          const i = openIndex(G), b = BATTLES[i];
          const L = m.openLobby({ battle: { id: b?.id, name: b?.name, index: i }, code: '', G, indexOf: (id) => BATTLES.findIndex((x) => x.id === id), start: (j, coop) => { window.__coop = coop; this.startBattle(j); }, back: () => this.hub() }); m.showInvite?.(L);
        }).catch(() => this.hub()),
        // K735：ホームの［二人で出陣］。次に遊ぶ戦へ、名前で仲間を招く
        // K740：戦の札の［友達を招待する］からは、その戦（pb）へ招き、戻るはその札（pback）
        // 12/14 kaito「友達追加にしよう」：ホームからは友達の画面（足す・外す）、戦の札からは友達を選んで招く画面（net_friends.js）
        // K836（kaito 12/18 待合の手本）：?lobby の旗の時だけ、戦の札からは待合（部屋の番号・席・準備完了）、ホームからは番号で入る札（net_lobby.js）
        tomo: (pb, pback) => (LOBBY_ON ? import('./net_lobby.js').then((m) => {
          const lob = (code, b, i) => m.openLobby({ battle: { id: b?.id, name: b?.name, index: i }, code, G, indexOf: (id) => BATTLES.findIndex((x) => x.id === id), start: (j, coop) => { window.__coop = coop; this.startBattle(j); }, back: () => (pback ? pback() : this.hub()) });
          const pi = pb ? BATTLES.findIndex((x) => x.id === pb.id) : -1, i = pi >= 0 ? pi : openIndex(G), b = BATTLES[i];
          if (pb) { lob('', b, i); return; }
          // 12/18 kaito「友達を招待する UI が分かりづらい」：ホームの［友達と出陣］は、番号を入れる札を挟まず、すぐ部屋を作って招く札（LINE・QR・番号）を出す
          const L = lob('', b, i); m.showInvite?.(L);
        }) : import('./net_friends.js').then((m) => {
          if (!pb) { m.friendsScreen({ hooks: this.tomoHooks(), back: () => this.hub() }); return; }
          const pi = BATTLES.findIndex((x) => x.id === pb.id), i = pi >= 0 ? pi : openIndex(G), b = BATTLES[i];
          m.pickFriendsScreen({ battle: { id: b?.id, name: b?.name, index: i }, hooks: this.tomoHooks(), from: window.__inviteFrom, start: (j, coop) => { window.__coop = coop; this.startBattle(j); }, back: () => (pback ? pback() : this.hub()) });
        })).catch(() => this.hub()),
        tonya: () => import('./tonya.js').then((m) => m.openTonya(this, { onBack: () => this.hub() })).catch(() => cards('toiya')),
      },
    };
  },
  hub() { this.goNext = false; this.inTown = true; this.dailyHello(); if (S.townMusic) playMusic('honjin'); hubScreen(this.G, this, this.hubOpts()); this.tojoHome(); this.loginHome(); if (this.G) this.prefetchBattle(openIndex(this.G)); this.tomoListen(); try { if (+(localStorage.getItem('risshin.referPend') || 0) > 0) import('./net_lobby.js').then((m) => m.drainRefer()).catch(() => {}); } catch (e) { /* 預かりが無い */ } },
  // K735：名前で招く二人遊び。名前を一度決めた人だけ、ホームを開いた時に招きの受け口を立てる（ソロの人は読み込まない）
  tomoHooks() {
    return { indexOf: (id) => BATTLES.findIndex((b) => b.id === id), busy: () => !!(this.battle && !this.battle.def?.town) || !!this.departing,
      start: (i, coop) => { window.__coop = coop; this.startBattle(i); } };
  },
  tomoListen() {
    if (K1220UI) return;   // 12/20 kaito（UI-B）：二人遊びの誘いの入口を外す
    let has = false; try { has = !!localStorage.getItem('risshin-tomo-name'); } catch (e) { /* 覚えが無い */ }
    if (has && !isNorender() && !/[?&]bot/.test(location.search)) import('./net_invite.js').then((m) => m.listenInvites(this.tomoHooks())).catch(() => { /* 招きが無くても進む */ });
  },
  // K600 登城帳：ホームが出ている時だけ、その日の一度目に今月の登城の札（online/index.js の tojoIfReady）。戦・布陣・相手探しの間は出さず、次にホームへ戻った時に出す
  // K1308：ホームを開いたその日の一度目に毎日の陣触れ（k1308_login.js）
  // 12/23 無料4戦の通し（docs/status/muryou4_1223.md）：読み込みを待つ間に出陣すると、陣触れの札が戦の始まりの上に被さった。
  //   札はホームが出ている時だけ。一度も戦っていない初めてのホームには出さない（K637 の3 と同じ・最初の30秒は出陣だけ）。?k1223login=0 で前
  loginHome() {
    const G = this.G, fresh = K1223_LOGIN && !(G?.history || []).some(Boolean);
    if (fresh) return;
    import('./k1308_login.js').then((m) => { if (K1223_LOGIN && (this.battle || this.starting || G !== this.G || !document.querySelector('#screen #hub-go'))) return; m.loginIfReady(G); }).catch(() => {});
  },
  tojoHome() { import('./online/index.js').then((m) => m.tojoIfReady?.(() => this.hub(), () => !this.battle && !this.starting && !!document.querySelector('#screen #hub-go'))).catch(() => {}); },
  // 結果の札の「次の戦へ」：戦選びの格子を直に開く（昔の一覧の出陣画面は無い）。戻るはホーム
  hubNext() {
    this.goNext = false;
    this.inTown = true; this.dailyHello(); if (S.townMusic) playMusic('honjin');
    // 11/19 クラウド kaito2（battle_queue 1.8 最優先③「最初の戦の勝ちで次の戦へそのまま続く」・kaito 11/1 A）：
    //   次に開いた戦（ピンの付く戦）があれば、格子を挟まずその戦の一枚（戦いを始める）へ直に。戻るは格子。買う錠の戦・番外は今までどおり格子から
    // 12/11 kaito_play_1211 の27「出陣すると勝手に戦が選ばれる」：格子を挟まず次の戦へ直に入らない。いつも戦の格子から本人が選ぶ（?k1211_27=0 で前）
    const nx = !K1211_27 && this.G && !this.G.practice && !this.G.lord && scenarioKey() === 'oda' && battleRows(this.G).find((r) => r.state === 'next' && !r.pay && !r.soon && !r.b.bangai);
    if (nx) { preCard(this.G, this, this.hubOpts(), nx, null); this.prefetchBattle(openIndex(this.G)); return; }
    this.pickBattles();
  },
  // 毎日の楽しみ：ホームを開いた日の最初に、続けた日数を数え、褒美があれば一度だけ静かに知らせる
  dailyHello() {
    if (this.dailyDone || !this.G || isNorender()) return;
    this.dailyDone = true;
    // K318 の決め3：褒美は字を出さず、もらった飾りの色の旗が一枚浮かんで消える
    import('./daily.js').then((m) => {
      const r = m.dailyOpen(this.G);   // 保存は中で
      if (r.gift) m.giftFloat(r.gift.col);
      // 廿九⑭：書けずに渡せなかった。次にホームを開いた時にまた試し、字は起動の間に一度だけ
      else if (r.lost) { this.dailyDone = false; if (!this.giftTold) { this.giftTold = true; notice(giftLine()); } }
    }).catch(() => {});

  },
  pickBattles() { pickScreen(this.G, this, this.hubOpts()); if (this.G) this.prefetchBattle(openIndex(this.G)); },
  // 戦を選ぶから出陣：次の戦は本編のまま、済んだ戦は記録を残さない試し（今の身分・装備のまま）
  launchPick(r) {
    const G = this.G;
    // K308 要件49〜50：城下の門から出陣の札を選んだ時は、門に兵が集まって出ていく場面を見せてから戦へ（town_depart.js）。bot と描かずの時は飛ばす
    if (this.townShop && this.battle?.def?.town && !this.departing && !isNorender() && !/[?&]bot/.test(location.search)) {
      const rt = this.battle;
      this.departing = true;
      this.townResume();
      const go = () => { this.departing = false; if (this.battle === rt) this.launchPick(r); };
      import('./town_depart.js').then((m) => m.departScene(rt, go)).catch(go);
      return;
    }
    // 豊臣編（追加の章）の札は、侍大将で出陣と同じ試しで（買った人だけ。錠は hub.js が先に見る）
    if (r.scn) { initAudio(); return this.startAsSamurai(r.scn, r.b.id); }
    // 本編の続き（いま開いている戦）だけ本編で。ほかの札（Web で先の戦を選んだ時など）は押した戦の試しで始める
    if (r.state === 'next' && !G.practice && r.j >= 0 && r.j === openIndex(G)) { G.battle = r.j; rosterDepart(G); save(G); return this.nextBattle(); }
    const T = JSON.parse(JSON.stringify(G));
    T.practice = true; T.injured = false;
    if (r.j < 0) T.owari = 1;
    usePre(T);
    const i = BATTLES.findIndex((b) => b.id === r.b.id);
    // 12/16 Kaito（戦の札を全部照らす道具 idcheck：豊臣・徳川編の保存から織田家編の札を押すと何も始まらなかった 64件）：今の並びに無い織田家編の戦は侍大将で出陣と同じ試しで
    if (i < 0) { if (SCENARIOS.oda?.battles?.some((b) => b.id === r.b.id)) { initAudio(); return this.startAsSamurai('oda', r.b.id); } return; }
    T.battle = i;
    this.trialReturn = 'hub';
    this.G = T; this.bg = null;
    this.startBattle(i);
  },
  // 試しの戦から本陣へ：保存の G に戻す
  // 戦の中・結果・止めるの札から「ホームへ戻る」：試しの戦（本陣・侍大将・?sen=）は本陣のサムネの格子へ。それ以外は題へ
  // K476 kaito 11/20「ホームに戻るとタイトルに戻る」：信長・稽古・試しの戦でも、本編の保存があれば題でなくホームへ
  homeSaved() { try { const g = readProgress(S.slot).game; return g && !g.lord && !g.practice ? g : null; } catch (e) { return null; } },
  leaveBattle() {
    if (this.trialReturn) return this.backToHub();
    if (this.G && !this.G.lord && !this.G.practice && !this.battle?.def?.dojo) { this.stopBattle(); this.paused = false; $('pause').hidden = true; return this.base(); }
    if (this.homeSaved()) { this.stopBattle(); this.paused = false; $('pause').hidden = true; return this.backToHub(); }
    return this.title();
  },
  // 一時停止の「ホームへ戻る」（K215 kaito 11/9「一時停止から出る先は題の画面でなくホーム」）：本編はホーム（城下）、試しの戦は本陣の格子、それ以外（信長で遊ぶ・稽古）は題へ
  homeFromBattle() {
    const G = this.G;
    // オンラインの模擬合戦・対戦の途中で抜けた：題でなくオンラインのホームへ（11/21 cloud-26・online_flow quit）
    const oq = this.battle?.def?.onlineQuit; if (oq) { oq(this.battle); this.stopBattle(); this.paused = false; $('pause').hidden = true; try { const sv = readProgress(S.slot).game; if (sv) this.G = JSON.parse(JSON.stringify(sv)); } catch (e) { /* 写しのまま */ } return; }   // oq は片付けの前に試合を読み、ホームは次の刻みで開く
    if (!this.trialReturn && !(G && !G.lord && !G.practice && !this.battle?.def?.dojo)) {
      if (!this.homeSaved()) return this.title();
      this.stopBattle(); this.paused = false; $('pause').hidden = true;
      return this.backToHub();
    }
    this.stopBattle(); this.paused = false; $('pause').hidden = true;
    return this.trialReturn ? this.backToHub() : this.base();
  },
  backToHub() {
    let saved = readProgress(S.slot).game;
    if (!saved) saved = newGame('弥五郎', 'normal', 'oda');
    this.G = saved; usePre(saved); setScenario(saved.scenario || 'oda');
    this.trialReturn = '';
    this.base();
  },

  // ---- 城下を歩く（town3d.js）。設定の「城下を歩く／札で選ぶ」。bot・norender・sim の道具は札のまま ----
  // 題の「城下を歩く」：保存を読み、戦をせずに城下へ
  townFromTitle(saved) { initAudio(); this.G = saved; this.bg = null; this.base(); },
  townWalkOn() { return S.townWalk !== 'cards' && (!isNorender() || walkTest()) && !/[?&]bot/.test(location.search) && !window.__cardTown; },
  startTown(hw) {
    if (hw) this.houseWalk = hw;   // K728：長浜へ続けて入る印は、頁の読み直し（iPad・Mac・アプリ）をまたいで続きの印の args で渡す（無いと陣中の城下へ戻り続ける）
    if (memReloadGate(this, 'startTown', hw ? [hw] : [])) return;
    this.lastStart = { fn: 'startTown', args: [] };
    this.bg = null;
    this.freeTitle();
    this.inTown = true;
    this.townShop = false;
    hideScreen();
    this.stopBattle();
    autoLock();
    $('loading').hidden = false;
    $('tip').textContent = '城下を歩く。戸口に寄ると「入る」が出る。出陣は町の門か上官屋敷から。';
    ldBegin(['defs', 'assets', 'build']); stage('町の支度を読み込んでいます', 'defs');
    const my = this.startSeq = (this.startSeq || 0) + 1;
    return new Promise((resolve) => setTimeout(() => guarded(async () => {
      if (my !== this.startSeq) return false;
      // 戦・中止した町・題の形と、次の町の組み立てを重ねない。
      if (this.battleReleasePending) {
        const until = performance.now() + (MEM_TIGHT ? (this.battleReleasePending === 'title' ? 400 : 1500) : 250);
        while (performance.now() < until) {
          await preparationFrame();
          if (my !== this.startSeq) return false;
        }
        this.battleReleasePending = false;
      }
      if (!BM) { if (!(await readyBattleCode(() => this.startTown(), false, 'town'))) return false; }
      if (my !== this.startSeq) return;
      stage('人と鎧を読み込んでいます', 'assets');
      // 11/17 K364（n-hetsugi）：指の端末は noLock（マウスの固定を使わない印）が常に立つ。ここを noLock だけで飛ばすと、iPhone で題から町・陣中へ入った時に
      //   人の形を読まず骨の人が一人も作られず（primeHumans も走らない）、主人公・人足・具足師が部品の姿か隠れたままだった。指の端末では読む
      if (!this.noLock || isTouchLd()) {
        // 四秒で待つのをやめると、展開中の素材に町の形が重なる。戦と同じく一種類ずつ完了を待つ。
        for (const load of [loadHumans, loadDomaru, loadCgt]) {
          if (my !== this.startSeq) return false;
          await load();
          await preparationFrame();
        }
      }
      if (my !== this.startSeq) return;
      if (!townModule) await townLoad();
      if (my !== this.startSeq) return;
      stage('町をそろえています', 'build');
      const def = townModule.townDef(this);
      const b = new BM.Battle(this, this.G.battle, def);
      // 題から直に町へ来ると、人の支度（primeHumans）が一度も走らず、骨の人が作られないまま町の人・店の者・主人公の姿が消えていた（formGuard が部品の姿を隠す。11/11 クラウドは）。稽古場と同じく先に数人だけ支度する。
      if (!isNorender() && HUMd.ready && !HUMd.primed) { updateHumans(b, 0); await primeHumans(b, renderer, camera, 8, 1, () => my === this.startSeq).catch(() => {}); if (my !== this.startSeq) return false; }
      // 町の初めの案内が済んでから、一言だけ添える。
      // def.tips：その場に合う豆知識だけから選ぶ（K364 大坂の堀の陣中で、朽木や刈田の話が出た）。false なら出さない
      if (def.tips !== false) b.after(22, () => b.say('戦の心得・豆知識', def.tips?.length ? def.tips[Math.floor(Math.random() * def.tips.length)] : pickTip(), 6));
      b.player.updateCamera(1, camera);
      this.battle = b;
      this.hud.root.classList.add('town');   // 町では戦の札（戦功・体力・技の列・照準）を出さない
      this.hud.show(true);
      $('loading').hidden = true;
      this.pendingIntro = () => this.hud.banner(def.place, def.when);
      beginPlay();
      window.__startFrames = [];
      townMusic(S.townMusic, def.season, true);
      return true;
    }, () => this.startTown())().then((ok) => resolve(ok === true)), 60));
  },
  // 戸口で「入る」：町を止めて、その施設の札の画面を開く。閉じると町へ戻る
  townOpen(tab, o = {}) {
    if (!this.battle || this.townShop) return;
    if (this.battle.def.town && this.battle.flags.heat) { this.battle.bark('手配中は支度の札を開けない。捕り方から離れて騒ぎを収めよう'); return; }
    this.townShop = true;
    this.paused = true;
    input.clear();
    if (document.exitPointerLock && locked) document.exitPointerLock();
    this.hud.show(false);
    sfx('ui');
    baseScreen(this.G, this.G.battle, this.lastResult, this, { tab, go: !!o.go, onLeave: () => this.townResume() });
    // 町の門からでも献立の先頭を見せ、今日の支度を読んでから確かめる。
    if (o.go) $('go')?.focus({ preventScroll: true });

    // 町の場所から（蔵＝内政・館の庭＝家臣・使者の間＝外交）：知行の札のその欄を見せる
    if (o.deeds) setTimeout(() => { const d = document.querySelector('.realm-deeds'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } }, 60);
    if (o.focus != null) setTimeout(() => { const g = document.querySelector('.realm-grid'), el = g && g.children[o.focus]; if (el) { el.scrollIntoView({ block: 'start' }); el.style.outline = '2px solid var(--kin)'; el.style.outlineOffset = '3px'; } }, 60);
  },
  // 歩く城下の門・出陣の釦：町を止めて、戦選びの格子だけを出す。戻ると町へ
  townSortie() {
    if (!this.battle || this.townShop || this.departing) return;
    if (this.battle.def.town && this.battle.flags.heat) { this.battle.bark('手配中は支度の札を開けない。捕り方から離れて騒ぎを収めよう'); return; }
    this.townShop = true;
    this.paused = true;
    input.clear();
    if (document.exitPointerLock && locked) document.exitPointerLock();
    this.hud.show(false);
    sfx('ui');
    // 11/18 K364：編の続き（侍大将の試し・徳川編など）の陣中は、戦の一覧でなく、その陣中の次の戦へそのまま出る
    if (this.G?.practice && this.battle.def.jinchu) { this.townShop = false; return this.story(this.G.battle); }
    // 11/24 Sanae：清洲会議（陣中）の門を出たら、賤ヶ岳の前の長浜の城下へ続けて入る（一度だけ。town3d.js townDef が houseWalk の間は陣中を飛ばす）
    const hid = BATTLES[this.G?.battle]?.id;
    if (this.battle.def.jinchu && AFTER_JINCHU.has(hid) && houseBefore(this.G) && this.houseWalk !== hid) { this.houseWalk = hid; this.townShop = false; this.paused = false; return this.startTown(hid); }
    // 縦の切り口 直し2（11/24）：桶狭間・森部の前の清洲の門は、戦の一覧の札を挟まず、その戦の出陣の場面へ直に入る（買う錠・先の戦は今までの一覧）
    const kr = (kiyosuBefore(this.G) || (houseBefore(this.G) && !this.battle.def.jinchu)) && battleRows(this.G).find((r) => r.state === 'next' && !r.pay && !r.soon && !r.b.bangai && r.j === openIndex(this.G));
    if (kr) return this.launchPick(kr);
    pickScreen(this.G, this, { ...this.hubOpts(), onBack: () => this.townResume() });
  },
  townResume() {
    this.townShop = false;
    hideScreen();
    document.querySelectorAll('.tour').forEach((e) => e.remove());
    if (!this.battle) return;
    this.hud.show(true);
    this.paused = false;
    input.clear();
    autoLock();
    if (this.battle.def.onResume) this.battle.def.onResume(this.battle);
  },

  // 二度目からは城下の出陣一押し。前は物語・地図・開戦を足して四押し。
  // 出陣の前に「支度」を一つ整える（hyojo.js）。信長・試しは今のまま一押し
  // 欠けた分の足軽を補充し、知らせる（城下へ戻った時と、結果の画面から次の戦へ進む時）
  refillSquad() {
    const n = RANKS[this.G.rank].squad;
    if (n > 0) {
      // K598：討たれた直属兵は戻らない（問屋で雇い直す）。位で増えた枠だけ一度無料で埋める。練習・bot は今まで通り（choku.js）
      const added = chokuTopUp(this.G, n, (k) => this.bowsFor(k, this.G.battle));
      // 新しく組に入った者を、名と出身で紹介する（814。出身は名札の印から決まる）
      const HOME = ['尾張 津島', '尾張 熱田', '尾張 春日井', '美濃 大垣', '美濃 関', '三河 岡崎', '伊勢 桑名', '近江 長浜', '尾張 知多', '美濃 郡上'];
      const home = (x) => HOME[[...String(x.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % HOME.length];
      this.G.recruitsNote = added.length ? `新たに組に加わった者：${added.map((a) => `${a.name}（${home(a)}の出・${a.kind === 'bow' ? '弓' : '槍'}）`).join('、')}` : '';
    }
  },

  // 結果の画面の「次の戦へ」（kaito 11/2 P）：城下を通らずに次の戦へ。無料の戦は勝てば開き、完全版の戦は買う画面へ
  // 織田家編を終えた後の続き：豊臣編の最初の戦（山崎）を侍大将で出陣と同じ試しで。織田家編でない時は無し
  toyoNext() {
    if (scenarioKey() !== 'oda' || (this.G && this.G.lord)) return null;
    // 11/19 cloud-06（K374 章の替わり）：読み直すと、いつも山崎から始め直しになり、豊臣編・徳川編の進みが消えたように見えた。
    //   勝った戦は toyoWon・tokuWon に覚えてあるので、まだ勝っていない一番前の戦から続ける（全部勝っていれば山崎から）
    const tw = toyoWon(), kw = tokuWon();
    let scn = 'toyotomi', nx = TOYOTOMI_LINE.find((b) => !tw.includes(b.id));
    if (!nx) { scn = 'tokugawa'; nx = TOKUGAWA_LINE.find((b) => !b.secret && !b.hidden && !b.bangai && !kw.includes(b.id)); }
    if (!nx) { scn = 'toyotomi'; nx = TOYOTOMI_LINE[0]; }
    const go = () => { initAudio(); this.startAsSamurai(scn, nx.id); };
    const head = scn === 'tokugawa' ? '徳川編' : '豊臣編';
    const cont = scn === 'tokugawa' ? kw.length > 0 : tw.length > 0 && tw.length < TOYOTOMI_LINE.length;
    return { label: `${head}${cont ? 'の続き' : ''}へ（${nx.name}）`, fn: () => (isBattleLocked(scn, nx.id) ? showPaywall(go, () => this.base(), scn) : go()) };
  },

  nextFromResult(i, seen = false) {
    const G = this.G;
    if (!seen && this.placeOn() && !G.lord && BATTLES[i]) return this.placeAfter(BATTLES[i].id, !!this.lastResult?.mainDone && !this.lastResult.downInfo);   // K1474
    if (G.practice) {
      const id = BATTLES[i]?.id;
      if (this.trialReturn === 'samurai') {
        let scn = scenarioKey(), nx = BATTLES[i + 1];
        // 編の最後の戦（小田原・本能寺）の「次の戦へ」：ホームへ戻さず、次の編の最初の戦へつなぐ（11/10 戦間の流し）
        if (!nx) { const ch = NEXT_CHAPTER[scn]; if (!ch) return this.backToHub(); scn = ch.scn; nx = ch.line[0]; }
        const go = () => { initAudio(); this.startAsSamurai(scn, nx.id); };
        return isBattleLocked(scn, nx.id) ? showPaywall(go, () => this.backToHub(), scn) : go();
      }
      // 本陣からの試し：保存の G に戻し、戦の並びの次を開く（勝った戦は cleared.js に覚えてあるので錠は掛からない）
      const saved = readProgress(S.slot).game;
      if (saved) { this.G = saved; usePre(saved); setScenario(saved.scenario || 'oda'); }
      this.trialReturn = '';
      const k = ODA_LINE.findIndex((x) => x.id === id);
      const row = k >= 0 ? battleRows(this.G)[k + 1] : null;
      if (!row || row.state === 'lock') return this.base();
      const go = () => this.launchPick(battleRows(this.G)[k + 1]);
      return row.pay ? showPaywall(go, () => this.base()) : go();
    }
    // 本編：城下へ戻った時と同じ手当て（傷・組の補充）をしてから、次の戦の支度へ
    healAfterBattle(G);
    this.refillSquad();
    save(G);
    const go0 = () => { rosterDepart(G); save(G); this.nextBattle(); };
    // 11/18 K364：次の戦の前に陣中がある時は、結果の「次の戦へ」からもその陣中へ入る（陣中の出陣の口から次の戦へ）
    const go = () => (!K1906 && this.townWalkOn() ? import('./town_jinchu.js').then((m) => (this.G === G && (m.jinchuOf(G) || kiyosuBefore(G) || houseBefore(G)) ? this.startTown() : go0())).catch(go0) : go0());
    return isLocked(G.battle) ? showPaywall(go, () => this.base()) : go();
  },

  nextBattle() {
    const G = this.G;
    // 戦は前の戦に勝って初めて開く（kaito 11/2 W）。負けた後の出陣は、勝っていない一番前の戦へ
    if (!G.practice && !G.lord && scenarioKey() === 'oda') G.battle = openIndex(G);
    // 最初の稲生はホームの出陣からそのまま戦へ（支度の札を挟まない。kaito 11/1）
    if (!hyojoOn(G) || G.battle >= BATTLES.length || BATTLES[G.battle]?.id === 'inou') return this.startBattle(G.battle);
    shitakuScreen(G, () => { save(G); this.startBattle(G.battle); }, () => this.base());
  },

  // 出世の道：いまの枠の身分で見る。段を選んで稽古場で試せる
  ladder(from = 'title') {
    const G = from === 'town' && this.G ? this.G : (readProgress(S.slot).game || newGame('名無し'));
    ladderScreen(G, () => (from === 'town' ? this.base() : this.title()), (step) => { initAudio(); this.startDojo(step); });
  },

  // 侍大将で出陣（試し）：身分・装備・組を侍大将のものにして、選んだ戦へ（記録は残さない）
  startAsSamurai(k, id, direct = false) {
    this.trialReturn = 'samurai';
    const G = newGame((readProgress(S.slot).game || {}).name || '弥五郎', 'normal', k);
    G.practice = true; G.injured = false;
    G.rank = 4; G.trialStep = 3; G.merit = 400;
    // 徳川編は戦が進むほど位が上がる（関ヶ原まで侍大将・冬の陣は部将・夏の陣は家老・秘密の戦は国持大名）
    if (k === 'tokugawa') G.trialStep = tokuStep(id);
    G.stats = { spear: 3, vit: 3, lead: 3 };
    // 侍大将で出陣は城下を通らないので、武具はひと通り持たせる（十文字槍・鉄砲・弓も）
    G.owned = [...new Set([...G.owned, 'spear2', 'spear4', 'teppo', 'yumi', 'hat3', 'body2', 'kote', 'haidate', 'suneate', 'haori', 'katana'])];
    Object.assign(G.equip, { weapon: 'spear4', hat: 'hat3', body: 'body2', arm: 'kote', thigh: 'haidate', shin: 'suneate', coat: 'haori' });
    const k1833 = henApply(G, k, id);   // K1833：武田・上杉ほか八つの編は足軽から（?try=1 の端末・?k1833=0 で前）
    G.aijirushi = G.aijirushi || 'maru';
    this.G = G;
    const kn = k1833 ? RANKS[G.rank].squad : 30;   // 組の人数も段に合わせる（足軽 15・足軽大将 20・侍大将から 30）
    fillRoster(G, kn - Math.round(kn / 3), Math.round(kn / 3));
    const i = battleIndexOf(k, id);
    if (i < 0) return this.backToHub();
    G.battle = i;
    // 本能寺の終幕から直に（L1 頼む文4）：出陣の札と陣中を挟まず戦へ
    if (direct) { this.storyShownFor = i; $('pause').hidden = true; this.paused = true; return this.departBattle(i); }
    // 11/18 K364：編の続き（八尾・若江→天王寺・岡山など）も、次の戦の前に陣中がある時はその陣中から
    if (!K1906 && this.townWalkOn()) { import('./town_jinchu.js').then((m) => (this.G === G && m.jinchuOf(G) ? this.startTown() : this.story(i))).catch(() => this.story(i)); return; }
    this.story(i);
  },

  // 織田信長で出陣（記録は残さない）：選んだ戦へ、選んだ視点で
  startAsNobunaga(id, view) {
    const L = lordOf(id);
    if (!L) return;
    if (view === 'first' || view === 'third') { S.view = view; saveSettings(); }
    const G = lordGame(L.scn);
    this.G = G;
    const i = battleIndexOf(L.scn, id);
    if (i < 0) return this.title();
    G.battle = i;
    this.story(i);
  },

  // 天下の地図で織田家を率いる（国持・当主。記録は残さない）。k は地図の筋書き（nagashino＝天正三年・hoi＝元亀元年）
  japanAsLord(k) {
    const G = lordGame(k === 'hoi' ? 'nobunaga_hoi' : 'nagashino');
    G.japan = null;
    this.G = G;
    this.japanMap('title', true);
  },

  // 稽古場：いまの枠の身分・装備で（記録は残さない）
  // step を渡すと、出世の道のその段の姿（馬・甲冑）で試す
  // 読み込み直しの後に、オンラインの模擬合戦・諸大名戦を同じ顔ぶれ・布陣で始め直す（startDojo の控え）。戻る先はホーム
  resumeOnlineMatch(ro) {
    if (!ro) return this.hub();
    import('./online/match.js').then((M) => M.startMatch(this, { ...ro, back: () => this.hub() })).catch(() => this.hub());
  },
  startDojo(step = null, defOverride = null) {
    // 長 11/21（kaito『模擬合戦を押すと筋書きの稽古場に飛ばされる』）：オンラインの合戦（defOverride）は稽古場の形を借りるが、
    //   読み込み直し（携帯の記憶の守り・GL を失った時・もう一度支度する）や部品の読み込みの後の呼び直しが startDojo(step) だけを覚えていて、稽古場で始まっていた。
    //   オンラインの合戦は読み込み直しの後はホームへ戻す（定義は関数を持つので持ち越せない）。部品の読み込みの後は同じ定義のまま始める
    const online = !!defOverride?.onlineMatch;
    const ro = online && defOverride.resumeOpts ? ['resumeOnlineMatch', [defOverride.resumeOpts]] : online ? ['hub', []] : ['startDojo', [step]];
    if (memReloadGate(this, ro[0], ro[1])) return;
    this.lastStart = { fn: ro[0], args: ro[1] };
    const saved = readProgress(S.slot).game;
    const G = saved ? JSON.parse(JSON.stringify(saved)) : newGame('稽古人');
    G.practice = true; G.injured = false;
    if (step != null) { G.trialStep = step; G.rank = Math.max(G.rank, step >= 2 ? 4 : step === 1 ? 2 : 0); }
    else {
      // 稽古場（腕試し）は、刀・鉄砲・弓への持ち替えと騎乗を必ず試せるように（まだ買っていなくても。記録には残らない）
      for (const it of ['katana', 'teppo', 'yumi']) if (!G.owned.includes(it)) G.owned = [...G.owned, it];
      G.rank = Math.max(G.rank, 3);
    }
    this.dojoStep = step;
    this.G = G;
    this.bg = null;
    this.freeTitle();
    this.inTown = false; townMusic(false);
    hideScreen();
    this.stopBattle();
    autoLock();
    $('loading').hidden = false;
    $('tip').textContent = '';   // 説明の一文は出さない（11/17 クラウド25：初めての人は稽古の段で光る丸を見て覚える）
    ldBegin(['defs', 'build']); stage('戦いの準備をしています', 'defs');
    const my = this.startSeq;
    setTimeout(guarded(async () => {
      if (my !== this.startSeq) return;
      if (!BTm || !BM) { if (!(await readyBattleCode(() => this.startDojo(step, defOverride)))) return; }
      if (my !== this.startSeq) return;
      stage('稽古場をそろえています', 'build');
      // 本人と相手を戦と同じ本物の人・具足・兜で描く（前は人の素材を読まずに始め、本人が軽い人形の姿のままだった。11/2）
      if (!isNorender()) for (const load of [loadHumans, loadDomaru, loadKabuto]) { await Promise.resolve().then(load).catch(() => {}); if (my !== this.startSeq) return; await preparationFrame(); }
      // K628 ④：オンラインの合戦（筋書きの地の戦場は世界が大きい）は、一般の戦と同じく組み立てを二つに分け、間に一コマ返す（一コマが長く止まらない）
      const splitOl = online && !isNorender() && !window.__noSplitBuild && !(typeof location !== 'undefined' && /[?&]bot\b/.test(location.search));
      { const b = new BM.Battle(this, 3, defOverride || BTm.dojo, splitOl ? { split: true } : undefined);   // K317：一騎打ちのオンラインは稽古場の形を借りる（net_duel.js）
        if (splitOl) { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); if (my !== this.startSeq) { b.dispose(); return; } { const pr = b.finishBuild(true); if (pr) await pr; } if (my !== this.startSeq) { b.dispose(); return; } }
        // K628 ④：一般の戦（startBattle）と同じく、絵の下ごしらえ（シェーダ・絵の送り・光の焼き）を読み込みの札の間に済ませる（開戦の一枚目で数秒止まっていた）
        if (splitOl) {
          stage('絵を整えています', 'build');
          const current = () => my === this.startSeq, bs = () => { renderer.shadowMap.enabled = !(window.__drawLow && MEM_TIGHT) && S.quality !== 'low' && heatLevel < 3 && !APX.noshadow; };
          try {
            b.army.prepareDrawMaterials(); b.army.prepareRangedFx(); if (S.blood !== 'off') b.army.prepareStains();
            renderer.initTexture(b.army.flashTex); renderer.initTexture(b.army.smokeTex); bs();
            const { prepareBattlePrograms } = await import('./battle_programs.js');
            await prepareBattlePrograms(renderer, b, camera, current, { offscreen: useFinish(), shadow: bs, deferLater: !window.__noDeferLater,
              uploadTextures: async (scene, materials) => { singlePassLow(scene); return paceTextureUploads(scene, current, materials); } });
          } catch (e) { b.humanPrimeError = String(e?.message || e); }   // 支度に失敗しても始める
          if (my !== this.startSeq) { b.dispose(); return; }
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); if (my !== this.startSeq) { b.dispose(); return; }
          try { b.world.staticLight.update(renderer, b.army.structs); } catch (e) { /* 光の焼きが無くても始める */ }
        }
        this.battle = b; }   // 組み終えてから描く輪へ渡す
      if (!isNorender() && HUMd.ready) { const b = this.battle; updateHumans(b, 0); await primeHumans(b, renderer, camera, 8, 1, () => my === this.startSeq).catch(() => {}); if (my !== this.startSeq) return; }
      this.hud.show(true);
      this.battle.player.updateCamera(1, camera);
      $('loading').hidden = true;
      this.pendingIntro = null;
      beginPlay();
    }, () => this.startDojo(step)), 60);
  },

  // 束16 の試しの入口：system_mvp の籠城（70 章の数）で、日を送る画面だけを開く。題の画面には出さず、screens.js の隠しの釦から
  testRojo() {
    hideScreen();
    Promise.all([import('./rojo.js'), import('./rojo_screen.js')]).then(([{ makeRojo }, { openRojo }]) => {
      const R = makeRojo({ castle: { men: 1000, food: 20, morale: 60 }, siege: { men: 3000, food: 30 }, relief: { day: 15 } });
      openRojo(this, R, { side: 'def', role: '城主', castleName: '試しの城（籠城）', onEnd: () => this.title() });
    }).catch(loadFail('籠城の画面'));
  },

  // ---------------- 日本地図 ----------------
  // 城下（足軽大将から、または筋書きを終えた後）とタイトルの「日本地図（試し）」から開く
  // タイトルから開くときは、保存が足軽大将以上か筋書きを終えていればその保存で（地図の進みも残る）、そうでなければ試し（残らない）
  // K1417（kaito 12/24「これを出陣前の地図に変えて欲しい」）：ホームの［出陣］で、まず天下の地図（大名の勢力・城）を開き、右上の［出陣：〇〇］で次の戦へ。
  //   地図は本編の保存の写しで開く（内政や季節を動かしても本編は変わらない）。?k1417=0 で前
  sortieMap(name, go) {
    const G = JSON.parse(JSON.stringify(this.G || newGame('名無し'))); G.practice = true; G.injured = false;
    this.inTown = true;
    return jp().then((m) => m.japanScreen(G, {
      from: 'sortie', practice: true, sortie: true, next: name,
      onNext: () => { closeJapan(); go(); },
      onBack: () => { closeJapan(); this.hub(); },
      onAttack: () => {}, onSave: () => {},
    })).then(() => true).catch((e) => { closeJapan(); go(); return false; });
  },
  // K1474（kaito 12/25「タイトル画面からここの画面に切り替わって、戦いがどこで起こったのかを示したい」）：天下の地図の上で戦の場所を絵の印で示す（k1474_place.js）。?try=1 の裏・?k1474=0 で前
  placeOn() { return K1474 && !isNorender() && !window.__autoplay && !/[?&](bot|autoplay|lobby)/.test(location.search) && !window.__cardTown; },
  // next・last：{ id, name, img / won }。印を押すと go、左上の戻るは back。地図の素材が読めない時は plain（前の流れ）へ
  placeMap({ next, last, done, go, back, plain }) {
    if (this.placing) return true;
    if (!(next && placeXY(next.id)) && !(last && placeXY(last.id))) return false;
    const G = JSON.parse(JSON.stringify(this.G)); G.practice = true; G.injured = false;
    const once = (f) => () => { if (!this.placing) return; this.placing = false; closeJapan(); f(); };
    this.placing = true; this.bg = null; this.freeTitle(); this.inTown = true;
    playMusic('map');
    jp().then((m) => m.japanScreen(G, { from: 'sortie', practice: true, place: { next, last, done, go: once(go), mount: placeMarks }, onNext: once(go), onBack: once(back), onFail: once(plain), onAttack: () => {}, onSave: () => {} })).catch((e) => { console.warn('K1474 の地図を開けない → 前の流れ', e); once(plain)(); });
    return true;
  },
  // 題の［始める］［続きから］：地図で次の戦の場所へ寄り、印を押すとその戦の札へ。左上はホーム
  placeTitle(plain) {
    const G = this.G;
    if (!this.placeOn() || !G || G.lord || G.practice || !(G.battle < BATTLES.length)) return false;
    // 家の編の初めは、前と同じく押したらすぐ戦へ
    if (scenarioKey() !== 'oda' && G.battle === 0 && !houseBefore(G)) { const b = BATTLES[0]; return this.placeMap({ next: { id: b.id, name: b.name, img: thumbURL(b.thumb || b.id) }, go: plain, back: () => this.title(), plain }); }
    healAfterBattle(G); this.refillSquad(); save(G);
    const n = nextRow(G); if (!n.r) return false;
    return this.placeMap({ next: { id: n.r.b.id, name: n.name(n.r.b), img: n.img(n.r.b) }, done: n.done, go: () => this.placeGo(), back: () => this.base(), plain });
  },
  placeGo() {
    const G = this.G, r = nextRow(G).r, home = () => this.base();
    if (!r) return home();
    if (r.pay) return showPaywall(() => this.placeGo(), home, r.scn || 'oda');
    preCard(G, this, this.hubOpts(), r, null);
    if (!r.scn) this.prefetchBattle(openIndex(G));
  },
  // 戦の後（結果の札の［次の戦へ］・［ホームに戻る］）：終えた戦の場所を勝ち負けの印で見せてから、次の戦の場所へ
  placeAfter(id, won, home = false) {
    const i = BATTLES.findIndex((b) => b.id === id), G = this.G;
    const plain = () => (home || i < 0 ? this.base() : this.nextFromResult(i, true));
    if (!this.placeOn() || !G || G.lord || i < 0) return plain();
    if (memReloadGate(this, 'placeAfter', [id, won, home])) return;   // 前の戦の記憶は、地図を開く前に返す（出陣の前の読み直しがここへ移るだけ）
    const n = nextRow(G); let b = null;
    if (home || !G.practice) b = home || G.lord || scenarioKey() === 'oda' ? n.r?.b : BATTLES[G.battle];
    else if (this.trialReturn === 'samurai') b = BATTLES[i + 1] || NEXT_CHAPTER[scenarioKey()]?.line[0];
    else b = ODA_LINE[ODA_LINE.findIndex((x) => x.id === id) + 1];
    const go = home ? () => this.placeGo() : plain;
    const back = () => (G.practice ? this.backToHub() : this.base());
    if (!this.placeMap({ next: b && { id: b.id, name: n.name(b), img: n.img(b) }, last: { id, name: n.name(BATTLES[i]), won }, done: n.done, go, back, plain })) plain();
  },
  japanMap(from = 'town', keep = false) {
    this.stopBattle();
    this.bg = null;
    this.freeTitle();
    this.inTown = from === 'town';
    if (from === 'title' && !keep) {
      const saved = readProgress(S.slot).game;
      const done = saved && saved.battle >= (SCENARIOS[saved.scenario || 'okehazama'] || SCENARIOS.okehazama).battles.length;
      if (saved && (saved.rank >= 4 || done)) this.G = saved;
      else { const G = saved ? JSON.parse(JSON.stringify(saved)) : newGame('名無し'); G.practice = true; G.injured = false; this.G = G; }
    }
    this.mapFrom = from;
    const G = this.G;
    playMusic('map');
    return jp().then((m) => m.japanScreen(G, {
      from, practice: !!G.practice, result: this.mapResult || null,
      // 本編が主：地図の上から次の戦（城下の「出陣する」）へ戻れるように
      next: !G.practice && G.battle < BATTLES.length ? BATTLES[G.battle].name : null,
      onNext: () => { this.mapResult = null; closeJapan(); this.base(); },
      onBack: () => { this.mapResult = null; if (from === 'town') this.base(); else if (from === 'final') finalScreen(G, () => this.title(), () => this.japanMap('final'), this.toyoNext()); else this.title(); },
      onAttack: (info) => { this.mapResult = null; this.startMapBattle(info); },
      onSave: () => save(G),
    })).then(() => { this.mapResult = null; return true; }).catch((e) => { loadFail('天下の地図')(e); this.title(); return false; });
  },

  // 地図から出陣する城攻め（BATTLES の並びには入れない。戦功・昇進・戦の進みは変えない）
  startMapBattle(info, again = false) {
    if (memReloadGate(this, 'startMapBattle', [info, again])) return;
    this.lastStart = { fn: 'startMapBattle', args: [info, again] };
    if (!CBm) { const seq = this.startSeq; import('./b_castle.js').then((m) => { CBm = m; if (seq === this.startSeq) this.startMapBattle(info, again); }).catch(loadFail('城攻め')); return; }
    this.bg = null;
    this.freeTitle();
    this.inTown = false;
    townMusic(false);
    playMusic('prebattle');
    closeJapan();
    // 戦の前の姿を取っておき、戦のあとはこれに地図の進みだけを足す（重傷・称号・名簿は地図の戦で変えない）
    if (!again) this.mapSnap = JSON.stringify(this.G);
    const G = this.G;
    const n = Math.max(15, RANKS[G.rank].squad);
    const bows = Math.round(n * (G.bowRatio ?? 0.33));
    fillRoster(G, n - bows, bows);
    this.snapshot = JSON.stringify(G);
    const def = CBm.castleBattle(info);
    const tomoN = (G.tomo || []).filter((t) => t.alive).length;
    // 支度の札に心得・鍵の名・豆知識を出さない（五1・11/6 共通の係）
    $('tip').innerHTML = tomoN ? 'この城攻めには供を連れて行けない（城下で待たせる）。' : '';
    $('loading').hidden = false;
    ldBegin(K1843 ? ['defs', 'assets', 'build', 'warm'] : ['defs', 'build']); stage('戦いの準備をしています', 'defs');
    hideScreen();
    this.stopBattle();
    autoLock();
    const my = this.startSeq;
    setTimeout(guarded(async () => {
      if (my !== this.startSeq) return;
      if (!BM) { if (!(await readyBattleCode(() => this.startMapBattle(info, again)))) return; }
      if (my !== this.startSeq) return;
      stage('戦いの用意をしています', 'build');
      if (K1843 && !isNorender()) {   // 人・鎧・武器・武将の形は、組む前に読み終える（後だと本人が仮の体で出て、戦の中で替わる）
        stage('人と鎧と武器を読み込んでいます', 'assets');
        const shape = Promise.all([import('./k697_body.js'), import('./k705_bushou.js')]).then(([A, K]) => Promise.allSettled([A.loadK697?.(), A.loadK697S?.(), A.loadK697T?.(), K.loadK705?.()]));
        await Promise.race([Promise.allSettled([shape, ...battleAssetJobs('').map(([, , load]) => Promise.resolve().then(load))]), new Promise((r) => setTimeout(r, 30000))]);
        if (my !== this.startSeq) return;
        stage('戦いの用意をしています', 'build');
      }
      const b = new BM.Battle(this, 0, def);
      // K1843：地図の城攻めだけ「近くの兵の姿の支度」が無く、起動してすぐ攻めると HUM.primed が立たないまま戦が始まっていた。骨の人が一人も作られず、
      //   束で描けない馬上の武者（寄せ手の大将・騎馬の城兵）は五秒で隠れた（近づくと消える）。ほかの戦（startBattle）と同じ支度を通す。?k1843=0 で前
      if (K1843 && !isNorender()) {
        const own = () => my === this.startSeq;
        applyLord(b); b.player.updateCamera(1, camera);
        stage('近くの兵の姿を整えています', 'warm');
        await primeHorses(b, own).catch(() => {}); if (!own()) { b.dispose(); return; }
        b.humanPreparationCap = MEM_TIGHT ? 16 : 24;
        updateHumans(b, 0);
        if (HUMd.ready) await primeHumans(b, renderer, camera, b.humanPreparationCap, 1, own).catch(() => {});
        if (!own()) { b.dispose(); return; }
        for (let n = 0, tB = performance.now(); n < 600 && vatBakePending() && performance.now() - tB < 6000; n++) { updateHumans(b, 0); await preparationFrame(); if (!own()) { b.dispose(); return; } }
        if (HUMd.ready) await prebuildKeyMen(b, 1500, own).catch(() => {});
        if (!own()) { b.dispose(); return; }
        HUMd.primed = true;
        this.battle = b;
      } else { this.battle = b; applyLord(b); }
      this.hud.show(true);
      this.battle.player.updateCamera(1, camera);
        // 描く前に（描いた後に大きさを変えると黒いコマになる）
      if (!isNorender()) draw(this.battle.scene);
      $('loading').hidden = true;
      this.pendingIntro = () => { this.hud.intro(def.sides, def.title, info.date); sfx('horagai', 0.6); };
      sfx('taiko', 0.8);
      beginPlay();
      window.__startFrames = [];
    }, () => this.startMapBattle(info, again)), 60);
  },

  endMapBattle(b) {
    const info = b.def.mapInfo;
    const won = b.tracker.main === true && !(b.result && b.result.down);
    const stats = { kills: b.stats.kills, t: b.t };
    // 戦場を手放す前に本人の傷だけ保存する。
    const G = JSON.parse(this.mapSnap);
    rememberWounds(G, b.player.u, b.def);
    this.stopBattle();
    b = null;
    this.G = G;
    jp().then((m) => {
      const kouGain = m.japanResult(G, info, won);
      if (info.daimyo) {   // K1843：大名の城攻めは、いつもの［出陣］の地図へ戻る（落とした城は自分の色）
        m.seigeSettle(G); save(G);
        this.k1843Won = won ? info.castleId : null; this.inTown = true; playMusic('map');
        return this.pickBattles();
      }
      save(G);
      this.mapResult = { won, kouGain, castle: info.castle, castleId: info.castleId, atk: info.atk.name, def: info.def.name, date: `${info.date} ${info.season}`, ...stats };
      this.japanMap(this.mapFrom || 'town', true);
    }).catch((e) => { loadFail('天下の地図')(e); this.title(); });
  },

  // 組の弓の割合（城下の「組の編成」で決める）
  bowsFor(n, i) { return i >= 2 ? Math.round(n * (this.G.bowRatio ?? 0.33)) : 0; },
};
window.__game = game;
// 重さで落ちて読み直された時は印を残し、画質は高を保つ。
//   iOS は落ちた時刻（at）・熱さ（th）を渡す。どの戦の何秒で止まったかと回数を localStorage に残し（autoplay の記録も読む）、
//   一度だけ「軽く遊ぶ」の札を出す（熱の段を一つ上から始めるか選ぶ。設定の「軽く遊ぶ」で戻せる。10/21）
try {
  const qs = new URLSearchParams(location.search);
  // 12/04 youken E1（kaito 12/03「姉川を途中まで遊んでいたら『支度をしています』になり、最初からやり直しになった」）：
  //   Web（Safari・Chrome）は頁が落ちると、?crashed の無い普通の読み込みで題へ戻り、途中の記録があっても続かなかった。
  //   戦の途中の印（device_tier.js の risshin-inbattle。読み直す前の pagehide で消える）が残ったまま起きた時は、アプリの ?crashed と同じ道で同じ戦の段の始めから続ける
  const webCrash = !qs.has('crashed') && RELOADED_IN_BATTLE && !isNorender() && !/[?&](bot|online=1)/.test(location.search);
  if (qs.has('crashed') || webCrash) {
    const id = localStorage.getItem('risshin-lastbattle') || '';
    const at = Number(qs.get('at')) || Date.now(), from = Number(localStorage.getItem('risshin-lastbattle-at')) || 0;
    const secs = from && at > from ? Math.round((at - from) / 1000) : null;
    let log = []; try { log = JSON.parse(localStorage.getItem('risshin-crashes') || '[]'); } catch (e) { log = []; } log.push([at, id, S.quality, secs, qs.has('th') ? Number(qs.get('th')) : null, S.heatFloor || 0]); try { localStorage.setItem('risshin-crashes', JSON.stringify(log.slice(-20))); } catch (e) { /* 書けなくても戻る */ }
    // 11/20 App Store ★3：落ちたら同じ戦の同じ段の始めから札なしで戻す（下の title の前）。同じ戦で十五分に三度を越えて落ちたら戻さず札（落ちる輪を作らない）
    //   12/2：記録の書き込み（保存の場所が一杯など）で止まっても戻れるよう、戻る先を先に決める
    if (id && log.filter((r) => r[1] === id && at - r[0] < 15 * 60 * 1000).length <= 2) window.__crashResumeId = id;
    // 12/27 立身 K1227SS の続き（?k1227ss=1 で入・既定は切。星1「始まるまで1分・始まって数秒で落ちる・その繰り返し」・docs/specs/start_stop_1227.md「落ちの輪」）：
    //   始まって 90 秒の内（支度の中を含む）の落ちを同じ所から自動で開き直すと、同じ支度の山をもう一度積んでまた落ち、お客さんは 1 分待って落ちるのを三度見てから題へ戻されていた
    //   （携帯AA 1.14：大河内・金ヶ崎が起動 9 秒で WebContent ごと落ち→同じ戦をまた開く）。同じ戦が十五分の内に二度続けて始まりで落ちたら、自動で開き直さず止まった札（軽く遊ぶかを選ぶ）を出す。
    //   自動の流し（__autoplay）は前のまま（通しの数を変えない）
    if (/[?&]k1227ss=1(&|$)/.test(location.search) && window.__crashResumeId && !window.__autoplay) { const early = (r) => r[3] == null || r[3] <= 90; const same = log.filter((r) => r[1] === id && at - r[0] < 15 * 60 * 1000); if (same.length >= 2 && early(same[same.length - 1]) && early(same[same.length - 2])) { window.__crashResumeId = null; window.__ssCrashLoop = id; } }
    console.warn('[つづき] 落ちた', id, window.__crashResumeId || '戻さない');
    try { localStorage.setItem('risshin-crashcount', String((Number(localStorage.getItem('risshin-crashcount')) || 0) + 1)); } catch (e) { /* 数えられなくても戻る */ }
    try { S.quality = 'high'; S.lowMem = true; saveSettings(); markCrashed(); } catch (e) { console.warn('[つづき] 設定を書けない', e && e.message); }
    history.replaceState(null, '', location.pathname);
    if (!window.__crashResumeId && !window.__autoplay) setTimeout(() => crashCard(id), 1500);
    // ATO：止まった札を出す時は、答えた時に印を付ける（答えずに戦を始めて頁が読み直されても、次の機会に「知らせる」を聞ける）
    if (!ATO || window.__crashResumeId || window.__autoplay) takeUnaskedCrash();   // 止まった札を出したので、「知らせる／知らせない」の札は重ねない
  } else if (!window.__autoplay && !/[?&](snap|norender|bot)/.test(location.search)) setTimeout(askAfterCrash, 2500);   // 前回戦の途中で落ちた時だけ、一度聞く（feedback.js）
} catch (e) { /* 保存できない時は何もしない */ }
function crashCard(id) {
  // ATO：止まった札も題かホームでだけ出し、戦へ進む時は閉じて、戻ったらまた出す
  if (ATO) return onlyAtHome((done) => crashCardEl(id, () => { takeUnaskedCrash(); done(); }));
  const el = crashCardEl(id, () => {});
  document.body.appendChild(el);
  el.querySelector('[data-focus]').focus({ preventScroll: true });
}
function crashCardEl(id, answered) {
  const floor = Math.min(3, S.heatFloor || 0), name = BATTLES.find((b) => b.id === id)?.name;
  const el = document.createElement('div');
  el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-labelledby', 'crash-cf-t');
  el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;max-width:min(30em,calc(100vw - 32px));box-sizing:border-box;padding:16px;background:rgba(var(--iro-sumi-c,20,18,15),.96);color:var(--iro-washi,#f1e9d8);border:1px solid var(--iro-kin,#b8963e);border-radius:8px;font-size:16px;line-height:1.6';
  const msg = `前回は${name ? `「${String(name).replace(/[<>&"]/g, '')}」の` : ''}途中で止まってしまいました。`;
  const close = (light) => {
    if (light) { S.heatFloor = floor + 1; saveSettings(); onSettings('heatFloor'); }
    answered();
    el.remove();
    notice(light ? '軽くしました。設定の「軽く遊ぶ」で戻せます' : 'このまま遊びます。設定の「軽く遊ぶ」でいつでも軽くできます');
  };
  el.innerHTML = floor >= 3
    ? `<p id="crash-cf-t" style="margin:0 0 12px">${msg}いちばん軽い設定で遊んでいます。もう一度、戦を選んで「出陣する」を押してください。</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" data-k="no" style="min-height:44px">閉じる</button></div>`
    : `<p id="crash-cf-t" style="margin:0 0 12px">${msg}軽く遊べる設定にしますか？<br><small style="font-size:14px">影や仕上げを省いて、止まりにくくします。兵の数は変わりません。あとで設定から戻せます。</small></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" data-k="yes" style="min-height:44px">軽くして遊ぶ</button><button type="button" class="btn" data-k="no" style="min-height:44px">今のまま遊ぶ</button></div>`;
  el.querySelector('[data-k=no]').onclick = () => close(false);
  const yes = el.querySelector('[data-k=yes]'); if (yes) yes.onclick = () => close(true);
  el.onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } };
  (yes || el.querySelector('button')).setAttribute('data-focus', '');
  return el;
}
if (S.heatFloor) applyHeatFloor();
// 開発用：今の視点で一コマ描く（撮影の道具が使う。fresh なら目の慣れをやり直す）
game.drawNow = (fresh, scene) => { const sc = scene || (game.battle && game.battle.scene); if (sc) draw(sc, fresh); };
try { initMetrics(game); } catch (e) { /* 記録が動かなくても遊べる */ }
try { initCount(game); } catch (e) { /* 数えが動かなくても遊べる */ }
try { initPlatform(game); } catch (e) { /* 場の SDK が無くても遊べる */ }
game.renderer = renderer;   // 開発用（描画の重さを計る）
// 城下から設定を開く（995）。閉じたら back へ
game.perf = () => ({ res: resScale });
game.openSettings = (back) => settingsScreen(onSettings, back);
// K1336（kaito 12/20「設定とかカスタマイズとかいらない」）：遊ぶ人に残すのは音の入/切の一つだけ。?try=1 の端末で入る・?k1336=0 で前
game.k1336 = () => !(globalThis.__k71off ? globalThis.__k71off('k1336') : true);
game.soundOn = () => S.volume > 0;
game.toggleSound = () => {
  if (S.volume > 0) { try { localStorage.setItem('risshin_vprev', String(S.volume)); } catch (e) {} S.volume = 0; }
  else { let v = 0.8; try { v = +localStorage.getItem('risshin_vprev') || 0.8; } catch (e) {} S.volume = Math.min(1, Math.max(0.05, v)); }
  saveSettings(); onSettings('volume');
  return S.volume > 0;
};

// ---------------- ループ ----------------
const clock = new THREE.Clock();
let fpsT = 0, frames = 0, loopFrame = 0;
let capAcc = 0, bgAcc = 0, waitingLast = false, loopBattle = null;
// 一コマの中で b.update を刻む数の上限と、前のコマの一刻みの重さ（ms）。
// 刻みは「dt が 50ms を超えたら 50ms ずつ」だが、重い機械では「重いコマ → 刻みが増える → もっと重いコマ」の渦になっていた
// （4倍遅くの測りで 233ms のコマは 5 回 update して update が 176ms。カクつきの一番の元。10/20 カクつきの係）。
// 一刻みが既に重い（24ms 超）時は刻まず一回で進め（戦の時が少しゆっくりになるが、画面は止まらない）、軽い時も二回まで。
let stepMs = 0;
// 12/23 Kaito perf22（重さ・全戦共通）：iPhone の実機は、どの戦も「一コマの間隔＝JS の仕事＋約 16ms」だった（軽い戦も重い戦も同じ 16ms。docs/status/perf_1211.md 12/23）。
//   iOS の WebKit は、rAF の中で描いた絵を GPU が描き終えるまで次の rAF を始めないので、JS と GPU が順番待ちになる。
//   一コマの中身を rAF の中でなく、rAF から送った仕事（MessageChannel）で回すと、次のコマの JS が、前のコマの GPU の描きと並んで進む
//   （mini の iOS 27 のシミュレータの Safari で測った：JS 30ms＋GPU 10ms の間隔 40→31ms・JS 45ms で 55→46ms。GPU が軽い時は元から同じ）。
//   絵・兵の数・画質・戦の進みは同じ（一コマの中身は同じ関数で、呼ぶ場所だけが違う）。iPhone・iPad の WebKit だけ既定で入れる（パソコンは今のまま）。
//   12/24 実機（iPhone 16 Pro の Safari・六コマごとに入り切り）：間隔の中央 姉川 96→74ms・稲生 69→56ms・刀根坂 139→123ms（JS の仕事は同じ。残る 5〜10ms は画面の拍への丸め）。
//   ?k1224loop=0 で前（rAF の中）・?k1224loop=1 でどの機械でも入れる。実機の流しの比べは -autoplay の x_rt1,x_ab（六コマごとに入り切り）・切るのは x_rt0
//   （旗の名は 12/24 に替えた：始めの名 ?k1223rt は田野 b_tano.js・鳥居強右衛門 b_sune.js の前に戻す旗と同じ字だった）
const K1224LOOP_URL = /[?&]k1224loop=([01])(&|$)/.exec(location.search);
const K1224LOOP_DEF = typeof MessageChannel === 'function' && (K1224LOOP_URL ? K1224LOOP_URL[1] === '1'
  : typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('-webkit-touch-callout', 'none'));
let rtChan = null, rtPending = false;   // 口の組は丸ごと持っておく（片方だけ持つと、受ける側が片付けられる機械がある）
const k1224loopNow = () => (APX.rt != null ? !!APX.rt && typeof MessageChannel === 'function' : K1224LOOP_DEF);
function loop() {
  if (window.__memReloading) return;
  loopFrame = requestAnimationFrame(loop);
  // K1860（パソコン・長 12/30）：戦が止まっている札（稽古の目録・修了・手ほどきほか）は、マウスを捕まえたままだと釦が押せない。
  //   札を出す側を一つずつ直さず、ここ一か所で放す（軍議・陣立て・開戦の札・写真の間は放さない）。押して遊びに戻れば画面の一押しでまた捕まえる。?k1860=0 で前
  if (locked && game.paused && K1860LOCK && game.battle && !game.gungiOn && !game.deployment && !game.photo && !game.starting && !game.pendingIntro && !game.hud.introWaiting) document.exitPointerLock?.();
  if (k1224loopNow()) {
    // この拍の描画の更新（前のコマの絵を画面へ渡す所）が済んだ直後に、一コマの中身を一度だけ回す。まだ回っていない分があれば重ねて送らない
    if (!rtChan) { rtChan = new MessageChannel(); rtChan.port1.onmessage = () => { rtPending = false; if (!window.__memReloading) loopBody(); }; }
    if (!rtPending) { rtPending = true; rtChan.port2.postMessage(0); }
    return;
  }
  loopBody();
}
let freezeT = null;
function freezeDraw(b) {
  if (!freezeT) freezeT = [performance.now(), Date.now()];
  const pn = performance.now, dn = Date.now, T = freezeT[0], D = freezeT[1], pl = b.player;
  const cp = camera.position.clone(), cq = camera.quaternion.clone(), ap = pl?._f15Ap ? pl._f15Ap.clone() : null; const ap58 = pl?._f58Ap ? pl._f58Ap.clone() : null;
  performance.now = () => T; Date.now = () => D; lastDraw = T;
  try { draw(b.scene); window.__gpuOnly?.drawn(); }
  finally { performance.now = pn; Date.now = dn; camera.position.copy(cp); camera.quaternion.copy(cq); camera.updateMatrixWorld(); if (pl) { pl._f15Ap = ap; pl._f58Ap = ap58; } }
}
function loopBody() {
  globalThis.__frameNo = (globalThis.__frameNo | 0) + 1;   // 12/11 改修16：描く前の一コマ一回の仕事（world.js）が同じコマの二度目の描きで繰り返さない印
  // 読み戻し（GPU を待つ）を許すコマの印：既に読み戻したコマか、十五コマに一度（gpu_gc・soloDraw・倒れた体の形が使う）
  // 12/12 F19（見張り）：一コマの読み戻しの数の一番多いコマ（rbMaxF・その戦の時刻 rbMaxAt）と、一コマ 20 回を超えたコマの数（rbHotF）を数えるだけ（動きは変えない）。
  //   K727 の描かずの速送りで一度、捨てた得物の置き場（army_ground.js contactLitter）が 120 秒に 36,456 回読み戻した（再現せず）。量る道具（stage_prof.mjs・_f19_k727.mjs）が読む
  if (window.__gpuOnly) { const g = window.__gpuOnly; const d = g.readback - (g.rb0 | 0); if (d > (g.rbMaxF | 0)) { g.rbMaxF = d; g.rbMaxAt = globalThis.__game?.battle ? +globalThis.__game.battle.t.toFixed(1) : -1; } if (d > 20) g.rbHotF = (g.rbHotF | 0) + 1; g.frame = (g.frame | 0) + 1; g.rb0 = g.readback; g.tick(); g.sweep(); }
  // 確かめ用 x_gcnudgeN（K643）：N MB の空の ArrayBuffer を20秒ごとに作ってすぐ捨てる（触らないので本当の記憶は使わない）。
  //   WebKit の JS の片付け（古い世代の全部の片付け）が、積もった量の見積もりで早く走るかを見る
  if (APX.gcnudge && game.battle) { const now = performance.now(); if (now - (window.__gcNudgeAt || 0) > 20000) { window.__gcNudgeAt = now; try { void new ArrayBuffer(APX.gcnudge * 1048576); window.__gcNudgeN = (window.__gcNudgeN || 0) + 1; } catch (e) { window.__gcNudgeErr = String(e); } } }
  // 確かめ用：開戦から10秒、1コマの重さを window.__startFrames に記す（重いコマを探す道具。遊びには使わない）
  const _pf0 = window.__startFrames ? performance.now() : 0;
  // 待つ札と題の背景は毎秒十枚。再開・戦の切り替えではすぐ入力と絵を戻す。
  const b = game.battle;
  const waiting = document.hidden || (!b && !!game.bg) || !!(b && !game.deployment && !game.photo && (game.townShop || game.paused || game.hud.introWaiting));
  const wake = waiting !== waitingLast || b !== loopBattle;
  waitingLast = waiting; loopBattle = b;
  if (wake) capAcc = 0;   // 札を読んでいた待ち時間を、再開した戦の時間へ足さない。
  const chosenCap = fpsCapNow();
  // 戦は毎秒三十枚。毎秒十五回の煙の計算結果を、その間のコマで補間する。
  // 11/15 K314（kaito「パソコンでも合戦が重い」・全戦の根）：10/21 の煙の直しで、パソコンの戦まで毎秒三十枚に縛っていた。
  //   煙は時刻で補間するので六十枚でも同じ絵。パソコンは設定の上限（既定 60）まで描く。iPhone（MEM_TIGHT）は今まで通り三十
  // 待つ札・題・地図の間は毎秒十枚、端末がかなり熱い時は五枚（止まった絵なので見た目は同じ。熱を冷ます 10/28）
  const waitCap = backgroundHeat >= 2 ? 5 : 10;
  // 11/16 K314（kaito「パソコンでも 60fps を物差しに」）：戦の上限は携帯だけ毎秒三十枚。パソコンは六十枚まで（設定の上限があればそれ）
  const battleCap = MEM_TIGHT ? 30 : 240;   // 11/23 K637（Steam 版）：パソコンの戦も 144Hz まで（上限なし＝画面の更新の回数まで。設定の上限があればそれ）。携帯は 30 のまま
  const cap = waiting ? (chosenCap ? Math.min(chosenCap, waitCap) : waitCap) : b ? Math.min(chosenCap || battleCap, battleCap) : chosenCap;
  // パソコンは大きさの変更や再開時にすぐ描く。iPhone はその時も三十枚の間隔を守る。
  if (cap) {
    capAcc += clock.getDelta();
    // iPhone は前に描いたコマから 33.3ms 未満なら描かない。余りは下で捨て、遅れを取り戻す連続描画をしない。
    // 画面の更新（60/120Hz）の揺れで 33.2ms に来たコマを飛ばすと 50ms になる（10/21 実機：考えを止めても中央・95% が 50ms ちょうど）。4ms の余裕を持つ
    const interval = MEM_TIGHT ? (waiting ? 1 / cap : 1 / cap - 0.004) : 1 / cap - 0.002;
    if (capAcc < interval && (MEM_TIGHT || !sizeDirty && !wake)) return;
  }
  // 12/28 F76（K1226q・?f76intro=1・既定は切）：戦の始めの札（「天王寺・岡山の戦い」など・戦いを始めるの前）の間、後ろの戦場を毎秒十枚で描き続けていたので、
  //   止まった時の中で兵の立ち姿の動き・草のそよぎだけが十枚の飛び飛びで動き、札の後ろがチカチカして見えた（天王寺 PC：隣の絵どうしで 1,000〜1,800 画素が毎回変わる）。
  //   札が出てから三枚描いたら、札が閉じるまで後ろを描かない（最後の絵がそのまま残る＝一枚の絵）。大きさが変わった時（sizeDirty）だけ描き直す
  //   描かないコマは WebGL の絵が残らない（preserveDrawingBuffer 切）ので、三枚目を描いた直後に絵を写した一枚（img）をキャンバスの真上に重ね、札が閉じたら外す
  if (F76INTRO && b && game.hud.introWaiting && !game.deployment) {
    if (game._f76iImg && !sizeDirty) return;
    if ((game._f76iN | 0) >= 3) { try { draw(b.scene); sizeDirty = false; const im = game._f76iImg || document.createElement('img'); im.src = canvas.toDataURL('image/jpeg', 0.9); im.id = 'f76-intro-still'; im.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none;'; if (!im.parentNode) canvas.after(im); game._f76iImg = im; } catch (e) { game._f76iN = -99; } return; }
    game._f76iN = (game._f76iN | 0) + 1;
    document.documentElement.classList.add('f76still');   // 12/28 T11：映画の粒（post.js の #vignette.grain・半秒で跳ぶ）も札の間は止める
  } else if (game._f76iN || game._f76iImg) { game._f76iN = 0; if (game._f76iImg) { game._f76iImg.remove(); game._f76iImg = null; } document.documentElement.classList.remove('f76still'); }
  // ここから先は描くコマだけ（上限で飛ばすコマは何もしない：札の場所の測りも innerWidth の読みも配置を起こす）
  game.drawn = (game.drawn | 0) + 1;   // 描いたコマの通し番号（autoplay.js が描いたコマだけを数えるのに使う）
  // 札の場所（hudRects）は、前のコマの描画で配置が済んだ今のうちに測る（札を書き換えた後に測ると、その場で配置をやり直して重いコマになる）
  if (!isNorender()) viewSync();
  if (b && b.hud && b.hud.rt && b.hud.hudRects && !isNorender()) b.hud.hudRects();
  // 12/24 F15（道具だけの口・既定は何もしない）：window.__apx.freeze=1 の間は、戦を進めず（b.update を呼ばない＝骨の人の mixer・焼いた動きの時間・風・雨・旗の布・粒・戦の時計が止まる）、
  //   描く間だけ performance.now と Date.now を止めた時刻に留め、描いた後にカメラ（位置・向き・?f15yoke のよけの印）を描く前へ戻す。同じ状態を何度でも同じ絵で描ける（旗を切り替えて同じコマを撮る F60 の道具用）
  if (b && window.__apx?.freeze && !isNorender() && !game.deployment) { freezeDraw(b); input.endFrame(); return; }
  if (freezeT) freezeT = null;
  const elapsed = cap ? capAcc : clock.getDelta();
  const real = document.hidden ? 0 : Math.min(0.25, elapsed);
  capAcc = 0;
  if (wake || waiting || !b || game.deployment || game.photo || game.mapOpen || b.over) heatWatch.reset();
  else heatWatch.sample(elapsed);
  if (!MEM_TIGHT && pcqSample(b, elapsed, cap, !(wake || waiting || !b || game.deployment || game.photo || game.mapOpen || b.over))) resize();
  syncBackgroundHeat();
  let dt = real;
  b?.environmentSound?.sync(!game.paused && !game.photo && !game.townShop && !document.hidden && document.hasFocus());
  // 人の作り置きと絵の下ごしらえは支度中だけ。操作の輪では始めない。
  pollPad();
  touchFrame(real);
  // 城下の店の札を開いている間は、町を描かない（札が画面を覆う。電池を減らさない）
  if (document.hidden || (b && game.townShop)) { input.endFrame(); return; }
  if (b) {
    // 攻撃が当たった瞬間のわずかな溜め（ヒットストップ）。「動きを減らす」では使わない
    let stopped = 0;
    if (RMm()) game.hitstop = 0;
    else if (game.hitstop > 0) {
      // K1398（12/25）：討ち取りの止めを 0.12 秒にしても、ここの 0.07 秒の頭打ちで切れて普通の一打と差が無かった。討ち取りの一打だけ hitCap で頭を上げる
      const cap = Math.max(0.07, game.hitCap);
      stopped = Math.min(real, game.hitstop, cap);
      game.hitstop = Math.max(0, Math.min(game.hitstop, cap) - real);
      if (!game.hitstop) game.hitCap = 0;
      dt -= stopped;
    }
    // 受け流し・武将討ちの瞬間はゆっくり
    const momentSpeed = decisiveCameraSpeed(b);
    if (game.slowmo > 0) { game.slowmo -= real; if (!RMm()) dt *= Math.min(0.35, momentSpeed); }
    else dt *= momentSpeed;
    b.army.hitReactionScale = dt > 0 ? (real - stopped) / dt : 1;
    // 軍配の図を開いている間は、時がゆっくり流れる
    // 11/21 クラウド36（オンライン対戦・docs/online_cmd_cam_1121.md ①）：二人で遊ぶ時（rt.net）は、片方が図を開いても時を遅らせない（両者の時をそろえる）
    if (game.cmdMap && isGunbaiOpen() && !b.net) dt *= 0.15;
    b.world.distMul = S.drawDist;
    // 始まりの重さを測る（開戦後 10 秒だけ）：コマの update と draw を分けて計り、長いコマ（2 コマ分＝約 33ms 超）を覚える
    const measuring = b.t < 10 && window.__startFrames;
    const t_u0 = measuring ? performance.now() : 0;
    if (game.deployment) {
      if (!document.hidden) {
        // 12/18 PC の意見「真っ白になって、ずっと操作できない」：始めの紙の布陣図（全面の紙色の絵）の更新が投げると、毎コマ同じ所で投げ、
        //   紙の絵が残ったまま鍵は全部「布陣図を閉じる」に吸われて戦へ戻れなかった。投げたらその場で閉じて戦を始める。?k1218pc=0 で前の通り
        if (!k1218On()) game.deployment.update(real);
        else try { game.deployment.update(real); } catch (e) {
          console.error(e); reportBug(e.message, (e.stack || '').split('\n')[1] || '布陣図');
          const dv = game.deployment; try { dv.jump(true); } catch (e2) { try { dv.dispose?.(); } catch (e3) { /* noop */ } }
          if (game.deployment === dv) { game.deployment = null; input.clear(); restoreHeldMove(); game.hud.show(true); beginPlay(true); }
        }
      }
    }
    else if (game.photo && !game.paused) updatePhoto(real);
    else if (!game.paused && !game.hud.introWaiting && dt > 0) {
      // 毎コマ requestAnimationFrame(loop) を先に積んでから中身を進めるので、ここで一度でも投げると
      // 「次のコマでまた同じ所で投げる」が延々続き、画面は止まって見えるのに輪は回り続ける＝固まる（9/30・軍議を経た戦で見つかった）。
      // 一度つかまえたら、その場で一時停止へ落として、Esc の「この戦をやり直す」が確かに効くようにする
      try {
        // 10/31 携帯（CPU_LEAN）は 10〜20fps の間を一刻みにする。描く側が重い iPhone では更新が 24ms 未満でも一コマが 50ms を超え、
        //   更新を二度回して一コマがさらに重くなっていた（桶狭間・森部の実機 12〜15fps）。一刻みは 1/15 秒までのまま（10fps より遅い時は今までどおり二刻み）
        const spd = getSpeed(), maxSteps = stepMs > 24 || CPU_LEAN && dt <= 0.1 ? 1 : 2;
        const steps = Math.min(maxSteps, Math.max(1, Math.ceil(dt / 0.05)));
        // 一刻みは 1/15 秒まで（当たり・歩みの刻みを粗くしすぎない。余った分は戦の時がその分ゆっくり進む）
        const slice = Math.min(dt / steps, 1 / 15);
        // 走る足とカメラは実際の経過を受け取り、乱戦の計算時間に引きずられない。
        const tS0 = performance.now();
        for (let tick = 0; tick < steps; tick++) {
          for (let si = 0; si < spd && !b.disposed && game.battle === b; si++) {
            b.update(slice, input, dt / steps);
            if (!RMm() && game.hitstop > 0) break;
          }
          if (steps > 1) input.endFrame();
          if (b.disposed || b.over || game.paused || game.hud.introWaiting || game.deployment || game.battle !== b || (!RMm() && game.hitstop > 0)) break;
        }
        stepMs = (performance.now() - tS0) / steps;
        b.loopFaults = 0;
      } catch (e) {
        console.error(e);
        // 一度の誤りでは止めない。続けて五コマ投げた（同じ所で毎コマ落ちて画面が固まる）時だけ札で立て直す
        b.loopFaults = (b.loopFaults || 0) + 1;
        reportBug(e.message, (e.stack || '').split('\n')[1] || '', b.loopFaults >= 5);
      }
    }
    if (b.disposed || game.battle !== b) { input.endFrame(); return; }
    if (game.hud.introWaiting) input.clear();
    if (!game.deployment && !game.hud.introWaiting) {
      // 軍議・軍配の更新が毎コマ投げても、下の描きまで飛ばさない（画面が止まって見える固まりを防ぐ）
      try { if (b.lord) { lordFrame(b); gunbaiFrame(b, real); } else if (isGunbaiOpen()) gunbaiFrame(b, real); } catch (e) { console.error(e); if (!b.frameFault) { b.frameFault = 1; reportBug(e.message, (e.stack || '').split('\n')[1] || ''); } }
    }
    if (b.noboriFlags) for (let i = 0; i < b.noboriFlags.length; i++) b.noboriFlags[i].rotation.y = Math.sin(b.t * 1.6 + i * 1.3) * 0.18;
    const t_u1 = measuring ? performance.now() : 0;
    // norender：ここから下は「描く」ためだけの仕事（renderer.render・仕上げ・FPS計測・動的解像度）なので、まるごと飛ばす
    if (isNorender()) {
      if (measuring && t_u1 - t_u0 > 24) window.__startFrames.push({ t: +b.t.toFixed(2), upd: +(t_u1 - t_u0).toFixed(1), draw: 0, total: +(t_u1 - t_u0).toFixed(1) });
      input.endFrame(); return;
    }
    // 動的解像度は描く前に変える。描いた後に setSize すると、その一枚の絵が消えたまま画面に出て、黒いコマになっていた（10/2 に測って分かった。
    //   開戦の重いコマで細かさが下がるたびに一枚ずつ黒くなる＝携帯・iPad で「最初に黒くチカチカ」）
    // 10/24 kaito（熱）：止めた画面・大きな地図・戦の後の札の間は 3D を描かない（前の絵がそのまま残る）
    // 11/19 k365-cloud-48：軍議の間（gungiOn）も paused なので城を一度も描かず、真ん中が暗いまま・回しても絵が変わらなかった。軍議は描く
    const still3d = (game.paused && !game.photo && !game.deployment && !game.gungiOn) || (game.mapOpen && !game.cmdMap) || (b.over && !$('screen').hidden);
    if (K1606 && k1606B !== b) { k1606B = b; k1606F = renderer.info.render.frame; }
    if (!still3d || sizeDirty || wake || (K1606 && renderer.info.render.frame === k1606F)) {
      if (CPU_LEAN) tinyCull(b.scene, camera, renderer);
      draw(b.scene); sizeDirty = false;
      window.__gpuOnly?.drawn();
    }
    if (measuring) {
      const t_d1 = performance.now(), total = t_d1 - t_u0;
      if (total > 24) window.__startFrames.push({ t: +b.t.toFixed(2), upd: +(t_u1 - t_u0).toFixed(1), draw: +(t_d1 - t_u1).toFixed(1), total: +total.toFixed(1) });
    } else if (b.t >= 10 && window.__startFrames) {
      const F = window.__startFrames;
      console.info(`開戦10秒の長いこま（33ms超）：${F.length}個`, JSON.stringify(F));
      window.__startFrames = null;
    }
    frames++; fpsT += real;
    if (fpsT > 1) {
      // 出している時だけ書き換え、兵を数える（908）
      if (S.showFps) $('fps').textContent = `毎秒 ${frames} 枚 ・ 兵 ${b.army.units.filter((u) => u.alive).length} ・ 解像度 ${Math.round(resScale * 100)}%`;
      (b.fpsS ||= []).length < 900 && b.fpsS.push(frames);   // K321：一秒ごとの毎秒の枚数（count.js が戦の終わりに遅さを一行だけ送る）
      frames = 0; fpsT = 0;
    }
  }
  else if (game.bg && !$('screen').hidden && !isNorender()) {
    // タイトルの背景。図鑑・記録帳・設定などで覆われている間は一秒に 10 コマに落とす（891）
    bgAcc += real;
    const covered = !!document.getElementById('zk') || !$('tt-home');
    // 携帯（iPhone）は題の画面を毎コマ描かない：一秒に 15 コマ（題で端末が熱くなるのを抑える。kaito 10/20「端末が熱くならないように」）
    if (!covered && !(MEM_TIGHT && bgAcc < 1 / 15) || bgAcc >= 0.1 || sizeDirty) { game.bg.update(bgAcc, camera); draw(game.bg.scene); bgAcc = 0; sizeDirty = false; }
  }
  input.endFrame();
  if (_pf0 && b && b.t <= 10) { window.__startFrames.push({ t: Math.round(b.t * 100) / 100, ms: Math.round((performance.now() - _pf0) * 10) / 10, programs: renderer.info.programs ? renderer.info.programs.length : 0 }); }
}
// 触る端末（携帯・iPad）の操作：棒・丸の釦から input へ入れる
game.hud.onIntroReady = () => {
  input.clear(); input.axis = null; input.padL = input.padR = false;
  restoreHeldMove();
  const b = game.battle;
  if (b) {
    b.player.introT = 0; b.player.camShot = null; b.player.cine = null; b.player.shotZoom = 0;
    b.player.updateCamera(1, camera);
    window.dispatchEvent(new Event('risshin-battle-ready'));
  }
  if (!isTouch) requestLock();
};
initTouch({ input, game, setPause, toggleBigMap });
// 戦の画面の左の釦（音・止める・地図。kaito 11/1 D）
setupSideButtons({ game, setPause });
// 12/18 遊んだ人の声⑥「画面が白や赤になって操作できなくなる」：描きが止まる・倒れたまま札が出ない時に抜ける札（play_voice_1218.js・?v1218=0 で前）
stuckGuard(game, {
  resume: () => { const b = game.battle; if (b) { game.paused = false; input.clear(); } },
  retry: () => { const b = game.battle; if (!b) return; clearCheckpoint(b); game.G = JSON.parse(game.snapshot) || game.G; if (b.def.mapCastle && b.def.mapInfo && game.mapSnap) game.startMapBattle(b.def.mapInfo, true); else game.startBattle(b.index); },
  home: () => { const b = game.battle; if (b?.def?.town) { save(game.G); game.base(); return; } const snap = (b?.def?.mapCastle && game.mapSnap) || game.snapshot; const G0 = snap ? JSON.parse(snap) : null; if (G0 && !game.trialReturn) { game.G = G0; save(game.G); } game.homeFromBattle(); },
});
game.toggleBigMap = toggleBigMap; // 隅の小さな地図（field_map.js）を押した時も同じ道で開く
loop();
// 自動計測の鍵は出陣の再開より先に用意する。後で解くと、読み直した四戦目以降が購入案内で止まる。
const autoplayRequest = window.__autoplay || new URLSearchParams(location.search).get('autoplay');
if (autoplayRequest && (window.__autoplay || testQueryOk())) window.__autoplayUnlock = true;
const memResumed = /[?&]online=1/.test(location.search) ? false : memResume(game);   // K594：?online=1 の時は戦の途中の札より入口を先に（前の戦の札で online が読まれず何も出なかった）
// 落ちた後（?crashed=1）：同じ戦の途中の記録があれば、札なしでその段の始めから戻る（無ければ今まで通り札つきでホームへ）
let crashBack = false;
// 12/2 落ちの安全網：遊ぶ人には暗転と「つづきから」の印だけを見せ、写し（IndexedDB）を読み終えてから同じ戦のその段の頭で開き直す。
//   自動の試し遊び（device_clear32）も同じ道で続け、勝てば勝ち・落ちの回数は別に数える（autoplay.js の crashes）
if (!memResumed && window.__crashResumeId) {
  crashBack = true;
  const veil = crashVeil();
  if (window.__autoplay) window.__memResumed = { fn: 'startBattle', crash: window.__crashResumeId };
  const fail = () => { veil.remove(); window.__crashBackFail = true; game.title(); if (!window.__autoplay) setTimeout(() => crashCard(window.__crashResumeId), 1500); };
  Promise.race([cpReady, new Promise((r) => setTimeout(r, 3000))]).then(() => {
    try {
      // 11/28 kaito2 K455③：起きたばかりは記録も戦の並びも読まれておらず（BATTLES が空・game.G が null）、どの戦でも戻れず札に落ちていた。
      //   枠の記録を先に読み、その筋に戦が無ければ戦の入っている筋に合わせてから番号を引く
      try { const sv = readProgress(S.slot).game; if (sv && !game.G) game.G = sv; } catch (e) { /* 記録が読めなければ今のまま */ }
      if (!BATTLES.some((q) => q.id === window.__crashResumeId)) { const sk = Object.keys(SCENARIOS).find((k) => SCENARIOS[k].battles.some((q) => q.id === window.__crashResumeId)); if (sk && (!game.G || game.G.scenario === sk)) setScenario(sk); }
      if (!game.G && window.__autoplay) { const sk = Object.keys(SCENARIOS).find((k) => SCENARIOS[k].battles.some((q) => q.id === window.__crashResumeId)); if (sk) { const G = newGame('弥五郎', 'normal', sk); G.practice = true; game.G = G; } }
      const ci = game.G ? BATTLES.findIndex((q) => q.id === window.__crashResumeId) : -1;
      console.warn('[つづき] 写し', ci, JSON.stringify(readCheckpoint() && { bid: readCheckpoint().bid, step: readCheckpoint().step, t0: readCheckpoint().t0 }), !!game.G);
      // 12/04 クラウドせ（AA の実機の流しで u10 尻垂坂・岩村が「支度が終わらない」）：段の記録（既定は開戦30秒から）を書く前に落ちると、
      //   戻る先が無いとして題へ落とし、自動の流しも遊ぶ人もその戦をやり直せなかった。記録が無くても同じ戦を最初から札なしで開き直す
      //   （落ちる輪は上の「十五分に三度」で止まる）。全戦共通
      if (ci >= 0) {
        window.__crashAuto = window.__crashResumeId; const G0 = game.G; game.title();
        setTimeout(() => { if (!game.G) game.G = G0; game.startBattle(ci); veil.until(() => game.battle?.army && (document.getElementById('loading')?.hidden ?? true) || !!document.querySelector('#loading .ld-stall, #loading.failed, dialog.battle-resume, #ld-story [data-go]:not([hidden])')); }, 300);   // 12/04 K727 F24：止まりの札・失敗の札・人の答えを待つ札が出たら、幕で隠さない（veil.until の条件）
      } else fail();
    } catch (e) { fail(); }
  });
}
// 暗転と「つづきから」の印（字はこの四文字だけ。戦が始まるか十五秒で消える。押しても消える）
//   12/20 遊んだ人の声 S9：押せないまま一分残り、「つづきから」を押しても画面を押しても何も起きなかった。裏の支度の札を見せる
function crashVeil() {
  const el = document.createElement('div');
  el.id = 'crash-veil'; el.setAttribute('role', 'status');
  el.style.cssText = 'position:fixed;inset:0;z-index:99990;background:#000;display:flex;align-items:flex-end;justify-content:flex-end;padding:0 24px 20px 0;color:var(--iro-washi,#e8dcc0);font:600 16px/1.4 var(--iro-ji,) serif;letter-spacing:.2em;cursor:pointer;transition:opacity .6s';
  el.textContent = 'つづきから';
  el.addEventListener('pointerdown', () => off(), { once: true });
  document.body.appendChild(el);
  let t0 = performance.now();
  const off = () => { el.style.opacity = '0'; el.style.pointerEvents = 'none'; setTimeout(() => el.remove(), 700); };
  return {
    remove: () => el.remove(),
    until(ok) { t0 = performance.now(); const tick = () => { if (!el.isConnected) return; if (performance.now() - t0 > 15000 || ok()) return off(); setTimeout(tick, 250); }; tick(); },
  };
}
if (!memResumed && !crashBack) game.title();
// K317 一騎打ちのオンライン：?duel=host か ?duel=join&room= の時だけ読む（ソロは読まない）
// K580 オンライン対戦と登用（12/1）：人の入口はホームの［武将登用］［オンライン対戦］（hubOpts）。?online=1 は試しの入口（tools/online_flow.mjs）として残す
if (!memResumed && /[?&]online=1/.test(location.search)) import('./online/index.js').then((m) => m.bootOnline(game)).catch((e) => { window.__onlineErr = String((e && e.stack) || e); });
if (!memResumed && /[?&]duel=(host|join)/.test(location.search)) import('./net_duel.js').then((m) => m.bootDuel(game)).catch((e) => { window.__duelErr = String((e && e.stack) || e); });
// 共有の入口は新しい練習だけ。保存の読み直し・上書き・削除はしない。
const shared = !memResumed && sharedBattle(location.search, [...BATTLE_IDS, ...TEST_BATTLE_IDS, ...TOYOTOMI_LINE.map((x) => x.id), ...TOKUGAWA_LINE.map((x) => x.id)]);   // 11/13 K017：豊臣編・徳川編の戦（天王寺など）も ?sen=<id> で入れる
if (shared) {
  const G = newGame('弥五郎', 'normal', shared.scenario);
  G.practice = true;
  // 保存の時代と尾張の戦の並びをそろえてから、番号を引く。
  game.G = G;
  const i = BATTLES.findIndex((b) => b.id === shared.id);
  if (i >= 0) {
    G.battle = i; game.bg = null;
    game.trialReturn = 'hub';
    game.story(i);
  }
}
// K740 友達の招き：?invite=<招いた人の ID>&battle=<戦の id> で開いた人は、その戦の札（戦いを始める・友達を招待する）まで案内する。
//   保存には触らない（?sen= と同じ新しい練習）。札の［友達を招待する］は招いた人の ID を入れた札になる
const inviteQ = !memResumed && !shared && !crashBack ? new URLSearchParams(location.search) : null;
if (inviteQ?.get('invite') && inviteQ.get('battle')) {
  window.__inviteFrom = String(inviteQ.get('invite')).normalize('NFKC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
  const bid = inviteQ.get('battle'), scn = Object.keys(SCENARIOS).find((k) => SCENARIOS[k].battles.some((q) => q.id === bid && q.ready !== false));
  if (scn) {
    try {
      const saved = readProgress(S.slot).game;
      const G = newGame(saved?.name || '弥五郎', 'normal', scn); G.practice = true;
      game.G = G; game.bg = null; game.trialReturn = 'hub';
      game.hub();
      const r = pickRows(G).rows.find((x) => x.b.id === bid);
      if (r && !(r.pay && !r.soon)) preCard(G, game, game.hubOpts(), r);
      else pickScreen(G, game, game.hubOpts());
    } catch (e) { window.__inviteErr = String((e && e.stack) || e); }
  }
}
// K836 待合の招き：?lobby=<部屋の番号>&battle=<戦の id> で開いた人は、その部屋の待合へ直に入る（練習の新しい遊び・保存には触らない）
if (inviteQ && /^[A-Za-z0-9]{4}$/.test(inviteQ.get('lobby') || '')) {
  try {
    const bid = inviteQ.get('battle') || '', scn = Object.keys(SCENARIOS).find((k) => SCENARIOS[k].battles.some((q) => q.id === bid && q.ready !== false)) || 'oda';
    const saved = readProgress(S.slot).game;
    const G = newGame(saved?.name || '弥五郎', 'normal', scn); G.practice = true;
    game.G = G; game.bg = null; game.trialReturn = 'hub';
    game.hub();
    const i = Math.max(0, BATTLES.findIndex((b) => b.id === bid));
    import('./net_lobby.js').then((m) => m.openLobby({ battle: { id: BATTLES[i]?.id, name: BATTLES[i]?.name, index: i }, code: inviteQ.get('lobby'), G, indexOf: (id) => BATTLES.findIndex((x) => x.id === id), start: (j, coop) => { window.__coop = coop; game.startBattle(j); }, back: () => game.hub() })).catch((e) => { window.__lobbyErr = String((e && e.stack) || e); });
  } catch (e) { window.__lobbyErr = String((e && e.stack) || e); }
}
// K374 実機の見回り：?sen=<戦>&t=<秒>（12/31 K1996：&dan=<段> でその段まで）なら、戦が始まってから t 秒まで早送りして渡す（jump_to.js。t が無ければ読まない）
if (shared && /[?&](t|dan)=\d/.test(location.search)) import('./jump_to.js').then((m) => { const q = new URLSearchParams(location.search); m.run(game, Number(q.get('t')) || 0, q.has('dan') ? Number(q.get('dan')) : null); }).catch((e) => { window.__jumpErr = String((e && e.stack) || e); });
try { window.__bootDone && window.__bootDone(); } catch (e) { /* 題までの札（index.html）が無ければよい */ }
// 12/28 T3：題とホームで手が空いている間に、描き方を先に組ませる（?t3saki=1・既定は切・saki_gumi.js）。戦と城下の間、支度の組み立てから後は頼まない（素材を読んでいる間は GPU が空くので頼む）
// 12/29 s9（docs/specs/s9_bisect_1229.md・?s9saki=0 で前）：出陣の読み込みの札が出ている間は、素材の段でも頼まない。実機の流し（-autoplay）は題を 0.6 秒で抜けるので、
//   先組みの全部が「人と鎧と武器」の素材の読みと重なっていた（箱の数：素材の段に組んだ描き方 前 0 本→先組みあり 40 本・文 2.0MB）。頼むのは題とホームの間だけに戻す
const S9SAKI = !/[?&]s9saki=0(&|$)/.test(location.search);
if (SAKI && !isNorender()) sakiStart(renderer, () => !!game.battle || (!$('loading').hidden && (S9SAKI || !['defs', 'assets', undefined].includes(window.__loadTimes?.phase))));
// 開発者向け：?debug で常にFPSを出し、戦へ直接飛べる。?bot で自動テストプレイ
if (/[?&]debug/.test(location.search)) {
  S.showFps = true; game.hud.applySettings();
  const d = document.createElement('div');
  d.className = 'debugbar';
  d.innerHTML = '<b>開発用の戦選び</b>' + Object.entries(SCENARIOS).map(([k, sc]) => sc.battles.map((bb, i) => `<button data-dbg="${i}" data-scn="${k}">${bb.name}</button>`).join('')).join('');
  document.body.appendChild(d);
  d.querySelectorAll('[data-dbg]').forEach((btn) => btn.onclick = () => {
    const i = +btn.dataset.dbg;
    const G = newGame('弥五郎', 'normal', btn.dataset.scn); G.practice = true; G.rank = [0, 1, 2][i]; G.merit = [0, 95, 200][i]; G.aijirushi = 'maru';
    if (i === 2) G.owned.push('katana');
    game.G = G; initAudio(); game.startBattle(i);
  });
}
if (/[?&]bot/.test(location.search)) import('./playbot.js').then((m) => m.run(game));
// 端末の毎晩の自動プレイ（iOS の起動引数 -autoplay、または ?autoplay=id,id）。遊ぶ時だけ読む
// 12/27 立身（docs/specs/device_gap_1227.md (a)）：題から続けて遊ぶ通し。-autoplay x_chain4（今の包みのまま）・window.__chainplay（-chainplay を足した包み）・?chainplay=4（試しの道具の許す所）。
//   この型の時は戦の名の並び（run）を走らせない。無い時は何も読まない（遊ぶ人の重さ 0）
const chainRequest = window.__chainplay || APX.chain || (testQueryOk() && new URLSearchParams(location.search).get('chainplay'));
if (chainRequest) { const q = new URLSearchParams(location.search); import('./autoplay.js').then((m) => m.chain(game, { n: +(APX.chain > 1 ? APX.chain : chainRequest) || 4, sec: APX.chainsec ?? +(q.get('chainsec') || 0), bgSec: q.has('chainbg') ? +q.get('chainbg') : undefined })).catch((e) => console.warn('続けて遊ぶ通しで止まりました。', e && e.stack || e)); }
else if (autoplayRequest) { if (APX.sec) window.__autoplaySec = APX.sec; import('./autoplay.js').then((m) => m.run(game, String(autoplayRequest).split(',').filter((w) => w && !/^x_/.test(w) && w !== 'tight'))).catch((e) => console.warn('自動の試し遊びで止まりました。', e && e.stack || e)); }
// 1/02 ?shop_map=map / fuda / mise（既定は切・docs/specs/shop_map_0102.md）：章を地図で解禁する形の絵を、開いてすぐ見せる。旗が無ければ何も読まない
if (/[?&]shop_map=(map|fuda|mise)(&|$)/.test(location.search)) import('./shop_map.js').then((m) => m.boot()).catch(() => {});
