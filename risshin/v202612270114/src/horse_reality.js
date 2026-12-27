// 馬の怯えと進路の拒み。周囲は四分の一秒ごとに調べ、入れ物を毎コマ作らない。
import { CollisionGrid } from './collision_grid.js';
const K1226HK_OFF = typeof location !== 'undefined' && /[?&]k1226hk=0\b/.test(location.search);
export function horseGunshot(army, pos, team = -1) {
  // 12/01 K738：一発ごとに呼ばれるので for…of の回し手を作らないよう番号で読む（同じ順・同じ答え）
  const AU = army.units;
  for (let i = 0; i < AU.length; i++) {
    const u = AU[i];
    const H = (u.mounted || u.isPlayer) && u.alive && u.horse?.userData.horse;
    if (!H) continue;
    // 自分の馬は慣れた乗馬。味方（自分の組）の鉄砲では止まらない（kaito 10/12：駆ける最中に勝手に手綱を引かれて邪魔）
    if (u.isPlayer && team === u.team) continue;
    const d = Math.hypot(u.pos.x - pos.x, u.pos.z - pos.z);
    // 12/26 k1226hk（紙 docs/specs/horse_mikata_teppo_1226.md）：味方の騎馬は味方の一発では怯えを三割だけ溜める。
    //   河田の砦の段で池田長吉の馬が自分の隊の鉄砲で百二十秒に二十八回竿立ちになり、大将を待って隊ごと止まった。敵の一発は今のまま
    if (d < 35) H.shock = Math.min(2, (H.shock || 0) + (1 - d / 35) * 0.8 * (!K1226HK_OFF && team >= 0 && team === u.team ? 0.3 : 1));
  }
  const LH = army.looseHorses;
  if (LH) for (let i = 0; i < LH.length; i++) {
    const o = LH[i], p = o.h.position;
    if (Math.hypot(p.x - pos.x, p.z - pos.z) < 35 && !(o.held > 0)) {
      o.kept = false; o.shyT = 4; o.shyDir = Math.atan2(p.x - pos.x, p.z - pos.z);
      if (o.h.userData.horse) o.h.userData.horse.spook = 1;
    }
  }
}

export function horseStartle(army, u, strength, player = null) {
  const H = u.horse?.userData.horse, now = player ? player.rt.t : army.time;
  if (!H || H.dead || H.startleAt > now) return;
  H.startleAt = now + 1.8;
  H.fear = Math.min(2, (H.fear || 0) + strength);
  // 自分の馬は勝手にいななき・のけぞって止まらない（kaito 11/6 CA・十九の5「スペースの時だけ短く」）。進路を拒む（前へ出ない）だけで、向きは変えられる
  if (player) {
    const rt = player.rt, early = rt.t < Math.max(45, rt.def.openingSafe || 0);
    const foeNear = !early && army.nearestEnemy && army.nearestEnemy(player.u, 10);
    if (H.fear > 1.6 && foeNear && strength >= 1.2 && Math.random() < 0.15) player.fall();
    return;
  }
  H.rear = Math.min(1, 0.5 + strength * 0.4); H.spook = 1;
  u.charging = false; u.chargeCd = army.time + 6;
  u.mv.x = u.mv.z = u.vel.x = u.vel.z = 0;
  u.atk = null; u.swing = null; u.pAtk = null;
  army.play('neigh', u.pos, 0.8);
  if (player) {
    player.hspd = 0; player.horseStopUntil = now + 1.4;
    player.pending = null; player.buffer = 0; player.chargeT = 0;
    // 慣れた乗馬は銃声だけでは主を落とさない。開戦の間（味方の斉射）は竿立ちまで。落ちるのは敵が間近で、ひどく怯えた時だけ
    const rt = player.rt, early = rt.t < Math.max(45, rt.def.openingSafe || 0);
    const foeNear = !early && army.nearestEnemy && army.nearestEnemy(player.u, 10);
    if (H.fear > 1.4 && foeNear && Math.random() < 0.25) player.fall();
    else if (!(player.horseFearWarnAt > now)) {
      player.horseFearWarnAt = now + 30; player.rt.hud.flash(H.refuseReason ? `馬が${H.refuseReason}を避けている。横か後ろへ退く` : '馬が音に怯えた。危ない所から離れよ', 'dim');
    }
  } else {
    u.stagger = Math.max(u.stagger || 0, 1.4);
    if (!u.invuln && H.fear > 1.1 && Math.random() < 0.3) army.pullOff(u, null);
  }
}

