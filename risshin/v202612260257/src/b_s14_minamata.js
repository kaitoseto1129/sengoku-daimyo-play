// 島津家編 14戦目「水俣城の戦い（肥後侵攻）」（天正九年（1581）九月　肥後国 水俣）。軽い型（light_battle.js）・K647（docs/house_shimazu.md ⑥）
//   史実：島津義久・義弘が、相良義陽の水俣城を攻め、義陽は降った（『上井覚兼日記』A・水俣市の解説 C）。兵数は推。海沿いと山の戦、海からの補給を守る。
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { withCastle } from './light_castle.js';
import { stopMusic } from './audio.js';
import { MINAMATA_PLAN } from './castles/minamata.js';   // K655 11/26 クラウドし：城が場に無く当てられなかった→丘の上の水俣城を置く
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
import * as THREE from 'three';
import { litWood } from './lit_wood.js';
import { poleHeld } from './props.js';
import { troops, move as goTo } from './toyo15/kit.js';
import { buildFieldworks } from './yasen_obstacles.js';
import { jikanHold } from './k780_jikan.js';   // 12/25 クラウドさ：逆寄せを降伏の使者の前に

const W = wideOf('s14_minamata');   // K834 共通の倍（field_wide.js）。座標は wideCfg で広げ、配列の地形と城の置き所はここで通す
const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const FOE = { flag: 'sagara', armor: 0x3a2a28 };
const SPAWN = { x: 0, z: 70 };
// K717 ③「浅瀬を渡る」（12/25 クラウドさ）：開けの台詞は「川と浅瀬が城を巡っておる」、西の砦の段は「浅瀬を渡り」なのに、野に川が無かった（world に海だけ）。
//   荷駄の道の西を、南の丘の裾から北へ下って西の海へ注ぐ浅い川（水俣川の河口・幅十・深さ〇・四五）を引き、西の砦をその曲がりの内に置く。
//   本人は荷駄の道から西の砦へ浅瀬を渡り、浜の陣へまた渡り返す。段の行き先・敵の数は変えない。?k1225s14r=0 で前
const K1225S14R = !/[?&]k1225s14r=0(&|$)/.test(globalThis.location?.search || '');
const S14_RIVER = [[-94, -12], [-64, -16], [-38, -18], [-22, -24], [-20, -36], [-24, -48], [-32, -60]];

