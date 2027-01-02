// ======================================================================
// 天王寺・岡山の戦い　岡山口の段（四天王寺の南の段と、真田の突撃の段の間に入る）
// 史実：岡山口では大野治房の勢が前田利常の加賀勢とぶつかり、押し込んだ一手が将軍秀忠の本陣へ斬り込み、本陣が一時乱れた。
//   秀忠の旗本が立て直し、前田・井伊・藤堂の手が押し返して、治房の勢は城へ退いた（治房は討たれず落ちのびる）。
// 遊び：毛利の先手を食い止めた後、使番の知らせで東の岡山口へ走り、乱れた秀忠の本陣の脇（西）を固める。
//   前の前田勢と治房の本隊は軽い大軍（clash・addDistantArmy）で見せ、本陣へ斬り込む治房の一手だけを本物の兵にする。
//   治房は馬廻に守られて討てない（守りを散らすと退く）。主人公が脇で踏み止まると、秀忠から声が掛かる（手柄の場面）。
// 入れ方：b_k15_tennoji_okayama.js の setup で install(rt, this) を一度呼ぶ。stage2 を包み、岡山口を挟んでから元の stage2 へ渡す。
// 向き：北が -z、東が +x。岡山口は天王寺口の東（実の一キロ半ほど）を遊びのため縮めて置く。
// ======================================================================
import { allyGroup, enemyGroup, centerOf, nm } from '../bhelp.js';
import { wideOf } from '../field_wide.js';
const WD = wideOf('k15_tennoji_okayama');   // K834 共通の倍（field_wide.js）
import { jinmaku, nobori, kagaribi, umajirushi } from '../props.js';
import { clash } from '../b_sekigahara.js';
import { flagTexture } from '../textures.js';
import { isTouch } from '../touch.js';
import { sfx } from '../audio.js';
import { KILLS, cut } from '../stages.js';
const K1212NM_OFF = typeof location !== 'undefined' && /[?&]k1212nm=0\b/.test(location.search);   // 12/12 06:50 UTC クラウド k15持ち主（引っかかりゼロ）：馬上の名の将（一人20〜31ms）を同じコマ・続くコマに二人作らない。一人作ったら0.12秒は次を待たせる
const pumpNamed = (rt, g, later = 0, then = null) => { const A = rt.army, J = A.spawnJobs?.[A.spawnJobs.length - 1]; if (!J || !g) return; const go = () => { const has = () => g.units.some((u) => u.type === 'busho' && u.name); if (!K1212NM_OFF && A.spawnJobs.includes(J) && !has() && rt._k15nmT != null && Math.abs(rt.t - rt._k15nmT) < 0.12) { rt.after(0.1, go); return; } if (A.spawnJobs.includes(J)) for (let k = 0; k < 10 && !has(); k++) { const s = J.work.next(); if (s.done) break; J.left--; A.pendingSpawn--; if (has()) rt._k15nmT = rt.t; } then?.(); }; if (later > 0) rt.after(later, go); else go(); };   // 12/05 F19：later 秒あとに将を作る（馬上の将は一人十五ms 余り。同じコマに四人重ねない）   // 将だけすぐ・並びは隊の全員で（'rest' は秀忠を隊の前に立たせ討たれた）
const K1212OK_OFF = typeof location !== 'undefined' && /[?&]k1212ok=0\b/.test(location.search);
const keepNamed = (g) => () => { for (const u of g.units) if (u.type === 'busho' && u.name) u.keep = true; };   // 後から作る将にも旗本の輪を足さない印
import { revealName } from '../battle_intel.js';

const OKA_HON = { x: 80 * WD, z: 86 * WD };   // （11/15 クラウドわ K315：天王寺口から東へ50m離す）       // 将軍秀忠の本陣（陣幕の内）
const OKA_SIDE = { x: 64 * WD, z: 72 * WD };     // 本陣の脇（西の口）。主人公の持ち場
const OKA_FRONT = { x: 94 * WD, z: 40 * WD };    // 前田勢と大野治房の本隊が押し合う前線
const OKA_LIMIT = 68;   // 12/05 17時 クラウド k15持ち主：段5 を詰めた後の act bot 三本で岡山口が刻限の八十四秒まで続いた回が二本（一戦468・505秒）→80→68秒・六十秒で五割五分→五十秒で五割五分。// 12/05 16時 クラウド k15持ち主：act bot --mobile 1552 で岡山口の段が百十四秒（一戦556秒・7分越え）→110→80秒・九十秒で五割→六十秒で五割五分。
// 11/19 クラウド持ち主（07:47 の回）：act bot で岡山口が126秒・本人の討ち取り1（一戦650秒で4〜7分を越えた）→150→110秒。11/9 一戦十五〜十八分に収める。             // 段の長さの限り（秒）。過ぎたら天王寺口へ戻る（負けにはしない）。11/8 kaito「天王寺は一戦20〜30分」で75から延ばす
const S = Math.PI;
const K1225OK_OFF = typeof location !== 'undefined' && /[?&]k1225ok=0\b/.test(location.search);
const K1226OB_OFF = typeof location !== 'undefined' && /[?&]k1226ob=0\b/.test(location.search);
const K1225BO_OFF = typeof location !== 'undefined' && /[?&]k1225bo=0\b/.test(location.search);

