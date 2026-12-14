// ======================================================================
// 野田・福島の戦い　始まりの段「水路の物見」（0〜3分。docs/oda15_plan_1108.md の 10）
// - 堤の東の端から葦の水路へ下り、淀川の向こうの野田砦・福島砦を見る（足場は泥と葦。三好方の砦の確かめ）。
//   着いたら必ず何か起きる：砦の将の名が頭上に出る・手柄・葦の中の三好の鉄砲が撃ちかけて来る。
// - 葦に潜む鉄砲を追い払うと、前田利家の下知（本の筋書きの ①）へ。物見と鉄砲の撃退を終えるまで、下知へ進めない。
// ======================================================================
import { sfx } from '../audio.js';
import { revealName } from '../battle_intel.js';
import { kobune } from '../props.js';

export const MISSIONS = ['葦の水路へ下り、野田・福島の砦を見よ', '葦に潜む三好の鉄砲を、水路の岸で追い払え'];
const MI = { x: 52, z: -17 };   // 堤の東の端の先、葦の岸（淀川の向こうに二つの砦）
const BACK = { x: 0, z: -2 };   // 前田の下知を受ける堤への帰り先
// 堤の北の土塁は東端が x=46。岸から帰り先へ直進せず、東端の外を南へ回る。
const BACK_EAST = { x: 56, z: -2 };
const BACK_BANK = { x: 56, z: -17 };
const backPoint = p => p.z >= -5 ? BACK : p.x < 53 ? BACK_BANK : BACK_EAST;
const MIN_T = 150;
// 深手や退いた兵を残敵に数えず、戦える相手だけを防ぐ。
const fighting = u => u.alive && !u.fleeing && !u.dying && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && !u.gone;

