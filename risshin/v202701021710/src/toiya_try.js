// K784（kaito 12/06「問屋で着せ替えを準備するのはそれも3Dでできる」）：問屋（toiya.js）の品の絵を押すと、その品を着た・持った本人を 3D で見せる。
//   描き場は preview.js の Preview を一つだけ（城下の姿見・見た目の品の確認札 cosmetics.js lookOn と同じ撮影の部屋）。指で左右になぞって回せる。閉じたら dispose。
//   買う前に試すだけ：G は写しを作って変え、本物の G（保存）には触らない。?k783=0 で前（品の絵は線の絵・押しても何も開かない）
import * as THREE from 'three';
import { ITEMS, ladderStep } from './state.js';
import { isEn } from './i18n.js';
const SHAGI = typeof location === 'undefined' || !/[?&]k1228sha=0(&|$)/.test(location.search);

// K1317（kaito 12/22「問屋にて、武器などをクリックしたら実際に全方向から見れるようにしたい」）：試しの描き場で、横になぞる＝左右に回す・縦になぞる＝上下から見る・
//   二本指（ホイール）＝寄る／引く。武器は手から外した品だけを宙に置いて全方向から見る（［着た姿で見る］で持った姿に戻す）。?k1317=0 で前（横に回すだけ）
export const K1317 = typeof location === 'undefined' || !/[?&]k1317=0(&|$)/.test(location.search);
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
  return { G2, over: null, cam, hat: it.slot === 'hat' };
}
// K1476（kaito 12/25「馬の全体を見られないのと、全方向見れるようにしたい」）：馬も武器と同じ回し方（k1317）で、馬だけを全身が収まる遠さから全方向に見る。?k1476=0 で前
export const K1476 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1476') : /[?&]k1476=0/.test(location.search));
// K1483（kaito 12/25「この画面からでも武器を全方向見れるように」）：問屋の左の大きな絵を、その場でつかんで回す（grabHere）。?k1483=0 で前
export const K1483 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1483') : /[?&]k1483=0/.test(location.search));
// K1484（kaito 12/25「下半身が透けてる部分がまだある」）：鎧の下の体は描いていないので、真下近くから覗くと中が空に見えた。人が着た姿は見上げを少しまでに止める。?k1484=0 で前
// 12/28 あいみ「腰、お尻の部分が透けてるからここ直して」：胴丸・桶側胴の試着が古い胴丸のスキャン（草摺が破れ紙・後ろの腰と腿の面が無い）だった。
//   ホームと同じ本物の当世具足の体（K697S・後ろまで面がある）に着せ、漆と威の色は品のまま（preview.js shopBest）。?k1228koshi=0 で前
const KOSHI28 = typeof location !== 'undefined' && !/[?&]k1228koshi=0(&|$)/.test(location.search);
const K1484 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1484') : /[?&]k1484=0/.test(location.search));
export const canTry = (key) => K783 && /^(it|h):/.test(key || '');

const CSS = `.ty-tryon{position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:rgba(var(--iro-sumi-0-c,10,8,6),.86);box-sizing:border-box;padding:max(10px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(10px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px))}
.ty-tryon .tt-box{display:flex;gap:14px;align-items:center;max-width:720px;width:100%;max-height:100%;min-height:0;box-sizing:border-box;background:var(--iro-sumi-2,#1c1813);color:var(--iro-washi,#f1e8d6);border:1px solid var(--iro-kin-4,#8a7348);border-radius:8px;padding:12px 16px}
.ty-tryon canvas{flex:0 0 auto;width:min(48vw,340px);height:min(80vh,360px);border-radius:6px;background:radial-gradient(var(--iro-sumi-4,#3a3226),var(--iro-sumi,#15120e));touch-action:pan-y;cursor:grab}
.ty-tryon .tt-side{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:12px}
.ty-tryon h2{margin:0;font-size:19px;color:var(--iro-kin-2,#e7c873);overflow-wrap:anywhere}
.ty-tryon .btn{min-height:44px;min-width:44px;padding:8px 18px;font-size:16px}
.ty-tryon .tt-info{font-size:14px;line-height:1.5;color:var(--iro-washi,#e6dcc3)}.ty-tryon .tt-info b{color:var(--iro-kin-2,#e7c873)}
.ty-tryon .tt-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:15px}
.ty-tryon canvas.k1317{touch-action:none}.ty-tryon .tt-hint{font-size:13px;color:var(--iro-washi-2,#cdbf9f);display:flex;gap:10px;align-items:center}.ty-tryon .tt-hint i{font-style:normal;font-size:18px}
.ty-tryon .btn.go{background:var(--iro-shu-4,#8a1f17);border:1px solid var(--iro-kin-2,#e8c77a);color:var(--iro-washi-0,#fff)}
.ty-tryon.k67{background:radial-gradient(ellipse at 50% 45%,var(--iro-sumi-3,#2a2219),var(--iro-sumi-0,#0b0907) 75%)}
.ty-tryon.k63 .tt-box{align-items:flex-start;height:calc(min(80vh,360px) + 26px)}.ty-tryon.k63 .tt-side{align-self:stretch;max-height:100%;overflow-y:auto}
@media (min-aspect-ratio:1/1){.ty-tryon.k76 .tt-box{max-width:min(1280px,96vw)}.ty-tryon.k76 canvas{width:min(58vw,860px)}}
@media (max-aspect-ratio:1/1){.ty-tryon.k63 .tt-box{height:auto}.ty-tryon .tt-box{flex-direction:column}.ty-tryon canvas{width:min(84vw,340px);height:min(56vh,360px)}}`
  // K1367 見直し（1/02 雲S1・?t5toji=1・既定は切）：低い携帯で右の列が枠より長い品（十文字槍ほか・37〜59px）は［閉じる］が下に隠れ、送らないと押せない。低い画面は手引きの一行を隠して間を 8px に詰め、なお長ければ説明の文だけを送る
  + (typeof location !== 'undefined' && /[?&]t5toji=1(&|$)/.test(location.search) ? '.ty-tryon .tt-side>*{flex-shrink:0}.ty-tryon .tt-side .tt-info{flex-shrink:1;min-height:44px;overflow-y:auto}@media (max-height:420px){.ty-tryon .tt-box{padding-top:8px;padding-bottom:8px}.ty-tryon .tt-side{gap:8px}.ty-tryon .tt-side .tt-hint{display:none}}' : '');
