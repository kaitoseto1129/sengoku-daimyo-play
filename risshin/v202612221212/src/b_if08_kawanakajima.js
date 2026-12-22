// もしも編 八戦目「川中島、啄木鳥の成功」（永禄四年〔1561〕九月十日・もしも）。軽い型（light_battle.js）。K664・docs/chapter_if.md の頭の 8
//   史実：上杉政虎は夜のうちに妻女山を下り、武田の別働隊とすれ違って八幡原の信玄の本隊を襲った（啄木鳥の策の裏をかいた）。
//   もしも：上杉が妻女山を下りるのに遅れ、別働隊が先に山の上に着く。上杉は下る途中で背を突かれ、八幡原で本隊と挟み撃ちになる。
//   自分：武田の別働隊・馬場信春の手の足軽。夜の妻女山を登り、山の上から背を突き、八幡原で本隊と挟む。勝ち負けは遊びで決まる。
//   出所：docs/requirements/川中島、啄木鳥の成功（もしも）_15分設計.md（M1〜M10）・布陣図 prototype/tools/fujin_sat_if.py の if08_kawanakajima。
// 作り（元の戦を使い回す・作り直さない）：武田編 d01 と上杉編 u05 の八幡原の地面（HACHIMAN_LAND＝妻女山・千曲川・雨宮の渡し・犀川・道と森）をそのまま使い、
//   置き場も u05 の妻女山の陣・麓・雨宮の渡し・信繁の手・信玄の本陣の所にそろえた（−z が妻女山の南、+z が八幡原の北と犀川）。
//   分かれ目（上杉が山を下りるのに遅れる）から先の段だけを、この紙で書く。旅の紙 docs/journey/if08_kawanakajima.md。
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { HACHIMAN_LAND, hachimanLand } from './b_u05_hachimanbara.js';
import { wideOf, wideCfg } from './field_wide.js';
// 12/09 クラウドし K834：u05・d01 と同じ倍の地面（hachimanLand）に、この紙の座標を wideCfg で通す（前は u05 だけ広く、if08 は前の物差しのまま）。?k824=0 で前
const WK = wideOf('if08_kawanakajima');
import { isEn, addEn } from './i18n.js';

const TAKEDA = { flag: 'takeda', armor: 0x502b24 };
const UESUGI = { flag: 'uesugi', armor: 0x24221f };
// 置き場（u05・d01 と同じ物差し）
const SPAWN = { x: -100, z: -172 };   // 妻女山の西の登り口（別働隊の列）
const CLIMB = { x: -66, z: -176 };    // 妻女山の上（上杉の陣の西の肩）
const JIN = { x: -40, z: -166 };      // 上杉の陣（u05 の妻女山の陣・東の肩）
const FOOT = { x: -8, z: -128 };      // 妻女山の麓（下りかけた上杉の列の尻）
const AMEMIYA = { x: 4, z: -86 };     // 雨宮の渡し
const FIELD = { x: -4, z: -48 };      // 八幡原の南の端（上杉の背）
const FRONT = { x: -10, z: -20 };     // 挟み撃ちの所（上杉の後備え）
const NOBUSHIGE = { x: 30, z: 30 };   // 典厩信繁の手
const YOKO = { x: 12, z: 10 };        // 車懸りの横（挟み撃ちの所と典厩の備の間。act bot 12/08：典厩の備の所 (30,30) では、挟み撃ちの残りと斬り合う本人が届かず⑥が切れた）
const HONJIN = { x: 10, z: 90 };      // 信玄の本陣（八幡社）
const SAI = { x: 4, z: 106 };         // 本陣の北・犀川の方へ退く上杉の道（act bot 12/08：本陣から離すと斬り合いが本陣の周りに残り届かなかった）
const SAIWATARI = { x: -20, z: 114 }; // 本陣の北西、犀川の渡りへ続く道。殿の甘粕景持が踏みとどまる所（act bot 12/08：渡りの際 (-78,98)・(-52,106) は、寄せが本陣へ吸い寄せられて斬り合いが届かなかった）
//   （15分設計の M9 は雨宮の渡しだが、このもしもでは上杉は挟まれて北の犀川へ退く。雨宮（南）と犀川（北）の往復は 160m あり、act bot 12/08 は途中の残りと斬り合って⑨で切れた）
const KUBI = { x: 6, z: 56 };         // 本陣の前（首実検の場）
const MAEJIN = { x: 16, z: 64 };      // 本陣の前の備え（典厩の備から本陣への間。act bot 12/08：本陣の真ん前 (10,80) だと車懸りの残りと斬り合う本人が届かず段が切れた）

