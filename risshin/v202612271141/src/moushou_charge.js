// 猛将の突撃（kaito 12/16「磯野とかそういう本だとかいいとか、強い武将の突撃感がたりない」）の共通の部品。
//   普通の兵の寄せ（mass_charge.js の塊の寄せ）と違い、名のある将が先頭に立つ一つの隊を「止められない楔」にする：
//   ①魚鱗（gyorin）に密に固まり、駆け足で押す。将は楔の先の真ん中へ。
//   ②当たった者は押し飛ばされ・倒れ（cavalryImpact と同じ入れ物）、無名の兵の一部は背を見せて逃げる。当たった備の士気が落ちる（士気の色が落ちる）。
//   ③地鳴り（蹄）・鬨の声が、本人に近づくほど大きく。楔の後ろに土煙。
//   ④将は固い（命の下限 hpFloor）。すぐには討てないが、無敵にはしない（戦の側が invuln を付けた時だけ無敵）。
//   字の説明は足さない（CLAUDE.md 2章）。兵は足さない・強さ（打つ傷）も変えない。重さ：四分の一秒に一度、本人の九十歩内の隊だけ当たりを調べ、一度に十人まで。
//   ?msc0 で前の動き（比べの時だけ）。
//   使い方：moushouCharge(rt, g, { lead }) を一度。段を破るたびに moushouSurge(rt, g) で勢いを付け直す。止めるのは moushouStop(rt, g)。
import { enemyRush } from './audio.js';

const OFF = () => typeof location !== 'undefined' && /[?&]msc0\b/.test(location.search);
const hyp = Math.hypot;
const gone = (g) => !g || !g.count || g.routed || g.order === 'retreat' || g.order === 'flee';

export function moushouCharge(rt, g, o = {}) {
  if (!g || g._msc || OFF()) return null;
  const lead = o.lead || g.leader || g.units?.find((u) => u.alive && (u.name || u.type === 'busho'));
  const light = !!o.light;
  const S = g._msc = { lead, light, form0: g.formation, k: o.k ?? 1, t0: rt.t, until: o.secs ? rt.t + o.secs : Infinity, hits: 0, rows: 0, met: new Set(), broke: new Set(),
    stopWhen: o.stopWhen, sndT: 0, shoutT: 0, dustT: 0, fleeShare: o.fleeShare ?? 0.35, range: o.range ?? 90, noRout0: g.noRout, morale0: g.morale };
  g.formation = 'gyorin'; g.allOutRun = true;
  if (light) g.morale = Math.max(g.morale ?? 0, 90); else { g.noRout = true; g.morale = 100; g._mscManual = true; }
  if (o.speed) g.speed = Math.max(g.speed || 0, o.speed);
  // 固い隊（槍列が崩れにくい）：受ける傷を割る。止めた時に戻す
  if (o.def) { S.def0 = g.defMult; g.defMult = Math.max(g.defMult || 1, o.def); }
  const arm = () => {
    // 枠待ちで兵が後から立つ隊は、立った時に将を決め直す
    if (!S.lead || !S.lead.alive || S.lead.group !== g) S.lead = g.leader || g.units?.find((u) => u.alive && (u.name || u.type === 'busho')) || null;
    const L = S.lead; if (!L || S.armed === L) return;
    S.armed = L;
    // 将は楔の先の真ん中：前の段の真ん中の持ち場と入れ替える
    const n = g.initial || g.units.length, cols = Math.max(2, Math.ceil(Math.sqrt(n * 0.6))), want = Math.floor(cols / 2);
    const other = g.units.find((u) => u.slot === want);
    if (other && other !== L) { const s0 = L.slot; L.slot = other.slot; other.slot = s0; }
    // 固い：命の下限（三割）。戦が別に invuln を付けていればそのまま
    L.hpFloor = Math.max(L.hpFloor || 0, o.floor ?? 0.3);
    L.cheer = 1.5;
  };
  if (g.count) arm();
  if (o.sound !== false) try { enemyRush(1); } catch (e) { /* 音が無くても進む */ }
  const tick = () => {
    if (!g._msc || g._msc !== S) return;
    // 枠待ち（anePending など・まだ兵の居ない隊）は六十秒まで待つ。止めずに兵が立つのを待つ
    if (!rt.over && !S.stopWhen?.() && (g.anePending || !g.count) && !g.routed && rt.t - S.t0 < 60) { rt.after(0.5, tick); return; }
    if (rt.over || gone(g) || rt.t > S.until || S.stopWhen?.()) { moushouStop(rt, g); return; }
    arm();
    step(rt, g, S);
    rt.after(0.25, tick);
  };
  rt.after(0.25, tick);
  return S;
}

