// K1406（kaito 12/24「倒すためのゲージが欲しい」）：斬った相手の頭上に、あとどれだけで倒せるかの命の棒を出す。
//   当てた相手一人だけ（字は無し・絵だけ）。倒すと空になって消え、三秒当てなければ薄れて消える。?k1406=0 で前
import * as THREE from 'three';
export const K1406 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1406') : /[?&]k1406=0/.test(location.search));
const CSS = `.k1406{position:fixed;left:0;top:0;z-index:8000;width:74px;height:9px;margin:-4px 0 0 -37px;pointer-events:none;background:rgba(var(--iro-sumi-c,20,12,8),0.8);border:1px solid var(--iro-kin-2,#e8c77a);box-shadow:0 1px 4px #000a;opacity:0;transition:opacity .25s}
.k1406.on{opacity:1}.k1406 i{position:absolute;left:1px;top:1px;bottom:1px;background:linear-gradient(var(--iro-shu-2,#ff6a4a),var(--iro-shu,#b3261e));transition:width .12s}
.k1406 b{position:absolute;left:1px;top:1px;bottom:1px;background:var(--iro-kin-2,#f3d68a);opacity:.7;transition:width .5s .15s}
.k1406.named{width:110px;margin-left:-55px;height:11px;border-color:var(--iro-kin-2,#f3d68a)}
.k1406.kuz{border-color:var(--iro-shu-2,#ff3b26);box-shadow:0 0 8px var(--iro-shu-2,#ff3b26)}
.k1406.kuz::after{content:'';position:absolute;left:50%;top:-34px;width:18px;height:18px;margin-left:-11px;background:#e0281a;border:2px solid #fff3dc;box-shadow:0 0 12px var(--iro-shu-2,#ff3b26);transform:rotate(45deg)}`;
// K1804：構えの山場の侍大将だけ、棒を命でなく構えの残りで描く。崩れている間は枠が赤く、上に赤い菱の印（.kuz）
const FRAC = new WeakMap();
let kuz = null, kuzTill = 0;
export function gaugeFrac(t, fn) { FRAC.set(t, fn); }
const fracOf = (t) => FRAC.get(t)?.() ?? t.hp / (t.maxHp || 1);
export function gaugeHold(rt, t, sec) { gaugeHit(rt, t, false); if (cur !== t) return; kuz = t; kuzTill = rt.army.time + sec; until = performance.now() + sec * 1000 + 600; }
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
    el.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${Math.max(FRAC.has(cur) ? 108 : 0, (1 - v.y) / 2 * innerHeight).toFixed(1)}px)`;
  }
  el.classList.toggle('kuz', !dead && kuz === cur && rt0.army.time < kuzTill);
  const r = dead ? 0 : Math.max(0, Math.min(1, fracOf(cur)));
  bar.style.width = `calc(${(r * 100).toFixed(1)}% - 2px)`; lag.style.width = `calc(${(r * 100).toFixed(1)}% - 2px)`;
  raf = requestAnimationFrame(tick);
}
// 斬りが当たった後に呼ぶ（player_melee.js）。t＝当てた相手
export function gaugeHit(rt, t, killed) {
  if (!t || !(K1406 || FRAC.has(t)) || t.struct || t.isStruct || typeof document === 'undefined') return;
  ensure();
  if (cur !== t) { const r = Math.max(0, Math.min(1, fracOf(t) + 0.0001)); lag.style.transition = 'none'; lag.style.width = `calc(${(r * 100).toFixed(1)}% - 2px)`; void lag.offsetWidth; lag.style.transition = ''; }
  cur = t; rt0 = rt; el.classList.toggle('named', !!(t.name || t.isTaisho));
  if (kuz !== t || killed) kuz = null;
  until = performance.now() + (killed ? 700 : 3000);
  if (!raf) raf = requestAnimationFrame(tick);
}
