// どの場（自分の頁・itch.io・Poki・CrazyGames ほか）で遊ばれているかを見て、課金と広告の作りを替える（kaito 12/01「もっと表面積を増やそう」）。
// 一つの zip を全部の Web の場に上げる。場は頁の置き場（hostname）で決まる。?platform=poki などで試せる。手順は docs/status/platforms.md
// 12/02 kaito「俺のウェブサイトだけは全部遊べるように。ほかの一般公開は Stripe も含めてお金を取る・アプリと同じ値段」：
//   own＝kaito のサイト（kaitoseto1129.github.io をそのまま開いた時）は全部無料。itch.io の枠（?platform=itch）やほかの場に置いた写しは pay か ads
// 群：pay＝無料の4戦（稲生・桶狭間・森部・墨俣）の先を Stripe で買い切り（App Store の完全版と同じ値段）
//     ads＝全部の戦を開け、戦の終わりに場の SDK の広告（場の決まりで外の買い場を出せない所）
//     free＝全部の戦を開ける（場の側が広告を出す所・無料の入口として出す所）

// Stripe の Payment Link（kaito が Stripe で ¥800 の品を作って入れる）。空の間は Web の鍵は今まで通り掛けない。
// Payment Link の「支払い後」は「自分の頁へ移す」にして、行き先を <頁>?paid=stripe&cs={CHECKOUT_SESSION_ID} にする。
// verifyUrl：platforms/web/stripe_verify_worker.js を Cloudflare Workers に置いた口（払いを確かめる先。api も空なら何も開かず、link だけでは売らない）
export const STRIPE = { link: '', verifyUrl: '', api: '' };
// 12/24 F61 ?f61usd=1（既定は切・kaito のドル建ての決め待ち）：Stripe のドルの価格 ID の受け口。空＝未設定。請求の道（stripeBuy）はまだ読まない。
export const STRIPE_USD = { full: '', ch2: '', ch3: '', bundle: '' };
export const F61USD = typeof location !== 'undefined' && /[?&]f61usd=1/.test(location.search);
// api：platforms/web/stripe_verify_worker.js を置いた Worker の住所（platforms/web/stripe_setup.sh が書く）。入ると完全版・豊臣編・徳川編・全部入り・見た目の品の全部を
//   アプリと同じ値段で Stripe Checkout で売る（別の窓で払い、この頁は払いが済むのを Worker に聞いて開く。枠の中の場でも動く）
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
// 12/02：自分の頁（own）だけ無料。名の分からない置き場（web＝ほかの人の場に置いた写し）と、外の買い場を出せる場は pay。外の買い場を禁じる場（Poki・CrazyGames・GD・Yandex）は広告で取る
const GROUP = { own: 'free', web: 'pay', itch: 'pay', poki: 'ads', crazygames: 'ads', gamedistribution: 'ads', yandex: 'ads', newgrounds: 'pay', armorgames: 'pay', kongregate: 'pay', freem: 'pay', plicy: 'pay' };
export const OWN_HOSTS = ['kaitoseto1129.github.io'];
// ほかのサイトの枠の中か（itch.io などは自分の頁を枠で開く）
const foreignFrame = () => { try { return window.top !== window && window.top.location.hostname !== location.hostname; } catch (e) { return true; } };

const q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();
// 12/25 払いを確かめる先があり、売れる形の Payment Link か Worker が入っている時だけ「売る版」
const linkSells = () => !!(STRIPE.link && STRIPE.verifyUrl);
export const saleOn = () => !!(STRIPE.api || linkSells());
// 住所の試し用の指定が効くか。売る版では手元・内輪の置き場だけ
const devHost = () => { try { return /^(localhost|\[::1\]|0\.0\.0\.0|(127|10)(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|[a-z0-9-]+\.local)$/i.test(location.hostname); } catch (e) { return false; } };
export const testQueryOk = (selling = saleOn()) => !selling || devHost();
export const PLATFORM = (() => {
  try {
    const asked = q.get('platform');
    const o = (asked && (testQueryOk() || GROUP[asked] === 'pay') ? asked : null) || window.__risshinPlatform;
    if (o && GROUP[o]) return o;
    const h = location.hostname || '';
    for (const [k, re] of HOSTS) if (re.test(h)) return k;
    if (OWN_HOSTS.includes(h) && !o && !foreignFrame()) return 'own';
  } catch (e) {}
  return 'web';
})();
export const platformGroup = () => GROUP[PLATFORM] || 'free';
// 試し：?webpay=1 で Stripe の鍵が空でも買う札を出す（Gumroad の品へ落ちる）
const forcePay = q.get('webpay') === '1';
// 12/25 Payment Link は、払いを確かめる先（verifyUrl）がある時だけ売る（確かめられない物を売ると、払っても開かない。上の linkSells）
export const webPayOn = () => platformGroup() === 'pay' && (linkSells() || !!STRIPE.api || forcePay);
// Worker の Checkout で、全部の品をアプリと同じ値段で売れる時
export const stripeApiOn = () => platformGroup() === 'pay' && !!STRIPE.api;
// 買う釦の行き先（同じ頁に戻れない iframe の場は新しいタブで開き、戻った頁の鍵を貼ってもらう）
export const stripeHref = () => (linkSells() ? `${STRIPE.link}${STRIPE.link.includes('?') ? '&' : '?'}client_reference_id=risshin_${PLATFORM}` : '');

// Stripe の鍵（Checkout の session id）を verifyUrl に聞く。払い済みと答えた時だけ true。確かめる先が無ければ false、つながらない時は投げる。
// 12/25 支払いの確かめには ?旗=0 で前に戻す道を作らない（戻す旗が、そのまま確かめを飛ばす道になるため）
export async function verifyStripeKey(key) {
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,}$/.test(key) || !STRIPE.verifyUrl) return false;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(`${STRIPE.verifyUrl}?cs=${encodeURIComponent(key)}`, { signal: ctl.signal });
    if (!r.ok) throw new Error('verify');
    const j = await r.json();
    return !!j && j.paid === true;
  } finally { clearTimeout(t); }
}
// 鍵で開く品の ID（戻りの頁と「買った鍵を入れる」の両方）。Worker（api）があれば買った品だけ。Payment Link を売っている時は、Worker が知らない鍵を verifyUrl でも聞く（完全版）
export async function verifyStripeBuy(key) {
  if (STRIPE.api) {
    const pids = await verifyStripePids(key);
    if (pids.length || !linkSells()) return pids;
  }
  return (await verifyStripeKey(key)) ? ['jp.kaito.sengokurisshin.full'] : [];
}

