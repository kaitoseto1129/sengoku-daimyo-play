// 織田編の買い切り（1,500円）。織田家編の最初の4戦は無料、残りは織田編で開く（?k1230kei=0 なら前の15戦・完全版）。
// 買った印は、保存とは別の localStorage の鍵に持つ（state.js の save/load/migrate には触らない）。
// iOS アプリ：Swift（StoreKit 2）と橋でやり取りする。Web：Gumroad の購入と鍵の確認。
import { ODA_LINE, BATTLES, scenarioKey } from './state.js';
import { TOYOTOMI_LINE } from './toyotomi_line.js';
import { TOKUGAWA_LINE } from './tokugawa_line.js';
import { TAKEDA_LINE } from './takeda_line.js';
import { UESUGI_LINE } from './uesugi_line.js';
import { IF_LINE } from './if_line.js';
import { webPayOn, STRIPE, stripeHref, verifyStripeBuy, stripeApiOn, stripeBuy, verifyStripePids, stripeLastError, payPendingList, payPendingDrop, PAY_PENDING_MS, testQueryOk } from './platform.js';   // 12/01：Web の場ごとの課金（自分の頁・itch は Stripe の買い切り）
// 買う札の「〜戦が開きます」は並びから数える（秘密の戦と隠れた終幕は数えない）。前は 12 と書いたままで、豊臣編は15戦に増えていた
const playable = (line) => line.filter((b) => !b.secret && !b.hidden).length;

// 12/30 K1990 売上の手：品の ID は、この一か所にまとめる（App Store Connect の品と合わせる係は、ここの字だけを替える。ほかの所は IAP_IDS から読む）
export const IAP_IDS = {
  head: 'jp.kaito.sengokurisshin.',                   // 品の頭（見た目の品 cosmetics.js・小判 online/kin_store.js もここから読む）
  full: 'jp.kaito.sengokurisshin.full',               // 完全版（織田家編の残り）
  toyotomi: 'jp.kaito.sengokurisshin.ch2_toyotomi',   // 第二章 豊臣編
  tokugawa: 'jp.kaito.sengokurisshin.ch3_tokugawa',   // 第三章 徳川編
  bundle: 'jp.kaito.sengokurisshin.bundle_all',       // まとめ買い（織田の残り・豊臣・徳川）
  noads: 'jp.kaito.sengokurisshin.noads_monthly',     // 広告を消す（月額）。K1992 の旗入では売らない（サブスク無し）。持つ人の印は残す
  // K1992（?k1230kei=1）：追加の編。一つずつ買い切り・まとめ買いには入れない（inBundle の house_・ch_if の頭）
  takeda: 'jp.kaito.sengokurisshin.house_takeda',     // 武田編
  uesugi: 'jp.kaito.sengokurisshin.house_uesugi',     // 上杉編
  moshimo: 'jp.kaito.sengokurisshin.ch_if_moshimo',   // もしも編（もしもの戦）
  // K1995（?k1230kei=1・1.16 の値札）：持っている編を引いた差額で三編まとめに上げる品。App Store の非消耗型には「前の品の値を引く」仕組みが無いので、
  //   持つ編の組ごとに別の品を一つ置く（o＝織田編 full・t＝豊臣編・k＝徳川編）。どれを買っても三編まとめ（bundle_all）を持つのと同じに開く（ownedIds）
  up: {
    o: 'jp.kaito.sengokurisshin.bundle_up_o',     // 織田編を持つ人 → 1,300円
    t: 'jp.kaito.sengokurisshin.bundle_up_t',     // 豊臣編を持つ人 → 1,600円
    k: 'jp.kaito.sengokurisshin.bundle_up_k',     // 徳川編を持つ人 → 1,600円
    ot: 'jp.kaito.sengokurisshin.bundle_up_ot',   // 織田編と豊臣編 → 100円
    ok: 'jp.kaito.sengokurisshin.bundle_up_ok',   // 織田編と徳川編 → 100円
    tk: 'jp.kaito.sengokurisshin.bundle_up_tk',   // 豊臣編と徳川編 → 400円
  },
};
let UP_YEN = { o: 1300, t: 1600, k: 1600, ot: 100, ok: 100, tk: 400 };   // 2,800円 − 持つ編の値（織田 1,500・豊臣と徳川 1,200）。店の値が届けばそれに替わる
const UP_PIDS = Object.values(IAP_IDS.up);
export const isUpPid = (pid) => UP_PIDS.includes(pid);
// 12/30 K1992 課金の形（kaito「そうしよう」・?k1230kei=1・既定切）：最初の数戦（稲生・桶狭間・森部・墨俣）は無料・本編は一括の買い切り・追加の編は一つずつ買い切り・
//   続きは稼いだ小判だけ（小判を現金で売らない）・スタミナ無し・見た目の品と強さは売らない（持つ人の品は残す）・サブスクと広告は無し
// 12/31 雲JP12：1.16 の店の頁の値札と合わせるため既定で入（アプリは URL の旗を付けられない）。?k1230kei=0 で前
export const K1230KEI = typeof location !== 'undefined' && !/[?&]k1230kei=0(&|$)/.test(location.search || '');
// 1/02 kaito 決定（?tenka1=1・既定切・docs/specs/tenka_tensho_0102.md）：織田家編を天下布武期（稲生〜三方ヶ原の13戦・無料）と天正期（刀根坂〜本能寺の19戦・1,200円）に分ける。
//   天正期の品は今の full（IAP_IDS.full）のまま＝前に完全版・織田編を買った人は、そのまま天正期を持つ。三編まとめ2,800円の差額は一編1,200円で数え直す
// 1/02 1.17 の持ち主：既定で入（アプリは URL の旗を付けられない・docs/specs/release_117.md）。?tenka1=0 で前
export const TENKA1 = K1230KEI && !/[?&]tenka1=0(&|$)/.test(location.search || '');
if (TENKA1) UP_YEN = { o: 1600, t: 1600, k: 1600, ot: 400, ok: 400, tk: 400 };
// 本編の品の呼び名（札・鍵・知らせ・ホームで同じ字にする）
export const FULL_NAME = TENKA1 ? '天正期' : K1230KEI ? '織田編' : '完全版';
// 12/31 K1994（kaito 12/31 決め）：1.16 の客の携帯に出す編は織田・豊臣・徳川だけ。追加の編（武田・上杉・もしも ほか）の札・鍵・題の一覧は ?houses=1 の時だけ（消さずに隠す）
export const K1230HOUSES = K1230KEI && typeof location !== 'undefined' && /[?&]houses=1(&|$)/.test(location.search || '');
// 12/30 K1990（?k1230uri=1・既定切）：課金の札で「残りの戦を全部まとめて買う」を一番上・一番大きく出す。墨俣の勝ちの後に稲葉山の予告とこの札（sunomata_after.js）
export const K1230URI = K1230KEI || typeof location !== 'undefined' && /[?&]k1230uri=1(&|$)/.test(location.search || '');
export const GUMROAD_URL = 'https://kaito42.gumroad.com/l/qtdtkl';     // 品の公開後に kaito が入れる。空の間は Web に鍵を掛けない。
export const GUMROAD_PRODUCT_ID = 'Q4jStWHqyyqbmLAz6BBgAQ==';
export const GUMROAD_LICENSE_KEY = 'risshin_gumroad_license';
export const FULL_KEY = 'risshin_full';
export const FREE_BATTLES = TENKA1 ? 13 : K1230KEI ? 4 : 15;
export const FREE_END = TENKA1 ? 'mikatagahara' : 'sunomata';   // 結果の札で続きの案内を出す勝ち（無料の終わりの戦）   // K1992 旗入：稲生（序）＋桶狭間・森部・墨俣まで無料・稲葉山から買う
//   // 12/17 kaito「織田1500にしよ」：織田家編は最初の15戦が無料・残りの15戦が完全版（1,500円）。前＝4
//   前の訳：稲生・桶狭間・森部・墨俣（稲生も数える。kaito 11/3「稲生・桶狭間・森部・墨俣だけ遊べ、ほかは全部に錠」）
// 11/2 kaito の課金の決まり：追加の章は300〜600円・見た目の品は100〜300円・ガチャと戦の途中の広告は入れない
// 11/4 夜 kaito：完全版（織田家編）は800円の買い切り・第二章 豊臣編500円・第三章 徳川編500円
export let PRICE = TENKA1 ? '1,200円' : '1,500円';   // K1995：1.16 の織田編は 1,500円（K1994 の 1,800円は取り消し・店の値が届けばそれに替わる）   // K311：店（StoreKit）から値段が届いたら、その値段の字に替わる（applyStorePrices）
// 足す品（kaito 11/1）：第二章「豊臣編」500円と、見た目の品（cosmetics.js）。どれも消費しない品（Non-Consumable）。一覧は docs/iap_1101.md
export const FULL_PID = IAP_IDS.full;
export const ODA_FREE = typeof location !== 'undefined' && /[?&]k1214oda=1(&|$)/.test(location.search || '') && testQueryOk();   // 12/14 織田家編は無料→12/17 kaito：最初の15戦だけ無料に戻す（?k1214oda=1 で全部無料）
export const CHAPTERS = {
  toyotomi: { pid: IAP_IDS.toyotomi, name: '第二章 豊臣編', price: K1230KEI ? '1,200円' : '800円', n: playable(TOYOTOMI_LINE), thumb: 't01_yamazaki', blurb: '本能寺の後、秀吉に付いて天下統一まで戦う。山崎から小田原まで。侍大将から部将・城主・大名へ' },
  tokugawa: { pid: IAP_IDS.tokugawa, name: '第三章 徳川編', price: K1230KEI ? '1,200円' : '800円', n: playable(TOKUGAWA_LINE), thumb: 'k06_sekigahara', blurb: '豊臣の世が崩れ、徳川に付いて関ヶ原から大坂の陣まで戦う。伏見城から天王寺・岡山まで' },   // 11/10：15戦が全部できたので「できた戦から順に開きます」を外した（買う前に未完と思わせない）
};
// K1992（旗入）：追加の編も章と同じ札（showPaywall の scn）・同じ鍵（isBattleLocked の CHAPTERS）で一つずつ売る。値段の字は店の値が届けばそれに替わる（applyStorePrices）
if (K1230HOUSES) Object.assign(CHAPTERS, {
  takeda: { pid: IAP_IDS.takeda, name: '武田編', price: '800円', n: playable(TAKEDA_LINE), thumb: TAKEDA_LINE[0]?.id, blurb: '武田の足軽として、川中島から天目山まで戦う' },
  uesugi: { pid: IAP_IDS.uesugi, name: '上杉編', price: '800円', n: playable(UESUGI_LINE), thumb: UESUGI_LINE[0]?.id, blurb: '長尾景虎（上杉謙信）に付き、川中島から関東・北陸へ戦う' },
  moshimo: { pid: IAP_IDS.moshimo, name: 'もしも編', price: '800円', n: playable(IF_LINE), thumb: IF_LINE[0]?.id, blurb: '史実と違う「もしも」の戦。長篠で徳川が旗を返したら' },
});
// 全部入りの割引の組（kaito 11/1）：完全版・豊臣編・徳川編・見た目の品の全部。別々に買うと3,800円（800＋500＋500＋見た目の品2,000）
const F64FIT = typeof location !== 'undefined' && /[?&]f64fit=1(&|$)/.test(location.search || '');   // 12/19 F64：既定は切
export const F75PAY = typeof location !== 'undefined' && /[?&]f75pay=1(&|$)/.test(location.search || '');   // 12/23 F75：既定は切。購読の開示（Apple ID へ請求・24時間前までに止める・止め方）と、返金は店の決まりに従う事の一文
const F64REST = typeof location !== 'undefined' && /[?&]f64rest=1(&|$)/.test(location.search || '');   // 12/24 F64：既定は切。章の札で『復元』を押して、ほかの購入（完全版・見た目の品）は戻ったのに『復元できる購入はありません』と出るのを、『ほかの購入は戻しました。この品は見つかりませんでした』にする
const restoreNone = (o) => (F64REST && ((o && ((Array.isArray(o.owned) && o.owned.length) || o.full)) || (!o && (ownedIds().length || store.get()))) ? 'ほかの購入は戻しました。この品は見つかりませんでした' : '復元できる購入はありません');
const F64KEEP = typeof location !== 'undefined' && /[?&]f64keep=1(&|$)/.test(location.search || '');   // 12/19 F64：既定は切
const K583BC = !(typeof location !== 'undefined' && /[?&]k583bc=0/.test(location.search || ''));
export const BUNDLE_PID = IAP_IDS.bundle;
export const BUNDLE = { pid: BUNDLE_PID, name: '織田・豊臣・徳川セット', price: '2,800円', was: TENKA1 ? '3,600円' : K1230KEI ? '3,900円' : '3,100円' };   // K1995：1.16 は 1,500＋1,200＋1,200＝3,900円   // 12/17 kaito：織田1,500円・豊臣と徳川800円・セット2,800円（中身は完全版・豊臣編・徳川編の三つ・「別々だと」3,100円）。見た目の品はセットに入れない（前に買った人の分は ownsProduct でそのまま開く）
export const OWNED_KEY = 'risshin_owned';
// 『広告を消す』月額300円の自動更新の定期購読（kaito 11/1）。全部入りには含まない。持っているかは owned に入る
export const NOADS_PID = IAP_IDS.noads;
export const NOADS = { pid: NOADS_PID, name: '広告を消す', price: '月300円' };

