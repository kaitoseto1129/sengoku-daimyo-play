// ======================================================================
// 桶狭間の戦い　約十五分の構成（kaito 11/8 夜・docs/oda15_plan_1108.md の 2）
//   0〜1分  muster.js ：中島砦の下に集まり、十二秒で打ち立つ（11/10：待ちは十五秒まで。以下は谷を下りながら見聞きする）。佐々・千秋の先駆けが今川の前で討たれるのを遠くに見る。家老が轡を取って止める。
//                       簗田の物見の知らせ（義元は桶狭間山で休む）。信長の下知で谷へ（移動も出来事に）
//   3〜6分  本体の行軍と雨待ち ＋ tani.js：雷と倒木、藪に潜む今川の物見 ＋ zenei.js：雨に紛れ、谷の出口の林で雨宿りする今川の鉄砲衆を討つ（火縄は濡れて撃てない）
//   6〜9分  本体の松井の先手 ＋ nida.js：桶狭間山の麓の今川の陣（小荷駄と前の備え）へ。雨上がりの陣は混乱。服部・毛利が前へ
//   9〜10分 ii.js     ：本陣の左の井伊直盛の備えが前へ出る。破ると幕の前へ（井伊はこの戦で討死）
//   10〜11分 saka.js   ：幕の下の坂の旗本の弓組。矢をくぐって駆け上がる
//   11〜13分 本体の本陣 ＋ kinju.js：幕の前の旗本に、陣の後ろから義元の近習と新手が駆けつける（敵兵が増える）
//   13〜15分 本体の義元討死・帰陣 ＋ kaeri.js：引き揚げの道で残兵が斬り込む ＋ yoin.js：勝鬨・今川の旗が倒れる・大高の松平元康が退いてゆく知らせ（余韻を削らない）
// 本体（b_okehazama.js）からは、ここの関数を数行で呼ぶだけ。
// ======================================================================
import * as muster from './muster.js';
import * as tani from './tani.js';
import * as zenei from './zenei.js';
import * as nida from './nida.js';
import * as ii from './ii.js';
import * as saka from './saka.js';
import * as yashi from './yashi.js';
import * as kinju from './kinju.js';
import * as kaeri from './kaeri.js';
import * as saigo from './saigo.js';
import * as yoin from './yoin.js';
import * as sugoi from './sugoi.js';
import * as kubimodo from './kubimodo.js';   // 12/10 クラウドし：若衆が先手の首を手に戻る・殿の下知（docs/direction/okehazama.md 9章 3:10・?k_kubimodo=0 で前）
import * as kubikage from './kubikage.js';   // 12/10 クラウドし：義元の首を殿の馬の先に下げて引き揚げる（docs/direction/okehazama.md 13章 4・?k_kubikage=0 で前）
import * as kutsuwa from './kutsuwa.js';   // 12/10 クラウドせ：家老が殿の馬の轡に取り付いて止める（docs/direction/okehazama.md・?k_kutsuwa=0 で前）   // kaito 11/9 夜の三つの瞬間（大軍の遠景・豪雨の総懸かり・幟が倒れる）
import { GOALS15 } from './goals.js';
import { SH } from './side.js';
import { ownTask } from '../k1489_task.js';
const S = (rt) => (rt.flags.o15 ||= {});

export function install(rt, def, C) { const v = S(rt); v.C = C; v.def = def; sugoi.install(rt, C); rt.after?.(0.05, () => { try { tani.preStand(rt, C); } catch (e) { console.error(e); } });   /* 藪の物見は幕が開く前に伏せる */ rt.after?.(1.5, () => { try { zenei.preStand(rt, C); } catch (e) { console.error(e); } }); }   // 12/15：雨宿りの鉄砲衆は開戦の時から林に伏せる
// 組が揃ってから谷へ下るまでの集まり（引き受けたら true。済んだら startMarch を呼ぶ）
export function muster15(rt, def) { return muster.start(rt, def, S(rt).C); }

