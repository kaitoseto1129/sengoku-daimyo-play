// 城下の問屋：褒美の銭で、供（ともの者）・飛び道具（火縄銃・弓）・馬・槍と具足を買う。要らない物は半値で売れる
// screens.js の baseScreen が「問屋」の札で toiyaHtml を出し、toiyaBind で釦をつなぐ
// 買えない物は、なぜ買えないか（銭が足りない・身分が足りない・連れて行ける数）を書く
import { ITEMS, HORSES, RANKS, TOMO, BATTLES, zeni, addKan, newTomo, tomoAlive, tomoCap, tomoRoleName, ladderStep, scenarioKey } from './state.js';
import { horsePrice } from './horse_price.js';
import { isTouch } from './touch.js';
import { odaToiyaHint, odaPrepHint } from './oda_town.js';
import { styleOnce } from './style_once.js';
import { isEn } from './i18n.js';
import { itemShot, itemShotCached } from './item_shots.js';   // K783：品の絵は戦の 3D の本物を一度だけ撮った物
import { K783, canTry, tryOn } from './toiya_try.js';   // K784：品を押すと着た・持った本人を 3D で
// 品の説明を、指の端末では丸の言い方にする（「数字キー2で」「左で突き」などを出さない）
export const tnote = (s) => (isTouch ? String(s).replace(/数字キー\d+で持ち替え。/, '右下の持ち替えの丸で持ち替え。').replace('右で構えて狙い', '構えの丸で狙い').replace('構えて左で突き', '構えて突きの丸で突き').replace('左で撃つ', '突きの丸で撃つ').replace('左を押して引き絞り、離して射る', '突きの丸を押して引き絞り、離して射る') : String(s).replace('攻撃の釦を押し続けて狙い', '左押しを押し続けて狙い'));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 城下での買い物を、日誌の出納のために覚えておく（戦の終わりに main.js が日誌へ写して空にする）
export function spendLog(G, n, kan) { (G.spend = G.spend || []).push({ n, kan: Math.round(kan * 1000) / 1000 }); }

export const TOIYA_ICON = '<svg viewBox="0 0 24 24"><path d="M12 3 V20"/><path d="M5 7 H19"/><path d="M5 7 L2 14 H8 Z"/><path d="M19 7 L16 14 H22 Z"/><path d="M8 20 H16"/></svg>';

