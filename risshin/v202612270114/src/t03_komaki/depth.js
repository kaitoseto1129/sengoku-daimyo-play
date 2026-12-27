import { wideOf } from '../field_wide.js';
const WD = wideOf('t03_komaki');   // K834 共通の倍（field_wide.js）
// ======================================================================
// 小牧の対陣　軍勢の厚み・陣立ての表（docs/army_depth_howto.md・docs/generals_toyo_toku_1108.md の 3）
//   北（−z）が楽田の羽柴、南（+z）が小牧山の徳川・信雄。両軍とも砦を並べて動かない（hold）。本物の隊は bind で結ぶ。
//   羽柴：秀吉（楽田の本陣）・秀長・堀秀政・池田恒興・池田元助・森長可・羽柴秀次（中入りの大将）・日根野弘就（二重堀）
//   徳川・信雄：家康（小牧山）・織田信雄・酒井忠次・本多忠勝・榊原康政・井伊直政
// ======================================================================
const F = (k) => (rt) => rt.flags[k];
// 12/20 04時 UTC クラウド 小牧の持ち主（01:52・02:50 の行の★「味方 4〜6人が遠景の大軍 #3 の中」・描かずの跡 _komaki_far4.mjs）：#3＝森長可の描いた備は
//   (96,-44)×WD＝(154,-70) に立ち、布陣の表（fujin_layout.js）の本物の『羽柴の後備え 10』(95,-40)×WD・森の陣の旗本・支度の足軽と同じ所に重なっていた
//   （段5 の森の陣で本人の四十 m 内に見えるので共通の隠し〔六十 m 外だけ〕も効かない）→描いた森の備は森の陣幕 (124,-24)×WD の後ろ（北）の (124,-60)×WD に置く。数・強さは同じ。?k1220mj=0 で前
export const K1220MJ = typeof location === 'undefined' || !/[?&]k1220mj=0(&|$)/.test(location.search);

// 備を名前で選び、陣立ての行き先も更新する。描く群だけ動かすと、次の更新で元の陣へ戻される。
export function moveSonae(rt, side, id, x, z) {
  const s = rt.flags.depth?.[side]?.sonae.find((q) => q.id === id);
  if (!s || s.bound || s.gone) return;
  s.hx = s.tx = x; s.hz = s.tz = z;
}

export const T03_DEPTH = {
  byMen: true,   // 軽い兵を布陣図の兵数の比で配る（docs/fujin/。豊臣A 11/9）
  bindTail: true,   // 本物の隊に結んだ備の後ろに、兵数の比の軽い列（army_depth_view.js の buildTail。クラウド厚み係 11/10）
  A: { name: '羽柴', facing: 0, honjin: { x: -40 * WD, z: -104 * WD }, mpu: 10, formation: '鶴翼', terrain: 'plain', flag: 'toyotomi', armor: 0x2b2723, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'nijubori', layer: 'sakite', wing: 'left', men: 2000, taisho: '日根野弘就', bind: F('fort') },
      { id: 'hori', layer: 'ichi', wing: 'center', men: 3000, taisho: '堀秀政', flag: 'hori', hold: true, at: { x: 6 * WD, z: -58 * WD } },
      { id: 'ikeda', layer: 'ichi', wing: 'right', men: 6000, taisho: '池田恒興', flag: 'ageha', hold: true, at: { x: 70 * WD, z: -92 * WD } },
      { id: 'mori', layer: 'ichi', wing: 'right', men: 3000, taisho: '森長可', flag: 'tsuru', hold: true, at: K1220MJ ? { x: 124 * WD, z: -60 * WD } : { x: 96 * WD, z: -44 * WD } },
      { id: 'motosuke', layer: 'ni', wing: 'right', men: 2000, taisho: '池田元助', flag: 'ageha', hold: true, at: { x: 118 * WD, z: -86 * WD } },
      { id: 'hidetsugu', layer: 'ni', wing: 'center', men: 8000, taisho: '三好信吉', hold: true, at: { x: 40 * WD, z: -112 * WD } },
      { id: 'hidenaga', layer: 'yobi', wing: 'left', men: 6000, taisho: '羽柴秀長', hold: true, at: { x: -112 * WD, z: -54 * WD } },
      // 布陣図（docs/fujin/t03_komaki.md）：楽田のまわりの砦に諸将。羽柴勢はおよそ七万（十万とも）
      { id: 'gamo', layer: 'yobi', wing: 'right', men: 3000, taisho: '蒲生氏郷', hold: true, at: { x: 150 * WD, z: -124 * WD } },
      { id: 'kato', layer: 'yobi', wing: 'right', men: 2000, taisho: '加藤光泰', hold: true, at: { x: 104 * WD, z: -150 * WD } },
      { id: 'hosokawa', layer: 'yobi', wing: 'left', men: 3000, taisho: '細川忠興', hold: true, at: { x: -150 * WD, z: -112 * WD } },
      { id: 'niwa', layer: 'gozume', wing: 'left', men: 3000, taisho: '丹羽長重', hold: true, at: { x: -164 * WD, z: -156 * WD } },
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 30000, taisho: '羽柴秀吉', bind: F('rakuda') },
    ] },
  B: { name: '徳川・信雄', facing: Math.PI, honjin: { x: -100 * WD, z: 95 * WD }, mpu: 10, formation: '方円', terrain: 'castle', flag: 'tokugawa', armor: 0x1f1e1c, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'sakai', layer: 'sakite', wing: 'right', men: 5000, taisho: '酒井忠次', flag: 'katabami', hold: true, at: { x: -150 * WD, z: 78 * WD } },
      { id: 'honda', layer: 'ichi', wing: 'center', men: 2000, taisho: '本多忠勝', flag: 'honda', hold: true, at: { x: -56 * WD, z: 100 * WD } },
      { id: 'sakakibara', layer: 'ichi', wing: 'left', men: 2000, taisho: '榊原康政', flag: 'sakakibara', hold: true, at: { x: -20 * WD, z: 104 * WD } },
      { id: 'ii', layer: 'ni', wing: 'left', men: 3000, taisho: '井伊直政', flag: 'ii', hold: true, at: { x: 40 * WD, z: 112 * WD } },
      { id: 'nobukatsu', layer: 'honjin', wing: 'left', men: 10000, taisho: '織田信雄', bind: (rt) => rt.flags.honjin?.[1] },
      { id: 'hatamoto', layer: 'hatamoto', wing: 'center', men: 8000, taisho: '徳川家康', bind: (rt) => rt.flags.honjin?.[0] },
    ] },
  honjinView: { A: false, B: false },   // 楽田と小牧山の本陣は戦のファイル（camp.js）が作る
};
