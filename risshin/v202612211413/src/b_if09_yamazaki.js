// もしも編 九戦目「山崎、明智に味方が集まる」（天正十年〔1582〕六月十三日・もしも）。軽い型（light_battle.js）。K664・K781・docs/chapter_if.md の頭の 9
//   史実：細川藤孝・忠興は剃髪して明智の誘いを断り、筒井順慶も洞ヶ峠から動かなかった。山崎で羽柴勢およそ四万が明智勢およそ一万六千を破った。
//   もしも：細川と筒井が明智に付く。羽柴は天王山と円明寺川だけでなく、南の街道からも押される。
//   自分：羽柴方・中川清秀の組の足軽。勝ち負けは前もって決めない。山崎と川の渡り口を手に入れ、退く明智と細川・筒井を見届けるまで（勝竜寺の決戦は次へ）。
//   出所：docs/requirements/山崎、明智に味方が集まる（もしも）_15分設計.md（布陣図・任務 M1〜M10）・prototype/tools/fujin_sat_if.py の if09。
// 作り（元の戦を使い回す・作り直さない）：豊臣編の山崎（b_t01_yamazaki.js）の world（地面・円明寺川と浅瀬・淀川・沼・道・林）をそのまま写す。
//   向きも同じ：北（−z）が明智の陣と御坊塚、南（+z）が羽柴の陣、西（−x）が天王山の裾、東（+x）が淀川。山崎の地面は K834 で倍に広げてあるので、
//   この紙の座標は広げる前の物差しで書き、WD（t01_yamazaki の倍）を掛ける。布陣の表は山崎の表（FUJIN.t01_yamazaki）をそのまま使う。12/08 クラウドす
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { t01_yamazaki } from './b_t01_yamazaki.js';
import { wideOf } from './field_wide.js';
import { FACTION } from './units_data.js';
import { isEn, addEn } from './i18n.js';
import { KIT } from './battle_army_kit.js';
import { addFieldFence } from './yasen_obstacles.js';

// 筒井の家は FACTION の表に無いので、旗だけ梅鉢にした黒の揃いを足す（units_data.js の「表に無い家」と同じ手）
if (FACTION && !FACTION.tsutsui && FACTION.tokugawa) FACTION.tsutsui = { ...FACTION.tokugawa, flag: 'umebachi' };

const WD = wideOf('t01_yamazaki');
const P = (x, z) => ({ x: x * WD, z: z * WD });
const HASHIBA = { flag: 'toyotomi', armor: 0x2c2c30 };
const AKECHI = { flag: 'akechi', armor: 0x2c2a27 };
// 置き場（豊臣編の山崎の物差し・広げる前：円明寺川は z −34〜4 を西から東へ、浅瀬は x −26 と x 62。淀川は x 98〜118。天王山の裾は x −100 より西）
const SPAWN = P(-58, 48);        // 山崎の集落の南の中川の組の陣の後ろ
const JIN = P(-60, 26);          // 中川の陣の柵（円明寺川の南）
const SAKU = P(-66, 8);          // 集落の柵の前（川寄り。伊勢の寄せと当たる所。12/08 act bot：陣の内を行き先にすると、本人が柵の前で斬り合っても『務めを果たせず』になった）
const SUSO = P(-84, 14);         // 天王山の裾（12/08 act bot：x−98 は林の斜面で、本人が裾から戻れず③の間に中川の組が崩れた→陣から二十八の所へ）
const MINAMI = P(2, 78);         // 南の街道の物見の所（12/08 act bot：x−14 z100 からは⑥の東の岸まで二百m 余りで段の秒に間に合わず→東へ寄せた）
const KISHI = P(38, 14);         // 東の浅瀬の南の岸（池田の渡りを援ける）
const NIHO = P(-34, 40);         // 集落の持ち場（北と南の二方面）
const SEKI = P(-14, -26);        // 中ほどの浅瀬を渡った北の岸（本隊と押し返す）
const GOBO_MAE = P(-4, -64);     // 御坊塚の前の明智の守り
const WATARI = P(-26, -10);      // 中ほどの浅瀬（渡り口）