const TOKU = { armor: 0x1f1e1c, flag: 'tokugawa' };
const ONO = { armor: 0x221f1c, flag: 'toyotomi' };
const kit = (side, o = {}) => ({ flag: side.flag, armor: side.armor, ...o });
const sq = (side, type, n, o) => ({ type, n, o: kit(side, o) });
// 本物の兵の枠（二百五十）に収める：天王寺口の兵が残る間は、治房の先手を削って出す（半分まで）
const fit = (rt, sqs, cap = 246) => {
  let n = 0; for (const u of rt.army.units) if (u.alive) n++;
  const room = cap - n, tot = sqs.reduce((a, q) => a + q.n, 0);
  if (tot <= room) return sqs;
  const f = Math.max(0.35, room / tot);
  return sqs.map((q) => ({ ...q, n: Math.max(1, Math.round(q.n * f)) }));
};
const alive = (g) => g && !g.routed && g.count > 0;
const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
const sum = (gs) => (gs || []).reduce((s, g) => s + (alive(g) ? g.count : 0), 0);
const hold = (g, x, z) => { if (!g || g.routed) return; g.anchor = { x, z }; g.order = 'hold'; g.dest = null; g.path = null; g.focus = null; };
// 11/18 持ち主（19:47 の回）：号令だけ変えると、次の見張り（routKeep・四分の一秒ごと）までの間に斬り合う者が残り、act bot が「崩れた部隊が、また戦っている」と数えた（145・159秒）→ 兵もその場で背を向ける
const flee = (gs) => { for (const g of gs) if (alive(g)) { g.noRout = false; g.routed = true; g.order = 'flee'; for (const u of g.units) if (u.alive && !u.isPlayer) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; } } };

// 陣幕・幟・篝火と、遠くの前田勢・治房の本隊（軽い作り）。戦の初めに置く
function scenery(rt) {
  const W = rt.world;
  rt.scene.add(jinmaku(W, OKA_HON.x, OKA_HON.z + 4, 14, 10, 5, { mon: 'tokugawa', noUma: true, gapNorth: 5 }));
  // 将軍秀忠の金扇。既存形を一基だけ共用する（docs/generals_look_1108/徳川秀忠.md）。
  rt.scene.add(umajirushi(W, OKA_HON.x + 0.6, OKA_HON.z + 10, S, 'ogi'));
  for (let i = 0; i < 8; i++) { const a = -1.1 + (i / 7) * 2.2; rt.scene.add(nobori(W, OKA_HON.x + Math.sin(a) * 13, OKA_HON.z + 2 - Math.cos(a) * 11, 'tokugawa', 6)); }
  for (const [x, z] of [[OKA_HON.x - 4, OKA_HON.z - 5], [OKA_HON.x + 5, OKA_HON.z - 5]]) rt.scene.add(kagaribi(W, x, z));
  for (const [x, z] of [[OKA_FRONT.x - 8, OKA_FRONT.z + 14], [OKA_FRONT.x + 6, OKA_FRONT.z + 15], [OKA_FRONT.x + 18, OKA_FRONT.z + 13]]) rt.scene.add(nobori(W, x, z, 'maeda', 6));
  for (const [x, z] of [[OKA_FRONT.x - 6, OKA_FRONT.z - 14], [OKA_FRONT.x + 10, OKA_FRONT.z - 15]]) rt.scene.add(nobori(W, x, z, 'toyotomi', 6));
  if (W.addDistantArmy) {
    // 前田利常の加賀勢の後ろ備え（前線の南東）と、大野治房の本隊の後ろ（前線の北）
    W.addDistantArmy({ x: OKA_FRONT.x + 26, z: OKA_FRONT.z + 30, w: 30, d: 12, count: isTouch ? 60 : 140, facing: S, armor: 0x2a2622, flagTex: flagTexture('maeda'), kind: 'mixed', host: false, seed: 16151 });
    W.addDistantArmy({ x: OKA_FRONT.x + 4, z: OKA_FRONT.z - 30, w: 32, d: 12, count: isTouch ? 60 : 140, facing: 0, team: 1, armor: 0x221f1c, flagTex: flagTexture('toyotomi'), kind: 'mixed', host: false, seed: 16152 });
  }
}

