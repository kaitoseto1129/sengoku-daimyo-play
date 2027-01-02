// K1514（kaito 12/25「全部の戦いこの上のゲージの感じにしてほしい」・写真 docs/kaito_refs_all/k1514_ue_gauge_1225.webp）：
//   諸大名戦（online/match_hud.js）の上のゲージを全戦の共通の部品にする。自軍（青）と敵軍（赤）の一本の棒を真ん中で区切り、
//   左右それぞれ初めの人数を満ちとして、減った分は外側から空く。下に本陣の駒五つずつ・境の赤い菱・「戦況 拮抗」（手本は画面の幅の約31%・太さ約1.9%）。諸大名戦は match_hud・kachimake が出す。
//   古い両軍の数の帯（#armybar）と細い棒（#tugbar）はこの部品に置き換える。字の書き換えは値が変わった時だけ。?try=1 の陰・?k1514=0 で前
import { isEn, tr } from './i18n.js';
import { goalNoun } from './goals5.js';
import { onBattleExit } from './f63_leak.js';

const TANA = !/[?&]k1756tana=0(&|$)/.test(globalThis.location?.search || '');
export const K1514 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1514');

// 12/28（「これいらない」・戦の上に並ぶ三枚の札）：勝ちの小札は出さない。帯・本陣の駒・戦況は残す。?k1514c=1 で前
const CARDS = /[?&]k1514c=1(&|$)/.test(globalThis.location?.search || '');

const CSS = `
#k1514{position:absolute;left:50%;top:calc(6px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:33vw;z-index:7;pointer-events:none;font:700 clamp(15px,1.25vw,20px)/1 "Noto Serif JP","Hiragino Mincho ProN",serif;color:#fff8e6;text-shadow:0 0 3px #000,0 1px 2px #000;font-variant-numeric:tabular-nums}
#k1514[hidden]{display:none}
#k1514 .c{display:flex;justify-content:center;align-items:stretch;gap:6px;margin-top:6px}
#k1514 .c[hidden]{display:none}
#k1514 .c div{flex:0 1 9.5em;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:3px 3px 4px;border:1.5px solid #c9a85a;border-radius:6px;background:#17120ce0;font-size:clamp(12px,.95vw,15px);line-height:1.15;text-align:center}
#k1514 .c div[hidden]{display:none}
#k1514 .c svg{width:1.15em;height:1.15em;flex:none;fill:none;stroke:#f0d68c;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
#k1514 .c b{font-weight:700;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
#k1514 .c div.ok{background:#d9b552;border-color:#fff3ba;color:#1d1507;text-shadow:none}
#k1514 .c div.ok svg{stroke:#1d1507}
#k1514 .t{position:relative;display:flex;height:clamp(30px,2.1vw,40px);border-radius:99px;overflow:hidden;background:#14120fe0;border:2px solid #c9a85a}
#k1514 .h{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:center;white-space:nowrap}
#k1514 .h i{position:absolute;top:0;bottom:0;width:100%;transition:width .5s}
#k1514 .h.a i{right:0;background:#3a78c8}
#k1514 .h.f i{left:0;background:#c0392b}
#k1514 .h span{position:relative;width:100%;padding:0 12px}
#k1514 .h.f span{text-align:right}
#k1514 .m{position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1.5px;background:#fff8e6}
#k1514 .r{position:relative;display:flex;justify-content:space-between;align-items:center;margin-top:5px;font-size:clamp(12px,.95vw,15px)}
#k1514 .p{display:flex;align-items:center;gap:2px;white-space:nowrap}
#k1514 .p em{font-style:normal;margin:0 2px}
#k1514 .p u{width:clamp(7px,.7vw,11px);height:clamp(8px,.6vw,10px);border-radius:2px;border:1px solid #fff6;background:#0008}
#k1514 .p.a u.on{background:#5aa6ff}
#k1514 .p.f u.on{background:#e0443a}
#k1514 .d{white-space:nowrap}
#k1514 .d::after{content:"";display:inline-block;width:9px;height:9px;margin-left:6px;border-radius:50%;background:#e0261a;box-shadow:0 0 6px 2px #e0261a99}
@media (max-width:1100px){#k1514 .d{position:absolute;left:50%;top:100%;margin-top:2px;transform:translateX(-50%)}#k1514 .c{margin-top:20px}}
#k1514.still .h i{transition:none}
#k1514 .h.up span::after{content:"▲";color:#ffd35a;margin-left:4px;font-size:.7em}
#hud.photo #k1514,#hud.ending #k1514,#hud.honno-quiet #k1514,#hud:has(#bigmap:not([hidden])) #k1514,#hud.bigmap-open #k1514,body:has(#intro:not([hidden]) > .card) #k1514,body:has(#pause:not([hidden])) #k1514,body:has(#screen:not([hidden])) #k1514,body:has(#cine.on) #k1514{display:none}
@media (prefers-reduced-motion:reduce){#k1514 .h i{transition:none}}
`;
const UP = !/[?&]k1756p=0(&|$)/.test(globalThis.location?.search || '');
let up = {};
let el = null, ai, fi, at, ft, dt, pa, pf, cb, cards, goalsOf = null, cardKey = '', cardsAt = -1e9, key = '', mood = '', hid = null, placedAt = -1e9, placed = '', ro = null, seen = null;

