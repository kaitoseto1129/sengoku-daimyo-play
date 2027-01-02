// 自動の目の根「馬が一コマで 90° 超 向きを替える」を皆が通る一か所で（1/1 JPjoy 雲JP85・紙 docs/specs/jp85_me_0101.md）。
//   根：兵の向き u.heading を書く所は src に約 300（戦の台本 tennoji/sento.js の「進む向きへ顔を向ける」・共通の部品 lone_general.js の「一番近い敵へ向く」ほか）。
//   army_think の turn（回る速さの上限）を通らずに直に書く所が、兵の考えの回しと一コマごとに取り合うと、騎馬がくるりと向きを替えて見える
//   （天王寺：本人の 3〜12m の馬上の織田信長が 240 秒に 16 回・一コマ最大 174°）。書く側 300 か所は直さず、体の向きを画面へ写す一か所（army_anim の m.rotation.y）で、
//   騎馬の「見せる向き」だけを回る速さの上限つきで追わせる。兵の考え・当たり・進む向き（u.heading）には触らない。
//   ?jp85muki=1 の時だけ（既定は前のまま）。兵ごとに数を三つ持つだけ（毎コマ new しない）。場を飛んだ時（3m 超）と初めの一コマは追わずに合わせる。
export const JP85MUKI = typeof location !== 'undefined' && /[?&]jp85muki=1(&|$)/.test(location.search);
export const JP85_RATE = 5.5;   // 見せる向きの回る速さの上限（rad/秒＝約 315°/秒。真後ろへ 0.57 秒。一コマ 0.05 秒で約 16°）
export function jp85Yaw(u, dt) {
  const h = u.heading;
  if (!u.mounted || u.isPlayer || !(dt > 0) || h !== h) { u._jpY = undefined; return h; }
  const x = u.pos.x, z = u.pos.z, y0 = u._jpY;
  if (y0 === undefined || y0 !== y0 || Math.abs(x - u._jpX) + Math.abs(z - u._jpZ) > 3) { u._jpX = x; u._jpZ = z; return u._jpY = h; }
  u._jpX = x; u._jpZ = z;
  let d = (h - y0) % 6.283185307179586; if (d > Math.PI) d -= 6.283185307179586; else if (d < -Math.PI) d += 6.283185307179586;
  const cap = JP85_RATE * (dt > 0.1 ? 0.1 : dt);
  return u._jpY = d > cap ? y0 + cap : d < -cap ? y0 - cap : h;
}
