// もしも編 四戦目「桶狭間、義元の生還」（永禄三年〔1560〕五月下旬・夜・もしも）。軽い型（light_battle.js）。K664・K781・docs/chapter_if.md の頭の 4
//   史実：永禄三年五月十九日、信長は桶狭間で今川義元を討ち取った。
//   もしも：義元が豪雨の中で討たれずに逃れ、敗れた兵を集め直しておよそ一万五千で清洲へ寄せる（布陣図）。信長はおよそ三千で籠城し、夜に打って出て義元の本陣の旗を目指す。
//   自分：柴田勝家の手（清洲城の大手門）に付けられた槍の足軽。義元の最期は作中で決めない（勝ち＝本陣の旗を倒し、今川の退きを見届ける）。
//   出所：docs/requirements/桶狭間、義元の生還（もしも）_15分設計.md（布陣図 p-05・任務 M01〜M10）・prototype/tools/fujin_sat_if.py の if04_okehazama。
// 作り：清洲城と五条川は史実で戦場にならず、元になる戦が無い（fujin_sat_if.py の頭「新しい場の戦は新しく書く」・if02 と同じ）。
//   軽い型の地形の表（丘と川）で書き、城の門・塀・町・柵・篝火は props の部品（作った物の使い回し）で建てる。
//   向き：西（−x）が清洲城と町、x≈30 を南北に五条川、東（+x）の川向こうに今川の陣、いちばん奥（x≈125）に義元の本陣。
//   旅の紙 docs/journey/if04_okehazama.md。12/08 クラウドせ
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { yaguramon, dobei, palisade, village, kagaribiShared, nobori } from './props.js';
import { flagTexture } from './textures.js';
import { isEn, addEn } from './i18n.js';
import { wideOf, wideCfg } from './field_wide.js';
// 12/09 クラウドす K834（kaito 12/08「全ての合戦場を広く」）：if02 と同じ型。x,z を持つ座標は wideCfg が掛け、丘・川・道・林の半径・木の空き・城と柵の建て・遠景・横の合戦・地面と動ける広さはここで通す（?k824=0 で前）
const WK = wideOf('if04_okehazama');
const wp = (a) => a.map(([x, z]) => [x * WK, z * WK]);
const P = (o) => ({ x: o.x * WK, z: o.z * WK });

const ODA = { flag: 'oda', armor: 0x2c2c30 };
const IMAGAWA = { flag: 'imagawa', armor: 0x302e2a };
// K781「見渡した左右にも布陣図どおりの軍勢が見え、戦っている事」：if02・if11 と同じ軽い大軍の合戦（寄れば本物に替わる）を、段の場から九十m より遠くに置く。?k781if04=0 で前
const K781IF04 = typeof location === 'undefined' || !/[?&]k781if04=0(&|$)/.test(location.search);
const sideClash = (rt, o, A, B) => {
  try {
    const c = rt.world.addClash?.({ rt, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz),
      gap0: 26, noRout: true, surge: { k: 'B', every: 45, count: 160, flank: 0.3 }, ...o,
      A: { team: 0, faction: A.flag, ...A }, B: { team: 1, faction: B.flag, ...B } });
    c?.go?.();
    return c;
  } catch (e) { console.warn('if04 sideClash', e); return null; }
};
const OTE = { x: -100, z: 0 };            // 清洲城の大手門（東向き）
const SPAWN = { x: -112, z: 4 };          // 大手門の内
const SAKU = { x: 8, z: 0 };              // 五条川の西の岸の柵（橋の口）
const KAWA = { x: 8, z: -34 };            // 川沿いの鉄砲の持ち場（柵の北）
const MICHI = { x: 58, z: -24 };          // 川向こうの夜道（朝比奈の手と鉢合わせ）
const KIBA = { x: 84, z: -44 };          // 葛山の騎馬が回り込む所
const HONJIN = { x: 116, z: -36 };        // 義元の本陣の外の囲い（瀬名の手）
const HATA = { x: 128, z: -42 };          // 本陣の旗の前

