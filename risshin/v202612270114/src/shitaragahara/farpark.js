// K564 11/29 クラウド kaito2 毎時（設楽原 携帯の開戦の山 292〜329＞250）：
//   山の九割は本人から百五十m 内の前線（柵の鉄砲・真田の一つ目の波・騎馬衆）で、見せ場なので削らない。
//   代わりに、本人とカメラから百七十m より遠く・敵の九十m 内に居ず、持ち場に立って待つ組（馬場隊・内藤・原の控え・逍遥軒の騎馬衆・遠い柵の区間など）を
//   木津川口の沖の船団（b_kizugawa.js kzParkTick）と同じ形で兵の並び（army.units）から army.parked へ移す。
//   体は場に残す（名のある将・騎馬は止まった形のまま見え、名の無い兵は遠景の束に描かれる）。画面の両軍の人数は army._shedN で変えない。
//   百五十m 内へ寄る・敵が九十m 内へ来る・組が動き出す（order が hold でない）・崩れる・傷を受ける・戦が終わる時は 0.5 秒で戻す。携帯だけ。?shfarpark=0 で止める
const OFF = typeof location !== 'undefined' && /[?&]shfarpark=0\b/.test(location.search);
const PARK2 = 170 * 170, WAKE2 = 150 * 150, FOE2 = 90 * 90;
// 11/29 08:50 クラウド設楽原の持ち主（K564）：開戦60秒、本人から六百m 南の竹広で、山県の残りと竹広の鉄砲組・槍組が八〜二十m で向き合ったまま
//   誰も打ち掛からず（的も刃も無し）、敵が九十m 内に居るので休めず十人余りが兵の数に入っていた。三百m より遠い組は、九十m 内の敵が
//   止まって待つ（持ち場・的無し・刃無し）間だけ休ませる。敵が動き出す・的を持つ・打ち掛かる時は、今まで通り起こす
const FAR2 = 300 * 300;
const foeBusy = (f) => !!(f.target?.alive || f.atk || f.swing || f.fleeing || (f.group && f.group.order !== 'hold'));
// 11/30 stall_kick 係 Mac（K659 設楽原 携帯の本物の兵の山・mem_budget 300 --mobile 描かず peakU 305・200秒から 255〜270 が続く）：
//   百七十m より内で持ち場に立つ組（柵の後ろの備・控え・遠い鉄砲組・川向こうで待つ武田の備）は、九十m 内に敵の備が立つだけで休めず数に入っていた。
//   まだ 250 を越える間だけ、本人とカメラから七十m 外（起こすのは六十m 内）の組も、三百m 外と同じく「動く・的を持つ・打ち掛かる敵」が九十m 内に居ない間は休ませる。
//   体は場に残り遠景の束に描かれる（見た目は同じ）・寄る・敵が動く・傷・号令で 0.5 秒で起きる。携帯だけ。?shfarpark=0 で止める
const NEAR2 = 70 * 70, NWAKE2 = 60 * 60, CAP = 250;
const REAR23 = !(typeof location !== 'undefined' && /[?&]k1223rear=0\b/.test(location.search));

// 12/01 stall_kick 係 iMac（K738 設楽原の毎コマの使い捨て 30コマ 2MB）：for…of と ** をやめて番号で読み、兵の位置は一度だけ読む。
//   兵×敵の巡りは x の差が九十m 以上なら距離を測らずに外す（|dx|≥90 なら dx²≥FOE2 で元も同じ答え）。順と答えは前と同じ。
function groupFar(g, P, C, lim2, foes, deepAll = false) {
  let any = false;
  let deep = true;
  const G = g.units, n = G.length, Px = P.x, Pz = P.z, Cx = C ? C.x : 0, Cz = C ? C.z : 0;
  if (!deepAll) for (let i = 0; i < n; i++) {
    const u = G[i]; if (!u.alive || u.gone) continue;
    const ux = u.pos.x, uz = u.pos.z;
    let dx = ux - Px, dz = uz - Pz;
    if (dx * dx + dz * dz < FAR2) { deep = false; break; }
    if (C) { dx = ux - Cx; dz = uz - Cz; if (dx * dx + dz * dz < FAR2) { deep = false; break; } }
  }
  const FS = foes[g.team ? 0 : 1], nf = FS.length;
  for (let i = 0; i < n; i++) {
    const u = G[i]; if (!u.alive || u.gone) continue;
    any = true;
    const ux = u.pos.x, uz = u.pos.z;
    for (let j = 0; j < nf; j++) {
      const f = FS[j], fp = f.pos, dx = ux - fp.x;
      if (dx >= 90 || dx <= -90) continue;
      const dz = uz - fp.z;
      if (dx * dx + dz * dz < FOE2 && (!deep || foeBusy(f))) return false;
    }
    let dx = ux - Px, dz = uz - Pz;
    if (dx * dx + dz * dz < lim2) return false;
    if (C) { dx = ux - Cx; dz = uz - Cz; if (dx * dx + dz * dz < lim2) return false; }
  }
  return any;
}

