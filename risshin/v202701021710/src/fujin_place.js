// 布陣の表（fujin_table.js）を並べる共通の仕組み（11/14 束A）。battle.js が毎コマ呼ぶ。表のある戦だけ働く。
//   見せかけの兵は作らず、備ごとに「本物の備」を置く（同じ名は一つ・兵の装束はその戦の兵から・旗と具足は表のとおり）。
import { slotFoot, footRow } from './k1231_ji.js';
import { f96On } from './f96_hata.js';
import { hiddenSpot, seenSpot } from './spawn_sight.js';
const K153_REAR = typeof location === 'undefined' || !/[?&]k153w=0(&|$)/.test(location.search);   // K153：持ち場を横へ動かせない戦は、見ている野に立てず自陣の奥から歩かせる
import { FUJIN } from './fujin_layout.js';
import { fillRows } from './fujin_fill.js';   // 12/08 布陣図の照らし（docs/status/fujin_match.md）
import { realFromLight, pruneFar } from './depth_reserve.js';
import { sleepFarFor, wakeSlept } from './real_focus.js';   // K800：遠い画面の外の組を眠らせて枠を空ける（共通）
import { isTouch } from './touch.js';
import { nobori } from './props.js';
import * as THREE from 'three';
import { drawMon } from './textures.js';
import { idleFarTick } from './idle_far.js';
import { wakeHold } from './fujin_leash.js';   // K815：遠い持ち場の塊は起こさない・前へ出さない（全戦共通・?k815all=0 で前）
import { realCapOf, MEM_BUDGET } from './device_tier.js';   // 11/20 記憶の予算
import { HEICHOU_ON } from './heichou.js';
import { ROOT1227, ROOT_STAT, rootRowN, rootFit } from './root_soldiers.js';   // 12/27 根の直し②（?root1227=1 の時だけ・docs/specs/root_soldiers_1227.md）
const ROOT_FITV = ROOT1227 && !(typeof location !== 'undefined' && /[?&]rootfitv=0(&|$)/.test(location.search));   // 十三回目：視界の行を厚く立てる口（rootFit・?rootfit=1）は、持ち場が映っていない時だけ通す（?rootfitv=0 で前）
import { heichouFujin, rootSpotSeen } from './heichou_army.js';   // 12/27 兵の帳（?heichou=1 の時だけ）
// 12/07 K794（kaito 関ヶ原の遠くの翼に丸「配置したことになってるけど実際の戦に反映されてない・近づいたら消える」）：
//   パソコンで lazy の無い表は、始めに遠い・上限で立てられない行を取っておかずに捨てていた（関ヶ原 30秒：73行のうち立ったのは2・71が捨てられ二度と立たない）。
//   全部の表で取っておき（_fjPend）、近づけば立てる。遠く離れて待つだけの備の片付け（releaseFar）もパソコンで使い、空いた枠で行く先の備を立てる。
//   取っておきの間は fujin_light.js がその場所に同じ備の軽い描きを置き、立てば軽い描きを消す（消えない・入れ替わる）。?k794=0 で前
export const rowKey = (r) => `${r.key}|${r.name || ''}|${Math.round(r._off || 0)}`;   // 行の名札（fujin_light.js と同じ）
// K835：パソコンの布陣の表の本物の上限を天王寺並みに頭打ち（12/08 クラウドさ・?k835=0 で前）
export const K835 = typeof location === 'undefined' || !/[?&]k835=0(&|$)/.test(location.search);
const PC_CAP_MAX = 600;
// 12/12 クラウドわ（全アカウント最優先の重さ・引っかかり：天王寺の開戦の一コマで本人の 70m 内の備 四つ・六十人を一度に組み 144ms 止まった〔K814W の近い行は一コマの枠 BUD を待たない〕）：
//   一コマに備を組む時間を 携帯 12ms・パソコン 24ms までにし、越えたら残りの行は次のコマへ（_fjNext・毎コマ続きを立てる）。一コマに一つは必ず立てるので、近い行も数コマ（0.1 秒ほど）で揃う。
//   数・並び・立てる所は同じ。?k1212fj=0 で前
const K1212FJ = typeof location === 'undefined' || !/[?&]k1212fj=0\b/.test(location.search);
// 12/25 kaito2 毎時（K1233 kaito 12/20「近づくと兵が消えるのとか治ってないし」・携帯だけ・全戦共通）：本物の上限を 150 にした（K1270・12/21）後、
//   携帯で上限から引く表（tHard・tRoom −30 など。上限 250 の頃に 220 へ収める引き）は 120 が埋まったままになり、本人の 50m 内に来た行が
//   いつまでも立たず、軽い描きだけが 40m の輪で目の前で消えていた（描かずの歩き寄り kieru_walk.mjs TOUCH=1：本編 33 戦のうち 15 戦・稲葉山 139 人）。
//   tHard の表だけ：本人の 50m 内に来た描きの見える行は、表の引き（負の tRoom）を見ずに端末の上限（150）の内で小さな塊（10〜20 人）で立てる。
//   上限に四人の空きも無ければ今まで通り待つ。上限 150 は越えない。tHard の無い表は前と同じ（始めは全部の表で「空きが無ければ待つ」も入れたが、
//   重さの帳で関ヶ原 k06 の一コマ 95% が六回とも旧より悪く〔112〜139／旧 91〜106ms〕、tHard の表だけに絞った）。?k1225nr=0 で前
const K1225NR = !(typeof location !== 'undefined' && /[?&]k1225nr=0\b/.test(location.search));
const K1217CAP = typeof location !== 'undefined' && /[?&]k1217cap=1\b/.test(location.search);   // 12/17 帳を通るまで既定は切る（kaito「既定をいきなり変えない」・?k1217cap=1 で入れる）   // 12/17 パソコンの本物の下限（下の pcCap）
const PC_FLOOR = 420;
const K1216FB = typeof location === 'undefined' || !/[?&]k1216fb=0\b/.test(location.search);   // 12/16 備を総勢に見合う塊の数に（下の fujinPlace）
const F01EDGE = typeof location === 'undefined' || !/[?&]f01edge=0\b/.test(location.search);
// 12/11 クラウド F01（1.11 近づくと消える兵・太田城 near_swap：本人の 140〜170m で立つ行〔仙石の西南の備 一〜三〕が、持ち場が画面の中だからと 90m 離れた見えない所に立ち、
//   持ち場の軽い描き 144 人はその場で消え、本人が着いても誰もいなかった〔組は 40〜60m 先を歩いている途中〕）：軽い描きが持ち場に見えている行は、遠くても（90m の外でも）
//   描きの立つ持ち場そのものに立てる（90m 内の入れ替えと同じ。描きと本物が同じ所で替わる）。数・上限・立てる時は変えない。?f01spot=0 で前
//   （100m より先の軽い軍勢は world_lod の「遠い大軍は描かない」で描かれていないので、遠い持ち場に本物が立つだけ。体は描く遠さ・霧の内に入った兵から一人ずつ出る）
const F01SPOT = typeof location === 'undefined' || !/[?&]f01spot=0\b/.test(location.search);
export const K794 = typeof location === 'undefined' || !/[?&]k794=0(&|$)/.test(location.search);
const K814W = typeof location === 'undefined' || !/[?&]k814w=0(&|$)/.test(location.search);
// 12/12 クラウド八尾の持ち主（重さ・全戦）：行だけの倍率 r.reachK（八尾の大坂の奥・徳川の奥・今川・太田城の行）は立てる遠さ（placeRows の dR）では割るのに、
//   片付け（releaseFar）は表の T.reachK だけで測り、立てた次の一秒で片付け、また立てるを毎秒繰り返していた（八尾 木村の後備え 一 一 が 200秒で 160 人湧き）。片付けも同じ行の倍率で測る。?k1212rk=0 で前
const K1212RK = typeof location === 'undefined' || !/[?&]k1212rk=0(&|$)/.test(location.search);
// 11/19 係（天王寺レベルの軍勢・携帯の重さ）：表が idleFar の戦は、表が立てた備（_fjR）のうち本人から遠く持ち場で待つだけの組を休ませる（idle_far.js・天王寺と同じ手。携帯だけ）
export function fujinIdleFar(rt) { const T = fujinFor(rt); if (T && T.idleFar && rt.flags._fj) idleFarTick(rt, { pc: !!T.idleFarPc, foeR: T.idleFarFoe ? (g) => (g._fjR?.row === T.idleFarFoe.row ? T.idleFarFoe.r : 50) : null, only: (g) => !!g._fjR || !!g._idleOk }); }   // _idleOk：戦の筋の組でも、持ち場で待つだけの組は休ませてよい印（設楽原の柵の後ろの将の旗本 11/19）

