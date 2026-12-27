// 脅威一覧の更新を待たず、届く刃を拾う。隠れた隊の古い狙いや
// 遠い空振りに向き直らず、長槍と柵越しの突きも間合いで調べる。
export function retreatAttacker(b, closing = false) {
  const u = b.player.u;
  let foe = null, best = Infinity, nearest = Infinity;
  for (const o of b.army.units) {
    if (!o.alive || o.team === u.team || o.gone || o.downed || o.fleeing || o.woundOut ||
        o.rearWound || o.noTarget || o.isStruct || o.group?.hidden || Math.abs(o.pos.y - u.pos.y) >= 3) continue;
    const swing = o.swing && !o.swing.done && o.swing.target === u ? o.swing : null;
    const atk = o.atk && !o.atk.ranged && !o.atk.bow && o.atk.target === u ? o.atk : null;
    const charge = o.charging && o.target === u;
    const pursuing = closing && o.target === u && !o.playerQueue &&
      (o.sidearm || o.type !== 'gun' && o.type !== 'bow');
    if (!swing && !atk && !charge && !pursuing) continue;
    const reach = o.reach || 2.8;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d > reach + (charge ? 3 : pursuing ? 1.4 : .8)) continue;
    const over = (o.wpnKind || o.lookWeapon) === 'spear' &&
      (swing || atk)?.kind === 'thrust' && d <= reach + .3;
    if (b.army.wallBetween(o.pos, o.team, u.pos, over)) continue;
    const soon = charge ? 0 : swing ? Math.max(0, swing.dur * swing.at - swing.t)
      : atk ? Math.max(0, atk.t) : Infinity;
    if (!foe || soon < best || soon === best && d < nearest) {
      foe = o; best = soon; nearest = d;
    }
  }
  return foe;
}