// 馬ごとに全兵を見ず、進路の升だけを見る。結果は馬の既存の入れ物へ戻す。
function senseHorseSpear(o, H) {
  if (H.spearDanger) return;
  const u = H.senseUnit, g = o.group;
  if (!o.alive || o.mounted || o.team === u.team || o.fleeing || o.stagger > 0.3 || !g || g.routed || g.formation !== 'yari' || (g.order !== 'yari' && g.order !== 'hold') || (o.wpnKind || o.lookWeapon) !== 'spear') return;
  const x = o.pos.x - u.pos.x, z = o.pos.z - u.pos.z;
  if (Math.abs(o.pos.y - u.pos.y) > 2 || x * H.senseFX + z * H.senseFZ <= 0 || Math.abs(x * H.senseFZ - z * H.senseFX) > 1.8) return;
  const d2 = x * x + z * z;
  if (d2 > H.senseReach * H.senseReach) return;
  const d = Math.sqrt(d2);
  if ((-x * Math.sin(o.heading) - z * Math.cos(o.heading)) / (d || 1) > 0.5) H.spearDanger = true;
}

const NO_FIRES = [];
export function horseThreatTick(army, u, dt, player = null) {
  const H = u.mounted && u.horse?.userData.horse;
  if (!H || H.dead) return false;
  const now = player ? player.rt.t : army.time;
  H.fear = Math.max(0, (H.fear || 0) - dt * 0.08);
  if (H.shock > 0) {
    const shock = H.shock; H.shock = 0;
    // 自分の馬は、敵の筒先がごく近い時だけ竿立ちで止まる。それも十五秒に一度まで。ほかは怯えを溜めるだけ
    // 11/18 K365 cloud-32：35m 内の一発ごとに竿立ちで止まり、天王寺・岡山では 240 秒に 766 回（騎馬 115）、突撃が当たらなかった。
    //   戦馬は遠い一発では止まらない：近い一発（約 20m 内）・一斉射撃・溜まった怯えで竿立ち。駆けている突撃の馬はさらに強い音でだけ止まる
    if (!player) { if (shock >= (u.charging ? 0.55 : 0.32) || H.fear > 1.2) horseStartle(army, u, shock, player); else H.fear = Math.min(2, (H.fear || 0) + shock * 0.3); }
    else if (shock >= 1.2 && !(H.playerStartleAt > now)) { H.playerStartleAt = now + 15; horseStartle(army, u, shock, player); }
    else H.fear = Math.min(2, (H.fear || 0) + shock * 0.3);
  }
  if (!u.mounted) return false;
  if (H.senseAt > now) return H.refuseUntil > now;
  H.senseAt = now + 0.25;
  const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
  const reach = Math.min(7, 3.8 + Math.hypot(u.vel.x, u.vel.z) * 0.3);
  let danger = false, strength = 0.35; H.refuseReason = '';
  const R = (player ? 2.2 : reach) + 1.4;
  // 12/01 K738：騎馬ごとの柵・火の巡りの for…of の使い捨てを外し番号で読む（同じ順・同じ答え）
  const structs = army.structs;
  for (let si = 0; si < structs.length; si++) {
    const s = structs[si];
    if (!s.alive || !s.seg || s.opened) continue;
    const a = s.seg;
    // 11/21 クラウド17：怖がるのは前の reach（最大七m）と横 1.3m の内だけ。区画の外枠がそれより遠ければ先に弾く（結果は同じ・騎馬ごとに柵の区画を全部なめていた）
    if (u.pos.x < Math.min(a[0], a[2]) - R || u.pos.x > Math.max(a[0], a[2]) + R || u.pos.z < Math.min(a[1], a[3]) - R || u.pos.z > Math.max(a[1], a[3]) + R) continue;
    const dx = a[2] - a[0], dz = a[3] - a[1], len = dx * dx + dz * dz;
    if (!len) continue;
    const k = Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / len));
    const x = a[0] + k * dx - u.pos.x, z = a[1] + k * dz - u.pos.z;
    const forward = x * fx + z * fz;
    // 自分の馬は、壁沿いの並足や向き直りで怯え続けない。敵の柵へ正面から駆け込む時だけ拒む。
    if (player && (s.team === u.team || Math.hypot(u.vel.x, u.vel.z) <= 7 || Math.abs(fx * dz - fz * dx) / Math.sqrt(len) < 0.55)) continue;
    if (forward > 0 && forward < (player ? 2.2 : reach) && Math.abs(x * fz - z * fx) < (player ? 0.75 : 1.3)) { danger = true; H.refuseReason = '柵や壁'; break; }
  }
  if (!danger) {
    H.senseUnit = u; H.senseFX = fx; H.senseFZ = fz; H.senseReach = reach; H.spearDanger = false;
    army.forNear(u.pos.x, u.pos.z, reach, senseHorseSpear, H);
    H.senseUnit = null;
    // 自分の馬は、並足で槍の列へ近づく時は止まらない（kaito 11/11「W を押しても進まない時がある」）。駆け込む時だけ拒む
    if (H.spearDanger && (!player || Math.hypot(u.vel.x, u.vel.z) > 7)) { danger = true; H.refuseReason = '槍の列'; strength = 0.6; }
  }
  const fires = army.world.fires || NO_FIRES;
  for (let fi = 0; fi < fires.length; fi++) {
    const f = fires[fi];
    if (f.lit === false || f.carrierUnit === u || Math.abs((f.base || 0) - u.pos.y) > 5) continue;
    const x = f.x - u.pos.x, z = f.z - u.pos.z, d = Math.hypot(x, z);
    // 11/10 関所2（根白坂）：真上の篝火（陣幕の口の夜の灯）で四方とも拒み、馬上の本人が動けなくなった。背を向ければ離れられるよう、前にある火だけ拒む
    // 自分の馬は脇を通る火では止めない（岩村 11/10：一の折れの道ばたの篝火）。
    if (d < 1.8 + (f.size || 1) && x * fx + z * fz > 0 && (!player || Math.abs(x * fz - z * fx) < 1.2)) { danger = true; H.refuseReason = '火'; strength = 0.8; break; }
  }
  H.refuseUntil = danger ? now + 0.3 : 0;
  // 11/18 K365 cloud-32：並足で柵・壁・槍の列に寄った馬まで竿立ちでいなないていた（天王寺岡山 240 秒に 173 回）。並足は止まるだけ、駆け込んだ時だけ竿立ち
  if (danger && !(u._refuseGraceT > now) && (player || Math.hypot(u.vel.x, u.vel.z) > 3)) horseStartle(army, u, strength, player);
  return danger;
}

