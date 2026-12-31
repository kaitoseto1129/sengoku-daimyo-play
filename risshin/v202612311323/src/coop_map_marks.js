// 二人プレイ：地図に味方の遊び手（相手）の居場所と向きを出す（kaito 12/18「ほかの遊び手の位置が右上の地図に出るように」）
//   右上の小さな地図（hud_jk.js）と、開いた大きな地図（hud_map.js）の両方で使う。
//   印は自分の青い矢印と同じ形で、色だけ橙（色だけに頼らないよう、白い縁と名前の短い札を添える）。
//   地図の外にいる時は、縁にその向きの小さな三角。抜けた遊び手は net_coop.js の remotes から消えるので、印も消える。
//   相手の居場所は net_coop.js が rt.mapPeers() で渡す（同じ側の遊び手だけ。対戦の敵は出さない）。?k1218peer=0 で前（出さない）
import { K1496, drawYa, IRO } from './k1495_iro.js';
export const K1218PEER = typeof location === 'undefined' || !/[?&]k1218peer=0(&|$)/.test(location.search);
export const PEER_FILL = '#ff9f2e', PEER_EDGE = '#2a1404';

export function mapPeers(rt) {
  if (!K1218PEER || typeof rt?.mapPeers !== 'function') return null;
  try { const a = rt.mapPeers(); return a && a.length ? a : null; } catch (e) { return null; }
}

// 名前は四字まで（字は武将の名前だけ・最小限）
const short = (n) => { const s = String(n || '').replace(/の旗本$/, ''); return s.length > 4 ? s.slice(0, 4) : s; };

// x,y：地図の上の位置（canvas の画素）。rot：canvas を回す角（0 で上を向く）。sz：矢印の大きさ。u：線の太さの単位
// inside(x,y) が偽なら、縁へ寄せた (ex,ey) に外向きの三角を描く
export function drawPeerArrow(g, x, y, rot, sz, u, name) {
  if (K1496) drawYa(g, x, y, rot, sz * 2.4, IRO.kinHi, IRO.sumi, 9); else {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.moveTo(0, -sz); g.lineTo(sz * .7, sz * .75); g.lineTo(0, sz * .3); g.lineTo(-sz * .7, sz * .75); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 2.4 * u; g.strokeStyle = PEER_EDGE; g.stroke();
  g.fillStyle = PEER_FILL; g.fill();
  g.lineWidth = 1 * u; g.strokeStyle = '#fff3df'; g.stroke();
  g.restore(); }
  const t = short(name);
  if (t) {
    g.save();
    g.font = `700 ${Math.round(9.5 * u)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
    g.lineJoin = 'round'; g.lineWidth = 3 * u; g.strokeStyle = 'rgba(14,10,6,.9)'; g.strokeText(t, x, y + sz + 1.5 * u);
    g.fillStyle = '#ffe2bd'; g.fillText(t, x, y + sz + 1.5 * u);
    g.restore();
  }
}
// 縁の三角（外の向き ang：canvas の上が 0・時計回り）
export function drawPeerEdge(g, x, y, ang, sz, u) {
  if (K1496) { drawYa(g, x, y, ang, sz * 2.2, IRO.kinHi, IRO.sumi, 9); return; }
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(0, -sz); g.lineTo(sz * .8, sz * .55); g.lineTo(-sz * .8, sz * .55); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 2.2 * u; g.strokeStyle = PEER_EDGE; g.stroke();
  g.fillStyle = PEER_FILL; g.fill();
  g.restore();
}
