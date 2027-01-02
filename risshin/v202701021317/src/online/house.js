// オンライン（K580・K585）の家と手持ち（k365-cloud-48。docs/online_plan_1121.md の受け持ち：online/house.js・online/home_ui.js）。
// ここは表と保存と、画面の共通の部品（家紋・顔・兵種の型の絵・札の地・CSS）。画面は home_ui.js（ホーム・家を選ぶ・手持ちの一覧）と hensei_ui.js（編成・cloud-24 の物）。
// 紙：docs/online_final_1120.md の 3〜26・119〜120。
// 字は少なく、絵で分からせる：家は家紋の大きな札、武将は顔、レアは色と縁の形、コストは升の数の棒、兵種の型は小さな絵。
// 手持ちと軍団はこの端末に置く（state.js の保存には触らない）。サーバーの所有の管理が来たら load/save を差し替える。
// 武将の表は bushou_online.js（27）が元。どの家も初めの4人でコスト上限65に収まるようにした。
import { K1916O } from './k1916_ol.js';
import { drawMon } from '../textures.js';

import { BUSHOU_ONLINE, COST, MERGED_ID, MERGED_NAME } from './bushou_online.js';
import { newBank, grant } from './busho_bank.js';
import { isEn, tr, addEn } from '../i18n.js';
import { kinFix } from '../continue_koban.js';   // 小判の壊れた値の読み方（一か所）
import * as BOX from './box_sync.js';
// 英語の時だけ、模擬合戦で出る共通の札の英訳を足す（online/i18n_match48.js）
if (isEn()) import('./i18n_match48.js').then((m) => addEn(m.default)).catch(() => {});

export const COST_CAP = 65;
// レアの色（字だけに頼らず色と縁で見分ける）。コストは 27 の表（bushou_online.js の COST）の一つだけ
const RC = { N: '#8c8a84', R: '#4f7fb8', SR: '#d1624c', SSR: '#d9b45a' };
export const RARITY = Object.fromEntries(Object.keys(COST).map((r) => [r, { cost: COST[r], color: RC[r] }]));
// 兵種の型（紙の 70：標準・槍重視・鉄砲重視・騎馬重視・守備重視）。名は読み上げ用、画面は絵だけ。
export const KATA = [
  { id: 'std', name: '標準' }, { id: 'yari', name: '槍重視' }, { id: 'teppo', name: '鉄砲重視' },
  { id: 'kiba', name: '騎馬重視' }, { id: 'shubi', name: '守備重視' },
];
// 役（総大将・左翼・右翼・後詰）。総大将に本陣の印。
export const ROLES = [{ id: 'taisho', name: '総大将' }, { id: 'left', name: '左翼' }, { id: 'right', name: '右翼' }, { id: 'reserve', name: '後詰' }];

// 武将：27 の表（bushou_online.js・一つだけの元）から読む。start＝家を選ぶと無料の初めの4人。id は登用（27）と手持ちの帳（33）が使う。
//   得意の兵種の型は表に fav があればそれ、無ければこの係の小さな表（どちらにも無い人は標準）
const FAV = {
  織田信長: 'teppo', 柴田勝家: 'yari', 前田利家: 'yari', 木下藤吉郎: 'std', 滝川一益: 'teppo', 丹羽長秀: 'shubi', 明智光秀: 'teppo',
  武田信玄: 'kiba', 山県昌景: 'kiba', 馬場信春: 'shubi', 内藤昌豊: 'yari', 武田勝頼: 'kiba',
  上杉謙信: 'kiba', 柿崎景家: 'kiba', 斎藤朝信: 'yari', 甘粕景持: 'shubi', 直江兼続: 'shubi',
  徳川家康: 'shubi', 本多忠勝: 'yari', 榊原康政: 'yari', 酒井忠次: 'teppo', 井伊直政: 'kiba',
  毛利元就: 'std', 吉川元春: 'yari', 小早川隆景: 'shubi', 毛利隆元: 'std',
  島津義久: 'std', 島津家久: 'teppo', 島津義弘: 'yari', 島津歳久: 'teppo',
  真田信繁: 'teppo', 黒田官兵衛: 'shubi', 伊達政宗: 'kiba', 長宗我部信親: 'yari', 豊臣秀吉: 'std',
};
export const ROSTER = BUSHOU_ONLINE.map((b) => ({ id: b.id, name: b.name, house: b.house, rare: b.rank, start: !!b.start, fav: b.fav || FAV[b.name] || 'std' }));
export const HOUSES = [
  { id: 'oda', name: '織田家', mon: 'oda', color: '#cdac50' },
  { id: 'takeda', name: '武田家', mon: 'takeda', color: '#b72f21' },
  { id: 'uesugi', name: '上杉家', mon: 'uesugi', color: '#e8e2d2' },
  { id: 'tokugawa', name: '徳川家', mon: 'tokugawa', color: '#3a3a38' },
  { id: 'mori', name: '毛利家', mon: 'mori', color: '#3a3834' },
  { id: 'shimazu', name: '島津家', mon: 'shimazu', color: '#5e5a4e' },
];
export const bushoOf = (name) => ROSTER.find((b) => b.name === name) || null;
export const costOf = (name) => RARITY[bushoOf(name)?.rare]?.cost || 0;
export const armyCost = (army) => army.reduce((s, n) => s + (n ? costOf(n) : 0), 0);
export const startersOf = (house) => ROSTER.filter((b) => b.house === house && b.start).map((b) => b.name);