// K311（値上げの下ごしらえ）：札に出す値段を App Store Connect の値段に合わせる。iOS が __iapState({ prices: { <pid>: '¥1,800' か { d: '¥1,800', v: 1800 } } }) を送ると、
//   完全版・各章・全部入り・広告を消すの字をその値段に替える（ASC で値を上げても、作りを出し直さずに札が合う）。届かない間は上の既定の字のまま。
//   全部入りの「別々だと」は、完全版と二章の値（v）が揃った時だけ、見た目の品の合計 2,000円を足して数え直す。
const COSME_YEN = 0;   // 12/17 kaito：見た目の品はセットに入れない（前＝2,000）
const yen = (v) => `${Math.round(v).toLocaleString('ja-JP')}円`;
export const storePrices = {};
export function applyStorePrices(prices) {
  if (!prices || typeof prices !== 'object') return false;
  const txt = (pid) => { const x = prices[pid]; if (typeof x === 'string' && x.trim()) return x.trim(); if (x && typeof x.v === 'number' && x.v > 0) return yen(x.v); if (x && typeof x.d === 'string' && x.d.trim()) return x.d.trim(); return null; };
  const val = (pid) => { const x = prices[pid]; return x && typeof x.v === 'number' && x.v > 0 ? x.v : null; };
  let n = 0;
  const fp = txt(FULL_PID); if (fp) { PRICE = fp; n++; }
  for (const ch of Object.values(CHAPTERS)) { const t = txt(ch.pid); if (t) { ch.price = t; n++; } }
  const bp = txt(BUNDLE_PID); if (bp) { BUNDLE.price = bp; n++; }
  const np = txt(NOADS_PID); if (np) { NOADS.price = /^月/.test(np) ? np : `月${np}`; n++; }
  const vs = [...(ODA_FREE ? [] : [FULL_PID]), ...Object.values(CHAPTERS).map((c) => c.pid)].map(val);   // 12/17：織田家編が無料の間は完全版の値を「別々だと」に足さない
  if (vs.every((v) => v)) { BUNDLE.was = yen(vs.reduce((a, b) => a + b, 0) + COSME_YEN); wasFromStore = true; }
  Object.assign(storePrices, prices);
  return n > 0;
}
// 審査の点検 七回目（3.1.1・2.3.10）：アプリでは店の値段が届くまで既定の「円」の字を出さない（日本以外の店でも円が出うる）。
//   買う釦は残し、値段は App Store の確認の小窓が見せる。Web（Gumroad）は既定の字のまま。
let wasFromStore = false;
const storeTxt = (pid) => { const x = storePrices[pid]; if (typeof x === 'string' && x.trim()) return x.trim(); if (x && typeof x.v === 'number' && x.v > 0) return yen(x.v); if (x && typeof x.d === 'string' && x.d.trim()) return x.d.trim(); return ''; };
// 12/24 F64（?f64look=1 の Android）：店（Play）がこの品を返したか。返した品だけ武具屋に買う釦を出す
export const storeHas = (pid) => !!storeTxt(pid);
export const priceFor = (pid, def) => (!canBuyInApp() ? def : storeTxt(pid));
// 「（800円）」の形。値段が分からない時は空
export const pricePart = (pid, def, a = '（', b = '）') => { const p = priceFor(pid, def); return p ? `${a}${p}${b}` : ''; };
export const bundleWasPart = () => (!canBuyInApp() || wasFromStore ? `・${K1230KEI ? 'ばらで買うと' : '別々だと'}${BUNDLE.was}` : '');
// K1995：三編まとめの釦が買う品。アプリで編を持つ人は差額の品（持つ組ごと）。三編とも持つ人は null（まとめの釦を出さない）。Web（Stripe）と旗切は今の bundle_all
const upKey = () => { const own = ownedRaw(); return (store.get() || own.includes(FULL_PID) ? 'o' : '') + (own.includes(IAP_IDS.toyotomi) ? 't' : '') + (own.includes(IAP_IDS.tokugawa) ? 'k' : ''); };
// 01/01 iMac JPjoy 六十本目（連絡帳 01/01 09:55 JST：App Store Connect に差額の品 bundle_up_* が 6 つとも未登録のまま、札の側だけ main に入った）：
//   店が値を返した後（storePrices に一つでも品が在る＝店の一覧が届いた）、その一覧に無い差額の品は買いに行かない（null＝まとめの釦を出さない。編は一つずつ買える）。
//   前は 1.15 で織田編を買った人がまとめの釦を押すと、店に無い品を頼んで「買えません」で終わった。店に品が登録されれば値が届き、釦は自動で出る。一覧が届く前は前のまま。?k0101up=0 で前
const K0101UP = !(typeof location !== 'undefined' && /[?&]k0101up=0(&|$)/.test(location.search || ''));
const storeAnswered = () => { for (const k in storePrices) if (storeTxt(k)) return true; return false; };
export const bundleBuyPid = () => { if (!K1230KEI || !canBuyInApp()) return BUNDLE_PID; const k = upKey(); if (!k) return BUNDLE_PID; const pid = IAP_IDS.up[k] || null; return pid && K0101UP && storeAnswered() && !storeHas(pid) ? null : pid; };
// まとめの釦を押した時に買う品。札を描いた後に店の一覧が届き、差額の品が店に無いと分かった時は null（前は bundle_all＝2,800円 へ落ち、編を持つ人が持つ編の分まで払う道が開く）
export const bundleTapPid = () => bundleBuyPid() || (K0101UP && upKey() ? null : BUNDLE_PID);
// 釦の下の値の字：まとめは「2,800円・ばらで買うと3,900円」、差額は「差額1,300円（買った編の分を引いた値）」
const bundlePriceTxt = () => { const pid = bundleBuyPid(); if (!pid || pid === BUNDLE_PID) return `${pricePart(BUNDLE_PID, BUNDLE.price, '・', '')}${bundleWasPart()}`; const k = upKey(); return pricePart(pid, yen(UP_YEN[k] || 0), '・差額', '（買った編の分を引いた値）'); };

