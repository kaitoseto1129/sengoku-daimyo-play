// K452（kaito 11/20「ただ立っているだけの棒人間がまだいる」）：本能寺で、行き先や持ち場を持ったまま五秒超 動かない明智勢三組を動かす。
//   訳（12/06 描かずの bot で突き止め）：①溝尾茂朝 … 足止め（holdFoes）で order=hold・aggro5。敵が14〜22m 先にいる間じゅう持ち場で棒立ち。
//   ②宿坊から回る明智勢 … 勝手口の門が壊れるまで assault で待つ。門前で四十秒立つ。③塀を越えた明智勢 … 行き先（上様）が25m先で
//   moveTo が自分の足元のまま（人の壁・間仕切りで進めず）、十四m先の敵へも aggro9 に届かず立つ。
//   直し：五秒動かず何もしていない兵（敵に向く・斬り合い・狙い・鬨のどれも無い）を、①持ち場で敵へ向き直り鬨か一歩の寄せ直し
//   ②門前で門へ向き直り鬨か一歩 ③十六m 内の敵へ四歩寄る（塀を挟む敵へは寄らない）。強さ・兵の数・足止めの長さは変えない。?nok452=0 で前。
const OFF = /[?&]nok452=0/.test(globalThis.location?.search || '');
const NAMES = { test: (n) => !/鉄砲|弓/.test(n) };   // 12/06 iMac：描かずの数え直し（k452_idle_probe）で、立つ兵が三組だけでなく明智勢の全部の組に散っていた（42〜110/2888〜4304）ので、鉄砲・弓の組（塀の上の一斉射・狙いの待ち）を除く明智勢の全部へ広げた
const IDLE = 5;
// 1/02 O1（K435・?k0102tc=1・既定は切・docs/specs/o1_k435_0102.md）：本人から見えて五秒立つ敵の三分の一が、上の名で外した「築地の外の鉄砲」「火矢を射込む弓」だった（狙いも弾込めも無く 最長63秒）。
//   ①鉄砲・弓の組も、狙い・構え・弾込め・号令待ち（holdFire）の無い者だけ同じに動かす ②一歩の寄せが人や塀で出なかった者（立ったまま）は、次は必ず向き直って鬨。強さ・数・持ち場は変えない
const K0102TC = /[?&]k0102tc=1(&|$)/.test(globalThis.location?.search || '');
const STEP = new WeakMap();   // 一歩を始めた所（出なかったかを見る）
const FAR_OFF = /[?&]nok452far/.test(globalThis.location?.search || '');

