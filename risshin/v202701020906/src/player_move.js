import { HAS_FORDS } from './near_filters.js';
// Player の手のうち「移動・馬の乗り降り・落ちる・梯子」（player.js から分けた。中身は同じ。Player.prototype へ戻すのは player.js の終わり）
import { projectileCover } from './projectile_cover.js';
import { horseThreatTick, horseExhausted, horseLooseMove, horseLooseDanger } from './horse_reality.js';
import { terrainFx, uphillAt } from './terrain_tags.js';
import { canRide } from './state.js';
import { angleDiff, animateHorse } from './units.js';
import { sfx } from './audio.js';
import { S, K, reduceMotion } from './settings.js';
import { isTouch } from './touch.js';
import { groundAt, rampAt, ladderNear, FL } from './floors.js';
import { ladderAlive, startClimb } from './siege_ladder.js';
import { yieldToPlayerHorse } from './player.js';
import { borrowAllyHorse, spareHorses } from './horse_more.js';
import { riverMem, playerWadeLimit, K539 } from './army_move.js';   // 12/01 K738：川の覚えは兵ごとの Float64Array
const M1ORIRU = !/[?&]m1oriru=0(&|$)/.test(globalThis.location?.search || '');   // 12/31 K1756M1：下の ladder-down
// 12/27 21時 クラウド諏訪原 K1227SW11（act bot --mobile 2111 足軽 730秒：逆寄せの命の下限 hpFloor 0.2 の間に、本曲輪の北の際 (1,−87) から落ちて
//   命57→0。刃・矢玉・落馬（army_combat）は下限を通るのに、本人の落ちる傷と馬の倒れの傷だけが下限を通らず、勝ちが「倒れた」に変わった）：
//   戦が決めた命の下限は、落ちる傷・馬の倒れの傷にも同じく効かせる（全戦共通の一か所・下限の無い時は前の通り）。?k1227fl=0 で前
const K1227FL = !(typeof location !== 'undefined' && /[?&]k1227fl=0\b/.test(location.search));
function fallFloorCap(u) { return K1227FL && u.hpFloor > 0 ? Math.max(0, u.hp - u.maxHp * u.hpFloor) : Infinity; }
const K1211_9AUTO = /[?&]k1211_9=0/.test(typeof location !== 'undefined' ? location.search : '');

const MOUNT1 = typeof location === 'undefined' || !/[?&]mount1=0/.test(location.search);   // 12/08 kaito「R 一回で馬に乗る」（全戦共通）

const SLOPE22 = !(typeof location !== 'undefined' && /[?&]k1222slope=0/.test(location.search));
// 12/23 クラウドし（K1343③の残り）：SLOPE22 は上る一歩を四cm まで通すので、斜めや横へ刻むと一歩二〜四cm ずつ積もって
//   稲葉山の崖（先十m が歩けず六m 高い）を十秒で七m 登れた。最後に歩ける所に立った高さ（_wkY）から〇・三五m より上へは、歩けない所で上らせない。?k1223slope=0 で前
const SLOPE23 = SLOPE22 && !(typeof location !== 'undefined' && /[?&]k1223slope=0/.test(location.search));
// 12/25 JPjoy（桶狭間 (33,-42)：義元を討った帰り道で、どの向きに押しても動けない）：隣り合う二つの当たりの隙間（体の幅より狭い所）へ
//   斬り込みの踏み込みや兵の押し合いで入ると、押し返しを四回解いても片方に重なったままで、毎回もとの重なった所へ戻していた。
//   前の一歩もこの所へ戻された時だけ、十六回まで解いて外へ出す（解けなければ前の通り戻す）。?g1225hk=0 で前
const HK = typeof location === 'undefined' || !/[?&]g1225hk=0(&|$)/.test(location.search);
// 12/25 JPjoy（大河内・高遠・岩村の六か所：切岸の縁から滑り降りた先が柵の体の幅の内で、どの向きにも一歩も動けなくなる）：
//   降り先が柵・塀・置き物の当たりの中なら選ばない。
//   それでも柵際の窪みで一歩も出られず、自動の救い（escapeBlocked）も空きを見つけない時は、本人が前にしっかり立っていた所へ戻す。?suberi=0 で㋐㋑とも前
// K1756（12/30・志賀 1800 秒の止まり）：切岸を少しずつ滑り落ちた時（一歩の落差が四m に足りない）は落ちる前の足場を覚えず、下の cliffRescue が働かなかった。
//   急な坂を刻んで登れなくした後（K1222）は、堀切の底（志賀の三の丸と二の丸の間）からどの向きへも出られない。
//   二十秒 歩き続けて五m も出られず、その四割より長く坂に止められていた時だけ、通って来た跡（二・五m ごと十六か所）のうち十六m 内で一番高く、
//   今より二・五m 以上高い足場を「落ちる前の足場」として、同じ救い（印へ近づけない・敵が傍に居ない・あと十秒）に任せる。?k1756o=0 で前
const K1756O = !(typeof location !== 'undefined' && /[?&]k1756o=0(&|$)/.test(location.search));
// 12/31 クラウド v1（小谷の西木戸の外 (-30,-60)）：塀と急な坂の間の窪みへ人垣に押し込まれると、どの向きへも一歩も出られず、覚えた足場（四方〇・八m が歩ける所だけ）も
//   細い坂道の上には一つも無くて、そのまま八百秒立ち尽くした。今まで通って来た跡（一m ごと八つ）のうち、そこからなら歩き出せる所へ三m まで滑らせて戻す。?v1osi=0 で前
const V1OSI = typeof location === 'undefined' || !/[?&]v1osi=0(&|$)/.test(location.search);
// 1/02 kaito2 T1：崖の縁には「立てる」のに八方とも一歩も出られない所がある（箕作 16.5,-88.3：一歩先の落ち込みが maxWalkDrop を超える）。前は立てない所に居る時だけ来た道へ戻したので、
//   縁へ押し出された本人がそのまま動けなくなった。四秒動けない時は立てる所でも調べる（backToFirm が先に「四方とも出られない」を確かめるので、壁に向かって歩くだけの人は動かさない）。
//   ?k0102fuchi=1 の時だけ（既定は切）。紙 docs/specs/k0102_fuchi.md
const K0102FUCHI = typeof location !== 'undefined' && /[?&]k0102fuchi=1(&|$)/.test(location.search);
const SUBERI = typeof location === 'undefined' || !/[?&]suberi=0(&|$)/.test(location.search);
export class PlayerMove {

  // ---------------- 馬の乗り降り ----------------
  horseReachable(p) {
    const u = this.u, army = this.rt.army;
    return Math.abs(p.y - u.pos.y) <= (MOUNT1 ? 1.25 : 0.9) &&   // 12/08：坂で馬と本人の足の高さが一m 違うだけで届かず、R が効かなかった this.canStep(u.pos.x, u.pos.z, p.x, p.z, u.pos.y) &&
      !army.wallBetween(u.pos, -1, p) &&
      projectileCover(army, u.pos.x, u.pos.y + 0.8, u.pos.z, p.x, p.y + 0.8, p.z, u).q > 1;
  }

  dismountSpot(force = false) {
    const u = this.u, army = this.rt.army, W = this.rt.world;
    const spot = this._dismountSpot || (this._dismountSpot = { x: 0, y: 0, z: 0 });
    for (let i = 0; i < 25; i++) {
      // 左右から探し、前後・斜め・最後は馬の足元も調べる。柵際でも降り口を残す。
      const ring = Math.floor(i / 8), angle = u.heading + (i % 8) * Math.PI / 4;
      const d = i === 24 ? 0 : ring === 0 ? 1.3 : ring === 1 ? 1.8 : 2.4;
      const x = u.pos.x + Math.cos(angle) * d, z = u.pos.z - Math.sin(angle) * d;
      const y = groundAt(W, x, z, u.pos.y);
      if (Math.abs(y - u.pos.y) > 1.4 || W.waterFootDepthAt(x, z, y) > 0.8 || !this.clearWalkTo(x, z, false)) continue;
      spot.x = x; spot.y = y; spot.z = z;
      // 本人と同じ当たりを借りて、柵・建物・兵と重ならないか調べる。
      const ox = u.pos.x, oy = u.pos.y, oz = u.pos.z, mounted = u.mounted, rv = riverMem(u), riverX = rv[0], riverZ = rv[1];
      u.pos.set(x, y, z); u.mounted = false; army.collide(u, 0);
      const fits = Math.hypot(u.pos.x - x, u.pos.z - z) < 0.08;
      u.pos.set(ox, oy, oz); u.mounted = mounted; rv[0] = riverX; rv[1] = riverZ;
      let empty = fits;
      if (empty) for (const o of army.units) { if (o !== u && o.alive && !o.isStruct && Math.abs(o.pos.y - y) < 1.8 && Math.hypot(o.pos.x - x, o.pos.z - z) < (o.mounted ? 1.1 : 0.8)) { empty = false; break; } }
      const limit = W.def.moveLim || 176;
      if (empty && Math.abs(x) <= limit && Math.abs(z) <= limit) return spot;
    }
    // 不意の落馬は馬の足元へ倒れる。安全な場所への移動にはしない。
    if (force) { spot.x = u.pos.x; spot.y = u.pos.y; spot.z = u.pos.z; return spot; }
    return null;
  }

  // 降り先・詰まりの逃げ道を二十センチずつ調べる。途中の柵・切岸も越さない。
  // 本人の当たりを一時的に借り、位置と馬・川の記録は必ず元へ戻す。
  clearWalkTo(x, z, mounted) {
    const u = this.u, W = this.rt.world, army = this.rt.army;
    const ox = u.pos.x, oy = u.pos.y, oz = u.pos.z, ride = u.mounted;
    const rv = riverMem(u), riverX = rv[0], riverZ = rv[1];
    const dx = x - ox, dz = z - oz, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
    const lim = W.def.moveLim || 176, bounds = W.def.playerBoundsAt?.(this.rt) || W.def.playerBounds;
    if (Math.abs(x) > lim || Math.abs(z) > lim || bounds && (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ)) return false;
    u.mounted = mounted;
    try {
      for (let i = 1; i <= n; i++) {
        const px = u.pos.x, py = u.pos.y, pz = u.pos.z;
        const nx = ox + dx * i / n, nz = oz + dz * i / n, ny = groundAt(W, nx, nz, py);
        if (Math.abs(ny - py) > 0.3 || !this.canStep(px, pz, nx, nz, py) || W.waterFootDepthAt(nx, nz, ny) > 0.8) return false;
        u.pos.set(nx, ny, nz); army.collide(u, 0);
        if (Math.hypot(u.pos.x - nx, u.pos.z - nz) > 0.01) return false;
      }
      return true;
    } finally {
      u.pos.set(ox, oy, oz); u.mounted = ride; rv[0] = riverX; rv[1] = riverZ;
    }
  }

  escapeBlocked(vx, vz) {
    const u = this.u, W = this.rt.world, h = Math.atan2(vx, vz);
    for (let pass = 0; pass < 2; pass++) {
      // 11/7 共通（門・篝火・砦の前で固まる）：一・二m で空きが無ければ、二m・三m まで探す（柱と篝火の間・人垣に挟まれた時）
      for (let i = 0; i < 24; i++) {
        // まず横、次に後ろへ。閉じた門に向かう入力でも同じ所へ押し戻さない。
        const a = h + Math.PI / 2 + (i % 8) * Math.PI / 4, rr = i < 8 ? 1.2 : i < 16 ? 2 : 3;
        const x = u.pos.x + Math.sin(a) * rr, z = u.pos.z + Math.cos(a) * rr;
        if (!this.clearWalkTo(x, z, this.mounted)) continue;
        const y = groundAt(W, x, z, u.pos.y);
        let empty = true;
        for (const o of this.rt.army.units) if (o !== u && o.alive && !o.isStruct && Math.abs(o.pos.y - y) < 1.8 && Math.hypot(o.pos.x - x, o.pos.z - z) < (this.mounted || o.mounted ? 1.1 : 0.8)) { empty = false; break; }
        if (!empty) continue;
        // 11/19 kaito_now 1（室内カメラの揺れ）：一コマで一・二m 跳ばすと、体と一緒に画角が跳んでいた。道は上で二十糎ずつ確かめてあるので、〇・二五秒で滑らせる
        this.glideTo(x, z); this.hspd = 0; this.vel.x = this.vel.z = 0;
        return;
      }
      if (!this.mounted) break;
      this.toggleMount();
      if (this.mounted) break;
    }
  }

