// 12/12 クラウドし（重さ・本能寺の「prototype chain changed」の最適化の取り消しの山）：
//   戦の途中で、戦（rt）・軍（army）・地形（world）・本人（player）・戦の印（flags）に初めての持ち物（例 army.fenceGapN・rt._warF）が足されるたび、
//   その物の形（V8 の map）が変わり、形が変わらない前提で組んだ関数（humansStep・units.update など 40〜190）が一度に最適化を取り消されていた
//   （--log-maps --log-deopt で本能寺 150秒の通しの取り消しの山 276 のうち多くがこの持ち物の足し）。
//   開戦の時に、後から足される持ち物を先に undefined で置いて形を決めておく（値の意味は変えない：無い物と undefined は同じに読む所だけ）。
//   ?k1212ss=0 で前（置かない）。表は本能寺の通しの記録から取った（ほかの戦も同じ部品の持ち物が多い）。
const OFF = typeof location !== 'undefined' && /[?&]k1212ss=0\b/.test(location.search);
const RT = ['_distantProjection', '_gsS', '_openStep', '_head', 'soldierScanT', '_cntMax', 'lastMainDone', 'loopFaults', '_scT', '_scUnits', '_scUnitN', '_scList', '_fcList', '_fcT', '_aoResT', '_aoPeak', 'goalsDoneT', '_fcDone', '_fcDoneList', '_warpBtn', '_dangerScan', '_dangerSeen', '_dangerPeak', '_cpStartNext', '_cpStartN', 'warpOk', '_terrainHints', '_warF', '_farNames', '_fjStay', '_autoTalkId', '_pfScripted', 'encSayT', 'voiceRecent', '_fsNear', 'missionFightAt', '_acFight', 'meritFirstSpear', 'openSaid', '_stockSaid', 'meritKills', '_noticeAt', 'botSurviveUntil', '_botBackPoint', '_botEscapeStep', '_botEscapeAt', '_botEscapeX', '_botEscapeZ', '_botEscapeFromX', '_botEscapeFromZ', '_botEscapeWalk', '_botEscapeAxis', 'lastSoldierCall', 'soldierKeyT', 'soldierCallT', 'soldierRecent'];
const ARMY = ['groundPhase', '_pTrail', '_horseWay', '_hatScanI', '_nearCountWork', '_retinue', '_hoofVeilReset', '_hoofVeilN', 'solidGapN', '_k153Leavers', '_k1341LeaversA', '_shedN', '_honnoFreeSolids', '_qTop', '_qTopS', 'fenceGapN', '_despShoutAt', '_hbFrame', '_hbSrc', '_hbN', '_hbWalls', '_rushArea', 'playerSafeA', '_playerFree', '_k708R', 'sndBunch', '_contactDustAt', 'k708', '_nearPools', 'hitFxS'];
const WORLD = ['lodList', 'armies', 'lodCopyBudget', 'lodBudget', 'armyView', 'lodCursor', 'yieldWork'];
// 本人：updateCamera・takeDamage は元（型）の手を自分の持ち物に写して置く（戦が差し替えても形が変わらない）
const PLAYER = ['_gtSide', 'bajouDy', 'stepSoundName', 'stepSoundSince', 'stepSoundRest', 'stepSoundLast', 'rideWhySaid', 'closeFpNeed', 'closeFpT', 'fpRoll', 'fenceT', 'nearFence', 'fenceLift', 'closeFpOut', 'k15soft', 'flagCoverPoint', 'allyBetweenHit', 'allyBetweenX', 'allyBetweenZ', 'allyBetweenDistance', 'botStrikeUntil', 'botStrikeFoe', 'phoneSw', 'pressGrd', '_ringFightT', 'pendDir', 'swingImpact', '_spearBlood'];
const PLAYER_FN = ['updateCamera', 'takeDamage'];
const FLAGS = {
  honnoji: ['_msDone', 'burnWait', 'zenyaWarmed', 'zenyaWarmUntil', 'nohStage', 'nohDecks', 'nohOff', 'nohSkip', 'zenyaFuton', 'zenyaDone', 'warOnDone', 'morningWomen', 'templeCourtiers', 'k22', 'honQuiet', 'aheadPts', 'aheadT', 'aheadRes', 'honnoPressureAt', 'looseFlagAt', 'looseFlagPos', 'hrT', 'streetRsvAt', 'hnFwAt', '_hfc', 'rescuePh', 'blazeScan', '_fj', '_fjPer', '_plDrv', '_fjNext', '_smT', '_lsT', '_atT', '_ipT', '_kykT', 'kyParked', '_ff', '_dr', '_enT', '_stlT', '_rgT', '_fjFlT', '_encS', '_fjPendT', '_fjPend', '_fjLateT', '_fjLate', '_fjMvT', '_fjAdvT', '_dReal', '_nbG', 'stRefAt', 'stRef5', 'stRefT', '_fjLight', '_nbF', '_lsF', '_lsFt', 'hsPa', 'hsRows', '_lsC', '_lsCt', 'aheadFar', '_fjFreeT', '_sfDbg', 'hintAtk', 'lostB', 'allyLiveAt', 'allyLiveNow'],
};
function seed(o, keys) {
  if (!o || typeof o !== 'object' || Object.isFrozen(o) || !Object.isExtensible(o)) return 0;
  let n = 0;
  for (const k of keys) if (!(k in o)) { o[k] = undefined; n++; }
  return n;
}
export function seedBattleShapes(rt) {
  if (OFF || !rt || rt._shapeSeeded) return 0;
  rt._shapeSeeded = true;
  let n = 0;
  try {
    n += seed(rt, RT);
    n += seed(rt.army, ARMY);
    n += seed(rt.world, WORLD);
    const p = rt.player;
    n += seed(p, PLAYER);
    if (p && Object.isExtensible(p)) for (const k of PLAYER_FN) if (!Object.prototype.hasOwnProperty.call(p, k) && typeof p[k] === 'function') { p[k] = p[k]; n++; }
    const id = rt.def?.id;
    if (id && FLAGS[id]) n += seed(rt.flags, FLAGS[id]);
  } catch (e) { console.error(e); }
  return n;
}
