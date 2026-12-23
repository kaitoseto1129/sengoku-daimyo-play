// ======================================================================
// 通りの人込み（kaito 10/2 二回目 ②）
// 遠い人は軽い描き方：一つの InstancedMesh（小袖の形・人ごとの色）で何十人も一度に描く。
// 近づくと、同じ色の本物の人（使い回す数人の組）がその場に入れ替わり、ぶつかれば避け、話しかけられる。
// 離れると、また軽い形に戻る（GTA の通行人と同じ考え）。
// 人の数は刻（夜は少ない）・雨（半分）・出世の格（lv が上がるほど賑わう）で変わる。
// ======================================================================
import * as THREE from 'three';
import { talkPairsTick } from './town_talk.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { allyGroup } from './bhelp.js';
import { S as SETTINGS } from './settings.js';
import { park, unpark, giveUmbrella } from './town_air.js';
import { ladderStep } from './state.js';
import { townNear } from './audio.js';

// 歩く道（折れ線）：loop は輪、それ以外は端で折り返す。w は道の幅の半分（人が散らばる幅）
// 11/17 K170：西の路地と村の道・市から寺への道は二〜三人で、通ると誰もいない時が多かった。人を倍ほどに（軽い形・一つの描き）
const ROUTES = [
  // 11/17 K170：大通りの人の道は北の辻（z 28）で終わり、辻から城へ上る道（武家町）は人が絶えていた。城の門の手前（z 66）まで伸ばす
  { pts: [[0, -76], [0, -50], [0, -22], [0, 4], [0, 28], [0, 48], [0, 66]], w: 4.5, n: 26 },   // 11/17 K170：通りの真ん中が空いて見えた。幅いっぱいに散らし人も足す
  { pts: [[-56, 30], [-20, 30], [0, 30], [20, 30], [56, 30]], w: 2.4, n: 8 }, // 11/17 K170：辻の東西の端は一人二人だった
  { pts: [[-58, 30], [-44, 30], [-30, 30]], w: 2.0, n: 3 }, // 11/17 K170：辻の西の端（寺の側）は一人きりの時が多かった
  { pts: [[6, -51], [18, -51], [18, -37], [18, -24], [6, -24], [6, -37]], w: 1.2, loop: true, n: 6 },
  { pts: [[-3, -22], [-20, -22], [-33, -22], [-33, -45], [-33, -62]], w: 1.3, n: 7 }, // 11/17 K170：西の路地の奥（z -40）は二人だった
  { pts: [[-33, -22], [-33, 0], [-33, 14]], w: 1.2, n: 4 },
  { pts: [[4, -38], [20, -38], [30, -38], [36, -38]], w: 1.0, n: 4 },
  { pts: [[0, -78], [0, -100], [0, -130], [0, -165]], w: 2.6, n: 8 }, // 11/19 K170：門の外の街道は家並みが -190 まで続くのに人は -130 まで・二人きりだった。奥まで伸ばし倍に // 11/17 K170：南の村への道は二人きりで、出入りの往来に見えなかった
];
const LINES = {
  day: ['今日は人出が多いのう', '楽市のおかげで、よそからも商人が来る', '城の普請で、また人足を集めとるそうな', '戦の噂で、米の値が上がっとる', '今日は味噌が安いぞ', 'うちの子が足軽に取られてのう', '美濃へ出るらしい', 'また戦か。畑が荒れるわい', '鍛冶場の槌の音が昼も止まぬ', 'あの荷車、米俵が崩れそうじゃ', 'お侍さまのお通りじゃ、道を空けい', '今年の稲は出来がええ', '寺の鐘が鳴ったら昼飯じゃ', '馬が増えたのう。出陣が近いか', '塩は足りとるか。値が上がるぞ', '城の堀を深くするんじゃと', '川の水が冷とうなってきた', 'あそこの団子屋は旨いと評判じゃ', '子らが鬼ごっこで通りを走りよる', '山の向こうの様子を聞いたか'],
  dusk: ['日が暮れる前に帰らねば', '夕餉の支度じゃ。急がんと', '今日もよう歩いた', '店じまいじゃ。また明日', '飯の匂いがしてきたのう', '暗くなる前に水を汲んでおかねば', '今日の稼ぎは上々じゃ', '鐘が鳴った。もう帰ろう', '雨戸を閉めて回らねば'],
  night: ['夜道は物騒じゃ。お侍さまも気をつけなされ', '提灯が無いと足元が見えん', '火の用心、火の用心', 'こんな夜更けに何用じゃ', '犬が吠えておる。誰か来たか', 'もう寝る刻じゃ', '月が明るいのう', '見回りのご苦労さまじゃ'],
  rain: ['ひどい降りじゃ', '傘を持ってきてよかった', '濡れ鼠じゃ……', '傘が飛ばされそうじゃ', 'ぬかるみで足が重い', '雨で市がさっぱりじゃ', '軒下で雨宿りじゃ', '蓑がもう重うてのう', '火縄が濡れては戦にならん'],
};
// 身分で町の人の振る舞いが替わる（K308 要件37・92）：足軽までは誰も気にしない／足軽大将＝近くで会釈／侍大将＝道を開けて頭を下げる／武将から＝脇へ退いて深く頭を下げる
const BUMP_HIGH = ['これはご無礼を', 'お許しくだされ', 'へへっ、失礼を'];
const BOW_SAY = ['お通りくだされ', 'ご苦労さまにございます', 'ご武運を'];
const BUMP = ['危ないのう！', 'どこを見て歩いとる', 'おっと……気をつけなされ', 'わっ、押さんでくだされ'];

