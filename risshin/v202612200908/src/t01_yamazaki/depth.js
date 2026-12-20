import { wideOf } from '../field_wide.js';
const WD = wideOf('t01_yamazaki');   // K834 共通の倍（field_wide.js）
// ======================================================================
// 山崎の戦い　軍勢の厚み・陣立ての表（docs/army_depth_howto.md・docs/generals_toyo_toku_1108.md の 1）
//   ゲームの 1 は実の 6m。北（−z）が明智、南（+z）が羽柴。本物の兵の隊は bind で結ぶ。軽い備は奥の層と翼だけ（自分からは出ない）。
//   羽柴：高山右近（中央先鋒）・中川清秀（中央左）・池田恒興（川手）・堀秀政（中央の二陣）・秀長と官兵衛（山手）・丹羽長秀と織田信孝（後詰）・秀吉（本陣）
//   明智：斎藤利三（前衛）・伊勢貞興（川手→中川へ）・津田信春（淀川側）・松田政近（山手）・阿閉貞征（中央の二陣）・御牧兼顕（殿）・勝竜寺城の留守（後詰。秀満は安土城）・光秀（御坊塚）
// ======================================================================
const F = (k) => (rt) => rt.flags[k];

export const T01_DEPTH = {
  byMen: true,   // 軽い兵を布陣図の兵数の比で配る（docs/fujin/。豊臣A 11/9）
  bindTail: true,   // 本物の隊に結んだ備の後ろに、兵数の比の軽い列（army_depth_view.js の buildTail。クラウド厚み係 11/10）
  A: { name: '羽柴', facing: Math.PI, honjin: { x: -34 * WD, z: 112 * WD }, mpu: 6, formation: '鶴翼', terrain: 'marsh', flag: 'toyotomi', armor: 0x2a2622, openAt: 9999, attrition: 0.002,
    sonae: [
      { id: 'takayama', layer: 'sakite', wing: 'center', men: 2000, taisho: '高山右近', flag: 'shichiyo', bind: F('taka') },
      { id: 'nakagawa', layer: 'ichi', wing: 'left', men: 2500, taisho: '中川清秀', flag: 'kurusu', bind: F('naka') },
      { id: 'ikeda', layer: 'ichi', wing: 'right', men: 4000, taisho: '池田恒興', flag: 'ageha', bind: F('ikedaR') },
      { id: 'hidenaga', layer: 'ichi', wing: 'left', men: 4000, taisho: '羽柴秀長', bind: F('tenno') },
      { id: 'hori', layer: 'ni', wing: 'center', men: 3000, taisho: '堀秀政', flag: 'hori', bind: F('hori') },
      { id: 'kato', layer: 'ni', wing: 'right', men: 1000, taisho: '加藤光泰', bind: F('kato') },
      { id: 'niwa', layer: 'yobi', wing: 'left', men: 3000, taisho: '丹羽長秀', flag: 'sujikai', hold: true, at: { x: -70 * WD, z: 150 * WD } },
      { id: 'nobutaka', layer: 'yobi', wing: 'right', men: 4000, taisho: '織田信孝', flag: 'oda', hold: true, at: { x: 34 * WD, z: 150 * WD } },
      { id: 'kuroda', layer: 'yobi', wing: 'left', men: 2000, taisho: '黒田官兵衛', flag: 'kuroda', hold: true },
      // 12/12 11:15 UTC クラウド 山崎の持ち主（act bot --mobile 3戦の★★『戦う兵が遠景の大軍の中に埋もれる』266〜351秒 9〜119回）：
      //   後詰の置き場を表が本陣の真後ろ (-54,209) に決め、富田の軍議の場（本人と諸将・旗本 134人が集まる所）に重なっていた→山手の後ろ（黒田の備の後ろ・天王山の側）へ
      { id: 'nakamura', layer: 'gozume', wing: 'center', men: 3000, taisho: '中村一氏', hold: true, at: { x: -69 * WD, z: 119 * WD } },
      // 布陣図（docs/fujin/t01_yamazaki.md）：羽柴勢およそ四万。秀吉の旗本と後詰を厚く
      // 12/19 17:15 UTC クラウド 山崎の持ち主（#9 の揺れ）：本陣の後ろへ二十五m 余計に下げ（軍議の諸将・退く兵の集まる本陣の真後ろを空ける）、横へはずらさない（b_t01_yamazaki.js tailFoeHide の noSide）
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 10000, taisho: '羽柴秀吉', bind: F('hideG'), tailBack: 25, noSide: true },
    ] },
  B: { name: '明智', facing: 0, honjin: { x: 18 * WD, z: -158 * WD }, mpu: 6, formation: '鶴翼', terrain: 'marsh', flag: 'akechi', armor: 0x2c2a27, openAt: 9999, attrition: 0.003,
    sonae: [
      { id: 'saito', layer: 'sakite', wing: 'center', men: 2000, taisho: '斎藤利三', bind: (rt) => rt.flags.saito || rt.flags.w1?.[1] },
      { id: 'ise', layer: 'ichi', wing: 'left', men: 2000, taisho: '伊勢貞興', bind: F('iseW') },
      { id: 'matsuda', layer: 'ichi', wing: 'left', men: 2000, taisho: '松田政近', bind: F('matsuda') },
      { id: 'tsuda', layer: 'ichi', wing: 'right', men: 2000, taisho: '津田信春', bind: F('tsuda') },
      // ⑤で前へ出る本物の隊と、位置・損耗・敗走をそろえる。後ろに健在の備を残さない。
      { id: 'atsuji', layer: 'ni', wing: 'center', men: 2000, taisho: '阿閉貞征', bind: F('atsuji') },
      { id: 'mizoo', layer: 'yobi', wing: 'center', men: 1500, taisho: '溝尾茂朝', bind: F('counter') },
      { id: 'mimaki', layer: 'yobi', wing: 'center', men: 1000, taisho: '御牧兼顕', bind: F('mimaki') },
      // 11/18 クラウド：明智秀満はこの日は安土城の守り（敗報で坂本へ退き、打出浜で堀秀政と戦う）で山崎にいない。勝竜寺城の留守の備として名を付けない
      { id: 'shoryuji', layer: 'gozume', wing: 'right', men: 2000, taisho: '', hold: true, at: { x: 92 * WD, z: -196 * WD } },
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 2000, taisho: '明智光秀', bind: F('mitsuG') },
    ] },
  honjinView: { A: false, B: false },   // 両軍の本陣（陣幕・馬印）は戦のファイルが作る
};
