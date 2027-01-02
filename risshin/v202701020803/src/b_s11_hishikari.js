// 島津家編 11戦目「菱刈合戦」（永禄九年（1566）頃　薩摩国 北薩の川）。軽い型（light_battle.js）・K647（docs/house_shimazu.md ⑥）
//   史実：北薩の菱刈氏が相良氏の助けを受けて島津と争った（『島津国史』B・『相良家文書』A）。年・兵数・川の名は推（一六〇年代、とだけ分かる）。旗が近すぎて入り乱れる戦。
import * as THREE from 'three';
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
import { enemyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';
import { nobori } from './props.js';
import { troops, move as goTo } from './toyo15/kit.js';

// 12/24 クラウドさ（K717 菱刈 見せ場「③鉄砲・弓を受けながら渡る」「個性：水を渡った直後が最も危ない戦」）：川を渡る段（move）は敵が一人も居らず、
//   台詞の「渡る所を撃て！」だけで撃たれなかった→開戦の所で、向こう岸の水ぎわの土手（真ん中の道の左右）に菱刈の鉄砲と弓の組を四つ（侍一・鉄砲四・弓三ずつ＝本物の兵・
//   capKeep・幟一本ずつ・同じ家の兵が持つ）を据え、手前の岸と川を渡る本人の組を撃たせる（持ち場の撃ち手は的が遠いと自分では撃たないので、
//   五〜七秒ごとに筋書きの一斉射 scriptSalvo（本人は狙わない）と、本人の回り四〜九m への矢 scriptArrows を揃える）。組は持ち場を動かず（寄られた時だけ受ける）、
//   向こう岸で組み直す段（hold）に入ると土手から出て押し合いに加わる。?k1224s11=0 で前
const K1224S11 = !/[?&]k1224s11=0(&|$)/.test(globalThis.location?.search || '');
const KISHI = [[-30, -8], [-15, -7], [15, -7], [30, -8]];   // x, z（倍の前）。向こう岸の水ぎわの土手（川の中ほど z 約 3・幅 14）・柵（z −22）の手前・真ん中の道（|x|<9）は空ける（柵の裏では霞で見えなかった）
function kishiTick(rt, dt) {
  const F = rt.flags, st = F.step || 0;
  if (!F.s11Kishi) {
    if ((rt.t || 0) < 1.5 || F.ending) return;
    F.s11Kishi = [];
    for (const [x, z] of KISHI) {
      try {
        const g = enemyGroup(rt, { name: '向こう岸の菱刈の鉄砲衆', faction: 'hishikari', flag: FOE.flag, anchor: { x: x * W, z: z * W }, facing: 0, width: 4, fixed: true, noGuard: true,
          noAI: true, order: 'hold', aggro: 1, seekRange: 5, noRout: true, fullStrength: true, capKeep: 8, popOk: true }, dress([uS(1), uG(4), uB(3)], FOE));
        g.stay = true; g.stayFirm = true; g.noAIFirm = true; g.histStay = true;   // 全力の下知（all_out.js）が前線へ歩かせない＝渡りの間は土手で撃つ
        F.s11Kishi.push(g);
      } catch (e) { console.warn(e); }
    }
    return;
  }
  if (!F.s11Nobori) {
    const all = F.s11Kishi.flatMap((g) => g.units);
    if (all.length >= 24 || st >= 2) {
      F.s11Nobori = true;
      for (const g of F.s11Kishi) { const u = g.units.find((v) => v.type === 'samurai') || g.units[0]; if (u) rt.scene.add(nobori(rt.world, u.pos.x + 0.3, u.pos.z, 'hishikari', 6.5)); }
      // 撃ち手は土手の上に据える（塀の撃ち手と同じ u.perch・wall_volley.js）。据えないと、手前の岸の斬り合いへ川を渡って寄って行った（描かずの流しで内の二組）
      for (const g of F.s11Kishi) for (const u of g.units) if (u.alive && (u.type === 'gun' || u.type === 'bow')) { u.perch = { x: u.pos.x, y: u.pos.y, z: u.pos.z }; u.keepReal = true; u.heading = 0; u.speed = u.run = 0; }
    }
  }
  if (st < 2 && !F.ending && (F.s11VT = (F.s11VT ?? 4) - (dt || 0)) <= 0) {   // 渡る前と渡る間：向こう岸から揃えて撃つ
    F.s11VT = 5 + Math.random() * 2;
    const A = rt.army, P = rt.player?.u, mine = A.groups.filter((g) => g.team === (P ? P.team : 0) && !g.civ && g.count);
    let n = 0;
    for (const g of F.s11Kishi) { try { n += A.scriptSalvo(g, mine, 3, 95); } catch (e) { /* なし */ } }
    if (P && P.alive) { const a = Math.random() * 6.283, r = 4 + Math.random() * 5; try { n += A.scriptArrows(1, { x: P.pos.x + Math.cos(a) * r, z: P.pos.z + Math.sin(a) * r }, 4, false, 95); } catch (e) { /* なし */ } }
    F.s11Shots = (F.s11Shots || 0) + n;
    if (n >= 3) { const c = F.s11Kishi[1]?.units[0]?.pos; if (c) A.play('volley', { x: c.x, z: c.z }, 1.0); }
  }
  if (st >= 2 && !F.s11Out) {   // 向こう岸で組み直す段：柵の裏から出て押し合いに加わる
    F.s11Out = true;
    for (const g of F.s11Kishi) { for (const u of g.units) u.perch = null; g.noAI = false; g.stay = false; g.stayFirm = false; g.noAIFirm = false; g.histStay = false; g.aggro = 14; g.seekRange = 28; }
  }
}

// 12/25 クラウドさ（K717 菱刈 流れ⑦「味方の別働隊が渡河」）：丘を守る段の台詞「別働隊が上流を渡っておる」だけで、渡る別働隊が一人も居なかった
//   →その段に入ると、上流の手前の岸（丘の東・柵の切れた先）から島津の別働隊（侍二・足軽十二＝本物の兵・渡る間は戦わず討たれない・消さない）が
//   三列の縦隊で浅瀬を渡り、向こう岸に上がったら「渡り切った」の声と共に丘の斬り合いへ加わる。?k1225s11b=0 で前
const K1225S11B = !/[?&]k1225s11b=0(&|$)/.test(globalThis.location?.search || '');
function betsuTick(rt) {
  const F = rt.flags, st = F.step || 0;
  if (!F.s11Betsu) {
    if (st < 6 || F.ending) return;
    const A = { x: 86 * W, z: 26 * W }, B = { x: 80 * W, z: -30 * W };
    F._bwA = A; F._bwB = B; F._bwT0 = rt.t || 0;
    try {
      const g = F.s11Betsu = troops(rt, true, '島津の別働隊', A, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }], SHIMAZU, { facing: Math.PI, width: 3, capKeep: 14 });
      g.capKeep = 14; g.peaceful = true; g.fire = false; g.noRout = true; g.keepOnWin = true; g.marching = true;
      for (const u of g.units) { u.noTarget = true; u.invuln = true; u.keepReal = true; }
      goTo(g, B);
    } catch (e) { console.warn(e); F.s11Betsu = { units: [] }; }
    return;
  }
  const g = F.s11Betsu;
  if (!g.units || F.s11BetsuIn) return;
  const A = F._bwA, B = F._bwB, dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  const lead = Math.min(len, ((rt.t || 0) - F._bwT0) * 2.2), done = lead >= len;
  g.units.forEach((u, i) => {
    if (!u.alive) return;
    u.target = null; u.atk = null; u.watch = null; u.fleeing = false;
    const c = ((i % 3) - 1) * 1.6, back = Math.floor(i / 3) * 1.8, a = Math.max(0, lead - back);
    const q = u._bwQ || (u._bwQ = { x: 0, z: 0 });
    q.x = A.x + ux * a - uz * c; q.z = A.z + uz * a + ux * c;
    u.moveTo = Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 0.4 ? q : null;
  });
  if (done && (rt.t || 0) - F._bwT0 > len / 2.2 + 4) {   // 列の尻（七m 後ろ）まで上がってから
    F.s11BetsuIn = true;
    rt.scene.add(nobori(rt.world, B.x - 2, B.z, 'shimazu', 6.5));   // 渡り口に島津の幟を立てて残す（渡った印）
    g.peaceful = false; g.fire = true; g.marching = false;
    for (const u of g.units) { u.noTarget = false; u.invuln = false; u.moveTo = null; }
    goTo(g, { x: 34 * W, z: -54 * W }, true); g.aggro = 14; g.seekRange = 30;
    if (!F.ending) rt.say('島津の侍', '別働隊、渡り切ったぞ！　丘の味方に続け！', 3.2);
  }
}