const CSS = `<style>
  .toiya .ty-head { display: flex; flex-wrap: wrap; gap: 8px 22px; align-items: baseline; padding: 10px 14px; border: 1px solid var(--line); margin: 0 0 12px; }
  .toiya .ty-head b { font-family: var(--display); font-size: 22px; color: var(--kin); font-weight: 700; font-variant-numeric: tabular-nums; }
  .toiya .ty-head span { font-size: 13px; color: var(--washi-dim); }
  .toiya .ty-sec { display: flex; align-items: baseline; gap: 12px; margin: 16px 0 6px; }
  .toiya .ty-sec h3 { margin: 0; font-size: 15px; letter-spacing: .2em; color: var(--washi); font-weight: 600; }
  .toiya .ty-sec small { font-size: 12.5px; color: var(--washi-dim); }
  .toiya .item .n small.pr { color: var(--kin); }
  .toiya .ty-why { display: block; font-size: 12.5px; color: var(--iro-shu-1,#e3a08c); text-align: right; line-height: 1.5; }
  .toiya .ty-own { display: block; font-size: 12.5px; color: var(--moegi, var(--iro-moegi-2,#8fb07a)); text-align: right; }
  .toiya .ty-can { display: block; margin-top: 4px; font-size: 12.5px; color: var(--kin); }
  .toiya .ty-can::before { content: '効き目　'; color: var(--washi-faint); }
  /* 次の戦の支度：済は●、まだは○（色だけにしない） */
  .toiya .ty-prep { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px 10px; margin: 0 0 10px; padding: 8px 12px 10px; border-left: 3px solid var(--kin); background: rgba(var(--iro-kin-c,194,162,90),.06); }
  .toiya .ty-prep h3 { grid-column: 1 / -1; margin: 0; font-size: 14px; letter-spacing: .2em; color: var(--kin); font-weight: 600; }
  .toiya .ty-prep .pp { display: flex; align-items: center; gap: 8px; min-height: 44px; font-size: 13.5px; }
  .toiya .ty-prep .pp i { font-style: normal; font-size: 12px; color: var(--washi-faint); }
  .toiya .ty-prep .pp.ok i { color: var(--kin); }
  .toiya .ty-prep .pp b { flex: 0 0 auto; font-weight: 600; color: var(--washi); min-width: 4em; }
  .toiya .ty-prep .pp span { flex: 1; color: var(--washi-dim); line-height: 1.4; }
  .toiya .ty-prep .pp.ok span { color: var(--washi); }
  .toiya .ty-prep .pp span small { display: block; font-size: 12px; color: var(--washi-faint); }
  .toiya .ty-prep .pp .btn { flex: 0 0 auto; }
  /* 出世：次の身分までの戦功と、上役の評価 */
  .toiya .ty-rise { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 18px; margin: 0 0 12px; padding: 6px 12px; border: 1px solid var(--line); font-size: 13.5px; color: var(--washi-dim); }
  .toiya .ty-rise b { color: var(--kin); font-weight: 600; margin: 0 3px; font-variant-numeric: tabular-nums; }
  .toiya .ty-rise .lo b { color: var(--iro-shu-1,#e3a08c); }
  .toiya .ty-rise .btn, .toiya .ty-rise .ty-own { margin-left: auto; }
  .toiya .ty-nx { display: block; margin-top: 4px; font-size: 12.5px; color: var(--washi); border-left: 2px solid var(--kin); padding-left: 8px; }
  .toiya .ty-nx b { color: var(--kin); font-weight: 500; margin-right: 6px; }
  .toiya .ty-wage { display: block; margin-top: 6px; font-size: 14px; color: var(--washi); text-align: right; font-variant-numeric: tabular-nums; }
  .toiya .ty-wage b { color: var(--iro-shu-1,#e3a08c); font-weight: 600; }
  .toiya .ty-tomo { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 8px; }
  .toiya .ty-tomo .tt { display: flex; gap: 10px; align-items: center; border: 1px solid var(--line); padding: 4px 4px 4px 12px; font-size: 13.5px; min-height: 44px; box-sizing: border-box; }
  .toiya .ty-tomo .tt small { color: var(--washi-dim); font-size: 12px; }
  .toiya .hb { display: inline-block; width: 70px; height: 6px; background: var(--sumi-3); position: relative; vertical-align: middle; margin: 0 10px 0 4px; box-shadow: 0 0 0 1px rgba(var(--iro-washi-c,236,228,210),.35); }
  .toiya .hb b { position: absolute; inset: 0; right: auto; background: var(--kin); }
  .toiya .hst { display: block; margin-top: 4px; font-size: 12px; color: var(--washi-dim); }
  .toiya .btn.small { min-height: 44px; min-width: 44px; }
  .toiya .ty-acts { display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
  .toiya #ty-cf:empty { display: none; }
  /* 店先の暖簾（問屋の看板） */
  .toiya .ty-noren { display: flex; gap: 3px; height: 38px; margin: 0 0 10px; }
  .toiya .ty-noren i { flex: 1; display: grid; place-items: center; font-style: normal; font-family: var(--display); font-weight: 800; font-size: 18px; color: var(--iro-washi,#ece4d2); background: linear-gradient(180deg, var(--iro-ai-5,#34496a), var(--iro-ai-5,#24354f) 70%, var(--iro-ai-6,#1d2b40)); border-bottom: 2px solid var(--iro-ai-6,#15202f); }
  .toiya .ty-noren i:nth-child(2) { flex: 0 0 38px; font-size: 0; }
  .toiya .ty-noren i:nth-child(2)::before { content: ''; width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--iro-washi,#ece4d2); }
  /* 所持金（穴あき銭）と、いま出入りした銭 */
  .toiya .ty-head .ty-coin { width: 22px; height: 22px; align-self: center; color: var(--kin); }
  .toiya .ty-head .ty-money { display: inline-flex; gap: 8px; align-items: center; }
  .toiya .ty-delta { font-style: normal; font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; animation: tyUp 1.8s ease-out forwards; }
  .toiya .ty-delta.dn { color: var(--iro-shu-1,#e3a08c); } .toiya .ty-delta.up { color: var(--moegi, var(--iro-moegi-2,#8fb07a)); }
  /* 品は棚に並べる：左に品の絵、下に棚板、値は木の値札 */
  .toiya .items .item { grid-template-columns: 56px 1fr auto; position: relative; background: linear-gradient(180deg, rgba(var(--iro-kin-4-c,150,110,60),.08), rgba(0,0,0,0) 65%); border-bottom: 3px solid rgba(var(--iro-sumi-5-c,110,80,44),.7); }
  .toiya .items .item.eq { border-color: var(--kin); }
  .toiya .items .item .n, .toiya .items .item .x { grid-column: 2; }
  .toiya .items .item .a { grid-column: 3; }
  .toiya .ty-ic { grid-row: 1 / span 2; grid-column: 1; position: relative; width: 52px; height: 52px; display: grid; place-items: center; align-self: start; background: radial-gradient(circle at 50% 35%, rgba(var(--iro-kin-c,194,162,90),.16), rgba(0,0,0,.25)); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.35); color: var(--kin); }
  .toiya .ty-ic img { width: 100%; height: 100%; object-fit: contain; }
  .toiya button.ty-ic { padding: 0; font: inherit; cursor: pointer; min-width: 44px; min-height: 44px; }
  .toiya .ty-ic .ty-rot { position: absolute; top: 2px; right: 2px; width: 13px; height: 13px; stroke-width: 2.2; opacity: .85; }
  .toiya .ty-ic svg { width: 34px; height: 34px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .toiya .item .n small.pr { display: inline-block; color: var(--iro-sumi,#1b140c); background: var(--iro-washi-4,#b39468); padding: 0 7px; margin-left: 10px; font-size: 12.5px; font-weight: 600; clip-path: polygon(6px 0, 100% 0, 100% 100%, 6px 100%, 0 50%); padding-left: 10px; }
  /* 買った・雇った・売ったの朱印と、棚の光 */
  .toiya .item.ty-got { animation: tyGlow 1.4s ease-out; }
  .toiya .ty-stamp { position: absolute; inset: auto -14px -10px auto; font-size: 12px; font-weight: 700; color: var(--iro-shu-2,#f07a60); border: 2px solid var(--iro-shu-2,#d9573e); background: rgba(var(--iro-sumi-c,20,14,10),.85); padding: 1px 3px; transform: rotate(-10deg); white-space: nowrap; animation: tyStamp .35s cubic-bezier(.3,1.6,.5,1); pointer-events: none; }
  @keyframes tyStamp { from { transform: scale(2) rotate(-18deg); opacity: 0; } to { transform: scale(1) rotate(-10deg); opacity: 1; } }
  @keyframes tyGlow { from { box-shadow: 0 0 0 2px var(--kin), 0 0 22px rgba(var(--iro-kin-c,194,162,90),.55); } to { box-shadow: 0 0 0 0 rgba(var(--iro-kin-c,194,162,90),0); } }
  @keyframes tyUp { 0% { opacity: 0; transform: translateY(6px); } 15% { opacity: 1; transform: none; } 70% { opacity: 1; } 100% { opacity: .75; } }
  body.rm .toiya *, body.rm .toiya { animation: none !important; }
  @media (prefers-reduced-motion: reduce) { .toiya *, .toiya { animation: none !important; } }
  .toiya .ty-sec small.more, .toiya .ty-head .ty-more { display: none; }
  /* 品の効き目と値段を、二列までの札で常に読めるようにする。 */
  #screen .toiya .items { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  #screen .toiya .items .item { min-width: 0; grid-template-columns: 44px minmax(0, 1fr); grid-template-rows: auto 1fr auto; min-height: 44px; box-sizing: border-box; padding: 12px; gap: 8px; align-items: start; }
  #screen .toiya .items .item .ty-ic { grid-column: 1; grid-row: 1; width: 42px; height: 42px; }
  #screen .toiya.k783 .items .item { grid-template-columns: 96px minmax(0, 1fr); }
  #screen .toiya.k783 .items .item .ty-ic { width: 96px; height: 64px; }
  #screen .toiya .items .item .n { grid-column: 2; grid-row: 1; font-size: 16px; overflow-wrap: anywhere; }
  #screen .toiya .items .item .n small { display: block; margin: 4px 0 0; font-size: 15px; }
  #screen .toiya .items .item .n small.pr { display: inline-block; }
  #screen .toiya .items .item .x { grid-column: 1 / -1; grid-row: 2; font-size: 15px; line-height: 1.5; }
  #screen .toiya .items .item .a { grid-column: 1 / -1; grid-row: 3; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  #screen .toiya .ty-can { display: block; margin: 0 0 8px; font-size: 16px; line-height: 1.5; color: var(--kin); }
  #screen .toiya .ty-can::before { content: none; }
  #screen .toiya .ty-note { display: block; cursor: auto; }
  #screen .toiya :is(.ty-why, .ty-own, .ty-wage, .ty-nx, .hst) { font-size: 15px; line-height: 1.5; text-align: left; }
  #screen .toiya .btn { box-sizing: border-box; min-height: 44px; min-width: 44px; height: auto; padding: 8px; font-size: 15px; line-height: 1.5; white-space: normal; overflow-wrap: anywhere; letter-spacing: normal; }
  #screen .toiya .ty-acts { align-items: stretch; gap: 8px; }
  #screen .toiya .ty-prep { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  #screen .toiya .ty-prep .pp { flex-wrap: wrap; gap: 8px; font-size: 15px; }
  #screen .toiya .ty-prep .pp .btn { flex-shrink: 1; }
  #screen .toiya .ty-rise { gap: 8px 18px; }
  #screen .toiya :is(#ty-cf, .ty-confirm) .row { display: flex; flex-wrap: wrap; gap: 8px; }
  #screen .toiya .ty-confirm { min-width: 0; width: 100%; }
  #screen .toiya .ty-confirm:empty { display: none; }
  #screen .toiya .ty-confirm .cf-msg { font-size: 15px; line-height: 1.5; }
  #screen .toiya .ty-confirm .cf-msg small { font-size: 13px; }
  #screen .toiya .ty-rise > .ty-confirm { flex-basis: 100%; }
  @media (min-width: 700px) {
    #screen .toiya .items, #screen .toiya .ty-prep { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-height: 500px) {
    .toiya .ty-noren { height: 28px; margin-bottom: 8px; } .toiya .ty-noren i { font-size: 15px; }
    .toiya .ty-head { padding: 6px 12px; margin-bottom: 8px; }
    .toiya .ty-rise .ty-more, .toiya .ty-prep .pp span small { display: none; }
    .toiya .ty-sec { margin: 12px 0 8px; }
  }
</style>`;
// 品の絵（線で描く。字の代わりではなく、棚に並んだ物の目印）
const IC = {
  gun: '<path d="M2 12 H20 M20 10.5 V13.5 M6 12 L4 17.5 H7.5 L9 13"/><path d="M12 12 C12 15, 14.5 15, 14 18"/>',
  bow: '<path d="M8 2 C18 6, 18 18, 8 22"/><path d="M8 2 V22"/><path d="M4 12 H20 M18 10 L20 12 L18 14"/>',
  horse: '<path d="M4 20 V13 C4 10, 7 9, 10 9 H15 L17.5 4.5 L21 7 L19 10.5 V20 M15 9 V20 M4 13 L2.5 16.5"/>',
  man: '<circle cx="12" cy="5" r="2.4"/><path d="M8 21 L9 11 H15 L16 21 M9 11 L6 16 M15 11 L18 16"/>',
  spear: '<path d="M4 20 L18 6"/><path d="M18 6 L21.5 2.5 L20.5 7.5 Z"/><path d="M14.5 7.5 L16.5 9.5"/>',
  katana: '<path d="M4 20 C10 14, 15 9, 21 3"/><path d="M5.5 15.5 L8.5 18.5"/>',
  hat: '<path d="M4 15 C4 8, 20 8, 20 15 Z"/><path d="M2 15 H22 M12 8.6 V5.5 M9 5.5 L12 3 L15 5.5"/>',
  kasa: '<path d="M2 15 L12 7 L22 15 Z"/><path d="M9 15 V17 M15 15 V17"/>',
  body: '<path d="M6 4 H18 L19 20 H5 Z"/><path d="M6 9 H18 M5.6 13 H18.4 M5.3 17 H18.7"/>',
  arm: '<path d="M8 3 H14 L16 16 L13 21 H9 L7 16 Z"/><path d="M8 8 H15 M7.5 12 H15.5"/>',
  leg: '<path d="M7 4 H17 L16 20 H8 Z"/><path d="M8 9 H16 M8 14 H16"/>',
  coat: '<path d="M4 6 L9 3 H15 L20 6 L19 21 H5 Z"/><path d="M12 3 V21"/>',
};
// K783（kaito 12/06「刀とか槍、十文字槍とか鉄砲も3Dで再現できるんじゃない」）：shot があれば、戦と同じ 3D の形を撮影の部屋で撮った絵（item_shots.js。一度撮って覚える）。
//   撮るまでは線の絵。K784：tk（品の鍵）があれば絵は釦で、押すとその品を着た・持った本人を 3D で見せる（toiya_try.js）。角の小さな回る矢印が目印
const ROT = '<svg class="ty-rot" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 10 A8 8 0 0 1 18.5 7.5 M19.5 14 A8 8 0 0 1 5.5 16.5"/><path d="M18.5 3 V7.5 H14 M5.5 21 V16.5 H10"/></svg>';
const icon = (k, stamp, shot, tk) => {
  const u = shot && K783 ? itemShotCached(shot) : null;
  const pic = u ? `<img src="${u}" alt="">` : `<svg viewBox="0 0 24 24">${IC[k] || IC.man}</svg>`;
  const at = shot && K783 ? ` data-shot="${shot}"` : '';
  if (tk && canTry(tk)) return `<button type="button" class="ty-ic ty-try"${at} data-ty-try="${tk}">${pic}${ROT}${stamp || ''}</button>`;
  return `<span class="ty-ic" aria-hidden="true"${at}>${pic}${stamp || ''}</span>`;
};
const SHOT_SP = { spear0: 'spear:su', spear1: 'spear:su', spear2: 'spear:omi', spear3: 'spear:naga', spear4: 'spear:jumonji', spear5: 'spear:short' };
const shotOf = (id, it) => SHOT_SP[id] || (it.slot === 'side' ? 'sword' : 'armor:' + id);
const SLOT_IC = { weapon: 'spear', side: 'katana', hat: 'hat', body: 'body', arm: 'arm', thigh: 'leg', shin: 'leg', coat: 'coat' };
const COIN = '<svg class="ty-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="9" y="9" width="6" height="6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
// いま買った・雇った・売った品（描き直した時に一度だけ朱印を押し、銭の出入りを見せる）
let got = null;
const gotOf = (g, k) => (g && g.k === k ? { cls: ' ty-got', stamp: `<b class="ty-stamp">${g.s}</b>` } : { cls: '', stamp: '' });

