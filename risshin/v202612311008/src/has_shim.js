// CSS の :has() を、クラスの付け外しに置き換える（10/24。iPhone の実機で、毎コマの札の書き換えのたびに :has() の照合が走り 4〜5ms 食っていた）。
//   読み込んだ決まり（index.html・screens.css・各戦が足す <style>）の「A:has(X)」を「A.hz-has-N」へ書き換え、
//   「A に当たる要素の中に X があるか」は、DOM が変わった時にだけここで調べてクラスを付け外しする。
//   見た目は前と同じ（同じ要素に同じ決まりが当たる）。毎コマの字の書き換えでは調べ直さない（調べるのは、決まりが名指しする id・クラス・属性・要素が動いた時だけ）。
//   これからの直しで :has() を書いても、ここが自動で置き換える（書く側は気にしなくてよい）。
const PREFIX = 'hz-has-';
const STAT = { rules: 0, sheets: 0, conv: 0, fail: 0, evals: 0, ms: 0 };
if (typeof window !== 'undefined') { window.__hasShim = STAT; window.__hasRules = () => list.map((r) => ({ anchor: r.anchor, inner: r.inner, cls: r.cls })); }
const rules = new Map();   // anchor + '\u0000' + inner → rule
const list = [];
const attrNames = new Set(['class', 'id', 'hidden']);
let observer = null, observing = '';

