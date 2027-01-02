import { HAS_FORDS } from './near_filters.js';
import { WorldWeather } from './world_weather.js';
import { WorldGround } from './world_ground.js';
import { WorldScenery } from './world_scenery.js';
import { WorldSmoke } from './world_smoke.js';
import { WorldSky } from './world_sky.js';
import { WorldHaze } from './world_haze.js';
import { WorldWater } from './world_water.js';
import { WorldGrass } from './world_grass.js';
import { WorldArmyScene } from './world_army_scene.js';
import { WorldArmy } from './world_army.js';
import { WorldFire } from './world_fire.js';
import { WorldTerrain } from './world_terrain.js';
import { WorldVegetation } from './world_vegetation.js';
import { WorldBirds } from './world_birds.js';
import { WorldRain } from './world_rain.js';
import { kisetsuBuild } from './k1895_kisetsu.js';
import { WorldVisibility } from './world_visibility.js';
import { WorldLod } from './world_lod.js';
import { WorldUpdate } from './world_update.js';
import { NEAR_REQ, ARMY_NEAR, ARMY_REAL_R, ARMY_REAL_P, ARMY_SPLIT_R, ARMY_P, FAKE_NEAR, DIST_FAKE_NEAR } from './world_army_shader.js';
import { ArmyBatch } from './army_batch.js';
import * as THREE from 'three';
import { guardDrawCamera } from './render_camera.js';
import { S as SETTINGS } from './settings.js';
import { isNoRender, HALF, SEG as SEG0, distToPolyline, fordLift, FIRE_FILL, roadTag, tuftClumpAt } from './world_common.js';
import { _shC, shadowRange } from './world_shadow.js';
import { StaticLight } from './static_light.js';
import { dropFgIdle } from './props_batch.js';
import { fieldState } from './world_fields.js';
import { WIND_STATE, WIND_DIR, WIND, GUST, WEAR, WEAR_HALF, WET, MOOD_BY_SEED } from './world_weather.js';
import { castlePlan, castleInside, castleHeight } from './world_castle.js';
import { BattleTime } from './battle_time.js';
import { POST } from './post.js';
import { groundAt } from './floors.js';
let F73WK = typeof location !== 'undefined' && /[?&]f73wk=1(&|$)/.test(location.search);   // 12/19 クラウド F73（重さ d15・足場の判定の順・既定は切）
const F73CHK = typeof location !== 'undefined' && /[?&]f73wkchk=1(&|$)/.test(location.search);   // 照らし：元の式でも求めて違いを数える（window.__f73wk）
const F73S = globalThis.__f73wk = { n: 0, diff: 0 };
export function __f73wkSet(v) { const was = F73WK; F73WK = !!v; return was; }   // 確かめ用（同じ頁で切と入を交互に測る）
import { WorldShape } from './obj_shape.js';
import { heichouAttachWorld } from './heichou_army.js';   // 12/27 兵の帳の二段目（?heichou=1 の時だけ・後詰めの絵の兵を帳へ）
// 11/21 K564：Math.hypot は平方根の十倍遅い（箕作で一更新に三万五千回）。よく通る所は二つの数の平方根で同じ距離を出す
const hyp2 = (a, b) => Math.sqrt(a * a + b * b);


// 浅瀬で詰まった時の判定（def.blockedEscape の取り出し口）。定義 → その定義で今遊んでいる世界（片付けで外す）
const WATER_OF = new WeakMap();
function waterBlockedEscape() { return !!WATER_OF.get(this)?.waterEscapeNear; }
const HC_OFF = typeof location !== 'undefined' && /[?&]hcache=0\b/.test(location.search);
// 12/12 クラウド F51（K564 箕作・森部の掃除の元・司令塔の振り）：山城では兵ごとに地面の高さ（_heightRaw）を一歩に数千回読み、入れ込まれない関数が返す小数を
//   V8 が毎回箱（HeapNumber 16B）にしていた（箕作 60〜90 秒 一歩 2.4MB のうち _heightRaw 303KB・walkable 103KB・for…of の next 48KB）。
//   ?f51hcache=1：①_heightRaw の答えを返さず入れ物（Float64Array）へ書いて heightAt が読む ②walkable の noClimb を添字の輪で回す（for…of の答えの物を作らない）
//   ③walkable の答え（真偽）を、川の深さを見ない戦だけ同じ一歩・同じ点（x・z そのもの）で控える（heightAt の控えと同じ _hEpoch で捨てる）。答えは前と同じ。既定は切
const F51HC = typeof location !== 'undefined' && /[?&]f51hcache=1(&|$)/.test(location.search);   // 改修12 の前後比べ（?hcache=0 で前）

