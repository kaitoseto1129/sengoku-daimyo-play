// K784（kaito 12/06「問屋で着せ替えを準備するのはそれも3Dでできる」）：問屋（toiya.js）の品の絵を押すと、その品を着た・持った本人を 3D で見せる。
//   描き場は preview.js の Preview を一つだけ（城下の姿見・見た目の品の確認札 cosmetics.js lookOn と同じ撮影の部屋）。指で左右になぞって回せる。閉じたら dispose。
//   買う前に試すだけ：G は写しを作って変え、本物の G（保存）には触らない。?k783=0 で前（品の絵は線の絵・押しても何も開かない）
import * as THREE from 'three';
import { ITEMS, ladderStep } from './state.js';
import { isEn } from './i18n.js';

export const K783 = typeof location === 'undefined' || new URLSearchParams(location.search).get('k783') !== '0';
// 槍の拵え（player.js の戦の本人と同じ：大身は omi・長柄は naga・十文字は jumonji、ほかは素槍。短槍は柄を詰めた素槍）
const SPK = { spear2: 'omi', spear3: 'naga', spear4: 'jumonji' };
// 品の鍵（toiya.js の gotOf と同じ書き方：'it:<ITEMS の id>'・'h:<HORSES の id>'）→ 試しに着た姿の作り
function plan(G, key) {
  const [k, id] = String(key).split(':');
  if (k === 'h') return { horse: id };
  const it = ITEMS[id];
  if (k !== 'it' || !it) return null;
  const eq = { ...(G.equip || {}) };
  if (id === 'teppo') return { G2: G, over: { weapon: 'gun' } };
  if (id === 'yumi') return { G2: G, over: { weapon: 'bow' } };
  if (it.slot === 'weapon') return { G2: { ...G, equip: { ...eq, weapon: id } }, over: id === 'spear5' ? { weapon: 'spear', spear: null, weaponExtra: -1 } : { weapon: 'spear', spear: SPK[id] || 'su', weaponExtra: 0 } };
  if (it.slot === 'side') return { G2: { ...G, owned: [...(G.owned || []), id] }, over: { weapon: 'sword', weaponExtra: 0 } };
  if (!(it.slot in eq)) return null;
  const G2 = { ...G, equip: { ...eq, [it.slot]: id }, owned: [...(G.owned || []), id] };
  // 胴・兜は自分で選んだ品として着せる（player.js shopWear。戦の姿と同じ）
  if (it.slot === 'body' || it.slot === 'hat') G2.wearPick = { ...(G.wearPick || {}), [it.slot]: id };
  // 品の見える寄り：兜は顔、胴・陣羽織は胸から腰、籠手は腕、佩楯・脛当は脚
  const cam = { hat: [1.75, 2.3, 1.62], body: [1.35, 3.2, 1.15], coat: [1.35, 3.4, 1.1], arm: [1.2, 3.0, 1.05], thigh: [0.85, 2.8, 0.7], shin: [0.6, 2.6, 0.45] }[it.slot];
  return { G2, over: null, cam };
}
export const canTry = (key) => K783 && /^(it|h):/.test(key || '');

