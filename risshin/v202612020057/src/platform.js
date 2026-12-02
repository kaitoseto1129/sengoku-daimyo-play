// どの場（自分の頁・itch.io・Poki・CrazyGames ほか）で遊ばれているかを見て、課金と広告の作りを替える（kaito 12/01「もっと表面積を増やそう」）。
// 一つの zip を全部の Web の場に上げる。場は頁の置き場（hostname）で決まる。?platform=poki などで試せる。手順は docs/status/platforms.md
// 群：pay＝無料の4戦（稲生・桶狭間・森部・墨俣）の先を Stripe で買い切り（App Store の完全版と同じ値段）
//     ads＝全部の戦を開け、戦の終わりに場の SDK の広告（場の決まりで外の買い場を出せない所）
//     free＝全部の戦を開ける（場の側が広告を出す所・無料の入口として出す所）

// Stripe の Payment Link（kaito が Stripe で ¥800 の品を作って入れる）。空の間は Web の鍵は今まで通り掛けない。
// Payment Link の「支払い後」は「自分の頁へ移す」にして、行き先を <頁>?paid=stripe&cs={CHECKOUT_SESSION_ID} にする。
// verifyUrl：platforms/web/stripe_verify_worker.js を Cloudflare Workers に置いた口（空なら鍵の形だけを見る）
export const STRIPE = { link: '', verifyUrl: '' };
// GameDistribution の gameId（場で品を作ると出る。空の間は広告を出さない）
export const GD_GAME_ID = '';

const HOSTS = [
  ['poki', /(^|\.)poki(-gdn)?\.com$/],
  ['crazygames', /(^|\.)crazygames\.[a-z.]+$/],
  ['gamedistribution', /(^|\.)gamedistribution\.com$/],
  ['yandex', /(^|\.)(yandex\.[a-z.]+|playhop\.com)$/],
  ['itch', /(^|\.)(itch\.zone|itch\.io|hwcdn\.net)$/],
  ['newgrounds', /(^|\.)(ungrounded\.net|newgrounds\.com)$/],
  ['armorgames', /(^|\.)armorgames\.com$/],
  ['kongregate', /(^|\.)(konggames|kongregate)\.com$/],
  ['freem', /(^|\.)freem\.ne\.jp$/],
  ['plicy', /(^|\.)plicy\.net$/],
];
const GROUP = { web: 'pay', itch: 'pay', poki: 'ads', crazygames: 'ads', gamedistribution: 'ads', yandex: 'ads', newgrounds: 'free', armorgames: 'free', kongregate: 'free', freem: 'free', plicy: 'free' };

const q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();
export const PLATFORM = (() => {
  try {
    const o = q.get('platform') || window.__risshinPlatform;
    if (o && GROUP[o]) return o;
    const h = location.hostname || '';
    for (const [k, re] of HOSTS) if (re.test(h)) return k;
  } catch (e) {}
  return 'web';
})();
export const platformGroup = () => GROUP[PLATFORM] || 'free';
// 試し：?webpay=1 で Stripe の鍵が空でも買う札を出す（Gumroad の品へ落ちる）
const forcePay = q.get('webpay') === '1';
export const webPayOn = () => platformGroup() === 'pay' && (!!STRIPE.link || forcePay);
// 買う釦の行き先（同じ頁に戻れない iframe の場は新しいタブで開き、戻った頁の鍵を貼ってもらう）
export const stripeHref = () => (STRIPE.link ? `${STRIPE.link}${STRIPE.link.includes('?') ? '&' : '?'}client_reference_id=risshin_${PLATFORM}` : '');

// Stripe の鍵（Checkout の session id）を確かめる。verifyUrl があれば Stripe に聞き、無ければ形だけを見る
export async function verifyStripeKey(key) {
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,}$/.test(key)) return false;
  if (!STRIPE.verifyUrl) return true;
  const r = await fetch(`${STRIPE.verifyUrl}?cs=${encodeURIComponent(key)}`);
  if (!r.ok) throw new Error('verify');
  const j = await r.json();
  return j && j.paid === true;
}

