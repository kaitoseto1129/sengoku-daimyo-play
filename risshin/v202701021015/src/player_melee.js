// Player の手のうち「攻撃と技（槍・刀の振り・届き・当たり）」（player.js から分けた。中身は同じ。Player.prototype へ戻すのは player.js の終わり）
const K1398 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1398') : /[?&]k1398=0/.test(location.search));
import { spearReach } from './weapon_reality.js';
import { ITEMS } from './state.js';
import { angleDiff, bloodLv } from './units.js';
import { sfx } from './audio.js';
import { gaugeHit } from './k1406_gauge.js';
import { S, reduceMotion } from './settings.js';
import { isTouch } from './touch.js';
import { _meleeResult, _horseBox } from './player.js';
import { bajouReach, bajouHalf, bajouMh } from './bajou1230.js';   // 12/30 馬上の届き・すれ違い・手応え（?bajou=1）
import { feelGain, feelMelee } from './k1228_feel.js';
import { bladeBloodHit, bladeBloodSwing, spearBloodHit, spearBloodSwing, screenEdgeBlood } from './blade_blood.js';
// K357④（kaito 11/17「鉄砲で敵を叩くと死ぬ（鉄砲の殴りが強すぎる）」）：台尻が 11/7 の「刃・槍は足軽を一突き」に巻き込まれ、名の無い兵 21 人が 21 人とも一撃で倒れていた。?k357g=1 で台尻だけ外す（既定は切）
const K357G = typeof location !== 'undefined' && /[?&]k357g=1(&|$)/.test(location.search);
const TRY1 = typeof location !== 'undefined' && /[?&]try=1\b/.test(location.search);
const K1283 = typeof location === 'undefined' || !/[?&]k1283=0(&|$)/.test(location.search);

// ?swordold=1 で 12/15 より前の刀（押した時に当たる・間合い 2m）
const PUSH_RANK_OFF = typeof location !== 'undefined' && /[?&]k1216push=0\b/.test(location.search || '');
const SWORD_OLD = typeof location !== 'undefined' && /[?&]swordold=1\b/.test(location.search || '');

const TSUZUKE = () => globalThis.__k2tsuzuke ?? (typeof location !== 'undefined' && /[?&]k2tsuzuke=1(&|$)/.test(location.search));
export class PlayerMelee {

  // 刀の斬り：一太刀目は袈裟、続けて押せば逆袈裟で切り返し、三つ目は踏み込んだ重い袈裟（押した時に決める。技の名と振りを合わせる）
  nextSlash() { return this.slashK || 'kesa'; }

