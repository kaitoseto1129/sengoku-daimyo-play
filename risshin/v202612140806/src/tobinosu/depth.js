// 鳶ヶ巣山砦夜襲の陣立て（docs/fujin/tobinosu.md・docs/army_depth_howto.md）
// 酒井忠次の別働隊（およそ四千）は本物の隊と、南の森の遠景の後続（戦のファイルの F.hosts）。ここでは酒井の本隊と久間山へ回る手に結ぶ。
// 武田は尾根の五つの砦（姥ヶ懐・君ヶ伏床・中山・久間山・鳶ヶ巣山）に武田信実ら およそ千。砦の中は本物の兵、尾根の裏（北）に軽い備。
// 砦が落ちると、その裏の備は崩れて北の谷へ退く（fortFell の depthRout）。
const F = (k) => (rt) => rt.flags[k];
// 12/13 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0031-2 146秒★「戦う兵が遠景の大軍の中に埋もれる」：中山の裏の備 #2 に中山の守兵15人 (-22,-51)）：
//   中山・久間山の裏の備の前の列が曲輪の背（z -51・-52）と搦手の土橋に三歩まで寄り、搦手の内外に立つ守兵・退く守兵が軽い備の兵の中に立って見えた。
//   二つの備を尾根の裏へ五歩下げる（数・向き・目覚めの決まりは同じ）。?k1213tb=0 で前
const K1213TB = !(typeof location !== 'undefined' && /[?&]k1213tb=0/.test(location.search));
const BACK = K1213TB ? 5 : 0;
// 12/13 01:40 同（00:58 の残り：君ヶ伏床の裏の備 #1 (26,-53) に 401秒 relief の段で敵5〜7人が★4回）：姥ヶ懐・君ヶ伏床の裏の備も曲輪の背（z -43・-44）から九歩しか無く、
//   中山・久間山の直す前と同じ間だった。二つも五歩下げて四つの砦の間を揃える（数・向き・目覚めの決まりは同じ）。?k1213tc=0 で前
const K1213TC = !(typeof location !== 'undefined' && /[?&]k1213tc=0/.test(location.search));
const BACK2 = K1213TC ? 5 : 0;
export const depth = {
  A: { name: '酒井', facing: Math.PI, honjin: { x: 36, z: 40 }, mpu: 3, formation: '雁行', terrain: 'forest', flag: 'katabami', armor: 0x24221f, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'sakai', layer: 'sakite', wing: 'center', men: 2500, taisho: '酒井忠次', flag: 'katabami', bind: F('sakaiG') },
      { id: 'kuma', layer: 'ichi', wing: 'right', men: 500, taisho: '', flag: 'tokugawa', bind: F('kumaHand') },
    ] },
  // 11/18 クラウド kaito2：noFake で五つの砦の備に本物（depth_real）が立ち、砦の本物の守兵と二重になり、落ちた後の君ヶ伏床の外で六人が一点に重なった（act bot）。砦の兵は戦のファイルの本物だけ（real: false）
  B: { name: '武田', facing: 0, honjin: { x: -96, z: -63 }, mpu: 3, formation: '長蛇', terrain: 'mountain', flag: 'takeda', armor: 0x3a2622, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'f_uba', layer: 'ichi', wing: 'left', men: 150, taisho: '', at: { x: 66, z: -52 - BACK2 }, hold: true, real: false },
      { id: 'f_kimi', layer: 'ichi', wing: 'left', men: 150, taisho: '', at: { x: 26, z: -53 - BACK2 }, hold: true, real: false },
      { id: 'f_naka', layer: 'ichi', wing: 'center', men: 200, taisho: '', at: { x: -16, z: -60 - BACK }, hold: true, real: false },
      { id: 'f_kuma', layer: 'ichi', wing: 'right', men: 150, taisho: '', at: { x: -50, z: -61 - BACK }, hold: true, real: false },
      { id: 'f_tobi', layer: 'honjin', wing: 'right', men: 350, taisho: '武田信実', at: { x: -96, z: -63 }, hold: true, real: false },
    ] },
  honjinView: { A: false, B: false },
};