let cur = null;
export function closeTry() {
  if (!cur) return;
  const c = cur; cur = null; c.off = true;
  try { c.pv?.dispose(); } catch (e) { /* 片付け済み */ }
  c.el.remove();
  try { c.back?.focus?.({ preventScroll: true }); } catch (e) { /* 戻す釦が無い */ }
}
// K1483：左の大きな絵 im の中でつかんで回す。つかむ（マウスは乗せる）まで何も読まず、出来るまでは今の絵のまま。描き場は一つだけで、品を替える・札を開く・店を閉じると手放す
let here = null;
export function dropHere() {
  if (!here) return;
  const h = here; here = null; h.off = true;
  try { h.pv?.dispose(); } catch (e) { /* 片付け済み */ }
  h.el.remove(); h.im.classList.remove('k83on');
}
export function grabHere(G, key, im) {
  if (!document.getElementById('k1483-css')) document.head.insertAdjacentHTML('beforeend', '<style id="k1483-css">.im.k83{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}.im.k83 img{-webkit-user-drag:none;pointer-events:none}.k83v{position:absolute;inset:0;opacity:0}.k83v canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}.k83v .tt-side{display:none}.im.k83on .k83v{opacity:1}.im.k83on .tny-shot{visibility:hidden}</style>');
  im.classList.add('k83');
  let id = null, x = 0, y = 0, ax = 0, ay = 0, sum = 0, own = false, me = null, t = 0;
  const start = () => {
    if (me && !me.off) return;
    const p = plan(G, key); if (!p) return;
    dropHere();
    const el = document.createElement('div'); el.className = 'k83v'; el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="tt-side"><button data-tt-close></button></div>';
    im.appendChild(el);
    const m = me = here = { el, im, pv: null, here: true, turn: null };
    mount(G, p, m, el.querySelector('canvas'), el).then(() => { if (m.off || !m.turn) return; if (ax || ay || id != null) m.turn(ax, ay); ax = ay = 0; im.classList.add('k83on'); });
  };
  im.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => { if (im.isConnected) start(); }, 200); } });
  im.addEventListener('pointerleave', () => clearTimeout(t));
  im.addEventListener('pointerdown', (e) => {
    if (id != null) return;
    id = e.pointerId; x = e.clientX; y = e.clientY; sum = 0; own = e.target.tagName === 'CANVAS';
  });
  im.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY;
    sum += Math.abs(dx) + Math.abs(dy);
    if (sum > 6) start();
    if (own) return;   // 出来た後は描き場の手（preview.grab・k1317）が回す
    if (me?.turn && !me.off) me.turn(dx, dy); else { ax += dx; ay += dy; }
  });
  const up = (e) => { if (e.pointerId === id) id = null; };
  im.addEventListener('pointerup', up); im.addEventListener('pointercancel', up);
  im.addEventListener('click', (e) => { if (sum > 6) { sum = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);   // 回した後の指離しで札を開かない
}
// key：品の鍵、name：棚の品の名（英語の時は訳した字）、back：閉じた後に焦点を戻す釦
// K1310（kaito 12/22「品を全部一周して見れたり、弥五郎が着て試着できるように」）：nav ＝ { list: [{ key, name, info, buy }], i, onBuy(i) }
//   を渡すと、横の札に品の効き目と値・［買う］・◀ ▶（全部の品を一周）が付く。◀ ▶ は同じ描き場のまま着せ替える
export function tryOn(G, key, name, back, nav) {
  closeTry(); dropHere();
  const p = plan(G, key);
  if (!p) return;
  if (!document.getElementById('ty-tryon-css')) { const st = document.createElement('style'); st.id = 'ty-tryon-css'; st.textContent = CSS; document.head.appendChild(st); }
  // K1430 追記（kaito 12/24「弓とか鉄砲その他の武器も全部全方向から見れなくなってる」）：品を回して見る3Dの絵が 340px と小さかった。
  //   広い画面では絵を大きく（幅 62vw・高さ 76vh まで）。描き場は作る時の大きさで描くので、CSS を先に入れる。?k1430=0 で前
  if (!document.getElementById('k1430-css') && !(globalThis.__k71off ? globalThis.__k71off('k1430') : /[?&]k1430=0/.test(location.search))) { const st = document.createElement('style'); st.id = 'k1430-css'; st.textContent = '@media (min-width:900px) and (min-height:520px){.ty-tryon .tt-box{max-width:min(1280px,96vw)!important;height:auto!important;align-items:stretch!important}.ty-tryon canvas{width:min(62vw,860px)!important;height:min(76vh,680px)!important}.ty-tryon .tt-side{max-height:min(76vh,680px)!important}}'; document.head.appendChild(st); }
  const el = document.createElement('div');
  el.className = 'ty-tryon';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'tt-title');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const it0 = nav?.list?.[nav.i];
  // K1363（kaito 12/23「矢印が、次を押すと上下に移動してしまう」）：◀ n/24 ▶ の行を札の一番上に置き、品の説明の長さで動かないように。?k1363=0 で前
  const K1363 = !(globalThis.__k71off ? globalThis.__k71off('k1363') : /[?&]k1363=0/.test(location.search));
  if (K1363) el.classList.add('k63');
  // K1367（kaito 12/23「透けてるのやめて」）：品を見る間は後ろの問屋の札を透かさず、黒い下地で覆う。?k1367=0 で前
  if (!(globalThis.__k71off ? globalThis.__k71off('k1367') : /[?&]k1367=0/.test(location.search))) el.classList.add('k67');
  if (K1476 && p.horse) el.classList.add('k76');   // K1476：馬は横に長いので絵の幅を広く
  const NAV = it0 ? `<div class="tt-nav"><button class="btn" data-tt-p aria-label="前の品">◀</button><span>${nav.i + 1} / ${nav.list.length}</span><button class="btn" data-tt-n aria-label="次の品">▶</button></div>` : '';
  el.innerHTML = `<div class="tt-box"><canvas aria-hidden="true"></canvas><div class="tt-side">${K1363 ? NAV : ''}<h2 id="tt-title">${esc(name)}</h2>${it0 ? `<div class="tt-info">${it0.info || ''}</div>
    ${K1363 ? '' : NAV}${it0.buy ? `<button class="btn go" data-tt-buy>${it0.buy}</button>` : ''}` : ''}<button class="btn" data-tt-close>${isEn() ? 'Close' : '閉じる'}</button></div></div>`;
  if (it0) {
    const go = (d) => { const n = nav.list.length, j = (nav.i + d + n) % n, x = nav.list[j]; tryOn(G, x.key, x.name, back, { ...nav, i: j }); };
    el.querySelector('[data-tt-p]').onclick = () => go(-1); el.querySelector('[data-tt-n]').onclick = () => go(1);
    const b = el.querySelector('[data-tt-buy]'); if (b) b.onclick = () => nav.onBuy?.(nav.i, () => go(0));
    el.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); });
  }
  document.body.appendChild(el);
  const me = { el, pv: null, back };
  cur = me;
  el.querySelector('[data-tt-close]').onclick = closeTry;
  el.onclick = (e) => { if (e.target === el) closeTry(); };
  el.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); closeTry(); } };
  el.querySelector('[data-tt-close]').focus({ preventScroll: true });
  const cv = el.querySelector('canvas');
  mount(G, p, me, cv, el);
}
// 品の3Dを絵の窓 cv に組む（試着の札 tryOn と、左の大きな絵の中 grabHere で同じ物）
function mount(G, p, me, cv, el) {
  return import('./preview.js').then(async ({ Preview }) => {
    if (me.off) return;
    const pv = new Preview(cv);
    me.pv = pv;
    if (!pv.renderer) { cv.remove(); return; }
    pv.grab();
    if (p.horse && K1476) {
      const f = await pv.setHorse(G, Math.max(2, ladderStep(G)), p.horse);
      if (me.off || !pv.renderer || !f) return;
      pv.horse.rotation.y = 0; pv.holder.rotation.y = -Math.PI / 2 + 0.35;   // 顔が左の斜め前から始める（札の絵と同じ向き）
      me.k76 = f;
      pv.camera.position.set(0, f.c.y + 0.14, 1);
      if (!(globalThis.__k71off ? globalThis.__k71off('k1364') : /[?&]k1364=0/.test(location.search))) k1364(pv, el);
      k1317(pv, me, cv, el, f.c);
      return;
    }
    if (p.horse) { pv.setStep(G, Math.max(2, ladderStep(G)), p.horse); if (!(globalThis.__k71off ? globalThis.__k71off('k1364') : /[?&]k1364=0/.test(location.search))) k1364(pv, el); return; }
    const r = await dress(pv, G, p, () => (me.here ? !me.off : cur === me) && !!pv.renderer);
    if (!r) return;
    me.k17 = r.k17;
    if (K1317) k1317(pv, me, cv, el, r.tgt);
  }).catch(() => {});
}