// 疲れ切った馬は駆けられない。休んでからでなければ駆け足を再開しない。
export function horseExhausted(H, fatigue) {
  if (!H) return fatigue >= 0.85;
  if (fatigue >= 0.85) H.exhausted = true;
  else if (fatigue < 0.55) H.exhausted = false;
  return !!H.exhausted;
}

// 柵・砦の区画を 8m の升に分けて持つ（空馬ごとに全部を見ない）。区画の数が変われば作り直す。升には区画の外枠を 2m 広げて入れる
const LOOSE_CELL = 8, NONE = [];
// 11/29 K564（cloud-12・設楽原 alloc_prof で horseLooseMove が割り当ての一位）：Math.hypot は呼ぶたびに数の入れ物を作るので、空馬の歩みは平方根で同じ距離を出す。無い solids にも毎歩 [] を作らない
const hyp2 = (a, b) => Math.sqrt(a * a + b * b), LOOSE_W = [];
function looseStructsNear(army, x, z) {
  const S = army.structs, G = army._looseGrid;
  let g = G && G.src === S && G.n === S.length ? G : null;
  if (!g) {
    const m = new Map();
    const put = (s, x0, z0, x1, z1) => {
      for (let i = Math.floor((x0 - 2) / LOOSE_CELL); i <= Math.floor((x1 + 2) / LOOSE_CELL); i++)
        for (let j = Math.floor((z0 - 2) / LOOSE_CELL); j <= Math.floor((z1 + 2) / LOOSE_CELL); j++) {
          const k = i * 65536 + j; let a = m.get(k); if (!a) m.set(k, a = []); a.push(s);
        }
    };
    for (const s of S) {
      if (s.seg) { const a = s.seg; put(s, Math.min(a[0], a[2]), Math.min(a[1], a[3]), Math.max(a[0], a[2]), Math.max(a[1], a[3])); }
      else if (s.solidR) put(s, s.x - s.solidR, s.z - s.solidR, s.x + s.solidR, s.z + s.solidR);
    }
    g = army._looseGrid = { src: S, n: S.length, m };
  }
  return g.m.get(Math.floor(x / LOOSE_CELL) * 65536 + Math.floor(z / LOOSE_CELL)) || NONE;
}
// 空馬も柵・急斜面・深い水を抜けない。移動線が柵をまたいだ時も止める。
export function horseLooseMove(army, o, dt) {
  if (Math.abs(o.spd) < 0.01) return;
  const p = o.h.position, ox = p.x, oz = p.z;
  // 11/28 K564（cloud-12・設楽原で空馬ごとに柵の区画千余りを毎コマなめていた・CPU 4倍遅く 1.4〜1.8ms）：柵・砦は 8m の升で引く（答えは同じ。動きは一コマ 1m 未満）
  const near = looseStructsNear(army, ox, oz);
  const x = ox + Math.sin(o.heading) * o.spd * dt, z = oz + Math.cos(o.heading) * o.spd * dt;
  let blocked = false;
  for (let n = 0; n < near.length; n++) {
    const s = near[n];
    if (!s.alive || !s.seg || s.opened) continue;
    const a = s.seg;
    // 11/21 クラウド17（設楽原の山場で空馬ごとに柵の区画千余りを全部なめていた）：動いた線と区画の外枠が 0.8m より離れていれば、近さも跨ぎも起きないので先に弾く（結果は同じ）
    if (Math.max(ox, x) < Math.min(a[0], a[2]) - 0.8 || Math.min(ox, x) > Math.max(a[0], a[2]) + 0.8 || Math.max(oz, z) < Math.min(a[1], a[3]) - 0.8 || Math.min(oz, z) > Math.max(a[1], a[3]) + 0.8) continue;
    const dx = a[2] - a[0], dz = a[3] - a[1], len = dx * dx + dz * dz;
    if (!len) continue;
    const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len));
    const d = hyp2(x - a[0] - k * dx, z - a[1] - k * dz);
    const side0 = (ox - a[0]) * dz - (oz - a[1]) * dx, side1 = (x - a[0]) * dz - (z - a[1]) * dx;
    const mx = x - ox, mz = z - oz;
    const end0 = (a[0] - ox) * mz - (a[1] - oz) * mx, end1 = (a[2] - ox) * mz - (a[3] - oz) * mx;
    if (d < 0.8 || (side0 * side1 < 0 && end0 * end1 <= 0)) { blocked = true; break; }
  }
  const y = army.world.heightAt(x, z);
  if (Math.abs(y - p.y) > 0.35 + hyp2(x - ox, z - oz) * 0.65 || (army.world.waterDepthAt && army.world.waterDepthAt(x, z) > 0.8)) blocked = true;
  // 建物・陣幕にも馬の幅を残す。短く区切って薄い壁を飛び越さない。
  const steps = Math.max(1, Math.ceil(hyp2(x - ox, z - oz) / 0.4)), solids = army.solids || NONE;
  // 11/29 K564（cloud-12・設楽原：空馬は一コマ十数頭しか通らず速い形に仕上がらないまま、歩みごとに solids 六百余りを数の箱を作りながらなめ、
  //   一コマ百数十KBを割り当てていた）：歩みの線の外枠に掛かる物だけを一度拾い、歩みごとはそれだけを見る（歩みの点は外枠の内なので答えは同じ）
  const bx0 = Math.min(ox, x) - 0.8, bx1 = Math.max(ox, x) + 0.8, bz0 = Math.min(oz, z) - 0.8, bz1 = Math.max(oz, z) + 0.8;
  const W = LOOSE_W; let nw = 0;
  // K738 6章の手3（11/30 stall_kick 係 iMac・設楽原 alloc_prof で一コマ約100KB の二位）：空馬ごとに solids 六百余りを毎コマ全部なめていた。
  //   兵の当たりと同じ升の表（solidCollision・升の外枠 0.7m＋引く所 2m の余裕）で始めの点の近くだけ引く。一コマの動きが 1.2m 内なら外枠に掛かる物は全部入り、順も同じ（答えは同じ）。それより動いた時は今までどおり全部
  if (solids.length && Math.abs(x - ox) <= 1.2 && Math.abs(z - oz) <= 1.2) {
    const WG = army.solidCollision || (army.solidCollision = new CollisionGrid());
    if (WG.list !== solids || WG.time !== army.time || WG.length !== solids.length || WG.structs !== false) WG.update(solids, army.time, false);
    const ids = WG.query(ox, oz);
    for (let n = 0; n < ids.length; n++) { const w = solids[ids[n]]; if (w.x1 < bx0 || w.x0 > bx1 || w.z1 < bz0 || w.z0 > bz1) continue; W[nw++] = w; }
  } else for (let i = 0; i < solids.length; i++) { const w = solids[i]; if (w.x1 < bx0 || w.x0 > bx1 || w.z1 < bz0 || w.z0 > bz1) continue; W[nw++] = w; }
  for (let i = 1; i <= steps && !blocked; i++) {
    const px = ox + (x - ox) * i / steps, pz = oz + (z - oz) * i / steps;
    // 麓を通る戦だけ勾配の上限を使う。小刻みな歩みでも急斜面へ登らせない。
    const climb = army.world.def.looseHorseClimbTan;
    if (climb != null && (!army.world.walkable(px, pz) || army.world.slopeTan(px, pz) > climb)) { blocked = true; break; }
    for (let n = 0; n < near.length; n++) {
      const s = near[n];
      if (s.alive && !s.opened && s.solidR && hyp2(px - s.x, pz - s.z) < s.solidR) { blocked = true; break; }
    }
    if (blocked) break;
    for (let n = 0; n < nw; n++) {
      const w = W[n];
      if (w.struct && (!w.struct.alive || w.struct.opened)) continue;
      if (w.yTop != null && p.y >= w.yTop - 0.05 || w.yBot != null && p.y + (w.bodyOverlap ? 2.4 : 0) < w.yBot) continue;
      if (px < w.x0 - 0.8 || px > w.x1 + 0.8 || pz < w.z0 - 0.8 || pz > w.z1 + 0.8) continue;
      let d;
      if (w.k === 'r') {
        const dx = px - w.x, dz = pz - w.z, lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
        d = hyp2(Math.max(0, Math.abs(lx) - w.hw), Math.max(0, Math.abs(lz) - w.hd));
        blocked = d < 0.8;
      } else if (w.k === 'c') blocked = hyp2(px - w.x, pz - w.z) < w.r + 0.8;
      else {
        const dx = w.bx - w.ax, dz = w.bz - w.az, len = dx * dx + dz * dz || 1;
        const k = Math.max(0, Math.min(1, ((px - w.ax) * dx + (pz - w.az) * dz) / len));
        blocked = hyp2(px - w.ax - k * dx, pz - w.az - k * dz) < w.r + 0.8;
      }
      if (blocked) break;
    }
  }
  for (let n = 0; n < nw; n++) W[n] = null;   // 前の戦の物を掴んだままにしない
  if (blocked) {
    o.spd = 0; o.heading += 1.3;
    // 驚いて逃げる向きも替え、次のコマで壁へ向き直り続けない。
    if (o.shyT > 0) o.shyDir = o.heading;
    if (o.mode === 'come') o.mode = 'wait';
  }
  else { p.x = x; p.z = z; p.y = y; }
}

