import * as THREE from 'three';
const TX_RG = typeof location !== 'undefined' && /[?&]f84open=1(&|$)/.test(location.search) && !/[?&]k1228tx=0(&|$)/.test(location.search) && !/[?&]k1228txx=[\w,]*\brg\b/.test(location.search);   // 12/28 k1228_tex.js の K1228TX('rg') と同じ（試しは頭の一行しか外さないので取り込みにしない）

// 固定物は支度中に深度を描き、地形へ投影した柔らかな影を一枚に保存する。
// 遊んでいる間は地面でこの絵を一度読むだけ。兵・馬・幟は焼き込まない。
export class StaticLight {
  constructor(world) {
    this.world = world;
    this.uniforms = { tStaticLight: { value: null }, uStaticReady: { value: 0 }, uStaticHalf: { value: world.half } };
    this.ready = false;
    this.count = 0;
    this.structStates = new WeakMap();
    this.structureVersion = 0;
    this.structureAt = Infinity;
    this.pending = null;
    this.retiredInstances = [];
  }
  // 暗い戦（夜・雨・逆光・曇天）で兵が黒く潰れないよう、空からの返りの下限をそろえる。
  // 戦の側が光を直接変えた後にも毎コマ当てる。光も影も増やさず、半球光の強さだけ上げる。
  // 空の色（上）と土の色（下）の差は残すので、平たい灰色にはならない。
  lightFloor() {
    const w = this.world, h = w.hemi, f = w.nightFill, s = w.sun;
    if (!h || w.def?.noLightFloor) return;
    const lum = c => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    const hl = lum(h.color);
    if (hl <= 0.02) return;
    const amb = h.intensity * hl + (f ? f.intensity * lum(f.color) : 0);
    const direct = s ? s.intensity * lum(s.color) : 0;
    // 日が弱いほど（夜・雨・日の向こう側）空の返りを厚くする
    // 11/02 夜はさらに一段（月の陰の側を見る事が多く、兵の背・切岸・軒下が携帯で黒く潰れた：手取川・三木・鳥取）。光・影は増やさない
    //   11/6 共通の係：夜は下限を下げる（四6「夜の戦は夜に」。夜の上乗せ 0.3 と増感 1.9 倍が重なり、月夜の兵が昼の曇りのように白く浮いていた。
    //   根白坂・岩村・木津川口・有岡の頼み）。月の当たる面と篝火の照りはそのまま残し、陰の側だけ沈める
    const nightK = Math.min(1, w.nightU?.value || 0);
    const min = (0.62 + Math.max(0, 1 - direct) * 0.22) * (1 - 0.5 * nightK);
    if (amb >= min) return;
    h.intensity = Math.min(h.intensity * 2.2 + 0.25, h.intensity + (min - amb) / hl);
  }
  update(renderer, structs = null) {
    this.releaseInstances();
    const w = this.world;
    this.lightFloor();
    // 門や柵が変わった時は、倒れる動きが落ち着いてから一度だけ焼き直す。
    if (structs) for (const s of structs) {
      const state = (s.alive ? 1 : 0) | (s.opened ? 2 : 0) | (s.mesh?.visible ? 4 : 0);
      if (this.structStates.get(s) !== state) {
        this.structStates.set(s, state);
        if (this.ready) this.structureAt = (w.time || 0) + 2;
      }
    }
    if ((w.time || 0) >= this.structureAt) { this.structureVersion++; this.structureAt = Infinity; }
    // 移ろいの途中を毎コマ焼かず、時刻の段と移ろいの完了で焼き直す。
    const stage = w.dayClock?.label, fading = !!w.fade, version = w.scene.userData.staticShadowVersion || 0;
    const key = this.pending;
    if (key && (key.timeKey !== w.timeKey || key.stage !== stage || key.fading !== fading || key.version !== version || key.structures !== this.structureVersion)) {
      key.work.return(); this.pending = null;
    }
    if (this.ready && this.timeKey === w.timeKey && this.stage === stage && this.fading === fading && this.version === version && this.bakedStructureVersion === this.structureVersion) return;
    if (this.ready) {
      const job = this.pending || (this.pending = { work: this.prepare(), timeKey: w.timeKey, stage, fading, version, structures: this.structureVersion });
      // 直前の影を使いながら、景物の複製と囲みの集計を一コマ32節・約1msまでに分ける。
      const start = performance.now();
      try {
        for (let n = 0; n < 32; n++) {
          const step = job.work.next();
          if (step.done) {
            this.pending = null;
            this.bake(renderer, step.value);
            break;
          }
          // 束の詰め込みを三十二株進めたら、時間に余裕があっても次のコマへ渡す。
          if (step.value === true || performance.now() - start >= 1) return;
          if (n === 31) return;
        }
      } catch (e) {
        job.work.return(); this.pending = null; throw e;
      }
    } else this.bake(renderer);
    this.timeKey = w.timeKey; this.stage = stage; this.fading = fading; this.version = version; this.ready = true; this.bakedStructureVersion = this.structureVersion;
  }
  *prepare() {
    const w = this.world, scene = new THREE.Scene();
    const bounds = new THREE.Box3(), part = new THREE.Box3(), instanceBox = new THREE.Box3();
    const instanceMatrix = new THREE.Matrix4();
    const meshes = [], instances = [], originals = new Map(), same = new Map();
    let complete = false;
    try {
      // 視点による株の詰め替え・遠景の葉への交換を焼いた影へ持ち込まない。
      for (const group of w.cullList || []) for (const source of group.orig) {
        yield;
        originals.set(source.m, source.mat);
      }
      // 開戦前は兵の自前の行列更新も済ませ、姿の支度へ未更新を持ち越さない。
      // 遊んでいる間の焼き直しだけ、固定物を親から順に更新する。
      if (!this.ready) w.scene.updateMatrixWorld(true);
      else w.scene.updateWorldMatrix(true, false);
      const visit = o => {
        const d = o.userData;
        if (!o.visible && !originals.has(o) && !d?.materialViewHidden) return true;
        if (o._armyUnit || o.isSkinnedMesh || o.isBone || d?.flag || d?.armyBatch || d?.unitShadowBatch ||
            o.name === 'unitBatch' || o.material?.userData?.armyU || o.isPoints || o.isSprite) return true;
        if (this.ready || originals.has(o)) o.updateWorldMatrix(false, false);
        if (o.isMesh && (o.castShadow || o._sceneryCastShadow) && o !== w.terrain) {
          const original = originals.get(o);
          const count = original ? original.length / 16 : o.count;
          const geometry = d?.staticShadowGeometry || o.geometry;
          const m = o.isInstancedMesh ? new THREE.InstancedMesh(geometry, o.material, 0) : new THREE.Mesh(geometry, o.material);
          if (o.isInstancedMesh) {
            instances.push(m);
            // 単位行列を全株分作って上書きする二度の全件処理を避ける。
            // 写す仕事は下の囲みの計算と一緒に三十二株ずつ進める。
            m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(count * 16), 16);
            m.count = count;
          }
          m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld);
          m.castShadow = true; m.frustumCulled = false;
          // 11/21 K564（長島：焼き直しのコマに同じ形の網を一つずつ百十五回描き、描く回数が三百を越えた）：束でない網は、同じ形・同じ材質ごとに
          //   後で一つの束（InstancedMesh）にまとめて焼く（影の絵は同じ）。囲みの計算にはこの網をそのまま使う
          if (o.isInstancedMesh) scene.add(m);
          else { const key = geometry.uuid + '|' + (Array.isArray(o.material) ? o.material.map((x) => x.uuid).join(',') : o.material?.uuid); let L = same.get(key); if (!L) same.set(key, L = []); L.push(m); }
          meshes.push(o);
          return m;
        }
        return false;
      };
      // 節ごとに再帰の生成器を作らず、三つの巡回用配列を使い回す。
      const nodes = [], indices = [], moving = [];
      for (const root of w.scene.children) {
        nodes.push(root); indices.push(-1); moving.push(false);
        while (nodes.length) {
          const at = nodes.length - 1, o = nodes[at];
          if (indices[at] < 0) {
            yield;
            const mesh = visit(o);
            moving[at] = mesh === true; indices[at] = 0;
            if (mesh && mesh !== true) {
              if (o.isInstancedMesh) {
                const data = mesh.instanceMatrix.array, source = originals.get(o) || o.instanceMatrix.array;
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                // 株の多い一束も、囲みの計算を三十二株ずつに分ける。
                // 囲みと行列の入れ物は株ごとに作らない。
                const box = mesh.boundingBox = new THREE.Box3();
                for (let i = 0; i < mesh.count; i++) {
                  if (i % 32 === 0) {
                    yield mesh.count > 32;
                    data.set(source.subarray(i * 16, Math.min(mesh.count, i + 32) * 16), i * 16);
                  }
                  const offset = i * 16;
                  instanceMatrix.fromArray(data, offset);
                  instanceBox.copy(o.geometry.boundingBox).applyMatrix4(instanceMatrix);
                  box.union(instanceBox);
                }
                mesh.instanceMatrix.needsUpdate = true;
                part.copy(box).applyMatrix4(mesh.matrix);
              } else part.setFromObject(mesh);
              bounds.union(part);
            }
          }
          if (moving[at] !== true && indices[at] < o.children.length) {
            nodes.push(o.children[indices[at]++]); indices.push(-1); moving.push(false);
          } else {
            const skipped = moving.pop();
            nodes.pop(); indices.pop();
            // 子に動く物があっても、残りの兄弟は引き続き調べる。
            if (nodes.length && skipped) moving[nodes.length - 1] = 2;
            else if (!nodes.length) root.userData.bakedShadowRoot = !skipped && !root.isLight && !root.isCamera;
          }
        }
      }
      for (const L of same.values()) {
        if (L.length === 1) { scene.add(L[0]); continue; }
        yield;
        // 全株の単位行列を作ってから上書きせず、空の束へ三十二株ずつ詰める。
        // 途中で取り消されても返せるよう、書き込み前に返却の一覧へ入れる。
        const im = new THREE.InstancedMesh(L[0].geometry, L[0].material, 0);
        im.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 16), 16);
        im.count = L.length;
        instances.push(im);
        for (let i = 0; i < L.length; i++) {
          im.setMatrixAt(i, L[i].matrix);
          if ((i + 1) % 32 === 0) yield true;
        }
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = true; im.frustumCulled = false;
        scene.add(im);
      }
      complete = true;
      return { scene, bounds, meshes, instances };
    } finally {
      // 時刻の変更・戦の終了で途中の仕事を捨てても、共有する形と材質は返さない。
      if (!complete) {
        // 時刻の切替で準備を取り消しても、戦中の返却を一コマへ集めない。
        // 開戦前はその場で返し、戦の終了時は dispose が待ちも全て返す。
        if (this.ready) for (const m of instances) this.retiredInstances.push(m);
        else for (const m of instances) m.dispose();
        scene.clear();
      }
    }
  }
  bake(renderer, prepared = null) {
    // 開戦前は全景物をそろえる。遊んでいる間の焼き直しだけ分割する。
    if (!prepared) {
      const work = this.prepare();
      let step;
      do { step = work.next(); } while (!step.done);
      prepared = step.value;
    }
    const w = this.world, { scene, bounds, meshes, instances } = prepared;
    // 深度画像は投影までの一時領域。支度後の人物・材質の準備へ持ち越さない。
    // 地形の配列は下で使い回し、焼き直し時の再送信は減らしたままにする。
    const sun = new THREE.DirectionalLight();
    const source = w.terrain.geometry;
    // 地面は画面外の面を省く前の格子で焼く。元の描画用の索引は触らない。
    // 山城で作り直した地形にも、格子の寸法ではなく実際の頂点と面を使う。
    const index = source.userData.terrainViewIndex || source.index?.array;
    // 12/12 クラウドさ（重さ・perf_audit_1211）：戦の中の焼き直し（門・柵が倒れた二秒後・時刻の段）のたびに、地形の頂点の写し・索引の写し・
    //   面の向き（computeVertexNormals）を一コマで作り直し、高遠で一回の焼きが一コマを長く止めていた。地形が同じ間は写しを取っておき使い回す
    //   （作り直した地形・頂点を書き換えた時は作り直す。?k1212sl=0 で前）
    const KEEP = !(typeof location !== 'undefined' && /[?&]k1212sl=0/.test(location.search));
    const pv = source.attributes.position, gc = this._ground;
    let ground = KEEP && gc && gc.src === source && gc.pos === pv && gc.ver === pv.version && gc.idx === index ? gc.geo : null;
    const fresh = !ground;
    if (fresh) {
      if (gc) { gc.geo.dispose(); this._ground = null; }
      ground = new THREE.BufferGeometry();
      ground.setAttribute('position', pv.clone());
      if (index) ground.setIndex(new THREE.BufferAttribute(index.slice(), 1));
    }
    // 12/05 クラウド sune 持ち主：低い日（明け方・夕の十度余り）で、地面が自分の影の深さに負けて斜めの縞と升目の斑（焼いた絵の三分の一 m ごと）が
    //   草の上に出た（sune 232秒の焼いた絵を読んで見た）。地の傾きと日の向きから偏りを足す（傾いた面ほど深さの差が大きい）。?slopebias=0 で前
    const slopeBias = !(typeof location !== 'undefined' && /[?&]slopebias=0/.test(location.search));
    if (fresh) {
      if (slopeBias) ground.computeVertexNormals();
      ground.computeBoundingBox();
      if (KEEP) this._ground = { src: source, pos: pv, ver: pv.version, idx: index, geo: ground };
    }
    // 遠景の山や空の飾りで的を広げず、戦場の地面を細かく焼く。
    bounds.min.x = Math.max(bounds.min.x, -w.half); bounds.min.z = Math.max(bounds.min.z, -w.half);
    bounds.max.x = Math.min(bounds.max.x, w.half); bounds.max.z = Math.min(bounds.max.z, w.half);
    bounds.union(ground.boundingBox);
    // 12/12 クラウド t08 持ち主（重さ・_f18_spike 根白坂 69.5秒の一コマ 75ms のうち getProgramParameter 40 標本）：焼き直しのたびに材質を作って捨てると
    //   three が GPU の組み（program）も返し、次の焼きの一コマで作り直していた（戦の中の門・柵の倒れの二秒後に引っかかり）。三つの材質を取っておき使い回す
    //   （中身・絵は同じ。?k1212slm=0 で前）
    const KM = !(typeof location !== 'undefined' && /[?&]k1212slm=0/.test(location.search));
    const MC = KM ? (this._mats || (this._mats = {})) : {};
    const depthMaterial = MC.depth || (MC.depth = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    const terrainShadow = new THREE.Mesh(ground, depthMaterial);
    terrainShadow.castShadow = true; terrainShadow.frustumCulled = false; scene.add(terrainShadow);
    const center = bounds.getCenter(new THREE.Vector3());
    const radius = Math.max(1, bounds.getSize(new THREE.Vector3()).length() * 0.5 + 4);
    sun.target.position.copy(center);
    sun.position.copy(w.sunOffset).normalize().multiplyScalar(radius * 2).add(center);
    sun.updateMatrixWorld(true); sun.target.updateMatrixWorld(true);
    const shadow = sun.shadow, camera = shadow.camera;
    camera.left = camera.bottom = -radius; camera.right = camera.top = radius;
    camera.near = 1; camera.far = radius * 4; camera.updateProjectionMatrix();
    shadow.mapSize.set(2048, 2048); shadow.autoUpdate = false; shadow.needsUpdate = true;
    sun.castShadow = true; scene.add(sun, sun.target);
    scene.updateMatrixWorld(true);
    const saved = { enabled: renderer.shadowMap.enabled, auto: renderer.shadowMap.autoUpdate,
      needs: renderer.shadowMap.needsUpdate, target: renderer.getRenderTarget(),
      face: renderer.getActiveCubeFace(), mip: renderer.getActiveMipmapLevel(),
      viewport: renderer.getViewport(new THREE.Vector4()), scissor: renderer.getScissor(new THREE.Vector4()),
      scissorTest: renderer.getScissorTest(), clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() };
    let material, depthOnly;
    try {
      renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
      if (!this.target) this.target = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...(TX_RG ? { format: THREE.RGFormat } : {}) });   // 12/28 1.14：読むのは赤と緑だけ（下の .rg）なので二つの口だけ持つ（4→2MB・値は同じ）
      renderer.setRenderTarget(this.target); renderer.setScissorTest(false);
      // 通常の描画口で内部の状態を用意してから影を描く。影だけの直接呼び出しは支度中に落ちる。
      // 景物の画面用の材質は焼かず、共通の軽い材質に置き換える。
      depthOnly = MC.only || (MC.only = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
      scene.overrideMaterial = depthOnly;
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      // 影の図が作られない時（iPhone の真似の描く bot で設楽原の支度が止まった 10/28）は焼かずに戻る。地面はそのままの明るさ。
      if (!shadow.map) return;
      const UN = { depthMap: { value: shadow.map.texture }, shadowMatrix: { value: shadow.matrix }, halfSize: { value: w.half },
          texel: { value: new THREE.Vector2(1 / shadow.mapSize.x, 1 / shadow.mapSize.y) },
          depthBias: { value: 0.08 / (camera.far - camera.near) },
          sunDir: { value: w.sunOffset.clone().normalize() },
          slopeK: { value: slopeBias ? (2 * radius / shadow.mapSize.x) / (camera.far - camera.near) : 0 } };
      if (MC.bake) { for (const k in UN) MC.bake.uniforms[k].value = UN[k].value; material = MC.bake; }
      else material = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide,
        uniforms: UN,
        vertexShader: `uniform mat4 shadowMatrix; uniform float halfSize; uniform vec3 sunDir; uniform float slopeK; varying vec4 vShadow; varying float vSlope;
          void main() { vShadow = shadowMatrix * vec4(position, 1.0);
            float c = clamp(dot(normalize(normal), sunDir), 0.12, 1.0); vSlope = slopeK * sqrt(1.0 - c * c) / c;
            gl_Position = vec4(position.x / halfSize, position.z / halfSize, 0.0, 1.0); }`,
        fragmentShader: `#include <packing>
          uniform sampler2D depthMap; uniform vec2 texel; uniform float depthBias; varying vec4 vShadow; varying float vSlope;
          void main() {
            vec3 p = vShadow.xyz / vShadow.w; float shade = 0.0; float ambient = 0.0;
            if (all(greaterThanEqual(p, vec3(0.0))) && all(lessThanEqual(p, vec3(1.0)))) {
              for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
                vec2 offset = vec2(float(x), float(y)) * texel;
                shade += step(unpackRGBAToDepth(texture2D(depthMap, p.xy + offset * 1.4)), p.z - depthBias - vSlope * (length(vec2(x, y)) * 1.4 + 0.7)) / 9.0;
                ambient += step(unpackRGBAToDepth(texture2D(depthMap, p.xy + offset * 4.0)), p.z - depthBias * 1.5 - vSlope * (length(vec2(x, y)) * 4.0 + 0.7)) / 9.0;
              }
            }
            gl_FragColor = vec4(1.0 - shade * 0.62, 1.0 - ambient * 0.14, 1.0, 1.0);
          }` });
      if (KM) MC.bake = material;
      scene.clear(); scene.add(new THREE.Mesh(ground, material));
      renderer.shadowMap.enabled = false;
      renderer.setRenderTarget(this.target); renderer.setScissorTest(false);
      renderer.setClearColor(0xffffff, 1); renderer.clear();
      renderer.render(scene, camera);
      this.uniforms.tStaticLight.value = this.target.texture;
      this.uniforms.uStaticReady.value = 1;
      for (const o of meshes) { o._sceneryCastShadow = true; o.castShadow = false; }
      this.count++;
    } finally {
      renderer.shadowMap.enabled = saved.enabled; renderer.shadowMap.autoUpdate = saved.auto;
      renderer.shadowMap.needsUpdate = saved.needs;
      renderer.setRenderTarget(saved.target, saved.face, saved.mip);
      renderer.setViewport(saved.viewport); renderer.setScissor(saved.scissor); renderer.setScissorTest(saved.scissorTest);
      renderer.setClearColor(saved.clear, saved.alpha);
      shadow.dispose();
      if (MC.bake) MC.bake.uniforms.depthMap.value = null;
      if (!KM) { depthMaterial.dispose(); depthOnly?.dispose(); material?.dispose(); }
      // 同じ地形のGPU配列を返して再送信する往復も止める。変更時と戦の終了時に返す。
      if (!KEEP) ground.dispose();
      // 形と材質は本体と共用。網自身の描画用の持ち物だけ返す。
      // 焼き直し直後に全ての網の描画資源を返さず、次のコマから少しずつ返す。
      // 形と材質は共有なので触らない。開戦前の返却は支度中に終える。
      if (this.ready) for (const m of instances) this.retiredInstances.push(m);
      else for (const m of instances) m.dispose();
      scene.clear();
    }
  }
  releaseInstances(all = false) {
    const queue = this.retiredInstances, start = performance.now();
    for (let n = 0; queue.length && (all || n < 4); n++) {
      queue.pop().dispose();
      if (!all && performance.now() - start >= 0.5) break;
    }
  }
  compile(shader) {
    Object.assign(shader.uniforms, this.uniforms);
    shader.fragmentShader = 'uniform sampler2D tStaticLight; uniform float uStaticReady, uStaticHalf;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 staticUV = vWP.xz / (uStaticHalf * 2.0) + 0.5;
      vec2 staticShade = mix(vec2(1.0), texture2D(tStaticLight, clamp(staticUV, 0.0, 1.0)).rg, uStaticReady);
      // 固定物の影で空からの返りまで消さず、入口と足場の暗部を残す。
      outgoingLight *= mix(1.0, staticShade.x, 0.65) * staticShade.y;
      #include <opaque_fragment>`);
  }
  dispose() { this._ground?.geo.dispose(); this._ground = null; if (this._mats) { for (const k in this._mats) this._mats[k].dispose(); this._mats = null; } this.pending?.work.return(); this.pending = null; this.releaseInstances(true); this.target?.dispose(); this.target = null; this.uniforms.tStaticLight.value = null; this.uniforms.uStaticReady.value = 0; this.ready = false; }
}