// 品を着た・持った人を描き場に組む（試着の札と問屋の大きな枠 K1707 の共通）。返すのは { k17：武器の品と人, tgt：見る中心 }。途中で要らなくなれば null
async function dress(pv, G, p, alive) {
  let k17 = null;
    // 骨の入った人（本物の胴丸・兜・実写の顔）の素材。城下で読んだ物を使う（無ければ読む）
    await pv.loadGeneral().catch(() => {});
    if (!alive()) return null;
    const [{ buildModel, poseArms }, { playerLook }] = await Promise.all([import('./units.js'), import('./player.js')]);
    if (!alive()) return null;
    pv.holder.clear(); pv.horse = null;
    const u = {};
    // 武器を試す時は背の旗を外す（旗が槍の柄や穂先に重なって品が分からない。長 12/06）
    const look = { ...playerLook(p.G2), ...(p.over || {}), ...(p.over ? { flag: null, pole: false, uma: null } : {}) };
    if (KOSHI28 && !p.hat) {   // 兜は顔に寄る品なので、前立まで出る今の兜の作りのまま
      const { shopBest } = await import('./preview.js'); if (!alive()) return null; shopBest(u, look); }
    const m = buildModel(u, look);
    u.hand.rotation.x = -0.5; poseArms(u);
    pv.holder.add(m);
    pv.humanize(u, m);
    pv.lookModel = m;
    if (K1484) try { (await import('./preview.js')).fillInner(pv.hu?.human); } catch (e) { /* 前のまま */ }
    pv.holder.rotation.y = -0.45;
    // K1334（kaito 12/22「弥五郎が試着できるように」・試すと甲冑の試着が背中から始まり、着た胴・兜の前が見えなかった）：鎧・兜は弥五郎の顔と胸がこちらを向く角度から始める。?k1334=0 で前
    if (p.cam && !/[?&]k1334=0/.test(location.search)) pv.holder.rotation.y = Math.PI - 0.45;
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
      if (K1317 && w) k17 = { w, m, c };
    }
    return { k17, tgt: p.cam ? new THREE.Vector3(0, p.cam[2], 0) : null };
}

