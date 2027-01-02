// 島津家編 一戦目「木崎原の戦い」（元亀三年〔1572〕五月・日向国 木崎原）。軽い型（light_battle.js）・H3（docs/house_shimazu.md ①④⑤）
//   史実：日向の伊東義祐の兵約三千（伊東祐安ら）が、島津の加久藤城を攻めて退き、木崎原で休んだ所を、飯野城の島津義弘が約三百で破った。
//   伊東方は大将の伊東祐安をはじめ多くの将を失った。島津の「釣り野伏せ」の最初の例と通説で言われる（『島津国史』B・えびの市の解説 C。兵数は諸説）。
// 仕組み「釣り野伏せ」の三拍（字は足さない・新しい札とボタンは足さない。動きと旗と音で見せる）：
//   ①中央の囮（主人公の組と義弘の旗本）が伊東の先手に当たる
//   ②伊東の本隊が北から押し出し、囮はわざと南へ退く（味方の備が後ろへ向く）。追う伊東の備は道に長く伸びる
//   ③伏せ場まで引いたら、左右の林にしゃがんで旗を倒していた伏兵が、法螺と鬨で旗を立てて一斉に出る（bhelp.js の ambush＝しゃがみの作りをそのまま使う）
//   最後に伊東の大将の備を崩して勝ち。本物の兵は味方・敵を合わせて二百人ほどまで
import { lightBattle, uS, uA, uG, busho } from './light_battle.js';
import { allyGroup } from './bhelp.js';
import { preFoes } from './b_depth.js';
import { dress } from './b_k_help.js';
import { sfx } from './audio.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { uB } from './light_battle.js';
import { jinmaku, nobori, campfire } from './props.js';
import { wideOf, wideCfg } from './field_wide.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
import { troops, move as goTo } from './toyo15/kit.js';

const W = wideOf('s01_kizakibaru');   // K834 共通の倍（field_wide.js）。cfg の座標は wideCfg で、関数の中で使う座標はここで倍にする

const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const ITO = { flag: 'ito', armor: 0x3a3226 };
const SPAWN = { x: 0, z: -24 };
const STRIKE = { x: 0, z: 34 };      // ① 道の北で伊東の先手に当たる
const LURE = { x: 0, z: -76 };       // ② 退いて引き込む伏せ場（左右に林）
const KILL = { x: 0, z: -58 };       // ③ 伏せ場の口で挟む
const TAISHO = { x: 6, z: 18 };      // 伊東の大将の備が踏みとどまる所
const GROVE_L = { x: -38, z: -46 }, GROVE_R = { x: 38, z: -46 };   // 左右の伏せの林
const RIVER = [[-200, 120], [-90, 112], [0, 118], [90, 110], [200, 116]].map(([x, z]) => [x * W, z * W]);   // 北の池島川（伊東勢が休んだ川辺）

// 追ってくる伊東の備（道の上に長く伸びる三つ。前の段の終わりに北から出し、退く囮を追わせる）
const CHASE = [
  { name: '伊東の先陣', from: { x: -4, z: 22 }, list: [uS(2), uA(14)] },
  { name: '伊東の二陣', from: { x: 6, z: 42 }, list: [uS(2), uA(12)] },
  { name: '伊東の三陣', from: { x: -2, z: 62 }, list: [uS(2), uA(12)] }];
