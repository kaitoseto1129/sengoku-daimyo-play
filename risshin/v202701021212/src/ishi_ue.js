// 石・丸太を落とす前の判定（ほかの物を読み込まない。siege_feel.js・siege_rocks.js・小谷・岩石城が通る）
// 12/31 kyou6（kaito K432「兵もいないのに門から岩のような物が流れてくる。消す」）：石・丸太を落とす所は、どの作りも落とす前にここを通す。
//   落とし口 (x,z) から r の内に、戦える守り手が居なければ落とさない（塀の上から投げる作りは 14m。坂を転がす作りは 30m＝岩屋城は 22m 上から転がし、守り手は 14〜28m に居た。居ない石は 59m 以上か 60m の内に無し）。?k6top=0 で前
export const K6TOP = !(typeof location !== 'undefined' && /[?&]k6top=0\b/.test(location.search));
const _ue = { team: 0, x: 0, z: 0, d: 0 };
function ueVisit(u) { if (u.team !== _ue.team || !u.alive || u.isStruct || u.fleeing || u.gone || u.downed) return; const d = Math.hypot(u.pos.x - _ue.x, u.pos.z - _ue.z); if (d < _ue.d) _ue.d = d; }
export function ueNiHito(rt, team, x, z, r = 14) {
  _ue.team = team; _ue.x = x; _ue.z = z; _ue.d = Infinity;
  rt.army.forNear(x, z, globalThis.__ishi ? 60 : r, ueVisit);
  const ok = _ue.d <= r;
  if (globalThis.__ishi) globalThis.__ishi.push(['saka', Math.round(rt.t), ok ? 1 : 0, Math.round(_ue.d)]);   // 数える道具（tools/_kyou6_ishi.mjs）だけ
  return ok || !K6TOP;
}

// 12/30〜31 kyou6（根来の大門・担ぎ手の傷を元ごとに数えた：八割近くが石）：楼の守り手を討っても、門の内の地に立つ敵が一人居れば門と塀の上から石が落ち続け、丸太の組を倒していた
//   （kaito K432「兵もいないのに門から岩」と同じ形）。一番高い守り手が門・塀・台の上か、的より 2m 上の地に立つ間だけ石を落とす（矢と鉄砲の一斉射は同じ）。?k6top=0 で前
export function noTop(rt, g, v) {
  const top = !!g.perch || g.pos.y > rt.world.heightAt(g.pos.x, g.pos.z) + 2 || g.pos.y > v.pos.y + 2;
  if (globalThis.__ishi) globalThis.__ishi.push(['mon', Math.round(rt.t), top ? 1 : 0]);   // 数える道具（tools/_kyou6_ishi.mjs）だけ
  return K6TOP && !top;
}