export class World extends WorldShape {
  constructor(scene, def) {
    super();   // 12/16 クラウドわ：持ち物の欄を先に揃える（obj_shape.js WorldShape・?k1216ws=0 で前）
    const wp0 = performance.now();
    for (const k of Object.keys(NEAR_REQ)) delete NEAR_REQ[k];   // 前の戦の頼みを持ち越さない
    ARMY_NEAR.value = 0;
    ARMY_REAL_R.value = 0;
    ARMY_REAL_P.value.set(1e5, 1e5);
    // 11/5 BQ（九の5）：近くの絵（軽い兵）は全戦で禁止。本人とカメラの 150m 内には一切描かない（戦の fakeNear で縮めない）
    // 11/12 司令塔：天王寺・岡山だけは、軽い大軍を本物の兵のすぐ後ろ（25m）から描く（def.fakeNear）。ほかの戦は 150m のまま
    // 11/13 司令塔 K073：重い戦（def.world.drawLow）だけ携帯の描く解像度を .7/.6 にする（戦の始めに決める。戦の途中は変えない）
    { const low = !!def?.drawLow; if (typeof window !== 'undefined' && !!window.__drawLow !== low) { window.__drawLow = low; try { window.dispatchEvent(new Event('resize')); } catch (e) { /* 次の大きさ変更で直る */ } } }
    // 11/13 K285（kaito「遠くの兵に近づくと消えて空っぽ・近づいたら実際に存在する兵」）：軽い大軍は本人から 40m の先から描く（前は 150m の先だけ＝近づく前に消えた）。40m の内は本物の兵（待つ備・陣の兵）
    // 11/16 K153（kaito 約15回「近くに絵・板・棒人間・影の軍勢を出さない」）：既定を 40→60m。本物の兵へ替わる輪（ARMY_REAL_NEAR 60m）の内に軽い兵を重ねない。
    //   縁は兵ごとに 30m の幅でずらして現れる（一斉に消えない）。?fakenear=40 で前と比べる
    const fq = typeof location !== 'undefined' && +(/[?&]fakenear=(\d+)/.exec(location.search) || [])[1];
    FAKE_NEAR.value = def?.fakeNear >= 25 ? def.fakeNear : fq || 60;
    // 12/07 K820（全戦）：描き物は本人の 40m の内に出さない（天王寺・岡山の def.fakeNear 25 も 40 へ）。?k820=0 で前
    if (FAKE_NEAR.value < 40 && !(typeof location !== 'undefined' && /[?&]k820=0(&|$)/.test(location.search))) FAKE_NEAR.value = 40;
    DIST_FAKE_NEAR.value = FAKE_NEAR.value;
    this.scene = scene;
    scene.userData.fireWorld = this;   // 12/05 F41：支度の組み（renderer.compile）でも火の照りを先に足すための印（main.js）
    scene.userData.limitedUnitShadows = true;
    this.def = def;
    this.nearView = true;
    // 実描画の値を同じ入れ物へ記録する。前後比較は同じ戦・視点で読む。
    this.nearViewInfo = { calls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0, far: 150 };
    this.armyBatch = new ArmyBatch(scene, {
      uArmyNear: ARMY_NEAR, uArmyRealR: ARMY_REAL_R, uArmySplitR: ARMY_SPLIT_R,
      uMoveLim: { value: 176 },
    });
    this.shadowWalk = { targets: [], roots: [], frozen: [], cache: new WeakMap(), matrix: new THREE.Matrix4(), world: new THREE.Matrix4() };
    // 全部の戦で、描く直前に今の視点で遠景と軽い兵の形を選び直す（描かない早送りの後の最初の一枚も、遊びの時と同じ軽さで描く）
    {
      const before = scene.onBeforeRender;
      scene.onBeforeRender = (r, sc, cam, target) => {
        // 題と戦の支度は交互に描く。共有の参照は、今描く世界の画像へ戻す。
        WEAR.value = this.wearTex; WEAR_HALF.value = this.half;
        WET.value = this.wetness || 0;
        FIRE_FILL.map.value = this.fireFill.tex;
        this.armyBatch.restore();
        let viewFar = (this.def.landmarkViewFar ?? this.autoViewFar ?? 150) +   // autoViewFar＝12/27 束12（far_sight.js autoFarSight・?mk1227l=1 の時だけ立つ）
           90 * (this.fpView || 0);   // 一人称の間だけ遠くまで描く（11/9）
        // 11/14 クラウドせ（K287①）：真上の布陣の視点（地面から30m超）だけ遠くまで描く。150mで切ると地面の区画が欠け、外が白い空白になった。戦の定義 overheadViewFar で選んだ戦だけ
        // 11/15 iMac三十 K324（束F）：志賀・姉川・天王寺が戦ごとに足していた「引きの視点だけ遠くまで描く」を全戦の既定に（描く遠さ 600m・霧の端 700m）。
        //   戦の定義の overheadViewFar・overheadFogFar はそのまま上書き。false で入れない。視点が地面から30m より上の時だけ（遊びの肩越しの視点は変わらない）
        const ohFar = this.def.overheadViewFar === false ? 0 : this.def.overheadViewFar ?? 600, ohFog = this.def.overheadFogFar === false ? 0 : this.def.overheadFogFar ?? 700;
        const ohView = !!(ohFar && cam?.isPerspectiveCamera && cam.position.y - this.heightAt(cam.position.x, cam.position.z) > 30);
        if (ohView) viewFar = Math.max(viewFar, ohFar);
        // 12/28 F85 ?f85mieru=1（既定切・K1713）：囲む戦は的の城までの見通し（hon_tenshu.js castleView）まで描く。霧の届きは world_update.js が同じ数へ
        { const f85 = !this.def.town && !this.def.dojo && globalThis.__game?.battle?._f85far; if (f85) viewFar = Math.max(viewFar, f85 + 20); }
        // 11/14 iMac二十四 K106：overheadFogFar の戦は、引きの間だけ霧の端も離し、遠い戦線の兵と旗を描く（units.js が ohView を見る）。降りたら元の霧へ
        this.ohView = ohView && !!ohFog;
        { const fog = this.scene?.fog;
          if (fog && this.ohView) { if (fog.far !== this._ohFogSet) this._ohFogBase = fog.far; fog.far = this._ohFogSet = Math.max(this._ohFogBase, ohFog); }
          else if (fog && this._ohFogSet != null) { if (fog.far === this._ohFogSet) fog.far = this._ohFogBase; this._ohFogSet = null; } }
        if (cam?.isPerspectiveCamera && cam.far !== viewFar) { cam.far = viewFar; cam.updateProjectionMatrix(); }
        // 写真用の直接描画でも斜面の内側へ入らない。地面の面を選ぶ前に視点を補正する。
        if (this.def.terrainContactView && cam?.isPerspectiveCamera && this.terrain) {
          this.drawContact || (this.drawContact = {});
          guardDrawCamera(this, cam, this.drawContact);
        }
        // 地面の区画選別も、この場の呼び出しに含まれる。
        // 補正前の視点で選ぶと、坂で目線を上げた直後に必要な土面が抜ける。
        before.call(sc, r, sc, cam, target);
        // 索引の転送より先に地面の面を選ぶ。地面自身の描画直前では一コマ遅れる。
        if (cam && this.terrain?.visible) {
          const terrain = this.terrain;
          terrain.updateWorldMatrix(true, false);
          terrain.onBeforeRender(r, sc, cam, terrain.geometry, terrain.material, null);
          terrain.userData.groundPick?.(cam);   // K1370：細かく割り直した地面（箕作・鳥取）の、画面に掛かる升だけを選ぶ（ground_cells.js）
        }
        if (!cam?.isPerspectiveCamera) {
          // 上から見る地図へ替えた時は、直前の画面外判定を持ち越さない。
          if ((this.def.armyViewCull ?? true) && this.armyView?.active) { this.detailCam = cam; this.lodTick(0, true); }
          if (this.materialDrawPreparers) for (const prepare of this.materialDrawPreparers) prepare(r, sc, cam);
          return;
        }
        // 早送り・一時停止の後も、最初の一枚から今の視点で遠景を選ぶ。
        // 草木の詰め直しは視点が変わった時だけ。兵の形の一斉更新は視点の交換・大きな移動の時だけ。
        const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
        // 12/11 改修16（docs/specs/perf_audit_1211.md 20 章）：同じコマに同じカメラ・同じ視点で二度描く時（写真・確かめの描き足し）は、
        //   火・遠近・草・兵の細かさ・束の選び・影の箱（一コマ一回の仕事）を繰り返さない。束の描き（下の armyBatch.draw）は描くたびに要るので毎回。?apx の obrevery で前の通り
        const fno = globalThis.__frameNo | 0, pv = this._prepView || (this._prepView = new Float64Array(7));
        const same = fno && this._prepFrame === fno && this._prepCam === cam && pv[0] === x && pv[1] === y && pv[2] === z && pv[3] === e[8] && pv[4] === e[9] && pv[5] === e[10] && pv[6] === cam.projectionMatrix.elements[0] && !window.__apx?.obrevery;
        this._prepFrame = fno; this._prepCam = cam; pv[0] = x; pv[1] = y; pv[2] = z; pv[3] = e[8]; pv[4] = e[9]; pv[5] = e[10]; pv[6] = cam.projectionMatrix.elements[0];
        if (same) { this.prepSkip = (this.prepSkip | 0) + 1; }
        else {
        if (this.firePool) {
          this.assignFireLights(0, this.fireCamera.set(x, y, z));
          this.updateFireFill(x, z);
        }
        const detailMove = Math.abs(x - this.detailX) + Math.abs(y - this.detailY) + Math.abs(z - this.detailZ);
        const detailFresh = this.detailCam !== cam || this.detailQuality !== SETTINGS.quality ||
          detailMove > 8 || (this.detailWorldTime === this.time && detailMove > 1) || isNoRender() ||
          (this.def.armyViewCull ?? true) && (!this.armyView || this.armyView.direction.dot(_shC.set(-e[8], -e[9], -e[10])) < 0.9994 ||
            Math.abs(x - this.armyView.position.x) + Math.abs(y - this.armyView.position.y) + Math.abs(z - this.armyView.position.z) > 8 || this.armyView.projection !== cam.projectionMatrix.elements[0]);
        this.detailCam = cam; this.detailQuality = SETTINGS.quality;
        this.detailWorldTime = this.time;
        this.detailX = x; this.detailY = y; this.detailZ = z;
        ARMY_P.value.set(x, z);
        this.lodTick(0, detailFresh);
        // 描かない早送りの後も、足もとの草を今の場所へ敷いてから詰める
        if (this.lastFocus) this.updateNearGrass(this.lastFocus, detailFresh);
        this.packNearGrass(cam);
        for (const detail of this.soldierDetails || []) detail(r, sc, cam);
        // 初回と描画なしの早送り直後は、全束を転送前に選ぶ。
        // 通常の移動中は一コマ一束の巡回を保つ。
        const cullFresh = this.cullCam !== cam || isNoRender();
        // 12/12 杭瀬川の持ち主（K582）：カメラが一コマで二十五m 超跳んだ時（勝ちの構図から追うカメラへの戻り・語りの構図の切り替え）は、
        //   木の束だけそのコマでそろえる。巡回を待つ間、近い束の葉は点描で溶け遠の束へまだ写らず、幹だけが立って見えていた（終わりの札の黒い竿）。?apx の nok1212cj で前
        const jx = x - (this._cullJX ?? x), jz = z - (this._cullJZ ?? z);
        this._cullJX = x; this._cullJZ = z;
        const cullJump = jx * jx + jz * jz > 625 && !window.__apx?.nok1212cj;
        this.cullCam = cam; this.cullTick(cullFresh, cullJump);
        // 固定物は焼いた地面の影で保ち、動く影の描き込みへ入れない。
        const shadowFocus = this.lastFocus || this.sun.target.position;
        shadowRange(sc, shadowFocus.x, shadowFocus.z, this.shadowWalk, 0);
        }
        // 非表示の束も場面側から選び直す。転送前に索引をそろえ、空の束は描かず、
        // 視点が戻った束は同じ一枚で復帰させる。物自身の描画直前では復帰できない。
        if (this.materialDrawPreparers) for (const prepare of this.materialDrawPreparers) prepare(r, sc, cam);
        this.armyBatch.fireUsed = !!this.fireFill?.used;   // 火の照りを足した戦は、束を選ぶ前に隊の材質へ照りを足す（army_batch.js batch）
        this.armyBatch.draw(r, cam, this.armies, this.clashes);
      };
      const after = scene.onAfterRender;
      scene.onAfterRender = (r, sc, cam, target) => {
        // 次の進行で作る遠近の写しへ、描画中だけの非表示を持ち越さない。
        this.armyBatch.restoreLayers();
        after.call(sc, r, sc, cam, target);
        if (cam?.isPerspectiveCamera) {
          const info = this.nearViewInfo;
          info.calls = r.info.render.calls; info.triangles = r.info.render.triangles;
          info.geometries = r.info.memory.geometries; info.textures = r.info.memory.textures;
          info.programs = r.info.programs?.length || 0; info.far = cam.far;
        }
      };
    }
    this.field = fieldState(def);
    this.villageFields = [];
    // 川と田は全戦で足を取る。明示した例外だけ止める。
    if (def.waterSlow == null) def.waterSlow = true;
    // 浅瀬で詰まった時だけ、既存の当たりを確かめる横への押し出しを使う。
    // 戦の定義を再利用する時も、前の世界への参照を残さない。
    if (def.streams?.length && (def.blockedEscape == null ||
      Object.getOwnPropertyDescriptor(def, 'blockedEscape')?.get?.name === 'waterBlockedEscape')) {
      // 11/18 K364：取り出し口は一つの関数を使い回し、どの世界かは WATER_OF で引く。戦ごとの閉包を取り出し口にすると、
      //   定義の形の記録（V8 の隠れた型）に閉包が残り、終わった世界と戦がまるごと記憶に残った（delete しても型の記録は消えない）
      WATER_OF.set(def, this);
      this.waterBlockedEscapeGetter = waterBlockedEscape;
      Object.defineProperty(def, 'blockedEscape', { configurable: true, enumerable: true,
        get: waterBlockedEscape });
      if (def.blockedEscapeAfter == null) def.blockedEscapeAfter = 2.5;
    }
    // 広い山城も地面の頂点数は増やさない。
    this.half = def.groundHalf || HALF;
    this.staticLight = new StaticLight(this);
    // 戦ごとの風の向き（def.wind：[x, z]。無ければ雨の向き、それも無ければ南西の風）。旗・煙・草・雨がみな同じ向きに流れる
    { const wd = def.wind || def.rainDir || [0.565, 0.825], l = Math.hypot(wd[0], wd[1]) || 1; WIND_STATE.dirX = wd[0] / l; WIND_STATE.dirZ = wd[1] / l;
      WIND_DIR.value.set(WIND_STATE.dirX, WIND_STATE.dirZ);
      WIND_STATE.t = 0; WIND.value = 0;
      WIND_STATE.gust = GUST.value = Math.max(0, def.windStrength ?? 1); }
    // 12/09 クラウドか K834：戦ごとの地面の格子の数（def.groundSeg）。広げた戦で城の堀・土塁の細かさ（一目の幅）を保つ。無ければ今の 144 のまま
    const SEG = this.seg = Math.max(8, Math.round(def.groundSeg || SEG0));
    this.grid = new Float32Array((SEG + 1) * (SEG + 1));
    this.step = (this.half * 2) / SEG;
    // 城・砦の縄張り（def.castle：{ seed, x, z, kind, n, r, rise }）。地形を段にして、props.js の buildCastle が塀・門・櫓を置く
    this.castle = def.castle ? castlePlan({ ...def.castle, base: def.height(def.castle.x || 0, def.castle.z || 0) }) : null;
    const baseH = (x, z) => {
      let h = def.height(x, z);
      // 細かな起伏：数メートルごとのうねり（平らすぎる地面をなくす）
      const pd = def.paddy ? def.paddy(x, z) : 0;
      const flat = (def.clear && def.clear(x, z)) || pd > 0 || (this.castle && castleInside(this.castle, x, z, 3));
      if (this.castle) h = castleHeight(this.castle, x, z, h);
      // 実測地形に独自の起伏を足す戦では、周期的な細波を二重に載せない。
      if (!flat && !def.noGroundRipples) h += (Math.sin(x * 0.31 + Math.cos(z * 0.23) * 2) * Math.cos(z * 0.27 - x * 0.05) * 0.28 + Math.sin(x * 0.83 + z * 0.61) * 0.07);
      // 田は畦より一段低い（水を張った面が畦に囲まれて見える）。畦が土手に見えるよう、段を深めに
      return h - pd * 0.32;
    };
    // 11/15 iMac四十一 K169：細い小川は、横に傾いた斜面（桶狭間）や粗い升目（姉川の用水 5.8m 置き）では掘りが足りず、
    //   水面（低い岸より 0.15 下）が川の芯の地面より下に潜って見えなかった。低い岸の高さより下へ、升目一つ分の幅で溝を切る。
    //   戦が自前の水位を持つ川（levelAt）・広い川・深い川・泥の岸の川は前のまま。
    const channels = (def.streams || []).filter(st => st.pts?.length > 1 && !st.levelAt && st.w <= 4 && st.depth <= 1 && !st.softBanks && !st.sedimentWater)
      .map(st => ({ st, R: Math.max(st.w * 2, this.step * 1.2) }));
    const near = { d: 0, cx: 0, cz: 0, nx: 0, nz: 0 };
    // K1360（12/26）：地面の高さの升も、戦の描く支度では段の頭で列ごとに組む（軽い区切り。出る升は同じ）
    const gridSteps = function* () {
    for (let j = 0; j <= SEG; j++) {
      if ((j & 7) === 7) yield 1;
      for (let i = 0; i <= SEG; i++) {
        const x = -this.half + i * this.step, z = -this.half + j * this.step;
        let h = baseH(x, z);
        // 小川：流れに沿って地面を掘り下げる
        for (const st of def.streams || []) {
          const d = distToPolyline(x, z, st.pts);
          // st.wAt(x, z)＝その所の片幅（淵は広く瀬は狭い・11/19 クラウドせ sune）。無ければ st.w のまま。
          const sw = st.wAt ? st.wAt(x, z) : st.w;
          if (d < sw * 2) h -= (st.depth - fordLift(st, x, z)) * Math.pow(1 - d / (sw * 2), 1.5);
        }
        for (const c of channels) {
          if (!nearPolyline(x, z, c.st.pts, near) || near.d > c.R + 4) continue;
          const st = c.st, dep = Math.max(0.2, st.depth - fordLift(st, x, z));
          const low = Math.min(baseH(near.cx + near.nx * st.w, near.cz + near.nz * st.w), baseH(near.cx - near.nx * st.w, near.cz - near.nz * st.w));
          h = Math.min(h, near.d < c.R ? low - (dep + 0.15) * Math.pow(1 - Math.max(0, near.d - st.w * 0.5) / (c.R - st.w * 0.5), 1.5) : low + (near.d - c.R) * 0.8);
        }
        this.grid[j * (SEG + 1) + i] = h;
      }
    }
    }.bind(this);
    if (!def.stepBuild) for (const _ of gridSteps()) { /* 一度に組む */ }
    // K626：World の作りの内訳（ms。window.__loadTimes.worldParts）。重い部品を見つけて割る
    const WPt = typeof window !== 'undefined' && window.__loadTimes ? (window.__loadTimes.worldParts = {}) : null;
    let wpt = wp0; const wl = WPt ? (k) => { const n = performance.now(); WPt[k] = Math.round(n - wpt); wpt = n; } : () => {};
    wl('grid');
    // K626（App Store 星1「合戦準備から固まった」）：戦の描く支度（def.stepBuild）では、地面の格子の後の部品（光・地面・草木・水・空・遠景）を
    //   function* にして部品ごとに一コマ返す（Battle の finishBuild(true) が yield* で回す）。題の画面などほかの呼び手は今までどおり一度に組む
    const rest = function* (step) {
    if (step) { wpt = performance.now(); yield* gridSteps(); wl('grid'); yield 1; }
    // 朝の戦か（def.mood が無ければ、朝靄の戦を朝とみなす）
    this.mood = def.mood || MOOD_BY_SEED[def.seed] || (def.mist ? 'morning' : 'plain');
    this.buildLights();
    wl('lights');
    if (step) { yield; wpt = performance.now(); }
    // 炎は既存の発光板・地面の照り・共有の暖色の升で見せる。
    this.firePool = [];
    if (def.waterFireReflections) this.waterFireReflections = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()];
    this.fireCamera = new THREE.Vector3();
    if (true) {
      const data = new Float32Array(64 * 64 * 4);
      this.fireFill = { data, pending: new Float32Array(data.length), row: -1, strength: new Float32Array(64 * 64), tex: new THREE.DataTexture(data, 64, 64, THREE.RGBAFormat, THREE.FloatType), time: -1, matTime: -1,
        // 12/05 F41（1.11 重さ・全戦共通）：火の照りは支度の時から全部の材質に足しておく（照りの強さ uFireArea.z が 0 の間は足す量も 0＝絵は同じ）。
        //   前は火が出た時・夜になった時に全部の材質へ足し、戦の最中に絵の仕組みを一度に組み直していた（大河内 93秒で約70個・稲葉山・小谷ほか＝実機で数秒の固まり）。
        //   ?apx の oldfirefill で前の通り（火が出てから足す）
        used: !(typeof window !== 'undefined' && window.__apx?.oldfirefill) };
      FIRE_FILL.map.value = this.fireFill.tex;
      this.fireFill.tex.needsUpdate = true;
    }
    FIRE_FILL.area.value.z = 0;
    this.buildWear();
    wl('wear');
    yield* this.buildTerrainSteps();
    wl('terrain');
    if (step) { yield; wpt = performance.now(); }
    def.prepareTerrain?.(this);
    wl('prepTerrain');
    if (step) { yield; wpt = performance.now(); }
    yield* this.buildVegetationSteps();
    wl('vegetation');
    if (step) { yield; wpt = performance.now(); }
    if (def.water) { this.buildWater(def.water); this.buildReeds(); }
    for (const st of def.streams || []) this.buildStream(st);
    wl('streams');
    if (step) { yield; wpt = performance.now(); }
    this.buildRain();
    kisetsuBuild(this);   // K1895 季節の舞う物
    this.buildSky();
    wl('sky');
    if (step) { yield; wpt = performance.now(); }
    if (def.lightning) this.prepareBolt();
    this.buildFarLand();
    wl('farLand');
    if (step) { yield; wpt = performance.now(); }
    this.buildDust();
    this.buildBirds();
    wl('dustBirds');
    this.fires = [];
    this.cloudPhase = (def.seed || 0) * 37 % 900;
    this.setTime(def.time || 'day');
    if (BattleTime.supports(def.battleKey)) this.dayClock = new BattleTime(this, def.battleKey);
    this.rainLevel = 0;
    this.targetRain = 0;
    POST.drops = 0; POST.smoke = 0;
    this.updateExposure(99);
    wl('rest');
    };
    if (def.stepBuild) this._buildSteps = rest.call(this, true);
    else { const it = rest.call(this, false); for (let st = it.next(); !st.done; st = it.next()); }
  }


  // その地点の草の割合（地面を混ぜた割合から読む。0〜1）
  grassAt(x, z) {
    if (this.def.grassSlopeMax != null && this.slopeTan(x, z) > this.def.grassSlopeMax) return 0;
    if (!this.splat) return 1;
    const fx = Math.max(0, Math.min(this.seg - 0.0001, (x + this.half) / this.step));
    const fz = Math.max(0, Math.min(this.seg - 0.0001, (z + this.half) / this.step));
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const a = j * (this.seg + 1) + i, b = a + this.seg + 1;
    // 描く地面と同じ三角形で草と水を補間する。丸めた一升の裸地で道肩まで消さない。
    const wa = tx + tz <= 1 ? 1 - tx - tz : 0, wd = tx + tz > 1 ? tx + tz - 1 : 0;
    const wb = tx - wd, wc = tz - wd;
    const wet = this.waterW[a] * wa + this.waterW[a + 1] * wb + this.waterW[b] * wc + this.waterW[b + 1] * wd;
    const grass = this.splat[a * 3] * wa + this.splat[(a + 1) * 3] * wb
      + this.splat[b * 3] * wc + this.splat[(b + 1) * 3] * wd;
    return wet > 0.3 ? 0 : Math.min(grass, this.groundCoverAt(x, z));
  }


  // 草の群落と裸地は遠い株・足元の株・土の絵で同じ分布にする。
  // 歩くたびに乱数で草が生え替わらず、追加の絵も要らない。
  groundCoverAt(x, z) {
    if (!this.def.patchyGround) return 1;
    // 株のまとまりと裸地の境を共用し、別の斑で草を二度間引かない。
    const patch = tuftClumpAt(x, z);
    const cover = Math.max(0.08, Math.min(1, (patch - 0.28) * 2.2));
    return cover * (this.def.groundCover ? this.def.groundCover(x, z) : 1);
  }


  // 12/11 改修12 t45：同じコマに同じ点の高さを読み直さない（天王寺で一コマ約1900回のうち約530回が同じ点）。
  //   兵の更新の頭で _hEpoch が進むと控えは全部無効（地形を書き換える戦の支度の後も安全）。鍵は x・z そのもの（近い点を丸めない＝答えは同じ）
  heightAt(x, z) {
    const ep = this._hEpoch;
    if (ep === undefined || HC_OFF) return this._heightRaw(x, z);
    const C = this._hc || (this._hc = new Float64Array(256 * 3)), E = this._hce || (this._hce = new Int32Array(256).fill(-1));
    const k = ((x * 7.31 + z * 13.7) * 64 | 0) & 255, at = k * 3;
    if (E[k] === ep && C[at] === x && C[at + 1] === z) return C[at + 2];
    let h;
    if (F51HC) { this._heightInto(x, z); h = this._ho[0]; } else h = this._heightRaw(x, z);
    E[k] = ep; C[at] = x; C[at + 1] = z; C[at + 2] = h;
    return h;
  }
  // F51 ?f51hcache：_heightRaw と同じ計算で、答えを this._ho[0] へ書く（返す小数の箱を作らない）
  _heightInto(x, z) {
    const O = this._ho || (this._ho = new Float64Array(1));
    if (this.def.fieldNorth != null && z < -this.half) { O[0] = this.def.height(x, z); return; }
    const fx = (x + this.half) / this.step, fz = (z + this.half) / this.step;
    const i = Math.max(0, Math.min(this.seg - 1, Math.floor(fx)));
    const j = Math.max(0, Math.min(this.seg - 1, Math.floor(fz)));
    const tx = Math.max(0, Math.min(1, fx - i)), tz = Math.max(0, Math.min(1, fz - j));
    const g = this.grid, W = this.seg + 1;
    const a = g[j * W + i], b = g[j * W + i + 1], c = g[(j + 1) * W + i], d = g[(j + 1) * W + i + 1];
    if (this.def.terrainTriangles !== false) { O[0] = tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz); return; }
    O[0] = (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }
  _heightRaw(x, z) {
    // 北へ長い野戦は、砦の細かな格子を保ったまま外の地面へつなぐ。
    if (this.def.fieldNorth != null && z < -this.half) return this.def.height(x, z);
    const fx = (x + this.half) / this.step, fz = (z + this.half) / this.step;
    const i = Math.max(0, Math.min(this.seg - 1, Math.floor(fx)));
    const j = Math.max(0, Math.min(this.seg - 1, Math.floor(fz)));
    const tx = Math.max(0, Math.min(1, fx - i)), tz = Math.max(0, Math.min(1, fz - j));
    const g = this.grid, W = this.seg + 1;
    const a = g[j * W + i], b = g[j * W + i + 1], c = g[(j + 1) * W + i], d = g[(j + 1) * W + i + 1];
    // 小谷の切岸は、描く三角形と同じ平面から高さを読む。四隅の補間では面の下へ目線が入る。
    // 11/28 K489（kaito「少し遠い味方の足が地面に埋まって小さく見える」）：四隅の補間は描く三角面より最大 0.2〜0.4m 低い升が多く（関ヶ原・賤ヶ岳・戸次川で升の二〜五割が 10cm 超）、
    //   その升に立つ兵の足首が地面に沈んで背が低く見えた。全戦の既定を描く三角面にそろえる（四隅へ戻すのは def.terrainTriangles: false だけ）
    if (this.def.terrainTriangles !== false) return tx + tz <= 1
      ? a + (b - a) * tx + (c - a) * tz
      : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }


  // 勾配の急さ（tan）。山城の切岸・急な斜面は登れない（道・梯子・階段＝def.paths は例外）
  // 12/01 K738：呼び手が同じ点の高さを既に読んでいれば h0 で渡す（答えは同じ・読み直しを省く）
  slopeTan(x, z, h0 = this.heightAt(x, z)) {
    const e = 0.8;
    const hx = this.heightAt(x + e, z) - h0;
    const hz = this.heightAt(x, z + e) - h0;
    return hyp2(hx, hz) / e;
  }


  onRoad(x, z) {
    return !!roadTag(this, x, z);
  }


  // 35度ほどより急な坂は、道・梯子・階段の上でなければ登れない（山城の切岸・急な斜面のため）
  // 土塁に climbAt（登れる所）を書いた時は、そのほかの土塁の上は通さない（castle_parts.js の doruiLine が noClimb に置く。束21）
  // この勾配の判定は、noClimb を使う山城の戦か def.climbTan を書いた山の戦でだけ効かせる：野戦は国土地理院の実測地形を混ぜている所があり（例：桶狭間）、
  //   実測の細かい尾根が35度を超える所があって、道から離れると進めなくなってしまったため（kaito 10/1）
  walkable(x, z, y) {
    if (F51HC) return this._walkableF51(x, z, y);
    return this._walkable0(x, z, y);
  }
  // F51 ?f51hcache：川の深さを見ない戦（y を使わない）だけ、同じ一歩・同じ点の答えを控える。noClimb は添字の輪で回す
  _walkableF51(x, z, y) {
    const wet = this._wetW ?? (this._wetW = !!(this.def.riverCross || this._deepMoat || this.def.streams?.some(HAS_FORDS)));
    const ep = this._hEpoch;
    if (wet || ep === undefined || HC_OFF) return this._walkable0(x, z, y, true);
    const C = this._wc || (this._wc = new Float64Array(256 * 2)), E = this._wce || (this._wce = new Int32Array(256).fill(-1)), R = this._wcr || (this._wcr = new Uint8Array(256));
    const k = ((x * 7.31 + z * 13.7) * 64 | 0) & 255, at = k * 2;
    if (E[k] === ep && C[at] === x && C[at + 1] === z) return R[k] === 1;
    const r = this._walkable0(x, z, y, true);
    E[k] = ep; C[at] = x; C[at + 1] = z; R[k] = r ? 1 : 0;
    return r;
  }
  _walkable0(x, z, y, idx = false) {
    let hw;   // F73：上で読んだ同じ点の高さ（?f73wk=1 の時だけ）
    if (this.def.fieldNorth != null && (z < this.def.fieldNorth + 10 || z > this.half - 10 || Math.abs(x) > this.half - 10)) return false;
    // 11/30 K210：同じ点の地面の高さを一度だけ読み、足場と水の深さへ渡す（答えは同じ。姉川などの重い heightAt で一コマ数百回の読み直しがあった）
    if (this.def.riverCross || this._deepMoat || this.def.streams?.some(HAS_FORDS)) {
      const h0 = this.heightAt(x, z);
      // 12/19 クラウド F73（重さ d15・?f73wk=1・既定は切）：水の深さが 0 の点（川を渡る戦でも大半）は足の浸かりも 0 なのに、先に足場の高さ（groundAt＝床・坂の升引き）を
      //   必ず求めていた。元の waterFootDepthAt と同じ式を、深さが 0 より大きい時だけ足場を求める順に開く（答えは同じ）。下の勾配にも同じ点の高さ h0 を渡す
      if (F73WK && this.waterFootDepthAt === WFD0) {
        const depth = this.waterDepthAt(x, z, h0);
        const wet = depth > 0 && Math.max(0, h0 + depth - groundAt(this, x, z, y ?? h0, h0)) > (this.def.wadeDepth ?? 0.85);
        if (F73CHK) { F73S.n++; if (wet !== (WFD0.call(this, x, z, groundAt(this, x, z, y ?? h0, h0), h0) > (this.def.wadeDepth ?? 0.85))) F73S.diff++; if (this.slopeTan(x, z, h0) !== this.slopeTan(x, z)) F73S.diff++; }
        if (wet) return false;
        hw = h0;
      } else if (this.waterFootDepthAt(x, z, groundAt(this, x, z, y ?? h0, h0), h0) > (this.def.wadeDepth ?? 0.85)) return false;
    }
    if (this.noClimb) { if (idx) { const N = this.noClimb; for (let i = 0; i < N.length; i++) if (N[i](x, z)) return false; } else for (const f of this.noClimb) if (f(x, z)) return false; }
    if (!this.noClimb && this.def.climbTan == null) return true;
    // 11/18 夜50-04：戦の定義が『ここは歩ける平場』と決めた所は、0.8m 先との小さな段（屋敷段の縁など）で止めない（小谷の谷の頭）
    if (this.def.walkFloor?.(x, z, this)) return true;
    return (hw === undefined ? this.slopeTan(x, z) : this.slopeTan(x, z, hw)) <= (this.def.climbTan ?? 0.70) || this.onRoad(x, z);   // 山の戦は def.climbTan で登れる急さを変える（比叡山）
  }

  // 戦の終わりに呼ぶ：遠景の大軍（addDistantArmy・addBacking・armyHost の後詰め）と軽い大軍の合戦（addClash）が
  //   自前で作った形（InstancedMesh）は戦ごとに clone した物で、兵のジオメトリ（units.js・humans.js）のように使い回さない。
  //   disposeしないと戦をまたいで GPU の持ち物が溜まり続け、重い戦の始まり（brief）で固まって見える一因になる
  //   （材質の map（家紋・旗の絵）は flagTexture のキャッシュを使い回すので、ここでは形と材質だけ dispose する）
  dispose() {
    dropFgIdle(this);   // K626：前の戦の面の束の待ちを捨てる（場面を掴ませない）
    this.staticLight.dispose();
    for (const mesh of [this.battleDust, this.shafts]) if (mesh) {
      this.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose();
    }
    this.battleDust = this.shafts = null; this.shaftAnchors = null;
    if (this.groundShades) {
      for (const mesh of this.groundShades) { this.scene.remove(mesh); mesh.geometry.dispose(); }
      this.groundShadeMat.dispose(); this.groundShades.length = 0;
    }
    // 定義は次の戦でも残る。川の判定から終了した戦場全体を抱え込まない。
    // 古い支度の片付けでは、同じ定義に付いた次の戦の判定を消さない。
    if (this.waterBlockedEscapeGetter && WATER_OF.get(this.def) === this) {
      WATER_OF.delete(this.def);
      if (Object.getOwnPropertyDescriptor(this.def, 'blockedEscape')?.get === waterBlockedEscape) delete this.def.blockedEscape;
    }
    this.waterBlockedEscapeGetter = null;
    // 川の定義に付けた水面（st.mesh）も外す。定義は次の戦でも残り、水面の材質の閉包から戦がまるごと残った（11/8 docs/crash_1108.md）
    for (const st of this.def.streams || []) if (st) { if (st.mesh) st.mesh = null; if (st.rockMesh) st.rockMesh = null; }   // 川石（st.rockMesh）も同じ（11/17 記憶の測り：森部の川石が閉じた後も 3MB 残った）
    if (WEAR.value === this.wearTex) WEAR.value = null;
    if (this.fireFill) {
      this.fireFill.tex.dispose();
      // 取り消した古い支度から、次の戦の照明画像は外さない。
      if (FIRE_FILL.map.value === this.fireFill.tex) {
        FIRE_FILL.map.value = null;
        FIRE_FILL.area.value.z = 0;
      }
    }
    if (this.fireGlowBatch) { this.scene.remove(this.fireGlowBatch); this.fireGlowBatch.geometry.dispose(); this.fireGlowBatch.material.dispose(); }
    // 影の的（2048²：絵 16MB＋深さ 16MB）と映り込みの的（768×1024：9MB）は three が自分では返さない。題の世界の分が戦の間ずっと GPU に残っていた（10/20 iPhone の GPU process の調べ）
    try { if (this.sun && this.sun.shadow && this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } } catch (e) { /* 返せなくてもよい */ }
    if (this.hgtTex) { this.hgtTex.dispose(); this.hgtTex = null; }   // 地の高さの絵（大軍の足もと・川の深さ）
    try { if (this.envRT) { this.envRT.dispose(); this.envRT = null; } if (this.pmrem) { this.pmrem.dispose(); this.pmrem = null; } } catch (e) { /* 返せなくてもよい */ }
    if (this.smokeCol) this.smokeCol.far.dispose(this.scene);
    if (this.farFires) this.farFires.dispose(this.scene);
    this.armyBatch.dispose();
    const owned = new Set();   // 軍勢の束として片付けた体（遠近の形の持ち主）
    const disposeGrp = (grp) => {
      if (!grp) return;
      grp.traverse((o) => {
        if (o.isInstancedMesh || o.isMesh) {
          if (o.geometry) { o.geometry.dispose(); owned.add(o); }
          if (o.material) o.material.dispose();
        }
      });
    };
    for (const A of this.armies || []) disposeGrp(A.mesh);
    for (const C of this.clashes || []) disposeGrp(C.mesh);
    // 木の芯と葉を一緒に描く影の材質も、戦を終えたら手放す。
    const freed = new Set();
    for (const m of this.treeMeshes || []) if (m.customDepthMaterial && !freed.has(m.customDepthMaterial)) {
      m.customDepthMaterial.dispose(); freed.add(m.customDepthMaterial);
    }
    for (const m of this.lodList || []) {
      const L = m.userData.lod;
      for (const g of [L.lo, L.xlo, L.xxlo, L.x4]) if (g && g !== L.hi && !freed.has(g)) { g.dispose(); freed.add(g); }
      // 片付けの時に遠い形を描いていた体は、近い形（hi＝隊ごとの写し）が束の片付けから漏れて GPU に残った（11/21 K564 三木：戦の出入りごとに armyGeometryCopy が 2→4→6）
      if (owned.has(m) && L.hi && m.geometry !== L.hi && !freed.has(L.hi)) { L.hi.dispose(); freed.add(L.hi); }
    }
    this.lodList = [];
    this.soldierDetails = [];
    for (const detail of this.buildingDetails || []) { detail.hi.dispose(); detail.lo.dispose(); }
    this.buildingDetails = [];
    this.armies = []; this.clashes = []; this.emptyMovers = null;
    if (this.scorches) { this.scene.remove(this.scorches.mesh); disposeGrp(this.scorches.mesh); this.scorches = null; }
  }
}

