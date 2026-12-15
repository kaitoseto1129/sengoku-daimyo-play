// 高尾城（伊予国新居郡・金子元宅の詰めの城。今の西条市氷見の高尾山）。K656 K655 11/29 クラウドし。
// 手本と出所：docs/journey/c14_takao.md・『予陽河野家譜』（B）・西条市の高尾城跡の解説（C：高尾山の頂に本丸、北の尾根へ段に曲輪が下がり、
//   尾根を堀切で切る。天正の陣で小早川勢に攻められ落ちた）。曲輪の数・広さ・高さは推定（南予・東予の土の山城の型＝岡本城に倣う）。
// 戦の座標で at: { x: -6, z: 96 }（c14 の丘の頂）・-z が小早川の寄せる麓。大手の曲輪 (0,-34)＝城の下 WALL (-6,48) の上の段、
//   二の曲輪 (0,-12)＝c14 の曲輪の段 (-6,84)、本丸 (0,8)＝本丸の段 (-6,104)、搦手の口 (-12,14)＝退路の段 (-24,108) の側。
//   段から段へまっすぐ歩く線（城の下→曲輪→退路→本丸）が柵に当たらないよう、二の曲輪は柵を置かず、本丸の口を三方に広く取る。
// 天正十三年の東予の土の城：土塁・柵・堀切・竪堀だけ（天守・石垣・白壁は置かない）。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const TAKAO_PLAN = {
  mon: 'kobayakawa', name: '高尾城', type: 'yamajiro', year: 1585, lifeDense: 0.8, lifeNoFlags: true,
  gateSlope: 8,
  kuruwa: [
    { id: 'ote', name: '大手の曲輪', level: -9, wall: 'saku', hp: 460, kind: 'san', capacity: 80, fallbackTo: 'ni', defenseValue: .5,
      poly: rect(-12, 12, -40, -26), gapAt: [[0, -40], [0, -26]], gapW: 12 },
    { id: 'ni', name: '二の曲輪', level: -4, wall: null,   // 柵は置かない段の平場（軽い型の兵が柵を回り込めず外に残るのを避ける・岡本城の型）
      hp: 560, kind: 'ni', capacity: 90, fallbackTo: 'hon', defenseValue: .65,
      poly: rect(-16, 14, -22, -6), gapAt: [[0, -22], [0, -6]], gapW: 10 },
    { id: 'hon', name: '本丸', level: 0, wall: 'saku', hp: 900, kind: 'hon', capacity: 100, fallbackTo: null, defenseValue: 1,
      poly: rect(-12, 12, -2, 20), gapAt: [[0, -2], [-12, 14], [12, 8], [0, 20]], gapW: 12 },
  ],
  koguchi: [
    { id: 'ote', name: '大手の口', from: 'out', to: 'ote', kind: 'hira', gate: 'kabuki', at: [0, -40], rot: 0, w: 8, role: 'ote', maxFlow: 7, fireResistance: .35 },
    { id: 'karame', name: '搦手の口', from: 'out', to: 'hon', kind: 'hira', gate: 'kabuki', at: [0, 20], rot: 0, w: 7, maxFlow: 6 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[0, -52], [0, -40], [0, -26], [0, -22], [0, -6], [0, -2], [0, 8]] }],
  hori: [
    // 大手の曲輪と二の曲輪の間の空堀・二の曲輪と本丸の間の堀切（深い・口の前は土橋で切らない）
    { kind: 'karabori', pts: [[-12, -24], [-5, -24]], w: 2.6, deep: 2.2 }, { kind: 'karabori', pts: [[5, -24], [12, -24]], w: 2.6, deep: 2.2 },
    { kind: 'horikiri', pts: [[-12, -4], [-5, -4]], w: 2.8, deep: 3.4 }, { kind: 'horikiri', pts: [[5, -4], [12, -4]], w: 2.8, deep: 3.4 },
    // 本丸の裏（南）の尾根を切る堀切と、東西の斜面の竪堀
    { kind: 'horikiri', pts: [[-10, 26], [-4, 26]], w: 3, deep: 3 }, { kind: 'horikiri', pts: [[4, 26], [10, 26]], w: 3, deep: 3 },
    { kind: 'tatebori', pts: [[16, -14], [28, -18]], w: 2.4, deep: 2.2 }, { kind: 'tatebori', pts: [[-18, -14], [-30, -18]], w: 2.4, deep: 2.2 },
    { kind: 'tatebori', pts: [[14, 2], [26, 0]], w: 2.2, deep: 2 },
  ],
  yagura: [{ id: 'ote', kind: 'monomi', at: [9, -36], rot: 0 }, { id: 'hon', kind: 'monomi', at: [8, 16], rot: 0 }, { id: 'ni', kind: 'monomi', at: [-12, -18], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [-4, 10], w: 9, d: 5, rot: 0, door: 1, name: '本丸の館', where: '本丸の館の奥' },
};
