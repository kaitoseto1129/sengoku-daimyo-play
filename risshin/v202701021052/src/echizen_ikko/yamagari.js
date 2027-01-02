// ======================================================================
// 越前・大滝寺の山狩り　導入（0〜6分）「森の残党捜索・小隊の山狩り・山中の一揆勢」（docs/oda15_plan_1108.md 19）
//   府中を追われた一揆の残りが山に潜む。組（小隊）で雨の森の小道を狩り、藪から立った残党と槍を合わせる。
//   次に右の谷筋へ回ると、潜んでいた一団が坂の上から竹槍で突き下ろす（山中の小さな戦）。
//   生け捕った者の口から、千余りが大滝寺に籠ったと知れ、麓の参道へ戻って寺攻め（本体の assault）へ渡す。
// 兵は二つの一団の十五人だけ。字は台詞と任務の一行だけ。行き先は金の▼一つ。
// ======================================================================
// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from '../cleared.js';
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
import { siegeFighter } from '../siege_zones.js';
import { sweepGroup, leaveForMe } from './hondo_sweep.js';

const A = { x: -30, z: -150 };   // 左の森の小道の入り口（FOREST_ROAD の初め）
const B = { x: 24, z: -142 };    // 右の谷筋（VALLEY_ROAD の初めの手前）
const BACK = { x: 0, z: -165 };  // 麓の参道の集まり場
export const GOAL = '雨の森と谷筋で、潜む一揆の残党を狩る';
const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
// 討死動作中・後送中の者を、残る敵や行き先へ数えない（寺攻めと同じ条件）。
const fighter = (u) => siegeFighter(u) && u.hp > 0 && !u.dying && !u.rearWound;
// 11/18 クラウド持ち主：谷の一団の一人が惣門の方へ流れ、印がそれを追って本人を惣門の見張りの中へ連れて行き、act bot が山狩りの間に二度倒れた（126・169秒）。
//   寺の麓の線（z −118）より上へ流れた残党は、山狩りの相手にも印にも数えない（散った者として扱う）。
const inHills = (u) => u.pos.z < -118;
// 12/11 kaito_play_1211 の15・37（湧く・旗の無い者）：本人が着いた時に十八m 先へ一団を湧かせていた→山狩りの始めから藪の持ち場に構えさせ、着いたら起こす。
//   残党にも南無阿弥陀仏の指物（敵と分かるように）。?k1211ik=0 で前
const K1211IK = !(typeof location !== 'undefined' && /[?&]k1211ik=0(&|$)/.test(location.search));
const AT1 = { x: A.x - 6, z: A.z + 18 }, AT2 = { x: B.x + 8, z: B.z + 12 };
const BAND1 = [['ashigaru', 3]], BAND2 = [['ashigaru', 4], ['bow', 1]];
// 12/24 14:30 UTC クラウド 越前一向の持ち主（act bot --mobile POSLOG 1422：谷の一団が本人の着く前に、東の筋を上る谷筋へ回る手の四十m 内で
//   ai.js の「敵が間近、持ち場から打って出る」に起こされ（号令 attack・seekRange 40）、33秒には森の小道の本人の脇まで下り、58秒に本人が谷筋 (24,−142) へ
//   着いた時は生き残り一人が (−4,−149) にいて三秒で味方に倒れ、谷の狩りは本人の討0 で済んだ）：藪に潜む間は g.stay で起こさせない（起こすのは wake だけ）。
//   all_out.js の「隣が斬り合うと前へ」も stay を外して谷の一団を東の筋へ歩かせた（1436：40秒に号令 move・士気 86→72・一人討たれる）ので stayFirm も立てる。
//   潜む間は東の筋を上る味方の槍にも狙われ一人討たれて（1451：44秒 士気 86・残り一人で本人が着くと即座に崩れ討0）いたので、起こすまで狙われない（noTarget）。
//   本人が十五m 内へ寄れば、段の前でも姿を戻す（狙えない敵に斬られない）。?k1224iklk=0 で前
const K1224IKLK = !(typeof location !== 'undefined' && /[?&]k1224iklk=0(&|$)/.test(location.search));
function lurk(g) { g._aggro0 = g.aggro; g._seek0 = g.seekRange; g.order = 'hold'; g.aggro = 6; g.seekRange = 8; if (K1224IKLK) { g._stay0 = g.stay; g._firm0 = g.stayFirm; g.stay = true; g.stayFirm = true; g._ikHid = true; for (const u of g.units) if (u.alive) u.noTarget = true; } return g; }
function unhide(g) { if (!g?._ikHid) return; g._ikHid = false; for (const u of g.units) if (u.alive && !u.dying && !u.woundOut) u.noTarget = false; }
const K1226IKL1 = !(typeof location !== 'undefined' && /[?&]k1226ikl1=0(&|$)/.test(location.search));
const K1228IKBK = !(typeof location !== 'undefined' && /[?&]k1228ikbk=0(&|$)/.test(location.search));
function wake(g) { unhide(g); g.order = 'attack'; g.aggro = g._aggro0 ?? g.aggro; g.seekRange = g._seek0 ?? g.seekRange; if ('_stay0' in g) { g.stay = g._stay0; g.stayFirm = g._firm0; delete g._stay0; delete g._firm0; } return g; }

