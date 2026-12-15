// ======================================================================
// 桶狭間：義元の首を殿の馬の先に下げて引き揚げる（renraku 12/09 kaito「桶狭間も詳細に」・docs/direction/okehazama.md 9章 8:30・11章・13章 4）
//   『信長公記』首巻：討ち取った義元の首を馬の先に持たせて、その日のうちに清洲へ急いだ。
//   前は首を挙げた声だけで、引き揚げの道に首の絵が無かった。討取りの七秒後から、殿（信長）の馬の鞍の前輪に
//   白布に包んだ首を下げ、組の旗へ引き揚げる殿の後ろ姿で見せる。本人が殿の 40m 内に入った時に一度だけ組頭が声をかける。
//   首は見せない（白布の包みだけ・kubimodo.js と同じ形）。余韻（yoin.js）の首実検で首桶に納まるので、そこで包みは外す。
//   主君（信長）で遊ぶ時・今川の側（i10）は出さない。字の札は出さない。?k_kubikage=0 で前（起きない）。
// 入れ方：okehazama/index.js の tick で、勝ちの後に毎コマ tick(rt)。
// ======================================================================
import { SH } from './side.js';
import { makeBundle } from './kubimodo.js';

const OFF = typeof location !== 'undefined' && /[?&]k_kubikage=0(&|$)/.test(location.search);
const ready = (u) => !!u && u.alive && !u.gone && !u.woundOut && !u.downed;

function lordOf(rt) { return rt.flags.nob?.units.find((u) => u.name === '織田信長') || null; }

// 鞍の前輪の左の四方手（馬の首の付け根の脇・高さ 1.05m）
function hang(rt, u, o) {
  const h = u.heading || 0, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
  const x = u.pos.x + fx * 0.62 - rx * 0.3, z = u.pos.z + fz * 0.62 - rz * 0.3;
  o.position.set(x, (u.pos.y || rt.world.heightAt(u.pos.x, u.pos.z)) + 1.05, z);
  o.rotation.set(0, h, Math.sin(rt.army.time * 5 + 1.3) * 0.14 * Math.min(1, u.moving || 0.3));
}

export function tick(rt) {
  if (OFF || rt.G?.lord || SH.flip) return;
  const F = rt.flags;
  if (!F.victory || F.returnT == null) return;
  const S = F.kubikage || (F.kubikage = { ph: 0 });
  if (S.ph === 9) return;
  const lord = lordOf(rt);
  // 余韻（首実検）に入ったら、首は首桶へ。包みを外して終わる
  if (F.ending || rt.over || !ready(lord) || !lord.mounted) { end(S); return; }
  if (S.ph === 0) {
    if (rt.t - F.returnT < 7) return;
    try { S.b = makeBundle(); rt.scene.add(S.b); } catch (e) { S.ph = 9; return; }
    S.ph = 1;
  }
  hang(rt, lord, S.b);
  if (!S.said) {
    const P = rt.player?.u?.pos;
    if (P && Math.hypot(P.x - lord.pos.x, P.z - lord.pos.z) < 40 && !rt.army.nearestEnemy?.(rt.player.u, 10, (o) => o.alive && !o.gone && !o.fleeing)) {
      S.said = true;
      rt.say('組頭 源八', '見よ、殿が今川殿の御首を馬の先に下げて引き揚げなさる', 3.2);
      rt.after(3.6, () => { if (!rt.over && !F.ending) rt.say('織田の兵', '清洲へ急げとの仰せじゃ！', 2.2); });
    }
  }
}

function end(S) {
  if (S.b) { S.b.parent?.remove(S.b); S.b = null; }
  S.ph = 9;
}