// K564 11/29 クラウドす：共通の休み（idle_park.js・idle_far.js）が休ませた兵（idleSkip）は、体が場から外れ遠景の束に描かれるのに兵の並び（army.units）に残り、
//   設楽原の柵の休み（shIdleFill）も「もう休んでいる」と見て外さず、携帯の開戦45秒で約三十人が本物の兵の数に入っていた（佐久間・野々村の後備え・遠い鉄砲組・槍組・柵の区間）。
//   休む間だけ army.parked へ移す（見た目は同じ＝束は parked からも描く）。起きた（idleSkip が外れた）・倒れた・戦が終わる時は毎コマ見て戻す。?shfarpark=0 で止める
function shIdlePark(rt, A, F, stop, tick) {
  const L = F._shIkL || (F._shIkL = []);
  const park = A.parked || (A.parked = []), shed = A._shedN || (A._shedN = {});
  for (let i = L.length - 1; i >= 0; i--) {
    const u = L[i];
    if (!stop && u.idleSkip && u.alive && !u.gone && u._shIk) continue;
    L.splice(i, 1); u._shIk = false;
    const ix = park.indexOf(u);
    if (ix >= 0) { park.splice(ix, 1); A.units.push(u); u.warpedOnce = true; u.parkView = false; }
    shed[u.team] = Math.max(0, (shed[u.team] || 0) - 1);
  }
  if (!tick || stop) return;
  for (let i = A.units.length - 1; i >= 0; i--) {
    const u = A.units[i];
    if (!u.idleSkip || !(u._ipk || u._kyk) || u._shIk || u._shFp || !u.alive || u.gone || u.isPlayer || u.isStruct || u.team > 1) continue;
    A.units.splice(i, 1); park.push(u); L.push(u); u._shIk = true; u.parkView = true; shed[u.team] = (shed[u.team] || 0) + 1;
  }
}

