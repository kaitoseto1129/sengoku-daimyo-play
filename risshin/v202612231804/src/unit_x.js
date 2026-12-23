// 12/23 クラウド F73（?f73keys=1・既定は切）：兵（Unit）に後から足す字が増え、一人 1000 字前後（V8 が辞書の形に落とす 1020 字の手前・docs/status/f73_d15_1219.md の十四）。
//   後から足す字のうち、一人の印だけの物（寄せの網 hei_ugoki_1223.js の _hu*・三方ヶ原 b_mikatagahara.js・mikatagahara/shutsujin.js の _mk*・F12 の _f12fade・信貴山の細かい形の枠 _snLo・_hiD2）を、
//   一つの入れ物 u._x（字の名と順を初めから同じに置いた物）へまとめる。字の名・値・読み書きの順は同じ（兵の字が十余り減るだけ）。旗が切なら UX(u) は u そのもの＝今までの道
// 12/23 F73 ?f73step=1（既定は切）：?f73keys と ?f73shape を一緒に入れる口（d15 の兵の一歩で、兵の形の移り 31→3・答えは同じ・f73_d15_1219.md 二十）
export const F73STEP = typeof location !== 'undefined' && /[?&]f73step=1(&|$)/.test(location.search);
export const F73KEYS = F73STEP || typeof location !== 'undefined' && /[?&]f73keys=1(&|$)/.test(location.search);
const mk = () => ({ _huX: undefined, _huZ: undefined, _huI: undefined, _huA: undefined, _huNo: undefined, _huGo: undefined, _hu: undefined, _huSt: undefined,
  _mkPlayerD: undefined, _mkKey: undefined, _mkWaiting: undefined, _mkWait: undefined, _mkRun0: undefined, _f12fade: undefined, _snLo: undefined, _hiD2: undefined });
export const UX = F73KEYS ? (o) => o._x || (o._x = mk()) : (o) => o;
