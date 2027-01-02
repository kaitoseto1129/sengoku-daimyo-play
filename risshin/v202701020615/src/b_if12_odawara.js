// もしも編 十二戦目「小田原、政宗の参陣」（天正十八年〔1590〕夏・もしも）。軽い型（light_battle.js）・K664・docs/chapter_if.md の頭の 12
//   史実：伊達政宗は遅れて秀吉に降り（白装束の参陣）、北条は七月五日に城を開いた。
//   もしも：政宗が秀吉に降らず北条と組む。奥州の兵が南へ下り、小田原を囲む豊臣の軍の後ろを押す。
//   自分：豊臣の足軽・石垣山の普請組（kaito の筋書き）。勝ち負けは決めつけない（もしもの戦は遊びで決まる）。
//   作り直さず豊臣編 t12（b_t12_odawara.js）の戦場（標高・総構えと堀・早川・海・石垣山の林と一夜城・囲みの陣の帯）を odawaraField で建てる
//   （伊達家編 e06・北条家編 h10 と同じ型・K651）。両軍の布陣も豊臣編と同じ（ODAWARA_ARMY・側は入れ替えない＝豊臣方 team 0）。
//   段は docs/requirements/小田原、政宗の参陣（もしも）_15分設計.md の十任務の数と長さに、kaito の筋書きの六つの出来事
//   （石垣山の普請場を夜襲から守る→早川口の押し返し→伊達の旗→土手で食い止める→秀吉の本陣で固める→木を倒して城を見せる）を当てた。
//   酒匂川は戦場の東の端（180）の外なので、伊達の旗は伝令と遠景で知らせ、奥州の騎馬と鉄砲は箱根の側から回って早川の土手へ寄せる形にした（旅の紙 docs/journey/if12_odawara.md）。
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659：携帯の本物の兵の間引き（h10 と同じ・上限を越える時だけ）
import { realCapOf } from './device_tier.js';
import { isEn, addEn } from './i18n.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { odawaraField, ODAWARA_FIELD, ODAWARA_WORLD, ODAWARA_AT, ODAWARA_ARMY, ODAWARA_DEPTH, odawaraSide, t12_odawara, odawaraSeatCap } from './b_t12_odawara.js';   // K651：豊臣編の小田原の戦場をそのまま使う
import { BATTLE_ASSETS } from './asset_manifest.js';

const AT = ODAWARA_AT;
const TOYO = { flag: 'toyotomi', armor: 0x3a2a1e };
const HOJO = { flag: 'hojo', armor: 0x2a2f3a };
const DATE = { flag: 'date', armor: 0x1e1e22 };
const G0 = AT.gate;
const SPAWN = { x: AT.ishi.x + 8, z: AT.ishi.z - 18 };      // 石垣山の普請場（林の中の石垣）
const FUSHIN = { x: AT.ishi.x + 4, z: AT.ishi.z - 26 };     // 普請場の北の縁（早川の側・夜襲の来る口）
const OUT = { x: G0.x - 16, z: G0.z - 4 };                  // 早川口を出た土橋の先（h10 と同じ所）
const DOTE = AT.fw(-96, 40);   // 12/09 クラウドか K834：広げた戦場の写し                             // 早川の南の土手（石垣山の登り口の北）
const HONJIN = { x: AT.ishi.x - 2, z: AT.ishi.z - 12 };     // 石垣山の秀吉の本陣（e06 と同じ所）
const dress = (list, look) => list.map((e) => ({ ...e, o: { ...look, ...(e.o || {}) } }));
// 12/08 クラウドす（Opus・K781「見渡した左右にも布陣図どおりの軍勢が見え、戦っている事」）：段の寄せだけで、左右が静かだった。
//   if11・if13・if14 と同じ形の軽い大軍の合戦（world.addClash・寄れば本物に替わる・波で押す）を、本人の段の場（普請場・早川口・土手・本陣）から九十m より遠くに置く。
//   ① 東の篠曲輪の前：夜に城から打って出た北条の手×井伊直政の手（史実の六月の篠曲輪の夜討ちの所・徳川の陣の前）
//   ② 石垣山の西の後ろ：伊達の旗の後（段 5〜）、箱根の側から回った伊達の手×豊臣の後ろの備（もしもの筋書き「囲みの後ろを押す」）
//   ?k781if12=0 で前のまま
const K781IF12 = typeof location === 'undefined' || !/[?&]k781if12=0(&|$)/.test(location.search);
const sideClash = (rt, o, A, B) => {
  try {
    const c = rt.world.addClash?.({ rt, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz),
      gap0: 26, noRout: true, surge: { k: 'B', every: 45, count: 160, flank: 0.3 }, ...o,
      A: { team: 0, faction: A.flag, ...A }, B: { team: 1, faction: B.flag, ...B } });
    c?.go?.();
    return c;
  } catch (e) { console.warn('sideClash', e); return null; }
};