const OBJ = [
  '別働隊の列に付き、音を立てずに妻女山を登れ',
  '山の上に着き、上杉の陣に残る手を払え',
  '北の斜面を駆け下り、下りかけた上杉の列の尻を崩せ',
  '崩れた上杉を追い、雨宮の渡しを越えて八幡原へ出よ',
  '上杉の後備えを背から突き、本隊と挟め',
  '車懸りの横に食らいつき、典厩の備を助けよ',
  '本陣の前へ回り、斬り込む上杉の騎馬を防げ',
  '退き始めた上杉を、犀川の方へ追い崩せ',
  '犀川の渡りで、殿の甘粕景持の手と斬り結べ',
  '本陣の前へ戻り、首実検の場に立ち会え',
];

if (isEn()) addEn([
  ['川中島、啄木鳥の成功', 'Kawanakajima: The Woodpecker Succeeds'], ['信濃国 八幡原（もしも）', 'Hachimanbara, Shinano (What if)'],
  ['永禄四年（1561）九月十日　夜明け前　信濃国 妻女山（もしも）', 'Eiroku 4 (1561), 10th day of the 9th month. Before dawn. Saijosan, Shinano (What if)'],
  ['武田の別働隊', 'Takeda detached force'], ['上杉政虎の軍', 'Uesugi Masatora\'s army'],
  ...OBJ.map((t, i) => [t, ['Climb Saijosan silently with the detached column', 'Reach the summit and clear the men left in the Uesugi camp', 'Charge down the north slope and break the tail of the Uesugi column', 'Chase the broken Uesugi across the Amemiya ford onto Hachimanbara', 'Strike the Uesugi rear guard from behind and trap them with the main army', 'Hit the side of the wheeling attack and save Nobushige\'s unit', 'Get in front of the headquarters and stop the Uesugi riders', 'Drive the retreating Uesugi toward the Sai River', 'Cross blades with Amakasu Kagemochi\'s rearguard at the Sai River crossing', 'Return to the headquarters and attend the head inspection'][i]]),
]);