export function active(rt) { const Y = rt.flags.ikYama; return !!Y && !Y.done; }
export function pin(rt) {
  const Y = rt.flags.ikYama;
  if (!Y || Y.done) return null;
  // 斬り合いの間も残る敵を指す。離れた弓兵が索敵の外へ出ても、本人の足元で止まらない。
  if (Y.s === 1 || Y.s === 3) {
    const p = rt.player.u.pos;
    let target = null, nearest = Infinity;
    if (Y.g) for (const u of Y.g.units) {
      if (!fighter(u) || !inHills(u)) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (d < nearest) { target = u.pos; nearest = d; }
    }
    return target || (Y.s === 1 ? A : B);
  }
  return Y.s === 0 ? A : Y.s === 2 ? B : Y.s === 4 ? BACK : null;
}

// ctx：{ look（門徒の小袖）, done（寺攻めを始める） }
export function start(rt, ctx) {
  const F = rt.flags;
  if (F.ikYama) return;
  const Y = F.ikYama = { s: 0, at: rt.t, ctx, done: false };
  rt.unmark('main');
  rt.marker('ikYama', () => pin(rt) || rt.player.u.pos, '山狩り', {});
  rt.obj('main', '雨の森の左の小道で、一揆の残党を狩る', 'main', true);
  rt.say('組頭', maeKatta(rt, 'echizen') ? '木ノ芽峠を越えた組じゃ。府中を逃れた一揆が潜む。左の森道へ入れ' : '府中を逃れた一揆が潜む。左の森道へ入れ', 4);   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
  for (const q of rt.squadGroups || []) q.order = 'follow';
  if (K1211IK) { Y.pre1 = lurk(band(rt, Y, AT1, BAND1, '山に潜む一揆の残党')); Y.pre2 = lurk(band(rt, Y, AT2, BAND2, '谷に潜む一揆勢')); Y.pre2._aggro0 = 40; Y.pre2._seek0 = 45; }
}