// 11/26 クラウドナ三 K656 s11：平らな野に兵だけで当てられなかった。川の浅瀬の杭と、向こう岸の乱杭の柵・物見櫓・菱の紋の幕（菱刈の本陣）・大口城の門を足す（基本形だけ・毎コマ作らない）
function hishikariScene(rt) {
  const K = wideOf('s11_hishikari'), W = rt.world, h = (x, z) => (W.heightAt(x * K, z * K) || 0), g = new THREE.Group(); g.name = 'hishikariScene';
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.95 }), board = new THREE.MeshStandardMaterial({ color: 0x33302c, roughness: 0.85 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x2a3036, roughness: 0.9, side: THREE.DoubleSide }), diam = new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.9, side: THREE.DoubleSide });
  const box = new THREE.BoxGeometry(1, 1, 1), pyr = new THREE.ConeGeometry(1, 1, 4), cyl = new THREE.CylinderGeometry(0.12, 0.16, 1, 5), plane = new THREE.PlaneGeometry(1, 1);
  const put = (geo, mat, x, y, z, sx, sy, sz, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x * K, y, z * K); m.scale.set(sx, sy, sz); m.rotation.y = ry; m.rotation.z = rz; g.add(m); return m; };
  // 川の浅瀬の杭の列（渡りの目印・川の中）
  for (const x of [-8, 8]) for (let z = -6; z <= 10; z += 3) { const y = h(x, z); put(cyl, wood, x, y + 0.7, z, 1.4, 2.4, 1.4); }
  // 向こう岸の乱杭の柵（斜めの杭を並べる）。真ん中の道（x≈0）は開ける
  for (const z0 of [-22, -58]) for (let x = -70; x <= 70; x += 3.2) { if (Math.abs(x) < 9) continue; const y = h(x, z0); put(cyl, wood, x, y + 0.8, z0 + Math.sin(x) * 0.6, 1.2, 2.2, 1.2, 0, (x % 6.4 < 3.2 ? 0.35 : -0.35)); }
  // 物見櫓（岸の左右）
  for (const [x, z] of [[-46, -36], [46, -36], [-24, -118]]) { const y = h(x, z);
    for (const [dx, dz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) put(cyl, wood, x + dx, y + 2.3, z + dz, 1.6, 4.8, 1.6);
    put(box, wood, x, y + 4.9, z, 3.6, 0.3, 3.6); put(box, board, x, y + 5.7, z, 3.0, 1.4, 3.0); put(pyr, board, x, y + 7.1, z, 4.6, 1.5, 4.6, Math.PI / 4); }
  // 菱刈の本陣の幕（菱の紋の白い菱）
  for (let i = -3; i <= 3; i++) { const x = i * 6, z = -90, y = h(x, z); put(plane, cloth, x, y + 1.8, z, 5.8, 3.4, 1); put(plane, diam, x, y + 1.8, z + 0.05, 2.0, 2.0, 1, 0, Math.PI / 4); put(cyl, wood, x - 3, y + 1.8, z, 1.2, 3.8, 1.2); }
  // 大口城の門（戸神尾の奥）
  { const x = 0, z = -152, y = h(x, z); put(cyl, wood, x - 4, y + 3, z, 2.4, 6, 2.4); put(cyl, wood, x + 4, y + 3, z, 2.4, 6, 2.4); put(box, wood, x, y + 6.4, z, 11, 0.7, 1.2); put(pyr, board, x, y + 7.8, z, 10, 2, 3.4, Math.PI / 4); }
  rt.scene.add(g);
}
function scene(rt) { try { hishikariScene(rt); } catch (e) { /* 小道具が無くても戦は続ける */ } }