// 退く道を兵の体や追手の刃が塞ぐ時、道の内側の隙間へ一歩ずれる。
// 兵を動かしたり消したりせず、遊び手の歩く向きだけを選ぶ。
export function retreatThroughGap(b, inp, allowed, distance = 1.5, avoidBlades = false, awayFrom = null) {
  if (!inp.k.has('KeyW')) return;
  const p = b.player, u = p.u;
  const q = b._botRetreatGap || (b._botRetreatGap = { at: -1, yaw: 0, goal: 0, x: 0, z: 0, open: false, step: { x: 0, z: 0 } });
  const goal = p.yaw, stride = Math.max(.3, Math.min(1.5, distance));
  // 走って角へ着いた時は、四分の一秒を待たず今の足場から調べ直す。
  // 刃から離れる時は、本人が止まっていても横槍と兵の隙間が変わる。
  // 普段の道よけだけ覚え、目前の刃を避ける判断では毎回調べ直す。
  if (!avoidBlades && q.at > b.t && q.avoidBlades === avoidBlades && q.awayFrom === awayFrom && Math.abs(stride - q.stride) < .05 && Math.cos(goal - q.goal) > 0.95 &&
      Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < .35) {
    p.yaw = q.yaw;
    if (!q.open) inp.k.delete('KeyW');
    return;
  }
  q.at = b.t + 0.25; q.goal = goal; q.yaw = goal; q.x = u.pos.x; q.z = u.pos.z; q.stride = stride; q.avoidBlades = avoidBlades;
  q.awayFrom = awayFrom;
  let best = -Infinity;
  // 前と横が詰まった時は、斜め後ろへ一歩離れてから道へ戻る余地も探す。
  // 八方向が全部塞がった時だけ、その間の八方向も調べる。
  // 斜めの戸口や兵の肩の隙間を見落として、退けるのに突きを待たない。
  // 普段の探索回数と、壁・火・刃を通さない条件は保つ。
  // 志賀の木戸や三方ヶ原の退路で味方の肩だけが塞ぐ時は、
  // 通常の移動と同じく徒歩の味方に道を譲ってもらう候補を最後に探す。
  const passAllies = avoidBlades && b.world.def?.yieldAlliedFoot !== false;
  for (let pass = 0; pass < (passAllies ? 2 : 1) && best === -Infinity; pass++)
  for (let i = 0; i < 16; i++) {
    if (i === 8 && best > -Infinity) break;
    const turn = i < 8
      ? i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 4
      : (2 * Math.floor((i - 8) / 2) + 1) * (i % 2 ? -1 : 1) * Math.PI / 8;
    const yaw = goal + turn, sx = Math.sin(yaw), sz = Math.cos(yaw);
    // 待ち場では追手の側を候補から外す。選んだ後で捨てると、通れる横道まで見落とす。
    if (awayFrom !== null && Math.cos(yaw - awayFrom) > .01) continue;
    const step = q.step;
    step.x = u.pos.x + sx * stride; step.z = u.pos.z + sz * stride;
    if (b.army.wallBetween(u.pos, -1, step) || !b.world.walkable(step.x, step.z, u.pos.y) ||
        Math.abs(b.world.heightAt(step.x, step.z) - u.pos.y) > 1.5 || allowed && !allowed(b, step)) continue;
    // 終点だけ安全な向きを選んだ後で止まると、横の通れる道を見落とす。
    // 刃から走って退く時は、途中の半歩も候補を選ぶ前に調べる。
    if (avoidBlades) {
      let clear = true;
      for (let n = 1; clear && n <= 3; n++) {
        step.x = u.pos.x + sx * stride * n / 3;
        step.z = u.pos.z + sz * stride * n / 3; step.y = u.pos.y;
        clear = b.world.walkable(step.x, step.z, u.pos.y) &&
          Math.abs(b.world.heightAt(step.x, step.z) - u.pos.y) <= 1.5 && (!allowed || allowed(b, step));
      }
      if (!clear) continue;
    }
    let crowd = 0, unsafe = false;
    for (const o of b.army.units) {
      if (o === u || !o.alive || o.gone || o.downed || o.noTarget || o.isStruct || o.group?.hidden ||
          Math.abs(o.pos.y - u.pos.y) > 2) continue;
      if (pass && o.team === u.team && !o.mounted) continue;
      const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z;
      // 六歩の外の長槍も、一歩退いた先へ届く。体の検査の広さを保ち、
      // 刃から離れる時だけ槍の長さと歩幅まで拾う。
      const radius = avoidBlades ? Math.max(6, (o.reach || 2.8) + .8 + stride) : 6;
      if (Math.abs(dx) > radius || Math.abs(dz) > radius) continue;
      // 行き先だけでなく一歩の途中も調べ、兵を突き抜ける道を選ばない。
      const along = Math.max(0, Math.min(stride, dx * sx + dz * sz));
      const gap = Math.hypot(dx - sx * along, dz - sz * along);
      const end = Math.hypot(o.pos.x - step.x, o.pos.z - step.z);
      // 初めから離れる歩みだけ通す。終点が遠くても、途中で兵の体を横切る足は塞がる。
      const clearance = dx * sx + dz * sz <= 0 ? end : gap;
      if (avoidBlades && clearance < 1.4 && clearance + .01 < Math.hypot(dx, dz) &&
          !b.army.wallBetween(u.pos, -1, o.pos)) { unsafe = true; break; }
      // 塀の向こうの密集は、こちらの戸口や曲輪の足場を塞がない。
      if (clearance < 1.4 && !b.army.wallBetween(u.pos, -1, o.pos)) crowd += (1.4 - clearance) * 6;
      // 肩が空いていても、本人を狙う槍の前へ退けば次の突きを受ける。
      // 順番待ちは体だけ数え、実際の追手から刃の外へ離れる向きを選ぶ。
      const pursuing = o.target === u || o.atk?.target === u || o.swing && !o.swing.done && o.swing.target === u;
      // 待ち場から離れる一歩では、着地点だけでなく振り出された横槍の途中も除く。
      const striking = o.atk?.target === u && !o.atk.ranged && !o.atk.bow ||
        o.swing?.target === u && !o.swing.done;
      if (avoidBlades && o.team !== u.team && !o.fleeing && !o.woundOut &&
          (striking || pursuing && !o.playerQueue && (o.sidearm || o.type !== 'gun' && o.type !== 'bow')) &&
          gap < (o.reach || 2.8) + .6 && gap + .01 < Math.hypot(dx, dz) &&
          // 柵が体を止めても槍は届く。打ち手から本人への刃の通り道で調べる。
          !b.army.wallBetween(o.pos, -1, u.pos, (o.wpnKind || o.lookWeapon) === 'spear')) { unsafe = true; break; }
      if (o.team !== u.team && pursuing && !o.playerQueue && !o.fleeing && !o.group?.routed &&
          !o.woundOut && !o.rearWound && (o.sidearm || o.type !== 'gun' && o.type !== 'bow')) {
        const reach = (o.reach || 2.8) + 0.8;
        if (end < reach && !b.army.wallBetween(o.pos, -1, u.pos, (o.wpnKind || o.lookWeapon) === 'spear')) {
          crowd += (reach - end) * 3;
        }
      }
    }
    if (unsafe) continue;
    const score = Math.cos(turn) * 2 - crowd;
    if (score > best) { best = score; q.yaw = yaw; }
  }
  // 道の内側に歩ける一歩が無い間は壁へ押し続けず、次の探し直しを待つ。
  q.open = best > -Infinity;
  if (!q.open) inp.k.delete('KeyW');
  p.yaw = q.yaw;
}

