// 武田編 二戦目「箕輪城攻め」（永禄九年〔1566〕九月）。軽い型（light_battle.js）（K563・docs/chapter_takeda.md）
//   史実：西上野の長野氏は業政の死の後も子の業盛が箕輪城に籠もり、武田に抗った。信玄は二万で箕輪城を囲み、
//   搦手の若田原の戦いで城兵を破り、大手から攻め入った。業盛は城の持仏堂で自刃し、上野の長野氏は絶えた（『甲陽軍鑑』・高崎市の史跡の案内）。
//   主人公は大手の寄せ手の足軽。城は丘と曲輪の段（軽い型の地面の丘）で見せる。
// 11/21 cloud-41：act bot で討ち取り4〜7・四分より短い戦があったので、敵の組の足軽を一・六倍・侍を一人ずつ足した（K467「敵は一気に大勢で来る」）
// 11/21 cloud-10（司令塔「本人の討ち取り5以上・4〜7分」）：受けの段の始めの組に、討てる名のある組頭を一人ずつ混ぜた（d12 と同じ形・busho の討てない将は使わない）
import { withCastle } from './light_castle.js';
import { MINOWA_PLAN } from './castles/minowa.js';
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { isEn, addEn } from './i18n.js';
import { wideOf } from './field_wide.js';
const WD = wideOf('d02_minowa');   // K834 共通の倍（field_wide.js）。城の中の点は城の絵図のまま・野の点と地形だけ倍
if (isEn()) import('./i18n_en_takeda.js').then((m) => addEn(m.default)).catch(() => {});   // K516 英語の時だけ武田編の字の表を読む

const TAKEDA = { flag: 'takeda', armor: 0x502b24 };
const NAGANO = { flag: 'maru', armor: 0x2c2a27 };
const SPAWN = { x: 0, z: 150 * WD };
const WAKATA = { x: -40 * WD, z: 90 * WD };     // 若田原（城の南西の原・打って出た城兵と当たる所）
const OTE = { x: 6, z: 46 };          // 大手の木戸の前
const NINO = { x: 4, z: 6 };          // 二の丸の前
const HON = { x: 0, z: -34 };         // 本丸（持仏堂）
const KARAME = { x: -26, z: 62 };     // 搦手の坂（若田原から城へ上る道・K652②）
const HORI = { x: 2, z: -14 };        // 二の丸と本丸の間の大堀切（K652②）

