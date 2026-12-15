// ======================================================================
// もしも編 十三戦目「関ヶ原、寝返らぬ秀秋」（慶長五年〔1600〕九月十五日・もしも）（K664・K671・docs/chapter_if.md の頭の 13）
//   史実：小早川秀秋が寝返って大谷勢を崩し、南宮山の毛利は動かなかった（『関原軍記大成』ほか）。
//   もしも：秀秋は西軍に踏みとどまり、松尾山を下って東軍の横を突く。南宮山の毛利も動き、東軍は前と後ろから押される。
//   自分：東軍の足軽・福島正則の組（kaito の筋書き）。勝ち負けは決めつけない（もしもの戦は遊びで決まる）。
//
// 作り（12/14 kaito「if のこういうのも、ちゃんと複製でやってるよね」）：本編の関ヶ原のうち一番出来の良い徳川編 k06（b_k06_sekigahara.js）を写す。
//   地面・川・道・田・林・桃配山の本陣・前線・宇喜多の厚い陣は sekiField と SEKI_WORLD、陣立ては k06 の DEPTH、布陣の表は FUJIN.k06 を写した FUJIN.if13
//   （小早川の備だけ西軍のまま）。本編を直せば、このもしもにも入る（import で使い回す）。if14（立花の到着）と同じ型で、側は入れ替えない（東軍＝team 0）。
//   前の版（単独の関ヶ原 b_sekigahara.js を丸ごと呼ぶ形）は git の 12/14 より前。
// 出来事（筋書きの六つ）：①霧の晴れ際に宇喜多と撃ち合う ②笹尾山へ向け福島隊と前線を押し上げる ③松尾山の小早川が西軍として下る
//   ④福島勢の横で小早川の寄せを受け止める ⑤南宮山の毛利が動いた報せ→家康の本陣へ急ぐ ⑥本陣の退き口を守り、東軍を中山道へ落とす。
// 布陣は docs/fujin/if13_sekigahara.md（元は docs/fujin/k06_sekigahara.md）。旅の紙 docs/journey/if13_sekigahara.md。
// ======================================================================
import { uS, uA, uG, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { isEn, addEn } from './i18n.js';
import { fightS, holdS, moveS, restS, wave, foe, boss } from './house_steps.js';
import { sekiField, SEKI_WORLD, SEKI_TIMESLIP, SEKI_AT, k06_sekigahara as K06DEF } from './b_k06_sekigahara.js';   // 徳川編の関ヶ原の戦場をそのまま使う（素材は写さない）
import { BATTLE_ASSETS } from './asset_manifest.js';
import { DEPTH as K06_DEPTH } from './k06/depth_plan.js';   // 徳川編 k06 の陣立ての表（A 東軍・B 西軍）

if (BATTLE_ASSETS.k06_sekigahara) BATTLE_ASSETS.if13_sekigahara = BATTLE_ASSETS.k06_sekigahara;

const AT = SEKI_AT;
const W = 1.6;   // k06 の K824 の広げ（座標の差を同じ倍で書く・if14 と同じ）
const off = (o, dx, dz) => ({ x: o.x + dx * W, z: o.z + dz * W });
// ---- 場所（k06 の座標から）。福島正則の陣（春日神社の前）→ 宇喜多の先手の前 → 福島の陣の南の横（松尾山に向く）→ 陣場野の家康の本陣 ----
const SPAWN = off(AT.fuku, 14, 6);              // 福島の陣の後ろ（東）
const FRONT = off(AT.fuku, -18, -2);            // 宇喜多と撃ち合う福島の前
const PUSH = off(AT.fuku, -40, -8);             // 笹尾山へ向けて押し上げる所（宇喜多の先手の手前）
const UKF = AT.ukitaF;                          // 宇喜多の先手（明石全登）
const FLANK = off(AT.fuku, -14, 38);            // 福島の陣の南の横（小早川を受け止める所）
const KOBA_IN = off(FLANK, -22, 30);            // 小早川の先手が下りて来る口（松尾山の方）
const HQ = off(AT.ieyasu1, 0, 8);               // 家康の本陣（陣場野・前へ出た本陣）
const MORI_IN = off(HQ, 30, 34);                // 南宮山の吉川・毛利の先手（南東から）
const KOBA_CHASE = off(HQ, -34, 26);            // 追って来る小早川の手（南西から）
const FUKU = { flag: 'fukushima', armor: 0x24201c };
const UKITA = { flag: 'ukita', armor: 0x2a2622 };
const KOBA = { flag: 'kobayakawa', armor: 0x2a2622 };
const MORI = { flag: 'mori', armor: 0x2a2826 };
const dress = (list, lk) => list.map((e) => ({ ...e, o: { ...lk, ...(e.o || {}) } }));

if (isEn()) addEn([
  ['関ヶ原、寝返らぬ秀秋', 'Sekigahara: Hideaki Stays Loyal'], ['美濃国 関ヶ原（もしも）', 'Sekigahara, Mino (What if)'],
  ['霧の晴れ際', 'As the fog lifts'], ['福島の手が宇喜多と撃ち合う', 'Fukushima\'s men trade fire with the Ukita'],
  ['福島の前で、宇喜多勢と鉄砲を撃ち合え', 'In front of Fukushima, trade gunfire with the Ukita'],
  ['笹尾山へ向け、福島隊と前線を押し上げよ', 'Push the line up toward Sasao with the Fukushima men'],
  ['松尾山の旗が下りて来る。福島の陣の南の横へ走れ', 'The Matsuo banners are coming down. Run to the south flank of Fukushima\'s camp'],
  ['福島勢の横で、小早川勢の寄せを受け止めよ', 'Beside the Fukushima men, stop the Kobayakawa attack'],
  ['南宮山の毛利が動いた。家康の本陣へ急げ', 'The Mori on Nangu have moved. Hurry to Ieyasu\'s headquarters'],
  ['家康の本陣の退き口を守り、東軍を中山道へ落とせ', 'Guard the retreat from Ieyasu\'s headquarters and get the Eastern army onto the Nakasendo'],
  ['小早川秀秋、西軍に留まる', 'Kobayakawa Hideaki stays with the West'], ['松尾山を下り、東軍の横へ', 'He comes down Matsuo onto the Eastern flank'],
  ['南宮山の毛利、動く', 'The Mori on Nangu move'], ['東軍は前と後ろから押される', 'The Eastern army is pressed from front and rear'],
  ['家康、関ヶ原を脱す', 'Ieyasu escapes Sekigahara'], ['東軍は中山道で立て直す', 'The Eastern army regroups on the Nakasendo'],
  ['宇喜多の先手', 'Ukita vanguard'], ['明石全登の手', 'Akashi Teruzumi\'s men'], ['小早川の先手', 'Kobayakawa vanguard'], ['稲葉正成の二の手', 'Inaba Masanari\'s second wave'],
  ['吉川・毛利の先手', 'Kikkawa and Mori vanguard'], ['追い迫る小早川の手', 'Pursuing Kobayakawa men'],
  ['福島の陣の前', 'Before Fukushima\'s camp'], ['福島の陣の南の横', 'South flank of Fukushima\'s camp'], ['家康の本陣', 'Ieyasu\'s headquarters'],
]);

export const if13_sekigahara = lightBattle({
  id: 'if13_sekigahara',
  date: '慶長五年（1600）九月十五日　霧の朝　美濃国 関ヶ原（もしも）',
  intro: '霧が晴れ始めた関ヶ原。福島正則の組の足軽として、宇喜多の大軍と向き合う。松尾山の小早川は、まだ動かない。',
  history: '史実では、小早川秀秋が寝返り、南宮山の毛利は動かなかった。もしも秀秋が西軍に踏みとどまり、松尾山を下って東軍の横を突いたら――南宮山の毛利も動き、東軍は前と後ろから押される。勝ち負けは遊びで決まる。',
  sides: { a: { name: '東軍', mon: 'tokugawa', faction: 'tokugawa' }, b: { name: '西軍', mon: 'ishida', faction: 'ishida' } },
  force: { a: 75000, b: 100000, la: 0.06, lb: 0.05 },
  allyLook: FUKU, foeLook: UKITA,
  allyDmg: 0.4,
  friendsSend: 1,
  minutes: 13,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 110,
  noMarch: true,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: { seed: 1600, time: 'day', fogFar: 300 },
  sayu: {
    first: /宇喜多|明石|小早川|稲葉|松野|吉川|毛利|平岡/,
    still: (name) => /石田三成|大谷吉継|宇喜多秀家|家康/.test(name),
  },
  allies: [
    { name: '福島正則の手', at: off(SPAWN, -6, -6), list: [busho('福島正則'), uS(3), uA(10)] },
    { name: '福島の鉄砲衆', at: off(SPAWN, -4, 6), list: [busho('可児才蔵', { horse: false }), uG(10)] },
    { name: '福島の槍組', at: off(SPAWN, 6, 2), list: [uS(2), uA(10)] },
  ],
  steps: [
    // ① 霧の晴れ際に宇喜多と鉄砲を撃ち合う
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('霧の晴れ際', '福島の手が宇喜多と撃ち合う')), dur: 10, heal: 0, say: [
      ['福島正則', '先手は我ら福島ぞ。井伊に抜け駆けされて黙っておれるか', 3.4],
      ['組頭', '霧の向こうに児の字の旗……宇喜多じゃ。火縄を濡らすな', 3]] },
    holdS(FRONT, '福島の陣の前', '福島の前で、宇喜多勢と鉄砲を撃ち合え', '霧の中の撃ち合い', '宇喜多の大軍が寄せる',
      [['可児才蔵', '放て！　次の段、構え！', 3], ['宇喜多の侍', '福島を押し返せ！', 3]],
      [wave(4, '見張り', '宇喜多の先手じゃ！', [foe('宇喜多の先手', FRONT.x - 26, FRONT.z - 4, [uS(2), uA(12), uG(3)])]),
        wave(34, '組頭', '明石の手も来る！　連射を絶やすな！', [foe('明石全登の手', FRONT.x - 30, FRONT.z + 12, [boss('明石の侍大将'), uS(2), uA(12)])])],
      { dur: 75, limit: 110, reward: '宇喜多の寄せを撃ち返した' }),
    // ② 笹尾山の石田陣へ向け、福島隊と前線を押し上げる
    fightS(PUSH, '笹尾山へ向け、福島隊と前線を押し上げよ', '前線の押し上げ', '宇喜多の先手を押す',
      [['福島正則', '押せ！　宇喜多を笹尾山の前まで押し返す', 3.2]],
      [foe('宇喜多の二の手', PUSH.x - 16, PUSH.z - 4, [boss('宇喜多の侍大将'), uS(2), uA(14)])],
      { later: [wave(30, '見張り', '新手が来る！', [foe('宇喜多の新手', PUSH.x - 20, PUSH.z + 10, [uS(2), uA(10)])])], limit: 115, reward: '前線を押し上げた' }),
    // ③ 松尾山の小早川が西軍として下る（見せ場の前ぶれ）
    { kind: 'rest', dur: 10, heal: 0.3, title: '小早川秀秋、西軍に留まる', sub: '松尾山を下り、東軍の横へ', say: [
      ['足軽', '松尾山の旗が……こちらへ下りてくる！', 3.4],
      ['福島の侍', '小早川は寝返らぬ！　西軍のまま、我らの横を突く気じゃ！', 3.4]] },
    moveS(FLANK, '福島の陣の南の横', '松尾山の旗が下りて来る。福島の陣の南の横へ走れ', [['福島正則', '槍を南へ向けよ！　横を固めよ！', 3.2]], { r: 12, max: 110 }),
    // ④ 福島勢の横で小早川の寄せを受け止める
    { kind: 'hold', at: FLANK, label: '福島の陣の南の横', obj: '福島勢の横で、小早川勢の寄せを受け止めよ', r: 16, dur: 80, limit: 115, title: '小早川の寄せ', sub: '一万五千が松尾山を下る',
      say: [['組頭', '来たぞ、違い鎌の旗じゃ！', 3], ['福島正則', '一歩も退くな！　ここを抜かれれば福島の背が割れる', 3.4]],
      waves: [
        { t: 4, foes: [{ name: '小早川の先手', from: { x: KOBA_IN.x, z: KOBA_IN.z }, list: dress([boss('松野主馬'), uS(4), uA(20), uG(4)], KOBA) }] },
        { t: 30, say: ['見張り', '二の手じゃ！　稲葉の旗も下りて来る！', 3], foes: [{ name: '稲葉正成の二の手', from: { x: KOBA_IN.x + 14, z: KOBA_IN.z + 8 }, list: dress([boss('稲葉正成'), uS(3), uA(16)], KOBA) }] }],
      reward: '小早川の寄せを受け止めた' },
    // ⑤ 南宮山の毛利が動いた報せ → 家康の本陣へ
    { kind: 'rest', dur: 8, heal: 0.3, title: '南宮山の毛利、動く', sub: '東軍は前と後ろから押される', say: [
      ['伝令', '南宮山の毛利勢が山を下った由！　内府様の背が危のうござる！', 3.6],
      ['福島正則', '本陣へ走れ！　金扇の馬印を倒させるな！', 3.2]] },
    moveS(HQ, '家康の本陣', '南宮山の毛利が動いた。家康の本陣へ急げ', [['組頭', '陣場野の金扇じゃ。走れ', 3]], { r: 14, max: 150 }),
    // ⑥ 本陣の退き口を守り、東軍を中山道へ落とす（見せ場：金扇の馬印を支える）
    holdS(HQ, '家康の本陣', '家康の本陣の退き口を守り、東軍を中山道へ落とせ', '金扇の馬印', '内府様が中山道へ出られるまで',
      [['家康の旗本', '金扇の馬印を支えよ！　内府様が中山道へ出られるまで！', 3.4], ['吉川広家', '内府の首は目の前ぞ！　金扇を倒せ！', 3.2]],
      [wave(4, '見張り', '南東から吉川・毛利！', [foe('吉川・毛利の先手', MORI_IN.x, MORI_IN.z, dress([boss('吉川広家'), uS(4), uA(20), uG(4)], MORI))]),
        wave(28, '旗本の侍大将', '南西からも小早川の手！　槍を揃えよ！', [foe('追い迫る小早川の手', KOBA_CHASE.x, KOBA_CHASE.z, dress([boss('平岡頼勝'), uS(3), uA(14)], KOBA))])],
      { dur: 90, limit: 120, reward: '家康の退き口を守り抜いた' }),
  ],
  win: {
    banner: '家康、関ヶ原を脱す', sub: '東軍は中山道で立て直す', award: '家康の退き口を守り抜いた',
    say: [['家康の旗本', '内府様、中山道へ抜けられた！　東軍は立て直せるぞ', 3.6], ['福島正則', '小早川め……この借りは必ず返す', 3]],
  },
});
// 徳川編の関ヶ原の地面・川・道・田・林をそのまま使う（getter も写すため descriptor ごと）
if13_sekigahara.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(SEKI_WORLD));
// 陣立ての表（def.depth）は k06 のまま（側を入れ替えない・東軍 team 0）。共通の depth_real が本人の近くの備から本物の兵を立てる
if13_sekigahara.depth = K06_DEPTH;
if13_sekigahara.timeslip = SEKI_TIMESLIP;
if13_sekigahara.moshimo = true;
{ const s0 = if13_sekigahara.setup; if13_sekigahara.setup = function* (rt) { yield* sekiField(rt); s0?.call(this, rt); }; }

// 12/15 kaito（関ヶ原らしさ「笹尾山・天満山・松尾山・南宮山・桃配山の陣が地図で分かるように」）：徳川編 k06 の地図の山と道（mapLand）を写す
if (!if13_sekigahara.mapLand) if13_sekigahara.mapLand = K06DEF.mapLand;
export default if13_sekigahara;