const OBJ = [
  '大手門の持ち場を守れ',
  '五条川の柵へ出よ',
  '柵へかかる岡部の先手を払え',
  '川沿いの撃ち合いを、鉄砲の脇で支えよ',
  '渡ってくる松平の手を押し止めよ',
  '大手門へ戻り、信長に続け',
  '夜道の朝比奈の手を払い、本陣へ迫れ',
  '回り込む葛山の騎馬を、槍を揃えて止めよ',
  '瀬名の守りを破り、本陣の旗へ迫れ',
  '夜明けまで旗の前を守り、今川の退きを見届けよ',
];
if (isEn()) addEn([
  ['桶狭間、義元の生還', 'Okehazama: Yoshimoto Survives'], ['尾張国 清洲（もしも）', 'Kiyosu, Owari (What if)'],
  ['永禄三年（1560）五月下旬　夜　尾張国 清洲城（もしも）', 'Eiroku 3 (1560), late 5th month. Night. Kiyosu Castle, Owari (What if)'],
  ['織田の籠城の手', 'Oda garrison'], ['今川義元の軍', 'Imagawa Yoshimoto\'s army'],
  ...OBJ.map((t, i) => [t, ['Hold your post at the main gate', 'Go out to the fence on the Gojo River', 'Drive off Okabe\'s vanguard at the fence', 'Guard the gunners in the firefight along the river', 'Hold back the Matsudaira troops crossing the river',
    'Return to the main gate and follow Nobunaga', 'Clear Asahina\'s troops on the night road and close on the camp', 'Stop Kazurayama\'s riders with a wall of spears', 'Break Sena\'s guard and reach the camp banner', 'Hold before the banner until dawn and watch the Imagawa withdraw'][i]]),
  ['討ったはずの敵', 'The enemy we thought was dead'], ['桶狭間で逃した義元が、兵を集めて清洲へ来る', 'Yoshimoto escaped Okehazama and comes to Kiyosu with a new army'],
  ['大手門が開く', 'The main gate opens'], ['三千で、一万五千の夜営へ打って出る', 'Three thousand ride out against fifteen thousand in the night'],
  ['夜明け', 'Dawn'], ['本陣の旗が倒れ、今川の大軍が川沿いに退いていく', 'The camp banner falls and the Imagawa host withdraws along the river'],
]);

