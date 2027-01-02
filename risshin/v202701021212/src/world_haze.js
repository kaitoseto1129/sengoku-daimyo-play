import * as THREE from 'three';
import { S as SETTINGS } from './settings.js';
import { rng } from './world_common.js';
import { EffectLayers } from './effect_layers.js';
import { WIND_STATE } from './world_weather.js';
import { smokeDepth } from './wind_smoke.js';
import { POST } from './post.js';

// 12/05 F17（重ね塗り）：霞・土煙の板は画面の塗りの三割ほどを占め、その九割余りは濃さが捨てる値（0.003 未満）で discard されていた（カメラの直前で薄めた大きな板・消えかけの粒）。
//   板ごとの濃さの上限（vA×4：下の body は年の終わりでも 2.7 未満）が捨てる値に届かない板は、頂点の段で画面の外へ畳んで塗らない。残る板も、四隅と薄い所は絵を読む前に捨てる。画は同じ。?f17od=0 で前
// 12/25 F76（?f76frag=1 以上・既定切）：霞の粒の塗りで、煙の絵のコマ（smoke_book）を読む時に捨てる二つの絵の読みを省く（答えは同じ）
const F76HAZE = /[?&]f76frag=[1-9]/.test(globalThis.location?.search || '');
const F17OD = !/[?&]f17od=0/.test(globalThis.location?.search || '');
const K1756C2 = !/[?&]k1756c2=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 K1756 C2（文句表 1-2-5 白い煙の板 18 戦）：F91 の近い大きい粒の薄れ＋画面を覆う板の薄れ（既定切）
const F91HAZE = K1756C2 || /[?&]f91haze=1(&|$)/.test(globalThis.location?.search || '');   // 12/28 F91：近い大きい硝煙の粒を薄く（既定切）
const F17HZ = !/[?&]f17hz=0/.test(globalThis.location?.search || '');
// 12/17 クラウドか（重さ全戦共通・稲葉山の GL の呼びの数）：霞・土煙・靄の板の ctr と dat は二本の静的な入れ物で、毎コマ二回・板の上限ぶん全部を送り直していた（一コマ約 2.8 回）。
//   一本の交互の入れ物（動く指定）にまとめ、描く板の数ぶんだけを一回で送る（中身と描き方は同じ・?k1217hzi=0 で前）
const SHP_OFF = /[?&]k1219shp=0/.test(globalThis.location?.search || '');
const K1217HZI = !/[?&]k1217hzi=0/.test(globalThis.location?.search || '');
// 12/13 クラウドわ（重さ・PC の GC）：煙・土煙・靄の粒は全部この一つの形（同じ欄・同じ順）で作る。形が混ざると flowVeil の読みが多形になり、小数を毎コマ箱に入れていた（試しの輪で GC 約半分・一コマの時間 約半分）
function veilNew() {
  return { fin: 0, yOff: false, rise: 0, environment: false, cosmetic: false, cy: NaN, x: 0, z: 0, t: 0, life: 1, s0: 0, s1: 0, a: 0, size: 0, alpha: 0, px: 0, py: 0, pz: 0, ps: 0, pa: 0 };
}
import { K2011FX, fxBook } from './fx_books.js';
const SMOKE_BOOK = { tex: null, book: { value: null }, uBook: { value: 0 } };

export class WorldHaze {

