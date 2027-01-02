// 友達（kaito 12/14「友達追加にしよう。それで、その友達を戦を選んだ後のオプションで招待して、一緒にできるように」）
//   友達を足す：相手の ID を入れる（受け渡し所 POST /friends が二人の帳に互いを入れる）。外すこともできる。
//   帳は受け渡し所に uid ごとに置き、手元にも写す（risshin.friends は iCloud にも写る）。端末を替えても uid が戻れば同じ帳。
//   受け渡し所が無い・古い（404）・つながらない時は、手元の帳だけで続ける（招きは PeerJS の名で届くので止まらない）。
//   招く：戦の前の一枚の［友達を招待する］→ 友達の一覧から押す → 相手に札（net_invite.js の今の二人で出陣をそのまま使う）。
import './online/k1916_ol.js';
import { isEn } from './i18n.js';
import { myId, copyId, cleanName, ensureOwned, listenInvites, sendInvite, stopInvites, shareInvite, card, WHY, inviteKind } from './net_invite.js';

const T = (ja, en) => (isEn() ? en : ja);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'risshin.friends';
const MAX = 50;
const same = (a, b) => cleanName(a).toLowerCase() === cleanName(b).toLowerCase();

// ---- 手元の帳 ----
export function localFriends() {
  try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.map(cleanName).filter(Boolean).slice(0, MAX) : []; } catch (e) { return []; }
}
function saveLocal(a) {
  const out = [];
  for (const x of a) { const n = cleanName(x); if (n && !out.some((y) => same(y, n))) out.push(n); }
  try { localStorage.setItem(KEY, JSON.stringify(out.slice(0, MAX))); } catch (e) { /* 覚えられない端末：この回だけ */ }
  return out;
}

// ---- 受け渡し所 ----
async function api(body) {
  let base = '', uid = '';
  try { const M = await import('./online/net_match.js'); base = M.serverUrl(); uid = M.myUid(); } catch (e) { return null; }
  if (!base || typeof fetch === 'undefined') return null;
  try {
    const r = await fetch(base.replace(/^ws/, 'http') + '/friends', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ uid }, body)) });
    if (!r.ok) return null;   // 古い置き場（404）
    return await r.json();
  } catch (e) { return null; }
}
// 受け渡し所の帳と手元を合わせる。受け渡し所に無い手元の友達（つながらない時に足した）は送り直す
export async function syncFriends() {
  await ensureOwned();
  const r = await api({ op: 'list' });
  if (!r || !r.ok) return localFriends();
  const srv = r.list.map((x) => x.id);
  for (const id of localFriends()) {
    if (srv.some((y) => same(y, id))) continue;
    const a = await api({ op: 'add', id });
    if (a && a.ok) srv.push(a.id);
  }
  return saveLocal(srv);
}
// 足す。返す：{ ok, id } か { ok:false, why:'noid'|'self'|'full'|'bad' }
export async function addFriend(raw) {
  const id = cleanName(raw);
  if (!id) return { ok: false, why: 'bad' };
  if (same(id, myId())) return { ok: false, why: 'self' };
  await ensureOwned();
  const r = await api({ op: 'add', id });
  if (r && !r.ok && r.why !== 'bad') return r;
  const got = (r && r.ok && r.id) || id;
  saveLocal([got, ...localFriends().filter((x) => !same(x, got))]);
  return { ok: true, id: got };
}
export async function removeFriend(id) {
  saveLocal(localFriends().filter((x) => !same(x, id)));
  await api({ op: 'del', id });
}

