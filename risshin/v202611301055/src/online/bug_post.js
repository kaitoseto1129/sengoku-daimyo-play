// 不具合を受け渡し所へ（K212・クラウド kaito2 毎時 11/30）。count.js の数えが crash/・err/・slow/ を送る時に、同じ道を
//   オンラインの受け渡し所（server/online/src/bugbox.js の POST /bug）へも送る。GoatCounter の API の鍵が無くても作り手が読める。
//   受け渡し所の在り処が無ければ（ONLINE_SERVER が空）何もしない。遊び手は何も押さない。送れなくても遊べる。
// net_match.js は送る時だけ読む（始めの読み込みを重くしない）
const KIND = /^(crash|err|err-ext|slow)\//;
let sent = 0;
export function bugPost(p) {
  try {
    p = String(p || '').replace(/^ev\//, '');
    if (!KIND.test(p) || sent >= 8) return false;   // 一度の遊びで八つまで
    sent++;
    import('./net_match.js').then(({ serverUrl, myUid }) => {
      const ws = serverUrl();
      if (!ws || typeof fetch !== 'function') return;
      fetch(ws.replace(/^ws/, 'http') + '/bug', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: myUid(), p: p.slice(0, 120) }), keepalive: true }).catch(() => {});
    }).catch(() => {});
    return true;
  } catch (e) { return false; }
}
