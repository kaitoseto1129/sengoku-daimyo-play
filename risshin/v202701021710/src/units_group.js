// 隊（class Group：陣形と持ち場）と兵一人（class Unit）
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { TYPES } from './units_data.js';
import { UnitShape2, UnitShape3, UnitShape4, UnitShape5, UnitPlain } from './unit_shape.js';
import { F73STEP } from './unit_x.js';
import { UnitShapeJ, assignJ, UNIT_J_STAT } from './unit_shape_j.js';
import * as THREE from 'three';

// ---------------- 部隊・兵 ----------------
let nextId = 1;
// 12/05 F41：支度の作り置き（army_reserve.js warmWaveLooks）で使った番号を戻す（後の兵の番号＝姿の割り当てを前と同じにする）
export function idMark() { return nextId; }
export function idRestore(v) { nextId = v; }
// 隊の人数（count）を一コマの間だけ覚えるためのコマの番号。Army.update の頭で一つ進める
export const COUNT_FRAME = { n: 0 };

// 陣形の呼び名（号令・軍配の札に使う）。魚鱗・鶴翼は足軽大将から
export const FORM_JA = { line: '横隊', column: '縦陣', loose: '散開', yari: '槍衾', dense: '密集', march: '行軍', gyorin: '突撃', ring: '方円', kakuyoku: '鶴翼' };

// K314（kaito2 毎時 12/02）：隊の持ち物の並びを揃える。戦の中で後から足される持ち物の順が隊ごとに違い、手取川の58隊が43通りの形（地図）に分かれ、
//   隊を読む所が全部「多すぎる形」の遅い読みになり、形の作り直し（毎秒約50）と最適化の捨て直しが続いていた（V8 の --log-maps・--trace-deopt で測った）。
//   手取川の90秒で全部の隊に必ず足されていた持ち物を、作りの時に同じ順で先に置く（値は undefined＝無いのと同じに読める。'in'・Object.keys で隊を見る所は無い）。
const GROUP_LATER = ['qualityFar', 'qualityCombat', 'qualityGroupDt', 'qualityOrder', '_cntF', 'qualitySignal', '_cntL', '_cnt', '_engAt', 'wavered',
  '_rallyLeader', 'calmT', '_slotChkAt', '_routeCols', '_slotFit', 'pathRevision', 'signalOrder', 'signalDest', 'signalDestX', 'signalDestZ',
  'signalPathRevision', 'signalPath', 'signalFocus', 'signalAssault', '_readyCount', '_gfAt', '_ax', '_az', 'anchorSpeed', '_foeT', '_advanceSpeed',
  '_t', '_wob', '_lastAv', '_terrainLoose', '_ph', '_form0', 'marching', '_stepCols', '_stepForm', '_stepMarch', '_stepN', '_stepWidth', '_stepSpacing',
  '_stepYari', '_stepRanks', '_stepColW', '_stepGun', '_stepCav', '_stepRouteCols', '_stepStretch', '_face', '_wh', '_whOff', '_rsvSt', '_sgHd',
  'allOutRun', '_stdChecked', 'stds', '_leftFrac'];
// 下の作りの終わりで必ず書く持ち物も、o の持ち物（戦ごとに違う）より前に置いて同じ形を保つ
const GROUP_SHAPE = { fleeSet: false, id: 0, units: null, initial: 0, _slotLayout: null, _layoutTmp: null, _slotGun: null, _slotProbe: null,
  _centerProbe: null, _slotUsed: null, _slotDuplicates: null, _slotPass: 0 };
for (const k of GROUP_LATER) GROUP_SHAPE[k] = undefined;
const GROUP_SHAPE_ON = !/[?&]k314shape=0/.test(globalThis.location?.search || '');   // ?k314shape=0 で前

