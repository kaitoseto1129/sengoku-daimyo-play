// ======================================================================
// 大坂の陣　夏の陣・道明寺の戦い（慶長二十年五月六日）
// 河内の道明寺。夜のうちに石川を渡った後藤又兵衛（基次）の二千八百が小松山に登り、
// 大和口から来た徳川の先手（水野勝成・本多忠政・松平忠明、のちに伊達政宗）を迎え撃つ。
// 真田・毛利の後詰は、濃い霧で道に迷って遅れた。足軽は徳川方・水野勝成の手。
// ①霧の中を小松山へ寄せる ②又兵衛の駆け下りを受け止め、小松山を奪う ③遅れて石川を渡る薄田兼相の隊を瀬で止める
// ④誉田に着いた真田・毛利を前に、石川を渡らず持ちこたえる（豊臣勢は大坂へ退く）
// 向き：西が -x（大坂）。北が -z。石川は南（金剛山の方）から北へ流れて大和川に入る、x ≒ -52。小松山は石川の東
// ======================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nobori, jinmaku, tawara, hut } from './props.js';
import { flagTexture } from './textures.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { moraleWord } from './hud.js';
import { gauss, enemyGroup, allyGroup, nm, centerOf, unitPos, prewarmLooks } from './bhelp.js';
import { KIT } from './b_nagashinojo.js';
import { camp } from './b_mid.js';
import { volleyTick } from './b_sekigahara.js';
import { jikanFrozen } from './k780_jikan.js';
import { jibunGate } from './k1211_jibun.js';
import { needMe } from './need_cue.js';
import { nokoriTeki } from './k1226_teki.js';
import { meibamen } from './meibamen.js';
import { isEn, addEn } from './i18n.js';
// K516 英語版：英語の時だけ道明寺の字の表を読む（日本語の時は読まない）
if (isEn()) import('./i18n_domyoji.js').then((m) => addEn(m.default)).catch(() => {});
// 上の身分（足軽大将候補より上）：水野の先手の一手を預かる者として任務の文を変える
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;

const ISHI = [[-46, -180], [-52, -100], [-50, -30], [-56, 30], [-52, 100], [-58, 180]];   // 石川
const KOMA = { x: 4, z: -18 };           // 小松山の頂
const MIZUNO = { x: 84, z: 14 };         // 水野勝成の手（はじめの持ち場）
const FOOT = { x: 34, z: -8 };           // 小松山の東の麓
const FORD = { x: -44, z: 6 };           // 石川の中の瀬（東の岸）
const HONDA = { x: -110, z: 80 };        // 誉田（真田・毛利が着く所）
const FOG_T0 = 40, FOG_T1 = 110;         // 霧の晴れはじめと晴れきり（秒）
const K1225DMC_OFF = typeof location !== 'undefined' && /[?&]k1225dmc=0(&|$)/.test(location.search);   // 12/25 K1497：立つだけの『水野の旗』『渡って追うな』に〔済〕を出す前に戻す旗

const GOTO = { armor: 0x2a2624, lace: 0x5a2a1c, flag: 'toyotomi' };
const SANADA = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };
const TOYO = { armor: 0x2c2a2a, lace: 0x6a5a3a, flag: 'toyotomi' };
const MIZ = { flag: 'mizuno' };   // 水野勝成の手は水野の旗
const DATE = { armor: 0x1c1a1a, lace: 0x2a2a3a, flag: 'date' };
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
const gone = (g) => !g || g.count === 0 || g.routed;
const DM_PIN0 = /[?&]k1227dmpin=0\b/.test(globalThis.location?.search || '');
const DM_HE0 = /[?&]k1228dmhe=0\b/.test(globalThis.location?.search || '');   // 12/28 旗本が尽きた後のピン・伊達を早める（紙 docs/specs/domyoji_hata_empty_1228.md）   // 12/27 駆け下りの段のピン（紙 docs/specs/domyoji_goto_pin_1227.md）
const liveOf = (g) => (gone(g) ? 0 : g.count);
const soften = (g, k = 0.4) => { for (const u of g.units) if (u.type === 'gun') u.dmg *= k; return g; };
const lerp = (a, b, t) => a + (b - a) * t;
// 12/12 クラウド domyoji の持ち主（重さ）：段の替わりの新手を一コマ二人ずつ組む（共通の queue）。?k1212dm=0 か __apx.k1212dm=0 で前（一コマで全部）
const DM3_OFF = () => globalThis.window?.__apx?.k1212dm3 === 0 || /[?&]k1212dm3=0/.test(globalThis.location?.search || '');
// 12/24 23:00 UTC クラウド domyoji の持ち主（act bot 描かず POSLOG 2241・2246：12/21 の本物の兵の上限百五十（K1270）で、瀬の段の『明石全登の隊』は十七人の書きが二人、
//   東岸の段の『真田の足軽』は十二人の書きが二人しか出ず（P2/2・A2）、瀬の段は薄田一隊だけ・東岸の段の六十秒は本人の前に敵が来ず討ち取り0だった）：
//   この二つの隊は書いた人数まで本物で出す（共通の capKeep・一度きり。木津川口・沢山と同じ手。?k1224dmc=0 で前）
const DM_CK = () => !(globalThis.window?.__apx?.k1224dmc === 0 || /[?&]k1224dmc=0/.test(globalThis.location?.search || ''));
const DM_Q = () => !(globalThis.window?.__apx?.k1212dm === 0 || /[?&]k1212dm=0/.test(globalThis.location?.search || ''));
// 11/21 クラウド kaito2 持ち主（act bot 325秒 late ★「崩れた部隊が、また戦っている」遠くの備・三回）：筋書きで崩した隊の兵が、背を向けるまでの間に
//   狙いを持ったまま斬り合っていた。崩す時に得物を下ろさせる（山崎の rout と同じ手）
const dropArms = (rt, g) => { const T = rt.army.time; for (const u of g.units) if (u.alive && !u.fleeing && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.cornerUntil = 0; u.cornerFoe = null; u._fsT = T; u._fsx = u.pos.x; u._fsz = u.pos.z; } };
const MIST = { r: 0.8, g: 0.81, b: 0.8 };

function height(x, z) {
  let h = 0.5 * Math.sin(x * 0.035) * Math.cos(z * 0.03) + 0.35 * Math.sin(z * 0.05 + x * 0.03);
  // 小松山（東の尾根とつながる）・東の国分の山並み・西の誉田の台
  h += 15 * gauss(x, z, KOMA.x, KOMA.z, 1300) + 8 * gauss(x, z, KOMA.x + 26, KOMA.z - 26, 1200);
  h += Math.max(0, x - 120) * 0.3 + 12 * gauss(x, z, 150, -110, 3000);
  h += 3 * gauss(x, z, HONDA.x - 20, HONDA.z, 2600);
  return h;
}

// 石川の川原：岸に砂利の斑と葦の株を置く。形と材質は一つずつ、開戦時に一度だけ並べる。
function kawara(rt) {
  const W = rt.world, h01 = (k) => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const gravel = [], reeds = [];
  for (let i = 0; i < ISHI.length - 1; i++) {
    const [ax, az] = ISHI[i], [bx, bz] = ISHI[i + 1], L = Math.hypot(bx - ax, bz - az);
    const nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let d = 0; d < L; d += 0.9) for (const side of [-1, 1]) {
      const k = i * 1000 + d * 7 + side * 3.3, t = d / L;
      // 斑：砂利の帯と草の帯を交互にし、一様に敷かない。
      const patch = Math.sin((az + (bz - az) * t) * 0.09 + side) + Math.sin((az + (bz - az) * t) * 0.23 + i);
      const off = side * (6.6 + h01(k) * 6.5), x = ax + (bx - ax) * t + nx * off, z = az + (bz - az) * t + nz * off;
      if (W.inWaterAt?.(x, z)) continue;
      if (patch > -0.4 && h01(k + 1) < 0.9) for (let q = 0; q < 4; q++) gravel.push([x + (h01(k + q * 5) - 0.5) * 1.6, z + (h01(k + q * 7) - 0.5) * 1.6, 0.06 + h01(k + q * 11) * 0.12, h01(k + q * 13)]);
      if (patch < 0.3 && h01(k + 2) < 0.8) for (let q = 0; q < 2; q++) reeds.push([x + nx * side * (1.5 + q) + (h01(k + q * 3) - 0.5), z + nz * side * (1.5 + q) + (h01(k + q * 9) - 0.5) * 1.4, 0.8 + h01(k + 3 + q) * 0.6, h01(k + 4 + q)]);
    }
  }
  const pose = new THREE.Object3D(), col = new THREE.Color();
  const stone = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), gravel.length);
  gravel.forEach(([x, z, r, v], i) => {
    pose.position.set(x, W.heightAt(x, z) + r * 0.15, z); pose.rotation.set(v * 3, v * 9, 0);
    pose.scale.set(r * 1.3, r * 0.6, r); pose.updateMatrix(); stone.setMatrixAt(i, pose.matrix);
    stone.setColorAt(i, col.setRGB(0.27 + v * 0.12, 0.25 + v * 0.10, 0.21 + v * 0.08));
  });
  stone.receiveShadow = true; stone.computeBoundingSphere(); rt.scene.add(stone);
  // 葦：細い葉を何枚も束ねた株。根もとは濃く、先は枯れ色。
  const blades = [];
  for (let b = 0; b < 9; b++) {
    const a = b * 2.4, lean = 0.12 + (b % 3) * 0.08, hgt = 1 + (b % 4) * 0.18;
    const g = new THREE.PlaneGeometry(0.06, hgt, 1, 2);
    const pp = g.attributes.position;
    for (let v = 0; v < pp.count; v++) { const y = pp.getY(v) + hgt / 2; pp.setX(v, pp.getX(v) * (1 - y / hgt * 0.8)); pp.setY(v, y); pp.setZ(v, y * y * lean); }
    g.rotateY(a); g.translate(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12);
    const c = g.attributes.position.count, cl = new Float32Array(c * 3);
    for (let v = 0; v < c; v++) { const y = g.attributes.position.getY(v) / hgt; cl[v * 3] = 0.30 + y * 0.32; cl[v * 3 + 1] = 0.36 + y * 0.22; cl[v * 3 + 2] = 0.16 + y * 0.12; }
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.deleteAttribute('uv');
    blades.push(g);
  }
  const reedGeo = mergeGeometries(blades); for (const g of blades) g.dispose();
  const reed = new THREE.InstancedMesh(reedGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), reeds.length);
  reeds.forEach(([x, z, s, v], i) => {
    pose.position.set(x, W.heightAt(x, z) - 0.05, z); pose.rotation.set(0, v * 6.28, 0);
    pose.scale.set(s, s * (1.1 + v * 0.5), s); pose.updateMatrix(); reed.setMatrixAt(i, pose.matrix);
  });
  reed.computeBoundingSphere(); rt.scene.add(reed);
}