// 待ち場へ刃が届いたら、廃止された回避ではなく普段の駆け足で一歩離れる。
// 向きは打ち手へ残す。気力を条件にせず、壁・火・切岸と兵の隙間を調べる。
export function retreatRunFromBlade(b, inp, allowed, direction = null) {
  const p = b.player, u = p.u, face = p.yaw;
  if (p.mounted || u.climb || p.knockT > 0) return false;
  // 印へ向かう棒を先に取り消す。退ける隙間が無い時や途中の足場が悪い時に、
  // 直前の歩みだけが残って、危険と判定した刃へ走り続けないようにする。
  inp.axis = null; inp.runHeld = false;
  // 道を移る途中は、その退路を優先する。待ち場では追手の反対側を探す。
  const goal = direction ?? face + Math.PI;
  p.yaw = goal;
  inp.k.add('KeyW');
  let stride = 1.5;
  retreatThroughGap(b, inp, allowed, stride, true, direction === null ? face : null);
  // 戸口や列の角では、長い横歩きが通っても退き先へ半歩進める事がある。
  // 横か後ろへそれる時だけ半歩も調べ、壁・兵・刃の検査を通った方を選ぶ。
  const longOpen = inp.k.has('KeyW'), longYaw = p.yaw;
  if (!longOpen || Math.cos(longYaw - goal) < .5) {
    stride = .5; p.yaw = goal;
    inp.k.add('KeyW');
    retreatThroughGap(b, inp, allowed, stride, true, direction === null ? face : null);
    // 半歩で退き先へ近づけなければ、確かめ済みの長い一歩を保つ。
    if (longOpen && (!inp.k.has('KeyW') || Math.cos(p.yaw - goal) <= Math.cos(longYaw - goal) + .01)) {
      stride = 1.5; p.yaw = longYaw; inp.k.add('KeyW');
      b._botRetreatGap.yaw = longYaw; b._botRetreatGap.stride = stride; b._botRetreatGap.open = true;
    }
  }
  const walk = p.yaw, moving = inp.k.has('KeyW');
  inp.k.delete('KeyW'); p.yaw = face;
  if (!moving || direction === null && Math.cos(walk - face) > .01) return false;
  // 終点だけが平らでも、途中の切岸や火を横切らない。
  const step = b._botRetreatRunPoint || (b._botRetreatRunPoint = { x: 0, y: 0, z: 0 });
  for (let i = 1; i <= 3; i++) {
    step.x = u.pos.x + Math.sin(walk) * i * stride / 3;
    step.z = u.pos.z + Math.cos(walk) * i * stride / 3; step.y = u.pos.y;
    if (!b.world.walkable(step.x, step.z, u.pos.y) ||
        Math.abs(b.world.heightAt(step.x, step.z) - u.pos.y) > 1.5 ||
        allowed && !allowed(b, step)) return false;
  }
  const axis = b._botRetreatRunAxis || (b._botRetreatRunAxis = { x: 0, y: 0 });
  axis.x = Math.sin(face - walk); axis.y = -Math.cos(walk - face);
  inp.axis = axis; inp.runHeld = true;
  return true;
}

