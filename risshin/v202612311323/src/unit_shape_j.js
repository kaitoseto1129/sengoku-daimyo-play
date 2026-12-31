// 12/24 Kaito perf22（重さ・全戦共通）：兵（Unit）の入れ物の形。iPhone の JS の機械（JavaScriptCore＝JSC）で兵の字の読みが遅かったのを直す。
//   このファイルは道具 prototype/tools/gen_unit_shape_j.mjs が作る（手で直さない。字を足す時は unit_shape.js に足して道具を流す）。
//   訳：兵の入れ物は字を約 990 個先に置いている（unit_shape.js UnitShape4）。JSC は一つの入れ物の字が 512 個を超えると、その入れ物を「辞書の形」
//   （一人ずつ別の形）へ落とす。兵の字を読む所はどこも「形が多すぎる」遅い読みになり、シミュレータの Safari で測って一回 約 8ns（字の少ない同じ形の入れ物は 約 1.8ns）。
//   兵の字の読み書きは一人一コマ 約 1,160 回（六戦の平均・兵 160 人で一コマ 約 19 万回）なので、兵の更新のあちこちに薄く乗っていた。
//   直し：読み書きの多い字 409 個だけを兵の入れ物に直に置き（512 個の下＝全員が同じ形のまま）、残りの 1070 個は兵ごとの置き場（cA$・cB$・cC$・cD$＝これも全員が同じ形）へ移して、
//   兵の型の元（prototype）の読み書きの口（get／set）から読む。u.字 の読み・書き・値は前と同じ（残りの字の読み書きは全体の 1.2%）。
//   前と違うのは、置き場へ移した字が兵の Object.keys(u)・hasOwnProperty に出ず、兵の自分の字に置き場（cA$・cB$・cC$・cD$・cX$）が増える事だけ。
//   兵の自分の字をたどる所は二つ：やり直しの写し（battle_retry.js＝置き場も中身ごと写して戻る）と、退場した兵の手放し（unit_shed.js＝置き場の中も同じに手放す）。
//   先置きの表に無く遊びの途中で足される字（戦ごとの字が多い・414 個＝tools/unit_late_keys.json）も先に置く：足す順が兵ごとに違うと形が割れ、読む所がまた遅くなるため。
//   delete・in・hasOwn で名指しされる字は「有る・無い」の答えが変わるので先に置かず、今までどおり足される。
//   元の表の字のうち delete・in で名指しされる字と、写しが名指しで外す字は直に置く（道具が拾う）。確かめは docs/status/perf_1211.md の 12/24 夜の節
//   入れる所は units_group.js の K1224US（既定で入り・Chrome（V8）も同じ形）。?k1224us=0 で前
import { UnitShape4 } from './unit_shape.js';
class UnitColdA {
  standardFlagMat; standardFlagFaded; bodyHeight; shadowSelected; shSet; _besideN; _shooterN; _fbT; stanceLean; _groundXZ; fear; _bornT; _gT; _fwT;
  _fwOn; _hp0; _hpw; detailSenseAt; qualityPoint; lace; mon; flagShape; hatColor; _farApp; qualityMemberOrder; _r3dSeen; _farSepT; flightLookYaw;
  braceInterrupted; _flankFoes; _rvP; shNearLook; _inaTrap; mudWalk; _fsOn; _inouSignX; _inouSignY; _inouSignZ; _townWay; _flightX; _flightZ; _flightSpeed;
  _despT; _slopeDetour; _idleSenseAt; _idleFoe; _rcv; hat; spW; spr; _calmChkT; _calmFoe; _wadeAt; _wcW; nextSupply; gunRainCover;
  gunAmmo; evLookX; evLookZ; evLookCd; _sigOff; _afT; _farSolidT; _poseFrontAt; _poseFront; cloth; shSmokeSeen; watchT; _seeAt; _seeX;
  _seeZ; _seeY; _seeTX; _seeTZ; _seeTY; cvTarget; _sgStill; civilianCombatUntil; _crowdD; _braceTarget; _braceCheckAt; _braceBlocked; _fsSeen; gunK;
  gpr; gunLeft; supp; _trenchT; _trench; officerGuardSlot; lastMeleeKind; _closeChkT; _closeT; crowdSkip; crowdSkipT; lookFace; lookAgainAt; _blkStreak;
  _k2Flag; woundSource; armWound; torsoWound; headWound; lastHit; _bk; _stdMove; flagScale; swFrom; swp; _kw; _kwPart; _kwSpear;
  fallAxis; killedAt; corpseKey; deathKneel; _ipk; _ipParent; _flagSx0; groundKit; sayaPh; pauseT; _retGuardHp; feedbackStepT; horseHp; horseMax;
  _horseHpFor; rideFix; fallenLookX; fallenLookZ; fallenLookCd; backFace; sayaCalm; nearCounts; _selfSpace; receivedSignal; stain; walkPoint; shStage; qIdle;
  aimOk; lastKneelT; _hgW; sayaT; _alvSeen; _gunShockAt; _gwT; _yieldX; _yieldZ; _awayChkT; _inabaWay; _hjSpot; _hjMouth; _hjInner;
  _hjLord; _shFp; _shFpHp; contactHigh; contactSide; duckT; _yieldWant; lethalBackAt; _roomScanPass; _roomScanResult; gunPowderWet; rangedBack; spreadT; hidBlk;
  gunShotAt; reloadPose; horseBattle; horseStam; lineBlk; lineFar; salvoAt; _wetN; _kfMat; officerPoint; _farOrd; waterBodyElapsed; waterBodyT; waterBody;
  _tkPg; _bsT; _usT; _fsT; _tanoWay; _vrk; _tkOteStuck; _tkWp; _tkBes; _tkGate; sode; _inaShk; _cfx; _usP;
  _tkSpL; _k153Parts; groundShade; _shNear; _nearSignDanger; _nearSignLarge; _nearSignOn; _nearSignScore; _nearSignX; _nearSignY; _rsvStill; _stl; _d14Hp; tkAllyQ;
  _tkKs; _focusPoint; horseFearAt; _columnWay; _hurtSndT; _humanBuildMs; _k1295T; _k1295N; _fsNearAt; _fsNearSeen; _humDropT; _k63Src; __trampleT; _allySignAt;
  _allySignSeen; _farSide; _farSideA; _farTryAt; _farGapW; _kyParent; _kyk; coverUntil; _farEsc; _despShoutT; efudaKey; efudaLook; _groundRecovery; _inabaScarp;
  _shrunk; coveredUntil; _heft; _heftU; _heftW; pullUntil; kills; _innerRank; _fh; _fhK; _fhT; _sqBest; _sqBestT; _sqRun0;
  playerHelpSide; playerHelpUntil; _k153D; _horseDt; _hsv; _hsvN; _dripD; _dripGap; playerQueueA; playerQueueR; roster; _pAimT; lineSide; lineStepT;
  _k153Yield; _fsFamN;
}
class UnitColdB {
  _fsFamous; cheerT; escortT; lastStagT; chargeCd; _ndHp; _ndT; _wallStuckT; noRetinue; rescueUntil; weapon; _retD; _retLeft; _trampleAt;
  lineSeekT; _homeProbe; aloneFearAt; _hoofMudAt; standard; _chargeWait; _footMudAt; _fleeSt; subBack; subGraceT; woundedWarned; cv; cvT; _retHp;
  _crowdChkAt; _crowded; chargeT; swAk; swK0; dismountLeft; bowBack; rearClear; rearSenseAt; bowDraw; bowPh; bowR; bpr; yariPressure;
  yariPressureT; _loneT; _loneTo; arrowAmmo; _fsNameD; _fsNameSeen; _retExtra; _mc; _mcAt; _loneHome; cvPoint; cvResult; _hjAlert; cvDir;
  _trailP; _trailT; _farEscAt; _inabaFightWay; _k7Re; fleeT; escapeCheckAt; escapeThreat; rt; rushUntil; _cvHome; _cvHomeAt; _flagSpace; _ringP;
  _farPin; bowElev; _gpS; samaSeekT; autoHorse; _k63T; _ownHorse; _rode; remountFoe; remountFoeAt; remountTo; chiefX; chiefZ; chiefSampleAt;
  chiefSteps; _waitPt; _sideW; _fsD; routFearAt; swN789; _steadyHead; _ugT; _waitGuardsT; _retLone; _mkT; _pickChkT; _pickT; playerHitUntil;
  rearParryUntil; rearWarned; _fsNameKnown; shotWarnUntil; lethalCrouch; oGuardG; cornerFoe; officerHeavyT; _k708Sure; remountSenseAt; nakaLevel; _fsx; _fsz; goneAt;
  tkIn; kisha789; haori; horo; stdLean; real; _fjLeader; _lsNoFlag; _hoofVeilAt; _trDustT; annT; announced; battleNamed; dismounted;
  meritHearers; nameUntil; duelDone; duelOpponent; aimWarnT; _k06Seat; _retCallT; _remountWant; officer; helm; _k714F; _k714T; kote; menpo;
  spearTry; _gateFactor; _oldRe; _chief; sideTry; _talkFace; kogashira; _mkT2; _run0; cornerUntil; bushoFightT; captured; k786Saw; heroReach;
  heroWaitS; kosode; kosodeCol; tkDetour; _fewBackT; _k466c; _inabaStk; _rideChkT; _rideFoe; _taikoTaken; backDone; backT; ksPoint; ksResult;
  squadRallyCheck; officerBackUntil; officerSaved; hoovesAt; keepInvuln; lastTech; tech; isTomo; sinkT; sinkY; _lgFrom; _lgJoinT; _lgJoined; _lgMoved;
  _stdChase; _tkBsN; _tkBsT; callT; _towerTop; dirt; facing; fitT; fpk; fuku; hachi; hero9; kbBowl; kbLac;
  keb; lacquer; left; mayRide; menpoStyle; mobbed; onGunResult; playerFightAt; pole; saya; shu; spearLook; tier; trim;
  u_dodging; weaponExtra; hitIncoming; hitKind; hitPart; _carryAt; _carryFoe; hitArmor; hitHorse; rearGraceUntil; rearWarnExpires; _k808T; allyOk; chiefNext;
  _k466H; cmdRideT; cmdSide; marchDeco; _mwL; _mwS; _noHurtLast; _noHurtN; _noHurtT; isUma; playerHitCap; _k708Again; _refuseGraceT; killAnnounced;
  killCryT; lastStand; _fightMid; _loopPoint; _tkRunnerFoot; _tkStuckP; _yariFlinch; appearance; backSayT; faction; heroDmg; heroHitAt; loopSide; loopT;
  tkCut; waterBodyLevel; _guideWayWant; _cvKeep; jinchuCheckT; noFlee; nanori; attackWarnAt; attackWarnLast; _warnFreeFor; spearStagT; heroWaitT; stepBackT; _fieldWay;
  _strayP; _strayN;
}
class UnitColdC {
  _asPt; _thPx; _thPy; _thPz; _thCx; _thCy; _thCz; honnoCloth; obi; skin; doorT; doorPt; _fbWant; _fbFace;
  _fbSpd; _fbDid; honnoExpression; _k452T; _k452X; _k452Z; _k452N; _zenyaKind; _zenyaVis; forceSpd; honnoLossCounted; honnoRest; _gotenOut; _tdefPrev;
  _tdefHighPrev; parkView; parkHid; _colupDone; _f51k; _hatL; _hatK; _tkFw; yariOpenUntil; _tkNoTg; _tkNoTgT; reliefPoint; reliefX; reliefZ;
  reliefUntil; reliefAgainAt; reliefOrder; groundFlag; _pu; groundDrawCost; _okeWay; _hidMoved; _yrBack; okeHitHp; okeDamageUntil; okeHitUntil; okeBlockUntil; _yrS;
  _okeD2; _edgeIn; guardCd; lordHome; _okeStageWay; umaLean; _recov; k786cut; deathType; _n10; motionContact; motionBodySpace; near10; _shParent;
  _btIn; perchVat; tower; yoseShield; footOnly; shR0At; shR0Blocked; shInAt; shInBlocked; hpFloor; anchorPos; _k153Leave; _fieldWant; _huX;
  _huZ; _huI; _huA; _huNo; _huGo; _hu; _huSt; _mkPlayerD; _mkKey; _mkWaiting; _mkWait; _mkRun0; _ikWoT; _swFl;
  _daiOutWay; _tnFadeAt; _ttSt; _shini; _shiniFloor; _shiniMou; _shiniRear; _shiniHp; _shiniHpT; _shiniBackT; _shiniCd; _f12fb; _k390d; _fwQ;
  _skF; _fenceWay; _lsRare; _k11Wu; _inMoat; _k11Born; _k11tnp; _ramWay; _sanadaFollow; _sanadaStep; _sdSh; _spF; _spStep; _twOff;
  _swWh; _ysAt; _mk13T; dead; _k390lone; openingShot; allyLine; _nest; _seat; tatake; _hjVia; campProtected; fleePathIdx; hailed;
  _riverWant; corpseFloorY; bozu; _chore; _choreT; _tackJ; _innerEntry; _innerExit; _innerRoom; _innerStair; _innerStep; _innerWay; porterLoad; kato;
  kazuki; kesa; monk; soheiV; k537; __mscT; _shRun0; haramaki; _mkFar; _okFootAt; _okFootBeat; _okFootBraceLoad; _okFootX; _okFootZ;
  _stOshi; odawaraFootX; tennojiGrounded; iwaSlopeFeet; igaGrounded; passCarry; _slN; _iwEntering; _iwExit; _iwGatherReturn; iwEarthTravel; iwEarthX; iwEarthZ; sunoFootTravel;
  sunoFootX; sunoFootZ; _hStr; _hfAt; _odaniWay; toneFleeVoiceAt; toneFootBeat; toneFootDir; toneFootHiddenStep; toneFootPhase; toneFootTravel; toneFootX; toneFootY; toneFootZ;
  _k12s; flagMat; _skwMemo; _k02BackDirect; tedoWd; _otaWallBack; _otaWay; _shinoWant; _kishuWay; _kgOff; _t07HonWay; _ngWay; _t11Way; _ariWay;
  _k07Way; tennojiFootBeat; tennojiGroundUntil; tennojiGroundX; tennojiGroundY; tennojiGroundZ; shipPost; tedoBreath; tedoLog; _igaCampWay; _hirataFord; _dikeGate; _k16Seen; _k16SeenAt;
  _k03Tn; tedoWait; shipBoat; shipHold; shipLocal; shipTransit; _contactMudWeight; _uedaWay; _k02Way; _hieiWay; kzHost; toneFootHeading; toneFootHidden; tedoSwimTo;
  _toneWay; _mkFace; _mkPit; _kzPark; toneStepDX; toneStepDZ; toneStepFoot; toneStepGap; toneStepHeading; toneStepScrape; toneStepSpeed; toneStepX; toneStepY; toneStepZ;
  toneFootHuman; _mkLowT; _sanWay; _mkStall; _ikStall; toneLandingAt; _t11GateWay; _convoyArc; _hirataWay; _k03Way; _k01Way; _k02Maku; noRed; _sanFrom;
  _sanRPm; _sanTo;
}
class UnitColdD {
  _okWay; _kLag; _iwSlopeForward; _iwSlopeHeading; _iwSlopeSide; _iwSlopeX; _iwSlopeY; _iwSlopeZ; _dikeWant; _ikNb; _iwSt; _sanStillAt; _tdDeepT; iwEarthSide;
  _mkFleeT; _ngStr; _sanUp; _stillFlee; _dikeGateDir; _okScraped; noGun; toneScrapeAt; _sanSide; _sanSideJ; _sanSideT; _tnWf; _tnWo; _sanRoad;
  _tabaStill; _shzBuff; _k12n; _t11Stay; _tabaWay; _k12p; _fortRoad; _gsM; _kgEu; toneHeardAt; iwRearReady; _moatT; _templeLedge; _hsT;
  sgWait; iwNightRaid; odawaraFootZ; odawaraStride; deckWay; _tanoGh; _k12np; _k13tk; _asaStill; _sideT; _daiApproach; iwRaidS; iwaFlagRig; _ikRosT;
  _ikSn; _ekFleeT; _aneFront; _k01Gate; _ngHp; _wkStill; _oshiSgT; _oshiSgV; _kgSignAt; _kgSignCX; _kgSignCY; _kgSignCZ; _kgSignHeight; _kgSignKey;
  _kgSignSeen; _kgSignX; _kgSignY; _kgSignZ; _kgWay; _iwWay; tennojiFlagRig; _ikStray; corpseLift; _kfs; _iwExitI; _sqStill; iwFootAt; _ekRosT;
  _runSafe; igaLurk; aneRippleAt; _wetT; _igaCampSlot; _poiseAll; _saikaFarNT; _shigaShield; _hillStall; _ykSh; _sgT; _pfParent; _pfk; sgSlotClear;
  _t08FleeT; _t08RosT; _tdParent; _tdk; _bankCover; _shStrand; _owT; _owV; _rvQ; igaBankT; _k01Out; _mkFordX; _coatHorse; _shSpd0;
  _yamGunCut; _k01Ni; _kmStill; _kishuTabaOut; _kishuTabaWay; _templeLedgeP; _igaPlayerD; _dSh; _k03Aim; _k03GateWay; _igaWay; boatSeat; retreatBoat; _fordReturnWay;
  _otaCampExit; _templeRim; seaRemains; _ariRetreat; _ikLag; _sgX; _sgZ; _sunoRunnerWay; _sgWs; _mkRvS; picket; tenugui; _k02eastWay; kzShot;
  _k03Baba; _sWall; _ngPost; _ywIi; k2FlagFace; _k1212r; _kinomeWay; saikaSmokeShotAt; _tkOteT; _tkOteWay; _odRun0; ariRiderDone; _sanMouth; _ikBoxAt;
  shFoeKeep; _ikTethD; bankPost; _shIk; _sanEast; _tnPull; odaniReleased; odaniWait; _ikFu; _ywHome; moribeBlockUntil; moribeDamageUntil; moribeHitHp; moribeHitUntil;
  raidHide; _k1211Hide; iwCatchN; iwCatchP; _igaBank; _igaWait; _pressPt; _tedoBowT; _toneFleeWay; _mkSeen; _mkSeenAt; _t11FleeWay; _templeExit; _templeStairDn;
  _templeWay; shRunnerPoint; _daiWallApproach; _ikForestStill; igaRearReadyAt; _hwT; _pressBy; dmg0; fordEscort; noRetinueFill; stay; moribeDefeatUntil; _kzFlee; _t11BridgeWay;
  _sgWatchHp; _sgWatchT; k08s2; k08sally; moribeAttackUntil; historyFall; oshiCover; _gateFunnel; _gfWaitSlot; _hsX; _hsZ; _mkP; _nohMask; oshiWait;
  _asaiSt; _sanKido; iwKomodaReturn; _fbX; _fbZ; _ikHillFoot; _t11Idle; odaniWatchHeading; _k01West; spareUntil; _botGateM; _campWay; _fortGoal; _k02soft;
  _k14KillT; _kgStuck; _mkLat; _mkLatT; _moatM; _moatQ; _sunoWedge; _templeStair; bowl; crest; doOpening; fuki; haoriMonCol; hatFix;
  kbSeen; kusazuriBands; kusazuriColor; lac; odo; plateDo; ref; showHp; suneateColor; tack; _fireJob; _fkWait; _k03Dk; _yamUjA;
  officerHold; tedoSafeX; tedoSafeZ; _daiBridgeWay; _sk5T; deckRepelled; iwaGrounded; iwaPoleRemoved; k08taisho; shipCommander; _lgStay; shFleeBlocked; shFleeCrossing; shFleeGate;
}
let INIT = null;
// 置き場は兵の「数えられる自分の字」として持つ：やり直しの写し（battle_retry.js）は兵の自分の字をたどって中の物も写すので、置き場も中身ごと写して戻る。
//   名は _ で始めない（unit_shed.js の「_ で始まる字を空にする」に巻き込まれない）。cA$・cB$・cC$・cD$＝読み書きの少ない字と後から足される字・cX$＝表に無い字の受け（下）
class UnitRootJ {
  cA$ = new UnitColdA();
  cB$ = new UnitColdB();
  cC$ = new UnitColdC();
  cD$ = new UnitColdD();
  cX$ = {};
}
export class UnitShapeJ extends UnitRootJ {
  team; type; name; hp; maxHp; dmg; reach; cd; cdBase; windup; speed; run; range; heading;
  alive; fleeing; target; moveTo; atk; aiT; slot; isPlayer; isSub; confused; invuln; deadT; anim; moving;
  lastHitT; hitFlash; tag; noHead; moraleState; fright; backUntil; lookUntil; flag; uma; id; pos; vel; mv;
  moralePoint; moraleDir; push; group; isLord; namedShadow; standardFlag; mesh; body; head; legL; legR; shinL; shinR;
  hand; wpn; armR; armL; lookWeapon; look; bodyRadius; gridOrder; focusD; camD; qualityDistance; qualityWasOffscreen; _qSp; qualityTier;
  offscreen; qualityAbstract; shOn; _tgtN; _lineRecoil; farSim; playerQueue; x; z; contactFrozen; detailDt; detailNextAt; _cpx; _cpz;
  animDt; animFrame; _wpnFix; _gX; _gZ; _goz; _gox; _solidChkT; _spawnChkX; _spawnChkZ; _farWant; _turnH; _turnR; _formHid;
  camHidden; armor; swing; motionDt; motionFrame; bind; temper; qualityMoveDt; _farOrder; _farSignal; _farFleeing; hit; contactStopT; qualityAnimDt;
  _farWhy; _farGap; _farStep; _farPinChk; _farBlockT; _mwX; _mwZ; _fnT; _fn; keepReal; _wpnFixT; _runLean; flightLookActive; woundRest;
  poseTarget; contactBrace; contactLoad; contactDrive; contactStop; contactParry; contactParryHigh; contactParrySide; contactPush; contactCover; meleeCoil; meleeDrive; meleeStep; meleeTurn;
  breathHeavy; breathPhase; duck; lh; fallenLookYaw; flagLean; _stNear; _sfP; _solidFar; idl; _terrainFx; terrain; _tdef; _tdefHigh;
  detailSlow; detailOrder; detailSignal; thinkInterval; thinkShared; thinkQueued; thinkSerial; thinkQAt; restCheckAt; restThreat; fat; st7; _refuseT; _mill;
  _stuckOrder; _stuckX; _stuckZ; _stuckFocus; _groundCheckAt; _groundReturn; _moveTerrain; tire; _terrainTire; _bandCut; _gated; _settled; _calmOk; _lineFront;
  _spearCrowded; spearFront; _contactFront; _slopeCheckT; _slopeSide; _slopeZ; _slopeX; _footX; _footZ; _footY; _footAt; motionAnimDt; thinkPriority; pressBack;
  combatRetreat; squadRallyTo; squadRallySince; senseAt; fearSafe; _desp; aiRow; meleeSide; row; watch; settled; humanPending; _fsNearOn; _awayFace;
  stk; _ovT; _nearPinChk; nearT; jamT; stepT; jammed; armorWear; _despFoe; cheer; spearRear; spearSupport; spLift; distanceAt;
  distanceTarget; distanceX; distanceZ; distanceTX; distanceTZ; distanceValue; detailEnemy; gunPanWet; gunCordWet; slipT; evLookLeft; _sigW0; _spearLane; _seeT;
  _seeOk; _facePoint; _farSepP; _farSepO; idleSkip; guarding; _fsSeenAt; gunPh; stagger; noTarget; _slopeT; officerGuard; strikeT; _pressWant;
  warpedOnce; wounds; woundSlow; stdPickup; stdHeld; wpnKind; reload; dropped; keep; fall; death; horse; seat; riderModel;
  mounted; fallenLookLeft; sayaIn; _alv; slamT; guardFlash; _yieldUntil; banner; _k708Doom; fireT; flinchT; charging; hfat; ashiTaisho;
  _kf; isOfficer; _bwIdx; _bwSer; _bwIdxP; _bwSerP; _qTopAt; _hiOK; poolFar; vatWant; _fogSee; _fogSeeAt; camAt; spearNearCamera;
  spearThruCam; _formSeen; _vk6; vatL; vatR; vatW; vat; vatOn; _boxT; _hpre; _hpreLook; _hq; wpnMat; _hiD2;
  human; _humanBuild; _humanBuildLook; _f04Wait; _tiltW; rangedWound; tire24; gone; face; vatSubOk; _mountainWant; playerMeleeUntil; vatNameOk; _sqCatch;
  duelW; playerQueueFront; bindPoseT; kumi789; wpnFaded; hatOff; pAtk; _wallStuckS; sidearm; sweepT; routIn; isStandard; imp; mustLive;
  rearWound; cover; hiki789; _nearPin; relT; oTaisho; lostHorseAt; frontlineStep; downed; _crouch; escort; _gunKit; moraleFleeDir; climb;
  naka; woundOut; dying; perch; dragging; civ; isCourier; _interiorGuard; _talkUntil; evacuatedWound; surrender; _pacing; ramGrip; loopP;
  loopWall; sama; dodging; guard; isTaisho; lullUntil; pinT; jinchu; soloFor; takeNonPlayer; _fogVat; _thR; _fbStep; _fbFar;
  noWpn; lieWant; lieK; _vs; _f15show; waterBodyLast; _wg; spearCamD; _pvE; vatWK; _pvL; _pvW; _pvG; _pvLd;
  _pvA; _pvH; _pvS; okeDefeatUntil; _vsU; _ncOn; _f12fade; _snLo; _shed; doStyle; poiseVsP; spear; kasaDrape; _catchRun;
  wkFrom; playerOpeningBlocked; _retKeep;
  constructor() { super(); if (INIT !== null) for (let i = 0; i < INIT.length; i += 2) this[INIT[i]] = INIT[i + 1]; }
  get standardFlagMat() { return this.cA$.standardFlagMat; } set standardFlagMat(v) { this.cA$.standardFlagMat = v; } get standardFlagFaded() { return this.cA$.standardFlagFaded; } set standardFlagFaded(v) { this.cA$.standardFlagFaded = v; }
  get bodyHeight() { return this.cA$.bodyHeight; } set bodyHeight(v) { this.cA$.bodyHeight = v; } get shadowSelected() { return this.cA$.shadowSelected; } set shadowSelected(v) { this.cA$.shadowSelected = v; }
  get shSet() { return this.cA$.shSet; } set shSet(v) { this.cA$.shSet = v; } get _besideN() { return this.cA$._besideN; } set _besideN(v) { this.cA$._besideN = v; }
  get _shooterN() { return this.cA$._shooterN; } set _shooterN(v) { this.cA$._shooterN = v; } get _fbT() { return this.cA$._fbT; } set _fbT(v) { this.cA$._fbT = v; }
  get stanceLean() { return this.cA$.stanceLean; } set stanceLean(v) { this.cA$.stanceLean = v; } get _groundXZ() { return this.cA$._groundXZ; } set _groundXZ(v) { this.cA$._groundXZ = v; }
  get fear() { return this.cA$.fear; } set fear(v) { this.cA$.fear = v; } get _bornT() { return this.cA$._bornT; } set _bornT(v) { this.cA$._bornT = v; }
  get _gT() { return this.cA$._gT; } set _gT(v) { this.cA$._gT = v; } get _fwT() { return this.cA$._fwT; } set _fwT(v) { this.cA$._fwT = v; }
  get _fwOn() { return this.cA$._fwOn; } set _fwOn(v) { this.cA$._fwOn = v; } get _hp0() { return this.cA$._hp0; } set _hp0(v) { this.cA$._hp0 = v; }
  get _hpw() { return this.cA$._hpw; } set _hpw(v) { this.cA$._hpw = v; } get detailSenseAt() { return this.cA$.detailSenseAt; } set detailSenseAt(v) { this.cA$.detailSenseAt = v; }
  get qualityPoint() { return this.cA$.qualityPoint; } set qualityPoint(v) { this.cA$.qualityPoint = v; } get lace() { return this.cA$.lace; } set lace(v) { this.cA$.lace = v; }
  get mon() { return this.cA$.mon; } set mon(v) { this.cA$.mon = v; } get flagShape() { return this.cA$.flagShape; } set flagShape(v) { this.cA$.flagShape = v; }
  get hatColor() { return this.cA$.hatColor; } set hatColor(v) { this.cA$.hatColor = v; } get _farApp() { return this.cA$._farApp; } set _farApp(v) { this.cA$._farApp = v; }
  get qualityMemberOrder() { return this.cA$.qualityMemberOrder; } set qualityMemberOrder(v) { this.cA$.qualityMemberOrder = v; } get _r3dSeen() { return this.cA$._r3dSeen; } set _r3dSeen(v) { this.cA$._r3dSeen = v; }
  get _farSepT() { return this.cA$._farSepT; } set _farSepT(v) { this.cA$._farSepT = v; } get flightLookYaw() { return this.cA$.flightLookYaw; } set flightLookYaw(v) { this.cA$.flightLookYaw = v; }
  get braceInterrupted() { return this.cA$.braceInterrupted; } set braceInterrupted(v) { this.cA$.braceInterrupted = v; } get _flankFoes() { return this.cA$._flankFoes; } set _flankFoes(v) { this.cA$._flankFoes = v; }
  get _rvP() { return this.cA$._rvP; } set _rvP(v) { this.cA$._rvP = v; } get shNearLook() { return this.cA$.shNearLook; } set shNearLook(v) { this.cA$.shNearLook = v; }
  get _inaTrap() { return this.cA$._inaTrap; } set _inaTrap(v) { this.cA$._inaTrap = v; } get mudWalk() { return this.cA$.mudWalk; } set mudWalk(v) { this.cA$.mudWalk = v; }
  get _fsOn() { return this.cA$._fsOn; } set _fsOn(v) { this.cA$._fsOn = v; } get _inouSignX() { return this.cA$._inouSignX; } set _inouSignX(v) { this.cA$._inouSignX = v; }
  get _inouSignY() { return this.cA$._inouSignY; } set _inouSignY(v) { this.cA$._inouSignY = v; } get _inouSignZ() { return this.cA$._inouSignZ; } set _inouSignZ(v) { this.cA$._inouSignZ = v; }
  get _townWay() { return this.cA$._townWay; } set _townWay(v) { this.cA$._townWay = v; } get _flightX() { return this.cA$._flightX; } set _flightX(v) { this.cA$._flightX = v; }
  get _flightZ() { return this.cA$._flightZ; } set _flightZ(v) { this.cA$._flightZ = v; } get _flightSpeed() { return this.cA$._flightSpeed; } set _flightSpeed(v) { this.cA$._flightSpeed = v; }
  get _despT() { return this.cA$._despT; } set _despT(v) { this.cA$._despT = v; } get _slopeDetour() { return this.cA$._slopeDetour; } set _slopeDetour(v) { this.cA$._slopeDetour = v; }
  get _idleSenseAt() { return this.cA$._idleSenseAt; } set _idleSenseAt(v) { this.cA$._idleSenseAt = v; } get _idleFoe() { return this.cA$._idleFoe; } set _idleFoe(v) { this.cA$._idleFoe = v; }
  get _rcv() { return this.cA$._rcv; } set _rcv(v) { this.cA$._rcv = v; } get hat() { return this.cA$.hat; } set hat(v) { this.cA$.hat = v; }
  get spW() { return this.cA$.spW; } set spW(v) { this.cA$.spW = v; } get spr() { return this.cA$.spr; } set spr(v) { this.cA$.spr = v; }
  get _calmChkT() { return this.cA$._calmChkT; } set _calmChkT(v) { this.cA$._calmChkT = v; } get _calmFoe() { return this.cA$._calmFoe; } set _calmFoe(v) { this.cA$._calmFoe = v; }
  get _wadeAt() { return this.cA$._wadeAt; } set _wadeAt(v) { this.cA$._wadeAt = v; } get _wcW() { return this.cA$._wcW; } set _wcW(v) { this.cA$._wcW = v; }
  get nextSupply() { return this.cA$.nextSupply; } set nextSupply(v) { this.cA$.nextSupply = v; } get gunRainCover() { return this.cA$.gunRainCover; } set gunRainCover(v) { this.cA$.gunRainCover = v; }
  get gunAmmo() { return this.cA$.gunAmmo; } set gunAmmo(v) { this.cA$.gunAmmo = v; } get evLookX() { return this.cA$.evLookX; } set evLookX(v) { this.cA$.evLookX = v; }
  get evLookZ() { return this.cA$.evLookZ; } set evLookZ(v) { this.cA$.evLookZ = v; } get evLookCd() { return this.cA$.evLookCd; } set evLookCd(v) { this.cA$.evLookCd = v; }
  get _sigOff() { return this.cA$._sigOff; } set _sigOff(v) { this.cA$._sigOff = v; } get _afT() { return this.cA$._afT; } set _afT(v) { this.cA$._afT = v; }
  get _farSolidT() { return this.cA$._farSolidT; } set _farSolidT(v) { this.cA$._farSolidT = v; } get _poseFrontAt() { return this.cA$._poseFrontAt; } set _poseFrontAt(v) { this.cA$._poseFrontAt = v; }
  get _poseFront() { return this.cA$._poseFront; } set _poseFront(v) { this.cA$._poseFront = v; } get cloth() { return this.cA$.cloth; } set cloth(v) { this.cA$.cloth = v; }
  get shSmokeSeen() { return this.cA$.shSmokeSeen; } set shSmokeSeen(v) { this.cA$.shSmokeSeen = v; } get watchT() { return this.cA$.watchT; } set watchT(v) { this.cA$.watchT = v; }
  get _seeAt() { return this.cA$._seeAt; } set _seeAt(v) { this.cA$._seeAt = v; } get _seeX() { return this.cA$._seeX; } set _seeX(v) { this.cA$._seeX = v; }
  get _seeZ() { return this.cA$._seeZ; } set _seeZ(v) { this.cA$._seeZ = v; } get _seeY() { return this.cA$._seeY; } set _seeY(v) { this.cA$._seeY = v; }
  get _seeTX() { return this.cA$._seeTX; } set _seeTX(v) { this.cA$._seeTX = v; } get _seeTZ() { return this.cA$._seeTZ; } set _seeTZ(v) { this.cA$._seeTZ = v; }
  get _seeTY() { return this.cA$._seeTY; } set _seeTY(v) { this.cA$._seeTY = v; } get cvTarget() { return this.cA$.cvTarget; } set cvTarget(v) { this.cA$.cvTarget = v; }
  get _sgStill() { return this.cA$._sgStill; } set _sgStill(v) { this.cA$._sgStill = v; } get civilianCombatUntil() { return this.cA$.civilianCombatUntil; } set civilianCombatUntil(v) { this.cA$.civilianCombatUntil = v; }
  get _crowdD() { return this.cA$._crowdD; } set _crowdD(v) { this.cA$._crowdD = v; } get _braceTarget() { return this.cA$._braceTarget; } set _braceTarget(v) { this.cA$._braceTarget = v; }
  get _braceCheckAt() { return this.cA$._braceCheckAt; } set _braceCheckAt(v) { this.cA$._braceCheckAt = v; } get _braceBlocked() { return this.cA$._braceBlocked; } set _braceBlocked(v) { this.cA$._braceBlocked = v; }
  get _fsSeen() { return this.cA$._fsSeen; } set _fsSeen(v) { this.cA$._fsSeen = v; } get gunK() { return this.cA$.gunK; } set gunK(v) { this.cA$.gunK = v; }
  get gpr() { return this.cA$.gpr; } set gpr(v) { this.cA$.gpr = v; } get gunLeft() { return this.cA$.gunLeft; } set gunLeft(v) { this.cA$.gunLeft = v; }
  get supp() { return this.cA$.supp; } set supp(v) { this.cA$.supp = v; } get _trenchT() { return this.cA$._trenchT; } set _trenchT(v) { this.cA$._trenchT = v; }
  get _trench() { return this.cA$._trench; } set _trench(v) { this.cA$._trench = v; } get officerGuardSlot() { return this.cA$.officerGuardSlot; } set officerGuardSlot(v) { this.cA$.officerGuardSlot = v; }
  get lastMeleeKind() { return this.cA$.lastMeleeKind; } set lastMeleeKind(v) { this.cA$.lastMeleeKind = v; } get _closeChkT() { return this.cA$._closeChkT; } set _closeChkT(v) { this.cA$._closeChkT = v; }
  get _closeT() { return this.cA$._closeT; } set _closeT(v) { this.cA$._closeT = v; } get crowdSkip() { return this.cA$.crowdSkip; } set crowdSkip(v) { this.cA$.crowdSkip = v; }
  get crowdSkipT() { return this.cA$.crowdSkipT; } set crowdSkipT(v) { this.cA$.crowdSkipT = v; } get lookFace() { return this.cA$.lookFace; } set lookFace(v) { this.cA$.lookFace = v; }
  get lookAgainAt() { return this.cA$.lookAgainAt; } set lookAgainAt(v) { this.cA$.lookAgainAt = v; } get _blkStreak() { return this.cA$._blkStreak; } set _blkStreak(v) { this.cA$._blkStreak = v; }
  get _k2Flag() { return this.cA$._k2Flag; } set _k2Flag(v) { this.cA$._k2Flag = v; } get woundSource() { return this.cA$.woundSource; } set woundSource(v) { this.cA$.woundSource = v; }
  get armWound() { return this.cA$.armWound; } set armWound(v) { this.cA$.armWound = v; } get torsoWound() { return this.cA$.torsoWound; } set torsoWound(v) { this.cA$.torsoWound = v; }
  get headWound() { return this.cA$.headWound; } set headWound(v) { this.cA$.headWound = v; } get lastHit() { return this.cA$.lastHit; } set lastHit(v) { this.cA$.lastHit = v; }
  get _bk() { return this.cA$._bk; } set _bk(v) { this.cA$._bk = v; } get _stdMove() { return this.cA$._stdMove; } set _stdMove(v) { this.cA$._stdMove = v; }
  get flagScale() { return this.cA$.flagScale; } set flagScale(v) { this.cA$.flagScale = v; } get swFrom() { return this.cA$.swFrom; } set swFrom(v) { this.cA$.swFrom = v; }
  get swp() { return this.cA$.swp; } set swp(v) { this.cA$.swp = v; } get _kw() { return this.cA$._kw; } set _kw(v) { this.cA$._kw = v; }
  get _kwPart() { return this.cA$._kwPart; } set _kwPart(v) { this.cA$._kwPart = v; } get _kwSpear() { return this.cA$._kwSpear; } set _kwSpear(v) { this.cA$._kwSpear = v; }
  get fallAxis() { return this.cA$.fallAxis; } set fallAxis(v) { this.cA$.fallAxis = v; } get killedAt() { return this.cA$.killedAt; } set killedAt(v) { this.cA$.killedAt = v; }
  get corpseKey() { return this.cA$.corpseKey; } set corpseKey(v) { this.cA$.corpseKey = v; } get deathKneel() { return this.cA$.deathKneel; } set deathKneel(v) { this.cA$.deathKneel = v; }
  get _ipk() { return this.cA$._ipk; } set _ipk(v) { this.cA$._ipk = v; } get _ipParent() { return this.cA$._ipParent; } set _ipParent(v) { this.cA$._ipParent = v; }
  get _flagSx0() { return this.cA$._flagSx0; } set _flagSx0(v) { this.cA$._flagSx0 = v; } get groundKit() { return this.cA$.groundKit; } set groundKit(v) { this.cA$.groundKit = v; }
  get sayaPh() { return this.cA$.sayaPh; } set sayaPh(v) { this.cA$.sayaPh = v; } get pauseT() { return this.cA$.pauseT; } set pauseT(v) { this.cA$.pauseT = v; }
  get _retGuardHp() { return this.cA$._retGuardHp; } set _retGuardHp(v) { this.cA$._retGuardHp = v; } get feedbackStepT() { return this.cA$.feedbackStepT; } set feedbackStepT(v) { this.cA$.feedbackStepT = v; }
  get horseHp() { return this.cA$.horseHp; } set horseHp(v) { this.cA$.horseHp = v; } get horseMax() { return this.cA$.horseMax; } set horseMax(v) { this.cA$.horseMax = v; }
  get _horseHpFor() { return this.cA$._horseHpFor; } set _horseHpFor(v) { this.cA$._horseHpFor = v; } get rideFix() { return this.cA$.rideFix; } set rideFix(v) { this.cA$.rideFix = v; }
  get fallenLookX() { return this.cA$.fallenLookX; } set fallenLookX(v) { this.cA$.fallenLookX = v; } get fallenLookZ() { return this.cA$.fallenLookZ; } set fallenLookZ(v) { this.cA$.fallenLookZ = v; }
  get fallenLookCd() { return this.cA$.fallenLookCd; } set fallenLookCd(v) { this.cA$.fallenLookCd = v; } get backFace() { return this.cA$.backFace; } set backFace(v) { this.cA$.backFace = v; }
  get sayaCalm() { return this.cA$.sayaCalm; } set sayaCalm(v) { this.cA$.sayaCalm = v; } get nearCounts() { return this.cA$.nearCounts; } set nearCounts(v) { this.cA$.nearCounts = v; }
  get _selfSpace() { return this.cA$._selfSpace; } set _selfSpace(v) { this.cA$._selfSpace = v; } get receivedSignal() { return this.cA$.receivedSignal; } set receivedSignal(v) { this.cA$.receivedSignal = v; }
  get stain() { return this.cA$.stain; } set stain(v) { this.cA$.stain = v; } get walkPoint() { return this.cA$.walkPoint; } set walkPoint(v) { this.cA$.walkPoint = v; }
  get shStage() { return this.cA$.shStage; } set shStage(v) { this.cA$.shStage = v; } get qIdle() { return this.cA$.qIdle; } set qIdle(v) { this.cA$.qIdle = v; }
  get aimOk() { return this.cA$.aimOk; } set aimOk(v) { this.cA$.aimOk = v; } get lastKneelT() { return this.cA$.lastKneelT; } set lastKneelT(v) { this.cA$.lastKneelT = v; }
  get _hgW() { return this.cA$._hgW; } set _hgW(v) { this.cA$._hgW = v; } get sayaT() { return this.cA$.sayaT; } set sayaT(v) { this.cA$.sayaT = v; }
  get _alvSeen() { return this.cA$._alvSeen; } set _alvSeen(v) { this.cA$._alvSeen = v; } get _gunShockAt() { return this.cA$._gunShockAt; } set _gunShockAt(v) { this.cA$._gunShockAt = v; }
  get _gwT() { return this.cA$._gwT; } set _gwT(v) { this.cA$._gwT = v; } get _yieldX() { return this.cA$._yieldX; } set _yieldX(v) { this.cA$._yieldX = v; }
  get _yieldZ() { return this.cA$._yieldZ; } set _yieldZ(v) { this.cA$._yieldZ = v; } get _awayChkT() { return this.cA$._awayChkT; } set _awayChkT(v) { this.cA$._awayChkT = v; }
  get _inabaWay() { return this.cA$._inabaWay; } set _inabaWay(v) { this.cA$._inabaWay = v; } get _hjSpot() { return this.cA$._hjSpot; } set _hjSpot(v) { this.cA$._hjSpot = v; }
  get _hjMouth() { return this.cA$._hjMouth; } set _hjMouth(v) { this.cA$._hjMouth = v; } get _hjInner() { return this.cA$._hjInner; } set _hjInner(v) { this.cA$._hjInner = v; }
  get _hjLord() { return this.cA$._hjLord; } set _hjLord(v) { this.cA$._hjLord = v; } get _shFp() { return this.cA$._shFp; } set _shFp(v) { this.cA$._shFp = v; }
  get _shFpHp() { return this.cA$._shFpHp; } set _shFpHp(v) { this.cA$._shFpHp = v; } get contactHigh() { return this.cA$.contactHigh; } set contactHigh(v) { this.cA$.contactHigh = v; }
  get contactSide() { return this.cA$.contactSide; } set contactSide(v) { this.cA$.contactSide = v; } get duckT() { return this.cA$.duckT; } set duckT(v) { this.cA$.duckT = v; }
  get _yieldWant() { return this.cA$._yieldWant; } set _yieldWant(v) { this.cA$._yieldWant = v; } get lethalBackAt() { return this.cA$.lethalBackAt; } set lethalBackAt(v) { this.cA$.lethalBackAt = v; }
  get _roomScanPass() { return this.cA$._roomScanPass; } set _roomScanPass(v) { this.cA$._roomScanPass = v; } get _roomScanResult() { return this.cA$._roomScanResult; } set _roomScanResult(v) { this.cA$._roomScanResult = v; }
  get gunPowderWet() { return this.cA$.gunPowderWet; } set gunPowderWet(v) { this.cA$.gunPowderWet = v; } get rangedBack() { return this.cA$.rangedBack; } set rangedBack(v) { this.cA$.rangedBack = v; }
  get spreadT() { return this.cA$.spreadT; } set spreadT(v) { this.cA$.spreadT = v; } get hidBlk() { return this.cA$.hidBlk; } set hidBlk(v) { this.cA$.hidBlk = v; }
  get gunShotAt() { return this.cA$.gunShotAt; } set gunShotAt(v) { this.cA$.gunShotAt = v; } get reloadPose() { return this.cA$.reloadPose; } set reloadPose(v) { this.cA$.reloadPose = v; }
  get horseBattle() { return this.cA$.horseBattle; } set horseBattle(v) { this.cA$.horseBattle = v; } get horseStam() { return this.cA$.horseStam; } set horseStam(v) { this.cA$.horseStam = v; }
  get lineBlk() { return this.cA$.lineBlk; } set lineBlk(v) { this.cA$.lineBlk = v; } get lineFar() { return this.cA$.lineFar; } set lineFar(v) { this.cA$.lineFar = v; }
  get salvoAt() { return this.cA$.salvoAt; } set salvoAt(v) { this.cA$.salvoAt = v; } get _wetN() { return this.cA$._wetN; } set _wetN(v) { this.cA$._wetN = v; }
  get _kfMat() { return this.cA$._kfMat; } set _kfMat(v) { this.cA$._kfMat = v; } get officerPoint() { return this.cA$.officerPoint; } set officerPoint(v) { this.cA$.officerPoint = v; }
  get _farOrd() { return this.cA$._farOrd; } set _farOrd(v) { this.cA$._farOrd = v; } get waterBodyElapsed() { return this.cA$.waterBodyElapsed; } set waterBodyElapsed(v) { this.cA$.waterBodyElapsed = v; }
  get waterBodyT() { return this.cA$.waterBodyT; } set waterBodyT(v) { this.cA$.waterBodyT = v; } get waterBody() { return this.cA$.waterBody; } set waterBody(v) { this.cA$.waterBody = v; }
  get _tkPg() { return this.cA$._tkPg; } set _tkPg(v) { this.cA$._tkPg = v; } get _bsT() { return this.cA$._bsT; } set _bsT(v) { this.cA$._bsT = v; }
  get _usT() { return this.cA$._usT; } set _usT(v) { this.cA$._usT = v; } get _fsT() { return this.cA$._fsT; } set _fsT(v) { this.cA$._fsT = v; }
  get _tanoWay() { return this.cA$._tanoWay; } set _tanoWay(v) { this.cA$._tanoWay = v; } get _vrk() { return this.cA$._vrk; } set _vrk(v) { this.cA$._vrk = v; }
  get _tkOteStuck() { return this.cA$._tkOteStuck; } set _tkOteStuck(v) { this.cA$._tkOteStuck = v; } get _tkWp() { return this.cA$._tkWp; } set _tkWp(v) { this.cA$._tkWp = v; }
  get _tkBes() { return this.cA$._tkBes; } set _tkBes(v) { this.cA$._tkBes = v; } get _tkGate() { return this.cA$._tkGate; } set _tkGate(v) { this.cA$._tkGate = v; }
  get sode() { return this.cA$.sode; } set sode(v) { this.cA$.sode = v; } get _inaShk() { return this.cA$._inaShk; } set _inaShk(v) { this.cA$._inaShk = v; }
  get _cfx() { return this.cA$._cfx; } set _cfx(v) { this.cA$._cfx = v; } get _usP() { return this.cA$._usP; } set _usP(v) { this.cA$._usP = v; }
  get _tkSpL() { return this.cA$._tkSpL; } set _tkSpL(v) { this.cA$._tkSpL = v; } get _k153Parts() { return this.cA$._k153Parts; } set _k153Parts(v) { this.cA$._k153Parts = v; }
  get groundShade() { return this.cA$.groundShade; } set groundShade(v) { this.cA$.groundShade = v; } get _shNear() { return this.cA$._shNear; } set _shNear(v) { this.cA$._shNear = v; }
  get _nearSignDanger() { return this.cA$._nearSignDanger; } set _nearSignDanger(v) { this.cA$._nearSignDanger = v; } get _nearSignLarge() { return this.cA$._nearSignLarge; } set _nearSignLarge(v) { this.cA$._nearSignLarge = v; }
  get _nearSignOn() { return this.cA$._nearSignOn; } set _nearSignOn(v) { this.cA$._nearSignOn = v; } get _nearSignScore() { return this.cA$._nearSignScore; } set _nearSignScore(v) { this.cA$._nearSignScore = v; }
  get _nearSignX() { return this.cA$._nearSignX; } set _nearSignX(v) { this.cA$._nearSignX = v; } get _nearSignY() { return this.cA$._nearSignY; } set _nearSignY(v) { this.cA$._nearSignY = v; }
  get _rsvStill() { return this.cA$._rsvStill; } set _rsvStill(v) { this.cA$._rsvStill = v; } get _stl() { return this.cA$._stl; } set _stl(v) { this.cA$._stl = v; }
  get _d14Hp() { return this.cA$._d14Hp; } set _d14Hp(v) { this.cA$._d14Hp = v; } get tkAllyQ() { return this.cA$.tkAllyQ; } set tkAllyQ(v) { this.cA$.tkAllyQ = v; }
  get _tkKs() { return this.cA$._tkKs; } set _tkKs(v) { this.cA$._tkKs = v; } get _focusPoint() { return this.cA$._focusPoint; } set _focusPoint(v) { this.cA$._focusPoint = v; }
  get horseFearAt() { return this.cA$.horseFearAt; } set horseFearAt(v) { this.cA$.horseFearAt = v; } get _columnWay() { return this.cA$._columnWay; } set _columnWay(v) { this.cA$._columnWay = v; }
  get _hurtSndT() { return this.cA$._hurtSndT; } set _hurtSndT(v) { this.cA$._hurtSndT = v; } get _humanBuildMs() { return this.cA$._humanBuildMs; } set _humanBuildMs(v) { this.cA$._humanBuildMs = v; }
  get _k1295T() { return this.cA$._k1295T; } set _k1295T(v) { this.cA$._k1295T = v; } get _k1295N() { return this.cA$._k1295N; } set _k1295N(v) { this.cA$._k1295N = v; }
  get _fsNearAt() { return this.cA$._fsNearAt; } set _fsNearAt(v) { this.cA$._fsNearAt = v; } get _fsNearSeen() { return this.cA$._fsNearSeen; } set _fsNearSeen(v) { this.cA$._fsNearSeen = v; }
  get _humDropT() { return this.cA$._humDropT; } set _humDropT(v) { this.cA$._humDropT = v; } get _k63Src() { return this.cA$._k63Src; } set _k63Src(v) { this.cA$._k63Src = v; }
  get __trampleT() { return this.cA$.__trampleT; } set __trampleT(v) { this.cA$.__trampleT = v; } get _allySignAt() { return this.cA$._allySignAt; } set _allySignAt(v) { this.cA$._allySignAt = v; }
  get _allySignSeen() { return this.cA$._allySignSeen; } set _allySignSeen(v) { this.cA$._allySignSeen = v; } get _farSide() { return this.cA$._farSide; } set _farSide(v) { this.cA$._farSide = v; }
  get _farSideA() { return this.cA$._farSideA; } set _farSideA(v) { this.cA$._farSideA = v; } get _farTryAt() { return this.cA$._farTryAt; } set _farTryAt(v) { this.cA$._farTryAt = v; }
  get _farGapW() { return this.cA$._farGapW; } set _farGapW(v) { this.cA$._farGapW = v; } get _kyParent() { return this.cA$._kyParent; } set _kyParent(v) { this.cA$._kyParent = v; }
  get _kyk() { return this.cA$._kyk; } set _kyk(v) { this.cA$._kyk = v; } get coverUntil() { return this.cA$.coverUntil; } set coverUntil(v) { this.cA$.coverUntil = v; }
  get _farEsc() { return this.cA$._farEsc; } set _farEsc(v) { this.cA$._farEsc = v; } get _despShoutT() { return this.cA$._despShoutT; } set _despShoutT(v) { this.cA$._despShoutT = v; }
  get efudaKey() { return this.cA$.efudaKey; } set efudaKey(v) { this.cA$.efudaKey = v; } get efudaLook() { return this.cA$.efudaLook; } set efudaLook(v) { this.cA$.efudaLook = v; }
  get _groundRecovery() { return this.cA$._groundRecovery; } set _groundRecovery(v) { this.cA$._groundRecovery = v; } get _inabaScarp() { return this.cA$._inabaScarp; } set _inabaScarp(v) { this.cA$._inabaScarp = v; }
  get _shrunk() { return this.cA$._shrunk; } set _shrunk(v) { this.cA$._shrunk = v; } get coveredUntil() { return this.cA$.coveredUntil; } set coveredUntil(v) { this.cA$.coveredUntil = v; }
  get _heft() { return this.cA$._heft; } set _heft(v) { this.cA$._heft = v; } get _heftU() { return this.cA$._heftU; } set _heftU(v) { this.cA$._heftU = v; }
  get _heftW() { return this.cA$._heftW; } set _heftW(v) { this.cA$._heftW = v; } get pullUntil() { return this.cA$.pullUntil; } set pullUntil(v) { this.cA$.pullUntil = v; }
  get kills() { return this.cA$.kills; } set kills(v) { this.cA$.kills = v; } get _innerRank() { return this.cA$._innerRank; } set _innerRank(v) { this.cA$._innerRank = v; }
  get _fh() { return this.cA$._fh; } set _fh(v) { this.cA$._fh = v; } get _fhK() { return this.cA$._fhK; } set _fhK(v) { this.cA$._fhK = v; }
  get _fhT() { return this.cA$._fhT; } set _fhT(v) { this.cA$._fhT = v; } get _sqBest() { return this.cA$._sqBest; } set _sqBest(v) { this.cA$._sqBest = v; }
  get _sqBestT() { return this.cA$._sqBestT; } set _sqBestT(v) { this.cA$._sqBestT = v; } get _sqRun0() { return this.cA$._sqRun0; } set _sqRun0(v) { this.cA$._sqRun0 = v; }
  get playerHelpSide() { return this.cA$.playerHelpSide; } set playerHelpSide(v) { this.cA$.playerHelpSide = v; } get playerHelpUntil() { return this.cA$.playerHelpUntil; } set playerHelpUntil(v) { this.cA$.playerHelpUntil = v; }
  get _k153D() { return this.cA$._k153D; } set _k153D(v) { this.cA$._k153D = v; } get _horseDt() { return this.cA$._horseDt; } set _horseDt(v) { this.cA$._horseDt = v; }
  get _hsv() { return this.cA$._hsv; } set _hsv(v) { this.cA$._hsv = v; } get _hsvN() { return this.cA$._hsvN; } set _hsvN(v) { this.cA$._hsvN = v; }
  get _dripD() { return this.cA$._dripD; } set _dripD(v) { this.cA$._dripD = v; } get _dripGap() { return this.cA$._dripGap; } set _dripGap(v) { this.cA$._dripGap = v; }
  get playerQueueA() { return this.cA$.playerQueueA; } set playerQueueA(v) { this.cA$.playerQueueA = v; } get playerQueueR() { return this.cA$.playerQueueR; } set playerQueueR(v) { this.cA$.playerQueueR = v; }
  get roster() { return this.cA$.roster; } set roster(v) { this.cA$.roster = v; } get _pAimT() { return this.cA$._pAimT; } set _pAimT(v) { this.cA$._pAimT = v; }
  get lineSide() { return this.cA$.lineSide; } set lineSide(v) { this.cA$.lineSide = v; } get lineStepT() { return this.cA$.lineStepT; } set lineStepT(v) { this.cA$.lineStepT = v; }
  get _k153Yield() { return this.cA$._k153Yield; } set _k153Yield(v) { this.cA$._k153Yield = v; } get _fsFamN() { return this.cA$._fsFamN; } set _fsFamN(v) { this.cA$._fsFamN = v; }
  get _fsFamous() { return this.cB$._fsFamous; } set _fsFamous(v) { this.cB$._fsFamous = v; } get cheerT() { return this.cB$.cheerT; } set cheerT(v) { this.cB$.cheerT = v; }
  get escortT() { return this.cB$.escortT; } set escortT(v) { this.cB$.escortT = v; } get lastStagT() { return this.cB$.lastStagT; } set lastStagT(v) { this.cB$.lastStagT = v; }
  get chargeCd() { return this.cB$.chargeCd; } set chargeCd(v) { this.cB$.chargeCd = v; } get _ndHp() { return this.cB$._ndHp; } set _ndHp(v) { this.cB$._ndHp = v; }
  get _ndT() { return this.cB$._ndT; } set _ndT(v) { this.cB$._ndT = v; } get _wallStuckT() { return this.cB$._wallStuckT; } set _wallStuckT(v) { this.cB$._wallStuckT = v; }
  get noRetinue() { return this.cB$.noRetinue; } set noRetinue(v) { this.cB$.noRetinue = v; } get rescueUntil() { return this.cB$.rescueUntil; } set rescueUntil(v) { this.cB$.rescueUntil = v; }
  get weapon() { return this.cB$.weapon; } set weapon(v) { this.cB$.weapon = v; } get _retD() { return this.cB$._retD; } set _retD(v) { this.cB$._retD = v; }
  get _retLeft() { return this.cB$._retLeft; } set _retLeft(v) { this.cB$._retLeft = v; } get _trampleAt() { return this.cB$._trampleAt; } set _trampleAt(v) { this.cB$._trampleAt = v; }
  get lineSeekT() { return this.cB$.lineSeekT; } set lineSeekT(v) { this.cB$.lineSeekT = v; } get _homeProbe() { return this.cB$._homeProbe; } set _homeProbe(v) { this.cB$._homeProbe = v; }
  get aloneFearAt() { return this.cB$.aloneFearAt; } set aloneFearAt(v) { this.cB$.aloneFearAt = v; } get _hoofMudAt() { return this.cB$._hoofMudAt; } set _hoofMudAt(v) { this.cB$._hoofMudAt = v; }
  get standard() { return this.cB$.standard; } set standard(v) { this.cB$.standard = v; } get _chargeWait() { return this.cB$._chargeWait; } set _chargeWait(v) { this.cB$._chargeWait = v; }
  get _footMudAt() { return this.cB$._footMudAt; } set _footMudAt(v) { this.cB$._footMudAt = v; } get _fleeSt() { return this.cB$._fleeSt; } set _fleeSt(v) { this.cB$._fleeSt = v; }
  get subBack() { return this.cB$.subBack; } set subBack(v) { this.cB$.subBack = v; } get subGraceT() { return this.cB$.subGraceT; } set subGraceT(v) { this.cB$.subGraceT = v; }
  get woundedWarned() { return this.cB$.woundedWarned; } set woundedWarned(v) { this.cB$.woundedWarned = v; } get cv() { return this.cB$.cv; } set cv(v) { this.cB$.cv = v; }
  get cvT() { return this.cB$.cvT; } set cvT(v) { this.cB$.cvT = v; } get _retHp() { return this.cB$._retHp; } set _retHp(v) { this.cB$._retHp = v; }
  get _crowdChkAt() { return this.cB$._crowdChkAt; } set _crowdChkAt(v) { this.cB$._crowdChkAt = v; } get _crowded() { return this.cB$._crowded; } set _crowded(v) { this.cB$._crowded = v; }
  get chargeT() { return this.cB$.chargeT; } set chargeT(v) { this.cB$.chargeT = v; } get swAk() { return this.cB$.swAk; } set swAk(v) { this.cB$.swAk = v; }
  get swK0() { return this.cB$.swK0; } set swK0(v) { this.cB$.swK0 = v; } get dismountLeft() { return this.cB$.dismountLeft; } set dismountLeft(v) { this.cB$.dismountLeft = v; }
  get bowBack() { return this.cB$.bowBack; } set bowBack(v) { this.cB$.bowBack = v; } get rearClear() { return this.cB$.rearClear; } set rearClear(v) { this.cB$.rearClear = v; }
  get rearSenseAt() { return this.cB$.rearSenseAt; } set rearSenseAt(v) { this.cB$.rearSenseAt = v; } get bowDraw() { return this.cB$.bowDraw; } set bowDraw(v) { this.cB$.bowDraw = v; }
  get bowPh() { return this.cB$.bowPh; } set bowPh(v) { this.cB$.bowPh = v; } get bowR() { return this.cB$.bowR; } set bowR(v) { this.cB$.bowR = v; }
  get bpr() { return this.cB$.bpr; } set bpr(v) { this.cB$.bpr = v; } get yariPressure() { return this.cB$.yariPressure; } set yariPressure(v) { this.cB$.yariPressure = v; }
  get yariPressureT() { return this.cB$.yariPressureT; } set yariPressureT(v) { this.cB$.yariPressureT = v; } get _loneT() { return this.cB$._loneT; } set _loneT(v) { this.cB$._loneT = v; }
  get _loneTo() { return this.cB$._loneTo; } set _loneTo(v) { this.cB$._loneTo = v; } get arrowAmmo() { return this.cB$.arrowAmmo; } set arrowAmmo(v) { this.cB$.arrowAmmo = v; }
  get _fsNameD() { return this.cB$._fsNameD; } set _fsNameD(v) { this.cB$._fsNameD = v; } get _fsNameSeen() { return this.cB$._fsNameSeen; } set _fsNameSeen(v) { this.cB$._fsNameSeen = v; }
  get _retExtra() { return this.cB$._retExtra; } set _retExtra(v) { this.cB$._retExtra = v; } get _mc() { return this.cB$._mc; } set _mc(v) { this.cB$._mc = v; }
  get _mcAt() { return this.cB$._mcAt; } set _mcAt(v) { this.cB$._mcAt = v; } get _loneHome() { return this.cB$._loneHome; } set _loneHome(v) { this.cB$._loneHome = v; }
  get cvPoint() { return this.cB$.cvPoint; } set cvPoint(v) { this.cB$.cvPoint = v; } get cvResult() { return this.cB$.cvResult; } set cvResult(v) { this.cB$.cvResult = v; }
  get _hjAlert() { return this.cB$._hjAlert; } set _hjAlert(v) { this.cB$._hjAlert = v; } get cvDir() { return this.cB$.cvDir; } set cvDir(v) { this.cB$.cvDir = v; }
  get _trailP() { return this.cB$._trailP; } set _trailP(v) { this.cB$._trailP = v; } get _trailT() { return this.cB$._trailT; } set _trailT(v) { this.cB$._trailT = v; }
  get _farEscAt() { return this.cB$._farEscAt; } set _farEscAt(v) { this.cB$._farEscAt = v; } get _inabaFightWay() { return this.cB$._inabaFightWay; } set _inabaFightWay(v) { this.cB$._inabaFightWay = v; }
  get _k7Re() { return this.cB$._k7Re; } set _k7Re(v) { this.cB$._k7Re = v; } get fleeT() { return this.cB$.fleeT; } set fleeT(v) { this.cB$.fleeT = v; }
  get escapeCheckAt() { return this.cB$.escapeCheckAt; } set escapeCheckAt(v) { this.cB$.escapeCheckAt = v; } get escapeThreat() { return this.cB$.escapeThreat; } set escapeThreat(v) { this.cB$.escapeThreat = v; }
  get rt() { return this.cB$.rt; } set rt(v) { this.cB$.rt = v; } get rushUntil() { return this.cB$.rushUntil; } set rushUntil(v) { this.cB$.rushUntil = v; }
  get _cvHome() { return this.cB$._cvHome; } set _cvHome(v) { this.cB$._cvHome = v; } get _cvHomeAt() { return this.cB$._cvHomeAt; } set _cvHomeAt(v) { this.cB$._cvHomeAt = v; }
  get _flagSpace() { return this.cB$._flagSpace; } set _flagSpace(v) { this.cB$._flagSpace = v; } get _ringP() { return this.cB$._ringP; } set _ringP(v) { this.cB$._ringP = v; }
  get _farPin() { return this.cB$._farPin; } set _farPin(v) { this.cB$._farPin = v; } get bowElev() { return this.cB$.bowElev; } set bowElev(v) { this.cB$.bowElev = v; }
  get _gpS() { return this.cB$._gpS; } set _gpS(v) { this.cB$._gpS = v; } get samaSeekT() { return this.cB$.samaSeekT; } set samaSeekT(v) { this.cB$.samaSeekT = v; }
  get autoHorse() { return this.cB$.autoHorse; } set autoHorse(v) { this.cB$.autoHorse = v; } get _k63T() { return this.cB$._k63T; } set _k63T(v) { this.cB$._k63T = v; }
  get _ownHorse() { return this.cB$._ownHorse; } set _ownHorse(v) { this.cB$._ownHorse = v; } get _rode() { return this.cB$._rode; } set _rode(v) { this.cB$._rode = v; }
  get remountFoe() { return this.cB$.remountFoe; } set remountFoe(v) { this.cB$.remountFoe = v; } get remountFoeAt() { return this.cB$.remountFoeAt; } set remountFoeAt(v) { this.cB$.remountFoeAt = v; }
  get remountTo() { return this.cB$.remountTo; } set remountTo(v) { this.cB$.remountTo = v; } get chiefX() { return this.cB$.chiefX; } set chiefX(v) { this.cB$.chiefX = v; }
  get chiefZ() { return this.cB$.chiefZ; } set chiefZ(v) { this.cB$.chiefZ = v; } get chiefSampleAt() { return this.cB$.chiefSampleAt; } set chiefSampleAt(v) { this.cB$.chiefSampleAt = v; }
  get chiefSteps() { return this.cB$.chiefSteps; } set chiefSteps(v) { this.cB$.chiefSteps = v; } get _waitPt() { return this.cB$._waitPt; } set _waitPt(v) { this.cB$._waitPt = v; }
  get _sideW() { return this.cB$._sideW; } set _sideW(v) { this.cB$._sideW = v; } get _fsD() { return this.cB$._fsD; } set _fsD(v) { this.cB$._fsD = v; }
  get routFearAt() { return this.cB$.routFearAt; } set routFearAt(v) { this.cB$.routFearAt = v; } get swN789() { return this.cB$.swN789; } set swN789(v) { this.cB$.swN789 = v; }
  get _steadyHead() { return this.cB$._steadyHead; } set _steadyHead(v) { this.cB$._steadyHead = v; } get _ugT() { return this.cB$._ugT; } set _ugT(v) { this.cB$._ugT = v; }
  get _waitGuardsT() { return this.cB$._waitGuardsT; } set _waitGuardsT(v) { this.cB$._waitGuardsT = v; } get _retLone() { return this.cB$._retLone; } set _retLone(v) { this.cB$._retLone = v; }
  get _mkT() { return this.cB$._mkT; } set _mkT(v) { this.cB$._mkT = v; } get _pickChkT() { return this.cB$._pickChkT; } set _pickChkT(v) { this.cB$._pickChkT = v; }
  get _pickT() { return this.cB$._pickT; } set _pickT(v) { this.cB$._pickT = v; } get playerHitUntil() { return this.cB$.playerHitUntil; } set playerHitUntil(v) { this.cB$.playerHitUntil = v; }
  get rearParryUntil() { return this.cB$.rearParryUntil; } set rearParryUntil(v) { this.cB$.rearParryUntil = v; } get rearWarned() { return this.cB$.rearWarned; } set rearWarned(v) { this.cB$.rearWarned = v; }
  get _fsNameKnown() { return this.cB$._fsNameKnown; } set _fsNameKnown(v) { this.cB$._fsNameKnown = v; } get shotWarnUntil() { return this.cB$.shotWarnUntil; } set shotWarnUntil(v) { this.cB$.shotWarnUntil = v; }
  get lethalCrouch() { return this.cB$.lethalCrouch; } set lethalCrouch(v) { this.cB$.lethalCrouch = v; } get oGuardG() { return this.cB$.oGuardG; } set oGuardG(v) { this.cB$.oGuardG = v; }
  get cornerFoe() { return this.cB$.cornerFoe; } set cornerFoe(v) { this.cB$.cornerFoe = v; } get officerHeavyT() { return this.cB$.officerHeavyT; } set officerHeavyT(v) { this.cB$.officerHeavyT = v; }
  get _k708Sure() { return this.cB$._k708Sure; } set _k708Sure(v) { this.cB$._k708Sure = v; } get remountSenseAt() { return this.cB$.remountSenseAt; } set remountSenseAt(v) { this.cB$.remountSenseAt = v; }
  get nakaLevel() { return this.cB$.nakaLevel; } set nakaLevel(v) { this.cB$.nakaLevel = v; } get _fsx() { return this.cB$._fsx; } set _fsx(v) { this.cB$._fsx = v; }
  get _fsz() { return this.cB$._fsz; } set _fsz(v) { this.cB$._fsz = v; } get goneAt() { return this.cB$.goneAt; } set goneAt(v) { this.cB$.goneAt = v; }
  get tkIn() { return this.cB$.tkIn; } set tkIn(v) { this.cB$.tkIn = v; } get kisha789() { return this.cB$.kisha789; } set kisha789(v) { this.cB$.kisha789 = v; }
  get haori() { return this.cB$.haori; } set haori(v) { this.cB$.haori = v; } get horo() { return this.cB$.horo; } set horo(v) { this.cB$.horo = v; }
  get stdLean() { return this.cB$.stdLean; } set stdLean(v) { this.cB$.stdLean = v; } get real() { return this.cB$.real; } set real(v) { this.cB$.real = v; }
  get _fjLeader() { return this.cB$._fjLeader; } set _fjLeader(v) { this.cB$._fjLeader = v; } get _lsNoFlag() { return this.cB$._lsNoFlag; } set _lsNoFlag(v) { this.cB$._lsNoFlag = v; }
  get _hoofVeilAt() { return this.cB$._hoofVeilAt; } set _hoofVeilAt(v) { this.cB$._hoofVeilAt = v; } get _trDustT() { return this.cB$._trDustT; } set _trDustT(v) { this.cB$._trDustT = v; }
  get annT() { return this.cB$.annT; } set annT(v) { this.cB$.annT = v; } get announced() { return this.cB$.announced; } set announced(v) { this.cB$.announced = v; }
  get battleNamed() { return this.cB$.battleNamed; } set battleNamed(v) { this.cB$.battleNamed = v; } get dismounted() { return this.cB$.dismounted; } set dismounted(v) { this.cB$.dismounted = v; }
  get meritHearers() { return this.cB$.meritHearers; } set meritHearers(v) { this.cB$.meritHearers = v; } get nameUntil() { return this.cB$.nameUntil; } set nameUntil(v) { this.cB$.nameUntil = v; }
  get duelDone() { return this.cB$.duelDone; } set duelDone(v) { this.cB$.duelDone = v; } get duelOpponent() { return this.cB$.duelOpponent; } set duelOpponent(v) { this.cB$.duelOpponent = v; }
  get aimWarnT() { return this.cB$.aimWarnT; } set aimWarnT(v) { this.cB$.aimWarnT = v; } get _k06Seat() { return this.cB$._k06Seat; } set _k06Seat(v) { this.cB$._k06Seat = v; }
  get _retCallT() { return this.cB$._retCallT; } set _retCallT(v) { this.cB$._retCallT = v; } get _remountWant() { return this.cB$._remountWant; } set _remountWant(v) { this.cB$._remountWant = v; }
  get officer() { return this.cB$.officer; } set officer(v) { this.cB$.officer = v; } get helm() { return this.cB$.helm; } set helm(v) { this.cB$.helm = v; }
  get _k714F() { return this.cB$._k714F; } set _k714F(v) { this.cB$._k714F = v; } get _k714T() { return this.cB$._k714T; } set _k714T(v) { this.cB$._k714T = v; }
  get kote() { return this.cB$.kote; } set kote(v) { this.cB$.kote = v; } get menpo() { return this.cB$.menpo; } set menpo(v) { this.cB$.menpo = v; }
  get spearTry() { return this.cB$.spearTry; } set spearTry(v) { this.cB$.spearTry = v; } get _gateFactor() { return this.cB$._gateFactor; } set _gateFactor(v) { this.cB$._gateFactor = v; }
  get _oldRe() { return this.cB$._oldRe; } set _oldRe(v) { this.cB$._oldRe = v; } get _chief() { return this.cB$._chief; } set _chief(v) { this.cB$._chief = v; }
  get sideTry() { return this.cB$.sideTry; } set sideTry(v) { this.cB$.sideTry = v; } get _talkFace() { return this.cB$._talkFace; } set _talkFace(v) { this.cB$._talkFace = v; }
  get kogashira() { return this.cB$.kogashira; } set kogashira(v) { this.cB$.kogashira = v; } get _mkT2() { return this.cB$._mkT2; } set _mkT2(v) { this.cB$._mkT2 = v; }
  get _run0() { return this.cB$._run0; } set _run0(v) { this.cB$._run0 = v; } get cornerUntil() { return this.cB$.cornerUntil; } set cornerUntil(v) { this.cB$.cornerUntil = v; }
  get bushoFightT() { return this.cB$.bushoFightT; } set bushoFightT(v) { this.cB$.bushoFightT = v; } get captured() { return this.cB$.captured; } set captured(v) { this.cB$.captured = v; }
  get k786Saw() { return this.cB$.k786Saw; } set k786Saw(v) { this.cB$.k786Saw = v; } get heroReach() { return this.cB$.heroReach; } set heroReach(v) { this.cB$.heroReach = v; }
  get heroWaitS() { return this.cB$.heroWaitS; } set heroWaitS(v) { this.cB$.heroWaitS = v; } get kosode() { return this.cB$.kosode; } set kosode(v) { this.cB$.kosode = v; }
  get kosodeCol() { return this.cB$.kosodeCol; } set kosodeCol(v) { this.cB$.kosodeCol = v; } get tkDetour() { return this.cB$.tkDetour; } set tkDetour(v) { this.cB$.tkDetour = v; }
  get _fewBackT() { return this.cB$._fewBackT; } set _fewBackT(v) { this.cB$._fewBackT = v; } get _k466c() { return this.cB$._k466c; } set _k466c(v) { this.cB$._k466c = v; }
  get _inabaStk() { return this.cB$._inabaStk; } set _inabaStk(v) { this.cB$._inabaStk = v; } get _rideChkT() { return this.cB$._rideChkT; } set _rideChkT(v) { this.cB$._rideChkT = v; }
  get _rideFoe() { return this.cB$._rideFoe; } set _rideFoe(v) { this.cB$._rideFoe = v; } get _taikoTaken() { return this.cB$._taikoTaken; } set _taikoTaken(v) { this.cB$._taikoTaken = v; }
  get backDone() { return this.cB$.backDone; } set backDone(v) { this.cB$.backDone = v; } get backT() { return this.cB$.backT; } set backT(v) { this.cB$.backT = v; }
  get ksPoint() { return this.cB$.ksPoint; } set ksPoint(v) { this.cB$.ksPoint = v; } get ksResult() { return this.cB$.ksResult; } set ksResult(v) { this.cB$.ksResult = v; }
  get squadRallyCheck() { return this.cB$.squadRallyCheck; } set squadRallyCheck(v) { this.cB$.squadRallyCheck = v; } get officerBackUntil() { return this.cB$.officerBackUntil; } set officerBackUntil(v) { this.cB$.officerBackUntil = v; }
  get officerSaved() { return this.cB$.officerSaved; } set officerSaved(v) { this.cB$.officerSaved = v; } get hoovesAt() { return this.cB$.hoovesAt; } set hoovesAt(v) { this.cB$.hoovesAt = v; }
  get keepInvuln() { return this.cB$.keepInvuln; } set keepInvuln(v) { this.cB$.keepInvuln = v; } get lastTech() { return this.cB$.lastTech; } set lastTech(v) { this.cB$.lastTech = v; }
  get tech() { return this.cB$.tech; } set tech(v) { this.cB$.tech = v; } get isTomo() { return this.cB$.isTomo; } set isTomo(v) { this.cB$.isTomo = v; }
  get sinkT() { return this.cB$.sinkT; } set sinkT(v) { this.cB$.sinkT = v; } get sinkY() { return this.cB$.sinkY; } set sinkY(v) { this.cB$.sinkY = v; }
  get _lgFrom() { return this.cB$._lgFrom; } set _lgFrom(v) { this.cB$._lgFrom = v; } get _lgJoinT() { return this.cB$._lgJoinT; } set _lgJoinT(v) { this.cB$._lgJoinT = v; }
  get _lgJoined() { return this.cB$._lgJoined; } set _lgJoined(v) { this.cB$._lgJoined = v; } get _lgMoved() { return this.cB$._lgMoved; } set _lgMoved(v) { this.cB$._lgMoved = v; }
  get _stdChase() { return this.cB$._stdChase; } set _stdChase(v) { this.cB$._stdChase = v; } get _tkBsN() { return this.cB$._tkBsN; } set _tkBsN(v) { this.cB$._tkBsN = v; }
  get _tkBsT() { return this.cB$._tkBsT; } set _tkBsT(v) { this.cB$._tkBsT = v; } get callT() { return this.cB$.callT; } set callT(v) { this.cB$.callT = v; }
  get _towerTop() { return this.cB$._towerTop; } set _towerTop(v) { this.cB$._towerTop = v; } get dirt() { return this.cB$.dirt; } set dirt(v) { this.cB$.dirt = v; }
  get facing() { return this.cB$.facing; } set facing(v) { this.cB$.facing = v; } get fitT() { return this.cB$.fitT; } set fitT(v) { this.cB$.fitT = v; }
  get fpk() { return this.cB$.fpk; } set fpk(v) { this.cB$.fpk = v; } get fuku() { return this.cB$.fuku; } set fuku(v) { this.cB$.fuku = v; }
  get hachi() { return this.cB$.hachi; } set hachi(v) { this.cB$.hachi = v; } get hero9() { return this.cB$.hero9; } set hero9(v) { this.cB$.hero9 = v; }
  get kbBowl() { return this.cB$.kbBowl; } set kbBowl(v) { this.cB$.kbBowl = v; } get kbLac() { return this.cB$.kbLac; } set kbLac(v) { this.cB$.kbLac = v; }
  get keb() { return this.cB$.keb; } set keb(v) { this.cB$.keb = v; } get lacquer() { return this.cB$.lacquer; } set lacquer(v) { this.cB$.lacquer = v; }
  get left() { return this.cB$.left; } set left(v) { this.cB$.left = v; } get mayRide() { return this.cB$.mayRide; } set mayRide(v) { this.cB$.mayRide = v; }
  get menpoStyle() { return this.cB$.menpoStyle; } set menpoStyle(v) { this.cB$.menpoStyle = v; } get mobbed() { return this.cB$.mobbed; } set mobbed(v) { this.cB$.mobbed = v; }
  get onGunResult() { return this.cB$.onGunResult; } set onGunResult(v) { this.cB$.onGunResult = v; } get playerFightAt() { return this.cB$.playerFightAt; } set playerFightAt(v) { this.cB$.playerFightAt = v; }
  get pole() { return this.cB$.pole; } set pole(v) { this.cB$.pole = v; } get saya() { return this.cB$.saya; } set saya(v) { this.cB$.saya = v; }
  get shu() { return this.cB$.shu; } set shu(v) { this.cB$.shu = v; } get spearLook() { return this.cB$.spearLook; } set spearLook(v) { this.cB$.spearLook = v; }
  get tier() { return this.cB$.tier; } set tier(v) { this.cB$.tier = v; } get trim() { return this.cB$.trim; } set trim(v) { this.cB$.trim = v; }
  get u_dodging() { return this.cB$.u_dodging; } set u_dodging(v) { this.cB$.u_dodging = v; } get weaponExtra() { return this.cB$.weaponExtra; } set weaponExtra(v) { this.cB$.weaponExtra = v; }
  get hitIncoming() { return this.cB$.hitIncoming; } set hitIncoming(v) { this.cB$.hitIncoming = v; } get hitKind() { return this.cB$.hitKind; } set hitKind(v) { this.cB$.hitKind = v; }
  get hitPart() { return this.cB$.hitPart; } set hitPart(v) { this.cB$.hitPart = v; } get _carryAt() { return this.cB$._carryAt; } set _carryAt(v) { this.cB$._carryAt = v; }
  get _carryFoe() { return this.cB$._carryFoe; } set _carryFoe(v) { this.cB$._carryFoe = v; } get hitArmor() { return this.cB$.hitArmor; } set hitArmor(v) { this.cB$.hitArmor = v; }
  get hitHorse() { return this.cB$.hitHorse; } set hitHorse(v) { this.cB$.hitHorse = v; } get rearGraceUntil() { return this.cB$.rearGraceUntil; } set rearGraceUntil(v) { this.cB$.rearGraceUntil = v; }
  get rearWarnExpires() { return this.cB$.rearWarnExpires; } set rearWarnExpires(v) { this.cB$.rearWarnExpires = v; } get _k808T() { return this.cB$._k808T; } set _k808T(v) { this.cB$._k808T = v; }
  get allyOk() { return this.cB$.allyOk; } set allyOk(v) { this.cB$.allyOk = v; } get chiefNext() { return this.cB$.chiefNext; } set chiefNext(v) { this.cB$.chiefNext = v; }
  get _k466H() { return this.cB$._k466H; } set _k466H(v) { this.cB$._k466H = v; } get cmdRideT() { return this.cB$.cmdRideT; } set cmdRideT(v) { this.cB$.cmdRideT = v; }
  get cmdSide() { return this.cB$.cmdSide; } set cmdSide(v) { this.cB$.cmdSide = v; } get marchDeco() { return this.cB$.marchDeco; } set marchDeco(v) { this.cB$.marchDeco = v; }
  get _mwL() { return this.cB$._mwL; } set _mwL(v) { this.cB$._mwL = v; } get _mwS() { return this.cB$._mwS; } set _mwS(v) { this.cB$._mwS = v; }
  get _noHurtLast() { return this.cB$._noHurtLast; } set _noHurtLast(v) { this.cB$._noHurtLast = v; } get _noHurtN() { return this.cB$._noHurtN; } set _noHurtN(v) { this.cB$._noHurtN = v; }
  get _noHurtT() { return this.cB$._noHurtT; } set _noHurtT(v) { this.cB$._noHurtT = v; } get isUma() { return this.cB$.isUma; } set isUma(v) { this.cB$.isUma = v; }
  get playerHitCap() { return this.cB$.playerHitCap; } set playerHitCap(v) { this.cB$.playerHitCap = v; } get _k708Again() { return this.cB$._k708Again; } set _k708Again(v) { this.cB$._k708Again = v; }
  get _refuseGraceT() { return this.cB$._refuseGraceT; } set _refuseGraceT(v) { this.cB$._refuseGraceT = v; } get killAnnounced() { return this.cB$.killAnnounced; } set killAnnounced(v) { this.cB$.killAnnounced = v; }
  get killCryT() { return this.cB$.killCryT; } set killCryT(v) { this.cB$.killCryT = v; } get lastStand() { return this.cB$.lastStand; } set lastStand(v) { this.cB$.lastStand = v; }
  get _fightMid() { return this.cB$._fightMid; } set _fightMid(v) { this.cB$._fightMid = v; } get _loopPoint() { return this.cB$._loopPoint; } set _loopPoint(v) { this.cB$._loopPoint = v; }
  get _tkRunnerFoot() { return this.cB$._tkRunnerFoot; } set _tkRunnerFoot(v) { this.cB$._tkRunnerFoot = v; } get _tkStuckP() { return this.cB$._tkStuckP; } set _tkStuckP(v) { this.cB$._tkStuckP = v; }
  get _yariFlinch() { return this.cB$._yariFlinch; } set _yariFlinch(v) { this.cB$._yariFlinch = v; } get appearance() { return this.cB$.appearance; } set appearance(v) { this.cB$.appearance = v; }
  get backSayT() { return this.cB$.backSayT; } set backSayT(v) { this.cB$.backSayT = v; } get faction() { return this.cB$.faction; } set faction(v) { this.cB$.faction = v; }
  get heroDmg() { return this.cB$.heroDmg; } set heroDmg(v) { this.cB$.heroDmg = v; } get heroHitAt() { return this.cB$.heroHitAt; } set heroHitAt(v) { this.cB$.heroHitAt = v; }
  get loopSide() { return this.cB$.loopSide; } set loopSide(v) { this.cB$.loopSide = v; } get loopT() { return this.cB$.loopT; } set loopT(v) { this.cB$.loopT = v; }
  get tkCut() { return this.cB$.tkCut; } set tkCut(v) { this.cB$.tkCut = v; } get waterBodyLevel() { return this.cB$.waterBodyLevel; } set waterBodyLevel(v) { this.cB$.waterBodyLevel = v; }
  get _guideWayWant() { return this.cB$._guideWayWant; } set _guideWayWant(v) { this.cB$._guideWayWant = v; } get _cvKeep() { return this.cB$._cvKeep; } set _cvKeep(v) { this.cB$._cvKeep = v; }
  get jinchuCheckT() { return this.cB$.jinchuCheckT; } set jinchuCheckT(v) { this.cB$.jinchuCheckT = v; } get noFlee() { return this.cB$.noFlee; } set noFlee(v) { this.cB$.noFlee = v; }
  get nanori() { return this.cB$.nanori; } set nanori(v) { this.cB$.nanori = v; } get attackWarnAt() { return this.cB$.attackWarnAt; } set attackWarnAt(v) { this.cB$.attackWarnAt = v; }
  get attackWarnLast() { return this.cB$.attackWarnLast; } set attackWarnLast(v) { this.cB$.attackWarnLast = v; } get _warnFreeFor() { return this.cB$._warnFreeFor; } set _warnFreeFor(v) { this.cB$._warnFreeFor = v; }
  get spearStagT() { return this.cB$.spearStagT; } set spearStagT(v) { this.cB$.spearStagT = v; } get heroWaitT() { return this.cB$.heroWaitT; } set heroWaitT(v) { this.cB$.heroWaitT = v; }
  get stepBackT() { return this.cB$.stepBackT; } set stepBackT(v) { this.cB$.stepBackT = v; } get _fieldWay() { return this.cB$._fieldWay; } set _fieldWay(v) { this.cB$._fieldWay = v; }
  get _strayP() { return this.cB$._strayP; } set _strayP(v) { this.cB$._strayP = v; } get _strayN() { return this.cB$._strayN; } set _strayN(v) { this.cB$._strayN = v; }
  get _asPt() { return this.cC$._asPt; } set _asPt(v) { this.cC$._asPt = v; } get _thPx() { return this.cC$._thPx; } set _thPx(v) { this.cC$._thPx = v; }
  get _thPy() { return this.cC$._thPy; } set _thPy(v) { this.cC$._thPy = v; } get _thPz() { return this.cC$._thPz; } set _thPz(v) { this.cC$._thPz = v; }
  get _thCx() { return this.cC$._thCx; } set _thCx(v) { this.cC$._thCx = v; } get _thCy() { return this.cC$._thCy; } set _thCy(v) { this.cC$._thCy = v; }
  get _thCz() { return this.cC$._thCz; } set _thCz(v) { this.cC$._thCz = v; } get honnoCloth() { return this.cC$.honnoCloth; } set honnoCloth(v) { this.cC$.honnoCloth = v; }
  get obi() { return this.cC$.obi; } set obi(v) { this.cC$.obi = v; } get skin() { return this.cC$.skin; } set skin(v) { this.cC$.skin = v; }
  get doorT() { return this.cC$.doorT; } set doorT(v) { this.cC$.doorT = v; } get doorPt() { return this.cC$.doorPt; } set doorPt(v) { this.cC$.doorPt = v; }
  get _fbWant() { return this.cC$._fbWant; } set _fbWant(v) { this.cC$._fbWant = v; } get _fbFace() { return this.cC$._fbFace; } set _fbFace(v) { this.cC$._fbFace = v; }
  get _fbSpd() { return this.cC$._fbSpd; } set _fbSpd(v) { this.cC$._fbSpd = v; } get _fbDid() { return this.cC$._fbDid; } set _fbDid(v) { this.cC$._fbDid = v; }
  get honnoExpression() { return this.cC$.honnoExpression; } set honnoExpression(v) { this.cC$.honnoExpression = v; } get _k452T() { return this.cC$._k452T; } set _k452T(v) { this.cC$._k452T = v; }
  get _k452X() { return this.cC$._k452X; } set _k452X(v) { this.cC$._k452X = v; } get _k452Z() { return this.cC$._k452Z; } set _k452Z(v) { this.cC$._k452Z = v; }
  get _k452N() { return this.cC$._k452N; } set _k452N(v) { this.cC$._k452N = v; } get _zenyaKind() { return this.cC$._zenyaKind; } set _zenyaKind(v) { this.cC$._zenyaKind = v; }
  get _zenyaVis() { return this.cC$._zenyaVis; } set _zenyaVis(v) { this.cC$._zenyaVis = v; } get forceSpd() { return this.cC$.forceSpd; } set forceSpd(v) { this.cC$.forceSpd = v; }
  get honnoLossCounted() { return this.cC$.honnoLossCounted; } set honnoLossCounted(v) { this.cC$.honnoLossCounted = v; } get honnoRest() { return this.cC$.honnoRest; } set honnoRest(v) { this.cC$.honnoRest = v; }
  get _gotenOut() { return this.cC$._gotenOut; } set _gotenOut(v) { this.cC$._gotenOut = v; } get _tdefPrev() { return this.cC$._tdefPrev; } set _tdefPrev(v) { this.cC$._tdefPrev = v; }
  get _tdefHighPrev() { return this.cC$._tdefHighPrev; } set _tdefHighPrev(v) { this.cC$._tdefHighPrev = v; } get parkView() { return this.cC$.parkView; } set parkView(v) { this.cC$.parkView = v; }
  get parkHid() { return this.cC$.parkHid; } set parkHid(v) { this.cC$.parkHid = v; } get _colupDone() { return this.cC$._colupDone; } set _colupDone(v) { this.cC$._colupDone = v; }
  get _f51k() { return this.cC$._f51k; } set _f51k(v) { this.cC$._f51k = v; } get _hatL() { return this.cC$._hatL; } set _hatL(v) { this.cC$._hatL = v; }
  get _hatK() { return this.cC$._hatK; } set _hatK(v) { this.cC$._hatK = v; } get _tkFw() { return this.cC$._tkFw; } set _tkFw(v) { this.cC$._tkFw = v; }
  get yariOpenUntil() { return this.cC$.yariOpenUntil; } set yariOpenUntil(v) { this.cC$.yariOpenUntil = v; } get _tkNoTg() { return this.cC$._tkNoTg; } set _tkNoTg(v) { this.cC$._tkNoTg = v; }
  get _tkNoTgT() { return this.cC$._tkNoTgT; } set _tkNoTgT(v) { this.cC$._tkNoTgT = v; } get reliefPoint() { return this.cC$.reliefPoint; } set reliefPoint(v) { this.cC$.reliefPoint = v; }
  get reliefX() { return this.cC$.reliefX; } set reliefX(v) { this.cC$.reliefX = v; } get reliefZ() { return this.cC$.reliefZ; } set reliefZ(v) { this.cC$.reliefZ = v; }
  get reliefUntil() { return this.cC$.reliefUntil; } set reliefUntil(v) { this.cC$.reliefUntil = v; } get reliefAgainAt() { return this.cC$.reliefAgainAt; } set reliefAgainAt(v) { this.cC$.reliefAgainAt = v; }
  get reliefOrder() { return this.cC$.reliefOrder; } set reliefOrder(v) { this.cC$.reliefOrder = v; } get groundFlag() { return this.cC$.groundFlag; } set groundFlag(v) { this.cC$.groundFlag = v; }
  get _pu() { return this.cC$._pu; } set _pu(v) { this.cC$._pu = v; } get groundDrawCost() { return this.cC$.groundDrawCost; } set groundDrawCost(v) { this.cC$.groundDrawCost = v; }
  get _okeWay() { return this.cC$._okeWay; } set _okeWay(v) { this.cC$._okeWay = v; } get _hidMoved() { return this.cC$._hidMoved; } set _hidMoved(v) { this.cC$._hidMoved = v; }
  get _yrBack() { return this.cC$._yrBack; } set _yrBack(v) { this.cC$._yrBack = v; } get okeHitHp() { return this.cC$.okeHitHp; } set okeHitHp(v) { this.cC$.okeHitHp = v; }
  get okeDamageUntil() { return this.cC$.okeDamageUntil; } set okeDamageUntil(v) { this.cC$.okeDamageUntil = v; } get okeHitUntil() { return this.cC$.okeHitUntil; } set okeHitUntil(v) { this.cC$.okeHitUntil = v; }
  get okeBlockUntil() { return this.cC$.okeBlockUntil; } set okeBlockUntil(v) { this.cC$.okeBlockUntil = v; } get _yrS() { return this.cC$._yrS; } set _yrS(v) { this.cC$._yrS = v; }
  get _okeD2() { return this.cC$._okeD2; } set _okeD2(v) { this.cC$._okeD2 = v; } get _edgeIn() { return this.cC$._edgeIn; } set _edgeIn(v) { this.cC$._edgeIn = v; }
  get guardCd() { return this.cC$.guardCd; } set guardCd(v) { this.cC$.guardCd = v; } get lordHome() { return this.cC$.lordHome; } set lordHome(v) { this.cC$.lordHome = v; }
  get _okeStageWay() { return this.cC$._okeStageWay; } set _okeStageWay(v) { this.cC$._okeStageWay = v; } get umaLean() { return this.cC$.umaLean; } set umaLean(v) { this.cC$.umaLean = v; }
  get _recov() { return this.cC$._recov; } set _recov(v) { this.cC$._recov = v; } get k786cut() { return this.cC$.k786cut; } set k786cut(v) { this.cC$.k786cut = v; }
  get deathType() { return this.cC$.deathType; } set deathType(v) { this.cC$.deathType = v; } get _n10() { return this.cC$._n10; } set _n10(v) { this.cC$._n10 = v; }
  get motionContact() { return this.cC$.motionContact; } set motionContact(v) { this.cC$.motionContact = v; } get motionBodySpace() { return this.cC$.motionBodySpace; } set motionBodySpace(v) { this.cC$.motionBodySpace = v; }
  get near10() { return this.cC$.near10; } set near10(v) { this.cC$.near10 = v; } get _shParent() { return this.cC$._shParent; } set _shParent(v) { this.cC$._shParent = v; }
  get _btIn() { return this.cC$._btIn; } set _btIn(v) { this.cC$._btIn = v; } get perchVat() { return this.cC$.perchVat; } set perchVat(v) { this.cC$.perchVat = v; }
  get tower() { return this.cC$.tower; } set tower(v) { this.cC$.tower = v; } get yoseShield() { return this.cC$.yoseShield; } set yoseShield(v) { this.cC$.yoseShield = v; }
  get footOnly() { return this.cC$.footOnly; } set footOnly(v) { this.cC$.footOnly = v; } get shR0At() { return this.cC$.shR0At; } set shR0At(v) { this.cC$.shR0At = v; }
  get shR0Blocked() { return this.cC$.shR0Blocked; } set shR0Blocked(v) { this.cC$.shR0Blocked = v; } get shInAt() { return this.cC$.shInAt; } set shInAt(v) { this.cC$.shInAt = v; }
  get shInBlocked() { return this.cC$.shInBlocked; } set shInBlocked(v) { this.cC$.shInBlocked = v; } get hpFloor() { return this.cC$.hpFloor; } set hpFloor(v) { this.cC$.hpFloor = v; }
  get anchorPos() { return this.cC$.anchorPos; } set anchorPos(v) { this.cC$.anchorPos = v; } get _k153Leave() { return this.cC$._k153Leave; } set _k153Leave(v) { this.cC$._k153Leave = v; }
  get _fieldWant() { return this.cC$._fieldWant; } set _fieldWant(v) { this.cC$._fieldWant = v; } get _huX() { return this.cC$._huX; } set _huX(v) { this.cC$._huX = v; }
  get _huZ() { return this.cC$._huZ; } set _huZ(v) { this.cC$._huZ = v; } get _huI() { return this.cC$._huI; } set _huI(v) { this.cC$._huI = v; }
  get _huA() { return this.cC$._huA; } set _huA(v) { this.cC$._huA = v; } get _huNo() { return this.cC$._huNo; } set _huNo(v) { this.cC$._huNo = v; }
  get _huGo() { return this.cC$._huGo; } set _huGo(v) { this.cC$._huGo = v; } get _hu() { return this.cC$._hu; } set _hu(v) { this.cC$._hu = v; }
  get _huSt() { return this.cC$._huSt; } set _huSt(v) { this.cC$._huSt = v; } get _mkPlayerD() { return this.cC$._mkPlayerD; } set _mkPlayerD(v) { this.cC$._mkPlayerD = v; }
  get _mkKey() { return this.cC$._mkKey; } set _mkKey(v) { this.cC$._mkKey = v; } get _mkWaiting() { return this.cC$._mkWaiting; } set _mkWaiting(v) { this.cC$._mkWaiting = v; }
  get _mkWait() { return this.cC$._mkWait; } set _mkWait(v) { this.cC$._mkWait = v; } get _mkRun0() { return this.cC$._mkRun0; } set _mkRun0(v) { this.cC$._mkRun0 = v; }
  get _ikWoT() { return this.cC$._ikWoT; } set _ikWoT(v) { this.cC$._ikWoT = v; } get _swFl() { return this.cC$._swFl; } set _swFl(v) { this.cC$._swFl = v; }
  get _daiOutWay() { return this.cC$._daiOutWay; } set _daiOutWay(v) { this.cC$._daiOutWay = v; } get _tnFadeAt() { return this.cC$._tnFadeAt; } set _tnFadeAt(v) { this.cC$._tnFadeAt = v; }
  get _ttSt() { return this.cC$._ttSt; } set _ttSt(v) { this.cC$._ttSt = v; } get _shini() { return this.cC$._shini; } set _shini(v) { this.cC$._shini = v; }
  get _shiniFloor() { return this.cC$._shiniFloor; } set _shiniFloor(v) { this.cC$._shiniFloor = v; } get _shiniMou() { return this.cC$._shiniMou; } set _shiniMou(v) { this.cC$._shiniMou = v; }
  get _shiniRear() { return this.cC$._shiniRear; } set _shiniRear(v) { this.cC$._shiniRear = v; } get _shiniHp() { return this.cC$._shiniHp; } set _shiniHp(v) { this.cC$._shiniHp = v; }
  get _shiniHpT() { return this.cC$._shiniHpT; } set _shiniHpT(v) { this.cC$._shiniHpT = v; } get _shiniBackT() { return this.cC$._shiniBackT; } set _shiniBackT(v) { this.cC$._shiniBackT = v; }
  get _shiniCd() { return this.cC$._shiniCd; } set _shiniCd(v) { this.cC$._shiniCd = v; } get _f12fb() { return this.cC$._f12fb; } set _f12fb(v) { this.cC$._f12fb = v; }
  get _k390d() { return this.cC$._k390d; } set _k390d(v) { this.cC$._k390d = v; } get _fwQ() { return this.cC$._fwQ; } set _fwQ(v) { this.cC$._fwQ = v; }
  get _skF() { return this.cC$._skF; } set _skF(v) { this.cC$._skF = v; } get _fenceWay() { return this.cC$._fenceWay; } set _fenceWay(v) { this.cC$._fenceWay = v; }
  get _lsRare() { return this.cC$._lsRare; } set _lsRare(v) { this.cC$._lsRare = v; } get _k11Wu() { return this.cC$._k11Wu; } set _k11Wu(v) { this.cC$._k11Wu = v; }
  get _inMoat() { return this.cC$._inMoat; } set _inMoat(v) { this.cC$._inMoat = v; } get _k11Born() { return this.cC$._k11Born; } set _k11Born(v) { this.cC$._k11Born = v; }
  get _k11tnp() { return this.cC$._k11tnp; } set _k11tnp(v) { this.cC$._k11tnp = v; } get _ramWay() { return this.cC$._ramWay; } set _ramWay(v) { this.cC$._ramWay = v; }
  get _sanadaFollow() { return this.cC$._sanadaFollow; } set _sanadaFollow(v) { this.cC$._sanadaFollow = v; } get _sanadaStep() { return this.cC$._sanadaStep; } set _sanadaStep(v) { this.cC$._sanadaStep = v; }
  get _sdSh() { return this.cC$._sdSh; } set _sdSh(v) { this.cC$._sdSh = v; } get _spF() { return this.cC$._spF; } set _spF(v) { this.cC$._spF = v; }
  get _spStep() { return this.cC$._spStep; } set _spStep(v) { this.cC$._spStep = v; } get _twOff() { return this.cC$._twOff; } set _twOff(v) { this.cC$._twOff = v; }
  get _swWh() { return this.cC$._swWh; } set _swWh(v) { this.cC$._swWh = v; } get _ysAt() { return this.cC$._ysAt; } set _ysAt(v) { this.cC$._ysAt = v; }
  get _mk13T() { return this.cC$._mk13T; } set _mk13T(v) { this.cC$._mk13T = v; } get dead() { return this.cC$.dead; } set dead(v) { this.cC$.dead = v; }
  get _k390lone() { return this.cC$._k390lone; } set _k390lone(v) { this.cC$._k390lone = v; } get openingShot() { return this.cC$.openingShot; } set openingShot(v) { this.cC$.openingShot = v; }
  get allyLine() { return this.cC$.allyLine; } set allyLine(v) { this.cC$.allyLine = v; } get _nest() { return this.cC$._nest; } set _nest(v) { this.cC$._nest = v; }
  get _seat() { return this.cC$._seat; } set _seat(v) { this.cC$._seat = v; } get tatake() { return this.cC$.tatake; } set tatake(v) { this.cC$.tatake = v; }
  get _hjVia() { return this.cC$._hjVia; } set _hjVia(v) { this.cC$._hjVia = v; } get campProtected() { return this.cC$.campProtected; } set campProtected(v) { this.cC$.campProtected = v; }
  get fleePathIdx() { return this.cC$.fleePathIdx; } set fleePathIdx(v) { this.cC$.fleePathIdx = v; } get hailed() { return this.cC$.hailed; } set hailed(v) { this.cC$.hailed = v; }
  get _riverWant() { return this.cC$._riverWant; } set _riverWant(v) { this.cC$._riverWant = v; } get corpseFloorY() { return this.cC$.corpseFloorY; } set corpseFloorY(v) { this.cC$.corpseFloorY = v; }
  get bozu() { return this.cC$.bozu; } set bozu(v) { this.cC$.bozu = v; } get _chore() { return this.cC$._chore; } set _chore(v) { this.cC$._chore = v; }
  get _choreT() { return this.cC$._choreT; } set _choreT(v) { this.cC$._choreT = v; } get _tackJ() { return this.cC$._tackJ; } set _tackJ(v) { this.cC$._tackJ = v; }
  get _innerEntry() { return this.cC$._innerEntry; } set _innerEntry(v) { this.cC$._innerEntry = v; } get _innerExit() { return this.cC$._innerExit; } set _innerExit(v) { this.cC$._innerExit = v; }
  get _innerRoom() { return this.cC$._innerRoom; } set _innerRoom(v) { this.cC$._innerRoom = v; } get _innerStair() { return this.cC$._innerStair; } set _innerStair(v) { this.cC$._innerStair = v; }
  get _innerStep() { return this.cC$._innerStep; } set _innerStep(v) { this.cC$._innerStep = v; } get _innerWay() { return this.cC$._innerWay; } set _innerWay(v) { this.cC$._innerWay = v; }
  get porterLoad() { return this.cC$.porterLoad; } set porterLoad(v) { this.cC$.porterLoad = v; } get kato() { return this.cC$.kato; } set kato(v) { this.cC$.kato = v; }
  get kazuki() { return this.cC$.kazuki; } set kazuki(v) { this.cC$.kazuki = v; } get kesa() { return this.cC$.kesa; } set kesa(v) { this.cC$.kesa = v; }
  get monk() { return this.cC$.monk; } set monk(v) { this.cC$.monk = v; } get soheiV() { return this.cC$.soheiV; } set soheiV(v) { this.cC$.soheiV = v; }
  get k537() { return this.cC$.k537; } set k537(v) { this.cC$.k537 = v; } get __mscT() { return this.cC$.__mscT; } set __mscT(v) { this.cC$.__mscT = v; }
  get _shRun0() { return this.cC$._shRun0; } set _shRun0(v) { this.cC$._shRun0 = v; } get haramaki() { return this.cC$.haramaki; } set haramaki(v) { this.cC$.haramaki = v; }
  get _mkFar() { return this.cC$._mkFar; } set _mkFar(v) { this.cC$._mkFar = v; } get _okFootAt() { return this.cC$._okFootAt; } set _okFootAt(v) { this.cC$._okFootAt = v; }
  get _okFootBeat() { return this.cC$._okFootBeat; } set _okFootBeat(v) { this.cC$._okFootBeat = v; } get _okFootBraceLoad() { return this.cC$._okFootBraceLoad; } set _okFootBraceLoad(v) { this.cC$._okFootBraceLoad = v; }
  get _okFootX() { return this.cC$._okFootX; } set _okFootX(v) { this.cC$._okFootX = v; } get _okFootZ() { return this.cC$._okFootZ; } set _okFootZ(v) { this.cC$._okFootZ = v; }
  get _stOshi() { return this.cC$._stOshi; } set _stOshi(v) { this.cC$._stOshi = v; } get odawaraFootX() { return this.cC$.odawaraFootX; } set odawaraFootX(v) { this.cC$.odawaraFootX = v; }
  get tennojiGrounded() { return this.cC$.tennojiGrounded; } set tennojiGrounded(v) { this.cC$.tennojiGrounded = v; } get iwaSlopeFeet() { return this.cC$.iwaSlopeFeet; } set iwaSlopeFeet(v) { this.cC$.iwaSlopeFeet = v; }
  get igaGrounded() { return this.cC$.igaGrounded; } set igaGrounded(v) { this.cC$.igaGrounded = v; } get passCarry() { return this.cC$.passCarry; } set passCarry(v) { this.cC$.passCarry = v; }
  get _slN() { return this.cC$._slN; } set _slN(v) { this.cC$._slN = v; } get _iwEntering() { return this.cC$._iwEntering; } set _iwEntering(v) { this.cC$._iwEntering = v; }
  get _iwExit() { return this.cC$._iwExit; } set _iwExit(v) { this.cC$._iwExit = v; } get _iwGatherReturn() { return this.cC$._iwGatherReturn; } set _iwGatherReturn(v) { this.cC$._iwGatherReturn = v; }
  get iwEarthTravel() { return this.cC$.iwEarthTravel; } set iwEarthTravel(v) { this.cC$.iwEarthTravel = v; } get iwEarthX() { return this.cC$.iwEarthX; } set iwEarthX(v) { this.cC$.iwEarthX = v; }
  get iwEarthZ() { return this.cC$.iwEarthZ; } set iwEarthZ(v) { this.cC$.iwEarthZ = v; } get sunoFootTravel() { return this.cC$.sunoFootTravel; } set sunoFootTravel(v) { this.cC$.sunoFootTravel = v; }
  get sunoFootX() { return this.cC$.sunoFootX; } set sunoFootX(v) { this.cC$.sunoFootX = v; } get sunoFootZ() { return this.cC$.sunoFootZ; } set sunoFootZ(v) { this.cC$.sunoFootZ = v; }
  get _hStr() { return this.cC$._hStr; } set _hStr(v) { this.cC$._hStr = v; } get _hfAt() { return this.cC$._hfAt; } set _hfAt(v) { this.cC$._hfAt = v; }
  get _odaniWay() { return this.cC$._odaniWay; } set _odaniWay(v) { this.cC$._odaniWay = v; } get toneFleeVoiceAt() { return this.cC$.toneFleeVoiceAt; } set toneFleeVoiceAt(v) { this.cC$.toneFleeVoiceAt = v; }
  get toneFootBeat() { return this.cC$.toneFootBeat; } set toneFootBeat(v) { this.cC$.toneFootBeat = v; } get toneFootDir() { return this.cC$.toneFootDir; } set toneFootDir(v) { this.cC$.toneFootDir = v; }
  get toneFootHiddenStep() { return this.cC$.toneFootHiddenStep; } set toneFootHiddenStep(v) { this.cC$.toneFootHiddenStep = v; } get toneFootPhase() { return this.cC$.toneFootPhase; } set toneFootPhase(v) { this.cC$.toneFootPhase = v; }
  get toneFootTravel() { return this.cC$.toneFootTravel; } set toneFootTravel(v) { this.cC$.toneFootTravel = v; } get toneFootX() { return this.cC$.toneFootX; } set toneFootX(v) { this.cC$.toneFootX = v; }
  get toneFootY() { return this.cC$.toneFootY; } set toneFootY(v) { this.cC$.toneFootY = v; } get toneFootZ() { return this.cC$.toneFootZ; } set toneFootZ(v) { this.cC$.toneFootZ = v; }
  get _k12s() { return this.cC$._k12s; } set _k12s(v) { this.cC$._k12s = v; } get flagMat() { return this.cC$.flagMat; } set flagMat(v) { this.cC$.flagMat = v; }
  get _skwMemo() { return this.cC$._skwMemo; } set _skwMemo(v) { this.cC$._skwMemo = v; } get _k02BackDirect() { return this.cC$._k02BackDirect; } set _k02BackDirect(v) { this.cC$._k02BackDirect = v; }
  get tedoWd() { return this.cC$.tedoWd; } set tedoWd(v) { this.cC$.tedoWd = v; } get _otaWallBack() { return this.cC$._otaWallBack; } set _otaWallBack(v) { this.cC$._otaWallBack = v; }
  get _otaWay() { return this.cC$._otaWay; } set _otaWay(v) { this.cC$._otaWay = v; } get _shinoWant() { return this.cC$._shinoWant; } set _shinoWant(v) { this.cC$._shinoWant = v; }
  get _kishuWay() { return this.cC$._kishuWay; } set _kishuWay(v) { this.cC$._kishuWay = v; } get _kgOff() { return this.cC$._kgOff; } set _kgOff(v) { this.cC$._kgOff = v; }
  get _t07HonWay() { return this.cC$._t07HonWay; } set _t07HonWay(v) { this.cC$._t07HonWay = v; } get _ngWay() { return this.cC$._ngWay; } set _ngWay(v) { this.cC$._ngWay = v; }
  get _t11Way() { return this.cC$._t11Way; } set _t11Way(v) { this.cC$._t11Way = v; } get _ariWay() { return this.cC$._ariWay; } set _ariWay(v) { this.cC$._ariWay = v; }
  get _k07Way() { return this.cC$._k07Way; } set _k07Way(v) { this.cC$._k07Way = v; } get tennojiFootBeat() { return this.cC$.tennojiFootBeat; } set tennojiFootBeat(v) { this.cC$.tennojiFootBeat = v; }
  get tennojiGroundUntil() { return this.cC$.tennojiGroundUntil; } set tennojiGroundUntil(v) { this.cC$.tennojiGroundUntil = v; } get tennojiGroundX() { return this.cC$.tennojiGroundX; } set tennojiGroundX(v) { this.cC$.tennojiGroundX = v; }
  get tennojiGroundY() { return this.cC$.tennojiGroundY; } set tennojiGroundY(v) { this.cC$.tennojiGroundY = v; } get tennojiGroundZ() { return this.cC$.tennojiGroundZ; } set tennojiGroundZ(v) { this.cC$.tennojiGroundZ = v; }
  get shipPost() { return this.cC$.shipPost; } set shipPost(v) { this.cC$.shipPost = v; } get tedoBreath() { return this.cC$.tedoBreath; } set tedoBreath(v) { this.cC$.tedoBreath = v; }
  get tedoLog() { return this.cC$.tedoLog; } set tedoLog(v) { this.cC$.tedoLog = v; } get _igaCampWay() { return this.cC$._igaCampWay; } set _igaCampWay(v) { this.cC$._igaCampWay = v; }
  get _hirataFord() { return this.cC$._hirataFord; } set _hirataFord(v) { this.cC$._hirataFord = v; } get _dikeGate() { return this.cC$._dikeGate; } set _dikeGate(v) { this.cC$._dikeGate = v; }
  get _k16Seen() { return this.cC$._k16Seen; } set _k16Seen(v) { this.cC$._k16Seen = v; } get _k16SeenAt() { return this.cC$._k16SeenAt; } set _k16SeenAt(v) { this.cC$._k16SeenAt = v; }
  get _k03Tn() { return this.cC$._k03Tn; } set _k03Tn(v) { this.cC$._k03Tn = v; } get tedoWait() { return this.cC$.tedoWait; } set tedoWait(v) { this.cC$.tedoWait = v; }
  get shipBoat() { return this.cC$.shipBoat; } set shipBoat(v) { this.cC$.shipBoat = v; } get shipHold() { return this.cC$.shipHold; } set shipHold(v) { this.cC$.shipHold = v; }
  get shipLocal() { return this.cC$.shipLocal; } set shipLocal(v) { this.cC$.shipLocal = v; } get shipTransit() { return this.cC$.shipTransit; } set shipTransit(v) { this.cC$.shipTransit = v; }
  get _contactMudWeight() { return this.cC$._contactMudWeight; } set _contactMudWeight(v) { this.cC$._contactMudWeight = v; } get _uedaWay() { return this.cC$._uedaWay; } set _uedaWay(v) { this.cC$._uedaWay = v; }
  get _k02Way() { return this.cC$._k02Way; } set _k02Way(v) { this.cC$._k02Way = v; } get _hieiWay() { return this.cC$._hieiWay; } set _hieiWay(v) { this.cC$._hieiWay = v; }
  get kzHost() { return this.cC$.kzHost; } set kzHost(v) { this.cC$.kzHost = v; } get toneFootHeading() { return this.cC$.toneFootHeading; } set toneFootHeading(v) { this.cC$.toneFootHeading = v; }
  get toneFootHidden() { return this.cC$.toneFootHidden; } set toneFootHidden(v) { this.cC$.toneFootHidden = v; } get tedoSwimTo() { return this.cC$.tedoSwimTo; } set tedoSwimTo(v) { this.cC$.tedoSwimTo = v; }
  get _toneWay() { return this.cC$._toneWay; } set _toneWay(v) { this.cC$._toneWay = v; } get _mkFace() { return this.cC$._mkFace; } set _mkFace(v) { this.cC$._mkFace = v; }
  get _mkPit() { return this.cC$._mkPit; } set _mkPit(v) { this.cC$._mkPit = v; } get _kzPark() { return this.cC$._kzPark; } set _kzPark(v) { this.cC$._kzPark = v; }
  get toneStepDX() { return this.cC$.toneStepDX; } set toneStepDX(v) { this.cC$.toneStepDX = v; } get toneStepDZ() { return this.cC$.toneStepDZ; } set toneStepDZ(v) { this.cC$.toneStepDZ = v; }
  get toneStepFoot() { return this.cC$.toneStepFoot; } set toneStepFoot(v) { this.cC$.toneStepFoot = v; } get toneStepGap() { return this.cC$.toneStepGap; } set toneStepGap(v) { this.cC$.toneStepGap = v; }
  get toneStepHeading() { return this.cC$.toneStepHeading; } set toneStepHeading(v) { this.cC$.toneStepHeading = v; } get toneStepScrape() { return this.cC$.toneStepScrape; } set toneStepScrape(v) { this.cC$.toneStepScrape = v; }
  get toneStepSpeed() { return this.cC$.toneStepSpeed; } set toneStepSpeed(v) { this.cC$.toneStepSpeed = v; } get toneStepX() { return this.cC$.toneStepX; } set toneStepX(v) { this.cC$.toneStepX = v; }
  get toneStepY() { return this.cC$.toneStepY; } set toneStepY(v) { this.cC$.toneStepY = v; } get toneStepZ() { return this.cC$.toneStepZ; } set toneStepZ(v) { this.cC$.toneStepZ = v; }
  get toneFootHuman() { return this.cC$.toneFootHuman; } set toneFootHuman(v) { this.cC$.toneFootHuman = v; } get _mkLowT() { return this.cC$._mkLowT; } set _mkLowT(v) { this.cC$._mkLowT = v; }
  get _sanWay() { return this.cC$._sanWay; } set _sanWay(v) { this.cC$._sanWay = v; } get _mkStall() { return this.cC$._mkStall; } set _mkStall(v) { this.cC$._mkStall = v; }
  get _ikStall() { return this.cC$._ikStall; } set _ikStall(v) { this.cC$._ikStall = v; } get toneLandingAt() { return this.cC$.toneLandingAt; } set toneLandingAt(v) { this.cC$.toneLandingAt = v; }
  get _t11GateWay() { return this.cC$._t11GateWay; } set _t11GateWay(v) { this.cC$._t11GateWay = v; } get _convoyArc() { return this.cC$._convoyArc; } set _convoyArc(v) { this.cC$._convoyArc = v; }
  get _hirataWay() { return this.cC$._hirataWay; } set _hirataWay(v) { this.cC$._hirataWay = v; } get _k03Way() { return this.cC$._k03Way; } set _k03Way(v) { this.cC$._k03Way = v; }
  get _k01Way() { return this.cC$._k01Way; } set _k01Way(v) { this.cC$._k01Way = v; } get _k02Maku() { return this.cC$._k02Maku; } set _k02Maku(v) { this.cC$._k02Maku = v; }
  get noRed() { return this.cC$.noRed; } set noRed(v) { this.cC$.noRed = v; } get _sanFrom() { return this.cC$._sanFrom; } set _sanFrom(v) { this.cC$._sanFrom = v; }
  get _sanRPm() { return this.cC$._sanRPm; } set _sanRPm(v) { this.cC$._sanRPm = v; } get _sanTo() { return this.cC$._sanTo; } set _sanTo(v) { this.cC$._sanTo = v; }
  get _okWay() { return this.cD$._okWay; } set _okWay(v) { this.cD$._okWay = v; } get _kLag() { return this.cD$._kLag; } set _kLag(v) { this.cD$._kLag = v; }
  get _iwSlopeForward() { return this.cD$._iwSlopeForward; } set _iwSlopeForward(v) { this.cD$._iwSlopeForward = v; } get _iwSlopeHeading() { return this.cD$._iwSlopeHeading; } set _iwSlopeHeading(v) { this.cD$._iwSlopeHeading = v; }
  get _iwSlopeSide() { return this.cD$._iwSlopeSide; } set _iwSlopeSide(v) { this.cD$._iwSlopeSide = v; } get _iwSlopeX() { return this.cD$._iwSlopeX; } set _iwSlopeX(v) { this.cD$._iwSlopeX = v; }
  get _iwSlopeY() { return this.cD$._iwSlopeY; } set _iwSlopeY(v) { this.cD$._iwSlopeY = v; } get _iwSlopeZ() { return this.cD$._iwSlopeZ; } set _iwSlopeZ(v) { this.cD$._iwSlopeZ = v; }
  get _dikeWant() { return this.cD$._dikeWant; } set _dikeWant(v) { this.cD$._dikeWant = v; } get _ikNb() { return this.cD$._ikNb; } set _ikNb(v) { this.cD$._ikNb = v; }
  get _iwSt() { return this.cD$._iwSt; } set _iwSt(v) { this.cD$._iwSt = v; } get _sanStillAt() { return this.cD$._sanStillAt; } set _sanStillAt(v) { this.cD$._sanStillAt = v; }
  get _tdDeepT() { return this.cD$._tdDeepT; } set _tdDeepT(v) { this.cD$._tdDeepT = v; } get iwEarthSide() { return this.cD$.iwEarthSide; } set iwEarthSide(v) { this.cD$.iwEarthSide = v; }
  get _mkFleeT() { return this.cD$._mkFleeT; } set _mkFleeT(v) { this.cD$._mkFleeT = v; } get _ngStr() { return this.cD$._ngStr; } set _ngStr(v) { this.cD$._ngStr = v; }
  get _sanUp() { return this.cD$._sanUp; } set _sanUp(v) { this.cD$._sanUp = v; } get _stillFlee() { return this.cD$._stillFlee; } set _stillFlee(v) { this.cD$._stillFlee = v; }
  get _dikeGateDir() { return this.cD$._dikeGateDir; } set _dikeGateDir(v) { this.cD$._dikeGateDir = v; } get _okScraped() { return this.cD$._okScraped; } set _okScraped(v) { this.cD$._okScraped = v; }
  get noGun() { return this.cD$.noGun; } set noGun(v) { this.cD$.noGun = v; } get toneScrapeAt() { return this.cD$.toneScrapeAt; } set toneScrapeAt(v) { this.cD$.toneScrapeAt = v; }
  get _sanSide() { return this.cD$._sanSide; } set _sanSide(v) { this.cD$._sanSide = v; } get _sanSideJ() { return this.cD$._sanSideJ; } set _sanSideJ(v) { this.cD$._sanSideJ = v; }
  get _sanSideT() { return this.cD$._sanSideT; } set _sanSideT(v) { this.cD$._sanSideT = v; } get _tnWf() { return this.cD$._tnWf; } set _tnWf(v) { this.cD$._tnWf = v; }
  get _tnWo() { return this.cD$._tnWo; } set _tnWo(v) { this.cD$._tnWo = v; } get _sanRoad() { return this.cD$._sanRoad; } set _sanRoad(v) { this.cD$._sanRoad = v; }
  get _tabaStill() { return this.cD$._tabaStill; } set _tabaStill(v) { this.cD$._tabaStill = v; } get _shzBuff() { return this.cD$._shzBuff; } set _shzBuff(v) { this.cD$._shzBuff = v; }
  get _k12n() { return this.cD$._k12n; } set _k12n(v) { this.cD$._k12n = v; } get _t11Stay() { return this.cD$._t11Stay; } set _t11Stay(v) { this.cD$._t11Stay = v; }
  get _tabaWay() { return this.cD$._tabaWay; } set _tabaWay(v) { this.cD$._tabaWay = v; } get _k12p() { return this.cD$._k12p; } set _k12p(v) { this.cD$._k12p = v; }
  get _fortRoad() { return this.cD$._fortRoad; } set _fortRoad(v) { this.cD$._fortRoad = v; } get _gsM() { return this.cD$._gsM; } set _gsM(v) { this.cD$._gsM = v; }
  get _kgEu() { return this.cD$._kgEu; } set _kgEu(v) { this.cD$._kgEu = v; } get toneHeardAt() { return this.cD$.toneHeardAt; } set toneHeardAt(v) { this.cD$.toneHeardAt = v; }
  get iwRearReady() { return this.cD$.iwRearReady; } set iwRearReady(v) { this.cD$.iwRearReady = v; } get _moatT() { return this.cD$._moatT; } set _moatT(v) { this.cD$._moatT = v; }
  get _templeLedge() { return this.cD$._templeLedge; } set _templeLedge(v) { this.cD$._templeLedge = v; } get _hsT() { return this.cD$._hsT; } set _hsT(v) { this.cD$._hsT = v; }
  get sgWait() { return this.cD$.sgWait; } set sgWait(v) { this.cD$.sgWait = v; } get iwNightRaid() { return this.cD$.iwNightRaid; } set iwNightRaid(v) { this.cD$.iwNightRaid = v; }
  get odawaraFootZ() { return this.cD$.odawaraFootZ; } set odawaraFootZ(v) { this.cD$.odawaraFootZ = v; } get odawaraStride() { return this.cD$.odawaraStride; } set odawaraStride(v) { this.cD$.odawaraStride = v; }
  get deckWay() { return this.cD$.deckWay; } set deckWay(v) { this.cD$.deckWay = v; } get _tanoGh() { return this.cD$._tanoGh; } set _tanoGh(v) { this.cD$._tanoGh = v; }
  get _k12np() { return this.cD$._k12np; } set _k12np(v) { this.cD$._k12np = v; } get _k13tk() { return this.cD$._k13tk; } set _k13tk(v) { this.cD$._k13tk = v; }
  get _asaStill() { return this.cD$._asaStill; } set _asaStill(v) { this.cD$._asaStill = v; } get _sideT() { return this.cD$._sideT; } set _sideT(v) { this.cD$._sideT = v; }
  get _daiApproach() { return this.cD$._daiApproach; } set _daiApproach(v) { this.cD$._daiApproach = v; } get iwRaidS() { return this.cD$.iwRaidS; } set iwRaidS(v) { this.cD$.iwRaidS = v; }
  get iwaFlagRig() { return this.cD$.iwaFlagRig; } set iwaFlagRig(v) { this.cD$.iwaFlagRig = v; } get _ikRosT() { return this.cD$._ikRosT; } set _ikRosT(v) { this.cD$._ikRosT = v; }
  get _ikSn() { return this.cD$._ikSn; } set _ikSn(v) { this.cD$._ikSn = v; } get _ekFleeT() { return this.cD$._ekFleeT; } set _ekFleeT(v) { this.cD$._ekFleeT = v; }
  get _aneFront() { return this.cD$._aneFront; } set _aneFront(v) { this.cD$._aneFront = v; } get _k01Gate() { return this.cD$._k01Gate; } set _k01Gate(v) { this.cD$._k01Gate = v; }
  get _ngHp() { return this.cD$._ngHp; } set _ngHp(v) { this.cD$._ngHp = v; } get _wkStill() { return this.cD$._wkStill; } set _wkStill(v) { this.cD$._wkStill = v; }
  get _oshiSgT() { return this.cD$._oshiSgT; } set _oshiSgT(v) { this.cD$._oshiSgT = v; } get _oshiSgV() { return this.cD$._oshiSgV; } set _oshiSgV(v) { this.cD$._oshiSgV = v; }
  get _kgSignAt() { return this.cD$._kgSignAt; } set _kgSignAt(v) { this.cD$._kgSignAt = v; } get _kgSignCX() { return this.cD$._kgSignCX; } set _kgSignCX(v) { this.cD$._kgSignCX = v; }
  get _kgSignCY() { return this.cD$._kgSignCY; } set _kgSignCY(v) { this.cD$._kgSignCY = v; } get _kgSignCZ() { return this.cD$._kgSignCZ; } set _kgSignCZ(v) { this.cD$._kgSignCZ = v; }
  get _kgSignHeight() { return this.cD$._kgSignHeight; } set _kgSignHeight(v) { this.cD$._kgSignHeight = v; } get _kgSignKey() { return this.cD$._kgSignKey; } set _kgSignKey(v) { this.cD$._kgSignKey = v; }
  get _kgSignSeen() { return this.cD$._kgSignSeen; } set _kgSignSeen(v) { this.cD$._kgSignSeen = v; } get _kgSignX() { return this.cD$._kgSignX; } set _kgSignX(v) { this.cD$._kgSignX = v; }
  get _kgSignY() { return this.cD$._kgSignY; } set _kgSignY(v) { this.cD$._kgSignY = v; } get _kgSignZ() { return this.cD$._kgSignZ; } set _kgSignZ(v) { this.cD$._kgSignZ = v; }
  get _kgWay() { return this.cD$._kgWay; } set _kgWay(v) { this.cD$._kgWay = v; } get _iwWay() { return this.cD$._iwWay; } set _iwWay(v) { this.cD$._iwWay = v; }
  get tennojiFlagRig() { return this.cD$.tennojiFlagRig; } set tennojiFlagRig(v) { this.cD$.tennojiFlagRig = v; } get _ikStray() { return this.cD$._ikStray; } set _ikStray(v) { this.cD$._ikStray = v; }
  get corpseLift() { return this.cD$.corpseLift; } set corpseLift(v) { this.cD$.corpseLift = v; } get _kfs() { return this.cD$._kfs; } set _kfs(v) { this.cD$._kfs = v; }
  get _iwExitI() { return this.cD$._iwExitI; } set _iwExitI(v) { this.cD$._iwExitI = v; } get _sqStill() { return this.cD$._sqStill; } set _sqStill(v) { this.cD$._sqStill = v; }
  get iwFootAt() { return this.cD$.iwFootAt; } set iwFootAt(v) { this.cD$.iwFootAt = v; } get _ekRosT() { return this.cD$._ekRosT; } set _ekRosT(v) { this.cD$._ekRosT = v; }
  get _runSafe() { return this.cD$._runSafe; } set _runSafe(v) { this.cD$._runSafe = v; } get igaLurk() { return this.cD$.igaLurk; } set igaLurk(v) { this.cD$.igaLurk = v; }
  get aneRippleAt() { return this.cD$.aneRippleAt; } set aneRippleAt(v) { this.cD$.aneRippleAt = v; } get _wetT() { return this.cD$._wetT; } set _wetT(v) { this.cD$._wetT = v; }
  get _igaCampSlot() { return this.cD$._igaCampSlot; } set _igaCampSlot(v) { this.cD$._igaCampSlot = v; } get _poiseAll() { return this.cD$._poiseAll; } set _poiseAll(v) { this.cD$._poiseAll = v; }
  get _saikaFarNT() { return this.cD$._saikaFarNT; } set _saikaFarNT(v) { this.cD$._saikaFarNT = v; } get _shigaShield() { return this.cD$._shigaShield; } set _shigaShield(v) { this.cD$._shigaShield = v; }
  get _hillStall() { return this.cD$._hillStall; } set _hillStall(v) { this.cD$._hillStall = v; } get _ykSh() { return this.cD$._ykSh; } set _ykSh(v) { this.cD$._ykSh = v; }
  get _sgT() { return this.cD$._sgT; } set _sgT(v) { this.cD$._sgT = v; } get _pfParent() { return this.cD$._pfParent; } set _pfParent(v) { this.cD$._pfParent = v; }
  get _pfk() { return this.cD$._pfk; } set _pfk(v) { this.cD$._pfk = v; } get sgSlotClear() { return this.cD$.sgSlotClear; } set sgSlotClear(v) { this.cD$.sgSlotClear = v; }
  get _t08FleeT() { return this.cD$._t08FleeT; } set _t08FleeT(v) { this.cD$._t08FleeT = v; } get _t08RosT() { return this.cD$._t08RosT; } set _t08RosT(v) { this.cD$._t08RosT = v; }
  get _tdParent() { return this.cD$._tdParent; } set _tdParent(v) { this.cD$._tdParent = v; } get _tdk() { return this.cD$._tdk; } set _tdk(v) { this.cD$._tdk = v; }
  get _bankCover() { return this.cD$._bankCover; } set _bankCover(v) { this.cD$._bankCover = v; } get _shStrand() { return this.cD$._shStrand; } set _shStrand(v) { this.cD$._shStrand = v; }
  get _owT() { return this.cD$._owT; } set _owT(v) { this.cD$._owT = v; } get _owV() { return this.cD$._owV; } set _owV(v) { this.cD$._owV = v; }
  get _rvQ() { return this.cD$._rvQ; } set _rvQ(v) { this.cD$._rvQ = v; } get igaBankT() { return this.cD$.igaBankT; } set igaBankT(v) { this.cD$.igaBankT = v; }
  get _k01Out() { return this.cD$._k01Out; } set _k01Out(v) { this.cD$._k01Out = v; } get _mkFordX() { return this.cD$._mkFordX; } set _mkFordX(v) { this.cD$._mkFordX = v; }
  get _coatHorse() { return this.cD$._coatHorse; } set _coatHorse(v) { this.cD$._coatHorse = v; } get _shSpd0() { return this.cD$._shSpd0; } set _shSpd0(v) { this.cD$._shSpd0 = v; }
  get _yamGunCut() { return this.cD$._yamGunCut; } set _yamGunCut(v) { this.cD$._yamGunCut = v; } get _k01Ni() { return this.cD$._k01Ni; } set _k01Ni(v) { this.cD$._k01Ni = v; }
  get _kmStill() { return this.cD$._kmStill; } set _kmStill(v) { this.cD$._kmStill = v; } get _kishuTabaOut() { return this.cD$._kishuTabaOut; } set _kishuTabaOut(v) { this.cD$._kishuTabaOut = v; }
  get _kishuTabaWay() { return this.cD$._kishuTabaWay; } set _kishuTabaWay(v) { this.cD$._kishuTabaWay = v; } get _templeLedgeP() { return this.cD$._templeLedgeP; } set _templeLedgeP(v) { this.cD$._templeLedgeP = v; }
  get _igaPlayerD() { return this.cD$._igaPlayerD; } set _igaPlayerD(v) { this.cD$._igaPlayerD = v; } get _dSh() { return this.cD$._dSh; } set _dSh(v) { this.cD$._dSh = v; }
  get _k03Aim() { return this.cD$._k03Aim; } set _k03Aim(v) { this.cD$._k03Aim = v; } get _k03GateWay() { return this.cD$._k03GateWay; } set _k03GateWay(v) { this.cD$._k03GateWay = v; }
  get _igaWay() { return this.cD$._igaWay; } set _igaWay(v) { this.cD$._igaWay = v; } get boatSeat() { return this.cD$.boatSeat; } set boatSeat(v) { this.cD$.boatSeat = v; }
  get retreatBoat() { return this.cD$.retreatBoat; } set retreatBoat(v) { this.cD$.retreatBoat = v; } get _fordReturnWay() { return this.cD$._fordReturnWay; } set _fordReturnWay(v) { this.cD$._fordReturnWay = v; }
  get _otaCampExit() { return this.cD$._otaCampExit; } set _otaCampExit(v) { this.cD$._otaCampExit = v; } get _templeRim() { return this.cD$._templeRim; } set _templeRim(v) { this.cD$._templeRim = v; }
  get seaRemains() { return this.cD$.seaRemains; } set seaRemains(v) { this.cD$.seaRemains = v; } get _ariRetreat() { return this.cD$._ariRetreat; } set _ariRetreat(v) { this.cD$._ariRetreat = v; }
  get _ikLag() { return this.cD$._ikLag; } set _ikLag(v) { this.cD$._ikLag = v; } get _sgX() { return this.cD$._sgX; } set _sgX(v) { this.cD$._sgX = v; }
  get _sgZ() { return this.cD$._sgZ; } set _sgZ(v) { this.cD$._sgZ = v; } get _sunoRunnerWay() { return this.cD$._sunoRunnerWay; } set _sunoRunnerWay(v) { this.cD$._sunoRunnerWay = v; }
  get _sgWs() { return this.cD$._sgWs; } set _sgWs(v) { this.cD$._sgWs = v; } get _mkRvS() { return this.cD$._mkRvS; } set _mkRvS(v) { this.cD$._mkRvS = v; }
  get picket() { return this.cD$.picket; } set picket(v) { this.cD$.picket = v; } get tenugui() { return this.cD$.tenugui; } set tenugui(v) { this.cD$.tenugui = v; }
  get _k02eastWay() { return this.cD$._k02eastWay; } set _k02eastWay(v) { this.cD$._k02eastWay = v; } get kzShot() { return this.cD$.kzShot; } set kzShot(v) { this.cD$.kzShot = v; }
  get _k03Baba() { return this.cD$._k03Baba; } set _k03Baba(v) { this.cD$._k03Baba = v; } get _sWall() { return this.cD$._sWall; } set _sWall(v) { this.cD$._sWall = v; }
  get _ngPost() { return this.cD$._ngPost; } set _ngPost(v) { this.cD$._ngPost = v; } get _ywIi() { return this.cD$._ywIi; } set _ywIi(v) { this.cD$._ywIi = v; }
  get k2FlagFace() { return this.cD$.k2FlagFace; } set k2FlagFace(v) { this.cD$.k2FlagFace = v; } get _k1212r() { return this.cD$._k1212r; } set _k1212r(v) { this.cD$._k1212r = v; }
  get _kinomeWay() { return this.cD$._kinomeWay; } set _kinomeWay(v) { this.cD$._kinomeWay = v; } get saikaSmokeShotAt() { return this.cD$.saikaSmokeShotAt; } set saikaSmokeShotAt(v) { this.cD$.saikaSmokeShotAt = v; }
  get _tkOteT() { return this.cD$._tkOteT; } set _tkOteT(v) { this.cD$._tkOteT = v; } get _tkOteWay() { return this.cD$._tkOteWay; } set _tkOteWay(v) { this.cD$._tkOteWay = v; }
  get _odRun0() { return this.cD$._odRun0; } set _odRun0(v) { this.cD$._odRun0 = v; } get ariRiderDone() { return this.cD$.ariRiderDone; } set ariRiderDone(v) { this.cD$.ariRiderDone = v; }
  get _sanMouth() { return this.cD$._sanMouth; } set _sanMouth(v) { this.cD$._sanMouth = v; } get _ikBoxAt() { return this.cD$._ikBoxAt; } set _ikBoxAt(v) { this.cD$._ikBoxAt = v; }
  get shFoeKeep() { return this.cD$.shFoeKeep; } set shFoeKeep(v) { this.cD$.shFoeKeep = v; } get _ikTethD() { return this.cD$._ikTethD; } set _ikTethD(v) { this.cD$._ikTethD = v; }
  get bankPost() { return this.cD$.bankPost; } set bankPost(v) { this.cD$.bankPost = v; } get _shIk() { return this.cD$._shIk; } set _shIk(v) { this.cD$._shIk = v; }
  get _sanEast() { return this.cD$._sanEast; } set _sanEast(v) { this.cD$._sanEast = v; } get _tnPull() { return this.cD$._tnPull; } set _tnPull(v) { this.cD$._tnPull = v; }
  get odaniReleased() { return this.cD$.odaniReleased; } set odaniReleased(v) { this.cD$.odaniReleased = v; } get odaniWait() { return this.cD$.odaniWait; } set odaniWait(v) { this.cD$.odaniWait = v; }
  get _ikFu() { return this.cD$._ikFu; } set _ikFu(v) { this.cD$._ikFu = v; } get _ywHome() { return this.cD$._ywHome; } set _ywHome(v) { this.cD$._ywHome = v; }
  get moribeBlockUntil() { return this.cD$.moribeBlockUntil; } set moribeBlockUntil(v) { this.cD$.moribeBlockUntil = v; } get moribeDamageUntil() { return this.cD$.moribeDamageUntil; } set moribeDamageUntil(v) { this.cD$.moribeDamageUntil = v; }
  get moribeHitHp() { return this.cD$.moribeHitHp; } set moribeHitHp(v) { this.cD$.moribeHitHp = v; } get moribeHitUntil() { return this.cD$.moribeHitUntil; } set moribeHitUntil(v) { this.cD$.moribeHitUntil = v; }
  get raidHide() { return this.cD$.raidHide; } set raidHide(v) { this.cD$.raidHide = v; } get _k1211Hide() { return this.cD$._k1211Hide; } set _k1211Hide(v) { this.cD$._k1211Hide = v; }
  get iwCatchN() { return this.cD$.iwCatchN; } set iwCatchN(v) { this.cD$.iwCatchN = v; } get iwCatchP() { return this.cD$.iwCatchP; } set iwCatchP(v) { this.cD$.iwCatchP = v; }
  get _igaBank() { return this.cD$._igaBank; } set _igaBank(v) { this.cD$._igaBank = v; } get _igaWait() { return this.cD$._igaWait; } set _igaWait(v) { this.cD$._igaWait = v; }
  get _pressPt() { return this.cD$._pressPt; } set _pressPt(v) { this.cD$._pressPt = v; } get _tedoBowT() { return this.cD$._tedoBowT; } set _tedoBowT(v) { this.cD$._tedoBowT = v; }
  get _toneFleeWay() { return this.cD$._toneFleeWay; } set _toneFleeWay(v) { this.cD$._toneFleeWay = v; } get _mkSeen() { return this.cD$._mkSeen; } set _mkSeen(v) { this.cD$._mkSeen = v; }
  get _mkSeenAt() { return this.cD$._mkSeenAt; } set _mkSeenAt(v) { this.cD$._mkSeenAt = v; } get _t11FleeWay() { return this.cD$._t11FleeWay; } set _t11FleeWay(v) { this.cD$._t11FleeWay = v; }
  get _templeExit() { return this.cD$._templeExit; } set _templeExit(v) { this.cD$._templeExit = v; } get _templeStairDn() { return this.cD$._templeStairDn; } set _templeStairDn(v) { this.cD$._templeStairDn = v; }
  get _templeWay() { return this.cD$._templeWay; } set _templeWay(v) { this.cD$._templeWay = v; } get shRunnerPoint() { return this.cD$.shRunnerPoint; } set shRunnerPoint(v) { this.cD$.shRunnerPoint = v; }
  get _daiWallApproach() { return this.cD$._daiWallApproach; } set _daiWallApproach(v) { this.cD$._daiWallApproach = v; } get _ikForestStill() { return this.cD$._ikForestStill; } set _ikForestStill(v) { this.cD$._ikForestStill = v; }
  get igaRearReadyAt() { return this.cD$.igaRearReadyAt; } set igaRearReadyAt(v) { this.cD$.igaRearReadyAt = v; } get _hwT() { return this.cD$._hwT; } set _hwT(v) { this.cD$._hwT = v; }
  get _pressBy() { return this.cD$._pressBy; } set _pressBy(v) { this.cD$._pressBy = v; } get dmg0() { return this.cD$.dmg0; } set dmg0(v) { this.cD$.dmg0 = v; }
  get fordEscort() { return this.cD$.fordEscort; } set fordEscort(v) { this.cD$.fordEscort = v; } get noRetinueFill() { return this.cD$.noRetinueFill; } set noRetinueFill(v) { this.cD$.noRetinueFill = v; }
  get stay() { return this.cD$.stay; } set stay(v) { this.cD$.stay = v; } get moribeDefeatUntil() { return this.cD$.moribeDefeatUntil; } set moribeDefeatUntil(v) { this.cD$.moribeDefeatUntil = v; }
  get _kzFlee() { return this.cD$._kzFlee; } set _kzFlee(v) { this.cD$._kzFlee = v; } get _t11BridgeWay() { return this.cD$._t11BridgeWay; } set _t11BridgeWay(v) { this.cD$._t11BridgeWay = v; }
  get _sgWatchHp() { return this.cD$._sgWatchHp; } set _sgWatchHp(v) { this.cD$._sgWatchHp = v; } get _sgWatchT() { return this.cD$._sgWatchT; } set _sgWatchT(v) { this.cD$._sgWatchT = v; }
  get k08s2() { return this.cD$.k08s2; } set k08s2(v) { this.cD$.k08s2 = v; } get k08sally() { return this.cD$.k08sally; } set k08sally(v) { this.cD$.k08sally = v; }
  get moribeAttackUntil() { return this.cD$.moribeAttackUntil; } set moribeAttackUntil(v) { this.cD$.moribeAttackUntil = v; } get historyFall() { return this.cD$.historyFall; } set historyFall(v) { this.cD$.historyFall = v; }
  get oshiCover() { return this.cD$.oshiCover; } set oshiCover(v) { this.cD$.oshiCover = v; } get _gateFunnel() { return this.cD$._gateFunnel; } set _gateFunnel(v) { this.cD$._gateFunnel = v; }
  get _gfWaitSlot() { return this.cD$._gfWaitSlot; } set _gfWaitSlot(v) { this.cD$._gfWaitSlot = v; } get _hsX() { return this.cD$._hsX; } set _hsX(v) { this.cD$._hsX = v; }
  get _hsZ() { return this.cD$._hsZ; } set _hsZ(v) { this.cD$._hsZ = v; } get _mkP() { return this.cD$._mkP; } set _mkP(v) { this.cD$._mkP = v; }
  get _nohMask() { return this.cD$._nohMask; } set _nohMask(v) { this.cD$._nohMask = v; } get oshiWait() { return this.cD$.oshiWait; } set oshiWait(v) { this.cD$.oshiWait = v; }
  get _asaiSt() { return this.cD$._asaiSt; } set _asaiSt(v) { this.cD$._asaiSt = v; } get _sanKido() { return this.cD$._sanKido; } set _sanKido(v) { this.cD$._sanKido = v; }
  get iwKomodaReturn() { return this.cD$.iwKomodaReturn; } set iwKomodaReturn(v) { this.cD$.iwKomodaReturn = v; } get _fbX() { return this.cD$._fbX; } set _fbX(v) { this.cD$._fbX = v; }
  get _fbZ() { return this.cD$._fbZ; } set _fbZ(v) { this.cD$._fbZ = v; } get _ikHillFoot() { return this.cD$._ikHillFoot; } set _ikHillFoot(v) { this.cD$._ikHillFoot = v; }
  get _t11Idle() { return this.cD$._t11Idle; } set _t11Idle(v) { this.cD$._t11Idle = v; } get odaniWatchHeading() { return this.cD$.odaniWatchHeading; } set odaniWatchHeading(v) { this.cD$.odaniWatchHeading = v; }
  get _k01West() { return this.cD$._k01West; } set _k01West(v) { this.cD$._k01West = v; } get spareUntil() { return this.cD$.spareUntil; } set spareUntil(v) { this.cD$.spareUntil = v; }
  get _botGateM() { return this.cD$._botGateM; } set _botGateM(v) { this.cD$._botGateM = v; } get _campWay() { return this.cD$._campWay; } set _campWay(v) { this.cD$._campWay = v; }
  get _fortGoal() { return this.cD$._fortGoal; } set _fortGoal(v) { this.cD$._fortGoal = v; } get _k02soft() { return this.cD$._k02soft; } set _k02soft(v) { this.cD$._k02soft = v; }
  get _k14KillT() { return this.cD$._k14KillT; } set _k14KillT(v) { this.cD$._k14KillT = v; } get _kgStuck() { return this.cD$._kgStuck; } set _kgStuck(v) { this.cD$._kgStuck = v; }
  get _mkLat() { return this.cD$._mkLat; } set _mkLat(v) { this.cD$._mkLat = v; } get _mkLatT() { return this.cD$._mkLatT; } set _mkLatT(v) { this.cD$._mkLatT = v; }
  get _moatM() { return this.cD$._moatM; } set _moatM(v) { this.cD$._moatM = v; } get _moatQ() { return this.cD$._moatQ; } set _moatQ(v) { this.cD$._moatQ = v; }
  get _sunoWedge() { return this.cD$._sunoWedge; } set _sunoWedge(v) { this.cD$._sunoWedge = v; } get _templeStair() { return this.cD$._templeStair; } set _templeStair(v) { this.cD$._templeStair = v; }
  get bowl() { return this.cD$.bowl; } set bowl(v) { this.cD$.bowl = v; } get crest() { return this.cD$.crest; } set crest(v) { this.cD$.crest = v; }
  get doOpening() { return this.cD$.doOpening; } set doOpening(v) { this.cD$.doOpening = v; } get fuki() { return this.cD$.fuki; } set fuki(v) { this.cD$.fuki = v; }
  get haoriMonCol() { return this.cD$.haoriMonCol; } set haoriMonCol(v) { this.cD$.haoriMonCol = v; } get hatFix() { return this.cD$.hatFix; } set hatFix(v) { this.cD$.hatFix = v; }
  get kbSeen() { return this.cD$.kbSeen; } set kbSeen(v) { this.cD$.kbSeen = v; } get kusazuriBands() { return this.cD$.kusazuriBands; } set kusazuriBands(v) { this.cD$.kusazuriBands = v; }
  get kusazuriColor() { return this.cD$.kusazuriColor; } set kusazuriColor(v) { this.cD$.kusazuriColor = v; } get lac() { return this.cD$.lac; } set lac(v) { this.cD$.lac = v; }
  get odo() { return this.cD$.odo; } set odo(v) { this.cD$.odo = v; } get plateDo() { return this.cD$.plateDo; } set plateDo(v) { this.cD$.plateDo = v; }
  get ref() { return this.cD$.ref; } set ref(v) { this.cD$.ref = v; } get showHp() { return this.cD$.showHp; } set showHp(v) { this.cD$.showHp = v; }
  get suneateColor() { return this.cD$.suneateColor; } set suneateColor(v) { this.cD$.suneateColor = v; } get tack() { return this.cD$.tack; } set tack(v) { this.cD$.tack = v; }
  get _fireJob() { return this.cD$._fireJob; } set _fireJob(v) { this.cD$._fireJob = v; } get _fkWait() { return this.cD$._fkWait; } set _fkWait(v) { this.cD$._fkWait = v; }
  get _k03Dk() { return this.cD$._k03Dk; } set _k03Dk(v) { this.cD$._k03Dk = v; } get _yamUjA() { return this.cD$._yamUjA; } set _yamUjA(v) { this.cD$._yamUjA = v; }
  get officerHold() { return this.cD$.officerHold; } set officerHold(v) { this.cD$.officerHold = v; } get tedoSafeX() { return this.cD$.tedoSafeX; } set tedoSafeX(v) { this.cD$.tedoSafeX = v; }
  get tedoSafeZ() { return this.cD$.tedoSafeZ; } set tedoSafeZ(v) { this.cD$.tedoSafeZ = v; } get _daiBridgeWay() { return this.cD$._daiBridgeWay; } set _daiBridgeWay(v) { this.cD$._daiBridgeWay = v; }
  get _sk5T() { return this.cD$._sk5T; } set _sk5T(v) { this.cD$._sk5T = v; } get deckRepelled() { return this.cD$.deckRepelled; } set deckRepelled(v) { this.cD$.deckRepelled = v; }
  get iwaGrounded() { return this.cD$.iwaGrounded; } set iwaGrounded(v) { this.cD$.iwaGrounded = v; } get iwaPoleRemoved() { return this.cD$.iwaPoleRemoved; } set iwaPoleRemoved(v) { this.cD$.iwaPoleRemoved = v; }
  get k08taisho() { return this.cD$.k08taisho; } set k08taisho(v) { this.cD$.k08taisho = v; } get shipCommander() { return this.cD$.shipCommander; } set shipCommander(v) { this.cD$.shipCommander = v; }
  get _lgStay() { return this.cD$._lgStay; } set _lgStay(v) { this.cD$._lgStay = v; } get shFleeBlocked() { return this.cD$.shFleeBlocked; } set shFleeBlocked(v) { this.cD$.shFleeBlocked = v; }
  get shFleeCrossing() { return this.cD$.shFleeCrossing; } set shFleeCrossing(v) { this.cD$.shFleeCrossing = v; } get shFleeGate() { return this.cD$.shFleeGate; } set shFleeGate(v) { this.cD$.shFleeGate = v; }
}
// 元の表（unit_shape.js UnitShape4）と照らす：この表を作った後で足された字は受けの置き場 cX$ へ回し、初めの値（?f18num=1 の -0）は作る時に入れる
{
  const tpl = new UnitShape4(), j0 = new UnitShapeJ(), P = UnitShapeJ.prototype, init = [];
  for (const k of Object.keys(tpl)) {
    if (!Object.prototype.hasOwnProperty.call(j0, k) && !(k in P)) Object.defineProperty(P, k, { get() { return this.cX$[k]; }, set(v) { this.cX$[k] = v; }, configurable: true });
    if (tpl[k] !== undefined) init.push(k, tpl[k]);
  }
  if (init.length) INIT = init;
}
// 兵に新しい字を足す時の口：JSC は「名前つきの代入」（u.字 = 値）で足した字だけ 512 個まで形を共有し、それ以外（Object.assign・u[字] = 値）で
//   64 字を超えた入れ物へ新しい字を足すと辞書の形へ落とす。字ごとに名前つきの代入の関数を一度だけ作って使う（作れない所では前と同じ足し方）
const ADDERS = new Map();
function addKey(u, k, v) {
  let f = ADDERS.get(k);
  if (f === undefined) {
    f = null;
    if (typeof k === 'string' && /^[A-Za-z_$][\w$]*$/.test(k)) { try { f = new Function('u', 'v', 'u.' + k + ' = v;'); } catch (e) { f = null; } }
    ADDERS.set(k, f);
  }
  if (f !== null) f(u, v); else u[k] = v;
}
const STORE_KEYS = new Set(['cA$', 'cB$', 'cC$', 'cD$', 'cX$']);
// 兵の置き場の並び（この形の兵だけ。今までの形の兵は空）。兵の字を全部たどる所（unit_shed.js）が置き場の中もたどるのに使う
const NO_STORES = [];
export function unitStores(u) { return u instanceof UnitRootJ ? [u.cA$, u.cB$, u.cC$, u.cD$, u.cX$] : NO_STORES; }
// Object.assign(u, a, b) と同じ（自分の数えられる字を順に代入する）。もう有る字・置き場の字はそのまま代入、新しい字だけ上の口で足す
export function assignJ(u, a, b) {
  for (let n = 0; n < 2; n++) {
    const src = n === 0 ? a : b;
    if (src === null || src === undefined) continue;
    if (Object.getOwnPropertySymbols(src).length) { Object.assign(u, src); continue; }
    const ks = Object.keys(src);
    for (let i = 0; i < ks.length; i++) { const k = ks[i], v = src[k];
      // 源が兵を { ...u } で写した物なら置き場の字を持つ。置き場そのものは差し替えず（二人が同じ置き場を指さない）、中身を写す＝前の「全部の字を写す」と同じ
      if (STORE_KEYS.has(k)) { if (v !== null && typeof v === 'object' && v !== u[k]) Object.assign(u[k], v); continue; }
      if (k in u) u[k] = v; else addKey(u, k, v); }
  }
  return u;
}
export const UNIT_J_STAT = { hot: 409, cold: 1070, stores: 4, late: 414, adders: ADDERS };
