// K1424（kaito 12/24「この首っていう映画のプロモーションを参考にして、たたかいごとのロード中の画面にも動画流せるようにして欲しい」）
//   戦ごとの予告編：読み込みの初めに一度だけ、映画の予告のような短い流れ（約14秒）を流してから、今までの紹介の動画へ。
//   作り（予告の型）：暗転に小さな年と場所 → 戦の絵へ急な寄りと赤い閃き → 黒地に白い明朝の煽りの一行 → 武将の顔を短く切り替え（名は赤） →
//   煽りの二行目 → 戦の名を大きく（揺れ・赤い墨の線）→ 年。切り替えに太鼓。画面を押すと飛ばす。動きを減らす設定では出さない。?k1424=0 で前
import { addSkip } from './k1686_skip.js';   // K1686 飛ばす釦の共通の部品
export const K1424 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1424') : /[?&]k1424=0/.test(location.search));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
.k24y{position:absolute;inset:0;z-index:30;background:#000;overflow:hidden;cursor:pointer;font-family:var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN","Yu Mincho",serif;color:var(--iro-washi-0,#f4efe3)}
.k24y .ylb{position:absolute;left:0;right:0;height:9vh;background:#000;z-index:5}.k24y .ylb.t{top:0}.k24y .ylb.b{bottom:0}
.k24y .yp{position:absolute;inset:0;background:#000 center/cover no-repeat;opacity:0;transform:scale(1.02);filter:contrast(1.15) saturate(.7) brightness(.8)}
.k24y .yp.face{background-position:center 14%;transform-origin:50% 22%}
.k24y .yp.on{opacity:1;transition:opacity .08s}
.k24y .yp.zin{animation:k24z 1.6s cubic-bezier(.2,.7,.2,1) forwards}
.k24y .yp.zslow{animation:k24zs 3.2s linear forwards}
@keyframes k24z{from{transform:scale(1.35)}to{transform:scale(1.05)}}
@keyframes k24zs{from{transform:scale(1.04)}to{transform:scale(1.16) translateX(-2%)}}
.k24y .yf{position:absolute;inset:0;background:var(--iro-shu,#c00010);opacity:0;mix-blend-mode:screen;z-index:3}
.k24y .yf.go{animation:k24f .35s ease-out}
@keyframes k24f{0%{opacity:.4}100%{opacity:0}}
.k24y .yw{position:absolute;inset:0;background:var(--iro-washi-0,#fff);opacity:0;z-index:3}.k24y .yw.go{animation:k24f .22s ease-out}
.k24y .yt{position:absolute;left:8%;right:8%;top:50%;transform:translateY(-50%);text-align:center;z-index:4;opacity:0;letter-spacing:.35em;text-shadow:0 2px 12px #000}
.k24y .yt.on{opacity:1;transition:opacity .5s}
.k24y .yt.sm{font-size:clamp(13px,1.7vw,20px);color:var(--iro-washi-2,#cfc6b4);letter-spacing:.5em}
.k24y .yt.md{font-size:clamp(22px,3.6vw,46px);font-weight:600}
.k24y .yt.md b{color:var(--iro-shu,#e0201a);font-weight:800}
.k24y .yn{position:absolute;left:7%;bottom:15vh;z-index:4;font-size:clamp(26px,4.6vw,60px);font-weight:900;color:var(--iro-shu,#e0201a);letter-spacing:.12em;text-shadow:0 3px 0 #000,0 0 18px #000;opacity:0}
.k24y .yn small{display:block;font-size:.34em;color:var(--iro-washi-0,#f4efe3);letter-spacing:.4em;font-weight:500;margin-bottom:.3em}
.k24y .yn.on{opacity:1}
.k24y .yti{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:4;opacity:0}
.k24y .yti.on{opacity:1;animation:k24s .5s steps(6) 1}
@keyframes k24s{0%{transform:translate(6px,-4px) scale(1.12)}40%{transform:translate(-5px,3px) scale(1.04)}100%{transform:none}}
.k24y .yti b{font-size:clamp(44px,9vw,128px);font-weight:900;letter-spacing:.16em;color:var(--iro-washi-0,#fff);text-shadow:0 0 30px var(--iro-shu,#c00010),0 4px 0 #000}
.k24y .yti i{display:block;width:min(70vw,760px);height:10px;margin:10px 0 14px;background:linear-gradient(90deg,transparent,var(--iro-shu,#c00010) 12%,var(--iro-shu-5,#7a0008) 50%,var(--iro-shu,#c00010) 88%,transparent);clip-path:polygon(0 40%,8% 10%,30% 30%,55% 0,78% 35%,100% 20%,96% 80%,70% 100%,40% 70%,12% 95%);transform-origin:left;animation:k24i .45s ease-out}
@keyframes k24i{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.k24y .yti small{font-size:clamp(14px,1.8vw,22px);letter-spacing:.6em;color:var(--iro-washi-2,#cfc6b4)}
.k24y .yg{position:absolute;inset:0;z-index:6;pointer-events:none;opacity:.14;background:repeating-linear-gradient(0deg,rgba(var(--iro-washi-0-c,255,255,255),0.067) 0 1px,transparent 1px 3px)}
.k24y .ysk{position:absolute;right:16px;bottom:calc(9vh + 10px);z-index:7;font-size:13px;color:rgba(var(--iro-washi-0-c,255,255,255),0.533);letter-spacing:.2em}
`;
const css = () => { if (!document.getElementById('k1424-css')) { const s = document.createElement('style'); s.id = 'k1424-css'; s.textContent = CSS; document.head.appendChild(s); } };

// 煽りの二行：両軍の名（「織田信長 対 今川義元」など）から作る。無ければ決まりの文
const lines = (sides, title) => {
  const m = String(sides || '').split(/\s*(?:対|vs\.?|ＶＳ|VS|×)\s*/).map((x) => x.replace(/[（(].*?[）)]/g, '').trim()).filter(Boolean);
  if (m.length >= 2) return [`<b>${esc(m[0].split(/[・\s]/)[0])}</b>か、<b>${esc(m[1].split(/[・\s]/)[0])}</b>か。`, '生き残るのは、ひとつ。'];
  const P = [['この日、', '天下が動く。'], ['首を獲るか、', '獲られるか。'], ['退けば、死。', '進んでも、死。']];
  let h = 0; for (const c of String(title || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const p = P[h % P.length]; return [esc(p[0]), esc(p[1])];
};

// root：読み込みの画面（.vid の親）。o：{ title, year, place, sides, pics:[戦の絵], gens:[{name, house, src}] }。終われば done()
export function playYokoku(root, o, done) {
  let reduce = false; try { reduce = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { /* 出す */ }
  if (reduce) { done(); return; }
  const key = String((o.pics || [])[0] || o.title || ''), now = Date.now(); if (playYokoku.last && playYokoku.last.k === key && now - playYokoku.last.t < 900000) { done(); return; } playYokoku.last = { k: key, t: now };
  css();
  const el = document.createElement('div'); el.className = 'k24y'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="yp"></div><div class="yp"></div><div class="yf"></div><div class="yw"></div><div class="yt"></div><div class="yn"></div><div class="yti"></div><div class="ylb t"></div><div class="ylb b"></div><div class="yg"></div><div class="ysk">押すと飛ばす</div>';
  root.appendChild(el);
  const [p0, p1] = el.querySelectorAll('.yp'), fl = el.querySelector('.yf'), wf = el.querySelector('.yw'), tx = el.querySelector('.yt'), nm = el.querySelector('.yn'), ti = el.querySelector('.yti');
  let front = 0, tms = [], over = false;
  const at = (ms, f) => tms.push(setTimeout(() => { if (!over && el.isConnected) f(); }, ms));
  const end = () => { if (over) return; over = true; tms.forEach(clearTimeout); el.style.transition = 'opacity .4s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 420); done(); };
  el.addEventListener('pointerdown', end);
  { const b = addSkip(el, end); if (b) el.removeAttribute('aria-hidden'); }
  const drum = (v = 0.9) => import('./audio.js').then((A) => A.sfx?.('otaiko', v)).catch(() => {});
  const cut = (src, cls) => { const a = front ? p0 : p1, b = front ? p1 : p0; front ^= 1; a.className = 'yp'; void a.offsetWidth; a.style.backgroundImage = src ? `url("${src}")` : 'none'; a.className = `yp on ${cls || ''}`; b.className = 'yp'; };
  const black = () => { p0.className = 'yp'; p1.className = 'yp'; };
  const flash = (w) => { const f = w ? wf : fl; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); };
  const say = (h, cls) => { tx.className = `yt ${cls}`; tx.innerHTML = h; void tx.offsetWidth; tx.classList.add('on'); };
  const hush = () => tx.classList.remove('on');
  for (const s of [...(o.pics || []), ...(o.gens || []).map((g) => g.src)]) if (s) { const im = new Image(); im.src = s; }
  const [L1, L2] = lines(o.sides, o.title);
  const pics = (o.pics || []).filter(Boolean), gens = (o.gens || []).filter((g) => g && g.src).slice(0, 3);
  let t = 300;
  at(t, () => say(`${esc(o.year || '')}${o.place ? `　${esc(o.place)}` : ''}`, 'sm')); t += 1800;
  at(t, () => { hush(); cut(pics[0], 'zin'); flash(); drum(0.8); }); t += 1500;
  at(t, () => { black(); say(L1, 'md'); }); t += 1900;
  gens.forEach((g) => { at(t, () => { hush(); cut(g.src, 'zin face'); flash(true); drum(0.6); nm.innerHTML = `<small>${esc(g.house || '')}</small>${esc(g.name)}`; nm.classList.add('on'); }); t += 900; at(t - 120, () => nm.classList.remove('on')); });
  if (pics[1]) { at(t, () => { cut(pics[1], 'zslow'); flash(); }); t += 1300; }
  at(t, () => { black(); nm.classList.remove('on'); say(L2, 'md'); }); t += 1900;
  at(t, () => { hush(); flash(); drum(1); ti.innerHTML = `<b>${esc(o.title || '')}</b><i></i><small>${esc(o.year || '')}</small>`; ti.classList.add('on'); cut(pics[0], 'zslow'); el.querySelectorAll('.yp.on').forEach((p) => { p.style.filter = 'contrast(1.2) saturate(.5) brightness(.35)'; }); }); t += 2800;
  at(t, end);
  return end;
}
