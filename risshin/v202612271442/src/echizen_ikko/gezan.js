// 外堂の段（十六日の昼・惣門の内）：本人の前に斬り合う相手が残らない事がある。
//   11/18 15:20 UTC クラウド持ち主（act bot 五回に三回、外堂の段の討ち取り0〜1）：
//   味方の先手が本人より先に堂へ入り、外堂の守りを呑んでしまう。
//   惣門が破れた後、本人がまだこの段で一人も討たず、外堂の平場（中心から三十五m 内）にいて
//   五m 内に本人へ掛かる敵が六秒いない時は、僧坊の縁の下に潜んでいた衆徒三人が本人へ打って掛かる（三度まで・本人が三人討つまで・一太刀は三割）。
import { enemyGroup } from '../bhelp.js';
import { siegeFighter } from '../siege_zones.js';

const live = (u) => siegeFighter(u) && u.hp > 0 && !u.dying && !u.rearWound && !u.fleeing;

// at：外堂の中心、look：門徒の小袖
// 12/05 05:40 UTC クラウド 越前一向の持ち主（act bot 携帯 0529 251秒 山門の段で倒れ：最後の傷は皆「縁の下に潜んだ衆徒」の足軽で、命40→0）：
//   外堂の段を過ぎると tick がすぐ戻り、深手の本人から下がらせる手当てが効かないまま、狙い（focus）を本人に残して追い続けた。
//   段1より後は、縁の下と潜り戸の衆徒の狙いを外し、深手の本人の七m 内からは下がらせる。
function calmAfter(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!me || me.hp <= 0) return;
  const lowMe = me.hp < (me.maxHp || 100) * 0.45, p = me.pos;
  for (const S of [F.ikGezan, F.ikKuguri, F.ikSanKuguri, F.ikHondoAmb]) {
    if (!S?.gs || rt.t - (S.seenT ?? -99) < 1) continue;   // 今の段で働いている組は、その tick の手当てに任せる
    for (const g of S.gs) {
      if (g.focus === me) { g.focus = null; g.order = 'hold'; }
      g.noEngage = lowMe;
      if (!lowMe) { stalkFix(rt, g, me); continue; }
      for (const u of g.units) {
        if (!live(u) || (u.swing && !u.swing.done)) continue;
        const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
        if (u.target === me || u.atk?.target === me) { u.target = null; u.atk = null; u.aiT = 1.5; }
        if (d < 7) { u.target = null; u.atk = null; u.watch = null; u.charging = false; u.pullUntil = 0; u.moveTo = { x: p.x + dx / d * 9, z: p.z + dz / d * 9 }; u.aiT = 2; }
      }
    }
  }
}

// 12/19 04:35 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0416 の一秒半刻みの記録：段4 山門 162〜189秒、外堂の段の残りの
//   「縁の下に潜んだ衆徒」一人が本人を的にしたまま五・六〜六m 後ろを三十秒付いて回り、一太刀も振らず、本人は孤立と見て逃げ続け息が七十四→二十九）：
//   段が過ぎた後、本人を的にして四〜十m に六秒いて振らない残りは、本人へ打ち掛からせる（引きの枠を取り直す）。さらに六秒振らなければ山へ退かせる。
//   ?k1219gz=0 で前
const STALK_OFF = () => typeof location !== 'undefined' && /[?&]k1219gz=0(&|$)/.test(location.search);
function stalkFix(rt, g, me) {
  if (STALK_OFF()) return;
  const p = me.pos, at = rt.army?.time || 0;
  for (const u of g.units) {
    if (!live(u)) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z), swinging = u.swing && !u.swing.done;
    if (swinging || d < 4 || d > 10 || (u.target !== me && u.atk?.target !== me)) { u._ikStalk = null; continue; }
    const s = u._ikStalk || (u._ikStalk = { t: rt.t, pushed: false });
    if (rt.t - s.t >= 12) {
      u.target = null; u.atk = null; u.watch = null; u.charging = false; u.pullUntil = 0;
      u.fleeing = true; u.aiT = 0; u._ikStalk = null;
    } else if (rt.t - s.t >= 6 && !s.pushed) {
      s.pushed = true; u.watch = null; u.moveTo = null; u.pullUntil = at + 4; u.aiT = 0;
    }
  }
}