export const if08_kawanakajima = lightBattle(wideCfg(WK, {
  id: 'if08_kawanakajima',
  date: '永禄四年（1561）九月十日　夜明け前　信濃国 妻女山（もしも）',
  intro: '史実では、上杉は夜のうちに妻女山を下りた。もしも、下りるのが遅れていたら。別働隊は闇の山を登る。山の上には、まだ上杉がいる。',
  history: '史実では、永禄四年（1561）九月、上杉政虎は夜のうちに妻女山を下り、武田の別働隊とすれ違って八幡原の信玄の本隊を襲った。もしも上杉が山を下りるのに遅れ、別働隊が先に山の上に着いていたら。上杉は背を突かれ、八幡原で本隊との挟み撃ちになる。勝ち負けは遊びで決まる。',
  sides: { a: { name: '武田の別働隊', mon: 'takeda', faction: 'takeda' }, b: { name: '上杉政虎の軍', mon: 'uesugi', faction: 'uesugi' } },
  force: { a: 20000, b: 13000, la: 0.15, lb: 0.4 },
  allyLook: TAKEDA, foeLook: UESUGI,
  thick: true,
  allyDmg: 0.3,
  foeMul: 4,   // 12/14 もしも編の濃さ：天王寺の関所で本人の 100m の内の敵が 13〜30 人（if_kosa の既定の 3 倍でも足りない）
  friendsSend: 2,
  minutes: 12,
  playerTaken: 0.4,
  restHp: 0.8,
  stepLimit: 100,
  sayu: {
    first: /上杉の列の尻|上杉の後備え|車懸り|上杉の騎馬|甘粕/,
    still: (name) => /武田信玄の旗本|政虎の旗本/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI / 2 },   // 東（妻女山の上）を向く
  world: { ...hachimanLand(WK, { ...HACHIMAN_LAND, time: 'morning', clearAt: [[CLIMB.x, CLIMB.z, 14], [JIN.x, JIN.z, 14]],
    paths: [{ pts: [[SPAWN.x, SPAWN.z], [CLIMB.x, CLIMB.z], [JIN.x, JIN.z], [FOOT.x, FOOT.z], [AMEMIYA.x, AMEMIYA.z], [FIELD.x, FIELD.z], [FRONT.x, FRONT.z], [30, 30], [10, 90]], w: 3 }] }), ...(WK > 1 ? { groundHalf: Math.round(196 * WK), moveLim: Math.round(178 * WK) } : {}) },
  // K834：hachimanLand の動ける端（162×倍＝259）だと、倍にした妻女山の西の登り口（z −275）が端の外で、act bot が登りの段で 252秒詰まった（前の既定は 176・登り口 −172）
  allies: [
    { name: '馬場信春の手', at: { x: SPAWN.x + 8, z: SPAWN.z - 10 }, list: [busho('馬場信春'), uS(3), uA(14)] },
    { name: '高坂昌信の手', at: { x: SPAWN.x - 6, z: SPAWN.z + 12 }, list: [busho('高坂昌信'), uS(3), uA(12)] },
    { name: '別働隊の鉄砲', at: { x: SPAWN.x - 12, z: SPAWN.z - 6 }, list: [uS(1), uG(8)] },
    { name: '武田信玄の旗本', at: { ...HONJIN }, fixed: true, stay: true, list: [busho('武田信玄'), uS(6), uA(10)] },
    { name: '武田信繁の備', at: { x: NOBUSHIGE.x, z: NOBUSHIGE.z + 14 }, stay: true, list: [busho('武田信繁', { mustLive: false, invuln: false }), uS(3), uA(12)] },
  ],
  steps: [
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('妻女山の闇', '別働隊は松明を消して山を登る。山の上に、まだ上杉の篝火')), dur: 12, heal: 0, say: [
      ['馬場信春', '声を立てるな。夜明けまでに山の上へ出る', 3.2],
      ['組頭', '……おかしい。上杉の篝火が、まだ消えておらぬ', 3.2]] },
    // M1 夜の登山
    { kind: 'move', at: CLIMB, label: '妻女山の上', obj: OBJ[0], r: 12, max: 90,
      say: [['組頭', '遅れた者の手を引け。槍の穂を草に擦るな', 3.2]] },
    // M2 山の上の先着（E-01 分かれ目）
    { kind: 'fight', at: { x: JIN.x - 8, z: JIN.z - 4 }, obj: OBJ[1], title: '山の上の先着', sub: '上杉はまだ山を下りきっていない',
      say: [['物見', '上杉の陣に、まだ人がおる！　列は麓へ伸びきっておるぞ！', 3.4], ['馬場信春', '間に合うた。啄木鳥は、つついたぞ', 3.2]],
      foes: [{ name: '上杉の陣の残り', from: { x: JIN.x, z: JIN.z + 6 }, list: [uS(3), uA(12)] }],
      reward: '妻女山の上に先に着いた' },
    // M3 背後の一撃
    { kind: 'fight', at: FOOT, obj: OBJ[2], title: '背後の一撃', sub: '下りかけた上杉の列が、前と後ろで切れる',
      say: [['馬場信春', '駆け下れ！　上杉の尻を突け！', 3.2]],
      foes: [{ name: '上杉の列の尻', from: { x: FOOT.x - 4, z: FOOT.z + 8 }, list: [uS(4), uA(16)] },
        { name: '上杉の小荷駄の守り', from: { x: FOOT.x + 14, z: FOOT.z + 12 }, list: [uS(1), uA(8), uG(3)] }],
      later: [{ t: 40, say: ['組頭', '上杉が引き返して来る！　構え直せ！'], foes: [{ name: '引き返した上杉の手', from: { x: FOOT.x + 20, z: FOOT.z + 24 }, list: [uS(2), uA(12)] }] }],
      reward: '下りかけた上杉の列を背から崩した' },
    // M4 八幡原への疾走（霧の中の法螺貝）
    { kind: 'move', at: AMEMIYA, label: '雨宮の渡し', obj: OBJ[3], r: 12, max: 90,
      say: [['組頭', '霧の向こうで法螺貝じゃ。お屋形様の本隊が戦うておる！', 3.4]],
      ambush: { foes: [{ name: '渡しの上杉の見張り', from: { x: AMEMIYA.x - 10, z: AMEMIYA.z + 8 }, list: [uS(1), uA(8)] }] } },
    { kind: 'move', at: FIELD, label: '八幡原の南の端', obj: OBJ[3], r: 12, max: 80,
      say: [['馬場信春', '法螺に応えよ。別働隊、ここにありと', 3.2]] },
    // M5 挟み撃ち
    //   描かずの通し 12/08：受けの段（hold）にすると、向き直った後備えとの斬り合いが南の渡しの方へ流れ、本人が持ち場から離れた。後備えを討つ段に
    { kind: 'fight', at: FRONT, obj: OBJ[4], title: '挟み撃ち', sub: '霧が晴れ、上杉が前と後ろから挟まれる',
      say: [['物見', '霧が晴れる……前に毘の旗、その向こうにお屋形様の旗！', 3.4], ['馬場信春', '挟んだぞ。押せ！', 3]],
      foes: [{ name: '上杉の後備え', from: { x: FRONT.x + 4, z: FRONT.z + 10 }, list: [uS(4), uA(16)] }],
      later: [{ t: 36, say: ['見張り', '脇からも来る！　鉄砲じゃ！'], foes: [{ name: '上杉の脇の鉄砲', from: { x: FRONT.x - 16, z: FRONT.z + 12 }, list: [uS(2), uA(8), uG(4)] }] }],
      reward: '上杉を本隊と挟んだ' },
    { kind: 'rest', dur: 8, heal: 0.4, say: [['使番', '典厩様の備が車懸りに押されておる！　横を突け！', 3.2]] },
    // M6 車懸りの側面（E-02 信繁・勘助の討死）
    { kind: 'hold', at: YOKO, label: '典厩の備の横', obj: OBJ[5], r: 16, dur: 75, title: '車懸りの横', sub: '入れ替わり立ち替わり来る上杉の波の、横の綻び',
      say: [['組頭', '波の横じゃ。正面から当たるな、脇から食らいつけ', 3.2]],
      waves: [
        { t: 4, say: ['上杉の侍', '武田の新手が後ろから！　構わぬ、押し切れ！'], foes: [{ name: '車懸りの一の手', from: { x: YOKO.x - 18, z: YOKO.z + 16 }, list: [uS(3), uA(14)] }] },
        { t: 30, say: ['使番', '典厩様、お討死……！　山本勘助殿も！', 3.4], foes: [{ name: '車懸りの二の手', from: { x: YOKO.x + 20, z: YOKO.z + 18 }, list: [uS(4), uA(14)] }] },
        { t: 54, say: ['組頭', '三の手じゃ！　車はまだ回るぞ！'], foes: [{ name: '車懸りの三の手', from: { x: YOKO.x - 6, z: YOKO.z + 22 }, list: [uS(3), uA(12), uG(3)] }] }],
      reward: '車懸りの横を突き、典厩の備の崩れを止めた' },
    { kind: 'rest', dur: 6, heal: 0.35, say: [['旗本の侍', '白い頭巾の騎馬が本陣へ！　別働隊、戻れ！', 3.2]] },
    // M7 本陣の盾（E-03 本陣への騎馬の斬り込み・見せ場：信玄の軍配の前で謙信の太刀を払う）
    //   thin：型の三の手は一つ目の波（政虎の騎馬）を写すので、討てない政虎が二人になった（描かずの通し 12/08）。三の手はここで書く
    { kind: 'hold', at: MAEJIN, label: '信玄の本陣の前', obj: OBJ[6], r: 14, dur: 60, thin: true, title: '本陣へ斬り込み', sub: '萌黄の胴肩衣の騎馬武者が本陣へ駆け入る',
      say: [['武田信玄', '……来たか。床几は立たぬ、軍配で受ける', 3.2]],
      waves: [
        { t: 3, say: ['上杉政虎', '信玄はそこか。覚悟！', 3], foes: [{ name: '政虎の旗本の騎馬', noMap: true, from: { x: MAEJIN.x - 20, z: MAEJIN.z - 18 }, list: [uS(5), uA(6)] }] },
        { t: 14, say: ['旗本の侍', '軍配の前じゃ！　太刀を槍で払え！', 3.2], foes: [] },
        { t: 28, say: ['組頭', '騎馬の後ろに徒の槍が続く！'], foes: [{ name: '政虎の旗本の徒', noMap: true, from: { x: MAEJIN.x + 18, z: MAEJIN.z - 16 }, list: [uS(3), uA(10)] }] },
        { t: 50, say: ['旗本の侍', 'まだ本陣を狙う手がおる！　軍配の前を空けるな！'], foes: [{ name: '政虎の旗本の徒の二の手', noMap: true, from: { x: MAEJIN.x + 4, z: MAEJIN.z - 24 }, list: [uS(3), uA(10)] }] }],
      reward: '信玄の軍配の前で、上杉の騎馬を払った' },
    // M8 犀川への追撃（追い過ぎを諌める）
    { kind: 'fight', at: SAI, obj: OBJ[7], title: '犀川へ', sub: '挟まれた上杉が、犀川の方へ退き始める',
      say: [['武田信玄', '追え。だが犀川を越えての深追いはならぬ', 3.2], ['組頭', '乱れず退くとは……上杉、侮れぬ', 3]],
      foes: [{ name: '退く上杉の手', from: { x: SAI.x + 6, z: SAI.z + 10 }, list: [uS(3), uA(16)] },
        { name: '上杉の小荷駄の殿', from: { x: SAI.x - 14, z: SAI.z + 14 }, list: [uS(1), uA(8), uB(3)] }],
      reward: '退く上杉を犀川の方へ追い崩した' },
    { kind: 'rest', dur: 8, heal: 0.35, say: [['物見', '犀川の渡りに上杉の殿が残っておる。甘粕じゃ！', 3.2]] },
    // M9 渡しの殿（E-04 甘粕景持の殿）
    { kind: 'fight', at: SAIWATARI, obj: OBJ[8], title: '犀川の渡りの殿', sub: '甘粕景持が渡しに踏みとどまる',
      say: [['甘粕景持', 'ここは一歩も通さぬ。皆、川を渡れ！', 3], ['組頭', '川へ追い落とせ！　だが水へは入るな', 3]],
      foes: [{ name: '甘粕景持の手', from: { x: SAIWATARI.x - 6, z: SAIWATARI.z + 12 }, list: [uS(5), uA(16)] }],
      later: [{ t: 36, say: ['物見', '殿が引き返して来る！　鉄砲も！'], foes: [{ name: '甘粕の引き返しの手', from: { x: SAIWATARI.x + 18, z: SAIWATARI.z + 10 }, list: [uS(4), uA(10), uG(4)] }] }],
      reward: '犀川の渡りで甘粕の殿と斬り結んだ' },
    // M10 戦の終わり（首実検の場）
    //   行き着く段（act bot 12/08：受けの段にすると、ここまでで十三分を越え、十五分の内に終わらなかった）。残った上杉の手は道の途中で出る
    { kind: 'move', at: KUBI, label: '本陣の前', obj: OBJ[9], r: 12, max: 90,
      say: [['組頭', '戻れ。首実検じゃ。……典厩様も、勘助殿も、もうおらぬ', 3.4]],
      ambush: { foes: [{ name: '逃げ遅れた上杉の手', from: { x: KUBI.x - 14, z: KUBI.z + 16 }, list: [uS(2), uA(10)] }] } },
  ],
  // 12/08 act bot：段の組頭に名を付けると（上杉の後備えの組頭・柿崎の組頭など）、崩れて逃げる組頭を bot（名のある逃げる敵は追う・playbot.js:704）が
  //   戦場の東の端まで追い、次の段の持ち場へ戻れずに切れた。組頭は名の無い侍にした（数は同じ）
  update(rt) {
    const W = rt.world, F = rt.flags;
    if (!F.if08Fog) { F.if08Fog = true; W.marchMistAt = W.time; W.marchMistT = 1e5; }   // 八幡原へ出るまで霧（d01 と同じ数字の使い方）
    if (F.step >= 5 && !F.if08Clear) { F.if08Clear = true; W.marchMistAt = W.time; W.marchMistT = 20; }
    // ⑦の政虎・⑨の甘粕は討てない将として出さない（台詞と組の名だけ）。act bot 12/08：崩れて駆ける討てない将を bot（名のある敵は追う）が戦場の端まで追い、段が切れた
  },
  win: {
    banner: '八幡原', sub: (rt) => '上杉は犀川の北へ退いた', award: '啄木鳥の挟み撃ちで上杉を退けた',
    say: [['物見', '上杉が犀川を越えて、善光寺の方へ退いて行きまする！', 3.2],
      ['武田信玄', '挟んでも、これだけ失うた。信繁……', 3.4],
      ['馬場信春', '別働隊が間に合うた日の川中島じゃ。忘れるな', 3.2]],
  },
}));
// K780 の終の逆寄せ（取って返す新手）は、上杉の退く南（−z・雨宮の渡しの方）の四十m 先から立てる（if01 と同じ手）
if08_kawanakajima.k780WavePlace = (rt, p) => ({ x: p.x + 6, z: p.z - 40 * WK });
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if08_kawanakajima, [['妻女山', JIN], ['雨宮の渡し', AMEMIYA], ['八幡原', FIELD], ['八幡社', HONJIN], ['犀川の渡り', SAIWATARI]]);
// 12/21 遊んだ人の声 P22「夜になるのが正しいのか分からない」：始まりの札は「夜明け前」・段は「夜の登山」なのに、戦場は開戦から朝の明るさだった。
//   札に合わせて夜で始め、八幡原への疾走（段4・霧の中の法螺貝）で四十五秒かけて夜明けへ移ろわせる。?k1221tod=0 で前
if (typeof location === 'undefined' || !/[?&]k1221tod=0(&|$)/.test(location.search)) {
  if08_kawanakajima.world.time = 'night';
  const u0 = if08_kawanakajima.update;
  if08_kawanakajima.update = function (rt, dt) {
    const r = u0?.call(this, rt, dt);
    const F = rt.flags; if (!F.if08Dawn && (F.step || 0) >= 4) { F.if08Dawn = true; rt.world.setTime?.('morning'); }
    return r;
  };
}
export default if08_kawanakajima;