  // 離した時の分岐順と必要な気力を、操作丸と間合いの印で共有する。
  previewMeleeKind() {
    if (this.weapon !== 'spear' && this.weapon !== 'sword') return '';
    if (this.pending) return this.pending.kind;
    if (this.swingImpact) return this.swingImpact.kind;
    return this.autoMeleeKind();
  }
  // ボタンは一つ。状況と連打の段で技が替わる（kaito 10/26）：
  //   周りに三人以上 → 頭上で回す。連打の三段目 → 叩きつけ。二段目か前の扇に二人以上 → 横の払い。ほかは突き。
  //   近くの兵だけを十分の一秒ごとに数える（予告と実際の技をそろえる）。
  autoMeleeKind() {
    if (this.weapon === 'sword') return this.sta >= 5 ? 'slash' : '';
    if (this.sta < 6) return '';
    const stage = this.comboT > 0 ? this.combo + 1 : 1;
    if (this.mounted || this.jumonji) return stage >= 3 ? 'sweep' : 'thrust';
    const c = this.crowdCount();
    if (c.around >= 3) return 'spin';
    if (stage >= 3) return 'slam';
    if (stage === 2 || c.front >= 2) return 'sweep';
    return 'thrust';
  }
  crowdCount() {
    const C = this._crowdC || (this._crowdC = { at: -9, front: 0, around: 0 });
    const rt = this.rt, u = this.u;
    if (C.at > rt.t - 0.1 && C.at <= rt.t) return C;
    C.at = rt.t; C.around = 0;
    const r = this.meleeReach('spin');
    rt.army.forNear(u.pos.x, u.pos.z, r + 0.4, (o) => {
      if (o.team === u.team || !o.alive || o.gone || o.isStruct || o.noTarget || o.fleeing) return;
      if (Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) <= r + 0.4) C.around++;
    });
    C.front = C.around >= 2 ? rt.army.enemiesInArc(u.pos, u.heading, this.meleeReach('sweep'), this.meleeHalf('sweep'), u.team, true, false, this.meleeFenceClear(this.meleeReach('sweep'))).length : C.around;
    return C;
  }

  updateRangeCue(kind) {
    const u = this.u, army = this.rt.army;
    this.inRange = false; this.rangeCue = ''; this.rangeCueTarget = null;
    if (this.weapon === 'gun' || this.weapon === 'bow') {
      const gun = this.weapon === 'gun', target = this.aimRanged(this.aiming ? gun ? 0.055 : 0.05 : gun ? 0.13 : 0.1, gun ? 70 : 45);
      if (target && !army.hiddenBehind(u, target) && !army.shotBlocked(u, target.pos) && !army.terrainBlocks(u.pos, target.pos)) this.rangeCue = '◇ 射線あり';
      return;
    }
    if (!kind || this.rt.flags?.carry) return;
    const reach = bajouReach(this, kind, this.meleeReach(kind));
    const half = bajouHalf(this, kind, this.meleeHalf(kind));
    const heading = this.mounted ? u.heading + Math.max(-1.2, Math.min(1.2, angleDiff(u.heading, this.yaw))) : u.heading;
    const over = this.weapon === 'spear', fenceClear = this.meleeFenceClear(reach), assist = S.aimAssist || isTouch;
    const lunge = assist ? this.assistStepBase() : 0;
    let turnCandidate = null;
    // 払い・回しは実際の攻撃と同じく味方越しに届く。予告だけ味方で遮らない。
    const stopAtAlly = !(over && (kind === 'sweep' || kind === 'spin'));
    let hits = army.enemiesInArc(u.pos, heading, reach, half, u.team, over, stopAtAlly, fenceClear, this.lock);
    // 初陣・森部の間合いの変化は、実際の向き直り・踏み込みまで含めて届く本人に付ける。
    // 攻撃と同じ選び方にし、横の敵へ向き直す操作を何度も要求しない。
    if ((!!this.rt.def.missionStyle || this.rt.def.inouFeel) && !hits.length && assist && !this.mounted && kind !== 'butt') {
      const target = this.meleeAssistTarget(kind, heading);
      if (target) { this.inRange = true; this.rangeCueTarget = target; }
      return;
    }
    if (!hits.length && assist) turnCandidate = this.assistPick(army.enemiesInArc(u.pos, heading, reach + lunge, isTouch ? Math.max(half + this.D.aim, 1.05) : half + this.D.aim, u.team, over, stopAtAlly, fenceClear, this.lock));
    let turn = turnCandidate;
    if (!hits.length && !turn && assist && (isTouch || this.rt.firstFights)) turn = this.assistPick(army.enemiesInArc(u.pos, heading, reach + lunge * 0.5, Math.PI, u.team, over, stopAtAlly, fenceClear, this.lock));
    if (!hits.length && kind === 'butt') hits = army.enemiesInArc(u.pos, heading + Math.PI, 2.3, 0.8, u.team, false);
    if (hits.length) { this.inRange = true; this.rangeCue = '● 兵に届く'; this.rangeCueTarget = hits[0].u; }
    else if (this.meleeStructTarget(kind, heading)) this.rangeCue = '■ 柵や門に届く';
    else if (turn && Math.abs(angleDiff(heading, Math.atan2(turn.pos.x - u.pos.x, turn.pos.z - u.pos.z))) < 0.15) this.rangeCue = '一歩寄ると届く';
    else if (turn) this.rangeCue = angleDiff(heading, Math.atan2(turn.pos.x - u.pos.x, turn.pos.z - u.pos.z)) > 0 ? '右へ向く →' : '← 左へ向く';
  }
  meleeHalf(kind) {
    if (this.weapon === 'spear' && (kind === 'thrust' || kind === 'charged' || kind === 'hook' || kind === 'slam')) return Math.max(this.rt.world.def.closeCombatAssist ? 0.45 : 0, Math.atan2(0.35, this.meleeReach(kind)));
    return kind === 'kthrust' || kind === 'charged' ? 0.5 : kind === 'slam' ? 0.4 : kind === 'hook' ? 0.55 : kind === 'kara' ? 0.45 : kind === 'nagi' ? 1.15 : kind === 'sweep' ? Math.PI / 3 : kind === 'spin' ? Math.PI : kind === 'slash' ? 0.8 : kind === 'butt' ? 0.7 : 0.62;
  }
  meleeReach(kind) {
    if (this.weapon === 'spear') return spearReach(this.u, kind);
    if (this.rt.world.def.closeCombatAssist && this.weapon === 'sword' && kind === 'slash') return 2.4;
    const extra = ITEMS[this.G.equip.weapon].reach || 0, ride = this.mounted ? 0.7 : 0;
    // 12/15：刀は腕と刃の長さ（手元から切先まで約 1.5m）＋相手の胴の厚み。馬上は鞍の高さと身の乗り出しで 0.6m 伸びる
    if (this.weapon === 'sword' && !SWORD_OLD && (kind === 'slash' || kind === 'nagi' || kind === 'kara')) return (kind === 'slash' ? 1.3 : 1.4) + (this.mounted ? 0.6 : 0);   // 当たりは体の太さ（0.3m）と切先の掛かり（0.35m）を足して測る（units.js enemiesInArc）＝中心から 1.95m
    return kind === 'kthrust' ? 2.3 : kind === 'nagi' || kind === 'kara' ? 2.2 : kind === 'slash' ? 2 : kind === 'butt' ? 1.7 : kind === 'sweep' ? (this.jumonji ? 2.8 + extra : 2.6) + ride : kind === 'spin' ? 2.9 + ride : (kind === 'charged' ? 3.2 : kind === 'slam' || kind === 'hook' ? 3 : 2.9) + extra + ride;
  }
  // 当たりの本体と予告で同じ柵越しの長さを使う。箱は既存の物を使い回す。
  meleeFenceClear(reach) {
    const u = this.u, tip = u.wpn?.userData.tip || 2.2;
    let clear = Math.min(reach, tip);
    const neck = this.mounted && this.horse?.userData.horse?.neck;
    if (neck) {
      neck.updateWorldMatrix(true, true); _horseBox.setFromObject(neck);
      const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
      const nx = fx >= 0 ? _horseBox.max.x : _horseBox.min.x, nz = fz >= 0 ? _horseBox.max.z : _horseBox.min.z;
      clear = Math.min(reach, Math.max(0, (nx - u.pos.x) * fx + (nz - u.pos.z) * fz) + tip);
    }
    return clear;
  }
  // 兵がいない時に打つ柵・門。座標の入れ物は一つだけ使い回す。
  meleeStructTarget(kind, heading) {
    const u = this.u;
    const reach = this.meleeReach(kind);
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const result = this._structTarget || (this._structTarget = { st: null, px: 0, pz: 0 });
    result.st = null; let bd = Infinity;
    for (const st of this.rt.army.structs) {
      if (!st.alive || st.team === u.team || st.maxHp > 1e8) continue;
      let d, px, pz;
      if (st.seg) {
        const ax = st.seg[0], az = st.seg[1], dx = st.seg[2] - ax, dz = st.seg[3] - az, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((u.pos.x - ax) * dx + (u.pos.z - az) * dz) / l2));
        px = ax + dx * t; pz = az + dz * t; d = Math.hypot(px - u.pos.x, pz - u.pos.z);
      } else { px = st.x; pz = st.z; d = Math.hypot(px - u.pos.x, pz - u.pos.z) - (st.r || 1); }
      if (d > reach) continue;
      const dl = Math.hypot(px - u.pos.x, pz - u.pos.z) || 1;
      if (((px - u.pos.x) * fx + (pz - u.pos.z) * fz) / dl < 0.35 && d > 0.6) continue;
      if (d < bd) { bd = d; result.st = st; result.px = px; result.pz = pz; }
    }
    return result.st ? result : null;
  }
  // 照準補助の踏み込み。初めの三戦（稲生・森部・桶狭間）はパソコンでも指と同じ一歩寄り、
  // 「近づいて押しても届かない」を減らす（初めての人の bot 10/28）。
  assistStepBase() { return isTouch || this.rt.def.missionStyle ? 0.9 : 0.35; }
  // 予告と攻撃で、味方・壁・地形を含む同じ判定を使う。入れ物は増やさない。
  meleeAssistTarget(kind, heading) {
    const u = this.u, army = this.rt.army, reach = this.meleeReach(kind), half = this.meleeHalf(kind);
    const clear = this.meleeFenceClear(reach), over = this.weapon === 'spear';
    const stopAtAlly = !(over && (kind === 'sweep' || kind === 'spin'));
    this.meleeAssistStep = this.assistStepBase();
    const wide = isTouch || this.rt.firstFights || this.rt.world.def.closeCombatAssist ? Math.PI : half + this.D.aim;
    let target = this.assistPick(army.enemiesInArc(u.pos, heading, reach + this.meleeAssistStep, wide, u.team, over, stopAtAlly, clear, this.lock));
    if (!target) {
      target = this.assistPick(army.enemiesInArc(u.pos, heading, reach + 1, 0.52, u.team, over, stopAtAlly, clear, this.lock));
      if (target) this.meleeAssistStep = 1;
    }
    return target;
  }
  strike(kind, third, impact = false, assisted = false) {
    // 頭上で回す一撃（spin）は、周りに三人以上いる時だけ autoMeleeKind が選ぶ。
    const u = this.u;
    const army = this.rt.army;
    // 全戦で打ち合いの視点を揺らさない（kaito 11/2 T：カメラは一つの形に固定）
    const steady = true, shakeK = .2;
    if (this.assistImpact && !assisted) return;
    // 押した時に前の一番近い敵を狙いに決め、倒すまでその相手へ向き直る。
    const focus = !impact && !assisted && !this.mounted && this.rt.def.autoTargetCamera && this.weapon !== 'gun' && this.weapon !== 'bow' ? this.pickStrikeTarget() : null;
    // 12/15：刀・槍の届く所にいる少し横の敵へは、補助の設定が無くても体ごと向き直って振る（踏み込みは補助の時だけ）
    if (!impact && !assisted && kind !== 'butt' && kind !== 'spin' && !this.mounted && (S.aimAssist || isTouch || focus || !SWORD_OLD)) {
      const reach = this.meleeReach(kind), half = this.meleeHalf(kind), clear = this.meleeFenceClear(reach), over = this.weapon === 'spear';
      // 刃の前に敵がいれば今まで通りその敵を突く。いない時だけ狙いの相手へ向き直る。
      if (!army.enemiesInArc(u.pos, u.heading, reach, half, u.team, over, !(over && kind === 'sweep'), clear, this.lock).length) {
        // 頭上の届く予告と同じ判定で選ぶ。視点の相手が遠くても、
        // 踏み込める長さを超えて狙わず、近くの届く本人へ振る。
        const pcNoAssist = !(S.aimAssist || isTouch || focus);
        const target = this.meleeAssistTarget(kind, u.heading), stepTo = pcNoAssist ? 0 : this.meleeAssistStep;
        if (target && !(pcNoAssist && Math.hypot(target.pos.x - u.pos.x, target.pos.z - u.pos.z) > reach)) {
          const dx = target.pos.x - u.pos.x, dz = target.pos.z - u.pos.z, d = Math.hypot(dx, dz) || 1, h = Math.atan2(dx, dz);
          this.assist = { h, t: 0.65 };
          const step = Math.max(0, Math.min(stepTo, d - (reach - 0.2)));
          if (step > 0) this.lunge = { x: dx / d * step, z: dz / d * step, t: 0.12 };
          this.assistImpact = { kind, third, h, t: 0.12 }; this.cd = Math.max(this.cd, 0.2);
          return;
        }
      }
    }
    const swKind = kind === 'thrust' || kind === 'charged' ? 'thrust' : kind === 'sweep' ? 'sweep' : kind === 'spin' ? 'spin' : kind === 'slam' ? 'slam' : kind === 'butt' ? 'butt' : kind === 'hook' ? 'hook' : kind === 'kthrust' ? 'tsuki' : kind === 'nagi' ? 'yoko' : kind === 'kara' ? 'kara' : this.nextSlash();
    // 足の押し出しと穂先が伸び切る時に当てる。押した瞬間から振りは始まる。
    const spearThrust = this.weapon === 'spear' && !this.mounted && (kind === 'thrust' || kind === 'charged');
    // 12/15 kaito「刀を振って敵に攻撃しても、刀がそっちに届いている感じがしない」：刀の斬りは押した瞬間に当たりを決め、
    //   刃が相手に届く前に血・よろけが出ていた。刃が体の前を通る時（振りの四割・約 0.09 秒）に当て、空振りは振り抜ける。
//   届く相手が少し横なら、振りながら体ごとその相手へ向く（刃筋が相手の体を通る）
    const swordCut = this.weapon === 'sword' && !SWORD_OLD && (kind === 'slash' || kind === 'nagi' || kind === 'kara');
    if (!impact && (kind === 'sweep' || kind === 'slam' || spearThrust || swordCut)) {
      const swing = this.u.swing = { kind: swKind, t: 0, dur: swordCut ? (kind === 'kara' ? 0.3 : kind === 'nagi' ? 0.28 : 0.22) : spearThrust ? 0.22 : 0.3, at: swordCut ? 0.4 : spearThrust ? 0.5 : kind === 'slam' ? 0.45 : 0.4, dir: this.pendDir || 1, done: false, res: null, target: this.lock || this.aimed, d: 0, side: Math.random() < 0.5 ? -1 : 1 };
      this.swingImpact = { kind, third, swing };
      if (swordCut && !this.mounted) {
        const r = this.meleeReach(kind), f = army.enemiesInArc(u.pos, u.heading, r, this.meleeHalf(kind), u.team, false, true, this.meleeFenceClear(r), this.lock)[0];
        if (f) { const h = Math.atan2(f.u.pos.x - u.pos.x, f.u.pos.z - u.pos.z); if (Math.abs(angleDiff(u.heading, h)) > 0.12) this.assist = { h, t: swing.dur * swing.at + 0.05 }; }
      }
      return;
    }
    if (kind === 'slash') this.slashN++;
    if (this.weapon === 'sword') bladeBloodSwing(this);   // K682 要件書12：振るたびに刃の血が少し落ちる
    else if (this.weapon === 'spear') spearBloodSwing(this);
    const reachExtra = ITEMS[this.G.equip.weapon].reach || 0;
    u.strikeT = 0.2;
    // 馬上では体をひねって、見ている方を突く。駆けているほど重い
    let heading = this.mounted ? u.heading + Math.max(-1.2, Math.min(1.2, angleDiff(u.heading, this.yaw))) : u.heading;
    const ride = this.mounted ? 0.7 : 0;
    const rush = this.mounted ? 1 + Math.min(0.9, Math.abs(this.hspd) / 11 * 0.9) : 1;
    let lastArc = null;   // 城下で人へ斬りかかれるように：当たりが無かった時、同じ間合いで町の人を探す（arc.civScan）
    const arc = (reach, half, n) => {
      reach = bajouReach(this, kind, this.meleeReach(kind)); half = bajouHalf(this, kind, this.meleeHalf(kind));
      lastArc = { reach, half };
      const over = this.weapon === 'spear';   // 槍は柵越しに突ける
      // 柵越しに届く間合い：馬上は馬の図体（馬の胴の長さ分、柵の手前で止まる）だけ柵に近寄れないので、その分だけ広げる
      // 馬の首の実寸と穂先までの長さで測る。技の届く長さを超えて柵を抜けない。
      const fenceClear = this.meleeFenceClear(reach);
      // 味方の騎馬も、的を絞って（this.lock）選んだ時だけ混ぜる（自分の馬・味方の馬も討てるように。kaito 10/1）
      const sweep = this.weapon === 'spear' && (kind === 'sweep' || kind === 'spin');
      const h = army.enemiesInArc(u.pos, heading, reach, half, u.team, over, !sweep, fenceClear, this.lock);
      return sweep ? h.slice(0, n) : h.slice(0, 1); // 横払い・回しは扇（回しは周り）の中の敵へ一度ずつ当てる。
    };
    let hits, dmg;
    if (kind === 'thrust') { hits = arc(2.9 + reachExtra + ride, 0.62, this.mounted && this.hspd > 8 ? 2 : 1); dmg = this.spearDmg() * (third ? 1.3 : 1) * rush; }
    else if (kind === 'charged') { hits = arc(3.2 + reachExtra + ride, 0.5, 1); dmg = this.spearDmg() * 2 * rush; }
    else if (kind === 'kthrust') { hits = arc(2.3, 0.5, 1); dmg = 17 * (1 + 0.06 * (this.G.stats.spear - 1)); }
    // 十文字槍の薙ぎ：鎌刃が横へ張り出す分、深く斬る
    else if (kind === 'sweep' && this.jumonji) { hits = arc(2.8 + reachExtra + ride, 1.0, 2); dmg = this.spearDmg() * 1.0 * rush; }
    else if (kind === 'sweep') { hits = arc(2.6 + ride, 1.1, this.mounted ? 5 : 6); dmg = this.spearDmg() * 0.62 * rush; }
    // 十文字槍の引き倒し：突き出して鎌刃を相手の首・膝裏へ掛け、手前へ引く。傷は浅いが、相手は倒れてしばらく起きられない
    else if (kind === 'hook') { hits = arc(3.0 + reachExtra + ride, 0.55, 1); dmg = this.spearDmg() * 0.55; }
    // 叩き下ろし：柄のしなりで上から打つ。狭く重く、兜の上から効く
    else if (kind === 'slam') { hits = arc(3.0 + reachExtra + ride, 0.4, 1); dmg = this.spearDmg() * 1.35 * rush; }
    // 石突き：懐に入った敵を柄の尻で突き放す（軽いが、相手を押し退けてよろめかせる）
    // 後ろへ柄を突き出すので、背後に寄った敵も打つ
    else if (kind === 'butt') {
      hits = arc(1.7, 0.7, 1);
      if (!hits.length) hits = army.enemiesInArc(u.pos, heading + Math.PI, 2.3, 0.8, u.team, false).slice(0, 1);
      dmg = this.weapon === 'gun' ? 8.5 * (1 + 0.06 * (this.G.stats.spear - 1)) : this.spearDmg() * 0.45;   // K357④ 台尻：刀より軽く、当たった相手はよろける（名の無い兵の倒れ方は全戦の K1393 のまま）
    }
    // 刀の横薙ぎ：体をひねって横一文字に。最初の一人で止まる
    else if (kind === 'nagi') { hits = arc(2.2, 1.15, 3); dmg = 15 * (1 + 0.06 * (this.G.stats.spear - 1)); }
    // 刀の真っ向斬り：上段から頭へまっすぐ。狭く重い
    else if (kind === 'kara') { hits = arc(2.2, 0.45, 1); dmg = 34 * (1 + 0.06 * (this.G.stats.spear - 1)); }
    // 振り回し：頭上で槍を回し、ぐるりと四方の敵を払う
    else if (kind === 'spin') { hits = arc(2.9 + ride, Math.PI, 8); dmg = this.spearDmg() * 0.55 * rush; }
    else { hits = arc(2.0, 0.8, 2); dmg = 19 * (1 + 0.06 * (this.G.stats.spear - 1)) * (third ? 1.45 : 1); }
    // K254：携帯の刀の速さで重さを替え（0.85〜1.3 倍）、当たれば携帯を震わせる
    if (this.phonePow) { dmg *= this.phonePow; this.phonePow = 0; }
    if (hits.length && window.__swordBuzz) window.__swordBuzz(hits.length);
    // 振りの記録（穂先・刃がどこで止まったかを見せる）
    // 薙ぎ（長柄の叩き）は重い柄を振り回すので、突きより長く（0.42 秒）
    const dir = (this.pendDir || 1);
    if (!impact) u.swing = { kind: swKind, t: 0, dur: kind === 'spin' ? 0.9 : kind === 'hook' ? 0.46 : kind === 'sweep' || kind === 'slam' ? 0.42 : kind === 'kara' ? 0.3 : kind === 'nagi' ? 0.28 : kind === 'thrust' ? 0.18 : 0.22, at: kind === 'slam' ? 0.67 : 0, dir, rear: kind === 'butt' && hits[0] && ((hits[0].u.pos.x - u.pos.x) * Math.sin(heading) + (hits[0].u.pos.z - u.pos.z) * Math.cos(heading)) < 0,  done: true, res: null, target: hits[0] ? hits[0].u : null, d: hits[0] ? hits[0].d : 0, side: 1 };
    // 討死の知らせで戦が終わると u.swing は消える。当たった振りの記録は手応えまで保つ。
    const swing = u.swing;
    if (impact) { if (!swing) return; swing.done = true; swing.target = hits[0]?.u || null; swing.d = hits[0]?.d || 0; }
    const counter = this.counterT > 0 && hits.length > 0;
    if (counter) { this.counterT = 0; this.rt.hud.flash(this.counterPerfect ? '見切りの反撃' : '反撃', 'gold'); }
    // 槍の癖：味方と肩を並べる密集では強く、懐に入られると弱い
    const spearKind = kind === 'thrust' || kind === 'charged' || kind === 'sweep' || kind === 'slam' || kind === 'butt' || kind === 'spin' || kind === 'hook';
    let crowd = 0;
    if (spearKind) army.forNear(u.pos.x, u.pos.z, 3.5, (o) => { if (o !== u && o.alive && o.team === u.team && !o.isStruct) crowd++; });
    for (const h of hits) {
      // 構えている敵には通りにくい、背後からは通りやすい
      let m = 0.9 + Math.random() * 0.2;
      const t = h.u;
      const dx = u.pos.x - t.pos.x, dz = u.pos.z - t.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      const facing = (dx * Math.sin(t.heading) + dz * Math.cos(t.heading)) / d;
      if (facing < -0.2) m *= 1.3;
      if (t.atk) m *= 1.15;
      if (t.stagger > 0.5) m *= 1.25;
      if (counter) m *= 1.6;
      if (spearKind && crowd >= 3) m *= 1.1;
      if (spearKind && d < 1.15 && !this.mounted && this.weapon !== 'gun') {
        m *= ITEMS[this.G.equip.weapon].close ?? 0.6;
        this.rt.hint('tooClose');
      }
      this.rt.onPlayerHit(t);
      if (third && (kind === 'thrust' || kind === 'slam') && h === hits[0]) { this.rt.stats.thirds++; this.rt.tutMark('combo'); }
      if (kind === 'thrust' || kind === 'sweep' || kind === 'slam' || kind === 'spin') this.rt.tutMark('thrust');
      if (kind === 'charged') this.rt.tutMark('charged');
      if (kind === 'sweep') this.rt.tutMark('sweep');
      // 技と敵の構えのかみ合い：
      //   槍衾（穂先を揃えた隊）の正面へ突いても穂先に弾かれて通りにくい。払い・叩き下ろし・振り回しは槍の列を崩して深く入り、相手をよろめかせる
      const yariFront = t.group && t.group.formation === 'yari' && facing > 0.3;
      if (yariFront) {
        if (kind === 'thrust' || kind === 'charged' || kind === 'kthrust') { m *= 0.6; }
        else if (kind === 'sweep' || kind === 'slam' || kind === 'spin') { m *= 1.3; t.stagger = Math.max(t.stagger || 0, 0.7); }
      }
      // 薙ぎ・溜め突き・反撃・背後からの一撃は、敵の構えでは防げない。石突きは構えごと押し退ける。
      // 叩き下ろし・上段の斬り下ろしは受けられても構えを崩す（次の一撃が通る）
      const wk = { thrust: 'thrust', charged: 'thrust', sweep: 'sweep', spin: 'sweep', slam: 'slam', butt: 'butt', hook: 'thrust', kthrust: 'tsuki', kara: 'slam', nagi: 'yoko' }[kind] || swKind;
      const result = h === hits[0] ? swing : _meleeResult;
      result.res = null;
      const hpBefore = t.hp;
      army._k708R = (army._k708R || 0) + 1; try { army.damage(t, dmg * m, u, { kind: wk, gunButt: K357G && kind === 'butt' && this.weapon === 'gun', out: result, selectedAlly: this.lock === t && t.team === u.team, pierce: kind === 'sweep' || kind === 'hook' || kind === 'charged' || kind === 'kara' || kind === 'butt' || kind === 'spin' || counter || facing < -0.2, guardBreak: kind === 'slam' || kind === 'kara' || kind === 'hook' }); } finally { army._k708R--; }   // K708：本人の本物の刃
      h.res = result.res;
      // 11/18 K364：使い回しの入れ物（モジュールに一つ）に当たった馬を残さない。馬→兵→戦と、終わった戦がまるごと記憶に残った
      if (result === _meleeResult) _meleeResult.horse = null;
      h.hurt = t.hp < hpBefore;
      if (kind === 'butt' && this.weapon === 'gun' && t.alive && h.hurt && !t.isStruct) t.stagger = Math.max(t.stagger || 0, 1);   // K357④
      h.killed = hpBefore > 0 && !t.alive;
      if (h.hurt && !t.isPlayer) gaugeHit(this.rt, t, h.killed);   // K1406 倒すまでの命の棒
      // 11/11 テスター（金ヶ崎・忍城）「いくら突いても命の減らない敵兵」：名の無い敵兵へ届いた一撃が十秒（五度以上）続けて命を減らさなければ、討ち取った扱いにする（ux.md の E）
      if (t.alive && !t.isStruct && !t.isPlayer && t.team !== u.team && !t.name && !t.mustLive && !t.isTaisho && !t.isCourier && !t.civ &&
        t.type !== 'dummy' && t.type !== 'porter' && h.res && h.res !== 'miss') {
        if (h.hurt) t._noHurtT = 0;
        else {
          if (!t._noHurtT || army.time - t._noHurtLast > 6) { t._noHurtT = army.time; t._noHurtN = 0; }
          t._noHurtN++; t._noHurtLast = army.time;
          if (army.time - t._noHurtT >= 10 && t._noHurtN >= 5) { t.invuln = false; t.campProtected = false; t.hp = 0; army._k708R = (army._k708R || 0) + 1; try { army.kill(t, u); } finally { army._k708R--; } h.killed = !t.alive; }
        }
      }
      // 突きは後ろへ小さく、払いは横へ、叩きは足を止める。大きなよろけの連続は避ける
      if (spearKind && (!this.mounted || kind === 'sweep') && t.alive && !t.isStruct && !t.isPlayer && !t.mounted && t.team !== u.team && (h.res === 'hit' || h.res === 'armor' || (kind === 'slam' && h.res === 'block'))) {
        const sweepSoldier = kind === 'sweep' && t.type !== 'busho' && !t.isOfficer && !t.isTaisho && !t.name && !t.invuln;
        const fresh = sweepSoldier || !(t.spearStagT > army.time - 1.2);
        const solid = h.res === 'hit' || kind === 'slam' || sweepSoldier;
        const stagger = sweepSoldier ? 0.75 : !solid ? 0.12 : kind === 'slam' ? 0.75 : kind === 'sweep' ? 0.4 : kind === 'charged' || third || counter ? 0.55 : 0.18;
        if (fresh) {
          t.spearStagT = army.time;
          t.stagger = Math.max(t.stagger || 0, stagger);
          if (kind === 'slam' || sweepSoldier) { t.atk = null; t.swing = null; t.guarding = 0; t.cd = Math.max(t.cd || 0, 0.8); }
          if (t.push && (kind === 'thrust' || kind === 'charged' || kind === 'sweep' || kind === 'slam')) {
            // 12/16 Kaito（『3Dゲームをおもしろくする技術』1.16「退く距離」）：雑兵は大きく、侍・武将・名のある者は小さく退く（手応えの格の差）。?k1216push=0 で前
            const rankK = PUSH_RANK_OFF ? 1 : t.type === 'busho' || t.isOfficer || t.isTaisho || t.name || t.type === 'samurai' ? 0.55 : 1.2;
            const force = (!solid ? 0.15 : kind === 'sweep' ? 1.1 : kind === 'slam' ? 0.65 : kind === 'charged' ? 1 : 0.35) * rankK;
            t.push.x += (kind === 'sweep' ? Math.cos(heading) * dir : -dx / d) * force;
            t.push.z += (kind === 'sweep' ? -Math.sin(heading) * dir : -dz / d) * force;
          }
        }
      }
      if (kind === 'hook' && t.alive) this.hookDown(t);
      if (h === hits[0] && swing.res && swing.res !== 'miss' && this.weapon === 'spear') { const F = u.wpn && u.wpn.userData.flex; if (F) F.vel += (swing.res === 'hit' ? 1.6 : 3) * F.G.sp.bend; }
      if (kind === 'sweep' && this.jumonji && t.alive) t.stagger = Math.max(t.stagger || 0, 0.7);
      if (t.alive && t.atk && kind !== 'sweep' && t.lastStagT === army.time && Math.random() < 0.35) { t.atk = null; t.cd = 0.8; }
    }
    // 結果は当たりの判定後に渡す。振り始めを命中として知らせない。
    this.rt.def.meleeResult?.(this.rt, hits[0]?.u || null, hits[0]?.res || 'miss');
    // 城下で町の人へ斬りかかった時（rt.civScan が有る場所＝城下でだけ）：敵は居なくても人はいる
    let civHit = null;
    if (!hits.length && this.rt.civScan && lastArc) {
      const cv = this.rt.civScan(u.pos, heading, lastArc.reach, lastArc.half);
      if (cv && cv.length) civHit = cv[0];
    }
    if (civHit) { this.rt.civStrike(civHit.u, dmg); }
    // 兵に当たらなかった時は、目の前の敵の柵・逆茂木・竹束・陣幕・盾を打つ（味方の柵は打たない）。
    //   門や城の塀のような太い物は、槍・刀では少ししか減らない（掛矢の門破りの方が効く）
    if (!hits.length && !civHit) {
      const end = this._bladeEnd || (this._bladeEnd = { x: 0, y: 0, z: 0 });
      end.x = u.pos.x + Math.sin(heading) * this.meleeReach(kind); end.z = u.pos.z + Math.cos(heading) * this.meleeReach(kind); end.y = u.pos.y;
      if (army.wallBetween(u.pos, u.team, end, this.weapon === 'spear', this.meleeFenceClear(this.meleeReach(kind))) && !(this.bladeWallTipT > this.rt.t)) {
        this.bladeWallTipT = this.rt.t + 8; sfx('thud', 0.5); this.rt.hud.flash('壁に遮られ、刃が通らない', 'dim');
      }
      const fx = Math.sin(heading), fz = Math.cos(heading);
      const best = this.meleeStructTarget(kind, heading);
      if (best) {
        const st = best.st, thick = /門|塀|城|櫓|石垣/.test(st.name || '') || (st.maxHp || 0) >= 1200;
        const amt = dmg * (kind === 'charged' ? 1.4 : 1) * (thick ? 0.15 : 1.1);
        army.damage(st, amt, u, { kind: swKind, out: swing });
        const y = this.rt.world.heightAt(best.px, best.pz) + 1.0;
        army.burst(best.px, y, best.pz, thick ? 3 : 7, 'wood', -fx * 0.6, -fz * 0.6);
        sfx(thick ? 'thud' : 'crack', thick ? 0.9 : 1.1); sfx('wood', 0.7);
        if (!reduceMotion()) this.rt.game.hitstop = Math.min(0.07, Math.max(this.rt.game.hitstop || 0, thick ? 0.06 : 0.05));
        this.addShake((thick ? 0.08 : 0.05) * shakeK);
        if (thick && !this.thickHint) { this.thickHint = true; this.rt.hud.flash(`太い門や塀は、${this.weapon === 'sword' ? '刀' : '槍'}では少ししか傷まない`, 'dim'); }
      } else if (kind !== 'spin' && kind !== 'butt') {
        swing.res = 'miss';
        // 空を切った：重い得物に体が持っていかれ、戻りが遅れる（当たった時との差をはっきり）。溜めた大技ほど大きく泳ぐ
        const big = kind === 'charged' || kind === 'slam' || kind === 'kara' || kind === 'sweep';
        this.cd += big ? 0.22 : 0.1;
        if (!this.mounted && !(this.lunge && this.lunge.t > 0)) { const st = big ? 0.3 : 0.15; this.lunge = { x: Math.sin(heading) * st, z: Math.cos(heading) * st, t: 0.12 }; }
        if (!steady && !reduceMotion() && S.shake) this.recoilPitch(big ? 0.012 : 0.005);
      }
    }
    if (hits.some(h => h.res === 'hit' || h.res === 'armor' || h.res === 'block')) {
      // 槍は技ごとの短い止めと音。受けられた突きを命中のよろけに混ぜない
      const heavy = kind === 'charged' || kind === 'slam' || kind === 'kara' || kind === 'hook' || (kind === 'thrust' && third) || (kind === 'slash' && third) || counter;
      const spearFeel = spearKind && !this.mounted;
      const blocked = !hits.some(h => h.hurt) && swing.res === 'block' && kind !== 'slam' && kind !== 'kara' && kind !== 'hook';
      if (this.rt.def.meleeHitFeedback && (swing.res === 'block' || swing.res === 'hit' || swing.res === 'armor'))
        this.rt.hud.hitMarker(swing.res === 'block');
      const killed = hits.some(h => h.killed);
      const wide = kind === 'sweep' || kind === 'spin';
      const blade = kind === 'slash' || kind === 'kthrust';
      // 普通の当たり四十ミリ秒、払い五十、重い一撃六十、討ち取りだけ七十。
      const stop = killed ? 0.07 : blocked ? 0.04 : heavy ? 0.06 : wide ? 0.05 : 0.04;
      if (!reduceMotion()) this.rt.game.hitstop = Math.min(0.07, Math.max(this.rt.game.hitstop || 0, stop));
      // K1398（kaito 12/23「前より斬って倒した感がない」）：討ち取った一打は、止めを長く（0.12 秒）・一瞬だけ時を緩め・画面を強く揺らし・血を多めに。?k1398=0 で前
      if (K1398 && killed && !reduceMotion()) {
        // 12/25：止めは main.js の頭打ち（0.07）を hitCap で越える。緩みは止めが明けてから効くよう止めの分を足す（前は半分が止めの間に過ぎた）。
        //   続けざまの討ち取り（0.8 秒内）は短い止めだけにして、戦を何度も止めない。二人で遊ぶ時は緩みを延ばさない
        const G = this.rt.game, chain = army.time - (this.killFeelT ?? -9) < 0.8, hold = chain ? 0.08 : 0.12;
        this.killFeelT = army.time; this.killKickT = performance.now() / 1000 + hold; this.killKickS = dir;
        G.hitCap = Math.max(G.hitCap || 0, hold); G.hitstop = Math.max(G.hitstop || 0, hold);
        if (!chain) G.slowmo = Math.max(G.slowmo || 0, this.rt.net ? 0.22 : hold + 0.2);
        this.shake = Math.max(this.shake || 0, 0.55);
      } else if (K1398 && !blocked && hits.some((h) => h.hurt) && !reduceMotion()) this.shake = Math.max(this.shake || 0, 0.22);
      // 12/20 遊んだ人の声 P36：倒した時の手応えが弱い。討ち取りは一番強く震わせ、重い打ちの音を重ねる（K1283 の時は討ち取りの震えと音を下で別に出す）
      if (this.rt.game.haptic && !(K1283 && killed)) this.rt.game.haptic(killed || heavy ? 'heavy' : 'hit', killed ? 1 : Math.min(1, (K1398 ? 0.75 : K1283 ? 0.6 : 0.45) + stop * 5));
      if (killed && !K1283) sfx('thud', 0.95);
      if (spearFeel) sfx(blocked ? 'kin' : kind === 'sweep' || kind === 'butt' || kind === 'spin' ? 'wood' : heavy ? 'thud' : swing.res === 'armor' ? 'kin' : 'hit', blocked ? 0.65 : kind === 'slam' ? 0.9 : 0.8);
      // K782 受入6（?try=1）：突きが入ったら、抜く音を続ける（弾かれた時・外れた時は鳴らさない）
      if (TRY1 && spearFeel && !blocked && (kind === 'thrust' || kind === 'charged')) sfx('yariPull', 0.9);
      if (hits.some(h => h.hurt)) sfx('playerCut', (killed ? (K1283 ? 1.5 : 1.1) : heavy ? (K1283 ? 1.2 : 1) : (K1283 ? 1 : 0.85)) * feelGain(this));
      // K1283（kaito 12/21「倒した時の音が大きければ倒した感が感じられ、バイブをつけて振動でも楽しめる要素を」）：討ち取った一打は、斬る音を大きくし、
      //   体が地に倒れる重い音を重ね、携帯は二段の強い震え（'kill'）。?k1283=0 で前
      if (K1283 && killed) { if (K1398) sfx('playerKill', 1); else sfx('thud', 1.1); if (this.rt.game.haptic) this.rt.game.haptic('kill', 1); }
      // 11/12 MB二（台帳 K029「攻撃できない敵がいる」）：討てない将（invuln）への刀の一撃は何も鳴らず「当たっていない」に見えた。鎧に弾かれた金物の音で「当たったが通らない」と分からせる（槍は上で鳴らしている）
      else if (!spearFeel && swing.res === 'armor') sfx('kin', 0.7);
      else if (heavy) { sfx('thud', 0.7); if (counter || kind === 'charged') this.rt.game.slowmo = Math.max(this.rt.game.slowmo || 0, counter && this.counterPerfect ? 0.4 : 0.18); }
      if (counter) this.counterPerfect = false;
      if (kind === 'slash') { sfx('slash', 0.6); if (!steady && !this.camFixed && !reduceMotion()) this.yaw += (this.slashN % 2 ? 1 : -1) * 0.012; }
      else if ((kind === 'thrust' || kind === 'charged') && !steady && !reduceMotion()) this.recoilPitch(0.006);   // 穂先が入る時、前へわずかに引かれる
      // 薙ぎが当たると、重い柄が体に食い込む手応え：少し長い止めと、下へ沈む揺れ
      if (kind === 'sweep') { this.addShake(0.08 * shakeK); if (!steady && !reduceMotion()) this.recoilPitch(0.015); }
      if (hits.some((h) => h.u.type === 'samurai' || h.u.type === 'busho' || h.u.type === 'cavalry')) sfx('clank', heavy ? 1.3 : 0.9);
      // 一打につき最大十八粒。既存の形・材質・配列の枠を使い回す。
      let burstBudget = 18;
      let hurtCount = 0;
      for (const h of hits) {
        if (h.res !== 'hit' && h.res !== 'armor' && h.res !== 'block') continue;
        const t = h.u;
        if (t.isStruct || !t.pos) continue;
        const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z, dl = Math.hypot(dx, dz) || 1;
        const nx = dx / dl, nz = dz / dl, x = t.pos.x - nx * 0.2, z = t.pos.z - nz * 0.2;
        if (h.hurt) {
          hurtCount++;
          if (t.alive && !t.isPlayer && !t.mounted) {
            t.flinchT = Math.max(t.flinchT || 0, heavy || wide ? 0.3 : 0.24);
            t.stagger = Math.max(t.stagger || 0, wide ? 0.55 : heavy ? 0.65 : 0.28);
            const force = wide ? 3.2 : kind === 'butt' ? 2.4 : heavy ? 1.8 : 1.1;
            if (t.push) { t.push.x += nx * force; t.push.z += nz * force; }
            // 足の踏み直しも既存の傷の記録へ入れ、柵・崖への押し出しを防ぐ。
            if (t.hit && (wide || heavy)) {
              t.hit.stepX = nx * (wide ? 0.65 : 0.35);
              t.hit.stepZ = nz * (wide ? 0.65 : 0.35);
              t.hit.step = 0;
            }
          }
        }
        if (burstBudget < 6) continue;
        burstBudget -= 6;
        const y = army.partY(t, t.hit?.part || t.lastHit?.part || 'body');
        // 傷口の血、足元の土（金具なら小さな火花）。血を消す設定や稽古では土だけ。
        // 火花は刃と刃・金具に当たった時だけ。肉を斬った時は血と土だけ。
        if (h.res === 'armor' || h.res === 'block') army.spark(x, y, z, 2, nx * 0.15, nz * 0.15);
        if (h.hurt) {
          const blood = bloodLv() && !army.hideBlood && t.type !== 'dummy' && t.maxHp <= 9000;
          // 血しぶきは見える量に（kaito 11/2 V「斬った時の血をもっと」）：深手・討ち取りほど多く
          army.burst(x, y, z, blood ? bloodLv() * (h.killed ? 10 : heavy ? 8 : 6) : 2, blood ? 'blood' : 'dust', nx, nz, t.pos.y, true);
          // K1398：血の粒を六割に絞った（12/21 K1265）後、倒した一打の血も一緒に弱くなった。本人が討ち取った一打だけ、刃の抜ける向きへ一筋足す（粒の枠は使い回し＝描く回数は同じ。色と粒の大きさは K1265 のまま）
          if (K1398 && blood && h.killed && h.res === 'hit') {
            const cut = this.weapon === 'sword' || kind === 'sweep', sd = cut ? (kind === 'slash' && this.slashN % 2 ? -1 : 1) * 1.1 : 0;
            army.killSpray = true; army.burst(x, y + 0.08, z, cut ? 16 : 10, 'blood', nx * 1.5 + nz * sd, nz * 1.5 - nx * sd, t.pos.y, true); army.killSpray = false;
            army.hitFxT = Math.min(army.hitFxT || 0, 0.05);   // 当たりの白い光は止めの間に残さず、血と崩れる体を見せる
          }
          if (blood && h.res === 'hit' && (h.killed || heavy) && (kind === 'slash' || kind === 'kthrust')) { bladeBloodHit(this, !!h.killed); if (kind === 'slash') screenEdgeBlood(this, x, y, z, reduceMotion()); }   // K682 要件書12：肉を深く斬った刀にだけ血が残る（甲冑・打撃は無し）
          if (blood && h.res === 'hit' && this.weapon === 'spear' && (kind === 'thrust' || kind === 'charged')) spearBloodHit(this, !!h.killed, heavy);   // K682 要件書12：肉を突いた槍は穂先と柄の根元へ少し
          army.burst(t.pos.x, t.pos.y + 0.08, t.pos.z, 2, 'dust', nx, nz, t.pos.y, true);
        }
      }
      this.addShake((killed ? 0.16 : heavy ? 0.12 : wide ? 0.09 : 0.06) * shakeK);
      if (hurtCount >= 2) this.addShake(Math.min(0.06, hurtCount * 0.015) * shakeK);
      // 馬上の一撃は馬の勢いが乗って重い：長めに止まり、低い音、突かれた者は馬の進む向きへ大きく突き飛ばされ、腕に返る衝撃で馬が少し落ちる
      const mh = bajouMh(this, this.mounted ? Math.min(1, Math.abs(this.hspd) / 10) : 0);
      if (mh > 0.3 && (kind === 'thrust' || kind === 'charged' || kind === 'sweep' || kind === 'slash')) {
        if (!reduceMotion()) this.rt.game.hitstop = Math.min(0.07, Math.max(this.rt.game.hitstop || 0, 0.06));
        sfx('thud', 0.5 + 0.5 * mh);
        this.addShake((0.06 + 0.08 * mh) * shakeK);
        if (!steady && !this.camFixed && !reduceMotion()) { this.fovKick = Math.min(this.fovKick || 0, -1.5 * mh); this.pitch -= 0.012 * mh; }
        const fx = Math.sin(this.u.heading), fz = Math.cos(this.u.heading);
        for (const h of hits) if (h.u.alive && h.u.push && !h.u.isStruct) { h.u.push.x += fx * 4 * mh; h.u.push.z += fz * 4 * mh; h.u.stagger = Math.max(h.u.stagger || 0, 1.0); }
        this.hspd *= 1 - 0.08 * mh;
      }
      // 構えの上から受けられた：得物が弾かれて腕が浮き、半歩押し戻されて次の一手が遅れる（崩す技は別）
      if (blocked) {
        this.cd += 0.18;
        if (!reduceMotion()) this.rt.game.hitstop = Math.min(0.07, Math.max(this.rt.game.hitstop || 0, 0.04));
        if (!this.mounted) this.lunge = { x: -Math.sin(heading) * 0.22, z: -Math.cos(heading) * 0.22, t: 0.12 };
        this.addShake(0.05 * shakeK);
      }
      // 当たった刹那、目線が相手へわずかに吸い寄せられて戻る（重いほど深く。首の振られ＝camPush とは別）
      else if (!steady && !reduceMotion() && S.shake) this.camLean = { x: Math.sin(heading), z: Math.cos(heading), k: heavy ? 0.32 : blade ? 0.16 : 0.12, t: 0, dur: heavy ? 0.34 : 0.22 };
      if (hits.some((h) => h.res === 'hit' || h.res === 'armor')) {
        this.hitChain = (this.hitChain || 0) + 1; this.comboHitT = 1.6;
        if (this.hitChain >= 2) this.rt.hud.combo(this.hitChain);
      }
      feelMelee(this, hits, blocked);   /* K1729 手応えの口（?k1228feel=1 の時だけ効く） */
    }
  }

  // 鎌で引き倒す：相手を手前へ引き寄せ、足を払って倒す（2 秒ほど起きられない）。騎馬武者は馬から引き落とす（空馬が残る）
  hookDown(t) {
    const u = this.u, army = this.rt.army;
    const dx = u.pos.x - t.pos.x, dz = u.pos.z - t.pos.z, d = Math.hypot(dx, dz) || 1;
    t.atk = null; t.swing = null; t.cd = Math.max(t.cd || 0, 1.2);
    if (t.isPlayer || t.type === 'dummy') return;
    if (t.mounted) {
      // 騎馬武者：鎌を乗り手に掛けて鞍から引き落とす。乗り手は地に倒れ、馬は空馬になって残る
      if (t.horse && army.pullOff) { army.pullOff(t, u); this.rt.hud.flash('鎌を掛けて馬から引き落とした', 'gold'); return; }
      t.stagger = Math.max(t.stagger || 0, 1.3); t.charging = false;
      this.rt.hud.flash('鎌を鞍に掛けて引き崩した', 'gold');
      return;
    }
    // 引き寄せ：半歩ほど手前へ（押し合いの力で滑らかに）
    if (t.push && d > 1.4) { t.push.x += dx / d * 1.8; t.push.z += dz / d * 1.8; }
    t.hit = { kind: 'kneel', t: 0, dur: 2.2, from: 'front', side: Math.random() < 0.5 ? 1 : -1, part: 'leg', res: 'hit', heavy: true, wkind: 'hook', tumble: true };
    t.lastHit = t.hit; t.lastKneelT = army.time;
    t.stagger = Math.max(t.stagger || 0, 1.9);
    army.burst(t.pos.x, t.pos.y + 0.1, t.pos.z, 5, 'dust', -dx / d, -dz / d);
    sfx('thud', 0.8);
    if (!this.hookSaid) { this.hookSaid = true; this.rt.hud.flash('引き倒した。倒れた者は受けられない', 'gold'); }
  }

  // 1/02 kaito2 T3（?k2tsuzuke=1・既定は切・紙 docs/specs/k2_tsuzuke_0102.md）：崩れた組への「ついて来い」「集まれ」と鼓舞。
  //   本当に崩れた兵は背を向ける時に得物を捨てる。共通の戻し手（army_groups.js rallySquad）は得物の無い者を拾わないので、号令を出しても誰も戻らなかった。
  //   声の届く 40m 内の者だけ、脇差を抜かせて本人の後ろへ戻す。一組に 25 秒に一度。深手・倒れた者は戻さない・人数は足さない
  callBack() {
    const rt = this.rt, A = rt.army, P = this.u; let n = 0;
    if (!TSUZUKE() || !P?.alive) return 0;
    for (const g of rt.squadGroups) {
      if (!g.routed || g.noRally || g._yobiT > A.time) continue;
      const al = g.units.filter((u) => !u.isPlayer && u.alive && !u.gone && !u.downed && !u.dying && !u.woundOut && !u.rearWound && !u.noTarget && !u.dragging && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 40);
      if (!al.length) continue;
      g._yobiT = A.time + 25; g.routed = false; g.rallied = true; g.order = 'follow'; g.focus = null; g._routAt = undefined;
      g.morale = Math.max(g.morale || 0, 40); g.wavered = false; g.marching = false; g.dest = null; g.path = null; g.anchor = { x: P.pos.x, z: P.pos.z };
      // 30 人が同じコマで脇差を抜くと引っかかる（得物の形を作る）ので、近い者から 0.05 秒に一人ずつ
      const d2 = (u) => (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2;
      al.sort((a, c) => d2(a) - d2(c)); n += al.length;
      al.forEach((u, k) => rt.after(k * .05, () => {
        if (!u.alive || u.gone || u.group !== g || g.routed || !u.fleeing && u.routIn === undefined && u.wpnKind !== 'none') return;
        if (u.wpnKind === 'none' || !u.wpn || u.dropped) { try { A.drawSidearm(u); } catch (e) { return; } }
        u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null; u.fright = 0; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.3 + Math.random() * 0.6;
      }));
      A.hooks.onRally?.(g);
    }
    return n;
  }

  rally() {
    const rt = this.rt;
    if (this.rallyCd > 0) { rt.hud.flash(`号令はあと${Math.ceil(this.rallyCd)}秒`, 'dim'); return; }
    this.rallyCd = 25;
    if (rt.squad.some((o) => o.alive && !o.woundOut)) {
      this.callBack();
      for (const g of rt.squadGroups) { if (!g.units.some((o) => o.alive && !o.woundOut)) continue; g.morale = Math.min(100, g.morale + 18); for (const s of g.units) s.confused = 0; }
      rt.say(this.G.name, ['者ども、続けぇっ！', '怯むな！踏みとどまれ！', '我らの槍を見せてやれ！'][Math.floor(Math.random() * 3)], 2.5);
      rt.hud.flash('組を励ました', 'gold');
    } else {
      rt.army.forNear(this.u.pos.x, this.u.pos.z, 12, (o) => { if (o.alive && !o.woundOut && o.team === this.u.team && o.group) o.group.morale = Math.min(100, o.group.morale + 3); });
      rt.say(this.G.name, 'えい、えい、おうっ！', 2);
    }
    sfx('taiko', 0.7);
    sfx('shout', 0.6);
    // 周りの味方が次々に槍を掲げて応え、鬨の声がうねって広がる（近い者から順に）
    const near = [];
    rt.army.forNear(this.u.pos.x, this.u.pos.z, 16, (o) => { if (o.alive && o.team === 0 && !o.isPlayer && !o.target && !o.atk) near.push(o); });
    near.sort((a, b) => Math.hypot(a.pos.x - this.u.pos.x, a.pos.z - this.u.pos.z) - Math.hypot(b.pos.x - this.u.pos.x, b.pos.z - this.u.pos.z));
    near.slice(0, 40).forEach((o, i) => rt.after(0.25 + i * 0.035 + Math.random() * 0.15, () => { if (o.alive && !o.atk) o.cheer = 0.9; }));
    if (near.length > 3) { rt.after(0.5, () => sfx('toki', 0.5 + Math.min(0.4, near.length / 60))); rt.after(1.6, () => sfx('shout', 0.35)); }
  }
}
