// K1224N4（12/24 クラウド・台帳の【難】「斬り合う相手が少ない」「敵が少ない」の共通の根。kaito 12/04「敵がちょこちょこしか出てこないのはお遊び」）：
//   本物の兵の上限（K1270・既定150）が戦の始めの備で埋まっていると、戦の途中で本人へ寄せる敵の組は units.js spawnSteps で二人ずつに削られ、
//   台本に八〜二十人と書いた寄せが小出しになっていた。→ 増やさずに入れ替える：本人から遠く画面に入らない名の無い兵を、削られる人数だけ遠景へ戻し、寄せをまとまった数で立てる。
//   本物の兵の総数は前と同じ（重さは増えない）。隊は半分（六人より多く）を残し、名のある将・旗持ち・筋書きが守る兵・斬り合う兵・本人の組は動かさない。
//   ?try=1 の端末だけ・?k1224n4=0 で前
import { sleepFarFor } from './real_focus.js';
export const N4 = (k) => typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1224n4') || globalThis.__k71off(k) : true);
const ON = N4('k1224ik');
// 効かせるのは、入・切を流して良くなった事を数で確かめた戦だけ（docs/review/zensen_1220/fix/nan4_README.md）。
//   高遠・佐和山・越前の城攻めでは、切ると達成・入れると囲まれて倒れたので入れない。足す時は act bot と関所の入・切を先に取る
const TASHIKA = new Set(['shitaragahara', 'nagashinojo', 'k06_sekigahara', 'tano', 't03_komaki', 't12_odawara', 'k01_fushimi', 'k05_ueda', 'k11_sanadamaru']);
export const tashika = (world) => TASHIKA.has(world?.def?.battleId);   // def.id は実行時に無い。battle.js が world.def.battleId に戦の id を置く
const KAZARI = /(?:後備え|脇備え)(?: [一二三四]|$)/;   // 布陣の飾りの備（筋書きが名指ししない組）。二人だけで遠くに立つより、組ごと寄せへ回す
const KEEP = 4, FAR = 90, FAR_SEEN = 140;
// 空けた人数を返す
export function irekae(A, g, need) {
  if (!ON || !tashika(A.world) || !(need > 0) || !(A.time > 15) || g.civ || g.isPlayerSquad) return 0;
  const P = A.player || A.units.find((u) => u.isPlayer); if (!P?.pos) return 0;
  // 始めから上限を越えて立っている戦（設楽原：柵の列だけで本物 290人）は、敵が何人倒れても枠が戻らず、寄せがずっと二人のままだった
  //   → 開戦の時に立っていた数をその戦の天井にし、倒れて空いた分を本人のそばへ来る敵の寄せへ返す（始めの数より増えない）
  let alive = 0; for (const u of A.units) if (u.alive && !u.gone) alive++;
  if (A._n4Base === undefined || A.time < 90) A._n4Base = Math.max(A._n4Base || 0, alive);
  const gd = g.anchor ? Math.hypot(g.anchor.x - P.pos.x, g.anchor.z - P.pos.z) : 0;
  if ((g.order === 'hold' || g.order === 'stand') && gd > 160) return 0;   // 遠くで構えるだけの備は枠を取らない（長篠城：後ろの備が先に枠を埋め、本人の前の梯子の寄せが四人→0 だった）
  if (g.team === P.team && !(g.anchor && gd < 90)) return 0;   // 味方の加勢は、本人のそばへ来る組だけ
  const yose = g.team !== P.team && g.order !== 'hold' && g.order !== 'stand';
  const fill = (n) => (yose && gd < 160 ? Math.min(need, n + Math.max(0, A._n4Base - alive)) : n);
  // 先に、持ち場で待つ遠い組を眠らせて空ける（組の覚えに残り、本人が近づけば起きる）。足りない分だけ下で退かせる
  let n = A._rt ? sleepFarFor(A._rt, need, FAR) : 0; if (n >= need) { A._irekaeN = (A._irekaeN || 0) + n; return n; }
  const left = new Map(), C = [];
  for (const u of A.units) {
    if (!u.alive || u.gone || u.isPlayer) continue;
    const q = u.group; if (!q || q === g || q.isPlayerSquad || q.civ || q.shFill || q.noSleepFar) continue;
    left.set(q, (left.get(q) || 0) + 1);
    if (u.name || u.type === 'busho' || u.type === 'dummy' || u.type === 'porter' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.noTarget || u.isStandard || u.isUma || u.isCourier || u.banner || u._interiorGuard || u.mounted || q.keepReal || q._noShed) continue;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d < (u.offscreen ? FAR : FAR_SEEN)) continue;
    const t = u.target; if (t && t.alive && t.pos && Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < 8) continue;
    C.push([d, u]);
  }
  C.sort((a, b) => b[0] - a[0]);
  const base = new Map(left);
  // 本人へ寄せる敵の組のためなら、百二十m より遠く画面の外の組は二人まで、飾りの備は組ごと（設楽原：味方の備が始めから二〜四人の組ばかりで一人も空かず、武田の寄せ二十六人→0 だった）
  for (const [d, u] of C) {
    if (n >= need) break;
    const q = u.group, k = left.get(q); if (k <= (yose && u.offscreen && d > 120 ? (q.team === P.team && KAZARI.test(q.name || '') ? 0 : 2) : Math.max(KEEP, base.get(q) * 0.4))) continue;
    A.despawn(u); left.set(q, k - 1); n++;
  }
  // まだ足りない時、二百m より遠く画面の外で待つ組（設楽原の竹広・徳川の鉄砲衆＝本人から三百〜七百m に二人ずつ）は一人まで眠らせる（組の覚えに残り、本人が近づけば起きる）
  if (yose && n < need && A._rt) n += sleepFarFor(A._rt, need - n, 200, { keep: 1 });
  A._irekaeN = (A._irekaeN || 0) + n;
  return fill(n);
}