const OBJ = ['中川の陣の柵へ移動し、川向こうの明智を見張れ', '天王山の裾で明智の先手を追い返せ', '集落の柵で伊勢の寄せを受け止めよ', '堀の後詰が来るまで陣を守れ', '南の街道へ物見に出よ',
  '東の岸で池田の渡りを援けよ', '集落の持ち場で北と南の寄せを返せ', '本隊と並び、川の北へ押し返せ', '御坊塚の前の守りを破れ', '渡り口を守り、退く明智を見届けよ'];
if (isEn()) addEn([
  ['山崎、明智に味方が集まる', 'Yamazaki: Allies Rally to Akechi'], ['山城国 山崎（もしも）', 'Yamazaki, Yamashiro (What if)'],
  ['天正十年（1582）六月十三日　申の刻　山城国 山崎（もしも）', 'Tensho 10 (1582), 6th month, 13th day. Late afternoon. Yamazaki, Yamashiro (What if)'],
  ['羽柴勢', 'Hashiba forces'], ['明智・細川・筒井', 'Akechi, Hosokawa and Tsutsui'],
  ...OBJ.map((t, i) => [t, ['Go to the Nakagawa palisade and watch the Akechi across the river', 'Drive back the Akechi vanguard at the foot of Mount Tenno', 'Hold the village palisade against Ise\'s attack', 'Hold the camp until Hori\'s reinforcements arrive', 'Scout the southern road',
    'Cover Ikeda\'s river crossing from the east bank', 'Hold the village against attacks from north and south', 'Push north across the river with the main army', 'Break the guard in front of Gobozuka', 'Hold the crossing and watch the Akechi withdraw'][i]]),
]);

