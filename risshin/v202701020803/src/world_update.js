import { isNoRender, NO_STREAMS, distToPolyline } from './world_common.js';
import { WIND, WIND_STATE, GUST, SUN_AXIS, BOLT_COL, WET, TIME, PUSH_P } from './world_weather.js';
import { ARMY_MOTION, SHIMMER } from './world_army_shader.js';
import { S as SETTINGS, MEM_TIGHT } from './settings.js';
const TIGHT_TOUCH = typeof navigator === 'undefined' || navigator.maxTouchPoints > 1 || /iPhone|iPad|iPod|Android|Mobile/.test(navigator.userAgent || '');   // 12/16：霧を寄せるのは携帯・タブレットだけ
import * as THREE from 'three';
import { FLAT } from './flat_rule.js';
import { kisetsuTick } from './k1895_kisetsu.js';
import { trimGeneratedTex } from './generated_tex.js';
import { FLAME_MAT, FLAME_U } from './world_fire.js';
import { setScene } from './audio.js';
// 12/17 20 UTC クラウドわ（重さ全戦共通・稲葉山〔実機 Safari 10.6fps〕の一コマ directionalShadowMatrix 約 70〜80 回）：影の箱が本人の足もとへ
//   毎コマ少しずつ寄るので影の行列が毎コマ替わり、three が全部の照る描き方へ送り直していた。箱の位置を光の目の升（影の的の八画素）に揃える
//   →止まって戦う間は行列が替わらず送りを飛ばせる（main.js の同じ値の飛ばし）。升は的の画素に揃うので、歩く時の影の縁のちらつきも出ない
//   （箱の動きは一度に十数 cm・影を落とすのは 16m 内だけ）。日の向きも 0.11° の段に（下の sunOff・?k1217ss=0 で両方前）
const SUN_SNAP = !(typeof location !== 'undefined' && /[?&]k1217ss=0\b/.test(location.search));
function snapSunTarget(sun, o) {
  const T = sun.target.position, sc = sun.shadow.camera, ms = sun.shadow.mapSize.x || 1024;
  const st = (sc.right - sc.left) / ms * 8;
  const ol = Math.hypot(o.x, o.y, o.z); if (!(st > 0) || !ol) return;
  // three の lookAt と同じ軸：z＝光から見た後ろ・x＝上×z・y＝z×x
  const zx = o.x / ol, zy = o.y / ol, zz = o.z / ol, xl = Math.hypot(zz, zx); if (!xl) return;
  const xx = zz / xl, xz = -zx / xl, yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
  const u = Math.round((T.x * xx + T.z * xz) / st) * st, v = Math.round((T.x * yx + T.y * yy + T.z * yz) / st) * st, w = Math.round((T.x * zx + T.y * zy + T.z * zz) / st) * st;
  T.set(u * xx + v * yx + w * zx, v * yy + w * zy, u * xz + v * yz + w * zz);
}


