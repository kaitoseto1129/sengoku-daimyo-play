// 12/30 kaito「馬上で一人称できないのと、馬上の槍捌きと刀の攻撃、今の問題点を見つけて改善して」：馬上の一人称・当たりの届き・手応え。
//   ?bajou=1 の時だけ（既定は切。前のまま）。紙は docs/specs/bajou_1230.md。毎コマ new しない（入れ物は一つを使い回す）。
//   動き（録った骨の動き）はここで触らない（司令塔 12/30：動きは「兵の動きの表」docs/specs/ugoki_hyou_1230.md に一行足して入れる）。
export const BAJOU = typeof location !== 'undefined' && /[?&]bajou=1(&|$)/.test(location.search);
// 馬上の一人称の目：横は今の頭の骨のならし（前の作り）のまま、高さだけ頭の骨から外す。
//   頭の骨は馬の歩みで上下に大きく揺れるので、高さは鞍の上の決まった所（足から y m）に置き、頭の揺れは一割五分だけ遅らせて足す（酔わない）。
//   lift で頭より少し上へ＝馬の耳越しに首と頭が画面の下に入る。fw は向きの前へのずらし（負で後ろ）。後ろへ下げると自分の背と具足が映るので下げない
const BJE = { y: 2.25, fw: 0, pt: 0.22 };
export function bajouEye(p, eye, raw, dt) {
  const u = p.u, sc = (u.mesh && u.mesh.scale.y) || 1, hd = u.heading || 0;
  const E = globalThis.__bjE || BJE;   // 確かめの道具が目の置き場を試す時だけ __bjE を立てる
  const baseY = u.pos.y + E.y * sc;
  const dy = Math.max(-0.25, Math.min(0.25, raw.y - baseY));   // 頭の骨の上下のずれ（揺れ）
  p.bajouDy = (p.bajouDy || 0) + (dy * 0.15 - (p.bajouDy || 0)) * Math.min(1, dt * 3);
  eye.x += Math.sin(hd) * E.fw; eye.z += Math.cos(hd) * E.fw; eye.y = baseY + p.bajouDy;
  return eye;
}
// 馬上の届き：振りの間に馬が進む分（速さ×0.05・最大 0.6m・槍だけ）だけを足す。
//   刀は足さない（下）。12/30 の一つ目で足した「鞍の高さと身の乗り出し 0.7m」と、扇の広げ（並足 ±0.3・駆け ±1.0）は取りやめた：
//   測ると馬上の突きの穂先は本人の前 2.3〜2.4m までしか出ず（今の馬上の突きの形は槍を前へ押し出さない）、届きを伸ばすと穂先の触れない相手に当たる。
//   届かない根は動きの形の側（動きの表へ・紙の十）。当たりは 12/15 の決まり（実際の穂先の長さで測る）のまま
export function bajouReach(p, kind, reach) {
  if (!BAJOU || !p.mounted) return reach;
  if (p.weapon === 'spear') return reach + Math.min(0.6, Math.abs(p.hspd || 0) * 0.05);
  // 刀は足さない：刀の斬りは 12/15 から振りの四割で当てる（その間に馬は進んでいる）ので、進む分を足すと二重になる。
  //   測ると馬上の刀の刃は前 1.25〜1.45m・横 0.74〜0.85m までしか出ず、届き 1.9m（前からの +0.6）でもう刃の外に当たっている（紙の十一）
  return reach;
}
export function bajouHalf(p, kind, half) {
  return half;
}
// 手応え：駆けていない馬上の一撃にも、低い音・短い止め・揺れを（前は 3m/s 未満の馬上は歩きと同じ軽さ）
export function bajouMh(p, mh) {
  return BAJOU && p.mounted ? Math.max(mh, 0.4) : mh;
}
// 馬上の一人称は見る向きを少し下へ（pt rad）傾けて描く＝目を上げた分、馬の首と頭が画面の下に入る。歩く向き・狙いの上下（pitch）は変えない
export function bajouPitch(p) {
  if (!BAJOU || !p.mounted) return 0;
  const E = globalThis.__bjE || BJE;
  return (E.pt || 0) * Math.max(0, Math.min(1, p.fpK || 0));
}
// 地の震え（近くを騎馬が駆ける時の細かい上下の震え）：馬上の一人称では二割だけ。乗っている者に地の震えは鞍を通って届かず、
//   一コマごとに 2.3cm 跳ぶ目は酔う（12/30 測り：馬上の一人称の目の揺れの全部がこの震えだった＝切ると 0.01cm）。当たりの揺れ（shake）は今のまま
export function bajouRumble(p) {
  return BAJOU && p.mounted && (p.fpK || 0) > 0.5 ? 0.2 : 1;
}
