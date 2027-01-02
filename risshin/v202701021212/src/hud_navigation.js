import { K1475 } from './k1475.js';
import { sightUnit } from "./battle_sight.js";
import { groundAt } from "./floors.js";
import { clearFoot } from "./cover_guide.js";
import { localClear } from "./army_local_way.js";
import { VIEW } from "./viewport.js";
import { retreatRequired, guidanceEnded, $, singleBattleGuide, setClass } from "./hud_common.js";
import { navigationEnemy } from "./mission_guide.js";
import { rainDanger } from "./arrow_rain.js";
import { S } from "./settings.js";
import { isTouch } from "./touch.js";
import { tr as f75tr, isEn as f75isEn } from './i18n.js';
import { K1496, drawYa } from './k1495_iro.js';
const F75MARK = typeof location !== 'undefined' && /[?&]f75mark=1/.test(location.search);   // 12/25 F75：英語の時だけ canvas の知らせの字を英語に（?f75mark=1・既定切）
const f75 = (s) => (F75MARK && f75isEn() ? f75tr(s) : s);

// 12/12 クラウド 山崎の持ち主（重さ・描かずの跳ね 729.9秒 retreatDestination→wallBetween 21ms）：退く行き先の候補で、
//   今の一番より近くない味方の陰（d が best 以上）と、敵から二m 離れない床は、十四歩の壁の見張り（safe）の前に外す。
//   どれも「かつ」の判定で、選ばれる行き先は前と同じ。全戦共通・?k1212rd=0 で前
const K1212RD = !/[?&]k1212rd=0\b/.test(globalThis.location?.search || '');
// 01/01 iMac JPjoy 六十本目（テスターの声 K2005「『守る』ボタンが機能しているのか分からない」・四十九本目 17:25 の見立て②）：守るの丸は 12/17 に全戦で外したのに声が来た。
//   残る「守る」は、守る相手の頭上と画面の端に出る盾の印の上の字だけ（桶狭間の救う相手と毛利・墨俣の人足・本能寺ほか）。盾の形の上に字が乗ると釦に見え、押しても何も起きない。
//   kaito 10/23「分からせるのは絵で、字は一切使わない」の通り、字を外して盾の絵だけにする（誰を守るかは右上の札の一行が言う）。全戦共通・?k0101mj=0 で前
const K0101MJ = !/[?&]k0101mj=0(&|$)/.test(globalThis.location?.search || '');
export class HudNavigation {