  // 柔らかい丸い粒の絵
  makePuffTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = this.puffTex = new THREE.CanvasTexture(c);
    // 本物らしい煙の粒の形（Kenney「Smoke Particles」の whitePuff・CC0。docs/CREDITS.md）。読めたら同じ絵へ描き直す（読めない間は丸いぼかし）
    const im = new Image();
    im.onload = () => { g.clearRect(0, 0, 64, 64); g.drawImage(im, 0, 0, 64, 64); tex.needsUpdate = true; };
    im.src = new URL('../assets/tex/smoke_puff.png', import.meta.url).href;
  }

  // 土ぼこり・泥はね：柔らかい粒が広がりながら薄れる（一粒ごとに大きさと濃さを変える）
  makePuffs(N, color, grow, alpha, drops = false, dropSize = 0.075) {
    const P = { pos: new Float32Array(N * 3), vel: new Float32Array(N * 3), life: new Float32Array(N), max: new Float32Array(N).fill(1), i: 0 };
    for (let i = 0; i < N; i++) P.pos[i * 3 + 1] = -999;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P.pos, 3));
    geo.setAttribute('life', new THREE.BufferAttribute(P.life, 1));
    geo.setAttribute('lmax', new THREE.BufferAttribute(P.max, 1));
    if (!this.puffTex) this.makePuffTex();
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { map: { value: this.puffTex }, color: { value: new THREE.Color(color) }, scale: { value: 420 }, sunDir: this.skyMat.uniforms.sunDir, sunCol: this.skyMat.uniforms.sunCol },
      // 日の方を向いて見る粒は光を通して明るく縁が光り、日を背にすると陰の色に沈む
      // 12/05 クラウド 小牧の持ち主（⑥写真 140・190秒 堀の前の田：本人の後ろのカメラのすぐ前に立った土煙・硝煙の粒一つが、画面の真ん中を覆う茶色いぼやけた丸になった）：
      //   world_smoke.js と同じく、カメラの一・二〜三・五 m 内の粒は薄めて消し、画面に大きく写る粒（二百四十画素から）も薄める（水しぶき drops は今のまま。数・形・出る時は同じ）
      vertexShader: `attribute float life; attribute float lmax; varying float vA; varying float vLit; uniform float scale; uniform vec3 sunDir; void main(){ float t = 1.0 - clamp(life / lmax, 0.0, 1.0); vA = life > 0.0 ? (1.0 - t) * smoothstep(0.0, 0.15, t) : 0.0; vec4 wp = modelMatrix * vec4(position, 1.0); vLit = pow(max(dot(normalize(wp.xyz - cameraPosition), normalize(sunDir)), 0.0), 3.0); vec4 mv = viewMatrix * wp; gl_PointSize = (${drops ? dropSize.toFixed(3) : '0.25'} + t * ${grow.toFixed(2)}) * scale / -mv.z;${drops ? '' : ' vA *= smoothstep(1.2, 3.5, -mv.z) * (1.0 - 0.9 * smoothstep(240.0, 640.0, gl_PointSize));'} gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 color, sunCol; varying float vA; varying float vLit; void main(){ vec4 t = ${drops ? 'vec4(1.0, 1.0, 1.0, 1.0 - smoothstep(0.25, 0.5, length(gl_PointCoord - 0.5)))' : 'texture2D(map, gl_PointCoord)'}; vec3 c = color * (0.85 + vLit * 0.5) + sunCol * vLit * 0.08; gl_FragColor = vec4(c, t.a * vA * ${alpha.toFixed(2)}); if (gl_FragColor.a < 0.004) discard; }`,
    });
    P.points = new THREE.Points(geo, mat);
    P.points.frustumCulled = false;
    // 11/17 K169 水しぶき：粒の大きさを描く絵の高さと画角から決める（前は 420 の決め打ちで、携帯の高い画素数では粒が一〜二画素の点になり見えなかった）。
    //   戦の定義が始めに掛けた倍（森部の 0.65 など）は初めの一コマで拾って保つ。描く回数・形は同じ。
    if (drops) {
      const sz = new THREE.Vector2();
      P.points.onBeforeRender = (renderer, scene, camera) => {
        const u = mat.uniforms.scale;
        if (P.scaleK == null) P.scaleK = u.value / 420;
        u.value = renderer.getDrawingBufferSize(sz).y * 0.5 * camera.projectionMatrix.elements[5] * P.scaleK;
      };
    }
    this.scene.add(P.points);
    return P;
  }

  buildDust() {
    // 粒は小さな点に見えないよう大きく広げて薄く（色も日なたで黄ばみすぎない土色）
    // 常時漂う土埃・泥の粒は作らず、近い乱戦の小さな板だけ別に使う
    this.dustP = null; this.mudP = null;
    // 刀根坂の着地・胴の接地で使う短命の泥だけ、固定の枠で使い回す。
    if (this.def.contactMudParticles) this.mudP = this.makePuffs(this.def.hoofMud ? 96 : 64, this.def.hoofMud ? 0x2a211a : 0x65513c, this.def.hoofMud ? 0.05 : 0.01, 0.75, true, this.def.hoofMud ? 0.13 : 0.075);   // 蹄の泥（hoofMud）は数を増やし、暗い泥色で跳ねる間に少し大きく
    // 水しぶき：川・浅瀬・水田を渡る足もとから、白く跳ねてすぐ落ちる
    this.sprayP = this.makePuffs(240, 0xd6dee0, 0.03, 0.8, true);   // 11/17 K169：渡る兵の飛沫を足したので 160→240（一回の描画のまま）
    this.buildFootWaves();
    this.dustMat = null;
    this.buildHaze();
  }


  // 波紋は一つの形・材質・固定の配列を使い回す。低画質でも一回の描画。
  buildFootWaves() {
    const N = this.def.streams?.some(st => st.sedimentWater) ? 20 : (64);
    const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
    const age = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    geo.setAttribute('waveAge', age);
    const mat = new THREE.MeshBasicMaterial({ color: 0xb4c4bf, transparent: true, opacity: 0.4, depthWrite: false, fog: true });   // 11/17 K169：0.32→0.4（渡る足もとの輪が水面の照りに埋もれた）
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute float waveAge; varying float vWaveAge; varying vec2 vWaveUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWaveAge = waveAge; vWaveUv = uv;');
      sh.fragmentShader = 'varying float vWaveAge; varying vec2 vWaveUv;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec2 q = vWaveUv * 2.0 - 1.0;
        float r = length(q), a = atan(q.y, q.x);
        float edge = 0.78 + sin(a * 5.0 + vWaveAge * 2.0) * 0.025;
        float ring = 1.0 - smoothstep(0.018, 0.065, abs(r - edge));
        // 11/17 K169：生まれたての輪の内は、脚・体に当たって砕けた白い泡（すぐ消える）。縁は泡の粒で不揃いに抜く。
        float froth = smoothstep(0.12, 0.3, r) * (1.0 - smoothstep(0.45, 0.88 + sin(a * 7.0) * 0.06, r)) * (1.0 - smoothstep(0.0, 0.45, vWaveAge)) * (0.55 + 0.45 * sin(a * 11.0 + r * 23.0));
        diffuseColor.rgb *= 1.0 + froth * 0.5;
        diffuseColor.a *= max(ring, froth * 1.8) * (1.0 - vWaveAge) * smoothstep(0.0, 0.08, vWaveAge);
        if (diffuseColor.a < 0.004) discard;`);
    };
    const mesh = new THREE.InstancedMesh(geo, mat, N);
    mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 1;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(mesh);
    this.footWaves = { mesh, age, data: new Float32Array(N * 4), dummy: new THREE.Object3D(), i: 0 };
  }

  updateFootWaves(dt) {
    const W = this.footWaves;
    if (!W) return;
    let count = 0;
    for (let i = 0; i < W.age.count; i++) {
      const j = i * 4;
      W.data[j + 3] = SETTINGS.reduceMotion ? 0 : Math.max(0, W.data[j + 3] - dt);
      const life = W.data[j + 3], t = 1 - life / 0.85;
      W.age.array[i] = t;
      W.dummy.position.set(W.data[j], W.data[j + 1], W.data[j + 2]);
      W.dummy.scale.setScalar(life > 0 ? 0.42 + t * 0.75 : 0);   // 11/17 K169：生まれたての輪を体の太さより外から始める（泡が体の陰に隠れていた）
      W.dummy.updateMatrix(); W.mesh.setMatrixAt(i, W.dummy.matrix);
      if (life > 0) count = i + 1;
    }
    W.mesh.count = count; W.mesh.visible = count > 0;
    if (count) {
      W.mesh.material.color.set(0xb4c4bf).multiply(this.hemi.color);
      W.mesh.instanceMatrix.needsUpdate = true; W.age.needsUpdate = true;
    }
  }


  // ---------------- 硝煙の名残 ----------------
  // 鉄砲の煙（兵の側で出す一瞬の煙）の跡に、低くたなびく大きな薄い煙を残す。何挺も撃つと、しばらく前が霞む
  buildHaze() {
    // 硝煙は重く、地面近くに低く溜まって横へ流れる（平たく、低い所に置く）
    // 10/28 飛躍（煙と埃）：10/24 に止めた三つを、上限を半分以下にして戻す。どれも一つの束で描く（一つ一回）
    if (this.def.dojo) { this.haze = this.dustVeil = this.mistVeil = null; this.bloodVeil = null; return; }
    this.haze = this.makeVeil(0xc2c2be, 72, 404, 0.5, undefined, true);
    this.haze.low = true;
    // 土煙：騎馬や隊が駆けた後に、低く大きく残る土色の雲（乾いた日だけ）
    //   11/5：写真の騎馬の土煙は、寄っても蹄から腰の高さに濃く写る。薄れ始めを 7m→2m に寄せ、足場の抜きも弱め、近い粒は濃さを足す（数・形・材質は同じ）
    // K1382（kaito 12/23「急に真っ白になったり、敵が消えたりするの直して…全部の対戦で」）：カメラと本人の間（6m ほど）に流れ込んだ一粒の土煙・靄が
    //   画面いっぱいを覆い、白一色で本人も敵も見えなくなった。全戦共通で、カメラから 5m 内の粒は描かず、近い粒の濃さの上乗せもやめる。?k1382=0 で前
    const K82 = !(globalThis.__k71off ? globalThis.__k71off('k1382') : /[?&]k1382=0/.test(typeof location !== 'undefined' ? location.search : ''));
    this.dustVeil = this.makeVeil(0x908572, 64, 505, 0.55, K82 ? [5, 12, 0.3, 0.8] : [2, 8, 0.3, 3], 'dust');
    // 地を這う靄：朝靄の戦・朝・雨上がりに、野の低い所を白い靄の層がゆっくり流れる（どの戦も薄く一層は敷く）
    this.mistVeil = this.makeVeil(0xe2e4e2, 36, 606, 0.3, K82 ? [5, 14] : [0.8, 8]);   // 10/28：近くの靄も見えるよう、薄れ始めをカメラの近くへ（足場の抜きもしない）
    this.mistVeil.low = true;   // 地を這う高さに（顔の高さの白い板にしない）
    // 11/20 K481（kaito「見た目の強化」・三方ヶ原の武田の突撃・k365-cloud-33）：駆けて寄せる大勢の後ろに立つ土煙だけの枠（def.chargeDust の戦だけ）。
    //   乱戦の土煙（dustVeil 64）は戦の始めから満ちていて、寄せの土煙はすぐ古い物から使い回され遠くから見えなかった。二十四粒・一つの束（描く回数は一つ）。
    //   見通し（霧の遠さ・敵を見つける遠さ）には数えない
    if (this.def.chargeDust) this.chargeVeil = this.makeVeil((this.def.muddy || 0) > 0.35 ? 0x6a5c4c : 0x9c8c72, 24, 707, 0.55, [4, 14, 0.3, 3], 'dust');   // ぬかるみの戦は暗い泥しぶきの色
    // 血の霧：打たれた所に一瞬ふっと立ち、すぐ薄れる細かな赤い霧（カメラのすぐ前でも見える）
    this.bloodVeil = null;   // 10/24：血の霧は作らない（全戦）
  }

  // 血の霧を一つ置く（y：打たれた高さ。amt：0〜1、設定の blood で強さを変えて渡す）
  bloodMist(x, y, z, amt = 1) {
    const B = this.bloodVeil;
    if (!B || amt <= 0) return;
    if (B.list.length >= B.CAP) B.list.shift();
    const gy = this.heightAt(x, z);
    this.stampBlood(x + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.8, 0.5 + amt * 0.4, 30 + amt * 30);
    B.list.push({ x, z, t: 0, life: 0.9 + Math.random() * 0.5, s0: 0.35, s1: 1.1 + amt * 0.6, a: 0.6 * amt, fin: 14, rise: (y - gy - 0.55) / 0.02, yOff: true });
  }

  // 霧の中の光の筋：日の方から地面へ斜めに差す、淡い光の帯。板を数枚だけ、筋の向きを軸にカメラへ向けて立てる
  // 木立と城に位置を固定し、近い三か所の板を使い回す
  buildShafts() {
    const N = 3, RANGE = 75, R = rng((this.def.seed || 3) * 7 + 11);
    const quad = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = quad.index; geo.setAttribute('position', quad.attributes.position);
    const ofs = new Float32Array(N * 3), dat = new Float32Array(N * 3);
    // 木と城の実際の場所を拾う。設営時だけ配列を作り、進行中は三枚を使い回す。
    this.shaftAnchors = [];
    for (const mesh of this.treeMeshes || []) {
      if (!mesh.isInstancedMesh || !mesh.instanceMatrix) continue;
      const m = mesh.instanceMatrix.array;
      for (let i = 0; i < mesh.count; i += Math.max(1, Math.ceil(mesh.count / 16))) {
        const x = m[i * 16 + 12] + mesh.position.x, z = m[i * 16 + 14] + mesh.position.z;
        this.shaftAnchors.push({ x, z, y: this.heightAt(x, z) + 1, used: false });
      }
      if (this.shaftAnchors.length >= 64) break;
    }
    if (this.def.castle) {
      const c = this.def.castle, x = c.x || 0, z = c.z || 0;
      this.shaftAnchors.push({ x, z, y: this.heightAt(x, z) + 3, used: false });
    }
    for (let i = 0; i < N; i++) { dat[i * 3] = 1.5 + R() * 2; dat[i * 3 + 1] = 18 + R() * 14; dat[i * 3 + 2] = R() * 6.28; }
    geo.setAttribute('ofs', new THREE.InstancedBufferAttribute(ofs, 3));
    geo.setAttribute('dat', new THREE.InstancedBufferAttribute(dat, 3));
    geo.instanceCount = N;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { sunDir: this.skyMat.uniforms.sunDir, sunCol: this.skyMat.uniforms.sunCol, fogC: { value: new THREE.Color() }, focus: { value: new THREE.Vector3() }, amt: { value: 0 }, time: this.skyMat.uniforms.time, range: { value: RANGE } },
      vertexShader: `attribute vec3 ofs; attribute vec3 dat; uniform vec3 sunDir, focus; uniform float range; varying vec2 vUv; varying vec3 vW; varying float vPh; varying float vEdge;
        void main(){
          vec2 rel = ofs.xz - focus.xz;
          vec3 base = ofs;
          vec3 ax = normalize(sunDir);
          vec3 side = cross(ax, base - cameraPosition);
          side /= max(length(side), 0.001);
          vW = base + ax * dat.y * (position.y + 0.5) + side * dat.x * position.x;
          vUv = position.xy + 0.5; vPh = dat.z;
          vEdge = 1.0 - smoothstep(range * 0.65, range, length(rel));
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: `uniform vec3 sunDir, sunCol, fogC; uniform float amt, time; varying vec2 vUv; varying vec3 vW; varying float vPh; varying float vEdge;
        void main(){
          float ac = 1.0 - abs(vUv.x * 2.0 - 1.0); ac = ac * ac * (3.0 - 2.0 * ac);
          float al = smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.4, 1.0, vUv.y));
          // 筋の中のむら（雲の切れ間が動いて、光がゆっくり強まり弱まる）
          float st = (0.65 + 0.35 * sin(vUv.x * 9.0 + vPh + time * 0.25)) * (0.55 + 0.45 * sin(time * 0.11 + vPh * 3.0));
          vec3 v = vW - cameraPosition; float dist = max(length(v), 0.001);
          float fwd = pow(max(dot(v / dist, normalize(sunDir)), 0.0), 3.0);
          float a = amt * ac * al * st * vEdge * (0.12 + 1.3 * fwd) * smoothstep(5.0, 22.0, dist) * 0.09;
          gl_FragColor = vec4(mix(sunCol, fogC, 0.35) * a, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.shafts = new THREE.Mesh(geo, mat);
    this.shafts.frustumCulled = false;
    this.shafts.renderOrder = 3;
    this.shafts.visible = false;
    this.scene.add(this.shafts);
  }

  updateShafts(want, focus) {
    if (this.def.noShafts || SETTINGS.reduceMotion || this.timeKey === 'night' || this.timeKey === 'storm') {
      if (this.shafts) { this.shafts.visible = false; this.shafts.material.uniforms.amt.value = 0; }
      return;
    }
    if (!focus) return;
    if (!this.shafts) {
      if (want <= 0.01) return;
      this.buildShafts();
      // 12/19 クラウド 伏見の持ち主（重さ・_wa_progw 描くまま iPhone 見なし：伏見 33.5秒、光の筋が初めて出るコマで描き方を組み一コマ 14ms〔この箱〕）。
      //   光の筋は要る時に初めて作るので、作ったら裏で組み（main.js __inScenePrep）、組み上がるまで出さない（見た目は同じ・全戦・?k1219shp=0 で前）
      if (!SHP_OFF) { let r = null; try { r = globalThis.__inScenePrep?.(this.shafts); } catch (e) { r = null; } if (r && r.then) { this._shaftWait = true; const done = () => { this._shaftWait = false; }; r.then(done, done); } }
    }
    const U = this.shafts.material.uniforms;
    U.amt.value = want;
    this.shafts.visible = want > 0.01 && this.shaftAnchors.length > 0 && !this._shaftWait;
    if (!this.shafts.visible) return;
    // 一秒に一度だけ近い木立を選ぶ。板は世界に留め、カメラへの向きだけ頂点で合わせる。
    if ((this.shaftPickAt ?? -1) <= this.time) {
      this.shaftPickAt = this.time + 1;
      const attr = this.shafts.geometry.attributes.ofs, anchors = this.shaftAnchors;
      for (const a of anchors) a.used = false;
      let count = 0;
      for (let i = 0; i < 3; i++) {
        let best = null, distance = 70 * 70;
        for (const a of anchors) {
          const d = (a.x - focus.x) ** 2 + (a.z - focus.z) ** 2;
          if (a.used || d < 12 * 12 || d >= distance) continue;
          best = a; distance = d;
        }
        if (!best) break;
        best.used = true;
        // 直射側の枝・屋根の向こうから、風景に隠れている光が差す。
        const sun = U.sunDir.value;
        attr.setXYZ(i, best.x + sun.x * 3, best.y, best.z + sun.z * 3); count++;
        for (const a of anchors) if ((a.x - best.x) ** 2 + (a.z - best.z) ** 2 < 100) a.used = true;
      }
      attr.needsUpdate = true; this.shafts.geometry.instanceCount = count;
    }
    U.focus.value.copy(focus);
    U.fogC.value.copy(this.scene.fog.color);
  }

  // 近い乱戦の膝下に舞う二十四枚。寿命・風下への流れ・正対は頂点で計算する。
  buildBattleDust() {
    const quad = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
    geo.index = quad.index; geo.setAttribute('position', quad.attributes.position);
    const data = new Float32Array(24 * 4);
    for (let i = 0; i < 24; i++) data[i * 4 + 3] = -100;
    geo.setAttribute('source', new THREE.InstancedBufferAttribute(data, 4).setUsage(THREE.DynamicDrawUsage));
    geo.instanceCount = 24;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { clock: { value: 0 }, wind: { value: new THREE.Vector2() }, color: { value: new THREE.Color() } },
      vertexShader: `attribute vec4 source; uniform float clock; uniform vec2 wind;
        varying vec2 vUv; varying float vAlpha;
        void main() {
          float age = clock - source.w, t = clamp(age / 2.4, 0.0, 1.0);
          float seed = fract(sin(source.w * 93.7) * 4375.3);
          vec3 p = source.xyz;
          p.xz += wind * t * 1.8 + vec2(sin(t * 5.0 + seed * 6.28), cos(t * 4.0 + seed * 6.28)) * t * 0.3;
          p.y += sin(t * 3.14159) * (0.3 + seed * 0.45);
          vec4 eye = viewMatrix * vec4(p, 1.0);
          float d = length(eye.xyz);
          eye.xy += position.xy * (0.10 + seed * 0.12 + t * 0.15);
          vUv = position.xy + 0.5;
          vAlpha = step(0.0, age) * sin(t * 3.14159) * (1.0 - smoothstep(18.0, 30.0, d)) * smoothstep(1.0, 4.0, d) * 0.24;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `uniform vec3 color; varying vec2 vUv; varying float vAlpha;
        void main() {
          vec2 q = vUv * 2.0 - 1.0;
          float a = max(0.0, 1.0 - dot(q, q));
          gl_FragColor = vec4(color, a * a * vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.battleDust = new THREE.Mesh(geo, mat);
    this.battleDust.frustumCulled = false; this.battleDust.visible = false;
    this.battleDustSlot = 0; this.scene.add(this.battleDust);
  }

  updateBattleDust(dt, focus) {
    const off = SETTINGS.reduceMotion || !focus || this.rainLevel > 0.15 || this.def.muddy > 0 || this.def.dojo;
    if (off) {
      if (this.battleDust && this.battleDustUntil) {
        this.battleDust.visible = false; this.battleDustUntil = 0;
        const attr = this.battleDust.geometry.attributes.source;
        attr.array.fill(-100); attr.needsUpdate = true;
      }
      return;
    }
    this.battleDustTick = (this.battleDustTick || 0) - dt;
    if (this.battleDustTick <= 0) {
      this.battleDustTick = 0.3;
      let near = null, distance = 24 * 24;
      for (const c of this.clashes || []) {
        const d = (c.x - focus.x) ** 2 + (c.z - focus.z) ** 2;
        if (c.phase === 'fight' && d < distance) { near = c; distance = d; }
      }
      if (near) {
        if (!this.battleDust) this.buildBattleDust();
        const attr = this.battleDust.geometry.attributes.source;
        for (let i = 0; i < 3; i++) {
          const n = this.battleDustSlot++ % 24, angle = n * 2.39996;
          const x = near.x + Math.sin(angle) * 2.5, z = near.z + Math.cos(angle) * 2.5;
          if (this.inWaterAt(x, z)) continue;
          attr.setXYZW(n, x, this.heightAt(x, z) + 0.15, z, this.time + i * 0.04);
          this.battleDustUntil = this.time + 2.5;
        }
        attr.needsUpdate = true;
      }
    }
    if (!this.battleDust) return;
    this.battleDust.visible = this.time < this.battleDustUntil;
    const U = this.battleDust.material.uniforms;
    U.clock.value = this.time;
    U.wind.value.set(WIND_STATE.dirX * WIND_STATE.gust, WIND_STATE.dirZ * WIND_STATE.gust);
    U.color.value.set(0xa99b81).multiply(this.hemi.color).multiplyScalar(this.timeKey === 'night' ? 0.2 : 0.85);
  }

  updateGroundMist(dt, focus) {
    const M = this.mistVeil;
    if (!M) return;
    // mistFogSync（11/26 クラウドせ・戸次川）：白い靄の色が霞の明るさで沈められ、霧の野の上に黒い斑として浮いた。森部（b_moribe.js 4664）と同じく霧の色から割り戻す
    if (this.def.mistFogSync) { const f = this.scene.fog.color, amb = Math.min(.9, Math.max(.2, (f.r * .3 + f.g * .59 + f.b * .11) * 1.3));
      M.mesh.material.uniforms.color.value.copy(f).convertLinearToSRGB().multiplyScalar(1.3 / (.78 * amb)); }
    const morningMist = this.dayClock ? this.dayClock.mist : Math.max(0, 1 - this.time / 150);
    const early = this.def.mist ? (this.dayClock ? morningMist : Math.max(0, 1 - this.time / 90)) * (this._mistClearK ?? 1) : 0;
    if (this.timeKey === 'after') this.afterT = (this.afterT || 0) + dt; else this.afterT = 0;
    // 雨上がり：地面から白い靄が立ち、一分半ほどで薄れる
    const after = this.timeKey === 'after' ? Math.max(0, 1 - this.afterT / 90) * 0.9 : 0;
    // 雨：野の奥にも靄の帯を重ね、遠い木立が一枚の灰色の板でなく、奥へ幾重にも重なって霞の中から立つように見せる
    const rainMist = Math.min(1, Math.max(0, (this.rainLevel || 0) - 0.15) * 1.2) * 0.8;
    // 戦場の空気：どの戦も最初の二分は野の低い所に薄い靄（昼は戦塵の霞）を一層だけ敷き、のちに薄くする（夜は暗く沈む）
    // 10/28：始めの25秒は近くの靄をはっきり（のちに一分かけて元の薄さへ）
    const open = this.time < 25 ? 1 : Math.max(0, 1 - (this.time - 25) / 60);
    const base = (this.timeKey === 'night' ? 0.12 + 0.08 * open : 0.24 + 0.16 * open) * (this.time < 120 ? 1 : Math.max(0.5, 1 - (this.time - 120) / 240));
    const amt = Math.max(base, early, after, this.mood === 'morning' && this.timeKey === 'day' ? (this.dayClock ? 0.3 * morningMist : 0.12 + 0.18 * morningMist) : 0, this.def.mist && !this.dayClock ? 0.2 : 0, rainMist) * (1) * (this.def.groundMistScale ?? 1);
    const want = Math.round(amt * 60);
    // 遠く離れた靄は捨て、足りなければ周りに足す
    for (let i = M.list.length - 1; i >= 0; i--) { const p = M.list[i]; if (Math.hypot(p.x - focus.x, p.z - focus.z) > (rainMist > 0 ? 170 : 110)) M.list.splice(i, 1); }
    // 始めの一コマは足りない分を一度に敷き、生まれ途中の濃さから始める（最初の画面から靄が見える）
    const first = M.list.length === 0 && this.time < 2;
    let add = first ? want : Math.min(3, want - M.list.length);
    while (add-- > 0) {
      // 三つに一つはカメラの近く（4〜20m）に置き、足もとの靄として見せる
      const nearOne = Math.random() < 0.34 * open + 0.12;
      const a = Math.random() * Math.PI * 2, r = nearOne ? 4 + Math.random() * 16 : 12 + Math.random() * (rainMist > 0 ? 150 : 85), bg = rainMist > 0 && r > 70 ? 1.8 : 1;
      const life = 40 + Math.random() * 30;
      const p = M.spare.pop() || veilNew();
      p.x = focus.x + Math.cos(a) * r; p.z = focus.z + Math.sin(a) * r; p.t = first ? life * (0.1 + Math.random() * 0.3) : 0; p.life = life; p.s0 = (12 + Math.random() * 6) * bg * (nearOne ? 0.7 : 1); p.s1 = (20 + Math.random() * 12) * bg * (nearOne ? 0.7 : 1); p.a = (0.06 + amt * 0.13) * (1 + 1.6 * open) * (nearOne ? 0.6 : 1); p.rise = -0.004;
      p.fin = 0; p.yOff = false; p.environment = false; p.cosmetic = false; p.cy = NaN; M.list.push(p);   // 11/03 始めの五倍の濃さで、画面の中ほどが白い膜でかすんだ（金ヶ崎・野田福島・設楽原）
    }
    this.flowVeil(M, dt);
  }

  // 低くたなびく大きな薄い雲（硝煙・土煙）。日の方を向くと透けて明るく、日を背にすると灰に沈む
  // 生まれたては濃く色が強く、流れるうちに周りの霞の色へ褪せる
  // 煙の連番の絵（tools/smoke_book.py で焼いた 4×4 コマ・256 角）。硝煙と土煙で一枚を使い回す。届くまでは丸い粒の絵のまま
  //   絵と uniform は遊ぶ間ずっと一つ（戦ごとに読み直さない・増やさない）
  smokeBook(kind) {
    if (K2011FX) return fxBook(kind === 'dust' ? 'dust' : 'smoke');   // K2011：硝煙・煙の柱と土煙で絵を分ける（届くまでは uBook=0 で丸い粒の絵）
    if (!SMOKE_BOOK.tex) {
      SMOKE_BOOK.tex = new THREE.TextureLoader().load(new URL('../assets/tex/smoke_book.png', import.meta.url).href, (t) => { SMOKE_BOOK.book.value = t; SMOKE_BOOK.uBook.value = 1; });
      SMOKE_BOOK.tex.colorSpace = THREE.NoColorSpace;
    }
    return { book: SMOKE_BOOK.book, uBook: SMOKE_BOOK.uBook };
  }

  makeVeil(color, CAP, seed, flat, near = [7, 24], book = false) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
    const ctr = new Float32Array(CAP * 3), dat = new Float32Array(CAP * 3);
    let ib = null, sc = null, sd = null;
    if (K1217HZI) {
      ib = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP * 6), 6).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('ctr', new THREE.InterleavedBufferAttribute(ib, 3, 0));
      geo.setAttribute('dat', new THREE.InterleavedBufferAttribute(ib, 3, 3));
      sc = new Float32Array(CAP * 3); sd = new Float32Array(CAP * 3);
    } else {
      geo.setAttribute('ctr', new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3));
      geo.setAttribute('dat', new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3));
    }
    geo.instanceCount = 0;
    if (!this.puffTex) this.makePuffTex();
    // もこもこした煙の絵
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const R = rng(seed);
    for (let i = 0; i < 30; i++) {
      const a = R() * 6.28, r = R() * 34, px = 64 + Math.cos(a) * r, py = 70 + Math.sin(a) * r * 0.6, rr = 16 + R() * 26;
      const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    // 12/05 F17：絵の濃さの「中心からの距離ごとの上限」（その距離より外の最大）を十六段で数えておく。板を縮める上限に使う（?f17hz=0 で使わない）
    const hzEnv = new Float32Array(16).fill(1);
    if (F17OD && F17HZ) {
      try {
        const px = g.getImageData(0, 0, 128, 128).data, M = new Float32Array(16);
        for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
          const r = Math.hypot((x + 0.5) / 128 - 0.5, (y + 0.5) / 128 - 0.5), k = Math.min(15, Math.floor(r / (0.71 / 16)));
          M[k] = Math.max(M[k], px[(y * 128 + x) * 4 + 3] / 255);
        }
        for (let k = 15, m = 0; k >= 0; k--) { m = Math.max(m, M[k]); hzEnv[k] = Math.min(1, m + 1 / 255); }
      } catch (e) { hzEnv.fill(1); }
    }
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uHzEnv: { value: hzEnv }, uVpH: { value: 1080 }, map: { value: tex }, color: { value: new THREE.Color(color) }, fogC: { value: new THREE.Color(0xaaaaaa) }, sunDir: this.skyMat.uniforms.sunDir, sunCol: this.skyMat.uniforms.sunCol, ...(book ? this.smokeBook(book) : { book: { value: null }, uBook: { value: 0 } }) },
      // dat.x ＝ 大きさ、dat.y ＝ 濃さ、dat.z ＝ 年（0 生まれたて〜1 消える）
      vertexShader: `attribute vec3 ctr; attribute vec3 dat; uniform vec3 sunDir, sunCol, color, fogC; varying vec2 vUv; varying float vA, vAge; varying vec3 vC, vView;${book && F17OD && F17HZ ? ' uniform float uBook;' : ''}${F17OD && F17HZ ? ' uniform float uHzEnv[16]; uniform float uVpH;' : ''}
        void main(){
          vAge = dat.z;
          // 粒の年齢と発生位置で渦をずらす。同じ煙の絵が一斉に膨らむ印象を消す。
          float turn = dat.z * 0.65 + ctr.x * 0.017 + ctr.z * 0.013;
          float cs = cos(turn), sn = sin(turn);
          vUv = mat2(cs, -sn, sn, cs) * (uv - 0.5) * 0.78 + 0.5;
          vec4 mv = modelViewMatrix * vec4(ctr, 1.0);
          mv.xy += position.xy * vec2(dat.x * 1.6, dat.x * ${flat.toFixed(2)});
          vView = mv.xyz;
          // カメラのすぐ前では薄く（板が顔を横切らないように）
          vA = dat.y * smoothstep(${near[0].toFixed(1)}, ${near[1].toFixed(1)}, -mv.z);
          ${K1756C2 ? `// 12/28 K1756 C2（文句表 1-2-5：田野 184 秒に右半分が真っ白・忍城 52 秒に左半分の兵が消えて見える）：近さの薄れ（${near[1].toFixed(0)}m）より遠くても、
          //   重ねてまとめた板の見かけの幅（幅÷距離）が画面の半分を超えると一枚で兵を覆う。見かけの幅 0.4→1.4 で四分の一まで薄める（12/28 画素の実測で 0.9→2.0・四割では −3.5% しか効かなかった）（粒の数・風・見え判定は変えない）
          { float angC = dat.x * 1.6 / max(-mv.z, 1.0); vA *= 1.0 - 0.75 * smoothstep(0.4, 1.4, angC); }` : ''}
          ${near[3] ? `// 近い土煙は一粒が画面を大きく占め、遠くのように重なって濃くならない。寄った粒だけ濃さを足し、蹄の周りに厚く写す
          // 11/17 検品（千石堀30秒）：寄った大きな粒は濃さを足すと画面の真ん中に灰茶の丸い円盤に見える。画面に大きく写る粒ほど足しを止めて薄める
          float ang = dat.x * 1.6 / max(-mv.z, 1.0);
          vA *= (1.0 + ${near[3].toFixed(2)} * (1.0 - smoothstep(${near[1].toFixed(1)}, 36.0, -mv.z)) * (1.0 - smoothstep(0.35, 0.9, ang))) * (1.0 - 0.75 * smoothstep(0.6, 1.6, ang));` : ''}
          ${F17OD && F17HZ ? `// 12/05 F17（重ね塗り）：板の画素の濃さは 絵の濃さ（高々 hzB）× vA × 丸い縁の薄れ（中心からの距離 r の smoothstep）。
          //   捨てる値 0.003 に届く r の上限を解き、板をその丸を囲む四角まで縮める（丸の外は前も必ず捨てていた画素）。?f17hz=0 で前
          float hzB = ${book ? 'uBook > 0.5 ? 0.9 / max(1.0 - 0.55 * vAge * vAge, 0.05) : 1.0' : '1.0'};
          float hzNeed = 0.003 / max(vA * hzB, 1e-6);
          if (hzNeed < 1.0) {
            float hzT = 0.5 - sin(asin(clamp(2.0 * hzNeed - 1.0, -1.0, 1.0)) / 3.0);
            float hzR = min(0.5, (0.15 + 0.85 * hzT) / 1.56 * 1.02 + 0.004);
            // 絵の濃さの距離ごとの上限でも詰める（霞の絵の時だけ。遠い板ほど粗い段で読まれてぼやけるので、その分だけ内の段の上限を使う）
            ${book ? 'if (uBook < 0.5) {' : '{'}
              float hzW = 0.71 / 16.0;
              float hzPx = dat.x * min(1.6, ${flat.toFixed(2)}) * projectionMatrix[1][1] * 0.5 * uVpH / max(-mv.z, 0.01);
              float hzMg = (exp2(max(0.0, log2(100.0 / max(hzPx, 0.001))) + 1.0) + 1.0) / 128.0;
              float hzR2 = 0.0;
              for (int i = 15; i >= 0; i--) {
                float rT = float(i) * hzW;
                int j = int(max(0.0, floor((rT - hzMg) / hzW)));
                float env = 1.0; for (int k = 0; k < 16; k++) if (k == j) env = uHzEnv[k];
                float fall = 1.0 - smoothstep(0.15, 1.0, rT / 0.78 * 1.56);
                if (env * hzB * vA * fall >= 0.003) { hzR2 = (rT + hzW) / 0.78 + 0.004; break; }
              }
              hzR = min(hzR, hzR2);
            }
            vec2 uvN = 0.5 + (uv - 0.5) * (2.0 * hzR);
            if (hzR <= 0.0) vA = 0.0;   // どの画素も捨てる値に届かない板＝下で畳む
            vUv = mat2(cs, -sn, sn, cs) * (uvN - 0.5) * 0.78 + 0.5;
            mv = modelViewMatrix * vec4(ctr, 1.0);
            mv.xy += (uvN - 0.5) * vec2(dat.x * 1.6, dat.x * ${flat.toFixed(2)});
            vView = mv.xyz;
          }` : ''}
          // 日の光：日の方を見ると光を通して明るく、日を背にすると陰の灰
          vec3 vd = normalize(ctr - cameraPosition);
          float fw = pow(max(dot(vd, normalize(sunDir)), 0.0), 3.0);
          vec3 c = mix(color, fogC * 1.02, smoothstep(0.1, 0.9, dat.z) * 0.6);
          // 煙は自ら光らない：霞の明るさ（＝その時の空の明るさ）に合わせて沈める。夕暮れ・夜に白く光る綿にならない
          float amb = clamp(dot(fogC, vec3(0.3, 0.59, 0.11)) * 1.3, 0.2, 0.9);
          vC = (c * (0.78 + fw * 0.25) + sunCol * fw * 0.035) * amb;
          gl_Position = projectionMatrix * mv;
          ${F17OD ? 'if (vA * 4.0 < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);   // F17：この板は全部の画素が捨てられる＝塗らない' : ''}
        }`,
      // 手前の中央下側だけ薄くし、自分から戸口へ続く足場を残す。
      // 煙の数・広がり・風・敵の視認判定は変えない。血の霧には適用しない。
      fragmentShader: `uniform sampler2D map, book; uniform float uBook; varying vec2 vUv; varying float vA, vAge; varying vec3 vC, vView;
        void main(){
          vec2 dd = (vUv - 0.5) * 2.0;
          float hazeFall = 1.0 - smoothstep(0.15, 1.0, length(dd));
          ${F17OD ? 'if (vA * hazeFall * 4.0 < 0.003) discard;   // F17：四隅と薄い所は絵を読む前に捨てる（body は年の終わりでも 2.7 未満＝4 で見る）' : ''}
          ${F76HAZE && book ? 'float body = 0.0;' : 'float body = texture2D(map, vUv).a * (0.45 + 0.55 * texture2D(map, vUv.yx * 0.7 + 0.15).a);'}
          vec3 lit = vec3(1.0);
          ${F76HAZE && book ? 'if (uBook < 0.5) body = texture2D(map, vUv).a * (0.45 + 0.55 * texture2D(map, vUv.yx * 0.7 + 0.15).a);   // 12/25 F76：煙の絵のコマ（book）を使う時は下で body を書き直すので、霞の絵の二読みを省く' : ''}
          ${book ? `if (uBook > 0.5) {
            // 年に合わせて膨らみ、ちぎれて薄れるコマを選び、隣のコマと混ぜる（4×4 の絵。上の段が若い）
            float f = clamp(vAge, 0.0, 1.0) * 15.0, f0 = floor(f), f1 = min(f0 + 1.0, 15.0);
            vec2 lu = clamp(vUv, 0.02, 0.98) * 0.25;
            vec4 s = mix(texture2D(book, lu + vec2(mod(f0, 4.0), 3.0 - floor(f0 / 4.0)) * 0.25), texture2D(book, lu + vec2(mod(f1, 4.0), 3.0 - floor(f1 / 4.0)) * 0.25), f - f0);
            body = s.a / (1.0 - 0.55 * vAge * vAge) * 0.9;
            lit = vec3(0.72 + 0.4 * s.r);
          }` : ''}
          float a = body * vA * hazeFall;
          ${near[0] > 1 ? `float depth = max(1.0, -vView.z);
          float lane = (1.0 - smoothstep(0.12, 0.32, abs(vView.x) / depth)) * (1.0 - smoothstep(0.12, 0.38, vView.y / depth));
          a *= 1.0 - ${(near[2] ?? 0.75).toFixed(2)} * lane * (1.0 - smoothstep(10.0, 28.0, depth));` : ''}
          a = min(a, 0.42); if (a < 0.003) discard;
          gl_FragColor = vec4(vC * lit, a);
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    // 11/20 K470 クラウド38：束の入れ物の形は原点の一枚の板で、浮いた物の関所が原点に浮いた板と数えた。中身は宙にあってよい霞・土煙なので名で見分ける（描き方は変えない）
    mesh.name = 'haze_effect';
    if (F17OD && F17HZ) mesh.onBeforeRender = (r) => { mat.uniforms.uVpH.value = r.getContext().drawingBufferHeight; };
    this.scene.add(mesh);
    return { mesh, ctr, dat, ib, sc, sd, CAP, flat, layers: new EffectLayers(), acc: 0, list: [], spare: Array.from({ length: CAP }, veilNew), seen: new WeakSet(), scanT: 0, load: 0, k: 0 };
  }

  // 煙の入れ物は、消えたものか上限で退けたものを使い回す。
  veilParticle(H) {
    // 11/18 クラウド k365-cloud-41（K313 山崎 150秒で倒れ→直前から再開）：戻した後は list が空にされ、使い回しの入れ物（spare）は空のまま。
    //   pop が undefined を返して毎コマ例外になり戦が止まった。足りない時は新しく作る（上限 CAP は list の長さで守る）
    const p = H.list.length >= H.CAP ? H.list.shift() : (H.spare.pop() || veilNew());
    // 12/13 クラウドわ（重さ・PC の GC）：粒は veilNew の一つの形で作り、「まだ姿を求めていない」は cy=NaN で示す（undefined を混ぜない）
    p.fin = 0; p.yOff = false; p.rise = 0; p.environment = false; p.cosmetic = false; p.cy = NaN;
    H.list.push(p);
    return p;
  }

  // 硝煙の名残を一つ置く（兵の側からも呼べる：world.gunSmoke(x, z)）
  gunSmoke(x, z, tint, environment = false) {
    const H = this.haze;
    if (!H) return;
    // 狭い攻城路の指定だけ、煙の名残を小さく短くする。ほかの戦は従来どおり。
    const scale = Math.max(.25, Math.min(1, this.def.gunHazeScale ?? 1));
    if (environment && (SETTINGS.reduceMotion || H.list.length >= (32))) return;
    if (tint) H.mesh.material.uniforms.color.value.set(tint);
    // 同じ列の一斉射は若い雲へ溜める。枚数を増やして前の射撃の煙を追い出さない。
    for (let i = H.list.length - 1; i >= 0; i--) {
      const p = H.list[i], dx = p.x - x, dz = p.z - z;
      if (p.t > 6 || dx * dx + dz * dz > 9) continue;
      p.a = Math.min(0.34 * scale, p.a + 0.06 * scale);
      if (!SETTINGS.reduceMotion) p.s1 = Math.min(24 * scale, p.s1 + scale);
      return;
    }
    const p = this.veilParticle(H);
    p.environment = environment;
    p.x = x + (Math.random() - 0.5) * 2; p.z = z + (Math.random() - 0.5) * 2;
    const calm = Math.max(0, Math.min(1, 1.15 - WIND_STATE.gust));
    p.t = 0; p.life = (32 + Math.random() * 22) * (1 + calm * 0.5) * scale; p.s0 = (4 + Math.random() * 2) * scale;
    p.s1 = (13 + Math.random() * 8) * scale; p.a = (0.16 + Math.random() * 0.08) * scale;
    H.fresh = (H.fresh || 0) + 1;
  }

  // 寄せの土煙を一つ置く（K481・def.chargeDust の戦だけ。高く大きく、遠くから大勢が来ると分かる幕）
  chargeCloud(x, z, big) {
    const D = this.chargeVeil;
    if (!D || SETTINGS.reduceMotion) return null;
    const p = this.veilParticle(D);
    p.environment = true; p.cosmetic = true; p.yOff = false;
    p.x = x + (Math.random() - 0.5) * 4; p.z = z + (Math.random() - 0.5) * 4;
    p.t = 0; p.life = 11 + Math.random() * 6; p.s0 = big ? 4 : 3;
    p.s1 = (big ? 15 : 12) + Math.random() * 5; p.a = (big ? 0.26 : 0.22) + Math.random() * 0.06;
    p.rise = 0.14 + Math.random() * 0.1;
    // 11/21 K467（長篠・関ヶ原）：ぬかるみ（muddy 0.35 超）では土埃は高く舞わない。蹴立てた泥しぶきが腰から背の高さに低く短く残る
    if ((this.def.muddy || 0) > 0.35) { p.s1 *= 0.9; p.rise = 0.04; p.life *= 0.8; p.a *= 1.7; }
    return p;
  }

  // 土煙を一つ置く（騎馬ほど大きい）
  dustCloud(x, z, big, environment = false, contact = false) {
    const D = this.dustVeil;
    if (!D) return;
    if (environment && (SETTINGS.reduceMotion || D.list.length >= (24))) return;
    // 騎馬の土煙は大きく高く舞い上がり、後ろの景色をかすませる
    const p = this.veilParticle(D);
    p.environment = environment; p.cosmetic = contact; p.yOff = contact;
    p.x = x + (Math.random() - 0.5) * 1.5; p.z = z + (Math.random() - 0.5) * 1.5;
    p.t = 0; p.life = (big ? 11 : 6) + Math.random() * 6; p.s0 = big ? 3 : 1.6;
    // 11/8 critic60 信貴山 27：大軍が寄せる頃に茶色の土煙が空まで覆い、画面全体が濁った。騎馬の土煙を低く薄く
    p.s1 = (big ? 9 : 5) + Math.random() * (big ? 4 : 4); p.a = (big ? 0.08 : 0.06) + Math.random() * 0.03;
    p.rise = (big ? 0.16 : 0.1) + Math.random() * 0.12;
    if (contact) {
      // 足首から膝の高さに留め、顔と退き道を覆わない。視界判定には加えない。
      p.life = 3 + Math.random(); p.s0 = 0.7; p.s1 = 2.4;
      p.a = 0.13; p.rise = 0.02;
    }
    D.fresh = (D.fresh || 0) + (contact ? 0 : big ? 0.4 : 0.15);
    return p;
  }

  // 地面の高さ・膨らみ・濃さは粒の刻みでだけ求める。
  veilPose(H, p, still) {
    const k = p.t / p.life, s = still ? p.s1 * 0.65 : p.s0 + (p.s1 - p.s0) * Math.sqrt(k);
    p.size = s;
    p.cy = this.heightAt(p.x, p.z) + (p.yOff ? p.rise * 0.02 + 0.4 - s * 0.1 : H.low ? s * 0.13 + 0.35 + (still ? 0 : Math.min(1.2, p.t * 0.02)) : s * 0.22 + 0.4 + (p.rise || 0) * p.t);
    p.alpha = p.a * Math.min(1, p.t * (p.fin || 0.6)) * (1 - k) * (1 - k * 0.5);
  }

  // 毎秒十五回だけ流し、描くコマでは前後の位置・大きさ・濃さを補間する。
  flowVeil(H, dt) {
    const still = H.low && SETTINGS.reduceMotion, tick = 1 / 15;
    const wx = WIND_STATE.dirX * 0.6 * WIND_STATE.gust, wz = WIND_STATE.dirZ * 0.6 * WIND_STATE.gust;
    H.acc += dt;
    // 12/01 K738：粒の巡りは番号で読み（for…of の入れ物を作らない）、カメラの位置は輪の外で一度だけ読む（同じ順・同じ値）
    // 12/30 Kaito（1.15 落ち0・比叡山 662 行の NaN）：外の作り手が cy を消した粒（undefined）も「まだ姿を求めていない」に数える（undefined===undefined で飛ばし、px が undefined のまま補間して位置が NaN になっていた）
    for (let i = 0, L = H.list, nl = L.length; i < nl; i++) { const p = L[i]; if (typeof p.cy === 'number' && p.cy === p.cy) continue;
      this.veilPose(H, p, still);
      p.px = p.x; p.py = p.cy; p.pz = p.z; p.ps = p.size; p.pa = p.alpha;
    }
    while (H.acc >= tick) {
      H.acc -= tick;
      let n = 0;
      for (let i = 0, L = H.list, nl = L.length; i < nl; i++) {
        const p = L[i];
        p.px = p.x; p.py = p.cy; p.pz = p.z; p.ps = p.size; p.pa = p.alpha;
        const step = p.environment && SETTINGS.reduceMotion ? 0 : tick;
        p.t += step;
        if (p.t >= p.life) { if (H.spare.length < H.CAP) H.spare.push(p); continue; }
        if (!still) { p.x += wx * step; p.z += wz * step; }
        this.veilPose(H, p, still);
        H.list[n++] = p;
      }
      H.list.length = n;
    }
    const g = H.mesh.geometry, ctr = H.sc || g.attributes.ctr.array, dat = H.sd || g.attributes.dat.array, V = this.vegView;
    const blend = H.acc / tick, layers = H.layers, camera = this.camRef;
    layers.reset();
    const cpx = camera ? camera.position.x : 0, cpy = camera ? camera.position.y : 0, cpz = camera ? camera.position.z : 0;
    for (let i = 0; i < H.list.length; i++) {
      const p = H.list[i], k = p.t / p.life;
      // 視界・命中判定用は省略前の全粒を残す。
      H.ctr[i * 3] = p.x; H.ctr[i * 3 + 1] = p.cy; H.ctr[i * 3 + 2] = p.z;
      H.dat[i * 3] = p.size; H.dat[i * 3 + 1] = p.alpha; H.dat[i * 3 + 2] = k;
      const x = p.px + (p.x - p.px) * blend, y = p.py + (p.cy - p.py) * blend, z = p.pz + (p.z - p.pz) * blend;
      const size = p.ps + (p.size - p.ps) * blend;
      let alpha = p.pa + (p.alpha - p.pa) * blend;
      if (V) { V.sphere.center.set(x, y, z); V.sphere.radius = size * 1.3 + 2; }
      if (V && !V.fr.intersectsSphere(V.sphere)) continue;
      const distanceSq = camera ? (x - cpx) ** 2 + (y - cpy) ** 2 + (z - cpz) ** 2 : 0;
      // K360 検品（賤ヶ岳・根来寺・岩石城 iPhone 横）：乱戦の土煙がカメラの目の前に立ち、ぼやけた茶色の丸い塊に見えた。カメラに近い土煙の絵札は薄くして消す
      if (camera) { const near = Math.sqrt(distanceSq) / (size * 0.6 + 3); if (near < 1) { alpha *= Math.max(0, (near - 0.4) / 0.6); if (alpha <= 0.002) continue; } }
      // 12/28 F91（岐阜 90 秒の写真：幅 24 の硝煙の板が本人の 25m 内に十数枚＝カメラの近くで白い板が兵に被る）：大きい粒ほど遠くから薄くする（?f91haze=1・既定切）
      if (F91HAZE && camera) { const near = Math.sqrt(distanceSq) / (K1756C2 ? size * 1.5 + 8 : size + 6);   // K1756 C2：届く距離を広げる（画素の実測で F91 の幅では効きが小さかった）
       if (near < 1) { alpha *= Math.max(0, (near - 0.5) / 0.5); if (alpha <= 0.002) continue; } }
      const before = layers.count;
      let at = layers.slot(x, z, distanceSq), j = at * 3;
      if (at < before) {
        if (layers.merge(ctr, dat, j, x, y, z, size, 1.6, H.flat)) {
          dat[j + 1] = Math.min(0.7, 1 - (1 - dat[j + 1]) * (1 - alpha));
          continue;
        }
        at = layers.count++; j = at * 3;
      }
      ctr[j] = x; ctr[j + 1] = y; ctr[j + 2] = z;
      dat[j] = size; dat[j + 1] = alpha; dat[j + 2] = k;
    }
    // 遠景もカメラに正対する一枚の絵札。既存の束の中で描き、呼び出し数を増やさない。
    H.mesh.userData.effectLayers = layers;
    g.instanceCount = layers.count; H.mesh.visible = layers.count > 0;
    if (layers.count && H.ib) {
      const ib = H.ib, A = ib.array, n = layers.count;
      for (let i = 0, j = 0, o = 0; i < n; i++, j += 3, o += 6) { A[o] = ctr[j]; A[o + 1] = ctr[j + 1]; A[o + 2] = ctr[j + 2]; A[o + 3] = dat[j]; A[o + 4] = dat[j + 1]; A[o + 5] = dat[j + 2]; }
      ib.clearUpdateRanges(); ib.addUpdateRange(0, n * 6); ib.needsUpdate = true;
    } else if (layers.count) { g.attributes.ctr.needsUpdate = true; g.attributes.dat.needsUpdate = true; }
    H.mesh.material.uniforms.fogC.value.copy(this.scene.fog.color);
  }

  updateHaze(dt, focus) {
    const H = this.haze;
    if (!H) { POST.smoke = 0; this.updateGroundMist(dt, focus); return; }
    this.flowVeil(H, dt);
    // 流れた先の白煙だけで視界を薄くする。遠い一斉射で足もとまで白くしない
    const load = smokeDepth(this, focus);
    H.load = load;
    const target = Math.min(0.6, load * 2.8);   // 10/28：硝煙の中でも画面が白一色にならない上限
    H.k += (target - H.k) * Math.min(1, dt * (target > H.k ? 1.2 : 0.5));
    POST.smoke = Math.min(1, H.k * 1.3);
    this.updateGroundMist(dt, focus);
    if (this.bloodVeil && (this.bloodVeil.list.length || this.bloodVeil.mesh.visible)) this.flowVeil(this.bloodVeil, dt);
    // 戦塵：土煙が多く立つほど、戦場の空気が黄ばんで霞む
    if (this.chargeVeil) this.flowVeil(this.chargeVeil, dt);
    const D = this.dustVeil;
    if (D) {
      this.flowVeil(D, dt);
      let dustLoad = 0;
      for (let i = 0; i < D.list.length; i++) {
        const p = D.list[i];
        if (p.cosmetic) continue;
        const r = p.size * 0.8 + 3;
        const d = Math.hypot(p.x - focus.x, p.z - focus.z);
        if (d < r) dustLoad += D.dat[i * 3 + 1] * (1 - d / r);
      }
      // 土煙は景色の霞を少しだけ寄せる（10/28：足もとの土煙で画面全体が灰一色になった）
      const dT = Math.min(0.18, dustLoad * 1.5);
      D.k += (dT - D.k) * Math.min(1, dt * (dT > D.k ? 1.2 : 0.5));
    }
  }
}
