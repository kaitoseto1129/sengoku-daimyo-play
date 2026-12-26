// 島津家編 10戦目「蒲生合戦」（弘治三年（1557）四月　大隅国 蒲生）。軽い型（light_battle.js）・K647（docs/house_shimazu.md ⑥）
//   史実：島津貴久が、大隅の蒲生範清の蒲生城を攻め、落とした（『島津国史』B・姶良市の解説 C）。兵数は推。山の道と林の泥臭い戦。
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { deepDef } from './house_deep_rt.js';
import { withCastle } from './light_castle.js';
import { tateYagura, takeTabaLine } from './fort_kit_1215.js';   // 12/15 本の頁（楯櫓・竹束）
import { nobori } from './props.js';
import { enemyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';
import { KAMOU_PLAN } from './castles/kamou.js';   // 12/15：箱を積んだ城（坂で浮く）→共通の城の作り   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const FOE = { flag: 'kamou', armor: 0x2e3a2a };
const SPAWN = { x: 0, z: 70 };
const WK = wideOf('s10_kamou');   // K834 共通の倍。座標は wideCfg、城は group を x・z だけ倍にする

// 12/24 クラウドさ（K717 見せ場「林を抜けた瞬間、蒲生城とその前に展開する敵軍が一度に見える」）：林を抜ける段の台詞は「敵の備がずらりと」だったが、
//   その時の城の前は空で、敵は段ごとに数人ずつ湧くだけだった→林の道の伏せを討つ段に入った所で、城の前の田（島津の竹束・井楼より手前）に蒲生の備を三つ
//   （侍二・足軽八ずつ＝本物の兵・幟二本ずつ・同じ家の兵が持つ）を横一列に立てて城の側に構えさせ、林を抜けると城と一緒に目に入る。
//   立てるのは本人が霧の外（百二十m 余り）に居る段で、その場に出す（popOk：見えない所の新手を端の群れから歩かせる spawn_hide.js が城の脇八十m へ連れて行った）。
//   備は持ち場を動かず、寄られた時だけ受ける（描かずの流しでは北村の砦・城の下の田の段で寄った本人と斬り合い、三十人のうち二十八人が討たれた）。
//   門の段に入ると残りは城を背に打って出る（範清の旗本と一緒に門を守る）。?k1224s10=0 で前
const K1224S10 = !/[?&]k1224s10=0(&|$)/.test(globalThis.location?.search || '');
const SONAE = [[-15, -50], [0, -53], [15, -50]];   // x, z（倍の前）。島津の竹束と井楼（z 約 −90 より奥・門の正面）の手前の田。林の外（z −51）から三十m 先
function sonaeTick(rt) {
  const F = rt.flags, st = F.step || 0;
  if (!F.s10Sonae) {
    if (st < 2 || F.ending) return;   // 林の道の伏せを討つ段（fight・hold・move の数で 3 つ目）に入った所で立てる＝本人から百二十m 余り・霧（見通し八十m）の外
    F.s10Sonae = [];
    for (const [x, z] of SONAE) {
      try {
        // capKeep：本物の兵の上限（units.js 150）で備が二人に削られないよう、書いた人数まで（一度きり）
        const g = enemyGroup(rt, { name: '蒲生の備', faction: 'kamou', flag: FOE.flag, anchor: { x: x * WK, z: z * WK }, facing: 0, width: 5, fixed: true, noGuard: true,
          noAI: true, order: 'hold', aggro: 3, seekRange: 12, noRout: true, fullStrength: true, capKeep: 10, popOk: true }, dress([uS(2), uA(8)], FOE));
        g.stay = true; g.stayFirm = true; g.noAIFirm = true; g.histStay = true;   // 全力の下知（all_out.js）が前線へ歩かせない＝門の段まで城の前に構える
        F.s10Sonae.push(g);
      } catch (e) { console.warn(e); }
    }
    return;
  }
  // 幟は兵が出揃ってから立て、近い同じ家の兵が持って歩く（地に刺したまま残さない）
  if (!F.s10Nobori) {
    const all = F.s10Sonae.flatMap((g) => g.units);
    if (all.length >= 24 || st >= 5) {
      F.s10Nobori = true;
      for (const g of F.s10Sonae) g.units.forEach((u, i) => { if (i === 2 || i === 6) rt.scene.add(nobori(rt.world, u.pos.x + 0.3, u.pos.z, 'kamou', 6.5)); });
    }
  }
  if (st >= 8 && !F.s10Out) {   // 門の段：門を背に打って出る
    F.s10Out = true;
    for (const g of F.s10Sonae) { g.noAI = false; g.stay = false; g.stayFirm = false; g.noAIFirm = false; g.histStay = false; g.aggro = 14; g.seekRange = 28; }
  }
}

// 11/26 クラウド K655 の箱を積んだ蒲生城は、12/15 に共通の城の作り（castles/kamou.js・下の withCastle）へ置き換えた（坂で箱の片側が浮いていた）
function scene(rt) {   // 城は withCastle が建てる。12/15 本の頁：大手門の脇の塀の内に楯櫓、門の下に島津の竹束の並び（城へ向ける。寄せ手の井楼・走り櫓〔門の正面〕の外へ）
  try {
    const WO = rt.world, oz = -88 * WK, ote = { x: 0, z: oz + 22.4 };
    for (const sx of [-1, 1]) rt.scene.add(tateYagura(WO, sx * 8.5, ote.z - 3.5, 0));
    for (const sg of [-1, 1]) rt.scene.add(takeTabaLine(WO, sg * 14, ote.z + 26, sg * 28, ote.z + 29, 5, ote));
  } catch (e) { /* 小道具が無くても戦は続ける */ }
}

export const s10_kamou = withCastle(lightBattle(wideCfg(WK, {
  id: "s10_kamou",
  date: "弘治三年（1557）四月　大隅国 蒲生",
  intro: "大隅の山の中。蒲生範清の兵が山道と林に潜む。島津貴久の手が、泥の道を押して蒲生城へ迫る。",
  history: "弘治三年（1557）、島津貴久は大隅の蒲生範清を攻め、蒲生城を落とした。山道と林が多く、小さな競り合いを重ねる泥臭い戦だった。この戦で島津は大隅の北の守りを固め、薩摩・大隅の統一へ進んだ。兵数は諸説ある（『島津国史』B・姶良市の解説 C）。",
  sides: { a: { name: "島津貴久の軍", mon: 'shimazu', faction: 'shimazu' }, b: { name: "蒲生範清の軍", mon: "kamou", faction: "kamou" } },
  force: { a: 4000, b: 5000 },
  thick: true, playerTaken: 0.36,   // K717：林の伏兵の段で act bot が二度倒れた＝0.45→0.36。K652②（11/25）：10分の戦に延ばした＝受けの段に三の手（thickWaves）・長い戦で体が持つよう受ける傷を少し軽く
  allyLook: SHIMAZU, foeLook: FOE,
  allyDmg: 0.38, foeDmg: 0.5, friendsSend: 2, minutes: 5,
  setup: scene,
  ...(K1224S10 ? { update(rt) { sonaeTick(rt); } } : {}),
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  world: {
    seed: 1557, time: "day", fogFar: 300, overcast: true,
    hills: [[-30, -10, 60, 11], [70, 30, 45, 8], [-110, 40, 40, 8]].map(([x, z, r, h]) => [x * WK, z * WK, r * WK, h]),
    paths: [{ pts: [[0, 150], [0, 70], [-8, 24], [4, -16], [-6, -56], [0, -110]].map(([x, z]) => [x * WK, z * WK]), w: 3 }],
    groves: [{ x: -60, z: 10, r: 30, n: 34 }, { x: 60, z: -10, r: 30, n: 34 }, { x: -40, z: -86, r: 18, n: 16 }].map((g) => ({ ...g, r: g.r * WK })),   // 11/26 クラウドせ：城の上に林があり門と本丸が隠れた→林を城の西の脇へ
    trees: 400, tufts: 1400, clearAt: [[0, -88 * WK, 50 * WK]],
    ...(WK > 1 ? { groundHalf: Math.round(240 * WK), moveLim: Math.round(220 * WK) } : {}),   // 蒲生城の土塁から本丸までは木を生やさない
  },
  allies: [
    { name: "島津貴久の旗本", at: { x: SPAWN.x + -8, z: SPAWN.z + 4 }, list: [busho("島津貴久"), uS(4), uA(10)] },
    { name: "鉄砲衆", at: { x: SPAWN.x + 10, z: SPAWN.z + 2 }, list: [uS(1), uG(8)] },
    { name: "槍衆", at: { x: SPAWN.x + 2, z: SPAWN.z + 8 }, list: [uS(3), uA(14)] },
  ],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク権兵衛7（島津の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('山道の競り合い', '林の細道に蒲生の兵が潜み、一歩ずつ進む')), dur: 10, heal: 0, say: [["島津貴久", "蒲生は山と林を知り尽くしておる。道を外れるな", 3.4], ["組頭", "泥で足が重い。槍を揃えて、一歩ずつ押せ", 3.2]] },
    { kind: 'fight', at: { x: 0, z: 24 }, obj: "山道の入口に出る蒲生の先手を押し返す", title: "蒲生", sub: "山道の泥の戦", max: 110,
      say: [["蒲生の侍", "島津を山から出すな！", 3]],
      foes: [{ name: "蒲生の先手", from: { x: 0, z: 12 }, list: [uS(3), uA(12)] }, { name: "蒲生の弓", from: { x: 12, z: 4 }, list: [uB(4)] }],
      reward: "山道の入口を押し返した" },
    // K674 足した段（11/26 Sanae・一戦10任務）。11/26 クラウドわ：堀の際の後に山の下へ戻っていた（act bot 1080秒で時間切れ）→山道の入口の後へ移し、上限を付けた
    { kind: 'fight', at: { x: -16, z: 18 }, obj: '林の道で、伏せて待つ蒲生の足軽を討つ', max: 100, limit: 70,
      say: [['組頭', '林に伏せがいる。槍を構えよ', 3.2]],
      foes: [{ name: '蒲生の伏せ', from: { x: -4, z: 6 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '林の伏せを討った' },
    { kind: 'hold', at: { x: 12, z: -2 }, label: '山道の途中で', obj: '山道の途中で、城から出る蒲生の兵を受け止める', r: 16, dur: 45, limit: 70,
      say: [['見張り', '城から打って出て来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '蒲生の兵', from: { x: 24, z: -14 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '蒲生の兵', from: { x: -2, z: 12 }, list: [uS(2), uA(7)] }] }],
      reward: '山道の途中を守った' },
    { kind: 'hold', at: { x: 0, z: -16 }, label: "林の道", obj: "林の中で、左右から出る蒲生の伏兵を受け止める", r: 16, dur: 60, title: "林の戦", sub: "入り乱れる",
      say: [["島津貴久", "林の戦じゃ。旗を見失うな", 3]],
      waves: [{ t: 5, say: ["蒲生の侍", "林から出たぞ！"], foes: [{ name: "蒲生の伏せ（西）", from: { x: -30, z: -22 }, list: [uS(2), uA(10)] }] }, { t: 25, say: ["蒲生の侍", "東からも回れ！"], foes: [{ name: "蒲生の伏せ（東）", from: { x: 30, z: -22 }, list: [uS(2), uA(10), uG(2)] }] }],
      reward: "林の中の伏せを受け止めた" },
    // K717 見せ場（要件書 蒲生）：林を抜けた瞬間、蒲生城とその前に展開する敵軍が一度に見える（伏兵を受けた後に林を抜ける）
    { kind: 'move', at: { x: 0, z: -32 }, label: "林の外", obj: "林の道を抜けて、蒲生城の下へ進む", r: 12, max: 100,
      say: [["組頭", "林を抜けるぞ！　走れ！", 2.6], ["島津貴久", "見よ！　蒲生城じゃ。その前に、敵の備がずらりと並んでおる", 3.6], ["組頭", "あれが蒲生の全軍か……。ここからが本当の戦じゃ", 3.2]] },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['組頭', '傷を縛れ。まだ続くぞ', 3]], 0.5),
    fightS({ x: 40, z: -30 }, '北村の砦の蒲生の兵を破る', '北村の砦', '蒲生の支えの砦', [['島津貴久', '蒲生の城の支えを一つずつ折る', 3]],
      [foe('北村の砦の兵', 46, -44, [uS(2), uA(12)])], { later: [wave(28, '蒲生の侍', '砦を守れ！', [foe('北村の砦の弓', 60, -30, [uS(1), uB(6)])])], reward: '北村の砦を破った', limit: 80 }),
    holdS({ x: -30, z: -40 }, '城の下の田', '城の下の田で、菱刈の後詰を受ける', '菱刈の後詰', '菱刈が蒲生を助けに来る', [['組頭', '菱刈の旗じゃ！　後詰が来たぞ！', 3]],
      [wave(0, '菱刈の侍', '蒲生を助けよ！', [foe('菱刈の後詰', -70, -40, [uS(2), uA(12)])]), wave(30, '菱刈の侍', '横から回れ！', [foe('菱刈の後詰の二', -50, -10, [uS(2), uA(10)])])], { reward: '菱刈の後詰を退けた', limit: 100 }),
    fightS({ x: 20, z: -44 }, '城の外の堀の際で、蒲生の鉄砲衆を払う', '堀の際', '堀の内から鉄砲が撃つ', [['島津貴久', '門へ寄る前に、堀の鉄砲を黙らせよ', 3]],
      [foe('堀の際の鉄砲衆', 26, -58, [uS(1), uG(6)]), foe('堀の際の槍', 10, -62, [uS(2), uA(10)])], { later: [wave(28, '蒲生の侍', '堀を越えさせるな！', [foe('堀の際の守り', 40, -50, [uS(2), uA(8)])])], reward: '堀の際の鉄砲衆を払った', limit: 80 }),
    { kind: 'fight', at: { x: 0, z: -56 }, obj: "蒲生城の門で、蒲生範清の旗本を討つ", title: "蒲生城", sub: "範清の旗本", max: 140, limit: 120,
      say: [["島津貴久", "城が見えた。門を破れ！", 3]],
      foes: [{ name: "蒲生範清の旗本", from: { x: 0, z: -68 }, list: [busho('蒲生範清', { horse: true }), uS(3), uA(12)] }],
      reward: "蒲生城の門を破った" },
    // K652⑥（逸話の段・11/25 ネ三）：蒲生攻めで義弘が先に門の脇へ駆け、櫓の鉄砲頭を討つ（『島津国史』B・兄弟の働きを推す）。出所は journey s10
    fightS({ x: 12, z: -60 }, '門の脇の櫓に駆け上がり、鉄砲頭を討つ', '義弘の先駆け', '櫓から門を撃つ鉄砲頭がいる', [['島津義弘', '兄上、先にゆく。櫓の鉄砲を黙らせる', 3]],
      [foe('櫓の鉄砲頭の手', 14, -66, [busho('蒲生の鉄砲頭', { horse: false }), uS(1), uG(5)])], { reward: '櫓の鉄砲頭を討った', limit: 90 }),
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['組頭', '範清は城を捨てて逃げた。じゃが本丸にまだ兵がおる', 3]]),
    fightS({ x: 0, z: -84 }, '本丸に籠る蒲生の兵を討つ', '本丸', '逃げ遅れた蒲生の兵', [['島津貴久', '本丸を取れば、蒲生は島津のものじゃ', 3]],
      [foe('本丸の蒲生の兵', 0, -98, [uS(3), uA(12)])], { later: [wave(28, '蒲生の侍', '殿の城を守れ！', [foe('本丸の鉄砲', -16, -104, [uS(1), uG(5)])])], reward: '蒲生城を取った', limit: 110 }),
  ],
  win: {
    banner: "蒲生城 落ちる", sub: "泥の山道を押し通した", award: "蒲生城を攻め落とした",
    say: [["組頭", "蒲生城が落ちた。大隅の北が島津の物になる", 3.2], /* 12/25 K494：義弘の初首と五本の矢 */ ['島津義弘', '初めて首を取った。……鎧に矢が五本、立っておるがな', 3.6]],
  },
})), { plan: KAMOU_PLAN, at: { x: 0, z: -88 * WK }, lift: 10, team: 1, life: false });
export default s10_kamou;
deepDef('s10_kamou', s10_kamou);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_shimazu.js（布陣の表）
