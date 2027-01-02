// 見た目の品（kaito 11/1）：甲冑・前立・旗指物・馬の毛色。一つ100〜300円。強さは変えず見た目だけ。
// 武具屋の中の「特別な品」に並べ、買った物は城下（武具屋の姿見）と戦で着られる。
// 持っている品は paywall.js（OWNED_KEY）、着ている品はこの鍵に持つ。どちらも保存とは別（state.js の save/load/migrate には触らない）。
// Web と自動の道具は全部無料（paywall.allFree）。品の ID・名前・値段は docs/iap_1101.md と同じにする。
import { IAP_IDS, K1230KEI, storeHas, ownsProduct, buyProduct, buyError, canBuyInApp, canBuyHere, canRestorePurchases, restorePurchases, confirmBuy, priceFor, pricePart } from './paywall.js';
import { ladderStep } from './state.js';
import { isEn } from './i18n.js';
import { wearLine, unwearLine } from './manpai.js';   // 廿九⑭ 書けずに着替えられない時は一行（?manpai=0 で前）

const P = `${IAP_IDS.head}look_`;   // K1992：品の頭は paywall.js の IAP_IDS 一か所
// slot：armor 具足の色・crest 兜の前立・flag 背の旗指物・horse 馬の毛色。同じ区分は一つだけ着る
export const COSMETICS = [
  { id: 'aka', slot: 'armor', name: '朱漆の具足（赤備え）', price: '300円', note: '胴も兜も朱の漆。遠くからも目立つ', look: { armor: 0x8e2416, lace: 0xb8342a, trim: 0xc9a24a, kbLac: 'shu' } },
  { id: 'kin', slot: 'armor', name: '金箔押の具足', price: '300円', note: '金の胴に紺の糸。大将らしい輝き', look: { armor: 0xa8823a, lace: 0x2e4468, trim: 0xe0bc5a, kbLac: 'kin' } },
  { id: 'kon', slot: 'armor', name: '黒漆に紺糸威の具足', price: '200円', note: '黒い漆に紺の糸。落ち着いた渋い色', look: { armor: 0x16120f, lace: 0x24305a, kbLac: 'kuro' } },
  { id: 'mika', slot: 'crest', name: '前立：三日月', price: '200円', note: '兜の前に金の三日月', look: { kbCrest: 'mika' } },
  { id: 'tentsuki', slot: 'crest', name: '前立：天衝', price: '200円', note: '兜の前に高い金の天衝', look: { kbCrest: 'tentsuki' } },
  { id: 'nichi', slot: 'crest', name: '前立：日輪', price: '200円', note: '兜の前に朱の日輪', look: { kbCrest: 'nichiR' } },
  { id: 'hata_shu', slot: 'flag', name: '旗指物：朱の旗', price: '100円', note: '背の旗を朱に', look: { flag: 'player_shu' } },
  { id: 'hata_shiro', slot: 'flag', name: '旗指物：白の旗', price: '100円', note: '背の旗を白に', look: { flag: 'player_shiro' } },
  { id: 'ashige', slot: 'horse', name: '馬の毛色：芦毛', price: '200円', note: '灰色に白の混じる毛の馬', kind: '芦毛' },
  { id: 'aoge', slot: 'horse', name: '馬の毛色：青毛', price: '200円', note: '黒くつやのある毛の馬', kind: '青毛' },
  // K586④（11/25）：陣羽織は武将印の交換所だけで手に入る（sealOnly＝店で売らない・アプリ内課金の品も足さない）。具足の上に羽織る（look.haori は胴の上の羽織の色）。
  //   手本：猩々緋羅紗の陣羽織（小早川秀秋所用・東京国立博物館）、紺羅紗の陣羽織（上杉謙信所用と伝わる・上杉神社）
  { id: 'jin_hi', slot: 'coat', sealOnly: true, name: '陣羽織：猩々緋', note: '鮮やかな緋の羅紗の陣羽織', look: { haori: 0xa8161a } },
  { id: 'jin_kon', slot: 'coat', sealOnly: true, name: '陣羽織：紺羅紗', note: '深い紺の羅紗の陣羽織', look: { haori: 0x1e2a4e } },
].map((c) => ({ ...c, pid: P + c.id }));
const BY = Object.fromEntries(COSMETICS.map((c) => [c.id, c]));
export const SLOT_NAME = { armor: '具足', crest: '前立', flag: '旗指物', horse: '馬', coat: '陣羽織' };