let K1231YN = null;
export class WorldUpdate {
  // 12/01 K738（6章の手3）：毎コマの巡りは for…of でなく番号で読む（入れ物を作らない・同じ順・同じ値）
  update(dt, focus) {
    const draw = !isNoRender();
    // 半秒ごとに川の近くだけ有効にする。止まっているだけでは押し出さない。
    this.waterEscapeT = (this.waterEscapeT || 0) - dt;
    if (this.waterEscapeT <= 0) {
      this.waterEscapeT = 0.5;
      this.waterEscapeNear = false;
      if (focus) for (let _a = this.def.streams || NO_STREAMS, _k = 0, st; _k < _a.length && (st = _a[_k], true); _k++) {
        if (distToPolyline(focus.x, focus.z, st.pts) >= st.w + 1.5) continue;
        this.waterEscapeNear = this.waterFootDepthAt(focus.x, focus.z, focus.y) <= 0.5;
        if (this.waterEscapeNear) break;
      }
    }
    // 昼には消し、夕・夜に灯す。既存の二〜三個の光を使い回す。
    const beaconLit = this.nightAmount() > 0.1 || this.duskAmount() > 0.4;
    for (let _a = this.fires, _k = 0, f; _k < _a.length && (f = _a[_k], true); _k++) if (f.nightOnly) {
      if (f.lit !== beaconLit) this.fireLightT = 0;
      f.lit = f.flame.visible = f.inner.visible = f.glow.visible = beaconLit;
    }
    if (draw) {
      if (true) this.fireLightT = Math.max(0, (this.fireLightT || 0) - dt);
      else this.assignFireLights(dt, focus);
      // 画質「低」：30m より先の火は内の芯の炎を描かない
      if (false && focus && (this.fireCoreT = (this.fireCoreT || 0) - dt) <= 0) {
        this.fireCoreT = 0.5;
        for (let _a = this.fires, _k = 0, f; _k < _a.length && (f = _a[_k], true); _k++) {
          const d = Math.hypot(f.x - focus.x, f.z - focus.z);
          if (f.inner) f.inner.layers.mask = d > (f.torch ? 12 : 30) ? 0 : 1;
          if (f.flame) for (let _a = f.flame.children, _k = 0, c; _k < _a.length && (c = _a[_k], true); _k++) c.layers.mask = d > 30 ? 0 : 1;
          if (f.glow) f.glow.layers.mask = d > 70 ? 0 : 1;
        }
      }
      this.lodTick(dt);
      // 景物の詰め直しは描画直前の今のカメラで一束だけ進める。
      // 更新でも進めると、古い視点の一束と描画時の一束が同じコマへ重なる。
    }
    // 小川の石のまわりの泡がゆらぐ
    if (this.streamFoam) for (let _a = this.streamFoam, _k = 0, f; _k < _a.length && (f = _a[_k], true); _k++) f.material.opacity = 0.28 + Math.sin((this.time || 0) * 3.1) * 0.07;
    this.time = (this.time || 0) + dt;
    WIND.value = this.time;
    ARMY_MOTION.value = SETTINGS.reduceMotion ? 0 : 1;
    // 風の強弱：ゆっくりした息と、ときどきの突風（嵐は強く）
    const T = this.time;
    const storm = this.timeKey === 'storm' ? 1 : 0;
    const breath = 0.5 + 0.5 * Math.sin(T * 0.13) * Math.sin(T * 0.071 + 1.3);
    const gustPulse = Math.pow(Math.max(0, Math.sin(T * 0.29 + Math.sin(T * 0.05) * 3)), 6);
    WIND_STATE.gust = Math.max(0, this.def.windStrength ?? 1) * (0.55 + breath * 0.45 + gustPulse * 0.7 + storm * 0.6 + this.rainLevel * 0.3);
    WIND_STATE.t = T;
    GUST.value = WIND_STATE.gust;
    this.updateFade(dt);
    if (this.dayClock) this.dayClock.tick(dt);
    this.updateExposure(dt);
    // 日は戦の間も少しずつ動く（六分で十度ほど西へ回り、影の向きが変わっていく）。朝の日は少しずつ昇る
    if (!this.dayClock && !this.fade && this.sunOffset && this.timeKey !== 'night') {
      // 11/19 K365 クラウド34：長い戦は日の回る速さと昇る速さを戦ごとに決められる（def.sunDriftRate・sunRiseRate。関ヶ原：朝八時→昼二時を戦の長さで）
      const a = dt * (this.def.sunDriftRate ?? 0.0005) * (this.def.sunDriftSign ?? 1);
      this.sunOffset.applyAxisAngle(SUN_AXIS, a);
      if (this.mood === 'morning' && this.timeKey === 'day' && this.sunOffset.y < 90) this.sunOffset.y += dt * (this.def.sunRiseRate ?? 0.02);
      this.skyMat.uniforms.sunDir.value.copy(this.sunOffset).normalize();
    }
    // 雲は旗や煙と同じ風下へ。動きを減らす時は、形も流れもその場で止める
    // 本物の雲は一分見てやっと動いたと分かるほど（kaito 11/5「空の動きが速すぎる」）。流れも形の変わりも三分の一に
    if (SETTINGS.skyMotion && !SETTINGS.reduceMotion) {
      // 11/7 kaito「雲が速い」：さらに半分に（地面の雲の影も同じく）。写真の雲は空に留め、日の動きで回さない（world_sky.js photoAz）
      this.cloudPhase = (this.cloudPhase + dt * (0.5 + WIND_STATE.gust * 0.4)) % 20000;
      const U = this.skyMat.uniforms, drift = dt * (0.0006 + WIND_STATE.gust * 0.00025);
      U.cloudShift.value.x += WIND_STATE.dirX * drift;
      U.cloudShift.value.y += WIND_STATE.dirZ * drift;
      U.cloudTime.value += dt * 0.15;
    }
    // 天気の替わり目：前の空の写真を四十五秒かけて新しい雲へ溶かす（動きを減らす設定でも溶かす。止めると前の雲が残る）
    // 雨が来たら星と月は雲に隠れる（雨の夜に星を光らせない）
    if (this.stars && this.stars.visible && Math.max(this.rainLevel, this.targetRain || 0) > 0.3) this.stars.visible = this.moon.visible = false;
    { const U = this.skyMat.uniforms; if (U.photoB.value > 0) { U.photoB.value = Math.max(0, U.photoB.value - dt / 45); if (!U.photoB.value) U.tPhotoB.value = null; } }
    if (this.smokeCol) {
      // 煙の色は空の明るさに合わせる（夕暮れ・雨の中で白く光らないように）
      const sc = this.smokeCol.pts.material.uniforms.color.value;
      sc.set(0xc8c6c0).multiply(this.hemi.color).multiplyScalar(1.05).lerp(this.scene.fog.color, 0.35);
      this.updateSmokeColumns(dt);
      this.smokeCol.pts.material.uniforms.wind.value.set(WIND_STATE.dirX, WIND_STATE.dirZ).multiplyScalar(WIND_STATE.gust);
    }
    // 歩いた所を踏む（自分の足もと）。踏み荒らしの絵は時々送り直す
    if (draw && focus && this.lastFoot) {
      const mv = Math.hypot(focus.x - this.lastFoot.x, focus.z - this.lastFoot.z);
      if (mv > 0.6 && this.inWaterAt(focus.x, focus.z, focus.y)) { this.spray(focus.x, focus.z, mv > 1.2 ? 7 : 4); this.lastFoot.copy(focus); }
      else if (mv > 0.6) { this.lastFoot.copy(focus); }
    } else if (focus) (this.lastFoot || (this.lastFoot = new THREE.Vector3())).copy(focus);
    // 11/17 K169（渡る時の水しぶき）：腰まで川に浸かって立つと、前は水面に何も起きず、体が水に刺さった板に見えた（戸次川）。
    //   流れが体に当たる所へ、間を置いて波の輪を重ね（白い襟）、時々小さな飛沫を上げる。使い回しの輪と粒だけ。
    if (draw && focus && !SETTINGS.reduceMotion) {
      this.collarT = (this.collarT || 0) - dt;
      if (this.collarT <= 0) {
        this.collarT = 0.32;
        const d = this.waterFootDepthAt(focus.x, focus.z, focus.y);
        if (d > 0.2) {
          this.waveRing(focus.x, this.heightAt(focus.x, focus.z) + this.waterDepthAt(focus.x, focus.z) + 0.025, focus.z);
          if (Math.random() < 0.35) this.spray(focus.x, focus.z, 2);
        }
      }
    }
    this.wearT = (this.wearT || 0) + dt;
    if (this.wearDirty && this.wearT > 0.5) {
      this.wearT = 0; this.wearDirty = 0; this.wearTex.needsUpdate = true;
      this.wearRevision = (this.wearRevision || 0) + 1;
    }
    this.updateHaze(dt, focus);
    if (draw) this.updateBattleDust(dt, focus);
    if (this.haze) this.haze.mesh.material.uniforms.color.value.set(this.def.hazeColor ?? (this.timeKey === 'night' ? 0x3a4250 : this.timeKey === 'dusk' ? 0xcbb4a0 : this.timeKey === 'storm' ? 0x9a9e9e : 0xd4d2cc));
    if (this.dustVeil) this.dustVeil.mesh.material.uniforms.color.value.set(this.timeKey === 'dusk' ? 0xb08a68 : 0xa89878);
    // 稲光（豪雨のとき）
    if (this.def.lightning && this.rainLevel > 0.7) {
      this.boltT = (this.boltT ?? 6) - dt;
      // 落ちた所の遠さ（m）を決める。近い稲光ほど明るく、雷鳴は音の速さの分だけ遅れて届く（1km で 3 秒）
      if (this.boltT <= 0) { this.boltT = 8 + Math.random() * 9; this.flashT = 0.35; this.boltD = 350 + Math.random() * Math.random() * 2800; this.showBolt(focus); if (this.onBolt) this.onBolt(this.boltD); }
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      // 11/18 クラウド（設定の効き目）：「動きを減らす」では、コマごとに明暗が跳ねるちらつき（点滅）をやめ、弱い光が一度すっと引くだけにする
      const rm = SETTINGS.reduceMotion;
      // 11/19 K365 クラウド34（司令塔「動きを減らすで点滅を止める」）：弱い光も一度の閃光なので、動きを減らす時は空・地面を光らせず、稲妻の線も出さない（雷鳴の音だけ）
      const f = rm ? 0 : Math.max(0, this.flashT / 0.35) * (Math.random() < 0.7 ? 1 : 0.3) * Math.min(1.25, 0.45 + 450 / (this.boltD || 900));
      this.skyMat.uniforms.flash.value = f * 0.6;
      this.hemi.intensity = (this.baseHemi || this.hemi.intensity) + f * 2.2;
      // 地面と人が一瞬、青白く照らされる
      if (!this.boltFlashOn) { this.hemiCol0.copy(this.hemi.color); this.boltFlashOn = true; }
      this.hemi.color.copy(this.hemiCol0).lerp(BOLT_COL, Math.min(1, f * 0.8));
      // 稲妻の線は最初の 0.1 秒ほどだけ（二度ちらつく）
      if (this.bolt) { const t = 0.35 - this.flashT; this.bolt.visible = !rm && (t < 0.06 || (t > 0.09 && t < 0.14)); }
    } else if (this.skyMat.uniforms.flash.value) {
      this.skyMat.uniforms.flash.value = 0; this.hemi.intensity = this.baseHemi;
      if (this.boltFlashOn) { this.hemi.color.copy(this.hemiCol0); this.boltFlashOn = false; }
      if (this.bolt) this.bolt.visible = false;
    }
    // 遠景の軍勢がゆっくり揺れる
    // 遠景の軍勢：兵の動きは形の側。ここでは進む・退く・崩れる・付いて歩くを進める
    // 熱の段1以上では各隊を一コマおきに進める。全部を同じコマに寄せず、隣の隊と交互にする。
    // 待った時間は隊ごとに持ち、涼しくなった時も返す。兵数・形・進む速さは変えない。
    const farHot = (window.__heatBackgroundLevel || 0) >= 1;
    this.farFlip = !this.farFlip;
    let farIndex = 0;
    for (let _a = this.armies || [], _k = 0, a; _k < _a.length && (a = _a[_k], true); _k++) {
      const elapsed = (a.farAcc || 0) + dt;
      a.farAcc = elapsed;
      if (farHot && !!(farIndex++ & 1) === this.farFlip && elapsed < 0.1) continue;
      a.farAcc = 0; a.mesh.position.x = a.x0;
      if (a.tick) a.tick(elapsed);
    }
    // noFake の空の備（形の無い置き場だけ）も、進む・退く・付いて歩くを進める（world_army_scene.js emptyDistantArmy）
    if (this.emptyMovers) for (let _a = this.emptyMovers, _k = 0, f; _k < _a.length && (f = _a[_k], true); _k++) f(dt);
    // 軽い大軍の合戦も同じ並びで交互に進める。矢と本物の兵は毎コマのまま。
    for (let _a = this.clashes || [], _k = 0, c; _k < _a.length && (c = _a[_k], true); _k++) {
      const elapsed = (c.farAcc || 0) + dt;
      c.farAcc = elapsed;
      if (farHot && !!(farIndex++ & 1) === this.farFlip && elapsed < 0.1) continue;
      c.farAcc = 0; c.tick(elapsed, focus);
    }
    this.updateClashArrows(dt);
    this.shyTick(dt, focus);
    this.sky.position.copy(focus);
    this.mountains.position.set(focus.x, 0, focus.z);
    this.skyMat.uniforms.time.value = this.time;
    this.skyMat.uniforms.lowDetail.value = 0;
    trimGeneratedTex();
    if (focus) { this.lastFocus = focus; PUSH_P.value.set(focus.x, focus.z); }
    // 足もとの草は描く直前に進める。同じコマの更新と描画で二度走査しない。
    if (draw) this.updateBirds(dt, focus);
    if (this.waterTex && !this.def.water?.lake && !SETTINGS.reduceMotion) { this.waterTex.offset.y += dt * 0.03; }
    // 雨で地面が濡れて暗くなる
    // 雨で地面が濡れて暗く、少し光る。雨が止んでもしばらく濡れたまま
    this.wetness = Math.max(this.rainLevel, (this.wetness || (this.def.wetStart || 0)) - dt * 0.004);
    // K1756-69 ⑥（12/31 クラウドし）：雨の夜は濡れが地面を泥の絵へ寄せ、月夜の地面がほぼ黒に沈んだ（木ノ芽峠 400 秒＝輝度 20 未満 76%・乾かすと 44%、光の持ち上げでは 42% から動かず）。
    //   夜だけ地面の shader へ渡す濡れを半分に（兵・水たまり・足音の濡れ WET は今のまま）。?k1231yn=0 で前
    this.groundU.uWet.value = (this.kisetsuNure ? Math.min(0.7, this.wetness * 2.6) : this.wetness) * ((globalThis.__k1231yn ?? (K1231YN ??= typeof location === 'undefined' || !/[?&]k1231yn=0/.test(location.search))) ? 1 - 0.5 * (this.groundU.uNight?.value || 0) : 1);
    this.groundU.uSoilRain.value = this.kisetsuAme ? Math.min(0.75, this.rainLevel * 2.8) : this.rainLevel;
    WET.value = this.wetness;
    if (this.onWet) this.onWet(this.wetness);
    // 炎の揺らめき
    if (this.fireFlagsDirty) this.separateFireFlags();
    if (FLAME_MAT) { FLAME_U.uNight.value = this.timeKey === 'night' ? 1 : this.timeKey === 'dusk' ? 0.5 : 0; FLAME_U.uT.value = SETTINGS.reduceMotion ? 0 : this.time; FLAME_U.uWind.value.set(WIND_STATE.dirX * WIND_STATE.gust, WIND_STATE.dirZ * WIND_STATE.gust); }
    let farFireCount = 0;
    for (let _a = this.fires, _k = 0, f; _k < _a.length && (f = _a[_k], true); _k++) {
      // 消灯した松明の炎だけが空中に残らないよう、表示も灯りに合わせる。
      const distance = this.camRef ? Math.hypot(f.x - this.camRef.position.x, f.base - this.camRef.position.y, f.z - this.camRef.position.z) : 0;
      f.flame.visible = !!f.lit && distance < 120;
      f.inner.visible = !!f.lit && distance < 45;
      for (let _a = f.flame.children, _k = 0, child; _k < _a.length && (child = _a[_k], true); _k++) child.visible = distance < 45;
      f.far.visible = !!f.lit && distance >= 120;
      if (f.far.visible) farFireCount++;
      f.far.position.set(f.x, f.base, f.z);
      f.far.scale.set(f.size * 1.3, f.size * 1.8, 1);
      f.flame.userData.layersBefore = f.lit ? 2 + f.flame.children.length : 0;
      f.flame.userData.layersAfter = !f.lit ? 0 : distance < 45 ? 2 + f.flame.children.length : 1;
      if (f.glow) f.glow.visible = !!f.lit;
      if (!f.lit) { if (f.light) f.light.intensity = 0; continue; }
      const ft = SETTINGS.reduceMotion ? 0 : this.time;
      const k = 0.85 + Math.sin(ft * 2.3 + f.seed) * 0.1 + Math.sin(ft * 3.7 + f.seed * 2) * 0.08;
      // 揺らめき：形の揺れは板の中（flameMat）。ここは大きさの息づき（ゆっくり伸び縮み）だけ
      f.flame.scale.set(f.size * 0.95 * (0.94 + Math.sin(ft * 2.1 + f.seed) * 0.05), f.size * 1.3 * (0.9 + (k - 0.85) * 0.8), 1);
      f.inner.scale.set(f.size * 0.6, f.size * 0.85 * (0.85 + k * 0.2), 1);
      // 中景は外の一枚へ芯の明るさを含ませ、遠景も息づく大きさを保つ。
      if (distance >= 45 && distance < 120) f.flame.scale.x *= 1.12;
      if (distance >= 120) f.far.scale.y *= 0.9 + (k - 0.85) * 0.8;
      f.flame.position.y = f.base + (k - 0.85) * f.size * 0.15;
      // 水面への映り込みにも同じ明るさを渡す。点光源の有無に依存させない。
      f.lightPower = (f.big || f.torch || f.nightOnly || this.timeKey === 'dusk' || this.timeKey === 'storm' || this.timeKey === 'night') ? 1 : 0;
      if (f.lightPower > 0) f.lightPower = (f.big && !(this.timeKey === 'dusk' || this.timeKey === 'storm' || this.timeKey === 'night') ? 0.9 : f.big ? 10 : f.torch ? 6 : 8) + k * 0.5 * (f.big ? 1.6 : 1);
      if (f.lightStrength != null) f.lightPower = f.lightStrength * (k / 0.85);
      f.lightPower *= this.def.fireLightLift || 1;
      if (f.light) {
        f.light.intensity = f.lightPower;
        f.light.position.set(f.x, f.base + (f.big ? f.size * 0.3 : 0.25), f.z);
      }
      if (f.glow) {
        f.glow.material.opacity = (this.timeKey === 'night' ? 0.22 : f.torch ? 0 : this.timeKey === 'night' ? 0.16 : this.timeKey === 'dusk' || this.timeKey === 'storm' ? 0.12 : 0.04) * f.glowFalloff * (0.8 + k * 0.25);
        if (f.torch) f.glow.position.set(f.x, this.heightAt(f.x, f.z) + 0.04, f.z);
      }
    }
    if (this.farFires) this.farFires.mesh.visible = farFireCount > 0;
    if (this.waterFireReflections) {
      // 点光源を省いても川の炎は残す。既存の三枠へ近い火を入れ、四成分目は選別の距離に使う。
      const reflections = this.waterFireReflections;
      for (let _a = reflections, _k = 0, reflection; _k < _a.length && (reflection = _a[_k], true); _k++) reflection.set(0, 0, 0, 4900);
      for (let _a = this.fires, _k = 0, f; _k < _a.length && (f = _a[_k], true); _k++) {
        if (!f.lit || !f.waterReflection || !(f.lightPower > 0)) continue;
        const d2 = (f.x - focus.x) ** 2 + (f.base - focus.y) ** 2 + (f.z - focus.z) ** 2;
        for (let i = 0; i < reflections.length; i++) {
          if (d2 >= reflections[i].w) continue;
          for (let j = reflections.length - 1; j > i; j--) reflections[j].copy(reflections[j - 1]);
          // def.waterFireMax：照り返しの強さの上限（松明の点光源 6〜8 をそのまま水面へ足すと、夜の川が白く飛ぶ。11/18 クラウド sune）
          reflections[i].set(f.x, f.z, Math.min(f.lightPower, this.def.waterFireMax ?? 99), d2);
          break;
        }
      }
    }
    if (draw && !SETTINGS.reduceMotion) this.updateEmbers(dt, focus);
    if (draw && !SETTINGS.reduceMotion && this.updateCeilSmoke) this.updateCeilSmoke(dt, focus);   // 11/21 K365：屋内の火の天井を這う煙
    // 火の音：近くの火のはぜる音と、遠くの大きな火の低い唸り（audio の ambience が鳴らす）
    {
      this.soundFocus = focus;   // 燃え落ちる棟の崩れの音の距離（temple1571.js）
      let near = 0, far = 0;
      for (let _a = this.fires, _k = 0, f; _k < _a.length && (f = _a[_k], true); _k++) {
        if (!f.lit) continue;
        // 高い山城では、真下の麓の火を足元の火として聞かせない。
        const dy = this.def.spatialFireSound ? f.base - focus.y : 0;
        const d = Math.hypot(f.x - focus.x, dy, f.z - focus.z), sz = f.size || 1;
        near = Math.max(near, Math.min(1, sz / 1.3) * (1 - Math.min(1, d / (8 + sz * 4))));
        if (sz >= 2) far = Math.max(far, Math.min(1, sz / 4) * (1 - Math.min(1, d / 120)));
      }
      setScene({ fire: near, fireFar: far, wet: this.wetness || 0 });
      this.updatePall(dt, focus);
    }
    // 土ぼこりと泥はね
    if (draw) {
      if (this.dustP) this.updatePuffs(this.dustP, dt, 0);
      if (this.mudP) this.updatePuffs(this.mudP, dt, 9);
      this.updatePuffs(this.sprayP, dt, 9);
      this.updateFootWaves(dt);
    }
    // 影の範囲をプレイヤー周辺に追従
    //   影の箱はカメラの向きへ 7m 寄せる（後ろの見えない所に影の画素を使わず、前の近くを細かく。kaito 10/27③）
    const ce = this.cullCam?.matrixWorld.elements;
    let ax = 0, az = 0;
    if (ce) { const l = Math.hypot(ce[8], ce[10]) || 1; ax = -ce[8] / l * 7; az = -ce[10] / l * 7; }
    this.sun.target.position.set(focus.x + ax, focus.y, focus.z + az);
    let sunOff = this.sunOffset;
    if (SUN_SNAP) {
      // 日の時計の戦は日の向きが毎コマ少しずつ回る（稲葉山で一コマ 0.003°）→向きは 0.11° 回るまで前のまま（影の先で数 mm）
      const q = this._sunOffQ || (this._sunOffQ = sunOff.clone()), ql = q.length(), ol = sunOff.length();
      if (!ql || Math.abs(ql - ol) > 0.01 || q.dot(sunOff) < ql * ol * 0.999998) q.copy(sunOff);
      sunOff = q; snapSunTarget(this.sun, sunOff);
    }
    this.sun.position.copy(this.sun.target.position).add(sunOff);
    // 雨量を緩やかに変化
    this.rainLevel += (this.targetRain - this.rainLevel) * Math.min(1, dt * 0.4);
    const r = this.rainLevel;
    // 見通し：時間帯の見通しに、戦ごとの霧の遠さ・描画距離の設定・雨・朝靄・硝煙を掛ける
    const L = this.look || TIME.day;
    let vis = L.vis * ((this.def.fogFar || 230) / 230) * (this.distMul || 1);
    // 朝靄：戦の始めは霧が深く、一分ほどでしだいに晴れる（晴れても薄い靄は残る）
    const morningMist = this.dayClock ? this.dayClock.mist : 1;
    // 11/20 K474 クラウド34（進軍から始める戦の見た目・主 cloud-06）：def.marchMist＝秒。進軍の段の間だけ薄い朝靄（濃さ六割まで）を掛け、
    //   その秒で晴れる。遠い敵陣は霞の奥に影で見え、近づくほど色が出る。戦の側か進軍の段から world.marchMistT を入れても始められる。重さは同じ（霧の数字だけ）
    const marchSec = this.marchMistT ?? this.def.marchMist;
    const marchK = marchSec ? Math.max(0, 1 - (this.time - (this.marchMistAt || 0)) / marchSec) * 0.85 : 0;
    // 11/20 K467 クラウド17（設楽原・司令塔）：戦の側が world.mistClearAt（秒）を入れると、そこから mistClearSec 秒で朝霧が晴れる（関ヶ原と同じく寄せの始めに）。既定は無し
    const clearK = this.mistClearAt != null ? Math.max(0, 1 - (this.time - this.mistClearAt) / (this.mistClearSec || 30)) : 1;
    this._mistClearK = clearK;
    const mist = Math.max(this.def.mist ? (this.dayClock ? morningMist : Math.max(0, 1 - this.time / 60)) * clearK : 0, marchK);
    vis = vis + ((this.def.mistFar ?? 95) - vis) * mist * mist * (3 - 2 * mist) * 0.9;
    if (marchK > 0) vis = vis + (Math.min(vis, this.def.marchMistFar ?? 70) - vis) * marchK * marchK * (3 - 2 * marchK);   // 進軍の朝靄は七十m で敵陣が影になる濃さ
    // 11/19 K365 クラウド34：霧の濃さを光にも渡す（world_weather.js prepareNight が日の直射を散る光へ回す）。?nofoglight=1 で前
    this._noFogLight ??= typeof location !== 'undefined' && /[?&]nofoglight=1/.test(location.search);
    this._mistNow = this._noFogLight ? 0 : mist * mist * (3 - 2 * mist);
    // 雨は遠くを白く隠す。昼の雨は霞を遠くに置き、近い兵の顔・具足・旗の色を残す（夜の雨は闇と合わせて狭いまま）
    vis = vis + ((this.timeKey === 'night' ? 112 : 220) - vis) * r;
    if (this.def.snow) vis *= 1 - this.def.snow * 0.25;
    const smoke = Math.min(1, (this.haze?.k || 0) + (this.dustVeil?.k || 0));
    // 谷の戦では硝煙の粒を残し、左右の山まで白い壁で隠さない。
    vis += (Math.min(vis, this.def.smokeFogFloor ?? 18) - vis) * smoke;
    // 戦ごとの霧の遠さや描画距離を上げても、夜の遠景は闇に沈める。移ろい中は徐々に狭める。
    if (this.timeKey === 'night') {
      const k = this.fade ? Math.min(1, this.fade.t / this.fade.dur) : 1;
      const s = k * k * (3 - 2 * k);
      vis += (Math.min(vis, this.def.nightFogFar ?? TIME.night.vis) - vis) * s;
    }
    // 霧の手前の兵はすべて立体で描く（flat_rule.js）。その数を抑えるため、戦の見通しは 110m までに寄せる（遠くは描かない。kaito 10/22・10/28）
    // 遠い山の霞は、描く距離の制限ではなく本当の空気の見通しで決める（晴れた日は遠くの山が青くかすんで見える）
    const airVis = vis;
    // 11/9 kaito（遊んだ声 10）：一人称の間は見える遠さを 60m 先まで延ばす（三人称は変えない。重さは一人称の間だけ増える）
    const viewLimit = Math.max(80, Math.min(FLAT.on ? 110 : 320, this.def.battleViewDistance ?? 80)) + 60 * (this.fpView || 0);
    vis = Math.min(Math.max(140, viewLimit), vis);
    // 身の回りを優先する。近い乱戦を残し、遠い地形は八十メートルまでに霞ませる。
    if (!this.def.town && !this.def.dojo && !this.detailCam?.isOrthographicCamera)
      vis = Math.min(vis, viewLimit);
    // 雨中の色の抜けは霞だけへ渡す。遠景の細部や指物を描く距離は増やさない。
    // 霞は少し薄く（隠しすぎない。kaito 10/23 稲生 20）。描く距離（detailVis）は増やさない。
    const fogBase = vis + (this.def.rainFogLift || 0) * r * (1 - smoke);
    // 城下と稽古場は晴れた日の澄んだ空気（通りの先と城が灰に沈まない）。兵を描く遠さは変えない
    // clearAirFar：携帯の描く距離（drawDist）と朝の霞で霧の端が百四十mへ縮み、遠い山上の城が白く抜けるのを防ぐ町だけの下限（安土。11/11 クラウドせ）
    // 11/14 K292 iMac二：厚い塊と家の幟の林（blockForm）を立てる戦は、既定で晴れた空気に。霧の端が兵を描く遠さ（80m）に縛られ、
    //   野の向こうの備の旗の色が乳白に洗われていた（姉川・設楽原の引き）。戦が clearAir:false と決めたら今のまま。兵を描く遠さ・数・敵の見通しは同じ
    const fogVis0 = (this.def.clearAir ?? this.def.blockForm) && this.timeKey !== 'night' ? Math.max(fogBase, airVis * (1 - r) * .55, 140, (this.def.clearAirFar || 0) * (1 - r)) : fogBase * (this.timeKey === "night" ? 1 : 1.15);
    // K474：晴れた空気の戦（clearAir・blockForm）でも、進軍の朝靄の間だけは霧の端を七十m へ寄せる（晴れるにつれ元へ）
    const fogVis = marchK > 0 ? fogVis0 + (Math.min(fogVis0, this.def.marchMistFar ?? 70) - fogVis0) * marchK * marchK * (3 - 2 * marchK) : fogVis0;
    this.detailVis = vis;
    // 敵の発見や案内が参照する見通しは保ち、難しさを変えない。
    this.vis = fogBase;
    // 遠くの軍勢の陽炎：晴れて乾いた昼・午後ほど強く、雨・朝靄・夕暮れでは弱い
    const hot = L === TIME.day || L === TIME.after ? 1 : L === TIME.morning ? 0.4 : 0.2;
    SHIMMER.value = hot * (1 - r) * (1 - mist) * (1 - Math.min(1, (this.wetness || 0) * 1.5));
    // 雲の影は、雨・画質「低」では無し
    const cloud = Math.min(0.95, (L.cloud || 0) * (1 - r) * (1));
    this.scene.fog.near = this.cloudPhase;
    // 11/18 司令塔：iPhone だけ、戦が始まった後は霧を七割へ寄せる（60m より手前にはしない）。霧の先の兵・建物は描かない（units.js・scenery_cull.js）。PC は変えない
    // 12/16 kaito 姉川の写真（川向こうの浅井一万三千が見えず物見の一組だけ）：MEM_TIGHT には落ちた後の弱いパソコン（risshin-weak）も入り、パソコンなのに霧が 77m へ寄って
    //   川向こう 60〜100m の陣立てが霧に沈んで描かれなかった。上の決めの通り携帯・タブレットだけにする（弱いパソコンはパソコンの霧）。?k1216fog=0 で前
    const tightFog = MEM_TIGHT && (TIGHT_TOUCH || /[?&]k1216fog=0/.test(typeof location !== 'undefined' ? location.search : '')) && !this.def.town && !this.def.dojo && (globalThis.__game?.battle?.t || 0) > 2 ? Math.max(Math.min(60, fogVis), fogVis * 0.7) : fogVis;
    // 11/21 K590②（司令塔の決め・cloud-37）：オンライン PvP（def.flatOnlineOk）は携帯でも霧の端を 110m（def.onlineFogFar）まで伸ばす。陣の間 120m の野で開戦から互いの陣が見える（司令塔の決め。乱戦の描く回数は霧でなく近くの層で詰める・90m でも 394）（遠い隊は軽い大軍）
    const onlineFar = this.def.flatOnlineOk && this.timeKey !== 'night' ? (this.def.onlineFogFar ?? 110) : 0;
    if (onlineFar) this.vis = Math.max(this.vis, onlineFar);
    // 12/17 21 UTC クラウドさ：小数の部分（雲の影の濃さ・world_weather.js の fract(fogFar)）が日の移ろいで毎コマ少しずつ動き、fogFar を全部の描き方（一コマ約 32）へ送り直していた。
    //   濃さを 1/256 の刻みに揃え、同じ刻みの間は同じ値のまま（影の濃さの差は 8bit の半段未満・?k1217ff=0 で前）
    this._ffOff ??= typeof location !== 'undefined' && /[?&]k1217ff=0/.test(location.search);
    const cloudQ = this._ffOff ? cloud : Math.round(cloud * 256) / 256;
    // 12/28 F85 ?f85mieru=1（既定切・K1713）：囲む戦は的の城までの見通し（hon_tenshu.js castleView）を霧の届きの下限に。兵と景色を切る遠さ（this.vis）は変えない
    const f85far = (!this.def.town && !this.def.dojo && globalThis.__game?.battle?._f85far) || 0;
    this.scene.fog.far = Math.floor(Math.max(20, tightFog, onlineFar, f85far)) + Math.max(0, Math.min(0.95, cloudQ));
    // 遠景の山の霞を、霧の式に合わせる
    this.mountU.hazeCol.value.copy(this.scene.fog.color);
    this.mountU.mist.value = Math.max(mist, r, this.mood === 'morning' ? 0.35 * morningMist : 0);
    this.mountU.vis.value = Math.max(fogVis, airVis); this.mountU.rain.value = r;
    this._noMountMist ??= typeof location !== 'undefined' && /[?&]nomountmist=1/.test(location.search);
    this.mountU.fogMist.value = this._noMountMist ? 0 : (this._mistNow || 0);   // 11/19 K365：濃い霧で遠い山を霞へ溶かす（?nomountmist=1 で前）
    // 遠い層ほど少なくともこれだけは霞む（晴れた日でも遠い峰は青く抜ける）
    // 雨の日は日の光が弱い（雨の強さで絞る。戦の側が直に入れた値にも掛け算で重ねる）
    const rv = this.kisetsuAme ? Math.min(0.75, r * 2.8) : r;   // K1895：季節の小雨は、遊びへの効き（火縄・足音・見通し）は小さいまま、見た目だけ本当の雨に
    { const dim = 1 - rv * (this.kisetsuAme ? 0.75 : 0.4); if (Math.abs(dim - (this.rainDim || 1)) > 1e-4) { this.sun.intensity *= dim / (this.rainDim || 1); this.rainDim = dim; } }
    this.skyMat.uniforms.rain.value = rv;
    // 朝焼け・夕焼けの移ろい：夕暮れは時が経つほど橙から紅へ深まる。朝は紅から金へ褪せる
    if (this.timeKey === 'dusk') this.duskT = (this.duskT || 0) + dt; else this.duskT = 0;
    const age = this.timeKey === 'dusk' ? (this.dayClock ? Math.max(0, Math.min(1, (this.dayClock.hour - 16) / 2)) : Math.min(1, this.duskT / 300)) : this.mood === 'morning' && this.timeKey === 'day' ? (this.dayClock ? 0.7 * morningMist : Math.max(0, 0.7 - (this.time || 0) / 300)) : 0;
    this.skyMat.uniforms.age.value += (age - this.skyMat.uniforms.age.value) * Math.min(1, dt * 0.5);
    // 霧の中の光の筋：朝靄・朝・雨上がりに、日の差す向きへ斜めの光の帯（雨と嵐では無し）
    {
      const after = this.timeKey === 'after' ? Math.max(0, 1 - (this.afterT || 0) / 150) * 0.8 : 0;
      const sm = Math.max(mist, this.def.mist ? 0.35 * morningMist : 0, this.mood === 'morning' && this.timeKey === 'day' ? 0.45 * morningMist : 0, after, this.timeKey === 'dusk' ? 0.25 : 0, this.timeKey === 'day' ? 0.18 : 0);
      this.updateShafts(sm * (1 - r) * (this.timeKey === 'storm' ? 0 : 1), focus);
    }
    for (let _a = this.mountains.children, _k = 0, m; _k < _a.length && (m = _a[_k], true); _k++) m.material.uniforms.haze.value = Math.min(0.9, Math.max(this.def.mountainHaze ?? 0, 0.2 + m.material.uniforms.layer.value * 0.17));
    if (!draw) return; // 雨量・濡れ・霧・硝煙・遠景の戦況は上で進め、雨粒の絵だけ省く。
    this.updateHail(dt, focus, r);
    kisetsuTick(this, dt, WIND_STATE, r);   // K1895 季節の舞う物
    if (this.def.snow && r <= 0.03) { this.updateSnow(dt, focus); return; }
    this.rain.visible = rv > 0.03;
    if (!this.rain.visible) { this.splashPts.visible = false; this.rainNear.visible = false; return; }
    if (this.def.snow) {
      this.rain.material.color.setHex(0xc9d2d6);
      this.rain.geometry.setDrawRange(0, this.rainData.length / 3 * 2);
    }
    this.rain.material.opacity = Math.min(0.6, (this.def.rainOpacity ?? 0.24) * rv * (this.kisetsuAme ? 2.9 : 1.35));   // 10/28：雨の筋をはっきり
    const arr = this.rain.geometry.attributes.position.array;
    const d = this.rainData;
    const N = Math.floor(d.length / 3 * (this.rainParticleScale ?? 1));
    const count = Math.floor(N * rv);
    this.rain.geometry.setDrawRange(0, count * 2);
    // 雨筋は風下へ斜めに流れ、突風で強く傾く。粒ごとに速さと長さが違う（近い粒ほど長い筋に見える）
    // 戦ごとに雨の吹く向きを決められる（def.rainDir：[x, z]。桶狭間は織田の背から今川の顔へ）
    const RD = this.def.rainDir, rdx = RD ? RD[0] : WIND_STATE.dirX, rdz = RD ? RD[1] : WIND_STATE.dirZ;
    const wk = (RD ? 4.5 : 2.5) + WIND_STATE.gust * 4.5, wdx = rdx * wk, wdz = rdz * wk;
    const ke = this.kisetsuAme && this.camRef ? this.camRef.matrixWorld.elements : null, aheadX = ke ? -ke[8] * 22 : 0, aheadZ = ke ? -ke[10] * 22 : 0;   // K1895：見ている向きの前へ
    for (let i = 0; i < count; i++) {
      const sp = 24 + (i % 7) * 1.6;
      d[i * 3 + 1] -= dt * sp;
      d[i * 3] += dt * wdx; d[i * 3 + 2] += dt * wdz;
      if (d[i * 3 + 1] < 0) { d[i * 3 + 1] += 30; d[i * 3] = (Math.random() - 0.5) * 70; d[i * 3 + 2] = (Math.random() - 0.5) * 70; }
      const x = focus.x + d[i * 3] + aheadX, y = focus.y - 6 + d[i * 3 + 1], z = focus.z + d[i * 3 + 2] + aheadZ;
      const o = i * 6;
      const len = 0.025 * (0.7 + (i % 5) * 0.15);
      arr[o] = x; arr[o + 1] = y; arr[o + 2] = z;
      arr[o + 3] = x - wdx * len; arr[o + 4] = y + sp * len; arr[o + 5] = z - wdz * len;
    }
    this.rain.geometry.attributes.position.needsUpdate = true;
    this.updateNearRain(dt, this.kisetsuAme ? Math.min(1, rv * 1.5) : rv, wdx, wdz);
    // 跳ね：足もと20mほどの地面に、雨の強さに応じて
    this.splashPts.visible = true;
    // 11/17 クラウド kaito2（地面の質）：跳ねの冠は光を受けない線で、夜も雨雲の下も同じ白さで光り、地面一面の白い V 字の印に見えた（山崎・桶狭間・手取川）。
    //   空の光（半球光の色）を掛けて、暗い時は暗く沈める。波紋の輪（updateFootWaves）と同じ掛け方。
    if (this.hemi) this.splashPts.material.color.set(0xe6ecef).multiply(this.hemi.color).multiplyScalar(Math.min(1, this.hemi.intensity / 0.42) * 0.6);   // 0.42＝昼の半球光の強さ。濡れた地面の照り返しほどに抑える
    const sp = this.splash, SN = Math.min(this.splashT.length, this.rainSplashCount ?? this.splashT.length), SL = this.splashLine;
    this.splashPts.geometry.setDrawRange(0, SN * 6);
    const splashScale = this.def.rainSplashScale ?? 1;
    for (let i = 0; i < SN; i++) {
      this.splashT[i] -= dt;
      if (this.splashT[i] <= 0) {
        if (Math.random() > rv) { sp[i * 3 + 1] = -999; this.splashT[i] = 0.1; }
        else {
          const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 20;
          const x = focus.x + Math.cos(a) * d, z = focus.z + Math.sin(a) * d;
          sp[i * 3] = x; sp[i * 3 + 1] = this.heightAt(x, z) + this.waterDepthAt(x, z) + 0.02; sp[i * 3 + 2] = z;
          this.splashT[i] = 0.1 + Math.random() * 0.12;
          // 10/28：近い跳ねは白い小さな滴を一つ二つ上げる（線の冠だけでは携帯で見えない）。川の飛沫と同じ粒を使い回す
          const P = this.sprayP;
          if (P && d < 9 && Math.random() < 0.35 * splashScale && !SETTINGS.reduceMotion) {
            const j = P.i = (P.i + 1) % P.life.length;
            P.pos[j * 3] = x; P.pos[j * 3 + 1] = sp[i * 3 + 1]; P.pos[j * 3 + 2] = z;
            P.vel[j * 3] = (Math.random() - 0.5) * 1.2; P.vel[j * 3 + 1] = 1 + Math.random() * 1.2; P.vel[j * 3 + 2] = (Math.random() - 0.5) * 1.2;
            P.life[j] = P.max[j] = 0.22 + Math.random() * 0.12;
          }
        }
      }
      // 冠は跳ねた直後に開き、すぐ消える
      const k = 1 - Math.max(0, this.splashT[i]) / 0.22, x = sp[i * 3], y = sp[i * 3 + 1], z = sp[i * 3 + 2];
      for (let q = 0; q < 3; q++) {
        const a = q * 2.09 + i, o = i * 18 + q * 6, rr = (0.035 + k * 0.08) * splashScale;
        SL[o] = x + Math.cos(a) * 0.015 * splashScale; SL[o + 1] = y; SL[o + 2] = z + Math.sin(a) * 0.015 * splashScale;
        SL[o + 3] = x + Math.cos(a) * rr; SL[o + 4] = y + (0.05 + k * 0.08) * splashScale; SL[o + 5] = z + Math.sin(a) * rr;
      }
    }
    this.splashPts.geometry.attributes.position.needsUpdate = true;
  }
}
