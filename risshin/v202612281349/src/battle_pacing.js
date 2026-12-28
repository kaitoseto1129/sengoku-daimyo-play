// 全戦共通の打ち切り。史実の勝敗を作らず、足軽本人の任務を締める。
// 戦の時計は操作開始・手ほどき・一時停止の処理に従う。
// 一時の寄せは隊の下知を替えず、戦の側が持ち場や下知を変えたらすぐ解く。
import { timeLimitOf } from './time_limit.js';
import { stagesLeft } from './goals5.js';
import { hideSub } from './sound_k782.js';
const F72NOBE = typeof location !== 'undefined' && /[?&]f72nobe=1(&|$)/.test(location.search);   // 12/28 F72（既定切）：斬り合っている本人の打ち切りを延ばす
const F72NOBE_CAP = typeof location !== 'undefined' && +((location.search.match(/[?&]f72nobecap=(\d+)/) || [])[1] || 0);   // 確かめの道具だけ：打ち切りの秒を短くして試す

// K1325⑦（12/25 岩屋城）：打ち切り六十秒前の台詞（1020秒）の六秒後（1026秒）に勝ち、字が「合戦に勝利」の上に残った。
//   勝ちが決まって終わりへ向かう間は言わず、言った直後に勝ったら字を消す（打ち切りの判定は変えない）。?k1225kachi=0 で前
const K1225KACHI = !(typeof location !== 'undefined' && /[?&]k1225kachi=0(&|$)/.test(location.search));
const WARN = 'いつまでも寄せられぬ。今の任務を急げ。間に合わねば退くぞ';
const winSet = (rt) => !!rt._closing || !!rt.flags.ending || rt.tracker.main === true && stagesLeft(rt) === 0;
function warnOff(rt) {
  hideSub();   // 戦の下の一行（sound_k782.js）
  const h = rt.hud;   // 字幕を出す戦の列（hud.js）
  if (h?.subQ) h.subQ = h.subQ.filter((q) => q.text !== WARN);
  if (h?.shownLine?.text === WARN) { h.shownLine = null; h.subT = 0; }
}

export function pacingOrderActive(g, army) {
  const p = g._pacing;
  return !!p && p.until > army.time && !g.routed && !g.focus && !g.stay && !g.guard &&
    !g.reserve && !g.historicalOrders && !g.retreatOnly && !g.siegeAI && !g.civ &&
    g.order === p.order && g.anchor.x === p.ax && g.anchor.z === p.az &&
    g.seekRange === p.seek && g.fire === p.fire && g.noAI === p.noAI &&
    g.formation === p.formation && g.path === p.path && g.pathIdx === p.pathIdx && !g.onArrive &&
    p.target.alive && !p.target.noTarget && !p.target.fleeing;
}

function enemyPacingTick(rt) {
  if (!rt.ai || rt.flags.ending || rt.aftermath || rt.withdrawal ||
      rt.prelude && rt.prelude !== 'done' || rt.t < (rt.pacingScanAt ?? 0)) return;
  rt.pacingScanAt = rt.t + 1;
  const P = rt.player.u;
  let near = false;
  for (const g of rt.army.groups) {
    if (g.team === P.team || g.civ || g.routed) continue;
    for (const u of g.units) {
      if (u.alive && !u.noTarget && !u.fleeing && !u.woundOut && !u.dropped &&
          u.type !== 'dummy' && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 20 &&
          Math.abs(u.pos.y - P.pos.y) < 3 && !rt.army.wallBetween(u.pos, -1, P.pos)) {
        near = true; break;
      }
    }
    if (near) break;
  }
  if (near) rt.pacingEmptyAt = rt.t;
  else if (rt.pacingEmptyAt == null) rt.pacingEmptyAt = rt.t;
  // 敵が途切れて三十秒、または近い守兵が三十秒止まった時、小勢だけを寄せる。
  rt.ai.pressIdleEnemy(!near && rt.t - rt.pacingEmptyAt >= 30);
}

export function battlePacingTick(rt) {
  if (rt.over && rt.pacingWarnedAt != null && !rt.pacingExpired && rt.tracker.main === true) {
    if (rt.t - rt.pacingWarnedAt < 15) warnOff(rt);
    rt.pacingWarnedAt = null;
  }
  if (rt.over || rt.def.dojo || rt.def.town || !rt.player.u.alive || rt.retryOpen) return;
  enemyPacingTick(rt);
  // 退き口への合流など、戦固有の終わりを待つ任務は時間で打ち切らない。
  if (rt.def.pacingWait?.(rt)) return;
  // 制限時間のある戦（time_limit.js）は、そちらの時間切れで負けを決める。
  if (timeLimitOf(rt)) return;
  // 打ち切りは十八分。長い戦（天王寺・岡山は一戦20〜30分。11/8 kaito）は def.pacingCap（秒）で延ばす
  const cap = (F72NOBE_CAP || rt.def.pacingCap || 1080) + (rt.pacingBonus || 0);   // pacingBonus：時間切れから直前に戻した時の延長（battle_retry.js・1.7.1 と揃える）
  if (rt.t >= cap - 60 && !rt.pacingWarned && !(K1225KACHI && winSet(rt))) {
    rt.pacingWarned = true;
    if (K1225KACHI) rt.pacingWarnedAt = rt.t;
    rt.say('組頭', WARN, 4);
  }
  // 12/28 F72 ?f72nobe=1（既定切・docs/specs/owari_1228.md の残り 4）：打ち切りの時に本人が斬り合っている（十五秒の内に敵へ当てた）なら、三十秒ずつ二分まで延ばす。
  //   「攻めている途中で終わった」（kaito 12/27）を、手を動かしている本人には起こさない。立っているだけ・離れている本人は今まで通り打ち切る
  if (F72NOBE && rt.t >= cap && !rt.pacingForceEnd && !rt.pacingExpired) {
    if ((rt.playerHitN || 0) !== rt._f72hitN) { rt._f72hitN = rt.playerHitN || 0; rt._f72hitT = rt.t; }
    if (rt._f72hitT != null && rt.t - rt._f72hitT <= 15 && (rt._f72ext || 0) < 120) { rt._f72ext = (rt._f72ext || 0) + 30; rt.pacingBonus = (rt.pacingBonus || 0) + 30; (globalThis.__f72nobe ||= []).push([Math.round(rt.t), rt._f72ext]); return; }
  }
  if ((rt.t < cap && !rt.pacingForceEnd) || rt.pacingExpired) return;
  rt.pacingExpired = true;
  rt.flags.ending = true;
  // 未達の任務を時間だけで成功にしない。既に得た手柄と史実の武将は保つ。
  // 目標の段が残っていれば、勝ちの印が立っていても果たしていない（kaito 十1）
  if (rt.tracker.main !== true || stagesLeft(rt) > 0) {
    rt.heldWin = null;
    rt.tracker.main = false;
    for (const o of rt.objectives) if (o.kind === 'main' && !o.state) rt.objFail(o.id);
  }
  rt.timers.length = 0;
  rt.say('組頭', rt.tracker.main ? '役目は果たした。皆で陣へ戻れ' : 'この寄せはここまでじゃ。皆で陣へ退け', 4);
  // 共通の追撃を重ねず、短い終幕へ。失敗時のやり直しの札は従来どおり。
  rt.finish({ scriptedEnd: true, failureReason: rt.tracker.main ? undefined : '寄せの間に任務を果たせなかった。次は味方の旗に続き、任務の印へ進もう。' }, 6);
}
