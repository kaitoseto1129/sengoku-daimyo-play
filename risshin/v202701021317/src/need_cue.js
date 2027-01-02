// 12/25 共通の知らせ一つ（docs/status/jpjoy/need_cue.md・matsu_aizu.md の案）：段が本人の働きだけを待っているのに、画で分からない段。
//   段の側は「ほかの条件はそろい、本人の働きだけがまだ」の間だけ needMe を毎コマ呼び、返る配列に段の敵の組を入れる。出すのはここ一か所。
//   本人が二十秒動かず振らない時だけ：敵が残る＝一番近い敵へ印と組頭の一声。敵が尽きて新手も無い＝十二m より先へ行き先の印を置き、
//   自分の足で着けば rt.ncWalked にその段の鍵（段の側がこれで済みにする）。声は一段に二度まで。勝ち負け・秒・兵は触らない。?k1226nc=0 で前
export const NC_NEAR = '目の前じゃ、打ちかかれ！';
export const NC_FAR = '敵はあそこじゃ！　打ちかかれ！';
export const NC_GO = 'こちらじゃ！　足を進めよ！';
const OFF = /[?&]k1226nc=0\b/.test(globalThis.location?.search || '');
const IDLE = 20, HELD = 8, FAR = 12, HERE = 3.5, WALK = 6;

// key＝段の鍵、at＝段の場、name＝その呼び名、next＝次に進む向き、more＝新手がまだ来る、skip＝討てない一人、
// post＝段の側がもう行き先の印を出した所（saigo10 の「持ち場」）。ある時は知らせもそこだけを指す（印を二つにしない）
export function needMe(rt, key, at, name, next = null, more = false, skip = null, post = null) {
  const N = rt.needMe || (rt.needMe = { g: [] });
  N.key = key; N.t = rt.t; N.at = at; N.name = name; N.next = next; N.more = more; N.skip = skip; N.post = post; N.g.length = 0;
  return N.g;
}

function off(rt, S) {
  if (!S.on) return;
  S.on = S.go = false; S.u = null; rt.ncPin = null; rt.unmark('nc');
}
function nearest(N, me, was) {
  let best = null, bd = Infinity, wd = Infinity;
  for (const g of N.g) {
    if (!g || g.routed || g.hidden) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.dying || u.woundOut || u.rearWound || u.downed || u.noTarget || u === N.skip) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (u === was) wd = d;
      if (d < bd) { bd = d; best = u; }
    }
  }
  return wd < bd * 1.5 + 3 ? was : best;   // 同じくらいの近さの二人の間で印を行き来させない
}
// 本人から真っ直ぐ歩いて行ける所か（途中も歩ける・塀や家を挟まない）
export function reach(rt, me, x, z) {
  const W = rt.world;
  for (let k = 1; k <= 4; k++) if (W.walkable?.(me.pos.x + (x - me.pos.x) * k / 4, me.pos.z + (z - me.pos.z) * k / 4) === false) return false;
  if (rt.army.wallBetween?.(me.pos, me.team, { x, y: W.heightAt(x, z), z })) return false;
  // 家・板塀の箱もまたがない（体の幅の分、左右にも一本ずつ）
  const A = rt.army, d = Math.hypot(x - me.pos.x, z - me.pos.z) || 1, ox = (me.pos.z - z) / d * 0.6, oz = (x - me.pos.x) / d * 0.6;
  if (A.solids?.length) for (const k of [-1, 0, 1]) if (A.solidCrossed(me, me.pos.x + ox * k, me.pos.z + oz * k, x + ox * k, z + oz * k)) return false;
  return true;
}
// 敵が尽きた場の行き先：段の場。近すぎる・届かない時は、本人から十四m の所を、段の場（居る時は次に進む向き）から順に回して探す
function goPoint(rt, N, me) {
  const far = Math.hypot(N.at.x - me.pos.x, N.at.z - me.pos.z) >= FAR;
  if (far && reach(rt, me, N.at.x, N.at.z)) return N.at;
  const to = far ? N.at : N.next || N.at;   // 場に立っている時は、次に進む向きへ
  const a0 = Math.atan2(to.x - me.pos.x, to.z - me.pos.z);
  for (let i = 0; i < 12; i++) {
    const a = a0 + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 6;
    const x = me.pos.x + Math.sin(a) * (FAR + 2), z = me.pos.z + Math.cos(a) * (FAR + 2);
    if (reach(rt, me, x, z)) return { x, z };
  }
  return null;
}