// 12/25 K1325 #6（試し遊び：段3「向き直って待ち…挟む」で約百十秒、四十m 内に敵がいない）。訳は三つ：
//   ①後陣（待ちの段の四十五秒目）が共通の「本人の百二十m 内には湧かせない」（K712）で百二十五m より先に立ち、歩いて段の内に着かない
//   ②追う兵は組の歩み（3.4m/秒）で、馬で退く本人から百三十m 余り離れ、全戦共通の前線の割り振り（all_out.js）に途中で止められもする
//   ③伏兵が四十秒で先に出て、遠くの追う兵を北で受け止める
//   後陣は他の三陣と同じく初めから北の陣に置いて一緒に追わせ（兵は足さない・出す時を早めるだけ）、追う兵は離れている間は駆け（_catchRun）、
//   伏兵は追う兵が林の間（本人の所）まで来てから出る。?k1325s01=0 で前
const K1325 = !(typeof location !== 'undefined' && /[?&]k1325s01=0\b/.test(location.search));
const REAR = { name: '伊東の後陣', from: { x: 8, z: 74 }, list: [uS(2), uA(14)] };
if (K1325) CHASE.push(REAR);
const RUN = 5.2, RUN_FAR = 30, SPRING_Z = K1325 ? KILL.z + 14 : KILL.z + 34, SPRING_MAX = K1325 ? 60 : 40;
// 追う兵が本人から離れている間は駆け足にし、近づけば元の歩みに戻す（速さだけ。数・強さは変えない）
function chaseRun(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!P?.alive) return;
  for (const list of [F.kzChase, F.step === 2 ? F.dp?.cur?.groups : null]) {
    if (!list) continue;
    for (const g of list) {
      if (!g || !g.count) continue;
      g._kzRun = true;
      for (const u of g.units) if (u.alive && !u.gone) u._catchRun = !g.routed && !u.fleeing && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > RUN_FAR ? RUN : 0;
    }
  }
}

// 12/25 クラウドさ（K717 木崎原 紙の④「伊東軍の大軍を確認」・開始「敵より圧倒的に少ない。これを画面上でも分からせる」）：
//   開けの台詞（「見よ、あの伊東の旗の数を……。こちらは三百ぞ」）の間、野に伊東の兵が一人も居なかった（描くまま 14秒 敵0・味方105）。
//   退く段で追ってくる伊東の三陣を、戦の初めから北の川辺の陣（陣幕と幟の前）に休ませて見せ、退く段の始めにその組がそのまま起きて追う（兵を足さず出す時を早めるだけ）。?k1225s01=0 で前
const K1225S01 = !(typeof location !== 'undefined' && /[?&]k1225s01=0\b/.test(location.search));
const CAMP_DZ = 34;   // 追う陣の出所から北へ（倍の前）＝伊東の先手（z 46）の後ろ。これより奥は川霧で見えない（描くまま 120m の組が見えず）
function campMain(rt) {
  const F = rt.flags, ctx = F.dp?.ctx;
  if (!K1225S01 || F.kzMain || F.kzChase || !ctx || !rt.army || (F.step || 0) > 0) return;
  F.kzMain = CHASE.map((c) => {
    const at = { x: c.from.x * W, z: (c.from.z + CAMP_DZ) * W };
    try {
      const g = preFoes(rt, ctx, at, { ...c, from: at });
      if (!g) return null;
      g.capKeep = c.list.reduce((a, q) => a + (q.n || 0), 0);   // 本物の兵の上限で組が削られないよう、書いた人数まで
      // 休む間は先手の斬り合いに引き込まれない（描かずの流しで、段1 のうちに味方と斬り合い始めて段1 が長引き、段4 で本人が倒れた）
      g.noEngage = true; g.noAI = true; g.fixed = true;
      for (const u of g.units) u.noTarget = true;
      return g;
    } catch (e) { return null; }
  });
}
// ② 退く段の始め：伊東の本隊を北から出し、囮（本人）を追わせる。段の敵には入れない（退く段の終わりに崩されないように）
function startChase(rt) {
  const F = rt.flags, ctx = F.dp?.ctx;
  if (F.kzChase || !ctx) return;
  F.kzChase = CHASE.map((c, i) => {
    const m = F.kzMain?.[i];
    if (m && m.count) { m.noEngage = false; m.noAI = false; m.fixed = false; for (const u of m.units) u.noTarget = false; }   // 起きて追う
    const g = m && m.count && !m.routed ? m : preFoes(rt, ctx, { x: c.from.x * W, z: c.from.z * W }, { ...c, from: { x: c.from.x * W, z: c.from.z * W } });
    if (!g) return null;
    g.stay = false; g.order = 'attack'; g.aggro = 14; g.seekRange = 60; g.noRout = true;
    g.anchor = { x: KILL.x * W, z: (KILL.z + 6) * W };
    g.speed = Math.max(g.speed || 0, 3.4);   // 追う兵は走る
    if (rt.player?.u) g.focus = rt.player.u;
    return g;
  });
  sfx('taiko', 0.9);
  rt.army.play('eshout', { x: CHASE[0].from.x * W, z: CHASE[0].from.z * W }, 1.8);
}
// ③ 挟む段の始め：左右の伏兵が旗を立てて出る（法螺・鬨・鉄砲の斉射）
function springAmbush(rt) {
  const F = rt.flags;
  if (F.kzSprung) return;
  F.kzSprung = true;
  for (const g of F.kzAmbush || []) {
    if (!g || !g.count) continue;
    g.ambush = false; for (const u of g.units) u._crouch = false;
    g.noAI = false; g.fixed = false; g.order = 'attack'; g.aggro = 30; g.seekRange = 70;
    g.anchor = { x: (KILL.x + Math.sign(g.anchor.x) * 6) * W, z: (KILL.z + 4) * W };
    F.allies.push(g);
  }
  rt.say('島津義弘', '今じゃ！　かかれ！', 2.6); rt.after(2.8, () => rt.say('伊東の侍', '林に伏兵！　謀られた！', 3));
  sfx('hora', 1); rt.after(0.5, () => sfx('volley', 0.9)); rt.after(0.9, () => sfx('toki', 1));
}