// ---- 絵 ----
const PERSON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M3.5 22c0-5 3.8-8.6 8.5-8.6s8.5 3.6 8.5 8.6z" fill="currentColor"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const XMARK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const SEND = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 11.5L21 3l-6.5 18-3-7.5z" fill="currentColor"/></svg>';
// 招きの様子：送った（点が回る）・届いた（目）・断られた／いない（✕）
const ST = {
  send: '<i class="fs fs-wait" aria-hidden="true"><b></b><b></b><b></b></i>',
  got: '<svg class="fs" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" fill="none" stroke="var(--iro-moegi-2,#9fd18b)" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="var(--iro-moegi-2,#9fd18b)"/></svg>',
  ng: '<svg class="fs" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="var(--iro-shu-2,#e08a6a)" stroke-width="3" stroke-linecap="round"/></svg>',
};
// K1916 UI 画面7（aimi 12/31「ui全部今日中に改善して」）：見え方だけ。?k1916u7=0 で前
const U7 = !/[?&]k1916u7=0(&|$)/.test(globalThis.location?.search || '');
// パソコンの大きい画面では札の幅と字を大きく（前は幅 414px・字 14px が真ん中にぽつん）
const U7CSS = `<style>@media (min-width:1100px) and (min-height:600px){#tomo-card{width:min(620px,60vw)!important;max-width:none!important;font-size:18px;padding:24px}#tomo-card h2{font-size:28px}#tomo-card button,#tomo-card input{min-height:56px;font-size:19px}#tomo-card .why,#tomo-card .none,#tomo-card li{font-size:18px}}@media (max-height:460px){#tomo-card{width:min(600px,74vw)!important;max-width:none!important;font-size:18px}#tomo-card h2{font-size:24px}#tomo-card button,#tomo-card input{min-height:56px;font-size:19px}#tomo-card .why,#tomo-card .none,#tomo-card li{font-size:17px}}</style>`;
const CSS = `<style>#tomo-card .fl{list-style:none;margin:0 0 12px;padding:0;max-height:min(46vh,15em);overflow:auto}
#tomo-card .fl li{display:flex;gap:8px;align-items:center;margin:0 0 8px}
#tomo-card .fl .who{flex:1 1 auto;display:flex;gap:10px;align-items:center;justify-content:flex-start;padding:0 12px;text-align:left;letter-spacing:.06em;font-weight:bold;min-width:0;overflow:hidden}
#tomo-card .fl .who span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tomo-card .fl .who .fs{margin-left:auto;flex:none}
#tomo-card .fl .del{flex:0 0 44px;min-width:44px;padding:0;display:grid;place-items:center}
#tomo-card .fl .del.sure{flex-basis:auto;padding:0 10px;background:var(--iro-shu-4,#7a2f22);border-color:var(--iro-shu-2,#e08a6a)}
#tomo-card .addrow{display:flex;gap:8px;margin:0 0 4px}#tomo-card .addrow input{flex:1 1 auto;margin:0;min-width:0}
#tomo-card .addrow button{flex:0 0 auto;padding:0 14px;display:flex;gap:6px;align-items:center;justify-content:center}
#tomo-card .ico{display:inline-flex;gap:6px;align-items:center;justify-content:center}
#tomo-card .none{opacity:.75;text-align:center;margin:4px 0 12px}
#tomo-card .fs-wait{display:inline-flex;gap:3px}#tomo-card .fs-wait b{width:6px;height:6px;border-radius:50%;background:var(--iro-kin-2,#e9cf8a);animation:fsw 1s infinite}
#tomo-card .fs-wait b:nth-child(2){animation-delay:.2s}#tomo-card .fs-wait b:nth-child(3){animation-delay:.4s}
@keyframes fsw{0%,100%{opacity:.25}50%{opacity:1}}@media (prefers-reduced-motion:reduce){#tomo-card .fs-wait b{animation:none}}
@media (max-height:460px){#tomo-card{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);overflow:auto;padding:12px}#tomo-card h2{margin-bottom:6px}#tomo-card .fl{max-height:42vh}}</style>${U7 ? U7CSS : ''}`;
const meBtn = () => `<button type="button" id="tomo-me" class="ico" style="width:100%;margin:0 0 12px;letter-spacing:.12em" aria-label="${T('自分の ID・押すと写す', 'Your ID. Tap to copy')}">${PERSON}<b>${esc(myId())}</b></button>`;
const WHY_ADD = {
  noid: () => T('その ID は見つかりません。', 'That ID was not found.'),
  self: () => WHY.self(),
  full: () => T('友達は五十人までです。', 'You can have up to 50 friends.'),
  bad: () => T('友達の ID を入れてください。', "Enter your friend's ID."),
};

// ---- 友達の画面（ホームの［友達］） ----
//   back()：戻る。hooks：招きの受け口（この画面を開いている間も招きを受ける）
export function friendsScreen({ back, hooks } = {}) {
  const el = card(`${CSS}<h2>${T('友達', 'Friends')}</h2>
    ${meBtn()}
    <div class="addrow"><input id="tomo-to" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${T('友達の ID', "Friend's ID")}" aria-label="${T('友達の ID', "Friend's ID")}"><button type="button" class="go" data-k="add">${PLUS}${T('足す', 'Add')}</button></div>
    <p class="why" aria-live="polite"></p>
    <ul class="fl"></ul>
    <div class="row"><button type="button" data-k="back">${T('戻る', 'Back')}</button></div>`);
  el.dataset.idle = '1';   // 開いている間も招きの札は出せる
  const $ = (s) => el.querySelector(s), why = $('.why'), ul = $('.fl'), inp = $('#tomo-to'), add = $('[data-k=add]');
  $('[data-k=back]').onclick = () => { el.remove(); back?.(); };
  $('#tomo-me').onclick = () => copyId($('#tomo-me'));
  const draw = (list) => {
    if (!el.isConnected) return;
    ul.innerHTML = list.length ? list.map((id) => `<li><span class="who btn-like" style="min-height:44px;border:1px solid var(--iro-sumi-5,#6a5a3a);border-radius:6px;background:var(--iro-sumi-2,#1d1a15)">${PERSON}<span>${esc(id)}</span></span><button type="button" class="del" data-id="${esc(id)}" aria-label="${T(`${esc(id)} を外す`, `Remove ${esc(id)}`)}">${XMARK}</button></li>`).join('')
      : `<li class="none" style="display:block">${T('ID を入れて友達を足そう', 'Add a friend by ID')}</li>`;
    for (const b of ul.querySelectorAll('.del')) {
      b.onclick = async () => {
        // 取り消せない操作：一度目は「外す」の字に変え、二度目で外す
        if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = T('外す', 'Remove'); setTimeout(() => { if (b.isConnected && b.classList.contains('sure')) { b.classList.remove('sure'); b.innerHTML = XMARK; } }, 3000); return; }
        b.disabled = true; await removeFriend(b.dataset.id); draw(localFriends());
      };
    }
  };
  draw(localFriends());
  syncFriends().then(draw);
  if (hooks) listenInvites(hooks);
  add.onclick = async () => {
    if (add.disabled) return;
    const v = cleanName(inp.value);
    if (!v) { why.textContent = WHY_ADD.bad(); return; }
    add.disabled = true;
    const r = await addFriend(v);
    add.disabled = false;
    if (!el.isConnected) return;
    if (!r.ok) { why.textContent = (WHY_ADD[r.why] || WHY_ADD.bad)(); return; }
    inp.value = ''; why.textContent = '';
    draw(localFriends());
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add.onclick(); } });
  if (!('ontouchstart' in window)) inp.focus();
  return el;
}