  toggleMount(force = false) {
    const rt = this.rt, u = this.u, army = rt.army;
    if (this.mountT > 0 || u.climb || !u.alive || rt.over) return;
    // 12/05 クラウドか（kaito 12/04 宇佐山②・長篠⑨「R で馬に乗れない・何回か押すと乗れる」）：手綱取りの途中に R をもう一度押すと手綱を放していた。
    //   一度目で始まった手綱取りが二度目で消え、三度目でまた始まる＝「何回か押すと乗れる」の元。途中の R は放さず、取り終えるのを待つ（離れれば放すのは今のまま）
    if (this.catching) return;
    if (this.shot?.pan) { rt.hud.flash('火皿に火が移った。放ってから乗り降りする', 'dim'); return; }
    if (this.mounted) {
      if (!this.canRide) return;
      const spot = this.dismountSpot(force);
      if (!spot) { rt.hud.flash('降りる場所がない。広い所へ馬を進める', 'dim'); return; }
      this.cancelAttack();
      // 降りる：馬はその場で待つ
      army.setMounted(u, false);
      this.loose = { x: u.pos.x, z: u.pos.z, heading: u.heading, spd: 0, mode: 'wait' };
      // 11/14 クラウドB（K141「乗っている時と降りている時の違いが分からない」）：降りた直後の馬が本人の真後ろに重なり、まだ乗っているように見えた。
      //   降りた所と反対の側へ馬を一歩半退かせる（歩ける所で、壁を挟まない時だけ）
      { const ox = u.pos.x - spot.x, oz = u.pos.z - spot.z, ol = Math.hypot(ox, oz);
        if (ol > 0.05) { const nx = u.pos.x + ox / ol * 1.5, nz = u.pos.z + oz / ol * 1.5;
          if (rt.world.walkable?.(nx, nz) !== false && !army.wallBetween?.(u.pos, -1, { x: nx, z: nz })) { this.loose.x = nx; this.loose.z = nz; } } }
      this.horse.position.set(this.loose.x, groundAt(rt.world, this.loose.x, this.loose.z, u.pos.y), this.loose.z);
      this.horse.rotation.set(0, u.heading, 0);
      rt.scene.add(this.horse);
      this.mounted = false; this.hspd = 0; this.mountT = 0.35;
      this.autoMountAt = rt.t + (force ? 3 : 8);   // 自分で降りた直後は寄っても勝手に乗らない
      this.dodgeT = this.iframe = 0; this.vel.x = this.vel.z = 0;
      u.pos.set(spot.x, spot.y, spot.z);
      sfx('step', 1.2);
      rt.hint('dismount');
      return;
    }
    if (this.loose && this.horse?.userData.horse?.dead) { this.loose = null; this.horse = null; }   // 死んだ馬には乗れない（kaito 11/3 BH）
    const L = this.loose;
    // すぐそばの空馬・置いた馬：R でも手綱を取って乗れる（今の馬より近ければ）。乗れる身分（mayRide：足軽大将から）だけ
    const o = this.takeO;
    if (o && (!this.canRide || !L || L.mode === 'fled' || Math.hypot(o.h.position.x - u.pos.x, o.h.position.z - u.pos.z) < Math.hypot(L.x - u.pos.x, L.z - u.pos.z))) {
      // 12/05 クラウドか（同じ宇佐山②）：討った敵将の馬・味方の馬・落ち着いた馬（tame・calm・lord）は R 一度でその場で乗る。荒れた空馬だけ手綱取りの間を置く
      // 12/08 kaito 12/04⑨「R で馬に乗れない事がずっとある（何回か押すと乗れる）→一回で」：荒れた空馬も R 一度で乗る（手綱取りの間に動く・打たれると放して押し直しになっていた）。?mount1=0 で前
      if (MOUNT1 || o.kept || ((o.tame || o.calm || o.lord) && !(o.shyT > 0))) this.takeHorse(o); else if (!this.catching) { this.catching = { o, t: 0, dur: this.horseCatchDuration(o) }; }
      return;
    }
    // youken H3：手綱の届かない所（十五m 内）の味方の空馬・落ち着いた馬は、R で呼べばこちらへ歩いて来る（着けば寄って乗る）。自分の馬が近い時は自分の馬
    { const c = this.callO; if (c && this.horseAlive(c) && (!L || L.mode === 'fled' || !this.canRide || Math.hypot(L.x - u.pos.x, L.z - u.pos.z) >= 3.2)) { c.callT = army.time + 8; c.tame = true; c.shyT = Math.min(c.shyT || 0, 0); sfx('flute', 0.4); this.autoMountAt = 0; return; } }
    if (!this.canRide) { rt.hud.flash('まだ馬に乗れる身分ではない（足軽大将から）', 'dim'); return; }
    // 11/9 kaito 13：自分の馬がそばにいない時は、すぐそばの名の無い味方の騎馬武者から馬を借りて乗る（乗り手は下りて徒歩で戦う）
    if ((!L || L.mode === 'fled' || Math.hypot(L.x - u.pos.x, L.z - u.pos.z) >= 3.2) && borrowAllyHorse(this)) return;
    if (L && (L.mode === 'fled' || (L.mode === 'flee' && Math.hypot(L.x - u.pos.x, L.z - u.pos.z) >= 3.2))) { rt.hud.flash(L.mode === 'flee' ? `${this.horseName}は怯えて逃げている。逃げる先を見る` : `${this.horseName}は逃げ去った。近くの空馬を探す`, 'dim'); return; }
    if (!L) { rt.hud.flash(`${this.horseName}がいない`, 'dim'); return; }
    const d = Math.hypot(L.x - u.pos.x, L.z - u.pos.z);
    if (d < (MOUNT1 ? 4.6 : 3.2)) {   // 12/08：自分の馬は四・六m まで R 一度で乗る（三・二m の外は口笛になり、もう一度押す事になっていた）
      const q = this.horse.position;
      if (!this.horseReachable(q)) { rt.hud.flash('馬の横へ回る。同じ高さで手綱を取る', 'dim'); return; }
      // 乗る
      this.cancelAttack();
      rt.scene.remove(this.horse);
      u.heading = L.heading;
      u.pos.x = L.x; u.pos.z = L.z;
      army.setMounted(u, true, this.horse);
      this.mounted = true; this.loose = null; this.mountT = 0.5; this.hspd = 0;
      sfx('neigh', 0.7);
    } else if (d > 15 || !this.horseReachable(this.horse.position)) {
      L.mode = 'wait';
      rt.hud.flash('馬の見える近くへ寄る。壁の向こうや遠くからは呼べない', 'dim');
    } else if (L.mode === 'come') {
      rt.hud.flash(`${this.horseName}はこちらへ来ている。広い所で待つ`, 'dim');
    } else if (this.spoil) {
      // 戦利の馬は口笛を知らない
      rt.hud.flash(`${this.horseName}は口笛では来ない（そばへ寄って乗る）`, 'dim');
    } else if (this.horse?.userData.horse?.fear > 0.5) {
      rt.hud.flash('馬が怯えている。逃げる先を見て寄る', 'dim');
    } else {
      // 口笛で呼ぶ
      L.mode = 'come';
      sfx('flute', 0.4);
      rt.hud.flash(`口笛で${this.horseName}を呼んだ`, 'dim');
    }
  }

  horseHurt(n) {
    if (!this.mounted || !Number.isFinite(n) || n <= 0) return;
    this.horseHp -= n * (this.rt.def.horseHurtMul ?? 1);   // 11/8 critic60 関ヶ原（一8）：戦ごとに馬の傷を軽くできる
    if (this.horseHp <= this.horseMax * 0.3 && !this.horseWarned) { this.horseWarned = true; this.rt.bark(`${this.horseName}が弱って足が鈍る！`, true); }
    if (this.horseHp <= 0) {
      this.horseHp = 0;
      if (this.horse === this.ownedHorse) this.ownedLast = this.packHorse();
      this.fall();
    }
  }

  // 道の横の急さだけで足を止めず、進む向きの段差を調べる。堀・登れない土塁は守る。
  canStep(x0, z0, x, z, y) {
    const W = this.rt.world;
    const h = groundAt(W, x, z, y);
    if (W.nonWalkSurface?.(x, z, h)) return false;
    // 切岸で詰まる山道は、横へ退いた一歩で崖から落ちないよう下りも調べる。
    if (W.def.maxWalkDrop != null) {
      const dx = x - x0, dz = z - z0, d = Math.hypot(dx, dz);
      if (y - h > W.def.maxWalkDrop) return false;
      if (d > 1e-6 && h - groundAt(W, x + dx / d * 1.2, z + dz / d * 1.2, h) > W.def.maxWalkDrop) {
        // 急な上り階段の先を低い足の高さで探すと、階段を拾えず地面まで落ちたと誤る。
        // 足場を二十センチずつたどる。途中の崖や歩けない段差は通さない。
        let aheadY = h;
        for (let j = 1; j <= 6; j++) {
          const nextY = groundAt(W, x + dx / d * j * .2, z + dz / d * j * .2, aheadY);
          if (aheadY - nextY > W.def.maxWalkDrop || nextY - aheadY > .91) return false;
          aheadY = nextY;
        }
        if (h - aheadY > W.def.maxWalkDrop) return false;
      }
    }
    // 11/17 クラウド K358（川を渡る時の動き・K139「馬が川の中で進めない」）：馬上なら馬の腹まで（徒歩より 0.45m 深く）渡れる。徒歩の深さで止めると、浅瀬の縁で馬ごと立ち往生した
    let escapeWater = false;
    if (W.def.riverCross || W._deepMoat || W.def.streams?.some(HAS_FORDS)) {
      const depth = W.waterFootDepthAt(x, z, h);
      const limit = playerWadeLimit(W, this.u, x, z, this.mounted || this.u?.mounted);
      // 深みに入り込んだ場合は、岸へ向かう一歩だけ許す。
      const oldDepth = W.def.escapeDeepWater ? W.waterFootDepthAt(x0, z0, y) : 0;
      escapeWater = oldDepth > limit && (depth < oldDepth || W.def.escapeWaterStep?.(x0, z0, x, z));
      if (depth > limit && !escapeWater) return false;
      // K539：戦が「本人はここを歩いて渡れる」とした深み（W.playerWadeAt）は、深さだけで「歩けない地面」になる walkable を通さず、一段の高さだけを見る
      if (K539 && W.playerWadeAt && depth > (W.def.wadeDepth ?? 0.85) && W.playerWadeAt(x, z) >= depth && !W.noClimb?.some((f) => f(x, z))
        && (W.def.fieldNorth == null || (z >= W.def.fieldNorth + 10 && z <= W.half - 10 && Math.abs(x) <= W.half - 10))) return h <= y + 0.91;
    }
    if (W.noClimb) for (const f of W.noClimb) if (f(x, z)) return false;
    // 川底から岸への脱出は、水深の判定で許しても水際の急な地形で再び止まる。
    // 戦場の端と登れない場所は守り、岸へ向かう一歩だけ通す。
    if (escapeWater && (W.def.fieldNorth == null || (z >= W.def.fieldNorth + 10 && z <= W.half - 10 && Math.abs(x) <= W.half - 10))) return true;
    if (W.walkable(x, z, y)) return true;
    const dx = x - x0, dz = z - z0, d = Math.hypot(dx, dz);
    if (d < 1e-6) return true;
    // 一歩ごとの小さな差で切岸を登り続けないよう、少し先の高さも見る。
    const ax = x + dx / d * 1.2, az = z + dz / d * 1.2;
    const ahead = groundAt(W, ax, az, h);
    // 設営した階段は切岸ではない。下の端の手前から通し、一歩の段差は守る。
    const ramp = rampAt(x, z, y), aheadRamp = rampAt(ax, az, h);
    if (h <= y + .91 && ((ramp != null && ramp >= h - .91)
      || (aheadRamp != null && Math.abs(aheadRamp - ahead) < .01))) return true;
    // 12/22 遊んだ人の声「登れないはずの坂をすり抜けて登れる」：歩けない斜面でも一歩ごとの段差と先の高さだけで通していたので、
    //   斜めや横へ刻むと急な山肌を登り切れた。歩けない所では上る一歩を通さない（下る・横へ退く一歩は通す）。?k1222slope=0 で前
    if (SLOPE22 && h > y + 0.04 && ahead > h - 0.02) return false;
    if (SLOPE23 && this._wkY != null && h > y + 0.001 && h > this._wkY + 0.35) return false;
    return h <= y + 0.91 && ahead <= h + Math.max(0.9, (W.def.climbTan ?? 0.7) * 1.2);
  }

