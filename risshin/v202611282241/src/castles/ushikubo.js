// 牛久保城（三河国 宝飯郡・永禄四年〔1561〕は今川方の牧野成定の城）。K656 K655 今川編 i12・11/28 クラウドか。
// 手本と出所：『三河物語』B（元康が今川を離れ、牛久保を攻めた）・豊川市の牛久保城跡の解説 C（豊川の西の河岸段丘の上の平城。本丸・二の丸・三の丸を堀で区切り、
//   まわりは低い田と川）・docs/kaito_refs_all/20261126/imagawa15_spec.md の 12（戦場：城・川・田・木戸・城下／外郭を失い内郭へ退く）・
//   docs/books/master_shiro.md（戦国の土の城＝土塁と空堀に柵・冠木門・物見櫓）。石垣と白壁は後の代の物なので出さない。広さと並びは戦の広さに合わせた推定。
// 座標は i12 の城の台 USHI=(-85,52) を原点にした局所の値。松平の寄せは北東（+x・-z）から、裏の水の手は南西（-x・+z）。
// 並び：西に本丸（内郭・牧野の館）・その東に二の丸・いちばん東に大手門のある三の丸（外郭）。
//   門の前の段 (55,-30) は大手の外の野で戦うので、三の丸の東の柵を 13 手前（x=42）に引いた（11/28 一度目は 50 で、本人が柵の角に詰まって倒れた）。
//   戦の段の場所（門の前 (55,-30)・内郭 (-1,0)・城の本隊 (-15,10)・城下の橋 (35,-6)・出だし (25,-12)）と城下の道に曲輪と口を合わせた。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const USHIKUBO_PLAN = {
  mon: 'imagawa', name: '牛久保城', type: 'hira', year: 1561, lifeDense: 0.6, lifeNoFlags: true,
  kuruwa: [
    { id: 'hon', name: '本丸', level: 0, wall: 'saku', hp: 700, kind: 'hon', capacity: 60, fallbackTo: null, defenseValue: 1,
      poly: rect(-24, 10, -16, 18), gapAt: [[10, -4], [-24, 12], [-6, 18]], gapW: 10 },
    { id: 'ni', name: '二の丸', level: -1, wall: 'saku', hp: 500, kind: 'ni', capacity: 50, fallbackTo: 'hon', defenseValue: .7,
      poly: rect(10, 30, -26, 10), gapAt: [[10, -4], [30, -15], [20, 10]], gapW: 10 },
    { id: 'san', name: '三の丸', level: -1, wall: 'saku', hp: 500, kind: 'ni', capacity: 50, fallbackTo: 'ni', defenseValue: .6,
      poly: rect(30, 42, -36, 0), gapAt: [[30, -15], [42, -25], [36, -36], [36, 0]], gapW: 10 },
  ],
  koguchi: [
    { id: 'ote', name: '大手門', from: 'out', to: 'san', kind: 'hira', gate: 'kabuki', at: [42, -25], rot: Math.PI / 2, w: 8, role: 'ote', maxFlow: 8, fireResistance: .35 },
    { id: 'kita', name: '三の丸の北の木戸', from: 'out', to: 'san', kind: 'hira', gate: 'kabuki', at: [36, -36], rot: 0, w: 8, maxFlow: 6 },
    { id: 'san', name: '二の丸の口', from: 'san', to: 'ni', kind: 'hira', gate: 'kabuki', at: [30, -15], rot: Math.PI / 2, w: 10, maxFlow: 8 },
    { id: 'hon', name: '本丸の口', from: 'ni', to: 'hon', kind: 'hira', gate: 'kabuki', at: [10, -4], rot: Math.PI / 2, w: 10, maxFlow: 8 },
    { id: 'mizu', name: '水の手の木戸', from: 'out', to: 'hon', kind: 'hira', gate: 'kabuki', at: [-24, 12], rot: Math.PI / 2, w: 8, maxFlow: 6 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[58, -32], [42, -25], [30, -15], [10, -4], [-4, 2]] }],
  hori: [
    { kind: 'karabori', pts: [[-28, -16], [-28, 4]], w: 3.5, deep: 2.5 },     // 本丸の西（水の手の木戸の脇は土橋で空ける）
    { kind: 'karabori', pts: [[-24, -20], [6, -20]], w: 3.5, deep: 2.5 },     // 本丸の北
    { kind: 'karabori', pts: [[12, -30], [28, -30]], w: 3.5, deep: 2.5 },     // 二の丸の北
    { kind: 'karabori', pts: [[46, -14], [46, 0]], w: 3.5, deep: 2.5 },       // 三の丸の東（大手の前は土橋で空ける）
  ],
  yagura: [{ id: 'ote', kind: 'monomi', at: [38, -31], rot: 0 }, { id: 'ni', kind: 'monomi', at: [26, 6], rot: 0 }, { id: 'hon', kind: 'monomi', at: [-19, -11], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [-11, -8], w: 8, d: 4, rot: 0, door: 1, name: '牧野の館', where: '本丸の館の奥' },
};
