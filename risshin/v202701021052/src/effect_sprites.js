import * as THREE from 'three';
import { S } from './settings.js';
const K1217ES = typeof location === 'undefined' || !/[?&]k1217es=0(&|$)/.test(location.search);

// 遠景の絵札を一回で描く。元の Sprite は移動・消灯・片付けの窓口として残す。
export class EffectSprites {
  // fx（K2011・?k2011fx=1 の時だけ渡る）：コマの絵 { book, uBook } を束の中で読む。kind 'flame'＝置き場と時計で輪に回す・'dust'＝札の幅から年を読む。
  //   描く回数・属性は増やさない。渡さなければ前と同じ描き方
  constructor(scene, map, capacity, fx = null) {
    this.capacity = capacity; this.list = []; this.material = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: true });
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.center = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2).setUsage(THREE.DynamicDrawUsage);
    this.color = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('center', this.center); g.setAttribute('size', this.size); g.setAttribute('tint', this.color); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true,
      uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: map } }]), ...(fx ? { book: fx.book, uBook: fx.uBook, uT: { value: 0 } } : {}) },
      vertexShader: `attribute vec3 center; attribute vec2 size; attribute vec4 tint; varying vec2 vUv; varying vec4 vTint;
        #include <fog_pars_vertex>
        void main(){ vUv = uv; vTint = tint; vec4 mvPosition = modelViewMatrix * vec4(center, 1.0);
          mvPosition.xy += position.xy * size; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vTint;
        #include <fog_pars_fragment>
        void main(){ gl_FragColor = texture2D(map, vUv) * vTint; if(gl_FragColor.a < 0.004) discard;
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` });
    if (fx) {
      const flame = fx.kind === 'flame';
      // 炎：置き場ごとに位相をずらして毎秒十二コマで輪に回す（札は動かないので位相は保たれる）。土煙：dustTick の幅 8〜18 が年 0〜1
      m.vertexShader = m.vertexShader.replace('varying vec4 vTint;', 'varying vec4 vTint; varying float vF; uniform float uT;')
        .replace('vUv = uv;', flame
          ? 'vUv = uv; vF = mod(uT * 12.0 + fract(sin(dot(center.xz, vec2(12.9898, 78.233))) * 43758.5453) * 16.0, 16.0);'
          : 'vUv = uv; vF = clamp((size.x - 8.0) / 10.0, 0.0, 1.0) * 15.0;');
      const next = flame ? 'mod(f0 + 1.0, 16.0)' : 'min(f0 + 1.0, 15.0)';
      m.fragmentShader = m.fragmentShader.replace('uniform sampler2D map;', 'uniform sampler2D map, book; uniform float uBook; varying float vF;')
        .replace('gl_FragColor = texture2D(map, vUv) * vTint;', `gl_FragColor = texture2D(map, vUv) * vTint;
          if (uBook > 0.5) {
            float f0 = floor(vF), f1 = ${next};
            vec2 lu = clamp(vec2(${flame ? '0.5 + (vUv.x - 0.5) * 0.75' : 'vUv.x'}, vUv.y), 0.01, 0.99) * 0.25;
            vec4 s = mix(texture2D(book, lu + vec2(mod(f0, 4.0), 3.0 - floor(f0 / 4.0)) * 0.25), texture2D(book, lu + vec2(mod(f1, 4.0), 3.0 - floor(f1 / 4.0)) * 0.25), vF - f0);
            ${flame
              ? 'gl_FragColor = vec4(pow(s.rgb, vec3(1.6)), s.a) * vTint;'
              // 土の色は前の絵（176,156,120）を直線の値で。年を取るほど薄れる
              : 'gl_FragColor = vec4(vec3(0.43, 0.33, 0.19) * (0.65 + 0.6 * s.r), s.a * 0.65 * (1.0 - 0.6 * vF / 15.0)) * vTint;'}
          }`);
    }
    base.dispose();
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    // 11/20 K470 クラウド38（cloud-20 の ukicheck「関ヶ原で浮いた板 3」）：束の入れ物は形が原点の一枚の板なので、浮いた物の関所（ukiscan.js）が
    //   原点の地面の上に浮いた板と数えていた。中身は遠くの煙と火（宙にあってよい物）なので、名で見分けられるようにする（描き方は変えない）
    this.mesh.name = 'effect_sprites';
    this.mesh.userData.effectOwner = this;   // やり直しの後、今の持ち主でない束を外す時に、窓口の絵札も一緒に外す（battle_retry.js F44STD）
    this.mesh.userData.noFreeze = true;
    const order = [], farther = (a, b) => b.userData.effectDepth - a.userData.effectDepth;
    this.mesh.onBeforeRender = (renderer, world, camera) => {
      if (fx && fx.kind === 'flame' && !S.reduceMotion) m.uniforms.uT.value = (performance.now() / 1000) % 1200;
      order.length = 0;
      const ce = camera.matrixWorld.elements;
      for (const sp of this.list) if (sp.visible && sp.parent) {
        sp.userData.effectDepth = (sp.position.x - ce[12]) ** 2 + (sp.position.y - ce[13]) ** 2 + (sp.position.z - ce[14]) ** 2;
        order.push(sp);
      }
      order.sort(farther);
      let n = 0;
      // 12/17 21 UTC クラウドか（重さ全戦共通）：中身が前と同じでも三本の入れ物を毎コマ GPU へ送り直していた（稲葉山で一コマ 4 本・同じ中身）。
      //   値を Float32 に丸めて前と比べ、変わった入れ物だけ送る（描く物・順は同じ・?k1217es=0 で前）
      if (K1217ES) {
        const ca = this.center.array, sa = this.size.array, ta = this.color.array; let dC = false, dS = false, dT = false;
        const w = (a, i, v) => { v = Math.fround(v); if (a[i] !== v) { a[i] = v; return true; } return false; };
        for (const sp of order) {
          if (!sp.visible || !sp.parent) continue;
          if (n >= this.capacity) break;
          const i3 = n * 3, i2 = n * 2, i4 = n * 4, c = sp.userData.color || sp.material.color;
          if (w(ca, i3, sp.position.x) | w(ca, i3 + 1, sp.position.y) | w(ca, i3 + 2, sp.position.z)) dC = true;
          if (w(sa, i2, sp.scale.x) | w(sa, i2 + 1, sp.scale.y)) dS = true;
          if (w(ta, i4, c.r) | w(ta, i4 + 1, c.g) | w(ta, i4 + 2, c.b) | w(ta, i4 + 3, sp.material.opacity)) dT = true;
          n++;
        }
        g.instanceCount = n; if (dC) this.center.needsUpdate = true; if (dS) this.size.needsUpdate = true; if (dT) this.color.needsUpdate = true;
        this.mesh.userData.drawnLayers = n;
        return;
      }
      for (const sp of order) {
        if (!sp.visible || !sp.parent) continue;
        if (n >= this.capacity) break;
        this.center.setXYZ(n, sp.position.x, sp.position.y, sp.position.z);
        this.size.setXY(n, sp.scale.x, sp.scale.y);
        const c = sp.userData.color || sp.material.color;
        this.color.setXYZW(n, c.r, c.g, c.b, sp.material.opacity); n++;
      }
      g.instanceCount = n; this.center.needsUpdate = this.size.needsUpdate = this.color.needsUpdate = true;
      this.mesh.userData.drawnLayers = n;
    };
    scene.add(this.mesh);
  }
  add(scene) {
    if (this.list.length >= this.capacity) {
      this.capacity *= 2;
      const g = this.mesh.geometry;
      // 古い属性の描画用の記憶も返してから、容量を増やす。
      g.dispose();
      delete g._maxInstanceCount;
      this.center = new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 3), 3).setUsage(THREE.DynamicDrawUsage);
      this.size = new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 2), 2).setUsage(THREE.DynamicDrawUsage);
      this.color = new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('center', this.center); g.setAttribute('size', this.size); g.setAttribute('tint', this.color);
    }
    const sp = new THREE.Sprite(this.material); sp.visible = false; sp.layers.disableAll();
    this.list.push(sp); scene.add(sp); return sp;
  }
  dispose(scene) {
    for (const sp of this.list) scene.remove(sp);
    this.list.length = 0; scene.remove(this.mesh);
    this.mesh.geometry.dispose(); this.mesh.material.dispose();
    this.material.map.dispose(); this.material.dispose();
  }
  remove(scene, sp) {
    scene.remove(sp); const i = this.list.indexOf(sp); if (i >= 0) this.list.splice(i, 1);
  }
}
