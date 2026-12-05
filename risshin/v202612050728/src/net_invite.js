// K735（kaito 11/27「他のプレイヤーをユーザーネームで招待したら、一緒にそのステージを攻略できるように」）
//   名前で招く → 招かれた札 → 一緒に入る → 二人で任務を進める（中身は net_coop.js の二人 Co-op・WebRTC）。
//   ソロでは読み込まない：ホームの［二人で出陣］を押した時と、名前を一度決めた人がホームを開いた時だけ読む。
//   受け渡し所の要らない作り：名前から決まる PeerJS の名（risshin-u-<名の写し>）で、ホームを開いている間だけ招きの受け口を立てる。
//     同じ名前の人が先に立っていれば、その名は使えない（「その名前は使われています」）。
//   試し：window.__inviteKind = 'bc' で同じブラウザの窓どうし（BroadcastChannel）。tools/net-invite.test.mjs が node で通す。
//   流れ：A［招きを送る］→ B に札 →［一緒に出陣する］→ 両方が同じ戦を始める（A＝ホスト・B＝客。部屋の名は招きに入れて渡す）。
import { isEn } from './i18n.js';
import { loadPeerJs } from './net_transport.js';

const NAME_KEY = 'risshin-tomo-name';
const ANSWER_MS = 60000;
const T = (ja, en) => (isEn() ? en : ja);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- 名前 ----
export const cleanName = (s) => String(s || '').normalize('NFKC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
export function myName() { try { return cleanName(localStorage.getItem(NAME_KEY)); } catch (e) { return ''; } }
function saveName(n) { try { localStorage.setItem(NAME_KEY, n); } catch (e) { /* 覚えられない端末でも、この回は招ける */ } }
// K740（kaito 11/29「自分の ID は、ホーム画面の右の足軽の上に出し、押したらコピーできる」）：
//   ID は受け口の名そのもの。名前を一度決めた人はその名前、まだの人は紛れない字（0/O・1/I を外す）六つを一度だけ作って覚える
const ID_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let tmpId = '';
export function myId() {
  const n = myName(); if (n) return n;
  if (!tmpId) { const a = new Uint32Array(6); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < 6; i++) a[i] = Math.random() * 1e9; } tmpId = Array.from(a, (v) => ID_ABC[v % ID_ABC.length]).join(''); }
  saveName(tmpId);
  return myName() || tmpId;
}
// 押したら写す。写せた時は釦の字を一秒半だけ「写しました」に（字の変わりで分かる）
export async function copyId(btn) {
  const id = myId(); let ok = false;
  try { await navigator.clipboard.writeText(id); ok = true; } catch (e) {
    try { const ta = document.createElement('textarea'); ta.value = id; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-99px;opacity:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e2) { /* 写せない端末：ID は見えている */ }
  }
  if (btn && ok) { const b = btn.querySelector('b') || btn, was = b.textContent; b.textContent = T('写しました', 'Copied'); setTimeout(() => { b.textContent = was; }, 1500); }
  return ok;
}
// K740 招きの URL：Web 版の URL に ?invite=自分の ID&battle=戦の id。その URL で開いた人は、その戦の札（戦いを始める・友達を招待する）まで案内される（main.js）
const WEB_URL = 'https://kaitoseto1129.github.io/sengoku-daimyo-play/risshin/';
export function inviteUrl(battleId) {
  let base = WEB_URL;
  try { if (location.protocol === 'https:' && /github\.io$/.test(location.hostname)) base = location.origin + location.pathname; } catch (e) { /* 決まった URL */ }
  return `${base}?invite=${encodeURIComponent(myId())}&battle=${encodeURIComponent(battleId || '')}`;
}
// 押した手の中で呼ぶ（iPhone の共有は押した直後でないと開かない）。端末の共有が無い・断られた時は写す。'shared'・'copied'・'' を返す
export function shareInvite(b) {
  const url = inviteUrl(b?.id), text = T(`「${b?.name || '戦国立身3D'}」に一緒に出陣しよう。自分の ID は ${myId()}`, `Join me in "${b?.name || ''}". My ID: ${myId()}`);
  const copy = async () => { try { await navigator.clipboard.writeText(`${text}\n${url}`); return 'copied'; } catch (e) { return ''; } };
  try {
    if (navigator.share) return navigator.share({ title: T('戦国立身3D', 'Sengoku Risshin 3D'), text, url }).then(() => 'shared', (e) => (e && e.name === 'AbortError' ? '' : copy()));
  } catch (e) { /* 共有が無い */ }
  return copy();
}
// 名前 → 受け口の名。大文字・小文字・全角半角の違いは同じ人に
export function boxId(name) {
  const s = cleanName(name).toLowerCase();
  let a = 0x811c9dc5, b = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ (c + 0x9e37), 0x85ebca6b) >>> 0; }
  return 'risshin-u-' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