export function honnoIdleLife(rt, dt) {
  if (OFF || rt.over || !(dt > 0)) return;
  const army = rt.army, now = army.time, S = rt._k452 || (rt._k452 = { at: -1, step: [] });
  // 歩みの途中の兵は毎コマ寄せ先へ（考えが steer を呼ばない持ち場の兵でも歩く。考えが呼んだコマは steer が上書きして済んでいる）
  for (let i = S.step.length - 1; i >= 0; i--) {
    const u = S.step[i];
    if (!(u._fbStep > now) || !u.alive) { S.step.splice(i, 1); continue; }
    if (u._fbDid !== now) army.steer(u, dt, u._fbWant, u._fbSpd, u._fbFace);
  }
  if (now < S.at) return;
  S.at = now + 0.5;
  for (const g of army.groups || []) {
    if (!g || g.team !== 1 || g.routed || !(NAMES.test(g.name || '') || K0102TC && !g.holdFire)) continue;
    const gate = g.gate && g.gate.alive ? g.gate : null, hold = g.order === 'hold', wall = g.name === '塀を越えた明智勢';
    for (const u of g.units) {
      if (!u.alive || u.gone || u.isPlayer || u.fleeing || u.downed || u.woundOut || u.rearWound || u.dragging || u.surrender || u.climb || u.perch || u.dying) continue;
      const busy = u.target || u.atk || u.swing || u.aim || u.reload || u.bind || u.hit || u.stagger > 0 || u.cheer > 0 || u._fbStep > now;
      const st = K0102TC ? STEP.get(u) : null;
      if (st && !st.miss && !(u._fbStep > now)) { if (!busy && Math.hypot(u.pos.x - st.x, u.pos.z - st.z) < 0.3) { st.miss = true; u._k452T = now - IDLE; u._k452N = 0; } else STEP.delete(u); }   // 一歩が出なかった＝次は鬨
      if (busy || u._k452T === undefined || Math.hypot(u.pos.x - u._k452X, u.pos.z - u._k452Z) > 0.4) { u._k452T = now; u._k452X = u.pos.x; u._k452Z = u.pos.z; continue; }
      if (now - u._k452T < IDLE || (u._k452N || 0) > now) continue;
      u._k452N = now + 2 + Math.random() * 1.5;
      const far = u.farSim || u.qualityAbstract;
      const foe = army.nearestEnemy(u, wall ? 16 : 26, (o) => !o.isStruct && !o.civ && !o.fleeing && Math.abs(o.pos.y - u.pos.y) < 2);
      let face, q = u._fbWant || (u._fbWant = { x: 0, z: 0 });
      const gp = gate && (gate.pos || (gate.seg ? { x: (gate.seg[0] + gate.seg[2]) / 2, z: (gate.seg[1] + gate.seg[3]) / 2 } : (gate.x !== undefined ? gate : null)));
      if (gp) face = Math.atan2(gp.x - u.pos.x, gp.z - u.pos.z);
      else if (foe) face = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
      else {
        // 近くに敵も門も無い持ち場の兵は、五十m 内の本人（侵入者）の方を向いて見張る
        const me = rt.player && rt.player.u;
        if (!me || !me.alive || Math.hypot(me.pos.x - u.pos.x, me.pos.z - u.pos.z) > 50) continue;
        face = Math.atan2(me.pos.x - u.pos.x, me.pos.z - u.pos.z);
      }
      if (wall && foe && !army.wallBetween(u.pos, u.team, foe.pos)) {
        // 塀の内で行き先へ進めない兵は、近い敵へ寄る（寄れば考えが敵を拾って斬り合う）
        const d = Math.hypot(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z), s = Math.min(4, Math.max(0, d - 1.6));
        if (s > 0.5) { q.x = u.pos.x + (foe.pos.x - u.pos.x) / d * s; q.z = u.pos.z + (foe.pos.z - u.pos.z) / d * s; }
        else continue;
      } else if (!far && (st?.miss || Math.random() < 0.4)) {
        if (st) STEP.delete(u);
        u.heading = face; u.cheer = 1.4; u._k452T = now; continue;   // 敵へ向いて鬨（武器を上げる）
      } else {
        // 持ち場で一、二歩 敵・門へ寄せ直す（持ち場の錨へ考えが戻す＝その場で足踏みする形）
        q.x = u.pos.x + Math.sin(face) * 1.4 + (Math.random() - 0.5) * 1.2; q.z = u.pos.z + Math.cos(face) * 1.4 + (Math.random() - 0.5) * 1.2;
      }
      u._fbFace = face;
      // 12/11 クラウド K452：考えを間引いた遠い兵（塀の外で囲む明智秀満・斎藤利三の備）は寄せ先（_farWant）が無いと一歩も出ず、立ったままだった
      //   （描かずの数えで立ち尽くしの一番多い組）。寄せ先の無い遠い兵は、寺・敵の方へ向き直り、半分は鬨（得物を上げる）。?nok452far で前
      if (far) { u._fbFar = now + 2; if (!u._farWant && !FAR_OFF) { u.heading = face; if (K0102TC || Math.random() < 0.5) u.cheer = 1.4; u._k452T = now; } continue; }
      u._fbSpd = 1.8; u._fbStep = now + 1.8; if (K0102TC) STEP.set(u, { x: u.pos.x, z: u.pos.z, miss: false }); S.step.push(u);
    }
  }
}