export function heading(rt) {
  const v = S(rt);
  if (rt.flags.victory || rt.flags.ending) return undefined;
  // 追加した四段も、目標一覧の十件と同じ番号で下知する。
  if (v.ph === 'zenei') return '②' + GOALS15.zenei;
  if (v.ph === 'nida') return '⑤' + GOALS15.nida;
  if (v.ph === 'ii') return '⑥' + GOALS15.ii;
  if (v.ph === 'saka') return '⑦' + GOALS15.saka;
  return undefined;
}
export function pin(rt) {
  const v = S(rt);
  if (rt.flags.ending || rt.flags.victory) return undefined;
  if (v.ph !== 'zenei' && v.ph !== 'nida' && v.ph !== 'ii' && v.ph !== 'saka') return undefined;
  // 最後の敵が退いてから段が終わるまでにも、戦った場所の印を残す。
  // 近づいても消さず、入れ物は段の切替時だけ作る。
  if (v.pinPhase !== v.ph) {
    v.pinPhase = v.ph;
    const q = v.ph === 'zenei' ? v.C.fieldPoint(-36, -52) :
      v.ph === 'nida' ? v.C.fieldPoint(8, -88) :
      v.ph === 'ii' ? v.C.fieldPoint(-14, -104) : v.C.fieldPoint(10, -96);
    v.phasePin = { x: q.x, z: q.z, r: 6, hide: 0, key: 'o15-' + v.ph, always: true, area: true };
  }
  if (v.ph === 'saka' && yashi.target(rt)) { const q = yashi.target(rt).pos; v.phasePin.x = q.x; v.phasePin.z = q.z; }   // 倒れた弥七の所へ（膝をついて動かない）
  // 場所のピンを追う敵に合わせて動かさない。相手は sign の頭上の▼で示す。
  return v.phasePin;
}
export function sign(rt) {
  const v = S(rt);
  if (v.ph === 'zenei') return zenei.target(rt);
  if (v.ph === 'nida') return nida.target(rt);
  if (v.ph === 'ii') return ii.target(rt);
  if (v.ph === 'saka') return saka.target(rt);
  return undefined;
}
// 本陣の幕の前へ入るのは、麓の陣を破ってから
export function canEnter(rt) {
  const v = S(rt);
  if (v.nidaDone && v.iiDone && v.sakaDone) return true;
  // K1489：松井の備えも本人が討つまで麓の陣へ進まない（?k1489=0 で前）
  if (!v.nidaT) { if (SH.flip || ownTask(rt, 'matsui', 2, rt.flags.road)) nida.start(rt, v.def, v.C); }
  else if (v.nidaDone && !v.iiT) ii.start(rt, v.def, v.C);
  else if (v.iiDone && !v.sakaT) saka.start(rt, v.def, v.C);
  return false;
}
// 旗本の囲みが開くのは、近習の新手と組み合ってから
export function guardOk(rt) { const v = S(rt); return !!v.kinju2T && rt.t - v.kinju2T > 40 || rt.t - (rt.flags.enteredAt ?? rt.t) > 105; }   // 11/18 夜50-46：150→105秒（⑨が毎回百四十〜百五十秒の上限まで延びた）
// 義元の深手は、輿を捨てて退く旗本が三度向き直ってから（公記「二度三度、四度五度」。済まなければ退き始めて八十秒）
export function woundOk(rt) { const F = rt.flags; return (F.turnBack || 0) >= 3 && rt.t - F.koshiLeftT > 30 || rt.t - F.koshiLeftT > 55; }   // 11/18 夜50-46：40・80→30・55秒（⑨義元を討つ段が act bot で142〜211秒・一戦が十〜十二分）
// 帰陣の旗に着いた後の余韻（then で本体の finish）
export function ending(rt, then) { const v = S(rt); yoin.start(rt, v.def, v.C, then); sugoi.nameAsked(rt, 33); }

export function tick(rt, dt) {
  const v = S(rt), F = rt.flags;
  if (!v.oyK && F.yashichi) { v.oyK = true; yashi.keep(rt); }
  if (v.musterT && !v.musterDone) muster.tick(rt, dt);
  if (rt.phase === 'march' || v.taniT) tani.tick(rt, dt);
  if (rt.phase === 'march' || F.kutsuwa) kutsuwa.tick(rt, dt);
  if (rt.phase === 'march' || F.kubimodo) kubimodo.tick(rt, dt);
  zenei.fillRest(rt);   // 1/02 クラウドせ：伏せの鉄砲衆の残りは画面の外で足す（?k0102zf=0 で前）
  if (rt.phase === 'wait' || v.zeneiT) zenei.tick(rt, dt);
  if (v.nidaT) nida.tick(rt, dt);
  if (v.iiT) ii.tick(rt, dt);
  if (v.sakaT) saka.tick(rt, dt);
  if (F.entered && !F.victory) kinju.tick(rt, dt);
  if (F.yoshiDown && !F.victory) saigo.tick(rt, dt);
  if (F.victory) kaeri.tick(rt, dt);
  if (F.victory || F.kubikage) kubikage.tick(rt);
  sugoi.tick(rt, dt);
}

// bot：倒れた弥七へ駆け寄る間（矢の避け足で坂から百m 離れ、十二分救えなかった）
export const kyuu = (b) => !!yashi.target(b);
// bot：新しい段の行き先と相手へ（ほかは本体の既定の動き）
export function bot(b, inp, { goTo, patientStrike }) {
  const v = S(b), u = b.player.u;
  if (!['zenei', 'nida', 'ii', 'saka'].includes(v.ph)) return false;
  // 幕越しや坂の上下の敵を斬り続けず、通れる道から間合いへ寄る。
  // 倒れた弥七がいる間は、行く手を塞ぐ敵だけを斬る（五m 内を全部相手にして、二十五m 手前で九分斬り合っていた）
  const e = b.army.nearestEnemy(u, kyuu(b) ? 2.4 : 5, (o) => readyTarget(o) &&
    Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos) &&
    !b.army.terrainBlocks(u.pos, o.pos));
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    b.player.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.2) goTo(b.player, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
    patientStrike?.(b.player, inp, e, d, true);
    return true;
  }
  const down = v.ph === 'saka' && yashi.target(b), t = down || sign(b);
  const T = t?.pos || pin(b);
  if (!T) return false;
  const q = down ? T : v.C.honjinWay(b.army, u, T);   // 本陣へ回る道は、坂に倒れた弥七へは使わない
  const out = u._okeStageWay || (u._okeStageWay = { x: 0, y: 0, z: 0 });
  const way = v.C.localPoint(b.army, u, out, q.x, q.z);
  // 迂回の一歩は二歩手前で止めない。元の目的地に着いた時だけ間合いを取る。
  const direct = way.x === T.x && way.z === T.z;
  goTo(b.player, inp, way.x, way.z, direct ? 2 : 0.1);
  return true;
}

function readyTarget(u) { return u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.invuln && !u.noTarget; }