export function shFarPark(rt, isTouch) {
  if (!isTouch || OFF) return;
  const F = rt.flags, A = rt.army, P = rt.player?.u?.pos;
  if (P && A) shIdlePark(rt, A, F, !!(rt.over || rt.result || F.ending || rt.t < 1), (F._shFpT || 0) <= rt.t);
  if (!P || !A || (F._shFpT || 0) > rt.t) return;
  F._shFpT = rt.t + 0.5;
  const C = rt.camera?.position || null;
  const park = A.parked || (A.parked = []), shed = A._shedN || (A._shedN = {});
  const stop = rt.over || rt.result || F.ending || rt.t < 1;   // 12/01 クラウドさ（落ちる6戦 設楽原 携帯の始めの1〜5秒 255〜264）：休ませ始めを五秒→一秒に（五秒までは遠くで待つ組も数に入っていた。5.5秒で 264→188）
  // 12/01 K738：敵の並びは使い回し、for…of の回し手を作らないよう番号で読む（同じ順・同じ答え）
  const mine = rt.player.u.group, foes = A._shFoes || (A._shFoes = [[], []]), AU = A.units, AG = A.groups;
  foes[0].length = 0; foes[1].length = 0;
  let over = -CAP;
  for (let i = 0; i < AU.length; i++) {
    const u = AU[i];
    if (u.alive && !u.gone && !u.dying && u.team <= 1 && !u.isStruct) foes[u.team].push(u);
    if (u.alive && !u.gone && u.type !== 'porter') over++;
  }
  for (let gi = 0; gi < AG.length; gi++) {
    const g = AG[gi];
    if (!g.units?.length || g === mine || rt.squadGroups?.includes(g)) continue;
    const was = !!g._shFp;
    //   11/30 クラウドわ（K659 織田編 携帯の本物の兵の山 289〜301）：退き口の奥（本人から三百m）で殿の段を待つ馬場隊（F.rear・十七人・討たれず狙われず）は
    //   order が attack・move のまま三百m 先で立ち・行き来し、hold でないので休めず、開戦から追い討ちまでずっと数に入っていた。追い討ちの下知の前は hold と同じく休ませる（起こす訳は同じ）
    const rearWait = g === F.rear && !F.pursuit && (g.order === 'attack' || g.order === 'move' || g.order === 'yari');
    let on = !stop && (g.order === 'hold' || rearWait) && !g.routed;
    // 12/23 01:58 UTC クラウド 設楽原の持ち主（act bot --mobile 0146：崩れの後、殿の持ち場を退き口 (112,34) に hold で移した馬場隊が、
    //   本人から二百m 余り南の川べり (213,-184) で休み（army.parked＝歩かない）、本人は退き口で百秒、馬場の来るのを待った）：
    //   崩れの後（段4から）、殿の隊が持ち場から三十m より離れている間は休ませない（持ち場へ歩かせる）。?k1223rear=0 で前
    if (on && REAR23 && g === F.rear && (F.nf?.step ?? 0) >= 4 && g.anchor) { const c = g.center(); if (Math.hypot(c.x - g.anchor.x, c.z - g.anchor.z) > 30) on = false; }
    const GU = g.units;
    if (on) for (let i = 0; i < GU.length; i++) {
      const u = GU[i];
      if (!u.alive || u.gone) continue;
      if (u.isPlayer || u.isStruct || u.target?.alive || u.atk || u.swing || u.fleeing || u.dying || (u._shFpHp != null && u.hp < u._shFpHp)) { on = false; break; }
    }
    let near = false;
    if (on) {
      const far = groupFar(g, P, C, was ? WAKE2 : PARK2, foes);
      //   近い休み：越えている時に入り、一度休んだ組は越えが消えても六十m の内へ寄るまで休ませる（立てては消すを避ける）
      if (!far && (over > 0 || g._shFpN)) near = groupFar(g, P, C, g._shFpN ? NWAKE2 : NEAR2, foes, true);
      on = far || near;
    }
    if (!on && !was) continue;
    if (on && !was && near) for (let i = 0; i < GU.length; i++) { const u = GU[i]; if (u.alive && !u.gone && !u._shFp && !u.idleSkip && AU.includes(u)) over--; }
    g._shFp = on; g._shFpN = on && near;
    for (let i = 0; i < GU.length; i++) {
      const u = GU[i];
      if (on) {
        if (u._shFp || !u.alive || u.gone || u.idleSkip) continue;
        const ix = A.units.indexOf(u); if (ix < 0) continue;
        A.units.splice(ix, 1); park.push(u); u._shFp = true; u.parkView = true; u._shFpHp = u.hp; shed[u.team] = (shed[u.team] || 0) + 1;
      } else if (u._shFp) {
        const ix = park.indexOf(u); if (ix >= 0) park.splice(ix, 1);
        A.units.push(u); u._shFp = false; u._shFpHp = null; u.warpedOnce = true; u.parkView = false;
        shed[u.team] = Math.max(0, (shed[u.team] || 0) - 1);
      }
    }
    // 12/23 クラウド 設楽原の一時間の持ち主（物差し⑤ ★★「隊列の崩れ」馬場隊 56回・act bot --mobile 1837）：休ませた馬場隊（rearWait＝move のまま休む）は兵の並びから外れて
    //   一歩も動かないのに、要（anchor）だけが控え (114,-205) へ歩き出し、marchPace が「遅れた兵」を待っては進み、要と兵が七〜五十m 離れたまま百秒余り（見張り _shitara_baba_slot.mjs：
    //   馬場信春 (146,-6) が army.units に居ず速さ0・持ち場は (138,-55) へ）。休む間に要が動く組は、休んだ兵を〇・五秒ごとに持ち場へ運ぶ（本人とカメラから百五十m 外・
    //   歩ける所だけ）＝隊は並んだまま控えへ下り、起きた時に一人ずつ遠くから駆けない。兵の数・休ませ方は同じ。?k1223fp=0 で前
    if (on && g.order === 'move' && g.dest && !CARRY_OFF) carryParked(rt, g, P, C);
  }
}
const CARRY_OFF = typeof location !== 'undefined' && /[?&]k1223fp=0\b/.test(location.search);
function carryParked(rt, g, P, C) {
  const W = rt.world, q = g._fpCarry || (g._fpCarry = { x: 0, z: 0 });
  // 12/23 22:50 UTC 次の持ち主：近い休み（六十〜七十m）の組も on になるので、運ぶ前と運んだ先の両方が本人とカメラから百五十m 外の時だけ運ぶ（見える所で兵が跳ばない）
  const seen = (x, z) => (x - P.x) ** 2 + (z - P.z) ** 2 < WAKE2 || (C && (x - C.x) ** 2 + (z - C.z) ** 2 < WAKE2);
  for (let i = 0, GU = g.units; i < GU.length; i++) {
    const u = GU[i];
    if (!u._shFp || !u.alive || u.gone) continue;
    g.slotPos(u.slot, g.initial, q);
    if ((q.x - u.pos.x) ** 2 + (q.z - u.pos.z) ** 2 < 1) continue;
    if (seen(u.pos.x, u.pos.z) || seen(q.x, q.z)) continue;
    if (W.walkable && W.walkable(q.x, q.z) === false) continue;
    u.pos.x = q.x; u.pos.z = q.z;
    if (W.heightAt) u.pos.y = W.heightAt(q.x, q.z);
    const dx = g.dest.x - g.anchor.x, dz = g.dest.z - g.anchor.z;
    if (dx * dx + dz * dz > 4) u.heading = Math.atan2(dx, dz);
    if (u.mesh) { u.mesh.position.copy(u.pos); u.mesh.rotation.y = u.heading; }
    u._cpx = undefined; u._spawnChkX = u.pos.x; u._spawnChkZ = u.pos.z;
  }
}
