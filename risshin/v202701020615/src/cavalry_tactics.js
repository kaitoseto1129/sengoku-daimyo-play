import { TYPES } from './units_data.js';
import { horseThreatTick } from './horse_reality.js';

// 騎乗・下馬の両方を残す。三河物語は下馬を基本とし、伊達日記などには馬上の戦いもある。
// 参考：中部大学「戦国時代における騎馬戦闘について―騎乗戦闘の再検討―」
// https://www.chubu.ac.jp/documents/digibook/glocal/glocal016/pageindices/index8.html
// 武田の無名の馬乗りは三人中二人が下馬する復元。史料で確定した割合ではない。
// 戦の定義の horseBattle: 'foot' / 'mounted' で個別に選べる。足軽を馬乗りにはしない。
export function cavalryRole(u, g, o, messenger) {
  if (u.type !== 'cavalry' && u.type !== 'samurai' && u.type !== 'busho') return;
  if (o.horseBattle === 'foot' || o.horseBattle === 'mounted') u.horseBattle = o.horseBattle;
  else if (u.type === 'cavalry') {
    if (u.name || messenger) { u.horseBattle = 'mounted'; return; }
    const k = g._horseBattleN || 0;
    g._horseBattleN = k + 1;
    u.horseBattle = g.faction === 'takeda' && k % 3 !== 0 ? 'foot' : 'mounted';
  }
}

// 12/10 クラウドせ：台本から一人を静かに下馬させる（関ヶ原の戸田勝成の最期・k06/itsuwa.js）
export function dismountNow(army, u) { if (u && u.mounted) onFoot(army, u); }

function onFoot(army, u) {
  const h = u.horse, g = u.group;
  army.setMounted(u, false);
  u.horse = null; u.autoHorse = false; u.charging = false;
  u.cv = null; u.cvT = 0; u.atk = null; u.swing = null; u.bind = null;
  u.dismounted = true; u.aiT = 0; u.horseBattle = 'foot';
  // 槍・具足・負傷はそのまま。馬の走力だけを徒歩の値に戻す。
  if (u.type === 'cavalry') u.type = 'samurai';
  const foot = u.type === 'busho' ? TYPES.busho : TYPES.samurai;
  u.speed = foot.speed; u.run = foot.run; u.windup = foot.windup;
  u.cdBase = foot.cd; u.cd = Math.max(u.cd, 0.6);
  if (g?._slotTypes) {
    g._slotTypes[u.slot] = u.type;
    let riders = 0;
    for (const t of g._slotTypes) if (t === 'cavalry' || t === 'horse') riders++;
    g.cavShare = riders / Math.max(1, g._slotTypes.length);
    g.cav = g._slotTypes.length >= 3 && g.cavShare >= 0.6;
    g._mix = null; // 次の持ち場計算から徒歩の段へ加わる。
  }
  if (!h || !h.position || !u.mesh?.position) return;   // 12/15：馬が形を持たない（描かずの束の馬）時は残さない（小牧 62 秒で落ちた）
  // 既にある馬を後ろに残す。銃声や火に驚けば、既存の空馬の処理で逃げる。
  h.position.copy(u.mesh.position); h.rotation.set(0, u.heading, 0);
  army.scene.add(h);
  const horses = army.looseHorses || (army.looseHorses = []);
  horses.push({ h, heading: u.heading, spd: 0, t: 0, calm: true,
    from: { team: u.team, house: '', name: u.name || '', speed: 1,
      hp: u.horseHp ?? 143, maxHp: u.horseMax ?? 143, hfat: u.hfat || 0, dismounted: true } });
  // 下馬で空馬の上限を増やさない。本人が置いた馬は片付けない。
  if (horses.length > 20) {
    let far = -1, distance = -1;
    const p = army.playerUnit?.pos || u.pos;
    for (let i = 0; i < horses.length; i++) {
      if (!horses[i].from?.dismounted) continue;
      const q = horses[i].h.position, d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > distance) { far = i; distance = d; }
    }
    if (far >= 0) army.scene.remove(horses.splice(far, 1)[0].h);
  }
}

// 接敵する前に減速し、足を止めて下馬する。無敵にはせず、怯え・負傷で支度が遅れる。
// 判断は半秒ごと。毎コマ、馬や行き先の入れ物を作らない。
export function cavalryDismountTick(army, u, dt) {
  if (u.isPlayer || !u.alive || u.fleeing || u.group?.routed) { u.dismountLeft = 0; return false; }
  if (!u.mounted) {
    if (u.lostHorseAt !== undefined && remountTick(army, u, dt)) return true;
    if (u.type === 'cavalry') onFoot(army, u);
    return false;
  }
  if (u.horseBattle !== 'foot') return false;
  if (!(u.dismountLeft > 0)) {
    if (u.dismountSenseAt > army.time) return false;
    u.dismountSenseAt = army.time + 0.5;
    const t = u.target?.alive ? u.target : army.nearestEnemy(u, 24);
    if (!t?.pos || Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) > 24 || Math.abs(t.pos.y - u.pos.y) > 3) return false;
    u.dismountLeft = 1.4;
  }
  // 下馬の支度中も、銃声・柵・槍への怯えと落馬は止めない。
  if (horseThreatTick(army, u, dt) || !u.mounted) return true;
  u.charging = false; u.atk = null; u.swing = null;
  const brake = Math.max(0, 1 - dt * 5);
  u.mv.x *= brake; u.mv.z *= brake; u.vel.x *= brake; u.vel.z *= brake;
  u.moving *= brake;
  if (Math.hypot(u.mv.x, u.mv.z) < 0.3 && !(u.stagger > 0) && !u.hit) u.dismountLeft -= dt;
  if (u.dismountLeft <= 0) {
    onFoot(army, u);
    u.mv.x = u.mv.z = u.vel.x = u.vel.z = 0;
    u.moving = 0;
  }
  return true;
}

