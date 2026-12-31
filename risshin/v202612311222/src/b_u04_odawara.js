// 上杉編 四戦目「小田原城の戦い」（永禄四年〔1561〕三月）。軽い型（light_battle.js）
//   史実：長尾景虎は関東の諸将を率いて（十万とも）北条氏康の小田原城を囲んだ。蓮池門のあたりまで攻め入ったが、氏康は籠城して出ず、
//   兵糧も尽きて一月ほどで囲みを解いた。帰りに鎌倉の鶴岡八幡宮で上杉憲政から上杉の名と関東管領を継ぎ、上杉政虎と名を改めた。
//   出所：Wikipedia「小田原城の戦い (1561年)」・小田原城天守閣の案内。天気は docs/weather_takeda_uesugi.md（春の晴れ・霞）
import { withCastle } from './light_castle.js';
import { ODAWARA1561_PLAN } from './castles/odawara1561.js';
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { uView } from './u_view.js';
import { odawaraLand1561, ODAWARA1561_VIEW, ODAWARA1561_ARMY, odawaraStand, odawaraWake } from './b_h02_odawara_k.js';   // K651：北条編 h02 の永禄四年の小田原の地面をそのまま使う（同じ戦は一つの戦場に。城も同じ所）

import { wideOf, wideCfg } from './field_wide.js';
import { waboku } from './k1225_waboku.js';

// 12/09 クラウドし K834：共通の倍（field_wide.js）。h02 と同じ広げ方＝段・味方・敵は wideCfg が倍に、蓮池門と殿の床几は城の絵図のまま
//   （÷WK して wideCfg で戻る・門からの間合いは倍）、酒匂川・城下・陣・退く道は野の点なので倍。地面は h02 と同じ odawaraLand1561。?k824=0 で前
const WK = wideOf('u04_odawara');
const UESUGI = { flag: 'uesugi', armor: 0x24221f };
const HOJO = { flag: 'hojo', armor: 0x2a2f3a };
const SPAWN = { x: 0, z: -150 };
const SAKAWA = { x: -30, z: -80 };      // 酒匂川のほとりの北条の物見
const TOWN = { x: 10, z: -20 };         // 城下の口（町の焼け跡）
const GATE = { x: 20 / WK, z: 40 / WK };          // 蓮池門の前（城の絵図の点）
const CAMP = { x: -10, z: -50 };        // 城下の陣
// K652②（11/25 Sanae・家の編を10分前後に）：逸話の段（K652⑥）＝景虎は蓮池門の前で馬を下り、城の鉄砲の届く所で悠々と酒を飲み、玉が鎧をかすめても動かなかった（『北越軍談』）。
//   本人は殿の横で、門から打って出る北条を寄せない。囲みを解いた後は、酒匂川へ退く道で北条の追い手を払う
const SAKE = { x: 8 / WK, z: 24 / WK };           // 蓮池門の前の殿の床几（城の絵図の点）
const SAKAWA2 = { x: -40, z: -108 };    // 酒匂川へ退く道