// ---- 名前の持ち主（K738 オンラインの本の手1・11/30）----
//   受け渡し所（online/net_match.js の serverUrl）がある時だけ、POST /name { uid, name } で自分の ID を自分の uid に結ぶ。
//   ほかの人の物（409）なら、新しい ID を作り直して取る（三度まで）。受け渡し所が無い・つながらない・古い置き場（404）は今まで通り（止めない）。
async function claimName(name) {
  let base = '', uid = '';
  try { const M = await import('./online/net_match.js'); base = M.serverUrl(); uid = M.myUid(); } catch (e) { return { ok: true, why: 'none' }; }
  if (!base || typeof fetch === 'undefined') return { ok: true, why: 'none' };
  try {
    const r = await fetch(base.replace(/^ws/, 'http') + '/name', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid, name }) });
    return r.status === 409 ? { ok: false, why: 'taken' } : { ok: true, why: r.ok ? '' : 'none' };
  } catch (e) { return { ok: true, why: 'none' }; }
}
let ownP = null, ownFor = '';
export function ensureOwned() {
  const n = myId();
  if (ownP && ownFor === n) return ownP;
  ownFor = n;
  ownP = (async () => {
    if ((await claimName(n)).why !== 'taken') return { ok: true, id: n };
    for (let k = 0; k < 3; k++) {
      tmpId = ''; saveName(''); const id = myId();
      if ((await claimName(id)).why !== 'taken') { ownFor = id; return { ok: true, id, changed: true }; }
    }
    return { ok: false, why: 'owned' };
  })();
  return ownP;
}

// ---- 受け口（一つの名前に一つ） ----
//   onMsg(m, reply)：届いた招き。reply(答え) で招いた人へ返す
const kind = () => (typeof window !== 'undefined' && window.__inviteKind) || 'rtc';
export function openBox(name, onMsg, { kind: k = kind() } = {}) {
  const id = boxId(name);
  const B = { id, name, ready: false, err: null, closed: false, peer: null, ch: null };
  const waits = new Map();   // 送った招きの返事待ち（nonce → fn）
  if (k === 'bc') {
    B.ch = new globalThis.BroadcastChannel('risshin-inv-' + id);
    B.ch.onmessage = (e) => {
      const m = e.data; if (!m || typeof m !== 'object') return;
      if (m.t === 'ans') { const f = waits.get(m.re); if (f) { waits.delete(m.re); f(m); } return; }
      onMsg(m, (r) => { const c = new globalThis.BroadcastChannel('risshin-inv-' + m.box); c.postMessage(Object.assign({}, r, { t: 'ans', re: m.nonce })); c.close(); });
    };
    B.ready = true;
    B.send = (toName, m) => new Promise((done) => {
      const nonce = Math.random().toString(36).slice(2, 10);
      const lim = setTimeout(() => { waits.delete(nonce); done({ ok: false, why: 'offline' }); }, m.wait || ANSWER_MS + 5000);
      waits.set(nonce, (r) => { clearTimeout(lim); done(r); });
      const c = new globalThis.BroadcastChannel('risshin-inv-' + boxId(toName));
      c.postMessage(Object.assign({}, m, { box: id, nonce })); c.close();
    });
    B.close = () => { B.closed = true; for (const f of waits.values()) f({ ok: false, why: 'closed' }); waits.clear(); B.ch.close(); };
    return B;
  }
  // rtc：PeerJS の名で立つ。届いたつながりの最初の一つの便りが招き
  B.opened = (async () => {
    try { await loadPeerJs(); } catch (e) { B.err = 'script'; return false; }
    if (B.closed) return false;
    const opts = Object.assign({}, window.__swordPeerOpts || {});
    if (window.__netIce) opts.config = { iceServers: window.__netIce };
    return new Promise((ok) => {
      const p = B.peer = new window.Peer(id, opts);
      p.on('open', () => { B.ready = true; ok(true); });
      p.on('error', (e) => { const t = String((e && e.type) || e); if (!B.ready) { B.err = t; ok(false); } else if (t !== 'peer-unavailable') B.err = t; });
      p.on('connection', (c) => {
        c.on('data', (m) => { if (m && typeof m === 'object' && m.t === 'inv') onMsg(m, (r) => { try { c.send(Object.assign({}, r, { t: 'ans' })); } catch (e2) { /* 切れた */ } setTimeout(() => { try { c.close(); } catch (e3) { /* 片付け */ } }, 1500); }); });
      });
    });
  })();
  B.send = async (toName, m) => {
    if (!(await B.opened)) return { ok: false, why: B.err === 'unavailable-id' ? 'taken' : 'net' };
    return new Promise((done) => {
      let fin = false; const end = (r) => { if (fin) return; fin = true; clearTimeout(lim); B.peer.off?.('error', onErr); try { c.close(); } catch (e) { /* 片付け */ } done(r); };
      const lim = setTimeout(() => end({ ok: false, why: c.open ? 'noanswer' : 'offline' }), m.wait || ANSWER_MS + 5000);
      const c = B.peer.connect(boxId(toName), { reliable: true, serialization: 'json' });
      const onErr = (e) => { if (String((e && e.type) || e) === 'peer-unavailable') end({ ok: false, why: 'offline' }); };
      B.peer.on('error', onErr);
      c.on('open', () => c.send(Object.assign({}, m, { box: id })));
      c.on('data', (r) => { if (r && r.t === 'ans') end(r); });
      c.on('close', () => end({ ok: false, why: 'offline' }));
    });
  };
  B.close = () => { B.closed = true; try { B.peer && B.peer.destroy(); } catch (e) { /* 片付け */ } };
  return B;
}

