// K1325（12/25 JPjoy 試し遊び #2・#3）：この戦で死んでいない武将（里見義弘＝国府台・大崎義隆と黒川晴氏＝大崎・酒井忠次・石川家成・本多広孝＝牛久保）と、伊達が退いた大崎の締め。
//   紙は docs/status/jpjoy/shinazu_3.md。?k1225sz=0 で前
//   手傷で退く仕組みは前からある物（army_combat.js generalWounded の片膝・馬の下がり）と、退く者の隊（units.js k153Leave）の組み合わせ。
export const K1225SZ_OFF = typeof location !== 'undefined' && /[?&]k1225sz=0\b/.test(location.search);

// 手傷の武将を退く者の隊へ移して、戦が決めた隊の逃げる向き（無ければ本人から離れる向き）へ去らせる（徒歩は歩き・馬は駆ける）。元の隊の数からは抜けるので、段の進みは討った時と同じ。
//   片付けるのは leaveField の「逃げる兵」の道だけ＝戦場の端に着いて画の外に出てから。k153Leave の印（_k153Leave）は、90m 先なら映っていても外すので消す
export function walkOff(rt, u) {
  const A = rt.army, P = rt.player?.u?.pos;
  const g = u?.group, home = g?.fleeSet ? g.fleeDir : null;
  if (!u || !u.alive || u.gone || !P || g === A._k153Leavers || !A.k153Leave(u)) return false;
  u._k153Leave = null; u._loneTo = null; u._loneHome = null;
  const dx = u.pos.x - P.x, dz = u.pos.z - P.z, L = Math.hypot(dx, dz) || 1;
  u.moraleFleeDir = home ? { x: home.x, z: home.z } : { x: dx / L, z: dz / L };
  if (!u.mounted) u.run = u.speed * 0.6;
  return true;
}

// 戦の定義に掛ける：names の敵将は刃でも筋書きの倒しでも討たれず（hist_survive.js の survives）、手傷を負ったら戦場から退く
export function shirizoki(def, names) {
  if (K1225SZ_OFF) return def;
  def.survives = [...(def.survives || []), ...names];
  const prev = def.onGeneralWounded;
  def.onGeneralWounded = function (rt, g) {
    prev?.call(this, rt, g);
    if (g && names.includes(g.name) && g.team !== rt.player?.u?.team) rt.after(1.5, () => walkOff(rt, g));
  };
  return def;
}