// 01/02 03:15 UTC クラウド 越前一向の持ち主（台帳 12/25 13:38・12/28 14:52 の［未］K1497 段1 の本人の討 1〜3）：act bot 0309 で森の一団・谷の一団とも
//   携帯の空の組の下限の二人ずつに削られ、森 0→45秒 討1・谷 57→67秒 討1 で段1 が済んだ（易しい段）。筋書きの一団なので書いた人数（森三・谷五）を
//   共通の capKeep（units.js の上限の外・一度きり）で出す。戦の始めで生きた兵は少なく、増えるのは三人だけ（毎コマの仕事は同じ）。?k0102ikck=0 で前
const K0102IKCK = !(typeof location !== 'undefined' && /[?&]k0102ikck=0(&|$)/.test(location.search));
// 寺の惣門の守りと混ざらないよう、寺から十分離れた所（z −135 より麓）に置き、崩れたら寺と反対の外の山へ逃がす
function band(rt, Y, at, list, name) {
  Y.bands ||= [];
  const g = enemyGroup(rt, { faction: 'ikko', flag: 'namu', name, fixed: true, noGuard: true, anchor: { ...at }, facing: Math.PI,
    fleeDir: { x: Math.sign(at.x) || -1, z: -0.6 }, aggro: 24, seekRange: 30, width: 8, formation: 'loose', morale: 100, noRout: true, speed: 3.4,
    ...(K0102IKCK ? { capKeep: list.reduce((a, [, n]) => a + n, 0) } : {}) },
  list.map(([type, n]) => ({ type, n, o: { ...Y.ctx.look, ...(K1211IK ? { flag: 'namu' } : {}) } })));
  g.order = 'attack';
  // 11/14 クラウド：山狩りの残党が崩れず倍率もなく、始まりの段（98 秒）で act を倒した（103）。一太刀を半分に
  g.dmgMult = 0.5;
  Y.bands.push(g);
  return g;
}
const nearBand = (g, p, r) => g.units.some((u) => fighter(u) && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < r);
const standing = (g) => g.units.filter((u) => fighter(u) && inHills(u)).length;
function rout(g) {
  g.fleeDir = { x: Math.sign(g.anchor.x) || -1, z: -0.6 };
  g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.focus = null;
  for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.aiT = 0; }
}