// ---- 軽い人の形：小袖の胴（色を人ごとに）・帯・頭・髷・腕・脛 ----
// aTint：1 の所だけ人ごとの色を掛ける（顔や髪は色を変えない）
export function personGeo() {
  const parts = [];
  const add = (g, hex, tint) => {
    const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3), t = new Float32Array(n).fill(tint ? 1 : 0);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aTint', new THREE.BufferAttribute(t, 1));
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    parts.push(g);
  };
  const robe = new THREE.CylinderGeometry(0.15, 0.25, 1.12, 8); robe.translate(0, 0.72, 0); add(robe, 0xffffff, true);
  const sh = new THREE.CylinderGeometry(0.2, 0.17, 0.2, 8); sh.translate(0, 1.32, 0); add(sh, 0xffffff, true);
  const obi = new THREE.CylinderGeometry(0.175, 0.185, 0.12, 8); obi.translate(0, 1.0, 0); add(obi, 0x2a2420, false);
  for (const s of [-1, 1]) {
    const arm = new THREE.BoxGeometry(0.11, 0.6, 0.13); arm.translate(s * 0.23, 1.06, 0.02); arm.rotateZ(s * 0.06); add(arm, 0xe6e6e6, true);
    const hand = new THREE.BoxGeometry(0.07, 0.08, 0.08); hand.translate(s * 0.25, 0.73, 0.03); add(hand, 0xb58c68, false);
    const shin = new THREE.BoxGeometry(0.08, 0.2, 0.08); shin.translate(s * 0.08, 0.1, 0); add(shin, 0x9c7453, false);
  }
  const head = new THREE.SphereGeometry(0.11, 8, 6); head.scale(1, 1.12, 1); head.translate(0, 1.54, 0.01); add(head, 0xb58c68, false);
  const hair = new THREE.SphereGeometry(0.115, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55); hair.translate(0, 1.56, -0.005); add(hair, 0x1a1612, false);
  const mage = new THREE.BoxGeometry(0.04, 0.04, 0.13); mage.translate(0, 1.68, -0.02); add(mage, 0x1a1612, false);
  return mergeGeometries(parts);
}
export function tintMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aTint;\n' + sh.vertexShader.replace('#include <color_vertex>',
      'vColor = vec3(1.0);\nvColor *= color;\n#ifdef USE_INSTANCING_COLOR\nvColor *= mix(vec3(1.0), instanceColor.xyz, aTint);\n#endif');
  };
  return m;
}
let GEO = null, MATL = null, UGEO = null, UMAT = null, KGEO = null, KMAT = null;

