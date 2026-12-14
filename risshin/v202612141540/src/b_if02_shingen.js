// もしも編 二戦目「信玄、上洛」（元亀四年〔1573〕春・もしも）。軽い型（light_battle.js）。K664・docs/chapter_if.md の頭の 2
//   史実：元亀三年、武田信玄は三方ヶ原で徳川・織田を破って西へ進んだが、病が重くなり、元亀四年四月に没した。武田の上洛は止んだ。
//   もしも：信玄が病に倒れず、美濃へ攻め入る。武田およそ三万が各務原から木曽川を渡り、岐阜を目指す。馬場信春・内藤昌豊は山の手へ回る。
//   自分：織田の足軽（木下秀吉の手・木曽川の渡しの持ち場）。渡し→岐阜の町口→山の手→城の南と退きながら守る。勝ち負けは遊びで決まる。
//   出所：docs/requirements/信玄、上洛（もしも）_15分設計.md（M01〜M10）・布陣図 prototype/tools/fujin_sat_if.py の if02_shingen（新しい場の戦）。
// 作り：この戦の場（木曽川の渡し・各務原・岐阜の町口・金華山の麓）は史実で戦場にならず、元になる戦が無い（fujin_sat_if.py の頭「新しい場の戦は新しく書く」）。
//   軽い型の地形の表（丘と川）で書く。向き：東（+x）が木曽川の向こうの各務原（武田）、西（−x）が岐阜の町と金華山。
//   旅の紙 docs/journey/if02_shingen.md。
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { uView } from './u_view.js';
import { isEn, addEn } from './i18n.js';
import { wideOf, wideCfg } from './field_wide.js';
// 12/09 クラウドせ K834（kaito 12/08「全ての合戦場を広く」）：共通の倍（?k824=0 で前）。x,z を持つ座標は wideCfg が掛け、丘・川・道・林の半径・木の空き・遠景・横の合戦・地面と動ける広さはここで通す
const WK = wideOf('if02_shingen');
const wp = (a) => a.map(([x, z]) => [x * WK, z * WK]);

const ODA = { flag: 'oda', armor: 0x2c2c30 };
// 12/08 クラウドす（Opus・K781「見渡した左右にも布陣図どおりの軍勢が見え、戦っている事」）：段の寄せだけで、左右が静かだった。
//   if11・if12・if13 と同じ形の軽い大軍の合戦（world.addClash・寄れば本物に替わる・波で押す）を、本人の段の場から九十m より遠くに置く。
//   ① 渡しの南の下手：池田恒興の手×下手を押し渡る穴山・小山田の手（布陣図 fujin_sat_if.py の木曽川の渡しの南の並び）
//   ② 北の尾根の向こう：山の手の報の後（段 8〜）、岩村から来た秋山虎繁の手×柴田勝家の手（布陣図の「岩村から」）
//   ?k781if02=0 で前のまま
const K781IF02 = typeof location === 'undefined' || !/[?&]k781if02=0(&|$)/.test(location.search);
const sideClash = (rt, o, A, B) => {
  try {
    const c = rt.world.addClash?.({ rt, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz),
      gap0: 26, noRout: true, surge: { k: 'B', every: 45, count: 160, flank: 0.3 }, ...o,
      A: { team: 0, faction: A.flag, ...A }, B: { team: 1, faction: B.flag, ...B } });
    c?.go?.();
    return c;
  } catch (e) { console.warn('sideClash', e); return null; }
};
const TAKEDA = { flag: 'takeda', armor: 0x502b24 };
const SPAWN = { x: -16, z: 24 };          // 渡しの西の木下の手の陣
const WATASHI = { x: 16, z: 12 };         // 木曽川の渡しの西の岸（川は x≈40）
const KISHI = { x: 26, z: 4 };            // 渡しの岸の際（押し返す所）
const MACHI = { x: -72, z: 30 };          // 岐阜の町口（柵と家並み）
const YAMA = { x: -92, z: -92 };          // 山の手の道（金華山の東の麓）
const SHIRO = { x: -132, z: -40 };        // 岐阜城の南の城下の持ち場

