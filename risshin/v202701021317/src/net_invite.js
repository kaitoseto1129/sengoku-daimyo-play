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
// K1376（kaito 12/23「自分の名前を変えたりできる枠」）：見せる名（部屋の席・戦で出る名）。ID（友を探す番号）は変えない
const DISP_KEY = 'risshin-disp-name';
export function dispName() { try { return cleanName(localStorage.getItem(DISP_KEY)).slice(0, 8); } catch (e) { return ''; } }
export function setDispName(n) { try { const v = cleanName(n).slice(0, 8); if (v) localStorage.setItem(DISP_KEY, v); else localStorage.removeItem(DISP_KEY); return v; } catch (e) { return ''; } }
function saveName(n) { try { localStorage.setItem(NAME_KEY, n); } catch (e) { /* 覚えられない端末でも、この回は招ける */ } }
// K740（kaito 11/29「自分の ID は、ホーム画面の右の足軽の上に出し、押したらコピーできる」）：
//   ID は受け口の名そのもの。名前を一度決めた人はその名前、まだの人は紛れない字（0/O・1/I を外す）六つを一度だけ作って覚える
const ID_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let tmpId = '';
// 12/14 友達：ID と受け渡し所の uid を risshin.me に写す（risshin. で始まる鍵は iCloud に写る＝端末を替えても同じ ID・同じ友達の帳に戻る）
const ME_KEY = 'risshin.me';
function adoptMe() {
  try { const m = JSON.parse(localStorage.getItem(ME_KEY) || 'null'); if (m && m.id) { saveName(cleanName(m.id)); if (m.uid && /^[A-Za-z0-9_-]{8,64}$/.test(m.uid)) localStorage.setItem('risshin_online_uid', m.uid); } } catch (e) { /* 写しが無い */ }
}
function writeMe(id, uid) { try { if (id && uid) localStorage.setItem(ME_KEY, JSON.stringify({ id, uid })); } catch (e) { /* 覚えられない */ } }
export function myId() {
  let n = myName(); if (n) return n;
  adoptMe(); n = myName(); if (n) return n;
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
    const me = async (id) => { try { const M = await import('./online/net_match.js'); writeMe(id, M.myUid()); } catch (e) { /* 写さない */ } };
    if ((await claimName(n)).why !== 'taken') { await me(n); return { ok: true, id: n }; }
    for (let k = 0; k < 3; k++) {
      tmpId = ''; saveName(''); try { localStorage.removeItem(ME_KEY); } catch (e) { /* 無い */ } const id = myId();
      if ((await claimName(id)).why !== 'taken') { ownFor = id; await me(id); return { ok: true, id, changed: true }; }
    }
    return { ok: false, why: 'owned' };
  })();
  return ownP;
}