// ctx：{ enemyGroup, makeRoom, dress, foe（三好の具足）, ready()（前田の下知へ） }
export function install(rt, ctx) {
  const F = rt.flags, S = F.nodaSuiro = { k: 0, t0: rt.t, done: false, at: MI };
  const live = () => !S.done && !F.ending && !rt.over && !F.step;
  rt.marker('nodaMi', MI, '葦の水路', { guideAlways: true, alwaysDistance: true });
  rt.after(4.5, () => live() && rt.say('前田利家', '下知の前に、水路の先の砦を見て来い。堤の東の端から葦へ下りよ', 4));
  rt.after(16, () => live() && rt.say('足軽', '泥が深い……足を取られるぞ。葦の根を踏め', 3));
  rt.after(34, () => { if (!live()) return; try { sfx('gun', 0.6); } catch (e) { /* 音が無くても進む */ } rt.say('組頭', '砦の狭間から撃って来おる。堤の陰を伝え', 3); });
  // 待つ間も戦場は動く：入江を埋める人足・西の井楼・三好の太鼓
  rt.after(88, () => live() && rt.say('組頭', '見よ、入江を埋める人足じゃ。土俵を担いで堤を延ばしておる', 3.6));
  rt.after(112, () => { if (!live()) return; try { sfx('taiko', 0.6); } catch (e) { /* 音が無くても進む */ } rt.say('足軽', '砦の中で太鼓が鳴っておる……三好も出る気か', 3.2); });

  function seen() {
    if (S.k !== 0) return;
    S.k = 1; S.spawnAt = rt.t + 5; S.seenT = rt.t;
    // 鉄砲を追い払う間も岸の行き先を残す。敵の赤い印は道案内に選ばれない。
    for (const n of ['三好長逸', '岩成友通', '三好康長']) { try { revealName(rt, n); } catch (e) { /* 名の無い将は飛ばす */ } }
    rt.award((t) => { t.side.push('水路の先の野田・福島の砦を見届けた'); t.special = { label: '砦の構えを見届けた', pts: 10 }; }, '二つの砦を見届けた', MI);
    rt.say('前田利家', 'よう見た。川向こうの中が福島、西が野田。塀の狭間に雑賀の鉄砲衆が籠もる', 4);
    rt.after(5, () => snipers());
  }
  function snipers() {
    if (!live() || S.g || rt.t < (S.spawnAt || 0)) return;
    S.spawnAt = rt.t + 5;
    // 名の無い遠い控えを退かせ、鉄砲四人を含む十人の枠を先に確保する。
    // 出せなかった敵を、時刻だけで追い払った事にはしない。
    // 11/30 K630 stall_kick 係 Mac：11/20 の軍勢の増し（後備え・佐久間の後ろの備え 約二百人が岸の四十m 内）で枠が空かず、
    //   鉄砲が出ないまま物見の段から先へ進めなかった（自動遊び 874×402 で 600秒 k=1 のまま）。八秒空かなければ、上限を越えても十人だけ出す
    let noCap = false;
    if (ctx.makeRoom(rt, 10) < 10) {
      S.roomWait ??= rt.t;
      if (rt.t - S.roomWait < 8) return;
      noCap = true;
    }
    const g = ctx.enemyGroup(rt, { noCap, faction: 'miyoshi', name: '葦に潜む三好の鉄砲', anchor: { x: MI.x + 24, z: MI.z - 3 }, facing: -Math.PI / 2, aggro: 16, seekRange: 40, width: 8, morale: 70 },
      ctx.dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 4 }, { type: 'ashigaru', n: 5 }], ctx.foe));
    if (!g || !g.count) return;
    S.g = g; S.k = 2; S.gT = rt.t;
    g.order = 'attack';
    rt.marker('nodaSnipe', () => { const u = g.units.find(fighting); return u ? { x: u.pos.x, z: u.pos.z } : null; }, '三好の鉄砲', { red: true, group: g });
    try { sfx('gun', 1); } catch (e) { /* 音が無くても進む */ }
    rt.say('足軽', '葦の中から撃って来たぞ！　舟で渡って来おった！', 3);
    // 11/17 K355（センゴク 6巻）：本願寺・三好の鉄砲は小舟で湿地を縦横に動き、葦の中から現れて撃つ。台詞の『舟で渡って来おった』の舟を、鉄砲の出た岸の水際に二艘（形は小舟一つを共用）
    if (!S.boats) { S.boats = true; const W = rt.world;
      for (const [dx, dz, r] of [[2, 5, 0.4], [-3, 9, -0.3]]) { const x = MI.x + 24 + dx, z = MI.z - 3 + dz;
        try { const d = W.waterDepthAt ? W.waterDepthAt(x, z) : 0; rt.scene.add(kobune(x, W.heightAt(x, z) + (d > 0 ? d : 0) + 0.05, z, -Math.PI / 2 + r, 6)); } catch (e) { /* 舟が置けなくても進む */ } } }
    rt.after(3.2, () => live() && rt.say('前田利家', '込め替えの隙に寄って突け！　水路の岸から追い払え！', 3.4));
  }
  function withdraw() {
    const g = S.g;
    if (!g || g.routed) return;
    // 少数まで減った時も、攻め先や追う相手を残さず出撃元へ退く。
    g.onArrive = null; g.focus = null;
    g.dest = { x: MI.x + 24, z: MI.z - 3 };
    g.noRout = false; g.morale = 0; g.order = 'retreat';
  }
  S.tick = () => {
    if (S.done || rt.over || F.ending || !rt.player.u.alive) return;
    if (F.step) { S.done = true; return; }
    const p = rt.player.u.pos;
    // 泥の岸から十二歩以内で見届ける。遠くで待つだけでは本人の物見の戦功にしない。
    if (S.k === 0 && Math.hypot(p.x - MI.x, p.z - MI.z) < 12) seen();
    if (S.k === 1) snipers();
    if (S.k === 2) {
      const left = S.g.units.filter(fighting).length;
      // 12/08 K780 係（act bot：三好の鉄砲を出所 (74,-22) まで追い、鉄砲が退いた後も岸から二十二m の所で 16→1080秒止まった。
      //   退いた後はピンが消え、岸へ戻れという印が無かった＝人も同じ）：退いた・崩れた後の岸は三十m まで広げ、岸へ印を立てる
      const atBank = Math.hypot(p.x - MI.x, p.z - MI.z) < (S.timedOut || S.g.routed ? 30 : 16);
      // 岸で実際に撃ち合ってから数える。遠くで待っただけでは追い払った事にしない。
      // 退く下知の後に岸へ戻っても、本人が追い払った知らせには替えない。
      if (S.contestedAt == null && !S.timedOut && !S.g.routed && S.g.order !== 'retreat' && atBank &&
          S.g.units.some(u => fighting(u) && Math.abs(u.pos.y - p.y) < 3 &&
            Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 40 &&
            !rt.army.wallBetween(p, -1, u.pos) && !rt.army.terrainBlocks(p, u.pos))) S.contestedAt = rt.t;
      // 葦や水際に残った数人の全滅待ちをしない。交戦が長引けば砦へ退く。
      // 11/10 クラウド：十五分に収めるため、岸での撃ち合いは七十秒、出撃から二百秒で三好の鉄砲は砦へ退く（act bot で物見の段が 286 秒）。
      if (!S.timedOut && (atBank && S.contestedAt != null && rt.t - S.contestedAt > 70 || rt.t - S.gT > 200) && !S.g.routed && left > 2) {
        withdraw();
        S.timedOut = true;
        rt.unmark('nodaSnipe');
        rt.marker('nodaMi', { x: MI.x, z: MI.z }, '水路の岸', { guideAlways: true, alwaysDistance: true });
        rt.say('前田利家', '三好の鉄砲が退くぞ。水路の岸で味方と合流せよ！', 3.5);
      }
      // 岸を離れた間に味方が倒しても、本人が戻るまで任務を果たした事にしない。
      if (S.k === 2 && atBank && (left <= 2 || S.g.routed || S.timedOut)) {
        S.k = 3; S.backT = rt.t;
        rt.unmark('nodaSnipe');
        rt.unmark('nodaMi');
        rt.marker('nodaMi', () => backPoint(rt.player.u.pos), '前田利家のいる堤', { guideAlways: true, alwaysDistance: true });
        withdraw();
        rt.say('前田利家', S.contestedAt == null ? '三好の鉄砲は砦へ退いた。堤へ戻れ、今日の下知を言うぞ' : '追い払ったな。堤へ戻れ、今日の下知を言うぞ', 3.5);
      }
    }
    // 帰り先を示し、本人が堤へ戻るまで下知の段へ進めない。
    // 印の十m 内へ来た所で声を返す（八m では印に着いてから数秒なにも起きなかった。11/14 クラウドE）
    // 12/08 K780 係（act bot：堤の東の端の印 (56,-2) の五m 手前 (59,-6) まで来ては岸へ戻り、土塁を西へ回って帰り先 (0,-2) へ着けず
    //   61→1080秒止まった。?k780jikan=0 でも同じ）：堤の東の端（BACK_EAST の十m 内）へ上がれば、堤へ戻ったと数える
    const backAt = Math.min(Math.hypot(p.x - BACK.x, p.z - BACK.z), Math.hypot(p.x - BACK_EAST.x, p.z - BACK_EAST.z) - 2.5);
    if (S.k === 3 && !S.backSaid && backAt < 10.5) { S.backSaid = true; S.backSaidT = rt.t; rt.say('前田利家', '戻ったか。堤の陰で槍を揃えよ、すぐ下知を出す', 3.5); }
    // 11/15 立身：堤へ戻っても始めから百五十秒（MIN_T）までは下知が来ず、八十秒台に戻ると一分ほど何も起きなかった（all-gate 野田・福島 brief 83秒）。
    //   着いて声を返したら、その声が終わる三秒で下知へ進む。早く戻らない時だけ MIN_T の後に進む。
    if (S.k === 3 && (backAt < 8 || S.backSaid) && rt.t - S.backT > 8 &&
        (rt.t - S.t0 >= MIN_T || S.backSaidT != null && rt.t - S.backSaidT >= 3)) finish();
  };
  function finish() {
    if (S.done || S.k !== 3 || F.step || rt.over || F.ending) return;
    S.done = true;
    rt.unmark('nodaMi'); rt.unmark('nodaSnipe');
    withdraw();
    ctx.ready();
  }
}