// 11/21 クラウド35（K563 ③の質）：箕輪城（三の丸・二の丸・本丸と大堀切）を置く（castles/minowa.js・出所 docs/battle_refs/minowa.md）。遠景の軽い形
export const d02_minowa = withCastle(lightBattle({
  id: 'd02_minowa',
  date: '永禄九年（1566）九月　晴れ　上野国 箕輪城',
  intro: '上野の箕輪城に、長野業盛が籠もる。父の業政は六度武田を退けた。信玄は二万で城を囲んだ。',
  history: '永禄九年（1566）、武田信玄は二万の兵で西上野の箕輪城を囲んだ。城主の長野業盛は若田原で打って出たが敗れ、大手から攻め入られて城の持仏堂で自刃した。これで信玄は西上野を手に入れた。',
  sides: { a: { name: '武田信玄の軍', mon: 'takeda', faction: 'takeda' }, b: { name: '長野業盛の城兵', mon: 'maru', faction: 'nagano' } },
  force: { a: 20000, b: 1500 },
  allyLook: TAKEDA, foeLook: NAGANO,
  foeDmg: 0.45, restHp: 0.7,   // 12/04 kaito2 毎時（K582・1.11）：足軽側が大手・二の丸の大きな組に囲まれ倒れ続けた（419〜728秒）。i13 曳馬と同じ直し（敵の傷 0.6→0.45・立て直しで七割へ）
  friendsSend: 2,   // 11/21 cloud-10：一組だと act bot で七百秒を越えた（討ち取りは十四〜十五）ので二組に。段の始めに攻めに出す味方の組は本人に近い組だけ（全部出すと本人より先に討ち切る）
  minutes: 10,
  // 12/07 クラウドち：K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）は、若田原から大手へ押した勝頼（初陣）・馬場・内藤・山県の手を先に。
  //   真田幸隆の搦手の隊・甘利・浅利・小幡は城の裏へ回る別の手なので二線に（布陣図 fujin_sat_takeda.py d02。?k781sayu=0 で前）
  sayu: {
    first: /勝頼|馬場|内藤|山県|藤井|青柳/,
    still: (name) => /真田|甘利|浅利|小幡|搦手/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  world: {
    seed: 1566, time: 'day', autumn: true, fogFar: 420,
    hills: [[0, -30, 46, 22], [0, 8, 40, 12], [-120 * WD, -60 * WD, 70 * WD, 26], [130 * WD, -40 * WD, 70 * WD, 24], [70 * WD, 120 * WD, 50 * WD, 8]],
    // 11/21 cloud-19（K563 地形・手書き）：城の西の崖下を榛名白川が南へ流れ、南の若田原へ開ける。大手道は南から木戸へ上り、城山と西の崖は雑木林
    river: [[-96, -160], [-92, -60], [-100, 20], [-118, 110], [-130, 200]].map(([x, z]) => [x * WD, z * WD]), riverW: 12, riverDepth: 0.5,
    paths: [{ pts: [[0, 190 * WD], [0, 150 * WD], [-20 * WD, 110 * WD], [6, 46], [4, 6], [0, -34]], w: 3 }],
    groves: [{ x: -70 * WD, z: -40 * WD, r: 26, n: 30 }, { x: 40 * WD, z: -50 * WD, r: 22, n: 24 }],
    groundHalf: Math.round(260 * WD), moveLim: Math.round(240 * WD),
    trees: 500, tufts: 1800,
  },
  allies: [
    { name: '武田の先手', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, list: [busho('内藤昌秀'), uS(3), uA(18)] },
    { name: '武田の鉄砲衆', at: { x: SPAWN.x - 14, z: SPAWN.z - 6 }, list: [uS(1), uG(10)] },
    { name: '武田の二の手', at: { x: SPAWN.x - 4, z: SPAWN.z + 10 }, list: [uS(3), uA(16)] },
  ],
  stepLimit: 90,   // 12/04 kaito2 毎時（K582・1.11）：足軽側の act bot --mobile 描かず 1080秒の時切れで〔失〕（大手の木戸の前の受けが上限無しで269秒）。上限の無い fight・hold を九十秒で次へ
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので 信長の忍び11（武田の城攻め）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('西上野の堅城', '信玄の二万が、長野業盛の守る箕輪城を囲む')), dur: 12, heal: 0, say: [
      ['内藤昌秀', '業政が生きておる間は、この城を六度攻めて六度退いた', 3.4],
      ['内藤昌秀', '子の業盛は若い。だが父に似て退かぬぞ', 3.2],
      ['物見', '城の南西、若田原へ城兵が打って出て来まする！', 3.2]] },
    { kind: 'fight', at: WAKATA, limit: 120, obj: '若田原で、打って出た城兵を崩す', title: '若田原', sub: '長野の城兵が城を出て野で迎え討つ',
      say: [['長野の侍', '甲斐の者に箕輪は渡さぬ！', 3]],
      foes: [
        { name: '長野の打って出の手', from: { x: WAKATA.x - 6, z: WAKATA.z - 14 }, list: [busho('長野の侍大将', { mustLive: false, invuln: false }), uS(2), uA(16)] },
        { name: '長野の弓', from: { x: WAKATA.x + 14, z: WAKATA.z - 22 }, list: [uB(6)] }],
      // K658（11/25 クラウドか）：一度に侍四・足軽二十六が来て、act bot が105秒で倒れた。同じ数を二つの波に分ける（城から後の手が出る）
      later: [{ t: 40, say: ['物見', '城から後の手が出て参る！'], foes: [{ name: '長野の後の手', from: { x: WAKATA.x - 18, z: WAKATA.z - 24 }, list: [uS(2), uA(10)] }] }],
      reward: '若田原で城兵を崩した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: WAKATA.x - 30, z: WAKATA.z - 6 }, obj: '榛名白川の岸で、城へ退く長野の兵を追い崩す', limit: 90,
      say: [['組頭', '川へ追い落とせ。城へ入れるな', 3.2]],
      foes: [{ name: '城へ退く長野の兵', from: ((p) => ({ x: p.x + (0), z: p.z + (-14) }))({ x: WAKATA.x - 30, z: WAKATA.z - 6 }), list: [uS(2), uA(10)] }],
      reward: '退く長野の兵を追い崩した' },
    // K652②（11/25 Sanae・10分に）：若田原の崩れを上泉信綱が搦手の坂で支えた（上野国一本槍・『甲陽軍鑑』・落城の後に信玄が召し抱えを望んだ）。本人が坂でその槍を受ける
    { kind: 'rest', dur: 8, heal: 0.65, say: [['組頭', '若田原は崩した。傷を縛れ、搦手の坂へ追うぞ', 2.8]] },
    { kind: 'fight', at: KARAME, limit: 120, obj: '搦手の坂で、殿の上泉信綱の槍を受け止める', title: '上野国一本槍', sub: '上泉信綱が退く城兵の殿に立つ',
      say: [['内藤昌秀', 'あれが上泉伊勢守じゃ。一人で坂を塞いでおる。囲んで押せ', 3.4], ['上泉信綱', '新陰の太刀、受けてみよ', 3]],
      foes: [{ name: '上泉信綱の手', from: { x: KARAME.x, z: KARAME.z - 18 }, list: [busho('上泉信綱'), uS(2), uA(12)] }],
      later: [{ t: 36, say: ['組頭', '城から助けが下りて来る！　坂を渡すな！'], foes: [{ name: '搦手の城兵', from: { x: KARAME.x - 16, z: KARAME.z - 22 }, list: [{ type: 'samurai', n: 1, o: { name: '長野の組頭 青柳' } }, uS(1), uA(12)] }] }],
      reward: '上泉信綱の殿を押し返した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: KARAME.x + 12, z: KARAME.z - 34 }, obj: '搦手の坂の上で、城から出た長野の弓を斬り払う', limit: 90,
      say: [['組頭', '坂の上に弓が出た。射させる前に斬れ', 3.2]],
      foes: [{ name: '坂の上の長野の弓', from: ((p) => ({ x: p.x + (0), z: p.z + (-14) }))({ x: KARAME.x + 12, z: KARAME.z - 34 }), list: [uS(2), uA(6), uB(4)] }],
      reward: '坂の上の弓を斬り払った' },
    { kind: 'rest', dur: 6, heal: 0.6, say: [['組頭', '搦手は抜いた。傷を縛れ、大手の木戸へ回るぞ', 2.6]] },   // 12/04 kaito2 毎時（K582）：足軽側が搦手の深手のまま大手の受けに入り倒れた
    { kind: 'hold', at: OTE, label: '大手の木戸の前', obj: '大手の木戸の前で、城の上からの矢と石を凌ぐ', r: 14, dur: 55,
      title: '大手', sub: '木戸の上の矢倉から矢と礫が降る',
      say: [['組頭', '盾を上げろ！　木戸が開くまで、ここを動くな！', 3]],
      waves: [
        { t: 6, say: ['長野の侍', '木戸の前の者を払え！'], foes: [{ name: '大手の守り', from: { x: OTE.x, z: OTE.z - 20 }, dmg: 0.35, list: [{ type: 'samurai', n: 1, o: { name: '長野の組頭 藤井' } }, uS(3), uA(14)] }] },   // 12/04 kaito2 毎時（K582）：足軽側が二十四人に背から囲まれ二十四ずつ受けて倒れた（419・485・509秒）→傷 0.35・侍4→3・足軽19→14
        { t: 32, say: ['組頭', '矢倉の弓じゃ！　身を低く！'], foes: [{ name: '矢倉の弓衆', from: { x: OTE.x + 12, z: OTE.z - 24 }, list: [uB(8)] }] }],
      reward: '大手の木戸を破った' },
    // 12/04 kaito2 毎時（K582・1.11）：足軽側が大手の受けの深手のまま木戸の内の侍に入り、段6 で倒れた（452・485秒）。間に短い立て直し
    { kind: 'rest', dur: 6, heal: 0.6, say: [['組頭', '木戸は破れた。傷を縛れ。内から侍が来るぞ', 2.6]] },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: OTE.x - 8, z: OTE.z - 16 }, obj: '大手の木戸の内で、押し返しに出た長野の侍を討つ', limit: 90,
      say: [['組頭', '木戸の内から侍が出た。囲んで討て', 3.2]],
      foes: [{ name: '木戸の内の長野の侍', from: ((p) => ({ x: p.x + (0), z: p.z + (-14) }))({ x: OTE.x - 8, z: OTE.z - 16 }), list: [uS(3), uA(10)] }],
      reward: '木戸の内の侍を討った' },
    // 12/04 クラウドわ（1.11 残り）：足軽側が木戸の内の深手のまま二の丸の三十四人に入り、三本に一本倒れた。間に立て直しを置き、二の丸の守りの刃を少し弱く・数を少し減らす
    { kind: 'rest', dur: 6, heal: 0.6, say: [['組頭', '木戸の内は片付いた。傷を縛れ。二の丸の坂じゃ', 2.6]] },
    { kind: 'fight', at: NINO, limit: 100, obj: '二の丸へ攻め上る', title: '二の丸', sub: '二の丸の城兵が坂の上で槍を揃える',
      say: [['内藤昌秀', '坂を一気に上れ！　足を止めれば上から突かれるぞ', 3.2]],
      foes: [{ name: '二の丸の守り', from: { x: NINO.x, z: NINO.z - 10 }, dmg: 0.4, list: [uS(4), uA(22), uG(3)] }],
      reward: '二の丸を取った' },
    // K582（12/03 クラウドす）：Web 版の act bot が二の丸の三十四人を討った深手のまま逆寄せ（崩れぬ組）に入り、段の頭20秒で倒れた（711秒）。間に短い立て直しを置く
    { kind: 'rest', dur: 6, heal: 0.5, say: [['組頭', '二の丸を取ったぞ。傷を縛れ。本丸の方が騒がしい', 2.6]] },
    // K722②（11/27 クラウドさ・要件書の⑥「長野勢の逆寄せ」・見せ場「最後まで抵抗する長野業盛側を強く描く」）：前は櫓の弓を討つだけの段だった。
    //   二の丸を取った直後、本丸から堀切を渡って長野勢が取り返しに来る。逆寄せの兵は崩れず（noRout）、最後の数人まで槍を入れて来る
