// K1406（kaito 12/24「倒すためのゲージが欲しい」）：斬った相手の頭上に、あとどれだけで倒せるかの命の棒を出す。
//   当てた相手一人だけ（字は無し・絵だけ）。倒すと空になって消え、三秒当てなければ薄れて消える。?k1406=0 で前
import * as THREE from 'three';
export const K1406 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1406') : /[?&]k1406=0/.test(location.search));
const CSS = `.k1406{position:fixed;left:0;top:0;z-index:8000;width:74px;height:9px;margin:-4px 0 0 -37px;pointer-events:none;background:#140c08cc;border:1px solid #e8c77a;box-shadow:0 1px 4px #000a;opacity:0;transition:opacity .25s}
.k1406.on{opacity:1}.k1406 i{position:absolute;left:1px;top:1px;bottom:1px;background:linear-gradient(#ff6a4a,#b3261e);transition:width .12s}
.k1406 b{position:absolute;left:1px;top:1px;bottom:1px;background:#f3d68a;opacity:.7;transition:width .5s .15s}
.k1406.named{width:110px;margin-left:-55px;height:11px;border-color:#f3d68a}`;
let el = null, bar = null, lag = null, cur = null, rt0 = null, until = 0, raf = 0;
const v = new THREE.Vector3();
function ensure() {
  if (el && el.isConnected) return;
  if (!document.getElementById('k1406-css')) { const s = document.createElement('style'); s.id = 'k1406-css'; s.textContent = CSS; document.head.appendChild(s); }
  el = document.createElement('div'); el.className = 'k1406'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<b></b><i></i>'; lag = el.firstChild; bar = el.lastChild; document.body.appendChild(el);
}
function tick() {
  raf = 0;
  if (!el || !cur || !rt0) return;
  const cam = rt0.camera, now = performance.now();
  const dead = !cur.alive || cur.hp <= 0;
  if ((dead && now > until) || now > until || !cam || rt0 !== globalThis.__game?.battle && rt0.done) { el.classList.remove('on'); cur = null; return; }
  const p = cur.pos;
  v.set(p.x, (cur.pos.y || p.y || 0) + (cur.mounted ? 3.0 : 2.25), p.z).project(cam);
  if (v.z > 1 || v.z < -1) el.classList.remove('on');
  else {
    el.classList.add('on');
    el.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`;
  }
  const r = dead ? 0 : Math.max(0, Math.min(1, cur.hp / (cur.maxHp || 1)));
  bar.style.width = `calc(${(r * 100).toFixed(1)}% - 2px)`; lag.style.width = `calc(${(r * 100).toFixed(1)}% - 2px)`;
  raf = requestAnimationFrame(tick);
}
// 斬りが当たった後に呼ぶ（player_melee.js）。t＝当てた相手
export function gaugeHit(rt, t, killed) {
  if (!K1406 || !t || t.struct || t.isStruct || typeof document === 'undefined') return;
  ensure();
  if (cur !== t) { const r = Math.max(0, Math.min(1, (t.hp + 0.0001) / (t.maxHp || 1))); lag.style.transition = 'none'; lag.style.width = `calc(${(r * 100).toFixed(1)}% - 2px)`; void lag.offsetWidth; lag.style.transition = ''; }
  cur = t; rt0 = rt; el.classList.toggle('named', !!(t.name || t.isTaisho));
  until = performance.now() + (killed ? 700 : 3000);
  if (!raf) raf = requestAnimationFrame(tick);
}