// 12/05 07:40 UTC クラウド 越前一向の持ち主（K582 討ち取りの少ない回：act bot 0709 三本とも 段3 外堂・段4 山門・段5 本堂 の討ち取りが 0・0・1／1・0・0／0・0・1、
//   百二十秒余り本人の前に相手がいない）：同じ縁の下の衆徒を、本堂の段（山門が破れた後・本堂の区域）にも置く（opt.step 2・key ikHondoAmb）。
export function tick(rt, at, look, opt) {
  const F = rt.flags, step = opt?.step ?? 1, gateObj = opt?.gateObj ?? F.gateSomon, key = opt?.key ?? 'ikGezan';
  if (F.step !== step || !at) {
    if (F.step > 1 && !F.ending && rt.t >= (F._ikCalmT || 0)) { F._ikCalmT = rt.t + 0.5; calmAfter(rt); }
    return;
  }
  if (F.ending || gateObj?.struct?.alive) return;
  const G = F[key] || (F[key] = { k0: rt.stats?.kills ?? 0, drops: 0, quietT: rt.t, step });
  G.seenT = rt.t;
  const me = rt.player?.u;
  // 11/19 00:30 UTC 持ち主（act bot 0014・0024：外堂の段 討0・討4、本人は惣門の内 (-2,-73)・堂の中心から二十m で十秒余り相手無し、
  //   その間に味方の三手が堂を取って段が終わる）：一人討つまで→三人討つまで、二度→三度、静かな間 十二秒→六秒
  if (!me || me.hp <= 0) return;
  const p = me.pos;
  // 11/19 04:40 UTC 持ち主（act bot 0417 の二秒刻みの記録：169〜250秒、本人は惣門の内の登り坂 (0,-75)・外堂の守りは坂の上の縁 (0,-70) に
  //   本人より一・五〜四m 高く立って本人を狙ったまま、八十秒どちらの刃も届かず（本人の傷0・外堂の段 討0）、味方の三手が先に削った）：
  //   坂の上から本人を狙う守りは、二秒ごとに坂を下りて本人と同じ高さ（本人の一・五m 前）で打ち合う
  if (me.hp >= (me.maxHp || 100) * 0.45 && rt.t >= (G.slopeT || 0)) {
    G.slopeT = rt.t + 2;
    for (const u of rt.army.units) {
      if (u.team === me.team || !live(u) || u.isPlayer || (u.target !== me && u.atk?.target !== me) || u.type === 'gun' || u.type === 'bow') continue;
      const dy = u.pos.y - p.y, dx = p.x - u.pos.x, dz = p.z - u.pos.z, d = Math.hypot(dx, dz);
      if (dy < 1.3 || dy > 4.5 || d > 6 || d < 1.6 || (u.swing && !u.swing.done)) continue;
      const k = (d - 1.5) / d;
      u.atk = null; u.target = null; u.moveTo = { x: u.pos.x + dx * k, z: u.pos.z + dz * k }; u.aiT = 1.2;
    }
  }
  // 12/23 11:15 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 1058 の三秒刻みの記録：段3 外堂 128〜146秒、本人は外堂の下 (-5,-71) で
  //   五m 内の敵が六〜七人（縁の下の三人と外堂の守りの薙刀）に一度に囲まれ、十八秒打ち返せず討0 のまま息が八十二→四十三・退いて段が過ぎた）：
  //   縁の下の三人だけでなく、外堂の守り（槍・薙刀の足軽と侍）も、本人へ一度に打ち掛かるのは近い二人まで。ほかは本人の五・六m 手前で間合いを計る
  //   （兵の数・強さ・刃は同じ。前の一人が倒れたら次が出る）。?k1223ikr=0 で前
  if (me.hp >= (me.maxHp || 100) * 0.45 && rt.t >= (G.ringT || 0) && !(typeof location !== 'undefined' && /[?&]k1223ikr=0(&|$)/.test(location.search))) {
    G.ringT = rt.t + 0.4;
    const near = [];
    for (const u of rt.army.units) {
      if (u.team === me.team || !live(u) || u.isPlayer || u.type === 'gun' || u.type === 'bow' || u.isGeneral || u.isBoss) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (d > 8 || (u.target !== me && u.atk?.target !== me && u.swing?.target !== me)) continue;
      near.push({ u, d: (u.swing && !u.swing.done && u.swing.target === me) || (u.atk && !u.atk.done && u.atk.target === me) ? -1 : d });
    }
    if (near.length > 2) {
      near.sort((a, b) => a.d - b.d);
      for (let i = 2; i < near.length; i++) {
        const u = near[i].u;
        if (u.swing && !u.swing.done) continue;
        const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
        u.target = null; u.atk = null; u.charging = false; u.watch = null; u.pullUntil = 0;
        u.moveTo = d < 5.2 ? { x: p.x + dx / d * 5.6, z: p.z + dz / d * 5.6 } : null;
        u.aiT = 0.6;
      }
    }
  }
  if ((rt.stats?.kills ?? 0) > G.k0 + 2) return;
  // 11/19 00:50 UTC 持ち主（act bot 0034：縁の下の二組目が本人の五〜七m で味方と組み合い、本人へ来なかった）：出た衆徒は一秒ごとに本人へ向け直す
  //   00:58 同じ持ち主（act bot 0052：205秒 深手で退く本人を縁の下の衆徒が追い続けて倒した）：本人の命が四割半より下の間は向け直さず、狙い（focus）も外す
  const lowMe = me.hp < (me.maxHp || 100) * 0.45;
  //   05:40 同じ持ち主（act bot 0531：173秒 命42 で退く本人へ、縁の下の衆徒が「待て」のまま十五m 内の敵として斬りかかり（K074 の持ち場の応戦）、181〜192秒に三太刀で倒した）：
  //   深手の間は noEngage も立て、持ち場の応戦でも本人を追わせない。命が戻れば外す。
  if (G.gs) for (const g of G.gs) g.noEngage = lowMe;
  //   11/19 07:25 UTC 持ち主（act bot 0709-3：173〜195秒、命91→13 で退く本人へ縁の下の衆徒が二〜三m で八太刀・倒れ）：
  //   狙いを外しても次の考えで本人を拾い直していた。深手の間は七m 内の衆徒を本人から九m 離れた所へ下がらせ、その間は狙わせない
  if (G.gs && lowMe) for (const g of G.gs) {
    g.focus = null; g.order = 'hold';
    for (const u of g.units) {
      if (!live(u) || (u.swing && !u.swing.done)) continue;
      const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (u.target === me || u.atk?.target === me) { u.target = null; u.atk = null; u.aiT = 1.5; }
      if (d < 7) { u.target = null; u.atk = null; u.watch = null; u.charging = false; u.pullUntil = 0; u.moveTo = { x: p.x + dx / d * 9, z: p.z + dz / d * 9 }; u.aiT = 2; }
    }
  }
  if (G.gs && !lowMe && rt.t >= (G.aimT || 0)) {
    G.aimT = rt.t + 1;
    for (const g of G.gs) { g.focus = me; g.order = 'attack'; }
    // 13:25 から本人へ向けるのは下の「一人ずつ」の先頭だけ（ほかは輪で待つ）
  }
  // 12/05 13:25 UTC クラウド 越前一向の持ち主（K582 段3 外堂の討0：act bot 1237 の記録で、縁の下の衆徒二〜六人が一度に掛かり、
  //   本人は受け続けて息が百→二十七・打ち返す間が無いまま段が過ぎた。二人までに絞っても討0＝枝 claude/eikko-gedo-two-1205）：
  //   本人へ打ち掛かるのは一番近い一人だけ。ほかは本人の五・六m 手前で輪になって間合いを計り、前の一人が倒れたら次が出る（一騎ずつの斬り合い）。
  //   13:40 同じ持ち主：四m の輪は bot の「五m 内の敵三人＝囲まれ」に入り守りに回った（1331 三本 段3 の討0）→ 五m の外に置く
  if (G.gs && !lowMe && rt.t >= (G.turnT || 0)) {
    G.turnT = rt.t + 0.4;
    let lead = null, ld = 1e9;
    for (const g of G.gs) for (const u of g.units) {
      if (!live(u)) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if ((u.swing && !u.swing.done && u.swing.target === me) || (u.atk && !u.atk.done && u.atk.target === me)) { if (ld >= 0) { lead = u; ld = -1; } continue; }
      if (ld >= 0 && d < ld) { lead = u; ld = d; }
    }
    for (const g of G.gs) for (const u of g.units) {
      if (u === lead || !live(u) || (u.swing && !u.swing.done)) continue;
      const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (d > 8) continue;
      if (u.target === me || u.atk?.target === me) { u.target = null; u.atk = null; u.charging = false; }
      u.watch = null; u.pullUntil = 0;
      u.moveTo = d < 5.2 ? { x: p.x + dx / d * 5.6, z: p.z + dz / d * 5.6 } : null;
      u.aiT = 0.6;
    }
    if (lead && lead.target !== me && !(lead.atk && !lead.atk.done)) { lead.target = me; lead.watch = null; lead.moveTo = null; lead.pullUntil = (rt.army.time || 0) + 4; lead.aiT = 0; }
  }
  if (G.drops >= 3) return;
  if (Math.hypot(p.x - at.x, p.z - at.z) > 35) { G.quietT = rt.t; return; }
  // 深手の時は呼ばない（手当てへ退く間に囲ませない）
  if (me.hp < (me.maxHp || 100) * 0.4) { G.quietT = rt.t; return; }
  // 味方と斬り合う敵が近くにいても、本人に掛かって来ない限り「相手がいる」に数えない（act bot 1513：外堂の段で討0のまま近くに敵はいた）
  const near = rt.army.units.some((o) => o.team !== me.team && live(o) && (o.pos.x - p.x) ** 2 + (o.pos.z - p.z) ** 2 < 25 &&
    (o.target === me || o.swing?.target === me || o.atk?.target === me));
  if (near) { G.quietT = rt.t; return; }
  if (rt.t - G.quietT < 6 || rt.t < (G.nextT || 0)) return;
  G.drops++; G.nextT = rt.t + 14; G.quietT = rt.t;
  // 堂の側（本人から堂の中心の向き）十二m 先の縁の下から出る。
  const dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz) || 1, s = Math.min(12, d) / d;
  let from = { x: p.x + dx * s, z: p.z + dz * s };
  // 11/19 00:45 UTC 持ち主（act bot 0025：二度出たが討0。本人は惣門の内の参道 (-2,-77)、堂の向き十二m 先は段の縁の上で二m 高く、
  //   衆徒が縁の上に立ったまま下の本人へ届かなかった）：本人と同じ高さ（一m 内）で塀を挟まない所を、堂の側から順に八方・九m で探す
  const W = rt.world, A = rt.army, py = W?.heightAt ? W.heightAt(p.x, p.z) : 0, a0 = Math.atan2(dx, dz);
  if (W?.heightAt) for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const a = a0 + k * Math.PI / 4, c = { x: p.x + Math.sin(a) * 9, z: p.z + Math.cos(a) * 9 };
    if (Math.abs(W.heightAt(c.x, c.z) - py) > 1 || Math.abs(W.heightAt((c.x + p.x) / 2, (c.z + p.z) / 2) - py) > 1) continue;
    if (A.wallBetween && A.wallBetween(c, 1 - me.team, p)) continue;
    from = c; break;
  }
  const g = enemyGroup(rt, { faction: 'ikko', flag: 'namu', name: '縁の下に潜んだ衆徒', fixed: true, noGuard: true, anchor: from, facing: Math.atan2(p.x - from.x, p.z - from.z),
    fleeDir: { x: Math.sign(at.x - p.x) || 1, z: 0.4 }, aggro: 24, seekRange: 30, width: 5, formation: 'loose', morale: 100, noRout: true, speed: 3.4 },
  [{ type: 'ashigaru', n: 3, o: { ...(look || {}) } }]);
  // 11/19 00:40 UTC 持ち主（act bot 0021・0035：二度出たが本人の討ち0、味方の太刀と矢が先に倒した）：本人でない者からの傷は七分の一（今福の守将と同じ takeNonPlayer）
  (G.gs ||= []).push(g);
  // 11/22 06:30 UTC クラウド 越前一向の持ち主（K582：信長で出陣の act bot で、旗本の鉄砲百人のうち二十余りがこの三人組に討たれ「本陣崩る」で負け＝
  //   味方の傷を七分の一しか受けない衆徒が、信長の周りの旗本を一人ずつ斬り続けた）：信長の時（rt.lord）は旗本の鉄砲が撃ち倒せるよう、七分の一にしない
  // 12/05 10:30 UTC クラウド 越前一向の持ち主（印を付けた act bot 1015・1020：縁の下の衆徒は味方の槍の束に一秒に四度叩かれ、本人が着く前に六本で十人が味方の手で倒れた）：
  //   本人でない者の傷は一割半→十六分の一（命三十二が二十秒ほど持つ。本人の刃はそのまま一太刀）
  if (!rt.lord) for (const u of g.units) u.takeNonPlayer = 0.06;
  g.order = 'attack'; g.focus = me; g.dmgMult = 0.3;
  rt.say('足軽', step === 2 ? '本堂の縁の下からも衆徒が出たぞ！' : '縁の下に衆徒が潜んでおったぞ！', 2.5);
}