// ---- 受け口（一つの名前に一つ） ----
//   onMsg(m, reply)：届いた招き。reply(答え) で招いた人へ返す
const kind = () => (typeof window !== 'undefined' && window.__inviteKind) || 'rtc';
export const inviteKind = kind;   // 12/14 友達の招く画面（net_friends.js）も同じ運び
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
  // rtc：PeerJS の名で立つ。
  // 12/08（kaito「ID UH472K から JD5EY6 へ招いても『相手は今いません』で届かない」）：前は招きをデータのつながり（WebRTC）の上で送っていたので、
  //   回線の組み合わせ（携帯の電波・会社の Wi-Fi など、中継 TURN の要る回線）では、つながりが開かずに六十五秒待って「いません」になっていた。
  //   今は招きと返事を PeerJS の受け渡し所の合図（つなぎの申し出の metadata）に載せて送る＝WebRTC が通らない回線でも届く。
  //   受け取った側はすぐ「届いた」（got）を返すので、送った側には「届いた・断られた・返事なし・いない」が分かる。
  //   受け口は切れたら（電波・裏へ回った・頁の開き直しで名がまだ残る unavailable-id）自分で立て直す（heal）。前の版の相手とも、データの上でも話せる。
  const FATAL = new Set(['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id', 'browser-incompatible', 'ssl-unavailable', 'invalid-id', 'invalid-key']);
  const seen = new Set();
  let tries = 0, healT = 0;
  const ansBack = (to, md) => {   // 合図に載せて返す（WebRTC が開かなくても届く）。申し出が出てから閉じる
    try { const c = B.peer.connect(to, { metadata: md, reliable: true, serialization: 'json' }); setTimeout(() => { try { c.close(); } catch (e) { /* 片付け */ } }, 8000); } catch (e) { /* 切れた：送った側は「返事なし」 */ }
  };
  const takeInv = (m, reply) => {
    if (!m || m.t !== 'inv' || (m.nonce && seen.has(m.nonce))) return;
    if (m.nonce) { seen.add(m.nonce); if (seen.size > 50) seen.delete(seen.values().next().value); }
    onMsg(m, reply);
  };
  const onConn = (c) => {
    const md = c.metadata;
    if (md && typeof md === 'object' && md.t === 'inv' && md.box) {
      setTimeout(() => { try { c.close(); } catch (e) { /* 片付け */ } }, 3000);
      ansBack(md.box, { t: 'got', re: md.nonce });
      takeInv(md, (r) => ansBack(md.box, Object.assign({}, r, { t: 'ans', re: md.nonce })));
      return;
    }
    if (md && typeof md === 'object' && (md.t === 'got' || md.t === 'ans')) {
      const f = waits.get(md.re); if (f) f(md);
      try { c.close(); } catch (e) { /* 片付け */ }
      return;
    }
    // 前の版の招き（データの上）
    c.on('data', (m) => takeInv(m, (r) => { try { c.send(Object.assign({}, r, { t: 'ans' })); } catch (e2) { /* 切れた */ } setTimeout(() => { try { c.close(); } catch (e3) { /* 片付け */ } }, 1500); }));
  };
  const start = () => new Promise((ok) => {
    try { B.peer?.destroy(); } catch (e) { /* 前の受け口 */ }
    const opts = Object.assign({}, window.__swordPeerOpts || {});
    if (window.__netIce) opts.config = { iceServers: window.__netIce };
    const p = B.peer = new window.Peer(id, opts);
    let first = true;
    p.on('open', () => { if (B.peer !== p) return; B.ready = true; B.err = null; tries = 0; if (first) { first = false; ok(true); } });
    p.on('connection', onConn);
    p.on('disconnected', () => { if (B.peer !== p) return; B.ready = false; if (!B.closed) setTimeout(() => { try { if (B.peer === p && p.disconnected && !p.destroyed) p.reconnect(); } catch (e) { /* heal が立て直す */ } }, 1000); });
    p.on('close', () => { if (B.peer === p) B.ready = false; });
    p.on('error', (e) => {
      if (B.peer !== p) return;
      const t = String((e && e.type) || e);
      if (t === 'peer-unavailable') return;   // 送る側の待ちが受ける
      if (FATAL.has(t) || !B.ready) { B.err = t; B.ready = false; }
      if (first) { first = false; ok(false); }
      B.heal(t === 'unavailable-id' ? 4000 : 2000);
    });
  });
  // 立て直し：消えた・名がまだ残っていた・受け渡し所から切れた受け口を、間を延ばしながら立て直す（閉じるまで）
  B.heal = (ms = 0) => {
    if (B.closed || healT) return;
    healT = setTimeout(() => {
      healT = 0;
      if (B.closed) return;
      const p = B.peer;
      if (p && !p.destroyed && p.open && !B.err) return;
      if (p && !p.destroyed && p.disconnected && B.err !== 'unavailable-id' && tries < 3) { tries++; try { p.reconnect(); } catch (e) { /* 下で作り直す */ } setTimeout(() => B.heal(5000), 6000); return; }
      tries++;
      B.opened = start();
      B.opened.then((o) => { if (!o) B.heal(Math.min(30000, 2000 * tries)); });
    }, ms);
  };
  B.opened = (async () => {
    try { await loadPeerJs(); } catch (e) { B.err = 'script'; return false; }
    if (B.closed) return false;
    return start();
  })();
  B.send = async (toName, m, { onGot } = {}) => {
    let up = await B.opened;
    if (!up && !B.closed && B.err !== 'script') { B.heal(0); await new Promise((r) => setTimeout(r, 2500)); up = await B.opened; }
    if (!up) return { ok: false, why: B.err === 'unavailable-id' ? 'taken' : 'net' };
    const to = boxId(toName), nonce = Math.random().toString(36).slice(2, 10);
    const msg = Object.assign({}, m, { box: id, nonce });
    return new Promise((done) => {
      let fin = false, got = false, c = null;
      const end = (r) => { if (fin) return; fin = true; clearTimeout(lim); clearTimeout(lim2); waits.delete(nonce); B.peer.off?.('error', onErr); try { c && c.close(); } catch (e) { /* 片付け */ } done(r); };
      const lim = setTimeout(() => end({ ok: false, why: got ? 'noanswer' : 'noreach' }), m.wait || ANSWER_MS + 5000);
      // 届いた印が二十秒来ず、データのつながりも開かない（前の版の相手でも開けば待つ）なら、届かなかった
      const lim2 = setTimeout(() => { if (!got && !(c && c.open)) end({ ok: false, why: 'noreach' }); }, m.reachMs || 20000);
      waits.set(nonce, (r) => {
        if (r.t === 'got') { if (!got) { got = true; try { onGot?.(); } catch (e) { /* 字を変えられなくても待つ */ } } return; }
        end(r);
      });
      const onErr = (e) => { if (String((e && e.type) || e) === 'peer-unavailable' && String((e && e.message) || '').includes(to)) end({ ok: false, why: 'offline' }); };
      B.peer.on('error', onErr);
      c = B.peer.connect(to, { metadata: msg, reliable: true, serialization: 'json' });
      c.on('open', () => { if (!got) c.send(msg); });   // 前の版の相手はデータの上で受ける
      c.on('data', (r) => { if (r && r.t === 'ans') end(r); });
    });
  };
  B.close = () => { B.closed = true; clearTimeout(healT); for (const f of waits.values()) f({ t: 'ans', ok: false, why: 'closed' }); waits.clear(); try { B.peer && B.peer.destroy(); } catch (e) { /* 片付け */ } };
  return B;
}

