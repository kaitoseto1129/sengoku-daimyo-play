// 人の処理：録った人の動き（CMU のモーションキャプチャを tools/mocap.mjs でゲームの骨へ付け替えた物）を、骨の入った近くの人の土台の動きへ混ぜる。
//   待つ間：立ったまま重さを移し、周りを見る（wait・shift。人ごとにどちらか・始めの時刻を散らす）
//   刀で斬る：振りかぶり→斬り下ろし→残心（cut・cut2）。槍で突く：踏み込みの腰と脚（thrust）
//   斬る・突くは、ゲームの溜め（u.atk）と振り（u.swing）の時計に、録った動きの「振りかぶり切り」「当たり」のコマを合わせる。
//   腕と得物の握りは今のまま（humans_arms.js が後から決める）。録った動きが受け持つのは腰・背・脚・首。
//   遠い人（h.far）・馬上・倒れた者・中景の待ちの焼き（VAT）には混ぜない（中景の斬り・突きの焼きには入る）。
import { flag1227, ugokiShot, UGOKI, recK, t3Side, t3Kind, MOTION } from './motion1227.js';   // 12/28 動きの旗は束の一か所（BUNDLE）を読む
import { GAIT } from './k1475.js';
import * as THREE from 'three';
import { SRC } from './humans_shared.js';
import { assetBytes } from './bin_assets.js';
import { reduceMotion } from './settings.js';
import { MOCAP, decodeMocap, MC23, MC24, MC25, MCUA, MX, K1798, MCGT } from './mocap_data.js';

import { SIT1227, stoolWeight } from './sit1227.js';

export { MOCAP };
let loading = null;
function decode(buf) {
  // 土台の動きの骨の名の頭（GLTFLoader が「mixamorig:」の「:」を外した名）
  const hipsT = SRC.anims.idle.tracks.find((t) => /Hips\.quaternion$/.test(t.name));
  decodeMocap(buf, hipsT ? hipsT.name.slice(0, -'Hips.quaternion'.length) : 'mixamorig');
}
// 12/18 Fab「JTW ARPG Anim: Spear」「Black Powder」Animation Pack（別の箱）の槍の突き・鉄砲・倒れ。?ue=1 で入れる（帳を通るまで既定は切る。前は CMU の thrust・gun・dieB）
export const UEM = typeof location === 'undefined' || !/[?&]ue=0(&|$)/.test(location.search);   // 12/22 kaito「買った骨は全部入ったかな」：既定で入れる。?ue=0 で前
export const FAB = typeof location === 'undefined' || !/[?&]fab=0(&|$)/.test(location.search);
export const KATA = typeof location === 'undefined' || !/[?&]kata=0(&|$)/.test(location.search);   // 12/20 kaito「買ったのが入っていない」：刀の型（Rapa）を既定で入れる。?kata=0 で前（CMU の swordplay）
export function loadMocap() {
  if (loading || !MOCAP.on) return loading;
  // 12/20：箱を一つずつ読むと最後の箱（買った倒れ）が中景の兵の倒れの焼きに間に合わなかった。先に全部の箱を同時に取りに行き、上書きの順（後の箱が勝つ）は守って解く
  const P_ = {}, pre = (on, nm) => { if (on) { P_[nm] = assetBytes(nm); P_[nm].catch(() => {}); } };
  pre(MSTY, 'mocap_sty'); pre(KATA, 'mocap_kata'); pre(UEM, 'mocap_ue'); pre(FAB, 'mocap_fab'); pre(MC23, 'mocap_x'); pre(MC25, 'mocap_hit'); pre(MCUA, 'mocap_ua'); pre(MX, 'mocap_mx'); pre(SIT1227, 'mocap_sit'); pre(MCGT, 'mocap_gt');
  loading = assetBytes('mocap').then(decode).catch((e) => { console.warn('録った動きを読めませんでした', e); })
    // 12/13 後ずさり・横歩きの録った動き（100STYLE・別の箱）。読めなくても前のまま（逆回しと作った送り足）で動く
    .then(() => MSTY && P_['mocap_sty'].then(decode).catch((e) => { console.warn('録った後ろ歩き・横歩きを読めませんでした', e); }))
    // 12/16 刀の型（Rapa Motion「302 Feudal: Katana」・別の箱）。同じ名（cut・cut2・block・block2）で上書き。?kata=0 で前（CMU の swordplay）
    .then(() => KATA && P_['mocap_kata'].then(decode).catch((e) => { console.warn('刀の型を読めませんでした', e); }))
    // 12/18 槍の突き（thrust）・鉄砲（gun）・後ろへの倒れ（dieB・dieBm）を同じ名で上書き
    .then(() => UEM && P_['mocap_ue'].then(decode).catch((e) => { console.warn('槍・鉄砲・倒れの録りを読めませんでした', e); }))
    // 12/20 kaito「骨の形は入った？…買った」：12/19 に Fab で買った倒れ（前・後ろ・横・膝から・投げ出され）を同じ名で上書き・足す。?fab=0 で前
    .then(() => FAB && P_['mocap_fab'].then(decode).catch((e) => { console.warn('買った倒れの録りを読めませんでした', e); }))
    // 12/23 kaito「買った骨の動きは全部入ってる？走るやつも？」：まだ使っていなかった買った動き（刀の型・槍・鉄砲・当たり・倒れ・構えの待ち・駆け）を足す。?mc1223=0 で前
    .then(() => MC23 && P_['mocap_x'].then(decode).catch((e) => { console.warn('買った動きの残りを読めませんでした', e); }))
    // 12/25 買った被弾（nikoff・当たった所ごと）。?mc1225=1 の時だけ読む
    .then(() => MCUA && P_['mocap_ua'].then(decode).catch((e) => { console.warn('槍の受け・叩きの録りを読めませんでした', e); }))
    // 12/31 Mixamo（?mx=1）：両手持ちの斬り・受けを同じ名で上書き、待ち（mxIdle*）を足す。一番後に解く
    .then(() => MX && P_['mocap_mx'].then(decode).catch((e) => { console.warn('Mixamo の録りを読めませんでした', e); }))
    .then(() => MC25 && P_['mocap_hit'].then(decode).catch((e) => { console.warn('買った被弾の録りを読めませんでした', e); }))
    // 12/27 K413 床几に腰掛けて待つ（CMU の録り・別の箱 mocap_sit）。?sit1227=1 の時だけ
    .then(() => SIT1227 && P_['mocap_sit'].then(decode).catch((e) => { console.warn('録った腰掛けを読めませんでした', e); }))
    .then(() => { if (K1798) for (const L of [...Object.values(WIDLE), HIDLE]) L.forEach(stands); })   // 12/29 K1798：立っている録りかを読み込みの間に見ておく（戦の中の一コマに載せない）
    // 12/30 買った二人組の組討ち（?mcgt=1 の時だけ読む）。読めたら army_think.js の kumiStart がこの組を選ぶ
    .then(() => MCGT && P_['mocap_gt'].then(decode).then(() => { if (MOCAP.clips.gtA1) globalThis.__mcgt = 1; }).catch((e) => { console.warn('買った組討ちの録りを読めませんでした', e); }))
    .then(() => { MOCAP.done = true; });   // 全部の箱を読み終えた（crowd_vat.js の倒れの焼きがこれを待つ）
  return loading;
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));
// 12/23 買った動きの並び（mocap_x）。一回の斬り・受け・突き・撃ち・よろけごとに、兵ごとに散らして一つを選ぶ（選び直すのは前の一回が終わった時だけ）
const seq = (pre, a, b) => { const L = []; for (let i = a; i <= b; i++) L.push(pre + i); return L; };
const DG = (ds) => ds.flatMap((d) => ['dga' + d, 'dgr' + d]);
const TN = (d) => ['045', '090', '135', '180'].flatMap((a) => ['tna' + a + d, 'tnr' + a + d]);
const POOL = { cut: MX ? ['cut', 'cut3', 'cut5'] : ['cut', ...seq('cut', 3, 11), 'cutK'], cut2: MX ? ['cut2'] : ['cut2', 'cut2b', 'cut2c', 'cut2d', 'cut2e', 'cut2f', 'cut2g', 'cut2h', 'cut2i', 'cut2K'],   // ?mx=1：Mixamo の両手持ちで上書きした名だけを選ぶ
  block: MX ? ['block', 'block2'] : ['block', ...seq('block', 2, 21)], thrust: ['thrust', ...seq('thrust', 2, 9), ...(MC24 ? seq('thrust', 10, 13) : [])],
  bow: MC24 ? ['bow2', 'bow2', 'bow'] : ['bow'],
  charge: ['thrustD', 'thrustD2', 'thrustD3'], gun: ['gun', 'gun2', 'gun3', 'gun4', 'gun5'], stagger: ['stagger', ...seq('stagger', 2, 6)],
  staggerL: ['staggerL'], staggerR: ['staggerR'],
  // 避ける：当たった向きの反対へ。槍の兵は JTW の避けも
  dgB: DG(['B', 'BL', 'BR']), dgF: DG(['F', 'FL', 'FR']), dgL: DG(['L']), dgR: DG(['R']), dgsB: ['dgsB', ...DG(['B'])], dgsF: ['dgsF', ...DG(['F'])], dgsL: ['dgsL', ...DG(['L'])], dgsR: ['dgsR', ...DG(['R'])],
  tnL: TN('L'), tnR: TN('R'), eq: ['eq1', 'eq2', 'eq3'], uneq: seq('uneq', 1, 6) };