// 敵がまばらな時の一まとまりの寄せ（戦の定義が def.k1224yose = { spawn(rt, k), max, every, few } を持つ戦だけ）：
//   本人の百m 内の敵が few 人（既定十五）より少ない間が九秒続き、前の寄せが痩せていれば、筋書きの東・奥の見えない所から一まとまり（十四人ほど）が駆けて寄せる（kaito 12/03「まとまった数で押し寄せる」）。
//   本物の兵の上限の内だけ・逆寄せの波の間と締めの後は出さない・段の数えには入れない。?k1224ys=0 で前
const YS = N4('k1224ys');
export function n4Tick(rt, dt) {
  if (!ON && !YS) return;   // 旗の切れた端末では軍勢の本体に字も足さない（途中で字を足すと形の作り直しが入る）
  const A = rt.army; if (!A) return;
  if (ON && !A._rt) A._rt = rt;
  const Y = rt.def.k1224yose;
  if (!YS || !Y || rt.over || !(rt.t > 25) || rt._k780j?.wave || rt._k780j?.gap != null || rt.flags.quiet || rt.flags.ending || rt.flags.won || !rt.player?.u?.alive) return;
  const S = rt._n4 || (rt._n4 = { t: 0, few: 0, k: 0, at: 0, g: null });
  if ((S.t -= dt) > 0) return;
  S.t = 3;
  const me = rt.player.u, P = me.pos; let e = 0;
  for (const u of A.units) {
    if (!u.alive || u.gone || u.isStruct || u.civ || u.fleeing || u.team === me.team || !u.pos) continue;
    const dx = u.pos.x - P.x, dz = u.pos.z - P.z; if (dx * dx + dz * dz < 1e4) e++;
  }
  S.few = e < (Y.few ?? 15) ? S.few + 3 : 0;
  if (S.few < 9 || S.k >= (Y.max ?? 5) || rt.t < S.at || S.g && S.g.count > 4 && !S.g.routed) return;
  const g = Y.spawn(rt, S.k); S.at = rt.t + (g ? Y.every ?? 30 : 6);
  if (g) { S.g = g; S.k++; S.few = 0; }
}
