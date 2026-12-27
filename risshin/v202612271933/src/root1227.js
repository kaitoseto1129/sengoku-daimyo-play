// 12/27 重さの根 R1（docs/specs/perf_root_1227.md・?root1227=1 の時だけ・既定は切）：休みの列。
//   体のある兵は、休んでいても遠景でも、毎コマ全員が兵の一歩（units.js _unitStep）を通っていた（設楽原：体 427 のうち毎コマ動かす者 89）。
//   画面の外に居る「遠景の兵（farSim）・質を落とした兵（qualityAbstract）・戦が休ませた兵（idleSkip）」だけ、番号でずらして四コマに一度通し、
//   休んだ間の時間をまとめて渡す（位置・時計は同じだけ進む）。映っている兵・名のある者・本人・打たれている者・倒れかけの者は一切触らない（毎コマのまま）。
//   遠近の選び直しのコマ（0.4 秒ごと）は全員を通す（遠景へ回す・戻すの決まりは前のまま）。
export const ROOT1227 = typeof location !== 'undefined' && /[?&]root1227=1(&|$)/.test(location.search);
const LAST = new Float64Array(65536);   // 兵の番号（下 16 桁）→ 前に一歩を通した時の軍の時計（兵に字を足さない）
export const rootStat = { skip: 0, step: 0, skip2: 0 };
// 12/27 二本目（R1 の続き・同じ旗）：画面の外で本人から 15m より遠い「毎コマ動かす兵」は二コマに一度。
//   数（描かず・30〜90 秒・一歩あたり）：大河内 兵の一歩 267 のうち この組 97（兵の一歩の時間の 46%）・設楽原 62・比叡山 33。
//   休んだ分の時間はまとめて渡す。一度に渡す時間は 0.105 秒まで・その間に進む道のりは 0.35m まで（＝今までの一歩の上限 1/15 秒×走り 5m/s と同じ。塀・柵を飛び越えない）。
//   斬り合い・構え・打たれ・よろけ・突撃・逃げ・馬上・登り・建物の中・陣中・本人を狙う者・本人の組は毎コマのまま。
//   ?root1227b=0 で二本目だけ切る
const ROOTB = typeof location !== 'undefined' && !/[?&]root1227b=0(&|$)/.test(location.search);
const NEAR2 = 15 * 15, STEP_MAX = 0.105, MOVE_MAX2 = 0.35 * 0.35;
// 返す数＝この兵に渡す dt。0 ならこのコマは通さない
export function rootRest(army, u, dt, doLod) {
  const i = u.id & 65535, t = army.time;
  if (doLod || !u.offscreen || !u.alive || u.dying || u.isPlayer || u.isSub ||
      u.isCourier || u.hit || u.stagger > 0 || u.atk || u.swing || u.bind || u.dragging || u.climb) { LAST[i] = t; rootStat.step++; return dt; }
  if (u.farSim || u.qualityAbstract || u.idleSkip) {
    if (u.name) { LAST[i] = t; rootStat.step++; return dt; }   // 一本目の決まりのまま：名のある者は四コマに一度にしない
    if ((army.frameNo + u.id) & 3) { rootStat.skip++; return 0; }
  } else {
    // 毎コマ動かす兵：画面の外・15m より遠い・静かな者だけ二コマに一度（名のある者・櫓の上の守りも、斬り合っていなければ同じ）
    const P = army.playerUnit, tg = u.target, g = u.group;
    if (!ROOTB || !P || u.mounted || u.charging || u.fleeing || u.naka || u.jinchu || u.contactStopT > 0 || u.slipT > 0 ||
        tg && (tg.isPlayer || tg.isSub) || g && (g.isPlayerSquad || g.routed) ||
        (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2 <= NEAR2 || !(u.camD > 15)) { LAST[i] = t; rootStat.step++; return dt; }
    if ((army.frameNo + u.id) & 1) {
      const w = t - LAST[i] + dt;   // 次のコマに通す時に渡す時間
      if (w <= STEP_MAX && (u.vel.x * u.vel.x + u.vel.z * u.vel.z) * w * w <= MOVE_MAX2) { rootStat.skip2++; return 0; }
    }
  }
  const d = t - LAST[i]; LAST[i] = t; rootStat.step++;
  return d > 0 && d < 0.3 ? d : dt;
}
if (typeof window !== 'undefined') window.__rootStat = rootStat;