const domyoji = {
  // 12/19 04:35 UTC クラウド domyoji の持ち主（act bot 0407・0410・0420 の★「兵が戦場の外に出た」「一息で飛んだ」76秒 古沢満興 (-47)→(-223)→端）：共通の spawn_hide の F11 の測り方（このコマに出た兵の真ん中から端の群れへ移す）を道明寺で使う
  f11Edge: true,
  // 11/18 22:15 クラウド kaito2（⑥写真 350秒の悪い所③：本多忠政の名札が画面の真ん中で大きく、瀬の向こうの赤備えの旗の並びを隠した）：
  //   瀬・東岸の段（step 4〜）は、本人の脇にいる徳川の二手（本多・松平）の名札を伏せる。水野（本人の主）と寄せて来る敵の将の名は残す
  // 11/19 05:30 クラウド kaito2（⑥写真 160秒の悪い所①：駆け下りの段でも松平忠明の名札が左上に大きく出て、又兵衛の駆け下りより目を引いた）：伏せるのを駆け下りの段（step 3）からに
  //   05:40 同じ回の写真 60秒（小松山の段）でも本多忠政の名札が真ん中に大きく出た→本多・松平の名札は全段で伏せる（本人の主の水野と敵の将の名は残す）
  hideNameTag: (u) => u?.name === '本多忠政' || u?.name === '松平忠明',
  // 11/19 07:30 クラウド kaito2（⑥写真 150秒・874×402：駆け下りの段で後藤勢の頭上に赤い×が八つ以上並び、兵より印が目立った）：
  //   道明寺（徳川編）・八尾・若江と同じく、本人の四十m 内で本人を狙う敵（二十五m 内）と近い七人だけに印。名のある将は今まで通り。兵の数・斬り合いは変えない
  enemySignVisible: (rt, u) => {
    if (u.type === 'busho') return true;
    const me = rt.player.u, p = me.pos;
    const du = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
    if (du > 1600) return false;
    if (du < 625 && (u.target === me || u.atk?.target === me || u.swing?.target === me)) return true;
    if (rt._triT !== rt.t) {
      rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
      // 12/12 09:40 クラウド domyoji の持ち主（重さ・_f41_alloc の上位で道明寺の一番＝ここ 3.5KB/歩）：距離と兵を一つの配列に混ぜると数が箱に入って作り捨てになる。
      //   岩石城と同じく距離と兵を別の置き場に・splice せず選んだ物を Infinity に（同じ順・同じ七人）
      const cd = rt._triD || (rt._triD = []), cu = rt._triU || (rt._triU = []); let n = 0;
      for (let i = 0, U = rt.army.units; i < U.length; i++) { const v = U[i]; if (!v.alive || v.team === me.team || v.team > 1 || v.isStruct || v.downed || v.woundOut) continue; const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; if (d < 1600) { cd[n] = d; cu[n] = v; n++; } }
      for (let k = 0; k < 7 && k < n; k++) { let bi = 0, bd = Infinity; for (let j = 0; j < n; j++) if (cd[j] < bd) { bd = cd[j]; bi = j; } near.add(cu[bi]); cd[bi] = Infinity; }
      cu.length = n;
    }
    return rt._triNear.has(u);
  },
  // 12/05 06:25 クラウド kaito2 持ち主（act bot 06:11・06:16 の六回に二回 ★『無傷で20〜39人』・受け流し3〜5回＝寄る敵が本人の槍の正面にだけ並んだ）：
  //   順を待つ敵の三人に一人は本人の脇へ回る（有岡・根白坂・八王子と同じ共通の形 army_think.js）
  flankWaiters: true,
  mainGoalOpen: true,   // 12/05 20:10 クラウド domyoji 持ち主：東岸の段に右上が済んだ瀬の任務の字のまま残った→東岸の任務が残る間は主の行を済にしない（goals5.js）
  noEnemyFootRing: true,   // 11/18 05:40 クラウド kaito2 ⑥写真200秒：狙う敵の足元の太い輪が兵のいない草の上に浮いて見えた→敵は頭上の▼だけ（木津川口と同じ）
  resumeSteps: [[1, 'advance'], [2, 'attack'], [3, 'charge'], [4, 'susukida']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  spawn: { x: MIZUNO.x + 3, z: MIZUNO.z + 4, heading: -Math.PI / 2 },
  world: {
    // 12/27 03:30 UTC クラウド domyoji の持ち主（act bot 0259 の 253s★★『兵が戦場の外』味方の足軽 (-110,-205)）：端の外の新手を内へ戻す共通の口（depth_reserve limG・k1305 fieldSweep）は
    //   地の def の moveLim が有る戦だけ回る→ 足・audit と同じ 176 を書く（紙 docs/specs/domyoji_movelim_1227.md・?dmml=0 で前）
    ...(/[?&]dmml=0\b/.test(globalThis.location?.search || '') ? {} : { moveLim: 176 }),
    // 11/18 03:30 クラウド kaito2（K285「本物の兵しか映したらいけない」・act bot が数えた見せかけの兵 3843〜4032人）：絵だけの兵を作らない。
    //   遠景の大軍（DA）・瀬の控え（KIT.backOf）は空の入れ物になり、本人が近づいた所から本物の備に替わる（depth_real.js）
    noFake: true,
    // 12/05 16:30 クラウド domyoji の持ち主（K582 通しの三回に一回『無傷で25〜39人』）：本人の三m 内で本人を狙う槍の足軽が、間合いの上限 2.6m の外（2.6〜3m）で寄り続けて突かず、
    //   bot 3本の受けた刃の傷に足軽が一つも無かった。徒の槍は二・九m から突く（槍の届きの内・army_think.js の def.playerSpearReach）
    playerSpearReach: 2.9,
    seed: 1615,
    time: 'day',
    mist: true,
    muddy: 0.3,
    paths: [[[178, 30], [110, 20], [60, 10], [30, 26], [-20, 20], [-60, 14], [-110, 30], [-178, 40]]],
    height,
    tint(x, z, h, c) {
      // 小松山の雑木と岩
      if (h > 6) c.setRGB(c.r * 0.84, c.g * 0.93, c.b * 0.82);
      // 石川の川原
      let d = Infinity;
      for (let i = 0; i < ISHI.length - 1; i++) { const [ax, az] = ISHI[i], [bx, bz] = ISHI[i + 1]; if (z >= az && z <= bz) d = Math.abs(x - (ax + (bx - ax) * (z - az) / (bz - az))); }
      if (d < 12) { const k = 1 - d / 12; c.setRGB(c.r * (1 - 0.5 * k) + 0.27 * k, c.g * (1 - 0.5 * k) + 0.26 * k, c.b * (1 - 0.5 * k) + 0.22 * k); }
    },
    // 12/05 09:40 クラウド kaito2 持ち主（⑥写真 312秒 owner1205_0840：瀬の段、本人の左前に黒い大きな板が立ち画の三分の一を塞いだ。
    //   元は本人の脇の木＝近くで葉房と芯が抜け、幹と枝だけが黒い斜めの板に残った。瀬と東岸の段の本人は x -45〜-10・z 0〜20 の川原を歩く）：
    //   石川の東の川原（x -50〜-40・z -30〜45）にも木を立てない（川原は砂利と草。木の本数は 420 のまま、ほかへ回る）
    clear: (x, z) => (x > -40 || (x > -50 && z > -30 && z < 45)) && x < 110 && Math.abs(z) < 90 && Math.hypot(x - KOMA.x, z - KOMA.z) > 26,
    fieldStage: 'seedling',   // 稲の育ちと水の有無を合わせる（細かな収穫時期は推定）
    paddy(x, z) {
      if (x < 40 || x > 130 || z < -80 || z > 90 || Math.abs(z - 16) < 6) return 0;
      if ((Math.floor(x / 13) + Math.floor(z / 11)) % 3 === 1) return 0;
      const ex = Math.min(((x % 13) + 13) % 13, 13 - ((x % 13) + 13) % 13), ez = Math.min(((z % 11) + 11) % 11, 11 - ((z % 11) + 11) % 11);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.8;
    },
    // 12/05 06:30 クラウド kaito2 持ち主（本物らしさ・地形）：水の面は点の並びの順に流れる（world_water.js buildStream）。ISHI は北→南の順なので石川が南へ流れていた。
    //   石川は南から北へ流れ、道明寺の北で大和川に入る（国土地理院の地図）→流れにだけ逆の順を渡す（ISHI は z の小さい順のまま＝川からの隔たりの計算が頼る）
    streams: [{ pts: ISHI.slice().reverse(), w: 6, depth: 1.3 }],
    trees: 420,
    tufts: 4200,
    treeDensity: (x, z) => (Math.hypot(x - KOMA.x, z - KOMA.z) < 30 ? 0.55 : x > 130 || Math.abs(z) > 110 ? 1 : 0.2),
    groves: [{ x: KOMA.x - 6, z: KOMA.z + 14, r: 10, n: 16 }, { x: KOMA.x + 16, z: KOMA.z - 12, r: 9, n: 14 }, { x: KOMA.x - 14, z: KOMA.z - 16, r: 9, n: 12 }, { x: HONDA.x + 10, z: HONDA.z + 20, r: 16, n: 26 }, { x: -96, z: -50, r: 12, n: 16 }],
    // 退く豊臣の兵は、石川の向こう（西）で消す
    fleeOut: (x, z, team) => team === 1 && x < -80,
  },

  setup(rt) {
    const W = rt.world;
    const F = rt.flags;
    F.step = 0; F.fog = 1; F.ek = 0; F.ak = 0;
    // 11/18 07:50 クラウド kaito2（⑥の写真 200秒：討たれた旗持ちの幟の布が、手前の草の上に斜めに寝た黒い大きな板に見えた）：木津川口・岩村と同じく、落ちた幟は竿だけ残し布を隠す
    { const A = rt.army, dw = A.dropWeapon; if (dw) A.dropWeapon = function (u) { dw.call(this, u); if (u.dropped?.userData?.standard && u.standardFlag && u.dropped.parent === this.scene) u.standardFlag.visible = false; }; }
    // ---- 徳川方：水野勝成の手（自分の持ち場）・本多忠政・松平忠明 ----
    F.miz = allyGroup(rt, { faction: 'tokugawa', name: '水野勝成の手', anchor: { ...MIZUNO }, facing: -Math.PI / 2, width: 14, aggro: 7, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '水野勝成', invuln: true, horse: true, hat: 'kabuto_m', haori: 0x3a2a1a } }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 4 }], MIZ));
    F.mizU = F.miz.units[0];
    F.honda = allyGroup(rt, { faction: 'tokugawa', name: '本多忠政の手', anchor: { x: MIZUNO.x + 4, z: MIZUNO.z - 26 }, facing: -Math.PI / 2, width: 14, aggro: 7, noRout: true, formation: 'yari' },
      dress([{ type: 'samurai', n: 1, o: { name: '本多忠政', invuln: true, horse: true, hat: 'kabuto_w', haori: 0x2a2a2a } }, { type: 'ashigaru', n: 14 }, { type: 'bow', n: 3 }], MIZ));
    F.matsu = allyGroup(rt, { faction: 'tokugawa', name: '松平忠明の手', anchor: { x: MIZUNO.x + 6, z: MIZUNO.z + 26 }, facing: -Math.PI / 2, width: 14, aggro: 7, noRout: true, formation: 'yari' },
      dress([{ type: 'samurai', n: 1, o: { name: '松平忠明', invuln: true, horse: true, hat: 'kabuto_m', haori: 0x2a3a2a } }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 3 }], MIZ));
    F.east = [F.miz, F.honda, F.matsu];
    // 11/18 03:45 クラウド kaito2（act bot「6分で5人・斬り合う相手が少なくて退屈」・味方の討ち取り95）：味方の三手の刃 0.8→0.65。敵を本人の槍に残す
    for (const g of F.east) { g.defMult = 1.25; g.dmgMult = 0.65; }
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: MIZUNO.x + 4, z: MIZUNO.z + 7 }, -Math.PI / 2, [{ kind: 'spear', n }]);

    // ---- 豊臣方：小松山の後藤又兵衛 ----
    F.g1 = soften(enemyGroup(rt, { faction: 'toyotomi', name: '後藤の先手', anchor: { x: KOMA.x + 12, z: KOMA.z + 4 }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, aggro: 10, width: 14, noRout: true, formation: 'yari', dmgMult: 0.75, defMult: 1.6 },
      dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 26 }, { type: 'gun', n: 7 }], GOTO)), 0.7);   // 11/18 04:25 K281：90秒の60m内の敵が30人前後→先手の槍 20→26
    // 11/18 16:50 クラウド kaito2（act bot 16:35「ちょっと簡単すぎる・受けた傷0・7分で34人」）：後藤の先手の槍の刃 0.62→0.75
  // 11/18 03:15 クラウド kaito2（act bot「歯ごたえがない・無傷で17〜33人」・受けた傷は鉄砲8か0）：槍の本人へ刀の敵は届かない（共通の間合い）。
    //   小松山の上から撃ち下ろす後藤の鉄砲（journey の痛み「山の上の鉄砲」）を5→7挺・弾の重さ0.4→0.7倍にし、斜面を登る間に傷を負う様にした
    F.gotoG = soften(enemyGroup(rt, { faction: 'toyotomi', name: '後藤又兵衛の旗本', anchor: { x: KOMA.x - 2, z: KOMA.z - 2 }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, aggro: 6, width: 10, noRout: true, dmgMult: 0.7, defMult: 1.4 },
      dress([{ type: 'busho', n: 1, o: { name: '後藤又兵衛', invuln: true, horse: true, hat: 'kabuto', haori: 0, flagScale: 1.3 } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 22 }], GOTO)));   // 11/18 04:25 K281：旗本の槍 18→22
    // 11/18 03:35 クラウド kaito2（K285 で小松山の頂の絵の兵90人を無くした分・90秒に本人から60m内の敵が24人）：後藤の与力・山田外記の組を本物で立てる。
    //   山田外記・古沢満興は又兵衛とともに小松山で討死した（通説）。頂の北の肩に槍を揃え、寄せの段で先手と一緒に下る
    // 11/19 08:53 クラウド kaito2 持ち主（act bot 3回に2回『無傷で二十〜三十人』・小松山の段で十六人を無傷）：旗本と山田の組の刃 0.62→0.7（先手 0.75 より軽いまま）
    F.yamada = soften(enemyGroup(rt, { faction: 'toyotomi', name: '山田外記の組', anchor: { x: KOMA.x + 8, z: KOMA.z - 14 }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, aggro: 9, width: 12, noRout: true, formation: 'yari', dmgMult: 0.7, defMult: 1.6 },
      dress([{ type: 'samurai', n: 1, o: { name: '山田外記' } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 20 }, { type: 'gun', n: 2 }], GOTO)), 0.7);   // 11/18 05:20 K281：90秒 60m内の敵が33〜44人で揺れる→山田の組 18→25人
    F.gotoU = F.gotoG.units[0];
    F.gotoU.dmg *= 0.5;   // 馬上の将は、足軽ひとりを斬り伏せるより兵を率いて押す役
    // 12/05 07:15 クラウド kaito2 持ち主（act bot 07:07 の三回に一回、駆け下りの段 102〜122秒に又兵衛ひとりの突きで倒れた：一突き42・二十秒で計192）：
    //   又兵衛の一突きを命の四割→三割弱に（0.5→0.34）。名乗って寄せるのも討たれうるのも変えない。四突きで倒れる
    F.gotoU.dmg *= 0.68;

    // ---- 陣と旗 ----
    for (const [x, z, k] of [[KOMA.x - 4, KOMA.z - 6, 'toyotomi'], [KOMA.x + 6, KOMA.z + 2, 'toyotomi'], [KOMA.x + 2, KOMA.z - 10, 'toyotomi']]) rt.scene.add(nobori(W, x, z, k, 6));
    // 11/19 クラウド kaito2（⑥写真 120秒の悪い所③：寄せ手から見上げた小松山に後藤勢の幟が三本だけで、二千八百の「山の上の陣」の厚みが無い）：
    //   頂の東の肩（寄せ手の方）に後藤勢の幟の林を、前後二列に互い違いに立てる。幟は束で描くので軽い。兵の通り道は塞がない
    for (let i = 0; i < 10; i++) {
      const z = KOMA.z - 26 + i * 5.2 + (i % 2) * 1.4, x = KOMA.x + 11 + (i % 2) * 4 + Math.sin(i * 2.3) * 1.2;
      // 11/21 04:45 クラウド kaito2 持ち主（⑥写真 130秒 owner0442：布が風下を向き、寄せ手から横向きに見えて竿だけの林になった）：
      //   幟は竿と横木に乳で留めた布で吹き流しではない。山の上の林は布の面を寄せ手（東）へ向けて立てる
      const nb = nobori(W, x, z, 'toyotomi', 5 + (i % 3) * 0.5);
      nb.rotation.y = Math.PI / 2 + Math.sin(i * 1.7) * 0.25;
      rt.scene.add(nb);
    }
    // 小松山の頂に後藤の陣幕。霧の中でも山の上の陣と分かる。
    // 11/17 K365（見回り：又兵衛の旗本が幕の内で生まれ、東へ駆け下りる時に幕の東の布 x≈6.4 に当たって16人が一点に重なった）：
    //   幕を頂の西（後ろ）へ14m 寄せ（8m では西の端の侍5人がまだ幕の内で生まれた）、旗本は幕の前（東）に立つ。幕は山の上の陣の印のまま
    // 11/18 クラウド kaito2（act bot：又兵衛を追って幕の内へ入った本多の手が、4m の口から出られず60秒立ち尽くした）：口を南6m・北6m に開ける
    // 12/24 01:50 UTC クラウド domyoji の持ち主（POSLOG 0142：瀬の段の 240〜267秒、退く本人が南の口から幕の内へ入り東の布 (-8,-22) に押し付けられて
    //   二十七秒動けず、薄田・明石の三十〜五十人に囲まれて倒れた）：幕の東（山の頂の側）にも五m の口を開け、内に袋小路を作らない（?k1224dmj=0 で前）
    // 12/24 08:55 UTC クラウド domyoji の持ち主（act bot --mobile 0834：東の五m の口の後も、退く本人が幕の内の北東の角 (-8,-24)＝北の布の東の端と東の布の北の端の間に
    //   十八秒押し付けられ、薄田の隊二十人に囲まれて220秒に倒れた）：東（頂の側）の布を外して三方の幕にする（角の袋を作らない・布は西・北・南のまま・?k1224dmo=0 で五m の口）
    // 12/27 07:25 UTC クラウド domyoji の持ち主（act bot --mobile 0657・0717：終の段 471s・554s に本人が幕の内の西の布 (-18,-19)〜(-18,-20) に押し付けられ、
    //   西の行き先 (-71,-19) へ★★『前へ進めない』＝三方の幕の内は西（後ろ）が閉じた袋）：西の布の真ん中に四m の裏の口を開ける（布は四方の端に残る・?k1227dmw=0 で前）
    const qs0 = globalThis.location?.search || '';
    rt.scene.add(jinmaku(W, KOMA.x - 17, KOMA.z - 3, 12, 8, 6, { mon: 'toyotomi', gapNorth: 6, ...(/[?&]k1227dmw=0/.test(qs0) ? {} : { gapWest: 4 }), ...(/[?&]k1224dmj=0/.test(qs0) ? {} : { gapEast: /[?&]k1224dmo=0/.test(qs0) ? 5 : 8 }) }));
    kawara(rt);
    // 国分の徳川の陣：大和口の総大将と旗本（見に行けば大将がいる。控えは軽い兵）
    camp(rt, { x: 150, z: 20, facing: -Math.PI / 2, team: 0, faction: 'tokugawa', mon: 'tokugawa', armor: 0x24221f,
      general: { name: '松平忠輝', hat: 'kabuto_m', haori: 0x2a2a3a }, guard: 15, reserve: 200, runTo: { x: MIZUNO.x + 8, z: MIZUNO.z } });
    // 12/05 06:40 クラウド kaito2 持ち主（⑥写真 200秒：下の組の札に『松平忠輝の…』が二つ並び、本陣か旗本か見分けられなかった＝札は六字で切れる）：
    //   総大将の本陣と旗本の組の名を五字に（『忠輝の本陣』『忠輝の旗本』。水野勝成の手・本多忠政の手は六字で切れない）
    for (const g of rt.army.groups) if (g.name === '松平忠輝の本陣' || g.name === '松平忠輝の旗本') g.name = g.name.replace('松平', '');
    // 12/27 09:15 UTC クラウド domyoji の持ち主（act bot --mobile 0852：512s・572s 忠輝の本陣〔一人・的あり〕が (17,-3)・(-4,1) で敵の前に二十秒立った。
    //   probe _dm_tad.mjs：総大将の忠輝が一人の組のため、共通の K468（army_think 603：二〜三人以下の名のある将は近くの八人より多い味方の隊の後ろへ入る）で
    //   三十五秒から行軍の列の後ろに付いて国分の陣 (148,17) を出、百二十m 西の前線まで歩き、loneEngage に的を付けられて立った。史実の忠輝は国分に留まり道明寺で戦っていない）：
    //   忠輝の本陣は K468 の付いて行きを外し、国分の陣で控える（noLone・兵の数と旗本は同じ・?k1227dmt=0 で前・紙 docs/specs/domyoji_tadateru_1227.md）
    if (!/[?&]k1227dmt=0/.test(qs0)) for (const g of rt.army.groups) if (g.name === '忠輝の本陣') g.noLone = true;
    for (const [x, z, k] of [[144, 14, 'tokugawa'], [156, 14, 'tokugawa'], [MIZUNO.x - 6, MIZUNO.z - 8, 'mizuno'], [MIZUNO.x - 6, MIZUNO.z + 8, 'mizuno']]) rt.scene.add(nobori(W, x, z, k, x > 100 ? 7 : 5));
    // 道明寺の村（石川の西）
    for (const [x, z, r] of [[-86, 18, 0.2], [-96, 34, -0.3], [-80, 44, 0.5], [-104, 8, 0.1]]) rt.scene.add(hut(W, x, z, 7, 5, r, { roof: 0x6a5c44 }));
    rt.scene.add(tawara(W, 100, 24, 0.3, 5));

    // ---- 大軍（軽い作り）：大和口の徳川勢二万三千 ----
    const DA = (x, z, w, d, count, facing, armor, flag, seed) => W.addDistantArmy({ x, z, w, d, count, facing, armor, flagTex: flagTexture(flag), flag, team: /^(tokugawa|date|mizuno)/.test(flag) ? 0 : 1, seed });
    // 11/19 04:20 クラウド kaito2 持ち主：noFake の空の入れ物に敵味方が無く、depth_real.js が「敵味方の分からない物」として本物の備を一つも立てなかった→flag と team を渡す
    const TK = 0x24221f;
    [[120, -40, 'tokugawa'], [126, 60, 'tokugawa'], [150, -10, 'tokugawa'], [160, 70, 'tokugawa'], [110, 110, 'date'], [140, 120, 'date'], [100, -100, 'tokugawa']]
      .forEach(([x, z, f], i) => DA(x, z, 28, 14, 220, -Math.PI / 2, f === 'date' ? DATE.armor : TK, f, 1650 + i));
    // 小松山の上の後藤の兵
    F.gotoDA = DA(KOMA.x - 8, KOMA.z, 10, 18, 90, Math.PI / 2, GOTO.armor, 'toyotomi', 1660);
    // 誉田に遅れて着く真田・毛利（はじめは見えない）
    F.late = [DA(HONDA.x, HONDA.z, 30, 14, 260, Math.PI / 2, SANADA.armor, 'sanada', 1661), DA(HONDA.x + 6, HONDA.z - 40, 30, 14, 240, Math.PI / 2, TOYO.armor, 'toyotomi', 1662), DA(HONDA.x - 20, HONDA.z + 34, 26, 12, 200, Math.PI / 2, SANADA.armor, 'sanada2', 1663)];
    for (const m of F.late) m.visible = false;

    rt.world.setTime('day');
    rt.setPhase('fog');
    rt.obj('main', '霧の中、水野の手に加わって小松山へ寄せよ', 'main');
    rt.obj('stay', '霧が晴れるまで、水野の旗を離れるな', 'order');
    rt.say('水野勝成', `${nm(rt)}、又兵衛が石川を渡った。あの小松山に陣取っておる`, 5);
    rt.say('水野勝成', '又兵衛は剛の者ぞ。後詰が来ぬうちに、小松山を取る', 4.5);
    rt.bark('朝霧が濃い。水野の旗を見失うな');
    // 11/18 22:35 クラウド kaito2（描かずの照らし：始まりから二十八秒、本人は (94,17) で一歩も動かず、物見の組とは四十九秒まで十歩内で行き合わなかった）：
    //   水野の二言（九秒半）が済めば寄せる（16→10秒）。物見の組は霧の中で麓の手前（56→70）に二秒で出し、本陣の寄せの前に十数秒の小競り合いにする
    rt.after(1, () => { if (!F.monomi && (F.step || 0) < 1) F.monomi = this.monomi(rt); });
    rt.after(10, () => this.advance(rt));
    // 12/12 21:55 UTC クラウド domyoji の持ち主（全アカウント最優先・重さ：_f19 描かず iPhone 横の真似 420秒で 50ms 超 2コマ＝334.3秒 東岸の段の始めに
    //   depth_real の『遠くの備』の侍一人目を作る 34ms〔+GC〕）：遠景の備と同じ姿（旗・具足の色）の侍を支度で一度作って形を温める（共通の prewarmLooks・姿・数・強さ・出る刻は同じ。?k1212dm14=0 で前）
    if (!/[?&]k1212dm14=0/.test(globalThis.location?.search || '')) prewarmLooks(rt, [
      { team: 1, list: [{ type: 'samurai', n: 1, o: { flag: 'sanada', armor: SANADA.armor } }, { type: 'ashigaru', n: 1, o: { flag: 'sanada', armor: SANADA.armor } }] },
      { team: 1, list: [{ type: 'samurai', n: 1, o: { flag: 'toyotomi', armor: TOYO.armor } }, { type: 'ashigaru', n: 1, o: { flag: 'toyotomi', armor: TOYO.armor } }] },
      { team: 0, list: [{ type: 'samurai', n: 1, o: { flag: 'tokugawa', armor: 0x24221f } }, { type: 'samurai', n: 1, o: { flag: 'date', armor: DATE.armor } }] },
      // 12/13 00:30 UTC クラウド domyoji の持ち主（_f19 描かず iPhone 横の真似 700秒 ADDLOG：115.5秒 古沢満興〔馬〕23ms・118.3秒 片倉重長の鉄砲の騎馬 17ms・
      //   633.2秒 取って返す新手の騎馬 16ms）：同じ姿の騎馬・馬上の侍も支度で温める（姿・数・強さ・出る刻は同じ。?k1213dm=0 で前）
      ...(/[?&]k1213dm=0/.test(globalThis.location?.search || '') ? [] : [
        { team: 1, list: [{ type: 'samurai', n: 1, o: { ...GOTO, horse: true } }] },
        { team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'cavalry', n: 1 }] },
        { team: 0, list: [{ type: 'cavalry', n: 1, o: { ...DATE } }] },
        // 00:50 同じ持ち主（二度目の _f19 840秒：335.5秒 誉田の『真田信繁の備』の足軽一人目 23ms＝上の真田の見本は糸〔lace〕の色が無く姿の鍵が違った）：備と同じ拵えでも温める
        { team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'ashigaru', n: 1, o: { ...SANADA } }, { type: 'samurai', n: 1, o: { ...SANADA } }] },
      ]),
    ]);
  },

  // 霧の中、麓の手前に出ていた後藤の物見の組（霧の段の始めから構えて待つ）
  monomi(rt) {
    return soften(enemyGroup(rt, { faction: 'toyotomi', name: '後藤の物見', anchor: { x: 70, z: 6 }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, order: 'hold', seekRange: 12, aggro: 8, width: 8, formation: 'yari', dmgMult: 0.7, defMult: 1.3, speed: 2.6 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 2 }], GOTO)), 0.6);
  },

  // ① 霧の中、小松山の麓へ
  advance(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    F.step = 1; F.stepT = rt.t;
    rt.setPhase('advance');
    sfx('taiko', 1);
    rt.say('水野勝成', '進め！　山の麓まで槍を揃えて押し出せ！', 3);
    rt.obj('main', HI(rt) ? '水野の先手の一手を預かり、小松山の後藤勢を攻めよ' : '小松山の後藤勢を攻めよ', 'main');
    rt.flags.gotoLive = null;   // 12/12：札が新しくなったら数を書き直す
    const go = (g, x, z) => { g.order = 'move'; g.dest = { x, z }; g.speed = 2.2; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; gg.aggro = 10; }; };
    go(F.miz, FOOT.x, FOOT.z); go(F.honda, FOOT.x + 4, FOOT.z - 26); go(F.matsu, FOOT.x + 6, FOOT.z + 24);
    // 11/18 17:20 クラウド kaito2（act bot：霧・寄せ・小松山の三段 90秒で討ち取り0＝4〜5段の「物見・小競り合い」が無い）：
    //   霧の中で麓の手前に出ていた後藤の物見の組が、寄せる水野の先手と行き合う（道明寺は霧の中の遭遇戦・通説）。打ち合って崩れたら小松山へ退く
    // 12/05 05:40 クラウド kaito2 持ち主（POSLOG：寄せの段の二秒に立てた物見の組は、K712（戦の途中の新手は本人の百二十m 先の見えない所から歩かせる）で
    //   小松山の裏 (-20,-30) に立ち (70,6) まで百m 歩いて、着いたのは寄せの段の終わり＝act bot 十二回とも寄せの段の討ち取り0・小競り合いが無かった）：
    //   物見の組は霧の段の始め（開戦一秒・K712 の前）から麓の手前 (70,6) に構えさせて置き（霧の中に初めから居た）、ここでは本人へ掛からせるだけにする
    rt.after(2, () => { if (F.step !== 1) return;
      const mg = F.monomi || this.monomi(rt);
      mg.order = 'attack'; mg.seekRange = 34; mg.aggro = 16;
      mg.focus = rt.player.u;
      F.monomi = mg;
      // 12/25 09:00 同じ持ち主（K1497 の続き：act bot 0854 二本とも、物見の組は水野の手の刃で崩れ本人は討0）：寄せの段の間は、本人でない者の刃では
      //   物見の命を四分の一より下げない（瀬の真田の足軽と同じ hooks.rescueDamage・本人の刃と数は同じ・?k1225dma=0 で前）
      if (!F.monoRescue && !/[?&]k1225dma=0/.test(globalThis.location?.search || '')) {
        F.monoRescue = true; const H = rt.army.hooks, prev = H.rescueDamage;
        H.rescueDamage = (u, a, src) => { a = prev ? prev(u, a, src) : a; return u.group === F.monomi && F.step === 1 && a > 0 && !(src && src.isPlayer) ? Math.min(a, Math.max(0, u.hp - u.maxHp * 0.25)) : a; };
      }
      rt.marker('mono', centerOf(mg), '', { red: true, group: mg });   // 物見へ向かう印（字なし）。崩れたら外す
      const off = () => { if (gone(mg) || F.step >= 2) rt.unmark('mono'); else rt.after(1, off); }; rt.after(1, off);
      rt.army.play('eshout', { x: 70, z: 6 }, 1.1);
      rt.say('足軽', '霧の中に人影！　後藤の物見じゃ！', 3);
    });
    rt.after(10, () => { if (F.step === 1) { sfx('volley', 0.6); rt.army.play('gun', { x: KOMA.x + 10, z: KOMA.z }, 1.4); rt.say('足軽', '山の上から鉄砲じゃ！　霧の中から撃ってくる！', 3); } });
    // 12/25 08:58 UTC クラウド domyoji の持ち主（K1497・kaito 12/06「何もしなくても段が進む」：act bot 0849 の寄せの段は二十二秒の刻で小松山の段へ進み、
    //   物見の組と打ち合わずに討0＝小競り合いが飾りだった）：二十二秒を過ぎても、物見の組が崩れるまで（長くて六十秒）は小松山の段へ進まない（?k1225dma=0 で前）
    const go2 = () => { if (F.step !== 1) return; if (/[?&]k1225dma=0/.test(globalThis.location?.search || '') || gone(F.monomi) || rt.t - F.stepT >= 60) this.attack(rt); else rt.after(1, go2); };
    rt.after(22, go2);
  },

  // 小松山へかかる（又兵衛の先手が山の上で槍を揃える）
  attack(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    F.step = 2; F.stepT = rt.t;
    rt.setPhase('komatsu');
    sfx('horagai', 0.9);
    rt.banner('小松山へかかれ', '後藤又兵衛の先手が山の上に');
    rt.say('水野勝成', '山へかかれ！　敵を追い落とせ！', 3);
    for (const g of F.east) { g.order = 'attack'; g.seekRange = 60; g.formation = 'line'; }
    rt.after(6, () => { if (!gone(F.yamada)) { F.yamada.order = 'attack'; F.yamada.seekRange = 50; } });
    rt.marker('g1', centerOf(F.g1), () => `後藤の先手・${moraleWord(F.g1.morale)}`, { red: true, group: F.g1 });
    rt.after(10, () => { rt.army.play('eshout', F.gotoU.pos, 1.6); F.gotoU.cheer = 1.5; rt.say('後藤又兵衛', '小松山は渡さぬ！　一歩も退くな！', 4); });
    // 11/21 クラウド kaito2 持ち主（K494 名場面：道明寺＝後藤又兵衛が味方の来ないまま戦う）：夜明けに落ち合うはずの真田・毛利は霧で遅れ、
    //   又兵衛は後詰を待たずに小松山から討って出た（通説）。駆け下りの前に又兵衛の一言で知らせる（字の札は足さない・台詞だけ）
    //   名場面の合図は共通の meibamen.js（敵の側＝鐘と敵の鬨・曲を山場へ。カメラも字も動かさない）
    rt.after(30, () => { if (F.step === 2 && F.gotoU?.alive) { rt.army.play('eshout', F.gotoU.pos, 1.2); meibamen(rt, 'goto_alone', { side: 'enemy', who: '後藤又兵衛', say: '真田も毛利も、まだ来ぬか……。ならば待たぬ。この又兵衛だけで討って出る！', dur: 4.5 }); } });
    rt.after(40, () => this.charge(rt));
  },

  // ② 又兵衛の駆け下り
  charge(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t;
    rt.setPhase('charge');
    sfx('taiko', 1); rt.after(0.4, () => sfx('horagai', 1));
    rt.banner('又兵衛、山を駆け下る', '後藤の旗本が、寄せ手の中へ');
    // 11/19 08:45 クラウド kaito2 持ち主（POSLOG：駆け下りの段の 114〜138秒、又兵衛の印が名を知らぬ敵将として伏せられ（battle_intel の concealed）、先手の印も外れて行き先のピンが一つも無く、本人が東の田へ離れた）：
    //   同じ一言を物見の知らせにし、後藤又兵衛の名と旗をここで知らせる（字は足さない）
    rt.say('物見', '後藤又兵衛の旗が、山の上から駆け下りてくるぞ！', 3);
    rt.say('水野勝成', '崩れるな！　槍を立てて受け止めよ！', 3);
    // 11/29 09:30 クラウド domyoji の持ち主（act bot 121秒 charge：後藤の物見の残り5人が本人を追う focus のまま行き先無しで一点に重なって止まった）：
    //   駆け下りの段では物見の残りを本人から放し、又兵衛の旗本の脇へ付けて一緒に寄せ手へかかる（横に開いた並び）
    { const mg = F.monomi; if (mg && !gone(mg)) { mg.focus = null; mg.order = 'attack'; mg.formation = 'line'; mg.seekRange = 60; mg.anchor = { x: KOMA.x + 8, z: KOMA.z + 10 }; } }
    const g = F.gotoG;
    g.order = 'attack'; g.seekRange = 70; g.aggro = 14; g.speed = 3.2;
    // 11/17 K365（見回り：駆け下りの号令で行き先が山の上のまま、的の無い旗本16人が91秒に一点へ重なった）：
    //   持ち場を水野の手の前へ移し、横に広い列で駆け下りる（的が見つかればそのまま斬り合う）
    g.anchor = { x: (KOMA.x + MIZUNO.x) / 2, z: (KOMA.z + MIZUNO.z) / 2 }; g.facing = Math.atan2(MIZUNO.x - KOMA.x, MIZUNO.z - KOMA.z);
    g.formation = 'line'; g.width = Math.max(g.width || 10, 12);
    // 11/22 14:40 クラウド domyoji の持ち主（act bot --mobile 3本中1本が83秒に倒れた・K582）：先手が十人を切って段が早まると、
    //   本人は麓 (42,1) で先手と斬り合っている最中で、旗本十六人の新しい持ち場（頂と水野の中ほど (44,-2)）がちょうど本人の足元になり、
    //   駆け下りの一秒目に六人に囲まれて二太刀（35・42）で倒れた。本人が持ち場の十八歩内にいる時だけ、駆け下りの始めの七秒は
    //   旗本と先手の本人への刃を四割半にして、退くか受ける間を残す（その後は元の重さ）
    {
      const pu = rt.player?.u?.pos;
      if (pu && Math.hypot(pu.x - g.anchor.x, pu.z - g.anchor.z) < 18) {
        const held = [g, F.g1].filter((x) => x && !gone(x)).map((x) => [x, x.dmgMultPlayer]);
        for (const [x] of held) x.dmgMultPlayer = (x.dmgMult ?? 1) * 0.45;
        rt.after(7, () => { for (const [x, v] of held) x.dmgMultPlayer = v; });
      }
    }
    // 11/19 08:50 クラウド kaito2 持ち主（act bot 0836〜0840：駆け下りの段の本人の討ち取り 0・1・0。本人は印へ出ると八歩内に味方の槍がいない（support 0）まま二人に寄られて退き続けた）：
    //   本人が加わる水野の手は、麓の持ち場から十六歩まで出て駆け下りる旗本を槍で受け、本人の脇を支える（刃は軽く、本人の手柄を食わない）
    F.miz.aggro = Math.max(F.miz.aggro || 0, 16); F.miz.dmgMult = Math.min(F.miz.dmgMult ?? 1, 0.55);
    // 12/27 10:25 UTC クラウド domyoji の持ち主（act bot --mobile 1012 の★★『132秒 印「後藤又兵衛」に着いても六秒なにも起きない』・1016 の POSLOG で 82〜132秒に討ち取り 1→2）：
    //   討たれない間（伊達着陣の二十四秒後まで）は、ピンを駆け下りる旗本の塊へ立て、討たれうるようになれば又兵衛本人へ移す（dateArrive・紙 docs/specs/domyoji_goto_pin_1227.md・?k1227dmpin=0 で前）
    if (!DM_PIN0 && F.gotoU?.invuln) this.gotoPinHata(rt);
    else rt.marker('goto', unitPos(F.gotoU), '後藤又兵衛', { red: true, h: 3.4 });
    // 11/19 クラウド kaito2（⑥写真 120秒の悪い所①：又兵衛が駆け下りる段なのに、目は味方の背と幟の列を向き敵が一人も映らない）：
    //   段の始めに一度だけ、本人と肩越しの目を駆け下りてくる又兵衛の方へ向ける。字は足さない（瀬の段と同じ手）
    if (rt.player?.u?.alive !== false && rt.player?.u?.pos && F.gotoU?.pos) {
      const pu = rt.player.u.pos, gp = F.gotoU.pos;
      rt.player.yaw = Math.atan2(gp.x - pu.x, gp.z - pu.z); rt.player.camYawOff = 0;
    }
    rt.after(20, () => { if (!F.gotoDown) rt.banner('奥田忠次、討死', '徳川の先手の将が、又兵衛の兵に討たれる'); });
    // 伊達勢が南から着き、鉄砲を浴びせる
    rt.after(34, () => this.dateArrive(rt));
  },
  dateArrive(rt) {
    const F = rt.flags;
    if (F.dateG) return;
    // 12/12 クラウド domyoji の持ち主（重さ：伊達着陣のコマが 150ms＝十五人と馬五頭を一コマで組んでいた）：一コマ二人ずつ組む（共通の queue・数と並びは同じ。鉄砲の和らげはそろった時に）
    const g = allyGroup(rt, { faction: 'tokugawa', name: '片倉重長の鉄砲', anchor: { x: 60, z: 90 }, facing: -Math.PI * 0.75, width: 14, aggro: 34, noRout: true, speed: 3.4, ...(DM_Q() ? { queue: (gg) => soften(gg) } : {}) },
      dress([{ type: 'samurai', n: 1, o: { name: '片倉重長', invuln: true, horse: true, hat: 'kabuto_m', haori: 0x1a1a2a } }, { type: 'gun', n: 10 }, { type: 'cavalry', n: 4 }], DATE));
    if (!DM_Q()) soften(g);
    g.order = 'move'; g.dest = { x: KOMA.x + 26, z: KOMA.z + 30 };
    g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x: KOMA.x + 26, z: KOMA.z + 30 }; gg.facing = -Math.PI * 0.8; gg.aggro = 34; gg.paceFree = false; };
    // 1/2 14:45 UTC クラウド domyoji の持ち主（せっかち bot 1430×3・1437：見える所を避けた出所が国分の陣の中で、一人が幕に掛かって出られず、組が遅れを待って
    //   183〜602秒 陣の西で move のまま立ち往生した）：行く間だけ遅れた兵を待たずに駆け足で寄せる（共通の paceFree・着いたら外す・?k0102dmkt=0 で前・台帳 1/2 14:42 の行）
    if (!/[?&]k0102dmkt=0/.test(globalThis.location?.search || '')) g.paceFree = true;
    g.focus = F.gotoU;
    F.dateG = g;
    // 11/18 04:20 クラウド kaito2（K281：200秒に本人から60m内の敵が本物8人・先手と山田の組が討たれ尽くして斬る相手が細る）：
    //   後藤の与力・古沢満興（又兵衛とともに小松山で討死・通説）の組を、頂の南の肩から二の手として駆け下ろす。陣の層＝先手・旗本・二の手
    rt.after(30, () => this.furuDown(rt));
    rt.after(58, () => this.atoDown(rt));
    sfx('taiko', 0.8);
    rt.banner('伊達勢、着陣', '片倉重長の鉄砲が、南から又兵衛を撃つ');
    rt.say('伝令', '伊達政宗殿の先手、片倉小十郎殿、着陣！', 3);
    // ここから又兵衛は討たれうる
    // 12/20 02:40 UTC クラウド domyoji の持ち主（台帳 12330 の残り・act bot 0145：討たれうるようになった又兵衛を、本人の二十m 内で五十三秒寄せた後に
    //   味方の兵が討った＝三本に一本、本人の手柄にならない）：本人でない者からの傷を一割に（四分の一では 0238 の一本でまだ味方が五十六秒後に討った・共通の takeNonPlayer・今福の守将と同じ）。
    //   百三十秒の伊達の一斉射の締めはそのまま（史実の討死は残る）・?k1220dmtp=0 で前
    rt.after(24, () => { if (!DM_PIN0 && F.gotoU?.alive && !F.gotoDown) rt.marker('goto', unitPos(F.gotoU), '後藤又兵衛', { red: true, h: 3.4 }); F.gotoU.invuln = false; F.gotoU.announced = true; if (!/[?&]k1220dmtp=0/.test(globalThis.location?.search || '')) F.gotoU.takeNonPlayer = 0.1; rt.after(6, () => { if (F.gotoU.alive) F.gotoU.announced = false; }); });
  },

  // 12/27 10:25 UTC：討たれない又兵衛の代わりに、駆け下りる旗本の塊へピン（旗本が尽きたら又兵衛へ戻す。紙 docs/specs/domyoji_goto_pin_1227.md）
  gotoPinHata(rt) {
    const F = rt.flags, hg = F.gotoG, hc = centerOf(hg), gp = unitPos(F.gotoU);
    if (DM_HE0) { rt.marker('goto', () => (gone(hg) ? gp() : hc()), () => (gone(hg) ? '後藤又兵衛' : `後藤又兵衛の旗本・${moraleWord(hg.morale)}`), { red: true, h: 3.4 }); return; }
    // 12/28 11:20 UTC（act bot 1107 の★★『125秒 旗本・崩れかけに着いても六秒なにも起きない』＝旗本の残りが無敵の又兵衛一人）：
    //   家来が尽きたら旗本でなく、又兵衛が無敵の間は下りた古沢の組へ、討たれうれば又兵衛へ（紙 docs/specs/domyoji_hata_empty_1228.md・?k1228dmhe=0 で前）
    const fc = (g) => (g && g.units ? centerOf(g) : null); let fcF = null, fcG = null;
    const pick = () => {
      if (!gone(hg) && hg.count > (F.gotoU?.alive ? 1 : 0)) return 0;
      const fz = F.furusawa; if (F.gotoU?.invuln && fz && !gone(fz) && fz.order !== 'flee' && F.g1Mk !== fz) { if (fcG !== fz) { fcG = fz; fcF = fc(fz); } return 1; }   // 先手の印がもう古沢へ移っていれば二重に立てない
      return 2;
    };
    rt.marker('goto', () => { const k = pick(); return k === 0 ? hc() : k === 1 ? fcF() : gp(); },
      () => { const k = pick(); return k === 0 ? `後藤又兵衛の旗本・${moraleWord(hg.morale)}` : k === 1 ? `古沢満興の組・${moraleWord(F.furusawa.morale)}` : '後藤又兵衛'; }, { red: true, h: 3.4 });
  },

  // 後藤の二の手（古沢満興の組）と後備えを頂から下ろす。伊達着陣の三十秒・五十八秒後、または本人の前が空いた時に早める（update）
  furuDown(rt, early) {
    const F = rt.flags;
    if (F.furusawa || F.gotoDown || F.step !== 3) return;
    // 12/12 クラウド domyoji の持ち主（重さ：古沢の組 42人を一コマで組み 41〜43ms）：古沢だけ今のコマ・残りは一コマ二人ずつ、鉄砲の和らげはそろった時に（数・並びは同じ。?k1212dm=0 で前）
    const fzQ = DM_Q(); F.furuQ = fzQ;
    // 12/19 04:20 UTC クラウド domyoji の持ち主（act bot 0407・0410 の★『兵が戦場の外に出た』『一息で飛んだ』76秒 古沢満興 (-47)→(-223)→端 (-175)）：
    //   早めた時は組を作った後に持ち場を麓へ書き換えていた。K712 で百二十m 先に生まれた組を共通の spawn_hide が端の群れへ移す時、ずれを書き換えた持ち場（麓）から測るので
    //   兵が端の外へ出て、次のコマに端へ引き戻された → 早めた時は初めから麓を持ち場にして作る（出る刻・数・刃は同じ・?k1219dm3=0 で前）
    const earlyAt = early && !/[?&]k1219dm3=0/.test(globalThis.location?.search || '');
    const fz = (fzQ ? (g) => g : (g) => soften(g, 0.7))(enemyGroup(rt, { faction: 'toyotomi', name: '古沢満興の組', anchor: earlyAt ? { ...FOOT } : { x: KOMA.x + 6, z: KOMA.z + 14 }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, order: 'attack', seekRange: 70, aggro: 14, width: 14, noRout: true, formation: 'yari', dmgMult: 0.62, defMult: 1.8, speed: 2.8, ...(fzQ ? { queue: 'rest', onFull: (gg) => { soften(gg, 0.7); F.furuFull = 1; } } : {}) },
      dress([{ type: 'samurai', n: 1, o: { name: '古沢満興' } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 34 }, { type: 'gun', n: 3 }], GOTO)));   // 11/18 05:30 K281：200秒 60m内の敵 30→40人へ（24→34・侍3→4）
    F.furusawa = fz;
    // 12/12 21:30 UTC クラウド domyoji の持ち主（台帳 10465・K582：1910 の3本に1本、127〜136秒に古沢の組に背・囲・退で九秒 100→0）：
    //   古沢の組の本人への刃だけ六割に（味方への刃・数・固さ・囲む上限は同じ。駆け下りの段の旗本・先手の四割半と同じ手。?k1212dm13=0 で前）
    if (!/[?&]k1212dm13=0/.test(globalThis.location?.search || '')) fz.dmgMultPlayer = 0.6 * (fz.dmgMult ?? 1);
    if (early && !earlyAt) fz.anchor = { ...FOOT };   // 本人の前が空いて早めた時は東の麓まで下りて寄せ手に当たる
    rt.army.play('eshout', { x: KOMA.x + 6, z: KOMA.z + 14 }, 1.4);
    rt.say('足軽', '山の南の肩から、後藤の二の手が下りてくるぞ！', 3);
    F.furuT = rt.t;
  },
  // 11/18 05:10 クラウド kaito2（K281：200秒に60m内の敵が30〜36人で揺れる・二の手も味方百人に削られる）：
    //   又兵衛の二千八百の後ろ備えを、二の手の三十秒後に頂の北の肩から下ろす（先手・旗本・二の手・後備えの四層）
  atoDown(rt) {
    const F = rt.flags;
    if (F.atozonae || F.gotoDown || F.step !== 3) return;
    // 12/12 クラウド domyoji の持ち主（重さ・引っかかりゼロ）：駆け下りの段の途中に後備え二十二人を一コマで組んでいた。古沢と同じく一コマ二人ずつ・鉄砲の和らげはそろった時に（数・並びは同じ。?k1212dm=0 で前）
    const azQ = DM_Q();
    const az = (azQ ? (g) => g : (g) => soften(g, 0.7))(enemyGroup(rt, { faction: 'toyotomi', name: '後藤勢の後備え', anchor: { x: KOMA.x + 4, z: KOMA.z - 12 }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, order: 'attack', seekRange: 70, aggro: 14, width: 14, noRout: true, formation: 'yari', dmgMult: 0.6, defMult: 1.6, speed: 2.8, ...(azQ ? { queue: (gg) => { soften(gg, 0.7); F.atoFull = 1; } } : {}) },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 2 }], GOTO)));
    if (!azQ) F.atoFull = 1;
    F.atozonae = az;
    // 11/18 22:40 クラウド kaito2（描かずの照らし：駆け下りの段の 150〜220秒、後備えは頂から下りても前の徳川の兵と斬り合い、本人の十歩内の敵は二〜五人のまま七十秒）：
    //   後備えは又兵衛の旗の下で槍を振る寄せ手の頭（本人）を目当てに下りる（途中の徳川の兵とは行き合えば斬り合う）
    az.focus = rt.player.u;
    rt.army.play('eshout', { x: KOMA.x + 4, z: KOMA.z - 12 }, 1.2);
  },

  // 又兵衛が倒れ、小松山の後藤勢が崩れる
  gotoFell(rt, how) {
    const F = rt.flags;
    if (F.gotoDown) return;
    F.gotoDown = true;
    rt.unmark('goto'); rt.unmark('g1');
    rt.banner('後藤又兵衛、討死', how);
    rt.say('足軽', '又兵衛が倒れたぞ！　後藤勢が崩れる！', 3);
    meibamen(rt, 'goto_fell', { side: 'ally' });   // 11/21 K494：名場面の合図（法螺・太鼓・鬨・曲を山場へ。台詞は上の一言だけ）
    // 11/21 K494 名場面：又兵衛は後詰が来ないまま討たれた。真田・毛利が着いたのはその後（通説）
    rt.after(3.5, () => rt.say('', '――霧に迷った真田・毛利の後詰は、ついに間に合わなかった', 4.5));
    for (const g of [F.g1, F.gotoG, F.yamada, F.furusawa, F.atozonae]) if (!gone(g)) { g.noRout = false; g.morale = Math.min(g.morale, 12); }
    // 11/18 07:35 クラウド kaito2（act bot：283秒に倒れた・瀬の段に入っても後藤勢の後備え・古沢の組が侍の頭を残して本人を追い、手負いの本人を囲んだ）：
    //   又兵衛が討たれた後藤勢は崩れて石川の西へ退いた（通説）。討死の六秒後に残る組を背を向けさせ、西へ退かせる（崩れの見えを残す）
    // 11/19 04:40 クラウド kaito2 持ち主：noFake で頂の軽い後藤の兵（gotoDA）は本人が近づくと本物の備（depth_real.js）に替わる。
    //   又兵衛が討たれた後もその備だけ頂に残って構えていたので、後藤の組と一緒に西へ退かせ、新しく立てもしない
    const gotoReal = () => { const out = []; if (F.gotoDA) { F.gotoDA.rout?.(); for (const [e, r] of rt.flags._dReal?.m || []) if (e && e.g === F.gotoDA && r && !gone(r)) out.push(r); } return out; };
    rt.after(6, () => { for (const g of [F.g1, F.gotoG, F.yamada, F.furusawa, F.atozonae, ...gotoReal()]) if (!gone(g)) {
      if (rt.army.duel && g.units.includes(rt.army.duel.foe)) rt.army.duelEnd(false, '');
      g.routed = true; g.order = 'flee'; g.morale = 0; g.noRout = false; g.focus = null; g.fleeDir = { x: -1, z: 0 }; dropArms(rt, g);
      // 11/19 06:30 クラウド kaito2 持ち主（POSLOG：瀬の段の始め、本人は小松山の東 x64〜68 から瀬まで百十歩を四十〜五十秒歩き、その間の討ち取り0〜1。
      //   同じ道を崩れた後藤勢が走る速さ（u.run）で西へ逃げ、追い付けなかった）：K306 の「追撃」の段＝山を下りて逃げる後藤勢の足を七割半に落とし、瀬へ向かう道で追い討てる様にする
      for (const u of g.units) if (u.alive && !u.name && !u.mounted && !u._slowRun) { u._slowRun = true; u.run *= 0.75; }
    }
    });
    // 12/27 20:30 UTC クラウド domyoji の持ち主（act bot --mobile POSLOG 2012 二本：又兵衛の討死から瀬の段まで印が一つも無く、本人は小松山の東 (71,-24) で敵0・
    //   印0のまま立ち、追撃の段〔K306〕の行き先が画面に無かった）：崩れて西（瀬の方）へ逃げる後藤勢の一番大きな組にピンを立て、瀬の段の始めに外す（討死のその場で立てる。六秒後の崩しの後では瀬の段まで三秒しか出ず POSLOG 2024 で見えたのは一本に一度）
    //   （字は名だけ・任務の札と済の印は足さない・数と刃は同じ・?k1227dmch=0 で前）
    if (!/[?&]k1227dmch=0/.test(globalThis.location?.search || '') && F.step < 4) {
      const gcOff = /[?&]k1228gc=0/.test(globalThis.location?.search || '');
      const live = (g) => (g && g.units ? (gcOff ? g.units.filter((u) => u.alive).length : g.count) : 0);   // 12/28：連れ去られた者は数えない（?k1228gc=0 で前）
      const cg = [F.gotoG, F.furusawa, F.atozonae, F.yamada, F.g1].sort((a, b) => live(b) - live(a))[0];
      if (live(cg) > 0) rt.marker('chase', () => (live(cg) > 0 ? centerOf(cg)() : null), () => (live(cg) > 0 ? '崩れる後藤勢' : ''), { red: true });
    }
    rt.award((t) => { t.side.push('小松山を取った'); }, '小松山を取った');
    rt.after(9, () => this.susukida(rt));
  },

  // ③ 遅れて着いた薄田兼相・明石全登が石川を渡る
  susukida(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.stepT = rt.t;
    rt.unmark('chase');
    rt.setPhase('river');
    sfx('taiko', 1);
    rt.banner('薄田兼相・明石全登、着陣', '霧で道を誤り、又兵衛に遅れて着いた');
    rt.say('水野勝成', '石川の向こうに新手じゃ！　瀬を渡らせるな。川べりで止めよ！', 4);
    rt.obj('main', HI(rt) ? '瀬を渡ってくる薄田兼相の隊を止めよ' : '石川の瀬を渡ってくる薄田兼相の隊を止めよ', 'main');
    rt.obj('stay', '川を渡って追うな。東の岸に留まれ', 'order');
    F.strayed = false;
    // 11/19 クラウド kaito2（⑥写真 300秒の悪い所②：瀬の段なのに肩越しの目が小松山の斜面を向いたまま、薄田がどこから来るか画面に無い）：
    //   段の始めに一度だけ、本人と肩越しの目を石川の向こう（薄田の隊が寄せて来る西）へ向ける。字は足さない（田野の見届けと同じ手）
    if (rt.player?.u?.alive !== false && rt.player?.u?.pos) {
      const pu = rt.player.u.pos;
      rt.player.yaw = Math.atan2(-96 - pu.x, 10 - pu.z); rt.player.camYawOff = 0;
    }
    const go = (g, x, z) => { g.order = 'move'; g.dest = { x, z }; g.speed = 2.6; g.formation = 'yari'; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; gg.aggro = 11; gg.facing = -Math.PI / 2; }; };
    // 11/18 03:10 クラウド kaito2（act bot：本多の手が 306〜326秒 (-18,-19) で move のまま止まる）：持ち場 (-26,-20) は陣幕の西の布（x -19）から7m で、
    //   組の横幅（±7m）の東の端の兵が幕に当たっていた。持ち場を幕から離し、瀬の北の岸 (-30,-12) にする
    go(F.miz, FORD.x + 16, FORD.z); go(F.honda, FORD.x + 14, FORD.z - 18); go(F.matsu, FORD.x + 20, FORD.z + 26);
    // 11/18 23:40 クラウド kaito2（描かずの照らし：瀬・東岸の段の本人の十歩内に味方が平均十六人・敵は四人。⑥写真 300秒で本人が味方の黒い具足の塊に埋もれ、敵が一人も映らない）：
    //   本多（北の岸）・松平（南の岸）の手は持ち場から寄せる間合いを 11→6 に詰め、瀬の真ん中へ寄る薄田の隊は本人と水野の手で受ける（両の岸は持ち場を守る）
    for (const g of [F.honda, F.matsu]) { const oa = g.onArrive; g.onArrive = (gg) => { oa(gg); gg.aggro = 6; }; }
    // 11/19 03:25 クラウド kaito2（act bot 351・371秒：東岸の段、水野の手（十一人）が瀬の持ち場 (-26,4) で、瀬を渡ってきた真田の足軽を二十五歩内に見ながら二十秒ずつ立つ）：
    //   瀬の真ん中の水野の手は渡ってくる敵へ二十歩まで出て槍を合わせる（刃は軽く、本人の手柄を食わない）
    { const oa = F.miz.onArrive; F.miz.onArrive = (gg) => { oa(gg); gg.aggro = 20; gg.dmgMult = Math.min(gg.dmgMult ?? 1, 0.5); }; }
    // 11/18 23:45 クラウド kaito2（描かずの照らし：250秒前後、松平の手が南の岸の持ち場へ真っすぐ歩く道で本人の横を通り、本人の十歩内に松平の兵が二十一人）：
    //   松平の手は南へ開いてから西へ回る（瀬へ向かう本人の道と分ける）
    { const mc = F.matsu.center();
      if (mc && mc.z < FORD.z + 22) { const arrive = F.matsu.onArrive, fin = F.matsu.dest, wz = FORD.z + 30;
        F.matsu.dest = { x: mc.x, z: wz }; F.matsu.onArrive = (gg) => { if (gg.order !== 'move') return; gg.dest = fin; gg.onArrive = arrive; }; } }
    // 11/18 08:20 クラウド kaito2：後続の組も瀬の東の岸へ（川を渡って薄田を追わない）
    (F.reG || []).forEach((g, i) => { if (!gone(g)) this.toFord(g, i); });
    // 12/05 05:20 クラウド kaito2 持ち主（act bot 3回に2回、瀬・東岸の段の 221〜316秒、行軍の列（march_open.js の飾りの十八人）が
    //   小松山の東 (37,0)(54,-9) の着いた所に attack のまま百秒立ち、味方は皆 瀬へ下りたのに一組だけ山の向こうに取り残されていた）：
    //   段の始めに列も小松山の南を回って東岸の後ろ（瀬から三十二m 東・本多と松平の間）へ下ろし、西を向いて槍を揃えて待たせる（飾りのまま・狙われず斬り合わない）
    { const mg = F.marchG;
      if (mg && mg.units?.some((u) => u.alive && !u.gone)) {
        const stop = [FORD.x + 36, FORD.z + 22];   // 12/05 18:15 持ち主（17:30 の act bot：東岸の旗へ行く本人が (-22,20) で列の西の端と水野の鉄砲組の間に八秒挟まった）：列は松平の後ろ (-8,28) で待たせ、本人の道を空ける
        mg._marchDone = true; mg.ai = false; mg.hidden = false; mg.focus = null; mg.roadColumn = true; mg.formation = 'column'; mg.speed = 3.2;
        mg.path = [[KOMA.x + 8, KOMA.z + 34], stop]; mg.pathIdx = 0; mg.order = 'path';
        for (const u of mg.units) { u.target = null; u.moveTo = null; }
        mg.onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.yariRanks = 3; q.facing = -Math.PI / 2; q.anchor = { x: stop[0], z: stop[1] }; };
      } }
    // 11/18 クラウド kaito2（act bot：本多忠政の手が (-13,-20) で 261〜321秒 move のまま動かない）：
    //   小松山の頂の西の陣幕（x -19〜-7・z -25〜-17）が、麓から瀬へ向かう本多の真っすぐの道を塞いでいた。幕の南を回らせる
    //   幕の口は南（+z）と北の x -16〜-10。組の横幅（±7m）が幕に掛からないよう、幕の南 13m を東から西へ回らせる
    const hc = F.honda.center(), JX = KOMA.x - 17, JZ = KOMA.z - 3;
    let via = null;
    if (hc && Math.abs(hc.x - JX) < 7.5 && Math.abs(hc.z - JZ) < 5.5) via = [[JX, JZ + 13], [JX - 8, JZ + 13]];
    else if (hc && hc.x > JX - 6 && hc.z < JZ + 6) via = [[JX + 16, JZ + 13], [JX - 8, JZ + 13]];
    if (via) {
      const arrive = F.honda.onArrive, fin = F.honda.dest;
      const step = (i) => { F.honda.dest = { x: via[i][0], z: via[i][1] }; F.honda.onArrive = (gg) => { if (gg.order !== 'move') return; if (i + 1 < via.length) step(i + 1); else { gg.dest = fin; gg.onArrive = arrive; } }; };
      step(0);
    }
    const s = soften(enemyGroup(rt, { faction: 'toyotomi', name: '薄田兼相の隊', anchor: { x: -96, z: 10 }, facing: Math.PI / 2, order: 'attack', seekRange: 90, aggro: 12, width: 14, morale: 90, noRout: true, fleeDir: { x: -1, z: 0 }, dmgMult: 0.56, speed: 2.6, ...(DM_Q() ? { queue: 'rest' } : {}) },   // 11/19 07:20 クラウド kaito2（act bot 5回に2回『無傷で二十人』・瀬の段で討9 受けた傷0）：打ち返し 0.46→0.56
      dress([{ type: 'busho', n: 1, o: { name: '薄田兼相', horse: true, invuln: true, hat: 'kabuto_m', haori: 0x4a2a1a } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 18 }], TOYO)));   // 11/17 物差し③：瀬へ寄せる塊を太く（14→22人）
    s.units[0].dmg *= 0.5;
    F.susuU = s.units[0];
    // 12/12 クラウド domyoji の持ち主（重さ・描かずの通しで 161秒の段の替わりに一コマ 163ms＝薄田22・明石17・水野の鉄砲10 の本物の兵と後ろの束 210 を同じコマで作っていた）：
    //   薄田の隊だけ今のコマで立て、明石の隊・後ろの束・水野の鉄砲組は〇・一五秒ずつずらして別のコマで立てる（数・並び・立つ所は同じ）。?k1212dm=0 で前
    const DM_SPLIT = DM_Q();
    const later = (k, fn) => { if (DM_SPLIT) rt.after(0.15 * k, () => { if (F.step === 4) fn(); }); else fn(); };
    F.w4 = [s];
    later(1, () => {
    const a = soften(enemyGroup(rt, { faction: 'toyotomi', name: '明石全登の隊', anchor: { x: -100, z: -34 }, ...(DM_CK() ? { capKeep: 17 } : {}), facing: Math.PI / 2, order: 'attack', seekRange: 90, aggro: 12, width: 14, morale: 80, fleeDir: { x: -1, z: 0 }, dmgMult: 0.36, speed: 2.4, ...(DM_SPLIT ? { queue: (gg) => soften(gg) } : {}) },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 13 }, { type: 'gun', n: 2 }], TOYO)));   // 11/17 物差し③：12→17人
    F.w4.push(a);
    // 1/2 08:30 UTC クラウド domyoji の持ち主（中学生 bot 0819×3・0814：瀬の段の始めの本人は又兵衛の駆け下りを受けた小松山の東 x 53〜109 に居て、瀬まで百〜百五十m。
    //   薄田・明石は瀬の手前の味方で止まり、本人が歩いて着くまで独り 49〜80秒）：本人が瀬から七十m より遠い時だけ、明石の隊は瀬を越えて本人へ押し出す
    //   （明石全登は道明寺の辺りまで押した）。本人の二十m 内に来たか、本人が瀬の六十m 内に来たら常の寄せに戻す。出る所・数・刃は同じ（K712）・?k0102dmak=0 で前。紙 docs/specs/domyoji_akashi_0102.md
    // 1/2 09:45 UTC 同じ持ち主：中学生 bot 三本ずつ（0918）＝入れた側 独り最長 60・69・43／外した側 53・25・33。08:35〜08:53 と合わせ七本ずつ平均 56／52秒＝効かないので既定で外す（?k0102dmak=1 で入る）
    if (/[?&]k0102dmak=1(&|$)/.test(globalThis.location?.search || '')) {
      const P = rt.player?.u;
      if (P && P.alive !== false && P.pos && Math.hypot(P.pos.x - FORD.x, P.pos.z - FORD.z) > 70) { a.focus = P; a.focusOnly = true; a.defMultNpc = 8; F.akPush = a; F.akPushT = 0; }   // 押し出す間は瀬の味方の刃に固く（道で溶けない・本人の刃は同じ）
    }
    // 二つの隊の後ろに、遅れて着いた豊臣勢の本隊が続く（軽い作り）：瀬へ寄せる波をまとまった数に見せる
    rt.marker('akashi', centerOf(a), () => `明石全登の隊・${moraleWord(a.morale)}`, { red: true, group: a });
    later(2, () => KIT.backOf(rt, a, { flag: 'toyotomi', armor: TOYO.armor, kind: 'mixed', w: 16, depth: 10, count: 90, seed: 65 }));
    });
    later(4, () => KIT.backOf(rt, s, { flag: 'toyotomi', armor: TOYO.armor, kind: 'spear', w: 18, depth: 12, count: 120, seed: 64 }));
    rt.marker('susu', centerOf(s), () => `薄田兼相の隊・${moraleWord(s.morale)}`, { red: true, group: s });
    rt.after(25, () => { for (const u of s.units) if (u.type === 'busho') u.invuln = false; });
    rt.after(40, () => { if (!F.susuCall && !F.susuDuelOn) s.noRout = false; });   // 呼んで名乗る間は崩さない（外すのは namedDuel の drop）
    // 水野の鉄砲組：東岸に並び、薄田の隊が瀬を渡りきる前に一斉に放つ（勝ち筋：川の中で足の止まった所を撃つ）
    later(2, () => {
    F.mizGun = allyGroup(rt, { faction: 'tokugawa', name: '水野の鉄砲組', anchor: { x: FORD.x + 10, z: FORD.z + 8 }, facing: -Math.PI / 2, width: 12, aggro: 30, noRout: true, formation: 'line', order: 'hold', ...(DM_SPLIT ? { queue: true } : {}) },
      dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 9 }], MIZ));
    });
    F.vol = { guns: () => [F.mizGun], foe: () => s, r: 26, max: 60, hit: 40, who: '水野勝成',
      wait: '瀬は一つじゃ。鉄砲組、薄田が川の中で足を取られるまで待て', line: '川の中じゃ！　鉄砲組、放てぇっ！', sub: '薄田の隊が瀬の中で乱れる',
      then: (rt) => rt.say('水野勝成', '乱れた！　岸へ上がる所を、槍で叩き落とせ！', 3) };
  },

  // ④ 誉田に真田・毛利。石川を挟んでにらみ合い、豊臣勢は大坂へ退く
  lateArrive(rt) {
    const F = rt.flags;
    if (F.step >= 5) return;
    F.step = 5; F.stepT = rt.t;
    rt.setPhase('late');
    rt.unmark('susu'); rt.unmark('akashi');
    for (const g of F.w4) if (!gone(g)) { g.noRout = false; g.morale = 0; }
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '道明寺の瀬を守った', pts: 20 }; }, '石川の瀬を守った');
    for (const m of F.late) m.visible = true;
    // 11/18 17:45 クラウド kaito2（本物らしさ・K285：noFake で誉田の遠景の大軍は空の入れ物になり、「赤備えの旗が石川の向こうに並ぶ」の見せ場に兵が一人も立っていなかった）：
    //   誉田に真田信繁の本物の備（赤備えの騎馬と槍）を立てる。渡っては来ない（伊達と当たった後、陣を固めた・通説）。本物の兵の総数が二百未満の時だけ
    if (!F.sanaH && rt.army.units.reduce((n, u) => n + (u.alive && !u.isStruct ? 1 : 0), 0) < 200) {
      F.sanaH = enemyGroup(rt, { faction: 'toyotomi', name: '真田信繁の備', anchor: { x: HONDA.x + 22, z: HONDA.z - 30 }, facing: Math.PI / 2, order: 'hold', aggro: 0, width: 16, morale: 100, noRout: true, formation: 'line', fleeDir: { x: -1, z: 0 },
        // 12/12 04:55 クラウド domyoji の持ち主（重さ・描かずの引っかかり測り：この備の十九人を一コマで組み 316秒のコマ 96ms）：信繁だけ今のコマ、残りは一コマ二人ずつ（数・並び・立つ所は同じ。?k1212dm=0 で前）
        ...(DM_Q() ? { queue: 'rest', onFull: (gg) => { for (const u of gg.units) u.invuln = true; } } : {}),
        // 12/25 00:20 UTC クラウド domyoji の持ち主（台帳 14909 の③：12/21 の本物の兵の上限百五十〔K1270〕で、誉田の見せ場の『真田信繁の備』は信繁と名の無い兵二人だけの筈＝赤備えの騎馬の並びが立たない）：
        //   書いた人数まで本物で出す（共通の capKeep・一度きり。queue 'rest' は信繁だけを先に立てる呼びがあるので capKeepWait を付ける。渡らず・討てず・数と並びは前のまま・?k1225dms=0 で前）
        ...(/[?&]k1225dms=0/.test(globalThis.location?.search || '') ? {} : { capKeep: 22, capKeepWait: true }) },
        dress([{ type: 'busho', n: 1, o: { name: '真田信繁', horse: true, invuln: true, hat: 'kabuto', haori: 0x8e1f16, flagScale: 1.3 } }, { type: 'cavalry', n: 6 }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 14 }], SANADA));
      for (const u of F.sanaH.units) u.invuln = true;
      F.sanaH.stay = true; F.sanaH._home = { ...F.sanaH.anchor };
      // 12/19 03:20 UTC クラウド domyoji の持ち主（act bot 0306 の★★：328秒 本人が東岸 (-41,-9) で『真田信繁の備』の侍の一太刀 60 で倒れた。
      //   POSLOG と罠で見ると、渡らないはずの無敵の備〔invuln〕が共通の寄せ（lethal_story の chaseTick・all_out の sendFront が stay を外す・army_relief の send・ally_charge・lull_push）に
      //   引かれて石川を渡り、信繁ごと本人へ寄せていた＝討てない敵に斬られる）：共通の寄せに取られない印を付ける（陣を固めたまま・数と刃は同じ・?k1219dm=0 で前）
      if (!(globalThis.window?.__apx?.k1219dm === 0 || /[?&]k1219dm=0/.test(globalThis.location?.search || ''))) Object.assign(F.sanaH, { histStay: true, stayFirm: true, noRescue: true });
      // 01/02 08:15 UTC クラウド domyoji の持ち主（act bot --mobile 描かず THREE_LOCAL speed4 の四本 0754・0759・0801・0802 のうち二本で、本人の受けた傷の一番が
      //   この討てない備〔invuln〕＝401・461〔騎馬の踏みを含む〕。12/19 の『討てない敵に斬られる』と同じ不公平が、終の逆寄せで本人が誉田の辺りへ寄った時に残っていた）：
      //   この備の本人への刃・踏みを0にする（army_combat の strike・army_think の踏み・弾が読む g.dmgMultPlayer の一か所。味方への刃・数・並び・討てぬのは同じ・?k0102dmsh=0 で前）
      if (!/[?&]k0102dmsh=0/.test(globalThis.location?.search || '')) F.sanaH.dmgMultPlayer = 0;
    }
    sfx('taiko', 0.9); rt.after(0.5, () => sfx('horagai', 0.8));
    rt.player.cine = { x: HONDA.x, z: HONDA.z, t: 3.5 };
    rt.banner('真田・毛利勢、誉田に着く', '赤備えの旗が、石川の向こうに並ぶ');
    rt.say('足軽', '川の向こうに赤い旗が……！　真田じゃ！', 3);
    rt.say('水野勝成', '渡るな！　伊達勢が誉田で当たっておる。我らはこの岸を固めよ', 4);
    rt.obj('hold', HI(rt) ? '石川の東岸の旗を守り、味方が退くまで敵を討て' : '石川の東岸の旗の前で、豊臣勢が退くまで敵を討て', 'main');
    // 12/05 19:40 クラウド domyoji 持ち主（⑥写真 280秒の悪い所③・POSLOG：東岸の段は印が一つも無く、行き先のピンが共通の「近い敵の群れ」へ流れて
    //   本人の向きと逆の端に出た・act bot「ピンへ歩けた 10/38」）：任務の札が言う東岸の旗（bot の行き先と同じ FORD+8）に印を立てる。着けば輪の内（八歩）で消える
    rt.marker('hold', { x: FORD.x + 8, z: FORD.z }, '東岸の旗', { guideRadius: 8 });
    // 11/19 03:40 クラウド kaito2（act bot：瀬の段が薄田との一騎打ちで刻限まで延びた回は戦が 423秒＝七分を越える）：
    //   瀬が長引いた回は東岸の段を六十秒から縮める（信繁の「関東勢百万と候え」の台詞が言い終わる五十四秒は残す）
    F.holdEnd = rt.t + Math.max(54, Math.min(60, 416 - rt.t));
    // 11/19 08:20 クラウド kaito2 持ち主（act bot 336秒：東岸の段、水野の手（七人）が (-24,0) で構えのまま、二十〜二十五歩の敵を前に二十秒立つ）：
    //   東岸を固める水野の手は、岸へ寄る敵へ二十六歩まで出て槍を合わせる（刃は軽いまま）
    { const up = (gg) => { gg.aggro = Math.max(gg.aggro || 0, 26); }; up(F.miz); const oa = F.miz.onArrive; if (oa) F.miz.onArrive = (gg) => { oa(gg); up(gg); }; }
    // 真田の鉄砲が川向こうから撃ちかけてくる（渡っては来ない）
    // 11/18 09:45 クラウド kaito2（act bot「無傷で二十人」・東岸の旗は x−32 で、川向こう x−78 の鉄砲の三十歩は届かなかった）：
    //   真田の鉄砲は西の岸の際から東岸の旗まで届かせる（四十八歩・弾の重さは 0.4 のまま）
    // 12/12 クラウド domyoji の持ち主（重さ：東岸の段の替わりのコマ 58〜89ms＝真田の備と真田の鉄砲 14人を同じコマで組む）：
    //   真田の鉄砲は一コマ二人ずつ組み、そろった時に弾の和らげと四十八歩を付ける（数・並び・強さは同じ。?k1212dm=0 で前）
    const sgFix = (gg) => { soften(gg); for (const u of gg.units) if (u.type === 'gun') u.range = 48; return gg; };
    const sgQ = DM_Q();
    const g = (sgQ ? (gg) => gg : sgFix)(enemyGroup(rt, { faction: 'toyotomi', name: '真田の鉄砲', anchor: { x: -78, z: 20 }, facing: Math.PI / 2, order: 'hold', aggro: 26, width: 12, morale: 90, noRout: true, fleeDir: { x: -1, z: 0.3 }, dmgMult: 0.4, ...(sgQ ? { queue: sgFix } : {}) },
      dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 5 }, { type: 'ashigaru', n: 8 }], SANADA)));   // 11/17 物差し③：11→14人
    F.sanaG = g;
    // 11/18 物差し⑥（写真：東岸の60秒、敵が川向こうに立つだけで斬る相手がいない）：
    //   真田の足軽の一手が鉄砲の煙にまぎれて瀬を渡り、東岸の旗へ槍を入れてくる（小競り合い。崩れれば西へ退く）
    // 12/05 クラウド kaito2 持ち主（act bot 3回に2回、東岸の段の本人の討ち取り0・POSLOG：K712 で真田の足軽は本人の百二十m 先 x−146〜−151 に立ち、
    //   八秒待ってから歩くので瀬へ着くのが段の終わり（五十秒）だった）：段の始まりにすぐ立て、駆け足（2.4→3.2）で寄せる。百二十m 先から歩く決まり（K712）はそのまま
    rt.after(0.5, () => {
      if (F.ending) return;
      // 11/18 09:30 クラウド kaito2（POSLOG：x−88 に生まれ、瀬の西で水野勝成と後続に当たって止まり、本人の二十歩内に来ないまま六十秒が終わる）：
      //   瀬の西の岸 x−64 から渡らせ、本人の十二歩内に来るまでは本人だけを狙う（focusOnly）
      const pre = F.sanaRPre && !gone(F.sanaRPre) ? F.sanaRPre : null;
      const r = pre || this.sanaRMake(rt);
      if (pre) { r._k712Walk = false; r.onArrive = null; for (const u of r.units) if (u._preNT) { u.noTarget = false; u._preNT = false; } }
      r.order = 'attack'; r.seekRange = 60; r.aggro = 14; r.speed = 3.2;
      r.dest = { x: FORD.x + 12, z: FORD.z };
      r.focus = rt.player.u;   // 11/18 歯ごたえ（act bot『無傷で30人』）：渡ってくる足軽は本人の槍先を狙う
      r.focusOnly = true;
      // 12/12 12:55 UTC クラウド domyoji の持ち主（act bot 描かず 6本に1本、東岸の段 350〜362秒に倒れた：本人だけを狙う真田の足軽に囲まれ、一太刀 42 を十一秒で二つ受けて 100→5）：
      //   本人だけを狙う間の真田の足軽の本人への刃は、遠くの備（12/05）と同じく軽く（刃 0.7 の半分・味方への刃と数は同じ・?k1212dm4=0 で前）
      if (!/[?&]k1212dm4=0/.test(globalThis.location?.search || '')) r.dmgMultPlayer = Math.min(r.dmgMultPlayer ?? 1, 0.5 * (r.dmgMult ?? 1));
      // 12/25 00:00 UTC クラウド domyoji の持ち主（act bot 2316：capKeep で十三人そろった真田の足軽が、東岸 (-41,6) で九秒のうちに水野の手と後続に討ち尽くされ本人の討0）：
      //   東岸の段の真田の足軽は、本人でない兵の刃に三倍固く（共通の defMultNpc・本人の刃と数と寄せ方は同じ・?k1225dmr=0 で前）
      if (!/[?&]k1225dmr=0/.test(globalThis.location?.search || '')) r.defMultNpc = Math.max(r.defMultNpc || 1, 3);
      F.sanaR = r;
    });
    rt.after(22, () => {
      rt.army.play('eshout', { x: HONDA.x, z: HONDA.z }, 1.2);
      rt.banner('誉田の戦い', '伊達勢と真田勢がぶつかり、押し戻される');
      rt.say('伝令', '伊達勢が押し戻され申した！　真田は追わず、陣を固めておりまする', 4);
    });
    rt.after(44, () => {
      rt.say('', '――日が傾くころ、大坂城から退けの下知が届いた。真田信繁は殿（しんがり）となって、兵をまとめて退いたという', 5.5);
      rt.after(5.5, () => rt.say('真田信繁', '関東勢百万と候え、男は一人もなく候', 4));
    });
  },

  // 渡ってくる真田の足軽の一手（東岸の段）。11/18 09:30（POSLOG：x−88 に生まれ本人の二十歩内に来ないまま六十秒が終わる）：瀬の西の岸 x−64 から渡らせる。
  //   11/19 07:20 刃 0.5→0.62。11/21 04:30 クラウド kaito2 持ち主（act bot 5回：東岸の段で本人は無傷のまま9〜13人を討ち、受けた傷は侍か騎馬だけ）：
  //   渡ってくる赤備えの一手に侍を三人（数は十二のまま）・刃 0.62→0.7
  sanaRMake(rt, o = {}) {
    return soften(enemyGroup(rt, { faction: 'toyotomi', name: '真田の足軽', anchor: { x: -64, z: FORD.z }, ...(DM_CK() ? { capKeep: 12 } : {}), facing: Math.PI / 2, order: 'attack', seekRange: 60, aggro: 14, width: 10, morale: 70, fleeDir: { x: -1, z: 0.2 }, dmgMult: 0.7, speed: 3.2, ...o },
      dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 9 }], SANADA)));
  },
  // 瀬の段の終わり近くに、真田の足軽を百二十m 先から誉田の口（川向こう x−96）まで歩かせて待たせる（手は出さず、誰の的にもならない）
  sanaRPrep(rt) {
    const F = rt.flags;
    F.sanaRPre = true;
    // 12/25 03:15 UTC クラウド domyoji の持ち主（act bot --mobile POSLOG 0306：東岸の段の真田の足軽が二人だけ (-134,-28) に立ち、本人の前に敵が来ず段の討0〜1）：
    //   queue 'rest' は名のある将だけを先に立てる呼び（名の無い兵が零）を先にするので、共通の capKeep 12 がそこで使い切られ、後の十二人は上限で二人に削られた。
    //   信繁の備（?k1225dms）と同じく capKeepWait を付けて、名の無い兵を出す呼びまで残す（数・並び・寄せ方は前のまま・?k1225dmw=0 で前）
    const g = this.sanaRMake(rt, { anchor: { x: -96, z: FORD.z + 4 }, seekRange: 0, aggro: 0, speed: 2.6, queue: 'rest', ...(/[?&]k1225dmw=0/.test(globalThis.location?.search || '') ? {} : { capKeepWait: true }) });
    F.sanaRPre = g;
    const nt = () => { for (const u of g.units) if (!u.noTarget && !u._preNT && F.step < 5) { u.noTarget = true; u._preNT = true; } };
    nt(); rt.after(1, nt); rt.after(4, nt);
    // 行軍（K712）が解けたら、東岸の段までは誉田の口で構えて待つ（attack のままだと本人が瀬の段で七十m 内に来た時に先に渡り出した）
    const home = { x: -96, z: FORD.z + 4 };
    const keep = () => { if (F.step >= 5 || gone(g)) return; if (!g._k712Walk && g.order !== 'hold') { g.order = 'hold'; g.dest = null; g.anchor = home; g.aggro = 0; g.facing = Math.PI / 2; } rt.after(1, keep); };
    rt.after(1, keep);
  },
  // 12/05 08:20 の散らしを関数に。12/05 18:20 持ち主（⑥写真 280秒 owner1205_1750_280s：瀬の段、本人のすぐ前に馬上の味方が四騎並び、
  //   瀬を渡ってくる薄田の隊が馬の背に隠れた）：四歩内の外へ歩かせるのに加え、カメラの前の扇（八m 内・左右三十五度）の馬上の味方は横へ寄せる
  clearHorses(rt, dt, p) {
    if (!rt.player.u.alive) return;
    const yw = (rt.player.yaw || 0) + (rt.player.camYawOff || 0), fx = Math.sin(yw), fz = Math.cos(yw);
    // 12/12 クラウド domyoji 持ち主（重さ・全アカウント最優先）：毎コマ全部の兵（数百）を回さず、一秒ごとに味方の馬上の者だけを拾い直して回す
    const F0 = rt.flags;
    if (!F0.hrs || (F0.hrsT = (F0.hrsT || 0) - dt) <= 0) {
      F0.hrsT = 1; const hs = F0.hrs || (F0.hrs = []); hs.length = 0;
      for (const u of rt.army.units) if (u.team === 0 && u.alive && (u.horse || u.mounted) && u !== rt.player.u) hs.push(u);
    }
    for (const u of F0.hrs) {
      if (!u.alive || u.atk) continue;
      const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d < 4) {
        const k = Math.min(4 - d, 3 * dt) / (d || 1);
        u.pos.x += (d ? dx : 1) * k; u.pos.z += (d ? dz : 0) * k;
        continue;
      }
      if (d >= 8) continue;
      const along = dx * fx + dz * fz, side = dx * fz - dz * fx;
      if (along <= 0 || Math.abs(side) > along * 0.7) continue;
      const sg = side >= 0 ? 1 : -1, m = 2 * dt;
      u.pos.x += fz * sg * m; u.pos.z -= fx * sg * m;
    }
    const F = rt.flags;
    if ((F.fhT = (F.fhT || 0) - dt) <= 0) {
      F.fhT = 1;
      for (const o of rt.army.fallenHorses || []) if (o.fadeAt == null && o.t >= 4 && o.h && Math.hypot(o.h.position.x - p.x, o.h.position.z - p.z) < 3) o.fadeAt = rt.army.time;
    }
  },
  // 後続の組を瀬の東の岸の二の列へ（i で南北にずらす）。
  //   11/18 08:45 クラウド kaito2（POSLOG：岸の前の列 x−22 では水野・本多の手と押し合い、x−18 で move のまま百秒止まった）：前の三手の十歩後ろに控える
  toFord(g, i) {
    const x = FORD.x + 32, z = FORD.z + ((i % 3) - 1) * 12;
    g._fi = i;
    g.order = 'move'; g.dest = { x, z }; g.speed = 2.8;
    g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; gg.aggro = 11; gg.facing = -Math.PI / 2; };
  },
  // 11/18 19:40 クラウド kaito2（描かずの照らし：薄田は本人の二十歩前後で四十五秒止まり、名乗らずに呼びが切れた＝本人の傷0のまま終わる）：名乗る間合いを十二→十八歩
  // 11/19 02:35 クラウド kaito2（照らし：一騎打ちが切れなくなった後、薄田の命 456 を削るのに百五十秒かかり戦が 453秒に延びた）：名乗った時に命を二百六十までにする
  susuDuel(rt, u) { if (rt.flags.furuCall || rt.flags.furuDuelOn) return; this.namedDuel(rt, u, 'susu', ['薄田兼相', '我こそは薄田隼人正兼相！　その首、この瀬で貰い受ける！'], 55, 18); if (rt.flags.susuDuelOn && !rt.flags.susuHpCap) { rt.flags.susuHpCap = true; u.hp = Math.min(u.hp, 260); } },
  // 名のある将が隊ごと本人へ寄せて名乗り、一騎打ちを挑む（k＝flags の鍵の頭・line＝名乗りの台詞）
  namedDuel(rt, u, k, line, callD = 55, nameD = 12) {
    const F = rt.flags, P = rt.player.u, g = u.group;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    const drop = () => { F[k + 'Call'] = 0; F[k + 'DuelOn'] = 0; u.duelOpponent = false; if (g && g.focus === P) g.focus = null; if (g) g.noRout = false; };
    if (F[k + 'DuelOn']) {
      // 11/19 クラウド kaito2（描かずの照らし 01:30〜01:52：薄田は名乗って七秒ほどで一騎打ちが「間合いが離れた」で切れた＝訳は二つ、
      //   隊の崩れ（四十秒で noRout が外れ、水野の鉄砲の一斉射で崩れる）と隊の的の外れ）：名乗った間は隊を崩さず、隊の的を本人に保つ
      if (u.alive && P.alive && d < 24 && (rt.army.duel || rt.t - F[k + 'DuelOn'] < 3)) { if (g && !g.routed) { g.noRout = true; if (rt.army.duel && rt.army.duel.foe === u) g.focus = P; } return; }
      if (rt.army.duel && rt.army.duel.foe === u) rt.army.duelEnd(false, '');
      drop(); return;
    }
    if (F[k + 'Call']) {
      // 隊ごと瀬を渡って本人へ寄せ、十二歩まで来たら名乗る（遠くで名乗ると輪が川の中に出来る）
      if (rt.army.duel && rt.t - F[k + 'Call'] > 30) F[k + 'Call'] = rt.t - 30;   // ほかの一騎打ちが済むまで呼びを切らない（照らし：古沢が本人の二歩まで来て、六十秒の一騎打ちの間に呼びが切れた）
      if (!u.alive || !P.alive || g.routed || P.pos.x < -60 || rt.t - F[k + 'Call'] > 45) { drop(); return; }
      // 11/18 19:45：呼んだ将は自分で本人へ向かう（隊の後ろに残ると四十五秒寄れずに呼びが切れた）
      if (!u.atk && u.target !== P) { u.target = P; u.aiT = 0.8; }
      if (d < nameD && !rt.army.duel) {
        F[k + 'DuelOn'] = rt.t; u.duelOpponent = true; u.dmg *= 1.6;
        rt.say(line[0], line[1], 3.5);
      }
      return;
    }
    if (F[k + 'DuelDone'] || !u.alive || u.invuln || u.fleeing || !g || g.routed || !P.alive || P.hp < P.maxHp * 0.65) return;   // ほかの一騎打ちの間も呼んで寄せる（名乗るのはそれが済んでから）
    if (d > callD || P.pos.x < -60) return;
    F[k + 'DuelDone'] = true; F[k + 'Call'] = rt.t;
    g.focus = P; g.noRout = true; g.order = 'attack'; g.seekRange = 60;
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending || F._dmWonQ) return;
    // 1/2 04:50 UTC クラウド domyoji の持ち主（act bot --mobile 描かず 0428-2・0437 二本：終の段 430〜839秒、本人が東岸 (-35,14)・(-27,-19) で速さ0・命百・討ち0 のまま四百秒立ち、
    //   波の兵が一m 内に居ても斬り合わず『敵を十六人討つ 14/16』で締まった）：共通の逆寄せ（k780）が旗の刻限より先に始まった本だけ、その後に刻限が尽きて win が波の最中に呼ばれ、
    //   ending（bot の頭が休む）と本人の守り（invuln＝波の刃が通らない）を立てていた。締めの後に逆寄せが始まる本（k780 が ending と守りを預かる）と同じにする＝
    //   逆寄せの間に呼ばれたら ending と守りは逆寄せに預け（済めば k780 が立てる）、戦の update も止める（兵の数・強さ・字は同じ・?k0102dmwj=0 で前）
    const J = rt._k780j, inWave = !!(J && J.total > 0 && !J.done && !/[?&]k0102dmwj=0/.test(globalThis.location?.search || ''));
    if (inWave) { F._dmWonQ = true; J.ending = true; J.invuln = true; J.frozen = true; } else F.ending = true;
    rt.setPhase('end');
    rt.objDone('hold');
    // 12/12 17:25 UTC クラウド domyoji の持ち主（act bot 1708 の★★：終の段 407秒、済んだ「東岸の旗」の印が残り、着いても何も起きない）：旗の任務が済めば印を下ろす（?k1212dm10=0 で前）
    if (!/[?&]k1212dm10=0/.test(globalThis.location?.search || '')) rt.unmark?.('hold');
    // 12/25 08:40 K1497：『川を渡って追うな』も留まっただけの行＝〔済〕を出さず下ろす（?k1225dmc=0 で前）
    if (!F.strayed) { if (K1225DMC_OFF) rt.objDone('stay'); else rt.objRemove?.('stay'); }
    if (F.sanaG && !gone(F.sanaG)) { F.sanaG.noRout = false; F.sanaG.morale = 0; }
    if (F.sanaR && !gone(F.sanaR)) F.sanaR.morale = 0;
    // 12/25 14:40 UTC クラウド domyoji の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が消えるのは一切禁止」）：誉田の真田・毛利の軽い軍勢（八百人ほど）を
    //   この一コマでまるごと隠していた＝映っていれば目の前で列が消える。隠さず、次の行の rout（背を向けて西へ退き、四十秒後に霧の奥で隠れる）に任せる（?k1225dmh=0 で前）
    if (/[?&]k1225dmh=0/.test(globalThis.location?.search || '')) for (const m of F.late) m.visible = false;
    // 11/19 04:45 クラウド kaito2 持ち主：noFake で誉田の軽い真田・毛利の兵（F.late）は近づくと本物の備に替わり、隠しても本物は川向こうに残った→退く時は本物の備も西へ下げる
    for (const m of F.late) { m.rout?.(); for (const [e, r] of rt.flags._dReal?.m || []) if (e && e.g === m && r && !gone(r)) { r.noRout = false; r.order = 'flee'; r.routed = true; r.morale = 0; r.focus = null; r.fleeDir = { x: -1, z: 0 }; dropArms(rt, r); } }
    // 11/18 17:45 クラウド kaito2：真田が殿となって兵をまとめて退いた（通説）＝崩れではなく、隊の形のまま西（大坂）へ歩いて退く
    if (F.sanaH && !gone(F.sanaH)) { const g = F.sanaH, c = g.center(); g.focus = null; g.order = 'move'; g.dest = { x: Math.max(-168, c.x - 70), z: c.z }; g.speed = 1.6; g.aggro = 0; g.onArrive = (gg) => { gg.order = 'hold'; }; }
    // 11/19 クラウド kaito2（締めの絵：退けの下知の場面で目が東岸の足元のまま、殿の赤備えが退く所が画面に無かった）：
    //   締めの四秒だけ、肩越しの目を石川の向こうで隊の形のまま退く真田の備へ向ける（字は足さない・誉田の着陣の時と同じ手）
    if (F.sanaH && !gone(F.sanaH) && !rt.player.lock) { const c = F.sanaH.center(); rt.player.cine = { x: c.x, z: c.z, t: 4 }; }
    sfx('horagai', 0.8);
    rt.banner('豊臣勢、大坂へ退く', '道明寺の戦、終わる');
    rt.say('水野勝成', `${nm(rt)}、よう働いた。明日はいよいよ大坂じゃ。天王寺口で決着がつく`, 4.5);
    if (!inWave) rt.player.u.invuln = true;
    rt.finish({}, 10);
  },

  // 後続の組の綱（瀬の東の岸より前へ出さない）。update から。逆寄せで update が止まる間は k780WaveTick から
  leashWatch(rt, dt) {
    const F = rt.flags;
    if (F.step >= 4 && F.reG && (F.leashT = (F.leashT || 0) - dt) <= 0) {
      F.leashT = 1;
      // 11/18 09:20 クラウド kaito2（POSLOG：東岸の六十秒、瀬を渡る真田の足軽を後続の組が x−55 まで出て囲み、本人の前へ一人も来ず e20:0 のまま終わる）：
      //   東岸の段では後続を本人の後ろ（瀬から二十歩）より前へ出さない・寄せの間合いも短く（渡ってくる足軽は本人の槍で受ける）
      const lim = F.step >= 5 ? FORD.x + 20 : FORD.x - 2;
      for (const g of F.reG) if (g._fi !== undefined && g.count) {
        if (F.step >= 5) g.aggro = Math.min(g.aggro || 6, 6);
        if (g.order !== 'move' && g.center().x < lim) this.toFord(g, g._fi);
        // 12/19 06:50 UTC クラウド domyoji の持ち主（POSLOG 0620 の3本目：東岸の段の終わり、後続の組が共通の寄せ・押し負けの退き（ally_goal・field_front）の move で
        //   石川の西 (-110,46)→(-161,48) まで渡り、そこで一人のまま三百秒立った）：段 5 で行き先が瀬の西（lim の十m 西より先）の move も東の岸の持ち場へ戻す（?k1219dl=0 で前）
        else if (F.step >= 5 && g.order === 'move' && g.dest && g.dest.x < lim - 10 && !/[?&]k1219dl=0/.test(globalThis.location?.search || '')) this.toFord(g, g._fi);
      }
    }
  },
  // 東の手と後続の『move のまま止まった』見張り（update から。逆寄せで update が止まる間は k780WaveTick から）
  stuckWatch(rt, dt) {
    const F = rt.flags;
    // 12/19 06:45 UTC クラウド domyoji の持ち主（POSLOG 0626〜0634 の9本：後続の組の兵が一〜三人、松平忠輝の本陣の陣幕（(150,20)・幅16×奥12）の中 (143,15)・(148,18)・(158,14) に
    //   閉じ込められて歩く形のまま五百秒動かず、組の真ん中が東へ引かれ『隊が一点に重なって止まる』(132,13)・(120,14) の元になっていた＝共通の新手の置き場（spawn_hide の陣の所）が本陣の内）：
    //   二秒ごとに、幕の内の後続・東の手の兵を幕の西の口の外（x 136・同じ z）へ出す（遠くの本陣の裏で本人の目の外・数は同じ・?k1219dc2=0 で前）
    if (F.step >= 2 && (F.cpT = (F.cpT || 0) - dt) <= 0 && !/[?&]k1219dc2=0/.test(globalThis.location?.search || '')) {
      F.cpT = 2;
      for (const e of [...(F.east || []), ...(F.reG || [])]) if (e && e.count) for (const u of e.units) {
        if (!u.alive || u.gone || u.hidden || u.pos.x < 141 || u.pos.x > 159.5 || u.pos.z < 13 || u.pos.z > 27) continue;
        u.pos.x = 136; u.moveTo = null; u.aiT = 0; u.warpedOnce = true;   // 12/23 14:45：本陣の裏の見えない所の移しは飛びと数えない
      }
    }
    if (F.step >= 4 && (F.stkT = (F.stkT || 0) - dt) <= 0) {
      F.stkT = 2;
      // 12/26 14:40 UTC クラウド domyoji の持ち主（act bot --mobile 1419 の 678秒・段 end：一騎の水野勝成の手が move のまま行き先無しで敵を前に二十秒立った）：
      //   止まりの十二秒を戦の時計 rt.t で数えていたので、逆寄せの間（jikanFrozen で rt.t が止まる）は十二秒が経たず、止まった手を持ち場へ直せなかった。
      //   兵の時計（army.time・兵が動く間は必ず進む）で数える（allyWatch・mizBackWatch と同じ・?k1226dmi=0 で前）
      const tk = /[?&]k1226dmi=0/.test(globalThis.location?.search || '') ? rt.t : (rt.army?.time ?? rt.t);
      for (const e of [...F.east, ...(F.reG || [])]) {
        if (gone(e) || e.order !== 'move' || e.isPlayerSquad) { if (e) e._stk = null; continue; }
        const c = e.center(); if (!c) continue;
        if (!e._stk || Math.hypot(c.x - e._stk.x, c.z - e._stk.z) > 1.5) { e._stk = { x: c.x, z: c.z, t: tk }; continue; }
        if (tk - e._stk.t < 12) continue;
        // 12/12 12:40 UTC クラウド domyoji の持ち主（10:55 の未①：関所の写しで東岸の段の本人の百m 内の味方が 24〜46。描かずの見張りで、瀬へ歩く水野の手が
        //   石川の東に残る敵と斬り合って十二秒進まず、この見極めで (7,2)・(-16,-3) を持ち場にされ、東岸の旗から二十〜四十m 東に残っていた）：
        //   行き先まで二十m より遠く、組の二人以上が五歩内の敵と斬り合っている間は「止まった」とせず、斬り合いが済めば瀬へ歩き続ける（?k1212dm3=0 で前）
        if (!DM3_OFF() && e.dest && Math.hypot(c.x - e.dest.x, c.z - e.dest.z) > 20) {
          let fi = 0; for (const u of e.units) { const tg = u.alive && u.target; if (tg && tg.alive && tg.pos && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 5) fi++; }
          if (fi >= 2) { e._stk = { x: c.x, z: c.z, t: tk }; continue; }
        }
        e._stk = null;
        const oa = e.onArrive, d0 = e.dest;
        if (oa) { e.onArrive = null; oa(e); }
        if (e.order === 'move' && e.dest && e.dest !== d0) continue;   // 幕を回る道の次の点へ進んだ
        if (e.order === 'move') e.order = 'hold';
        if (e.order === 'hold') { e.anchor = { x: c.x, z: c.z }; e.dest = null; }
      }
    }
  },
  update(rt, dt) {
    const F = rt.flags;
    const p = rt.player.u.pos;
    // 12/12 13:45 クラウド domyoji の持ち主（act bot 1338：東岸の段と逆寄せの 286〜678秒、行軍の列（march_open.js の飾りの十八人・狙われず斬り合わない）が
    //   松平の後ろ (-7,28) で槍を揃えたまま四百秒立ち、本人の三十m 先で逆寄せの波と斬り合う間も見ているだけだった）：
    //   東岸の段から、列を本物の後詰に替える（天王寺砦の _mgWake と同じ手：狙われ・持ち場で構え・三十m 内へ寄る敵とだけ斬り合う。兵の数は同じ・?k1212dm5=0 で前）
    if (!F._mgWake && (rt.phase === 'late' || rt.phase === 'end') && !/[?&]k1212dm5=0/.test(globalThis.location?.search || '') && globalThis.window?.__apx?.k1212dm5 !== 0) {
      const mg = F.marchG;
      if (!mg || !mg.units?.some((u) => u.alive && !u.gone)) F._mgWake = true;
      else if (mg.order === 'hold' && mg._marchDone) {
        F._mgWake = true;
        mg.noAI = false; mg.fixed = false; mg.ai = true; mg.aggro = 12; mg.seekRange = 30; mg.noRing = false; mg.arriveNoncombat = false; mg.formation = 'yari';
        // 14:10 act bot 1405 の 3本に2本：起こした列が松平の手の持ち場への道 (-8,28) に構え、松平が (-15,25)・(-22,27) で『持ち場へ歩けず』→列の持ち場を水野と本多の間の二の手 (-4,18) へ
        if (!/[?&]k1212dm8=0/.test(globalThis.location?.search || '')) mg.anchor = { x: FORD.x + 40, z: FORD.z + 12 };
        mg.marchDeco = false; mg.roadColumn = false;   // 14:05 act bot 1354-2 の 351秒：攻めよで (-30,14) へ出た列が縦隊の飾りの印のまま二十秒構えて立った→飾りの印を外す
        for (const u of mg.units) if (u.alive && !u.gone) { u.noTarget = false; u.aiT = 0; }
      }
    }
    // 12/05 05:47 クラウド kaito2 持ち主（POSLOG 0538・0542：崩れた後藤の物見の残りが、一人ずつの逃げる向き（moraleFleeDir＝近い敵から離れる向き）で
    //   東へ (78,5)→(173,7)、徳川の寄せ手の後ろへ逃げた。隊の fleeDir は一人ずつの向きに負ける）：一秒ごとに、背を向けた物見の兵の向きを小松山の陣へ向ける
    if (F.monomi && (F.step || 0) <= 3 && (F.monoFT = (F.monoFT || 0) - dt) <= 0) {
      F.monoFT = 1;
      for (const u of F.monomi.units) if (u.alive && u.fleeing) { const dx = KOMA.x - u.pos.x, dz = KOMA.z - u.pos.z, dl = Math.hypot(dx, dz) || 1; u.moraleFleeDir = { x: dx / dl, z: dz / dl }; }
      if (F.monomi.routed) { const c = F.monomi.center?.(); if (c) { const dx = KOMA.x - c.x, dz = KOMA.z - c.z, dl = Math.hypot(dx, dz) || 1; F.monomi.fleeDir = { x: dx / dl, z: dz / dl }; } }
    }
    // 12/23 17:40 UTC クラウド domyoji の持ち主（act bot 1721 の★★『進めない所』235秒 (139,-16)・段 river／1438 の (125,-19)：POSLOG 1725 で崩れかけた明石の隊の印が
    //   (46,-78) へ、一人ずつの逃げる向き（近い敵から離れる向き）で南東＝徳川の寄せ手の後ろへ流れ、追う本人が x 130 より東の木の茂み（treeDensity 1）で阻まれた。
    //   隊の fleeDir（西）は一人ずつの向きに負ける＝物見と同じ）：瀬の段から、背を向けた薄田・明石の兵の向きを石川の向こう（西）へ向ける（数と強さは同じ・?k1223dmf=0 で前）
    if ((F.step || 0) >= 4 && F.w4 && (F.w4FT = (F.w4FT || 0) - dt) <= 0 && !/[?&]k1223dmf=0/.test(globalThis.location?.search || '')) {
      F.w4FT = 1;
      for (const g of F.w4) if (g && g.units) {
        for (const u of g.units) if (u.alive && u.fleeing) { const dx = -110 - u.pos.x, dz = (u.pos.z < -60 ? -40 : u.pos.z) - u.pos.z, dl = Math.hypot(dx, dz) || 1; u.moraleFleeDir = { x: dx / dl, z: dz / dl }; }
        if (g.routed) g.fleeDir = { x: -1, z: 0 };
      }
    }
    // 12/24 14:40 UTC クラウド domyoji の持ち主（act bot 1241 の 718秒に味方の侍二人が南の端 (-63,-207) の外・POSLOG 1431 の 709秒に隊の無い味方が逃げて (-175,-106)）：
    //   崩れた徳川方の兵は一人ずつの逃げる向き（近い敵から離れる向き）で戦場の外へ流れた。一秒ごとに、背を向けた味方の向きを東の後ろ（国分の道 (150,10)）へ向け、
    //   それでも端（百七十m）を越えた者は戦場を去った事にする（数と強さは同じ・?k1224dmE=0 で前）
    //   15:10 act bot 1507 の 821秒：逃げていない味方の侍二人も石川の西を追って (-231,13) の外へ→百八十五m を越えた味方は逃げていなくても去らせる
    domyoji.allyWatch(rt, dt);
    // 控えは前の隊が崩れたら一緒に崩れる（KIT.backTick は遠くの軍勢まで本物に替えるので、崩れだけを見る）
    for (const q of F.backs || []) if (!q.gone && (q.g.routed || !q.g.count)) { q.gone = true; q.b.rout({ hideAfter: 16 }); if (/[?&]k1226dmg=0/.test(globalThis.location?.search || '')) rt.after(16.5, () => { q.b.visible = false; }); }   // 12/26：十六秒の後は霧の奥か画面の外になってから消える（world_army の rout・?k1226dmg=0 で前）
    // 11/18 08:20 クラウド kaito2（POSLOG：水野・本多・松平の三手が 150秒までに大将ひとりずつになり、本人が後藤勢百五十の中に孤立。
    //   act bot は囲まれて退き続け、駆け下りの段の討ち取り0〜2）：徳川の先手は一万二千余り。小松山から瀬の段まで、減った手へ東から後続の組を送る。
    //   討たれた分の入れ替えだけ（本物の兵の総数は増やさない・一戦で五組まで・同じ手へは四十秒あけて）
    //   瀬の段から後は、後続の組が川の中まで追って出たら東の岸の持ち場へ戻す（POSLOG：x−60 まで出て真田の方へ渡りかけた）
    this.leashWatch(rt, dt);
    // 11/19 03:15 クラウド kaito2（act bot：瀬・東岸の段 301・321秒、水野勝成の手が大将ひとり（n=1）で持ち場 (-21,12) に立ち、二十五歩内の敵を前に二十秒ずつ動かない）：
    //   手が三人以下に減ったら、残る後続の兵を水野の手へ戻し、勝成は自ら槍を入れる（大坂の陣で勝成が先手の大将ながら自ら戦った通説）。刃は軽く、瀬の薄田は本人に残す
    //   駆け下りの段（201秒 (36,0) で同じく大将ひとり）も、後続が着いていれば手へ戻す
    // 11/21 04:30 クラウド kaito2 持ち主（POSLOG：駆け下りの段 87〜198秒、本多忠政の手が大将ひとり（n=1）のまま百十秒、馬の上で独り立っていた。後続は別の組で横にいるだけ）：
    //   水野と同じく、本多・松平の手も三人以下に減れば後続の兵を手へ戻す
    for (const e of F.east) {
      const rg = F.step >= 3 && e.count && e.count <= 3 && e.order !== 'move' && (F.reG || []).find((g) => g.count && g.name === e.name.replace('の手', 'の後続'));
      if (!rg) continue;
      // 11/19 07:46 クラウド kaito2（act bot 187秒「水野勝成の手 14/12」＝初めの数より多い）：手の初めの数までだけ戻し、余りは後続のまま
      for (const u of rg.units.filter((u) => u.alive).slice(0, Math.max(0, (e.initial || 99) - e.count))) { rg.units.splice(rg.units.indexOf(u), 1); u.group = e; u.slot = e.units.length; e.units.push(u); u.target = null; u.atk = null; u.aiT = 0; }
      // 11/19 03:30：initial は変えない（変えると大将の持ち場の位置がずれ、大将ひとりに減った時に着いたと見られず move のまま立った）
    }
    // 11/19 07:52 クラウド kaito2（act bot 326〜391秒：水野の鉄砲組がひとりに減り、東岸の北 (-11,42) で行き先無しの attack のまま四度二十秒立つ）：
    //   二人以下に減った鉄砲組は東岸の旗の後ろ（元の並び）へ戻って構える
    // 12/12 13:55 クラウド domyoji の持ち主（act bot 1343-3 の 436〜521秒：戻した後に逆寄せの『攻めよ』で再び attack になった一人の鉄砲組が、瀬の西 (-51,1) で
    //   行き先無しのまま四十秒立った＝戻しが一度きりだった）：旗の後ろから十五m より離れて attack の時は、八秒ごとに何度でも戻す（?k1212dm6=0 で前の一度きり）
    const homeAgain = (g) => !/[?&]k1212dm6=0/.test(globalThis.location?.search || '') && rt.t >= (g._homeT || 0) && (() => { const c = g.center?.(); return c && Math.hypot(c.x - FORD.x - 10, c.z - FORD.z - 8) > 15; })();
    { const mg = F.mizGun; if (mg && F.step >= 4 && mg.count && mg.count <= 2 && mg.order === 'attack' && (!mg._home || homeAgain(mg))) {
      mg._home = true; mg._homeT = rt.t + 8; mg.focus = null; mg.order = 'move'; mg.dest = { x: FORD.x + 10, z: FORD.z + 8 }; mg.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x: FORD.x + 10, z: FORD.z + 8 }; gg.facing = -Math.PI / 2; }; } }
    // 11/19 03:45 クラウド kaito2（act bot 381秒：本多忠政の後続がひとり残り、行き先無しの move のまま瀬の東 (-34,18) に立つ）：
    //   瀬・東岸の段で二人以下に減った後続は、元の手（本多・松平・水野）へ加わる
    if (F.step >= 4 && (F.mgT = (F.mgT || 0) - dt) <= 0) {
      F.mgT = 2;
      for (const g of F.reG || []) {
        const n = g.count; if (!n || n > 2) continue;
        const to = F.east.find((e) => e.count && e.order !== 'move' && e.name === g.name.replace('の後続', 'の手'));   // 持ち場へ歩く間に加えると、着いたかの見極めがずれて move のまま立つ
        if (!to) continue;
        for (const u of g.units.filter((u) => u.alive).slice(0, Math.max(0, (to.initial || 99) - to.count))) { g.units.splice(g.units.indexOf(u), 1); u.group = to; u.slot = to.units.length; to.units.push(u); u.target = null; u.atk = null; u.aiT = 0; }
      }
    }
    if (F.step >= 4 && F.miz.count && F.miz.count <= 3 && !F.miz._lone) {
      F.miz._lone = true;
      // 11/19 08:25（act bot 376秒：東岸の段で一人の勝成が 26→22 に戻され、二十二〜二十五歩の敵を前に立った）：間合いは広い方を保つ
      F.miz.aggro = Math.max(F.miz.aggro || 0, 22); F.miz.dmgMult = Math.min(F.miz.dmgMult ?? 1, 0.4);
      const oa = F.miz.onArrive; if (oa) F.miz.onArrive = (gg) => { oa(gg); gg.aggro = Math.max(gg.aggro || 0, 22); gg.dmgMult = Math.min(gg.dmgMult ?? 1, 0.4); };
    }
    // 12/12 17:20 UTC クラウド domyoji の持ち主（台帳 10067 の未：一騎になった勝成が hold のまま敵を追って持ち場 (-28,4) から三十m 東の行軍の列の脇 (0,27) に百秒立つ）：
    //   三騎以下の水野の手は、持ち場から十八m より離れ六歩内に敵がいなければ、六秒ごとに持ち場へ歩いて戻る（数・刃・間合いは同じ・?k1212dm9=0 で前）
    domyoji.mizBackWatch(rt);
    domyoji.loneEngage(rt);
    // 11/28 07:20 クラウド domyoji の持ち主（act bot --mobile 311〜406秒：本多忠政の手（九人）が小松山の西の陣幕の角 (-20,-19) で
    //   行き先 (-30,-12) の move のまま九十秒動かず、389秒には水野の手も行き先の三歩手前で move のまま立った）：
    //   瀬・東岸の段で、東の手が move のまま十二秒で一歩半も進まなければ、その場を持ち場にして構える（行き先は変えない・数も変えない）
    this.stuckWatch(rt, dt);
    // 11/18 15:20 クラウド kaito2（act bot 261秒★★：瀬の西 (-106,5)・(-97,8) で薄田の控えが本物になった『遠くの備』五人が hold のまま
    //   百五十秒重なって立ち、薄田が崩れても退かなかった）：控えは前の隊に二十秒遅れて瀬へ続く二の波にし、前の隊が崩れたら一緒に西へ退く
    if (F.step >= 4 && (F.bkT = (F.bkT || 0) - dt) <= 0) {
      F.bkT = 1;
      const fall = F.step >= 5 || F.w4.every((g) => gone(g) || g.routed);
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g._fjN || !g.count || g.routed) continue;
        // 12/05 04:20 クラウド kaito2 持ち主（act bot 274秒に瀬の段で倒れた：受けた傷の九十二が『遠くの備』の鉄砲（76m・30m・19m から一発24〜35）。
        //   本物になった時に既に attack の備は下の刃 0.46 を通らず、本人への弾が並の重さのままだった）：遠くの備の本人への傷（刃も弾も）は四割に
        if (g._dmyPm == null) { g._dmyPm = true; g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 1, 0.4 * (g.dmgMult ?? 1)); }
        if (F.step === 4) g._dmyBk = true; else if (!g._dmyBk) continue;   // 誉田に着く真田・毛利の備は崩さない
        if (fall) { g.routed = true; g.order = 'flee'; g.morale = 0; g.noRout = false; g.focus = null; g.fleeDir = { x: -1, z: 0 }; dropArms(rt, g); }
        // 11/28 クラウド持ち主（act bot 216秒★★：(-108,6) で遠くの備五人が行き先無しの move のまま重なって立った）：行き先無しの move も hold と同じに瀬へ続かせる
        else if ((g.order === 'hold' || (g.order === 'move' && !g.dest)) && rt.t - F.stepT > 20 && g.center().x < FORD.x - 20) {
          g.depthFree = true; g.order = 'attack'; g.seekRange = 90; g.aggro = 12; g.speed = 2.6; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.46);
        }
      }
    }
    // 誉田の真田の備は陣を固めたまま（川へ寄って来たら持ち場へ戻す）。退けの下知の後は win で西へ歩かせる
    if (F.sanaH && !F.ending && F.sanaH.count && (F.shT = (F.shT || 0) - dt) <= 0) {
      F.shT = 1; const g = F.sanaH, c = g.center(), h = g._home;
      domyoji.sanaHSkip(rt);
      if (c && Math.hypot(c.x - h.x, c.z - h.z) > 8 && g.order !== 'move') { g.focus = null; g.order = 'move'; g.dest = { ...h }; g.speed = 2.4; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...h }; gg.facing = Math.PI / 2; }; }
    }
    if (F.step >= 2 && F.step <= 4 && (F.reT = (F.reT || 0) - dt) <= 0) {
      F.reT = 4;
      const A = rt.army, P = rt.player.u;
      const real = A.units.reduce((a, u) => a + (u.alive && !u.isStruct ? 1 : 0), 0);
      const g = (F.reN || 0) < 5 && real < 230 && F.east.find((e) => e.count <= 4 && !(e._reAt > rt.t - 40));
      if (g) {
        F.reN = (F.reN || 0) + 1; g._reAt = rt.t;
        // 12/19 03:50 UTC クラウド domyoji の持ち主（act bot 0340 の★★★『兵が戦場の外に出た』74秒 本多忠政の後続の侍 (202,30)→(176,30) へ飛んだ）：
        //   本人か手の真ん中が東の陣の辺り（x 140 余り）の時、三十四歩東が戦場の端（176）の外になっていた → 後続の出る所を端の内（x 166 まで）に収める（数・刃は同じ・?k1219dm2=0 で前）
        const c = g.center(), x0 = Math.max(c.x, P.pos.x) + 34, x = /[?&]k1219dm2=0/.test(globalThis.location?.search || '') ? x0 : Math.min(166, x0);
        const r = allyGroup(rt, { faction: 'tokugawa', name: g.name.replace('の手', 'の後続'), anchor: { x, z: c.z }, facing: -Math.PI / 2, width: 12, aggro: 12, order: 'attack', seekRange: 80, noRout: true, formation: 'yari', speed: 3, ...(DM_Q() ? { queue: true } : {}) },   // 12/12 重さ：十一人を一コマ二人ずつ（?k1212dm=0 で前）
          dress([{ type: 'samurai', n: 1, o: { keep: true } }, { type: 'ashigaru', n: 10, o: { keep: true } }], MIZ));
        r.defMult = 1.25; r.dmgMult = 0.45;   // 後続は列を支える役（後藤勢を本人の槍に残す）
        (F.reG ||= []).push(r);
        if (F.step >= 4) this.toFord(r, F.reN);
      }
    }
    // 朝霧（関ヶ原と同じ作り）：はじめは一町先も見えず、しだいに晴れる
    F.fog = rt.t < FOG_T0 ? 1 : Math.max(0, 1 - (rt.t - FOG_T0) / (FOG_T1 - FOG_T0));
    if (F.fog > 0) {
      const f = rt.scene.fog, k = F.fog;
      f.near = Math.min(f.near, lerp(40, 3, k));
      f.far = Math.min(f.far, lerp(230, 36, k));
      if (!F.fogCol) F.fogCol = f.color.clone();
      f.color.copy(F.fogCol).lerp(MIST, k);
      const W = rt.world, U = W.skyMat && W.skyMat.uniforms;
      if (U && U.top && U.bottom) {
        if (!F.skyCol) F.skyCol = { top: U.top.value.clone(), bottom: U.bottom.value.clone() };
        U.top.value.copy(F.skyCol.top).lerp(MIST, k * 0.9);
        U.bottom.value.copy(F.skyCol.bottom).lerp(MIST, k);
      }
      if (W.mountU) { W.mountU.mist.value = Math.max(W.mountU.mist.value, k); W.mountU.hazeCol.value.copy(f.color); }
      for (const m of (W.mountains && W.mountains.children) || []) if (m.material.uniforms && m.material.uniforms.haze) m.material.uniforms.haze.value = Math.max(m.material.uniforms.haze.value, k);
      // 12/05 13:50 クラウド domyoji の持ち主（⑥写真 30秒 owner1205_1336：濃い霧で遠くの山は白く消えるのに、山肌の木の束（world_scenery の
      //   buildMountainDetails・霞は八割六分まで）だけが黒い影絵で残り、木の冠と幹が空に浮いて見えた）：霧が濃い間は山肌の木と露岩の束を隠す
      if (!F.mtTrees) F.mtTrees = (((W.mountains && W.mountains.children[0]) || {}).children || []).filter((o) => o.isInstancedMesh);
      for (const o of F.mtTrees) o.visible = k < 0.35;
    } else if (F.fogCol && !F.fogClear) {
      F.fogClear = true;
      rt.scene.fog.color.copy(F.fogCol);
      const U = rt.world.skyMat && rt.world.skyMat.uniforms;
      if (U && F.skyCol) { U.top.value.copy(F.skyCol.top); U.bottom.value.copy(F.skyCol.bottom); }
      rt.banner('霧が晴れた', '小松山と石川の河原が見える。豊臣の後詰の旗は、まだ見えない');
      // 12/25 08:40 UTC クラウド domyoji の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」）：『水野の旗を離れるな』は立っているだけで〔済〕が出た
      //   →印を出さずに黙って下ろす（印は瀬と東岸の二つの討ち合いだけ。?k1225dmc=0 で前）
      if (!F.strayed && F.step < 4) { if (!K1225DMC_OFF) rt.objDone('stay'); rt.objRemove('stay'); }
    }
    if (F.ending) return;
    volleyTick(rt, dt, F.vol);
    // 霧の間、水野の旗から離れたか
    if (F.step >= 1 && F.step < 4 && F.fog > 0.25 && !F.strayed) {
      const d = Math.hypot(p.x - F.mizU.pos.x, p.z - F.mizU.pos.z);
      F.strayT = d > 26 ? (F.strayT || 0) + dt : 0;
      if (F.strayT > 4) { F.strayed = true; rt.violation('霧の中で持ち場を離れた', ['水野勝成', '戻れ！　霧の中で旗を見失えば、討たれるだけじゃ！']); rt.objFail('stay'); }
    }
    // 瀬を守る間は、石川を渡って追わない
    if (F.step >= 4 && !F.strayed && p.x < -60) {
      F.strayT = (F.strayT || 0) + dt;
      if (F.strayT > 4) { F.strayed = true; rt.violation('下知なく石川を渡った', ['水野勝成', '渡るなと申したはずじゃ！　川向こうには真田がおるぞ！']); rt.objFail('stay'); }
    } else if (F.step >= 4) F.strayT = 0;
    if (F.step === 2 || F.step === 3) {
      // 11/18 07:25 クラウド kaito2：後備え（58秒後に頂の北の肩から下りる）も後藤勢。右上の数に入れる（前は後備え十七人が斬り合っているのに数に無かった）
      const live = liveOf(F.g1) + liveOf(F.gotoG) + liveOf(F.yamada) + liveOf(F.furusawa) + liveOf(F.atozonae);   // 12/12 09:45 重さ：毎コマの配列と閉じた関数を作らない（数は同じ）
      if (live !== F.gotoLive) { F.gotoLive = live; rt.objProgress('main', `後藤勢 ${live}人`); }   // 12/12 重さ：数が変わった時だけ
      // 先手が弱れば又兵衛の旗本も前へ（待ちを作らない）
      // 11/18 15:30 クラウド kaito2（POSLOG：先手が崩れて西へ逃げても赤い印が先手に付いたまま (30,1)→(5,1)→(-19,0) と動き、
      //   本人が印を追って味方から離れ、囲まれて退き続けた＝駆け下りの段の討ち取り0〜6）：先手が崩れたら印を、まだ戦う後藤勢の一番大きい組へ移す
      //   （旗本の組は名が伏せられて印が出ないので外す。移す先がまだ無ければ一秒ごとに見直す）
      if (!F.gotoDown && rt.t >= (F.g1MkT || 0)) {
        F.g1MkT = rt.t + 1;
        const cur = F.g1Mk || F.g1;
        if (gone(cur) || cur.order === 'flee') {
          const ng = [F.furusawa, F.atozonae, F.yamada].filter((g) => !gone(g) && g.order !== 'flee').sort((a, b) => b.count - a.count)[0];
          if (ng) { F.g1Mk = ng; F.g1Off = false; rt.marker('g1', centerOf(ng), () => `${ng.name}・${moraleWord(ng.morale)}`, { red: true, group: ng }); }
          else if (!F.g1Off) { F.g1Off = true; rt.unmark('g1'); }
        }
      }
      // 12/19 11:50 UTC クラウド domyoji の持ち主（台帳 11510 の未・act bot 1114 の3本：駆け下りの段、討たれない〔invuln〕又兵衛が本人を的に六m 後ろを
      //   六十〜七十秒追い、本人は討てない相手から東へ逃げ続けて二十五m 内の敵が又兵衛一人＝駆け下りの段の討ち取り1〜3）：
      //   又兵衛が討たれない間は、本人を的にせず二十五m 内の寄せ手（本人でない徳川の兵）へかかる（馬上は army の crowdSkip が効かないので的を直に替える。
      //   寄せ手が居なければ元のまま。討たれうるようになれば元の通り本人も狙う・?k1219dm10=0 で前）
      if (F.step === 3 && F.gotoU?.alive && F.gotoU.invuln && rt.player?.u && F.gotoU.target === rt.player.u && !F.gotoU.atk && !F.gotoU.swing && !F.gotoU.bind &&
          !/[?&]k1219dm10=0/.test(globalThis.location?.search || '')) {
        const gu = F.gotoU, P = rt.player.u;
        const alt = rt.army.nearestEnemy(gu, 25, (o) => o !== P && !o.fleeing && !o.isStruct && !o.noTarget && !o.civ);
        if (alt) { gu.target = alt; gu.watch = null; gu.moveTo = null; gu.aiT = 3; }
      }
      // 12/25 14:50 UTC クラウド domyoji の持ち主（act bot --mobile 1431 の★★二つ：120・130秒に印「後藤又兵衛」に着いても六秒なにも起きない＝討たれない間の又兵衛は寄せ手へかかり、
      //   旗本も本人を見ない）：討たれない間に本人が又兵衛の十m 内へ初めて来たら、又兵衛が一声かけ、旗本の組が本人へかかる（八秒だけ。数・刃は同じ・一度きり・?k1225dmg=0 で前）
      if (F.step === 3 && !F.gotoMet && F.gotoU?.alive && F.gotoU.invuln && rt.player?.u?.alive && !/[?&]k1225dmg=0/.test(globalThis.location?.search || '')) {
        const gp = F.gotoU.pos, pp = rt.player.u.pos;
        if (Math.hypot(gp.x - pp.x, gp.z - pp.z) < 10) {
          F.gotoMet = true;
          rt.say('後藤又兵衛', '若武者、この又兵衛の首は伊達の鉄砲より重いぞ。旗本ども、かかれ！', 3);
          rt.army.play?.('eshout', { x: gp.x, z: gp.z }, 1.2);
          const hg = F.gotoG;
          if (hg && !gone(hg)) { const f0 = hg.focus; hg.focus = rt.player.u; rt.after(8, () => { if (!gone(hg) && hg.focus === rt.player?.u) hg.focus = f0 || null; }); }
        }
      }
      // 12/23 08:30 UTC クラウド domyoji の持ち主（act bot --mobile 0810：討たれうるようになった又兵衛を、本人の十九m 内で四十七秒待った後に味方が討った
      //   ＝12/20 の一割の傷（takeNonPlayer 0.1）でも積もって残る・名のある将 味方1）：本人が四十五m 内にいる間は、本人でない者の傷で命三割五分より下へ削らない。
      //   あわせて二十五m 内で又兵衛が本人を的にしていなければ、三秒ごとに本人へ向かわせる（駆け下りの又兵衛が寄せ手の頭へ来る・数と強さは同じ）。
      //   本人が離れていれば元の一割のまま（本人の居ない所の討死は残す）・百三十秒の伊達の一斉射の締めもそのまま・?k1223dm=0 で前
      if (F.step === 3 && F.gotoU?.alive && !F.gotoU.invuln && F.gotoU.takeNonPlayer != null && !/[?&]k1223dm=0/.test(globalThis.location?.search || '')) {
        const gu = F.gotoU, P = rt.player?.u, d = P?.alive ? Math.hypot(gu.pos.x - P.pos.x, gu.pos.z - P.pos.z) : 1e9;
        // 12/24 06:20 UTC クラウド domyoji の持ち主（台帳 13995『逆寄せの前の本人の討ち取りが薄い』の次の手・K1393「二斬りとかで倒せるくらいに」）：
        //   act bot 0508・0510 で本人は又兵衛一人に五十秒かかり、古沢の組へ回れなかった → 本人の刃だけ又兵衛へ二倍通す（共通の dmgTakenK）。
        //   本人でない者の傷は元の一割のまま（0.1÷2 を掛けて打ち消す）・数・刃・伊達の一斉射の締めは同じ・?k1224dml=0 で前
        const kM = /[?&]k1224dml=0/.test(globalThis.location?.search || '') ? 1 : 2;
        gu.dmgTakenK = kM;
        gu.takeNonPlayer = d < 45 && gu.hp < gu.maxHp * 0.35 ? 0 : 0.1 / kM;
        if (d < 25 && gu.target !== P && !gu.atk && !gu.swing && !gu.bind && !rt.army.duel && rt.t >= (F.gotoPullT || 0)) { F.gotoPullT = rt.t + 3; gu.target = P; gu.watch = null; gu.moveTo = null; gu.aiT = 3; }
        // 12/27 09:45 UTC クラウド domyoji の持ち主（K1497・act bot POSLOG 0922：又兵衛は 144〜178秒に本人を的に二〜六m で三十秒寄ったが、
        //   一太刀も振らず受けた傷 武将 1・本人の命は百のまま＝『もっと強い奴と斬り合いたい』）：本人を的に四m 内で構えが空いていれば、
        //   二秒半に一度は〇・五秒の溜めの見える袈裟を振る（刃の重さ・数・討たれうるのは同じ・紙 docs/specs/domyoji_goto_strike_1227.md・?k1227dmgo=0 で前）
        if (P?.alive && d < 4 && gu.target === P && !gu.atk && !gu.swing && !gu.bind && !(gu.stagger > 0) && !(gu.cd > 0) && !P.downed && rt.t >= (F.gotoAtkT || 0) && !/[?&]k1227dmgo=0/.test(globalThis.location?.search || '')) {
          F.gotoAtkT = rt.t + 2.5; gu.atk = { t: 0.5, dur: 0.5, target: P, kind: 'kesa' };
        }
      }
      if (F.step === 2 && F.g1.count < 10) this.charge(rt);
      if (F.g1.count < 8) F.g1.noRout = false;
      if (F.yamada.count < 6) F.yamada.noRout = false;
      if (F.furusawa && (F.furuFull || !F.furuQ) && F.furusawa.count < 6) F.furusawa.noRout = false;
      if (F.atozonae && F.atoFull && F.atozonae.count < 6) F.atozonae.noRout = false;   // 12/12：組み終えてから数える
      // 11/19 クラウド kaito2（照らし：本人が一騎打ちで又兵衛を討っても「伊達勢の鉄砲に撃たれ」と出ていた）：一騎打ちで倒れた時は字を変える
      if (!F.gotoU.alive) this.gotoFell(rt, F.gotoDuelT && rt.t - F.gotoDuelT < 3 ? '水野勢の武者と槍を合わせ、小松山に討たれた' : '伊達勢の鉄砲に撃たれ、小松山に倒れた');
      else if (F.step === 3 && rt.t - F.stepT > 130) {
        // 11/18 07:40 クラウド kaito2（act bot：又兵衛は毎回ここで音もなく倒れていた）：伊達の鉄砲の一斉射の音と硝煙を立ててから倒す（通説＝片倉の鉄砲に撃たれた）
        const dg = F.dateG && !gone(F.dateG) ? F.dateG : null;
        if (dg) { rt.army.play('volley', dg.center(), 1.5); for (const u of dg.units) if (u.alive && u.type === 'gun') { const fx = F.gotoU.pos.x - u.pos.x, fz = F.gotoU.pos.z - u.pos.z, l = Math.hypot(fx, fz) || 1; rt.army.smoke(u.pos.x, u.pos.y + 1.4, u.pos.z, fx / l, fz / l); } }
        // 11/19 クラウド kaito2（照らし：本人と又兵衛の一騎打ちの最中にこの一斉射で倒れると、一騎打ちの勝ちとして本人の手柄・勝鬨になっていた）：先に一騎打ちを解く
        if (rt.army.duel && rt.army.duel.foe === F.gotoU) rt.army.duelEnd(false, '');
        F.gotoU.invuln = false; F.gotoU.hp = 0; rt.army.kill(F.gotoU, null); this.gotoFell(rt, '伊達勢の鉄砲に撃たれ、小松山に倒れた'); }
      else if (F.step === 3 && gone(F.gotoG) && gone(F.g1) && gone(F.yamada) && gone(F.furusawa) && gone(F.atozonae) && (!F.atozonae || F.atoFull)) this.gotoFell(rt, '兵を失い、小松山で力尽きた');
    }
    // 11/18 クラウド kaito2（act bot「ちょっと簡単すぎ・もっと強い奴と斬り合いたい」・受けた傷0）：
    //   瀬で薄田兼相（大坂方きっての豪傑・この瀬で討死）が隊ごと本人へ寄せ、十二歩で名乗って一騎打ちを挑む（army_duel の名乗り・間合い・鍔迫り合い）。
    //   兵の数は変えない。本人の命が六割半を切っていたら挑まない。二十四歩離れるか、討つか討たれれば元の下知へ戻す
    if (rt.army.duel && rt.army.duel.foe === F.gotoU) F.gotoDuelT = rt.t;
    if (F.step === 4 && F.susuU) this.susuDuel(rt, F.susuU);
    // 11/18 04:40 クラウド kaito2（act bot「もっと強い奴と斬り合いたい」）：小松山の段でも、古沢満興が本人へ寄せて名乗る
    // 11/18 07:45 クラウド kaito2（act bot 166秒・210秒：駆け下りた又兵衛の旗本の足軽が、本人の三歩内で的を持たず六秒立つ）：
    //   一秒ごとに、本人の三歩半内で的の無い後藤勢の兵に本人を狙わせる（一騎打ちの間は割り込まない決まりのまま）
    // 11/18 18:40 クラウド（act bot「簡単すぎ」・22人討って受けた傷0）：瀬（薄田・明石）と東岸（真田の渡り込み）の段でも同じく、本人の三歩半内で的の無い敵に本人を狙わせる
    // 12/12 09:45 重さ：組の並びは一秒ごとの見直しの時だけ作る（前は毎コマ配列を作り捨てていた・中身と刻みは同じ）
    const nearOn = F.step === 3 && !F.gotoDown || F.step === 4 || F.step === 5;
    if (nearOn && !rt.army.duel && (F.nearT = (F.nearT || 0) - dt) <= 0) {
      F.nearT = 1;
      const nearGs = F.step === 3 ? [F.g1, F.gotoG, F.yamada, F.furusawa, F.atozonae] : F.step === 4 ? F.w4 : [F.sanaR];
      const P = rt.player.u;
      if (P.alive && !P.invuln && !(P.soloFor && P.soloFor.alive)) for (const g of nearGs) if (!gone(g)) for (const u of g.units) {
        if (!u.alive || u.fleeing || u.target || u.atk || u.name || u.type === 'gun' || Math.abs(u.pos.y - P.pos.y) > 1.5 || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 3.5) continue;
        u.target = P; u.aiT = 0.8;
      }
      // 12/05 07:20 クラウド kaito2 持ち主（act bot 07:07 の三回に二回『無傷で23〜32人』・受けた傷0・受け流し1〜3回＝本人の四歩内の敵は味方の背を狙ったまま、本人に背や脇を斬られていた）：
      //   本人を狙う敵が四歩内に一人もいなければ、四歩内の後藤・瀬の敵の槍と刀から一番近い一人を本人へ向き直らせる（数も刃も変えない・命が五割を切ったら向けない）
      if (P.alive && !P.invuln && !(P.soloFor && P.soloFor.alive) && P.hp > P.maxHp * 0.5) {
        let aim = 0, best = null, bd = 16;
        for (const g of nearGs) if (!gone(g)) for (const u of g.units) {
          if (!u.alive || u.fleeing || u.name || u.type === 'gun' || Math.abs(u.pos.y - P.pos.y) > 1.5) continue;
          const d = (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2;
          if (d > 16) continue;
          if (u.target === P) aim++; else if (d < bd && !u.atk) { bd = d; best = u; }
        }
        if (!aim && best) { best.target = P; best.aiT = 1.5; }
      }
    }
    // 12/05 05:25 クラウド kaito2 持ち主（act bot 05:16・05:20 の六回に三回『無傷で十七〜二十七人』・受けた傷0。60m 内の敵の鉄砲は平均四〜五人
    //   うち高所の者が本人を狙うのは0.3〜0.5人＝小松山の後藤の鉄砲は斜面を登る本人でなく本多・水野の手を撃っていた）：
    //   駆け下りの段だけ、二秒ごとに本人の四十五m 内・射程の内で本人を狙っていない後藤勢の鉄砲から近い一人に本人を狙わせる
    //   （本人の命が七割を切ったら狙わせない・弾の重さは変えない。二人にすると 05:27 の一回が二発70で倒れた。後藤勢は山の上から寄せ手の先頭を撃ち下ろした）
    if (F.step === 3 && !F.gotoDown && (F.gunAimT = (F.gunAimT || 0) - dt) <= 0) {
      F.gunAimT = 2;
      const P = rt.player.u;
      if (P.alive && !P.invuln && P.hp > P.maxHp * 0.7) {
        const cand = [];
        for (const g of [F.g1, F.gotoG, F.yamada, F.furusawa, F.atozonae]) if (!gone(g) && !g.routed) for (const u of g.units) {
          if (!u.alive || u.fleeing || u.type !== 'gun' || u.target === P) continue;
          const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
          if (d < 45 && d < (u.range || 40) * 0.85) cand.push([d, u]);
        }
        let aimed = 0;
        for (const g of [F.g1, F.gotoG, F.yamada, F.furusawa, F.atozonae]) if (!gone(g)) for (const u of g.units) if (u.alive && u.type === 'gun' && u.target === P) aimed++;
        cand.sort((a, b) => a[0] - b[0]);
        for (const [, u] of cand) { if (aimed >= 1) break; u.target = P; u.watch = null; u.moveTo = null; u.aiT = 4; aimed++; }   // 一発撃ち終えるまで（構え・二秒の射ち）狙いを保つ
      }
    }
    // 11/18 23:20 クラウド kaito2（描かずの照らし：駆け下りの段の 104〜206秒、本人の十歩内に味方が十八〜三十五人（本多・松平の手と後続）・敵は0〜10人＝味方が本人の前を塞ぐ）：
    //   駆け下りの段は、本多の手と後続は北の肩から下りる組（後備え・山田）へ、松平の手と後続は南の肩の組（古沢）へ向ける。
    //   両の翼で受け、真ん中の又兵衛の旗本と先手は本人の組と水野で受ける。翼の相手がまだ下りていなければ元の動きのまま
    if ((F.wingT = (F.wingT || 0) - dt) <= 0) {
      F.wingT = 1.5;
      const on = F.step === 3 && !F.gotoDown;
      for (const a of [F.honda, F.matsu, ...(F.reG || [])]) {
        if (gone(a) || a.isPlayerSquad) continue;
        if (!on) { if (a._wing) { a._wing = false; a.focus = null; } continue; }
        const N = a.name.startsWith('本多'), S = a.name.startsWith('松平');
        if (!N && !S) continue;
        const c = a.center(); if (!c) continue;
        let best = null, bd = 1e9;
        for (const g of N ? [F.atozonae, F.yamada] : [F.furusawa]) if (!gone(g) && g.order !== 'flee') for (const u of g.units) {
          if (!u.alive || u.fleeing || u.name || u.noTarget) continue;
          const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < bd) { bd = d; best = u; }
        }
        if (best) { a._wing = true; a.focus = best; } else if (a._wing) { a._wing = false; a.focus = null; }
      }
    }
    // 11/18 20:30 クラウド kaito2（act bot 描かずの照らし：駆け下りの段の 140〜190秒、後藤の先手が崩れかけて本人の三十歩内に敵0〜6人のまま五十秒＝この段の本人の討ち取り1〜3）：
    //   伊達の着陣の後、本人の三十歩内の敵が四人未満のまま八秒続いたら、二の手（古沢満興の組）・後備えを頂から下ろす刻を早める（兵の数は変えない）
    // 12/28 11:20 UTC：旗本の家来が尽きたら（残りが無敵の又兵衛一人）、伊達の着陣を待たずに今（紙 docs/specs/domyoji_hata_empty_1228.md・?k1228dmhe=0 で前）
    if (!DM_HE0 && F.step === 3 && !F.gotoDown && !F.dateG && F.gotoG && (gone(F.gotoG) || F.gotoG.count <= (F.gotoU?.alive ? 1 : 0))) this.dateArrive(rt);
    // 12/28 15:50 UTC クラウド domyoji の持ち主（act bot 1424-2 の★★『123秒 印「後藤又兵衛」に着いても六秒なにも起きない』＝旗本が尽きて伊達を早めても、
    //   古沢の組は着陣の三十秒後まで下りず、その間ピンは無敵の又兵衛の上＝gotoPinHata の pick 2）：旗本が尽き又兵衛が無敵のままなら、古沢の組を今下ろす（数・強さ・出る所は同じ・早めるだけ・?k1228dmfe=0 で前）
    if (!DM_HE0 && !/[?&]k1228dmfe=0(&|$)/.test(globalThis.location?.search || '') && F.step === 3 && !F.gotoDown && F.dateG && !F.furusawa && F.gotoU?.invuln && F.gotoG && (gone(F.gotoG) || F.gotoG.count <= (F.gotoU?.alive ? 1 : 0))) this.furuDown(rt, true);
    if (F.step === 3 && !F.gotoDown && F.dateG && (F.idT = (F.idT || 0) - dt) <= 0) {
      F.idT = 1;
      const P = rt.player.u; let n = 0;
      for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct && !u.fleeing && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 30) n++;
      F.idle = n < 4 ? (F.idle || 0) + 1 : 0;
      if (F.idle >= 8) { F.idle = 0; if (!F.furusawa) this.furuDown(rt, true); else if (!F.atozonae && rt.t - F.furuT > 15) this.atoDown(rt); }
      // 12/19 12:00 UTC クラウド domyoji の持ち主（act bot 1141 の1本目 POSLOG：古沢の組は 119〜135秒に本人の二十五m 内で三十三人→八人と味方に削られ 146秒に崩れ、
      //   後備えはその後の『八秒の空き』で出て、見えない所（K712・spawn_hide）の (-85,-90) から歩くうちに又兵衛が討たれ、本人の二十五m 内の敵 0〜3 のまま四十秒）：
      //   古沢の組がそろった後に半分（二十一人）を切ったら、崩れを待たずに後備えを下ろす（数・強さ・出る所は同じ。早めるだけ・?k1219dm11=0 で前）
      if (!F.atozonae && F.furusawa && (F.furuFull || !F.furuQ) && liveOf(F.furusawa) < 21 && !/[?&]k1219dm11=0/.test(globalThis.location?.search || '')) this.atoDown(rt);
      // 12/19 12:45 UTC クラウド domyoji の持ち主（台帳 12:10 の行の【未】：本人は東の麓で又兵衛の脇に立ち、古沢の組は水野の旗を目当てに西で寄せ手と斬り合って
      //   本人の二十m 内で味方に削られて崩れる）：三秒ごとに、古沢の組の真ん中が本人の二十二m より遠い間は寄せる先と目当てを本人の所へ（逆寄せの k780WaveTick と同じ手。
      //   数・強さ・出る所は同じ・途中の徳川の兵とは行き合えば斬り合う・?k1219dm12=0 で前）
      if (F.furusawa && !gone(F.furusawa) && F.furusawa.order !== 'flee' && (F.fzPT = (F.fzPT || 0) - 1) <= 0 && !/[?&]k1219dm12=0/.test(globalThis.location?.search || '')) {
        F.fzPT = 3;
        const c = F.furusawa.center?.();
        const d = c ? Math.hypot(c.x - P.pos.x, c.z - P.pos.z) : 1e9;
        if (c && P.alive !== false && d > 22) { F.furusawa.anchor = { x: P.pos.x, z: P.pos.z }; F.furusawa.focus = P; }
        // 12:55 同じ持ち主（寄せた後の 1240 の3本目：古沢の組は 114秒に本人の二十五m 内へ三十人着いたが、二十四秒で八人に＝本人の討ち取り 1・残りは東岸の味方が討った）：
        //   本人の二十五m 内の間は、本人でない者の刃に二・五倍固く（逆寄せの波・設楽原の defMultNpc と同じ手・本人の太刀は同じ・?k1219dm13=0 で前）
        if (!/[?&]k1219dm13=0/.test(globalThis.location?.search || '')) F.furusawa.defMultNpc = d < 25 ? 2.5 : 1;
      }
      // 12/19 14:35 UTC クラウド domyoji の持ち主（台帳 12:00 の行の【未】：後備えは見えない所（spawn_hide・K712）から一秒一m 半ほどで歩き、
      //   駆け下りの段のうちに本人に届かない回がある）：古沢の組と同じ三秒ごとの寄せ先と、本人の二十五m 内の固さを後備えにも（数・強さ・出る所は同じ・?k1219dm15=0 で前）
      const az = F.atozonae;
      if (az && !gone(az) && az.order !== 'flee' && (F.azPT = (F.azPT || 0) - 1) <= 0 && !/[?&]k1219dm15=0/.test(globalThis.location?.search || '')) {
        F.azPT = 3;
        const c = az.center?.();
        const d = c ? Math.hypot(c.x - P.pos.x, c.z - P.pos.z) : 1e9;
        if (c && P.alive !== false && d > 22) { az.anchor = { x: P.pos.x, z: P.pos.z }; az.focus = P; }
        az.defMultNpc = d < 25 ? 2.5 : 1;
      }
    }
    // 12/12 10:35 クラウド domyoji の持ち主（天王寺の関所の写し・五秒ごとの組の数：駆け下りの段の 120〜175秒、先手・旗本・山田の組が十〜二十人に細り
    //   百m 内の斬り合いが 0〜10 に落ちた。古沢の組は伊達着陣の三十秒後に百二十m 先（K712）から歩き出し、着く前に又兵衛が討たれて戦わずに崩れた回があった）：
    //   一の手（先手・旗本・山田）の残りが二十四人を切ったら、刻を待たずに二の手を下ろす（数・強さ・出る所は同じ。早めるだけ。?k1212dm2=0 で前）
    if (F.step === 3 && !F.gotoDown && !F.furusawa && (F.w1T = (F.w1T || 0) - dt) <= 0 && !(globalThis.window?.__apx?.k1212dm2 === 0 || /[?&]k1212dm2=0/.test(globalThis.location?.search || ''))) {
      F.w1T = 1;
      //   下りた二の手は頂の肩（38m より遠い敵には寄らない共通の決まり）で立ち止まっていたので、水野勝成の旗を目当てに寄せ手の中へ下ろす（途中の徳川の兵とは行き合えば斬り合う）
      if (liveOf(F.g1) + liveOf(F.gotoG) + liveOf(F.yamada) < 24) { this.furuDown(rt, true); if (F.furusawa && F.mizU?.alive) F.furusawa.focus = F.mizU; }
    }
    // 11/18 19:40 クラウド kaito2（描かずの照らし：古沢の組は168秒に下りてきて、ほかの一騎打ちの間に駆け下りの段が明け、一度も名乗らず瀬の段を本人の二十歩内でうろついた）：
    //   瀬の段でも、まだ生きていれば名乗る（薄田の呼びと重ねない）
    if (F.furusawa && (F.step === 3 && !F.gotoDown || F.step === 4 && !F.susuCall && !F.susuDuelOn)) this.namedDuel(rt, F.furusawa.units[0], 'furu', ['古沢満興', '後藤又兵衛が与力、古沢満興！　小松山は一歩も渡さぬ！'], 26, 16);   // 遠くで呼ぶと味方と斬り合ううちに45秒が過ぎる（描かず 43m で止まった）
    // 12/24 08:20 UTC クラウド domyoji の持ち主（act bot --mobile 0759：討たれうるようになった薄田兼相を、本人の五十m 先で味方が討った＝名のある将 味方1。
    //   又兵衛の 12/20・12/23 と同じ手。瀬の段の後も生きていれば効かせる＝0820-2 は段の後に五十六m 先で討たれた）：本人でない者の傷は一割に・本人が七十m 内にいる間は命三割五分より下へ削らない。
    //   本人が遠ければ一割のまま（本人の居ない所の討死は残す）・数・刃・崩れは同じ・?k1224dms=0 で前
    if (F.susuU?.alive && !F.susuU.invuln && !/[?&]k1224dms=0/.test(globalThis.location?.search || '')) {
      const su = F.susuU, P = rt.player?.u, d = P?.alive ? Math.hypot(su.pos.x - P.pos.x, su.pos.z - P.pos.z) : 1e9;
      su.takeNonPlayer = d < 70 && su.hp < su.maxHp * 0.35 ? 0 : 0.1;
    }
    // 12/27 15:40 UTC クラウド domyoji の持ち主（act bot --mobile 1531：名のある将 本人10/味方2＝山田外記を本人の十二m 先・古沢満興を二十m 先で味方が討った）：
    //   又兵衛・薄田と同じ手で、後藤の与力の二人も本人が四十五m 内の間は本人でない者の傷で命三割五分より下へ削らない（遠ければ元のまま・数・刃は同じ・?k1227dmyf=0 で前）
    if (!/[?&]k1227dmyf=0/.test(globalThis.location?.search || '')) {
      const P = rt.player?.u;
      for (const g of [F.yamada, F.furusawa]) {
        const nu = g?.units?.[0]; if (!nu?.name || !nu.alive || nu.invuln) continue;
        const near = P?.alive && Math.hypot(nu.pos.x - P.pos.x, nu.pos.z - P.pos.z) < 45;
        nu.takeNonPlayer = near && nu.hp < nu.maxHp * 0.35 ? 0 : (nu._dmyfBase !== undefined ? nu._dmyfBase : (nu._dmyfBase = nu.takeNonPlayer ?? null));
      }
    }
    if (F.step === 4) {
      this.clearHorses(rt, dt, rt.player.u.pos);   // 12/05 18:20 持ち主：瀬の段も（⑥写真 280秒 owner1205_1750 で本人の前に馬上の味方が四騎）
      if (F.akPush && (F.akPushT = (F.akPushT || 0) + dt) >= 1) {   // 1/2 k0102dmak：明石の押し出しを戻す見張り（一秒に一度）
        F.akPushT = 0; const g = F.akPush, P = rt.player.u;
        if (g.count > 0) g._akSeen = true;   // 順に立つ間（count 0）は戻さない
        const c = g.routed || g._akSeen && g.count === 0 ? null : g._akSeen ? g.center() : undefined;
        if (c !== undefined && (!c || !P.alive || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 20 || Math.hypot(P.pos.x - FORD.x, P.pos.z - FORD.z) < 60)) { if (g.focus === P) g.focus = null; g.focusOnly = false; g.defMultNpc = 0; F.akPush = null; }
      }
      let live = 0; for (let i = 0; i < F.w4.length; i++) live += liveOf(F.w4[i]);   // 12/12 09:45 重さ：毎コマの閉じた関数を作らない
      if (live !== F.w4Live) { F.w4Live = live; rt.objProgress('main', `薄田・明石 ${live}人`); }   // 12/12 重さ：数が変わった時だけ札の字を作る
      // 11/19 クラウド kaito2（描かずの照らし：薄田と五十秒打ち合う最中に段の刻限 110秒が来て隊ごと崩れ、一騎打ちが「間合いが離れた」で切れた）：
      //   薄田と一騎打ちの最中は刻限を待つ（長くて百四十秒まで＝02:47 の照らしで百七十秒だと戦が 466秒に延びた）
      // 1/2 09:40 UTC クラウド domyoji の持ち主（中学生 bot --mobile 0918 の六本：瀬の段の本人の討 0〜4・on2 は討 0 のまま百二十一秒で誉田の段へ。act bot 0932 の POSLOG で
      //   薄田兼相の命が本人の居ない間に 456→260（味方の刃と水野の鉄砲）＝本人が遅れると味方が薄田を討ち、12/28 dmrv の『本人の討が四より少ない間は進めない』を薄田の死が追い越す
      //   ＝kaito 12/06『何もしなくても段が進む』）：瀬の段の間、本人でない者の刃では薄田の命を四分の一より下げない（終の段の真田の手 k1225dmf と同じ止め・本人の刃と数は同じ・
      //   止まりの備えの二百秒の刻限は残る・?k0102dmsu=0 で前）
      if (!F.susuGuard && F.susuU && !/[?&]k0102dmsu=0(&|$)/.test(globalThis.location?.search || '')) {
        F.susuGuard = true; const H = rt.army.hooks, prev = H.rescueDamage;
        H.rescueDamage = (u, a, src) => { a = prev ? prev(u, a, src) : a; return u === F.susuU && F.step === 4 && a > 0 && !(src && src.isPlayer) ? Math.min(a, Math.max(0, u.hp - u.maxHp * 0.25)) : a; };
      }
      const susuOn = rt.army.duel && rt.army.duel.foe === F.susuU;
      // 12/05 06:20 クラウド kaito2 持ち主（act bot 3回のうち2回：薄田兼相を討つと任務の札が〔済〕になり（名のある将の討ち取り＝victory_flow）、
      //   段の刻限まで二十五〜三十四秒、次の案内の無いまま残りの明石の兵と斬り合った）：薄田が討たれたら瀬の残りは崩れ、八秒で誉田の段へ
      if (F.susuU && !F.susuU.alive && F.susuDownT == null) {
        F.susuDownT = rt.t;
        for (const g of F.w4) if (!gone(g)) { g.noRout = false; g.morale = Math.min(g.morale ?? 100, 20); }
      }
      // 12/05 14:30 クラウド kaito2 持ち主（描かずの数え _dom_eastbank：東岸の段の始めの二十五〜三十秒、本人の十五m 内に敵0・三十m 内に一〜三人。
      //   写真 owner1205_1120_250s でも本人の前に敵が映らない。渡ってくる真田の足軽は段の始めに百二十m 先（K712）に立ち、着くのが三十三秒後だった）：
      //   瀬の段の終わり近く（三十秒を過ぎるか薄田が討たれた時）に、同じ一手を百二十m 先から川向こうの誉田の口（x−96）まで歩かせて待たせ（手は出さない）、
      //   東岸の段の始めにそこから渡らせる。数・刃・駆け足は同じ。新手が近くに湧く事は無い（K712 の歩きのまま）
      if (!F.sanaRPre && (rt.t - F.stepT > 30 || F.susuDownT != null)) this.sanaRPrep(rt);
      // 12/19 04:30 UTC クラウド domyoji の持ち主（act bot 0415 の★★『行き先の印に着いても六秒なにも起きない』286秒：印『薄田兼相の隊・崩れかけ』に着いたが、
      //   崩れかけた瀬の手は寄らず、段は刻限（一騎打ちの間は百四十秒）まで五十秒続いた）：瀬の手が全部崩れかけ（士気三十未満）で、本人の二十m 内に瀬の手の兵が六秒いなければ、
      //   一騎打ちの最中でない時は誉田の段へ（数・刃・刻限は同じ・?k1219dm4=0 で前）
      let quiet = false;
      if (!susuOn && !/[?&]k1219dm4=0/.test(globalThis.location?.search || '') && rt.t - F.stepT > 30 && F.w4.every((g) => gone(g) || (g.morale ?? 100) < 30)) {
        const P = rt.player.u.pos; let near = false;
        for (const g of F.w4) if (!gone(g)) for (const u of g.units) if (u.alive && (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < 400) { near = true; break; }
        if (near) F.w4QuietT = null; else { if (F.w4QuietT == null) F.w4QuietT = rt.t; quiet = rt.t - F.w4QuietT > 6; }
      } else F.w4QuietT = null;
      // 12/28 14:25 UTC クラウド domyoji の持ち主（act bot --mobile 1357・1357-2・1418：瀬の段の本人の討 0・0・3 のまま、刻限〔百十・百四十秒〕か quiet〔水野の鉄砲で両隊が崩れかけ〕で
      //   誉田の段へ進み、薄田兼相とは一度も斬り合わなかった＝kaito 12/06「何もしなくても段が進む」・K1497）：薄田が生きていて本人のこの段の討が四より少ない間は、
      //   quiet と刻限で進めない（両隊が尽きた時・薄田が討たれた時はそのまま。止まりの備えに二百秒の刻限だけ残す。数・刃・並びは同じ・?k1228dmrv=0 で前）
      const rvWait = !/[?&]k1228dmrv=0(&|$)/.test(globalThis.location?.search || '') && F.susuU?.alive && (F.k4 || 0) < 4 && rt.t - F.stepT <= 200;
      if (F.w4.every(gone) || (!rvWait && (quiet || rt.t - F.stepT > (susuOn ? 140 : 110))) || (F.susuDownT != null && rt.t - F.susuDownT > 8)) this.lateArrive(rt);
    }
    if (F.step === 5) {
      const sr = F.sanaR;
      if (sr && sr.focusOnly && (!rt.player.u.alive || gone(sr) || (() => { const c = sr.center(); return Math.hypot(c.x - p.x, c.z - p.z) < 12 || c.x > -54; })())) sr.focusOnly = false;   // 12/05：瀬の深みを越えて東岸の側（x−54 より東）に来れば的の縛りを解く（本人の十八歩前で待ち合いになった）
      // 12/25 02:55 UTC クラウド domyoji の持ち主（act bot --mobile POSLOG 0250：352秒に真田の足軽十五人が本人 (-1,-9) に着き、七秒で十人を行軍の列と水野勝成の手が討った＝本人の討1。
      //   三倍固くしても十八人の列と水野の手に囲まれて溶けた）：真ん中が本人の二十m 内の間は、本人でない者の刃に八倍固く（古沢の組と同じ寄った間だけの手・本人の刃と数は同じ・?k1225dmt=0 で前）
      // 12/25 03:50 UTC クラウド domyoji の持ち主（0311：息の尽きた本人が避けで退き、真田の足軽が追って二十m の外へ出た間に味方が討った＝東岸の段の討0）：
      //   渡る間に本人を的に持たせ続ける三十六歩（下の三の照らし）と同じ輪にそろえる。
      //   04:10 同じ回の照らし（POSLOG 0400 で army.kill を包んだ：八倍でも、本人が命34 で避けて息を整える二十秒に、行軍の列と本多忠政の手の刃（strike→damage）で十人が討たれた）：
      //   輪の内は二十五倍（味方とは斬り合うが、本人が戻るまで溶けない・本人の刃と数は同じ・?k1225dmo=0 で二十m 八倍）
      if (sr && !gone(sr) && sr.defMultNpc && !/[?&]k1225dmt=0/.test(globalThis.location?.search || '')) { const c = sr.center(), o = /[?&]k1225dmo=0/.test(globalThis.location?.search || ''); sr.defMultNpc = rt.player.u.alive && Math.hypot(c.x - p.x, c.z - p.z) < (o ? 20 : 36) ? (o ? 8 : 25) : 3; }
      // 04:20 同じ回の三の照らし（POSLOG 0406：二十五倍でも、本人の三十六m 内で行軍の列と松平忠明の後続に七秒で七人が討たれた＝刃の倍を通らない
      //   武器ごとの致命傷（lethal.js の一太刀）で倒れていた）：輪の内の間だけ、本人でない者の傷は命の四分の一で止める（本人が来れば討てる・離れれば前のまま・?k1225dmf=0 で前）
      if (sr && !F.srRescue && !/[?&]k1225dmf=0/.test(globalThis.location?.search || '')) {
        F.srRescue = true; const H = rt.army.hooks, prev = H.rescueDamage;
        H.rescueDamage = (u, a, src) => { a = prev ? prev(u, a, src) : a; return u.group === F.sanaR && F.sanaR.defMultNpc === 25 && a > 0 && !(src && src.isPlayer) ? Math.min(a, Math.max(0, u.hp - u.maxHp * 0.25)) : a; };
      }
      // 12/05 クラウド kaito2 持ち主（act bot 3回に2回、東岸の段の本人の討ち取り0・POSLOG：渡ってくる真田の足軽が瀬の真ん中 x−52 で四十秒止まり、
      //   二十六歩まで出る水野の手に川の中で削られて、東岸の本人 x−26 へ一人も着かなかった）：赤備えが渡りきって本人に当たるまでは、水野の手は岸の際（八歩）で待つ
      // 12/05 同じ回の二の照らし（駆け足にした後も、瀬の真ん中 x−54 で水野の鉄砲組の弾を受け、渡河中の弾の足止めと動揺で崩れて西へ戻った）：
      //   鉄砲の煙にまぎれて渡る間（本人の十二歩内に来るまで）は、味方の誰の的にもならない。本人に当たれば元へ戻す（兵の数・刃は変えない）
      if (sr) for (const u of sr.units) {
        if (sr.focusOnly && u.alive && !u.fleeing && !u.noTarget) { u.noTarget = true; u._crossNT = true; }
        // 三の照らし（弾を外した後も、瀬の真ん中 x−54 で本人を的から外して四十秒立った）：渡る間は本人の三十六歩内の者に本人を的に持たせ続ける（遠くで的を持たせると行軍が止まる）
        if (sr.focusOnly && u.alive && !u.fleeing && !u.target && !u.atk && rt.player.u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 36) { u.target = rt.player.u; u.aiT = 0.8; }
        else if (u._crossNT && (!sr.focusOnly || !u.alive || u.fleeing)) { u.noTarget = false; u._crossNT = false; }
      }
      // 五の照らし（渡った後、岸の際 x−48 で本人を的にしたまま四十秒立った＝持ち場が瀬の中に残っていた）：瀬を越えたら一秒ごとに持ち場を本人の足元へ移す
      if (sr && !gone(sr) && sr.order === 'attack' && (F.srT = (F.srT || 0) - dt) <= 0) { F.srT = 1; const c = sr.center(); if (c && c.x > -60 && rt.player.u.alive) { sr.anchor = { x: p.x, z: p.z }; sr.dest = null; } }
      // 1/2 06:35 UTC クラウド domyoji の持ち主（act bot --mobile 描かず 0616・0624 の探り：東岸の段の真田の足軽が誉田の口 x−96 から x−72〜−84 まで五十秒かけて這い、
      //   move と attack を行き来して本人の四十〜五十m 先で止まった＝本人は敵の居ないまま立ち、勝ちの口（jibunGate）が本人の討を待って段が六十秒から百三十三秒に延びた）：
      //   渡る間（focusOnly）で瀬の西（x−60 より西）に居る間は、一秒ごとに下知を attack・行き先を東岸の旗の前・駆け足に戻す（数・刃・寄せる相手は同じ・?k0102dmsr=0 で前）
      if (sr && !gone(sr) && sr.focusOnly && rt.player.u.alive && (F.srW = (F.srW || 0) - dt) <= 0 && !/[?&]k0102dmsr=0/.test(globalThis.location?.search || '')) {
        F.srW = 1; const c = sr.center();
        if (c && c.x < -60) { sr.order = 'attack'; sr.dest = { x: FORD.x + 12, z: FORD.z }; sr.speed = Math.max(sr.speed || 0, 3.2); sr._k712Walk = false; }
      }
      if (sr && !F.sanaRSaid && !gone(sr) && sr.center().x > -66) { F.sanaRSaid = true; rt.say('足軽', '赤備えが瀬を渡ってくるぞ！', 3); }
      // 四の照らし（渡りきった後、二十六歩まで出る水野の手と鉄砲組に二人討たれただけで九人が崩れ、本人に当たらず西へ退いた）：
      //   渡ってきた赤備えは四人に減るまで崩れない。水野の手は渡りきった後も十四歩まで（岸を固める・本人の前を取らない）
      if (!gone(F.miz)) F.miz.aggro = sr && !gone(sr) ? (sr.focusOnly ? 8 : 14) : 26;
      if (sr && !gone(sr) && !sr._nrDone) { if (sr.count > 3) { sr.noRout = true; sr.morale = Math.max(sr.morale, 60); } else { sr._nrDone = true; sr.noRout = false; } }
      // 12/05 08:20 クラウド kaito2 持ち主（⑥写真 300秒 owner1205_0740_300s_874x402.jpg：東岸の段、本人の二歩内に水野勝成・松平忠明の馬上の将が立ち、
      //   倒れた薄田の騎馬と使番の馬が三m 内に重なって本人が隠れた）：馬上の味方は本人の四歩内に入ったら外へ歩かせ（斬り合いの最中は除く・数と刃は同じ）、
      //   倒れて四秒を過ぎた馬が本人の三m 内にあれば静かに薄れさせる（一秒に一度）
      this.clearHorses(rt, dt, p);
      // 12/05 08:40 クラウド kaito2 持ち主（act bot 0809 の3回に2回『無傷で38・39人』・受け流し1〜3回。東岸の段で討13、真田の鉄砲は水野の列へだけ撃ち本人は撃たれない）：
      //   東岸の段の間、十八〜七十歩の真田の鉄砲が五〜八秒ごとに二、三挺そろえて本人を撃つ（数・弾の重さ0.4は同じ。命が七割五分を切ったら撃たない。徳川編 k13 の hondaFire と同じ形）
      if (F.sanaG && !gone(F.sanaG) && (F._sfT = (F._sfT ?? 4) - dt) <= 0) {
        F._sfT = 5 + Math.random() * 3;
        const P = rt.player.u;
        if (P.alive && P.hp >= P.maxHp * 0.75) {
          const ready = [];
          for (const u of F.sanaG.units) {
            if (!u.alive || u.type !== 'gun' || u.reload || u.fleeing) continue;
            const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
            if (d > 18 && d < 70) ready.push([d + Math.random() * 12, u]);
          }
          ready.sort((a, c) => a[0] - c[0]);
          // 12/05 18:30 クラウド domyoji の持ち主（act bot 1811・1814 の6本に2本『無傷で15・28人』。東岸の段は四十五秒ほどで、真田の鉄砲十一挺は水野の列へ撃って玉込め中が多く、
          //   本人がまだ無傷の間も揃う一挺が無い回があった）：無傷の間は、玉込め中の一挺（十八〜七十歩の一番近い者）が込め終えた玉で本人を待っていた事にする（挺の数・弾の重さは同じ）
          if (P.hp >= P.maxHp * 0.98 && !ready.length) {
            let best = null, bd = 1e9;
            for (const u of F.sanaG.units) {
              if (!u.alive || u.type !== 'gun' || u.fleeing) continue;
              const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
              if (d > 18 && d < 70 && d < bd) { bd = d; best = u; }
            }
            if (best) { best.reload = null; best.cd = 0; ready.push([bd, best]); }
          }
          // 12/05 17:25 クラウド domyoji の持ち主（act bot 1717：275秒 達成『22人を無傷』・受け流し3・東岸の段六十秒で傷0。先を狙っても散りで外れ続けた）：
          //   本人がまだ傷を負っていない（命が九割八分以上）間は、一斉の中の一挺だけ狙い澄ます（K708 の _k708Sure・柵や人に当たれば止まる。弾の重さ・挺の数は同じ）
          const sure = P.hp >= P.maxHp * 0.98;
          ready.slice(0, 2 + (Math.random() < 0.5 ? 1 : 0)).forEach(([, u], k) => rt.after(k * 0.3, () => {
            if (!u.alive || u.fleeing || !P.alive || P.hp < P.maxHp * 0.75 || F.ending) return;
            // 12/05 15:45 クラウド domyoji の持ち主（act bot 1514 の一本が『無傷で32人』・傷0。数えると真田の二、三挺は撃っている（4/4・7/7）が、
            //   動く本人の今の居場所へ撃つので当たらない）：弾の飛ぶ間（一六〇歩/秒）に本人が進む分だけ先を狙う（徳川編 k13 の hondaFire と同じ形。挺の数・弾の重さは同じ）
            const fl = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) / 160, v = P.vel || { x: 0, z: 0 };
            const aim = { x: P.pos.x + v.x * fl, y: P.pos.y, z: P.pos.z + v.z * fl };
            u.gunAmmo = Math.max(u.gunAmmo ?? 20, 1);
            u.heading = Math.atan2(aim.x - u.pos.x, aim.z - u.pos.z);
            if (u.mesh) u.mesh.rotation.y = u.heading;
            if (sure && k === 0 && P.hp >= P.maxHp * 0.98) u._k708Sure = true;
            if (rt.army.fireGun(u, P, null, aim)) rt.army.startReload(u);
            u._k708Sure = false;
          }));
        }
      }
      const left = Math.max(0, Math.ceil(F.holdEnd - rt.t));
      if (left !== F.holdLeft) { F.holdLeft = left; rt.objProgress('hold', `豊臣勢が退くまで ${left}秒`); }   // 12/12 重さ：一秒ごとに
      if (left <= 0) this.win(rt);
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    // 12/28 14:00 UTC クラウド domyoji の持ち主（act bot --mobile 1351：終の逆寄せの二波目・三波目が本人の百四〜百八m 先のまま、出て十三〜十四秒で『了本』＝
    //   本人が前の波の残りを五人討っただけで次の波へ進み、二つの波と一度も斬り合わなかった。k780_jikan の波の『本人の討』は stats.kills の差で、どの組の兵かを見ない）：
    //   逆寄せの間、本人が今の波の組でない敵を討った時は、その波の数えの元（W.k0）を一つ上げる＝今の波の兵を討った数だけで波が替わる（波の数・強さ・刻は同じ・?k1228dmwk=0 で前）
    if (k && k.isPlayer && v.team !== 0 && !/[?&]k1228dmwk=0(&|$)/.test(globalThis.location?.search || '')) { const W = rt._k780j?.wave; if (W && W.g && v.group !== W.g) W.k0 = (W.k0 || 0) + 1; }
    // 11/18 07:20 クラウド kaito2（⑥の悪い所③：200秒に敵の数が 1,600→575 と速く減り、小松山に本物の兵が百人立つうちに二千八百が尽きた）：
    //   小松山の後藤勢の本物は五組で百五十二人。一人討つごとに 2800/152≒18人 減らす（瀬・東岸の後詰は 25人のまま）
    if (v.team === 1 && k && k.isPlayer && F.step === 4) F.k4 = (F.k4 || 0) + 1;   // 12/28 dmrv：瀬の段の本人の討
    if (v.team === 1) { F.ek = (F.ek || 0) + 1; F.eLoss = (F.eLoss || 0) + (F.step >= 4 ? 25 : 18); } else F.ak = (F.ak || 0) + 1;
    if (v.type === 'busho' && v.team === 1) {
      if (v === F.gotoU) return;
      if (!(k && k.isPlayer)) rt.banner(`${v.name}、討死`, '道明寺の河原に倒れる');
      if (v.group) { v.group.noRout = false; v.group.morale -= 35; }
    }
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (g.team !== 1) return;
    if (g === F.g1) rt.say('足軽', '後藤の先手が崩れたぞ！', 2.5);
    else if (g === F.sanaG) return;
    else rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },
};

