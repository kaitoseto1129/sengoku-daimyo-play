// もしも編 四戦目「桶狭間、義元の生還」（永禄三年〔1560〕五月十九日・豪雨・もしも）。軽い型（light_battle.js）。K664・K781・docs/chapter_if.md の頭の 4
//   史実：永禄三年五月十九日、信長は桶狭間で今川義元を討ち取った。
//   もしも：義元が豪雨の中で討たれずに逃れ、岡部元信らの援けで桶狭間山の奥に兵を集め直し、谷の口の織田へ押し返す。信長はもう一度打って出て義元の本陣の旗を目指す。
//   自分：柴田勝家の手に付けられた槍の足軽。義元の最期は作中で決めない（勝ち＝本陣の旗を倒し、今川の退きを見届ける）。
// 作り（12/14 kaito「if のこういうのも、ちゃんと複製でやってるよね」）：織田の本編の桶狭間（b_okehazama.js）の戦場を写す。
//   地面・雨・田・道・林・桶狭間山の本陣は okeField と OKE_WORLD（今川家編 i10 と同じ使い回し）、布陣の表は FUJIN.okehazama を写した FUJIN.if04。
//   本編を直せば、このもしもにも入る。場所は OKE_AT.point（織田の戦場の内の座標。内の z が負へ行くほど桶狭間山の本陣）で置く。
//   筋書きの清洲の籠城（出来事③〜⑤）は、本編の戦場の内の谷の口の織田の陣（柵・篝火・幟）に置き換えた（布陣図 docs/fujin/if04_okehazama.md に訳）。
//   前の版（清洲城と五条川を新しく建てた形）は git の 12/14 より前。旅の紙 docs/journey/if04_okehazama.md
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { palisade, kagaribiShared, nobori } from './props.js';
import { isEn, addEn } from './i18n.js';
import { okeField, OKE_WORLD, OKE_AT } from './b_okehazama.js';   // 織田家編の桶狭間の戦場をそのまま使う（素材は写さない）
import { BATTLE_ASSETS } from './asset_manifest.js';

if (BATTLE_ASSETS.okehazama) BATTLE_ASSETS.if04_okehazama = BATTLE_ASSETS.okehazama;

const ODA = { flag: 'oda', armor: 0x2c2c30 };
const IMAGAWA = { flag: 'imagawa', armor: 0x302e2a };
const Q = OKE_AT.point;                    // 織田の戦場の内の座標 → 世界
const OTE = Q(-24, 22);                    // 谷の口の織田の陣（本編の本人の始めの前）
const SPAWN = Q(-24, 34);                  // 陣の内
const SAKU = Q(-10, -30);                  // 谷の出口の柵
const KAWA = Q(-30, -34);                  // 柵の西の脇の鉄砲の持ち場
const MICHI = Q(-6, -62);                  // 松井の坂の下（朝比奈の手と鉢合わせ）
const KIBA = Q(30, -76);                   // 葛山の騎馬が回り込む所
const HONJIN = OKE_AT.mouth;               // 義元の本陣の幕の口（瀬名の手）
const HATA = Q(18, -112);                  // 本陣の旗の前
// 敵の出る所：o から本陣の方（内の z の負）へ f・横（内の x の正）へ s
const ahead = (o, f, sd) => { const a = Q(0, 0), b = Q(0, -1), c = Q(1, 0); return { x: o.x + (b.x - a.x) * f + (c.x - a.x) * sd, z: o.z + (b.z - a.z) * f + (c.z - a.z) * sd }; };

