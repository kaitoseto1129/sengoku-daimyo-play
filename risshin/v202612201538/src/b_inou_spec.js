// ======================================================================
// 稲生の戦い（kaito 10/29 夜の仕様 docs/inou_spec_1029.md）
// 南北300m×東西150m。南端から北の土手の林美作守へ。正面の道と葦原の脇道。
// 11/1 kaito（B 節）：練習 → 陣形対陣形の大軍の激突（林の先手）→ 二の備と弓組 → 土手の林美作守。自分は味方の横の列の一組として動く。
// 11/3 kaito の流れ（docs/battle_refs/inou_story.md）：柴田勢 千との乱戦を耐える → 信長が前へ出て「主に刃を向けるのか」の大音声で柴田勢が崩れる
// → 「隊列を整えよ」で列を止め、助けに来た林勢 七百（こちらは四百ほど）へ → 土手の旗本を崩す → 信長が駆けつける中で美作守を討つ。
// 流れ矢が飛ぶ。右上は「目標」の札（stages.js）と小さな地図（美作守の居場所は赤いひし形）。ばかでかい赤い旗印はやめた。
// 以下は 10/29 の仕様の名残り：
// 雑兵は北へ退く槍兵（8mで振り向く）と立ち止まる弓兵。近づいた区画から出す。
// 乱戦激戦（kaito 10/29 夜「同時2体・画面15体は無視。乱戦激戦にしないと」）：正面の道には味方と林勢が押し合う乱戦の塊を
// 先々に置き続け、本人は四方から攻められる（同時に打つのは四人まで。組頭と味方が横で受け止める）。土手は取り巻きと林勢の最後の踏ん張り。
// 地面・田・草・甲冑の見た目は前の稲生（b_inou.js）の world を使う。座標：南が +z、北が −z。
// ======================================================================
import * as THREE from 'three';
import { K1216OS } from './k1216_shapes.js';
import { inou as OLD } from './b_inou.js';
import { enemyGroup, allyGroup } from './bhelp.js';
import { nobori, hut } from './props.js';
import { MEM_TIGHT } from './settings.js';
import { plumeTuftGeo, plumeTuftMat } from './world_grass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { victoryMoment } from './victory_moment.js';
import { sfx } from './audio.js';
import { goalsTick } from './hud_goals.js';
import { GOALS, inouDid, inouEnemyAlive, inouLastFighter } from './b_inou_goals.js';
import * as I15 from './inou/index.js';
import { DEPTH_INOU } from './inou/depth.js';   // 陣立ての表（army_depth.js）   // 11/8 十五分の構成（行軍・林の前衛・横槍・勝家・余韻）

const XW = 74, ZS = 146, ZN = -146;           // 見えない壁（東西 ±74・南北 ±146）
const START = { x: 12, z: 136 };
// 11/3 p100_inou（kaito AT10「無駄に歩かせない」）：土手は前の z −134 から −14 へ寄せた。林勢の先手を崩した所から土手まで四十m余り（前は百三十m）
const BOSS = { x: 8, z: -14 };                // 北の土手の上
const FRONT_X = 12;                            // 正面の道
const SIDE = [[-40, 150], [-46, 80], [-36, 0], [-44, -80], [-30, -122], [0, -132]];   // 葦原の脇道
const sideX = (z) => { for (let i = 0; i < SIDE.length - 1; i++) { const [ax, az] = SIDE[i], [bx, bz] = SIDE[i + 1]; if (z <= az && z >= bz) return ax + (bx - ax) * (az - z) / (az - bz); } return SIDE[SIDE.length - 1][0]; };
// 陣形（kaito 11/1 B 節）：味方は横一列の七組（自分の組は道の真ん中）、林の先手は横一列の六組、二の備は五組と後ろの弓組二つ
const SLOTS = [-27, -14, -1, 25, 38, 51];
// 林勢（先手・弓・土手の組・美作守と旗本）は開戦の時に北の霞の向こう（L2_Z0）に出て、名塚の方から本物の兵のまま駆けつけ、土手の前（L2_HOLD）で構える
const ALLY_Z0 = 130, L1_Z0 = 82, L1_MEET = 104, L2_Z0 = -88, L2_HOLD = 22, L2_MEET = 64, BOW_Z = 8;
// 11/3 kaito の稲生の流れ（docs/battle_refs/inou_story.md）：柴田勢 約千が信長方 七百足らずに押し寄せるので、柴田の列は味方より一組多く厚く
// 兵の比（docs/battle_refs/inou.md）：柴田 千 対 信長方 七百 ≒ 1.4 倍、柴田が崩れた後は林 七百 対 四百 ≒ 1.75 倍。見せかけの軍勢は置かず、本物の兵の数でこの比にする
const L1_X = [-26, -13, 0, 13, 26, 39, 52], L2_X = [-20, -6, 8, 22, 36, 50];
const NK = MEM_TIGHT ? 0.8 : 1;                // 携帯は組の人数を八割に（比は変えない）
const L1_N = Math.round(13 * NK), L2_N = Math.round(12 * NK), ALLY_N = Math.round(10 * NK);
const SHOUT_T = 50;                            // 列がぶつかってから信長の大音声までの乱戦（柴田の列が半分に減れば早まる）
const REGROUP_T = 7;                           // 柴田勢が崩れた後、列を整える間
// 両軍の人数（『信長公記』：信長方 七百足らず、柴田勢 千・林美作守 七百）。字の無い兵の絵の棒（hud_army.js）と開戦の札で見せる
const FORCE = { a: 700, a0: 700, b: 1700, b0: 1700 };
const round10 = (n) => Math.max(0, Math.round(n / 10) * 10);
const TURN = 8;                                // 槍兵が振り向く近さ
const BOW_RANGE = 30;
const BOSS_RANGE = 20;
const INOU_FAR = 30;                           // これより遠い行き先は金の▼に距離（m）を添える（九1）
const BOSS_HP = 115;                           // 美作守の命（四方から攻められる分、一騎打ちは四十秒〜一分に収まるよう軽く）
// 雑兵の装い：黒・茶・柿渋（青にしない）。旗指物は赤でない物
const ZAKO = { armor: 0x2e2822, hatColor: 0x1c1916, lace: 0x6a4a30, cloth: 0x7a5236, flag: 'kari', flagShape: 1 };
const dress = (list) => list.map((s) => ({ ...s, o: { ...ZAKO, ...(s.o || {}) } }));
// 11/5 時代考証：柴田勢は勝家の二つ雁金。林美作守の勢は林家の紋が伝わらないので、主の信勝（弾正忠家）の木瓜を白地で（前は柴田の雁金を林勢にも立て、美作守は朱の雁金で朱漆の胴だった）
const HAYA = { flag: 'nobukatsu' };
const dressH = (list) => dress(list.map((s) => ({ ...s, o: { ...HAYA, ...(s.o || {}) } })));
// 11/5 方角（『信長公記』）：信長は於多井川を渡って東南へ向かう。柴田は東の街道から、林は南の田から。
//   画面の奥（−z）を南東とし、柴田勢は左前（東）の街道から斜めに、林勢は右前（南）の田から寄せる
const L1_DX = -14, L2_DX = 12;
// 11/7 fixc2103：主人公の見ている向きの d m 先・横 s m（カメラの前。信長が一喝する姿を画面に入れる）
const inView = (rt, d, s) => { const y = rt.player.yaw || 0, p = rt.player.u.pos;
  return { x: Math.max(-XW + 4, Math.min(XW - 4, p.x - Math.sin(y) * d - Math.cos(y) * s)), z: Math.max(ZN + 4, Math.min(ZS - 4, p.z - Math.cos(y) * d + Math.sin(y) * s)) }; };

// 北の土手：z 2 から −12 にかけて二メートル半ほど上がる
const bank = (z) => { const k = Math.max(0, Math.min(1, (BOSS.z + 16 - z) / 14)); return k * k * (3 - 2 * k) * 0.5; };  // 11/5 史実の野は平ら：二メートル半から半mの畦ほどに
const baseH = OLD.world.height;
const height = (x, z) => baseH(x, z) + bank(z);

// 稲架（10/30 採点「稲架が無い」）：25秒の所（道の z 100〜110）から八方のどこを向いても一〜二基が入るよう、道の東西と前後に四基。
// 杭と横木と垂らした稲束を、頂点の色だけの材質一つ・形一つにまとめる（絵は足さない。描く数は一つ。影は落とさない）。束は五角の筒で軽く。
// 当たりは付けない（兵の歩く道を変えない）。道（x 12）と葦原の脇道からは離す。
// 11/3 p100_inou：両軍の列が組み合う田の中（x −27〜54）の稲架は兵が素通りしたので、東の端と出だしの裏（南）へ寄せる
const HASA = [[56, 98, Math.PI / 2 + 0.06, 7], [56, 118, Math.PI / 2 - 0.05, 6], [30, 151, 0.08, 8], [-8, 152, -0.1, 7]];
function hasaField(rt) {
  const W = rt.world, parts = [], c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1);
  const paint = (g, hex, k) => { c.setHex(hex).multiplyScalar(k); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.index) { const ng = g.toNonIndexed(); g.dispose(); return ng; } return g; };
  for (const [x, z, rot, len] of HASA) {
    const one = [], tiers = 2, top = 0.75 + tiers * 0.55, n = Math.max(2, Math.round(len / 1.8));
    for (let i = 0; i <= n; i++) { const p = new THREE.CylinderGeometry(0.045, 0.06, top + 0.35, 5, 1, true); p.rotateZ(0.03 * Math.sin(i * 2.7)); p.translate((i / n - 0.5) * len, (top + 0.35) / 2 - 0.15, 0); one.push(paint(p, 0x5a4a38, 0.75 + 0.15 * Math.abs(Math.sin(i * 1.9)))); }
    for (let t = 0; t < tiers; t++) {
      const y = 0.75 + (t + 1) * 0.55 - 0.05;
      const bar = new THREE.CylinderGeometry(0.03, 0.03, len + 0.5, 4, 1, true); bar.rotateZ(Math.PI / 2); bar.translate(0, y, 0); one.push(paint(bar, 0x625240, 0.85));
      const m = Math.floor(len / 0.17);
      for (let k = 0; k < m; k++) {
        const lx = -len / 2 + 0.1 + k * 0.17 + 0.02 * Math.sin(k * 3.1 + t);
        const r1 = Math.abs(Math.sin(k * 12.9898 + t * 78.233 + x) * 43758.5453) % 1, r2 = Math.abs(Math.sin(k * 4.1 + t * 9.7 + z) * 9631.7) % 1;
        if (r1 < 0.07) continue;
        const h = 0.42 + 0.22 * r2, k0 = 0.8 + 0.22 * r1 - 0.07 * (tiers - 1 - t);
        for (const s of [-1, 1]) {
          const g = new THREE.CylinderGeometry(0.06 + 0.025 * r2, 0.1 + 0.03 * r1, h, 5, 1, true); g.scale(1, 1, 0.6); g.rotateZ((r1 - 0.5) * 0.22);
          g.rotateX(-s * 0.2); g.translate(lx, y - h / 2 + 0.03, s * 0.07);
          one.push(paint(g, r2 < 0.2 ? 0x8a7a5c : s > 0 ? 0xa89878 : 0x9c8c6e, k0));
        }
      }
    }
    const g = mergeGeometries(one); for (const q of one) q.dispose();
    M.compose(V.set(x, W.heightAt(x, z) - 0.05, z), Q.setFromEuler(E.set(0, rot, 0)), O); g.applyMatrix4(M); parts.push(g);
  }
  const geo = mergeGeometries(parts); for (const q of parts) q.dispose();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  mesh.name = 'hasaField'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
  rt.scene.add(mesh);
}

