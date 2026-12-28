// K1305（kaito 12/22「直していないところ、全部残らず修正して欲しい」・K1303 の姉川 act bot 0036／0232／0242：敵の新手の侍が戦場の端の外
//   (-406,-179)(-422,-290) に立ち、次の一歩の押し出しで端 390 へ一息に戻され「戦場の外に出た」「一息で飛んだ」★★ 23〜24回。置く所の出所が一つでなく、
//   描かずの再現でも出なかった）：戦の一コマの終わりに、端（moveLim）の外の四十m までにいる生きた兵を端の内へ置く（遠くに置く飾りの兵・城や柵の物は触らない）。
//   一コマに一度・外にいる兵だけ書き換える。?k1305=0 で前
const ON = !(typeof location !== 'undefined' && /[?&]k1305=0\b/.test(location.search));
export function fieldSweep(rt) {
  if (!ON || !rt || !rt.army || !rt.world?.def?.moveLim) return;
  const L = rt.world.def.moveLim - 0.5, F = L + 40, U = rt.army.units;
  for (let i = 0; i < U.length; i++) {
    const u = U[i], p = u.pos; if (!p || !u.alive || u.isStruct || u.gone) continue;
    const ax = p.x < 0 ? -p.x : p.x, az = p.z < 0 ? -p.z : p.z;
    if (ax <= L && az <= L) continue;
    // 四十m より先は、置いて飾る兵（待つだけ）は触らず、動く兵（行き先・攻め・進みの下知）だけ内へ（設楽原 act bot 0347 の273秒：内藤隊の騎馬衆が (808,570) に置かれ、端 740 へ一息に戻った）
    if ((ax >= F || az >= F) && !(u.moveTo || u.group && u.group.order && u.group.order !== 'hold')) continue;
    if (ax > L) p.x = p.x < 0 ? -L : L;
    if (az > L) p.z = p.z < 0 ? -L : L;
    if (u.mesh) { u.mesh.position.x = p.x; u.mesh.position.z = p.z; }
  }
}
// 戦の update は途中で返る道が多い（締め・追撃・場面替え）ので、update の外から包んで、どの道で返っても一コマの終わりに一度だけ見る
export function sweepAfterUpdate(Battle) {
  const P = Battle?.prototype; if (!ON || !P || P._k1305sweep) return;
  const o = P.update; P._k1305sweep = true;
  P.update = function (...a) { const r = o.apply(this, a); try { fieldSweep(this); } catch (e) { /* 見張りだけ */ } return r; };
}
