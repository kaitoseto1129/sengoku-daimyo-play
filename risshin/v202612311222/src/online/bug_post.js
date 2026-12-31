// 不具合を受け渡し所へ（K212・クラウド kaito2 毎時 11/30）。count.js の数えが crash/・err/・slow/ を送る時に、同じ道を
//   オンラインの受け渡し所（server/online/src/bugbox.js の POST /bug）へも送る。GoatCounter の API の鍵が無くても作り手が読める。
//   受け渡し所の在り処が無ければ（ONLINE_SERVER が空）何もしない。遊び手は何も押さない。送れなくても遊べる。
// net_match.js は送る時だけ読む（始めの読み込みを重くしない）
const KIND = /^(crash|err|err-ext|slow|quit|battle)\//;
// K321（kaito2 毎時二 11/30）：どの戦のどこでやめたか（quit/）と、割る数の「始めた」（battle/）も送る。quit の秒は分に丸める（道の種類を増やさない）
const sent = { bug: 0, play: 0 };
export function appVer(g = globalThis) {
  if (/[?&]k212v=0\b/.test(g.location?.search || '')) return '';
  const v = String(g.__appVer || /\/v(\d{12})\//.exec(g.location?.pathname || '')?.[1] || '');
  return /^[0-9][0-9.]{0,15}$/.test(v) ? v : '';
}
// K212（kaito2 毎時二 12/03）：受け渡し所の在り処が空（deploy 前）の間の落ち・エラーを端末に二十まで貯め、在り処が入った後の最初の送りで一緒に送る。
//   同じ道は一つにまとめる。送ったら消す。localStorage が使えなければ何もしない（遊びは変わらない）。
const KEEP = 'risshin_bug_keep', KEEP_MAX = 20;
function keep(p) {
  try { const a = JSON.parse(localStorage.getItem(KEEP) || '[]'); if (!a.includes(p)) { a.push(p); localStorage.setItem(KEEP, JSON.stringify(a.slice(-KEEP_MAX))); } } catch (e) { /* noop */ }
}
function takeKept() {
  try { const a = JSON.parse(localStorage.getItem(KEEP) || '[]'); localStorage.removeItem(KEEP); return Array.isArray(a) ? a.filter((x) => typeof x === 'string' && KIND.test(x)).slice(-KEEP_MAX) : []; } catch (e) { return []; }
}
export function bugPost(p) {
  try {
    p = String(p || '').replace(/^ev\//, '').replace(/^(quit\/[^/]+)\/(\d+)s$/, (m, a, s) => `${a}/${Math.round(+s / 60)}m`);
    if (!KIND.test(p)) return false;
    // K212（12/29）：落ちの行の末に版を足す（/v_<版>）。版はアプリの組みが入れる globalThis.__appVer（1.13 など）か、公開の頁の置き場の印（/v2026…/）。
    //   どちらも無ければ足さない。?k212v=0 で前
    if (/^crash\//.test(p)) { const v = appVer(); if (v) p = `${p.slice(0, 120 - v.length - 3)}/v_${v}`; }
    const k = /^(quit|battle)\//.test(p) ? 'play' : 'bug';
    if (sent[k] >= (k === 'play' ? 12 : 8)) return false;   // 一度の遊びで 落ち・エラー八つ・始めた・やめた十二まで
    sent[k]++;
    import('./net_match.js').then(({ serverUrl, myUid }) => {
      const ws = serverUrl();
      if (!ws || typeof fetch !== 'function') { if (k === 'bug') keep(p); return; }   // 在り処が空の間は捨てずに貯める
      const url = ws.replace(/^ws/, 'http') + '/bug', uid = myUid();
      for (const q of [...takeKept(), p]) fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid, p: q.slice(0, 120) }), keepalive: true }).catch(() => {});
    }).catch(() => {});
    return true;
  } catch (e) { return false; }
}