// Stripe から戻った時（?paid=stripe&cs=…）：印を残し、ほかの端末で使う鍵を一度だけ見せる
async function stripeReturn() {
  const cs = q.get('cs');
  if (q.get('paid') !== 'stripe' || !cs) return;
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  let ok = false;
  try { ok = await verifyStripeKey(cs); } catch (e) { ok = false; }
  const el = document.createElement('div');
  el.setAttribute('role', 'dialog');
  el.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.84);padding:12px;box-sizing:border-box';
  el.innerHTML = `<div style="max-width:520px;width:100%;background:#1c1813;color:#f1e8d6;border:1px solid #8a7348;border-radius:8px;padding:14px 16px;font-size:15px;line-height:1.6">
    <p style="margin:0 0 6px;font-size:17px">${ok ? '完全版が開きました' : '購入を確かめられませんでした'}</p>
    <p style="margin:0 0 6px">${ok ? 'ほかの端末やほかの場では、この鍵を「買った鍵を入れる」に貼ってください。' : '少し後で、この鍵を「買った鍵を入れる」に貼ってください。'}</p>
    <input readonly value="${cs.replace(/[^A-Za-z0-9_]/g, '')}" style="display:block;box-sizing:border-box;width:100%;min-height:44px;padding:8px;font-size:14px;background:#14120f;color:#f1e8d6;border:1px solid #c2a25a;border-radius:4px">
    <button class="btn primary" style="min-height:44px;margin-top:10px;padding:0 16px">遊びにもどる</button></div>`;
  el.querySelector('button').onclick = () => el.remove();
  if (ok) { try { localStorage.setItem('risshin_full', '1'); localStorage.setItem('risshin_stripe_cs', cs); } catch (e) {} }
  const put = () => document.body.appendChild(el);
  if (document.body) put(); else addEventListener('DOMContentLoaded', put, { once: true });
}

// ── 場の SDK（読み込みの合図・遊びの始まりと終わり・戦の合間の広告）──
const loadScript = (src) => new Promise((ok, ng) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = ng; document.head.appendChild(s); });
let sdk = null;          // { loaded(), start(), stop(), ad() → Promise }
let lastAd = 0;
const AD_GAP = 180000;   // 広告は三分に一度まで（場の側でも間を空ける）

async function setupSdk() {
  const g = platformGroup();
  if (g !== 'ads') return;
  try {
    if (PLATFORM === 'poki') {
      await loadScript('https://game-cdn.poki.com/scripts/v2/poki-sdk.js');
      const P = window.PokiSDK; await P.init().catch(() => {});
      sdk = { loaded: () => P.gameLoadingFinished(), start: () => P.gameplayStart(), stop: () => P.gameplayStop(), ad: () => P.commercialBreak() };
    } else if (PLATFORM === 'crazygames') {
      await loadScript('https://sdk.crazygames.com/crazygames-sdk-v3.js');
      const C = window.CrazyGames.SDK; await C.init();
      sdk = { loaded: () => C.game.loadingStop(), start: () => C.game.gameplayStart(), stop: () => C.game.gameplayStop(),
        ad: () => new Promise((ok) => C.ad.requestAd('midgame', { adFinished: ok, adError: ok })) };
      try { C.game.loadingStart(); } catch (e) {}
    } else if (PLATFORM === 'gamedistribution') {
      if (!GD_GAME_ID) return;
      let done = null;
      window.GD_OPTIONS = { gameId: GD_GAME_ID, onEvent: (e) => { if (/SDK_GAME_START|AD_ERROR|ALL_ADS_COMPLETED/.test(e && e.name) && done) { const d = done; done = null; d(); } } };
      await loadScript('https://html5.api.gamedistribution.com/main.min.js');
      sdk = { loaded() {}, start() {}, stop() {}, ad: () => new Promise((ok) => { done = ok; try { window.gdsdk.showAd(); } catch (e) { done = null; ok(); } setTimeout(() => { if (done === ok) { done = null; ok(); } }, 60000); }) };
    } else if (PLATFORM === 'yandex') {
      await loadScript('/sdk.js');
      const Y = await window.YaGames.init();
      sdk = { loaded: () => Y.features && Y.features.LoadingAPI && Y.features.LoadingAPI.ready(),
        start: () => Y.features && Y.features.GameplayAPI && Y.features.GameplayAPI.start(), stop: () => Y.features && Y.features.GameplayAPI && Y.features.GameplayAPI.stop(),
        ad: () => new Promise((ok) => Y.adv.showFullscreenAdv({ callbacks: { onClose: ok, onError: ok, onOffline: ok } })) };
    }
  } catch (e) { sdk = null; }
}
const call = (k) => { try { sdk && sdk[k] && sdk[k](); } catch (e) {} };
export async function adBreak() {
  if (!sdk || Date.now() - lastAd < AD_GAP) return;
  lastAd = Date.now();
  const { duck } = await import('./audio.js');
  duck(true);
  try { await sdk.ad(); } catch (e) {}
  duck(false);
}

function wrap(obj, name, after) {
  const f = obj && obj[name];
  if (typeof f !== 'function') return;
  obj[name] = function (...a) { const r = f.apply(this, a); try { after.apply(this, a); } catch (e) {} return r; };
}
// main.js が遊びの支度の後に一度呼ぶ
export function initPlatform(game) {
  stripeReturn();
  if (platformGroup() !== 'ads') return;
  setupSdk().then(() => {
    call('loaded');
    wrap(game, 'startBattle', () => { if (!window.__memReloading) call('start'); });
    wrap(game, 'endBattle', () => { call('stop'); setTimeout(adBreak, 1500); });
    wrap(game, 'title', () => call('stop'));
  });
}