// K1707（あいみ 12/27「商品を選んだらすぐに全方向見れるように」）：問屋の左の大きな枠（box）に、選んだ品の3Dをそのまま出す。回し方は試着の札と同じ（k1317）。
//   描き場は問屋で一つだけ使い回し、品を替えたら角度を初めに戻す。試着の札が開いている間は描かない。dispose で捨てる
export function inlineView() {
  let pv = null, cv = null, ac = null, ro = null, id = '', seq = 0, ready = false;
  const dispose = () => { seq++; ac?.abort(); ro?.disconnect(); ro = null; pv?.dispose(); cv?.remove(); pv = cv = ac = null; id = ''; ready = false; };
  const fit = () => {
    const w = cv?.clientWidth, h = cv?.clientHeight;
    if (!pv?.renderer || !w || !h) return;
    pv.renderer.setSize(w, h, false); pv.camera.aspect = w / h; pv.camera.updateProjectionMatrix();
  };
  const build = async (box, G, key, my) => {
    const p = plan(G, key); if (!p) return;
    const { Preview } = await import('./preview.js');
    if (my !== seq || !cv.isConnected) return;
    if (!pv) {
      pv = new Preview(cv);
      if (!pv.renderer) { dispose(); return; }
      pv.grab(); pv.hold = () => !!document.querySelector('.ty-tryon');
      if (globalThis.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(cv); }
    }
    const mine = pv, alive = () => my === seq && mine.alive && !!mine.renderer;
    pv.holder.clear(); pv.holder.rotation.set(0, 0, 0); pv.horse = pv.hu = pv.lookModel = null; pv.spin = undefined; pv.horseSpeed = 0;
    pv.camera.near = 0.1; pv.camera.position.set(0, 1.7, 5.4); pv.camera.lookAt(0, 1.35, 0); fit();
    let k17 = null, tgt, k76 = null;
    if (p.horse && K1476) {   /* K1476：大きな枠の馬も、馬だけを全身が収まる遠さから全方向に */
      k76 = await pv.setHorse(G, Math.max(2, ladderStep(G)), p.horse);
      if (!alive() || !k76) return;
      pv.horse.rotation.y = 0; pv.holder.rotation.y = -Math.PI / 2 + 0.35;
      pv.camera.position.set(0, k76.c.y + 0.14, 1); tgt = k76.c;
    } else if (p.horse) {
      await pv.loadGeneral().catch(() => {});   // 先に読む（後から描き直すと、替えた後の品を上書きする）
      if (!alive()) return;
      pv.setStep(G, Math.max(2, ladderStep(G)), p.horse);
      tgt = new THREE.Vector3(pv.camera.position.x, 1.25, 0);
    } else {
      const r = await dress(pv, G, p, alive);
      if (!r) return;
      ({ k17, tgt } = r);
      if (p.cam) pv.holder.rotation.y = -0.45;   // 胸と顔の側から始める（PI-0.45 は背中だった）
    }
    // 回す手は試着の札の物。札の横の釦は出さない（受け皿だけ渡す）
    const host = document.createElement('div'); host.innerHTML = '<div class="tt-side"><button data-tt-close></button></div>';
    if (K1317) k1317(pv, { k17, k76 }, cv, host, tgt, ac.signal);
    if (!k17 && !k76) pv.spin = 0.003;
    ready = true; cv.parentElement?.classList.add('live');
  };
  const show = (box, G, key, item) => {
    if (cv && pv && !pv.alive) dispose();
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'k1707'; cv.setAttribute('aria-hidden', 'true'); }
    box.appendChild(cv);
    if (item === id) { if (ready) box.classList.add('live'); fit(); return; }
    id = item; ready = false; ac?.abort(); ac = new AbortController();
    build(box, G, key, ++seq).catch(() => {});
  };
  return { show, dispose };
}

