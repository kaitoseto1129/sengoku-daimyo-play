// 刈谷城（三河国 碧海郡・亀城とも。永禄三年〔1560〕は水野信近の城）。K656 K655 今川編 i11・11/28 クラウドわ。
// 手本と出所：『信長公記』A（鳴海の岡部元信が駿河へ帰る道で刈谷を攻め、水野信近を討った）・刈谷市の刈谷城跡（亀城公園）の解説 C
//   （天文二年〔1533〕水野忠政が衣ヶ浦の東の岸の台地に築いた。本丸・二の丸・三の丸を堀で区切った平城）・docs/books/master_shiro.md
//   （戦国の土の城＝土塁と空堀に柵・冠木門・物見櫓）。石垣と白壁の櫓は江戸の代の物なので出さない。衣ヶ浦の水は描かない（寄せの道と段が西にあるため）。
//   広さと並びは戦の広さに合わせた推定。
// 座標は i11 の城の台地 KARI=(40,-10) を原点にした局所の値。岡部の寄せは南西（-x・+z）から。
// 並び：南西に大手の冠木門のある三の丸・その北に本丸（信近の館）・本丸の東に二の丸と櫓。
//   戦の段の場所（門の前 (-6,8)・門 (-4,4)・本丸 (10,-12)・信近 (12,-14)・二の丸の櫓 (10,-24)〜(22,-36)・本丸の前の受け (40,-30)）に曲輪を合わせた。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const KARIYA_PLAN = {
  mon: 'mizuno', name: '刈谷城', type: 'yama', year: 1560, lifeDense: 0.6, lifeNoFlags: true,
  kuruwa: [
    { id: 'san', name: '三の丸', level: -1, wall: 'saku', hp: 500, kind: 'ni', capacity: 50, fallbackTo: 'hon', defenseValue: .6,
      poly: rect(-16, 6, -4, 16), gapAt: [[-16, 8], [-6, 16], [1, -4], [6, 6]], gapW: 10 },
    { id: 'hon', name: '本丸', level: 0, wall: 'saku', hp: 700, kind: 'hon', capacity: 60, fallbackTo: null, defenseValue: 1,
      poly: rect(-4, 18, -30, -4), gapAt: [[1, -4], [18, -16], [7, -30]], gapW: 10 },
    { id: 'ni', name: '二の丸', level: -1, wall: 'saku', hp: 500, kind: 'ni', capacity: 50, fallbackTo: 'hon', defenseValue: .7,
      poly: rect(18, 50, -42, -4), gapAt: [[18, -16], [18, -34], [50, -24], [34, -42], [34, -4]], gapW: 10 },
  ],
  koguchi: [
    { id: 'ote', name: '大手門', from: 'out', to: 'san', kind: 'hira', gate: 'kabuki', at: [-16, 8], rot: Math.PI / 2, w: 8, role: 'ote', maxFlow: 8, fireResistance: .35 },
    { id: 'minami', name: '三の丸の南の口', from: 'out', to: 'san', kind: 'hira', gate: 'kabuki', at: [-6, 16], rot: 0, w: 8, maxFlow: 7 },
    { id: 'hon', name: '本丸の口', from: 'san', to: 'hon', kind: 'hira', gate: 'kabuki', at: [1, -4], rot: 0, w: 10, maxFlow: 8 },
    { id: 'naka', name: '二の丸の口', from: 'hon', to: 'ni', kind: 'hira', gate: 'kabuki', at: [18, -16], rot: Math.PI / 2, w: 10, maxFlow: 7 },
    { id: 'higashi', name: '二の丸の東の口', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [50, -24], rot: Math.PI / 2, w: 8, maxFlow: 6 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[-40, 14], [-16, 8], [-4, 4], [1, -4], [8, -12]] }],
  hori: [
    { kind: 'karabori', pts: [[-20, -8], [-20, 2]], w: 3.5, deep: 2.5 },      // 三の丸の西（大手の前は土橋で空ける）
    { kind: 'karabori', pts: [[-20, 14], [-20, 20], [-12, 20]], w: 3.5, deep: 2.5 }, // 三の丸の南西の角
    { kind: 'karabori', pts: [[-8, -34], [-8, -10]], w: 3.5, deep: 2.5 },     // 本丸の西
    { kind: 'karabori', pts: [[54, -40], [54, -32]], w: 3.5, deep: 2.5 },     // 二の丸の東（東の口の脇）
  ],
  yagura: [{ id: 'ote', kind: 'monomi', at: [-12, 12], rot: 0 }, { id: 'hon', kind: 'monomi', at: [14, -26], rot: 0 }, { id: 'ni', kind: 'monomi', at: [44, -38], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [7, -20], w: 8, d: 4, rot: 0, door: 1, name: '本丸の館', where: '本丸の館の奥' },
};
