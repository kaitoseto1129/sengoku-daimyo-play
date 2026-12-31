// 島津家編 四戦目「岩屋城の戦い」（天正十四年〔1586〕七月・筑前国 岩屋城）。軽い型（light_battle.js）・H3（docs/house_shimazu.md ②④）
//   史実：島津の約二万が筑前へ攻め入り、大宰府の岩屋城を囲んだ。城主 高橋紹運は約七百六十で籠り、降伏の勧めを退けて半月ほど守り、
//   七月二十七日、城兵ほぼ全員が討死し、紹運は自刃した。島津方も多くの死傷を出した（『上井覚兼日記』A・太宰府市の解説 C。兵数は通説）。
//   この戦は島津が攻める側。主人公は攻め手の足軽で、籠城の最後の抵抗を押し切る。敵の義を見る側（家の編で唯一、相手が先に滅ぶ戦）。
//   山の斜面を曲輪ごとに登る作り（高遠 b_d14_takato.js の城の型を使い回し、攻め手の側へ入れ替え）。字・札・ボタンは足さない。
import * as THREE from 'three';
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
import { allyGroup } from './bhelp.js';
import { makeRockTraps } from './siege_rocks.js';

const W = wideOf('s04_iwaya');   // K834 共通の倍（field_wide.js）
const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const TAKAHASHI = { flag: 'takahashi', armor: 0x3a2a2a };
const SPAWN = { x: 0, z: -70 };
const SLOPE = { x: 0, z: -22 };      // 山の下の曲輪
const NI = { x: -18, z: 18 };        // 二の曲輪
const HON = { x: 0, z: 52 };         // 本丸

