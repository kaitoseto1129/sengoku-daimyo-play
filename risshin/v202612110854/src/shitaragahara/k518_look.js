// おかしい所 518（設楽原 042〜064秒「大宮前の柵で真田隊を止める 0/4 の間、柵の外に敵が一人も見えない」・12/10 クラウドわ）
//   描かずの探り（prototype/tools/_k518_probe.mjs・携帯）：真田の竹束の列は柵の東 30〜77m を本人の真東へ寄せていたが、
//   本人は柵の内の持ち場まで北へ歩いて来たので目は柵に沿って北を向いたまま（向き 0.41,-0.88）、視野の内の柵の外の敵は 41〜80秒ずっと 0 人だった。
//   → 段②の間に一度だけ、本人が柵の内の持ち場の三十m 内に居て、真田の徒歩・騎馬が六十五m 内まで寄せ、目がそちらから三十五度より外れている時、
//     目を寄せ手の塊へ向ける（田野・鳶ヶ巣の「一度だけ向ける」と同じ型。その後は指でだけ変わる）。字は足さない。?k518=0 で前
const ON = !(typeof location !== 'undefined' && /[?&]k518=0/.test(location.search));
const adiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

export function k518Look(rt, g, post, fenceX) {
  if (!ON) return;
  const N = rt.flags.nf, P = rt.player, u = P?.u;
  if (!N || N.k518 || !g || !u?.alive || rt.over) return;
  if (P.aiming || P.cmdOpen || P.radial) return;
  if (u.pos.x > fenceX - 1 || Math.hypot(u.pos.x - post.x, u.pos.z - post.z) > 30) return;
  let n = 0, sx = 0, sz = 0;
  for (const q of [g, g.cavalry]) if (q) for (const x of q.units) {
    if (!x.alive || x.gone || x.fleeing || x.pos.x < fenceX) continue;
    if (Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z) < 65) { n++; sx += x.pos.x; sz += x.pos.z; }
  }
  if (n < 3) return;
  N.k518 = rt.t;
  const want = Math.atan2(sx / n - u.pos.x, sz / n - u.pos.z);
  if (Math.abs(adiff(P.yaw, want)) < 0.6) return;   // もう視野に入っている
  P.yaw = want; P.camYawOff = 0;
}