const stage = {
  // 岡山口の段：毛利の先手を食い止めた後に入る
  start(rt, def, next) {
    const F = rt.flags;
    F.step = 'oka'; F.tS = rt.t; F.oka = { next, t0: rt.t };
    const O = F.oka;
    rt.unmark('k15');
    // 天王寺口の毛利の手は、本多を破った所でひと息つく（主人公のいない間に先手を押し潰さない）
    for (const g of [F.mori, F.katsu, F.kimura]) if (alive(g)) { const c = centerOf(g)(); hold(g, c.x, c.z); g.aggro = 6; g.seekRange = 8; }
    // 12/05 クラウド k15持ち主（act bot 1116：岡山口の段が4秒で終わらなくなった後、主人公の居ない天王寺口で家康が155秒に討たれて負け）：岡山口の段の間は家康を討たせない（end で戻す）
    if (F.ieyasu?.alive && !F.ieyasu.invuln) { F.ieyasu.invuln = true; O.ieSafe = true; }
    // 前線：前田勢（A・北を向く）と治房の本隊（B）が組み合う
    O.clash = clash(rt, { x: OKA_FRONT.x, z: OKA_FRONT.z, facing: S, w: 28, gap0: 0, seed: 16153, host: false, noRout: true, killRate: 0.02, maxDrift: 3,
      A: { flag: 'maeda', armor: 0x2a2622, count: isTouch ? 40 : 70, flagRate: 0.25 }, B: { flag: 'toyotomi', armor: 0x221f1c, count: isTouch ? 40 : 70, flagRate: 0.25, guns: true } });
    O.clash?.go?.();
    O.clash?.push?.('B', 0.5);   // 初めは治房が押す
    // 将軍の本陣：秀忠（討てない）と旗本
    for (const u of rt.army.units) if (u._standIn && (u.name === '徳川秀忠' || u.name === '大野治房')) { u.name = ''; u.invuln = false; }   // 11/14 クラウドわ（K287）：布陣の塊に立てた名だけの秀忠を外す（同じ名を二つ出さない）
    O.hon = allyGroup(rt, { faction: 'tokugawa', name: '将軍の旗本', anchor: { x: OKA_HON.x, z: OKA_HON.z - 4 }, facing: S, width: 10, aggro: 8, seekRange: 12, order: 'hold', fixed: true, noRout: true, fullStrength: true, formation: 'yari', queue: true },
      [sq(TOKU, 'busho', 1, { name: '徳川秀忠', invuln: true, horse: true }), sq(TOKU, 'samurai', 8), sq(TOKU, 'ashigaru', 6)]);
    O.hon.dmgMult = 0.6; O.hon.defMult = 1.6; O.hon.directOrders = true;
    // 12/12 クラウド k15持ち主（引っかかりゼロ・描かずの測り：岡山口へ移るコマの隊づくりが 20ms＝馬上の秀忠をこのコマで作っていた）：秀忠は治房の後（0.2秒）に作る。?k1212ok=0 で前
    const hideSet = () => {
      O.hide = O.hon.units.find((u) => u.name === '徳川秀忠') || O.hide;
      if (O.hide && !O.hideSet) { O.hideSet = true; O.hide.invuln = false; O.hide.hp = O.hide.maxHp = Math.round((O.hide.maxHp || 190) * 9); O.hide.keep = true; }
    };
    if (!K1212NM_OFF && rt.army.spawnJobs?.[0]?.work && O.hon && !O.hon.units.some((u) => u.name === '徳川秀忠')) rt._k15nmT = rt.t + 0.05;   // 秀忠は次のコマに隊の列（updateSpawnJobs）が作る
    pumpNamed(rt, O.hon, K1212OK_OFF ? 0 : 0.2, hideSet);
    // 11/8 kaito：秀忠が討たれたら負け（b_k15_tennoji_okayama.js の onKill）。旗本に守られ、厚い具足で討たれにくい
    // 前線の後ろに前田利常（加賀勢）と、東に井伊直孝（赤備え）の大将を置く。持ち場を守るだけ
    O.maeda = allyGroup(rt, { faction: 'tokugawa', name: '前田利常の備', anchor: { x: OKA_FRONT.x + 4, z: OKA_FRONT.z + 14 }, facing: S, width: 6, aggro: 4, seekRange: 6, order: 'hold', fixed: true, noRout: true, fullStrength: true, queue: true },
      [sq({ armor: 0x2a2622, flag: 'maeda' }, 'busho', 1, { name: '前田利常', invuln: true, horse: true }), sq({ armor: 0x2a2622, flag: 'maeda' }, 'samurai', 4)]); pumpNamed(rt, O.maeda, 0.05, keepNamed(O.maeda));
    O.ii = allyGroup(rt, { faction: 'tokugawa', name: '井伊直孝の備', anchor: { x: OKA_FRONT.x + 26, z: OKA_FRONT.z + 16 }, facing: S, width: 6, aggro: 4, seekRange: 6, order: 'hold', fixed: true, noRout: true, fullStrength: true, queue: true },
      [sq({ armor: 0xa52b1c, flag: 'ii' }, 'busho', 1, { name: '井伊直孝', invuln: true, horse: true }), sq({ armor: 0xa52b1c, flag: 'ii' }, 'samurai', 4)]); pumpNamed(rt, O.ii, 0.1, keepNamed(O.ii));
    // 本陣へ斬り込む治房の一手（本物の兵）。治房は馬廻に守られる
    // 12/05 クラウド k15持ち主（F19 の測り：岡山口へ移るコマで五つの隊・39人を一度に作り一コマ151ms 止まった）：名のある将だけその場で、残りは一コマ二人ずつ（数・並びは同じ）
    let onoN = 0; const onoFull = () => { if (++onoN === 2) O.n = sum(O.s); };
    O.ono = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '大野治房の先手', anchor: { x: OKA_SIDE.x - 4, z: OKA_SIDE.z - 30 }, facing: 0, width: 10, aggro: 4, seekRange: 6, order: 'hold', morale: 100, noRout: true, formation: 'yari', queue: () => onoFull() },
      fit(rt, [sq(ONO, 'samurai', 6), sq(ONO, 'ashigaru', 14), sq(ONO, 'gun', 4)], 237));
    // 12/25 16時 クラウド k15持ち主（POSLOG 3秒：段の八秒目に治房の先手が0人＝共通の上限 REALCAP 150 で名の無い先手が削られ、本陣へ斬り込む一手が出ず、札は馬廻の数だけで進んでいた）：
    //   先手は筋書きの主（本人が押し返す相手）なので、共通の capKeep で十二人までは上限を越えても出す（携帯の 250 の内・fit の 237 はそのまま）。?k1225ok=0 で前
    if (!K1225OK_OFF && O.ono) O.ono.capKeep = 12;
    O.onoB = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '大野治房の馬廻', anchor: { x: OKA_SIDE.x + 6, z: OKA_SIDE.z - 40 }, facing: 0, width: 6, aggro: 4, seekRange: 6, order: 'hold', morale: 100, noRout: true, queue: () => onoFull() },
      [sq(ONO, 'busho', 1, { name: '大野治房', invuln: true, horse: true, hat: 'kabuto_g' }), sq(ONO, 'samurai', 8)]);
    // 12/05 07:30 クラウド k15持ち主（_k15_spike：岡山口へ移るコマ 50ms＝秀忠と治房の二人の馬上の将を同じコマに作っていた）：治房は三コマ後（井伊の次）に
    const onoLead = () => { O.onoU = O.onoB.units.find((u) => u.name === '大野治房') || O.onoU; if (O.onoU) { O.onoU.keepInvuln = true; O.onoU.keep = true; } };
    pumpNamed(rt, O.onoB, 0.15, onoLead);
    onoLead();   // 11/18 クラウド（持ち主）：治房は史実で生き延びる将。一太刀は本人の命の二割まで（K365）・馬廻が崩れたら二秒の後で一緒に背を向ける（act bot 133秒『崩れた部隊が、また戦っている』）
    // 岡山口の大将は自分の隊が輪になる。大将の旗本の輪（taisho_guard.js）を別に足さない（本物の兵の枠を食わない）
    for (const g of [O.hon, O.onoB]) for (const u of g.units) if (u.type === 'busho' && u.name) u.keep = true;
    revealName(rt, '大野治房');
    O.s = [O.ono, O.onoB]; O.n = 0;   // 隊が揃った時（onoFull）に数える。揃う前の0では段は終わらない
    rt.obj('main', '大野治房の兵を押し返す', 'main');
    rt.marker('k15', { x: OKA_SIDE.x, z: OKA_SIDE.z }, '秀忠本陣の西口');
    rt.banner('岡山口', '大野治房の勢が将軍の本陣へ');
    rt.say('使番', '大野治房の手が将軍様の本陣へ斬り込んだ！　東へ走り、治房の兵を押し返せ！', 3.8);
    rt.after(4.2, () => rt.say('大野治房', '前田の備えは割れた。狙うは秀忠の首じゃ！', 3.2));
    // 治房の先手が本陣の脇（西の口）へ走る
    rt.after(6, () => { for (const g of [O.ono, O.onoB]) if (alive(g)) { g.order = 'move'; g.stay = true; g.dest = { x: OKA_SIDE.x, z: OKA_SIDE.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 18; q.seekRange = 30; q.anchor = { x: OKA_SIDE.x, z: OKA_SIDE.z }; }; } });
    // 本陣が一時乱れる：旗本の一部が浮き足立って南へ逃げる（史実）
    rt.after(10, () => this.waver(rt));
  },
  waver(rt) {
    const O = rt.flags.oka;
    if (!O || O.done || O.wavered) return;
    O.wavered = true;
    rt.banner('将軍の本陣が乱れる', '旗本が浮き足立つ');
    sfx('taiko', 0.6);
    O.clash?.shake?.('A', 0.15);
    let k = 0;
    for (const u of O.hon?.units || []) if (u.alive && u !== O.hide && k < 4) { u.moraleFleeDir = { x: 0.2, z: 1 }; u.fleeing = true; u.fleeT = rt.army.time; u.target = null; k++; }
    rt.say('徳川秀忠', '退くな！　旗本が背を見せて何とする！', 3.2);
    // 11/15 クラウドす：主人公が脇に着かないと、浮き足立った旗本は旗から30m外へ逃げて立ち直らず、遠くの (32〜34,101〜114) で5〜6人が一点に重なって止まった（act bot）→ 25秒で旗のもとへ戻る
    rt.after(25, () => this.unwaver(rt));
  },
  unwaver(rt) {
    const O = rt.flags.oka;
    if (!O?.hon) return;
    for (const u of O.hon.units) if (u.alive && u.fleeing && u !== O.hide) { u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.squadRallyTo = null; u.moveTo = null; u.aiT = 0; }
  },
  // 主人公が脇で踏み止まった：本陣が立て直る（手柄の場面）
  rally(rt) {
    const O = rt.flags.oka;
    if (O.rallied) return;
    O.rallied = true;
    if (alive(O.hon)) { O.hon.defMult = 2.2; O.hon.morale = 100; for (const u of O.hon.units) if (u.alive && u.fleeing) { u.fleeing = false; } }
    rt.say(nm(rt), '本陣の脇はこの手で固める！　一人も通すな！', 3);
    rt.after(3.4, () => rt.say('徳川秀忠', '旗本、立て直せ！　あの者に続け！', 3));
  },
  update(rt, dt) {
    const F = rt.flags, O = F.oka;
    if (!O || O.done || F.ending) return;
    const P = rt.player.u.pos, el = rt.t - O.t0;
    const atSide = near(P, OKA_SIDE, 14);
    if (atSide) O.sideT = (O.sideT || 0) + dt;
    if (!O.rallied && (O.sideT || 0) > 2) this.rally(rt);
    // 11/14 クラウドか（K287 三枚目「治房が前田を圧倒し秀忠の本陣まであと一歩」）：主人公が脇に着くまで（長くて45秒）治房の手は崩れない。
    //   前は周りの徳川の備に囲まれ30秒足らずで三割に減り、本陣の危機の場面が見えないまま段が終わっていた
    const hard = !O.rallied && el < 45;
    if (O.hard !== hard) { O.hard = hard; for (const g of O.s) if (g) g.defMult = hard ? 4 : 1; }
    // 治房の手は本陣の脇を目がけ、主人公や逃げる者を追って外へ流れない
    if (!(O.reT > rt.t)) {
      O.reT = rt.t + 2;
      for (const g of O.s) if (alive(g) && g.order === 'attack') { g.anchor = { x: OKA_SIDE.x, z: OKA_SIDE.z }; }
      // 治房は先手が減ると馬廻と退く（討たせない）
      // 12/26 04時 クラウド k15持ち主（act bot 0209・0358：本人が百m 西に居る段の十一秒目に先手が十一→四人に減り、(n-9)×0.4 の見方で馬廻が背を向け、本人が着いた時は崩れた後で岡山口の討0〜1・★退屈）：
      //   先手の一番多かった数を元に四割まで減るか、本人が西の口の四十五m 内に着くか四十五秒過ぎるまでは馬廻を退かせない。?k1226ob=0 で前
      const onoNow = sum([O.ono]); if (onoNow > (O.onoMax || 0)) O.onoMax = onoNow;
      const backOk = K1226OB_OFF ? onoNow <= (O.n - 9) * 0.4 : (onoNow <= (O.onoMax || 0) * 0.4 && (O.arrived || el > 45));
      if (alive(O.onoB) && backOk && !O.onoBack) { O.onoBack = true; flee([O.onoB]); rt.say('大野治房', '前田が盛り返した……退け、城へ退け！', 3); O.clash?.push?.('A', 0.7); }
    }
    // 守りの崩れ：先手が三割まで減るか、時が過ぎたら天王寺口へ戻る
    const left = sum(O.s);
    // 12/05 クラウド k15持ち主（_k15_okatrace：段の始めは治房の手がまだ湧きの列の中で O.n＝0・生き0 → 0≦0 で4秒で終わり、K287 の本陣の危機が出ていなかった）：隊が揃う前（O.n＝0）は割合で終えない
    // 12/25 16時 クラウド k15持ち主（kaito 12/06「任務は本人がやらないと進まない」・K1497・act bot 1534：札が 6/12→9/12→済 と進む間 本人の討0）：
    //   段1〜3 と同じく、本人がこの段で二人討つか、敵の六m 内で六秒（一人討っていれば・討0 なら十五秒）を過ごすまでは割合で終えない。
    //   手が済むまで治房の先手は本人でない刃を三割五分だけ受ける（共通の npcTakeMult）。本人が西の口に居て斬れる先手が一人以下なら手は済み。刻限 OKA_LIMIT は今のまま。?k1225ok=0 で前
    let own = true;
    if (!K1225OK_OFF && O.n > 0 && rt.player?.u) {
      if (O.ownK0 == null) { O.ownK0 = rt.stats?.kills || 0; O.ownK = 0; O.ownNear = 0; }
      if (!O.ownOk && !(O.ownT > rt.t)) {
        O.ownT = rt.t + 0.5;
        // 天王寺口に残って毛利の兵を討っても岡山口の手には数えない（POSLOG：本人が百十m 西で毛利の兵の六m 内に居て済んでいた）：西の口の四十五m 内で討った数と、治房の手の六m 内だけ
        const me = rt.player.u, k = rt.stats?.kills || 0, here = near(me.pos, OKA_SIDE, 45);
        if (here) O.ownK += k - O.ownK0; O.ownK0 = k;
        const dk = O.ownK;
        // 12/26 04時 クラウド k15持ち主（act bot 0415-2：共通の上限で先手が三人しか出ず、段の四十秒目に「先手が一人以下」で手が済み、波の新手十一人は本人と斬り合う前に段が終わった・岡山口の討1）：?k1226ob=0 で前
        const NW = rt.flags.okaNew, freshNew = !K1226OB_OFF && alive(NW) && NW.units.filter((u) => u.alive && !u.fleeing).length >= 3 && rt.t - (rt.flags.okaNewT || 0) < 25;
        if (dk >= 2) O.ownOk = true;
        else if (here && rt.army.nearestEnemy?.(me, 6, (q) => !q.isStruct && !q.civ && !q.fleeing && (q.group === O.ono || q.group === O.onoB)) && (O.ownNear += 0.5) >= 6 && (dk >= 1 || O.ownNear >= 15)) O.ownOk = true;
        else if (freshNew) { /* 12/26：治房の新手が着いたばかりの間は、先手の減りだけで手を済ませない */ }
        else if (here && O.n > 0 && alive(O.ono) === false && !(O.onoB && O.onoB.units.some((u) => u.alive && !u.fleeing && !u.invuln && !u.keepInvuln))) O.ownOk = true;
        else if (here && alive(O.ono) && O.ono.units.filter((u) => u.alive && !u.fleeing && !u.invuln && !u.keepInvuln).length <= 1) O.ownOk = true;
      }
      own = !!O.ownOk;
      if (!O.arrived && near(rt.player.u.pos, OKA_SIDE, 45)) O.arrived = true;
      // 12/26 04時：本人が西の口の四十五m 内へ着く前は、治房の先手・馬廻は本人でない刃を一割五分だけ受ける（本陣の旗本・手勢に先に片付けられない）。?k1226ob=0 で前
      const tm = own ? null : (!K1226OB_OFF && !O.arrived ? 0.15 : 0.35);
      if (alive(O.ono)) O.ono.npcTakeMult = tm;
      if (!K1226OB_OFF && alive(O.onoB) && !O.onoBack) O.onoB.npcTakeMult = O.arrived ? null : 0.15;
    }
    const NW2 = F.okaNew, newOn = !K1226OB_OFF && !O.ownOk && alive(NW2) && rt.t - (F.okaNewT || 0) < 25;
    if ((O.n > 0 && own && !newOn && (left <= O.n * 0.3 || (el > 50 && left <= O.n * 0.55))) || el > OKA_LIMIT) { if (alive(O.ono)) O.ono.npcTakeMult = null; this.end(rt); }
  },
  end(rt) {
    const F = rt.flags, O = F.oka;
    if (O.done) return;
    O.done = true;
    if (O.ieSafe && F.ieyasu) { F.ieyasu.invuln = false; O.ieSafe = false; }
    rt.unmark('k15');
    if (O.onoB) O.onoB.npcTakeMult = null;
    flee([O.ono, O.onoB]);
    O.clash?.push?.('A', 1);
    O.clash?.rout?.('B', { from: 0, hideAfter: 20 });
    if (alive(O.hon)) { this.unwaver(rt); hold(O.hon, OKA_HON.x, OKA_HON.z - 4); }
    if (O.hide) O.hide.invuln = true;   // 岡山口が収まった後は、秀忠の身は危うくない（天王寺口の戦の間に逃げる兵に討たれて負けにしない）
    const mine = !!O.rallied;
    if (mine) rt.award((t) => t.side.push('岡山口で将軍の本陣の脇を固めた'), '将軍の本陣の脇を固めた');
    rt.banner('岡山口、持ち直す', '前田・井伊・藤堂の手が治房を押し返す');
    rt.say('徳川秀忠', mine ? 'その方、よう脇を支えた。名は覚えたぞ' : '本陣は持ち直した。天王寺口へ急げ', 3.4);
    // 段を天王寺口の真田の突撃へ渡す（元の stage2）
    rt.after(3.6, () => { F.oka.passed = true; O.next(rt); });
  },
};