// 穂の出た稲田と畦・茅葺きの農家・敵の後ろの大軍（10/30 mini「稲田と茅葺きの農家が無い・敵の後ろに続く大軍が無い」）。
// 25秒の所（道の z 100〜110）から八方のどこを向いても、稲田か農家か大軍のどれかが入るように配る。当たりは付けない（兵の歩く道を変えない）。
// 田の区画は地面の畦の筋と同じ 24×20m。道の区画（x 0〜24）と葦原・稲架・家の所は空ける。
// 11/3 p100_inou：稲生「原」の戦。両軍の列が組み合う所の家は兵が通り抜け、カメラの前で画面の半分をふさいだ。出だしの裏と土手の向こうの家だけ残す
const FARMS = [[40, 140, 0.15], [-4, 142, -0.05], [38, -48, 1.62], [-13, -74, -0.12], [37, -98, 0.1]];
const nearFarm = (x, z, m) => FARMS.some(([fx, fz]) => Math.abs(x - fx) < 4 + m && Math.abs(z - fz) < 3.5 + m) || HASA.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 5.5);
function farmHouses(rt) {
  for (const [x, z, r] of FARMS) rt.scene.add(hut(rt.world, x, z, 7.5, 5, r, { wall: 0x7f6b52, groundedHome: true, minka: false, thatchTies: true }));
}
function paddyRice(rt) {
  const W = rt.world, step = MEM_TIGHT ? 1.55 : 1.0;
  // 11/2 c_tree_1102c：幅広の葉二枚と穂一つの株は、白い先の棘の板が田に立つ切り絵に見えた。共通の稲の株
  //   （細い葉が弓なりに開き、黄金の穂が頭を垂れる。風でそよぐ）に替える。携帯は葉と穂を減らし、株の間を広げる。
  const geo = plumeTuftGeo('paddy', MEM_TIGHT), mat = plumeTuftMat();
  const hash = (i, j) => { const f = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return f - Math.floor(f); };
  const chunks = new Map(), ridges = [];
  for (const cx of [-12, 36]) for (let cz = 130; cz > -120; cz -= 20) {
    if (hash(cx, cz) < 0.32 && !(cz > 60)) continue;   // 刈った田も混ぜる（25秒の所の近くは全部実った田）
    const key = Math.floor((cz + 130) / 60), arr = chunks.get(key) || chunks.set(key, []).get(key);
    for (let x = cx - 11.2; x < cx + 11.2; x += step) for (let z = cz - 9.2; z < cz + 9.2; z += step) {
      const r1 = hash(x * 3.1, z * 1.7), r2 = hash(z * 2.3, x * 4.9), jx = x + (r1 - 0.5) * step * 0.6, jz = z + (r2 - 0.5) * step * 0.6;
      if (Math.abs(jx - sideX(jz)) < 13.5 || nearFarm(jx, jz, 1.5)) continue;
      arr.push([jx, jz, r1, r2]);
    }
    ridges.push([cx, cz]);
  }
  // yuusen 見た目の続き（11/29 iMac）：遠くから見ると、畦は稲のある二列の田にしか無く、ほかの田の境は地面の頂点の色（四m 余りの格子）で
  //   幅四〜八m の茶色の道の格子に見えた（尾張の平らな田の畦は幅五十cm ほどの草の盛り）。地面の格子の筋はやめ（grassMix）、
  //   畦の盛りを野の田の区画の全部（|x|≤120・z −120〜140）に回す。一つの形・一つの描く数のまま。遠い区画は六m ごとに区切って頂点を抑える
  for (let cx = -108; cx <= 108; cx += 24) for (let cz = 130; cz > -120; cz -= 20) if (cx !== 12 && !ridges.some(([x, z]) => x === cx && z === cz)) ridges.push([cx, cz]);   // x 0〜24 は道の区画（兵の歩く所に畦を横切らせない）
  const o = new THREE.Object3D(), c = new THREE.Color();
  for (const pts of chunks.values()) {
    if (!pts.length) continue;
    const m = new THREE.InstancedMesh(geo, mat, pts.length);
    pts.forEach(([x, z, r1, r2], i) => {
      o.position.set(x, W.heightAt(x, z) - 0.04, z); o.rotation.set((r2 - 0.5) * 0.12, r1 * Math.PI * 2, (r1 - 0.5) * 0.12);
      const s = 0.85 + 0.3 * r2; o.scale.set(s, s * (0.9 + 0.2 * r1), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      // 11/6 crit_inou（八1）：九月末の刈り入れ時なのに緑の苗に見えた。株の色を実った藁と黄金の穂の色へ寄せる
      c.setRGB(1.25 + 0.2 * r1, 1.0 + 0.12 * r2, 0.42 + 0.1 * r1); m.setColorAt(i, c);
    });
    m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; m.name = 'paddyRice';
    rt.scene.add(m);
  }
  // 畦：実った田の四辺に低い土の盛り（半ば埋めた六角の筒を地面に沿って四m ごとに）。一つの形・一つの描く数
  const seen = new Set(), parts = [], up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1);
  const seg = (ax, az, bx, bz) => {
    const far = Math.min(Math.abs(ax), Math.abs(bx)) > 40, n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / (far ? 6 : 4)));
    for (let i = 0; i < n; i++) {
      const x0 = ax + (bx - ax) * i / n, z0 = az + (bz - az) * i / n, x1 = ax + (bx - ax) * (i + 1) / n, z1 = az + (bz - az) * (i + 1) / n;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (Math.abs(mx - sideX(mz)) < 12 || Math.abs(mx - FRONT_X) < 4 || nearFarm(mx, mz, 0)) continue;
      if ((mz < 22 && Math.abs(mx - 72) < 3) || (mz > 18 && Math.abs(mx - 96) < 3) || (Math.abs(mz - 20) < 3 && mx > 70 && mx < 98) || Math.hypot(mx - NAZUKA.x, (mz - NAZUKA.z) / 0.8) < 15) continue;   // 東の小川と名塚の砦は空ける
      const L = Math.hypot(x1 - x0, z1 - z0);
      // 11/6 fixc1455（1600×900 で遊んだ写真）：前は筒を向きに回してから平たくしていたので、東西の畦だけ背が高く細い淡い緑の管に見えた。
      //   筒を横に寝かせて上下だけ潰し（幅七十cm・高さ二十cm ほど）、どの向きでも低い土の盛りに。色は頂点の色（線形）なので、写真の濡れた土と枯れ草の暗さに
      // 11/7 fixc2146（1600×900 で遊んだ写真）：まだ丸い管（丸太）に見えた。幅を広げて背を低くし、地面へ半ば沈めて上だけ出す（幅一m 余り・地面から七cm ほどの盛り）
      // 両端の高さを結ぶだけでは、途中や畦の脇の窪みで丸太のように浮く。
      // 一mほどごとに区切り、幅も含めた各頂点を実際の地面へ沿わせる（支度の時だけ）。
      const g = new THREE.CylinderGeometry(0.5, 0.5, L + 0.3, far ? 5 : 6, 4, true);
      g.rotateZ(Math.PI / 2); g.scale(1, 0.3, 1); g.rotateY(-Math.atan2(z1 - z0, x1 - x0));
      g.translate(mx, 0, mz);
      const k = 0.85 + 0.15 * hash(mx, mz), n2 = g.attributes.position.count, a = new Float32Array(n2 * 3), p = g.attributes.position;
      for (let j = 0; j < n2; j++) {
        const y = p.getY(j), top = y > 0.12;
        p.setY(j, W.heightAt(p.getX(j), p.getZ(j)) + y - 0.1);
        a.set(top ? [0.115 * k, 0.105 * k, 0.045 * k] : [0.085 * k, 0.06 * k, 0.035 * k], j * 3);
      }   // 上は刈った畦草と枯れ草の鈍い黄緑（11/29：茶の土だけでは遠くで道の筋に読めた）。脇は土
      g.computeVertexNormals();
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
    }
  };
  for (const [cx, cz] of ridges) for (const [ax, az, bx, bz] of [[cx - 12, cz - 10, cx + 12, cz - 10], [cx - 12, cz + 10, cx + 12, cz + 10], [cx - 12, cz - 10, cx - 12, cz + 10], [cx + 12, cz - 10, cx + 12, cz + 10]]) {
    const key = [ax, az, bx, bz].join(); if (seen.has(key)) continue; seen.add(key); seg(ax, az, bx, bz);
  }
  if (parts.length) {
    const g = mergeGeometries(parts); for (const q of parts) q.dispose();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    mesh.name = 'aze'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; rt.scene.add(mesh);
  }
}
// 11/3 p100_inou（kaito AF・AP9・AQ6「見せかけの軍勢・近づくと消える軍勢・棒人間は嫌」）：前は敵の後ろに軽い大軍（addDistantArmy）を置き、
//   本人の 85m 先を保って退かせていた。列の後ろの軽い兵（addBacking）・両翼の軽い合戦（clash）・共通の陣立て（army_jindate）・奥の乱戦の補い（front_fill）もやめ、
//   見える兵は全部本物の兵（斬り合う・倒れる・動く）にした。林勢は北の霞の向こうから本物の兵のまま駆けつける（startLines）。

// 名塚の砦（11/6 crit_inou 二1）：佐久間大学（盛重）が守り、林美作守が寄せた砦。見えない壁の外、出だしの右の後ろ（西）に、
//   柵（丸太の杭）と物見の櫓と木瓜の幟。当たりは付けない（兵は行かない）。杭は一つの InstancedMesh、櫓は一つに合わせた形
const NAZUKA = { x: 96, z: 116 };   // 出だしの裏の農家（40, 140）の陰にならない所
function nazukaFort(rt) {
  const W = rt.world, o = new THREE.Object3D(), N = 64, R = 11;
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 });
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.15, 2.8, 5), wood, N);
  let k = 0;
  for (let i = 0; i < N + 6; i++) {
    const a = i / (N + 6) * Math.PI * 2;
    if (Math.abs(a - Math.PI * 1.25) < 0.28) continue;   // 門の口（出だしの方）
    if (k >= N) break;
    const x = NAZUKA.x + Math.cos(a) * R, z = NAZUKA.z + Math.sin(a) * R * 0.8;
    o.position.set(x, W.heightAt(x, z) + 1.3, z); o.rotation.set(0, a, (i % 3 - 1) * 0.04); o.updateMatrix(); posts.setMatrixAt(k++, o.matrix);
  }
  posts.count = k; posts.matrixAutoUpdate = false; posts.castShadow = false; rt.scene.add(posts);
  const parts = [], y0 = W.heightAt(NAZUKA.x, NAZUKA.z);
  const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g); };
  for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) box(0.22, 6, 0.22, NAZUKA.x + dx, y0 + 3, NAZUKA.z + dz);
  box(3.6, 0.2, 3.6, NAZUKA.x, y0 + 5.2, NAZUKA.z);              // 床
  box(3.6, 0.9, 0.1, NAZUKA.x, y0 + 5.75, NAZUKA.z - 1.75); box(3.6, 0.9, 0.1, NAZUKA.x, y0 + 5.75, NAZUKA.z + 1.75);   // 胸の板
  box(0.1, 0.9, 3.6, NAZUKA.x - 1.75, y0 + 5.75, NAZUKA.z); box(0.1, 0.9, 3.6, NAZUKA.x + 1.75, y0 + 5.75, NAZUKA.z);
  const roof = new THREE.ConeGeometry(3.1, 1.3, 4); roof.rotateY(Math.PI / 4); roof.translate(NAZUKA.x, y0 + 7.4, NAZUKA.z); parts.push(roof);
  const tower = new THREE.Mesh(mergeGeometries(parts), wood); for (const g of parts) g.dispose();
  tower.matrixAutoUpdate = false; rt.scene.add(tower);
  for (const [dx, dz] of [[-6, 4], [5, 5]]) rt.scene.add(nobori(W, NAZUKA.x + dx, NAZUKA.z + dz, 'oda', 5));
}

// 葦原：脇道の両側に背の高い葦（一つの InstancedMesh）
function reeds(rt) {
  // 11/2 c_tree_1102c：幅広の三角を四枚の株は、道の脇に立つ棘の切り絵に見えた。共通の葦の株（茎の途中から細い葉が垂れ、
  //   紫がかった焦げ茶の穂。風でそよぐ）を背丈二m余りに伸ばして使う。携帯は葉と穂を減らした形・株を半分に。
  const W = rt.world, blade = plumeTuftGeo('ashi', MEM_TIGHT), mat = plumeTuftMat();
  const pts = [];
  let s = 1556;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let z = 128; z > -116; z -= 0.8) {
    const cx = sideX(z);
    for (let k = 0; k < 6; k++) {
      if (MEM_TIGHT && k % 2) { rnd(); rnd(); rnd(); continue; }
      const off = (2.2 + rnd() * 10) * (rnd() < 0.5 ? -1 : 1);
      pts.push([cx + off, z + (rnd() - 0.5) * 0.5, rnd()]);
    }
  }
  const m = new THREE.InstancedMesh(blade, mat, pts.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  pts.forEach(([x, z, r], i) => {
    o.position.set(x, W.heightAt(x, z) - 0.05, z);
    o.rotation.set((r - 0.5) * 0.25, r * Math.PI * 2, (rnd() - 0.5) * 0.25);
    const sc = 0.75 + r * 0.55; o.scale.set(1.5, sc * 2.3, 1.5); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    c.setRGB(0.85 + r * 0.3, 0.85 + r * 0.25, 0.8 + r * 0.2); m.setColorAt(i, c);
  });
  m.frustumCulled = false; m.receiveShadow = true;
  rt.scene.add(m);
}


const aliveFoes = (rt) => rt.army.units.reduce((n, u) => n + (u.alive && !u.gone && u.team === 1 && !u.civ ? 1 : 0), 0);
const live = (g) => g && g.units.some((u) => u.alive && !u.gone);
const aliveIn = (list, fightingOnly = false) => (list || []).reduce((n, g) => n + g.units.reduce((m, u) => m + (u.alive && !u.gone && (!fightingOnly || !g.routing && !g.routed && !u.fleeing) ? 1 : 0), 0), 0);
// 横の列の真ん中（生きた組の中心の平均）。後ろの軽い大軍が付いて歩く
const lineFront = (list, facing) => {
  let x = 0, z = 0, n = 0;
  for (const g of list || []) if (!g.routing && live(g)) { const c = g.center(); x += c.x; z += c.z; n++; }
  return n ? { x: x / n, z: z / n, facing } : null;
};
// 兵の割合（kaito 10/28）：槍が主・侍一人・弓一人。背の指物は多めに立てて林立させる
// 11/5 時代考証：『信長公記』の稲生に鉄砲の記述は無く、信勝方が鉄砲を持った記録も見つからない。組の飛び道具は弓だけ（前は三組に一人の鉄砲）
const foeKnot = (i, n = 8) => dress([{ type: 'ashigaru', n: Math.ceil((n - 2) * 0.6), o: { flagScale: 1 } }, { type: 'ashigaru', n: (n - 2) - Math.ceil((n - 2) * 0.6) },
  { type: 'samurai', n: 1 }, { type: 'bow', n: 1 }]);