// ======================================================================
// ctx：{ dress, cloth（色の並び）, lv（出世の格 0〜4） }
export function crowdSetup(rt, ctx) {
  const F = rt.flags, low = false;
  const lv = ctx.lv || 0;
  // 洛中洛外図の通りは人で埋まる。足軽の頃の町でも往来が絶えないように（遠い人は軽い形なので重さはほぼ増えない）
  const scale = (low ? 0.85 : 1) * (0.8 + lv * 0.12);
  // 本物に入れ替わる組：色ごとに一人ずつ（色の並びの頭から）
  const nPool = low ? 7 : 11;
  const C = F.crowd = { agents: [], pool: [], near: low ? 15 : 21, chkT: 0, spd: 1.35, bumpT: -9, said: 0, lv, st: ladderStep(rt.G), bowSayT: -99 };
  for (let i = 0; i < nPool; i++) {
    const ci = (i * 7 + 3) % ctx.cloth.length;
    const g = allyGroup(rt, { name: '町の人', anchor: { x: 0, z: 0 }, facing: 0, order: 'hold', noRout: true, width: 1, speed: 1.15, march: false, aggro: 0, seekRange: 0, fixed: true },
      [{ type: 'porter', n: 1, o: { flag: null, invuln: true, weapon: 'none' } }]);
    const u = g.units[0];
    if (!u) continue;
    ctx.dress(rt, u, i % 5 === 4 ? 'elder' : 'townsman', i);
    u.name = '町の人';
    u.civ = true; u.civKind = 'townsman';
    const P = { g, u, ci, ag: null, i: 200 + i, crowd: true, talkT: 0, elder: i % 5 === 4 };
    giveUmbrella(P);
    park(P);
    C.pool.push(P);
    rt.addInteract('crowd' + i, () => (P.ag && u.alive && !u.downed ? { x: u.pos.x, z: u.pos.z } : null), '話す　町の人', () => talk(rt, P), { r: 2.2 });
  }
  const cis = C.pool.map((P) => P.ci);
  // 歩く人（データだけ。描くのは軽い形）
  let s = 11;
  const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // 11/19 K170：川沿いの町（清洲）の東の脇の屋敷の前（townscape の門の並ぶ路地 x 40.5）は人が一人もいなかった。屋敷へ出入りする人の道
  const routes = rt.def && rt.def.riverside ? ROUTES.concat([{ pts: [[40.5, 29], [40.5, 9], [40.5, -11]], w: 1.1, n: 4 }]) : ROUTES;
  for (const [ri, r] of routes.entries()) {
    // 11/14 K170（kaito 11/11「GTA 並みに・人が行き交う」）：通りの写真で人が二、三人しか見えなかった。軽い形の往来を倍に（一つの描画のまま）
    const n = Math.max(2, Math.round(r.n * scale * 4.2));
    for (let k = 0; k < n; k++) {
      const a = { r, ri, seg: Math.floor(R() * (r.pts.length - 1)), dir: R() < 0.5 ? 1 : -1, off: (R() * 2 - 1) * r.w, k: 0.85 + R() * 0.3, ci: cis[Math.floor(R() * cis.length)], on: true, x: 0, z: 0, h: 0, ph: R() * 6, bound: null, umb: R() < 0.55, sc: 0.92 + R() * 0.12, i: k };
      a.u = R();   // 区間の中の位置
      place(a);
      a.y = rt.world.heightAt(a.x, a.z);
      a.elapsed = 0; a.slot = C.agents.length % 4;
      a.matrix = new THREE.Matrix4(); a.ready = false;
      C.agents.push(a);
    }
  }
  // 軽い形（一つの InstancedMesh）と、雨の傘（もう一つ）
  if (!GEO) { GEO = personGeo(); MATL = tintMat(); }
  const im = new THREE.InstancedMesh(GEO, MATL, C.agents.length);
  im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.count = 0;
  rt.scene.add(im);
  C.im = im;
  if (!UGEO) {
    const t = new THREE.ConeGeometry(0.6, 0.3, 10, 1, true); t.translate(0, 2.12, 0);
    const st = new THREE.CylinderGeometry(0.014, 0.014, 1.1, 4); st.translate(0, 1.55, 0);
    UGEO = mergeGeometries([t.toNonIndexed(), st.toNonIndexed()].map((g) => { g.deleteAttribute('uv'); return g; }));
    UMAT = new THREE.MeshLambertMaterial({ color: 0xb8894a, side: THREE.DoubleSide });
  }
  const um = new THREE.InstancedMesh(UGEO, UMAT, C.agents.length);
  um.frustumCulled = false; um.count = 0;
  rt.scene.add(um);
  C.um = um;
  // 11/19 K170：遠くの人が皆同じ頭（髷）で、通りが同じ人形の行列に見えた。三人に一人ほどに菅笠（晴れの日・旅や荷運びの人）
  //   一つの形を使い回す（描く回数は一つ増えるだけ）。雨の日は傘に替わる
  if (!KGEO) {
    const k = new THREE.ConeGeometry(0.27, 0.13, 10, 1, false); k.translate(0, 1.72, 0.01);
    KGEO = k.toNonIndexed(); KGEO.deleteAttribute('uv');
    KMAT = new THREE.MeshLambertMaterial({ color: 0xa88a58 });
  }
  const km = new THREE.InstancedMesh(KGEO, KMAT, C.agents.length);
  km.frustumCulled = false; km.count = 0;
  rt.scene.add(km);
  C.km = km;
  C.cloth = ctx.cloth.map((h) => new THREE.Color(h));
  C.q = new THREE.Quaternion(); C.p = new THREE.Vector3(); C.sv = new THREE.Vector3(); C.up = new THREE.Vector3(0, 1, 0);
  C.frame = 0; C.frustum = new THREE.Frustum(); C.view = new THREE.Matrix4();
  // 傘と手足も含め、画面の端で更新が間引かれない大きさにする。
  C.sphere = new THREE.Sphere(new THREE.Vector3(), 2.4);
}