// 12/08 kaito「自分が見てる範囲だけ生きればいい。真後ろを見た瞬間は真後ろの兵が生きていないといけないが、視野の範囲は確実に生きるように」：
//   本物の兵の数を見ている向きへ回す。カメラの向きから 70 度より外（後ろ・真横の奥）の行は、立てる・片付ける遠さを 2.2 倍に測る（遠い後ろは軽い描きのまま・前は本物）。
//   本人の 50m の内は向きに関わらず本物のまま（振り向いた時に消えない）。?k832=0 で前
// 1/02 kaito2 S1 K1295（kaito 12/21「急に現れない」）：本人が近い行は軽い描きが無くても litDirect で「入れ替え」の印が付き、見える所の逃がし（spawn_hide.js）を素通りして画の中に急に現れた
//   （長島 400秒で 28 人・そこに描かれていた絵の兵 0）。?k1295s=1 の時は、本当に軽い描きが在る行だけを入れ替えに数える。既定は切
const K1295S = typeof location !== 'undefined' && /[?&]k1295s=1(&|$)/.test(location.search);
// 本物の立つ所 at に軽い描きの兵が実際に描かれているか（行が在っても離れている・カメラの描かない輪の内なら描かれていない）
// 兵は行の座標から数十 m ずれて立つことがある（塀の押し出し・置き直し）ので、立った兵の真ん中で見る
const midOf = (g) => { let n = 0, x = 0, z = 0; for (const u of g.units || []) if (u.alive) { x += u.pos.x; z += u.pos.z; n++; } return n ? { x: x / n, z: z / n } : null; };
const drawnHere = (rt, L, at) => { const c = rt.camera?.position; return !!(L && L.visible !== false && L._fjAt && c && Math.hypot(L._fjAt.x - at.x, L._fjAt.z - at.z) <= (L._fjE || 0) + 8 && Math.hypot(at.x - c.x, at.z - c.z) > (L.army?.U?.uFakeNear?.value ?? 150)); };
const K832 = !(typeof location !== 'undefined' && /[?&]k832=0\b/.test(location.search));
const _vk = { t: -1, fx: 0, fz: 1, ok: false };
// 12/26 F12 ?f12rel=1（既定は切・kaito「映っている兵が近づくと消えるのは一切禁止」）：表の備の片付け（releaseFar・freeRoom）は、
//   画面に映っていて霧の手前にいる兵が一人でもいる備を外さない（一宮＝lazyFrom が河原の北西の決まった所なので本人の 15m 先の城山の備が列ごと外れた・
//   桶狭間＝備の真ん中が画面の外でも端の兵が 46m 先に映っていた）。映らなくなってから外す
const F12REL = ROOT1227 || typeof location !== 'undefined' && /[?&]f12rel=1(&|$)/.test(location.search);   // 12/27 根の直し②：?root1227=1 でも入（映っている備は外さない）
let f12M = null, f12T = NaN, f12C = null;
const f12Mat = (rt) => { const cam = rt.camera; if (!cam || !cam.projectionMatrix) return null; if (f12C !== cam || f12T !== rt.t) { cam.updateMatrixWorld(); (f12M ??= cam.projectionMatrix.clone()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f12C = cam; f12T = rt.t; } return f12M.elements; };
const f12Seen = (rt, us) => {   // 前のコマの u.offscreen に加えて、今のカメラで画面に入るかも測る（カメラを振った直後の兵も外さない）
  const t0 = performance.now(), lim = Math.min(rt.scene?.fog?.far || 150, rt.camera?.far || 150, 200); let e;   // 12/26 F12：カメラの行列は要る時だけ・一コマに一度だけ作る（前は呼ぶたびに clone して作っていた・答えは同じ）
  const r = us.some((u) => {
    if (!u.mesh || (u.camD ?? 999) >= lim) return false;
    if (u.offscreen === false) return true;
    if (e === undefined) e = f12Mat(rt);
    if (!e) return false;
    const x = u.pos.x, y = u.pos.y + 1, z = u.pos.z, w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w <= 0.1) return false;
    return Math.abs((e[0] * x + e[4] * y + e[8] * z + e[12]) / w) < 1.2 && Math.abs((e[1] * x + e[5] * y + e[9] * z + e[13]) / w) < 1.3;
   });
  globalThis.__f12ms = (globalThis.__f12ms || 0) + performance.now() - t0; globalThis.__f12n = (globalThis.__f12n || 0) + 1;   // 確かめの道具の為（旗の時だけ通る）
  return r;
};
export function viewK(rt, x, z, me) {
  if (!K832 || !me) return 1;
  if (_vk.t !== rt.t) { _vk.t = rt.t; const c = rt.camera; _vk.ok = false; if (c && c.matrixWorld) { const e = c.matrixWorld.elements, fx = -e[8], fz = -e[10], L = Math.hypot(fx, fz); if (L > 0.1) { _vk.fx = fx / L; _vk.fz = fz / L; _vk.ok = true; } } }
  if (!_vk.ok) return 1;
  const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz);
  if (d < 50) return 1;
  return (dx * _vk.fx + dz * _vk.fz) / d > 0.34 ? 1 : 2.2;   // cos70°
}
export function fujinFor(rt) {
  const id = rt.def && (rt.def.key || rt.def.id);
  const T = id && FUJIN[id] ? FUJIN[id] : null;
  // 11/29 クラウドか（K582）：表の lordAlt＝信長で出陣（総大将）の回だけ別の表を使う（d07 三方ヶ原：側を入れ替えた表は足軽の回だけ）
  const T2 = T && T.lordAlt && rt.G?.lord && FUJIN[T.lordAlt] ? FUJIN[T.lordAlt] : T;
  // 12/30 クラウドせ K1984-2（docs/specs/shijitsu/takato.md 99行）：戦の def.fujinOmit（行の key の正規表現）に当たる行を、始めから置かない（途中で消さない）。
  //   表そのもの（FUJIN）は書き換えず、同じ表を写す側（武田編 d14 など）は変わらない。写しは表ごとに一度だけ作る
  const om = T2 && rt.def?.fujinOmit;
  if (!om) return T2;
  const c = _omitC.get(T2);
  if (c && c.om === om) return c.T;
  const T3 = { ...T2, rows: T2.rows.filter((r) => !om.test(r.key || '')) };
  _omitC.set(T2, { om, T: T3 });
  return T3;
}
const _omitC = new WeakMap();
// 12/12 F21（k06 103〜131 秒：布陣の表の後ろの備の大将・筒井定次の一人目の作り 24〜26ms）：表の大将（行の leaders・塊の lead・史実で足した備の lead）を並べる。
//   支度の warmNamedLater（army_reserve.js）が、まだ居ない者を見えない所で一度作って形の置き場を温める（番号と乱数は戻す）。?f21late=1 の時だけ（既定は切）
export function fujinLeaders(rt) {
  const T = fujinFor(rt); if (!T || rt.def.ownFujin) return [];
  const out = [], seen = new Set();
  const add = (nm, side) => { if (!nm || typeof nm !== 'string' || seen.has(nm)) return; seen.add(nm); out.push({ type: 'busho', team: side ? 1 : 0, o: { name: nm, _fjLeader: true } }); };
  let fill = []; try { fill = fillRows(rt, T); } catch (e) { /* 足す備が読めなければ表の行だけ */ }
  for (const r of (T.rows || []).concat(fill)) { for (const n of r.leaders || []) add(n, r.side); for (const b of r.blocks || []) add(b.lead, r.side); }
  return out;
}
export function fujinTick(rt, enemyGroup, allyGroup) {
  SLOT_W = rt.world || null;
  const T = fujinFor(rt); if (!T || rt.def.ownFujin) return;
  // 11/15 クラウドわ（K315「行けばいる」）：表が lazy の戦は、初めに遠かった備を取っておき、本人が近づいたら（1秒ごとに見る）その時に出す
  if (rt.flags._fj) {
    // 11/21 クラウドわ（K564 開戦直後の一コマの山 賤ヶ岳 838ms）：一コマで立て切れなかった始めの備を、次のコマから少しずつ立てる
    if (rt.flags._fjNext && rt.flags._fjNext.length && rt.player?.u) { const P = rt.flags._fjNext; rt.flags._fjNext = []; placeRows(rt, T, P, rt.flags._fj, enemyGroup, allyGroup); }
    if (rt.player?.u && (rt.t || 0) >= (rt.flags._fjPendT || 0)) {
      rt.flags._fjPendT = (rt.t || 0) + 1;
      // 11/16 MacBook天王寺-広さ（K315「行けばいる」・携帯）：携帯は本物の兵が上限を超えると近づいた備を立てられず、城の側へ歩いても空だった。
      //   本人から遠く（175m 超＝立てる 140m の外）離れて持ち場で待つだけの備（斬り合っていない・崩れていない）は片付けて取っておきの列へ戻し、近づけばまた立てる
      if (isTouch || K794) releaseFar(rt, T.reachK || 1, T);
      try { wakeSlept(rt); } catch (e) { /* そのまま */ }   // 12/12 上田：freeRoom で眠らせた組を、本人が 75m に来れば起こす（realFocus の回らない戦）
      if (rt.flags._fjHeld && rt.flags._fjHeld.length && rt.def.fujinRowHold) { const H = rt.flags._fjHeld, keep = []; for (const r of H) (rt.def.fujinRowHold(rt, r) ? keep : (rt.flags._fjPend || (rt.flags._fjPend = []))).push(r); rt.flags._fjHeld = keep; }
      if (rt.flags._fjPend && rt.flags._fjPend.length) { const P = rt.flags._fjPend; rt.flags._fjPend = []; placeRows(rt, T, P, rt.flags._fj, enemyGroup, allyGroup); }
      if (HEICHOU_ON) heichouFujin(rt);   // 12/27 兵の帳の二段目：取っておきの行を帳へ（?heichou=1 の時だけ・heichou_army.js）
    }
    lateAttach(rt, T);   // 11/28 K456：後から立った同じ家の武将へ付け直す
    fujinMoves(rt, T);
    fujinAdvance(rt, T);
    return;
  }
  // K794：片方（または両方）の装束が二十秒たっても覚えられない戦（籠城の伏見・本能寺の織田の供・今福）は、表の備が一つも立たなかった
  //   （全64戦の描かずの数え：本能寺 42・伏見 55・今福 69 行が立たず取っておきにも入らない）。覚えた側の写し（側と家だけ替える）か、足軽と侍の素の手本で立てる
  if (K794 && rt.player?.u && (rt.t || 0) > 20 && !(rt._tpl?.E && rt._tpl?.A)) {
    const T0 = rt._tpl || (rt._tpl = {}), base = { list: [{ type: 'ashigaru', n: 14, o: {} }, { type: 'samurai', n: 3, o: {} }] };
    for (const [k, tm, sd] of [['E', 1, 'b'], ['A', 0, 'a']]) if (!T0[k]) { const h = T0[k === 'E' ? 'A' : 'E'] || base; T0[k] = { ...h, o: { ...(h.o || {}), team: tm, faction: rt.def.sides?.[sd]?.faction || h.o?.faction || (tm ? 'enemy' : 'oda') } }; }
  }
  if (!rt._tpl || !rt._tpl.E || !rt._tpl.A || !rt.player?.u) return;   // 兵の装束が覚えられてから（戦の始めの数コマ後）
  const me = rt.def.lazyFrom?.(rt) || rt.player.u.pos, list = rt.flags._fj = [];   // K661 lazyFrom：側を入れ替えた写しは元の本人の所から近い備を本物にする（元の戦と同じ数・同じ重さ）
  // 11/14 クラウドさ（K287②・K292「備は細い一本線で図鑑の厚い列・旗の林に遠い」）：表の行に blocks があれば、その列を大名・将ごとの塊に分ける
  //   （塊ごとに家の旗・ranks の段の厚み・nobori で塊の後ろに家の幟を林のように立てる。本物の兵と立てた幟だけ）。携帯は一列に二塊まで
  const rows = [];
  const R0 = attachRows(rt, T, T.rows.concat(fillRows(rt, T)));   // 12/08 布陣図の照らし：史実の表にあって戦に居ない備を足す（fujin_fill.js・?fjfill=0 で前）   // 11/20 K456：家ごとの塊を、その家の名のある武将の備の前・周り・後ろへ（布陣を一つに）
  // 12/16 kaito（if02 信玄上洛「スカスカ　他の戦もこうなってるんちゃう」）：二万・三万の軍でも、表の備は塊二つ（幅 26m）ほどで間がだだっ広かった。
  //   パソコンは、名の無い塊だけの備を総勢に見合う塊の数（その側の総勢×0.85÷その側の備の数÷九百人、六つまで）に広げ、幅も塊の数に合わせる（天王寺の列と同じ厚み）。
  //   本物の上限（K835 の六百）と遠い備は軽い描きのままは同じ。携帯は今のまま（一列に二塊・重さを増やさない）。?k1216fb=0 で前
  let fbMen = null;
  if (K1216FB && !isTouch) { try { const f = rt.def.force?.(rt), ns = [0, 0]; for (const r of R0) ns[r.side ? 1 : 0]++; const fa = f && (f.a0 ?? f.a), fb = f && (f.b0 ?? f.b); if (fa > 0 && fb > 0) fbMen = [fa * 0.85 / Math.max(1, ns[0]), fb * 0.85 / Math.max(1, ns[1])]; } catch (e) { fbMen = null; } }
  for (let r of R0) {
    if (!r.blocks || !r.blocks.length) { rows.push(r); continue; }
    if (fbMen && !r.noGrow && (r.leadAttach || r.blocks.every((b) => !b.lead))) {
      const K0 = r.blocks.length, want = Math.min(6, Math.round(fbMen[r.side ? 1 : 0] / 900));
      if (want > K0) { const base = String(r.blocks[0].name || r.name).replace(/ [一二三四五六]+$/, ''); r = { ...r, w: (r.w || 13 * K0) * want / K0, blocks: Array.from({ length: want }, (_, i) => r.blocks[i] || { name: `${base} ${'一二三四五六'[i]}` }) }; }
    }
    const B = isTouch ? r.blocks.slice(0, 2) : r.blocks, K = B.length, c = Math.cos(r.facing || 0), s = Math.sin(r.facing || 0);
    B.forEach((b, k) => {
      // 11/16 MacBook天王寺-厚み（広さの係の頼み：携帯の塊が10〜12人で薄い）：携帯の deep の表は、一列の二つの塊を列の幅いっぱいに離さず、肩を並べて一つの厚い塊に寄せる（中心の間 5m・兵の数は同じ）
      const off = K > 1 ? ((k + 0.5) / K - 0.5) * (isTouch && T.deep ? Math.min(r.w * 0.92, K * 5) : r.w * 0.92) : 0;   // 列の横（向きに直角）に並べる
      rows.push({ ...r, _off: off, x: r.x + c * off, z: r.z - s * off, w: r.blockW || 10, count: r.blockCount || 480, name: b.name || b.lead + 'の備', leaders: b.lead && (!b.onField || !rt.army.units.some((u) => u.alive && u.name === b.lead)) ? [b.lead] : null, standIn: b.onField ? b.lead : null, leadOnce: !!b.leadOnce, flag: b.flag || r.flag, block: true });
    });
  }
  placeRows(rt, T, rows.map((r) => footRow(rt, r)), list, enemyGroup, allyGroup);   // 12/31 K341-1：置き場が切岸の上の行は近い陸へ（k1231_ji.js）
}
// 12/25 クラウドせ（優先1「寄ると兵が別の物に替わる」・姉川 パソコンの値 874×402・描くまま）：パソコンの入れ替えは上限を pcCap（250〜400）で見ていたが、units.js の本物の上限（REALCAP_Q 150）が
//   空の組に名の無い兵を二人しか出さず、本人の 50〜90m 先で軽い描き 48 人が本物二人に替わっていた（森可成の中の段へ寄る時、表の二十一組がみな二人）。
//   携帯と同じく、本物の上限に二十人の空きの無い間は 50m の外の入れ替えを待ち、軽い描きを残す（50m 内は今まで通り必ず本物）。?k1225rc=0 で前
const K1225RC = !(typeof location !== 'undefined' && /[?&]k1225rc=0\b/.test(location.search));
function placeRows(rt, T, rows, list, enemyGroup, allyGroup) {
  // 12/08 クラウドさ（Web の重さ・kaito 12/08「全ての戦がぬるぬる動くまで」）：表の pcCap 2100（越前・森部・志賀・比叡山・杭瀬川・根来・刀根坂）でパソコンの本物の兵が
  //   60秒で千五百人に達し、Mac の Chrome で 5〜10fps（web_fps_1208 の重い上位）。天王寺（約540人）並みの PC_CAP_MAX で頭打ちにする。遠くの大軍は遠景の軽い作り（K798）。表の pcCapMax で戦ごとに変えられる（志賀は味方が枠を埋めて敵が 190→7 になったので別）。?k835=0 で前
  const pcCap0 = T.pcCap != null && K835 ? Math.min(T.pcCap, T.pcCapMax ?? PC_CAP_MAX) : T.pcCap ?? realCapOf(rt.def);
  // 12/17 kaito「他の戦もスカスカ」：パソコンの本物の上限が二百五十のままの戦（高遠ほか）は枠が埋まり、本人の五十〜六十m先の備が取っておきのまま出なかった。
  //   表を使う全戦のパソコンは天王寺の本物の数（約四百）を下限にする。携帯は変えない（重さは同じ）。?k1217cap=0 で前
  const pcCap = !isTouch && K1217CAP ? Math.max(pcCap0, Math.min(PC_FLOOR, MEM_BUDGET.real ?? PC_FLOOR)) : pcCap0;
  const me = rt.def.lazyFrom?.(rt) || rt.player.u.pos;   // K661
  // 11/15 iMac三十四（K210・K315 kaito「この人数ならパソコンは良い。携帯はやばい」）：携帯で lazy の表（天王寺）は、本物の兵が上限＋30 を超える間は備を立てず取っておく
  //   （NORENDER 150秒の最大 473・iPhone の真似で一コマ 120ms だった）。数が減れば一秒ごとに見直して立てる。パソコンは今のまま（布陣の表の厚み K287）
  let live = -1;
  // 11/20 K285（司令塔：大軍にした長久手・千石堀・根来・太田・八王子・小田原・伏見が携帯で本物 266〜358）：表の tRoom＝携帯で上限に足してよい数（既定 30）。tRoom のある表は lazy でなくても携帯は同じ見張りを使う
  // 11/21 K285（全64戦の携帯の測りで多くが 270〜310）：携帯は全部の表で上乗せを既定 0 に（表ごとの tRoom で変えられる）
  // 11/28 クラウド 伏見の持ち主（K564）：tRoomPC があればパソコンはそちら（携帯だけ空きを引き、パソコンの軍勢の厚みは変えない）
  // 11/28 20:30 クラウド有岡の持ち主（K564）：tRoomMem があれば記憶の予算のある携帯（mem 6GB 以下）だけそちら（有岡：予算を越えた分を外すと表がまた備を立てていた）
  const room = (MEM_BUDGET.real != null && T.tRoomMem != null ? T.tRoomMem : !isTouch && T.tRoomPC != null ? T.tRoomPC : T.tRoom) ?? 0;
  const roomFull = () => { if (live < 0) { live = 0; for (let _a = rt.army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && !u.gone) live++; if (isTouch && T.tPend) live += rt.army.pendingSpawn || 0; } return live >= (isTouch ? realCapOf(rt.def) : pcCap) + room; };   // 12/19 クラウド 越前一向の持ち主（K564）：表の tPend＝携帯で、一コマ二人ずつ組む待ち（army.pendingSpawn）の兵も上限の数えに入れる（開戦の台本の兵が待ちの間に表の備が一度に通り、27〜31秒に 211→370 立った）。無い表は今まで通り   // 11/27 クラウド17（司令塔：パソコン 1600×900 で御館の乱 3803人・1コマ117ms・頁が固まった）：パソコンも上限（realCap）で頭打ち（×3 をやめる）。大軍は遠景の軽い作りで見せる   // 11/22 長の決め（PC だけ千八百以上・携帯の上限は変えない）：表の pcCap＝パソコンの本物の上限（無ければ携帯×3）。// 11/21 K564：パソコンも上限（携帯の×3）。岩村は最大1988人で一コマ60ms だった
  // 11/21 クラウドわ（K564）：開戦の一コマで表の備を全部立てると、兵の形づくりで一コマが 0.5〜0.9 秒止まった（賤ヶ岳 838ms・frame_prof で realFromLight 200ms＋布陣の外の分）。
  //   一コマに立てる本物の兵を BUD 人までにし、残りの行は本人に近い順に次のコマへ回す（_fjNext。fujinTick が毎コマ続きを立てる・数コマで揃う）
  const BUD = isTouch ? 28 : 72; let spent = 0;
  const fjT0 = performance.now(), fjMs = isTouch ? 12 : 24;   // K1212FJ
  // 11/28 K467 kaito2 毎時（三方ヶ原「武田の寄せで十人ほどしか来ない」）：表の foeFirst＝敵の行を味方の行より先に立てる。近い順だけだと徳川の塊が上限（PC 500・携帯 250）を先に埋め、
  //   武田の塊三十五列が取っておきのまま一つも立たず、寄せる塊が無かった（描かず：PC 徳川437・武田106→61）。兵の上限は変えない（重さは同じ）
  const foeK = T.foeFirst ? (r) => (r.side !== (rt.player?.u?.team ?? 0) ? 0 : 1e9) : () => 0;
  // 12/07 K814（一宮・八尾・八王子・桶狭間・道明寺の写し：lazyFrom の所に近い行が一コマの枠を先に取り、本人の 25m の行が後回しのまま描きだけ 40m で消えた）：
  //   側を入れ替えた写しは、元の本人の代わりと本人の近い方で並べる（本人の近くの行が先に立つ）。?k814w=0 で前
  const pu = K814W && rt.def.lazyFrom && rt.player?.u?.pos;
  if (rows.length > 1) { const d2 = (r) => Math.min((r.x - me.x) ** 2 + (r.z - me.z) ** 2, pu ? (r.x - pu.x) ** 2 + (r.z - pu.z) ** 2 : 1e18) + foeK(r); rows = rows.slice().sort((p, q) => d2(p) - d2(q)); }
  // 12/04 クラウドか（youken K1「敵が本陣の前にだけ固まり、遠くに軍勢がいない」）：foeFirst の無い表は、近い順のまま敵と味方の行を互い違いに立てる。
  //   姉川の描かずの数え（120秒）で、織田の塊（稲葉・佐久間の後備え 210人）が上限を先に埋め、浅井・朝倉の塊は十七行のうち二行しか立たなかった
  //   （敵87・味方412・敵は全部本人の120m 内）。兵の上限は変えない（重さは同じ）。止める：表の foeFirst: false・?k1foe=0（前後の比べ）
  if (rows.length > 1 && T.foeFirst == null && !(typeof location !== 'undefined' && /[?&]k1foe=0\b/.test(location.search))) {
    const tm = rt.player?.u?.team ?? 0, F = rows.filter((r) => r.side !== tm), A = rows.filter((r) => r.side === tm), M = [];
    for (let i = 0; i < Math.max(F.length, A.length); i++) { if (i < F.length) M.push(F[i]); if (i < A.length) M.push(A[i]); }
    rows = M;
  }
  const pu0 = rt.player?.u?.pos;
  for (let r of rows) {
    // 12/11 kaito_play_1211 の5「始まる前の敵」：def.fujinRowHold(rt, r)＝戦がその行をまだ出さない（真の間は本物も軽い描きも立てない。偽になれば fujinTick が取っておきへ移す）。無い戦は前のまま
    if (rt.def.fujinRowHold && rt.def.fujinRowHold(rt, r)) { (rt.flags._fjHeld || (rt.flags._fjHeld = [])).push(r); continue; }
    // 12/07 K814（根白坂の写し：本人の 25m の行が一コマの枠 BUD の待ちで六秒立たず、描きだけ 40m で消えた）：本人の 70m 内の行は枠を待たずに立てる（数は少ない）。?k814w=0 で前
    if (spent >= BUD && !(K814W && pu0 && Math.hypot(r.x - pu0.x, r.z - pu0.z) <= 70)) { (rt.flags._fjNext || (rt.flags._fjNext = [])).push(r); continue; }
    if (K1212FJ && spent > 0 && performance.now() - fjT0 > fjMs) { (rt.flags._fjNext || (rt.flags._fjNext = [])).push(r); continue; }   // 12/12 クラウドわ：一コマの時間を越えたら次のコマへ
    r = movedRow(rt, slotRow(r));   // 11/19 係（kaito 戸次川「増えた兵は動かずついて来ない」）：段ごとの行き先が満ちた後に立つ備は、その行き先に立てる
    // 11/16 MacBook天王寺-広さ（K315「行けばいる」）：本人の 80m 内まで来た備は、携帯の数の上限を 12 人まで越えても立てる（それより多い時は待つ。遠い備は releaseFar が片付ける）。始まりの陣の周りで一斉に立って 408 人になった（11/16 測り）ので越える幅を絞った
    // 11/20 K458：戦場を広げた戦（三方ヶ原 reachK 2.5）は、備を立てる遠さも同じ倍率で測る（広げる前と同じ時に同じ備が立つ・数と重さは前と同じ）
    const dR = Math.hypot(r.x - me.x, r.z - me.z) / (r.reachK || T.reachK || 1) * viewK(rt, r.x, r.z, me);   // r.reachK：広げた備の行だけの倍率（八尾・若江の大坂の奥）
    // K794：軽い描きの見えている行（fujin_light.js）は入れ替え：本人の 90m 内に来たら、軽い描きの立つ持ち場そのものに立てる
    //   （画面の外に立てて歩かせると、軽い描きが消えてから本物が着くまで持ち場が空く）。携帯は端末の上限（realCapOf・表の tRoom の引きは見ない）の内（越えると戦の上限の刈り込みが外す）。
    //   パソコンは上限の 60 人先まで（関ヶ原の本筋だけで 300〜350 立ち、近い行も一つも立たなかった。越える時は軽い描きと同じほどの小さな塊）
    const LL = K794 && rt.flags._fjLight?.m.get(rowKey(r)), lit0 = K794 && dR <= 90 && (rt.t || 0) > 20 && LL !== null && (!LL || LL.visible !== false);
    // 12/07 kaito（関ヶ原 開戦すぐ、本人の 20〜40m に軽い描きの備が立ったまま「消えてないよクソだな」）：本人の 70m 内に来た行は、時（20秒）・上限に関わらず必ず本物で立てる。
    //   軽い描き（黒い影に旗）を近くで見せない。越えた分は freeRoom・releaseFar が遠い・画面の外の兵から片付ける
    // 12/07 K814・K820（高遠 d14：側を入れ替えた写しは立てる近さを元の本人の代わり〔def.lazyFrom〕から測るので、本人が 25m に来ても行が立たず、描きは 40m の輪で隠れ、何も無かった）：
    //   本人の 70m 内に来た行は、lazyFrom に関わらず本人の所から測っても必ず本物で立てる（全戦）。?k814w=0 で前
    const dP = K814W && rt.def.lazyFrom && rt.player?.u ? Math.hypot(r.x - rt.player.u.pos.x, r.z - rt.player.u.pos.z) / (r.reachK || T.reachK || 1) : 1e9;
    // 12/07 kaito「関ヶ原 web で重かった」：70m の輪で必ず本物にすると、関ヶ原の開戦で本物が 520（上限 250）・本人の 40m 内に味方 250 人になり 10fps へ落ちた。
    //   軽い描きは 40m の内では描かない（fujin_light.js）ので、必ず本物にする輪は描きの見える縁の 50m まで・本物が上限の
    //   パソコン +120／携帯 +30 を越えたら外す（越えた行は今まで通り待つ。近くに来た描きは 40m で消える）。?nearcap=0 で前（70m・上限なし）
    const NC = !(typeof location !== 'undefined' && /[?&]nearcap=0/.test(location.search));
    //   上限を越えている時も 50m 内の行は消さずに本物で立てるが、小さな塊（パソコン 24・携帯 10 人まで）にする（近づいて消える・重いの両方を避ける）
    // 12/27 根の直し②（?root1227=1）：これから立つ行の塊の人数を、決め打ち（5〜20 人）でなく視界の残り枠（150−視界の本物・root_soldiers.js rootRowN）から配る。
    //   その分を、上限に当たる前に画面の外の兵から空ける（freeRoom＝全部 despawn 一か所を通り、映っている体は影で残る）。一秒に一度。空かなければ下の今まで通りの小さな塊
    const rvNear = dR - (F01EDGE ? Math.max(r.w || 20, r.d || 10) / 2 : 0) <= 90 || r._hView === true;   // 空けるのは、すぐ立つ近い行の分だけ（遠い行の為に空けると、立たないまま眠らせと起こしを繰り返す）
    const RV = ROOT1227 && (rt.t || 0) > 3 ? rootRowN(r.count, rvNear) : 0;
    if (RV && rvNear && (rt.flags._fjFreeT ?? -9) <= (rt.t || 0) - 1) { roomFull(); const need = live + RV - (isTouch ? realCapOf(rt.def) : pcCap); if (need > 0) { rt.flags._fjFreeT = rt.t || 0; const k = freeRoom(rt, T, me, need); live -= k; ROOT_STAT.freed += k; } }
    const nearR = NC ? 50 : 70, nearOver = NC && (roomFull(), live >= (isTouch ? realCapOf(rt.def) : pcCap));
    // 12/09 クラウド F01（1.11 近づくと消える兵・戸次川 near_swap：本人の 53〜61m の行が上限越えで待ち、行の手前の端の描きは 40m の輪で消えて、着いた所が空だった）：
    //   描きの輪（fujin_light.js）と同じく、必ず本物で立てる輪も行の手前の端（真ん中から幅・奥行きの半分）で測る。?f01edge=0 で前
    const eR = F01EDGE ? Math.max(r.w || 20, r.d || 10) / 2 : 0;
    const nearMust = K794 && (dR - eR <= nearR || dP - eR <= nearR || (HEICHOU_ON && r._hView === true)), lit = lit0 || nearMust;
    const NR = K1225NR && isTouch && nearMust && !!T.tHard && (rt.t || 0) > 3;   // 12/25 K1233（上の K1225NR）：tHard の表だけ（ほかの表は前のまま）
    const nrOver = NR && (roomFull(), live + 20 > realCapOf(rt.def));
    if (nearMust && (nearOver || nrOver)) r = { ...r, count: Math.min(r.count || 24, isTouch ? 10 : 24), blockMin: isTouch ? 5 : 8, blockMax: isTouch ? 10 : 12 };   // 12/07 長：軽い描きの予算の外の行（描きが無い）も、90m 内なら同じく入れ替える（敵味方の行が並んで立つ）
    const litDirect = lit || (F01SPOT && K794 && !!LL && LL.visible !== false && !!LL._fjAt && Math.hypot(LL._fjAt.x - r.x, LL._fjAt.z - r.z) < 15);
    // 上限を越えて立てる入れ替えの塊は小さく（パソコン 10〜16 人。軽い描きの塊と同じほど）。越えた分は本人が離れれば releaseFar・freeRoom が片付ける
    if (lit && !isTouch && (roomFull(), live >= pcCap + room)) r = { ...r, blockMin: 10, blockMax: 16, count: Math.min(r.count || 130, 130) };
    // 12/07 長（kaito K801「近くが大事 携帯も」）：携帯の入れ替えの塊は 5〜9 人だと着いた所に数人しか映らない。軽い描きの行は 20〜24 人で立てる（枠は下の眠らせで空ける）
    if (lit && isTouch) r = { ...r, tN: nearMust && (nearOver || nrOver) ? 10 : 20, _chMax: nearMust && (nearOver || nrOver) ? 12 : 24, _chScale: Math.max(r._chScale || 0, 0.1) };
    // 12/27 根の直し②：視界の行は配られた枠の人数で立てる（上限に当たっていない時だけ。携帯は一コマ二人ずつの tQueue のまま・パソコンは塊の最少を上げる）
    if (RV && !(nearOver || nrOver) && (roomFull(), live + RV <= (isTouch ? realCapOf(rt.def) : pcCap) + Math.min(0, room) || (!(ROOT_FITV && rootSpotSeen(rt.army, r.x, r.z, rt.player?.u?.pos?.y, Math.max(r.w || 20, r.d || 10) / 2 + 8) && ++ROOT_STAT.fitSeen) && rootFit(rt, live, RV)))) r = isTouch ? { ...r, tN: Math.max(r.tN || 0, RV), _chMax: Math.max(r._chMax || 0, RV + 4), _rootB: 1 } : { ...r, blockMin: Math.max(r.blockMin ?? 32, Math.min(RV, r.blockMax || 44)), _rootB: 1 };
    const rootW = !ROOT1227 ? '' : !RV ? (rvNear ? 'whyRv0' : 'whyFar') : nearOver ? 'whyNear' : nrOver ? 'whyNr' : 'whyCap';
    // K794：本人の 90m 内に来たまだ立たない行は、上限で立てられなければ、本人から 120m より遠く待つだけの兵（表の備・名の無い兵）を片付けて枠を空け、その場で立てる
    //   （関ヶ原 大谷の翼：上限 250 が他の兵で埋まり、着いても誰もいなかった）。片付けた表の備は取っておきへ戻り、軽い描き（fujin_light.js）が残る。一秒に一度だけ
    if (K794 && (dR <= 90 || (HEICHOU_ON && r._hFar === true)) && (rt.flags._fjFreeT ?? -9) <= (rt.t || 0) - 1) {   // 12/27 帳 hview2：視界の真ん中の行も、画面の外の遠い兵を片付けて枠を空ける
      const capN = lit ? (isTouch ? realCapOf(rt.def) : Math.max(realCapOf(rt.def) + 60, pcCap)) : (isTouch ? realCapOf(rt.def) : pcCap) + room, need = (roomFull(), live + (lit ? (isTouch ? 44 : 32) : isTouch ? (r.tN || 6) : 12) - capN);   // 入れ替えは二つの塊の分を一度に空ける（敵と味方の行が並んで立つ）
      if (need > 0) { rt.flags._fjFreeT = rt.t || 0; const k = freeRoom(rt, T, me, need); live -= k; }
    }
    // 11/19 クラウドさ：r.tLazy＝携帯だけ、その行を本人の 140m 内に来た時に立てる（表が lazy でなくても）。r.tN＝携帯の塊の人数（既定の 5〜6 より厚く）
    // 12/27 K265（01/02 K1683 で今の main へ当て直し）刀根坂：携帯で本人の 80m 内に来た敵の行は、本物が上限＋40 までなら立てる（表の foeNear の戦だけ・地図にだけ居る駒 b を減らす）
    const foeIn = !!T.foeNear && isTouch && dR <= 80 && r.side !== (rt.player?.u?.team ?? 0) && (roomFull(), live < realCapOf(rt.def) + 40);
    if (!foeIn && ((dR > Math.max(!isTouch && T.pcReach ? T.pcReach : r.far ? 260 : isTouch ? 140 : 190, HEICHOU_ON && r._hFar === true ? 220 : 0) && !nearMust) ||   // 11/22 長の決め：表の pcReach＝パソコンで備を立てる遠さ（携帯は変えない）
        (isTouch && r.tLazy && dR > 140) ||
        // 11/30 クラウドか（K659 三木：携帯の描かずの数え 13〜22秒 257〜264＞上限250。本人の 80m 内に来た毛利の搬入の護衛（二塊十人）が『近ければ十二人越えてよい』で立った）：
        //   表の tHard＝携帯だけ、近い行も上限を越えるなら立てずに取っておく（立てた後の数が上限の内の時だけ立てる）。パソコンと tHard の無い表は今まで通り
        (!(r._rootB && rootFit.t === (rt.t || 0)) && isTouch && T.tHard && (roomFull(), live + (NR ? 4 : r.tN || 12) > realCapOf(rt.def) + (NR ? Math.max(0, room) : room))) || (r._rootB && rootFit.t === (rt.t || 0) ? false : lit && !isTouch ? !nearMust && (roomFull(), live >= pcCap + room + 60 || (K1225RC && live + 20 > realCapOf(rt.def))) : lit ? !nearMust && (roomFull(), live + 20 > realCapOf(rt.def)) : dR > 80 ? roomFull() : (roomFull() && live >= (isTouch ? realCapOf(rt.def) : pcCap) + room + 12)))) { if (T.lazy || isTouch || K794) (rt.flags._fjPend || (rt.flags._fjPend = [])).push(r); continue; }   // far：本人の先の山場に立つ備（関ヶ原の宇喜多の二の備）
    // 11/16 MacBook天王寺-広さ（K315「近づいた時にしっかり軍勢がいる」）：携帯で lazy の表は、遠い備を片付けて空きがある間（roomFull と同じ 上限＋30 の内に収まる時）、近くに立てる塊を 6→12 人に
    const tb = isTouch && r.block && (roomFull(), live >= 0) && live + 12 < (realCapOf(rt.def)) + room ? 12 : 6;
    // 11/16 MacBook天王寺-厚み：lazy で後から立つ塊は、その時に本物の大将（onField）が出ていれば代わりの名を付けない（同じ名が二つ）
    if (r.standIn && rt.army.units.some((u) => u.alive && !u._standIn && u.name === r.standIn)) r = { ...r, leaders: null, standIn: null };
    // 11/20 K470（spawn_sight.js）：戦の途中（20秒より後）に立つ備は、見えている所なら画面の外（横・奥）に立てて持ち場へ歩かせる。置けなければ次の見直しまで待つ
    let hid = null;
    // 12/14 kaito「見えない所で湧かせて隠すのはやめ」：画面の外に立てる手（K470・K153）は止め、軽い描きの無い行は spawn_hide.js が端の後詰の群れから歩かせる（?k1214edge=0 で前）
    const K1214IN = !(typeof location !== 'undefined' && /[?&]k1214edge=0\b/.test(location.search));
    if ((rt.t || 0) > 20 && !r.fixedPos && !T.stayPut && !r.stayPut && !litDirect && !K1214IN) {   // 柵の内・付城・出丸の持ち場（stayPut）の戦は横へ回すと柵に掛かるので今まで通り
      const lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 24;
      // 11/28 K564 クラウド小牧（act bot 615秒：徳川の旗本の後備えが壁 z=120 の外 z=150 に立ち、一息で壁へ三十m 飛んだ）：戦の定義の戦う者の範囲（def.reserveBox）の内だけ（spawn_sight の farSpot と同じ）
      const B = rt.def?.reserveBox;
      // 12/04 kaito2 毎時二（K112 小谷）：def.fujinHidOk(rt, r, p)＝戦がその行の「画面の外に立てる所」を絞る（偽なら置かない。無い戦は今まで通り）
      const q = hiddenSpot(rt, r, (p) => Math.abs(p.x) < lim && Math.abs(p.z) < lim && (!B || (Math.abs(p.x) <= B.xw && p.z >= B.zn && p.z <= B.zs)) && rt.world.walkable?.(p.x, p.z) !== false && rt.def?.fujinHidOk?.(rt, r, p) !== false, r.side !== rt.player?.u?.team);   // K712：敵の備は本人の60m内に立てない
      if (!q) { (rt.flags._fjPend || (rt.flags._fjPend = [])).push(r); continue; }
      if (q !== r) hid = q;
    }
    // K153・K615①・K627①（12/04 クラウド F01）：柵の内・付城の持ち場（stayPut・fixedPos）の戦は上の「見えない所に立てる」を通らず、見ている野に備が急に立った
    //   （設楽原 bot 766秒：柴田の先手・佐々の後備えなど味方 58 人が画面の中 40〜80m に新しく現れた）。横へは回さず（柵に掛かる）、体を描く遠さの内で画面に見えている時だけ、
    //   その備の真後ろ（自陣の奥）40〜100m の見えない・歩ける・間に柵や塀の無い所に立てて持ち場へ歩かせる。そういう所が無ければ今まで通り持ち場に立てる。?k153w=0 で前
    else if (K153_REAR && !K1214IN && !litDirect && (rt.t || 0) > 20 && rt.player?.u) {
      const P = rt.player.u.pos, W = rt.world, vis = Math.max(Math.min(W?.vis ?? 150, W?.scene?.fog?.far ?? 150), W?.def?.bodySight || 0) * 1.12 + 18;
      if (Math.hypot(r.x - P.x, r.z - P.z) < vis && seenSpot(rt, r.x, r.z)) {
        const lim = (W?.def?.moveLim || rt.def?.moveLim || 176) - 24, B = rt.def?.reserveBox, f = r.facing || 0, bx = -Math.sin(f), bz = -Math.cos(f);
        for (const k of [40, 60, 80, 100]) {
          const q = { x: r.x + bx * k, z: r.z + bz * k };
          if (Math.abs(q.x) >= lim || Math.abs(q.z) >= lim || (B && !(Math.abs(q.x) <= B.xw && q.z >= B.zn && q.z <= B.zs)) || W.walkable?.(q.x, q.z) === false || W.waterDepthAt?.(q.x, q.z) > 0.25) continue;
          if (seenSpot(rt, q.x, q.z) || Math.hypot(q.x - P.x, q.z - P.z) < 30) continue;
          let wall = false; try { wall = !!rt.army?.wallBetween?.(r, -1, q); } catch (e) { wall = true; }
          if (wall) continue;
          hid = q; break;
        }
      }
    }
    // 12/07 K814（kaito「近づいたら消えた」・全戦）：軽い描きの見えている行が、武将に付けた持ち場・段の行き先（slotRow・movedRow）で描きから離れた所に立つと、
    //   描きは消え、本物は遠くに立ち、近づいた所が空になった（姉川 朝倉の先手の脇 東 三：82m 先）。描きの立っていた所に本物を立て、持ち場へ歩かせる（入れ替わる）。?k814w=0 で前
    { const at = K814W && LL && LL.visible !== false && LL._fjAt; if (at && Math.hypot(at.x - r.x, at.z - r.z) > 15 && rt.world?.walkable?.(at.x, at.z) !== false) hid = { x: at.x, z: at.z }; }
    // 11/30 K456 クラウド kaito2 毎時（姉川）：leadOnce の将は、同じ列の塊のうち先に立った一つにだけ付ける（遅れて立つ塊に付けた将が立たず、将の無い塊だけが立った）。一度立てた名は討たれても二度は立てない
    if (r.leadOnce && r.leaders && r.leaders.length) { const U = rt.flags._fjLeadOnce || (rt.flags._fjLeadOnce = new Set()); if (U.has(r.leaders[0])) r = { ...r, leaders: null }; else U.add(r.leaders[0]); }
    // 11/21 K467 携帯（クラウド k365-cloud-01）：寄せに選んだ行（mass_charge.js chargeWithRoom が _chScale・_chMax を付ける）は、携帯でも塊を厚く立てる（関ヶ原の行は 0.02 で一人ずつだった）
    try {
      // 12/05 クラウド k15持ち主（F19：天王寺・岡山の岡山口で、本人が近づいて立つ塊 14人を一コマで作り 64〜84ms 止まった）：表の tQueue＝携帯で戦の20秒より後に立つ塊は、
      //   一コマ二人ずつ組み（depth_reserve.js realFromLight の o.queue）、揃った時に keepReal・代わりの名・塊の並びと幟を付ける。数・並びは同じ。tQueue の無い表は今まで通り
      // 12/05 F19（1.11 重さ・全戦の引っかかり：姉川 141秒『柴田の後備え 西 一』6人を一コマで作り 90ms）：携帯の戦の途中（20秒の後）の塊は、表に tQueue を書かない戦も
      //   一コマ二人ずつ組む（天王寺・岡山の tQueue と同じ道）。表が tQueue: false の戦は前の通り。?apx の nofjqueue で前の通り
      const qOn = isTouch && (T.tQueue ?? !(typeof window !== 'undefined' && window.__apx?.nofjqueue)) && (rt.t || 0) > ((T.tQueueFrom != null && !(typeof window !== 'undefined' && window.__apx?.k1212tqf0)) ? T.tQueueFrom : ((typeof window !== 'undefined' && window.__apx?.k1212tqd20) ? 20 : 0)), r0 = r;   // 12/12 17 UTC クラウドか（重さ・全戦共通）：表に tQueueFrom の無い戦も携帯は開戦から一コマ二人ずつ（戦ごとに 0 を書いていた戸次川・伏見・山中ほかと同じ道を既定に。田野 開戦0秒 552ms・信貴山 169ms の一斉立て）。?apx の k1212tqd20 で前（20秒から）   // 12/12 クラウド 設楽原の持ち主：表の tQueueFrom＝一コマ二人ずつ組み始める戦の秒（設楽原 1.1秒の立て直しで二つの塊を一コマで組み 63ms）。無い表は 20 のまま。?apx の k1212tqf0 で前
      const qFin = (g) => { if (T.keep) for (const u of g.units || []) u.keepReal = true; if (r0.standIn) for (const u of g.units || []) if (u.name === r0.standIn) { u._standIn = true; u.invuln = true; } if (r0.block) blockLook(rt, g, r0); };
      const ld1 = r.leadAttach && r.leaders ? r.leaders.length : 0;   // 12/28 K1749：将の立つ塊は兵を将の数だけ減らす（合わせた数は前と同じ）
      const g = realFromLight(rt, { ...(qOn ? { queue: qFin } : {}), x: hid ? hid.x : r.x, z: hid ? hid.z : r.z, w: r.w, d: r.d, count: r.count, facing: r.facing, team: r.side, look: { flag: r.flag, armor: r.armor }, leadSoft: r.leadSoft, cav: r.cav, cavKeep: r.cavKeep, min: (isTouch ? (r.tN || (r.block ? tb : 5)) : (r.block ? (r.blockMin ?? 32) : 8)) - ld1 },   /* 12/05 F19 K748：行の blockMin でパソコンの塊の最少を変えられる（武田編 d14 の城兵） */
        enemyGroup, allyGroup, isTouch ? (r._chScale || 0.02) : 0.12, (isTouch ? (r._chMax || r.tN || (r.block ? tb : 9)) : (r.block ? (r.blockMax || 44) : 36)) - ld1, r.name, (isTouch && r.tLeaders) ? (r.block ? ((r.leaders || []).filter((n) => r.tLeaders.includes(n)).length ? r.leaders.filter((n) => r.tLeaders.includes(n)) : null) : r.tLeaders) : (r.leaders && r.leaders.length ? r.leaders : null));   // 11/22 08:20 同じ持ち主：塊（block）に分けた行は、その塊の将が tLeaders に入る時だけ立てる（四の列の松平康長の塊にも内藤忠興が立ち、同じ名の騎馬の将が二人いた）   // 11/22 K564 天王寺・岡山の持ち主：tLeaders＝携帯だけの名のある将（無い行は今まで通り）
      // 11/14 クラウドす（K127「振り返ると何も無い」）：表の keep の戦は、本人が先へ出ても frontFill の上限の刈り込みで後ろの備を消さない（u.keepReal）
      if (g && T.keep) for (const u of g.units || []) u.keepReal = true;
      // 11/14 クラウドわ（K287「岡山口の秀忠の札が出ない」）：段の途中で本物が作られる大将（onField・秀忠）は、まだいない間は塊の頭に名だけの代わりを立てる（討たれない）。本物が出たら段の側が代わりの名を外す
      if (g && r.standIn) for (const u of g.units || []) if (u.name === r.standIn) { u._standIn = true; u.invuln = true; }
      // 11/19 係（天王寺レベルの軍勢）：r.noEngage＝持ち場で待つだけの備（本能寺の通りの明智）。共通の engageNear が遠くの備の印（_far）を見て
      //   十八m 内の相手へ待ちを解かないよう印を外す（塀の内の織田へ寄せない。寄せは台本の波が出す）
      if (g && r.noEngage) g._far = false;
      if (g && hid) { g._fjR = r; g._fjHid = true; marchTo(rt, T, g, { x: r.x, z: r.z, facing: r.facing }, 3.6); }   // K470：画面の外から持ち場へ
      // K442（真田丸の目標の画）：r.stay＝戦の筋の全軍の寄せ（all_out）にも拾わせず、持ち場に立ち続ける備（堀の前の野を埋める寄せ手）
      if (g && r.stay) g.stay = true;
      if (g && r.histStay) { g.histStay = true; g.stayFirm = true; }   // 12/14 kaito：史実で留まった記録のある備（南宮山の押さえ・寝返る前の小早川など）だけが既定の前進から外れる（all_out.js）
      if (g && live >= 0) live += (!isTouch && g.units && g.units.length) || g.count || 0;   // 11/21 K564：パソコンは立てた本物の人数で数える（g.count は名目で、岩村は上限 750 のはずが 1320 立っていた）
      if (g && r._rootB) ROOT_STAT.rowsBoost++;
      if (g && ROOT1227 && !r._rootB) ROOT_STAT[rootW]++;   // 八回目：厚く立たなかった訳を立った行ごとに数える（数えるだけ）
      if (g) { const k = (g.units && g.units.length) || g._qN || g.count || 1; spent += k; if (live >= 0) live += k; }   // 11/27 クラウド17：立てた兵を上限の数え（live）に足す。一度の立て直しで数えを始めの数のまま使い、上限を越えて立てていた（三方ヶ原 パソコンで 538）
      if (g) { g._swapIn = K1295S ? drawnHere(rt, LL, midOf(g) || hid || r) : !!(litDirect || (LL && LL.visible !== false && LL._fjAt)); }   // K1295：本物の立つ所に絵が描かれていた時だけ「入れ替え」（?k1295s=1）   // 12/14：軽い描きと入れ替えて立った（急な湧きの数え front_audit から外す）
      if (g) { g._fujinRow = r.row; g._fjR = r; g._mvK = r._mvK0 ?? -1; list.push(g); if (r.block && !qOn) blockLook(rt, g, r); if (!isTouch) overheadPlate(rt, g, r); }
    } catch (e) { window.__fujinErr = String(e && e.stack || e).slice(0, 300); }
  }
}