const WIDLE = { sword: MX ? ['mxIdleK', 'mxIdleK2', 'mxIdleK3'] : ['idleK', ...seq('idleK', 2, 11)], spear: MC24 ? ['idleS', 'idleS2'] : ['idleS'], gun: MX ? ['mxIdleG'] : ['idleG'], bow: MX ? ['mxIdleBow', 'mxIdleBow2'] : MC24 ? ['idleBow', 'idleBow2', 'idleBow3'] : [] }, HIDLE = seq('idleH', 1, 4);
// 12/29 T9（K1798・kaito「これちゃんと立つ動きにできない？」・docs/specs/k1798_tatsu_1229.md）：待ちの並びへ、座り込む・膝をつく深さまでしゃがむ録り
//   （手負いの idleH4 は地に座って片脚を投げ出した人の録り）が名だけで入っていて、立って動く兵の脚がその形になった。脚の骨を一度だけ読み、腰の高さ（脚の長さとの比）が
//   一番低い所でも STAND_MIN を割らない録りだけを選ぶ。?k1798=0 で前
const STAND_MIN = 0.75;
const _stand = new Map(), _sq = new THREE.Quaternion(), _sv = new THREE.Vector3();
function standLow(c) {   // 録りの間の、腰の高さ÷脚の長さの一番低い値（録りの骨は z が上・脚の骨は自分の y へ伸びる・腿と脛は同じ長さと見る）
  const tr = (b) => c.tracks.find((t) => t.name.endsWith(b + '.quaternion')), H = tr('Hips'); let low = 1;
  const L = ['Left', 'Right'].map((s) => [tr(s + 'UpLeg'), tr(s + 'Leg')]); if (!H || L.some((x) => !x[0] || !x[1])) return 1;
  for (let i = 0; i < H.times.length; i++) { let r = -1;
    for (const [a, b] of L) { _sq.fromArray(H.values, i * 4).multiply(_sqb.fromArray(a.values, i * 4)); let y = -_sv.set(0, 1, 0).applyQuaternion(_sq).z; _sq.multiply(_sqb.fromArray(b.values, i * 4)); y -= _sv.set(0, 1, 0).applyQuaternion(_sq).z; r = Math.max(r, y / 2); }
    low = Math.min(low, r); }
  return low;
}
const _sqb = new THREE.Quaternion();
const stands = (x) => { const c = MOCAP.clips[x]; if (!c) return false; if (!K1798) return true; let k = _stand.get(c); if (k === undefined) _stand.set(c, k = standLow(c) >= STAND_MIN); return k; };
const one = (L, h) => { const A = L.filter(stands); return A.length ? A[Math.floor(h.seed * 9973) % A.length] : null; };
function pick(h, M, key, base) {
  if (!MC23 || !MOCAP.clips.cut3 || !POOL[key]) return base;
  const V = M.v || (M.v = {});
  let n = V[key];
  if (!n || M.prevNull) {
    const L = POOL[key].filter((x) => MOCAP.clips[x]);
    const nn = L.length ? L[((M.nPick = (M.nPick || 0) + 1) * 7 + Math.floor(h.seed * 97)) % L.length] : base;
    // 前に選んだ物の口は止める（使わない口を混ぜ器に溜めない）
    if (n && n !== nn && M.act[n] && M.one !== n) { M.act[n].stop(); delete M.act[n]; }
    n = V[key] = nn;
  }
  return n;
}
// 1/02 T3：型の並び（L）から一本。同じ一振りの間は替えない。前に選んだ口は、もう使っていなければ止める（口は一人に一つか二つまで＝前より増やさない）
function pickKata(h, M, L, base) {
  if (!MC23 || !MOCAP.clips.cut3) return base;
  const q = M.k3o; if (q && M.one !== q) { if (q !== M.k3n && M.act[q]) { M.act[q].stop(); delete M.act[q]; } M.k3o = null; }
  if (M.k3L === L && !M.prevNull && MOCAP.clips[M.k3n]) return M.k3n;
  const n = L[((M.nPick = (M.nPick || 0) + 1) * 7 + Math.floor(h.seed * 97)) % L.length], o = M.k3n;
  if (!MOCAP.clips[n]) return base;
  if (o && o !== n) { if (M.one !== o) { if (M.act[o]) { M.act[o].stop(); delete M.act[o]; } } else M.k3o = o; }   // 連ねた太刀で替わる時は、次の一コマで止める
  M.k3L = L; M.k3n = n; return n;
}
const lerp = (a, b, t) => a + (b - a) * t;
// 人ごとの動きの口（初めて要る時に作る。mixer の中で使い回す）
const _upper = {};
function act(h, name) {
  const M = h.mc;
  let a = M.act[name];
  if (!a) {
    // 12/24 馬上の動き（ride*）は上体の骨だけ（腰と脚は rideHuman が鞍に据える。録った腰の高さ・脚を混ぜると鞍へ沈む）
    let cl = MOCAP.clips[name];
    if (/^ride/.test(name)) cl = _upper[name] || (_upper[name] = new THREE.AnimationClip('mc_up_' + name, cl.duration, cl.tracks.filter((t) => !/(Hips|UpLeg|Leg|Foot|ToeBase)\.(quaternion|position)$/.test(t.name))));
    a = M.act[name] = h.mixer.clipAction(cl);
    if (MOCAP.loop[name]) { a.setLoop(THREE.LoopRepeat, Infinity); a.time = h.seed * a.getClip().duration; a.timeScale = 0.9 + h.seed * 0.2; }
    else { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = 0; }
    a.setEffectiveWeight(0); a.play();
  }
  return a;
}
// K1402 二：素の走り（runFlee）の脚の骨の線だけの動き（初めて要る時に一度だけ作る）
const K1402R = typeof location === 'undefined' || !/[?&]k1402r=0/.test(location.search);
// 12/31 クラウド aimi v1（足の滑り）：速く駆ける兵（3.2m/秒〜）は、録った小走りの拍子が頭打ち（毎秒 3.9 歩）になり、足りない分だけ足が地を滑っていた（5.2m/秒で毎秒 3.7m）。
//   拍子はこれ以上速めず、本人の駆け（K1402 二）と同じ素の走りの脚（runFlee・一周 2.8m）へ寄せて歩幅で出す。runG は同じ割合で下げる（動かす録った動きの数は増えない）。?v1sb=0 で前
// 1/01：箱で桶狭間の中央 +8.7%（骨の分 33→43ms）。軽くなるまで既定は切り（?v1sb=1 で入る）
export const V1SB = typeof location !== 'undefined' && /[?&]v1sb=1/.test(location.search);
const V1LEG = 8;   // 素の走りの脚の重み（土台の走り 1 に対し）
const legK = (sp) => V1SB && MOCAP.ready && MOCAP.clips.runFlee && MOCAP.clips.runG && MC23 ? Math.max(0, Math.min(1, (sp - 3.2) / 1.2)) : 0;
// 混ぜた駆けの一周の歩幅が、土台の走りの何倍か（拍子は 速さ÷歩幅。humans_animate.js・crowd_vat.js が読む）
export function runVK(sp, vRun, rd) {
  const k = legK(sp); if (!k) return 1;
  const w = V1LEG * k, g = 0.65 * (1 - k), sr = vRun * rd, c = MOCAP.clips, mk = MOCAP.mk;
  return (sr + g * mk.runG[0] * 10 * c.runG.duration + w * mk.runFlee[0] * 10 * c.runFlee.duration) / ((1 + g + w) * sr);
}
// 録った歩きの脚（walkLegs）も同じ：混ぜた歩きの一周の歩幅が、土台の歩きの何倍か。前は脚だけ別の時計で回り、焼いた兵（crowd_vat.js）の歩きの輪が閉じず足が滑っていた
export function walkVK(sp, vWalk, wd, kl = 1) {
  const c = V1SB && WALK1227 && MOCAP.ready && MOCAP.clips.walkHold; if (!c) return 1;
  const w = WALK_LEGS * kl * (1 - Math.min(1, Math.max(0, (sp - 2) / 0.8))), sw = vWalk * wd;
  return (sw + w * (MOCAP.mk.walkHold[0] * 10 || 1.4) * c.duration) / ((1 + w) * sw);
}
let _legsClip = null;
function actLegs(h) {
  const M = h.mc;
  let a = M.act.runLegsP;
  if (!a) {
    if (!_legsClip) { const c = MOCAP.clips.runFlee; _legsClip = new THREE.AnimationClip('mc_runLegsP', c.duration, c.tracks.filter((t) => /(UpLeg|Leg|Foot|ToeBase)\.quaternion$/.test(t.name))); }
    a = M.act.runLegsP = h.mixer.clipAction(_legsClip);
    a.setLoop(THREE.LoopRepeat, Infinity); a.setEffectiveWeight(0); a.play();
  }
  return a;
}
// 12/27 walk1227（kaito「兵とか武将の歩き方どう思う」・docs/specs/walk_mocap_1227.md）：土台の歩き（Soldier.glb の Mixamo の Walk）は脚を横に開き、腰が高く上体が棒立ちのまま。
//   録った人の歩き（ACCAD Male2 B20 の脚。tools/mocap.mjs が甲冑の重さで腰を落とし足首を IK で保った物＝walkHold）の脚と腰の高さだけを、徒歩の兵・武将の歩きに七割五分混ぜる。
//   上体と腕は録った箱抱えを使わない（土台の歩きと、得物の握り＝army_anim.js の構え）。拍子は土台の歩きの時計に合わせる（腕と脚の振りが食い違わない）。?walk1227=1 の時だけ
export const WALK1227 = flag1227('walk1227');
export const WALK_LEGS = 3, WALK_OFF = 0.66;   // 脚の割り＝3/(1+3)。WALK_OFF：土台の歩きと録った歩きの左足が前へ出る時刻の差（一周を 1 とした割り。tools/walk1227_shot.mjs で測る）
let _wLegsClip = null;
function actWalkLegs(h) {
  const M = h.mc;
  let a = M.act.walkLegs;
  if (!a) {
    if (!_wLegsClip) { const c = MOCAP.clips.walkHold; _wLegsClip = new THREE.AnimationClip('mc_walkLegs', c.duration, c.tracks.filter((t) => /(UpLeg|Leg|Foot|ToeBase)\.quaternion$|Hips\.position$/.test(t.name))); }
    a = M.act.walkLegs = h.mixer.clipAction(_wLegsClip);
    a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = 0; a.setEffectiveWeight(0); a.play();
  }
  return a;
}
// 振る・突く一回の、録った動きの上の時刻（0〜1）と強さ。無ければ null
function strikePhase(u, w, name) {
  const [top, hit] = MOCAP.mk[name];
  const sw = u.swing;
  if (sw && sw.t < sw.dur + 0.5) {
    if (sw.t <= sw.dur) return { t: lerp(top, hit, clamp01(sw.t / Math.max(0.05, sw.dur))), k: 1 };
    // 斬り下ろしの後の深い前屈みまでは使わず、当たりの少し先で残心にとどめて戻る
    const r = clamp01((sw.t - sw.dur) / 0.5);
    return { t: lerp(hit, Math.min(1, hit + 0.14), Math.min(1, r * 1.6)), k: 1 - r * r };
  }
  const a = u.atk && !u.atk.ranged && !u.atk.bow ? u.atk : null;
  if (a && (a.dur || u.windup)) {
    const p = clamp01(1 - Math.max(0, a.t) / (a.dur || u.windup));
    return { t: lerp(top * 0.35, top, p), k: clamp01(p * 2.5) };
  }
  return null;
}
// 一回きりの動き（斬る・突く・受ける・よろける・弓・鉄砲）の、録った動きの上の時刻（0〜1）と強さ。今どれを使うかも決める
//   よろける＞受ける＞斬る・突く＞弓・鉄砲 の順
// K789 残り（12/07 クラウド）：Blender の骨で作った組討ち（kumiA・kumiB）・騎射（kisha）・馬上の通過突きの後の引き（hiki）。?k789b=0 で前
export const K789B = typeof location === 'undefined' || !/[?&]k789b=0(&|$)/.test(location.search);
const MHD = typeof location === 'undefined' || !/[?&]mhd=0(&|$)/.test(location.search);
// 12/24 馬上の斬り rideCut は既定で切（?ridecut=1 で入）：姉川の陣の刀の騎馬で前後を撮ると、当たりは前と見分けがつかず、振りかぶりは今の作った振り（刀を頭上へ）の方が大きく見えた。印（top・hit）を合わせ直すまで出さない
const RIDECUT = MC24 && typeof location !== 'undefined' && /[?&]ridecut=1(&|$)/.test(location.search);
// 馬上で使う録った動き（上体だけ。脚は rideHuman が鞍へ戻して曲げる）：通過突きの後の引き＞騎射
function mountShot(u) {
  const hk = u.hiki789;
  if (hk && hk.t < hk.dur && MOCAP.clips.hiki) { const p = clamp01(hk.t / hk.dur); return { n: 'hiki', t: p, k: 0.75 * (p < 0.8 ? 1 : (1 - p) / 0.2) }; }
  // 12/24 馬上の斬り・突き（Ewer22 の Rider_Gallop_Sword_Slash。上体だけ・脚は rideHuman）。振りの時計に、振りかぶり〜当たり〜戻りを合わせる
  if (RIDECUT && MOCAP.clips.rideCut) {
    const sp = strikePhase(u, 'sword', 'rideCut');
    if (sp) return { n: 'rideCut', t: sp.t, k: sp.k * 0.7 };
  }
  // 1/1 ?mx=1（kaito「馬の上でのやりさばきってできてる？」）：馬上の槍は手の束だけで突き、上体（背・肩・首）が動かなかった。買ってある立ちの槍の突き（JTW の thrust）・払い（sweepS）の
  //   上体だけを、振りの時計に合わせて鞍の上の体へ重ねる（腰と脚は rideHuman のまま・握りと槍の向きは今の手の束のまま）。脇に抱えて駆け抜ける突撃（charge）は今のまま
  if (MX && !u.isPlayer && (u.wpnKind || u.lookWeapon) === 'spear' && MOCAP.clips.thrust) {
    const kd = u.swing ? u.swing.kind : u.atk ? u.atk.kind : null;
    if (kd !== 'charge') {
      const src = (kd === 'sweep' || kd === 'slam') && MOCAP.clips.sweepS ? 'sweepS' : 'thrust', n = src === 'sweepS' ? 'rideSweep' : 'rideThrust';
      if (!MOCAP.clips[n]) { MOCAP.clips[n] = MOCAP.clips[src]; MOCAP.mk[n] = MOCAP.mk[src]; MOCAP.loop[n] = false; }
      const sp = strikePhase(u, 'spear', n);
      if (sp) return { n, t: sp.t, k: sp.k * 0.7 };
    }
  }
  const a = u.atk && u.atk.bow ? u.atk : null;
  if (MOCAP.clips.kisha && (a && a.dur > 0 || u.relT > 0)) {
    const [, rel] = MOCAP.mk.kisha;
    // 番え〜会（引きの時計の 0〜1）を録った動きの 0〜離れへ、離れの後（残心 0.55 秒）は離れ〜終わりへ
    const t = a ? lerp(0, rel, clamp01(1 - Math.max(0, a.t) / a.dur)) : lerp(rel, 1, clamp01(1 - u.relT / 0.55));
    return { n: 'kisha', t, k: 0.85 * (a ? clamp01((1 - a.t / a.dur) * 5) : clamp01(u.relT / 0.25)) };
  }
  return null;
}
function oneShot(h, u, w, M, dt) {
  // 組討ち：二人で同じ時計（u.kumi789.t）の上を、攻め手は kumiA・受け手は kumiB で（army_think.js kumiTick）
  const K = K789B && u.kumi789;
  // ?mcgt=1：買った二人組（gtA<n>・gtB<n>）。二人の体が合うよう、始めの 0.15 秒で入った後は終わりまで録りのまま（終わりは army_think.js kumiEnd が兵の置き場を録りの終わりの所へ写し、u._gtEnd で重みを切る）
  // 組討ちの後：受け手は寝た姿（gtL<n>）のまま少し伏せ、最後の 0.5 秒で起き上がりへ混ぜる（army_think.js kumiEnd が u._gtLie を置く）
  const L = u._gtLie;
  if (L) { const lt = L.A.time - L.t0;   // 戦の時計で数える（この関数は一コマに何度か呼ばれる事がある）
    if (lt >= L.dur || !u.alive || u.kumi789 || !MOCAP.clips[L.n]) u._gtLie = null; else return { n: L.n, t: 0.5, k: Math.min(1, (L.dur - lt) / 0.5) }; }
  const gn = K && K.gt && (K.role === 'kumiA' ? 'gtA' : 'gtB') + K.gt.n;
  if (gn && MOCAP.clips[gn]) return { n: gn, t: clamp01(K.t / K.dur), k: clamp01(K.t / 0.15) };
  if (K && MOCAP.clips[K.role]) { const p = clamp01(K.t / K.dur); return { n: K.role, t: p, k: 0.92 * clamp01(K.t / 0.18) * (p < 0.94 ? 1 : (1 - p) / 0.06 * 0.6 + 0.4) }; }
  // よろける：当たって崩れる間（受けた時・膝をつく時は除く）
  const ht = u.hit;
  if (ht && ht.res !== 'block' && ht.kind !== 'kneel' && ht.kind !== 'flinch' && ht.t < ht.dur) {
    const p = clamp01(ht.t / Math.max(0.1, ht.dur));
    // 録った stagger は前から押された型。後ろ・横からの当たりで同じ後ずさりをさせない（K-motion 12/11・?mhd=0 で前）
    const fk = MHD && ht.from === 'back' ? 0.15 : MHD && (ht.from === 'left' || ht.from === 'right') ? 0.35 : 1;
    // 12/25 買った被弾（nikoff）：当たった所（頭・胸・腕・足）と重さで選び、録った速さのまま流す。後ろからの当たりは前からの録りなので使わない（?mc1225=1 で入）
    if (MC25 && MOCAP.clips.hrC1 && ht.from !== 'back') {
      const sd = ht.from === 'left' ? 'L' : ht.from === 'right' ? 'R' : (ht.side || 1) > 0 ? 'R' : 'L', pt = ht.part;
      const kp = pt === 'head' || pt === 'neck' ? 'H' : pt === 'shoulder' || pt === 'arm' ? sd + 'A' : pt === 'leg' || pt === 'thigh' ? sd + 'L' : ht.from === 'left' ? 'LC' : ht.from === 'right' ? 'RC' : 'C';
      const tier = ht.heavy ? 'hh' : (ht.severity || 0) > 0.55 ? 'hm' : 'hr';
      if (M.hitRef !== ht) { M.hitRef = ht; M.hitV = 1 + ((M.nHit = (M.nHit || 0) + 1) + Math.floor(h.seed * 7)) % 3; }
      const hn = tier === 'hr' ? (MOCAP.clips['hr' + kp + M.hitV] ? 'hr' + kp + M.hitV : 'hr' + kp + '1') : tier + kp;
      const hc = MOCAP.clips[hn];
      if (hc) return { n: hn, t: Math.min(0.98, ht.t / hc.duration), k: 0.8 * Math.min(1, ht.t / 0.06) * (1 - p * p * p) };
    }
    const sn = MC23 && ht.from === 'left' ? pick(h, M, 'staggerL', 'stagger') : MC23 && ht.from === 'right' ? pick(h, M, 'staggerR', 'stagger') : pick(h, M, 'stagger', 'stagger');
    const fk2 = sn === 'staggerL' || sn === 'staggerR' ? 1 : fk;   // 横からの当たりは横の当たりの録りなので弱めない
    return { n: sn, t: p * 0.75, k: 0.6 * fk2 * (1 - p * p) };
  }
  // 12/23 甲冑で弾いた時（flinch）は身をかわす（Rapa・JTW の避け）。当たった向きの反対へ
  if (MC23 && MOCAP.clips.dgaB && ht && ht.kind === 'flinch' && ht.res !== 'block' && ht.t < ht.dur) {
    const d = ht.from === 'back' ? 'F' : ht.from === 'left' ? 'R' : ht.from === 'right' ? 'L' : 'B';
    const p = clamp01(ht.t / Math.max(0.1, ht.dur)), dn = pick(h, M, (w === 'spear' ? 'dgs' : 'dg') + d, null);
    if (dn) return { n: dn, t: 0.05 + p * 0.45, k: 0.45 * Math.sin(p * Math.PI) };
  }
  // 受ける：受けの火花（guardFlash）が新しく立った時から 0.5 秒
  const gf = u.guardFlash || 0;
  if (gf > (M.gf || 0) + 0.05) { M.blkT = 0; M.blkN = (M.blkN || 0) + 1; }
  M.gf = gf;
  if (M.blkT != null) {
    M.blkT += dt;
    const us = MCUA && w === 'spear' && MOCAP.clips.blkS1 ? 'blkS' + (1 + ((M.blkN || 0) + Math.floor(h.seed * 8)) % 8) : null;   // 槍の兵は槍で受ける録り（JTW）
    const bt = M.blkT, nm = us || pick(h, M, 'block', (u.id || 0) % 2 ? 'block' : 'block2'), [, hit] = MOCAP.mk[nm];
    if (bt < 0.55) return { n: nm, t: bt < 0.15 ? lerp(0, hit, bt / 0.15) : lerp(hit, 1, (bt - 0.15) / 0.4), k: 0.55 * (bt < 0.4 ? 1 : 1 - (bt - 0.4) / 0.15) };
    M.blkT = null;
  }
  // 斬る・突く
  if (w === 'sword' || w === 'spear') {
    // 12/25 夜：槍の叩き（slam）・払い（sweep・spin）は録った強い振り・薙ぎ（JTW）で腰と足を動かす（?mcua=1）
    const ak = MCUA && w === 'spear' && MOCAP.clips.slamS1 ? (u.swing ? u.swing.kind : u.atk && !u.atk.ranged && !u.atk.bow ? u.atk.kind : null) : null;
    const ua = ak === 'slam' ? 'slamS' + (1 + (u.id || 0) % 2) : ak === 'sweep' || ak === 'spin' ? 'sweepS' : null;
    const up = ua && strikePhase(u, w, ua);
    if (up) return { n: ua, t: up.t, k: up.k * 0.6 };
    const k3 = w === 'sword' && !MX && (u.swing || u.atk && !u.atk.ranged) ? (u.swing || u.atk).kind : null, L3 = k3 && t3Side(u, k3) ? MOTION.sword.roku[t3Kind(u, k3)] : null;   // 1/02 T3：刀は型の向きの録りだけから選ぶ
    let sn = w === 'spear' ? 'thrust' : (u.swing?.side || 1) > 0 ? 'cut' : 'cut2';
    if (w === 'spear' && u.swing && !(u.swing.kind === 'thrust' || u.swing.kind === 'charge')) sn = null;
    if (L3) sn = pickKata(h, M, L3, sn); else if (sn) sn = pick(h, M, sn === 'thrust' && u.swing?.kind === 'charge' ? 'charge' : sn, sn);
    const sp = sn && strikePhase(u, w, sn);
    if (sp) return { n: sn, t: sp.t, k: sp.k * recK(w) };   // 12/30 kamae：刀の録りの重さは動きの表（motion1227.js MOTION.sword.recK）
  }
  // 弓を引く・鉄砲を構えて撃つ（u.atk の溜めの時計に、録った「引き切り・構え切り」から「放つ」までを合わせる）
  const a = u.atk;
  if (a && (a.bow || a.ranged) && (w === 'bow' || w === 'gun') && a.dur > 0) {
    const nm = w === 'bow' ? pick(h, M, 'bow', 'bow') : pick(h, M, 'gun', 'gun'), [top, hit] = MOCAP.mk[nm];
    const p = clamp01(1 - Math.max(0, a.t) / a.dur);
    return { n: nm, t: lerp(w === 'bow' ? 0 : top * 0.3, hit, p), k: recK(w) * clamp01(p * 4) };   // 12/30 重さは動きの表（MOTION.<得物>.recK）
  }
  if (MC23 && MOCAP.clips.eq1 && !u.isPlayer) {
    // 12/23 刀を抜く・納める（抜き身の構え h.readyK の立ち上がり・下がり）と、立ったままの大きな向き替え（Rapa）
    const rk = (h.readyK || 0) > 0.3;
    if (M.rk != null && rk !== M.rk && w === 'sword') M.ev = { key: rk ? 'eq' : 'uneq', t: 0, dur: 1.6 };
    M.rk = rk;
    let dh = u.heading - (M.hd0 ?? u.heading); M.hd0 = u.heading;
    while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
    M.hdA = (M.hdA || 0) * Math.max(0, 1 - dt * 3) + dh;
    if (!M.ev && Math.abs(M.hdA) > 0.7 && !u.target?.alive && !u.atk && !u.fleeing && (u.vel ? Math.hypot(u.vel.x, u.vel.z) < 0.4 : true)) { M.ev = { key: M.hdA > 0 ? 'tnL' : 'tnR', t: 0, dur: 1.2 }; M.hdA = 0; }
    const E = M.ev;
    if (E) {
      E.t += dt;
      if (E.t >= E.dur) M.ev = null;
      else { const p = E.t / E.dur, n = pick(h, M, E.key, null); if (n) return { n, t: 0.05 + p * 0.8, k: 0.45 * Math.sin(p * Math.PI) }; }
    }
  }
  return null;
}
// 土台の動き（待ち・歩み・駆け足）へ混ぜる量を決め、録った動きの口の強さと時刻を置く。
//   戻り値：土台の動きに掛ける割合（待ちの分 ki・歩み駆けの分 kw・全体の分 ka）
const K744N = typeof location === 'undefined' || !/[?&]k744n=0/.test(location.search);   // K744 二：?k744n=0 で前（武将も録った待ち）
// K742②（12/2 クラウドす）：録った待ち（wait・shift）は腰を 15cm 落とし膝を内へ寄せた構えで、戦っていない足軽・侍まで
//   腰の引けた内股に見えた（docs/status/k744/nana/tachi_zohyo_*・tachi_samurai_*）。戦っていない間は武将と同じく K697 の立ち姿で立たせる。?k744ki=0 で前
const K744KI = typeof location === 'undefined' || !/[?&]k744ki=0/.test(location.search);
const MFLEE = typeof location === 'undefined' || !/[?&]mflee=0/.test(location.search);
// 12/13 kaito「兵の動きが不自然。人間と全く同じに」：向きと違う方へ歩く時（後ずさり・横歩き）は、前歩きの逆回し・作った送り足でなく、
//   録った後ろ歩き（walkB）・横歩き（stepL・stepR。100STYLE）を混ぜる。斬り合いの間合いの送り足（combatGait）と駆け足には重ねない。?msty=0 で前
export const MSTY = typeof location === 'undefined' || !/[?&]msty=0(&|$)/.test(location.search);
const OUT = { ki: 0, ka: 0, kw: 0, kf: 0, kd: 0 };
export function mocapStep(h, u, w, dt, wIdle, wWalk, wRun, sp, engaged, fallen, mvF = 1, mvS = 0, combat = 0) {
  OUT.ki = 0; OUT.ka = 0; OUT.kw = 0; OUT.kf = 0; OUT.kd = 0; h.mcDirB = 0; h.mcDirS = 0;
  // h.noMocap：比べ用に一人だけ外す。?mocap=0・__apx.nomocap（同じ遊びの中で入り切りして重さを比べる）でも外す
  // 本人（look.hero9）は 9/29 の侍大将の動きのまま、録った動きを混ぜない（kaito 10/31「動きがめっちゃスムーズだった」）
  const noMc = h.noMocap || window.__apx?.nomocap || (u.isPlayer && !!u.look?.hero9);
  // K1402 二（12/23 クラウドし・kaito「走り方もおかしいから治して」）：本人の駆けは録った小走り（Run）が腿をそろえて小さく跳ねる形のまま。
  //   脚だけ（腿・膝・足首・爪先）に録った素の走り（runFlee・ACCAD の走り）を七割混ぜ、足を前後に開いて地を蹴る駆けにする。上体・腕は今のまま。?k1402r=0 で前
  const pRun = K1402R && u.isPlayer && MOCAP.ready && MOCAP.clips.runFlee && !h.noMocap && !fallen && !u.mounted && !h.far && !u.climb && !u.downed && !u.dragging && !u.uma && !reduceMotion() && !((u.fpk || 0) > 0.5) ? 1 : 0;
  if (!MOCAP.ready || noMc && !h.mc && !pRun) return OUT;
  // K789B：馬上でも、騎射（弓の兵）と通過突きの後の引きだけは上体に録った動きを混ぜる
  const mnt = K789B && u.mounted && !noMc && !fallen && !h.far && !reduceMotion() && (u.hiki789 || w === 'bow' && !u.isPlayer || RIDECUT && !u.isPlayer && w === 'sword' && !!(u.swing || u.atk && !u.atk.ranged && !u.atk.bow) || MX && !u.isPlayer && w === 'spear' && !!(u.swing || u.atk && !u.atk.ranged && !u.atk.bow));
  const off = noMc || fallen || h.far || u.mounted && !mnt || u.climb || u.downed || u.perch || u.naka || reduceMotion() || (u.isPlayer && (u.fpk || 0) > 0.5);
  const M = h.mc || (h.mc = { act: {}, ki: 0, ka: 0, kw: 0, one: null, idle: h.seed < 0.5 ? 'wait' : 'shift' });
  if (pRun || M.act.runLegsP) {
    M.kp = (M.kp || 0) + (pRun - (M.kp || 0)) * Math.min(1, dt * 6); if (M.kp < 0.002 && !pRun) M.kp = 0;
    const al = actLegs(h);
    al.setEffectiveWeight(wRun * M.kp * (h.g75 ? GAIT.legs : 2.3));   // 録った Run（重み wRun）と並べて、脚は七割が素の走り（重みの割り。上体の骨はこの口に無い）
  }
  if (off && !M.ki && !M.ka && !M.kw) return OUT;
  const s = Math.min(1, dt * 6);
  // 一回きりの動き
  // 12/30 兵の動きの表（motion1227.js UGOKI・紙 docs/specs/ugoki_hyou_1230.md）：表の行を先に見て、無ければ今の作り、それも無ければ表の後回しの行
  const o = off || u.dragging ? null : (UGOKI.length && ugokiShot(u, h, w, u.mounted, 'first', MOCAP.clips)) || (mnt ? mountShot(u) : oneShot(h, u, w, M, dt)) || (UGOKI.length ? ugokiShot(u, h, w, u.mounted, 'last', MOCAP.clips) : null);
  M.prevNull = !o && M.ka < 0.02;
  if (o) {
    if (M.one && M.one !== o.n && M.act[M.one]) { M.act[M.one].setEffectiveWeight(0); M.ka *= 0.5; }
    M.one = o.n;
    const a = act(h, o.n);
    a.time = Math.min(0.999, o.t) * a.getClip().duration;
  }
  const want = o ? o.k : 0;
  if (u._gtEnd) { u._gtEnd = false; M.ka = u._gtLie ? 1 : 0; }   // 買った組討ちの終わり：兵の置き場が録りの終わりの所へ移ったので、録りの重みを残さない（残すと腰の横の動きの分だけ体が飛ぶ）
  M.ka += (want - M.ka) * Math.min(1, dt * 14);
  if (M.ka < 0.002 && !want) M.ka = 0;
  if (M.one && M.act[M.one]) M.act[M.one].setEffectiveWeight(M.ka);
  // 物を抱えて歩く・走る：大きな旗（馬印）を持つ者・負った仲間を担いで退く者
  const hold = !off && !u.mounted && (!!u.uma || !!u.dragging) ? 0.85 : 0;
  M.kw += (hold - M.kw) * s;
  if (M.kw < 0.002 && !hold) M.kw = 0;
  if (M.kw > 0 || M.act.walkHold) {
    const aw = act(h, 'walkHold'), ar = act(h, 'runHold');
    const vw = MOCAP.mk.walkHold[0] * 10 || 1.4, vr = MOCAP.mk.runHold[0] * 10 || 4;
    aw.timeScale = Math.max(0.5, Math.min(1.6, sp / vw)); ar.timeScale = Math.max(0.7, Math.min(1.4, sp / vr));
    aw.setEffectiveWeight(wWalk * M.kw * (1 - M.ka)); ar.setEffectiveWeight(wRun * M.kw * (1 - M.ka));
  }
  // walk1227：徒歩の歩きの脚と腰の高さを録った歩きへ（上の actWalkLegs）。後ずさり・横歩き・手負い・抱え・斬り合いの送り足には重ねない
  const wl = WALK1227 && MOCAP.clips.walkHold && !off && !u.mounted && !hold && !u.fleeing && !u.isPlayer && mvF > 0.3 && combat < 0.3 && !(u.hp > 0 && (u.woundOut || u.hp < u.maxHp * 0.3)) ? 1 : 0;
  M.kl = (M.kl || 0) + (wl - (M.kl || 0)) * s;
  if (M.kl < 0.002 && !wl) M.kl = 0;
  if (M.kl > 0 && h.act.walk) {
    // 録った脚が時計の親（歩幅が土台と違うので、録った速さ vl で回すと足が滑らない）。土台の歩き（腕の振り）の時計をこの拍子へ合わせる
    const al = actWalkLegs(h), bw = h.act.walk, bd = bw.getClip().duration, ld = al.getClip().duration, vl = MOCAP.mk.walkHold[0] * 10 || 1.4;
    if (!V1SB) al.time = (al.time + dt * Math.max(0.4, Math.min(1.8, sp / vl))) % ld;   // V1SB：時計は humans_animate.js の歩みの時計で一緒に進める
    let ph = (al.time / ld - WALK_OFF) % 1; if (ph < 0) ph += 1;
    if (!V1SB && wWalk > 0.03) bw.time = ph * bd;   // 立つ間は触らない（humans_animate.js の一歩目の拍子の寄せ motion_aaa 34 のまま）
    al.setEffectiveWeight(wWalk * M.kl * WALK_LEGS * (1 - M.ka) * (1 - Math.min(1, Math.max(0, (sp - 2) / 0.8))));   // 駆け足の速さ（2.8m/秒〜）では録った駆け（runG）と土台の走りに任せる
  } else if (M.act.walkLegs) M.act.walkLegs.setEffectiveWeight(0);
  // 逃げる（12/11 JPjoy）：崩れて背を向けた兵の駆け足に、録った素の走り（runFlee）を混ぜる。?mflee=0 で前
  // 12/23 駆け足（買った Gamma の RunningFalldown の駆けの一周・runG）：駆ける兵（本人を除く）に混ぜる。逃げる兵は半分を runG・半分を前の runFlee。?mc1223=0 で前
  const rg = MC23 && MOCAP.clips.runG && !off && !u.mounted && !hold && !u.isPlayer && (!u.fleeing || h.seed >= 0.5) ? (u.fleeing ? 0.8 : 0.65) : 0;
  const fl = MFLEE && MOCAP.clips.runFlee && !off && !u.mounted && !hold && u.fleeing && !rg ? 0.8 : 0;
  M.kr = (M.kr || 0) + (rg - (M.kr || 0)) * s;
  if (M.kr < 0.002 && !rg) M.kr = 0;
  if (M.kr > 0) {
    const ag = act(h, 'runG'), vg = MOCAP.mk.runG[0] * 10 || 3.2;
    ag.timeScale = Math.max(0.7, Math.min(1.4, sp / vg));
    const lk = u.fleeing ? 0 : legK(sp);
    ag.setEffectiveWeight(wRun * M.kr * (1 - lk) * (1 - M.ka));
    if (lk > 0 || M.act.runLegsP) actLegs(h).setEffectiveWeight(wRun * V1LEG * lk * (M.kr / 0.65) * (1 - M.ka));
  } else if (M.act.runG) { M.act.runG.setEffectiveWeight(0); if (!pRun && !(M.kp > 0) && M.act.runLegsP) M.act.runLegsP.setEffectiveWeight(0); }
  M.kf = (M.kf || 0) + (fl - (M.kf || 0)) * s;
  if (M.kf < 0.002 && !fl) M.kf = 0;
  if (M.kf > 0) {
    const af = act(h, 'runFlee'), vf = MOCAP.mk.runFlee[0] * 10 || 4.5;
    af.timeScale = Math.max(0.7, Math.min(1.5, sp / vf));
    af.setEffectiveWeight(wRun * M.kf * (1 - M.ka));
  } else if (M.act.runFlee) M.act.runFlee.setEffectiveWeight(0);
  // 12/20 手負いの歩き（Fab で買った Injured_Unarmed_Walk）：深手の兵（退く手負い・命三割を切った者）が歩く時に、録った足を引きずる歩きを混ぜる。?fab=0 で前
  const hu = MOCAP.clips.walkHurt && !off && !u.mounted && !hold && !u.fleeing && !u.isPlayer && u.hp > 0 && (u.woundOut || u.hp < u.maxHp * 0.3) ? 0.9 : 0;
  M.kh = (M.kh || 0) + (hu - (M.kh || 0)) * s;
  if (M.kh < 0.002 && !hu) M.kh = 0;
  if (M.kh > 0) {
    const ah = act(h, 'walkHurt'), vh = MOCAP.mk.walkHurt[0] * 10 || 0.9;
    ah.timeScale = Math.max(0.5, Math.min(1.6, sp / vh));
    ah.setEffectiveWeight((wWalk + wRun * 0.5) * M.kh * (1 - M.ka));
  } else if (M.act.walkHurt) M.act.walkHurt.setEffectiveWeight(0);
  // 後ずさり・横歩き（MSTY）
  const dirOn = MSTY && MOCAP.clips.walkB && MOCAP.clips.stepL && !off && !u.mounted && !hold && !u.fleeing && sp > 0.2;
  const nr = dirOn ? (1 - Math.min(1, wRun * 2)) * (1 - Math.min(1, combat * 1.5)) : 0;
  const wantB = nr * clamp01((-mvF - 0.35) / 0.4), wantS = nr * clamp01((Math.abs(mvS) - 0.45) / 0.35) * (1 - wantB);
  M.kb = (M.kb || 0) + (wantB - (M.kb || 0)) * s; if (M.kb < 0.002 && !wantB) M.kb = 0;
  M.ks = (M.ks || 0) + (wantS - (M.ks || 0)) * s; if (M.ks < 0.002 && !wantS) M.ks = 0;
  // mvS は体の右へ動くほど正（左手は負の側にある。12/13 測った）。M.sr は左へ +1・右へ -1
  if (wantS) M.sr = (M.sr || 0) + ((mvS > 0 ? -1 : 1) - (M.sr || 0)) * Math.min(1, dt * 8);
  if (M.kb > 0 || M.act.walkB) {
    const a = act(h, 'walkB'), v = MOCAP.mk.walkB[0] * 10 || 0.65;
    a.timeScale = Math.max(0.5, Math.min(1.8, sp / v));
    a.setEffectiveWeight(wWalk * M.kb * (1 - M.ka));
  }
  if (M.ks > 0 || M.act.stepL) {
    const aL = act(h, 'stepL'), aR = act(h, 'stepR'), vL = MOCAP.mk.stepL[0] * 10 || 0.6, vR = MOCAP.mk.stepR[0] * 10 || 0.6;
    aL.timeScale = Math.max(0.5, Math.min(1.8, sp / vL)); aR.timeScale = Math.max(0.5, Math.min(1.8, sp / vR));
    const sr = M.sr || 0;
    aL.setEffectiveWeight(wWalk * M.ks * Math.max(0, sr) * (1 - M.ka)); aR.setEffectiveWeight(wWalk * M.ks * Math.max(0, -sr) * (1 - M.ka));
  }
  h.mcDirB = M.kb || 0; h.mcDirS = M.ks || 0;
  OUT.kd = Math.min(1, (M.kb || 0) + (M.ks || 0) * Math.abs(M.sr || 0) + (M.kh || 0));
  // 待つ間（中景の焼きの人 h.vatRig には混ぜない：焼いた待ちの一周と長さが合わない）
  // 武将の見本（u.portrait）は始めから待つ間の混ぜ方にする（録った待ちだけで立たせたり一コマで止めたりすると前へ倒れて見えた）
  // K744 二（12/1 iMac 段0）：録った待ち（wait・shift）は腰を 15cm 落とした構えの立ち方で、当世具足の武将（K705 の体）が床几も無いのに
  //   腰掛けたように膝を曲げて写った（頭 1.35m・侍は 1.51m。docs/status/k744/kbs/busho_*_mae）。武将は K697 の立ち姿（Idle）のまま堂々と立たせる
  // K744 侍（12/1）：抜き身で腰を落として待つ侍（h.readyK）は、録った待ち（体を横へ向ける）を二割五分まで。そのままでは構えの脚の曲げと向きが合わず、膝が交わった
  // 12/27 K413（?sit1227=1）：床几に腰掛ける人は、録った腰掛けて待つ動き（sitStool・人ごとに二つから）を重く混ぜ、立ち待ちは外す
  const stw = SIT1227 && MOCAP.clips.sitStool && !off ? stoolWeight(h, u) : 0;
  M.kst = (M.kst || 0) + (stw - (M.kst || 0)) * s; if (M.kst < 0.002 && !stw) M.kst = 0;
  if (M.kst > 0 || M.sitN) {
    M.sitN = M.sitN || (h.seed >= 0.5 && MOCAP.clips.sitStool2 ? 'sitStool2' : 'sitStool');
    const a = act(h, M.sitN);
    a.setEffectiveWeight(M.kst * 12 * (1 - M.ka));
    if (!M.kst) M.sitN = null;
  }
  const iw = off || u.mounted || h.vatRig || u.uma || (h.k705 || K744KI) && !engaged && K744N ? 0 : engaged ? 0.4 : h.readyK > 0.3 ? 0.25 : 0.85;
  // 12/23 手負いの待ち（Black Powder の Injured）・刀を納めた立ち姿（Rapa の Relaxed）は、戦っていない間も混ぜる
  const iw2 = MC23 && !iw && !off && !u.mounted && !h.vatRig && !u.uma && !u.portrait && !engaged && (M.inm === 'idleR' || /^idleH/.test(M.inm || '')) ? (M.inm === 'idleR' ? 0.5 : 0.7) : iw;
  M.ki += (iw2 - M.ki) * (u.portrait ? 1 : s);
  if (M.ki < 0.002 && !iw2) M.ki = 0;
  // 12/23 斬り合いの間の待ちは得物ごとの買った構えの待ち（刀＝Rapa・槍＝JTW・鉄砲＝Black Powder）。重みの小さい時だけ切り替える
  const hurt = MC23 && !engaged && !u.isPlayer && u.hp > 0 && (u.woundOut || u.hp < u.maxHp * 0.3);
  const wi = (MC23 && (hurt ? one(HIDLE, h) : engaged && WIDLE[w] ? one(WIDLE[w], h) : !engaged && w === 'sword' && MOCAP.clips.idleR ? 'idleR' : MX && !engaged && (w === 'gun' || w === 'bow') && MOCAP.clips[WIDLE[w][0]] ? one(WIDLE[w], h) : null)) || M.idle;   // ?mx=1：鉄砲・弓は向き合っていない間も得物を持った待ちの録り
  if (wi !== M.inm && (M.ki < 0.05 || !M.inm)) { if (M.inm && M.act[M.inm]) M.act[M.inm].setEffectiveWeight(0); M.inm = wi; }
  const inm = M.inm || M.idle;
  const ia = M.ki > 0 || M.act[inm] ? act(h, inm) : null;
  if (ia) {
    ia.setEffectiveWeight(wIdle * M.ki * (1 - M.ka) * (1 - (M.kst || 0)));
  }
  OUT.ki = M.ki; OUT.ka = M.ka; OUT.kw = M.kw; OUT.kf = Math.max(M.kf || 0, M.kh || 0, M.kr || 0);   // OUT.kd は上で入れた
  h.mcAtk = M.one && /^(cut|thrust)/.test(M.one) ? M.ka : 0;
  h.mcHit = M.one && /^stagger/.test(M.one) ? M.ka : 0;
  h.mcKisha = M.one === 'kisha' ? M.ka : 0;
  return OUT;
}
// 斬られて倒れる：army_anim.js が選んだ倒れ方（u.death.mc）を、骨の動き全部で使う（根元の傾きは army_anim.js が同じ録った動きから回す）。
//   戻り値：録った倒れを使っているか（true の間は、作った倒れの骨の形を重ねない）
export function mocapDeath(h, u) {
  const D = u.death, nm = D?.mc;
  if (!nm || !MOCAP.ready || !MOCAP.clips[nm] || h.noMocap) return false;
  const M = h.mc || (h.mc = { act: {}, ki: 0, ka: 0, kw: 0, one: null, idle: h.seed < 0.5 ? 'wait' : 'shift' });
  for (const k in M.act) if (k !== nm) M.act[k].setEffectiveWeight(0);
  M.ki = M.ka = M.kw = 0; h.mcAtk = 0; h.mcHit = 0;
  for (const k of ['idle', 'walk', 'run']) h.act[k].setEffectiveWeight(0);
  const a = act(h, nm);
  a.setEffectiveWeight(1);
  const dur = a.getClip().duration;
  a.time = Math.min(dur * 0.999, D.mcT || 0);
  return true;
}
