import { wideOf } from '../field_wide.js';
const WD = wideOf('t03b_nagakute');   // K834 共通の倍（field_wide.js）
// ======================================================================
// 小牧・長久手 二　軍勢の厚み・陣立ての表（docs/army_depth_howto.md・docs/generals_toyo_toku_1108.md の 4）
//   西（−x）が退く道、東（+x）が白山林、南（+z）が仏ヶ根。本物の隊は bind で結ぶ（隊が出るまでは居ないもの）。
//   羽柴：三好信吉（後の秀次・白山林）・堀秀政（檜ヶ根）・池田恒興・池田元助・森長可（仏ヶ根）
//   徳川：家康・織田信雄（御旗山の本陣）・井伊直政（赤備え）・水野忠重・大須賀康高・榊原康政・丹羽氏次。本多忠勝は小牧に残り、この戦場へ置かない。
// ======================================================================
const F = (k) => (rt) => rt.flags[k];
// 白山林を襲う四将の支隊は合わせて約四千五百。旗本が来た時だけ後続を見せる。
const general = (name) => (rt) => {
  for (const g of rt.flags.waves || []) {
    if (!g.general || g.name !== name + 'の旗本') continue;
    for (const u of g.units) if (u.alive && !u.gone) return g;
  }
  return null;
};

// 12/11 kaito_play_1211 の5：水野・大須賀の備は白山林の奇襲（段1）まで居ない（b_t03b_nagakute.js の stage が arrive を 0 にする）。?k1211t=0 で前
const LATE = /[?&]k1211t=0(&|$)/.test(globalThis.location?.search || '') ? {} : { arrive: Infinity, late1211: true };
export const T03B_DEPTH = {
  byMen: true,   // 軽い兵を布陣図の兵数の比で配る（docs/fujin/。豊臣A 11/9）
  bindTail: true,   // 本物の隊に結んだ備の後ろに、兵数の比の軽い列を付ける（army_depth_view.js の buildTail。クラウド厚み係 11/10）
  A: { name: '羽柴（中入り）', facing: Math.PI / 2, honjin: { x: 12 * WD, z: -10 * WD }, mpu: 8, formation: '長蛇', terrain: 'road', flag: 'toyotomi', armor: 0x2b2723, openAt: 9999, attrition: 0,
    sonae: [
      // 信吉隊八千のうち二千は次の朝飯の本隊。二重に数えて中入り二万を超えない。
      { id: 'nobuyoshi', layer: 'sakite', wing: 'left', men: 6000, taisho: '三好信吉', bind: F('hideG') },
      { id: 'camp', layer: 'ichi', wing: 'left', men: 2000, taisho: '', bind: F('camp') },
      { id: 'hori', layer: 'ni', wing: 'center', men: 3000, taisho: '堀秀政', flag: 'hori', bind: F('hori') },
      { id: 'mori', layer: 'ichi', wing: 'right', men: 3000, taisho: '森長可', flag: 'tsuru', bind: F('moriG') },
      { id: 'motosuke', layer: 'ichi', wing: 'right', men: 4000, taisho: '池田元助', flag: 'ageha', bind: F('ikeSaki') },
      { id: 'ikeda', layer: 'hatamoto', wing: 'right', men: 2000, taisho: '池田恒興', flag: 'ageha', bind: F('ikeG') },
    ] },
  // 陣形の名を記す史料は無い（battle_refs）。左右を張り出す鶴翼の補正を掛けず、横並びに置く。
  B: { name: '徳川・信雄', facing: -Math.PI / 2, honjin: { x: 82 * WD, z: 50 * WD }, mpu: 8, formation: '横並び', terrain: 'plain', flag: 'tokugawa', armor: 0x1f1e1c, uma: 'ogi', openAt: 9999, attrition: 0,
    sonae: [
      { id: 'ii', layer: 'sakite', wing: 'right', men: 3000, taisho: '井伊直政', flag: 'ii', armor: 0x641610, bind: (rt) => rt.flags.aka?.[0] },
      { id: 'mizuno', layer: 'ichi', wing: 'center', men: 1500, taisho: '水野忠重', flag: 'mizuno', hold: true, ...LATE, at: { x: 118 * WD, z: 70 * WD } },
      { id: 'osuga', layer: 'ni', wing: 'left', men: 1500, taisho: '大須賀康高', hold: true, ...LATE, at: { x: 150 * WD, z: -78 * WD } },
      { id: 'sakakibara', layer: 'ni', wing: 'left', men: 750, taisho: '榊原康政', flag: 'sakakibara', bind: general('榊原康政') },
      { id: 'niwa', layer: 'ni', wing: 'left', men: 750, taisho: '丹羽氏次', bind: general('丹羽氏次') },
      { id: 'nobukatsu', layer: 'honjin', wing: 'left', men: 3000, taisho: '織田信雄', flag: 'nobukatsu', bind: (rt) => rt.flags.honjin?.[1] },
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 3300, taisho: '徳川家康', bind: (rt) => rt.flags.honjin?.[0] },
    ] },
  honjinView: { A: false, B: false },   // 御旗山の金扇の本陣は戦のファイルが作る
};
