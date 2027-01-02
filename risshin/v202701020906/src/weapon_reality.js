// 槍の実寸と手の出を、本人・兵・届く印で共有する。形は縮めない。
export const spearThrustExtension = (u) => u.isPlayer ? 0.86 : 0.62;
// 普通の突きの型（kaito 12/03 youken A2・docs/specs/motion_aaa.md 43・44）：同じ突きを全員が同じ長さで出さず、相手との間で分ける。
//   long＝届く限り近く（間が届きの八割より先）→ 後ろ足で蹴って腰ごと長く突き、体が前へ流れてから槍を手繰る（戻りが遅い）
//   near＝詰められた（間が届きの四割半より内）→ 手元だけで短く突き、一足下がって間を切る
//   fusuma＝味方と肩を並べた槍衾 → 列を崩さず小さく速く突いて揃えて引く
//   mid＝それ以外の普通の突き。本人と馬上は今まで通り（mid）。一振りに一度だけ決めて振りに付ける。?a2t=0 で前
const A2T = typeof location === 'undefined' || !/[?&]a2t=0(&|$)/.test(location.search);
export function thrustClass(u, sw) {
  if (!sw) return 'mid';
  if (sw.tc) return sw.tc;
  let c = 'mid';
  if (A2T && !u.isPlayer && !u.mounted && sw.kind === 'thrust') {
    const R = spearReach(u, 'thrust'), d = sw.d || R * 0.7;
    if (d < Math.max(1.1, R * 0.45)) c = 'near';
    else if (u.spearSupport > 0.01) c = 'fusuma';
    else if (d > R * 0.8) c = 'long';
  }
  return (sw.tc = c);
}
// 型ごとの [手の出の倍・体の踏み込みの倍・繰り込みの秒]
export const THRUST_FORM = { long: [1.12, 1.35, 0.34], mid: [1, 1, 0], near: [0.6, 0.45, 0.12], fusuma: [0.8, 0.55, 0.12] };

export function spearReach(u, kind = 'thrust') {
  const data = u.wpn?.userData;
  if (!data?.tip) return u.reach || 2.9;
  const scale = u.mesh?.scale.z || 1;
  if (kind === 'butt') return (Math.abs(data.butt || -1) + 0.33) * scale;
  // 構えの拳は体の前十八糎。技の手の出は描く姿と同じ寸法。
  const hand = kind === 'thrust' || kind === 'charged' || kind === 'charge' ? 0.18 + spearThrustExtension(u) : kind === 'hook' ? 0.73 : kind === 'slam' ? 0.08 : 0.18;
  return (data.tip + hand) * scale;
}

// 雨覆は火皿、空いた手や覆いは火縄を守る。屋内でも濡れた薬はすぐには戻らない。
export function gunWeather(army, u, dt) {
  if (u.type !== 'gun' && !u.isPlayer) return;
  const rain = army.world.kisetsuAme ? 0 : Math.max(0, Math.min(1, army.world.rainLevel ?? army.rain ?? 0));   // K1895：季節の小雨は火縄を湿らせない
  const sheltered = u.naka != null && u.naka !== false;
  const panRain = sheltered ? 0 : rain * (u.gunRainCover ? 0.1 : 1);
  // 片手が空く待機・弾込めの間は、既存の覆う姿で火縄を守る。
  const cordProtected = u.gunCordCover || (!u.atk && !u.fireT);
  const cordRain = sheltered ? 0 : rain * (cordProtected ? 0.1 : 1);
  u.gunPanWet = Math.min(1, Math.max(0, (u.gunPanWet || 0) + (panRain > 0 ? panRain * dt * 0.3 : -dt / 60)));
  u.gunCordWet = Math.min(1, Math.max(0, (u.gunCordWet || 0) + (cordRain > 0 ? cordRain * dt * 0.2 : -dt / 40)));
  // 装薬が濡れたら乾かして再使用せず、次の込め直しで取り替える。
  if (panRain > 0) u.gunPowderWet = Math.min(1, (u.gunPowderWet || 0) + panRain * dt * 0.08);
}

// 既存の荷駄のうち、弾薬を持つ者からだけ有限の補給。荷駄を増やさない。
export function rangedSupply(army, u, time) {
  const gun = u.type === 'gun' || u.isPlayer && u.wpnKind === 'gun';
  const bow = u.type === 'bow' || u.isPlayer && u.wpnKind === 'bow';
  if (!gun && !bow || u.nextSupply > time || u.mounted || u.fleeing || u.atk || u.swing || Math.hypot(u.vel.x, u.vel.z) > 0.3) return false;
  u.nextSupply = time + 8;
  const key = gun ? 'gunSupply' : 'arrowSupply', ammo = gun ? 'gunAmmo' : 'arrowAmmo', max = gun ? 20 : 24;
  if ((u[ammo] ?? max) >= max) return false;
  for (const p of army.units) {
    if (p.type === 'porter' && p.isSub) { p.gunSupply ??= 60; p.arrowSupply ??= 72; }
    if (p.type !== 'porter' || !p.alive || p.fleeing || p.team !== u.team || !(p[key] > 0) || Math.abs(p.pos.y - u.pos.y) > 1.5 || Math.hypot(p.pos.x - u.pos.x, p.pos.z - u.pos.z) > 2.4 || army.wallBetween(u.pos, u.team, p.pos)) continue;
    const n = Math.min(max - (u[ammo] || 0), p[key]);
    p[key] -= n; u[ammo] = (u[ammo] || 0) + n; return true;
  }
  return false;
}

// 不発の薬は抜き、新しい乾いた薬で込め直す。火縄は別に乾くまで待つ。
export function renewGunPowder(u) {
  u.gunPowderWet = 0; u.gunPanWet = 0;
}
