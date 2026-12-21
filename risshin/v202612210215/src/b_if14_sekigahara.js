// もしも編 十四戦目「関ヶ原、立花宗茂の到着」（慶長五年〔1600〕九月十五日・もしも）。軽い型（light_battle.js）・K664・docs/chapter_if.md の頭の 14
//   史実：立花宗茂は大津城攻めに手間取り、関ヶ原の本戦に間に合わなかった。西軍は小早川秀秋らの寝返りで大谷勢が横を突かれて崩れ、半日で決した。
//   もしも：宗茂が大津を早く切り上げ、決戦の前の夜に関ヶ原へ着く。西軍は立花勢を大谷の陣のそばに控えさせ、寝返りに備える。
//   自分：立花の足軽（kaito の筋書き「今度は西軍で戦う」・側を入れ替え）。勝ち負けは決めつけない（もしもの戦は遊びで決まる）。
//   作り直さず徳川編 k06（b_k06_sekigahara.js）の戦場（標高・藤古川・中山道・陣の幕と幟）を sekiField で建て、持ち場は SEKI_AT（k06 の座標）から取る
//   （島津家編 s08 と同じ型・K651）。段は docs/requirements/関ヶ原、立花宗茂の到着（もしも）_15分設計.md の十任務（M01〜M10）を、
//   kaito の筋書きの六つの出来事（夜の雨の急行→三成の本陣→黒田・細川の寄せ→大谷の陣→寝返りを迎え撃つ→東軍の本陣の方へ反撃）に当てて並べた。
//   旅の紙 docs/journey/if14_sekigahara.md。
import { uS, uA, uG, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { isEn, addEn } from './i18n.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { sekiField, SEKI_WORLD, SEKI_TIMESLIP, SEKI_AT, k06_sekigahara as K06DEF } from './b_k06_sekigahara.js';   // K651：徳川編の関ヶ原の戦場をそのまま使う（素材は写さない）
import { BATTLE_ASSETS } from './asset_manifest.js';
import { DEPTH as K06_DEPTH } from './k06/depth_plan.js';
import * as jinSaku from './k06/jin_saku.js';   // 12/15 笹尾山の本陣の前の二段の馬防柵（徳川編と同じ）   // 徳川編 k06 の陣立ての表（A 東軍・B 西軍）

if (BATTLE_ASSETS.k06_sekigahara && !BATTLE_ASSETS.if14_sekigahara) BATTLE_ASSETS.if14_sekigahara = BATTLE_ASSETS.k06_sekigahara;

const AT = SEKI_AT;
const SASAO1215 = !/[?&]k1215sasao=0\b/.test(globalThis.location?.search || '');
const W = 1.6;   // k06 の K824 の広げ（座標の差を同じ倍で書く）
const off = (o, dx, dz) => ({ x: o.x + dx * W, z: o.z + dz * W });
// ---- 場所（k06 の座標から）。笹尾山の三成の本陣の西の裏 → 笹尾山と北天満山の間（立花の持ち場・黒田と細川に向く）→ 大谷の陣の前（松尾山に向く）
//      → 宇喜多の先手の前（西軍の中央）→ 藤古川を東へ越えた野（東軍の本陣の方へ） ----
const SPAWN = off(AT.sasao, -70, 46);          // 北国街道の口から笹尾山の裏へ着いた所（夜の雨の急行の終わり）
const ISHIDA = off(AT.sasao, -18, 8);          // 石田三成の本陣の幕の前
const POST = off(AT.sasao, 46, 120);           // 立花の持ち場（笹尾山の南の麓・小西の北の脇）
const KURO = off(POST, 34, -18);               // 黒田・細川の寄せの来る所
const SC = AT.ukitaF.x / -128;                   // k06 の前の座標の倍（p() と同じ）
// 大谷の陣の前（立花が控える所）。大谷吉継の陣（藤川台）は藤古川の西の高み。前は大谷の陣から東へ七十の所＝藤古川の流れの上で、
//   act bot が川の東の岸 (-628,181) で百八十秒詰まった（12/08）。川の東の平塚・戸田の陣（k06 の HIRA）の南の脇に置く
const OTANI_P = { x: -150 * SC, z: 66 * SC };
const SOUTH = off(OTANI_P, 6, 34);             // 松尾山から下りて来る口（大谷の陣の南の横）
const CENTER = off(AT.ukitaF, 18, 4);          // 宇喜多の先手の前（西軍の中央）
const EAST = off(AT.ukitaF, 62, -4);           // 藤古川を越えた野（東軍の本陣の方）
// K781（見渡した左右にも布陣図どおりの軍勢が見え、戦っている事）：本人の段の場から六十m より遠くに、軽い大軍の合戦（world.addClash・寄れば本物に替わる・波で押す）を置く。
//   関ヶ原のもしも if13 の ifClash と同じ形。本物の兵の上限は共通の入れ替えの枠のまま
const sideClash = (rt, o, A, B) => {
  try {
    const c = rt.world.addClash?.({ rt, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz),
      gap0: 26, noRout: true, surge: { k: 'B', every: 45, count: 160, flank: 0.3 }, ...o,
      A: { team: 0, faction: A.flag, ...A }, B: { team: 1, faction: B.flag, ...B } });
    c?.go?.();
    return c;
  } catch (e) { console.warn('sideClash', e); return null; }
};
const TACHI = { flag: 'otomo', armor: 0x1e1c1a };   // 立花は大友の一族の出（杏葉の旗）
const TOKU = { flag: 'tokugawa', armor: 0x22201e };
const KOBA = { flag: 'kobayakawa', armor: 0x2a2622 };