// 勝ちの小札（kaito 12/25 23:30）：その戦の任務の表（goals5）の締めの三つ。絵は字の中身で選び、済んだ札は金色。表は読むだけ（書き換えない）
const ICON = {
  castle: 'M4 21h16M6 21v-7h12v7M3 14h18M6 14l1-4h10l1 4M5 10h14M8 10l1-4h6l1 4M12 3v3',
  kill: 'M5 5l14 14M19 5L5 19', hold: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', go: 'M6 21V4M6 4h12l-3 4 3 4H6',
};
function card(g) {
  const t = String(g.text || ''), n = g.name || g.noun || goalNoun(t);
  const [icon, verb] = /討/.test(t) || g.kind === 'boss' ? ['kill', 'を討つ'] : /落と/.test(t) ? ['castle', 'を落とす'] : /破/.test(t) ? ['castle', 'を破る']
    : /攻め|入れ|押し入/.test(t) ? ['castle', 'へ攻め入る'] : /守|防|支え|受け|止め/.test(t) ? ['hold', 'を守る'] : /退|引き/.test(t) ? ['go', 'へ退く'] : ['go', ''];
  const last = t.split('、').pop();
  // 相手や場所の名が取れない任務は、字の終わりの句をそのまま（二行まで）
  if (isEn()) return [icon, tr(n || last)];
  const fits = n && (verb === '' || last.includes(n)) && !(verb === 'を守る' && /止め|防/.test(last));
  return [icon, fits ? n + verb : last];
}
function cardsTick(rt) {
  const now = performance.now();
  if (now - cardsAt < 500) return;
  cardsAt = now;
  const G = rt?._g5;
  if (!G?.goals?.length) { if (!cb.hidden) { cb.hidden = true; goalsOf = null; } return; }
  if (goalsOf !== G.goals) {
    goalsOf = G.goals; cardKey = '';
    const idx = G.goals.map((g, i) => i).filter((i) => ['stage', 'main', 'boss'].includes(G.goals[i].kind) && !String(G.goals[i].text).startsWith('〔流れ〕')).slice(-3);   // 〔流れ〕は戦の成り行きで勝ちの条件でない
    cards.forEach((c, j) => {
      const i = idx[j]; c.hidden = i == null; c._i = i;
      if (i == null) return;
      const [icon, label] = card(G.goals[i]); c.firstChild.firstChild.setAttribute('d', ICON[icon]); c.lastChild.textContent = label;
    });
    cb.hidden = !idx.length;
  }
  let k = '';
  for (const c of cards) k += !c.hidden && G.done[c._i] ? '1' : '0';
  if (k === cardKey) return;
  cardKey = k;
  cards.forEach((c, j) => { const ok = k[j] === '1'; c.classList.toggle('ok', ok); c.setAttribute('aria-label', `${c.lastChild.textContent}${ok ? (isEn() ? ' done' : ' 済') : ''}`); });
}