// 12/16 クラウドわ（重さ全戦共通・桶狭間 okehazama〔実機 16.5fps〕）：上の揃えを入れても、隊は全部 V8 の辞書の形（遅い読み）のままだった
//   （%HasFastProperties：桶狭間の 38 隊すべて偽・一隊 124〜147 の持ち物）。Object.assign で百あまりを一つずつ足すと、作りの外の置き場が
//   百二十八を越えた所で辞書へ落ちる。兵（unit_shape.js UnitShape）と同じく、同じ百二つの名を class の欄として先に持たせ、作りの時に
//   一度で揃った形にする（値も順も前と同じ：欄は undefined で始まり、下の Object.assign が前と同じ値を書く）。?k1216gs=0 で前
const GC_EVAC = !/[?&]k1228gc=0/.test(globalThis.location?.search || '');   // 12/28 center の連れ去られた者を外す（?k1228gc=0 で前）
// 12/31 v4（K1756-100・紙 docs/specs/v4_shizugatake_1231.md）：横陣は肩が触れるほどに詰める決め（間隔 0.63 倍）で、戦が「名のある者を 3.5m ずつ離す」と書いても 2.2m に縮み、名札が一所に固まっていた。
//   名のある者が四人以上・十六人以下・間隔を 3m 以上と書いた組の横陣だけ、書いた間隔のまま並べる。?v4nm=0 で前
const V4NM = !/[?&]v4nm=0(&|$)/.test(globalThis.location?.search || '');
const K1216GS = GROUP_SHAPE_ON && !/[?&]k1216gs=0\b/.test(globalThis.location?.search || '');
class GroupShape {
  team; faction; name; order; formation; width; spacing; anchor; facing; dest; path; pathIdx; speed; aggro; seekRange; morale; noRout; routed;
  fleeDir; flankHits; flankAwarded; dmgMult; defMult; isPlayerSquad; focus; fire; leader; onRout; assault; label; fleeSet; id; units; initial;
  _slotLayout; _layoutTmp; _slotGun; _slotProbe; _centerProbe; _slotUsed; _slotDuplicates; _slotPass; qualityFar; qualityCombat;
  qualityGroupDt; qualityOrder; _cntF; qualitySignal; _cntL; _cnt; _engAt; wavered; _rallyLeader; calmT; _slotChkAt; _routeCols; _slotFit;
  pathRevision; signalOrder; signalDest; signalDestX; signalDestZ; signalPathRevision; signalPath; signalFocus; signalAssault; _readyCount;
  _gfAt; _ax; _az; anchorSpeed; _foeT; _advanceSpeed; _t; _wob; _lastAv; _terrainLoose; _ph; _form0; marching; _stepCols; _stepForm;
  _stepMarch; _stepN; _stepWidth; _stepSpacing; _stepYari; _stepRanks; _stepColW; _stepGun; _stepCav; _stepRouteCols; _stepStretch; _face; _wh;
  _whOff; _rsvSt; _sgHd; allOutRun; _stdChecked; stds; _leftFrac;
}
// 12/16 07 UTC クラウドか（重さ全戦共通・森部 moribe〔実機 26.6fps〕・桶狭間 okehazama〔実機 16.5fps〕）：上の欄で隊を速い形にした後も、欄に無い持ち物
//   （integrity・_mvWait・_mvLag・frontlineContactAt・_aoMvT・signal* ほか）を隊ごとに違う順で戦の途中に足すので、隊の形（V8 の map）の枝が増え続け、
//   最初に整数（0）で書いた欄へ小数が入るたびに枝の全部が捨て直されていた（--log-maps で森部 40〜46秒に一〜二秒ごと、army_morale の integrity・
//   army_groups の _mvWait などで一度に 60〜250 の形の捨て直し）。森部と桶狭間の150秒までに隊へ足された名（道具 prototype/tools/_ka_gkeys.mjs）を
//   欄として先に持たせる（値は undefined で始まり前と同じ。原型の手法と同じ名は無し・delete する defMultNpc・_k13dn は外す）。?k1216gk=0 で前
const K1216GK = K1216GS && !/[?&]k1216gk=0\b/.test(globalThis.location?.search || '');
class GroupShapeMore extends GroupShape {
  _smv; qualityWork; qualityLoss; _rgT; _slotTypes; _mix; isGun; _spawnN; cav; cavShare; isBow; arm; blocky; lordHere; _clearSerial; _clearBox;
  _clear; _hlF; _hlL; _hl; _reliefMax; _hlI; _ymAt; _foeNear; _foe60; _foe20; _foeRun; fixed; signalUntil; _kind; _ai; signalSerial; signalFrom;
  signalAt; signalKind; signalStart; _atTx; _aoPathAt; _fitAt; _dustC; _afT; onArrive; _turnProbe; _turnCheckAt; _turnClear; stay; _fitProbe;
  _fittingSlots; yariRanks; _mvLagAt; _mvLag; _mvFoot; _mvV; _mvWait; _integAt; integrity; _trait; st5; stretch; _pacingIdleAt; _swapIn; _marchOrd;
  _smvC; _gunFwd; _stopT; _stopSpeed; _aoMvT; isReserveTpl; _far; _fujinRow; _fjR; _mvK; frontlineContactAt; frontlineMeleeUntil; _qN; formLoose;
  _looseT; _smAt; _shWhy; _shQ; _shVeil; _fjGoChk; _fjMvChk; _allOut; _allOutT; _shEarly; _whPoint; _k781N; _atFo; _atFoT; _cavN; _cav; _k466Pg; _aoQuiet; _flagAt;
  _flag; keepMoveOrder; _atU; _amOn; _wasEng; _yhAt; _yh; noGuard; _amAt; _glideTo; mp; mpAt; mpPeak; calm; _meleeUntil; _fjFlag; _fjMoving; _aoTgt;
  _v1kkN; _aoDest; _scriptBefore; _honjin; rallyT; supp; historicalOrders; _nbFace; _nobs; _nb0; noAI; _okeRest; _tilted; _aoStay; _fjFord; holdFire; paceFree; noRelief;
  histStay; _k1211d; _deployT; _rfBank; _wkSlept; qualityDecisions; bowT; _rainAt; _proHeld; _proQuiet; _proNoEng; commanderBoostAt; commanderPush;
  commanderPushUntil; _reliefOf; _relievedBy; _apCharge; noEngage; _slamBeat0; guard; _fjGo; _massNear0; _arriveCall; _arriveCheckAt; arrivalStatus;
  _tailCheckAt; _tailLag; _waitT; _routeProbe; _k466A; _idleT; _gfnAt; _gfn; _gfnC; _pinOff; _hideD; _edgeIn; _hideWalk; _head; playerAimAt; mpUp;
  colW; _nbF; commanderLostAt; commanderLostMinor; marchDeco; prologue; arriveNoncombat; ai; noRing; roadColumn; _proPath; _proStop; _proFace;
  hidden; _horseBattleN; _igC; jinkeiSpec; _fjWoke; _fwAt; _ymOn; _ymClr; _reformT; flankBarkT; kumiNo; frontlineOrder; _fjGoT; retreatOnly; _aoNoAI;
  guardSight; _moribeCenter; _rfAwake; commanderAdvanceAt; _k466Pa; _fjRelSeen; mpSurge; _routLeft; _routChkT; _k466Wt; _ygDest; _yumiPull;
  _ygArrive; taishoGuard; _fwSt; k708ContactAt; _routWhy; _routEvtT; yariBrokeAt; _yrT; _yr; isRunner; _retFocus; _fjHid; _k1211back; _massLat;
  _massW; _massS; _massRow; _massBack; _massOwn; _mbBack; pursuing; _aoPursueT; ambush; front; _hf; guardLeash; _lsh; cavCountAt; cavReady;
  cavAligned; regrouped; regroupT; regroupRecovered; regroupStart; regroupCheck; _hasCrouch; kind; _pushChkT; _rip54; _agProbe; okeSide; okeBack;
  _moribePressDest; _moribePressArrive; _aoThreat; _aoChased; _gunSlots; _gunSlotsAt; arrived; _moribeHoldDest; _moribeHoldArrive; _moribePushDest;
  _moribePushArrive; _aoHold; _meritBroke; orderRing; selRing; _followPoint; _catchUp; _sqMvT; _k781Hold; _k712Walk; _k712To; _k712Goal; _wayTry; _wayAt; _routeHelpAt; _preRest; _v1Firm;
  _pacingProbe; _pacing; _pacingRestUntil; march; hatamoto; noPursue; _k466Sp; _k466Who; _moribeHatDest; _moribeHatArrive; _fjN; _k794L; fuku;
  _followSaid; k1234; kogashira; kogaLostAt; _sqMarch; _sqStopT; _chargeShockT; _origSpeed; _pushHalt; vCall; guardOn; isTomo; horseTomo; _blkFoe; _blkFoeT;
  moribeOrderStatus; _snap; gunWait; _heldByCmd; _gather; _commandStatus; _commandReply; _msc; _mscCd; _riverShotT; _lethalHushed; general; wideReal;
  recyclable; isReserve; _rsv; _agGo; fukuGone; okePlayerHelp; _marchDone; people; cavRallySay; _encW; lastVolley; rallied;
}
// 12/23 F73 ?f73step（既定は切）：d14 の 40〜55 秒に隊の形が 23 回移っていた（_gfProbe・_tkBladeBase・_av ほか）。d14・d11・d07・d15・e09・k06 の 60・150 秒までに
//   GroupShapeMore の外で隊へ足された名（_ka_gkeys.mjs）を、さらに前もって置く（値は undefined で始まる。delete される defMultNpc・dmgMultPlayer・gunGuard は外す。隊の手法と同じ名は無い）
class GroupShape73 extends GroupShapeMore {
  _av; _scriptNext; _shLate0; _tkHome; butai; _lastDispatch; reserve; _dispatchSeq; dispatch; _tkBladeBase; followColumnRoad; directOrders; trailFollow; _roadSlots; _avBack;
  _stAggro; _stN; fullStrength; interiorHold; _avReal; p7; salvoOnly; salvoAt; _tkFire0; _tkFireOff; _stHeld; reloadCallT; _huSp; pending; _sgAt; _sgTwice; noRetinue;
  _shFp; _shFpN; ranks; _h4; gunNoOneShot; noCard; shFill; noFrontline; _k713P; _k713P0; fireArc; _fkAt; _fieldWait; shRank; band; shRow; _losBlocked; shBlind;
  shBlindSpeed0; shBlindDmg0; shBlindSpeedSet; shBlindDmgSet; _cdAt; shWaiting; noSleepFar; _idleOk; _k713Q; shShotAt; shShotN; shSpear; campGuard; shTaba; _k713At;
  _k713In; noLone; tailTol; _k713Z; keepReal; _routAt; _rlT; gunTurnUntil; _tdCut; target; def; cavalry; missiles; _rallyUnableSaid; onEachSpawn; k826; _kiba; shDashOff;
  nfAt; nfN0; shDashRun; shCharged; nfLastT; nfArrive; shNoDeep; shGallop; yoseTower; popOk; shNoThin; shNoKeep; shBreachWay; shHide; k467; capKeep; capKeepWait; noRun; _wq; _wn; woke;
  yariKneel; _k712Ord; _k712At; _k712BackAt; _ahC; _courierT; k712here; _dpN0; _dpFill; _dpAim; _dpDone; _routSaid; _courierNoticeT; _fjFr; _grHome; _losOff;
  _autoYariSeen; _autoYari; _autoYariFrom; _mvGo; _d15Dmg; _gfProbe; flag; _goalFoeT; lbStay; _flT; _fjZ0; openOrder; _fz; _men0; showMen; _kkAt; _home; _noPush;
  _k825Aggro; _c12stay; _k06Sp; _k06Fol; _kkDone; catchUp; _sgMv; _k466Lv;
}
const GroupBase = K1216GS ? (K1216GK ? (F73STEP ? GroupShape73 : GroupShapeMore) : GroupShape) : class {};