if (isEn()) addEn([
  ['関ヶ原、立花宗茂の到着', 'Sekigahara: Tachibana Muneshige Arrives'], ['美濃国 関ヶ原（もしも）', 'Sekigahara, Mino (What if)'],
  ['夜の雨の急行', 'A rainy night march'], ['大津を早く切り上げ、立花勢が関ヶ原へ着く', 'Leaving Otsu early, the Tachibana reach Sekigahara'],
  ['笹尾山の三成の本陣へ着き、戦の模様を聞く', 'Reach Mitsunari\'s camp on Sasao and hear how the battle stands'],
  ['立花の持ち場へ。笹尾山の南の麓に鉄砲を並べよ', 'To the Tachibana post. Line up the guns at the south foot of Sasao'],
  ['黒田・細川の寄せを、鉄砲の連射で押し返せ', 'Drive back the Kuroda and Hosokawa attack with steady volleys'],
  ['黒田の二の手を、槍で押し返せ', 'Push back the second Kuroda wave with spears'],
  ['大谷吉継の陣へ移り、松尾山に備えよ', 'Move to Otani Yoshitsugu\'s camp and watch Matsuo'],
  ['大谷の陣の前で、藤堂・京極の物見を払え', 'Before the Otani camp, drive off the Todo and Kyogoku scouts'],
  ['小早川が山を下りた。大谷勢と並んで迎え撃て', 'Kobayakawa has come down. Stand with the Otani and meet them'],
  ['寝返った脇坂・朽木の手を、横から止めよ', 'Stop the turncoat Wakisaka and Kutsuki men from the flank'],
  ['西軍の中央へ走れ。宇喜多の先手を支えよ', 'Run to the Western center. Support the Ukita vanguard'],
  ['崩れかけた中央で、福島の寄せを押し返せ', 'In the wavering center, push back the Fukushima attack'],
  ['立花勢と東へ押し出し、東軍の本陣の方へ迫れ', 'Push east with the Tachibana and press toward the Eastern headquarters'],
  ['藤古川の東の野を保ち、家康の退きを見届けよ', 'Hold the field east of the Fuji river and see Ieyasu withdraw'],
  ['家康、桃配山から退く', 'Ieyasu withdraws from Momokubari'], ['立花の旗が、西軍の崩れを止めた', 'The Tachibana banners stopped the Western collapse'],
  ['立花宗茂、関ヶ原に着く', 'Tachibana Muneshige reaches Sekigahara'], ['小早川秀秋、寝返る', 'Kobayakawa Hideaki turns'], ['立花の鉄砲が横から入る', 'The Tachibana guns strike from the side'],
]);