// K1317：全方向から見る手。tgt＝見る中心（null なら k17.c）。武器は品だけを宙に置く（solo）
// K1364（kaito 12/23「うまを走らせるとこも見たい」）：馬の札に［走らせる］。人を隠し、馬だけを横から写して駆けさせる（その場で足を運ぶ）。もう一度押すと元の立ち姿。?k1364=0 で前
// K1407（kaito 12/24「馬さん走るスピードを遅くして、走らせたときにへんなものが映り込むのやめて」）：駆けを速足（4.2m/秒）に落とす。?k1407=0 で前
const K1407 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1407') : /[?&]k1407=0/.test(location.search));
function k1364(pv, el) {
  const side = el.querySelector('.tt-side'); if (!side || !pv.horse) return;
  const b = document.createElement('button'); b.className = 'btn go'; b.textContent = '走らせる';
  side.insertBefore(b, side.querySelector('[data-tt-close]'));
  const h = pv.horse, keep = { p: h.position.clone(), r: h.rotation.y, cp: pv.camera.position.clone(), hy: pv.holder.rotation.y, spin: pv.spin };
  let run = false;
  b.onclick = () => {
    run = !run; b.textContent = run ? '止める' : '走らせる';
    if (K1476) { pv.horseSpeed = run ? (K1407 ? 4.2 : 9) : 0; return; }   // K1476：馬は真ん中に立っているので、見る向き・寄りはそのままで足だけ運ぶ
    for (const c of pv.holder.children) if (c !== h) c.visible = !run;
    if (run) { h.position.set(0, 0, 0); h.rotation.y = Math.PI / 2; pv.holder.rotation.y = 0; pv.spin = 0; pv.horseSpeed = K1407 ? 4.2 : 9; pv.camera.position.set(0.4, 1.3, 4.6); pv.camera.lookAt(0, 1.0, 0); }
    else { h.position.copy(keep.p); h.rotation.y = keep.r; pv.holder.rotation.y = keep.hy; pv.spin = keep.spin; pv.horseSpeed = 0; pv.camera.position.copy(keep.cp); pv.camera.lookAt(-0.4, 1.25, 0); }
  };
}
// K1366（kaito 12/23「問屋にて、シュミレーションとして実際に弓も放てるようにして」）：弓の札に［放つ］。射手の肩越しに的場を見て、押すたびに矢が山なりに飛んで的に刺さる。?k1366=0 で前
let ARW = null;
function arrowParts() {
  if (ARW) return ARW;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 }), iron = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.7, roughness: 0.4 });
  const fe = new THREE.MeshStandardMaterial({ color: 0xece6d6, roughness: 0.9, side: THREE.DoubleSide });
  ARW = { shaft: new THREE.CylinderGeometry(0.006, 0.006, 0.86, 6).rotateX(Math.PI / 2), head: new THREE.ConeGeometry(0.012, 0.06, 6).rotateX(Math.PI / 2), fl: new THREE.PlaneGeometry(0.004, 0.12), wood, iron, fe };
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  [[128, '#f4efe3'], [118, '#111'], [96, '#f4efe3'], [72, '#111'], [58, '#f4efe3'], [34, '#111'], [20, '#f4efe3'], [10, '#111']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.fill(); });   // 霞的
  ARW.mato = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.9 }); ARW.mato.map.colorSpace = THREE.SRGBColorSpace;
  ARW.tsuchi = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 });
  return ARW;
}
function makeArrow() {
  const A = arrowParts(), g = new THREE.Group();
  g.add(new THREE.Mesh(A.shaft, A.wood));
  const h = new THREE.Mesh(A.head, A.iron); h.position.z = 0.45; g.add(h);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(A.fl, A.fe); f.rotation.set(Math.PI / 2, i * Math.PI * 2 / 3, 0); f.position.z = -0.36; f.scale.set(1, 1, 1); const q = new THREE.Group(); q.rotation.z = i * Math.PI * 2 / 3; f.rotation.set(Math.PI / 2, 0, 0); f.position.set(0, 0.008, -0.36); f.scale.x = 4; q.add(f); g.add(q); }
  return g;
}
function k1366(pv, side, hint, ensureSolo, k) {
  // 12/28：本人が射場に立ち、引き絞って狙いを定めて放つ（shagi.js）。?k1228sha=0 で前（押すと乱数の所へ刺さる）
  if (SHAGI && k) {
    const g = document.createElement('button'); g.className = 'btn go'; g.textContent = isEn() ? 'Take aim' : '狙って放つ';
    side.insertBefore(g, hint);
    g.onclick = async () => { if (g.disabled) return; g.disabled = true; try { const { openShagi } = await import('./shagi.js'); await openShagi(pv, k, () => g.isConnected && g.focus({ preventScroll: true })); } finally { g.disabled = false; } };
    return;
  }
  const b = document.createElement('button'); b.className = 'btn go'; b.textContent = isEn() ? 'Shoot' : '放つ';
  side.insertBefore(b, hint);
  let range = null, arrows = [], raf = 0, last = 0, hits = 0;
  const cnt = document.createElement('div'); cnt.className = 'tt-hint'; cnt.style.display = 'none'; side.insertBefore(cnt, hint);
  const setup = () => {
    ensureSolo();
    const A = arrowParts(), o = new THREE.Vector3().setFromMatrixPosition(pv.holder.matrixWorld).add(new THREE.Vector3(0, 1.25, 0));
    range = new THREE.Group(); range.position.copy(o);
    const mato = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40), A.mato); mato.position.set(5, 0, 0); mato.rotation.y = -Math.PI / 2; range.add(mato);
    const az = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 3.2), A.tsuchi); az.position.set(5.3, -0.05, 0); range.add(az);
    const hl = new THREE.HemisphereLight(0xfff4e0, 0x3a2c1c, 1.4); range.add(hl); const pl = new THREE.PointLight(0xffe8c0, 6, 6, 1.5); pl.position.set(3.6, 1.2, 0.8); range.add(pl);   // 的の後ろの土の壁（安土）
    pv.scene.add(range);
    pv.holder.rotation.y = 0; pv.spin = 0;
    pv.camera.position.set(o.x - 1.5, o.y + 0.32, o.z + 0.75); pv.camera.near = 0.05; pv.camera.updateProjectionMatrix(); pv.camera.lookAt(o.x + 5, o.y - 0.05, o.z);   // 射手の肩越しに的を見る
    const tick = (now) => {
      raf = requestAnimationFrame(tick); if (!range.parent) { cancelAnimationFrame(raf); return; }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      for (const a of arrows) {
        if (a.t < 1) {
          a.t = Math.min(1, a.t + dt / a.T);
          const t = a.t, p = a.p0.clone().lerp(a.p1, t); p.y += a.arc * 4 * t * (1 - t);
          const v = a.p1.clone().sub(a.p0); v.y += a.arc * 4 * (1 - 2 * t);
          a.m.position.copy(p); a.m.lookAt(p.clone().add(v));
          if (a.t >= 1) { a.w = 0.09; hits++; cnt.textContent = isEn() ? `Hits ${hits}` : `当たり ${hits} 本`; }
        } else if (a.w > 0.002) { a.w *= Math.pow(0.02, dt); a.ph += dt * 38; a.m.rotation.z = 0; a.m.rotateX(Math.sin(a.ph) * a.w * dt * 8); }
      }
    };
    raf = requestAnimationFrame(tick);
  };
  b.onclick = () => {
    if (!range || !range.parent) setup();
    cnt.style.display = '';
    const m = makeArrow(); range.add(m);
    const dy = (Math.random() - 0.5) * 0.5, dz = (Math.random() - 0.5) * 0.5;
    arrows.push({ m, t: 0, T: 0.55, arc: 0.35, p0: new THREE.Vector3(0.2, 0, 0), p1: new THREE.Vector3(4.62, dy, dz), w: 0, ph: 0 });
    if (arrows.length > 8) { const o = arrows.shift(); range.remove(o.m); }
  };
}
const K1362 = !(typeof location !== 'undefined' && (globalThis.__k71off ? globalThis.__k71off('k1362') : /[?&]k1362=0/.test(location.search)));
function k1317(pv, me, cv, el, tgt0, sig) {   // sig：問屋の大きな枠（K1707）。品を替える時に指の聞き手を外す
  const cam = pv.camera, k = me.k17, on = sig ? { signal: sig } : undefined;
  cv.classList.add('k1317');
  const side = el.querySelector('.tt-side');
  const hint = document.createElement('div');
  hint.className = 'tt-hint';
  hint.innerHTML = `<i aria-hidden="true">⟲</i><span>${isEn() ? 'Drag to turn · pinch to zoom' : 'なぞって回す・二本指で寄る'}</span>`;
  side.insertBefore(hint, side.querySelector('[data-tt-close]'));
  let tgt = (tgt0 || k?.c || new THREE.Vector3(0, 1.1, 0)).clone(), r0 = 1, r = 1, el0 = 0, az = 0, lim = [0.25, 2.4];
  const take = () => { const off = cam.position.clone().sub(tgt); r0 = r = off.length(); el0 = Math.asin(off.y / r); az = Math.atan2(off.x, off.z); };
  // K1476：馬の全身（半径 R・高さの半分 h の筒）が、その上下の角度でどの横の向きでも枠に入る遠さ
  const Z = me.k76, tV = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), tH = tV * cam.aspect;
  const need = (e) => {
    let d = 0; const s = Math.sin(e), c = Math.cos(e);
    for (let i = 0; i < 16; i++) for (const y of [-Z.h, Z.h]) {
      const x = Z.R * Math.sin(i * Math.PI / 8), z = Z.R * Math.cos(i * Math.PI / 8);
      d = Math.max(d, z * c + y * s + Math.max(Math.abs(x) / tH, Math.abs(y * c - z * s) / tV));
    }
    return d * 1.05;
  };
  let bladeL = null, midL = null, itBase = null, solo = null;
  const put = () => {
    // K1362：槍は寄るほど見る中心を真ん中から穂へ
    //   （品の方をずらし、見る点がいつも回る軸の上に来るようにする＝寄っても回すと穂が外へ逃げない）
    if (bladeL && solo) { const f = Math.max(0, Math.min(1, (r0 - r) / (r0 * 0.7))); solo.children[0].position.copy(itBase).sub(midL.clone().lerp(bladeL, f)); }
    el0 = Math.max(Z ? -0.1 : K1484 && !solo ? -0.2 : -1.25, Math.min(1.4, el0)); r = Math.max(r0 * lim[0], Math.min(r0 * lim[1], r));   // 馬は地面に立つので、下は地面の際まで
    const R = Z ? r / r0 * need(el0) : r;
    cam.position.set(tgt.x + R * Math.cos(el0) * Math.sin(az), tgt.y + R * Math.sin(el0), tgt.z + R * Math.cos(el0) * Math.cos(az));
    cam.near = Math.max(0.02, R * 0.05); cam.updateProjectionMatrix(); cam.lookAt(tgt);
  };
  take();
  if (Z) { r0 = r = need(el0); lim = [0.35, 1.4]; pv.spin = 0.006; }
  // 武器：手から外した品だけを、見る中心が回る軸の上に来るよう宙に置く
  let wear = null;
  if (k) {
    const keep = { y: pv.holder.rotation.y, cp: cam.position.clone(), c: k.c.clone() };
    const toSolo = () => {
      pv.holder.rotation.y = 0; pv.holder.updateMatrixWorld(true); k.w.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(pv.holder.matrixWorld).invert();
      const it = k.w.clone(true);
      inv.multiply(k.w.matrixWorld).decompose(it.position, it.quaternion, it.scale);
      // 見る中心：品の真ん中（全体が入る遠さから始め、寄って穂先・鍔を見る）
      //   槍は長く細いので、穂（穂先から 0.35m）を軸にして穂の平・鎬が画面いっぱいに見える近さから始める
      const spr = k.w.userData.kind === 'spear' && k.w.userData.tip != null, hinv = new THREE.Matrix4().copy(pv.holder.matrixWorld).invert();
      const whole = spr && K1362;   // K1362（kaito 12/23「槍の下まで見たい、全方向見ることができるように」）：槍も柄の端まで全部が入る遠さで、真ん中を軸に回す。寄ると見る中心が穂へ寄る。?k1362=0 で前
      const bladeH = spr ? new THREE.Vector3(0, 0, k.w.userData.tip - 0.35).applyMatrix4(k.w.matrixWorld).applyMatrix4(hinv) : null;
      const lc = whole ? new THREE.Box3().setFromObject(k.w).getCenter(new THREE.Vector3()).applyMatrix4(hinv) : spr ? new THREE.Vector3(0, 0, k.w.userData.tip - 0.35).applyMatrix4(k.w.matrixWorld).applyMatrix4(hinv)
        : new THREE.Box3().setFromObject(k.w).getCenter(new THREE.Vector3()).applyMatrix4(hinv);
      it.position.sub(lc);
      itBase = it.position.clone();
      solo = new THREE.Group(); solo.position.set(0, 1.25, 0); solo.add(it);
      pv.holder.add(solo); k.m.visible = false;
      tgt = new THREE.Vector3(0, 1.25, 0).applyMatrix4(pv.holder.matrixWorld);
      const sz = new THREE.Box3().setFromObject(it).getSize(new THREE.Vector3()).length();
      const near = whole ? Math.max(1.5, sz * 0.5 / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * 1.08) : spr ? 1.5 : Math.max(0.8, sz * 0.5 / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * 1.05);
      const wide = me.here && cam.aspect > 1.6 && k.w.userData.kind !== 'bow';   // K1483：携帯の横の低い窓では、槍を寝かせ、品に寄る（縦のままだと細い一本の線になった）
      if (wide && spr) solo.rotation.z = 1.25;
      bladeL = whole ? bladeH.clone().sub(lc) : null; midL = whole ? new THREE.Vector3() : null;
      cam.position.copy(tgt).add(new THREE.Vector3(0.35, 0.22, 1).normalize().multiplyScalar(wide ? near / (spr ? 2.2 : 1.6) : near));
      take(); lim = whole ? [0.06, 1.4] : spr ? [0.25, 3.5] : [0.12, 1.6]; put();
      pv.spin = 0.006;
    };
    const toWear = () => {
      if (solo) { pv.holder.remove(solo); solo = null; } bladeL = null;
      k.m.visible = true; pv.holder.rotation.y = keep.y; cam.position.copy(keep.cp); tgt = keep.c.clone();
      take(); lim = [0.25, 2.4]; put(); pv.spin = 0;
    };
    wear = document.createElement('button');
    wear.className = 'btn'; wear.setAttribute('data-tt-solo', '');
    const lab = () => { wear.textContent = solo ? (isEn() ? 'See it worn' : '着た姿で見る') : (isEn() ? 'See the item alone' : '品だけを見る'); };
    wear.onclick = () => { (solo ? toWear : toSolo)(); lab(); };
    side.insertBefore(wear, hint);
    if (k.w.userData.kind === 'bow' && !(globalThis.__k71off ? globalThis.__k71off('k1366') : /[?&]k1366=0/.test(location.search))) k1366(pv, side, hint, () => { if (!solo) { toSolo(); lab(); } }, k);
    toSolo(); lab();
  }
  me.turn = (dx, dy) => { pv.holder.rotation.y += dx * 0.012; el0 += dy * 0.01; pv.spin = 0; put(); };
  // なぞる：横は描き場（preview.grab）が回す。縦はここで上下に、二本指は寄る
  const pts = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); pv.spin = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } }, on);
  cv.addEventListener('pointermove', (e) => {
    const q = pts.get(e.pointerId); if (!q) return;
    if (pts.size === 1) { el0 += (e.clientY - q.y) * 0.01; put(); }
    q.x = e.clientX; q.y = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0 && d > 0) { r *= pinch / d; put(); } pinch = d; }
  }, on);
  const up = (e) => { pts.delete(e.pointerId); pinch = 0; };
  cv.addEventListener('pointerup', up, on); cv.addEventListener('pointercancel', up, on); cv.addEventListener('pointerleave', up, on);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); r *= Math.exp(e.deltaY * 0.0015); put(); }, { passive: false, signal: sig });
  if (me.here) { put(); return; }   // K1483：左の絵の中では釦を足さない
  // K1415（kaito 12/24「問屋の、武器を見るためにアップするんだけど、難しい」）：絵の右下に［＋］［－］（押し続けると寄り続ける）。
  //   二度押し（ダブルクリック）で一気に寄る／戻す。寄りはゆっくり動かす。?k1415=0 で前
  if (!sig && !(globalThis.__k71off ? globalThis.__k71off('k1415') : /[?&]k1415=0/.test(location.search))) {
    if (!document.getElementById('k1415-css')) document.head.insertAdjacentHTML('beforeend', '<style id="k1415-css">.k1415z{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:8px;z-index:3}.k1415z button{width:48px;height:48px;border-radius:50%;border:1px solid var(--iro-kin,#c9a24a);background:rgba(var(--iro-sumi-c,26,17,10),0.902);color:var(--iro-kin-2,#f3d68a);font:700 26px/1 var(--iro-ji,) serif;cursor:pointer;display:grid;place-items:center;touch-action:none}.k1415z button:active{background:var(--iro-shu-5,#5a1f17)}.k1415h{position:absolute;left:10px;bottom:10px;font-size:13px;color:rgba(var(--iro-washi-2-c,216,196,154),0.8);pointer-events:none;z-index:3}</style>');
    const host = cv.parentElement; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const zb = document.createElement('div'); zb.className = 'k1415z';
    zb.innerHTML = `<button type="button" aria-label="${isEn() ? 'Zoom in' : '寄る'}">＋</button><button type="button" aria-label="${isEn() ? 'Zoom out' : '引く'}">－</button>`;
    host.appendChild(zb);
    const zh = document.createElement('div'); zh.className = 'k1415h'; zh.textContent = isEn() ? 'Double-tap to zoom' : '二度押しで寄る'; host.appendChild(zh);
    const place = () => { if (!cv.isConnected) return; const hr = host.getBoundingClientRect(), cr = cv.getBoundingClientRect(); zb.style.right = 'auto'; zb.style.bottom = 'auto'; zb.style.left = (cr.right - hr.left - 58) + 'px'; zb.style.top = (cr.bottom - hr.top - 114) + 'px'; zh.style.bottom = 'auto'; zh.style.left = (cr.left - hr.left + 10) + 'px'; zh.style.top = (cr.bottom - hr.top - 26) + 'px'; };
    place(); requestAnimationFrame(place); if (globalThis.ResizeObserver) new ResizeObserver(place).observe(cv);
    let want = 0, raf = 0, hold = 0;
    const anim = () => { raf = 0; if (!cv.isConnected) return; const d = want - r; if (Math.abs(d) < r0 * 0.002) { r = want; put(); return; } r += d * 0.22; put(); raf = requestAnimationFrame(anim); };
    const goTo = (v) => { want = Math.max(r0 * lim[0], Math.min(r0 * lim[1], v)); pv.spin = 0; if (!raf) raf = requestAnimationFrame(anim); };
    const step = (k) => goTo((raf ? want : r) * k);
    const press = (k) => (e) => { e.preventDefault(); e.stopPropagation(); step(k); clearInterval(hold); hold = setInterval(() => step(k), 120); };
    const stop = () => clearInterval(hold);
    const [bi, bo] = zb.querySelectorAll('button');
    bi.addEventListener('pointerdown', press(0.8)); bo.addEventListener('pointerdown', press(1.25));
    for (const b of [bi, bo]) { b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop); b.addEventListener('click', (e) => e.stopPropagation()); }
    let lastT = 0;
    cv.addEventListener('pointerup', (e) => { if (pts.size) return; const t = performance.now(); if (t - lastT < 320) { goTo(r > r0 * 0.6 ? r0 * Math.max(lim[0], 0.35) : r0); lastT = 0; } else lastT = t; });
  }
  // 矢印の上下でも上下に回す（指の無い時）
  el.addEventListener('keydown', (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { el0 += e.key === 'ArrowUp' ? 0.15 : -0.15; put(); e.preventDefault(); } });
  // K1707：問屋の大きな枠は低い（携帯で約 120px）。槍は丸ごとだと一本の線になるので、始めは穂に寄る（二本指・ホイールで引くと柄の端まで）
  if (sig && k?.w.userData.kind === 'spear') r = r0 * 0.3;
  // K1707：始めは品の長い向きを真横から（打刀が切っ先側から点に見えた）。縦の品（槍・弓）はそのまま
  if (sig && solo) { const d = new THREE.Vector3(0, 0, 1).applyQuaternion(solo.children[0].quaternion); if (Math.hypot(d.x, d.z) > 0.5) az = Math.atan2(d.x, d.z) - Math.PI / 2; }
  put();
  window.__K1317 = { pv, solo: () => !!solo, set: (a, b, rr) => { if (a != null) pv.holder.rotation.y = a; if (b != null) el0 = b; if (rr != null) r = r0 * rr; pv.spin = 0; put(); }, wear: () => wear?.click() };
}
