// K780（kaito 12/06「全ての戦が15分程度を想定しているのにミッション何もしなくても進んでしまう・簡単に少しの戦い・流れで終わってしまうのはよくない」）
//   全戦で共通の見張り：段（cpStep と右上の段階）が替わった時、その段の間に本人が何もしていなかったら（手を触れず・一人も討たず・
//   任務の印のそばにもいない）、段を進めた筋書きの時計を「時の打ち切り」とみなし、次の段へは進ませず負けで締める（味方の備が崩れて退く）。
//   本人が動いた・戦った・印の場で待った段は今まで通り進む。台詞で手を止められている間・選びの札・溜めの間は本人の落ち度に数えない。
//   ?k780off で前の通り（比べる時だけ）
import { cpStep } from './battle_checkpoint.js';
import { stageNow } from './stages.js';
import { missionTarget } from './mission_pin_target.js';

const OFF = typeof location !== 'undefined' && /[?&]k780off\b/.test(location.search);
const K902_OFF = typeof location !== 'undefined' && /[?&]k902=0\b/.test(location.search);
const DBG = typeof location !== 'undefined' && /[?&]k780dbg\b/.test(location.search);   // 確かめ：負けの訳に段の記録を足す
// kaito 12/11（kaito_play_1211.md 7・43）：開戦前の場（phase 'brief'・伏見の前夜〜朝の七十五秒など）は本人の手では進まない。
//   そこを見ていただけの本人を「任務の場に就かず」で負けにしない（伏見：手を触れずに前置きを見ると七十五秒で負け）。?k1211_brief=0 で前
const K1211B = !(typeof location !== 'undefined' && /[?&]k1211_brief=0\b/.test(location.search));
const K1303 = !(typeof location !== 'undefined' && /[?&]k1303=0\b/.test(location.search));
const MIN_STAGE = 20;   // これより短い段（つなぎ・幕の切り替え）は見ない
const ACT_SEC = 3;      // 本人が手を触れた秒がこれ以上あれば「した」
const NEAR_M = 20;      // 任務の印からこの内に居た秒が段の半分以上なら「印の場で待った」

function keyOf(rt) {
  let a = null, b = null;
  try { a = cpStep(rt); } catch (e) { a = null; }
  try { b = stageNow(rt)?.i ?? null; } catch (e) { b = null; }
  return a + '|' + b;
}

export function k780Tick(rt, dt, held) {
  if (OFF || rt?.flags?.k780Lost != null || !rt || rt.over || rt.ended || rt.def?.town || rt.def?.dojo || rt.def?.k780off || !rt.player?.u?.alive) return;
  const W = rt._k780 || (rt._k780 = { key: null, t0: 0, actAll: 0, act: 0, ex: 0, near: 0, line: 0, foe: 0, k0: 0, scan: 0 });
  const P = rt.player, u = P.u;
  // 手を触れた（押した・動かした・振った）秒、手を止められていた秒、任務の印のそばに居た秒
  if ((P.idleIn ?? 99) < 1.5) { W.act += dt; W.actAll += dt; }
  if (held || rt.choice || P.cine || (rt.prelude && rt.prelude !== 'done') || rt.tut || rt.tutPause || rt.deployment || rt.hud?.introWaiting || (K1211B && rt.phase === 'brief')) W.ex += dt;
  W.scan -= dt;
  if (W.scan > 0) return;
  W.scan = 0.5;
  let q = null;
  try { q = missionTarget(rt); } catch (e) { q = null; }
  // 12/07：開戦から一度も手を触れていない本人が、立った所に印が来ただけ（始めの場が印）は「印の場で待った」に数えない
  if (W.actAll >= ACT_SEC && q && Number.isFinite(q.x) && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < NEAR_M) W.near += 0.5;
  // 味方の列の中（十五m 内に味方三人）に居た秒と、敵が二十m 内に寄っていた秒（記録だけ。12/07：列に立つだけは「した」に数えない＝本人の組は本人に付いて来るので、立つだけでも列の中になる）
  let mates = 0, foe = false;
  for (const o of rt.army?.units || []) {
    if (!o.alive || o === u || o.isStruct || o.civ) continue;
    const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d2 = dx * dx + dz * dz;
    if (o.team === u.team) { if (d2 < 225 && !o.fleeing) mates++; } else if (o.team <= 1 && d2 < 400 && o.type !== 'dummy') foe = true;
    if (foe && mates >= 3) break;
  }
  if (mates >= 3) W.line += 0.5;
  if (foe) W.foe += 0.5;
  const k = keyOf(rt);
  if (W.key === null) { W.key = k; W.t0 = rt.t; W.k0 = rt.stats?.kills || 0; return; }
  if (k === W.key) return;
  const dur = rt.t - W.t0, kills = (rt.stats?.kills || 0) - W.k0;
  // K1303（関ヶ原の act bot 12/22：霧の前置き（phase fog・四十九秒）の間に本人が動かず、霧が晴れて段が替わった所で「任務の場に就かず」で負け。
  //   開戦の初めの段（筋書きの時計で晴れる霧・前置き）は本人の落ち度に数えない。二つ目の段からは今まで通り。?k1303=0 で前）
  const firstStage = K1303 && W.t0 < 3;
  const idle = !firstStage && rt.t > 40 && dur >= MIN_STAGE && W.act < ACT_SEC && kills === 0 && W.ex < dur * 0.5 && W.near < dur * 0.5 && rt.tracker?.main !== true;
  (rt.flags.k780Log || (rt.flags.k780Log = [])).push(`${Math.round(rt.t)}s ${W.key}→${k} 段${Math.round(dur)}秒 手${Math.round(W.act)} 討${kills} 印${Math.round(W.near)} 列${Math.round(W.line)} 敵${Math.round(W.foe)}${idle ? ' ✕' : ''}`);
  // おかしい所 902（太田城「堤を守っていたのに『任務の場に就かず』で負け」）：印の場に居た秒がある・今も印の三十m 内なら、
  //   場には就いていた。負けの訳を「持ち場で一人も討たず」に言い分ける（何が足りなかったかを本人に分からせる）。?k902=0 で前の一文
  const atPost = !K902_OFF && (W.near > 0 || (q && Number.isFinite(q.x) && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 30));
  W.key = k; W.t0 = rt.t; W.act = 0; W.ex = 0; W.near = 0; W.line = 0; W.foe = 0; W.k0 = rt.stats?.kills || 0;
  if (idle) lose(rt, atPost);
}

function lose(rt, atPost) {
  if (rt.over || rt.flags.ending || rt.flags.k780Lost != null) return;
  const text = (atPost ? '持ち場で一人も討たず、味方の備が崩れた' : '任務の場に就かず、味方の備が崩れた') + (DBG ? '｜' + (rt.flags.k780Log || []).slice(-1)[0] : '');
  rt.flags.k780Lost = Math.round(rt.t);
  try { rt.objFail('main'); } catch (e) { /* 札が無ければそのまま */ }
  rt.banner(text, '');
  rt.tracker.main = false;
  rt.finish({ failureReason: text, timeUp: true, scriptedEnd: true }, 4);
}
