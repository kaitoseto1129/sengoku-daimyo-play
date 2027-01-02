import * as THREE from 'three';
import { WIND_STATE } from './world_weather.js';
import { EffectSprites } from './effect_sprites.js';
import { K2011FX } from './fx_books.js';
import { S as SETTINGS } from './settings.js';
import { SMOKE_SOOT } from './world_common.js';
// 12/17 クラウドせ（重さ全戦共通・稲葉山の毎コマの送り）：煙の柱の粒の流れ（drift・lastDrift）は時計・種・風だけで決まる式なので、
//   毎刻み CPU で全部の粒を求めて二本の入れ物（各 18KB）を GPU へ送り直さず、同じ式を頂点の式で求める（形・動き・数は同じ・?k1217smk=0 で前）
const K1217SMK = typeof location === 'undefined' || !/[?&]k1217smk=0(&|$)/.test(location.search);


export class WorldSmoke {

  // ---------------- 立ち昇る煙（村の炊事・陣の鍋） ----------------
  // 粒は毎秒十五回動かし、描く時は前後の位置を補間する。
  buildSmokeColumns() {
    if (this.smokeCol) return;
    // 近くは二十四層、中景は白煙六層・黒煙十二層、遠くは一枚の煙柱にする。
    const CAP = 48, PER = 24;   // 11/5 十六粒では粒の間が空いて、柱が丸い玉の列に見えた（夜の燃える家）。点の数だけ増え、描く回数は一回のまま
    const pos = new Float32Array(CAP * PER * 3), seed = new Float32Array(CAP * PER * 2), soot = new Float32Array(CAP * PER);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
    geo.setAttribute('soot', new THREE.BufferAttribute(soot, 1));
    const drift = new Float32Array(CAP * PER * 4), lastDrift = new Float32Array(drift.length), lane = new Float32Array(CAP * PER);
    for (let i = 0; i < lane.length; i++) lane[i] = i % PER;
    geo.setAttribute('drift', new THREE.BufferAttribute(drift, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('lastDrift', new THREE.BufferAttribute(lastDrift, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('lane', new THREE.BufferAttribute(lane, 1));
    geo.setDrawRange(0, 0);
    if (!this.puffTex) this.makePuffTex();
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { map: { value: this.puffTex }, uBlend: { value: 0 }, uNight: { value: 0 }, farStart: { value: 14400 }, uGpu: { value: K1217SMK ? 1 : 0 }, uClock: { value: 0 }, uLast: { value: 0 }, uGust: { value: new THREE.Vector2() }, color: { value: new THREE.Color(0x9a958c) }, scale: { value: 420 }, viewH: { value: 390 }, wind: { value: new THREE.Vector2(WIND_STATE.dirX, WIND_STATE.dirZ) }, ...this.smokeBook() },
      vertexShader: `attribute vec2 seed; attribute float soot, lane; attribute vec4 drift, lastDrift; uniform float uBlend, scale, farStart, viewH, uGpu, uClock, uLast; uniform vec2 wind, uGust; varying float vA; varying float vSoot; varying float vAge;
        vec4 smkPose(float clock){
          float x = clock * 0.045 + seed.x, t = x - (x < 0.0 ? ceil(x) : floor(x)), size = seed.y, ph = seed.x, sw = (0.4 + 0.5 * size) * t;
          return vec4(uGust.x * t * t * 12.0 * size + sin(t * 9.0 + ph * 30.0) * sw, t * 16.0 * size, uGust.y * t * t * 12.0 * size + cos(t * 7.0 + ph * 20.0) * sw, t);
        }
        void main(){
          vSoot = soot;
          vec3 delta = position - cameraPosition;
          float distanceSq = dot(delta, delta);
          if(distanceSq >= farStart) {
            vA = 0.0; gl_PointSize = 1.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return;
          }
          // 粒が根元へ戻る時は、柱を横切る線を補間しない。
          vec4 d1 = drift, d0 = lastDrift;
          if (uGpu > 0.5) { d1 = smkPose(uClock); d0 = smkPose(uLast); }
          vec4 pose = mix(d0, d1, d0.w > d1.w ? 1.0 : uBlend);
          float t = pose.w;
          vAge = t;
          vec3 p = position + pose.xyz;
          vA = smoothstep(0.0, 0.08, t) * (1.0 - t) * (1.0 - t);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          // カメラのすぐ前の粒は消す（目の前に光った綿の塊が貼り付いて人や家を隠さない）
          // 白煙も粒を間引かずつなぐ。中景だけ薄め、皿を積んだような隙間と濃い縁を防ぐ。
          // 大きさを抑えて、粒を戻した分の描画面積が膨らまないようにする。
          float midK = distanceSq >= 2025.0 ? 0.45 : 0.0;
          if(distanceSq >= 2025.0 && soot < 0.5) vA *= 0.5;
          vA *= smoothstep(3.0, 12.0, -mv.z) * (1.0 + midK * 0.15);
          // 11/5 根元の粒も上下の間（一粒 1m×太さ）より大きく重ねる。前は 0.8 で、黒煙が間の空いた丸い玉の列に見えた（夜の燃える家）
          // 同じ太さの丸を積まず、粒ごとの種で幅を散らす。面積の平均と粒数は保つ。
          float width = sqrt(0.72 + 0.56 * fract(seed.x * 17.31));
          // 11/18 K365：中ほどの距離で、根元の粒が細く見えず、黒煙が炎から離れて宙に浮く丸い玉に見えた（千石堀の燃える家・140m）。根元を太くし、上の太さは今のまま
          gl_PointSize = (3.4 + t * 3.8) * seed.y * width * scale / -mv.z * (1.0 + midK * 0.8);
          // 11/18 K365：燃える建物の黒煙が風で本人へ流れると、近い粒が画面の倍の大きさで重なり、画面全体が一色の板になった（本能寺60秒）。
          //   画面の半分より大きく写る粒は薄め、画面より大きい粒はほぼ消す（煙の中は縁の流れる粒で見せる）。数・形は同じ
          vA *= 1.0 - 0.92 * smoothstep(0.45, 1.05, gl_PointSize / viewH);
          gl_Position = projectionMatrix * mv;
        }`,
      // 煙の連番の絵（world_haze.js の smokeBook）が届いたら、昇るほど膨らんでちぎれるコマを選ぶ
      fragmentShader: `uniform sampler2D map, book; uniform vec3 color; uniform float uBook, uNight; varying float vA; varying float vSoot; varying float vAge;
        void main(){
          float a = texture2D(map, gl_PointCoord).a; float lit = 1.0;
          if (uBook > 0.5) {
            float f = clamp(vAge, 0.0, 1.0) * 15.0, f0 = floor(f), f1 = min(f0 + 1.0, 15.0);
            vec2 pc = gl_PointCoord;
            vec2 lu = clamp(vec2(pc.x, 1.0 - pc.y), 0.02, 0.98) * 0.25;
            vec4 s = mix(texture2D(book, lu + vec2(mod(f0, 4.0), 3.0 - floor(f0 / 4.0)) * 0.25), texture2D(book, lu + vec2(mod(f1, 4.0), 3.0 - floor(f1 / 4.0)) * 0.25), f - f0);
            // 11/18 K365：連番の若いコマは小さく薄く、根元の煙が見えず炎と煙の間が空いた。若い粒は柔らかい玉の絵で濃さを補う
            a = mix(max(a * 0.8, s.a), s.a / (1.0 - 0.55 * vAge * vAge) * 0.85, smoothstep(0.05, 0.3, vAge)); lit = 0.7 + 0.45 * s.r;
          }
          // 夜の火事の黒煙は、根元ほど下の炎に照らされて橙に光る（写真の夜の火事。黒い玉が夜空に浮かない）
          vec3 c = mix(color, vec3(0.065, 0.058, 0.052), vSoot) * lit + vec3(0.2, 0.075, 0.02) * vSoot * uNight * (1.0 - smoothstep(0.02, 0.3, vAge));
          gl_FragColor = vec4(c, a * vA * mix(0.42, 0.62, vSoot) * 0.8); if (gl_FragColor.a < 0.004) discard; }`,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    const vh = new THREE.Vector2();
    pts.onBeforeRender = (renderer) => { mat.uniforms.viewH.value = Math.max(1, renderer.getDrawingBufferSize(vh).y); };
    this.scene.add(pts);
    // 遠景用の柱は準備時に絵へ重ね焼きし、本番は一枚だけ塗る。
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    for (let i = 0; i < 16; i++) {
      const t = i / 16, x = 32 + Math.sin(i * 2.4) * t * 9, y = 119 - t * 106, r = 5 + t * 22;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,255,255,${0.26 * (1 - t)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 64, 128);
    }
    const colTex = new THREE.CanvasTexture(canvas);
    // K2011：遠くの柱も、煙のコマを下から若い順に積んで描き直す（読めるまでは上の丸の重ね）。札の数は同じ
    if (K2011FX) {
      const im = new Image();
      im.onload = () => {
        ctx.clearRect(0, 0, 64, 128);
        const c = im.width / 4;
        for (let i = 0; i < 9; i++) {
          const t = i / 8, f = Math.round(3 + t * 11), w = 22 + t * 40;
          ctx.globalAlpha = 0.75 * (1 - 0.6 * t);
          ctx.drawImage(im, (f % 4) * c, Math.floor(f / 4) * c, c, c, 32 + Math.sin(i * 2.4) * t * 8 - w / 2, 114 - t * 88 - w / 2, w, w);
        }
        ctx.globalAlpha = 1; colTex.needsUpdate = true;
      };
      im.src = new URL('../assets/tex/fx_smoke.png', import.meta.url).href;
    }
    const far = new EffectSprites(this.scene, colTex, CAP);
    pts.userData.smokeColPts = true;   // 印：やり直しの後、今の控え（world.smokeCol）でない煙の柱の束を外す
    this.smokeCol = { pts, pos, seed, soot, drift, lastDrift, far, levels: new Uint8Array(CAP).fill(3), acc: 0, clock: 0, n: 0, CAP, PER };
  }

  // 煙の柱を足す（x, y, z は煙の出る所）。o.size で太さ
  addSmokeColumn(x, y, z, o = {}) {
    if (!this.smokeCol) this.buildSmokeColumns();
    const S = this.smokeCol;
    if (S.n >= S.CAP) return null;
    const i0 = S.n * S.PER, ph = Math.random();
    for (let k = 0; k < S.PER; k++) {
      const i = i0 + k;
      S.pos[i * 3] = x; S.pos[i * 3 + 1] = y; S.pos[i * 3 + 2] = z;
      S.seed[i * 2] = ph + (k + (Math.random() - .5) * .9) / S.PER; S.seed[i * 2 + 1] = o.size || 1;   // 11/8 等間隔の玉の列にしない
      S.soot[i] = o.black ? 1 : 0;
    }
    const sprite = S.far.add(this.scene);
    sprite.position.set(x, y + 7 * (o.size || 1), z);
    sprite.scale.set(9 * (o.size || 1), 18 * (o.size || 1), 1);
    sprite.userData.color = new THREE.Color();
    S.n++;
    const g = S.pts.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.seed.needsUpdate = true;
    g.attributes.soot.needsUpdate = true;
    g.setDrawRange(0, S.n * S.PER);
    return S.n - 1;
  }

  // 手持ちの小さな煙だけ発生元を追わせる。粒と属性の入れ物は作り直さない。
  moveSmokeColumn(id, x, y, z) {
    const S = this.smokeCol;
    if (!S || id == null || id < 0 || id >= S.n) return;
    for (let k = 0; k < S.PER; k++) {
      const i = (id * S.PER + k) * 3;
      S.pos[i] = x; S.pos[i + 1] = y; S.pos[i + 2] = z;
    }
    S.far.list[id].position.set(x, y + 7 * S.seed[id * S.PER * 2 + 1], z);
    S.pts.geometry.attributes.position.needsUpdate = true;
  }

  // 煙の柱を消す（addSmokeColumn の返り値を渡す）
  removeSmokeColumn(id) {
    const S = this.smokeCol;
    if (!S || id == null) return;
    if (id < 0 || id >= S.n) return;
    S.far.list[id].visible = false;
    for (let k = 0; k < S.PER; k++) S.pos[(id * S.PER + k) * 3 + 1] = -9999;
    S.pts.geometry.attributes.position.needsUpdate = true;
  }


  updateSmokeColumns(dt) {
    const S = this.smokeCol, camera = this.camRef, tick = 1 / 15;
    if (!S.n) return;
    // 熱の兆しがあれば中景の六粒を一枚へ。四十五歩以内の煙と兵の見た目は保つ。
    const farStart = (window.__heatBackgroundLevel || window.__heatLevel || 0) >= 1 ? 2025 : 14400;
    S.pts.material.uniforms.farStart.value = farStart;
    S.acc += dt;
    const steps = Math.floor(S.acc / tick);
    S.acc -= steps * tick;
    if (!SETTINGS.reduceMotion) S.clock += steps * tick;
    S.pts.material.uniforms.uBlend.value = S.acc / tick;
    const gpu = K1217SMK && window.__apx?.k1217smk !== 0, U = S.pts.material.uniforms;
    U.uGpu.value = gpu ? 1 : 0;
    if (gpu) { U.uClock.value = S.clock; U.uLast.value = SETTINGS.reduceMotion ? S.clock : Math.max(0, S.clock - tick); U.uGust.value.set(WIND_STATE.dirX * WIND_STATE.gust, WIND_STATE.dirZ * WIND_STATE.gust); }
    S.pts.material.uniforms.uNight.value = this.timeKey === 'night' ? 1 : this.timeKey === 'dusk' ? 0.5 : 0;
    let before = 0, after = 0, farCount = 0, changed = false;
    for (let id = 0; id < S.n; id++) {
      const i = id * S.PER, j = i * 3, sp = S.far.list[id];
      const active = S.pos[j + 1] > -9000;
      const d2 = camera ? (S.pos[j] - camera.position.x) ** 2 + (S.pos[j + 1] - camera.position.y) ** 2 + (S.pos[j + 2] - camera.position.z) ** 2 : 0;
      const level = !active || d2 >= farStart ? 2 : d2 >= 2025 ? 1 : 0;
      const switched = level !== S.levels[id]; S.levels[id] = level;
      // 中景も描く二十四粒をすべて動かす。間引くと古い位置の粒が皿状に残る。
      if (!gpu && level < 2 && (steps || switched)) {
        for (let k = 0; k < S.PER; k++) {
          const at = i + k, q = at * 4, phase = S.seed[at * 2], size = S.seed[at * 2 + 1];
          // 通常は前回の結果を使い、形の切替時だけ前の刻みも求め直す。
          const both = switched || steps > 1;
          if (!both) for (let c = 0; c < 4; c++) S.lastDrift[q + c] = S.drift[q + c];
          for (let endpoint = both ? 0 : 1; endpoint < 2; endpoint++) {
            const pose = endpoint ? S.drift : S.lastDrift;
            const clock = !endpoint && !SETTINGS.reduceMotion ? Math.max(0, S.clock - tick) : S.clock;
            const t = (clock * 0.045 + phase) % 1;
            pose[q] = WIND_STATE.dirX * WIND_STATE.gust * t * t * 12 * size + Math.sin(t * 9 + phase * 30) * (0.4 + 0.5 * size) * t;
            pose[q + 1] = t * 16 * size;
            pose[q + 2] = WIND_STATE.dirZ * WIND_STATE.gust * t * t * 12 * size + Math.cos(t * 7 + phase * 20) * (0.4 + 0.5 * size) * t;
            pose[q + 3] = t;
          }
        }
        changed = true;
      }
      sp.visible = active && level === 2;
      if (active) { before += S.PER; after += level < 2 ? S.PER : 1; }
      if (sp.visible) {
        farCount++;
        sp.userData.color.copy(S.pts.material.uniforms.color.value).lerp(SMOKE_SOOT, S.soot[i]);
        const size = S.seed[i * 2 + 1];
        sp.position.x = S.pos[j] + WIND_STATE.dirX * WIND_STATE.gust * size * 3;
        sp.position.z = S.pos[j + 2] + WIND_STATE.dirZ * WIND_STATE.gust * size * 3;
      }
    }
    if (changed) S.pts.geometry.attributes.drift.needsUpdate = S.pts.geometry.attributes.lastDrift.needsUpdate = true;
    S.pts.visible = after > farCount;
    S.far.mesh.visible = farCount > 0;
    S.pts.userData.layersBefore = before; S.pts.userData.layersAfter = after;
  }
}