export function stageOf(rt) {
  const S = rt.flags.nodaSuiro;
  if (!S || S.done || rt.flags.step) return null;
  // 砦を見届けた時点で次の任務へ。伏兵が出るまでの五秒も済んだ物見へ戻さない。
  return S.k >= 1 ? 1 : 0;
}
// 12/09 クラウドせ（act bot 2本：物見と堤へ戻る段で、本人が鉄砲の避け足で淀川を南へ渡り、福島砦の前の逆茂木（z−41・x28〜62）と
//   砦の柵の間や深みの柵（z−28・x12〜52）の南の深みに入って、岸 (52,-17)・堤へ真っすぐ向かっては逆茂木と深みの柵に塞がれ、
//   物見で二百秒・堤へ戻る段で四百秒止まった（「前田利家のいる堤」へ最も近くで25m）。川の南からは、逆茂木の端と浅瀬（x52〜68）を回って戻る
const ABATIS = { x0: 27.8, x1: 62.2, z: -41.2 };
const FORD = { x: 60, z: -33 };
export function southWay(pos, to) {
  if (to.z < -27 || pos.z > -27.5) return to;
  if (pos.z < ABATIS.z + .4 && pos.x > ABATIS.x0 - 1.5 && pos.x < ABATIS.x1 + 1.5) {
    // 逆茂木と砦の柵の間：近い方の端の外へ
    return pos.x > (ABATIS.x0 + ABATIS.x1) / 2 ? { x: ABATIS.x1 + 3, z: ABATIS.z - 1.3 } : { x: ABATIS.x0 - 2.5, z: ABATIS.z - 1.3 };
  }
  if (pos.x < 53.5 || pos.x > 66.5) return FORD;   // 深みの柵の南：浅瀬の口へ
  return to;
}
// 物見と堤へ戻る段の避け足は、淀川の南（深みの柵より南）へ出さない
export function coverBlocked(rt, step) {
  const S = rt.flags.nodaSuiro;
  // 12/11 クラウド volta（K113・act bot：鉄砲の避け足で岸の東の深み (72〜80,-20〜-24)＝歩けない水の中へ入り、「前田利家のいる堤」(56,-2) へ戻れず
  //   61→1080秒 その中を回って任務失敗）：避け足は歩けない所（深み）へも出さない
  //   堤へ戻る間（k=3）は避け足そのものを止める（敵の居ない岸 (70,-14) で避け足と帰り道が打ち消し合い 42→419秒 回り続けた）
  return !!(S && !S.done && !rt.flags.step && step && (S.k === 3 || step.z < -26.5 || !rt.world.walkable(step.x, step.z)));
}
// bot：葦の岸へ
export function bot(b, goTo, p, inp, strike) {
  const S = b.flags.nodaSuiro;
  if (!S || S.done || b.flags.step) return false;
  // 物見の直後は五秒後の伏兵を岸で待つ。出る前に堤へ帰らない。
  const u = p.u;
  // 12/11 同：それでも東の深みに居る時は、まず浅い岸 (66,-16) へ上がる
  if (u.pos.x > 68.5 && u.pos.z < -18.5 && u.pos.z > -26 && !b.world.walkable(u.pos.x, u.pos.z)) { goTo(p, inp, 66, -16, 1.5); return true; }
  if (S.k <= 1) { const w = southWay(u.pos, S.at); goTo(p, inp, w.x, w.z, w === S.at ? 3 : 1.5); return true; }
  // 撃退の条件を満たしたら岸へ戻る。残兵を追い続けると、岸での完了判定に入れない。
  if (S.k === 2 && S.g && !S.timedOut && !S.g.routed &&
      Math.hypot(u.pos.x - S.at.x, u.pos.z - S.at.z) < 16) {
    let e = null, best = Infinity, left = 0;
    for (const v of S.g.units) if (fighting(v)) {
      left++;
      // 水路の岸で追い払う。深みへ逃れた残兵を追って持ち場を離れない。
      if (Math.hypot(v.pos.x - S.at.x, v.pos.z - S.at.z) > 24) continue;
      const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z); if (d < best) { best = d; e = v; }
    }
    if (e && left > 2) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (best > 2.2) {
        const dx = e.pos.x - S.at.x, dz = e.pos.z - S.at.z, k = Math.min(1, 12 / Math.hypot(dx, dz));
        goTo(p, inp, S.at.x + dx * k, S.at.z + dz * k, 2);
      } else strike(p, inp, e, best);
      return true;
    }
  }
  // 敵を追って岸から離れた時は、持ち場へ戻ってから下知を受けに行く。
  if (S.k === 2) { const w = southWay(u.pos, S.at); goTo(p, inp, w.x, w.z, w === S.at ? 3 : 1.5); }
  else {
    const to = backPoint(u.pos), w = southWay(u.pos, to);
    goTo(p, inp, w.x, w.z, w !== to ? 1.5 : to === BACK ? 3 : 2);
  }
  return true;
}
