// K1840：大名の兜を作る画面。出陣の前の支度の行（tonya_ui.js）の兜の釦から開く。左で本人を回して見て、右で鉢・前立・漆・威を絵と色で選ぶ（説明の字は無し）
//   絵 assets/home/k1840_kabuto.webp は、ゲームの中の兜そのものを撮った物（tools/_k1840_e.mjs。並びは BOWLS → CRESTS → FUKI）
import { kabuse } from './k1840_kata.js';
import { BOWLS, CRESTS, FUKI, PARTS, choices, setTrying, myKabuto, firstKabuto, saveKabuto } from './kabuto_jisaku.js';
import { save } from './state.js';
import { isEn } from './i18n.js';
import { sfx } from './audio.js';
import { K1861, EGAKU, GAZOU, maeOf } from './k1861_jiyu.js';
import { K1856, KUMI, ownKumi, kumiPic } from './tojo_kabuto.js';   // 登城で仕上がった兜

const IMG = new URL('../assets/home/k1840_kabuto.webp', import.meta.url).href, N = BOWLS.length + CRESTS.length + FUKI.length;
const at = (k, id) => (k === 'bowl' ? BOWLS.findIndex((x) => x.id === id) : k === 'fuki' ? BOWLS.length + CRESTS.length + FUKI.findIndex((x) => x.id === id) : BOWLS.length + CRESTS.findIndex((x) => x.id === id));
// 兜の小さな絵（一枚の横並びから一つ）
export const kabutoPic = (k, id, px) => `<i class="kbpic" aria-hidden="true" style="display:inline-block;width:${px}px;height:${px}px;background:url('${IMG}') -${at(k, id) * px}px 0/${N * px}px ${px}px no-repeat"></i>`;
// 入口の釦の絵：今の前立の兜（前立なしなら鉢）
export const kabutoMark = (px) => { const o = myKabuto() || firstKabuto(); if (o.j) { const k = maeOf(o.j); return k === 'none' || k === EGAKU || k === GAZOU ? kabutoPic('bowl', o.bowl, px) : kabutoPic('crest', k, px); } return o.crest === 'none' ? kabutoPic('bowl', o.bowl, px) : kabutoPic('crest', o.crest, px); };
const nm = (x) => (isEn() ? x.en : x.name);
const LABEL = { bowl: ['鉢の形', 'Bowl'], crest: ['前立', 'Crest'], lac: ['漆の色', 'Lacquer'], lace: ['威の色', 'Cords'], fuki: ['吹返しの形', 'Side plates'], kane: ['金具の色', 'Fittings'] };
// 一行に並べる組。前立は数が多いので、携帯では横へ送る（PC は折り返して全部見せる）
const ROWS = [['bowl', 'fuki'], ['kane', 'crest'], ['lac'], ['lace']];
const CSS = `<style>
.kbt{position:fixed;inset:0;z-index:9000;display:grid;grid-template-columns:minmax(0,1fr) auto;color:var(--iro-washi,#efe6d2);background:radial-gradient(circle at 26% 42%,#8b8272,#4a4238 46%,#1d1712 82%);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
.kbt canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab;min-width:0;min-height:0}
.kbt .r{--c:52px;box-sizing:border-box;width:calc(var(--c)*8 + 7*6px + 20px + var(--e,14px));display:flex;flex-direction:column;justify-content:center;gap:10px;padding:10px 14px;min-height:0;overflow-y:auto}
.kbt .g{display:flex;flex-wrap:wrap;gap:8px 6px}
.kbt .w{display:flex;gap:6px;min-width:0}.kbt .w .g{flex:none}.kbt .w .g+.g{border-left:1px solid rgba(236,228,210,.35);padding-left:5px}
.kbt .w .gcrest{gap:8px 13px;flex:1 1 0;min-width:0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-right:-14px;padding-right:14px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 34px),rgba(0,0,0,.25));mask-image:linear-gradient(90deg,#000 calc(100% - 34px),rgba(0,0,0,.25))}.kbt .gcrest::-webkit-scrollbar{display:none}.kbt .gcrest button{flex:none}
.kbt .gkane .c i{border-radius:50%;background-image:linear-gradient(145deg,rgba(255,255,255,.85),rgba(255,255,255,0) 42%,rgba(0,0,0,.38))}
.kbt .g button{box-sizing:border-box;width:var(--c);height:var(--c);padding:0;border:2px solid transparent;border-radius:4px;background:rgba(var(--iro-washi-c,236,228,210),.16);display:grid;place-items:center;cursor:pointer;overflow:hidden}
.kbt .g .c{background:none}.kbt .g .c i{width:34px;height:34px;border-radius:50%;box-shadow:inset 0 2px 5px rgba(255,255,255,.35),0 0 0 1px rgba(236,228,210,.55)}
.kbt .g .l i{border-radius:4px;background-image:repeating-linear-gradient(90deg,rgba(0,0,0,.28) 0 1px,transparent 1px 5px)}
.kbt .g button[aria-checked=true]{border-color:var(--iro-kin-2,#f3d68a);background-color:rgba(243,214,138,.24)}
.kbt .g button:focus-visible{outline:3px solid #fff;outline-offset:1px}
.kbt .b{display:flex;gap:10px;margin-top:2px}.kbt .b .btn{min-height:48px;margin:0}.kbt .b .ok{flex:1}
/* K1856：登城で仕上がった兜の棚。左の端に縦に並べ、押すとその兜になる（右の列の高さは変えない） */
.kbt .km{position:absolute;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 8px);max-height:calc(100% - 16px);display:flex;flex-direction:column;gap:8px;overflow-y:auto;scrollbar-width:none;z-index:1}.kbt .km::-webkit-scrollbar{display:none}
.kbt .km button{flex:none;box-sizing:border-box;width:56px;height:56px;padding:2px;border:2px solid rgba(var(--iro-kin-c,232,163,58),.55);border-radius:4px;background:rgba(20,14,8,.5);cursor:pointer}.kbt .km i{display:block;width:100%;height:100%}.kbt .km button[aria-pressed=true]{border-color:var(--iro-kin-2,#f3d68a);background:rgba(243,214,138,.3)}.kbt .km button:focus-visible{outline:3px solid #fff;outline-offset:-3px}
@media (min-width:1200px) and (min-height:700px){.kbt .km button{width:80px;height:80px}.kbt .r{--c:76px;--e:48px;gap:22px;padding-right:48px}.kbt .g .c i{width:50px;height:50px}.kbt .w .gcrest{gap:8px 6px;flex-wrap:wrap;overflow:visible;margin:0;padding-right:0;-webkit-mask-image:none;mask-image:none}}
@media (min-width:1000px) and (max-width:1199px) and (min-height:700px) and (orientation:landscape){.kbt .w .gcrest{gap:6px;flex-wrap:wrap;overflow:visible;margin:0;padding-right:0;-webkit-mask-image:none;mask-image:none}}   /* 丙9：1180×820 で前立の列の右が切れて見えた（折り返しが 1200px からだった） */
@media (min-width:1200px) and (min-height:700px) and (max-height:820px){.kbt .r{gap:12px}}   /* 1400×762 で 18px はみ出して一番上の行が切れた */
@media (orientation:portrait){.kbt .km{flex-direction:row;right:8px;max-height:none;overflow:auto hidden}}
@media (max-width:760px) and (orientation:landscape){.kbt .r{--c:44px}.kbt .g .c i{width:30px;height:30px}.kbt .km button{width:48px;height:48px}}
@media (orientation:portrait){.kbt{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto}.kbt .r{--c:min(52px,calc((100vw - 70px)/8));width:100%}}
</style>`;