const OBJ = [
  '木曽川の渡しへ移り、持ち場に付け',
  '渡しで武田の物見を退けよ',
  '木曽川の渡しで、渡河の先手を止めよ',
  '森長可の手と並び、渡しの寄せ手を押し返せ',
  '殿に加わり、岐阜の町口へ退け',
  '岐阜の町口を、柵と家並みを楯に守れ',
  '山の手へ走れ：馬場・内藤が後ろへ回った',
  '山の手の道で、回り込む馬場・内藤の手を止めよ',
  '岐阜城の南の城下へ移れ',
  '城下の持ち場を守り抜け',
];

if (isEn()) addEn([
  ['信玄、上洛', 'Shingen Marches on Kyoto'], ['美濃国 木曽川・岐阜（もしも）', 'Kiso River & Gifu, Mino (What if)'],
  ['元亀四年（1573）春　朝靄　美濃国 木曽川の渡し（もしも）', 'Genki 4 (1573), spring. Morning haze. Kiso River ford, Mino (What if)'],
  ['織田の軍', 'Oda army'], ['武田信玄の軍', 'Takeda Shingen\'s army'],
  ...OBJ.map((t, i) => [t, ['Move to the Kiso River ford and take your post', 'Drive off the Takeda scouts at the ford', 'Stop the vanguard crossing at the Kiso ford', 'Push back the attackers at the ford beside Mori Nagayoshi', 'Join the rearguard and fall back to the Gifu town gate', 'Hold the Gifu town gate behind the fence and houses', 'Run to the hill road: Baba and Naito have come around behind', 'Stop Baba\'s and Naito\'s flanking men on the hill road', 'Move to the castle town south of Gifu Castle', 'Hold your post in the castle town to the end'][i]]),
]);