// ---- 招く ----
//   battle：{ id, name }。返す：{ ok:true, room } か { ok:false, why:'offline'|'no'|'busy'|'nobattle'|'taken'|'net'|'self'|'noanswer'|'closed' }
//   onGot：相手の画面に札が出た時（届いた）
export async function sendInvite(box, toName, battle, { onGot, room } = {}) {
  if (boxId(toName) === box.id) return { ok: false, why: 'self' };
  room = room || 'tm' + Math.random().toString(36).slice(2, 10);
  const r = await box.send(toName, { t: 'inv', from: box.name, room, bid: battle.id, bname: battle.name }, { onGot });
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
    if (!H || H.busy?.()) return reply({ ok: false, why: 'busy' });
    { const c = document.getElementById('tomo-card'); if (c && !c.dataset.idle) return reply({ ok: false, why: 'card' }); }   // 12/14：友達の画面（何も送っていない時）は札に替えてよい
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
    if (r.id !== me.name) { listenInvites(inboxHooks); try { const b = document.querySelector('#hub-id b'); if (b) b.textContent = r.id; } catch (e) { /* ホームが無い */ } }
  });
  // 12/08：受け口はホームでも戦の最中でも開けたまま。切れていれば十五秒ごと・表へ戻った時・電波が戻った時に立て直す
  if (!healOn && typeof window !== 'undefined') {
    healOn = true;
    const heal = () => { if (inbox && !inbox.closed && inbox.heal && !(typeof document !== 'undefined' && document.hidden)) inbox.heal(0); };
    setInterval(heal, 15000);
    try { document.addEventListener('visibilitychange', heal); window.addEventListener('online', heal); } catch (e) { /* 時の立て直しだけ */ }
  }
  return inbox;
}
let healOn = false;
export function stopInvites() { inbox?.close(); inbox = null; }