const CSS = `.ty-tryon{position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.86);box-sizing:border-box;padding:max(10px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(10px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px))}
.ty-tryon .tt-box{display:flex;gap:14px;align-items:center;max-width:720px;width:100%;max-height:100%;min-height:0;box-sizing:border-box;background:#1c1813;color:#f1e8d6;border:1px solid #8a7348;border-radius:8px;padding:12px 16px}
.ty-tryon canvas{flex:0 0 auto;width:min(48vw,340px);height:min(80vh,360px);border-radius:6px;background:radial-gradient(#3a3226,#15120e);touch-action:pan-y;cursor:grab}
.ty-tryon .tt-side{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:12px}
.ty-tryon h2{margin:0;font-size:19px;color:#e7c873;overflow-wrap:anywhere}
.ty-tryon .btn{min-height:44px;min-width:44px;padding:8px 18px;font-size:16px}
@media (max-aspect-ratio:1/1){.ty-tryon .tt-box{flex-direction:column}.ty-tryon canvas{width:min(84vw,340px);height:min(56vh,360px)}}`;
let cur = null;
export function closeTry() {
  if (!cur) return;
  const c = cur; cur = null;
  try { c.pv?.dispose(); } catch (e) { /* 片付け済み */ }
  c.el.remove();
  try { c.back?.focus?.({ preventScroll: true }); } catch (e) { /* 戻す釦が無い */ }
}
// key：品の鍵、name：棚の品の名（英語の時は訳した字）、back：閉じた後に焦点を戻す釦
export function tryOn(G, key, name, back) {
  closeTry();
  const p = plan(G, key);
  if (!p) return;
  if (!document.getElementById('ty-tryon-css')) { const st = document.createElement('style'); st.id = 'ty-tryon-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div');
  el.className = 'ty-tryon';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'tt-title');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  el.innerHTML = `<div class="tt-box"><canvas aria-hidden="true"></canvas><div class="tt-side"><h2 id="tt-title">${esc(name)}</h2><button class="btn" data-tt-close>${isEn() ? 'Close' : '閉じる'}</button></div></div>`;
  document.body.appendChild(el);
  const me = { el, pv: null, back };
  cur = me;
  el.querySelector('[data-tt-close]').onclick = closeTry;
  el.onclick = (e) => { if (e.target === el) closeTry(); };
  el.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); closeTry(); } };
  el.querySelector('[data-tt-close]').focus({ preventScroll: true });
  const cv = el.querySelector('canvas');
  import('./preview.js').then(async ({ Preview }) => {
    if (cur !== me) return;
    const pv = new Preview(cv);
    me.pv = pv;
    if (!pv.renderer) { cv.remove(); return; }
    pv.grab();
    if (p.horse) { pv.setStep(G, Math.max(2, ladderStep(G)), p.horse); return; }
    // 骨の入った人（本物の胴丸・兜・実写の顔）の素材。城下で読んだ物を使う（無ければ読む）
    await pv.loadGeneral().catch(() => {});
    if (cur !== me || !pv.renderer) return;
    const [{ buildModel, poseArms }, { playerLook }] = await Promise.all([import('./units.js'), import('./player.js')]);
    if (cur !== me || !pv.renderer) return;
    pv.holder.clear(); pv.horse = null;
    const u = {};
    // 武器を試す時は背の旗を外す（旗が槍の柄や穂先に重なって品が分からない。長 12/06）
    const look = { ...playerLook(p.G2), ...(p.over || {}), ...(p.over ? { flag: null, pole: false, uma: null } : {}) };
    const m = buildModel(u, look);
    u.hand.rotation.x = -0.5; poseArms(u);
    pv.holder.add(m);
    pv.humanize(u, m);
    pv.lookModel = m;
    pv.holder.rotation.y = -0.45;
    if (p.cam) { pv.camera.position.set(0, p.cam[0], p.cam[1]); pv.camera.lookAt(0, p.cam[2], 0); }
    else {
      // 武器は品に寄る（長 12/06「選んだ品が一目で分かる様に」）。持たせた武器（userData.kind）の向きを見て、
      //   槍は穂の平・十文字の鎌刃（横 x）がこちらを向く角度、刀・鉄砲・弓は横から（反り・筒・弦が見える）の角度で止める。指で回せるのは同じ
      const wpn = []; pv.holder.traverse((q) => { if (q.userData?.kind && q.visible !== false) wpn.push(q); });
      const w = wpn.find((q) => q.userData.kind === p.over.weapon) || wpn[0];
      const ax = new THREE.Vector3();
      if (w) {
        let best = -1, bestY = pv.holder.rotation.y;
        for (let i = 0; i < 24; i++) {
          pv.holder.rotation.y = i / 24 * Math.PI * 2; pv.holder.updateMatrixWorld(true);
          ax.setFromMatrixColumn(w.matrixWorld, 0).normalize();
          // 槍：横 x が画面の横（右）に沿うほど良い。ほかは横 x が奥行き（z）に沿うほど良い（品の側面が写る）
          const sc = p.over.weapon === 'spear' ? Math.abs(ax.x) : Math.abs(ax.z);
          // 体の前に品がある向き（品の先が手前）を少し好む
          const tip = new THREE.Vector3(0, 0, 1).applyMatrix4(w.matrixWorld);
          const v = sc + 0.15 * Math.sign(tip.z);
          if (v > best) { best = v; bestY = pv.holder.rotation.y; }
        }
        pv.holder.rotation.y = bestY; pv.spin = 0; pv.holder.updateMatrixWorld(true);
      }
      const box = new THREE.Box3();
      if (w && p.over.weapon === 'spear') {
        // 穂先から下へ 1.9m の窓（穂と手もと・顔が入る）
        const tz = w.userData.tip ?? 2, tip = new THREE.Vector3(0, 0, tz).applyMatrix4(w.matrixWorld), lo = new THREE.Vector3(0, 0, tz - 1.9).applyMatrix4(w.matrixWorld);
        box.setFromPoints([tip, lo]).expandByScalar(0.12);
      } else if (w) { box.setFromObject(w).expandByScalar(0.25); }
      else box.setFromObject(pv.holder);
      const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
      const asp = pv.camera.aspect || 1, t = Math.tan(THREE.MathUtils.degToRad(pv.camera.fov) / 2);
      const d = Math.max(s.y / 2 / t, Math.max(s.x, 0.4) / 2 / (t * asp)) * 1.1 + s.z / 2;
      pv.camera.position.set(c.x + d * 0.12, c.y + d * 0.1, c.z + d);
      pv.camera.lookAt(c);
    }
  }).catch(() => {});
}