// K717 木崎原 ①②（12/25 クラウドさ）：「加久藤の方に狼煙が上がった」「加久藤より注進」が台詞だけで、空に狼煙も無く、使番も居なかった→
//   戦の始めに北西の加久藤の方の丘に黒い煙の柱を三本（世の煙の柱の束を使い回す・新しい形は作らない）、
//   同じ方から赤い母衣の使番の騎馬（本物の兵・戦わない・討たれない・消さない）が本人の前まで駆けて馬を止め、注進の台詞の間そこに立つ。?k1225s01n=0 で前
const K1225S01N = !/[?&]k1225s01n=0(&|$)/.test(globalThis.location?.search || '');
const KAKUTO = { x: -40, z: 16 };   // 加久藤の方（北西の野の先・本人から九十m。煙の柱は百二十m より先だと一枚の薄い絵に替わり昼の空に溶けた）
function noroshiOut(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!K1225S01N || F.kzNoro || !P) return;
  F.kzNoro = true;
  const Wd = rt.world;
  try { for (const [dx, dz, s] of [[0, 0, 2.6], [-7, 5, 2.2], [6, 7, 1.9]]) { const x = (KAKUTO.x + dx) * W, z = (KAKUTO.z + dz) * W; Wd.addSmokeColumn?.(x, Wd.heightAt(x, z) + 2, z, { size: s, black: true }); } } catch (e) { /* 煙が無くても戦は続ける */ }
  try {
    const kx = KAKUTO.x * W - P.pos.x, kz = KAKUTO.z * W - P.pos.z, L = Math.hypot(kx, kz) || 1, bx = kx / L, bz = kz / L;
    const from = { x: P.pos.x + bx * 34, z: P.pos.z + bz * 34 }, to = { x: P.pos.x + bx * 5 + bz * 1.5, z: P.pos.z + bz * 5 - bx * 1.5 };
    const g = F.kzTsukai = troops(rt, true, '加久藤の使番', from, [{ type: 'cavalry', n: 1, o: { name: '使番', horo: 0xb03a2e } }], SHIMAZU, { facing: Math.atan2(-bx, -bz), width: 1, aggro: 0, seek: 0 });
    g.faction = 'shimazu'; g.peaceful = true; g.fire = false; g.civ = true; g.keepOnWin = true; g.noRout = true; g.stayFirm = true;
    for (const u of g.units) { u.noTarget = true; u.invuln = true; }
    goTo(g, to); g.marching = true; g._kzTo = to; g._kzFace = Math.atan2(-bx, -bz);
  } catch (e) { console.warn(e); F.kzTsukai = { units: [] }; }
}
function tsukaiTick(rt) {
  const g = rt.flags.kzTsukai;
  if (!g?.units?.length) return;
  for (const u of g.units) {
    if (!u.alive) continue;
    u.target = null; u.atk = null; u.watch = null; u.fleeing = false;
    u.run = Math.max(u.run || 0, 9);   // 早馬で駆ける（馬の速さの上限の内）
    const q = g._kzTo, d = Math.hypot(q.x - u.pos.x, q.z - u.pos.z);
    u.moveTo = d > 0.8 ? q : null;
    if (d <= 0.8) { u.facing = g._kzFace; g.marching = false; }
  }
  g.facing = g._kzFace;
}

