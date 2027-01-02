import * as THREE from 'three';
import { tsugiNoKoma } from './k1912_later.js';
import { buildModel, buildHorse, animateHorse, poseArms, seatLegs, FLAG_T, GENERALS } from './units.js';
import { World } from './world.js';
import { playerLook, horseStyle, gearStep } from './player.js';
import { K1834, k1834Kind, k1834Look } from './k1834_sugata.js';
import { myHorse } from './state.js';
import { S } from './settings.js';
import { battleResources } from './battle_resources.js';
import { sharedUnitResources, UNIT_LAC_ENV, UNIT_MAT, unitMatPBR } from './units_model.js';
import { sharedHumanResources, HUM, DOMARU, KABUTO, loadHumans, loadDomaru, loadKabuto, showHuman, stepHuman, loadHorse, showHorse, horseExtras } from './humans.js';
import { driveHorse } from './humans_horse_animate.js';
import { ropeFrameStart } from './humans_horse_tack.js';
import { loadGusoku } from './gusoku_scan.js';
import { F84DOM } from './f84_leak.js';
// 12/27 F84 ?f84dom=1：three の描き手は、形・絵・材質を初めて GPU へ送る時に、その物へ片付けの聞き手（dispose）を付け、描き手を捨てても外さない。
//   戦と共有する形・絵に、捨てた下見の描き手の聞き手が残り、そこから下見の文脈→canvas→会話の札まで戦ごとに一つずつ残っていた。
//   下見の描き手が描く間に付いた片付けの聞き手を覚え、下見を捨てる時に外す（描き方は変えない）
let pvCapture = null;
if (F84DOM) { const ED = THREE.EventDispatcher.prototype, ael = ED.addEventListener; ED.addEventListener = function (type, fn) { if (pvCapture && type === 'dispose') pvCapture.push([this, fn]); return ael.call(this, type, fn); }; }
import { loadK697, loadK697S, K697, K697S } from './k697_body.js';
import { loadK705, K705 } from './k705_bushou.js';
import { sharedNatureResources } from './nature.js';
import { sharedFlagResources } from './textures.js';
import { sharedArmorResources } from './armor_wear.js';
import { installGrade } from './grade.js';

// 本の写真（明るい部屋で撮った具足）の色：彩度はやや控えめ、暗部はわずかに冷たく、明部は暖かく
const PHOTO_GRADE = { exposure: 1.0, saturation: 0.9, shadow: new THREE.Vector3(0.97, 0.985, 1.01), light: new THREE.Vector3(1.04, 1.01, 0.96) };