const allyKnot = (n = 6) => [{ type: 'ashigaru', n: n - 2, o: { flagScale: 1 } }, { type: 'ashigaru', n: 1 }, { type: 'samurai', n: 1 }];

// 流れ矢（kaito 11/1 B 節）：列がぶつかってからは、25〜75m 先の林勢の方から矢が数本ずつ自分のまわりへ降る。
// 本人の近く（二〜九歩）を狙い、たまに当たる。射手は遠い林勢の一人（弓の者を先に）。矢と音は共通の弓矢の仕組み。
function strayArrows(rt, dt) {
  const F = rt.flags, P = rt.player.u;
  if (!F.stage || F.ending || F.holdPlayer || !P.alive || F.bossOn) return;
  if ((F.arrowT = (F.arrowT ?? 3) - dt) > 0) return;
  F.arrowT = 2.4 + Math.random() * 3.6;
  let src = null, best = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.hp <= 0 || u.gone || u.dying || u.downed || u.woundOut || u.rearWound || u.noTarget || u.type !== 'bow' || u.team !== 1 || u.civ || u.isStruct || u.fleeing || u.group?.routing || u.group?.routed || u.group?.inouRetiring || u.group?.order === 'retreat' || u.group?.fire === false) continue;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d < 25 || d > 75) continue;
    const s = Math.random();
    if (s > best) { best = s; src = u; }
  }
  if (!src) return;
  const n = 1 + (Math.random() < 0.5 ? 1 : 0) + (Math.random() < 0.25 ? 1 : 0), ammo = src.arrowAmmo;
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 7;
    src.arrowAmmo = 99;
    try { rt.army.shoot(src, P, null, { x: P.pos.x + Math.cos(a) * r, y: P.pos.y, z: P.pos.z + Math.sin(a) * r }); } catch (e) { F.arrowT = 1e9; }
  }
  src.arrowAmmo = ammo;
}

// 11/6 fix61_inou（kaito 九1・九3・十1）：右上は①〜⑤（goals5.js の稲生の五つ）を最初から全部並べ、済んだ物に印。両軍の兵の数の棒（信長方 七百 対 信勝方 千七百・def.force）も上に常に出す。
//   共通の任務札は一行だけなので、有岡と同じく目標の札を重ねて置き換える。倒した数・残りの時の字は出さない（三-1）。
//   敵の頭上の赤い▼は共通の印が近い四人までなので、四十m 内の見える敵の残りにも同じ▼を付ける（九3）。印は使い回す
const INOU_BOARD_CSS = `
html:root body #hud#hud#hud.inou-goals:has(#center-call .cc:not(.blue)) #goal-sign .gs-tag { opacity:0 !important; }
html:root body #hud#hud#hud.inou-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.inou-goals #armybar .clock { visibility:hidden !important; }
html:root body #hud#hud#hud.inou-goals #armybar#armybar .gauge.one { display:block !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.inou-goals #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.inou-goals #h-prog#h-prog.goal-mode .pg-goals h3 b { display:none !important; }`;
function inouGoalBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  hud.root.classList.add('inou-goals');
  const style = document.createElement('style');
  style.textContent = INOU_BOARD_CSS;
  document.head.appendChild(style);
  const progress = hud.progress;
  hud.progress = function (battle) {
    const out = progress.call(this, battle);
    if (battle === rt && this.prog && !rt.over) {
      const def = rt.def, one = def.missionSingleLine;
      def.missionSingleLine = false;
      try { goalsTick(this.prog, rt); } finally { def.missionSingleLine = one; }
    }
    return out;
  };
  // 敵の赤い▼は共通の頭上の印だけに任せ、稲生専用の印を重ねない。
  const dispose = rt.dispose;
  rt.dispose = function () {
    hud.progress = progress;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('inou-goals'); style.remove();
    return dispose.call(this);
  };
}

const guideEnemyAlive = inouEnemyAlive;

