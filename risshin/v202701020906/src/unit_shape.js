// K582 CPU【難】①（12/06 iMac k744-mure）：兵（Unit）の物の形を揃える。
//   兵の字は遊ぶ間に順もばらばらに足され（三戦で 657 種・一人 113〜350）、V8 で全員が辞書の形になっていた（docs/status/k1206_k582/README.md）。
//   桶狭間・設楽原・稲葉山で兵の 5% 以上が持つ字（458 個）を、作る時に同じ順で先に置く（値は undefined。字の有る無しを見る所は undefined と同じに読む）。
//   残りのまれな字は今まで通り後から足す。?k582shape=0 で前（何も置かない）
// 12/18 F18（重さ・兵一人あたりの一コマの手間・animateBody）：上の字は値 undefined で置くので、V8 は欄の型を「何でも」（Tagged）に決め、
//   後で小数を書くたびに小数の箱（HeapNumber 16B）を新しく作っていた（三方ヶ原 120秒 描かず 80コマ：animateBody だけで 2.7MB＝一コマ 34KB、GC の元）。
//   毎コマ小数を書く字のうち、①作る時に必ず数を入れる字（anim・heading・aiT・cd・moving・lastHitT・hitFlash・fright・confused・deadT）と
//   ②読む所が全部 `|| 0`・`> 正の数`・書いてから読む、で undefined と 0 が同じに働く字（animDt・qualityAnimDt・qualityMoveDt・detailDt・detailNextAt・
//   motionDt・motionAnimDt・woundRest・_runLean・flightLookYaw・animFrame。`??`・`=== undefined` で見る所が無いのを grep で確かめた）を、
//   -0（V8 では小さい整数でない数＝欄を初めから小数の型にする。読みは 0 と同じ）で置く。小数の欄は書いても箱を作らない（その場で書き換え）。
//   iPhone（JSC）は小数を箱に入れないので変わらない。見た目・動き・乱数は同じ。?f18num=1 で入（既定 切＝前と同じ undefined）
const F18N = typeof location !== 'undefined' && /[?&](f18num|f88gc)=1(&|$)/.test(location.search) ? -0 : undefined;
export class UnitShape {
  team; type; name; hp; maxHp; dmg; reach; cd = F18N; cdBase; windup; speed; run;
  range; heading = F18N; alive; fleeing; target; moveTo; atk; aiT = F18N; slot; isPlayer; isSub; confused = F18N;
  invuln; deadT = F18N; anim = F18N; moving = F18N; lastHitT = F18N; hitFlash = F18N; tag; noHead; moraleState; fright = F18N; backUntil; lookUntil;
  flag; uma; id; pos; vel; mv; moralePoint; moraleDir; push; group; isLord; namedShadow;
  standardFlag; standardFlagMat; standardFlagFaded; mesh; body; head; legL; legR; shinL; shinR; hand; wpn;
  armR; armL; lookWeapon; look; bodyRadius; bodyHeight; gridOrder; focusD; camD; qualityDistance; qualityWasOffscreen; _qSp;
  qualityTier; offscreen; qualityAbstract; shadowSelected; shOn; shSet; _tgtN; _lineRecoil; farSim; playerQueue; _besideN; _shooterN;
  x; z; _fbT; stanceLean; _groundXZ; fear; contactFrozen; detailDt = F18N; detailNextAt = F18N; _cpx; _cpz; _bornT;
  animDt = F18N; animFrame = F18N; _wpnFix; _gX; _gZ; _gT; _goz; _gox; _solidChkT; _spawnChkX; _spawnChkZ; _farWant; _turnH;
  _turnR; _turnAt; _turnBase; _goalH; _goalAt; _fwT; _fwOn; _formHid; camHidden; _hp0; _hpw; armor; swing; detailSenseAt; motionDt = F18N; motionFrame;
  bind; temper; qualityMoveDt = F18N; _farOrder; _farSignal; _farFleeing; qualityPoint; hit; contactStopT; lace; mon; qualityAnimDt = F18N;
  flagShape; hatColor; _farWhy; _farApp; _farGap; _farStep; _farPinChk; _farBlockT; qualityMemberOrder; _r3dSeen; _farSepT; _mwX;
  _mwZ; _fnT; _fn; keepReal; _wpnFixT; _runLean = F18N; flightLookActive; flightLookYaw = F18N; woundRest = F18N; poseTarget; braceInterrupted; contactBrace;
  contactLoad; contactDrive; contactStop; contactParry; contactParryHigh; contactParrySide; contactPush; contactCover; meleeCoil; meleeDrive; meleeStep; meleeTurn;
  breathHeavy; breathPhase; duck; lh; fallenLookYaw; flagLean; _stNear; _sfP; _solidFar; idl; _terrainFx; terrain;
  _tdef; _tdefHigh; detailSlow; detailOrder; detailSignal; thinkInterval; thinkShared; thinkQueued; thinkSerial; thinkQAt; restCheckAt; restThreat;
  fat; st7; _refuseT; _mill; _stuckOrder; _stuckX; _stuckZ; _stuckFocus; _groundCheckAt; _groundReturn; _moveTerrain; tire;
  _terrainTire; _bandCut; _gated; _settled; _calmOk; _lineFront; _spearCrowded; spearFront; _contactFront; _slopeCheckT; _slopeSide; _slopeZ;
  _slopeX; _footX; _footZ; _footY; _footAt; motionAnimDt = F18N; thinkPriority; pressBack; combatRetreat; squadRallyTo; squadRallySince; senseAt;
  _flankFoes; fearSafe; _desp; aiRow; meleeSide; row; watch; settled; humanPending; _fsNearOn; _rvP; shNearLook;
  _inaTrap; mudWalk; _awayFace; stk; _fsOn; _inouSignX; _inouSignY; _inouSignZ; _townWay; _flightX; _flightZ; _flightSpeed;
  _ovT; _nearPinChk; nearT; jamT; stepT; jammed; armorWear; _despFoe; _despT; _slopeDetour; _idleSenseAt; _idleFoe;
  _rcv; cheer; hat; spW; spearRear; spearSupport; spr; spLift; distanceAt; distanceTarget; distanceX; distanceZ;
  distanceTX; distanceTZ; distanceValue; _calmChkT; _calmFoe; _wadeAt; _wcW; detailEnemy; nextSupply; gunRainCover; gunPanWet; gunCordWet;
  gunAmmo; slipT; evLookX; evLookZ; evLookLeft; evLookCd; _sigOff; _sigW0; _afT; _farSolidT; _poseFrontAt; _poseFront; cloth;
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
  spearNearCamera; spearThruCam; _formSeen; _fsT; _triT; _tanoWay; _vk6; _vrk; vatL; vatR; vatW; vat; vatOn;
  _tkOteStuck; _tkWp; _tkBes; _boxT; _tkGate; sode; _inaShk; _cfx; _usP; _tkSpL; _hpre; _hpreLook;
  _hq; _k153Parts; groundShade; _shNear; _nearSignDanger; _nearSignLarge; _nearSignOn; _nearSignScore; _nearSignX; _nearSignY; _rsvStill; _stl;
  _d14Hp; tkAllyQ; wpnMat; _tkKs; _hiD2; _focusPoint; human; _humanBuild; _humanBuildLook; horseFearAt; _columnWay; _hurtSndT;
  _humanBuildMs; _f04Wait; _k1295T; _k1295N; _tiltW; _fsNearAt; _fsNearSeen; _humDropT; _k63Src; __trampleT; _allySignAt; _allySignSeen; _farSide; _farSideA;
  _farTryAt; _farGapW; _kyParent; _kyk; coverUntil; _farEsc; _despShoutT; rangedWound; efudaKey; efudaLook; _groundRecovery; _inabaScarp;
  tire24; gone; _shrunk; coveredUntil; _heft; _heftU; _heftW; face; pullUntil; kills; vatSubOk; _mountainWant;
  _innerRank; playerMeleeUntil; vatNameOk; _fh; _fhK; _fhT; _sqBest; _sqBestT; _sqCatch; _sqRun0; playerHelpSide; playerHelpUntil;
  _k153D; _horseDt; _hsv; _hsvN; _dripD; _dripGap; duelW; playerQueueA; playerQueueFront; playerQueueR; bindPoseT; kumi789;
  roster; wpnFaded; _pAimT; lineSide; lineStepT; _k153Yield; _fsFamN; _fsFamous; cheerT; escortT; hatOff; lastStagT; inouHitUntil;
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
  _interiorGuard; _madoT; _chief; sideTry; _talkFace; _talkUntil; kogashira; _mkT2; _run0; cornerUntil; evacuatedWound; bushoFightT; captured;
  surrender; k786Saw; _pacing; heroReach; heroWaitS; kosode; kosodeCol; tkDetour; _fewBackT; _k466c; _inabaStk; _rideChkT;
  _rideFoe; _taikoTaken; ramGrip; backDone; backT; ksPoint; ksResult; squadRallyCheck; loopP; loopWall; officerBackUntil; officerSaved;
  sama; hoovesAt; keepInvuln; lastTech; tech; isTomo; sinkT; sinkY; _lgFrom; _lgJoinT; _lgJoined; _lgMoved;
  _stdChase; _tkBsN; _tkBsT; callT; _towerTop; dirt; dodging; facing; fitT; fpk; fuku; guard;
  hachi; hero9; kbBowl; kbLac; keb; lacquer; left; mayRide; menpoStyle; mobbed; onGunResult; playerFightAt;
  pole; saya; shu; spearLook; tier; trim; u_dodging; weaponExtra; hitIncoming; hitKind; hitPart; _carryAt;
  _carryFoe; hitArmor; hitHorse; rearGraceUntil; rearWarnExpires; _k808T; allyOk; chiefNext; isTaisho; _k466H; cmdRideT; cmdSide;
  marchDeco; _mwL; _mwS; _noHurtLast; _noHurtN; _noHurtT; isUma; playerHitCap; _k708Again; _refuseGraceT; killAnnounced; killCryT;
  lastStand; _fightMid; _loopPoint; _tkRunnerFoot; _tkStuckP; _yariFlinch; appearance; backSayT; faction; heroDmg; heroHitAt; loopSide; loopT;
  lullUntil; tkCut;
  waterBodyLevel; _guideWayWant; pinT; _cvKeep; jinchu; jinchuCheckT; noFlee; nanori; soloFor; takeNonPlayer; attackWarnAt; attackWarnLast; _warnFreeFor; spearStagT; heroWaitT; stepBackT; _fieldWay; _strayP; _strayN; _asPt;   // 桶狭間・山中城・三方ヶ原で残っていた字（戦ごとの字 _ks・_pit・_mk・_oke は入れていない）
  // 12/12 クラウドわ（重さ・本能寺の残り）：本能寺 160秒で兵 285 人の形が 51 通りに割れていた。後から足されていた字を先に置く（値は undefined。in・delete で見る所は無い）
  _fogVat; _thPx; _thPy; _thPz; _thCx; _thCy; _thCz; _thR; honnoCloth; obi; skin; doorT; doorPt;
  _fbWant; _fbFace; _fbSpd; _fbStep; _fbDid; _fbFar; honnoExpression; _k452T; _k452X; _k452Z; _k452N;
  _zenyaKind; _zenyaVis; noWpn; lieWant; lieK; forceSpd; honnoLossCounted; honnoRest; _gotenOut; _tdefPrev; _tdefHighPrev; parkView; parkHid;
}
// 12/12 クラウド F51（重さ d14・司令塔の振り：GC の元）：高遠の 100 秒で 288 人が 10 通りの型に割れていた（同じ型 184 人）。割った字は作った後に足される
//   _hatL・_hatK（army_combat.js の兜の鍵・81 人）・_tkFw（takato/mihari.js・持たない 19 人）・_vs（crowd_vat.js の f51hatsu）ほか。
//   --trace-deopt で _unitStep 80 回・steer 70・collide 46 の最適化の取り消し（訳の殆どが wrong map）と、その間の小数の箱（一歩 1.35MB の多く）の元。
//   その字を UnitShape2 の後に同じ順で先に置く（値は undefined。有る無しの判定は前と同じ）。見た目・動き・乱数は変えない。?f51shape=1 で入（既定 切）
export class UnitShape3 extends UnitShape2 {
  _vs; _colupDone; _f51k; _hatL; _hatK; _tkFw; yariOpenUntil; _tkNoTg; _tkNoTgT; _f15show;
  reliefPoint; reliefX; reliefZ; reliefUntil; reliefAgainAt; reliefOrder; groundFlag;
}
// 12/16 10 UTC クラウドか（桶狭間の実機 2GB 落ち・MacBook Kaito の ?k1216shape の続き）：UnitShape2 を先に置いても、作った後で兵ごとに違う順で足す字が残り、
//   桶狭間（描かず iPhone 見なし SEED=1）で兵の字の並びが 150秒 167→300秒 205→600秒 250 通りと伸び続けた（道具 prototype/tools/_ka_sig.mjs）。
//   JSC（iPhone）では並びごとに形（Structure）の鎖と for…in の名前の控えが WebKit malloc に残る。足していた字（UnitShape3 の字と、
//   水の waterBodyLast・warp_guard の _wg・spearCamD・crowd_vat の _pv*・vatWK・_pu・groundDrawCost・桶狭間の oke* ほか）を同じ順で先に置く（値は undefined）。
//   delete する onWound は入れない。?k1216us=0 で前（UnitShape2 のまま）
export class UnitShape4 extends UnitShape2 {
  _vs; _colupDone; _f51k; _hatL; _hatK; _tkFw; yariOpenUntil; _tkNoTg; _tkNoTgT; _f15show;
  reliefPoint; reliefX; reliefZ; reliefUntil; reliefAgainAt; reliefOrder; groundFlag;
  waterBodyLast; _wg; spearCamD; _pvE; vatWK; _pvL; _pvW; _pvG; _pvLd; _pvA; _pvH; _pvS; _pu; groundDrawCost;
  _okeWay; _hidMoved; _yrBack; okeHitHp; okeDamageUntil; okeHitUntil; okeBlockUntil; _yrS; _okeD2; _edgeIn;
  okeDefeatUntil; guardCd; lordHome; _okeStageWay; umaLean; _recov; k786cut; deathType;
}
// 12/19 クラウド F73（重さ d11・?f73shape=1・既定は切）：UnitShape4 を先に置いた後も、作った後で兵ごとに違う順で足す字が残り、
//   設楽原 100 秒で兵 2,254 人が 138 通りの型（V8 %HaveSameMap）に割れていた（高遠 30・松川 25・関ヶ原 16）。兵の一歩の自分の時間（_unitStep 8.0s）の多くが、形の多すぎる読みの重さ。
//   四戦で兵の 1% 以上が後から足していた字（_n10・_vsU・motionContact・motionBodySpace・_ncOn ほか）を同じ順で先に置く（値は undefined）。
//   この字を in・hasOwnProperty・delete で見る所は無いのを grep で確かめた。字の数は 990＋16＝1006（V8 が辞書の形に落とす 1020 の下）
export class UnitShape5 extends UnitShape4 {
  _x; _n10; _vsU; motionContact; motionBodySpace; _ncOn; near10; _shParent; _btIn; perchVat; tower; yoseShield; footOnly;
  shR0At; shR0Blocked; shInAt; shInBlocked; hpFloor; anchorPos; _k153Leave; _fieldWant;
}
export class UnitPlain {}
export const UNIT_SHAPE_N = 458;
// 12/12 クラウドし（Opus・重さ全戦）：討死の覚え（u.death）は字が倒れ方・介抱・血溜まり・笠などで後から順もばらばらに足され、
//   本能寺 150〜170秒で 50 通りの形に割れていた。humansStep（humans_runtime.js 1549 の u.death?.aid）などが「wrong map」で
//   何度も最適化を取り消されていた。作る時に同じ順で先に置く（値は undefined。in・delete・keys で見る所は無いのを grep で確かめた）。?apx の deathshape0 で前
export class DeathShape {
  kind; floor; side; t; fwd; pace; cutTw; impactPending; aid; aidT; aidDur; dx; dz; startX; startZ; source; seekAt;
  tw; sx; sz; throe; th; roll; thK; moanT; crawl; mc; mcT; groundNormal; groundCX; groundCZ; hatQ; dropped; tb; hat;
  poolP; poolAt; poolKeep; poolX; poolZ; poolUx; poolUz; poolM; poolE; pool; helper; liftT; carry; mercyT;
  throwF; startBodyX; startBodyY; startBodyZ; startBodyHeight; impact; settle;
}
export const deathOf = (o) => (typeof window !== 'undefined' && window.__apx?.deathshape0) ? o : Object.assign(new DeathShape(), o);
// 12/12 クラウドし（Opus・重さ全戦）：骨の入った人（u.human）の字は作った後に順もばらばらに足され、本能寺 150秒で 28 人が 26〜27 通りの形に割れていた
//   （humansStep・humans_animate が一人ごとに違う形を見て wrong map で取り消され続ける）。本能寺で見た字と humans*.js で h. に書く字を作る時に同じ順で先に置く
//   （値は undefined。h を for…in で見る所は数と真偽だけを拾うので変わらない・in で見る所は無い）。?apx の hshape0 で前
export class HumanShape {
  u; root; model; bones; body; look; parts; seed; mode; lookSrc; k697T; k697F; k697W; k697z; domaru; k697; skeleton; gaitPhase; animB; motionB; pose;
  poseReady; gset; fpOffCache; mixer; act; w; last; spd; acc; wearFit; rigs; skelDirty; poseHidden; still; drove; flagHolder; flagMounted;
  flagFollowPole; kFar; noSh; animEvery; far; near; mwHold; clock; lastH; turn; decel; closeGait; sideFree; gaitSide; strideK; backK; lead34;
  still34; readyK; stance; exert; heavy; brPh; gaitK; runW; hurt; var; aimK; pSpd; accS; stHi; g22; stillT; slopeS; ww; turnLag; meleeStepYaw;
  dodgeK; kneelK; gaitYaw; combatFeetReady; gfW; noSink; lk; gR; gL; k831b; k831; f12on; sw; gripM; bodyScreenGeometry; k697D2; gf41; groundFeet;
  startT; startFn; startSn; startK; startL; _wRun; stopT; stopK; stopL; runPh; fpRl; fpOff; blP; grip0; upK; atkB; guardK; lastSwing; mtMat; f12d;
  grip; tiredK; k705; showAt; mc; hold; mw0; mcAtk; mcHit; mcKisha; mcDirB; mcDirS; idle; zaT; fpDrop; flU0; flU1; fpSettle; pv18; st50; flC; flk; bow0; bowUp; bowK;
  pvS; pvL; pvA; pvH; pvT; pvK; combatFeet; combatFeetX; combatFeetZ; combatFeetY; combatFeetHeading; combatFeetRK; pivotStep; combatHit; hidAt; swd;
  fence; poolKey; leased; poolDefaults; k705s; k2; hiOK; faceOK; deathSpeed; dvar; thY; thV; rd47; dg0; thT; thA; deadAge; mcDieDone; rg47;
  deathSeenAt; animSlot; _wl; F; armorScreenGeometry; blT; bodyD2; bodyFar; bodyMid; bowMoved; cg; cmd; cmdHid; cmdK; cover; domaruScreenGeometry;
  exK; expr; faceM; facePending; farHid; geoFar; gusoku; hands; hatOff; helmScan; kbOdo; kisha; kz; kzMesh; loanedDomaru; lodFar; nearArmorGeometry;
  pivotFeet; pivotFirst; pivotTime; pressWeight; progWait; r53; reinTwo; rod; rs; saihai; scanOn; settledOffset; settledX; settledY; settledZ;
  shoutT; stand; vatRig; vk6Save; xb;
}
export const humanOf = (o) => (typeof window !== 'undefined' && window.__apx?.hshape0) ? o : Object.assign(new HumanShape(), o);