// 買えない理由（無ければ ''）
function why(G, cost, minRank) {
  if (minRank && G.rank < minRank) return `身分が足りない（${RANKS[minRank].name}から）`;
  if (cost > (G.kan || 0)) return `銭が足りない（あと${zeni(cost - (G.kan || 0))}）`;
  return '';
}
// 品名・値段・行う事を、見える釦にも読み上げにも同じ字で出す。
const buyBtn = (attr, id, cost, name, label = '買う', reason = '') => `${reason ? `<span class="ty-why">${esc(reason)}</span>` : ''}<button class="btn small" ${attr}="${id}"${reason ? ` disabled title="${esc(reason)}"` : ''}>${esc(name)}を ${zeni(cost)}で${esc(label)}</button><div class="ty-confirm"></div>`;
// 売る値（買った値の半分。賜り物・はじめから持つ物は売れない）
const sellPrice = (cost) => Math.round((cost || 0) * 500) / 1000;
const sellBtn = (attr, id, cost, name) => `<button class="btn small" ${attr}="${id}">${esc(name)}を ${zeni(sellPrice(cost))}で売る</button>`;
// 次の戦ではどう効くか（織田家編の城下だけ）
function hint(G, k) {
  if (scenarioKey() !== 'oda') return '';
  const h = odaToiyaHint(G, k);
  return h ? `<span class="ty-nx"><b>次の戦（${esc(h.name)}）では</b>${esc(h.text)}</span>` : '';
}