// 区間の中の位置（a.u）から、場所と向きを出す
function place(a) {
  const pts = a.r.pts, p0 = pts[a.seg], p1 = pts[a.r.loop ? (a.seg + 1) % pts.length : a.seg + 1];
  const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz) || 1;
  const nx = -dz / L, nz = dx / L;
  a.x = p0[0] + dx * a.u + nx * a.off; a.z = p0[1] + dz * a.u + nz * a.off;
  a.h = Math.atan2(dx * a.dir, dz * a.dir);
  a.len = L;
}
// 次の区間へ（端で折り返す。輪の道は回り続ける）
function nextSeg(a) {
  const n = a.r.pts.length, segs = a.r.loop ? n : n - 1;
  if (a.dir > 0) {
    if (a.seg + 1 < segs) { a.seg++; a.u = 0; } else if (a.r.loop) { a.seg = 0; a.u = 0; } else { a.dir = -1; a.u = 1; }
  } else {
    if (a.seg > 0) { a.seg--; a.u = 1; } else if (a.r.loop) { a.seg = segs - 1; a.u = 1; } else { a.dir = 1; a.u = 0; }
  }
}
// 本物の人が向かう先：今の区間の終わり（向きの側の端）
function goalOf(a) {
  const pts = a.r.pts, p0 = pts[a.seg], p1 = pts[a.r.loop ? (a.seg + 1) % pts.length : a.seg + 1];
  const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
  const e = a.dir > 0 ? p1 : p0;
  return { x: e[0] + nx * a.off, z: e[1] + nz * a.off };
}

function talk(rt, P) {
  const C = rt.flags.crowd, A = rt.flags.air, u = P.u, pu = rt.player.u;
  if (rt.choice) return;
  P.talkT = 4; P.g.order = 'hold'; P.g.dest = null; P.g.anchor = { x: u.pos.x, z: u.pos.z };
  u.heading = Math.atan2(pu.pos.x - u.pos.x, pu.pos.z - u.pos.z); P.g.facing = u.heading;
  const k = A && A.rainK > 0.3 ? 'rain' : A && A.ph >= 3 ? 'night' : A && A.ph === 2 ? 'dusk' : 'day';
  const Ls = LINES[k];
  rt.say('町の人', Ls[(C.said++) % Ls.length], 3.5);
}

