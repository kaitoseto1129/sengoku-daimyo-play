// 福谷城（三河国 加茂郡・いまのみよし市福谷町。弘治二年〔1556〕ごろ今川方の城）。12/15 kaito「全部の戦、砦とかもちゃんとなってるかな」
// 前は i06 の任務が「門の前で柴田を受け止める」なのに、城も門も無い野原だった。
// 手本と出所：三好町教育委員会『福谷城跡地形測量等調査報告書』（1985）・同『福谷城跡発掘調査概要報告書』第1〜4次（1987〜90）
//   https://sitereports.nabunken.go.jp/42489 ・みよし市文化財保護委員会資料（2021。Ⅰ郭・Ⅱ郭の区分と空堀・土塁の残る丘の城）
//   https://www.city.aichi-miyoshi.lg.jp/material/files/group/35/2020kaigisiryou.pdf ・docs/books/master_shiro.md（土の城＝土塁と空堀に柵・冠木門・物見櫓）。
//   石垣と白壁は出さない。曲輪の広さと向きは戦の広さに合わせた推定（docs/forts_1215.md）。
// 座標は i06 の丘の頂 FUKA（広げた後の (-128,80)）を原点にした局所の値。柴田の寄せは東（+x・-z）から。
// 並び：丘の頂にⅠ郭（本丸）、東へ下ってⅡ郭、その先に大手の外曲輪。大手の冠木門の前が任務の「門の前」（GATE）。
const U = [0.872, -0.489], V = [0.489, 0.872];   // U＝頂から大手への向き・V＝その横
const P = (s, t) => [Math.round((U[0] * s + V[0] * t) * 10) / 10, Math.round((U[1] * s + V[1] * t) * 10) / 10];
const band = (s0, s1, h) => [P(s0, -h), P(s1, -h), P(s1, h), P(s0, h)];
const ROT = Math.atan2(U[0], U[1]);   // 大手の門は U の向きに口を開く
export const FUKAYA_PLAN = {
  mon: 'imagawa', name: '福谷城', type: 'yama', year: 1556, lifeDense: 0.5, lifeNoFlags: true,
  kuruwa: [
    { id: 'hon', name: 'Ⅰ郭（本丸）', level: 0, wall: 'saku', hp: 700, kind: 'hon', capacity: 60, fallbackTo: null, defenseValue: 1,
      poly: band(-36, 14, 18), gapAt: [P(14, 0), P(-36, 0)], gapW: 10 },
    { id: 'ni', name: 'Ⅱ郭', level: -5, wall: 'saku', hp: 500, kind: 'ni', capacity: 50, fallbackTo: 'hon', defenseValue: .7,
      poly: band(14, 52, 22), gapAt: [P(14, 0), P(52, 0), P(33, 22), P(33, -22)], gapW: 10 },
    { id: 'soto', name: '大手の外曲輪', level: -9, wall: 'saku', hp: 450, kind: 'ni', capacity: 40, fallbackTo: 'ni', defenseValue: .5,
      poly: band(52, 84, 20), gapAt: [P(52, 0), P(84, 0), P(68, 20), P(68, -20)], gapW: 10 },
  ],
  koguchi: [
    { id: 'ote', name: '大手門', from: 'out', to: 'soto', kind: 'hira', gate: 'kabuki', at: P(84, 0), rot: ROT, w: 9, role: 'ote', maxFlow: 9, fireResistance: .35 },
    { id: 'ni', name: 'Ⅱ郭の口', from: 'soto', to: 'ni', kind: 'hira', gate: 'kabuki', at: P(52, 0), rot: ROT, w: 9, maxFlow: 8 },
    { id: 'hon', name: '本丸の口', from: 'ni', to: 'hon', kind: 'hira', gate: 'kabuki', at: P(14, 0), rot: ROT, w: 9, maxFlow: 8 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: [P(100, 0), P(84, 0), P(52, 0), P(14, 0), P(-10, 0)] }],
  hori: [
    { kind: 'karabori', pts: [P(13, -24), P(13, -8)], w: 3.5, deep: 2.5 },     // Ⅰ郭とⅡ郭の間の空堀（口の脇は土橋で空ける）
    { kind: 'karabori', pts: [P(13, 8), P(13, 24)], w: 3.5, deep: 2.5 },
    { kind: 'karabori', pts: [P(-40, -14), P(-40, 14)], w: 3.5, deep: 2.5 },   // 頂の裏の堀切
  ],
  yagura: [{ id: 'ote', kind: 'monomi', at: P(78, 14), rot: ROT }, { id: 'ni', kind: 'monomi', at: P(46, -16), rot: ROT }, { id: 'hon', kind: 'monomi', at: P(-26, 12), rot: ROT }],
  lordSeat: { profile: 'takato', kind: 'goten', at: P(-14, -6), w: 9, d: 5, rot: ROT, door: 1, name: 'Ⅰ郭の館', where: 'Ⅰ郭の館の奥' },
};
