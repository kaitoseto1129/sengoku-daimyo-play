// App Store のレビューの窓を、ゲームの中で出す（kaito 10/17「アプリの中でレビューをお願いする仕組み」・11/2 勝った後だけ）
// 出すのは Apple の決まりの窓（SKStoreReviewController）だけ。星の数を誘ったり、ご褒美を付けたりしない（Apple の決まり）。
// 出す時：戦に勝って城下へ戻った時だけ。初めての戦・負けた後・練習では出さない。
// 回数：Apple の決まり（一年に三回まで）の中で、こちらも一年に三回まで・前に頼んでから 120 日は空ける。
// 待ちの印は保存に残す（戦の後に WKWebView を作り直しても消えない）。iOS のアプリの時だけ動く。
const KEY = 'risshin.reviewAsk';
const YEAR = 365 * 864e5, GAP = 120 * 864e5;
// 12/31 kaito「入れよう」（1.16・司令塔より）：一人に一度だけ。桶狭間の後と打ち死にの後は出さない。二勝目の後から。
//   ?k1231rv=1 の時だけ（既定で入れるのは 1.16 から＝その時この行を !/[?&]k1231rv=0/ に替える）。自前の札や字は作らない
const K1231RV = typeof location !== 'undefined' && /[?&]k1231rv=1(&|$)/.test(location.search);
// 12/25 I-2：控えが null・数字などなら空として扱う
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; } catch (e) { return {}; } };
const keep = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 保存が使えない時は出さない */ } };
const asks = (s, now) => (Array.isArray(s.asks) ? s.asks : s.at ? [s.at] : []).filter((t) => now - t < YEAR);
export function noteWin(G, ctx) {
  if (!G || G.practice) return;
  const s = load(), now = Date.now(), a = asks(s, now);
  s.wins = (s.wins || 0) + 1;
  // 初めての一回は『桶狭間の勝ち』か『初めての昇進』の後だけ（K637）。二回目からは二勝目以降、年三回・120 日空けの中で
  const first = !!(ctx && (ctx.id === 'okehazama' || ctx.promoted));
  s.pending = K1231RV
    ? !s.once && !(Array.isArray(s.asks) && s.asks.length) && s.wins >= 2 && ctx?.id !== 'okehazama'   // 一人に一度・二勝目から・桶狭間の後は出さない
    : (a.length ? s.wins >= 2 : first) && a.length < 3 && (!a.length || now - Math.max(...a) >= GAP);
  keep(s);
}
// 負けた・やめた時は待ちを消す（城下へ戻っても出さない）
export function noteLoss() {
  const s = load();
  if (s.pending) { s.pending = false; keep(s); }
}
// 12/31 K1993（?k1230uri=1 の墨俣の後）：同じ勝ちで買う札を出す時は、評価の窓とぶつけない。この勝ちの待ちを消して、次の勝ちで数え直す（年三回・120 日空けの数えは変えない）
export function holdForBuy() {
  const s = load();
  if (s.pending) { s.pending = false; s.heldForBuy = Date.now(); keep(s); }
}
export function maybeAskReview() {
  const s = load();
  if (!s.pending) return;
  const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.review;
  if (!h) return;
  s.pending = false;
  keep(s);
  setTimeout(() => {
    try {
      h.postMessage('ask');
      const now = Date.now(), t = load();
      t.asks = [...asks(t, now), now]; delete t.at; if (K1231RV) t.once = true; keep(t);
    } catch (e) { /* 次に */ }
  }, 2500);   // 勝った後の広告が閉じてから
}