// ---- この端末の手持ち（state.js の保存とは別の鍵） ----
const KEY = 'risshin_online_v1';
// 一つの箱（index.js の決め②）：o = { house, owned:[名], army:[4], kata:{名:型}, bank（33 の手持ちの帳）, toyo（27 の登用の数） }。
//   登用・交換所は bank に足す。owned（名の並び）は bank から作り直す（二つがずれないように）
const byId = (id) => ROSTER.find((b) => b.id === id);
function addOwned(o, name) {
  const b = bushoOf(name); if (!b) return;
  o.bank = o.bank || newBank();
  if (!o.bank.owned[b.id]) grant(o.bank, { id: b.id, rarity: b.rare });
  if (!o.owned.includes(name)) o.owned.push(name);
  if (!o.kata[name]) o.kata[name] = b.fav;
}
// K642（11/23）：同じ人の二行を一人にまとめた（MERGED_NAME・MERGED_ID）。保存の中の名と id を残る方へ寄せる（重なれば一人に）
function mergeSame(o) {
  const nm = (x) => MERGED_NAME[x] || x, uniq = (a) => [...new Set(a.map(nm))];
  if (Array.isArray(o.owned)) o.owned = uniq(o.owned);
  if (Array.isArray(o.army)) o.army = o.army.map((x) => (typeof x === 'string' ? nm(x) : x)).filter((x, i, a) => x == null || typeof x !== 'string' || a.indexOf(x) === i);
  if (o.kata) for (const [a, b] of Object.entries(MERGED_NAME)) if (a in o.kata) { if (!(b in o.kata)) o.kata[b] = o.kata[a]; delete o.kata[a]; }
  for (const box of [o.bank?.owned, o.toyo?.owned]) if (box) for (const [a, b] of Object.entries(MERGED_ID)) if (a in box) { box[b] = Math.max(box[b] || 0, box[a] || 0) || box[a]; delete box[a]; }
  return o;
}
export function syncOwned(o) {
  if (!o) return o;
  o.owned = o.owned || []; o.kata = o.kata || {};
  mergeSame(o);
  kinFix(o.toyo);
  if (!o.bank) { o.bank = newBank(); for (const n of o.owned.slice()) addOwned(o, n); }
  for (const id of Object.keys(o.bank.owned)) { const b = byId(id); if (b && o.bank.owned[id] > 0) { if (!o.owned.includes(b.name)) o.owned.push(b.name); if (!o.kata[b.name]) o.kata[b.name] = b.fav; } }
  return o;
}
const readBox = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const norm = (o) => { if (o.house) return syncOwned(o); kinFix(o.toyo); return o; };
export function loadOnline() {
  try { const raw = localStorage.getItem(KEY); const o = JSON.parse(raw || 'null'); if (o && o.house) return BOX.track(syncOwned(o), raw); } catch (e) { /* 読めない時は新しく */ }
  return null;
}
// 家を選ぶ前の箱（小判だけを持てる）。無ければ空の箱。登用の画面が持つ
export function loadBox() {
  const raw = readBox(); let o = null; try { o = JSON.parse(raw || 'null'); } catch (e) { /* 読めない時は空 */ }
  return BOX.track(o && typeof o === 'object' ? norm(o) : {}, raw);
}
// 持っている箱を今の箱に合わせる（読んだ物でなければ false）
export function refreshOnline(o) { if (!BOX.tracked(o)) return false; BOX.pull(o, readBox(), norm); return true; }
export function saveOnline(o) {
  let ok = false;   // 書けたか（満杯は false）。お金を動かす所はこれを見る
  try { BOX.pull(o, localStorage.getItem(KEY), norm); } catch (e) { /* 読めなければ持っている物を書く */ }
  try { const s = JSON.stringify(o); localStorage.setItem(KEY, s); ok = true; BOX.track(o, s, s); } catch (e) { /* 保存できない端末でも画面は進む */ }
  // 保存した時に知らせる（ホームの金の字をその場で替える。買い物の流れ〔33〕は保存するだけでよい）
  try { window.dispatchEvent(new CustomEvent('risshin-online-saved', { detail: o })); } catch (e) { /* 古い端末 */ }
  return ok;
}
// ほかの所（この画面の別の保存・続ける札・別のタブ）が書いたら、持たれている箱を合わせる
const syncAll = () => { const raw = readBox(); for (const o of BOX.all()) { try { BOX.pull(o, raw, norm); } catch (e) { /* 次の保存で合わせる */ } } };
try { window.addEventListener('risshin-online-saved', syncAll); window.addEventListener('storage', (e) => { if (e.key === KEY) syncAll(); }); } catch (e) { /* node の試し */ }
export const kinOf = (o) => Math.max(0, Math.floor(kinFix(o?.toyo)?.kin || 0));   // 金は登用の数の箱（27 の toyo state の kin）に一つだけ
// 家を替える（1シーズンに1回は無料。紙の 12）。手持ちは残し、新しい家の4人を足す
export function changeHouse(o, house) {
  syncOwned(o); for (const n of startersOf(house)) addOwned(o, n);
  if (o.house !== house) { o.house = house; o.houseChanges = (o.houseChanges || 0) + 1; }
  return o;
}
export function newOnline(house) {
  const four = startersOf(house);
  const o = { house, owned: [], army: four.slice(0, 4), kata: {}, houseChanges: 0, bank: newBank() };
  for (const n of four) addOwned(o, n);
  return o;
}

