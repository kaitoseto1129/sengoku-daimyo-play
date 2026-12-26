// 12/19 F44（K564・K576 の④「落ちる回数0」を実機で数える・?f44crashlog=1 で入・既定は切）：頁がきれいに閉じなかった回（pagehide の印を消さないまま
//   次に開いた＝記憶切れで WebContent が消された・アプリが殺された・タブが捨てられた）を、その時の戦・戦の時刻・段・記憶の目安と一緒に IndexedDB へ一行ずつ残す。
//   画面には何も出さない（字を足さない決まり）。読むのは道具・開発の口だけ：
//     await window.__f44crashlog.read()   → 一覧（古い順）     await window.__f44crashlog.count() → 回数     window.__f44crashlog.clear() → 消す
//     ?f44crashdump=1 を付けて開くと、一覧を console へ一度出す（Safari の Web インスペクタ・CDP の Runtime で読める）
//   印（localStorage f44-open）は開いた時に置き、五秒ごとに今の戦の様子へ書き替え、pagehide で消す（bfcache から戻った時 pageshow で置き直す）。
//   ゲームが自分で頁を読み直す時（落ちた後の続き・描く力を失った時）は pagehide が来るので数えない。
const ON = typeof location !== 'undefined' && /[?&]f44crashlog=1(&|$)/.test(location.search);
const KEY = 'f44-open', DB = 'risshin-crashlog', ST = 'log';
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise((ok) => {
    try {
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => { try { q.result.createObjectStore(ST, { autoIncrement: true }); } catch (e) { /* ある */ } };
      q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); q.onblocked = () => ok(null);
    } catch (e) { ok(null); }
  });
  return dbP;
}
const tx = (mode, f) => db().then((d) => new Promise((ok) => { if (!d) return ok(null); try { const t = d.transaction(ST, mode); const r = f(t.objectStore(ST)); t.oncomplete = () => ok(r && 'result' in r ? r.result : null); t.onerror = () => ok(null); } catch (e) { ok(null); } }));
function now() {
  const g = typeof window !== 'undefined' ? window.__game : null, b = g && g.battle;
  const M = typeof window !== 'undefined' && window.__memGuard && window.__memGuard.last;
  const pm = typeof performance !== 'undefined' && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
  return {
    at: Date.now(), ua: (typeof navigator !== 'undefined' ? navigator.userAgent : '').slice(0, 120),
    battle: b ? (b.def && (b.def.key || b.def.id)) || null : null, t: b ? Math.round(b.t) : null, step: b ? (b._cpStep ?? null) : null,
    town: !!(g && g.inTown), mem: M ? { cpu: M.cpu, gpu: M.gpu, obj: M.obj, geo: M.geoN, heap: M.heap ?? null, p: M.p ?? null } : null, jsMB: pm,
  };
}
function mark() { try { localStorage.setItem(KEY, JSON.stringify(now())); } catch (e) { /* 書けなければ数えない */ } }
export const F44CRASHLOG = ON;
export function installCrashLog() {
  if (!ON || typeof window === 'undefined') return;
  let prev = null;
  try { prev = localStorage.getItem(KEY); } catch (e) { prev = null; }
  if (prev) {
    let rec = null; try { rec = JSON.parse(prev); } catch (e) { rec = { at: null }; }
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) rec = { at: null };   // 12/25 I-3：null・数字でも一件と数えて印を置き直す
    rec.seen = Date.now(); rec.kind = 'unclean';
    tx('readwrite', (s) => s.add(rec));
  }
  mark();
  const iv = setInterval(mark, 5000);
  addEventListener('pagehide', () => { try { localStorage.removeItem(KEY); } catch (e) { /* noop */ } });
  addEventListener('pageshow', (e) => { if (e.persisted) mark(); });
  window.__f44crashlog = {
    read: () => tx('readonly', (s) => s.getAll()).then((v) => v || []),
    count: () => tx('readonly', (s) => s.count()).then((v) => v || 0),
    clear: () => tx('readwrite', (s) => s.clear()),
    stop: () => clearInterval(iv),
  };
  if (/[?&]f44crashdump=1(&|$)/.test(location.search)) window.__f44crashlog.read().then((v) => console.log('[f44crashlog]', JSON.stringify(v)));
}
