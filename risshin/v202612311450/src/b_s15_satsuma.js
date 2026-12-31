// 島津家編 15戦目「薩摩撤退（九州征伐）」（天正十五年（1587）五月　薩摩国 川内への道）。軽い型（light_battle.js）・K647（docs/house_shimazu.md ⑥）
//   史実：根白坂の後、島津義久は豊臣秀吉に降り、島津は薩摩へ退いた（『九州御動座記』B・薩摩川内市の解説 C）。この戦（殿として退く）は、史実の退きを一つの戦にまとめた推。勝ち負けでなく、退いて生き延びるのが目標（K509）。
import { stopMusic } from './audio.js';
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
import { troops, move as goTo } from './toyo15/kit.js';
import { waboku } from './k1225_waboku.js';

const W = wideOf('s15_satsuma');   // K834 共通の倍（field_wide.js）。座標は wideCfg で広げ、配列の地形はここで通す
const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const FOE = { flag: 'toyotomi', armor: 0x2a3a52 };
const SPAWN = { x: 0, z: -20 };

// K717：最後の段（義久を見送る）に入ったら曲を止め、敵は攻めず静かに待つ
function quietEnd(rt) {
  const F = rt.flags;
  if (F._s15Quiet || (F.step || 0) < 10) return;
  F._s15Quiet = true;
  try { stopMusic(2); } catch (e) { /* なし */ }
  for (const g of rt.army?.groups || []) if (g.team !== rt.player?.u?.team && g.count) { g.order = 'hold'; g.aggro = 0; g.seekRange = 0; }
}
// K717 最後（12/24 クラウドさ）：「義久が剃髪して秀吉のもとへ向かう。本人は武器を持ったまま遠くから見る」が台詞だけで、絵に義久も関白の陣も無かった。
//   丘へ上がる最後の段に入ったら、泰平寺の門の両脇に豊臣の番の侍（本物の兵・戦わない・討たれない）を並べ、丘の下の道から
//   島津義久（徒・供の侍二）が刀を帯びず道の真ん中を歩いて門をくぐる。丘に着いた後、門へ入るまでの見送りの間（十八秒）を置く。?k1224s15=0 で前
// K717 ④「坂で騎馬追撃」（12/25 クラウドさ）：坂の上の段は「豊臣の騎馬の追手」と名と台詞だけで、追手は侍と足軽の徒ばかり・馬が一騎も居なかった。
//   二つの追手の頭を騎馬（五騎・四騎）にして坂を駆け上がらせ、後ろに徒の槍が続く（人数は前とほぼ同じ 13→13・12→12）。?k1225s15=0 で前
const K1225S15 = !/[?&]k1225s15=0(&|$)/.test(globalThis.location?.search || '');
const K1224S15 = !/[?&]k1224s15=0(&|$)/.test(globalThis.location?.search || '');
const YH_FROM = { x: 0, z: 122 * W }, YH_TO = { x: 0, z: 150 * W };
const GATE = { x: 0, z: 140 * W };
function peace(g) {
  g.peaceful = true; g.fire = false; g.civ = true; g.keepOnWin = true; g.noRout = true;
  for (const u of g.units) { u.noTarget = true; u.invuln = true; }
}
function yhOut(rt) {
  const F = rt.flags;
  if (F.s15Yh || (F.step || 0) < 10) return;
  try {
    for (const sx of [-1, 1]) {
      const g = troops(rt, false, '関白の陣の番', { x: GATE.x + sx * 6, z: GATE.z + 4 }, [{ type: 'samurai', n: 4 }], FOE, { aggro: 0, seek: 0, faction: 'toyotomi', facing: -sx * Math.PI / 2, width: 2 });
      peace(g); g.facing = -sx * Math.PI / 2; (F.s15Ban || (F.s15Ban = [])).push(g);
    }
    const g = F.s15Yh = troops(rt, true, '島津義久', YH_FROM, [{ type: 'busho', n: 1, o: { name: '島津義久', horse: false, invuln: true, mustLive: true } }, { type: 'samurai', n: 2 }], SHIMAZU, { facing: 0, width: 2 });
    peace(g); goTo(g, YH_TO); g.marching = true;
  } catch (e) { console.warn(e); F.s15Yh = { units: [] }; }
}
function yhTick(rt) {
  const g = rt.flags.s15Yh;
  if (!g?.units) return;
  // 一行は戦わず、義久を先に、供は半歩後ろを道の真ん中に沿って門の奥へ
  g.units.forEach((u, i) => {
    if (!u.alive) return;
    u.target = null; u.atk = null; u.watch = null; u.fleeing = false;
    const q = u._yhTo || (u._yhTo = { x: YH_TO.x + (i === 0 ? 0 : (i === 1 ? -1.4 : 1.4)), z: YH_TO.z - (i === 0 ? 0 : 1.6) });
    u.moveTo = Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 0.8 ? q : null;
  });
  g.facing = 0;
  for (const b of rt.flags.s15Ban || []) for (const u of b.units) if (u.alive) { u.target = null; u.atk = null; u.moveTo = null; }
}
// K717 ⑥「渡しを確保」⑧「味方を渡らせる」（12/25 クラウドさ）：「川内の渡」「川の渡し」は名と台詞だけで、野に川が無く（world に川なし）、
//   「本隊が渡る時を稼ぐ」の本隊も居なかった。さらに「川の渡し」の段は行き先が開けの場所（z 4）で、川内の岸から百七十m 戻って、また百七十m 進み直していた。
//   ①道を横切る川（川内川・幅十二）を渡の段の行き先の二十m 北に引く ②渡の段に入ると、本人の後ろの岸から島津の本隊（手負いと荷の足軽十二人・本物の兵・
//   戦わない・討たれない）が浅瀬を渡り、向こう岸の道の脇（泰平寺の手前）に並んで南を向いて立つ（消さない・最後の見送りもそこで見る）
//   ③「川の渡し」の段は向こう岸の渡し口で受け、豊臣の鉄砲は南の岸から川を渡って寄せる。?k1225s15w=0 で前
const K1225S15W = !/[?&]k1225s15w=0(&|$)/.test(globalThis.location?.search || '');
const RIVER_Z = 92;   // 倍の前
const HONTAI_FROM = { x: 6 * W, z: 84 * W }, HONTAI_TO = { x: -12 * W, z: 126 * W };
function hontaiOut(rt) {
  const F = rt.flags;
  if (F.s15Hontai || (F.step || 0) < 4) return;
  try {
    const g = F.s15Hontai = troops(rt, true, '島津の本隊（手負いと荷）', HONTAI_FROM, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }], SHIMAZU, { facing: 0, width: 3, capKeep: 12 });
    g.capKeep = 12; peace(g); goTo(g, HONTAI_TO); g.marching = true; F._htT0 = rt.t || 0;
  } catch (e) { console.warn(e); F.s15Hontai = { units: [] }; }
}
function hontaiTick(rt) {
  const g = rt.flags.s15Hontai;
  if (!g?.units) return;
  // 三列の縦隊で道に沿って浅瀬を渡り、向こう岸の道の脇で南（追手の来る方）を向いて止まる。
  //   手負いと荷の歩み（一秒に一・四m）：先頭の点を時で進め、各人はその後ろの持ち場へ（行き先をそのまま渡すと走って、本人が渡に着く前に渡り切っていた）
  const dx = HONTAI_TO.x - HONTAI_FROM.x, dz = HONTAI_TO.z - HONTAI_FROM.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  const lead = Math.min(len, ((rt.t || 0) - (rt.flags._htT0 || 0)) * 1.4), done = lead >= len;
  g.units.forEach((u, i) => {
    if (!u.alive) return;
    u.target = null; u.atk = null; u.watch = null; u.fleeing = false;
    const c = ((i % 3) - 1) * 1.6, back = Math.floor(i / 3) * 1.8, a = Math.max(0, lead - back);
    const q = u._htQ || (u._htQ = { x: 0, z: 0 });
    q.x = HONTAI_FROM.x + ux * a - uz * c; q.z = HONTAI_FROM.z + uz * a + ux * c;
    if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > (done ? 0.8 : 0.4)) u.moveTo = q; else { u.moveTo = null; if (done) u.facing = Math.PI; }
  });
}
export const s15_satsuma = lightBattle(wideCfg(W, {
  id: "s15_satsuma",
  date: "天正十五年（1587）五月　薩摩国 川内への道",
  intro: "根白坂の後、島津は本国の薩摩まで退く。豊臣の大軍が追う。あなたは殿の足軽。川内まで退き切る。",
  history: "天正十五年（1587）五月、根白坂の後、島津義久は川内の泰平寺で豊臣秀吉に降った。九州制覇の寸前だった島津は、薩摩・大隅と日向の一部を残して退いた。この戦の追う豊臣勢と退く道の場所・兵数は、史実の退きを一つにまとめたもので、確かでない（『九州御動座記』B・薩摩川内市の解説 C）。",
  sides: { a: { name: "島津の殿", mon: 'shimazu', faction: 'shimazu' }, b: { name: "追う豊臣勢", mon: "toyotomi", faction: "toyotomi" } },
  force: { a: 10000, b: 100000 },
  thick: true, playerTaken: 0.45,   // K652②（11/25）：10分の戦に延ばした＝受けの段に三の手（thickWaves）・長い戦で体が持つよう受ける傷を少し軽く
  allyLook: SHIMAZU, foeLook: FOE,
  allyDmg: 0.38, foeDmg: 0.45, friendsSend: 2, minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: {
    seed: 1587, time: "day", fogFar: 300, overcast: true,
    hills: [[0, 40, 70, 10], [-90, 20, 40, 8], [90, 20, 40, 8]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: [{ pts: [[0, -120], [0, -20], [0, 40], [0, 90], [0, 140]].map(([x, z]) => [x * W, z * W]), w: 3 }],
    ...(W > 1 ? { groundHalf: Math.round(240 * W), moveLim: Math.round(220 * W) } : {}),
    groves: [{ x: -80, z: 20, r: 26, n: 24 }, { x: 80, z: 20, r: 26, n: 24 }].map((g) => ({ ...g, r: g.r * W })),
    trees: 260, tufts: 1200,
    ...(K1225S15W ? { river: [[-240, 95], [-130, 90], [-50, 93], [0, RIVER_Z], [60, 89], [150, 94], [240, 90]].map(([x, z]) => [x * W, z * W]), riverW: 12, riverDepth: 0.5 } : {}),
  },
  allyFace0: true,   // K711②：味方の備の向きは前のまま（light_battle.js faceOf）
  allies: [
    { name: "島津義弘の旗本", at: { x: SPAWN.x + -8, z: SPAWN.z + 4 }, list: [busho('島津義弘'), uS(4), uA(10)] },
    { name: "鉄砲衆", at: { x: SPAWN.x + 10, z: SPAWN.z + -2 }, list: [uS(1), uG(8)] },
    { name: "殿の槍衆", at: { x: SPAWN.x + 2, z: SPAWN.z + -8 }, list: [uS(3), uA(14)] },
  ],
  steps: [
    // K355（12/05 iMac）：漫画の場面は見出しで出す。センゴク権兵衛12（九州平定）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('豊後を退く', '秀吉の大軍を知り、島津は豊後から兵を引いた')), dur: 9, heal: 0, say: [["島津義久", "もはや戦に勝つ時ではない。本国まで退き、家を残す", 3.6], ["組頭", "殿は我らじゃ。追う敵を止めて、また退け", 3.2]] },
    { kind: 'fight', at: { x: 0, z: -10 }, obj: "追ってくる豊臣の先手を止める", title: "殿", sub: "追う先手を止める", max: 110,
      say: [["豊臣の侍", "島津は崩れたぞ！　追え！", 3]],
      foes: [{ name: "豊臣の先手", from: { x: 0, z: -50 }, list: [uS(3), uA(12)] }],
      reward: "追う先手を止めた" },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['組頭', '傷を縛れ。まだ続くぞ', 3]], 0.5),
    fightS({ x: 30, z: 20 }, '道の脇の村に入った豊臣の物見を払う', '村の物見', '豊臣の物見が先回りする', [['組頭', '村に物見がおる。退く道を空けよ', 3]],
      [foe('村の豊臣の物見', 40, 34, [uS(2), uA(10)])], { later: [wave(26, '豊臣の侍', '撃て！', [foe('村の豊臣の鉄砲', 50, 10, [uS(1), uG(5)])])], reward: '村の物見を払った' }),
    holdS({ x: 0, z: 40 }, '坂の上', '坂の上で、豊臣の騎馬の追手を受ける', '騎馬の追手', '豊臣の騎馬が追う', [['組頭', '馬が来る！　坂の上で槍を揃えよ！', 3]],
      [wave(0, '豊臣の侍', '島津を逃がすな！', [foe('豊臣の騎馬の追手', 0, -10, K1225S15 ? [{ type: 'cavalry', n: 5 }, uS(1), uA(7)] : [uS(3), uA(10)])]), wave(30, '豊臣の侍', '横から回れ！', [foe('豊臣の騎馬の追手の二', -40, 0, K1225S15 ? [{ type: 'cavalry', n: 4 }, uS(1), uA(7)] : [uS(2), uA(10)])])], { reward: '騎馬の追手を止めた' }),
    { kind: 'move', at: { x: 0, z: 80 }, label: "川内の渡", obj: "川内の渡まで退く", r: 12, max: 100,
      say: [["島津義久", "退け！　渡まで退け！", 3], ["豊臣の侍", "逃がすな！", 3]] },
    { kind: 'hold', at: { x: 0, z: 80 }, label: "川内の渡", obj: "渡で踏みとどまり、追う豊臣勢を受け止める", r: 18, dur: 60, title: "渡の殿", sub: "退く本隊のために",
      say: [["組頭", "ここで食い止めよ。本隊が渡る時を稼ぐ", 3]],
      waves: [{ t: 6, say: ["豊臣の侍", "渡を押さえよ！"], foes: [{ name: "豊臣の二の手", from: { x: -10, z: 30 }, list: [uS(3), uA(12)] }] }, { t: 30, say: ["豊臣の侍", "大軍で押し潰せ！"], foes: [{ name: "豊臣の大勢", from: { x: 10, z: 24 }, list: [uS(3), uA(14), uG(3)] }] }],
      reward: "渡で追手を食い止めた" },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['組頭', '傷を縛れ。まだ続くぞ', 3]], 0.5),
    // K656 見せ場（11/26 クラウドし）：史実＝天正十五年四月末、小西行長・脇坂安治・九鬼嘉隆らの舟手が川内川の河口の京泊に上がり平佐城を攻めたが、城主 桂忠詮は三百ほどで打って出て押し返し、義久の命が届くまで城を渡さなかった（『九州御動座記』・薩摩川内市の解説）。
    //   本人が、桂の手と一緒に城から打って出て、舟で上がった小西・脇坂の兵を岸へ追い落とす（任務の字は ninmu10 の正のまま）
    fightS({ x: -40, z: 110 }, '川内川の岸で、舟で先回りした豊臣の兵を払う', '平佐城の打って出', '桂忠詮の三百が舟手を押し返す', [['島津義久', '海からも来るか……。道を空けよ', 3], ['桂忠詮', '平佐は三百じゃが、一歩も引かぬ。打って出て、舟へ追い落とせ！', 3.4]],
      [foe('京泊から上がった小西の兵', -50, 124, [boss('小西の侍大将', false), uS(1), uA(12)])], { later: [wave(28, '脇坂の侍', '小城一つ、揉み潰せ！　岸から撃ちかけよ！', [foe('脇坂の舟の鉄砲', -60, 100, [uS(1), uG(5)])])], reward: '桂忠詮と打って出て、舟手を岸へ追い落とした' }),
    holdS({ x: 30, z: 110 }, '道の辻', '道の辻で、出水から来た豊臣の別手を受ける', '豊臣の別手', '出水から豊臣の別手が来る', [['組頭', '別の手じゃ！　辻を守れ！', 3]],
      [wave(0, '豊臣の侍', '島津を挟め！', [foe('豊臣の別手', 60, 130, [uS(2), uA(12)])]), wave(30, '豊臣の侍', '押し包め！', [foe('豊臣の別手の二', 64, 90, [uS(2), uA(10)])]),
        wave(52, '豊臣の侍', '鉄砲、撃ちかけよ！', [foe('豊臣の別手の鉄砲', 40, 140, [uS(1), uA(6), uG(3)])])], { reward: '豊臣の別手を止めた' }),
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'hold', at: K1225S15W ? { x: -14, z: 101 } : { x: -14, z: 4 }, label: '川の渡しで、', obj: '川の渡しで、追って来る豊臣の鉄砲を受け止める', r: 16, dur: 45,
      say: [['見張り', K1225S15W ? '豊臣の鉄砲が川を渡って来る！' : '豊臣の鉄砲が来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '豊臣の鉄砲', from: K1225S15W ? { x: -4, z: 76 } : { x: -2, z: -8 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '豊臣の鉄砲', from: K1225S15W ? { x: -30, z: 80 } : { x: -28, z: 18 }, list: [uS(2), uA(7)] }] }],
      reward: '川の渡しを守った' },
    { kind: 'move', at: { x: 0, z: 130 }, label: "川内", obj: "川内の泰平寺まで退き切る", r: 14, max: 110,
      say: [["島津義久", "泰平寺が見えた。あそこで、わしが関白に会う", 3.2]] },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['組頭', '傷を縛れ。まだ続くぞ', 3]], 0.5),
    holdS({ x: 0, z: 136 }, '泰平寺の門', '泰平寺の門を守り、義久様が関白に会うまで、はやる豊臣の兵を止める', '泰平寺', '和の前に、はやる兵が寄せる', [['島津義久', 'わしは頭を丸めて関白に会う。それまで門を頼む', 3.2]],
      [wave(0, '豊臣の侍', '和など待てぬ！　首を取れ！', [foe('はやる豊臣の兵', 0, 90, [uS(2), uA(12)])]), wave(30, '豊臣の侍', '門を押し破れ！', [foe('はやる豊臣の兵の二', -36, 100, [uS(2), uA(10)])])], { reward: '泰平寺の門を守った' }),
    // K717 最後（要件書 薩摩撤退）：戦いは終わる。義久が剃髪して秀吉のもとへ向かう。本人は武器を持ったまま、それを遠くから見る
    { kind: 'move', at: { x: 14, z: 118 }, label: '丘', obj: '義久様が髪を剃り、関白のもとへ向かうのを、武器を持ったまま遠くから見届ける', r: 12, max: 90,
      say: [['組頭', '……戦が止んだ。豊臣の兵も、もう寄せぬ', 3.2], ['島津義久', '髪を落とした。これより関白の陣へ参る。島津を残すためじゃ', 3.6], ['組頭', '殿が、あの道を行かれる。我らは、ここで見送る', 3.4]] },
    ...(K1224S15 ? [{ kind: 'rest', dur: 18, heal: 0, say: [['足軽', '殿が……刀も帯びずに、門へ入られる', 3.2], ['組頭', '槍を下ろすな。じゃが、もう振るう時ではない', 3.4]] }] : []),
  ],
  update(rt) { quietEnd(rt); if (K1224S15) { yhOut(rt); yhTick(rt); } if (K1225S15W) { hontaiOut(rt); hontaiTick(rt); } },
  win: {
    banner: "薩摩へ退いた", sub: "殿を務め、本国まで生き延びた", award: "殿として退き、薩摩まで生き延びた",
    say: [["島津義久", "髪を剃り、関白に降る。島津は残った。それが何より大事じゃ", 3.4], ['島津義久', '名も改める。これよりは龍伯じゃ。川内の泰平寺で関白に会う', 3.8], /* 12/25 K494：義久の剃髪・龍伯・泰平寺 */ ["組頭", "生きて帰った。それが殿の勝ちじゃ", 3.2]],
  },
}));
// 最後の静かな段（敵は寄せない・義久を見送る）は十八分の打ち切り（battle_pacing.js）で負けにしない。段は max と見送りの間で必ず終わる
if (K1224S15) s15_satsuma.pacingWait = (rt) => (rt.flags.step || 0) >= 10;
// K1325（12/25）：締めの後に逆寄せを出さない・勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(s15_satsuma, { noEnd: true, card: ['薩摩へ退いた', '殿を務め、本国まで生き延びた'] });
export default s15_satsuma;
deepDef('s15_satsuma', s15_satsuma);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_shimazu.js（布陣の表）