// 構えを解く前に、確かめた一歩で振り出された刃の外まで離れられるかを見る。
// 長槍の内側や、半歩だけ空いた戸口では、時間が残っていても受けを残す。
export function retreatLeavesBlades(b, inp) {
  const p = b.player, u = p.u, axis = inp.axis, gap = b._botRetreatGap;
  if (!axis || !gap?.open || !inp.runHeld) return false;
  const dx = -Math.sin(p.yaw) * axis.y - Math.cos(p.yaw) * axis.x;
  const dz = -Math.cos(p.yaw) * axis.y + Math.sin(p.yaw) * axis.x;
  // 被弾直後は本人の足が45％になる。平時の足で離れ切れると見込むと、
  // よろめいている間に受けを解き、次の突きを受けてしまう。
  // 回復後の加速は当てにせず、今の足で安全な時だけ受けを解く。
  // 脚の深手はよろめきの後にも残る。本人と同じ傷の下限と走る時の
  // 減速を使い、遅い足で届く突きの前に受けを解かない。
  const woundsOff = typeof location !== 'undefined' && /[?&]toff\b/.test(location.search);
  const legW = !woundsOff && u.woundSlow > Math.max(.12, b.def?.woundEffectMin ?? 0) ? u.woundSlow : 0;
  // 自分の技が残っている間は、退く入力へ替えても足はすぐには戻らない。
  // 本人の移動と同じ減速の行き先を使い、回復途中の速さも上積みしない。
  // 構えを解いても刃から離れ切れない間は、受けたまま退く。
  const slowTo = p.pending ? .55 : u.swing && u.swing.t < Math.min(.18, u.swing.dur) ? .7 : 1;
  const attackSlow = Math.min(p.atkSlow ?? 1, slowTo);
  // 本人の歩みが測った坂・泥・浅瀬の減速も使う。平地の足で離れ切れると
  // 見込むと、遅い足場で追手の突きより先に受けを解いてしまう。
  // 地形の再探索や使い捨ての箱を増やさず、下りの加速は上積みしない。
  const terrainSpeed = Math.min(1, u._terrainFx?.spd ?? 1);
  const speed = terrainSpeed * 4.4 * (1 - legW * .3) * (p.staggerT > 0 ? .45 : 1) * attackSlow;
  // 停止・切り返し直後は最高速まで加速する時間も要る。本人の移動と同じ
  // 具足の重さを使い、退く向きの今の速さから進める距離を見込む。
  const initial = p.vel ? Math.min(speed, p.vel.x * dx + p.vel.z * dz) : speed;
  const acceleration = 13 - Math.max(0, Math.min(.5, p.def || 0)) * 3;
  for (const o of b.army.units) {
    if (!o.alive || o.team === u.team || o.fleeing || o.gone || o.downed || o.woundOut || o.rearWound ||
        o.noTarget || o.isStruct || o.group?.hidden || Math.abs(o.pos.y - u.pos.y) >= 3) continue;
    const swing = o.swing && !o.swing.done && o.swing.target === u;
    const attack = o.atk && !o.atk.ranged && !o.atk.bow && o.atk.target === u;
    const charge = o.charging && o.target === u;
    if (!swing && !attack && !charge) continue;
    const reach = (o.reach || 2.8) + .6;
    if (Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) > reach + 3 ||
        b.army.wallBetween(u.pos, -1, o.pos, (o.wpnKind || o.lookWeapon) === 'spear')) continue;
    const impact = charge ? 0 : swing ? Math.max(0, o.swing.dur * o.swing.at - o.swing.t) : o.atk.t;
    // 指の出足に余裕を残す。確かめていない二歩目まで走れるとは見込まない。
    const time = Math.max(0, impact - .12);
    const travel = Math.min(gap.stride, Math.max(0,
      speed * time - (speed - initial) * (1 - Math.exp(-acceleration * time)) / acceleration));
    // 切り返しても横向きの勢いはすぐには消えない。退く向きだけで
    // 距離を見積もると、木戸や殿の角で横槍へ流れる間に受けを解く。
    const drift = (1 - Math.exp(-acceleration * time)) / acceleration;
    const lateral = p.vel ? (p.vel.x * dz - p.vel.z * dx) * drift : 0;
    if (Math.hypot(o.pos.x - u.pos.x - dx * travel - dz * lateral,
        o.pos.z - u.pos.z - dz * travel + dx * lateral) <= reach) return false;
  }
  return true;
}