// 惣門の段（門が立つ間）：12/05 05:20 UTC クラウド 越前一向の持ち主（K582・act bot 0427-3 517秒 討ち取り7「相手が少なくて退屈」★）：
//   描かずの記録で、惣門の段 205〜260秒、本人は門の前 (3,-103) に立ち、三十m 内の敵0〜1・味方150〜240 が五十五秒続いた
//   （外堂の守りは門の内三十四m で手が届かない）。掛矢組が門を打つ間、本人が門の前二十四m 内にいて、
//   本人へ掛かる敵が五m 内に七秒いない時は、門の脇の潜り戸から衆徒三人が本人へ打って出る（三度まで・本人がこの段で三人討つまで・一太刀は三割）。
//   史実：一揆は寺の門を閉じて籠り、寄せ手へ小勢で打って出た。兵の総数は増やさず、小さな斬り合いを本人の前に置くだけ。
// 12/05 07:40 UTC クラウド 越前一向の持ち主（同上・段4 山門の討ち取り0）：山門の段（夜・石段の上の門が立つ間）にも同じ潜り戸を置く（opt.step 2・key ikSanKuguri）。
export function tickGate(rt, gate, look, opt) {
  const F = rt.flags, step = opt?.step ?? 1, gateObj = opt?.gateObj ?? F.gateSomon, key = opt?.key ?? 'ikKuguri';
  if (F.step !== step || F.ending || !gateObj?.struct?.alive) return;
  const me = rt.player?.u;
  if (!me || me.hp <= 0) return;
  const K = F[key] || (F[key] = { k0: rt.stats?.kills ?? 0, drops: 0, quietT: rt.t, step });
  K.seenT = rt.t;
  const p = me.pos, lowMe = me.hp < (me.maxHp || 100) * 0.45;
  if (K.gs) for (const g of K.gs) g.noEngage = lowMe;
  if (K.gs && lowMe) for (const g of K.gs) {
    g.focus = null; g.order = 'hold';
    for (const u of g.units) {
      if (!live(u) || (u.swing && !u.swing.done)) continue;
      const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (u.target === me || u.atk?.target === me) { u.target = null; u.atk = null; u.aiT = 1.5; }
      if (d < 7) { u.target = null; u.atk = null; u.watch = null; u.charging = false; u.pullUntil = 0; u.moveTo = { x: p.x + dx / d * 9, z: p.z + dz / d * 9 }; u.aiT = 2; }
    }
  }
  if (K.gs && !lowMe && rt.t >= (K.aimT || 0)) {
    K.aimT = rt.t + 1;
    for (const g of K.gs) { g.focus = me; g.order = 'attack'; }
    for (const g of K.gs) for (const u of g.units) if (live(u) && u.target !== me && !(u.swing && !u.swing.done) && !(u.atk && !u.atk.done)) { u.target = me; u.watch = null; u.moveTo = null; u.pullUntil = (rt.army.time || 0) + 4; u.aiT = 0; }
  }
  const gd = Math.hypot(p.x - gate.x, p.z - gate.z);
  // 12/23 09:50 UTC クラウド 越前一向の持ち主：『この段で三人討つまで』の数えは、本人が門の二十四m 内へ初めて来た時から（山狩りや門の下の坂で討った数で潜り戸を閉じない・?k1223igc=0 で前）
  if (!K.arr && gd <= 24 && !/[?&]k1223igc=0(&|$)/.test(globalThis.location?.search || '')) { K.arr = 1; K.k0 = rt.stats?.kills ?? 0; }
  // 12/05 13:50 UTC クラウド 越前一向の持ち主（act bot 1336-3 240秒：「山門を破る」の印に着いて六秒、札も台詞も変わらず敵も来ない★
  //   ＝潜り戸の衆徒を出し切った後、掛矢が門を打つのを待つだけの間）：門の前で本人に掛かる敵が五秒いない間は、九秒に一度、掛矢組の声で門の傷みを知らせる（字の札は足さない）
  if (rt.t >= (K.idleChkT || 0)) {
    K.idleChkT = rt.t + 0.5;
    const busy = gd > 24 || rt.army.units.some((o) => o.team !== me.team && live(o) && (o.pos.x - p.x) ** 2 + (o.pos.z - p.z) ** 2 < 25 && (o.target === me || o.swing?.target === me || o.atk?.target === me));
    if (busy) K.idleT = rt.t;
    else if (rt.t - (K.idleT ?? rt.t) >= 5 && rt.t >= (K.sayT || 0)) {
      K.sayT = rt.t + 9;
      const hp = gateObj.struct.hp, mx = gateObj.struct.maxHp || hp || 1, r = hp / mx;
      rt.say('足軽', r < 0.35 ? '門が軋むぞ！あと一息じゃ！' : r < 0.7 ? '扉が割れてきたぞ！打て、打て！' : '掛矢をもっと寄せい！門を打ち続けよ！', 2.5);
    }
  }
  if (K.drops >= 3 || (rt.stats?.kills ?? 0) > K.k0 + 2) return;
  // 門の外（南）で二十四m 内の時だけ。深手の時は呼ばない
  if (gd > 24 || p.z > gate.z - 1 || me.hp < (me.maxHp || 100) * 0.4) { K.quietT = rt.t; return; }
  const near = rt.army.units.some((o) => o.team !== me.team && live(o) && (o.pos.x - p.x) ** 2 + (o.pos.z - p.z) ** 2 < 25 &&
    (o.target === me || o.swing?.target === me || o.atk?.target === me));
  if (near) { K.quietT = rt.t; return; }
  // 12/05 08:50 UTC クラウド 越前一向の持ち主（act bot 0816〜0841 十二本とも 段4 山門の討ち取り0）：山門は急な石段の上で、
  //   本人の九m 手前は二・五m より高く、静かな七秒の前に門が破れて一度も出なかった。山門（step 2）は六m 手前・高さ四m まで・静かな四秒で出る
  const sanmon = step === 2;
  if (rt.t - K.quietT < (sanmon ? 3 : 7) || rt.t < (K.nextT || 0)) return;
  // 門の口から本人の向きへ出る。本人の九m 手前（門から三m より外）
  const ux = (p.x - gate.x) / (gd || 1), uz = (p.z - gate.z) / (gd || 1), r = Math.max(3, gd - (sanmon ? 6 : 9));
  let from = { x: gate.x + ux * r, z: gate.z + uz * r };
  const W = rt.world, A = rt.army;
  if (W?.heightAt) {
    const py = W.heightAt(p.x, p.z);
    // 12/05 09:20 UTC クラウド 越前一向の持ち主（印を付けた act bot 0910 三本：山門の石段は六m 先で五m 高く、本人が門の六m 内まで登るまで出ず、
    //   出ても二〜六秒で門が破れて段4 の討ち取り0・0・2）：山門は六m 先が高すぎる時、石段を本人の側へ一m ずつ戻して高さ三・五m 内の所（二・五m 先まで）から出す
    if (sanmon) for (const d of [5, 4, 3, 2.5]) {
      if (Math.abs(W.heightAt(from.x, from.z) - py) <= 3.5) break;
      const r2 = Math.max(0, gd - d); from = { x: gate.x + ux * r2, z: gate.z + uz * r2 };
    }
    if (Math.abs(W.heightAt(from.x, from.z) - py) > (sanmon ? 3.5 : 2.5)) { K.quietT = rt.t; return; }
  }
  if (A.wallBetween && A.wallBetween(from, 1 - me.team, p)) { K.quietT = rt.t; return; }
  K.drops++; K.nextT = rt.t + 14; K.quietT = rt.t;
  const g = enemyGroup(rt, { faction: 'ikko', flag: 'namu', name: '潜り戸から打って出た衆徒', fixed: true, noGuard: true, anchor: from, facing: Math.atan2(p.x - from.x, p.z - from.z),
    fleeDir: { x: 0, z: 1 }, aggro: 24, seekRange: 30, width: 5, formation: 'loose', morale: 100, noRout: true, speed: 3.4 },
  [{ type: 'ashigaru', n: 3, o: { ...(look || {}) } }]);
  (K.gs ||= []).push(g);
  // 12/05 10:30 UTC クラウド 越前一向の持ち主（印を付けた act bot 1015・1020：縁の下の衆徒は味方の槍の束に一秒に四度叩かれ、本人が着く前に六本で十人が味方の手で倒れた）：
  //   本人でない者の傷は一割半→十六分の一（命三十二が二十秒ほど持つ。本人の刃はそのまま一太刀）
  if (!rt.lord) for (const u of g.units) u.takeNonPlayer = 0.06;
  g.order = 'attack'; g.focus = me; g.dmgMult = 0.3;
  rt.say('足軽', '潜り戸から衆徒が打って出たぞ！', 2.5);
}
