// 11/20 K466・K468（kaito 三方ヶ原「武将だけ・数人だけが前に出て討たれる」／cloud-26・cloud-27 の確かめ：設楽原の原昌胤・馬場信春・山県昌景・土屋昌次・内藤昌豊、
//   桶狭間の終盤の井伊直盛・由比正信・山田新右衛門が、味方が十五m 内に二人以下のまま四十m 内の敵の前に立った）：
//   布陣の表で武将に付けた塊（fujin_place.js fujinMoves）の無い台本の敵将にも、旗本を付け直す。
//   一秒ごとに、本人の敵の名のある武将で、十五m 内の味方が二人以下・四十m 内に敵がいる者を、九十m 内で一番近い五人以上の同じ側の組の中（真ん中の持ち場）へ移す。
//   （先に試した「近くの兵を武将の組へ移す」は設楽原で単騎がかえって増えた＝寄せる組に兵を足すと武将ごと柵へ駆けた。武将の方を隊の中へ戻す）窓の __k468off は前後の比べの動画だけ。
// opt.allies：本人の味方の名のある将だけを見る（12/06 K466 三方ヶ原の佐脇藤八：組が斬り合いで討ち減らされ、将だけが四十〜九十m 先に残った。討つ予約の付いた将は殿で残るので見ない）
// opt.noJoin：他の組へ移さない（自分の組の真ん中へ戻るか、三十m 退くだけ。11/21 森部の日比野は移した組ごと本人の前へ出続けた）
const LGD = typeof location === 'undefined' || !/[?&]k1212lgd=0/.test(location.search);
const NOBACK = typeof location === 'undefined' || !/[?&]k808=0/.test(location.search);
import { UMA_MUKI } from './uma_muki.js';
export function loneGeneralTick(rt, opt = {}) {   // opt.range＝組を探す広さ（既定90m）・opt.rejoin＝組を移し直してよい秒（既定は一度だけ。関ヶ原は30）
  if (typeof window !== 'undefined' && window.__k468off) return;
  const F = rt.flags, me = rt.player?.u;
  if (!me || rt.over || (F._lgT || 0) > rt.t) return;
  F._lgT = (rt.t || 0) + 1;
  const units = rt.army.units, groups = rt.army.groups, nU = units.length;   // K738：毎秒の輪は番号で読む（for…of と filter の使い捨ての入れ物を作らない・同じ順・同じ値）
  for (let iu = 0; iu < nU; iu++) {
    const u = units[iu];
    if (!u.alive || u.gone || u.isPlayer || u.type !== 'busho' || !u.name || (opt.allies ? u.team !== me.team || u._k708Doom : u.team === me.team) || u.fleeing || u._standIn || u._k06Seat || u._lgStay || u.noTarget) continue;   // 床几の総大将・落ち延びる将は動かさない（関ヶ原）
    // 12/12 19:55 UTC クラウド 設楽原の持ち主（K582・破れ目の山県昌景が名乗っても本人へ来ない）：名乗って本人へ寄る将（lordGrace の cover.duel）も単騎に見え、
    //   九十m 内の別の組（典厩の騎馬衆）へ移されて本人の十三m 先から引き戻された（act bot の跡・名乗り187秒→241秒に隊が替わり時切れ）。名乗りの間は移さない（?k1212lgd=0 で前）
    if (LGD && u.cover?.duel && u.cover.t > rt.army.time) continue;
    const g = u.group; if (!g || g.routed || !g.units) continue;
    let f = 0, foe = false;
    for (let iv = 0; iv < nU; iv++) {
      const v = units[iv];
      if (!v.alive || v.gone || v === u) continue;
      const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z);
      if (v.team === u.team) { if (d < 15 && !v.fleeing) f++; } else if (d < 40 && !v.civ && !v.isStruct) foe = true;
    }
    if (f > 2 || !foe) continue;
    if (rt.t - (u._lgMoved ?? -99) < 8) continue;   // 移した後は八秒、組の真ん中へ歩く間を待つ（すぐ次の組へ移し直さない）
    // 今の組に五人以上が四十m 内に立っていれば、組は替えずにその真ん中へ戻る
    { let n = 0, cx = 0, cz = 0; const gu = g.units;
      for (let k = 0; k < gu.length; k++) { const o = gu[k]; if (o !== u && o.alive && !o.gone && !o.fleeing && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 40) { n++; cx += o.pos.x; cz += o.pos.z; } }
      if (n >= 5) { u.target = null; u.atk = null; u.moveTo = { x: cx / n, z: cz / n }; u.aiT = 3; u._lgMoved = rt.t; continue; } }
    // 九十m 内で一番近い、五人以上立つ同じ側の組（武将の今の組でなく、本陣や城の中の守りでもない）の中へ武将を移す（武将は隊の中）
    let best = null, bd = opt.range || (NOBACK ? 40 : 90);   // 12/08：遠い組へ背を向けて歩かない（四十m 内の組だけ）
    for (let iq = 0; iq < groups.length; iq++) {
      const q = groups[iq];
      if (q === g || q.team !== u.team || q.routed || q.civ || q.honjin || q.interiorHold || !q.units) continue;
      const qu = q.units; let n = 0, cx = 0, cz = 0;
      for (let k = 0; k < qu.length; k++) { const o = qu[k]; if (o.alive && !o.gone && !o.fleeing && !o.isPlayer) { n++; cx += o.pos.x; cz += o.pos.z; } }
      if (n < 5) continue;
      cx /= n; cz /= n;
      const d = Math.hypot(cx - u.pos.x, cz - u.pos.z); if (d < bd) { bd = d; best = { q, cx, cz }; }
    }
    // 12/06 K468（高遠の森長可・河尻秀隆）：移った組が討たれて四人を切ったら、二十秒の後に一度だけでなく次の組へ移し直してよい（崩れた組に将だけが残って前に立ち続けない）
    let crumbled = false; if (u._lgJoined && rt.t - (u._lgJoinT ?? -99) >= 20) { let n = 0; const gu = g.units; for (let k = 0; k < gu.length; k++) { const o = gu[k]; if (o !== u && o.alive && !o.gone && !o.fleeing && o.type !== 'busho') n++; } crumbled = n < 4; }
    if (best && u._lgJoined && !crumbled && !(opt.rejoin && rt.t - (u._lgJoinT ?? -99) >= opt.rejoin)) best = null;   // 組を移すのは一人の武将に一度だけ（三方ヶ原の小山田は本人へ駆けるたびに一人になり、七秒ごとに組から組へ移り続けた）
    if (best && opt.noJoin) best = null;
    if (!best) {
      // 近くに立つ組が無い時（設楽原の柵の前で旗本が撃ち減らされた武田の将）は、一番近い敵から三十m 離れる向きへ退いて味方を待つ（一人で柵や本人の前に立ち続けない）
      let e = null, ed = 1e9; for (let iv = 0; iv < nU; iv++) { const v = units[iv]; if (!v.alive || v.gone || v.team === u.team || v.civ || v.isStruct) continue; const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z); if (d < ed) { ed = d; e = v; } }
      if (!e) continue;
      // 12/08 kaito 12/04「真田信綱が背を向けて横へ歩いて行く＝ありえない。名のある将は討たれるまで背を向けない」：一人になっても退かず、一番近い敵へ向いて斬りかかる（本人の味方の将は前のまま）。?k808=0 で前
      if (NOBACK && !opt.allies) { u.moveTo = null; u.target = e; if (!(UMA_MUKI && u.mounted)) u.heading = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);   /* 01/01 雲JP88：馬上の将は向きを一コマで飛ばさない＝相手を持たせれば turn が回れる速さで向ける（uma_muki.js・?jp88uma=0 で前） */ u.aiT = 2; u._lgMoved = rt.t; continue; }
      const dx = u.pos.x - e.pos.x, dz = u.pos.z - e.pos.z, dl = Math.hypot(dx, dz) || 1;
      const tx = u.pos.x + dx / dl * 30, tz = u.pos.z + dz / dl * 30, W = rt.world, h = W?.heightAt?.(tx, tz);
      if (W?.walkable && !W.walkable(tx, tz, h)) continue;
      u.target = null; u.atk = null; u.moveTo = { x: tx, z: tz }; u.aiT = 5; u._lgMoved = rt.t;
      continue;
    }
    const { q, cx, cz } = best, al = q.units.filter((o) => o.alive && !o.gone && !o.fleeing && !o.isPlayer);   // 移す時だけ（まれ）組の立つ兵を集める
    // 組の真ん中に立つ兵の持ち場を武将に（その兵には空いた持ち場を）
    let mid = null, md = 1e9; for (const o of al) { const d = Math.hypot(o.pos.x - cx, o.pos.z - cz); if (d < md) { md = d; mid = o; } }
    g.units = g.units.filter((o) => o !== u); u._lgFrom = u._lgFrom || g; u.group = q; q.units.push(u); q.initial = Math.max(q.initial || 0, q.units.filter((o) => o.alive && !o.gone).length);   // 将を足した分、初めの数も上げる（bot の「人数が初めより多い」・関ヶ原 小西の三の備 6/5）   // _lgFrom＝元の組（台本が元の組から将を探す時に使う）
    const used = new Set(q.units.filter((o) => o !== u && o.alive && !o.gone).map((o) => o.slot));
    let s = 0; while (used.has(s)) s++;
    if (mid) { u.slot = mid.slot; mid.slot = s; } else u.slot = s;
    q._slotChkAt = 0; q._fitAt = 0;
    u.target = null; u.atk = null; u.moveTo = { x: cx, z: cz }; u.aiT = 3; u._lgMoved = rt.t; u._lgJoined = true; u._lgJoinT = rt.t;
  }
}