// 11/19 係（kaito 11/19 戸次川「増えた兵は動かず何もしていない。川を渡っても元の場所にいて、ついて来なかった」・全戦に共通の根）：
//   表の備は realFromLight が stay・fixed・hold で立てるので、段が進んでも持ち場に立ったままだった。
//   ① 行の moves：[{ when: (rt) => 条件, x, z, facing, speed }]。満ちた一番後ろの行き先へ、隊列を保って歩いて移る（'move' を浅瀬の口ごとに繋ぐ）。
//      塊（blocks）は列の中の横のずれ（_off）を行き先の向きで保つ。
//   ② moves の無い味方の備は、本人が備の中心から 120m より離れたら、本人の 55m 後ろ（備のいた側）へついて来る（六秒ごとに見直す）。
//      表の stayPut（設楽原の柵の内・付城・囲みの陣）か行の stayPut・noEngage（持ち場で待つだけと決めた備）は動かさない。
//   ③ 表の cross（{ at: 川の z, mouth: 岸の口の z の幅, fords: [{ x, w }] }）があれば、川の向こうへ移る時は近い浅瀬の中を通る。
function moveAt(r, m) {
  const f = m.facing ?? r.facing ?? 0, off = r._off || 0;
  return { x: m.x + Math.cos(f) * off, z: m.z - Math.sin(f) * off, facing: f };
}
function movedRow(rt, r) {
  const mv = r.moves; if (!mv || !mv.length) return r;
  let k = -1; for (let i = mv.length - 1; i >= 0; i--) { let ok = false; try { ok = !!mv[i].when(rt, r); } catch (e) { ok = false; } if (ok) { k = i; break; } }
  if (k < 0) return r;
  const p = moveAt(r, mv[k]);
  return { ...r, x: p.x, z: p.z, facing: p.facing, _mvK0: k };
}
function fordPath(T, g, from, to) {
  const C = T.cross; if (!C || !C.fords || !C.fords.length) return [[to.x, to.z]];
  const a = C.at || 0, m = C.mouth || 28;
  if ((from.z - a) * (to.z - a) >= 0) return [[to.x, to.z]];
  let f = C.fords[0], best = 1e9;
  for (const q of C.fords) { const c = Math.abs(from.x - q.x) + Math.abs(to.x - q.x); if (c < best) { best = c; f = q; } }
  const half = Math.max(1, (f.w || 10) - 6), h = ((g.id ?? 0) * 7919 + (g.units?.length || 0) * 31) % 1000 / 1000;
  const lx = f.x + (h * 2 - 1) * half, s = from.z > a ? 1 : -1;
  return [[lx, a + s * m], [lx, a - s * m], [to.x, to.z]];
}
function marchTo(rt, T, g, p, speed) {
  const lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 16;
  let x = Math.max(-lim, Math.min(lim, p.x)), z = Math.max(-lim, Math.min(lim, p.z));
  // 11/28 K564 クラウド小牧（act bot 568秒：信雄の備 1・2 の侍が壁 z=120 の外 z=153〜160 へ歩かされ、壁へ三十m 飛んだ 18回）：戦の定義の置き場の枠（def.reserveBound）の内へ
  if (rt.def?.reserveBound) { const q = rt.def.reserveBound({ x, z }); if (q) { x = q.x; z = q.z; } }
  const from = g.anchor || g.center(), pts = fordPath(T, g, from, { x, z });
  g.speed = speed || 3.6; g.keepMoveOrder = true; g.focus = null; g.path = null; g._fjMoving = true;
  g._fjR = { ...g._fjR, x, z, facing: p.facing ?? g._fjR.facing };   // 片付け（releaseFar）と立て直しも新しい持ち場で
  // 'path' は列の後ろの遅れを待って先頭が止まり、浅瀬の中で二十秒余り足踏みした（描かずの数え）。一つずつの 'move' を繋ぐ（遅れた者は駆けて持ち場へ）
  let i = 0;
  const next = (q) => {
    if (i >= pts.length) { q.order = 'hold'; q.anchor = { x, z }; q.dest = null; if (p.facing != null) q.facing = p.facing; q.onArrive = null; q._fjMoving = false; return; }
    const w = pts[i++]; q.order = 'move'; q.dest = { x: w[0], z: w[1] }; q.onArrive = next;
  };
  next(g);
}
// 12/09 クラウドわ（t08 根白坂 act bot 313秒★★×8「自分のすぐそばの敵が6秒以上なにもしない」島津の寄せの後ろ 02・13［号令 move・行無］）：
//   表の moves で段ごとに歩く敵の備は、歩く間（keepMoveOrder・aggro 0）に本人が三m 内へ来ても斬り返さず素通りされていた。
//   歩く敵の備の兵の六m 内へ本人が来たら、その備は歩みを止めて本人と斬り合い、本人が二十m 離れて四秒たったら元の行き先へ歩き直す（?k835mv=0 で前）
const K835MV = () => !(typeof location !== 'undefined' && /[?&]k835mv=0\b/.test(location.search));
function mvDefend(rt, T, g, me, q, sp) {
  const mp = me.pos; let dmin = 1e9;
  for (const u of g.units) { if (!u.alive || u.gone || u.fleeing) continue; const d = Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z); if (d < dmin) dmin = d; }
  const D = g._mvDef;
  if (!D) {
    if (g.order !== 'move' || !g._fjMoving || dmin > 6 || !me.alive) return;
    g._mvDef = { far: rt.t, ag: g.aggro, sr: g.seekRange, st: g.stay };
    g._fjMoving = false; g.keepMoveOrder = false; g.stay = false; g.order = 'attack'; g.dest = null; g.path = null; g.onArrive = null;
    g.aggro = Math.max(g.aggro || 0, 12); g.seekRange = Math.max(g.seekRange || 0, 14);
    return;
  }
  if (g.order !== 'attack') { g._mvDef = null; return; }   // 筋書きが別の号令を出した
  if (me.alive && dmin < 20 || g.units.some((u) => u.alive && u.target && u.target.alive)) { D.far = rt.t; return; }
  if (rt.t - D.far < 4) return;
  g._mvDef = null; g.aggro = D.ag; g.seekRange = D.sr; g.stay = D.st;
  marchTo(rt, T, g, { x: q.x, z: q.z, facing: q.facing }, sp);
}
function fujinMoves(rt, T) {
  const F = rt.flags, list = F._fj; if (!list || !list.length) return;
  if ((F._fjMvT || 0) > rt.t) return; F._fjMvT = (rt.t || 0) + 0.5;
  const me = rt.player?.u; if (!me || rt.over) return;
  for (const g of list) {
    const r = g && g._fjR; if (!r || g.routed || !(g.count > 0) || g._fjGo) continue;   // K457：前へ出た備は持ち場へ戻さない
    if (r.moves && r.moves.length) {
      const q = movedRow(rt, r), k = q._mvK0 ?? -1;
      if (k > (g._mvK ?? -1)) { g._mvK = k; g._mvDef = null; marchTo(rt, T, g, { x: q.x, z: q.z, facing: q.facing }, r.moves[k].speed); }
      else if (k >= 0 && g.team !== me.team && K835MV()) mvDefend(rt, T, g, me, q, r.moves[k].speed);
      continue;
    }
    // 11/20 K456：武将に付けた塊は、武将が動けば同じ並び（前・周り・後ろ）のまま付いて行く（武将と別に立たない）。武将が討たれたら前のまま
    // 11/20 K466（kaito 三方ヶ原「内藤隊が行くなら隊の全部が内藤を守って一緒に行く。武将と数人だけ前に出て討たれる・後ろで突っ立つ塊を無くす」）：
    //   描かずの act bot で、勝頼の旗本6人が寄せて討たれる間、付けた塊32人は60m 後ろで持ち場に立ったままだった（八秒ごと・30m 離れた時だけ追い、斬り合いには入らない）。
    //   ① 一秒ごとに武将の今の所からの持ち場へ、離れていれば駆けて寄る（10m を超えたら・武将の歩みより速く）
    //   ② 武将の隊が「かかれ」・斬り合い・四十m 内に敵の時は、塊も持ち場を解いて武将の周りの敵へかかる（武将を守って一緒に戦う）
    //   ③ 塊が三十m より遅れている間は、斬り合っていない武将の隊の歩みを塊に合わせて抑える（武将だけが先へ出ない）
    if (r._gu && r._gu.alive && !r._gu.gone && typeof window !== 'undefined' && window.__k466off) {   // 前後の比べの動画だけ（直す前の動き）
      if (T.stayPut || g._fjMoving || (g._flT || 0) > rt.t || g.units.some((u) => u.alive && u.target && u.target.alive)) continue;
      const p = slotRow({ ...r, _off: r._off || 0 }), c = g.anchor || g.center();
      if (Math.hypot(p.x - c.x, p.z - c.z) < 30) continue;
      g._flT = rt.t + 8; marchTo(rt, T, g, { x: p.x, z: p.z, facing: r.facing }, 3.8); continue;
    }
    if (r._gu && r._gu.alive && !r._gu.gone) {
      if (rt.def?.fujinFollowHold?.(rt, g)) continue;   // 11/21 クラウド k06（K491 関ヶ原）：筋書きが「まだ開戦前」の間は、武将に付けた塊も持ち場で待つ（武将の寄せに付いて先に斬り合わない）
      if (r.stayPut) continue;   // 表の noEngage（持ち場で待つ備）でも、武将に付けた塊は武将と一緒に動く（三方ヶ原の武田の後備えは noEngage で、勝頼から百m 後ろに残った）
      const gu = r._gu, G = gu.group;
      // 11/20 K466 クラウド kaito2（設楽原 act bot：付いた兵が終始一割ほど・521秒 0/52、原昌胤・馬場信春・本多忠勝が単騎）：表の stayPut（柵の内で待つ戦）は
      //   武将に付けた塊まで丸ごと止めていた。武将が持ち場に居る間は今のまま待ち、武将が持ち場から三十m 動いたら（寄せ・追い討ち・退き）塊も一緒に動く
      if (T.stayPut) { if (!gu._k466H) gu._k466H = { x: gu.pos.x, z: gu.pos.z }; if (Math.hypot(gu.pos.x - gu._k466H.x, gu.pos.z - gu._k466H.z) < 30 && !g._k466Lv) continue; g._k466Lv = true; }
      const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing); if (!al.length) continue;
      let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
      const busy = al.some((u) => u.target && u.target.alive);
      const gFight = !!G && !G.routed && (G.order === 'attack' || G.order === 'assault' || G.units.some((u) => u.alive && (u.atk || u.target && u.target.alive)))
        && !!rt.army.nearestEnemy?.({ pos: gu.pos, team: gu.team }, 40, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.civ);
      const p = slotRow({ ...r, _off: r._off || 0 }), lag = Math.hypot(cx - gu.pos.x, cz - gu.pos.z);
      // 11/22 クラウド 高遠の持ち主（K582 携帯の act bot★★「兵が戦場の外に出た」36回・(189,-64)）：武将が端の近くに立つと、後ろ・脇の持ち場が
      //   戦場の端（moveLim）の外に出て、塊が端を越えて歩き、戦の端の戻しで十m 余り飛んでいた。持ち場は端の六歩内に収める
      // 11/28 クラウド 高遠の持ち主（携帯の act bot 251秒★★「大手の寄せ手の脇 北 一・二」が attack・行き先無で (172,-90) に重なる）：端の外の持ち場を端へ押すだけだと、
      //   同じ武将に付いた塊どうしが端の一つの線に潰れて重なった。端を越える向きの寄りは武将の内側へ折り返し、それでも外なら端へ収める
      { const LM = (rt.def?.moveLim || rt.world?.def?.moveLim || 176) - 6;
        if (Math.abs(p.x) > LM && Math.abs(2 * gu.pos.x - p.x) <= LM) p.x = 2 * gu.pos.x - p.x;
        if (Math.abs(p.z) > LM && Math.abs(2 * gu.pos.z - p.z) <= LM) p.z = 2 * gu.pos.z - p.z;
        if (Math.abs(p.x) > LM || Math.abs(p.z) > LM) { p.x = Math.max(-LM, Math.min(LM, p.x)); p.z = Math.max(-LM, Math.min(LM, p.z)); } }
      // 11/20 夜 K466（司令塔・cloud-22：筋書きの組の武将は5〜7人の旗本だけで寄せ、旗本が討たれると一人で立つ）：武将の組（筋書き）が八人を切れば、
      //   付けた塊から武将の近い順に兵を移して十二人まで満たす（筋書きの下知は武将の組に出るので、移った兵は武将と一緒に動く）。塊は四人以上残す
      // 12/06 クラウド（K113 野田・福島 act bot --mobile 396秒★★×4「織田信長の本陣 9人 hold・行き先1m で十六組重なる」）：camp() の大将の座（width 1 の本陣の組・campGuard）へ
      //   塊の兵を移すと、一人分の座に九人が詰まって陣幕の内で重なった。本陣の座と旗本（campGuard）へは移さない（?k113camp=0 で前）
      const k113 = !(typeof location !== 'undefined' && /[?&]k113camp=0\b/.test(location.search));
      if (G && !G.routed && !G._fjR && !G.isPlayerSquad && !G.honjin && !(k113 && G.campGuard) && !G.interiorHold && !gu.noRetinueFill && !busy && !(typeof window !== 'undefined' && window.__k466off)) {
        const gn = G.units.filter((o) => o.alive && !o.gone && !o.fleeing).length;
        if (gn < 8) {
          const give = al.filter((o) => !o.name && o.type !== 'busho' && !o.stdHeld && !o.mounted).sort((a, b) => Math.hypot(a.pos.x - gu.pos.x, a.pos.z - gu.pos.z) - Math.hypot(b.pos.x - gu.pos.x, b.pos.z - gu.pos.z)).slice(0, Math.max(0, Math.min(12 - gn, al.length - 4)));
          for (const v of give) {
            g.units = g.units.filter((o) => o !== v); v.group = G; G.units.push(v);
            const used = new Set(G.units.filter((o) => o !== v && o.alive && !o.gone).map((o) => o.slot)); let s2 = 0; while (used.has(s2)) s2++; v.slot = s2;
            v.target = null; v.atk = null; v.aiT = 0; v.moveTo = null;
          }
          if (give.length) { G.initial = Math.max(G.initial || 0, G.units.filter((o) => o.alive).length); G._slotChkAt = 0; G._fitAt = 0; }
        }
      }
      if (G && !G.routed) {
        // 11/21 k365-cloud-42：退きの下知（retreat）も塊に合わせて歩みを抑える（上田の⑥⑦ 神川へ退く間に付いた兵 24/125 に崩れた）
        if (lag > 30 && !gFight && (G.order === 'move' || G.order === 'path' || G.order === 'attack' || G.order === 'retreat')) { if (G._k466Sp == null) G._k466Sp = G.speed; G.speed = Math.min(G.speed || 3.6, 2.6); G._k466Who = g; }
        else if (G._k466Sp != null && G._k466Who === g && lag < 18) { G.speed = G._k466Sp; G._k466Sp = null; G._k466Who = null; }
      }
      if (gFight) {
        // 武将の二十m 内（持ち場の向き）を寄る所にし、四十m 内の敵へかかる
        const k = Math.min(1, 20 / Math.max(1, Math.hypot(p.x - gu.pos.x, p.z - gu.pos.z)));
        g._fjFord = 0;
        if (g.order !== 'attack' || !g._k466A) { g._k466A = true; g.stay = false; g.order = 'attack'; g.retreatOnly = false; g.dest = null; g.path = null; g.onArrive = null; g._fjMoving = false; }
        g.aggro = Math.max(g.aggro || 0, 18); g.seekRange = Math.max(g.seekRange || 0, 40);
        if (!busy) g.anchor = { x: gu.pos.x + (p.x - gu.pos.x) * k, z: gu.pos.z + (p.z - gu.pos.z) * k };
        // 11/22 05:45 クラウド 岐阜城の持ち主（K582 携帯の act bot 3本中1本・316秒★★「浅野の二の備 二 6人 (-188,22) 号令 attack・一点に重なって止まる」）：
        //   「かかれ」の枝は下の止まりの見張りより前で continue していた。斬り合わずに十二秒で二m 進まず、本人から八十m より遠い時は、寄る所の周りへ渦に並べ直す
        if (!busy) {
          const PA = g._k466Pa;
          if (!PA || Math.hypot(cx - PA.x, cz - PA.z) > 2) g._k466Pa = { x: cx, z: cz, t: rt.t };
          else if (rt.t - PA.t > 12) {
            g._k466Pa = null;
            const mp = me.pos, LM = (rt.def?.moveLim || rt.world?.def?.moveLim || 0) - 3, cl = (v) => (LM > 0 ? Math.max(-LM, Math.min(LM, v)) : v);
            const ax = cl(g.anchor.x), az = cl(g.anchor.z), ah = rt.world.heightAt?.(ax, az) ?? 0;
            if (al.every((u) => Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) > 80) && Math.hypot(ax - mp.x, az - mp.z) > 80 && rt.world.walkable?.(ax, az) !== false) {
              let kk = 0;
              for (const u of al) for (; kk < al.length * 4; kk++) {
                const rr = 1.3 * Math.sqrt(kk + 0.5), a = kk * 2.4, x = cl(ax + Math.cos(a) * rr), z = cl(az + Math.sin(a) * rr);
                if (rt.world.walkable?.(x, z) === false || Math.abs((rt.world.heightAt?.(x, z) ?? ah) - ah) > 2) continue;
                if (u.climb) break;   /* 11/28 越前の持ち主：塀をよじ登る途中の者は移さない（siege_ladder の登りの続きが塀へ戻し一息で飛ぶ） */ u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt?.(x, z) ?? u.pos.y; u.moveTo = null; u._farWant = null; u.warpedOnce = true; kk++;
                break;
              }
            }
          }
        }
        continue;
      }
      if (busy) continue;   // 斬り合いの最中は離さない
      // 11/30 kaito2 毎時（K457 の残り：根白坂の羽柴の後詰3つ132人・一宮城の藤堂の備が、起こされても武将に付けた持ち場（hold・stay）へ毎回戻され、
      //   八十m 先の斬り合いへ一度も出なかった）：起こした塊（_fjWoke）は、武将が斬り合っていなくても、百m 内に敵の兵がいれば武将から離して「かかれ」で前へ出す（_fjGo＝以後持ち場へ戻さない）
      if (g._fjWoke && !wakeHold(rt, g)) {
        let near = false;
        for (const o of rt.army.units) { if (o.team === g.team || o.team > 1 || !o.alive || o.gone || o.fleeing || o.isStruct || o.civ || o.noTarget) continue; if ((o.pos.x - cx) ** 2 + (o.pos.z - cz) ** 2 < 10000) { near = true; break; } }
        // 12/02 kaito2 毎時（K495：三方ヶ原の act bot で起こした『武田の後備え 8』132人が、信玄の持ち場（z −236・本人から二百m 後ろ）へ毎回戻され、
        //   百二十秒から六百秒まで敵の三割〜五割が前線から百五十m 後ろで一度も斬り合わなかった）：起こして二十秒たった塊は、百m 内に敵がいなくても武将から離して前へ出す（投入したら前線で戦う）
        if (!near && g._fwAt != null && rt.t - g._fwAt > 20 && !(typeof location !== 'undefined' && /[?&]k495=0\b/.test(location.search))) near = true;
        if (near) { g._fjGo = true; g._k466A = false; g.stay = false; g.fixed = false; g.order = 'attack'; g.dest = null; g.path = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; g.aggro = Math.max(g.aggro || 0, 22); g.seekRange = Math.max(g.seekRange || 0, 40); continue; }
      }
      if (g._k466A) { g._k466A = false; g.order = 'hold'; g.stay = true; }
      const off = Math.hypot(p.x - cx, p.z - cz);
      if (off < 10) { g._k466Pg = null; if (g._fjMoving && g.order === 'move') { g.order = 'hold'; g.anchor = { x: p.x, z: p.z }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.facing = r.facing ?? g.facing; } continue; }
      // 11/22 クラウド 岐阜城の持ち主（K582 携帯の act bot 3本中2本・296秒★★「浅野の二の備 二 6人 (-189,23) 号令 move・一点に重なって止まる」）：
      //   武将に付けた塊は 0.5秒ごとに武将の動く持ち場へ行き先を替えるので、下の「歩けのまま二十秒進まない」見張り（_fjMvChk）が毎回やり直しになり、
      //   町家に阻まれた遠く描きの兵が重なったまま歩けを出され続けた。塊の真ん中が十二秒で二m も進まない時は、
      //   本人から八十m より遠い（見えない）なら持ち場の周りの歩ける所へ渦に並べ直し、近いならその場で十秒構えさせて重なりの散らしに任せる
      if ((g._k466Wt || 0) > rt.t) continue;
      const PK = g._k466Pg;
      if (!PK || Math.hypot(cx - PK.x, cz - PK.z) > 2) g._k466Pg = { x: cx, z: cz, t: rt.t };
      else if (rt.t - PK.t > 12) {
        g._k466Pg = null;
        const mp = me.pos, LM = (rt.def?.moveLim || rt.world?.def?.moveLim || 0) - 3, cl = (v) => (LM > 0 ? Math.max(-LM, Math.min(LM, v)) : v);
        const px = cl(p.x), pz = cl(p.z), ph = rt.world.heightAt?.(px, pz) ?? 0;
        if (al.every((u) => Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) > 80) && Math.hypot(px - mp.x, pz - mp.z) > 80 && rt.world.walkable?.(px, pz) !== false) {
          let k = 0;
          for (const u of al) for (; k < al.length * 4; k++) {
            const rr = 1.3 * Math.sqrt(k + 0.5), a = k * 2.4, x = cl(px + Math.cos(a) * rr), z = cl(pz + Math.sin(a) * rr);
            if (rt.world.walkable?.(x, z) === false || Math.abs((rt.world.heightAt?.(x, z) ?? ph) - ph) > 2) continue;
            if (u.climb) break;   /* 11/28 越前の持ち主：塀をよじ登る途中の者は移さない（siege_ladder の登りの続きが塀へ戻し一息で飛ぶ） */ u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt?.(x, z) ?? u.pos.y; u.moveTo = null; u._farWant = null; u.warpedOnce = true; k++;
            break;
          }
          g.order = 'hold'; g.anchor = { x: px, z: pz }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; if (r.facing != null) g.facing = r.facing;
        } else { g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; g._k466Wt = rt.t + 10; }
        continue;
      }
      const gs = (G && G.anchorSpeed) || 0;
      // 川を渡る時だけ浅瀬を通す（渡らない移りまで浅瀬の道を待つと、戸次川で元親の塊24人が武将の25m 内へ一度も来なかった）。浅瀬の道は四十五秒で見切る
      if (g._fjFord && g._fjMoving && rt.t - g._fjFord < 45) continue;
      g._fjFord = 0;
      if (T.cross && fordPath(T, g, { x: cx, z: cz }, p).length > 1) { g._fjFord = rt.t; marchTo(rt, T, g, { x: p.x, z: p.z, facing: r.facing }, Math.max(3.8, gs + 1.4)); continue; }
      g.speed = off > 30 ? Math.max(4.6, gs + 1.6) : Math.max(3.8, gs + 1); g.keepMoveOrder = true; g.focus = null; g.path = null; g._fjMoving = true;
      g.order = 'move'; g.dest = { x: p.x, z: p.z }; g._fjR = { ...g._fjR, x: p.x, z: p.z };
      g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: p.x, z: p.z }; q.dest = null; q.onArrive = null; q._fjMoving = false; if (r.facing != null) q.facing = r.facing; };
      continue;
    }
    const fs = rt.def.fujinFollowSide;   // K661：側を入れ替えた写し（i10 桶狭間）は、元の本人の側の行（team＝fs）が元の本人の代わり（lazyFrom）について来る（元の戦と同じ）。無い戦は前のまま
    // 12/17 kaito（山崎の地図 center_crowd_1216_191「中央の密集」）：表に leashAll を書いた戦は、遠い味方の備を本人の後ろへ付いて来させない（布陣図の持ち場で戦う）。?leashall=0 で前
    if (T.leashAll && !/[?&]leashall=0(&|$)/.test(globalThis.location?.search || '')) continue;
    if (r.side !== (fs ?? 0) || T.stayPut || r.stayPut || r.noEngage || g._fjMoving || (g._flT || 0) > rt.t) continue;
    const mp0 = (fs != null && rt.def.lazyFrom?.(rt)) || me.pos;
    const c = g.anchor || g.center(), dx = c.x - mp0.x, dz = c.z - mp0.z, d = Math.hypot(dx, dz);
    // 12/12 クラウド一宮の持ち主：表の followR＝ついて来はじめる遠さ（既定百二十m）。一宮は河原の備が百二十m 離れる前に K801 の片付け（六十m 先・画面の外の待つ備）で外され、
    //   砦の段の六十秒から本人の百m 内の味方が 307→138 人に減った（関所の濃さ 69→18）。縮めた表は早く『動く備』になり、片付けは九十m 先まで待つ
    if (d <= (T.followR || 120)) continue;
    if (g.units.some((u) => u.alive && u.target && u.target.alive)) continue;   // 斬り合いの最中は離さない
    g._flT = rt.t + 6;
    // 11/20 クラウドせ（稲葉山 401秒：丹羽の後ろの備が本人を追って鹿垣の口を抜け、山裾の切岸 (3,35) に突き当たって重なり止まる）：
    //   表の followMinZ＝ついて来る行き先の北の限り（山や切岸の手前）。元から北にいた備は元の z まで
    if (g._fjZ0 == null) g._fjZ0 = r.z;
    let fz = mp0.z + dz / d * 55;
    let fx = mp0.x + dx / d * 55;
    if (T.followMinZ != null) {
      fz = Math.max(fz, Math.min(T.followMinZ, g._fjZ0));
      // 11/20 稲葉山（371・481秒：池田恒興の東の備が本人を追って (−7,42) の切岸の根へ寄り重なる。左右45mに絞ると今度は隣の備の持ち場 (100,85) へ重なった）：
      //   元から followMinZ より北の持ち場の備は、本人を追わず持ち場で待つ（持ち場どおりに並ぶ）
      if (g._fjZ0 < T.followMinZ) { g._flT = rt.t + 6; continue; }
    }
    // 11/20 稲葉山（341秒：織田の後詰 南の7人が (1,65) の同じ口へ、ほかの備と同じ行き先で重なる）：ついて来る行き先を備ごとに横と奥へずらす（備の間は 18m 以上）
    const hi = ((list.indexOf(g) * 7 + 3) % 9);
    fx += (hi % 3 - 1) * 20; fz += (Math.floor(hi / 3) - 1) * 14 + 14;
    marchTo(rt, T, g, { x: fx, z: fz }, 3.8);
  }
}

