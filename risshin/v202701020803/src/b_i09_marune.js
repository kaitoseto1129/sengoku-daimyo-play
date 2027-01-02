// 今川家編 九戦目「丸根・鷲津砦の戦い」（永禄三年〔1560〕五月十九日 朝・尾張国 丸根・鷲津）。軽い型（light_battle.js）・H3（docs/house_imagawa.md ②④）
//   史実：桶狭間の朝、松平元康（のち家康）が丸根砦（佐久間盛重）、朝比奈泰朝が鷲津砦（織田秀敏・飯尾定宗ら）を攻め落とした（『信長公記』A）。
//   元康の先手に主人公。「大軍の綻び」の帯は b_i10_okehazama.js の obiTick を使い回す（元康の手⇄本隊⇄朝比奈の手）。字・札・ボタンは足さない。
//   地形は手書きの丘（丸根・鷲津は低い丘の砦）。本物の兵は最多60人ほど（250人の内）。
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { gauss } from './bhelp.js';
import { wideOf, wideCfg } from './field_wide.js';
import { jinmaku, nobori } from './props.js';
import { obiTick } from './imagawa_obi.js';
import { sideGuard } from './guard_refill.js';
import { withCastle } from './light_castle.js';
import { MARUNE_PLAN, WASHIZU_PLAN } from './castles/marune.js';
import { wallShooters } from './wall_volley.js';   // K499 11/28 kaito2 毎時二：砦の柵の内から城方の鉄砲と弓が撃つ（P7 と同じ部品・賤ヶ岳の fortShooters と同じ型）   // K656 K655 11/26 クラウドさ：丸根・鷲津の二つの砦（空堀・柵・冠木門・物見櫓）

const MARU = { x: 0, z: 0 };          // 丸根砦
const WASHI = { x: 170, z: -70 };     // 鷲津砦
const SPAWN = { x: -150, z: 110 };    // 大高の方（南西）
const HON = { x: -70, z: 70 };        // 元康の本隊
const ASA = { x: 40, z: 120 };        // 朝比奈の手（鷲津へ向かう）
const FACE = (3 * Math.PI) / 4;       // 北東へ向く
const IMAGAWA = { flag: 'imagawa', armor: 0x302e2a };
const ODA = { flag: 'oda', armor: 0x24221f };
// K499：本丸の柵の内 0.7m に城方の撃ち手を据える（柵の線は castles/marune.js の本丸の poly・口（gapAt）の前は空ける）。
//   丸根＝堀の弓から佐久間の段まで（段2〜5）・鷲津＝鷲津の城方の段（段8）。落ちた後は消す（取った砦の上に敵を残さない）
function fortShooters(rt, P, plan, n, until) {
  const W = rt.world, hon = plan.kuruwa.find((k) => k.id === 'hon'), pts = hon.poly;
  const cx = P.x + pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = P.z + pts.reduce((a, q) => a + q[1], 0) / pts.length;
  const k = (x, z) => { const d = Math.hypot(x - cx, z - cz) || 1, f = (d - 0.7) / d; return [cx + (x - cx) * f, cz + (z - cz) * f]; };
  const segs = pts.map((q, i) => { const r = pts[(i + 1) % pts.length]; return [...k(P.x + q[0], P.z + q[1]), ...k(P.x + r[0], P.z + r[1])]; });
  const gaps = (hon.gapAt || []).map(([x, z]) => [P.x + x, P.z + z]);
  // K499 12/01 kaito2 毎時二：板塀の狭間（castleBoardFence の i 奇数＝縦長の矢狭間・腰から頭の高さ）の真後ろ〇・四m に一人ずつ据え、
  //   狭間ごしに姿と筒先が見えるようにする（柵の内〇・七m の地では外から一人も見えなかった・11/29 の写真）。狭間が足りなければ前のまま線の上に散らす
  const R = Math.max(...pts.map((q) => Math.hypot(P.x + q[0] - cx, P.z + q[1] - cz))) + 2, slits = [];
  for (const s of rt.army.structs || []) {
    if (!s.alive || !s.seg || !s.samaStep || s.gate !== undefined) continue;
    if (Math.hypot((s.seg[0] + s.seg[2]) / 2 - cx, (s.seg[1] + s.seg[3]) / 2 - cz) > R) continue;
    rt.army.samasOf(s).forEach((m, i) => {
      if (i % 2 !== 1 || gaps.some(([gx, gz]) => Math.hypot(m.x - gx, m.z - gz) < 4.5)) return;
      const d = Math.hypot(m.x - cx, m.z - cz) || 1, f = (d - 0.4) / d;
      slits.push([cx + (m.x - cx) * f, cz + (m.z - cz) * f, Math.atan2(m.x - cx, m.z - cz)]);
    });
  }
  slits.sort((a, b) => a[2] - b[2]);
  const spots = slits.length >= n ? Array.from({ length: n }, (_, k) => slits[Math.floor((k + 0.5) * slits.length / n)]) : null;
  return wallShooters(rt, {
    spots,
    team: 1, faction: 'oda', name: plan.name + 'の鉄砲と弓', n, bow: 0.4, segs,
    top: (x, z) => W.heightAt(x, z), face: (x, z) => Math.atan2(x - cx, z - cz),
    skip: (x, z) => gaps.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 4.5),
    until: () => until() || rt.over });
}
const WD = wideOf('i09_marune');   // K834 共通の倍（field_wide.js）
const sc = (p) => ({ x: p.x * WD, z: p.z * WD });
function height0(x, z) {
  return 3 * Math.sin(x * 0.02 + 1) * Math.cos(z * 0.017) + 14 * gauss(x, z, MARU.x, MARU.z, 1500) + 13 * gauss(x, z, WASHI.x, WASHI.z, 1500);
}
const height = (x, z) => height0(x / WD, z / WD);