const OBJ = [
  '谷の口の持ち場を守れ',
  '谷の出口の柵へ出よ',
  '柵へかかる岡部の先手を払え',
  '柵の脇の撃ち合いを、鉄砲の脇で支えよ',
  '寄せてくる松平の手を押し止めよ',
  '谷の口へ戻り、信長に続け',
  '坂の下の朝比奈の手を払い、本陣へ迫れ',
  '回り込む葛山の騎馬を、槍を揃えて止めよ',
  '瀬名の守りを破り、本陣の旗へ迫れ',
  '旗の前を守り、今川の退きを見届けよ',
];
if (isEn()) addEn([
  ['桶狭間、義元の生還', 'Okehazama: Yoshimoto Survives'], ['尾張国 清洲（もしも）', 'Kiyosu, Owari (What if)'], ['尾張国 桶狭間（もしも）', 'Okehazama, Owari (What if)'],
  ['永禄三年（1560）五月十九日　豪雨　尾張国 桶狭間（もしも）', 'Eiroku 3 (1560), 5th month, 19th day. Heavy rain. Okehazama, Owari (What if)'],
  ['織田の手', 'Oda force'], ['今川義元の軍', 'Imagawa Yoshimoto\'s army'],
  ...OBJ.map((t, i) => [t, ['Hold your post at the mouth of the valley', 'Go out to the fence at the valley exit', 'Drive off Okabe\'s vanguard at the fence', 'Guard the gunners in the firefight beside the fence', 'Hold back the Matsudaira troops',
    'Return to the valley mouth and follow Nobunaga', 'Clear Asahina\'s troops below the slope and close on the camp', 'Stop Kazurayama\'s riders with a wall of spears', 'Break Sena\'s guard and reach the camp banner', 'Hold before the banner and watch the Imagawa withdraw'][i]]),
  ['討ったはずの敵', 'The enemy we thought was dead'], ['義元は豪雨の中を逃れ、兵を集め直して押し返す', 'Yoshimoto escaped in the storm, regrouped, and strikes back'],
  ['もう一度打って出る', 'Strike out once more'], ['狙うは義元の本陣の旗、ただ一つ', 'One target only: Yoshimoto\'s camp banner'],
  ['雨が上がる', 'The rain stops'], ['本陣の旗が倒れ、今川の大軍が沓掛の方へ退いていく', 'The camp banner falls and the Imagawa host withdraws toward Kutsukake'],
]);