export const if09_yamazaki = lightBattle({
  id: 'if09_yamazaki',
  date: '天正十年（1582）六月十三日　申の刻　山城国 山崎（もしも）',
  intro: '大返しの羽柴勢が山崎に着いた。川の向こうに明智の旗。だが南の街道から、来るはずのない旗が近づいている。',
  history: '史実では、細川藤孝・忠興は明智の誘いを断り、筒井順慶も洞ヶ峠から動かなかった。もしも細川と筒井が明智に付いたら。羽柴は天王山と川だけでなく、南からも押される。勝ち負けは遊びで決まる。',
  sides: { a: { name: '羽柴勢', mon: 'toyotomi', faction: 'oda' }, b: { name: '明智・細川・筒井', mon: 'akechi', faction: 'akechi' } },
  force: { a: 40000, b: 27000 },   // 12/14 kaito「敵が増えるはずの戦」：布陣図の凡例の明智方 16,000 に、もしもで加わる細川 およそ3,000・筒井 およそ8,000 を足す（要件書 §10 の未決を、増えて見える側に決めた）
  allyLook: HASHIBA, foeLook: AKECHI,
  thick: false,   // 型の厚み（三の手・新手）は +z から湧く。この戦は北の明智と南の細川・筒井の両方から来るので、波は段ごとに書く（if03・if05 と同じ）
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 100,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },   // 北（−z）の川と明智の陣を向く
  world: { seed: 1582 },   // 下で豊臣編の山崎の world に置き換える（if03・if05 と同じ）
  allies: [
    { name: '中川清秀の組', at: { x: JIN.x - 6, z: JIN.z + 16 }, fixed: true, list: [busho('中川清秀'), uS(5), uA(16)] },
    { name: '中川の鉄砲組', at: { x: JIN.x + 10, z: JIN.z + 12 }, list: [uS(1), uG(6)] },
    { name: '中川の弓組', at: { x: JIN.x - 16, z: JIN.z + 14 }, list: [uS(1), { type: 'bow', n: 6 }] },
  ],
  steps: [
    { kind: 'rest', dur: 10, heal: 0, fn: (r) => r.after(2, () => r.banner('山崎', '川の向こうに水色桔梗の旗')), say: [
      ['中川清秀', '川を挟んで明智と向き合う。こちらが先陣じゃ', 3.4],
      ['組頭', '雨の後で足元が悪い。転ぶなよ', 3.0]] },
    // M1
    { kind: 'move', at: JIN, label: '中川の陣の柵', obj: OBJ[0], r: 12, max: 60,
      say: [['組頭', '柵へ付け。西が天王山、東が淀川じゃ', 3.2]] },
    // M2
    { kind: 'fight', at: SUSO, obj: OBJ[1], title: '天王山の裾', sub: '明智の先手が山の裾へ回り込む', limit: 75,
      say: [['見張り', '天王山の裾に明智の旗！　回り込む気じゃ！', 3], ['中川清秀', '山を取らせるな。裾で追い返せ', 3]],
      foes: [{ name: '松田政近の先手', from: P(-94, -8), list: [uS(2), uA(12)] },
        { name: '松田の鉄砲', from: P(-100, -14), list: [uS(1), uG(4)] }],
      later: [{ t: 40, say: ['組頭', '山の上からもう一手！'], foes: [{ name: '松田の二の手', from: P(-98, -18), list: [uS(2), uA(8)] }] }],
      reward: '天王山の裾で明智の先手を追い返した' },
    // M3（史実の開戦：伊勢貞興の寄せ）
    { kind: 'fight', at: SAKU, obj: OBJ[2], title: '開戦', sub: '伊勢貞興の手が川を渡って集落へ寄せる', limit: 95,
      say: [['見張り', '伊勢の手が川を渡る！　鉄砲が来るぞ！', 3], ['中川清秀', '柵の内で受けよ。一歩も退くな', 3]],
      foes: [{ name: '伊勢貞興の手', from: P(-52, -20), list: [uS(2), uA(14)] },
        { name: '伊勢の鉄砲', from: P(-62, -30), list: [uS(1), uG(6)] }],
      later: [{ t: 42, say: ['組頭', '川の向こうから二の手！'], foes: [{ name: '伊勢の二の手', from: P(-40, -30), list: [uS(2), uA(12)] }] }],
      reward: '集落の柵で伊勢の寄せを受け止めた' },
    // M4（堀秀政の後詰まで）
    { kind: 'hold', at: JIN, label: '中川の陣', obj: OBJ[3], r: 16, dur: 50, limit: 80, title: '後詰まで', sub: '押し込まれる陣を、堀の後詰が来るまで守る',
      say: [['中川清秀', '堀殿の後詰が来る。それまで持たせよ', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '斎藤利三の手も渡って来る！'], foes: [{ name: '斎藤利三の手', from: P(-28, -28), list: [uS(3), uA(14)] }] },
        { t: 30, say: ['組頭', '西からも来る！　槍を揃えよ！'], foes: [{ name: '伊勢の三の手', from: P(-74, -32), list: [uS(2), uA(12)] }] }],
      reward: '堀の後詰が来るまで陣を守った' },
    { kind: 'rest', dur: 8, heal: 0.35, banner: ['堀の後詰', '堀秀政の手が陣へ入り、明智の寄せが止まった'], say: [
      ['使番', '堀殿の後詰、着到！', 2.8], ['中川清秀', '南の街道に土煙が見えると物見が言う。確かめて来い', 3.4]] },
    // M5（もしもの分かれ目：味方のはずの旗が敵として現れる）
    { kind: 'move', at: MINAMI, label: '南の街道', obj: OBJ[4], r: 14, max: 120,
      say: [['組頭', '南は味方の後ろのはずじゃが……急げ', 3]] },
    { kind: 'rest', dur: 8, heal: 0, banner: ['南の旗', '九曜の旗と梅鉢の旗。細川と筒井が、明智に付いた'], say: [
      ['足軽', 'あれは……細川の九曜！　筒井の梅鉢も！', 3.2], ['組頭', '味方ではない。南から来る。本陣へ知らせよ！', 3.2]] },
    // M6（史実の勝ち筋：池田の渡り）
    { kind: 'fight', at: KISHI, obj: OBJ[5], title: '渡河', sub: '池田の手が東の浅瀬を渡る。明智の東の手を横から突く', limit: 110,
      say: [['使番', '池田殿が淀川沿いを渡る！　岸から援けよ！', 3.2], ['組頭', '明智の東の手の横を突け！', 3]],
      foes: [{ name: '津田信春の手', from: P(48, -14), list: [uS(3), uA(14)] },
        { name: '津田の鉄砲', from: P(58, -20), list: [uS(1), uG(5)] }],
      later: [{ t: 40, say: ['見張り', '明智の東の手が崩れ始めた！　だが新手が来る！'], foes: [{ name: '津田の新手', from: P(40, -24), list: [uS(2), uA(10)] }] }],
      reward: '東の岸で池田の渡りを援けた' },
    // M7（もしもの山：北と南の二方面）
    { kind: 'hold', at: NIHO, label: '集落の持ち場', obj: OBJ[6], r: 18, dur: 60, limit: 95, title: '二方面', sub: '北から明智、南から細川と筒井',
      say: [['中川清秀', '前も後ろも敵じゃ。持ち場を離れるな', 3.2]],
      waves: [
        { t: 6, say: ['見張り', '南から細川忠興の手！'], foes: [{ name: '細川忠興の手', from: P(-40, 84), list: [uS(2), uA(12)], faction: 'hosokawa' }] },
        { t: 28, say: ['組頭', '北の川から明智の手も来る！'], foes: [{ name: '阿閉貞征の手', from: P(-30, 0), list: [uS(2), uA(10)] }] },
        { t: 48, say: ['見張り', '筒井の先手、島左近じゃ！'], foes: [{ name: '島左近の手', from: P(-22, 88), list: [busho('島左近'), uS(2), uA(10)], faction: 'tsutsui' }] }],
      reward: '集落の持ち場で北と南の寄せを返した' },
    { kind: 'rest', dur: 8, heal: 0.35, banner: ['本隊の着到', '羽柴の本隊が前へ出る。南は信孝と丹羽が支える'], say: [
      ['使番', '殿（秀吉）の本隊、前へ！　南は信孝様と丹羽殿が受け持つ！', 3.4], ['中川清秀', '今じゃ。川を渡って押し返す', 3]] },
    // M8
    { kind: 'fight', at: SEKI, obj: OBJ[7], title: '押し返し', sub: '本隊と並び、浅瀬を渡って明智を北へ押す', limit: 95,
      say: [['組頭', '浅瀬を渡れ！　本隊に遅れるな！', 3], ['見張り', '明智はまだ崩れぬ。陣を保っておる', 3]],
      foes: [{ name: '斎藤利三の残り', from: P(-10, -46), list: [uS(3), uA(14)] },
        { name: '明智の鉄砲', from: P(-24, -52), list: [uS(1), uG(5)] }],
      later: [{ t: 40, say: ['組頭', '御坊塚から新手！'], foes: [{ name: '溝尾茂朝の手', from: P(0, -60), list: [uS(2), uA(12)] }] }],
      reward: '本隊と並び、川の北へ押し返した' },
    // M9（光秀その人は目当てにしない）
    { kind: 'fight', at: GOBO_MAE, obj: OBJ[8], title: '御坊塚の前', sub: '明智の本陣の前の守りを破る', limit: 100,
      say: [['中川清秀', '御坊塚の前の槍衾を破れ！', 3], ['見張り', '明智の本陣の旗が下がり始めた！', 3]],
      foes: [{ name: '御牧兼顕の手', from: P(-2, -84), list: [uS(3), uA(16)] },
        { name: '明智の旗本の鉄砲', from: P(10, -88), list: [uS(1), uG(6)] }],
      later: [{ t: 42, say: ['組頭', '殿の一手が突きかかって来る！'], foes: [{ name: '明智の殿', from: P(-12, -90), list: [uS(2), uA(12)] }] }],
      reward: '御坊塚の前の守りを破った' },
    // M10（勝ち切らない終わり：渡り口を守って見届ける）
    { kind: 'hold', at: WATARI, label: '渡り口', obj: OBJ[9], r: 18, dur: 55, limit: 90, title: '渡り口', sub: '明智は勝竜寺城へ、細川と筒井は南へ退く',
      say: [['中川清秀', '渡り口を押さえよ。ここを取られれば、また押し返される', 3.4]],
      waves: [
        { t: 6, say: ['見張り', '退く明智の殿が渡り口へ突きかかる！'], foes: [{ name: '明智の退き手', from: P(-16, -44), list: [uS(2), uA(12)] }] },
        { t: 30, say: ['組頭', '南から細川の殿も来る！'], foes: [{ name: '細川の殿', from: P(-36, 30), list: [uS(2), uA(10)], faction: 'hosokawa' }] }],
      reward: '渡り口を守り、退く明智を見届けた' },
  ],
  win: {
    banner: '山崎を取る', sub: '明智は勝竜寺城へ、細川と筒井は南へ退いた。夜の勝竜寺に灯がともる', award: '南からも押された山崎を守り抜いた',
    say: [['中川清秀', '山崎は取った。だが明智はまだ城に籠もる。決着は明日じゃ', 3.6],
      ['組頭', '南の旗も退いた。今夜は川の水を飲め', 3.0]],
  },
});
// K780 の終の逆寄せ（取って返す新手）は、明智の来る北（−z）の四十m 先から立てる（if03・if05 と同じ手）
if09_yamazaki.k780WavePlace = (rt, p) => ({ x: p.x + 6, z: p.z - 40 });
// 豊臣編の山崎の地面・円明寺川・淀川・沼・道・林をそのまま使う（getter も写すため descriptor ごと・if03 と同じ）
if09_yamazaki.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(t01_yamazaki.world));
if09_yamazaki.world.noFake = false;
// 12/15 kaito（段3「集落の柵で伊勢の寄せを受け止めよ」・段4「陣を守れ」で集落も柵も無かった）：元の山崎には無い山崎の集落と、
//   中川の陣の柵・集落の柵（北の円明寺川へ向けた丸太の柵。真ん中を開けて出入りできる）を開戦の時に置く。?k1215yzv=0 で前
if (typeof location === 'undefined' || !/[?&]k1215yzv=0(&|$)/.test(location.search)) { const s0 = if09_yamazaki.setup; if09_yamazaki.setup = function (rt, ...a) {
  const r = s0?.call(this, rt, ...a);
  try {
    KIT.farVillage(rt, SAKU.x + 12, SAKU.z + 22, { rot: Math.PI, n: 6, fields: 4, seed: 1582, groundedHomes: true });
    for (const [c, half] of [[JIN, 24], [SAKU, 20]]) for (const [a0, a1] of [[-half, -3.5], [3.5, half]]) addFieldFence(rt, [c.x + a0, c.z - 6, c.x + a1, c.z - 6], { team: 0, hp: 400, name: '柵' });
  } catch (e) { console.warn('山崎の集落と柵', e); }
  return r;
}; }
if (t01_yamazaki.timeslip) if09_yamazaki.timeslip = t01_yamazaki.timeslip;
// 12/08 act bot：段が進んでも、本人が前の段の寄せの残りと斬り合い続け、次の行き先へ行けずに「持ち場の務めを果たせず」で負けた
//   → 段が済んだら、その段の寄せの残りを崩して北（明智）・南（細川・筒井）へ退かせる（if15 と同じ手）。数・強さは変えない。布陣の表の備（明智の備 N）は当てない
const IF09_ROUT = [[2, /^松田/], [4, /^伊勢|^斎藤利三の手/], [6, /^津田/], [7, /^細川忠興|^阿閉|^島左近/], [8, /^斎藤利三の残り|^明智の鉄砲|^溝尾/], [9, /^御牧|^明智の旗本の鉄砲|^明智の殿/]];
{ const u0 = if09_yamazaki.update; if09_yamazaki.update = function (rt, dt) {
  u0?.call(this, rt, dt);
  const F = rt.flags, n = F.step || 0;
  if ((F._if09R = (F._if09R || 0) - dt) > 0 || F.ending) return;
  F._if09R = 1;
  for (const [k, re] of IF09_ROUT) {
    if (n < k) continue;
    for (const g of rt.army?.groups || []) {
      if (g.team === 0 || !g.count || g.routed || !re.test(g.name || '')) continue;
      g.routed = true; g.morale = 0; g.order = 'retreat'; g.aggro = 0;
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.bind = null; }
    }
  }
}; }
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if09_yamazaki, [['中川の陣', JIN], ['山崎の集落', NIHO], ['天王山の裾', SUSO], ['円明寺川の渡り口', WATARI], ['御坊塚', GOBO_MAE]]);
export default if09_yamazaki;