export const i09_marune = lightBattle(wideCfg(WD, {
  id: 'i09_marune',
  date: '永禄三年（1560）五月十九日　夜明け　尾張国 丸根・鷲津',
  intro: '桶狭間の朝。大高城の前に、織田の二つの砦がある。丸根と鷲津。あなたは松平元康の先手の足軽。',
  history: '永禄三年（1560）五月十九日の未明、今川義元の先手は大高城の前の織田の砦を攻めた。松平元康が丸根砦（佐久間盛重）、朝比奈泰朝が鷲津砦（織田秀敏・飯尾定宗ら）。盛重は討ち死にし、二つの砦は昼前に落ちた。義元はこの報せに「目出度い」と喜び、桶狭間山で休んだ（『信長公記』A）。',
  sides: { a: { name: '松平元康の先手', mon: 'imagawa', faction: 'imagawa' }, b: { name: '織田の砦', mon: 'oda', faction: 'oda' } },
  force: { a: 4000, b: 700 },
  allyLook: IMAGAWA, foeLook: ODA,
  allyDmg: 0.4, foeDmg: 0.55, friendsSend: 1, minutes: 6,
  // 12/19 クラウドい：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /松平元康の先手|鷲津の二の手/,
    still: (name) => /物見/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: FACE },
  world: { seed: 1559, time: 'day', fogFar: 340, mist: true },
  allies: [
    { name: '松平元康の手', at: { x: SPAWN.x + 20, z: SPAWN.z - 14 }, face: FACE, list: [busho('松平元康'), uS(4), uA(8)] },
    { name: '今川の本隊', at: HON, face: FACE, list: [uS(2), uA(8)] },
    { name: '朝比奈泰朝の手', at: ASA, face: FACE, list: [busho('朝比奈泰朝', { horse: false }), uS(3), uA(8)] },
  ],
  steps: [
    // K355（12/05 iMac）：漫画の場面は見出しで出す。桶狭間の漫画（okehazama_manga）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('大高の砦の群れ', '織田は大高の周りに砦を並べた。夜明けに丸根を落とす')), dur: 10, heal: 0, say: [
      ['松平元康', '夜が明ける。丸根は我らが攻める。鷲津は朝比奈殿じゃ', 3.4],
      ['組頭', '列が伸びておる。金の帯が細うなったら、走って後ろを寄せよ', 3.4]] },
    { kind: 'move', at: { x: -40, z: 40 }, label: '丸根の麓', obj: '細った帯をたどり、丸根の麓へ本隊を寄せる', r: 16, max: 100,
      say: [['組頭', '帯が細い。本隊に寄せと伝えよ。離れて攻めれば、砦に押し返される', 3.4]] },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: MARU.x - 30, z: MARU.z + 20 }, obj: '丸根砦の堀の前で、板塀から射る城方の弓を崩す', max: 100, limit: 90,
      say: [['松平元康', '塀の弓を黙らせよ', 3.2]],
      foes: [{ name: '丸根の弓', from: { x: MARU.x - 18, z: MARU.z + 8 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '丸根の塀の弓を崩した' },
    { kind: 'rest', dur: 8, heal: 0.8, say: [['組頭', '傷を縛れ。息を整えよ', 3]] },
    { kind: 'fight', at: { x: -8, z: 8 }, obj: '丸根砦の城方を討ち、門を破る', title: '丸根', sub: '佐久間盛重の砦', max: 120, limit: 120,
      say: [['佐久間盛重', '尾張を守る砦じゃ。一歩も通すな。矢を放て！', 3.2], ['組頭', '盾を前へ。門まで詰めよ', 3]],
      // 12/08 K823 クラウド：盛重はこの段では名を出さず侍大将に（一騎打ちの段にもう一人の盛重がいて、ここで逃げ延びた盛重を act bot が西へ追い、鷲津へ走る段で時切れ負け）。数は同じ
      foes: [{ name: '丸根の城方', from: { x: MARU.x + 6, z: MARU.z - 8 }, list: [{ type: 'samurai', n: 1, o: { name: '丸根の侍大将' } }, uS(3), uA(10), uG(3)] }],
      later: [{ t: 50, say: ['組頭', '城方が打って出て来た！　囲まれるな'], foes: [{ name: '丸根の打って出る手', from: { x: MARU.x - 14, z: MARU.z - 26 }, list: [uS(2), uA(6)] }] }],
      reward: '丸根砦の門を破った' },
    { kind: 'rest', dur: 8, heal: 0.8, say: [['組頭', '傷を縛れ。息を整えよ', 3]] },
    { kind: 'fight', at: { x: MARU.x + 20, z: MARU.z - 20 }, obj: '丸根砦の二の曲輪で、佐久間盛重の旗本を崩す', max: 100, limit: 90,
      say: [['松平元康', '旗本を崩せ。大将は奥じゃ', 3.2]],
      foes: [{ name: '佐久間の旗本', from: { x: MARU.x + 32, z: MARU.z - 32 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '丸根の二の曲輪を取った' },
    // 12/08 K823 クラウド：旗本の後、盛重との斬り合いの前に息を整える（act bot が二の曲輪の傷のまま盛重の手に囲まれ242秒で倒れた）
    { kind: 'rest', dur: 8, heal: 0.8, say: [['組頭', '奥に大将の旗じゃ。息を整えて懸かれ', 3]] },
    // K656 K652⑥ 逸話の段（佐久間盛重は丸根砦で討ち死にした（『信長公記』A））。本人が斬る。字・札・ボタンは足さない
    { kind: 'fight', at: { x: -4, z: 4 }, obj: '丸根砦の大将・佐久間盛重と最後の斬り合いをする', title: '丸根砦', sub: '佐久間盛重、討死', max: 100, limit: 100,
      say: [['佐久間盛重', '殿の砦ぞ。一歩も退くな！', 3], ['組頭', '砦の大将を討て。丸根を落とせ！', 3]],
      foes: [{ name: '佐久間盛重', noRout: 9999 /* 12/08 K823：盛重は砦で討死（崩れて逃げず。逃げる名の将を act bot が段の場の外まで追って負けた） */, hunt: true /* 12/08 K823：本人へ懸かる（組が東へ離れ、追った bot が段の場を外れて負け） */, from: { x: -4 + 12, z: 4 + -14 }, list: [busho('佐久間盛重', { mustLive: false, invuln: false, horse: false }), uS(2), uA(8)] }],
      reward: '丸根砦で佐久間盛重と斬り合った' },
    { kind: 'hold', at: { x: MARU.x + 70, z: MARU.z - 60 }, label: '鷲津へ向かう', obj: '鷲津へ向かう道で、丸根から逃れて来た織田の手を受け止める', r: 16, dur: 45, limit: 90,
      say: [['見張り', '丸根から落ちた者が来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '丸根の落ち武者', from: { x: MARU.x + 82, z: MARU.z - 72 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '丸根の落ち武者', from: { x: MARU.x + 56, z: MARU.z - 46 }, list: [uS(2), uA(7)] }] }],
      reward: '鷲津への道を守った' },
    // 12/08 K823 クラウド：落ち武者を受けた後、鷲津へ走る前に息を整える（act bot が傷のまま鷲津の塀の鉄砲に撃たれ倒れた）
    { kind: 'rest', dur: 8, heal: 0.8, say: [['組頭', '傷を縛れ。鷲津まで走るぞ', 3]] },
    { kind: 'move', at: { x: 140, z: -50 }, label: '鷲津へ', obj: '帯を伸ばし、鷲津の朝比奈殿へ加勢に走る', r: 18, max: 110,
      say: [['松平元康', '丸根は落ちた。朝比奈殿が苦戦しておる。鷲津へ走れ', 3.2]] },
    { kind: 'fight', at: { x: 160, z: -62 }, obj: '鷲津砦の城方を討つ', title: '鷲津', sub: '織田秀敏の砦', max: 120, limit: 110,
      say: [['織田秀敏', '殿が来られるまで持ちこたえよ。ここは通すな', 3.2]],
      foes: [{ name: '鷲津の城方', noRout: 9999 /* 12/08 K823：織田秀敏も砦で討死（同じ訳） */, from: { x: WASHI.x + 8, z: WASHI.z - 10 }, list: [busho('織田秀敏', { horse: false }), uS(3), uA(10), uG(2)] }],
      later: [{ t: 30, say: ['朝比奈泰朝', '今じゃ、押せ。門が開くぞ'], foes: [{ name: '鷲津の二の手', from: { x: WASHI.x + 26, z: WASHI.z + 10 }, list: [uS(2), uA(8)] }] }],
      reward: '鷲津砦を落とした' },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    { kind: 'rest', dur: 8, heal: 0.3, say: [['使番', '鷲津は落ちた！　されど善照寺の方から織田の後詰が来まする', 3.2], ['松平元康', '砦を渡すな。後詰を受けよ', 3]] },
    { kind: 'hold', at: { x: 160, z: -62 }, label: '鷲津砦', obj: '鷲津砦で、取り返しに来る織田の後詰を受け止める', r: 16, dur: 70, limit: 115, title: '取り返し', sub: '織田の後詰が砦へ',
      say: [['朝比奈泰朝', '砦の内で受けよ。帯を切らすな', 3]],
      waves: [
        { t: 3, foes: [{ name: '織田の後詰', noRout: 9999 /* 12/08 K823：名のある組頭が崩れて南へ逃げ、追った act bot が鷲津を離れて負けた */, from: { x: 138, z: -92 } /* 12/08 K823：前は持ち場から六十m 先（120,-110）で、迎えに出た act bot が持ち場の外で斬り合い時切れ */, list: [{ type: 'samurai', n: 1, o: { name: '織田の組頭' } }, uS(3), uA(14)] }] },
        { t: 32, say: ['見張り', '弓じゃ！'], foes: [{ name: '織田の弓', from: { x: 188, z: -88 }, list: [uS(1), uB(7), uA(4)] }] }],
      reward: '鷲津砦を守った' },
    { kind: 'move', at: { x: -8, z: 8 }, label: '丸根砦', obj: '帯をたどって丸根砦へ戻る', r: 16, max: 110,
      say: [['松平元康', '丸根へ戻る。大高へ入る支度じゃ', 3]] },
    { kind: 'hold', at: { x: -8, z: 8 }, label: '丸根砦', obj: '丸根砦で、中島の方から打ちかかる佐々・千秋の手を受け止める', r: 16, dur: 60, limit: 105, title: '佐々・千秋', sub: '織田の三百が前へ出た',
      say: [['組頭', '数は少ない。じゃが死ぬ気で来る。固まれ', 3]],
      waves: [{ t: 3, foes: [{ name: '佐々・千秋の手', noRout: 9999 /* 12/08 K823：佐々・千秋は死ぬ気で懸かる（崩れて逃げる佐々を追わせない） */, from: { x: 40, z: -50 }, list: [busho('佐々政次', { mustLive: false, invuln: false }), uS(4), uA(10)] }] }],
      reward: '佐々・千秋の手を退けた' },
  ],
  win: {
    banner: '丸根・鷲津', sub: '二つの砦が落ちた', award: '丸根・鷲津の砦を落とし、大高城の道を開いた',
    say: [['松平元康', '二つの砦は落ちた。これで大高は安泰じゃ', 3.4], ['松平元康', 'わしは大高の城へ入って、兵を休める', 3], /* 12/25 K494：元康は大高城へ入る */ ['使番', '御本隊へ勝報は届けた。……なぜじゃ、桶狭間からは、まだ何の知らせも来ぬ', 3.6], ['組頭', '勝っておるのに、胸がざわつく。気を抜くな', 3.4]],
  },
  setup(rt) {
    const W = rt.world, F = rt.flags;
    for (const P of [sc(MARU), sc(WASHI)]) {
      for (const [dx, dz] of [[-8, 9], [8, 9], [3, -9]]) rt.scene.add(nobori(W, P.x + dx, P.z + dz, 'oda', 6));
    }
    rt.scene.add(jinmaku(W, HON.x * WD, HON.z * WD, 14, 10, 6, { mon: 'imagawa' }));
    for (const [dx, dz] of [[-6, 4], [6, 4]]) rt.scene.add(nobori(W, HON.x * WD + dx, HON.z * WD + dz, 'imagawa', 5));
    F.obi = { a: 1, b: 1, t: 0 };
  },
  update(rt, dt) {
    const F = rt.flags, D = F.dp, O = F.obi;
    if (!O) return;
    const i = D?.on ? D.i : -1;
    // 帯：丸根の麓へ走る間は細る（号令が届くと戻る）。鷲津へ向かう間は朝比奈との帯が細り、着くと戻る
    // 12/08 K823 クラウド：段を足して（K674・K656・休み）番号がずれ、砦の撃ち手が二の曲輪の前に消え・鷲津の撃ち手が鷲津の戦の前に消えていた
    //   （その間は K826 の共通の撃ち手十二人が塀に湧き、act bot が鷲津で撃ち倒された）。今の D.i に合わせ直す：
    //   麓(1)→堀の弓(2)→休(3)→門(4)→休(5)→二の曲輪(6)→休(7)→佐久間(8)→落ち武者(9)→休(10)→鷲津へ(11)→鷲津(12)→休(13)→後詰(14)→丸根へ(15)→佐々・千秋(16)
    if (i === 1) O.a = Math.max(0.28, O.a - dt / 40);
    else if (i >= 2 && i <= 8) O.a = Math.min(1, O.a + dt / 6);
    else if (i >= 9 && i <= 11) O.b = Math.max(0.28, O.b - dt / 40);
    else if (i >= 12) { O.b = Math.min(1, O.b + dt / 6); }
    obiTick(rt, dt);
    // 12/08 K823 クラウド（act bot が門・二の曲輪・鷲津で足軽と塀の鉄砲に囲まれて倒れた）：敵は弱めず本人側で（小田原 t12 と同じ手）。
    //   斬り合い・守りの段に入る時に命を九割まで息を継がせ、深手で囲まれる・撃たれ続ける時は近くの味方の組が本人の脇へ寄る（共通の sideGuard）
    if (D?.on && D.i !== F._k823StepI) { F._k823StepI = D.i; const st = D.steps?.[D.i], u = rt.player.u; if ((st?.kind === 'fight' || st?.kind === 'hold') && u?.alive && u.hp < u.maxHp * 0.9) u.hp = u.maxHp * 0.9; }
    sideGuard(rt, { shot: true, key: '_k823SG', hp: 0.6, nearN: 2, nearR: 4, R: 60, cd: 12 });
    // K826 の塀の裏の城方の撃ち手は、丸根を攻める段〔〜8〕だけ。
    //   落とした砦（丸根・鷲津）の塀の裏から織田の鉄砲が湧いて、守る段の本人を撃たない（砦の塀は城方の組のまま残るため）
    rt.def.noAutoWallGuns = !(i >= 0 && i <= 8);   // 鷲津は鷲津の城方の段に砦の撃ち手七人を据える（下）。K826 の十二人を重ねると、門前の本人が四発で倒れた
    //   落ちた砦の塀に据わったままの K826 の撃ち手は、下の砦の撃ち手と同じく消す（取った砦の上に敵を残さない）
    if (rt.def.noAutoWallGuns) for (const g of rt.army.groups) if (g.k826 && !g._k823gone) { g._k823gone = true; for (const u of g.units) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } }
    // K499 砦の撃ち手（据えに失敗しても戦は進む）：丸根＝堀の弓から佐久間の段まで・鷲津＝鷲津の城方の段
    try {
      if (i >= 2 && i <= 8 && !F.maruShoot) F.maruShoot = fortShooters(rt, sc(MARU), MARUNE_PLAN, 8, () => !D?.on || D.i > 8) || 1;
      if (i === 12 && !F.washiShoot) F.washiShoot = fortShooters(rt, sc(WASHI), WASHIZU_PLAN, 7, () => !D?.on || D.i > 12) || 1;
    } catch (e) { F.maruShoot = F.maruShoot || 1; F.washiShoot = F.washiShoot || (i === 12 ? 1 : 0); }
    // 落ちた砦の撃ち手は消す（P7 の until は城攻めの塀の見回りが回る戦でしか効かないので、ここでも消す）
    for (const [k, last] of [['maruShoot', 8], ['washiShoot', 12]]) {
      const g = F[k];
      if (g && g.units && !g._gone && (!D?.on || D.i > last)) { g._gone = true; for (const u of g.units) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } }
    }
  },
}));
Object.assign(i09_marune.world, {
  height, muddy: 0.2, groundHalf: Math.round(420 * WD), moveLim: Math.round(380 * WD),
  paths: [[[-260, 160], [-150, 110], [-40, 40], [0, 4], [90, -30], [170, -70]].map(([x, z]) => [x * WD, z * WD])],
  treeDensity: (x, z) => 0.8,
  clear: (x, z) => [MARU, WASHI, SPAWN, HON, ASA].some((p) => Math.hypot(x - p.x * WD, z - p.z * WD) < 24),
  trees: 460, tufts: 1800,
});
// 二つの砦を丘の上に建てる（遠景の軽い作り・城の中の暮らしは置かない＝記憶を増やさない）
withCastle(i09_marune, { plan: MARUNE_PLAN, at: { x: MARU.x * WD, z: MARU.z * WD }, lift: 0, team: 1, life: false });
withCastle(i09_marune, { plan: WASHIZU_PLAN, at: { x: WASHI.x * WD, z: WASHI.z * WD }, lift: 0, team: 1, life: false });
// 12/31 K1756-61（長の決め）：自動の遊び手が敵から走って逃げ続け、息が切れたまま討てず、戦が延びて見えた。命が六割より多い間は歩いて間合いを外し、
//   囲まれていても目の前の一人を突く（松川・郡山・鉢形と同じ口。自動の遊び手の手だけ・遊ぶ人・敵・任務は同じ・?k1756wr=0 で前）
if (!/[?&]k1756wr=0(&|$)/.test(globalThis.location?.search || '')) {
  i09_marune.botWalkRetreat = i09_marune.botMobStrike = (b) => b.player.u.hp > b.player.u.maxHp * 0.6;
}
export default i09_marune;