export function needCueTick(rt, off0 = OFF) {
  const N = rt.needMe;
  if (off0 || !N) return;
  const S = rt._nc || (rt._nc = { key: null, on: false, go: false, u: null, since: 0, swung: -99, look: 0, sayAt: 0, said: {}, walked: 0, x: 0, z: 0, pin: {} });
  const P = rt.player, me = P.u;
  if (rt.t - N.t > 1.5 || rt.over || rt.flags.ending || !me.alive || P.treating || P.cine || rt.choice || rt.userDest || rt.hud?.introWaiting || rt.flags.dp?.cur?.cue) { off(rt, S); S.key = null; return; }
  if (S.key !== N.key) { off(rt, S); S.key = N.key; S.since = rt.t; S.look = 0; }
  if (me.swing || me.atk) { S.swung = rt.t; off(rt, S); return; }
  if (!S.on && (!(P.idleIn >= IDLE) || rt.t - S.swung < IDLE || rt.t - S.since < HELD)) return;
  if (S.go) {   // 自分の足で歩いた分だけ数える（立ったまま・押し流されただけでは着いた事にしない）
    if (P.inX || P.inZ) S.walked += Math.min(1, Math.hypot(me.pos.x - S.x, me.pos.z - S.z));
    S.x = me.pos.x; S.z = me.pos.z;
    if (S.walked >= WALK && Math.hypot(me.pos.x - S.pin.x, me.pos.z - S.pin.z) <= HERE) { rt.ncWalked = N.key; off(rt, S); return; }
  }
  if (S.u) {
    if (!S.u.alive || S.u.gone || S.u.fleeing) { S.u = null; S.look = 0; }
    else { S.pin.x = S.u.pos.x; S.pin.z = S.u.pos.z; }
  }
  if (rt.t < S.look) return;
  S.look = rt.t + 2;   // 敵探しは二秒に一度
  const post = N.post, u = post ? null : nearest(N, me, S.u), pin = S.pin;
  if (u) {
    if (S.go || S.u !== u || !S.on) {
      S.go = false; S.on = true; S.u = u;
      Object.assign(pin, { x: u.pos.x, z: u.pos.z, r: 2, unit: u, followUnit: u, follow: true, destinationName: '', label: '', hideDistance: undefined });
      rt.ncPin = pin;
      rt.marker('nc', () => u.pos, u.group?.name || N.name, { h: 3, red: true });
    }
  } else if (N.more && !post) { off(rt, S); return; }
  else if (!S.go || post && (pin.x !== post.x || pin.z !== post.z)) {
    off(rt, S);
    let q = post || goPoint(rt, N, me);
    // 段の側の印が塀や家の向こう（真っ直ぐ歩けない）なら、その印ごと手前の歩ける所へ移す（印は一つのまま。本能寺の「持ち場」が家の向こうに出た）
    if (post && !reach(rt, me, post.x, post.z)) { const w = goPoint(rt, N, me); if (w) { post.x = w.x; post.z = w.z; } }
    if (!q) return;
    S.go = S.on = true; S.walked = 0; S.x = me.pos.x; S.z = me.pos.z;
    Object.assign(pin, { x: q.x, z: q.z, r: HERE, unit: null, followUnit: null, follow: false, destinationName: N.name, label: N.name, hideDistance: HERE });
    rt.ncPin = pin;
    if (!post) rt.marker('nc', { x: q.x, z: q.z }, N.name, { h: 3 });   // post の印は段の側がもう出している
  }
  const n = S.said[N.key] || 0;
  if (n < 2 && rt.t >= S.sayAt) {
    S.said[N.key] = n + 1; S.sayAt = rt.t + 20;
    rt.say('組頭', !u ? NC_GO : Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) <= 6 ? NC_NEAR : NC_FAR, 3.5);
  }
}
