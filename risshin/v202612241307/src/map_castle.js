// 12/08 kaito 12/04「地図に長篠城の場所を出す」：戦の定義の mapCastles（[{ name, x, z }]）を、小さな地図と大きな地図に城の形（石垣の台と櫓）で描く。
//   地図の外なら縁に寄せる。大きな地図だけ名を添える（kaito が頼んだ字）。全戦共通。?mapcastle=0 で前
const ON = typeof location === 'undefined' || !/[?&]mapcastle=0/.test(location.search);
export function mapCastles(rt) { return ON && rt?.def?.mapCastles ? (typeof rt.def.mapCastles === 'function' ? rt.def.mapCastles(rt) : rt.def.mapCastles) : null; }
// g：2D の画布・(x, y)：画面の点・h：大きさ（画素）
export function drawCastleIcon(g, x, y, h, ink = '#14120f', fill = '#f4ead2') {
  g.save();
  g.lineJoin = 'round'; g.lineWidth = Math.max(1.5, h * 0.22); g.strokeStyle = ink; g.fillStyle = fill;
  // 石垣の台（下ぶくれの台形）・櫓の身・屋根
  g.beginPath(); g.moveTo(x - h, y + h * 0.9); g.lineTo(x + h, y + h * 0.9); g.lineTo(x + h * 0.7, y + h * 0.25); g.lineTo(x - h * 0.7, y + h * 0.25); g.closePath(); g.stroke(); g.fill();
  g.beginPath(); g.rect(x - h * 0.45, y - h * 0.3, h * 0.9, h * 0.55); g.stroke(); g.fill();
  g.beginPath(); g.moveTo(x - h * 0.85, y - h * 0.25); g.lineTo(x, y - h * 0.95); g.lineTo(x + h * 0.85, y - h * 0.25); g.closePath(); g.fillStyle = ink; g.fill();
  g.restore();
}
