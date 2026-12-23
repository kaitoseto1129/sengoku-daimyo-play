// もしも編 十一戦目「小牧、和睦なき決戦」（天正十二年〔1584〕・もしも）。軽い型（light_battle.js）・K664・docs/chapter_if.md の頭の 11
//   史実：小牧・長久手の戦いは局地の戦の後、織田信雄が秀吉と講和し（十一月）、大きな決戦にはならなかった。
//   もしも：信雄が講和せず、秀吉も小牧山の徳川の本陣を落とすまで攻める。両軍が小牧山の周りへ主力を集め、最後の総攻めに入る。
//   自分：徳川の足軽・小牧山の守り（kaito の筋書き・奥平信昌の手）。勝ち負けは決めつけない（もしもの戦は遊びで決まる）。
//   作り直さず豊臣編 t03（b_t03_komaki.js）の戦場（world：濃尾の田と畦・小牧山の独立峰・二重堀の空堀・楽田城の堀・五条川・道）を使い回す。
//   豊臣編は羽柴の側（楽田・二重堀の砦）の戦なので、この戦は側を入れ替えて小牧山の北の麓から始める。持ち場は t03 の座標（小牧山・家康の本陣・堀の前の野・楽田）から。
//   段は docs/requirements/小牧、和睦なき決戦（もしも）_15分設計.md の十任務（M1〜M10）の数と長さに、kaito の筋書きの六つの出来事
//   （朝の鉄砲を受ける→竹束を焼く→本多と打って出る→信雄の持ち場を塞ぐ→夜討ち→千成瓢箪を押し返す・見せ場は五条川の岸）を当てた。
//   龍泉寺川は t03 の戦場の外なので、見せ場は同じ東の川筋の五条川の岸に置いた（旅の紙 docs/journey/if11_komaki.md）。
import { uS, uA, uG, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { isEn, addEn } from './i18n.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { t03_komaki } from './b_t03_komaki.js';
import { BATTLE_ASSETS } from './asset_manifest.js';
import { T03_DEPTH } from './t03_komaki/depth.js';   // 豊臣編 t03 の陣立ての表（A 羽柴・B 徳川と信雄）
import { wideOf } from './field_wide.js';

if (BATTLE_ASSETS.t03_komaki) BATTLE_ASSETS.if11_komaki = BATTLE_ASSETS.t03_komaki;

// ---- 場所（t03 の座標。北が −z＝楽田・犬山、南が +z＝小牧山） ----
// 12/09 クラウドせ：t03 が K834 で広がり（wideOf('t03_komaki')＝1.6・地面・小牧山・楽田・五条川・陣立てが倍）、この戦の持ち場が前の座標のままで
//   土塁・竹束の田・信雄の持ち場・楽田の陣・五条川の岸が地面とずれた（本陣が小牧山の麓から60m 北の田の中・夜討ちが楽田の陣の70m 南）→ t03 と同じ倍を掛ける（?k824=t03_komaki で前）
const KW = wideOf('t03_komaki'), W = (x, z) => ({ x: x * KW, z: z * KW });
const SPAWN = W(-100, 92);      // 家康・信雄の本陣（小牧山の北の麓）の前
const DORUI = W(-96, 74);       // 小牧山の北の土塁と堀（朝の鉄砲を受ける所）
const TAKE = W(-84, 52);        // 堀の前の田（竹束が寄る所）
const SALLY = W(-58, 30);       // 本多忠勝と打って出る野（二重堀の砦の空堀の南）
const NOBU = W(-42, 96);        // 信雄の持ち場（小牧山の東の裾）
const NIGHT = W(6, -58);        // 楽田の陣の東の外（夜討ち。楽田城の堀は x −4 より西）
const PUSH = W(12, -14);        // 田の道（羽黒への道）の上
const RIVER = W(22, 78);        // 五条川の西の岸（見せ場）
const TOKU = { flag: 'tokugawa', armor: 0x22201e };
const HASHIBA = { flag: 'toyotomi', armor: 0x3a2a1e };   // 羽柴（豊臣編 t03 と同じ旗）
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
const dr = (list, look = HASHIBA) => list.map((e) => ({ ...e, o: { ...look, ...(e.o || {}) } }));

if (isEn()) addEn([
  ['小牧、和睦なき決戦', 'Komaki: No Peace, Final Battle'], ['尾張国 小牧山（もしも）', 'Mount Komaki, Owari (What if)'],
  ['和睦の使いは来ない', 'No envoy for peace comes'], ['秀吉は小牧山を落とすまで攻める', 'Hideyoshi will attack until Komaki falls'],
  ['小牧山の土塁で、朝の鉄砲を受けよ', 'On the Komaki earthworks, withstand the morning gunfire'],
  ['二重の堀を埋めに来る竹束の手を焼き払え', 'Burn out the bamboo-shield men filling the double moat'],
  ['本多忠勝の騎馬と、堀の外へ打って出よ', 'Sally out beyond the moat with Honda Tadakatsu\'s horsemen'],
  ['信雄の持ち場が崩れた。走って塞げ', 'Nobukatsu\'s post has broken. Run and close the gap'],
  ['夜討ちの支度。楽田の陣の東へ忍べ', 'Prepare the night raid. Creep to the east of the Gakuden camp'],
  ['井伊の赤備えと、楽田の陣へ夜討ちをかけよ', 'With Ii\'s red army, raid the Gakuden camp by night'],
  ['秀吉の千成瓢箪を、田の道の向こうまで押し返せ', 'Push Hideyoshi\'s gourd standard back beyond the field road'],
  ['本多忠勝と並び、五条川の岸で大軍を前に立て', 'Stand with Honda Tadakatsu on the Gojo bank before the great army'],
  ['秀吉、大坂へ退く', 'Hideyoshi withdraws to Osaka'], ['小牧山は落ちなかった', 'Mount Komaki did not fall'],
]);

export const if11_komaki = lightBattle({
  id: 'if11_komaki',
  date: '天正十二年（1584）　朝〜夜〜朝　尾張国 小牧山（もしも）',
  intro: '信雄は講和しなかった。秀吉は小牧山を落とすまで攻める。あなたは徳川の足軽。小牧山の土塁を守る。',
  history: '史実では、小牧・長久手の戦いは局地の戦の後、織田信雄が秀吉と講和し、大きな決戦にはならなかった。もしも信雄が講和せず、秀吉が小牧山を落とすまで攻めたら。勝ち負けは遊びで決まる。',
  sides: { a: { name: '徳川・織田信雄', mon: 'tokugawa', faction: 'tokugawa' }, b: { name: '羽柴秀吉の軍', mon: 'toyotomi', faction: 'toyotomi' } },
  force: { a: 30000, b: 90000, la: 0.04, lb: 0.04 },
  allyLook: TOKU, foeLook: HASHIBA,
  allyDmg: 0.4,
  minutes: 13,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 110,
  noMarch: true,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },   // 北（楽田）を向く
  world: { seed: 15843, time: 'morning' },   // 下で t03 の world に置き換える
  sayu: {
    first: /羽柴|竹束|堀|池田|森|秀吉の旗本|楽田/,
    still: (name) => /徳川家康|織田信雄|豊臣秀吉|羽柴秀吉/.test(name),
  },
  allies: [
    { name: '奥平信昌の手', at: { x: SPAWN.x - 10, z: SPAWN.z - 6 }, list: [busho('奥平信昌'), uS(2), uA(10)] },
    { name: '本多忠勝の騎馬', at: { x: SPAWN.x + 12, z: SPAWN.z - 8 }, list: [busho('本多忠勝'), { type: 'cavalry', n: 3 }, uS(2), uA(6)] },
    { name: '徳川の鉄砲衆', at: { x: DORUI.x + 6, z: DORUI.z + 4 }, list: [uS(1), uG(8)] },
  ],
  steps: [
    // M1・M2 要塞の対陣と大軍の威圧（和睦の使いは来ない＝IF の分かれ目）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('和睦の使いは来ない', '秀吉は小牧山を落とすまで攻める')), dur: 12, heal: 0, say: [
      ['組頭', '北を見よ。楽田から二重堀まで、羽柴の旗で野が埋まっておる。八万とも十万とも', 3.6],
      ['奥平信昌', '信雄様は和を結ばぬと決められた。……ならば、この山で受けるまでじゃ', 3.6]] },
    // M3 朝の鉄砲を受ける（出来事①）
    holdS(DORUI, '小牧山の土塁', '小牧山の土塁で、朝の鉄砲を受けよ', '朝の鉄砲', '羽柴の鉄砲が堀の前へ並ぶ',
      [['見張り', '鉄砲が並んだ！　伏せよ！', 3], ['組頭', '土塁から顔を出すな。撃ち終えたら槍で迎えよ', 3.2]],
      [wave(4, '羽柴の侍', '土塁へ寄せよ！', [foe('羽柴の先手', DORUI.x + 10, DORUI.z - 34, dr([uS(2), uA(10), uG(3)]))]),
        wave(36, '見張り', '二の手が堀へ寄る！', [foe('羽柴の二の手', DORUI.x - 12, DORUI.z - 36, dr([uS(2), uA(10)]))])],
      { dur: 75, limit: 110, reward: '土塁で朝の鉄砲を受けた' }),
    // M4 竹束を焼く（出来事②）
    fightS(TAKE, '二重の堀を埋めに来る竹束の手を焼き払え', '竹束', '竹束を押して堀を埋めに来る',
      [['組頭', '竹束の後ろに回れ！　火を付けよ', 3]],
      [foe('竹束の手', TAKE.x + 6, TAKE.z - 12, dr([boss('羽柴の組頭'), uS(1), uA(10), uG(3)]))],
      { later: [wave(28, '見張り', '竹束がもう一列！', [foe('竹束の二列目', TAKE.x - 10, TAKE.z - 16, dr([uS(1), uA(8)]))])], limit: 110, reward: '竹束の手を焼き払った' }),
    restS([['本多忠勝', '堀の外の羽柴が乱れた。打って出るぞ。わしの馬に続け', 3.4]], 0.4),
    // M5 本多忠勝と打って出る（出来事③）
    fightS(SALLY, '本多忠勝の騎馬と、堀の外へ打って出よ', '打って出る', '本多忠勝の騎馬が羽柴の前線を崩す',
      [['本多忠勝', '退くな、押せ！　羽柴の陣を一つ崩して戻る', 3.2]],
      [foe('羽柴の前線', SALLY.x + 6, SALLY.z - 10, dr([boss('池田の侍大将'), uS(2), uA(12)]))],
      { later: [wave(32, '見張り', '森の手が横から来る！', [foe('森長可の手', SALLY.x + 18, SALLY.z - 4, dr([uS(2), uA(10)], { flag: 'mori', armor: 0x2a2622 }))])], limit: 115, reward: '本多と打って出て羽柴の前線を崩した' }),
    // M6・M7 第二波と山の東の裾（出来事④：信雄の持ち場が崩れる）
    moveS(NOBU, '信雄の持ち場', '信雄の持ち場が崩れた。走って塞げ', [['使番', '信雄様の持ち場が破られた！　東の裾じゃ！', 3.2]], { r: 12, max: 100 }),
    holdS(NOBU, '信雄の持ち場', '信雄の持ち場が崩れた。走って塞げ', '東の裾', '羽柴の第二波が山の東へ回る',
      [['織田信雄', '済まぬ、押し込まれた！　徳川の衆、頼む！', 3.2]],
      [wave(4, '見張り', '秀吉の旗本の直衛じゃ！', [foe('羽柴の第二波', NOBU.x + 22, NOBU.z - 22, dr([uS(3), uA(12)]))]),
        wave(36, '組頭', '後詰も来る！　塞げ！', [foe('羽柴の後詰', NOBU.x + 26, NOBU.z - 4, dr([uS(2), uA(10)]))])],
      { dur: 75, limit: 115, reward: '信雄の持ち場を塞いだ' }),
    // M8 夜の攻勢（出来事⑤：夜討ち）
    { kind: 'rest', fn: (r) => { r.after(1, () => r.banner('夜討ち', '井伊の赤備えと、楽田の陣へ')); }, dur: 10, heal: 0.4, say: [
      ['井伊直政', '昼に攻めあぐねた秀吉は、夜も攻めて来る。その前に、こちらから楽田を突く', 3.6],
      ['組頭', '松明は持つな。月明かりで行く', 3]] },
    moveS(NIGHT, '楽田の陣の東', '夜討ちの支度。楽田の陣の東へ忍べ', [['井伊直政', '声を立てるな。陣の東の幕を破る', 3]], { r: 12, max: 120 }),
    fightS(NIGHT, '井伊の赤備えと、楽田の陣へ夜討ちをかけよ', '夜討ち', '楽田の陣の幕の内へ斬り込む',
      [['井伊の侍', '斬り込め！　秀吉の陣を騒がせよ！', 3]],
      [foe('楽田の陣の番', NIGHT.x - 4, NIGHT.z - 16, dr([boss('羽柴の番頭'), uS(2), uA(12)]))],
      { later: [wave(30, '見張り', '陣が起きた！　新手じゃ！', [foe('楽田の新手', NIGHT.x + 12, NIGHT.z - 20, dr([uS(2), uA(10)]))])], limit: 115, reward: '楽田の陣へ夜討ちをかけた' }),
    // 12/08 act bot：本人の段は 527 秒で済み、残りは共通の逆寄せだった → 夜討ちから退く道で追手を払う段を足す（待つ秒は延ばさない）
    holdS(W(-16, -30), '田の道の口', '夜討ちから退き、追って来る羽柴の手を払え', '退き', '楽田の陣が追手を出す',
      [['井伊直政', '深追いはせぬ。追手を払いながら小牧へ戻る', 3.2]],
      [wave(4, '見張り', '追手じゃ！', [foe('楽田の追手', -10 * KW, -62 * KW, dr([uS(2), uA(12)]))]),
        wave(32, '組頭', '騎馬も来る！　槍を揃えよ', [foe('羽柴の騎馬', 8 * KW, -56 * KW, dr([{ type: 'cavalry', n: 3 }, uS(1), uA(8)]))])],
      { dur: 70, limit: 110, reward: '追手を払って退いた' }),
    // M9 最後の総攻め（出来事⑥：千成瓢箪を押し返す）
    fightS(PUSH, '秀吉の千成瓢箪を、田の道の向こうまで押し返せ', '最後の総攻め', '夜明け、羽柴が全線で寄せる',
      [['組頭', '千成瓢箪が見えるぞ！　田の道の向こうへ押し返せ！', 3.4]],
      [foe('秀吉の旗本', PUSH.x + 4, PUSH.z - 14, dr([boss('秀吉の旗本の侍大将'), uS(3), uA(12)]))],
      { later: [wave(32, '見張り', '黄母衣衆じゃ！', [foe('黄母衣衆', PUSH.x + 16, PUSH.z - 10, dr([{ type: 'cavalry', n: 3 }, uS(1), uA(8)]))])], limit: 120, reward: '千成瓢箪を田の道の向こうへ押し返した' }),
    // M10 見せ場：本多忠勝と川の岸に立つ（結び）
    holdS(RIVER, '五条川の岸', '本多忠勝と並び、五条川の岸で大軍を前に立て', '川の岸', '本多忠勝が馬を止め、大軍を見据える',
      [['本多忠勝', 'ここで止まれ。……見よ、あの大軍が、この川を渡れずにおる', 3.6]],
      [wave(4, '見張り', '川を渡る手がある！', [foe('渡る羽柴の手', RIVER.x + 26, RIVER.z - 4, dr([uS(2), uA(10)]))]),
        wave(34, '組頭', 'もう一手！　岸を譲るな', [foe('羽柴の殿', RIVER.x + 28, RIVER.z + 14, dr([uS(2), uA(8)]))])],
      { dur: 70, limit: 110, reward: '本多忠勝と川の岸に立った' }),
  ],
  win: {
    banner: '秀吉、大坂へ退く', sub: '小牧山は落ちなかった', award: '和睦なき総攻めの中、小牧山を守り抜いた',
    say: [['本多忠勝', '秀吉は退いた。だが、あの男は必ずまた来る', 3.4],
      ['組頭', '山は残った。傷の者を後ろへ運べ', 3]],
  },
});
// 豊臣編 t03 の地面（田と畦・小牧山・二重堀の空堀・楽田城の堀・五条川・道・林）をそのまま使う（getter も写すため descriptor ごと）
if11_komaki.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(t03_komaki.world));
// 逃げる先を入れ替える（豊臣編は羽柴が本人の側。ここは羽柴 team 1 が北の楽田・犬山へ、徳川 team 0 が南の小牧山の後ろへ）
if11_komaki.world.fleeOut = (x, z, team) => (team === 1 ? z < -150 * KW || x > 170 * KW : z > 170 * KW);
// 陣立ての表（def.depth）を側を入れ替えて写す（t12 の sideDepth と同じ形）。共通の depth_real が本人の近くの備から本物の兵を立て、
//   関所の「本物の兵の山・敵の山が天王寺の物差しに届かない」（12/08 release_gate・気になる所）を埋める。元の戦の本物の隊に結んだ備（bind）は、この戦では居ないので出ない
const flipDepth = (d) => d && { ...d, A: { ...d.A, team: 1 }, ...(d.B ? { B: { ...d.B, team: 0 } } : {}) };
if11_komaki.depth = flipDepth(T03_DEPTH);   // 羽柴 team 1・徳川と信雄 team 0
if11_komaki.moshimo = true;
// 信雄の持ち場の段（段5）が済んだら夜（夜討ち）、夜討ちから退く段（段8）が済んだら朝（最後の総攻め）
{ const u0 = if11_komaki.update; if11_komaki.update = function (rt, dt) {
  u0?.call(this, rt, dt);
  const F = rt.flags, n = F.step || 0;
  // 12/21 遊んだ人の声 P22「急に暗くなり夜になる」：朝から夜へ一気に替えず、信雄の持ち場の段（段3〜）で夕へ九十秒かけて移ろわせてから夜へ
  if (!F.if11Dusk && n >= 3 && !/[?&]k1221dusk=0(&|$)/.test(location.search)) { F.if11Dusk = true; rt.world.setTime?.('dusk'); }
  if (!F.if11Night && n >= 5) { F.if11Night = true; rt.world.setTime?.('night'); }
  if (!F.if11Dawn && n >= 8) { F.if11Dawn = true; rt.world.setTime?.('morning'); }
}; }
// K781：西（小牧山の西の野・徳川の手と羽柴の寄せ）と東（信雄の手と羽柴の寄せ）で、左右にも組み合う軍勢を
{ const s0 = if11_komaki.setup; if11_komaki.setup = function (rt) {
  s0.call(this, rt);
  sideClash(rt, { ...W(-160, 30), facing: Math.PI, w: 56, seed: 1101 }, { flag: 'tokugawa', armor: 0x22201e, count: 520, guns: true }, { flag: 'toyotomi', armor: 0x3a2a1e, count: 760, guns: true });
  sideClash(rt, { ...W(80, 20), facing: Math.PI, w: 56, seed: 1102 }, { flag: 'oda', armor: 0x2c2c30, count: 480 }, { flag: 'toyotomi', armor: 0x3a2a1e, count: 720, bows: true });
}; }
export default if11_komaki;