// 戸口や手当ての印で止まっていても、目前の刃には退路の側へかわす。
// 一歩が空いているだけでは足りない。回避の三歩全部を調べる。
export function retreatDodge(b, inp, walk, allowed) {
  // 携帯には避ける釦が無い（Simple is the best）。押せない Space のために歩みを止めて立ち尽くさない。
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('touch')) return false;
  const p = b.player, u = p.u;
  const step = b._botRetreatDodgePoint || (b._botRetreatDodgePoint = { x: 0, y: 0, z: 0 });
  for (let i = 0; i < 5; i++) {
    const turn = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 4;
    const yaw = walk + turn, sx = Math.sin(yaw), sz = Math.cos(yaw);
    let clear = true;
    for (let n = 1; clear && n <= 3; n++) {
      step.x = u.pos.x + sx * n; step.z = u.pos.z + sz * n; step.y = u.pos.y;
      clear = !b.army.wallBetween(u.pos, -1, step) && b.world.walkable(step.x, step.z, u.pos.y) &&
        Math.abs(b.world.heightAt(step.x, step.z) - u.pos.y) <= 1.5 && (!allowed || allowed(b, step));
    }
    if (!clear) continue;
    for (const o of b.army.units) {
      if (o === u || !o.alive || o.gone || o.downed || o.noTarget || o.isStruct || o.group?.hidden ||
          Math.abs(o.pos.y - u.pos.y) > 2) continue;
      const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z;
      if (Math.abs(dx) > 7 || Math.abs(dz) > 7 || b.army.wallBetween(u.pos, -1, o.pos)) continue;
      const forward = dx * sx + dz * sz, along = Math.max(0, Math.min(3, forward));
      const end = Math.hypot(o.pos.x - step.x, o.pos.z - step.z);
      const gap = Math.hypot(dx - sx * along, dz - sz * along);
      // 追う相手と、既に振り出した刃の相手は別。戸口で止まった時も
      // 本人へ残る突き・横薙ぎの間合いへ回避しない。
      const striking = o.atk?.target === u && !o.atk.ranged && !o.atk.bow ||
        o.swing?.target === u && !o.swing.done;
      const pursuing = !o.playerQueue && o.target === u &&
        (o.sidearm || o.type !== 'gun' && o.type !== 'bow');
      // 既に触れている兵から離れる足は通し、途中で肩を横切る足は除く。
      // 着地点が安全でも、途中で横槍へ近づく回避は選ばない。
      // 初めから離れる足を丸め誤差で塞がないよう、一センチの余裕を残す。
      if ((forward <= 0 ? end : gap) < 1.4 ||
          o.team !== u.team && !o.fleeing && !o.woundOut && (striking || pursuing) &&
          gap < (o.reach || 2.8) + .6 && gap + .01 < Math.hypot(dx, dz)) { clear = false; break; }
    }
    if (!clear) continue;
    const axis = b._botRetreatDodgeAxis || (b._botRetreatDodgeAxis = { x: 0, y: 0 });
    axis.x = Math.sin(p.yaw - yaw); axis.y = -Math.cos(yaw - p.yaw);
    inp.axis = axis; inp.k.delete('KeyW'); inp.runHeld = false;
    inp.e.add('Space');
    return true;
  }
  return false;
}