// Worker で鍵を確かめ、開く品の ID を返す（払っていない・払い戻した物は []）。つながらない時は投げる
const STRIPE_KEYS = 'risshin_stripe_keys';
export async function verifyStripePids(key) {
  if (!STRIPE.api || !/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(key)) return [];
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(`${STRIPE.api}/verify?key=${encodeURIComponent(key)}`, { signal: ctl.signal });
    if (r.status === 429 || r.status >= 500) throw new Error('verify');
    const j = await r.json();
    const pids = r.ok && j && j.paid === true && Array.isArray(j.pids) ? j.pids : [];
    if (pids.length) try { const a = JSON.parse(localStorage.getItem(STRIPE_KEYS) || '[]'); if (!a.includes(key)) a.push(key); localStorage.setItem(STRIPE_KEYS, JSON.stringify(a.slice(-50))); } catch (e) {}
    return pids;
  } finally { clearTimeout(t); }
}
// 一つの品を Stripe で買う。払いが済めば { pids, key }、取りやめ・窓を閉じた・失敗は null
// 窓は押した時のうちに開く（後で開くとブラウザに止められる）。Stripe の画面は枠の中に出せないので必ず別の窓
// K583（12/04）：払いの頁を開けなかった時（Worker につながらない・答えが変）は 'checkout'。取りやめ（窓を閉じた）と分ける＝武具屋が「買えませんでした」を出せる
let stripeErr = null;
export const stripeLastError = () => stripeErr;
// F61（12/19・?f61resume=1・既定切）：払い終えた直後に頁を読み直しても、払った物が持ち物へ入る。checkout の id を保存し（risshin_pay_pending）、次の起動で paywall.js が verify して入れる
const F61RESUME = typeof location !== 'undefined' && /[?&]f61resume=1(&|$)/.test(location.search || '');
const PEND_KEY = 'risshin_pay_pending';
const pendRead = () => { try { const a = JSON.parse(localStorage.getItem(PEND_KEY) || '[]'); return Array.isArray(a) ? a.filter((x, i) => x && /^cs_(test|live)_/.test(x.id) && a.findIndex((y) => y && y.id === x.id) === i) : []; } catch (e) { return []; } };
const pendWrite = (a) => { try { if (a.length) localStorage.setItem(PEND_KEY, JSON.stringify(a.slice(-10))); else localStorage.removeItem(PEND_KEY); } catch (e) {} };
export const PAY_PENDING_MS = 24 * 3600e3;
export const payPendingList = () => (F61RESUME ? pendRead() : []);
export const payPendingAdd = (id, pid) => { if (F61RESUME) pendWrite([...pendRead().filter((x) => x.id !== id), { id, pid, t: Date.now() }]); };
export const payPendingDrop = (id) => { if (F61RESUME) pendWrite(pendRead().filter((x) => x.id !== id)); };
// 12/24 F64（K583・?f64stripe=1・既定は切）：英語の遊び手には Stripe の払いの画面と戻りの頁も英語にしてもらう（Worker に lang:'en' を送る）。Worker が古くても lang は読み捨てられるだけ
const F64STRIPE = typeof location !== 'undefined' && /[?&]f64stripe=1(&|$)/.test(location.search || '');
export async function stripeBuy(pid, { onWindow } = {}) {
  if (!stripeApiOn()) return null;
  stripeErr = null;
  let w = null;
  try { w = window.open('', '_blank'); if (w) w.document.write('<meta charset="utf-8"><p style="font:16px var(--iro-ji,) sans-serif;padding:24px">支払いの画面を開いています…</p>'); } catch (e) {}
  let s;
  try {
    const r = await fetch(`${STRIPE.api}/checkout`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pid, platform: PLATFORM, ...(F64STRIPE && document.documentElement.lang === 'en' ? { lang: 'en' } : {}) }) });
    s = await r.json();
    if (!r.ok || !s || !s.url || !/^cs_(test|live)_/.test(s.id)) throw new Error('checkout');
  } catch (e) { try { w && w.close(); } catch (_) {} stripeErr = 'checkout'; return null; }
  if (w && !w.closed) w.location.href = s.url; else w = window.open(s.url, '_blank');
  onWindow && onWindow(!!w, s.url);
  payPendingAdd(s.id, pid);
  // F61（12/19・?f61popup=1・既定切）：窓がどちらも開かず、窓の知らせ先も無い（武具屋の見た目の品）時は、30分の待ちに入らず「開けません」で戻す。前は押しても何も出ず、30分押し直せなかった
  if (!w && !onWindow && typeof location !== 'undefined' && /[?&]f61popup=1(&|$)/.test(location.search || '')) { stripeErr = 'checkout'; payPendingDrop(s.id); return null; }
  // 払いが済むまで聞く（3秒ごと・最長30分）。窓が閉じたら最後に一度だけ聞いて終える
  for (const until = Date.now() + 30 * 60e3; Date.now() < until;) {
    await new Promise((ok) => setTimeout(ok, 3000));
    const closed = !!w && w.closed;
    let pids = [];
    try { pids = await verifyStripePids(s.id); } catch (e) {}
    if (pids.length) return { pids, key: s.id };   // 保存した約束は呼び手が入れ終えてから消す（payPendingDrop）
    if (closed) { payPendingDrop(s.id); return null; }
  }
  payPendingDrop(s.id);
  return null;
}