// 段を破った・新手が続いた時：勢いを付け直す（鬨の声と太鼓の寄せ・当たった備の覚えを空に）
export function moushouSurge(rt, g, k = 1) {
  const S = g?._msc; if (!S) return;
  for (const q of S.met) if (!S.broke.has(q)) S.met.delete(q);
  S.shoutT = 0; S.sndT = 0;
  g.morale = 100; g.allOutRun = true; g.formation = 'gyorin';
  try { enemyRush(k); } catch (e) { /* 音が無くても進む */ }
  if (S.lead?.alive) { S.lead.cheer = 1.5; rt.army.play('eshout', S.lead.pos, 1.6); }
}

export function moushouStop(rt, g) {
  const S = g?._msc; if (!S) return;
  g._msc = null; g.allOutRun = false; g._mscCd = rt.t + 45;
  (rt._mscLog || (rt._mscLog = [])).push({ g: g.name, lead: S.lead?.name, t0: Math.round(S.t0), t1: Math.round(rt.t), hits: S.hits, rows: S.rows });   // 確かめの記録（小さい）
  if (S.light) { if (g.formation === 'gyorin') g.formation = S.form0; } else g.noRout = S.noRout0;
  if ('def0' in S) g.defMult = S.def0 ?? 1;
}

// 全戦に一度に効かせる（battle.js が毎コマ呼ぶ）：名のある猛将が率いる隊が、本人の百十歩内で敵と三十五歩に迫ったら、二十二秒の突撃を一度。
//   戦の筋書きが自分で突撃を持つ隊（_mscManual・mass_charge の _charge）と、ほめた天王寺・別の係の関ヶ原は触らない（skip の id）。
//   兵の数・強さ・士気の崩れの決まりは変えない（light：不退転にしない）。四十五秒に一度まで。def.noMoushou で止める。
export const MOUSHOU = /磯野員昌|山県昌景|本多忠勝|森長可|柴田勝家|前田利家|真田信繁|真田幸村|島津義弘|島津豊久|可児才蔵|馬場信春|柿崎景家|鬼小島|内藤昌豊|原虎胤|佐久間盛政|井伊直政|福島正則|加藤清正|立花宗茂|後藤又兵衛|後藤基次|真柄直隆|真柄直澄|山中鹿介|山中幸盛|前田利益|前田慶次|蒲生氏郷|上杉謙信|武田信繁|土屋昌続|木村重成|塙直之|塙団右衛門/;
const SKIP = /^(tennoji|k15_tennoji_okayama|k06_sekigahara)$/;
export function moushouAutoTick(rt, dt, id = '') {
  const A = rt.army, P = rt.player?.u, def = rt.def;
  if (!A || !P || !P.alive || rt.over || rt.aftermath || def?.noMoushou || def?.dojo || def?.town || OFF()) return;
  if ((rt._mscT = (rt._mscT || 0) - dt) > 0) return;
  rt._mscT = 1;
  if (SKIP.test(id)) return;
  for (const g of A.groups) {
    if (g._msc || g._mscManual || g._charge || (g._mscCd || 0) > rt.t || g.isPlayerSquad || g.routed || g.hidden || g.ambush || g.civ || g.isGun || g.garrison || g.interiorHold || (g.count || 0) < 8) continue;
    if (g.order !== 'attack' && g.order !== 'move' && g.order !== 'path') continue;
    const L = g.leader; if (!L || !L.alive || L.fleeing || !L.name || !MOUSHOU.test(L.name)) continue;
    if (hyp(L.pos.x - P.pos.x, L.pos.z - P.pos.z) > 110) continue;
    if (!A.nearestEnemy(L, 35, (v) => !v.fleeing && !v.isStruct && !v.civ && !v.noTarget)) continue;
    moushouCharge(rt, g, { lead: L, light: true, secs: 22, sound: g.team !== P.team || hyp(L.pos.x - P.pos.x, L.pos.z - P.pos.z) < 60 });
  }
}