const F19LOOSE = typeof location === 'undefined' || !/[?&]f19loose=0(&|$)/.test(location.search);   // 12/13 司令塔の許しで既定入り・?f19loose=0 で前の通り
let LOOSE_H = null, LOOSE_HIT = false;
function looseSee(u) {
  if (LOOSE_HIT) return;
  const h = LOOSE_H, t = u.target;
  if (!u.alive || u.fleeing || u.woundOut || u.isStruct || !t?.alive || t.isStruct || t.team === u.team) return;
  const dx = u.pos.x - h.position.x, dz = u.pos.z - h.position.z;
  if (dx * dx + dz * dz > 64 || Math.abs(u.pos.y - h.position.y) >= 5) return;
  const tx = t.pos.x - u.pos.x, tz = t.pos.z - u.pos.z;
  if (tx * tx + tz * tz < 16) LOOSE_HIT = true;
}
export function horseLooseDanger(army, h, now) {
  const H = h?.userData.horse;
  if (!H || H.dead) return false;
  let danger = H.shock > 0;
  H.shock = 0;
  if (!(H.looseSenseAt > now)) {
    H.looseSenseAt = now + 0.25; H.looseFire = false; H.looseCombat = false;
    for (const f of army.world.fires || []) {
      if (f.lit !== false && Math.abs((f.base || 0) - h.position.y) < 5 && Math.hypot(f.x - h.position.x, f.z - h.position.z) < 2 + (f.size || 1)) { H.looseFire = true; break; }
    }
    // 空馬は近くの斬り合いからも離れる。味方が並ぶだけでは驚かせない。
    // 12/12 F19（12/13 既定入り・?f19loose=0 で前）：前は放れ馬ごとに全部の兵を回していた（e09 終盤 185 秒の一コマで自己 9ms）。兵の升目（army.forNearIn）で 11m 内（升目の写しの位置）を候補にし、
    //   真偽は今まで通り今の位置で決める（8m 内・高さ 5m 内・目当てが 4m 内）。升目を作った後に兵が足された・抜かれた時（兵の数が違う）は今まで通り全部回す。答えは同じ真偽
    if (F19LOOSE && army.gList && army.forNearIn && army.gridUnitsN === army.units.length) { if (typeof window !== 'undefined') window.__f19looseN = (window.__f19looseN | 0) + 1; LOOSE_H = h; LOOSE_HIT = false; army.forNearIn(h.position.x, h.position.z, 10, 10, looseSee, null); LOOSE_H = null; if (LOOSE_HIT) H.looseCombat = true; }
    else for (const u of army.units) {
      const t = u.target;
      if (!u.alive || u.fleeing || u.woundOut || u.isStruct || !t?.alive || t.isStruct || t.team === u.team) continue;
      const dx = u.pos.x - h.position.x, dz = u.pos.z - h.position.z;
      if (dx * dx + dz * dz > 64 || Math.abs(u.pos.y - h.position.y) >= 5) continue;
      const tx = t.pos.x - u.pos.x, tz = t.pos.z - u.pos.z;
      if (tx * tx + tz * tz < 16) { H.looseCombat = true; break; }
    }
  }
  danger = danger || H.looseFire || H.looseCombat;
  if (danger) H.spook = 1;
  return danger;
}