// 11/20 K470（kaito「旗だけ立つ所を無くす」・K391 の続き）：表の備の幟は立てた所に置いたままで、備が動くと（ついて来る・武将に付く・前へ出る）
//   元の所に旗だけが残った（orphan_flags は三十 m 内に誰か一人いれば出したまま）。半秒ごとに、備の生きた兵の真ん中から立てた時の並び（横・後ろ）で付いて行かせ、
//   兵が減れば本数も減らす（兵二人に一本まで・前の列から残す）。備が討たれ尽くす・崩れる・片付けられたら幟も下ろす。depth_real の備（r.dr）は depth_real.js が動かす
//   11/20 続き：depth_real の備（r.dr）も、攻めに出る・崩れると幟が元の所に残った（パソコン 200秒で兵のいない幟 99/931）→ blockLook の幟を持つ全部の組で。battle.js が毎コマ呼ぶ
export function blockFlagsTick(rt) {
  const F = rt.flags; if (!F || !rt.army || (typeof window !== 'undefined' && (window.__k470off || /[?&]k470off=1\b/.test(location.search)))) return;   // __k470off：前後の比べだけ
  if ((F._fjFlT || 0) > rt.t) return; F._fjFlT = (rt.t || 0) + 0.5;
  const P = rt.player?.u?.pos;
  const G = F._nbG; if (!G || !G.size) return;
  // 7m の升に生きた兵を入れておき、幟ごとに周り九升だけを見る（毎回全員を見ない）
  const cell = new Map(), key = (i, j) => i * 100003 + j;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) { const k = key(Math.floor(u.pos.x / 7), Math.floor(u.pos.z / 7)); const a = cell.get(k); if (a) a.push(u); else cell.set(k, [u]); }
  const nearMan = (x, z) => { const i0 = Math.floor(x / 7), j0 = Math.floor(z / 7); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const a = cell.get(key(i, j)); if (a) for (const u of a) if (Math.abs(u.pos.x - x) < 7 && Math.abs(u.pos.z - z) < 7) return true; } return false; };
  for (const g of G) {
    const N = g && g._nobs; if (!N || !N.length || g._nbFace == null) { G.delete(g); continue; }
    // 12/01 K564（実機 clear32 の山崎 1055秒の落ち）：討たれ尽くした・遠景へ戻した備の幟は隠すだけで場に残り、描かずの山崎で
    //   隠れた幟が 155秒 54本→504秒 582本と増え続けていた（備の数 46→104）。生きた兵が一人も残らない備の幟は場から下ろして手放す
    //   （同じ備は二度起きない＝r._nob で立て直さない。逃げている兵がいる間は今まで通り隠すだけ）
    { let live = false; const us = g.units || []; for (let i = 0; i < us.length; i++) if (us[i].alive && !us[i].gone) { live = true; break; }
      if (!live && g._nb0 && !(g.pendingSpawn > 0)) { for (const nb of N) { nb.visible = false; nb.parent?.remove(nb); } g._nobs = null; G.delete(g); continue; } }
    const r = g._fjR || { facing: g._nbFace };
    let n = 0, cx = 0, cz = 0;
    if (!g.routed) for (const u of g.units || []) if (u.alive && !u.gone && !u.fleeing) { n++; cx += u.pos.x; cz += u.pos.z; }
    // 立てた時の兵の数に対する残りの割合で減らす（始めは全部・兵が半分なら幟も半分。天王寺の幟の林を始めから間引かない）。少なくとも兵二人に一本
    if (g._nb0 == null && n) g._nb0 = n;
    const keepN = Math.min(N.length, Math.max(Math.ceil(n / 2), Math.round(N.length * n / Math.max(1, g._nb0 || n))));
    if (n) { cx /= n; cz /= n; }
    const f = g._nbFace ?? r.facing ?? 0, fx = Math.sin(f), fz = Math.cos(f), lx = Math.cos(f), lz = -Math.sin(f);   // 表の向き（斬り合いで向きが揺れても旗の並びは揺らさない）
    for (let i = 0; i < N.length; i++) {
      const nb = N[i], o = nb.userData.fjOff;
      let v = i < keepN;
      if (v && o) {
        const x = cx + lx * o.side - fx * o.dep, z = cz + lz * o.side - fz * o.dep;
        if (Math.abs(x - nb.position.x) > 0.6 || Math.abs(z - nb.position.z) > 0.6) {
          nb.position.x = x; nb.position.z = z; nb.position.y = rt.world.heightAt(x, z); nb.rotation.y = f + Math.PI + Math.sin(i * 1.9) * 0.4;
          nb.userData.foot = { x, z }; nb.updateMatrixWorld?.(true);
        }
        if (P && Math.hypot(x - P.x, z - P.z) < 9) v = false;   // 本人の間近の布は画面いっぱいの板になる（depth_real と同じ）
        // 斬り合いで備の兵が散ると、真ん中が誰もいない所になる：その幟の 7m 内に生きた兵がいなければ下ろす（備の兵でなくても、味方・敵の誰かが横にいれば旗だけには見えない）
        if (v && !nearMan(x, z)) v = false;
      }
      if (nb.visible !== v) { nb.visible = v; nb.userData.orphanHid = false; }
    }
  }
}

