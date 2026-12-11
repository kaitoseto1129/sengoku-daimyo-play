// 12/11 クラウド lucid（kaito_play_1211 の 29〜31「味方が少ない・始めから兵が減っている・目の前に敵が多いのに味方が居ない」・豊臣編）：
//   描かずの携帯の流しで、布陣の表が場所を空ける時（fujin_place.js freeRoom → real_focus.js sleepFarFor）に、筋書きが持つ本人の側の組
//   （岩石城の『蒲生の先手』五十人＝本人と坂を登る組）が開戦一秒で三人まで眠らされ、起こす手も無く、本人が一人で門前の城兵八十人の前に出て倒れた。
//   筋書きが rt.flags に持つ本人の側の組（depth_reserve.js の scriptedGroups と同じ集め方・布陣の表の組と行軍の飾りは除く）は眠らせない（g.noSleepFar）。
//   同日：賤ヶ岳では筋書きの敵（『佐久間盛政の本隊』二十三人が行軍の前から三人・『佐久間の先手』十九人が立って二十秒で二人）も同じに眠らされ、
//   大岩山の柵の段が敵 0人のまま二十秒で済んでいた（kaito_play_1211 の 17・39 と同じ根）→賤ヶ岳だけ（o.foes）筋書きの敵の組も眠らせない。城攻めの戦（岩石城・根白坂）で敵まで眠らせないと、本人の四十m 内の敵が九十〜百二十人に増えて倒れ・止まりが戻ったので、ほかの戦は味方だけ。
//   数・強さは変えない。?k1211t=0 で前
const OFF = typeof location !== 'undefined' && /[?&]k1211t=0\b/.test(location.search);
function mark(rt, foes) {
  const F = rt.flags, A = rt.army; if (!F || !A) return;
  const me = rt.player?.u?.team ?? 0;
  const add = (v) => { if (v && typeof v === 'object' && Array.isArray(v.units) && v.units !== A.units && (v.team === me || foes && v.team === 1 - me) && !v._fjR && !v.marchDeco) v.noSleepFar = true; };
  for (const v of Object.values(F)) {
    if (!v || typeof v !== 'object') continue;
    if (Array.isArray(v)) { for (const x of v) { add(x); if (Array.isArray(x)) add(x[0]); else if (x && typeof x === 'object') add(x.g || x.group); } }
    else { add(v); add(v.g || v.group); }
  }
}
export function keepOwnAllies(def, o = {}) {
  const foes = !!o.foes;   // 賤ヶ岳だけ：筋書きの敵の組も眠らせない
  if (OFF || !def || def._k1211tKeep) return;
  def._k1211tKeep = true;
  const s0 = def.setup, u0 = def.update;
  if (s0) def.setup = function (rt, ...a) { const r = s0.call(this, rt, ...a); const m = () => { try { mark(rt, foes); } catch (e) { /* 印が付かなくても戦は続ける */ } };
    if (r && typeof r.next === 'function') return (function* () { const v = yield* r; m(); return v; })();   // K626 の段に分けた setup
    m(); return r; };
  def.update = function (rt, dt) {
    if (!((rt._k1211tK || 0) > rt.t)) { rt._k1211tK = (rt.t || 0) + 1; try { mark(rt, foes); } catch (e) { /* 同上 */ } }
    return u0 ? u0.call(this, rt, dt) : undefined;
  };
}