// ---- 招く画面（戦の前の一枚の［友達を招待する］） ----
//   battle：{ id, name, index }。start(i, coop)・back()。from：招きの URL で来た時の招いた人の ID（友達に足して先頭に）
export function pickFriendsScreen({ battle, start, back, hooks, from }) {
  const el = card(`${CSS}<h2>${T(`友達を招く「${esc(battle.name)}」`, `Invite to "${esc(battle.name)}"`)}</h2>
    <ul class="fl"></ul>
    <p class="why" aria-live="polite"></p>
    <div class="row"><button type="button" data-k="share" class="ico">${SEND}${T('招きの文を送る', 'Send invite link')}</button><button type="button" data-k="add" class="ico">${PLUS}${T('友達を足す', 'Add friend')}</button></div>
    <div class="row" style="margin-top:8px"><button type="button" data-k="back">${T('戻る', 'Back')}</button></div>`);
  const $ = (s) => el.querySelector(s), why = $('.why'), ul = $('.fl'), bk = $('[data-k=back]');
  const room = 'tm' + Math.random().toString(36).slice(2, 10);
  let cancelled = false, went = false, box = null;
  const state = new Map();   // ID → 'send'|'got'|'ng'
  const sending = () => [...state.values()].some((v) => v === 'send' || v === 'got');
  el.dataset.idle = '1';   // 誰も招いていない間は、来た招きの札に替えてよい
  const leave = () => { cancelled = true; el.remove(); };
  bk.onclick = () => { leave(); back?.(); };
  $('[data-k=add]').onclick = () => { leave(); friendsScreen({ hooks, back: () => pickFriendsScreen({ battle, start, back, hooks }) }); };
  $('[data-k=share]').onclick = () => { shareInvite(battle).then((k) => { if (k === 'copied' && el.isConnected) why.textContent = T('招きの文を写しました。友達に送ってください。', 'Invite copied. Send it to your friend.'); }); };
  const goNow = () => { if (went || cancelled) return; went = true; el.remove(); start(battle.index, { role: 'host', room, kind: inviteKind() }); };
  const draw = (list) => {
    if (!el.isConnected) return;
    ul.innerHTML = list.length ? list.map((id) => `<li><button type="button" class="who" data-id="${esc(id)}" aria-label="${T(`${esc(id)} を招く`, `Invite ${esc(id)}`)}">${PERSON}<span>${esc(id)}</span>${ST[state.get(id)] || SEND}</button></li>`).join('')
      : `<li class="none" style="display:block">${T('まだ友達がいません', 'No friends yet')}</li>`;
    for (const b of ul.querySelectorAll('.who')) b.onclick = () => invite(b.dataset.id);
  };
  const invite = async (to) => {
    const s = state.get(to);
    if (s === 'send' || s === 'got' || went) return;
    state.set(to, 'send'); delete el.dataset.idle; draw(localFriends()); why.textContent = '';
    if (!box) {
      const own = await ensureOwned();
      if (cancelled) return;
      if (!own.ok) { state.set(to, 'ng'); draw(localFriends()); why.textContent = WHY.owned(); return; }
      box = listenInvites(hooks);
      if (!box) { state.set(to, 'ng'); draw(localFriends()); why.textContent = WHY.net(); return; }
    }
    bk.textContent = T('やめる', 'Stop');
    const r = await sendInvite(box, to, battle, { room, onGot: () => { if (!cancelled && !went) { state.set(to, 'got'); draw(localFriends()); } } });
    if (cancelled || went) return;
    if (r.ok) { goNow(); return; }
    state.set(to, 'ng'); draw(localFriends());
    if (r.why === 'taken') stopInvites();
    why.textContent = `${to}：${(WHY[r.why] || WHY.no)()}`;
    if (!sending()) { bk.textContent = T('戻る', 'Back'); el.dataset.idle = '1'; }
  };
  draw(localFriends());
  // 招きの URL で来た人：招いた人を友達に足し、すぐ押せるように
  (from ? addFriend(from).then(() => syncFriends()) : syncFriends()).then((l) => draw(l));
  listenInvites(hooks);
  return el;
}