// いまの銭で買える物が一つも無い時は、一番安い物とあと何貫かを先に言う（「何も買えない」で終わらせない）
function cheapest(G) {
  const kan = G.kan || 0, full = tomoAlive(G).length >= tomoCap(G);
  const list = [
    ...Object.values(TOMO).filter((d) => !full && !(d.minRank && G.rank < d.minRank)).map((d) => ({ n: d.name, c: d.hire })),
    ...Object.entries(HORSES).filter(([id, h]) => horsePrice(G, h) && !h.spoil && !(G.horses || []).includes(id)).map(([, h]) => ({ n: h.name, c: horsePrice(G, h) })),
    ...Object.entries(ITEMS).filter(([id, it]) => it.cost && !G.owned.includes(id) && !(it.minRank && G.rank < it.minRank)).map(([, it]) => ({ n: it.name, c: it.cost })),
  ];
  if (!list.length || list.some((x) => x.c <= kan)) return '';
  const m = list.reduce((a, x) => (x.c < a.c ? x : a));
  return `<span style="flex-basis:100%;color:var(--washi)">いまの銭で買える物はまだ無い。一番安いのは${esc(m.n)}（あと${zeni(m.c - kan)}）。次の戦の褒美で買える</span>`;
}

// ---- 戦の支度：次の戦へ何を持って行くか。どれも戦の始まりで本当に効く物だけを並べる ----
const FEAST = 5, GIFT = 10;
// 着けている具足の守りの合計（兜・胴・籠手・佩楯・脛当）
const armorDef = (G) => ['hat', 'body', 'arm', 'thigh', 'shin'].reduce((a, k) => a + ((ITEMS[(G.equip || {})[k]] || {}).def || 0), 0);
function prep(G) {
  const T = tomoAlive(G).length, cap = tomoCap(G);
  const gun = G.owned.includes('teppo'), bow = G.owned.includes('yumi'), gunTomo = tomoAlive(G).some((t) => t.kind === 'teppo');
  const ride = ladderStep(G) >= 2, hn = (HORSES[(G.horse || {}).id || 'tsukikage'] || {}).name;
  const def = armorDef(G);
  const fh = scenarioKey() === 'oda' ? odaPrepHint(G, 'feast') : '';
  // [名, 済か, 効き目（短く）, 釦]
  const rows = [
    ['兵糧', !!G.feast, G.rank < 1 ? '組を持つと効く' : `始めの組の士気 +10${!G.feast && fh ? `<small>${esc(fh)}</small>` : ''}`,
      G.rank >= 1 && !G.feast ? buyBtn('data-ty-prep', 'feast', FEAST, '兵糧と酒', '配る', why(G, FEAST)) : ''],
    ['供', T > 0, `${T}／${cap}人が後ろで戦う`, T < cap ? '<button class="btn small" data-ty-go="ty-tomo">供の品札を見る</button>' : ''],
    ['飛び道具', gun || bow || gunTomo, gun ? '鉄砲で遠くを撃てる' : bow ? '弓で射かけられる' : gunTomo ? '供の鉄砲が撃つ' : '無し（槍と刀だけ）', ''],
    ['具足', def > 0, `守り ${Math.round(def * 100)}%`, ''],
    ...(ride ? [['馬', true, `${esc(hn || '馬')}で馬上から戦う`, '']] : []),
  ];
  return `<div class="ty-prep" aria-label="次の戦の支度"><h3>次の戦の支度</h3>${rows.map(([n, ok, fx, act]) =>
    `<div class="pp ${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '●' : '○'}</i><b>${n}</b><span>${fx}</span>${act}</div>`).join('')}</div>`;
}
// 手柄と銭が出世に繋がる：次の身分までの戦功と上役の評価。上役への付け届け（一つの城下で一度）で評価を上げられる
function rise(G) {
  const nx = RANKS[G.rank + 1];
  if (!nx) return '';
  const b = BATTLES[G.battle] || {};
  const boss = String(b.boss || '上役').replace(/^.*\s/, '');
  const need = Math.max(0, nx.min - (G.merit || 0)), sup = G.superior ?? 50;
  const gave = G.giftAt === G.battle;
  const btn = gave ? '<span class="ty-own">付け届け 済</span>'
    : buyBtn('data-ty-gift', '', GIFT, `${boss}への付け届け`, '贈る', why(G, GIFT));
  return `<div class="ty-rise"><span>出世：<b>${esc(nx.name)}</b>まで 戦功あと<b>${need}</b></span><span class="${sup < 50 ? 'lo' : ''}">上役の評価 <b>${sup}</b>／50</span><span class="ty-more">${esc(boss)}へ付け届け：評価 +5</span>${btn}</div>`;
}
// 品の効き目を短く（説明の終わりの「（守り 10%）」などを抜く）
function fxOf(it, kind = 'item', ride = false) {
  if (kind === 'tomo') return it.type === 'porter' ? '戦の合間に傷を手当て・分捕りを増やす'
    : it.type === 'gun' ? '鉄砲で後ろから援護する供 ＋1人'
    : it.type === 'samurai' ? '刀と槍で主を守る供 ＋1人' : '槍で後ろから戦う供 ＋1人';
  if (kind === 'horse') return `並の馬に比べ 速さ${Math.round(it.speed * 100)}%・体力${Math.round(it.hp * 100)}%・息${Math.round(it.breath * 100)}%（${ride ? '馬屋で乗り換え' : '足軽大将から乗れる'}）`;
  if (it.slot === 'gun') return '遠くの敵を撃つ。雨に弱く、弾込めに時間がかかる';
  if (it.slot === 'bow') return '遠くの敵へ山なりに矢を射る';
  const m = /（([^（）]*)）$/.exec(it.note || '');
  return m ? m[1] : it.slot === 'side' ? '速く斬れて、受け流しやすい' : '';
}

