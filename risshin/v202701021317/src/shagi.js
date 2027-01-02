// 12/28 あいみ「放つ、クオリティーが低すぎる。狙いを定める感じにして」：問屋の弓の試し射ち。
//   前（toiya_try.js k1366）は押すと乱数の所へ必ず刺さり、狙う操作が無く、的場は茶色の板一枚だった。
//   ここでは本人が射場に立ち、押したまま引き絞り（打起し→引分け→会）、なぞって狙い、指を離すと放つ（離れ→残心）。
//   早く離すと弓が弱く手前に落ちる。長く持つと腕が震える。矢は重力で飛び、的・安土・地面のどこにでも刺さる。成績は四矢（○中り ×外れ）の印だけ。
//   体と弓の動きは戦の弓足軽と同じ（army_anim.js poseBow・yumi.js の和弓）。的は霞的の輪の割り（中白3.6・一黒3.6・二白3.0・二黒1.5・三白3.0・三黒3.3cm＝半径18cm）を的の大きさに合わせた。?k1228sha=0 で前
import * as THREE from 'three';
import { isEn } from './i18n.js';
import { S } from './settings.js';
import { sfx } from './audio.js';

const K1923 = typeof location === 'undefined' || !/[?&]k1923=0(&|$)/.test(location.search);
export const SHAGI = typeof location === 'undefined' || !/[?&]k1228sha=0(&|$)/.test(location.search);
const D = 18, R = 0.5, MY = 0.72, G = 9.8, V = 52, EYE = 1.5;   // 的までの遠さ・的の半径・的の中心の高さ・矢の速さ
const CSS = `.sha{position:fixed;inset:0;z-index:9700;background:#14120f;touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair;overflow:hidden}
.sha canvas{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;border-radius:0!important;display:block}
.sha-r{position:absolute;left:50%;top:50%;width:132px;height:132px;margin:-66px 0 0 -66px;pointer-events:none;opacity:0;transition:opacity .2s}
.sha-r.on{opacity:1}.sha-r svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 2px #000)}
.sha-b{position:absolute;left:max(12px,env(safe-area-inset-left,0px));top:max(12px,env(safe-area-inset-top,0px));min-width:88px;min-height:44px;background:#14120fd9;color:#ece4d2;border:1px solid #c2a25a;border-radius:4px;font-size:max(15px,calc(15px * var(--text-scale,1)));cursor:pointer}
.sha-m{position:absolute;right:max(14px,env(safe-area-inset-right,0px));top:max(12px,env(safe-area-inset-top,0px));display:flex;gap:8px;padding:8px 12px;background:#14120fb3;border-radius:4px;pointer-events:none}
.sha-m i{width:26px;height:26px;box-sizing:border-box;border-radius:50%;border:2px solid #ece4d255}
.sha-m i.o{border:4px solid #e8c77a}.sha-m i.c{border:4px solid #e8c77a;background:#b3261e}
.sha-m i.x{border:0;border-radius:0;background:linear-gradient(45deg,transparent 43%,#ece4d2 43% 57%,transparent 57%),linear-gradient(-45deg,transparent 43%,#ece4d2 43% 57%,transparent 57%)}
.sha-h{position:absolute;left:50%;bottom:max(16px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);padding:8px 18px;background:#14120fd9;color:#ece4d2;border-radius:4px;font-size:max(15px,calc(16px * var(--text-scale,1)));white-space:nowrap;pointer-events:none;transition:opacity .3s}`;
const tl = new THREE.TextureLoader();
const tex = (n, rx, ry, list) => { const t = tl.load(new URL(`../assets/tex/${n}.jpg`, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; list.push(t); return t; };
const ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

function matoTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  for (const [r, k] of [[18, 0], [14.7, 1], [11.7, 0], [10.2, 1], [7.2, 0], [3.6, 1]]) { g.fillStyle = k ? '#efe8d6' : '#1d1a18'; g.beginPath(); g.arc(256, 256, r / 18 * 256, 0, 7); g.fill(); }
  // 和紙の目と墨のむら
  for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${i & 1 ? '90,75,50' : '255,250,235'},.07)`; const x = Math.random() * 512, y = Math.random() * 512, a = Math.random() * 6.3, l = 6 + Math.random() * 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// 安土の面の z（的の高さで -D の少し奥。下ほど手前へ出る土の坂）
const bankZ = (y) => -D - 0.24 - (y - MY) * 0.36;
function buildRange(env, bag) {
  const sc = new THREE.Scene(), M = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.95, ...o }); bag.push(m); return m; };
  const add = (g, m, x, y, z, ry = 0, shadow = true) => { bag.push(g); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = shadow; o.receiveShadow = true; sc.add(o); return o; };
  sc.environment = env; sc.fog = new THREE.Fog(0xc6cfd2, 30, 95);
  const sky = tex('sky_day', 1, 1, bag); sky.wrapT = THREE.ClampToEdgeWrapping;
  const dome = add(new THREE.CylinderGeometry(88, 88, 60, 32, 1, true), new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(1.7, 1.72, 1.75), side: THREE.BackSide, fog: false, toneMapped: false }), 0, 24, 0, Math.PI, false); dome.receiveShadow = false; bag.push(dome.material);
  add(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), M({ map: tex('ground_grass', 40, 40, bag) }), 0, 0, 0, 0, false);
  add(new THREE.PlaneGeometry(10.4, 3.4).rotateX(-Math.PI / 2), M({ map: tex('ground_dirt', 4, 1.3, bag), color: 0xd8c8a8 }), 0, 0.012, -D + 1.6, 0, false);
  // 安土：湿った砂を盛った坂。面に掻き目の細かい凸凹
  const bg = new THREE.PlaneGeometry(9.4, 2.35, 70, 20), p = bg.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 1.17, x = p.getX(i); p.setXYZ(i, x, y, bankZ(y) + (Math.sin(x * 7.3) * Math.sin(y * 9.1 + x) + Math.sin(x * 23 + y * 17) * 0.5) * 0.012); }
  bg.computeVertexNormals();
  const bank = add(bg, M({ map: tex('ground_dirt', 5, 1.3, bag), color: 0xc2a880 }), 0, 0, 0); bank.castShadow = false;
  // 的場の屋根（垜屋）：柱・桁・瓦の片流れ・後ろの土壁
  const wood = M({ map: tex('bldg_q_ita', 1, 2, bag), color: 0x8a6a4a }), wall = M({ map: tex('bldg_plaster', 4, 1, bag), color: new THREE.Color(1.75, 1.68, 1.5) }), kaw = M({ map: tex('bldg_q_kawara', 5, 1.2, bag), color: 0x9a9ea2 });
  for (const x of [-4.9, -1.65, 1.65, 4.9]) add(new THREE.BoxGeometry(0.16, 3.3, 0.16), wood, x, 1.65, -D + (Math.abs(x) > 3 ? 0.5 : -1.35));
  add(new THREE.BoxGeometry(10.4, 0.2, 0.18), wood, 0, 3.2, -D + 0.5);
  add(new THREE.BoxGeometry(10, 3.4, 0.14), wall, 0, 1.7, -D - 1.6);
  const roof = add(new THREE.BoxGeometry(11, 0.14, 3.4), kaw, 0, 3.62, -D - 0.45); roof.rotation.x = 0.27;
  add(new THREE.BoxGeometry(11.1, 0.12, 0.12), wood, 0, 3.13, -D + 1.2);
  // 矢道の両脇の土塀（瓦の笠木）
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.3, 1.9, 22), wall, s * 7.2, 0.95, -D + 7); add(new THREE.BoxGeometry(0.75, 0.16, 22.2), kaw, s * 7.2, 1.96, -D + 7); }
  // 遠い山なみ
  for (const [z, h, col, seed] of [[-62, 11.5, 0xa9b8bd, 1], [-55, 7, 0x7d9080, 4]]) { const sh = new THREE.Shape(); sh.moveTo(-60, -2); for (let x = -60; x <= 60; x += 2.5) sh.lineTo(x, h * (0.6 + 0.24 * Math.sin(x * 0.05 + seed) + 0.13 * Math.sin(x * 0.13 + seed * 2) + 0.04 * Math.sin(x * 0.61))); sh.lineTo(60, -2); const m = new THREE.MeshBasicMaterial({ color: col, fog: false }); bag.push(m); add(new THREE.ShapeGeometry(sh), m, 0, 0, z, 0, false); }
  // 的：木の輪に紙を張り、少し上を向けて（五度）安土に立てる
  const mato = new THREE.Group(), mt = matoTex(); bag.push(mt);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.34, 48, 1, true).rotateX(Math.PI / 2), wood), face = new THREE.Mesh(new THREE.CircleGeometry(R, 56), M({ map: mt, roughness: 0.85 }));
  rim.position.z = -0.17; rim.castShadow = true; face.receiveShadow = true; bag.push(rim.geometry, face.geometry); mato.add(rim, face); mato.position.set(0, MY, -D); mato.rotation.x = -0.087; sc.add(mato);
  sc.add(new THREE.HemisphereLight(0xdde8f2, 0x6a5a40, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(-7, 13, 4); sun.target.position.set(0, 0.5, -8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 13; c.bottom = -13; c.near = 1; c.far = 40; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sc.add(sun, sun.target); bag.push(sun.shadow);
  return { sc, mato };
}

let open = false;
// pv＝問屋の描き場（描く機械だけを借り、閉じたら元へ戻す）、k＝{ m：人の形 }
export async function openShagi(pv, k, back) {
  const u = pv.hu;
  if (open || !u || !u.wpn?.userData.bow || !pv.renderer) return false;
  open = true;
  const [{ ArmyAnim }, { loadYumi }, { stepHuman }] = await Promise.all([import('./army_anim.js'), import('./yumi.js'), import('./humans.js')]);
  await loadYumi().catch(() => {});
  const { arrowGeometry, UNIT_MAT } = await import('./units_model.js'), { YUMI } = await import('./yumi.js');
  if (!pv.alive || !pv.renderer) { open = false; return false; }
  const cv = pv.canvas, home = cv.parentElement, nextEl = cv.nextSibling, rd = pv.renderer, keep = { hold: pv.hold, par: k.m.parent, vis: k.m.visible, pos: k.m.position.clone(), rot: k.m.rotation.clone(), w: rd.domElement.width / rd.getPixelRatio(), h: rd.domElement.height / rd.getPixelRatio(), exp: rd.toneMappingExposure };
  if (!document.getElementById('sha-css')) { const s = document.createElement('style'); s.id = 'sha-css'; s.textContent = CSS; document.head.append(s); }
  const el = document.createElement('div'); el.className = 'sha'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', isEn() ? 'Archery range' : '射場');
  el.innerHTML = `<div class="sha-r"><svg viewBox="-66 -66 132 132" fill="none" stroke="#f4e3b0" stroke-width="2.4"><circle r="60"/><path d="M0-60V-48M0 60V48M-60 0H-48M60 0H48"/><circle r="2.2" fill="#f4e3b0" stroke="none"/></svg></div><div class="sha-m" role="img"><i></i><i></i><i></i><i></i></div><button type="button" class="sha-b">${isEn() ? 'Back' : '戻る'}</button><div class="sha-h">${isEn() ? 'Hold to draw · drag to aim · release to shoot' : '押したまま引く　なぞって狙う　離すと放つ'}</div>`;
  el.prepend(cv); document.body.append(el);
  pv.hold = () => true;
  const bag = [], { sc, mato } = buildRange(pv.envRT ? pv.envRT.texture : null, bag), cam = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
  const man = new THREE.Group(); man.rotation.y = Math.PI; sc.add(man); man.add(k.m); k.m.visible = true; k.m.position.set(0, 0, 0); k.m.rotation.set(0, 0, 0);
  if (u.id == null) u.id = 0; u.heading = 0; u.camD = 1; u.isPlayer = true; u.atk = null; u.relT = 0; u.bpr = null;
  rd.toneMappingExposure = 1.0;
  const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; rd.setSize(w, h, false); cam.aspect = w / h; };
  fit(); addEventListener('resize', fit);
  const ring = el.querySelector('.sha-r'), circ = ring.querySelector('circle'), marks = [...el.querySelectorAll('.sha-m i')], hint = el.querySelector('.sha-h');
  const A = { x: 0.5, y: MY + 0.45 }, sway = { x: 0, y: 0 }, fake = { time: 0, bowTakeArrow() {} }, arrows = [], tip = new THREE.Vector3(), aim = new THREE.Vector3(0, 1.55, 0.25), kata = new THREE.Vector3(0.62, 1.86, 1.5), tmp = new THREE.Vector3(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  let state = 'rest', t = 0, draw = 0, z = 0, look = 0, watch = null, raf = 0, last = 0, shots = [], dead = false, held = false;
  let sock = null; k.m.traverse((o) => { if (o.name === 'sock:Head') sock = o; });
  const near = () => YUMI.ready;
  const press = () => { held = true; if (state === 'rest') { state = 'draw'; t = 0; hint.style.opacity = 0; } };
  // 的の面の狙いの点へ届く向きと速さ（真っ直ぐの向きに、落ちる分だけ上を狙う）
  const loose = () => {
    held = false; if (state !== 'draw') return;
    const pull = ease(0.55, 1.5, t);
    if (pull < 0.12) { state = 'rest'; t = 0; hint.style.opacity = 1; return; }   // まだ引いていない：弓を下ろす
    u.wpn.userData.bow.ar.getWorldPosition(tip);
    const to = tmp.set(A.x + sway.x, A.y + sway.y, -D), dx = to.x - tip.x, dz = to.z - tip.z, dist = Math.hypot(dx, dz), T = dist / V, vy = (to.y - tip.y) / T + 0.5 * G * T, f = 0.35 + 0.65 * pull;
    const m = new THREE.Mesh(near() ? YUMI.ya : arrowGeometry(), near() ? YUMI.arrowMat : UNIT_MAT); m.castShadow = true; m.position.copy(tip); sc.add(m);
    const a = { m, v: new THREE.Vector3(dx / T, vy, dz / T).multiplyScalar(f), fly: true, w: 0, t: 0, q0: new THREE.Quaternion() };
    arrows.push(a); if (arrows.length > 12) sc.remove(arrows.shift().m);
    state = 'loose'; t = 0; u.relT = 0.55; watch = a; sfx('arrow', 0.9); hint.style.opacity = 0;
  };
  const stick = (a, deep, kind) => {
    a.fly = false; a.t = 0; a.w = kind === 'ground' ? 0.02 : 0.05; a.m.position.addScaledVector(tmp.copy(a.v).normalize(), deep); a.q0.copy(a.m.quaternion);
    const rr = kind === 'mato' ? Math.hypot(a.m.position.x, a.m.position.y - MY) / R : 9;
    if (shots.length >= 4) { shots = []; for (const e of marks) e.className = ''; }
    marks[shots.length].className = rr <= 0.2 ? 'c' : rr <= 1 ? 'o' : 'x'; shots.push(rr);
    marks[0].parentElement.setAttribute('aria-label', isEn() ? `${shots.filter((s) => s <= 1).length} of ${shots.length} on target` : `${shots.length}本のうち ${shots.filter((s) => s <= 1).length}本 的中`);
    sfx(kind === 'mato' ? 'wood' : 'arrowGround', kind === 'mato' ? 1 : 0.9);
  };
  const flyStep = (a, dt) => {
    for (let i = 0, n = 4, h = dt / n; i < n && a.fly; i++) {
      const p = a.m.position, z0 = p.z, y0 = p.y, x0 = p.x;
      a.v.y -= G * h; p.addScaledVector(a.v, h); a.m.quaternion.setFromUnitVectors(Z, tmp.copy(a.v).normalize());
      const cut = (zz) => { const f = (z0 - zz) / Math.max(1e-6, z0 - p.z); return [x0 + (p.x - x0) * f, y0 + (p.y - y0) * f]; };
      const fz = -D + (p.y - MY) * -0.087;
      if (z0 > fz && p.z <= fz) { const [x, y] = cut(fz); if (Math.hypot(x, y - MY) <= R) { p.set(x, y, fz); stick(a, 0.09, 'mato'); break; } }
      if (Math.abs(p.x) < 4.7 && p.y < 2.35 && p.z <= bankZ(p.y)) { const zz = bankZ(p.y), [x, y] = cut(zz); p.set(x, y, zz); stick(a, 0.16, 'bank'); break; }
      if (p.y <= 0.01) { p.y = 0.01; stick(a, 0.1, 'ground'); break; }
      if (p.z < -D - 1.5 || Math.abs(p.x) > 7) stick(a, 0.05, 'wall');
    }
  };
  const step = (dt) => {
    t += dt; fake.time += dt;
    if (state === 'draw') {
      // 打起し 0.45 秒 → 引分け 1 秒 → 会（いっぱいに引いて狙う）
      const e = t < 0.45 ? 0.8 + t / 0.45 * 0.5 : t < 1.5 ? 1.3 + (t - 0.45) / 1.05 * 0.7 : 2.1;
      u.atk = { bow: true, dur: 3, t: 3 - e };
    } else { u.atk = null; if (u.relT > 0) u.relT = Math.max(0, u.relT - dt * 0.7); if (state === 'loose' && t > 1.6 && !(watch && watch.fly)) { state = held ? 'draw' : 'rest'; t = 0; } }
    const kai = state === 'draw' ? ease(0.45, 1.5, t) : 0; draw = kai;
    // 狙いの揺れ：引き始めは大きく、会で落ち着き、三秒を過ぎると腕が震える
    const calm = S.reduceMotion ? 0.35 : 1, amp = calm * (0.2 - 0.165 * ease(1.1, 2.2, t) + 0.2 * ease(4.2, 8, t)), tr = calm * 0.03 * ease(4, 7, t);
    sway.x = (Math.sin(fake.time * 1.7) * 0.7 + Math.sin(fake.time * 2.9 + 1) * 0.3) * amp + Math.sin(fake.time * 31) * tr;
    sway.y = (Math.sin(fake.time * 1.3 + 2) * 0.7 + Math.sin(fake.time * 3.3) * 0.3) * amp + Math.sin(fake.time * 27 + 1) * tr;
    const ax = A.x + sway.x * kai, ay = A.y + sway.y * kai;
    man.rotation.y = Math.PI - Math.atan2(ax, D) * 1; u.bowElev = Math.atan2(ay - EYE, D) + 0.03;
    ArmyAnim.poseBow.call(fake, u, dt); u.pos = u.mesh.position; stepHuman(u, dt);
    for (const a of arrows) {
      if (a.fly) flyStep(a, dt);
      else if (a.w > 0.0008) { a.t += dt; a.w *= Math.exp(-dt * 6); a.m.quaternion.copy(a.q0).multiply(q.setFromAxisAngle(tmp.set(1, 0, 0), Math.sin(a.t * 95) * a.w)); }   // 刺さった鏃を支点に矢筈が震える
    }
    // 目：右の肩越し。引くほど的へ寄り、刺さった所を少しの間見せる
    z += (kai - z) * Math.min(1, dt * 5); const see = state === 'loose' && watch && !watch.fly && t < 1.35 ? 1 : 0; look = see;   // 刺さった所は、的のそばの斜めの目に切り替えて見せる
    // 引くほど、目は本人の顔の所へ寄る＝引いた弓と矢の先に的が見える
    // K1923（aimi 12/31「弓を試すときに引っ張って狙いを定めようとしたら視点がおかしくなる」）：顔の所まで寄ると、体が一つながりの今の具足では目が胸と袖の中へ入り、画面が真っ黒だった。
    //   引いても右の肩越しに留め、少しだけ寄る（弓と矢の先に的が見える）。?k1923=0 で前
    cam.position.set(0.72, 1.66, 1.75).lerp(K1923 ? kata : aim, z);
    if (look) { const p = watch.m.position; cam.position.set(p.x + 1.5, Math.max(0.5, p.y + 0.55), p.z + 2.3); cam.lookAt(p.x, p.y, p.z + 0.25); cam.fov = 34; }
    else { cam.lookAt(ax, ay, -D); cam.fov = (cam.aspect > 1 ? 34 : 50) * (1 - 0.22 * z); }
    if (sock) sock.visible = K1923 || z < 0.55;   // 目が顔の所へ来たら自分の兜と顔を隠す
    cam.updateProjectionMatrix();
    ring.classList.toggle('on', state === 'draw' && kai > 0.05 && look < 0.2); circ.setAttribute('r', String(60 - 34 * kai + 160 * Math.max(0, amp - 0.035) * kai));
  };
  const loop = (now) => {
    if (dead) return; if (!pv.alive || !el.isConnected) { close(); return; }
    raf = requestAnimationFrame(loop); if (document.hidden) { last = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    step(dt); rd.render(sc, cam);
  };
  // なぞる：画面の動きと狙いの点の動きを揃える（寄るほど細かく狙える）
  let pid = null, px = 0, py = 0;
  const move = (dx, dy) => { const f = 2 * D * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, el.clientHeight) * 0.8; A.x = Math.max(-3.5, Math.min(3.5, A.x + dx * f)); A.y = Math.max(0.05, Math.min(3, A.y - dy * f)); };
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || pid != null) return; e.preventDefault(); pid = e.pointerId; px = e.clientX; py = e.clientY; try { el.setPointerCapture(pid); } catch (x) { /* 掴めなくても狙える */ } press(); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; move(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; });
  const up = (e) => { if (e.pointerId !== pid) return; pid = null; if (e.type === 'pointerup') loose(); else { held = false; if (state === 'draw') { state = 'rest'; t = 0; } } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('keydown', (e) => { e.stopPropagation(); const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (e.key === 'Escape') { e.preventDefault(); close(); } else if (d) { e.preventDefault(); move(...d); } else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); if (!e.repeat) press(); } });
  el.addEventListener('keyup', (e) => { e.stopPropagation(); if (e.key === ' ' && !e.target.closest('button')) loose(); });
  function close() {
    if (dead) return; dead = true; open = false; cancelAnimationFrame(raf); removeEventListener('resize', fit);
    u.atk = null; u.relT = 0; u.bowPh = null; u.bowR = null; u.bpr = null; u.isPlayer = undefined; u.wpn.userData.bow.ar.visible = false; if (sock) sock.visible = true;
    if (pv.alive && keep.par) { keep.par.add(k.m); k.m.visible = keep.vis; k.m.position.copy(keep.pos); k.m.rotation.copy(keep.rot); }
    if (home?.isConnected) home.insertBefore(cv, nextEl?.isConnected ? nextEl : home.firstChild);
    el.remove(); for (const x of bag) x.dispose?.();
    if (pv.alive && pv.renderer) { rd.toneMappingExposure = keep.exp; rd.setSize(keep.w, keep.h, false); pv.hold = keep.hold; }
    back?.();
  }
  el.querySelector('.sha-b').onclick = close; el.focus({ preventScroll: true });
  raf = requestAnimationFrame(loop);
  window.__shagi = { A, press, loose, close, shots: () => shots, state: () => [state, +t.toFixed(2), +draw.toFixed(2)], sway, arrows, cam, sc };
  return true;
}