// K715（kaito 11/26）：落馬して生きている兵・武将は、近く（28m）の自軍の空き馬へ歩いて戻り、乗り直す。
// 判断は半秒ごと。馬は本人（遊び手）が手綱を取っている物・繋いだ物・死んだ物は取らない。
function remountTick(army, u, dt) {
  if (u.isPlayer || !u.alive || u.fleeing || u.group?.routed || u.death || u.hit || army.time - u.lostHorseAt > 40) return false;
  if (u.remountSenseAt > army.time && !u.remountTo) return false;
  // K715：敵が槍の間合いにいる間は、背を向けて馬へ行かず斬り合う（半秒ごとに見る）
  if (!(u.remountFoeAt > army.time)) {
    u.remountFoeAt = army.time + 0.5;
    u.remountFoe = !!army.nearestEnemy(u, 3.5);
  }
  if (u.remountFoe) { u.remountTo = null; return false; }
  let o = u.remountTo;
  if (o && (!army.looseHorses || !army.looseHorses.includes(o))) o = u.remountTo = null;
  if (!o) {
    u.remountSenseAt = army.time + 0.5;
    const L = army.looseHorses; if (!L) return false;
    // 11/28 K715 の穴：伏せている二秒ほどの間に、空き馬は十六m より先へ駆け去っていた（見つける間合いを二十八m に）
    let bd = 28;
    for (const q of L) {
      if (q.kept || q.tied || q.held > 0 || !q.from || q.from.team !== u.team || q.h.userData.horse?.dead) continue;
      const d = Math.hypot(q.h.position.x - u.pos.x, q.h.position.z - u.pos.z);
      // 11/29 K715：本人（馬を降りている）が先に寄っている空き馬は兵が横取りしない
      const pu = army.playerUnit;
      if (pu && pu.alive && !pu.mounted && pu.team === u.team && Math.hypot(q.h.position.x - pu.pos.x, q.h.position.z - pu.pos.z) < Math.min(d, 6)) continue;
      // K715（kaito「元々乗ってた馬」）：自分の馬が近くにあればそれを取る。落ちた持ち主が戻ろうとしている馬は、ほかの者は取らない
      if (q.h === u._ownHorse) { o = q; break; }
      const w = q.owner;
      if (w && w !== u && w.alive && !w.mounted && !w.fleeing && army.time - w.lostHorseAt <= 40 && Math.hypot(q.h.position.x - w.pos.x, q.h.position.z - w.pos.z) < 28) continue;
      if (d < bd) { bd = d; o = q; }
    }
    if (!o) return false;
    u.remountTo = o;
  }
  const dx = o.h.position.x - u.pos.x, dz = o.h.position.z - u.pos.z, d = Math.hypot(dx, dz);
  if (d < 1.4) {
    const L = army.looseHorses, i = L.indexOf(o);
    if (i >= 0) L.splice(i, 1);
    u.remountTo = null; u.lostHorseAt = undefined;
    if (o.h.parent) o.h.parent.remove(o.h);
    army.setMounted(u, true, o.h);
    if (!u.mounted) { army.scene.add(o.h); L.push(o); return true; }
    // 馬の傷と疲れは馬に付いて行く。乗り手の足と間合いは乗っていた時に戻す（前は乗り直しても徒歩の足のままだった）
    if (o.from.maxHp) { u.horseMax = o.from.maxHp; u.horseHp = o.from.hp ?? o.from.maxHp; }
    u.hfat = o.from.hfat || 0;
    if (u._rode) { Object.assign(u, u._rode); u._rode = null; }
    return true;
  }
  o.held = 0.3;
  // 11/28 クラウド kaito2（K715 の穴）：mv を書くだけでは足が出ず（速さは steer が作る）、行き先の馬との間が縮まらなかった。
  //   ほかの歩みと同じく steer で寄る（描かずの通し：落ちた五騎が三十秒で一人も乗れなかった）。
  const w = u._remountWant || (u._remountWant = { x: 0, z: 0 });
  w.x = o.h.position.x; w.z = o.h.position.z;
  army.steer(u, dt, w, Math.max(u.speed || 0, (u.run || 8.5) * 0.6), Math.atan2(dx, dz));
  return true;
}