export function toiyaHtml(G) {
  const g = got; got = null;
  const T = tomoAlive(G), cap = tomoCap(G);
  const wage = T.reduce((a, t) => a + ((TOMO[t.kind] || {}).wage || 0), 0);
  const roku = (RANKS[G.rank] || RANKS[0]).roku || 1;
  const ride = ladderStep(G) >= 2;
  const horses = G.horses || [];
  const cur = (G.horse || {}).id || 'tsukikage';
  const delta = g && g.d ? `<em class="ty-delta ${g.d < 0 ? 'dn' : 'up'}">${g.d < 0 ? '−' : '＋'}${zeni(Math.abs(g.d))}</em>` : '';
  const head = `<div class="ty-head" role="status"><span class="ty-money">${COIN}<span>所持金</span><b>${zeni(G.kan)}</b>${delta}</span>
    <span>禄 ${zeni(roku)}／戦${wage ? `　・　供の給金 −${zeni(wage)}／戦` : ''}</span>
    <span class="ty-more">戦を終えると、戦功・任務・討ち取り・分捕りに応じて褒美が出る</span>${cheapest(G)}</div>`;
  // 供
  const tomoNow = T.length ? `<div class="ty-tomo" aria-label="いまの供">${T.map((t) => `<div class="tt"><span>${esc(t.name)}<small>　${esc(tomoRoleName(t))}・${t.battles || 0}戦${t.kills ? `・${t.kills}人討つ` : ''}${t.wound ? '・手負い' : ''}・給金 ${zeni(TOMO[t.kind].wage)}／戦</small></span><button class="btn small" data-ty-fire="${t.id}" aria-label="${esc(t.name)}に暇を出す">暇を出す</button></div>`).join('')}</div>` : '<p class="note" style="margin:2px 0 8px">まだ供はいない。雇えば戦で自分のすぐ後ろについて戦う。</p>';
  // 身分が届く前の物は並べない（「身分が足りない」を見せない。tarapon 5周目）
  const tomoCards = Object.entries(TOMO).filter(([, d]) => !(d.minRank && G.rank < d.minRank)).map(([k, d]) => {
    const full = T.length >= cap;
    const w = (d.minRank && G.rank < d.minRank) ? why(G, d.hire, d.minRank) : full ? `連れて行けるのは${cap}人まで（身分が上がると増える）` : why(G, d.hire);
    const o = gotOf(g, 'tomo:' + k);
    return `<div class="item${o.cls}">${icon(k === 'teppo' ? 'gun' : k === 'yarimochi' ? 'spear' : 'man', o.stamp, k === 'teppo' ? 'gun:nami' : k === 'yarimochi' ? 'spear:su' : null)}<div class="n">${esc(d.name)}<small class="pr">雇い賃 ${zeni(d.hire)}</small></div>
      <div class="x"><span class="ty-can">戦で：${esc(fxOf(d, 'tomo'))}</span><span class="ty-note">${esc(d.note)}</span></div>
      <div class="a">${buyBtn('data-ty-hire', k, d.hire, d.name, '雇う', w)}<span class="ty-wage">毎戦 <b>${zeni(d.wage)}</b> の給金</span></div></div>`;
  }).join('');
  // 飛び道具
  const ranged = ['teppo', 'yumi'].filter((id) => G.owned.includes(id) || !(ITEMS[id].minRank && G.rank < ITEMS[id].minRank)).map((id) => {
    const it = ITEMS[id];
    const own = G.owned.includes(id);
    const w = own ? '' : why(G, it.cost, it.minRank);
    const o = gotOf(g, 'it:' + id);
    return `<div class="item ${own ? 'eq' : ''}${o.cls}">${icon(id === 'teppo' ? 'gun' : 'bow', o.stamp, id === 'teppo' ? 'gun:nami' : 'bow', 'it:' + id)}<div class="n">${esc(it.name)}<small class="pr">${zeni(it.cost)}</small></div>
      <div class="x"><span class="ty-can">戦で：${esc(fxOf(it))}</span>${hint(G, 'gun')}</div>
      <div class="a">${own ? `<div class="ty-acts"><span class="ty-own">もう持っている</span>${sellBtn('data-ty-sell', id, it.cost, it.name)}</div>` : buyBtn('data-ty-buy', id, it.cost, it.name, '買う', w)}</div></div>`;
  }).join('');
  // 馬（分捕り馬は買えないので並べない）。買っても乗る馬は替えない（乗り換えは馬屋で）
  const horseCards = Object.entries(HORSES).filter(([, h]) => !h.spoil).map(([id, h]) => {
    const own = horses.includes(id) && (id !== 'tsukikage' || ride);
    const nm = h.grade && h.grade !== h.name ? `${h.grade}「${h.name}」` : h.name;
    let act;
    if (id === 'tsukikage' && !ride) act = '<span class="ty-own">足軽大将になると賜る</span>';
    else if (own) act = `<div class="ty-acts"><span class="ty-own">${cur === id ? 'もう持っている（乗っている）' : 'もう持っている（馬屋で乗り換え）'}</span>${cur !== id && h.cost ? sellBtn('data-ty-hsell', id, h.cost, nm) : ''}</div>`;
    else { const w = why(G, horsePrice(G, h)); act = buyBtn('data-ty-horse', id, horsePrice(G, h), nm, '買う', w); }
    const o = gotOf(g, 'h:' + id);
    return `<div class="item ${own ? 'eq' : ''}${o.cls}">${icon('horse', o.stamp, 'horse:' + id, 'h:' + id)}<div class="n">${esc(nm)}<small class="pr">${id === 'tsukikage' ? '賜り物' : zeni(horsePrice(G, h))}</small></div>
      <div class="x"><span class="ty-can">戦で：${esc(fxOf(h, 'horse', ride))}</span><span class="ty-note">${esc(h.kind)}。${esc(h.note)}</span>${hint(G, 'horse')}</div>
      <div class="a">${act}</div></div>`;
  }).join('');
  // 槍・刀・具足（着けていない買った物は売れる）
  const SLOT = { weapon: '槍', side: '刀', hat: '兜・笠', body: '胴', arm: '籠手', thigh: '佩楯', shin: '脛当', coat: '陣羽織' };
  const gear = Object.entries(ITEMS).filter(([id, it]) => it.cost && SLOT[it.slot] && (G.owned.includes(id) || !(it.minRank && G.rank < it.minRank))).map(([id, it]) => {
    const own = G.owned.includes(id);
    const worn = G.equip && G.equip[it.slot] === id;
    const w = own ? '' : why(G, it.cost, it.minRank);
    const o = gotOf(g, 'it:' + id);
    return `<div class="item ${own ? 'eq' : ''}${o.cls}">${icon(it.look === 'jingasa' || /笠/.test(it.name) ? 'kasa' : SLOT_IC[it.slot], o.stamp, shotOf(id, it), 'it:' + id)}<div class="n">${esc(it.name)}<small>${SLOT[it.slot]}</small><small class="pr">${zeni(it.cost)}</small></div>
      <div class="x"><span class="ty-can">戦で：${esc(fxOf(it))}</span><span class="ty-note">${esc(it.slot === 'side' ? '速く斬れて、受け流しやすい' : it.note)}</span></div>
      <div class="a">${own ? `<div class="ty-acts"><span class="ty-own">${worn ? 'もう持っている（身につけている）' : (it.slot === 'side' ? 'もう持っている（武具屋で持ち替える）' : 'もう持っている（武具屋で着ける）')}</span>${worn || it.slot === 'side' ? '' : sellBtn('data-ty-sell', id, it.cost, it.name)}</div>` : buyBtn('data-ty-buy', id, it.cost, it.name, '買う', w)}</div></div>`;
  }).join('');
  return `${styleOnce('ty', CSS)}<div class="toiya${K783 ? ' k783' : ''}"><div class="ty-noren" aria-hidden="true"><i>${isEn() ? 'Merchant' : '問'}</i><i></i><i>${isEn() ? 'Shop' : '屋'}</i></div>${head}<div id="ty-cf"></div>${prep(G)}${rise(G)}
    <div class="ty-sec" id="ty-tomo"><h3>供（ともの者）</h3><small>連れて行ける数 ${T.length}／${cap}人</small></div>${tomoNow}${hint(G, 'tomo') ? `<p class="note">${hint(G, 'tomo')}</p>` : ''}<div class="items">${tomoCards}</div>
    ${ranged ? `<div class="ty-sec"><h3>飛び道具</h3><small class="more">槍・刀と持ち替えて使う</small></div><div class="items">${ranged}</div>` : ''}
    ${ride ? `<div class="ty-sec"><h3>馬</h3></div><div class="items">${horseCards}</div>` : ''}
    <div class="ty-sec"><h3>槍・刀・具足</h3><small class="more">買った物は武具屋で着け替える。着けていない物は半値で売れる</small></div><div class="items">${gear}</div>
  </div>`;
}

