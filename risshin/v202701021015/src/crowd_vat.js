// 中景の兵（目安 8〜40m）を、前もって焼いた骨の動きの絵（VAT）で InstancedMesh として描く（10/24）。
//   骨の入った人（humans.js）と同じ骨の並び（ALLB）と同じ束の形（crowdGeometry の全身の形）を使い、
//   待ち・歩き・走り・構え・突き／振り・よろけ・倒れの骨の行列を、得物の組ごとに一度だけ絵（浮動小数の DataTexture）へ焼く。
//   兵ごとには根の行列と、絵の行（動きの番号と時刻）・色の場所だけを渡し、頂点はシェーダーで動かす。骨の木も部品の木も辿らない。
//   焼くのは場面の外の作り物の兵（Unit＋buildModel＋骨の入った人）。本物の兵の状態には触らない。
//   近く（8m の内）・本人・武将・騎馬・一騎打ちの者は今の骨入りのまま。指物と足もとの影は軽い兵の束がそのまま描く。
import { UX } from './unit_x.js';
import { F84LEAK } from './f84_leak.js';
import { setF58VatHand } from './f58_sao.js';
import { F15SPILL, SPILL, T14SP } from './f15_spill.js';
import { onBattleExit, F63LEAK } from './f63_leak.js';
import * as THREE from 'three';
import { SH17 } from './sh17.js';
import { MEM_TIGHT } from './settings.js';
import { K1228TX } from './k1228_tex.js';
import { PARK_VIEW } from './park_view.js';
import { K1231SH, shPick } from './k1231_sh.js';
import { deathOf } from './unit_shape.js';
import { MOCAP, pickBake } from './mocap_data.js';
import { TIER } from './device_tier.js';
import { HUM, SRC, ALLB, humanLook, isSohei, qualityKeeper, skinOpponent, realNear } from './humans_shared.js';
import { crowdGeometry } from './humans_crowd_geometry.js';
import { nearArmorParts, soldierTint, PLAIN_UV } from './humans_dress.js';
import { K697, K697S, K697_ON, k697Want, k697SWant, k697VatGeo, K697T, loadK697T, k697ZWant, k697ZKind, k697Sohei, k697TVatGeo, vgeoClear, vgeoSlim, VGEO_STAT, K0101Y, k697TNearWarm, k697TShapeKey } from './k697_body.js';
import { zaTint } from './humans_runtime.js';
import { k1345WarmT } from './k1345_buhin.js';
import { fistPoint } from './humans_arms.js';   // 12/24 F08：?f08seton の替わり目の一コマで、柄を拳（握る点）へ寄せる   // 12/11 F51：小荷駄の束の色（近い人と同じ決め）。関数だけを戦の間に呼ぶ
import { K7_ON, k7Kind, k2VatK, F81AUX } from './kacchu2.js';
import { f78On, F78U, F78H, F78BUMP, F78LV } from './f78_kao.js';   // 12/24 F78：束の顔の凹凸（?f78kao=1）   // kacchu7（12/03）：中景の束も新しい具足の形で
import { K705, k705SamSpec, k7AshiSpec } from './k705_bushou.js';
const VSLIDE = typeof location === 'undefined' || !/[?&]vsl=0(&|$)/.test(location.search);   // 中景の兵の足の滑り（下の stateOf）。?vsl=0 で前
const VAT_2S = typeof location === 'undefined' || !/[?&](vat2s|vatds)=0(&|$)/.test(location.search);   // 携帯も中景の体を両面で描く（下の vatMaterial）。?vat2s=0 で前（F04 の枝の ?vatds=0 も同じ）
const GROW_KEEP = typeof location === 'undefined' || !/[?&]k1889g=0(&|$)/.test(location.search);   // 12/30 K1889：束の枠を広げるコマで、先に置いた人の行を写す（下の growBatch）。?k1889g=0 で前
const A6_WAIT = typeof location === 'undefined' || !/[?&]a6=0(&|$)/.test(location.search);   // youken A6/H2：新しい具足の形が読めるまで束の形を作らない
import { lookParts, lookPartsLazy, Unit, buildModel, DEATH_END } from './units.js';
import { F95MUKURO } from './f95_hero.js';
import { f95mW, f95MukuroUndo, F95M_T1 } from './f95_mukuro.js';   // 12/27 F95（?f95mukuro=1・既定は切）：亡骸の終わりの姿の二行
import { idMark, idRestore } from './units_group.js';   // 12/24 F63 ?f63rig
import { MAT, makeWeapon, UNIT_NIGHT } from './units_model.js';
import { gripPose, humans } from './humans_combat.js';
import { driveHuman } from './humans_animate.js';
import { runVK, walkVK } from './humans_mocap.js';
import { dropHuman, vatSashiPole, HU1225 } from './humans_lifecycle.js';
import { EFUDA } from './efuda.js';
import { FLAT } from './flat_rule.js';
import { isNoRender } from './world.js';
import { COMPILE_ASYNC } from './humans_face_materials.js';
import { simplifyAsync, geoArrays } from './qem_index.js';
import { MeshoptSimplifier as MOPT } from './vendor/meshopt_simplifier.js';   // K737（12/04 iMac 重さ）：meshoptimizer（MIT・zeux）の面を減らす道具
import { selectNear10 } from './near10.js';   // K705 近くの10人（骨の入った本物の作りへ）

const qs = typeof location !== 'undefined' ? location.search : '';
// 12/05 F13：込めの動き・得物を戻した焼きで行が増え、組が十あると 3072 行の上限で最後の一組が焼けず落ちていた（数えに出ない落ち方）。上限を 4096 行へ（絵の記憶は最大 +1.5MB）。?vatload=0 で前
const VLOAD_ROWS = !/[?&]vatload=0(&|$)/.test(qs);
// K737：中景の兵の形を meshoptimizer で減らす（誤差の上限つき・骨と色の境は留める）。?k737=0 で前の形のまま
const K737 = !/[?&]k737=0(&|$)/.test(qs);
const MOPT_OK = { on: false };
// 戦の始めに近い・中の形を作る時に間に合うよう、この部品を読む時に wasm の用意を待つ（50KB ほど・数十 ms）。用意が出来なければ前の形のまま
// 12/25 mi-b（実機 iPhone 14・iOS 16 の Safari で、戦の支度が三割ほど「Cannot access uninitialized variable」で止まった）：
//   ここで一番上の await を使うと、この部品へ import 文で届く 800 本（world.js・兵・馬ほか芯の全部）が「待つ束」になり、
//   輪になった import と重なって古い Safari が用意の済まない部品を先に動かす。待たずに、用意が出来た時に旗を立てる。
//   戦の支度（main.js）は globalThis.__moptReady を待ってから形を作るので、今まで通り間に合う
if (K737) (globalThis.__moptReady = Promise.resolve(MOPT.ready).then(() => { MOPT_OK.on = MOPT.supported !== false; }, () => { MOPT_OK.on = false; }));
const K622_OLD = /[?&]k622old/.test(qs);   // 測り：VAT の近さを前の形（カメラからだけ）で
export const VAT = {
  on: !/[?&]vat=0/.test(qs) && !(typeof window !== 'undefined' && /x_novat/.test(String(window.__autoplay || ''))),
  // 11/13 K065「3〜5m 先で急にリアルになる」：携帯も 15m 内の VAT は骨の人の近い形と同じ部品で描く（骨の枠十六人の境で形が替わって見えた）。
  //   弱い端末だけは従来どおり遠い部品の全身。携帯は近い形を nearCap 姿までに抑える（形と色の絵を増やし過ぎない）
  // 12/16 kaito 姉川の写真（倒れた兵が割れた破片・肌の棒）：弱い作り（落ちた後の risshin-weak）のパソコンは近い形が無く、目の前の倒れた兵も遠い部品の全身で描いて割れて見えた。
  //   弱いパソコンも携帯と同じ近い形（nearCap 10 姿まで）を使う。弱い携帯・タブレットは前のまま（記憶）。?k1216vn=0 で前
  near: 8, hyst: 0.8, fps: 20, nearShape: (!TIER.weak || (!/[?&]k1216vn=0/.test(qs) && typeof navigator !== 'undefined' && !(navigator.maxTouchPoints > 1) && !/iPhone|iPad|Android/.test(navigator.userAgent))) && !/[?&]vatnear=0/.test(qs), nearCap: MEM_TIGHT ? 10 : Infinity, nearN: 0,
  moptNear: 0.008, moptMid: 0.015, moptFar: 0.06, moptFar3: 0.12, far3D: Infinity,   // K737：meshopt の誤差の上限（m）。携帯の横の画面で一画素は 8m 先で約 2.3cm・15m で約 4cm・24m で約 7cm＝どれも一画素の内（遠い形は中の形からさらに 6cm まで）
  nearD: 15, triFar: 0, triNear: 0,   // 中景の一人の三角の上限（0＝減らさない）。10/24 に 700・900 を試したが、QEM で陣笠が消え体が欠けたので止めた（部品ごとに減らす作りが要る）
  hooks: { build: null },   // humans_runtime.js が buildHuman を渡す（循環の import を避ける）
  stat: { units: 0, drawn: 0, rigs: 0, rows: 0, looks: 0, shapes: 0, bakeMs: 0, selMs: 0, drawMs: 0, fails: 0 },
};
// 色の絵の幅：携帯は 1024（three が弱い端末に答える絵の上限。2048 だと送るたびに「too big」の知らせが出ていた）
const NB = ALLB.length + 1, WPN = ALLB.length, TW = NB * 3, ROWS = VLOAD_ROWS ? 4096 : 3072, CW = MEM_TIGHT ? 1024 : 2048, COL_MAX_TIGHT = 512;
// 12/19 クラウド F20（1.11「槍が手から浮く」・kaito 名指し）：K622 の兵ごとの得物の傾き（前後 ±4°・横 ±3°）は得物の根を軸に回していた。
//   手は柄の根から構え・突きで 2.54m・立ち歩きで 0.7m の所を握るので、構えた VAT の兵は手から柄が平均 9cm・最大 18cm 離れた（docs/status/f20_yari_1219）。
//   焼く時に行ごとの「手が柄のどこを握るか」（得物の座標の z）を GRIP_G に持ち、得物の束へ兵ごとの値（aGrip）を渡して、回しの軸を手へ移す。
//   傾きのばらつき・形・色は同じで、得物の付く所だけが手に寄る。得物を手から離した行（倒れて落とした槍）は 0＝前の通り。?f20grip=1 で入（既定は切）
// 12/25 K622：既定で入（?f20grip=0 で前）。前後の写真と数は docs/status/f20_yari_1219/
const F20GRIP = typeof location !== 'undefined' && !/[?&]f20grip=0(&|$)/.test(location.search);
const GRIP_G = new Float32Array(4096);
const _f20gB = new THREE.Vector3();
const CLIP = { idle: 0, walk: 1, run: 2, guard: 3, atk: 4, hit: 5, dieF: 6, dieB: 7, dieS: 8, idleUp: 9, walkUp: 10, idleHedge: 11, kneel: 12, dieK: 13 };
export const CLIP_G = CLIP;   // 12/28 見せの兵の動き（ghost_ugoki.js）
// 長柄の構えの違い：前の味方の背につく者は槍を立て（Up）、槍衾の前の段は穂先を前へ寝かせる（Hedge）。長柄でない組は元の動きを使う
// 12/04 motion_aaa 46（倒れ方を全員同じにしない）：膝から崩れる倒れ（dieK）を焼き足す。横倒れ（dieS）は前の録った倒れの使い回しをやめ、横へ崩れる作りで焼く。?k46die=0 で前
const FABWAIT = !(typeof location !== 'undefined' && /[?&]fabwait=0/.test(location.search));
const K46 = !(typeof location !== 'undefined' && /[?&]k46die=0/.test(location.search));
const K717CV = !/[?&]k717c=0(&|$)/.test(qs);   // 12/23 K717②：台本の膝つき（u._crouch）を焼いた兵にも
const CLIPS = ['idle', 'walk', 'run', 'guard', 'atk', 'hit', 'dieF', 'dieB', 'dieS', 'idleUp', 'walkUp', 'idleHedge', 'kneel'].concat(K46 ? ['dieK'] : []);
const VARIANT = { idleUp: 'idle', walkUp: 'walk', idleHedge: 'idle' };
// 12/05 クラウド F13（司令塔【難】）：鉄砲の座って込める姿を焼き足す（前は込めている中景の鉄砲も「構え」の立って狙う姿で、近い者だけが膝をついて込めた）。
//   鉄砲の組だけ、膝をついて込める手順（筒を立てる・込め矢・口薬・火縄）を一周焼く。他の組は構えの行を使う（焼かない）。?vatload=0 で前
const VQ = !(typeof location !== 'undefined' && /[?&]vatq=0(&|$)/.test(location.search)), VYAW = !(typeof location !== 'undefined' && /[?&]vatyaw=0(&|$)/.test(location.search)), VTWIST = !(typeof location !== 'undefined' && /[?&]vattwist=0(&|$)/.test(location.search));
const VLOAD = !(typeof location !== 'undefined' && /[?&]vatload=0(&|$)/.test(location.search));
if (VLOAD) { CLIP.load = CLIPS.length; CLIPS.push('load'); }
// 12/31 04 UTC クラウドさ K1756-94 田野「味方が両手を上げた同じ姿で大勢並ぶ」：焼いた歩きの長柄が焼く作り物一人の傾きで全員同じ角度に柄を立てて歩いた。
//   肩へ担ぐ斜めの運び（humans_combat.js 立て槍の握りの角度・焼く時は u._carrySh）の歩きを一つ焼き足し、長柄の四割（u.id で決める・骨の兵も同じ者が同じ角度）に振る。
//   行が足りない時は焼かず元の歩きの行を使う（組を落とさない）。?k1231sh=0 で前
if (K1231SH) { CLIP.walkSh = CLIPS.length; CLIPS.push('walkSh'); VARIANT.walkSh = 'walk'; }
const VWPN = !(typeof location !== 'undefined' && /[?&]vatwpn=0(&|$)/.test(location.search)), VREARM = !(typeof location !== 'undefined' && /[?&]vatrearm=0(&|$)/.test(location.search)), VREARM2 = !(typeof location !== 'undefined' && /[?&]vatrearm2=0(&|$)/.test(location.search)), VSAYA = !(typeof location !== 'undefined' && /[?&]vatsaya=0(&|$)/.test(location.search)), VSAYA_ALL = typeof location !== 'undefined' && /[?&]vatsayaall=1(&|$)/.test(location.search);   // 数えだけ：刀に絞る前（全部の得物）

// ---- 絵（骨の行列）と色の置き場 ----
let vatTex = null, vatData = null, rowsUsed = 0, vatRows = 0;
let colTex = null, colData = null, colRows = 0, colUsed = 0;
const colSeen = new Map();   // 形と色の並びの目印 → 色の置き場の場所（同じ色の姿で使い回す）
let colScratch = new Float32Array(0);
const U_VAT = { value: null }, U_COL = { value: null };
// K622 三回目：兵ごとの漆と布の色の差・待つ間の動きの入り切り（window.__k622same で切って同じコマの前後を撮る）
const U_K622 = { value: 1 };
// 12/12 kaito 関ヶ原 A2「遠くの足軽が真っ黒。近づくとちゃんとした姿になる」：黒漆・暗い威糸の家（宇喜多・石田・島津など）の束の体は、
//   近い骨の人（具足の絵と照り）と違って面の色だけなので、二十m より先で黒い切り絵になった。暗い色だけ明るさの底を上げる（色相は保つ・上限 2.2 倍・
//   二十〜四十五m で効かせる・夜は弱く）。形・描く回数・材質は増えない（頂点で数行）。?k1212a2=0 で前
export const U_A2LIFT = { value: typeof location !== 'undefined' && /[?&]k1212a2=0/.test(location.search) ? 0 : 1 };
// 12/05 F08（1.11「遠くの角ばった兵」・60m 先）：焼いた得物（槍・鉄砲の筒・刀）の柄は太さ 3〜4cm で、携帯の描く画素（874×402 の 0.85 倍）では
//   30m より先で一画素の三分の一より細くなり、槍の列が点線にちぎれて見えた（設楽原・関ヶ原）。柄の芯から 2.5cm 内の頂点だけを、
//   その距離の一画素の半分の太さ（半径＝太さ一画素）より細くならないよう芯から押し広げる。20m の内は元の太さのまま（20〜30m でなめらかに入れる）。?f08wpx=0 で前
const U_WPX = { value: /[?&]f08wpx=0(&|$)/.test(qs) ? 0 : 1 }, U_VPH = { value: 402 };
const _vph = new THREE.Vector2();
VAT.wpx = U_WPX;
// 12/05 F08（1.11 遠くの角ばった兵の二つ目・体の縁）：携帯は描く画素が画面の 0.85 倍で、遠い束の兵（25m より先）の体の輪郭が一画素の段のぎざぎざに見えた。
//   描く倍率（重さ）は上げずに、遠い束の兵の体だけ、輪郭（面が視線と平行に近い所）の不透明を下げ、重ね描き（MSAA 二つ）の濃淡で縁をなめらかにする（alphaToCoverage）。
//   描く回数・面の数は同じ。25m の内は前のまま。VAT.edge.value で同じコマの切り替え（?f08edge=1 の時）
//   12/05 試した結果：携帯の重ね描きは二つだけで、遊ぶ画面の前後に目で分かる違いが出なかった（docs/status/f08_far/README.md 五つ目）＝既定は切る。?f08edge=1 で入る
const F08EDGE = /[?&]f08edge=1(&|$)/.test(qs), U_EDGE = { value: F08EDGE ? 1 : 0 };
// 12/06 sanae-1206-kuzure1（1.11③『黒い三角』）：携帯の両面の中景の体（12/04 F03 VAT_2S）で、陣笠の内の殻（下を向いた面）の裏が
//   外の殻を突き抜けて上から見え、8〜25m の足軽の陣笠が灰白に浮き、その上に外の殻の黒い三角の斑が並んでいた（片面にすると消える・三方ヶ原 844×390）。
//   頭と陣笠の骨の面だけ、裏から見えていて元の向きが下を向く面を描かない（上からは外の殻だけ。下から笠の内を見る時は外の殻の裏で埋まるので穴は出ない）。
//   袖口・草摺は今まで通り両面。形・色・三角の数・描く回数は同じ。?vathat=0 で前
const U_HATB = { value: /[?&]vathat=0(&|$)/.test(qs) ? 0 : 1 };
VAT.hatBack = U_HATB;
VAT.edge = U_EDGE;   // 同じコマの前後の測り：VAT.wpx.value = 0（前）／1（後）
let k622T = 0, k622On = 1;
function ensureTex() {
  if (vatTex) return;
  // K737（12/04 iMac 重さ）：前は骨の絵を初めから 3072 行（浮動小数の RGBA・JS の並びと GPU で約 21MB）取っていたが、焼くのは一戦で 600 行ほど。
  //   512 行から始めて、焼く組が足りなくなった時だけ倍に伸ばす（上限は前と同じ 3072）。?k737=0 で前
  growVat(K737 ? 512 : ROWS);
  growCol(64);
}
// 12/28 1.14 桶狭間（k1228_tex.js 'vat'）：骨の絵は倍々で伸びて 4096 行（6.8MB）まで取り、使わない行が余っていた。足りない分だけ 256 行ずつ伸ばす（中身は同じ）
const TX_VAT = K1228TX('vat');
// 骨の行列は半精度で GPU に持つ（'vath'・一画素 16→8 バイト）：根から 2m の内の値なので誤差は 1mm ほど（8m 先の一画素は 2.3cm）。読む手（jointAt ほか）の元の並び vatData は前のまま。
//   送る間だけ半精度の写しを作り、送り終えたら手放す（JS に二重に持たない）
const TX_VATH = K1228TX('vath');
let vatF16 = null;
function halfVat(t, src) {
  Object.defineProperty(t.image, 'data', { configurable: true, enumerable: true, get() {
    if (!vatF16 || vatF16.src !== src || vatF16.v !== t.version) {
      const n = Math.min(src.length, (rowsUsed + 64) * TW * 4), o = new Uint16Array(src.length), f = THREE.DataUtils.toHalfFloat; for (let i = 0; i < n; i++) o[i] = f(src[i] * 1.000244140625);   // three の写しは切り捨てなので半目盛り足して丸める
      vatF16 = { src, v: t.version, o };
    }
    return vatF16.o;
  }, set() { /* 元は vatData */ } });
  t.onUpdate = () => { vatF16 = null; };
}
function growVat(rows) {
  if (TX_VAT && vatRows) rows = Math.max(vatRows + 256, Math.ceil((rowsUsed + 64) / 256) * 256);
  rows = Math.min(ROWS, rows);
  if (rows <= vatRows) return;
  const nd = new Float32Array(TW * rows * 4);
  if (vatData) nd.set(vatData);
  const old = vatTex;
  vatTex = TX_VATH ? new THREE.DataTexture(null, TW, rows, THREE.RGBAFormat, THREE.HalfFloatType) : new THREE.DataTexture(nd, TW, rows, THREE.RGBAFormat, THREE.FloatType);
  if (TX_VATH) halfVat(vatTex, nd);
  vatTex.minFilter = vatTex.magFilter = THREE.NearestFilter; vatTex.generateMipmaps = false; vatTex.needsUpdate = true;
  vatData = nd; vatRows = rows; U_VAT.value = vatTex; VAT.stat.vatRows = rows;
  if (old) old.dispose();
}
function growCol(rows) {
  const nd = new Float32Array(CW * rows * 4);
  if (colData) nd.set(colData);
  const old = colTex;
  colTex = new THREE.DataTexture(nd, CW, rows, THREE.RGBAFormat, THREE.FloatType);
  colTex.minFilter = colTex.magFilter = THREE.NearestFilter; colTex.generateMipmaps = false; colTex.needsUpdate = true;
  colData = nd; colRows = rows; U_COL.value = colTex;
  if (old) old.dispose();
}
function writeRow(row, b, m) {
  if (row >= vatRows) growVat(Math.max(vatRows * 2, row + 64));   // K737：一つの動きが 64 行を越えても書き落とさない
  const e = m.elements, o = (row * TW + b * 3) * 4;
  vatData[o] = e[0]; vatData[o + 1] = e[4]; vatData[o + 2] = e[8]; vatData[o + 3] = e[12];
  vatData[o + 4] = e[1]; vatData[o + 5] = e[5]; vatData[o + 6] = e[9]; vatData[o + 7] = e[13];
  vatData[o + 8] = e[2]; vatData[o + 9] = e[6]; vatData[o + 10] = e[10]; vatData[o + 11] = e[14];
}

