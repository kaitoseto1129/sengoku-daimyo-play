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
// 11/30 クラウドせ（K659 携帯の本物の兵の山 315＞250：開戦40秒の山県の騎馬・150秒の赤備えと二の備が出る時）：上の休みの後もまだ上限を越える時だけ、
//   百m より遠く持ち場に立って待つ組を遠い順に休ませ、上限の内へ（八十五m 内へ寄れば今まで通り起こす）。前線で打ち合う・斬り合う組は外さない
const OVER_PARK2 = 100 * 100, OVER_WAKE2 = 85 * 85;
const foeBusy = (f) => !!(f.target?.alive || f.atk || f.swing || f.fleeing || (f.group && f.group.order !== 'hold'));

function groupFar(g, P, C, lim2, foes) {
  let any = false;
  let deep = true;
  for (const u of g.units) {
    if (!u.alive || u.gone) continue;
    if ((u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < FAR2 || (C && (u.pos.x - C.x) ** 2 + (u.pos.z - C.z) ** 2 < FAR2)) { deep = false; break; }
  }
  for (const u of g.units) {
    if (!u.alive || u.gone) continue;
    any = true;
    for (const f of foes[g.team ? 0 : 1]) if ((u.pos.x - f.pos.x) ** 2 + (u.pos.z - f.pos.z) ** 2 < FOE2 && (!deep || foeBusy(f))) return false;
    if ((u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < lim2) return false;
    if (C && (u.pos.x - C.x) ** 2 + (u.pos.z - C.z) ** 2 < lim2) return false;
  }
  return any;
}

// 上限越えの時の休み：本人とカメラから百m（起こすのは八十五m）より遠く、五十m 内に敵の居ない組
const OVER_FOE2 = 50 * 50;
//   カメラの後ろ（向きから百度より外）に居る組は、本人から四十m（起こすのは三十m）より遠ければ同じく休ませる（画面に映らない）
const BACK_PARK2 = 40 * 40, BACK_WAKE2 = 30 * 30, BACK_COS = -0.17;
let camF = null;
// 上限越えで休ませた数。b_shitaragahara.js の realCap（携帯）はこの分を引く＝空いた枠に筋書きの新手が足されて、起きた時に山が跳ねない
export const SH_OV = { n: 0 };
function groupNear(g, P, C, foes, lim2 = OVER_PARK2) {
  let any = false;
  const bl2 = lim2 === OVER_PARK2 ? BACK_PARK2 : BACK_WAKE2;
  for (const u of g.units) {
    if (!u.alive || u.gone) continue;
    any = true;
    const pd2 = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
    let back = false;
    if (camF && C) { const dx = u.pos.x - C.x, dz = u.pos.z - C.z, l = Math.hypot(dx, dz) || 1; back = (dx * camF.x + dz * camF.z) / l < BACK_COS; }
    if (back ? pd2 < bl2 : (pd2 < lim2 || (C && (u.pos.x - C.x) ** 2 + (u.pos.z - C.z) ** 2 < lim2))) return false;
    for (const f of foes[g.team ? 0 : 1]) if ((u.pos.x - f.pos.x) ** 2 + (u.pos.z - f.pos.z) ** 2 < OVER_FOE2) return false;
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
    if (ix >= 0) { park.splice(ix, 1); A.units.push(u); u.warpedOnce = true; }
    shed[u.team] = Math.max(0, (shed[u.team] || 0) - 1);
  }
  if (!tick || stop) return;
  for (let i = A.units.length - 1; i >= 0; i--) {
    const u = A.units[i];
    if (!u.idleSkip || !(u._ipk || u._kyk) || u._shIk || u._shFp || !u.alive || u.gone || u.isPlayer || u.isStruct || u.team > 1) continue;
    A.units.splice(i, 1); park.push(u); L.push(u); u._shIk = true; shed[u.team] = (shed[u.team] || 0) + 1;
  }
}

export function shFarPark(rt, isTouch) {
  if (!isTouch || OFF) return;
  const F = rt.flags, A = rt.army, P = rt.player?.u?.pos;
  if (P && A) shIdlePark(rt, A, F, !!(rt.over || rt.result || F.ending || rt.t < 5), (F._shFpT || 0) <= rt.t);
  if (!F._shOvRt) { F._shOvRt = 1; SH_OV.n = 0; }
  if (!P || !A || (F._shFpT || 0) > rt.t) return;
  F._shFpT = rt.t + 0.5;
  const C = rt.camera?.position || null;
  { const m = rt.camera?.matrixWorld?.elements; if (m) { const fx = -m[8], fz = -m[10], l = Math.hypot(fx, fz); camF = l > 1e-3 ? { x: fx / l, z: fz / l } : null; } else camF = null; }
  const park = A.parked || (A.parked = []), shed = A._shedN || (A._shedN = {});
  const stop = rt.over || rt.result || F.ending || rt.t < 5;
  const mine = rt.player.u.group, foes = [[], []];
  for (const u of A.units) if (u.alive && !u.gone && !u.dying && u.team <= 1 && !u.isStruct) foes[u.team].push(u);
  const cap = (rt.def.realCap ?? 250) + SH_OV.n;
  for (let pass = 0; pass < 2; pass++) {
  const cand = pass ? [] : null;
  if (pass) { let n = 0; for (const u of A.units) if (u.alive && !u.gone && u.team <= 1) n++; if (stop || n <= cap) break; F._shOvN = n - cap; }
  for (const g of A.groups) {
    if (!g.units?.length || g === mine || rt.squadGroups?.includes(g)) continue;
    if (pass && g._shFp) continue;
    if (pass) {
      let on = g.order === 'hold' && !g.routed && !g.isPlayerSquad;
      if (on) for (const u of g.units) if (u.alive && !u.gone && (u.isPlayer || u.isStruct || u.target?.alive || u.atk || u.swing || u.fleeing || u.dying)) { on = false; break; }
      if (on && groupNear(g, P, C, foes)) cand.push(g);
      continue;
    }
    const was = !!g._shFp;
    let on = !stop && g.order === 'hold' && !g.routed;
    if (on) for (const u of g.units) {
      if (!u.alive || u.gone) continue;
      if (u.isPlayer || u.isStruct || u.target?.alive || u.atk || u.swing || u.fleeing || u.dying || (u._shFpHp != null && u.hp < u._shFpHp)) { on = false; break; }
    }
    if (on) on = g._shFpOv ? groupNear(g, P, C, foes, OVER_WAKE2) : groupFar(g, P, C, was ? WAKE2 : PARK2, foes);
    if (on && cand && !was) { cand.push(g); continue; }
    if (!on) g._shFpOv = false;
    if (!on && !was) continue;
    g._shFp = on;
    for (const u of g.units) {
      if (on) {
        if (u._shFp || !u.alive || u.gone || u.idleSkip) continue;
        const ix = A.units.indexOf(u); if (ix < 0) continue;
        A.units.splice(ix, 1); park.push(u); u._shFp = true; u._shFpHp = u.hp; shed[u.team] = (shed[u.team] || 0) + 1;
      } else if (u._shFp) {
        const ix = park.indexOf(u); if (ix >= 0) park.splice(ix, 1);
        A.units.push(u); u._shFp = false; u._shFpHp = null; u.warpedOnce = true; if (u._shOv) { u._shOv = false; SH_OV.n = Math.max(0, SH_OV.n - 1); }
        shed[u.team] = Math.max(0, (shed[u.team] || 0) - 1);
      }
    }
  }
  if (!pass || !cand.length) continue;
  const d2 = (g) => { const c = g.units.find((u) => u.alive && !u.gone)?.pos; return c ? (c.x - P.x) ** 2 + (c.z - P.z) ** 2 : 0; };
  cand.sort((a, b) => d2(b) - d2(a));
  let need = F._shOvN;
  for (const g of cand) {
    if (need <= 0) break;
    g._shFp = true; g._shFpOv = true;
    for (const u of g.units) {
      if (u._shFp || !u.alive || u.gone || u.idleSkip) continue;
      const ix = A.units.indexOf(u); if (ix < 0) continue;
      A.units.splice(ix, 1); park.push(u); u._shFp = true; u._shOv = true; u._shFpHp = u.hp; shed[u.team] = (shed[u.team] || 0) + 1; need--; SH_OV.n++;
    }
  }
  }
}