// 11/26 クラウドら K655：山城が場に無く当てられなかった。山の三つの曲輪（下・二・本丸）に、柵と逆茂木・櫓・木戸・本丸の館を足す（基本形だけ・毎コマ作らない）
function iwayaFort(rt) {
  const SL = { x: SLOPE.x * W, z: SLOPE.z * W }, NN = { x: NI.x * W, z: NI.z * W }, HH = { x: HON.x * W, z: HON.z * W };
  const RW = rt.world, h = (x, z) => (RW.heightAt(x, z) || 0), g = new THREE.Group(); g.name = 'iwayaFort';
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.95 }), board = new THREE.MeshStandardMaterial({ color: 0x33302c, roughness: 0.85 });
  const plaster = new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.9 }), earth = new THREE.MeshStandardMaterial({ color: 0x62523d, roughness: 1 });
  const box = new THREE.BoxGeometry(1, 1, 1), pyr = new THREE.ConeGeometry(1, 1, 4), cyl = new THREE.CylinderGeometry(0.12, 0.16, 1, 5);
  const put = (geo, mat, x, y, z, sx, sy, sz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry; g.add(m); return m; };
  // 曲輪ごとの柵（杭の列＋横木）。門の所は一つ切る
  const stockade = (cx, cz, rx, rz, gate) => {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz, y = h(x, z);
      if (gate && Math.abs(Math.atan2(Math.sin(a - gate), Math.cos(a - gate))) < 0.2) continue;
      const ry = -a + Math.PI / 2, len = Math.PI * 2 * Math.max(rx, rz) / n * 1.05;
      put(box, wood, x, y + 1.1, z, len, 0.22, 0.25, ry);
      put(box, wood, x, y + 1.7, z, len, 0.22, 0.25, ry);
      for (let k = -1; k <= 1; k++) put(cyl, wood, x + Math.cos(ry) * k * len * 0.4, y + 1.0, z - Math.sin(ry) * k * len * 0.4, 1, 2.4, 1);
      if (i % 3 === 0) put(box, earth, x - Math.cos(a) * 1.4, y + 0.3, z - Math.sin(a) * 1.4, len * 0.9, 0.6, 1.4, ry);   // 内側の土盛り
    }
  };
  stockade(SL.x, SL.z + 6, 30, 12, -Math.PI / 2);
  stockade(NN.x, NN.z + 4, 26, 14, -Math.PI / 2);
  stockade(HH.x, HH.z, 22, 15, -Math.PI / 2);
  // 櫓（二つ）と木戸の門
  const yagura = (x, z) => { const y = h(x, z); for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) put(cyl, wood, x + dx, y + 2.4, z + dz, 1.6, 5, 1.6);
    put(box, wood, x, y + 5.1, z, 3.8, 0.35, 3.8); put(box, plaster, x, y + 6.1, z, 3.2, 1.7, 3.2); put(pyr, board, x, y + 7.7, z, 4.8, 1.6, 4.8, Math.PI / 4); };
  yagura(NN.x - 20, NN.z + 8); yagura(HH.x + 14, HH.z - 8); yagura(HH.x - 14, HH.z - 8);
  for (const [gx, gz] of [[SL.x, SL.z - 6], [NN.x, NN.z - 10], [HH.x, HH.z - 15]]) {
    const y = h(gx, gz); put(cyl, wood, gx - 2.2, y + 2, gz, 2, 4.4, 2); put(cyl, wood, gx + 2.2, y + 2, gz, 2, 4.4, 2); put(box, wood, gx, y + 4.5, gz, 6.2, 0.5, 0.7); put(pyr, board, gx, y + 5.3, gz, 5.4, 1.2, 2.2, Math.PI / 4);
  }
  // 本丸の館（板葺）
  { const x = HH.x, z = HH.z + 6, y = h(x, z); put(box, wood, x, y + 1.8, z, 10, 3.6, 6); put(pyr, board, x, y + 4.6, z, 10.4, 2, 7, Math.PI / 4); }
  rt.scene.add(g);
}
// K717 岩屋城（12/24 クラウドさ）：紙「⑧島津方にも大量の負傷者」「勝利後：負傷者、死者、静かな城跡」が台詞（「坂の下は、倒れた味方で埋まっておる」）だけで、
//   坂に手負いの味方が一人も居なかった→二つの立て直しの段に入った時、本人が登って来た坂の下手（本人から七〜十六m・登る向きの後ろと脇）に
//   島津の手負いの足軽を七人ずつ据える（本物の兵・戦わない・討たれない・敵に狙われない）。四人は柄で体を支えた片膝（深手の休みの姿 woundRest）、
//   三人は座り込み（_crouch）。勝った後も城跡に残る（keepOnWin）。?k1224s04=0 で前
const K1224S04 = !/[?&]k1224s04=0(&|$)/.test(globalThis.location?.search || '');
const TEOI = [[-3, 7], [4, 8.5], [-7, 10.5], [1, 11.5], [7, 12.5], [-4, 14.5], [3, 16]];   // [脇, 後ろ] m（本人から坂の下手へ）
function teoiOut(rt, key) {
  const F = rt.flags, P = rt.player?.u;
  if (!K1224S04 || !P || F[key]) return;
  try {
    const dx = (SPAWN.x - HON.x) * W, dz = (SPAWN.z - HON.z) * W, L = Math.hypot(dx, dz) || 1, bx = dx / L, bz = dz / L;   // 坂の下（本丸から寄せ手の陣へ）の向き
    const homes = TEOI.map(([a, b]) => ({ x: P.pos.x + bx * b - bz * a, z: P.pos.z + bz * b + bx * a }));
    const g = F[key] = allyGroup(rt, { name: '手負いの島津の足軽', faction: 'shimazu', flag: SHIMAZU.flag, anchor: { ...homes[0] }, facing: Math.atan2(-bx, -bz), width: 4, fixed: true, noGuard: true,
      noAI: true, order: 'hold', aggro: 0, seekRange: 0, noRout: true, fullStrength: true, capKeep: TEOI.length, popOk: true },
      [{ type: 'ashigaru', n: TEOI.length, o: { ...SHIMAZU } }]);
    g.stay = true; g.stayFirm = true; g.noAIFirm = true; g.histStay = true; g.peaceful = true; g.fire = false; g.keepOnWin = true; g.civ = true;   // civ：敵の備の的・味方の数え・新手の寄せから外す
    g._teoiHomes = homes;
    (F._s04Teoi || (F._s04Teoi = [])).push(g);
  } catch (e) { console.warn(e); }
}
function teoiTick(rt) {
  const L = rt.flags._s04Teoi;
  if (!L) return;
  for (const g of L) g.units.forEach((u, i) => {
    if (!u.alive) return;
    const h = g._teoiHomes[i % g._teoiHomes.length];
    const D = g._teoiDone || (g._teoiDone = new WeakSet());
    if (!D.has(u)) {   // 生まれた時から据える所に置く（並びの置き場から一コマで跳ばない）
      D.add(u); u.invuln = true; u.noTarget = true; u.woundOut = true; u.civ = true;
      u.pos.set(h.x, rt.world.heightAt(h.x, h.z), h.z); u.mesh?.position.copy(u.pos); u._prevPos?.copy?.(u.pos);
      u.facing = (g.facing || 0) + ((i * 1.7) % 1.4) - 0.7;
    }
    u.target = null; u.atk = null; u.fleeing = false;
    u.hp = Math.min(u.hp, u.maxHp * 0.22);   // 深手の休み（片膝と柄で支える姿）は命が三割を切った止まった兵に出る。立て直しの heal で立ち上がらせない
    if (i % 7 >= 4) u._crouch = true;        // 三人は座り込む
    u.moveTo = Math.hypot(h.x - u.pos.x, h.z - u.pos.z) > 0.8 ? h : null;
  });
}
// K717 岩屋城 流れ⑤「鉄砲・石・矢」（12/26 クラウドさ）：二の曲輪の段の「石を落とし矢を射る城兵」「岩が落ちる！　散れ」が台詞だけで、石が一つも落ちなかった
//   →共通の落石（siege_rocks.js・信貴山と同じ。合図の帯→転がる→当たる・本人は一つで命の三分の一まで）を二か所に置く。
//   筋は場の高さを見て、目当ての所から一番の上り手（本丸の側）へ二十二m 上から転がし、目当てを越えて十m 下まで。兵は足さない・段と敵の数は変えない。?k1226s04r=0 で前
const K1226S04R = !/[?&]k1226s04r=0(&|$)/.test(globalThis.location?.search || '');
function rockLane(rt, tx, tz) {
  const h = (x, z) => rt.world.heightAt(x, z) || 0;
  let best = null;
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = tx + Math.sin(a) * 22, z = tz + Math.cos(a) * 22, y = h(x, z); if (!best || y > best.y) best = { x, z, y, a }; }
  const sx = Math.sin(best.a), sz = Math.cos(best.a);
  return [[tx + sx * 22, tz + sz * 22], [tx + sx * 11, tz + sz * 11], [tx, tz], [tx - sx * 10, tz - sz * 10]];
}
function rocks(rt) {
  const F = rt.flags, step = () => F.step || 0;
  F.s04Rocks = makeRockTraps(rt, { posts: [
    // 二の曲輪を破る段（三つ目の任務）：曲輪の口へ寄せる所へ、内から石と丸太
    { id: 'ni', team: 1, stock: 4, interval: [12, 18], lane: rockLane(rt, NI.x * W, NI.z * W - 6), active: () => step() === 2 && !rt.over },
    // 二の曲輪の脇を守る段（四つ目）：上の城兵が岩を落とす＝一度の合図で二つ三つ横に散って転がる
    { id: 'waki', team: 1, stock: 6, interval: [9, 14], burst: 2, spread: 3, lane: rockLane(rt, (NI.x + 20) * W, (NI.z + 4) * W), active: () => step() === 3 && !rt.over }] });
}
function scene(rt) { try { iwayaFort(rt); } catch (e) { /* 小道具が無くても戦は続ける */ } if (K1226S04R) try { rocks(rt); } catch (e) { console.warn(e); } }