// 撮影の部屋（写真の光）を焼いた映り込み。部屋は一度だけ組み、焼いた後に手放す
function studioEnv(renderer) {
  try {
    const pm = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vD; void main() {
        float y = vD.y;
        vec3 top = vec3(0.2, 0.2, 0.21), hor = vec3(0.14, 0.13, 0.12), gnd = vec3(0.06, 0.045, 0.035);
        vec3 c = y > 0.0 ? mix(hor, top, smoothstep(0.0, 0.8, y)) : mix(hor, gnd, smoothstep(0.0, 0.25, -y));
        gl_FragColor = vec4(c, 1.0); }`,
    }));
    es.add(dome);
    const box = (w, h, k, x, y, z, col = 0xfff2e2) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 1.2, 0); es.add(m);
    };
    box(4.5, 3.2, 14, -4.2, 5.2, 5.0);           // 主の窓：左上の前
    box(1.2, 5.5, 10, 5.5, 3.0, -2.5, 0xe8eef8);  // 右後ろの細い窓：縁の照り
    box(6.0, 1.6, 1.4, 1.5, 1.2, 7.5);           // 前の弱い起こし
    const rt = pm.fromScene(es, 0.03);
    pm.dispose();
    es.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    return rt;
  } catch (e) { return null; }
}
let contactT = null;
function contactTex() {
  if (contactT) return contactT;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  contactT = new THREE.CanvasTexture(c);
  return contactT;
}

// K1476：今見えている形だけの囲みの箱（骨の入った形は今の姿勢で量る。隠した前の形・外した物は数えない）
export function seenBox(obj, out = new THREE.Box3()) {
  const b = new THREE.Box3();
  out.makeEmpty(); obj.updateWorldMatrix(true, true);
  obj.traverseVisible((q) => {
    if (!(q.isMesh || q.isLine) || !q.geometry) return;
    if (q.isSkinnedMesh) { q.skeleton.update(); q.computeBoundingBox(); b.copy(q.boundingBox); }
    else { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); b.copy(q.geometry.boundingBox); }
    if (!b.isEmpty()) out.union(b.applyMatrix4(q.matrixWorld));
  });
  return out;
}
// K1476：見本の馬の鐙を吊る力革を置き直す（K1407 で毎コマ紐を空にしてから置き直しておらず、鐙が宙に浮いて見えた）。
//   乗り手のいない手綱は地面へ垂れる赤い縦の紐になる（K1407 で kaito が嫌った物）ので、その間だけ隠して置かない。馬は使い回すのですぐ戻す
export function hangStirrups(h) {
  const R = h?.userData.horse?.real;
  ropeFrameStart();
  if (!R || !R.rein || !R.rein2) return;
  const rs = [...R.rein, ...R.rein2], was = rs.map((m) => m.visible);
  for (const m of rs) m.visible = false;
  try { horseExtras(h, null); } finally { rs.forEach((m, i) => { m.visible = was[i]; }); }
}
export const clearRopes = ropeFrameStart;
// K1484（kaito 12/25「下半身が透けてる部分がまだある」）：胴丸の人は、中の体（服が甲冑の外へ膨らむ）を丸ごと隠しているので、後ろと下から腰と腿が抜けて見えた。
//   見本の窓の中だけ、その体の腰から膝までを、内へ痩せさせた暗い袴の布として甲冑の内に描く（形は今ある体のまま・骨も同じ物を使う）。戦の兵には付けない
const INNER = new WeakMap();
export function fillInner(h) {
  const b = h?.body;
  if (!b || b.visible || !h.domaru || !b.isSkinnedMesh) return false;
  let g = INNER.get(b.geometry);
  if (!g) {
    const src = b.geometry, J = src.attributes.skinIndex, Wt = src.attributes.skinWeight, ix = src.index, n = ix ? ix.count : src.attributes.position.count;
    const ok = b.skeleton.bones.map((q) => /(Hips|UpLeg)$/.test(q.name));
    const inn = (v) => { let k = 0, w = -1; for (let c = 0; c < 4; c++) { const x = Wt.getComponent(v, c); if (x > w) { w = x; k = J.getComponent(v, c); } } return ok[k]; };
    const out = [];
    for (let t = 0; t + 2 < n; t += 3) { const a = ix ? ix.getX(t) : t, c = ix ? ix.getX(t + 1) : t + 1, d = ix ? ix.getX(t + 2) : t + 2; if (inn(a) && inn(c) && inn(d)) out.push(a, c, d); }
    g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]);
    g.setIndex(out);
    // 法線が内向きの体もあるので、左の腿の真ん中から外を向くかで向きを量る
    const P = src.attributes.position, N = src.attributes.normal, li = b.skeleton.bones.findIndex((q, i) => /LeftUpLeg$/.test(q.name) && out.some((v) => J.getX(v) === i)), vs = [...new Set(out)].filter((v) => J.getX(v) === li);
    const c = new THREE.Vector3(), q = new THREE.Vector3(), nn = new THREE.Vector3(); let dot = 0;
    for (const v of vs) c.add(q.fromBufferAttribute(P, v)); c.divideScalar(vs.length || 1);
    for (const v of vs) dot += q.fromBufferAttribute(P, v).sub(c).dot(nn.fromBufferAttribute(N, v));
    g.userData.out = dot < 0 ? -1 : 1; INNER.set(src, g);
  }
  if (!b.geometry.boundingBox) b.geometry.computeBoundingBox();
  const bb = b.geometry.boundingBox, tall = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z);
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(h.look?.cloth || 0x2b2622).multiplyScalar(0.07), roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const thin = (g.userData.out * tall / 1.75 * 0.034).toFixed(5);
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed -= normalize(normal) * (${thin});`)
    .replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 k84 = projectionMatrix * (mvPosition + vec4(0.0, 0.0, -0.07, 0.0)); gl_Position.z = k84.z / k84.w * gl_Position.w; }'); };   // 奥行きだけ 7cm 奥に：近くの甲冑がいつも上に写る
  mat.customProgramCacheKey = () => 'k1484' + thin;
  const m = new THREE.SkinnedMesh(g, mat);
  m.name = 'k1484inner'; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
  b.parent.add(m); m.position.copy(b.position); m.quaternion.copy(b.quaternion); m.scale.copy(b.scale); m.bind(new THREE.Skeleton(b.skeleton.bones, b.skeleton.boneInverses), b.bindMatrix);   // 人の骨組は動いた時だけ行列を直す作り（cacheHumanSkeleton）なので、同じ骨で毎コマ直す組を別に持つ
  return true;
}
// 12/28：問屋の試着の体。古い胴丸のスキャンになる姿（侍の格）を、戦の侍と同じ K697S の当世具足に（足軽の格は今のまま）
export function shopBest(u, L) {
  if (!K697S.ready || !(L.tier >= 1 || L.hero9 || L.real)) return false;
  u.type = 'samurai'; u.id = 7;
  Object.assign(L, { hero9: 0, real: 0, officer: 0, kacchu: undefined, honnin: 1, tier: Math.max(1, L.tier || 1) });
  delete L.face;
  if (L.doStyle === 'okegawa') { L.armor = 0xa81f12; L.lacquer = undefined; L.lace = 0x1c1a1a; }   // 桶側胴＝あいみの手本（朱の具足に黒糸・docs/kaito_refs_all/tonya_aka_gusoku_tehon_1228.png）の朱
  if (!String(L.hat).startsWith('kabuto') && !String(L.hat).startsWith('jingasa')) L.hat = 'kabuto';
  return true;
}
// 武具屋で自分の姿を回して見るための小さな描画
const K1215PV = typeof location === 'undefined' || !/[?&]k1215pv=0(&|$)/.test(location.search);
const K1345FRONT = typeof location === 'undefined' || !/[?&]k1345home=0(&|$)/.test(location.search);
// 12/15 kaito「ホームの自分の姿も本物の 3D に」：戦の名の無い兵と同じ本物の体（Rodin の K697 の足軽・K697S の侍の当世具足・K705 の武将の具足）を、
//   位で選ぶ（雑兵・足軽＝足軽の体、足軽大将・侍大将＝侍の具足と兜、武将・大名＝武将の具足）。本人の印（顔の写真・hero9 の胴丸）は外して、その体の顔と具足に。?k1215pv=0 で前
function bestLook(u, G, step) {
  const g = gearStep(G, step).g;
  u.type = g <= 1 ? 'ashigaru' : g <= 3 ? 'samurai' : 'busho'; u.id = 7;
  const L = { ...playerLook(G, step, { rankDress: true }), hero9: 0, real: 0, officer: 0, kacchu: undefined, uma: null };
  delete L.face; L.honnin = 1;
  if (g <= 1) L.tier = 0;
  else if (L.hat === 'hachimaki' || L.hat === 'kato') L.hat = 'kabuto';
  if (g >= 4) { L.armor = 0x1c1a1a; L.lace = g >= 5 ? 0x2e3a52 : 0x8e2f1f; L.lacquer = undefined; L.shu = 0; }   // 武将の具足の漆と威：本人の朱の札の色（明るい）が K705 の絵で白い斑に見えた→黒漆に、武将は紅糸・大名は紺糸
  if (K1834 && !L.kbCrest && !L.kbLac && !L.haori && k1834Kind(g) === 3) { u.type = 'player'; u.isPlayer = true; return { ...playerLook(G, step, { rankDress: true }), left: null, hero: true }; }   // hero：戦の中の本人の印（units.js が付ける）＝胴丸のスキャンを着る。無いと古い部品の人形に落ちる   // K1837：武将の段は 9 月の甲冑（戦の中の本人と同じ着せ方）
  if (K1834 && !L.kbCrest && !L.kbLac && !L.haori) { const k = k1834Kind(g); u.type = k === 0 ? 'ashigaru' : k === 1 ? 'samurai' : 'busho'; Object.assign(L, k1834Look(g)); if (k === 2) { L.tier = 3; L.kbLac = L.kbBowl = undefined; L.menpo = 0; } }   // K1834：位ごとの姿は戦の中（f95_hero.js）と同じ表から
  return L;
}
export class Preview {
  constructor(canvas) {
    this.canvas = canvas;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (e) { this.renderer = null; return; }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(canvas.clientWidth || 220, canvas.clientHeight || 260, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // 写真の色：本編と同じ ACES の階調。平らな直の色だと、塗った絵に見える
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.7;
    // 本編と同じ色の仕上げ（grade.js の tonemapping は、これを入れないと黒くなる）。写真の色：彩度を少し落とし、明部を暖かく
    installGrade(this.renderer);
    if (F84DOM) { const L = this.pvListeners = []; for (const k of ['render', 'compile']) { const f = this.renderer[k]; if (typeof f !== 'function') continue; this.renderer[k] = function (...a) { const was = pvCapture; pvCapture = L; try { return f.apply(this, a); } finally { pvCapture = was; } }; } }
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.userData.colorGrade = PHOTO_GRADE;
    // 部屋の窓は暗い壁の中の明るい面なので、漆に映しても灰色の板にならない。描く間だけ漆の映り込みを戻す
    this.scene.onBeforeRender = () => { UNIT_LAC_ENV.value = 2.5; };
    this.scene.onAfterRender = () => { UNIT_LAC_ENV.value = 1; };
    // 撮影の部屋の光：柔らかい大きな窓（左上の前）と、右後ろの細い窓。漆と金具に長い照りが映る
    this.envRT = studioEnv(this.renderer);
    this.scene.environment = this.envRT ? this.envRT.texture : null;
    // 床からの照り返し（茶）と空の弱い光。環境の光が主なので弱く
    this.scene.add(new THREE.HemisphereLight(0xdcd6cc, 0x4a3a2a, this.envRT ? 0.35 : 1.3));
    const sun = new THREE.DirectionalLight(0xfff1dc, this.envRT ? 2.8 : 1.6);
    sun.position.set(-2.2, 4.2, 3.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera; sc.left = -1.6; sc.right = 1.6; sc.top = 2.6; sc.bottom = -0.4; sc.near = 0.5; sc.far = 12;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.025; sun.shadow.radius = 4;
    this.scene.add(sun);
    // 床：影だけ受ける。足もとの接する暗がり（AO）は柔らかい丸い陰で
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), new THREE.ShadowMaterial({ opacity: 0.42 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; floor.receiveShadow = true;
    this.scene.add(floor);
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: contactTex(), transparent: true, depthWrite: false, toneMapped: false }));
    ao.rotation.x = -Math.PI / 2; ao.position.y = 0.004;
    this.scene.add(ao);
    this.floor = [floor, ao];
    this.camera = new THREE.PerspectiveCamera(32, (canvas.clientWidth || 220) / (canvas.clientHeight || 260), 0.1, 50);
    this.camera.position.set(0, 1.7, 5.4);
    this.camera.lookAt(0, 1.35, 0);
    this.holder = new THREE.Group();
    this.scene.add(this.holder);
    // 形を入れたら影を落とし、受ける（腕が胴に、兜が顔に落とす影）。兵の材質は写真の作り（PBR：部屋の窓が漆と金具に映る）へ
    this.holder.add = (...o) => { THREE.Group.prototype.add.apply(this.holder, o); for (const x of o) x.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; if (q.material === UNIT_MAT) q.material = unitMatPBR(); } }); return this.holder; };
    this.alive = true;
    // 11/21 K619：メニューの武将の3Dは毎コマ（60〜120枚）描いて端末を熱くしていた。毎秒30枚までにし、窓が隠れている間・画面の外にある間は描かない。
    //   回る速さは経った時間で決める（コマ数に頼らない）ので、見た目の回り方は同じ
    let last = 0, onScreen = true;
    try { if (typeof IntersectionObserver !== 'undefined') { this.io = new IntersectionObserver((e) => { onScreen = e[e.length - 1].isIntersecting; }); this.io.observe(this.canvas); } } catch (e) { /* 無ければ常に描く */ }
    const loop = (now) => {
      if (!this.alive || !this.canvas.isConnected) { this.dispose(); return; }
      requestAnimationFrame(loop);
      if (document.hidden || !onScreen || this.hold?.()) { last = 0; return; }   // hold：上に試着の札がある間は描かない（K1707）
      if (last && now - last < 31) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 30; last = now;
      if (!S.reduceMotion) {
        this.holder.rotation.y += (this.spin ?? 0.012) * dt * 60;
        if (this.horse) { const hs = this.horseSpeed || 0; if (this.horse.userData.horse?.real && !(globalThis.__k71off ? globalThis.__k71off('k1407') : /[?&]k1407=0/.test(location.search))) ropeFrameStart(); animateHorse(this.horse, dt, hs); if (this.horse.userData.horse?.real) driveHorse(this.horse, dt, hs); if (this.uma1) hangStirrups(this.horse); }   // K1407：見本の画面は毎コマ紐の束を空にしないので、前のコマの紐（手綱・尻繋）が何本も残って赤い縦線に映った   // K1364：問屋の［走らせる］の間は駆ける
      }
      if (this.hu && this.hu.human && !this.hu.portrait) { this.hu.pos = this.hu.mesh.position; stepHuman(this.hu, dt); }
      const kf = this.kaoKf, kv = kf && kf.value;   // K1911：会話の絵だけ顔の足し明かりを切る（描き終えたら戻す）
      if (kf) kf.value = 0;
      this.renderer.render(this.scene, this.camera);
      if (kf) kf.value = kv;
    };
    requestAnimationFrame(loop);
  }

  // 骨の入った人（本物の胴丸・兜のスキャン、実写の顔）で見せる。素材が読み終わっている時だけ（城下・戦で読んだ物を使い回し、ここでは読まない）
  humanize(u, m) {
    this.hu = null;
    if (!(HUM.ready && HUM.on && DOMARU.ready && KABUTO.ready)) return false;
    try {
      u.pos = m.position; u.alive = true; u.heading = 0; u.moving = 0; u.forceSpd = 0; u.wpnKind = u.look && u.look.weapon; u.portrait = true;
      // K685 ⑤（kaito「槍が手を突き抜ける」）：見本は目の前の一人なので、戦の近くの兵と同じく柄を拳の中に通して握る（humans_arms.js の closeSpear・gripHand）。
      //   前は遠い兵の扱いで、右手が開いたまま柄の横に浮き、槍が手を突き抜けて見えた
      u.focusD = 0;
      if (!showHuman(u)) return false;
      for (let i = 0; i < 20; i++) { u.pos = u.mesh.position; stepHuman(u, 1 / 30); }
      u.human?.root?.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } });
      this.hu = u;
      // 12/15 武将の具足（K705）は部屋の窓の照り返しで札が白い斑に飛んだ→登用の写真（toyo_reveal.js studioRig）と同じく照り返しを切る
      if (K1215PV) { const k7 = !!u.human?.k705; this.scene.environment = k7 ? null : (this.envRT ? this.envRT.texture : null); this.renderer.toneMappingExposure = k7 ? 1.05 : 1.7; }   // 武将の具足の白糸の威が見本の部屋の強い露出（1.7）で雪のように飛んだ→戦の明るさに近く
      return true;
    } catch (e) { return false; }
  }

  setLook(G, opt) {
    if (!this.renderer) return;
    this.holder.clear();
    const u = {};
    const L = K1215PV && opt && opt.rankDress ? bestLook(u, G) : playerLook(G, undefined, opt);
    if (opt?.bare) { L.weapon = null; L.pole = false; L.flag = null; }   // K1840：兜を作る画面は、槍と旗が兜の前を横切らないように持たせない
    const m = buildModel(u, L);
    u.hand.rotation.x = -0.5; poseArms(u);
    this.holder.add(m);
    this.humanize(u, m);
    this.lookModel = m;
  }

  // 12/15 kaito「馬も本物と同じように」：見本の馬（出世の道・昇進・馬屋）も、戦の近くの馬と同じ骨入りの本物の馬（henrysteve973「Horse」CC BY 4.0・和鞍・馬具。humans_horses.js）を付ける。
  //   読めるまでは今の形の馬のまま。?k1215pv=0 で前
  realHorse(h) {
    if (!K1215PV || !h || !h.userData.horse) return;
    // K1834：①読める前の古い形の馬（角ばった人形）を見せない＝読めるまで隠す（読めなければ前の形で出す）
    //   ②乗り手のいない馬の手綱と力革は端の置き場が決まらず、馬の脇に細い棒（朱・金）が何本も立って映った（kaito 12/29 の写真）→ 馬屋の見本（uma1）と同じく毎コマ鐙を鞍から垂らし、手綱の紐を描かない
    const on = () => { if (this.horse !== h || !this.alive) return; h.visible = true; if (showHorse(h)) { const H = h.userData.horse; H.pose.visible = false; if (H.real) { H.real.showWait = 0; if (K1834) { driveHorse(h, 0, 0); this.uma1 = true; hangStirrups(h); } } } };
    if (K1834) h.visible = false;
    loadHorse().then(on).catch(() => { h.visible = true; });
  }
  // 12/15 本人の姿を位の本物の体で（昇進・語りの場面）。読めていなければ読んでから描き直す
  showBest(G, after) {
    this.setLook(G, { rankDress: true }); after?.();
    if (!this.bestReady() || !this.hu) { const m0 = K1834 ? this.lookModel : null; if (m0) m0.visible = false;   /* K1834：読めるまで古い人形を見せない */ this.loadGeneral().then(() => { if (this.alive && this.renderer) { this.setLook(G, { rankDress: true }); after?.(); } }).catch(() => { if (m0) m0.visible = true; }); }
  }
  // 12/15 位の本物の体（K697・K697S・K705）が読めているか
  bestReady() { return !K1215PV || !!(K697.ready && K697S.ready && K705.ready); }
  // ホームの今の姿：回さずに、顔と胸がこちらを向く斜め前で止める（骨の入った人の時だけ。kaito 11/1 A「本物らしい姿」）
  faceFront(heading = K1345FRONT ? 0 : 0.55) {   // K1345（12/23 kaito「ホームの本人は K697 を正面向きに」）：斜め 0.55 → 真正面。?k1345home=0 で前
    if (!this.hu || !this.lookModel) return false;
    this.spin = 0;
    this.holder.rotation.y = 0;
    this.hu.heading = heading; this.lookModel.rotation.y = heading;
    // 12/28 あいみ「ホームの ui が治らない」：手前の足先が下の縁で切れていた（下の縁＝足もとちょうど）。足もとに一割の余りを持たせる。?k1228hub=0 で前
    if (/[?&]k1228hub=0(&|$)/.test(location.search)) { this.camera.position.set(0, 1.3, 3.5); this.camera.lookAt(0, 1.0, 0); } else { this.camera.position.set(0, 1.18, 3.7); this.camera.lookAt(0, 0.89, 0); }
    if (this.hu.look?.myKb) { this.camera.position.set(0, 1.3, 4.35); this.camera.lookAt(0, 1.02, 0); }   // K1840：作った兜の高い前立が上の縁で切れないよう少し引く
    return true;
  }

  // K1476（kaito 12/25「馬の全体を見られないのと、全方向見れるようにしたい」）：問屋の馬。馬だけを回る軸の真ん中に立たせ、全身の大きさ（真ん中 c・軸からの半径 R・高さの半分 h）を返す。
  //   本物の馬が読めるのを待ってから量る（読めなければ今の形で）
  async setHorse(G, step, horseId) {
    this.holder.clear(); this.hu = null; this.spin = 0; this.holder.rotation.y = 0;
    const h = this.horse = buildHorse(horseStyle(step, myHorse({ ...G, horse: { ...(G.horse || {}), id: horseId } }).coat));
    h.visible = false; this.holder.add(h);
    await loadHorse().catch(() => {});
    if (this.horse !== h || !this.alive) return null;
    h.visible = true;
    if (K1215PV && showHorse(h)) { const H = h.userData.horse; H.pose.visible = false; if (H.real) { H.real.showWait = 0; driveHorse(h, 0, 0); } }
    const b = seenBox(h), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    h.position.x -= c.x; h.position.z -= c.z;
    this.uma1 = true; hangStirrups(h);
    return { c: new THREE.Vector3(0, c.y, 0), R: Math.hypot(s.x, s.z) / 2, h: s.y / 2 };
  }

  // 指で左右になぞって回す（ホームの今の姿。kaito 11/3 AC）。縦のなぞりは頁の送りに残す
  grab() {
    const c = this.canvas;
    let x0 = null, id = -1;
    c.addEventListener('pointerdown', (e) => { x0 = e.clientX; id = e.pointerId; this.spin = 0; try { c.setPointerCapture(id); } catch (err) { /* 掴めなくても回せる */ } });
    c.addEventListener('pointermove', (e) => { if (x0 == null || e.pointerId !== id) return; this.holder.rotation.y += (e.clientX - x0) * 0.012; x0 = e.clientX; });
    const up = () => { x0 = null; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }

  // 出世の道：段ごとの姿（足軽大将からは馬上）
  setStep(G, step, horseId) {
    if (!this.renderer) return;
    this.holder.clear();
    const u = {};
    if (K1215PV) {   // 12/15：出世の道・昇進も、その段の本物の体で立たせる（馬は人の横に。乗せると骨の人の座りが崩れるので並べる）
      const m = buildModel(u, bestLook(u, G, step));
      u.hand.rotation.x = -0.5; poseArms(u);
      this.holder.add(m);
      const ok = this.humanize(u, m);
      this.horse = null; this.uma1 = false;
      if (step >= 2) { this.horse = buildHorse(horseStyle(step, myHorse(horseId ? { ...G, horse: { ...(G.horse || {}), id: horseId } } : G).coat)); this.horse.position.set(-0.95, 0, -0.7); this.horse.rotation.y = 0.5; this.holder.add(this.horse); this.realHorse(this.horse); }
      this.holder.rotation.y = 0; this.spin = 0;
      if (ok) { u.heading = 0.45; m.rotation.y = 0.45; }
      const far = step >= 2 ? 5.6 : 4.2, lookY = step >= 2 ? 1.25 : 1.05;
      this.camera.position.set(step >= 2 ? -0.4 : 0, lookY + 0.3, far); this.camera.lookAt(step >= 2 ? -0.4 : 0, lookY, 0);
      // テスターA の A16（12/25）：人の体だけ先に読めていると、具足の無い下着姿のまま残った（馬の試着）。具足が後から読めた時も一度描き直す（?try=1・?k1444a16=0 で前）
      const a16 = !(globalThis.__k71off ? globalThis.__k71off('k1444a16') : true);
      if ((!ok || a16) && !this.bestReady() && !(ok && this.a16Once)) { this.a16Once = ok; if (K1834) m.visible = false;   /* K1834：位の本物の体が読めるまで、古い人形（別の位に見える姿）を見せない。読めなければ前の姿で出す */ this.loadGeneral().then(() => { if (this.alive) this.setStep(G, step, horseId); }).catch(() => { m.visible = true; }); }
      return;
    }
    const m = buildModel(u, playerLook(G, step, { rankDress: true }));
    u.hand.rotation.x = -0.5; poseArms(u);
    this.horse = null;
    if (step >= 2) {
      this.horse = buildHorse(horseStyle(step, myHorse(horseId ? { ...G, horse: { ...(G.horse || {}), id: horseId } } : G).coat));
      m.add(this.horse);
      for (const part of [u.body, u.hand, u.flag, u.uma]) if (part) part.position.y += 0.95;
      seatLegs(u);
    }
    this.holder.add(m);
    // 馬や馬印が入るように引く
    const far = step >= 6 ? 10 : step >= 2 ? 7.2 : 5.4;
    // 斜め前から見せる（馬が細く見えないように）
    this.holder.rotation.y = -0.6;
    const lookY = step >= 6 ? 2.5 : step >= 2 ? 1.75 : 1.35;
    this.camera.position.set(0, lookY + 0.35, far);
    this.camera.lookAt(0, lookY, 0);
  }

  // 武将の見本：名のある武将（units.js の GENERALS）を、その人の兜・甲冑・母衣で。図鑑などから（陣羽織は着せない：本の写真の具足に寄せる）
  // 人の素材がまだなら読んでから（図鑑など、城下を通らずに開く所のため）。読む重さは loadGeneral の戻り値（ms）
  async loadGeneral() {
    const t0 = performance.now();
    // 侍から上の具足のスキャンも読む（読まずに撮ると、戦の前の会話の武将が古い作りの角ばった甲冑に写った。kaito 11/5 BQ）
    await loadHumans(); await loadDomaru(); await loadKabuto(); await loadGusoku().catch(() => {});
    // youken I1（kaito 12/03「語りの場面で武将の具足が崩れる」・I2「戦と同じ新しい形をそのまま使う」）：戦の名のある武将と同じ当世具足の形（K697 の体・K705・kacchu7 の武将）も読む。
    //   読まずに撮ると、古い具足のスキャン（破れ紙の縁・引き伸ばされた絵）が寄りで写った。読めなければ前の形のまま
    await loadK697().then(() => Promise.all([loadK705(), K1215PV ? loadK697S() : null])).catch(() => {});
    return Math.round(performance.now() - t0);
  }
  setGeneral(nm, heading = 0.55, yoso = null) {   // yoso（K1926・会話だけ）：戦と同じ名・家・色の揃え
    const gd = GENERALS[nm];
    if (!this.renderer || !gd) return;
    this.holder.clear();
    this.horse = null;
    const u = { ...(yoso?.u || {}) };
    const L = { armor: gd.armor, lace: gd.lace, hat: gd.hat, sode: true, pole: false, flag: null, weapon: null, skin: gd.skin, saya: true, menpo: gd.menpo || 0, menpoStyle: gd.menpoStyle, horo: gd.horo ?? 0, haori: 0, noHaori: true, tier: 3, face: 'g:' + nm, mon: gd.mon, haoriMonCol: gd.haoriMonCol };
    yoso?.uni?.(L, { named: true, busho: true });
    const m = buildModel(u, L);
    u.hand.rotation.x = -0.5; poseArms(u);
    this.holder.add(m);
    // 前立が切れないよう、少し引いて上を入れる
    this.holder.rotation.y = -0.45;
    this.camera.position.set(0, 1.75, 5.8);
    this.camera.lookAt(0, 1.45, 0);
    // 骨の入った人は、顔と胸がこちらを向く向きに立たせる（待つ構えは体を少しひねるので、向きで正面へ戻す）
    if (this.humanize(u, m)) { this.holder.rotation.y = 0; u.heading = heading; m.rotation.y = u.heading; this.camera.position.set(0, 1.5, 4.4); this.camera.lookAt(0, 1.22, 0); }
  }

  dispose() {
    this.alive = false;
    if (this.envRT) { this.envRT.dispose(); this.envRT = null; }
    if (this.io) { this.io.disconnect(); this.io = null; }
    if (this.pvListeners) { for (const [t, fn] of this.pvListeners) { try { t.removeEventListener('dispose', fn); } catch (e) { /* 外せなくても進む */ } } this.pvListeners = null; }   // 12/27 F84 ?f84dom=1
    if (this.renderer) { const r = this.renderer; this.renderer = null; tsugiNoKoma(() => { r.dispose(); r.forceContextLoss?.(); }); }
  }
}

