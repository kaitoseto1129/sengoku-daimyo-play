// 12/16 クラウドせ（重さ全戦共通・桶狭間 okehazama〔実機 16.5fps〕・クラウドわ 03 UTC の【未】）：戦（Battle）・軍（Army）・本人（Player）の
//   三つの物が V8 の辞書の形（戦と軍はクラウドわの obj_shape.js が同じ時に揃えたので、ここは本人だけ）（遅い読み）だった（HasFastProperties：桶狭間・稲生とも三つとも偽。持ち物は開戦で 230〜290・百秒で 283〜310）。
//   作りの中で this.x = … を一つずつ三百近く足すと、作りの外の置き場が百二十八を越えた所で辞書へ落ちる。隊（units_group.js GroupShape）と
//   同じく、桶狭間と稲生の百秒で付いた名（原型 prototype にある名は外す）を class の欄として先に持たせ、作りの時に一度で揃った形にする。
//   値は前と同じ（欄は undefined で始まり、作りと戦の中で前と同じ値が入る。'in'・Object.keys でこの三つを見る所は無い）。?k1216os=0 で前
//   稲生（b_inou_1109.js・b_inou_spec.js）は firstBattle を後から getter に掛け替えていて、それで辞書へ落ちた（ある持ち物を値から getter へ替えると
//   V8 は必ず辞書にする）。firstBattle は Battle の原型の getter（_fb と _fbIntro・battle.js）にし、稲生は _fbIntro を立てるだけにした。
//   名は prototype/tools/_se_objshape.mjs の KEYS で取り直せる（ここに無い名は今まで通り後から足される）。
export const K1216OS = !(typeof location !== 'undefined' && /[?&]k1216os=0\b/.test(location.search));
class PlayerShape0 {
  rt; G; group; sightHat; u; hasKatana; spearMesh; slashN; swordMesh; hasGun; hasBow; gunMesh; bowMesh; gunLoaded; gunAmmo; bowAmmo; gunReload;
  aiming; aimK; aimHoldT; gunTrigger; gunRelease; reloadPose; meleePose; rangedPose; rangedGround; rangedDir; shot; draw; headSeen; maxSta; sta;
  treatmentLeft; treatmentNext; treating; treatmentCloth; treatmentCheckT; bleedHelpAt; treatmentReady; treatmentPoint; recentHits; def; yaw; pitch;
  weapon; startGun; startSword; guard; guardT; guardBroken; counterT; dodgeT; iframe; combo; comboT; cd; buffer; pending; rallyCd; staDelay; running;
  vel; camPos; camInit; fpK; nearAllyHid; nearAllyMats; nearSpearScales; nearSpearCache; nearAllyMatCache; nearAllyCam; nearSelfFadePart;
  nearAllyVisit; nearAllyFadePart; nearFlagFadePart; eyeOff; bobT; liveWarmPrep; inCombatT; cmdOpen; cmdOpenT; selGroup; lock; zoom; shoulder; shake;
  stepT; aimed; inRange; chargeT; guardOn; sdx; sdy; lookIdle; D; heavy; spearCd; jumonji; movedAcc; step; canRide; rideWhy; mayRide; footOnly;
  mounted; hspd; horseName; horseSpeed; horseMax; horseHp; hfat; maxBreath; breath; yariResist; horse; ownedHorse; loose; camRayQueue; camRayCursor;
  camContact; camContactI; camRayCount; _cbDir; camAllScan; camAllT; camSceneCount; blockAll; camNearT; camScanI; camNearFrom; camSph; camScanFrom;
  camScanReach; camScanList; camScanFrame; blockers; camNearReach; introT; camShot; cine; shotZoom; camCameraFrame; camRaySlot; cameraTarget;
  downCamReady; meleeDustT; dustBusy; galHud; warT; cavRumble; cavShake; _warScene; foeSet; swayClock; swayY; swayP; towerFP; elevCut; camH; camR;
  closeFpK; closeFp; camFixed; camPush; camLean; neckV; fieldViewK; lookTilt; frameT; cameraFoeWork; foeN; foeNear; foeYaw; rearFoeYaw; closeFoeYaw;
  camTY; duelHK; gallopK; camDist; fovWant; terrK; terrY; camLowY; camRise; occK; occInT; camWY; overT; overGoal; overK; allyLift; drawCamD;
  roomFpBlend; fpWallYaw; fpWallT; upFrameK; riderLiftT; riderLift; selfShift; killFeelT; killKickT; killKickS; _feelKN; _feelKT; _feelCheerT; drawRd; drawInto; slabOverK; nearFlagEnemy; flagCoverPoint;
  nearAllyGoal; nearAllyGoalRadius2; _liveGrp; time; comboHitT; hitChain; wheelAcc; showSquad; radial; radialKeyboard; tabT; closeT; mountT; callO;
  takeO; ladderO; ladderDownO; inX; inZ; idleIn; autoLead; guardOffT; dblRun; breathRest; pushT; canterT; rideGround; hTurnV; surge; blockedWalkT;
  rideDrive; strideHz; gaitPh; tellBest; tellLead; tellS; bowHold; bowTrigger; charging; chargeCue; trail; rangeAt; rangeHeading; rangeWeapon;
  rangeKind; rangeCue; rangeCueTarget; _structTarget; aimT; _aeDir; _aeV; lowHpWarned; pickT; treatmentNearFlag; weaponMask; weapons; reachT; _gtSide;
  stepSoundName; stepSoundSince; stepSoundRest; stepSoundLast; rideWhySaid; closeFpNeed; closeFpT; fpRoll; fenceT; nearFence; fenceLift; closeFpOut;
  k15soft; allyBetweenHit; allyBetweenX; allyBetweenZ; allyBetweenDistance; botStrikeUntil; botStrikeFoe; phoneSw; pressGrd; _ringFightT; pendDir;
  swingImpact; _spearBlood; _roadGoal; _gtPos; _gtGoal; _gtStuckT; _gtDetourT; _botGoToT; _botGoToYaw; travelH; strideN; parT; rideYieldX; rideYieldZ;
  rideYieldSpeed; spareDone; ray; camHits; dread; lastHit; fovKick; helpBarkT; bandaged; runRest; atkSlow; _crowdC; meleeAssistStep; pickSrc;
  pickBowSrc; _f15box; stepBeat; tellActive; tellPractice; tellDur; tellT; meleePool; meleePoolAt; meleeGraceUntil; staggerT; assistImpact; lunge;
  assist; stickTo; stickT; flashT; cameraTargetReleased; cameraTargetT; mobWarnT; heavyHitT; knockT; topT; topAt; topGoal; _topCam;
}
export const PlayerShape = K1216OS ? PlayerShape0 : class {};