// Stripe から戻った時（?paid=stripe&cs=…）：印を残し、ほかの端末で使う鍵を一度だけ見せる
async function stripeReturn() {
  const cs = q.get('cs');
  if (q.get('paid') !== 'stripe' || !cs) return;
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  let pids = [];
  try { pids = await verifyStripeBuy(cs); } catch (e) { pids = []; }
  // 12/25 廿五（?k1225kai=0 で前）：端末が満杯だと印が書けず「開きました」と出るのに開かなかった。確かめた品は paywall.js の書き手に渡す
  //   ＝書けなければ開いている間だけ覚える。読み込みは輪を避けて呼ぶ時に
  const ok = pids.length > 0;
  let kept = true, open = ok, fullName = '織田編';
  if (ok) {
    try { const pw = await import('./paywall.js'); fullName = pw.FULL_NAME; kept = pw.grantWeb(pids); } catch (e) { kept = false; open = false; }
    try { localStorage.setItem('risshin_stripe_cs', cs); } catch (e) {}
  }
  const full = pids.some((p) => /\.(full|bundle_all)$/.test(p));
  const head = !ok ? '購入を確かめられませんでした' : !open ? 'この端末に保存できませんでした' : full ? `${fullName}が開きました` : '買った品が開きました';
  const note = !ok ? '少し後で、この鍵を「買った鍵を入れる」に貼ってください。' : kept ? 'ほかの端末やほかの場では、この鍵を「買った鍵を入れる」に貼ってください。'
    : open ? 'この端末に保存できず、閉じると消えます。この鍵を控えて、次は「買った鍵を入れる」に貼ってください。' : 'この鍵を控えて、「買った鍵を入れる」に貼ってください。';
  const el = document.createElement('div');
  el.setAttribute('role', 'dialog');
  el.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:center;justify-content:center;background:rgba(var(--iro-sumi-0-c,10,8,6),.84);padding:12px;box-sizing:border-box';
  el.innerHTML = `<div style="max-width:520px;width:100%;background:var(--iro-sumi-2,#1c1813);color:var(--iro-washi,#f1e8d6);border:1px solid var(--iro-kin-4,#8a7348);border-radius:8px;padding:14px 16px;font-size:15px;line-height:1.6">
    <p style="margin:0 0 6px;font-size:17px">${head}</p>
    <p style="margin:0 0 6px">${note}</p>
    <input readonly value="${cs.replace(/[^A-Za-z0-9_]/g, '')}" style="display:block;box-sizing:border-box;width:100%;min-height:44px;padding:8px;font-size:14px;background:var(--iro-sumi,#14120f);color:var(--iro-washi,#f1e8d6);border:1px solid var(--iro-kin,#c2a25a);border-radius:4px">
    <button class="btn primary" style="min-height:44px;margin-top:10px;padding:0 16px">遊びにもどる</button></div>`;
  el.querySelector('button').onclick = () => el.remove();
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