  // 戦ごとの退き先を優先し、ない時は敵から離れた仲間の後ろを半秒ごとに探す。
  // 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← retreatDestination 156KB）：配列の for…of は番号読みに（同じ順・同じ答え）
  retreatDestination(rt, enemy, treatment = false) {
    // 手当ての陰と通常の退き先を交互に探す戦では、それぞれの印を保つ。
    // 一つの印を共有すると、陰がないたびに退き先が足元から選び直される。
    if (rt.def.separateTreatmentRetreat) {
      let search = this.retreatSearch;
      if (search?.rt !== rt) search = this.retreatSearch = {
        rt, treatment: { cue: null, scanAt: 0 }, retreat: { cue: null, scanAt: 0 },
      };
      if (this.retreatGuide && (search.treatment.cue === this.retreatGuide || search.retreat.cue === this.retreatGuide)) {
        const previous = this.retreatGuide.treatment ? search.treatment : search.retreat;
        previous.scanAt = this.retreatScanAt;
      }
      const next = treatment ? search.treatment : search.retreat;
      this.retreatGuide = next.cue || (next.cue = { x: 0, z: 0, radius: 3, active: false, valid: false });
      this.retreatScanAt = next.scanAt;
    }
    const cue = this.retreatGuide || (this.retreatGuide = { x: 0, z: 0, radius: 3, active: false, valid: false, ally: null });
    cue.active = true;
    cue.enemy = enemy;
    if (cue.treatment !== treatment) { cue.valid = false; this.retreatScanAt = 0; }
    cue.treatment = treatment; cue.radius = treatment ? .9 : 3;
    const guide = rt.missionGuide, p = rt.player.u.pos;
    if (!treatment && guide?.marker?.guideArea === 'retreat') {
      cue.x = guide.pos.x; cue.z = guide.pos.z; cue.y = guide.pos.y; cue.radius = guide.marker.guideRadius || 3; cue.valid = true;
      if (rt.t >= this.retreatScanAt) {
        this.retreatScanAt = rt.t + .5; cue.ally = guide.marker.guideAlly?.() || null;
        let best = cue.ally?.alive ? 0 : 12;
        for (let i43 = 0, i43A = rt.army.units; i43 < i43A.length; i43++) { const a = i43A[i43];
          if (a === rt.player.u || !a.alive || a.gone || a.fleeing || a.woundOut || a.noTarget || a.civ || a.isStruct || a.team !== rt.player.u.team) continue;
          const d = Math.hypot(a.pos.x - cue.x, a.pos.z - cue.z);
          if (d < best && sightUnit(rt, a)) { best = d; cue.ally = a; }
        }
      }
      return cue;
    }
    cue.y = undefined;
    if (rt.t < this.retreatScanAt) return cue.valid ? cue : null;
    this.retreatScanAt = rt.t + .5;
    const point = this.retreatPoint || (this.retreatPoint = { x: 0, y: 0, z: 0 });
    const safe = (x, z) => {
      point.x = x; point.z = z;
      if (rt.def.retreatPointAllowed && !rt.def.retreatPointAllowed(rt, point)) return false;
      // 11/21 クラウド 忍城の持ち主（K564 重さ・frame_prof 150秒：この探しが半秒ごとに全兵を二重に回し、一コマ 1.8ms・山で 18ms）：
      //   近くの兵だけを升目（rebuildGrid の写し）から引く。判定の決まりは同じ。升目がまだ無い時は前の通り全兵を回す
      const army = rt.army, near = army.gridN != null && army.forNearIn ? (r, fn) => { const c = { hit: false }; army.forNearIn(x, z, r, r, (u, q) => { if (!q.hit && fn(u)) q.hit = true; }, c); return c.hit; }
        : (r, fn) => { for (let i62 = 0, i62A = army.units; i62 < i62A.length; i62++) { const u = i62A[i62]; if (fn(u)) return true; } return false; };
      if (!treatment && near(3, (u) => u !== rt.player.u && u.alive && !u.gone && !u.isStruct && Math.abs(u.pos.y - p.y) < 3 &&
          Math.hypot(x - u.pos.x, z - u.pos.z) < (u.mounted ? 3 : 2))) return false;
      if (treatment) {
        point.x = x; point.z = z; point.y = rt.def.retreatGroundAt?.(rt, x, z, p.y) ?? rt.world.heightAt(x, z);
        if (!rt.player.treatmentShelter(point)) return false;
      }
      if (near(6, (u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget && !u.civ && !u.isStruct &&
        u.team !== rt.player.u.team && Math.hypot(x - u.pos.x, z - u.pos.z) < 6)) return false;
      const length = Math.hypot(x - p.x, z - p.z), steps = Math.max(1, Math.ceil(length / 2));
      for (let i = 1; i <= steps; i++) {
        point.x = p.x + (x - p.x) * i / steps; point.z = p.z + (z - p.z) * i / steps;
        point.y = rt.def.retreatGroundAt?.(rt, point.x, point.z, p.y) ?? rt.world.heightAt(point.x, point.z);
        if (rt.def.retreatPointAllowed && !rt.def.retreatPointAllowed(rt, point)) return false;
        if (!rt.world.walkable(point.x, point.z, point.y) || Math.abs(point.y - p.y) > length * i / steps * .5 + .5 || rt.army.wallBetween(p, -1, point)) return false;
      }
      // 12/12 クラウド 田野の持ち主（重さ・描かずの跳ね 140秒 66ms のうち 8ms）：戦の定義の道の判定（田野は本人の当たりで道を辿る clearWalkTo）を
      //   安い判定（敵の近さ・段ごとの床）の後へ回す。どれも「かつ」の判定で、通る行き先は同じ。落ちる候補で重い辿りをしない
      point.x = x; point.z = z;
      if (rt.def.retreatPathAllowed && !rt.def.retreatPathAllowed(rt, point)) return false;
      return true;
    };
    // 安全な行き先は保つ。歩くたびに旗が足元へ移らないようにする。
    if (cue.valid && (!cue.house || !cue.house.burnt) && (!cue.ally || cue.ally.alive && !cue.ally.gone && !cue.ally.fleeing && sightUnit(rt, cue.ally)) && Math.hypot(cue.x - p.x, cue.z - p.z) < 28 && safe(cue.x, cue.z) &&
        (treatment || Math.hypot(cue.x - p.x, cue.z - p.z) < cue.radius || this.clearDestinationFloor(rt, cue.x, cue.z))) return cue;
    cue.house = null;
    // 既に味方の陰なら、動かず止まる場所を足元に示す。
    if (treatment && rt.player.treatmentShelter(p)) {
      if (!cue.valid || Math.hypot(cue.x - p.x, cue.z - p.z) >= cue.radius || !safe(cue.x, cue.z)) {
        cue.x = p.x; cue.z = p.z;
      }
      cue.valid = true; return cue;
    }
    cue.valid = false; cue.ally = null;
    let best = Infinity;
    // 家の候補がある戦も、実際に手当てでき、歩いて届く場所だけを案内する。
    if (treatment) for (const house of rt.def.treatmentHouses?.(rt) || []) {
      const q = house.approach;
      if (house.burnt || !q) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > 28 || d >= best || !safe(q.x, q.z)) continue;
      point.x = q.x; point.z = q.z; point.y = groundAt(rt.world, q.x, q.z, p.y);
      if (!clearFoot(rt, point) || !localClear(rt.army, p, point)) continue;
      best = d; cue.x = q.x; cue.z = q.z; cue.valid = true; cue.house = house;
    }
    if (cue.valid) return cue;
    for (let i104 = 0, i104A = rt.army.units; i104 < i104A.length; i104++) { const a = i104A[i104];
      if (a === rt.player.u || !a.alive || a.gone || a.fleeing || a.woundOut || a.noTarget || a.civ || a.isStruct || a.team !== rt.player.u.team ||
          treatment && (a.farSim || a.rearWound || a.downed || a.group?.hidden || a.group?.routed || a.stagger > 0 || a.hp < a.maxHp * .35 || a.type === 'dummy' || a.type === 'porter')) continue;
      if (Math.hypot(a.pos.x - p.x, a.pos.z - p.z) > 32 || !sightUnit(rt, a)) continue;
      let foe = enemy;
      if (treatment) {
        let nearest = 45 * 45;
        for (let i111 = 0, i111A = rt.army.units; i111 < i111A.length; i111++) { const o = i111A[i111];
          if (!o.alive || o.team === a.team || o.fleeing || o.civ || o.noTarget || o.isStruct || o.type === 'dummy' || o.type === 'porter') continue;
          const d = (o.pos.x - a.pos.x) ** 2 + (o.pos.z - a.pos.z) ** 2;
          if (d < nearest) { nearest = d; foe = o; }
        }
      }
      const dx = foe ? a.pos.x - foe.pos.x : -Math.sin(rt.player.yaw);
      const dz = foe ? a.pos.z - foe.pos.z : -Math.cos(rt.player.yaw);
      const length = Math.hypot(dx, dz) || 1, x = a.pos.x + dx / length * 4, z = a.pos.z + dz / length * 4;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d > 28 || !treatment && enemy && Math.hypot(x - enemy.pos.x, z - enemy.pos.z) < Math.hypot(p.x - enemy.pos.x, p.z - enemy.pos.z) + 2) continue;
      if (K1212RD && d >= best || !safe(x, z)) continue;
      const score = d + (!treatment && !this.clearDestinationFloor(rt, x, z) ? 1000 : 0);
      if (score >= best) continue;
      best = score; cue.x = x; cue.z = z; cue.valid = true; cue.ally = a;
    }
    // 仲間が近くにいない時も、歩けて敵から離れる床を半秒ごとに探す。
    if ((!cue.valid || best >= 1000) && !treatment) {
      let foe = enemy, nearest = Infinity;
      if (!foe) for (let i129 = 0, i129A = rt.army.units; i129 < i129A.length; i129++) { const u = i129A[i129];
        if (!u.alive || u.gone || u.team === rt.player.u.team || u.fleeing || u.noTarget || u.civ || u.isStruct || !sightUnit(rt, u)) continue;
        const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
        if (d < nearest) { nearest = d; foe = u; }
      }
      const away = foe ? Math.atan2(p.x - foe.pos.x, p.z - foe.pos.z) : rt.player.yaw + Math.PI;
      let score = -Infinity;
      for (let i = 0; i < 24; i++) {
        const angle = away + (i % 8) * Math.PI / 4, distance = 6 + Math.floor(i / 8) * 3;
        const x = p.x + Math.sin(angle) * distance, z = p.z + Math.cos(angle) * distance;
        point.x = x; point.z = z; point.y = groundAt(rt.world, x, z, p.y);
        if (!clearFoot(rt, point) || !localClear(rt.army, p, point)) continue;
        const clearance = foe ? Math.hypot(x - foe.pos.x, z - foe.pos.z) - Math.hypot(p.x - foe.pos.x, p.z - foe.pos.z) : distance;
        if (K1212RD && clearance < 2 || !safe(x, z)) continue;
        const rank = clearance - distance * .2 + (this.clearDestinationFloor(rt, x, z) ? 1000 : 0);
        if (clearance < 2 || rank <= score || cue.valid && best >= 1000 && rank < 1000) continue;
        score = rank; cue.x = x; cue.z = z; cue.y = point.y; cue.valid = true; cue.ally = null;
      }
    }
    return cue.valid ? cue : null;
  }


  // 床の印と矢印が兵や札に重ならない地点を選ぶ。兵の投影は共通の記録を使う。
  clearDestinationFloor(rt, x, z) {
    const point = this.destinationFloorPoint || (this.destinationFloorPoint = { x:0, y:0, z:0 });
    point.x = x; point.z = z; point.y = groundAt(rt.world, x, z, rt.player.u.pos.y);
    const screen = this.project(point, point.y + .1, rt,
      this.destinationFloorProjection || (this.destinationFloorProjection = {}));
    if (screen.behind || screen.x < 64 || screen.x > VIEW.w - 64 || screen.y < 132 || screen.y > VIEW.h - 64) return false;
    const bodies = this.goalBodyRects(rt), sx = screen.x, sy = screen.y;
    for (let i = 0; i < this.goalBodyCount; i += 4) {
      if (sx + 48 > bodies[i] && sx - 48 < bodies[i + 2] && sy + 22 > bodies[i + 1] && sy - 64 < bodies[i + 3]) return false;
    }
    for (const r of this.hudRects()) {
      if (r === this.guideOrderRect) continue;
      if (sx + 48 > r.left && sx - 48 < r.right && sy + 22 > r.top && sy - 64 < r.bottom) return false;
    }
    return this.floorGoalVisible(rt, point);
  }


  // 入口と持ち場の枠。戦ごとの座標を読み、札を増やさず実際の場所へ重ねる。
  drawPlaceFrame(g, rt, doorwayFrame = null) {
    this.placeFrameShown = false;
    if (retreatRequired(rt) || this.retreatGuide?.active && this.retreatGuide.valid) return false;
    const guardFrame = !doorwayFrame && rt.def.guardPlaceFrame?.(rt);
    // 守る持ち場と、道案内を優先する戸口は、近くに敵がいても枠を残す。
    if (!guardFrame && !(doorwayFrame && rt.def.routeGuidePriority?.(rt)) &&
        (this.defendEnemy?.alive || rt.guideEnemyShown && rt.guideEnemy?.alive || this.attackGuideEnemy?.alive)) return false;
    if ((!doorwayFrame && rt.def.routeDestinationSight) || !guardFrame && navigationEnemy(rt) && !rt.def.routeGuidePriority?.(rt)) return false;
    if (!guardFrame && this.defendEnemy && !rt.def.routeGuidePriority?.(rt) || rainDanger(rt.army) || S.reduceGuidance || guidanceEnded(rt) || this.openingActive || rt.choice || rt.player.camShot || this.bigmap || rt.dodgeGuide) return false;
    const frame = doorwayFrame || guardFrame || rt.def.placeFrame?.(rt);
    if (!frame) return false;
    if (doorwayFrame) return this.drawDoorwayFrame(g, rt, frame);
    const W = VIEW.w, H = VIEW.h;
    // 通り口を一つの矢印で示す戦では、枠・輪・道筋を重ねない。
    if (!doorwayFrame && !guardFrame && rt.def.singlePassageArrow) {
      const goal = this.passageGoal || (this.passageGoal = { x: 0, y: 0, z: 0 });
      goal.x = (frame[2].x + frame[3].x) / 2;
      goal.y = (frame[2].y + frame[3].y) / 2;
      goal.z = (frame[2].z + frame[3].z) / 2;
      const sign = this.project(goal, goal.y, rt);
      if (sign.behind || sign.x < 32 || sign.x > W - 32 || sign.y < 136 || sign.y > H - 24) return false;
      this.drawNavigationArrow(g, sign.x, sign.y, Math.PI / 2, 1.1, true);
      this.placeFrameShown = true;
      return true;
    }
    // 入口の四隅をそのまま投影する。画面端でも入口の形を残す。
    const points = this.placeFramePoints || (this.placeFramePoints = new Float32Array(8));
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (let i = 0; i < 4; i++) {
      const p = frame[i];
      this.tmpV.set(p.x, p.y, p.z).project(rt.camera);
      if (this.tmpV.z < -1 || this.tmpV.z > 1) return false;
      const x = (this.tmpV.x * .5 + .5) * W, y = (-this.tmpV.y * .5 + .5) * H;
      points[i * 2] = x; points[i * 2 + 1] = y;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    if (right < 12 || left > W - 12 || bottom < 64 || top > H - 24 ||
        (right - left) * (bottom - top) > W * H / 3) return false;
    g.save(); g.beginPath(); g.rect(12, 64, W - 24, H - 88); g.clip();
    // 入口の中心を保つ。戸口の輪も小さく収め、兵と床を見せる。
    const cx = (left + right) / 2, cy = (top + bottom) / 2;
    const scale = guardFrame ? 1 : Math.min(1, 72 / Math.max(1, right - left), 64 / Math.max(1, bottom - top));
    g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i < 4; i++) {
      const x = cx + (points[i * 2] - cx) * scale, y = cy + (points[i * 2 + 1] - cy) * scale;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    // 戸口の中は塗らず、先の兵と床を見通せるようにする。
    g.strokeStyle = '#14120f'; g.lineWidth = guardFrame ? 10 : 5; g.stroke();
    g.strokeStyle = guardFrame ? '#ffffff' : '#fff3ba'; g.lineWidth = guardFrame ? 5 : 2; g.stroke();
    if (guardFrame) { g.restore(); return true; }
    // 口の床を大きな矢印と輪で示し、手前の短い道筋だけを添える。
    const goal = this.placeFrameGoal || (this.placeFrameGoal = { x:0, y:0, z:0 });
    goal.x = (frame[2].x + frame[3].x) / 2;
    goal.y = (frame[2].y + frame[3].y) / 2;
    goal.z = (frame[2].z + frame[3].z) / 2;
    const p = rt.player.u.pos, distance = Math.hypot(goal.x - p.x, goal.z - p.z);
    if (distance > 2) {
      const path = this.placeFramePath || (this.placeFramePath = [{ x:0, z:0 }, { x:0, z:0 }]);
      const length = Math.min(10, distance);
      path[0].x = goal.x + (p.x - goal.x) * length / distance;
      path[0].z = goal.z + (p.z - goal.z) * length / distance;
      path[1].x = goal.x; path[1].z = goal.z;
      this.drawRoutePath(g, rt, path);
    }
    this.drawTargetFootRing(g, rt, goal, 1.25);
    this.drawNavigationArrow(g, (points[4] + points[6]) / 2, (points[5] + points[7]) / 2, Math.PI / 2, 1.15);
    this.placeFrameShown = true;
    g.restore(); return true;
  }


  // 行き先のそばだけ短い線を残し、札から戦場を横切らない。
  drawGuideLink(g, x, y, left, top, right, bottom, connected = false, full = false) {
    if (/(?:^| )(?:enemy|approach)-order(?: |$)/.test($('objectives').className)) return; // 11/8：消した敵の札へ枠と線を引かない
    // 左欄へ戻した任務に、以前の固定位置へ向かう線だけを残さない。
    if (!connected && isTouch && VIEW.w >= 601 && VIEW.h <= 500 && this.rt?.def.sideTaskLabel && $('objectives').classList.contains('ground-order')) return;
    const cx = (left + right) / 2, cy = (top + bottom) / 2;
    const dx = x - cx, dy = y - cy, length = Math.hypot(dx, dy);
    if (length < 1 || x >= left - 8 && x <= right + 8 && y >= top - 8 && y <= bottom + 8) return;
    const t = Math.min((right - left) / 2 / Math.max(.001, Math.abs(dx)), (bottom - top) / 2 / Math.max(.001, Math.abs(dy)));
    const ux = dx / length, uy = dy / length;
    // 札が離れていても行き先の直前だけ示す。長い斜線で兵や槍を横切らない。
    // 戦ごとの短い指定は保ち、札の移動で線が伸び縮みする幅も抑える。
    const stem = full ? Math.max(14, length * (1 - t)) : Math.min(32, this.rt?.def.guideLinkLength ?? 32,
      Math.max(14, length * (1 - t) - (connected ? 6 : 0)));
    g.save(); g.globalAlpha *= .9; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - ux * stem, y - uy * stem); g.lineTo(x - ux * 14, y - uy * 14);
    g.strokeStyle = '#14120f'; g.lineWidth = full ? 11 : 5; g.stroke();
    g.strokeStyle = '#fff3ba'; g.lineWidth = full ? 5 : 2; g.stroke();
    // 矢じりは中を塗らず、指す先と明暗の縁だけ残す。
    g.beginPath(); g.moveTo(x - ux * 12 - uy * 6, y - uy * 12 + ux * 6); g.lineTo(x, y);
    g.lineTo(x - ux * 12 + uy * 6, y - uy * 12 - ux * 6);
    g.strokeStyle = '#14120f'; g.lineWidth = full ? 11 : 5; g.stroke();
    g.strokeStyle = '#fff3ba'; g.lineWidth = full ? 5 : 2; g.stroke(); g.restore();
  }


  // 小さな線描と生成りの色を合わせる。兵や地形を塗りつぶさず、暗い縁で水面でも読める。
  drawGoalArrow(g, x, y) {
    this.drawNavigationArrow(g, x, y, Math.PI / 2, .65, true);
  }


  // 移動と到着に同じ太い矢印を使う。先端が指す一点は動かさない。
  drawNavigationArrow(g, x, y, angle = Math.PI / 2, scale = 1, atFoot = false, doorway = false, edgeDirection = false) {
    if (K1475) return;   // K1475：行き先の矢印は地面の一つだけ
    // 向きを指す矢印（地面・画面端）は全戦でやめた（kaito 11/3 AP12）。行き先は真上の印だけ。真下を向く印は残す
    // def.pinOnlyDestination：行き先は真上のピン（mission_pin。画面外ならピンの端の矢印）一つだけ。描き足しの矢印は向きを問わず出さない（⑧）
    if (this.rt?.def.pinOnlyDestination) return;
    if (Math.abs(angle - Math.PI / 2) > 0.02) return;
    if (this.rt?.touchSwipeActive && !atFoot && !this.rt.missionGuide?.marker) return;
    // 近い視点で、矢印が本人の頭や体に重なる時は描かない（頭を指す矢印に見える）。
    // 向き直し中は今の横なぞりだけを見せ、別方向の矢印を足さない。
    if (!edgeDirection && isTouch && (this.rt?.touchCoachActive || this.moveGestureDrawn || this.rt?.dodgeGuide?.gestureShown || $('objectives').classList.contains('facing-order'))) return;
    const rt = this.rt, me = rt?.player?.u?.pos;
    // 画面外の行き先は、旗に置き換えず進む向きの矢印を保つ。
    if (!edgeDirection && rt && singleBattleGuide(rt) && !this.openingActive && !doorway) {
      this.drawSmallGoalFlag(g, x, y, .5, false, false, '');
      return;
    }
    if (!atFoot && me && rt.camera.position.distanceTo(me) < 4.5) {
      const v = this.navArrowV || (this.navArrowV = this.tmpV.clone());
      v.set(me.x, me.y + 1.75, me.z).project(rt.camera);
      const hx = (v.x * .5 + .5) * VIEW.w, hy = (-v.y * .5 + .5) * VIEW.h;
      v.set(me.x, me.y, me.z).project(rt.camera);
      const fy = (-v.y * .5 + .5) * VIEW.h;
      if (Math.abs(x - hx) < 48 && y > hy - 45 && y < fy) return;
    }
    g.save(); g.translate(x, y); g.rotate(angle - Math.PI / 2);
    // 案内は押すボタンではない。小型指定の倍率を保ち、兵より大きく拡大しない。
    const size = rt?.def.compactTravelArrow && !doorway ? Math.min(.65, scale) : scale;
    g.scale(size, size);
    g.lineJoin = 'round';
    if (K1496) { drawYa(g, 0, -27, Math.PI, 54); g.restore(); return; }
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-18, -22);
    g.lineTo(-7, -22); g.lineTo(-7, -52); g.lineTo(7, -52);
    g.lineTo(7, -22); g.lineTo(18, -22); g.closePath();
    g.strokeStyle = '#14120f'; g.lineWidth = 11; g.stroke();
    g.fillStyle = '#fff3ba'; g.fill(); g.restore();
  }


  // 画面外の行き先も到着先と同じ旗形。墨の下地で柱や兵から離す。
  drawEdgeDestination(g, x, y, angle, defend = false, caption = '') {
    // 下知は既存の任務札で読む。端の案内には矢印だけを残す。
    if (this.rt.def.routeGuideArrowOnly) {
      this.drawNavigationArrow(g, x, y, angle, .55);
      return;
    }
    g.save();
    g.font = 'bold 16px sans-serif';
    const half = Math.max(36, caption ? g.measureText(caption).width / 2 + 12 : 36);
    g.fillStyle = '#14120f'; g.fillRect(x - half, y - 76, half * 2, 112);
    this.drawNavigationArrow(g, x + Math.cos(angle) * 22, y + Math.sin(angle) * 22, angle, .85, true);
    this.drawSmallGoalFlag(g, x - 12, y - 18, .8, false, defend);
    if (caption) {
      g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff3ba'; g.fillText(caption, x, y + 24);
    }
    g.restore();
  }


  // 守る相手は携帯でも見つかる盾。頭上に固定し、十字で敵の三角と区別する。
  drawGuardSign(g, x, y) {
    g.save(); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - 22, y - 52); g.lineTo(x + 22, y - 52);
    g.lineTo(x + 22, y - 23); g.quadraticCurveTo(x + 18, y - 10, x, y);
    g.quadraticCurveTo(x - 18, y - 10, x - 22, y - 23); g.closePath();
    g.strokeStyle = '#14120f'; g.lineWidth = 7; g.stroke();
    g.fillStyle = '#fff3ba'; g.fill();
    g.beginPath(); g.moveTo(x, y - 42); g.lineTo(x, y - 17);
    g.moveTo(x - 12, y - 31); g.lineTo(x + 12, y - 31);
    g.strokeStyle = '#14120f'; g.lineWidth = 5; g.stroke(); g.restore();
  }


  // 護衛の目印は頭上にまとめ、乱戦でも誰を追うか示す。
  drawEscortFlag(g, x, y) {
    // 行き先と同じ太い矢印を頭のすぐ上に置く。別の文字札は増やさない。
    this.drawNavigationArrow(g, x, y - 18, Math.PI / 2, .65, true);
  }


  // 人の案内は任務札と置き換え、命などと合わせて三枚までにする。
  drawPersonAction(g, rt, x, y, label, frame = null, protect = false) {
    // 盾と短い言葉を一つの目印として本人へ固定する。
    if (protect) {
      if (this.guardSymbolDrawn) return true;
      this.guardSymbolDrawn = true;
      const tip = Math.max(94, frame ? frame.top - 8 : y);
      const cx = Math.max(40, Math.min(VIEW.w - 40, frame ? frame.cx : x));
      this.drawGuardSign(g, cx, tip);
      if (K0101MJ) return true;   // 盾の絵だけ（字は釦に見える）
      g.save(); g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeStyle = '#14120f'; g.lineWidth = 5; g.lineJoin = 'round';
      g.strokeText(f75('守る'), cx, tip - 69);
      g.fillStyle = '#fff3ba'; g.fillText(f75('守る'), cx, tip - 69); g.restore();
      return true;
    }
    const order = $('objectives');
    if (order.classList.contains('expand') || rt.nearestInteract() || rt.touchCoachActive ||
        order.querySelector('.battle-action:not([hidden]) button')) return false;
    const occupied = this.notices.picks.length - Number(this.notices.sources[1].selected) +
      Number(!!this.healthRect) + Number(!$('boss').hidden) +
      Number(!$('target').hidden && !$('target').classList.contains('notice-muted'));
    if (occupied >= 3) return false;
    if (frame) {
      // 向かう相手の頭へ名前付きの旗をつなぎ、任務札と置き換える。
      const scale = Math.max(1, S.textScale || 1);
      g.save(); g.font = `bold ${20 * scale}px sans-serif`;
      const shieldWidth = protect ? 32 * scale : 0;
      const width = g.measureText(label).width + 30 + shieldWidth, height = 38 * scale;
      const left = Math.max(12, Math.min(VIEW.w - width - 12, frame.cx - width / 2));
      const top = Math.max(12, frame.top - height - 26);
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(left, top); g.lineTo(left, frame.top - 4);
      g.lineTo(frame.cx, frame.top - 4);
      g.strokeStyle = '#14120f'; g.lineWidth = 10; g.stroke();
      g.strokeStyle = '#fff3ba'; g.lineWidth = 5; g.stroke();
      if (protect) this.drawNavigationArrow(g, frame.cx, frame.top - 4, Math.PI / 2, .3, true);
      g.beginPath(); g.moveTo(left, top); g.lineTo(left + width, top);
      g.lineTo(left + width - 10, top + height / 2);
      g.lineTo(left + width, top + height); g.lineTo(left, top + height); g.closePath();
      g.strokeStyle = '#14120f'; g.lineWidth = 9; g.stroke();
      g.fillStyle = '#14120f'; g.fill();
      g.strokeStyle = '#fff3ba'; g.lineWidth = 3; g.stroke();
      if (occupied < 3) {
        g.fillStyle = '#fff3ba'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(label, left + (width - 8 + shieldWidth) / 2, top + height / 2);
        if (protect) {
          g.save(); g.translate(left + 20 * scale, top + 32 * scale); g.scale(.48 * scale, .48 * scale);
          this.drawGuardSign(g, 0, 0); g.restore();
        }
        setClass(this.root, 'edge-destination', true);
      }
      g.restore(); return true;
    }
    const scale = Math.max(1, S.textScale || 1), height = 36 * scale;
    g.save(); g.font = `bold ${18 * scale}px sans-serif`;
    const width = g.measureText(label).width + 20;
    const spot = this.goalFlagSpot(rt, x, y, width, height);
    const left = spot.labelX - width / 2;
    const top = spot.labelY - height / 2;
    this.drawGuideLink(g, x, y, left, top, left + width, top + height, true);
    g.fillStyle = '#14120f'; g.fillRect(left, top, width, height);
    g.fillStyle = '#fff3ba'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, left + width / 2, top + height / 2); g.restore();
    setClass(this.root, 'edge-destination', true);
    return true;
  }


  // 門とお堂の入口、任務札に共通の門形。
  drawEntranceSign(g, x, y) {
    g.save(); g.lineJoin = 'round'; g.beginPath();
    g.moveTo(x - 23, y - 34); g.lineTo(x, y - 46); g.lineTo(x + 23, y - 34);
    g.lineTo(x + 17, y - 34); g.lineTo(x + 17, y);
    g.lineTo(x + 9, y); g.lineTo(x + 9, y - 26);
    g.lineTo(x - 9, y - 26); g.lineTo(x - 9, y);
    g.lineTo(x - 17, y); g.lineTo(x - 17, y - 34); g.closePath();
    g.strokeStyle = '#14120f'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#fff3ba'; g.fill(); g.restore();
  }


  // 操作面へ固定し、本人の足元と指の案内の間を空ける。
  playerControlOrigin(rt, look = false, nearPlayer = false) {
    const point = this.playerControlPoint || (this.playerControlPoint = {});
    const right = look ? !S.touchSwap : !!S.touchSwap;
    point.visible = false;
    point.x = isTouch && !rt.def.town && !rt.def.dojo
      ? right ? VIEW.w - 108 : 108 : VIEW.w * (right ? .78 : .22);
    point.y = Math.max(144, VIEW.h - 112);
    // 指と上向き矢印・説明が収まる地面を、本人の横で探す。
    if (nearPlayer && rt.player.fpK <= .5) {
      const p = rt.player.u.pos;
      const foot = this.project(p, p.y + .12, rt,
        this.openingControlFoot || (this.openingControlFoot = {}));
      if (!foot.behind) {
        const bodies = this.goalBodyRects(rt), rects = this.hudRects();
        const frame = this.measurePersonFrame(rt.player.u, rt);
        let best = Infinity;
        for (let row = 0; row < 2; row++) for (let col = 0; col < 6; col++) {
          const x = Math.max(100, Math.min(VIEW.w - 100,
            foot.x + (col % 2 ? 1 : -1) * (112 + Math.floor(col / 2) * 64)));
          const y = Math.max(176, Math.min(VIEW.h - 64, foot.y - row * 48));
          const left = x - 88, top = y - 152, rightEdge = x + 88, bottom = y + 48;
          if (Math.abs(x - foot.x) < 96 || frame && left < frame.right + 12 &&
              rightEdge > frame.left - 12 && top < frame.bottom + 12 && bottom > frame.top - 12) continue;
          let overlap = 0;
          for (let j = 0; j < this.goalBodyCount; j += 4)
            overlap += Math.max(0, Math.min(rightEdge, bodies[j + 2]) - Math.max(left, bodies[j])) *
              Math.max(0, Math.min(bottom, bodies[j + 3]) - Math.max(top, bodies[j + 1]));
          for (const r of rects) {
            if (r === this.guideOrderRect || r === this.noticeRect && this.openingActive) continue;
            overlap += Math.max(0, Math.min(rightEdge, r.right) - Math.max(left, r.left)) *
              Math.max(0, Math.min(bottom, r.bottom) - Math.max(top, r.top));
          }
          const score = overlap * 1000 + Math.hypot(x - foot.x, y - foot.y);
          if (score < best) { best = score; point.x = x; point.y = y; }
        }
      }
    }
    // 指の下端まで体力札から八画素離す。操作の左右入れ替えにも合わせる。
    const health = this.healthRect;
    if (health && point.x + 36 > health.left - 8 && point.x - 36 < health.right + 8)
      point.y = Math.min(point.y, health.top - 56);
    return point;
  }


  // 向く先は矢印。歩いて着く場所のひし形とは別の形にする。
  drawFacingTarget(g, rt, target) {
    if (!target) return false;
    const p = rt.player.u.pos;
    const at = this.project(target, groundAt(rt.world, target.x, target.z, p.y) + .3, rt,
      this.facingTargetProjection || (this.facingTargetProjection = {}));
    const angle = this.destinationDirection(rt, target);
    const visible = !at.behind && at.x >= 40 && at.x <= VIEW.w - 40 &&
      at.y >= 100 && at.y <= VIEW.h - 40 && this.floorGoalVisible(rt, target);
    let x = at.x, y = at.y;
    if (!visible) {
      const cx = VIEW.w / 2, cy = VIEW.h / 2;
      const reach = Math.min((cx - 48) / Math.max(.001, Math.abs(Math.cos(angle))),
        Math.max(16, cy - 104) / Math.max(.001, Math.abs(Math.sin(angle))));
      x = cx + Math.cos(angle) * reach; y = cy + Math.sin(angle) * reach;
      const spot = this.avoidRects(x, y, VIEW.w, VIEW.h, 'v', null, 32, 88, true);
      if (spot) y = spot[1];
    }
    this.drawNavigationArrow(g, x, y, visible ? Math.PI / 2 : angle, .65, true, false, true);
    return true;
  }


  // 本人は短い足元の線。行き先の大きな輪とは形で分ける。
  // 足元の白い輪は写真に無い作り物の印（八1）なので、戦では hidePlayerSign: false と書いた戦だけに出す（11/5 共通の係）
  drawPlayerSign(g, rt) {
    const u = rt.player.u;
    if (rt.def.hidePlayerSign !== false || rt.def.town || rt.def.dojo || this.root.classList.contains('photo') || !u.alive || rt.over || rt.choice || this.introWaiting || this.bigmap ||
        rt.player.camShot || rt.player.fpK > .7) return false;
    const at = this.project(u.pos, u.pos.y + .08, rt,
      this.playerFootProjection || (this.playerFootProjection = {}));
    if (at.behind || !Number.isFinite(at.x) || !Number.isFinite(at.y) ||
        at.x < 0 || at.x > VIEW.w || at.y < 0 || at.y > VIEW.h) return false;
    // 自分だけ白い輪。目標の金のひし形と区別する。
    g.save(); g.beginPath();
    const width = u.mounted ? 24 : 19;
    g.ellipse(at.x, at.y, width, width * .35, 0, 0, Math.PI * 2);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#14120f'; g.lineWidth = 9; g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.stroke();
    g.restore();
    return true;
  }
}