// 両軍の総勢（戦国大名に合わせ、徳川 二万三千、豊臣 一万二千。はじめは後藤の二千八百だけ。後詰は遅れて着く）
domyoji.force = (rt) => {
  const F = rt.flags;
  const arrived = 2800 + (F.step >= 4 ? 3600 : 0) + (F.step >= 5 ? 5600 : 0);
  return { a: Math.round(23000 - (F.ak || 0) * 40), a0: 23000, b: Math.max(0, arrived - (F.eLoss || 0)), b0: 12000 };
};
domyoji.canSkip = (rt) => (rt.phase === 'fog' && rt.t > 3 ? '寄せの下知まで待つ' : '');
domyoji.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
// 12/05 04:25 クラウド kaito2 持ち主（act bot 276秒★★：瀬の段 (-108,9) で遠くの備五人が move・行き先無しのまま一点に重なった）：共通の散らしを move の組にも効かせる
domyoji.stackMove = true;
// 12/25 07:20 UTC クラウド domyoji の持ち主（04:55 の【未】『兵が戦場の外 味方の侍 (-210,9)・(-219,-107)』の根）：共通の後詰（battle.js updateReserves）の
//   初めの二人を共通の隠し（spawn_hide.js）が端の群れへ移す時、持ち場（g.anchor）から測った差で動かし、端の外へ置いていた（高遠 4816 と同じ根）。
//   高遠・賤ヶ岳・天王寺岡山と同じ共通の口 f11Edge（このコマに出た兵の真ん中から測る）を立てる。?f11edge=0 で前
domyoji.f11Edge = true;
// 12/25 07:40 UTC 同じ持ち主（act bot 0715・0719：終の逆寄せの一波目で命が二割二分を切り、共通の『退』で 421・354秒に締まった＝十二〜十八分に届かない）：
//   天王寺・越前と同じ口で、逆寄せの始め（組頭の「槍を揃えよ」）に傷を縛り息を整える＝命を七割まで戻す（波の数・強さ・刻は同じ・?k1225dmk=0 で前）
domyoji.k780Start = (rt) => {
  const u = rt.player?.u; if (!u?.alive || /[?&]k1225dmk=0/.test(globalThis.location?.search || '')) return;
  // 12/25 11:50 UTC 同じ持ち主（act bot 0940：一波目の四十六秒で命が二割二分を切り 427秒の『退』＝七割では一波目の侍大将〔二倍の刃〕に間に合わない）：
  //   賤ヶ岳と同じく命を八割五分・息を六割へ（波の数・強さ・刻は同じ・?k1225dmk2=0 で七割のまま）
  const k2 = !/[?&]k1225dmk2=0/.test(globalThis.location?.search || ''), f = k2 ? 0.85 : 0.7;
  if (u.hp < u.maxHp * f) { u.hp = u.maxHp * f; if (u.wounds) u.wounds.bleed = 0; }
  const P = rt.player; if (k2 && P?.maxSta && P.sta < P.maxSta * 0.6) { P.sta = P.maxSta * 0.6; P.winded = false; }
};
// 12/19 23:45 UTC クラウド domyoji の持ち主：ここにあった 12/12 12:25 の k780WavePlace（?k1212wp）は、下の 12:45 の同じ名の物（?k1212dm3・?k1219dme）に上書きされて一度も使われていなかった＝消した（動きは同じ）
// 12/12 05:00 クラウド domyoji の持ち主（重さ・描かずの引っかかり測り：段の途中で出る名のある将の馬つきの形を一コマで作る＝195秒 薄田 35ms・305秒 真田 59ms）：
//   支度で形を温めて取り置く（army_reserve.js warmNamedLater の口 def.namedLater）。姿の鍵は出る時と同じ（dress の重ね）。姿・数・強さ・出る刻は同じ。?apx nof41busho で前
domyoji.namedLater = [
  { type: 'busho', faction: 'toyotomi', o: { ...TOYO, name: '薄田兼相', horse: true, invuln: true, hat: 'kabuto_m', haori: 0x4a2a1a } },
  { type: 'busho', faction: 'toyotomi', o: { ...SANADA, name: '真田信繁', horse: true, invuln: true, hat: 'kabuto', haori: 0x8e1f16, flagScale: 1.3 } },
  // 12/12 06:58 持ち主（_f19 の addUnit 測り：118秒 伊達着陣の片倉重長〔馬つきの侍〕一人 32ms＝この戦の一番長いコマ）：同じく支度で温める（味方・姿は出る時と同じ）
  { type: 'samurai', team: 0, faction: 'tokugawa', o: { ...DATE, name: '片倉重長', invuln: true, horse: true, hat: 'kabuto_m', haori: 0x1a1a2a } },
];
domyoji.sides = { a: { name: '徳川方（大和口）', mon: 'tokugawa' }, b: { name: '豊臣方', mon: 'toyotomi' } };
domyoji.date = (rt) => {
  const F = rt.flags;
  const w = F.fog > 0.6 ? '朝霧' : F.fog > 0 ? '霧が晴れていく' : '晴';
  const t = rt.t < 120 ? '朝' : rt.t < 260 ? '昼' : '昼下がり';
  return `慶長二十年五月六日　夏・${w}・${t}`;
};
domyoji.history = '慶長二十年（元和元年）五月六日、大坂夏の陣の道明寺の戦い。冬の陣の和睦で堀を埋められた豊臣方は、城を出て戦うほかなかった。後藤又兵衛（基次）は二千八百ほどで夜のうちに石川を渡り、小松山に登って、大和口から来た水野勝成・本多忠政・松平忠明・伊達政宗らの徳川勢を迎え撃った。濃い霧のため、あとに続くはずの真田信繁・毛利勝永らは遅れ、又兵衛は数時間の奮戦の末に討ち死にした。遅れて着いた薄田兼相も討ち死にし、明石全登は傷を負った。昼すぎ、真田勢は誉田の辺りで伊達勢を押し返したのち、大坂城からの下知で兵をまとめて退いた。「関東勢百万と候え、男は一人もなく候」は、この退き際に信繁が言ったと伝わる言葉である。';

