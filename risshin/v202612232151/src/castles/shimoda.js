// 下田城（伊豆国賀茂郡下田・北条の水軍の城。城将 清水康英。今の下田市の鵜島〔城山公園〕）。K656 K657② 11/28 クラウドし。
// 手本と出所：docs/journey/c08_shimoda.md・『北条五代記』（B）・下田市の下田城跡の解説（C：海に突き出た鵜島の山に、尾根を切る曲輪が並び、
//   北条の城に多い畝堀〔堀の底に畝を残す空堀〕が尾根の西の斜面を長く回る）。曲輪の数・広さ・高さは推定。
// 戦の座標で at: { x: 0, z: 110 }（c08 の丘 (0,110) の頂・その高さ 36.4）・-z が南の海（長宗我部の舟が着く浜）。
//   段の場所との合わせ：大手 OTE (0,80)＝大手の曲輪の中 (0,-30)、清水康英の備の出る所 (0,90)＝二の曲輪の口の前、東の曲輪 (24,96)〜(30,110)＝東の曲輪、
//   本丸の門 (0,100)＝二の曲輪の奥 (0,-10)、本丸の旗本 (0,110)〜(0,124)＝本丸、海の曲輪 (-34,60)〜(-44,72)＝西の麓の海の曲輪。
//   段から段へまっすぐ歩く線（大手→海の曲輪→東の曲輪→本丸→本丸の門）が柵に当たらないよう、曲輪の口を広く取り、海の曲輪は柵を置かない。
// 天正十八年の北条の土の城：土塁・柵・空堀・堀切・竪堀（畝堀に見立てた並び）だけ（天守・石垣・白壁は置かない）。遠景の作りなので水堀は空堀になる（light_castle）。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const SHIMODA_PLAN = {
  mon: 'hojo', name: '下田城', type: 'yamajiro', year: 1590, lifeDense: 0.8, lifeNoFlags: true,
  gateSlope: 8,
  kuruwa: [
    { id: 'ote', name: '大手の曲輪', level: -13, wall: 'saku', hp: 460, kind: 'san', capacity: 80, fallbackTo: 'ni', defenseValue: .5,
      poly: rect(-16, 16, -38, -24), gapAt: [[0, -38], [0, -24], [16, -30]], gapW: 12 },
    { id: 'ni', name: '二の曲輪', level: -5, wall: null,   // 柵は置かない段の平場（軽い型の兵が柵を回り込めず外に残るのを避ける・岡本城の型）
      hp: 560, kind: 'ni', capacity: 90, fallbackTo: 'hon', defenseValue: .65,
      poly: rect(-18, 14, -20, -8), gapAt: [[0, -20], [0, -8]], gapW: 10 },
    { id: 'hon', name: '本丸', level: 0, wall: 'saku', hp: 900, kind: 'hon', capacity: 100, fallbackTo: null, defenseValue: 1,
      poly: rect(-14, 14, -5, 18), gapAt: [[0, -5], [14, 4], [0, 18], [-14, 14]], gapW: 12 },
    { id: 'higashi', name: '東の曲輪', level: -8, wall: null,   // 柵を置くと act bot が曲輪の中の兵に16mより寄れなかった（11/28）
      hp: 520, kind: 'ni', capacity: 70, fallbackTo: 'hon', defenseValue: .6,
      poly: rect(18, 38, -20, 6), gapAt: [[24, -20], [18, 4], [28, 6]], gapW: 12 },
    { id: 'umi', name: '海の曲輪', level: -24, wall: null, hp: 420, kind: 'san', capacity: 60, fallbackTo: 'ni', defenseValue: .45,
      poly: rect(-52, -28, -56, -36), gapAt: [], gapW: 10 },
  ],
  koguchi: [
    { id: 'ote', name: '大手の口', from: 'out', to: 'ote', kind: 'hira', gate: 'kabuki', at: [0, -38], rot: 0, w: 8, role: 'ote', maxFlow: 7, fireResistance: .35 },
    { id: 'karame', name: '搦手の口', from: 'out', to: 'hon', kind: 'hira', gate: 'kabuki', at: [0, 18], rot: 0, w: 7, maxFlow: 6 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[0, -50], [0, -38], [0, -24], [0, -20], [0, -8], [0, -5], [0, 6]] }],
  hori: [
    // 大手の曲輪と二の曲輪の間・二の曲輪と本丸の間の堀切（口の前だけ土橋で切らない）
    { kind: 'horikiri', pts: [[-16, -22], [-6, -22]], w: 2.6, deep: 2.6 }, { kind: 'horikiri', pts: [[6, -22], [14, -22]], w: 2.6, deep: 2.6 },
    { kind: 'horikiri', pts: [[-14, -6.5], [-6, -6.5]], w: 2.6, deep: 3.2 }, { kind: 'horikiri', pts: [[6, -6.5], [14, -6.5]], w: 2.6, deep: 3.2 },
    // 尾根の西の斜面を回る長い空堀と、その底の畝に見立てた短い竪堀の並び（下田城の畝堀）
    { kind: 'karabori', pts: [[-22, -34], [-24, -14], [-20, 8], [-18, 22]], w: 4, deep: 2.6 },
    { kind: 'tatebori', pts: [[-26, -28], [-36, -32]], w: 2.2, deep: 2 }, { kind: 'tatebori', pts: [[-27, -18], [-38, -20]], w: 2.2, deep: 2 },
    { kind: 'tatebori', pts: [[-26, -6], [-37, -6]], w: 2.2, deep: 2 }, { kind: 'tatebori', pts: [[-23, 6], [-34, 8]], w: 2.2, deep: 2 },
    // 東の曲輪の外の竪堀
    { kind: 'tatebori', pts: [[40, -12], [52, -16]], w: 2.4, deep: 2.2 },
  ],
  yagura: [{ id: 'ote', kind: 'monomi', at: [12, -34], rot: 0 }, { id: 'hon', kind: 'monomi', at: [-8, 2], rot: 0 }, { id: 'higashi', kind: 'monomi', at: [34, -16], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [4, 12], w: 9, d: 5, rot: 0, door: 1, name: '本丸の館', where: '本丸の館の奥' },
};