//   （崩れない分、刃は弱め dmg 0.45・弓は外した：一回目の act bot で次の大堀切の段に深手のまま入り806秒で倒れた）
    { kind: 'fight', at: { x: NINO.x + 6, z: NINO.z - 10 }, obj: '二の丸へ逆寄せに来た長野勢を押し返す', limit: 60, title: '逆寄せ', sub: '長野勢が本丸から二の丸を取り返しに来る',
      say: [['長野の侍', '二の丸を返せ！　箕輪の者は一歩も退くな！', 3.2], ['組頭', '逆寄せじゃ！　こやつら退かぬぞ、槍を揃えよ', 3.2]],
      foes: [{ name: '長野の逆寄せ', from: { x: HORI.x + 4, z: HORI.z - 6 }, noRout: 999, morale: 100, dmg: 0.45, list: [{ type: 'samurai', n: 1, o: { name: '長野の組頭 和田' } }, uA(8)] }],
      later: [{ t: 30, say: ['長野の侍', 'まだじゃ！　もう一度押せ！'], foes: [{ name: '長野の二度目の逆寄せ', from: { x: HORI.x - 8, z: HORI.z - 8 }, noRout: 999, morale: 100, dmg: 0.45, list: [uA(6)] }] }],
      reward: '長野の逆寄せを押し返した' },
    // K652②：二の丸と本丸の間の大堀切（箕輪城の一番の堀・castles/minowa.js）。堀の底へ下りて向こうの土塁を上る
    { kind: 'rest', dur: 8, heal: 0.6, say: [['組頭', '二の丸は取った。息を継げ。次は大堀切じゃ', 2.8]] },
    { kind: 'hold', at: HORI, label: '大堀切', obj: '大堀切の底で、土塁の上から突く城兵を凌ぎ、本丸の口を取る', r: 14, dur: 65,
      title: '大堀切', sub: '本丸の前の深い堀。上から槍と石が来る',
      say: [['内藤昌秀', '堀の底で止まるな。土塁へ取り付け！', 3]],
      waves: [
        { t: 5, say: ['長野の侍', '堀へ落とせ！'], foes: [{ name: '土塁の守り', from: { x: HORI.x + 6, z: HORI.z - 16 }, list: [{ type: 'samurai', n: 1, o: { name: '長野の組頭 白川' } }, uS(2), uA(14)] }] },
        { t: 32, say: ['組頭', '石が来る！　土塁の陰へ！'], foes: [{ name: '本丸の弓', from: { x: HORI.x - 10, z: HORI.z - 20 }, list: [uB(6), uA(6)] }] }],
      reward: '大堀切を越えた' },
    { kind: 'rest', dur: 8, heal: 0.5, say: [['組頭', '堀は越えた。傷を縛れ。本丸じゃ', 2.8]] },   // K652②：段が六つになり、本丸の頭で深手のまま倒れた回がある（act bot 11/25）
    // 11/21 cloud-41：最後の段が七分の上限まで延びた（通しで箕輪 731・蒲原 709秒）。若田原 120・二の丸 100・本丸 120 秒を上限に（六割崩していれば済）。通しで若田原だけで 300 秒かかった
    { kind: 'fight', at: HON, limit: 120, obj: '本丸に攻め入り、業盛の旗本を崩す', title: '本丸', sub: '長野業盛の旗本が最後の槍を構える',
      say: [['長野業盛', '春風に梅も桜も散り果てて……ここが長野の最期の場じゃ', 3.6]],
      foes: [{ name: '長野業盛の旗本', from: { x: HON.x, z: HON.z - 8 }, noRout: 999, morale: 100, list: [busho('長野業盛', { mustLive: false, invuln: false }), uS(6), uA(16)] }],
      // K722② 見せ場：旗本は崩れず（noRout・数が四より減った時だけ崩れる共通の決まりはそのまま）、業盛の後ろの持仏堂から近習が最後の槍に出る
      later: [{ t: 35, say: ['長野の近習', '殿の御最期を汚させはせぬ！　持仏堂へは一人も通さぬ！'], foes: [{ name: '持仏堂の近習', from: { x: HON.x - 6, z: HON.z - 14 }, noRout: 999, morale: 100, dmg: 0.45, list: [uS(1), uA(4)] }] }],
      reward: '本丸を落とした' },
  ],
  win: {
    banner: '箕輪城 落城', sub: '長野業盛は持仏堂で自刃。西上野は武田の手に', award: '箕輪城を落とした',
    say: [['物見', '業盛殿、持仏堂にて御自害……', 3],
      ['内藤昌秀', '六度退いた城じゃ。よう戦った城兵を、手厚く葬れ', 3.4]],
  },
}), { plan: MINOWA_PLAN, at: { x: 0, z: 0 }, lift: 0, team: 1, life: false });
export default d02_minowa;