// 11/20 K457（kaito「大軍は戦いに来る：後ろで待つだけの塊を無くす。段に合わせて前へ出て斬り合う」・全戦・docs/kaito_army_merge_1120.md）：
//   表の備は realFromLight が stay・hold で立て、共通の engageNear は十八 m 内に敵が来た時しか解かず、後ろの塊は戦の終わりまで立ったままだった。
//   三秒ごとに今の斬り合いの所（本物どうしが四 m 内で打ち合う所）を拾い、その 90m 内（広げた戦は reachK 倍）で待つ表の備を、近い順に三秒に二つまで
//   （波で）斬り合いの所の手前へ歩かせ、着いたら攻めに替える。段が進んで斬り合いの所が動けば、そこの近くの備が次の波になる。
//   表の stayPut（柵の内・付城・出丸）・noAttach の側（縄張りに沿う城方）・行の stayPut・noEngage（本能寺の通りの明智）は今のまま待つ
function fujinAdvance(rt, T) {
  const F = rt.flags, list = F._fj; if (!list || !list.length) return;
  if ((F._fjAdvT || 0) > rt.t) return; F._fjAdvT = (rt.t || 0) + 3;
  if (rt.over || !rt.player?.u) return;
  // 11/30 クラウド kaito2 毎時二（K493・K582：関ヶ原 k06 の act bot 885秒★★「宇喜多の旗本の後備え 6人 号令 move・行き先無で一点に重なる」を k06 だけで直していた）：
  //   行き先も道も無い歩けは、どの表の塊でも歩きも構えもしない。寄せ（下）を止めている戦（stayPut・noAdvance）でも、その場の構えに戻す。前へ出した塊（_fjGo）は下で攻めに替える
  for (const g of list) if (g && !g._fjGo && g.order === 'move' && !g.dest && !g.path && g.count > 0 && !g.routed) {
    const c = g.center?.(); g.order = 'hold'; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; if (!g._fjHid && c) g.anchor = { x: c.x, z: c.z };
  }
  if (T.stayPut || T.noAdvance || (typeof window !== "undefined" && window.__k457off)) return;   // __k457off：前後の比べの写真だけ
  // 前へ出した備・画面の外から歩かせた備で、歩けの号令のまま行き先が消えた物（ほかの見直しが dest を外した）は、その場で攻めに替える（関ヶ原 116秒：宇喜多の二の備が行き先無しの move で一点に重なり止まった）
  // 11/21 クラウド（雑賀の持ち主・K582 携帯の act bot 296秒★★「土橋の後備え 南 二 6人一点に重なる・号令 move・行き先無」）：前へ出していない表の塊も、
  //   ほかの見直しが dest だけを外すと歩けのまま一点に寄った。前へ出していない塊は今いる所で構えに戻す（_fjR のある塊だけ・行き先のある歩けは触らない）
  // 11/29 クラウド手取川の持ち主（K582 act bot 手取川 二度：殿の段 275・295秒「安藤・金森の備 一」の二人が (55,-71) で号令 move・隊速0・行き先 (-3,-36) のまま二十秒止まる★★）：
  //   斬り合いの手前へ歩かせた備（下の _fjGo）が四十秒たっても着かない（離れた兵が揃わず groupArrived が立たない）時は、その場で攻めに替える
  for (const g of list) if (g && g._fjGo && g.order === 'move' && g.dest && g.onArrive && g._fjGoT != null && (rt.t || 0) - g._fjGoT > 40 && g.count > 0 && !g.routed && !g._fjMoving) {
    const f = g.onArrive; g.onArrive = null; g._fjGoT = null; f(g);
  }
  // 11/29 02:40 クラウド手取川の持ち主（K582 act bot 0229 250秒★★ 同じ「安藤・金森の備 一」が (33,-38) で move・隊速0 のまま二十秒＝上の四十秒より先に bot の二十秒が立つ）：
  //   斬り合いへ歩かせた備の真ん中が十二秒で二 m も進まない時は、四十秒を待たずその場で攻めに替える
  for (const g of list) {
    if (!g || !g._fjGo || g.order !== 'move' || !g.onArrive || g._fjGoT == null || g.routed || !(g.count > 0) || g._fjMoving) { if (g) g._fjGoChk = null; continue; }
    const c = g.center?.(); if (!c) continue;
    const K = g._fjGoChk;
    if (!K || Math.hypot(c.x - K.x, c.z - K.z) > 2) { g._fjGoChk = { x: c.x, z: c.z, t: rt.t || 0 }; continue; }
    if ((rt.t || 0) - K.t < 12) continue;
    g._fjGoChk = null; const f = g.onArrive; g.onArrive = null; g._fjGoT = null; f(g);
  }
  for (const g of list) if (g && g._fjGo && g.order === 'move' && !g.dest && !g.path && g.count > 0 && !g.routed) {
    g.order = 'attack'; g.aggro = 18; g.seekRange = 30; g.onArrive = null; g.keepMoveOrder = false;
  }
  // 11/21 cloud-05（司令塔・山崎 act bot 3回中2〜3回：画面の外から歩かせた明智の備 15・18（_fjHid）が行き先 (64,-60) の手前 (117,-73) で歩けない所に阻まれ、
  //   move のまま八十秒以上進めず一点に重なった）：歩かせている表の備が二十秒で二m も進めない時は、
  //   本人から八十m より遠い（見えない）なら兵を行き先へ並びのまま移し（warpedOnce）、近いならその場（今の真ん中）で構えにする
  for (const g of list) {
    if (!g || g.order !== 'move' || !g.dest || !g._fjMoving || g.routed || !(g.count > 0)) { if (g) g._fjMvChk = null; continue; }
    const c = g.center?.(); if (!c) continue;
    const K = g._fjMvChk;
    if (!K || Math.hypot(K.dx - g.dest.x, K.dz - g.dest.z) > 1) { g._fjMvChk = { x: c.x, z: c.z, t: rt.t, dx: g.dest.x, dz: g.dest.z }; continue; }
    if (Math.hypot(c.x - K.x, c.z - K.z) > 2) { K.x = c.x; K.z = c.z; K.t = rt.t; continue; }
    if (rt.t - K.t < 20) continue;
    const me = rt.player.u.pos, al = g.units.filter((u) => u.alive && !u.gone);
    const D = g.dest, fin = g.onArrive;
    if (al.every((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 80) && Math.hypot(D.x - me.x, D.z - me.z) > 80 && rt.world.walkable?.(D.x, D.z) !== false) {
      // 11/22 クラウド（河田の持ち主・K582）：行き先が端の近くだと、並びのまま移した兵が端（moveLim）の外へ出て、端の戻しで一息に十歩飛んだ（河田 (-92,-259)）→ 端の三歩内へ留める
      const LM = (rt.def?.moveLim || rt.world?.def?.moveLim || 0) - 3, cl = (v) => (LM > 0 ? Math.max(-LM, Math.min(LM, v)) : v);
      // 11/22 クラウド 山崎の持ち主（K582 act bot 647秒★★「明智の備 10 二 5人が一点に重なる・攻め・行き先無」(114,-59)）：並びの先が淀川の岸で歩けない兵を皆行き先の一点へ置いて重なった→行き先の周りに〇・九m 刻みの渦で散らして置く
      let wi = 0; for (const u of al) { const x = cl(D.x + (u.pos.x - c.x)), z = cl(D.z + (u.pos.z - c.z)); if (rt.world.walkable?.(x, z) === false) { const a = wi * 2.4, r = 0.9 * Math.sqrt(++wi), sx = cl(D.x + Math.sin(a) * r), sz = cl(D.z + Math.cos(a) * r); if (rt.world.walkable?.(sx, sz) === false) { u.pos.x = D.x; u.pos.z = D.z; } else { u.pos.x = sx; u.pos.z = sz; } } else { u.pos.x = x; u.pos.z = z; } u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.warpedOnce = true; u.moveTo = null; if (u._farWant) { u._farWant.x = u.pos.x; u._farWant.z = u.pos.z; } u._farPin = null; }
      if (fin) { g.onArrive = null; fin(g); } else { g.order = 'hold'; g.anchor = { x: D.x, z: D.z }; g.dest = null; g._fjMoving = false; }
    } else { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; }
    g._fjMvChk = null;
  }
  const pts = [];
  for (const u of rt.army.units) {
    const o = u.target;
    if (!o || !o.alive || o.gone || !u.alive || u.gone || u.team === o.team || u.civ || o.civ || u.isStruct || o.isStruct || u.fleeing) continue;
    if (Math.abs(u.pos.x - o.pos.x) > 4 || Math.abs(u.pos.z - o.pos.z) > 4) continue;
    if (pts.some((p) => Math.abs(p.x - u.pos.x) < 12 && Math.abs(p.z - u.pos.z) < 12)) continue;
    pts.push({ x: u.pos.x, z: u.pos.z }); if (pts.length >= 24) break;
  }
  if (!pts.length) return;
  const R = 90 * (T.reachK || 1), cand = [];
  for (const g of list) {
    const r = g && g._fjR;
    if (!r || g._fjGo || g.routed || !(g.count > 0) || !g.stay || g.order !== 'hold' || g._fjMoving || r.stayPut || r.noEngage || (T.noAttach && T.noAttach.includes(r.side) && !(T.advSides && T.advSides.includes(r.side)))) continue;   // 11/21 紀州の持ち主：表の advSides＝付け直さない側でも斬り合いへは前へ出す（千石堀の羽柴）
    if (wakeHold(rt, g)) continue;   // 11/20 cloud-41（戸次川の主）：筋書きが「まだ伏せて待つ」塊は寄せない（fujin_wake.js と同じ口）
    const c = g.center(); if (!c) continue;
    let best = null, bd = R;
    // 12/12 クラウド 佐和山の持ち主（act bot 76〜95秒★「小早川の備 南の野 二」が侍屋敷の土塁の内の斬り合いの八 m 手前 (123,29)＝塀の外へ寄せられ、間に塀のまま二十秒止まる）：
    //   表の advNoWall の戦は、備の真ん中から塀・土塁を挟む斬り合いへは寄せない（無い戦は前のまま・?k1212aw=0 で前）
    const nw = T.advNoWall && AW_ON;
    for (const p of pts) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d >= bd) continue; if (nw) { let w = false; try { w = !!rt.army.wallBetween(c, -1, p); } catch (e) { w = true; } if (w) continue; } bd = d; best = p; }
    if (best) cand.push([bd, g, best, c]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [d, g, p, c] of cand.slice(0, 2)) {
    g._fjGo = true; g._fjGoT = rt.t || 0; g.stay = false; g.fixed = false; g._far = false; g.keepMoveOrder = true; g.focus = null; g.path = null;
    const go = (q) => { q.order = 'attack'; q.aggro = 18; q.seekRange = 30; q.dest = null; q.onArrive = null; q.keepMoveOrder = false; };
    if (d < 14) { go(g); continue; }
    const k = (d - 8) / d;   // 斬り合いの所の八 m 手前（味方の背に重ならず、前の列から当たる）
    g.speed = Math.max(g.speed || 0, 3.8); g.order = 'move'; g.dest = { x: c.x + (p.x - c.x) * k, z: c.z + (p.z - c.z) * k }; g.onArrive = go;
  }
}

