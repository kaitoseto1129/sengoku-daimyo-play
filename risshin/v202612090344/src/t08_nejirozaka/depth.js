// ======================================================================
// 根白坂　軍勢の厚み・陣立ての表（docs/army_depth_howto.md・docs/fujin/t08_nejirozaka.md）
//   北（−z）が豊臣（羽柴秀長の総勢八万余）、南（+z）が坂の下の島津（布陣図は二万余・始まりの札は三万五千。札に合わせた）。両軍とも動かない（hold）。
//   戦うのは砦の塀と坂（本物の兵）だけ。軽い備は砦の後ろの丘と、坂の下の田の奥と左右に置く（clear の外）。
//   本陣（秀長・義珍・義久・家久）は戦のファイル（honjin.js）が作るので honjinView は切る。
// ======================================================================
import { NW } from './wide.js';   // 12/09 クラウドわ K834：坂の下・砦の後ろの備は野の倍（砦は絵図のまま）
const F = (k) => (rt) => rt.flags[k];

export const T08_DEPTH = {
  byMen: true,
  bindTail: true,   // 本物の隊に結んだ備の後ろに、兵数の比の軽い列（army_depth_view.js の buildTail。クラウド厚み係 11/10）
  A: { name: '豊臣', facing: 0, honjin: NW.fw(14, -96), mpu: 6, formation: '方円', terrain: 'castle', flag: 'toyotomi', armor: 0x2a2622, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'miyabe', layer: 'sakite', wing: 'center', men: 10000, taisho: '宮部継潤', bind: F('miyabe') },
      // 後詰は東の尾根。砦の北や西に置くと、到着する本物の隊と旗の来る方が食い違う。
      { id: 'kuroda', layer: 'ni', wing: 'left', men: 5000, taisho: '黒田孝高', flag: 'kuroda', hold: true, at: NW.fw(96, 30) },
      { id: 'kobayakawa', layer: 'ni', wing: 'right', men: 10000, taisho: '小早川隆景', flag: 'kuki', hold: true, at: NW.fw(100, 42) },
      { id: 'ukita', layer: 'yobi', wing: 'left', men: 15000, taisho: '宇喜多秀家', flag: 'ukita', hold: true, at: NW.fw(-78, -142) },
      { id: 'hidenaga2', layer: 'hatamoto', wing: 'right', men: 20000, taisho: '', hold: true, at: NW.fw(66, -148) },
      { id: 'hidenaga', layer: 'honjin', wing: 'center', men: 15000, taisho: '羽柴秀長', bind: F('hidenaga') },
      { id: 'gozume', layer: 'gozume', wing: 'center', men: 8000, taisho: '', hold: true, at: NW.fw(-6, -150) },
      { id: 'konida', layer: 'konida', wing: 'center', men: 1500, hold: true, at: NW.fw(20, -168) },
    ] },
  B: { name: '島津', facing: Math.PI, honjin: NW.fw(4, 150), mpu: 6, formation: '魚鱗', terrain: 'plain', flag: 'shimazu', armor: 0x1e1c1c, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'saruwatari', layer: 'sakite', wing: 'center', men: 5000, taisho: '猿渡信光', hold: true, at: NW.fw(-96, 104) },
      { id: 'yose_r', layer: 'ichi', wing: 'left', men: 6000, taisho: '', hold: true, at: NW.fw(104, 108) },
      { id: 'yoshihiro2', layer: 'ni', wing: 'center', men: 7000, taisho: '', hold: true, at: NW.fw(-72, 136) },
      { id: 'iehisa2', layer: 'ni', wing: 'left', men: 6000, taisho: '', hold: true, at: NW.fw(84, 140) },
      { id: 'yoshihisa2', layer: 'yobi', wing: 'right', men: 6000, taisho: '', hold: true, at: NW.fw(-40, 172) },
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 2000, taisho: '島津義珍', bind: F('shHon') },
      { id: 'gozume', layer: 'gozume', wing: 'left', men: 3000, taisho: '', hold: true, at: NW.fw(52, 172) },
    ] },
  honjinView: { A: false, B: false },
};