export const s04_iwaya = lightBattle(wideCfg(W, {
  id: 's04_iwaya',
  date: '天正十四年（1586）七月　朝　筑前国 岩屋城',
  intro: '島津の二万が岩屋城を囲んで半月。城に籠る高橋紹運の兵は七百六十。降らぬと決めた城を、足軽は一つずつ曲輪を登って攻める。',
  history: '天正十四年（1586）七月、島津の約二万が筑前の岩屋城を囲んだ。城主の高橋紹運は約七百六十で籠り、降伏の勧めを退けて半月ほど守った。七月二十七日、城は落ち、兵はほぼ全員が討死し、紹運は自刃した。攻めた島津方も多くの死傷を出し、このあと島津の勢いは筑前で止まっていく。',
  sides: { a: { name: '島津の攻め手', mon: 'shimazu', faction: 'shimazu' }, b: { name: '高橋紹運の城兵', mon: 'takahashi', faction: 'takahashi' } },
  force: { a: 20000, b: 760 },
  thick: true, playerTaken: 0.45,   // K652②（11/25）：10分の戦に延ばした＝受けの段に三の手（thickWaves）・長い戦で体が持つよう受ける傷を少し軽く
  allyLook: SHIMAZU, foeLook: TAKAHASHI,
  allyDmg: 0.35,
  friendsSend: 2,
  minutes: 6,
  setup: scene,
  update(rt, dt) { if (K1224S04) teoiTick(rt); if (rt.flags.s04Rocks && !rt.over) rt.flags.s04Rocks.tick(dt || 0.016); },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: {
    seed: 15860727, time: 'day', fogFar: 420,
    hills: [[0, 30, 70, 20], [-80, 10, 50, 12], [80, 20, 50, 12], [0, 120, 90, 22]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[0, -110], [0, -70], [0, -22], [-18, 18], [0, 52]].map(([x, z]) => [x * W, z * W]), w: 3 }],
    ...(W > 1 ? { groundHalf: Math.round(240 * W), moveLim: Math.round(220 * W) } : {}),
    groves: [{ x: -110, z: -30, r: 28, n: 26 }, { x: 110, z: -20, r: 28, n: 26 }].map((g) => ({ ...g, r: g.r * W })),
    trees: 320, tufts: 1600,
  },
  allies: [
    { name: '島津の攻め手の組頭', at: { x: SPAWN.x - 8, z: SPAWN.z + 4 }, list: [busho('島津忠長'), uS(4), uA(14)] },
    { name: '島津の鉄砲衆', at: { x: SPAWN.x + 10, z: SPAWN.z + 2 }, list: [uS(1), uG(10)] },
    { name: '攻め手の槍衆', at: { x: SPAWN.x + 2, z: SPAWN.z + 8 }, list: [uS(3), uA(16)] },
  ],
  steps: [
    // 11/27 クラウドか K658：K674 の段が本丸の下の後に山の下へ戻っていた（行き戻り）→山の下から本丸へ一筋に並べ直し、重なる休みを一つ削り、塀の内で寄れない東の曲輪と水の手の段に上限80秒（人の速さで15分の内へ）
    // K355（12/05 iMac）：漫画の場面は見出しで出す。センゴク権兵衛8（九州の前半）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('岩屋城の七百', '四王寺山の小さな城。紹運の兵は一歩も退かぬ')), dur: 10, heal: 0, say: [
      ['組頭', '四王寺山の岩屋城じゃ。城下から見上げれば、山の上に小さな城が立っておる', 3.2],
      ['島津忠長', '使いを出した。降れば命は取らぬと。……紹運の返事は、「降らぬ」じゃ', 3.6],
      ['島津忠長', '城は七百六十、こちらは二万。それでも半月かかった。今日で終わらせる', 3.4],
      ['組頭', '敵ながら見事な者じゃ。じゃが曲輪を一つずつ登れ', 3.2]] },
    { kind: 'fight', at: SLOPE, obj: '山の下の曲輪の城兵を押し返して登る', title: '岩屋城', sub: '降らぬと決めた城',
      say: [['城兵', '島津、ここまでじゃ！　一人も通すな！', 3]],
      foes: [{ name: '下の曲輪の城兵', from: { x: SLOPE.x, z: SLOPE.z + 14 }, list: [uS(3), uA(16)] }, { name: '城の鉄砲', from: { x: SLOPE.x + 12, z: SLOPE.z + 22 }, list: [uG(6)] }],
      max: 100, reward: '山の下の曲輪を登った' },
    { kind: 'fight', at: { x: NI.x - 14, z: NI.z - 30 }, obj: '山の下の木戸で、矢を射る高橋の弓を討つ', max: 100, limit: 90,
      say: [['島津忠長', '木戸の弓を黙らせよ', 3.2]],
      foes: [{ name: '高橋の弓', from: { x: NI.x - 2, z: NI.z - 42 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '山の下の木戸を押さえた' },
    { kind: 'rest', banner: ['迫る秀吉', 'ここで日を費やすほど、豊臣の大軍が近づく'], dur: 8, heal: 0.4, fn: (r) => teoiOut(r, 's04Teoi1'), say: [['組頭', '城の者は一歩も退かぬ。傷を縛れ、次は二の曲輪じゃ', 3], ['負傷した兵', '足が……動かぬ。誰か、肩を貸してくれ', 3]] },
    { kind: 'fight', at: NI, obj: '二の曲輪で、石を落とし矢を射る城兵を破る', title: '二の曲輪', sub: '少数の城兵が粘る',
      say: [['城兵', '紹運様が本丸におられる！　持ちこたえよ！', 3]],
      foes: [{ name: '二の曲輪の城兵', from: { x: NI.x + 4, z: NI.z + 12 }, list: [uS(3), uA(14)] }, { name: '曲輪の弓', from: { x: NI.x - 8, z: NI.z + 18 }, list: [uB(5)] }],
      max: 110, reward: '二の曲輪を破った' },
    { kind: 'hold', at: { x: NI.x + 20, z: NI.z + 4 }, label: '二の曲輪の脇', obj: '二の曲輪の脇で、岩を落とす城兵を受け止める', r: 16, dur: 45,
      say: [['見張り', '岩が落ちる！　散れ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '岩を落とす城兵', from: { x: NI.x + 32, z: NI.z - 8 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '岩を落とす城兵', from: { x: NI.x + 6, z: NI.z + 18 }, list: [uS(2), uA(7)] }] }],
      reward: '二の曲輪の脇を守った' },
    { kind: 'rest', dur: 10, heal: 0.35, fn: (r) => teoiOut(r, 's04Teoi2'), say: [['負傷した兵', '坂の下は、倒れた味方で埋まっておる……', 3.2], ['島津忠長', '攻め手の死傷は数え切れぬ。本丸だけが残った。敵の大将は、最後まで城に残るつもりじゃ', 3.6]] },
    holdS({ x: -18, z: 18 }, '二の曲輪', '取った二の曲輪を守り、打って出た城兵を受ける', '城兵の打って出', '七百余りの城兵が何度も打って出る', [['島津忠長', '城兵は少ない。じゃが一人一人が死ぬ気じゃ', 3.2]],
      [wave(0, '城兵', '曲輪を取り返せ！', [foe('打って出た城兵', -18, 48, [uS(2), uA(12)])]), wave(30, '城兵', '横から突け！', [foe('打って出た城兵の二', 14, 40, [uS(2), uA(10)])]),
        wave(52, '城兵', '弓、射かけよ！', [foe('曲輪の弓の二', -40, 40, [uS(1), uA(6), uB(4)])])], { reward: '二の曲輪を守った' }),
    fightS({ x: 30, z: 20 }, '東の曲輪の塀を破る', '東の曲輪', '塀の内から鉄砲が撃つ', [['組頭', '塀に取り付け！　死人の山を越えて登れ', 3]],
      [foe('東の曲輪の城兵', 34, 34, [uS(2), uA(12)]), foe('東の曲輪の鉄砲', 20, 40, [uG(5)])], { limit: 80, later: [wave(26, '城兵', '一人も入れるな！', [foe('東の曲輪の守り', 46, 26, [uS(2), uA(8)])])], reward: '東の曲輪を破った' }),
    fightS({ x: -30, z: 40 }, '水の手の曲輪を取る', '水の手', '城兵が水の手を守る', [['島津忠長', '水の手を取れば、城は持たぬ', 3]],
      [foe('水の手の城兵', -36, 54, [uS(2), uA(12)])], { limit: 80, later: [wave(28, '城兵', '水の手を渡すな！', [foe('水の手の弓', -20, 60, [uS(1), uB(6)])])], reward: '水の手の曲輪を取った' }),
    { kind: 'fight', at: { x: NI.x - 10, z: NI.z + 24 }, obj: '本丸の下の堀で、最後に打って出る高橋の兵を斬り伏せる', max: 100, limit: 90,
      say: [['島津忠長', '最後まで退かぬ者どもじゃ。討て', 3.2]],
      foes: [{ name: '高橋の最後の兵', from: { x: NI.x + 2, z: NI.z + 12 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '本丸の下の堀を取った' },
    holdS({ x: 10, z: 36 }, '本丸の下', '本丸の下で、紹運の最後の打って出を受ける', '最後の打って出', '紹運の手が本丸から打って出る', [['組頭', '本丸から打って出てくるぞ！　構えよ！', 3]],
      [wave(0, '城兵', '紹運様の御前じゃ！　死ね、死ね！', [foe('本丸の打って出', 0, 64, [uS(2), uA(12)])]), wave(30, '城兵', 'まだじゃ！', [foe('本丸の打って出の二', 24, 60, [uS(2), uA(10)])])], { reward: '紹運の打って出を受けきった' }),
    { kind: 'fight', at: HON, obj: '本丸で、最後まで戦う高橋紹運の兵を討つ', title: '本丸', sub: '紹運の最後の戦い', max: 150,
      say: [['高橋紹運', '島津の者ども、ここが最後じゃ。かかって参れ', 3.4], ['城兵', '玉砕じゃ！　紹運様と共に、一人も降るな！', 3]],
      foes: [{ name: '高橋紹運の旗本', from: { x: HON.x, z: HON.z + 12 }, list: [{ type: 'samurai', n: 1, o: { name: '高橋紹運', horse: false } }, uS(2), uA(4)] }],   // K717：城兵は一人ずつ減り、最後は少数の武士だけが残る（紹運は HP の多い大将にしない）
      later: [{ t: 25, say: ['城兵', '紹運様をお守りせよ！　死ぬ気で戦え！'], foes: [{ name: '本丸の城兵', from: { x: HON.x - 10, z: HON.z + 18 }, list: [uS(1), uA(3)] }] }],
      reward: '本丸の高橋紹運の兵を討った' },

  ],
  win: {
    banner: '岩屋城 落ちる', sub: '勝ち鬨は上がらなかった。静かな城跡だけが残った', award: '岩屋城の本丸で高橋紹運の最後の抵抗を押し切った',
    say: [['組頭', '紹運殿が腹を召された。城の者は、誰も降らなんだ', 3.4],
      ['組頭', '紹運殿の歌が残っておった。「屍をば岩屋の苔に埋みてぞ　雲居の空に名をとどむべき」', 5], /* 12/25 K494：紹運の辞世（伝え） */ ['島津忠長', '……これを勝ちと言うのか', 3.4],
      ['島津忠長', '攻め手も多く倒れた。この城は、島津の勢いを止めるやもしれぬ', 3.6], /* 12/25 K494：立花宗茂 */ ['島津忠長', '立花山には紹運の子、宗茂がおる。あの父の子じゃ、たやすくは落ちまい', 4]],
  },
}));
s04_iwaya.quietWin = true;   // K717③（12/23 クラウドさ）：紙「勝利後：勝ち鬨を大きくしない。静かな城跡」＝鬨の声・槍を掲げる輪・勝ちの曲を出さない（victory_moment.js・audio.js afterBattle・?k717q=0 で前）
if (K1226S04R) s04_iwaya.rockAllyTaken = 0.4;   // 12/26 クラウドさ：落石が味方の備を削って後の持ち場の段を崩さないよう、味方が石から受ける傷は四割（siege_rocks.js strike）
export default s04_iwaya;
deepDef('s04_iwaya', s04_iwaya);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_shimazu.js（布陣の表）