const R0 = (g) => g.gunRanks();
export class Group extends GroupBase {
  constructor(o) {
    super();
    Object.assign(this, {
      team: 0, faction: 'oda', name: '', order: 'hold', formation: 'line', width: 0, spacing: 1.5,
      anchor: { x: 0, z: 0 }, facing: 0, dest: null, path: null, pathIdx: 0, speed: 2.2,
      aggro: 10, seekRange: 45, morale: 100, noRout: false, routed: false,
      fleeDir: { x: 0, z: -1 }, flankHits: 0, flankAwarded: false, dmgMult: 1, defMult: 1,
      isPlayerSquad: false, focus: null, fire: true, leader: null, onRout: null, assault: null, label: '',
    }, GROUP_SHAPE_ON ? GROUP_SHAPE : null, o);
    this.fleeSet = !!(o && o.fleeDir);   // 逃げる向きを戦の定義が決めたか（決めていなければ、崩れた時に敵から離れる向き）
    this.id = nextId++;
    this.units = [];
    this.initial = 0;
    // 持ち場の計算と半秒ごとの通り道・到着判定に使う入れ物は、隊の支度中に用意する。
    // 行き先として持ち続ける呼び手には、従来どおり独立した座標を返す。
    this._slotLayout = { f: '', sp: 0, sd: 0, cols: 0, R: 0 };
    this._layoutTmp = { f: '', sp: 0, sd: 0, cols: 0, R: 0 };   // K738：out を渡さない layout の呼び（毎コマ g.layout(g.initial).cols）の使い回し。呼び手はその場で読むだけ
    this._slotGun = { col: 0, k: 0, cnt: 0, row: 0 };
    this._slotProbe = { x: 0, z: 0 };
    this._centerProbe = { x: 0, z: 0 };
    this._slotUsed = new Map();
    this._slotDuplicates = [];
    this._slotPass = 0;
  }
  alive() { return this.units.filter((u) => u.alive); }
  // 11/18 k365-cloud-43（K365② 重さ）：一コマに何か所からも呼ばれ、その都度隊の全員を数えていた（山崎の450〜560秒で自己時間1.6%）。
  //   同じコマ（Army.update ごとに進む COUNT_FRAME）で隊の人数（units.length）が変わらなければ前の数を返す。増援で人が増えた時は数え直す。
  get count() {
    if (this._cntF === COUNT_FRAME.n && this._cntL === this.units.length) return this._cnt;
    let n = 0; for (const u of this.units) if (u.alive && !u.dying && !u.evacuatedWound) n++;
    this._cntF = COUNT_FRAME.n; this._cntL = this.units.length; this._cnt = n;
    return n;
  }
  // count が 0 でないか（一人目で止める）。毎コマ全隊の「生きているか」だけを見る所用（11/18 夜50-47 K210：設楽原で count が 2.8%）
  // 11/28 K564（cloud-12・設楽原の写しで自己 1.3ms）：同じコマに count を数えてあればそれを使う。前の方の兵が倒れた隊は毎回長く数えていた。
  //   生きている者が見つかった時は、同じコマのうちはその答えを使い回す（count と同じく、コマの途中の倒れは次のコマで数え直す）
  hasLive() {
    if (this._cntF === COUNT_FRAME.n && this._cntL === this.units.length) return this._cnt > 0;
    if (this._hlF === COUNT_FRAME.n && this._hlL === this.units.length) return this._hl;
    // 前に見つけた生きている者から見る（前の方が倒れた隊を毎回頭から数えない）
    const U = this.units, n = U.length; let r = false;
    const i0 = this._hlI < n ? this._hlI : 0;
    for (let k = 0; k < n; k++) { const u = U[(i0 + k) % n]; if (u.alive && !u.dying && !u.evacuatedWound) { r = true; this._hlI = (i0 + k) % n; break; } }
    this._hlF = COUNT_FRAME.n; this._hlL = this.units.length; this._hl = r;
    return r;
  }
  center(out = {}) {
    let x = 0, z = 0, n = 0;
    // 12/28 クラウド domyoji の持ち主：降って連れ去られた者（evacuatedWound・場から外した体）は count と同じく真ん中に数えない（崩れた組の印が誰も居ない所へ寄った・?k1228gc=0 で前）
    for (let i = 0, U = this.units; i < U.length; i++) { const u = U[i]; if (u.alive && !(GC_EVAC && u.evacuatedWound)) { x += u.pos.x; z += u.pos.z; n++; } }   // K738：番号で読む（毎コマ隊ごとに何度も呼ぶ・同じ順）
    out.x = n ? x / n : this.anchor.x;
    out.z = n ? z / n : this.anchor.z;
    return out;
  }
  forward() { return { x: Math.sin(this.facing), z: Math.cos(this.facing) }; }
  // 鉄砲の段の数（鉄砲の隊だけ。ranks で決められる。1 なら一列）
  gunRanks() { return this.isGun && (this.formation === 'line' || this.formation === 'yari') && !this.marching ? Math.max(1, this.ranks || 2) : 1; }   // 三段は戦の定義の g.ranks = 3 で（既定の二段の方が一度に撃つ数が多い）
  // 並び方：横に何人、横の間（sp）と段の間（sd）
  //   横陣は横を詰め（1.1m ほど）、段の間を少し空けた（1.6m ほど）浅く広い形。正面の幅で大軍に見せる
  //   騎馬の隊は 2〜3 段の塊（馬は横 2m・前後 3m ほど場所をとる）
  named4() {   // 名のある者が四人以上か（人数が変わった時だけ数え直す）
    const us = this.units, k = us.length;
    if (this._nmK !== k) { this._nmK = k; let c = 0; for (let i = 0; i < k; i++) if (us[i].name) c++; this._nm4 = c >= 4; }
    return this._nm4;
  }
  layout(n, out = this._layoutTmp || (this._layoutTmp = { f: '', sp: 0, sd: 0, cols: 0, R: 0 })) {
    const f = this.marching ? 'march' : this.formation;
    // 狭い虎口では散開後の間隔だけ指定できる。行軍の道幅や兵の速さは変えない。
    let sp = f === 'loose' ? this.spacing * (this.looseSpacing ?? 2.2) : f === 'yari' ? this.spacing * 0.8 : f === 'dense' ? this.spacing * 0.58 : this.spacing, sd = sp;
    const wide = f === 'line' && !this.isGun && !this.cav && this.spacing >= 1.4;
    // 横陣は肩が触れるほどに詰め、段も厚くする（kaito 11/2 Q「兵がまばら。もっと密集させる」）：横 0.95m・段 1.3m ほど
    if (wide) { sp = this.spacing * 0.63; sd = this.spacing * 0.87; }
    if (V4NM && wide && n <= 16 && !this.isPlayerSquad && this.spacing >= 3 && this.named4()) sp = this.spacing;   // 名のある者の一列は詰めない（下の V4NM）
    // 11/14 K292 司令塔：戦が blockForm を決めた時は、備を横長の線でなく厚い四角の塊に（奥行き＝幅の半分以上。図鑑の「備ごとの塊」）
    const blk = this.blocky && !this.isPlayerSquad && !this.cav && !this.isGun;
    let cols = this.width || Math.max(2, Math.ceil(Math.sqrt(n * (wide && !this.isPlayerSquad ? 3.2 : 2.2))));
    if (blk && wide) cols = Math.min(cols, Math.max(2, Math.ceil(Math.sqrt(n * 2.2))));
    if (this.cav) {
      sp = this.spacing * 1.3; sd = this.spacing * 2.1;
      if (!this.width && f !== 'column' && f !== 'march') cols = Math.max(2, Math.ceil(n / (n >= 12 ? 3 : n >= 5 ? 2 : 1)));
      if ((this.faction === 'takeda' || this.faction === 'akazonae' || this.faction === 'furin') && f !== 'column' && f !== 'march') {
        sp = 1.5; sd = 2.8; cols = Math.max(2, Math.ceil(n / (n >= 6 ? 2 : 1)));
      }
    }
    if (f === 'column') cols = this.colW || 2;   // 縦隊の列の数（道幅に合わせて g.colW で決められる。既定は二列）
    if (f === 'march') cols = this.colW || (n >= 24 ? 4 : n >= 9 ? 3 : 2);
    // 槍衾の段の数（既定は二段。g.yariRanks で三段にもできる）
    if (f === 'yari') cols = Math.max(2, Math.ceil(n / (this.yariRanks || (blk ? Math.max(2, Math.round(Math.sqrt(n / 2))) : 2))));
    // 魚鱗（突撃の深い縦隊）：正面を狭く、段を深く詰める。鶴翼（薄く長い横陣）：二段で横へ長く、両の端が少し前へ出る
    // 密集：門を破る勢いの固まり。正面を狭く、ほぼ真四角に詰める（縦隊より幅を持たせ、槍衾より深く）
    if (f === 'dense') cols = this.width || Math.max(2, Math.ceil(Math.sqrt(n)));
    if (f === 'gyorin') { sp = this.spacing * 0.8; sd = this.spacing * 0.95; cols = Math.max(2, Math.ceil(Math.sqrt(n * 0.6))); }
    if (f === 'kakuyoku') { sp = this.spacing * 0.95; sd = this.spacing * 1.1; cols = Math.max(2, Math.ceil(n / 2)); }
    // 接触中は密集の間隔へ。列数と号令は保ち、後列が前の背へ詰める。
    if (this._meleeUntil > (this._t ?? 0) && !this.marching && !this.routed && !this.cav && !(this.cavShare > 0.1) && !this.isGun) {
      sp = Math.min(sp, this.spacing * 0.58); sd = Math.min(sd, this.spacing * 0.58);
    }
    // 12/08 kaito（映画『関ヶ原』の突撃の間「空間はこれくらいでいい。騎馬隊も」）：openOrder の戦は、騎馬は一騎ごとに cav（4〜6m）、徒歩は foot（1.5〜3m）まで開く。
    //   斬り合いの詰め（上の 0.58 倍）でも徒歩は foot の八割より詰めない。行軍・縦隊（道幅）と鉄砲の段は変えない
    const O = this.openOrder;
    if (O && f !== 'march' && f !== 'column' && R0(this) <= 1) {
      if (this.cav) { const c = O.cav || 5; sp = Math.max(sp, c); sd = Math.max(sd, c * 1.15); }
      else if (!this.isGun) { const ft = O.foot || 2; const m = this._meleeUntil > (this._t ?? 0) ? 0.8 : 1; sp = Math.max(sp, ft * m); sd = Math.max(sd, ft * 1.15 * m); }
    }
    // 11/11 備の崩れ：乱れ・退きの組は間延びする（army_morale の g.stretch。行軍・縦隊は変えない）
    if (this.stretch > 1 && f !== 'march' && f !== 'column') { sp *= this.stretch; sd *= this.stretch * 1.15; }
    // 12/22 K1234 kaito（12/20「兵がごちゃごちゃ・兵数が多い戦は密度を半分に」）：両軍一万を超える戦（battle.js が g.k1234 を付ける）は横 1.2 倍・段 1.67 倍に開き、
    //   面積を二倍（濃さ半分）にして列と隊の形を見せる。行軍・縦隊（道幅）・狭い虎口（looseSpacing・rankSpacing）・道の列の制限の隊は変えない
    const K = this.k1234;
    if (K && f !== 'march' && f !== 'column' && !(this._routeCols > 0) && this.looseSpacing == null && !this.rankSpacing) { sp *= K.sp; sd *= K.sd; }
    if (this._routeCols > 0 && !this.cav && !this.isGun) cols = Math.min(cols, this._routeCols);
    const R = this.gunRanks();
    if (R > 1) cols = Math.ceil(n / R);
    // 狭い道では横幅を増やさず、戦が指定した段の間だけを空ける。
    sd *= this.rankSpacing || 1;
    out.f = f; out.sp = sp; out.sd = sd; out.cols = cols; out.R = R;
    return out;
  }
  // 鉄砲の段：i 番の兵の列と、その列で何番目か
  gunSlot(i, n, cols, out = {}) {
    const col = i % cols, k = Math.floor(i / cols);
    const cnt = Math.floor((n - 1 - col) / cols) + 1;
    const fr = (this.front && this.front[col]) || 0;
    out.col = col; out.k = k; out.cnt = cnt; out.row = (k - fr + cnt) % cnt;
    return out;
  }
  // 兵ごとに決まった小さなずれ（-1〜1）。同じ兵はいつも同じ所にずれる
  slotJit(i, k) {
    let x = Math.imul((i + 1) * 374761393 + this.id * 668265263 + k * 1013904223, 1274126177);
    x ^= x >>> 13; x = Math.imul(x, 1103515245); x ^= x >>> 16;
    return ((x >>> 0) / 4294967296) * 2 - 1;
  }
  // 騎馬の混じる隊（騎馬が一割〜六割）：騎馬は前の中ほどに 2〜3 段の塊、徒歩はその後ろに横陣。{ r, b, cav } を返す（無ければ null）
  mixedSlot(i, n, f) {
    if (f !== 'line' || this.cav || this.isGun || !(this.cavShare > 0.1) || this._marchOrd) return null;   // 進む隊列（army_groups の marchSort）の間は、騎馬を後ろの段に置いたまま
    const ty = this._slotTypes;
    if (!ty || ty.length < n) return null;
    if (!this._mix || this._mix.n !== n) {
      const cav = [], foot = [];
      for (let k = 0; k < n; k++) (ty[k] === 'cavalry' || ty[k] === 'horse' ? cav : foot).push(k);
      const at = new Map();
      const takeda = ['takeda', 'akazonae', 'furin'].includes(this.faction);
      const oc = this.openOrder?.cav || 0, cs = Math.max(oc, takeda ? 1.5 : this.spacing * 1.3), cd = Math.max(oc * 1.15, takeda ? 2.8 : this.spacing * 2.1);   // 12/08 openOrder：騎馬は cav まで開く
      const cr = takeda ? (cav.length >= 6 ? 2 : 1) : cav.length >= 9 ? 3 : cav.length >= 4 ? 2 : 1, cc = Math.ceil(cav.length / cr);
      cav.forEach((k, j) => {
        const row = Math.floor(j / cc), col = j % cc, inRow = Math.min(cc, cav.length - row * cc);
        at.set(k, { r: (col - (inRow - 1) / 2) * cs + (row % 2) * cs * 0.5, b: row * cd, cav: true });
      });
      const of = this.openOrder?.foot || 0, fs = Math.max(of, this.spacing * 0.74), fd = Math.max(of * 1.15, this.spacing * 1.07), b0 = cav.length ? cr * cd + 0.6 : 0;
      const fc = this.blocky && !this.isPlayerSquad ? Math.max(2, Math.ceil(Math.sqrt(foot.length * 2))) : this.width || Math.max(2, Math.ceil(Math.sqrt(foot.length * 4.8)));
      foot.forEach((k, j) => {
        const row = Math.floor(j / fc), col = j % fc, inRow = Math.min(fc, foot.length - row * fc);
        at.set(k, { r: (col - (inRow - 1) / 2) * fs, b: b0 + row * fd, cav: false });
      });
      this._mix = { n, at };
    }
    return this._mix.at.get(i) || null;
  }
  slotPos(i, n, out) {
    // 円陣（大将を囲む旗本。ai.js の guard）：大将の分を除いた者で、要を中心に輪を作る。多ければ内と外の二重
    if (this.formation === 'ring') {
      const L = this.leader && this.leader.alive ? this.leader.slot : -1;
      if (i === L) { out = out || {}; out.x = this.anchor.x; out.z = this.anchor.z; return out; }
      const k = L >= 0 && i > L ? i - 1 : i, m = Math.max(1, L >= 0 ? n - 1 : n);
      const outer = m > 14 ? Math.ceil(m * 0.62) : m, inner = k >= outer;
      const cnt = inner ? m - outer : outer, j = inner ? k - outer : k;
      const rad = Math.max(2.4, cnt * this.spacing * 0.95 / (2 * Math.PI)) * (inner ? 0.62 : 1);
      const a = (j + (inner ? 0.5 : 0)) / Math.max(1, cnt) * Math.PI * 2 + this.slotJit(i, 3) * 0.05;
      // 幕の口を抜ける円陣にも、通れる持ち場への補正を使う。
      const fit = !this._fittingSlots && this._slotFit?.[i];
      const po = this._pinOff?.[i], pin = po && Math.abs(po.ax - this.anchor.x) < 1 && Math.abs(po.az - this.anchor.z) < 1 && Math.abs(po.h - (this._face ?? this.facing)) < 0.2 ? po : null;   // 12/14 着けない持ち場をずらす
      out = out || {};
      out.x = this.anchor.x + Math.sin(a) * rad + (fit ? fit.x : 0) + (pin ? pin.x : 0);
      out.z = this.anchor.z + Math.cos(a) * rad + (fit ? fit.z : 0) + (pin ? pin.z : 0);
      return out;
    }
    const { f, sp, sd, cols, R } = this.layout(n, this._slotLayout);
    let row, col, inRow, lat = 0, r, b, jl, jd;
    const mx = R > 1 ? null : this.mixedSlot(i, n, f);
    if (mx) {
      r = mx.r; b = mx.b; row = Math.round(b / 1.6); col = Math.round(r / 1.1);
      jl = mx.cav ? 0.25 : 0.12; jd = mx.cav ? 0.4 : 0.22;
    } else {
      if (R > 1) {
        // 撃った者は後ろの段へ下がり、込めた者が前に出る。段ごとに半間ずらし、すれ違えるように
        const s = this.gunSlot(i, n, cols, this._slotGun);
        row = s.row; col = s.col; inRow = cols;
        lat = (row % 2) * sp * 0.5;
      } else {
        row = Math.floor(i / cols); col = i % cols;
        inRow = Math.min(cols, n - row * cols);
        // 騎馬の段は半騎ずつずらし、隙間の無い塊にする
        if (this.cav && f !== 'column' && f !== 'march') lat = (row % 2) * sp * 0.5;
      }
      r = (col - (inRow - 1) / 2) * sp + lat;
      b = row * sd * (f === 'column' || f === 'march' ? 1.3 : R > 1 ? 0.8 : 1);
      // 鶴翼：両の端ほど前へ（翼を広げた浅い弧）。魚鱗：前の段ほど狭く、鱗のように段ごとに半人ずらす
      if (f === 'kakuyoku' && inRow > 2) { const e = (col - (inRow - 1) / 2) / ((inRow - 1) / 2); b -= e * e * inRow * sp * (this.wingK ?? 0.09); }   // wingK：翼の前への曲がり（online/jinkei6.js が鶴翼の攻めで深くする）
      if (f === 'gyorin') { r += (row % 2) * sp * 0.5; r *= Math.min(1, 0.6 + row * 0.2); }
      jl = this.cav ? 0.25 : R > 1 ? 0.06 : f === 'yari' ? 0.025 : 0.12; jd = this.cav ? 0.4 : R > 1 ? 0.1 : f === 'yari' ? 0.025 : f === 'column' || f === 'march' ? 0.15 : 0.22;
    }
    // 12/08 openOrder：揃えすぎない。騎馬は横に間の四割・縦に五割、徒歩は横二割五分・縦三割ばらす（兵ごとに決まったずれ・持ち場は動き続けない）
    if (this.openOrder && f !== 'march' && f !== 'column' && R <= 1) {
      const cv = this.cav || (mx && mx.cav);
      if (cv) { const c = this.openOrder.cav || 5; jl = c * 0.4; jd = c * 0.5; }
      else if (!this.isGun) { jl = Math.max(jl, sp * 0.25); jd = Math.max(jd, sd * 0.3); }
    }
    // 人が並んだ列にする：兵ごとの小さなずれと、段ごとのゆるい波（格子に見せない）
    r += this.slotJit(i, 1) * jl;
    b += this.slotJit(i, 2) * jd + (f === 'line' || f === 'yari' ? Math.sin(col * 0.55 + row * 2.1 + this.id) * (R > 1 ? 0.06 : f === 'yari' ? 0.025 : 0.16) : 0);
    // 歩調の遅れは段ごと。停止の合図が届く順に詰め、前の列から止まる。
    if (!this.cav && !mx && R <= 1 && f !== 'loose' && !this.routed) {
      const delay = Math.min(0.65, row * 0.18);
      const elapsed = Math.max(0, (this._t || 0) - (this._stopT ?? -10));
      b += this._advanceSpeed > 0.05 ? Math.min(4, this._advanceSpeed) * delay : (this._stopSpeed || 0) * Math.max(0, delay - elapsed);
    }
    // 平場の歩みは整う。勢い・急な加減速・足もとの悪さで列が乱れ、徐々に戻る。
    const wb = this._wob || 0, rough = this._terrainLoose || 0;
    if ((wb > 0.01 || rough > 0.01) && R <= 1) {
      const T = this._t || 0;
      r += Math.sin(T * 0.55 + i * 1.7) * 0.2 * wb + this.slotJit(i, 4) * rough * 0.9;
      b += Math.sin(T * 0.4 + i * 2.3) * (this.cav ? 0.7 : 0.4) * wb + this.slotJit(i, 5) * rough * 1.3;
    }
    // 行軍と追従の列だけ中央を空け、接触中は従来の密度へ戻す。
    if (this.roadCenterGap > 0 && f === 'column' && !this.routed &&
        !(this._meleeUntil > (this._t ?? 0))) {
      r = (col % 2 ? 1 : -1) * Math.max(this.roadCenterGap, Math.abs(r));
    }
    // 並びは、ゆっくり向きを変える隊の向き（_face）に合わせる
    // 山道の縦隊は、後列を道の曲がりに沿って置く。一直線に伸ばすと切岸へ出てしまう。
    if (this.roadColumn && this.order === 'path' && this.pathIdx > 0 && f === 'column' && this.path?.length > 1) {
      const path = this.path;
      let j = Math.max(1, Math.min(this.pathIdx, path.length - 1));
      let a = path[j - 1], v = path[j], dx = v[0] - a[0], dz = v[1] - a[1];
      let len = Math.hypot(dx, dz) || 1;
      let back = Math.max(0, Math.min(len, ((this.anchor.x - a[0]) * dx + (this.anchor.z - a[1]) * dz) / len)) - b;
      while (back < 0 && j > 1) {
        j--; v = path[j]; a = path[j - 1]; dx = v[0] - a[0]; dz = v[1] - a[1];
        len = Math.hypot(dx, dz) || 1; back += len;
      }
      const slots = out ? null : this._roadSlots || (this._roadSlots = []);
      const point = out || slots[i] || (slots[i] = { x: 0, z: 0 });
      point.x = a[0] + dx / len * back - dz / len * r;
      point.z = a[1] + dz / len * back + dx / len * r;
      return point;
    }
    const h = this._face ?? this.facing;
    const fx = Math.sin(h), fz = Math.cos(h);
    const rx = -Math.cos(h), rz = Math.sin(h);
    const fit = !this._fittingSlots && this._slotFit?.[i];
    const wo = this._whOff;   // 端を軸にした旋回のずれ（shapeGroup）
    // 12/14 隊列：柵・崖・人垣で着けない持ち場は、着けた所へずらす（army_groups.js pinUnreach。要と向きが同じ間だけ）
    const po = this._pinOff?.[i], pin = po && Math.abs(po.ax - this.anchor.x) < 1 && Math.abs(po.az - this.anchor.z) < 1 && Math.abs(po.h - h) < 0.2 ? po : null;
    out = out || {};
    out.x = this.anchor.x + rx * r - fx * b + (wo ? wo.x : 0) + (fit ? fit.x : 0) + (pin ? pin.x : 0);
    out.z = this.anchor.z + rz * r - fz * b + (wo ? wo.z : 0) + (fit ? fit.z : 0) + (pin ? pin.z : 0);
    return out;
  }
  // 横の広がりの半分（向きを変える速さに使う）
  halfWidth() {
    // 今の人数で見る（半分討たれた隊は、並びは元のままでも早く回れる）
    const n = Math.max(1, this.count), { sp, cols } = this.layout(this.initial || 1, this._slotLayout);
    return Math.min(cols, n) * sp / 2;
  }
}