export function tick(rt) {
  const F = rt.flags, Y = F.ikYama;
  if (!Y || Y.done || F.ending) return;
  // 11/15 クラウド：act bot が森の小道・谷筋の印に着けず、導入の山狩りのまま 1080 秒止まった。五分を過ぎたら残党は散り、寺攻めへ
  // 11/21 07:40 UTC 持ち主（長さ 7分越え・act bot 0711 で山狩りだけで百五十秒）：全体の〆切を五分→三分二十秒、一つの狩りを百秒→七十五秒に
  Y.t0 ??= rt.t;
  // 12/11 kaito 実機 1・17「何もしないのに任務が済む・勝手に進む」：三分二十秒の〆切は、谷の一団まで来て残りが二人以下の時だけ（森の入り口に立つだけ・歩かないままでは済ませない）
  if (rt.t - Y.t0 > 200 && Y.s === 3 && standing(Y.g) <= 2) { for (const g of Y.bands || []) if (g && !g.routed) rout(g); finish(rt); return; }
  const p = rt.player.u.pos;
  for (const h of [Y.pre1, Y.pre2]) if (h?._ikHid && h.units.some((u) => u.alive && Math.abs(u.pos.x - p.x) < 15 && Math.abs(u.pos.z - p.z) < 15)) unhide(h);
  if (Y.s === 1 || Y.s === 3) sweepGroup(rt, Y.g);
  holdBig(rt, Y);
  // 時間だけで発見・撃退・帰還を済ませない。本人の到着と守りの損耗を待つ。
  // ① 森の小道へ。着くと藪から残党が立つ
  if (Y.s === 0) {
    if (near(p, A, 10)) {
      Y.s = 1; Y.at = rt.t;
      Y.g = Y.pre1 ? wake(Y.pre1) : band(rt, Y, AT1, BAND1, '山に潜む一揆の残党');   // 11/18 K358 クラウド kaito2：K360⑦ の後、始まって16〜30秒に侍の床の一太刀（命の六割×0.8）を含む囲みで倒れた。山に逃げた門徒の残党は百姓なので侍を外す   // 11/18 K358 クラウド kaito2：K360⑦ の後、始まって17秒から足軽六人に囲まれ床の一太刀で32秒に倒れた（act bot）。六→三人・藪は18m 先（照らし直しの4倍速の bot が始まって30秒で囲まれ倒れた）
      Y.n = Y.g.units.length;
      try { sfx('toki', 0.5); } catch (e) { /* なし */ }
      rt.say('足軽', 'おった！　藪の中じゃ！', 2.4);
      rt.after(2.6, () => rt.say('組頭', '槍をそろえよ。一人も逃がすな！', 2.8));
    }
    return;
  }
  // 岩場で止まった残党は上の sweepGroup で通れる道へ動き直す。
  // 損害の無い時間が続いた事だけでは、まだ戦える一団を撃退済みにしない。
  // 11/18 クラウド持ち主：谷筋の一団が岩場に残り、act bot が谷の狩りの段で286秒止まった（全体の五分の〆切まで）。
  //   一つの狩りが百秒を過ぎたら、残りは山へ散った事にして次の行き先へ（味方の先手が寺の外堂まで流れて待たない）。
  // 11/18 14:40 UTC 持ち主（act bot 1412・1415・1418：山狩りの段の討ち取り0〜1）：三人の一団が一人倒れただけで崩れて逃げていた。最後の一人になるまで槍を合わせる
  if (Y.s === 1) {
    // 12/11 kaito 実機 17：七十五秒で残りを散らすのは、本人が一団の四十m 内に来ている時だけ（離れて待つだけでは狩りが済まない）
    // 12/26 12:40 UTC クラウド 越前一向の持ち主（台帳 12/25 13:38 の行・段1 の本人の討0〜1）：森の一団は携帯の締めで二人しか立たず、組の者が一人討つと残りが崩れて
    //   森の狩りが済み、本人は一太刀も合わせないまま谷へ回っていた。森の一団は最後の一人まで槍を合わせる（七十五秒の締めはそのまま）。?k1226ikl1=0 で前
    if (standing(Y.g) > (K1226IKL1 && Y.n <= 3 ? 0 : 1) && !(rt.t - Y.at >= 75 && nearBand(Y.g, p, 40))) return;
    rout(Y.g);
    Y.s = 2; Y.at = rt.t;
    rt.obj('main', '右の谷筋で、潜む一揆の残党を狩る', 'main', true);
    rt.say('組頭', '右の谷筋へ回れ。残りを探すぞ！', 3.2);
    rt.after(3.6, () => rt.say('物見', '谷の上の岩陰に、竹槍の一団がおります', 3.2));
    return;
  }
  // ② 右の谷筋へ。坂の上から一団が突き下ろす
  if (Y.s === 2) {
    if (near(p, B, 12)) {
      Y.s = 3; Y.at = rt.t;
      Y.g = Y.pre2 ? wake(Y.pre2) : band(rt, Y, AT2, BAND2, '谷に潜む一揆勢');   // 同じ訳で侍を外す   // 同じ訳で六→四人
      if (!Y.pre2) { Y.g.aggro = 40; Y.g.seekRange = 45; }
      try { sfx('toki', 0.9); } catch (e) { /* なし */ }
      rt.say('一揆の門徒', '仏敵を討て！　南無阿弥陀仏！', 2.8);
    }
    return;
  }
  if (Y.s === 3) {
    // 12/11 kaito 実機 17：七十五秒で残りを散らすのは、本人が一団の四十m 内に来ている時だけ（離れて待つだけでは狩りが済まない）
    if (standing(Y.g) > 1 && !(rt.t - Y.at >= 75 && nearBand(Y.g, p, 40))) return;
    rout(Y.g);
    // 12/28 08:30 UTC クラウド 越前一向の持ち主（台帳 12/27 23:45 の［未］K1497：act bot 2336 で『麓の参道へ戻り、寺攻めに加わる』が十二秒の歩くだけの段＝
    //   谷の済の印のすぐ後にもう一つ済が付き、易しい段が続いた）：谷の狩りが済んだら、その場で寺攻め（惣門の札）へ渡す。歩く段を置かない
    //   （惣門への道は麓の参道を通るので行き先の▼は同じ向き・兵と数は同じ。締めの二百秒の道と同じ finish）。?k1228ikbk=0 で前
    if (K1228IKBK) {
      rt.award((t) => { t.side.push('雨の森と谷筋で一揆の残党を狩った'); }, '山の残党を狩った', B);
      rt.say('組頭', '捕らえた者によれば、残党は大滝寺に籠っておる', 3.6);
      rt.after(4, () => rt.say('組頭', '滝川様の先手が寺へ寄せる。参道を上れ！', 3.2));
      finish(rt);
      return;
    }
    Y.s = 4; Y.at = rt.t;
    rt.obj('main', '麓の参道へ戻り、寺攻めに加わる', 'main', true);
    rt.say('組頭', '捕らえた者によれば、残党は大滝寺に籠っておる', 3.6);
    rt.after(4, () => rt.say('組頭', '麓の参道へ戻れ。滝川様の先手が寺へ寄せる', 3.2));
    rt.award((t) => { t.side.push('雨の森と谷筋で一揆の残党を狩った'); }, '山の残党を狩った', B);
    return;
  }
  // ③ 麓の参道へ戻ると寺攻め
  if (Y.s === 4 && near(p, BACK, 12)) finish(rt);
}