// 折れ線の一番近い点と、その線分の横の向き（支度の地形で使う。物を作らない）
function nearPolyline(x, z, pts, out) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i], p1 = pts[i + 1], ax = p0[0], az = p0[1], dx = p1[0] - ax, dz = p1[1] - az;
    const l2 = dx * dx + dz * dz; if (l2 < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const px = ax + dx * t, pz = az + dz * t, d = (px - x) ** 2 + (pz - z) ** 2;
    if (d < best) { best = d; const l = Math.sqrt(l2); out.cx = px; out.cz = pz; out.nx = -dz / l; out.nz = dx / l; }
  }
  out.d = Math.sqrt(best);
  return best < Infinity;
}

export { HALF, isNoRender, roadTag, FLAG_MOON, flagMoonlight, rng, distToPolyline } from './world_common.js';

export { hazeAt, WIND_STATE, GUST, WIND_DIR, WET } from './world_weather.js';

export { ARMY_IDLE } from './world_vegetation_materials.js';

export { rippleWater } from './world_water.js';

export { ARMY_NEAR, ARMY_P, ARMY_REAL_P, ARMY_REAL_R, ARMY_REAL_NEAR, ARMY_SPLIT_R, nearHideRequest } from './world_army_shader.js';

export { setRenderer, hasMultiDraw } from './world_sky.js';

export { castlePlan, castleInside, castleHeight } from './world_castle.js';

// 元と同じ試作へ一度だけ移す。毎コマの呼び出しに包みや追加の割り当てを挟まない。
// F73 ?f73wk=1：元の足の浸かりの関数（戦が差し替えていない時だけ、_walkable0 で同じ式を開いて使う）
const WFD0 = WorldWater.prototype.waterFootDepthAt;
for (const part of [WorldWeather, WorldGround, WorldScenery, WorldSmoke, WorldSky, WorldHaze, WorldWater, WorldGrass, WorldArmyScene, WorldArmy, WorldFire, WorldTerrain, WorldVegetation, WorldBirds, WorldRain, WorldVisibility, WorldLod, WorldUpdate]) {
  const descriptors = Object.getOwnPropertyDescriptors(part.prototype);
  delete descriptors.constructor;
  Object.defineProperties(World.prototype, descriptors);
}
heichouAttachWorld(World);   // 12/27 ?heichou=1 の時だけ armyHost を包む（既定は何もしない）