// 11/20 K456（kaito 三方ヶ原「新しい大軍と昔の布陣がくっついている」・全戦・docs/kaito_army_merge_1120.md）：
//   表の塊（blk）は武将と別の所に立ち、名のある武将の周りと前は昔の名残の少しの兵だけ、後ろに兵だけの大きな塊がいた。
//   戦の始めに、表の行ごとにその家の名のある武将（同じ側の busho。名の頭二字か旗が合う者、無ければ一番近い同じ側の武将）を決め、
//   行の中心をその武将の備の外側（前→左→右→後ろ→斜め→二重目）に、表の向き（布陣図の向き）で並べ直す。武将の備（昔の名残）とは重ねない。
//   表の stayPut（柵の内・付城）は前へ出さない（周りと後ろだけ）。同じ側の武将が 160m 内に一人もいない行は前のまま。r.fixedPos の行は動かさない。
const fam = (r, u) => { const t = (r.name || '') + '|' + (r.row || ''), nm = u.name; if (t.includes(nm) || (nm.length >= 3 && t.includes(nm.slice(0, 2)))) return 1; const fl = u.look && u.look.flag; return fl && r.flag && fl === r.flag ? 1 : 0; };   // 行と武将が同じ家か（名・名の頭二字・旗）
const AW_ON = !(typeof location !== 'undefined' && /[?&]k1212aw=0\b/.test(location.search));
const AS_ON = !(typeof location !== 'undefined' && /[?&]k1212as=0\b/.test(location.search));
const SLOTS = [[1, 0], [0, -1], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, -1], [-1, 1], [2, 0], [0, -2], [0, 2], [-2, 0], [2, -1], [2, 1], [-2, -1], [-2, 1], [1, -2], [1, 2], [-1, -2], [-1, 2]];
function attachRows(rt, T, rows) {
  if (typeof window !== 'undefined' && window.__k456off) return rows;   // 前後の比べの写真だけ（道具が前の並びを撮る印）
  const gens = [], seen = new Set();
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.type !== 'busho' || !u.name || u._fjLeader || u._standIn || seen.has(u.name)) continue;
    // 12/12 クラウド 小牧の持ち主：戦の def.fujinAttachSkip(u) が真の将には付けない（城の内に座る大将の『前・横』が塀の内になる戦。無い戦は前のまま・?k1212as=0 で前）
    if (AS_ON && rt.def?.fujinAttachSkip?.(u)) continue;
    seen.add(u.name); gens.push(u);
  }
  if (!gens.length) return rows;
  // 塊を一人に寄せず同じ側の武将に散らす（近さ＋既に付いた行の数×70m。三方ヶ原で信玄と勝頼だけに付き、先鋒の小山田の前が空いた）
  const per = new Map(), out = [];
  for (const r of rows) {
    if (r.fixedPos || !r.blocks || (!r.leadAttach && r.blocks.some((b) => b.lead)) || (r.leaders && r.leaders.length)) { out.push(r); continue; }
    // 11/20 クラウドせ（稲葉山：山の東西の斜面・尾根に道から離して置いた斎藤の塊九つ 315人が、160m 内の斎藤龍興（山頂）の横へ全部寄せられ、西の斜面が空き本丸の崖の上で重なり止まった）：
    //   表の noAttach に挙げた側（城方など、縄張りに沿って置いた側）は付け直さず表の持ち場のまま
    if (T.noAttach && T.noAttach.includes(r.side)) { out.push(r); continue; }   // 将の名を持つ行は自分が備（天王寺の表）
    let best = null, bd = 1e9;
    for (const u of gens) {
      if (u.team !== r.side || Math.hypot(u.pos.x - r.x, u.pos.z - r.z) > 160 * (T.reachK || 1)) continue;
      if (T.attachFam && !fam(r, u) && !/[?&]attachfam=0/.test(globalThis.location?.search || '')) continue;   // 12/07 表の attachFam：同じ家（名・旗が合う）の武将にだけ付ける（関ヶ原で本多・黒田・細川の塊が井伊・福島に付いて本人の前へ寄り集まった）   // K458：広げた戦は同じ倍率で   // 遠い武将（天王寺の本願寺の侍大将は 1100m 先）には付けない（塊が戦場の外へ飛び、立たずに兵が減った）
      const d = Math.hypot(u.pos.x - r.x, u.pos.z - r.z) + 70 * ((per.get(u) || { k: 0 }).k) - 90 * fam(r, u);   // 同じ家を先に（名・旗が合えば 90m 近い扱い）
      if (d < bd) { best = u; bd = d; }
    }
    if (!best) { out.push(r); continue; }
    out.push(slotTo(T, r, best, per));
  }
  rt.flags._fjPer = per;   // 後から立った武将への付け直し（lateAttach）も同じ並びの数で続ける
  return out;
}
// 行 r を武将 best の備の外側の次の持ち場（前→左→右→後ろ→…）へ置いた行を返す（per：武将ごとに付けた数と備の広がり）
function slotTo(T, r, best, per) {
  const f = r.facing || 0, fx = Math.sin(f), fz = Math.cos(f), lx = Math.cos(f), lz = -Math.sin(f);
  // 武将の備（昔の名残）の広がりを表の向きで測る（重ねないため。35m で頭打ち）
  let e = per.get(best);
  if (!e) {
    let f0 = -6, f1 = 6, l0 = -6, l1 = 6; const g0 = best.group;
    for (const v of (g0 && g0.units) || []) { if (!v.alive || v.gone) continue; const dx = v.pos.x - best.pos.x, dz = v.pos.z - best.pos.z, a = dx * fx + dz * fz, b = dx * lx + dz * lz; if (Math.abs(a) > 35 || Math.abs(b) > 35) continue; f0 = Math.min(f0, a); f1 = Math.max(f1, a); l0 = Math.min(l0, b); l1 = Math.max(l1, b); }
    e = { k: 0, f0, f1, l0, l1 }; per.set(best, e);
  }
  let sl;
  // 12/11 クラウド jolly：表の noFront＝付け直しで武将の『前』（敵の郭の内）へは置かない（stayPut と同じ並べ方。起こし方は変えない・箕作）
  do { sl = SLOTS[e.k % SLOTS.length]; e.k++; } while ((T.stayPut || T.noFront) && sl[0] > 0 && e.k < SLOTS.length * 2);
  const ring = e.k > SLOTS.length ? 1 : 0, W = Math.max(26, r.w || 39) + 6, D = 20;
  const sf = sl[0] > 0 ? e.f1 + 12 + (sl[0] - 1 + ring) * D : sl[0] < 0 ? e.f0 - 12 + (sl[0] + 1 - ring) * D : 0;
  const sL = sl[1] > 0 ? e.l1 + W / 2 + 4 + (sl[1] - 1 + ring) * W : sl[1] < 0 ? e.l0 - W / 2 - 4 + (sl[1] + 1 - ring) * W : 0;
  const q = { ...r, _gu: best, _sf: sf, _sl: sL, moves: null };
  const p = slotRow(q); q.x = p.x; q.z = p.z; return q;
}
// 11/28 クラウド kaito2 毎時二（K456 の残り・姉川と山崎の上からの図）：付け直し（attachRows）は戦の始めの一度だけで、その時に戦場に居ない武将
//   （姉川の稲葉良通・氏家卜全は段で立つ、山崎の羽柴の将は大返しの道行きの先）には付かず、「稲葉の後備え」などの塊が武将の居ない所に立ったままだった
//   （姉川 30秒：どの武将からも 80m 超の兵 471/544）。二秒ごとに、まだ武将の居ない持ち場で待つ塊に、後から立った同じ家（名・旗が合う）の武将が
//   160m 内に来ていれば、その武将の備の外側の持ち場へ付け直す（付いた後は fujinMoves の付いて行く手が駆けて寄せる）。名の合わない武将には付けない
// 12/09 クラウド kaito2 毎時二（K456 全戦の数え k456_orphan.mjs：墨俣 139秒に織田の後詰の塊九つ 286人が、味方の名のある武将が一人もいないまま南の野に立つ）：
//   表の lateLead の戦だけ、表で立てた頭の将（_fjLeader・布陣図の後詰の大将）にも付け直す。lateMax はその戦の一人に付ける数（既定 4）
function lateAttach(rt, T) {
  const F = rt.flags, list = F._fj; if (!list || !list.length || rt.over) return;
  if (typeof window !== 'undefined' && (window.__k456off || window.__k456lateOff)) return;   // 前後の比べの図だけ
  if ((F._fjLateT || 0) > rt.t) return; F._fjLateT = (rt.t || 0) + 2;
  const per = F._fjPer || (F._fjPer = new Map()), done = F._fjLate || (F._fjLate = {});
  let gens = null;
  for (const g of list) {
    const r = g && g._fjR;
    if (!r || r._gu || r.fixedPos || r.stayPut || r.standIn || (r.leaders && r.leaders.length) || g._fjGo || g.routed || g._fjMoving || g.order !== 'hold' || !(g.count > 0)) continue;
    if (T.noAttach && T.noAttach.includes(r.side)) continue;
    if (wakeHold(rt, g)) continue;   // 筋書きが「まだ持ち場で待つ」塊は動かさない（fujin_wake.js と同じ口）
    if (g.units.some((u) => u.alive && u.target && u.target.alive)) continue;   // 斬り合いの最中は付け替えない
    const k = r.key || r.name;
    let d0 = done[k]; if (d0 && d0.no) continue;
    if (!d0 || !d0.gu.alive || d0.gu.gone) {
      if (!gens) { gens = []; const seen = new Set(); for (const u of rt.army.units) { if (!u.alive || u.gone || u.isPlayer || u.type !== 'busho' || !u.name || (u._fjLeader && !T.lateLead) || u._standIn || u.fleeing || seen.has(u.name) || (AS_ON && rt.def?.fujinAttachSkip?.(u))) continue; seen.add(u.name); gens.push(u); } }
      const c = g.anchor || g.center(); if (!c) continue;
      let best = null, bd = 160 * (T.reachK || 1);
      for (const u of gens) { if (u.team !== r.side || (u.group && u.group.routed) || !fam(r, u) || ((per.get(u) || {}).lk || 0) >= (T.lateMax || 4)) continue; const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z) + 70 * ((per.get(u) || { k: 0 }).k); if (d < bd) { best = u; bd = d; } }
      if (!best) continue;
      const q = slotTo(T, { ...r, _off: 0 }, best, per), e = per.get(best), LM = (rt.def?.moveLim || rt.world?.def?.moveLim || 176) - 6;
      // 一人の武将に付けるのは四つまで（山崎で明智の表の十八行が光秀一人の周りへ二重・三重に並び、外の輪が淀川に入る）。持ち場が場の端の外・今の所から百二十m 超なら付けない
      if (Math.abs(q.x) > LM || Math.abs(q.z) > LM || Math.hypot(q.x - c.x, q.z - c.z) > 120) { done[k] = { no: 1 }; continue; }   // 一度外れた行は付け直さない（試すたびに持ち場の順が進み輪が広がる）
      e.lk = (e.lk || 0) + 1; d0 = done[k] = { gu: best, sf: q._sf, sl: q._sl };
    }
    g._fjR = { ...r, _gu: d0.gu, _sf: d0.sf, _sl: d0.sl, moves: null };
    const p = slotRow({ ...g._fjR, _off: r._off || 0 }); g._fjR.x = p.x; g._fjR.z = p.z;
  }
}
// 武将に付けた行（とその中の塊 _off）の今の置き場：武将の今の所から、表の向きで前 _sf・横 _sl（＋塊のずれ _off）
let SLOT_W = null;   // 今の戦の地（下の足もとの見に使う。並べる・付いて行く・付け直すの始めに入れる）
export function slotRow(r) {
  const u = r._gu; if (!u || !u.alive || u.gone) return r;
  const f = r.facing || 0, L = (r._sl || 0) + (r._off || 0);
  const x = u.pos.x + Math.sin(f) * (r._sf || 0) + Math.cos(f) * L, z = u.pos.z + Math.cos(f) * (r._sf || 0) - Math.sin(f) * L;
  const q = SLOT_W ? slotFoot(SLOT_W, u.pos.x, u.pos.z, x, z, r.w) : null;   // 12/31 K341-1：切岸・山の頂へ置かない（k1231_ji.js・?k1231ji=0 で前）
  return { ...r, x: q ? q.x : x, z: q ? q.z : z };
}

