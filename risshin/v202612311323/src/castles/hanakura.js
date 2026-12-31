// 花倉城（駿河国 志太郡・葉梨城とも。天文五年〔1536〕花倉の乱で玄広恵探が籠った城）。K656 K657② 今川編 i01・12/04 クラウドさ。
// 手本と出所：『今川記』B（恵探は花倉城に籠り、落ちて普門寺で自害）・藤枝市の花倉城跡の解説 C（烏帽子形山の尾根に曲輪を並べた山城。
//   本曲輪・二の曲輪と、尾根を断つ堀切が残る）・docs/books/master_shiro.md（戦国の土の城＝切岸と堀切・柵・冠木門・物見櫓）。
//   石垣・白壁は後の代の物なので出さない。広さと並びは戦の広さに合わせた推定。
// 座標は i01 の城の山 HANA=(50,-20) を原点にした局所の値。承芳の方の寄せは南西（-x・+z）の山道から。
// 並び：南西の山道の上に外曲輪・その奥に大手の冠木門のある二の曲輪・尾根の高い所に本曲輪（恵探の館）・その奥を堀切で断つ。
//   戦の段の場所（外曲輪 (-30,22)・門の前 (-8,6)・門の内 (-4,2)・櫓の弓 (10,-10)・曲輪の兵 (24,0)・裏から出る (20,18)）に曲輪を合わせた。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const HANAKURA_PLAN = {
  mon: 'imagawa', name: '花倉城', type: 'yama', year: 1536, lifeDense: 0.5, lifeNoFlags: true,
  kuruwa: [
    { id: 'soto', name: '外曲輪', level: -3, wall: 'saku', hp: 400, kind: 'ni', capacity: 40, fallbackTo: 'ni', defenseValue: .5,
      poly: rect(-38, -14, 14, 34), gapAt: [[-38, 24], [-26, 34], [-14, 18]], gapW: 10 },
    { id: 'ni', name: '二の曲輪', level: -1, wall: 'saku', hp: 500, kind: 'ni', capacity: 50, fallbackTo: 'hon', defenseValue: .7,
      poly: rect(-6, 16, -14, 12), gapAt: [[-6, 4], [16, -2], [6, 12]], gapW: 10 },
    { id: 'hon', name: '本曲輪', level: 0, wall: 'saku', hp: 700, kind: 'hon', capacity: 60, fallbackTo: null, defenseValue: 1,
      poly: rect(16, 36, -18, 8), gapAt: [[16, -2], [26, 8]], gapW: 10 },
  ],
  koguchi: [
    { id: 'ote', name: '大手の冠木門', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [-6, 4], rot: Math.PI / 2, w: 8, role: 'ote', maxFlow: 8, fireResistance: .35 },
    { id: 'soto', name: '外曲輪の木戸', from: 'out', to: 'soto', kind: 'hira', gate: 'kabuki', at: [-38, 24], rot: Math.PI / 2, w: 8, maxFlow: 7 },
    { id: 'hon', name: '本曲輪の口', from: 'ni', to: 'hon', kind: 'hira', gate: 'kabuki', at: [16, -2], rot: Math.PI / 2, w: 10, maxFlow: 8 },
    { id: 'ura', name: '裏の木戸', from: 'out', to: 'hon', kind: 'hira', gate: 'kabuki', at: [26, 8], rot: 0, w: 8, maxFlow: 6 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[-60, 40], [-38, 24], [-20, 14], [-6, 4], [6, 0], [16, -2], [24, -6]] }],
  hori: [
    { kind: 'karabori', pts: [[-10, -14], [-10, -2]], w: 3.5, deep: 2.5 },   // 二の曲輪の西（大手の前は土橋で空ける）
    { kind: 'karabori', pts: [[-10, 10], [-10, 14]], w: 3.5, deep: 2.5 },
    { kind: 'horikiri', pts: [[40, -24], [40, 14]], w: 4.5, deep: 3.5 },      // 本曲輪の奥で尾根を断つ堀切
    { kind: 'karabori', pts: [[18, -22], [34, -22]], w: 3, deep: 2.5 },       // 本曲輪の北の切岸の下
  ],
  yagura: [{ id: 'ote', kind: 'monomi', at: [-2, 10], rot: 0 }, { id: 'ni', kind: 'monomi', at: [10, -10], rot: 0 }, { id: 'hon', kind: 'monomi', at: [32, -14], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [26, -8], w: 8, d: 4, rot: 0, door: 1, name: '本曲輪の館', where: '本曲輪の館の奥' },
};
