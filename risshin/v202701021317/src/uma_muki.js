// 馬の向きは一コマで飛ばさない（01/01 JPjoy 雲JP88・自動の目「馬の急な向き替え」・紙 docs/specs/jp88_me_teiji_0101.md）。
//   根：兵の向きは army_think.js の turn（回れる速さの上限つき・騎馬 2.4 rad/s）を通るのに、使番（courier.js place）・天王寺の信長（tennoji/sento.js）・
//   ひとりでに話す将（auto_talk.js）は向きを直に書き、本人の 120m 内で馬が 0.1 秒に 90° より大きく回っていた（全65戦 描かず 120 秒：19 戦 のべ 84 回のうち この三つで 56 回）。
//   向きを直に書く所は、この一つの式を通す：今の向き cur から望む向き want へ、dt の間に回れる分（rate rad/s）だけ回した向きを返す。毎コマ new しない。
//   ?jp88uma=0 で前（呼ぶ側が前の式のまま動く）。
export const UMA_MUKI = !/[?&]jp88uma=0(&|$)/.test(globalThis.location?.search || '');
export const UMA_RATE = 2.4;   // army_move.js の騎馬の回れる速さと同じ
export function umaMuki(cur, want, dt, rate = UMA_RATE) {
  let d = want - cur; d = Math.atan2(Math.sin(d), Math.cos(d));
  const cap = rate * dt;
  return cur + Math.max(-cap, Math.min(cap, d));
}
// 01/01 iMac JPjoy 六十一本目：残りの書き手（無料四戦 描かず 600 秒で名指し＝桶狭間の首を手に戻る若衆と殿 kubimodo.js・遠くの押し合いの一太刀 k708_real_death.js）も同じ式へ。
//   騎馬だけ回れる分ずつ回し、徒歩の兵は前のまま一度で向く。?k0101un=0 で前（?jp88uma=0 でも前）。紙 docs/specs/k0101_uma_nokori.md
export const UMA_NOKORI = UMA_MUKI && !/[?&]k0101un=0(&|$)/.test(globalThis.location?.search || '');
export function umaMuku(u, want, dt) { u.heading = (UMA_NOKORI && u.mounted && dt > 0) ? umaMuki(u.heading || 0, want, dt) : want; }
