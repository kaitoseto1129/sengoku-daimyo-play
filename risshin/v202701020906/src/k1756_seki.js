// 12/31 K1756②（クラウド K1843 の係・三編 65 戦の数え）：任務の相手の席。
//   本物の兵の上限 150 は早い者勝ちで、60 戦が開戦の支度で席を使い切り、後から組む小さな組（伊賀の丹羽の先手 15・越前の滝川の手 7・三木の番の列 9）が 1〜2 人に削られていた。
//   本人の 40m 内に組む十六人までの味方の組（後詰の番号の列・行軍の列は除く）が削られる時だけ、遠い（60m 外）名の無い味方から席を渡す。
//   遠い味方が居ない戦（越前は本人の横の 64 人の先手が席を持つ）は、二十人を超える大きな組の余りから渡す。
//   戦わない組（aggro 0）へは渡さない：手取川の秀吉の手は始めの段で離陣し、川を守る丹羽・前田の手が八人減って負けが 12 本中 1→3 本に増えた。
//   noSeat を書いた組へも渡さない（雑賀の堀の先手：杭を外す所の横に十五人が固まり、杭が進まず時間切れになった一本があった）。
//   外した人数の分しか通さないので、立つ兵の合計は増えない。敵は減らさない。外すのは開戦の支度の間だけ（映っている兵は消えない）。一戦 24 人まで。?k1756sk=0 で前
export const K1756SK = !(typeof location !== 'undefined' && /[?&]k1756sk=0(&|$)/.test(location.search));
const NEAR = 40, FAR = 60, SMALL = 16, MAX = 24, BIG = 20;
const BACK = /(後ろ|後備え|後詰|二の備|脇備え|控え|囲み|備え?|陣)[^（]*[ 　][一二三四五六七八九十\d]+$|行軍の列/;   // 厚みを見せる番号の列（席を渡す側）
const partner = (g) => !g.isPlayerSquad && !g.isTomo && !g.civ && !g.noAI && !g.hidden && g.aggro !== 0 && !g.noSeat && !BACK.test(g.name || '');
// need 人分の席を空けて、空いた数を返す。n0：その組に書いた人数
export function yieldSeats(A, g, n0, need) {
  if (!K1756SK || !(need > 0) || !(n0 > 0) || n0 > SMALL || !g.anchor || !partner(g)) return 0;
  const me = A.units.find((u) => u.isPlayer), P = me?.pos; if (!P || g.team !== me.team) return 0;
  if (Math.hypot(g.anchor.x - P.x, g.anchor.z - P.z) > NEAR) return 0;
  need = Math.min(need, n0, MAX - (A._k56y || 0)); if (need <= 0) return 0;
  if ((A.time || 0) >= 0.5) return 0;   // 開戦の支度の間だけ（まだ一枚も描いていない＝映っている兵は消えない）
  const go = [];
  for (const q of A.groups) {
    if (q === g || q.team !== g.team || q._k56 || q.isPlayerSquad || q.isTomo || q.civ || q.hidden || q.path || q.capKeep || q._ckLeft > 0 || !(q.count > 5) || (q.noAI && !(q.count > BIG))) continue;
    const back = BACK.test(q.name || ''); let n = q.count - 5, nb = q.count - BIG;   // nb：近くでも渡せる、大きな組の余り
    for (let i = q.units.length - 1; i >= 0 && n > 0; i--) {
      const u = q.units[i];
      if (!u.alive || u.gone || u.name || u.type === 'busho' || u.isStruct || u.isTaisho || u === q.leader || u.fleeing || u.banner || u.look?.uma || u.target) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
      if (d < FAR || q.noAI) { if (nb-- > 0) { go.push([d - 1000, u]); n--; } continue; }
      go.push([d + (back ? 1000 : 0), u]); n--;
    }
  }
  go.sort((a, b) => b[0] - a[0]);
  const out = go.slice(0, need); for (const [, u] of out) A.despawn(u);
  g._k56 = true; A._k56y = (A._k56y || 0) + out.length;
  return out.length;
}