// 11/28 クラウドさ（K655 サムネ）：池島川の南の岸に、加久藤から退いて休む伊東の陣（陣幕・庵木瓜の幟の並び・炊ぎの火）を置く。
//   前は霧の野の一本道だけで、どの戦か当てられなかった。陣は戦う場（z −80〜70）の外の北の岸＝兵の道は塞がない
function scene(rt) {
  const Wd = rt.world;
  try {
    rt.scene.add(jinmaku(Wd, -30 * W, 98 * W, 18, 11, 5, { mon: 'ito', solid: 'player' }));
    rt.scene.add(jinmaku(Wd, 34 * W, 94 * W, 16, 10, 5, { mon: 'ito', solid: 'player' }));
    for (let i = 0; i < 12; i++) rt.scene.add(nobori(Wd, (-62 + i * 11 + (i % 2) * 3) * W, (86 + (i % 3) * 3) * W, 'ito', 6 + (i % 2) * 0.5));
    for (const [x, z] of [[-8, 90], [14, 88]]) { rt.scene.add(campfire(Wd, x * W, z * W)); Wd.addFire?.(x * W, z * W, { torch: true, h: 0.15 }); }
  } catch (e) { /* 小道具が無くても戦は続ける */ }
}

export const s01_kizakibaru = lightBattle(wideCfg(W, {
  id: 's01_kizakibaru',
  date: '元亀三年（1572）五月　朝　日向国 木崎原',
  intro: '伊東の兵三千が加久藤の城を攻めて退き、木崎原で休んでいる。飯野の島津義弘の手は三百。正面から当たれば勝てぬ。',
  history: '元亀三年（1572）五月、日向の伊東義祐の兵約三千が島津の加久藤城を攻めて退き、木崎原で休んだ。飯野城の島津義弘は約三百の兵を分け、中の一手で当たってわざと退き、追ってきた伊東勢を左右に伏せた兵で挟んだ。伊東方は大将の伊東祐安をはじめ多くの将を失った。島津の「釣り野伏せ」の最初の例と伝わる（兵の数は諸説ある）。',
  sides: { a: { name: '島津義弘の手', mon: 'shimazu', faction: 'shimazu' }, b: { name: '伊東の軍', mon: 'ito', faction: 'ito' } },
  force: { a: 300, b: 3000 },
  thick: true, playerTaken: 0.45,   // K652②（11/25）：10分の戦に延ばした＝受けの段に三の手（thickWaves）・長い戦で体が持つよう受ける傷を少し軽く
  allyLook: SHIMAZU, foeLook: ITO,
  allyDmg: 0.35,
  friendsSend: 2,
  minutes: 6,
  setup: scene,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: {
    seed: 1572, time: 'day', fogFar: 420,
    river: RIVER, riverW: 10, riverDepth: 0.5,
    hills: [[-62, -48, 30, 6], [62, -48, 30, 6], [-150, 60, 60, 14], [150, 40, 60, 16], [0, 210, 90, 22]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[0, -120], [0, -76], [0, -24], [0, 34], [4, 90], [0, 140]].map(([x, z]) => [x * W, z * W]), w: 3 }],
    ...(W > 1 ? { groundHalf: Math.round(300 * W), moveLim: Math.round(280 * W) } : {}),
    groves: [{ x: GROVE_L.x - 8, z: GROVE_L.z, r: 22, n: 34 }, { x: GROVE_R.x + 8, z: GROVE_R.z, r: 22, n: 34 }, { x: -150, z: 60, r: 30, n: 24 }, { x: 150, z: 40, r: 30, n: 24 }].map((g) => ({ ...g, r: g.r * W })),
    trees: 420, tufts: 2200,
  },
  allies: [
    { name: '島津義弘の旗本', at: { x: SPAWN.x - 8, z: SPAWN.z - 6 }, list: [busho('島津 義弘'), uS(4), uA(8)] },   // K717：三十代の義弘は若い顔
    { name: '囮の足軽', at: { x: SPAWN.x + 8, z: SPAWN.z - 2 }, list: [uS(1), uA(10), uG(3)] },
  ],
  steps: [
    // K717 ①〜④（要件書 木崎原）：狼煙→加久藤からの報せ→木崎原へ急ぐ→伊東の大軍を確かめる。そのあとの軍議は元の台詞
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク権兵衛7（島津の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('三百の義弘', '飯野の義弘は少ない兵を三手に分けて待つ')), dur: 18, heal: 0, say: [
      ['見張り', '加久藤の方に狼煙が上がった！　伊東が攻めてきたぞ！', 3],
      ['使番', '加久藤より注進！　伊東の大軍、城を囲んでおりまする！', 3.2],
      ['島津義弘', '木崎原へ急げ。走れ！', 2.6],
      ['組頭', '見よ、あの伊東の旗の数を……。こちらは三百ぞ', 3.2],
      ['島津義弘', '敵は三千、わしらは三百。正面から当たれば、ひとたまりもない', 3.4],
      ['島津義弘', '左右の林に兵を伏せた。中の手が当たり、退いて、敵を林の間まで引け', 3.6],
      ['組頭', '退く時は振り向くな。林の間まで走れ。そこで向き直る', 3.2]] },
    { kind: 'fight', at: STRIKE, obj: '道の北で、伊東の先手に当たる', title: '木崎原', sub: '川辺で休む伊東の先手',
      say: [['伊東の侍', '島津の小勢が出てきたぞ！　討ち取れ！', 3]],
      foes: [{ name: '伊東の先手', from: { x: STRIKE.x - 4, z: STRIKE.z + 12 }, list: [uS(2), uA(12)] }],
      max: 90, reward: '伊東の先手に当たった' },
    { kind: 'move', at: LURE, label: '林の間', obj: '退いて、伊東勢を林の間まで引く', r: 10, max: 100,
      say: [['島津義弘', '引け！　林の間まで引け！', 3], ['伊東の侍', '島津が逃げるぞ！　追え、一人も返すな！', 3.2]] },
    { kind: 'hold', at: KILL, label: '林の間', obj: '向き直って待ち、追ってきた伊東勢を挟む', r: 16, dur: 70, title: '伏せ', sub: '林の間で向き直る',
      say: [['島津義弘', '向き直れ！　ここで待て。まだじゃ', 3]],
      waves: [{ t: 0, foes: CHASE.slice(0, 3).map((c, i) => ({ ...c, adopt: (rt) => rt.flags.kzChase?.[i] })) },
        { t: 45, say: ['伊東の侍', '後陣を入れよ！　島津は小勢じゃ！'], foes: [K1325 ? { ...REAR, adopt: (rt) => rt.flags.kzChase?.[3] } : { name: '伊東の後陣', from: { x: 8, z: KILL.z + 50 }, list: [uS(2), uA(14)] }] }],
      reward: '林の間で伊東勢を挟んだ' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: STRIKE.x - 16, z: STRIKE.z + 10 }, obj: '川辺の道で、休む伊東の弓を討つ', max: 100, limit: 90,
      say: [['島津義弘', '休んでいる弓を討て', 3.2]],
      foes: [{ name: '伊東の弓', from: { x: STRIKE.x - 4, z: STRIKE.z - 2 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '川辺の伊東の弓を討った' },
    { kind: 'hold', at: { x: STRIKE.x + 18, z: STRIKE.z - 10 }, label: '林の口で、追', obj: '林の口で、追って来る伊東の足軽を受け止める', r: 16, dur: 45,
      say: [['見張り', '伊東が追って来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '追う伊東の足軽', from: { x: STRIKE.x + 30, z: STRIKE.z - 22 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '追う伊東の足軽', from: { x: STRIKE.x + 4, z: STRIKE.z + 4 }, list: [uS(2), uA(7)] }] }],
      reward: '林の口を守った' },
    { kind: 'fight', at: TAISHO, obj: '伊東の大将の備を崩す', title: '伊東の大将', sub: '伊東祐安が踏みとどまる', max: 140,
      say: [['島津義弘', '大将はそこじゃ！　押せ！', 3]],
      foes: [{ name: '伊東祐安の備', from: { x: TAISHO.x, z: TAISHO.z + 10 }, list: [{ type: 'samurai', n: 1, o: { name: '伊東祐安', horse: true } }, uS(3), uA(12)] }],
      later: [{ t: 30, say: ['伊東の侍', '大将を守れ！　旗本、前へ！'], foes: [{ name: '伊東の旗本', from: { x: TAISHO.x - 14, z: TAISHO.z + 20 }, list: [uS(3), uA(10)] }] }],
      reward: '伊東の大将の備を崩した' },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['島津義弘', '祐安を討った。伊東は退くぞ。一人も加久藤を越えさせるな', 3.2]]),
    fightS({ x: -30, z: 60 }, '退く伊東の殿を追い崩す', '伊東の殿', '伊東勢が退きにかかる', [['組頭', '追え！　小勢と侮った報いじゃ！', 3]],
      [foe('伊東の殿', -40, 76, [uS(2), uA(12)])], { later: [wave(28, '伊東の侍', '弓、追手を射よ！', [foe('伊東の殿の弓', -20, 92, [uS(1), uB(6)])])], reward: '伊東の殿を崩した' }),
    // K656 見せ場（11/26 クラウドさ）：史実の逸話＝伊東の剛の者 柚木崎丹後守が義弘に槍で突きかかった時、義弘の馬が膝を折って穂先をかわし、義弘が討ち取った（馬は後に「膝突栗毛」と呼ばれた・『日向記』『島津家譜』の伝え）
    fightS({ x: 30, z: 70 }, '柚木崎丹後守の手を崩す', '柚木崎丹後守', '伊東の剛の者が義弘に挑む', [['柚木崎丹後守', '義弘、その首もらった！', 2.6], ['島津義弘', '柚木崎か！　わしが相手じゃ', 2.8],
      ['組頭', '殿の馬が膝を折った！　槍が空を切ったぞ！　今じゃ、丹後を囲め！', 3.4]],
      [foe('柚木崎丹後守の手', 40, 84, [boss('柚木崎丹後守'), uS(2), uA(10)])], { later: [wave(28, '伊東の侍', '丹後守様を助けよ！', [foe('柚木崎の供', 56, 70, [uS(2), uA(8)])])], reward: '柚木崎丹後守を討った' }),
    holdS({ x: 0, z: 60 }, '加久藤の道', '道を守り、返してきた伊東の後陣を受ける', '伊東の後陣', '伊東の後陣が返す', [['組頭', '後陣が返してきた！　道を渡すな！', 3]],
      [wave(0, '伊東の侍', '島津は三百じゃ！　押し潰せ！', [foe('伊東の返しの手', 0, 100, [uS(2), uA(12)])]), wave(30, '伊東の侍', '横から回れ！', [foe('伊東の返しの二', -40, 96, [uS(2), uA(10)])]),
        wave(52, '伊東の侍', '鉄砲、撃て！', [foe('伊東の鉄砲', 40, 100, [uS(1), uA(6), uG(3)])])], { reward: '伊東の後陣を受けきった' }),
    fightS({ x: -10, z: 110 }, '伊東祐信の旗本を討つ', '伊東祐信', '伊東の一門が踏みとどまる', [['島津義弘', 'あれが最後の旗じゃ。押せ！', 3]],
      [foe('伊東祐信の旗本', -10, 124, [boss('伊東祐信'), uS(3), uA(10)])], { later: [wave(30, '伊東の侍', '退くな！', [foe('伊東の最後の兵', 10, 130, [uS(2), uA(8)])])], reward: '伊東祐信の旗本を崩した' }),
  ],
  update(rt, dt) {
    const F = rt.flags;
    if (K1225S01N) { noroshiOut(rt); tsukaiTick(rt); }
    // 支度の後の最初のコマ：左右の林に伏兵を置く（しゃがんで旗を倒した姿で待つ。味方の段の送り出しには入れない）
    if (!F.kzAmbush && rt.player?.u) {
      F.kzAmbush = [[GROVE_L, '左の伏兵'], [GROVE_R, '右の伏兵']].map(([p, name]) => allyGroup(rt, {
        name, flag: SHIMAZU.flag, anchor: { x: p.x * W, z: p.z * W }, facing: Math.sign(p.x) * Math.PI / 2, fullStrength: true, noRout: true,
        aggro: 0, seekRange: 0, morale: 95, dmgMult: 0.45, fixed: true, noAI: true, order: 'hold', ambush: true,
      }, dress([uS(3), uA(12), uG(3)], SHIMAZU)));
      for (const g of F.kzAmbush) for (const u of g.units) u._crouch = true;
    }
    campMain(rt);   // 開けから北の川辺に伊東の本隊を休ませて見せる（K717 紙の④）
    if (F.step === 1 && !F.kzChase) startChase(rt);   // ① の後＝退く段の始め
    // 深追い：伏兵が出るまで、追う伊東の兵は退く囮（本人）を狙って走り続ける（道の上に長く伸びる）
    if (K1325 && F.kzChase && (F.step === 1 || F.step === 2) && (F._kzR = (F._kzR || 0) - (dt || 0)) <= 0) { F._kzR = 0.5; chaseRun(rt); }
    if (F.kzChase && !F.kzSprung && (F._kzT = (F._kzT || 0) - (dt || 0)) <= 0) {
      F._kzT = 0.5;
      const P = rt.player?.u;
      if (P?.alive) for (const g of F.kzChase) if (g && g.count) for (const u of g.units) if (u.alive && !u.fleeing && !u.gone) { u.target = P; u.aiT = 1.5; u.moveTo = null; }
    }
    // 伏せ場に着いた後、追ってきた伊東の先陣が林の間へ入った時（着いて六十秒まで待つ）に伏兵が出る＝挟む
    if (F.step === 2 && !F.kzSprung) {
      F.kzWait = (F.kzWait || 0) + (dt || 0);
      const lead = (F.kzChase || []).find((g) => g && g.count && !g.routed)?.center();
      if (F.kzWait > SPRING_MAX || !lead || lead.z < SPRING_Z * W) springAmbush(rt);
    }
  },
  win: {
    banner: '木崎原の勝ち', sub: '三百で三千を破った', award: '木崎原で伊東勢を挟んで破った',
    say: [['組頭', '伊東の大将が討たれた。敵が崩れていく', 3.2],
      ['島津義弘', '退いて、待って、挟む。これが島津の戦じゃ', 3.4],
      ['島津義弘', '味方も大半が倒れた。敵も味方も分けず、塚を建てて弔え', 3.8], /* 12/25 K494：義弘の六地蔵塔（敵味方の供養） */ ['島津義弘', '皆、よう走った。飯野へ帰るぞ', 3]],
  },
}));
// 追う兵（伊東の備と待ちの段の寄せ）は、本人を追う間は全戦共通の前線の割り振りに渡さない（途中で「待て」にされて段の間に着かなかった）
if (K1325) s01_kizakibaru.allOutSkip = (rt, g) => !!g._kzRun && (rt.flags.step || 0) <= 2;
export default s01_kizakibaru;
deepDef('s01_kizakibaru', s01_kizakibaru);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_shimazu.js（布陣の表）