// ---- 材質（兵の材質に、骨の絵で頂点を動かす所と、色の絵から色を引く所を足す） ----
const VAT_GLSL = `
uniform highp sampler2D uVat;
uniform highp sampler2D uVatCol;
attribute vec4 aVat;
// K622：aVar は得物の束にも入れてある（growBatch）。得物の傾き（二回目 85856bcbae）も読むので体だけに限らない（限ると得物の描き方が組み上がらない）
attribute vec3 aVar;
#ifdef VAT_GRIP
attribute float aGrip;
#endif
uniform float uK622;
uniform float uA2Lift; uniform float uA2Night;
uniform float uWpx; uniform float uVpH;
attribute vec4 skinIndex;
attribute vec4 skinWeight;
mat4 vatBone(int b, int row) {
  int x = b * 3;
  vec4 r0 = texelFetch(uVat, ivec2(x, row), 0), r1 = texelFetch(uVat, ivec2(x + 1, row), 0), r2 = texelFetch(uVat, ivec2(x + 2, row), 0);
  return mat4(r0.x, r1.x, r2.x, 0.0, r0.y, r1.y, r2.y, 0.0, r0.z, r1.z, r2.z, 0.0, r0.w, r1.w, r2.w, 1.0);
}
vec3 vatUnpack(float p) { return vec3(floor(p / 65536.0), mod(floor(p / 256.0), 256.0), mod(p, 256.0)) / 255.0; }
`;
// 束07（12/18 kaito「兵の顔がのっぺらぼう」・iPhone）：顔の升の頂点（絵の座標 u＞1.5）は、その種類の具足の焼いた絵（uFace）から目・眉・口の濃淡だけを読み、
//   頂点の色（日焼けの肌）に掛ける。絵は近い人の材質と同じ物（新しい絵・形は無し）。顔の無い兵は白い 1 画素で、描き方の組み立ては一つのまま
// 面を減らす時（meshopt）は、顔の升の絵の座標（u＋2）を前の無地の座標として見る（座標の飛びで顔の面が減らずに三角が増えるのを防ぐ。減らし方は前のまま）
const mUvX = (U, i) => { const x = U.getX(i); return x > 1.5 ? PLAIN_UV[0] : x; };
const mUvY = (U, i) => (U.getX(i) > 1.5 ? PLAIN_UV[1] : U.getY(i));
// 1.11「平たい顔」（12/23 クラウド F81・九つの家から）：携帯は骨の人の枠が十六で、本人の 8m 内の兵の多く（三方ヶ原 14 人中 14・厳島 19 人中 19）がこの束で描かれ、
//   顔は頂点の色の肌に絵の目鼻の線（束07）だけ＝近い人の材質が使う Blender で焼いた具足の法線の絵と陰の絵（kacchu2_<種>_nrm・_orm）が顔に掛からず、
//   額・目のくぼみ・鼻・頬の起伏の無い一色の平たい面に見えた（docs/status/f81_kao/）。顔の升の所だけ、同じ種の法線の絵で面の向きを、陰の絵で窪みを付ける
//   また束の顔の肌（k705_kao.js VTONE）は、近い人の肌（F15 で首と揃えた linear 0.27/0.135/0.085）より二段明るく彩の抜けた色のままで、白い卵の面に見えた（長宗我部 長浜の雑兵）。顔の升の肌を近い人と同じ明るさへ。
//   （新しい絵・形は無し。近い人と同じ絵を読むだけ）。?f81kao=1 で入（既定は切）。道具は setF81Kao(false) で同じコマの前
import { f81On, f81Tick } from './f81_kao.js';   // 12/24 F81：URL の ?f81kao=1 か __apx.f81kao（同じコマの前後の道具の口）
const U_F81NM = { value: 1 }; if (typeof window !== 'undefined') window.__f81nm = (k) => { U_F81NM.value = k; };   // 12/25 F81：顔の法線の絵の曲げの同じコマの切替（道具の口・既定 1）
const U_F81E = { value: 1 }; if (typeof window !== 'undefined') window.__f81eye = (k) => { U_F81E.value = k; };   // 12/24 F81：人足の顔の二段目（目の周りの濃さ）の同じコマの切替（道具の口）
const U_F81 = { value: 1 }, U_F81SK = { value: new THREE.Vector3(0.85, 0.72, 0.68) }, U_F81T = { value: 0.9 };
if (typeof window !== 'undefined') window.__f81skin = (r, g, b) => U_F81SK.value.set(r, g, b); if (typeof window !== 'undefined') window.__f81skinT = (k) => { U_F81T.value = k; };   // 道具が同じコマで肌の掛け具合を試す口
export function setF81Kao(on) { U_F81.value = on ? 1 : 0; }
if (typeof window !== 'undefined') (window.__f81flagOn = window.__f81flagOn || []).push((on) => { setF81Kao(!on); window.__apx = window.__apx || {}; window.__apx.f81mix0 = on; });   // on＝前（直しを消した絵）
// 顔の形（F81・携帯）：近い形の無い携帯（VAT.nearShape 切）は、カメラに一番近い F81MIX_N 人（既定 一人・8m 内）の束だけ、中の段の体に Blender の近い段の顔の升を差し込んだ形（k697_body.js vatBaseMix）で描く。
//   重さは一人 +400〜850 三角（既定の一人で d11・e09 の一戦の三角の +1% 以内。二人で e09 +1.4%）。?f81mixn=<人> で人数を変えられる（0 で切）
const F81MIX_N = (() => { const m = typeof location !== 'undefined' && /[?&]f81mixn=(\d+)/.exec(location.search); return m ? +m[1] : 1; })();
const f81Mix = () => F81MIX_N > 0 && !VAT.nearShape && f81On();
const F81N0 = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
const FACE0 = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
const FACE_MATS = new Map();
function faceMat(shp, tex, aux = null) {
  f81Tick();   // 12/24 F81：材質を作る時に __apx.f81kao を読み直す（戦を開く前に立てた口）
  if (!tex) return shp ? MAT_SHP : MAT_BODY;
  if (f81On() && aux && !F81AUX.has(tex)) F81AUX.set(tex, aux);   // F81：小袖の男の体の絵（k697_body.js k697TVatGeo）
  const k = (shp ? 's' : 'b') + tex.uuid; let m = FACE_MATS.get(k);
  if (!m) { m = vatMaterial(true, shp, tex); FACE_MATS.set(k, m); }
  return m;
}
function vatMaterial(body, shp = false, faceTex = null) {
  const m = MAT.clone();
  const U_FACE = { value: faceTex || FACE0 };
  const AUX = f81On() && faceTex ? F81AUX.get(faceTex) : null, U_FN = { value: (AUX && AUX.n) || F81N0 }, U_FO = { value: (AUX && AUX.o) || FACE0 };
  m.defines = Object.assign({}, MAT.defines, body ? { VAT_BODY: 1 } : (F20GRIP ? { VAT_WPN: 1, VAT_GRIP: 1 } : { VAT_WPN: 1 }), shp ? { VAT_SHP: 1 } : {});
  const f78h = () => (body && faceTex && f78On() ? F78H.get(faceTex) || null : null);
  m.onBeforeCompile = (sh, r) => {
    MAT.onBeforeCompile(sh, r);
    const F8H = f78h();
    sh.uniforms.uVat = U_VAT; sh.uniforms.uVatCol = U_COL; sh.uniforms.uK622 = U_K622; sh.uniforms.uA2Lift = U_A2LIFT; sh.uniforms.uA2Night = UNIT_NIGHT; sh.uniforms.uWpx = U_WPX; sh.uniforms.uVpH = U_VPH;
    if (shp) sh.uniforms.uShp = U_SHP;
    let v = VAT_GLSL + sh.vertexShader;
    // 11/21 K564（姿の組）：同じ面の並び・骨の重みの姿は一つの束で描く。姿ごとの位置・法線・絵の座標は uShp の絵から頂点の番号で読む
    //   （以下の position・normal・uv は読んだ値に置き換わる。色は今まで通り uVatCol から）
    if (shp) v = v.replace('void main() {', `attribute float aShp;
uniform highp sampler2D uShp;
vec3 vatShpPos; vec3 vatShpNrm; vec2 vatShpUv;
void main() {
  {
    int shI = int(aShp + 0.5) + gl_VertexID * 2;
    vec4 shA = texelFetch(uShp, ivec2(shI % ${SHW}, shI / ${SHW}), 0), shB = texelFetch(uShp, ivec2((shI + 1) % ${SHW}, (shI + 1) / ${SHW}), 0);
    vatShpPos = shA.xyz; vatShpNrm = shB.xyz; vatShpUv = vec2(shA.w, shB.w);
  }
  #define position vatShpPos
  #define normal vatShpNrm
  #define uv vatShpUv`);
    v = v.replace('void main() {', 'varying float vVatHat;\nvoid main() {');
    v = v.replace('#include <skinbase_vertex>', `
      int vRowA = int(aVat.x + 0.5), vRowB = int(aVat.y + 0.5);
      // 12/05 F13：aVat.z＝混ぜの重み w（0〜1）＋上半身のひねり k（整数の段・2 刻み）を詰めた数（put）。w＝(z−2k)/0.998・ひねり＝k/40−1.5 rad
      float vatK = floor(aVat.z * 0.5), vatW = clamp((aVat.z - 2.0 * vatK) / 0.998, 0.0, 1.0), vatTw = vatK / 40.0 - 1.5;
      #ifdef VAT_BODY
        int vb0 = int(skinIndex.x + 0.5), vb1 = int(skinIndex.y + 0.5);
        mat4 vatM = (vatBone(vb0, vRowA) * skinWeight.x + vatBone(vb1, vRowA) * skinWeight.y) * (1.0 - vatW)
          + (vatBone(vb0, vRowB) * skinWeight.x + vatBone(vb1, vRowB) * skinWeight.y) * vatW;
        // 上半身（胸より上の骨・腕・袖・笠・背の竿）だけを縦の軸でひねる。腰の骨は半分
        float vUp0 = vb0 == 1 ? 0.5 : (vb0 >= 2 && vb0 <= 9) || (vb0 >= 17 && vb0 <= 22) ? 1.0 : 0.0;
        float vUp1 = vb1 == 1 ? 0.5 : (vb1 >= 2 && vb1 <= 9) || (vb1 >= 17 && vb1 <= 22) ? 1.0 : 0.0;
        float vTw = vatTw * (vUp0 * skinWeight.x + vUp1 * skinWeight.y);
        vVatHat = (vb0 == ${ALLB.indexOf('Head')} || vb0 == ${ALLB.indexOf('swHat')} ? skinWeight.x : 0.0) + (vb1 == ${ALLB.indexOf('Head')} || vb1 == ${ALLB.indexOf('swHat')} ? skinWeight.y : 0.0);
      #else
        mat4 vatM = vatBone(${WPN}, vRowA) * (1.0 - vatW) + vatBone(${WPN}, vRowB) * vatW;
        float vTw = vatTw;   // 得物は手と一緒にひねる
        // K622（11/22 kaito「足軽・侍・騎馬の見た目と動き」）：焼いた動きは全員同じ得物の角度なので、隊の長槍が一本の角度にそろい、
        //   斬り合いへ駆ける列が同じ斜線の網に見えた（姉川 874×402）。兵ごとの数（aVar.z）で、持ち手を軸に前後へ ±4°・横へ ±3° ずらす
        if (aVar.z > 0.001) {
          float wax = (aVar.z - 0.5) * 0.14, waz = (fract(aVar.z * 7.31) - 0.5) * 0.1;
          float wcx = cos(wax), wsx = sin(wax), wcz = cos(waz), wsz = sin(waz);
          #ifdef VAT_GRIP
            vatM = vatM * mat4(1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, aGrip, 1.0) * mat4(wcz, wsz, 0.0, 0.0, -wsz * wcx, wcz * wcx, wsx, 0.0, wsz * wsx, -wcz * wsx, wcx, 0.0, 0.0, 0.0, 0.0, 1.0) * mat4(1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, -aGrip, 1.0);   // 12/19 F20：手（柄の上の aGrip）を軸に回す
          #else
          vatM = vatM * mat4(wcz, wsz, 0.0, 0.0, -wsz * wcx, wcz * wcx, wsx, 0.0, wsz * wsx, -wcz * wsx, wcx, 0.0, 0.0, 0.0, 0.0, 1.0);
          #endif
        }
      #endif
      if (abs(vTw) > 0.001) { float tc = cos(vTw), ts = sin(vTw); vatM = mat4(tc, 0.0, -ts, 0.0, 0.0, 1.0, 0.0, 0.0, ts, 0.0, tc, 0.0, 0.0, 0.0, 0.0, 1.0) * vatM; }`)
      .replace('#include <skinnormal_vertex>', 'objectNormal = mat3(vatM) * objectNormal;')
      .replace('#include <skinning_vertex>', `
      #ifndef VAT_BODY
        if (uWpx > 0.5) {
          float wr = length(transformed.xy);
          if (wr < 0.025) {
            vec4 wo = modelViewMatrix * instanceMatrix * vatM * vec4(0.0, 0.0, 0.0, 1.0);
            float wpx = max(-wo.z, 0.0) * 2.0 / (projectionMatrix[1][1] * max(uVpH, 1.0));
            float wk = mix(1.0, max(1.0, 0.5 * wpx / 0.016), smoothstep(20.0, 30.0, -wo.z));   // 20m の内は元のまま（30m で全部）
            transformed.xy *= mix(wk, 1.0, smoothstep(0.018, 0.025, wr));
          }
        }
      #endif
      transformed = (vatM * vec4(transformed, 1.0)).xyz;`);
    if (body) v = v.replace(/vMtl = mtl; vCol2 = col2;/, `{
        int vci = int(aVat.w + 0.5) + gl_VertexID;
        vec4 vcc = texelFetch(uVatCol, ivec2(vci % ${CW}, vci / ${CW}), 0);
        vColor = vatUnpack(vcc.x); vCol2 = vatUnpack(vcc.y); vMtl = vcc.z;
        // 兵ごとの使い込み（aVar：x 日焼けの褪せ・y 明るさ・z 泥）。布と漆だけ。色相は家の色のまま、褪せは暖かい灰へ寄せる（青くしない）
        float vmA = floor(vMtl + 0.001);
        ${f81On() ? `// F81：K7 の種の束は顔と手の肌も「布」の番（0）で、兵ごとの褪せ（暖かい灰）と布の色替え（生成り・柿渋）が肌に掛かり、灰の混じった薄い茶の顔になった（霧の関ヶ原で目立つ）。顔の升と手の肌の頂点は外す
        vec3 f81c = vColor; float f81l = dot(f81c, vec3(0.2126, 0.7152, 0.0722));
        bool f81Sk = uF81 > 0.5 && uF81K7 > 0.5 && (uv.x > 1.5 || f81l > 0.18 && f81c.r > f81c.g * 1.3 && f81c.r < f81c.g * 1.75 && f81c.g > f81c.b * 1.3 && f81c.g < f81c.b * 1.95);` : ''}
        if (vmA < 1.5${f81On() ? ' && !f81Sk' : ''}) {
          float vfk = aVar.x * (vmA < 0.5 ? 1.0 : 0.5);
          vColor = mix(vColor, vec3(dot(vColor, vec3(0.299, 0.587, 0.114))) * vec3(1.07, 1.0, 0.88) + 0.03, vfk) * aVar.y;
          vCol2 = mix(vCol2, vec3(dot(vCol2, vec3(0.299, 0.587, 0.114))) * vec3(1.07, 1.0, 0.88) + 0.03, vfk) * aVar.y;
          vMtl = vmA + min(0.9, vMtl - vmA + aVar.z * 0.25);
          // K622 三回目（kaito「甲冑の色が一様」）：御貸具足でも塗りの古さと地金で色が違う。漆は 黒のまま・溜塗（赤茶）・錆地（鉄の灰茶）の三つ、
          //   布は 生成り寄り・柿渋寄り・そのまま に兵ごとに分ける（青へは寄せない＝味方に青を使わない決まり）。明るさは保つ
          float vk = fract(aVar.z * 5.17 + aVar.x * 3.1) * uK622;
          if (uK622 > 0.5) {
            float vl = dot(vColor, vec3(0.299, 0.587, 0.114));
            //   暗い色は色相だけ変えても見えない（一回目の写真で差が見えなかった）ので、溜塗・錆地・柿渋・生成りは明るさも上げる（暗い色ほど強く。上限あり）
            float vb = clamp(0.06 / max(vl, 0.004), 1.0, 2.6);
            vec3 vt = vmA > 0.5 ? (vk < 0.34 ? vColor : vk < 0.67 ? vec3(0.62, 0.34, 0.2) * (vl / 0.39) * 1.3 * vb : vec3(0.5, 0.46, 0.42) * (vl / 0.465) * 1.5 * vb)
                                : (vk < 0.34 ? vColor : vk < 0.67 ? vec3(0.58, 0.4, 0.26) * (vl / 0.443) * 1.25 * vb : vec3(0.52, 0.5, 0.44) * (vl / 0.5) * 1.4 * vb);
            vColor = mix(vColor, vt, 0.75);
          }
          if (uA2Lift > 0.5) {
            float a2d = length((modelViewMatrix * instanceMatrix * vatM * vec4(0.0, 1.0, 0.0, 1.0)).xyz);
            float a2k = smoothstep(20.0, 45.0, a2d) * (1.0 - 0.6 * uA2Night);
            float a2l = max(dot(vColor, vec3(0.299, 0.587, 0.114)), 0.004), a2l2 = max(dot(vCol2, vec3(0.299, 0.587, 0.114)), 0.004);
            vColor *= mix(1.0, clamp(0.3 / a2l, 1.0, 2.0), a2k);
            vCol2 *= mix(1.0, clamp(0.42 / a2l2, 1.0, 2.0), a2k);
          }
        }
      }`);
    if (body && f81On()) v = 'uniform float uF81, uF81K7;\n' + v;
    if (F8H) v = v.replace('void main() {', 'varying float vF78Fr;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n  vF78Fr = 0.22 * projectionMatrix[1][1] / (2.0 * max(-mvPosition.z, 0.05));   // 12/24 F78：顔（約 22cm）の縦が画面の縦に占める割合');
    sh.vertexShader = v;
    if (body) {
      sh.uniforms.uEdge = U_EDGE; sh.uniforms.uHatB = U_HATB; sh.uniforms.uFace = U_FACE;
      if (F8H) { sh.uniforms.uF78V = F78U; sh.uniforms.uF78H = { value: F8H.tex }; sh.uniforms.uF78Box = { value: F8H.box }; sh.uniforms.uF78Bump = F78BUMP; sh.uniforms.uF78Lv = F78LV; }
      if (f81On()) { sh.uniforms.uFaceN = U_FN; sh.uniforms.uFaceO = U_FO; sh.uniforms.uF81 = U_F81; sh.uniforms.uF81SK = U_F81SK; sh.uniforms.uF81T = U_F81T; sh.uniforms.uF81E = U_F81E; sh.uniforms.uF81NM = U_F81NM; sh.uniforms.uF81K7 = { value: AUX && AUX.n && !AUX.whole ? 1 : 0 }; sh.uniforms.uF81W = { value: AUX && AUX.whole ? 1 : 0 }; sh.uniforms.uF81ZO = { value: AUX && AUX.zo ? 1 : 0 }; }
      sh.fragmentShader = sh.fragmentShader.replace('vec4 txA = texture2D(map, vMapUv);', `float vatFace = step(1.5, vMapUv.x);
        vec4 txA = texture2D(map, vatFace > 0.5 ? vec2(${PLAIN_UV[0].toFixed(6)}, ${PLAIN_UV[1].toFixed(6)}) : vMapUv);`)
        .replace('#include <emissivemap_fragment>', `${f81On() ? 'float f81qq = 1.0;   // F81：顔の升の陰の比（小袖の男の肌の写しで、比を写しの後に掛け直す）\n      ' : ''}if (vatFace > 0.5) {
        vec2 fu = vMapUv - vec2(2.0, 0.0); const vec3 LW = vec3(0.2126, 0.7152, 0.0722); const float r = 0.0045;
        float s0 = dot(texture2D(uFace, fu).rgb, LW);
        float bl = 0.25 * (dot(texture2D(uFace, fu + vec2(r, 0.0)).rgb, LW) + dot(texture2D(uFace, fu - vec2(r, 0.0)).rgb, LW) + dot(texture2D(uFace, fu + vec2(0.0, r)).rgb, LW) + dot(texture2D(uFace, fu - vec2(0.0, r)).rgb, LW));
        float f81q = clamp(s0 / max(bl, 0.004), 0.3, 1.35);
        ${f81On() ? `if (uF81 > 0.5 && uF81W > 0.5) { int mw = int(floor(vMtl + 0.001)); mw = mw - (mw / 8) * 8; if (mw == 2) { const float r2 = 0.012;   // 12/24 F81：小袖の男の体（人夫・門徒）の肌は、目・眉が 9px の陰の比より大きく消えていた（桶狭間の人足の顔がのっぺり）。肌の升だけ 24px の陰で比を取る
          float bl2 = 0.25 * (dot(texture2D(uFace, fu + vec2(r2, 0.0)).rgb, LW) + dot(texture2D(uFace, fu - vec2(r2, 0.0)).rgb, LW) + dot(texture2D(uFace, fu + vec2(0.0, r2)).rgb, LW) + dot(texture2D(uFace, fu - vec2(0.0, r2)).rgb, LW));
          f81q = clamp(s0 / max(0.5 * (bl + bl2), 0.004), 0.3, 1.35); f81q = mix(f81q, max(0.22, f81q * f81q), smoothstep(0.85, 0.65, f81q) * uF81E);   // 12/24 二段目（司令塔「目はまだ細い線で読みにくい」「頬・顎の面の角は一段目のまま」）：周りより三割ほど暗い細い所（目・眉の下・目頭・唇の合わせ目）だけ比を二乗して濃く。頬・顎の面の境（周りより一、二割暗いだけ）と明るい所は一段目のまま。uF81E（既定 1）で同じコマの切替
          } }` : ''}
        ${f81On() ? 'if (uF81 > 0.5) { vec3 f81t = texture2D(uFace, fu).rgb; f81q = mix(f81q, 0.82, step(0.12, f81t.r) * smoothstep(1.9, 2.6, f81t.r / max(f81t.g, 0.01))); f81q = mix(f81q, 1.0, smoothstep(1.1, 1.25, f81q) * smoothstep(0.5, 0.65, s0)); }   // 12/25：境目で置き換えると、頬の赤みの所・照りの所が升のような斑に見えた（iPad 縦・1.5m）ので、滑らかな移りに   // F81：開いた口（絵の赤い口の中）は結んだ唇の陰に・白い歯の光りは肌に（骨の人は F15 で口を閉じた）' : ''}
        diffuseColor.rgb *= f81q;${f81On() ? ' f81qq = f81q;' : ''}
        ${f81On() ? 'if (uF81 > 0.5 && uF81W < 0.5) diffuseColor.rgb *= uF81SK * mix(1.0, texture2D(uFaceO, fu).r, 0.5 * smoothstep(2.0, 4.0, length(vViewPosition))) * mix(vec3(1.0), vec3(0.74, 0.6, 0.48), uF81ZO);   // 12/25：焼いた陰の絵は 2m より近い大写しで頬の茶の斑に見えた（iPad 縦・長篠 1.5m）ので 2〜4m で薄め、2m の内は掛けない。F81：肌を近い人（F15 の首と揃えた日焼け）と同じ明るさへ・焼いた陰（目のくぼみ・鼻の下・顎の下）' : ''}
      }${f81On() ? ` else if (uF81 > 0.5 && uF81K7 > 0.5) {   // F81：手の肌（顔と同じ VTONE の色）も顔と同じ日焼けへ（顔だけ焼けて手が白いと手袋に見える）
        vec3 hc = vColor; float hl = dot(hc, vec3(0.2126, 0.7152, 0.0722));
        if (hl > 0.18 && hc.r > hc.g * 1.3 && hc.r < hc.g * 1.75 && hc.g > hc.b * 1.3 && hc.g < hc.b * 1.95 && vVatHat < 0.5) diffuseColor.rgb *= uF81SK * mix(vec3(1.0), vec3(0.74, 0.6, 0.48), uF81ZO);   // 12/24 F78（司令塔「?f81kao だけでも」）：頭の骨に付く頂点（鉢巻・頬当ての布・笠の紐）は手でない。焼いた頂点の色が肌に近い鉢巻の頂点に日焼けが掛かり、鉢巻が三角の茶のまだらに染まった（四万十川・戸次川・docs/status/f78_kao/hachimaki_maeato.jpg）
      }${f81On() ? ' if (uF81 > 0.5 && (uF81W > 0.5 || vatFace < 0.5) && uF81K7 < 0.5) {' : ' else if (false) {'}   // F81：K7 でない種（一揆の裸の体・小袖の男・古い足軽）の肌の升（色の番 2）は桃色の人形の肌のまま＝近い人（F15 の日焼け linear 0.27/0.135/0.085）の色合いへ、明るさは uF81T 倍
        int m81 = int(floor(vMtl + 0.001)); m81 = m81 - (m81 / 8) * 8;
        if (m81 == 2) { float sl = dot(diffuseColor.rgb / f81qq, vec3(0.2126, 0.7152, 0.0722)); float sq = max(sl, 0.0) / 0.1543; diffuseColor.rgb = vec3(0.27, 0.135, 0.085) * min(sq, sqrt(sq)) * uF81T * f81qq; }   // 12/24：陰の比（目・眉・口の陰）は写しの平方根で縮めず、写しの後にそのまま掛ける   // 明るい桃色ほど近い人の肌の明るさへ寄せる（近い人より明るい所だけ比を平方根で縮め、暗い所は明るくしない）
      }` : ''}
      #include <emissivemap_fragment>`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${f81On() ? `if (uF81 > 0.5 && uF81NM > 0.5 && vMapUv.x > 1.5${F8H ? ' && uF78V < 0.5' : ''}) {   // F81：顔の升は同じ種の焼いた法線の絵で面の向きを付ける（接線は画面の微分から）。12/24：?f78kao の高さの曲げ（下）が入っている時は曲げない（二重に曲げない）
        vec2 fn = vMapUv - vec2(2.0, 0.0); vec3 mapN = texture2D(uFaceN, fn).xyz * 2.0 - 1.0;
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 st0 = dFdx(fn), st1 = dFdy(fn);
        vec3 nN = normalize(vNormal) * faceDirection, q1p = cross(q1, nN), q0p = cross(nN, q0);
        vec3 nT = q1p * st0.x + q0p * st1.x, nB = q1p * st0.y + q0p * st1.y; float nd = max(dot(nT, nT), dot(nB, nB));
        if (nd > 0.0) normal = normalize(mix(nN, normalize(nT * (mapN.x * inversesqrt(nd)) + nB * (mapN.y * inversesqrt(nd)) + nN * mapN.z), smoothstep(2.0, 4.0, length(vViewPosition))));   // 12/25：カメラから 2m より近い大写しでは法線の絵の曲げが頬の茶の斑に見えた（iPad 縦・長篠 1.5m）。2〜4m で曲げを薄め、2m の内は形の法線のまま
      }` : ''}
      ${F8H ? `if (uF78V > 0.5 && vMapUv.x > 1.5) {   // 12/24 F78：束の顔の升は、近い段の形から焼いた細かい高さ（鼻筋・眼窩・頬骨）で法線を曲げ、くぼみを少し暗く（f78_kao.js f78FaceH）
        vec2 f8u = (vMapUv - vec2(2.0, 0.0) - uF78Box.xy) / uF78Box.zw, f8x = dFdx(f8u), f8y = dFdy(f8u);
        float f8h = textureLod(uF78H, f8u, 0.0).r, f8s2 = step(1.5, uF78Lv) * smoothstep(30.0 / 390.0, 45.0 / 390.0, vF78Fr), f8k = 0.0402 * uF78Bump * (1.0 + 0.5 * f8s2);
        float f8bx = (textureLod(uF78H, f8u + f8x, 0.0).r - f8h) * f8k, f8by = (textureLod(uF78H, f8u + f8y, 0.0).r - f8h) * f8k;
        // =2 のくぼみの暗さは、顔の絵の上でならした高さ（段 1.6 ＝約 3 画素の幅）から読む（1.5m で頬・額・顎に濃い茶の斑が散って泥か痣に見えた）
        float f8hc = mix(f8h, textureLod(uF78H, f8u, 1.6).r, f8s2);
        vec3 f8sx = dFdx(-vViewPosition), f8sy = dFdy(-vViewPosition), f8n = normal;
        vec3 f8r1 = cross(f8sy, f8n), f8r2 = cross(f8n, f8sx); float f8det = dot(f8sx, f8r1) * faceDirection;
        if (abs(f8det) > 0.0) normal = normalize(abs(f8det) * f8n - sign(f8det) * (f8bx * f8r1 + f8by * f8r2));
        float f8m = (1.0 - mix(0.55, 0.7, f8s2) * smoothstep(mix(0.02, 0.01, f8s2), mix(0.28, 0.17, f8s2), 0.5 - f8hc)) * (1.0 + mix(0.12, 0.2, f8s2) * smoothstep(0.05, 0.3, f8hc - 0.5));
        f8m *= 1.0 - f8s2 * 0.4 * smoothstep(0.05, -0.55, dot(normalize(mix(normal, f8n, 0.5)), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));   // ?f78kao=2：下を向いた面（眉の下・鼻の下・頬骨の下・顎の下）に陰（形の法線と半々＝細かい斑を出さない）
        diffuseColor.rgb *= max(f8m, mix(0.0, 0.5, f8s2));   // =2 の一番濃い所の下限
      }` : ''}`)
        .replace('void main() {', `uniform sampler2D uFace;${F8H ? '\nuniform float uF78V, uF78Bump, uF78Lv; varying float vF78Fr; uniform sampler2D uF78H; uniform vec4 uF78Box;' : ''}${f81On() ? '\nuniform sampler2D uFaceN, uFaceO; uniform float uF81, uF81K7, uF81T, uF81W, uF81ZO, uF81E, uF81NM; uniform vec3 uF81SK;' : ''}
uniform float uEdge, uHatB; varying float vVatHat;
void main() {
  #if defined(DOUBLE_SIDED) && !defined(FLAT_SHADED)
  if (uHatB > 0.5 && !gl_FrontFacing && vVatHat > 0.5 && dot(vNormal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz) < 0.0) discard;
  #endif`)
        .replace(/(#include <opaque_fragment>)(?![\s\S]*#include <opaque_fragment>)/, `$1
      if (uEdge > 0.5) {
        float eD = length(vViewPosition);
        if (eD > 25.0) {
          float eN = abs(dot(normalize(normal), normalize(vViewPosition)));
          gl_FragColor.a *= mix(mix(0.45, 1.0, smoothstep(0.04, 0.35, eN)), 1.0, 1.0 - smoothstep(25.0, 32.0, eD));
        }
      }`);
    }
    // 12/04 F03：携帯の両面（下の VAT_2S）は、カメラが兵の体に触れるほど近い時（1.2m の内）だけ裏面を捨てる。敵は近くても隠さない決まり（units.js）なので、
    //   カメラが敵の焼いた体の中へ入ると、体の内側の面が黒い塊になって画面の下半分を覆った（戸次川 60秒・toumei_shot）。前の片面と同じ見え方に戻すだけ
    if (body && MEM_TIGHT && VAT_2S) sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n  if (!gl_FrontFacing && gl_FragCoord.w > 0.8333) discard;');
  };
  // 11/1：体は裏面も描く（袖口・草摺の裏から向こうが透けていた）。携帯は関節の内張りだけで埋め、面の数を増やさない
  // 12/04 F03（K159「どんな時も透けさせない」）：携帯（iPhone・iPad）も両面に。携帯は骨の人の枠が 16 人で、本人のすぐ周り（2〜8m）の兵もこの焼いた形で描かれ、
  //   片面だと袖口・草摺・陣笠の裏から体の向こうの地面や空が抜けて「体に穴」に見えた。三角の数・描く回数は同じ（裏を捨てないだけ）。?vat2s=0 で前の片面
  if (body && (!MEM_TIGHT || VAT_2S)) m.side = THREE.DoubleSide;
  if (body && F08EDGE) m.alphaToCoverage = true;   // F08 体の縁（上の U_EDGE）。不透明 1 の所は今まで通り
  m.customProgramCacheKey = () => (body ? (m.side === THREE.DoubleSide ? (MEM_TIGHT && VAT_2S ? 'vatBody2dn' : 'vatBody2d') : 'vatBody2') : 'vatWpn1') + (shp ? 'S' : '') + (f81On() && body ? 'f81' : '') + (f78h() ? 'f78' : '');
  return m;
}
let MAT_BODY = null, MAT_WPN = null, MAT_SHP = null;
function vatMats() { if (!MAT_BODY) { MAT_BODY = vatMaterial(true); MAT_WPN = vatMaterial(false); } if (!MAT_SHP) MAT_SHP = vatMaterial(true, true); }

// ---- 姿の組（11/21 K564 iMac 立身）----
//   遠い兵の束は姿の形ごとに一つの入れ物で、一コマ二十五〜四十回描いていた（一つの入れ物に一〜三人。全戦で同じ）。
//   姿の形は、面の並び・骨の番号と重みが同じで、頂点の位置・法線・絵の座標だけが違う物が殆ど（三方ヶ原 29 姿が 2 つの並び）。
//   同じ並びの姿を一つの組（一つの入れ物）で描き、姿ごとの位置・法線・絵の座標は一枚の浮動小数の絵（一頂点に二画素）へ入れて頂点の番号で読む。
//   形・色・動き・兵の数は前のまま。絵に入りきらない姿・送る前の姿は前の通り姿ごとの入れ物で描く。?vatgrp=0 で前の描き方
const SHW = 2048, SHP_MAX = MEM_TIGHT ? 128 : 256;
const GRP_ON = !/[?&]vatgrp=0/.test(qs);
VAT.grp = GRP_ON;   // 試し：window.__vat.grp = false で前の描き方（同じコマで見比べる）
const U_SHP = { value: null };
let shpTex = null, shpData = null, shpRows = 0, shpUsed = 0;
const SHPUP = { dirty: false, gen: 0, at: -99 };
const topo = new Map();      // 面の並びの鍵 → 組（newBatch の形・MAT_SHP）
function growShp(rows) {
  const nd = new Float32Array(SHW * rows * 4);
  if (shpData) nd.set(shpData);
  const old = shpTex;
  shpTex = new THREE.DataTexture(nd, SHW, rows, THREE.RGBAFormat, THREE.FloatType);
  shpTex.minFilter = shpTex.magFilter = THREE.NearestFilter; shpTex.generateMipmaps = false; shpTex.needsUpdate = true;
  shpData = nd; shpRows = rows; U_SHP.value = shpTex;
  old?.dispose();
}
function hashArr(a) {
  let h1 = 0x811c9dc5, h2 = a.length | 0;
  for (let i = 0; i < a.length; i++) { const q = a[i] | 0; h1 = Math.imul(h1 ^ q, 16777619); h2 = (Math.imul(h2, 31) + q) | 0; }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}
// 姿 S を組へ入れる（位置・法線・絵の座標を絵へ写す）。入らない時は組に入れない（前の描き方）
function joinGroup(S) {
  if (!GRP_ON || VAT.triFar || VAT.triNear) return;
  const g = S.geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  if (!P || !N || !U || !g.index) return;
  const n = P.count;
  const key = n + '|' + g.index.count + '|' + hashArr(g.index.array) + '|' + hashArr(g.attributes.skinIndex.array) + '|' + hashArr(g.attributes.skinWeight.array) + (g.userData.faceTex ? '|f' + g.userData.faceTex.uuid : '');
  const need = n * 2;
  if (shpUsed + need > shpRows * SHW) {
    let r = Math.max(16, shpRows); while (shpUsed + need > r * SHW) r *= 2;
    if (r > SHP_MAX) { VAT.stat.shpFull = (VAT.stat.shpFull || 0) + 1; return; }
    growShp(r);
  }
  let G = topo.get(key);
  if (!G) {
    vatMats();
    const geo = new THREE.BufferGeometry();
    for (const k in g.attributes) geo.setAttribute(k, g.attributes[k]);
    geo.setIndex(g.index);
    G = newBatch(geo, faceMat(true, g.userData.faceTex, g.userData.f81aux)); G.shp = true;
    topo.set(key, G); VAT.stat.groups = topo.size;
  }
  const base = shpUsed; shpUsed += need;
  for (let i = 0; i < n; i++) {
    const o = (base + i * 2) * 4;
    shpData[o] = P.getX(i); shpData[o + 1] = P.getY(i); shpData[o + 2] = P.getZ(i); shpData[o + 3] = U.getX(i);
    shpData[o + 4] = N.getX(i); shpData[o + 5] = N.getY(i); shpData[o + 6] = N.getZ(i); shpData[o + 7] = U.getY(i);
  }
  if (S.lockB && !G.lockB) G.lockB = S.lockB;
  if (S.fullIndex && !G.fullIndex) G.fullIndex = S.fullIndex;   // 前後の写真（k737ab）で前の形へ戻すため   // K737：同じ面の並び・同じ骨の重みの組なので留める頂点も同じ
  S.grp = G; S.vbase = base; S.shpGen = SHPUP.gen + 1; SHPUP.dirty = true;
}

// ---- 形（姿ごとの全身の形と、得物の形） ----
const shapes = new Map();   // 形の鍵 → { geo, mesh, n, cap, arr, vat }
// K737 測り：形ごとの三角（元・今・遠い形）。tools/_k737_tri.mjs が読む
// K737 前後の写真：同じコマで形の面の並びだけを替える。'full'＝減らさない・'old'＝前（中景は減らさず、遠い形は自作 QEM＋穴）・'new'＝meshopt
VAT.k737ab = async (mode) => {
  const setIx = (b, ix) => { if (!b || !ix) return; b.geo.setIndex(ix); if (b.mesh) b.mesh.geometry.setIndex(ix); };
  for (const S of [...shapes.values(), ...topo.values()]) {
    S.ixNew = S.ixNew || S.geo.index; const full = S.fullIndex || S.ixNew;
    setIx(S, mode === 'new' ? S.ixNew : full);
    if (!S.far) continue;
    S.far.ixNew = S.far.ixNew || S.far.geo.index;
    if (mode === 'old' && !S.far.ixOld) {
      const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', S.geo.attributes.position); if (S.geo.attributes.uv) g0.setAttribute('uv', S.geo.attributes.uv); g0.setIndex(full);
      const { P, U, I } = geoArrays(g0);
      let J = await simplifyAsync(P, U, I, Math.round(full.count / 3 * 0.4));
      if (J) { J = dropBridges(S.geo, J); S.far.ixOld = new THREE.BufferAttribute(S.geo.attributes.position.count > 65535 ? J : Uint16Array.from(J), 1); }
    }
    setIx(S.far, mode === 'new' ? S.far.ixNew : mode === 'old' ? S.far.ixOld || full : full);
  }
  return VAT.triList();
};
VAT.dbgRigs = () => ({ h: !!RIG.h, build: !!RIG.build, failed: RIG.failed, hooks: !!VAT.hooks.build, rigs: [...rigs.values()].map((R) => ({ done: !!R.done, failed: !!R.failed, tries: R.tries || 0, clips: R.clips ? R.clips.length : -1, gen: !!R.gen, u: !!R.u })) });   // 測り（道具）：焼きの待ちの中身
VAT.dbgShapes = () => [...shapes.values(), ...topo.values()];   // 測り（tools/f08_far.mjs）：形の中身を読む
VAT.triList = () => [...shapes.values(), ...topo.values()].map((S) => [S.shp ? 'G' : 'S', S.fullIndex ? S.fullIndex.count / 3 : S.geo.index.count / 3, S.geo.index.count / 3, S.far ? S.far.geo.index.count / 3 : null, S.mesh ? S.mesh.count : 0, S.far ? S.far.mesh.count : 0]);
// u.look → { shape, colBase } か null（描けない姿）
// 12/01 K564 設楽原・長久手の実機の落ち：前は Map で、援軍・退く兵の入れ替わりのたびに兵ごとの姿の物（u.look）を戦の終わりまで掴み続けていた
//   （中身の同じ姿は looksC の一つの rec を使い回すので、表の行だけが増え続ける）。姿の物は弱い表で引き、作った rec だけを重なりなしで持つ（答えは同じ）
const looks = { w: new WeakMap(), p: new Map(), recs: new Set(),
  has(k) { return k && typeof k === 'object' ? this.w.has(k) : this.p.has(k); },
  get(k) { return k && typeof k === 'object' ? this.w.get(k) : this.p.get(k); },
  set(k, v) { (k && typeof k === 'object' ? this.w : this.p).set(k, v); if (v) this.recs.add(v); return this; },
  values() { return this.recs.values(); },
  clear() { this.w = new WeakMap(); this.p.clear(); this.recs.clear(); } };
// 11/16 K314：天王寺・岡山は兵ごとに別の姿の物（2165）を持ち、一コマ一つの形づくりが追いつかず、VAT に乗れる兵が数百人骨の人のまま残った。
//   中身が同じ姿（1033 種）は同じ形を使い回す（見た目は同じ）。鍵の文字は姿の物ごとに一度だけ作る
const looksC = new Map(), lookKeys = new WeakMap();
function lookKey(L0) { let k = lookKeys.get(L0); if (k === undefined) { try { k = JSON.stringify(L0); } catch (e) { k = null; } lookKeys.set(L0, k); } return k; }
const wpns = new Map();     // 得物の鍵 → { geo, mesh, ... } か null
let scene = null;
// 遠い VAT の兵（携帯・40m より先）は、面を半分にした形で描く（10/30 桶狭間の VAT が一コマ約 30 万三角）。
//   頂点・色・骨の重みはそのまま、面の並びだけを替える。40m 先の兵は画面で二十画素ほどなので、陣笠と旗の形は残る割合に留める。出来るまでは元の形
const XFAR2_D = +(/[?&]vatfar2=(\d+)/.exec(qs) || [])[1] || Infinity;   // 11/20 K460（kaito「遠い所は絵のような兵、近づくと本物の兵に変わる」）：面の 15% の形は陣笠・脚が欠けて黒い塊に見え、近づくと人に替わった。使わない（?vatfar2=60 で前の見え方）
// 12/05 クラウド F13（F18 の d15 天目山の終盤：85m 先の 19人が一人 1,778三角）：K460 を守る三段目（far3）。替わりを見せないため、形の誤差を
//   その遠さの一画素より小さく（携帯の横で 60m 先の一画素は約 17cm＝誤差の上限 12cm）して面を減らす。陣笠・脚を欠く 15% の形（far2）とは別。?vatfar3=0 で前
const XFAR3_D = /[?&]vatfar3=0(&|$)/.test(qs) ? Infinity : 60;   // 写真の道具は VAT.far3D をその場で替えて同じコマの前後を撮る
VAT.far3D = XFAR3_D;
// 前：   // 11/13 K073：80m より先の本物は さらに軽い形（面の 15%）。11/15 K073：60m から（60m 先の兵は背丈十五画素ほど）
const XFAR_D = (MEM_TIGHT || typeof navigator !== 'undefined' && (/iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) && !/[?&]vatxfar=0/.test(qs) ? 24 : Infinity;   // 11/15 K073：30→24m（24m 先の兵は背丈四十画素ほど）
// 11/30 K732⑥（kaito「Web でも重い」）：パソコンは XFAR_D が無く、遠い兵も細かい形のまま（設楽原 PC 高で群れの兵 66万三角）。
//   画面で携帯の24m と同じ背丈（画面の高さ390画素の時の24m）に見える距離から先を同じ軽い形にする＝24m×画面の高さ/390（1600×900 で約55m）。?vatxfar=0 で前の見え方
const XFAR_PC = XFAR_D === Infinity && !/[?&]vatxfar=0/.test(qs);
let xfarD = XFAR_D;
// F08（12/04 kaito 1.11「遠くの角ばった兵」）：遠い形（24m より先・元の三割ほどの面）は、形ぜんたいを一度に減らすと、面の細かい小さな部品（手・脛の紐・草鞋の緒・顔）に面が残り、
//   面の少ない大きな部品（草摺の板・胴の段・帯・脛当）がつぶれて消え、腕と肩がとげになって、近くの本物と違う角ばった体に見えた（設楽原の足軽 2988→854 面）。
//   同じ面の数のまま、つながった部品ごとに「見える広さ」に比べて面を割り振って減らす：広い部品（笠・胴・草摺・脚）はほぼ元の形で残し、
//   広さの割に面の細かい小さな部品（紐・緒）は外し、手・足・顔は少ない面に。頂点・色・骨の重みはそのまま、面の並びだけ（重さは同じか軽い）。?f08far=0 で前の形
const F08FAR = !/[?&]f08far=0(&|$)/.test(qs);
const F08_HEAD = new Set([ALLB.indexOf('Head'), ALLB.indexOf('swHat')]);
function partFar(S, budget) {
  try {
    const geo = S.geo, P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
    const full = (S.fullIndex || geo.index).array, n = P.count, lock = new Uint8Array(n);   // 部品ごとに減らすので、別の部品へ伸びる面は出来ない（骨の境は留めない）
    if (!N || !SI || !SW || budget < 60 || full.length / 3 <= budget) return null;
    const t0 = performance.now(), pos = new Float32Array(n * 3), att = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i);
      att[i * 5] = N.getX(i); att[i * 5 + 1] = N.getY(i); att[i * 5 + 2] = N.getZ(i);
      if (UV) { att[i * 5 + 3] = mUvX(UV, i); att[i * 5 + 4] = mUvY(UV, i); }
    }
    // 同じ場所の頂点を一つに見て（0.5mm の升目・±4m の内を一つの数に）、つながった部品に分ける
    const wid = new Int32Array(n), km = new Map();
    for (let i = 0; i < n; i++) { const k = (Math.round(pos[i * 3] * 2000) + 8192) * 268435456 + (Math.round(pos[i * 3 + 1] * 2000) + 8192) * 16384 + Math.round(pos[i * 3 + 2] * 2000) + 8192; let w = km.get(k); if (w === undefined) { w = km.size; km.set(k, w); } wid[i] = w; }
    const par = new Int32Array(km.size); for (let i = 0; i < par.length; i++) par[i] = i;
    const find = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
    for (let t = 0; t + 2 < full.length; t += 3) { const a = find(wid[full[t]]); par[find(wid[full[t + 1]])] = a; par[find(wid[full[t + 2]])] = a; }
    const cm = new Map(), CL = [];
    for (let t = 0; t + 2 < full.length; t += 3) {
      const a = full[t], b = full[t + 1], c = full[t + 2], r = find(wid[a]);
      let C = cm.get(r); if (!C) { C = { tris: [], area: 0, head: true, bones: new Set() }; cm.set(r, C); CL.push(C); }
      C.tris.push(a, b, c);
      const ax = pos[b * 3] - pos[a * 3], ay = pos[b * 3 + 1] - pos[a * 3 + 1], az = pos[b * 3 + 2] - pos[a * 3 + 2], bx = pos[c * 3] - pos[a * 3], by = pos[c * 3 + 1] - pos[a * 3 + 1], bz = pos[c * 3 + 2] - pos[a * 3 + 2];
      C.area += 0.5 * Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
      for (const v of [a, b, c]) { const bn = SW.getX(v) >= SW.getY(v) ? SI.getX(v) : SI.getY(v); if (C.bones.size < 3) C.bones.add(bn); if (!F08_HEAD.has(bn)) C.head = false; }
    }
    if (CL.length < 4) return null;   // 一つながりの形は今までの減らし方で足りる
    // 割り振り：広さに比べて（笠と頭は 2.6 倍・骨を三本またぐ体と脚は 1.25 倍）。八面までの板はそのまま、ほかは六面より下げない。
    //   ごく小さい欠片（広さが全体の 0.15% に満たない）と、広さの割に面の細かい小さな部品（0.4% に満たず二十四面より多い＝紐・緒）は外す
    let SA = 0; for (const C of CL) SA += C.area;
    const W = CL.map((C) => C.area * (C.head ? 2.6 : C.bones.size >= 3 ? 1.25 : 1)), T = CL.map((C) => C.tris.length / 3), fix = new Map(), res = new Map();
    const gone = CL.map((C, i) => C.area < 0.0015 * SA || T[i] > 24 && C.area < 0.004 * SA);
    let A = null;
    for (let pass = 0; pass < 4; pass++) {
      const alloc = (k) => { let sum = 0; const out = CL.map((C, i) => { let v; if (fix.has(i)) v = fix.get(i); else v = gone[i] ? 0 : T[i] <= 8 ? T[i] : Math.min(T[i], Math.max(6, Math.round(k * W[i]))); sum += v; return v; }); out.sum = sum; return out; };
      let lo = 0, hi = 1e6; for (let it = 0; it < 40; it++) { const k = (lo + hi) / 2; if (alloc(k).sum > budget) hi = k; else lo = k; }
      A = alloc(lo); let over = false;
      for (let i = 0; i < CL.length; i++) {
        if (!A[i] || A[i] >= T[i] || fix.has(i)) continue;
        const had = res.get(i); if (had && had.length / 3 <= A[i]) { fix.set(i, had.length / 3); continue; }
        const [J] = MOPT.simplifyWithAttributes(Uint32Array.from(CL[i].tris), pos, 3, att, 5, [0.5, 0.5, 0.5, 0.25, 0.25], lock, A[i] * 3, 0.12, ['ErrorAbsolute', 'Sparse']);
        res.set(i, J);
        if (J.length / 3 > A[i]) { fix.set(i, J.length / 3); over = true; }
      }
      if (!over) break;
    }
    const out = [];
    for (let i = 0; i < CL.length; i++) { if (!A[i]) continue; const J = res.get(i); const src = J && (fix.has(i) || A[i] < T[i]) ? J : CL[i].tris; for (let k = 0; k < src.length; k++) out.push(src[k]); }
    VAT.stat.partFarMs = (VAT.stat.partFarMs || 0) + performance.now() - t0;
    if (out.length < 90 || out.length / 3 > budget) return null;   // 収まらない時は今までの形
    return n > 65535 ? Uint32Array.from(out) : Uint16Array.from(out);
  } catch (e) { VAT.stat.partFarErr = (VAT.stat.partFarErr || 0) + 1; return null; }
}
// 測り・前後の写真：同じコマで遠い形の面の並びだけを替える（'mae'＝前の減らし方・'ato'＝部品ごと）
VAT.f08ab = (mode) => { let k = 0; for (const S of [...shapes.values(), ...topo.values()]) for (const key of ['far', 'far2', 'far3']) { const F = S[key]; if (!F || !F.ixF08) continue; const ix = F.ixF08[mode === 'mae' ? 0 : 1]; F.geo.setIndex(ix); if (F.mesh) F.mesh.geometry.setIndex(ix); k++; } return k; };
// 重さ k06（12/12 F24・?f24vat・既定は入、=0 で前）：②遠い形（far・far3・far2）は兵がその遠さを越えた一コマに描く途中で作り、k06 243秒で一コマ 20ms 余り（この箱）。
//   その遠さの 8m 手前に来た兵の形を、ほかに遠い形を作っていないコマに一つだけ先に作る（作る形・使い始める遠さは同じ＝作る時が前へずれるだけ）。
//   ③見せの兵の見えない面の調べ（hidStep）は一コマに一つの向きを描き切り、384角の絵に面を全部塗って一コマ 15ms ほど。一つの向きを数コマに分け、
//   面を同じ順に塗る（同じ深さなら先の面が勝つ決まりも同じ＝出来る形は同じ）。
const F24VAT = !/[?&]f24vat=0(&|$)/.test(qs);   // 12/12 司令塔の許しで既定入り・?f24vat=0 で前の通り
// 12/21 優先の二（自分の体を隠す処理と兵の束の支度のまとめ直し）：画面の外の焼いた兵は動きの進め（stateOf）を飛ばし、飛ばした時を貯めて、画面に入るコマにまとめて進める
//   （見えない間の姿は誰も見ない・入った時の姿は同じ時の分だけ進んだ姿）。下の遠さの段の表も一コマ一度だけ作り直す（兵ごとに配列を作って捨てていた）。?k1221vat=0 で前
const K1221VAT = !/[?&]k1221vat=0(&|$)/.test(qs);
const K539TH = !/[?&]k539th=0(&|$)/.test(qs);
const _farT = [[Infinity, 'far', 0.4], [Infinity, 'far3', 0.2], [Infinity, 'far2', 0.15]];
const FARB = { f: -1, pre: 0, cand: null, cd: 0 };
function farOf(S, key = 'far', ratio = 0.4) {
  if (S[key] !== undefined) return S[key];
  if (FARB.f === frame) return null;   // K1360：作るのは一コマに一つまで（重なると一コマ 100ms 余り止まった）。残りは次のコマに作り、それまでは元の形で描く
  // 12/05 F20（重い五戦の続き）：元の形の配列を手放してある（GPU だけ）時は、読み戻しを許すコマ（main.js の may）まで元の形で描いて待つ。
  //   描く途中で面を減らした形を作ると、元の形を GPU から読み戻して描き終わりを待っていた（天目山で一戦に二回 約200KB）。?apx の farnow で前の通り
  { const GO = globalThis.__gpuOnly, A = S.geo.attributes; if (GO?.may && !GO.may() && !globalThis.window?.__apx?.farnow && (S.geo.index?._gpuRef || ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].some((k) => A[k]?._gpuRef))) return null; }
  S[key] = null; FARB.f = frame;
  const ix = S.geo.index, pos = S.geo.attributes.position;
  if (!ix || ix.count < 900) return null;
  // K737：meshopt が使える時は、骨の境を留めて同じ割合まで減らす（穴をあける dropBridges が要らない）。その場で出来る
  // 留めを外すと同じ割合でも面が一割ほど減る（留めた版は 0.4 を頼んでも 0.44〜0.52 で止まっていた）。その分を 0.44 まで形へ返す（前の面の数を越えない）
  const ERR = key === 'far3' ? VAT.moptFar3 : VAT.moptFar;
  // 12/05 F23b：gh3＝見せの兵だけの遠い形（ghostDraw）。法線と骨の重みを軽く見た meshopt（?ghf3sloppy=1 で粗い減らし）
  const J7 = K153_FAR && (key === 'fv' ? sloppyFar(S, ratio, GH_F3SLOPPY_E) : key === 'gh4' ? weldFar(S, ratio, GH4_E, ['ErrorAbsolute', 'Prune']) : key === 'gh3' ? (GH_F3SLOPPY ? sloppyFar(S, ratio, GH_F3SLOPPY_E) : moptFar(S, VAT.moptFar * GH_FAR3_ERR, ratio, FAR3_O)) : moptFar(S, ERR, key === 'far' ? Math.max(ratio, 0.44) : ratio)) || key !== 'far3' && key !== 'gh3' && key !== 'fv' && S.lockB && moptLighten(S.geo, S.lockB, VAT.moptFar, ratio);
  if (!J7 && (key === 'far3' || key === 'gh3' || key === 'gh4' || key === 'fv')) return null;   // 三段目は meshopt の誤差の上限が守れる時だけ（守れなければ二段目のまま）
  if (J7) {
    // F08：同じ面の数のまま、部品ごとに割り振って減らした形（partFar）。出来なければ今までの形（J7）
    const JP = F08FAR && (key !== 'gh3' && key !== 'gh4' && key !== 'fv' || GH_F3PART) ? partFar(S, J7.length / 3) : null;
    const geo = new THREE.BufferGeometry();
    for (const k in S.geo.attributes) geo.setAttribute(k, S.geo.attributes[k]);
    geo.setIndex(new THREE.BufferAttribute(JP || J7, 1));
    S[key] = newBatch(geo, S.mat); S[key].shp = !!S.shp;
    if (JP) { S[key].ixF08 = [new THREE.BufferAttribute(J7, 1), geo.index]; VAT.stat.partFar = (VAT.stat.partFar || 0) + 1; }
    return S[key];
  }
  const { P, U, I } = geoArrays(S.geo);
  simplifyAsync(P, U, I, Math.round(ix.count / 3 * ratio)).then((J) => {
    if (!J) return;
    J = dropBridges(S.geo, J);
    const geo = new THREE.BufferGeometry();
    for (const k in S.geo.attributes) geo.setAttribute(k, S.geo.attributes[k]);
    geo.setIndex(new THREE.BufferAttribute(pos.count > 65535 ? J : Uint16Array.from(J), 1));
    S[key] = newBatch(geo, S.mat); S[key].shp = !!S.shp;
  });
  return null;
}
// 面を減らした形（QEM）は、腕と胴・脚と脚のように別の骨で動く頂点を一つの三角でつなぐ事がある。動くと細長く伸びるので外す
//   （主の骨が違い、かつ縁が 10cm を超える三角だけ。小さな継ぎ目の三角は残す）
function dropBridges(geo, J) {
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  if (!SI || !SW) return J;
  const main = (i) => SW.getX(i) >= SW.getY(i) ? SI.getX(i) : SI.getY(i);
  const d2 = (a, b) => (P.getX(a) - P.getX(b)) ** 2 + (P.getY(a) - P.getY(b)) ** 2 + (P.getZ(a) - P.getZ(b)) ** 2;
  const out = [];
  for (let t = 0; t + 2 < J.length; t += 3) {
    const a = J[t], b = J[t + 1], c = J[t + 2];
    if ((main(a) !== main(b) || main(b) !== main(c)) && Math.max(d2(a, b), d2(b, c), d2(a, c)) > 0.01) continue;
    out.push(a, b, c);
  }
  return out.length === J.length ? J : ArrayBuffer.isView(J) ? J.constructor.from(out) : Uint32Array.from(out);
}
function newBatch(geo, mat) {
  return { geo, mat, mesh: null, cap: 0, n: 0, vat: null, vLo: 1e9, vHi: -1, sLo: 1e9, sHi: -1 };
}
function growBatch(b, need) {
  let cap = Math.max(16, b.cap);
  while (cap < need) cap *= 2;
  const old = b.mesh;
  const g = new THREE.BufferGeometry();
  for (const k in b.geo.attributes) g.setAttribute(k, b.geo.attributes[k]);
  g.setIndex(b.geo.index);
  const vat = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aVat', vat);
  const vv = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aVar', vv);
  if (b.shp) { b.sh = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aShp', b.sh); }
  if (F20GRIP && b.mat === MAT_WPN) { b.grip = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aGrip', b.grip); }   // 12/19 F20：手を軸に回す
  const mesh = new THREE.InstancedMesh(g, b.mat, cap);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  mesh.name = 'vatCrowd'; if (b.mat === MAT_WPN) mesh.onBeforeRender = (r) => { r.getDrawingBufferSize(_vph); U_VPH.value = _vph.y; }; mesh.userData.noFreeze = true; mesh.userData.armyBatch = true; mesh.count = 0;
  // 11/15 K328：兵の根は左右に映してある（units_look.js mirrorMatrix・行列の向きが負）。束の一人ずつの行列が負だと three は表と裏を取り違え、
  //   体の外側を「裏」として描いていた（裏の暗化 0.3・光も裏から）＝遠くの兵が黒い影の塊に見えた。束の側を左右に映し（three が表裏を返す）、
  //   一人ずつの行列は put で映し返す（形の位置は同じ）
  mesh.matrix.makeScale(-1, 1, 1); mesh.matrixWorld.copy(mesh.matrix);
  if (old) {
    // 12/30 K1889：枠を広げるのは一コマの途中（put）なので、このコマに先に置いた人の行を写す。前は捨てていて、枠を越えたコマだけ先の 16・32・64 人が丸ごと消えた。?k1889g=0 で前
    if (GROW_KEEP) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      for (const k of ['aVat', 'aVar', 'aShp', 'aGrip']) { const o = old.geometry.attributes[k], w = g.attributes[k]; if (o && w) w.array.set(o.array); }
    }
    scene?.remove(old); old.geometry.dispose(); old.dispose();
  }
  b.mesh = mesh; b.vat = vat; b.var = vv; b.cap = cap;
  scene?.add(mesh);
}
// 中景の形を軽くする（10/24）：一人の三角を VAT.triFar（15m より先）・VAT.triNear（8〜15m）までに減らす。
//   頂点はそのまま、面の並びだけを替える（色・骨の重み・絵の座標はそのまま）。主の糸を止めないよう、別の糸（qem_index.js の simplifyAsync）で作る。
//   出来るまでは元の形で描く。別の糸が使えない時は元の形のまま
// K737（12/04）：meshoptimizer の simplifyWithAttributes で面の並びだけを減らす（頂点はそのまま＝色の置き場・骨の重み・組の決まりは同じ）。
//   10/24 の自作 QEM は陣笠が消え体が欠け、遠い形は骨をまたぐ面を外して穴があいていた。①誤差の上限（m）で止める
//   ②骨の主が違う面の頂点を留める（腕と胴の間に伸びる面を作らないので、面を外して穴をあける要が無い）。中景は色・材質を重みに入れる（色のにじみを抑える）
//   ③縁も誤差の上限の内でしか動かない（開いた縁を全部留める LockBorder は、板を重ねた具足ではほとんど減らなくなるので使わない）。同じ形からは同じ答え＝組（GRP_ON）もそのまま
function moptLocks(geo) {
  const SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, I = geo.index.array, n = geo.attributes.position.count;
  const bone = new Uint16Array(n), lockB = new Uint8Array(n);
  for (let i = 0; i < n; i++) bone[i] = SW.getX(i) >= SW.getY(i) ? SI.getX(i) : SI.getY(i);
  for (let t = 0; t + 2 < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    if (bone[a] !== bone[b] || bone[b] !== bone[c]) lockB[a] = lockB[b] = lockB[c] = 1;
  }
  return lockB;
}
// 色と材質の印（最初の姿の物）を、減らす時の重みに使う並び（r・g・b・材質）にする。色の境の頂点は留めず、色が大きく違う所ほど動きにくくする
function moptCols(g, n) {
  const C = g && g.attributes.color, M = g && g.attributes.mtl;
  if (!C) return null;
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n && i < C.count; i++) { out[i * 4] = C.getX(i); out[i * 4 + 1] = C.getY(i); out[i * 4 + 2] = C.getZ(i); out[i * 4 + 3] = M && i < M.count ? M.getX(i) : 0; }
  return out;
}
function moptLighten(geo, lock, err, ratio = 0, cols = null) {
  if (!K737 || !MOPT_OK.on || !err || !lock) return null;
  const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, ix = geo.index;
  if (!P || !N || !ix || ix.count < 900) return null;
  const n = P.count, AS = cols ? 9 : 5, pos = new Float32Array(n * 3), att = new Float32Array(n * AS);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i);
    const o = i * AS;
    att[o] = N.getX(i); att[o + 1] = N.getY(i); att[o + 2] = N.getZ(i);
    if (UV) { att[o + 3] = mUvX(UV, i); att[o + 4] = mUvY(UV, i); }
    if (cols) { att[o + 5] = cols[i * 4]; att[o + 6] = cols[i * 4 + 1]; att[o + 7] = cols[i * 4 + 2]; att[o + 8] = cols[i * 4 + 3]; }
  }
  const I = Uint32Array.from(ix.array), t0 = performance.now();
  const target = ratio ? Math.floor(I.length / 3 * ratio) * 3 : 0;
  let J = null;
  try { [J] = MOPT.simplifyWithAttributes(I, pos, 3, att, AS, cols ? [0.5, 0.5, 0.5, 0.25, 0.25, 0.3, 0.3, 0.3, 0.3] : [0.5, 0.5, 0.5, 0.25, 0.25], lock, target, err, ['ErrorAbsolute']); } catch (e) { VAT.stat.moptErr = (VAT.stat.moptErr || 0) + 1; return null; }   // 減らせない時は前の形のまま
  VAT.stat.moptMs = (VAT.stat.moptMs || 0) + performance.now() - t0;
  if (!J || J.length < 3 || J.length > I.length * 0.92) return null;
  VAT.stat.mopt = (VAT.stat.mopt || 0) + 1; VAT.stat.moptTri0 = (VAT.stat.moptTri0 || 0) + I.length / 3; VAT.stat.moptTri1 = (VAT.stat.moptTri1 || 0) + J.length / 3;
  return n > 65535 ? J : Uint16Array.from(J);
}
// K153（12/04 kaito「遠くの兵が角ばって箱のよう」）：遠い形（24m より先）の面の減らし方。
//   前（K737）は骨の境の頂点を全部留めていた（lock）。留める頂点が体じゅうの関節の輪に多く、減らす分が腕・脚・胴・笠の筒に寄って四角い柱になっていた。
//   留めずに、骨の重み（二本）を三つの数にして減らす時の重みに足す（骨の違う頂点どうしは寄せにくい）。面の数（割合）と誤差の上限は前と同じ＝重さは同じ。
//   meshopt は辺に沿ってだけ寄せるので、つながっていない腕と胴を結ぶ三角は出来ない。?k153far=0 で前
const K153_FAR = !/[?&]k153far=0(&|$)/.test(qs);
const FAR_O = { lock: false, bone: 0.6, nrm: 0.5 };
// 12/05 F23b：見せの兵の遠い形（gh3）は法線と骨の重みを軽く見て、面を 5% ほどまで減らす（背丈二十〜四十画素の所で、陣笠・肩・脚の外形が残る所まで）
const GH_F3PART = /[?&]ghf3part=1/.test(qs);
// gh4（12/05 F23b）：五十 m より先の見せの兵。継ぎ目の頂点を一つに見て、一画素（約 15cm）より小さい離れた小物（紐・房）を外して約 680 面。
//   3 倍に寄せた写真で脚・胴の一部が欠けて塊に見えた（docs/status/f23_kieru_online/ghost_gh4_55m_tameshi_ng.jpg）ので既定にしない。?gh4=1 で試す・?gh4d=<m>・?gh4e=<m>
const GH4 = /[?&]gh4=1/.test(qs), GH4_D2 = (+(/[?&]gh4d=(\d+)/.exec(qs) || [])[1] || 50) ** 2, GH4_E = +(/[?&]gh4e=([\d.]+)/.exec(qs) || [])[1] || 0.15;
const GH_F3SLOPPY = /[?&]ghf3sloppy=1/.test(qs), GH_F3SLOPPY_E = +(/[?&]ghf3se=([\d.]+)/.exec(qs) || [])[1] || 0.05;
const FAR3_O = { lock: false, bone: +(/[?&]ghf3b=([\d.]+)/.exec(qs) || [])[1] || 0.3, nrm: +(/[?&]ghf3n=([\d.]+)/.exec(qs) || [])[1] || 0.1 };
const boneVec = (b, k) => { const s = Math.sin((b + 1) * (k === 0 ? 12.9898 : k === 1 ? 78.233 : 37.719)) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
function moptFar(S, err, ratio, o = FAR_O) {
  if (!K737 || !MOPT_OK.on || !err) return null;
  const geo = S.geo, P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, ix = geo.index;
  if (!P || !N || !SI || !SW || !ix || ix.count < 900) return null;
  const n = P.count, AS = 8, pos = new Float32Array(n * 3), att = new Float32Array(n * AS);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i);
    const a = i * AS, b0 = SI.getX(i), b1 = SI.getY(i), w0 = SW.getX(i), w1 = SW.getY(i), ws = w0 + w1 || 1;
    att[a] = N.getX(i); att[a + 1] = N.getY(i); att[a + 2] = N.getZ(i);
    if (UV) { att[a + 3] = mUvX(UV, i); att[a + 4] = mUvY(UV, i); }
    for (let k = 0; k < 3; k++) att[a + 5 + k] = (w0 * boneVec(b0, k) + w1 * boneVec(b1, k)) / ws;
  }
  const I = Uint32Array.from(ix.array), target = Math.floor(I.length / 3 * ratio) * 3;
  let J = null;
  try { [J] = MOPT.simplifyWithAttributes(I, pos, 3, att, AS, [o.nrm, o.nrm, o.nrm, 0.25, 0.25, o.bone, o.bone, o.bone], o.lock ? S.lockB || null : null, target, err, ['ErrorAbsolute']); } catch (e) { VAT.stat.moptErr = (VAT.stat.moptErr || 0) + 1; return null; }
  if (!J || J.length < 3 || J.length > I.length * 0.92) return null;
  return n > 65535 ? J : Uint16Array.from(J);
}
// 12/05 F23b（司令塔「見せの兵の体の見えない面だけを削る」）：形を立たせた姿のまま、周り 42 の向き（上・横・斜め下）から CPU で
//   画素 RES 角の奥行きの絵を描き、どの向きからも一画素も勝たなかった面（体の内・具足の下の肌・袖の内）を「見えない面」とする。継ぎ目は割らない（面を外すだけ）
function hidJob(geo, idx, RES = 384) {
  const P = geo.attributes.position, I = idx.array, nT = I.length / 3;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const dirs = [];
  for (const el of [-0.35, 0, 0.35, 0.8]) for (let k = 0; k < (el > 0.7 ? 6 : 12); k++) { const a = k / (el > 0.7 ? 6 : 12) * Math.PI * 2 + (el === 0 ? Math.PI / 12 : 0); dirs.push([Math.cos(el) * Math.sin(a), Math.sin(el), Math.cos(el) * Math.cos(a)]); }
  return { P, I, nT, RES, dirs, k: 0, seen: new Uint8Array(nT), c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], R: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 || 1,
    zb: new Float32Array(RES * RES), id: new Int32Array(RES * RES), sx: new Float32Array(P.count), sy: new Float32Array(P.count), sz: new Float32Array(P.count), done: false };
}
// 一つの向きだけ描く（一コマに一つ。iPhone で数ミリ秒）
// ?f24vat：一つの向きを数コマに分ける形（面を同じ順に塗る。一コマ 2ms まで・頂点の写しは向きの始めの一コマ）
function hidStepSplit(J) {
  const { P, I, nT, RES, seen, zb, id, sx, sy, sz, R } = J, t0 = performance.now();
  if (J.t === undefined) {
    const [cx, cy, cz] = J.c, [dx, dy, dz] = J.dirs[J.k];
    let ux = 0, uy = 1, uz = 0; if (Math.abs(dy) > 0.95) { uy = 0; uz = 1; }
    let rx = uy * dz - uz * dy, ry = uz * dx - ux * dz, rz = ux * dy - uy * dx; const rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
    ux = dy * rz - dz * ry; uy = dz * rx - dx * rz; uz = dx * ry - dy * rx;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) - cx, y = P.getY(i) - cy, z = P.getZ(i) - cz;
      sx[i] = ((x * rx + y * ry + z * rz) / R * 0.5 + 0.5) * RES; sy[i] = ((x * ux + y * uy + z * uz) / R * 0.5 + 0.5) * RES; sz[i] = -(x * dx + y * dy + z * dz); }
    zb.fill(Infinity); id.fill(-1); J.t = 0;
    return;
  }
  let t = J.t;
  for (; t < nT; t++) {
    if ((t & 63) === 0 && t > J.t && performance.now() - t0 > 2) break;
    const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
    const ax = sx[a], ay = sy[a], bx = sx[b], by = sy[b], qx = sx[c], qy = sy[c];
    const area = (bx - ax) * (qy - ay) - (qx - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
    const mnx = Math.max(0, Math.floor(Math.min(ax, bx, qx))), mxx = Math.min(RES - 1, Math.ceil(Math.max(ax, bx, qx))), mny = Math.max(0, Math.floor(Math.min(ay, by, qy))), mxy = Math.min(RES - 1, Math.ceil(Math.max(ay, by, qy)));
    for (let py = mny; py <= mxy; py++) for (let px = mnx; px <= mxx; px++) {
      const X = px + 0.5, Y = py + 0.5;
      const w0 = ((bx - X) * (qy - Y) - (qx - X) * (by - Y)) / area, w1 = ((qx - X) * (ay - Y) - (ax - X) * (qy - Y)) / area, w2 = 1 - w0 - w1;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
      const z = w0 * sz[a] + w1 * sz[b] + w2 * sz[c], k = py * RES + px;
      if (z < zb[k]) { zb[k] = z; id[k] = t; }
    }
    if (mxx - mnx <= 1 && mxy - mny <= 1) { const px = Math.min(RES - 1, Math.max(0, Math.floor((ax + bx + qx) / 3))), py = Math.min(RES - 1, Math.max(0, Math.floor((ay + by + qy) / 3))), k = py * RES + px, z = (sz[a] + sz[b] + sz[c]) / 3; if (z < zb[k] + 0.004) seen[t] = 1; }
  }
  J.t = t;
  if (t < nT) return;
  for (let k = 0; k < id.length; k++) if (id[k] >= 0) seen[id[k]] = 1;
  J.t = undefined; J.k++;
  if (J.k >= J.dirs.length) J.done = true;
}
function hidStep(J) {
  if (F24VAT && !globalThis.__ghHidNow) return hidStepSplit(J);
  const { P, I, nT, RES, seen, zb, id, sx, sy, sz, R } = J, [cx, cy, cz] = J.c, [dx, dy, dz] = J.dirs[J.k++];
  let ux = 0, uy = 1, uz = 0; if (Math.abs(dy) > 0.95) { uy = 0; uz = 1; }
  let rx = uy * dz - uz * dy, ry = uz * dx - ux * dz, rz = ux * dy - uy * dx; const rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
  ux = dy * rz - dz * ry; uy = dz * rx - dx * rz; uz = dx * ry - dy * rx;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) - cx, y = P.getY(i) - cy, z = P.getZ(i) - cz;
    sx[i] = ((x * rx + y * ry + z * rz) / R * 0.5 + 0.5) * RES; sy[i] = ((x * ux + y * uy + z * uz) / R * 0.5 + 0.5) * RES; sz[i] = -(x * dx + y * dy + z * dz); }
  zb.fill(Infinity); id.fill(-1);
  for (let t = 0; t < nT; t++) {
    const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
    const ax = sx[a], ay = sy[a], bx = sx[b], by = sy[b], qx = sx[c], qy = sy[c];
    const area = (bx - ax) * (qy - ay) - (qx - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
    const mnx = Math.max(0, Math.floor(Math.min(ax, bx, qx))), mxx = Math.min(RES - 1, Math.ceil(Math.max(ax, bx, qx))), mny = Math.max(0, Math.floor(Math.min(ay, by, qy))), mxy = Math.min(RES - 1, Math.ceil(Math.max(ay, by, qy)));
    for (let py = mny; py <= mxy; py++) for (let px = mnx; px <= mxx; px++) {
      const X = px + 0.5, Y = py + 0.5;
      const w0 = ((bx - X) * (qy - Y) - (qx - X) * (by - Y)) / area, w1 = ((qx - X) * (ay - Y) - (ax - X) * (qy - Y)) / area, w2 = 1 - w0 - w1;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
      const z = w0 * sz[a] + w1 * sz[b] + w2 * sz[c], k = py * RES + px;
      if (z < zb[k]) { zb[k] = z; id[k] = t; }
    }
    // 一画素より小さい面は、真ん中の画素で奥行きを競わせる（小さい外の面を落とさない）
    if (mxx - mnx <= 1 && mxy - mny <= 1) { const px = Math.min(RES - 1, Math.max(0, Math.floor((ax + bx + qx) / 3))), py = Math.min(RES - 1, Math.max(0, Math.floor((ay + by + qy) / 3))), k = py * RES + px, z = (sz[a] + sz[b] + sz[c]) / 3; if (z < zb[k] + 0.004) seen[t] = 1; }
  }
  for (let k = 0; k < id.length; k++) if (id[k] >= 0) seen[id[k]] = 1;
  if (J.k >= J.dirs.length) J.done = true;
}
// 確かめ用（?f24vat）：同じ形で、一コマに一つの向きの調べと数コマに分けた調べの結果（見える面の印）が同じかを返す
VAT.f24hidCheck = () => { let n = 0, diff = 0, faces = 0; const seenG = new Set();
  for (const S of [...shapes.values(), ...topo.values()]) { const g = S.geo; if (!g?.index || seenG.has(g) || g.attributes.position._gpuRef || g.index._gpuRef) continue; seenG.add(g); if (n >= 3) break;
    const A = hidJob(g, g.index); globalThis.__ghHidNow = 1; while (!A.done) hidStep(A); globalThis.__ghHidNow = 0;
    const B = hidJob(g, g.index); let st = 0; while (!B.done && st++ < 1e6) hidStepSplit(B);
    for (let t = 0; t < A.nT; t++) if (A.seen[t] !== B.seen[t]) diff++; faces += A.nT; n++; }
  return { shapes: n, faces, diff, pre: FARB.pre }; };
function hiddenFaces(geo, idx, RES = 384) { const J = hidJob(geo, idx, RES); while (!J.done) hidStep(J); let n = 0; for (let t = 0; t < J.nT; t++) if (!J.seen[t]) n++; return { seen: J.seen, hidden: n, total: J.nT }; }
// 見せの兵だけが使う、見えない面を外した形（B.inH）。出来るまでは null（今の形で描く）。作りは全部で一コマに一つの向きだけ進める
const T2KIOKU = !/[?&]t2kioku=0(&|$)/.test(qs), hidLean = (J) => { J.zb = J.id = J.sx = J.sy = J.sz = null; };   // 済んだ調べは見える面の印（seen）と番号だけ残す
const HID = { on: !/[?&]ghhid=0/.test(qs), frame: -1, built: 0 }, HIDB = new Set();
function hidOf(B) {
  if (!HID.on || !B || !B.geo?.index) return null;
  if (B.inH !== undefined && !B.hidJ) return B.inH;
  // 12/28 kaito2 T2（有岡・本能寺の signal 9・K1794 で既定入・?t2kioku=0 で前）：調べは全部で一コマに一つしか進まないのに、画に出た形の全部が一度に 384² の奥行き・番号の絵と頂点の写しを作り、
  //   順番待ちの間ずっと持っていた（開戦 10 秒 有岡 9.5MB・本能寺 門の段 15.2MB）。調べ中の形を一つだけにし、残りは今まで通り元の形で描いて待つ。進む速さ（一コマ一つ）・出来る形は同じ。
  //   調べ中の形が画から外れても、ほかの形の呼びで続きを進める（詰まらない）
  if (T2KIOKU && !B.hidJ && !globalThis.__ghHidNow) {
    const C = HID.cur; if (C && C.hidJ && !C.hidJ.done) { if (HID.frame !== frame) { HID.frame = frame; hidStep(C.hidJ); if (C.hidJ.done) hidLean(C.hidJ); } return null; }
    HID.cur = B;
  }
  if (!B.hidJ) { if (B.geo.attributes.position._gpuRef || B.geo.index._gpuRef) return null; B.inH = null; B.hidJ = hidJob(B.geo, B.geo.index); }
  if (globalThis.__ghHidNow) while (!B.hidJ.done) hidStep(B.hidJ);   // 測りの時だけ（この箱は一コマが遅く、一つの向きずつだと出来上がりを待てない）
  else if (HID.frame !== frame && !(T2KIOKU && B.hidJ.done)) { HID.frame = frame; hidStep(B.hidJ); }   // T2：ほかの形の呼びで済んだ調べは進めない（進めると向きの表の外を読んで描きが例外で止まる）
  if (T2KIOKU && B.hidJ.done) hidLean(B.hidJ);
  if (!B.hidJ.done) return null;
  const J = B.hidJ, out = []; B.hidJ = null;
  for (let t = 0; t < J.nT; t++) if (J.seen[t]) out.push(J.I[t * 3], J.I[t * 3 + 1], J.I[t * 3 + 2]);
  if (out.length > J.I.length * 0.97) return (B.inH = null);   // 減りが小さい時は作らない
  const geo = new THREE.BufferGeometry();
  for (const k in B.geo.attributes) geo.setAttribute(k, B.geo.attributes[k]);
  geo.setIndex(new THREE.BufferAttribute(B.geo.attributes.position.count > 65535 ? Uint32Array.from(out) : Uint16Array.from(out), 1));
  B.inH = newBatch(geo, B.mat); B.inH.shp = !!B.shp; HID.built++; HIDB.add(B.inH);
  return B.inH;
}
VAT.hidProbe = (RES) => [...shapes.values(), ...topo.values()].filter((S) => S.geo?.index && !S.geo.attributes.position._gpuRef).map((S) => { const t0 = performance.now(); const H = hiddenFaces(S.geo, S.geo.index, RES); const F = S.far && S.far.geo.index ? hiddenFaces(S.far.geo, S.far.geo.index, RES) : null; return [S.geo.index.count / 3, H.hidden, F ? F.total : null, F ? F.hidden : null, Math.round(performance.now() - t0)]; });
// 12/05 F23b：見せの兵の遠い形（gh3）の面の数を、形ごとに誤差・重みを替えて数える（確かめ用・形は変えない）
// gh3 用：形の縁や色の継ぎ目に縛られない粗い減らし（meshopt の sloppy）。骨の違う所をつなぐ細長い面は dropBridges で外す
function sloppyFar(S, ratio, err) {
  if (!MOPT_OK.on || !MOPT.simplifySloppy) return null;
  const geo = S.geo, P = geo.attributes.position, ix = geo.index;
  if (!P || !ix || ix.count < 900) return null;
  const n = P.count, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); }
  let J = null;
  try { [J] = MOPT.simplifySloppy(Uint32Array.from(ix.array), pos, 3, null, Math.floor(ix.count / 3 * ratio) * 3, err); } catch (e) { return null; }
  if (!J || J.length < 3 || J.length > ix.count * 0.92) return null;
  J = dropBridges(geo, J);
  return n > 65535 ? Uint32Array.from(J) : Uint16Array.from(J);
}
// 12/05 F23b（司令塔「50m 先の見せの兵は輪郭を保った約 400 面に」）：同じ場所の頂点（色・uv の継ぎ目で分かれた物）を一つに見て meshopt で減らし、
//   残った面は元の頂点の番号へ戻す（継ぎ目の向こうの頂点を使う面は、元の面にあった頂点の組へ寄せる）。継ぎ目に縛られないので輪郭を保ったまま面が減る
function weldFar(S, ratio, err, flags = ['ErrorAbsolute']) {
  if (!MOPT_OK.on) return null;
  const geo = S.geo, P = geo.attributes.position, ix = geo.index;
  if (!P || !ix || ix.count < 900) return null;
  const n = P.count, rep = new Uint32Array(n), km = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); let r = km.get(k); if (r === undefined) { r = i; km.set(k, i); } rep[i] = r; }
  const I = ix.array, W = new Uint32Array(I.length);
  for (let t = 0; t < I.length; t++) W[t] = rep[I[t]];
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); }
  let J = null;
  try { [J] = MOPT.simplify(W, pos, 3, Math.floor(I.length / 3 * ratio) * 3, err, flags); } catch (e) { return null; }
  if (!J || J.length < 3 || J.length > I.length * 0.92) return null;
  // 元の頂点へ戻す：面の頂点（代表）ごとに、元の面でその代表を使っていた元の頂点の一つ（最初に見た物）を使う
  const back = new Int32Array(n).fill(-1);
  for (let t = 0; t < I.length; t++) { const r = rep[I[t]]; if (back[r] < 0) back[r] = I[t]; }
  const out = new (n > 65535 ? Uint32Array : Uint16Array)(J.length);
  for (let t = 0; t < J.length; t++) out[t] = back[J[t]] >= 0 ? back[J[t]] : J[t];
  return dropBridges(geo, out);
}
VAT.f3weld = (ratio, err, flags) => [...shapes.values(), ...topo.values()].filter((S) => S.geo?.index && S.geo.attributes.skinIndex && !S.geo.attributes.position._gpuRef).map((S) => { const J = weldFar(S, ratio, err, flags); return [S.geo.index.count / 3, J ? J.length / 3 : null]; });
VAT.f3sloppy = (ratio, err) => [...shapes.values(), ...topo.values()].filter((S) => S.geo?.index && S.geo.attributes.skinIndex && !S.geo.attributes.position._gpuRef).map((S) => { const J = sloppyFar(S, ratio, err); return [S.geo.index.count / 3, J ? J.length / 3 : null]; });
VAT.f3probe = (err, ratio, o) => [...shapes.values(), ...topo.values()].filter((S) => S.geo?.index && S.geo.attributes.skinIndex && !S.geo.attributes.position._gpuRef).map((S) => { const J = moptFar(S, err, ratio, o); return [S.geo.index.count / 3, J ? J.length / 3 : null]; });
// K153 前後の写真：同じコマで遠い形の面の並びだけを替える。o＝null で今の形へ戻す・{ old: true } で前（骨の境を留める）・ほかは試しの値
VAT.k153ab = (o, ratio = 0.4, err = VAT.moptFar) => {
  for (const S of [...shapes.values(), ...topo.values()]) {
    if (!S.far) continue;
    S.far.ixNow = S.far.ixNow || S.far.geo.index;
    let ix = S.far.ixNow;
    if (o) { const J = o.old ? S.lockB && moptLighten(S.geo, S.lockB, err, ratio) : moptFar(S, err, ratio, { ...FAR_O, ...o }); if (J) ix = new THREE.BufferAttribute(J, 1); }
    S.far.geo.setIndex(ix); if (S.far.mesh) S.far.mesh.geometry.setIndex(ix);
  }
  return VAT.triList();
};
function lighten(S, target, key) {
  const ix = S.geo.index, pos = S.geo.attributes.position;
  if (!target || !ix || ix.count / 3 <= target * 1.15) return;
  const { P, U, I } = geoArrays(S.geo);
  simplifyAsync(P, U, I, target).then((J) => {
    if (!J || shapes.get(key) !== S) return;
    J = dropBridges(S.geo, J);
    const attr = new THREE.BufferAttribute(pos.count > 65535 ? J : Uint16Array.from(J), 1);
    S.fullIndex = S.geo.index; S.geo.setIndex(attr);   // fullIndex：前と比べる写真の時だけ使う
    if (S.mesh) S.mesh.geometry.setIndex(attr);
    VAT.stat.lightened = (VAT.stat.lightened || 0) + 1;
  });
}
// 0〜1 の正規化した色を 8 bit の整数三つから一つの浮動小数へ
const pack3 = (a, i) => {
  const r = Math.round(Math.min(1, Math.max(0, a.getX(i))) * 255), g = Math.round(Math.min(1, Math.max(0, a.getY(i))) * 255), b = Math.round(Math.min(1, Math.max(0, a.getZ(i))) * 255);
  return r * 65536 + g * 256 + b;
};
// 12/12 クラウドわ（重さ全戦・作り捨て）：pack3 は頂点ごとに getX・getY・getZ を六回呼び、関ヶ原 40〜100秒で pack3 36KB/歩・getX/Y/Z 計 56KB/歩の数の箱を作り捨てていた。
//   平らな属性（交互の詰めでない）は配列を直に読み、正規化は three と同じ denormalize で戻す（答えは同じ）。?k1212p3=0 で前
const K1212P3 = !/[?&]k1212p3=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '');
const c8 = (A, j, nm) => { let v = A[j]; if (nm) v = THREE.MathUtils.denormalize(v, A); return Math.round(Math.min(1, Math.max(0, v)) * 255); };
const pack3A = (A, s, nm, i) => { const j = i * s; return c8(A, j, nm) * 65536 + c8(A, j + 1, nm) * 256 + c8(A, j + 2, nm); };
const flatAttr = (a) => K1212P3 && a && !a.isInterleavedBufferAttribute && a.array && a.itemSize >= 3;
// 骨の重みを VAT の決まり（骨二本・重みの和 1・番号は得物の骨より前）にそろえる。
//   重みが三本目以降に残る・和が 1 に足りない・番号が骨の絵の外、のどれでも頂点が原点へ縮み、黒い細長い三角が飛び出していた（11/1）
// 11/2 1.6.5：番号と重みを 32 bit の数（一頂点 32 byte）で持たず、番号は 8 bit（骨は 256 本より少ない）、重みは 8 bit の 0〜1 で持つ（一頂点 8 byte）。
//   この直しの入った取り込み（76c775f094）から iPhone の設楽原の5分が落ちるようになった分の記憶を減らす
const SI_T = WPN < 256 ? Uint8Array : Uint16Array;
function cleanSkin(geo, SI, SW) {
  const n = SI.count, si = new SI_T(n * 4), sw = new Float32Array(n * 4);
  const fb = Math.max(0, ALLB.indexOf('Spine1'));
  let bad = 0;
  for (let i = 0; i < n; i++) {
    let b0 = -1, w0 = 0, b1 = -1, w1 = 0;
    for (let k = 0; k < 4; k++) {
      const b = SI.getComponent(i, k), w = SW ? SW.getComponent(i, k) : (k ? 0 : 1);
      if (!(w > 0) || !(b >= 0) || b >= WPN) { if (w > 1e-4) bad++; continue; }
      if (b === b0) { w0 += w; continue; }
      if (b === b1) { w1 += w; continue; }
      if (w > w0) { b1 = b0; w1 = w0; b0 = b; w0 = w; } else if (w > w1) { b1 = b; w1 = w; }
    }
    if (b0 < 0) { b0 = i > 0 ? si[(i - 1) * 4] : fb; w0 = 1; bad++; }
    if (b1 < 0) { b1 = b0; w1 = 0; }
    const t = w0 + w1;
    si[i * 4] = b0; si[i * 4 + 1] = b1; sw[i * 4] = w0 / t; sw[i * 4 + 1] = w1 / t;
  }
  if (bad) VAT.stat.skinFixed = (VAT.stat.skinFixed || 0) + bad;
  const sw8 = new Uint8Array(n * 4);
  for (let i = 0; i < n * 4; i += 4) { const a = Math.round(sw[i] * 255); sw8[i] = a; sw8[i + 1] = sw[i + 1] > 0 ? 255 - a : 0; }   // 二つの和を 255 にそろえる
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw8, 4, true));
}
// 束の形 g を、形の束（形ごとに一つ）と色の置き場（姿ごと）へ入れる
const VAT_KEEP = !/[?&]vatkeep=0(&|$)/.test(qs);
function addShape(g, near = false, only = false) {
  if (!g || !g.index || !g.attributes.position.count || !g.attributes.skinIndex || !g.attributes.color) return null;
  const sk = g.userData.shapeKey || g.uuid;
  let S = shapes.get(sk);
  if (!S) {
    // 形の配列は自分の物に写す（束の形の表が掃除で手放しても、こちらは残る）
    const geo = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) {
      const a = g.attributes[k];
      if (a) geo.setAttribute(k, new THREE.BufferAttribute(a.array.slice(), a.itemSize, a.normalized));
    }
    cleanSkin(geo, g.attributes.skinIndex, g.attributes.skinWeight);
    geo.setIndex(new THREE.BufferAttribute(g.index.array.slice(), 1));
    // 12/12 改修01（docs/specs/perf_audit_1211.md 5 章・kaito2 毎時二）：束の兵の元の形のうち大きい物（位置・法線・uv が 64KB 以上＝携帯で送った後に手放す物）は、
    //   戦の中で遠い形（farOf の moptFar）を初めて作る時に GPU から読み戻していた（天王寺 150 秒で一つの形 8166 頂点＝位置 98・法線 98・uv 65KB）。
    //   この三つだけ手放さない印を付ける（小さい形は元から手放していない）。?vatkeep=0 で前の通り
    if (VAT_KEEP) {
      for (const k of ['position', 'normal', 'uv']) {
        const a = geo.attributes[k];
        if (a && a.array.byteLength >= 65536) { a.keepCpu = true; VAT.stat.keepKB = (VAT.stat.keepKB || 0) + Math.round(a.array.byteLength / 1024); }
      }
    }
    const L737 = K737 && MOPT_OK.on ? moptLocks(geo) : null;
    const J737 = L737 && moptLighten(geo, L737, near ? VAT.moptNear : VAT.moptMid, 0, moptCols(g, geo.attributes.position.count));
    let full737 = null;
    if (J737) { full737 = geo.index; geo.setIndex(new THREE.BufferAttribute(J737, 1)); }
    S = newBatch(geo, faceMat(false, g.userData.faceTex, g.userData.f81aux)); geo.userData.faceTex = g.userData.faceTex;
    if (full737) S.fullIndex = full737;
    if (L737) S.lockB = L737;
    shapes.set(sk, S); VAT.stat.shapes++;
    lighten(S, near ? VAT.triNear : VAT.triFar, sk);
    joinGroup(S);
  }
  if (only) return S;   // 1/01 一コマの山：形だけ先に作る（色の置き場は使わない）
  // K153：同じ形の物（k697VatGeo は家の色ごとに一つを使い回す）は、色の並びも同じ。この戦で一度数えた答えを形に覚え、頂点ごとの数え直し（一人 0.5ms ほど）を省く
  const memo = K153_LOOK && g.userData.vatMemo;
  if (memo && memo.ep === colEpoch && memo.near === near && memo.S === S) { VAT.stat.colShared = (VAT.stat.colShared || 0) + 1; return { S, base: memo.base, gen: memo.gen }; }
  if (g.userData.slim) return null;   // 12/16 K1216VG：色を手放した控えの形は答えの覚えでしか使えない（戦ごとに空けるので通らない筈の守り）
  const n = g.attributes.position.count;
  const C = g.attributes.color, C2 = g.attributes.col2 || C, M = g.attributes.mtl;
  // 10/30 夜：姿（u.look）は兵ごとに別の物なので、援軍が出るたびに同じ色の並びを足し、色の絵が 2048×1024（32MB）まで増え続けて
  //   iPhone の WebContent が落ちていた（木津川口・設楽原）。同じ形・同じ色の並びは前の場所を使い回す（見た目は同じ）
  if (colScratch.length < n * 3) colScratch = new Float32Array(n * 3 * 2);
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  const fC = flatAttr(C), fC2 = flatAttr(C2), fM = K1212P3 && M && !M.isInterleavedBufferAttribute && M.array;
  const CA = fC ? C.array : null, CS = fC ? C.itemSize : 0, CN = fC && C.normalized;
  const C2A = fC2 ? C2.array : null, C2S = fC2 ? C2.itemSize : 0, C2N = fC2 && C2.normalized;
  const MA = fM ? M.array : null, MS = fM ? M.itemSize : 0, MN = fM && M.normalized;
  for (let i = 0; i < n; i++) {
    const a = fC ? pack3A(CA, CS, CN, i) : pack3(C, i), b = fC2 ? pack3A(C2A, C2S, C2N, i) : pack3(C2, i);
    const m = !M ? 0 : fM ? (MN ? THREE.MathUtils.denormalize(MA[i * MS], MA) : MA[i * MS]) : M.getX(i);
    colScratch[i * 3] = a; colScratch[i * 3 + 1] = b; colScratch[i * 3 + 2] = m;
    const q = (a ^ (b * 31) ^ Math.round(m * 1024) * 7919) | 0;
    h1 = Math.imul(h1 ^ q, 16777619); h2 = Math.imul(h2 + q, 2246822519) ^ (h2 >>> 13);
  }
  const ck = sk + '|' + n + '|' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
  const seen = colSeen.get(ck);
  if (seen) { VAT.stat.colShared = (VAT.stat.colShared || 0) + 1; g.userData.vatMemo = { ep: colEpoch, near, S, base: seen.base, gen: seen.gen }; return { S, base: seen.base, gen: seen.gen }; }
  if (colUsed + n > colRows * CW) {
    let r = colRows; while (colUsed + n > r * CW) r *= 2;
    // 携帯は色の絵を 1024×512（8MB）までにする。越えた姿は軽い兵の束のまま描く（記憶が時間で増え続けない）
    if (MEM_TIGHT && r > COL_MAX_TIGHT) { VAT.stat.colFull = (VAT.stat.colFull || 0) + 1; return null; }
    if (r > 1024) throw new Error('色の置き場があふれる');
    growCol(r);
  }
  const base = colUsed; colUsed += n;
  for (let i = 0; i < n; i++) {
    const o = (base + i) * 4;
    colData[o] = colScratch[i * 3]; colData[o + 1] = colScratch[i * 3 + 1]; colData[o + 2] = colScratch[i * 3 + 2]; colData[o + 3] = 0;
  }
  COLUP.dirty = true;
  colSeen.set(ck, { base, gen: COLUP.gen + 1 });
  VAT.stat.colRows = colRows;
  g.userData.vatMemo = { ep: colEpoch, near, S, base, gen: COLUP.gen + 1 };
  return { S, base, gen: COLUP.gen + 1 };
}
let colEpoch = 1;   // 色の置き場を空けるたびに進める（vatReset）
const BUILD = { n: 1e9, grew: false, left: 0, t0: 0, ms: MEM_TIGHT ? 1.5 : 2.5 };
const F44VPRE = typeof location !== 'undefined' && /[?&]f44vpre=1(&|$)/.test(location.search);   // 12/12 F44：姿の先作り（下の vatSelect）
let vpreAt = 0;
const K153_LOOK = !/[?&]k153look=0(&|$)/.test(qs);
// 色の絵の送り直しは一度に全部を送るので、十五コマに一度にまとめる（新しい姿は送った後から描く）
const COLUP = { dirty: false, gen: 0, at: -99 };
const nearQ = [];
// 12/18 kaito 姉川（anegawa_bug_1218・弱い作りのパソコン）：手前の足軽の体が角ばっていた。束の兵（K697 の 3D の形）の近い段（12,000 三角）を
//   記憶の狭い作り（MEM_TIGHT）では一度も作らず、目の前の兵も中の段のまま描いていた。触れない端末（パソコン）だけ、10m 内に来た姿から
//   近い段を後のコマで一つずつ作る（nearCap 10 姿まで・出来るまでは中の段）。携帯・タブレットは前のまま（記憶・重さ）。?k1218vn=0 で前
const K1218VN = MEM_TIGHT && !/[?&]k1218vn=0(&|$)/.test(qs) && typeof navigator !== 'undefined' && !(navigator.maxTouchPoints > 1) && !/iPhone|iPad|Android/.test(navigator.userAgent);
// 近い形は後のコマで一つずつ作る（出来るまでは遠い形）
// K1219NS（12/19 kaito 姉川「近くの兵が 5m ほどでは変で、1m まで寄るとまともに替わる」）：一人称で同じ備へ 8・5・4m と寄ると、束の兵のうち数人が黒く引き伸ばされた塊に崩れ、
//   3m の内で骨の人へ替わると直った（?k1213np=0・?vatnear=0 では塊が出ない）。戦の中で近い形を作る所が、K697 の 3D の形を持たない姿（旗持ちなど）に
//   コードで組む古い部品の全身（lookParts→crowdGeometry）を焼いた骨へ載せていた。K697 の形（rec.k6n）の時だけ近い形を作り、ほかは遠い形のまま描く。?k1219ns=0 で前
const K1219NS = !/[?&]k1219ns=0(&|$)/.test(qs);
function nearStep() {
  const rec = nearQ.shift();
  if (!rec) return;
  if (K1219NS && !rec.k6n) return;
  try {
    if (rec.k6n) { const gn = k697VatGeo(rec.k6n.tint, PLAIN_UV, 0, rec.k6n.KK), near = gn ? addShape(gn, true) : null; vgeoSlim(gn); if (near) { rec.nS = near.S; rec.nB = near.base; rec.ngen = near.gen; } rec.k6n = null; return; }
    const P = nearArmorParts(lookParts(rec.look)); P.look.sohei = !!rec.sohei;
    const near = addShape(crowdGeometry(P, P.look, null, true, true), true);
    if (near) { rec.nS = near.S; rec.nB = near.base; rec.ngen = near.gen; }
  } catch (e) { VAT.stat.fails++; VAT.stat.err = String(e.message || e).slice(0, 80); }
}
// 姿ごとの形：15m の内は近い部品の全身（骨の人の近い形と同じ部品）、その先は遠い部品の全身（骨の人の遠い形と同じ）
function lookOf(u) {
  const L0 = u.look;
  if (looks.has(L0)) return looks.get(L0);
  if (f81Kosode(u) && !K697T.ready && !K697T.err) { konidaOf(u); if (!(K1225KW === 2 && f81NotT(u))) return undefined; }   // F81：小袖の男の体が読めるまで待つ（?k1225kw=2 の時だけ、その体を使わない種類の人は待たない）
  // 12/11 F51：小荷駄・人夫は小袖の男の体（K697T）の中の段を束の形に（色は近い人と同じ zaTint）
  if (konidaOf(u)) {
    // 足軽・侍の体（K697・新しい具足）が読めるまで待つ＝小荷駄の姿だけ先に出来ると、束の色の絵の送り（vatDraw の COLUP）が一度先に走り、
    //   後から出来る足軽たちの姿が次の送り（15 コマ後）まで束に載れなかった（F11 の照らしの道具：入の流しで束の兵 555 → 4）。同じ回に作って同じ送りに載せる
    if (K697_ON.on && !K697.ready && !K697.err) return undefined;
    if (K7_ON && A6_WAIT && !K705.ready && !K705.err) return undefined;
    if (BUILD.left <= 0 && !(K153_LOOK && BUILD.t0 && performance.now() - BUILD.t0 < BUILD.ms) && !(FRESH_U && FRESH_U.look === L0)) return undefined;
    if (K0101Y && BUILD.grew) return undefined;   // 1/01 一コマの山：人夫の組を一度に出したコマでは束の形を作らず、次のコマから一つずつ（前も二人目からは次のコマだった）
    const g = k697TVatGeo(zaTint(u, konidaLook(L0)), PLAIN_UV, 1);
    if (!g) return undefined;
    BUILD.left--;
    let rec = null;
    try { const far = addShape(g); vgeoSlim(g); if (far) { rec = { shape: far.S, colBase: far.base, nshape: far.S, ncolBase: far.base, look: humanLook(L0), nq: true, gen: far.gen, sohei: false, k697: true, kk: 't' }; VAT.stat.looks++; VAT.stat.konida = (VAT.stat.konida || 0) + 1; } }
    catch (e) { rec = null; VAT.stat.fails++; VAT.stat.err = String(e.message || e).slice(0, 80); }
    looks.set(L0, rec);
    return rec;
  }
  const ck = L0 && typeof L0 === 'object' && !(typeof window !== 'undefined' && window.__apx?.nolookc) ? ((u.type === 'ashigaru' || K697_ON.gun && (u.type === 'gun' || u.type === 'bow')) && K697_ON.on ? 'k6|' : u.type === 'samurai' && K697_ON.sam ? 'k6s|' : '') + lookKey(L0) : null;   // x_nolookc：前と比べる時だけ切る
  if (ck && looksC.has(ck)) { const r = looksC.get(ck); looks.set(L0, r); return r; }
  // 新しい姿の形づくりは一コマに一つまで（束ねる形を作る重さを散らす）
  // K153（12/04 kaito「角ばった古い作りの兵」）：戦の始めの数秒、近くの足軽 60〜70 人が古い部品の体（箱の人形）のまま見えていた（設楽原 2秒 73人・4秒 34人）。
  //   訳は一コマ一つの決まり。足軽・侍の姿は形（三つほど）も色の並びも殆ど使い回しで、一つ 0.2ms ほど。一つ目の後も、そのコマに使った時間が枠（BUILD.ms）の内なら続けて作る。?k153look=0 で前
  if (BUILD.left <= 0 && !(K153_LOOK && BUILD.t0 && performance.now() - BUILD.t0 < BUILD.ms) && !(FRESH_U && FRESH_U.look === L0)) return undefined;
  // K697 手順1：足軽は骨入りの本物の人の中の段（3,000 三角）を同じ焼いた骨で（k697_body.js k697VatGeo）。読めるまで・型が出来るまでは待つ
  const k6s = (() => { try { return k697SWant(u, humanLook(L0)); } catch (e) { return false; } })();   // 手順2：名の無い徒歩の侍
  const k6 = k6s || (() => { try { return k697Want(u, humanLook(L0)); } catch (e) { return false; } })();
  let KK = k6s ? K697S : K697;
  // youken A6/H2（12/03 クラウド Sanae）：新しい具足（K705 の読みの後に kacchu2 の七種）が読める前に束の形を作ると、前の K697 の形で作られ looksC に残り、
  //   戦の終わりまで前の形と新しい形が混ざった（姉川・設楽原）。読めるまで（読めずに止まった時は前の形で）待つ。?a6=0 で前
  if (k6 && K7_ON && A6_WAIT && !K705.ready && !K705.err) return undefined;
  if (k6 && K7_ON) { const k7 = k2VatK(k6s ? 'taisho' : k7Kind(u, humanLook(L0)), K705, F63LEAKV ? (k6s ? f63SamSpec : f63AshiSpec) : k6s ? (T) => k705SamSpec(T, null) : (T) => k7AshiSpec(T, null)); if (k7) KK = k7; }
  if (k6) {
    if (K0101Y && BUILD.grew && !(FRESH_U && FRESH_U.look === L0)) return undefined;   // 1/01 一コマの山：組を一度に出したコマでは作らず次のコマから（前も二つ目の姿からは次のコマ）
    const tb = performance.now();
    const g = k697VatGeo(soldierTint(L0), PLAIN_UV, 1, KK);
    if (!g) return undefined;
    BUILD.left--;
    let rec = null;
    try { const far = addShape(g); vgeoSlim(g); if (far) {
      // パソコンは 15m 内の束を近い段（12,000 三角）で（中の段は寄ると粗い）。携帯は中の段のまま（束の三角を増やさない）
      //   K1218VN：読み込みの間（dt 0）に出来る姿は、その場で近い段も作る（戦の中で作るとそのコマが太る）。戦の中で出来た姿は後のコマで（nearStep）
      const k18 = K1218VN && VAT.nearShape && BUILD.load && VAT.nearN < VAT.nearCap;
      const gn = (!MEM_TIGHT || k18) && VAT.nearShape ? k697VatGeo(soldierTint(L0), PLAIN_UV, 0, KK) : f81Mix() && KK.faceBox ? k697VatGeo(soldierTint(L0), PLAIN_UV, 1, KK, true) : null, near = gn ? addShape(gn, true) : null; vgeoSlim(gn);
      if (k18 && near) VAT.nearN++;
      rec = { shape: far.S, colBase: far.base, nshape: near ? near.S : far.S, ncolBase: near ? near.base : far.base, look: humanLook(L0), nq: !(K1218VN && VAT.nearShape && !near), k6n: K1218VN && VAT.nearShape && !near ? { tint: soldierTint(L0), KK } : null, gen: near ? Math.max(far.gen, near.gen) : far.gen, sohei: false, k697: true, kk: KK.vkey || (KK === K697S ? 's' : 'a') }; VAT.stat.looks++; VAT.stat.k697 = (VAT.stat.k697 || 0) + 1; } }
    catch (e) { rec = null; VAT.stat.fails++; VAT.stat.err = String(e.message || e).slice(0, 80); }
    looks.set(L0, rec); if (ck) looksC.set(ck, rec);
    VAT.stat.lookMs = (VAT.stat.lookMs || 0) + performance.now() - tb; VAT.stat.lookN = (VAT.stat.lookN || 0) + 1;   // K153 測り：姿ひとつの形づくりの時間
    return rec;
  }
  if (K697_ON.on && !K697.ready && !K697.err && (u.type === 'ashigaru' || K697_ON.gun && (u.type === 'gun' || u.type === 'bow'))) return undefined;
  if (K697_ON.sam && !K697S.ready && !K697S.err && u.type === 'samurai' && !u.mounted) return undefined;   // 侍の形が読めるまで待つ   // 足軽の形が読めるまでは今の形を作らない（作ると戦の終わりまで今の形のまま）
  BUILD.left--;
  let rec = null;
  try {
    const look = humanLook(L0);
    // 11/18 K365 僧兵（比叡山・長島）も束ねた形で：骨の人の枠から溢れた僧兵が古い人形の体のまま立っていた。
    //   僧兵は MakeHuman の体を使わず、骨の人と同じ衣・袈裟・裹頭の部品（soheiBody）で全身を作る
    const sohei = isSohei(L0);
    if (!look.nanban && !look.hero && (!look.kosode || sohei)) {
      const Plo = lookParts(look, false);
      if (sohei) Plo.look.sohei = true;
      const far = addShape(crowdGeometry(Plo, Plo.look, null, true, true));
      if (far) {
        rec = { shape: far.S, colBase: far.base, nshape: far.S, ncolBase: far.base, look, nq: false, gen: far.gen, sohei };
        VAT.stat.looks++;
      }
    }
  } catch (e) { rec = null; VAT.stat.fails++; VAT.stat.err = String(e.message || e).slice(0, 80); }
  looks.set(L0, rec); if (ck) looksC.set(ck, rec);
  return rec;
}
// 得物の形：得物の根（u.wpn）の座標に、見えている兵の材質の部品をまとめる
const _wm = new THREE.Matrix4(), _wi = new THREE.Matrix4();
// K582③（12/06 iMac k744-mure・1.11 重さ）：VAT の選び（vatSelect）は兵ごと毎コマ、得物の鍵と骨組みの鍵の字を繋ぎ直していた（桶狭間 250人で一コマ数百の字を作って捨てる）。
//   鍵の元（得物の形・遠い形・得物の種類・利き手・K697 の体）が前と同じなら、前に作った字をそのまま返す（返す字は前と同じ）。?k582vk=0 で前の通り
const K582VK = !/[?&]k582vk=0(&|$)/.test(qs);
function wpnKeyOf0(u) { return u.wpn && u.wpn.geometry ? u.wpn.geometry.uuid + '|' + (u.wpn.userData.lod ? u.wpn.userData.lod[1].uuid : '') : null; }
function wpnKeyOf(u) {
  const w = u.wpn;
  if (!K582VK || globalThis.__k582vkOff || !w || !w.geometry) return wpnKeyOf0(u);
  const g = w.geometry, l = w.userData.lod ? w.userData.lod[1] : null, m = w._vwk;
  if (m && m[0] === g && m[1] === l) return m[2];
  const k = wpnKeyOf0(u); w._vwk = [g, l, k]; return k;
}
// 12/19 クラウド F51（1.11「近づくと消える兵」・武田 高遠 d14：本人の 6m 内の敵の槍足軽が部品の体〔角ばった人形〕で 162 コマ・訳は得物の束の形が無い wX）：
//   得物の束の形は、その形（uuid）の兵が初めて束に載る時に一度だけ作り、作れなければ「無し」を覚えて、同じ形の得物の兵は皆ずっと束に載れない。
//   塀に取り付く兵が地面に置いた槍（userData.groundSpear・材質が共通の物でない）で初めて作ると、何も拾えず「無し」が残り、
//   同じ形の槍を手に持つ兵まで束に載れず、骨の枠が埋まると本人のすぐ前でも部品の体で写った（高遠「大手の塀際に取り付く先手」）。
//   地面に置いた槍・薄く描いている槍で何も拾えなかった時は「無し」を覚えない（その兵は今までどおり束の外。手に持つ兵が来た時に作る）。?f51wx=1 で入（既定 切）
const F51WX = /[?&]f51wx=1(&|$)/.test(qs);
// 12/19 F08（1.11 遠くの角ばった兵・島津 沖田畷・?f08mizu=1・既定は切）：沼・川の戦では、水に浸かる兵の得物の材質が水の写し（water_body.js・userData.waterSource＝MAT）に替わる。
//   得物の束の形を作る所は MAT と batchAs しか拾わず、浸かった兵で初めて作ると何も拾えずに「無し」を覚え、同じ形の得物（弓）の兵は皆ずっと束に載れなかった。
//   骨の枠を近い兵へ譲った弓衆が 32〜60m で部品の体（角ばった人形）のまま立った（沖田畷 38〜60 秒・一コマ 1〜3 人）。水の写しも元の MAT と同じに拾う（形・色・頂点は同じ物を読む）
const F08MIZU = /[?&]f08(mizu|kaku)=1(&|$)/.test(qs);
// 12/23 F12（1.11 遠くの角ばった兵・F08 の手伝い 37 戦の残り・今川 薩埵 i14 121〜129 秒の徒歩の騎馬武者 31〜34m・?f08kaku に入れる・?f12wx=1 でも入・既定は切）：
//   束に載れる（eligible）・骨組みも姿も焼けているのに、得物の束の形を初めて作った時に何も拾えず「無し」を覚えると、同じ形の得物の兵は皆ずっと束に載れず、
//   骨の枠を譲った間は部品の体（角ばった人形）で写った（F51 の ?f51wx の型の残り。拾えなかった訳を問わず）。何も拾えなかった時は「無し」を覚えず、二秒（120 コマ）後に別の兵でもう一度作る
const F12WX = /[?&](f08kaku|f12wx)=1(&|$)/.test(qs);
const WXT = new Map();
function wpnOf(u) {
  const k = wpnKeyOf(u);
  if (!k) return null;
  if (wpns.has(k)) return wpns.get(k);
  if ((F12WX || globalThis.__f08kakuAB) && WXT.get(k) > frame) return null;
  let rec = null;
  try {
    const w = u.wpn, list = [];
    w.updateMatrixWorld(true);
    _wi.copy(w.matrixWorld).invert();
    const add = (o, geo) => {
      const A = geo.attributes;
      if (!A.position || !A.color || !A.mtl) return;
      const g = new THREE.BufferGeometry();
      _wm.multiplyMatrices(_wi, o.matrixWorld);
      const n = A.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2), C = new Float32Array(n * 3), C2 = new Float32Array(n * 3), MT = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        P[i * 3] = A.position.getX(i); P[i * 3 + 1] = A.position.getY(i); P[i * 3 + 2] = A.position.getZ(i);
        if (A.normal) { N[i * 3] = A.normal.getX(i); N[i * 3 + 1] = A.normal.getY(i); N[i * 3 + 2] = A.normal.getZ(i); }
        if (A.uv) { UV[i * 2] = A.uv.getX(i); UV[i * 2 + 1] = A.uv.getY(i); }
        C[i * 3] = A.color.getX(i); C[i * 3 + 1] = A.color.getY(i); C[i * 3 + 2] = A.color.getZ(i);
        const c2 = A.col2 || A.color;
        C2[i * 3] = c2.getX(i); C2[i * 3 + 1] = c2.getY(i); C2[i * 3 + 2] = c2.getZ(i);
        MT[i] = A.mtl.getX(i);
      }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      g.setAttribute('col2', new THREE.BufferAttribute(C2, 3)); g.setAttribute('mtl', new THREE.BufferAttribute(MT, 1));
      const ix = geo.index ? Array.from(geo.index.array) : Array.from({ length: n }, (_, i) => i);
      g.setIndex(ix);
      g.applyMatrix4(_wm);
      list.push(g);
    };
    const walk = (o, top) => {
      if (!o.visible && !top) return;
      if (o.isMesh && o.material === MAT || o.isMesh && o.material?.userData?.batchAs === MAT || (F08MIZU || globalThis.__f08kakuAB) && o.isMesh && o.material?.userData?.waterSource === MAT) {
        const L = o.userData.lod;
        add(o, L ? L[1] : o.geometry);
      }
      for (const c of o.children) walk(c, false);
    };
    walk(w, true);
    if (F51WX && !list.length && w.material !== MAT && (w.userData.groundSpear || u.wpnFaded || w.material?.userData?.faded)) return null;
    if ((F12WX || globalThis.__f08kakuAB) && !list.length) { WXT.set(k, frame + 120); return null; }
    if (list.length) {
      const merged = list.length === 1 ? list[0] : mergeAll(list);
      if (merged) { rec = newBatch(merged, MAT_WPN); }
    }
  } catch (e) { rec = null; VAT.stat.fails++; VAT.stat.err = String(e.message || e).slice(0, 80); }
  wpns.set(k, rec);
  return rec;
}
function mergeAll(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const out = new THREE.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['col2', 3], ['mtl', 1]]) {
    const A = new Float32Array(nv * s); let o = 0;
    for (const g of list) { A.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(A, s));
  }
  const I = new Uint32Array(ni); let o = 0, base = 0;
  for (const g of list) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[o++] = ix[i] + base; base += g.attributes.position.count; }
  out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}

// ---- 焼く（場面の外の作り物の兵と人で、動きの組ごとに一度だけ） ----
const rigs = new Map();   // 得物の組の鍵 → { key, src, u, clips, done, failed }
const RIG = { h: null, build: null, look: null, owner: null, pre: false, preSrc: null };
// 12/24 F51（?f51leak=1 の時だけ）：支度の間に作り物の人を焼き終えないまま戦が始まると、RIG.preSrc（前の戦の兵）が次の戦の支度まで残り、組の onArrive から前の戦（Battle）が
//   題へ戻った後も丸ごと残った（旗の全部入り・携帯の道で時々・写しの根からの道はこの一本）。戦の片付けで忘れる（次の戦の支度で兵を選び直すのと同じ）
if (!/[?&]f51leak=0(&|$)/.test(qs)) (globalThis.__f51leakHooks ||= []).push(() => { RIG.preSrc = null; });
const K1213RIG = !/[?&]k1213rig=0(&|$)/.test(qs);
// 動きの組は得物の種類だけで分ける（槍の長さ・兵の種類の違いは骨の動きにほとんど出ない。焼く数を減らす）
// 12/05 クラウドさ（kaito 12/04 zombie_toku_mikatagahara「近づかないとゾンビのような兵」）：新しい体（K697・K705・kacchu7）の中景の形は、頂点を骨ごとに
//   K697 の骨の座標から見本（MakeHuman）の骨の立ち姿へ写して作る（k697_body.js vatBase）。焼く作り物の人は見本の骨の長さのままだったので、首が 17cm ほど
//   縮んで頭が胴へ沈み（陣笠が胴の上に載り顔が無い）、腕の長さも違って手が柄から離れ、腕を上げて固まった姿に見えた（8〜40m の兵の全部）。
//   新しい体の兵は別の組で焼き、焼く人の骨の位置を近い人と同じ K697 の比にする（近い人の dressK697・k705 と同じ。k697Pose が毎コマ戻す）。?vk6=0 で前
// 12/11 クラウド F51（1.11 遠くの角ばった兵）：小荷駄・人夫（type porter）は束（VAT）に載らない決まりで、骨の人の枠（携帯 十二〜十六）から外れると
//   前の部品の体（黒い箱の人形）で写った（設楽原の進軍の序：本人の 28〜30m 後ろの小荷駄 4 人・序が明けた直後に 2〜4 人）。枠の順を上げても枠は騎馬・旗持ち・武将で埋まり回らなかった。
//   近い人が小袖の男の体（K697T・k697_body.js）になる人夫だけ、同じ体の中の段を束の形にして焼いた動きで描く（形・色は近い人と同じ決め。荷は兵の根の子でそのまま負う）。
//   名のある人・女・僧兵・被衣・馬上は今までどおり。?f51konida=0 で前
const F51KONIDA = !/[?&]f51konida=0(&|$)/.test(qs);
// 12/12 クラウド F51（1.11 遠くの角ばった兵・戦の途中）：馬を失って徒歩になった騎馬武者（type samurai・馬具の印 u.riderModel が残る）は束（VAT）に載らない決まりで、
//   骨の枠を譲る（K153）と部品の体（角ばった人形）で写った（長久手 戦の 108〜158 秒・20〜60m に 1〜6 人）。徒歩の間は鐙も手綱も隠れていて（units_model.js poseArms）、
//   近い人の体は並の徒歩の侍と同じ形（k697SWant 手順3）なので、徒歩の間だけ並の侍と同じ束で描く。馬へ戻れば（mounted・horse）今までどおり束から外れる。
//   長久手（自動の遊び手・200 秒）：部品の体の出たコマ 前 20・25・9・18 → 後 3・1（残りは倒れた者・仲間を引きずる足軽）。?f51ori=0 で前
const F51ORI = !/[?&]f51ori=0(&|$)/.test(qs);
const oriOf = (u) => F51ORI && !u.mounted && !u.horse && u.type !== 'cavalry' && !(u.riderModel.reins && u.riderModel.reins.visible);
// 12/12 クラウド F51（1.11 遠くの角ばった兵・徳川 上田）：塀の内に置かれた騎馬の兵（units.js 1350 の interiorHold・walledIn＝馬を付けない）は
//   u.type が cavalry のまま徒歩で、馬具の印（riderModel）も無い。束は型 cavalry を断るので、骨の枠を譲ると部品の体（角ばった人形）で写った
//   （上田 戦の 71〜78 秒・32〜60m に一人）。近い人の体は並の徒歩の侍と同じ形（k697_body.js k697SWant 手順3）なので、徒歩の間だけ並の侍と同じ束で描く。
//   体の形は変えない。上田（自動の遊び手）：型 cavalry の部品の体 7 回 → 0 回。全編の関所（--all）を旗入りで通して既定入りに（12/12 司令塔）。?f51kachi=0 で前
const F51KACHI = !/[?&]f51kachi=0(&|$)/.test(qs);
const kachiOf = (u) => F51KACHI && !u.mounted && !u.horse && !u.riderModel;
// 12/18 クラウド F51（1.11 遠くの角ばった兵・上杉 手取川 戦の 53 秒・46m）：鞍から落ちて地に伏せた者（u.downed・army_combat の pullOff／horseShot・二〜四秒）は束に載らない決まりで、
//   骨の枠が埋まっていると伏せている間だけ部品の体（角ばった人形）で写った。伏せる動き（army_anim.js の根の回し・ずり落ち）は根の行列に入っていて、束もその行列で描くので、
//   伏せる間も束のまま描く（倒れ方・位置・長さは同じ。体が人形から束の具足に替わるだけ）。町の伏せ（town3d の downed=true）は対象外。?f51down=1 で入（既定 切）
// 12/19 F08（1.11 遠くの角ばった兵・F24 の伊達・毛利・もしも 14 戦の元＝鞍から落ちて伏せた騎馬武者・馬を降りた騎馬・沼の弓衆）：?f08kaku=1（既定は切）一つで、
//   同じ型の描きの直し ?f51down・?f15naka・?f08mizu をまとめて入れる（降りた騎馬 ?f15kiba は F15 の ?f15kaku の持ち分）（門と関所を一つの旗で通すため。形・色・数・動きは変えない）。__f08kakuAB は前後写真の道具だけが立てる
const F08KAKU = /[?&]f08kaku=1(&|$)/.test(qs);
const F51PRE0 = /[?&]f51pre0=1(&|$)/.test(qs);   // 12/28 F51 ?f51pre0=1：道具だけ（?f08kaku の中で姿の先焼き f08Preseed だけ外し、戦の進みの割れの元を照らす）   // 12/27 F08：globalThis.__f08kakuAB は同じコマの前後の道具だけが立てる（?f08kaku の中の旗を全部、URL の旗と OR で入れる・既定は切）
const F51DOWN = F08KAKU || /[?&]f51down=1(&|$)/.test(qs);
const downOf = (u) => (F51DOWN || globalThis.__f08kakuAB) && typeof u.downed === 'object';
// 近い人（humans_runtime.js の人づくり）と同じ姿の決め（小袖の色などの既定を埋めた物）
// 1/01 一コマの山（全戦共通・?k0101y=0 で前）：姿（look）だけ要るのに、部品の形を二十ほど作って捨てていた（途中で出る人夫の一コマで 50ms）。
//   nearArmorParts は部品の形だけを替え、姿は同じ物を返すので、形を作らない lookPartsLazy の姿で足りる
const konidaLook = (L0) => { if (K0101Y) { const L = lookPartsLazy(humanLook(L0)).look; L.sohei = isSohei(L0); return L; } const L = nearArmorParts(lookParts(humanLook(L0))).look; L.sohei = isSohei(L0); return L; };
// 12/23 F81（1.11 平たい顔・?f81kao=1）：小袖で戦う名の無い男（長島の舟の門徒ほか）は、近い人は小袖の男の体（K697T）なのに、束では侍の具足の形を小袖の色で塗り、
//   具足の形の桃色の人形に見えた（長島・越前）。束でも小袖の男の体（小荷駄と同じ道）で描く。体が読めるまでは束の姿を作らない（侍の形を覚えてしまわない）
// K1280（12/24 kaito2 毎時二・kaito 12/21 越前「服装が変わっている時がある」）：小袖の門徒（越前の一揆 30 人：look.kosode＋僧兵の印・裹頭なし）は、近くの骨の人は
//   立つ小袖の男（K697T・薄い灰の小袖に帯）なのに、遠くの束は F81 の旗（既定は切）の陰で僧兵の墨染の衣（soheiBody）のまま＝同じ人が 20m ほどで衣から小袖へ替わって見えた
//   （docs/evidence_now/echizen_k1280/）。束も近くと同じ小袖の体を選ぶ所だけを既定で入に（人夫の束と同じ道・新しい形や絵は無し。顔の陰の掛けは F81 の旗のまま）。?k1280v=0 で前
const K1280V = typeof location === 'undefined' || !/[?&]k1280v=0(&|$)/.test(location.search);
const f81Kosode = (u) => (f81On() || K1280V) && u.type !== 'porter' && !u.name && !u.mounted && !u.isPlayer && !!(u.look && u.look.kosode);
// 12/25 Kaito perf22（K1225KW・全戦共通の重さ・?k1225kw=0 で前）：上の K1280V を既定にしてから、名の無い小袖の人（本能寺の寝間着の侍など）は、
//   小袖の男の体（K697T）が読めるまで束の姿を待つ（下の konidaOf・上の lookOf）。K697T は使う人（門徒・人夫）が居る戦でしか読み込まれないので、
//   本能寺では戦の終わりまで読めず、待つ間は毎コマ・一人ごとに姿の決め（konidaLook→lookParts＝形の表を二十ほど引き、字の鍵を作る）をやり直していた
//   （mini の iOS のシミュレータの Safari・本能寺 29 人・90 秒と 180 秒の JSC の採りで JS の 6.9〜7.4%。docs/status/perf_1211.md 12/25 夕）。
//   待つ間の姿の決めは、姿（u.look）が替わらない限り一人につき二秒に一度にする（読み込みを始める呼び k697ZWant は毎コマのまま・待つ決まりと描き方は同じ）。
//   ?k1225kw=2（既定は切・持ち主の試し用）：K697T を使わない種類（k697ZKind が K697T でない・僧兵）と分かった人は読み込みを待たせず、今までどおりの束の姿へ進める
//   （12/23 までの本能寺と同じ＝寝間着の侍 29 人が束に載る。今は束に載らず、骨の枠の外の 14 人は部品の体で写っている。遠くの姿が替わるので既定にはしていない）
const K1225KW = /[?&]k1225kw=0(&|$)/.test(qs) ? 0 : /[?&]k1225kw=2(&|$)/.test(qs) ? 2 : 1;
const f81Look = (u) => {
  const t = performance.now();
  if (u._f81L0 !== u.look || t - u._f81Lt > 2000) { let L = null; try { L = konidaLook(u.look); } catch (e) { L = null; } u._f81L = L; u._f81L0 = u.look; u._f81Lt = t; }
  return u._f81L;
};
const f81NotT = (u) => { const L = f81Look(u); if (!L) return false; try { return !(k697ZKind(u, L) === K697T && !k697Sohei(u, L)); } catch (e) { return false; } };
const konidaOf = (u) => {
  const f81 = f81Kosode(u);
  if (!(F51KONIDA && u.type === 'porter') && !f81) return false;
  if (u._f51k !== undefined) return u._f51k;
  if (f81 && !K697T.ready) {
    if (K1225KW) { const L = f81Look(u); if (L) { try { k697ZWant(u, L); } catch (e) { /* 読み込みを始めるだけ */ } } }
    else { try { k697ZWant(u, konidaLook(u.look)); } catch (e) { /* 読み込みを始めるだけ */ } }
  }
  // 体（K697T）が読めるまでは偽（ここからは読み込みを始めない＝読み込みの順は前と同じ。読み込みは humans_runtime.js が人夫の居る戦で始める）。
  //   ここで読み込みを始めると、足軽・侍の体の読み込みと重なって束の姿づくりが遅れた（F11 の照らしの道具：入の流しで束の兵 555 → 4）
  if (!K697T.ready) { if (K697T.err) u._f51k = false; return false; }
  let r = false;
  try { const L = konidaLook(u.look); r = !u.name && !u.isPlayer && !u.mounted && !u.civ && k697ZKind(u, L) === K697T && !k697Sohei(u, L) && !!k697ZWant(u, L); } catch (e) { r = false; }
  u._f51k = r;
  return r;
};
const VK6 = !/[?&]vk6=0(&|$)/.test(qs);
const k6Of = (u) => {
  if (!VK6) return false;
  if (u._vk6 !== undefined) return u._vk6;
  if (konidaOf(u)) return true;   // 12/11 F51：小荷駄の束も K697 の骨の比で焼く（覚えない＝体が読めた後に決まる）
  let r = false; try { const L = humanLook(u.look); r = !!(k697SWant(u, L) || k697Want(u, L)); } catch (e) { r = false; }
  if (K697.ready) u._vk6 = r;   // 体が読めるまでは覚えない（読めた後に新しい組へ）
  return r;
};
const rigKey0 = (u) => (u.wpnKind || u.lookWeapon || 'none') + '|' + (u.look.swordHand || '') + (k6Of(u) ? '|k6' : '');
const rigKey = (u) => {
  if (!K582VK || globalThis.__k582vkOff) return rigKey0(u);
  const a = u.wpnKind || u.lookWeapon || 'none', b = u.look.swordHand || '', c = !!k6Of(u), m = u._vrk;
  if (m && m[0] === a && m[1] === b && m[2] === c) return m[3];
  const k = a + '|' + b + (c ? '|k6' : ''); u._vrk = [a, b, c, k]; return k;
};
// 焼く人の骨の位置を K697 の比へ（on）／見本の比へ戻す（off）
function rigProp(h, on) {
  const B = h.bones;
  if (on) {
    if (h.k697T || !K697.T) return;
    const T = [], save = [];
    for (const n in K697.T) { const b = B[n]; if (b && n !== 'Hips') { save.push(b, b.position.clone()); b.position.copy(K697.T[n]); b.updateMatrix(); T.push(b, K697.T[n]); } }
    h.k697T = T; h.k697F = K697.f; h.vk6Save = save;
  } else if (h.vk6Save) {
    const S = h.vk6Save;
    for (let i = 0; i < S.length; i += 2) { S[i].position.copy(S[i + 1]); S[i].updateMatrix(); }
    h.k697T = null; h.vk6Save = null;
  }
}
const _Ri = new THREE.Matrix4(), _M = new THREE.Matrix4();
function capture(u, h, row) {
  u.mesh.updateMatrixWorld(true);
  _Ri.copy(u.mesh.matrixWorld).invert();
  const arm = h.parts.armor, sk = arm.skeleton;
  // 骨の数は読み込んだ時の並び（WPN）まで。ALLB は胴丸を読むと後から伸びる（小谷で 88→108。伸びた先を読んで焼きが全部落ち、近い兵が部品の姿で残った 10/29）
  for (let i = 0; i < WPN; i++) {
    _M.multiplyMatrices(sk.bones[i].matrixWorld, sk.boneInverses[i]).multiply(arm.bindMatrix).premultiply(_Ri);
    writeRow(row, i, _M);
  }
  // 12/05 F12（1.11 中景の浮き・刀）：歩き・駆けで落ち着いた侍は刀を鞘へ納めて得物を見えなくする（army_anim の sayaPose）。焼きは見えない刀も
  //   手の据わりに焼いたので、中景の歩く侍の手から 0.43m 離れた所に抜き身が浮いて見えた。見えない得物は大きさ 0 で焼く（近い兵と同じく見えない）。?vatsaya=0 で前
  //   鞘へ入るのは刀だけ。槍・鉄砲・弓が焼く間に見えない形でも消さない（稲葉山の「槍なしの槍足軽」の恐れを避ける・12/05 司令塔）
  if (u.wpn) { if (VSAYA && u.wpn.visible === false && (VSAYA_ALL || (u.wpnKind || u.lookWeapon) === 'sword')) _M.makeScale(0, 0, 0); else _M.multiplyMatrices(_Ri, u.wpn.matrixWorld); writeRow(row, WPN, _M); }
}
function freshState(u) {
  u.target = null; u.atk = null; u.swing = null; u.hit = null; u.poseTarget = null; u.watch = null; u.moving = 0;
  u.charging = false; u.contactBrace = 0; u.guard = 0; u.guarding = 0; u.stagger = 0; u.recoil = 0; u.strikeT = 0; u.sweepT = 0;
  u.alive = true; u.dying = false; u.death = null; u.deadT = 0; u.fall = 1; u.forceSpd = 0; u.cheer = 0; u.confused = 0;
  u.mesh.rotation.set(0, 0, 0); u.mesh.position.set(0, 0, 0); u.pos.set(0, 0, 0); u.heading = 0;
}
function makeFoe(u) {
  const f = new Unit({ type: 'ashigaru', team: 1 - (u.team || 0) });
  f.pos.set(0, 0, 2.6); f.heading = Math.PI; f.target = u; f.lookWeapon = u.lookWeapon; f.wpnKind = u.wpnKind;
  f.group = { morale: 100, units: [f] }; f.bakeFoe = true;
  return f;
}
// 一つの動きを焼く。行の並びと長さを返す
const DL = { t: 0 };   // 焼きの一コマの締め切り
const K1213A5 = !/[?&]k1213a5=0(&|$)/.test(qs);
const BAKE_REST = !/[?&]bakerest=0(&|$)/.test(qs);   // 12/04 クラウドさ：動きを焼く前ごとに骨を立ち姿へ（下の bakeClip）
function* bakeClip(army, R, name) {
  const u = R.u, h = RIG.h, F = VAT.fps;
  freshState(u);
  // 12/05 クラウド F13：倒れ（die*）を焼くと手から得物が落ち（army_anim.js dropWeapon・wpnKind 'none'）、その後に焼く動き（槍を立てた待ち・歩き・穂先を寝かせた待ち・
  //   膝つき・込め）は得物を持たない手と「得物無し」の形で焼かれていた。動きを焼く前ごとに、最初に持っていた得物を同じ手の同じ据わりへ戻す。?vatrearm=0 で前
  if (VREARM) {
    if (!u._vatWpn && u.wpn && u.wpn.parent) u._vatWpn = { w: u.wpn, par: u.wpn.parent, p: u.wpn.position.clone(), q: u.wpn.quaternion.clone(), s: u.wpn.scale.clone(), kind: u.wpnKind };
    const K = u._vatWpn;
    if (K && (u.wpn !== K.w || K.w.parent !== K.par)) {
      if (K.w.parent) K.w.parent.remove(K.w);
      // 12/05 F12（1.11 中景の浮き・司令塔の決め）：落ちた得物を拾い直すと、焼きの合間にゲームの側（地の散らかりの間引き・止める仕組み）が
      //   動かした行列が残り、倒れの後に焼く動き（込め・槍を立てた待ち・膝つき）の鉄砲・槍・弓が手から 2〜13m 離れて焼かれる回があった（島津・今川・長宗我部）。
      //   落ちた物は拾わず、同じ見た目の得物を新しく作って同じ手の同じ据わりへ持たせる。焼きの作り物が落とした物は戦場に残さない。?vatrearm2=0 で前
      if (VREARM2 && u.look) {
        const L = army && army.litter; if (L) { const i = L.indexOf(K.w); if (i >= 0) L.splice(i, 1); }
        const lk = u.look, nw = makeWeapon(lk.weapon, lk.weaponExtra || 0, lk.spear, lk.swordMount);
        if (nw.userData.rainCover) nw.userData.rainCover.visible = !!u.gunRainCover;
        K.w = nw;
      }
      K.w.position.copy(K.p); K.w.quaternion.copy(K.q); K.w.scale.copy(K.s); K.par.add(K.w);
      if (K.w.userData.ember) K.w.userData.ember.visible = true;
      u.wpn = K.w; u.dropped = null;
    }
    if (K) u.wpnKind = K.kind;
  }
  // 12/04 クラウドさ（kaito 写真 zombie_toku・ashi_umaru「近づかないとゾンビの兵」「足が地に埋まる」）：焼く作り物の人は一人を全部の動き・全部の組に使い回す。
  //   倒れる動き（dieF・dieB・dieS・dieK）で使う録った倒れ（mocapDeath）が混ぜ器に重み1で残り、後の動き・二つ目の組から先の全部に倒れかけの形が混ざって
  //   腰が 0.93→0.47m に落ちたまま焼かれ、中景の兵が全員膝まで地に沈み・片腕が頭の上に上がった（三方ヶ原 1600×900：VAT の足裏が地の下 0.39〜0.49m）。
  //   動きを焼く前ごとに骨を立ち姿（SRC.template）へ戻し、体の高さも 0 へ。?bakerest=0 で前
  if (BAKE_REST && h && SRC.template) {
    const T = SRC.template.bones;
    for (const nm in h.bones) { const b = h.bones[nm], t = T[nm]; if (!b || !t || !b.isBone) continue; b.position.copy(t.position); b.quaternion.copy(t.quaternion); b.scale.copy(t.scale); }
    h.model.position.set(0, 0, 0); h.model.rotation.set(0, 0, 0); h.fpDrop = 0; h.fpSettle = 0; h.settledY = 0; h.kneelK = 0;
    // 録った倒れ（humans_mocap.js の mocapDeath）は重み1のまま混ぜ器に残る（生き返る兵はいないので誰も下げない）。下げないと次の動きにも倒れかけの腰と腕が混ざる
    if (h.mc) { for (const k in h.mc.act) h.mc.act[k].setEffectiveWeight(0); h.mc.ki = h.mc.ka = h.mc.kw = h.mc.kf = 0; h.mc.one = null; h.mcAtk = 0; h.mcHit = 0; }
    if (h.act) for (const k of ['idle', 'walk', 'run']) if (h.act[k]) h.act[k].setEffectiveWeight(k === 'idle' ? 1 : 0);
    h.settledOffset = false; h.settledX = h.settledZ = 0; h.rd47 = null;
    h.root.updateMatrixWorld(true);
  }
  const foe = R.foe, g = u.group;
  g.formation = null; g.order = null; g.marching = true; u._lineFront = null; u.pressBack = null; u._carrySh = 0;
  if (VARIANT[name]) {
    // 長柄でない組は元の動きの行を使う（焼かない）
    if ((u.wpnKind || u.lookWeapon) !== 'spear') return { ...R.clips[CLIP[VARIANT[name]]] };
    if (name === 'idleHedge') { g.formation = 'yari'; g.order = 'yari'; g.marching = false; g._stepCols = 1; u.slot = 0; }
    else if (name === 'walkSh') { if (rowsUsed + 256 > ROWS) return { ...R.clips[CLIP.walk] }; u._carrySh = 1; }
    else u._lineFront = R.friend;
    name = VARIANT[name];
  }
  const step = (dt) => { army.animate(u, dt, true); gripPose(h, dt); driveHuman(h, dt, true, true); };
  const idleA = h.act.idle, idleDur = idleA.getClip().duration / Math.max(0.01, idleA.timeScale);
  const start = rowsUsed;
  let n = 0, loop = false, len = 0, f95x = 0;
  const rec = () => { if (typeof window !== 'undefined' && window.__vatDbgOn && u.wpn && h.bones.RightHand) { const w = u.wpn, hd = u.hand, sd = String(R.key).startsWith('bow') ? 'Left' : 'Right'; u.mesh.updateMatrixWorld(true); const wp = w.getWorldPosition(new THREE.Vector3()), bp = h.bones[sd + 'Hand'].getWorldPosition(new THREE.Vector3()), d = wp.distanceTo(bp); const D = window.__vatDbg || (window.__vatDbg = []); const key = R.key + ' ' + name; let e = D.find((x) => x.key === key); if (!e) D.push(e = { key, d: -1 }); if (d > e.d) Object.assign(e, { d: +d.toFixed(2), at: n, par: w.parent === hd ? 'hand' : w.parent ? (w.parent.name || w.parent.type) : null, hdPar: hd && hd.parent ? (hd.parent === u.mesh ? 'mesh' : hd.parent.name || hd.parent.type) : null, wAuto: w.matrixAutoUpdate, hAuto: hd && hd.matrixAutoUpdate, wPos: w.position.toArray().map((v) => +v.toFixed(2)), hPos: hd && hd.position.toArray().map((v) => +v.toFixed(2)), hRot: hd && [hd.rotation.x, hd.rotation.y, hd.rotation.z].map((v) => +v.toFixed(2)), bLoc: bp.clone().sub(u.mesh.getWorldPosition(new THREE.Vector3())).toArray().map((v) => +v.toFixed(2)), wLoc: wp.clone().sub(u.mesh.getWorldPosition(new THREE.Vector3())).toArray().map((v) => +v.toFixed(2)), kind: u.wpnKind, kPar: u._vatWpn ? (u._vatWpn.par === hd ? 'hand' : 'other:' + (u._vatWpn.par.name || u._vatWpn.par.type) + (u._vatWpn.par.parent ? '' : '(浮き)')) : null, kSame: u._vatWpn ? u._vatWpn.w === w : null, hdRoot: (() => { let q = hd; while (q && q.parent) q = q.parent; return q ? (q.isScene ? 'scene' : q.name || q.type) : null; })(), perch: !!u.perch, crouch: !!u._crouch, gunPh: u.gunPh, mtMat: !!h.mtMat, f12: !!h.f12on, dg0: !!h.dg0 }); } if (F20GRIP && rowsUsed < GRIP_G.length) { let gz = 0; const w = u.wpn, hb = h.bones[String(R.key).startsWith('bow') ? 'LeftHand' : 'RightHand']; if (w && hb && u.hand && w.parent === u.hand) { u.mesh.updateMatrixWorld(true); hb.getWorldPosition(_f20gB); gz = w.worldToLocal(_f20gB).z; } GRIP_G[rowsUsed] = gz; } capture(u, h, rowsUsed++); n++; };
  if (name === 'load') {
    if (!String(R.key || '').startsWith('gun|')) return { ...R.clips[CLIP.guard] };   // 組の鍵で見る（焼く作り物の人の得物の名は組の鍵と違う事がある）
    // 込めを止めた所から始め、膝をつき切るまで待ってから、込めの割合 0→1 を一周焼く（一秒に六枚）
    loop = true; const D = 10, N = Math.round(D * 3), dt = D / N;   // 一秒三枚（焼く行の上限 3072 に近いので）
    const r = u.reloadPose || (u.reloadPose = { t: 0, dur: 0 }); r.t = 0; r.dur = D; u.reload = r; u.cd = D; u.moving = 0;
    // 焼く時は待ちの揺れ（idleFx）を回さないので、膝の値を先に作って 1 にしておく（込めの膝は idleFx が保つ）
    try { army.idleFx(u, 0); } catch (e) { /* 無くても焼ける */ } if (u.idl) { u.idl.sit = 1; u.idl.sitT = 99; }
    // 前に焼いた駆けの速さ（h.spd）が残ると待ちの重みが 0 になり、膝を折る形（humans_motion.js の I.sit）が掛からない。込めの間は止まった速さに保つ
    const still = () => { h.spd = 0; h.strideK = 0; if (h.last) h.last.copy(u.pos); u.moving = 0; u.forceSpd = undefined; };
    for (let k = 0; k < Math.round(1.5 * F); k++) { r.t = 0; still(); if (u.idl) u.idl.sit = Math.max(u.idl.sit, 0.99); step(1 / F); if (F73D15V && performance.now() > DL.t) yield; } if (performance.now() > DL.t) yield;
    for (let k = 0; k < N; k++) { r.t = k * dt; still(); if (u.idl) u.idl.sit = Math.max(u.idl.sit, 0.99); step(dt); if (performance.now() > DL.t) yield; rec(); }
    len = D; u.reload = null; u.cd = 0;
    if (u.idl) { u.idl.sit = 0; u.idl.sitW = 0; }
    h.model.position.y = 0;
  } else if (name === 'kneel') {
    // 舟・台の上に屈む兵（u._crouch かつ u.perch）。膝をついた待ちを八枚だけ焼く（行を食わない）
    loop = true; u._crouch = true; u.perch = { x: 0, y: 0, z: 0 }; h.kneelK = 0;
    for (let k = 0; k < Math.round(0.8 * F); k++) { step(1 / F); if (F73D15V && performance.now() > DL.t) yield; } if (performance.now() > DL.t) yield;
    const N = 8, dt = idleDur / N;
    for (let k = 0; k < N; k++) { step(dt); if (performance.now() > DL.t) yield; rec(); }
    len = idleDur; u._crouch = false; u.perch = null; h.kneelK = 0; h.model.position.y = 0;
  } else if (name === 'idle' || name === 'guard') {
    loop = true;
    if (name === 'guard') { u.target = foe; u.poseTarget = foe; u.watch = foe; }
    n = 0; const N = Math.max(8, Math.round(idleDur * 10)), dt = idleDur / N;   // 待ちと構えはゆっくりなので一秒に十枚（間は混ぜる）
    for (let k = 0; k < Math.round(0.6 * F); k++) { step(1 / F); if (F73D15V && performance.now() > DL.t) yield; } if (performance.now() > DL.t) yield;
    idleA.time = ((-dt) % idleDur + idleDur) % idleDur;
    for (let k = 0; k < N; k++) { if (name === 'guard') { u.target = foe; } step(dt); if (performance.now() > DL.t) yield; rec(); }
    len = idleDur;
  } else if (name === 'walk' || name === 'run') {
    loop = true;
    const sp = name === 'walk' ? 1.3 : 4.5;
    h.strideK = 1;
    const wd = h.act.walk.getClip().duration, rd = h.act.run.getClip().duration;
    const rate = name === 'walk' ? (sp / (SRC.vWalk * walkVK(sp, SRC.vWalk, wd))) / wd : Math.max(0.7, Math.min(1.35, sp / (SRC.vRun * runVK(sp, SRC.vRun, rd)))) / rd;
    const N = Math.max(8, Math.round(F / rate)), dt = 1 / (N * rate);
    u.moving = sp; u.forceSpd = sp; h.spd = sp;
    // 12/13 t62 関ヶ原 A5：束の駆けの長柄は相手も前列もいないので構えの握りになり、槍が背から斜め下へ垂れて腕が空で振れた。
    //   焼く時だけ柄を立て気味（-1.2 より上向き）にして立て槍の握り（gripSet の upright）へ渡す。焼きだけ＝描く重さは同じ。?k1213a5=0 で前
    const runUp = name === 'run' && K1213A5 && (u.wpnKind || u.lookWeapon) === 'spear';
    const stepUp = (dt) => { army.animate(u, dt, true); if (u.hand && u.hand.rotation.x > -1.2) u.hand.rotation.x = -1.2 - 0.1 * (h.seed || 0.5); gripPose(h, dt); driveHuman(h, dt, true, true); };
    h.gaitPhase = 1 - 1 / N;
    for (let k = 0; k < N; k++) { h.spd = sp; h.last.copy(u.pos); (runUp ? stepUp : step)(dt); if (performance.now() > DL.t) yield; }
    h.gaitPhase = 1 - 1 / N;
    for (let k = 0; k < N; k++) { h.spd = sp; h.last.copy(u.pos); (runUp ? stepUp : step)(dt); if (performance.now() > DL.t) yield; rec(); }
    len = 1;   // 一周（時刻は歩みの割合 0〜1）
    u.forceSpd = undefined;
  } else if (name === 'atk') {
    u.target = foe; u.poseTarget = foe;
    const w = u.wpnKind || u.lookWeapon;
    for (let k = 0; k < Math.round(0.4 * F); k++) { step(1 / F); if (F73D15V && performance.now() > DL.t) yield; } if (performance.now() > DL.t) yield;
    if (w === 'gun') {
      const dur = 1.4; u.atk = { t: dur, dur, target: foe, ranged: true };
      const N = Math.ceil(dur * F) + 1;
      for (let k = 0; k < N; k++) { u.atk.t = Math.max(0, dur - k / F); step(1 / F); if (performance.now() > DL.t) yield; rec(); }
      len = dur;
    } else if (w === 'bow') {
      const dur = 1.9; u.atk = { t: dur, dur, target: foe, bow: true };
      const N = Math.ceil(dur * F) + 1;
      for (let k = 0; k < N; k++) { u.atk.t = Math.max(0, dur - k / F); step(1 / F); if (performance.now() > DL.t) yield; rec(); }
      len = dur;
    } else {
      const kind = w === 'spear' ? 'thrust' : 'kesa', S_ = kind === 'thrust' ? [0.22, 0.5] : [0.26, 0.55];
      const dur = S_[0] + 0.3;
      u.swing = { kind, t: 0, dur: S_[0], at: S_[1], target: foe, done: true, res: 'hit', d: 2.6, side: 1 };
      u.strikeT = 0.2;
      const N = Math.ceil(dur * F) + 1;
      for (let k = 0; k < N; k++) { u.swing.t = k / F; if (u.strikeT > 0) u.strikeT = Math.max(0, 0.2 - k / F); step(1 / F); if (performance.now() > DL.t) yield; rec(); }
      len = dur;
    }
  } else if (name === 'hit') {
    for (let k = 0; k < Math.round(0.4 * F); k++) { step(1 / F); if (F73D15V && performance.now() > DL.t) yield; } if (performance.now() > DL.t) yield;
    const dur = 0.55;
    u.hit = { kind: 'recoil', t: 0, dur, side: 1, amp: 1, from: 'front', part: 'torso', res: 'hit', heavy: false, wkind: 'thrust' };
    u.recoil = 0.22;
    const N = Math.ceil(dur * F) + 1;
    for (let k = 0; k < N; k++) { u.hit.t = k / F; step(1 / F); if (performance.now() > DL.t) yield; rec(); }
    u.hit = null; len = dur;
  } else if (name === 'dieF' || name === 'dieB' || name === 'dieS' || name === 'dieK') {
    for (let k = 0; k < Math.round(0.4 * F); k++) { step(1 / F); if (F73D15V && performance.now() > DL.t) yield; } if (performance.now() > DL.t) yield;
    u.alive = false; u.dying = false; u.hp = 0;
    u.death = deathOf({ kind: name === 'dieF' ? 'forward' : name === 'dieB' ? 'back' : name === 'dieK' ? 'crumple' : 'side', floor: true, side: 1, t: 0, fwd: name === 'dieF', pace: 1 });
    // 横・膝の崩れは録った倒れ（前・後ろしか無い）を使わず、作りの崩れで焼く（army_anim.js は同じ名で根元を作りの傾きにする）
    // 12/20：買った倒れ（mocap_fab）に横・膝からの倒れがある時は、録った倒れで焼く
    if (K46 && (name === 'dieS' || name === 'dieK') && !(FABWAIT && MOCAP.tilt.dieL)) u.death.mc = null;
    if (u.death.mc === undefined && !u.mounted && !u.noMocapDeath) { const n = pickBake(u.death.kind, u.id); if (n) u.death.mc = n; }   // 12/31：身なりどうしで同じ倒れ方に偏らない（mocap_data.js）
    h.still = false;
    if (F95MUKURO) { u.death.f95v = 1; u.death.f95dry = 1; }   /* 12/27 F95：外の向きだけ先に測る（録りの行は今のまま） */
    const N = Math.ceil(DEATH_END * F) + 1;
    for (let k = 0; k < N; k++) { step(1 / F); if (performance.now() > DL.t) yield; rec(); }
    len = DEATH_END;
    // 12/27 F95（?f95mukuro=1・(b)）：録りの後ろに、終わりの姿を二つ（Blender の表の角で開いた姿）一行ずつ足す。録りの行の数（n）には数えない
    if (F95MUKURO) { u.death.f95dry = 0; const r0 = rowsUsed; const tp = () => ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot'].map((nm) => h.bones[nm].getWorldPosition(new THREE.Vector3())), p0 = tp(), ck = R.f95chk || (R.f95chk = { dy: 0, mvMin: 9, mvMax: 0, n: 0 }); for (const v of [1, 2]) { u.death.f95v = v; step(1 / F); rec(); let mv = 0; tp().forEach((p, i) => { ck.dy = Math.max(ck.dy, Math.abs(p.y - p0[i].y)); mv = Math.max(mv, Math.hypot(p.x - p0[i].x, p.z - p0[i].z)); }); ck.mvMin = Math.min(ck.mvMin, mv); ck.mvMax = Math.max(ck.mvMax, mv); ck.n++; }   /* ck＝確かめの道具が読む数（手首・足首の高さの差と水平の動き m） */ f95x = 2; (R.f95m || (R.f95m = {}))[CLIP[name]] = [r0, r0 + 1]; f95MukuroUndo(h, h.bones); }
    // 11/25 K622（倒れた体の浮き）：焼いた録った倒れの名を覚える。本物の兵が別の録った倒れで根元を傾けると、焼いた手足と根元の傾きが食い違い、体が宙に浮いた
    (R.mc || (R.mc = {}))[name] = u.death.mc ?? null;
    u.alive = true; u.death = null;
  }
  // 12/05 クラウド F13（K737 の残り・kaito「足が地に埋まる」）：焼いた動きは足を地に合わせる手（近い人の footGround）が無いので、鉄砲の構え・突き・弓の射・打たれた時・膝つきで
  //   足首が地面の下 6〜25cm に沈んでいた（全戦で立つ動き 11〜17 本・vatProbe で数えた）。一コマずつ、低い方の足首が地面から 6cm より下なら、そのコマの骨を全部（得物も）同じだけ持ち上げる。
  //   倒れ（die*）は寝た形なので触らない。?vatlift=0 で前
  // 12/05 続き（司令塔）：倒れ（die*）も同じにできる（録った倒れで焼く最初の組＝刀の前倒れだけ、足首が地面の下 38〜52cm）。?vatdie=1 の時だけ
  if (VAT_LIFT && RIG.q && (!/^die/.test(name) || VAT_DIE)) {
    const Q = RIG.q, M = _M, P = new THREE.Vector3();
    for (let row = start; row < rowsUsed; row++) {
      let low = 9;
      for (const k of [2, 3]) { const i = [0, 3, 12, 15][k], o = (row * TW + i * 3) * 4, d = vatData; M.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); low = Math.min(low, P.set(0, 0, 0).applyMatrix4(Q[k]).applyMatrix4(M).y); }
      const dy = 0.06 - low;
      if (dy > 0 && dy < 0.8) for (let b = 0; b <= WPN; b++) vatData[(row * TW + b * 3) * 4 + 7] += dy;
    }
  }
  return { start, n: rowsUsed - start - f95x, loop, len };
}
// 12/25 クラウド F73（?f73d15=1・既定は切）：焼く動きの前の慣らし（0.4〜1.5 秒分の step を回す所）は、回し終えてから手を返すかを見ていたので、
//   一つの慣らしが一コマの枠を越えて固まった（d15 天目山 25.2 秒の一歩 105ms の内、焼きの 35ms）。慣らしの一歩ごとにも枠を見て返す。回す中身と順は同じ（返す所が増えるだけ）
const F73D15V = /[?&]f73d15=1(&|$)/.test(qs);
const VAT_LIFT = !/[?&]vatlift=0(&|$)/.test(qs), VAT_DIE = /[?&]vatdie=1(&|$)/.test(qs);   // 倒れの持ち上げは写真で確かめるまで既定で切る（録った倒れの終わりは腰 0.33m・頭 0.97m の半ば起きた姿で、根元の傾きと重ねた亡骸が浮くかは未確認）
// 12/24 クラウド F63（?f63rig=1・既定は切）：焼く作り物の人（rigUnit と、その形を小分けに組む RIG.build）が、戦の兵と同じ番号の数え（units_group.js nextId）と
//   乱数を使っていた。束の動きの支度が済む時刻（裏の読み込み）で、この作り物を戦の途中に作るか前に作るかが回ごとに変わり、後に湧く兵の番号が一つずれ、
//   番号で時をずらす考え（id % 8 など）と乱数の並びがずれて、同じ戦が回ごとに分かれた（設楽原 2.1 秒・122 秒）。作り物は番号を数えず（-1）、別の乱数で組む
const F63RIG = /[?&]f63rig=1(&|$)/.test(qs);
let rigX = 0x6d2b79f5;
// 12/28 クラウド F51（司令塔：?f08kaku 単独で関ヶ原・川中島・三方ヶ原・小牧・賤ヶ岳の戦の進みが替わる件を F08 から引き継ぎ）：元は ?f08kaku の姿の先焼き（f08Preseed の
//   鉄砲・弓・槍の作り物）。先焼きの作り物も戦の兵と同じ番号の数えと乱数を使い、後に湧く兵の番号と乱数の並びがずれていた（12/24 F63 の ?f63rig と同じ根）。
//   先焼きの作り物（R.pre）を焼く間だけ、?f63rig と同じ別の乱数・番号で組む（?f08kaku の時しか先焼きは無いので、旗なしは前と同じ歩み）。?f51pre0=1 は先焼きを外す道具の印
let RIG_PRE = false;
function rigIso(f) {
  if (!F63RIG && !RIG_PRE) return f();
  const id0 = idMark(), R = Math.random; Math.random = () => { rigX ^= rigX << 13; rigX ^= rigX >>> 17; rigX ^= rigX << 5; return (rigX >>> 0) / 4294967296; };
  try { return f(); } finally { Math.random = R; idRestore(id0); }
}
function rigUnit(src) { return rigIso(() => rigUnit0(src)); }
function rigUnit0(src) {
  const u = new Unit({ type: src.type, team: src.team || 0 });
  if (F63RIG) u.id = -1;
  u.group = { morale: 100, units: [u], faction: src.group?.faction };
  buildModel(u, { ...src.look, flag: null, standard: null, uma: null });
  u.mesh.scale.set(1, 1, 1);
  u.bakeRig = true; u.camD = 999; u.qualityTier = 0; u.shOn = false;
  u.wpnKind = src.wpnKind;
  // 12/05 F13：組の鍵は元の兵の lookWeapon（鉄砲・弓）で分けるのに、焼く作り物の人は lookWeapon が「無し」のまま焼かれ、鉄砲の膝つき・込め・狙いの手の形が出なかった。?vatwpn=0 で前
  if (VWPN && src.lookWeapon) u.lookWeapon = src.lookWeapon;
  return u;
}
// 作り物の人を一つだけ作る（小分け）。出来たら true
function rigHuman(src, budget) {
  if (RIG.h) return true;
  if (!VAT.hooks.build) return false;
  if (!RIG.build) {
    RIG.owner = rigUnit(src);
    RIG.build = rigIso(() => VAT.hooks.build(RIG.owner, RIG.owner.look));
  }
  const t0 = performance.now();
  let s;
  do { s = rigIso(() => RIG.build.next()); } while (!s.done && performance.now() - t0 < budget);
  if (!s.done) return false;
  RIG.build = null;
  const h = s.value;
  if (!h) return false;   // 人の枠が空くまで待つ（iPhone の貸し出しの枠）
  if (!h.parts.armor || !h.parts.armor.skeleton || h.parts.armor.skeleton.bones.length < WPN) { RIG.failed = true; VAT.stat.err = 'rig ' + (h.parts.armor?.skeleton ? h.parts.armor.skeleton.bones.length + '/' + WPN : 'noskel'); try { VAT.hooks.release?.(h); } catch (e) { /* 手放せなくても使わない */ } return false; }
  RIG.h = h;
  if (!RIG.q) { const a = h.parts.armor, bi = a.bindMatrix.clone().invert(); RIG.q = [0, 3, 12, 15, 6, 9].map((i) => bi.clone().multiply(a.skeleton.boneInverses[i].clone().invert())); }   // 数えの口（vatProbe）だけが使う
  if (!RIG.qk) { const a = h.parts.armor, bi = a.bindMatrix.clone().invert(); RIG.qk = ['LeftLeg', 'RightLeg'].map((n) => { const i = ALLB.indexOf(n); return i < 0 || i >= WPN || !a.skeleton.boneInverses[i] ? null : [i, bi.clone().multiply(a.skeleton.boneInverses[i].clone().invert())]; }); }   // K1381：膝の高さ（持ち上げ・vatProbe）
  if (!RIG.qh) { const a = h.parts.armor, bi = a.bindMatrix.clone().invert(); RIG.qh = ['RightHand', 'RightHandMiddle1', 'LeftHand', 'LeftHandMiddle1'].map((n) => { const i = ALLB.indexOf(n); return i < 0 || i >= WPN || !a.skeleton.boneInverses[i] ? null : [i, bi.clone().multiply(a.skeleton.boneInverses[i].clone().invert())]; }); }   // 数えの口（vatGripProbe）だけが使う
  h.vatRig = true;   // 録った待ちの動きは焼かない（humans_mocap.js）
  return true;
}
// K1360（12/26）：札・会話を読む間、焼く作り物の人と相手の支度（一度に 90〜130ms）を、焼きより前に自分だけのコマで一つずつ済ませる。作る物・順は焼きの初めの一コマと同じ。
//   まだ残っていれば true（呼ぶ側が一コマ返してもう一度呼ぶ）
export function vatRigStep(budget = 12) {
  if (!VAT.on || !VAT.hooks.build || RIG.failed) return false;
  let R = null; for (const q of rigs.values()) if (!q.done && !q.failed) { R = q; break; }
  if (!R || R.u) return false;
  if (!RIG.h) {
    if (!RIG.build) { RIG.owner = rigUnit(R.src); RIG.build = rigIso(() => VAT.hooks.build(RIG.owner, RIG.owner.look)); return true; }
    return rigHuman(R.src, budget) || !!RIG.build;   // 人の枠が空かなければここでやめ、焼きに任せる
  }
  R.u = rigUnit(R.src); R.foe = makeFoe(R.u); R.friend = makeFoe(R.u); R.friend.team = R.u.team; R.friend.target = null; R.friend.pos.set(0, 0, 1.3); R.friend.heading = 0; R.clips = [];
  return false;
}
function attachRig(R) {
  const h = RIG.h, u = R.u;
  if (h.u === u && u.human === h) return;
  if (h.u && h.u !== u) h.u.human = null;
  h.u = u; u.human = h;
  u.mesh.add(h.root);
  h.root.visible = true;
  h.poseReady = false; h.drove = false; h.still = false; h.acc = 0; h.spd = 0; h.last.set(0, 0, 0); h.kneelK = 0;
  if (u.body) u.body.visible = false;
  if (u.legL) { u.legL.visible = false; u.legR.visible = false; }
  h.root.updateMatrixWorld(true);
}
// 一コマの焼きの仕事（ms の内）
function bakeTick(army, budget) { let R0 = null; for (const q of rigs.values()) if (!q.done && !q.failed) { R0 = q; break; } RIG_PRE = !!(R0 && R0.pre); try { return rigIso(() => bakeTick0(army, budget)); } finally { RIG_PRE = false; } }   // 12/24 F63 ?f63rig：焼きの一コマの全部（作り物の人・相手・焼く動き）を別の乱数・番号で
function bakeTick0(army, budget) {
  const t0 = performance.now();
  for (const R of rigs.values()) {
    if (R.done || R.failed) continue;
    if (!rigHuman(R.src, budget)) {
      // 作り物の人が骨の組を持たずに出来た時（混んだ機械で時々）、この戦の VAT が全部止まり、近い兵が部品の姿で残った（長島 10/29）。
      //   同じ得物の別の兵を元にして三度まで作り直す
      if (RIG.failed) {
        RIG.failed = false; R.tries = (R.tries || 0) + 1;
        const k = rigKey(R.src), alt = R.tries < 4 && army && army.units.find((o) => o !== R.src && !o.gone && !o.bakeRig && o.look && o.look !== R.src.look && eligible(o) && rigKey(o) === k);
        if (alt) R.src = alt; else if (R.tries < 4) { /* 同じ兵でもう一度 */ } else R.failed = true;
      }
      return;
    }
    if (performance.now() - t0 > budget) return;
    if (!R.u) { R.u = rigUnit(R.src); R.foe = makeFoe(R.u); R.friend = makeFoe(R.u); R.friend.team = R.u.team; R.friend.target = null; R.friend.pos.set(0, 0, 1.3); R.friend.heading = 0; R.clips = []; }
    attachRig(R);
    rigProp(RIG.h, !!(R.u && k6Of(R.src)));
    DL.t = t0 + budget;
    while (R.clips.length < CLIPS.length) {
      // 12/20 kaito「買った骨の動きが入っていない」：倒れ（die*）は録った倒れを読み終える前に焼くと作りの崩れで焼かれた（読み込みとの競り）。読み終えるまで（最長 20 秒）倒れと打つ・撃つ（atk）の焼きだけ待つ（12/22：鉄砲・槍の買った録りも）。?fabwait=0 で前
      if (!R.gen && FABWAIT && MOCAP.on && !MOCAP.done && /^(die|atk)/.test(CLIPS[R.clips.length]) && performance.now() - (VAT.t0w || (VAT.t0w = performance.now())) < 20000) break;
      if (!R.gen && CLIPS[R.clips.length] === 'walkSh' && rowsUsed + 256 > ROWS) { R.clips.push({ ...R.clips[CLIP.walk] }); continue; }   // 12/31 K1756-94：行が足りなければ担ぎは焼かず歩きの行（組を落とさない）
      if (!R.gen) { if (rowsUsed + 64 > ROWS) { R.failed = true; VAT.stat.rowFull = (VAT.stat.rowFull || 0) + 1; return; } if (rowsUsed + 64 > vatRows) growVat(vatRows * 2); R.gen = bakeClip(army, R, CLIPS[R.clips.length]); }
      let r;
      try { r = R.gen.next(); }
      catch (e) { R.gen = null; R.failed = true; VAT.stat.fails++; VAT.stat.err = 'bake ' + String(e.message || e).slice(0, 80) + ' @' + String(e.stack || '').split('\n').slice(1, 4).map((l) => l.replace(/.*\/src\//, '').replace(/\)$/, '')).join('<'); return; }
      if (!r.done) break;   // 締め切り：続きは次のコマ
      R.gen = null; R.clips.push(r.value);
      if (performance.now() > DL.t) break;
    }
    if (R.clips.length === CLIPS.length) { R.done = true; vatTex.needsUpdate = true; VAT.stat.rigs++; VAT.stat.rows = rowsUsed; }
    VAT.stat.bakeMs += performance.now() - t0;
    return;
  }
  // 全部焼けたら作り物の人を手放す
  if (RIG.h && ![...rigs.values()].some((R) => !R.done && !R.failed)) releaseRig();
}
// 12/05 F13（道具だけ・VAT.measPop が真の時）：切り替えの飛び＝替わる直前に見えていた姿（out0 と out1 を outW で混ぜた骨の位置）と、混ぜ始める姿（fromRow）の
//   骨（腰・頭・両足・両手）の位置の差の最大（m）。VAT.stat.pop＝{ n, sum, max, over5（5cm 超の数）}
const _paQ = new THREE.Vector3(), _pbQ = new THREE.Vector3(), _pcQ = new THREE.Vector3(), _pmQ = new THREE.Matrix4();
function jointAt(row, k, out) { const Q = RIG.q, i = [0, 3, 12, 15, 6, 9][k], o = (row * TW + i * 3) * 4, d = vatData; _pmQ.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); return out.set(0, 0, 0).applyMatrix4(Q[k]).applyMatrix4(_pmQ); }
function popMeas(V) {
  if (!RIG.q || RIG.q.length < 6) return;
  let mx = 0;
  for (let k = 0; k < 6; k++) { jointAt(V.out0, k, _paQ); jointAt(V.out1, k, _pbQ); _paQ.lerp(_pbQ, V.outW); jointAt(V.fromRow, k, _pcQ); mx = Math.max(mx, _paQ.distanceTo(_pcQ)); }
  const P = VAT.stat.pop || (VAT.stat.pop = { n: 0, sum: 0, max: 0, over5: 0 }); P.n++; P.sum += mx; P.max = Math.max(P.max, mx); if (mx > 0.05) P.over5++;
}
function releaseRig() {
  const h = RIG.h;
  if (!h) return;
  rigProp(h, false);   // 人の枠へ返す前に見本の比へ戻す
  if (h.u) { h.u.human = null; h.root.parent?.remove(h.root); }
  try { VAT.hooks.release?.(h); } catch (e) { /* 手放せなくても描きには使わない */ }
  RIG.h = null;
}

// ---- 兵ごとの動きの番号と時刻 ----
const fadeT = 0.18;
function clipRow(C, t) {
  // 戻り値：[行A, 行B, 割合]
  if (C.loop) {
    const f = (((t / C.len) % 1) + 1) % 1 * C.n, a = Math.floor(f) % C.n;
    return [C.start + a, C.start + (a + 1) % C.n, f - Math.floor(f)];
  }
  const f = Math.min(C.n - 1, Math.max(0, t * VAT.fps)), a = Math.floor(f);
  return [C.start + a, C.start + Math.min(C.n - 1, a + 1), f - a];
}
function stateOf(army, u, R, dt) {
  const V = u.vat;
  // 速さ（位置の動きから。骨の人と同じならし方）
  const dx = u.pos.x - V.lx, dz = u.pos.z - V.lz; V.lx = u.pos.x; V.lz = u.pos.z;
  // 舟・台の上の兵（perch）は足場ごと運ばれる。動いた分を歩みに数えない（長島の舟の門徒がその場で走っていた）
  const inst = dt > 0 && !u.perch ? Math.min(12, Math.hypot(dx, dz) / dt) : 0;
  V.sp += (inst - V.sp) * Math.min(1, dt * 6);
  const sp = V.sp, w = u.wpnKind || u.lookWeapon;
  const strideK = V.strideK;
  // 歩みの割合は骨の人と同じ式で進める（近くで人へ替わる時に足がそろう）
  const wd = R.wd, rd = R.rd;
  const wRun = Math.max(0, Math.min(1, (sp - 2.6) / 1.6));
  // youken A1/A7・motion_aaa「足滑り防止」12/4 クラウドし：見せる動き（下の歩き・走りのどちらか一つ）と拍子の速さを同じ式に。前は走りと歩きを
  //   混ぜた拍子で歩きを見せ（2.6〜3.4m/秒）、遅い歩き（0.9m/秒より下）は拍子を半分より下げず、焼いた歩幅に無い人ごとの歩幅（strideK）で拍子を
  //   変えていたので、中景の兵の足が地を滑った（姉川：滑りの中央 0.17m/秒・五人に一人が 0.3m/秒より速く滑る）。人ごとの拍子の違いは三割だけ残す。?vsl=0 で前
  const runK = VSLIDE ? (V.clip === CLIP.run ? sp > 2.85 : sp > 3.15) : sp > 3.4;
  if (sp > 0.05) {
    if (VSLIDE) {
      const kV = 1 + (strideK - 1) * 0.3;
      V.phase = ((V.phase + dt * (runK ? Math.max(0.7, Math.min(1.6, sp / (SRC.vRun * runVK(4.5, SRC.vRun, rd) * kV))) / rd : Math.max(0.2, sp / (SRC.vWalk * walkVK(1.3, SRC.vWalk, wd) * kV)) / wd)) % 1 + 1) % 1;
    } else {
      const tsW = Math.max(0.5, sp / (SRC.vWalk * strideK)), tsR = Math.max(0.7, Math.min(1.35, sp / (SRC.vRun * strideK)));
      const rate = (1 - wRun) * tsW / wd + wRun * tsR / rd;
      V.phase = ((V.phase + dt * rate) % 1 + 1) % 1;
    }
  }
  let clip, t;
  // 12/05 F13（中景の動きの質・?vatq=0 で前）：向きの変わる速さ（毎秒 rad・ならし）
  if (VQ) { const hd = u.heading || 0; if (V.lh2 !== undefined && dt > 0) { let dh = hd - V.lh2; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); V.tr = (V.tr || 0) + (Math.abs(dh) / dt - (V.tr || 0)) * Math.min(1, dt * 8); if (VYAW) { const lim = 3.14; V.yOff = Math.max(-lim, Math.min(lim, (V.yOff || 0) - dh)); } /* 倒れる途中・打たれ・構えで向きが大きく替わる時も（半回りまで）、見た目はゆっくり（箕作・伊賀） */ } V.lh2 = hd; }
  const g = u.group;
  const up = w === 'spear' && !!(u._lineFront?.alive || u.pressBack?.alive);
  const hedge = w === 'spear' && g && g.formation === 'yari' && !g.marching && !g.routed && !u.fleeing && (g.order === 'yari' || g.order === 'hold')
    && Math.floor(u.slot / Math.max(1, g._stepCols || 1)) <= 1;
  const melee = (w === 'spear' || w === 'sword') && u.swing;
  if (!u.alive || u.dying) { clip = u.death ? (K46 && u.death.kind === 'crumple' && R.clips[CLIP.dieK] ? CLIP.dieK : u.death.kind === 'forward' || u.death.kind === 'crumple' && u.death.fwd ? CLIP.dieF : u.death.kind === 'back' ? CLIP.dieB : CLIP.dieS) : CLIP.dieF; t = u.death ? u.death.t : u.deadT; }
  else if (u.hit && u.hit.t < u.hit.dur) { clip = CLIP.hit; t = u.hit.t / u.hit.dur * R.clips[CLIP.hit].len; }
  else if (melee) { clip = CLIP.atk; t = u.swing.t; }
  else if (u.atk && (u.atk.ranged || u.atk.bow)) { clip = CLIP.atk; t = (u.atk.dur - u.atk.t) / u.atk.dur * R.clips[CLIP.atk].len; }
  // 12/23 クラウドさ K717②：台本が座らせる兵（u._crouch＝木崎原の林の伏兵・退き口の捨て奸など）は、焼いた兵でも舟の上でなくても膝をついて待つ（前は立ったまま・?k717c=0 で前）
  else if (u._crouch && (u.perch || u.tatake || K717CV) && sp < 0.3 && R.clips[CLIP.kneel]) { clip = CLIP.kneel; t = army.time + V.seed * 9; }
  // 11/20 K393：鉄砲は骨の入った近い者だけが膝をつき（u.idl.sit）、焼いた束の者は立ったままで、一つの列に立つ者と膝の者が混ざった。
  //   膝をついて待つ・込める鉄砲は、狙う相手へ膝をついて構える焼いた動き（guard）で描く
  else if (w === 'gun' && sp < 0.3 && VLOAD && u.reload && R.clips[CLIP.load]) { clip = CLIP.load; t = Math.min(0.999, u.reload.t / Math.max(0.1, u.reload.dur)) * R.clips[CLIP.load].len; }   // 込めている鉄砲は座って込める焼いた動き（込めの進みに合わせる）
  else if (w === 'gun' && sp < 0.3 && (u.idl?.sit || 0) > 0.5 && (u.reload || u.target?.alive)) { clip = CLIP.guard; t = army.time + V.seed * 9; }
  else if (runK) { clip = CLIP.run; t = V.phase; }
  else if (sp > 0.3) { clip = up ? CLIP.walkUp : w === 'spear' && R.clips[CLIP.walkSh] && shPick(u.id) ? CLIP.walkSh : CLIP.walk; t = V.phase; }
  else if ((u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6) || u.atk || (u.contactBrace || 0) > 0.3) { clip = CLIP.guard; t = army.time + V.seed * 9; }
  else { clip = hedge ? CLIP.idleHedge : up ? CLIP.idleUp : CLIP.idle; t = army.time + V.seed * 9; }
  // ②（?vatq=0 で前）：止まった動きのまま速く向きを変えると、焼いた足が地を滑って回って見えた。毎秒 1.2 rad より速く向きを変える間は、その場で足を踏み替える（歩きの動きをゆっくり進める）
  if (VQ && V.tr > 1.2 && u.alive && STILL.has(clip) && R.clips[CLIP.walk]) { clip = up ? CLIP.walkUp : CLIP.walk; V.phase = (V.phase + dt * Math.min(1.2, 0.35 + V.tr * 0.15) / wd) % 1; t = V.phase; }
  // ①の続き（?vatyaw=0 で前）：突き・打たれ・込めなど足を踏み替えない動きの間に速く向きを変えると、焼いた足が地を滑って回った。見た目の向きだけを
  //   毎秒 1.6 rad（足を地に着けたまま体をひねって向ける速さ）までで追わせる（歩き・駆け・踏み替えの間は毎秒 8 rad）。向きの遅れは最大 1.6 rad で、止まれば追いつく。形も描く数も増やさない
  if (VQ && VYAW && V.yOff) { const walkish = (clip === CLIP.walk || clip === CLIP.run || clip === CLIP.walkUp || clip === CLIP.walkSh) && V.fade >= 1; const st = (walkish ? 8 : 1.6) * dt; /* 混ぜの途中は止まった姿が見えるので、ゆっくり追う */ V.yOff = Math.abs(V.yOff) <= st ? 0 : V.yOff - Math.sign(V.yOff) * st; if (!u.alive) V.yOff = 0; }
  // 突きの向きの外れ（?vatyaw=0 で前）：見た目の向きが 0.35 rad より遅れている間は、突き・斬りの焼いた動きを始めず構えのまま待つ（見た目だけ・当たりと間合いは変えない）
  if (VQ && VYAW && clip === CLIP.atk && melee && Math.abs(V.yOff || 0) > 0.35 && R.clips[CLIP.guard]) { clip = CLIP.guard; t = army.time + V.seed * 9; }
  // 写真の道具だけ（VAT.force＝動きの名・VAT.forceT＝その動きの中の割合）：全員を同じ動きの同じコマにして前後を撮る。ゲームは触らない
  if (VAT.force && CLIP[VAT.force] != null && R.clips[CLIP[VAT.force]]) { clip = CLIP[VAT.force]; t = (VAT.forceT ?? 0.5) * R.clips[clip].len; V.fade = 1; }
  // ③の続き（?vatq=0 で前）：前の切り替えの混ぜが七割まで進む前に次へ替わると、混ぜ途中の姿から飛ぶ（三方ヶ原で切り替えの三割余り）。倒れ・打たれ以外は、混ぜが進むまで今の行のまま待つ
  const defer = VQ && clip !== V.clip && V.clip >= 0 && V.fade < 0.7 && u.alive && !u.dying && clip !== CLIP.hit && !VAT.force;
  if (defer) clip = V.clip;
  let [a, b, f] = defer ? [V.rowA, V.rowB, V.outW] : clipRow(R.clips[clip], t);
  // 12/27 F95（?f95mukuro=1・(b)）：倒れの終わりの 0.8 秒で、録りのコマから「倒れ始めに決めた終わりの姿」の行へ混ぜる（終われば その行だけ）
  if (F95MUKURO && !defer && u.death && u.death.f95v && R.f95m && R.f95m[clip] && t > F95M_T1 && (!u.alive || u.dying)) { a = R.clips[clip].start + Math.min(R.clips[clip].n - 1, Math.floor(t * VAT.fps)); b = R.f95m[clip][u.death.f95v - 1]; f = f95mW(t); }
  // 12/05 F13 の数え（道具が読む・軽い足し算だけ）：動きの切り替えの数と、前の切り替えの混ぜの途中で次へ切り替えた数（ぽんと飛ぶ元）・止まった動きのまま向きを速く変えた コマ（足が地を滑る元）
  { const S = VAT.stat; if (clip !== V.clip && V.clip >= 0) { S.qSw = (S.qSw || 0) + 1; if (V.fade < 1) S.qSwMid = (S.qSwMid || 0) + 1; }
    const hd = (u.heading || 0) + (V.yOff || 0); if (V.lh !== undefined && dt > 0 && clip !== CLIP.walk && clip !== CLIP.run && clip !== CLIP.walkUp && clip !== CLIP.walkSh && u.alive) { let dh = hd - V.lh; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); S.qTurnF = (S.qTurnF || 0) + 1; if (Math.abs(dh) / dt > 2) { S.qTurn = (S.qTurn || 0) + 1; const by = S.qTurnBy || (S.qTurnBy = {}); const nm = CLIPS[clip] + (V.fade < 1 ? '・混ぜ中' : ''); by[nm] = (by[nm] || 0) + 1; } } V.lh = hd; }
  if (clip !== V.clip) {
    // ③（?vatq=0 で前）：前の切り替えの混ぜの途中で次へ切り替えると、混ぜ途中の姿から生の行へぽんと飛んだ。途中なら、今いちばん重く見えている姿から混ぜ始める
    if (V.clip >= 0) { V.fromRow = VQ && V.fade < 1 ? (V.outW < 0.5 ? V.out0 : V.out1) : f < 0.5 ? V.rowA : V.rowB; V.fade = 0;
      if (VAT.measPop) popMeas(V); }
    V.clip = clip;
  }
  if (V.fade < 1) {
    V.fade = Math.min(1, V.fade + dt / fadeT);
    V.rowA = a; V.rowB = b;
    // 入れ替えの間は、前の姿勢から新しい姿勢へ
    V.out0 = V.fromRow; V.out1 = f < 0.5 ? a : b; V.outW = V.fade * V.fade * (3 - 2 * V.fade);
  } else { V.rowA = a; V.rowB = b; V.out0 = a; V.out1 = b; V.outW = f; }
}

// ---- 選ぶ（updateHumans の初めに。カメラからの遠さで、骨の人・VAT・遠い描き方を決める） ----
// 12/19 クラウド F63（?f63leak=1）：k2VatK はずっと残る表（kacchu2.js VATK）に色の決め手（spec）を持つ。ここで書いた閉じ包みは、この関数の入れ物（兵 u→組→戦）を
//   分け合うので、初めの戦の兵と戦が頁を閉じるまで残っていた（ヒープ写しの保持の道）。外の決め手を渡す（呼ぶ式は同じ）
const f63SamSpec = (T) => k705SamSpec(T, null), f63AshiSpec = (T) => k7AshiSpec(T, null);
const F63LEAKV = F63LEAK;
let lastArmy = null, frame = 0;
onBattleExit(() => { lastArmy = null; });   // 12/19 F63（?f63leak=1）：前の戦の軍を掴まない（次の戦の軍は必ず違うので vatReset は前と同じく走る）
const list = [];
// 12/05 F08：道具（f08_far.mjs）が、VAT に載らない兵の訳を見る口（描き方は変えない）
// 12/19 F08（道具の読みだけ・1.11 遠くの角ばった兵の訳）：得物の束の形の覚え（rec／null＝作れず覚えた／none＝まだ）と姿の有無
VAT.dbgClearW = (u) => { const k = wpnKeyOf(u); if (k && wpns.has(k) && !wpns.get(k)) wpns.delete(k); };   // 前後写真の道具だけ：作れずの覚えを消す
VAT.dbgW = (u) => { const k = wpnKeyOf(u); const R0 = k && wpns.get(k); return { nv: R0 && R0.geo ? R0.geo.attributes.position.count : 0, wk: k ? (wpns.has(k) ? (wpns.get(k) ? 'rec' : 'null') : 'none') : 'nokey', lo: looks.has(u.look) ? (looks.get(u.look) ? 'ok' : 'null') : 'none', sd: !!stdOf(u) }; };
VAT.whyNot = (u) => { const R = rigs.get(rigKey(u)); return { lk: looks.has(u.look) ? (looks.get(u.look) ? looks.get(u.look).gen : 'null') : 'none', cg: COLUP.gen, cd: COLUP.dirty, fr: frame, ca: COLUP.at, el: eligible(u), qk: qualityKeeper(u), L: !!u.vatL, rig: R ? (R.done ? 'done' : R.failed ? 'failed' : 'wait') : 'none', on: !!u.vatOn, want: !!u.vatWant, far: Math.round(vatFar()), imp: !!u.imp, name: !!u.name, sub: !!u.isSub, std: !!u.isStandard, perch: !!u.perch, naka: !!u.naka, climb: !!u.climb, down: !!u.downed, type: u.type }; };
export function vatFar() { const f = EFUDA.on ? EFUDA.far - 2 : realNear(); return FLAT.on ? Math.max(f, FLAT.far + 2) : f; }   // 霧の手前は立体で描き切る（flat_rule.js）
// F08（12/04 kaito 1.11「遠くの角ばった兵」・設楽原の大宮前の柵の写真）：竹束を抱える兵（u.tatake）は VAT に載らず、骨の人の枠（携帯十六）から外れると
//   30m 先でも前の部品の体（箱の胴・筒の脚の人形）で描かれ、周りの新しい姿の兵に古い作りが混ざって見えた。竹束は兵の根（u.mesh）の子なので VAT でも見える。
//   22m より先（と、骨の人の枠が埋まった近く）は VAT で描く。22m の内は今までどおり骨の人（竹束を抱える構え）。据えて屈む者は膝をついた待ち。?f08take=0 で前
const F08TAKE = !/[?&]f08take=0(&|$)/.test(qs), TAKE_NEAR = 22;
// F08 二つ目（司令塔 12/04「旗持ちの人形」）：旗持ち・馬印持ち（isStandard・手に幟＝standardFlag）も VAT に載らず、携帯で骨の人の枠から外れると 28m 先でも前の人形だった。
//   幟の竿と布は得物の根（u.hand の子）、馬印は兵の根の子。VAT の間も u.hand を隠さず（焼いた得物は描かない）、体だけを新しい姿にする。22m より先と枠の埋まった近くだけ。?f08std=0 で前
const F08STD = !/[?&]f08std=0(&|$)/.test(qs);
const FOGVAT_FV = !/[?&]fogvatfv=0(&|$)/.test(qs);
const FOGVAT_LITE = !/[?&]fogvatlite=0(&|$)/.test(qs);
const FOGVAT_CAP = 160;   // 12/12 F15：上限は本人（カメラ）に近い順（前のコマの候補の遠さから 160 番目を線にする）。前は配列の順で、上田 t32 に 109〜147m の敵 14 人が近い兵より先に枠を外れた。?f15near=1 の時だけ（既定は切）
const F15NEAR_V = /[?&]f15near=1(&|$)/.test(qs), _fvD = new Float32Array(2048); let _fvC = 0, _fvR = Infinity;
// 12/17 MacBook Kaito（メイン「近い段に入る人数に全戦共通の上限を」・重さ全戦共通）：15m 内の兵は皆、束の重い近い形（一人 1.4〜4k 三角）で描いていて、
//   人数に上限が無かった（越前の乱戦で同じ作りでも三角 45万〜63万とぶれた）。近い形で描く兵を、カメラに近い順に NCCAP 人までにする。
//   超えた兵は同じ束の中の形（遠さ 8〜15m の普段の形）で描く。境で形が替わり続けないよう、今近い形の者は 15% 近いとして数える。?k1217nc=人数 で変える・=0 で前
const ROOTV = /[?&]root1227=1(&|$)/.test(qs) && !/[?&]root1227v=0(&|$)/.test(qs);   // 12/28 重さの根 R1 三本目（下の vatSelect）
const K1217VS = /[?&]k1217vs=1(&|$)/.test(qs);   // 測り終えるまで既定は切（?k1217vs=1 で入）
const _ncQ = (/[?&]k1217nc=(\d+)/.exec(qs) || [])[1], NCCAP = _ncQ != null ? +_ncQ : 0, _ncD = new Float32Array(2048); let _ncC = 0, _ncR = Infinity;   // 12/11 F15：霧の手前で体を描かない兵（描く遠さの外・休ませて場から外した体）を束で描く数の上限
const K153_AID = !/[?&]k153aid=0(&|$)/.test(qs);   // K153：倒れ際に肩を貸される兵の VAT を、骨の人が出来るまで続ける
const stdOf = (u) => F08STD && !!(u.isStandard || u.standardFlag);
// K362（11/17）：台に据えた兵は既定で VAT に載せない（櫓の床の動き）。perchVat の兵（真田丸の武者走りの鉄砲衆）は台の高さのまま VAT で描く（骨の枠が埋まって透明にしない）
// 12/12 クラウド F01（1.11「遠くの角ばった兵」織田・豊臣の数え・F51 のやり方）：台に据えた兵（u.perch）のうち perchVat の無い物（墨俣・長島の対岸・根来・千石堀・太田城の
//   台の鉄砲衆・舟の乗り手など）は束に載らず、骨の人の枠を譲ると部品の体（角ばった人形）で写った（30〜80m・一コマ最大 10 人）。
//   perchVat の無い台の兵を F08 の 'soft'（骨の人で描かれていない間だけ台の高さのまま束）と同じに扱う。形・色・数・動きは同じ。
//   12/12 司令塔の判断で既定入り（関所 --all 通・_f21_det 墨俣／太田城／長島で入切同じ）。?f01perch=0 で前
const F01PERCH = !/[?&]f01perch=0(&|$)/.test(qs);
// 12/19 クラウド F01（1.11「遠くの角ばった兵」九つの家）：一騎打ちの見物の輪の兵（u.duelW・army_duel.js の D.ring）は束に載らず、骨の人の枠を譲ると
//   部品の体（角ばった人形）で写った（武田 三方ヶ原 96〜105 秒・31〜37m・一コマ最大 4 人）。?f01duel=1 の時だけ束に載せる。形・色・数・動きは同じ（描き方だけ）。既定 切
//   12/19 司令塔の判断：輪の兵のうち骨の人で描かれている者まで束に替えない（近くの兵の質を下げない）。台の兵の 'soft' と同じ扱い＝束を「望まず」骨の人の割り振りは前のまま、
//   骨の人で描かれていない間だけ、部品の体の代わりに束で描く
const F01DUEL = F08KAKU || /[?&]f01duel=1(&|$)/.test(qs);   // 12/23 F08：?f08kaku にも入れる（武田 三方ヶ原の見物の輪の兵＝同じ型）
// 12/19 F15（1.11「遠くの角ばった兵」・織田編 小谷）：館の中の兵（u.naka＝shironaka.js の持ち場）は束に載らず、骨の人の枠（携帯十六）から外れると
//   38〜41m 先の館の口から部品の体（角ばった人形）で写った（遊び手 120 秒で 3 コマ・一コマ最大 2 人）。台の兵（F01PERCH）と同じ 'soft'＝
//   骨の人で描かれていない間だけ、今の高さ・向きのまま束で描く。骨の人の割り振り・数・動き・強さは同じ。?f15naka=1 で入（既定 切）
const F15 = { naka: F08KAKU || /[?&]f15naka=1(&|$)/.test(qs), drag: /[?&]f15drag=1(&|$)/.test(qs), kiba: /[?&]f15kiba=1(&|$)/.test(qs) };   // 12/19 F15 と分けた：降りた騎馬（kiba）と一コマの馬上は F15 の ?f15kaku、館・櫓の中（naka）は ?f08kaku VAT.f15 = F15;
// 12/19 F15 二つ目・三つ目（同じ型＝'soft'・既定 切）：
//   ?f15drag=1＝傷ついた仲間を引きずる足軽（u.dragging・小谷 35〜37m で 7 コマ・墨俣 58m）。
//   ?f15kiba=1＝馬を降りた騎馬（type cavalry で馬具の印が残る・馬上でも馬でもない間だけ。箕作 71〜76m に 4 人・雑賀 63m）。F51 の徒歩の侍（oriOf）・徒の騎馬（kachiOf）が拾わない残り。
//   どちらも骨の人で描かれている者は替えない（近くの質は下げない）。骨の人で描かれていない間だけ、部品の体の代わりに束で描く。
const kibaSoft = (u) => F15.kiba && !u.mounted && !u.horse && ((u.type === 'cavalry' && !kachiOf(u)) || (!!u.riderModel && u.type === 'cavalry'));
// 12/19 F15（1.11「遠くの角ばった兵」④・F08 と分けた F15 の持ち分・?f15kaku=1・既定は切）：馬を降りた騎馬は units.js の setMounted(u, false) が馬を兵の根から外すだけで
//   u.horse を残すので、束の決まり（!u.horse）からも降りた騎馬の拾い（kibaSoft・oriOf）からも外れ、骨の人の枠を譲ると部品の体で写った
//   （山中 127〜137 秒 43〜59m・箕作 71〜76m・雑賀・木津・忍）。馬が根から外れている（u.horse.parent !== u.mesh）降りた騎馬・侍を、'soft'（骨の人で描かれていない間だけ束）で描く。
//   骨の人の割り振り・形・色・数・動き・強さは同じ。③の一コマの馬上は k697_kiba_far.js の同じ旗
{ let v = /[?&]f15kaku=1(&|$)/.test(qs); Object.defineProperty(VAT, 'f15kaku', { get: () => v || !!globalThis.__apx?.f15kaku, set: (x) => { v = !!x; }, enumerable: true, configurable: true }); }   // 12/24 F51（司令塔の振り）：同じコマの前後の道具だけが立てる口 globalThis.__apx.f15kaku（URL と OR・既定は切・乱数の順は変えない）   // 前後写真の道具が同じコマで入れ替えるので、決まりは VAT.f15kaku を見る
// 12/20 F15（司令塔の振り・②引きずる足軽も ?f15kaku に入れる）：?f08kaku は ?f15drag を含まないので、三木 34〜43m・秘め 30〜44m の引きずる足軽が残った。
//   ?f15kaku=1 で ?f15drag と同じ 'soft'（骨の人で描かれていない間だけ束。骨の人のままの近い者は担ぐ構えのまま）
// 12/27 F15（司令塔の振り・確かめの道具だけ）：?f15kaku の中の一つずつを切る口 globalThis.__apx.f15climbOff・f15dragOff・f15kibaOff・f15yieldOff・f15farOff（無ければ前と同じ）
const f15Off = (k) => !!globalThis.__apx?.[k];
const kakuSoft = (u) => VAT.f15kaku && !f15Off('f15kibaOff') && !u.mounted && (!u.horse || u.horse.parent !== u.mesh) && (u.type === 'cavalry' ? !kachiOf(u) : (!!u.riderModel && !!u.horse));
// 12/27 クラウド F15（1.11「遠くの角ばった兵」・932 伊賀 240 秒 51m）：崖・石垣・梯子を登る兵（u.climb）は eligible() の !u.climb で束から外れ、骨の人の枠（携帯十六）を
//   譲った間は部品の体（角ばった人形）で写った。?f15kaku=1 の時だけ、引きずる足軽と同じ 'soft'＝骨の人の割り振りは前のまま・骨の人で描かれていない間だけ束で描く。
//   近くの登る兵（骨の人）の登る姿は変えない。他の兵は eligible・softOf とも前と同じ（ビット同じ）。既定は切
const climbSoft = (u) => VAT.f15kaku && !f15Off('f15climbOff') && !!u.climb;
const softOf = (u) => u.perchVat === 'soft' || (F01PERCH && !!u.perch && !u.perchVat) || ((F01DUEL || globalThis.__f08kakuAB) && !!u.duelW) || ((F15.naka || globalThis.__f08kakuAB) && !!u.naka) || ((F15.drag || VAT.f15kaku && !f15Off('f15dragOff')) && !!u.dragging) || kibaSoft(u) || kakuSoft(u) || climbSoft(u);
function eligible(u, impOk = false) {
  return !u.gone && u.mesh && u.look && !u.isPlayer && (!u.isSub || u.vatSubOk) && (!u.name || u.vatNameOk) && !u.mounted && (!u.horse || kakuSoft(u)) && (F08STD || !u.isStandard) && !u.isStruct
    && u.type !== 'busho' && (u.type !== 'cavalry' || kachiOf(u) || kibaSoft(u) || kakuSoft(u)) && u.type !== 'dummy' && (u.type !== 'porter' || konidaOf(u)) && !qualityKeeper(u)
    && (!u.climb || climbSoft(u)) && (!u.perch || u.perchVat || F01PERCH) && (!u.naka || F15.naka || globalThis.__f08kakuAB) && (!u.downed || downOf(u)) && (!u.dragging || F15.drag || VAT.f15kaku && !f15Off('f15dragOff')) && (F08TAKE || !u.tatake) && (F01DUEL || globalThis.__f08kakuAB || !u.duelW) && !u.efuda && (impOk || !u.imp)
    && !(u.death && u.death.aid) && (F08STD || !u.standardFlag) && (!u.riderModel || oriOf(u) || kibaSoft(u) || kakuSoft(u)) && !u.fall2;
}
const _bmY = new THREE.Matrix4(), _bmM = new THREE.Matrix4();
// 12/12 F17（1.11 旗と竿）：束で描く兵の上半身（背の竿の付く所）の行列＝根の行列×傾き・向きのずれ（leanOf）×上半身のひねり（vatTw）。
//   背の布（u.flag）は根の子なので、この傾き・ずれ・ひねりに付いて行かず、竿から離れて見えた。測る道具（_f17_saohata.mjs）もこれで測る
export function vatUpperMatrix(u, out = _bmM) {
  const V = u.vat; if (!V || !u.mesh) return null;
  out.fromArray(leanOf(u.mesh.matrixWorld.elements, V));
  const tw = VTWIST && VAT.yawShow !== false && VAT.twistShow !== false && V.yOff ? Math.max(-1.5, Math.min(1.5, -V.yOff * 0.8)) : 0;
  if (tw) out.multiply(_bmY.makeRotationY(tw));
  return out;
}
// ?sh17tw=1（既定は切）：布の行列を、上半身の行列×布の元の行列に置き換える（形・色・大きさは同じ。位置と向きだけ）
function flagFollow(u) {
  const f = u.flag, M = vatUpperMatrix(u); if (!M) return;
  f.matrixWorld.multiplyMatrices(M, f.matrix);
  for (const ch of f.children) ch.updateMatrixWorld(true);
}
const F08SETON = /[?&]f08seton=1(&|$)/.test(qs);   // 12/24 F08：globalThis.__apx.f08seton は同じコマの前後の道具だけが立てる（URL の旗と OR・既定は切・乱数は引かない）
const _hkP = new THREE.Vector3(), _hkR = new THREE.Euler(); let _hkZ = 0;
const _fA = new THREE.Vector3(), _fB = new THREE.Vector3(), _fP = new THREE.Vector3(), _fQ = new THREE.Vector3();
function f08Fist(u, h, hk) {
  hk.updateMatrixWorld(true); const B = h.bones; B.RightHand.updateWorldMatrix(true, true);
  fistPoint(B, 'Right', _fP); const w = u.wpn, ud = w.userData, M = w.matrixWorld;
  _fA.set(0, 0, ud.butt ?? -1.6).applyMatrix4(M); _fB.set(0, 0, ud.tip ?? 2).applyMatrix4(M); _fQ.subVectors(_fB, _fA);
  const t = Math.max(0, Math.min(1, _fQ.dot(_fB.subVectors(_fP, _fA)) / _fQ.lengthSq())); _fA.addScaledVector(_fQ, t);   // 柄の上で拳に一番近い点
  const d = _fP.distanceTo(_fA); if (d < 0.03 || d > 0.5) return;
  hk.parent.worldToLocal(_fP); hk.parent.worldToLocal(_fA); hk.position.add(_fP.sub(_fA)); hk.updateMatrixWorld(true);
}
function setOn(u, on, keepHand = false) {
  if (!!u.vatOn === on) return;
  if (!on && typeof window !== 'undefined' && window.__k153dbg && u.dying) { const L = window.__k153dbg; if (L.length < 40) L.push('V' + Math.round(u.id) + ' el' + (eligible(u) ? 1 : 0) + ' pv' + (u.vatL ? 1 : 0) + ' dn' + (u.downed ? 1 : 0) + ' ai' + (u.death?.aid ? 1 : 0) + ' f2' + (u.fall2 ? 1 : 0) + ' ' + (new Error().stack || '').split('\n').slice(2, 4).map((l) => (l.match(/\/src\/([\w\/.]+:\d+)/) || [])[1] || '').join('<')); }   // K153 の測り（probe の時だけ）
  u.vatOn = on;
  if (on) {
    const h = u.human;
    if (h && humans.has(h) && h.drove) { u.vat.phase = h.gaitPhase || 0; u.vat.sp = h.spd || 0; }
    if (h) dropHuman(u);
    if (u.body) u.body.visible = false;
    if (u.legL) { u.legL.visible = false; u.legR.visible = false; }
    if (u.hand) u.hand.visible = stdOf(u);   // 旗持ちは幟（手の子）を見せたまま
  } else {
    if (u.hand) { u.hand.visible = true; if (u.hand.parent) u.hand.updateMatrixWorld(true); }
    const h = u.human, live = h && humans.has(h) && h.root.visible;
    if (HU1225 && u.flag && !live) vatSashiPole(u, false);   // 12/25 HU1225：部品の体には元の竿がある
    if (!live && !keepHand) { if (u.body) u.body.visible = true; if (u.legL) { u.legL.visible = true; u.legR.visible = true; } }
    // 軽い兵の構えを今の状態で一度置き直す（手・得物が古い所に残らない）
    // 12/19 F08（1.11「槍が手から浮く」・骨の人）：束から骨の人へ替わるコマは、このコマの骨の握り（updateHumans の gripPose：得物の束 u.hand を腕に合わせて置く）の後に
    //   ここ（vatDraw）で置き直すので、束だけが units.js の置き場へ戻り、そのコマだけ槍・鉄砲・刀が手から 0.2〜0.35m 外れて描かれた（桶狭間 120 秒で画面の中の近い槍足軽の 3%）。
    //   骨の人がこのコマに出ていて一度動かしてあれば、束の位置・向き・柄の滑りは置き直しの前の値へ戻す（部品の体の置き直しはそのまま）。?f08seton=1 で入（既定は切）
    const hk = (F08SETON || !!globalThis.__apx?.f08seton) && live && h.drove && u.hand ? u.hand : null;
    if (hk) { _hkP.copy(hk.position); _hkR.copy(hk.rotation); _hkZ = u.wpn ? u.wpn.position.z : 0; }
    try { lastArmy?.animate(u, 0, true); } catch (e) { /* 置き直せなくても次のコマで直る */ }
    if (hk) { hk.position.copy(_hkP); hk.rotation.copy(_hkR); if (u.wpn) u.wpn.position.z = _hkZ; }
    // 12/24 F08（?f08seton の中・既定は切）：開戦の置きの一コマ目など、置き直しの前から柄が拳から離れている槍足軽（iPhone 932 の九つの家で 0.2m 越えの 37 回・今川の開戦 0.5 秒に固まる）は、
    //   このコマだけ得物の束 u.hand を拳の点（fistPoint・握る点）へ平行に寄せる（向き・長さ・兵の形は同じ。0.5m より遠い時は寄せない＝倒れ・引きずりで槍が飛ばない）。次のコマからは骨の握りが置く
    if (hk && u.wpn && u.wpn.parent === hk && (u.wpnKind || u.lookWeapon) === 'spear' && !u.mounted && h.bones && h.bones.RightHand && hk.parent) f08Fist(u, h, hk);
  }
}
// 枠を超えた近景も、中景と同じ全身の形と焼いた動きで描く。
// 12/16 クラウドし（重さ全戦共通・桶狭間 okehazama〔実機 16.5fps〕_f41_cpuprof 60〜90秒）：prepareVat は束で描く兵ごと毎コマ、骨組みの鍵・姿の弱い表（二度）・得物の鍵と表を引き直し
//   更新の 3%（0.78秒／30秒）。前に通った時と鍵の元（姿の物・得物の物と形・遠い形・得物の種類・利き手・K697 の体・旗持ち・色の置き場の代）が全部同じなら、前の答え（真）をそのまま返す。
//   答えと u.vatL/W/R/WK は前と同じ（表の中身は代の内で替わらない）。?k1216pv=0 で前
const K1216PV = !/[?&]k1216pv=0(&|$)/.test(qs);
const K1217VF = !/[?&]k1217vf=0(&|$)/.test(qs);   // 12/17 クラウドさ：霧の手前より先の束に載らない兵を先に外す（MacBook の K1217VS とは別）
function pvSame(u) {
  const w = u.wpn, L0 = u.look;
  return u._pvE === colEpoch && !!u.vatR && u._pvL === L0 && u._pvW === w && (!w || u._pvG === w.geometry && u._pvLd === (w.userData.lod ? w.userData.lod[1] : null)) &&
    u._pvA === (u.wpnKind || u.lookWeapon || 'none') && u._pvH === (L0.swordHand || '') && (!VK6 || u._vk6 !== undefined) && u._pvS === stdOf(u);
}
function prepareVat(u) {
  if (K1216PV && u._pvE === colEpoch && pvSame(u)) return true;
  const ok = prepareVat0(u);
  if (K1216PV) {
    if (ok) { const w = u.wpn; u._pvE = colEpoch; u._pvL = u.look; u._pvW = w; u._pvG = w ? w.geometry : null; u._pvLd = w && w.userData.lod ? w.userData.lod[1] : null; u._pvA = u.wpnKind || u.lookWeapon || 'none'; u._pvH = u.look.swordHand || ''; u._pvS = stdOf(u); }
    else u._pvE = 0;
    if (ok && UX(u)._f12fb) u._pvE = 0;   // 借りた骨組みの間は覚えない（焼けたら自分の組へ替える）
  }
  return ok;
}
// 12/23 F12（1.11 遠くの角ばった兵・F08 の手伝い 37 戦の残り・長宗我部 関ヶ原 c10 87 秒の弓衆 3 人 31m・?f08kaku に入れる・?f12rig=1 でも入・既定は切）：
//   途中から出る兵の骨組み（rig）は得物と刀の手・k6 の組ごとに焼くので、F08 の前焼き（f08Preseed・足軽の見本の手のまま）に無い組の弓衆は、
//   焼き上がるまで部品の体（角ばった人形）で写った（rig wait）。焼き上がるまでの間だけ、同じ得物の焼けた骨組みで束に描く（焼きはそのまま続け、焼けたら替える）。
//   形・色・数・動きの種類は同じ（刀の手の違いだけ一〜二秒同じ得物の組の動きを借りる）
const F12RIG = /[?&](f08kaku|f12rig)=1(&|$)/.test(qs);
function rigFb(key) {
  const w = key.slice(0, key.indexOf('|') + 1);
  for (const R of rigs.values()) if (R.done && R.key !== key && R.key.startsWith(w)) return R;
  return null;
}
function prepareVat0(u) {
  const key = rigKey(u);
  let R = rigs.get(key);
  if (!R) { R = { key, src: u, u: null, clips: [], done: false, failed: false }; rigs.set(key, R); }
  UX(u)._f12fb = 0;
  if (!R.done) { const F = F12RIG || globalThis.__f08kakuAB || globalThis.__apx?.f12rig ? rigFb(key) : null; if (!F) return false; R = F; UX(u)._f12fb = 1; }
  if (!R.wd) { R.wd = SRC.anims.walk.duration; R.rd = SRC.anims.run.duration; }
  const sd = stdOf(u), L = lookOf(u), W = L && !sd ? wpnOf(u) : null;
  if (!L || L.gen > COLUP.gen || (u.wpn && !W && !sd)) return false;
  u.vatL = L; u.vatW = W; u.vatR = R; u.vatWK = u.wpn ? wpnKeyOf(u) : null;
  return true;
}
// 12/15 kaito「近づいたら、槍とか刀とか消える」：焼いた動きへ渡した後に得物を持った・持ち替えた兵は素手で描かれた。得物の形をその場で合わせ直す（?k1214=0 で前）
const K1214VW = !/[?&]k1214=0(&|$)/.test(qs);
function vatWOf(u) {
  if (!K1214VW) return u.vatW;
  const k = u.wpn ? wpnKeyOf(u) : null;
  if (k !== u.vatWK) { u.vatWK = k; u.vatW = k && !stdOf(u) ? wpnOf(u) : null; }
  return u.vatW;
}
// 12/25 K1325（尻垂坂の亡骸の山の上に長柄が腰の高さで突き出て宙に残る・全戦共通の束）：倒れた兵が手放した得物（dropWeapon が手から外して地へ置いた物＝u.dropped）を、
//   束は焼いた倒れの動きの得物の行のまま（地から 1.0〜1.4m で横向き）もう一本描き続けていた（置いた本物は地にあるか、散らかりの片付けで消えている）。
//   手放した得物は束で描かない（地の本物はそのまま・描く数は減るだけ・脇差の抜き替えや拾い直しは dropped が空なので描く）。?g1225sry=0 で前
const G1225SRY = !/[?&]g1225sry=0(&|$)/.test(qs);
export function vatLetGo(u) { return G1225SRY && (!u.alive || !!u.dying) && !!u.dropped && u.dropped === u.wpn; }
function showVat(u) {
  // 歩みの位相は兵ごとにずらして始める（皆 0 から歩き出すと、隊の足が揃って同じ人が並んで見えた）
  if (!u.vat) u.vat = { lx: u.pos.x, lz: u.pos.z, sp: 0, phase: ((u.id || 1) * 0.3819660) % 1, clip: -1, fade: 1, rowA: 0, rowB: 0, fromRow: 0, out0: 0, out1: 0, outW: 0, seed: ((u.id || 1) * 0.6180339) % 1, strideK: 0 };
  if (!u.vat.strideK) { const s = ((u.id || 1) * 0.6180339) % 1; u.vat.strideK = 0.84 + ((s * 17.3) % 1) * 0.32; }
  if (!u.vat.var) u.vat.var = vatVar(u);
  if (!u.vatOn) { u.vat.lx = u.pos.x; u.vat.lz = u.pos.z; u.vat.clip = -1; u.vat.fade = 1; }
  setOn(u, true);
}
// VAT で描ける兵か（骨の人の選びが、VAT に乗らない兵を霧の手前まで先に人にするのに使う）
export function vatCan(u) { return !softOf(u) && VAT.on && HUM.ready && !!SRC && !isNoRender() && eligible(u) && prepareVat(u); }
// 12/01 K564（伊賀・本能寺の実機の落ち）：遠い兵の束（u.imp・霧の境の 3m 先から）にいる兵は vatCan が偽になる。骨の人の選び（humans_runtime.js）は
//   霧の境の 10m 先から「VAT に乗れない兵」を先に骨の人にするので、境の外 3〜10m の帯の徒の兵がみな骨の人を作り（貸し出しの枠を越えて作り捨て）、
//   人になると束を外れて VAT に戻り、また束へ入る輪で作り直しが続いた（本能寺の実機 makeN 952・自動遊びで JS の山 380→600MB）。
//   骨の人の選びには、遠い束にいる事を除いて VAT に乗れるかを聞く（束を出れば VAT で描ける兵＝骨の人を先に作らない）。?apx の oldimpvat で前の通り
// 12/05 F04（1.11 現れの遅れ・設楽原の寄せの侍）：VAT に乗れる兵なのに、その姿（look）・骨組み（rig）の焼きがまだ終わっていない間。humans_runtime.js の formGuard が、
//   この間は隠さず今の体で見せ続けるのに使う（焼けたら vatCan が真になり VAT へ替わる）
export function vatPending(u) { return !softOf(u) && VAT.on && HUM.ready && !!SRC && !isNoRender() && eligible(u) && !prepareVat(u); }
export function vatCanNear(u) { return !softOf(u) && VAT.on && HUM.ready && !!SRC && !isNoRender() && eligible(u, !(typeof window !== 'undefined' && window.__apx?.oldimpvat)) && prepareVat(u); }
// 調べ用：その兵が VAT に乗らない訳（flatcheck.mjs の DBG=1）
if (typeof window !== 'undefined') window.__vatWhy = (u) => { const key = rigKey(u), R = rigs.get(key); const why = Object.entries({ mesh: !u.mesh, look: !u.look, sub: u.isSub, name: !!u.name, mt: u.mounted || u.horse, std: u.isStandard, qk: qualityKeeper(u), cl: u.climb || u.perch || u.naka, dn: u.downed || u.dragging || u.tatake || u.duelW, ef: u.efuda, imp: u.imp, aid: u.death && u.death.aid, sf: u.standardFlag, rm: u.riderModel, f2: u.fall2, ty: ['busho','cavalry','dummy','porter'].includes(u.type) }).filter(([, v]) => v).map(([k]) => k).join('+'); return [eligible(u) ? 'el' : 'NOel:' + why, R ? (R.done ? 'rig' : R.failed ? 'rigX' : 'rig…') : 'norig', looks.has(u.look) ? (looks.get(u.look) ? 'look' : 'lookX') : 'nolook', wpnKeyOf(u) ? (wpns.has(wpnKeyOf(u)) ? (wpns.get(wpnKeyOf(u)) ? 'w' : 'wX') : 'now') : '-'].join(','); };
export function vatOverflow(u) {
  if (softOf(u) || !VAT.on || !HUM.ready || !SRC || isNoRender() || !eligible(u) || !prepareVat(u)) return false;   // 12/12 F08：soft の台の兵は骨の人の側から渡さない（下の vatSelect の hold だけ）
  // 近景へ戻る待ちの兵は、既にこのコマの描画表に入っている。
  if (!u.vatOn) list.push(u);
  u.vatWant = true;
  showVat(u);
  VAT.stat.units = list.length;
  return true;
}
// 支度の間に焼き残した動きがあるか（main.js が読み込みの間に焼き切る）
const PRE_LOOK = [];
const K1212PL = !/[?&]k1212pl=0(&|$)/.test(qs);
// 1/01 一コマの山（全戦共通・?k0101y=0 で前）：見本の兵のうち人夫・小袖の人は、小袖の体（K697T）が読めるまで束に載る人と見なされず、上の先作りから漏れていた。
//   千石堀の丸太の組・一宮の金掘り衆は、段の一人目のコマで体の写しと束の形をまとめて作り 105〜147ms 止まった。見本の姿を控えておき、体が読めたら一つずつ別のコマで作る
const PRE_KON = [], PRE_SEEN = new WeakSet(); let preKonRun = null, preKonF = 0;
// 人夫・小袖の人の形は、番号で決まる頬かむり・笠・たくし上げた袖・腹巻の組み合わせごとに別（十二ほど）。一つ 13〜15ms で、金掘り衆が並んだ一コマに三つ重なっていた。
//   番号六十人ぶんの決め（zaTint）を見て、まだ無い形だけを一つずつ別のコマで作る
function* konShapes(u) {
  const L = konidaLook(u.look), seen = new Set();
  for (let id = 0; id < 60; id++) {
    const t = zaTint({ id, type: u.type, name: u.name, look: u.look, team: u.team, group: u.group }, L), f = [t.kata ? 1 : 0, t.ho ? 1 : 0, t.mk ? 1 : 0, t.ks ? 1 : 0, t.dou ? 1 : 0, t.bald ? 1 : 0, t.hd ? 1 : 0].join('');   // t.hd＝K1538 裸足（?k1538hd=1 の時だけ立つ）
    if (seen.has(f)) continue; seen.add(f);
    for (let lv = 0; lv < (K697T.lod?.length || 0); lv++) { let made = false; try { made = k697TNearWarm(t, lv); } catch (e) { /* 出る時に作る */ } if (made) yield 1; }   // 近い人の形
    if (shapes.has(k697TShapeKey(t, 1))) continue;   // もう有る形は色も組まない（見本の兵ごとに組み直すと、次の見本までの間ずっと一コマが重くなる）
    let g = null; try { g = k697TVatGeo(t, PLAIN_UV, 1); } catch (e) { /* 出る時に作る */ }
    if (!g) continue;
    yield 1;
    try { addShape(g, false, true); } catch (e) { /* 出る時に作る */ }
    yield 1;
  }
}
function* preKonSteps() {
  yield* k1345WarmT();
  while (PRE_KON.length) {
    const u = PRE_KON[0];
    if (!looks.has(u.look) && konidaOf(u)) {
      try { k697TVatGeo(zaTint(u, konidaLook(u.look)), PLAIN_UV, 1); } catch (e) { /* 出る時に作る */ }
      yield 1;
      yield* konShapes(u);
      let r; for (let k = 0; k < 40 && (r = lookOf(u)) === undefined; k++) yield 1;   // 枠の空いたコマで
    }
    PRE_KON.shift(); yield 1;
  }
}
function preKonTick(dt) {
  if (!K0101Y || !PRE_KON.length) return;
  if (K697T.err) { PRE_KON.length = 0; preKonRun = null; return; }
  // 足軽・侍の体と兵の姿が先（小袖の姿だけ先に出来ると色の絵の送りが割れる＝lookOf の F51 の注の通り）
  if (!K697.ready && !K697.err || !VAT.stat.looks) return;
  if (!K697T.ready) { loadK697T(); return; }
  if (dt > 0 && (BUILD.left <= 0 || frame - preKonF < 4)) return;
  preKonF = frame; if (!preKonRun) preKonRun = preKonSteps();
  try { do { if (preKonRun.next().done) { preKonRun = null; break; } } while (dt === 0); } catch (e) { PRE_KON.length = 0; preKonRun = null; }
}
export function vatPreLook(u) { if (K0101Y && K1212PL && VAT.on && u && u.look && !u.name && !K697T.ready && (u.type === 'porter' || u.look.kosode) && PRE_KON.length < 8 && !PRE_KON.some((q) => q.look === u.look)) PRE_KON.push(u); try {  if (K1212PL && VAT.on && !isNoRender() && u && u.look && typeof u.look === 'object' && eligible(u) && PRE_LOOK.length < 64) { PRE_LOOK.push(u); if (u.pos) PRE_POS.set(u, [u.pos.x, u.pos.z]); } } catch (e) { /* 出る時に作る */ } }
// 12/13 クラウドわ（全アカウント最優先・重さ・perf_1211 の【未】耳川 12.4秒）：見本の兵の姿のうち、本人の始めの場所の 60m 内に出る物は「近い形」も支度で作る。
//   近い形（nearStep の crowdGeometry・近い具足の部品）は兵が 15m 内へ来たコマに作っていて、耳川は段の替わり目に一つ 95ms（そのコマ 112ms）だった。
//   携帯の近い形の枠（nearCap 10）を使うので、近くに出る物だけ・枠の半分まで。作る形は近づいてから作る物と同じ。?k1213np=0 で前
const PRE_POS = new WeakMap();
const K1213NP = !/[?&]k1213np=0(&|$)/.test(qs);
// K1360：束の兵の支度の残り（動きの焼き・まだ送っていない姿の色）。これが残ったまま始めると、兵が古い角ばった体で描かれ、描く回数も増える
//   姿の組の絵（SHPUP）が届いていない分も数える：始めてから届くと、その一コマで組の遠い形をまとめて作り、根来の 2.3 秒で 110ms 止まった
// K1360：支度の間は、姿の色と組の絵を 15 コマ待たずに次の描きで送る（待つだけで支度の枠を使い切り、残りが戦の中へ漏れていた）
export function vatPrepSend() { if (!vatBakePending()) COLUP.at = SHPUP.at = -99; }
export function vatPrepPending() { return vatBakePending() || COLUP.dirty || SHPUP.dirty; }
// K1360：今いる兵（画面の外も）の遠さに合う軽い形を、始める前に一つずつ作る（作る形・使い始める遠さは vatDraw と同じ＝作る時が前へずれるだけ）。作ったら true
export function vatFarWarm(cam) {
  if (!VAT.on || !cam) return false;
  // 使える形が見つかるまで順に見て、まだ無ければ一つ作る（作れない形は null のまま次の形へ＝vatDraw・ghostDraw の || と同じ）
  const make = (S, ...L) => { for (const [ok, k, r] of L) { if (!S || !ok) continue; if (S[k] === undefined) { FARB.f = -1; farOf(S, k, r); if (S[k] !== undefined) return true; } if (S[k]) return false; } return false; };
  const g0 = (S0) => S0 && (S0.grp && S0.shpGen <= SHPUP.gen && VAT.grp ? S0.grp : S0);
  const sq = (x) => x * x, xf = xfarD < Infinity;
  for (const u of list) {
    if (!u.vatOn || u.gone || !u.pos || !u.vatL?.shape) continue;
    const d2 = sq(cam.position.x - u.pos.x) + sq(cam.position.z - u.pos.z), G0 = g0(u.vatL.shape);
    if (make(G0, [xf && d2 > sq(XFAR2_D), 'far2', 0.15], [xf && d2 > sq(VAT.far3D), 'far3', 0.2], [xf && d2 > sq(xfarD - 8), 'far', 0.4])) return true;
    if (FOGVAT_LITE && u._fogVat && (u.camHidden || !u.mesh?.parent)) { if (make(G0, [FOGVAT_FV && d2 > 5625, 'fv', GH_FAR3_R]) || make(vatWOf(u), [true, 'far', GH_WPN_R])) return true; }
  }
  for (const g of VAT_GHOST.on ? VAT_GHOST.list : []) {
    const u = g.tpl; if (!u || u.gone || !u.vatL?.shape || !u.vatR) continue;
    const d2 = sq(cam.position.x - g.x) + sq(cam.position.z - g.z), G0 = g0(u.vatL.shape);
    if (make(G0, [GH4 && d2 > GH4_D2, 'gh4', 0.1], [GH_FAR3 && d2 > GH_FAR3_D2, 'gh3', GH_FAR3_R], [d2 > 900, 'far2', 0.15], [d2 > 225, 'far', 0.4]) || make(vatWOf(u), [GH_FAR3 && d2 > GH_WPN_D2, 'far', GH_WPN_R])) return true;
  }
  // 始まってすぐ要る残り：寄って来た時の一段近い形と、始まってから隊の奥に立つ見せの兵の形
  for (const u of list) {
    if (!u.vatOn || u.gone || !u.pos || !u.vatL?.shape) continue;
    const G0 = g0(u.vatL.shape);
    if (make(G0, [xf && sq(cam.position.x - u.pos.x) + sq(cam.position.z - u.pos.z) > sq(xfarD - 8), 'far', 0.4])) return true;
    if (VAT_GHOST.on && GH_FAR3 && !GH4 && (make(G0, [true, 'gh3', GH_FAR3_R]) || make(vatWOf(u), [true, 'far', GH_WPN_R]))) return true;
  }
  return false;
}
export function vatBakePending() { if (!VAT.on) return false; for (const R of rigs.values()) if (!R.done && !R.failed) return true; return false; }
// 12/20 F08（1.11 遠くの角ばった兵・?f08kaku=1・既定は切）：途中から出る兵の型（鉄砲衆など）の骨組み（rig）は、その型の兵が初めて束を求めた時に焼き始めるので、
//   焼き上がるまでの一〜二秒は部品の体（角ばった人形）で写った（毛利 木津川二 15〜16 秒の鉄砲 2〜3 人・武田 天目山 23 秒の鉄砲 4 人。開戦の時の兵に鉄砲は 0 人）。
//   戦の始めに、まだ組の無い得物の型（鉄砲・弓・槍）を、今いる足軽の姿の得物だけを替えた見本で一度ずつ焼いておく（焼き方・焼く枠・兵の数・姿は同じ。前もって焼くだけ）
function f08Preseed(army) {
  army._f08pre = true;
  const base = army.units.find((o) => !o.gone && o.look && !o.isPlayer && o.type === 'ashigaru' && eligible(o)) || army.units.find((o) => !o.gone && o.look && !o.isPlayer && eligible(o));
  if (!base) return;
  const have = new Set([...rigs.keys()]); VAT.f08pre = [];
  for (const w of ['gun', 'bow', 'spear']) {
    const src = { type: w === 'spear' ? 'ashigaru' : w, team: base.team, group: base.group, look: { ...base.look, weapon: w }, wpnKind: w, lookWeapon: w === 'spear' ? undefined : w, mesh: base.mesh };
    let key; try { key = rigKey(src); } catch (e) { continue; }
    if (have.has(key) || rigs.has(key)) continue;
    rigs.set(key, { key, src, u: null, clips: [], done: false, failed: false, pre: true }); VAT.f08pre.push(key);
  }
}
// 並びの兵の後ろに休ませた兵を足した選びの列（毎コマ配列を作り捨てない）
const selBuf = [];
function withParked(army) {
  let n = 0;
  for (let i = 0, U = army.units; i < U.length; i++) selBuf[n++] = U[i];
  for (let i = 0, L = army.parked; i < L.length; i++) if (L[i].parkView) selBuf[n++] = L[i];
  selBuf.length = n;
  return selBuf;
}
// cut（ms）：K1360 札・会話を読む間の支度だけ、姿の作りを区切って何度かに分けて呼ぶ（途中なら true。作る姿・順は同じ）
export function vatSelect(rt, dt, cut = 0) {
  if (!VAT.on || !HUM.ready || !SRC || isNoRender()) return;
  const t0 = performance.now();
  const army = rt.army, cam = rt.camera;
  if (!army || !cam) return;
  if (army !== lastArmy) vatReset(army, rt.scene);
  frame++;
  if ((F08KAKU || globalThis.__f08kakuAB) && !F51PRE0 && army._f08pre !== true && frame > 2) f08Preseed(army);
  vatMats();
  ensureTex();
  const near = VAT.near, far = vatFar(), h = VAT.hyst, cx = cam.position.x, cz = cam.position.z;
  selectNear10(army, cam, frame);   // K705：カメラに近い画面の中の十人（30m 内）は VAT に載せず骨の人へ
  const P = rt.player?.u?.alive ? rt.player.u.pos : null;
  list.length = 0;
  // 11/18 K365（クラウド）：支度で前もって作る姿を 24→48 に。設楽原 150秒・40m 内で姿の無いまま古い部品の体（人形）で描かれる兵 23→0。
  //   支度の延び：この箱（ソフト描き）で 14.3→14.8 秒（+0.5 秒・二回ずつ測った平均。cloud-24 と連絡帳で分担）
  BUILD.left = dt === 0 ? (K153_LOOK ? 160 : 48) : 1; BUILD.load = dt === 0;
  { const n = army.units.length; BUILD.grew = dt > 0 && n - BUILD.n >= 3; BUILD.n = n; }
  // K153：支度の間の数を 48→160（使い回しの姿は覚えで一つ 0.1ms ほどになった）。48 だと支度の内に作り切れず、始まった時に近くの足軽 60〜70 人が古い部品の体＝箱の人形で立っていた（設楽原）。
  //   色の置き場の広さは 48 の時と同じ（設楽原 256 行）。本人の 90m 内だけ先に作る手も試したが、始めの本人の場所が違い 48 人残った
  BUILD.t0 = dt === 0 ? 0 : t0;
  // 12/25 休ませて並びから外した兵（army.parked の parkView）も同じ選びに通す（前は束の並びに入らず、霧の手前で丸ごと消えた。park_view.js）
  army.parkedView?.(cam);
  const sel = PARK_VIEW && army.parked?.length ? withParked(army) : army.units;
  for (const u of sel) {
    if (F51HATSU) { if (!u._vs) u._vs = frame; FRESH_U = frame - u._vs < 30 ? u : null; }
    if (u.bakeRig) continue;
    // 12/17 MacBook Kaito（重さ全戦共通・perf_options_1217 の (b)）：近い・遠いの境から 4m 以上内に居て 32m より先で束に載っている兵は、
    //   選び直し（eligible・骨の人の有無・相手か・姿の支度）を 6 コマに一度にする（兵 300 人の選びが携帯で一コマ 2〜3ms）。倒れ始め・消えた兵はすぐ選び直す。?k1217vs=1 で入
    if ((K1217VS || ROOTV && u.offscreen) && u._vsU > frame && u.vatOn && u.vatWant && u.alive && !u.dying && !u.gone && !u.near10) { list.push(u); continue; }
    /* 12/28 重さの根 R1 の三本目（docs/specs/perf_root_1227.md・?root1227=1 の陰・?root1227v=0 で切）：束に載って画面の外に居る兵は、選び直しを四〜七コマに一度（番号でずらす）。
       束の並びには毎コマ入れる（描き・位置・動きは前のまま）。画面に入ったコマ・倒れ始め・消えた・近い十人に選ばれたコマは、その場で選び直す */
    // 12/17 クラウドさ（全アカウント最優先・重さ・perf_options_1217 の①(b) vatSelect の全兵の輪）：束に載っていない兵が霧の手前（far）＋揺れ幅より先なら、
    //   下の選びは want・hold とも偽で何もしない（lo〜hi の外・soft の hold も far+h まで・no_pop の hold は vatOn の兵だけ）。eligible・skinOpponent・prepareVat の前に外す。?k1217vf=0 で前
    if (K1217VF && !u.vatOn && u.pos) { const dx = u.pos.x - cx, dz = u.pos.z - cz, fh = far + h; if (dx * dx + dz * dz > fh * fh) { u.vatWant = false; continue; } }
    // 倒れる者・倒れた者も、骨の人で描かれていなければ VAT の倒れる動きで描く（部品だけの体を残さない・隠して消さない。kaito 10/28）
    const shown = humanShown(u);
    const ok = !skinOpponent(rt.player?.u, u) && eligible(u) && (u.alive && !u.dying || u.vatOn || !shown);
    let want = false, hold = false, vsD = 0;
    if (ok) {
      const d = Math.hypot(u.pos.x - cx, u.pos.z - cz);
      const nr = u.tatake || stdOf(u) ? TAKE_NEAR : near, lo = u.vatOn ? nr - h : nr + h, hi = u.parkView && !u.mesh.parent ? far + 2 : u.vatOn ? far + h : far - h;   // parkView：体を場から外した兵は、遠景の束に替わる先まで束で持つ
      want = d >= lo && d <= hi && !u.near10;
      vsD = d >= lo + 4 && d <= hi - 4 && d > 32 ? 1 : 0;
      // 11/22 K622：本人の 8m 内も骨の人の側へ（カメラは本人の 4〜5m 後ろなので、カメラから 8m だと本人の前の兵がほぼ VAT のままだった。
      //   姉川 90秒：本人の前 8m の足軽の骨の人は二〜三割）。骨の枠の数（携帯十六）は変えないので、枠の外の兵は今までどおり VAT で描く
      let nearP = false; if (want && P && !K622_OLD) { const pd = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (pd < (u.vatOn ? nr - h : nr + h)) { want = false; nearP = true; } }
      // 近くで骨の人がまだ出来ていない兵は、人が出来て描かれるまで VAT で描く（前の段の形を見せ続ける。画面で消えない・部品の姿を出さない）
      if (!want && (d < lo || nearP || u.near10) && !shown) hold = true;   // nearP：骨の枠が埋まって人が出来ない兵も VAT のまま（部品の姿を出さない）
      // 12/12 F08（司令塔の絞り・?f08yagura=1 ?f08fuse=1）：perchVat='soft' の台の兵は束を「望まない」（骨の人の割り振りは前と同じ）。骨の人で描かれていない間だけ、部品の体の代わりに束で描く
      if (softOf(u)) { want = false; hold = !shown && d <= far + h; }
    }
    // 倒れる・倒れた・相手になった・担がれる等で VAT の外になっても、骨の人が描かれるまでは VAT のまま（部品の姿へ戻さない。no_pop）
    if (!want && !hold && u.vatOn && !u.gone && u.mesh && !u.efuda && !u.imp && !humanShown(u) &&
      Math.hypot(u.pos.x - cx, u.pos.z - cz) <= far + h) hold = true;
    // 12/05 クラウド F01（K153）：倒れ際に仲間が肩を貸す兵（death.aid）は VAT の外（eligible でない）になり、姿の組（rigKey）も替わって prepareVat が通らず、
    //   上の no_pop の hold が消されて、骨の人が出来るまで 5〜12m で倒れる途中に消えた（根来寺 3・長島 2・八王子 3 回）。既に VAT で描いている兵の hold は、今の姿のまま続ける。?k153aid=0 で前
    if ((want || hold) && !(hold && !want && u.vatOn && K153_AID) && !prepareVat(u)) want = hold = false;
    u.vatWant = want;
    if (want || hold) { showVat(u); list.push(u); }
    else if (u.vatOn) setOn(u, false);
    u._vsU = want && !hold ? (K1217VS && vsD ? frame + 5 + ((u.id || 0) % 2) : ROOTV && u.offscreen ? frame + 4 + ((u.id || 0) & 3) : 0) : 0;
    if (cut && performance.now() - t0 > cut) { FRESH_U = null; return true; }
  }
  FRESH_U = null;
  selBuf.length = 0;   // 前の戦の兵を掴んだままにしない
  // 11/20 K470（cloud-37・kaito「遠くは絵・近くで急に本物」）：戦の間も、霧の手前（far）のすぐ外から近づく兵（far〜far+40m）の姿を一コマに一つ先に作る。
  //   霧の手前に入ってから作ると、形が出来るまで描かれず（formGuard）、出来たコマに急に現れた（携帯の戸次川 40秒の仙石の旗本 52〜56m・桶狭間 36秒の今川の物見 33m）
  if (dt > 0 && BUILD.left > 0 && FLAT.on) {
    const f2 = (far + 40) * (far + 40), f1 = far * far;
    for (const u of army.units) {
      if (BUILD.left <= 0) break;
      if (u.vatOn || u.vatL || u.bakeRig || !u.alive || !eligible(u)) continue;
      const dx = u.pos.x - cx, dz = u.pos.z - cz, d2 = dx * dx + dz * dz;
      if (d2 > f1 && d2 <= f2) prepareVat(u);
    }
  }
  // 12/12 F44（?f44vpre=1・既定は前のまま。k06 関ヶ原 416秒の長いコマの一つ＝後から来た家の色の姿を近づいてから作る k697VatGeo 9ms）：
//   そのコマにまだ姿を一つも作っていなければ（枠 BUILD.left が残っていれば）、遠さに関わらず姿の無い兵を一人選んで先に作る（一コマに四十八人まで見る・順に回す）。
//   画面の兵の姿作りを遅らせない（このコマの残りの枠だけを使う）。出来る姿は近づいてから作る物と同じ
  if (F44VPRE && dt > 0 && BUILD.left > 0) {
    const U = army.units, n = U.length;
    for (let k = 0; k < Math.min(48, n) && BUILD.left > 0; k++) {
      const u = U[(vpreAt++) % n];
      if (!u || u.vatOn || u.vatL || u.bakeRig || !u.alive || u.gone || !eligible(u)) continue;
      prepareVat(u);
    }
  }
  // 11/22 K609：見せの兵に姿を貸す本物（骨の人で描かれていて VAT の姿がまだ無い近い隊の者）の姿も、一コマ一つずつ作る
  if (dt > 0 && BUILD.left > 0) for (const u of VAT_GHOST.want) { if (BUILD.left <= 0) break; if (!u.vatL && u.alive && !u.gone && eligible(u)) prepareVat(u); }
  VAT_GHOST.want.length = 0;
  // 支度の間（dt=0）に、遠くの兵の姿と骨の組も先に作る。近づいてから作ると、出来るまでの数秒だけ部品の姿（平たく見える）が出た（flat_rule.js。kaito 10/28）
  // 12/12 クラウドか（全アカウント最優先・重さ・perf_1211 の【未】耳川）：読み込みの間に作って消した見本の兵（bhelp.js prewarmSteps）の束の姿も、支度の枠で先に作る。
  //   見本は束に載る前に消えるので、段の途中で初めて出る兵の姿（crowdGeometry 14〜28ms）を出るコマで作っていた（耳川 13秒 二つで一コマ 56〜95ms）。
  //   作る姿は同じ鍵（looksC）で本物の兵が使う物と同じ。読めていない体（K697）は次の支度のコマへ残す。?k1212pl=0 で前
  if (dt === 0 && PRE_LOOK.length) {
    for (let i = 0; i < PRE_LOOK.length && BUILD.left > 0;) {
      const pu = PRE_LOOK[i]; let r; try { r = lookOf(pu); } catch (e) { r = null; }
      if (r === undefined) { i++; continue; }
      PRE_LOOK.splice(i, 1);
      const pp = PRE_POS.get(pu), ox = P ? P.x : cx, oz = P ? P.z : cz;
      if (K1213NP && r && !r.nq && pp && VAT.nearShape && VAT.nearN < (VAT.nearCap === Infinity ? 12 : VAT.nearCap / 2) && (pp[0] - ox) ** 2 + (pp[1] - oz) ** 2 < 3600) { r.nq = true; VAT.nearN++; nearQ.push(r); }
    }
  } else if (dt > 0 && PRE_LOOK.length) PRE_LOOK.length = 0;
  preKonTick(dt);
  if (dt === 0 && FLAT.on) for (const u of army.units) { if (BUILD.left <= 0) break; if (cut && performance.now() - t0 > cut) return true; if (!u.vatOn && !u.bakeRig && eligible(u) && u.alive) prepareVat(u); }
  if (cut) return false;
  // 支度の間（dt=0）に、この戦の兵の得物の組（遠くの兵も）の動きを先に焼く。戦の途中で焼くと一コマ 3〜5ms 重くなっていた（10/28）
  if (dt === 0 && !window.__apx?.lazybake) for (const u of army.units) {
    if (!u.alive || u.bakeRig || !eligible(u)) continue;
    const key = rigKey(u);
    if (!rigs.has(key)) rigs.set(key, { key, src: u, u: null, clips: [], done: false, failed: false });
  }
  // 焼く（支度の間 dt=0 は大きく、戦の間は一コマ数ミリ秒まで）。焼く・姿の形・近い形の仕事は一コマに一つだけ
  let pending = false;
  for (const R of rigs.values()) if (!R.done && !R.failed) { pending = true; break; }
  // 12/13 クラウドわ（全アカウント最優先・重さ・全戦共通）：作り物の人（RIG.h）は焼き終えると手放すので、支度の間に焼く組が無い戦や、
  //   戦の途中で新しい得物の組（弓・鉄砲）が初めて出た時は、その人を一から組んでいた（耳川 s02 13秒：序の段は本人と名の将だけで、最初の弓の組の
  //   dressCrowd→crowdGeometry 一歩が 40〜60ms・そのコマ 60〜80ms）。支度の間に焼く組が無ければ兵の誰かの姿で人を一人先に組み、
  //   戦の 90 秒までは手放さずに持つ（焼く動き・形・色は同じ。人は一人だけ）。?k1213rig=0 で前
  if (dt === 0 && K1213RIG && !pending && !RIG.h && !RIG.pre) {
    if (!RIG.build) RIG.preSrc = army.units.find((u) => u.look && !u.isPlayer && !u.bakeRig && !u.gone && u.type !== 'busho') || null;
    if (RIG.preSrc || RIG.build) { if (rigHuman(RIG.preSrc, 40)) { RIG.pre = true; RIG.preSrc = null; } else if (RIG.failed) { RIG.failed = false; RIG.preSrc = null; } }
  }
  if (pending) bakeTick(army, dt === 0 ? 40 : MEM_TIGHT ? 3 : 5);
  else if (RIG.h && !(RIG.pre && (army.time || 0) < 90)) { RIG.pre = false; releaseRig(); }
  if ((BUILD.left > 0 && !pending) || dt === 0) nearStep();
  VAT.stat.units = list.length;
  VAT.stat.selMs = performance.now() - t0;
}
// 人が出来て描かれたか（hold を解く）
function humanShown(u) { const h = u.human; return !!(h && humans.has(h) && h.root.visible && h.drove); }

// ---- 描く（Army.batchDraw の後。行列が新しくなった後） ----
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere(new THREE.Vector3(), 3.5);
// 12/12 クラウド F51（1.11 遠くの角ばった兵・霧の端の出たばかりの一コマ）：戦の途中で出た兵（新手・湧き）は、姿（look）を作る前に一コマだけ部品の体（角ばった人形）で
//   描かれた（天王寺 戦の 10.5 秒・76〜78m に 14 人・次のコマで束。f51_fresh.mjs）。訳は二つ：①兵の選び（vatSelect・updateHumans の中）の後に作られた
//   ②選びは通ったが一コマに作る姿の枠（BUILD）を越えた。隠す形（初めの試し）は本人の 40m 内でも隠れたので取りやめ、前もって姿を支度する形にした：
//   ②出てから 30 コマの兵は姿の枠を越えても作る（足軽・侍の姿は一つ 0.2ms ほどで、湧く組の数だけ）。①描く直前（vatDraw）に、まだ選びを通っていない兵のうち
//   束に載る型で束の間合いにいる者の姿をそのコマで作って束へ載せる（vatOverflow と同じ載せ方）。数・形・色は変えない。
//   天王寺（iPhone 見なし・二度ずつ）：途中で出た兵の部品の体 123/33 → 0/0・一番長いコマ・99%・記憶の山は悪くならず。全編の関所（--all）を旗入りで通して既定入り（12/12 司令塔）。?f51hatsu=0 で前
// 12/12 クラウド F51（湧いた直後 3 秒の数え・21 戦）：残った元の一つ＝新しい姿の色は束の色の絵へ 15 コマに一度だけ送る（COLUP）ので、出た直後の兵の姿が
//   出来ても送りを待つ間（最大 15 コマ・約 0.5 秒）は束に載れず部品の体で描かれた（墨俣・高天神 各一コマ）。出てから 30 コマ内の兵が送り待ちだけで止まっている時は、
//   そのコマで送り（色の絵の更新は一回）、同じコマの描く直前にその兵を束へ載せ直す。既定は切（?f51colup=1 で入）
const F51COLUP = /[?&]f51colup=1(&|$)/.test(qs);
function colupFresh(army) {
  let hit = false;
  for (const u of army.units) {
    if (!u._vs || frame - u._vs >= 30 || u.vatOn || !u.alive || !u.look) continue;
    const L = looks.get(u.look); if (L && L.gen > COLUP.gen) { u._colupDone = frame; hit = true; }
  }
  if (hit) VAT.stat.colupFresh = (VAT.stat.colupFresh || 0) + 1;
  return hit;
}
const F51HATSU = !/[?&]f51hatsu=0(&|$)/.test(qs);
// 12/25 クラウド F51（1.11 遠くの角ばった兵・Android 915 の長篠城 開戦 0.5 秒 42m・長谷堂 53〜61m の足軽の組）：Android の道（iOS でない・携帯の見なしでない）で、
//   束に載れる兵（eligible）が色の絵の送り待ち（姿の世代 L.gen が送った世代 COLUP.gen より新しい・十五コマに一度）の間だけ、束にも骨の人にも描けず部品の体で写った。
//   ?f51colup は出てから 30 コマの兵だけを見るので、出て時の経った兵は外れていた。Android の時だけ、束の間合いの中で送り待ちだけで止まっている兵があれば、
//   そのコマで色の絵を送り（更新は一回）、同じコマの描く直前に束へ載せ直す（?f51colup と同じ載せ方）。数・形・色は同じ。?f51and=1 で入（既定 切）。__apx.f51and は同じコマの前後の道具だけ
const F51AND_Q = /[?&]f51and=1(&|$)/.test(qs);
const ANDROID_UA = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');
// 12/26 F51（F58 の稲生 iPad 縦 60 秒・42m の足軽一人が同じ型＝姿の世代 3 が送った世代 2 より新しく、四コマ後に束）：?f51and=2 で iPad（iPad の UA か、触れる Mac の見なし）も含める（=1 は今のまま Android だけ）。__apx.f51and=2 は同じコマの前後の道具だけ
const F51AND2_Q = /[?&]f51and=2(&|$)/.test(qs);
const IPAD_UA = typeof navigator !== 'undefined' && (/iPad/.test(navigator.userAgent || '') || /Macintosh/.test(navigator.userAgent || '') && (navigator.maxTouchPoints || 0) > 1);
const f51andOn = () => ANDROID_UA && (F51AND_Q || F51AND2_Q || !!globalThis.__apx?.f51and) || IPAD_UA && (F51AND2_Q || globalThis.__apx?.f51and === 2);
function colupAny(army, cam) {
  if (!cam) return false;
  const cx = cam.position.x, cz = cam.position.z, n2 = VAT.near * VAT.near, f = vatFar() + VAT.hyst, f2 = f * f; let hit = false;
  for (const u of army.units) {
    if (u.vatOn || !u.alive || !u.look || u.isPlayer || !u.mesh || humanShown(u)) continue;
    const L = looks.get(u.look); if (!L || !(L.gen > COLUP.gen)) continue;
    const dx = u.pos.x - cx, dz = u.pos.z - cz, d2 = dx * dx + dz * dz; if (d2 < n2 || d2 > f2) continue;
    u._colupDone = frame; hit = true;
  }
  if (hit) VAT.stat.f51and = (VAT.stat.f51and || 0) + 1;
  return hit;
}
// 12/26 クラウド F51（1.11 遠くの角ばった兵・Android 915 の川中島 16〜21 秒・霧の手前の縁 69〜79m に一〜二人）：束の選び（vatSelect）は戦を進める時に走るので、
//   霧の奥から縁を跨いで入ったコマの描きに一コマ遅れ、その間は束に載れる兵（色も送り済み）が部品の体で写った。hatsuPrep の拾いは一度も選ばれていない兵だけなので、
//   一度縁の外へ出て入り直した兵は漏れていた。縁の内側 15m の帯で、選びが束を望まなかった（vatWant 偽）のに束に載れる兵を、同じコマの描く直前に束へ載せる
//   （帯は本人の近く・骨の人の割り振り・相手の兵とは重ならない）。数・形・色は同じ。?f51fuchi=1 で入（既定 切。旗なしは前と同じ歩み）。__apx.f51fuchi は同じコマの前後の道具だけ
const F51FUCHI_Q = /[?&]f51fuchi=1(&|$)/.test(qs);
const f51fuchiOn = () => F51FUCHI_Q || !!globalThis.__apx?.f51fuchi;
function fuchiPrep(army, cam) {
  const cx = cam.position.x, cz = cam.position.z, f = vatFar() - VAT.hyst, f2 = f * f, b = Math.max(VAT.near + VAT.hyst, f - 15), b2 = b * b;
  for (const u of army.units) {
    if (u.vatOn || u.vatWant || !u.alive || u.dying || u.isPlayer || u.bakeRig || !u.mesh || u.near10) continue;
    const dx = u.pos.x - cx, dz = u.pos.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < b2 || d2 > f2 || humanShown(u) || softOf(u) || !eligible(u)) continue;
    FRESH_U = u; const ok = prepareVat(u); FRESH_U = null;
    if (ok) { list.push(u); u.vatWant = true; showVat(u); VAT.stat.fuchi = (VAT.stat.fuchi || 0) + 1; }
  }
}
let FRESH_U = null;
function hatsuPrep(army, cam, again = false, anyAge = false) {
  const cx = cam.position.x, cz = cam.position.z, n2 = VAT.near * VAT.near, f = vatFar() - VAT.hyst, f2 = f * f;
  for (const u of army.units) {
    if ((again ? (!anyAge && (!u._vs || frame - u._vs >= 30)) || u._colupDone !== frame : u._vs) || !u.alive || u.isPlayer || u.bakeRig || !u.mesh || u.vatOn || humanShown(u)) continue;
    const dx = u.pos.x - cx, dz = u.pos.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < n2 || d2 > f2 || !eligible(u)) continue;
    if (!again) u._vs = frame; FRESH_U = u;
    const ok = prepareVat(u); FRESH_U = null;
    if (ok) { list.push(u); u.vatWant = true; showVat(u); VAT.stat.hatsu = (VAT.stat.hatsu || 0) + 1; }
  }
}
export function vatDraw(army, cam) {
  if (!VAT.on || !lastArmy || army !== lastArmy) return;
  const t0 = performance.now();
  k622On = typeof window !== 'undefined' && window.__k622same ? 0 : 1; U_K622.value = k622On; k622T = t0 / 1000;
  const and1 = f51andOn() && colupAny(army, cam);   // 12/25 F51：?f51and（Android の道だけ）
  if ((COLUP.dirty || and1) && (frame - COLUP.at >= 15 || F51COLUP && colupFresh(army) || and1)) {
    COLUP.dirty = false; COLUP.at = frame; COLUP.gen++; colTex.needsUpdate = true;
    for (const L of looks.values()) if (L && L.nS && L.ngen <= COLUP.gen) { L.nshape = L.nS; L.ncolBase = L.nB; L.nS = null; }
  }
  // 80m より先の形（far2）も毎コマ数え直して描く（前は数え直さず描かれず、数だけ毎コマ増えて入れ物が膨らんでいた。11/15 K073）
  for (const S of shapes.values()) { S.n = 0; if (S.far) S.far.n = 0; if (S.far2) S.far2.n = 0; if (S.far3) S.far3.n = 0; if (S.gh3) S.gh3.n = 0; if (S.gh4) S.gh4.n = 0; if (S.fv) S.fv.n = 0; }
  for (const G of topo.values()) { G.n = 0; if (G.far) G.far.n = 0; if (G.far2) G.far2.n = 0; if (G.far3) G.far3.n = 0; if (G.gh3) G.gh3.n = 0; if (G.gh4) G.gh4.n = 0; if (G.fv) G.fv.n = 0; }
  for (const W of wpns.values()) if (W) { W.n = 0; if (W.far) W.far.n = 0; }
  for (const B of HIDB) B.n = 0;
  // 姿の組の絵は、新しい姿を入れても十五コマに一度だけ送る（送った後の姿から組で描く）
  if (SHPUP.dirty && frame - SHPUP.at >= 15) { SHPUP.dirty = false; SHPUP.at = frame; SHPUP.gen++; shpTex.needsUpdate = true; }
  if (XFAR_PC) xfarD = typeof window !== 'undefined' && window.__apx?.k732xfar0 ? Infinity : 24 * Math.max(390, (typeof innerHeight === 'number' ? innerHeight : 390)) / 390;   // __apx.k732xfar0＝前後の比べ（draw_probe ABFLAG）
  _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  _farT[0][0] = xfarD; _farT[1][0] = VAT.far3D; _farT[2][0] = XFAR2_D;
  const dt = Math.min(0.1, Math.max(0, army.time - (VAT.lastT ?? army.time))); VAT.lastT = army.time;
  if (F51HATSU) hatsuPrep(army, cam);
  if (F51HATSU && (F51COLUP || and1)) hatsuPrep(army, cam, true, and1);
  if (f51fuchiOn()) fuchiPrep(army, cam);   // 12/26 F51：?f51fuchi（縁を跨いで入った兵）
  let drawn = 0;
  { const n = Math.min(_fvC, _fvD.length); _fvR = F15NEAR_V && n > FOGVAT_CAP ? _fvD.subarray(0, n).sort()[FOGVAT_CAP - 1] : Infinity; _fvC = 0; }
  f81Tick(); const F81MIX = f81Mix(); const NCC = globalThis.window?.__apx?.k1217nc ?? (F81MIX ? F81MIX_N : NCCAP);   // __apx.k1217nc：同じコマの前後の比べ（写真）
  { const n = Math.min(_ncC, _ncD.length); _ncR = NCC && n > NCC ? _ncD.subarray(0, n).sort()[NCC - 1] : Infinity; VAT.stat.nearDrawn = n; _ncC = 0; }
  let fogN = 0;   // 霧の手前で体を隠したまま束で描いた兵の数（一コマ FOGVAT_CAP 人まで＝重さの歯止め。画面の外の兵は数えるが描かない）
  const fogVatOn = !(typeof window !== 'undefined' && window.__apx?.fogvat0);   // 同じコマの前後の比べ（draw_probe ABFLAG=fogvat0）
  for (const u of list) {
    if (!u.vatOn) continue;
    // 12/25 k539-5（?k539th=0 で前）：山の陰の印（camHidden＝mesh ごと隠れる）が立ったコマは、骨の人へ渡さない。渡すと束も人も一コマ出ない
    if (!u.vatWant && humanShown(u) && !(K539TH && u.camHidden)) { setOn(u, false, true); continue; }
    if (!K1221VAT) stateOf(army, u, u.vatR, dt); else u.vat.pdt = (u.vat.pdt || 0) + dt;
    // 12/11 F15：霧の手前で「描く遠さ」の外に居るだけの兵（units.js の _fogVat）は、体を隠したまま焼いた束で描く（?fogvat=0 で前）
    if (u.gone || !u.mesh) continue;
    let fv = false;
    if (!u.mesh.parent) {   // 休ませて場から外した体（idle_park.js・idle_far.js ほか）：霧の手前に居れば、止まった行列を置き場から作り直して束で描く（前は霧の手前でも描かれなかった）
      //   12/25 ③の廿二：見えていた兵が休みに入ると、休む側の印（_fogVat）の付け直し（〇・二秒まで）を待つ間どちらにも描かれず一拍消えた。見えていた者はそのまま束で描く（?k1225pk=0 で前）
      if (!(fogVatOn && (u._fogVat || PARK_VIEW && u._fogSee && !u.camHidden) && u.idleSkip && u.alive)) continue;
      u.mesh.updateMatrix(); u.mesh.matrixWorld.copy(u.mesh.matrix); fv = true;
    } else if (u.camHidden) {
      if (!(fogVatOn && u._fogVat && u._fogSee === false)) continue; fv = true;
      // 12/25 ③の廿二：隠した体（mesh.visible=false）の行列は場の更新が飛ばすので、歩く兵の束が隠れた時の所に残り、画面の外と数えられて描かれなかった（設楽原の真田の隊 百m先）。ここで今の所に作り直す
      if (PARK_VIEW) { u.mesh.updateMatrix(); u.mesh.matrixWorld.multiplyMatrices(u.mesh.parent.matrixWorld, u.mesh.matrix); }
    }
    const e = u.mesh.matrixWorld.elements;
    _sph.center.set(e[12], e[13] + 1, e[14]);
    if (!_fr.intersectsSphere(_sph)) continue;
    if (K1221VAT) { const pd = u.vat.pdt; u.vat.pdt = 0; stateOf(army, u, u.vatR, pd); }
    if (fv && !u.parkView) { const fd2 = (cam.position.x - e[12]) ** 2 + (cam.position.z - e[14]) ** 2; if (_fvC < _fvD.length) _fvD[_fvC++] = fd2; if (fogN >= FOGVAT_CAP || fd2 > _fvR) continue; fogN++; }   // 上限は画面の中の兵だけで数える
    const V = u.vat;
    const cx = cam.position.x - e[12], cz = cam.position.z - e[14];
    let nr = cx * cx + cz * cz < (F81MIX ? 64 : VAT.nearD * VAT.nearD);
    if (F81MIX && window.__apx?.f81mix0) nr = false;   // 同じコマの前後の比べ（道具）
    if (nr && NCC) { const q = (cx * cx + cz * cz) * (u._ncOn ? 0.72 : 1); if (_ncC < _ncD.length) _ncD[_ncC++] = q; if (q > _ncR) nr = false; }
    u._ncOn = nr;
    // 近い形は、その姿の兵が近くに来た時に作る（遠くにしか居ない姿の分は作らない）
    if (nr && VAT.nearShape && !u.vatL.nq && VAT.nearN < VAT.nearCap) { u.vatL.nq = true; VAT.nearN++; nearQ.push(u.vatL); }
    const ev = leanOf(e, V);
    if (SH17.on && u.flag && u.flag.parent === u.mesh && u.flag.visible) flagFollow(u);
    if (HU1225 && u.flag) vatSashiPole(u, !!u.vatL.k697);   // 12/25 HU1225：3D の体（竿を持たない）の背の布に竿を付ける   // 12/12 F17：背の布を体の傾き・ずれ・ひねりに付ける（?sh17tw=1・既定は切）
    // 兵ごとの褪せ・明るさ・泥は、骨の人に替わる手前（8〜20m）で薄めて消す（近い人には無いので、替わる所で色が飛ばない）
    const d2 = cx * cx + cz * cz, fk = d2 >= 400 ? 1 : Math.max(0, (Math.sqrt(d2) - VAT.near) / (20 - VAT.near));
    const S0 = nr ? u.vatL.nshape : u.vatL.shape, G0 = S0.grp && S0.shpGen <= SHPUP.gen && VAT.grp ? S0.grp : S0;
    const GB = nr ? G0 : d2 > XFAR2_D * XFAR2_D && xfarD < Infinity && farOf(G0, 'far2', 0.15) || d2 > VAT.far3D * VAT.far3D && xfarD < Infinity && farOf(G0, 'far3', 0.2) || d2 > xfarD * xfarD && farOf(G0) || G0;
    if (F24VAT && !nr && xfarD < Infinity) for (const [T, k, r] of (K1221VAT ? _farT : [[xfarD, 'far', 0.4], [VAT.far3D, 'far3', 0.2], [XFAR2_D, 'far2', 0.15]])) {
      if (T < Infinity && G0[k] === undefined && d2 <= T * T && d2 > (T - 8) * (T - 8)) { const q = d2 / (T * T); if (q > FARB.cd) { FARB.cd = q; FARB.cand = [G0, k, r]; } }
    }
    // 12/11 F15 二つ目（司令塔「三角 +45% を抑える」）：霧の手前の束だけの兵（fv・58m より先）は、見えない面（体の内・具足の下）を外した形と、面を三割にした得物で描く
    //   （見せの兵 F23b と同じ形。体の外の形は同じ遠さの他の兵と同じ far3 のまま）。?fogvatlite=0 で前
    const lite = fv && FOGVAT_LITE && !globalThis.window?.__apx?.fogvatlite0;
    //   三つ目：75m より先（背丈十画素ほど・霧の色が四割より濃い）は、縁や色の継ぎ目に縛られない粗い減らしの体（fv・見せの兵 F23b の sloppy と同じ作り）。?fogvatfv=0 で前
    const BB = lite && (FOGVAT_FV && !globalThis.window?.__apx?.fogvatfv0 && d2 > 5625 && farOf(G0, 'fv', GH_FAR3_R) || hidOf(GB)) || GB;
    const UW = vatLetGo(u) ? null : vatWOf(u), BW = UW && (lite && farOf(UW, 'far', GH_WPN_R) || UW);
    if (!(globalThis.__vatSkip && globalThis.__vatSkip.has(u))) {   // 12/25 F59：確かめの道具（_f59_kake_sample.js の束の兵の欠けの数え）だけが立てる。立てた兵をこの描きの束に入れない（動きの時計・数は同じ）
    put(BB, ev, V, nr ? u.vatL.ncolBase : u.vatL.colBase, fk, G0 === S0 ? 0 : S0.vbase);
    if (BW) put(BW, ev, V, 0);
    globalThis.__vatSeen?.add(u);   // 確かめの道具だけ：このコマに本当に束へ入れた兵
    }
    if (fv && globalThis.__fvDbg) { const D = globalThis.__fvDbg; D.n = (D.n || 0) + 1; D.b = (D.b || 0) + (BB.geo?.index?.count || 0) / 3; D.w = (D.w || 0) + (BW?.geo?.index?.count || 0) / 3; }   // 測りの時だけ
    drawn++;
  }
  // 12/12 F15 ?f15spill：帯の 24 人の枠から漏れた兵（units.js が積む）を束の遠い形で描く。束に載れない兵は vatNo を付けて次のコマから今の体に任せる
  if (F15SPILL && SPILL.list.length) {
    SPILL.drawn = 0;
    for (const u of SPILL.list) {
      if (!u.alive || u.gone || !u.mesh || u.vatOn) continue;
      if (!(eligible(u) && prepareVat(u))) { u._vatNo = true; continue; }
      if (!u.vat) { u.vat = { lx: u.pos.x, lz: u.pos.z, sp: 0, phase: ((u.id || 1) * 0.3819660) % 1, clip: -1, fade: 1, rowA: 0, rowB: 0, fromRow: 0, out0: 0, out1: 0, outW: 0, seed: ((u.id || 1) * 0.6180339) % 1, strideK: 0 }; u.vat.strideK = 0.84 + ((((u.id || 1) * 0.6180339) % 1 * 17.3) % 1) * 0.32; }
      if (!u.vat.var) u.vat.var = vatVar(u);
      stateOf(army, u, u.vatR, dt);
      u.mesh.updateMatrix(); u.mesh.matrixWorld.copy(u.mesh.matrix);
      const e = u.mesh.matrixWorld.elements;
      _sph.center.set(e[12], e[13] + 1, e[14]);
      if (!_fr.intersectsSphere(_sph)) continue;
      if (fogN >= FOGVAT_CAP) break; fogN++;
      const V = u.vat, ev = leanOf(e, V), S0 = u.vatL.shape, G0 = S0.grp && S0.shpGen <= SHPUP.gen && VAT.grp ? S0.grp : S0;
      const cx = cam.position.x - e[12], cz = cam.position.z - e[14], d2 = cx * cx + cz * cz;
      const GB = d2 > XFAR2_D * XFAR2_D && xfarD < Infinity && farOf(G0, 'far2', 0.15) || d2 > VAT.far3D * VAT.far3D && xfarD < Infinity && farOf(G0, 'far3', 0.2) || d2 > xfarD * xfarD && farOf(G0) || G0;
      const BB = FOGVAT_LITE && (FOGVAT_FV && d2 > 5625 && farOf(G0, 'fv', GH_FAR3_R) || hidOf(GB)) || GB;
      const UW = vatWOf(u), BW = UW && (FOGVAT_LITE && farOf(UW, 'far', GH_WPN_R) || UW);
      put(BB, ev, V, u.vatL.colBase, 1, G0 === S0 ? 0 : S0.vbase);
      if (BW) put(BW, ev, V, 0);
      globalThis.__vatSeen?.add(u); SPILL.drawn++; drawn++; u._f15spT = army.time;   // 数えの道具（near_swap）が「束で描いた」と見分ける印
    }
    if (!T14SP) SPILL.list.length = 0;
  }
  drawn += ghostDraw(army, cam, dt);
  if (F24VAT) { const C = FARB.cand; FARB.cand = null; FARB.cd = 0; if (C && FARB.f !== frame && C[0][C[1]] === undefined) { farOf(C[0], C[1], C[2]); if (C[0][C[1]] !== undefined) FARB.pre++; } }
  for (const S of shapes.values()) { fin(S); if (S.far) fin(S.far); if (S.far2) fin(S.far2); if (S.far3) fin(S.far3); if (S.gh3) fin(S.gh3); if (S.gh4) fin(S.gh4); if (S.fv) fin(S.fv); }
  for (const G of topo.values()) { fin(G); if (G.far) fin(G.far); if (G.far2) fin(G.far2); if (G.far3) fin(G.far3); if (G.gh3) fin(G.gh3); if (G.gh4) fin(G.gh4); if (G.fv) fin(G.fv); }
  for (const W of wpns.values()) if (W) { fin(W); if (W.far) fin(W.far); }
  for (const B of HIDB) fin(B);
  VAT.stat.drawn = drawn;
  VAT.stat.fogVat = fogN;
  VAT.stat.drawMs = performance.now() - t0;
}
// 11/22 K609（kaito「一つ一つの隊が少なく見える」）：オンラインの千人の隊は、本物（考えて斬り合う兵）が近くで 35〜90 人だけで、
//   霧の手前は平たい見せかけを描かない決まり（flat_rule.js）なので、隊が数十人に見えていた。本物の後ろの列を、考えない「見せの兵」で埋める。
//   見せの兵は同じ隊の本物の姿・得物・焼いた動き（VAT・立体）をそのまま借りて描くだけ（Unit を作らない＝考え・当たり・骨は無い）。
//   置き場と数は online/army4k.js の ghostTick が毎コマ決める（VAT_GHOST.list）。?ghost=0 で前の見え方
export const VAT_GHOST = { on: !/[?&]ghost=0/.test(qs), list: [], camp: [], drawn: 0, want: [], drawMs: 0, tickMs: 0, drawnSum: 0 };
if (/[?&]f87suke=[12]/.test(qs)) globalThis.__VAT_GHOST = VAT_GHOST;   // 12/23 クラウド F87（?f87suke=1・既定は切）：見せの兵も兵の札（camnear_mask.js）に入れるため
const GV = { out0: 0, out1: 0, outW: 0, var: null, clip: -1 }, _ge = new Float32Array(16);
const GH_FAR3 = !/[?&]ghfar3=0/.test(qs), GH_FAR3_D2 = (+(/[?&]ghfar3d=(\d+)/.exec(qs) || [])[1] || 30) ** 2, GH_WPN_D2 = (+(/[?&]ghwpnd=(\d+)/.exec(qs) || [])[1] || 20) ** 2;
const GH_FAR3_R = +(/[?&]ghfar3r=([\d.]+)/.exec(qs) || [])[1] || 0.05, GH_FAR3_ERR = +(/[?&]ghfar3e=([\d.]+)/.exec(qs) || [])[1] || 2.5, GH_WPN_R = +(/[?&]ghwpnr=([\d.]+)/.exec(qs) || [])[1] || 0.3;
function ghostDraw(army, cam, dt) {
  const GL = VAT_GHOST.camp.length ? VAT_GHOST.list.concat(VAT_GHOST.camp) : VAT_GHOST.list;   // 12/28 T8（?t8jin=1）：本陣の机の二人（camp_life.js）
  VAT_GHOST.drawn = 0;
  if (!VAT_GHOST.on || !GL.length) return 0;
  const tg = performance.now();
  let n = 0;
  const cx0 = cam.position.x, cz0 = cam.position.z;
  for (const g of GL) {
    const u = g.tpl;
    if (!u || u.gone || !u.mesh || !u.vatL || !u.vatR || !u.vatL.shape || u.vatL.gen > COLUP.gen) continue;
    const X = g.x + (g.gx || 0), Z = g.z + (g.gz || 0), cx = cx0 - X, cz = cz0 - Z, d2 = cx * cx + cz * cz;   // gx・gz＝踏み込み（ghost_ugoki.js）
    if (d2 < 36 && !g.keep) continue;   // カメラの六 m 内は新しく出さない（目の前を塞がない）。映っていた兵は落とさず、ghost_depth.js が横へ歩かせる
    _sph.center.set(X, g.y + 1, Z);
    if (!_fr.intersectsSphere(_sph)) continue;
    const R = u.vatR, act = g.clip > 0 && R.clips[g.clip] ? g.clip : -1, mv = act < 0 && g.sp > 0.3;
    if (mv) g.ph = ((g.ph + dt * Math.max(0.5, g.sp / (SRC.vWalk * walkVK(1.3, SRC.vWalk, R.wd))) / R.wd) % 1 + 1) % 1;
    if (act === CLIP.walk) g.ph = ((g.ph + dt * (g.back ? -0.9 : 1.1) / R.wd) % 1 + 1) % 1;
    const run = mv && g.run && R.rd && !!R.clips[CLIP.run];   // 12/28 T8：走る使番（t8_karibito.js）だけ。歩きの足の進みは使わず、走りの足で進める
    if (run) g.phR = (((g.phR || 0) + dt * Math.max(0.7, Math.min(1.35, g.sp / (SRC.vRun * runVK(4.5, SRC.vRun, R.rd)))) / R.rd) % 1 + 1) % 1;
    const clip = act >= 0 ? act : run ? CLIP.run : mv ? CLIP.walk : CLIP.idle, C = R.clips[clip];
    if (!C) continue;
    const [a, b, f] = clipRow(C, run ? g.phR : mv || act === CLIP.walk ? g.ph : act === CLIP.atk || g.fell ? g.ct + (g.fell || 0) : army.time + g.seed * 9);
    GV.out0 = a; GV.out1 = b; GV.outW = f; GV.var = g.var; GV.clip = clip;
    // 向き・大きさは借りる兵の物（隊の向き）、所だけ見せの兵の所へ
    const e = u.mesh.matrixWorld.elements;
    for (let i = 0; i < 16; i++) _ge[i] = e[i];
    // 向きは見せの兵の向き（歩く向き・止まれば敵の方）へ回す（借りる兵の向き u.heading との差を Y で回す）
    const dy = (g.yw ?? g.yaw ?? u.heading) - u.heading, cs = Math.cos(dy), sn = Math.sin(dy);
    for (let c = 0; c < 3; c++) { const x = _ge[c * 4], z = _ge[c * 4 + 2]; _ge[c * 4] = cs * x + sn * z; _ge[c * 4 + 2] = -sn * x + cs * z; }
    // 11/22 kaito（宙に浮く兵）：借りる兵の体の高さの差（e[13] − pos.y）は、借りる兵が描かれていない間（霧の先・隠れ）は古い置き場のままで、
    //   坂を動いた後は何 m もずれて見せの兵が宙に浮いた。足もとの差は一 m の三割までにする（普通は 0）
    const oy = e[13] - u.pos.y;
    _ge[12] = X; _ge[13] = g.y + (oy > 0.3 || oy < -0.3 ? 0 : oy); _ge[14] = Z;
    const ev = leanOf(_ge, GV);
    const nr = d2 < 100 && u.vatL.nshape, fk = d2 >= 400 ? 1 : Math.max(0, (Math.sqrt(d2) - VAT.near) / (20 - VAT.near));
    const S0 = nr ? u.vatL.nshape : u.vatL.shape, G0 = S0.grp && S0.shpGen <= SHPUP.gen && VAT.grp ? S0.grp : S0;
    // 見せの兵は本物より早く粗い形へ（三角を増やし過ぎない）：十五 m より先は 40%・三十 m より先は 15%（軽い大軍の代わりに立つ所）。出来るまでは今の形
    // 12/05 F23b（司令塔「見せの兵が増えた分の三角を減らして」）：見せの兵は軽い大軍の代わりに隊の奥に立つ者。体（4,024 面）は meshopt の far・far2 では
    //   縁と色の継ぎ目に縛られて 1,774 面より減らず、得物も 728 面のままで、見せの兵 258 人で一コマ +644k 面になっていた。
    //   三十 m より先の体は法線と骨の重みを軽く見た meshopt の形（gh3・1,774→1,405 面）、二十 m より先の得物は面の三割の形（728→約 220 面）で描く（前後の写真で見分けが付かない所）。
    //   もっと減る粗い減らし（sloppy・633 面）は 2 倍に寄せると粒立って見えたので既定にしない（?ghf3sloppy=1 で試せる）。
    //   本物の兵の遠い形（far・far2・F13 の far3）は変えない。?ghfar3=0 で前・?ghfar3d=<m>・?ghwpnd=<m> で遠さを替える
    const GB = nr ? G0 : GH4 && !globalThis.__ghFar3Off && !globalThis.__gh4Off && d2 > GH4_D2 && farOf(G0, 'gh4', 0.1) || GH_FAR3 && !globalThis.__ghFar3Off && d2 > GH_FAR3_D2 && farOf(G0, 'gh3', GH_FAR3_R) || d2 > 900 && farOf(G0, 'far2', 0.15) || d2 > 225 && farOf(G0) || G0;
    // 見えない面（体の内・具足の下）を外した形が出来ていればそれで描く（?ghhid=0 で前・globalThis.__ghHidOff で同じコマの比べ）
    const GH = !globalThis.__ghHidOff && hidOf(GB) || GB;
    put(GH, ev, GV, nr ? u.vatL.ncolBase : u.vatL.colBase, fk, G0 === S0 ? 0 : S0.vbase);
    const UW = vatWOf(u), GW = UW && (GH_FAR3 && !globalThis.__ghFar3Off && d2 > GH_WPN_D2 && farOf(UW, 'far', GH_WPN_R) || UW);   // 得物も同じ遠さから面を減らした形（無ければ今の形）
    if (GW) put(GW, ev, GV, 0);
    if (globalThis.__ghDbg) { const D = globalThis.__ghDbg, k = (GB === G0 ? 'full' : GB === G0.gh4 ? 'gh4' : GB === G0.gh3 ? 'gh3' : GB === G0.far2 ? 'far2' : GB === G0.far ? 'far' : '?') + ' d' + (d2 > 2500 ? '>50' : d2 > 900 ? '30-50' : '<30'); D[k] = (D[k] || 0) + 1; const t = (GH.geo?.index?.count ?? GB.mesh?.geometry?.index?.count ?? -1) / 3; D.tri = (D.tri || 0) + t; D.w = (D.w || 0) + ((GW?.geo?.index?.count ?? 0) / 3); D.n = (D.n || 0) + 1; }
    n++;
  }
  VAT_GHOST.drawn = n;
  VAT_GHOST.drawMs += performance.now() - tg;   // 確かめ用の積み（測る側が 0 に戻す）
  return n;
}
// 見せの兵に貸す本物の兵（VAT の姿と動きが出来ている者）か
export function vatGhostTpl(u) { return !!u && u.alive && !u.gone && vatCan(u) && !!u.vatL?.shape; }
// 12/28 T8：今のコマで見せの兵として描けるか（ghostDraw の入口と同じ問い）
export function vatGhostReady(u) { return VAT_GHOST.on && vatGhostTpl(u) && !!u.mesh && !!u.vatR && u.vatL.gen <= COLUP.gen; }
export function vatGhostVar(seed) { return vatVar({ id: seed }); }
function put(B, e, V, w, fk = 1, shp = 0) {
  if (B.n >= B.cap) growBatch(B, B.n + 1);
  const i = B.n++;
  const M = B.mesh.instanceMatrix.array, o = i * 16;
  M.set(e, o);
  M[o] = -M[o]; M[o + 4] = -M[o + 4]; M[o + 8] = -M[o + 8]; M[o + 12] = -M[o + 12];   // 束の左右の映し（growBatch）を打ち消す
  const a = B.vat.array;
  // 上半身のひねり（?vattwist=0 で前）：見た目の向きの遅れ（V.yOff）の八割を、上半身だけ本当の向きへ先に戻す（足は遅れて踏み替えで追う）
  const tw = VTWIST && VAT.yawShow !== false && VAT.twistShow !== false && V.yOff ? -V.yOff * 0.8 : 0;
  a[i * 4] = V.out0; a[i * 4 + 1] = V.out1; a[i * 4 + 2] = Math.min(1, Math.max(0, V.outW)) * 0.998 + 2 * Math.round((Math.max(-1.5, Math.min(1.5, tw)) + 1.5) * 40); a[i * 4 + 3] = w;
  const q = V.var || VAR0, c = B.var.array;
  const v0 = q[0] * fk, v1 = 1 + (q[1] - 1) * fk, v2 = B.mat === MAT_WPN && typeof window !== 'undefined' && window.__k622same ? 0 : q[2] * fk;   // __k622same：得物の角度のずらしを切る（同じコマで前後を撮る時だけ）
  if (!K1217VD || c[i * 3] !== Math.fround(v0) || c[i * 3 + 1] !== Math.fround(v1) || c[i * 3 + 2] !== Math.fround(v2)) {
    c[i * 3] = v0; c[i * 3 + 1] = v1; c[i * 3 + 2] = v2;
    if (i < B.vLo) B.vLo = i; if (i > B.vHi) B.vHi = i;
  }
  if (B.grip) { const wv = Math.min(1, Math.max(0, V.outW)), gg = typeof window !== 'undefined' && window.__apx?.f20gripoff ? 0 : GRIP_G[V.out0 | 0] * (1 - wv) + GRIP_G[V.out1 | 0] * wv;   // __apx.f20gripoff：同じ頁で前の軸（得物の根）に戻す（前後の写真だけ）
    if (B.grip.array[i] !== Math.fround(gg)) { B.grip.array[i] = gg; if (i < B.vLo) B.vLo = i; if (i > B.vHi) B.vHi = i; } }   // 12/19 F20：手が柄のどこを握るか（二つの行の混ぜ）
  if (B.sh && (!K1217VD || B.sh.array[i] !== Math.fround(shp))) { B.sh.array[i] = shp; if (i < B.sLo) B.sLo = i; if (i > B.sHi) B.sHi = i; }
}
// 兵ごとの揺らぎ（一度だけ決める）：褪せ・明るさ・泥（色）と、構えの傾き・向き（姿）。形と絵は使い回し、instance の値だけを替える
const VAR0 = [0, 1, 0, 0, 0];
const hash = (id, k) => { const x = Math.sin((id || 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
function vatVar(u) {
  const id = u.id || 1, f = hash(id, 1);
  // 12/11 F51：小荷駄・人夫（小袖の男の束）は色の揺らぎ（褪せ・明るさ・泥・布の作り分け）を掛けない＝近い人（k697ZMaterial）と同じ小袖の色のまま。構えの傾きは残す
  if (u.type === 'porter' && konidaOf(u)) return [0, 1, 0, (hash(id, 4) - 0.5) * 0.09, (hash(id, 5) - 0.4) * 0.07];
  return [f * f * 0.34, 0.86 + hash(id, 2) * 0.24, hash(id, 3), (hash(id, 4) - 0.5) * 0.09, (hash(id, 5) - 0.4) * 0.07];
}
// 止まった構え（待ち・構え・槍衾）は向きを少しずらし、上体の傾き（前屈み）は歩く間も残す。足もとを軸に回す
const STILL = new Set([CLIP.idle, CLIP.guard, CLIP.idleUp, CLIP.idleHedge]);
const _lm = new THREE.Matrix4(), _lr = new THREE.Matrix4(), _lx = new THREE.Matrix4();
function leanOf(e, V) {
  const yo = VAT.yawShow === false ? 0 : V.yOff || 0;   // 写真の道具は VAT.yawShow を false にして同じコマの前（抑え無し）を撮る
  const q = V.var; if ((!q || !q[4] && !q[3]) && !yo) return e;
  // K622 三回目（kaito「同じ立ち方で棒立ち」）：止まって待つ間だけ、兵ごとの間合いで、時々あたりを見回し（±0.3）・重心を左右へ移す（±2.3°）
  let yw = (q && STILL.has(V.clip) ? q[3] : 0) + yo, sd = 0;
  if (q && k622On && STILL.has(V.clip)) {
    const ph = q[2] * 40 + q[0] * 13, lk = Math.sin(k622T * 0.21 + ph);
    yw += Math.sign(lk) * Math.max(0, Math.abs(lk) - 0.55) / 0.45 * 0.3 * (q[2] > 0.5 ? 1 : -1);
    sd = Math.sin(k622T * 0.33 + ph * 1.7) * 0.04;
  }
  _lr.makeRotationY(yw); _lx.makeRotationX(q ? q[4] : 0); _lr.multiply(_lx);
  if (sd) { _lx.makeRotationZ(sd); _lr.multiply(_lx); }
  return _lm.fromArray(e).multiply(_lr).elements;
}
// 12/17 クラウドさ（K1217UR）：束の兵（vatCrowd）の行列・aVat・aVar・aShp は、入れた人数の分だけ送る（前は器の cap の全部を毎コマ）。?k1217ur=0 で前
const K1217UR = !(typeof location !== 'undefined' && /[?&]k1217ur=0(&|$)/.test(location.search));
function upN(a, n) { if (K1217UR) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); } a.needsUpdate = true; }
// 12/17 クラウドわ（K1217VD）：aVar・aShp は兵ごとに決まった値で、同じ並びのコマでは中身が前と同じ（か 21 UTC の数で一コマ約 5 の送り直し）。
//   put で前の値と Float32 で比べ、変わった行の幅（vLo〜vHi・sLo〜sHi）だけ送る。描く物・値は同じ。?k1217vd=0 で前（毎コマ人数分）
const K1217VD = K1217UR && !(typeof location !== 'undefined' && /[?&]k1217vd=0(&|$)/.test(location.search));
// 12/19 F53（三木 12 秒「兵が折り紙のような橙の板」）：vatDraw は場面の onBeforeRender で回るので、束が描かれない描き（絵札の焼き・他のカメラ）の後の
//   次のコマで、まだ GPU へ送っていない前の幅を clearUpdateRanges が消していた。CPU の配列は新しい値なので、同じ値の間は二度と送られず、
//   GPU に古い aShp（別の姿の頂点の番号）・aVar が残り、近くの兵の形が別の姿の頂点で描かれた（120 コマで aShp 14・aVar 25 回）。
//   送っていない幅が残っている時は、それと今の幅を合わせた一つの幅で送る（送った後は three が幅を空にする）。値は ?k1217vd=0（毎コマ人数分）と同じ。?f53up=0 で前
const F53UP = (typeof location !== 'undefined' && /[?&]f53up=1(&|$)/.test(location.search));
function upLH(a, lo, hi) {
  let s = lo * a.itemSize, e = (hi + 1) * a.itemSize;
  if (F53UP) for (const r of a.updateRanges) { s = Math.min(s, r.start); e = Math.max(e, r.start + r.count); }
  a.clearUpdateRanges(); a.addUpdateRange(s, e - s); a.needsUpdate = true;
}
function fin(B) {
  if (!B.mesh) return;
  B.mesh.count = B.n; B.mesh.visible = B.n > 0;
  if (B.n) {
    upN(B.mesh.instanceMatrix, B.n); upN(B.vat, B.n);
    if (!K1217VD) { upN(B.var, B.n); if (B.sh) upN(B.sh, B.n); if (B.grip) upN(B.grip, B.n); }
    else {
      if (B.vHi >= B.vLo) { upLH(B.var, B.vLo, Math.min(B.vHi, B.n - 1)); if (B.grip) upLH(B.grip, B.vLo, Math.min(B.vHi, B.n - 1)); }
      if (B.sh && B.sHi >= B.sLo) upLH(B.sh, B.sLo, Math.min(B.sHi, B.n - 1));
    }
  }
  B.vLo = B.sLo = 1e9; B.vHi = B.sHi = -1;
  if (B.mesh.parent !== scene && scene) scene.add(B.mesh);
}
export function vatReset(army, sc) {
  preKonRun = null; for (let i = PRE_KON.length; i--;) if (PRE_SEEN.has(PRE_KON[i])) PRE_KON.splice(i, 1); else PRE_SEEN.add(PRE_KON[i]);   // 前の戦の見本を残さない
  SPILL.list.length = 0; SPILL.drawn = 0;   // 前の戦の兵を持ち越さない
  VAT_GHOST.list.length = 0;
  // 11/27 クラウド kaito2（オンラインの一戦目 +93MB）：見せの兵に姿を貸す本物の待ち（want）は vatSelect の中でしか空けず、描かない時や戦の終わりのコマに残った兵から、前の戦の World と Scene が丸ごとたどれた
  VAT_GHOST.want.length = 0;
  for (const u of list) if (u.vatOn) setOn(u, false);
  list.length = 0;
  for (const S of shapes.values()) for (const B of [S, S.far, S.far2, S.far3, S.gh3, S.gh4, S.fv]) if (B && B.mesh) { B.mesh.parent?.remove(B.mesh); B.mesh.dispose(); B.mesh = null; B.cap = 0; }
  for (const G of topo.values()) for (const B of [G, G.far, G.far2, G.far3, G.gh3, G.gh4, G.fv]) if (B && B.mesh) { B.mesh.parent?.remove(B.mesh); B.mesh.dispose(); B.mesh = null; B.cap = 0; }
  for (const W0 of wpns.values()) for (const W of [W0, W0?.far]) if (W?.mesh) { W.mesh.parent?.remove(W.mesh); W.mesh.dispose(); W.mesh = null; W.cap = 0; }
  for (const B of HIDB) if (B.mesh) { B.mesh.parent?.remove(B.mesh); B.mesh.dispose(); B.mesh = null; B.cap = 0; }
  vgeoClear();   // 12/16 クラウドさ K1216VG：束の姿の形の控えも戦ごとに空ける
  looks.clear(); looksC.clear(); colSeen.clear(); colUsed = 0; colEpoch++; nearQ.length = 0; VAT.nearN = 0; COLUP.dirty = false; COLUP.gen = 0; COLUP.at = -99;
  // 焼き終えた組は元にした兵を要らない。持ったままだと前の戦の兵から戦がまるごとたどれた（11/8 docs/crash_1108.md）
  for (const R of rigs.values()) if (R.done || R.failed) R.src = R.u = R.foe = R.friend = R.gen = null;
  // 11/22 クラウド b_osaka 持ち主（K564）：焼き途中で戦を止めた組は src（前の戦の兵）を握ったまま残り、真田丸が丸ごと残っていた。戦を出る時は捨て、次の戦で作り直す
  if (!army) for (const [k, R] of rigs) if (!R.done && !R.failed) rigs.delete(k);
  // 12/24 F84（K564・?f84leak=1 の時だけ）：作り物の人を先に組む元の兵（RIG.preSrc）は、組み上がるか崩れた時しか空けず、iPhone・iPad（MEM_TIGHT）の人の貸し出しの枠が
  //   空かない間は前の戦の兵を握ったまま戦を出て、兵→組→_atFoT→前の戦（Battle）が題へ戻った後も残った（iPad 縦・?tight=1 の d11 の勝ちの締め。
  //   [[Scopes]] のモジュールの変数からの道：crowd_vat.js RIG.preSrc.…group._atFoT）。戦を出る時に元の兵と組みかけの人を放す（次の戦の支度で選び直す）
  if (!army && F84LEAK) { RIG.preSrc = null; if (RIG.build) { try { RIG.build.return?.(); } catch (e) { /* 止められなくても放す */ } RIG.build = null; } if (!RIG.h) RIG.owner = null; }
  lastArmy = army; scene = sc || null;
  // 絵の仕組み（シェーダ）を戦の初めに並べて作り始める（初めて描くコマで固まらない）
  if (sc && VAT.on && !isNoRender()) {
    vatMats();
    ensureTex();
    try {
      const warm = new THREE.Group(), box = new THREE.BoxGeometry(0.01, 0.01, 0.01);
      // 火の照りを使う戦は、照りを足してから温める（照り無しで組んだ二つが無駄になっていた。本能寺 11/19 K374）
      for (const m of [MAT_BODY, MAT_WPN, MAT_SHP]) { try { army?.world?.prepareFireMaterial?.({ material: m }); } catch (e) { /* 照りが無ければそのまま */ } const im = new THREE.InstancedMesh(box, m, 1); im.frustumCulled = false; warm.add(im); }
      COMPILE_ASYNC?.(warm, sc)?.catch?.(() => {});
    } catch (e) { /* 作り始められなくても、描く時に作る */ }
  }
  if (army) army.vatDraw = (cam) => vatDraw(army, cam);
}
// 戦の支度（battle_programs.js）で、火の照りを足した後の描き方も作るための見本（11/17 K365 本能寺：照り無しで温めた描き方が開戦で照り付きに組み直されていた）
let SAMPLE_BOX = null;
export function vatProgramSamples() {
  if (!VAT.on || isNoRender()) return [];
  vatMats();
  ensureTex();
  // 見本の小箱は一つを使い回す（戦の出入りごとに作って返さず、描く側に一つずつ溜まっていた。11/21 木津川口の持ち主）
  const box = SAMPLE_BOX ||= new THREE.BoxGeometry(0.01, 0.01, 0.01);
  return [MAT_BODY, MAT_WPN, MAT_SHP].map((m) => { const im = new THREE.InstancedMesh(box, m, 1); im.frustumCulled = false; im.receiveShadow = true; return im; });
}
// 試し用：中の数
if (typeof window !== 'undefined') { window.__vat = VAT; VAT._rigOf = (u) => rigs.get(rigKey(u)) || null;   /* 12/27 F95：確かめの道具が束の形の焼いた録りの名（R.mc）を読む口。描く物は変えない */ VAT._shapes = shapes; VAT.vg = VGEO_STAT; VAT._tex = () => ({ data: vatData, rows: rowsUsed, TW, WPN }); }
// 12/05 クラウド F13（K737 の数え・道具だけが呼ぶ）：焼いた動きの組ごと・動きごとに、足の一番低い高さ（兵の根から m）と胴の一番大きな傾き（腰→頭の縦からの度）を出す。
//   倒れる動き（die*）は傾いて当たり前なので分けて返す。ゲームの動きは変えない
// 12/05 F12（1.11「槍が手から浮く」中景）：焼いた動きの一コマずつ、握る手（弓は左手）の手のひらと得物の芯（槍・鉄砲・弓・薙刀は柄の線、刀は束の点）の間を数える（数えの口だけ・描きには使わない）
export function vatGripProbe(th = 0.1) {
  const Q = RIG.qh; if (!Q || !vatData) return null;
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), A = new THREE.Vector3(), D = new THREE.Vector3(), out = [];
  const rowM = (row, i) => { const o = (row * TW + i * 3) * 4, d = vatData; return M.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); };
  const bone = (row, k) => { const q = Q[k]; if (!q) return null; return P.set(0, 0, 0).applyMatrix4(q[1]).applyMatrix4(rowM(row, q[0])).clone(); };
  for (const [key, R] of rigs) {
    if (!R || !R.done || !R.clips) continue;
    const w = String(key).split('|')[0]; if (w === 'none') continue;
    const L = w === 'bow' ? 2 : 0, line = w !== 'sword', clips = {};
    R.clips.forEach((c, ci) => { if (!c || !c.n || /^die/.test(CLIPS[ci])) return; let mx = 0, bad = 0, s0 = null, hid = 0;
      for (let r = c.start; r < c.start + c.n; r++) {
        const h = bone(r, L), m = bone(r, L + 1); if (!h) continue; if (m) h.lerp(m, 0.8);
        rowM(r, WPN); const e = M.elements; A.set(e[12], e[13], e[14]); D.set(e[8], e[9], e[10]); if (D.lengthSq() < 1e-8) { hid++; continue; } D.normalize();
        if (!s0) { const hp = bone(r, L), hip = bone(r, 0 + 0); s0 = { h: hp && hp.toArray().map((v) => +v.toFixed(2)), a: A.toArray().map((v) => +v.toFixed(2)) }; }
        const hh = h.toArray(); h.sub(A); if (line) h.addScaledVector(D, -h.dot(D)); const g = h.length(); if (g > mx) { mx = g; s0 = { ...s0, at: r - c.start, wh: hh.map((v) => +v.toFixed(2)), wa: A.toArray().map((v) => +v.toFixed(2)), wd: D.toArray().map((v) => +v.toFixed(2)) }; } if (g > th) bad++; }
      clips[CLIPS[ci]] = { n: c.n, bad, max: +mx.toFixed(3), s0, hid }; });
    out.push({ key, clips });
  }
  return out;
}
// 12/19 F58（?f58sao=1・orphan_flags.js が兵に持たせた幟・馬印の竿を手へ）：焼いた動きの兵の今のコマの手のひら（手と中指の根の間）の場の座標。読むだけ（描きは変えない）
const _fhM = new THREE.Matrix4(), _fhU = new THREE.Matrix4(), _fhP = new THREE.Vector3();
export function vatHandAt(u, side, out) {
  const Q = RIG.qh, V = u && u.vat; if (!Q || !vatData || !V || !u.vatOn || !u.mesh) return null;
  const row = V.outW >= 0.5 ? V.rowB : V.rowA, k = side === 'Left' ? 2 : 0, d = vatData;
  const bone = (q, o3) => { if (!q) return null; const o = (row * TW + q[0] * 3) * 4; _fhM.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); return o3.set(0, 0, 0).applyMatrix4(q[1]).applyMatrix4(_fhM); };
  if (!bone(Q[k], out)) return null; if (bone(Q[k + 1], _fhP)) out.lerp(_fhP, 0.8);
  const M = vatUpperMatrix(u, _fhU); if (!M) return null; return out.applyMatrix4(M);
}
setF58VatHand(vatHandAt);
export function vatProbe() {
  const Q = RIG.q; if (!Q) return null;
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), out = [];
  const at = (row, k) => { const i = [0, 3, 12, 15, 6, 9][k], o = (row * TW + i * 3) * 4, d = vatData; M.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); return P.set(0, 0, 0).applyMatrix4(Q[k]).applyMatrix4(M).clone(); };
  for (const R of rigs.values()) {
    if (!R.done || !R.clips) continue;
    const clips = {};
    R.clips.forEach((c, ci) => { if (!c || !c.n) return; let foot = 9, tilt = 0, end = null, hipLo = 9, hipHi = -9;
      for (let r = c.start; r < c.start + c.n; r++) { const hp = at(r, 0), hd = at(r, 1), lf = at(r, 2), rf = at(r, 3); foot = Math.min(foot, lf.y, rf.y); hipLo = Math.min(hipLo, hp.y); hipHi = Math.max(hipHi, hp.y); if (r === c.start + c.n - 1) end = [hp.y, hd.y, lf.y, rf.y].map((v) => +v.toFixed(2)); const v = hd.sub(hp); tilt = Math.max(tilt, Math.acos(Math.min(1, v.y / Math.max(v.length(), 1e-6))) * 57.3); }
      const mr = c.start + (c.n >> 1), lh = at(mr, 4), rh = at(mr, 5), o = (mr * TW + WPN * 3) * 4, wp = new THREE.Vector3(vatData[o + 3], vatData[o + 7], vatData[o + 11]);   // 得物の根と近い手の間（動きの半ばのコマ）
      let knee = 9; if (RIG.qk) for (let r = c.start; r < c.start + c.n; r++) for (const q of RIG.qk) if (q) { const o2 = (r * TW + q[0] * 3) * 4, d = vatData; M.set(d[o2], d[o2 + 1], d[o2 + 2], d[o2 + 3], d[o2 + 4], d[o2 + 5], d[o2 + 6], d[o2 + 7], d[o2 + 8], d[o2 + 9], d[o2 + 10], d[o2 + 11], 0, 0, 0, 1); knee = Math.min(knee, P.set(0, 0, 0).applyMatrix4(q[1]).applyMatrix4(M).y); }   // K1381：膝の一番低い所
      clips[CLIPS[ci]] = { foot: +foot.toFixed(3), knee: +knee.toFixed(3), tilt: Math.round(tilt), end, hip: [+hipLo.toFixed(2), +hipHi.toFixed(2)], wh: +Math.min(wp.distanceTo(lh), wp.distanceTo(rh)).toFixed(2) }; });
    const feet = {}; for (const nm of ['walk', 'run']) { const c = R.clips[CLIP[nm]]; if (c && c.n) { const f = feet[nm] = []; for (let r = c.start; r < c.start + c.n; r++) { const l = at(r, 2), q = at(r, 3); f.push([l.y, l.z, q.y, q.z]); } } }   // 足の滑りの物差し（tools/v1_suberi_vat.mjs）
    out.push({ key: R.key || '', clips, feet, wd: R.wd, rd: R.rd });
  }
  return out;
}