// 11/21 クラウド35（K563 ③の質）：北条の小田原城（居館と八幡山古郭）を置く（castles/odawara1561.js・出所 docs/battle_refs/odawara1561.md）。遠景の軽い形
export const u04_odawara = withCastle(lightBattle(wideCfg(WK, {
  id: 'u04_odawara',
  date: '永禄四年（1561）三月　春・霞　相模国 小田原',
  intro: '長尾景虎は関東の諸将を集め、北条氏康の小田原城を囲んだ。城下へ入り、門の前まで寄せる。',
  history: '永禄四年（1561）三月、長尾景虎は関東の諸将とともに小田原城を囲み、蓮池門のあたりまで攻め入った。氏康は城に籠もって出ず、景虎は一月ほどで囲みを解いた。帰りに鶴岡八幡宮で上杉の名と関東管領の職を継ぎ、上杉政虎と名を改めた。',
  sides: { a: { name: '長尾景虎と関東の諸将', mon: 'uesugi', faction: 'uesugi' }, b: { name: '北条氏康の軍', mon: 'hojo', faction: 'hojo' } },
  force: { a: 30000, b: 12000 },
  allyLook: UESUGI, foeLook: HOJO,
  thick: true,   // 型の受けの段の厚み（三の手・新手）を使う
  allyDmg: 0.3,   // 味方の刃（11/21 型の既定 0.4 では味方が先に討ち切り、本人の討ち取りが少なかった）
  minutes: 10,
  playerTaken: 0.5,   // K652②：段を足して長くなった分、本人の受ける傷を六割→五割（信長で出陣の一回目が足した段の前後で倒れた）
  restHp: 0.8,   // K652②：途中の立て直しで命を八割まで戻す（長くなった戦の後半で、信長で出陣の一回目が倒れた）
  stepLimit: 100,   // K652②：一つの段は百六十秒で次へ（light_battle.js）。12/03 kaito2 毎時（K582・K563）：Web 版 act bot 1064秒・手元 972秒と長すぎ（蓮池門・退く道が百六十秒の打ち切り近くまで続いた）→ 百秒に
  // 12/07 クラウドい：K781 左右の翼（sayu_army.js）は、城の外へ出て斬り合う北条の物見・足軽・鉄砲・追い手・打って出を先に。氏康の本隊と門の守りは城に籠もって二線に立つ（?k781sayu=0 で前）
  sayu: {
    first: /北条の物見|北条の物見の弓|渡って来る北条|北条の鉄砲|物陰の北条|北条の追い手|北条の打って出|蓮池門の打って出|北条の騎馬|北条の二の手/,
    still: (name) => /北条氏康の軍|蓮池門の守り|門の鉄砲衆|門を守る|北条の脇の門|北条の柵の守り/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: { ...odawaraLand1561(WK) },
  // K723 二回目：関東中の旗が集まる巨大な上杉軍（左右と後ろに関東諸将の大軍）。それでも城は落ちない
  // K661：h02 の城の内の北条の備（氏政の旗本・蓮池門の足軽・門の鉄砲衆・狼煙番）を同じ所に立てる。門の段で足軽と鉄砲衆が持ち場で戦い、打って出の段で門から出る
  setup(rt) {
    uView(rt, ODAWARA1561_VIEW.armies.map(([x, z, ...r]) => [x * WK, z * WK, ...r]), ODAWARA1561_VIEW.banners.map(([x, z, ...r]) => [x * WK, z * WK, ...r]));
    rt.flags.k661 = odawaraStand(rt, ODAWARA1561_ARMY.hojo().map((a) => (a.key === 'noroshi' ? { ...a, at: { x: a.at.x * WK, z: a.at.z * WK } } : a)), HOJO);   // 門の内は城の絵図のまま・狼煙番は倍の丘の上
  },
  update(rt) {
    const F = rt.flags, K = F.k661; if (!K) return;
    const st = F.step || 0;
    if (st >= 4) { odawaraWake(K.ashigaru, { stay: true, dmgP: 0.35 }); odawaraWake(K.gun, { stay: true, dmgP: 0.35 }); }   // 蓮池門の段（四つ目）から門の持ち場で戦う
    if (st >= 6 && K.ashigaru && !K.ashigaru._k661out) { K.ashigaru._k661out = true; K.ashigaru.stay = K.ashigaru.lbStay = false; K.ashigaru.seekRange = 60; K.ashigaru.order = 'attack'; }   // 酒の段から門を出て寄せる
  },

  allies: ODAWARA1561_ARMY.uesugi(),   // K661：h02 の酒匂川の向こうの景虎の本陣と同じ表

  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので 信長のシェフ21（上杉の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('十万と号す陣', '関東の諸将の旗が並び、景虎は小田原へ迫る')), dur: 12, heal: 0, say: [
      ['長尾景虎', '関東の者が皆ここに集うた。氏康を城から引きずり出す', 3.4],
      ['長尾景虎', '酒匂川に北条の物見がおる。まずそれを払え', 3.2]] },
    { kind: 'fight', at: SAKAWA, obj: '酒匂川のほとりで、北条の物見を払う', title: '酒匂川', sub: '北条の物見が川を見張る',
      say: [['組頭', '物見を逃がすな！　城へ知らせが行く！', 3]],
      foes: [{ name: '北条の物見', from: { x: SAKAWA.x + 6, z: SAKAWA.z + 10 }, list: [uS(2), uA(16)] },
        { name: '北条の物見の弓', from: { x: SAKAWA.x - 14, z: SAKAWA.z + 12 }, list: [uS(1), { type: 'bow', n: 6 }] }],
      reward: '酒匂川で北条の物見を払った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: SAKAWA.x + 14, z: SAKAWA.z + 12 }, obj: '酒匂川の浅瀬で、渡って来る北条の足軽を討て', limit: 90,
      say: [['組頭', '渡って来る北条の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '渡って来る北条の足軽', from: { x: SAKAWA.x + 22, z: SAKAWA.z + 24 }, list: [uS(2), uA(10)] }],
      reward: '渡って来る北条の足軽を破った' },
    { kind: 'fight', at: TOWN, obj: '城下の口で、北条の守りを破る', title: '城下', sub: '城下の口に北条の柵',
      say: [['長尾景虎の使番', '殿より。城下へ入れ。町の口の柵を破れ', 3.2]],
      foes: [{ name: '北条の柵の守り', from: { x: TOWN.x, z: TOWN.z + 12 }, list: [uS(3), uA(20)] },
        { name: '北条の鉄砲', from: { x: TOWN.x + 16, z: TOWN.z + 18 }, list: [uS(1), uG(6)] }],
      reward: '城下の口の柵を破った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: TOWN.x + -14, z: TOWN.z + 10 }, obj: '城下の焼け跡で、物陰の北条の鉄砲を討て', limit: 90,
      say: [['組頭', '物陰の北条の鉄砲が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '物陰の北条の鉄砲', from: { x: TOWN.x + -6, z: TOWN.z + 22 }, list: [uS(1), uA(6), uG(4)] }],
      reward: '物陰の北条の鉄砲を破った' },
    { kind: 'fight', at: GATE, obj: '蓮池門の前まで寄せる', title: '蓮池門', sub: '門の前に北条の兵が出ている',
      say: [['長尾景虎', '門の前まで寄せよ。氏康に越後の槍を見せてやれ', 3.2]],
      foes: [{ name: '蓮池門の守り', from: { x: GATE.x, z: GATE.z + 8 }, list: [uS(4), uA(18)] },
        { name: '門の鉄砲衆の加勢', from: { x: GATE.x + 14, z: GATE.z + 14 }, list: [uS(1), uG(6)] }],   // K661：門の鉄砲衆（h02 と同じ八挺）は持ち場に立つ。これは門の上からの加勢
      reward: '蓮池門の前まで寄せた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: GATE.x + 14, z: GATE.z + -12 }, obj: '蓮池門の前の堀端で、門を守る北条の足軽を討て', limit: 90,
      say: [['組頭', '門を守る北条の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '門を守る北条の足軽', from: { x: GATE.x + 22, z: GATE.z + 0 }, list: [uS(2), uA(10)] }],
      reward: '門を守る北条の足軽を破った' },
    { kind: 'rest', dur: 8, heal: 0.35, say: [['組頭', '息を整えよ。手負いは後ろへ回せ', 3]] },   // K652②：段が増えた分の立て直し（手当てと組の集め直し。待つ秒で稼ぐためではない）
    { kind: 'hold', at: SAKE, label: '殿の床几', obj: '門の前で酒を飲む殿の横に立ち、打って出る北条を寄せない', r: 14, dur: 70, limit: 95,   // 12/03 kaito2 毎時（K582）：thick で95秒＋三の手まで待って154秒→ 上限95秒（手と出る時は同じ）
      title: '蓮池門の酒', sub: '景虎は門の前に床几を据え、鉄砲の中で酒を飲む',
      say: [['長尾景虎', '酒を持て。氏康に、越後の者は玉を恐れぬと見せてやる', 3.4], ['組頭', '殿に玉が当たる！　前に立て！　盾になれ！', 3.2]],
      waves: [
        { t: 6, say: ['北条の侍', 'あの床几の者が景虎ぞ！　討ち取れ！'], foes: [{ name: '蓮池門の打って出', from: { x: SAKE.x + 10, z: SAKE.z + 30 }, list: [uS(3), uA(16)] }] },
        { t: 36, say: ['見張り', '脇の門からも出てきた！'], foes: [{ name: '北条の脇の門の兵', from: { x: SAKE.x - 28, z: SAKE.z + 26 }, list: [uS(2), uA(12)] }] }],
      reward: '酒を飲む殿の前を守り抜いた' },
    { kind: 'hold', at: CAMP, label: '城下の陣', obj: '陣へ戻り、城から打って出る北条を受け止める', r: 18, dur: 80, limit: 90,   // 12/03 kaito2 毎時（K582）：130秒→ 上限90秒（手と出る時は同じ）
      title: '打って出', sub: '城は落ちない。北条が門を開けて打って出る',
      say: [['長尾景虎の使番', '城は堅い。兵糧も減り、陣の者は疲れが出ておる。陣へ戻れ。北条が打って出るぞ', 3.4]],
      waves: [
        { t: 8, say: ['見張り', '門が開いた！　北条が打って出る！'], foes: [{ name: '北条の打って出', from: { x: CAMP.x + 10, z: CAMP.z + 44 }, list: [uS(3), uA(20)] }] },
        { t: 38, say: ['組頭', '二の手じゃ！　陣を崩すな！'], foes: [{ name: '北条の二の手', from: { x: CAMP.x - 24, z: CAMP.z + 40 }, list: [uS(2), uA(14)] }] }],
      reward: '陣で北条の打って出を受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: CAMP.x + -16, z: CAMP.z + 12 }, obj: '陣の後ろへ回る北条の足軽を斬り払え', limit: 60,   // 12/03 kaito2 毎時（K582）：act bot で敵へ26〜35m より近づけず九十秒近く続いた→ 六十秒
      say: [['組頭', '陣の後ろへ回る北条の足軽が出た。槍を揃えよ', 3.2]],
      foes: [{ name: '陣の後ろへ回る北条の足軽', from: { x: CAMP.x + -8, z: CAMP.z + 24 }, list: [uS(2), uA(10)] }],
      reward: '陣の後ろへ回る北条の足軽を破った' },
    { kind: 'fight', at: SAKAWA2, obj: '囲みを解いて酒匂川へ退く道で、北条の追い手を払う', title: '退く道', sub: '一月の囲みを解く。北条が後ろを突きに来る',
      say: [['長尾景虎の使番', '殿より。囲みを解く。後ろの追い手を払いながら酒匂川まで退け', 3.4]],
      foes: [{ name: '北条の追い手', from: { x: SAKAWA2.x + 8, z: SAKAWA2.z + 22 }, list: [uS(3), uA(16)] },
        { name: '北条の追い手の鉄砲', from: { x: SAKAWA2.x + 22, z: SAKAWA2.z + 26 }, list: [uS(1), uG(6)] }],
      later: [{ t: 28, say: ['組頭', '北条の騎馬が回り込むぞ！'], foes: [{ name: '北条の騎馬', from: { x: SAKAWA2.x - 26, z: SAKAWA2.z + 14 }, list: [uS(2), uA(12)] }] }],
      reward: '退く道で北条の追い手を払った' },
  ],
  win: {
    banner: '囲みを解く', sub: '氏康は城を出ない。景虎は鎌倉の鶴岡八幡宮へ向かう', award: '小田原の門の前まで寄せた',
    say: [['長尾景虎の使番', '兵糧が尽きかけております。諸将も国へ帰りたがっております', 3.2],
      ['長尾景虎', '囲みを解く。鎌倉へ寄り、八幡宮で関東管領を継ぐ', 3.4],   // 12/25 kaito2（K494 上杉編の名場面）：上杉の名跡・成田長泰を扇で打つ（『関八州古戦録』の伝え）
      ['長尾景虎', '憲政公より上杉の名跡を譲り受ける。今日よりは上杉政虎じゃ', 3.6],
      ['長尾景虎の使番', '社前で馬を下りなんだ成田長泰殿を、殿が扇で打たれました。成田殿は兵をまとめて国へ帰るとのこと', 4.4]],
  },
})), { plan: ODAWARA1561_PLAN, at: { x: 0, z: 0 }, lift: 0, team: 1, life: false });
// K1325（12/25）：勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(u04_odawara, { card: ['囲みを解く', '氏康は城を出ない。景虎は鎌倉の鶴岡八幡宮へ向かう'] });
export default u04_odawara;