// ---- 招く ----
//   battle：{ id, name }。返す：{ ok:true, room } か { ok:false, why:'offline'|'no'|'busy'|'nobattle'|'taken'|'net'|'self'|'noanswer'|'closed' }
export async function sendInvite(box, toName, battle) {
  if (boxId(toName) === box.id) return { ok: false, why: 'self' };
  const room = 'tm' + Math.random().toString(36).slice(2, 10);
  const r = await box.send(toName, { t: 'inv', from: box.name, room, bid: battle.id, bname: battle.name });
  return r && r.ok ? { ok: true, room } : { ok: false, why: (r && r.why) || 'no' };
}

// ---- 受ける側（ホームを開いている間） ----
//   hooks：{ indexOf(id) → 戦の番号か -1, busy() → 戦の中なら true, start(i, coop) }
let inbox = null, inboxHooks = null;
export function listenInvites(hooks) {
  inboxHooks = hooks;
  const n = myId();
  if (!n) return null;
  if (inbox && inbox.name === n && !inbox.closed && !inbox.err) return inbox;
  inbox?.close();
  inbox = openBox(n, (m, reply) => {
    const H = inboxHooks;
    if (!H || H.busy?.() || document.getElementById('tomo-card')) return reply({ ok: false, why: 'busy' });
    const i = H.indexOf(m.bid);
    if (i < 0) return reply({ ok: false, why: 'nobattle' });
    invitedCard(m, (yes) => {
      reply({ ok: !!yes, why: yes ? '' : 'no' });
      if (yes) setTimeout(() => H.start(i, { role: 'guest', room: m.room, kind: kind() }), 300);
    });
  });
  const me = inbox;
  ensureOwned().then((r) => {   // K738：ほかの人の名なら、その名の受け口は閉じ、新しい ID で開き直す
    if (inbox !== me) return;
    if (!r.ok) { me.close(); me.err = 'owned'; return; }
    if (r.id !== me.name) listenInvites(inboxHooks);
  });
  return inbox;
}
export function stopInvites() { inbox?.close(); inbox = null; }