const _c = { x: 0, z: 0 };
function step(rt, g, S) {
  const A = rt.army, me = rt.player?.u, W = rt.world;
  let n = 0, cx = 0, cz = 0, vx = 0, vz = 0;
  for (const u of g.units) if (u.alive && !u.fleeing) { n++; cx += u.pos.x; cz += u.pos.z; vx += u.mv?.x || 0; vz += u.mv?.z || 0; }
  if (!n) return;
  _c.x = cx / n; _c.z = cz / n;
  const sp = hyp(vx, vz) / n, dP = me ? hyp(_c.x - me.pos.x, _c.z - me.pos.z) : 999;
  if (dP > S.range + 60) return;
  const t = rt.t, k = Math.max(0.25, Math.min(1, 1.25 - dP / 120)) * S.k;
  const fl = sp > 0.3 ? 1 / (sp * n) : 0, fx = vx * fl, fz = vz * fl;
  // 地鳴り：蹄と足音が近づくほど大きく。鬨の声は四秒に一度
  if (t >= S.sndT && sp > 1.5) { S.sndT = t + 1.7; A.play(g.units.some((u) => u.alive && u.mounted) ? 'hooves' : 'tramp', _c, k); }
  if (t >= S.shoutT) { S.shoutT = t + 4; A.play('eshout', _c, 0.8 + k * 0.8); }
  // 土煙：楔の後ろに、駆けている間だけ半秒に一つ
  if (t >= S.dustT && sp > 2 && W?.dustCloud && dP < 120) { S.dustT = t + 0.5; W.dustCloud(_c.x - fx * 4, _c.z - fz * 4, true, false); }
  // 当たった備が崩れた（背を向けた・尽きた）ら、一段破った事にして鬨で勢いを付け直す（段を一つずつ破る）
  for (const vg of S.met) if (!S.broke.has(vg) && (vg.routed || vg.order === 'flee' || (vg.count || 0) <= 2)) {
    S.broke.add(vg); S.rows++;
    if (!S.light && dP < 140) moushouSurge(rt, g, 0.7 + Math.min(0.3, S.rows * 0.1));
  }
  if (dP > S.range) return;
  // 当たり：前へ動いている者の前一間半の敵を押し飛ばす
  let budget = 10;
  for (const u of g.units) {
    if (budget <= 0) break;
    if (!u.alive || u.fleeing || u.downed || u.stagger > 0 || !u.mv) continue;
    const us = hyp(u.mv.x, u.mv.z), lead = u === S.lead;
    if (us < (u.mounted ? 2.5 : 1.6) && !lead) continue;
    const hx = Math.sin(u.heading), hz = Math.cos(u.heading);
    A.forNear(u.pos.x, u.pos.z, u.mounted || lead ? 2.6 : 2, (v) => {
      if (budget <= 0 || v === u || !v.alive || v.team === u.team || v.isStruct || v.type === 'dummy' || v.group?.civ || v.mounted || v.downed || v.__mscT > t) return;
      const dx = v.pos.x - u.pos.x, dz = v.pos.z - u.pos.z, ahead = dx * hx + dz * hz;
      if (ahead < 0.2 || Math.abs(dx * hz - dz * hx) > 1.3 || Math.abs(v.pos.y - u.pos.y) > 1.8) return;
      v.__mscT = t + 1.6; budget--; S.hits++;
      const boss = v.type === 'busho' || v.invuln || !!v.name;
      const force = (u.mounted ? 9.5 : lead ? 9 : 6.8) * S.k * (boss ? 0.45 : 1);
      if (A.cavalryImpact) A.cavalryImpact(u, v, force, dx * hz - dz * hx >= 0 ? 1 : -1);
      const vg = v.group;
      if (vg && !vg.isPlayerSquad) {
        // 当たった備の士気：初めて当たった時に大きく、その後は一当たりごとに少し
        if (!S.met.has(vg)) { S.met.add(vg); vg.morale = Math.max(0, (vg.morale ?? 70) - 14 * S.k); A.play('unitBreak', v.pos, 0.7); }
        else vg.morale = Math.max(0, (vg.morale ?? 70) - 1.2 * S.k);
      }
      // 背を見せて逃げる：無名の徒歩で、士気の落ちた備の者から一部
      if (!boss && !v.isPlayer && !v.isTaisho && vg && vg.leader !== v && !vg.isPlayerSquad && !vg.noRout && (vg.morale ?? 70) < 65 &&
          ((v.id | 0) * 2654435761 >>> 0) % 100 < S.fleeShare * 100) {
        const fd = vg.fleeDir;
        v.moraleDir = v.moraleDir || { x: 0, z: 0 };
        v.moraleDir.x = fd ? fd.x : hx; v.moraleDir.z = fd ? fd.z : hz;
        v.moraleFleeDir = v.moraleDir;
        v.fleeing = true; v.fleeT = A.time; v.target = null; v.atk = null; v.swing = null; v.turnBack = 0;
      }
    });
  }
}