const inou_spec = {
  missionStyle: 'lesson',
  noCouriers: true,
  noTaisho: true,
  noReserve: true,
  frontlineDensity: false,   // 共通の物見の足軽は足さない（乱戦の塊はこの定義が置く）
  noFrontFill: true,         // 奥の軽い乱戦（front_fill.js）は置かない。見える兵は全部本物（11/3 p100_inou）
  kumiLead: false,           // 行き先の印は一つだけ（kaito AL・AN）：組頭の青い印は出さず、今の目標の金の▼だけ。組頭と組はこの定義が目標へ動かす
  allyReports: false,        // 使番の「組頭殿の隊は北で移動中」は出さない（組頭は自分を率いる人。字を足さない）
  pinOnlyDestination: true,  // 地面・足元の行き先の矢印は出さない（kaito AP12・BH6）。行き先は真上の金の▼だけ
  noGoalCount: true,         // 美作守が画面の外の時の赤い端の矢印（goal_count.js）も出さない。金の▼の端の印と二つになった
  // 名札は名のある将だけ。組頭の「味方 かしら」は出さない（字を足さない）。
  // 11/6 crit_inou：信長が突き伏せた美作守に、主人公の手柄のような大きな「林美作守 討ち取ったり」を出さない（『信長公記』）
  hideNameTag: (u) => u.name === '組頭' || !!u.inouNoWord,
  // 場所は矢印、敵は剣。遠近と画面の内外で同じ目標を追う。
  goalSignNavigation: true, // 遠近とも共通の目印一本で案内する。
  goalSignOff: () => false,
  goalSignTarget: (rt) => rt.flags.farPin || rt.flags.beginnerPinTarget || null,
  actionGuideTarget: (rt) => rt.flags.farPin?.unit || rt.flags.beginnerPinTarget?.unit || null,
  noLeaderFollow: true,      // 同じく、ついていく相手の頭上の青い印・画面の端の青い矢印も出さない（金の▼と二つになった。11/3 p100_inou）
  playerAtkMax: 4,           // 四方から同時に打つのは四人まで（五人目からは後ろで待つ）
  enemyTactics: false,       // 敵の動きはこの定義が決める（退く槍・立つ弓）
  noFieldMap: true,
  fieldMapRight: true,       // 小さな地図は右上の目標の札の下（kaito 11/1 B 節）。美作守の居場所を赤いひし形で
  mapMarks: (rt) => rt.flags.ending ? null : [rt.flags.bossU?.alive ? rt.flags.bossU.pos : BOSS],
  mapNorth: Math.PI * 1.25,   // 11/5 野の奥は南東（信長は於多井川を渡って東南へ）。小地図の「北」は左下に（柴田の東は左前・林の南は右前）
  forceBar: true,
  sides: { a: { name: '信長方', mon: 'oda' }, b: { name: '信勝方', mon: 'nobukatsu' } },
  introSides: { a: '信長方 約七百', b: '信勝方 約千七百' },
  // 柴田勢との乱戦で信長方は四百ほどに減る。柴田勢が崩れた後は林勢 七百が相手（減り方は本物の兵の減った割合）
  force(rt) {
    const F = rt?.flags;
    if (!F || !F.l1N) { FORCE.a = 700; FORCE.b = 1700; return FORCE; }
    if ((F.stage || 0) < 2) {
      // 二陣も柴田勢千の内訳。加わった人数で割り直すと、敵味方の討死が戻ってしまう。
      const r1 = Math.max(0, Math.min(1, 1 - (F.l1N - aliveIn(F.l1)) / (F.l1InitialN || F.l1N)));
      // 11/7 fixc2103：柴田勢との乱戦の後の信長方は四百ほど（台詞と『信長公記』）。前は 280 まで減り、台詞の「四百ほど」と合わなかった
      // 敵の減りだけで味方を数えると、味方だけが討たれた時に棒が止まる。
      // 押される流れに加え、本物の味方の損耗も反映し、四百の下限で全滅を隠さない。
      const total = Math.max(1, F.line.reduce((n, g) => n + g.units.length, 0));
      FORCE.a = round10(Math.min(Math.max(400, 700 - 600 * (1 - r1)), 700 * aliveIn(F.line) / total));
      FORCE.b = round10(700 + 1000 * r1); F.aLeft = FORCE.a;
    } else {
      // 生き残りが減っても二割（百四十人）が残る下限は置かない。
      // 総崩れの瞬間に零へ飛ばさず、退く兵も戦場を去るまでは数える。
      // aliveIn は gone を除くので、退却先へ去った兵をいつまでも残さない。
      let alive = aliveIn(F.l2) + aliveIn(F.bows) + aliveIn(F.bankG) + (F.guardG ? aliveIn([F.guardG]) : 0) + (F.bossG ? aliveIn([F.bossG]) : 0);
      let total = F.l2All || 1;
      // 前衛・別手・伏兵も林勢七百の内訳。逃げる途中は数え、戦場を去れば引く。
      const v = F.v15;
      if (v) for (const g of F.groups || []) {
        if (g !== v.vg1 && g !== v.vg2 && !v.raidGs?.includes(g) && !v.fushi?.includes(g)) continue;
        total += g.units.length;
        for (const u of g.units) if (u.alive && !u.gone) alive++;
      }
      // 11/6 crit_inou：前は林勢との間 味方の数が止まったまま（280）で、勝つと敵が 0 に跳んだ。味方は本物の兵の減った割合で減らし、勝った後も退く兵が去った割合で減らす
      const al = aliveIn(F.line);
      const allyLost = F.line.reduce((n, g) => n + g.units.length, 0) - al;
      // 後詰は生き残った信長方の内訳。追加人数で過去の討死を埋め戻さない。
      // 基準の無い記録でも人数を数値に保ち、全滅後に四百へ戻さない。
      const lost = Math.max(0, allyLost - (F.al2Lost ?? 0));
      const base = Math.max(1, F.al2 ?? al + lost);
      FORCE.a = round10((F.aLeft ?? 400) * Math.max(0, 1 - lost / base));
      // 林の二の備・伏兵も同じ七百の内訳。姿を現しても棒は回復させない。
      FORCE.b = F.bLeft = Math.min(F.bLeft ?? 700, Math.max(alive ? 10 : 0, round10(700 * Math.min(1, alive / Math.max(1, total)))));
    }
    return FORCE;
  },
  // 11/5 時代考証の見直し：見出しの札は討ち取りと終わりだけ（「敵の隊が崩れた」「一騎打ち 相手の隙を突け」は案内の字。kaito 五-1）。崩れは台詞と動きで分かる
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /討ち取|討死/.test(t),
  // 信長の決まり台詞のうち「忘れぬ。今は生き残れ。」は当時の主君の言い回しに合わない（足軽の死に主が誓う形）。稲生では出さない
  speechAllowed: (rt, who, text) => !(/信長$/.test(who) && text.includes('忘れぬ。今は生き残れ')),
  hideGuideSteps: true,
  missionSingleLine: true,
  missionAlways: true,       // 行き先を示す間も、右上の任務一行を隠さない。
  noPlayerFoot: true,
  hidePlayerSign: true,      // 11/6（標準 五-2・八）：足もとの白い輪は写真に無い作り物の印。肩越しで本人は見えるので出さない
  nearbyAllySignLimit: 0,
  foeMarks: true,
  enemyTriangleSigns: true,
  foeMarkRange: 30,
  missionHeading(rt) {
    const F = rt.flags;
    // 始まりと決着では、まだ戦えない相手・討ち取った相手を追わせない。
    // 11/6 crit_inou（三-1・十-1）：「前の」「殿の前で」「田の道の」「倒せ」は地図で分からない。地図の名（於多井川・稲生村）と人の名で
    if (F.ending) return '林美作守は殿に討たれた';
    { const h = I15.heading(rt); if (h !== undefined) return h; }
    if (F.holdPlayer) return GOALS[1];
    if (F.stage === 0) return GOALS[0];
    if (F.stage === 1 || F.stage === 2 && !F.regrouped) return GOALS[1];
    if (F.stage === 2) return GOALS[2];
    if (F.stage === 3) return GOALS[3];
    return GOALS[4];
  },
  missionSignTarget(rt) {
    const F = rt.flags, P = rt.player.u.pos;
    { const s = I15.sign(rt); if (s !== undefined) return s; }
    if (F.guideStage === F.stage && F.guideAt > rt.t && guideEnemyAlive(F.guideEnemy)) return F.guideEnemy;
    F.guideStage = F.stage; F.guideAt = rt.t + .25; F.guideEnemy = null;
    let best = Infinity;
    for (const u of rt.army.units) {
      if (!guideEnemyAlive(u) || u.team === rt.player.u.team) continue;
      const g = u.group;
      // onKill が本人の働きに数える相手へ案内する。弓組や脇の兵では目標が済まない。
      const eligible = F.stage === 0 ? g === F.practice : F.stage === 1 ? F.l1?.includes(g) :
        F.stage === 2 ? F.l2?.includes(g) :
        F.stage === 3 ? g === F.guardG : u === F.bossU;
      if (!eligible) continue;
      const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
      if (d < best) { best = d; F.guideEnemy = u; }
    }
    return F.guideEnemy;
  },
  // 人物の金の▼は使わず、遠い行き先のピンから敵本人の赤い▼へ渡す。
  missionPin(rt) {
    const F = rt.flags;
    F.beginnerPinTarget = null;
    if (F.holdPlayer || F.ending) { F.farPin = null; return null; }
    { const p = I15.pin(rt); if (p !== undefined) return p; }
    const holding = F.stage === 1 || F.stage === 2 && !F.regrouped;
    const u = holding ? (rt.G.lord ? rt.player.u : F.nobuU) || F.kumiU : this.missionSignTarget(rt);
    if (!u?.alive) { F.farPin = null; return null; }
    // 刃が届く直前まで同じ本人へ導く。遠くでピンだけ消さない。
    const r = holding ? 10 : 3, P = rt.player.u.pos;
    const d2 = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
    if (d2 > INOU_FAR * INOU_FAR) {
      const far = F.farPinObj || (F.farPinObj = { x: 0, z: 0, r: 0, label: '' });
      far.x = u.pos.x; far.z = u.pos.z; far.r = INOU_FAR - 2;
      // 遠くは場所名と距離。人物を渡すと共通の敵印に替わり、距離が消える。
      far.unit = null; far.enemy = false;
      // 呼び名は右上の目標と同じ地図の名（「名塚 70m」と別の所の名が出ていた）
      far.label = holding ? '信長の馬前' : F.stage === 0 ? '於多井川の岸' : F.stage === 2 ? '稲生村の田' : '名塚への田の道';
      F.farPin = far;
      return null;
    }
    F.farPin = null;
    const pin = F.beginnerPin || (F.beginnerPin = { x: 0, z: 0, r: 0 });
    pin.x = u.pos.x; pin.z = u.pos.z; pin.r = r;
    pin.label = holding ? '信長の馬前' : F.stage === 0 ? '於多井川の岸' : F.stage === 2 ? '稲生村の田' : '名塚への田の道';
    // 馬前に着いても守備は続く。信長本人を追い、印を途切れさせない。
    pin.unit = u; pin.enemy = !holding; pin.flagDestination = holding;
    F.beginnerPinTarget = pin;
    return pin;
  },
  missionPinCaption: '',
  nearAllyWholeOcclusion: true,
  nearAllySolidBody: true,
  nearAllySightWidth: 1.1,
  nearAllyHorseFade: true,
  nearLongWeaponRadius: 10,
  nearSpearBatchRadius: 10,
  nearGroundSpearRadius: 10,
  learningFight: true,
  playerTaken: 0.42,         // 四人まで同時に打たれる乱戦なので、一太刀は前より軽く（前は二人で 0.6）
  openingSafe: 10,   // 11/1：持ち場で乱戦に呑まれる最初の十秒（初陣の構えを覚える間）は手傷を負わない
  cutFloor: 0.35,   // 11/1：構えずに受けた一太刀は命の一割八分（侍は二割）
  meleeGrace: { rate: 1, burst: 1, interval: 4 },   // 11/1：刃を受けた後の4秒は次の刃が通らない（一太刀五割のまま、同じ一瞬に二太刀・三太刀を浴びて倒れない）
  playerRegen: 0.05,   // 11/1：斬り合いの合間（四秒当たらない間）は一秒に命の五分戻る（四人が寄る乱戦の中で、討ち取りの間に削られ切らない）
  pacingWait: () => true,
  botDefendsFort: true,      // bot：矢を避けて物陰へ下がらず、前へ進む
  autoTargetCamera: true,
  steadyMeleeCamera: true,
  closeCombatAssist: true,
  noWinCrane: true,
  compactIntro: true,
  // 11/5 始まりの札は二三行（kaito 五-4）：操作の案内と「助ける相手ではない」の断りを外し、筋だけに
  introText: () => '信長の弟・信勝を立てて、柴田勝家と林美作守が背いた。東から柴田勢、南の田から林勢が来る。あなたは信長方の足軽。',
  // 11/5 時代考証：共通の人物札「尾張から勢力を広げた、織田家の大将」は 1556 の信長に早い（まだ尾張の内も一つでない）。
  //   この戦の人物は始まりの札の「人物と戦場の説明」に置き、戦の途中に同じ人の札を重ねない（id は battle_welcome.js と同じ）
  introPeople: [
    { id: '信長', name: '織田信長', note: '信勝の兄。父 信秀の跡を継いだ清洲城の主。家中の多くが弟の信勝に付いた。' },
    { id: '信勝', name: '織田信勝と柴田勝家', note: '信勝は信長の弟で末森城の主。この日は城にいる。勝家は信勝の家老で、柴田勢を率いる。' },
    { id: '林', name: '林美作守', note: '信長の家老 林秀貞の弟。林勢を率いて名塚の砦へ寄せる。' },
  ],
  minutes: 15,
  spawn: { x: START.x, z: START.z, heading: Math.PI },
  world: {
    ...OLD.world,
    height,
    paths: [{ pts: [[FRONT_X, 160], [FRONT_X, -118], [BOSS.x, -134]], w: 4 }, { pts: SIDE, w: 2 }],
    // 屋敷林の帯（10/30）：前の稲生の林は |x|≤56 で外れ、25秒の所（道の z 108 あたり）から八方のどこを向いても林が写らなかった。
    // 道（x 12）を挟んで東西に杉の帯（東 48m・西 76m）、出だしの裏（南）と土手の奥（北）にも帯を回し、田の四方を黒い緑で塞ぐ。
    // 東の小川（x 72）・葦原（x −58 まで）・道は空ける。帯の中心は戦う所から遠く、林の見通し減（groves の r）は道に掛からない。
    groves: [...(OLD.world.groves || []).filter((g) => Math.abs(g.x) > 56 && Math.abs(g.z) < 140),
      // 11/6 crit_inou（二1・八1）：両側の杉が隙間の無い壁で、原が廊下に見えた。一列で間を空け（株を半分に）、出だしの裏（南）の帯は外して於多井川を見せる。
      //   東の帯は出だしの横で切り、右の後ろに名塚の砦が見えるように
      // 旧定義の間引きは、この定義で足した帯には効かない。現行側も四割にする。
      { x: 60, z: -30, line: [0, 240], r: 3, n: 20, kind: 'sugi' }, { x: -64, z: 0, line: [0, 300], r: 3, n: 24, kind: 'sugi' },
      { x: 0, z: -152, line: [148, 0], r: 3, n: 23, kind: 'sugi' },
      { x: 0, z: -156.5, line: [148, 0], r: 3, n: 14, kind: 'sugi' }],
    // 田と畦の色（10/30）：前の稲生の田は |z|≤120 までで、出だしの南（z 120〜146）と土手の手前が砂色の野のままだった。
    // 南北の端も同じ 24×20m の区画の色（畦の土色の筋と稲の縞）で塗る。区画の並びは 20m ごとなので、z をずらして前の式を借りる。
    tint(x, z, h, c) { OLD.world.tint(x, z > 120 && z < 180 ? z - 60 : z < -120 && z > -160 ? z + 40 : z, h, c); },
    // 稲の縞（10/30 採点「稲の縞が無く地が土の一色」）：田の色は藁色なので、色から読む草の割合が 0 になり、田の全部が土の絵だった。
    // 田の中は草の絵（藁色に染まって稲の株に見える）を区画ごとに多め・少なめにし、刈った区画は株の列と土の列を交互に（東西の縞）。
    // 頂点の割合だけを変える（形・絵・描く数は増えない）。道と畦の肩は土のまま。
    grassMix(x, z, pd) {
      if (pd < 1.3 || Math.abs(x) > 112) return 0;
      const zz = z > 120 && z < 180 ? z - 60 : z < -120 && z > -160 ? z + 40 : z;
      if (Math.abs(zz) > 120) return 0;
      const ex = Math.abs(x - Math.round(x / 24) * 24), ez = Math.abs(zz - Math.round(zz / 20) * 20);
      if (Math.min(ex, ez) < 1.3) return 0.55;   // 11/29：前は 0.15（土）で、四m 余りの頂点の間に広がって茶色の道の格子に見えた。畦は形（paddyRice の盛り）で見せる
      const f = Math.sin(Math.round(x / 24) * 12.9898 + Math.round(zz / 20) * 78.233) * 43758.5453, r = f - Math.floor(f);
      const row = Math.round((z + 320) / (640 / 144)) % 2;
      return r > 0.6 ? 0.7 + 0.2 * r : row ? 0.85 : 0.08;
    },
    // 10/30 採点「地が土の一色」：上の tint は地面の色にならない（tint の色は草の割合を読むためだけで、草の割合は grassMix が上書きする）。
    // 地の色は藁色の草の絵と土の絵の二つだけで、土は明るい砂色寄り・藁と同じ色相だったので一色に見えた。
    // 数で見ると、25秒の画面の地面の画素のうち緑が勝つのは3%だけで、共通の重ね塗り（landOverlay）の草の斑・株のむらは掛からず、土の明暗だけが効いていた。
    // 刈った区画と踏まれた所の土を湿った黒褐へ沈めて藁の株と分け、株の抜けた裸地の斑（patchyGround）を足す（絵・形・描く数・足場は同じ）。
    dirtTint: [0.5, 0.45, 0.38],
    patchyGround: true,
    autumn: true,   // 八月二十四日（今の九月末）の刈り入れ時：田の草の絵を枯れた藁色に（地面の描き方の枝を替えるだけ。絵は増えない）
    // 西の於多井川（x −145）は見えない壁（±74）と杉の二重の帯と霞の向こうで見えないのに、水面と岸を描いていた（10/30）。
    // 外して、稲架の描く一つと三角の分を相殺する。東の小川（x 72）は残す。
    // 11/6 crit_inou（二1）：「川を渡った所から始まる」のに川が写らなかった。信長が渡った於多井川（庄内川）を出だしの裏（後ろ二十五m 先）に。見えない壁の外
    streams: [{ pts: [[-190, 176], [-60, 170], [40, 172], [190, 166]], w: 20, depth: 0.8 }, ...OLD.world.streams.slice(1)],
    clear: (x, z) => Math.abs(x) < 80 && Math.abs(z) < 150,
    fleeOut: (x, z, team) => team === 1 && (z < -150 || x < -150),
    armyFlagKinds: undefined,
  },

  setup(rt) {
    Object.assign(FORCE, { a: 700, b: 1700 });
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）
    const F = rt.flags;
    // 11/6 crit_inou（kaito 五-4）：はじめての戦（main.js が firstBattle を立てる）でも、始まりの札（戦の名・年・両軍・二三行・始める釦）を出す。
    //   共通の札は firstBattle の時に札を省くので、札を読む間だけ firstBattle を伏せる（戦の中の手加減はそのまま）
    if (K1216OS) rt._fbIntro = true; else { let fb = rt.firstBattle; Object.defineProperty(rt, 'firstBattle', { configurable: true, get() { return fb && !window.__game?.hud?.introWaiting; }, set(v) { fb = v; } }); }   // 12/16 クラウドせ：k1216_shapes.js
    // 11/5 美作守の止めは信長（『信長公記』）：本人が信長でない時、美作守は命の三割より下へ減らず、討たれない（信長の一突きだけが通る）
    {
      const A = rt.army, dmg = A.damage, kill = A.kill;
      const held = (t) => t && t === F.bossU && (F.stage < 4 || !F.bossNear || !F.nobuKill && !rt.G.lord && F.nobuU?.alive);
      // 未達の段の最後の相手は味方だけでは討ち切らない。主人公の働く相手を残す。
      const lastTarget = (t, from) => {
        if (!t?.alive) return false;
        if (t.group === F.practice) return !from?.isPlayer;
        const v = F.v15;
        if (v && t === v.boss && !v.vanDone) return !from?.isPlayer;
        if (v?.raidGs?.includes(t.group) && !v.raidPlayer && inouLastFighter(v.raidGs, t)) return !from?.isPlayer;
        // 後の目標の敵を先に討ち切ると、その段の手柄を得られず進めなくなる。
        // 今の段だけでなく、まだ働いていない各段の最後の一人を残す。
        const stage = F.l1?.includes(t.group) ? 1 : F.l2?.includes(t.group) ? 2 : t.group === F.guardG ? 3 : null;
        if (stage == null || inouDid(rt, stage, 1)) return false;
        if (from?.isPlayer && F.stage === stage) return false;
        const groups = stage === 1 ? F.l1 : stage === 2 ? F.l2 : [F.guardG];
        return inouLastFighter(groups, t);
      };
      A.damage = function (t, a, ...r) {
        const hp = t?.hp;
        if (held(t)) a = Math.min(a, Math.max(0, t.hp - t.maxHp * 0.3));
        if (lastTarget(t, r[0])) a = Math.min(a, Math.max(0, t.hp - 1));
        const result = dmg.call(this, t, a, ...r);
        if (t === F.bossU && r[0]?.isPlayer && t.hp < hp) F.bossHit = true;
        return result;
      };
      A.kill = function (t, ...r) {
        if (held(t) || lastTarget(t, r[0])) { t.hp = Math.max(t.hp, held(t) ? t.maxHp * 0.3 : 1); return; }
        return kill.call(this, t, ...r);
      };
    }
    // 11/1 共通の既定（四人が同時に打つ・一太刀で命の五割）では bot が開戦二十秒で倒れた。共通の読み先は world.def（player_pressure.js）なので、そこへ置く。
    rt.def.playerAtkMax = rt.world.def.playerAtkMax = 2;
    F.sec = {}; F.groups = []; F.holdPlayer = true; F.knots = []; F.allyGs = []; F.dinT = 2;
    reeds(rt);
    hasaField(rt);
    farmHouses(rt);
    paddyRice(rt);
    nazukaFort(rt);
    // 夏の終わりの薄雲と霞（前の稲生の setup と同じ。この戦の setup は前の物を呼ばないので、ここで掛ける）：
    // 霞を緑がかった灰に、日を弱めて影を柔らかく。旧版と同じ二百十mまで見通し、遠い家を白く透かさない。
    // 兵を描く遠さと敵を見つける見通し（W.vis）は変えない。
    { const W = rt.world, lookOf = W.lookOf, upd = W.update;
      W.lookOf = function (key) { const L = lookOf.call(this, key); if (key === 'day') { L.fog.setHex(0x8c9a8e); L.sunI *= 0.78; L.hemiI *= 1.18; L.cover = Math.max(L.cover, 0.62); } return L; };
      if (W.timeKey === 'day') W.applyLook(W.lookOf('day'));
      W.update = function (...a) { const r = upd.apply(this, a), fog = this.scene.fog, f = Math.floor(fog.far);
        if (this.timeKey === 'day' && f >= 85 && f < 210) fog.far = 210 + (fog.far - f); return r; }; }
    // 組頭（倒されない）と味方の足軽四人
    F.kumi = allyGroup(rt, { name: '組頭', anchor: { x: START.x + 2, z: START.z }, facing: Math.PI, aggro: 6, speed: 4.2, order: 'hold', noFrontline: true },
      [{ type: 'samurai', n: 1, o: { name: '組頭', invuln: true } }]);
    F.kumiU = F.kumi.units[0];
    F.bossName = '組頭';   // 褒める声も「組頭」の名で（源八と組頭の二つの名で出さない。kaito AT3）
    F.kumiLeader = F.kumiU;   // 共通の「組頭に従う」（kumi_lead.js）の上役
    // 自分の組：組頭と足軽八人。味方の横一列の真ん中（道の上）に立つ
    // 11/2 Q「兵がまばら（稲生が特に）。もっと密集させる」：組を十二〜十三人・横七人に厚くし、組どうしの隙間を詰めて一つの横陣に見せる
    F.allies = allyGroup(rt, { name: '味方の足軽', fullStrength: true, anchor: { x: FRONT_X, z: ALLY_Z0 }, facing: Math.PI, width: 7, aggro: 0, speed: 2.6, noAI: true, noRout: true,
      order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.15 }, allyKnot(ALLY_N));
    // 味方の横の列（左右に三組ずつ）と、柴田勢の横の列（七組）。始めから向かい合って立つ。人数は柴田 千 対 七百 の比（1.4 倍）
    F.line = [F.allies, ...SLOTS.map((x, i) => {
      const g = allyGroup(rt, { name: '味方の足軽', fullStrength: true, anchor: { x, z: ALLY_Z0 - (i % 2) * 2 }, facing: Math.PI, width: 7, aggro: 0, speed: 2.6, noAI: true, noRout: true,
        order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.15 }, allyKnot(ALLY_N - (i % 3 ? 1 : 0)));
      g.slotX = x; return g;
    })];
    F.allies.slotX = FRONT_X;
    F.l1 = L1_X.map((x, i) => this.foeLine(rt, x + L1_DX, L1_Z0 - 6, i, L1_N, '柴田勢', x));
    F.l1N = F.l1.reduce((n, g) => n + g.units.length, 0);
    F.l1InitialN = F.l1N;
    // 紙（battle_events_1101）：柴田勝家は敵将として必ず出る。馬上で先手の後ろに立ち、先手が崩れると北へ退く（討てない）
    F.shibaG = enemyGroup(rt, { faction: 'nobukatsu', name: '柴田勝家', anchor: { x: FRONT_X + 4, z: L1_Z0 - 12 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 3, noRout: true, noAI: true,
      order: 'hold', aggro: 0, morale: 100, dmgMult: 0.3, fixed: true },
    dress([{ type: 'busho', n: 1, o: { name: '柴田勝家', invuln: true, keep: true, horse: true } }, { type: 'samurai', n: 6 }]));
    F.groups.push(F.shibaG);
    // 味方の大将：信長（馬上）と、名塚の砦を守った佐久間大学（盛重）。列の後ろに付いて北へ（信長で遊ぶ時は本人が信長）
    // 大将は一人で動かない（kaito 11/2 O）：足軽でなく旗本の侍の一団ごと動く
    // 『信長公記』：柴田が寄せた時、信長の御前に残ったのは織田勝左衛門・織田造酒丞・森三左衛門（可成）と御鑓持の中間衆四十ばかり。名のある三人と侍の一団
    F.nobuG = allyGroup(rt, { name: '信長の旗本', fullStrength: true, anchor: { x: FRONT_X + 10, z: ALLY_Z0 + 8 }, facing: Math.PI, width: 5, aggro: 0, speed: 3, noAI: true, noRout: true, order: 'hold' },
      [...(rt.G.lord ? [] : [{ type: 'busho', n: 1, o: { name: '織田信長', invuln: true, keep: true, horse: true, flag: 'oda' } }]),
        // 11/6 fix4：信長が「杉若、続け」と呼ぶ口中杉若と、柴田に踏みとどまった織田造酒丞にも名を（呼ばれる者が場にいない・名のある将に名が無いのは時代考証で ✕）。勝左衛門は侍の一団の中
        { type: 'samurai', n: 1, o: { name: '森可成', invuln: true, keep: true } }, { type: 'samurai', n: 1, o: { name: '織田造酒丞', invuln: true, keep: true } },
        // 11/6 fix4_inou：杉若は信長の徒の者（のちに杉左衛門尉の名乗りを許されて取り立てられた）。名のある侍は自ずと馬に乗る共通の作りで馬上にしていたので、徒歩に
        { type: 'samurai', n: 1, o: { name: '口中杉若', invuln: true, keep: true, horse: false } }, { type: 'samurai', n: 10, o: { invuln: true } }]);
    // 11/5：永楽銭の旗は稲生（1556）の頃の確かな記録が無いので、信長の旗は織田木瓜
    F.nobuU = F.nobuG.units.find((u) => u.name === '織田信長') || null;
    // 『信長公記』：林美作守とは黒田半平が先に長く斬り合い、左手を斬り落とされた。半平は信長の旗本の脇に付いて歩き、美作守に寄ると斬りかかる
    F.kuroG = allyGroup(rt, { name: '黒田半平', fullStrength: true, anchor: { x: FRONT_X + 4, z: ALLY_Z0 + 10 }, facing: Math.PI, width: 1, aggro: 0, speed: 3, noAI: true, noRout: true, order: 'hold' },
      [{ type: 'samurai', n: 1, o: { name: '黒田半平', invuln: true, keep: true } }]);
    F.stage = 0; F.pk = 0; F.kills = 0;
    rt.obj('main', GOALS[4], 'main');   // 11/6 fix61_inou：止めは信長なので「討つ」と書かない
    inouGoalBoard(rt);
    // 11/8 十五分の構成：始まりは行軍（inou/march.js）。物見三人はその終わりに出る
    I15.install(rt, this, { START, FRONT_X, ALLY_Z0, L1_MEET, L2_MEET, BOSS, NAZUKA, FLANK: { x: 64, z: L1_MEET + 2 } });
  },

  // 林勢の一組（横の列の一つ）。南（味方）を向いて立つ
  foeLine(rt, x, z, i, n, name, lineX = x, haya = false) {
    const F = rt.flags, knot = foeKnot(i, n);
    const g = enemyGroup(rt, { faction: 'nobukatsu', name, anchor: { x, z }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 6,
      noRout: true, noAI: true, formation: 'line', morale: 85, dmgMult: 0.42, order: 'hold', aggro: 0, speed: 3.4 }, haya ? knot.map((s) => ({ ...s, o: { ...s.o, ...HAYA } })) : knot);
    g.secKind = 'line'; g.lineX = lineX; F.groups.push(g);
    return g;
  },

  // 練習：組頭の前に林の遅れ兵が三人。弱く、一人ずつ寄ってくる
  spawnPractice(rt) {
    const F = rt.flags, P = rt.player.u;
    F.practice = enemyGroup(rt, { faction: 'nobukatsu', name: '柴田の物見', anchor: { x: P.pos.x + 1, z: P.pos.z - 12 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 3,
      noRout: true, noAI: true, order: 'attack', aggro: 12, seekRange: 22, focus: P, dmgMult: 0.2, morale: 60, speed: 2.6 }, dress([{ type: 'ashigaru', n: 3 }]));
    for (const u of F.practice.units) { u.hp = u.maxHp = Math.max(24, P.dmg * 2); u.cdBase *= 1.8; }
    F.groups.push(F.practice);
    F.practiceT = rt.t;
  },

  // 段一：両軍の列が鬨を上げてぶつかる
  startLines(rt) {
    const F = rt.flags;
    if (F.stage >= 1 || (F.pk || 0) < 3) return;
    F.stage = 1; F.stageT = rt.t;
    rt.say('組頭', '味方の列へ戻れ！　柴田勢を受け止めよ！', 3.5);
    rt.after(3.6, () => rt.say('組頭', 'かかれぇっ！', 2));   // 11/6 時代考証：号令は足軽でなく組頭が掛ける
    sfx('taiko', 1); rt.after(0.45, () => sfx('taiko', 0.9));
    rt.army.play('toki', { x: FRONT_X, z: ALLY_Z0 - 4 }, 1.5);
    rt.after(1.2, () => rt.army.play('toki', { x: FRONT_X, z: L1_Z0 }, 1.3));
    for (const g of F.line) {
      g.order = 'move'; g.speed = 3.4; g.dest = { x: g.slotX, z: L1_MEET + 3 };
      // 11/6 fixc1429：段一でも着いた後ろの列の侍が、六m先の柴田勢を前に二十秒立ち尽くした（botrun）。林勢と同じく十六m に
      g.onArrive = (q) => { q.order = 'attack'; q.aggro = 16; q.seekRange = 28; };
    }
    for (const g of F.l1) {
      g.order = 'move'; g.speed = 3.4; g.dest = { x: g.lineX, z: L1_MEET - 3 };
      g.onArrive = (q) => { q.order = 'attack'; q.aggro = 16; q.seekRange = 28; };
    }
    // 練習の残りも列の戦いに加わる
    if (live(F.practice)) { F.practice.focus = null; F.practice.seekRange = 30; }
    this.spawnHayashi(rt);
    I15.onLines(rt, this);   // 横槍（inou/flank.js）
  },

  // 林勢 七百（先手六組・弓二組・土手の二組・美作守と旗本）：本人から百八十m余り北の霞の向こうに出て、名塚の方から駆けつけ、土手の前で構える。
  //   柴田勢との乱戦の間に、遠くの霞の中から旗の列が近づいて来るのが見える（突然湧かない・見せかけでない）
  spawnHayashi(rt) {
    const F = rt.flags;
    if (F.l2) return;
    const go = (g, x, z, sp) => { g.order = 'move'; g.speed = sp; g.dest = { x, z }; g.onArrive = (q) => { q.order = 'hold'; }; };
    F.l2 = L2_X.map((x, i) => { const g = this.foeLine(rt, Math.min(XW - 4, x + L2_DX), L2_Z0 - (i % 2) * 3, i + 2, L2_N, '林勢の先手', x, true); g.dmgMult = 0.36; go(g, x, L2_HOLD, 3.4); return g; });
    F.bows = [-1, 1].map((sd) => {
      const g = enemyGroup(rt, { faction: 'nobukatsu', name: '林勢の弓', anchor: { x: FRONT_X + sd * 16, z: L2_Z0 - 12 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 4,
        noRout: true, noAI: true, formation: 'line', morale: 70, dmgMult: 0.45, order: 'hold', aggro: 0, fire: false }, dressH([{ type: 'bow', n: Math.round(5 * NK) }]));
      g.secKind = 'bow'; F.groups.push(g); go(g, FRONT_X + sd * 16, BOW_Z, 3.4);
      return g;
    });
    F.l2N = F.l2.reduce((n, g) => n + g.units.length, 0);
    F.bowN = F.bows.reduce((n, g) => n + g.units.length, 0);
    this.spawnBoss(rt); this.spawnBank(rt);
    F.groups.push(F.guardG); F.guardG.secKind = 'guard';
    F.l2All = F.l2N + F.bowN + aliveIn([...F.bankG, F.guardG, F.bossG]);   // 美作守も林勢の残兵に数える
  },

  // 列が崩れて退く（本人から遠い者は去る）
  routLine(rt, list, east = false) {
    for (const g of list) {
      if (!live(g)) continue;
      g.routing = true; g.noRout = false; g.order = 'retreat'; g.focus = null; g.aggro = 0; g.fire = false; g.speed = 3.2;
      // 11/7 fixc2146：柴田勢は来た東の街道（左＝−x）へ退く。前は林勢と同じ野の奥へ逃げ、林勢の中に柴田の雁金の幟が混じって見えた（1600×900 で遊んだ写真 201 秒）
      g.dest = east ? { x: -170, z: g.anchor.z - 30 } : { x: g.anchor.x, z: -150 }; g.morale = Math.min(g.morale, 20);
      // 敗走した兵は行き先でなく fleeDir を読む。退く下知と同じ方へ逃がす。
      g.fleeDir = east ? { x: -1, z: 0 } : { x: 0, z: -1 };
      g.fleeSet = true;
      for (const u of g.units) if (u.moraleFleeDir) {
        u.moraleFleeDir.x = g.fleeDir.x; u.moraleFleeDir.z = g.fleeDir.z;
      }
    }
  },

  // 信長の大音声（11/3 kaito の流れ）：乱戦の最中、信長が旗本ごと列のすぐ後ろへ馬を進め「主に刃を向けるのか」と一喝する。
  // 字の札は出さず、馬の一団が前へ出る動き・大音声・台詞で分からせる。三秒ののちに柴田勢が崩れる
  shout(rt) {
    const F = rt.flags;
    if (F.shoutT != null || F.stage !== 1 || !inouDid(rt, 1, 1)) return;
    F.shoutT = rt.t;
    const P = rt.player.u, f = lineFront(F.line, Math.PI);
    // 11/7 fixc2103（critic60：一喝する信長の姿が写らない）：信長の馬は主人公の見ている向きの七m 先へ出て一喝する（前は列の六m 後ろで、主人公の背の向こうだった）
    F.nobuGo ||= inView(rt, 7, 3);
    if (live(F.nobuG)) { F.nobuG.speed = 5; }
    sfx('taiko', 1); rt.after(0.35, () => sfx('taiko', 1));
    rt.say('組頭', '殿じゃ！　殿が前へ出られたぞ！', 2.6);
    rt.after(2.8, () => {
      if (F.ending) return;
      const at = F.nobuG?.center?.() || P.pos;
      rt.army.play('eshout', { x: at.x, z: at.z }, 1.6);
      rt.say(rt.G.lord ? '自分' : '織田信長', '主に刃を向けるのか！', 3);
    });
    // 勝家本人を主人公へ突撃させず、一喝から柴田勢の敗走へつなぐ。
    rt.after(5.9, () => this.breakLine1(rt));
  },

  // 段二：柴田勢が崩れて敗走する。信長は「隊列を整えよ」と列を止め、間を置かず北から寄せる林勢（先手五組と弓組）へ向かう。両翼でも軽い大軍が組み合う
  breakLine1(rt) {
    const F = rt.flags;
    if (F.stage !== 1 || !inouDid(rt, 1, 1)) return;
    // 数の棒を描く時機に頼らず、柴田戦の残数を段の切り替え時に保存する。
    F.aLeft = Math.min(400, this.force(rt).a);
    F.stage = 2; F.stageT = rt.t; F.line1Broken = true; F.forceShowUntil = rt.t + 6;
    this.routLine(rt, F.l1, true);
    // 『信長公記』：信長の大声に、柴田の兵は主の声を恐れて逃げた。勝家も手負うて東の街道へ退く
    this.routLine(rt, [F.shibaG], true);
    F.shibaRoutT = rt.t;
    rt.army.play('eshout', rt.player.u.pos, 1.4);
    rt.say('柴田勝家', 'わしも手負いじゃ。列を崩さず退け！', 3.4);
    rt.after(3.6, () => rt.say('組頭', '柴田勢が崩れたぞ！　勝家も手負うて退く！', 2.6));
    rt.after(6.2, () => rt.say(rt.G.lord ? '自分' : '織田信長', '備えを立て直せ！　次は林美作を討つ！', 3.6));
    rt.after(10, () => { if (!F.ending) { F.forceShowUntil = rt.t + 6; rt.say('組頭', '林勢七百が来るぞ。こちらは四百ほどじゃ。踏みとどまれ！', 3.4); } });
    rt.after(14, () => rt.say('足軽', '矢が来るぞ、頭を下げい！', 3));
    this.spawnHayashi(rt);
    // 後詰の一組が南から駆け付け、減った味方の列を埋める（信長方は柴田との乱戦で四百ほどに減った。林勢 七百の六割に届かない数）
    const pz = Math.min(ZS - 6, rt.player.u.pos.z + 36);
    for (const x of [44]) {
      const g = allyGroup(rt, { name: '味方の後詰', fullStrength: true, anchor: { x, z: pz }, facing: Math.PI, width: 4, aggro: 0, speed: 3.4, noAI: true, noRout: true,
        order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.15 }, allyKnot(ALLY_N));
      g.slotX = x; F.line.push(g);
    }
    // 後詰を含む人数を先に固定し、最初の表示までの討死も差し引く。
    F.al2 = Math.max(1, aliveIn(F.line));
    F.al2Lost = F.line.reduce((n, g) => n + g.units.length, 0) - aliveIn(F.line);
    // 林勢が土手の前から南へ押し出す（走る。kaito AP13「戦では兵は歩かず走る」）
    for (const g of [...F.l2, ...F.bows]) if (live(g)) { g.order = 'move'; g.speed = g.secKind === 'bow' ? 3.4 : 3.6; g.dest = { x: g.dest?.x ?? g.anchor.x, z: g.secKind === 'bow' ? BOW_Z + 30 : L2_HOLD + 40 }; g.onArrive = (q) => { q.order = 'attack'; q.aggro = 11; q.seekRange = 26; }; }
    for (const g of F.bows) g.onArrive = (q) => { q.order = 'hold'; };
    // 列を整える：味方の組は今いる所で足を止め、持ち場の横へ並び直す（REGROUP_T 秒の後に林勢へ進む。update）
    const fz = lineFront(F.line, Math.PI)?.z ?? rt.player.u.pos.z;
    for (const g of F.line) if (live(g)) {
      g.focus = null; g.order = 'move'; g.speed = 2.4; g.aggro = 6;
      g.dest = { x: g.slotX, z: Math.min(ZS - 6, fz + 2) };
      g.onArrive = (q) => { q.order = 'hold'; };
    }
    rt.army.play('toki', { x: FRONT_X, z: L2_HOLD }, 1.4);
  },
  // 列が整った：信長の旗本を真ん中の後ろに置いて、味方の列が林勢へ進む
  advanceLine2(rt) {
    const F = rt.flags;
    if (F.regrouped) return;
    F.regrouped = true; F.nobuGo = null;
    if (live(F.nobuG)) F.nobuG.speed = 3;
    sfx('taiko', 1); rt.after(0.45, () => sfx('taiko', 0.9));
    rt.army.play('toki', { x: FRONT_X, z: rt.player.u.pos.z - 4 }, 1.4);
    rt.say('組頭', '列が整うた。林勢へかかれぇっ！', 3);
    for (const g of F.line) if (live(g)) {
      g.focus = null; g.order = 'move'; g.speed = 3.4; g.aggro = 0;   // 11/7 fixc2103：林勢へは主人公一人でなく列ごと走って渡る
      g.dest = { x: g.slotX, z: L2_MEET + 3 };
      // 11/6 fix4：着いた後ろの列の侍が、十一m先の林勢を前に二十秒立ち尽くした（botrun）。かかる間合いを十六m に
      g.onArrive = (q) => { q.order = 'attack'; q.aggro = 16; q.seekRange = 28; };
    }
  },

  // 段三：二の備も崩れる。土手の林美作守と取り巻きが最後に踏ん張る
  breakLine2(rt) {
    const F = rt.flags;
    if (F.stage !== 2 || !inouDid(rt, 2, 1)) return;
    F.stage = 3; F.stageT = rt.t; F.line2Broken = true;
    this.routLine(rt, [...F.l2, ...F.bows]);
    // 土手の二組は持ち場で構えたまま、寄って来た者と戦う（それまでは列の乱戦に吸われないよう noAI で土手に留める）
    for (const g of F.bankG || []) if (live(g)) { g.noAI = false; g.aggro = 14; if (g.order !== 'move') g.order = 'hold'; }
    sfx('taiko', 1); rt.after(0.4, () => sfx('taiko', 0.9));
    rt.say('組頭', '先手が崩れた！　田の道へ進み、美作守の旗本を破れ！', 4);
    for (const g of F.line) if (live(g)) {
      g.focus = null; g.order = 'move'; g.speed = 3.6; g.aggro = 0;   // 11/7 fixc2103：旗本へも列ごと走る（主人公が一人で田を渡らない）
      g.dest = { x: Math.max(-30, Math.min(50, g.slotX)), z: BOSS.z + 24 };
      g.onArrive = (q) => { q.order = 'attack'; q.aggro = 12; q.seekRange = 30; };
    }
  },

  // 段四：旗本が崩れると、信長が旗本ごと土手へ駆けつけ、大音声で美作守を呼ぶ（史実は信長が自ら討った。遊びでは本人が討ち、信長が見届ける）
  lordArrives(rt) {
    const F = rt.flags;
    if (F.stage !== 3 || !inouDid(rt, 3, 1)) return;
    F.stage = 4; F.guardDown = true;
    F.nobuGo = { x: BOSS.x + 9, z: BOSS.z + 13 };
    if (live(F.nobuG)) F.nobuG.speed = 5;
    sfx('taiko', 1); rt.after(0.4, () => sfx('taiko', 1));
    rt.say('組頭', '旗本が崩れた！　殿が駆けつけて来られるぞ！', 3);
    rt.after(3.2, () => {
      if (F.ending) return;
      const at = F.nobuG?.center?.() || rt.player.u.pos;
      rt.army.play('eshout', { x: at.x, z: at.z }, 1.6);
      rt.say(rt.G.lord ? '自分' : '織田信長', '美作はあれぞ！　者ども、続け！', 3.2);
    });
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    I15.onKill(rt, v, k);
    if (!k?.isPlayer || v.team === rt.player.u.team) return;
    // 11/6 crit_inou：段ごとに主人公が自分で討った数（目標の済みは主人公が働いた時だけ。b_inou_goals.js）
    const stage = F.stage || 0;
    const targets = stage === 0 ? [F.practice] : stage === 1 ? F.l1 : stage === 2 ? F.l2 : stage === 3 ? [F.guardG] : [F.bossG];
    // 退く柴田勢や別手を討っても、今の目標の敵と戦った事にはしない。
    if (v.group && targets?.includes(v.group)) (F.ks ||= [0, 0, 0, 0, 0])[Math.min(4, stage)]++;
    if (v.group === F.practice) {
      F.pk++;
      // 一人目の褒めは共通の「よし、一人討った！」が出る（二度言わない）
      if (F.pk === 2 && F.stage === 0) rt.say('組頭', 'よし。腰を入れて突け。もう一息！', 3);
    } else if (F.stage >= 1) F.kills++;
  },

  // 土手の踏ん張り：美作守の左右に林勢の二組（侍まじり）。本人が近づくと味方の二組が鬨を上げて土手へ駆け上がる
  spawnBank(rt) {
    const F = rt.flags;
    F.bankG = [-1, 1].map((sd, i) => {
      // 林勢と一緒に北の霞の向こうから来て、土手の上の持ち場に着く
      const g = enemyGroup(rt, { faction: 'nobukatsu', name: '田の道の林勢', anchor: { x: BOSS.x + sd * 12, z: L2_Z0 - 18 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 5,
        noRout: true, noAI: true, formation: 'line', morale: 95, dmgMult: 0.42, order: 'move', dest: { x: BOSS.x + sd * 12, z: BOSS.z + 6 }, aggro: 0, speed: 3.4 },
      dressH([{ type: 'ashigaru', n: 5, o: { flagScale: 1 } }, { type: 'ashigaru', n: 2 }, { type: 'samurai', n: 2 }, { type: 'bow', n: 1 }]));
      g.anchor = { x: BOSS.x + sd * 12, z: BOSS.z + 6 }; g.onArrive = (q) => { q.order = 'hold'; };
      g.secKind = 'bank'; F.groups.push(g);
      return g;
    });
  },
  // 土手へ駆け上がる：味方の列（今いる本物の兵）が鬨を上げて土手の組と旗本へかかる（新しい兵は湧かせない）
  bankCharge(rt) {
    const F = rt.flags;
    F.bankAllies = true;
    for (const g of F.line) if (live(g)) {
      const sd = Math.sign(g.slotX - FRONT_X);
      g.focus = null; g.order = 'move'; g.speed = 3.4; g.aggro = 12;
      g.dest = { x: BOSS.x + sd * 12, z: BOSS.z + 9 };
      g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 26; };
    }
    rt.army.play('toki', { x: BOSS.x, z: BOSS.z + 18 }, 1.5); rt.after(0.5, () => sfx('taiko', 0.9));
  },

  spawnBoss(rt) {
    const F = rt.flags;
    // 大将は一人の備（列の後ろへ下がらない）。取り巻きの旗本（侍六人と槍三人。kaito 11/2 O・P）は前に別の備で
    F.bossG = enemyGroup(rt, { faction: 'nobukatsu', name: '林美作守', anchor: { x: BOSS.x, z: BOSS.z }, facing: 0, width: 1, noRout: true, noAI: true,
      order: 'hold', aggro: 0, morale: 100, dmgMult: 0.6, fixed: true },
    dressH([{ type: 'busho', n: 1, o: { name: '林美作守', hat: 'kabuto_m' } }]));
    F.guardG = enemyGroup(rt, { faction: 'nobukatsu', name: '林美作守の旗本', anchor: { x: BOSS.x, z: BOSS.z + 4 }, facing: 0, width: 5, noRout: true, noAI: true,
      formation: 'line', order: 'hold', aggro: 0, morale: 90, dmgMult: 0.55, fixed: true },
    dressH([{ type: 'samurai', n: 6 }, { type: 'ashigaru', n: 3 }]));
    const b = F.bossU = F.bossG.units[0];
    // 開戦の時は林勢の列の後ろ（北の霞の向こう、Z0）に出て、土手の上へ進む。着いたら止まる
    const Z0 = L2_Z0 - 26, dz = Z0 - BOSS.z;
    const put = (u, x, z) => { u.pos.x = x; u.pos.z = z + dz; u.pos.y = rt.world.heightAt(x, z + dz); };
    put(b, BOSS.x, BOSS.z);
    // 侍は大将を囲み、槍は前の一列
    F.guardG.units.forEach((u, i) => (u.type === 'samurai' ? put(u, BOSS.x + Math.sin(i * Math.PI / 3 + Math.PI / 6) * 2.4, BOSS.z + Math.cos(i * Math.PI / 3 + Math.PI / 6) * 2.4)
      : put(u, BOSS.x + (i - 7) * 2.4, BOSS.z + 4.2)));
    for (const g of [F.bossG, F.guardG]) { const a = { ...g.anchor }; g.anchor = { x: a.x, z: a.z + dz }; g.order = 'move'; g.speed = 3.4; g.dest = a; g.onArrive = (q) => { q.order = 'hold'; q.anchor = a; }; }
    // 四十秒〜一分で倒せる強さ（仮）
    b.maxHp = b.hp = BOSS_HP;
  },

  update(rt, dt) {
    const F = rt.flags;
    if (F.ending) {
      // 総崩れの後も、遠くまで退いた兵を去らせて数の棒に反映する。
      if ((F.scanT = (F.scanT || 0) - dt) <= 0) {
        F.scanT = 0.25;
        const P = rt.player.u;
        for (const g of F.groups) if (g.routing) for (const u of g.units) {
          if (u.alive && !u.gone && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 60) rt.army.despawn(u);
        }
      }
      return;
    }
    const P = rt.player.u;
    // 戦う者の範囲。敗走する柴田勢は東の街道へ、林勢は野の奥へ退かせる。
    if (!rt.timeLimit?.up) for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.group?.routing || u.fleeing) continue;
      if (u.pos.x > XW) u.pos.x = XW; else if (u.pos.x < -XW) u.pos.x = -XW;
      if (u.pos.z > ZS) u.pos.z = ZS; else if (u.pos.z < ZN) u.pos.z = ZN;
    }
    // 組頭は自分の組（味方の列の真ん中）の前に立って北へ進み、主人公はそれについて行く（kaito 11/2 Q「組頭が動き、自分はそれについていく」）。
    //   離れた時の組頭の印と「組頭に従え」は共通の kumi_lead.js
    if ((F.kumiT = (F.kumiT || 0) - dt) <= 0) {
      F.kumiT = 0.5;
      const g = F.kumi, c = live(F.allies) ? F.allies.center() : null;   // 11/8：行軍の間も組の前に
      const at = c ? { x: c.x + 1.5, z: c.z - 2.5 } : { x: START.x + 2, z: START.z };
      if (Math.hypot(F.kumiU.pos.x - at.x, F.kumiU.pos.z - at.z) > 2.5) { g.order = 'move'; g.dest = at; }
      else g.order = 'hold';
      // 信長の旗本は味方の列の十四m後ろに付いて北へ（大音声と美作守の場面では F.nobuGo へ馬を進める）
      const f = F.stage >= 1 && lineFront(F.line, Math.PI), N = F.nobuG;
      if ((f || F.nobuGo) && live(N)) { const c = N.center(), to = F.nobuGo || { x: FRONT_X + 10, z: Math.min(ZS - 4, f.z + 14) }; if (Math.hypot(c.x - to.x, c.z - to.z) > 5) { N.order = 'move'; N.dest = to; } else if (N.order === 'move') N.order = 'hold'; }
      // 黒田半平は信長の旗本の左前に付く（美作守と斬り合うまで）
      const K = F.kuroG;
      if (!F.bossOn && live(K) && live(N)) { const c = N.center(), to = { x: c.x - 5, z: c.z - 3 }, k = K.units[0].pos; if (Math.hypot(k.x - to.x, k.z - to.z) > 3) { K.order = 'move'; K.dest = to; } else if (K.order === 'move') K.order = 'hold'; }
    }
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    // 段の進み（kaito 11/1 B 節）：練習 → 林の先手 → 二の備 → 土手の林美作守
    I15.tick(rt, 0.25);
    // 行軍から最後まで同じ任務文を残さず、今の場所と行いを記録にも渡す。
    const heading = this.missionHeading(rt);
    if (F.mainHeading !== heading) { F.mainHeading = heading; rt.obj('main', heading, 'main'); }
    if (F.stage === 0 && F.practice && F.pk >= 3 && I15.linesReady(rt, this)) this.startLines(rt);
    if (F.stage === 1) {
      // 列どうしが組み合った時、自分が味方の列のそばにいれば「味方の列と並んで進む」
      if (!F.lineMet) {
        const a = lineFront(F.line, Math.PI), b = lineFront(F.l1, 0);
        if (a && b && Math.abs(a.z - b.z) < 14) {
          let near = Infinity;
          for (const g of F.line) if (live(g)) { const c = g.center(); near = Math.min(near, Math.hypot(c.x - P.pos.x, c.z - P.pos.z)); }
          if (near < 16) F.lineMet = true;
        }
      }
      // 列どうしがぶつかった時（本人がどこにいても）。柴田は林勢の来ないのを焦り、数で押す
      if (!F.meetT) { const a = lineFront(F.line, Math.PI), b = lineFront(F.l1, 0); if (a && b && Math.abs(a.z - b.z) < 14) F.meetT = rt.t; }
      if (F.meetT && !F.waitSaid && rt.t - F.meetT > 8) {
        F.waitSaid = true;
        rt.say('柴田勝家', '美作守はまだか！　名塚を離れ、こちらへ兵を回せ！', 3.4);
        rt.after(5, () => { if (F.stage === 1) rt.say('足軽', '柴田勢は数が多い……押される！', 3); });
        rt.after(10, () => { if (F.stage === 1) rt.say('組頭', '退くな！　列を崩さず踏みとどまれ！', 3); });
        // 『信長公記』：柴田の勢いに佐々孫介らが討たれ、信長の御前は四十ほどに減った
        rt.after(16, () => { if (F.stage === 1) rt.say('足軽', '佐々孫介殿、討死！　殿の御前はもう四十ほどじゃ！', 3); });
        // 『信長公記』：織田造酒丞は首を取ろうとする者を止め、踏みとどまって突き続けた
        rt.after(22, () => { if (F.stage === 1) rt.say('織田造酒丞', '首は捨て置け！　今は突き崩す時じゃ！', 3); });
      }
      // AB（kaito 11/3）：大音声は柴田勢を三割まで斬り減らしてから。時間だけでは進めない（五分の保険だけ）
      // 11/3 p100_inou：柴田勢を本物の兵で千の比（九十人余り）にしたので、半分まで斬り減らした所で大音声（信長公記：大混戦の最中の一喝）
      // 11/7 fixc2103：一喝の前に信長の旗本が主人公の右前へ馬を進めて来る（後ろから駆け上がる姿が見え、着いてから大音声）
      const ready = F.meetT && rt.t - F.meetT > SHOUT_T && aliveIn(F.l1) <= F.l1N * 0.5 || rt.t - F.stageT > 300;
      // 人垣を抜けて来るので、一喝の二十秒前から馬を進め始める
      // 一喝の間（六秒）も、信長の馬は主人公の見ている前に付いて行く
      if (F.shoutT != null && F.nobuGo && F.nobuGo.near) F.nobuGo = { ...inView(rt, 7, 2), near: true };
      if (F.shoutT == null && (ready || F.meetT && rt.t - F.meetT > SHOUT_T - 20)) {
        F.nobuCome ||= rt.t;
        // 主人公が列のそば（三十m 内）なら主人公の見ている七m 先へ、離れていれば列の真ん中の前へ（主人公を追って野を駆け回らない）
        const lf = lineFront(F.line, Math.PI), mid = { x: FRONT_X + 4, z: Math.min(ZS - 4, (lf ? lf.z : P.pos.z) + 2) };
        F.nobuGo = Math.hypot(P.pos.x - mid.x, P.pos.z - mid.z) < 30 ? { ...inView(rt, 7, 3), near: true } : mid;
        if (live(F.nobuG)) F.nobuG.speed = 5;
        const c = live(F.nobuG) ? F.nobuG.center() : null;
        // 一喝は信長の馬が主人公の見ている前（十六m 内・左右三十五度の内）に入った時。離れている時は列の前に着いた時。五十秒で必ず
        let seen = false;
        if (c) { const vx = c.x - P.pos.x, vz = c.z - P.pos.z, d = Math.hypot(vx, vz), y = rt.player.yaw || 0;
          seen = F.nobuGo === mid ? Math.hypot(c.x - mid.x, c.z - mid.z) < 9 : d < 16 && (-Math.sin(y) * vx - Math.cos(y) * vz) > 0.82 * d; }
        if (ready && I15.shoutOk(rt) && (!c || seen || rt.t - F.nobuCome > 50)) this.shout(rt);
      }
    } else if (F.stage === 2) {
      if (!F.regrouped && rt.t - F.stageT > REGROUP_T + 6 && I15.raidDone(rt, this)) this.advanceLine2(rt);   // 林勢の別手（inou/raid.js）を止めてから
      if (!F.bowsDown && (aliveIn(F.bows) <= 1 || rt.t - F.stageT > 300)) { F.bowsDown = true; this.routLine(rt, F.bows); }
      if ((aliveIn(F.l2) <= F.l2N * 0.35 || rt.t - F.stageT > 330) && I15.line2Ok(rt)) { F.bowsDown = true; this.breakLine2(rt); }   // 二の備（inou/hayashi2.js）と組み合ってから
    } else if (F.stage === 3) {
      if (!F.bankDown && F.bankG && aliveIn(F.bankG) <= 6) F.bankDown = true;
      if (F.guardG && aliveIn([F.guardG]) <= 1) this.lordArrives(rt);
      // 11/5（kaito 二-5「自分が何もしなくても物語は進む」）：本人が田の道へ寄らなくても、九十秒で味方の列が旗本へかかり、旗本も構えを解いて斬り合う
      //   （前は本人が三十四m内に来るまで味方が動かず、立ち止まると段三のまま五分止まった。11/5 の流し）
      else if (rt.t - F.stageT > 90) {
        if (!F.bankAllies) this.bankCharge(rt);
        for (const g of [F.guardG, F.bossG]) if (g && g.noAI) { g.noAI = false; g.order = 'hold'; g.aggro = 14; }
      }
    }
    if (F.stage >= 3 && !F.bankAllies && P.pos.z < BOSS.z + 34) this.bankCharge(rt);
    // 崩れて退く林勢：本人から離れた者は去る（本物の兵の枠を空ける）
    for (const g of F.groups) {
      if (!g.routing) continue;
      for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 60) rt.army.despawn(u);
    }
    strayArrows(rt, 0.25);
    // 11/6 crit_inou（kaito 九2）：立っている主人公の所へ敵が一人も来なかった。主人公の九m 内に敵がいない間は、今の目標の敵の近い二人が主人公へかかる
    if ((F.foeT = (F.foeT || 0) - 0.25) <= 0 && !F.holdPlayer) {
      F.foeT = 5;
      const list = F.stage === 1 ? F.l1 : F.stage === 2 && F.regrouped ? F.l2 : F.stage === 3 ? [...(F.bankG || []), ...(F.guardG ? [F.guardG] : [])] : null;
      if (list && !rt.army.nearestEnemy(P, 9, guideEnemyAlive)) {
        const near = [];
        // 手負い・倒れ際の兵で二人の枠を埋めず、戦える兵だけを呼ぶ。
        for (const g of list) if (live(g) && !g.routing) for (const u of g.units) if (guideEnemyAlive(u) && !u.mounted && u.type !== 'bow') near.push([Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z), u]);
        near.sort((x, y) => x[0] - y[0]);
        for (const [d, u] of near.slice(0, 2)) if (d < 70) { u.target = P; u.watch = null; u.moveTo = null; }
      }
    }
    // 11/6 fix4_inou（botrun「行き先があるのに二十秒動かない兵」一-3）：押し合いで持ち場に着けない組は 'move' のまま九m 先の敵を前に立ち、
    //   人垣の後ろの者は相手が三人に囲まれていて寄れずに立った。組は敵が九m に来たら着いた事にしてかかり、四秒立った者には近い敵を受け持たせる
    for (const g of [...F.line, ...(F.l1 || []), ...(F.l2 || []), ...(F.bankG || [])]) {
      if (g.routing || !live(g)) continue;
      if (g.order === 'move' && g.onArrive && g.units.some((u) => u.alive && !u.gone && rt.army.nearestEnemy(u, 9, (o) => !o.fleeing))) { const f = g.onArrive; g.onArrive = null; f(g); }
      if (g.order !== 'attack') continue;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.downed || u.woundOut || u.rearWound || u.target || u.atk || u.swing || u.fleeing || u.mounted || Math.hypot(u.vel.x, u.vel.z) > 0.15) { u._inouIdle = 0; continue; }
        if ((u._inouIdle = (u._inouIdle || 0) + 0.25) < 4) continue;
        u._inouIdle = 0;
        // 十二メートルだけでは三十七メートル先の列へ戻れず、弓は処理からも外れていた。
        // 控え・退却の下知は上で除き、攻撃中の兵だけを次の相手へ向かわせる。
        const e = rt.army.nearestEnemy(u, u.type === 'bow' ? BOW_RANGE : 80,
          (o) => o.hp > 0 && !o.gone && !o.dying && !o.downed && !o.woundOut && !o.rearWound && !o.fleeing && !o.noTarget && !o.invuln);
        if (e) { e._tgtN = (e._tgtN || 0) + 1; u.target = e; u.watch = null; u.moveTo = null; }
      }
    }
    // 槍兵：8m で振り向いて戦う。退き切った者は（本人から遠い所でだけ）去らせる。弓兵：30m で射る。葦の伏兵：7m で飛び出す
    for (const g of F.groups) {
      let near = Infinity;
      for (const u of g.units) {
        if (!u.alive || u.gone) continue;
        if (g.order === 'retreat' && (u.pos.z < -128 || g.fleeDir?.x < 0 && u.pos.x < -XW - 20) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 70) { rt.army.despawn(u); continue; }
        near = Math.min(near, Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z));
      }
      if (g.secKind === 'bow') { const on = !g.routing && !g.routed && g.order !== 'retreat' && near < BOW_RANGE; g.fire = on; g.aggro = on ? BOW_RANGE : 0; }
      else if (g.secKind === 'lurk' && g.order === 'hold' && near < 7) { g.order = 'attack'; g.focus = P; g.aggro = 10; g.speed = 3.4; rt.army.play('eshout', P.pos, 1); }
      else if (g.order === 'retreat' && !g.routing && near < TURN) { g.order = 'attack'; g.focus = P; g.aggro = 10; g.speed = 3; }
    }
    // 乱戦の音：近い塊ごとに、足音の地響き・鬨・槍の打ち合いを順に重ねる（人数で厚く）
    if ((F.dinT -= 0.25) <= 0) {
      F.dinT = 1.4 + Math.random() * 1.2;
      let best = null, bd = 80;
      for (const g of F.groups) {
        if (!g.count || g.order === 'retreat' || g.secKind === 'bow' || g.secKind === 'lurk') continue;
        const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
        if (d < bd && d > 6 && g.units.some((u) => u.alive && u.target)) { bd = d; best = c; }
      }
      if (best) {
        const k = (F.dinK = ((F.dinK || 0) + 1) % 4), v = Math.min(1.4, 0.7 + 30 / (bd + 20));
        rt.army.play(k === 0 ? 'tramp' : k === 1 ? 'shaftContact' : k === 2 ? 'eshout' : 'clash', { x: best.x, z: best.z }, v);
      }
    }
    // 美作守と取り巻き：20m で戦い始める
    const B = F.bossU;
    if (B && !F.bossOn && Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z) < BOSS_RANGE) {
      F.bossOn = true;
      for (const g of [F.bossG, F.guardG]) { g.noAI = false; g.order = 'hold'; g.aggro = 14; }   // 土手を離れず、近づいた者と戦う
      // 黒田半平が先に美作守へ斬りかかる（『信長公記』）
      if (live(F.kuroG)) { const K = F.kuroG; K.noAI = false; K.order = 'attack'; K.focus = B; K.aggro = 14; K.seekRange = 24; K.speed = 3.6; rt.say('黒田半平', '美作守殿、黒田半平じゃ。勝負！', 3); }
    }
    // 殿は土手から離れない（追っても 14m で戻る）
    // 11/6 crit_inou：主人公が遠い間も美作守は田の道を離れない（立ったままの流しで、出だしの川岸まで百三十m 駆けて来た）
    if (B?.alive && (F.bossOn || F.stage >= 3) && !rt.timeLimit?.up) {
      const g = F.bossG, d = Math.hypot(B.pos.x - BOSS.x, B.pos.z - BOSS.z);
      if (d > 14 && g.order !== 'move') { g.order = 'move'; g.dest = { x: BOSS.x, z: BOSS.z }; g.speed = 3; B.target = null; B.atk = null; }
      else if (d < 3 && g.order === 'move') g.order = 'hold';
      // 11/6 fixc1455（1600×900 で遊んだ写真）：馬上の美作守が追い合いのうちに東の杉の帯（x 60）まで六十m 駆け、最期が暗い林の中で信長の見えない所になった。
      //   田の道から二十m より先へは出さない（『信長公記』の最期は野の上。信長が馬を寄せて突き伏せる所が見える）
      if (d > 20) { const k = 20 / d; B.pos.x = BOSS.x + (B.pos.x - BOSS.x) * k; B.pos.z = BOSS.z + (B.pos.z - BOSS.z) * k; B.fleeing = false; }
    }
    // 美作守との一騎打ちの間（8m 内）は、取り巻きと林勢は周りで味方と斬り合い、本人へ同時に打つのは美作守ともう一人まで
    if (B?.alive) rt.def.playerAtkMax = rt.world.def.playerAtkMax = 2;
    // 11/5 時代考証（『信長公記』）：美作守は黒田半平と長く斬り合い、駆けつけた信長が自ら突き伏せた。
    //   本人と半平が命の三割五分まで追い詰めると、信長が口中杉若を連れて馬を寄せ、自ら討つ（本人が信長の時は本人の手で。本人が五m内にいない間は減らない）
    if (B?.alive && F.bossHit && Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z) < 10) F.bossNear = true;
    if (B?.alive && F.stage === 4 && F.bossNear && B.hp < B.maxHp * 0.35) {
      const N = F.nobuU;
      if (rt.G.lord || !N?.alive) { if (Math.hypot(B.pos.x - P.pos.x, B.pos.z - P.pos.z) > 5) B.hp = B.maxHp * 0.35; }
      else {
        if (!F.finaleT) {
          F.finaleT = rt.t; if (F.stage === 3) this.lordArrives(rt);
          if (live(F.nobuG)) F.nobuG.speed = 6;
          rt.say('組頭', '半平殿が手を斬られた！　美作守も弱ったぞ。殿が来られる！', 3);
          rt.after(2.6, () => { if (!F.ending) rt.say('織田信長', '杉若、続け！　美作、覚悟！', 2.6); });
        }
        F.nobuGo = { x: B.pos.x + 2, z: B.pos.z + 2 };
        // 11/6 crit_inou：前は十四秒で、二十m 余り離れた信長の名で美作守が倒れ、信長がその場にいなかった（写真に杉若だけ）。
        //   信長の馬は美作守へ真っ直ぐ寄せ（一秒に七m）、四m半に着いてから突き伏せる。美作守はその間 半平と主人公に囲まれて踏みとどまる
        const nd = Math.hypot(N.pos.x - B.pos.x, N.pos.z - B.pos.z);
        if (nd > 3.5) { const k = Math.min(nd - 3.2, 7 * 0.25) / nd; N.pos.x += (B.pos.x - N.pos.x) * k; N.pos.z += (B.pos.z - N.pos.z) * k; N.pos.y = rt.world.heightAt(N.pos.x, N.pos.z); N.yaw = Math.atan2(B.pos.x - N.pos.x, B.pos.z - N.pos.z); }
        if (nd < 4.5) {
          // 共通の討ち取り処理は、本人が四分の一削った将の手柄を本人へ戻す。
          // 美作守だけは史実の信長の一突きを優先し、本人への付け替えを止める。
          B.heroDmg = 0;
          F.nobuKill = true; B.invuln = false; B.inouNoWord = true; rt.army.play('eshout', B.pos, 1.6); rt.army.kill(B, N);
        }
      }
    }
    if (B && !B.alive) this.win(rt);
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending || !F.v15?.marchDone || !F.v15?.vanDone || !F.v15?.flankDone || !F.v15?.raidDone || (F.pk || 0) < 3 || !inouDid(rt, 1, 1) || !inouDid(rt, 2, 1) || !inouDid(rt, 3, 1) || !F.bossNear) return;
    F.ending = true;
    rt.objDone('main');
    rt.tracker.main = true;
    rt.player.u.invuln = true;
    if (F.nobuKill) {
      rt.say('織田信長', '林美作守、この信長が突き伏せたり！', 3);
      rt.after(1.4, () => rt.say('組頭', '殿が美作守を討ち取ったぞ！　勝鬨じゃ！', 3));   // 11/6 fix4：「お主らの槍じゃ」は今の励まし言葉
    } else {
      rt.say('組頭', '林美作守、討ち取ったり！', 3);
      if (!rt.G.lord) rt.after(1.2, () => rt.say('織田信長', '見事じゃ。美作の最期、この信長が見届けた！', 3));
    }
    // 信勝方が崩れて退く。柴田らは後に赦されて信長方へ戻る（伏線）
    // 柴田勢は東の街道へ。林勢も敗走の向き・射撃停止までそろえ、余韻の間に戦場を去らせる。
    for (const g of F.groups) if (g !== F.bossG) this.routLine(rt, [g], g === F.shibaG || F.l1.includes(g));
    rt.after(1.6, () => rt.banner('信勝方、総崩れ', '討ち取った首は四百五十余り'));
    victoryMoment(rt, '勝');
    I15.ending(rt, this, () => rt.finish({ scriptedEnd: true }, 5));   // 余韻（inou/yoin.js）
  },

  // bot：近い敵を突き、いなければ赤い旗へ
  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer) return;
    const ok = (o) => inouEnemyAlive(o) && Math.abs(o.pos.y - u.pos.y) < 3;
    const prev = p.botStrikeFoe;
    // 始めの一分は北（前）の敵を先に突く：画面の奥へ乱戦が続き、赤い旗印も向きの先に入る
    const front = (o) => ok(o) && o.pos.z < u.pos.z + 0.5;
    const e = prev?.alive && ok(prev) && p.botStrikeUntil > p.time && Math.hypot(prev.pos.x - u.pos.x, prev.pos.z - u.pos.z) < 2.8 ? prev : (F.bossU?.alive && ok(F.bossU) && Math.hypot(F.bossU.pos.x - u.pos.x, F.bossU.pos.z - u.pos.z) < 9 ? F.bossU : (b.t < 60 && b.army.nearestEnemy(u, 8, front)) || b.army.nearestEnemy(u, F.bossU?.alive || b.t > 200 ? 4 : 8, ok));
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.guardHold = false;
    // 近くに敵がいなければ組頭（味方の列の真ん中）について行く。段三は遊ぶ人と同じく行き先のピン（旗本）へ、旗本が崩れてからは美作守へ
    const K = F.kumiU;
    // 11/7 fixc2146：段〇は前から駆けて来る柴田の物見へ向かう（前は組頭の脇で横を向いて二十秒待った）
    //   列の前（二十m）までに限る（追いかけて柴田勢の中へ一人で入らない）
    const pr = !F.stage && F.practice?.units.find((o) => o.alive && !o.gone && o.pos.z > ALLY_Z0 - 20 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 30);
    if (pr) { goTo(p, inp, pr.pos.x, pr.pos.z, 2.5); return; }
    if (I15.bot(b, inp, goTo)) return;
    if ((F.stage || 0) < 3 && K?.alive) { goTo(p, inp, K.pos.x, K.pos.z + 2, 2); return; }
    const T = F.stage === 3 && this.missionSignTarget(b);
    if (T) { goTo(p, inp, T.pos.x, T.pos.z, 2); return; }
    const B = F.bossU?.alive ? F.bossU.pos : BOSS;
    goTo(p, inp, B.x, B.z + 2, 2);
  },
};
inou_spec.history = OLD.history;
inou_spec.depth = DEPTH_INOU;   // 11/9 軍勢の厚み（docs/army_depth_spec_1108.md）
// def.sides のある戦は開戦の札に日付を出す。11/5：当日の天気は史料に無く、空は薄雲（前日の大雨）なので「晴」をやめ「曇」に
inou_spec.date = () => OLD.date().replace('晴', '曇');
// 11/6 fix4 時代考証：前日の大雨で川が増え、田はぬかるむ（組頭の第一声）のに、身の回りは乾いた土と土埃（dust 0.85）だった。湿った土にし、土埃を抑える
inou_spec.timeslip = { ...OLD.timeslip, wet: 0.4, dust: 0.15 };

export { inou_spec, reeds, hasaField, farmHouses, paddyRice, nazukaFort, strayArrows };
