// 12/27 F94（K1226b「槍が曲がって見える・柄が途中で折れたよう」・K1226g「槍が体を横に貫く・地面に黒い棒・持ち手の無い槍」・docs/specs/f94_yari_1227.md）
//   ?f94yari=1 で入・既定は切（実行時の口 globalThis.__apx.f94yari も OR）。旗が無ければ前と全く同じ。直しは皆が通る一か所だけ：
//   units_model.js flexSpear（柄を三つの棒に分けて節で曲げない＝一本の形のまま）・army_ground.js（地に落ちた長柄を早く片付ける・折れた先の一片を作らない）・
//   army_anim.js poseSpear（味方の肩・背を調べて柄を立てる仕組みを 30 戦だけでなく全戦で）。
//   手と柄を合わせる前の係の旗（f44bow f24yari f08seton f85te f72j2 f58sao f66std）は index.html の束の一行で一緒に入る
//   three を読まない小さな口（どのファイルからも輪にならずに読める）
export const F94Y_Q = typeof location !== 'undefined' && /[?&]f94yari=1(&|$)/.test(location.search);
export const f94yOn = () => F94Y_Q || !!(globalThis.__apx && globalThis.__apx.f94yari);
export const F94Y_STAT = { straight: 0, pushed: 0, bo: 0 };
// 握りを横へ出した分（兵ごと・[置いた x, 足した量]）。兵の形 UnitShape に字を足さないよう弱い表に持つ（army_anim.js poseSpear が毎コマ引いてから置き直す）
export const F94Y_PUSH = new WeakMap();
// 12/27 F94（K1226g「持ち手の無い槍」の iPhone の騎馬・?f94uma=1・既定は切・docs/specs/f94_yari_1227.md「騎馬」）：
//   units.js visibleUnitMatrixWorld（画面の外の印の兵は根だけ直して子へ降りない）が、鞍の入れ物の子の乗り手の骨の人へも「動いた時は降りる」ようにする
export const F94U_Q = typeof location !== 'undefined' && /[?&]f94uma=1(&|$)/.test(location.search);
export const f94uOn = () => F94U_Q || !!(globalThis.__apx && globalThis.__apx.f94uma);