// K582 CPU①：?k582shape=0 で前（兵の字を先に置かない）
// 12/11 クラウド F10（重さ d14 の戻り 39→64ms の元）：字を 458 個先に置いても、残りのまれな字（d14 の 60秒で 260 種）が兵ごとに違う順で足され、
//   兵の形が 278 人で 244 通りに割れていた（V8 %HaveSameMap）。字を読む所がどこも「形が多すぎる」遅い道へ落ち、兵一人あたりの更新が全部ほぼ倍
//   （d14 60秒の更新の中央 46.2・40.4ms → 置かないと 24.4・30.4ms。12/05 は全員が辞書の形一つで 25ms）。
//   既定を「置かない」（12/05 までと同じ辞書の形）へ戻す。見た目・兵の数・動きは変えない。?k582shape=1 で 12/06〜12/11 の先に置く形。記録 docs/status/f10_d14_katachi_1211.md
// 12/11 F18（同じ根を同じ日に別の道で）：表に無かった字 442 個も先に置けば形は 3〜28 通りにまとまる（unit_shape.js UnitShape2・docs/status/f18_shape.md）。
//   同じ道具で F10 の「置かない」と並べると、V8（Chrome）では天目山の更新が 27.9→20.8ms（兵の所 11.7→7.6）・高遠は同じ（74.1・75.2）＝悪くなる戦は無い。
//   iPhone（JSC）はこの箱で測れないので F10 の既定（置かない）のまま。V8 だけ既定で全部先に置く。
//   ?f18shape=1 でどの端末でも全部先に置く（実機の比べ用）・?f18shape=0 でどこでも置かない・?k582shape=1 で 12/06〜12/11 の形（458 個だけ）
// 12/25 kaito2 毎時（旗の陰の片付け K1239）：?k582shape=1（12/06〜12/11 の 458 個だけ先に置く形へ戻す比べ用）は消した。訳＝その形は兵の型が 244 通りに割れて遅い（d14 60秒 46〜55ms・今の既定 28〜32ms）と 12/11 に分かって外した古い形で、既定で入れる直しではない。今の既定は全部先に置く形（UnitShapeJ）
const F18Q = typeof location !== 'undefined' ? (/[?&]f18shape=([01])(&|$)/.exec(location.search) || [])[1] : undefined;
// 12/16 MacBook Kaito（桶狭間の実機 2GB 落ち）：JSC（iPhone）でも全部先に置く。置かないと兵が鍵を足すたびに兵ごとに別の形（Structure）の鎖ができ、
//   桶狭間で 300 秒に +12 万の形と控えが WebKit malloc に残った（Mac の WebKit で 480〜510 秒 1.95〜2.1GB）。先に置くと形は +9500・同じ流しで 600 秒まで 1.41〜1.61GB で横ばい。
//   ?f18shape=0 でどこでも置かない（前の iPhone）・?k1216shape=0 で前の決まり（V8 だけ置く）
const K1216SHAPE = !(typeof location !== 'undefined' && /[?&]k1216shape=0(&|$)/.test(location.search));
const F18SHAPE = F18Q === '1' || (F18Q !== '0' && (K1216SHAPE || typeof Intl !== 'undefined' && 'v8BreakIterator' in Intl));
// 12/12 F51：?f51shape=1 で UnitShape2 の後に作った後で足される字も先に置く（unit_shape.js UnitShape3）。V8 で全部先に置く時（F18SHAPE）だけ
const F51SHAPE = F18SHAPE && typeof location !== 'undefined' && /[?&]f51shape=1(&|$)/.test(location.search);
// 12/12 F51（K564 箕作の掃除の元・--trace-deopt-verbose）：steer・collide・_unitStep・walkable の wrong map 158 回で、兵の隠れた型（map）が 105 通りに割れていた。
//   字の名と順は同じでも、作る時に整数（Smi）で入れた数の場が戦の中で初めて小数になる度に V8 が型を古い物にして作り直し（deprecated map）、兵ごとに別の時に移るので型が散る。
//   ?f51map=1：作り終えた時に、整数の数の場と小さな {x,z}（vel・mv・moralePoint・moraleDir）を一度だけ小数にしてすぐ同じ値へ戻す＝初めから小数も入る形にそろえる（値は同じ）
const F51MAP = F18SHAPE && typeof location !== 'undefined' && /[?&]f51map=1(&|$)/.test(location.search);
function f51Map(u) {
  for (const k in u) { if (!Object.prototype.hasOwnProperty.call(u, k)) continue; const v = u[k]; if (typeof v === 'number' && Number.isInteger(v)) { u[k] = v + 0.5; u[k] = v; } }
  for (const o of [u.vel, u.mv, u.moralePoint, u.moraleDir]) if (o && typeof o.x === 'number') { const x = o.x, z = o.z; o.x = x + 0.5; o.z = z + 0.5; o.x = x; o.z = z; }
}
// 12/16 クラウドか：作った後で兵ごとに違う順で足す字も先に置く（unit_shape.js UnitShape4・桶狭間 600秒で字の並び 250 通り）。?k1216us=0 で前
const K1216US = F18SHAPE && !(typeof location !== 'undefined' && /[?&]k1216us=0(&|$)/.test(location.search));
// 12/19 クラウド F73：?f73shape=1 で UnitShape4 の後に、作った後で足す字も先に置く（unit_shape.js UnitShape5・設楽原で兵の型 138 通り）
// 12/25 クラウド F63 ?f63stepj=1（既定は切）：?f73step は ?f73shape も入れるので、下の K1224US（UnitShapeJ＝JSC の辞書の形を避ける今の既定）を切って UnitShape5（約 1000 字）へ戻していた。
//   d11 で ?f73step が重くなる元（f63_zenbu.md 十二回目）。この旗では ?f73step の兵の形を、K1224US が入る時は UnitShapeJ のままにする（隊の形 GroupShape73 と u._x はそのまま）
const F63STEPJ = typeof location !== 'undefined' && /[?&]f63stepj=1(&|$)/.test(location.search);
const F73SHAPE = K1216US && typeof location !== 'undefined' && (/[?&]f73shape=1(&|$)/.test(location.search) || (/[?&]f73step=1(&|$)/.test(location.search) && !(F63STEPJ && F18SHAPE && !F51SHAPE && !/[?&](k1216lit=1|k1224us=0)(&|$)/.test(location.search))));
// 12/24 Kaito perf22（重さ・全戦共通）：iPhone の JS の機械（JavaScriptCore＝JSC）は一つの入れ物の字が 512 個を超えると「辞書の形」（一人ずつ別の形）へ落とす。
//   上の先置き（UnitShape4＝990 字）で兵は全員それになり、兵の字を読む所がどこも遅い読みになっていた（シミュレータの Safari：兵の字の読み 一回 約 8ns・字の少ない同じ形なら 約 1ns。
//   兵の字の読み書きは一人一コマ 約 1,160 回）。読み書きの多い約 400 字だけを直に置き、残りは兵ごとの置き場へ移して型の元の get／set から読む形（unit_shape_j.js UnitShapeJ）にする。
//   u.字 の読み・書き・値は前と同じ（本編 65 戦で前後の兵の全部の字を照らした。docs/status/perf_1211.md の 12/24 夜の節）。Chrome（V8）も同じ形にする＝関所と実機が同じ道を通る。
//   今の既定の先置き（UnitShape4）の時だけ。?k1224us=0 で前
const K1224US = F18SHAPE && !F51SHAPE && K1216US && !F73SHAPE && !(typeof location !== 'undefined' && /[?&](k1216lit=1|k1224us=0)(&|$)/.test(location.search));
if (typeof window !== 'undefined') window.__k1224us = { on: K1224US, stat: UNIT_J_STAT };
export class Unit extends (K1224US ? UnitShapeJ : F18SHAPE ? (F51SHAPE ? UnitShape3 : K1216US ? (F73SHAPE ? UnitShape5 : UnitShape4) : UnitShape2) : UnitPlain) {
  constructor(o) {
    // 12/16 20 UTC クラウドせ（重さ・GC の元・V8＝PC の Chrome だけ）：先置きの字 約 900 個を class の欄で一つずつ足すと、V8 は
    //   形の中に置ける 二百余を越えた字の置き場を三つ足すたびに写し直し、入れ物一人で約 325KB を捨てていた（_se_spare.mjs）。
    //   同じ字・同じ順・値 undefined の物の字（{…}）を一度に作って型の元（Unit.prototype）を付ける＝置き場は一度で取る。
    //   兵の形（V8 の map）は全員で一つのまま・中身・順・乱数は前と同じ。JSC（iPhone）は前のまま。?k1216lit=0 で前
    if (K1216LIT) { const u = unitLit(); if (o !== UNIT_BLANK) { u._init(o); if (F51MAP) f51Map(u); } return u; }
    super();
    if (o !== UNIT_BLANK) { this._init(o); if (F51MAP) f51Map(this); }
  }
  // F21（12/12）：字の先置き（super()）と中身の入れ（ここ）を分けた。中身・順は前と同じ。先置きだけ済ませた入れ物を unitSpare が溜め、makeUnit が使う
  _init(o) {
    const t = TYPES[o.type];
    // 11/18 夜50-47 K210：ここは Object.assign のまま（兵は作った時から辞書の形になる）。名前付きの代入にして速い形（隠しクラス）にすると、
    //   兵ごとに後から足す鍵（平均約160）の順が違って形が分かれ、設楽原の1コマが 29→55ms（iPhone の道 16→32ms）と倍に重くなった
    // 12/24 Kaito perf22（K1224US）：新しい形の時は、同じ代入を assignJ で（新しい字を「名前つきの代入」で足し、JSC で兵を辞書の形へ落とさない。値と順は Object.assign と同じ）
    (K1224US ? assignJ : Object.assign)(this, {
      team: 0, type: 'ashigaru', name: '', hp: t.hp, maxHp: t.hp, dmg: t.dmg, reach: t.reach, cd: 0, cdBase: t.cd,
      windup: t.windup, speed: t.speed, run: t.run, range: t.range || 0, heading: 0, alive: true, fleeing: false,
      target: null, moveTo: null, atk: null, aiT: Math.random() * 0.3, slot: 0, isPlayer: false, isSub: false,
      confused: 0, invuln: false, deadT: 0, anim: Math.random() * 10, moving: 0, lastHitT: 99, hitFlash: 0,
      tag: '', noHead: false, moraleState: '普通', fright: 0, backUntil: 0, lookUntil: 0,
    }, o);
    this.id = nextId++;
    this.pos = new THREE.Vector3(o.x || 0, 0, o.z || 0);
    this.vel = { x: 0, z: 0 };
    this.mv = { x: 0, z: 0 };     // 自分の足での速さ（加減速する）
    this.moralePoint = { x: 0, z: 0 };
    this.moraleDir = { x: 0, z: -1 };
    this.push = { x: 0, z: 0 };   // 押し合いの力（ならして使う）
  }
}
// F21（12/12・重さ k06 の湧き）：兵の入れ物づくり（字 900 個の先置き）は一人 0.5ms かかり、addUnit の三分の一を占めていた
//   （k06 0→150 秒：addUnit 618 回 計 872ms のうち new Unit 309ms。二十人の湧きの一コマで 10ms）。
//   字を置くだけで乱数・番号は使わないので、先置きだけ済ませた入れ物を静かなコマに一つずつ溜め（Army.update の頭）、湧く時はそれに中身を入れる。
//   出来上がる兵は前と同じ（字の順・型・番号・乱数）。字を先に置く型（V8）の時だけ。?f21pool=0 で前（その場で作る）
const UNIT_BLANK = {};
// 12/16 クラウドせ：上の Unit の constructor の物の字の作り（V8 だけ・?k1216lit=0 で前）。初めの一人を class で作り、その字の並びから作り手を一度だけ組む
// 12/16 21 UTC クラウドか：既定は止める（?k1216lit=1 で入る）。Chrome（PC）の V8 では字 990 の物の字は型の付け替えの有無にかかわらず辞書の形（%HasFastProperties 偽）に落ち
//   （node では速い形のままなので node の照らしでは見えなかった・道具 prototype/tools/_ka_litfast.mjs）、兵の全員が遅い読みになって
//   岩石城 t07_ganjaku 描かず iPhone 見なし SEED=1 150秒で一コマの中央 15.0→29.3ms・50ms 超 7→62 と倍に重くなっていた（桶狭間でも兵 400 人が辞書）
const K1216LIT = F18SHAPE && typeof Intl !== 'undefined' && 'v8BreakIterator' in Intl && typeof location !== 'undefined' && /[?&]k1216lit=1(&|$)/.test(location.search);
let unitLitFn = null;
function unitLit() {
  if (!unitLitFn) {
    let keys = null;
    try { const P = Object.getPrototypeOf(Unit.prototype); keys = Object.keys(Reflect.construct(P.constructor, [], P.constructor)); } catch (e) { keys = null; }
    const ok = keys && keys.length < 1000 && keys.every((k) => /^[A-Za-z_$][\w$]*$/.test(k));
    unitLitFn = ok ? new Function('P', `return function () { const o = {${keys.map((k) => k + ': undefined').join(',')}}; Object.setPrototypeOf(o, P); return o; };`)(Unit.prototype)
      : () => Object.setPrototypeOf({}, Unit.prototype);
  }
  return unitLitFn();
}
const F21POOL = F18SHAPE && !(typeof location !== 'undefined' && /[?&]f21pool=0(&|$)/.test(location.search));
const SPARE = [];
export function unitSpare(n = 1, cap = 48) { if (F21POOL) for (; n > 0 && SPARE.length < cap; n--) SPARE.push(new Unit(UNIT_BLANK)); }
export function makeUnit(o) { const u = SPARE.pop(); if (!u) { SPARE_STAT.miss++; return new Unit(o); } SPARE_STAT.hit++; u._init(o); if (F51MAP) f51Map(u); return u; }
// 12/12 F24（重さ d15・k06 の湧き・?f24spare・既定は入、=0 で前）：上の溜めは一コマに一つ・48 までで、まとまった湧き（天目山 272秒・関ヶ原の新手）では溜めが尽き、
//   残りの兵をその場で作っていた（一人 0.5ms・湧きの一コマで UnitShape2 が 18〜24ms）。溜めの上限を 160 に上げ、足りない間は一コマ 1.5ms まで続けて溜める。
//   入れ物は字を置くだけ（乱数・番号を使わない）ので、湧く兵・順・乱数は前と同じ（_f21_det で確かめる）。SPARE_STAT は数えるだけ
export const SPARE_STAT = { hit: 0, miss: 0, made: 0 };
const F24SPARE = !(typeof location !== 'undefined' && /[?&]f24spare=0(&|$)/.test(location.search));   // 12/12 司令塔の許しで既定入り・?f24spare=0 で前の通り
export function unitSpareTick() {
  if (!F21POOL) return;
  if (!F24SPARE) { unitSpare(1); return; }
  // 12/13 F24（F10 の頼み・?f24spare2=1・既定は切）：湧きが止んで溜めが九百コマ（約三十秒）使われない間は、溜めを 48（F21 の上限）まで手放し、
  //   それより上へは溜めない（設楽原の後半で使われない入れ物が GC の後も 3.5MB 残っていた）。また湧けば（使えば）160 まで溜め直す。
  //   入れ物は字を置くだけなので、湧く兵・順・乱数は前と同じ
  let cap = 160;
  if (F24SPARE2) {
    const used = SPARE_STAT.hit + SPARE_STAT.miss;
    if (used !== SPARE_IDLE.used) { SPARE_IDLE.used = used; SPARE_IDLE.n = 0; } else SPARE_IDLE.n++;
    if (SPARE_IDLE.n >= 900) { cap = 48; if (SPARE.length > cap) { SPARE.length = cap; SPARE_STAT.shed = (SPARE_STAT.shed || 0) + 1; } }
  }
  const t0 = performance.now();
  // 12/19 K365 F55（重さ k06 関ヶ原の長いコマ・?f55spare=1 で入、既定 切）：前のコマとの間がならしの 1.5 倍を超えた（重いコマの直後＝湧きの最中）時は、
  //   溜めが 48 以上ある間は溜め足しを休む（長いコマにさらに 1.5ms を足していた）。足りない分は軽いコマで溜める。湧く兵は入れ物が溜めでもその場作りでも同じ
  if (F55SPARE) {
    const gap = t0 - SPARE_IDLE.at; SPARE_IDLE.at = t0;
    if (gap > 0 && gap < 1000) { const ema = SPARE_IDLE.ema || gap; SPARE_IDLE.ema = ema + (gap - ema) * 0.05; if (gap > ema * 1.5 && SPARE.length >= 48) { SPARE_STAT.rest = (SPARE_STAT.rest || 0) + 1; return; } }
  }
  while (SPARE.length < cap) { SPARE.push(new Unit(UNIT_BLANK)); SPARE_STAT.made++; if (performance.now() - t0 > 1.5) break; }
}
let F55SPARE = typeof location !== 'undefined' && /[?&]f55spare=1(&|$)/.test(location.search);
export function __f55spareSet(v) { const was = F55SPARE; F55SPARE = !!v; return was; }   // 確かめ用
const F24SPARE2 = typeof location !== 'undefined' && /[?&]f24spare2=1(&|$)/.test(location.search);
const SPARE_IDLE = { used: -1, n: 0, at: -1e9, ema: 0 };
if (typeof window !== 'undefined') window.__spareStat = SPARE_STAT;