// 読み上げの名（aria-label）を部品ごとに訳してつなぐ。英語の時は一つずつ英語にして『, 』で（つないだ字は表に無いので日本語が残った）
export const lbl = (...parts) => { const p = parts.filter((x) => x !== '' && x != null).map(String); return isEn() ? p.map((x) => tr(x)).join(', ') : p.join('・'); };
const LW = { 軍団: 'In army', 空き: 'Empty', 重さ: 'Cost' };
export const lw = (j) => (isEn() ? LW[j] || tr(j) : j);
// ---- 絵 ----
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function monCanvas(kind, w, h) {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; c.style.width = `${w}px`; c.style.height = `${h}px`;
  // K1916：紋は縦長の旗の上寄り（高さの .36）に描くので、真四角に描くと紋の頭が切れた。縦を一・四倍で描いて上の真四角を使うと、紋が真ん中に納まる
  if (K1916O && w === h) try { const t = document.createElement('canvas'); t.width = c.width; t.height = Math.round(c.height * 1.4); drawMon(t.getContext('2d'), kind, t.width, t.height); c.getContext('2d').drawImage(t, 0, 0); return c; } catch (e) { /* 前の描き方へ */ }
  try { drawMon(c.getContext('2d'), kind, c.width, c.height); } catch (e) { /* 紋の無い家は地の色だけ */ }
  return c;
}
// 兵種の型の小さな絵（字を使わない）
export function drawKata(g, id, s, ink = '#ece4d2') {
  g.clearRect(0, 0, s, s); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = s * 0.07; g.lineCap = 'round';
  const L = (a, b, c, d) => { g.beginPath(); g.moveTo(a * s, b * s); g.lineTo(c * s, d * s); g.stroke(); };
  if (id === 'yari') { L(.2, .85, .78, .2); g.beginPath(); g.moveTo(.86 * s, .1 * s); g.lineTo(.7 * s, .2 * s); g.lineTo(.8 * s, .3 * s); g.closePath(); g.fill(); }
  else if (id === 'teppo') { L(.12, .55, .85, .4); L(.12, .55, .12, .72); g.fillRect(.12 * s, .55 * s, .22 * s, .16 * s); g.beginPath(); g.arc(.9 * s, .38 * s, .05 * s, 0, 6.3); g.fill(); }
  else if (id === 'kiba') { g.beginPath(); g.moveTo(.2 * s, .85 * s); g.lineTo(.32 * s, .45 * s); g.quadraticCurveTo(.45 * s, .15 * s, .7 * s, .18 * s); g.lineTo(.85 * s, .35 * s); g.lineTo(.62 * s, .38 * s); g.lineTo(.55 * s, .85 * s); g.closePath(); g.fill(); }
  else if (id === 'shubi') { g.beginPath(); g.moveTo(.5 * s, .12 * s); g.lineTo(.84 * s, .26 * s); g.quadraticCurveTo(.82 * s, .7 * s, .5 * s, .9 * s); g.quadraticCurveTo(.18 * s, .7 * s, .16 * s, .26 * s); g.closePath(); g.stroke(); }
  else { for (const [x, y] of [[.3, .35], [.7, .35], [.5, .7]]) { g.beginPath(); g.arc(x * s, y * s, .12 * s, 0, 6.3); g.fill(); } }
}
export function kataCanvas(id, s) { const c = document.createElement('canvas'); c.width = s * 2; c.height = s * 2; c.style.width = `${s}px`; c.style.height = `${s}px`; drawKata(c.getContext('2d'), id, s * 2); return c; }
// 顔：3D で撮った絵（busho_portrait.js・重いので後から）。撮れるまでは家紋
// 11/21 K586（cloud-38）：撮れるまではその人の家紋（bushou_card_art.js・戦の中と同じ表）、撮れたら顔の右下にその人の旗印を小さく添える
export function face(el, name) {
  const b = bushoOf(name); if (!b) return;
  el.style.position = el.style.position || 'relative';
  const mc = document.createElement('canvas'); mc.width = mc.height = 80; mc.style.cssText = 'width:40px;height:40px';
  el.appendChild(mc);
  const art = import('../bushou_card_art.js');
  art.then((A) => { if (!A.drawCardMon(mc, name, '#ece4d2')) { if (!mc.isConnected) return; /* K1709：顔の絵が先に出た後は、下書きの紋を足さない */ mc.remove(); el.appendChild(monCanvas(HOUSES.find((h) => h.id === b.house)?.mon || b.house, 40, 40)); } }).catch(() => {});
  // 12/23 toyo-1223：描いた武者絵（portrait_art）がある人はそれを顔に使う。3D から撮った顔は携帯の横で兜の天辺しか写らず、誰か分からなかった（?toyo1223=0 で前のまま）
  const painted = /[?&]toyo1223=0/.test(location.search) ? Promise.resolve(null) : import('./portrait_art.js').then(async (P) => ((await P.portraits()).has(b.id) ? P.portraitSrc(b.id) : null)).catch(() => null);
  painted.then((p) => p || import('../busho_portrait.js').then((m) => m.portrait(name))).then((url) => {
    if (!url || !el.isConnected) return; el.innerHTML = ''; const im = new Image(); im.src = url; im.alt = ''; if (/^assets\/portrait\//.test(url)) im.style.cssText = 'width:100%;height:100%;object-fit:cover;object-position:50% 14%'; el.appendChild(im);
    art.then((A) => {
      const fc = document.createElement('canvas'); fc.width = 40; fc.height = 96; fc.setAttribute('aria-hidden', 'true');
      fc.style.cssText = 'position:absolute;right:2px;bottom:2px;width:22%;height:auto;aspect-ratio:40/96;box-shadow:0 1px 3px #000a;pointer-events:none';
      if (A.drawCardFlag(fc, name) && el.isConnected) el.appendChild(fc);
    }).catch(() => {});
  }).catch(() => {});
}

export const CSS = `
.olh{position:fixed;inset:0;z-index:8000;background:radial-gradient(120% 90% at 50% 0%,var(--iro-sumi-2,#2a2016),var(--iro-sumi-0,#0e0b08) 70%);color:var(--iro-washi,#ece4d2);font-family:inherit;display:flex;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));box-sizing:border-box;overflow:hidden}
.olh button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
.olh .ol-top{display:flex;align-items:center;gap:12px;min-height:44px;flex:none}
.olh .ol-back{min-width:44px;min-height:44px;background:rgba(var(--iro-sumi-c,20,18,15),0.8);border:1px solid var(--iro-kin,#c2a25a);border-radius:4px;font-size:18px}
.olh h2{margin:0;font-size:max(18px,calc(20px * var(--text-scale,1)));letter-spacing:.18em;color:var(--iro-kin-2,#d9b45a);font-weight:600}
.olh .ol-go{min-height:48px;padding:0 22px;border:1px solid var(--iro-kin,#e0a070);border-radius:4px;background:linear-gradient(180deg,var(--iro-shu,#c0482e),var(--iro-shu-4,#8e2a1e));font-size:max(16px,calc(17px * var(--text-scale,1)));letter-spacing:.08em}
.olh .ol-go:disabled{opacity:.45}
/* 家を選ぶ */
.olh .ol-houses{flex:1;min-height:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;align-items:stretch;padding:10px 0}
.olh .ol-house{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border:1px solid var(--iro-sumi-5,#6a5a3a);border-radius:6px;background:rgba(var(--iro-sumi-c,23,19,14),0.8);padding:10px 4px;min-height:44px}
.olh .ol-house[aria-pressed=true]{border:2px solid var(--iro-kin-2,#d9b45a);box-shadow:0 0 18px rgba(var(--iro-kin-2-c,217,180,90),.35);background:var(--iro-sumi-2,#241b12)}
.olh .ol-house .ol-mon canvas{border-radius:3px;box-shadow:0 2px 8px #000a}
.olh .ol-house b{font-size:max(15px,calc(16px * var(--text-scale,1)));letter-spacing:.1em}
.olh .ol-four{display:grid;grid-template-columns:repeat(2,26px);gap:3px}
.olh .ol-four i{width:26px;height:6px;border-radius:2px}
.olh .ol-foot{display:flex;justify-content:flex-end;align-items:center;gap:12px;flex:none;min-height:52px}
.olh .ol-pick{display:flex;gap:10px;align-items:center;margin-right:auto;min-width:0}
/* 軍団編成 */
.olh .ol-meter{margin-left:auto;display:flex;align-items:center;gap:10px}
.olh .ol-cells{display:grid;grid-template-columns:repeat(13,8px);grid-auto-rows:8px;gap:2px}
.olh .ol-cells i{background:var(--iro-sumi-4,#3a3226);border-radius:1px}.olh .ol-cells i.on{background:var(--iro-kin-2,#d9b45a)}.olh .ol-cells i.over{background:var(--iro-shu,#c0482e)}
.olh .ol-meter b{font-size:16px;min-width:3.6em;text-align:right;font-variant-numeric:tabular-nums}
.olh .ol-meter.bad{animation:olShake .35s}
@keyframes olShake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
.olh .ol-slots{flex:1;min-height:0;display:grid;grid-template-columns:1.25fr 1fr 1fr 1fr;gap:10px;padding:8px 0}
.olh .ol-slot{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;border:1px solid var(--iro-sumi-5,#6a5a3a);border-radius:6px;background:rgba(var(--iro-sumi-c,23,19,14),0.8);padding:8px 6px 6px;min-height:44px}
.olh .ol-slot[aria-pressed=true]{border:2px solid var(--iro-kin-2,#d9b45a);background:var(--iro-sumi-2,#241b12)}
.olh .ol-slot .ol-role{font-size:13px;color:var(--iro-washi-3,#c9b98f);letter-spacing:.12em}
.olh .ol-slot .ol-hon{position:absolute;top:6px;left:6px;width:16px;height:22px;background:var(--iro-kin-2,#d9b45a);clip-path:polygon(0 0,100% 0,100% 70%,50% 100%,0 70%)}
.olh .ol-face{width:64px;height:64px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:var(--iro-sumi-3,#2a241c);border:3px solid var(--rc,var(--iro-sumi-5,#6a5a3a))}
.olh .ol-face img{width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.olh .ol-face img[src*="gacha/busho/"]{position:absolute;inset:0;border-radius:50%;object-position:50% 50%;transform:scale(1.3);transform-origin:96% 28%}   /* K1709（12/27）：顔に寄せ、右下の家紋の札に掛からない所へ */
.olh .ol-name{font-size:max(15px,calc(15px * var(--text-scale,1)));line-height:1.3;text-align:center}
.olh .ol-rare{font-size:12px;font-weight:700;padding:0 6px;border-radius:3px;color:var(--iro-sumi,#14120f);background:var(--rc)}
.olh .ol-katas{display:flex;gap:4px;margin-top:auto}
.olh .ol-kata{width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--iro-sumi-4,#4a3f2c);border-radius:4px;background:var(--iro-sumi-0,#100d0a);padding:0}
.olh .ol-kata[aria-pressed=true]{border-color:var(--iro-kin-2,#d9b45a);background:var(--iro-sumi-3,#2e2414)}
.olh .ol-katas .ol-kata:not([aria-pressed=true]){display:none}
.olh .ol-slot[aria-pressed=true] .ol-katas .ol-kata{display:grid}
.olh .ol-shelf{flex:none;display:flex;gap:8px;overflow-x:auto;padding:4px 0 2px;min-height:96px;overscroll-behavior:contain}
.olh .ol-card{flex:none;width:84px;display:flex;flex-direction:column;align-items:center;gap:2px;border:1px solid var(--iro-sumi-4,#4a3f2c);border-radius:6px;background:var(--iro-sumi,#13100c);padding:6px 2px}
.olh .ol-card .ol-face{width:44px;height:44px;border-width:2px}
.olh .ol-card .ol-name{font-size:12px}
.olh .ol-card.used{opacity:.4}
.olh .ol-card.nofit{opacity:.3;border-color:var(--iro-shu,#c0482e)}
.olh .ol-card .ol-rare{font-size:12px;line-height:1.3}
/* 初めての人の道しるべ（字を足さず光だけ）：次に押す所を金の光で脈打たせる。動きを減らす設定では光の輪だけ */
.olh .ol-next{box-shadow:0 0 0 2px var(--iro-kin-2,#f4d98a),0 0 18px 4px rgba(var(--iro-kin-2-c,244,217,138),.55)!important;animation:olNext 1.6s ease-in-out infinite}
@keyframes olNext{50%{box-shadow:0 0 0 2px var(--iro-kin-2,#f4d98a),0 0 30px 10px rgba(var(--iro-kin-2-c,244,217,138),.2)}}
.olh .ol-hint{animation:olHint 2.4s ease-in-out infinite}
@keyframes olHint{50%{border-color:var(--iro-kin-2,#d9b45a);background:var(--iro-sumi-2,#221a11)}}
@media (prefers-reduced-motion:reduce){.olh .ol-next,.olh .ol-hint{animation:none}}
/* PC・大きな画面：札が縦に伸びて空くので、幅を1240pxに収め、顔と紋を大きく */
.olh .ol-four{display:grid;grid-template-columns:auto auto;gap:6px;margin-top:4px}.olh .ol-house .ol-four .ol-face{width:46px;height:46px;border-width:2px}
@media (max-width:720px){.olh .ol-house:has(.ol-four){display:grid;grid-template-columns:auto auto;gap:4px 10px;justify-content:center;align-content:center;align-items:center;padding:4px}.olh .ol-house:has(.ol-four) .ol-mon canvas{width:38px!important;height:38px!important}.olh .ol-four{grid-column:1/-1;grid-template-columns:repeat(4,auto);gap:4px;margin-top:0}.olh .ol-house .ol-four .ol-face{width:38px;height:38px}}
@media (min-height:700px) and (min-width:1000px){.olh .ol-house .ol-four .ol-face{width:72px!important;height:72px!important}}
@media (min-height:700px) and (min-width:1000px){.olh{padding-inline:max(24px,calc((100vw - 1240px) / 2))}.olh .ol-houses,.olh .ol-slots{max-height:460px;align-self:stretch;margin-block:auto}.olh .ol-face{width:112px;height:112px}.olh .ol-slot .ol-name{font-size:18px}.olh .ol-card{width:104px}.olh .ol-card .ol-face{width:60px;height:60px}.olh .ol-house .ol-mon canvas{width:120px!important;height:120px!important}.olh h2{font-size:24px}.olh .ol-cells{grid-template-columns:repeat(13,11px);grid-auto-rows:11px}}
@media (max-height:500px){.olh .ol-face{width:52px;height:52px}.olh .ol-slots{padding:4px 0}.olh .ol-house .ol-mon canvas{width:56px!important;height:56px!important}}
@media (max-width:720px){.olh .ol-houses{grid-template-columns:repeat(3,minmax(0,1fr))}.olh .ol-slots{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){.olh .ol-meter.bad{animation:none}}
`;
export function root(label) {
  document.querySelector('.olh')?.remove();
  const el = document.createElement('div'); el.className = 'olh'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', label);
  el.innerHTML = `<style>${CSS}</style>`; document.body.appendChild(el); return el;
}