// 12/12 17:25 UTC クラウド domyoji の持ち主（act bot 1708：終の逆寄せ〔k780_jikan〕七つの波が本人の四〜十三m まで来ても波からの討0・六分半で討1＝
//   逆寄せの間は決着の後の退き〔b.withdrawal〕が立ち、playbot は botBrain を呼ばず退き足で離れていた。徳川編の道明寺〔k13WaveBot〕と同じ手）：
//   波の間は一番近い波の兵を迎えて突く。ほかは共通の退き足と同じ（?k1212dm11=0 で前）
const DMH = {};
function dmWaveBot(b, inp, goTo) {
  const p = b.player, u = p.u, ps = DMH.ps, cs = DMH.cs;
  const J = b._k780j, wg = J && !J.done && J.wave?.g;
  if (!wg || !ps || !cs || /[?&]k1212dm11=0/.test(globalThis.location?.search || '')) return false;
  // 17:35 同じ持ち主（後の 1712 の3本：波へ斬り込み続けて命が二割を切り『退』で七分に締まった）：命が半分を切れば下がって八割まで息を継ぐ（人の遊び方と同じ）
  if (dmRest(b)) return false;
  let t = null, best = 45;
  for (const e of wg.units) {
    if (!e.alive || e.gone || e.fleeing || e.dying || e.noTarget || !cs(p, e)) continue;
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d < best) { best = d; t = e; }
  }
  // 08:40 同じ持ち主（0822 の3本：締 討 16・12・15。逆寄せの数えで本人は波の真ん中から十四〜六十m に留まり、波は東岸の味方に討たれて二十二→五人）：
  //   波の間は四十五m より遠くても、生きた波の兵の真ん中へ寄る（徳川編の道明寺と同じ手・?k1219dr=0 で前）
  if (!t && !/[?&]k1219dr=0/.test(globalThis.location?.search || '')) {
    let sx = 0, sz = 0, n = 0;
    for (const e of wg.units) if (e.alive && !e.gone && !e.fleeing && !e.dying && !e.noTarget) { sx += e.pos.x; sz += e.pos.z; n++; }
    if (!n) return false;
    inp.guardHold = false;
    const lim = b.world?.def?.moveLim || 176;
    goTo(p, inp, Math.max(-lim, Math.min(lim, sx / n)), Math.max(-lim, Math.min(lim, sz / n)), 3);
    if (p.sta > p.maxSta * 0.6) inp.runHeld = true;
    return true;
  }
  if (!t) return false;
  if (p.lock && p.lock !== t) inp.e.add('KeyQ');
  inp.guardHold = false;
  p.yaw = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
  // 12/19 08:25 UTC クラウド domyoji の持ち主（10856・11207 の続き：終の逆寄せの本人の討ち取りが三本で 5・11・13）：徳川編の道明寺（k13WaveBot・0753 の数え）と同じ元
  //   ＝太刀の bot は二・二m で足を止め太刀の届く一・九m に入らず、波の兵はみな本人を狙うので『隙を待つ』突きもほぼ出ない。
  //   太刀は一・五m まで詰め、八m より遠く気力が六割より多い間は走って寄り、命が半分より多い間は届けば隙を待たずに突く（遊び手の側だけ・波の数と強さは同じ・?k1219dr=0 で前）
  const dr = !/[?&]k1219dr=0/.test(globalThis.location?.search || '');
  const stopR = dr && p.weapon === 'sword' ? 1.5 : 2.2;
  if (best > stopR) goTo(p, inp, t.pos.x, t.pos.z, stopR); else inp.k.delete('KeyW');
  ps(p, inp, t, best, true);
  if (dr && best > 8 && p.sta > p.maxSta * 0.6) inp.runHeld = true;
  if (dmKeepStrike(b) && best < (p.weapon === 'sword' ? 1.9 : 2.8) && cs(p, t) && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35 &&
      (p.weapon === 'sword' || (!p.guard && p.time - (p.guardOffT ?? -9) > 0.45))) inp.leftPressed = true;
  return true;
}
// 波の間で命が半分より多ければ、共通の act の癖（本人を狙う刃が十m 内にいれば受けるだけ）に突きを消させない（playbot.js def.botKeepStrike・?k1219dr=0 で前）
function dmKeepStrike(b) {
  if (/[?&]k1219dr=0/.test(globalThis.location?.search || '')) return false;
  const u = b.player?.u, J = b._k780j;
  return !!(u?.alive && u.hp > u.maxHp * 0.5 && J && !J.done && J.wave?.g);
}
domyoji.botKeepStrike = dmKeepStrike;
// 17:45 同じ持ち主（POSLOG：波の兵が四m まで来ても共通の避け足〔survive の『囲まれた・一人で離れた』〕で退き続けて討0）：
//   信貴山の botDuel（波の間は受けて立つ）を試したが、二十余人の波を一人で受けると命が二割を割り『退』で七〜九分に締まった（1725・1730・1734 の各3本）＝入れない。
//   息継ぎの見極めは避け足の間も回す
function dmRest(b) {
  const u = b.player.u;
  if (u.hp < u.maxHp * 0.5) b.dmWaveRest = true;
  if (b.dmWaveRest && u.hp > u.maxHp * 0.8) b.dmWaveRest = false;
  return !!b.dmWaveRest;
}
domyoji.botWithdraw = (b, inp, { goTo }) => {
  if (dmWaveBot(b, inp, goTo)) return;
  const p = b.player, u = p.u, g = b.withdrawal?.guard;
  const foe = b.army.nearestEnemy(u, 40, (o) => !o.fleeing && !o.noTarget && !o.isStruct);
  const own = g && g.team === u.team, c = own ? g.center() : u.pos;
  const dx = own ? g.fleeDir.x : foe ? u.pos.x - foe.pos.x : -Math.sin(p.yaw);
  const dz = own ? g.fleeDir.z : foe ? u.pos.z - foe.pos.z : -Math.cos(p.yaw);
  const d = Math.hypot(dx, dz) || 1, lim = b.world?.def?.moveLim || 176;
  goTo(p, inp, Math.max(-lim, Math.min(lim, c.x + dx / d * 40)), Math.max(-lim, Math.min(lim, c.z + dz / d * 40)), 3);
};
// 12/19 06:05 UTC クラウド domyoji の持ち主（act bot 0558 の 265秒 倒れ★★＝11140 と同じ形：瀬の段 249〜257秒、鉄砲・弓を避ける横走り〔playbot の cover〕が
//   八秒続いて本人を (-20,-8) から (-50,-25) の薄田・明石の隊の真ん中（二十五m 内に敵五十一）へ運び、囲まれて二秒で命百→二十一）：
//   瀬の段で本人の二十五m 内に刃の敵が六人より多い間は、避け足を足さない（戦の頭の受けと寄せに任せる。雑賀③・樫井と同じ def.botNoCover・?k1219dc=0 で前）
domyoji.botNoCover = (b) => {
  if (/[?&]k1219dc=0/.test(globalThis.location?.search || '')) return false;
  const u = b.player.u, J = b._k780j; let n = 0;
  // 08:10 同じ持ち主：逆寄せの間も、命が六割より多ければ同じ（波から横走りで離れない・botDuel と組む・?k1219dd=0 で前）
  const wave = J && !J.done && J.wave?.g && u.hp > u.maxHp * 0.6 && !/[?&]k1219dd=0/.test(globalThis.location?.search || '');
  if (b.phase !== 'river' && !wave) return false;
  b.army.forNear(u.pos.x, u.pos.z, 25, (o) => { if (o.alive && o.team !== u.team && !o.fleeing && !o.isStruct && !o.noTarget && o.type !== 'gun' && o.type !== 'bow') n++; });
  return n > 6;
};
// 12/19 08:10 UTC クラウド domyoji の持ち主（台帳 11202 の未『終の逆寄せの本人の討ち取り 5・11・13』・POSLOG 0755：波の二十二人が本人の二十五m 内まで来ても、
//   命百のまま共通の避け足〔避〕と庇い足〔庇〕で東へ六十m まで退き、波は行軍の列・忠輝の旗本に討たれた）：
//   逆寄せの間、命が六割より多く八m 内に刃の敵が居れば退かずに受けて立つ（徳川編の道明寺 k13_domyoji.botDuel と同じ口。12/12 17:45 の試しは東岸の手の寄せ〔dm12〕の前。
//   囲まれた〔四歩半の内に三人〕時は前の通り退く。遊び手の側だけ・敵は弱めない・?k1219dd=0 で前）
domyoji.botDuel = (b) => {
  if (/[?&]k1219dd=0/.test(globalThis.location?.search || '')) return false;
  const u = b.player?.u, J = b._k780j;
  if (!u?.alive || u.hp <= u.maxHp * 0.6 || !(J && !J.done && J.wave?.g)) return false;
  // 12/19 11:20 UTC クラウド domyoji の持ち主（POSLOG 1108：逆寄せの間 本人の命は百のままなのに、波が四歩半の内に三人来ると〔囲まれた〕共通の避け足で離れ、
  //   波二十余人は十〜二十秒で味方に溶けて本人の討0〜2・act bot 1056 の★「斬り合う相手が少なくて退屈」）：命が八割五分より多い間は囲まれても受けて立つ（遊び手の側だけ・敵は弱めない・?k1219dm9=0 で前）
  const brave = u.hp > u.maxHp * 0.85 && !/[?&]k1219dm9=0/.test(globalThis.location?.search || '');
  if (u.mobbed && !brave) return false;
  let ring = 0;
  b.army.forNear(u.pos.x, u.pos.z, 4.5, (o) => { if (o.alive && o.team !== u.team && !o.fleeing && !o.isStruct && !o.noTarget && o.type !== 'gun' && o.type !== 'bow') ring++; });
  if (ring >= 3 && !brave) return false;
  return !!b.army.nearestEnemy(u, 8, (o) => !o.fleeing && !o.noTarget && !o.isStruct && o.type !== 'gun' && o.type !== 'bow');
};
// 12/20 03:50 UTC クラウド domyoji の持ち主（台帳 11879 の未『波が本人の四m 内にいても四十〜六十秒振らない』・POSLOG 0339：波の間の dmWaveBot の数え〔一番近い波の兵が間合いの外＝far〕が
//   九割・波の兵が三・五〜五m に付いたまま本人は二十秒で四十m 東へ退いた。最後の一言の前の手を数えると、六m 内に波の兵がいるコマの七割で前へ歩かず・三割で向きが一ラジアンより外れていた
//   ＝dmWaveBot の寄せ〔goTo〕を後の癖・避け足が上書きしていた）：
//   波の間で命が半分より多ければ、最後の一言〔def.botSteer〕で六m 内の一番近い波の兵へ向いて寄り、届けば突く（遊び手の側だけ・敵の数と強さは同じ・?k1220dmst=0 で前）
domyoji.botSteer = (b, inp) => {
  if (!dmKeepStrike(b) || b.dmWaveRest || /[?&]k1220dmst=0/.test(globalThis.location?.search || '')) return;
  const p = b.player, u = p.u, cs = DMH.cs, wg = b._k780j.wave.g;
  if (!cs || p.catching) return;
  let t = null, best = 6;
  for (const e of wg.units) {
    if (!e.alive || e.gone || e.fleeing || e.dying || e.noTarget || !cs(p, e) || Math.abs(e.pos.y - u.pos.y) > 3) continue;
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d < best) { best = d; t = e; }
  }
  if (!t) return;
  // 03:55 同じ持ち主（act bot 0345：命五割の下まで寄せ続け、波と鉄砲・弓に削られて二割を切り『退』で九分十四秒に締まった）：
  //   命が七割より少ない時と、八割五分より少なく三m 内に波の刃が三人より多い時は寄せない（前の通り共通の受けと避け足に任せる）
  if (u.hp < u.maxHp * 0.7) return;
  if (u.hp < u.maxHp * 0.85) {
    let n = 0;
    for (const e of wg.units) if (e.alive && !e.fleeing && !e.dying && e.type !== 'gun' && e.type !== 'bow' && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 3) n++;
    if (n > 3) return;
  }
  p.yaw = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z); inp.axis = null;
  for (const k of ['KeyS', 'KeyA', 'KeyD']) inp.k.delete(k);
  const reach = p.weapon === 'sword' ? 1.9 : 2.8;
  if (best > reach * 0.8) inp.k.add('KeyW'); else inp.k.delete('KeyW');
  if (best < reach && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35 &&
      (p.weapon === 'sword' || (!p.guard && p.time - (p.guardOffT ?? -9) > 0.45))) inp.leftPressed = true;
};
// 素直な遊び手：霧の間は水野の旗のそばで戦い、小松山では後藤勢へ、薄田が来れば瀬へ、最後は東岸で待つ
domyoji.botBrain = (b, inp, { goTo, patientStrike, canStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  DMH.ps = patientStrike; DMH.cs = canStrike;
  if (u.alive && dmWaveBot(b, inp, goTo)) return;
  inp.k.delete('KeyW');
  if (!u.alive || F.ending) return;
  if (u.hp < u.maxHp * 0.6) b.botRest = true;
  if (b.botRest && u.hp > u.maxHp * 0.85) b.botRest = false;
  const lead = F.mizU.pos;
  if (b.botRest) { inp.guardHold = false; goTo(p, inp, lead.x + 12, lead.z, 2); return; }
  // 1/2 12:20 UTC クラウド domyoji の持ち主（act bot 1158-3・1204-5 の POSLOG 0.5秒：小松山の寄せ〜山の段で本人が (70,-1)〜(57,-14) に十〜二十秒立ち、
  //   二十五m 内に敵二十〜四十人・一番近い敵 8〜13m のまま討ち取りが止まり、鉄砲と弓で命 100→65。11:08 の行の九十秒で倒れた本と同じ所）：
  //   bot の頭が的を拾う輪が十二m（霧の間は水野から二十二m 内の者だけ）で、輪のすぐ外の後藤勢を拾わず水野の脇へ戻っていた＝遊ぶ人なら寄せて突く。
  //   山の段（番 2・3）は輪を十八m に、霧の間も本人の六m 内の者は水野から遠くても拾う（bot の頭だけ・戦の中身と毎コマの仕事は同じ・?k0102dmbe=0 で前）
  const BE = !/[?&]k0102dmbe=0/.test(globalThis.location?.search || '');
  const e = b.army.nearestEnemy(u, F.step >= 2 ? (BE && F.step <= 3 ? 18 : 12) : 7, (o) => !o.fleeing && !o.invuln && o.pos.x > -58 && (F.fog < 0.25 || Math.hypot(o.pos.x - lead.x, o.pos.z - lead.z) < 22 || (BE && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 6)));
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.6) inp.k.add('KeyW');
    if (d < 3.2 && Math.random() < 0.5) inp.leftPressed = true;
    inp.guardHold = (b.army.threats || []).length > 0 && Math.random() < 0.85;
    return;
  }
  inp.guardHold = false;
  if ((F.step === 2 || F.step === 3) && F.fog < 0.3) { const t = [F.g1, F.gotoG].find((g) => !gone(g)); if (t) { const c = t.center(); goTo(p, inp, c.x, c.z, 2); return; } }
  if (F.step === 4) { const t = F.w4.find((g) => !gone(g)); if (t) { const c = t.center(); if (c.x > -56) { goTo(p, inp, c.x, c.z, 2); return; } } goTo(p, inp, FORD.x + 12, FORD.z, 3); return; }
  // 12/05 クラウド kaito2 持ち主：東岸の段は旗（x−32）の前で待つ（前は x−24＝水野の鉄砲組の列の後ろで、渡ってきた赤備えが鉄砲組に当たって本人に来なかった）
  if (F.step >= 5) { goTo(p, inp, FORD.x + 8, FORD.z, 3); return; }
  goTo(p, inp, lead.x + 5, lead.z + 2, 3);
};