// bot：近い敵を突き、本陣の脇へ
function botOka(b, inp, { goTo }) {
  const F = b.flags, p = b.player, u = p.u, O = F.oka;
  inp.quickCmd = null; inp.leftPressed = false; inp.k.delete('KeyW'); if (!OKB_OFF) inp.runHeld = false;
  if (!u.alive || F.ending) return;
  // 命が半ばを切ったら本陣の後ろ（南）で息を整え、八割で戻る（11/8：岡山口へ傷を負ったまま入り、そのまま討たれた）
  const R = b._k15 || (b._k15 = { rest: false });
  if (!R.rest && u.hp < u.maxHp * 0.5) R.rest = true;
  if (R.rest && u.hp > u.maxHp * 0.8) R.rest = false;
  if (R.rest) { goTo(p, inp, OKA_HON.x + 10, OKA_HON.z + 34, 2); return; }
  // 12/25 19時 クラウド k15持ち主（16時の回の未）：段の初め、本人は天王寺口 (-50,15) に居て西口は百十五m 先。毛利の兵の中で首へ歩き（playbot の首取りは戦の頭より先）、
  //   斬り合いに戻って西口へ着かず、段は刻限六十八秒で終わり本人の手は数えられなかった（act bot 1917）。西口の三十五m の外では首を後回しにし、走って西口へ（bot だけ・人は印へ歩く）。?k1225bo=0 で前
  if (!K1225BO_OFF && !near(u.pos, OKA_SIDE, 35)) {
    for (const r of b.meritKills || []) if (!r.head) r.botSkip = true;
    goTo(p, inp, OKA_SIDE.x, OKA_SIDE.z, 3);
    inp.runHeld = p.sta > p.maxSta * 0.25;
    return;
  }
  const e = b.army.nearestEnemy(u, 12, (o) => !o.noTarget && !o.isStruct && !o.fleeing && !o.invuln && o.type !== 'dummy');
  if (e && near(u.pos, OKA_SIDE, 30)) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.4) inp.k.add('KeyW');
    if (d < 3.2 && Math.random() < 0.5) inp.leftPressed = true;
    return;
  }
  const g = O && O.s.find(alive);
  // 12/26 04時（act bot 0418：本人は西口に立ち、二十五m 先を歩いて来る治房の先手を待つうちに先手が退き岡山口の討1）：西口の四十m 内に来た治房の手へは出て当たる（人は見えた敵へ走る）。?k1226ob=0 で前
  const to = g && near(g.center(), OKA_SIDE, K1226OB_OFF ? 16 : 40) ? g.center() : OKA_SIDE;
  // 12/25 18時：天王寺口から百十m 東の西口へは走って向かう（人は札を見て走る。歩きでは斬り合いの輪から抜けられず刻限で段が終わった）
  if (!OKB_OFF && !near(u.pos, OKA_SIDE, 30) && p.sta > p.maxSta * 0.25) inp.runHeld = true;
  goTo(p, inp, to.x, to.z, 3);
}
const OKB_OFF = /[?&]k1225okb=0(&|$)/.test(globalThis.location?.search || '');

