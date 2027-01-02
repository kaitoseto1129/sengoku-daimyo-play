// 12/16 クラウドわ（重さ全戦共通・桶狭間 okehazama〔実機 16.5fps〕）：戦（Battle）と軍（Army）が V8 の辞書の形（遅い読み）だった
//   （%HasFastProperties：桶狭間の60秒で Army 266・Battle 267 の持ち物でどちらも偽）。作りの外で一つずつ足した持ち物が百二十八を越えて辞書へ落ちる。
//   隊（units_group.js GroupShape）・兵（unit_shape.js UnitShape）と同じく、桶狭間の60秒に付いていた持ち物の名を同じ順で class の欄として先に持たせ、
//   作りの時に揃った形にする（欄は undefined で始まり、前と同じ所で前と同じ値が書かれる。in・Object.keys で戦や軍を見る所は無い）。
//   手法（prototype の関数）と同じ名の持ち物（play・pinArrow・dispose・say・bark・onKill）は欄に置かない（undefined で手法を隠すため）。?k1216as=0 で前
//   12/16 クラウドせ：firstBattle は Battle の原型の getter にしたので欄に置かず、裏の _fb・_fbIntro を置く（稲生が getter に掛け替えて辞書へ落ちていた）
const K1216AS = !/[?&]k1216as=0\b/.test(globalThis.location?.search || "");
class ArmyShapeOn {
  scene; world; hooks; units; spawnJobs; pendingSpawn; sndQ; sndPool; yieldPoints; lodCandidates; moraleSense; groups; structs; arrows; arrowPool;
  dead; _lazySweepAt; thinkWork; bulletCandidates; bullets; gridZ0; gridX0; gridZ1; gridX1; gridN; gH; gW; mountedList; playerShotAimers; cell; lodT;
  time; debris; fxStats; fxSphere; pN; sN; pPos; pVel; pCol; pLife; pGround; sPos; sVel; sLife; sIdx; pIdx; pKind; fxLight; points; hitFx; hitFxT; killSpray;
  tmpSphere; fujinLook; shadows; shadowDist; blobShadows; maxAttackers; combatStage; mobCapMax; _bmT; _bmMs; _born; playerUnit; playerRankFn; lethal;
  lethalIso; missile; hideBlood; solids; kumiCount; _segGrid; _segGridFree; _segGridList; _segGridN; _segGridLast; _segGridPrepared; _kishaN;
  reserve; reserveUnits; reserving; _f21late; _f21lateH; _f21lateHg; _despawnNow; spawnGuard; spawnSeen; extraBodies; structCollision; solidCollision; _hatQ;
  _hatSeen; _hatStep; hitReactionScale; ctlDt; _proCalm; rain; playerRunning; _kakare; _yariMae; _yariQ; frontlineDensity; _massOnAt; _massOnV; mass;
  _massNear0Done; foeLull; _k697zN; _k697zwN; _k697tN; missionMarkedEnemy; groundPhase; _pTrail; _horseWay; _hatScanI; _nearCountWork; _retinue;
  _hoofVeilReset; _hoofVeilN; solidGapN; _k153Leavers; _k1341LeaversA; _shedN; _honnoFreeSolids; _qTop; _qTopS; fenceGapN; _despShoutAt; _hbFrame; _hbSrc; _hbN;
  _hbWalls; _rushArea; playerSafeA; _playerFree; _k708R; sndBunch; _contactDustAt; k708; _nearPools; hitFxS; _updT0; wind; frameNo; _pruneAt;
  midPose; _viewFrustum; scanN; gridUnitsN; gX; gZ; gTeam; gCX; gCZ; gTmp; gList; maxBodyRadius; mlX; mlZ; gridSerial; gStart; gCur; gT0; gT1;
  gRowMin; gRowMax; gQ; gQs; _qCap; qualityDt; shadowNext; budgetThinking; _bw; threats; playerAttackers; _crowdList; _rideChk; crowdT; crowdWork;
  playerCrowd; playerMobbed; playerSupport; _crowdHist; _crowdHi; attackCap; duelScanT; yieldT; _hatScanT; groundStepT; _groundView; _reapT; groundT;
  groundScanDead; groundScanLitter; groundScanQuota; groundScanActive; _neB; _neD; _wpnGrid; _playerPressureAt; tier; playerAtkMax; playerReach;
  playerPullMax; playerIdleT; playerIdle; playerRushMax; playerPullN; playerRushN; _playerPressureFoes; _guideWay; _stV; _stD; _arrowWind;
  _playerWind; _arrowP0; _k210T; _k210M; _k210All; _playerFoeArea; _hiddenEvictPending; guideWayEnemy; guideWayAt; flashTex; flashes; flashBatch;
  flashBatchPool; smokeTex; smokes; _smkT; _smkN; smokePool; smokeBatch; smokeAcc; _qSrc; hoofSoundAt; qualityContact; _ghT; _gh; _missileHit;
  _freeSolids; _tatakeFrame; _tatakeList; _woodSource; _woodGrid; _missileVisit; _arrowHitWork; _lethalNM; litter; stains; stainPool; stainSlots;
  stainInst; corpses; corpseCells; k786s; _corpseSphere; groundKitNext; stainT; _hatEl; _hatSkip; _rdT; _rdN; looseHorses; _looseGrid; _hideAdd;
}
class BattleShapeOn {
  cleanupTasks; owner; game; G; index; def; hud; camera; warVoices; warSpeech; scene; _spWalk; world; stats; D; titlesAtStart; frustum; projView;
  army; battleSound; soundFronts; _fb; _fbIntro; firstFights; tracker; objectives; markers; interacts; timers; squad; squadGroups; rings; hostGroup; t;
  phase; pt; over; flags; warnT; hintQ; holdLeft; player; lethal; ready; castleSeat; _issuingOrders; _setupStepper; _setupHead; _setupDrain;
  _setupTail; _buildRest; _buildMid; _mixCarry; _tpl; bowRing; moveRing; enemyIntel; _heardAt; decisiveCamera; siegeKit; seamFills; _prologue;
  namedWarm; noboriWarm; flagWarm; retWarm; denrei; couriers; taisho; environmentSound; ai; tomoUnits; jinkei; campLife; warPeople; warCrowd;
  _openGrid; famousT; famousLeft; famousGroups; events; noboriFlags; prelude; _g5; resumeCp; startAutomatic; horseLoadPending; _backTickT;
  taishoGuard; startTiming; touchCoachActive; touchSwipeActive; _f03warm; _f41u0; _dfT; _veilHp; _veilAt; _veil; veiled; _spTick; _drumT;
  startTreesCleared; freezer; fenceT; headHoldTaken; holdT; holdId; holdPct; nanoriT; _gg; _holdTry; missionFightScan; gateAuto; _warF; _fjStay;
  _autoTalkId; _lull; pacingScanAt; pacingEmptyAt; _relief; kumiLead; _siegeFeel; _k826; allyOrdersT; allyOrders; allyMapRows; _retT; _retLords;
  honjinGuard; _acT; _mscT; _pur; _aoT; _aoFaceT; _gfT; _gfQ; _agT; _agHist; replay3d; replayLog; _k2P; _k2I; _ls; pressure; _lsLord; _marchSoundAt;
  lastSel; fukuT; stdScanT; _m4; hintSeeT; prevHp; aimedT; lostT; _nearFightN; climaxT; climax; flagNear; shoutT; encircle; isSummer; encounter;
  _idleAidT; missionGuide; _offRelease; leaderFollow; goalCount; goalTarget; _hudF; sightKey; dodgeGuide; _wgT; sites; _sitesTable; armyInit;
  netForceOut; force0; begunAt; _shapeSeeded; _distantProjection; _gsS; _openStep; _head; soldierScanT; _cntMax; lastMainDone; loopFaults; _scT;
  _scUnits; _scUnitN; _scList; _fcList; _fcT; _aoResT; _aoPeak; goalsDoneT; _fcDone; _fcDoneList; _warpBtn; _dangerScan; _dangerSeen; _dangerPeak;
  _cpStartNext; _cpStartN; warpOk; _terrainHints; _farNames; _pfScripted; encSayT; voiceRecent; _fsNear; missionFightAt; _acFight; meritFirstSpear;
  openSaid; _stockSaid; meritKills; _noticeAt; botSurviveUntil; _botBackPoint; _botEscapeStep; _botEscapeAt; _botEscapeX; _botEscapeZ;
  _botEscapeFromX; _botEscapeFromZ; _botEscapeWalk; _botEscapeAxis; lastSoldierCall; soldierKeyT; soldierCallT; soldierRecent;
  touchAttackGuideActive; touchMoveGoal; humanPreparationCap; _terrainHintsWork; sndName; _prologueDone; _k780j; _k780; scriptKick; scriptOrderRows;
  _scriptMs; _scriptMsN; _bhanashi; sbWeld; _edgeHost; _shP0; sbBuild; sbRoot; sb; sonae; senkyo; gunsei; _aoCorps; _aoSt; _aoOpen; _yariS;
  _aoFrontT; _aoLoad; _aoOrd; _allyDeathAt; _routEvt1; orderLineT; _lineRecent; ownHitT; killHitT;
}
// 12/16 06 UTC クラウドか（重さ全戦共通・森部 moribe〔実機 26.6fps〕・--trace-deopt を一秒ごとに数えた新しい道具 prototype/tools/_ka_deopt.mjs）：上の欄で戦と軍を速い形にした後、
//   欄に無い持ち物（森部の40〜50秒で rearWindupT・_aimedSweep・playerMobSoon・praiseT など）が戦の途中で一つ足されるたびに形が移り、
//   その形を当てにして最適化された関数（兵の一歩・bot・地の高さ・旗など三十〜百）がまとめて捨てられていた（「dependent prototype chain changed」：
//   森部 40〜50秒で 360 回。辞書の形〔?k1216as=0〕の時は 127 回）。置き場の全部の .js で rt.・battle.・b.・this.（battle.js）と軍（army.・A.・rt.army.・this.〔units・army_*〕）へ
//   書く名を拾い、原型の手法・getter の名を除いて欄に足す（戦 +352・軍 +438。V8 は千二十までの欄なら速い形のまま）。値は undefined で始まり前と同じ。?k1216ka=0 で前
const K1216KA = !/[?&]k1216ka=0\b/.test(globalThis.location?.search || "");
class ArmyShapeMore extends ArmyShapeOn {
  _rt; _n4Base; _irekaeN; withdrawLosing;   // k1224_irekae.js・battle_retreat.js が戦の途中で足す名
  gArrows; gArrowsI; gArrowsR; gArrowsRI;   // army_ranged.js が this[R] で足す名（森部・稲生の流しで拾った）
  R; U; __gunSync; __nagaLandGuard; __nagaWpGuard; _acc; _aidMoanAt; _aimed; _aimedSweep; _art; _autoDistant; _avHid; _borrowsDone; _cdN; _cdReset;
  _challenger; _coarse; _contactVoiceAt; _ext; _f15kC; _f15kF; _f15kN; _f15kR; _f21bt; _f21lod; _f21q; _fallDustN; _fallDustReset; _fallMudN;
  _fallMudReset; _fallenJob; _fallenPre; _fallenQ; _fgC; _fgKey; _fgT; _fireSpreadWrapped; _footMudN; _footMudReset; _fortRoadContext; _fortRoadEdges;
  _fortRoadRevision; _ghd; _ghdN; _hfPassF; _hgT; _hideG; _hideN; _hontouK; _hontouT; _hoofDustN; _hoofDustReset; _hoofMudN; _hoofMudReset;
  _impactPos; _k153LeaveN; _k26T; _k615gh; _kakareQ; _kinomeRunnerField; _kumi789; _lazySweep; _lp; _mapSeen; _mapSeenT; _memCapHorses; _mountainNet;
  _nagaRunnerEdges; _nagaRunnerWorld; _near; _nochargeCache; _nochargeT; _nodaPeopleBounds; _nodaSpears; _pGunAt; _playerHitTimes; _playerHitValues;
  _playerHitters; _poolRef; _rain; _reins; _reslain; _roadIdx; _sakaCache; _sakaT; _salvoQ; _sayu; _sectVol; _shFoes; _signSeen; _signSeenAt;
  _sinkViewAt; _slain; _stainN; _stainNm; _t; _tiltMath; _tobiNW; _umayaQuiet; _wadeAt; afterT; aftermath; aiT; aimless; alpha0; alpha1; ambushDone;
  ambushN; ambushT; ambushWait; anchor; aneBankDest; armor; arrCd; arriveAt; arrived; arrivedW; at; avHost; ax; az; b; backUntil; base; batch;
  batches; blockStates; boss; brForm; brSet; braceT; broken; burnColorAt; burning; butai; butaiRef; cavD; cd; chokes; civilianCavalry; clashed; cmd;
  colW; commanderName; confuseUntil; contact; contactGeo; contactMat; coverMeshes; ctl; cx; cz; data; defaults; deferred; dest; discipline; dogT;
  done; doorVia; duel; dustT; empty; enemyDist; engT; envCd; f0; face; facing; fadeK; fallenHorses; falling; fire; fire0; fireSet; fixed; flankGoal;
  fleeing; fluteT; focus; foeHost; foeNearT; followFn; followSpeed; force; form0; formSet; formation; fort; frame; fright; front; frozenEnd; frustum;
  fset; g; gap; garrison; gd; generalHurt; geometries; geometryIds; goal; gunAt; gunStats; h; heading; height; helpCd; helpChkT; helpT; here;
  heroAssistAll; hid; hidN; hidden; hieiGuidePlayer; hieiGuideWorld; hist; home; honjinAttacked; host; hostD; id; idleAt; idleLast; ids; igaCampBoxes;
  igaFront; igaFrontAt; igaRaidFrontUntil; igaRaidRecovering; imp; impCam; info; interiorGuardN; interiorRooms; isSmokeP; jinkeiGuard; jinkeiSpec;
  jobs; k; keepNear; kgRetreat; kind; kinds; kumi789; lampK; laneCd; last; lastBreach; lastGun; lastShot; lastSub; length; life; limit; line; log;
  lord; lordCmd; lordName; lordOrder; lordTgt; material; materials; matrix; matrixWorldNeedsUpdate; men; menShow; mikataCap; mikataFront;
  mikataFrontAt; mikataGateLine; mikataRetreatGoal; mikataReturned; mix; mode; modeT; mon; morale; moraleFleeDir; ms; n; nImp; name; nearR;
  needsUpdate; nextGeometry; noAI; noLitter; noOda; noRout; noWake; nominal; odaniResume; offFront; offRight; on; onArrive; onKill; onSignal; order;
  parked; parts; path; pathIdx; pend; people; peopleRout; ph; playerCounterUntil; playerMobSoon; pool; position; potAt; pressT; projection; pursueCd;
  push; pushGoal; px; py; pz; queue; rainAt; rainDone; rainEscape; rainK; rearStepAt; recyclePool; relief; retreatOnly; right; roadColumn; rout;
  routHide; routIn; rows; running; s; s0; s1; sallied; sampleGeos; saved; scale; scale0; scale1; scr; scripted; seed0; seekBase; seekRange; seekSet;
  selections; serial; shScenery; shigisanFlags; shyD; shyV; side; sigCd; sigT; skCd; solo; sourceBatches; sources; sp; spd; speed; spin; spot; stage;
  stainMerge; starvedAt; state; stay; step; still; stuckT; sunoWithdrawn; sway; swayAt; t; tH; tables; taisho; taishoAlive; taken; target; tateN;
  team; templeGates; tg; tick; tiers; took; torchOn; turn0; turn1; tw; unavailable; uniform; until; vatDraw; visit; vx; vy; vz; wait; waitT;
  wakeAlways; wakeDistance; wakeKey; wakeNeed; wakeOn; wakeT; walled; watch; wave; wdCd; wdFoe; wdN; why; width; wing; withdrawal; wk; worldMatrix;
  woundQ; x; x0; y; yAdv; yose; yoseFamily; z;
}
class BattleShapeMore extends BattleShapeOn {
  fpsS;   // 字で組んだ名で足される（森部・稲生・桶狭間の流しで拾った）
  __fireZones; __perchReal; __pinTok; __siegeLog; _a4kFolT; _a4kHgT; _a4kPush; _a4kPushT; _a4kTypeT; _afterBtn; _afterCarry; _afterDebris;
  _afterDrink; _afterHidden; _afterUsed; _afterWalk; _ariTriCand; _ariTriNear; _ariTriT; _av; _bGrowT; _bannerT; _barkVariants; _botChase;
  _botCoverAxis; _botCoverNext; _botCoverPoint; _botCoverUntil; _botHeadUntil; _botHeldBack; _botHoldLast; _botHoldOff; _botHoldSince; _botIgnore;
  _botWant; _botWithdrawAxis; _cdShown; _cf; _chokuCut; _closing; _closingDone; _courierSay; _cpMidN; _cpNext; _cpReached; _cpStep; _cpWatch;
  _crowdRescueAt; _cvvT; _dangerStep; _dangerT; _deadSpeakers; _deliveredNotice; _diedSaid; _distantBattle; _downT; _endCap; _f12N; _f12Px; _f12Pz;
  _f12Veil; _fall; _fenceBusy; _flankCryT; _fledNames; _fsAlly; _fsAllyN; _gaT; _gai; _gaiLog; _gateStuck; _generalCallT; _generalRecent;
  _generalSaid; _gsMax; _gungiDone; _headBlock; _headBlockT; _headHold; _headWalk; _hieiCamNear; _hudAcc; _hudN; _idleP; _imaSoftT; _innerHost;
  _jinDaiko; _k01PreStyle; _k02cross; _k02leash; _k02nfT; _k02nfV; _k02pace; _k06Cut; _k1204odds; _k1211; _k1211tK; _k1211w; _k15nmT; _k452; _k603T;
  _k603T0; _k702; _kakareS; _kmCtx; _kmCtxOf; _kmkHook; _lastBanner; _lookOffWrap; _lordSoftT; _lullN; _meritFullNoted; _mkGoalsRestored; _monoAlias;
  _monoCur; _mscLog; _nakaDoors; _netOrigin; _ng; _ngSmoke; _noticeOnce; _overWait; _p7; _p7Until; _p7ringN; _pendingNews; _pendingWords; _pressLatch;
  _pressed; _reasonSeen; _retMax; _rfLast; _rfN; _rfT; _rr; _saikaTri; _samBudget; _sayGate; _sayu; _sayuRows; _sayuUsed; _scCleanAt; _scCursor;
  _senkoe; _setupLater; _sgKaga; _sgOwnT; _spAuto; _spareH; _stockCut; _subAcc; _subDt; _sunoSparseTick; _svClose; _svFd; _tpFarErr; _trT; _trace;
  _triCand; _triD; _triNear; _triT; _triU; _ttFormG; _ttPressT; _uchijini; _ugL; _veilScanAt; _victoryWaiting; _waitErr; _waitInv; _waitT; _wplan;
  _x15fin; _yamaDep; _ymCtx; aftermath; aftermathSound; aimRing; allyAt; allyAttackSayT; allyCryT; allyDeaths; allyFallT; allyGroups; allyOrdersFocus;
  allyOrdersSayT; ambLineT; approachN; approachSaid; approachT; arrowWarnN; arrowWarnT; blockedMove; botCmdT; botCovering; botDeepUntil;
  botFollowingTaba; botLowCd; botLowUntil; botRetryT; botRoadPath; botShooter; botShotT; botSurviving; botTreatNext; botTreatUntil; botWithdrawBreath;
  brinkSayT; bushoSayT; butai; butaiRealCap; castShadow; cavSeen; cavStopT; choice; civScan; civStrike; civilianArmies; civilianBands; cmdUrgeUntil;
  coachCmd; coachEnemy; coachEnemyAt; coachLook; coachSwing; coachView; colMk; courierLog; coverGuide; cueAt; cutT; depthTexture; disposed; dodgeCue;
  dodgeRing; downReason; dreadRingT; duelBannerShown; edgeSlides; endT; ended; famousFallT; famousFalls; farFill; fearT; flagCallT; flankWarnT;
  frontFill; gateFills; genBackN; ghostFlag; guideEnemy; guideEnemyDirection; guideEnemyShown; gunWarnT; hailT; heardNotices; heldWin; hintGapT;
  horseTomoGroup; horsesSeen; humansPrimed; hushT; id; kamae; killerUnit; kmSmoke; lagWarnT; lastAck; meibaDone; meibaUntil; meritBag; meritBagCount;
  meritBlur; meritBlurPoint; meritBreaks; meritFirstHead; meritHidden; meritHiddenVisible; meritStops; misfireNoted; missionDangerUntil;
  missionJoinRing; mobSoonT; moribeOvfMesh; moribeRiffleN; nawabari; net; netForce; odaniNagareContext; onclick; orderObjectives; pacingBonus;
  pacingExpired; pacingForceEnd; pacingWarned; pendingChoice; perch; praiseT; programPreparation; pushSayT; rainWarnT; realm; rearWindupT;
  receiveShadow; regroupT; reloadCallT; resN; resT; rescueTarget; result; resumedFrom; resumingCp; retreatCallN; retreatCallT; retreatUntil;
  retryOpen; runnerSayT; scissorTest; scoldT; selFlashT; shitaku; shitakuGroups; signalCalls; sparG; squadDeadPending; squadDeadQueued; squadSize0;
  subWoundT; t11Hojo; tactics; takatoGuardAxis; textContent; timeLimit; tomoGroup; turnPractice; tut; tutPause; type; userDest; vicHoldUntil;
  violPend; visible; volN; volleyKillN; volleyKillTok; volleyWarnT; waveWarm; withdrawT; withdrawal; woundCallT;
}
export const ArmyShape = K1216AS ? (K1216KA ? ArmyShapeMore : ArmyShapeOn) : class {};
export const BattleShape = K1216AS ? (K1216KA ? BattleShapeMore : BattleShapeOn) : class {};
// 12/16 クラウドわ：世界（World）も辞書の形だった（%HasFastProperties：桶狭間・姉川の60秒で偽・持ち物 149〜150。作りと戦の中で一つずつ足す）。
//   軍・戦と同じく、桶狭間・姉川の60秒に付いていた持ち物の名を同じ順で class の欄として先に持たせる。原型の手法（update・heightAt・dispose・addFire ほか、
//   戦が自分の世界に包みを掛ける名も）は欄に置かない（undefined で手法を隠すため）。?k1216ws=0 で前
const K1216WS = !/[?&]k1216ws=0\b/.test(globalThis.location?.search || "");
class WorldShapeOn {
  scene; def; nearView; nearViewInfo; armyBatch; shadowWalk; field; villageFields; waterBlockedEscapeGetter; half; staticLight; seg; grid; step;
  castle; mood; hemi; nightFill; nightU; sun; firePool; fireCamera; fireFill; wearS; wearData; wearTex; wearDirty; splat; waterW; groundU; terrain;
  farGround; treeCardSavings; slopeTreeCount; treeMeshes; missileWood; cullList; treePoints; rainData; rain; nearRain; rainNear; splash; splashT;
  splashLine; splashPts; hailD; hail; skyMat; sky; stars; moon; mountMats; mountains; mountU; bolt; boltPoints; boltBranch; hemiCol0; farH; farLand;
  dustP; mudP; puffTex; sprayP; footWaves; dustMat; haze; dustVeil; mistVeil; bloodVeil; fires; cloudPhase; timeKey; sunOffset; _noSouthSun; fade;
  look; skyEnvKey; skyPhotoKey; baseHemi; envScene; envRT; fireLightT; dayClock; rainLevel; targetRain; onWet; spawnAt; fireFlagsDirty; fireGlowTex;
  glowGeo; smokeCol; farFires; emptyMovers; emptyArmies; lastFocus; hgtTex; lodList; armies; _foeHostN; onBolt; camRef; allySide; meTeam;
  recycleNear; wakeLive; distMul; skyEnvTex; envSkyMat; waterEscapeT; waterEscapeNear; time; lastFoot; wearT; afterT; boltT; farFlip; _shyT; wetness;
  soundFocus; pall; pallOn; _mistClearK; _noFogLight; _mistNow; detailVis; vis; _noMountMist; rainDim; duskT; _fhv; summer; lodCopyBudget; lodBudget;
  armyView; lodCursor; yieldWork; _hEpoch; _hc; _hce; flashT; boltD; boltFlashOn; _okeTrees; hailT; komorebi; nightBeaconCount; missileEarth;
  shaftAnchors; shafts; shaftPickAt; _fadeL; _noDawn; _dawnC;
}
export const WorldShape = K1216WS ? WorldShapeOn : class {};
// 12/16 07 UTC クラウドせ（わ 06 UTC の【未】）：戦の定義（def・BATTLES の一つ・持ち物 248〜294）が辞書の形のまま、
//   桶狭間の60秒で一コマに約3100回読まれていた（_se_defreads.mjs：civilianCrowd 579・enemySignVisible 357・focusEnemySignOnly 332 ほか。無い名の読みも多い）。
//   作りの後から一つずつ足すので欄では揃えられない→一度だけ原型に据えると V8 が速い形へ移す（同じ物のまま・中身も同じ）。戦の中で足されて
//   辞書へ戻ってもよいように数秒に一度据え直す（速い形なら軽い）。?k1216df=0 で前
const K1216DF = !/[?&]k1216df=0\b/.test(globalThis.location?.search || "");
export function fastProps(o) {
  if (!K1216DF || !o || typeof o !== "object") return o;
  function F() {}
  F.prototype = o;
  const r = new F();
  void r.__noSuch__; void r.__noSuch__;
  return o;
}