// タイトル画面の背景：朝靄の中に並ぶ足軽と幟
export function titleScene() {
  // タイトルの背景：朝靄の山あいに、足軽の列と幟。本編と同じ地面・木・空を使う
  const scene = new THREE.Scene();
  const world = new World(scene, {
    seed: 17, time: 'after', trees: 260, tufts: 3200, muddy: 0.5, mist: true, fogFar: 150,
    height: (x, z) => 2.2 * Math.sin(x * 0.04) * Math.cos(z * 0.035) + 6 * Math.exp(-((x + 30) ** 2 + (z + 40) ** 2) / 900) + 5 * Math.exp(-((x - 35) ** 2 + (z + 30) ** 2) / 700),
    paths: [[[-2, 40], [0, 0], [3, -40], [10, -120]]],
    clear: (x, z) => Math.abs(x) < 12 && z > -30 && z < 16,
  });
  const flags = [];
  const lookFor = (i) => ({ armor: 0x24221f, lace: [0x5a4630, 0x2e3a52, 0x4a3a2a][i % 3], hat: 'jingasa', sode: false, pole: true, flag: 'tokugawa', weapon: 'spear', skin: [0xb58c68, 0xa87f5c, 0xc09a74][i % 3], beard: i % 4 === 1 });
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 7; i++) {
      const u = {};
      const m = buildModel(u, lookFor(i + row));
      const x = (i - 3) * 1.4 + (row % 2) * 0.6, z = -row * 2.3 - 2;
      m.position.set(x, world.heightAt(x, z), z);
      m.rotation.y = Math.PI + (Math.random() - 0.5) * 0.15;
      const h = 0.93 + Math.random() * 0.12; m.scale.set(h * (0.95 + Math.random() * 0.1), h, h);
      u.hand.rotation.x = -0.5; poseArms(u);
      m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      scene.add(m);
      if (u.flag) flags.push(u.flag);
    }
  }
  let time = 0, disposed = false;
  const focus = new THREE.Vector3(0, 0, -4);
  return {
    scene,
    update(dt, camera) {
      if (!S.reduceMotion) time += dt;
      const a = 0.5 + Math.sin(time * 0.05) * 0.35;
      camera.position.set(Math.sin(a) * 9, world.heightAt(Math.sin(a) * 9, Math.cos(a) * 9 - 3) + 2.0 + Math.sin(time * 0.1) * 0.2, Math.cos(a) * 9 - 3);
      camera.lookAt(0, 1.6, -4);
      flags.forEach((f, i) => { f.rotation.y = -Math.PI / 2 + 0.6 + (S.flagMotion ? Math.sin(time * 2 + i) * 0.25 : 0); });
      if (S.flagMotion) FLAG_T.value += dt;
      world.update(dt, focus);
    },
    // 題の 3D を手放す（戦・城下へ入る時。iPhone は WebContent が 2GB で落ちるので、題の木・草・兵を戦の間まで持ち越さない）
    dispose() {
      if (disposed) return;
      disposed = true;
      // 地面の絵・兵・旗は次の戦も使う。画像本体を手放した共用画像を返すと、
      // 入り直しで再転送できず地面が黒くなる。戦と同じ所有権で共用品を守る。
      const resources = battleResources([sharedUnitResources(), sharedHumanResources(), sharedNatureResources(), sharedFlagResources(), sharedArmorResources()]);
      resources.add(scene); resources.add({ ...world });
      try { world.dispose(); } catch (e) { /* 残りは下で返す */ }
      resources.dispose();
      scene.clear();
      scene.background = scene.environment = null;
      scene.onBeforeRender = scene.onAfterRender = () => {};
    },
  };
}
