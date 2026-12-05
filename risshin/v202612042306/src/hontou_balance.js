// 1.11③（kaito 12/04「史実で勝つ戦でも手を抜けないように。味方の各体と敵が本気でぶつかり殺し合う。余裕に見せない」）
// 描かずの数え（prototype/tools/_k111_hontou.mjs）で、桶狭間の本人の五十m の内は味方が敵の約1.8倍いて、
// 討たれは 味方48：敵171（戦っている敵ばかりが倒れ、逃げる背ではない）。数で押し潰すので味方が余裕に見えた。
// 本人の五十m の内で味方が敵より多い間だけ、味方の兵の受ける傷を「味方÷敵」の1.4乗倍（上限2.5）にする。
// 遠くの戦い・数で負けている所・城攻めで受けの倍を決めた戦（def.allyTaken）・def.hontou===false の戦は変えない。?hontou=0 で前。
const OFF = typeof location !== 'undefined' && /[?&]hontou=0/.test(location.search);
const R = 50, CAP = 2.5;

export function hontouTaken(army, t) {
  if (OFF) return 1;
  const def = army.world && army.world.def;
  if (!def || def.allyTaken || def.hontou === false) return 1;
  const P = army.playerUnit;
  if (!P || !P.alive || t.team !== P.team) return 1;
  if ((t.pos.x - P.pos.x) ** 2 + (t.pos.z - P.pos.z) ** 2 > R * R) return 1;
  if (!(army.time - (army._hontouT ?? -9) < 1)) {
    army._hontouT = army.time;
    let a = 0, e = 0;
    army.forNear(P.pos.x, P.pos.z, R, (o) => {
      if (!o.alive || o.isPlayer || o.civ || o.isStruct || o.dying || o.team > 1) return;
      if (o.team === P.team) a++; else if (!o.fleeing) e++;
    });
    army._hontouK = a > e && e >= 4 ? Math.min(CAP, (a / e) ** 1.4) : 1;
  }
  return army._hontouK || 1;
}