// 戸口の前にいるか（夜に家へ入る人）
function atDoor(rt, a) {
  for (const p of rt.flags.doorPts || []) if (Math.abs(p.x - a.x) < 1.6 && Math.abs(p.z - a.z) < 1.6) return true;
  return false;
}
// 刻と雨で、通りにいてほしい人の割合
function wantShare(rt) {
  const A = rt.flags.air;
  if (!A) return 1;
  return [0.7, 1, 0.75, 0.15][A.ph] * (A.rainK > 0.3 ? 0.5 : 1);
}

function bind(rt, C, a) {
  // 同じ色の空いた人を選ぶ（無ければ空いた人のだれか）
  let P = C.pool.find((q) => !q.ag && q.ci === a.ci && q.u.alive) || C.pool.find((q) => !q.ag && q.u.alive);
  if (!P) return false;
  P.ag = a; a.bound = P;
  a.elapsed = 0;
  unpark(P, { x: a.x, z: a.z }, a.h);
  P.waitT = 0;
  const gl = goalOf(a);
  P.g.order = 'move'; P.g.dest = gl; P.g.facing = a.h;
  if (P.umb) P.umb.visible = a.umb && rt.flags.air && rt.flags.air.rainK > 0.3;
  P.lx = a.x; P.lz = a.z;
  return true;
}
function release(C, P) {
  const a = P.ag;
  if (a) {
    a.x = P.u.pos.x; a.z = P.u.pos.z; a.h = P.u.heading || a.h;
    // 区間の中の位置を、今いる所から取り直す
    const pts = a.r.pts, p0 = pts[a.seg], p1 = pts[a.r.loop ? (a.seg + 1) % pts.length : a.seg + 1];
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L2 = dx * dx + dz * dz || 1;
    a.u = Math.max(0, Math.min(1, ((a.x - p0[0]) * dx + (a.z - p0[1]) * dz) / L2));
    a.bound = null;
    a.elapsed = 0; a.ready = false; a.y = P.u.pos.y;
  }
  P.ag = null; P.bowed = false; P.bowT = 0; P.bowNext = false;
  park(P);
}

// 見える近くの人は毎コマ。ほかは四組に分け、経過時間をためて動かす。
function crowdStep(C, a, x, y, z, dt) {
  a.elapsed += dt;
  if (C.hasCamera) {
    const dx = x - C.camX, dy = y - C.camY, dz = z - C.camZ;
    C.sphere.center.set(x, y + 1, z);
    if ((dx * dx + dy * dy + dz * dz > 3600 || !C.frustum.intersectsSphere(C.sphere))
      && C.frame % 4 !== a.slot && a.ready) return 0;
  }
  const step = a.elapsed;
  a.elapsed = 0;
  return step;
}

function seen(x, z, px, pz, fx, fz) {
  const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
  return d < 12 || (dx * fx + dz * fz) / (d || 1) > 0.35;
}