// K717：最後の段（降伏の使者を迎える）に入ったら、戦いの音（曲）を止め、敵は攻めずに静かに待つ
function quietEnd(rt) {
  const F = rt.flags;
  if (F._s14Quiet || (F.step || 0) < 9 || F.s14AwaitWave) return;   // 12/25 クラウドさ：逆寄せの間は待ち、崩した後に新手の残りも静める
  F._s14Quiet = true;
  try { stopMusic(2); } catch (e) { /* なし */ }
  for (const g of rt.army?.groups || []) if (g.team !== rt.player?.u?.team && g.count) { g.order = 'hold'; g.aggro = 0; g.seekRange = 0; }
}
// K717 見せ場（12/24 クラウドさ）：「城門から白旗の使者が出てくる」が台詞だけで、絵に使者も白旗も無かった。
//   奥の曲輪を降した後の静かな間（十四秒）に、本丸の館の前から白旗を掲げた使者（侍一・供二＝本物の兵・戦わない・討たれない）が出て、
//   本丸の口を抜けて城門の前（最後の段の行き先）まで歩き、島津の側を向いて待つ。白旗は供の一人が持つ（orphan_flags の決まり）。?k1224s14=0 で前
const K1224S14 = !/[?&]k1224s14=0(&|$)/.test(globalThis.location?.search || '');
const ENVOY_FROM = { x: -4 * W, z: -82 * W - 12 }, ENVOY_TO = { x: 0, z: -72 * W - 3 };
function envoyOut(rt) {
  const F = rt.flags;
  if (F.s14Envoy) return;
  try {
    const g = F.s14Envoy = troops(rt, false, '降伏の使者', ENVOY_FROM, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 2 }], FOE, { aggro: 0, seek: 0, faction: 'sagara', facing: 0 });
    g.peaceful = true; g.fire = false; g.civ = true; g.keepOnWin = true; g.noRout = true;
    for (const u of g.units) { u.noTarget = true; u.invuln = true; }
    goTo(g, ENVOY_TO); g.marching = true;
    const y = rt.world.heightAt(ENVOY_FROM.x, ENVOY_FROM.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.2, 5), litWood({ color: 0x5a4632 }));
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), new THREE.MeshLambertMaterial({ color: 0xf2efe6, side: THREE.DoubleSide }));
    const fly = new THREE.Group(); cloth.position.set(0.58, 0, 0); fly.add(cloth); fly.position.set(0, 4.0, 0); pole.position.set(0, 2.6, 0);
    const wf = new THREE.Group(); wf.position.set(ENVOY_FROM.x, y, ENVOY_FROM.z); wf.add(pole, fly);
    rt.scene.add(poleHeld(wf, 1)); F.s14White = fly; F.s14WhiteStand = wf;
  } catch (e) { console.warn(e); }
}
function envoyTick(rt) {
  const F = rt.flags, g = F.s14Envoy;
  if (!g) return;
  if (F.s14White) F.s14White.rotation.y = Math.sin(rt.t * 1.7) * 0.25;
  const e0 = g.units.find((u) => u.alive), hm = F.s14WhiteStand?.userData.k2Home;
  if (hm && e0) { hm.x = e0.pos.x; hm.z = e0.pos.z; }
  // 使者は戦わず、一人ずつ城門の前へ歩いて島津の側（+z）を向く（組の下知だけだと近くの島津の兵に構えて足踏みする）
  g.units.forEach((u, i) => {
    if (!u.alive) return;
    u.target = null; u.atk = null; u.watch = null; u.fleeing = false;
    const q = u._envoyTo || (u._envoyTo = { x: ENVOY_TO.x + (i - 1) * 1.6, z: ENVOY_TO.z - Math.abs(i - 1) * 0.8 });
    u.moveTo = Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 0.8 ? q : null;
  });
  g.facing = 0;
}
// K717 見せ場（要件書 水俣城「最後は斬り合いではない。戦闘音が止まり、城門から白旗の使者が出てくる」・12/25 23 UTC クラウドさ）：
//   使者を迎えて「刀を収めよ」と締めた後に、共通の逆寄せ（k780）が「待て、まだ終わらぬ。敵の新手が取って返して来るぞ」で始まり、
//   降った城の兵が二分ほど斬り掛かって来た（筋が逆・一宮城 t05 と同じ根）。奥の曲輪を降した所で先に逆寄せ（城兵の最後の打って出＝流れ⑤ 城方の反撃）を済ませ、
//   崩した後に静かな間・白旗の使者・城門の前へ進める（逆寄せの数・長さの物差しは共通のまま・十二分を過ぎていれば逆寄せは出ない）。?k1225s14g=0 で前
const K1225S14G = !/[?&]k1225s14g=0(&|$)/.test(globalThis.location?.search || '');
const ENVOY_SAY = [['組頭', '……鉄砲の音が止んだ。城の中が静かじゃ', 3.2], ['足軽', '館の前に白い旗じゃ！　使者が出て来るぞ', 3.2]];
function envoySay(rt) { let d = 0.5; for (const [w, t, du] of ENVOY_SAY) { rt.after(d, () => rt.say(w, t, du)); d += du + 0.4; } }
function envoyRest(rt) {
  if (K1225S14G && !rt.flags.s14WaveDone) {
    const F = rt.flags, main = rt.tracker?.main;
    if (rt.tracker) rt.tracker.main = true;
    rt.def.k780IgnoreStages = true;
    let ok = false;
    try { ok = jikanHold(rt, { scriptedEnd: true }, 1); } finally { delete rt.def.k780IgnoreStages; }
    F.s14WaveDone = true;
    if (ok) { F.s14AwaitWave = true; F.s14Main = main; return; }
    if (rt.tracker) rt.tracker.main = main;
  }
  envoyOut(rt); if (K1225S14G) envoySay(rt);
}
// 逆寄せを崩した後（k780 の finishHold が呼ぶ）：止めていた段の続き＝静かな間の時計を始めからにして、使者を出す
function s14Resume(rt) {
  const F = rt.flags;
  if (!F.s14AwaitWave) return false;
  F.s14AwaitWave = false;
  if (rt.tracker) rt.tracker.main = F.s14Main ?? null;
  const C = F.dp?.cur; if (C) C.t0 = rt.t;
  envoyOut(rt); envoySay(rt);
  return true;
}
// K717 ④「柵を突破」（12/25 クラウドさ）：西の砦の段の任務は「浅瀬を渡り、城外の柵と西の砦を破る」なのに、浅瀬の先に柵が無かった。
//   浅瀬を渡った西の岸に相良の柵（打てば倒れる・hp300・中ほどに口を二つ）を一列立てる。兵は足さない・段の行き先と敵の数は変えない。?k1225s14s=0 で前
const K1225S14S = !/[?&]k1225s14s=0(&|$)/.test(globalThis.location?.search || '');
function westFence(rt) {
  try {
    rt.flags.s14Saku = buildFieldworks(rt, { team: 1, fences: [{ pts: [[-30, -16], [-32, -30], [-34, -46]].map(([x, z]) => [x * W, z * W]), hp: 300, gaps: [2, 6], name: '城外の柵' }] });
  } catch (e) { console.warn('s14 柵', e); }
}
export const s14_minamata = withCastle(lightBattle(wideCfg(W, {
  id: "s14_minamata",
  date: "天正九年（1581）九月　肥後国 水俣",
  intro: "肥後の水俣。相良義陽の水俣城を、山と海から攻める。島津は海から兵糧を運ぶ。あなたは補給の道を守る足軽。",
  history: "天正九年（1581）、島津義久・義弘は肥後の相良義陽を攻め、水俣城を囲んだ。海からは船で兵糧が運ばれ、山からは兵が城へ迫った。相良義陽は降り、島津は肥後へ勢いを広げた。兵数は諸説ある（『上井覚兼日記』A・水俣市の解説 C）。",
  sides: { a: { name: "島津義久・義弘の軍", mon: 'shimazu', faction: 'shimazu' }, b: { name: "相良義陽の軍", mon: "sagara", faction: "sagara" } },
  force: { a: 12000, b: 7000 },
  thick: true, playerTaken: 0.45,   // K652②（11/25）：10分の戦に延ばした＝受けの段に三の手（thickWaves）・長い戦で体が持つよう受ける傷を少し軽く
  allyLook: SHIMAZU, foeLook: FOE,
  allyDmg: 0.38, foeDmg: 0.5, friendsSend: 2, minutes: 5,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  world: {
    seed: 1581, time: "day", fogFar: 340,
    ...(K1225S14R ? { river: S14_RIVER.map(([x, z]) => [x * W, z * W]), riverW: 10, riverDepth: 0.45 } : {}),
    sea: [{ pts: [[-120, -220], [-120, 0], [-120, 220]].map(([x, z]) => [x * W, z * W]), w: 60 * W, depth: 0.6, still: false, levelAt: () => -0.4 }],
    hills: [[60, -30, 60, 14], [-40, -90, 40, 8], [120, 40, 40, 7]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[-20, 150], [-10, 70], [0, 24], [8, -16], [0, -56], [0, -110]].map(([x, z]) => [x * W, z * W]), w: 3 }],
    ...(W > 1 ? { groundHalf: Math.round(240 * W), moveLim: Math.round(220 * W) } : {}),
    groves: [{ x: 70, z: 50, r: 26, n: 26 }, { x: 40, z: -70, r: 22, n: 20 }].map((g) => ({ ...g, r: g.r * W })),
    trees: 260, tufts: 1200,
  },
  allies: [
    { name: "島津義弘の旗本", at: { x: SPAWN.x + -8, z: SPAWN.z + 4 }, list: [busho("島津義弘"), uS(4), uA(10)] },
    { name: "鉄砲衆", at: { x: SPAWN.x + 10, z: SPAWN.z + 2 }, list: [uS(1), uG(8)] },
    { name: "槍衆", at: { x: SPAWN.x + 2, z: SPAWN.z + 8 }, list: [uS(3), uA(14)] },
  ],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク権兵衛7（島津の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('海と山の囲み', '船が兵糧を運び、山から島津の兵が水俣へ迫る')), dur: 10, heal: 0, say: [["組頭", "あれが水俣城じゃ。海と山の間に、川と浅瀬が城を巡っておる", 3.2], ["島津義弘", "水俣城は海と山の間。浅瀬を渡り、柵を破って城を囲む。船で兵糧を運び、救援を遮る", 3.8]] },
    { kind: 'fight', at: { x: 0, z: 24 }, obj: "浜の道に出る相良の砦の兵を押し返す", title: "水俣", sub: "海沿いの道", max: 110,
      say: [["相良の侍", "島津の船を近づけるな！", 3]],
      foes: [{ name: "浜の砦の兵", from: { x: 0, z: 12 }, list: [uS(3), uA(12)] }, { name: "砦の鉄砲", from: { x: 10, z: 4 }, list: [uG(4)] }],
      reward: "浜の砦を押し返した" },
    { kind: 'hold', at: { x: 0, z: -16 }, label: "補給の道", obj: "荷駄の道を守り、山から降る相良の救援を遮る", r: 18, dur: 50, limit: 60, title: "荷駄の道", sub: "山と海の間",
      say: [["島津義弘", "荷駄を守り抜け。城は兵糧が尽きれば落ちる", 3]],
      waves: [{ t: 6, say: ["相良の侍", "荷駄を奪え！"], foes: [{ name: "山の相良勢", from: { x: 20, z: -30 }, list: [uS(2), uA(10)] }] }, { t: 30, say: ["相良の侍", "もう一度じゃ！　山から下りよ！"], foes: [{ name: "相良の二の手", from: { x: 24, z: -36 }, list: [uS(3), uA(12), uG(2)] }] }],
      reward: "補給の道を守った" },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['組頭', '傷を縛れ。まだ続くぞ', 3]], 0.5),
    fightS({ x: -40, z: -30 }, '浅瀬を渡り、城外の柵と西の砦を破る', '西の砦', '城の西の砦が浜を見張る', [['島津義弘', '西の砦を取れ。海からの助けを断つ', 3]],
      [foe('西の砦の相良の兵', -46, -44, [uS(2), uA(10)]), foe('西の砦の鉄砲', -54, -36, [uS(1), uG(4)])], { reward: '西の砦を取った', limit: 80 }),
    holdS({ x: -30, z: 0 }, '浜の陣', '浜の陣を守り、舟で来た相良の救援を遮る', '舟の後詰', '相良の後詰が舟で浜へ上がる', [['組頭', '舟じゃ！　浜に上がらせるな！', 3]],
      [wave(0, '相良の侍', '浜に上がれ！　城を助けよ！', [foe('舟の後詰', -70, 10, [uS(2), uA(12)])]), wave(30, '相良の侍', '横から回れ！', [foe('舟の後詰の二', -66, -20, [uS(2), uA(10)])])], { reward: '舟の後詰を浜で止めた', dur: 50, limit: 60 }),
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: -16, z: 18 }, obj: '海べの船着きで、城の兵糧を守る相良の足軽を討ち、攻囲を続ける', max: 100, limit: 90,
      say: [['組頭', '船の米を取れ', 3.2]],
      foes: [{ name: '船着きの相良の足軽', from: { x: -4, z: 6 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '船着きの相良の足軽を討った' },
    // K656 見せ場（11/26 クラウドし）：史実の逸話＝囲みの中、島津の新納忠元が「秋風に 水俣落つる 木の葉かな」と上の句を矢文で城へ射込み、城を守る相良の犬童頼安が「寄せては沈む 月の浦波」と下の句を射返した（『新納忠元勲功記』ほか・水俣市の伝え）。
    //   本人が、矢文を射る忠元の前に立ち、矢文の射手を討ちに山を下る相良の後詰を止める（任務の字は ninmu10 の正のまま）
    { kind: 'hold', at: { x: 14, z: -4 }, label: '山の道で、城', obj: '山の道で、城へ入ろうとする相良の後詰を受け止める', r: 16, dur: 45, limit: 55, title: '矢文の連歌', sub: '新納忠元が城へ上の句を射込む',
      say: [['新納忠元', '城へ矢文じゃ。「秋風に　水俣落つる　木の葉かな」', 3.8], ['見張り', '相良の後詰が山を下る！　忠元様を守れ！', 3.2]],
      waves: [
        { t: 3, say: ['相良の侍', '矢文の射手を討て！'], foes: [{ name: '相良の後詰', from: { x: 26, z: -16 }, list: [uS(3), uA(9)] }] },
        { t: 22, say: ['犬童頼安', '返しの矢じゃ。「寄せては沈む　月の浦波」'], foes: [{ name: '相良の後詰', from: { x: 0, z: 10 }, list: [uS(2), uA(7)] }] }],
      reward: '矢文の連歌を射交わす間、山の道を守った' },
    { kind: 'fight', at: { x: -10, z: -48 }, obj: '二の丸の櫓で、鉄砲を据える相良の兵を討つ', max: 100, limit: 90,
      say: [['組頭', '櫓を取れ。撃たせるな', 3.2]],
      foes: [{ name: '櫓の相良の鉄砲', from: { x: 2, z: -60 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '二の丸の櫓を取った' },
    { kind: 'fight', at: { x: 0, z: -56 }, obj: "水俣城の門で、相良義陽の旗本を破る", title: "水俣城", sub: "義陽の旗本", max: 140,
      say: [["島津義弘", "城の兵糧は尽きた。門を破れ", 3]],
      foes: [{ name: "相良義陽の旗本", from: { x: 0, z: -68 }, list: [busho('相良義陽', { horse: true }), uS(3), uA(12)] }],
      reward: "水俣城の門を破った" },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）。K656 11/26 クラウドし：矢文の段で1068秒に延びた→二波目と弓の波を外し hold を詰めて15分の内へ
    restS([['組頭', '義陽の旗本は崩れた。城の奥の曲輪に、まだ兵が籠る', 3]]),
    // K717 見せ場（要件書 水俣城）：最後は斬り合いではない。兵糧の尽きた城、降伏の使者、戦いの音が止み、城門が開く
    fightS({ x: 0, z: -90 }, '兵糧の尽きた奥の曲輪の城兵を降す', '奥の曲輪', '兵糧が尽きて痩せた相良の兵', [['島津義弘', '城の兵糧は尽きておる。降る者は斬るな。刃向かう者だけ討て', 3]],
      [foe('奥の曲輪の兵', 0, -104, [uS(2), uA(10), uB(3)])], { reward: '奥の曲輪の城兵を降した', limit: 80 }),
    ...(K1224S14 ? [{ kind: 'rest', dur: 14, heal: 0, fn: (r) => envoyRest(r), say: K1225S14G ? [] : ENVOY_SAY }] : []),
    { kind: 'move', at: { x: 0, z: -72 }, label: '城門の前', obj: '戦いの音が止む。降伏の使者を迎え、城門が開くのを見届ける', r: 12, max: 90,
      say: [...(K1224S14 ? [] : [['組頭', '……鉄砲の音が止んだ。城の中が静かじゃ', 3.2]]), ['犬童頼安', '降り申す。兵糧は尽きた。城の者の命を助けてくだされ', 3.6], ['島津義弘', '白旗が出た。刀を収めよ。門を開けさせよ', 3.4]] },
  ],
  setup(rt) { if (K1225S14S && K1225S14R) westFence(rt); },
  update(rt) { quietEnd(rt); if (K1224S14) envoyTick(rt); },
  win: {
    banner: "水俣城 降る", sub: "戦いの音が止み、城門が開いた", award: "水俣城を攻め、相良義陽を降した",
    say: [["相良の使者", "城門を開け申す。どうか、民に手を出されますな", 3.2], ['島津義弘', '相良義陽は葦北を差し出し、島津に従うと申した', 3.4], /* 12/25 K494：相良義陽の降伏と葦北の割譲 */ ["島津義弘", "肥後が開けた。九州の中ほどまで、島津の旗が届く", 3.4]],
  },
})), { plan: MINAMATA_PLAN, at: { x: 0, z: -82 * W }, lift: 8, team: 1, life: false });
if (K1225S14G) s14_minamata.k780Resume = s14Resume;   // 12/25 クラウドさ：逆寄せを崩した後に使者
export default s14_minamata;
deepDef('s14_minamata', s14_minamata);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_shimazu.js（布陣の表）