const WEAR_KEY = 'risshin_wear';
function wearing() { try { const o = JSON.parse(localStorage.getItem(WEAR_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function setWearing(o) { try { localStorage.setItem(WEAR_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
// 毎日の褒美でもらった品（K318・daily.js）。買った品の鍵（paywall の OWNED_KEY は復元で店の一覧に置き換わる）とは別に持つ
const GIFT_KEY = 'risshin_gift_looks';
const gifted = () => { try { const a = JSON.parse(localStorage.getItem(GIFT_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
export const giftStored = (id) => gifted().includes(id);
export const LOOK_KEYS = [GIFT_KEY, WEAR_KEY];
export const owns = (id) => !!BY[id] && (ownsProduct(BY[id].pid) || gifted().includes(id));
// 褒美の品を渡す。その区分に何も着ていなければ着せる
export function giftLook(id) {
  const c = BY[id]; if (!c) return null;
  if (!gifted().includes(id)) { try { localStorage.setItem(GIFT_KEY, JSON.stringify([...gifted(), id])); } catch (e) {} }
  if (!wearing()[c.slot]) wear(id);
  return c;
}
export const lookById = (id) => BY[id] || null;
// 着ている品（持っていない物は着ない：返金や別の端末）
// 買う前の札で試しに着せる品（札を閉じたら外す）
let trying = null;
const K583TRY = !(typeof location !== 'undefined' && /[?&]k583try=0/.test(location.search || ''));
export function worn(slot) { if (trying && trying.slot === slot) return trying; const id = wearing()[slot]; return id && BY[id] && BY[id].slot === slot && owns(id) ? BY[id] : null; }
export function wear(id) { const c = BY[id]; if (!c || !owns(id)) return; return setWearing({ ...wearing(), [c.slot]: id }); }
export function unwear(slot) { const o = wearing(); delete o[slot]; return setWearing(o); }

// playerLook の終わりに重ねる（本人だけ）。前立は兜が要るので、陣笠の段でも前立を着たら兜にする
export function dressLook(look) {
  for (const slot of ['armor', 'crest', 'flag', 'coat']) {
    const c = worn(slot);
    if (c) Object.assign(look, c.look);
  }
  if (worn('crest') && !String(look.hat).startsWith('kabuto')) { look.hat = 'kabuto'; look.real = 1; }
  if (worn('armor')) look.real = 1;
  return look;
}
// 本人の馬の毛色（着ていなければ null）
export const wornHorseKind = () => worn('horse')?.kind || null;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let busy = null;   // 買い物を待っている品の id
const F64LOOK = typeof location !== 'undefined' && /[?&]f64look=1(&|$)/.test(location.search || '');
let failed = null; // 買えなかった品の id（K583：押しても何も起きないに見えないよう字を出す）
let restoreMsg = '';
let stuck = null;   // 着る・外すが書けなかった品（次の描き直しに一度だけ字を出す）
// 武具屋の下に並べる「特別な品」
export function specialShopHtml() {
  // K1992（?k1230kei=1）：見た目の品は売らない。持っている品・もらった品だけ並べて着られる（買った人の品は残す）。一つも無ければ出さない
  if (K1230KEI && !COSMETICS.some((c) => owns(c.id))) return '';
  const app = canBuyHere();   // 12/02：Web の公開先も Stripe で買える
  const f77 = isEn() ? '<style>#sp-shop ~ .items .item .n small { margin-left: 8px !important; }</style>' : '';   // F77（12/19）→12/26 英語は既定で入（isEn の時だけ・日本語は空の字で変わらない）：題と種類の字の間
  return `${f77}<h3 class="tw-h" id="sp-shop" style="margin-top:16px">特別な品<small>見た目だけ。強さは変わらない</small></h3>${app && canRestorePurchases() ? `<div class="row" style="gap:8px;align-items:center"><button class="btn small" id="sp-restore">購入を復元する</button><span class="note" role="status" aria-live="polite">${esc(restoreMsg)}</span></div>` : ''}<div class="items">` + COSMETICS.filter((c) => (!c.sealOnly && !K1230KEI) || owns(c.id)).map((c) => {
    const own = owns(c.id), on = worn(c.slot)?.id === c.id;
    let act;
    if (on) act = `<span class="note">着ている</span><button class="btn small" data-sp-off="${c.slot}">外す</button>`;
    else if (own) act = `<button class="btn small" data-sp-wear="${c.id}">着る</button>`;
    else if (!app || (F64LOOK && window.__androidApp && !storeHas(c.pid))) act = '<span class="note">この端末では買えない</span>';   // 12/24 F64（?f64look=1・既定切）：Android の Purchases.java は見た目の品を Play に問い合わせない（PIDS が四つだけ）ので、押すと「品が見つかりません」になる。Play が返した品（店の値段が届いた品）だけ買う釦を出す。Play に品が無い間は「この端末では買えない」
    else if (busy === c.id) act = '<span class="note">購入の画面を開いています…</span>';
    else act = (failed === c.id ? `<span class="note" role="status">${buyError() === 'offline' ? '通信できません。つながる所でもう一度押してください' : buyError() === 'pending' ? '保護者の承認を待っています。承認されると、ここが開きます' : '買えませんでした。もう一度押せます'}</span>` : '') + `<button class="btn small" data-sp-buy="${c.id}">${priceFor(c.pid, c.price) ? `${priceFor(c.pid, c.price)}で買う` : '買う'}</button>`;
    if (stuck?.id === c.id && stuck.line) act = `<span class="note" role="status" style="margin-right:8px">${stuck.line}</span>${act}`;
    return `<div class="item ${on ? 'eq' : ''}"><div class="n">${esc(c.name)}<small>${SLOT_NAME[c.slot]}</small></div><div class="x">${esc(c.note)}</div><div class="a">${act}</div></div>`;
  }).join('') + '</div>';
}
// 確認札の中の姿：その品を着た本人（馬の毛色は馬に乗せて）。閉じる時に描く物を返す
export function lookOn(c, G) {
  return (cv) => {
    // 12/12 F11 K583：前は形の読み込みの間ずっと trying が立ち、その間に武具屋が描き直されると（取りやめ・失敗の答え）、買っていない品が「着ている・外す」に見えた
    //   （iPad 縦で読み込みが遅く起きた）。姿見を着せる一瞬だけ trying を立てる（12/12 司令塔の決めで既定は入。?k583try=0 で前）
    if (!K583TRY) trying = c;
    return import('./preview.js').then(({ Preview }) => {
      if (!cv.isConnected) return () => {};
      const pv = new Preview(cv);
      if (!pv.renderer) { cv.remove(); return () => {}; }
      if (K583TRY) trying = c;
      if (c.slot === 'horse') pv.setStep(G, Math.max(2, ladderStep(G)));
      else {
        pv.setLook(G);
        // 品の見える寄り：前立は兜の顔、具足は胴の全体（旗指物は旗の先まで入る元の引き）
        const cam = { crest: [1.8, 2.1, 1.72], armor: [1.25, 3.5, 1.05] }[c.slot];
        if (cam) { pv.holder.rotation.y = -0.45; pv.camera.position.set(0, cam[0], cam[1]); pv.camera.lookAt(0, cam[2], 0); }
        // 前立は顔の斜め前で止める（回すと兜の後ろが写る）
        if (c.slot === 'crest') pv.spin = 0;
      }
      if (K583TRY) trying = null;
      return () => pv.dispose();
    }).finally(() => { trying = null; });
  };
}
// 押した後は rerender（武具屋を描き直す。姿見も着けた物で描き直る）。G があれば確認札に試しに着た姿を出す
export function bindSpecialShop(rerender, G) {
  document.querySelectorAll('[data-sp-wear]').forEach((b) => b.onclick = () => { const id = b.dataset.spWear; stuck = wear(id) === false ? { id, line: wearLine() } : null; rerender(); stuck = null; });
  document.querySelectorAll('[data-sp-off]').forEach((b) => b.onclick = () => { const id = worn(b.dataset.spOff)?.id; stuck = unwear(b.dataset.spOff) === false ? { id, line: unwearLine() } : null; rerender(); stuck = null; });
  document.querySelectorAll('[data-sp-buy]').forEach((b) => b.onclick = async () => {
    const c = BY[b.dataset.spBuy];
    if (!c || busy) return;
    const yes = await confirmBuy({
      title: `${esc(c.name)}${pricePart(c.pid, c.price)}`, buy: priceFor(c.pid, c.price) ? `${priceFor(c.pid, c.price)}で買う` : '買う',
      lines: [esc(c.note) + '。', '見た目だけで、強さは変わりません。買うと、城下と戦でいつでも着られます。'],
      look: G ? lookOn(c, G) : null,
    });
    if (!yes) return;
    busy = c.id; failed = null; rerender();
    let ok = false;
    try { ok = await buyProduct(c.pid); } catch (e) { ok = false; }
    busy = null;
    // K583：失敗した時は字で知らせる（取りやめは知らせない）
    failed = !ok && buyError() !== 'cancel' ? c.id : null;
    stuck = ok && wear(c.id) === false ? { id: c.id, line: wearLine() } : null;
    rerender(); stuck = null;
  });
  const rs = document.getElementById('sp-restore');
  if (rs) rs.onclick = async () => {
    if (rs.disabled) return;
    rs.disabled = true; restoreMsg = '購入を確かめています…'; rerender();
    try { await restorePurchases(); restoreMsg = COSMETICS.some((c) => owns(c.id)) ? '復元しました' : '復元できる購入はありません'; }
    catch (e) { restoreMsg = e.message; }
    rerender();
  };
}