export const if04_okehazama = lightBattle({
  id: 'if04_okehazama',
  date: '永禄三年（1560）五月十九日　豪雨　尾張国 桶狭間（もしも）',
  intro: '豪雨の桶狭間。義元の首は上がらなかった。輿を捨てて逃れた義元は、岡部元信らに守られて山の奥で兵を集め直す。',
  history: '史実では、永禄三年（1560）五月十九日、信長は桶狭間で今川義元を討ち取った。もしも義元が豪雨の中を逃れていたら。義元は散った兵を集め直して谷の口の織田へ押し返し、信長はもう一度打って出る。勝ち負けは遊びで決まる。',
  sides: { a: { name: '織田の手', mon: 'oda', faction: 'oda' }, b: { name: '今川義元の軍', mon: 'imagawa', faction: 'imagawa' } },
  force: { a: 3000, b: 15000 },   // 布陣図：織田方 およそ3,000／今川方 立て直した およそ15,000
  allyLook: ODA, foeLook: IMAGAWA,
  thick: false,   // 型の厚み（三の手・新手）は +z から湧く。この戦の今川は本陣の方から来るので、波は段ごとに書く
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.4,
  restHp: 0.8,
  stepLimit: 110,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI + OKE_AT.turn },   // 本陣の方を向く（本編の始めと同じ向き）
  world: { seed: 1560 },   // 下で織田家編の桶狭間の world に置き換える
  sayu: {
    first: /岡部|朝比奈|松平|葛山|瀬名|今川の物見/,
    still: (name) => /今川義元|義元の旗本|織田信長/.test(name),
  },
  allies: [
    { name: '柴田勝家の手', at: { x: SPAWN.x + 10, z: SPAWN.z - 8 }, list: [busho('柴田勝家'), uS(3), uA(12)] },
    { name: '前田利家・佐々成政の手', at: { x: SAKU.x - 12, z: SAKU.z + 14 }, stay: true, list: [busho('前田利家'), busho('佐々成政'), uS(2), uA(12)] },
    { name: '織田の鉄砲衆', at: { x: KAWA.x - 10, z: KAWA.z }, stay: true, list: [uS(1), uG(8)] },
    { name: '織田の弓', at: { x: SAKU.x - 14, z: SAKU.z - 12 }, stay: true, list: [uS(1), uB(6)] },
    { name: '簗田政綱・毛利良勝の柵の守り', at: { x: OTE.x - 10, z: OTE.z + 10 }, fixed: true, stay: true, list: [busho('簗田政綱'), busho('毛利良勝'), uS(2), uA(8)] },
  ],
  steps: [
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('討ったはずの敵', '義元は豪雨の中を逃れ、兵を集め直して押し返す')), dur: 12, heal: 0, say: [
      ['使番', '申し上げる！　今川義元、討ち漏らしてござる！　山の奥で兵を集め直し、押し返して来る！', 3.6],
      ['足軽', '桶狭間で討ったはずでは……', 2.8],
      ['柴田勝家', 'うろたえるな。来るなら、もう一度討つまでよ', 3.2]] },
    // M01
    { kind: 'hold', at: OTE, label: '谷の口', obj: OBJ[0], r: 14, dur: 45, limit: 80, title: '谷の口', sub: '雨の向こうで鎧の音',
      say: [['柴田勝家', '槍を立てよ。門の前を一歩も通すな', 3], ['簗田政綱', '柵を立てよ。逆茂木を並べよ', 3]],
      waves: [{ t: 10, say: ['見張り', '坂の上に人影！　今川の物見じゃ！'], foes: [{ name: '今川の物見', from: ahead(OTE, 40, 14), list: [uS(1), uA(8)] }] },
        { t: 30, say: ['組頭', 'もう一手、林の陰から！'], foes: [{ name: '今川の物見の二の手', from: ahead(OTE, 36, -20), list: [uS(1), uA(6)] }] }],
      reward: '大手門の持ち場を守った' },
    // M02
    { kind: 'move', at: SAKU, label: '谷の出口の柵', obj: OBJ[1], r: 12, max: 80,
      say: [['柴田勝家', '前田・佐々の手と柵へ付け。谷の出口で止める', 3.2], ['組頭', '坂の上を見よ。赤鳥の旗の列が切れぬ', 3]] },
    // M03
    { kind: 'fight', at: SAKU, obj: OBJ[2], title: '柵際', sub: '岡部元信の先手が坂を下り、柵へ手をかける', limit: 100,
      say: [['見張り', '岡部の旗！　坂を下りて来る！', 3], ['前田利家', '柵に取り付かせるな！　突き落とせ！', 3]],
      foes: [{ name: '岡部元信の先手', from: ahead(SAKU, 34, 6), list: [{ type: 'samurai', n: 1, o: { name: '岡部の侍大将' } }, uS(3), uA(14)] },
        { name: '岡部の弓', from: ahead(SAKU, 40, -10), list: [uS(1), uB(5)] }],
      later: [{ t: 40, say: ['組頭', '二の手が下りてくる！'], foes: [{ name: '岡部の二の手', from: ahead(SAKU, 36, 22), list: [uS(2), uA(12)] }] }],
      reward: '柵へかかる岡部の先手を払った' },
    // M04
    { kind: 'hold', at: KAWA, label: '柵の脇の鉄砲', obj: OBJ[3], r: 16, dur: 70, limit: 100, title: '撃ち合い', sub: '雨の中で鉄砲の火が光る',
      say: [['鉄砲頭', '撃つ間を守ってくれ。寄られたら終わりじゃ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '鉄砲の脇へ、槍が回って来る！'], foes: [{ name: '今川の槍の手', from: ahead(KAWA, 34, -10), list: [uS(3), uA(14)] }] },
        { t: 30, say: ['組頭', '坂の上から撃ってくる！　身を低くせよ！'], foes: [{ name: '今川の鉄砲', from: ahead(KAWA, 36, 8), list: [uS(1), uA(6), uG(5)] }] },
        { t: 50, say: ['見張り', '上手からもう一手！'], foes: [{ name: '今川の上手の手', from: ahead(KAWA, 30, -30), list: [uS(2), uA(12)] }] }],
      reward: '柵の脇の撃ち合いを支えた' },
    // M05
    { kind: 'fight', at: SAKU, obj: OBJ[4], title: '三河の衆', sub: '松平元康の手が、乱れず坂を下ってくる', limit: 100,
      say: [['見張り', '葵の……いや、三河の松平の手じゃ！', 3], ['前田利家', 'あの若い衆は手強いぞ。崩れるな', 3]],
      foes: [{ name: '松平元康の手', from: ahead(SAKU, 36, -4), list: [{ type: 'samurai', n: 1, o: { name: '松平の侍大将' } }, uS(3), uA(16)] }],
      later: [{ t: 40, say: ['組頭', '松平の二の手！　列を崩さず来る！'], foes: [{ name: '松平の二の手', from: ahead(SAKU, 34, 16), list: [uS(2), uA(12)] }] }],
      reward: '渡ってくる松平の手を押し止めた' },
    { kind: 'rest', dur: 8, heal: 0.35, banner: ['もう一度打って出る', '狙うは義元の本陣の旗、ただ一つ'], say: [
      ['使番', '殿の下知！　これより打って出る。柴田の手は谷の口へ戻れ！', 3.4],
      ['柴田勝家', '柵の守りは池田と簗田に任せる。行くぞ', 3.2]] },
    // M06
    { kind: 'move', at: ahead(OTE, -8, 0), label: '谷の口', obj: OBJ[5], r: 14, max: 90,
      say: [['組頭', '雨の音に紛れよ。声を立てるな', 3], ['織田信長', '狙うは義元の本陣の旗、ただ一つ', 3.2]] },
    // M07
    { kind: 'fight', at: MICHI, obj: OBJ[6], title: '坂の下', sub: '雨の中で朝比奈泰朝の手と鉢合わせる', limit: 150,
      say: [['見張り', '前に人影！　朝比奈の旗じゃ！', 3], ['柴田勝家', '脇を払って抜けよ。止まるな', 3]],
      foes: [{ name: '朝比奈泰朝の手', from: ahead(MICHI, 16, 18), list: [{ type: 'samurai', n: 1, o: { name: '朝比奈の侍大将' } }, uS(3), uA(14)] },
        { name: '朝比奈の弓', from: ahead(MICHI, 24, -8), list: [uS(1), uB(5)] }],
      later: [{ t: 40, say: ['組頭', '林から次の槍が出る！'], foes: [{ name: '今川の林の手', from: ahead(MICHI, 20, -22), list: [uS(2), uA(12)] }] }],
      reward: '坂の下の朝比奈の手を払った' },
    // M08
    { kind: 'hold', at: KIBA, label: '槍衾', obj: OBJ[7], r: 18, dur: 60, title: '騎馬', sub: '地響き。葛山氏元の騎馬が横へ回る', limit: 150,
      say: [['柴田勝家', '槍を揃えよ！　馬の胸を突け！', 3]],
      waves: [
        { t: 4, say: ['見張り', '騎馬じゃ！　右から来る！'], foes: [{ name: '葛山氏元の騎馬', from: ahead(KIBA, 10, -40), list: [{ type: 'samurai', n: 1, o: { name: '葛山の騎馬の組頭', horse: true } }, uS(4), uA(8)] }] },
        { t: 32, say: ['組頭', '騎馬の二の手！'], foes: [{ name: '葛山の二の手', from: ahead(KIBA, 30, -30), list: [uS(3), uA(10)] }] }],
      reward: '回り込む騎馬を止めた。雨の向こうに本陣の旗が見える' },
    // M09
    { kind: 'fight', at: HONJIN, obj: OBJ[8], title: '本陣', sub: '瀬名氏俊の守る囲いの向こうに、義元の旗', limit: 150,
      say: [['見張り', '本陣の旗じゃ！　赤鳥の旗！', 3], ['織田信長', 'かかれ！　旗を倒せ！', 3]],
      foes: [{ name: '瀬名氏俊の手', from: ahead(HONJIN, 10, -6), list: [{ type: 'samurai', n: 1, o: { name: '瀬名の侍大将' } }, uS(3), uA(16)] },
        { name: '義元の旗本', from: ahead(HATA, 12, -4), list: [uS(3), uA(8)] }],
      later: [{ t: 40, say: ['組頭', '後ろから関口・天野の手が寄せる！'], foes: [{ name: '関口氏純・天野景泰の手', from: ahead(HONJIN, 30, 24), list: [uS(2), uA(12)] }] }],
      reward: '本陣の守りを破った' },
    // M10
    { kind: 'hold', at: HATA, label: '倒れた旗', obj: OBJ[9], r: 18, dur: 60, limit: 150, title: '雨が上がる', sub: '本陣の旗が倒れた。雲が切れ始める',
      say: [['柴田勝家', '義元はまた逃げたか……。ここを持て。今川が退くのを見届ける', 3.4]],
      waves: [
        { t: 6, say: ['見張り', '旗を取り返しに来る！　三浦の手じゃ！'], foes: [{ name: '三浦義就の手', from: ahead(HATA, 36, 10), list: [uS(3), uA(12)] }] },
        { t: 34, say: ['組頭', '鵜殿の手も来る！　踏ん張れ！'], foes: [{ name: '鵜殿長照の手', from: ahead(HATA, 30, -26), list: [uS(2), uA(12)] }] }],
      reward: '雨が上がるまで旗の前を守った' },
  ],
  win: {
    banner: '雨が上がる', sub: '本陣の旗が倒れ、今川の大軍が沓掛の方へ退いていく', award: '桶狭間でもう一度、義元の本陣の旗を倒した',
    say: [['見張り', '今川が退いてゆく……。沓掛の方へ、ずっと', 3.2],
      ['柴田勝家', '義元の首はまた取れなんだ。だが尾張は守った', 3.4]],
  },
});
// 谷の口の織田の陣と谷の出口の柵・篝火・幟（props の部品。通れる口は空ける）
function jinBuild(rt) {
  const W = rt.world, add = (m) => { if (m && m.isObject3D && !m.parent) rt.scene.add(m); };
  const T = (f) => { try { add(f()); } catch (e) { console.warn('if04 建て', e); } };
  const a = Q(-30, -28), b = Q(-16, -28), c = Q(-4, -28), d = Q(10, -28);
  for (const [p, q] of [[a, b], [c, d]]) T(() => palisade(W, [p.x, p.z, q.x, q.z], {}));
  try { kagaribiShared(rt.scene, W, [[OTE.x + 4, OTE.z], [OTE.x - 4, OTE.z], [SAKU.x - 6, SAKU.z + 4], [SAKU.x + 6, SAKU.z + 4], [HATA.x + 4, HATA.z], [HONJIN.x - 6, HONJIN.z]]); } catch (e) { console.warn('if04 篝', e); }
  for (const [x, z, f] of [[OTE.x - 6, OTE.z + 4, 'oda'], [OTE.x + 6, OTE.z + 4, 'oda'], [HATA.x + 4, HATA.z - 2, 'imagawa'], [HATA.x - 4, HATA.z - 4, 'imagawa']]) T(() => nobori(W, x, z, f, 7));
}
// 織田家編の桶狭間の地面・雨・田・道・林をそのまま使う（getter も写すため descriptor ごと）
if04_okehazama.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(OKE_WORLD));
if04_okehazama.moshimo = true;
{ const s0 = if04_okehazama.setup; if04_okehazama.setup = function* (rt) {
  yield* okeField(rt);
  jinBuild(rt);
  return s0?.call(this, rt);
}; }
// K780 の終の逆寄せは、今川の来る本陣の方（内の z の負）から立てる
if04_okehazama.k780WavePlace = (rt, p) => { const t = OKE_AT.turn; return { x: p.x + 40 * Math.sin(t + Math.PI), z: p.z + 40 * Math.cos(t + Math.PI) }; };
export default if04_okehazama;
