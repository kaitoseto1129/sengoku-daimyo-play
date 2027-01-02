// 読み込みや舞台の作り直しをせず、同じ兵・隊・任務・時限の参照を保って戻す。
// 形・材質・素材・音・画面は写さない。十二秒おきの写しを一つだけ持つ（小判のコンティニューの戻り先・K648。開戦の写しは最初の一つ）。
import { retryFresh } from './k1501_make.js';
import { setAssist } from './battle_assist.js';
import { FUDASAIKAI, stampHide } from './guide_1218.js';
import { k1255Down } from './k1255_help.js';
import { fiveGoals } from './goals5.js';
import { stageMark, stageRewind } from './stages.js';
import { musicNow, playMusic } from './audio.js';
import { Unit, Group } from './units_group.js';
import { UNIT_MAT, litterMaterial } from './units_model.js';
import { unfadeGround } from './army_ground.js';
import { noboriAll, poleAll } from './props.js';
import { CONTINUE_KOBAN, canContinue, payContinue, refundContinue } from './continue_koban.js';
import { addEn } from './i18n.js';
import { reduceMotion } from './settings.js';
import { addKan } from './state.js';
import { ZENI1, continuePrice, zeniHave } from './zeni1.js';   // K2011 ?zeni1=1：やり直しを銭で払う（既定は前のまま）
const K399R = !/[?&]k399r=0\b/.test(typeof location !== 'undefined' ? location.search : '');   // 写しの枠を平らに（下の retryTick）。?k399r=0 で前
const K1211_14 = !/[?&]k1211_14=0/.test(typeof location !== 'undefined' ? location.search : '');
// 12/23 K363 mi-f（全65戦の描かずの流し k363_retry_all.js）：進軍の序（march_prologue.js）のある戦は、開戦の写しが行軍の出発の所で取られ、次の写しは戦の時計で十二秒後。
//   着いて二十秒ほどの内に倒れて「この任務からやり直す」を押すと行軍の出発へ戻り、歩き直すか一分待つまで戦の時が止まった（比叡山・小谷・刀根坂）。
//   序が明けたコマにすぐ写し直し、戻る先を「着いた所」にする。?k363pro=0 で前
const K363PRO = !/[?&]k363pro=0/.test(typeof location !== 'undefined' ? location.search : '');
// 12/12 F18（重さ d11）：写しごとに「見た物の Set（seen）」を記録の数（設楽原 290 秒で約 6.7 万）だけ作り直し、写しの記録の索引（byObject）と
//   同じ物を二重に持っていた（古い世代まで残ってから捨てられる物の約 3.3MB／12 秒）。記録した物は索引で見たと分かるので、seen には記録しない物
//   （人の中・束・退場した兵）と、馬の記録で索引が上書きされた物だけを入れる。たどる順・作る記録・戻す先は前と同じ。既定入り（?f18rt=0 で前）
let F18RT = typeof location === 'undefined' || !/[?&]f18rt=0(&|$)/.test(location.search);   // 12/12 司令塔の認めで既定入り
export function __f18rtSet(v) { const was = F18RT; F18RT = !!v; return was; }   // 確かめ用（前と後を同じ頁で比べる）
// K648：続けるのは小判のコンティニューだけ（無料の『直前から再開』『戦の最初から』『援護を強くする』『この局面を易しくする』は無くした）
addEn([['ここから続ける', 'Continue here'], ['やり直し', 'Continues'], [/^コンティニュー　小判(\d+)枚$/, (m) => `Continue (${m[1]} koban)`], [/^小判(\d+)枚を使って、倒れた所から続けます。$/, (m) => `Spend ${m[1]} koban to continue from where you fell.`],
  [/^小判(\d+)枚で続ける$/, (m) => `Pay ${m[1]} koban and continue`], ['使った小判は戻りません。', 'Spent koban cannot be returned.'], ['やめる', 'Cancel'], ['この任務からやり直す', 'Retry this task'], ['次の戦へ進む', 'Go on to the next battle']]);
let payTag = 0;
// 負けと再開（docs/rank_interlude_retry_spec_1108.md 3・kaito 11/8「14分目に死んで最初から、は絶対に避ける」）
// - 区切り（チェックポイント）：段（任務の①②③…）が変わった所・目標を果たした所で写す。加えて、導入の後（2〜4分）・戦況の変わり目（6〜9分）・
//   最終局面の前（10〜13分）の三つの窓のうちに区切りが無ければ、窓の終わりに一つ写す。写しは戦の全部（体力・持ち物・味方と武将の生死・
//   敵の隊・任務・壊れ・火・時刻・空模様・隊列）を持つ。
// - 倒れたら 3〜5 秒は戦場が続き（音は遠のく）、それから「直前から再開」（既定）／「戦の最初から」。
// - 再開では長い会話・済んだ場面を流さず、2 秒だけ「前回まで／現在」を出す。体力が極端に低ければ四割五分まで戻す。
// - 二度目の負けで手がかり一行、三度目で「援護を強くする」「このまま戦う」、四度目から「この局面を易しくする」も（battle_assist.js。その戦だけ）
const Z1N = new WeakMap();   // K2011：その戦で銭を払って続けた数（写しに入らない）
const Z1DEBT = new WeakMap();   // K2011：払い切れなかった分（文）。戦の終わりに褒美から引く
export const Z1STAT = { n: 0, paid: 0, owed: 0, taken: 0 };   // 確かめ用
// 戦の締め（main.js の settle の直後）：付けの分を、その戦の褒美から引く。褒美より多くは取らない・銭を 0 より下にしない
export function z1Settle(rt, G, r) {
  const owe = Z1DEBT.get(rt) || 0; if (!owe || !r || !G) return 0;
  Z1DEBT.delete(rt);
  const take = Math.min(owe, Math.max(0, Math.round((r.reward || 0) * 1000)), Math.max(0, zeniHave(G)));
  if (!take) return 0;
  addKan(G, -take / 1000); r.reward = Math.round((r.reward * 1000 - take)) / 1000; r.kanAfter = G.kan;
  (r.pay = r.pay || []).push({ label: 'やり直し', detail: '', kan: -take / 1000 });
  Z1STAT.taken += take;
  return take;
}
const LOSSES = new WeakMap();   // その戦で負けた数（写しに入らない）
const memories = new WeakMap();
export const RETRY_STAT = { n: 0, records: 0, fresh: 0, jobMs: 0, jobSec: 0, maxStep: 0, acc: 0 };   // 確かめ用：最後の写しの記録の数と、新しく作った記録の数
const HUMAN_KEYS = new Set(['human', '_humanBuild', '_humanBuildLook', '_hq', 'humanPending']);
// 11/25 K643 Sanae：replay3d（勝った後の 3D の見返しの記録の輪・replay_3d.js）は写さない。輪の nodes・par（1300 の配列×60）を
//   十二秒ごとに鍵と値の組で写し、一回の写しの記録の四割（41万の枠と添え字の字 15万）がこれだった。WebKit（iPhone）では
//   JS の山が開戦4分で約125MB 多かった（wk_soak.mjs・WebKitGTK）。中の姿の数（Float32Array）は元から写していないので、戻しても輪は今のまま使う
// 11/26 K675 Sanae（生きている量）：兵の後から作る作り置き（足の地形・群れの間・見張り・向きの点など。`u._x || (u._x = {…})` で
//   無ければその場で作る物）は写さない。兵一人に十あまり・桶狭間5分の写しの記録 6万のうち約1万がこれだった。
//   写しに無い鍵は戻す時に消える（下の restore）ので、戻した次の更新で今まで通り作り直される
const UNIT_SCRATCH = new Set(['_moveTerrain', '_terrainFx', '_mill', '_alv', '_farGap', '_farPinChk', '_nearPinChk', '_farStep', '_farSepP', '_farSepO', '_facePoint', '_pressWant']);
const ROOT_KEEP = new Set(['game', 'hud', 'camera', 'def', 'environmentSound', 'warVoices', 'warSpeech', 'freezer', 'frustum', 'projView', 'replay3d']);
// 12/12 F44（全戦のやり直しの数え・稲葉山でやり直し一回に動かない小物の束 static-batch が一組ずつ増えた）：束（static_batch.js の rt.sb・作りかけの rt.sbBuild・溶接の rt.sbWeld）は
//   開戦 1.5 秒の後に一度だけ作る。写しがそれより前（任務の始めの写し）だと、戻すたびに控えの鍵が消えて束が作り直され、前の束が場面に残って同じ小物を二重に描いた（形の配列も二重に持つ）。
//   動かない舞台の束で戻す物ではないので、写さず今のまま使う。?f44std=0 で前
if (typeof location === 'undefined' || !/[?&]f44std=0(&|$)/.test(location.search)) for (const k of ['sb', 'sbRoot', 'sbBuild', 'sbWeld']) ROOT_KEEP.add(k);

