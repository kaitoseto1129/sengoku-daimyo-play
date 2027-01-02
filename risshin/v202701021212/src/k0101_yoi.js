// ======================================================================
// 1/01 一コマの山：途中の段で出る将の兜の型・立物と、陣幕の絵を、出る前の段のうちに一つずつ別のコマで作っておく
//   （小田原「陣を回る」の段で、三つの陣が立つ一〜三コマに重なって 70〜180ms 止まった。紙 docs/specs/k0101_yama3.md）
// 作る物は戦の中で初めて使う時に作る物と同じ（置き場に残して使い回す）。見える物・人数・順は変えない。?k0101y=0 で前
// 使い方：戦の update から yoiTick(rt, dt, { bowls:[…], crests:[…], mons:[…]（陣幕と吹返しの紋）, fuki:[…]（吹返しの紋だけ） }) を毎コマ呼ぶ（全部作り終えたら何もしない）
// ======================================================================
import { K0101Y } from './k697_body.js';
import { KABUTO, KB, kbWarmBowls, crestYoi, farBowlYoi, farCrestYoi, kbProgYoi, monYoi } from './humans_armor.js';
import { jinmakuYoi } from './props.js';
const Q = new WeakMap();
const Y2 = !/[?&]k0101y2=0(&|$)/.test(globalThis.location?.search || '');
export function yoiTick(rt, dt, { bowls = [], crests = [], mons = [], fuki = [] }) {
  if (!K0101Y || !(dt > 0) || !KABUTO.ready || !KB.hiN || !KB.loN) return;
  let q = Q.get(rt);
  if (!q) {
    q = { n: 0, list: [] };
    for (const k of bowls) q.list.push(() => kbWarmBowls([k], [KB.hiN]), () => kbWarmBowls([k], [KB.loN]));
    for (const k of crests) q.list.push(() => crestYoi(k, false), () => crestYoi(k, true));
    if (Y2) { for (const k of bowls) q.list.push(() => farBowlYoi(k), () => kbProgYoi(k)); for (const k of crests) q.list.push(() => farCrestYoi(k)); }   // 鉢と立物を作った後に、遠い形
    for (const m of mons) q.list.push(() => jinmakuYoi(m));
    for (const m of [...mons, ...fuki]) q.list.push(() => monYoi(m));
    Q.set(rt, q);
  }
  if (!q.list.length || ++q.n < 200 || q.n % 12) return;   // 開戦の十秒ほどは他の先作りに譲り、その後 十二コマに一つ
  try { q.list.shift()(); } catch (e) { /* 出る時に作る */ }
}