export const if14_sekigahara = lightBattle({
  id: 'if14_sekigahara',
  date: '慶長五年（1600）九月十五日　雨上がり　美濃国 関ヶ原（もしも）',
  intro: '大津を早く切り上げた立花勢が、夜の雨の中を関ヶ原へ急ぐ。今度は西軍で戦う。',
  history: '史実では、立花宗茂は大津城攻めに手間取り、関ヶ原の本戦に間に合わなかった。もしも宗茂が前の夜に関ヶ原へ着き、大谷吉継の陣のそばに控えて寝返りに備えていたら。勝ち負けは遊びで決まる。',
  sides: { a: { name: '西軍', mon: 'ishida', faction: 'ishida' }, b: { name: '東軍', mon: 'tokugawa', faction: 'tokugawa' } },
  force: { a: 80000, b: 75000, la: 0.06, lb: 0.06 },
  allyLook: TACHI, foeLook: TOKU,
  allyDmg: 0.4,
  friendsSend: 1,   // 12/08 act bot 三本で「斬り合う相手が少ない（13〜14分で8〜11人）」：段の始めに立花の三組が全部攻めに出て先に討ち切る → 本人に近い一組だけ
  minutes: 13,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 110,
  noMarch: true,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI / 2 },
  world: { seed: 1600, time: 'day', fogFar: 300 },
  sayu: {
    first: /黒田|細川|藤堂|京極|小早川|脇坂|朽木|福島|井伊|松平/,
    still: (name) => /石田三成|大谷吉継|宇喜多|家康/.test(name),
  },
  allies: [
    { name: '立花宗茂の手', at: off(SPAWN, 8, -6), list: [busho('立花宗茂'), uS(3), uA(8)] },
    { name: '立花の鉄砲衆', at: off(SPAWN, 4, 8), list: [busho('小野鎮幸', { horse: false }), uG(10)] },
    { name: '由布惟信の手', at: off(SPAWN, -8, 4), list: [busho('由布惟信'), uS(2), uA(8)] },
    // 12/15 kaito「これが石田の本陣？本陣ですかこれ」（幕の中が空の床几だけ）：床几に座る三成と、旗本・近習・使番の十二人（本物の兵。持ち場を離れない）
    ...(SASAO1215 ? [{ name: '石田三成の本陣', at: { x: AT.sasao.x - 4, z: AT.sasao.z + 9 }, face: Math.PI / 2, stay: true, flag: 'ishida', list: [busho('石田三成', { horse: false }), uS(6), uA(6)] }] : []),
  ],
  steps: [
    // M01 夜の雨の急行（筋書きの出来事①）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('夜の雨の急行', '大津を早く切り上げ、立花勢が関ヶ原へ着く')), dur: 12, heal: 0, say: [
      ['立花宗茂', '大津は開いた。夜のうちに関ヶ原へ着くぞ。遅れれば、戦は我らを待たぬ', 3.6],
      ['組頭', '雨で火縄を濡らすな。笹尾山はもう近い', 3]] },
    // M02 三成の本陣で戦況を聞く（出来事②）
    moveS(ISHIDA, '石田三成の本陣', '笹尾山の三成の本陣へ着き、戦の模様を聞く', [['組頭', '笹尾山の幕じゃ。宗茂様の後ろに付け', 3]], { r: 12, max: 110 }),
    { kind: 'rest', dur: 10, heal: 0, title: '立花宗茂、関ヶ原に着く', sub: '三成の本陣', say: [
      ['石田三成', '宗茂殿、よう間に合うてくだされた。松尾山の金吾の腹が読めぬ', 3.6],
      ['立花宗茂', 'ならば我らは大谷殿のそばに控えましょう。まずは夜明けの黒田・細川を止めまする', 3.6]] },
    // M03 立花の持ち場へ（出来事③の前）
    moveS(POST, '立花の持ち場', '立花の持ち場へ。笹尾山の南の麓に鉄砲を並べよ', [['小野鎮幸', '鉄砲は三段に構えよ。撃ち終えた者は後ろへ', 3.2]], { r: 12, max: 100 }),
    // M04 夜明けの黒田・細川の寄せを鉄砲の連射で押し返す（出来事③）
    holdS(POST, '立花の持ち場', '黒田・細川の寄せを、鉄砲の連射で押し返せ', '夜明けの寄せ', '霧の中から黒田と細川が来る',
      [['小野鎮幸', '放て！　次の段、構え！', 3], ['黒田の侍', '笹尾山へ寄せよ！　三成の首じゃ！', 3]],
      [wave(4, '見張り', '黒田の旗じゃ！', [foe('黒田長政の先手', KURO.x, KURO.z, [uS(2), uA(12)])]),
        wave(34, '組頭', '細川も来る！　連射を絶やすな！', [foe('細川忠興の手', KURO.x + 10, KURO.z + 20, [uS(2), uA(10), uG(3)])])],
      { dur: 75, limit: 110, reward: '黒田・細川の寄せを押し返した' }),
    // M05 黒田の二の手（出来事③の続き）
    fightS(off(POST, 16, -6), '黒田の二の手を、槍で押し返せ', '黒田の二の手', '後藤の手が柵へ迫る',
      [['由布惟信', '鉄砲の前へ出よ。槍で押し返す', 3]],
      [foe('黒田の二の手', POST.x + 16 * W + 10, POST.z - 6 * W - 6, [boss('黒田の侍大将'), uS(2), uA(12)])],
      { limit: 110, reward: '黒田の二の手を押し返した' }),
    restS([['立花宗茂', '黒田は退いた。これより大谷殿の陣へ移る。金吾から目を離すな', 3.4]], 0.4),
    // M06 大谷の陣へ移る（出来事④）
    moveS(OTANI_P, '大谷の陣', '大谷吉継の陣へ移り、松尾山に備えよ', [['組頭', '南の山が松尾山じゃ。一万五千が、まだ動かぬ', 3.2]], { r: 14, max: 130 }),
    // M07 大谷の陣の前の物見（出来事④・控え）
    holdS(OTANI_P, '大谷の陣', '大谷の陣の前で、藤堂・京極の物見を払え', '大谷のそばの控え', '松尾山はまだ動かない',
      [['大谷吉継', '宗茂殿が控えてくださるなら、この陣は崩れぬ', 3.4]],
      [wave(4, '見張り', '藤堂の物見じゃ！', [foe('藤堂の物見', OTANI_P.x + 24, OTANI_P.z - 10, [uS(1), uA(9)])]),
        wave(30, '組頭', '京極の手も寄せる！', [foe('京極の手', OTANI_P.x + 22, OTANI_P.z + 12, [uS(2), uA(8)])])],
      { dur: 60, limit: 100, reward: '大谷の陣の前の物見を払った' }),
    // M08 寝返り（出来事⑤・見せ場：立花の旗と鉄砲が横から入る）
    { kind: 'hold', at: SOUTH, label: '大谷の陣の横', obj: '小早川が山を下りた。大谷勢と並んで迎え撃て', r: 16, dur: 80, limit: 115, title: '小早川秀秋、寝返る', sub: '立花の鉄砲が横から入る',
      say: [['見張り', '松尾山の旗が……下りて来る！　こちらへじゃ！', 3.4], ['立花宗茂', '来たか、金吾。鉄砲、横から放て！　大谷殿を崩させるな', 3.6]],
      waves: [
        { t: 4, foes: [{ name: '小早川の先手', from: { x: SOUTH.x - 6, z: SOUTH.z + 16 }, list: [boss('松野主馬'), uS(2), uA(12)].map((e) => ({ ...e, o: { ...KOBA, ...(e.o || {}) } })) }] },
        { t: 36, say: ['大谷吉継', '平塚・戸田、踏みとどまれ！　立花の鉄砲が支えておる', 3.4], foes: [{ name: '小早川の二の手', from: { x: SOUTH.x + 10, z: SOUTH.z + 18 }, list: [uS(2), uA(12)].map((e) => ({ ...e, o: { ...KOBA, ...(e.o || {}) } })) }] }],
      reward: '小早川の寄せを大谷勢と並んで止めた' },
    // M09 脇坂・朽木の寝返り（出来事⑤の続き）
    fightS(off(SOUTH, 16, -4), '寝返った脇坂・朽木の手を、横から止めよ', '四家の寝返り', '脇坂・朽木・小川・赤座が続く',
      [['由布惟信', '脇坂も返った！　槍を揃えて横から突け', 3.2]],
      [foe('脇坂安治の手', SOUTH.x + 16 * W + 8, SOUTH.z - 4 * W + 10, [boss('脇坂の侍大将'), uS(2), uA(10)])],
      { later: [wave(30, '見張り', '朽木の手も来る！', [foe('朽木元綱の手', SOUTH.x + 16 * W + 14, SOUTH.z - 4 * W - 6, [uS(1), uA(9)])])], limit: 110, reward: '四家の寝返りを横から止めた' }),
    restS([['大谷吉継', '宗茂殿、この陣は持った。中央の宇喜多殿が危うい。行ってくだされ', 3.6]], 0.4),
    // M10 西軍の中央の崩れを防ぐ（出来事⑥の前）
    moveS(CENTER, '西軍の中央', '西軍の中央へ走れ。宇喜多の先手を支えよ', [['組頭', '明石殿の先手が押されておる。走れ', 3]], { r: 14, max: 110 }),
    fightS(CENTER, '崩れかけた中央で、福島の寄せを押し返せ', '中央の踏みとどまり', '福島正則の手が押す',
      [['明石全登', '立花の旗じゃ！　押し返せるぞ！', 3.2]],
      [foe('福島正則の手', CENTER.x + 14, CENTER.z - 4, [boss('福島の侍大将'), uS(2), uA(12)])],
      { later: [wave(32, '福島の侍', '新手を出せ！', [foe('福島の新手', CENTER.x + 18, CENTER.z + 12, [uS(2), uA(10)])])], limit: 115, reward: '中央で福島の寄せを押し返した' }),
    // M11 立花勢を率いて東軍の本陣の方へ反撃（出来事⑥）
    fightS(EAST, '立花勢と東へ押し出し、東軍の本陣の方へ迫れ', '立花の押し出し', '藤古川を東へ越える',
      [['立花宗茂', '今ぞ。東へ押せ。内府の本陣を揺らせ', 3.4]],
      [foe('井伊・松平の手', EAST.x + 12, EAST.z - 6, [uS(3), uA(12)]), foe('井伊の赤備え', EAST.x + 16, EAST.z + 10, [{ type: 'cavalry', n: 3 }, uS(1), uA(6)])],
      { limit: 115, reward: '東軍の本陣の方へ押し出した' }),
    // M12 締め：家康の退きを見届ける（結び）
    holdS(EAST, '藤古川の東の野', '藤古川の東の野を保ち、家康の退きを見届けよ', '家康の退き', '桃配山の金扇の馬印が下がる',
      [['見張り', '桃配山の金扇が……東へ下がってゆく！', 3.4]],
      [wave(4, '本多の侍', '内府様の退きを守れ！', [foe('本多忠勝の殿', EAST.x + 22, EAST.z - 2, [{ type: 'cavalry', n: 3 }, uS(1), uA(8)])])],
      { dur: 55, limit: 100, reward: '家康の退きを見届けた' }),
  ],
  win: {
    banner: '家康、桃配山から退く', sub: '立花の旗が、西軍の崩れを止めた', award: '立花勢と共に西軍の崩れを止めた',
    say: [['立花宗茂', '金吾は返ったが、西軍は崩れなんだ。勝ち負けは、まだこれからじゃ', 3.6],
      ['組頭', '大津から走った甲斐があった', 3]],
  },
});
// K651：徳川編の関ヶ原の地面・川・道・田・林をそのまま使う（getter も写すため descriptor ごと）。夜明けの寄せから始まる
if14_sekigahara.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(SEKI_WORLD));
// 陣立ての表（def.depth）を側を入れ替えて写す（t12 の sideDepth と同じ形）。共通の depth_real が本人の近くの備から本物の兵を立て、
//   関所の「本物の兵の山・敵の山が天王寺の物差しに届かない」（12/08 release_gate・気になる所）を埋める。元の戦の本物の隊に結んだ備（bind）は、この戦では居ないので出ない
const flipDepth = (d) => d && { ...d, A: { ...d.A, team: 1 }, ...(d.B ? { B: { ...d.B, team: 0 } } : {}) };
if14_sekigahara.depth = flipDepth(K06_DEPTH);   // 東軍 team 1・西軍 team 0
if14_sekigahara.timeslip = SEKI_TIMESLIP;
if14_sekigahara.moshimo = true;
{ const s0 = if14_sekigahara.setup; if14_sekigahara.setup = function* (rt) { yield* sekiField(rt, SASAO1215 ? { west: 0 } : {}); if (SASAO1215) jinSaku.install(rt, SEKI_AT); s0?.call(this, rt); }; }
// 12/15：三成は床几に座ったまま（旗本は本陣の守り〔honjin_guard〕で寄る敵を受ける）
{ const u0 = if14_sekigahara.update; if14_sekigahara.update = function (rt, dt, ...a) {
  const r = u0?.call(this, rt, dt, ...a);
  if (SASAO1215) {
    const F = rt.flags; if (F._mitsu === undefined) F._mitsu = rt.army?.units.find((u) => u.name === '石田三成') || null;
    const u = F._mitsu, SEAT = { x: AT.sasao.x - 4, z: AT.sasao.z - 5.4 };
    // 床几の上に座らせたまま（隊の並びは大将を列の後ろへ置くので、幕の西の外へ十七m 出ていた）。旗本の組の要も幕の前に留める
    if (u?.alive) { u._crouch = true; u.noTarget = true; if (Math.hypot(u.pos.x - SEAT.x, u.pos.z - SEAT.z) > 1.2) { u.pos.x = SEAT.x; u.pos.z = SEAT.z; u.pos.y = rt.world.heightAt(SEAT.x, SEAT.z); } u.heading = Math.PI / 2; }
    const g = u?.group; if (g && !g.routed && g.order !== 'attack') { g.anchor.x = SEAT.x + 9; g.anchor.z = SEAT.z + 2; g.order = 'hold'; g.width = 4; }
  }
  return r;
}; }
// K781：北天満山の前（小西と田中・筒井）と、大谷の陣の前（平塚・戸田と藤堂・京極）で、左右にも組み合う軍勢を
{ const s1 = if14_sekigahara.setup; if14_sekigahara.setup = function* (rt) {
  yield* s1.call(this, rt);
  sideClash(rt, { x: -610, z: -20, facing: Math.PI / 2, w: 58, seed: 1401 }, { flag: 'konishi', armor: 0x2a2622, count: 640, guns: true }, { flag: 'kuroda', armor: 0x22201e, count: 820, guns: true });
  sideClash(rt, { x: -520, z: 200, facing: Math.PI / 2, w: 56, seed: 1402 }, { flag: 'otani', armor: 0x2a2622, count: 560 }, { flag: 'todo', armor: 0x22201e, count: 760, bows: true });
}; }
// 12/15 kaito（関ヶ原らしさ「笹尾山・天満山・松尾山・南宮山・桃配山の陣が地図で分かるように」）：徳川編 k06 の地図の山と道（mapLand）を写す
if (!if14_sekigahara.mapLand) if14_sekigahara.mapLand = K06DEF.mapLand;
export default if14_sekigahara;