export const if04_okehazama = lightBattle(wideCfg(WK, {
  id: 'if04_okehazama',
  date: '永禄三年（1560）五月下旬　夜　尾張国 清洲城（もしも）',
  intro: '桶狭間で今川義元を討ち取った――はずだった。数日後の夜、清洲に報せが届く。義元は生きていた。',
  history: '史実では、永禄三年（1560）五月十九日、信長は桶狭間で今川義元を討ち取った。もしも義元が豪雨の中を逃れていたら。義元は散った兵を集め直して清洲へ寄せ、信長は城に籠もって夜に打って出る。勝ち負けは遊びで決まる。',
  sides: { a: { name: '織田の籠城の手', mon: 'oda', faction: 'oda' }, b: { name: '今川義元の軍', mon: 'imagawa', faction: 'imagawa' } },
  force: { a: 3000, b: 15000 },   // 布陣図 p-05：織田方 およそ3,000（籠城）／今川方 立て直した およそ15,000
  allyLook: ODA, foeLook: IMAGAWA,
  thick: false,   // 型の厚み（三の手・新手）は +z から湧く。この戦の今川は東（+x）から来るので、波は段ごとに書く（if02 と同じ）
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.4,
  restHp: 0.8,
  stepLimit: 110,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI / 2 },   // 東（大手門・五条川）を向く
  world: {
    seed: 1560, time: 'night', fogFar: 380,
    // 清洲城の北の微高地・川向こうの今川の陣の台・本陣の小高い所（尾張の平野なので低く）
    hills: [[-150, -90, 60, 4], [128, -42, 40, 5], [210, 60, 80, 5], [-40, 160, 70, 3]].map(([x, z, rr, h]) => [x * WK, z * WK, rr * WK, h]),
    river: wp([[34, -240], [30, -100], [28, 0], [32, 100], [38, 240]]), riverW: 14, riverDepth: 0.35,   // 浅い川（膝まで）。深いと渡る間に遅れ、打って出た後の段に着けなかった（act bot 12/09）
    paths: [{ pts: wp([[-150, 2], [OTE.x, OTE.z], [-40, 4], [SAKU.x, SAKU.z], [50, -6], [MICHI.x, MICHI.z], [KIBA.x, KIBA.z], [HONJIN.x, HONJIN.z], [HATA.x + 30, HATA.z]]), w: 3 },
      { pts: wp([[-60, 4], [-62, 60]]), w: 2.4 }],
    groves: [{ x: -170, z: -120, r: 30, n: 26, kind: 'sugi' }, { x: 110, z: 40, r: 26, n: 22 }, { x: 70, z: -110, r: 24, n: 20 }].map((g) => ({ ...g, r: g.r * WK, n: Math.round(g.n * WK) })),   // x,z は wideCfg が掛ける
    clearAt: [[OTE.x, OTE.z, 16], [SAKU.x, SAKU.z, 18], [HONJIN.x, HONJIN.z, 22], [-62, 46, 26]].map(([x, z, rr]) => [x * WK, z * WK, rr]),
    trees: Math.round(320 * WK * WK), tufts: Math.round(1800 * WK * WK),   // 林の濃さは前のまま（面積の分だけ増す）
    ...(WK > 1 ? { groundHalf: Math.round(180 * WK), moveLim: Math.round(162 * WK) } : {}),
  },
  sayu: {
    first: /岡部|朝比奈|松平|葛山|瀬名|今川の物見/,
    still: (name) => /今川義元|義元の旗本|織田信長/.test(name),
  },
  allies: [
    { name: '柴田勝家の手', at: { x: SPAWN.x + 10, z: SPAWN.z - 8 }, list: [busho('柴田勝家'), uS(3), uA(12)] },
    { name: '前田利家・佐々成政の手', at: { x: SAKU.x - 12, z: SAKU.z + 14 }, stay: true, list: [busho('前田利家'), busho('佐々成政'), uS(2), uA(12)] },
    { name: '清洲の鉄砲衆', at: { x: KAWA.x - 10, z: KAWA.z }, stay: true, list: [uS(1), uG(8)] },
    { name: '清洲の弓', at: { x: SAKU.x - 14, z: SAKU.z - 12 }, stay: true, list: [uS(1), uB(6)] },
    { name: '簗田政綱・毛利良勝の城の守り', at: { x: OTE.x - 10, z: OTE.z + 10 }, fixed: true, stay: true, list: [busho('簗田政綱'), busho('毛利良勝'), uS(2), uA(8)] },
  ],
  steps: [
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('討ったはずの敵', '桶狭間で逃した義元が、兵を集めて清洲へ来る')), dur: 12, heal: 0, say: [
      ['使番', '申し上げる！　今川義元、生きておりまする！　兵を集め直し、清洲へ向かっておる！', 3.6],
      ['足軽', '桶狭間で討ったはずでは……', 2.8],
      ['柴田勝家', 'うろたえるな。来るなら、もう一度討つまでよ', 3.2]] },
    // M01
    { kind: 'hold', at: OTE, label: '大手門', obj: OBJ[0], r: 14, dur: 45, limit: 80, title: '籠城', sub: '城下の灯りが消える。闇の向こうで鎧の音',
      say: [['柴田勝家', '槍を立てよ。門の前を一歩も通すな', 3], ['簗田政綱', '町の者は城の内へ。急げ', 3]],
      waves: [{ t: 10, say: ['見張り', '町の東に人影！　今川の物見じゃ！'], foes: [{ name: '今川の物見', from: { x: OTE.x + 40, z: OTE.z + 14 }, list: [uS(1), uA(8)] }] },
        { t: 30, say: ['組頭', 'もう一手、町の裏から！'], foes: [{ name: '今川の物見の二の手', from: { x: OTE.x + 36, z: OTE.z - 20 }, list: [uS(1), uA(6)] }] }],
      reward: '大手門の持ち場を守った' },
    // M02
    { kind: 'move', at: SAKU, label: '五条川の柵', obj: OBJ[1], r: 12, max: 80,
      say: [['柴田勝家', '前田・佐々の手と柵へ付け。川で止める', 3.2], ['組頭', '川向こうを見よ。松明の列が切れぬ', 3]] },
    // M03
    { kind: 'fight', at: SAKU, obj: OBJ[2], title: '柵際', sub: '岡部元信の先手が川を渡り、柵へ手をかける', limit: 100,
      say: [['見張り', '岡部の旗！　川へ入った！', 3], ['前田利家', '柵に取り付かせるな！　突き落とせ！', 3]],
      foes: [{ name: '岡部元信の先手', from: { x: SAKU.x + 34, z: SAKU.z + 6 }, list: [{ type: 'samurai', n: 1, o: { name: '岡部の侍大将' } }, uS(3), uA(14)] },
        { name: '岡部の弓', from: { x: SAKU.x + 40, z: SAKU.z - 10 }, list: [uS(1), uB(5)] }],
      later: [{ t: 40, say: ['組頭', '二の手が渡ってくる！'], foes: [{ name: '岡部の二の手', from: { x: SAKU.x + 36, z: SAKU.z + 22 }, list: [uS(2), uA(12)] }] }],
      reward: '柵へかかる岡部の先手を払った' },
    // M04
    { kind: 'hold', at: KAWA, label: '川沿いの鉄砲', obj: OBJ[3], r: 16, dur: 70, limit: 100, title: '撃ち合い', sub: '川向こうで鉄砲の火が闇を裂く',
      say: [['鉄砲頭', '撃つ間を守ってくれ。寄られたら終わりじゃ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '鉄砲の脇へ、川を渡って槍が来る！'], foes: [{ name: '今川の槍の手', from: { x: KAWA.x + 34, z: KAWA.z - 10 }, list: [uS(3), uA(14)] }] },
        { t: 30, say: ['組頭', '対岸から撃ってくる！　身を低くせよ！'], foes: [{ name: '今川の鉄砲', from: { x: KAWA.x + 36, z: KAWA.z + 8 }, list: [uS(1), uA(6), uG(5)] }] },
        { t: 50, say: ['見張り', '上手からもう一手！'], foes: [{ name: '今川の上手の手', from: { x: KAWA.x + 30, z: KAWA.z - 30 }, list: [uS(2), uA(12)] }] }],
      reward: '川沿いの撃ち合いを支えた' },
    // M05
    { kind: 'fight', at: SAKU, obj: OBJ[4], title: '三河の衆', sub: '松平元康の手が、乱れず川を渡ってくる', limit: 100,
      say: [['見張り', '葵の……いや、三河の松平の手じゃ！', 3], ['前田利家', 'あの若い衆は手強いぞ。崩れるな', 3]],
      foes: [{ name: '松平元康の手', from: { x: SAKU.x + 36, z: SAKU.z - 4 }, list: [{ type: 'samurai', n: 1, o: { name: '松平の侍大将' } }, uS(3), uA(16)] }],
      later: [{ t: 40, say: ['組頭', '松平の二の手！　列を崩さず来る！'], foes: [{ name: '松平の二の手', from: { x: SAKU.x + 34, z: SAKU.z + 16 }, list: [uS(2), uA(12)] }] }],
      reward: '渡ってくる松平の手を押し止めた' },
    { kind: 'rest', dur: 8, heal: 0.35, banner: ['大手門が開く', '三千で、一万五千の夜営へ打って出る'], say: [
      ['使番', '殿の下知！　これより打って出る。柴田の手は大手門へ戻れ！', 3.4],
      ['柴田勝家', '城の守りは池田と簗田に任せる。行くぞ', 3.2]] },
    // M06
    { kind: 'move', at: { x: OTE.x + 10, z: OTE.z }, label: '大手門', obj: OBJ[5], r: 14, max: 90,
      say: [['組頭', '門が開くぞ。声を立てるな', 3], ['織田信長', '狙うは義元の本陣の旗、ただ一つ', 3.2]] },
    // M07
    { kind: 'fight', at: MICHI, obj: OBJ[6], title: '夜道', sub: '闇の中で朝比奈泰朝の手と鉢合わせる', limit: 150,
      say: [['見張り', '前に人影！　朝比奈の旗じゃ！', 3], ['柴田勝家', '脇を払って抜けよ。止まるな', 3]],
      foes: [{ name: '朝比奈泰朝の手', from: { x: MICHI.x + 16, z: MICHI.z + 18 }, list: [{ type: 'samurai', n: 1, o: { name: '朝比奈の侍大将' } }, uS(3), uA(14)] },
        { name: '朝比奈の弓', from: { x: MICHI.x + 24, z: MICHI.z - 8 }, list: [uS(1), uB(5)] }],
      later: [{ t: 40, say: ['組頭', '闇から次の槍が出る！'], foes: [{ name: '今川の夜番の手', from: { x: MICHI.x + 20, z: MICHI.z - 22 }, list: [uS(2), uA(12)] }] }],
      reward: '夜道の朝比奈の手を払った' },
    // M08
    { kind: 'hold', at: KIBA, label: '槍衾', obj: OBJ[7], r: 18, dur: 60, title: '騎馬', sub: '地響き。葛山氏元の騎馬が横へ回る', limit: 150,
      say: [['柴田勝家', '槍を揃えよ！　馬の胸を突け！', 3]],
      waves: [
        { t: 4, say: ['見張り', '騎馬じゃ！　右から来る！'], foes: [{ name: '葛山氏元の騎馬', from: { x: KIBA.x + 10, z: KIBA.z - 40 }, list: [{ type: 'samurai', n: 1, o: { name: '葛山の騎馬の組頭', horse: true } }, uS(4), uA(8)] }] },
        { t: 32, say: ['組頭', '騎馬の二の手！'], foes: [{ name: '葛山の二の手', from: { x: KIBA.x + 30, z: KIBA.z - 30 }, list: [uS(3), uA(10)] }] }],
      reward: '回り込む騎馬を止めた。闇の向こうに本陣の旗が見える' },
    // M09
    { kind: 'fight', at: HONJIN, obj: OBJ[8], title: '本陣', sub: '瀬名氏俊の守る囲いの向こうに、義元の旗', limit: 150,
      say: [['見張り', '本陣の旗じゃ！　赤鳥の旗！', 3], ['織田信長', 'かかれ！　旗を倒せ！', 3]],
      foes: [{ name: '瀬名氏俊の手', from: { x: HONJIN.x + 10, z: HONJIN.z - 6 }, list: [{ type: 'samurai', n: 1, o: { name: '瀬名の侍大将' } }, uS(3), uA(16)] },
        { name: '義元の旗本', from: { x: HATA.x + 12, z: HATA.z - 4 }, list: [uS(3), uA(8)] }],
      later: [{ t: 40, say: ['組頭', '後ろから関口・天野の手が寄せる！'], foes: [{ name: '関口氏純・天野景泰の手', from: { x: HONJIN.x + 30, z: HONJIN.z + 24 }, list: [uS(2), uA(12)] }] }],
      reward: '本陣の守りを破った' },
    // M10
    { kind: 'hold', at: HATA, label: '倒れた旗', obj: OBJ[9], r: 18, dur: 60, limit: 150, title: '夜明け', sub: '本陣の旗が倒れた。空が白み始める',
      say: [['柴田勝家', '義元はまた逃げたか……。ここを持て。今川が退くのを見届ける', 3.4]],
      waves: [
        { t: 6, say: ['見張り', '旗を取り返しに来る！　三浦の手じゃ！'], foes: [{ name: '三浦義就の手', from: { x: HATA.x + 36, z: HATA.z + 10 }, list: [uS(3), uA(12)] }] },
        { t: 34, say: ['組頭', '鵜殿の手も来る！　踏ん張れ！'], foes: [{ name: '鵜殿長照の手', from: { x: HATA.x + 30, z: HATA.z - 26 }, list: [uS(2), uA(12)] }] }],
      reward: '夜明けまで旗の前を守った' },
  ],
  win: {
    banner: '夜明け', sub: '本陣の旗が倒れ、今川の大軍が川沿いに退いていく', award: '清洲の夜戦で、義元の本陣の旗を倒した',
    say: [['見張り', '今川が退いてゆく……。川沿いに、ずっと', 3.2],
      ['柴田勝家', '義元の首は取れなんだ。だが清洲は守った', 3.4]],
  },
}));
// 清洲城の大手門・塀・城下の町・五条川の柵・篝火（props の部品。通れる口は空ける）
function kiyosuBuild(rt) {
  const W = rt.world, add = (m) => { if (m && m.isObject3D && !m.parent) rt.scene.add(m); };
  const T = (f) => { try { add(f()); } catch (e) { console.warn('if04 建て', e); } };
  // K834：城（門・塀・西の奥行き）と柵の一本一本・篝火の脇の間合いは実寸のまま、置く所（門・町・柵・持ち場・本陣）だけ倍の座標へ
  const ote = P(OTE), saku = P(SAKU), kawa = P(KAWA), honjin = P(HONJIN), hata = P(HATA), mach = P({ x: -62, z: 46 });
  T(() => yaguramon(W, ote.x, ote.z, 5, Math.PI / 2, { doors: false, inside: false }));   // 口は開いたまま（扉は付けない）
  for (const s of [[ote.x, -64, ote.x, -6.5], [ote.x, 6.5, ote.x, 64], [ote.x, -64, ote.x - 70, -64], [ote.x, 64, ote.x - 70, 64]]) T(() => dobei(W, s, { h: 2.4 }));
  T(() => village(W, mach.x, mach.z, { n: 7, r: 18, rot: 0, fields: 0, smoke: 0, seed: 1560, groundedHomes: true }));
  for (const s of [[-80, -44], [-24, -7], [7, 30], [44, 80]]) T(() => palisade(W, [saku.x + 6, s[0] * WK, saku.x + 6, s[1] * WK], {}));
  try { kagaribiShared(rt.scene, W, [[ote.x + 6, -8], [ote.x + 6, 8], [saku.x - 2, -10], [saku.x - 2, 10], [kawa.x - 4, kawa.z + 6], [honjin.x + 4, honjin.z - 10], [hata.x, hata.z + 8], [hata.x + 8, hata.z - 8]]); } catch (e) { console.warn('if04 篝', e); }
  for (const [x, z, f] of [[ote.x - 4, -8, 'oda'], [ote.x - 4, 8, 'oda'], [hata.x + 4, hata.z, 'imagawa'], [hata.x + 8, hata.z + 6, 'imagawa'], [200 * WK, 40 * WK, 'imagawa'], [200 * WK, -100 * WK, 'imagawa']]) T(() => nobori(W, x, z, f, 7));
  // 川向こうに連なる今川の陣（遠景・軽い作り。本物の兵は増やさない）
  if (W.addDistantArmy) for (const [x, z, n, i] of [[220 * WK, 50 * WK, 220, 0], [230 * WK, -110 * WK, 200, 1], [260 * WK, -20 * WK, 260, 2]]) {
    try { W.addDistantArmy({ x, z, w: 34, d: 14, count: n, facing: -Math.PI / 2, armor: IMAGAWA.armor, flagTex: flagTexture('imagawa'), flag: 'imagawa', team: 1, seed: 1560 + i }); } catch (e) { console.warn('if04 遠景', e); }
  }
}
{ const s0 = if04_okehazama.setup; if04_okehazama.setup = function (rt) {
  kiyosuBuild(rt);
  const g = s0?.call(this, rt);
  // K781：川の上手（北）と下手（南）で、柵の両脇の味方が今川の渡河と打ち合う（布陣図の佐久間信盛〔北〕・森可成〔南〕×鵜殿・三浦）
  if (K781IF04) {
    sideClash(rt, { x: 22 * WK, z: -150 * WK, facing: Math.PI / 2, w: 50, seed: 401 }, { ...ODA, count: 460, guns: true }, { ...IMAGAWA, count: 640 });
    sideClash(rt, { x: 22 * WK, z: 150 * WK, facing: Math.PI / 2, w: 50, seed: 402 }, { ...ODA, count: 420 }, { ...IMAGAWA, count: 600 });
  }
  return g;
}; }
{ const u0 = if04_okehazama.update; if04_okehazama.update = function (rt, dt) {
  u0?.call(this, rt, dt);
  const F = rt.flags, n = F.step || 0;
  // 打って出た後（段 8〜）：本陣の南で丹羽長秀の手が関口の後備えと打ち合う
  if (K781IF04 && !F.if04Minami && n >= 8) { F.if04Minami = true; sideClash(rt, { x: 150 * WK, z: 80 * WK, facing: Math.PI / 2, w: 46, seed: 403 }, { ...ODA, count: 380 }, { ...IMAGAWA, count: 560 }); }
  // 夜明け（最後の段）
  if (!F.if04Asa && n >= 11) { F.if04Asa = true; try { rt.world.setTime?.('morning'); } catch (e) { /* 空が変わらなくても戦は続ける */ } }
}; }
// K780 の終の逆寄せは、今川の来る東（+x）の四十m 先から立てる（if02 と同じ手）
if04_okehazama.k780WavePlace = (rt, p) => ({ x: p.x + 40 * WK, z: p.z + 6 * WK });
export default if04_okehazama;