// 上の段の左の釦と、右の任務の札・地図の間へ収める（携帯の横では画面の真ん中のままだと札の字に掛かった）。一秒に一度だけ測る
const SIDE = 'button,#h-prog,#jk-map,#minimap,#objectives,#hud [id$="-goals"]';
function place() {
  const now = performance.now();
  if (now - placedAt < 1000) return;
  placedAt = now;
  // 12/29 K1756（文句表 45 戦「右上の札が重なる」・天王寺 46 秒 874×402）：帯より下に浮く丸い釦（⦿ など・上端 62px）まで左の相手に数え、
  //   帯が右へ押されて任務の札に 65px 掛かっていた。高さの重なる物だけを相手にし、間が狭い時は帯を縮めて札に掛けない。?k1756tana=0 で前
  const W = innerWidth, q0 = el.getBoundingClientRect(), bottom = TANA && q0.height ? q0.bottom + 4 : 130;
  let l = 0, r = W;
  for (const e of document.querySelectorAll(SIDE)) {
    const q = e.getBoundingClientRect();
    if (!q.width || q.width > W / 2 || q.top >= bottom || getComputedStyle(e).visibility === 'hidden') continue;
    if (q.left + q.width / 2 < W / 2) l = Math.max(l, q.right); else r = Math.min(r, q.left);
  }
  // 任務の札の幅が替わった時は次の一秒を待たずに置き直す（真田丸・道明寺・山中で札が伸びた直後の一瞬だけ棒に掛かっていた）
  if (TANA && typeof ResizeObserver !== 'undefined') { const hp = document.getElementById('h-prog'); if (hp && hp !== seen) { seen = hp; ro?.disconnect(); ro = new ResizeObserver(() => { if (el && !el.hidden) { placedAt = -1e9; place(); } }); ro.observe(hp); } }
  const w = Math.round(Math.max(TANA ? 170 : 240, Math.min(W / 3, r - l - 16)));
  const x = Math.round(Math.max(l + 8 + w / 2, Math.min(W / 2, r - 8 - w / 2)));
  // 12/28：携帯の横では親の枠（#hud）が端の切り欠きの分だけ右へ寄る（844×390 で 75px）。画面の座標のまま置くと、その分だけ任務の札に被った
  const ox = Math.round(el.offsetParent?.getBoundingClientRect().left || 0);
  const k = `${x}|${w}|${ox}`;
  if (k === placed) return;
  placed = k; el.style.left = x - ox + 'px'; el.style.width = w + 'px';
}

function ensure(root) {
  if (el && el.isConnected) return;
  if (!document.getElementById('k1514-css')) { const s = document.createElement('style'); s.id = 'k1514-css'; s.textContent = CSS; document.head.appendChild(s); }
  el = document.createElement('div'); el.id = 'k1514'; el.setAttribute('role', 'group'); el.hidden = true;
  el.innerHTML = '<div class="t"><div class="h a"><i></i><span></span></div><div class="h f"><i></i><span></span></div><b class="m"></b></div><div class="r"><span class="p a"><em></em></span><span class="d"></span><span class="p f"><em></em></span></div><div class="c" hidden><div hidden></div><div hidden></div><div hidden></div></div>';
  const t = el.firstChild; ai = t.children[0].children[0]; at = t.children[0].children[1]; fi = t.children[1].children[0]; ft = t.children[1].children[1];
  const row = el.children[1]; dt = row.children[1];
  cb = el.children[2]; cards = [...cb.children]; for (const c of cards) c.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><b></b>'; goalsOf = null; cardKey = ''; cardsAt = -1e9;
  const pips = (box, label, first) => { const e = box.firstChild; e.textContent = label; const a = []; for (let i = 0; i < 5; i++) { const u = document.createElement('u'); a.push(u); if (first) box.appendChild(u); else box.insertBefore(u, e); } return a; };
  const en = isEn();
  // 本陣の駒は五つ。敵の側は内側から外へ並べる（手本と同じ左右対称）
  pa = pips(row.children[0], en ? 'HQ' : '本陣', true); pf = pips(row.children[2], en ? 'Foe HQ' : '敵本陣', false).reverse();
  key = ''; mood = ''; placed = ''; placedAt = -1e9;
  (root || document.body).appendChild(el);
}