// 11/18 17:20 UTC クラウド持ち主（act bot の位置の記録 1714・1717）：山狩りの一団（二〜五人）に、参道を寄せる滝川の先手（槍）・物見・麓の後備えの
//   三十〜五十人が本人のまわりから群がり、残党は本人の槍が届く前に削られた（段1 討0〜2・十五m 内の味方 46〜54人）。
//   山狩りは組（本人と組の者）の仕事。狩りの間は、一団の三十m 内にいる組でない味方の隊は自分から斬りかからない（寺攻めへ渡す時に戻す）。
// 12/23 11:30 UTC クラウド 越前一向の持ち主（act bot --mobile 1113・1121：段1 の山狩りで本人の討0＝谷の一団四人が十一秒で味方の手に倒れ、
//   組の者・竹束の隊の一太刀が本人の槍より先に届く）：狩りの一団が本人の四十m 内にいる間、味方（本人の外）から受ける傷を二割にする（本人の傷・数・強さは同じ）。?k1223ybg=0 で前
const YBG_OFF = typeof location !== 'undefined' && /[?&]k1223ybg=0(&|$)/.test(location.search || '');
function guardBand(rt) {
  const A = rt.army;
  if (YBG_OFF || !A || A._ikYbg || typeof A.damage !== 'function') return;
  A._ikYbg = true;
  // 12/23 16:40 UTC 同じ持ち主（gate 二度 +17% の疑い）：包みは狩りの間だけ。狩りが済んだら（Y.done）元の damage へ戻し、本戦の斬り合いに一段の呼びを残さない
  const orig = A.damage, own = Object.prototype.hasOwnProperty.call(A, 'damage');
  const wrap = function (t, amount, src, opts) {
    const Y = rt.flags.ikYama;
    if (!Y || Y.done) { if (A.damage === wrap) { if (own) A.damage = orig; else delete A.damage; } return orig.call(this, t, amount, src, opts); }
    const P = rt.player?.u;
    if (Y.g && t && t.group === Y.g && src && !src.isPlayer && src.team === 0 && P?.alive &&
      Math.abs(P.pos.x - t.pos.x) < 40 && Math.abs(P.pos.z - t.pos.z) < 40) amount *= 0.2;
    return orig.call(this, t, amount, src, opts);
  };
  A.damage = wrap;
}
function holdBig(rt, Y) {
  Y.held ||= new Set();
  guardBand(rt);
  const g = (Y.s === 1 || Y.s === 3) && Y.g && !Y.g.routed ? Y.g : null;
  const c = g && g.units.find((u) => fighter(u) && inHills(u));
  const me = rt.player.u, squads = rt.squadGroups || [];
  for (const h of Y.held) if (!c) { h.noEngage = h._ikYamaNoEngage0; Y.held.delete(h); }
  // 寺の守りの綱は、一団と一団の間（次の一団を探す間・麓へ戻る間）も外さない（外すと ai.js が起こして森へ下りた）。外すのは finish の時
  leashTemple(rt, Y, !Y.done);
  if (!c) return;
  // 11/19 05:50 UTC 持ち主（act bot 0514・0538：81・126秒 竹束を押して寄せる滝川一益の手（鉄砲）が止めた隊に入り、「攻めよ」の足を noEngage で止められ
  //   行き先の前で二十秒立ち尽くした★）：竹束を押している隊は止めず歩ませ、残党への狙いだけ本人に譲らせる（下の leaveForMe）。
  // 11/19 06:20 UTC 持ち主（act bot 0609：111秒 谷筋へ回る手（弓）が竹束の寄せの待ち（ready）のまま止めた隊に入り、号令 attack・行き先無しで (16,-142) に立った★）：
  //   竹束の寄せを待つ隊（ready）も押す隊と同じに止めず、残党への狙いだけ本人に譲らせる。
  const pushers = (rt.flags.TA?.items || []).filter((it) => (it.st === 'push' || it.st === 'ready') && it.g?.real).map((it) => it.g.real);
  for (const a of rt.army.groups || []) {
    if (a.team !== me.team || a === me.group || squads.includes(a) || Y.held.has(a) || pushers.includes(a)) continue;
    if (!a.units.some((u) => u.alive && Math.hypot(u.pos.x - c.pos.x, u.pos.z - c.pos.z) < 30)) continue;
    a._ikYamaNoEngage0 = !!a.noEngage; a.noEngage = true; Y.held.add(a);
    for (const u of a.units) if (u.target && g.units.includes(u.target)) u.target = null;
  }
  // 11/18 22:30 UTC 持ち主（act bot の位置の記録 2216：谷の一団四人に滝川一益の手19人・谷筋へ回る手12〜19人が掛かり、森の二人に組の者6〜12人が掛かって
  //   本人は段1 討1）。noEngage だけでは近い敵（15m）を拾い直すので、毎コマ見る：本人が三十m 内なら、止めた隊の者は残党を狙わない（狙われた者の返しは残す）。
  //   組の者は残党一人に一人まで（本人の槍を待つ）。
  leaveForMe(rt, g, [...Y.held, ...pushers, ...squads], squads);
  // 残党は組でない味方（谷筋へ回る手・麓の後備え）に打ちかかると斬り返されて削られるので、三十m 内に本人がいれば本人へ向き直る
  if (!me.alive) return;
  for (const u of g.units) {
    const t = u.target;
    if (!fighter(u) || !t || t === me || !Y.held.has(t.group)) continue;
    if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 30) { u.target = me; u.aiT = 0; }
  }
}