// 写しは数百ミリ秒かかるので、一ミリ秒ずつ何コマかに分けて取る。
// 分けて取る間に動いた分は、物ごとに取った時のまま残る（戻す先は八秒前なので、数コマのずれは見えない）
// prev：前の写し（同じ物の値が変わっていなければ、前の写しの記録をそのまま使う＝新しく作らない。
//   写しは 12 秒ごとに数千の物・数万の鍵を作り直していて、古い写しを捨てる時の GC が重いコマになっていた。10/20 カクつきの係）
// 12/12 F44（司令塔の振り・F53 の量りの続き「記憶の側の一度きりの山」）：写し一回の作り捨て（設楽原 100秒・兵 1466・記録 8.9万で 一回 約 50MB）のうち、
//   鍵の並び（Object.keys が物ごとに新しい配列）約 10MB は残し、書けるかの確かめ（getOwnPropertyDescriptor が鍵ごとに新しい物）約 12MB を作らない（JSC・iPhone でも作る物）。
//   既定入り（?f44snap=0 で前）：書けるかは「作り（constructor）と鍵」ごとに一度だけ確かめて覚える（延ばせる物だけ。鍵の並びの for…in は V8 で別の作り捨てが増え、速さも落ちたのでやめた）
let F44SNAP = !(typeof location !== 'undefined' && /[?&]f44snap=0(&|$)/.test(location.search));   // 12/12 司令塔の決めで既定入り（?f44snap=0 で前）
export function __f44snapSet(v) { const was = F44SNAP; F44SNAP = !!v; return was; }   // 確かめ用（前と後を同じ頁で比べる）
const KVD = typeof location === 'undefined' || !/[?&]k1212kvd=0(&|$)/.test(location.search);   // 12/12 クラウドし：変わった値だけ持つ記録（下の one）
// 12/16 MacBook Kaito（桶狭間の実機 2GB 落ち）：WebKit（JSC・iPhone と iPad の全部）では for…in が兵の形（Structure）ごとに名前の控え（約200の名・形の表）を作り、
//   兵が鍵を足すたびに古い形と控えが鎖に残る。十二秒ごとの写しで、桶狭間は 307 秒で控えの名 116 万・WebKit malloc 1.9GB（WebContent 2.3GB）まで伸びた。
//   JSC では前の Object.keys に戻す（同じ秒で 1.46GB・malloc 1.0GB）。V8（PC の Chrome・Android）は for…in のまま。?k1216uk=1 で JSC でも for…in
const JSC = typeof navigator !== 'undefined' && navigator.vendor === 'Apple Computer, Inc.' && !(typeof location !== 'undefined' && /[?&]k1216uk=1(&|$)/.test(location.search));
const UK = (typeof location === 'undefined' || !/[?&]k1212uk=0(&|$)/.test(location.search)) && !JSC;   // 12/12 クラウドさ：兵の鍵は for…in で使い回しの入れ物へ（下の one）
const KS = [];
// 12/12 F44（司令塔の振り・K564 記憶：設楽原でやり直し一回に約五千の鍵を delete＝兵の作り置き _farGap・_moveTerrain…と組の控え _clear・_hl・quality…）：
//   delete した物は V8 で辞書の形に落ち、大きく遅いまま残った（10回目の生きている物の一位・戻しの入れ物 18.6MB）。既定入り（?f44nodel=0 で前）、兵（Unit）と組（Group）は
//   消さずに undefined を入れる。読む所は全部 `u._x || (u._x = …)`・`?.`・`if (u._x)` の形で、`in`・hasOwnProperty・Object.keys・for…in・JSON で兵と組の鍵の有る無しを見る所は無い
//   （12/12 grep：消える 123 の鍵の全部・兵と組を丸ごと並べる所は写しの道だけ＝undefined の鍵は写して戻すので同じ）
let F44NODEL = !(typeof location !== 'undefined' && /[?&]f44nodel=0(&|$)/.test(location.search));   // 12/12 司令塔の認めで既定入り（?f44nodel=0 で前）
export function __f44nodelSet(v) { const was = F44NODEL; F44NODEL = !!v; return was; }   // 確かめ用
// 12/18 F44（K564 落ちない・既定入り・?f44proto=0 で前）：写しの後に組へ差し替えた働き（g.slotPos＝持ち場の関数。battle_army_kit の K1214WK・比叡山・信貴山・城の中）を、
//   上の noDel が undefined にして作り（Group.prototype.slotPos）を隠し、やり直した次のコマに「g.slotPos is not a function」で戦が止まった（比叡山 やり直し10回の流し・k564_retry_all）。
//   作りの側に同じ名の鍵がある時は、前の通り delete して作りの働きへ戻す（f44nodel より前と同じ姿）
const F44PROTO = typeof location === 'undefined' || !/[?&]f44proto=0(&|$)/.test(location.search);
// 12/19 F44（K564 残り物・?f44litter=1 で入・既定は前のまま）：写しの後に地に落ちた得物・笠は、戻すと散らかりの表（army.litter）が昔へ戻って表から外れるのに、
//   見えている物は下の片付けで触らず場に残った。表に無い物は薄れも数の上限（trimLitter）も効かず、戦の終わりまで転がったまま・後で薄れて隠れた物は記憶だけ残る
//   （比叡山 やり直し15回で一度 hidLitter 1）。表に無い地の物は、見えていても外す（生き返った兵の得物は、この後の手へ付け直しで手に戻る）
const F44LITTER = typeof location !== 'undefined' && /[?&]f44litter=1(&|$)/.test(location.search);
//   外した物は地の印（groundKept・groundAt・groundFadeAt）と薄れも消す。槍の折れた先（army_ground.js fallenKit の F.a・持ち主の無い一片）は、戻した兵がもう一度討たれると
//   また場へ置かれるのに、印が残っていると keepLitter が「もう表にある」と見て表へ入れず、薄れも片付けも効かないまま見えて残った（三木 やり直し10回で二本）
function unGround(o) {
  try { unfadeGround(o); } catch (e) { /* 薄れを戻せなくても印は消す */ }
  const u = o.userData; u.groundKept = false; u.groundAt = undefined; u.groundFadeAt = undefined;
}
// 12/12 F44（司令塔の振り・K564：e09 松川の古い世代のごみの一位＝写しの新しい記録が十二秒生きて捨てられる 6MB/分）：?f44snapbuf=1 の時だけ（既定は前のまま）、
//   新しい写しが出来て古い写しを捨てる時に、新しい写しが使い回さなかった記録の殻（形の記録の位置・大きさの Vector3 ごと・鍵と値の記録・違いの並び d）と記録の並びを取っておき、
//   次の写しで作る記録に上書きして使う。十二秒ごとの取り方・写す中身・戻る先は同じ。鍵と値の並び kv は使い回さない（k1212kvd の記録が前の記録の kv を元として分け合う）
let F44SNAPBUF = typeof location !== 'undefined' && /[?&](f44snapbuf|f76gc)=1(&|$)/.test(location.search);   // 12/26 F76：?f76gc=1 でも入（掃除の山の束）
export function __f44snapbufSet(v) { const was = F44SNAPBUF; F44SNAPBUF = !!v; return was; }   // 確かめ用
// 12/18 F44（K564 落ちない・?f44snapst=1 で入・既定は前のまま）：戻す要の無い動かない表を写さない。
//   ①野の岩・木の幹の当たり（nature_solids.js の circ・nat の印・12/18 に入った表。比叡山で 2195 個）：r と cut は二秒ごとの見直し（natureRecheck）と
//     木を払った跡（clearNatureSolids）で今の絵から決まる物で、絵（束の行列）は写しの外。戻すと絵と当たりがずれる側なので、今のままにする。
//   ②当たりの升の控え（army.solidCollision＝CollisionGrid）：障害物の表（army.solids）から作り直す控えで、中の型付き配列（raw・bounds）は写しの外。
//     升の Map だけ前へ戻すと配列とずれる。写さなければ、戻した障害物の囲みの違いを次の update で拾い直す（戸が動いた時と同じ道）。
//   比叡山 60 秒の写し一つ：記録 55086→約 5.1万（量り prototype/tools/_f44_snapwho.mjs）。
let F44SNAPST = typeof location !== 'undefined' && /[?&]f44snapst=1(&|$)/.test(location.search);
const F84OPEN = typeof location !== 'undefined' && /[?&]f84open=1(&|$)/.test(location.search) && (typeof location === 'undefined' || !new RegExp('[?&]f84x=[^&]*\\bcopy\\b').test(location.search));   // 12/28 F86：?f84x=copy で束の中のこの直しだけ外す（岐阜で束の JS の山が +40MB・どれが上げるかを一つずつ外して測る）   // 12/28 F76：F84 の ?f84open の束（下の startRemember）
export function __f44snapstSet(v) { const was = F44SNAPST; F44SNAPST = !!v; return was; }   // 確かめ用
const SB = { shape: [], kv: [], d: [], kva: [], vals: [], valr: [], recs: null, stat: { reused: 0, pooled: 0 } };
export const SNAPBUF_STAT = SB.stat;
function recycleSnapshot(old, neu) {
  const recs = old && old.recs; if (!recs || !neu || !neu.byObject) return;
  const idx = neu.byObject;
  for (let i = 0; i < recs.length; i++) {
    const r = recs[i]; if (!r || idx.get(r.o) === r) continue;
    if (r.kind === 'shape' && r.pos && SB.shape.length < 50000) { r.o = null; r.children = null; SB.shape.push(r); SB.stat.pooled++; }
    else if (r.vs && !r.vals && SB.kv.length < 100000) { if (r.d && SB.d.length < 50000) { r.d.length = 0; SB.d.push(r.d); } if (!r.d && r.vs.length < 32 && SB.kva.length < 100000) { r.vs.length = 0; SB.kva.push(r.vs); } r.o = null; r.ks = null; r.vs = null; r.d = null; SB.kv.push(r); SB.stat.pooled++; }   // kv は 64 枠より短い物だけ（k1212kvd が元として分け合うのは 64 枠からの物）
    else if (r.vals && SB.valr.length < 50000) { if (SB.vals.length < 50000) { r.vals.length = 0; SB.vals.push(r.vals); } r.o = null; r.vals = null; SB.valr.push(r); SB.stat.pooled++; }
  }
  old.recs = null; recs.length = 0; if (!SB.recs) SB.recs = recs;
}
function shapeRec(o, e, children) {
  const s = SB.shape.pop(); if (!s) return { o, kind: 'shape', pos: o.position.clone(), rx: e.x, ry: e.y, rz: e.z, ro: e.order, scale: o.scale.clone(), visible: o.visible, children };
  SB.stat.reused++; s.o = o; s.pos.copy(o.position); s.rx = e.x; s.ry = e.y; s.rz = e.z; s.ro = e.order; s.scale.copy(o.scale); s.visible = o.visible; s.children = children; return s;
}
function kvRec(o, kind, ks, vs, d, length) {
  const s = SB.kv.pop(); if (!s) return d === undefined ? { o, kind, ks, vs, length } : { o, kind, ks, vs, d, length };
  SB.stat.reused++; s.o = o; s.kind = kind; s.ks = ks; s.vs = vs; s.d = d; s.length = length; return s;
}
// 12/29 T3（K1801 の 7・既定入り・?t3ks=0 で前・docs/specs/t3_kiroku_1229.md）：写しの記録は「鍵, 値, 鍵, 値…」を物ごとに持っていた。兵は一人 九百あまりの鍵の名の並びを人数分くり返し、
//   鍵の枠の九割は同じ並びの写しだった（有岡 60 秒：37.9 万の枠のうち別々の物は 2.8 万）。鍵の並び ks は同じ物を皆で分け合い、物ごとには値 vs だけを持つ。写す中身・戻す順は同じ
const T3KS = typeof location === 'undefined' || !/[?&]t3ks=0(&|$)/.test(location.search);
let KSETS = new Map(), ksetN = 0;   // 長さ → 並びの表（よく使う物を前へ）。増えすぎたら表だけ捨てる（記録が持つ並びは残る）
const KB = [];   // 今の物の鍵を並べる使い回しの入れ物
export const KSET_STAT = { lists: () => ksetN };
function keyList(j, prev) {
  if (T3KS && prev && prev.length === j) { let i = 0; while (i < j && prev[i] === KB[i]) i++; if (i === j) return prev; }
  if (!T3KS || j > 4096) return KB.slice(0, j);
  let L = KSETS.get(j); if (!L) KSETS.set(j, L = []);
  for (let c = 0; c < L.length; c++) {
    const q = L[c]; let i = 0; while (i < j && q[i] === KB[i]) i++;
    if (i === j) { if (c > 0) { L[c] = L[c - 1]; L[c - 1] = q; } return q; }
  }
  if (ksetN >= 6000) { KSETS = new Map(); ksetN = 0; KSETS.set(j, L = []); }
  const q = KB.slice(0, j); L.push(q); ksetN++; return q;
}
const WRITABLE = new WeakMap();
function canWrite(o, k) {
  const C = o.constructor;
  if (!C || (typeof C !== 'function')) { const d = Object.getOwnPropertyDescriptor(o, k); return !!d?.writable; }
  let m = WRITABLE.get(C); if (!m) { m = new Map(); WRITABLE.set(C, m); }
  let w = m.get(k);
  if (w === undefined) { const d = Object.getOwnPropertyDescriptor(o, k); w = !!d?.writable; if (w) m.set(k, true); else return false; }   // 書けない・読むだけの鍵は覚えない（物ごとに違い得る）
  return w;
}
// 12/18 K365 F41（稲葉山の一番長いコマ＝大きな片付け 86〜121ms）：写しごとに索引 byObject（物→記録の Map・稲葉山で数万）を新しく作り、
//   伸びるたびの表の作り直しと出来た表が十二秒生きて古い世代へ上がってから捨てられていた（30〜115秒の古い世代のごみ 約 7MB・_f41_alloc MINOR=0）。
//   戦ごとに一つの索引を使い回し、物ごとの札 { g, r, pg, pr }（今と一つ前の写しの番と記録）を書き替える。写しの番 G の見え方は札の g か pg が G の物だけ＝前と同じ答え。
//   写し終わりに、今の写しで見なかった物の札を数コマに分けて外す（前の Map を捨てたのと同じく、消えた物をつかみ続けない）。?f41ix=1 で入（既定は切）
const F41IX = typeof location !== 'undefined' && /[?&](f41ix|f76gc)=1(&|$)/.test(location.search);   // 12/26 F76：?f76gc=1 でも入
const IXS = new WeakMap();   // 戦（rt）ごとの索引
export function __f41ixSize(rt) { const IX = IXS.get(rt); return IX ? IX.m.size : null; }   // 確かめ用
function ixView(IX, G, size) {
  return { G, size, get(o) { const q = IX.m.get(o); if (q === undefined) return undefined; return q.g === G ? q.r : q.pg === G ? q.pr : undefined; } };
}
function ixWriter(IX, G) {
  const v = ixView(IX, G, 0);
  v.set = (o, r) => {
    let q = IX.m.get(o);
    if (q === undefined) { IX.m.set(o, { g: G, r, pg: -1, pr: undefined }); v.size++; return; }
    if (q.g !== G) { q.pg = q.g; q.pr = q.r; q.g = G; v.size++; }
    q.r = r;
  };
  return v;
}
export function startRemember(rt, extra, prev = null) {
  // 前の写しは、写す間だけ見る。restore の閉包は startRemember の変数を全部つかむので、終わったら手放す
  //   （前の写し→その前の写し…と戦の始めから全部の写しと seen がつながり、捨てた束や人が残っていた。260 秒で WebContent 2GB。10/20）
  let prevMap = prev && prev.byObject || null; prev = null;
  // 索引は rt に持たせない（rt の鍵に置くと写しが索引の中まで歩いて記録が膨らむ）
  let IX = null; if (F41IX) { IX = IXS.get(rt); if (!IX) IXS.set(rt, (IX = { m: new Map(), gen: 0 })); }
  if (IX && prevMap && prevMap.G === undefined) prevMap = null;   // 旗を入れる前の写し（Map）は使わない＝新しく写す
  const prevOf = (o) => prevMap ? prevMap.get(o) : undefined;
  const blocked = new Set([...ROOT_KEEP].map((k) => rt[k]));
  blocked.add(rt.world?.def);
  blocked.add(rt.army?.batch);
  // 11/15 iMac四十 K098 稲葉山「やり直しで弓が直っていない」：一人だけの形の束（army.solo の pools）は描くための入れ物で、
  //   写すと、写した後に返した（dispose した）束が「直前から再開」で Map に戻り、次のコマにもう一度 dispose して毎コマ落ち、
  //   戦が一時停止へ落ちて弓も引き切れなかった（iPhone の真似で 337 回）。batch と同じく写さず、今のまま使う
  if (rt.army?.solo) blocked.add(rt.army.solo);
  // 力の計算の糸へ渡した ArrayBuffer は手放し済み（detached）。写して戻すと postMessage が落ちて戦が止まる（kaito 10/23 稲生 13・25）
  if (rt.army?._bw) blocked.add(rt.army._bw);
  // 舞台の動かない表（草木の間引きの升・近い草の置き場・矢が刺さる木の箱・木の点）は数千の物。戻す物ではないので写さない
  for (const k of ['cullList', 'nearOff', 'missileWood', 'treePoints']) if (rt.world?.[k]) blocked.add(rt.world[k]);
  // 12/12 クラウド k07 佐和山の持ち主：矢の当たりの木の升（projectile_cover.js の army._woodGrid）は missileWood から作る表で、
  //   missileWood を外しても升の側から木の箱（佐和山で 13954 個・矢のたびに _visit を書くので毎回新しい記録）を全部写していた。戻す物ではないので写さない。?k1212wg=0 で前
  if (rt.army?._woodGrid && (typeof location === 'undefined' || !/[?&]k1212wg=0(&|$)/.test(location.search))) blocked.add(rt.army._woodGrid);
  // 12/28 F76（?f84open・1.14 の助け・伊賀 0→6 秒の JS の山の一位＝この写し 12MB）：戻す要の無い作り置きの表を写さない。
  //   ①army._wpnGrid（army.solids から作る武器と壁の升。毎コマ src・数・囲みを見比べ、違えば作り直す＝戻した後も自分で揃う）
  //   ②army.igaCampBoxes（伊賀の陣の小屋の囲み・読み込みで一度作り、後は読むだけ）③野の岩・木の幹の当たり（F44 の ?f44snapst と同じ・動かない）
  const f84 = F84OPEN;
  if (f84 && rt.army?._wpnGrid) blocked.add(rt.army._wpnGrid);
  if (f84 && rt.army?.igaCampBoxes) blocked.add(rt.army.igaCampBoxes);
  const snapst = F44SNAPST || f84;   // 12/18 F44：一つの写しの間は替えない
  if (snapst && rt.army?.solidCollision) blocked.add(rt.army.solidCollision);
  const keep = (o, k) => (o === rt && ROOT_KEEP.has(k)) || (o === rt.army && (k === 'batch' || k === 'solo'));
  // seen・stack は写し終わりに手放す（restore の閉包がこの場の変数を全部つかむので、空にしただけの入れ物も写しの数だけ残っていた。11/25 K643）
  let seen = new Set(), stack = [extra, rt], done = null;
  // 12/12 F18（?f18rt）：記録の並びは前の写しの数で先に取り、push で倍々に伸ばし直さない（終わりにちょうどの長さへ詰める）
  const snapbuf = F44SNAPBUF;   // 一つの写しの間は替えない
  let records; if (snapbuf && SB.recs) { records = SB.recs; SB.recs = null; } else records = F18RT && prevMap ? new Array(prevMap.size) : [];
  const time = rt.t, stageI = stageMark(rt);   // 右上の段の覚えは写しの外（下の near）
  let nRec = 0;
  let byObject = IX ? ixWriter(IX, ++IX.gen) : new Map();
  let pruneIt = null;   // F41IX：写し終わりの札の外し
  // 参照の索引も一ミリ秒の枠で作る。最後に全記録を反転・再走査する山を残さない。
  let fresh = 0;
  const rt18 = F18RT;   // 一つの写しの間は替えない
  const kvd = KVD && !(typeof window !== 'undefined' && window.__apx?.kvd0);   // 12/12 クラウドし：APX kvd0 でも前（確かめ用）
  function record(r) {
    // 12/12 F18：馬の記録（kind horse）は、その物をたどった印にならない（前の seen にも入らなかった）。もうたどった物の索引を馬の記録で上書きする時は seen に残す
    if (rt18 && r.kind === 'horse') { const q = byObject.get(r.o); if (q !== undefined && q.kind !== 'horse') seen.add(r.o); }
    if (rt18) { if (nRec < records.length) records[nRec] = r; else records.push(r); nRec++; } else records.push(r);
    byObject.set(r.o, r); if (!prevMap || prevMap.get(r.o) !== r) fresh++;
  }
  function seenHas(o) { if (!rt18) return seen.has(o); const q = byObject.get(o); return (q !== undefined && q.kind !== 'horse') || seen.has(o); }
  function visit(o) { if (o) stack.push(o); }
  function one(o) {
    if (!o || typeof o !== 'object' || seenHas(o) || blocked.has(o) ||
        ArrayBuffer.isView(o) || o instanceof ArrayBuffer || o.isMaterial || o.isTexture ||
        o.isBufferGeometry || o.isBufferAttribute || o.nodeType || o instanceof WeakMap || o instanceof WeakSet) return;
    if (snapst && o.nat === true && o.k === 'c') { seen.add(o); return; }   // 12/18 F44：野の岩・木の幹の当たり（上の F44SNAPST の訳）
    if (!rt18) seen.add(o);
    if (o.isObject3D) {
      if (o.userData?.hum || o.name === 'unitBatch' || o.isInstancedMesh || o.isBatchedMesh) { if (rt18) seen.add(o); return; }
      // 人の骨・部品は h.bones などから直接参照されるので、その経路でも写さない。
      for (let parent = o.parent; parent; parent = parent.parent) if (parent.userData?.hum) { if (rt18) seen.add(o); return; }
      // 模型の内部を歩かない。兵の姿勢は次の更新で描き直す。
      const children = o.children.some((c) => c.name === 'unitBatch')
        ? o.children.filter((c) => c.name !== 'unitBatch') : o.children;
      // 馬の生き死に（userData.horse の dead・deadT）は馬の中なので写しに入らず、戻すと「生きて乗っている騎馬の馬が倒れたまま」になった
      //   （K313 kaito 11/15「直前からやり直すが毎回バグる」：天王寺で戻した後、乗り手は生きて馬だけ死んだ形。11/15 クラウドか）
      const H = o.userData?.horse;
      if (H && typeof H === 'object') {
        const hr = prevOf(H);
        if (hr && hr.kind === 'horse' && hr.dead === !!H.dead && (!H.dead || hr.deadT === H.deadT)) record(hr);
        else record({ o: H, kind: 'horse', dead: !!H.dead, deadT: H.deadT || 0 });
      }
      const r = prevOf(o);
      // 11/15 K313（全戦）：向きは四元数でなく角度（rotation の x・y・z）で覚えて戻す。四元数から戻すと角度が（π, 180°−向き, π）の
      //   書き方に化け、兵の動きが毎コマ y（向き）だけを書くので、戻した兵が逆を向いたり裏返ったりしていた（設楽原：戻した直後に71人）
      const e = o.rotation;
      if (r && r.kind === 'shape' && r.visible === o.visible && r.pos.equals(o.position) && r.rx === e.x && r.ry === e.y && r.rz === e.z && r.ro === e.order && r.scale.equals(o.scale) && sameList(r.children, children)) { record(r); return; }
      if (snapbuf) record(shapeRec(o, e, children));
      else record({ o, kind: 'shape', pos: o.position.clone(), rx: e.x, ry: e.y, rz: e.z, ro: e.order,
        scale: o.scale.clone(), visible: o.visible, children });
      return;
    }
    if (o instanceof Map || o instanceof Set) {
      const r = prevOf(o);
      let entries;
      if (r && r.kind === (o instanceof Map ? 'map' : 'set') && sameEntries(r.entries, o)) { entries = r.entries; record(r); }
      else { entries = [...o]; record({ o, kind: o instanceof Map ? 'map' : 'set', entries }); }
      for (const e of entries) { if (o instanceof Map) { visit(e[0]); visit(e[1]); } else visit(e); }
      return;
    }
    // 骨入りの人（humans.js の h）は、自分の鍵の値だけ覚えて中へは入らない。
    //   中（動きの mixer・骨の表・指の配列など）は一人 800 個の物・5000 の鍵があり、三つの写しで 30 万個の Map になって
    //   iPhone の WebContent を 2GB まで押し上げていた（10/19）。姿勢と動きは戻した次の更新で u の状態から描き直される
    const r = prevOf(o);
    // 兵の骨入りの人（u.human）と作りかけ（_humanBuild）は写さず、戻す時も今の物をそのまま使う。
    //   写すと、捨てた人（evictHidden）が三つの写しに残り続ける（森部 70 秒で生きている人 80 に対し mixer 148・骨 1 万。10/20）。
    //   姿勢と動きは戻した次の更新で u の状態から描き直される
    // 11/18 夜50-47 K210：骨の人を一度も借りなかった兵（遠い兵）は 'human' の鍵を持たず、兵と見なされずに退場した後も中まで写されていた
    //   （稲葉山 300 秒で退場兵 3190 人分・中の物 8 万個・約 20MB が三つの写しに残り、記憶が毎分 7〜11MB 伸びた）。兵の作り（Unit）でも見る
    const isUnit = o instanceof Unit || ('human' in o && 'mesh' in o && 'pos' in o);
    // 退場した兵（遠景へ戻した・片付けた骸）は二度と出ないので写さない。戻す先で生きていた兵は、その時の写しに記録がある。
    //   写すと、起こしては戻す兵が写しのたびに増え、古い兵まで抱えて記憶が伸び続けた（10/31 設楽原・三木）
    if (isUnit && o.gone && !o.alive && !o.name && !o.isCourier && !o.civ && !o.group?.isRunner) { if (rt18) seen.add(o); return; }
    // 12/12 クラウドさ（K365 重さ・全戦共通・?k1212uk=0 で前）：兵の鍵の並びを Object.keys で作ると兵一人に九百あまりの新しい配列（写し一回 約11MB の作り捨て）。
    //   兵（Unit の作り）は for…in で使い回しの入れ物 KS へ並べる（同じ形の兵は形の控えを読むだけ）。順は Object.keys と同じ（Unit の継ぎの字は数えられない作りの物だけ・hasOwn は遅くなるので付けない）
    let keys, nk;
    if (UK && o instanceof Unit) { nk = 0; for (const k in o) KS[nk++] = k; keys = KS; }
    else { keys = Object.keys(o); nk = keys.length; }
    // 消えた兵（沈み終えた亡骸・退いて消えた者）は自分の鍵だけ覚えて中へは入らない。もう動かず、戻す先でも消えたまま
    //   （10/31：援軍のたびに消えた兵の中身まで三つの写しが抱え、iPhone の記憶が毎分 6〜7MB 増えて三木・設楽原が落ちた）
    const shallow = !!(o.root && o.root.userData && o.root.userData.hum === o) || (isUnit && o.gone && !o.alive);
    // 11/25 K643 Sanae：穴も名前の鍵も無い配列（写しの配列のほとんど）は、値だけを並べて持つ（vals）。鍵と値の組（kv）だと
    //   添え字の字（"0"〜"1299"）が要素ごとに一つずつ作られて写しに残り、WebKit（iPhone）では写し一つが JSC の山で約 32MB になっていた。
    //   戻す時は長さと値を同じに戻すので、今までと同じ物に戻る。穴・名前の鍵・延ばせない配列は今まで通り kv
    if (Array.isArray(o) && Object.isExtensible(o) && nk === o.length && (o.length === 0 || keys[o.length - 1] === String(o.length - 1))) {
      const n = o.length;
      if (r && r.vals && r.vals.length === n) {
        let same = true;
        const vals = r.vals;
        for (let i = 0; i < n; i++) if (vals[i] !== o[i]) { same = false; break; }
        if (same) {
          record(r);
          for (let i = 0; i < n; i++) { const v = vals[i]; if (v && typeof v === 'object') stack.push(v); }
          return;
        }
      }
      let vals; if (snapbuf && SB.vals.length) { vals = SB.vals.pop(); for (let i = 0; i < n; i++) vals[i] = o[i]; vals.length = n; } else vals = o.slice();
      for (let i = 0; i < n; i++) { const v = vals[i]; if (v && typeof v === 'object') stack.push(v); }
      if (snapbuf && SB.valr.length) { const s = SB.valr.pop(); s.o = o; s.kind = 'array'; s.vals = vals; s.length = n; SB.stat.reused++; record(s); } else record({ o, kind: 'array', vals, length: n });
      return;
    }
    // 前の写しと同じ鍵・同じ値なら、前の記録をそのまま使う（中の物はこれまでどおりたどる）
    // 鍵と値は一つの平らな配列 [鍵, 値, 鍵, 値…] に持つ（10/31 c_leak2：記録ごとの Map が三つの写しで数万個になり、
    //   記憶の多くを占めていた）。鍵の順は Object.keys の順なので、前の記録とは順に見比べる
    // 12/12 クラウドし（K365 重さ・全戦共通・?k1212kvd=0 で前）：兵（Unit）は鍵が九百あまりあり、十二秒の間に変わるのは二十ほど
    //   （設楽原 100秒：新しく作った kv の枠 379万のうち値の変わった枠 8万＝2%）。それでも写しのたびに全部の鍵と値の並び（兵一人 約15KB）を作り直し、
    //   十二秒生きて古い世代に上がってから一度に捨てられ、200〜300MB の大きな GC の落ち（佐和山 110〜143ms のコマ）になっていた。
    //   鍵の並びが前と同じなら、前の記録の並び（kv）をそのまま元にし、元と違う値だけを d（[枠, 値, …]）に持つ。違いが元の四分の一を越えたら作り直す。戻す中身は同じ
    if (kvd && r && r.vs && r.length === o.length && r.vs.length >= 32) {
      const base = r.vs, bk = r.ks, pd = r.d;
      let n = 0, pi = 0, keysOk = true, samePrev = true, diff = null;
      const ext = Object.isExtensible(o);
      for (let ki = 0; ki < nk; ki++) { const k = keys[ki];
        if (keep(o, k) || (isUnit && (HUMAN_KEYS.has(k) || UNIT_SCRATCH.has(k)))) continue;
        if (!(ext && bk[n] === k)) { if (F44SNAP && ext ? !canWrite(o, k) : !Object.getOwnPropertyDescriptor(o, k)?.writable) continue; }
        if (bk[n] !== k) { keysOk = false; break; }
        const v = o[k], bv = base[n];
        let pv = bv;
        if (pd && pi < pd.length && pd[pi] === n) { pv = pd[pi + 1]; pi += 2; }
        if (v !== pv) samePrev = false;
        if (v !== bv) (diff || (diff = snapbuf && SB.d.pop() || [])).push(n, v);
        n++;
      }
      if (keysOk && n === base.length && (!diff || diff.length * 2 <= base.length)) {
        const rec = samePrev ? r : snapbuf ? kvRec(o, r.kind, bk, base, diff, o.length) : { o, kind: r.kind, ks: bk, vs: base, d: diff, length: o.length };
        record(rec);
        if (!shallow) {
          const d = rec.d; let di = 0;
          for (let i = 0; i < base.length; i++) {
            let v = base[i];
            if (d && di < d.length && d[di] === i) { v = d[di + 1]; di += 2; }
            if (v && typeof v === 'object') stack.push(v);
          }
        }
        return;
      }
    } else if (r && r.vs && !r.d && r.length === o.length) {
      let n = 0, same = true;
      const pks = r.ks, vs = r.vs;
      // K727（11/28 クラウド kaito2）：前の写しで書けた鍵（kv の同じ順の鍵）は、鍵ごとの getOwnPropertyDescriptor（毎回 新しい物を一つ作る）を省く。
      //   十二秒ごとに全部の物の全部の鍵で作り捨て、WebKit（描かず・稲葉山）の作り捨て 108〜123MB/戦の秒のうち約十五が写しだった。凍らせた物・延ばせない物は今まで通り一つずつ見る
      const ext = Object.isExtensible(o);
      for (let ki = 0; ki < nk; ki++) { const k = keys[ki];
        if (keep(o, k) || (isUnit && (HUMAN_KEYS.has(k) || UNIT_SCRATCH.has(k)))) continue;
        if (!(ext && pks[n] === k)) { if (F44SNAP && ext ? !canWrite(o, k) : !Object.getOwnPropertyDescriptor(o, k)?.writable) continue; }
        if (pks[n] !== k || vs[n] !== o[k]) { same = false; break; }
        n++;
      }
      if (same && n === vs.length) {
        record(r);
        if (!shallow) for (let i = 0; i < vs.length; i++) { const v = vs[i]; if (v && typeof v === 'object') stack.push(v); }
        return;
      }
    }
    // 入れ物はちょうどの大きさで先に取る（push で伸ばすと、余りの枠が写しの数だけ残る。11/25 K643）
    let vs, j = 0;
    // K727：前の写しの鍵の並び（pk）と順に合う鍵は書ける物として、getOwnPropertyDescriptor を省く（上と同じ）
    const pk = r && r.vs && Object.isExtensible(o) ? r.ks : null; let p = 0;
    {
    const ext2 = F44SNAP && Object.isExtensible(o);
    vs = snapbuf && nk < 32 && SB.kva.length ? SB.kva.pop() : nk < 4096 ? new Array(nk) : [];
    for (let ki = 0; ki < nk; ki++) { const k = keys[ki];
      if (keep(o, k) || (isUnit && (HUMAN_KEYS.has(k) || UNIT_SCRATCH.has(k)))) continue;
      if (pk && pk[p] === k) p++;
      else if (ext2 ? !canWrite(o, k) : !Object.getOwnPropertyDescriptor(o, k)?.writable) continue;
      const v = o[k];
      KB[j] = k; vs[j++] = v; if (!shallow && v && typeof v === 'object') stack.push(v);
    }
    }
    vs.length = j;
    const ks = keyList(j, r && r.ks);
    if (snapbuf) record(kvRec(o, Array.isArray(o) ? 'array' : 'object', ks, vs, undefined, o.length));
    else record({ o, kind: Array.isArray(o) ? 'array' : 'object', ks, vs, length: o.length });
  }
  // budgetMs ずつ進める。終われば写し（restore を持つ物）を返し、まだなら null
  return { step(budgetMs) {
    if (done) return done;
    const t0 = performance.now();
    let n = 0;
    while (stack.length) {
      one(stack.pop());
      if (budgetMs > 0 && (++n & 7) === 0 && performance.now() - t0 > budgetMs) return null;
    }
    if (IX) {   // 今の写しで見なかった物の札を外し、見た物の一つ前の記録を手放す（数コマに分ける）
      const G = byObject.G;
      if (!pruneIt) pruneIt = IX.m.entries();
      for (;;) {
        const it = pruneIt.next(); if (it.done) break;
        const q = it.value[1];
        if (q.g !== G) IX.m.delete(it.value[0]); else { q.pg = -1; q.pr = undefined; }
        if (budgetMs > 0 && (++n & 63) === 0 && performance.now() - t0 > budgetMs) return null;
      }
      pruneIt = null;
    }
    return finish();
  } };
  function finish() {
  // 写し終わりに前の写し・seen・blocked を手放す（閉包が戦の始めからの写しを鎖でつかまないように）
  prevMap = null; seen = null; blocked.clear(); stack = null;
  if (rt18) records.length = nRec;   // 12/12 F18：先に取った余りを落とす（中身と順は push と同じ）
  RETRY_STAT.records = records.length; RETRY_STAT.fresh = fresh; RETRY_STAT.n++;
  // 索引は返す物だけが持つ（restore の閉包に残すと、外しても捨てられない）
  const index = byObject; byObject = null;
  // 12/12 F44：写しの時に場にあった幟・旗竿の控え（戦の筋書きが写しの後に立てた幟は、戻すと筋書きがもう一度立てる＝二重になる）
  const flagsThen = F44STD ? { n: new Set(noboriAll()), p: new Set(poleAll()) } : null;
  // 12/23 K363 kaito「二体出てくる」（金ヶ崎の森可成）：写しは何コマにも分けて取るので、その間に討たれた者は、先に「生きている」と写され、
  //   後に写した軍の表には代わりの援けも載る。戻すと二人とも立っていた。写し終わりに討たれていた者を控え、戻した後も討たれたままにする（全戦共通。?k363=0 で前）
  const deadThen = K363 ? (rt.army?.units || []).filter((u) => (!u.alive || u.gone) && !u.isPlayer && index.get(u)) : null;
  return (done = { time, stageI, byObject: index, flagsThen, recs: snapbuf ? records : null, restore() {
    // 記録の順は変えず、戻す時だけ末尾からたどって従来の復元順を保つ。
    const DELLOG = typeof globalThis !== 'undefined' ? globalThis.__f44delLog : null;   // 12/12 F44 量りの口：戻しで消す鍵を作りと鍵ごとに数える（無ければ何もしない）
    for (let i = records.length - 1; i >= 0; i--) {
      const r = records[i], o = r.o;
      if (r.kind === 'shape') {
        o.position.copy(r.pos); o.rotation.set(r.rx, r.ry, r.rz, r.ro); o.scale.copy(r.scale); o.visible = r.visible;
        if (r.children !== o.children) {
          for (let i = o.children.length - 1; i >= 0; i--) if (o.children[i].name !== 'unitBatch' && !r.children.includes(o.children[i])) o.remove(o.children[i]);
          for (const child of r.children) if (child.parent !== o) o.add(child);
        }
        o.updateMatrix(); o.updateMatrixWorld(true);
      } else if (r.kind === 'horse') {
        // 死んだ馬を生きていた時へ戻す：倒れの姿勢（横倒し・沈み）と、骨入りの馬の「倒れる」一度きりの動きも消す
        if (o.dead && !r.dead) {
          o.pose?.rotation.set(0, 0, 0); o.pose?.position.set(0, 0, 0);
          if (o.real && o.real.oneK === 'death') { o.real.oneK = null; o.real.oneT = 0; }
        }
        o.dead = r.dead; o.deadT = r.deadT;
      } else if (r.kind === 'map' || r.kind === 'set') {
        o.clear(); for (const e of r.entries) { if (r.kind === 'map') o.set(e[0], e[1]); else o.add(e); }
      } else if (r.vals) {
        // 値だけで持った配列：長さと値を戻し、写しの後に足された名前の鍵があれば外す（kv の時と同じ姿に戻す）
        const vals = r.vals, n = vals.length;
        o.length = n;
        for (let i = 0; i < n; i++) o[i] = vals[i];
        const ks = Object.keys(o);
        if (ks.length !== n) for (const k of ks) if (String(+k) !== k) { const d = Object.getOwnPropertyDescriptor(o, k); if (d?.writable && d.configurable) delete o[k]; }
      } else {
        // 11/18 夜50-47 K210：骨の人を一度も借りなかった兵（遠い兵）は 'human' の鍵を持たず、兵と見なされずに退場した後も中まで写されていた
    //   （稲葉山 300 秒で退場兵 3190 人分・中の物 8 万個・約 20MB が三つの写しに残り、記憶が毎分 7〜11MB 伸びた）。兵の作り（Unit）でも見る
    const isUnit = o instanceof Unit || ('human' in o && 'mesh' in o && 'pos' in o);
        const ks = r.ks, vs = r.vs;
        const noDel = F44NODEL && (o instanceof Unit || o instanceof Group);   // 12/12 F44：兵と組は鍵を消さず undefined にする（下の F44NODEL）
        let had = null;
        for (const k of Object.keys(o)) {
          if (keep(o, k) || (isUnit && HUMAN_KEYS.has(k))) continue;
          const d = Object.getOwnPropertyDescriptor(o, k);
          if (!(d?.writable && d.configurable)) continue;
          if (!had) { had = new Set(ks); }
          if (!had.has(k)) { if (DELLOG) { const c = (o.constructor && o.constructor.name || '?') + '.' + k; DELLOG.set(c, (DELLOG.get(c) || 0) + 1); } if (noDel && !(F44PROTO && k in Object.getPrototypeOf(o))) o[k] = undefined; else delete o[k]; }
        }
        // K727：写した後に書けなくなった鍵（凍らせた・読むだけにした）があっても、ほかの鍵は戻す
        for (let i = 0; i < ks.length; i++) { try { o[ks[i]] = vs[i]; } catch (e) { /* 書けない鍵は今のまま */ } }
        const d = r.d;   // 12/12 クラウドし：元（kv）と違う値だけ持つ記録は、その枠の値で上書きする
        if (d) for (let i = 0; i < d.length; i += 2) { try { o[ks[d[i]]] = d[i + 1]; } catch (e) { /* 書けない鍵は今のまま */ } }
        if (r.kind === 'array') o.length = r.length;
      }
    }
    // 近くの兵を探す升目は、型付き配列（写さない＝今のまま）と普通の配列（写す＝昔に戻る）の組なので、戻すとちぐはぐになり
    //   forNear が undefined の兵を渡して戦が止まる（樫井：討たれて「少し前から」で player.js:48）。戻した兵で升目を作り直す
    try { rt.army?.rebuildGrid?.(); } catch (e) { /* 次のコマの更新で作り直される */ }
    if (deadThen) for (const u of deadThen) if (u.alive) { u.alive = false; u.gone = true; u.hp = 0; u.mesh?.parent?.remove(u.mesh); RETRY_STAT.stillDead = (RETRY_STAT.stillDead || 0) + 1; }
    // 生きているのに体が場面に無い兵：写しの後に討たれて片付いた（despawn・骸の片付け）者は、戻すと生き返るのに、体は場面から外れたままだった。
    //   見えない兵が本人の四十歩の内に二、三人立ち、斬り合っていた（桶狭間・普段は 0 人）。休ませて外した体（idle_park・idle_far が元の親を控えている）はそのまま
    if (K363 && rt.scene) for (const u of rt.army?.units || []) if (u.alive && !u.gone && u.mesh && !u.mesh.parent && !(u.idleSkip && (u._ipParent || u._kyParent))) { rt.scene.add(u.mesh); RETRY_STAT.rebody = (RETRY_STAT.rebody || 0) + 1; }
    try { reseatRiders(rt.army); } catch (e) { /* 乗り直しが出来なくても戦は続ける */ }
    try { sweepLaterFlags(rt, flagsThen); } catch (e) { /* 外せなくても戦は続ける */ }
    try { sweepOrphanStandards(rt); } catch (e) { /* 外せなくても戦は続ける */ }
  } });
  }
}
// 写しの形の記録の children は three の生きた配列そのもの（写しの後に足し引きしても同じ配列）なので、親子の付け替えは戻らない。
//   馬を討たれて降りた騎馬は、戻すと「乗っている」に戻るのに、馬は地に倒れたまま・乗り手の体は鞍の入れ物の外で、
//   馬の無い騎馬が宙に浮いて走った（K313 kaito 11/15「直前からやり直すが毎回バグる」・天王寺で確かめ。11/15 クラウドか）。
//   乗っている／いないの印（u.mounted・u.horse は戻っている）に合わせて、馬・鞍の入れ物・乗り手の体の親を付け直す。
//   位置と向きは形の記録で戻っているので、親だけを替える（units.js の setMounted と同じ組み）
// 12/12 F44（全戦のやり直しの数え・稲生でやり直し一回に幟四本・姉川で三本）：写しの後に戦の筋書き（runScriptOrders・段の替わり）が立てた幟と旗竿は、
//   戻すと筋書きの「済み」の印だけが昔に戻ってもう一度立てられ、前の周の幟も一覧（props.js NOBORI_ALL・POLE_ALL＝写しに入らない）に残って兵に持たされ、
//   見えたまま増えた。写しの時の一覧に無い幟・旗竿を場から外し、一覧からも抜く
function sweepLaterFlags(rt, then) {
  if (!F44STD || !then) return;
  const N = noboriAll();
  for (let i = N.length - 1; i >= 0; i--) { const f = N[i]; if (then.n.has(f)) continue; const g = f && f.parent; if (g) { const u = g.userData && g.userData.k2Holder; if (u && u._k2Flag === g) u._k2Flag = null; if (g.parent) g.parent.remove(g); } N.splice(i, 1); RETRY_STAT.flagSwept = (RETRY_STAT.flagSwept || 0) + 1; }
  const P = poleAll();
  for (let i = P.length - 1; i >= 0; i--) { const g = P[i]; if (then.p.has(g)) continue; if (g && g.parent) g.parent.remove(g); P.splice(i, 1); RETRY_STAT.flagSwept = (RETRY_STAT.flagSwept || 0) + 1; }
}
// 12/11 F44（K564 漏れ探し・伊達 e02 小浜「この任務からやり直す」のたびに場面の物が増える）：写しの後に持たせた隊旗（battle.js scanStandards の g.stds）は、
//   戻すと隊の側の控え（g.stds・g._stdChecked）だけが昔に戻り、次の一秒で新しい隊旗が作られる。古い隊旗は場面の直下（遠い旗持ち・本陣・倒れた旗）に
//   残り、誰も動かさない旗が見えたまま、やり直すたびに一〜数本ずつ増えた（40 回で 16 本）。戻した直後に、どの隊の控えにも無い隊旗を場面から外す。?f44std=0 で前
const K363 = typeof location === 'undefined' || !/[?&]k363=0(&|$)/.test(location.search);
const F44STD = typeof location === 'undefined' || !/[?&]f44std=0(&|$)/.test(location.search);
function sweepOrphanStandards(rt) {
  if (!F44STD || !rt.scene || !rt.army?.groups) return;
  let own = null;
  const ch = rt.scene.children;
  for (let i = ch.length - 1; i >= 0; i--) {
    const s = ch[i];
    if (!s.userData || !s.userData.std) continue;
    if (!own) { own = new Set(); for (const g of rt.army.groups) if (g.stds) for (const x of g.stds) own.add(x); }
    if (own.has(s)) continue;
    const u = s.userData.carrier; if (u && u.stdHeld && !u._f44StdKeep) { let held = false; for (const x of own) if (x.userData.carrier === u) { held = true; break; } if (!held) u.stdHeld = false; }
    rt.scene.remove(s); RETRY_STAT.stdSwept = (RETRY_STAT.stdSwept || 0) + 1;
  }
  // 兵の体も同じ：写しの後に湧いた兵は、戻すと軍の表（army.units）から消えるのに体（units.js addUnit が場面の直下に置く根）は場面に残った
  //   （e02 小浜：やり直し一回ごとに四人・40 回で 150 余り。隠れていれば記憶だけ、見えていれば誰も動かさない兵が立ったまま残る）。表に居ない兵の体を外す
  let mine = null;
  for (let i = ch.length - 1; i >= 0; i--) {
    const o = ch[i];
    if (!o.userData || !o.userData.unitRoot) continue;
    if (!mine) { mine = new Set(); for (const u of rt.army.units) if (u.mesh) mine.add(u.mesh); }
    if (mine.has(o)) continue;
    rt.scene.remove(o); RETRY_STAT.rootSwept = (RETRY_STAT.rootSwept || 0) + 1;
  }
  // 12/11 F44 続き（毛利 m05 月山・やり直し 59 回で材質 169→395）：写しの後に初めて作った置き場（筒先の火と硝煙の束・血の染みの置き場・矢の雨の束・槍の血・首の袋）も、
  //   戻すと控え（army.flashBatch・army.stainInst・player._spearBlood・rt.meritBag）だけが消えて次に作り直され、古い物が場面・得物・本人の体・画面（袋のぼかしの丸）に残った。
  //   今の控えでない物を外して返す（絵は使い回しなので返さない）
  const A = rt.army, drop = (o) => { o.parent?.remove(o); try { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); } catch (e) { /* 返せなくても外してある */ } RETRY_STAT.poolSwept = (RETRY_STAT.poolSwept || 0) + 1; };
  let nagNow = null, fireNow = null, armyNow = null;
  let effMats = null, effLists = null;
  const effNow = (o) => {   // 今の束の表に無い、束の材質の札か
    if (!effMats) { effMats = new Set(); effLists = new Set(); const W = rt.world; for (const E of [W?.farFires, W?.smokeCol?.far]) if (E && E.material && E.list) { effMats.add(E.material); for (const s of E.list) effLists.add(s); } }
    return effMats.has(o.material) && !effLists.has(o);
  };
  for (let i = ch.length - 1; i >= 0; i--) {
    const o = ch[i];
    if ((o.name === 'flashBatch' || o.name === 'smokeBatch') && o !== A.flashBatch?.mesh && o !== A.smokeBatch?.mesh) drop(o);
    else if (o.userData && o.userData.rainPart) { const R = A._rain; if (!(R && (o === R.fly || o === R.stuck || o === R.dots || R.rings.includes(o) || R.shadows.includes(o)))) { rt.scene.remove(o); RETRY_STAT.poolSwept = (RETRY_STAT.poolSwept || 0) + 1; } }   // 矢の雨の束（形・材質はほかと分け合うので返さず外すだけ）
    else if (o.userData && o.userData.groundKept && (F44LITTER || !o.visible) && !(A.litter && A.litter.includes(o))) { rt.scene.remove(o); if (F44LITTER) unGround(o); RETRY_STAT.poolSwept = (RETRY_STAT.poolSwept || 0) + 1; }   // 地に落ちて薄れ切った得物・笠・体（散らかりの表 army.litter に無く、隠れたまま場面に残る・e07 葛西でやり直し一回に四つ）。見えている物は触らない
    else if (o.userData && o.userData.nagareSmoke) { if (!nagNow) { nagNow = new Set(); for (const n of rt.flags?._nagare?.cols || []) for (const p of n.list) nagNow.add(p.s); } if (!nagNow.has(o)) drop(o); }   // 戦の流れの煙の柱（sen_nagare.js・桶狭間でやり直し一回に七枚が止まったまま残った）
    else if (o.userData && o.userData.firePart) { if (!fireNow) { fireNow = new Set(); for (const f of rt.world?.fires || []) { fireNow.add(f.flame); fireNow.add(f.inner); fireNow.add(f.glow); } } if (!fireNow.has(o)) { rt.scene.remove(o); RETRY_STAT.poolSwept = (RETRY_STAT.poolSwept || 0) + 1; } }   // 筋書きが写しの後に点けた火（world.fires に無い炎・芯・照り。姉川でやり直し一回に三つ）
    else if (o.userData && o.userData.distantArmy) {   // 遠い軍勢の描き（world_army.js addDistantArmy）：布陣の軽い描き（fujin_light.js）などが写しの後に立てた軍勢は、戻すと控えが消えてもう一度立てられ、同じ所に二重・三重に重なった（姉川ほか多くの戦でやり直し一回に十二隊・材質 48）
      if (!armyNow) { armyNow = new Set(); for (const a of rt.world?.armies || []) armyNow.add(a); }
      if (!o.army || !armyNow.has(o.army)) { rt.scene.remove(o); o.traverse((m) => { if (m.isMesh) { try { m.geometry?.dispose(); for (const x of [].concat(m.material || [])) x.dispose(); } catch (e) { /* 外してある */ } } }); RETRY_STAT.poolSwept = (RETRY_STAT.poolSwept || 0) + 1; }
    }
    else if (o.name === 'effect_sprites' && o.userData && o.userData.effectOwner) {   // 遠い煙・遠い火の束（effect_sprites.js）：写しの後に初めて作った束は、戻すと控え（world.smokeCol・world.farFires）が消えて作り直され、古い束と窓口の絵札が止まったまま残った（毛利 m07 木津川口 一回に一組ずつ）
      const W = rt.world, E = o.userData.effectOwner;
      if (E !== W?.smokeCol?.far && E !== W?.farFires) { for (const sp of E.list || []) sp.parent?.remove(sp); try { E.material?.dispose(); } catch (e) { /* 外してある */ } drop(o); }
    }
    else if (o.userData && o.userData.smokeColPts) { if (o !== rt.world?.smokeCol?.pts) drop(o); }
    else if (o.isSprite && !o.visible && o.layers.mask === 0 && effNow(o)) { rt.scene.remove(o); RETRY_STAT.poolSwept = (RETRY_STAT.poolSwept || 0) + 1; }   // 遠い火・遠い煙の窓口の絵札（effect_sprites.js add）：戻すと束の表（list）だけが昔に戻り、写しの後に足した札が隠れたまま場面に残った（野田福島 一回に六つ）
    else if (o.userData && o.userData.zoneRing) { if (!(rt.rings && rt.rings.includes(o))) drop(o); }   // 着く所の輪（battle.js zone）：写しの後に張った輪は、戻すと輪の表（rt.rings）だけが昔に戻り、輪が場面に残った（伊達 e04 郡山ほか 一回に一つ・形と材質も一つずつ）
    else if (o.userData && o.userData.missionJoin) { if (o !== rt.missionJoinRing) drop(o); }   // 集合の台座の輪（mission_pin.js drawJoinGround）：写しの後に初めて作った輪は、戻すと控え（rt.missionJoinRing）が消えて作り直され、古い輪が残った（森部 一回に一つ・形と材質も一つずつ）
    else if (o.userData && o.userData.groundArrows) { if (o !== A.gArrows && o !== A.gArrowsR) { rt.scene.remove(o); try { o.dispose(); } catch (e) { /* 外してある */ } RETRY_STAT.poolSwept = (RETRY_STAT.poolSwept || 0) + 1; } }   // 地に刺さった矢の束（army_ranged.js bakeArrow）：写しの後に初めて作った束は、戻すと控え（army.gArrows）が消えて作り直され、古い束の矢が地に刺さったまま残った（稲葉山 一回に一つ。形・材質は分け合うので返さない）
    else if (o.userData && o.userData.stainPool && !(A.stainInst && A.stainInst.includes(o)) && !(A.stainMerge && A.stainMerge.includes(o))) drop(o);
  }
  // 12/12 F44（やり直しの後、得物も指物も持たない生きた兵が出る・伊達 e07 葛西 15 回で 13〜16 人。やり直し 0 回は 0 人）：写しの後に討たれた兵は、戻すと生き返るのに
  //   落とした得物（army_combat.js dropWeapon が場面へ移す）と外した指物（damage が親から外す）の親子は戻らない。得物は手の中の置き方の値だけが戻って場面の原点に残り、
  //   指物はどこにも付かないままだった。兵の控えが「落としていない」になっている得物は手へ、指物は体へ付け直し、地の物の印と泥の材質・薄れを元へ戻す
  for (const u of A.units) {
    if (!u.alive || u.gone || u.isStruct || !u.mesh) continue;
    const w = u.wpn;
    if (w && u.hand && u.dropped !== w && w.parent !== u.hand && w.userData && (w.userData.groundKept || w.parent === rt.scene || !w.parent) && !(u._gunKit && u._gunKit.w === w)) {
      let inBody = false; for (let p = w.parent; p; p = p.parent) if (p === u.mesh) { inBody = true; break; }
      if (!inBody) {
        if (A.litter) { const i = A.litter.indexOf(w); if (i >= 0) A.litter.splice(i, 1); }
        try { unfadeGround(w); } catch (e) { /* 薄れを戻せなくても持たせる */ }
        w.userData.groundKept = false; w.userData.groundAt = undefined; w.userData.groundFadeAt = undefined; if (w.userData.groundSpear) w.userData.groundSpear = false;
        const LM = litterMaterial(); if (LM !== UNIT_MAT) w.traverse((m) => { if (m.isMesh && m.material === LM) m.material = UNIT_MAT; });
        if (w.userData.unitCastShadow) w.traverse((m) => { if (m.isMesh && m.userData.unitCastShadow) m.castShadow = true; });
        if (w.userData.ember) w.userData.ember.visible = true;
        // 写しの後に抜いた脇差など、今の控えに無い得物が手に残っていれば外す（筒と刀を同じ手に重ねない）
        for (let i = u.hand.children.length - 1; i >= 0; i--) { const c = u.hand.children[i]; if (c !== w && c.userData && c.userData.kind && c !== u.dropped) u.hand.remove(c); }
        u.hand.add(w); RETRY_STAT.rearmed = (RETRY_STAT.rearmed || 0) + 1;
        // 12/19 F44（?f44litter=1）：写しの後に討たれて折れた槍の先（army_ground.js fallenKit が柄から外して地へ置いた一片）は、兵が生き返ると持ち主の無い地の物になる。
        //   場と散らかりの表から外し、地の印も消す（印が残ると、もう一度討たれた時に keepLitter が表へ入れず、見えたまま片付かずに残った・三木）
        const Fa = F44LITTER && w.userData.flex && w.userData.flex._a;
        if (Fa && Fa.parent !== w && Fa.userData && Fa.userData.groundKept) {
          if (Fa.parent) Fa.parent.remove(Fa);
          if (A.litter) { const i = A.litter.indexOf(Fa); if (i >= 0) A.litter.splice(i, 1); }
          unGround(Fa); Fa.visible = false; RETRY_STAT.tipSwept = (RETRY_STAT.tipSwept || 0) + 1;
        }
      }
    }
    // 甲冑の傷・泥・血の入れ物（armor_wear.js）：写しの後に初めて付いた兵は、戻すと控え（u.armorWear）が消えて次の一太刀で作り直され、古い入れ物が体に重なって残った（葛西 15 回で 150 余り）
    const cur = u.armorWear ? u.armorWear.root : null, sp = u.human && u.human.bones && u.human.bones.Spine1;
    for (const host of [u.body, sp, sp && sp._sock]) { if (!host || !host.children) continue; for (let i = host.children.length - 1; i >= 0; i--) { const c = host.children[i]; if (c !== cur && c.userData && c.userData.armorWear) { host.remove(c); RETRY_STAT.wearSwept = (RETRY_STAT.wearSwept || 0) + 1; } } }
    const f = u.flag;
    if (f && f.userData && f.userData.groundDetached) {
      // 親が残っている指物（骨の人の背・天王寺の指物の組）も「地に落ちた」印だけが残り、骨の動きに付いて行かなかった（全戦の数えで 1〜15 人）。印は必ず消し、どこにも付いていない時だけ体へ付ける
      f.userData.groundDetached = false;
      let on = false; for (let p = f.parent; p; p = p.parent) if (p === u.mesh) { on = true; break; }
      if (!on) { if (f.parent) f.parent.remove(f); u.mesh.add(f); }
      RETRY_STAT.reflagged = (RETRY_STAT.reflagged || 0) + 1;
    }
  }
  const pl = rt.player, pm = pl?.u?.mesh;
  if (pm) for (let i = pm.children.length - 1; i >= 0; i--) { const o = pm.children[i]; if (o.name === 'meritBag' && o !== rt.meritBag) drop(o); }
  if (typeof document !== 'undefined') for (const d of document.querySelectorAll('[data-merit-blur]')) if (d !== rt.meritBlur) d.remove();
  const sw = pl?.spearMesh, keepB = pl?._spearBlood?.host === sw ? pl._spearBlood.meshes : null;
  if (sw) { const old = []; sw.traverse((o) => { if (o.name === 'spearBlood' && !(keepB && keepB.includes(o))) old.push(o); }); for (const o of old) drop(o); }
}
function reseatRiders(army) {
  for (const u of army?.units || []) {
    if (!u.mesh) continue;
    // 11/17 K352 kaito（戸次川）「再開した時に馬の歩きが変」：戻した直後、馬は前の速さ（prev）から急に止まったと見なして尻を沈め（sit）、
    //   腰を落としたまま歩き出していた（やり直し無し sit 0.01 → 再開の五秒後 0.78）。戻す時に歩きの記憶を消す
    const H = u.horse?.userData?.horse;
    if (H) { H.sit = 0; H.prev = 0; }
    const parts = [u.body, u.legL, u.legR, u.hand, u.flag, u.uma];
    if (u.mounted && u.horse) {
      if (u.horse.parent === u.mesh && (!u.seat || u.seat.parent === u.mesh)) continue;
      if (u.horse.parent !== u.mesh) { u.mesh.add(u.horse); u.horse.position.set(0, 0, 0); u.horse.rotation.set(0, 0, 0); u.horse.visible = true; }
      if (!u.seat) continue;
      if (u.seat.parent !== u.mesh) u.mesh.add(u.seat);
      for (const part of parts) if (part && part.parent !== u.seat) u.seat.add(part);
      if (u.human?.root && u.human.root.parent === u.mesh) u.seat.add(u.human.root);
      u.rideFix = true;
    } else if (!u.mounted && u.seat && u.seat.parent === u.mesh) {
      // 写しの後に乗った（乗り換えた）者：鞍の入れ物から降ろし、写しの後に付いた馬を外す
      for (const c of [...u.mesh.children]) if (c.userData?.horse && c !== u.horse) u.mesh.remove(c);
      if (u.horse && u.horse.parent === u.mesh) u.mesh.remove(u.horse);
      for (const part of parts) if (part && part.parent !== u.mesh) u.mesh.add(part);
      if (u.human?.root && u.human.root.parent === u.seat) u.mesh.add(u.human.root);
      u.mesh.remove(u.seat);
      u.rideFix = false;
    }
  }
}
export function rememberBattle(rt, extra) { return startRemember(rt, extra).step(0); }
// 不具合の途中の状態を再び動かさず、完成している直前の写しへ戻す。
// 一時停止の「再開する」から使い、読み込みや新しい札は増やさない。
// 少し前（recent）が八秒未満の時の戻り先：その前の写し。iPhone で「その前」を持たない時は、区切り・開戦のうち八秒以上前で新しい方（無ければ開戦）
function olderPoint(rt, m) {
  if (m.previous) return m.previous;   // 今までどおり（パソコン・再開した直後の iPhone）
  const old = [m.goal, m.start].filter((q) => q && rt.t - q.time >= 8);
  return old.reduce((a, q) => (q.time > a.time ? q : a), old[0] || m.previous || m.start || m.recent);
}
export function recoverBattle(rt) {
  const m = memories.get(rt);
  if (!m || !m.recent) return false;
  const point = rt.t - m.recent.time >= 8 ? m.recent : olderPoint(rt, m);
  m.dialog?.close(); m.dialog?.remove(); m.dialog = null;
  m.pending = null; m.accept = null; m.accepting = false; m.downShown = false; m.job = null;
  m.input.clear?.(); point.restore();
  m.recent = point; m.start = m.previous = null; m.next = rt.t + 12;
  rt.retryOpen = false;
  rt.game.G = rt.G; rt.game.hitstop = rt.game.slowmo = 0;
  settlePlayer(rt);
  rt.hud.reset(); if (rt.choice) rt.hud.renderChoice(rt.choice);
  return true;
}
// 戻した直後の主人公を整える：引きかけ・構え・よろけを消し、持ち物（弓・槍・刀）を手に正しく持たせ、
// 体を戦える所まで戻して、数秒は倒されない（弓が引けないまま戻る不具合の元を断つ）
const RETRY_COUNT = new WeakMap();   // 戦の写しに入らない数え（戻すと消えるため）
export function settlePlayer(rt) {   // オンライン対戦の討死の引き継ぎ（online_command.js）でも使う
  const p = rt.player, u = p.u;
  if (!p || !u) return;
  u.alive = true; u.dead = false;
  // 写した時に転倒・倒れ込みの途中でも、再開後は任務を続けられる状態へ戻す。
  u.dying = null; u.downed = null;
  // 11/18 kaito K295 ⑤（番外 天王寺）：倒れた時の体の傾き（army_anim の死の倒れ・mesh の rotation x/z）が戻らず、倒れた姿のまま再開した。立たせて戻す
  u.death = null; u.fall = 0; u.deadT = 0; if (u.mesh && !u.climb) { u.mesh.rotation.x = 0; u.mesh.rotation.z = 0; if (Number.isFinite(u.pos?.y)) u.mesh.position.y = u.pos.y; }
  //   馬上で討たれた時は馬にも「死」の印（H.dead・崩れ落ちの一度きりの動き）が残り、再開しても馬が地に崩れたまま＝本人も倒れた姿だった（11/18 K295 ⑤）。馬を立たせ、馬上で戻す
  { const H = u.horse?.userData?.horse; if (H) { H.dead = false; H.deadT = 0; H.blow = 0; if (H.real && H.real.oneK === 'death') { H.real.oneK = null; H.real.oneT = 0; H.real.buckle = 0; } if (u.horse.visible === false && u.mounted) u.horse.visible = true; } }
  // 体を戻す（11/6 共通：やり直しが命 5 で始まり、すぐ倒れた）。満たして、血も止める
  // 区切りの時の体力のまま。極端に低ければ四割五分まで戻す（kaito 11/8 仕様 3）。血は止める
  u.hp = Math.max(Number.isFinite(u.hp) ? u.hp : 0, u.maxHp * 0.45); if (u.wounds) u.wounds.bleed = 0;
  p.cancelAttack?.();
  p.draw = 0; p.bowHold = 0; p.bowTrigger = p.bowPressed = false;
  p.gunTrigger = p.gunRelease = false; p.shot = null; p.aiming = false;
  p.guardOn = p.guard = u.guard = false; p.charging = false; p.lock = p.aimed = null;
  p.knockT = p.staggerT = 0; u.stagger = 0; u.atk = null; u.reload = null; u.climb = null;
  p.cd = 0; p.sta = Math.max(p.sta, 60); p.staDelay = 0;
  p.noArrowT = p.bowTiredUntil = 0;
  if (p.hasBow && !(p.bowAmmo >= 8)) p.bowAmmo = 8;
  const meshOf = (w) => ({ sword: p.swordMesh, gun: p.gunMesh, bow: p.bowMesh }[w] || p.spearMesh);
  if (!meshOf(p.weapon) || !p.weaponList().includes(p.weapon)) p.weapon = 'spear';
  const want = meshOf(p.weapon);
  for (const w of [p.spearMesh, p.swordMesh, p.gunMesh, p.bowMesh]) if (w && w !== want && w.parent === u.hand) u.hand.remove(w);
  if (want && want.parent !== u.hand) u.hand.add(want);
  u.wpn = want; u.wpnKind = p.weapon;
  // 11/8 critic60 稲葉山：戻った所が撃たれる真ん前でも、すぐ倒れない。続けて戻すほど長く守る（八秒から最大二十秒）
  const now = performance.now(), c = RETRY_COUNT.get(rt) || { n: -1, at: -Infinity };
  c.n = now - c.at < 90000 ? c.n + 1 : 0; c.at = now; RETRY_COUNT.set(rt, c);
  p.retryGraceUntil = rt.t + Math.min(20, 8 + c.n * 4);
}
function sameList(a, b) {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
function sameEntries(entries, o) {
  if (entries.length !== o.size) return false;
  let i = 0;
  if (o instanceof Map) { for (const [k, v] of o) { const e = entries[i++]; if (e[0] !== k || e[1] !== v) return false; } }
  else { for (const v of o) if (entries[i++] !== v) return false; }
  return true;
}

// K516前後 14（司令塔の頼み・17 の見つけ：設楽原の山場で写しが毎コマ約1ms）：重いコマ（前のコマから 22ms 超）は写す一ミリ秒を 0.4 にする。
//   写す総量は同じで、重い間だけ遅く進む（軽い間に追いつく）。再開の働きは変えない（取る写しも戻る先も同じ・取り終わりが少し遅れるだけ）
const lastTick = new WeakMap();
function sliceMs(rt) {
  const now = performance.now(), prev = lastTick.get(rt); lastTick.set(rt, now);
  return prev !== undefined && now - prev > 22 && now - prev < 400 ? 0.4 : 1.0;
}
// 12/12 F44（量りの口・遊びは変えない）：今の写しの続き（同じ根・同じ前の写し）を一度だけ最後まで取って捨てる。写し一回の作り捨ての中身を量る道具（_f44_snapalloc.mjs）から呼ぶ
export function __retrySnapProbe(rt, keep) { const m = memories.get(rt); if (!m || !m.recent) return null; const t0 = performance.now(); const d = startRemember(rt, m.extra, m.recent).step(0); if (keep) { for (const r of d.byObject.values?.() || []) if (r.ks && !r.kv) r.kv = r.ks.flatMap((k, i) => [k, r.vs[i]]); return d; } return { ms: performance.now() - t0, records: RETRY_STAT.records, fresh: RETRY_STAT.fresh, ok: !!d }; }
export function retryTick(rt, input, extra, dt) {
  let m = memories.get(rt);
  if (!m) {
    // 稽古場（腕試し）は倒れるまで何人討てるかを数える場。倒れた時に「直前から再開・戦の最初から」の札を出さず、すぐ稽古の結果へ（11/17 初めての15分）
    if (rt.def.town || rt.def.dojo) return false;
    // 開戦の写しも一ミリ秒ずつ何コマかに分けて取る（比叡山で一コマ目に一度に取り、170ms 止まっていた。11/1）。取り終えるまで札は出さない
    m = { start: null, startJob: startRemember(rt, extra), recent: null, previous: null, next: rt.t + 12, dialog: null, accepting: false, input, extra };
    memories.set(rt, m);
  }
  const slice = sliceMs(rt);
  if (m.startJob) {
    const start = m.startJob.step(1.0);
    if (!start) return false;
    m.start = m.recent = start; m.previous = null; m.startJob = null; m.next = rt.t + 12;
  }
  // 倒れた動きを同じ視点で一秒見せてから札を開く。
  if (m.pending) {
    m.pending.left -= dt;
    if (m.pending.left <= 0) {
      const pending = m.pending; m.pending = null; m.unskip?.();
      // 11/28 クラウド k02 持ち主（河田の act bot・全戦）：倒れて数秒の待ちの間に最後の目標が済むと（勝ちの finish は待ちに呑まれ）、
      //   待ちの明けに offerRetry が「勝ちの後」で札を出さず false を返し、倒れた finish も勝ちの finish も消えて戦が終わらなかった（end のまま千二百秒）。
      //   札を出さない時は、倒れた知らせのまま結果へ締める
      if (!offerRetry(rt, pending.info, pending.delay)) { m.downShown = true; hurtOff(rt); rt.finish(pending.info, pending.delay); }
      if (pending.toResult) m.accept?.();
    }
    return pauseOf(rt) && !!m.dialog;
  }
  // 選ぶ間に戦況を止める戦でも、札自身の期限は進める。
  if (m.dialog) {
    m.left -= dt;
    if (m.left <= 0) m.accept();
    return pauseOf(rt) && !!m.dialog;
  }
  // 11/25 K643・K648 Sanae：無料の『直前から再開・最初から・易しく』を無くした後に要るのは、小判のコンティニュー（倒れた所から続ける）の写し一つだけ。
  //   区切り（段・目標・三つの窓）の写しと開戦の写しと『その前』の写しを抱えるのをやめ、十二秒おきの写しを一つだけ持つ（新しい写しが出来たら古い物は捨てる）。
  //   WebKit（iPhone）では写し一つが約16MB・開戦と区切りとその前で三つ多く抱え、桶狭間15分の伸びの主因だった（k643_all.md）
  // 金ヶ崎の退き口（def.retryBeforeT）：「この時刻より前へ」と言う間は、その前の写しを残し、新しく写さない（もう勝てない形の後の写しで上書きしない）
  if (K363PRO) { const P = rt._prologue; if (P && !P.done) m.proOn = true; else if (m.proOn) { m.proOn = false; if (!m.job) m.next = rt.t; } }
  const lim = rt.def.retryBeforeT?.(rt);
  if (lim != null && m.recent && m.recent.time < lim) { if (m.job) m.job = null; return false; }
  // 深手になる前の時点を残す。直前の八秒を必ず空け、戻った瞬間の同じ一撃を避ける。
  if (m.job) {
    // 12/02 K313 kaito2 毎時二：重い戦（設楽原 記録10万）は重いコマの 0.4ms ずつだと一つの写しに戦の時で十五秒（速回しの道具で四十〜八十秒）かかり、
    //   直前から再開の戻り先が一分以上前になり、写しも長い間の違う時刻の物が混じっていた。写し始めて三秒を過ぎたら一コマの枠を三秒ごとに 1ms ずつ広げる（4ms まで）
    const age = rt.t - (m.jobT ?? rt.t);
    const st0 = performance.now();
    // 12/11 K399 kaito2 毎時：設楽原（兵340・記録5.7万）の写し一つは合わせて約170ms。始め三秒 0.4ms・次の三秒 1ms・その後 2ms と後ろへ寄るので、
    //   重い戦ほど終わりの二秒に一コマ 2〜3.7ms が続いていた（p95 の跳ね）。前の写しにかかった ms（m.cost）を六秒に平らに割り、一コマの枠を 0.3〜2ms の同じ値にする。
    //   写す総量・戻る先は同じ。九秒を過ぎても終わらない時は前の広げ方（4ms まで）に戻る
    const flat = K399R && m.cost > 0 && age < 9 ? Math.max(0.3, Math.min(2, m.cost * Math.min(dt || 0.033, 0.05) / 6)) : 0;
    const done = m.job.step(flat || (age < 3 ? slice : Math.min(4, 1 + Math.floor((age - 3) / 3))));   // 一ミリ秒ずつ（重いコマは半分）。終わるまで前の写しを残す
    const st = performance.now() - st0; RETRY_STAT.acc += st; if (st > RETRY_STAT.maxStep) RETRY_STAT.maxStep = st;   // 確かめ用（K399）：一つの写しの合わせた ms・一コマの一番長い ms・戦の時で何秒かかったか
    if (done) {
      RETRY_STAT.jobMs = RETRY_STAT.acc; RETRY_STAT.jobSec = age; RETRY_STAT.acc = 0; m.cost = RETRY_STAT.jobMs;
      // 新しい写しが出来たら古い写しは捨てる（持つのは一つだけ。K643・K648）。同じ値の記録は新しい写しが使い回すので、捨てるのは変わった物の分だけ
      if (m.recent && m.recent !== done && m.recent.recs) { try { recycleSnapshot(m.recent, done); } catch (e) { /* 取っておけなくても写しは同じ */ } }   // 12/12 F44（?f44snapbuf=1）
      if (m.recent) m.recent.byObject = null;
      m.start = m.previous = null; m.recent = done; m.next = rt.t + 12; m.job = null;
    }
  } else if (!rt.over && rt.player.u.alive && rt.player.u.hp >= rt.player.u.maxHp * 0.3 && rt.t >= m.next) {   // 1.7.1 と揃える：深手の続く戦でも写しを取り続ける
    // 写す間は、十二秒以上前の recent が倒れた時の戻り先（写し終わるまで残す）
    m.job = startRemember(rt, extra, m.recent); m.jobT = rt.t; RETRY_STAT.acc = 0;
  }
  return false;
}

// 区切りの札の字：済んだ目標（前回まで）と今の目標（現在）。目標5つ（goals5.js）があればそれ、無ければ勝ちの一行
function cpLabel(rt) {
  let before = '', now = '';
  try {
    const F = fiveGoals(rt);   // 今のコマの済み・まだを見直してから読む（段が変わったコマでも、済んだ段が「前回まで」に入る）
    for (const r of F?.rows || []) {
      if (!r.text || r.kind === 'kills' || r.kind === 'hurt') continue;
      if (r.done) before = r.text; else if (!now && !r.fail) now = r.text;
    }
    if (!now) now = rt.victoryText?.() || '';
  } catch (e) { /* 字が無ければ出さない */ }
  return { before, now };
}
// 再開の時に 2 秒だけ出す札（読めなくても遊べる。押す所は無い）
function showResumeCard(rt, label) {
  if (!label || !(label.before || label.now)) return;
  document.getElementById('resume-card')?.remove();
  const el = document.createElement('div');
  el.id = 'resume-card'; el.setAttribute('role', 'status');
  el.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:22;pointer-events:none;background:rgba(var(--iro-sumi-c,20,18,15),.88);color:var(--iro-washi,#ece4d2);border:1px solid var(--iro-kin,#c2a25a);border-radius:8px;padding:10px 18px;font-size:16px;line-height:1.6;max-width:calc(100vw - 32px);text-align:center';
  const row = (k, v) => { const p = document.createElement('div'); const b = document.createElement('span'); b.style.color = '#c2a25a'; b.textContent = k + '　'; p.append(b, v); return p; };
  if (label.before) el.append(row('前回まで', label.before));
  if (label.now) el.append(row('現在', label.now));
  document.body.appendChild(el);
  if (FUDASAIKAI) clearResumeCard(el);
  const off = () => el.remove();
  rt.cleanupTasks?.add(off);
  setTimeout(off, 2000);
}
// 再開の札を読めるようにする（?fudasaikai=0 で前）：前の✓の印を引っ込め、上の矢印より手前に置き、右上の任務の札と重なる時は札の左へ寄せて幅を合わせる
//   （下へ下げると右の釦＝指図・降りるに掛かる）。測るのは札を出した時の二度だけ（毎コマではない）
function clearResumeCard(el) {
  stampHide();
  el.style.zIndex = '32';
  const place = () => {
    const p = document.getElementById('h-prog')?.getBoundingClientRect(), c = el.getBoundingClientRect();
    if (!el.isConnected || !p || !p.height || c.right <= p.left || c.left >= p.right || c.top >= p.bottom) return;
    Object.assign(el.style, { left: '8px', transform: 'none', boxSizing: 'border-box', width: 'max-content', maxWidth: (p.left - 16) + 'px' });
    const w = el.offsetWidth;
    el.style.left = Math.max(8, Math.min((innerWidth - w) / 2, p.left - 8 - w)) + 'px';
  };
  place(); setTimeout(place, 200);
}
export const JP89SHI = !(typeof location !== 'undefined' && /[?&]jp89shi=0(&|$)/.test(location.search));   // K2006：倒れた時は一度目から手がかりの一行
// 二度目の負けから添える手がかりの一行。戦が retryHint を書いていればそれ、無ければ何にやられたかから
function retryHint(rt, info) {
  const own = rt.def.retryHint?.(rt, info);
  if (own) return own;
  if (rt.flags?.k780Lost?.hint) return rt.flags.k780Lost.hint;   // 持ち場で立ち止まって負けた時の一行（b_depth.js depthLose）
  if (rt.flags?.k780Hint) return rt.flags.k780Hint;   // 段の替わりの負け（k780_guard.js。k780Lost は数）
  const hit = rt.player.lastHit;
  if (hit && rt.t - (hit.t ?? -99) < 20) {
    if (hit.ranged || hit.kind === 'arrow' || hit.kind === 'gun') return '矢と鉄砲の前に立ち止まらず、横から回ろう';
    if (hit.back || hit.side || JP89SHI && hit.mobbed) return '囲まれる前に、味方の列へ戻ろう';
    if (hit.kind === 'fire') return '火の手を避けて、別の道から回ろう';
  }
  return info.down ? '一人で前に出ず、味方と並んで戦おう' : '行き先の印から離れずに戦おう';
}

// 詳しい成績は結果へ回し、戦場では起きた事を一行で伝える。
// K1501（kaito 12/25「すぐに敗北するのはよくわからない」）：任務の刻が尽きて負けた時は、味方が崩れた絵でなく、落ち切った砂時計と、足りなかった分の帯を出す。?try=1 の時だけ（?k1501=0 で前）
function timePic(rt) {
  const L = rt.flags?.k780Lost;
  if (!L?.want || globalThis.__k71off?.('k1501') !== false) return '';
  const w = Math.round(112 * Math.max(0, Math.min(1, L.have / L.want))), n = L.kind === 'fight' ? `${Math.floor(L.have)}/${L.want}` : '';
  return `<svg aria-hidden="true" viewBox="0 0 180 60" width="180" height="60" style="display:block;margin:6px 0"><g fill="none" stroke="var(--iro-shu,#e8432a)" stroke-width="3" stroke-linejoin="round"><path d="M8 8h28M8 52h28M11 8c0 16 22 28 22 44M33 8c0 16-22 28-22 44"/><path d="M14 51c2-8 14-8 16 0z" fill="var(--iro-shu,#e8432a)"/></g><rect x="56" y="${n ? 34 : 24}" width="112" height="12" fill="var(--iro-sumi-4,#3a3429)"/><rect x="56" y="${n ? 34 : 24}" width="${w}" height="12" fill="var(--iro-kin-2,#e6bd55)"/>${n ? `<text x="56" y="27" font-size="20" font-weight="800" fill="var(--iro-kin-2,#ffd976)">${n}</text>` : ''}</svg>`;
}
function retryReason(rt, info) {
  if (info.down) {
    const hit = rt.player.lastHit;
    return hit?.kind === 'fire' ? '火で大きな傷を負った' : hit?.kind === 'fall' ? '高い所から落ちた' :
      hit?.ranged ? '矢や鉄砲で傷を負った' : '傷が重なり、戦えなくなった';
  }
  const reason = info.failureReason || rt.downReason || rt.loseReason();
  const battleReason = rt.def.retryReason?.(rt, info);
  if (battleReason) return battleReason;
  if (/守り.*通|本陣.*(押|破|落|入)/.test(reason)) return '本陣に 敵が入った';
  if (/長引|時間|間に合/.test(reason)) return '敵を止めきれなかった';
  const first = String(reason || '').split(/[。！？]/)[0];
  return first && first.length <= 22 ? first : '味方が押され、守りきれなかった';
}

// 負けた理由の下に、次にする事を一行で添える（やり直す前に読める短さ）。
function retryText(rt, info) {
  const reason = retryReason(rt, info), hit = rt.player.lastHit;
  // 次にする事の案内の字は既定で出さない（五1 説明の字・九7 ひらがな。11/6 共通の係で全戦）。戦が retryAdvice を書いた時だけ添える
  void hit;
  const next = rt.def.retryAdvice?.(rt, info) || '';
  return next ? `${reason}\n${next}` : reason;
}

// おかしい所 349 姉川・901 太田城（12/09 クラウドわ・okashii_1000）：「戦に負けた」の札が出ても、札の後ろで戦が八〜十分続き、任務も進み、
//   本人が斬られ続けていた（札を止めるのは def.pauseRetry の四戦〔桶狭間・比叡山・手取川・木津川口〕だけだった）。札を開いている間は全戦で戦を止める。
//   戦が pauseRetry: false と書いた時だけ止めない。?k349=0 で前（四戦だけ止める）
const K349 = !(typeof location !== 'undefined' && /[?&]k349=0\b/.test(location.search));
const FREE_CONT = !(typeof location !== 'undefined' && /[?&]k1210cont=0\b/.test(location.search));
const pauseOf = (rt) => !!(rt.def.pauseRetry ?? K349);

// K1522（kaito 12/25「この負傷っていう知らせをもっとわかりやすく大きく知らせて」）：倒れた瞬間に画面の縁を赤く・少し暗くして揺らし、真ん中に大きな一語。
//   札は同じ位置に、大きな二つの釦だけにする（見た目は index.html の .k1522）。?try=1 の端末だけ・?k1522=0 で前。
const k1522 = () => !(globalThis.__k71off ? globalThis.__k71off('k1522') : true);
// K1558：負傷の知らせと名の札を題の画面の作り（墨・金の縁・くすんだ朱・筆の字）に揃える。?try=1 の端末だけ・?k1558=0 で前
if (globalThis.__k71off && !globalThis.__k71off('k1558')) document.documentElement.classList.add('k1558');
const hurts = new WeakMap();
function hurtOn(rt, info) {
  if (!info?.down || !k1522() || hurts.has(rt)) return;
  const e = document.createElement('div');
  e.className = 'k1522-hurt';
  e.innerHTML = '<div class="k1522-word" role="alert"></div><div class="k1522-space"></div>';
  e.firstChild.textContent = info.dead ? '討死' : '負傷';
  document.body.appendChild(e); hurts.set(rt, e);
  if (!reduceMotion()) document.body.classList.add('k1522-shake');
}
function hurtOff(rt) {
  hurts.get(rt)?.remove(); hurts.delete(rt);
  document.body?.classList.remove('k1522-shake');
}


// 12/25 JPjoy ④の八（鉢形・田原：段の時切れで負けた後の「この任務からやり直す」が負ける直前へ戻り、同じ負けを繰り返して抜けられなかった）。
//   写しは十二秒おきの一つだけで段の始めの写しは無いので、戻した後に、負けた段の時計だけを始めからにする（全戦共通・?retryseg=0 で前）：
//   C.back＝打ち切りの刻から引く秒（b_depth.js。寄せの出る刻 el と C.t0 は変えない）。本人の「した」の秒（場に居た・守った・手前に来た）も数え直し。討った数はそのまま
const RETRYSEG = !/[?&]retryseg=0\b/.test(typeof location !== 'undefined' ? location.search : '');
export function depthRetryClock(rt, step) {
  const D = rt.flags?.dp, C = D?.cur;
  if (!RETRYSEG || !D?.on || !C || D.i !== step) return false;   // 負けた段より前の写しへ戻した時は、その段は改めて始まる
  C.back = rt.t - C.t0;
  C.nearT = C.clearT = C.closeT = C.inT = C.arrivedHold = 0;
  return true;
}

// 12/25 JPjoy ⑱の廿一：段（b_depth.js）でなく戦が自分で刻限を持つ所（三木の平田の木戸）は、上の直しが届かない。刻限で負けた時に戦がこの口へ
//   「刻を置き直す手」を預けると、戻した直後に一度だけ呼ぶ。同じ写しへもう一度戻す時（直後に倒れた）も呼ぶ（p.lostClock）。預けない戦は何も変わらない。?retryseg=0 で前
const TIMEUP = new WeakMap();
export function retryClockOnTimeUp(rt, again) { if (RETRYSEG) TIMEUP.set(rt, again); }

export function offerRetry(rt, info, delay) {
  if (info?.down) k1255Down(rt);   // K1255：倒れた数を覚え、やり直しの戦で受ける傷を軽く（k1255_help.js）
  const m = memories.get(rt);
  if (!m || m.accepting || !m.recent) return false;
  if (m.dialog || m.pending) {
    // 攻め止めの札を読んでいる間に倒れた時も、実際の傷と理由を結果へ渡す。
    if (info.down) {
      if (m.pending) { m.pending.info = info; m.pending.delay = delay; }
      else {
        m.info = info; m.delay = delay;
        m.dialog.querySelector('h2').textContent = info.dead ? '討死' : '負傷';
        m.dialog.querySelector('[data-reason]').textContent = info.down ? '' : retryText(rt, info);
        m.dialog.querySelector('[data-reason]').hidden = !!info.down;
        if (k1522()) { m.dialog.classList.add('k1522'); hurtOn(rt, info); hurts.get(rt)?.classList.add('open'); }
      }
    }
    return true;
  }
  if (!info.down && rt.tracker.main !== false) return false;
  // K648：オンライン対戦（rt.flags.match）は小判で続けると勝ち負けを買える形になるので、コンティニューの札を出さず、試合の結果へ
  if (rt.flags?.match) return false;
  // 勝ちが決まった後（締めの場面・結果待ち）の傷では、やり直しの札を出さない。初めの戦の札は選ぶまで閉じず、勝った戦が終わらなかった（11/8 真田丸・関ヶ原）
  if (rt.tracker.main === true && (rt.over || rt._closing || rt.flags.ending)) return false;
  if (info.down && !m.downShown) {
    m.downShown = true; m.pending = { info, delay, left: rt.army?.lethal ? 4.5 : rt.index === 0 ? 3 : 4 }; rt.retryOpen = true;   // 倒れてから 3〜5 秒は戦場が続く（音は playerDown が遠のかせる）
    hurtOn(rt, info);
    // 11/9 kaito（全戦）：続く数秒は何も押さない時だけ。キー・画面を押したらすぐ札を出す（Q はそのまま結果へ）
    const skip = (e) => {
      if (!m.pending || e.repeat) return;
      if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey)) return;
      m.pending.left = 0; m.pending.toResult = e.type === 'keydown' && e.key?.toLowerCase() === 'q';
      unskip();
    };
    const unskip = () => { document.removeEventListener('keydown', skip, true); document.removeEventListener('pointerdown', skip, true); m.unskip = null; };
    m.unskip?.(); m.unskip = unskip;
    setTimeout(() => { if (m.pending && m.unskip === unskip) { document.addEventListener('keydown', skip, true); document.addEventListener('pointerdown', skip, true); } }, 300);   // 倒れた瞬間の押しっぱなしは数えない
    return true;
  }
  const first = rt.index === 0 && !rt.G.lord && !rt.def.dojo;
  const d = document.createElement('dialog');
  d.className = 'battle-retry';
  d.style.cssText = 'position:fixed;inset:0;margin:auto;height:fit-content;z-index:50;background:var(--iro-sumi,#14120f);color:var(--iro-washi,#ece4d2);border:2px solid var(--iro-kin,#c2a25a);border-radius:8px;box-sizing:border-box;width:min(304px,calc(100vw - 24px));padding:12px;max-height:calc(100dvh - 24px)';
  d.setAttribute('aria-labelledby', 'battle-retry-title');
  const lost = (LOSSES.get(rt) || 0) + 1; LOSSES.set(rt, lost);
  d.style.overflowY = 'auto';
  const B = (k, t, main) => `<button class="btn${main ? ' primary' : ''}" ${k} style="min-height:44px">${t}</button>`;
  // K2011（?zeni1=1・kaito 1/1 夜「コンティニューを銭で払う」）：［ここから続ける 銭○］＝倒れた所から。同じ戦で倒れるたびに高くなる（zeni1.js の一か所）。
  //   詰まない道：銭が足りなくても釦は押せる。足りない分は、その戦の褒美から引く（z1Settle。褒美より多くは取らない＝借りは残らない）。序の稲生（手ほどきの戦）は前のまま ただ。
  //   「任務の始めの写しへ戻す ただの道」は作らない：墨俣で開戦の写しへ戻すと 2 回のうち 2 回 任務失敗（旗なしは達成）＝長く戻すと写しの外の筋書きの覚えがずれる（K313 と同じ根。紙 zeni_keizai_0101.md 5 章）
  const zOn = ZENI1 === true && !rt.tracker?.battle?.pre && !rt.def?.dojo && !!(m.recent || m.previous);
  const zN = Z1N.get(rt) || 0, zPrice = zOn ? continuePrice(rt.G, zN) : 0, zCan = zOn && zeniHave(rt.G) >= zPrice;
  const zBtn = zOn ? `<button class="btn primary" data-near data-z1price="${zPrice}" data-z1can="${zCan ? 1 : 0}" aria-label="ここから続ける 銭 ${zPrice.toLocaleString()}" style="min-height:44px;display:flex;align-items:center;justify-content:center;gap:8px"><span>ここから続ける</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><rect x="9.5" y="9.5" width="5" height="5"/></svg><b style="font-variant-numeric:tabular-nums">${zPrice.toLocaleString()}</b></button>` : '';
  d.innerHTML = '<h2 id="battle-retry-title" style="font-size:20px;margin:0"></h2><p data-reason style="white-space:pre-line;font-size:max(20px, calc(20px * var(--text-scale, 1)));line-height:1.5;margin:8px 0"></p><p data-hint hidden style="font-size:16px;line-height:1.5;margin:0 0 8px;color:var(--iro-washi,#f3e2b4)"></p><div class="retry-actions" style="display:flex;flex-direction:column;gap:8px">' +
    // K648：小判が足りない時は押せない印（錠の形・薄い色）にして、結果（その先のホーム・城下）へだけ進める
    // 12/11 kaito_play_1211 の14「コンティニューができない。途中で死んだらその任務の所からやり直せるように」：小判なしで、今の任務の中の一番近い写しから続ける（?k1211_14=0 で前）
    (zOn ? zBtn : K1211_14 && (m.recent || m.goal || m.previous) ? B('data-near', 'この任務からやり直す', true) : canContinue() ? B('data-near', `コンティニュー　小判${CONTINUE_KOBAN}枚`, true) : `<button class="btn" data-near disabled aria-disabled="true" style="min-height:44px;opacity:.45;cursor:not-allowed"><svg aria-hidden="true" width="14" height="16" viewBox="0 0 14 16" style="vertical-align:-2px;margin-right:8px"><path d="M3.5 7V4.5a3.5 3.5 0 0 1 7 0V7" fill="none" stroke="currentColor" stroke-width="2"/><rect x="1" y="7" width="12" height="9" rx="2" fill="currentColor"/></svg>コンティニュー　小判${CONTINUE_KOBAN}枚</button>`) +
    B('data-result', '結果を見る', !(K1211_14 && (m.recent || m.goal || m.previous)) && !canContinue()) + '</div><div data-pay hidden style="margin-top:8px"></div><div class="retry-reading" hidden><p data-cause></p><p></p></div>';
  // K2006（テスター 12/30 桶狭間「よく分からないままに死んだ。これは私の操作が悪いのかもしれない」・docs/specs/jp89_tester_5_0101.md）：
  //   本人が倒れた一度目の札は題（負傷・討死）と釦だけで、訳も手がかりも出ていなかった（訳の行は倒れた時は隠す・手がかりは二度目から）。
  //   倒れた時は一度目から、前から在る手がかりの一行（何にやられたかから選ぶ）を出す。戦に負けた札（訳の行が出る）は前のまま二度目から。?jp89shi=0 で前
  if (lost >= 2 || JP89SHI && info.down) { const h = d.querySelector('[data-hint]'); h.textContent = retryHint(rt, info); h.hidden = false; }
  d.querySelector('h2').textContent = info.down ? (info.dead ? '討死' : '負傷') : '戦に負けた';
  d.querySelector('[data-reason]').textContent = info.down ? '' : retryText(rt, info);
  d.querySelector('[data-reason]').hidden = !!info.down;
  // 12/10 試し遊びの人：負けたわけを絵でも（味方の備〔青〕が敵〔赤〕に押されて散る・本人〔黄〕が持ち場から離れていた）
  if (FREE_CONT && !info.down) d.querySelector('[data-reason]').insertAdjacentHTML('beforebegin', (timePic(rt) || '<svg aria-hidden="true" viewBox="0 0 120 40" width="180" height="60" style="display:block;margin:6px 0"><g fill="var(--iro-ai,#3d6fd1)"><rect x="8" y="8" width="9" height="9"/><rect x="20" y="20" width="9" height="9" transform="rotate(25 24 24)"/><rect x="6" y="26" width="9" height="9" transform="rotate(-30 10 30)"/><rect x="30" y="6" width="9" height="9" transform="rotate(15 34 10)"/></g><path d="M100 20 H58" stroke="var(--iro-shu,#d24a3a)" stroke-width="5"/><path d="M58 10 L44 20 L58 30 Z" fill="var(--iro-shu,#d24a3a)"/><g fill="var(--iro-shu,#d24a3a)"><rect x="96" y="6" width="9" height="9"/><rect x="108" y="18" width="9" height="9"/><rect x="96" y="28" width="9" height="9"/></g><circle cx="78" cy="5" r="4" fill="var(--iro-kin-2,#f0d070)"/></svg>'));
  m.dialog = d; m.info = info; m.delay = delay; m.left = first || !/[?&]bot\b/.test(location.search) ? Infinity : 30; rt.retryOpen = true;   // 人は選ぶまで閉じない（三十秒で勝手に結果へ進み、最初からしか選べなくなっていた。11/9 稲葉山のお客さん・1.7.1 と揃える）。bot の流しだけ三十秒で結果へ
  window.speechSynthesis?.cancel();
  // 開戦の札や、自分で開いた一時停止の状態には触れない。
  if (info.down && k1522()) { d.classList.add('k1522'); hurtOn(rt, info); hurts.get(rt)?.classList.add('open'); }
  document.body.appendChild(d); d.setAttribute('open', '');
  // 鍵盤でも選べるが、釦の字は日本語だけにする。
  const keys = { r: '[data-near]', q: '[data-result]' };
  const onKey = (e) => {
    const b = !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && keys[e.key.toLowerCase()];
    if (b) { e.preventDefault(); e.stopPropagation(); d.querySelector(b)?.click(); }
  };
  if (!(typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches)) {
    document.addEventListener('keydown', onKey, true); m.onKey = onKey;
  }
  const close = () => { document.removeEventListener('keydown', onKey, true); d.close(); d.remove(); m.dialog = null; m.accept = null; rt.retryOpen = false; hurtOff(rt); };
  const restore = (point, label = null) => {
    close(); m.downShown = false; m.job = null; m.input.clear?.(); point.restore();
    // 再開で長い会話を流し直さない：字幕の列と読み上げを捨てる
    window.speechSynthesis?.cancel(); if (rt.hud.subQ) { rt.hud.subQ.length = 0; rt.hud.subT = 0; }
    // 未来の点へは戻さない。次の保存も、戻した戦の時刻から数える。
    m.recent = point; m.start = m.previous = null; m.next = rt.t + 12;
    rt.player.u.graceUntil = rt.army.time + 8;
    rt.game.G = rt.G; rt.game.hitstop = rt.game.slowmo = 0;
    settlePlayer(rt);
    // 11/17 K363（kaito「直前から再開の時は毎回、自分を操作できない・攻撃できない」・全戦）：hud.reset は戦の終わり用で、戦ごとに差し替えた
    //   画面の手順（hud.say・hud.update・hud.banner など・76か所）を元へ戻し hud.rt も空にする。戦の途中の再開ではそれが全部外れていた。
    //   再開の時は、戦の差し替えを控えてから reset し、後で戻す（札と字幕だけを片付ける）
    const kept = [];
    for (const o of [rt.hud, rt.hud.notices]) if (o) { const P = Object.getPrototypeOf(o); for (const k of Object.keys(o)) if (typeof o[k] === 'function' && typeof P[k] === 'function') kept.push([o, k, o[k]]); }
    rt.hud.reset();
    for (const [o, k, f] of kept) o[k] = f;
    rt.hud.rt = rt;
    if (rt.choice) rt.hud.renderChoice(rt.choice);
    const tune = musicNow();
    rt.game.resumeBattleRetry();
    // silence が戦ごとの音の決まりと戦の曲（合成の節）を既定へ戻すので、開戦と同じに掛け直す（K313）
    rt.soundScene?.();
    if (tune && !rt.def.town && tune !== 'defeat' && tune !== 'victory') playMusic(tune);
    rt.player.updateCamera(1, rt.camera); rt.hud.update(0, rt);
    rt.game.requestLock();
    showResumeCard(rt, label);
  };
  const near = (o) => {
    // 11/15 K313（kaito「直前からやり直すが毎回バグる。ちゃんと途中から遊べない」・全戦）：区切り（m.goal）を先に選んでいたので、
    //   区切りの後に十二秒おきの写しが何枚あっても、段の始め（最大で数分前・前の段）まで戻っていた（全戦の流し：越前 段4→1、
    //   木津川・三木・高遠 段→0、二度目は90秒戻し）。八秒以上前の写しのうち一番新しい物へ戻す（同じ一撃を避ける八秒は今まで通り）
    let old = [m.goal, m.recent, m.previous].filter((q) => q && rt.t - q.time >= 8);
    if (K1211_14 && !old.length) old = [m.goal, m.recent, m.previous].filter(Boolean);   // 八秒前の写しが無い時も、ある写しへ戻す（押しても何も起きない、を無くす）
    // 11/19 K363 iMac n-hetsugi（金ヶ崎の退き口：もう勝てない形になった後の写しへ戻り、八十七回同じ負けを繰り返した）：
    //   戦が「この時刻より前の写しへ」と言う時（def.retryBeforeT）は、その前の写しがあればそちらへ戻す（無ければ今まで通り）
    const lim = rt.def.retryBeforeT?.(rt);
    if (lim != null) { const before = [m.goal, m.recent, m.previous, m.start].filter((q) => q && q.time < lim); if (before.length) old = before; }
    const p = old.reduce((a, q) => (q.time > a.time ? q : a), old[0] || m.goal || m.previous || m.recent);
    // 段の時切れの負け（b_depth.js depthLose の k780Lost。戻すと消えるので先に読む）。p.lostStep：同じ写しへもう一度戻す時（直後に倒れた）も時間を残す
    const lost = m.info?.down ? null : rt.flags?.k780Lost;
    const clock = m.info?.down ? null : TIMEUP.get(rt); TIMEUP.delete(rt);
    restore(p, p === m.goal ? m.cp : cpLabel(rt));
    if (clock) p.lostClock = clock;
    p.lostClock?.(rt);
    // 持ち場の見張り（k780_guard.js・k780Lost は数）で負けた時：右上の段の覚え（stages.js）が写しより先のままだと、戻した直後に
    //   「段が替わった」と見て、戻す前の長い間を数えたまま同じ秒に負け直した（根来寺・太田城）。覚えも写しの時の段へ戻す（?retryseg=0 で前）。
    //   戻す途中（flags がまだ先の値の時）にも段が数えられるので、戻し終えた後に置く
    if (typeof lost === 'number') p.rewindStage = true;
    if (RETRYSEG && p.rewindStage) {
      stageRewind(rt, p.stageI);
      // 写しは一つだけで段の替わる直前の事もある：見張りが次に見るのを、戻してから二十秒より後にする（その間に手を動かせば越えられる。何もしなければ負ける）
      if (rt._k780) rt._k780.grace = rt.t + 20;
    }
    const step = lost ? lost.step : p.lostStep;
    if (step != null && depthRetryClock(rt, step)) p.lostStep = step;
    if (o) setAssist(rt.army, o);   // 写しを戻した後に置く（Symbol の鍵なので次の再開でも残る）
    // 時間切れで負けた後に直前から戻すと、すぐ同じ打ち切りに当たって負け直した（11/9 稲葉山・1.7.1 と揃える）。負けた数だけ打ち切りを四分ずつ延ばす
    if (!m.info?.down) { rt.pacingBonus = 240 * (LOSSES.get(rt) || 1); retryFresh(rt); }   // K1501：八秒前の写しへ戻ると、段の負けの刻が尽きる手前のままで、すぐ同じ負けになった
  };
  // K648：押すと確かめの札（取り消せない）→［小判○枚で続ける］で一度だけ減らして、倒れた所（八秒前の写し）から続ける。失敗したら小判を戻す
  const tag = ++payTag;
  const pay = d.querySelector('[data-pay]');
  const go = () => {
    if (m.dialog !== d || !canContinue() || !payContinue(tag)) return;
    try { near(null); } catch (e) { refundContinue(tag); console.error(e); }
  };
  d.querySelector('[data-near]').onclick = () => {
    // K2011：写しを戻すと銭も写しの時の数へ戻るので、戻した後に今の数へ置き直してから引く（前に払った分が戻らない）。戻しに失敗したら引かない。足りない分は付け（戦の褒美から引く）
    if (zOn) {
      if (m.dialog !== d) return;
      const kan = rt.G.kan; near(null); rt.G.kan = kan;
      const pay = Math.min(zPrice, Math.max(0, zeniHave(rt.G)));
      if (pay) addKan(rt.G, -pay / 1000);
      if (zPrice > pay) Z1DEBT.set(rt, (Z1DEBT.get(rt) || 0) + zPrice - pay);
      Z1N.set(rt, zN + 1); Z1STAT.n++; Z1STAT.paid += pay; Z1STAT.owed += zPrice - pay;
      return;
    }
    if (K1211_14 && (m.recent || m.goal || m.previous)) { if (m.dialog === d) near(null); return; }
    if (!canContinue() || !pay.hidden) return;
    pay.innerHTML = `<p style="font-size:16px;line-height:1.5;margin:0 0 4px">小判${CONTINUE_KOBAN}枚を使って、倒れた所から続けます。</p><p style="font-size:14px;margin:0 0 8px;color:var(--iro-washi-2,#cdbf9f)">使った小判は戻りません。</p><div style="display:flex;flex-direction:column;gap:8px">` +
      B('data-pay-go', `小判${CONTINUE_KOBAN}枚で続ける`, true) + B('data-pay-no', 'やめる') + '</div>';
    pay.hidden = false;
    const yes = pay.querySelector('[data-pay-go]');
    yes.onclick = () => { yes.disabled = true; go(); };
    pay.querySelector('[data-pay-no]').onclick = () => { pay.hidden = true; pay.innerHTML = ''; d.querySelector('[data-near]').focus({ preventScroll: true }); };
    yes.focus({ preventScroll: true });
  };
  m.accept = () => {
    close(); m.accepting = true;
    rt.finish(m.info, Math.min(m.delay ?? 1, 1));   // 結果を選んだら待たせない（kaito 11/9：Q から敗北の画面までが長い）
  };
  d.querySelector('[data-result]').onclick = m.accept;
  // 12/04 iMac 不具合の係（youken H7「死んだのに画面が変わらず、続きからもできない」・PC の Web・全戦）：マウスの捕まえを外すのが初めの戦だけで、
  //   二戦目からは札が出ても矢印が消えたまま釦を押せず、討たれた所で止まって見えた。札を開く時は、どの戦でも捕まえを外す
  if (document.pointerLockElement) document.exitPointerLock?.();
  if (first) {
    m.input.clear?.();
    d.querySelector(canContinue() || (K1211_14 && (m.recent || m.goal || m.previous)) ? '[data-near]' : '[data-result]').focus({ preventScroll: true });
  }
  return true;
}

export function disposeRetry(rt) {
  const m = memories.get(rt);
  if (m?.onKey) document.removeEventListener('keydown', m.onKey, true);
  m?.unskip?.();
  if (m?.dialog) { m.dialog.close(); m.dialog.remove(); }
  memories.delete(rt); rt.retryOpen = false; hurtOff(rt);
}
