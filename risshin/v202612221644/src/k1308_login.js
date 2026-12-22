// K1308（kaito 12/22「ログイン毎日連続でしたら武器がもらえるとか武器のレベルアップとかがあるとログイン率が上がる」）
//   ホームを開いたその日の一度目に「毎日の陣触れ」の札。続けて来た日数（七日で一巡）で、銭・槍の鍛え（+1〜+10）・新しい武器を渡す。
//   一日空くと一日目から。七日目は大物の槍（巡るたびに大身槍→十文字槍→長柄槍）。
//   鍛え：G.forge[品の id] = 段。突きの威力が一段 4% 増す（player_hurt.js の spearDmg）。課金で買う物にはしない。
//   日の覚えは端末（localStorage）、渡した品と鍛えは筋書きの保存（G.owned・G.forge・G.kan）。練習・試し・bot では出さない。?k1308=0 で前
import { ITEMS, save } from './state.js';
import { itemShot } from './item_shots.js';
import { sfx } from './audio.js';
import { K1309, shareGame, shareReward, sharedToday, refGift } from './k1309_share.js';

import { K1308, FORGE_MAX, FORGE_STEP, forgeOf } from './k1308_forge.js';
const KEY = 'risshin_login_v1';
const SHOT = { spear0: 'spear:su', spear1: 'spear:su', spear2: 'spear:omi', spear3: 'spear:naga', spear4: 'spear:jumonji', spear5: 'spear:short', katana: 'sword', yumi: 'bow', teppo: 'gun:nami' };
const BIG = ['spear2', 'spear4', 'spear3'];
// 七日の品（d＝その巡りの何日目 0〜6・c＝何巡目）
export function rewardOf(d, c) {
  return [
    { kan: 0.3 },
    { forge: 1 },
    { item: 'spear1', forge: 1 },
    { kan: 0.6 },
    { forge: 1 },
    { item: 'katana', kan: 0.8 },
    { item: BIG[c % BIG.length], forge: 2 },
  ][d];
}
const today = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const dayNum = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 覚えられない端末 */ } }
// 今日の札の中身（もう受け取っていれば null）
export function loginToday(now = new Date()) {
  const o = read(), t = today(now);
  if (o.last === t) return null;
  const gap = o.last ? dayNum(t) - dayNum(o.last) : 99;
  const streak = gap === 1 ? (o.streak || 0) + 1 : 1;
  return { t, streak, total: (o.total || 0) + 1, d: (streak - 1) % 7, c: Math.floor((streak - 1) / 7), broke: !!o.last && gap > 1 && (o.streak || 0) > 1 };
}
// 受け取る（G に入れて保存）。渡した物の字の並びを返す
export function loginClaim(G, L) {
  const r = rewardOf(L.d, L.c), got = [];
  if (r.item && ITEMS[r.item]) {
    if (!G.owned.includes(r.item)) { G.owned.push(r.item); got.push(ITEMS[r.item].name); if (ITEMS[r.item].slot === 'weapon' && (ITEMS[r.item].mult || 0) > (ITEMS[G.equip.weapon]?.mult || 0)) G.equip.weapon = r.item; }
    else if (!r.kan && !r.forge) r.forge = 1;   // 持っている品は鍛えに替える
  }
  if (r.forge) { G.forge = G.forge || {}; const id = G.equip.weapon; const b = G.forge[id] | 0; G.forge[id] = Math.min(FORGE_MAX, b + r.forge); if (G.forge[id] > b) got.push(`${ITEMS[id]?.name || '槍'}を鍛える +${G.forge[id]}`); else r.kan = (r.kan || 0) + 0.5; }
  if (r.kan) { G.kan = (G.kan || 0) + r.kan; got.push(`銭 ${Math.round(r.kan * 1000).toLocaleString('ja-JP')}`); }
  write({ last: L.t, streak: L.streak, total: L.total });
  try { save(G); } catch (e) { /* 保存できなくても続ける */ }
  // K1325（テストプレイ：受け取った後もホームの右上が「銭 0」のまま）：受け取ったらホームの銭の数を書き直す。?k1325=0 で前
  if (typeof document !== 'undefined' && !/[?&]k1325=0/.test(location.search)) { const e = document.getElementById('hub-zeni'); if (e) e.textContent = Math.round((G.kan || 0) * 1000).toLocaleString(); }
  return got;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `<style id="k1308-css">
.k1308{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:#000a;font:15px/1.45 "Noto Serif JP","Hiragino Mincho ProN",serif;color:#2a1d10}
.k1308 .bd{width:min(760px,94vw);max-height:94vh;overflow:auto;background:linear-gradient(#f6ecd2,#e9d9b2);border:2px solid #b08d4a;border-radius:6px;box-shadow:0 10px 40px #000a;padding:14px 16px 16px;position:relative}
.k1308 h2{margin:0 0 2px;text-align:center;font-size:24px;letter-spacing:.2em;color:#3a2410}
.k1308 .sub{text-align:center;font-size:14px;color:#6b4a22;margin-bottom:10px}.k1308 .sub b{color:#a3241a;font-size:17px}
.k1308 .row{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.k1308 .dy{position:relative;border:1px solid #b9995a;border-radius:4px;background:linear-gradient(#5b7fb0,#2f4f80);color:#fff;text-align:center;padding:4px 2px 6px;min-height:104px;display:flex;flex-direction:column;align-items:center;gap:2px}
.k1308 .dy .n{font-size:12px;opacity:.9}.k1308 .dy .ic{width:100%;height:56px;display:grid;place-items:center;font-size:26px;font-weight:700;color:#f6e3a0;text-shadow:0 1px 3px #000}
.k1308 .dy .ic img{max-width:100%;max-height:56px;filter:drop-shadow(0 2px 3px #000)}
.k1308 .dy .t{font-size:12px;line-height:1.25}
.k1308 .dy.done{filter:grayscale(.7) brightness(.8)}.k1308 .dy.done::after{content:"✓";position:absolute;top:2px;right:5px;color:#ffe28a;font-size:18px}
.k1308 .dy.now{outline:3px solid #ffcf4a;box-shadow:0 0 14px #ffcf4a;background:linear-gradient(#b8432f,#7a1f14)}
.k1308 .dy.big{background:linear-gradient(#7a5a20,#3e2a0c)}.k1308 .dy.big.now{background:linear-gradient(#c9a23a,#7a5410)}
.k1308 .go{display:block;margin:14px auto 0;min-height:52px;min-width:220px;border-radius:4px;border:1px solid #e8c77a;background:#8a1f17;color:#fff;font:inherit;font-size:18px;font-weight:700;cursor:pointer}
.k1308 .sh{display:block;margin:8px auto 0;min-height:46px;min-width:220px;border-radius:4px;border:1px solid #8a6a32;background:#f3e3bb;color:#3a2410;font:inherit;font-size:15px;cursor:pointer}.k1308 .sh:disabled{opacity:.55;cursor:default}
.k1308 .got{text-align:center;margin-top:10px;font-size:16px;color:#7a1f14;font-weight:700;min-height:1.4em}
.k1308 .fg{text-align:center;font-size:13px;color:#6b4a22;margin-top:6px}
@media (max-height:430px){.k1308 .dy{min-height:84px}.k1308 .dy .ic{height:40px}.k1308 .dy .ic img{max-height:40px}.k1308 h2{font-size:20px}.k1308 .go{min-height:46px;margin-top:8px}}
</style>`;
function tileOf(d, c) {
  const r = rewardOf(d, c), it = r.item && ITEMS[r.item];
  const t = [it ? it.name : '', r.forge ? `鍛え +${r.forge}` : '', !it && r.kan ? `銭 ${Math.round(r.kan * 1000)}` : ''].filter(Boolean).join('<br>');
  const ic = it ? `<span data-shot="${SHOT[r.item] || ''}">槍</span>` : r.forge ? '鍛' : '銭';
  return { t, ic, big: d === 6 };
}
// ホームが開いた時に呼ぶ。今日の札が無ければ何もしない
export function loginIfReady(G, onDone) {
  if (!K1308 || !G || G.practice || G.lord || G.trialStep != null || /[?&](bot|autoplay|norender)/.test(location.search)) return false;
  const L = loginToday(); if (!L) return false;
  if (document.querySelector('.k1308')) return true;
  if (!document.getElementById('k1308-css')) document.head.insertAdjacentHTML('beforeend', CSS);
  const el = document.createElement('div'); el.className = 'k1308'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '毎日の陣触れ');
  const tiles = [...Array(7).keys()].map((d) => { const x = tileOf(d, L.c); return `<div class="dy${d < L.d ? ' done' : ''}${d === L.d ? ' now' : ''}${x.big ? ' big' : ''}"><span class="n">${d + 1}日目</span><span class="ic">${x.ic}</span><span class="t">${x.t}</span></div>`; }).join('');
  const fg = forgeOf(G);
  el.innerHTML = `<div class="bd"><h2>毎日の陣触れ</h2><div class="sub">続けて <b>${L.streak}</b> 日${L.broke ? '（一日空いたので一日目から）' : ''}・七日目は大物の槍</div><div class="row">${tiles}</div>
    <div class="fg">いまの槍：${esc(ITEMS[G.equip.weapon]?.name || '')}${fg ? ` +${fg}（突き ${Math.round(fg * FORGE_STEP * 100)}% 増し）` : ''}</div><div class="got"></div><button type="button" class="go">受け取る</button>${K1309 ? `<button type="button" class="sh"${sharedToday() ? ' disabled' : ''}>${sharedToday() ? '今日は広めた' : '友に広める（銭 500・一日一度）'}</button>` : ''}</div>`;
  document.body.appendChild(el);
  el.querySelectorAll('[data-shot]').forEach((sp) => { const k = sp.dataset.shot; if (k) itemShot(k).then((u) => { if (u && sp.isConnected) sp.innerHTML = `<img src="${u}" alt="">`; }).catch(() => {}); });
  const go = el.querySelector('.go');
  const sh = el.querySelector('.sh');
  if (sh) sh.onclick = async () => { const r = await shareGame(); if (!r) return; const g = shareReward(G); el.querySelector('.got').textContent = g ? `広めてくれた礼に ${g}` : '写しました'; sh.disabled = true; sh.textContent = '今日は広めた'; };
  go.onclick = () => {
    if (go.dataset.done) { el.remove(); onDone?.(); return; }
    const got = loginClaim(G, L); sfx('ui');
    const rg = refGift(G); if (rg) got.push(rg + '（友の便りの贈り物）');
    el.querySelector('.got').textContent = got.join('・') + ' を受け取った';
    el.querySelector('.dy.now')?.classList.replace('now', 'done');
    const f2 = forgeOf(G); el.querySelector('.fg').textContent = `いまの槍：${ITEMS[G.equip.weapon]?.name || ''}${f2 ? ` +${f2}（突き ${Math.round(f2 * FORGE_STEP * 100)}% 増し）` : ''}`;
    go.textContent = '閉じる'; go.dataset.done = '1';
  };
  return true;
}