// ---- 札 ----
const CSS = `#tomo-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;width:min(26em,calc(100vw - 32px));box-sizing:border-box;padding:16px;background:rgba(var(--iro-sumi-c,20,18,15),.97);color:var(--iro-washi,#f1e9d8);border:1px solid var(--iro-kin,#b8963e);border-radius:8px;font-size:16px;line-height:1.5}
#tomo-card h2{margin:0 0 10px;font-size:18px}#tomo-card p{margin:0 0 12px}#tomo-card label{display:block;font-size:14px;margin:0 0 4px}
#tomo-card input{box-sizing:border-box;width:100%;min-height:44px;margin:0 0 12px;padding:8px 10px;font-size:16px;background:var(--iro-sumi-2,#1d1a15);color:var(--iro-washi,#f1e9d8);border:1px solid var(--iro-kin-4,#8a7444);border-radius:6px}
#tomo-card .row{display:flex;gap:8px;flex-wrap:wrap}#tomo-card button{flex:1 1 8em;min-height:44px;font-size:16px;border-radius:6px;border:1px solid var(--iro-kin,#b8963e);background:var(--iro-sumi-3,#2a241b);color:var(--iro-washi,#f1e9d8);cursor:pointer}
#tomo-card button.go{background:var(--iro-kin,#b8963e);color:var(--iro-sumi,#14120f);font-weight:bold}#tomo-card .why{color:var(--iro-kin-2,#ffcf8a);min-height:1.5em}`;
export function card(html) {   // 12/14 net_friends.js も同じ札を使う
  document.getElementById('tomo-card')?.remove();
  const el = document.createElement('div');
  el.id = 'tomo-card'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<style>${CSS}</style>${html}`;
  // K1325（テストプレイ：友達の札の外にホームの札が見えて押せ、押すと札が開いたまま次の画面に重なった）：札の外を暗くして押せなくし、外を押したら札の［戻る］と同じに閉じる。?k1325=0 で前
  if (!/[?&]k1325=0/.test(location.search)) {
    document.getElementById('tomo-bg')?.remove();
    const bg = document.createElement('div'); bg.id = 'tomo-bg'; bg.setAttribute('aria-hidden', 'true');
    bg.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(var(--iro-sumi-0-c,8,7,5),.6)';
    bg.addEventListener('click', () => el.querySelector('[data-k=back],[data-k=no],[data-k=cancel]')?.click());
    document.body.appendChild(bg);
    const mo = new MutationObserver(() => { if (!el.isConnected) { bg.remove(); mo.disconnect(); } });
    mo.observe(document.body, { childList: true });
  }
  document.body.appendChild(el);
  return el;
}
export const WHY = {
  offline: () => T('相手は今いません。相手がホームを開いている時に招いてください。', 'They are not online. Invite them while their home screen is open.'),
  noanswer: () => T('届きましたが、返事がありませんでした。', 'Delivered, but no answer.'),
  noreach: () => T('招きが届きませんでした。相手にゲームを開き直してもらい、もう一度送ってください。', 'The invite did not arrive. Ask them to reopen the game, then send again.'),
  card: () => T('相手は今、ほかの札を開いています。少しして送ってください。', 'They have another window open. Try again soon.'),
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
  const el = card(`<h2>${T('仲間と出陣', 'Play together')}</h2>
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
  const el = card(`<h2>${T(`仲間と出陣「${esc(battle.name)}」`, `Play "${esc(battle.name)}" together`)}</h2>
    <label>${T('自分の ID（押すと写す）', 'Your ID (tap to copy)')}</label><button type="button" id="tomo-me" style="width:100%;margin:0 0 12px;font-weight:bold;letter-spacing:.12em"><b>${esc(myId())}</b></button>
    <label for="tomo-to">${T('友達の ID（七人まで・間を空けて並べる）', "Friends' IDs (up to 7, separated by spaces)")}</label><input id="tomo-to" maxlength="128" autocomplete="off" autocapitalize="characters" spellcheck="false">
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
    // K837：友達は七人まで（間を空けて・読点・カンマで並べる）。同じ部屋へ一度に招き、一人でも受けたら出陣（遅れて受けた人も同じ部屋へ入る）
    const tos = [...new Set($('#tomo-to').value.split(/[\s,、，]+/).map(cleanName).filter(Boolean))].slice(0, 7);
    const to = tos.join('・');
    if (!tos.length) { why.textContent = T('友達の ID を入れてください。', "Enter your friend's ID."); return; }
    sending = true; go.disabled = true;
    const own = await ensureOwned();
    if (cancelled) return;
    if (!own.ok) { sending = false; go.disabled = false; why.textContent = WHY.owned(); return; }
    if (own.changed) $('#tomo-me b').textContent = own.id;
    const box = listenInvites(hooks);
    if (!box) { sending = false; go.disabled = false; why.textContent = WHY.net(); return; }
    why.textContent = T(`${to} さんの返事を待っています。`, `Waiting for ${to}...`);
    $('[data-k=back]').textContent = T('やめる', 'Stop');
    const room = 'tm' + Math.random().toString(36).slice(2, 10);
    let went = false;
    const goNow = () => { if (went || cancelled) return; went = true; el.remove(); start(battle.index, { role: 'host', room, kind: kind() }); };
    const rs = tos.map((t) => sendInvite(box, t, battle, { room, onGot: () => { if (!cancelled && !went && why.isConnected) why.textContent = T(`${t} さんに届きました。返事を待っています。`, `Delivered to ${t}. Waiting for an answer...`); } }).then((r) => { if (r.ok) goNow(); return r; }));
    const all = await Promise.all(rs);
    sending = false; go.disabled = false; $('[data-k=back]').textContent = T('戻る', 'Back');
    if (cancelled || went) return;
    const r = all.find((x) => x.why === 'taken') || all[0];
    if (r.why === 'taken') stopInvites();
    why.textContent = (WHY[r.why] || WHY.no)();
  };
}