// K794：枠を空ける。遠い順に、待つだけの表の備（取っておきへ戻す）→ 名の無い兵（depth_reserve.js pruneFar）。片付けた兵の数を返す
function freeRoom(rt, T, me, need) {
  let k = 0;
  const list = rt.flags._fj || [], pend = rt.flags._fjPend || (rt.flags._fjPend = []);
  // 12/07 長（K800・K801 と一つの枠の配り）：先に real_focus.js の眠らせ（本人とカメラから 90m 先・画面の外・持ち場で待つ組の名の無い兵。組は消えず、本人が 75m に来れば起こす）で空ける
  try { k += sleepFarFor(rt, need, 90, { attackOk: true }); } catch (e) { /* 眠らせられなければ下の片付けへ */ }
  if (k >= need) return k;
  const far = [];
  for (const g of list) {
    const r = g && g._fjR; if (!r || g.routed || g === rt.player?.squad || g.stay) continue;
    const us = (g.units || []).filter((u) => u.alive && !u.gone && !u.name); if (!us.length) continue;
    let cx = 0, cz = 0, busy = g.order !== 'hold';
    for (const u of us) { cx += u.pos.x; cz += u.pos.z; if (u.target || u.atk) busy = true; }
    cx /= us.length; cz /= us.length; const d = Math.hypot(cx - me.x, cz - me.z);
    // 待つだけの備は 120m より遠ければ。斬り合い・寄せの最中の備は、本人が 150m より離れた所の物だけ（本人の見えない遠い斬り合いの枠を、本人の行く先へ回す）
    // 12/07 長（K801「近くが大事 携帯も」）：本人の 60m（斬り合う備は 90m）より遠く画面に映っていない表の備も外す（通り過ぎた後ろの備で上限が埋まり、行く先の備が立たなかった）。外した備は取っておきへ戻り軽い描きになる
    let hidden = false; if (K794 && d > (busy ? 90 : 60)) { try { hidden = !seenSpot(rt, cx, cz); } catch (e) { hidden = false; } }
    if (d > (busy ? 150 : 120) || hidden) { if (F12REL && f12Seen(rt, us)) { if (!g._f12relK) { g._f12relK = 1; globalThis.__f12relKept = (globalThis.__f12relKept || 0) + us.length; } continue; } far.push([d + (busy ? 0 : 1e4), g, us]); }
  }
  far.sort((a, b) => b[0] - a[0]);   // 待つだけの備を先に、その中は遠い順
  for (const [, g, us] of far) {
    if (k >= need) break;
    if ((g.units || []).some((u) => u.alive && !u.gone && u.name)) continue;   // 名のある将の付いた備は片付けない
    for (const u of us) { try { rt.army.despawn(u); k++; } catch (e) { /* 外せなければそのまま */ } }
    const i = list.indexOf(g); if (i >= 0) list.splice(i, 1);
    if (rt._farNames && g._fjR.name) rt._farNames.delete(g._fjR.name);
    pend.push(g._fjR);
  }
  if (k < need) { try { k += pruneFar(rt, { pos: me }, need - k, null, 120); } catch (e) { /* 外せなければそのまま */ } }
  return k;
}