// 12/25 廿五（?k1225kai=0 で前）：端末が満杯で買った印が書けないと、店が「買えた」と返しても遊べなかった。書けなかった印は開いている間だけ
//   このモジュールの中に覚える（window・保存には出さない）。覚えるのは下の二つの書き手（setFull・setOwnedIds）が落ちた時だけ＝呼び手は
//   店の橋（__iapState）と確かめ済みの鍵（grantWeb など）のまま。消す書き（返金）が落ちた時は「無い」を覚えて閉じる。null＝覚え無し
const K1225KAI = !(typeof location !== 'undefined' && /[?&]k1225kai=0(&|$)/.test(location.search || ''));
let memFull = null, memOwned = null;
const store = {
  get() { if (memFull !== null) return memFull; try { return localStorage.getItem(FULL_KEY) === '1'; } catch (e) { return false; } },
  set(on) { try { if (on) localStorage.setItem(FULL_KEY, '1'); else localStorage.removeItem(FULL_KEY); memFull = null; } catch (e) { if (K1225KAI) memFull = !!on; } },
};
// 覚えている印を書き直す（店の一覧が届いた時・次に印を書く時）。書けたら覚えは消える
const flushMarks = () => { if (memFull !== null) store.set(memFull); if (memOwned !== null) setOwnedIds(memOwned); };
// Web は店の一覧が届かないので、離れる時・戻る時にも書き直す（覚えが無ければ何もしない）
if (typeof window !== 'undefined' && window.addEventListener) for (const ev of ['pagehide', 'visibilitychange']) window.addEventListener(ev, () => flushMarks());
// 自動の道具（bot・録画・漫画の撮影・テストプレイヤー）は裏の Chrome（navigator.webdriver）で動くので鍵を掛けない（10/7）
// 手元の開発用サーバー（localhost・127.0.0.1）も同じ。録画や bot の Chrome は webdriver が立たない事がある。公開の頁とアプリは別の場所なので鍵は掛かる
const auto = (() => { try { return !!navigator.webdriver || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); } catch (e) { return false; } })();
// Steam（desktop/）の完全版は買い切りで売るので、中は鍵を掛けない（window.__fullApp）
// 10/22 kaito「web 全部無料でプレイできるように」：ブラウザ（http/https の公開の頁）は全部の戦を開ける。鍵はアプリ（app://）だけ
const webFree = (() => { try { return /^https?:$/.test(location.protocol) && !(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.iap); } catch (e) { return false; } })() && !webPayOn() && !((window.__androidApp || window.__iosApp) && (window.__f64andr || /[?&]f64andr=1(&|$)/.test(location.search || '')));   // 12/19 F64：Android の Play の版（https の包みの頁＋__androidApp）・iOS の口が来ない／遅れる版（__iosApp）が「ブラウザの無料」に当たり全部開く穴→旗入で鍵を掛ける（既定は切）  // 12/01：Stripe の Payment Link を入れた場（自分の頁・itch）は無料の4戦の先に鍵
export const isFull = () => auto || webFree || !!window.__fullApp || store.get() || ownedIds().includes(BUNDLE_PID);
export const setFull = (on) => store.set(!!on);
// 完全版のほかに買った品の ID。保存とは別の鍵に持つ
const ownedRaw = () => { if (memOwned !== null) return [...memOwned]; try { const a = JSON.parse(localStorage.getItem(OWNED_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
// K1995：差額の品（bundle_up_*）を持つ人は三編まとめを持つのと同じ。皆が通る持ち物の一覧のここ一か所で足す（ownsProduct・isFull・武具屋は触らない）
const ownedIds = () => { const a = ownedRaw(); return a.some(isUpPid) && !a.includes(BUNDLE_PID) ? [...a, BUNDLE_PID] : a; };
const setOwnedIds = (a) => {
  const v = [...new Set(a)];
  try { localStorage.setItem(OWNED_KEY, JSON.stringify(v)); memOwned = null; } catch (e) {
    if (!K1225KAI) return;
    memOwned = v;
    if (!v.length) { try { localStorage.removeItem(OWNED_KEY); memOwned = null; } catch (e2) { /* 覚えのまま閉じる */ } }   // 一つも持っていない時は、古い一覧を端末から消す（消しても失う印が無い）
  }
};
// 買う道の無い所（Web・Steam・自動の道具）は全部開く
// ブラウザ（Web）は織田家編の順番の錠も外す（kaito 11/2 Y）。アプリ・Steam・自動の道具は含めない
export const isWebOpen = () => webFree;
// K0101ZENI（aimi 1/1「小判と銭があるけど、銭だけにして欲しい、問屋も銭のみでしはらう仕組みに」）：アプリは銭だけ。ホームの小判の数と、問屋の「銭を追加（小判から替える）」を出さない。Web は登用と対戦が小判を使うので今のまま。?k0101zeni=0 で前
export const zeniOnly = () => !webFree && !(typeof location !== 'undefined' && /[?&]k0101zeni=0(&|$)/.test(location.search));
// K741（11/29 kaito「今回アプリで出すのは織田・豊臣・徳川だけでいい」）：アプリの家選び・侍大将の一覧に出す家。Web と自動の道具は全部の家のまま
export const APP_HOUSES = ['oda', 'toyotomi', 'tokugawa', ...(K1230HOUSES ? ['takeda', 'uesugi', 'moshimo'] : [])];   // K1992 旗入：追加の編も（戦が揃った編だけ。題の一覧は scenarioReady で絞る）
// 12/01：軽い版（CrazyGames・Yandex の zip。platforms/web/lite.mjs が window.__risshinLite を立てる）はほかの家の戦を外すので、アプリと同じ三家だけ
export const houseShown = (k) => (webFree && !window.__risshinLite) || auto || APP_HOUSES.includes(k);
export const allFree = () => auto || webFree || !!window.__fullApp;
export const ownsNoAds = () => ownedIds().includes(NOADS_PID);
// 12/17 kaito「武田とかは別」：セットで開くのは完全版・二章・見た目の品だけ。家の編（house_*）・小判（kin_*）・広告を消すは開かない
const inBundle = (pid) => pid !== NOADS_PID && !/\.(house_|kin_|ch_if)/.test(pid);
export const ownsProduct = (pid) => allFree() || (inBundle(pid) && ownedIds().includes(BUNDLE_PID)) || (pid === FULL_PID ? store.get() : ownedIds().includes(pid));
export const isChapterOwned = (scn) => !CHAPTERS[scn] || ownsProduct(CHAPTERS[scn].pid);
// 11/17 審査の点検（3.1.1）：包みが __iosApp を入れない版でも、アプリの課金の橋（webkit.messageHandlers.iap）があればアプリとして扱う（外の買い場を出さない）
const iapBridge = () => { try { return !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.iap); } catch (e) { return false; } };
export const canBuyInApp = () => !!(window.__iosApp || window.__androidApp || iapBridge());
// 12/02：この場で品を買えるか（アプリ、または Web の公開先で Stripe の Worker が通っている時）。アプリの課金の橋の有無は canBuyInApp のまま
export const canBuyHere = () => canBuyInApp() || stripeApiOn();
const payVia = () => (canBuyInApp() ? (window.__androidApp ? ' Google Play ' : ' App Store ') : 'カード（Stripe）');
// Stripe で買えた品を印に入れる（完全版は risshin_full、ほかは owned）。返り値：端末に書けたか（書けない間は払いの控えを消さない）
export function grantWeb(pids) {
  if (!Array.isArray(pids) || !pids.length) return false;
  flushMarks();
  if (pids.includes(FULL_PID)) setFull(true);
  setOwnedIds([...ownedIds(), ...pids.filter((p) => p !== FULL_PID)]);
  window.dispatchEvent(new Event('risshin-owned'));
  return memFull === null && memOwned === null;
}
// F61（12/19・?f61resume=1・既定切）：前の起動で払い終えたのに読み直しで取りこぼした買い物を、起動時に verify して持ち物へ入れる（同じ id の二度入れは Set で一つ）
export async function resumePendingPay() {
  for (const p of payPendingList()) {
    if (Date.now() - (p.t || 0) > PAY_PENDING_MS) { payPendingDrop(p.id); continue; }
    try { const pids = await verifyStripePids(p.id); if (pids.length && grantWeb(pids)) payPendingDrop(p.id); } catch (e) { /* つながらない時は残して次の起動で */ }
  }
}
if (stripeApiOn() && payPendingList().length) setTimeout(resumePendingPay, 0);

// 無料の四戦は稲生・桶狭間・森部・墨俣（稲生＝pre も数える）。稲葉山から先の28戦に錠
const MAIN_LINE = () => ODA_LINE;   // 前は稲生（pre）を外して数え、稲葉山まで無料になっていた
export const remainingBattles = () => MAIN_LINE().slice(FREE_BATTLES).length;
// K1990：まとめ買いで開く戦の数（織田の残り＋豊臣編＋徳川編。織田が無料の間は織田を数えない）
export const bundleBattles = () => (ODA_FREE || (K1230KEI && ownsProduct(FULL_PID)) ? 0 : remainingBattles()) + Object.values(CHAPTERS).filter((c) => inBundle(c.pid) && !(K1230KEI && ownsProduct(c.pid))).reduce((a, c) => a + c.n, 0);   // K1995：差額の札は、まだ持たない編の戦だけを数える   // 追加の編（別売り）は数えない
// K1990：墨俣の後にまとめ買いの札を出してよいか（買える場で・まだ持っていない・織田の残りも開いていない）
export const bundleOfferOk = () => K1230URI && canBuyHere() && !allFree() && !ownsProduct(BUNDLE_PID) && !!bundleBuyPid() && (K1230KEI ? true : !isFull());   // K1995：1.16 は織田編を持つ人にも差額の札を出す
// この戦（BATTLES の番号 i）に鍵が掛かっているか
export function isLocked(i) {
  return isBattleLocked(scenarioKey(), BATTLES[i]?.id);
}
// 題の一覧では、いま開いている保存と別の筋書きの戦も並ぶ。
export function isBattleLocked(scn, id) {
  if (window.__autoplayUnlock) return false;   // 実機の自動の測りの時だけ（10/17 に完全版の鍵で稲葉山から先が測れなかった）
  // 追加の章は完全版とは別の品。アプリだけ鍵を掛ける（Web は全部無料）
  if (CHAPTERS[scn]) return canBuyHere() && !isChapterOwned(scn);   // 12/02：Web の公開先も Stripe が通れば章に鍵（kaito のサイトは無料）
  // 12/14 kaito「これから織田編は無料にしてほしい」：織田家編の全部の戦に錠を掛けない（?k1214oda=0 で前の四戦まで）
  if (scn === 'oda' && ODA_FREE) return false;
  if (isFull() || scn !== 'oda') return false;
  // Web は品のページが入るまで鍵を掛けない（買う道が無いまま止めない）。
  if (!canBuyHere() && !GUMROAD_URL && !stripeHref()) return false;
  const at = MAIN_LINE().findIndex((e) => e.id === id);
  return at >= FREE_BATTLES;
}

// Gumroad の重ねる買い物画面（gumroad.js）を一度だけ読む
function loadGumroad() {
  if (document.querySelector("script[src*='/js/gumroad.js']")) return;
  const sc = document.createElement('script');
  sc.src = 'https://gumroad.com/js/gumroad.js';
  sc.async = true;
  document.head.appendChild(sc);
}

// 買う札の数え（GA4＝metrics.js・GoatCounter＝count.js）。p：{ item（full・toyotomi・tokugawa・bundle）, sec（札を開いてからの秒）}
// 11/11 専門家1：札を見た→押した→買えた／やめた／失敗、の段ごとに、どの品の札かを分けて数える（前は章の札も完全版と一つに数えていた）
const mt = (k, p) => {
  try { window.risshinMetrics && window.risshinMetrics[k] && window.risshinMetrics[k](p); } catch (e) {}
  try { window.risshinCount && window.risshinCount(`pay/${k}/${(p && p.item) || 'full'}`); } catch (e) {}
};
export const canRestorePurchases = () => canBuyInApp();
// pid の無い buy は完全版（前からの形のまま）。章と見た目の品は pid を付けて頼む
const iap = (op, pid) => { const m = pid ? { op, pid } : { op }; if (window.__androidApp) window.AndroidIap.postMessage(JSON.stringify(m)); else window.webkit.messageHandlers.iap.postMessage(m); };
// 一つの品を買う（見た目の品の札から）。買えたら true、取りやめ・失敗は false
const pendingBuy = new Map();
export function buyProduct(pid) {
  if (ownsProduct(pid)) return Promise.resolve(true);
  if (!canBuyHere()) return Promise.resolve(false);
  if (pendingBuy.has(pid)) return pendingBuy.get(pid).promise;
  if (!canBuyInApp()) {   // 12/02：Web の公開先は Stripe（別の窓で払い、済んだらこの頁が開く）
    lastBuyError = null;
    const promise = stripeBuy(pid).then((v) => { pendingBuy.delete(pid); if (v) { if (grantWeb(v.pids)) payPendingDrop(v.key); } else lastBuyError = stripeLastError() ? '開けません' : 'cancel'; return !!v && ownsProduct(pid); });
    pendingBuy.set(pid, { promise, resolve: () => {}, timer: 0 });
    return promise;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { lastBuyError = 'offline'; return Promise.resolve(false); }   // K583：通信が無い時は待たずに知らせる
  let resolve;
  const promise = new Promise((ok) => { resolve = ok; });
  // K583：返事が来ないまま三分「購入の画面を開いています…」で止まり、押しても何も起きなかった。45秒で待ちを解く（後で bought が来れば __iapState が持ち物に入れる）
  const timer = setTimeout(() => { pendingBuy.delete(pid); lastBuyError = '返事がありません'; resolve(false); }, 45000);
  pendingBuy.set(pid, { promise, resolve, timer });
  lastBuyError = null;
  try { iap('buy', pid); } catch (e) { clearTimeout(timer); pendingBuy.delete(pid); lastBuyError = '開けません'; resolve(false); }
  return promise;
}
// 最後の買い物が失敗した訳（null＝失敗していない・取りやめは 'cancel'）。見た目の品の札が字で知らせる
export let lastBuyError = null;
export const buyError = () => lastBuyError;
const settleBuy = (pid, ok) => { const p = pendingBuy.get(pid); if (!p) return; pendingBuy.delete(pid); clearTimeout(p.timer); p.resolve(ok); };
// pid の付かない取りやめ・失敗（{ cancelled: true }・{ error: '…' }）は、待っている買い物の全部を解く
const settleAllBuys = () => { for (const pid of [...pendingBuy.keys()]) settleBuy(pid, false); };
let pendingRestore = null;
let paywallState = null;
// 復元は設定からも呼べる。二度押しでは同じ確認を待つ。
export function restorePurchases() {
  if (pendingRestore) return pendingRestore.promise;
  if (!canRestorePurchases()) return Promise.reject(new Error('この端末では復元できません'));
  let resolve, reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  const timer = setTimeout(() => {
    pendingRestore = null;
    reject(new Error('時間がかかっています。少し後でもう一度'));
  }, 120000);
  pendingRestore = { promise, resolve, reject, timer };
  try { iap('restore'); } catch (e) {
    clearTimeout(timer);
    pendingRestore = null;
    reject(new Error('復元できませんでした。少し後でもう一度'));
  }
  return promise;
}
// 買う前の確認札（見た目の品・広告を消す）。品の姿（canvas）・値段・取り消せない事を見せ、「買う」を押した時だけ true
// o：{ title, price, buy（釦の字）, lines（説明の行）, warn（取り消せない事の一文。定期購読は別の文）, look（姿を描く canvas を受け取る関数。戻り値は閉じる時の後始末） }
let confirmEl = null;
export function confirmBuy(o) {
  if (confirmEl) confirmEl.__done(false);
  return new Promise((done) => {
    const el = document.createElement('div');
    el.className = 'buy-confirm';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'bc-title');
    el.style.cssText = 'position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:rgba(var(--iro-sumi-0-c,10,8,6),.84);box-sizing:border-box;padding:max(10px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) max(10px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px))';
    const btn = 'min-height:44px;padding:8px 18px;font-size:16px;margin:4px;cursor:pointer';
    el.innerHTML = `<div style="display:flex;gap:14px;align-items:center;max-width:620px;width:100%;max-height:100%;min-height:0;overflow:auto;box-sizing:border-box;background:var(--iro-sumi-2,#1c1813);color:var(--iro-washi,#f1e8d6);border:1px solid var(--iro-kin-4,#8a7348);border-radius:8px;padding:12px 16px;font-size:15px;line-height:1.6">
      ${o.look ? '<canvas id="bc-pv" aria-hidden="true" style="flex:0 0 auto;margin:auto 0;width:min(38vw,220px);height:min(62vh,260px);border-radius:6px;background:radial-gradient(var(--iro-sumi-4,#3a3226),var(--iro-sumi,#15120e))"></canvas>' : ''}
      <div style="flex:1 1 auto;min-width:0;margin:auto 0">
        <h2 id="bc-title" style="margin:0 0 4px;font-size:19px;color:var(--iro-kin-2,#e7c873)">${o.title}</h2>
        ${(o.lines || []).map((t) => `<p style="margin:2px 0">${t}</p>`).join('')}
        <p style="margin:6px 0 2px;color:var(--iro-shu-1,#e3b8a8)">支払いは${payVia()}で行います。${o.warn || (F75PAY && canBuyInApp() ? `返金は${payVia().trim()}の決まりに従います。` : '買った後は取り消せません。')}</p>
        ${o.legal ? `<p style="margin:4px 0 2px;font-size:13px;color:var(--iro-washi-2,#cfc4ae);overflow-wrap:anywhere">利用規約：https://www.apple.com/legal/internet-services/itunes/dev/stdeula/<br>プライバシー：https://kaitoseto1129.github.io/sengoku-daimyo-play/risshin-support/privacy.html</p>` : ''}
        <div style="display:flex;flex-wrap:wrap;margin-top:6px">
          <button class="btn primary" id="bc-buy" style="${btn}">${o.buy}</button>
          <button class="btn" id="bc-no" style="${btn}">買わずに戻る</button>
        </div>
      </div></div>`;
    document.body.appendChild(el);
    confirmEl = el;
    let undo = null;
    const pv = el.querySelector('#bc-pv');
    if (pv) { try { undo = o.look(pv); } catch (e) { pv.remove(); } }
    el.__done = (ok) => {
      if (confirmEl === el) confirmEl = null;
      Promise.resolve(undo).then((f) => { try { typeof f === 'function' && f(); } catch (e) {} });
      el.remove();
      done(ok);
    };
    el.querySelector('#bc-buy').onclick = () => el.__done(true);
    el.querySelector('#bc-no').onclick = () => el.__done(false);
    el.onkeydown = (event) => { event.stopPropagation(); if (event.key === 'Escape') { event.preventDefault(); el.__done(false); } };
    // 12/24 F64（K583・?f64fit=1・既定切）：Android の戻る釦は殻が document へ Escape を送る（MainActivity）ので、札の中に焦点が無いと札の onkeydown に届かず、戻る釦が効かなかった。札が出ている間だけ document でも Escape を受けて取りやめにする
    if (F64FIT) { const bk = (ev) => { if (confirmEl !== el || !el.isConnected) { document.removeEventListener('keydown', bk, true); return; } if (ev.key === 'Escape') { ev.preventDefault(); el.__done(false); } }; document.addEventListener('keydown', bk, true); }
    el.querySelector('#bc-buy').focus();
  });
}

let card = null;
const closeCard = () => { paywallState = null; if (card) { card.remove(); card = null; } };

// 鍵の札。買えたら onOpen を呼ぶ。閉じたら onClose
// scn が追加の章（CHAPTERS）なら、その章の札（アプリだけ。Web は鍵が掛からないので出ない）
export function showPaywall(onOpen, onClose, scn = scenarioKey()) {
  closeCard();
  const ios = canBuyInApp() || location.protocol === 'app:';   // アプリ内課金（iOS は StoreKit・Android は Google Play Billing）
  const sp = !ios && stripeApiOn();   // 12/02：Web の公開先は Stripe Checkout（アプリと同じ品・同じ値段）
  const inApp = ios || sp;
  const ch = CHAPTERS[scn] && inApp ? CHAPTERS[scn] : null;
  const n = remainingBattles();
  const canBuy = inApp || !!(stripeHref() || GUMROAD_URL);
  const lead = K1230URI && inApp && canBuy && !ownsProduct(BUNDLE_PID) && !!bundleBuyPid() && (!ch || inBundle(ch.pid));   // 追加の編の札では出さない（まとめ買いに入らない）   // K1990：まとめ買いを一番上に
  const webBuyHref = stripeHref() || GUMROAD_URL;   // 12/01：Stripe の Payment Link があればそちら（値段は App Store の完全版と同じ）
  const el = document.createElement('div');
  el.id = 'paywall';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'pw-title');
  el.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(var(--iro-sumi-0-c,10,8,6),.82);box-sizing:border-box;padding:max(12px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px))';
  const btn = 'min-height:44px;padding:8px 18px;font-size:16px;margin:4px;cursor:pointer';
  // 中寄せは margin:auto（鍵の欄を開いて札より高くなっても、頭が上に切れない）
  // 開く戦の姿（戦の中で撮った絵。assets/thumbs）を札の左に。完全版は無料の四戦の次の戦
  const thumb = (id) => new URL(`../assets/thumbs/${id}.webp`, import.meta.url).href;
  const shot = canBuy ? thumb(ch ? ch.thumb : (MAIN_LINE()[FREE_BATTLES]?.id || 'inabayama')) : '';
  // 完全版は、次の戦の下に後の名場面を二枚（設楽原の鉄砲・本能寺の炎）。字は足さない（study_success_1111 4章）
  const more = canBuy && !ch ? ['shitaragahara', 'honnoji'].map(thumb) : [];
  const im = (src, w) => `<img src="${src}" alt="" decoding="async" style="display:block;width:${w};aspect-ratio:16/9;object-fit:cover;border-radius:6px">`;
  // 12/05 F42 K516：英語は文が長く、iPhone 横（高さ390）で「復元する・閉じる」が札の下で半分切れた。背の低い画面だけ余白と行の高さを詰める
  el.innerHTML = `<style>@media (max-height:430px){#paywall .pw-card{padding:8px 14px!important;line-height:1.4!important}#paywall .pw-card p{margin:2px 0!important}#paywall .pw-card h2{margin:0 0 2px!important;font-size:18px!important}#paywall .pw-card .btn{margin:2px 4px!important}}</style><div class="pw-card" style="display:flex;gap:14px;align-items:center;max-width:${shot ? 680 : 460}px;width:100%;max-height:100%;min-height:0;overflow:auto;box-sizing:border-box;background:var(--iro-sumi-2,#1c1813);color:var(--iro-washi,#f1e8d6);border:1px solid var(--iro-kin-4,#8a7348);border-radius:8px;padding:14px 16px;font-size:15px;line-height:1.6">
    ${shot ? `<div style="flex:0 1 auto;margin:auto 0;width:min(36vw,260px);display:flex;flex-direction:column;gap:6px">${im(shot, '100%')}${more.length ? `<div style="display:flex;gap:6px">${more.map(m => im(m, 'calc(50% - 3px)')).join('')}</div>` : ''}</div>` : ''}<div style="flex:1 1 auto;min-width:0;margin:auto 0">
    ${ch ? `<h2 id="pw-title" style="margin:0 0 6px;font-size:20px;color:var(--iro-kin-2,#e7c873)">${ch.name}の購入</h2>${lead ? `<button class="btn primary" id="pw-bundle" style="${btn};width:100%;margin:8px 0;min-height:56px;font-size:18px;display:flex;align-items:center;justify-content:center;gap:10px"><span aria-hidden="true" style="display:inline-flex;gap:3px">${['織', '豊', '徳'].map((k) => `<span style="display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border:2px solid currentColor;border-radius:50%;font-size:14px">${k}</span>`).join('')}</span><span>${K1230KEI ? '三編まとめて買う' : '残りの戦を全部まとめて買う'}<small style="display:block;font-size:14px;opacity:.9">${bundleBattles()}戦${bundlePriceTxt()}</small></span></button>` : ''}
    <p style="margin:4px 0">${ch.blurb}。</p>
    <p style="margin:4px 0">買うと${ch.n}戦が開きます${ch.note ? `（${ch.note}）` : ''}。一度買えば、ずっと遊べます（買い切り${pricePart(ch.pid, ch.price, '・', '')}）。</p>`
    : `<h2 id="pw-title" style="margin:0 0 6px;font-size:20px;color:var(--iro-kin-2,#e7c873)">${FULL_NAME}の購入</h2>${lead ? `<button class="btn primary" id="pw-bundle" style="${btn};width:100%;margin:8px 0;min-height:56px;font-size:18px;display:flex;align-items:center;justify-content:center;gap:10px"><span aria-hidden="true" style="display:inline-flex;gap:3px">${['織', '豊', '徳'].map((k) => `<span style="display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border:2px solid currentColor;border-radius:50%;font-size:14px">${k}</span>`).join('')}</span><span>${K1230KEI ? '三編まとめて買う' : '残りの戦を全部まとめて買う'}<small style="display:block;font-size:14px;opacity:.9">${bundleBattles()}戦${bundlePriceTxt()}</small></span></button>` : ''}
    <p style="margin:4px 0">${TENKA1 ? `天下布武期の${FREE_BATTLES}戦` : `最初の${FREE_BATTLES}戦`}は、ずっと無料で遊べます。${FULL_NAME}を買うと、残りの${n}戦がすべて開きます。</p>
    <p style="margin:4px 0">一度買えば、ずっと遊べます（買い切り${pricePart(FULL_PID, PRICE, '・', '')}）。</p>`}
    <p id="pw-msg" role="status" style="margin:2px 0;color:var(--iro-kin-2,#e7c873)"></p>
    ${canBuy ? '' : '<p style="margin:4px 0">購入の準備中です。今はすべての戦を遊べます。</p>'}
    ${inApp ? `<p style="margin:4px 0;color:var(--iro-shu-1,#e3b8a8)">支払いは${payVia()}で行います。${sp ? '支払いの画面は別の窓で開きます。' : ''}${F75PAY ? `返金は${payVia().trim()}の決まりに従います。` : '買った後は取り消せません。'}</p>` : ''}
    ${inApp && canBuy && !ownsProduct(BUNDLE_PID) && !lead && !(ch && !inBundle(ch.pid)) ? `<p style="margin:4px 0;font-size:13px;color:var(--iro-washi-2,#cfc4ae)">${ODA_FREE ? '織田・豊臣・徳川セット：豊臣編・徳川編が開きます（織田家編は無料）' : TENKA1 ? '織田・豊臣・徳川セット：天正期・豊臣編・徳川編が開きます' : '織田・豊臣・徳川セット：完全版（織田家編の残り）・豊臣編・徳川編が開きます'}</p>` : ''}
    <div style="display:flex;flex-wrap:wrap;justify-content:center${/[?&]f61gap=1(&|$)/.test((typeof location !== 'undefined' && location.search) || '') ? ';row-gap:4px' : ''}">
      ${canBuy ? (inApp ? `<button class="btn${lead ? '' : ' primary'}" id="pw-buy" style="${btn}">${ch ? `${ch.name}を買う${pricePart(ch.pid, ch.price)}` : `${FULL_NAME}を買う${pricePart(FULL_PID, PRICE)}`}</button>`
        : `<a class="btn primary" id="pw-buy" href="${webBuyHref}" target="_blank" rel="noopener" style="${btn};display:inline-flex;align-items:center;text-decoration:none">${TENKA1 ? '天正期' : '完全版'}を買う（${PRICE}）</a>`) : ''}
      ${inApp && !ownsProduct(BUNDLE_PID) && !K1230URI && !(ch && !inBundle(ch.pid)) ? `<button class="btn" id="pw-bundle" style="${btn}">織田・豊臣・徳川セットで買う${pricePart(BUNDLE_PID, BUNDLE.price, '（', bundleWasPart() + '）')}</button>` : ''}
      <button class="btn" id="pw-restore" style="${btn}">${ios ? '購入を復元する' : '買った鍵を入れる'}</button>
      <button class="btn" id="pw-close" style="${btn}">閉じる</button>
    </div>
    ${ios ? '' : `<form id="pw-key-form" hidden style="margin-top:24px">
      <p id="pw-key-help" style="margin:0 0 8px">${sp ? '買った鍵（cs_ で始まる字）は、払い終えた時の画面に出ます。' : '買った鍵は、購入先からの便りに書いてあります。'}鍵を写し取って、ここに貼ってください。</p>
      <label for="pw-key">買った鍵</label>
      <input id="pw-key" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="pw-key-help" style="display:block;box-sizing:border-box;width:100%;min-height:44px;margin:8px 0;padding:8px;font-size:16px;background:var(--iro-sumi,#14120f);color:var(--iro-washi,#f1e8d6);border:1px solid var(--iro-kin,#c2a25a);border-radius:4px">
      <button class="btn" id="pw-verify" type="submit" style="${btn}">鍵を確かめる</button>
    </form>`}</div></div>`;
  document.body.appendChild(el);
  const item = ch ? scn : 'full', shownAt = Date.now();
  const mp = (o) => Object.assign({ item, sec: Math.round((Date.now() - shownAt) / 1000) }, o || {});
  card = el; mt('fullView', mp());
  // Web は Gumroad の買う画面をこの頁の上に重ねて開く（ほかのサイトへ移らない）。読めない時は新しいタブで開く
  if (!inApp && GUMROAD_URL && !stripeHref()) loadGumroad();
  const msg = (t, error = false) => {
    const m = el.querySelector('#pw-msg');
    if (m) {
      m.textContent = error ? `！${t}` : t;
      m.style.border = error ? '1px solid #e38a74' : 'none';
      m.style.padding = error ? '8px' : '0';
      if (F64FIT) { const card = el.querySelector('.pw-card'); if (card) requestAnimationFrame(() => { card.scrollTop = card.scrollHeight; }); }   // 12/19 F64：知らせの箱で札が伸び、下の「復元・閉じる」の釦が切れて見える（844×390・英語）→ 下まで送って釦を見せる（既定は切）
    }
  };
  const opened = () => { closeCard(); onOpen && onOpen(); };
  paywallState = (o) => {
    if (!o) return;
    // 12/05 F12（K583）：保護者の承認待ち（StoreKit の .pending・殻は error:'pending'）は失敗ではない。承認されると殻の Transaction.updates から bought が届いて開く
    if (o.error === 'pending') { buyEnd(); msg('保護者の承認を待っています。承認されると、ここが開きます'); return; }
    if (o.error) { mt('fullBuyError', mp()); buyEnd(); msg('購入を確かめられませんでした。少し後でもう一度'); return; }
    if (o.cancelled) { mt('fullBuyCancel', mp()); buyEnd(); msg(''); return; }
    if (o.bought || o.owned || o.full) buyEnd();
    if (ch) {
      // 買った時の返事は bought だけ（owned は起動時・復元の時）
      if (((Array.isArray(o.owned) && (o.owned.includes(ch.pid) || o.owned.includes(BUNDLE_PID))) || o.bought === ch.pid || o.bought === BUNDLE_PID) && card) { if (o.bought) mt('fullBuyOk', mp({ item: o.bought === BUNDLE_PID ? 'bundle' : item })); opened(); }
      else if (o.restored) msg(restoreNone(o));
      return;
    }
    if (typeof o.full === 'boolean') {
      if ((o.full || (Array.isArray(o.owned) && o.owned.includes(BUNDLE_PID))) && card) { mt(o.restored ? 'restoreOk' : 'fullBuyOk', mp(o.bought === BUNDLE_PID ? { item: 'bundle' } : null)); opened(); }
      else if (!o.full && o.restored) msg(restoreNone(o));
    }
  };
  const buy = el.querySelector('#pw-buy');
  let buyT = 0;
  const buyEnd = (t) => { clearTimeout(buyT); buyT = 0; if (buy) buy.disabled = false; if (t) msg(t, true); };
  if (buy) buy.onclick = () => {
    mt('fullBuyTap', mp());
    if (sp) {
      if (buy.disabled) return;
      buy.disabled = true; msg('支払いの画面を別の窓で開いています…');
      stripeBuy(ch ? ch.pid : FULL_PID, { onWindow: (ok, url) => {
        if (card !== el) return;
        if (ok) msg('別の窓で支払いを済ませてください。済むと、ここが開きます');
        else { const m = el.querySelector('#pw-msg'); if (m) m.innerHTML = `<a href="${url}" target="_blank" rel="noopener" style="color:var(--iro-kin-2,#e7c873)">支払いの画面を開く</a>`; }
      } }).then((v) => {
        if (v && grantWeb(v.pids)) payPendingDrop(v.key);
        if (card !== el) return;
        if (v && (ch ? isChapterOwned(scn) : isFull())) { mt('fullBuyOk', mp()); opened(); }
        else { mt('fullBuyCancel', mp()); buyEnd(); msg(stripeLastError() ? '支払いを開けませんでした。もう一度押してください' : '', !!stripeLastError()); }   // 12/05 F42 K583：Worker に届かない時も字を出す（前は取りやめと同じ＝押しても何も起きないに見えた）。窓を閉じた取りやめは今まで通り何も出さない
      });
      return;
    }
    if (ios) {
      if (buyT) return;
      // F61（12/19・?f61net=1・既定切）：通信が無い時は殻へ送らず、武具屋と同じ「通信できません」で知らせる（前は「確かめられませんでした」）
      if (/[?&]f61net=1(&|$)/.test(location.search || '') && typeof navigator !== 'undefined' && navigator.onLine === false) { msg('通信できません。つながる所でもう一度押してください', true); try { const pc = document.querySelector('#paywall .pw-card'); if (pc) pc.scrollTop = pc.scrollHeight; } catch (e) { /* noop */ } return; }   // 12/24 F61：低い画面（844×390）で字が出ると札が伸び、閉じる・復元の釦が下に隠れた＝字の後に札の底まで寄せる（旗の中だけ）
      buy.disabled = true; msg('購入の画面を開いています…');
      // 返事が来ない・取りやめた時に「開いています」のまま残らない
      buyT = setTimeout(() => buyEnd('購入の画面が開きませんでした。もう一度押してください'), 12000);
      try { iap('buy', ch ? ch.pid : undefined); } catch (e) { buyEnd('購入の画面を開けませんでした'); }
    }
    else if (stripeHref() || GUMROAD_URL) {
      // 買い終えると、重ねた画面とメールに鍵が出る。そのまま下に貼れるよう、鍵の欄を先に開いておく
      const form = el.querySelector('#pw-key-form');
      if (form) { form.hidden = false; el.querySelector('#pw-key-help').textContent = '買い終えると、購入先からの便りに鍵が届きます。鍵を写し取って、ここに貼ってください。'; }
    }
  };
  // 全部入り：完全版・豊臣編・徳川編・見た目の品の全部が開く
  const bundle = el.querySelector('#pw-bundle');
  if (bundle) bundle.onclick = async () => {
    if (bundle.disabled) return;
    const bpid = bundleTapPid();   // K1995：編を持つ人は差額の品。01/01 六十本目：店に無い差額の品は頼まない（まとめの品へも落とさない）
    if (!bpid) { bundle.hidden = true; msg('まとめ買いは今は出来ません。編を一つずつ買えます', true); return; }
    bundle.disabled = true;
    mt('fullBuyTap', mp({ item: 'bundle' }));
    msg('購入の画面を開いています…');
    const ok = await buyProduct(bpid);
    if (card !== el) return;
    bundle.disabled = false;
    // 12/12 F11 K583：セットの札で店の画面を閉じた（取りやめた）だけなのに『買えませんでした』の誤りの字が出た。武具屋の品（cosmetics.js）と同じく、取りやめは字を出さない。
    //   12/12 司令塔の決めで既定は入。?k583bc=0 で前
    if (ok) { mt('fullBuyOk', mp({ item: 'bundle' })); opened(); }
    // 承認待ちは失敗ではない。返事を受けた直後も、上の案内を失敗の字で上書きしない。
    else if (lastBuyError === 'pending') msg('保護者の承認を待っています。承認されると、ここが開きます');
    else if (K583BC && lastBuyError === 'cancel') msg('');
    else msg('買えませんでした。少し後でもう一度', true);
  };
  el.querySelector('#pw-restore').onclick = async () => {
    if (ios) {
      const restore = el.querySelector('#pw-restore');
      if (restore.disabled) return;
      restore.disabled = true;
      if (buy) buy.disabled = true;
      msg('購入を確かめています…');
      try {
        const full = await restorePurchases();
        if (card !== el) return;
        if (ch ? isChapterOwned(scn) : full) {
          mt('restoreOk', mp());
          opened();
          window.dispatchEvent(new Event('購入を復元しました'));
        } else msg(restoreNone());
      } catch (e) { if (card === el) msg(e.message, true); }
      finally { restore.disabled = false; if (buy) buy.disabled = false; }
      return;
    }
    const form = el.querySelector('#pw-key-form');
    form.hidden = false;
    el.querySelector('#pw-key').focus();
  };
  const form = el.querySelector('#pw-key-form');
  if (form) form.onsubmit = async (event) => {
    event.preventDefault();
    const input = el.querySelector('#pw-key');
    const verify = el.querySelector('#pw-verify');
    if (verify.disabled) return;
    const key = input.value.trim();
    const wrongKey = '鍵が違います。便りの鍵をそのまま貼ってください';
    if (!key) { msg(wrongKey, true); input.focus(); return; }
    input.disabled = verify.disabled = true;
    msg('鍵を確かめています…');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      // 12/01：Stripe の鍵（cs_…）は確かめる先に聞き、払った品だけを開く（platform.js の verifyStripeBuy）
      if (/^cs_/.test(key)) {
        const pids = await verifyStripeBuy(key);
        if (card !== el) return;
        if (!pids.length) { msg(wrongKey, true); return; }
        if (!STRIPE.api) try { localStorage.setItem('risshin_stripe_cs', key); } catch (e) {}
        grantWeb(pids);
        if (ch ? isChapterOwned(scn) : isFull()) { mt('fullBuyOk', mp()); opened(); }
        else msg('この鍵の品は開きました。この戦は別の品です', true);
        return;
      }
      const response = await fetch('https://api.gumroad.com/v2/licenses/verify', {
        method: 'POST',
        body: new URLSearchParams({ product_id: GUMROAD_PRODUCT_ID, license_key: key, increment_uses_count: 'false' }),
        signal: controller.signal,
      });
      if (response.status === 429 || response.status >= 500) throw new Error();
      const result = await response.json();
      if (card !== el) return;
      const purchase = result.purchase;
      if (!response.ok || result.success !== true || !purchase || purchase.refunded || purchase.chargebacked || purchase.disputed) {
        msg(wrongKey, true);
        return;
      }
      // 起動時は残した印だけを使う。鍵を毎回確かめず、通信なしでも遊べる。
      try { localStorage.setItem(GUMROAD_LICENSE_KEY, key); } catch (e) {}
      setFull(true);
      mt('fullBuyOk', mp());
      opened();
    } catch (e) {
      if (card === el) msg('つながりません。少し後でもう一度', true);
    } finally {
      clearTimeout(timer);
      input.disabled = verify.disabled = false;
    }
  };
  el.querySelector('#pw-close').onclick = () => { mt('fullClose', mp()); closeCard(); onClose && onClose(); };
  // 購入札の操作を、下にある題や設定へ伝えない。
  el.onkeydown = (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); el.querySelector('#pw-close').click(); }
  };
  // 12/24 F64（K583・?f64fit=1・既定切）：Android の戻る釦（殻が document へ Escape を送る）も、買う待ちを含め札を閉じる。待ちの買い物は殻の返事が来れば錠が開く（札が無くても）
  if (F64FIT) { const bk = (ev) => { if (card !== el || !el.isConnected) { document.removeEventListener('keydown', bk, true); return; } if (ev.key === 'Escape') { ev.preventDefault(); el.querySelector('#pw-close').click(); } }; document.addEventListener('keydown', bk, true); }
  const first = (lead && el.querySelector('#pw-bundle')) || el.querySelector('#pw-buy') || el.querySelector('#pw-restore');
  first && first.focus();
}

// iOS が起動時・買った時に呼ぶ（札が出ていなくても印だけ更新する）
window.__iapState = (o) => {
  if (!o) return;
  if (o.prices) applyStorePrices(o.prices);
  flushMarks();
  if (typeof o.full === 'boolean' && !o.error) setFull(o.full);
  // owned：持っている品の ID の全部（起動時・復元の時）。bought／cancelled：その一品の買い物の結果
  if (Array.isArray(o.owned) && !o.error) {
    // 12/19 F64（K583・?f64keep=1）：買った物が消えない。復元（restored）以外の持ち物の一覧は「足す」だけ（空の一覧・欠けた一覧で今ある印を消さない：オフラインの起動・買えた返事の一覧が一品だけの時）
    setOwnedIds(F64KEEP && !o.restored ? [...ownedIds(), ...o.owned.filter((p) => p !== FULL_PID)] : o.owned.filter((p) => p !== FULL_PID));
    for (const p of o.owned) settleBuy(p, true);
  }
  if (o.bought && !o.error) { setOwnedIds([...ownedIds(), o.bought]); settleBuy(o.bought, true); }
  if (o.cancelled) { lastBuyError = 'cancel'; if (pendingBuy.has(o.cancelled)) settleBuy(o.cancelled, false); else settleAllBuys(); }
  if (o.error) { lastBuyError = typeof o.error === 'string' ? o.error : '失敗'; if (o.pid && pendingBuy.has(o.pid)) settleBuy(o.pid, false); else if (!pendingRestore) settleAllBuys(); }
  if (o.owned || o.bought) window.dispatchEvent(new Event('risshin-owned'));
  if (pendingRestore) {
    if (o.error || (o.restored && typeof o.full === 'boolean')) {
      const pending = pendingRestore;
      pendingRestore = null;
      clearTimeout(pending.timer);
      if (o.error) pending.reject(new Error('復元できませんでした。少し後でもう一度'));
      else pending.resolve(o.full);
    }
    return;
  }
  if (paywallState) paywallState(isUpPid(o.bought) || (Array.isArray(o.owned) && o.owned.some(isUpPid)) ? { ...o, bought: isUpPid(o.bought) ? BUNDLE_PID : o.bought, owned: Array.isArray(o.owned) ? [...o.owned, BUNDLE_PID] : o.owned } : o);   // K1995：差額の品は三編まとめとして札に伝える
};