// 11/18 17:45 UTC 同じ持ち主（位置の記録 d8792）：森の小道 (-29,-153) の狩りに、参道の見張り・惣門前の見張り・惣門前の一揆勢が持ち場から三十〜五十m 下りて
//   本人に打ちかかり、本人は六人に囲まれて息が尽き（sta 2〜15）避けるだけになった（段1 討0）。寺の守りは寺の参道の持ち場を離れない。
//   狩りの間だけ、寺の守りの隊の寄せの間合いを持ち場の十m に縮め、持ち場から二十m より外で山の中にいる者は持ち場へ戻す。
function templeGuards(rt) {
  const F = rt.flags;
  return [F.ikkoWatchLower?.real, F.ikkoWatchMiddle?.real, F.ikkoWatchGate?.real, F.ikkoGateCrowd].filter(Boolean);
}
function leashTemple(rt, Y, on) {
  for (const g of templeGuards(rt)) {
    if (on && !g._ikLeash) { g._ikLeash = { aggro: g.aggro, seekRange: g.seekRange, order: g.order, stay: g.stay }; g.aggro = Math.min(g.aggro ?? 10, 10); g.seekRange = Math.min(g.seekRange ?? 10, 10); }
    else if (!on && g._ikLeash) { g.aggro = g._ikLeash.aggro; g.seekRange = g._ikLeash.seekRange; if (g.order === 'hold' && g._ikLeash.order) g.order = g._ikLeash.order; g.stay = g._ikLeash.stay; g._ikLeash = null; }
    // 11/18 18:30 UTC 持ち主：号令 attack の隊は 35〜60m の敵へ歩み寄る（army_think の「攻めよ」）ので、間合いを縮めても森の小道まで下りた。
    //   狩りの間は号令を「待て」に保ち、狩りが済めば元の号令へ戻す。
    //   持ち場の隊を起こす頭（ai.js の「敵が間近、持ち場から打って出る」）も、狩りの間は g.stay で止める（直した一つ目の後も号令が attack に戻った）。
    if (on) { g.stay = true; if (g.order === 'attack') { g.order = 'hold'; g.focus = null; } }
    if (!on || !g.anchor) continue;
    for (const u of g.units) {
      if (!fighter(u) || Math.abs(u.pos.x - g.anchor.x) < 14 && Math.abs(u.pos.z - g.anchor.z) < 20) continue;
      if (Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) < 20) continue;
      u.target = null; u.moveTo = { x: g.anchor.x + (u.slotX || 0), z: g.anchor.z }; u.aiT = 1.5;
    }
  }
}

