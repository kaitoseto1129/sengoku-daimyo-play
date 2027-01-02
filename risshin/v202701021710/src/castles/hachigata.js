// 鉢形城（武蔵国男衾郡・荒川の断崖と深沢川に挟まれた崖端の城。北条氏邦の城）。K656 K657② 11/25 クラウドす。
// 手本と出所：docs/journey/h09_hachigata.md・寄居町の解説と国指定史跡の案内（C）。荒川に臨む北の崖の端に本曲輪、
//   南へ二の曲輪・三の曲輪と段に下がり、曲輪の間は堀切と空堀で切る。三の曲輪の土塁の石積み（低い）は寄居町の復元に倣う。曲輪の広さは推定。
// 戦の座標のまま（at: { x: 0, z: 0 }・+z が南＝北国勢の寄せる側・-z の川＝荒川）。大手の口 (0,42)＝h09 の OTE (0,50) の8歩先。
// 西の搦手の口 (-26,28)＝狼煙台 (-80,-10) へ出る道。天正十八年（1590）の頃は土塁・空堀・堀切の城（天守・総石垣は置かない）。
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
export const HACHIGATA_PLAN = {
  mon: 'hojo', name: '鉢形城', type: 'hirayama', year: 1590, lifeDense: 0.8, lifeNoFlags: true,
  gateSlope: 8,
  kuruwa: [
    { id: 'san', name: '三の曲輪', level: -4, wall: 'saku', hp: 460, kind: 'san', capacity: 80, fallbackTo: 'ni', defenseValue: .5,
      poly: rect(-26, 26, 18, 42), gapAt: [[0, 42], [-26, 28], [2, 18]], gapW: 6 },
    { id: 'ni', name: '二の曲輪', level: -2, wall: 'saku', hp: 560, kind: 'ni', capacity: 80, fallbackTo: 'hon', defenseValue: .65,
      poly: rect(-22, 24, -8, 13), gapAt: [[2, 13], [4, -8]], gapW: 6 },
    { id: 'hon', name: '本曲輪', level: 0, wall: 'saku', hp: 900, kind: 'hon', capacity: 100, fallbackTo: null, defenseValue: 1,
      poly: rect(-18, 22, -28, -12), gapAt: [[4, -12]], gapW: 6 },
  ],
  koguchi: [
    { id: 'ote', name: '大手の口', from: 'out', to: 'san', kind: 'hira', gate: 'kabuki', at: [0, 42], rot: 0, w: 5, role: 'ote', maxFlow: 7, fireResistance: .35 },
    { id: 'karame', name: '搦手の口', from: 'out', to: 'san', kind: 'hira', gate: 'kabuki', at: [-26, 28], rot: Math.PI / 2, w: 5, maxFlow: 6 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [[0, 50], [0, 42], [2, 18], [2, 13], [4, -8], [4, -12], [2, -20]] }],
  hori: [
    // 本曲輪と二の曲輪の間の堀切（深い）・二の曲輪と三の曲輪の間の空堀
    { kind: 'horikiri', pts: [[-26, -10], [1, -10]], w: 4, deep: 4 }, { kind: 'horikiri', pts: [[7, -10], [30, -10]], w: 4, deep: 4 },
    { kind: 'karabori', pts: [[-28, 15.5], [-1, 15.5]], w: 3, deep: 2.5 }, { kind: 'karabori', pts: [[5, 15.5], [32, 15.5]], w: 3, deep: 2.5 },
  ],
  yagura: [{ id: 'ote', kind: 'monomi', at: [18, 37], rot: 0 }, { id: 'hon', kind: 'monomi', at: [-12, -24], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [10, -21], w: 10, d: 5, rot: 0, door: 1, name: '本曲輪の館', where: '本曲輪の館の奥' },
};

// 01/02 RS0102-26 北条の角馬出（?k0102kd=0 で前）：二の曲輪と三の曲輪の間の空堀の南に、発掘で角馬出と分かった四角い小曲輪（伝・御金蔵曲輪）を置く。
//   正面（南）は柵と堀で塞ぎ、出入りは東西の脇だけ＝打って出る兵が寄せ手の横へ出る形。後ろ（北・二の曲輪の側）は開けたまま。出所と訳：docs/specs/rs0102_26_kakuuma.md
//   大手の前には置かない（受けの段が三つ重なる所）。広さ 16×9m は曲輪の縮みに合わせた推
export const K0102KD = !/[?&]k0102kd=0(&|$)/.test(globalThis.location?.search || '');
if (K0102KD) {
  const P = HACHIGATA_PLAN, san = P.kuruwa[0];
  // 床は堀の帯（幅 4.5m）を外す（曲輪の床は堀の後に平らに上書きされ、床の中の堀は掘れない）。東西の口の前だけ床を馬出まで延ばして土橋にする
  san.poly = [[-26, 18], [-10.5, 18], [-10.5, 20], [-6, 20], [-6, 25], [-10.5, 25], [-10.5, 31.5], [14.5, 31.5], [14.5, 25], [10, 25], [10, 20], [14.5, 20], [14.5, 18], [26, 18], [26, 42], [-26, 42]];
  san.wallPoly = [[-26, 18], [-6, 18], [-6, 27], [10, 27], [10, 18], [26, 18], [26, 42], [-26, 42]];   // 馬出の三方の柵は、三の曲輪の縁の柵がそのまま受ける
  san.bankOff = [-11, -5, 1, 7, 13].map((x) => [x + 1, 32]).concat([[-11, 27.5], [15, 27.5]]);   // 堀の外の縁には土塁を盛らない（馬出が見える）
  san.gateAlong = true;
  san.sakamogiSkip = [[-11, 25, 9], [15, 25, 9], [2, 32, 11]];   // 堀の縁（城の中庭）には逆茂木を置かない
  san.gapAt = [[0, 42], [-26, 28], [-6, 22.5], [10, 22.5]];
  P.kuruwa.splice(1, 0, { id: 'umadashi', name: '角馬出', level: -3.4, wall: null, kind: 'umadashi', capacity: 30, fallbackTo: 'ni', defenseValue: .55, poly: rect(-6, 10, 18, 27) });
  P.hori.push({ kind: 'karabori', pts: [[-8.2, 26.5], [-8.2, 29.3], [12.2, 29.3], [12.2, 26.5]], w: 4.5, deep: 6 });
  P.paths[0].pts = [[0, 50], [0, 42], [-14, 35], [-14, 22.5], [-6, 22.5], [2, 20], [2, 13], [4, -8], [4, -12], [2, -20]];
}