// 括弧・角括弧・引用符を飛ばして、i の開き括弧に対応する閉じ括弧の位置
function closeOf(s, i) {
  let d = 0, q = '';
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (q) { if (c === '\\') k++; else if (c === q) q = ''; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === '(' || c === '[') d++;
    else if (c === ')' || c === ']') { d--; if (d === 0) return k; }
  }
  return -1;
}
// 一番外の段のカンマで分ける
function splitTop(s) {
  const out = []; let d = 0, q = '', a = 0;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (q) { if (c === '\\') k++; else if (c === q) q = ''; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === '(' || c === '[') d++;
    else if (c === ')' || c === ']') d--;
    else if (c === ',' && d === 0) { out.push(s.slice(a, k)); a = k + 1; }
  }
  out.push(s.slice(a));
  return out.map((x) => x.trim()).filter(Boolean);
}
// :has の直前の複合の選び方（同じ要素を指す部分）の始まり
function anchorStart(s, i) {
  let d = 0;
  for (let k = i - 1; k >= 0; k--) {
    const c = s[k];
    if (c === ')' || c === ']') d++;
    else if (c === '(' || c === '[') {
      if (d > 0) { d--; continue; }
      // :not( や :is( の中の先頭の :has は、外の要素のこと（外へ出て続けて辿る）
      if (s.slice(k + 1, i).trim() === '') continue;
      return k + 1;
    } else if (d === 0 && (c === ' ' || c === '>' || c === '+' || c === '~' || c === ',' || c === '\n' || c === '\t')) return k + 1;
  }
  return 0;
}
// i より前で、まだ閉じていない一番内の開き括弧の位置（無ければ -1）
function openBefore(s, i) {
  let d = 0;
  for (let k = i - 1; k >= 0; k--) {
    const c = s[k];
    if (c === ')' || c === ']') d++;
    else if (c === '(' || c === '[') { if (d === 0) return c === '(' ? k : -1; d--; }
  }
  return -1;
}
// 複合の選び方から、要素を探すための軽い形（要素名・#id・.クラス・[属性]。:疑似は外す）
function liteOf(seg) {
  let out = '', d = 0;
  const m = /^[a-zA-Z][\w-]*|^\*/.exec(seg); if (m) out = m[0] === '*' ? '' : m[0];
  for (let k = m ? m[0].length : 0; k < seg.length; k++) {
    const c = seg[k];
    if (c === '(') { d++; continue; }
    if (c === ')') { d--; continue; }
    if (d !== 0) continue;
    if (c === '#' || c === '.') { const t = /^[#.][\w-]+/.exec(seg.slice(k)); if (t) { out += t[0]; k += t[0].length - 1; } }
    else if (c === '[') { const j = closeOf(seg, k); if (j > 0) { out += seg.slice(k, j + 1); k = j; } }
    else if (c === ':' && seg[k + 1] === ':') break;
  }
  return out || '*';
}
function tokens(sel, r) {
  for (const m of sel.matchAll(/#([\w-]+)/g)) r.ids.add(m[1]);
  for (const m of sel.matchAll(/\.([\w-]+)/g)) r.cls.add(m[1]);
  for (const m of sel.matchAll(/\[\s*([\w-]+)/g)) { r.attrs.add(m[1]); attrNames.add(m[1]); }
  for (const m of sel.matchAll(/(?:^|[\s>+~,(])([a-zA-Z][\w-]*)/g)) r.tags.add(m[1].toLowerCase());
  if (/:(empty|first|last|nth|only)/.test(sel)) r.struct = true;
}
function ruleOf(anchor, inner) {
  const key = anchor + '\u0000' + inner;
  let r = rules.get(key);
  if (r) return r;
  const parts = splitTop(inner).map((p) => {
    const c = p[0];
    if (c === '>') return { k: 1, s: ':scope ' + p };
    if (c === '+') return { k: 2, s: p.slice(1).trim() };
    if (c === '~') return { k: 3, s: p.slice(1).trim() };
    return { k: 0, s: p };
  });
  const id = /^#([\w-]+)$/.exec(anchor);
  r = { cls: PREFIX + list.length, anchor, inner, parts, id: id ? id[1] : null, on: new Set(), ids: new Set(), cls2: null, attrs: new Set(), tags: new Set(), struct: false, bad: false };
  r.cls2 = new Set(); const tk = { ids: r.ids, cls: r.cls2, attrs: r.attrs, tags: r.tags }; tokens(anchor + ' ' + inner, tk); r.struct = tk.struct || false;
  r.bare = F63HAS ? bareOf(anchor + ' ' + inner) : /(^|[\s>+~,(])\[/.test(anchor + ' ' + inner);   // 要素名・id・クラスの無い [属性] だけの選び方
  rules.set(key, r); list.push(r); STAT.rules++;
  indexRule(r);
  return r;
}
// 12/19 クラウド F63（重さ e09・?f63has=1 の時だけ・既定は切）：前の見分け（「( の直後の [」も素の [属性] と見る）は、
//   「#goal-sign:not([hidden])」の様に id の付いた要素の :not([hidden]) まで素の [hidden] と見て、頁のどこかで hidden が一つ変わるたびに
//   :not([hidden]) を持つ決まり（e09 で 57）を全部調べ直していた（毎コマ #goal-sign と敵の三角の札の hidden が変わる）。
//   ここでは [属性] の載る複合（:not( / :is( の中なら外の複合も順に）に、括弧の外の要素名・#id・.クラスが一つでもあるかを見る。
//   あればその id・クラス・要素名の引き（touchEl）で必ず印が付くので、素の引きに入れなくても調べ落とさない（付くクラスは前と同じ）。
const F63HAS = typeof location !== 'undefined' && !/[?&](f63has|k1820has)=0(&|$)/.test(location.search);   // 12/29 K1820：下の F63HASN と二つ揃えて皆の既定へ（片方だけでは残りが効きを隠していた。桶狭間 一コマ 1.03→0.21ms・docs/specs/k1820_1229.md）。?k1820has=0 で二つとも前
function keyedCompound(c) {
  if (/^[a-zA-Z]/.test(c)) return true;
  let d = 0;
  for (let k = 0; k < c.length; k++) {
    const ch = c[k];
    if (ch === '(' || ch === '[') d++;
    else if (ch === ')' || ch === ']') d--;
    else if (d === 0 && (ch === '#' || ch === '.') && /[\w-]/.test(c[k + 1] || '')) return true;
  }
  return false;
}
function bareAt(s, at) {
  let pos = at;
  for (let guard = 0; guard < 16; guard++) {
    let a = 0, d = 0;
    for (let i = pos - 1; i >= 0; i--) {
      const ch = s[i];
      if (ch === ')' || ch === ']') d++;
      else if (ch === '(' || ch === '[') { if (d) d--; else { a = i + 1; break; } }
      else if (!d && /[\s>+~,]/.test(ch)) { a = i + 1; break; }
    }
    let b = s.length; d = 0;
    for (let i = pos; i < s.length; i++) {
      const ch = s[i];
      if (ch === '(' || ch === '[') d++;
      else if (ch === ')' || ch === ']') { if (d) d--; else { b = i; break; } }
      else if (!d && /[\s>+~,]/.test(ch)) { b = i; break; }
    }
    if (keyedCompound(s.slice(a, b))) return false;
    const o = openBefore(s, a);
    if (o < 0) return true;
    pos = o;
  }
  return true;
}
function bareOf(s) {
  let q = '';
  for (let k = 0; k < s.length; k++) {
    const ch = s[k];
    if (q) { if (ch === '\\') k++; else if (ch === q) q = ''; continue; }
    if (ch === '"' || ch === "'") q = ch;
    else if (ch === '[' && bareAt(s, k)) return true;
  }
  return false;
}
// 確かめ用：全ての決まりを今の DOM で調べ直した時に、付いているクラスと違う決まりの数（0 なら調べ落とし無し）
if (typeof window !== 'undefined') window.__hasVerify = () => { let bad = 0; const names = [];
  for (const r of list) { if (r.bad) continue; let els; try { els = r.id ? [document.getElementById(r.id)].filter(Boolean) : [...document.querySelectorAll(r.anchor)]; } catch (e) { continue; }
    const now = new Set(els.filter((el) => test(el, r)));
    let diff = now.size !== r.on.size; if (!diff) for (const el of now) if (!r.on.has(el) || !el.classList.contains(r.cls)) { diff = true; break; }
    if (diff) { bad++; names.push(r.anchor + ' :has(' + r.inner + ')'); } }
  return { bad, names: names.slice(0, 8), bare: list.filter((r) => r.bare).length, rules: list.length }; };
function test(el, r) {
  for (const p of r.parts) {
    if (p.k === 0 || p.k === 1) { if (el.querySelector(p.s)) return true; }
    else if (p.k === 2) { const n = el.nextElementSibling; if (n && n.matches(p.s)) return true; }
    else for (let n = el.nextElementSibling; n; n = n.nextElementSibling) if (n.matches(p.s)) return true;
  }
  return false;
}
function evalRule(r) {
  if (r.bad) return;
  STAT.evals++;
  try {
    const els = r.id ? [document.getElementById(r.id)].filter(Boolean) : document.querySelectorAll(r.anchor);
    const now = new Set();
    for (const el of els) { if (test(el, r)) { now.add(el); if (!el.classList.contains(r.cls)) el.classList.add(r.cls); } }
    for (const el of r.on) if (!now.has(el)) el.classList.remove(r.cls);
    r.on = now;
  } catch (e) { r.bad = true; }
}
// 選び方の文字列の :has(...) を全てクラスへ（中の :has も）
function convert(sel) {
  let i = sel.indexOf(':has('), guard = 0;
  while (i >= 0 && guard++ < 64) {
    const j = closeOf(sel, i + 4);
    if (j < 0) return null;
    const inner = sel.slice(i + 5, j).trim();
    if (inner.includes(':has(')) return null;
    let a = anchorStart(sel, i);
    // 11/29 クラウド Sanae（重さ）：「body:is(:has(A),:has(B))」の二つ目から後の :has は、カンマの後ろが空なので「*」（頁の全ての要素）を調べていた。
    //   :is( / :where( / :not( の中の項は外の要素と同じ要素を指すので、外の複合（body）を的にする（当たる要素と見た目は前と同じ）。
    //   前は hidden が一つ変わるたびに、全430要素の中を querySelector で調べ、箕作で1コマに千三百回ほど呼んでいた
    if (!sel.slice(a, i).trim()) {
      const k = openBefore(sel, i), m = k > 0 ? /:(is|where|not|matches)$/.exec(sel.slice(0, k)) : null;
      if (m) a = anchorStart(sel, m.index);
    }
    const r = ruleOf(liteOf(sel.slice(a, i)), inner);
    sel = sel.slice(0, i) + '.' + r.cls + sel.slice(j + 1);
    i = sel.indexOf(':has(');
  }
  return sel;
}
const fresh = [];
function walk(rs) {
  for (const rule of rs) {
    const st = rule.selectorText;
    if (st && st.includes(':has(')) {
      const n0 = list.length, ns = convert(st);
      if (ns) { rule.selectorText = ns; }
      if (rule.selectorText.includes(':has(')) STAT.fail++; else STAT.conv++;
      for (let k = n0; k < list.length; k++) fresh.push(list[k]);
    }
    if (rule.cssRules && rule.cssRules.length) walk(rule.cssRules);
  }
}
const done = new WeakSet();
function processSheet(sheet) {
  if (!sheet || done.has(sheet)) return;
  let rs; try { rs = sheet.cssRules; } catch (e) { return; }
  done.add(sheet); STAT.sheets++;
  walk(rs);
}
function processAll() {
  for (const sh of document.styleSheets) processSheet(sh);
  for (const sh of document.adoptedStyleSheets || []) processSheet(sh);
}
function flushFresh() {
  if (!fresh.length) return;
  const rs = fresh.splice(0);
  for (const r of rs) evalRule(r);
  observe();
}
function observe() {
  const want = [...attrNames].sort().join(',');
  if (want === observing) return;
  if (observing) observer.disconnect();
  observing = want;
  observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: [...attrNames] });
}
const dirty = new Set();
// 決まりを id・クラス・要素名・[属性] ごとに引けるようにしておく（変わった要素ごとに全部の決まりを総当たりしない。
//   稲生の乱戦で札の書き換えのたびに総当たりし、四倍遅くで一コマ一ミリ秒ほど食っていた。10/27）。当たる決まりは前と同じ
const byId = new Map(), byCls = new Map(), byTag = new Map(), byBare = new Map();
function addTo(m, k, r) { let a = m.get(k); if (!a) m.set(k, a = []); a.push(r); }
function indexRule(r) {
  for (const x of r.ids) addTo(byId, x, r);
  for (const x of r.cls2) addTo(byCls, x, r);
  for (const x of r.tags) addTo(byTag, x, r);
  if (r.bare) for (const x of r.attrs) addTo(byBare, x, r);
}
// 12/26 クラウド F63（?f63hasn=1・既定は切・付くクラスは同じ・前の ?f63has〔[属性] の印付け〕とは別）：属性（hidden・class・id）が変わった時は、その要素 T と T の祖先だけが当たりの変わる候補
//   （中の決まりが「子孫に X があるか」だけの決まり＝兄弟の決まり〔+ ~〕を含まない物）。前は決まりごとに頁の全部を querySelectorAll で引き直していた
//   （e09 松川 30〜120 秒で一歩 0.22〜0.36ms・e09_ima_1226.md）。候補（T と祖先・T の属性で的に当たり外れする T の子孫）だけ調べて付け外しする。子の足し引き・兄弟の決まりは前のとおり全部を調べ直す。
//   全部を調べ直した時と同じかは window.__hasVerify()（下）で照らす
const F63HASN = typeof location !== 'undefined' && !/[?&](f63hasn|k1820has)=0(&|$)/.test(location.search);   // 12/29 K1820：既定へ
let CUR_T = null; const dirtyT = new Map();
const hasSib = (r) => r.sib ?? (r.sib = r.parts.some((p) => p.k >= 2) || /[+~]/.test(r.anchor.replace(/\[[^\]]*\]/g, '')));   // 12/29 K1820：的の側に兄弟の決まり（A ~ B:has(X)）がある物も全部を調べ直す（変わった A の兄弟の B は祖先でも子孫でもない）
function mark(r) { if (F63HASN && CUR_T && !hasSib(r)) { let t = dirtyT.get(r); if (!t) dirtyT.set(r, t = new Set()); t.add(CUR_T); } else dirty.add(r); }
function markAll(rs) { if (rs) for (let i = 0; i < rs.length; i++) mark(rs[i]); }
function evalNarrow(r, Ts) {
  if (r.bad) return;
  STAT.evalsN = (STAT.evalsN || 0) + 1;
  const cand = new Set(); for (const T of Ts) { for (let p = T; p && p.nodeType === 1; p = p.parentElement) cand.add(p); if (!r.id && T.firstElementChild) for (const d of T.querySelectorAll(r.anchor)) cand.add(d); }   // 祖先（中身が変わる）と、T の属性で的に当たり外れする子孫（例 #hud.mission-only #h-prog）
  try {
    for (const c of cand) {
      const on = (r.id ? c.id === r.id && c.isConnected : c.matches(r.anchor)) && test(c, r);
      if (on) { if (!r.on.has(c)) r.on.add(c); if (!c.classList.contains(r.cls)) c.classList.add(r.cls); }
      else if (r.on.has(c)) { r.on.delete(c); c.classList.remove(r.cls); }
    }
  } catch (e) { r.bad = true; }
}
// 変わった要素 el（属性 attr が old から変わった。attr が無ければ足し引きされた要素）に関わる決まりへ印を付ける
function touchEl(el, attr, old) {
  const id = el.id, cl = el.classList;
  if (id) markAll(byId.get(id));
  if (attr === 'id' && old) markAll(byId.get(old));
  if (cl) for (let i = 0; i < cl.length; i++) markAll(byCls.get(cl[i]));
  if (attr === 'class' && old) for (const c of old.split(/\s+/)) if (c) markAll(byCls.get(c));
  const tr = byTag.get(el.localName);
  if (tr) for (let i = 0; i < tr.length; i++) { const r = tr[i]; if (!attr || attr === 'class' || r.attrs.has(attr)) mark(r); }
  if (attr) markAll(byBare.get(attr));
}
function touchTree(n) {
  if (n.nodeType !== 1) return;
  if (n.localName === 'style' || n.localName === 'link') {
    if (n.sheet) processSheet(n.sheet);
    else if (n.localName === 'link') n.addEventListener('load', () => { processSheet(n.sheet); flushFresh(); }, { once: true });
  }
  touchEl(n, null, null);
  if (n.firstElementChild) for (const c of n.querySelectorAll('[id],[class],style,link')) {
    if (c.localName === 'style' || c.localName === 'link') { if (c.sheet) processSheet(c.sheet); }
    touchEl(c, null, null);
  }
}
function onMut(recs) {
  const t0 = performance.now();
  let structural = false;
  for (const m of recs) {
    if (m.type === 'attributes') {
      // 同じ値を書き直しただけ（hidden を毎コマ true に・同じ class を入れ直す）なら調べない。値が本当に変わった時は、
      //   その束のどれかの知らせの元の値が今の値と違うので、見落とさない（11/18 クラウド24：比叡山の iPhone の真似で一コマに百余りの書き直し）
      if (m.target.getAttribute(m.attributeName) === m.oldValue) continue;
      if (m.attributeName === 'class' && m.target.classList && onlyOurs(m.oldValue, m.target.className)) continue;
      CUR_T = m.target; try { touchEl(m.target, m.attributeName, m.oldValue); } finally { CUR_T = null; }
    } else {
      const t = m.target;
      // <style> の字を差し替えた時は、新しい決まりの束を書き換える
      if (t.localName === 'style') { processSheet(t.sheet); continue; }
      let el = false;
      for (const n of m.addedNodes) if (n.nodeType === 1) { el = true; touchTree(n); }
      for (const n of m.removedNodes) if (n.nodeType === 1) { el = true; touchTree(n); }
      if (el) structural = true;
    }
  }
  if (structural) for (const r of list) if (r.struct) dirty.add(r);
  for (const r of fresh.splice(0)) dirty.add(r);
  if (dirtyT.size) { for (const [r, Ts] of dirtyT) if (!dirty.has(r)) evalNarrow(r, Ts); dirtyT.clear(); if (!dirty.size) { observer.takeRecords(); observe(); } }   // 12/26 F63 ?f63hasn：候補だけ
  if (dirty.size) {
    for (const r of dirty) evalRule(r);
    dirty.clear();
    observer.takeRecords();   // 自分で付け外ししたクラスの知らせは捨てる
    observe();
  }
  STAT.ms += performance.now() - t0;
}
// クラスの変わりが、ここで付け外しする印だけなら調べ直さない
function onlyOurs(a, b) {
  if (a == null) return false;
  const strip = (s) => s.split(/\s+/).filter((c) => c && !c.startsWith(PREFIX)).join(' ');
  return strip(a) === strip(b);
}
export function startHasShim() {
  if (observer || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  if (/[?&]hasshim=0/.test(location.search)) return;
  observer = new MutationObserver(onMut);
  processAll();
  for (const r of list) evalRule(r);
  fresh.length = 0;
  observe();
}
startHasShim();
