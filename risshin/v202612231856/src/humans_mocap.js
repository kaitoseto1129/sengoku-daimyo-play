// 人の処理：録った人の動き（CMU のモーションキャプチャを tools/mocap.mjs でゲームの骨へ付け替えた物）を、骨の入った近くの人の土台の動きへ混ぜる。
//   待つ間：立ったまま重さを移し、周りを見る（wait・shift。人ごとにどちらか・始めの時刻を散らす）
//   刀で斬る：振りかぶり→斬り下ろし→残心（cut・cut2）。槍で突く：踏み込みの腰と脚（thrust）
//   斬る・突くは、ゲームの溜め（u.atk）と振り（u.swing）の時計に、録った動きの「振りかぶり切り」「当たり」のコマを合わせる。
//   腕と得物の握りは今のまま（humans_arms.js が後から決める）。録った動きが受け持つのは腰・背・脚・首。
//   遠い人（h.far）・馬上・倒れた者・中景の待ちの焼き（VAT）には混ぜない（中景の斬り・突きの焼きには入る）。
import * as THREE from 'three';
import { SRC } from './humans_shared.js';
import { assetBytes } from './bin_assets.js';
import { reduceMotion } from './settings.js';
import { MOCAP, decodeMocap } from './mocap_data.js';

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
  pre(MSTY, 'mocap_sty'); pre(KATA, 'mocap_kata'); pre(UEM, 'mocap_ue'); pre(FAB, 'mocap_fab');
  loading = assetBytes('mocap').then(decode).catch((e) => { console.warn('録った動きを読めませんでした', e); })
    // 12/13 後ずさり・横歩きの録った動き（100STYLE・別の箱）。読めなくても前のまま（逆回しと作った送り足）で動く
    .then(() => MSTY && P_['mocap_sty'].then(decode).catch((e) => { console.warn('録った後ろ歩き・横歩きを読めませんでした', e); }))
    // 12/16 刀の型（Rapa Motion「302 Feudal: Katana」・別の箱）。同じ名（cut・cut2・block・block2）で上書き。?kata=0 で前（CMU の swordplay）
    .then(() => KATA && P_['mocap_kata'].then(decode).catch((e) => { console.warn('刀の型を読めませんでした', e); }))
    // 12/18 槍の突き（thrust）・鉄砲（gun）・後ろへの倒れ（dieB・dieBm）を同じ名で上書き
    .then(() => UEM && P_['mocap_ue'].then(decode).catch((e) => { console.warn('槍・鉄砲・倒れの録りを読めませんでした', e); }))
    // 12/20 kaito「骨の形は入った？…買った」：12/19 に Fab で買った倒れ（前・後ろ・横・膝から・投げ出され）を同じ名で上書き・足す。?fab=0 で前
    .then(() => FAB && P_['mocap_fab'].then(decode).catch((e) => { console.warn('買った倒れの録りを読めませんでした', e); }))
    .then(() => { MOCAP.done = true; });   // 全部の箱を読み終えた（crowd_vat.js の倒れの焼きがこれを待つ）
  return loading;
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
// 人ごとの動きの口（初めて要る時に作る。mixer の中で使い回す）
function act(h, name) {
  const M = h.mc;
  let a = M.act[name];
  if (!a) {
    a = M.act[name] = h.mixer.clipAction(MOCAP.clips[name]);
    if (MOCAP.loop[name]) { a.setLoop(THREE.LoopRepeat, Infinity); a.time = h.seed * a.getClip().duration; a.timeScale = 0.9 + h.seed * 0.2; }
    else { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = 0; }
    a.setEffectiveWeight(0); a.play();
  }
  return a;
}
// K1402 二：素の走り（runFlee）の脚の骨の線だけの動き（初めて要る時に一度だけ作る）
const K1402R = typeof location === 'undefined' || !/[?&]k1402r=0/.test(location.search);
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
// 馬上で使う録った動き（上体だけ。脚は rideHuman が鞍へ戻して曲げる）：通過突きの後の引き＞騎射
function mountShot(u) {
  const hk = u.hiki789;
  if (hk && hk.t < hk.dur && MOCAP.clips.hiki) { const p = clamp01(hk.t / hk.dur); return { n: 'hiki', t: p, k: 0.75 * (p < 0.8 ? 1 : (1 - p) / 0.2) }; }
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
  if (K && MOCAP.clips[K.role]) { const p = clamp01(K.t / K.dur); return { n: K.role, t: p, k: 0.92 * clamp01(K.t / 0.18) * (p < 0.94 ? 1 : (1 - p) / 0.06 * 0.6 + 0.4) }; }
  // よろける：当たって崩れる間（受けた時・膝をつく時は除く）
  const ht = u.hit;
  if (ht && ht.res !== 'block' && ht.kind !== 'kneel' && ht.kind !== 'flinch' && ht.t < ht.dur) {
    const p = clamp01(ht.t / Math.max(0.1, ht.dur));
    // 録った stagger は前から押された型。後ろ・横からの当たりで同じ後ずさりをさせない（K-motion 12/11・?mhd=0 で前）
    const fk = MHD && ht.from === 'back' ? 0.15 : MHD && (ht.from === 'left' || ht.from === 'right') ? 0.35 : 1;
    return { n: 'stagger', t: p * 0.75, k: 0.6 * fk * (1 - p * p) };
  }
  // 受ける：受けの火花（guardFlash）が新しく立った時から 0.5 秒
  const gf = u.guardFlash || 0;
  if (gf > (M.gf || 0) + 0.05) M.blkT = 0;
  M.gf = gf;
  if (M.blkT != null) {
    M.blkT += dt;
    const bt = M.blkT, nm = (u.id || 0) % 2 ? 'block' : 'block2', [, hit] = MOCAP.mk[nm];
    if (bt < 0.55) return { n: nm, t: bt < 0.15 ? lerp(0, hit, bt / 0.15) : lerp(hit, 1, (bt - 0.15) / 0.4), k: 0.55 * (bt < 0.4 ? 1 : 1 - (bt - 0.4) / 0.15) };
    M.blkT = null;
  }
  // 斬る・突く
  if (w === 'sword' || w === 'spear') {
    let sn = w === 'spear' ? 'thrust' : (u.swing?.side || 1) > 0 ? 'cut' : 'cut2';
    if (w === 'spear' && u.swing && !(u.swing.kind === 'thrust' || u.swing.kind === 'charge')) sn = null;
    const sp = sn && strikePhase(u, w, sn);
    if (sp) return { n: sn, t: sp.t, k: sp.k * 0.6 };
  }
  // 弓を引く・鉄砲を構えて撃つ（u.atk の溜めの時計に、録った「引き切り・構え切り」から「放つ」までを合わせる）
  const a = u.atk;
  if (a && (a.bow || a.ranged) && (w === 'bow' || w === 'gun') && a.dur > 0) {
    const nm = w === 'bow' ? 'bow' : 'gun', [top, hit] = MOCAP.mk[nm];
    const p = clamp01(1 - Math.max(0, a.t) / a.dur);
    return { n: nm, t: lerp(w === 'bow' ? 0 : top * 0.3, hit, p), k: 0.5 * clamp01(p * 4) };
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
  const mnt = K789B && u.mounted && !noMc && !fallen && !h.far && !reduceMotion() && (u.hiki789 || w === 'bow' && !u.isPlayer);
  const off = noMc || fallen || h.far || u.mounted && !mnt || u.climb || u.downed || u.perch || u.naka || reduceMotion() || (u.isPlayer && (u.fpk || 0) > 0.5);
  const M = h.mc || (h.mc = { act: {}, ki: 0, ka: 0, kw: 0, one: null, idle: h.seed < 0.5 ? 'wait' : 'shift' });
  if (pRun || M.act.runLegsP) {
    M.kp = (M.kp || 0) + (pRun - (M.kp || 0)) * Math.min(1, dt * 6); if (M.kp < 0.002 && !pRun) M.kp = 0;
    const al = actLegs(h);
    al.setEffectiveWeight(wRun * M.kp * 2.3);   // 録った Run（重み wRun）と並べて、脚は七割が素の走り（重みの割り。上体の骨はこの口に無い）
  }
  if (off && !M.ki && !M.ka && !M.kw) return OUT;
  const s = Math.min(1, dt * 6);
  // 一回きりの動き
  const o = off || u.dragging ? null : mnt ? mountShot(u) : oneShot(h, u, w, M, dt);
  if (o) {
    if (M.one && M.one !== o.n && M.act[M.one]) { M.act[M.one].setEffectiveWeight(0); M.ka *= 0.5; }
    M.one = o.n;
    const a = act(h, o.n);
    a.time = Math.min(0.999, o.t) * a.getClip().duration;
  }
  const want = o ? o.k : 0;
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
  // 逃げる（12/11 JPjoy）：崩れて背を向けた兵の駆け足に、録った素の走り（runFlee）を混ぜる。?mflee=0 で前
  const fl = MFLEE && MOCAP.clips.runFlee && !off && !u.mounted && !hold && u.fleeing ? 0.8 : 0;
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
  const iw = off || u.mounted || h.vatRig || u.uma || (h.k705 || K744KI) && !engaged && K744N ? 0 : engaged ? 0.4 : h.readyK > 0.3 ? 0.25 : 0.85;
  M.ki += (iw - M.ki) * (u.portrait ? 1 : s);
  if (M.ki < 0.002 && !iw) M.ki = 0;
  const ia = M.ki > 0 || M.act[M.idle] ? act(h, M.idle) : null;
  if (ia) {
    ia.setEffectiveWeight(wIdle * M.ki * (1 - M.ka));
  }
  OUT.ki = M.ki; OUT.ka = M.ka; OUT.kw = M.kw; OUT.kf = Math.max(M.kf || 0, M.kh || 0);   // OUT.kd は上で入れた
  h.mcAtk = M.one === 'cut' || M.one === 'cut2' || M.one === 'thrust' ? M.ka : 0;
  h.mcHit = M.one === 'stagger' ? M.ka : 0;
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