export function crowdTick(rt, dt) {
  const C = rt.flags.crowd;
  if (!C) return;
  const pu = rt.player.u, px = pu.pos.x, pz = pu.pos.z, cam = rt.camera;
  const A = rt.flags.air, rain = A && A.rainK > 0.3;
  C.frame++; C.hasCamera = !!cam;
  if (cam) {
    cam.updateMatrixWorld();
    C.view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    C.frustum.setFromProjectionMatrix(C.view);
    const e = cam.matrixWorld.elements;
    C.camX = e[12]; C.camY = e[13]; C.camZ = e[14];
  }
  // 見ている向き（後ろの人は出し入れしてよい）
  const fx = cam ? -cam.matrixWorld.elements[8] : 0, fz = cam ? -cam.matrixWorld.elements[10] : 1;
  // 刻・雨で人を減らす・増やす（見ていない所で、遠い人から）
  C.chkT -= dt;
  if (C.chkT <= 0) {
    C.chkT = 0.3;
    const want = Math.round(C.agents.length * wantShare(rt));
    let on = 0, close = 0;
    for (const a of C.agents) if (a.on) { on++; if (Math.abs(a.x - px) < 16 && Math.abs(a.z - pz) < 16) close++; }
    // 町の音の大きさ：近くの人の数（十二人で一杯）と市の広場（東の x 6〜30・z -52〜-22）の近さ
    const mk = Math.max(0, 1 - Math.hypot(Math.max(0, 6 - px, px - 30), Math.max(0, -52 - pz, pz + 22)) / 25);
    townNear(Math.max(close / 12, mk) * (wantShare(rt) > 0.5 ? 1 : 0.5));
    // 11/17 K170：減らす・増やす人を配列の頭から選ぶと、頭に並ぶ大通りの人ばかりが消えていた（大通り50人のうち17人しか出ず、写真で通りが空いて見えた）。
    //   飛び飛びの順（素数の歩幅）で全部の道から均して選ぶ
    const nA = C.agents.length, stride = nA % 97 ? 97 : 89;
    C.rot = ((C.rot || 0) + 31) % (nA || 1);
    for (let j = 0; j < nA; j++) {
      const a = C.agents[(C.rot + j * stride) % nA];
      if (on === want) break;
      const d = Math.hypot(a.x - px, a.z - pz);
      // 11/18 K170：夜は見えている人が通りに残り続けた（見えない所でしか減らさないため）。見えていても、
      //   町家の戸口の前（1.6m 内）や大通りの軒先を通る人はそこで家へ入ったことにして減らす＝通りが少しずつ寝静まる
      //   11/19：夜に25m 先の人を見えている所で消すと、目の前で人が消えて見えた（40秒で24人）ので外した。家へ入るのは戸口の前だけ（軒先のどこでもは外した）で、本人の20m 内ではしない
      if (on > want && a.on && !a.bound && (d > 40 || !seen(a.x, a.z, px, pz, fx, fz) || (A && A.ph >= 2 && d > 20 && atDoor(rt, a)))) { a.on = false; on--; }
      else if (on < want && !a.on) {
        // 遠くの道の上に置き直して出す
        a.seg = Math.floor(Math.random() * (a.r.pts.length - 1)); a.u = Math.random(); place(a);
        if (Math.hypot(a.x - px, a.z - pz) > 30 || !seen(a.x, a.z, px, pz, fx, fz)) {
          a.on = true; a.elapsed = 0; a.ready = false; on++;
        }
      }
    }
    // 12/18 Kaito K599：近くの町の人どうしの立ち話（town_talk.js・?k599talk=0 で無し）
    talkPairsTick(rt, C, 0.3, rain ? 'rain' : A && A.ph >= 3 ? 'night' : A && A.ph === 2 ? 'dusk' : 'day', px, pz);
    // 近い人を本物へ、離れた人を軽い形へ
    for (const P of C.pool) {
      if (!P.ag) continue;
      const u = P.u;
      if (!u.alive || u.downed) { P.ag.on = false; P.ag.bound = null; P.ag = null; continue; }
      if (Math.hypot(u.pos.x - px, u.pos.z - pz) > C.near + 6 || !P.ag.on) release(C, P);
    }
    for (const a of C.agents) {
      if (!a.on || a.bound) continue;
      if (Math.hypot(a.x - px, a.z - pz) < C.near) bind(rt, C, a);
    }
  }
  // 本物になっている人：道をたどる・ぶつかれば避ける
  const pv = pu.vel, pspd = pv ? Math.hypot(pv.x, pv.z) : 0, bumpR = rt.player.mounted ? 3.2 : 1.1;
  for (const P of C.pool) {
    const a = P.ag;
    if (!a) continue;
    const u = P.u, g = P.g;
    const step = crowdStep(C, a, u.pos.x, u.pos.y, u.pos.z, dt);
    if (!step) continue;
    a.ready = true;
    if (P.umb) P.umb.visible = a.umb && rain;
    // 会話中や足を止めた時は、顔を巡らせ、ときどき小さく手を動かす。
    if (!SETTINGS.reduceMotion && u.moving < 0.15) {
      const t = rt.t + a.ph;
      if (u.head) { u.head.rotation.y = Math.sin(t * 0.53) * 0.16; u.head.rotation.x = Math.sin(t * 1.1) * 0.035; }
      if (u.armR && !(a.umb && rain)) u.armR.rotation.z = -0.06 - Math.max(0, Math.sin(t * 0.7)) * 0.12;
    }
    // 歩く速さを覚える（軽い形の速さを本物に合わせる）
    const mv = Math.hypot(u.pos.x - P.lx, u.pos.z - P.lz) / Math.max(step, 1e-3);
    if (g.order === 'move' && mv > 0.4 && mv < 4) C.spd += (mv - C.spd) * Math.min(1, step * 0.5);
    P.lx = u.pos.x; P.lz = u.pos.z;
    a.x = u.pos.x; a.z = u.pos.z;
    if (P.talkT > 0) { P.talkT -= step; if (P.talkT <= 0) { g.order = 'move'; g.dest = goalOf(a); } continue; }
    const dx = u.pos.x - px, dz = u.pos.z - pz, d = Math.hypot(dx, dz);
    // 出陣の場面（town_depart）：近くの町の人は通りの脇へ寄り、列の方を向いて見送る（主人公と列の前を塞がない。K364）
    { const Dg = rt.flags.departing && rt.flags.doors?.gate;
      if (Dg && u.pos.z < Dg.z - 1 && Math.abs(u.pos.x - Dg.x) < 6) { if (u.mesh) u.mesh.visible = false; continue; } }
    if (rt.flags.departing && (P.aside || d < 9)) {
      if (!P.aside) { P.aside = Math.sign(dx) || 1; g.order = 'move'; g.dest = { x: px + P.aside * 6, z: u.pos.z }; }
      else if (!g.dest || Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) < 1) { g.order = 'hold'; g.dest = null; u.heading = Math.atan2(-P.aside, 0); g.facing = u.heading; }
      continue;
    }
    // 身分の高い主人公に気づくと、脇へ退き（侍大将から）、こちらを向いて頭を下げる。一人一度まで（離れて軽い形に戻ると、また気づく）
    if (C.st >= 2 && !P.bowed && !P.stepT && !P.bowT && d < (C.st >= 3 ? 5.5 : 3.2)) {
      P.bowed = true;
      if (C.st >= 3) { const k = (C.st >= 4 ? 2.8 : 2) / (d || 1); g.order = 'move'; g.dest = { x: u.pos.x + dx * k, z: u.pos.z + dz * k }; P.stepT = 0.9; P.bowNext = true; }
      else P.bowT = P.bowLen = 1.1;
      continue;
    }
    if (P.bowT > 0) {
      P.bowT -= step;
      g.order = 'hold'; g.dest = null;
      u.heading = Math.atan2(-dx, -dz); g.facing = u.heading;
      const deep = C.st >= 4 ? 0.62 : C.st >= 3 ? 0.42 : 0.22, k = Math.min(1, Math.min(P.bowT, P.bowLen - P.bowT) * 4);
      if (u.head) u.head.rotation.x = deep * 0.6 * k;
      if (u.body) u.body.rotation.x = deep * k;
      if (P.bowT <= 0) { P.bowT = 0; if (u.body) u.body.rotation.x = 0; g.order = 'move'; g.dest = goalOf(a); }
      continue;
    }
    if (d < bumpR && pspd > 2.2 && !P.stepT) {
      const k = 1.7 / (d || 1);
      g.order = 'move'; g.dest = { x: u.pos.x + dx * k, z: u.pos.z + dz * k }; P.stepT = 1.2;
      const L = rt.flags.life;
      const last = L ? L.bumpT : C.bumpT;
      if (rt.t - last > 8) { if (L) L.bumpT = rt.t; C.bumpT = rt.t; const Ls = C.st >= 3 ? BUMP_HIGH : BUMP; rt.say('町の人', Ls[Math.floor(Math.random() * Ls.length)], 2.2); }
      continue;
    }
    if (P.stepT) {
      P.stepT -= step;
      if (P.stepT <= 0) {
        P.stepT = 0;
        if (P.bowNext) {
          P.bowNext = false; P.bowT = P.bowLen = C.st >= 4 ? 2.4 : 1.6;
          if (rt.t - C.bowSayT > 12) { C.bowSayT = rt.t; rt.say('町の人', BOW_SAY[(C.said++) % BOW_SAY.length], 2.2); }
        } else { g.order = 'move'; g.dest = goalOf(a); }
      }
      continue;
    }
    if (!g.dest || Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) < 1.2) { nextSeg(a); g.order = 'move'; g.dest = goalOf(a); }
  }
  // 軽い形の人：道をたどって歩かせ、まとめて描く
  const W = rt.world, im = C.im, um = C.um, km = C.km, q = C.q, p = C.p, sv = C.sv;
  let n = 0, nu = 0, nk = 0;
  for (const a of C.agents) {
    if (!a.on || a.bound) continue;
    const step = crowdStep(C, a, a.x, a.y, a.z, dt);
    if (step && a.stopT > 0) {
      // 店先で足を止めて品を見る（11/17 K170：通りの人が皆同じ速さで歩き続け、店に寄る人がいなかった）。
      //   通りの端（店の側）を歩く人が、ときどき店の方を向いて数秒立ち止まる。雨の日と夜は止まらない
      a.stopT -= step;
      p.set(a.x, a.y, a.z);
      q.setFromAxisAngle(C.up, a.look + Math.sin(rt.t * 0.7 + a.ph) * 0.12);
      sv.setScalar(a.sc);
      a.matrix.compose(p, q, sv); a.ready = true;
    } else if (step) {
      const sp = C.spd * a.k * (rain && !a.umb ? 1.5 : 1);
      if (a.ri === 0 && Math.abs(a.off) > 1.6 && !rain && !(A && A.ph >= 3) && Math.random() < step * 0.05) {
        const pts = a.r.pts, p0 = pts[a.seg], p1 = pts[a.seg + 1] || p0, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
        const nx = -(p1[1] - p0[1]) / L, nz = (p1[0] - p0[0]) / L, sd = Math.sign(a.off);
        a.look = Math.atan2(nx * sd, nz * sd); a.stopT = 2.5 + Math.random() * 4;
      }
      a.u += a.dir * sp * step / (a.len || 1);
      if (a.u > 1 || a.u < 0) { a.u = Math.max(0, Math.min(1, a.u)); nextSeg(a); }
      // 11/18 K170：夜の大通りの人は軒先へ寄って歩き、家の前で中へ入る（atDoor で減る）
      if (A && A.ph >= 3 && a.ri === 0 && Math.abs(a.off) < 4.2) a.off = Math.max(-4.2, Math.min(4.2, a.off + (a.off < 0 ? -1 : 1) * step * 0.45));
      place(a);
      a.ph += step * sp * 4.2;
      a.y = W.heightAt(a.x, a.z);
      p.set(a.x, a.y + Math.abs(Math.sin(a.ph)) * 0.035, a.z);
      q.setFromAxisAngle(C.up, a.h + Math.sin(a.ph) * 0.05);
      sv.setScalar(a.sc);
      a.matrix.compose(p, q, sv); a.ready = true;
    }
    const dd = Math.hypot(a.x - px, a.z - pz);
    if (dd > 150) continue;
    // 出陣の場面（town_depart・K364）：門の外の道の真ん中を歩く人は描かない（出陣の列が通った後の道に人が湧いて見えた。伊賀・高遠の写真）
    const Dg = rt.flags.departing && rt.flags.doors?.gate;
    if (Dg && a.z < Dg.z - 1 && Math.abs(a.x - Dg.x) < 6) continue;
    im.setMatrixAt(n, a.matrix); im.setColorAt(n, C.cloth[a.ci]);
    n++;
    if (rain && a.umb) { um.setMatrixAt(nu, a.matrix); nu++; }
    else if (km && !rain && a.i % 3 === 1 && dd < 70) { km.setMatrixAt(nk, a.matrix); nk++; }
  }
  im.count = n; um.count = nu;
  if (km) { km.count = nk; km.instanceMatrix.needsUpdate = true; km.visible = nk > 0; }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  um.instanceMatrix.needsUpdate = true;
  um.visible = nu > 0;
}