// いまの銭で買える物・雇える供があるか（札の印に使う）
export function toiyaCheap(G) {
  if (tomoAlive(G).length < tomoCap(G) && Object.values(TOMO).some((d) => d.hire <= (G.kan || 0) && !(d.minRank && G.rank < d.minRank))) return true;
  return Object.entries(ITEMS).some(([id, it]) => it.cost && !G.owned.includes(id) && !why(G, it.cost, it.minRank))
    || Object.entries(HORSES).some(([id, h]) => horsePrice(G, h) && !h.spoil && !(G.horses || []).includes(id) && !why(G, horsePrice(G, h)));
}

// 所持金の半分を超える買い物は、確かめの札を挟む（991）
function sure(G, cost, name, confirm, go, button, label = '買う') {
  const box = button?.nextElementSibling || document.getElementById('ty-cf');
  if (!confirm || !box || cost <= (G.kan || 0) / 2) { go(); return; }
  confirm(box, `${name}を${zeni(cost)}で${label}。`, `${name}を ${zeni(cost)}で${label}`, go, { noLabel: 'やめる', sub: `所持金の半分を超える買い物です（買うと残り ${zeni((G.kan || 0) - cost)}）。` });
  box.scrollIntoView?.({ block: 'nearest' });
}
// 釦をつなぐ。done(知らせ, 音, 焦点を戻す釦の選び方) で保存して描き直す
// confirm(箱, 文, 決める字, 決めた時) は取り消せない操作の確かめ（screens.js の confirmBox）
export function toiyaBind(G, done, confirm) {
  // K783：まだ撮っていない品を順に撮って、線の絵と替える（撮るのは一度だけ。次からは覚えた絵を最初から出す）
  document.querySelectorAll('.toiya [data-shot]').forEach((sp) => {
    if (sp.querySelector('img')) return;
    itemShot(sp.dataset.shot).then((u) => { const s = u && sp.isConnected && sp.querySelector('svg:not(.ty-rot)'); if (s) s.outerHTML = `<img src="${u}" alt="">`; });
  });
  // K784：品の絵を押すと、その品を着た・持った本人を 3D で（買う前に試す。指で回せる）
  document.querySelectorAll('.toiya [data-ty-try]').forEach((b) => {
    const nm = () => (b.closest('.item')?.querySelector('.n')?.firstChild?.textContent || '').trim();
    b.setAttribute('aria-label', isEn() ? 'Try it on in 3D' : `${nm()}を着た姿を見る`);   // 英語の名は描いた後に訳されるので、英語は名を入れない
    b.onclick = () => tryOn(G, b.dataset.tyTry, nm(), b);
  });
  // 支度：兵糧と酒を組に配る（戦の始めの組の士気 +10。宿の振る舞いと同じ効き目）
  document.querySelectorAll('[data-ty-prep="feast"]').forEach((b) => b.onclick = () => {
    if (G.feast || G.rank < 1 || (G.kan || 0) < FEAST) return;
    sure(G, FEAST, '兵糧と酒', confirm, () => {
      if (G.feast || G.rank < 1 || (G.kan || 0) < FEAST) return;
      addKan(G, -FEAST);
      spendLog(G, '兵糧と酒', FEAST);
      G.feast = true;
      got = { k: 'prep', s: '配った', d: -FEAST };
      done('兵糧と酒を組に配った（戦の始めの組の士気 +10）', 'merit');
    }, b, '配る');
  });
  // 上役への付け届け：一つの城下で一度だけ。上役の評価 +5（50に届かないと出世できない）
  document.querySelectorAll('[data-ty-gift]').forEach((b) => b.onclick = () => {
    if (G.giftAt === G.battle || (G.kan || 0) < GIFT) return;
    sure(G, GIFT, '上役への付け届け', confirm, () => {
      if (G.giftAt === G.battle || (G.kan || 0) < GIFT) return;
      addKan(G, -GIFT);
      spendLog(G, '上役への付け届け', GIFT);
      G.giftAt = G.battle;
      G.superior = Math.min(100, (G.superior ?? 50) + 5);
      got = { k: 'gift', s: '届けた', d: -GIFT };
      done(`付け届けをした（上役の評価 ${G.superior}）`, 'merit');
    }, b, '贈る');
  });
  // 支度の「雇う」：供の棚へ
  document.querySelectorAll('[data-ty-go]').forEach((b) => b.onclick = () => { const el = document.getElementById(b.dataset.tyGo); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  document.querySelectorAll('[data-ty-hire]').forEach((b) => b.onclick = () => {
    const d = TOMO[b.dataset.tyHire];
    if (!d || (G.kan || 0) < d.hire || tomoAlive(G).length >= tomoCap(G) || (d.minRank && G.rank < d.minRank)) return;
    sure(G, d.hire, d.name, confirm, () => {
      if (!d || (G.kan || 0) < d.hire || tomoAlive(G).length >= tomoCap(G) || (d.minRank && G.rank < d.minRank)) return;
      addKan(G, -d.hire);
      spendLog(G, `${d.name}の雇い賃`, d.hire);
      G.tomo = G.tomo || [];
      const t = newTomo(G, b.dataset.tyHire);
      G.tomo.push(t);
      got = { k: 'tomo:' + b.dataset.tyHire, s: '雇った', d: -d.hire };
      done(`${d.name}の${t.name}を雇った（給金 ${zeni(d.wage)}／戦）`, 'merit', `[data-ty-fire="${t.id}"]`);
    }, b, '雇う');
  });
  document.querySelectorAll('[data-ty-buy]').forEach((b) => b.onclick = () => {
    const id = b.dataset.tyBuy, it = ITEMS[id];
    if (!it || G.owned.includes(id) || (G.kan || 0) < it.cost || (it.minRank && G.rank < it.minRank)) return;
    sure(G, it.cost, it.name, confirm, () => {
    if (G.owned.includes(id) || why(G, it.cost, it.minRank)) return;
    addKan(G, -it.cost);
    spendLog(G, it.name, it.cost);
    G.owned.push(id);
    // 着ける物は、買ったらすぐ着ける（武具屋と同じ）
    if (G.equip && it.slot in G.equip && it.slot !== 'side') G.equip[it.slot] = id;
    got = { k: 'it:' + id, s: '買った', d: -it.cost };
    done(`${it.name}を買った`, 'merit', `[data-ty-sell="${id}"]`);
    }, b);
  });
  document.querySelectorAll('[data-ty-horse]').forEach((b) => b.onclick = () => {
    const id = b.dataset.tyHorse, h = HORSES[id];
    if (!h || h.spoil || (G.horses || []).includes(id) || (G.kan || 0) < horsePrice(G, h)) return;
    sure(G, horsePrice(G, h), h.name, confirm, () => {
    if ((G.horses || []).includes(id) || why(G, horsePrice(G, h))) return;
    addKan(G, -horsePrice(G, h));
    spendLog(G, h.name, horsePrice(G, h));
    // 買っても乗る馬は替えない（乗り換えは馬屋で。いまの馬の絆と名はそのまま）
    G.horses = [...(G.horses || ['tsukikage']), id];
    G.horseBonds = { ...(G.horseBonds || {}), [id]: (G.horseBonds || {})[id] || { id, bond: 0 } };
    got = { k: 'h:' + id, s: '買った', d: -horsePrice(G, h) };
    done(`${h.grade}「${h.name}」を買った${ladderStep(G) >= 2 ? '（馬屋で乗り換えられる）' : '（足軽大将になれば乗れる）'}`, 'neigh', `[data-ty-hsell="${id}"]`);
    }, b);
  });
  // 売る：半値。着けている物・乗っている馬は売れない（釦を出さない）
  document.querySelectorAll('[data-ty-sell]').forEach((b) => b.onclick = () => {
    const id = b.dataset.tySell, it = ITEMS[id];
    if (!it || !G.owned.includes(id) || (G.equip && G.equip[it.slot] === id)) return;
    addKan(G, sellPrice(it.cost));
    spendLog(G, `${it.name}を売る`, -sellPrice(it.cost));
    G.owned = G.owned.filter((x) => x !== id);
    got = { k: 'it:' + id, s: '売った', d: sellPrice(it.cost) };
    done(`${it.name}を${zeni(sellPrice(it.cost))}で売った`, 'ui');
  });
  document.querySelectorAll('[data-ty-hsell]').forEach((b) => b.onclick = () => {
    const id = b.dataset.tyHsell, h = HORSES[id];
    if (!h || !(G.horses || []).includes(id) || ((G.horse || {}).id || 'tsukikage') === id) return;
    addKan(G, sellPrice(h.cost));
    spendLog(G, `${h.name}を売る`, -sellPrice(h.cost));
    G.horses = G.horses.filter((x) => x !== id);
    if (G.horseBonds) delete G.horseBonds[id];
    got = { k: 'h:' + id, s: '売った', d: sellPrice(h.cost) };
    done(`${h.name}を${zeni(sellPrice(h.cost))}で売った`, 'neigh');
  });
  document.querySelectorAll('[data-ty-fire]').forEach((b) => b.onclick = () => {
    const t = (G.tomo || []).find((x) => x.id === b.dataset.tyFire);
    if (!t) return;
    const go = () => { G.tomo = G.tomo.filter((x) => x !== t); done(`${t.name}に暇を出した`, 'ui'); };
    // 取り消せないので、確かめの札で聞く
    const box = document.getElementById('ty-cf');
    if (confirm && box) confirm(box, `${t.name}（${TOMO[t.kind].name}）に暇を出しますか`, '暇を出す', go, { sub: '暇を出した供は戻りません。雇い直すには、また雇い賃がかかります。' });
    else go();
  });
}