function releaseFar(rt, K = 1, T = null) {   // K：戦場を広げた倍率（K458）
  const me = rt.def.lazyFrom?.(rt) || rt.player.u.pos, list = rt.flags._fj, pend = rt.flags._fjPend || (rt.flags._fjPend = []);   // K661
  // 12/07 K814（手取川 前田利家の後備え 東 二：七人とも外された＝gone の組が表の組の並びに残り、取っておきにも戻らず、描きも本物も無い行になった）：
  //   兵が一人も討たれずに全部外された（片付け・眠らせ・上限の刈り込み）組は、並びから外して取っておきへ戻す（描きが戻り、近づけばまた立つ）。討たれた組は戻さない
  if (K814W) for (let i = list.length - 1; i >= 0; i--) {
    const g = list[i], r = g && g._fjR; if (!r || g.routed || !(g.units && g.units.length)) continue;
    if (!g.units.every((u) => u.gone && u._shrunk)) continue;   // 全員が無傷で外された（units.js despawn の _shrunk）時だけ。討たれた者が一人でもいれば戻さない
    if (rt._farNames && r.name) rt._farNames.delete(r.name);
    list.splice(i, 1); pend.push(r);
  }
  for (let i = list.length - 1; i >= 0; i--) {
    const g = list[i], r = g && g._fjR; if (!r || g.routed || g.order !== 'hold') continue;
    const us = (g.units || []).filter((u) => u.alive && !u.gone); if (!us.length) { list.splice(i, 1); continue; }
    let cx = 0, cz = 0, busy = false;
    for (const u of us) { cx += u.pos.x; cz += u.pos.z; if (u.target || u.atk || u.hp < (u.maxHp || u.hp)) busy = true; }
    cx /= us.length; cz /= us.length;
    // K794：パソコンは立てる遠さ（190m・表の pcReach・far の 260m）より 40m 先で片付ける（立ててはすぐ片付けるの繰り返しにしない）
    const rel = isTouch ? 175 : Math.max(175, (T?.pcReach || 190) + 40, r.far ? 300 : 0);
    if (busy || Math.hypot(cx - r.x, cz - r.z) > 18 || Math.hypot(cx - me.x, cz - me.z) * viewK(rt, cx, cz, me) < rel * (K1212RK ? r.reachK || K : K)) continue;
    // 12/26 F19 の案を ?f12rel に一つに（F19 の ?f19lazy・6f0fdb9ab47 と同じ一行）：lazyFrom が本人と別の所の戦（一宮 c06 ほか）は、本人からも遠い備だけ片付ける（城山の備を振り向いても戻らないのを防ぐ）
    if (F12REL && rt.player?.u && me !== rt.player.u.pos) { const P = rt.player.u.pos; if (Math.hypot(cx - P.x, cz - P.z) * viewK(rt, cx, cz, P) < rel * (K1212RK ? r.reachK || K : K)) continue; }
    // 12/12 クラウド八尾の持ち主：向き（viewK の 2.2 倍）が変わるたびに立てては片付けていた（カメラを振ると一〜八秒ごと）。片付けの条件に初めて入ってから十秒は片付けない（同じ旗 ?k1212rk=0 で前）
    if (K1212RK && (rt.t || 0) - (g._fjRelSeen ??= rt.t || 0) < 10) continue;
    if (F12REL && f12Seen(rt, us)) { if (!g._f12relK) { g._f12relK = 1; globalThis.__f12relKept = (globalThis.__f12relKept || 0) + us.length; } continue; }   // 数えは確かめの道具の為（止めた兵の数）
    for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* 外せなければそのまま */ } }
    if (rt._farNames && r.name) rt._farNames.delete(r.name);
    list.splice(i, 1); pend.push(r);
  }
}

// 塊の厚みと旗の林（表の行の ranks・nobori）。幟は塊の後ろに二重（前は五本・後ろは四本。携帯は前の三本だけ）。
//   布は向きに直角（寄せる側から布の面が見える）。天王寺では豊臣方が根元に寄れば倒れる（hata_taore.js の一覧へ入れる）
export function blockLook(rt, g, r) {   // depth_real.js も使う（11/17 n-atsumi K358：全戦の備を天王寺と同じ太い塊と幟の林に）
  // 11/14 MB一 K297（関ヶ原の見開き＝備は幅より奥行きのある厚い塊）：塊の段は表の ranks か、人数からほぼ四角になる段数の大きい方。間隔も詰める（1.5→1.15）
  const n0u = (g.units || []).length || g.initial || 30;
  g.yariRanks = isTouch ? Math.min(3, r.ranks || 3) : Math.max(r.ranks || 4, Math.ceil(Math.sqrt(n0u / 1.6)));
  g.spacing = isTouch ? 1.35 : 1.15;
  // 11/14 クラウドわ（K287①司令塔「真上から見て陣が点の格子。幅より奥行きのある厚い塊に」）：表が deep の戦は、段を人数の√1.4 倍（45人で八段×六列）にして
  //   幅より奥行きを深くし、間隔を肩の触れる 0.92m に詰める（人数は同じ＝重さは変わらない）。携帯は四段・1.1m
  const T = fujinFor(rt);
  if ((T && T.deep) || r.deep) { g.yariRanks = isTouch ? Math.max(4, g.yariRanks) : Math.max(g.yariRanks, Math.ceil(Math.sqrt(n0u * 1.4))); g.spacing = isTouch ? 1.0 : 0.92; }   // 11/16 携帯は 1.1→1.0（肩が触れる詰め方で塊を濃く）
  // 12/08 kaito（杭瀬川・関ヶ原「ギチギチしすぎ・もっと開かせていい」）：表が gap（m）を持つ戦は、塊の兵の間をそこまで開く（数は同じ・広がりで大きさを見せる）。?gap1208=0 で前
  if (T && T.gap && !/[?&]gap1208=0\b/.test(globalThis.location?.search || '')) g.spacing = Math.max(g.spacing, T.gap);
  // 11/19 クラウド k365-cloud-37：携帯の depth_real の備（兵 5〜9人）は四段だと横二人の細い縦列に見えた。ほぼ四角に（9人で三段×三列・6人で二段×三列）。人数は同じ
  if (isTouch && r.dr) g.yariRanks = Math.max(2, Math.round(Math.sqrt(n0u)));
  if (!(r.nobori || (T && T.noboriAll)) || r._nob) return;   // noboriAll：表の全部の行に幟の林（11/17 関ヶ原・遠い備を幟の林で厚く）
  r._nob = true;   // 片付けて立て直した時に幟を二重に立てない
  (rt.flags._nbG || (rt.flags._nbG = new Set())).add(g);   // K470：組が尽きて army.groups から外れても幟を下ろせるよう覚えておく
  g._nbFace = r.facing || 0;   // K470：幟が付いて行く時の並びの向き（blockFlagsTick）
  const f = r.facing || 0, fx = Math.sin(f), fz = Math.cos(f), lx = Math.cos(f), lz = -Math.sin(f), hs = rt.flags._hata;
  // 11/18 クラウド k365-cloud-37（K365）：r.nbN＝大きな備（depth_real の史料 1000 以上）は携帯も前五・後ろ三本（束で描くので描く回数は増えない）
  let n0 = isTouch ? (T && T.nbTouch ? T.nbTouch[0] : r.nbN ? 5 : 3) : 10, n1 = isTouch ? (T && T.nbTouch ? T.nbTouch[1] : r.nbN ? 3 : 2) : 8;
  // 11/19 クラウド k365-cloud-37（遠景の大軍の見た目）：depth_real の備（r.dr）は、携帯で兵が 5〜9人なのに幟が最大 8本立ち、兵より旗が多い板の並びに見えた。
  //   携帯は前の列を兵の半分・後ろの列を三割まで（兵 6人なら 3＋1 本）。パソコンと布陣の表の行はそのまま
  if (isTouch && r.dr) { const nu = n0u; n0 = Math.min(n0, Math.max(2, Math.ceil(nu * 0.5))); n1 = Math.min(n1, Math.max(1, Math.floor(nu * 0.3))); }   // nbTouch：表ごとの携帯の本数（束で描くので描く回数は増えない）   // 11/16 携帯も後ろに二本（塊の上に旗の林。兵は増やさない）   // 11/14 MB一 K297：見開きは塊の上に旗が林（5→8・4→6）
  for (let j = 0; j < n0 + n1; j++) {
    const back = j >= n0, m = back ? n1 : n0, jj = back ? j - n0 : j;
    const side = ((jj + 0.5) / m - 0.5) * (back ? 9 : 11) + Math.sin(j * 3.1 + r.z) * 1.1, dep = (back ? 8.2 : 5.6) + Math.sin(j * 2.7 + r.x) * 1.2;   // 11/17 クラウド kaito2：同じ間・同じ向きの並びが遠目に白い板の格子に見えた（上田の220秒・n-allgate の検品）。横と奥に揺らぎ
    const x = r.x + lx * side - fx * dep, z = r.z + lz * side - fz * dep;
    try {
      // 11/22 クラウド高遠の持ち主（K564・iPhone 高 120秒の描く回数 316〜346）：後ろの列（6.2）と前の列（5.2）で幟の形が別になり、
      //   幟の束（props.js noboriBatch）が家×布三形×二つの高さに割れていた。形は前の列の高さで作り、後ろの丈は組の縦の伸びで写す（見た目の高さは今まで通り）
      const nb = nobori(rt.world, x, z, r.flag, 5.2);
      if (back && !f96On()) nb.scale.y *= 6.2 / 5.2;   // 12/28 F96（K1226c・?f96hata=1）：後ろの列の幟も表の高さ一つのまま（伸ばさない）
      nb.userData.foot = { x, z };
      nb.userData.fjOff = { side, dep };   // K470：備の兵の今の所から、この並び（横・後ろ）で付いて行く（blockFlagsTick）
      nb.rotation.y = f + Math.PI + Math.sin(j * 1.9 + r.x) * 0.4;
      rt.scene.add(nb);
      (g._nobs || (g._nobs = [])).push(nb);   // 備が動けば depth_real.js が幟も同じだけ動かす
      if (hs && hs.line && r.side !== 1) hs.line.push(nb);   // 11/14 クラウドか：豊臣方（敵）の幟は自分の兵で倒れないよう、倒れる一覧へ入れない
    } catch (e) { /* 幟が作れない時は省く */ }
  }
}

// 11/14 クラウドせ（K287②「真上から見ると兵は細かい点で、陣の塊・旗が見えない」）：真上（本人より 40m 以上高い視点）の時だけ、
//   備の兵が今いる所に、その備の広さの色の塊（味方は藍・敵は赤）と家の旗の紋を地に重ねる（布陣図の札の見え方）。
//   遊ぶ時の肩越しの視点では透明（描かない）。塊の広さと所は 1 秒ごとに兵の今の散らばりから取り直す（動く備にも付いていく）。携帯は作らない
const PLATE_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const PLATE_MON = new Map();
// 旗の紋の絵（布の汚しは要らない。縁は味方の藍・敵の赤）。家ごとに一枚
function plateMon(kind, foe) {
  const key = kind + (foe ? '|e' : '|a'); if (PLATE_MON.has(key)) return PLATE_MON.get(key);
  let t = null;
  try {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
    drawMon(g, kind, 64, 128, false, false);
    g.strokeStyle = foe ? '#c23a2c' : '#2f58b0'; g.lineWidth = 10; g.strokeRect(5, 5, 54, 118);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  } catch (e) { t = null; }
  PLATE_MON.set(key, t); return t;
}
function plateDriver(rt) {
  if (rt.flags._plDrv) return rt.flags._plDrv;
  const list = rt.flags._plDrv = [], ob = rt.scene.onBeforeRender;
  rt.scene.onBeforeRender = function (r, sc, cam, tg) { if (ob) ob.call(this, r, sc, cam, tg); for (const f of list) f(cam); };
  return list;
}
function overheadPlate(rt, g, r) {
  const foe = r.side === 1, mk = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 0, ...o });
  const fill = new THREE.Mesh(PLATE_GEO, mk({ color: foe ? 0xc23a2c : 0x2f58b0 }));
  const tex = plateMon(r.flag, foe);
  const mon = tex ? new THREE.Mesh(PLATE_GEO, mk({ map: tex })) : null;
  fill.renderOrder = 30; if (mon) mon.renderOrder = 31;
  fill.frustumCulled = false; if (mon) mon.frustumCulled = false;
  const f = r.facing || 0, ca = Math.cos(f), sa = Math.sin(f);
  let next = -1, alive = 0;
  const fit = () => {
    let sx = 0, sz = 0, n = 0;
    for (const u of g.units) if (u.alive && !u.gone) { sx += u.pos.x; sz += u.pos.z; n++; }
    alive = n; if (!n) return;
    const cx = sx / n, cz = sz / n; let hw = 2, hd = 2;
    for (const u of g.units) if (u.alive && !u.gone) { const dx = u.pos.x - cx, dz = u.pos.z - cz; hw = Math.max(hw, Math.abs(dx * ca - dz * sa)); hd = Math.max(hd, Math.abs(dx * sa + dz * ca)); }
    hw = Math.min(24, hw + 1.5); hd = Math.min(16, hd + 1.5);
    const y = (rt.world?.heightAt?.(cx, cz) ?? 0) + 0.5;
    fill.position.set(cx, y, cz); fill.rotation.y = f; fill.scale.set(hw * 2, 1, hd * 2);
    if (mon) { const m = Math.max(10, Math.min(hw * 2, hd * 2.4)); mon.position.set(cx, y + 0.05, cz); mon.scale.set(m * 0.5, 1, m); }
  };
  // 11/21 クラウド（K314 重さ）：前は onBeforeRender で opacity 0 にしていたため、肩越しの視点でも透明な板が備ごとに二枚ずつ描かれていた
  //   （天王寺で約100回の描く呼び出し）。真上でない時は visible=false にして描かない。見え方は同じ。判定は場面の描く直前に一度だけ
  fill.visible = false; if (mon) mon.visible = false;
  plateDriver(rt).push((cam) => {
    const me = rt.player?.u?.pos, k = me ? Math.max(0, Math.min(1, (cam.position.y - me.y - 40) / 40)) : 0;
    if (k > 0 && (rt.t ?? 0) >= next) { next = (rt.t ?? 0) + 1; fit(); }
    const a = alive ? k : 0; fill.material.opacity = a * 0.04;   // 11/14 クラウドと（K287①司令塔）：塗りの四角を薄く（0.42→0.16）。兵の厚みを隠さない
    fill.visible = a > 0;
    if (mon) { mon.material.opacity = a * 0.95; mon.visible = a > 0; }
  });
  rt.scene.add(fill); if (mon) rt.scene.add(mon);
}
