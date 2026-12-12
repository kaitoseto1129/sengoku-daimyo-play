// K582 CPU【難】①（12/06 iMac k744-mure）：兵（Unit）の物の形を揃える。
//   兵の字は遊ぶ間に順もばらばらに足され（三戦で 657 種・一人 113〜350）、V8 で全員が辞書の形になっていた（docs/status/k1206_k582/README.md）。
//   桶狭間・設楽原・稲葉山で兵の 5% 以上が持つ字（458 個）を、作る時に同じ順で先に置く（値は undefined。字の有る無しを見る所は undefined と同じに読む）。
//   残りのまれな字は今まで通り後から足す。?k582shape=0 で前（何も置かない）
export class UnitShape {
  team; type; name; hp; maxHp; dmg; reach; cd; cdBase; windup; speed; run;
  range; heading; alive; fleeing; target; moveTo; atk; aiT; slot; isPlayer; isSub; confused;
  invuln; deadT; anim; moving; lastHitT; hitFlash; tag; noHead; moraleState; fright; backUntil; lookUntil;
  flag; uma; id; pos; vel; mv; moralePoint; moraleDir; push; group; isLord; namedShadow;
  standardFlag; standardFlagMat; standardFlagFaded; mesh; body; head; legL; legR; shinL; shinR; hand; wpn;
  armR; armL; lookWeapon; look; bodyRadius; bodyHeight; gridOrder; focusD; camD; qualityDistance; qualityWasOffscreen; _qSp;
  qualityTier; offscreen; qualityAbstract; shadowSelected; shOn; shSet; _tgtN; _lineRecoil; farSim; playerQueue; _besideN; _shooterN;
  x; z; _fbT; stanceLean; _groundXZ; fear; contactFrozen; detailDt; detailNextAt; _cpx; _cpz; _bornT;
  animDt; animFrame; _wpnFix; _gX; _gZ; _goz; _gox; _solidChkT; _spawnChkX; _spawnChkZ; _farWant; _turnH;
  _turnR; _fwT; _fwOn; _formHid; camHidden; _hp0; _hpw; armor; swing; detailSenseAt; motionDt; motionFrame;
  bind; temper; qualityMoveDt; _farOrder; _farSignal; _farFleeing; qualityPoint; hit; contactStopT; lace; mon; qualityAnimDt;
  flagShape; hatColor; _farWhy; _farApp; _farGap; _farStep; _farPinChk; _farBlockT; qualityMemberOrder; _r3dSeen; _farSepT; _mwX;
  _mwZ; _fnT; _fn; keepReal; _wpnFixT; _runLean; flightLookActive; flightLookYaw; woundRest; poseTarget; braceInterrupted; contactBrace;
  contactLoad; contactDrive; contactStop; contactParry; contactParryHigh; contactParrySide; contactPush; contactCover; meleeCoil; meleeDrive; meleeStep; meleeTurn;
  breathHeavy; breathPhase; duck; lh; fallenLookYaw; flagLean; _stNear; _sfP; _solidFar; idl; _terrainFx; terrain;
  _tdef; _tdefHigh; detailSlow; detailOrder; detailSignal; thinkInterval; thinkShared; thinkQueued; thinkSerial; thinkQAt; restCheckAt; restThreat;
  fat; st7; _refuseT; _mill; _stuckOrder; _stuckX; _stuckZ; _stuckFocus; _groundCheckAt; _groundReturn; _moveTerrain; tire;
  _terrainTire; _bandCut; _gated; _settled; _calmOk; _lineFront; _spearCrowded; spearFront; _contactFront; _slopeCheckT; _slopeSide; _slopeZ;
  _slopeX; _footX; _footZ; _footY; _footAt; motionAnimDt; thinkPriority; pressBack; combatRetreat; squadRallyTo; squadRallySince; senseAt;
  _flankFoes; fearSafe; _desp; aiRow; meleeSide; row; watch; settled; humanPending; _fsNearOn; _rvP; shNearLook;
  _inaTrap; mudWalk; _awayFace; stk; _fsOn; _inouSignX; _inouSignY; _inouSignZ; _townWay; _flightX; _flightZ; _flightSpeed;
  _ovT; _nearPinChk; nearT; jamT; stepT; jammed; armorWear; _despFoe; _despT; _slopeDetour; _idleSenseAt; _idleFoe;
  _rcv; cheer; hat; spW; spearRear; spearSupport; spr; spLift; distanceAt; distanceTarget; distanceX; distanceZ;
  distanceTX; distanceTZ; distanceValue; _calmChkT; _calmFoe; _wadeAt; _wcW; detailEnemy; nextSupply; gunRainCover; gunPanWet; gunCordWet;
  gunAmmo; slipT; evLookX; evLookZ; evLookLeft; evLookCd; _sigOff; _sigW0; _farSolidT; _poseFrontAt; _poseFront; cloth;
  shSmokeSeen; _spearLane; watchT; _seeT; _seeAt; _seeX; _seeZ; _seeY; _seeTX; _seeTZ; _seeTY; _seeOk;
  cvTarget; _facePoint; _sgStill; civilianCombatUntil; _farSepP; _farSepO; _crowdD; _braceTarget; _braceCheckAt; _braceBlocked; idleSkip; guarding;
  _fsSeen; _fsSeenAt; gunPh; gunK; gpr; gunLeft; stagger; supp; _trenchT; _trench; noTarget; _slopeT;
  officerGuard; officerGuardSlot; lastMeleeKind; strikeT; _closeChkT; _closeT; crowdSkip; crowdSkipT; _pressWant; lookFace; lookAgainAt; warpedOnce;
  _blkStreak; _k2Flag; wounds; woundSource; woundSlow; armWound; torsoWound; headWound; lastHit; _bk; stdPickup; stdHeld;
  _stdMove; flagScale; wpnKind; reload; dropped; keep; swFrom; swp; _kw; _kwPart; _kwSpear; fall;
  fallAxis; death; killedAt; corpseKey; deathKneel; _ipk; _ipParent; _flagSx0; groundKit; sayaPh; pauseT; _retGuardHp;
  feedbackStepT; horse; horseHp; horseMax; _horseHpFor; seat; rideFix; riderModel; mounted; fallenLookX; fallenLookZ; fallenLookLeft;
  fallenLookCd; backFace; sayaCalm; nearCounts; _selfSpace; receivedSignal; stain; walkPoint; shStage; qIdle; aimOk; lastKneelT;
  _hgW; sayaT; sayaIn; _alvSeen; _alv; _gunShockAt; slamT; guardFlash; _gwT; _yieldUntil; _yieldX; _yieldZ;
  _awayChkT; _inabaWay; banner; _hjSpot; _hjMouth; _hjInner; _hjLord; _shFp; _shFpHp; contactHigh; contactSide; duckT;
  _yieldWant; _k708Doom; lethalBackAt; _roomScanPass; _roomScanResult; gunPowderWet; rangedBack; spreadT; hidBlk; gunShotAt; fireT; reloadPose;
  flinchT; horseBattle; charging; hfat; horseStam; ashiTaisho; lineBlk; lineFar; salvoAt; _wetN; _kf; _kfMat;
  isOfficer; officerPoint;
  _bwIdx; _bwSer; _bwIdxP; _bwSerP; _qTopAt; _farOrd;   // 12/11 改修10 t45：押し合いの答えの席（Map の代わり）
}
// 12/11 F18（重さ d15・d14・稲葉山：兵一人あたりの手間）：上の表（12/06 の 458 字）の後に足された字（vat・水・霧・近くの印・骨の人の支度など）で、
//   兵の物の型（V8 の隠れた型）がまた一人ずつに割れていた（天目山 239 人で 163 通り・高遠 298 人で 262 通り・関ヶ原 263 人で 184 通り・天王寺 265 人で 240 通り）。
//   兵を読む所（_unitStep・steer・animateBody・humansStep ほか）が型の見込み違いで最適化を取り消され続ける元。
//   天目山・高遠・稲葉山・関ヶ原・天王寺岡山で兵が持っていた、表に無い字（422 個・後で 20 個を足した）を同じ順で先に置く（値は undefined。有る無しを in で見る所は無い。delete する字は入れていない）。
//   ?f18shape=0 で前（上の表だけ）。数え直しは prototype/tools/draw_probe.mjs の EV=docs/status/f18_shape/ev_keys.js
export class UnitShape2 extends UnitShape {
  _hiOK; poolFar; vatWant; waterBodyElapsed; waterBodyT; waterBody; _tkPg; _bsT; _usT; _fogSee; _fogSeeAt; camAt;
  spearNearCamera; spearThruCam; _formSeen; _fsT; _tanoWay; _vk6; _vrk; vatL; vatR; vatW; vat; vatOn;
  _tkOteStuck; _tkWp; _tkBes; _boxT; _tkGate; sode; _inaShk; _cfx; _usP; _tkSpL; _hpre; _hpreLook;
  _hq; _k153Parts; groundShade; _shNear; _nearSignDanger; _nearSignLarge; _nearSignOn; _nearSignScore; _nearSignX; _nearSignY; _rsvStill; _stl;
  _d14Hp; tkAllyQ; wpnMat; _tkKs; _hiD2; _focusPoint; human; _humanBuild; _humanBuildLook; horseFearAt; _columnWay; _hurtSndT;
  _humanBuildMs; _f04Wait; _tiltW; _fsNearAt; _fsNearSeen; _humDropT; _k63Src; __trampleT; _allySignAt; _allySignSeen; _farSide; _farSideA;
  _farTryAt; _farGapW; _kyParent; _kyk; coverUntil; _farEsc; _despShoutT; rangedWound; efudaKey; efudaLook; _groundRecovery; _inabaScarp;
  tire24; gone; _shrunk; coveredUntil; _heft; _heftU; _heftW; face; pullUntil; kills; vatSubOk; _mountainWant;
  _innerRank; playerMeleeUntil; vatNameOk; _fh; _fhK; _fhT; _sqBest; _sqBestT; _sqCatch; _sqRun0; playerHelpSide; playerHelpUntil;
  _k153D; _horseDt; _hsv; _hsvN; _dripD; _dripGap; duelW; playerQueueA; playerQueueFront; playerQueueR; bindPoseT; kumi789;
  roster; wpnFaded; _pAimT; lineSide; lineStepT; _k153Yield; _fsFamN; _fsFamous; cheerT; escortT; hatOff; lastStagT;
  pAtk; chargeCd; _ndHp; _ndT; _wallStuckS; _wallStuckT; noRetinue; rescueUntil; sidearm; sweepT; weapon; _retD;
  _retLeft; _trampleAt; lineSeekT; _homeProbe; routIn; aloneFearAt; isStandard; imp; _hoofMudAt; standard; _chargeWait; mustLive;
  _footMudAt; _fleeSt; rearWound; subBack; subGraceT; woundedWarned; cv; cvT; _retHp; _crowdChkAt; _crowded; chargeT;
  swAk; swK0; dismountLeft; bowBack; rearClear; rearSenseAt; bowDraw; bowPh; bowR; bpr; yariPressure; yariPressureT;
  _loneT; _loneTo; arrowAmmo; _fsNameD; _fsNameSeen; _retExtra; _mc; _mcAt; cover; _loneHome; cvPoint; cvResult;
  _hjAlert; cvDir; hiki789; _trailP; _trailT; _farEscAt; _inabaFightWay; _nearPin; _k7Re; fleeT; escapeCheckAt; escapeThreat;
  rt; rushUntil; _cvHome; _cvHomeAt; _flagSpace; _ringP; _farPin; bowElev; relT; oTaisho; _gpS; lostHorseAt;
  samaSeekT; autoHorse; frontlineStep; _k63T; _ownHorse; _rode; downed; remountFoe; remountFoeAt; remountTo; chiefX; chiefZ;
  chiefSampleAt; chiefSteps; _crouch; _waitPt; _sideW; _fsD; routFearAt; swN789; escort; _steadyHead; _ugT; _waitGuardsT;
  _retLone; _mkT; _gunKit; _pickChkT; _pickT; moraleFleeDir; playerHitUntil; rearParryUntil; rearWarned; _fsNameKnown; shotWarnUntil; lethalCrouch;
  oGuardG; cornerFoe; officerHeavyT; _k708Sure; climb; remountSenseAt; naka; nakaLevel; _fsx; _fsz; goneAt; woundOut;
  dying; perch; tkIn; kisha789; haori; horo; stdLean; dragging; real; _fjLeader; _lsNoFlag; _hoofVeilAt;
  _trDustT; annT; announced; battleNamed; dismounted; meritHearers; nameUntil; duelDone; duelOpponent; aimWarnT; _k06Seat; _retCallT;
  _remountWant; civ; isCourier; officer; helm; _k714F; _k714T; kote; menpo; spearTry; _gateFactor; _oldRe;
  _interiorGuard; _chief; sideTry; _talkFace; _talkUntil; kogashira; _mkT2; _run0; cornerUntil; evacuatedWound; bushoFightT; captured;
  surrender; k786Saw; _pacing; heroReach; heroWaitS; kosode; kosodeCol; tkDetour; _fewBackT; _k466c; _inabaStk; _rideChkT;
  _rideFoe; _taikoTaken; ramGrip; backDone; backT; ksPoint; ksResult; squadRallyCheck; loopP; loopWall; officerBackUntil; officerSaved;
  sama; hoovesAt; keepInvuln; lastTech; tech; isTomo; sinkT; sinkY; _lgFrom; _lgJoinT; _lgJoined; _lgMoved;
  _stdChase; _tkBsN; _tkBsT; callT; _towerTop; dirt; dodging; facing; fitT; fpk; fuku; guard;
  hachi; hero9; kbBowl; kbLac; keb; lacquer; left; mayRide; menpoStyle; mobbed; onGunResult; playerFightAt;
  pole; saya; shu; spearLook; tier; trim; u_dodging; weaponExtra; hitIncoming; hitKind; hitPart; _carryAt;
  _carryFoe; hitArmor; hitHorse; rearGraceUntil; rearWarnExpires; _k808T; allyOk; chiefNext; isTaisho; _k466H; cmdRideT; cmdSide;
  marchDeco; _mwL; _mwS; _noHurtLast; _noHurtN; _noHurtT; isUma; playerHitCap; _k708Again; _refuseGraceT; killAnnounced; killCryT;
  lastStand; _fightMid; _loopPoint; _tkRunnerFoot; _tkStuckP; _yariFlinch; appearance; backSayT; faction; heroDmg; loopSide; loopT;
  lullUntil; tkCut;
  waterBodyLevel; _guideWayWant; pinT; _cvKeep; jinchu; jinchuCheckT; noFlee; nanori; soloFor; takeNonPlayer; attackWarnAt; attackWarnLast; _warnFreeFor; spearStagT; heroWaitT; stepBackT; _fieldWay; _strayP; _strayN; _asPt;   // 桶狭間・山中城・三方ヶ原で残っていた字（戦ごとの字 _ks・_pit・_mk・_oke は入れていない）
}
export class UnitPlain {}
export const UNIT_SHAPE_N = 458;