export const if02_shingen = lightBattle(wideCfg(WK, {
  id: 'if02_shingen',
  setup(rt) { uView(rt, [[-190 * WK, -40 * WK, 'oda', Math.PI / 2, 160]], [[190 * WK, 10 * WK, 'takeda'], [200 * WK, 60 * WK, 'takeda']]); },   // 西に岐阜の城と織田の後詰・東の各務原に諏訪法性の旗の本隊の遠景
  date: '元亀四年（1573）春　朝靄　美濃国 木曽川の渡し（もしも）',
  intro: '史実では、信玄は病に倒れ、西へは来なかった。もしも倒れなかったら。春の朝、木曽川の向こうに武田の旗が並ぶ。',
  history: '史実では、元亀三年（1572）に武田信玄は三方ヶ原で徳川・織田を破って西へ進んだが、病が重くなり、元亀四年（1573）四月に没した。もしも信玄が病に倒れず、美濃へ攻め入っていたら。武田は木曽川を渡って岐阜を目指し、馬場信春・内藤昌豊は山の手へ回る。勝ち負けは遊びで決まる。',
  sides: { a: { name: '織田の軍', mon: 'oda', faction: 'oda' }, b: { name: '武田信玄の軍', mon: 'takeda', faction: 'takeda' } },
  force: { a: 20000, b: 30000, la: 0.2, lb: 0.25 },
  allyLook: ODA, foeLook: TAKEDA,
  thick: false,   // 型の厚み（三の手・新手）は +z から湧く。この戦の武田は東（+x）から来るので、波は段ごとに書く
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.4,
  restHp: 0.8,
  stepLimit: 110,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI / 2 },   // 東（木曽川）を向く
  world: {
    seed: 1573, time: 'morning', fogFar: 440, sky: { marchMist: 90, marchMistFar: 70 },
    // 金華山（北西）・各務原の台（東）・山の手の尾根（北）
    hills: [[-175, -125, 70, 34], [-120, -150, 50, 18], [-60, -150, 50, 12], [200, 40, 90, 8]].map(([x, z, rr, h]) => [x * WK, z * WK, rr * WK, h]),
    river: wp([[46, -220], [40, -100], [40, 0], [44, 100], [52, 220]]), riverW: 22, riverDepth: 0.6,
    paths: [{ pts: wp([[WATASHI.x, WATASHI.z], [SPAWN.x, SPAWN.z], [MACHI.x, MACHI.z], [-100, -10], [SHIRO.x, SHIRO.z]]), w: 3 }, { pts: wp([[MACHI.x, MACHI.z], [-80, -40], [YAMA.x, YAMA.z]]), w: 2.4 }],
    groves: [{ x: -170, z: -120, r: 40, n: 40, kind: 'sugi' }, { x: -60, z: -140, r: 26, n: 24 }, { x: 120, z: -120, r: 26, n: 22 }].map((g) => ({ ...g, r: g.r * WK })),   // x,z は wideCfg が掛ける
    clearAt: [[MACHI.x * WK, MACHI.z * WK, 22], [SHIRO.x * WK, SHIRO.z * WK, 22]],
    trees: 380, tufts: 2000,
    ...(WK > 1 ? { groundHalf: Math.round(180 * WK), moveLim: Math.round(162 * WK) } : {}),
  },
  sayu: {
    first: /山県|武田の物見|武田の先手|武田の騎馬|馬場|内藤/,
    still: (name) => /武田信玄|諏訪法性|織田信忠/.test(name),
  },
  allies: [
    { name: '木下秀吉の手', at: { x: SPAWN.x + 10, z: SPAWN.z - 10 }, list: [busho('木下秀吉'), uS(3), uA(12)] },
    { name: '河尻秀隆の手', at: { x: SPAWN.x + 14, z: SPAWN.z + 16 }, list: [busho('河尻秀隆'), uS(2), uA(12)] },
    { name: '森長可の手', at: { x: WATASHI.x - 6, z: WATASHI.z + 40 }, list: [busho('森長可'), uS(3), uA(12)] },
    { name: '渡しの鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 4 }, list: [uS(1), uG(8)] },
    { name: '氏家直元・稲葉一鉄の手', at: { x: YAMA.x + 10, z: YAMA.z - 16 }, stay: true, list: [busho('稲葉一鉄'), uS(3), uA(12)] },
    { name: '織田信忠の旗本', at: { x: SHIRO.x - 16, z: SHIRO.z - 10 }, fixed: true, stay: true, list: [busho('織田信忠'), uS(4), uA(10)] },
  ],
  steps: [
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('木曽川の渡し', '春の朝靄の向こう、各務原に武田の旗が並ぶ')), dur: 12, heal: 0, say: [
      ['木下秀吉', '信玄が来おった。病で倒れたと聞いたが、嘘であったか', 3.4],
      ['組頭', '川の音しか聞こえぬ。……あの旗の数を見よ', 3.2]] },
    // M01
    { kind: 'move', at: WATASHI, label: '木曽川の渡し', obj: OBJ[0], r: 12, max: 70,
      say: [['組頭', '渡しの岸へ。浅瀬を見張れ', 3]] },
    // M02
    { kind: 'fight', at: WATASHI, obj: OBJ[1], title: '物見', sub: '浅瀬に武田の物見が出る',
      say: [['見張り', '浅瀬に人影！　武田の物見じゃ！', 3.2]],
      foes: [{ name: '武田の物見', from: { x: WATASHI.x + 10, z: WATASHI.z + 6 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の物見の組頭' } }, uS(2), uA(10)] }],
      later: [{ t: 40, say: ['見張り', '物見の後ろから、もう一手渡ってくる！'], foes: [{ name: '武田の物見の二の手', from: { x: WATASHI.x + 14, z: WATASHI.z - 10 }, list: [uS(2), uA(10)] }] }],
      reward: '渡しで武田の物見を退けた' },
    // M03 本戦第一の山場
    { kind: 'hold', at: WATASHI, label: '渡し', obj: OBJ[2], r: 16, dur: 80, title: '渡河', sub: '山県昌景の先手が、旗と水しぶきで川面を埋める',
      say: [['木下秀吉', '川の中で止めよ。岸へ上げたら終わりじゃ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '赤備えじゃ！　山県の手が川へ入る！'], foes: [{ name: '山県昌景の先手', from: { x: WATASHI.x + 34, z: WATASHI.z - 6 }, list: [{ type: 'samurai', n: 1, o: { name: '山県の侍大将' } }, uS(3), uA(14)] }] },
        { t: 34, say: ['組頭', '下手からも渡ってくる！'], foes: [{ name: '武田の先手の二の手', from: { x: WATASHI.x + 34, z: WATASHI.z + 26 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の二の手の組頭' } }, uS(3), uA(12)] }] },
        { t: 58, say: ['鉄砲頭', '対岸から鉄砲！　伏せよ！'], foes: [{ name: '武田の鉄砲', from: { x: WATASHI.x + 30, z: WATASHI.z - 24 }, list: [uS(1), uA(6), uG(5)] }] }],
      reward: '渡しで武田の先手を止めた' },
    // M04
    { kind: 'fight', at: KISHI, obj: OBJ[3], title: '押し返し', sub: '武田の本隊が渡り始め、渡しの一部が取られる',
      say: [['森長可', '鬼武蔵が来たぞ！　押し返せ！', 3], ['組頭', '森様の手と並べ。岸の際まで押せ', 3]],
      foes: [{ name: '武田勝頼の手', from: { x: KISHI.x + 8, z: KISHI.z - 4 }, list: [{ type: 'samurai', n: 1, o: { name: '勝頼の手の組頭' } }, uS(3), uA(16)] }],
      later: [{ t: 40, say: ['見張り', '次の手が渡ってくる！　穴山の手じゃ！'], foes: [{ name: '穴山信君の手', from: { x: KISHI.x + 14, z: KISHI.z + 16 }, list: [uS(3), uA(12)] }] }],
      reward: '渡しの寄せ手を押し返した' },
    { kind: 'rest', dur: 6, heal: 0.35, say: [['使番', '渡しはもう持たぬ！　岐阜の町口へ退いて守れとの下知！', 3.4]] },
    // M05 町口への退き（殿）
    { kind: 'move', at: MACHI, label: '岐阜の町口', obj: OBJ[4], r: 14, max: 100,
      say: [['組頭', '振り返るな。だが置いて行かれるな！', 3.2], ['町人', '武田が来る！　逃げよ、逃げよ！', 3]],
      ambush: { foes: [{ name: '追いすがる武田の足軽', noMap: true, from: { x: MACHI.x + 40, z: MACHI.z + 10 }, list: [uS(1), uA(8)] }] } },
    // M06
    { kind: 'hold', at: MACHI, label: '岐阜の町口', obj: OBJ[5], r: 16, dur: 80, title: '町口', sub: '家並みの間に、武田の騎馬が迫る',
      say: [['木下秀吉', 'ここを抜かれれば町が焼ける。家並みを楯にせよ', 3.4]],
      waves: [
        { t: 4, say: ['見張り', '武田の騎馬じゃ！　町へ入る！'], foes: [{ name: '武田の騎馬', from: { x: MACHI.x + 34, z: MACHI.z - 8 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の騎馬の組頭' } }, uS(4), uA(8)] }] },
        { t: 38, say: ['組頭', '家の陰から槍が来る！'], foes: [{ name: '小山田信茂の手', from: { x: MACHI.x + 30, z: MACHI.z + 24 }, list: [uS(3), uA(14)] }] },
        { t: 62, say: ['見張り', '町の東の口から、また騎馬！'], foes: [{ name: '武田の騎馬の二の手', from: { x: MACHI.x + 34, z: MACHI.z - 20 }, list: [uS(3), uA(10)] }] }],
      reward: '岐阜の町口を守った' },
    // M07 山の手の報（E-02）
    { kind: 'move', at: YAMA, label: '山の手の道', obj: OBJ[6], r: 14, max: 100,
      say: [['使番', '山の手に武田！　馬場と内藤が後ろへ回りましたぞ！', 3.4], ['組頭', '後ろじゃと……走れ！', 3]] },
    // M08 山の手の防ぎ（E-03 秋山の別働の報）
    { kind: 'hold', at: YAMA, label: '山の手の道', obj: OBJ[7], r: 16, dur: 80, title: '山の手', sub: '稲葉一鉄・氏家直元の手と、山際の細い道で',
      say: [['稲葉一鉄', '道が細い。ここなら数は役に立たぬ。止めよ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '馬場信春の手じゃ！'], foes: [{ name: '馬場信春の手', from: { x: YAMA.x + 34, z: YAMA.z - 20 }, list: [{ type: 'samurai', n: 1, o: { name: '馬場の侍大将' } }, uS(3), uA(14)] }] },
        { t: 36, say: ['使番', '岩村から秋山虎繁の手も来るとの報せ！　内藤の手が続く！'], foes: [{ name: '内藤昌豊の手', from: { x: YAMA.x - 20, z: YAMA.z - 34 }, list: [{ type: 'samurai', n: 1, o: { name: '内藤の手の組頭' } }, uS(3), uA(14)] }] },
        { t: 60, say: ['組頭', '尾根から弓じゃ！　身を低くせよ！'], foes: [{ name: '内藤の弓', from: { x: YAMA.x + 10, z: YAMA.z - 36 }, list: [uS(2), uA(6), uB(4)] }] }],
      reward: '山の手で馬場・内藤の手を止めた' },
    { kind: 'rest', dur: 6, heal: 0.35, say: [['組頭', '山の手は止めた。城の南へ戻れ。最後の持ち場じゃ', 3.2]] },
    // M09
    { kind: 'move', at: SHIRO, label: '岐阜城の南の城下', obj: OBJ[8], r: 14, max: 90,
      say: [['織田信忠', '城下を焼かせるな。日が落ちるまで持て', 3.2]] },
    // M10
    { kind: 'hold', at: SHIRO, label: '城下の持ち場', obj: OBJ[9], r: 16, dur: 70, title: '城下', sub: '金華山の影が伸びる。武田の最後の寄せ',
      say: [['組頭', '最後じゃ。ここを抜かせなければ、武田は川を越えられぬ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '武田の寄せが城下へ！'], foes: [{ name: '武田の城下への寄せ', from: { x: SHIRO.x + 36, z: SHIRO.z + 10 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の侍大将' } }, uS(3), uA(14)] }] },
        { t: 36, say: ['組頭', 'もう一手！　踏ん張れ！'], foes: [{ name: '武田の後の手', from: { x: SHIRO.x + 30, z: SHIRO.z - 24 }, list: [uS(3), uA(12), uB(3)] }] }],
      reward: '城下の持ち場を守り抜いた' },
  ],
  win: {
    banner: '岐阜城下', sub: '武田は木曽川の向こうへ引き始めた。岐阜城は持ちこたえた', award: '信玄の寄せから岐阜を守った',
    say: [['見張り', '諏訪法性の旗が、川の向こうへ退いてゆく……', 3.2],
      ['木下秀吉', '上洛はまだ止まってはおらぬ。だが今日は、岐阜を守った', 3.4]],
  },
}));
// K780 の終の逆寄せ（取って返す新手）は、武田の来る東（+x）の四十m 先から立てる（遠くに立つと本人へ来るまで長く待った・if01 と同じ手）
// K781：南の下手（池田の手×穴山・小山田の渡河）は始めから、北の尾根の向こう（柴田の手×秋山虎繁）は山の手の報の後に
{ const s0 = if02_shingen.setup; if02_shingen.setup = function (rt) {
  s0.call(this, rt);
  if (K781IF02) sideClash(rt, { x: 26 * WK, z: 124 * WK, facing: Math.PI / 2, w: 56, seed: 201 }, { ...ODA, count: 520, guns: true }, { ...TAKEDA, count: 720 });
}; }
{ const u0 = if02_shingen.update; if02_shingen.update = function (rt, dt) {
  u0?.call(this, rt, dt);
  const F = rt.flags, n = F.step || 0;
  if (K781IF02 && !F.if02Kita && n >= 8) { F.if02Kita = true; sideClash(rt, { x: -10 * WK, z: -190 * WK, facing: Math.PI, w: 52, seed: 202 }, { ...ODA, count: 480, bows: true }, { ...TAKEDA, count: 640 }); }
}; }
if02_shingen.k780WavePlace = (rt, p) => ({ x: p.x + 40 * WK, z: p.z + 6 * WK });
export default if02_shingen;