export function openKabuto(G, onClose) {
  if (K1861) { import('./k1861_ui.js').then((m) => m.openJiyu(G, onClose)); return; }   // K1861：色・重ね・描いた前立まで自由に。?k1861=0 で下の前の画面
  if (document.querySelector('.kbt')) return;
  const had = document.activeElement, cur = { ...(myKabuto() || firstKabuto()) }, px = innerWidth >= 1200 && innerHeight >= 700 ? 72 : 48;
  const el = document.createElement('div'); el.className = 'kbt'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', isEn() ? 'Make your helmet' : '兜を作る');
  const cell = (k, x) => (k === 'bowl' || k === 'crest' || k === 'fuki'
    ? `<button type="button" role="radio" data-k="${k}" data-v="${x.id}" aria-label="${nm(x)}">${kabutoPic(k, x.id, px)}</button>`
    : `<button type="button" role="radio" class="c${k === 'lace' ? ' l' : ''}" data-k="${k}" data-v="${x.id}" aria-label="${nm(x)}"><i aria-hidden="true" style="background-color:${x.css || '#' + x.hex.toString(16).padStart(6, '0')}"></i></button>`);
  el.innerHTML = `${CSS}<canvas aria-hidden="true"></canvas><div class="r">${ROWS.map((w) => `<div class="w">${w.map((k) => `<div class="g g${k}" role="radiogroup" aria-label="${LABEL[k][isEn() ? 1 : 0]}">${choices(k).filter((x) => x.id !== 'zukin' && x.id !== 'nagaebo').map((x) => cell(k, x)).join('')}</div>`).join('')}</div>`).join('')}
    <div class="b"><button type="button" class="btn" data-a="x">${isEn() ? 'Back' : '戻る'}</button><button type="button" class="btn primary ok" data-a="ok">${isEn() ? 'Wear this helmet' : 'この兜をかぶる'}</button></div></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'); cv.style.visibility = 'hidden';
  let pv = null, ready = false, gone = false, seen = null;
  let km = null; const full = (i) => ({ fuki: 'maru', kane: 'kin', ...KUMI[i] }), same = (i) => Object.entries(full(i)).every(([k, v]) => (cur[k] || (k === 'fuki' ? 'maru' : 'kin')) === v);
  const mark = () => { if (km) for (const b of km.children) b.setAttribute('aria-pressed', same(+b.dataset.m)); for (const b of el.querySelectorAll('[data-k]')) { const on = cur[b.dataset.k] === b.dataset.v && !(b.dataset.k === 'bowl' && kabuse(cur.crest)); b.setAttribute('aria-checked', on); b.tabIndex = on || b.dataset.k === 'bowl' && kabuse(cur.crest) && b === b.parentNode.firstElementChild ? 0 : -1; } };
  // 選ぶ度に本人を描き直す（向きはそのまま）。setTrying は組む一瞬だけ
  const show = () => {
    if (!ready || gone) return;
    setTrying({ ...cur }); try { pv.setLook(G, { rankDress: true, bare: true }); } finally { setTrying(null); }
    pv.scene.environment = pv.envRT?.texture || null; pv.scene.environmentIntensity = 0.45; pv.renderer.toneMappingExposure = 1.6;   // 金の前立と漆が見えるよう、部屋の窓を弱く映す
    if (pv.hu) { pv.hu.heading = 0; pv.lookModel.rotation.y = 0;
      const k = pv.hu.human?.parts?.kabuto, ry = pv.holder.rotation.y;   // 立ち姿で頭が回る軸から外れるので、兜の真ん中を軸へ寄せる（回しても真ん中のまま）
      if (k && seen) for (let i = 0; i < 2; i++) { pv.holder.rotation.y = 0; pv.renderer.render(pv.scene, pv.camera); pv.holder.updateMatrixWorld(true); const e = k.matrixWorld.elements; pv.lookModel.position.x -= e[12]; pv.lookModel.position.z -= e[14]; pv.holder.rotation.y = ry; } }
  };
  // 前立の先から緒の房までを画面の真ん中へ、入るだけ大きく（前立ごとに引きを合わせる）
  const frame = () => { if (!pv?.renderer || gone) return; const w = cv.clientWidth, h = cv.clientHeight; pv.renderer.setSize(w, h, false); pv.camera.aspect = w / h; const k = pv.hu?.human?.parts?.kabuto, b = k && seen?.(k); const y0 = b ? b.min.y - 0.02 : 1.4, y1 = b ? Math.max(b.max.y, y0 + 0.52) + 0.01 : 2, hw = Math.max(0.27, b ? Math.hypot(Math.max(-b.min.x, b.max.x), 0) + 0.03 : 0), t = Math.tan(pv.camera.fov * Math.PI / 360), y = (y0 + y1) / 2, d = Math.max((y1 - y0) / 2, hw / (w / h)) / 0.86 / t + 0.16; pv.camera.position.set(0, y + 0.07, d); pv.camera.lookAt(0, y, 0); pv.camera.updateProjectionMatrix(); };
  import('./preview.js').then(async ({ Preview, seenBox }) => {
    if (gone) return; seen = seenBox; pv = new Preview(cv); if (!pv.renderer) { pv = null; return; }
    pv.hold = () => !ready; pv.grab(); await pv.loadGeneral().catch(() => {}); if (gone || !pv) return;
    ready = true; pv.holder.rotation.y = 0.1; pv.spin = 0.004; show(); frame(); pv.renderer.render(pv.scene, pv.camera); cv.style.visibility = '';
  }).catch(() => {});
  const close = () => { if (gone) return; gone = true; setTrying(null); removeEventListener('resize', frame); document.removeEventListener('keydown', key, true); pv?.dispose(); el.remove(); (had?.isConnected ? had : null)?.focus?.({ preventScroll: true }); onClose?.(); };
  const pick = (b) => { if (cur[b.dataset.k] === b.dataset.v && !(b.dataset.k === 'bowl' && kabuse(cur.crest))) return; cur[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'bowl' && kabuse(cur.crest)) cur.crest = 'none';   /* 鉢ごと変わる兜の時に鉢を選んだら、その鉢を見せる */ sfx('ui'); mark(); if (b.dataset.k === 'crest') b.scrollIntoView({ block: 'nearest', inline: 'center' }); show(); frame(); };
  const ok = () => {
    if (!saveKabuto(cur)) return;
    if (G.wearPick?.hat) { const { hat, ...rest } = G.wearPick; G.wearPick = Object.keys(rest).length ? rest : null; save(G); }   // 問屋で選んだ兜より、後から作った兜が勝つ
    sfx('ui'); close();
  };
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) pick(b); else if (b.dataset.a === 'ok') ok(); else { sfx('ui'); close(); } });
  const key = (e) => {   // 下の画面（出陣の一枚）の Enter・Esc に渡さない
    const b = document.activeElement?.closest?.('.kbt [data-k]');
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (b && /^Arrow/.test(e.key)) { e.preventDefault(); const L = [...b.parentNode.children], n = L[(L.indexOf(b) + (/Right|Down/.test(e.key) ? 1 : L.length - 1)) % L.length]; pick(n); n.focus(); }
    e.stopPropagation();
  };
  if (K1856) import('./online/house.js').then((H) => {
    const own = ownKumi(H.loadOnline?.()); if (gone || !own.length) return;
    km = document.createElement('div'); km.className = 'km'; km.setAttribute('role', 'group'); km.setAttribute('aria-label', isEn() ? 'Finished helmets' : '出来た兜');
    km.innerHTML = own.map((i) => `<button type="button" data-m="${i}" aria-label="${isEn() ? 'Helmet' : '兜'} ${i + 1}">${kumiPic(i, 7)}</button>`).join('');
    km.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); Object.assign(cur, full(+b.dataset.m)); sfx('ui'); mark(); show(); frame(); };
    el.appendChild(km); mark();
  }).catch(() => {});
  document.addEventListener('keydown', key, true); addEventListener('resize', frame);
  mark(); const cg = el.querySelector('.gcrest'), cb = cg.querySelector('[aria-checked=true]'); if (cb) cg.scrollLeft = cb.offsetLeft - cg.offsetLeft - cg.clientWidth / 2 + cb.offsetWidth / 2;   // 選んである前立が見える所まで送っておく
  if (!('ontouchstart' in window)) el.querySelector('[aria-checked=true]')?.focus({ preventScroll: true });
}