  // 歩けない斜面の縁から、二m 内で一番近い低い側の歩ける所へ降りる（K374・上の movePlayer の呼び出しの注）
  slideOffEdge() {
    const u = this.u, W = this.rt.world, army = this.rt.army, x0 = u.pos.x, z0 = u.pos.z, y0 = u.pos.y;
    let best = null, bd = Infinity;
    for (const r of [0.6, 1.0, 1.5, 2.0]) {
      for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r;
        const y = groundAt(W, x, z, y0);
        if (!(y < y0 - 0.05) || y0 - y >= 4 || !W.walkable(x, z, y) || W.nonWalkSurface?.(x, z, y)) continue;
        if (army.wallBetween(u.pos, -1, { x, y, z }, false)) continue;
        if (SUBERI && (army.structNear?.(u, x, z) || army.solidBlocked?.(u, x, z) || army.solidCrossed?.(u, x0, z0, x, z))) continue;   // 置き物をまたぐ滑りもしない
        if (r < bd) { bd = r; best = { x, y, z }; }
      }
      if (best) break;
    }
    if (!best) return false;
    this.glideTo(best.x, best.z);
    this.blockedWalkT = 0;
    this.rt.edgeSlides = (this.rt.edgeSlides || 0) + 1;
    return true;
  }

  // しっかり歩けた所を八つまで覚える（徒歩で一m 進むごと）。場面の移し・瞬間移動・馬の乗り降りで捨てる
  noteFirm() {
    if (!SUBERI) return;
    const u = this.u, W = this.rt.world, army = this.rt.army, x = u.pos.x, y = u.pos.y, z = u.pos.z;
    const F = this.firm || (this.firm = new Float64Array(24)), n = this.firmN || 0;
    if (n) { const i = (n - 1) % 8 * 3; if ((x - F[i]) * (x - F[i]) + (z - F[i + 2]) * (z - F[i + 2]) < 1) return; }
    if (!W.walkable(x, z, y) || !W.walkable(x + .8, z, y) || !W.walkable(x - .8, z, y) || !W.walkable(x, z + .8, y) || !W.walkable(x, z - .8, y)) return;
    if (army.structNear?.(u, x, z) || army.solidBlocked?.(u, x, z)) return;
    const i = n % 8 * 3; F[i] = x; F[i + 1] = y; F[i + 2] = z; this.firmN = n + 1;
  }

  // 通って来た跡を一m ごとに八つ（徒歩だけ・同じ入れ物を使い回す）
  noteTrail() {
    const u = this.u, T = this.osiTrail || (this.osiTrail = new Float64Array(24)), n = this.osiTrailN || 0, i = (n + 7) % 8 * 3;
    if (n && (u.pos.x - T[i]) * (u.pos.x - T[i]) + (u.pos.z - T[i + 2]) * (u.pos.z - T[i + 2]) < 1) return;
    const j = n % 8 * 3; T[j] = u.pos.x; T[j + 1] = u.pos.y; T[j + 2] = u.pos.z; this.osiTrailN = n + 1;
  }

  // 四方とも出られない時だけ：跡の新しい方から三m 内・塀や置き物を挟まない・そこからは歩き出せる所へ
  backToTrail() {
    const u = this.u, W = this.rt.world, army = this.rt.army, T = this.osiTrail, n = this.osiTrailN || 0, x0 = u.pos.x, y0 = u.pos.y, z0 = u.pos.z;
    const inside = army.solidBlocked?.(u, x0, z0);   // 置き物の当たりの内へ押し込まれている時は、どこへ出ても「またぐ」になる。自分が通って来た所なので見ない
    for (let j = 1; j <= Math.min(8, n); j++) {
      const i = (n - j) % 8 * 3, x = T[i], y = T[i + 1], z = T[i + 2], d = Math.hypot(x - x0, z - z0);
      if (d < .4 || d > 3 || y > y0 + 1 || y < y0 - 2 || Math.abs(groundAt(W, x, z, y) - y) > .3) continue;
      if (army.wallBetween(u.pos, -1, { x, y, z }, false) || !inside && army.solidCrossed?.(u, x0, z0, x, z) || army.solidBlocked?.(u, x, z)) continue;
      const wk = this._wkY;   // 自分の足で立った所なので、坂の刻み登り止め（SLOPE23）の覚えもその高さまでは許す
      if (wk != null && wk < y) this._wkY = y;
      u.pos.set(x, y, z);
      const shut = this.boxedIn();
      u.pos.set(x0, y0, z0);
      if (shut) { this._wkY = wk; continue; }
      this.glideTo(x, z); this.blockedWalkT = 0; this.vel.x = this.vel.z = 0;
      this.rt.trailBacks = (this.rt.trailBacks || 0) + 1;
      return true;
    }
    return false;
  }

  noteSlide(dt, blocked, walking) {
    if (!K1756O) return;
    const u = this.u, x = u.pos.x, y = u.pos.y, z = u.pos.z, A = this._ana || (this._ana = { x, z, t: 0, b: 0, H: new Float64Array(48), n: 0 });
    // 跡：しっかり歩けた所（noteFirm が今のコマで覚えた所）を二・五m ごとに
    if (this.firmN > 0) {
      const i = (this.firmN - 1) % 8 * 3, F = this.firm, j = (A.n - 1) % 16 * 3;
      if (!A.n || Math.hypot(F[i] - A.H[j], F[i + 2] - A.H[j + 2]) >= 2.5) { const k = A.n++ % 16 * 3; A.H[k] = F[i]; A.H[k + 1] = F[i + 1]; A.H[k + 2] = F[i + 2]; }
    }
    if (Math.hypot(x - A.x, z - A.z) > 5) { A.x = x; A.z = z; A.t = A.b = 0; }
    if (!walking) return;
    A.t += dt; if (blocked) A.b += dt;
    if (A.t < 20) return;
    const stuck = A.b > A.t * 0.4; A.t = A.b = 0;
    if (!stuck || this.fallFrom || u.climb) return;
    let best = -1, by = y + 2.5;
    for (let k = 0; k < Math.min(16, A.n); k++) { const h = A.H[k * 3 + 1]; if (h > by && Math.hypot(A.H[k * 3] - x, A.H[k * 3 + 2] - z) <= 16) { by = h; best = k * 3; } }
    if (best >= 0) this.fallFrom = { x: A.H[best], y: by, z: A.H[best + 2], t: this.rt.t - 15, lx: x, lz: z };
  }

  // 実際の歩き（canStep と当たり）で、十六の向きのどれへも一m 離れられないか
  boxedIn() {
    const u = this.u, W = this.rt.world, army = this.rt.army, ox = u.pos.x, oy = u.pos.y, oz = u.pos.z;
    const rv = riverMem(u), riverX = rv[0], riverZ = rv[1];
    let out = false;
    for (let k = 0; k < 16 && !out; k++) {
      const dx = Math.sin(k * Math.PI / 8) * .1, dz = Math.cos(k * Math.PI / 8) * .1;
      u.pos.set(ox, oy, oz);
      for (let j = 0; j < 20 && !out; j++) {
        const px = u.pos.x, py = u.pos.y, pz = u.pos.z;
        let x = px + dx, z = pz + dz;
        if (!this.canStep(px, pz, x, z, py)) {
          if (this.canStep(px, pz, x, pz, py)) z = pz; else if (this.canStep(px, pz, px, z, py)) x = px; else break;
        }
        u.pos.set(x, groundAt(W, x, z, py), z); army.collide(u, 0);
        if (!this.canStep(px, pz, u.pos.x, u.pos.z, py)) break;
        out = Math.hypot(u.pos.x - ox, u.pos.z - oz) >= 1;
      }
    }
    u.pos.set(ox, oy, oz); rv[0] = riverX; rv[1] = riverZ;
    return !out;
  }

  // 覚えた所のうち新しい方から、八m 内・今より〇・三五m より高くない・塀や柵や門を挟まない・間に一・二m より高い土が無い所へ滑らせて戻す
  backToFirm() {
    const u = this.u, W = this.rt.world, army = this.rt.army, F = this.firm, n = this.firmN || 0;
    if (!n && !(V1OSI && this.osiTrailN) || !this.boxedIn()) return false;
    const x0 = u.pos.x, y0 = u.pos.y, z0 = u.pos.z;
    next: for (let j = 1; j <= Math.min(8, n); j++) {
      const i = (n - j) % 8 * 3, x = F[i], y = F[i + 1], z = F[i + 2], d = Math.hypot(x - x0, z - z0);
      if (d < 1 || d > 8 || y > y0 + .35 || Math.abs(groundAt(W, x, z, y) - y) > .3 || !W.walkable(x, z, y)) continue;
      if (army.wallBetween(u.pos, -1, { x, y, z }, false) || army.solidCrossed?.(u, x0, z0, x, z) || army.structNear?.(u, x, z) || army.solidBlocked?.(u, x, z)) continue;
      for (let s = .4; s < d; s += .4) if (W.heightAt(x0 + (x - x0) * s / d, z0 + (z - z0) * s / d) > y0 + 1.2) continue next;
      this.glideTo(x, z); this.escGlide.max = 8.5; this.escGlide.left = .5;
      this.blockedWalkT = 0; this.vel.x = this.vel.z = 0;
      this.rt.firmBacks = (this.rt.firmBacks || 0) + 1;
      return true;
    }
    if (V1OSI && this.osiTrailN) return this.backToTrail();
    return false;
  }

  // 詰まりの逃げ・切岸の縁の滑り降りの行き先へ、跳ばさずに〇・二五秒で滑らせる（movePlayer の頭で一コマずつ進める）
  glideTo(x, z) { this.escGlide = { x, z, left: 0.25 }; }

  // 短い歩幅で当たりを解き、押し戻された向きの速度だけを落とす。壁に沿う分は残す。
  movePlayer(dt, vx, vz) {
    const u = this.u, W = this.rt.world, army = this.rt.army;
    const driveX = vx, driveZ = vz;
    const wanted = Math.hypot(vx, vz) * dt;
    if (dt <= 0 || u.climb) { u.vel.x = 0; u.vel.z = 0; return; }
    // ㋑の覚え：前のコマの終わりから一・五m より離れた（場面の移し・段の瞬間移動）・馬の上は捨てる
    if (u.mounted || Math.hypot(u.pos.x - this.lastX, u.pos.z - this.lastZ) > 1.5) this.firmN = this.osiTrailN = 0;
    if (this._ana && (u.mounted || Math.hypot(u.pos.x - this.lastX, u.pos.z - this.lastZ) > 6)) this._ana.n = 0;   // 押し戻し・滑り降りの小さな跳びでは跡を捨てない
    const G = this.escGlide;
    if (G) {
      const gx = G.x - u.pos.x, gz = G.z - u.pos.z;
      if (Math.hypot(gx, gz) > (G.max ?? 4) || dt >= 0.5) this.escGlide = null;   // 場面の移しなどで遠くへ移った時は追わない
      else {
        const k = Math.min(1, dt / Math.max(dt, G.left)), nx = u.pos.x + gx * k, nz = u.pos.z + gz * k;
        u.pos.set(nx, groundAt(W, nx, nz, u.pos.y), nz); G.left -= dt;
        if (k >= 1) this.escGlide = null;
        this.lastX = nx; this.lastZ = nz;
        u.vel.x = 0; u.vel.z = 0; return;
      }
    }
    if (W.def.playerVelocity) { const q = W.def.playerVelocity(this.rt, vx, vz); vx = q.x; vz = q.z; }
    // 歩こうとする向きへ先に道を譲ってもらう。敵と地形の当たりは保つ。
    //   11/7 共通（始まり・門・砦の前で主人公が味方の人垣に挟まって固まる）：全戦で味方の徒歩が肩を引く（def.yieldAlliedFoot: false で止める）
    if (!u.mounted && W.def.yieldAlliedFoot !== false && vx * vx + vz * vz > .01)
      army.makeHorseWay(u, Math.hypot(vx, vz), dt, Math.atan2(vx, vz));
    if (army.bodies) army.bodies(u, dt);
    const x0 = u.pos.x, z0 = u.pos.z;
    let slopeBlocked = false, solidBlocked = false;
    const count = Math.min(8, Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.2))), step = dt / count;
    for (let i = 0; i < count; i++) {
      const px = u.pos.x, pz = u.pos.z, py = u.pos.y;
      let x = px + vx * step, z = pz + vz * step;
      if (!this.canStep(px, pz, x, z, py)) {
        slopeBlocked = true;
        // 斜面の縁でも、通れる軸の分だけ進む。
        if (Math.abs(vx) >= Math.abs(vz) && this.canStep(px, pz, x, pz, py)) { z = pz; vz = 0; }
        else if (this.canStep(px, pz, px, z, py)) { x = px; vx = 0; }
        else if (this.canStep(px, pz, x, pz, py)) { z = pz; vz = 0; }
        else { x = px; z = pz; vx = 0; vz = 0; }
      }
      u.pos.x = x; u.pos.z = z;
      u.pos.y = groundAt(W, x, z, py);
      // 重なった当たりは順番に押し返すだけでは挟まる。動いた時だけ、最大四回まで解く。
      const last = HK && this.jamX === px && this.jamZ === pz ? 15 : 3;
      for (let j = 0; j <= last; j++) {
        const bx = u.pos.x, bz = u.pos.z;
        army.collide(u, step);
        const nx = u.pos.x - bx, nz = u.pos.z - bz, n2 = nx * nx + nz * nz;
        if (n2 < 1e-8) break;
        solidBlocked = true;
        const inward = vx * nx + vz * nz;
        if (inward < 0) { vx -= nx * inward / n2; vz -= nz * inward / n2; }
        if (j === last) { u.pos.x = px; u.pos.z = pz; u.pos.y = py; vx = 0; vz = 0; this.jamX = px; this.jamZ = pz; }
      }
      if (!this.canStep(px, pz, u.pos.x, u.pos.z, py)) { u.pos.x = px; u.pos.z = pz; u.pos.y = py; vx = 0; vz = 0; }
      u.pos.y = groundAt(W, u.pos.x, u.pos.z, py);
      const drop = py - u.pos.y;
      if (drop >= 4 && !u.climb) {
        const hurt = Math.min(u.maxHp, (drop - 3) * 8, fallFloorCap(u));
        u.hp = Math.max(0, u.hp - hurt); u.stagger = Math.max(u.stagger || 0, .8);
        this.lastHit = { t: this.rt.t, kind: 'fall' };
        // 落ちる前の足場を覚える（崖の下で詰んだら、ここへ引き上げる）
        { const vd = Math.hypot(vx, vz) || 1; this.fallFrom = { x: px - vx / vd * 1.6, z: pz - vz / vd * 1.6, y: py, t: this.rt.t, lx: u.pos.x, lz: u.pos.z }; }
        this.rt.hud.hurt(.5); this.rt.bark('高い所から落ちて傷を負った', true);
        sfx('hit', .9); sfx('umeki', .7);
        army.burst(u.pos.x, u.pos.y + .1, u.pos.z, 5, 'dust', 0, 0, u.pos.y);
        // 本人の重傷・討死は戦の側（playerDown）で決める。ここで討たれた事にすると、倒れたまま戦が終わらない
        if (u.hp <= 0) { u.hp = 0; break; }
      }
    }
    const water = W.def.water, lim = W.def.moveLim || 176;
    // 西の海や両岸のある水面では、陸にいる人まで東岸から押し戻さない。
    if (water && u.pos.x > water.x - 1 && u.pos.x < (water.x2 ?? Infinity) + 1) {
      u.pos.x = water.x2 != null && u.pos.x > (water.x + water.x2) / 2 ? water.x2 + 1 : water.x - 1;
    }
    u.pos.x = Math.max(-lim, Math.min(lim, u.pos.x)); u.pos.z = Math.max(-lim, Math.min(lim, u.pos.z));
    const bounds = W.def.playerBoundsAt?.(this.rt) || W.def.playerBounds;
    let atEdge = false;
    if (bounds) {
      const inset = bounds.pushBack || 0;
      const bx = u.pos.x, bz = u.pos.z;
      u.pos.x = Math.max(bounds.minX + inset, Math.min(bounds.maxX - inset, bx));
      u.pos.z = Math.max(bounds.minZ + inset, Math.min(bounds.maxZ - inset, bz));
      if (u.pos.x !== bx) { this.vel.x = 0; vx = 0; }
      if (u.pos.z !== bz) { this.vel.z = 0; vz = 0; }
      const edge = Math.min(u.pos.x - bounds.minX, bounds.maxX - u.pos.x, u.pos.z - bounds.minZ, bounds.maxZ - u.pos.z);
      atEdge = edge <= inset + 0.01;
      // K341⑤（kaito 10/23「字は一切使わない」）：端の字の知らせは出さない。戦場の外は右上の地図で暗く塗って絵で示す（hud_jk.js drawMap）
    }
    u.pos.y = groundAt(W, u.pos.x, u.pos.z, u.pos.y);
    // SLOPE23：歩ける所に立てば高さを覚え直す（崖の面の小さな緩い窪みで覚え直して刻み登りにならないよう、〇・八m 四方も歩ける時だけ）。
    //   場面の移しなどで一コマに三m 以上動いた時もそこで覚え直す（古い高さで縛らない）
    if (SLOPE23) {
      const px = u.pos.x, pz = u.pos.z, py = u.pos.y;
      if (this._wkY == null || Math.hypot(px - x0, pz - z0) > 3 || (W.walkable(px, pz, py) && W.walkable(px + .8, pz, py) && W.walkable(px - .8, pz, py) && W.walkable(px, pz + .8, py) && W.walkable(px, pz - .8, py))) this._wkY = py;
    }
    if (V1OSI && !u.mounted) this.noteTrail();
    // 道を塞ぐ物は残す。歩こうとして足が止まった時だけ、その戦の通り道を知らせる。
    // 柵へ押し続ける時は毎コマ速度が戻される。出足の短い歩幅も詰まりに数える。
    if (!atEdge && wanted > 0.00001 && Math.hypot(u.pos.x - x0, u.pos.z - z0) < wanted * 0.2) {
      this.blockedWalkT = (this.blockedWalkT || 0) + dt;
      if (W.def.blockedHint && this.blockedWalkT >= 0.7 && !(this.blockedHintT > this.rt.t)) {
        this.blockedHintT = this.rt.t + 8;
        const record = this.rt.blockedMove || (this.rt.blockedMove = {});
        record.x = u.pos.x; record.z = u.pos.z; record.t = this.rt.t;
        record.cause = solidBlocked ? '建物や柵' : slopeBlocked ? '急な斜面' : '兵の列';
        // 「〜で止まったら横へ進め」などの説明の字は出さない（五1。11/6 木津川で見つけた・全戦）。詰まった所の記録だけ残す
      }
    } else this.blockedWalkT = 0;
    // 11/19 K374 k365-cloud-50（司令塔：小谷 (14,-91) 中学生 bot。押し合いで京極丸の切岸の縁＝歩けない斜面へ押し出され、1.4m 先の下の道へ一歩も出せず固まった）：
    //   歩けない斜面の縁で二秒動けない時だけ、二m 内で一番近い「今より低い」歩ける所へ滑り降りる（高い側へは上がらない＝切岸の抜け道にしない）。
    //   壁・柵を挟む所と、四m 以上落ちる所へは降りない
    if (slopeBlocked && this.blockedWalkT >= 2 && !atEdge && !u.mounted && !W.walkable(u.pos.x, u.pos.z, u.pos.y)) this.slideOffEdge();
    if (W.def.blockedEscape && this.blockedWalkT >= (W.def.blockedEscapeAfter ?? 5) && wanted > 0 && !atEdge) {
      this.blockedWalkT = 0;
      this.escapeBlocked(driveX, driveZ);
      if (!this.escGlide && !u.mounted && (K0102FUCHI || !W.walkable(u.pos.x, u.pos.z, u.pos.y))) this.backToFirm?.();
    } else if (!W.def.blockedEscape && this.blockedWalkT >= 4 && wanted > 0 && !atEdge && !(this.escapeAt > this.rt.t)) {
      // 全戦：数秒動けない・地形に挟まったら、近くの歩ける所へ自動で戻す（kaito 11/3 BH）
      this.escapeAt = this.rt.t + 3;
      this.escapeBlocked(driveX, driveZ);
      if (!this.escGlide && !u.mounted && (K0102FUCHI || !W.walkable(u.pos.x, u.pos.z, u.pos.y))) this.backToFirm?.();
    }
    // 十秒動けない時は味方の列の先へ。ただし閉じた門・柵・切岸は一歩ずつ確かめて越さない。
    if (this.blockedWalkT >= 10 && wanted > 0 && !atEdge) {
      this.blockedWalkT = 0;
      const speed = Math.hypot(driveX, driveZ), fx = driveX / speed, fz = driveZ / speed;
      const way = this._columnWay || (this._columnWay = { ahead: 0 });
      way.ahead = 0; way.x = u.pos.x; way.z = u.pos.z; way.fx = fx; way.fz = fz; way.team = u.team;
      if (!way.visit) way.visit = (o) => {
        if (!o.alive || o.downed || o.woundOut || o.isPlayer || o.isStruct || o.team !== way.team || Math.abs(o.pos.y - u.pos.y) > 1.8) return;
        const dx = o.pos.x - way.x, dz = o.pos.z - way.z, ahead = dx * way.fx + dz * way.fz;
        if (ahead > -1 && ahead < 6 && Math.abs(dx * way.fz - dz * way.fx) < 1.6) way.ahead = Math.max(way.ahead, ahead + 1.3);
      };
      army.forNear(u.pos.x, u.pos.z, 7, way.visit);
      for (let d = 0; d < way.ahead; d += 0.2) {
        const px = u.pos.x, pz = u.pos.z, py = u.pos.y, x = px + fx * 0.2, z = pz + fz * 0.2;
        if (!this.canStep(px, pz, x, z, py)) break;
        u.pos.set(x, groundAt(W, x, z, py), z); army.collide(u, 0);
        if (Math.hypot(u.pos.x - x, u.pos.z - z) > 0.01) { u.pos.set(px, py, pz); break; }
      }
    }
    // 11/10 稲葉山の関所：当たりの「前の位置」（army.collide の _cpx）を、解き終えた今の足場に揃える。
    //   段差で一歩を戻した時や、戦の救いで本人を角へ寄せた（瞬間移動）後に、前の位置が塀の向こうに残ると、
    //   毎コマ「塀を越えた」と見なして足が戻され、平らな所で四方とも一歩も動けなくなった（木戸の上 4,-44 で二分半）。
    u._cpx = u.pos.x; u._cpz = u.pos.z;
    if (!u.mounted) { this.noteFirm?.(); this.noteSlide?.(dt, slopeBlocked, wanted > 0.00001); }   // K1756O の判じは noteSlide の頭へ（12/30 クラウドせ：t1225_hikkakari が movePlayer だけ切り出すので、ここで K1756O を読むと落ちた）
    this.lastX = u.pos.x; this.lastZ = u.pos.z;
    // 動き・足音・歩いた距離は入力ではなく実際の移動に合わせる。
    u.vel.x = (u.pos.x - x0) / dt; u.vel.z = (u.pos.z - z0) / dt;
    if (Math.hypot(u.vel.x, u.vel.z) < 0.05) { u.vel.x = 0; u.vel.z = 0; }
  }

  // 馬上の動き：並足・駆け足（Shift）・手綱を引く（Space）。向きは馬が少しずつ変える
  rideMove(dt, input, iz, mx, mz, ml) {
    const u = this.u, rt = this.rt, army = rt.army;
    const refused = horseThreatTick(army, u, dt, this);
    if (!this.mounted) return;
    // 自分の馬は止まる時に尻を沈めて反らない（kaito 11/11「止まると馬が立つ」。竿立ちはスペースの時だけ）
    { const H0 = (u.horse || this.horse)?.userData.horse; if (H0) H0.mine = true; }
    // スペース：馬がいななき、前足を上げる（BV kaito 11/6「前のように」）。立ち上がる間は止まる
    if ((input.pressed('Space') || input.pressed('HorseRein')) && this.mountT <= 0 && !(this.rearT > rt.t)) {
      const H = (u.horse || this.horse)?.userData.horse;
      // 短く（kaito 11/6 CA「のけぞって動けなくなるのはうるさい」）：一秒ほどで下り、止まるのは半秒だけ
      if (H) { this.rearT = rt.t + 1.1; H.rear = 1; H.rearQuick = true; sfx('neigh', 0.7); this.horseStopUntil = Math.max(this.horseStopUntil || 0, rt.t + 0.5); this.hspd *= 0.6; }
    }
    const locked = this.mountT > 0 || this.horseStopUntil > rt.t;
    // 息とは別に長い疲れを残す。実際に駆けた分だけ、移動後に数える。
    const tired = Math.max(0, (this.hfat || 0) - 0.15) / 0.85;
    if (tired > 0.55 && this.hspd > 9.5 && !(this.hfatWarnT > rt.t)) { this.hfatWarnT = rt.t + 25; rt.hud.flash(`${this.horseName}が疲れてきた（並足で休ませよ）`, 'dim'); }
    const exhausted = horseExhausted(this.horse?.userData.horse, this.hfat);
    if (this.running && iz > 0 && (exhausted || this.guard) && !(this.gallopTipT > rt.t)) {
      this.gallopTipT = rt.t + 8;
      rt.hud.flash(exhausted ? `馬が疲れ切った。止めて休ませると、あと${Math.max(5, Math.ceil(((this.hfat || 0) - 0.55) * 45))}秒ほどでまた駆ける` : '構えを解くと馬を駆けさせられる', 'dim');
    }
    // 息が切れた後は三割まで休む。一コマごとに駆け足へ戻って速度が揺れない。
    if (this.breath <= 5) this.breathRest = true;
    else if (this.breath >= this.maxBreath * 0.3) this.breathRest = false;
    if (this.running && iz > 0 && this.breathRest && !(this.breathTipT > rt.t)) {
      this.breathTipT = rt.t + 8;
      rt.hud.flash('馬の息が切れた。並足で休むと、また駆けられる', 'dim');
      sfx('snort', 0.9);
    }
    // 12/15 kaito「（馬は）スピードも出ないし」：前へ押し続ければ、速歩 → 駆歩（1.2秒）→ 襲歩（秒速15m・4.5秒ほど）へ伸びる。
    //   携帯の棒を倒し切る・W を押し続ける・どちらでも同じ。Shift・W 二度押し・携帯の走る印は駆歩から始まる
    const canPush = !exhausted && !this.breathRest && this.breath > 5 && iz >= 0.8 && !this.guard;
    this.pushT = canPush && !locked ? (this.pushT || 0) + dt : 0;
    const pushT = this.pushT + (this.running && canPush ? 1.4 : 0);
    const gallop = canPush && pushT >= 1.2;
    // 馬が傷つくほど足が鈍る（体力が半分を切ってから利いてくる）
    const hurtMul = this.horseMax ? Math.max(0.5, Math.min(1, this.horseHp / (this.horseMax * 0.5))) : 1;
    // kaito 12/12 D1〜D3：本物の馬の速さ。W＝速歩 14km/h（3.9m/s）、軽く倒す＝並足 6km/h（1.7m/s）、
    //   W 二回＝駆歩 30km/h（8.3m/s）から始まり、二秒駆け続けると襲歩（14m/s 前後）へ伸びる。走る足軽（5m/s）・歩く足軽とはっきり差が出る
    this.canterT = gallop && !locked ? (this.canterT || 0) + dt : 0;
    const runV = Math.min(16.5, 15 * (this.horseSpeed || 1)), cantV = 8.3 + Math.max(0, Math.min(1, (pushT - 2.4) / 2.1)) * (runV - 8.3);
    let target = locked ? 0 : iz > 0 ? (gallop && iz >= 0.8 ? cantV * (1 - 0.4 * tired) : isTouch && iz < 0.8 ? 1.7 + 2.2 * Math.max(0, (iz - 0.35) / 0.45) : 3.9) * hurtMul : iz < 0 ? -1.7 : ml > 0 ? 1.7 * hurtMul : 0;
    if (refused && target > 0) target = 0;
    if (exhausted && target > 5.4) target = 5.4;   // 疲れ切っても速足までは出る
    const travelSign = target < 0 ? -1 : 1;
    const tf = terrainFx(rt.world, u, u.pos.x, u.pos.z, uphillAt(rt.world, u.pos.x, u.pos.z, Math.sin(u.heading) * travelSign, Math.cos(u.heading) * travelSign));
    u.terrain = tf.tag; u._tdef = tf.def; u._tdefHigh = tf.defHigh;
    // 馬の足：並足 1.7・速歩 3.9・駆歩 8.3（走る足軽の 5.0 よりはっきり速い）・襲歩 14（本物は 12〜16m/s）。坂・川・森は下の補正で落ちる
    // 山・川・田の補正が重なっても、通れる地面では並足を残す。深みと切岸は canStep で止める。
    const groundSpeed = Math.max(0.35, tf.spd);
    this.rideGround = (this.rideGround ?? groundSpeed) + (groundSpeed - (this.rideGround ?? groundSpeed)) * Math.min(1, dt * 3);
    target *= this.rideGround;
    if (this.guard && target > 3) target = 3;
    // 怯えて止まっていても、横へ向けて危険から離れられる。乗り降りの間だけ向きを固定する。
    // kaito 12/12 関ヶ原 A4「自分は前を向いているのに馬が別の向き（槍は前・馬は左）」：止まって見回した後も、向きが 0.9 rad を超えてずれたら馬を前へ向け直す（全戦・?k1213a4=0 で前）
    if (!(this.mountT > 0) && (ml > 0 || this.lookIdle < 0.2 || (!/[?&]k1213a4=0(&|$)/.test(globalThis.location?.search || '') && Math.abs(angleDiff(u.heading, this.yaw)) > 0.9))) {
      // 11/12 kaito play5 の8「馬の操作性が悪い」：曲がる速さを段で切り替えず速さに沿ってなめらかに変え、
      // 首を振る速さ（角速度）に慣性を持たせる。向きが揃う手前で緩み、ぴたっと止まって揺れ戻さない
      const as = Math.abs(this.hspd), maxRate = (3.2 - 1.5 * Math.min(1, Math.max(0, (as - 3) / 10))) * Math.max(0.7, tf.turn);
      const d = angleDiff(u.heading, ml > 0 ? Math.atan2(iz < 0 ? -mx : mx, iz < 0 ? -mz : mz) : this.yaw);
      const want = Math.max(-maxRate, Math.min(maxRate, d * 5));
      this.hTurnV = (this.hTurnV || 0) + (want - (this.hTurnV || 0)) * (1 - Math.exp(-dt * 9));
      const step = this.hTurnV * dt;
      u.heading += Math.abs(step) > Math.abs(d) ? d : step;
    } else this.hTurnV = 0;
    // 駆けながら強く曲がる時は少し脚を緩める（外へ膨らまず、曲がり切れる）
    if (target > 7.4 && Math.abs(this.hTurnV || 0) > 1) target *= 1 - 0.18 * Math.min(1, (Math.abs(this.hTurnV) - 1) / 0.8);
    // 滑る前の勢いを別に覚える。実際の速さは息・蹄・攻撃へ渡し、壁の投影で次の一歩まで縮めない。
    if (!locked && !refused && Math.abs(this.hspd) > 0.05 && Math.sign(target) === Math.sign(this.rideDrive)) this.hspd = this.rideDrive;
    // 11/13 振動：駆ける馬の蹄（速いほど早い刻み。並足では震わせない）
    { const sp = Math.abs(this.hspd); if (sp > 7 && rt.game?.haptic && !(this.hoofT > rt.t)) { this.hoofT = rt.t + Math.max(0.28, 0.75 - sp * 0.025); rt.game.haptic('hoof', Math.min(1, (sp - 7) / 10)); } }
    const speeding = Math.abs(target) > Math.abs(this.hspd) && target * this.hspd >= 0;
    const acc = speeding ? 4.2 : 6;
    const hspd0 = this.hspd;
    { let dv = (target - this.hspd) * (1 - Math.exp(-dt * acc));
      // 12/15 重みのある加速：蹴り出しは強く、速くなるほど伸びがゆるむ（0→15m/s に約4.5秒。本物の競走馬の出だしに近い）
      if (speeding && !locked) dv = Math.sign(dv) * Math.min(Math.abs(dv), Math.max(2.4, 6 - 0.26 * Math.abs(this.hspd)) * dt);
      // 11/13 kaito play5 の8「滑らかに止まる」：手綱を引いた時の減速は秒に12m/s²までにする（駆け足 13m/s から約1.2秒・8mほどで止まる。
      //   前は 0.55 秒・1.8m で止まり、最大で 51m/s² の急な止まりだった）。乗り降り・竿立ち・怯えの止まりは今のまま速く止める
      const slowing = Math.abs(target) < Math.abs(this.hspd) && target * this.hspd >= 0;
      // 12/15 止まりにも重み：手を放しただけなら秒に 6m/s²（襲歩 15m/s から約2.5秒・19m）、手綱を引けば（後ろへ倒す）9m/s²
      this.hspd += slowing && !locked && !refused ? Math.sign(dv) * Math.min(Math.abs(dv), (iz < 0 ? 9 : 6) * dt) : dv; }
    // 手綱を引いたら、終わりの這うような惰性を残さず、きれいに止まる（指数の尻尾を一定の制動で切る）
    if (target === 0 && Math.abs(this.hspd) < 2.5) this.hspd = Math.sign(this.hspd) * Math.max(0, Math.abs(this.hspd) - 2.2 * dt);
    // 走り出しの溜め・止まる時の前のめり（カメラが使う。加速の度合いをならす。正＝蹴り出し、負＝手綱を引いた）
    if (dt > 0) this.surge = (this.surge || 0) + (Math.max(-12, Math.min(8, (this.hspd - hspd0) / dt)) - (this.surge || 0)) * Math.min(1, dt * 6);
    // 駆け出しに嘶く（しばらくは繰り返さない）
    if (hspd0 < 6 && this.hspd >= 6 && target > 9 && !((this.neighT ?? -99) + 14 > rt.t)) { this.neighT = rt.t; sfx('neigh', 0.55); }
    this.dodgeT = -1; this.iframe = 0;
    // 気力は馬上では並足の分だけ戻る
    this.staDelay -= dt;
    if (this.staDelay <= 0) this.sta = Math.min(this.maxSta, this.sta + (this.guard ? 8 : 30) * dt);   // J1：馬上の気力の戻りを速く（18→30）
    else if (!this.guard) this.sta = Math.min(this.maxSta, this.sta + 10 * dt);   // 馬上で斬り合う間も少しずつ戻る（kaito 11/6 BX）
    if (this.hspd > 4 && army.checkYari(u, this) && !this.mounted) return;
    if (!locked && !refused && ml > 0) army.makeHorseWay(u, target, dt);
    this.movePlayer(dt, Math.sin(u.heading) * this.hspd, Math.cos(u.heading) * this.hspd);
    const sp = Math.hypot(u.vel.x, u.vel.z);
    // 壁沿いに滑る速さを残す。向きへの投影を毎コマ掛けると、斜めの柵で減速し続ける。
    this.rideDrive = sp >= 0.05 ? this.hspd : 0;
    this.hspd = Math.sign(this.hspd) * Math.min(Math.abs(this.hspd), sp);
    if (sp < 0.05) { this.hspd = 0; this.strideHz = 0; }
    // 平地の全力走で約四分。坂や悪路では負担が増すが、並足・速歩は休息になる。
    // 坂で速度が落ちても全力走の負担を残し、壁で止まった時には休める。
    const exerting = sp > 0.5 && (this.hspd > 9.5 || (gallop && iz >= 0.8 && !locked && !refused));
    const effort = 1 + tf.tire * 0.6;
    // kaito 12/03 J1「馬に乗っている時の体力の戻りを早く・走らせ続けても息切れしにくく」：全力走の息は四分→六分、疲れの溜まりは1.5倍ゆっくり、戻りは倍速
    this.hfat = Math.max(0, Math.min(1, (this.hfat || 0) + dt * (exerting ? effort / 540 : sp > 2.5 ? -1 / 150 : sp > 0.5 ? -1 / 75 : -1 / 45)));
    if (exerting) { this.breath -= (100 / 360) * effort * dt; rt.tutMark('run'); }
    else this.breath = Math.min(this.maxBreath, this.breath + this.maxBreath / (sp > 2.5 ? 120 : sp > 0.5 ? 75 : 45) * (1 - 0.5 * tired) * dt);
    this.breath = Math.max(0, this.breath);
    // 馬の息が上がると、荒い鼻息が聞こえる（息が戻るほど間遠に）
    if (this.breath < this.maxBreath * 0.3) {
      this.snortT = (this.snortT || 0) - dt;
      if (this.snortT <= 0) { this.snortT = 1.4 + this.breath / this.maxBreath * 6 + Math.random() * 0.8; sfx('snort', 0.9 - this.breath / this.maxBreath); }
    }
    if (this.breath <= 5) this.breathRest = true;
    if (this.breath < this.maxBreath * 0.25 && sp > 7 && !(this.breathLowT > rt.t)) {
      this.breathLowT = rt.t + 8;
      rt.hud.flash('馬の息が残り少ない。並足で休ませる', 'dim');
      sfx('snort', 0.75);
    }
    u.moving = Math.min(0.5, sp / 12);
    u.dodging = false;
    u.u_dodging = this.iframe > 0;
    this.movedAcc += sp * dt;
    if (this.movedAcc > 6) rt.tutMark('move');
    rt.stats.dist += sp * dt;
    // 蹄の音は下の一完歩の拍子で鳴らす（歩く・速歩・駆ける）。土ぼこりは駆ける時だけ
    if (sp > 7 && rt.world.rainLevel < 0.3) { this.stepT -= dt; if (this.stepT <= 0) { this.stepT = 2.4; rt.world.puff(u.pos.x, u.pos.z, 4); } } else this.stepT = Math.max(this.stepT, 0.6);
    // 歩き方（並足・速歩・駆歩・襲歩）の一完歩の拍子。カメラの揺れと、駆ける時の重い蹄・鼻息・蹴り上げる土を同じ拍子で
    // kaito 12/12 D4：蹄の音は馬の脚の一完歩（humans_horse_animate の H.gph）に合わせる。馬が無い時だけ自前の拍子
    const HG = (u.horse || this.horse)?.userData?.horse;
    const hz = sp < 0.2 ? 0 : sp < 2.6 ? Math.min(1.1, sp / 1.7) : sp < 5.4 ? Math.min(1.6, sp / 2.6) : sp < 10.2 ? Math.min(2.1, sp / 3.8) : Math.min(2.5, sp / 6);
    this.strideHz = (this.strideHz || 0) + (hz - (this.strideHz || 0)) * Math.min(1, dt * 3);
    const ph0 = this.gaitPh || 0;
    if (HG && Number.isFinite(HG.gph)) { const f0 = ph0 - Math.floor(ph0); this.gaitPh = Math.floor(ph0) + HG.gph + (HG.gph < f0 ? 1 : 0); }
    else this.gaitPh = ph0 + dt * this.strideHz;
    if (sp > 0.4 && Math.floor(this.gaitPh) !== Math.floor(ph0)) {
      this.strideN = (this.strideN || 0) + 1;
      // 足並みに合わせた蹄（並足・速歩・駆歩・襲歩）と、馬具の鳴り。数えた音（__hoofLog）は確かめ用
      const gait = HG && HG.gaitK != null ? ['hoofWalk', 'hoofTrot', 'hoofCanter', 'hoofGallop'][HG.gaitK] : sp < 2.6 ? 'hoofWalk' : sp < 5.4 ? 'hoofTrot' : sp < 10.2 ? 'hoofCanter' : 'hoofGallop';
      const hv = gait === 'hoofWalk' ? 0.55 : gait === 'hoofTrot' ? 0.75 : gait === 'hoofCanter' ? 0.9 : 1;
      sfx(gait, hv);
      if (this.strideN % 2 === 0) sfx('tack', gait === 'hoofWalk' ? 0.5 : 0.8);
      if (gait === 'hoofWalk' && this.strideN % 7 === 0) sfx('snort', 0.2);
      if (window.__hoofLog) window.__hoofLog.push([gait, +sp.toFixed(1)]);
    }
    if (sp > 6 && Math.floor(this.gaitPh) !== Math.floor(ph0)) {
      const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
      // 駆けている間の息：一完歩ごとに強く吐く（息が上がるほど荒い）
      if (Math.floor(this.gaitPh) % 2 === 0) sfx('snort', 0.18 + 0.5 * (1 - this.breath / this.maxBreath));
      const wd = rt.world;
      if (wd.kick && !(wd.rainLevel > 0.6)) wd.kick(u.pos.x - fx * 0.9, u.pos.z - fz * 0.9, fx, fz, sp > 9 ? 3 : 2, sp);
    }
    // 駆けていれば、前の敵を蹴散らす（槍衾には止められる）
    if (sp > 6) {
      if (this.hspd > 4 && army.checkYari(u, this)) return;
      const loss = army.trample(u, this.hspd);
      if (loss < 1) {
        this.hspd *= loss; this.rideDrive *= loss; u.vel.x *= loss; u.vel.z *= loss;
        // 当たりの重さ：一瞬止まり、首が前へ振られ、視野が詰まる
        rt.game.hitstop = Math.min(0.06, Math.max(rt.game.hitstop || 0, 0.085));
        if (!reduceMotion() && !this.camFixed) { this.pitch -= 0.035; if (S.shake) this.fovKick = Math.min(this.fovKick || 0, -3.2); }
        this.addShake(0.2);
        sfx('hoofBeat', 1);
      }
      // 道が開く：馬の前（4m ほど）の兵は、ぶつかる前に左右へ身をかわして崩れる（味方も避ける。槍衾を組んだ敵は動かない）
      this.parT = (this.parT || 0) - dt;
      if (this.parT <= 0 && army.forNear) {
        this.parT = 0.15;
        const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
        this.rideYieldX = fx; this.rideYieldZ = fz; this.rideYieldSpeed = sp;
        army.forNear(u.pos.x + fx * 2.5, u.pos.z + fz * 2.5, 3, yieldToPlayerHorse, this);
      }
    }
    // 手綱で曲がる時は進む先を見る。自分で見回している間は視点を保つ。
    const steering = Math.abs(this.inX || 0) > 0.05;
    if ((steering || S.autoCam && !this.camFixed) && !this.lock && !this.aiming && !(this.draw > 0) && !this.radial && this.lookIdle > (steering ? 0.25 : 2.5) && sp > 1) {
      if (!reduceMotion()) this.yaw += angleDiff(this.yaw, u.heading) * Math.min(1, dt * (steering ? 4 : 1.5));
    }
  }

  // 崖から落ちて二十五秒、落ちた所から十二歩も出られず、任務の印へも近づけない：味方が手を貸して元の足場へ引き上げる
  cliffRescue(rt) {
    const F = this.fallFrom, u = this.u;
    if (!F || !u.alive || u.climb) return;
    const age = rt.t - F.t;
    if (age > 120 || Math.hypot(u.pos.x - F.lx, u.pos.z - F.lz) > 12) { this.fallFrom = null; return; }
    const g = rt.missionGuide;
    if (age < 25 || (g && g.stalled < 15) || rt.army.nearestEnemy(u, 6)) return;
    this.fallFrom = null;
    u.pos.x = F.x; u.pos.z = F.z; u.pos.y = groundAt(rt.world, F.x, F.z, F.y);
    u.vel.x = u.vel.z = 0; this.hspd = 0;
    this.rt.hud.hurt?.(0.2);
    rt.bark(this.mounted ? '味方が手綱を引き、崖の上の道へ馬を戻した' : '味方が槍の柄を差し出し、崖の上の道へ引き上げた', true);
  }

  // 落馬：馬が倒れる・逃げる
  fall() {
    const rt = this.rt, u = this.u;
    if (!this.mounted) return;
    if (rt.game?.haptic) rt.game.haptic('fall', 1);   // 11/13 振動：落馬は大きく長く
    this.cancelAttack();
    this.guardOn = this.guard = this.aiming = u.guard = false;
    if (this.horseHp <= 0 && this.mounted) {
      const h = this.horse, H = h && h.userData.horse;
      rt.army.setMounted(u, false);
      if (h) {
        if (h.parent) h.parent.remove(h);
        // 11/8 critic60 関ヶ原（一8「倒れた馬の大きな体が画面の手前をふさぐ」）：亡骸は主の横へ一間ずらして寝かせ、肩越しの目の前に置かない
        h.position.copy(u.pos); h.position.x += Math.cos(u.heading) * 1.8; h.position.z -= Math.sin(u.heading) * 1.8;
        h.rotation.set(0, u.heading, 0); rt.scene.add(h);
        if (H) { H.dead = true; H.deadT = 0; }
        (rt.army.fallenHorses || (rt.army.fallenHorses = [])).push({ h, t: 0 });
      }
      this.mounted = false; this.horse = null; this.loose = null; this.hspd = 0; this.mountT = 0;
      this.knockT = 2; this.guardBroken = 1;
      u.hp = Math.max(0, u.hp - Math.min(u.maxHp * 0.2, fallFloorCap(u)));
      rt.bark(`落馬！　${this.horseName}が倒れた`, true);
      return;
    }
    this.mountT = 0;   // 乗った直後でも確実に降ろす（toggleMount の mountT>0 ガードに阻まれない）
    this.toggleMount(true);
    if (!this.loose) return;   // 乗り役でない等で降りられなかった時は何もしない
    const L = this.loose;
    // 怯えて逃げた馬は、決まった時刻に主の所へ戻らない。落馬の傷でも命を落とす。
    L.mode = 'flee';
    this.iframe = 0; this.guardBroken = 1.0; this.knockT = 2;
    u.hp = Math.max(0, u.hp - Math.min(u.maxHp * 0.15, fallFloorCap(u)));
    this.addShake(0.35);
    sfx('neigh', 1);
    rt.bark(`落馬！　${this.horseName}が逃げた`, true);
    // 近く（30m）に主を失った空馬がいれば、乗り換えられる事を知らせる
    const LH = rt.army.looseHorses;
    if (LH && LH.some((o) => o.from && !o.kept && this.horseAlive(o) && Math.hypot(o.h.position.x - u.pos.x, o.h.position.z - u.pos.z) < 30)) {
      rt.after(2.2, () => { if (!this.mounted && u.alive) rt.bark(`近くに空馬がいる。寄って${isTouch ? '「取る」の丸' : K('use')}を長押しすれば乗り換えられる`); });
    }
  }

  updateLoose(dt) {
    const L = this.loose;
    if (!L || (L.mode === 'fled' && !this.horse?.parent)) return;
    const rt = this.rt, u = this.u;
    if (horseLooseDanger(rt.army, this.horse, rt.t) && L.mode !== 'fled') {
      L.mode = 'flee';
    }
    this.hfat = Math.max(0, Math.min(1, (this.hfat || 0) + dt * (L.spd > 6 ? 1 / 540 : L.spd > 2.5 ? -1 / 150 : L.spd > 0.5 ? -1 / 75 : -1 / 45)));
    // 降りて休ませた馬も息を戻す。呼び寄せて歩く間も回復する。
    this.breath = Math.max(0, Math.min(this.maxBreath, this.breath + dt * (L.spd > 6 ? -100 / 360 : this.maxBreath / (L.spd > 2.5 ? 120 : L.spd > 0.5 ? 75 : 45) * (1 - 0.5 * (this.hfat || 0)))));
    let want = null, speed = 0;
    if (L.mode === 'come') {
      const d = Math.hypot(u.pos.x - L.x, u.pos.z - L.z);
      if (this.horse?.userData.horse?.fear > 0.5 || d > 15 || !this.horseReachable(this.horse.position)) L.mode = 'wait';
      if (d > 2.4) { want = Math.atan2(u.pos.x - L.x, u.pos.z - L.z); speed = L.mode === 'come' ? 2.2 : 0; } else L.mode = 'wait';
    } else if (L.mode === 'flee') {
      // 降りた自分の馬は遠くへ走り去らない：驚いても数歩だけ離れ、すぐ落ち着いてその場で待つ（kaito 11/3 AW 8）
      want = L.heading; speed = 4.5;
      L.fleeT = (L.fleeT || 0) + dt;
      if (L.fleeT > 1.2 && !horseLooseDanger(rt.army, this.horse, rt.t)) { L.mode = 'wait'; L.fleeT = 0; }
      else if (L.fleeT > 4) { L.mode = 'wait'; L.fleeT = 0; }   // 怯えが収まれば止まる（寄れば乗り直せる）
    } else if (L.mode === 'follow') {
      // 11/6 共通（馬・乗り手）：降りた自分の馬は消さず、主の後ろ（敵と逆の側）十m ほどを歩いて付いて来る（口取りが曳く心）。
      //   寄れば今までどおり乗り直せる。戦の真ん中に突っ立たず、どこへ行ったか分からなくもならない。
      //   11/13 クラウドか（K105・K112「主のいない馬」）：敵と逆の側はカメラの側と重なり、馬が画の半分を占めた。
      //   付ける所はカメラの後ろ（向きの逆へカメラの間合い＋六m）の、敵から遠い脇四m にする。振り返れば見える。
      const f = rt.army.nearestEnemy?.(u, 60);
      const yaw = rt.player?.yaw ?? u.heading, fx = Math.sin(yaw), fz = Math.cos(yaw);
      if (!(L.sideT > rt.t)) {
        L.sideT = rt.t + 4;
        const ex = f ? f.pos.x - u.pos.x : 0, ez = f ? f.pos.z - u.pos.z : 0;
        const r = -fz * ex + fx * ez;   // 右（-cos, sin）の向きへの敵の寄り。cos(yaw)=fz・sin(yaw)=fx
        L.side = f && Math.abs(r) > 2 ? (r > 0 ? -1 : 1) : (L.side || 1);
      }
      const back = (rt.player?.camDist || 5) + 6, sx = -fz * L.side * 4, sz = fx * L.side * 4;
      const tx = u.pos.x - fx * back + sx, tz = u.pos.z - fz * back + sz;
      const d = Math.hypot(tx - L.x, tz - L.z);
      if (d > 2.5) { want = Math.atan2(tx - L.x, tz - L.z); speed = d > 25 ? 7 : d > 8 ? 4.2 : 2.2; }
      if (!u.alive) { L.mode = 'back'; L.backT = 0; }
    } else if (L.mode === 'back') {
      // 11/6 共通（BL7）：主の離れた馬は戦の中に突っ立たない。敵から遠ざかる向きへ歩いて下がり、見えない所まで行けば消える
      const f = rt.army.nearestEnemy?.(u, 120);
      want = f ? Math.atan2(L.x - f.pos.x, L.z - f.pos.z) : L.heading;
      speed = 2.6;
      if (Math.hypot(u.pos.x - L.x, u.pos.z - L.z) > 70 || (L.backT = (L.backT || 0) + dt) > 40) { L.mode = 'fled'; this.horse.visible = false; rt.scene.remove(this.horse); return; }
    }
    if (L.mode === 'wait' || L.mode === 'flee') {
      // 主が二十m より離れて八秒、または討たれた時は下がらせる（寄れば今までどおり乗り直せる間は待つ）
      const far = !u.alive || Math.hypot(u.pos.x - L.x, u.pos.z - L.z) > 20;
      L.farT = far ? (L.farT || 0) + dt : 0;
      if (L.farT > (u.alive ? 8 : 1.5)) { L.mode = u.alive ? 'follow' : 'back'; L.backT = 0; L.farT = 0; }
    }
    if (horseExhausted(this.horse?.userData.horse, this.hfat)) speed = Math.min(speed, 2.2);
    speed *= this.horseMax ? Math.max(0.3, Math.min(1, this.horseHp / (this.horseMax * 0.6))) : 1;
    if (want !== null) L.heading += angleDiff(L.heading, want) * Math.min(1, dt * 4);
    L.spd += (speed - L.spd) * Math.min(1, dt * 2.5);
    L.h = this.horse;
    horseLooseMove(rt.army, L, dt);
    L.x = this.horse.position.x; L.z = this.horse.position.z;
    { const lim = rt.world.def.moveLim || 176; L.x = Math.max(-lim, Math.min(lim, L.x)); L.z = Math.max(-lim, Math.min(lim, L.z)); }
    this.horse.position.set(L.x, groundAt(rt.world, L.x, L.z, this.horse.position.y), L.z);
    this.horse.rotation.y = L.heading;
    animateHorse(this.horse, dt, L.spd);
  }

  // ---------------- 戦利の馬（討たれた騎馬武者の空馬を捕らえて乗る） ----------------
  // 今の馬の中身をまとめる・戻す（自分の馬と戦利の馬を乗り換えるため）
  packHorse() {
    return { horse: this.horse, name: this.horseName, speed: this.horseSpeed, max: this.horseMax, hp: this.horseHp, maxBreath: this.maxBreath, breath: this.breath, hfat: this.hfat || 0, yariResist: this.yariResist, warned: this.horseWarned, spoil: this.spoil || null };
  }
  rememberHorseCondition() {
    if (!this.ownedHorse || this.G.practice || this.rt.def.dojo) return;
    let s = this.horse === this.ownedHorse ? this.packHorse() : this.ownedLast;
    for (const o of this.rt.army.looseHorses || []) if (o.h === this.ownedHorse && o.stats) { s = o.stats; break; }
    if (!s) return;
    this.G.horse = this.G.horse || { id: 'tsukikage', bond: 0 };
    this.G.horse.condition = { health: Math.max(0, Math.min(1, s.hp / s.max)), fatigue: Math.max(0, Math.min(1, s.hfat || 0)) };
  }
  unpackHorse(s) {
    this.horse = s.horse; this.horseName = s.name; this.horseSpeed = s.speed; this.horseMax = s.max; this.horseHp = s.hp;
    this.hfat = s.hfat || 0; this.breathRest = false; this.rideGround = undefined; this.rideDrive = 0;
    this.maxBreath = s.maxBreath; this.breath = s.breath; this.yariResist = s.yariResist; this.horseWarned = s.warned; this.spoil = s.spoil;
  }

  // 徒歩の時、近くの空馬に「取る」の札を出す。E 長押し（R でも）で手綱を取って乗る
  horseAlive(o) {
    return !!o?.h?.parent && !o.h.userData.horse?.dead && (o.stats?.hp ?? o.from?.hp ?? 0) > 0;
  }

  horseCatchDuration(o) {
    const dx = this.u.pos.x - o.h.position.x, dz = this.u.pos.z - o.h.position.z;
    const behind = (Math.sin(o.heading) * dx + Math.cos(o.heading) * dz) / (Math.hypot(dx, dz) || 1) < -0.45;
    return o.calm || (behind && Math.hypot(this.u.vel.x, this.u.vel.z) < 4.2) ? 1 : 1.5;
  }

  updateTake(dt) {
    const rt = this.rt, u = this.u, L = rt.army.looseHorses;
    // 本陣の替え馬（一戦に一度。11/9 kaito 13）
    if (!this.spareDone && rt.t > 4) { this.spareDone = true; if (this.canRide) { try { spareHorses(rt); } catch (e) { console.warn('替え馬を置けませんでした', e); } } }
    // youken H3（kaito 12/03 長篠・武田側「死んだ味方の馬に R で乗ろうとしても乗れない」）：①初めの bd が 3.4 で、落ち着いた馬の 5m の手綱が一度も効かなかった
    //   ②三・四m より外の空馬は R で「身分が無い」と出て乗れなかった。十五m 内の味方の空馬・落ち着いた馬は R で呼び寄せる（callO・army_fx の callT）
    let best = null, bd = 5, call = null, cd = 15;
    if (!this.mounted && u.alive && L) {
      for (const o of L) {
        if (this.mayRide === false && (!o.lord || this.footOnly)) continue;   // K433：討った敵将の馬だけは身分を問わず乗れる
        if (!o.from || !this.horseAlive(o) || Math.abs(o.h.position.y - u.pos.y) > (o.callT > rt.army.time ? 1.5 : MOUNT1 ? 1.25 : 0.9)) continue;
        const d = Math.hypot(o.h.position.x - u.pos.x, o.h.position.z - u.pos.z);
        if (d < cd && !o.kept && (o.tame || o.calm || o.lord || o.from.team === u.team)) { cd = d; call = o; }
        // 11/9 kaito 13「討った敵将の馬に R で乗りにくい」：落ち着いた馬（討った将の馬・繋いだ馬・置いた馬）は 5m から手綱を取れる
        const reach = o.calm || o.tame || o.kept ? 5 : MOUNT1 ? 4.6 : 3.4;   // 12/08：荒れた空馬も四・六m から（R 一度で乗る）
        if (d < Math.min(bd, reach) && this.horseReachable(o.h.position)) { bd = d; best = o; }
      }
    }
    // 主を失った空馬が近く（15m）にいる事を、一戦に一度だけ知らせる（捕らえて乗れる事が分かるように）
    if (!this.looseNoted && !this.mounted && u.alive && L && this.mayRide !== false && L.some((o) => o.from && !o.kept && this.horseAlive(o) && Math.hypot(o.h.position.x - u.pos.x, o.h.position.z - u.pos.z) < 15)) {
      this.looseNoted = true;
      // 操作の説明の字は出さない（五1。乗れる事は馬のそばの行いの札で分かる。11/6 刀根坂の頼み・共通の係）
    }
    this.callO = best ? null : call;
    if (best !== this.takeO) {
      rt.uninteract('horse-take');
      rt.unmark('horse-loose');
      this.takeO = best;
      // 空馬の頭上に印（谷の影・煙で見えない馬を見つけられる。B109）
      if (best && !best.kept && !this.mounted) { const hp0 = best.h.position; rt.marker('horse-loose', () => ({ x: hp0.x, z: hp0.z }), '空馬', { h: 2.4 }); }
      if (best) {
        const o = best, f = o.from;
        const label = o.kept ? `馬に乗る（${o.stats.name}）` : `馬を捕らえて乗る（${f.name ? f.name + 'の馬' : f.house ? f.house + 'の馬' : '空馬'}）`;
        rt.addInteract('horse-take', () => (o.h.parent ? o.h.position : null), label, () => this.takeHorse(o), { r: 3.2, hold: o.kept ? 0 : o.calm ? 1 : 1.5, prio: 0.6 });   // 首より先に「乗る」を出す（T）
      }
    }
    const o = best;
    if (o && !o.kept) {
      // 落ち着いて止まった馬や、後ろから静かに寄った時は早く捕らえられる（1秒）。そうでなければ1.5秒
      const dx = u.pos.x - o.h.position.x, dz = u.pos.z - o.h.position.z, d = Math.hypot(dx, dz) || 1;
      const easy = this.horseCatchDuration(o) === 1;
      const it = rt.interacts.find((i) => i.id === 'horse-take');
      if (it && rt.holdId !== 'horse-take') it.hold = easy ? 1.0 : 1.5;
      // 手綱を取っている間は、馬がこちらを向いて首を振り、逃げない
      if (rt.holdId === 'horse-take') { o.held = 0.25; u.heading += angleDiff(u.heading, Math.atan2(-dx, -dz)) * Math.min(1, dt * 6); }
    }
    // 馬のすぐそばへ寄れば、字の案内なしで乗る（落とされた後の乗り直し）
    // 11/22 クラウド河田の持ち主（K582 携帯 act bot ★★「乗れなかった」6回・河田・樫井・佐和山）：knockT は一度も倒されていない間は未定（undefined）で、
    //   `undefined <= 0` が偽のため、空馬の一・三m 横に立っても寄れば乗るが一度も効かなかった（描かずの足跡：距1.3・届く・敵無し・手綱取り0）。未定は0と見る
    // 12/11 kaito_play_1211 の9「馬に近いだけで乗ってしまう」：寄っただけでは乗らない。乗るのは「乗る」の丸（R）を押した時だけ（?k1211_9=0 で前）
    if (K1211_9AUTO && !this.mounted && !this.catching && u.alive && !u.climb && !rt.over && this.mountT <= 0 && !(this.knockT > 0) && !(this.staggerT > 0) && rt.t > (this.autoMountAt || 0)) {
      const Lh = this.loose;
      if (Lh && this.horse?.userData.horse?.dead) { this.loose = null; this.horse = null; }
      // 11/8 critic60 賤ヶ岳（一3・AW8）：主の後ろを付いて来る馬（follow）にも寄れば乗り直す（前は待つ・来る時だけで、落馬の後ずっと徒歩だった）
      if (Lh && this.canRide && (Lh.mode === 'wait' || Lh.mode === 'come' || Lh.mode === 'follow') && Math.hypot(Lh.x - u.pos.x, Lh.z - u.pos.z) < 2.2 && this.horseReachable(this.horse.position)) this.toggleMount();
      else if (best && (this.canRide || best.lord && !this.footOnly || this.mayRide !== false) && Math.hypot(best.h.position.x - u.pos.x, best.h.position.z - u.pos.z) < 1.8) { this.autoMountAt = rt.t + 1; this.toggleMount(); }
    }
    // R で始めた手綱取り（タッチの「乗る」も同じ）
    const c = this.catching;
    if (c) {
      const q = c.o.h.position;
      if (this.mounted || !u.alive || u.climb || this.knockT > 0 || this.staggerT > 0 || !this.horseAlive(c.o) || !this.horseReachable(q) || Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > (c.o.calm || c.o.tame || c.o.kept ? 5.2 : 3.4)) {
        this.catching = null;
        // 11/21 クラウド 関ヶ原の持ち主：act bot の「馬に乗れなかった★★」の訳を報告に残す（playbot の act-mountfail）
        this.catchWhy = `${!this.horseAlive(c.o) ? '馬死' : u.climb ? '登り' : this.knockT > 0 || this.staggerT > 0 ? '打たれ' : !this.horseReachable(q) ? '届かず' : '離れ'}${Math.hypot(q.x - u.pos.x, q.z - u.pos.z).toFixed(1)}m・${c.t.toFixed(1)}/${c.dur}秒${c.o.lord ? '・将の馬' : ''}${c.o.calm ? '・静' : ''}`;
        if (u.alive && !this.mounted && !rt.over) {
          const why = !this.horseAlive(c.o) ? '馬がいなくなった。別の空馬を探す'
            : u.climb ? '登っている間は乗れない。地面へ降りて馬の横へ寄る'
            : this.knockT > 0 || this.staggerT > 0 ? '打たれて手綱を放した。敵から離れて、馬の横で取り直す'
            : !this.horseReachable(q) ? '馬の横へ回り、同じ高さで手綱を取る'
            : '馬から離れて手綱を放した。そばで足を止めて取り直す';
          rt.hud.flash(why, 'dim');
        }
      }
      else {
        c.t += dt; c.o.held = 0.25;
        u.heading += angleDiff(u.heading, Math.atan2(q.x - u.pos.x, q.z - u.pos.z)) * Math.min(1, dt * 6);
        if (c.t >= c.dur) { this.catching = null; this.takeHorse(c.o); }
      }
    }
  }

  // 床の層（floors.js）：すぐそばの梯子に「登る」の札を出す。E 長押しで登り始める（docs/castle-design.md 4-2）
  updateLadderUse(dt) {
    const rt = this.rt, u = this.u;
    const l = (!this.mounted && u.alive && !u.climb) ? ladderNear(u.pos.x, u.pos.z, 1.6, u.pos.y) : null;
    // 同じ梯子の札は残す。真偽値と梯子を比べると毎コマ札を作り直してしまう。
    const ok = l && ladderAlive(l) && (l.team == null || l.team === u.team) ? l : null;
    if (ok !== this.ladderO) {
      rt.uninteract('ladder-climb');
      this.ladderO = ok ? l : null;
      if (ok) rt.addInteract('ladder-climb', () => (ladderAlive(l) ? { x: l.x, z: l.z } : null), `${l.name || '梯子'}を登る`, () => startClimb(u, l), { r: 1.8, hold: 0.4 });
    }
    // 11/17 kaito K361⑥「櫓に一度登ると E や R で降りられずスタック」：上の床では梯子を下の段の高さで探していたので見つからず、降りる札が出なかった。
    //   上の床にいる時は、梯子の上端（y1）が足もとの高さに近い梯子を三歩の内で探し、E 長押しか R で梯子の下へ降りる（全戦の櫓・塀の梯子に共通）。
    let top = null;
    if (!ok && !this.mounted && u.alive && !u.climb && u.pos.y - groundAt(rt.world, u.pos.x, u.pos.z, -99) > 1.6) {
      let bd = 3;
      for (const q of FL.ladders) {
        if (q.y1 == null || Math.abs(u.pos.y - q.y1) > 1.6 || !ladderAlive(q) || (q.team != null && q.team !== u.team)) continue;
        const d = Math.hypot(u.pos.x - q.x, u.pos.z - q.z);
        if (d < bd) { bd = d; top = q; }
      }
      // 12/07 kaito（天王寺の物見櫓「降りられないし」）：櫓の床の奥（梯子の口から三m 超）にいても、同じ床の梯子（十二m 内・高さ三m 内）を降りる口を出す。?ldfar=0 で前
      if (!top && !/[?&]ldfar=0/.test(globalThis.location?.search || '')) {
        bd = 12;
        for (const q of FL.ladders) {
          if (q.y1 == null || Math.abs(u.pos.y - q.y1) > 3 || !ladderAlive(q) || (q.team != null && q.team !== u.team)) continue;
          const d = Math.hypot(u.pos.x - q.x, u.pos.z - q.z);
          if (d < bd) { bd = d; top = q; }
        }
      }
    }
    // 12/04 K361⑥：櫓の上にいる印（足もとが地面より1.6m 以上高く、上端が足の高さに近い梯子が四歩内）。窓から撃つ筒先の当たりを外す（army_ranged.js fireGun）
    u._towerTop = !!top || (!this.mounted && u.alive && !u.climb && u.pos.y - groundAt(rt.world, u.pos.x, u.pos.z, -99) > 1.6 && FL.ladders.some((q) => q.y1 != null && Math.abs(u.pos.y - q.y1) < 1.6 && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 4));
    if (top !== this.ladderDownO) {
      rt.uninteract('ladder-down');
      this.ladderDownO = top;
      // 12/31 K1756M1（kaito 12/07「降りられないし」の残り）：札の場所が梯子の足もと（口から二m 余り外）だったので、櫓の上のどこに立っても「石を落とす」の札の方が近く、
      //   指の端末では「降りる」が一度も出なかった（墨俣で 1,049 秒まで降りられず）。札は梯子の口に置く。?m1oriru=0 で前
      if (top) rt.addInteract('ladder-down', () => (ladderAlive(top) ? M1ORIRU && top.topX != null ? { x: top.topX, z: top.topZ } : { x: top.x, z: top.z } : null), `${top.name || '梯子'}を降りる`, () => this.ladderDown(top), { r: 3, hold: 0.3 });
    }
  }
  // 梯子の下の足もとへ降りる（登りの逆。梯子の向きの外側へ半歩離して立つ）
  ladderDown(l) {
    const rt = this.rt, u = this.u;
    if (!l || u.climb || !u.alive) return false;
    const r = l.rot || 0, x = l.x - Math.sin(r) * 0.8, z = l.z - Math.cos(r) * 0.8;
    const y = groundAt(rt.world, x, z, l.y0 ?? -99);
    u.pos.set(x, y, z); u.vel.x = u.vel.z = 0; u._cpx = undefined;   // K361 12/05：上の位置を残すと降りた一歩目で櫓の上へ引き戻した
    if (u.mesh) u.mesh.position.copy(u.pos);
    rt.uninteract('ladder-down'); this.ladderDownO = null;
    sfx('wood', 0.6);
    return true;
  }

  // 空馬に乗る。元の馬具・速さ・体力のまま。自分の馬（や前の戦利の馬）はその場に置いておく
  takeHorse(o) {
    const rt = this.rt, u = this.u, army = rt.army;
    if (!o || this.mounted || (this.mayRide === false && (!o.lord || this.footOnly)) || !this.horseAlive(o) || !u.alive || rt.over || u.climb ||
        Math.hypot(o.h.position.x - u.pos.x, o.h.position.z - u.pos.z) > (o.calm || o.tame || o.kept ? 5.2 : MOUNT1 ? 4.8 : 3.4) ||
        !this.horseReachable(o.h.position)) {
      if (o && !this.mounted) rt.hud.flash('馬の横へ回る。同じ高さで手綱を取る', 'dim');
      return;
    }
    this.cancelAttack();
    // K582 11/28 クラウド b_osaka 持ち主：乗った後も空馬の印（horse-loose）が残り、乗った馬は本人の下で (0,0) を指して柵の前に「空馬」が立ち続けた（真田丸⑦の退き走りの bot もそこへ走った）。乗る時に印も外す
    rt.uninteract('horse-take'); rt.unmark('horse-loose'); this.takeO = null; this.catching = null;
    if (this.horse === this.ownedHorse) this.ownedLast = this.packHorse();
    const LH = army.looseHorses;
    const i = LH.indexOf(o);
    if (i >= 0) LH.splice(i, 1);
    if (o.h?.userData.horse) o.h.userData.horse.loose = false;
    // 今の馬を置く：待っている馬は空馬の列に入れて、また乗れるようにする。逃げ去った戦利の馬は消す
    if (this.horse && this.loose) {
      const L = this.loose;
      if (L.mode !== 'fled' && L.mode !== 'flee') {
        LH.push({ h: this.horse, heading: L.heading, spd: 0, t: 99, kept: true, mine: true, calm: true, stats: this.packHorse(), from: { team: u.team, house: '', name: '' } });
        this.horse.visible = true;
      } else if (this.spoil) rt.scene.remove(this.horse);
    }
    this.loose = null;
    let first = false;
    if (o.stats) this.unpackHorse(o.stats);
    else {
      const f = o.from;
      const who = f.name || (f.house ? `${f.house}の騎馬武者` : '騎馬武者');
      this.unpackHorse({ horse: o.h, name: f.team !== u.team ? '分捕り馬' : '借り馬', speed: f.speed, max: f.maxHp || f.hp, hp: f.hp, hfat: f.hfat || 0, maxBreath: 100, breath: 70, yariResist: 1, warned: false, spoil: { who, team: f.team } });
      first = true;
    }
    this.canRide = true;
    // 乗る（手綱を取った馬の横から鞍へ）
    rt.scene.remove(this.horse);
    this.horse.visible = true;
    u.heading = o.heading;
    u.pos.x = o.h.position.x; u.pos.z = o.h.position.z;
    army.setMounted(u, true, this.horse);
    this.mounted = true; this.mountT = 0.5; this.hspd = 0;
    sfx('snort', 0.7);   // 乗ると馬が鼻を鳴らす
    sfx('neigh', 0.8);
    if (first) {
      const S = this.spoil;
      if (S.team !== u.team && !this.spoilAwarded) {
        // 敵の馬を分捕った（戦功は一戦に一度。戦の終わりの戦功の表に載る）
        this.spoilAwarded = true;
        rt.award((t) => t.side.push(`${S.who}の馬を分捕った`), `${S.who}の馬を分捕った`, u.pos);
      } else rt.hud.flash(S.team !== u.team ? `${S.who}の馬に乗った` : '味方の空馬に乗った', 'dim');
      rt.hint('ride');
    }
  }
}
