// 12/23 クラウド 紀州の一時間の持ち主（act bot --mobile 描かず 0506・0512 の6戦で3戦〔失〕：太田城「使者の道をふさぐ血気の雑賀衆」・「南の水際の柵」、
//   千石堀「二の丸の裏から撃つ根来の鉄砲組」が百秒の打ち切り。POSLOG で、続きの段（tokugawa_more.js moreSteps）の寄せが共通の隠し（spawn_hide）で
//   戦場の端の陣 (98,204)・(-128,22) へ移され、本人から百〜二百七十m 先を歩いて百秒の内に着かず、本人は持ち場に立ったまま討0）。
//   千石堀・太田だけ、続きの段（F.k652m が 'on' の間に立った depthStart）の寄せを出所（fromAt が選んだ本人の三十m 内の見えない所）にそのまま組む
//   （b_depth の ctx.foeBorn・小田原の打って出と同じ）。段の数・敵の数・強さは同じ。共通の部品は変えない（戦の setup で flags.dp の置き場に掛ける）。?k1223kf=0 で前
const OFF = typeof location !== 'undefined' && /[?&]k1223kf=0\b/.test(location.search || '');
const born = (rt, from, sp) => (sp?.from ? { x: sp.from.x, z: sp.from.z } : null);
export function kishuFoeBorn(rt) {
  const F = rt?.flags;
  if (OFF || !F || Object.getOwnPropertyDescriptor(F, 'dp')?.set) return;
  let v = F.dp;
  Object.defineProperty(F, 'dp', {
    configurable: true, enumerable: true,
    get() { return v; },
    set(x) { if (x?.ctx && F.k652m === 'on' && !x.ctx.foeBorn) x.ctx.foeBorn = born; v = x; },
  });
}
