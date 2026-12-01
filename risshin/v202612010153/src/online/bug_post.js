// 不具合を受け渡し所へ（K212・クラウド kaito2 毎時 11/30）。count.js の数えが crash/・err/・slow/ を送る時に、同じ道を
//   オンラインの受け渡し所（server/online/src/bugbox.js の POST /bug）へも送る。GoatCounter の API の鍵が無くても作り手が読める。
//   受け渡し所の在り処が無ければ（ONLINE_SERVER が空）何もしない。遊び手は何も押さない。送れなくても遊べる。
// net_match.js は送る時だけ読む（始めの読み込みを重くしない）
const KIND = /^(crash|err|err-ext|slow|quit|battle)\//;
// K321（kaito2 毎時二 11/30）：どの戦のどこでやめたか（quit/）と、割る数の「始めた」（battle/）も送る。quit の秒は分に丸める（道の種類を増やさない）
const sent = { bug: 0, play: 0 };
export function bugPost(p) {
  try {
    p = String(p || '').replace(/^ev\//, '').replace(/^(quit\/[^/]+)\/(\d+)s$/, (m, a, s) => `${a}/${Math.round(+s / 60)}m`);
    if (!KIND.test(p)) return false;
    const k = /^(quit|battle)\//.test(p) ? 'play' : 'bug';
    if (sent[k] >= (k === 'play' ? 12 : 8)) return false;   // 一度の遊びで 落ち・エラー八つ・始めた・やめた十二まで
    sent[k]++;
    import('./net_match.js').then(({ serverUrl, myUid }) => {
      const ws = serverUrl();
      if (!ws || typeof fetch !== 'function') return;
      fetch(ws.replace(/^ws/, 'http') + '/bug', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: myUid(), p: p.slice(0, 120) }), keepalive: true }).catch(() => {});
    }).catch(() => {});
    return true;
  } catch (e) { return false; }
}
