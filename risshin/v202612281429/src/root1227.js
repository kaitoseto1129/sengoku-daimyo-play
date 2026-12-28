// 12/27 重さの根 R1（docs/specs/perf_root_1227.md・?root1227=1 の時だけ・既定は切）：休みの列。
//   体のある兵は、休んでいても遠景でも、毎コマ全員が兵の一歩（units.js _unitStep）を通っていた（設楽原：体 427 のうち毎コマ動かす者 89）。
//   画面の外に居る「遠景の兵（farSim）・質を落とした兵（qualityAbstract）・戦が休ませた兵（idleSkip）」だけ、番号でずらして四コマに一度通し、
//   休んだ間の時間をまとめて渡す（位置・時計は同じだけ進む）。映っている兵・名のある者・本人・打たれている者・倒れかけの者は一切触らない（毎コマのまま）。
//   遠近の選び直しのコマ（0.4 秒ごと）は全員を通す（遠景へ回す・戻すの決まりは前のまま）。
export const ROOT1227 = typeof location !== 'undefined' && /[?&]root1227=1(&|$)/.test(location.search);
const LAST = new Float64Array(65536);   // 兵の番号（下 16 桁）→ 前に一歩を通した時の軍の時計（兵に字を足さない）
export const rootStat = { skip: 0, step: 0, skip2: 0, skip8: 0 };
// 12/27 二本目（R1 の続き・同じ旗）：画面の外で本人から 15m より遠い「毎コマ動かす兵」は二コマに一度。
//   数（描かず・30〜90 秒・一歩あたり）：大河内 兵の一歩 267 のうち この組 97（兵の一歩の時間の 46%）・設楽原 62・比叡山 33。
//   休んだ分の時間はまとめて渡す。一度に渡す時間は 0.105 秒まで・その間に進む道のりは 0.35m まで（＝今までの一歩の上限 1/15 秒×走り 5m/s と同じ。塀・柵を飛び越えない）。
//   斬り合い・構え・打たれ・よろけ・突撃・逃げ・馬上・登り・建物の中・陣中・本人を狙う者・本人の組は毎コマのまま。
//   ?root1227b=0 で二本目だけ切る
const ROOTB = typeof location !== 'undefined' && !/[?&]root1227b=0(&|$)/.test(location.search);
const NEAR2 = 15 * 15, STEP_MAX = 0.105, MOVE_MAX2 = 0.35 * 0.35;
// 12/27 軽くする28案の8「今の段の備だけ本物で動く」（docs/specs/gouri_light_1227.md の案8・同じ旗）：待つ備（持ち場で待つ組＝order が hold か stay・fixed。real_focus.js の眠らせと同じ見方）の
//   名の無い兵が、画面の外・本人から 15m より遠く・相手を持たず・立ち止まっている間は四コマに一度（上の二本目は二コマに一度）。休んだ分の時間はまとめて渡す（0.21 秒まで）。
//   兵は消さない・替えない（体も旗もそのまま・映れば毎コマへ戻る）。相手を持った・打たれた・歩き出した・組が動き出した（move・attack）・崩れたら、その場で前の刻みへ戻る。
//   数（描かず 240 秒）：待つ備の静かな兵の一歩は一コマの 天王寺 27.4%・関ヶ原 15.6%・上田 11.4%、うち画面の外 10.8%・10.5%・5.2%。?gouri8=0 でこの案だけ切る
const GOURI8 = typeof location !== 'undefined' && !/[?&]gouri8=0(&|$)/.test(location.search);
const WAIT_MAX = 0.21, STILL2 = 0.1 * 0.1;
//   馬上の兵は二本目では毎コマのままだった（関ヶ原：画面の外の待つ備の一歩 222,130 回のうち馬上 93,979 回＝一コマの 4.3%）。待つ備で立ち止まっている間だけ、名無しは四コマ・名のある者は二コマに一度へ入れる
export const gouri8Wait = (u, g, tg) => GOURI8 && !!g && !tg && (g.order === 'hold' || !!g.stay || !!g.fixed) && g.order !== 'move' && g.order !== 'attack' &&
  u.vel.x * u.vel.x + u.vel.z * u.vel.z <= STILL2;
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
    const P = army.playerUnit, tg = u.target, g = u.group, w8 = gouri8Wait(u, g, tg);
    if (!ROOTB || !P || u.mounted && !w8 || u.charging || u.fleeing || u.naka || u.jinchu || u.contactStopT > 0 || u.slipT > 0 ||
        tg && (tg.isPlayer || tg.isSub) || g && (g.isPlayerSquad || g.routed) ||
        (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2 <= NEAR2 || !(u.camD > 15)) { LAST[i] = t; rootStat.step++; return dt; }
    if (w8 && !u.name) {
      if ((army.frameNo + u.id) & 3) { if (t - LAST[i] + dt <= WAIT_MAX) { rootStat.skip8++; return 0; } }
    } else if ((army.frameNo + u.id) & 1) {
      const w = t - LAST[i] + dt;   // 次のコマに通す時に渡す時間
      if (w <= STEP_MAX && (u.vel.x * u.vel.x + u.vel.z * u.vel.z) * w * w <= MOVE_MAX2) { rootStat.skip2++; return 0; }
    }
  }
  const d = t - LAST[i]; LAST[i] = t; rootStat.step++;
  return d > 0 && d < 0.3 ? d : dt;
}
// 12/28 三本目（R4・同じ旗）：戦の始めの五秒の山（30ms 超の歩の 66〜79% がここ）は、更新の道が冷えたまま走るのが元。
//   読み込みの札の裏（battle.js warmStep の終わり）で、時を進めない一歩（dt 0・何も押さない入力＝warmStep が前から九度まで回している物と同じ）を
//   あと六十度まで・0.9 秒まで回して、兵の一歩・骨・札・カメラの道を温める。戦の時計・兵の位置は進まない。?root1227w=0 で三本目だけ切る
//   12/28 五回目：測り直すと効いていなかった（大河内の始めの百歩の 30ms 超 9→9・読み込みだけ 0.65〜0.9 秒 延びる）ので既定は切。?root1227w=1 の時だけ回す
const ROOTW = typeof location !== 'undefined' && /[?&]root1227w=1(&|$)/.test(location.search);
export function rootWarm(b, input) {
  if (!ROOTW) return;
  const t0 = performance.now(); let k = 0;
  for (; k < 60 && b.t === 0 && !b.over && !b.ended && performance.now() - t0 < 900; k++) b.update(0, input, 0);
  rootStat.warm = k; rootStat.warmMs = Math.round(performance.now() - t0);
}
// 12/28 四本目（R4・同じ旗）：始めの札（戦の名・両軍・始める釦）が出ている間の暇に温める。
//   札の裏では兵がまだ一度も描かれず、映っているかの決まりが軽い道に落ちるので、開戦で通る重い道が温まらなかった（紙の「R4 の二本目の下調べ」）。
//   読み込みの札が閉じ、布陣の画面・始めの札・開戦前の一時停止で待っている間（戦の時計は 0 のまま）だけ、暇な間（requestIdleCallback）に時を進めない一歩を一つずつ・六十度まで回す。
//   始める釦が押されたら（札が閉じたら・時計が進んだら）その場でやめる。始めの札の無い戦・途中からの続きは何もしない。読み込みは延びない。?root1227i=0 で四本目だけ切る
const ROOTI = typeof location !== 'undefined' && !/[?&]root1227i=0(&|$)/.test(location.search);
export function rootWarmIdle(b, input) {
  if (!ROOTI || typeof window === 'undefined' || typeof document === 'undefined' || b._rootWI) return;
  b._rootWI = 1; rootStat.idle = 0; rootStat.idleMs = 0; rootStat.idleMax = 0;
  const g = b.game, hud = b.hud, born = performance.now(); let n = 0, seen = 0;
  const later = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 300 }) : (f) => setTimeout(f, 60);
  const tick = () => {
    if (n >= 60 || b.t !== 0 || b.over || b.ended || b.disposed || !g || g.battle !== b || performance.now() - born > 30000) return;
    const ld = document.getElementById('loading'), it = document.getElementById('intro');
    const rest = (hud.introWaiting && it && !it.hidden) || !!g.deployment || !!g.paused;   // 始めの札・布陣・開戦前の一時停止＝戦の時計が 0 のまま待っている間
    if ((!ld || ld.hidden) && rest && !g.gungiOn && !document.hidden) {
      if (++seen > 3) {   // 札が出てから三度の暇を待つ（その間に後ろの戦場が一度描かれ、兵の映り・遠近が決まる）
        const gate = b._goGateOff, iw = hud.introWaiting, t0 = performance.now(); hud.introWaiting = false; b._goGateOff = true;
        try { b.update(0, input, 0); n++; } catch (e) { n = 99; } finally { if (hud.introWaiting === false) hud.introWaiting = iw; b._goGateOff = gate; }
        const ms = performance.now() - t0; rootStat.idle = n; rootStat.idleMs = Math.round(rootStat.idleMs + ms); if (ms > rootStat.idleMax) rootStat.idleMax = Math.round(ms);
      }
    } else if (seen > 3 && n > 0 && !rest) return;   // 待ちが明けた＝開戦。もう回さない
    later(tick);
  };
  later(tick);
}
if (typeof window !== 'undefined') window.__rootStat = rootStat;