const W = wideOf('s11_hishikari');   // K834 共通の倍（field_wide.js）。座標は wideCfg で広げ、配列の地形と scene はここで通す
const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const FOE = { flag: 'hishikari', armor: 0x2a3036 };
const SPAWN = { x: 0, z: 70 };

export const s11_hishikari = lightBattle(wideCfg(W, {
  id: "s11_hishikari",
  date: "永禄九年（1566）頃　薩摩国 北薩の川",
  intro: "北薩の川の岸。菱刈と相良の旗が近すぎて、敵味方の見分けも付かぬ。島津の手が、川を渡って押し合う。",
  history: "永禄の頃（1560年代）、北薩の菱刈氏は、肥後の相良氏の助けを受け、島津と戦った。川と山に挟まれた狭い土地で、両軍の旗が近く、敵味方が入り乱れる戦になった。ここでの勝ちが、島津の北薩支配の足がかりになった。年・兵数は諸説あり、確かでない（『島津国史』B・『相良家文書』A）。",
  sides: { a: { name: "島津の軍", mon: 'shimazu', faction: 'shimazu' }, b: { name: "菱刈・相良の軍", mon: "hishikari", faction: "hishikari" } },
  force: { a: 5000, b: 5000 },
  thick: true, playerTaken: 0.38,   // K652②（11/25）：10分の戦に延ばした（act bot が受けの段で倒れた＝0.45→0.38）＝受けの段に三の手（thickWaves）・長い戦で体が持つよう受ける傷を少し軽く
  allyLook: SHIMAZU, foeLook: FOE,
  allyDmg: 0.38, foeDmg: 0.5, friendsSend: 2, minutes: 5,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  setup: scene,
  ...((K1224S11 || K1225S11B) ? { update(rt, dt) { if (K1224S11) kishiTick(rt, dt); if (K1225S11B) betsuTick(rt); } } : {}),
  world: {
    seed: 1566, time: "day", fogFar: 320,
    river: [[-200, 0], [-80, -2], [0, 4], [80, 2], [200, 6]].map(([x, z]) => [x * W, z * W]), riverW: 14,
    hills: [[-90, -50, 45, 8], [90, -50, 45, 8], [0, 150, 70, 8]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[0, 150], [0, 70], [0, 24], [0, -30], [0, -80]].map(([x, z]) => [x * W, z * W]), w: 3 }],
    ...(W > 1 ? { groundHalf: Math.round(240 * W), moveLim: Math.round(220 * W) } : {}),
    groves: [{ x: -80, z: 50, r: 24, n: 22 }, { x: 80, z: 50, r: 24, n: 22 }].map((g) => ({ ...g, r: g.r * W })),
    trees: 240, tufts: 1300,
  },
  allies: [
    { name: "島津義久の旗本", at: { x: SPAWN.x + -8, z: SPAWN.z + 4 }, list: [busho("島津義久"), uS(4), uA(10)] },
    { name: "鉄砲衆", at: { x: SPAWN.x + 10, z: SPAWN.z + 2 }, list: [uS(1), uG(8)] },
    { name: "槍衆", at: { x: SPAWN.x + 2, z: SPAWN.z + 8 }, list: [uS(3), uA(14)] },
  ],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク権兵衛7（島津の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('川と山の狭間', '菱刈と相良の旗が近く、敵味方が入り乱れる')), dur: 12, heal: 0, say: [["組頭", "対岸に菱刈の旗が並んでおる。川は浅く見えて、足が取られる", 3.4], ["島津義久", "菱刈に、相良が加勢しておる。旗が近い。味方の旗をよう見よ", 3.6], ["組頭", "水を渡った直後が一番危ない。向こう岸で崩されるな", 3.2]] },
    { kind: 'fight', at: { x: 0, z: 24 }, obj: "川の手前に出た菱刈の先手を押し返す", title: "菱刈", sub: "川の岸の戦", max: 110,
      say: [["菱刈の侍", "川を渡らせるな！", 3]],
      foes: [{ name: "菱刈の先手", from: { x: 0, z: 12 }, list: [uS(3), uA(12)] }],
      reward: "川の手前を押し返した" },
    { kind: 'move', at: { x: 0, z: -30 }, label: "川の向こう", obj: "浅瀬を探し、鉄砲と弓を受けながら川を渡る", r: 12, max: 100,
      say: [["島津義久", "浅瀬はあそこじゃ。渡れ！", 3], ["菱刈の侍", "渡る所を撃て！　水の中で討ち取れ！", 3]] },
    { kind: 'hold', at: { x: 0, z: -30 }, label: "川の向こう", obj: "向こう岸で隊列を組み直し、入り乱れる敵を受け止める", r: 18, dur: 60, title: "入り乱れる", sub: "旗が近すぎる",
      say: [["組頭", "槍を揃えよ！　濡れたまま崩されるな", 3], ["組頭", "旗をよく見よ！　赤い縁が味方じゃ", 3]],
      waves: [{ t: 5, say: ["相良の侍", "相良勢、前へ！"], foes: [{ name: "相良の加勢", from: { x: -14, z: -44 }, list: [uS(3), uA(12)] }] }, { t: 28, say: ["菱刈の侍", "菱刈の本隊、押せ！"], foes: [{ name: "菱刈の本隊", from: { x: 14, z: -48 }, list: [uS(3), uA(12), uG(2)] }] }],
      reward: "入り乱れる中を持ちこたえた" },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['組頭', '傷を縛れ。まだ続くぞ', 3]], 0.5),
    // K717 ⑥：敵の騎馬が土手沿いに回る
    fightS({ x: -40, z: -20 }, '土手沿いに回る菱刈の騎馬を、槍を揃えて止める', '土手の騎馬', '菱刈の騎馬が土手沿いに回り込む', [['島津義久', '土手沿いに騎馬が回る！　槍を揃えよ！', 3]],
      [foe('土手沿いの菱刈の騎馬', -56, -36, [{ type: 'cavalry', n: 4 }, uS(1), uA(6)])], { later: [wave(26, '相良の侍', '騎馬に続け！', [foe('土手の相良の槍', -30, -40, [uS(2), uA(8)])])], reward: '土手沿いの騎馬を止めた' }),
    holdS({ x: 30, z: -50 }, '川の向こうの丘', '別働隊が渡る間、川向こうの丘を守り、相良の新手を受ける', '相良の新手', '相良の加勢が丘へ寄せる', [['島津義久', '別働隊が上流を渡っておる。それまで丘を持たせよ', 3.2], ['組頭', '相良の新手じゃ！　旗を見分けよ！', 3]],
      [wave(0, '相良の侍', '島津を川へ落とせ！', [foe('相良の新手', 40, -90, [uS(2), uA(12)])]), wave(30, '相良の侍', '横から回れ！', [foe('相良の新手の二', 70, -60, [uS(2), uA(10)])])], { reward: '相良の新手を受けきった' }),
    fightS({ x: -20, z: -54 }, '菱刈の横の備を破る', '菱刈の横の備', '菱の旗の横の備', [['島津義久', '横を崩せば、大将の備が裸になる', 3]],
      [foe('菱刈の横の備', -30, -68, [uS(2), uA(12)])], { later: [wave(28, '菱刈の侍', '横を守れ！', [foe('菱刈の横の弓', -44, -56, [uS(1), uB(6)])])], reward: '菱刈の横の備を破った' }),
    { kind: 'fight', at: { x: 0, z: -70 }, obj: "川を下りてくる菱刈の本隊を受け、大将の備を崩す", title: "菱刈の旗本", sub: "大将の備", max: 140,
      say: [["島津義久", "あの菱の旗じゃ！　討て！", 3], ["菱刈隆秋", "この菱刈、先祖代々の地じゃ。一歩も退かぬ！", 3]],
      foes: [{ name: "菱刈の旗本", from: { x: 0, z: -82 }, list: [busho('菱刈隆秋', { horse: true }), uS(3), uA(10)] }],
      reward: "菱刈の旗本を崩した" },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['組頭', '菱刈は大口の城へ退いた。追うぞ', 3]]),
    fightS({ x: 30, z: -96 }, '川を背に押し合い、大口城へ逃げ込む菱刈の兵を追う', '大口への道', '菱刈の兵が大口城へ逃げる', [['島津義久', '城へ入れるな。道で討て', 3]],
      [foe('大口へ逃げる兵', 40, -110, [uS(2), uA(12)])], { later: [wave(28, '菱刈の侍', '城の門を開けよ！', [foe('大口の門の兵', 20, -124, [uS(2), uA(8)])])], reward: '大口への道で菱刈を討った', limit: 90 }),
    holdS({ x: 0, z: -100 }, '戸神尾', '戸神尾で、大口城から打って出た相良・菱刈の兵を受ける', '戸神尾', '城兵が打って出る', [['組頭', '城から打って出てきた！　ここで受けて返すぞ', 3]],
      [wave(0, '相良の侍', '島津を追い払え！', [foe('大口の城兵', 0, -140, [uS(2), uA(12)])]), wave(30, '菱刈の侍', '押せ、押せ！', [foe('大口の城兵の二', -36, -130, [uS(2), uA(10)])]),
        wave(52, '相良の侍', '弓、放て！', [foe('大口の弓', 36, -130, [uS(1), uA(6), uB(4)])])], { reward: '戸神尾で城兵を受けきった', dur: 60, limit: 80 }),
    fightS({ x: 0, z: -130 }, '大口城の門で、相良の旗本を崩す', '大口城', '相良の旗本が門を守る', [['島津義久', '大口を取れば、北薩は島津のものじゃ', 3]],
      [foe('大口の相良の旗本', 0, -144, [boss('相良の侍大将'), uS(3), uA(10)])], { later: [wave(30, '相良の侍', '門を守れ！', [foe('大口の門の守り', -16, -150, [uS(2), uA(8)])])], reward: '大口城の門を破った', limit: 110 }),
  ],
  win: {
    banner: "菱刈勢 崩れる", sub: "入り乱れる川の戦を勝った", award: "菱刈・相良の軍を川の戦で破った",
    say: [["島津義久", "旗の見分けを誤らなんだ。よう戦うた", 3.2], /* 12/25 K494：新納忠元が大口の地頭に */ ['島津義久', '大口の城は、新納忠元に預ける', 3]],
  },
}));
export default s11_hishikari;
deepDef('s11_hishikari', s11_hishikari);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_shimazu.js（布陣の表）
