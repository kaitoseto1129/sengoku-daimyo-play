// Player の手のうち「狙い・武器の持ち替え・鉄砲と弓・振りの跡」（player.js から分けた。中身は同じ。Player.prototype へ戻すのは player.js の終わり）
import { rangedSupply, renewGunPowder } from './weapon_reality.js';
import { feelRanged } from './k1228_feel.js';
import { weatherSees, playerSees } from './weather_gameplay.js';
import * as THREE from 'three';
import { angleDiff, weaponMesh, RIDE } from './units.js';
import { WIND_STATE } from './world.js';
import { sfx, deafen } from './audio.js';
import { S, reduceMotion } from './settings.js';
import { isTouch } from './touch.js';
import { projectileCover } from './projectile_cover.js';
import { TRAIL_N, TRAIL_MAT, _tA, _tB, findInterveningAlly, GUN_RELOAD } from './player.js';
import { gunKindOf } from './gun_kinds.js';
import { K1553, hinawaStep } from './k1553_hinawa.js';
import { uttaFire, uttaLand, uttaHull } from './k1889_utta.js';
const K1281 = typeof location === 'undefined' || !/[?&]k1281=0/.test(location.search);
const K1301 = typeof location === 'undefined' || !/[?&]k1301=0(&|$)/.test(location.search);
// 11/19 kaito「鉄砲の精度が低い」：吸い付く照準の狙う高さは、立った者の胸（1.2m）に決め打ちせず、しゃがむ・伏せる者は体の真ん中へ
//   （持ち場で腰を落として待つ兵の頭は一m ほどで、胸の高さを狙うと頭の上を抜けていた。体の高さの決まりは army_ranged の targetTop と同じ）
const aimY = (o, t) => { if (o.mounted) return 2.0; const h = o.bodyHeight || 1.72 * (o.mesh?.scale.y || 1); const low = o.downed || o.pinT > t ? 0.3 : o.duckT > t ? 0.55 : 1 - Math.min(1, o.idl?.sit || 0) * 0.42; return Math.min(1.2, h * low * 0.66); };

const AIM_FACE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);   // 寝かせた輪を画面に向けて立てる
let AIM_GEO = null, AIM_MAT = null;   // 撃つ先の輪（形と材質は全戦で使い回す）

export class PlayerRanged {

  // 手傷を負わせた武将：知らせと戦功（+20「〇〇に手傷」）。戦の定義に onGeneralWounded があれば呼ぶ
  generalWounded(g, src) {
    const rt = this.rt, name = g.name || '敵の将';
    if (this.lock === g) { this.lock = null; this.wheelAcc = 0; }
    if (this.aimed === g) this.aimed = null;
    // 個々の手傷は短い知らせにする。任務の大見出しを待たせない。
    rt.bark(`${name}、手傷を負って退いた！`, g.team === this.u.team);
    const tr = rt.tracker;
    // 味方の負傷や、ほかの隊の一撃を本人の戦功に数えない。
    if (tr && g.team !== this.u.team && src?.team === this.u.team && (src.isPlayer || src.isSub)) {
      // 戦功の行に「敵武将に手傷」を足す（state.js の MeritTracker に行が無いので、この戦の tracker にだけ足す）
      if (!tr.wounds) {
        tr.wounds = [];
        const base = tr.lines.bind(tr);
        tr.lines = () => { const L = base(); for (const w of tr.wounds) L.push({ label: '敵武将に手傷', detail: w, pts: 20, cat: '武', big: true }); return L; };
      }
      rt.award((t) => t.wounds.push(name), `${name}に手傷`, g.pos);
    }
    if (rt.def && rt.def.onGeneralWounded) rt.def.onGeneralWounded(rt, g);
  }

  lockVisible(o) {
    const army = this.rt.army;
    return weatherSees(this.rt.world, this.u.pos, o.pos) && !army.hiddenBehind(this.u, o) &&
      !army.wallBetween(this.u.pos, this.u.team, o.pos) && !army.terrainBlocks(this.u.pos, o.pos);
  }