function finish(rt) {
  const F = rt.flags, Y = F.ikYama;
  Y.done = true;
  unhide(Y.pre1); unhide(Y.pre2);
  if (Y.held) for (const h of Y.held) h.noEngage = h._ikYamaNoEngage0;
  leashTemple(rt, Y, false);
  rt.unmark('ikYama');
  // 11/14 クラウド：崩れた残党が寺攻めの段まで生き残り、山門の段（450 秒）で本人を斬って倒した。山狩りが済んだら、離れた残党は山へ消える
  const me = rt.player.u;
  for (const g of Y.bands || []) for (const u of g.units) if (u.alive && !u.gone && (!me || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 12)) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
  try { Y.ctx.done(); } catch (e) { /* なし */ }
}

// 導入の間の bot：目前の敵に応戦し、捜索中の一団を追う。寺の守りへ寄り道しない。
export function bot(b, inp, { goTo, patientStrike, strikeTarget }) {
  const p = b.player, u = p.u, Y = b.flags.ikYama;
  let e = strikeTarget?.(b, 3.5);
  // 森から谷へ移る時や麓へ戻る時に、惣門の守りを追うと導入を終えられない。
  // 離れた敵は今の捜索対象だけにし、敗走した一団は追わない。
  if (!e && (Y?.s === 1 || Y?.s === 3) && Y.g && !Y.g.routed) {
    let nearest = 16;
    for (const v of Y.g.units) {
      if (!fighter(v) || !inHills(v) || v.fleeing || v.noTarget || Math.abs(v.pos.y - u.pos.y) >= 3) continue;
      const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z);
      if (d >= nearest || b.army.wallBetween(u.pos, -1, v.pos)) continue;
      e = v; nearest = d;
    }
  }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    inp.runHeld = d > 6;
    if (d > 2.4) goTo(p, inp, e.pos.x, e.pos.z, 2);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d < 3.2) patientStrike(p, inp, e, d);
    return;
  }
  const q = pin(b);
  if (q) { inp.runHeld = true; goTo(p, inp, q.x, q.z, 3); }
}