// 出さない時（数の無い戦・戦の無い段）。古い帯は元の通りに戻す
// K1860：戦を出る時に消す（次の戦を描くまで、町や出陣の画面に前の両軍の帯が残っていた）
onBattleExit(() => k1514Off());
export function k1514Off() {
  if (el) el.hidden = true;
  if (hid) { hid.style.removeProperty('display'); hid = null; }
}

// hud_army.updateArmy から。ab＝古い帯、ra・rb＝残りの割合（0〜1）、a・b＝残りの人数
export function k1514Show(root, ab, a, b, ra, rb, still, rt) {
  ensure(root);
  // 帯はいろいろな戦の決まりが !important で出すので、要素に直に書いて隠す
  if (hid !== ab || ab.style.display !== 'none') { ab.style.setProperty('display', 'none', 'important'); hid = ab; }
  el.hidden = false;
  place();
  if (CARDS) cardsTick(rt);
  const na = Math.max(0, Math.round(a)), nb = Math.max(0, Math.round(b));
  // 12/30 K1756-43（文句「援軍で増えた訳が見えない」）：始まりの後に 3% か 20 人より増えた側へ、増えた印の▲を四秒だけ（字は足さない）。?k1756p=0 で前
  if (UP) {
    if (up.rt !== rt) up = { rt, a: na, b: nb, ta: -9, tb: -9 };
    const t = rt?.t || 0;
    if (t > 20) { if (na - up.a > Math.max(20, up.a * .03)) up.ta = t; if (nb - up.b > Math.max(20, up.b * .03)) up.tb = t; }
    up.a = na; up.b = nb;
    ai.parentNode.classList.toggle('up', t - up.ta < 4); fi.parentNode.classList.toggle('up', t - up.tb < 4);
  }
  const k = `${na}|${nb}|${ra.toFixed(3)}|${rb.toFixed(3)}`;
  if (k === key) return;
  key = k;
  el.classList.toggle('still', !!still);
  ai.style.width = (ra * 100).toFixed(1) + '%'; fi.style.width = (rb * 100).toFixed(1) + '%';
  const en = isEn();
  at.textContent = `${en ? 'You' : '自軍'} ${na}`; ft.textContent = `${en ? 'Foe' : '敵軍'} ${nb}`;
  // 本陣の駒：本陣の守りの値を持たない戦なので、その軍の残りの割合を五つに分けて灯す
  const qa = Math.ceil(ra * 5 - 0.001), qf = Math.ceil(rb * 5 - 0.001);
  for (let i = 0; i < 5; i++) { pa[i].classList.toggle('on', i < qa); pf[i].classList.toggle('on', i < qf); }
  // 戦況：残りの割合の比（諸大名戦と同じしきい）
  const r = ra / Math.max(0.05, rb), m = r > 1.25 ? 'up' : r < 0.8 ? 'down' : 'even';
  if (m !== mood) { mood = m; dt.textContent = en ? `Battle ${{ up: 'Ahead', down: 'Behind', even: 'Even' }[m]}` : `戦況 ${{ up: '自軍優勢', down: '自軍劣勢', even: '拮抗' }[m]}`; }
}
