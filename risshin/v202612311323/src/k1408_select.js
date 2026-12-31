// K1408（kaito 12/24「プルダウンのデザインを他のデザインと統一して」）：端末の灰色の選び窓を出さず、黒漆に金の縁の一覧を出す。
//   select はそのまま残し（値・change・読み上げは同じ）、押した時だけ自前の一覧を重ねる。?k1408=0 で前
export const K1408 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1408') : /[?&]k1408=0/.test(location.search));
const CSS = `.k1408{position:fixed;z-index:2147483001;max-height:min(70vh,520px);overflow:auto;overscroll-behavior:contain;background:radial-gradient(ellipse at 50% 0%,var(--iro-sumi-3,#3a2414),var(--iro-sumi,#1a110a) 60%,var(--iro-sumi-0,#0d0805));border:1px solid var(--iro-kin,#c9a24a);box-shadow:0 0 0 3px var(--iro-sumi-0,#0d0805),0 0 0 4px var(--iro-sumi-4,#4a3820),0 14px 36px #000c;padding:4px;font:16px/1.3 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif;color:var(--iro-washi,#f1e9d6)}
.k1408 button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:0 14px 0 10px;background:transparent;border:0;border-bottom:1px solid var(--iro-sumi-3,#3a2a18);color:inherit;font:inherit;text-align:left;cursor:pointer}
.k1408 button:last-child{border-bottom:0}
.k1408 button:hover,.k1408 button:focus-visible{background:rgba(var(--iro-shu-5-c,90,31,23),0.6);outline:none}
.k1408 button.on{background:linear-gradient(var(--iro-shu-4,#8a2418),var(--iro-shu-5,#5a1410));color:var(--iro-washi-0,#fff2dc);box-shadow:inset 0 0 0 1px var(--iro-kin-2,#f3d68a)}
.k1408 button i{flex:none;width:12px;color:var(--iro-kin-2,#f3d68a);font-style:normal}
.k1408-bg{position:fixed;inset:0;z-index:2147483000;background:#0006}`;
// K1408 追記（kaito 12/24「友達招待の画面の人数選びと戦い選びはタップしても動かなくて、戻ると表示される」）：一覧が 9500 で、友の部屋（9990）の裏に出ていた。一番上に出す
function css() { if (!document.getElementById('k1408-css')) { const s = document.createElement('style'); s.id = 'k1408-css'; s.textContent = CSS; document.head.appendChild(s); } }
function open(sel) {
  css();
  const bg = document.createElement('div'); bg.className = 'k1408-bg';
  const box = document.createElement('div'); box.className = 'k1408'; box.setAttribute('role', 'listbox');
  [...sel.options].forEach((o, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'option');
    if (i === sel.selectedIndex) { b.className = 'on'; b.setAttribute('aria-selected', 'true'); }
    b.disabled = o.disabled; b.innerHTML = `<i>${i === sel.selectedIndex ? '✓' : ''}</i><span></span>`; b.lastChild.textContent = o.textContent;
    b.onclick = () => { close(); if (sel.selectedIndex !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); } sel.focus({ preventScroll: true }); };
    box.appendChild(b);
  });
  const r = sel.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const w = Math.min(W - 16, Math.max(r.width + 24, 240));
  box.style.width = w + 'px'; box.style.left = Math.max(8, Math.min(W - w - 8, r.left)) + 'px';
  const below = H - r.bottom - 8, above = r.top - 8;
  if (below >= 220 || below >= above) { box.style.top = (r.bottom + 4) + 'px'; box.style.maxHeight = Math.max(160, below - 4) + 'px'; }
  else { box.style.bottom = (H - r.top + 4) + 'px'; box.style.maxHeight = Math.max(160, above - 4) + 'px'; }
  const close = () => { bg.remove(); box.remove(); removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); sel.focus({ preventScroll: true }); } };
  bg.onclick = close; addEventListener('keydown', key, true);
  document.body.append(bg, box);
  (box.querySelector('.on') || box.firstChild)?.scrollIntoView({ block: 'center' });
  (box.querySelector('.on') || box.firstChild)?.focus({ preventScroll: true });
}
// root の中の select 全部に付ける（同じ select へ二度付けない）
export function dressSelects(root) {
  if (!K1408 || !root) return;
  for (const sel of root.querySelectorAll('select')) {
    if (sel._k1408) continue; sel._k1408 = true;
    const go = (e) => { if (sel.disabled) return; e.preventDefault(); e.stopPropagation(); open(sel); };
    sel.addEventListener('mousedown', go); sel.addEventListener('touchend', go, { passive: false });
    sel.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' && e.altKey) go(e); });
  }
}
// どの画面の select にも効くよう、文書の根で受ける（後から作られた選び窓にも）
if (K1408 && typeof document !== 'undefined' && !globalThis.__k1408) {
  globalThis.__k1408 = true;
  const go = (e) => { const sel = e.target && e.target.closest && e.target.closest('select'); if (!sel || sel.disabled || sel.multiple || sel._k1408) return; e.preventDefault(); e.stopPropagation(); open(sel); };
  document.addEventListener('mousedown', go, true);
  document.addEventListener('touchend', go, { capture: true, passive: false });
  document.addEventListener('keydown', (e) => { if (e.target && e.target.tagName === 'SELECT' && !e.target._k1408 && (e.key === 'Enter' || e.key === ' ')) go(e); }, true);
}
