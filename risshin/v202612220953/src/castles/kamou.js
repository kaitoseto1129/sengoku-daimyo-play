// 蒲生城（大隅国 蒲生郡・いまの姶良市蒲生町。弘治三年〔1557〕島津貴久が蒲生範清から攻め落とした山城）。12/15 kaito「全部の戦、砦とかもちゃんとなってるかな」
// 前は s10 の城が「茶色の箱を積んだ土塁と門・箱の櫓」で、坂の上では箱の片側が地面から浮いていた（12/15 の写真）。共通の城の作り（buildCastlePlan）に替える。
// 手本と出所：姶良市の蒲生城跡の解説（龍ヶ城とも。シラス台地の崖を空堀で断ち切った南九州の群郭式の山城。本丸・二の丸・堀切）
//   https://www.city.aira.lg.jp/ ・『島津国史』B・docs/books/master_shiro.md（土の城＝土塁と空堀に柵・冠木門・物見櫓）。石垣と白壁は出さない。
//   曲輪の広さと並びは戦の広さに合わせた推定（docs/forts_1215.md）。
// 座標は s10 の広げた後の (0,-140.8) を原点にした局所の値。島津の寄せは南（+z）の山道から。大手は前の門と同じ所（広げた後の z=-118.4）。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const KAMOU_PLAN = {
  mon: 'kamou', name: '蒲生城', type: 'yama', year: 1557, lifeDense: 0.4, lifeNoFlags: true,
  kuruwa: [
    { id: 'hon', name: '本丸', level: 4, wall: 'saku', hp: 700, kind: 'hon', capacity: 50, fallbackTo: null, defenseValue: 1,
      poly: rect(-30, 30, -42, -10), gapAt: [[0, -10], [-30, -26], [30, -26]], gapW: 10 },
    { id: 'ni', name: '二の丸', level: 0, wall: 'saku', hp: 550, kind: 'ni', capacity: 60, fallbackTo: 'hon', defenseValue: .7,
      poly: rect(-66, 66, -10, 22.4), gapAt: [[0, -10], [0, 22.4], [-40, 22.4], [40, 22.4], [-66, 6], [66, 6]], gapW: 12 },
  ],
  koguchi: [
    { id: 'ote', name: '大手門', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [0, 22.4], rot: 0, w: 12, role: 'ote', maxFlow: 10, fireResistance: .35 },
    { id: 'hon', name: '本丸の口', from: 'ni', to: 'hon', kind: 'hira', gate: 'kabuki', at: [0, -10], rot: 0, w: 10, maxFlow: 8 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[0, 50], [0, 22.4], [0, -10], [0, -30]] }],
  hori: [
    { kind: 'karabori', pts: [[-66, -12], [-34, -12]], w: 4, deep: 3 },   // 本丸と二の丸を断つ堀切（口の前は土橋で空ける）
    { kind: 'karabori', pts: [[34, -12], [66, -12]], w: 4, deep: 3 },
    { kind: 'karabori', pts: [[-30, -48], [30, -48]], w: 4, deep: 3 },     // 本丸の裏の堀切
  ],
  yagura: [{ id: 'w', kind: 'monomi', at: [-56, 14], rot: 0 }, { id: 'e', kind: 'monomi', at: [56, 14], rot: 0 }, { id: 'hon', kind: 'monomi', at: [20, -34], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [-6, -30], w: 12, d: 6, rot: 0, door: 1, name: '範清の館', where: '本丸の館の奥' },
};
