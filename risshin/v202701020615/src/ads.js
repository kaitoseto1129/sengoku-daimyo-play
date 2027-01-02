// 勝った後だけ流れる広告（kaito 11/1）。戦の途中・負けた後・題やホームには出さない。一戦ごとに一回まで。
// 出すのはアプリの橋（webkit.messageHandlers.ads）に頼む形だけ。Web・Steam・自動の道具では何もしない。
// 『広告を消す』（月額の定期購読）を持っている人には出さない。完全版・豊臣編・徳川編を買った人には出す。docs/ads_1101.md
import { K1230KEI, ownsNoAds, canBuyInApp, buyProduct, confirmBuy, NOADS, NOADS_PID, FREE_BATTLES, priceFor, F75PAY } from './paywall.js';

const shown = new Set();
const bridge = () => { try { return window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.ads; } catch (e) { return null; } };
// 広告のあるアプリか（『広告を消す』の釦を出すかの目安）
// 定期購読は値段を見せずに売れない（3.1.2）。店の値段が届くまで釦を出さない
// K673⑥：月額の『広告を消す』は売らない（サブスク無し）。すでに持つ人の広告なしだけ残す
export const offerNoAds = () => false;
// 定期購読は値段・期間・自動の更新・解約の仕方を、買う前の札で見せてから頼む
export const buyNoAds = () => confirmBuy({
  title: `${NOADS.name}（${NOADS.price}）`, buy: `${NOADS.price}で広告を消す`,
  lines: F75PAY   // 12/23 F75：既定は切。購読の開示（請求の時・自動の更新・止め方）を足す
    ? ['勝った後の広告が出なくなります。戦の中には、もとから広告は出ません。', `お支払いは、購入を決めた時に${typeof window !== 'undefined' && window.__androidApp ? 'Google アカウント' : 'Apple ID'}へ請求されます。`, '1か月ごとに自動で更新します。止めない限り続きます。', typeof window !== 'undefined' && window.__androidApp ? '止める時は、更新の24時間前までに、端末の設定の「定期購入」から止めてください。' : '止める時は、更新の24時間前までに、「設定 > 自分の名前 > サブスクリプション」から止めてください。']
    : ['勝った後の広告が出なくなります。戦の中には、もとから広告は出ません。', '1か月ごとに自動で更新します。止める時は、端末の設定の「サブスクリプション」から解約できます。'],
  warn: '払った月の分は、途中で解約しても戻りません。',
  legal: true,   // 11/17 審査の点検（3.1.2）：定期購読は買う前の札に利用規約とプライバシーの置き場を出す
}).then((ok) => ok && buyProduct(NOADS_PID));

// 勝った後の結果の画面を閉じた所で呼ぶ。battleId は一戦ごとの印（同じ戦で二度は出さない）
export function showAfterWin(battleId) {
  const b = bridge();
  if (!b || ownsNoAds() || window.__autoplayUnlock || K1230KEI) return false;   // K1992（?k1230kei=1）：広告は無し
  const key = String(battleId ?? '');
  if (shown.has(key)) return false;
  shown.add(key);
  // 遊び始めの無料の四勝（稲生・桶狭間・森部・墨俣）では出さない。五勝目から（11/11 専門家1 の監査：
  // 入口の四戦は D1 を決める所で、墨俣の勝ちでは広告のすぐ後に完全版の札が出て、買う気を一番そいでいた。docs/experts_1111/producer.md）
  let wins = 0;
  try { wins = (+localStorage.getItem('risshin_ad_wins') || 0) + 1; localStorage.setItem('risshin_ad_wins', String(wins)); } catch (e) {}
  if (wins <= FREE_BATTLES) return false;
  try { b.postMessage({ op: 'show_after_win' }); return true; } catch (e) { return false; }
}