  // 自分と相手の間に味方が立っているか（乱戦で味方越しに斬りかからない）
  allyBetween(o) {
    const u = this.u, dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.8) return false;
    const fx = dx / d, fz = dz / d;
    this.allyBetweenHit = false; this.allyBetweenX = fx; this.allyBetweenZ = fz; this.allyBetweenDistance = d;
    this.rt.army.forNear((u.pos.x + o.pos.x) / 2, (u.pos.z + o.pos.z) / 2, d / 2 + 0.6, findInterveningAlly, this);
    return this.allyBetweenHit;
  }
  // 当て寄せの相手：近い順のうち、間に味方のいない者（照準の相手が入っていればそれを先に）
  assistPick(list) {
    const want = this.lock || this.cameraTarget || this.aimed;
    if (want) for (const h of list) if (h.u === want && !this.allyBetween(h.u)) return h.u;
    for (const h of list) if (!this.allyBetween(h.u)) return h.u;
    return null;
  }

  // 狙い定めの相手を左右の隣の相手へ


  // 中断した押し込みは、指を放した攻撃として出さない。
  cancelAttack() {
    if (this.swingImpact) this.u.swing = null;
    this.swingImpact = null; this.assistImpact = null; this.bowHold = 0;
    this.pending = null; this.buffer = 0; this.chargeT = 0; this.charging = false; this.chargeCue = false;
    this.lunge = null; this.assist = null; this.u.pAtk = null; this.pressGrd = false;
    this.stickTo = null; this.stickT = 0;
    this.rangedIdle();
  }

  switchWeapon(w) {
    if (w === this.weapon || !this.weaponList().includes(w)) return;
    if (this.shot?.pan) { this.rt.hud.flash('火皿に火が移った。放ってから持ち替える', 'dim'); return; }
    const oldWeapon = this.weapon;
    const u = this.u;
    this.cancelAttack();
    this.combo = this.kCombo = this.comboT = 0;
    this.guardOn = this.guard = this.aiming = u.guard = false; this.guardOffT = -9; this.bowTrigger = this.bowPressed = false;
    this.cd = Math.max(this.cd, w === 'gun' || w === 'bow' ? 0.6 : 0.35);  // 持ち替えの隙
    u.hand.remove(u.wpn);
    u.wpn = { sword: this.swordMesh, gun: this.gunMesh, bow: this.bowMesh }[w] || this.spearMesh;
    u.hand.add(u.wpn);
    u.wpnKind = w;
    this.weapon = w;
    this.aimT = 0; this.aimed = this.lock || this.aimEnemy(14);
    this.reachT = 2;   // 足もとに間合いの輪を 2 秒（battle.js updateSquadAids）
    // 持ち替えの音：刀は鞘走り（しゃっ）、ほかは柄と具足の擦れる音。画面の音（ui）は鳴らさない
    sfx(w === 'sword' ? 'saya' : 'kozane', w === 'sword' ? 0.8 : 0.7);
    // 持ち替えの字の知らせは出さない（kaito 10/23）。手の武器が替わるのが絵の知らせ
  }
  // 持っている武器の並び（持ち替えの順）
  weaponList() {
    const mask = (this.hasKatana ? 1 : 0) | (this.hasGun ? 2 : 0) | (this.hasBow ? 4 : 0);
    if (!this.weapons || this.weaponMask !== mask) {
      this.weaponMask = mask; this.weapons = ['spear'];
      if (this.hasKatana) this.weapons.push('sword');
      if (this.hasGun) this.weapons.push('gun');
      if (this.hasBow) this.weapons.push('bow');
    }
    return this.weapons;
  }

  // ---------------- 敵の鉄砲を拾う ----------------
  // 討たれた鉄砲足軽（または脇差を抜いて鉄砲を置いた者）の鉄砲が、2.4m 内にあれば拾える
  findGunPickup() {
    const rt = this.rt, army = rt.army, p = this.u.pos;
    let best = null, bd = 2.4;
    const look = (o) => {
      if (Math.abs(o.pos.y - p.y) > 2) return;
      if (o.type !== 'gun' || o.team === this.u.team || o.gunTaken || (this.hasGun && this.gunAmmo == null)) return;
      const w = o.alive ? (o.sidearm ? o.dropped : null) : (o.dropped || (o.wpnKind !== 'sword' ? o.wpn : null));
      if (!w || !w.parent) return;
      const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z);
      if (d < bd) { bd = d; best = o; }
    };
    for (const o of army.dead || []) look(o);
    for (const o of army.units) if (o.alive && o.sidearm) look(o);
    if (best === this.pickSrc) return;
    rt.uninteract('pickgun');
    this.pickSrc = best;
    if (best) rt.addInteract('pickgun', { x: best.pos.x, z: best.pos.z }, this.hasGun ? '鉄砲の弾と火薬を拾う' : '鉄砲を拾う', () => this.pickGun(best), { r: 2.6 });
  }
  pickGun(o) {
    const rt = this.rt;
    if (!o || o.gunTaken || this.mounted || this.u.climb || !this.u.alive || rt.over ||
        Math.hypot(o.pos.x - this.u.pos.x, o.pos.z - this.u.pos.z) > 2.6 ||
        Math.abs(o.pos.y - this.u.pos.y) > 2) return;
    o.gunTaken = true;
    const w = o.dropped && o.dropped.parent ? o.dropped : o.wpn;
    if (w && w.parent) w.parent.remove(w);
    if (o.dropped === w) o.dropped = null;
    rt.uninteract('pickgun'); this.pickSrc = null;
    sfx('kozane', 0.8);
    if (!this.hasGun) {
      // 拾った鉄砲は、この戦の間だけ使える。弾は込めてある一発と、胴乱の残り二発
      this.hasGun = true; this.gunPicked = true;
      this.gunMesh = weaponMesh('gun');
      this.u.gunRainCover = !!this.gunMesh.userData.rainCover;
      this.u.gunCordWet = o.gunCordWet || 0; this.u.gunPanWet = o.gunPanWet || 0; this.u.gunPowderWet = o.gunPowderWet || 0;
      this.gunLoaded = true; this.gunReload = 0; this.gunAmmo = 2;
      this.switchWeapon('gun');
      rt.hud.flash(`敵の鉄砲を拾った（込めてある一発と、弾 2）　${isTouch ? '持ち替えの丸で槍に戻せる' : '槍の持ち替え操作で戻せる'}`, 'gold');
    } else {
      if (this.gunAmmo != null) this.gunAmmo += 3;
      rt.hud.flash(this.gunAmmo != null ? `弾と火薬を拾った（弾 ${this.gunAmmo}）` : '弾と火薬を拾った', 'dim');
    }
  }

  // ---------------- 敵の弓を拾う（kaito 11/1 C） ----------------
  // 討たれた弓足軽（または脇差を抜いて弓を置いた者）の弓が 2.4m 内にあれば拾える。持っていれば矢だけ拾う。
  findBowPickup() {
    const rt = this.rt, army = rt.army, p = this.u.pos;
    let best = null, bd = 2.4;
    const look = (o) => {
      if (Math.abs(o.pos.y - p.y) > 2) return;
      if (o.type !== 'bow' || o.team === this.u.team || o.bowTaken) return;
      const w = o.alive ? (o.sidearm ? o.dropped : null) : (o.dropped || (o.wpnKind !== 'sword' ? o.wpn : null));
      if (!w || !w.parent) return;
      const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z);
      if (d < bd) { bd = d; best = o; }
    };
    for (const o of army.dead || []) look(o);
    for (const o of army.units) if (o.alive && o.sidearm) look(o);
    if (best === this.pickBowSrc) return;
    rt.uninteract('pickbow');
    this.pickBowSrc = best;
    if (best) rt.addInteract('pickbow', { x: best.pos.x, z: best.pos.z }, this.hasBow ? '矢を拾う' : '弓を拾う', () => this.pickBow(best), { r: 2.6 });
  }
  pickBow(o) {
    const rt = this.rt;
    if (!o || o.bowTaken || this.mounted || this.u.climb || !this.u.alive || rt.over ||
        Math.hypot(o.pos.x - this.u.pos.x, o.pos.z - this.u.pos.z) > 2.6 ||
        Math.abs(o.pos.y - this.u.pos.y) > 2) return;
    o.bowTaken = true;
    const w = o.dropped && o.dropped.parent ? o.dropped : o.wpn;
    if (w && w.parent) w.parent.remove(w);
    if (o.dropped === w) o.dropped = null;
    rt.uninteract('pickbow'); this.pickBowSrc = null;
    sfx('kozane', 0.8);
    if (!this.hasBow) {
      // 拾った弓は、この戦の間だけ使える。矢は箙に残る十二本
      this.hasBow = true; this.bowPicked = true;
      this.bowMesh = weaponMesh('bow');
      this.bowAmmo = 12;
      this.switchWeapon('bow');
    } else this.bowAmmo = (this.bowAmmo || 0) + 8;
  }

  // ---------------- 火縄銃・弓 ----------------
  // K694（kaito 11/26「止める・設定から再開したら鉄砲が撃てない」）：止めた時と再開の時に、押しかけの引き金・構えの溜めを捨てる。
  //   止める前に押していた引き金（gunTrigger）が止めの間も残り、再開の一コマ目に「離した」と見なされて勝手に一発放ち、
  //   そのまま込め直し（六秒・歩けば十秒・走れば進まない）に入って、押しても撃てなかった。火皿へ火が移った一発（pan）だけは放つ
  pauseRanged() {
    this.gunTrigger = false; this.gunRelease = false; this.aimHoldT = 0; this.aimK = 0; this.aiming = false;
    this.bowTrigger = false; this.bowHold = 0; this.draw = 0;
    if (this.shot && !this.shot.pan) { this.shot = null; if (this.u.atk?.ranged) this.u.atk = null; }
    if (this.cd > 0.8) this.cd = 0.8;
  }
  // 飛び道具を手にしていない時：引きかけ・切りかけをやめ、札を隠す（弾込めは火縄銃を手にしている間だけ進む）
  rangedIdle() {
    const u = this.u;
    this.bowHold = 0; this.bowTrigger = false;
    this.aimK = 0; this.aimHoldT = 0; this.gunTrigger = false; this.gunRelease = false;
    if (!this.shot?.pan) this.shot = null;
    this.draw = 0;
    if (u.atk && (u.atk.ranged || u.atk.bow)) u.atk = null;
    if (u.reload) u.reload = null;
    const el = this.hasGun || this.hasBow ? document.getElementById('rangedui') : null;
    if (el && !el.hidden) el.hidden = true;
    if (this.rt.aimRing) this.rt.aimRing.visible = false;
  }
  // 撃つ先の印（kaito 11/3 Z）：構え・引いている間、当たる相手の足元（相手が無ければ弾の落ちる地面）に赤い輪。字は出さない
  aimMark(on) {
    const rt = this.rt;
    let m = rt.aimRing;
    if (!on) { if (m) m.visible = false; return; }
    if (!m) {
      AIM_GEO ||= new THREE.RingGeometry(0.42, 0.58, 28).rotateX(-Math.PI / 2);
      AIM_MAT ||= new THREE.MeshBasicMaterial({ color: 0xc8321e, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false });
      m = rt.aimRing = new THREE.Mesh(AIM_GEO, AIM_MAT);
      m.renderOrder = 7; m.frustumCulled = false;
      rt.scene.add(m);
    }
    const o = this.stickTo?.alive ? this.stickTo : this.flightTarget?.alive ? this.flightTarget : null;
    // K357②：遠いほど輪を大きくして、着く所が遠くでも見える（三十歩から先は距離に比べて広げる）
    const far = (p) => Math.max(1, Math.hypot(p.x - this.u.pos.x, p.z - this.u.pos.z) / 30);
    if (o) { m.position.set(o.pos.x, o.pos.y + 0.06, o.pos.z); m.scale.setScalar((o.mounted ? 1.6 : 1) * far(o.pos)); }
    else { const g = this.groundTarget().pos; m.position.set(g.x, g.y + 0.06, g.z); m.scale.setScalar(1.8 * far(g)); }
    // K357②：地に寝た輪は低い目線では細い線にしか見えない（長篠 844×390 で八歩先の輪が見えなかった）。輪をこちらへ向けて立て、着く所の上に丸く見せる
    m.quaternion.copy(rt.camera.quaternion).multiply(AIM_FACE);
    m.position.y += 0.6 * m.scale.x;
    m.visible = true;
  }
  // 照準の先の敵（狙うほど細い円錐で探す）
  aimRanged(cone, maxD, nearestEnemy = false, clear = false) {
    const cam = this.rt.camera;
    const dir = this._arDir || (this._arDir = new THREE.Vector3()); cam.getWorldDirection(dir);
    const v = this._arV || (this._arV = new THREE.Vector3());
    let best = null, bs = Infinity;
    for (let i = 0, U = this.rt.army.units; i < U.length; i++) {   // K738：番号で読む（同じ順・同じ答え）
      const o = U[i];
      // 味方（team 0）は狙えないが、乗っている馬だけは別（自分の馬・味方の馬も撃つ・射ると討てるように。kaito 10/1）
      if (!o.alive || o.gone || o.noTarget && !o.aimOk || (o.team === 0 && !(o.mounted && o.horse && !o.isPlayer && !o.invuln)) || o.woundOut || o.type === 'dummy') continue;
      if (nearestEnemy && (o.team === this.u.team || o.fleeing || o.gone || o.civ)) continue;
      // K384（kaito 11/19「自分の鉄砲の精度が低い」）：霧の戦（関ヶ原の朝霧・見通し八十 m）で、兵が見つける遠さ（見通しの七割＝五十六 m）で吸い付きが切れ、
      //   画面に見えている六十〜八十 m の敵に当たらなかった。本人の狙いは見通しの九割五分まで（煙と地形の見通しは同じに数える）
      if (!weatherSees(this.rt.world, this.u.pos, o.pos) && !(clear && playerSees(this.rt.world, this.u.pos, o.pos))) continue;
      v.set(o.pos.x - cam.position.x, o.pos.y + aimY(o, this.rt.army.time) - cam.position.y, o.pos.z - cam.position.z);
      const d = v.length();
      if (d < 0.001 || d > maxD) continue;
      // K434：塀・柵・地面で射線がふさがれた敵には吸い付かない（見えている敵だけ選ぶ）
      //   12/04 K361⑥：櫓の上の部屋では窓の板の外（2.9m 先）から見通す（櫓そのものの板で吸い付きが切れていた）
      if (clear) { const u0 = this.u, ar = this.rt.army, fw = u0._towerTop ? 2.9 : 1.3, x0 = u0.pos.x + Math.sin(this.yaw) * fw, z0 = u0.pos.z + Math.cos(this.yaw) * fw, y0 = u0.pos.y + (u0.mounted ? RIDE.y : 0), ty = o.pos.y + (o.mounted ? RIDE.y : 0) + 1.2; if (projectileCover(ar, x0, y0 + 1.46, z0, o.pos.x, ty, o.pos.z, u0).q <= 1 || projectileCover(ar, x0, y0 + 1.0, z0, o.pos.x, ty, o.pos.z, u0).q <= 1 || projectileCover(ar, x0, y0 + 0.75, z0, o.pos.x, ty, o.pos.z, u0).q <= 1) continue; }   // 筒先の高さの差（構えで上下する）も見込む
      const ang = Math.acos(Math.max(-1, Math.min(1, v.dot(dir) / d)));
      // 近い敵ほど的の幅を広く取り、同じくらいの角なら近い方を選ぶ（近い敵に合わせやすく）。指の端末は少し広く
      const score = nearestEnemy ? d : ang + d * 0.0035;
      // K384（11/21 天王寺）：味方の馬（撃てば討てる・kaito 10/1）が狙いの吸い付きを敵から奪い、六十m 先の敵を狙った弾が二十五m の味方の騎馬へ行っていた。
      //   味方の馬は照準の真ん中（〇・〇四 rad 内）に合わせた時だけ、敵より後回しに選ぶ
      if (o.team === this.u.team) { if (ang > 0.04) continue; }
      const sc = score + (o.team === this.u.team ? 1e3 : 0);
      if (ang < (cone + 0.9 / d) * (isTouch ? 1.35 : 1) && sc < bs) { bs = sc; best = o; }
    }
    return best;
  }
  // 当てる的が無い時の見せかけの的（照準の先の地面）
  groundTarget() {
    const cam = this.rt.camera, v = this.rangedDir, t = this.rangedGround;
    cam.getWorldDirection(v);
    // K357②（kaito 11/17「遠くの敵も狙撃できるように。どこに着くか分からない」）：照準の線が地面に当たる所を着く所にする（上を向けば遠く、下を向けば近く）。
    //   四歩ずつ百五十歩先まで地面を探し、当たらなければ（空を向いた時）百二十歩先の地面
    const W = this.rt.world;
    let hx = cam.position.x + v.x * 120, hz = cam.position.z + v.z * 120;
    for (let d = 4; d <= 150; d += 4) {
      const x = cam.position.x + v.x * d, z = cam.position.z + v.z * d, y = cam.position.y + v.y * d;
      if (y <= W.heightAt(x, z)) { hx = x; hz = z; break; }
    }
    t.pos.x = hx; t.pos.z = hz;
    t.pos.y = W.heightAt(t.pos.x, t.pos.z);
    return t;
  }
  rangedUpdate(dt, input) {
    const u = this.u, rt = this.rt, army = rt.army;
    u.gunAmmo = this.gunAmmo; u.arrowAmmo = this.bowAmmo;
    if (rangedSupply(army, u, army.time)) {
      this.gunAmmo = u.gunAmmo; this.bowAmmo = u.arrowAmmo;
      rt.hud.flash(this.weapon === 'gun' ? '中間から弾と火薬を受け取った' : '中間から矢を受け取った', 'dim');
    }
    this.aimHoldT = this.aiming && (this.weapon !== 'gun' || this.gunLoaded) ? this.aimHoldT + dt : 0;
    this.aimK += ((this.aiming ? 1 : 0) - this.aimK) * Math.min(1, dt * 8);
    // 照準の吸い付き：鉄砲・弓を構えている間、照準の近くの敵へ向きをゆっくり寄せる（強くは引かない。自分で外せば離れる）
    // K1281（kaito 12/21「銃口を合わせるときに十分に自由に打つことができない時がある」）：指をゆっくり動かしても（一コマ 0.2 より大きく）吸い付きを外し、
    //   覗いている間（K1301）は寄せを半分に。自分で合わせた狙いを吸い付きが引き戻さない。?k1281=0 で前
    if (Math.abs(input.dx) + Math.abs(input.dy) > (K1281 ? 0.2 : 1)) { this.stickOffUntil = rt.t + (K1281 ? 2 : 1.5); this.stickTo = null; }
    if (S.aimAssist !== false && !(this.stickOffUntil > rt.t) && this.aiming && (this.weapon === 'gun' || this.weapon === 'bow') && u.alive) {
      this.stickT = (this.stickT || 0) - dt;
      if (this.stickT <= 0) { this.stickT = 0.15; this.stickTo = this.aimRanged(isTouch && this.weapon === 'gun' ? 0.16 : 0.07, this.weapon === 'gun' ? 200 : 80, this.weapon === 'gun'); }
      const o = this.stickTo;
      if (o && o.alive && !o.gone && (!o.noTarget || o.aimOk) && !o.woundOut && !o.fleeing && weatherSees(rt.world, u.pos, o.pos)) {
        const want = Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z), df = angleDiff(this.yaw, want);
        if (Math.abs(df) < 0.25) {
          const k = Math.min(1, dt * (isTouch ? 3.2 : 2)) * (K1281 && (this.fpK || 0) > 0.6 ? 0.5 : 1);
          this.yaw += df * k;
          if (isTouch && this.weapon === 'gun') {
            const cam = rt.camera, v = this.rangedDir;
            cam.getWorldDirection(v);
            const wantPitch = Math.atan2(o.pos.y + aimY(o, rt.army.time) - cam.position.y, Math.hypot(o.pos.x - cam.position.x, o.pos.z - cam.position.z));
            const viewPitch = Math.atan2(v.y, Math.hypot(v.x, v.z));
            this.pitch = Math.max(-0.5, Math.min(0.55, this.pitch + (wantPitch - viewPitch) * k));
          }
        }
      }
    } else this.stickTo = null;
    if (this.weapon === 'gun') {
      if (K1553) hinawaStep(this, dt);   // 形は鉄砲を手にした時に作っておく（構えたコマで作らない）
      const ph = input.phoneGun; input.phoneGun = null;   // K316② 携帯の込めの一手（込めの途中でなければ捨てる）
      // 放った後は自動で込める。押し続けていても進め、込め終えたら構える。
      // 買った鉄砲も拾った鉄砲も、携えた弾と火薬だけ使える
      if (!this.gunLoaded && !this.shot && this.gunAmmo === 0) {
        u.reload = null;
        if (!(this.noAmmoT > rt.t)) { this.noAmmoT = rt.t + 8; rt.hud.flash(`弾が尽きた。倒れた鉄砲足軽から拾うか、${isTouch ? '持ち替えの丸' : '1'}で槍に戻せ`, 'dim'); }
      } else if (!this.gunLoaded && !this.shot) {
        const sp = Math.hypot(u.vel.x, u.vel.z);
        const r0 = this.gunReload;
        const sv = this.mounted ? Math.abs(this.hspd) : sp;
        if (sv < 3.5 && !(this.knockT > 0) && !(this.staggerT > 0)) this.gunReload += dt * (1 - 0.45 * (u.armWound || 0)) / (GUN_RELOAD * gunKindOf(this.G).reload * (sv > 0.6 ? 1.6 : 1));   // 11/11 要件10：腕の傷は込めが遅い
        // K316②：携帯の刀がつながっている時は、携帯を振って火薬を注ぎ（0.3 で待つ）、二度突いて込め矢で固める（0.64 で待つ）。約6秒
        if (window.__swordOn) {
          if (ph === 'powder' && !this.phPowder && this.gunReload >= 0.1) { this.phPowder = true; this.gunReload = Math.max(this.gunReload, 0.3); sfx('hizara', 0.5); window.__swordStep?.(); }
          else if (ph === 'ram' && this.phPowder && !this.phRam && this.gunReload >= 0.3) { this.phRams = (this.phRams || 0) + 1; this.gunReload = Math.max(this.gunReload, this.phRams >= 2 ? 0.64 : 0.47); sfx('knock', 0.22); window.__swordStep?.(); if (this.phRams >= 2) this.phRam = true; }
          if (!this.phPowder) this.gunReload = Math.min(this.gunReload, 0.3);
          else if (!this.phRam) this.gunReload = Math.min(this.gunReload, 0.64);
        }
        this.reloadPose.t = this.gunReload * GUN_RELOAD; u.reload = this.gunReload > r0 ? this.reloadPose : null;
        // 込めの手順の音：火薬を注ぐ・弾を落とす・込め矢で突き固める（とん、とん）・口薬を盛って火蓋を閉じる
        if (r0 < 0.12 && this.gunReload >= 0.12) sfx('hizara', 0.5);
        if (r0 < 0.25 && this.gunReload >= 0.25) sfx('tick', 0.8);
        if (r0 < 0.4 && this.gunReload >= 0.4) sfx('knock', 0.18);
        if (r0 < 0.5 && this.gunReload >= 0.5) sfx('knock', 0.18);
        if (r0 < 0.6 && this.gunReload >= 0.6) sfx('knock', 0.18);
        if (r0 < 0.72 && this.gunReload >= 0.72) sfx('hizara', 0.4);
        if (this.gunReload >= 1) { this.phPowder = this.phRam = false; this.phRams = 0; renewGunPowder(u); this.gunLoaded = true; this.gunReload = 0; u.reload = null; if (this.gunAmmo != null) this.gunAmmo--; if (input.left) this.aiming = true; sfx('click', 0.8); rt.hud.flash(this.gunAmmo != null ? `込め終えた（残りの弾 ${this.gunAmmo}）` : '込め終えた', 'dim'); }
      }
      // 構えている間は頬付けの姿（poseGun の「aim」）
      if (this.shot) {
        this.shot.t -= dt;
        const a = this.rangedPose; a.ranged = true; a.bow = false; a.t = this.shot.t; a.dur = this.shot.dur; a.target = this.groundTarget(); u.atk = a;
        // 引き金を落とすと、火挟みの火縄が火皿の口薬に落ちて先に光り（しゅっ）、一呼吸おいて筒の薬に移って放たれる
        if (this.shot.t <= 0.09 && !this.shot.pan) { this.shot.pan = true; rt.army.panFlash(u, true); }
        if (this.shot.t <= 0) { const aimed = this.shot.aimed, pan = this.shot.pan, held = this.shot.held; this.shot = null; u.atk = null; this.fireShot(aimed || this.aiming, pan, held); }
      } else if (this.aiming && this.gunLoaded) {
        const a = this.rangedPose; a.ranged = true; a.bow = false; a.dur = 2; a.t = 2 - Math.min(1, this.aimHoldT); a.target = this.groundTarget(); u.atk = a;
      }
      else if (u.atk && u.atk.ranged) u.atk = null;
      // 押したコマだけの短押しも受け取り、最短の構えを済ませてから一発だけ放つ。
      if (!this.shot && this.gunLoaded && (input.left || input.leftPressed)) { this.gunTrigger = true; if (input.left) this.gunRelease = false; }
      if (this.gunTrigger && !input.left) { this.gunTrigger = false; this.gunRelease = true; }
      // K298（kaito 11/14）：押している間は構えたまま。離した時だけ撃つ（K051 の押し続けて自動で撃つのはやめた）
      if (this.gunRelease && this.gunLoaded && this.aimHoldT >= 0.2 && this.cd <= 0 && !this.shot) {
        this.gunRelease = false;
        const dur = 0.3;
        this.shot = { t: dur, dur: dur + 1.0, aimed: true, held: this.aimHoldT, target: null };
        this.inCombatT = 3;
        // 火蓋を切る音（かちり）。火皿の口薬が光るのは放つ直前
        sfx('click', 0.55);
      }
    } else {
      // 弓は押した一回を受け取り、引き絞ったら一本放つ。
      if ((input.leftPressed || input.left) && this.cd <= 0 && this.bowAmmo > 0) this.bowTrigger = true;   // 長押しでも引ける
      this.bowPressed = !!input.left;
      u.relT = Math.max(0, (u.relT || 0) - dt);
      if (input.left && this.bowAmmo <= 0) {
        this.draw = 0; this.bowHold = 0; this.bowTrigger = false; u.atk = null;
        if (!(this.noArrowT > rt.t)) { this.noArrowT = rt.t + 8; rt.hud.flash('矢が尽きた。槍に持ち替える', 'dim'); }
      } else if (this.bowTrigger && this.cd <= 0) {
        this.draw = Math.min(2.2, this.draw + dt);
        this.bowHold = this.draw >= 2 ? (this.bowHold || 0) + dt : 0;
        if (this.draw >= 2) {
          this.sta = Math.max(0, this.sta - (4 + Math.min(8, this.bowHold)) * dt); this.staDelay = 0.4;   // 疲れても引けなくならない（狙いが散るだけ）
        }
        // 番える・打ち起こす・引き分けるまで二秒ほどかける
        const e = Math.min(2.2, this.draw);
        if (this.draw > 0) { const a = this.rangedPose; a.bow = true; a.ranged = false; a.t = 10 - e; a.dur = 10; a.target = this.groundTarget(); u.atk = a; }
        this.inCombatT = 3;
      }
      if (this.bowTrigger && this.draw >= 2) {
        this.bowTrigger = false;
        this.draw = 0; u.atk = null;
        this.looseArrow();
        this.bowHold = 0; this.cd = 0.5;
      }
    }
    this.updateRangedUi();
  }
  // 技の名を初めて出した時だけ、小さく知らせる（押し方の覚え書き）
  techNote(k) {
    // 自動で選ぶ技に、追加の入力説明を出さない。
  }

  // 狙いの先（照準の向き）に、壊せる敵の門・柵・逆茂木・竹束があれば返す（生きた敵がいない時だけ調べる）
  aimStruct(maxD) {
    const cam = this.rt.camera, u = this.u;
    const dir = this._asDir || (this._asDir = new THREE.Vector3()); cam.getWorldDirection(dir);
    const v = this._asV || (this._asV = new THREE.Vector3());
    let best = null, bs = Infinity;
    for (const st of this.rt.army.structs) {
      if (!st.alive || st.team === u.team || (st.maxHp || 0) > 1e8) continue;
      const p = st.seg ? { x: (st.seg[0] + st.seg[2]) / 2, z: (st.seg[1] + st.seg[3]) / 2 } : { x: st.x, z: st.z };
      const y = this.rt.world.heightAt(p.x, p.z) + 1.2;
      v.set(p.x - cam.position.x, y - cam.position.y, p.z - cam.position.z);
      const d = v.length();
      if (d < 0.001 || d > maxD) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, v.dot(dir) / d)));
      if (ang < 0.05 + 1.6 / d && ang < bs) { bs = ang; best = st; }
    }
    return best;
  }
  // 肩越しの照準と筒先・矢の出所のずれを合わせる。落ちと風はここでは補わない。
  rangedVelocity(t, speed) {
    const u = this.u, cam = this.rt.camera, v = this.rangedDir;
    const gun = this.weapon === 'gun', f = gun ? 1.3 : 0.6, r = gun ? 0.1 : -0.12;
    const sx = u.pos.x + Math.sin(this.yaw) * f + Math.cos(this.yaw) * r;
    const sz = u.pos.z + Math.cos(this.yaw) * f - Math.sin(this.yaw) * r;
    const sy = u.pos.y + (u.mounted ? RIDE.y : 0) + (gun ? 1.46 : 1.5);
    if (gun) { const a = u.aimFrom || (u.aimFrom = { x: 0, y: 0, z: 0, t: -1 }); a.x = sx; a.y = sy; a.z = sz; a.t = this.rt.army.time; }   // 11/19：fireGun が狙いのずれを同じ筒先から量る
    const d = Math.max(3, Math.hypot(t.pos.x - cam.position.x, t.pos.y + 1.2 - cam.position.y, t.pos.z - cam.position.z));
    cam.getWorldDirection(v).multiplyScalar(d).add(cam.position);
    v.x -= sx; v.y -= sy; v.z -= sz;
    return v.normalize().multiplyScalar(speed);
  }
  // K434：狙った敵の胸へ、筒先から真っ直ぐ（カメラの向きのずれを取り除く）
  rangedSnap(t, speed) {
    const u = this.u, a = u.aimFrom, v = this.rangedDir;
    if (!a) return;
    v.set(t.pos.x - a.x, t.pos.y + (t.mounted ? RIDE.y : 0) + 1.2 - a.y, t.pos.z - a.z).normalize().multiplyScalar(speed);
  }
  // 火縄銃を放つ：狙う相手は照準の先（構えて狙えば細く正確に、腰だめでは外れやすい）
  fireShot(aimed, panDone = false, held = 0) {
    const u = this.u, rt = this.rt, army = rt.army;
    if (!u.alive || rt.over || !this.gunLoaded || (!panDone && (u.climb || this.knockT > 0 || rt.flags?.carry))) return;
    u.heading = this.yaw;
    // K434（kaito 11/20）：狙えばほぼ100%当たる。画面の真ん中の近くの敵（構えれば広め）に吸い付く。
    const t = this.aimRanged(aimed ? 0.12 : 0.16, 200, false, true);   // 12/15 kaito「鉄砲の飛距離を増やして」：二百歩まで狙える（百十歩の外は散る・army_ranged の TP1215）   // K357②：遠くの敵も撃てる（70→110歩）
    const tgt = t && (aimed || Math.random() < 0.7) ? t : this.groundTarget();
    const d0 = u.dmg;
    u.dmg = 42; // 的の身分で弾の威力を変えない。
    if (!panDone) army.panFlash(u, true);
    this.rangedVelocity(tgt, 160);
    const snap = !!(t && tgt === t && aimed);
    if (snap) this.rangedSnap(tgt, 160);
    const gk = gunKindOf(this.G);   // K598 問屋の筒の違い（威力は同じ。散り・構え・込めだけ）
    const steady = aimed ? Math.min(1, Math.max(this.aimHoldT, held) / (1.2 * gk.handle)) : 0;
    const wound = 1 - u.hp / u.maxHp;
    const scatter = snap && Math.hypot(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z) <= 110 ? 0 :   // 12/04 K552：狙いの合った一発は遠くでも散らさない（30→110歩）
      (0.004 + (1 - steady) * 0.012) * gk.scatter * (1 + wound * 0.8 + (rt.world.rainLevel || 0) * 0.4 + (this.gunHurtT > 0 ? 0.8 : 0) + Math.max(0, (this.dread || 0) - 0.55) * 1.6);   // 恐れが強いと狙いが揺れる（要件9）
    this.rangedDir.x += (Math.random() - 0.5) * 160 * scatter; this.rangedDir.y += (Math.random() - 0.5) * 160 * scatter; this.rangedDir.normalize().multiplyScalar(160);
    this.rangedDir.snap = snap;
    u.deckHull = uttaHull(rt);   // K1889：甲板から撃つ戦は、自分の船べりと目の前の味方の肩で弾を止めない
    const ok = army.fireGun(u, tgt, this.rangedDir);
    this.rangedDir.snap = false;
    u.dmg = d0;
    if (!ok) {
      if (!(this.misfireTipT > rt.t)) { this.misfireTipT = rt.t + 8; rt.hud.flash(army.lastGun?.reason === 'muzzle' ? '筒先が塞がっている。壁から離れる' : army.lastGun?.reason === 'wet' ? '火縄や火薬が湿った。雨を避けて込め直す' : '放てなかった。構えと射線を確かめる', 'red'); }
      if (army.lastGun?.reason !== 'muzzle') { this.gunLoaded = false; this.gunReload = 0; } this.cd = 0.8; return;
    }
    this.gunLoaded = false; this.gunReload = 0;
    uttaFire(this, tgt);   // K1889：弾の着く所をアップで見せる
    this.cd = 0.8;
    // 当たり外れをはっきり知らせる：当たれば照準に印と手応えの音、倒せば「討ち取った」
    deafen(0.3);   // 頬のそばの火薬の破裂で、耳が少し遠くなる
    // K434：撃つ時に視点を揺らさない（画面の揺れも筒先の跳ねも無し）
    rt.game.vibrate(0.7, 140);
  }
  gunResult(L) {
    const rt = this.rt;
    if (rt.over || !this.u.alive) return;
    uttaLand(this, L);   // K1889
    const victim = L.victim;
    if (victim && (L.res === 'hit' || L.res === 'armor')) {
      rt.hud.hitMarker(); sfx('hit', 0.9);
      feelRanged(this, victim, L.res, false);   /* K1729 */
      rt.hud.flash(L.armor ? '鎧で弾かれた' : victim.alive ? (victim.name ? `${victim.name}に命中` : '命中') : (victim.name ? `${victim.name}を撃ち倒した` : '撃ち倒した'), victim.alive ? 'dim' : 'gold');
    } else rt.hud.flash(L.blocked ? '弾は遮られた' : '外れた', 'dim');
  }
  // 矢を射る
  looseArrow() {
    const u = this.u, rt = this.rt, army = rt.army;
    if (!u.alive || rt.over || u.climb || this.knockT > 0 || rt.flags?.carry) return;
    u.heading = this.yaw;
    // 弓の狙いは自動：向いている側の一番近い敵（kaito 11/3 BG）
    const t = this.aimRanged(1.3, 45, true) || this.aimRanged(0.1, 80) || this.groundTarget();   // K357②：照準の先の遠い敵（80歩まで）も射る
    const d0 = u.dmg;
    if (this.bowAmmo <= 0) { if (!(this.noArrowT > rt.t)) { this.noArrowT = rt.t + 8; rt.hud.flash('矢が尽きた。槍に持ち替える', 'dim'); } return; }
    this.bowAmmo--;
    u.dmg = 24; // 的の身分で矢の威力を変えない。
    this.rangedVelocity(t, 36);
    // 11/19 kaito「弓もそう（命中率9割）」：狙う敵がいる時は、矢の落ちと風と的の動きを見越して胸へ射る（止まった的なら五十歩で九割ほど当たる）
    if (t && t.alive && !t.isStruct && t.pos && t !== u) {
      const mz = u.naka ? 0.3 : 0.6, ox = u.pos.x + Math.sin(u.heading) * mz - Math.cos(u.heading) * 0.12, oz = u.pos.z + Math.cos(u.heading) * mz + Math.sin(u.heading) * 0.12, oy = u.pos.y + (u.mounted ? RIDE.y : 0) + 1.5;
      const W = army.windAcc ? army.windAcc(true) : { x: 0, z: 0 }, sp = 36, g = 9.8;
      let tx = t.pos.x, tz = t.pos.z; const ty = t.pos.y + (t.mounted ? RIDE.y : 0) + 1.15;
      for (let k = 0; k < 2; k++) {
        const dd = Math.hypot(tx - ox, tz - oz), dy = ty - oy, disc = sp ** 4 - g * (g * dd * dd + 2 * dy * sp * sp);
        if (disc < 0) break;
        const ang = Math.atan((sp * sp - Math.sqrt(disc)) / (g * Math.max(0.1, dd))), T = dd / (sp * Math.cos(ang));
        tx = t.pos.x + (t.vel?.x || 0) * T - W.x * T * T * 0.5; tz = t.pos.z + (t.vel?.z || 0) * T - W.z * T * T * 0.5;
        if (k === 1) { const hx = (tx - ox) / Math.max(0.1, dd), hz = (tz - oz) / Math.max(0.1, dd), c = Math.cos(ang);
          const e = 0.006; this.rangedDir.set((hx * c + (Math.random() - 0.5) * e) * sp, (Math.sin(ang) + (Math.random() - 0.5) * e) * sp, (hz * c + (Math.random() - 0.5) * e) * sp); }
      }
    }
    const fatigue = Math.max(0, (this.bowHold || 0) - 3), spread = Math.min(0.05, fatigue * 0.003 + Math.max(0, 0.3 - this.sta / this.maxSta) * 0.04 + Math.max(0, (this.dread || 0) - 0.55) * 0.04 + (u.armWound || 0) * 0.03);   // 腕の傷で矢が外れやすい
    if (spread > 0) { this.rangedDir.x += (Math.random() - 0.5) * 36 * spread; this.rangedDir.y += (Math.random() - 0.5) * 36 * spread; this.rangedDir.normalize().multiplyScalar(36); }
    if (!army.hooks.onPlayerArrow) army.hooks.onPlayerArrow = (victim, result) => {
      if (!this.u.alive || this.rt.over) return;
      if (result === 'hit' || result === 'armor') {
        this.rt.hud.hitMarker(); feelRanged(this, victim, result, true);   /* K1729 */
        this.rt.hud.flash(result === 'armor' ? '矢は鎧で弾かれた' : victim?.alive ? '矢が命中した' : '矢で倒れたようだ', victim?.alive || result === 'armor' ? 'dim' : 'gold');
      } else if (result === 'cover') this.rt.hud.flash('矢は遮られた', 'dim');
    };
    if (!army.shoot(u, t, this.rangedDir)) rt.hud.flash('矢の出所が塞がっている。壁から離れる', 'dim');
    u.dmg = d0;
    u.relT = 0.55;
    this.addShake(0.04);
    // 弓の手応え：弦が返る音と、弓手が押し返されてわずかに左へ振れる（鉄砲の重い反動とは違う軽い離れ）
    if (!reduceMotion()) { this.yaw += 0.01; this.pitch = Math.min(0.55, this.pitch + 0.008); }
  }
  // 照門（一人称で構えた時）と、弾込め・引きの様子の小さな札。戦の後は battle.js の dispose が消す
  updateRangedUi() {
    let el = document.getElementById('rangedui');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rangedui';
      el.setAttribute('aria-live', 'off');
      el.innerHTML = `<style>
        #rangedui { position: fixed; inset: 0; pointer-events: none; z-index: 12; }
        #rangedui .st { position: absolute; left: 50%; bottom: calc(150px + env(safe-area-inset-bottom)); transform: translateX(-50%); padding: 6px 14px; min-height: 32px; box-sizing: border-box;
          background: rgba(var(--iro-sumi-c,20,18,15),.82); color: var(--iro-washi,#ece4d2); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.2); border-radius: 4px; font-size: 14px; letter-spacing: .06em; white-space: normal; width: max-content; max-width: calc(100vw - env(safe-area-inset-left) - env(safe-area-inset-right) - 32px); line-height: 1.6; display: flex; gap: 10px; align-items: center; }
        #rangedui .st i { display: inline-block; width: 90px; flex-shrink: 0; height: 6px; background: var(--iro-sumi-3,#2c2821); position: relative; }
        #rangedui .st i[hidden] { display: none; }
        #rangedui .st[hidden], #rangedui .st .label, #rangedui .flight { display: none; }
        #rangedui .st i b { position: absolute; inset: 0; right: auto; background: var(--iro-kin,#c2a25a); }
        @media (max-height: 500px) { #rangedui .st { bottom: calc(84px + env(safe-area-inset-bottom)); font-size: 13px; } }
        #rangedui .flight { position: absolute; left: 50%; bottom: calc(128px + env(safe-area-inset-bottom)); transform: translateX(-50%); padding: 2px 8px; font-size: 12px; color: var(--iro-washi,#ece4d2); background: rgba(var(--iro-sumi-c,20,18,15),.82); max-width: 44vw; text-align: center; line-height: 1.4; }
        @media (max-height: 500px) { #rangedui .flight { bottom: calc(62px + env(safe-area-inset-bottom)); } }
        /* K353③（11/17）：のぞく時の筒。画面の下の真ん中から筒が奥へ細り、先の目当て（前の小さな柱）が画面の真ん中に来る。四角い板を浮かせない */
        #rangedui .sight { position: absolute; left: 50%; top: 50%; transform: translateX(-50%); width: min(40vw, 300px); height: 50vh; }
        #rangedui .sight svg { width: 100%; height: 100%; display: block; }
        /* K1301（kaito 12/21「火縄銃の銃口とか、狙いを定めるシーンをこんな感じでリアルにして」・手本＝覗いた丸い視野）：構えて覗いた間は、
           画面の真ん中の丸い視野だけを残して周りを黒く、細い十字（外は太く、真ん中は細く）と縁の暗い輪。視野は寄せて狭く（player_camera.js） */
        #rangedui .scope { position: fixed; inset: 0; pointer-events: none; --r: min(44vh, 40vw);
          background: radial-gradient(circle at 50% 50%, transparent 0, transparent calc(var(--r) - 18px), rgba(0,0,0,.55) calc(var(--r) - 4px), var(--iro-sumi-0,#050403) var(--r), var(--iro-sumi-0,#050403) 100%); }
        #rangedui .scope[hidden] { display: none; }
        #rangedui .scope .ring { position: absolute; left: 50%; top: 50%; width: calc(var(--r) * 2); height: calc(var(--r) * 2); margin: calc(var(--r) * -1) 0 0 calc(var(--r) * -1); border-radius: 50%; box-shadow: inset 0 0 0 3px var(--iro-sumi,#15110c), inset 0 0 26px 10px rgba(0,0,0,.55); }
        #rangedui .scope .h, #rangedui .scope .v { position: absolute; left: 50%; top: 50%; background: linear-gradient(var(--d), var(--iro-sumi-0,#0a0806) 0 38%, transparent 38% 47%, var(--iro-sumi-0,#0a0806) 47% 53%, transparent 53% 62%, var(--iro-sumi-0,#0a0806) 62% 100%); }
        #rangedui .scope .h { --d: 90deg; width: calc(var(--r) * 2); height: 2px; margin: -1px 0 0 calc(var(--r) * -1); box-shadow: 0 0 0 .5px rgba(var(--iro-washi-0-c,255,255,255),.12); }
        #rangedui .scope .v { --d: 180deg; height: calc(var(--r) * 2); width: 2px; margin: calc(var(--r) * -1) 0 0 -1px; box-shadow: 0 0 0 .5px rgba(var(--iro-washi-0-c,255,255,255),.12); }
        #rangedui .scope .h::before, #rangedui .scope .h::after { content: ''; position: absolute; top: -2px; height: 6px; width: 30%; background: var(--iro-sumi-0,#0a0806); }
        #rangedui .scope .h::before { left: 0; } #rangedui .scope .h::after { right: 0; }
        #rangedui .scope .v::before, #rangedui .scope .v::after { content: ''; position: absolute; left: -2px; width: 6px; height: 30%; background: var(--iro-sumi-0,#0a0806); }
        #rangedui .scope .v::before { top: 0; } #rangedui .scope .v::after { bottom: 0; }
      </style><div class="sight" hidden><svg viewBox="0 0 260 200" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
        <path d="M121 18 L139 18 L176 200 L84 200 Z" fill="var(--iro-sumi,#17120d)"/>
        <path d="M124 18 L131 18 L118 200 L96 200 Z" fill="var(--iro-sumi-3,#3a2c1c)" opacity=".55"/>
        <path d="M112 30 H122 L130 40 L138 30 H148 V44 H112 Z" fill="var(--iro-sumi-0,#0f0b08)"/>
        <rect x="128.6" y="2" width="2.8" height="16" fill="var(--iro-sumi-0,#0f0b08)"/><circle cx="130" cy="2.5" r="2" fill="var(--iro-sumi-3,#2a2016)"/>
      </svg></div>${K1301 && !K1553 ? '<div class="scope" hidden><i class="h"></i><i class="v"></i><i class="ring"></i></div>' : ''}<div class="st" aria-live="off"><span class="label"></span><i aria-hidden="true"><b></b></i></div><div class="flight" hidden></div><span class="spoken" role="status" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></span>`;
      document.body.appendChild(el);
      el._sight = el.querySelector('.sight');
      el._st = el.querySelector('.st');
      el._label = el.querySelector('.label'); el._bar = el.querySelector('.st i'); el._fill = el.querySelector('.st i b'); el._spoken = el.querySelector('.spoken');
      el._flight = el.querySelector('.flight');
    }
    const on = this.weapon === 'gun' || this.weapon === 'bow';
    // 一時停止・上空視点（rts.js）の上には残さない（rts.js の import は循環するので b._rts.on を直に見る。touch.js の touchFrame と同じやり方）
    el.hidden = !on || !this.u.alive || this.rt.over || (this.rt.game && (this.rt.game.paused || this.rt.game.photo || this.rt.game.helpOpen || this.rt.game.deployment || this.rt.game.hud?.introWaiting)) || !!(this.rt._rts && this.rt._rts.on);
    if (el.hidden) { this.aimMark(false); return; }
    const sight = el._sight;
    const peek = this.weapon === 'gun' && this.aiming && this.fpK > 0.6;
    if (K1553) sight.hidden = true;   // 覗く絵は火縄銃の形そのもの（k1553_hinawa.js。player_view.js の fpHide が描く直前に置く）
    else if (K1301) { if (!el._scope) el._scope = el.querySelector('.scope'); if (el._scope && el._scope.hidden === peek) el._scope.hidden = !peek; sight.hidden = true; }
    else sight.hidden = !peek;
    const st = el._st;
    const fire = isTouch ? '攻撃の釦' : '左押し';
    const progress = Math.round((this.weapon === 'gun' ? this.gunReload : Math.min(1, this.draw / 2)) * 100);
    el._bar.hidden = this.weapon === 'gun' ? this.gunLoaded || this.gunAmmo === 0 : this.draw <= 0 || this.bowAmmo <= 0;
    if (el._progress !== progress) { el._fill.style.width = progress + '%'; el._progress = progress; }
    // 字の札は出さない（kaito 10/23：画面の字はミッション・名前・人数・命の棒だけ）。溜めと弾込めの棒（絵）だけを見せる
    st.hidden = el._bar.hidden;
    let txt;
    if (this.weapon === 'gun') {
      if (this.gunLoaded && (this.u.gunCordWet > 0.3 || this.u.gunPowderWet > 0.3)) txt = '火縄や火薬が湿っている。雨を避けて扱う';
      else if (this.gunLoaded) txt = this.shot ? '火蓋を切る…' : this.aiming
        ? (this.aimHoldT < 0.8 ? '鉄砲　構えている…' : `鉄砲　${fire}を離して撃つ`)
        : `${fire}を押し続けて狙い、離して撃つ`;
      else if (this.gunAmmo === 0) txt = '弾がない。倒れた鉄砲足軽から拾う';
      else {
        const f = this.gunReload, sp = Math.hypot(this.u.vel.x, this.u.vel.z);
        const step = f < 0.06 ? '筒を立てる' : f < 0.22 ? '火薬を注ぐ' : f < 0.32 ? '弾を入れる' : f < 0.66 ? '込め矢で固める' : f < 0.88 ? '口薬を盛る' : '火縄を合わせる';
        const wait = this.mounted && Math.abs(this.hspd) >= 3.5 ? '馬を緩めて込める' : this.knockT > 0 || this.staggerT > 0 ? '体勢を戻して込める' : !this.mounted && sp >= 3.5 ? '歩みを緩めて込める' : `あと${Math.ceil((1 - f) * GUN_RELOAD)}秒`;
        txt = `弾込め中　${step}　${wait}`;
      }
      if (this.gunLoaded && this.gunAmmo != null) txt += `（弾 ${this.gunAmmo + 1}）`;
    } else txt = this.bowAmmo <= 0 ? '矢が尽きた。槍に持ち替える' : this.draw > 0
      ? (this.draw < 0.6 ? '弓　矢を番える' : progress < 100 ? '弓　引き絞る' : this.bowHold > 3 ? '弓　射る' : '弓　射る')
      : '弓　攻撃を一度押すと射る';
    if (this.weapon === 'bow' && this.bowAmmo > 0) txt += `（矢 ${this.bowAmmo}）`;
    if (st._t !== txt) {
      el._label.textContent = txt; st._t = txt;
      const spoken = txt.replace(/あと\d+秒/g, '').replace(/（(?:弾|矢) \d+）/g, '').trim();
      if (el._spoken.textContent !== spoken) el._spoken.textContent = spoken;
    }
    const hint = el._flight;
    hint.hidden = !(this.aiming || this.draw > 0) || (this.weapon === 'gun' && !this.gunLoaded);
    if (!hint.hidden) {
      const side = WIND_STATE.dirX * Math.cos(this.yaw) - WIND_STATE.dirZ * Math.sin(this.yaw);
      const strength = Math.abs(side) * WIND_STATE.gust;
      const wind = strength < 0.2 ? '横風は弱い' : `${strength < 0.7 ? '弱い' : strength < 1.3 ? 'やや強い' : '強い'}横風 ${side > 0 ? '右へ →' : '← 左へ'}`;
      if (!(this.flightAt > this.rt.t)) { this.flightAt = this.rt.t + 0.2; this.flightTarget = this.aimRanged(0.06, this.weapon === 'gun' ? 200 : 80); }
      const target = this.stickTo || (this.flightTarget?.alive ? this.flightTarget : null);
      const distance = target ? Math.hypot(target.pos.x - this.u.pos.x, target.pos.z - this.u.pos.z) : 0;
      const flight = this.weapon === 'bow' ? distance > 25 ? '遠い的は上を狙う。矢は落ちる' : '矢は風下へ流れる' : distance > 50 ? '遠い的は少し上を狙う。弾も散る' : '弾は近い的をよく狙う';
      const assist = S.aimAssist === false ? '手で狙う' : '照準の補助あり';
      const msg = `${wind}　${flight}　${assist}`;
      if (hint.textContent !== msg) hint.textContent = msg;
    }
    this.aimMark(!hint.hidden && !(K1553 && this.weapon === 'gun'));   // K1553：鉄砲はオレンジの輪を出さず、先目当の先の小さな印で見せる
  }

  // 刃の軌跡：振りの中ほどだけ、刃先の通った跡を薄い帯で短く残す（一本の帯を使い回す。毎コマ new しない）
  //   刃先と、そこから手元へ寄った点の二つを一組にして、古い組ほど暗く（足し合わせの光なので暗い＝透ける）
  trailTick(dt) {
    if (this.rt.def.hideWeaponTrail) {
      if (this.trail) { this.trail.mesh.visible = false; this.trail.n = 0; }
      return;
    }
    const u = this.u, w = u.wpn;
    let T = this.trail;
    if (!T) {
      const N = TRAIL_N, g = new THREE.BufferGeometry();
      const pos = new Float32Array(N * 6), col = new Float32Array(N * 6), idx = [];
      for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
      g.setIndex(idx);
      const mesh = new THREE.Mesh(g, TRAIL_MAT);
      mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false;
      this.rt.scene.add(mesh);
      T = this.trail = { mesh, pos, col, age: new Float32Array(N).fill(9), n: 0 };
    }
    const sw = u.swing, blade = this.weapon === 'spear' || this.weapon === 'sword';
    const on = blade && w && w.parent && u.alive && sw && sw.t > sw.dur * 0.18 && sw.t < sw.dur * 0.72 && sw.kind !== 'butt';
    for (let i = 0; i < TRAIL_N; i++) T.age[i] += dt;
    if (on) {
      // 組をひとつ後ろへずらし、先頭に今の刃先を入れる
      T.pos.copyWithin(6, 0, (TRAIL_N - 1) * 6); T.age.copyWithin(1, 0, TRAIL_N - 1);
      const spear = this.weapon === 'spear', tip = spear ? (w.userData.tip || 2.2) : 0.8;
      const narrow = this.rt.world.def.battleKey === 'shigisan' || this.rt.def.narrowWeaponTrail;
      _tA.set(0, spear ? 0 : 0.07, tip); _tB.set(0, spear ? 0 : 0.03, tip - (narrow ? 0.04 : spear ? 0.12 : 0.1));
      w.updateWorldMatrix(true, false); w.localToWorld(_tA); w.localToWorld(_tB);
      // 技の切り替えや武器の持ち替えで離れた二点を結ばない。
      // 古い刃先へ長い白い板を張らず、今の振りから帯を作り直す。
      if (T.age[0] > 0.06 || (_tA.x - T.pos[6]) ** 2 + (_tA.y - T.pos[7]) ** 2 + (_tA.z - T.pos[8]) ** 2 > 2.25) T.n = 0;
      T.pos[0] = _tA.x; T.pos[1] = _tA.y; T.pos[2] = _tA.z; T.pos[3] = _tB.x; T.pos[4] = _tB.y; T.pos[5] = _tB.z;
      if (!T.n) for (let i = 1; i < TRAIL_N; i++) { T.pos.copyWithin(i * 6, 0, 6); T.age[i] = 9; }
      T.age[0] = 0; T.n = TRAIL_N;
    } else if (!T.n) return;
    // 突きは一筋の光に見えるので薄く、薙ぎ・斬りははっきり
    const narrow = this.rt.world.def.battleKey === 'shigisan' || this.rt.def.narrowWeaponTrail;
    const k0 = (sw && (sw.kind === 'thrust' || sw.kind === 'tsuki') ? 0.32 : 0.6) * (this.fpK > 0.5 ? 0.6 : 1) * (narrow ? 0.3 : 1);
    let live = false;
    for (let i = 0; i < TRAIL_N; i++) {
      const f = Math.max(0, 1 - T.age[i] / (narrow ? 0.045 : 0.085)) * (1 - i / TRAIL_N) * k0;
      if (f > 0) live = true;
      const o = i * 6;
      T.col[o] = 0.78 * f; T.col[o + 1] = 0.82 * f; T.col[o + 2] = 0.86 * f;
      T.col[o + 3] = 0.08 * f; T.col[o + 4] = 0.09 * f; T.col[o + 5] = 0.1 * f;
    }
    if (!live) { T.n = 0; T.mesh.visible = false; return; }
    T.mesh.visible = true;
    const G = T.mesh.geometry;
    G.attributes.position.needsUpdate = true; G.attributes.color.needsUpdate = true;
  }
}
