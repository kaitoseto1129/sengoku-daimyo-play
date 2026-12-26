// ======================================================================
// 有岡城 開幕の段：滝川の陣から上臈塚の木戸の外へ
// 構成：docs/oda15_plan_1108.md の 27（0〜3 城下・荒木村重謀反説明・官兵衛行方不明）。
// 流れ：堀端の竹束の端へ出て惣構えを見る（着くと塀の上の鉄砲が鳴り、上臈塚の砦の灯が見える・手柄）
//   → 上臈塚の木戸の前の竹束へ（既存の①）。砦の合図の後、早くても十八秒で木戸が内から開く。
// 移る間の出来事：謀反の説明・官兵衛の行方・鵯塚の砦の鉄砲・中西新八郎の合図。兵は増やさない。
// ======================================================================
import { sfx } from '../audio.js';
import { F84CTX } from '../f84_leak.js';   // 12/25 F84 ?f84ctx=1

export const KAIMAKU_END = 18;   // 竹束の寄せと硝煙を見せ、印に着いた後の長い待ちを作らない。

export function install(rt, ctx) {
  const F = rt.flags;
  const S = (F.arOpen = { t0: rt.t, atLook: false, done: false });
  const on = () => F.step === 0 && !F.ending && !rt.over;
  rt.obj('main', ctx.goal0, 'main', true);
  // 謀反と幽閉の知らせは本体の開戦時の台詞に任せ、合図までの出来事を短く収める。
  rt.after(10, () => {
    if (!on()) return;
    rt.army.playFar('volley', { x: ctx.gate.x + 40, z: ctx.gate.z + 300 }, 0.6);
    rt.say('足軽', '鵯塚で鉄砲じゃ。味方が敵を引きつけておる', 3.5);
  });
  rt.after(12, () => { if (on()) rt.say('使番', '官兵衛殿が今もご無事か、まだ分からぬ', 4); });
  rt.after(14, () => {
    if (!on()) return;
    sfx('horagai', 0.4);
    rt.say('物見', '上臈塚で松明を三度振った！　中西殿の合図じゃ', 4);
  });
}

function sawWall(rt, ctx, byPlayer) {
  const F = rt.flags, S = F.arOpen;
  if (S.atLook) return;
  S.atLook = true;
  rt.army.play('volley', { x: ctx.gate.x + 6, z: ctx.gate.z - 12 }, 0.9);
  const x = ctx.gate.x + 4, z = ctx.gate.z - 10;
  rt.army.smoke?.(x, rt.world.heightAt(x, z) + 4, z, -1, 0, 2.2);
  rt.say('滝川の組頭', byPlayer ? '伏せよ！　塀の上から鉄砲じゃ。上臈塚から入るぞ' : '塀の上から鉄砲じゃ！　上臈塚から入るぞ', 4.5);
  if (byPlayer) rt.award((t) => { if (!t.side.includes('堀端から惣構えの塀を見届けた')) t.side.push('堀端から惣構えの塀を見届けた'); }, '惣構えを見届けた');
  rt.obj('main', ctx.goal0, 'main', true);
}

// 毎コマ。
export function tick(rt, ctx) {
  const F = rt.flags, S = F.arOpen;
  if (!S || S.done) return;
  // 12/25 F84 ?f84ctx=1（K564・K727）：段の記録から続けた時（段①より先）は、開幕の筋書きをもう一度走らせない（前は戻した任務の札の上へ①の札「上臈塚の木戸の前で…」を出し直した）
  if (F84CTX && rt.resumedFrom !== undefined) { const mo = rt.flags.f84objs && rt.objectives?.find((o) => o.kind === 'main' && !o.state); if (F.step >= 1 || (mo && mo.text && mo.text !== ctx.goal0)) { S.done = true; return; } }   // 段0 の記録でも、戻した任務の札が①より先なら開幕は済んでいる
  const t = rt.t - S.t0, p = rt.player.u.pos, L = ctx.look;
  if (!S.atLook && rt.player.u.alive && Math.hypot(p.x - L.x, p.z - L.z) < 4) {
    // 屋根の上や塀の裏から、堀端へ寄った手柄を得ない。判定の場所は使い回す。
    const at = S.lookPost || (S.lookPost = { x: L.x, y: rt.world.heightAt(L.x, L.z), z: L.z });
    if (Math.abs(p.y - at.y) <= 3 && !rt.army.wallBetween(p, -1, at)) sawWall(rt, ctx, true);
  }
  if (!S.atLook && t >= 15) sawWall(rt, ctx, false);
  if (F.step >= 1) S.done = true;
}

// 竹束の持ち場と同じ高さで、塀を隔てず寄った時だけ①の到着とする。
export function atGate(rt, ctx) {
  const u = rt.player.u, p = u.pos;
  const at = { x: ctx.gate.x - 30, z: ctx.gate.z };
  at.y = rt.world.heightAt(at.x, at.z);
  return u.alive && Math.hypot(p.x - at.x, p.z - at.z) < 9
    && Math.abs(p.y - at.y) <= 3 && !rt.army.wallBetween(p, -1, at);
}

// 木戸を開けてよいか。時が来ても、本人が竹束の後ろへ寄るまで①を終えない。
export function mayOpen(rt, near) {
  const S = rt.flags.arOpen;
  if (!S) return near;
  const t = rt.t - S.t0;
  return S.atLook && t >= KAIMAKU_END && near;
}

export function pin(rt, ctx) {
  const S = rt.flags.arOpen;
  return S && !S.done && !S.atLook ? ctx.look : null;
}