if (isEn()) addEn([
  ['小田原、政宗の参陣', 'Odawara: Masamune Joins the Hojo'], ['相模国 小田原（もしも）', 'Odawara, Sagami (What if)'],
  ['石垣山の普請', 'Building Ishigakiyama'], ['林の陰で、城が一夜ずつ高くなる', 'Behind the trees the castle rises night by night'],
  ['石垣山の普請場を、北条の夜襲から守れ', 'Guard the Ishigakiyama works from the Hojo night raid'],
  ['普請場へ斬り込む太田氏房の手を討て', 'Strike down Ota Ujifusa\'s men raiding the works'],
  ['朝、早川口の外へ下りよ', 'At dawn, go down outside the Hayakawa gate'],
  ['早川口から打って出た北条勢を押し返せ', 'Push back the Hojo sally from the Hayakawa gate'],
  ['酒匂川の東に伊達の旗', 'Date banners east of the Sakawa'], ['豊臣の軍の後ろが騒然となる', 'The rear of the Toyotomi army is in uproar'],
  ['早川の土手へ走れ', 'Run to the Hayakawa embankment'],
  ['伊達の騎馬と鉄砲を、川沿いの土手で食い止めよ', 'Stop the Date horsemen and guns on the riverside embankment'],
  ['片倉景綱の鉄砲衆を崩せ', 'Break Katakura Kagetsuna\'s gunners'],
  ['挟まれぬよう、秀吉の本陣まで退け', 'Fall back to Hideyoshi\'s headquarters before you are caught between them'],
  ['秀吉の本陣で守りを固めよ', 'Hold firm at Hideyoshi\'s headquarters'],
  ['一夜で城が現れた', 'A castle appeared overnight'], ['山の木が一斉に倒れ、石垣山の城が姿を見せる', 'The trees fall at once and Ishigakiyama castle stands revealed'],
  ['動揺した伊達勢の最後の寄せを受けよ', 'Meet the last push of the shaken Date men'],
  ['政宗、兵を引く', 'Masamune withdraws'], ['石垣山の城を見て、奥州勢は北へ退いた', 'Seeing the castle on Ishigakiyama, the northern army fell back'],
]);

