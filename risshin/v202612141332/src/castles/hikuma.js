// 曳馬城（遠江国 敷知郡・引間城とも。永禄七年〔1564〕は飯尾連龍の城。のちの浜松城の古城＝今の浜松東照宮のあたり）。K656 K655 今川編 i13・11/28 クラウドせ。
// 手本と出所：『松平記』B（遠州忩劇で飯尾連龍が背き、氏真の軍が攻めたが城は落ちず和睦）・浜松市の引間城跡の解説 C（三方ヶ原台地の東の端の小高い所の城。
//   のちに家康が西へ広げて浜松城にした）・docs/books/master_shiro.md（戦国の土の城＝土塁と空堀に柵・冠木門・物見櫓）。
//   石垣と白壁は家康・堀尾の代の物なので出さない。広さと並びは戦の広さに合わせた推定。
// 座標は i13 の城の丘 HIKU=(45,-15) を原点にした局所の値。今川の寄せは南西（-x・+z）の城下の道から。
// 並び：丘の頂に本丸（連龍の館）・その西の一段低い所に二の丸（西に大手の冠木門・南に南の木戸）・本丸の北東に東の木戸（搦手）。
//   戦の段の場所（城下 (-30,20)・西の口 (-30,35)・南の木戸の外 (-30,51)・東の木戸 (10,-20)・連龍の打って出る (-40,15)）は皆、曲輪の外か口の前。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const HIKUMA_PLAN = {
  mon: 'imagawa', name: '曳馬城', type: 'yama', year: 1564, lifeDense: 0.6, lifeNoFlags: true,
  kuruwa: [
    { id: 'ni', name: '二の丸', level: -1, wall: 'saku', hp: 500, kind: 'ni', capacity: 50, fallbackTo: 'hon', defenseValue: .7,
      poly: rect(-26, -8, -14, 14), gapAt: [[-26, 2], [-16, 14], [-8, -2]], gapW: 10 },
    { id: 'hon', name: '本丸', level: 0, wall: 'saku', hp: 700, kind: 'hon', capacity: 60, fallbackTo: null, defenseValue: 1,
      poly: rect(-8, 14, -16, 8), gapAt: [[-8, -2], [10, -16]], gapW: 10 },
  ],
  koguchi: [
    { id: 'ote', name: '大手門', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [-26, 2], rot: Math.PI / 2, w: 8, role: 'ote', maxFlow: 8, fireResistance: .35 },
    { id: 'minami', name: '南の木戸', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [-16, 14], rot: 0, w: 8, maxFlow: 7 },
    { id: 'hon', name: '本丸の口', from: 'ni', to: 'hon', kind: 'hira', gate: 'kabuki', at: [-8, -2], rot: Math.PI / 2, w: 10, maxFlow: 8 },
    { id: 'kara', name: '東の木戸', from: 'out', to: 'hon', kind: 'hira', gate: 'kabuki', at: [10, -16], rot: 0, w: 8, maxFlow: 6 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[-55, 30], [-26, 2], [-14, 0], [-8, -2], [2, -4]] }],
  hori: [
    { kind: 'karabori', pts: [[-30, -16], [-30, -4]], w: 3.5, deep: 2.5 },   // 二の丸の西（大手の前は土橋で空ける）
    { kind: 'karabori', pts: [[-30, 8], [-30, 18], [-22, 18]], w: 3.5, deep: 2.5 }, // 二の丸の南西の角
    { kind: 'karabori', pts: [[-4, 12], [18, 12]], w: 3.5, deep: 2.5 },      // 本丸の南
    { kind: 'karabori', pts: [[18, 10], [18, -12]], w: 3.5, deep: 2.5 },     // 本丸の東
  ],
  yagura: [{ id: 'ote', kind: 'monomi', at: [-22, 10], rot: 0 }, { id: 'hon', kind: 'monomi', at: [10, 4], rot: 0 }, { id: 'kara', kind: 'monomi', at: [4, -12], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [4, -6], w: 8, d: 4, rot: 0, door: 1, name: '本丸の館', where: '本丸の館の奥' },
};
