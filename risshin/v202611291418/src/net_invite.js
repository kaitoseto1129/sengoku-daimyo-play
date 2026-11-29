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
// 名前 → 受け口の名。大文字・小文字・全角半角の違いは同じ人に
export function boxId(name) {
  const s = cleanName(name).toLowerCase();
  let a = 0x811c9dc5, b = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ (c + 0x9e37), 0x85ebca6b) >>> 0; }
  return 'risshin-u-' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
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
  const n = myName();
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
  taken: () => T('その名前は使われています。別の名前にしてください。', 'That name is in use. Choose another.'),
  net: () => T('つながりません。通信を確かめてください。', 'Cannot connect. Check your network.'),
  self: () => T('自分の名前は招けません。', 'You cannot invite yourself.'),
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
export function inviteScreen({ battle, start, back, hooks }) {
  const el = card(`<h2>${T(`二人で出陣「${esc(battle.name)}」`, `Play "${esc(battle.name)}" together`)}</h2>
    <label for="tomo-me">${T('自分の名前', 'Your name')}</label><input id="tomo-me" maxlength="16" autocomplete="nickname" value="${esc(myName())}">
    <label for="tomo-to">${T('招く仲間の名前', "Friend's name")}</label><input id="tomo-to" maxlength="16" autocomplete="off">
    <p class="why" aria-live="polite"></p>
    <div class="row"><button type="button" class="go" data-k="send">${T('招きを送る', 'Send invite')}</button><button type="button" data-k="back">${T('戻る', 'Back')}</button></div>`);
  const $ = (s) => el.querySelector(s), why = $('.why'), go = $('[data-k=send]');
  let sending = false, cancelled = false;
  $('[data-k=back]').onclick = () => { cancelled = true; el.remove(); back?.(); };
  if (!myName()) $('#tomo-me').focus(); else $('#tomo-to').focus();
  go.onclick = async () => {
    if (sending) return;
    const me = cleanName($('#tomo-me').value), to = cleanName($('#tomo-to').value);
    if (!me) { why.textContent = T('自分の名前を入れてください。', 'Enter your name.'); return; }
    if (!to) { why.textContent = T('仲間の名前を入れてください。', "Enter your friend's name."); return; }
    if (me !== myName()) { saveName(me); }
    const box = listenInvites(hooks);
    if (!box) { why.textContent = WHY.net(); return; }
    sending = true; go.disabled = true;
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