export const if12_odawara = lightBattle({
  id: 'if12_odawara',
  date: '天正十八年（1590）夏　夜〜朝　相模国 小田原（もしも）',
  intro: '政宗は秀吉に降らなかった。奥州の兵が南へ下る。あなたは石垣山の普請組。林の陰で、城を築いている。',
  history: '史実では、伊達政宗は遅れて秀吉に降り、北条は七月に城を開いた。もしも政宗が北条と組み、奥州の兵が小田原を囲む豊臣の軍の後ろを押したら。勝ち負けは遊びで決まる。',
  sides: { a: { name: '豊臣秀吉の軍', mon: 'toyotomi', faction: 'toyotomi' }, b: { name: '北条・伊達', mon: 'hojo', faction: 'hojo' } },
  force: { a: 210000, b: 50000, la: 0.02, lb: 0.06 },
  allyLook: TOYO, foeLook: HOJO,
  allyDmg: 0.4,
  foeMul: 4,   // 12/14 もしも編の濃さ：天王寺の関所で本人の 100m の内の敵が 13〜30 人（if_kosa の既定の 3 倍でも足りない）
  friendsSend: 1,   // 12/08 act bot：段の始めに味方の組を全部攻めに出すと、石垣山の鉄砲衆が行き先へ一点に重なって止まった（326秒）→ 本人に近い一組だけ
  minutes: 13,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 110,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },   // 北（早川・城の方）を向く
  world: { seed: 1590, time: 'night' },   // 下で豊臣編の小田原の world に置き換える（K651）
  sayu: {
    first: /北条|太田|伊達|片倉|成実|原田|白石/,
    still: (name) => /豊臣秀吉|秀吉の旗本|北条氏直/.test(name),
  },
  allies: [
    { name: '普請奉行の手', at: { x: SPAWN.x - 10, z: SPAWN.z + 6 }, list: [busho('普請奉行'), uS(2), uA(10)] },
    { name: '石垣山の鉄砲衆', at: { x: SPAWN.x + 10, z: SPAWN.z + 2 }, stay: true, list: [uS(1), uG(8)] },
    { name: '秀吉の旗本', at: { x: HONJIN.x, z: HONJIN.z + 6 }, fixed: true, list: [busho('豊臣秀吉'), uS(4), uA(6)] },
  ],
  steps: [
    // M01 石垣山の普請（出来事①の前）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('石垣山の普請', '林の陰で、城が一夜ずつ高くなる')), dur: 12, heal: 0, say: [
      ['普請奉行', '石を積め。音を立てるな。城の者に、ここで城ができておるとは悟らせぬ', 3.6],
      ['組頭', '奥州の政宗は、まだ参らぬそうじゃ。殿下の機嫌が悪い', 3.2]] },
    // M02 夜襲から普請場を守る（出来事①）
    holdS(FUSHIN, '普請場', '石垣山の普請場を、北条の夜襲から守れ', '夜襲', '早川を渡って北条の兵が来る',
      [['見張り', '早川の瀬に人影！　夜討ちじゃ！', 3.2], ['組頭', '松明を消せ。積んだ石を崩させるな', 3]],
      [wave(4, '北条の侍', '普請場を焼け！', [foe('北条の夜討ち', FUSHIN.x - 4, FUSHIN.z - 34, dress([uS(2), uA(12)], HOJO))]),
        wave(34, '見張り', 'もう一手、瀬を渡る！', [foe('北条の夜討ちの二の手', FUSHIN.x + 14, FUSHIN.z - 36, dress([uS(1), uA(10)], HOJO))])],
      { dur: 75, limit: 110, reward: '普請場を夜襲から守った' }),
    // M03 夜襲の将を討つ
    fightS({ x: FUSHIN.x - 6, z: FUSHIN.z - 10 }, '普請場へ斬り込む太田氏房の手を討て', '太田氏房の夜討ち', '石垣へ火をかけようとする',
      [['組頭', '火を持った者から討て！', 3]],
      [foe('太田氏房の手', FUSHIN.x - 12, FUSHIN.z - 22, dress([boss('太田の侍大将'), uS(2), uA(10)], HOJO))],
      { limit: 110, reward: '太田氏房の夜討ちを退けた' }),
    restS([['組頭', '夜が明ける。傷を縛れ。今度は早川口へ下りる', 3]], 0.4),
    // M04 早川口へ（出来事②の前）
    moveS(OUT, '早川口の外', '朝、早川口の外へ下りよ', [['組頭', '北条が城から打って出たぞ。宇喜多の手を助けよ', 3.2]], { r: 12, max: 120 }),
    // M05 早川口で打って出た北条勢を押し返す（出来事②）
    fightS(OUT, '早川口から打って出た北条勢を押し返せ', '早川口', '城の門が開き、北条勢が打って出る',
      [['宇喜多の侍', '堀へ押し戻せ！　口を閉じさせるな！', 3.2]],
      [foe('早川口の北条勢', G0.x - 8, G0.z, dress([boss('北条の侍大将'), uS(2), uA(12)], HOJO))],
      { later: [wave(30, '見張り', '口から新手じゃ！', [foe('北条の新手', G0.x - 6, G0.z - 10, dress([uS(2), uA(10)], HOJO))])], limit: 115, reward: '早川口の北条勢を押し返した' }),
    // 12/08 act bot 530秒（12分に足りない）→ 同じ流れの中に寄せる手を足す（待つ秒は延ばさない）
    fightS({ x: OUT.x + 4, z: OUT.z + 8 }, '早川口の土橋の脇で、松田の鉄砲を崩せ', '土橋の鉄砲', '土塁の上から北条の鉄砲が撃つ',
      [['組頭', '鉄砲が撃ち終えた！　今じゃ、寄れ', 3]],
      [foe('松田憲秀の鉄砲', OUT.x - 4, OUT.z + 18, dress([uS(2), uG(5), uA(6)], HOJO))],
      { limit: 110, reward: '土橋の脇の鉄砲を崩した' }),
    // M06 伊達の旗（出来事③・IF の分かれ目）
    { kind: 'rest', fn: (r) => r.after(1, () => r.banner('酒匂川の東に伊達の旗', '豊臣の軍の後ろが騒然となる')), dur: 12, heal: 0.3, say: [
      ['使番', '申し上げます！　酒匂川の東に、竹に雀の旗！　政宗は降らず、北条と組んだ由！', 3.8],
      ['組頭', '奥州の兵が後ろへ回るぞ。箱根の道からも騎馬が下りてくる。土手を固めよ', 3.4]] },
    // M07 早川の土手へ
    moveS(DOTE, '早川の土手', '早川の土手へ走れ', [['組頭', '石垣山の登り口を取られれば、殿下の本陣が裸になる', 3.2]], { r: 12, max: 110 }),
    // M08 伊達の騎馬・鉄砲を土手で食い止める（出来事④）
    // 12/08 act bot 二本目：騎馬四騎と馬上の成実に当たられ 293 秒で倒れた → 騎馬は二騎・成実は徒（二度目の渡河も三騎→二騎）
    holdS(DOTE, '早川の土手', '伊達の騎馬と鉄砲を、川沿いの土手で食い止めよ', '伊達の騎馬', '奥州の騎馬が川を渡る',
      [['伊達成実', '豊臣の背を突け！　川を押し渡れ！', 3.2], ['組頭', '土手の上から槍を下ろせ。馬の脚を止めよ', 3.2]],
      [wave(4, '見張り', '騎馬じゃ！', [foe('伊達成実の騎馬', DOTE.x - 22, DOTE.z - 28, dress([boss('伊達成実', false), { type: 'cavalry', n: 2 }, uS(1), uA(9)], DATE))]),
        wave(36, '見張り', '後ろに鉄砲が並ぶ！', [foe('原田宗時の手', DOTE.x + 8, DOTE.z - 30, dress([uS(2), uA(10)], DATE))])],
      { dur: 80, limit: 115, reward: '伊達の騎馬を土手で食い止めた' }),
    // M09 片倉の鉄砲
    fightS({ x: DOTE.x - 10, z: DOTE.z - 8 }, '片倉景綱の鉄砲衆を崩せ', '片倉の鉄砲', '川の向こうから撃ちかける',
      [['組頭', '撃ち終えた隙に寄れ！　火縄を詰める間じゃ', 3.2]],
      [foe('片倉景綱の鉄砲衆', DOTE.x - 18, DOTE.z - 18, dress([uS(2), uG(6), uA(6)], DATE))],
      { limit: 110, reward: '片倉の鉄砲衆を崩した' }),
    holdS(DOTE, '早川の土手', '成実の本隊の二度目の渡河を、土手で止めよ', '二度目の渡河', '伊達成実が本隊を押し渡らせる',
      [['伊達成実', 'もう一度じゃ！　川を押し渡れ！', 3.2]],
      [wave(4, '見張り', '騎馬が二筋で渡る！', [foe('伊達成実の本隊', DOTE.x - 26, DOTE.z - 30, dress([{ type: 'cavalry', n: 2 }, uS(2), uA(9)], DATE))]),
        wave(34, '組頭', '下手からも来る！', [foe('内藤直之の手', DOTE.x + 14, DOTE.z - 32, dress([uS(1), uA(10)], DATE))])],
      { dur: 70, limit: 110, reward: '成実の本隊の渡河を止めた' }),
    // M10 秀吉の本陣へ退く（出来事⑤）
    moveS(HONJIN, '秀吉の本陣', '挟まれぬよう、秀吉の本陣まで退け', [['使番', '城の北条も打って出る構え！　挟まれるぞ、本陣へ退け！', 3.4]], { r: 12, max: 110 }),
    holdS(HONJIN, '秀吉の本陣', '秀吉の本陣で守りを固めよ', '挟み撃ち', '北から北条・西から伊達',
      [['豊臣秀吉', '慌てるな。この山は、もう城じゃ。木を倒す支度をせい', 3.6]],
      [wave(4, '見張り', '北条の手が早川を渡る！', [foe('北条の寄せ', HONJIN.x + 6, HONJIN.z - 36, dress([uS(2), uA(12)], HOJO))]),
        wave(36, '見張り', '西から伊達の旗！', [foe('白石宗実の手', HONJIN.x - 34, HONJIN.z - 10, dress([uS(2), uA(10)], DATE))])],
      { dur: 80, limit: 115, reward: '秀吉の本陣で守りを固めた' }),
    fightS({ x: HONJIN.x - 10, z: HONJIN.z - 6 }, '本陣の幕へ斬り込む伊達の侍を討て', '幕の内', '伊達の侍が幕を破る',
      [['秀吉の旗本', '殿下の幕へ近づけるな！', 3]],
      [foe('伊達の斬り込み', HONJIN.x - 22, HONJIN.z - 14, dress([boss('伊達の侍大将'), uS(2), uA(8)], DATE))],
      { limit: 110, reward: '本陣の幕へ斬り込む侍を討った' }),
    // M11 見せ場：木を倒して城を見せる（出来事⑥）
    { kind: 'rest', fn: (r) => r.after(1, () => r.banner('一夜で城が現れた', '山の木が一斉に倒れ、石垣山の城が姿を見せる')), dur: 12, heal: 0.3, say: [
      ['豊臣秀吉', '倒せ！', 2.4],
      ['見張り', '……北条の旗も、伊達の旗も、止まった。城を見て、動けぬのじゃ', 3.6]] },
    // M12 締め：動揺した伊達勢の最後の寄せ（結び）
    holdS(HONJIN, '秀吉の本陣', '動揺した伊達勢の最後の寄せを受けよ', '最後の寄せ', '城を見て、奥州勢が揺れる',
      [['組頭', 'もう一押し来るぞ。ここを守れば、政宗は引く', 3.2]],
      [wave(4, '伊達の侍', '退くな！　押せ！', [foe('伊達の殿', HONJIN.x - 30, HONJIN.z - 22, dress([uS(2), uA(10)], DATE))])],
      { dur: 55, limit: 100, reward: '伊達勢の最後の寄せを受けた' }),
  ],
  win: {
    banner: '政宗、兵を引く', sub: '石垣山の城を見て、奥州勢は北へ退いた', award: '石垣山の普請場と本陣を守り抜いた',
    say: [['豊臣秀吉', '政宗め、城を見て腰が引けたわ。……じゃが、あの若造、侮れぬ', 3.6],
      ['組頭', '小田原はまだ落ちぬ。囲みは続く', 3]],
  },
});
// K651：豊臣編の小田原の地面・総構え・堀・早川・海・草木をそのまま使う（getter も写すため descriptor ごと）。夜襲から始まる
if12_odawara.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(ODAWARA_WORLD));
if12_odawara.world.time = 'night';
if12_odawara.moshimo = true;
BATTLE_ASSETS.if12_odawara = BATTLE_ASSETS.t12_odawara;
if12_odawara.depth = ODAWARA_DEPTH(false);   // K661：豊臣編の陣立ての表（側は入れ替えない）
if12_odawara.realCap = t12_odawara.realCap;
if12_odawara.holdUnstack = true;
if12_odawara.keepMix = true;
if12_odawara.lateUpdate = t12_odawara.lateUpdate;   // 小田原の標高（dem_odawara）を同じく読む
// 戦場を建てる（豊臣編の小田原と同じ所）→ 豊臣編と同じ両軍の布陣（豊臣方 team 0）→ 軽い型の setup（普請組・段）
{ const s0 = if12_odawara.setup; if12_odawara.setup = function* (rt) {
  yield* odawaraField(rt);
  odawaraSide(false);
  ODAWARA_ARMY.all(rt);
  ODAWARA_ARMY.hold(rt);
  yield;
  rt.world.setTime?.('night', true);
  s0.call(this, rt);
  if (K781IF12) sideClash(rt, { x: 132, z: -80, facing: -Math.PI / 2, w: 52, seed: 1201 }, { flag: 'tokugawa', armor: 0x22201e, count: 560, guns: true }, { ...HOJO, count: 640 });
}; }
// 夜襲の後に朝。見せ場の段（本陣の守りの後）で石垣山の城が林の陰から現れる（豊臣編と同じ一夜城・ODAWARA_FIELD.reveal）
{ const u0 = if12_odawara.update; if12_odawara.update = function (rt, dt) {
  u0?.call(this, rt, dt);
  tedoMemCap(rt, dt, realCapOf(rt.def));
  if (!K1214OSC0) odawaraSeatCap(rt, dt, { banLo: 6 });   // 12/14 クラウドわ：討てない飾りの北条の本丸・家康の旗本を豊臣編と同じく間引く（携帯で上限を越える時だけ）
  const F = rt.flags, n = F.step || 0;
  if (!F.if12Morn && n >= 2) { F.if12Morn = true; rt.world.setTime?.('morning'); }
  if (K781IF12 && !F.if12Date && n >= 5) { F.if12Date = true; sideClash(rt, { ...AT.fw(-110, 190), facing: -Math.PI / 2, w: 50, seed: 1202 }, { ...TOYO, count: 600, bows: true }, { ...DATE, count: 720, guns: true }); }
  if (!F.if12Ishi && n >= 12) { F.if12Ishi = true; try { ODAWARA_FIELD.reveal(rt); } catch (e) { /* なし */ } }
  try { ODAWARA_FIELD.view(rt); } catch (e) { /* なし */ }
}; }
const K1214OSC0 = typeof location !== 'undefined' && /[?&]k1214osc=0\b/.test(location.search);
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if12_odawara, [['石垣山', HONJIN], ['早川口', OUT]]);
export default if12_odawara;
