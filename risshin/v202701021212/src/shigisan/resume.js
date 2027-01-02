// ======================================================================
// 信貴山城の戦い　途中の記録を段3より後（土橋・城内・本丸・炎上・続きの段）にも（12/26 JPjoy・docs/status/jpjoy/tsuzuki_shigi.md）
//   前は段3（大手の木戸・約75秒）より後は書かれず、後のどこで閉じても木戸まで戻った（本丸の段で閉じると 200〜700 秒のやり直し）。
//   段の関数を順に流して、門・打って出・曲輪の持ち主・後詰め・火を作り直す。段1〜3 の記録と続け方は変えない。?k1226sr=0 で前
// ======================================================================
import { readCheckpoint, cpSeen } from '../battle_checkpoint.js';

// 1/2 置き去りの枝 jpjoy/tsuzuki-shigi を今の main に当て直した（kaito2 T9）。既定は切：?k0102sg=1 の時だけ入る（?k1226sr=0 でも切れる）
const ON = /[?&]k0102sg=1(&|$)/.test(globalThis.location?.search || '') && !/[?&]k1226sr=0(&|$)/.test(globalThis.location?.search || '');

export function installResume(def, ctx) {
  if (!ON) return false;
  const { GATE, RIDGE1, TOP } = ctx;
  const POST = { x: TOP.x, z: TOP.z + TOP.r + 7 };
  const saved = () => readCheckpoint()?.flags || {};
  const drop = (rt, obj, mark) => { rt.objRemove?.(obj); rt.unmark?.(mark); };

  def.resumeSteps = [...def.resumeSteps, [3.2, 'rsSally'], [3.5, 'rsInterior'], [4, 'rsHonmaru'], ['4e', 'rsEnjou'], ['4m', 'rsMore']];
  def.cpMore = true;   // 続きの段（K674）の間も書く（'4m'＝続きの段の始まりからやり直す）

  // 退いている敵の数を組ごとに印に残す（記録の備の数は逃げる兵も数えるので、戻すと退いた兵がまた戦う形で生き返る。3.5 の段で百人余り）。
  //   書く直前に呼ばれる checkpointStep の中で、三秒に一度だけ数える
  const RUN = 'sgRun|';
  const keyOf = (g) => `${g.team}|${g.name || g.label || ''}`;
  const live = (g) => g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && !u.civ && !u.isStruct);
  const countRun = (rt) => {
    const F = rt.flags;
    if (!(rt.t - (F.sgRunT ?? -9) >= 3 || rt.t < F.sgRunT)) return;
    F.sgRunT = rt.t;
    for (const k of Object.keys(F)) if (k.startsWith(RUN)) delete F[k];
    for (const g of rt.army?.groups || []) {
      if (g.team === 0 || g.isPlayerSquad) continue;
      let n = 0;
      for (const u of live(g)) if (u.fleeing) n++;
      if (n) F[RUN + keyOf(g)] = (F[RUN + keyOf(g)] || 0) + n;
    }
  };
  // 続けた時：退いていた数だけ、描く前に外す（名のある者・討てない者は残す）。後の備の詰めが足さないよう、記録の数からも引く
  const dropRun = (rt, cp) => {
    const F = rt.flags, left = {};
    for (const k of Object.keys(F)) if (k.startsWith(RUN)) { left[k.slice(RUN.length)] = F[k]; delete F[k]; }
    const keep = { ...cp?.groups };
    for (const [k, n0] of Object.entries(left)) {
      let n = n0;
      for (const g of rt.army.groups) {
        if (n <= 0 || g.isPlayerSquad || keyOf(g) !== k) continue;
        for (const u of live(g).reverse()) { if (n <= 0) break; if (u.name || u.invuln) continue; rt.army.despawn?.(u); n--; }
      }
      if (keep[k] !== undefined) keep[k] = Math.max(0, keep[k] - (n0 - n));
    }
    if (cp?.groups) cp.groups = keep;
  };

  // 記録の段の名。終幕に入った後は、どの段とも違う名にして書かない（前の記録が残る）
  def.checkpointStep = (rt) => {
    const F = rt.flags;
    if (F.ending || F.endPending || F.k652m === 'done') return 'sg-end';
    if (F.step >= 3.2) countRun(rt);
    if (F.k652m === 'on') return '4m';
    if (F.step === 4 && F.kousanDone && F.paceEnjou) return F.enjouDone ? 'sg-end' : '4e';
    return F.step;
  };

  def.rsSally = function (rt) { this.sallyOut(rt); };
  def.rsInterior = function (rt) { if (rt.flags.step === 3.2) this.tsukeiri(rt); else this.interior(rt); };
  def.rsHonmaru = function (rt) {
    const F = rt.flags, c = saved();
    // 逆寄せの段は済んだ物にする（本丸の段に入れるのは済んだ後だけ）。行き道の選びは段に入る前に要る
    if (F.paceKaeshi) { F.kaeshiDone = true; drop(rt, 'kaeshi', 'kaeshiK'); }
    F.lowerTaken = true; F.innerDone = true; F.innerRoute = c.innerRoute || 'ridge2';
    F.lowerBypass = !!c.lowerBypass; F.lowerFar = !!c.lowerFar;
    rt.unmark('rg1');
    this.honmaru(rt);
  };
  // 打って出を払った後。炎上の見届けは毎コマの条件（kousanDone と南口に着いた印）で始まる
  def.rsEnjou = function (rt) { rt.flags.kousanDone = true; drop(rt, 'kousan', 'kousanL'); };
  // 続きの段：降伏の勧めと炎上は済み。火だけ点け直し、南口に立てば毎コマの締め（win）が続きの段を始める
  def.rsMore = function (rt) {
    const F = rt.flags;
    this.rsEnjou(rt);
    F.enjouDone = true;
    F.paceEnjou = { update() {} };
    rt.obj('main', '火の回った本丸の南口の外で、味方と敵を食い止めよ', 'main');   // 炎上の段の札（出し直さないと、続きの段の後も「南口へ攻め入る」のまま）
    F.enjouFires = [[TOP.x + 8, TOP.z + 4, 1.8], [TOP.x - 9, TOP.z + 2, 1.5]].map(([x, z, size]) => rt.world.addFire?.(x, z, { size, h: 1.2, blackSmoke: true }));
  };

  // 続けた時に本人を置く所（段3まではこれまで通り前の段の行き先）
  def.resumeAt = (rt, step, from) => {
    if (step === 3.2) return { x: GATE.x, z: GATE.z + 8 };
    if (step === 3.5) return { x: GATE.x, z: GATE.z + 6 };
    if (step === 4) return saved().lowerFar ? { x: -48, z: -132 } : { x: RIDGE1.x, z: RIDGE1.z + RIDGE1.r };
    if (step === '4e' || step === '4m') return POST;
    return from;
  };

  // 保存の flags を戻した後。印だけ戻って、下知・火・寝返り・道案内が戻らない所を直す
  const after0 = def.afterResume;
  def.afterResume = function (rt) {
    after0?.call(this, rt);
    const F = rt.flags, cp = readCheckpoint();
    if (!(F.step >= 3.2)) return;
    dropRun(rt, cp);
    F.sallyFocusPK = false;   // 打って出を本人へ向け直す
    F.sallyYZ = false; F.sallyNR = false;   // 打って出の固さ・崩れ止めは組の側に掛ける物で記録に残らない。印だけ戻ると掛け直されないので外す
    F.rg1Out = false;         // 曲輪の守りは、本人が寄れば改めて口へ打って出る
    // 道案内は段の始まりの所から（本人もそこに置く）
    if (F.castleRoute?.length > 1) {
      F.castleGuideI = 1; F.lowerGuideI = 0;
      F.castleGuideReturning = F.castleGuideArrived = F.castleGuideLeaving = F.castleGuideBlocked = false;
      F.castleGuidePoint.x = F.castleRoute[1][0]; F.castleGuidePoint.z = F.castleRoute[1][1];
    }
    if (F.kousanDone) drop(rt, 'kousan', 'kousanL');
    if (F.kaeshiDone) {
      drop(rt, 'kaeshi', 'kaeshiK');
      // 逆寄せを払って本丸の下知を待つ三秒の間に閉じた記録
      if (F.step === 3.5 && F.lowerTaken) this.honmaru(rt);
    }
    // 三の丸の寝返りは印だけ戻ると鉄砲組が敵のままになる
    if (F.betrayed && F.mori && F.mori.team !== 0) {
      const at = F.betrayalAt, say = rt.say, banner = rt.banner;
      rt.say = () => {}; rt.banner = () => {};
      try { F.betrayed = false; this.betrayal(rt); } finally { rt.say = say; rt.banner = banner; }
      if (Number.isFinite(at)) F.betrayalAt = at;
    }
    rt._sgRows = { saved: { ...cp?.groups }, held: new Set(), until: rt.t + 120 };   // 下の fujinRowHold
    // 続きの段の寄せは続きの段が改めて出す。記録の数から作った写し（cpRefill）は残さない（二重になる）。描く前なので消えて見えない
    if (cp?.step === '4m') {
      const A = rt.army, keep = { ...cp.groups };
      for (const g of A.groups) {
        if (!g.cpRefill || g.team === 0) continue;
        delete keep[keyOf(g)];
        for (const u of [...g.units]) A.despawn?.(u);
      }
      cp.groups = keep;
    }
  };

  // 続けた最初のコマは布陣の表の行がまだ並んでいず（flags._fj が無い）、共通の見張り（holdRows）が掛かる前に立つので、討ち尽くした備が
  //   本人の三十数m 先の映る所へ湧いた（3.5 で 36〜55 人）。記録に名のある備（一度立った備。残りは共通の手が描く前に作り直す）の行は続けた後の二分は立てず、過ぎてから行の所が映っていない時に返す
  const hold0 = def.fujinRowHold;
  def.fujinRowHold = function (rt, r) {
    if (hold0?.call(this, rt, r)) return true;
    const H = rt._sgRows;
    if (!H) return false;
    const k = `${r.side === 1 ? 1 : 0}|${r.name}`;
    if (!H.held.has(k)) {
      if (rt.t > H.until || !(k in H.saved)) return false;
      H.held.add(k);
      return true;
    }
    if (rt.t <= H.until) return true;
    const h = Math.max(r.w || 20, r.d || 10) / 2;
    if ([[0, 0], [h, 0], [-h, 0], [0, h], [0, -h]].some(([x, z]) => cpSeen(rt, { pos: { x: r.x + x, y: rt.world?.heightAt?.(r.x + x, r.z + z) ?? 0, z: r.z + z } }))) return true;
    H.held.delete(k);
    return false;
  };

  // 長く開いた iPhone は段の境で頁を読み直す（main.js __cpStepHook）。足した段では前と同じく読み直さない
  def.sgNoStepReload = true;
  const hook = globalThis.__cpStepHook;
  if (hook && !hook.sgWrapped) {
    const w = (rt) => { if (rt.def?.sgNoStepReload && !(rt.flags.step <= 3)) return; hook(rt); };
    w.sgWrapped = true;
    globalThis.__cpStepHook = w;
  }
  return true;
}
