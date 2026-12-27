// 部屋（オンライン P0）：席・脈・hello/start。ソロでは読み込まない。
import { openTransport } from './net_transport.js';
const PULSE_MS = 1000, DEAD_MS = 4000;
// 主（host）だけが出す札。客は覚えた主の id から来た物だけを受ける
const HOST_ONLY = new Set(['welcome', 'start', 'full', 'snap', 'ev', 'end', 'pins', 'taken', 'pickres', 'pres', 'pmove', 'siege', 'lgo']);
// sides：席を東（0〜slots/2-1）と西（slots/2〜）に分ける（PvP 野戦・K317）。客は hello で side（0 東・1 西）を頼む
export function openSession({ role, room, kind = 'bc', slots = 2, general = null, sides = false, side = 0 }) {
  const tp = openTransport(kind, room, { host: role === 'host' });
  const host = role === 'host';
  const peers = new Map();   // id -> { slot, general, seen, alive }
  const on = { join: [], leave: [], start: [], msg: [] };
  const S = { host, id: tp.id, slot: host ? 0 : -1, peers, started: false, tp,
    on(ev, fn) { on[ev].push(fn); },
    send(m, to) { tp.send(m, to); } };
  const emit = (ev, a) => { for (const f of on[ev]) f(a); };
  if (host) peers.set(tp.id, { slot: 0, general, seen: Date.now(), alive: true });
  // 切れた席（alive が false）は空き。戻る人・代わりの人が入れる
  const takeSlot = (want = 0) => { const half = slots / 2, a = sides ? (want ? half : 0) : 0, b = sides ? (want ? slots : half) : slots; for (let s = a; s < b; s++) { let used = false; for (const p of peers.values()) if (p.slot === s && p.alive) used = true; if (!used) return s; } return -1; };
  // 客の覚える主の id。rtc は部屋の名で決まる（主が繋ぎ直しても同じ）。bc は最初の welcome か host の脈で覚え、
  //   その主が DEAD_MS 黙った後だけ、次に名乗った主へ替える。覚える前に来た主の札（start・taken は welcome より先に来る）は預かる
  let hostId = tp.hostId || null, hostSeen = Date.now();
  const held = [];
  const recv = (m) => {
    const now = Date.now();
    if (host) { if (HOST_ONLY.has(m.t)) return; }
    else {
      if (!tp.hostId && m.from !== hostId && (m.t === 'welcome' || (m.t === 'ping' && m.host)) && (!hostId || now - hostSeen > DEAD_MS)) {
        hostId = m.from; hostSeen = now;
        for (const h of held.splice(0)) if (h.from === hostId) recv(h);
      }
      if (m.from === hostId) hostSeen = now;
      else if (HOST_ONLY.has(m.t)) { if (!hostId && held.length < 50) held.push(m); return; }
    }
    if (m.t === 'hello' && host) {
      let p = peers.get(m.from);
      if (!p) {
        for (const q of peers.values()) if (m.key && q.key === m.key) p = q;   // 戻り：同じ合言葉
        const slot = p ? p.slot : takeSlot(m.side ? 1 : 0);
        if (slot < 0) { tp.send({ t: 'full' }, m.from); return; }
        if (p) { for (const [k, v] of peers) if (v === p) peers.delete(k); }
        p = { slot, general: m.general || null, key: m.key || null, seen: now, alive: true };
        peers.set(m.from, p);
        emit('join', { id: m.from, slot, back: !!m.key });
      }
      p.seen = now; p.alive = true;
      tp.send({ t: 'welcome', slot: p.slot, started: S.started }, m.from);
    } else if (m.t === 'welcome') { S.slot = m.slot; }
    else if (m.t === 'start') { S.started = true; emit('start', m); }
    else if (m.t === 'ping') { const p = peers.get(m.from); if (p) { p.seen = now; p.alive = true; } else if (!host && m.host && m.from === hostId) peers.set(m.from, { slot: 0, seen: now, alive: true }); }
    else emit('msg', m);
  };
  tp.onMessage(recv);
  const key = 'k' + Math.random().toString(36).slice(2, 8);
  S.side = side;
  if (!host) tp.send({ t: 'hello', general, key, side });
  const timer = setInterval(() => {
    tp.send({ t: 'ping', host });
    // 12/08：中継（net_transport の /coop）は相手がまだ来ていない間の便りを溜めないので、最初の hello が消えることがある。席をもらうまで毎秒送り直す
    if (!host && S.slot < 0) tp.send({ t: 'hello', general, key, side });
    const now = Date.now();
    for (const [id, p] of peers) if (id !== tp.id && p.alive && now - p.seen > DEAD_MS) { p.alive = false; emit('leave', { id, slot: p.slot }); }
  }, PULSE_MS);
  S.start = (extra) => { S.started = true; tp.send(Object.assign({ t: 'start', slots: [...peers.values()].map(p => ({ slot: p.slot, general: p.general })) }, extra || {})); };
  S.close = () => { clearInterval(timer); tp.close(); };
  return S;
}
