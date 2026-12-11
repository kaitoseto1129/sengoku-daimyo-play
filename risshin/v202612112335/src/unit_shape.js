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
export class UnitPlain {}
export const UNIT_SHAPE_N = 458;