export { domyoji };
// 12/12 12:45 UTC クラウド domyoji の持ち主（本物らしさ・布陣：東岸の段の終わりの共通の逆寄せ〔k780_jikan の『取って返す新手』〕は出所が無く、
//   描かずの見張りで (46,69) ＝徳川の陣の後ろ（小松山の東）から湧き、水野の手が旗から三十m 東へ引かれていた）：
//   東岸の段（番 5）の波は石川の西（誉田の豊臣の側・本人の百m 西）から瀬を渡らせ、三秒ごとに寄せる先を本人の辺りへ（天王寺と同じ口・数と強さは同じ・?k1212dm3=0 で前）
// 12/19 11:05 UTC クラウド domyoji の持ち主（台帳の未『終の段 440〜658秒 徳川方の弓・足軽が西の端 (-177,-24〜7) に立ち続ける』★★★）：描かずの端の見張り（_t05_edgetrace）で
//   端に立つのはみな『取って返す新手』（号令 attack・持ち場 (-205,-8)→(-176,-4)）＝本人が x−105 より西にいる時、出所の「本人の百m 西」が端 −176 の外になり、
//   兵は端に留められて十〜四十秒並んでいた → 出所の x を端の十二m 内（−164）までに収める（波の数・強さ・寄せ先は同じ・?k1219dme=0 で前）
const DME_OFF = () => /[?&]k1219dme=0/.test(globalThis.location?.search || '');
domyoji.k780WavePlace = (rt, p) => {
  if (rt.flags.step < 5 || DM3_OFF()) return null;
  const lim = (rt.world?.def?.moveLim || 176) - 12;
  const x = DME_OFF() ? p.x - 100 : Math.max(-lim, p.x - 100), z = p.z * 0.5 + FORD.z * 0.5;
  return { x, z: DME_OFF() ? z : Math.max(-lim, Math.min(lim, z)) };
};
// 12/24 16:45 UTC クラウド domyoji の持ち主（act bot 1635 の 572秒・段 end：味方の侍二人が (-204,118) の外★★★ 266回）：端の外の味方を去らせる見張りは update の中にあり、
//   逆寄せ（k780 の取って返す新手）の間は update が止まる（jikanFrozen）ので働いていなかった＝関数に出し、update と逆寄せの k780WaveTick の両方から呼ぶ（中身は同じ）
domyoji.allyWatch = (rt, dt) => {
  const F = rt.flags;
  // 12/25 23:40 UTC クラウド domyoji の持ち主（act bot --mobile 2319 の 619秒・段 end ★★『兵が戦場の外』味方の侍二人 (-136,216) 10回）：
  //   同じコマの印を戦の時計 rt.t で取っていたので、時の止まる間（逆寄せの締め・jikanFrozen）は毎回『同じコマ』と見て見張りが止まった。
  //   兵の時計（army.time・兵が動く間は必ず進む）で取る（?k1225dmz=0 で前）
  const clk = /[?&]k1225dmz=0/.test(globalThis.location?.search || '') ? rt.t : (rt.army?.time ?? rt.t);
  if (F.allyAt === clk) return;   // 同じコマに二度数えない（update・逆寄せ・lateUpdate のどれから呼んでも一秒に一度）
  // 兵の時計で取ると、戦の update と lateUpdate の間に兵が一度動くので一コマに二度呼ばれる→ 減らす秒は兵の時計の進みで数える（四分の一秒ごとは同じ）
  const dclk = (F.allyAt != null && clk > F.allyAt) ? Math.min(clk - F.allyAt, 0.25) : dt;
  F.allyAt = clk;
  if ((F.allyFT = (F.allyFT || 0) - dclk) <= 0 && !/[?&]k1224dmE=0/.test(globalThis.location?.search || '')) {
    // 12/25 04:30 UTC クラウド domyoji の持ち主（act bot --mobile 0426-2 の 548秒★★『兵が戦場の外』味方の侍二人 (-193,-167) 11回：一秒ごとの POSLOG では一度も外に居ない＝
    //   線（百七十二m）を越えてから次の一秒の見張りまでの一秒足らずに、見張りの端（百七十六・五m）の外へ駆け出ていた）：四分の一秒ごとに見る（中身は同じ・?k1225dmq=0 で一秒）
    F.allyFT = /[?&]k1225dmq=0/.test(globalThis.location?.search || '') ? 1 : 0.25;
    const me = rt.player?.u, A = rt.army, gone2 = [], LIM2 = /[?&]k1224dmH=0/.test(globalThis.location?.search || '') ? 185 : (rt.world?.def?.moveLim || 176) - 4;
    for (let i = 0, U = A.units; i < U.length; i++) { const u = U[i]; if (!u.alive || u === me || u.team !== 0 || u.isStruct) continue;
      // 19:40 同じ持ち主：逃げていない者の線 185 は見張り（audit の moveLim 176）より外で、176〜185 の間に立つ者が残った→ moveLim の四m 内へ（?k1224dmH=0 で前）
      const lo = u.fleeing ? 170 : LIM2;
      if (Math.abs(u.pos.x) > lo || Math.abs(u.pos.z) > lo) { gone2.push(u); continue; }
      if (!u.fleeing) continue;
      const dx = 150 - u.pos.x, dz = 10 - u.pos.z, dl = Math.hypot(dx, dz) || 1; u.moraleFleeDir = { x: dx / dl, z: dz / dl }; }
    // 12/25 03:22 UTC クラウド domyoji の持ち主（act bot --mobile 0251・0306・0311・0316 の四本に『兵が戦場の外』味方の侍二人 (-124,-181)・(-203,-174)・(-214,46)・(-181,-170) 15〜165回、
    //   どれも本人から百二十m 余り）：外した者が共通の despawn の『目の前で消さず歩いて去らせる』（k153Leave・カメラの距離の覚え camD で決める）に回り、本人から離れる向き＝端の外へ歩き続けた。
    //   本人から六十m より遠い者はその場で外す（目の前の者は前のまま歩いて去る・?k1225dmL=0 で前）
    // 12/25 14:30 UTC クラウド domyoji の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が消えるのは一切禁止」）：六十m より遠くても画面に映っている者
    //   （共通の u.offscreen が false で、カメラから九十m＝霧の手前の内）はその場で外さず、線の内へ戻して残す（消さない・数も同じ）。画面の外か霧の奥の者だけ今まで通りその場で外す（?k1225dmV=0 で前）
    const now0 = A._despawnNow, far = !/[?&]k1225dmL=0/.test(globalThis.location?.search || ''), vis = !/[?&]k1225dmV=0/.test(globalThis.location?.search || '');
    // 12/25 23:40 同じ持ち主（全アカウントの一番の禁止『映っている兵が近づくと消える』）：味方は退く者の隊（敵だけ）に回らず、外すとその場で消えていた。
    //   映っている味方（画面の内でカメラの四十五m 内）は外さず、線の内へ押し戻して内向きに走らせる（一度に二m まで・映っていない者は前のまま外す・?k1225dmv=0 で前）
    const keepVis = !/[?&]k1225dmv=0/.test(globalThis.location?.search || '');
    for (const u of gone2) {
      if (keepVis && u.mesh && !u.offscreen && (u.camD ?? 999) < 45) {
        const L0 = (u.fleeing ? 170 : LIM2) - 0.5;
        const cl = (v) => { const a = Math.abs(v); if (a <= L0) return v; return Math.sign(v) * Math.max(L0, a - 2); };
        u.pos.x = cl(u.pos.x); u.pos.z = cl(u.pos.z);
        const dx = -u.pos.x, dz = -u.pos.z, dl = Math.hypot(dx, dz) || 1; u.moraleFleeDir = { x: dx / dl, z: dz / dl };
        if (u.mesh?.position) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; }
        continue;
      }
      const fx = far && me && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 60;
      if (fx && vis && u.offscreen !== true && (u.camD ?? 0) < 90) {
        const lo = (u.fleeing ? 170 : LIM2) - 2;
        u.pos.x = Math.max(-lo, Math.min(lo, u.pos.x)); u.pos.z = Math.max(-lo, Math.min(lo, u.pos.z));
        const dx = -u.pos.x, dz = -u.pos.z, dl = Math.hypot(dx, dz) || 1;
        if (u.fleeing) u.moraleFleeDir = { x: dx / dl, z: dz / dl };
        continue;
      }
      if (fx) A._despawnNow = true;
      try { A.despawn(u); } finally { A._despawnNow = now0; }
    }
  }
};
// 12/26 00:50 UTC クラウド domyoji の持ち主（act bot --mobile 0029 の 612〜829秒：一騎の水野勝成（手 n=1）が持ち場の百m 西 (-123,-71) で hold のまま
//   敵を前に二十秒ずつ四度立った＝三騎以下の手を持ち場へ戻す見張りは update の中にあり、終の段の逆寄せの間は update が止まる（jikanFrozen）ので働かなかった）：
//   関数に出し、update と逆寄せの k780WaveTick の両方から回す（六秒ごと・中身は同じ・?k1226dmb=0 で前＝update からだけ）
domyoji.mizBackWatch = (rt) => {
  const F = rt.flags;
  // 逆寄せの間は戦の時計 rt.t が止まるので、六秒ごとは兵の時計（army.time）で数える（allyWatch と同じ）
  const clk = /[?&]k1226dmb=0/.test(globalThis.location?.search || '') ? rt.t : (rt.army?.time ?? rt.t);
  // 12/26 16:35 UTC クラウド domyoji の持ち主（act bot --mobile 1619 の 784秒：一騎の水野の手が (-134,-37) で hold のまま立った＝
  //   三騎以下の印 _lone は update の中でしか付かず、逆寄せの間（update が止まる）に三騎以下へ減った時は印が無いまま、この見張りが働かなかった）：
  //   印もここで付ける（中身は update の所と同じ・?k1226dml=0 で前）
  if (F.step >= 4 && F.miz?.count && F.miz.count <= 3 && !F.miz._lone && !/[?&]k1226dml=0/.test(globalThis.location?.search || '')) {
    F.miz._lone = true;
    F.miz.aggro = Math.max(F.miz.aggro || 0, 22); F.miz.dmgMult = Math.min(F.miz.dmgMult ?? 1, 0.4);
    const oa = F.miz.onArrive; if (oa) F.miz.onArrive = (gg) => { oa(gg); gg.aggro = Math.max(gg.aggro || 0, 22); gg.dmgMult = Math.min(gg.dmgMult ?? 1, 0.4); };
  }
    if (F.step >= 4 && F.miz._lone && F.miz.count && F.miz.order !== 'move' && clk >= (F.miz._backT || 0) && !/[?&]k1212dm9=0/.test(globalThis.location?.search || '')) {
      F.miz._backT = clk + 6;
      const c = F.miz.center?.(), hx = FORD.x + 16, hz = FORD.z;
      if (c && Math.hypot(c.x - hx, c.z - hz) > 18 && !rt.army.nearestEnemy({ pos: c, team: F.miz.units.find((u) => u.alive)?.team ?? 0 }, 6)) {
        const oa = F.miz.onArrive;
        F.miz.focus = null; F.miz.order = 'move'; F.miz.dest = { x: hx, z: hz };
        F.miz.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x: hx, z: hz }; gg.facing = -Math.PI / 2; gg.aggro = 22; gg.dmgMult = Math.min(gg.dmgMult ?? 1, 0.4); gg.onArrive = oa; };
      }
    }
};
// 12/26 04:10 UTC クラウド domyoji の持ち主（act bot --mobile 0307・0353：終の段と逆寄せの間、一〜二人になった東の手・後続（水野・本多・松平・忠輝の本陣）が
//   hold のまま三〜七m 先の敵を前に狙いを持たず二十秒ずつ立った＝持ち場（anchor）から寄せの間合いの外の敵には打ちかからない）：
//   三秒ごと（兵の時計）に、hold で狙いの無い二人以下の手は、七m 内の敵をその手の的（focus）にして斬りかかる（数・刃・持ち場は同じ・?k1226dme=0 で前）
domyoji.loneEngage = (rt) => {
  const F = rt.flags, A = rt.army;
  // 12/26 23:45 UTC 同じ持ち主（act bot --mobile --persona=chu 2332：71s 本多忠政の手〔attack・一人・的あり・行き先無し〕が (58,-21) で二十秒立った＝
  //   小松山・駆け下りの段〔step 2〜3〕は東の手が attack・行き先無しで山へかかるのに、この見張りは東岸の段〔step 4〕からしか回らなかった）：
  //   一〜二人の組の見張りを小松山の段から回す（数・刃・持ち場は同じ・?k1226dms=0 で前）
  if (!A || !(F.step >= (/[?&]k1226dms=0/.test(globalThis.location?.search || '') ? 4 : 2)) || /[?&]k1226dme=0/.test(globalThis.location?.search || '')) return;
  const clk = A.time ?? rt.t;
  if (clk < (F._leT || 0)) return;
  F._leT = clk + 3;
  // 12/26 15:45 UTC 同じ持ち主（act bot --mobile 1527・1532：『着いて待つ』で忠輝の本陣〔布陣の組・一人〕が attack のまま行き先無しで (43,0) に三度二十秒立つ）：
  //   東の手・後続の外の味方の組も、二人以下で attack のまま行き先の無い組は同じく七m 内の敵を的にする（数・刃・持ち場は同じ・?k1226dmk=0 で前）
  const kk = !/[?&]k1226dmk=0/.test(globalThis.location?.search || ''), me = rt.player?.u?.team;
  // 12/26 19:40 UTC 同じ持ち主（act bot --mobile 1926・1926-2：658s 忠輝の本陣〔hold・一人・的無し〕(-13,-2)・181s 本多忠政の後続〔attack・一人・的あり〕(70,-4)・
  //   779s 水野勝成の手〔hold・一人・的あり〕(-148,-57) が二十五m 内の敵を前に二十秒立った）：①外の組は hold の一〜二人も数える ②的（focus）を持っても兵が打ちかからない
  //   一〜二人の組は、的が十四m 内なら兵の狙いを的に直す ③外の組と後続の一〜二人も的を探す距離を十四m に（数・刃・持ち場は同じ・?k1226dmx=0 で前）
  const kx = !/[?&]k1226dmx=0/.test(globalThis.location?.search || '');
  const L = kk ? A.groups.filter((g) => g.team === me && g.count && g.count <= 2 && !g.isPlayerSquad && (g.order === 'attack' && !g.dest || kx && g.order === 'hold' && !g.noAI && !g.fixed) && !(g.noLone && g.campGuard && !/[?&]k1227dmt=0/.test(globalThis.location?.search || '')) && !(F.east || []).includes(g) && !(F.reG || []).includes(g)) : [];
  for (const e of [...(F.east || []), ...(F.reG || []), ...L]) {
    // 12/26 17:55 UTC 同じ持ち主（act bot --mobile 1732：386s 松平忠明の手〔hold・四人〕(-24,32)・521s 本多忠政の手〔hold・一人〕(-17,-21) が二十五m 内の敵を前に二十秒立った）：
    //   東の手（水野・本多・松平）の hold の組は四人以下まで、的を探す距離を十四m に（後続・外の組は前のまま二人以下・七m・?k1226dmw=0 で前）
    const ew = !/[?&]k1226dmw=0/.test(globalThis.location?.search || '') && (F.east || []).includes(e);
    // 12/27 00:30 UTC 同じ持ち主（act bot --mobile 0013：306s・326s 本多忠政の手〔attack・七人・行き先無し〕(-6,-10) が二十五m 内の敵を前に二十秒立った
    //   ＝attack の組は的が無いと寄せの間合いが十四m に縮む）：東の手の attack・行き先無し・誰も狙いの無い組は人数を問わず、二十五m 内の近い敵
    //   （戦場の端の十二m より内）を的にする（数・刃・持ち場は同じ・?k1227dma=0 で前・紙 docs/specs/domyoji_east_attack_1227.md）
    if (e && e.count > 2 && !e.routed && !e.isPlayerSquad && e.order === 'attack' && !e.dest && !(e.focus && e.focus.alive && !e.focus.gone) && (F.east || []).includes(e) && !/[?&]k1227dma=0/.test(globalThis.location?.search || '')) {
      const ua = e.units.filter((u) => u.alive && !u.gone);
      if (ua.length && !ua.some((u) => (u.target && u.target.alive) || u.kumi789)) {
        // 12/27 06:55 UTC 同じ持ち主（act bot --mobile 0647：297s・332s 本多忠政の手〔attack・四人・的無し〕(-27,-16) が二十五〜六十m 先の敵を前に二度二十秒立った
        //   ＝attack の組の寄せは的が無いと十四m・この見張りは二十五m までで、その間の敵に誰も向かわなかった）：attack の組は的を探す距離を六十m に
        //   （的の狙いが回る距離・army_think 1327 の六十m とそろえる。数・刃・持ち場は同じ・?k1227dmj=0 で前・紙 docs/specs/domyoji_east_attack_1227.md）
        const ea = A.nearestEnemy({ pos: ua[0].pos, team: ua[0].team }, /[?&]k1227dmj=0/.test(globalThis.location?.search || '') ? 25 : 60);
        if (ea && ea.alive && !ea.isStruct && !ea.noTarget && !ea.fleeing && Math.abs(ea.pos.x) < 160 && Math.abs(ea.pos.z) < 160) e.focus = ea;
      }
      continue;
    }
    // 12/27 06:10 UTC 同じ持ち主（act bot --mobile 0550・0559：346s・406s 水野勝成の手〔hold・七人・六人〕(-1,0)・301s 松平忠明の手〔hold・八人〕(-23,32) が
    //   二十五m 内の敵を前に二十秒立った＝hold の東の手の見張りは四人以下まで）：東の手の hold・誰も狙いの無い五人以上の組も、二十五m 内の近い敵
    //   （戦場の端の十二m より内）を的にする（数・刃・持ち場は同じ・?k1227dmh=0 で前・紙 docs/specs/domyoji_east_hold_1227.md）
    // 12/27 18:30 UTC 同じ持ち主（act bot --mobile 1824：252s 松平忠明の手〔hold・四人・的無し〕(-22,32) が二十五m 内の敵を前に二十秒立った
    //   ＝三〜四人の hold は下の見張り（十四m）へ回り、十四〜二十五m の敵に誰も向かわなかった）：東の手の hold は三人からこの二十五m の見張りへ（数・刃・持ち場は同じ・?k1227dmh3=0 で前）
    if (ew && e.count > (/[?&]k1227dmh3=0/.test(globalThis.location?.search || '') ? 4 : 2) && !e.routed && !e.isPlayerSquad && e.order === 'hold' && !(e.focus && e.focus.alive && !e.focus.gone) && !/[?&]k1227dmh=0/.test(globalThis.location?.search || '')) {
      const uh = e.units.filter((u) => u.alive && !u.gone);
      if (uh.length && !uh.some((u) => (u.target && u.target.alive) || u.kumi789)) {
        const eh = A.nearestEnemy({ pos: uh[0].pos, team: uh[0].team }, 25);
        if (eh && eh.alive && !eh.isStruct && !eh.noTarget && !eh.fleeing && Math.abs(eh.pos.x) < 160 && Math.abs(eh.pos.z) < 160) e.focus = eh;
      }
      continue;
    }
    if (!e || !e.count || e.count > (ew ? 4 : 2) || e.routed || e.isPlayerSquad || (e.order !== 'hold' && !(kk && e.order === 'attack' && !e.dest))) continue;
    if (e.focus && e.focus.alive && !e.focus.gone) {
      if (!kx || e.count > 2) continue;
      const fu = e.units.filter((u) => u.alive && !u.gone && !u.kumi789 && !(u.target && u.target.alive));
      let f = e.focus;
      // 12/26 20:50 UTC 同じ持ち主（act bot --mobile 1943：水野勝成の手〔hold・一人・的あり〕が (-148,-51) で的が十四m より遠く三度二十秒立った）：
      //   的が十四m より遠い一〜二人の組は、二十五m 内の近い敵（戦場の端の十二m より内の者だけ）へ的を替える（数・刃・持ち場は同じ・?k1226dmy=0 で前）
      if (fu.length && !/[?&]k1226dmy=0/.test(globalThis.location?.search || '') && Math.hypot(fu[0].pos.x - f.pos.x, fu[0].pos.z - f.pos.z) >= 14) {
        const en = A.nearestEnemy({ pos: fu[0].pos, team: fu[0].team }, 25);
        if (en && en !== f && en.alive && !en.isStruct && !en.noTarget && !en.fleeing && Math.abs(en.pos.x) < 160 && Math.abs(en.pos.z) < 160) { e.focus = f = en; for (const u of fu) { u.target = en; u.aiT = 0; } continue; }
      }
      // 12/27 00:50 UTC 同じ持ち主（act bot --mobile 0032：632s〜 水野勝成の手・忠輝の本陣〔hold・一人・的あり〕(-148,-64)・(-144,-70) が的を十四〜二十五m 先に持ったまま五度二十秒立った
      //   ＝的より近い敵が無いと的替えも狙い直しも回らなかった）：一〜二人の組は的が二十五m 内なら兵の狙いを的に直す（数・刃・持ち場は同じ・?k1227dmf=0 で前）
      const fr = /[?&]k1227dmf=0/.test(globalThis.location?.search || '') ? 14 : 25;
      if (fu.length === e.units.filter((u) => u.alive && !u.gone).length && !f.isStruct && !f.noTarget && !f.fleeing) for (const u of fu) if (Math.hypot(u.pos.x - f.pos.x, u.pos.z - f.pos.z) < fr) { u.target = f; u.aiT = 0; }
      // 12/27 06:20 UTC 同じ持ち主（act bot --mobile 0605・0611：536s〜769s 本多忠政の手・松平忠明の手〔hold・一人・的と狙い 7m〕が持ち場の二十m 先 (-18,-18) で
      //   二十秒立った＝hold の寄せの間合いは aggro のままで、的を持っても打ちかからなかった）：hold の一〜二人の組は、的が二十五m 内なら寄せの間合いを二十五m まで広げる
      //   （数・刃・持ち場は同じ・?k1227dmg=0 で前・紙 docs/specs/domyoji_east_hold_1227.md）
      if (e.order === 'hold' && !/[?&]k1227dmg=0/.test(globalThis.location?.search || '') && !f.isStruct && !f.noTarget && !f.fleeing) {
        const u0 = e.units.find((u) => u.alive && !u.gone);
        if (u0 && Math.hypot(u0.pos.x - f.pos.x, u0.pos.z - f.pos.z) < 25) e.aggro = Math.max(e.aggro || 0, 25);
      }
      continue;
    }
    const us = e.units.filter((u) => u.alive && !u.gone);
    if (!us.length || us.some((u) => u.target && u.target.alive) || us.some((u) => u.kumi789)) continue;
    const en = A.nearestEnemy({ pos: us[0].pos, team: us[0].team }, ew || kx && e.count <= 2 ? 14 : 7);
    if (en && en.alive && !en.isStruct && !en.noTarget && !en.fleeing) { e.focus = en; continue; }
    // 12/26 21:55 UTC 同じ持ち主（act bot --mobile 2137：水野勝成の手〔hold・一人・的無し〕が (-125,-55) で十四m 内に敵が無く二十五m 内に敵を前に 622〜759s 七度二十秒立った）：
    //   一〜二人の組は十四m 内に敵が無ければ、二十五m 内の近い敵（戦場の端の十二m より内の者だけ）を的にして兵の狙いも直す（数・刃・持ち場は同じ・?k1226dmz=0 で前）
    if (kx && e.count <= 2 && !/[?&]k1226dmz=0/.test(globalThis.location?.search || '')) {
      const ef = A.nearestEnemy({ pos: us[0].pos, team: us[0].team }, 25);
      if (ef && ef.alive && !ef.isStruct && !ef.noTarget && !ef.fleeing && Math.abs(ef.pos.x) < 160 && Math.abs(ef.pos.z) < 160) {
        e.focus = ef; for (const u of us) { u.target = ef; u.aiT = 0; }
        // 12/27 07:15 UTC 同じ持ち主（act bot --mobile 0705-2：618〜673s 水野勝成の手〔hold・一人・的無し〕(-131,-52) が二十五m 内の敵を前に三度二十秒立った
        //   ＝的と狙いを付けても、hold の寄せの間合いが aggro のままで（騎馬の一人は army_think の『二人以下の hold は三十二m』を通らない）次の考えで狙いが外れた）：
        //   的を付けたその時に、hold の組は寄せの間合いを二十五m まで広げる（的のある時の dmg と同じ・数・刃・持ち場は同じ・?k1227dmq=0 で前）
        if (e.order === 'hold' && !/[?&]k1227dmq=0/.test(globalThis.location?.search || '')) e.aggro = Math.max(e.aggro || 0, 25);
      }
    }
  }
};
// 01/02 08:20 UTC クラウド domyoji の持ち主：誉田の討てない『真田信繁の備』は本人への刃が0（?k0102dmsh）。刃が0でも本人へ振り続けると斬られて見えるので、
//   一秒ごとに本人を的にした兵へ共通の crowdSkip（army_think の的選びが十五秒 本人を外す）を付け、本人でない徳川の兵か持ち場へ戻す（馬上も的を外す・?k0102dmsh=0 で前）
domyoji.sanaHSkip = (rt) => {
  const g = rt.flags.sanaH, me = rt.player?.u, A = rt.army;
  if (!g || g.dmgMultPlayer !== 0 || !me) return;
  for (const u of g.units) if (u.alive && u.target === me) { u.crowdSkip = me; u.crowdSkipT = A.time + 15; u.target = null; u.atk = null; u.moveTo = null; u.aiT = 0; }
};
domyoji.k780WaveTick = (rt, W, dt) => {
  // 12/19 06:40 UTC クラウド domyoji の持ち主（台帳の未『松平忠明の後続 十一人が (132,13) で重なって止まる』476秒・POSLOG 0620〜0627 の6本）：
  //   逆寄せ（k780 の取って返す新手）の間は戦の update が止まる（jikanFrozen・高遠と同じ元）ので、update の中の『move のまま十二秒止まった隊を構えさせる』見張りも止まり、
  //   後続の組が行き先へ歩けないまま move で二百〜四百秒立ち続けた（(84,12)→(-12,6)・(-81,48)→(-161,48)）。update が止まっている間だけ、ここから同じ見張りを回す（兵は足さない・減らさない・?k1219dw=0 で前）
  if (jikanFrozen(rt) && !/[?&]k1219dw=0/.test(globalThis.location?.search || '')) { try { domyoji.stuckWatch(rt, dt); domyoji.leashWatch(rt, dt); if (!/[?&]k1226dmb=0/.test(globalThis.location?.search || '')) domyoji.mizBackWatch(rt); domyoji.loneEngage(rt); if (/[?&]k1224dmH=0/.test(globalThis.location?.search || '')) domyoji.allyWatch(rt, dt); } catch (e) { /* そのまま */ } }
  // 12/23 03:20 UTC クラウド domyoji の持ち主（act bot --mobile 描かず 0301：818秒 達成・感想『簡単すぎる・もっと強い奴と斬り合いたい』・名のある将 本人0／他1。
  //   逆寄せの波の頭の「豊臣方の侍大将」〔K1251〕は並の侍の扱いで、東岸の味方の刃でも討たれ、本人の前に出て来なかった）：その侍大将を名のある将として扱い、
  //   本人でない者の傷は一割五分に（又兵衛と同じ takeNonPlayer）・本人が三十m 内で命が四割より多い間は本人へ向かって斬り合う。波の数・刃は同じ。?k1223dml=0 で前
  const L = W.lead;
  if (L && L.alive && !L.gone && !/[?&]k1223dml=0/.test(globalThis.location?.search || '')) {
    if (L.takeNonPlayer == null) { L.takeNonPlayer = 0.15; L.namedFoe = true; }
    // 12/24 12:40 UTC クラウド domyoji の持ち主（台帳 14222：act bot 0849・0850・0850-2 の三本とも感想『ちょっと簡単すぎる・もっと強い奴と斬り合いたい』）：
    //   逆寄せの波の頭の侍大将だけを強い相手に＝刃を二倍（波の本人への四割五分を掛けても本人へ九割）・命を一・五倍（並の侍の三倍）。
    //   波の数・同時に打つ数・ほかの兵の刃と、瀬の段（0834 で囲まれて倒れた所）は同じ・?k1224dmL=0 で前
    // 12/25 09:30 UTC クラウド domyoji の持ち主（act bot --mobile 0913：共通の K1225LD〔二波目からも侍大将が立つ〕の後、二波目の侍大将にもこの二倍の刃が付き、
    //   本人の命が二割二分を切って 454秒の『退』で八分足らずで締まった）：二倍の刃と一・五倍の命は一波目の侍大将だけ（二波目からは共通の命二倍のまま・?k1225dmL2=0 で前）
    if (!L._dmL && !/[?&]k1224dmL=0/.test(globalThis.location?.search || '')) { L._dmL = true; if (!((rt._k780j?.i || 0) > 0 && !/[?&]k1225dmL2=0/.test(globalThis.location?.search || ''))) { L.dmg *= 2; L.maxHp *= 1.5; L.hp = Math.min(L.maxHp, L.hp * 1.5); } }
    const P = rt.player?.u;
    // 12/23 14:40 UTC クラウド domyoji の持ち主（act bot --mobile 描かず 1428：786秒 達成・名のある将 本人2／味方1＝豊臣方の侍大将を本人の二m 内で味方が討った
    //   ＝一割五分の傷でも東岸の味方の刃が積もる）：又兵衛と同じく、本人が四十五m 内の間は本人でない者の傷で命三割五分より下へ削らない（本人が離れていれば一割五分のまま・?k1223dml2=0 で前）
    if (!/[?&]k1223dml2=0/.test(globalThis.location?.search || '')) L.takeNonPlayer = P?.alive && L.hp < L.maxHp * 0.35 && Math.hypot(L.pos.x - P.pos.x, L.pos.z - P.pos.z) < (/[?&]k1224dmo=0/.test(globalThis.location?.search || '') ? 45 : 70) ? 0 : 0.15;   // 12/24 08:55 act bot 0835：本人の四十四m 先で味方が討った＝薄田と同じ七十m へ
    // 12/25 16:30 UTC クラウド domyoji の持ち主（act bot --mobile 1616：名のある将 本人3／味方1＝豊臣方の侍大将を本人の一m 先で味方が討った。
    //   takeNonPlayer は三割五分を切ってから0になるので、その手前の一太刀（刃の倍・武器ごとの致命傷）で一気に0まで落ちた）：瀬の真田の足軽・物見と同じ hooks.rescueDamage で、
    //   本人が七十m 内の間は本人でない者の傷で命の四分の一より下げない（本人の刃・波の数と強さは同じ・?k1225dmY=0 で前）
    if (!L._dmY && !/[?&]k1225dmY=0/.test(globalThis.location?.search || '')) {
      L._dmY = true;
      if (!rt.flags.leadRescue) {
        rt.flags.leadRescue = true; const H = rt.army.hooks, prev = H.rescueDamage;
        H.rescueDamage = (u, a, src) => { a = prev ? prev(u, a, src) : a; const me = rt.player?.u; return u._dmY && a > 0 && !(src && src.isPlayer) && me?.alive && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 70 ? Math.min(a, Math.max(0, u.hp - u.maxHp * 0.25)) : a; };
      }
    }
    if (P?.alive && P.hp >= P.maxHp * 0.4 && !L.fleeing && Math.hypot(L.pos.x - P.pos.x, L.pos.z - P.pos.z) < 30 && L.target !== P) { L.target = P; L.aiT = 0; }
  }
  // 12/23 12:20 UTC クラウド domyoji の持ち主（12994 の残り『0839 は逆寄せで退＝十二分前（616秒）に締まる』）：徳川編の道明寺（12439）と同じ手。
  //   一秒ごとに本人の命を見て、五秒のうちに命の三割より多く削られたら一・五秒だけ周りの刃を構え直させる（天王寺の playerCounterUntil と同じ口。
  //   同時に打つ数・波の数と強さ・本人の太刀は同じ・?k1223dmb=0 で前）
  if (!/[?&]k1223dmb=0/.test(globalThis.location?.search || '') && (W.dmbT = (W.dmbT || 0) - dt) <= 0) {
    W.dmbT = 1;
    if (jikanFrozen(rt)) domyoji.sanaHSkip(rt);
    const me = rt.player?.u, A = rt.army, hs = W.dmhs || (W.dmhs = []);
    if (me?.alive) {
      hs.push(me.hp); if (hs.length > 5) hs.shift();
      if (hs[0] - me.hp > me.maxHp * 0.3 && !(A.playerCounterUntil > A.time)) { A.playerCounterUntil = A.time + 1.5; hs.length = 0; hs.push(me.hp); }
    }
  }
  if (rt.flags.step < 5 || DM3_OFF() || (W.dmT = (W.dmT || 0) - dt) > 0) return;
  W.dmT = 3;
  const p = rt.player?.u?.pos;
  // 11:15 同じ持ち主（端の見張り二本目：本人が端の際 (-176,-111)・(-44,-176) にいる時、寄せ先＝本人の所の左右へ組が広がり端に並ぶ）：寄せ先も端の八m 内までに（?k1219dme=0 で前）
  const lim8 = (rt.world?.def?.moveLim || 176) - 8, cl = (v) => (DME_OFF() ? v : Math.max(-lim8, Math.min(lim8, v)));
  if (p && !W.g.routed && W.g.order === 'attack') W.g.anchor = { x: cl(p.x), z: cl(p.z) };
  // 12/12 18:50 UTC クラウド domyoji の持ち主（1738 の3本：波の間、本人の八m 内の味方は0〜2で東岸の手は旗の持ち場に残り、一人で二十余人を受けて命が二割を割り『退』）：
  //   波が本人の六十m 内の間は、東岸の手（水野・本多・松平）を本人の南北六m の脇へ寄せて共に受けさせる（天王寺の味方の寄せと同じ手・刃は軽いまま・波が去れば旗の持ち場へ戻す・?k1212dm12=0 で前）
  if (p && !/[?&]k1212dm12=0/.test(globalThis.location?.search || '')) {
    const F = rt.flags, c = W.g.count && W.g.center?.(), near = c && Math.hypot(c.x - p.x, c.z - p.z) < 60;
    [F.miz, F.honda, F.matsu].forEach((g, i) => {
      if (gone(g) || g.order === 'flee') return;
      if (near) {
        if (!g._dmHome) g._dmHome = { anchor: g.anchor, aggro: g.aggro, order: g.order, dest: g.dest };
        g.order = 'hold'; g.dest = null; g.anchor = { x: p.x + 3, z: p.z + (i - 1) * 6 }; g.aggro = Math.max(g.aggro || 0, 16); g.facing = -Math.PI / 2;
      } else if (g._dmHome) { Object.assign(g, g._dmHome); g._dmHome = null; }
    });
    // 18:55 同じ持ち主（寄せの後の 1847 の3本＝784秒『締』・712・511秒『退』＝寄せだけでは二本が二割を割る）：東岸の段の波の本人への刃は四割五分に（味方への刃・数・固さは同じ・1859 の六割の3本＝807『締』・694・577『退』）
    if (W.g.dmgMultPlayer == null) W.g.dmgMultPlayer = 0.45 * (W.g.dmgMult ?? 1);
    // 12/25 13:00 UTC クラウド domyoji の持ち主（K1497・act bot --mobile 1245：805秒 達成・討52・突き114 当たり109・感想『ちょっと簡単すぎる・もっと強い奴と斬り合いたい』・
    //   逆寄せの段だけで討31＝波の名の無い兵が本人の一太刀・二太刀で倒れ、斬り合いにならない）：波の名の無い兵は本人の刃にだけ一・四倍固く（g.defMultPlayer・
    //   本人が受ける刃・味方の刃・波の数と刻は同じ・?k1225dmD=0 で前）
    if (W.g._dmD == null && !/[?&]k1225dmD=0/.test(globalThis.location?.search || '')) { W.g._dmD = true; if (!W.g.defMult) W.g.defMult = 1; W.g.defMultPlayer = 1.4 * W.g.defMult; }
  }
  // 12/23 22:55 UTC クラウド domyoji の持ち主（act bot --mobile 描かず 2239：604秒で『退』＝K804 の十二分割れ。589秒に本人が石川の西 (-52,-43) で
  //   本物に立った『遠くの備』六人の二十五m 内へ入り、十四秒で命が九割九分→二割を切った。波の本人への刃は四割五分〔18:55〕なのに、遠くの備は元の刃のまま）：
  //   逆寄せの間、本人の六十m 内に立つ『遠くの備』の本人への刃も波と同じ四割五分に（味方への刃・数・固さは同じ・?k1223dmfr=0 で前）
  if (p && !/[?&]k1223dmfr=0/.test(globalThis.location?.search || '')) {
    for (const g of rt.army.groups) {
      if (!g || g.team !== 1 || g.name !== '遠くの備' || g.dmgMultPlayer != null) continue;
      const c = g.count && g.center?.(); if (!c || Math.hypot(c.x - p.x, c.z - p.z) > 60) continue;
      g.dmgMultPlayer = 0.45 * (g.dmgMult ?? 1);
    }
  }
  // 12/12 14:00 クラウド domyoji の持ち主（act bot 1338・1349：逆寄せの五〜七の波が本人の二〜十m まで来ても『討0』、二十五人が三十秒で十人に＝本人の前で東岸の味方に討たれ、
  //   ★斬り合う相手が少ない）：波の真ん中が本人の四十m 内の間は、本人でない者の刃に二・五倍固く（設楽原の defMultNpc と同じ手・本人の太刀と波の数は同じ・?k1212dm7=0 で前）
  if (p && !/[?&]k1212dm7=0/.test(globalThis.location?.search || '')) { const c = W.g.count && W.g.center?.(); W.g.defMultNpc = c && Math.hypot(c.x - p.x, c.z - p.z) < 40 ? 2.5 : 1; }
};
// 12/20 00:55 UTC クラウド domyoji の持ち主（act bot --mobile 描かず 0051：任務は 321秒に果たし、逆寄せの八波が一波四十五秒ほどで崩れ 681秒〔十一分〕で締まった＝
//   K804 の十二〜十八分に届かない。前の回 753〜836秒は波が遅かった時だけ）：波の上限を十四にし、十三分（k780_jikan の END）に届くまで重ねる（長篠 sune・樫井と同じ口・?k1220dmw=0 で前）
if (!/[?&]k1220dmw=0(&|$)/.test(globalThis.location?.search || '')) domyoji.k780MaxWaves = 14;
// 12/23 17:15 UTC クラウド domyoji の持ち主（act bot --mobile 描かず 1704：667秒で『締』＝十四波の上限に当たり K804 の十二分（720秒）を割った。
//   この回は東岸の段が283秒に始まり（前は365秒）、波が二十五秒ごとに重なった）：上限を二十にし、十三分（END）で締まる様に（波は一つずつ・数と強さは同じ・?k1223dmw2=0 で前）
if (!/[?&]k1223dmw2=0(&|$)/.test(globalThis.location?.search || '') && !/[?&]k1220dmw=0(&|$)/.test(globalThis.location?.search || '')) domyoji.k780MaxWaves = 20;
// 12/23 12:20 UTC クラウド domyoji の持ち主（12994 の残り・逆寄せで命が波を重ねる間に削れ続け二割を切って『退』で十二分前に締まる）：
//   組頭の『息を整えよ』の波の間（gap）に、本人の命を一割五分だけ戻す（徳川編の道明寺 12439 と同じ手。一つの間に一度だけ・八割五分より上は足さない・
//   波の数と強さ・本人の太刀は同じ・?k1223dmh=0 で前）
domyoji.k780HoldTick = (rt, dt) => {
  const J = rt._k780j, u = rt.player?.u;
  // 12/24 19:40 UTC クラウド domyoji の持ち主（act bot 1929 の 738秒★★★『兵が戦場の外』味方の侍二人 (-200,-178) 140回：allyWatch は k780WaveTick の
  //   stuckWatch・leashWatch の後の同じ try の中で、波の間（gap）と新手の揃う間には回らなかった）：逆寄せの間は毎コマ回るこの口から呼ぶ（?k1224dmH=0 で前）
  if (!/[?&]k1224dmH=0/.test(globalThis.location?.search || '')) { try { domyoji.allyWatch(rt, dt || 0); } catch (e) { /* そのまま */ } }
  // 12/24 04:20 UTC クラウド domyoji の持ち主（act bot --mobile 描かず 0351＝544秒『退』で K804 の十二分割れ・POSLOG 0356 の 626〜663秒：
  //   前の波が『着いて四十五秒』で次へ回り、崩れていない残り二十余人に次の波が重なって、本人の六m 内に新手が四十〜五十八人・気力三のまま五十秒討0で命九割九分→四割）：
  //   波の間（gap）に、本人の三十五m 内に崩れていない前の波の刃が十人より多く残る間は、次の波を待たせる（一つの間に多くて二十五秒・数と強さと上限は同じ・?k1224dmg=0 で前）
  if (J && !J.done && !J.wave && J.gap != null && u?.alive && !/[?&]k1224dmg=0/.test(globalThis.location?.search || '')) {
    if (J.dmgI !== J.i) { J.dmgI = J.i; J.dmgT = rt.t + 25; }
    if (rt.t < J.dmgT && rt.t + 0.5 > J.gap) {
      let n = 0;
      rt.army.forNear(u.pos.x, u.pos.z, 35, (o) => { if (o.alive && o.team !== u.team && !o.fleeing && !o.isStruct && o.group?.name === '取って返す新手' && !o.group.routed) n++; });
      if (n > 10) J.gap = rt.t + 1;
    }
  }
  if (!J || J.done || J.wave || J.gap == null || !u?.alive || J.dmhI === J.i || /[?&]k1223dmh=0/.test(globalThis.location?.search || '')) return;
  J.dmhI = J.i;
  if (u.hp < u.maxHp * 0.85) u.hp = Math.min(u.maxHp * 0.85, u.hp + u.maxHp * 0.15);
};
// 12/25 01:40 UTC クラウド domyoji の持ち主（act bot 0045 の 681秒・段 end：★★『兵が戦場の外』味方の侍二人 (-111,-237) 26回）：
//   allyWatch は戦の update（888 行）と逆寄せの k780HoldTick から回るが、逆寄せの締め（frozenEnd）・時の打ち切り（pacingExpired）の後は
//   どちらも止まり、端を越えた味方が残った。毎コマ必ず回る口（def.lateUpdate・battle.js）からも呼ぶ（一秒に一度の数えは同じ・?k1225dmX=0 で前）
domyoji.lateUpdate = (rt, dt) => {
  if (/[?&]k1225dmX=0/.test(globalThis.location?.search || '')) return;
  try { domyoji.allyWatch(rt, dt || 0); } catch (e) { /* そのまま */ }
};