const K0101IE = !/[?&]k0101ie=0(&|$)/.test(globalThis.location?.search || '');
const K0101XO = !/[?&]k0101xo=0(&|$)/.test(globalThis.location?.search || '');

// 一度だけ def を包む（戦の初めごとに呼ばれても二重に包まない）
export function install(rt, ctx) {
  scenery(rt);
  ctx._okaRt = rt;   // 段の間の bot の頭の切り替え（下の botBrainDepth）が今の戦の flags を見る
  if (ctx._okaInstalled) return;
  ctx._okaInstalled = true;
  const stage2 = ctx.stage2, update = ctx.update;
  ctx.stage2 = function (r, ...a) {
    const F = r.flags;
    if (F.oka?.passed || F.ending) return stage2.call(this, r, ...a);
    if (F.oka) return;   // 岡山口の最中に重ねて呼ばれても入らない
    // 1/1 クラウド：番外（x15・真田側）には徳川方の岡山口の段を挟まない。共通の jibunGate が stage2 を預かった回は this.stage2（この包み）から遅れて入り、
    //   240秒の次の段で切れて、治房の手（守り四倍・npcTakeMult）と旗本・前田・井伊が残った（描かずの act bot 15本中 入り11・切れ5）。?k0101xo=0 で前
    if (K0101XO && this.sideFlip) return stage2.call(this, r, ...a);
    // kaito 12/11（kaito_play_1211.md 17）：①で本人が何もしていなければ、岡山口の段へ進めない（k1211_jibun.js の物差し。立つだけの本人が六十六秒で②へ進んでいた）
    if (typeof this.k1211Did === 'function' && !r.resumingCp && !this.k1211Did(r)) return;
    stage.start(r, this, (q) => stage2.call(this, q, ...a));
  };
  ctx.update = function (r, dt) {
    const out = update.call(this, r, dt);
    if (r.flags.step === 'oka') stage.update(r, dt);
    // 1/1 クラウド（全64戦の通し・一度目だけ時切れ）：番外の天王寺（x15）は段を時刻で送るので、岡山口の最中に次の段へ移ると end() が呼ばれず、家康の討てない印が残った（失血で手傷→noTarget のまま・千五百秒の時切れ）。段を出たら外す（?k0101ie=0 で前）
    else if (K0101IE && r.flags.oka?.ieSafe && r.flags.ieyasu) { r.flags.ieyasu.invuln = false; r.flags.oka.ieSafe = false; }
    return out;
  };
  const brain = ctx.botBrain;
  // 12/25 18時 クラウド k15持ち主：段の間（dp.on）は playbot が botBrainDepth の無い戦の頭を通さず depthBot だけで歩かせ、
  //   岡山口の段でも bot が天王寺口 (-50,25) の段の的で斬り合い続け、西口 (64,72) へ行かず刻限で段が終わっていた（poslog_ok_1726 の dp）。
  //   岡山口の段の間だけ、この戦の頭（botOka）を先に通す（?k1225okb=0 で前）
  if (!/[?&]k1225okb=0(&|$)/.test(globalThis.location?.search || '') && !Object.getOwnPropertyDescriptor(ctx, 'botBrainDepth')) {
    const BB = Symbol.for('k15okaB');
    Object.defineProperty(ctx, 'botBrainDepth', {
      configurable: true,
      get() { const f = this._okaRt?.flags; return this[BB] || (!!f && f.step === 'oka' && !!f.oka && !f.oka.done); },
      set(v) { this[BB] = v; },
    });
  }
  // 岡山口の段の間（西口から遠い間）は、共通の退き（survive の『避』・leash の味方寄り・前の cover）に頭を取られない＝砦を守る戦と同じ扱い。
  //   1839 の POSLOG：頭が三秒に四十〜六十回しか呼ばれず、残りは共通の退きで南の四天王寺の方へ流れていた（命三割を切れば共通の退きはそのまま効く）
  if (!OKB_OFF && !Object.getOwnPropertyDescriptor(ctx, 'botDefendsFort')) {
    const DF = Symbol.for('k15okaDF');
    Object.defineProperty(ctx, 'botDefendsFort', {
      configurable: true,
      get() { if (this[DF] !== undefined) return this[DF]; const f = this._okaRt?.flags; return !!f && f.step === 'oka' && !!f.oka && !f.oka.done && !!this._okaRt.player?.u && (!K1226OB_OFF || !near(this._okaRt.player.u.pos, OKA_SIDE, 30)); },
      set(v) { this[DF] = v; },
    });
  }
  // 12/26 04時 クラウド k15持ち主（POSLOG 0408：本人が西口の三十m の内へ入ると、この二つが切れて共通の leash が天王寺口の手勢 (-29,21) へ引き戻し、三十m の境 (40,55) で二十秒行ったり来たりして先手へ届かなかった）：段の間はずっと立てる。?k1226ob=0 で前
  // 岡山口の段の間は、戦の頭の後の避け足（cover）を足さない＝西口へ走る足を横走りで消さない
  if (!OKB_OFF) { const nc = ctx.botNoCover; ctx.botNoCover = function (b) { const f = b.flags; if (f.step === 'oka' && f.oka && !f.oka.done && (!K1226OB_OFF || !near(b.player.u.pos, OKA_SIDE, 30))) return true; return nc ? nc.call(this, b) : false; }; }
  ctx.botBrain = function (b, inp, h) {
    if (b.flags.step === 'oka' && !b.flags.oka?.done) return botOka(b, inp, h);
    return brain ? brain.call(this, b, inp, h) : false;
  };
  // 12/25 19時 クラウド k15持ち主：上の走りだけでは、天王寺口の毛利・真田の兵が本人へ打ち込む間は共通の退き（playbot survive）が先に立ち、
  //   (-58,0) で四十秒（戦の秒）止まって西口へ着く前に刻限が来た（act bot 1922）。命が四割五分より上で西口の三十五m の外の間だけ、落ちのびる時と同じく共通の退きを休ませる（bot だけ）。?k1225bo=0 で前
  const evac = ctx.botEvacuating;
  ctx.botEvacuating = function (b) {
    const F = b.flags, u = b.player?.u;
    if (!K1225BO_OFF && F.step === 'oka' && F.oka && !F.oka.done && !F.ending && u && u.hp > u.maxHp * 0.45 && !near(u.pos, OKA_SIDE, 35)) return true;
    return evac ? evac.call(this, b) : false;
  };
  const kills = KILLS[ctx.id || 'k15_tennoji_okayama'];
  KILLS[ctx.id || 'k15_tennoji_okayama'] = (r) => {
    const O = r.flags.oka;
    if (r.flags.step === 'oka' && O && !O.done) return cut(O.n, sum(O.s), O.n * 0.4);
    return kills ? kills(r) : null;
  };
}