// ---- 札 ----
const CSS = `#tomo-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;width:min(26em,calc(100vw - 32px));box-sizing:border-box;padding:16px;background:rgba(20,18,15,.97);color:#f1e9d8;border:1px solid #b8963e;border-radius:8px;font-size:16px;line-height:1.5}
#tomo-card h2{margin:0 0 10px;font-size:18px}#tomo-card p{margin:0 0 12px}#tomo-card label{display:block;font-size:14px;margin:0 0 4px}
#tomo-card input{box-sizing:border-box;width:100%;min-height:44px;margin:0 0 12px;padding:8px 10px;font-size:16px;background:#1d1a15;color:#f1e9d8;border:1px solid #8a7444;border-radius:6px}
#tomo-card .row{display:flex;gap:8px;flex-wrap:wrap}#tomo-card button{flex:1 1 8em;min-height:44px;font-size:16px;border-radius:6px;border:1px solid #b8963e;background:#2a241b;color:#f1e9d8;cursor:pointer}
#tomo-card button.go{background:#b8963e;color:#14120f;font-weight:bold}#tomo-card .why{color:#ffcf8a;min-height:1.5em}`;
function card(html) {
  document.getElementById('tomo-card')?.remove();
  const el = document.createElement('div');
  el.id = 'tomo-card'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<style>${CSS}</style>${html}`;
  document.body.appendChild(el);
  return el;
}
const WHY = {
  offline: () => T('相手は今いません。相手がホームを開いている時に招いてください。', 'They are not online. Invite them while their home screen is open.'),
  noanswer: () => T('返事がありませんでした。', 'No answer.'),
  no: () => T('断られました。', 'They said no.'),
  busy: () => T('相手は今、戦の中です。', 'They are in a battle now.'),
  nobattle: () => T('相手はこの戦をまだ選べません。相手と同じ家の編で招いてください。', 'They cannot pick this battle yet. Invite them from the same campaign.'),
  taken: () => T('この ID は別の画面で開いています。そちらを閉じてください。', 'This ID is open on another screen. Close it first.'),
  net: () => T('つながりません。通信を確かめてください。', 'Cannot connect. Check your network.'),
  self: () => T('自分の ID は招けません。', 'You cannot invite yourself.'),
  owned: () => T('ID を作れませんでした。少しして、もう一度押してください。', 'Could not make your ID. Try again in a moment.'),
  closed: () => T('やめました。', 'Stopped.'),
};

// 招かれた札。60秒で返事が無ければ断ったことにする
function invitedCard(m, answer) {
  const el = card(`<h2>${T('二人で出陣', 'Play together')}</h2>
    <p>${T(`${esc(m.from)} さんが「${esc(m.bname)}」に一緒に出陣しようと招いています。`, `${esc(m.from)} invites you to fight "${esc(m.bname)}" together.`)}</p>
    <div class="row"><button type="button" class="go" data-k="yes">${T('一緒に出陣する', 'Join the battle')}</button><button type="button" data-k="no">${T('断る', 'Decline')}</button></div>`);
  let done = false;
  const fin = (yes) => { if (done) return; done = true; clearTimeout(lim); el.remove(); answer(yes); };
  const lim = setTimeout(() => fin(false), ANSWER_MS);
  el.querySelector('[data-k=yes]').onclick = () => fin(true);
  el.querySelector('[data-k=no]').onclick = () => fin(false);
  el.querySelector('[data-k=yes]').focus();
}

// ホームの［二人で出陣］：自分の名前と相手の名前を入れて招く。battle：{ id, name, index }。start(i, coop)・back()
export function inviteScreen({ battle, start, back, hooks, shared, to: toId }) {
  const el = card(`<h2>${T(`二人で出陣「${esc(battle.name)}」`, `Play "${esc(battle.name)}" together`)}</h2>
    <label>${T('自分の ID（押すと写す）', 'Your ID (tap to copy)')}</label><button type="button" id="tomo-me" style="width:100%;margin:0 0 12px;font-weight:bold;letter-spacing:.12em"><b>${esc(myId())}</b></button>
    <label for="tomo-to">${T('友達の ID', "Friend's ID")}</label><input id="tomo-to" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false">
    <p class="why" aria-live="polite"></p>
    <div class="row"><button type="button" class="go" data-k="send">${T('招きを送る', 'Send invite')}</button><button type="button" data-k="back">${T('戻る', 'Back')}</button></div>`);
  const $ = (s) => el.querySelector(s), why = $('.why'), go = $('[data-k=send]');
  let sending = false, cancelled = false;
  $('[data-k=back]').onclick = () => { cancelled = true; el.remove(); back?.(); };
  $('#tomo-me').onclick = () => copyId($('#tomo-me'));
  if (toId) $('#tomo-to').value = cleanName(toId);
  $('#tomo-to').focus();
  // K740：共有の札が出せず写した時だけ一言（共有できた時は何も足さない）
  if (shared?.then) shared.then((k) => { if (k === 'copied' && why.isConnected && !why.textContent) why.textContent = T('招きの文を写しました。友達に送ってください。', 'Invite copied. Send it to your friend.'); });
  go.onclick = async () => {
    if (sending) return;
    const to = cleanName($('#tomo-to').value);
    if (!to) { why.textContent = T('友達の ID を入れてください。', "Enter your friend's ID."); return; }
    sending = true; go.disabled = true;
    const own = await ensureOwned();
    if (cancelled) return;
    if (!own.ok) { sending = false; go.disabled = false; why.textContent = WHY.owned(); return; }
    if (own.changed) $('#tomo-me b').textContent = own.id;
    const box = listenInvites(hooks);
    if (!box) { sending = false; go.disabled = false; why.textContent = WHY.net(); return; }
    why.textContent = T(`${to} さんの返事を待っています。`, `Waiting for ${to}...`);
    $('[data-k=back]').textContent = T('やめる', 'Stop');
    const r = await sendInvite(box, to, battle);
    sending = false; go.disabled = false; $('[data-k=back]').textContent = T('戻る', 'Back');
    if (cancelled) return;
    if (r.ok) { el.remove(); start(battle.index, { role: 'host', room: r.room, kind: kind() }); return; }
    if (r.why === 'taken') stopInvites();
    why.textContent = (WHY[r.why] || WHY.no)();
  };
}