// K1226AR（12/26 試し遊び j の2・kaito 12/06「任務は本人がやらないと進まない」）：小松山・瀬・東岸は、味方の討ち取りと刻だけで次へ進み、
//   印へ歩くだけ（一度も振らない）で勝てた。次の任務へ移る三つの口（薄田の着陣・誉田の着陣・勝ち）を、本人が討つ・当てる・弓鉄砲・刃を六秒まで預かる
//   （八尾若江と同じ k1211_jibun.js の討つ段。段の備が倒れるか逃げた後は一振り）。小松山の中の波（F.step 1〜3）は一つの段に数える。
//   預かり中は共通の知らせ（need_cue.js）。止まって二十秒の本人が、段の敵が尽きた場では残る敵を指し（k1226_teki.js）、戦場に敵が一人も居ない時だけ印まで自分の足で歩いて進む。敵の数・動き・刻は同じ。?k1226aruku=0 で前
const K1226AR_OFF = typeof location !== 'undefined' && /[?&]k1226aruku=0(&|$)/.test(location.search);
const k1226Spent = (g) => !g || g.routed || !g.units.some((u) => u.alive && !u.gone && !u.dying && !u.downed && !u.fleeing && !u.woundOut);
const k1226Gs = (F) => (F.step < 4 ? [F.g1, F.gotoG, F.yamada, F.furusawa, F.atozonae] : F.step === 4 ? F.w4 || [] : [F.sanaG, F.sanaR]).filter(Boolean);
if (!K1226AR_OFF) {
  jibunGate(domyoji, {
    stepOf: (rt) => { const n = rt.flags?.step || 0; return n && n < 4 ? 1 : n; },
    fight: (rt) => rt.def === domyoji, hand: true,
    gone: (rt) => { const gs = k1226Gs(rt.flags); return gs.length > 0 && gs.every(k1226Spent); },
    calls: ['susukida', 'lateArrive', 'win'],
  });
  domyoji.needCue = (rt, n, held, key) => {
    if (rt.def !== domyoji || !held) return;
    if (n === 5 && rt.flags.holdLeft === 0 && !rt.flags.k1226Hid) { rt.flags.k1226Hid = true; rt.objProgress('hold', ''); }   // 「あと0秒」を残さない
    const gs = k1226Gs(rt.flags), east = { x: FORD.x + 8, z: FORD.z };
    needMe(rt, key, n === 1 ? KOMA : n === 4 ? FORD : east, n === 1 ? '小松山' : n === 4 ? '瀬' : '東岸の旗', n === 1 ? FORD : n === 4 ? east : null, !gs.length).push(...nokoriTeki(rt, gs));
  };
}

// 12/26 19:45 UTC クラウド domyoji の持ち主（act bot --mobile 1938・1938-2：終の逆寄せで命が二割二分を切り、共通の『退』で 386秒・540秒に締まった＝十二〜十八分〔K658・K804〕に届かない）：
//   k13_domyoji・稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない（逆寄せの間は命の下限二割で倒れない・波は本人が討たねば進まず、十七分の刻で締まる。
//   波の数と強さ・本人の太刀は同じ・?k1226dmst=0 で前）
if (!/[?&]k1226dmst=0\b/.test(globalThis.location?.search || '')) domyoji.k780Stay = true;
