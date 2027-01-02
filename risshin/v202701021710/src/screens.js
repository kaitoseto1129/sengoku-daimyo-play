import { bun } from './k1916v.js';   // K1916 折れ・字の大きさ（?k1916v=0 で前）
import './k1916_machi.js';   // K1916 町・問屋・登城の札の見た目
import { SBG, BYOBU, sbgPics, sbgFaces, sbgFaceEls, loadFirst } from './shutsujin_bg.js';
import { addSkip, dressSkip } from './k1686_skip.js';   // K1686 飛ばす釦の共通の部品
import { whyIcon } from './k1501_make.js';
import { simpleControls } from './simple_controls.js';
import { k1438On } from './k1438_buttons.js';
import { isEn, tr, LANG, setLang } from './i18n.js';   // 12/12 F15：戦の前の話の札を英語の時だけ段落で訳してから割る（下の nvLines）
const LN = (n) => (isEn() && n === '武将' ? 'Warlord' : n);   // 12/23 F75：出世の道の段の名。『武将』は表が二つ（階級 Warlord・オンライン Generals）で後者が勝っていた
import { epilogueLines } from './epilogue_k1212.js';   // 12/12 F11 編ごとの後日譚
import { warProgressHtml, WAR_CSS, K1312 } from './war_progress.js';   // 止めた時の「合戦の進行」（kaito 11/1 K）
import { healAfterBattle } from './wounds.js';
import { townTabOpen, K1220KUMI } from './town_unlock.js';   // K1231（kaito 12/20 UI-C）：合印・組の名簿と旗・馬の名・練度を画面から外す（?k1220kumi=0 で前）
import { validProgress, validExtra, readProgress, safeSave as save } from './save_guard.js';
import { isTouch } from './touch.js';
import { TOMO, tomoRoleName, RANK_CEIL, GRADE_CUT, RANKS, BATTLES, SCENARIOS, SCENARIO_ORDER, SCENARIO_PICK, zeni, scenarioKey, scenarioReady, ITEMS, TITLES, LADDER, HORSES, myHorse, ladderStep, rankLabel, equipDef, migrate, relOf, lineOf } from './state.js';
import { ninmuMap, oreme, K1848 } from './ninmu10.js';   // K1848
import { horsePrice, horseOff } from './horse_price.js';
import { kumiNin, kumiNinName, SAIDAI } from './kumi_nin.js';
import { tegaraHtml, TEGARA_LADDER, tegaraSeed, tegaraStep, miseruStep, tsugi } from './merit.js';
import { resultRow } from './k1480_tegara.js';   // K1480 この戦の点の内訳
import { DUTY } from './victory_card.js';
import { K1756C4, OWARI, K1756W, K1756CSS, ownStars, lateRows } from './k1756c4.js';
import './kekka_midashi_1227.js';   // 12/27 文句表の束2：織田家編の結果の札の見出し（落城・開城・滅亡・追い討ち。?mk1227a=0 で前）
// 12/27 文句表の束2（9 戦「はじめの2段のうち2段を果たした」が何の数か分からない）：束ねの一行を「前の2つの段も果たした」と言う。?try=1 の陰（?mk1227a=0 で前）
const MK1227A = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('mk1227a');
import { outcomeLines } from './battle_outcome.js';   // 退き口を果たす戦は結果の札でも「勝利」と言わない
import { drawMon, hasMon } from './textures.js';
import { BATTLE_MON } from './battle_mon.js';   // 12/28 文句表 今福5：結果の札の紋を戦ごとの自分の家の紋に
import { sfx, initAudio } from './audio.js';
import { S, MEM_TIGHT, reduceMotion, motionPreference, saveSettings, resetHints, resetSettings, BIND_DEFAULTS, bindReserved, validBind, BIND_LABELS, keyLabel, DIFFICULTY, K, hintSeen, K1220UI, ATO } from './settings.js';   // K1220UI：12/20 kaito（UI-B）止めた札の［設定］を外す
import { Preview } from './preview.js';
import { illustHtml, illustKey, shiroKey, mountIllust, illustURL, storyShot } from './illust.js';
import { SHIRO } from './k1485_shiro_list.js';
import { odaTown, odaPromoKakun, setOdaDiagram, ODA_REL_NAME } from './oda_town.js';
import { kakoiGaugeText, kakoiStageWord } from './kakoi.js';
import { nagayaHtml, nagayaBind, nagayaOn } from './nagaya.js';
import { kumiHtml, kumiBind } from './kumi.js';
import { toiyaHtml, toiyaBind, TOIYA_ICON, toiyaCheap, spendLog, tnote } from './toiya.js';
import { realmHtml, realmBind, REALM_ICON, realmBossHtml, realmLeft, realmTodo } from './realm.js';
import { monjoHtml, mountMonjo } from './domain.js';
import { rankupHtml, rankupDetailsHtml, drawRankup } from './rankup.js';
import { MIBUN_ON, promoLine } from './mibun.js';
import { trackFeedback } from './count.js';
import { readZukanRaw, readDojoBest, readDojoDetail, exportExtra, mergeExtra } from './zukan_store.js';
import { battleTimeline, TIMELINE_STYLE } from './kiroku.js';
import { pickTip } from './tips.js';
import { openGlossary, watchGlossaryScreens } from './glossary.js';
import { watchFirstHelp, stopFirstHelp, resetFirstHelp } from './first_help.js';
import { ronkoHtml } from './ronko.js';
import { battleTalk, battleTalkHtml, bindBattleTalk, stopBattleTalk } from './battle_talk.js';
import { TALKS } from './talk_scene.js';
import { COMMUNITY_URL } from './community.js';
import { crashNoteText } from './crash_note.js';
import { bugMailUrl, mailClick } from './feedback.js';
import { offerNoAds, buyNoAds } from './ads.js';
import { ZENI1 } from './zeni1.js';   // K2011 ?zeni1=1
import { ODA_FREE, houseShown, canRestorePurchases, restorePurchases, isFull, isBattleLocked, remainingBattles, showPaywall, PRICE, CHAPTERS, NOADS, canBuyInApp, canBuyHere, pricePart, FULL_PID, FULL_NAME, FREE_END } from './paywall.js';
import { specialShopHtml, bindSpecialShop } from './cosmetics.js';
import { k1431Title } from './k1431_title.js';
import { k1446Title } from './k1446_title.js';
import { k1479Title } from './k1479_title.js';
import { hajimariPrep, K1892F } from './k1851_hajimari.js';
import { K1915 } from './k1915_keiken.js';   // K1892 始まりの動画の先読み
import { checkpointFor } from './battle_checkpoint.js';
import { manpaiTitle, leaveText, townText, retryText } from './manpai.js';   // 廿九⑭ 満杯の端末：残ると言う字を本当の字に（?manpai=0 で前）
import { k1488On, drawPauseMap, pauseMapLegend } from './k1488_chizu.js';   // K1488 一時停止の地図

watchGlossaryScreens();
window.addEventListener('購入を復元しました', () => notice('復元しました'));
// 11/18 審査の照らし（k365-cloud-45）：アプリ（WKWebView）でクレジット等の外のリンクを押すと、ゲームの頁が外の頁へ移って戻れなくなる（2.1・4.0 で落ちやすい）。
//   アプリの時だけ、外の http(s) のリンクは頁を移さず、新しい窓（包みが対応していれば Safari）で開く
document.addEventListener('click', (e) => {
  const a = e.target && e.target.closest && e.target.closest('a[href]');
  if (!a || !/^https?:/i.test(a.getAttribute('href') || '')) return;
  const app = !!(window.__iosApp || window.__androidApp || location.protocol === 'app:' || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.iap));
  if (!app) return;
  try { if (new URL(a.href).origin === location.origin) return; } catch (err) { return; }
  e.preventDefault();
  try { window.open(a.href, '_blank', 'noopener'); } catch (err) { /* 開けなくてもゲームの頁は残す */ }
}, true);

// 題と設定から、押した時だけ購入札を開く。無料の Web と購入済みには出さない。
const offerFull = () => !ODA_FREE && !isFull() && !!(window.__iosApp || window.webkit?.messageHandlers?.iap);   // 12/14 織田家編は無料：完全版の買う釦を出さない
// 鍵の掛かった戦（完全版・追加の章）に、買える品の名を添える。アプリの外では鍵が無いので出さない
const lockName = (scn, id) => canBuyHere() && isBattleLocked(scn, id) ? (CHAPTERS[scn] ? CHAPTERS[scn].name : FULL_NAME) : '';
let fullResultDismissed = false;
const fullPurchaseButton = (prominent = false) => !offerFull() ? '' : `<button type="button" class="btn ${prominent ? 'primary' : 'small'}" id="full-purchase" style="min-height:${prominent ? 48 : 44}px;font-size:16px;${prominent ? 'flex-basis:100%;margin:0;letter-spacing:0' : ''}">${FULL_NAME}を買う${pricePart(FULL_PID, PRICE)}${prominent ? `・残りの${remainingBattles()}戦が遊べる` : ''}</button>`;
function bindFullPurchase() {
  const button = $('full-purchase');
  if (!button) return;
  button.onclick = () => showPaywall(() => {
    const result = $('full-result');
    if (result) result.remove(); else button.remove();
    notice(`${FULL_NAME}が開きました`);
  }, () => {
    const result = $('full-result');
    if (result) {
      fullResultDismissed = true;
      result.remove();
      $('ev-actions').querySelector('button')?.focus({ preventScroll: true });
    } else button.focus({ preventScroll: true });
  });
}

// ボタンに触れたときの小さな音
let hoverT = 0;
document.addEventListener('mouseover', (e) => {
  const b = e.target.closest && e.target.closest('.btn, .tabs button, .choices button');
  if (!b || b.disabled) return;
  const now = performance.now();
  if (now - hoverT > 60) { hoverT = now; sfx('hover'); }
});

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 保存から来る数の欄を札に入れる時は、有限の数にする（持ち込みの記録の字をそのまま挟まない）
const num0 = (v) => (Number.isFinite(+v) ? +v : 0);

// 画面ごとのキー操作（画面が変わると差し替わる）
let screenKeys = null;
let titleResize = null;
let titleBands = null;
function stopTitleResize() { if (titleResize) window.removeEventListener('resize', titleResize); titleResize = null; titleBands?.disconnect(); titleBands = null; }
window.addEventListener('keydown', (e) => {
  if (!screenKeys || $('screen').hidden || e.isComposing || e.repeat) return;
  if (e.target.closest?.('[contenteditable]')) return;
  // 焦点のあるボタン・開閉の見出しでの Enter／Space は、そのボタンの働きに任せる（別の操作が走らないように）
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button, summary, a, [role=button], [role=tab]')) return;
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
    if (e.key !== 'Escape' && (e.target instanceof HTMLTextAreaElement || e.key !== 'Enter')) return;
  }
  if (e.target.closest?.('.confirm-row')) return;
  screenKeys(e);
});

// 版の番号（題・後日譚のクレジットで同じ物を出す。927）
// K1396（kaito 12/23「これ読むを押さなくても、自然に出しといて」）：出陣前の「戦の背景と心得」は畳まず初めから出す。?k1396=0 で前
const K1396S = () => !(globalThis.__k71off ? globalThis.__k71off('k1396') : /[?&]k1396=0/.test(location.search));
export const VERSION = '第0.6版';
// 動きを減らす：ゲームの設定か OS の設定
export const RM = reduceMotion;
// 取り消せない操作の確認札（何が消えるかを書き、安全な「やめる」を先に置いて焦点を当てる）
let cfN = 0;
export function confirmBox(box, msg, yesLabel, onYes, { noLabel = 'やめる', sub = '元に戻せません。' } = {}) {
  // 札の名は文から取る（二度読まれないよう aria-live は付けない）。やめたら札を開いた釦へ焦点を戻す
  const opener = document.activeElement;
  const surface = box.closest('#screen, #pause') || box.parentElement;
  surface?.querySelectorAll('.confirm-row [data-cf=no]').forEach((button) => button.click());
  const id = `cf-msg-${++cfN}`;
  box.innerHTML = `<div class="confirm-row" role="alertdialog" aria-labelledby="${id}"${sub ? ` aria-describedby="${id}-s"` : ''}><div class="cf-msg"><b id="${id}">${esc(msg)}</b>${sub ? `<small id="${id}-s">${esc(sub)}</small>` : ''}</div><div class="row"><button class="btn small" data-cf="no">${esc(noLabel)}</button><button class="btn small danger" data-cf="yes">${esc(yesLabel)}</button></div></div>`;
  const no = box.querySelector('[data-cf=no]');
  no.onclick = () => { box.innerHTML = ''; if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true }); };
  const yes = box.querySelector('[data-cf=yes]');
  yes.onclick = () => { yes.disabled = true; onYes(); };
  box.querySelector('.confirm-row').onkeydown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); no.click(); }
    else if (e.key === 'Tab') {
      e.stopPropagation();
      if (e.shiftKey && e.target === no) { e.preventDefault(); yes.focus({ preventScroll: true }); }
      else if (!e.shiftKey && e.target === yes) { e.preventDefault(); no.focus({ preventScroll: true }); }
    } else if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
  };
  no.focus({ preventScroll: true });
  // K1511（kaito 12/25「２回目の確認の時にもっと画面いっぱいに」）：戦を止めた画面の「ホームへ戻る」の確かめは、左の列の下でなく画面の真ん中に大きく出す。?try=1 の裏・?k1511=0 で前
  box.classList.remove('k1511');
  if (box.id === 'pm-confirm' && /(ホーム|タイトル)へ戻る/.test(yesLabel) && !(globalThis.__k71off ? globalThis.__k71off('k1511') : true)) {
    if (!document.getElementById('k1511-css')) { const st = document.createElement('style'); st.id = 'k1511-css'; st.textContent = K1511_CSS; document.head.appendChild(st); }
    surface.appendChild(box);   // 列の中に置いたままだと、列の枠に縛られる
    box.classList.add('k1511');
    return;
  }
  // K1857（aimi 12/30「大きく上に出して」）：始め直しの確かめは、下の細い札でなく、後ろを暗くして画面の上の方に大きく出す（画面は送らない）。?k1857=0 で前
  if (box.id === 'new-confirm' && !/[?&]k1857=0(&|$)/.test(location.search)) {
    if (!document.getElementById('k1857-css')) { const st = document.createElement('style'); st.id = 'k1857-css'; st.textContent = K1857_CSS; document.head.appendChild(st); }
    box.classList.add('k1857');
    return;
  }
  // K1436（kaito 12/24「新しく始める押すと下に画面が動くのやめて」）：題の画面の確認札は画面の下に重ねて出し、画面を送らない。?k1436=0 で前
  if (box.id === 'new-confirm' && !(globalThis.__k71off ? globalThis.__k71off('k1436') : /[?&]k1436=0/.test(location.search))) {
    if (!document.getElementById('k1436-css')) { const st = document.createElement('style'); st.id = 'k1436-css'; st.textContent = '#new-confirm:not(:empty){position:fixed;left:50%;transform:translateX(-50%);bottom:max(12px,env(safe-area-inset-bottom,0px));width:min(94vw,1100px);margin:0;z-index:60}'; document.head.appendChild(st); }
    return;
  }
  scrollIn(box, 'nearest');
}

// K1511：色と枠は一時停止の確かめの札（.confirm-row）のまま、後ろを暗くして大きくする
const K1511_CSS = `#pause #pm-confirm.k1511:not(:empty){position:fixed;inset:0;z-index:90;box-sizing:border-box;margin:0;overflow-y:auto;display:flex;background:rgba(var(--iro-sumi-0-c,6,5,4),.86);padding:calc(12px + env(safe-area-inset-top,0px)) calc(12px + env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px))}
#pause #pm-confirm.k1511 .confirm-row{box-sizing:border-box;margin:auto;width:min(100%,900px);min-height:min(76vh,460px);display:flex;flex-direction:column;justify-content:center;gap:clamp(20px,7vh,44px);padding:24px clamp(16px,4vw,48px);border-width:2px;background:var(--sumi)}
#pause #pm-confirm.k1511 .cf-msg b{display:block;font-size:max(24px,calc(30px * var(--text-scale,1)));margin-bottom:12px}
#pause #pm-confirm.k1511 .cf-msg small{font-size:max(16px,calc(18px * var(--text-scale,1)))}
#pause #pm-confirm.k1511 .row{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}
#pause #pm-confirm.k1511 .row .btn{flex:1 1 220px;max-width:340px;min-height:64px;margin:0;font-size:max(18px,calc(21px * var(--text-scale,1)))}
body:has(#pm-confirm.k1511:not(:empty)) .march-skip{visibility:hidden!important}`;

// K1857：始め直しの確かめ。釦は二つとも同じ大きさで、安全な「やめる」が先のまま
const K1857_CSS = `#screen #new-confirm.k1857:not(:empty){position:fixed;inset:0;transform:none;width:auto;margin:0;z-index:90;box-sizing:border-box;overflow-y:auto;display:flex;justify-content:center;align-items:flex-start;background:rgba(var(--iro-sumi-0-c,6,5,4),.78);padding:max(clamp(8px,7vh,76px),env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(8px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px))}
#screen #new-confirm.k1857 .confirm-row{box-sizing:border-box;margin:0;width:min(100%,1080px);max-height:none;display:flex;flex-direction:column;gap:clamp(14px,4.5vh,40px);padding:clamp(16px,5vh,48px) clamp(18px,4vw,56px);border-width:2px;border-left-width:6px;background:var(--sumi)}
#screen #new-confirm.k1857 .cf-msg b{display:block;line-height:1.6;font-size:max(20px,calc(clamp(20px,2.3vw,34px) * var(--text-scale,1)))}
#screen #new-confirm.k1857 .cf-msg small{margin-top:8px;font-size:max(16px,calc(clamp(16px,1.6vw,23px) * var(--text-scale,1)))}
#screen #new-confirm.k1857 .row{position:static;display:flex;flex-wrap:wrap;gap:16px;padding:0;background:none}
#screen #new-confirm.k1857 .row .btn{flex:1 1 220px;margin:0;min-height:clamp(54px,9vh,84px);font-size:max(18px,calc(clamp(18px,1.9vw,28px) * var(--text-scale,1)))!important}`;

// 521〜540 で足した見た目（index.html は別の人が触るので、ここに置く）
const UX_CSS = `<style>
  /* 本文は十五画素、補足は十三画素を下限にする。字だけを拡大し、札の中で折り返す。 */
  #screen .lead { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .story p { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .keys:not(.tk) { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .keys.tk { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .note { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .settings .s-row label { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .settings .s-row output { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .confirm-row .cf-msg { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .legend { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .savebox { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .timeline .tl-row .r { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .titles div, #screen .titles div > small:not(.only) { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .titles div b { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev-more { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev-prog .lbl { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev2 .ev-fail p { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev2 .ev-fail .adv { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev2 .ev-sq { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev2 .ev-rel { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev2 .ev-gnote { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev2 .ev-conds span { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev2 .ek-realm { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev-pay ul { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ld-cond { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ld-cols p { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .promo-cine .pc-say .who { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .base .fac { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .base .prep div { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .base .roster .rr > span, #screen .base .roster .rr > div { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .base .tw-ledger { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .base .tw-next .m span { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .base .tw-stage { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .base .rlegend { font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .rel4 small { font-size: max(13px, calc(13px * var(--text-scale, 1))) !important; line-height: 1.6; }
  /* 携帯横でも読む文と数を潰さず、札の中で折り返す。 */
  #screen .records b { font-variant-numeric: tabular-nums; }
  #screen .records > * { min-width: 0; overflow-wrap: anywhere; }
  #screen .timeline .tl-row { grid-template-columns: minmax(0, 160px) minmax(0, 1fr) minmax(80px, max-content); }
  #screen .timeline .tl-row > * { min-width: 0; overflow-wrap: anywhere; }
  #screen .aiji { grid-template-columns: repeat(3, minmax(0, 1fr)); max-width: 444px; }
  #screen .aiji button { overflow-wrap: anywhere; line-height: 1.5; }
  #screen .field label { font-size: max(13px, calc(13px * var(--text-scale))); line-height: 1.6; }
  #screen .q :is(p, legend) { font-size: max(15px, calc(15px * var(--text-scale))); line-height: 1.7; }
  #screen .histnote { font-size: max(15px, calc(15px * var(--text-scale))); }
  #screen .talk > div:not(.choices) { font-size: max(15px, calc(15px * var(--text-scale))); line-height: 1.8; }
  #screen .promo .unl { font-size: max(15px, calc(15px * var(--text-scale))); line-height: 1.7; }
  #screen .item .n small { display: inline-block; margin-left: 0; margin-right: 8px; }
  #screen .facts dd { overflow-wrap: anywhere; min-width: 0; }
  #screen .records small { display: block; line-height: 1.5; }
  #screen .keys > div { min-width: 0; overflow-wrap: anywhere; }
  #screen .keybind button b { white-space: normal; overflow-wrap: anywhere; }
  #screen pre.copy { tab-size: 2; overflow-wrap: anywhere; line-height: 1.6; }
  #screen #io-text { line-height: 1.6; }
  #screen .ev-prog .lbl { flex-wrap: wrap; gap: 8px; }
  #screen .grade:not(.g-甲上) { color: var(--shu-text); }

  /* 横向きの札は読みやすさを保ち、操作の結果を重ねない。 */
  #screen .fb-box textarea { box-sizing: border-box; padding: 8px; background: var(--sumi-2); color: var(--washi); border: 1px solid var(--washi-dim); font-size: max(16px, calc(16px * var(--text-scale))); }
  #screen .fb-box [aria-pressed=true] { border-color: var(--kin); background: rgba(var(--iro-kin-c,194,162,90),.16); }
  #screen .fb-box [aria-pressed=true]::before { content: '● '; color: var(--kin); }
  #screen .confirm-row { scroll-margin-block: 72px 16px; max-height:calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)); overflow-y:auto; overscroll-behavior:contain; }
  #screen .confirm-row > .row { position:sticky; bottom:0; background:var(--sumi-2); padding:8px 0; }
  #screen .confirm-row .row { gap: 8px; }
  #screen .keys { line-height: 1.6; }
  #screen .keys.tk { grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); }
  #screen .gloss { grid-template-columns: minmax(0, 9em) minmax(0, 1fr); font-size: max(15px, calc(15px * var(--text-scale))); }
  #screen .facts { grid-template-columns: minmax(0, 10em) minmax(0, 1fr); gap: 8px 16px; }
  #screen .people .p p { font-size: max(15px, calc(15px * var(--text-scale))); }
  #screen .choices button { font-size: max(15px, calc(15px * var(--text-scale))); line-height: 1.6; }
  #screen .item .x { font-size: max(13px, calc(13px * var(--text-scale))); line-height: 1.6; }
  #screen .keybind button { flex-wrap: wrap; }
  #screen .field input { font-size: max(16px, calc(26px * var(--text-scale))); }
  #screen .settings select { font-size: max(16px, calc(16px * var(--text-scale))); }
  #screen .settings .s-row:has(input[type=checkbox]) label { min-height: 44px; display: flex; flex-direction: column; justify-content: center; cursor: pointer; }
  #screen .settings input[type=range] { box-sizing: border-box; }
  #screen #io-text { width: 100%; padding: 8px; min-height: 88px; font-size: 16px; overflow-wrap: anywhere; background: var(--sumi-2); color: var(--washi); border: 1px solid var(--washi-dim); }
  #screen .btn:disabled { opacity: 1; color: var(--washi-dim); border-style: dashed; background: var(--sumi-2); }


  /* 評定は記録を正しく読み、拡大した字も札の中で送れるようにする。 */
  #screen .ev2 .ek .note { color: var(--iro-kin-5,#5a4a36); font-size: max(13px, calc(13px * var(--text-scale, 1))); }
  #screen .ev2 .ev-big .sb { color: var(--shu-text); }
  #screen .ev2 .evc p { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; display: block; overflow-wrap: anywhere; }
  #screen .ev2 .evc p:is(.g, .l) { display: grid; grid-template-columns: 3.4em minmax(0, 1fr); }
  #screen .ev2 .evc-h { flex-wrap: wrap; }
  #screen .ev2 .ek-h > div { min-width: 0; overflow-wrap: anywhere; }
  #screen .ev2 .ek-foot .ek-t { white-space: normal; }
  #screen .ev2 .ev-body { mask-image: none; -webkit-mask-image: none; }
  #screen .ev2 summary { min-height: 44px; box-sizing: border-box; padding-block: 8px; line-height: 1.6; }
  #screen .ev2 .ledger .ln { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(3em, max-content); }
  #screen .ev2 .ledger .ln > * { min-width: 0; overflow-wrap: anywhere; }
  #screen .ev2 .ek-c ul { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  #screen .ev2 .ek-foot q { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }

  .slotcard .sl-g { display: flex; gap: 4px; margin-top: 4px; flex-wrap: wrap; }
  .slotcard .sl-g i { font-style: normal; font-size: max(13px, calc(13px * var(--text-scale, 1))); line-height: 1.4; padding: 0 4px; border: 1px solid var(--line); color: var(--washi-dim); }
  .slotcard .sl-g i.g-甲上 { border-color: var(--kin); color: var(--kin); }
  .scn .sc-path { display: block; margin-top: 4px; color: var(--washi-dim); font-size: max(12px, calc(12.5px * var(--text-scale, 1))); line-height: 1.6; }
  .scn .sc-path b { color: var(--kin); font-weight: 500; }
  .story .st-who { font-size: max(13px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); letter-spacing: .12em; margin: -10px 0 26px; }
  .story .st-who b { color: var(--kin); font-weight: 500; }
  .story .st-tip { max-width: 32em; margin: 4px auto 28px; text-align: left; border: 1px solid rgba(var(--iro-kin-c,194,162,90),.5); border-left: 3px solid var(--kin); background: rgba(var(--iro-kin-c,194,162,90),.07); padding: 12px 16px; opacity: 0; animation: ln .8s ease-out forwards; }
  .story .st-tip small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .3em; color: var(--kin); margin-bottom: 4px; }
  .story .st-tip span { font-size: max(12px, calc(15px * var(--text-scale, 1))); line-height: 1.8; color: var(--washi); }
  .story.fast p, .story.fast .st-tip { animation-delay: 0s !important; animation-duration: .01s !important; }
  .story .st-skip { font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-faint); margin-top: 6px; }
</style>`;
// 横向きの携帯では、読む所だけを送り、進む釦は画面に残す。
// 地図と読み込みは画面の中身を替えるため、この一枚だけは頭に置いて使い回す。
const mobileScreenStyle = document.createElement('style');
mobileScreenStyle.id = 'mobile-screen-css';
mobileScreenStyle.textContent = `
  #screen :is(.btn, .tabs button, .choices button, summary) { min-height:44px; box-sizing:border-box; }
  #screen .btn.primary { min-height:48px; }
  #screen .st-more summary { padding:8px 12px; border:1px solid var(--line); cursor:pointer; font-size:max(15px, calc(15px * var(--text-scale, 1))); }
  #screen :is(.row, .choices) { gap:8px; }
  @media (orientation:landscape) and (max-height:520px) {
    #screen { --menu-top:0px; --menu-bottom:calc(8px + env(safe-area-inset-bottom, 0px)); padding-inline:max(16px, env(safe-area-inset-left, 0px)) max(16px, env(safe-area-inset-right, 0px)); }
    #screen.has-back { --menu-top:calc(max(10px, env(safe-area-inset-top, 0px)) + 52px); padding-top:var(--menu-top); }
    html.touch.inframe #screen.has-back { --menu-top:calc(122px + env(safe-area-inset-top, 0px)); }
    #screen .wrap:has(#tt-home) { padding-top:8px; }
    #screen #tt-home:has(.savebox) .tt-lead { display:none; }
    #screen #tt-home .title-act { position:fixed; inset:auto 0 0; margin:0; padding:8px max(16px, env(safe-area-inset-right, 0px)) var(--menu-bottom) max(16px, env(safe-area-inset-left, 0px)); background:var(--sumi); display:flex; gap:8px; border-top:1px solid var(--line); }
    #screen #tt-home .title-act > .btn { flex:1; }
    #screen #tt-home .tt-sub { flex-basis:100%; margin:0; padding:0; border:0; gap:8px; }
    #screen #tt-home .tt-sub .btn { flex:1; padding-inline:8px; }
    #screen #tt-save-note { display:none; }
    #screen #tt-home .title-act .hintk { display:none; }
    #screen #ng .ng-act { position:fixed; inset:auto 0 0; margin:0; padding:8px max(16px, env(safe-area-inset-right, 0px)) var(--menu-bottom) max(16px, env(safe-area-inset-left, 0px)); background:var(--sumi); border-top:1px solid var(--line); }
    #screen #ng .ng-act .hintk { display:none; }
    #screen .st-screen { height:calc(100dvh - var(--menu-top) - var(--menu-bottom)); padding-block:0; box-sizing:border-box; display:flex; flex-direction:column; gap:8px; }
    #screen .st-screen .st-h { margin:0; font-size:24px; }
    #screen .st-screen .settings { flex:1; min-height:0; max-width:none; gap:8px; grid-template-rows:auto auto minmax(0, 1fr); }
    #screen .st-screen .st-tabs { margin:0; gap:8px; }
    #screen .st-screen .st-tools { display:flex; align-items:center; gap:8px; }
    #screen .st-screen .st-tools p { margin:0; flex:1; font-size:13px; }
    #screen .st-screen #st-panel { min-height:0; overflow-y:auto; overscroll-behavior:contain; padding:0 4px 8px; }
    #screen .st-screen .st-act { position:static; flex:none; margin:0; padding:0; background:var(--sumi); }
    #screen .st-screen .s-row { gap:8px; grid-template-columns:minmax(180px, 1fr) minmax(140px, 1fr) 60px; }
    #screen .st-screen input[type=checkbox] { width:44px; height:44px; }
    #screen .story.short { min-height:0; height:calc(100dvh - var(--menu-top)); display:flex; flex-direction:column; gap:8px; }
    #screen .story.short .st-body { flex:1; min-height:0; width:100%; overflow-y:auto; overscroll-behavior:contain; padding-top:8px; }
    #screen .story.short .st-actions { flex:none; width:100%; margin:0; padding:8px 0 var(--menu-bottom); background:var(--sumi); border-top:1px solid var(--line); }
    #screen .story.short .st-mission { max-width:42em; margin:8px auto; }
    #screen .base { height:calc(100dvh - var(--menu-top)); box-sizing:border-box; padding-block:8px var(--menu-bottom); grid-template-columns:180px minmax(0, 1fr); gap:16px; }
    #screen .base > aside { display:block; min-height:0; overflow-y:auto; overscroll-behavior:contain; }
    #screen .base > main { display:flex; flex-direction:column; min-height:0; min-width:0; gap:8px; }
    #screen .base .th, #screen .base .townsky { display:none; }
    #screen .base .tw-next { flex:none; margin:0; gap:8px; }
    #screen .base .tw-next .m span { display:none; }
    #screen .base .tw-tabg { flex:none; display:flex; flex-wrap:nowrap; overflow-x:auto; gap:8px; margin:0; padding:0 0 4px; }
    #screen .base .tw-tabg .grp { display:flex; flex:none; flex-wrap:nowrap; gap:8px; padding:0; margin:0; border:0; }
    #screen .base .tw-tabg .gl { display:none; }
    #screen .base .tw-tabg button { flex:none; white-space:nowrap; }
    /* 11/21 cloud-25：札が八つ（長屋・馬屋が開く）になると iPhone 横 874 で『日誌』が画面の外（846）へはみ出した。狭い所は札の絵を外し横の余白を詰める */
    #screen .base .tw-tabg button { padding-inline:8px; }
    #screen .base .tw-tabg button > svg { display:none; }
    /* 11/21 cloud-25（K516）：英語では札の印（話・稽・買）が語になり（Talk・Train・Buy）札の並びが 874 で 1166 まで伸びた。英語の時は印を字の無い小さな丸にする（読み上げの名は aria-label に残る） */
    html[lang=en] #screen .base .tw-tabg .tdot { width:10px; height:10px; padding:0; border-radius:50%; overflow:hidden; text-indent:16px; white-space:nowrap; vertical-align:middle; }
    /* 英語は札の名が長く（Armory・Merchant・Barracks…）一列では 874 に入らないので二段に折る（横へ流すと右の札が画面の外に隠れる） */
    html[lang=en] #screen .base .tw-tabg, html[lang=en] #screen .base .tw-tabg .grp { flex-wrap:wrap; row-gap:4px; overflow-x:visible; }
    html[lang=en] #screen .base .tw-tabg .grp { display:contents; }
    /* 844 では英語の次の戦の名（Battle of Mitsukuri Castle）が字の間の空きで札から切れた。英語は字の間を詰め、入らなければ折る */
    html[lang=en] #screen .base .tw-next .m b { letter-spacing:0; white-space:normal; overflow:visible; text-overflow:clip; }
    #screen .base .tw-content { flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; }
    #screen .eval.ev2 { height:calc(100dvh - var(--menu-top)); padding-top:8px; }
    #screen .ev2 .ev-actbar { padding:8px 16px var(--menu-bottom); background:var(--sumi); gap:8px; }
    #screen .ev2 .ev-actbar .skiphint { display:none; }
    #screen .ev2 #ev-actions { gap:8px; }
    #screen.jp-open .jp .jp-tools { top:max(10px, env(safe-area-inset-top, 0px)); right:max(16px, env(safe-area-inset-right, 0px)); max-width:calc(100% - 200px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)); }
    #screen.jp-open .jp .jp-season { top:calc(max(10px, env(safe-area-inset-top, 0px)) + 52px); left:max(16px, env(safe-area-inset-left, 0px)); }
    #screen.jp-open .jp-side { padding-top:calc(max(10px, env(safe-area-inset-top, 0px)) + 52px); padding-right:max(16px, env(safe-area-inset-right, 0px)); padding-bottom:var(--menu-bottom); }
    #loading > div:not(#ld-slides) { max-width:720px; width:100%; text-align:center; }
    #loading .ldmon { width:64px; height:64px; margin-bottom:12px; }
    #loading .ld { font-size:20px; letter-spacing:.1em; }
    #loading p { margin-top:8px; line-height:1.6; }
    #loading #ld-lore { margin-top:8px; grid-template-columns:1fr 1fr; gap:16px; }
    #loading #ld-lore p { padding:0; font-size:15px; }
    #loading .ld-cancel { min-height:44px; }
  }
`;
document.head.appendChild(mobileScreenStyle);
// 画面（#screen）の中だけを送る。scrollIntoView や焦点の移動は、枠の外（claude.ai の Artifact のページ）まで送ってしまい、
// 戦の画面の上や下が窓の外に出て「札が見えない」元になる
function scrollIn(el, where = 'nearest') {
  const screen = document.getElementById('screen');
  const inner = [el?.closest('#st-panel, .tw-content, .st-body'), el?.closest('.base > main')].find((x) => x && /auto|scroll/.test(getComputedStyle(x).overflowY));
  const s = inner || el?.closest('#pause') || screen;
  if (!el || !s || !s.contains(el)) return;
  const r = el.getBoundingClientRect(), sr = s.getBoundingClientRect();
  // 左上の戻る（画面の上に浮いている）の下に隠れないよう、その高さぶん下で止める
  const top0 = (s.querySelector(':scope > .topback')?.getBoundingClientRect().bottom || sr.top) - sr.top + 8;
  if (where === 'start') s.scrollTop += r.top - sr.top - top0;
  else if (where === 'center') s.scrollTop += (r.top + r.height / 2) - (sr.top + sr.height / 2);
  else if (r.top < sr.top + top0) s.scrollTop += r.top - sr.top - top0;
  else {
    const band = s === screen && s.querySelector('#tt-home:not([hidden]) .title-act, #ng:not([hidden]) .ng-act');
    const bottom = band && getComputedStyle(band).position === 'fixed' ? band.getBoundingClientRect().top : sr.bottom;
    if (r.bottom > bottom) s.scrollTop += r.bottom - bottom + 8;
  }
}
// K1912（aimi 12/31「すぐに画面が変わらないことある」）：次の画面を組み立てる間は画面が固まるので、指が触れた瞬間に押した釦を一段沈めて光らせる（全部の札が通るここ一か所）。
//   戦の丸（#tc）と HUD は自分の印があるので除く。transform でなく scale を使い、置き場所は動かさない。?k1912=0 で前
if (typeof document !== 'undefined' && !/[?&]k1912=0(&|$)/.test(location.search)) {
  document.head.insertAdjacentHTML('beforeend', '<style id="k1912-css">[data-osu]{scale:.96;filter:brightness(1.3) !important}</style>');
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.('button,[role="button"]');
    if (!b || b.disabled || b.closest('#tc,#hud,#k1851')) return;
    b.setAttribute('data-osu', ''); setTimeout(() => b.removeAttribute('data-osu'), 600);
  }, { capture: true, passive: true });
  // 二度押しで二つ進まない：0.5 秒以内に同じ所を押した先が「別の釦で別の字」なら、前の押しで出たばかりの札の釦なので通さない（同じ釦の連打は通す）
  let last = null;
  addEventListener('click', (e) => {
    const b = e.target.closest?.('button,[role="button"]');
    if (!b || !e.isTrusted || !e.detail || b.closest('#tc,#hud,#k1851')) return;
    const label = b.textContent.trim();
    if (last && e.timeStamp - last.t < 500 && b !== last.b && label !== last.label && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    last = { b, label, t: e.timeStamp, x: e.clientX, y: e.clientY };
  }, true);
}

function show(html, clear = false, keys = null) {
  const s = $('screen');
  stopTitleResize();
  stopBattleTalk();
  stopBind();
  if (titleKotoOnce) { document.removeEventListener('pointerdown', titleKotoOnce); titleKotoOnce = null; }
  // 画面が変わるとき、墨の帯が掃く（「動きを減らす」では出さない）
  if (!RM() && !clear) { const w = $('wipe'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); }
  s.hidden = false;
  s.className = clear ? 'clear' : '';
  // 城下の案内の札は body に付くので、城下でない画面（設定など）へ移る時は外す（重ならないように）
  if (!html.includes('data-tab="boss"')) { document.querySelectorAll('.tour').forEach((e) => e.remove()); s.style.paddingBottom = ''; }
  s.innerHTML = UX_CSS + html;
  s.scrollTop = 0;
  // 画面が変わったら、ブラウザの題にも画面の名を入れる（933）
  const hd = s.querySelector('[aria-level="1"]') || s.querySelector('h1') || s.querySelector('h2');
  document.title = hd && hd.textContent.trim() ? `${hd.textContent.trim().replace(/\s+/g, ' ').slice(0, 24)}｜戦国立身` : '戦国立身';
  screenKeys = keys;
  return s;
}
// 左上の「戻る」：どの画面も同じ形・同じ置き場所（指の端末には Esc が無いので、戻れない画面を作らない）
export function topBack(fn, label = '戻る', parent = null, pad = true) {
  const s = parent || $('screen');
  if (!s || !fn) return;
  s.querySelector(':scope > .topback')?.remove();
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'topback'; b.setAttribute('aria-label', label);
  b.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(label)}`;
  b.onclick = () => { sfx('ui'); fn(); };
  s.prepend(b);
  if (pad) s.classList.add('has-back');
  return b;
}
export { show as showScreen };
export const loreOf = (id) => LORE[id] || LORE[String(id).slice(0, 3)];
export function hideScreen() { stopBattleTalk(); stopTitleResize(); stopBind(); if (titleKotoOnce) { document.removeEventListener('pointerdown', titleKotoOnce); titleKotoOnce = null; } stopFirstHelp(); $('screen').hidden = true; $('screen').innerHTML = ''; document.title = '戦国立身'; screenKeys = null; }

// 知らせは同時に三つまで・同じ文は 8 秒に一度まで（docs/ui-guidelines.md）
try { if (typeof location !== 'undefined' && /[?&]f64map=1(&|$)/.test(location.search)) document.documentElement.classList.add('f64map'); } catch (e) { /* 無ければそのまま */ }   // 12/19 F64（K516・既定切）：天下の地図の知らせの札を家名・城の札に被らない下の真ん中へ（index.html の html.f64map）
const noticeSeen = new Map();
// 図鑑・実績を開く（読み込みに失敗した時は、そう知らせる。kind: 'busho' | 'ach' | 'card'）
export function openZukan(kind, name) {
  import('./zukan.js').then((m) => (kind === 'card' ? m.zukanOpenCard(name) : m.zukanOpen(kind))).catch(() => notice('図鑑を開けませんでした。もう一度お試しください'));
}
export function notice(text) {
  const owner = !$('pause')?.hidden ? $('pause') : !$('screen')?.hidden ? $('screen') : null;
  if (owner) {
    let history = owner.querySelector('[data-action-results]');
    if (!history) {
      history = document.createElement('details'); history.dataset.actionResults = '';
      history.innerHTML = '<summary style="min-height:44px;padding:8px;box-sizing:border-box;cursor:pointer">直近の操作の結果を見る</summary><ol></ol>';
      (owner.querySelector('#st-panel') || owner.querySelector('.wrap') || owner).appendChild(history);
    }
    const list = history.querySelector('ol'), row = document.createElement('li');
    row.textContent = String(text); list.appendChild(row);
    while (list.children.length > 3) list.firstElementChild.remove();
    history.open = true;
  }
  const nowT = performance.now();
  if (nowT - (noticeSeen.get(text) ?? -1e9) < 8000) return;
  noticeSeen.set(text, nowT);
  if (noticeSeen.size > 40) { for (const [k, v] of noticeSeen) if (nowT - v > 8000) noticeSeen.delete(k); }
  const live = document.querySelectorAll('.toastbox');
  for (let i = 0; i <= live.length - 3; i++) live[i].remove();
  const el = document.createElement('div');
  el.className = 'toastbox';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.textContent = text;
  let rail = $('screen-notices');
  if (!rail) { rail = document.createElement('div'); rail.id = 'screen-notices'; document.body.appendChild(rail); }
  rail.appendChild(el);
  setTimeout(() => el.remove(), Math.min(12000, Math.max(4000, 1200 + String(text).length * 110)));
}

// 感想の欄（戦功評価・一時停止で共通）。畳んだ形から開く。取り消せる操作なので確認は要らない
function fbHtml(id) {
  return `<details class="fb-box" id="${id}"><summary>ひとことを送る（任意）</summary>
    <div class="row" style="margin-top:8px">
      <button class="btn small" data-fb="good" aria-pressed="false">おもしろかった</button>
      <button class="btn small" data-fb="hard" aria-pressed="false">むずかしかった</button>
      <button class="btn small" data-fb="unrewarded" aria-pressed="false">報われなかった</button>
      <button class="btn small" data-fb="unclear" aria-pressed="false">わかりにくかった</button>
    </div>
    <label for="${id}-t" class="note" style="display:block;margin:8px 0 4px">ひとこと（任意・80字まで）</label>
    <textarea id="${id}-t" maxlength="80" rows="2" style="width:100%;resize:vertical;font:inherit"></textarea>
    <small class="note" id="${id}-left" aria-live="off" hidden></small>
    <div class="row" style="margin-top:8px;gap:8px"><button class="btn small primary" id="${id}-send">送る</button><span class="note" id="${id}-done" role="status" hidden>送りました。「感想の欄を閉じる」で閉じられます</span></div>
  </details>`;
}
function fbBind(root, id, where) {
  const box = root.querySelector(`#${id}`);
  if (!box) return;
  const field = box.querySelector(`#${id}-t`), left = box.querySelector(`#${id}-left`);
  field.addEventListener('input', () => { left.hidden = false; left.textContent = `あと${Math.max(0, 80 - field.value.length)}字`; });
  let picked = '';
  box.querySelectorAll('[data-fb]').forEach((b) => b.onclick = (ev) => {
    ev.stopPropagation(); sfx('ui');
    picked = b.dataset.fb;
    box.querySelectorAll('[data-fb]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  const send = box.querySelector(`#${id}-send`);
  if (send) send.onclick = (ev) => {
    ev.stopPropagation(); sfx('ui');
    const t = box.querySelector(`#${id}-t`);
    if (!picked && !(t?.value.trim())) { notice('感想を選ぶか、ひとことを書いてください'); return; }
    trackFeedback(where, picked, t ? t.value.trim() : '');
    send.disabled = true; send.textContent = '送りました';
    if (t) t.value = '';
    left.hidden = true;
    const done = box.querySelector(`#${id}-done`);
    if (done) done.hidden = false;
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'btn small'; close.id = `${id}-close`; close.textContent = '感想の欄を閉じる';
    close.style.minHeight = '44px'; close.style.fontSize = 'max(15px, calc(15px * var(--text-scale, 1)))';
    close.onclick = (e) => { e.stopPropagation(); box.open = false; box.querySelector('summary').focus({ preventScroll:true }); };
    send.parentElement.appendChild(close);
  };
}

// K1886 乙⑤（aimi 12/30 の試し遊び）：「だぶりゅー」では鍵盤のどれか分からない。右下の手引き（guide_1218.js）と同じ「キーの絵」で見せる（字は絵の中。読み上げは今までの読み）。?k1886=0 で前
const K1886K = typeof location === 'undefined' || !/[?&]k1886=0(&|$)/.test(location.search);
const kcap = (ch, label) => `<svg width="${Math.max(30, 10 + ch.length * 11)}" height="30" role="img" aria-label="${label}" style="vertical-align:middle;margin:0 2px"><rect x="1" y="1" width="${Math.max(30, 10 + ch.length * 11) - 2}" height="28" rx="5" fill="var(--iro-washi,#ece4d2)" stroke="var(--iro-sumi,#14120f)" stroke-width="2"/><text x="50%" y="20" text-anchor="middle" font-size="15" font-weight="700" fill="var(--iro-sumi,#14120f)">${ch}</text></svg>`;
const kpic = (act) => { const c = String(S.binds?.[act] || ''), m = /^(?:Key|Digit)(.)$/.exec(c), ch = m ? m[1] : /^Shift/.test(c) ? '⇧ Shift' : ''; return ch ? kcap(ch, K(act)) : K(act); };
const mpic = (label, lit) => `<svg width="30" height="30" viewBox="0 0 40 40" role="img" aria-label="${label}" style="vertical-align:middle"><rect x="9" y="4" width="22" height="32" rx="11" fill="var(--iro-washi,#ece4d2)"/><path d="M20 4V17M9 17H31" stroke="var(--iro-sumi,#14120f)" stroke-width="2"/>${lit ? '<path d="M20 5V16H10V15A10 10 0 0 1 20 5Z" fill="var(--iro-kin,#e6a23a)"/>' : '<path d="M5 24H1M35 24H39M3 21L1 24L3 27M37 21L39 24L37 27" stroke="var(--iro-kin,#e6a23a)" stroke-width="2.4" fill="none"/>'}</svg>`;
// いまのキー割り当てで操作表を作る
const KEYS = () => K1886K ? [
  [['forward', 'left', 'back', 'right'].map(kpic).join(''), '移動'], [mpic('手元で動かす', false), '視点（画面を押して開始）'],
  [mpic('左押し', true), '突く（押すだけ）'],
  [kpic('use'), '話す・取る'], [kpic('run'), '走る'], [kcap('Esc', '一時停止の鍵'), '一時停止'],
] : [
  [`${K('forward')} ${K('left')} ${K('back')} ${K('right')}`, '移動'], ['手元で動かす', '視点（画面を押して開始）'],
  ['左押し', '突く（押すだけ）'],
  [K('use'), '話す・取る'], [K('run'), '走る'], ['Esc', '一時停止'],
];
const PB = (k) => `<span class="pb pb-${k.toLowerCase()}">${{ A: 'A', B: 'B', X: 'X', Y: 'Y' }[k]}</span>`;
const PAD = [['左の棒', '移動'], ['右の棒', '視点'], ['右の引き金・右肩', '突く（押すだけ）'], [PB('X'), '話す・取る'], ['左の棒を押し込む', '走る'], [PB('B'), '戻る'], ['三本線の釦', '一時停止']];
const TOUCH_KEYS = () => [['画面左下をなぞる', '触れた所に輪が出ます。上へ動かすと前へ歩く'], ['輪の外へ動かす', '指を大きく動かすと走る'], ['画面右側をなぞる', '見る向きを変える'], ['右下の「つく」', 'やりで攻撃する'], ['左上の「視点」', '自分の目で見る・後ろから見るを切り替える'], ['左上の「止める」', '戦いを止める']];
export function touchKeysHtml() {
  const list = TOUCH_KEYS().map(([key, text]) => {
    if (key === '輪の外へ動かす' && S.runToggle) text = '一度輪の外へ動かすと、指を放すまで走る';
    if (key === '画面左下をなぞる' && S.touchSwap) key = '画面右下をなぞる';
    if (key === '右下の「つく」' && S.touchSwap) key = '左下の「つく」';
    if (key === '画面右側をなぞる' && S.touchSwap) key = '画面左側をなぞる';
    if (key === '左上の釦') text = '止める・地図・視点（近い・普通・遠い・一人称）';
    return [key, text];
  });
  return `<div class="keys tk">${list.map(([k, v]) => `<div><kbd>${k}</kbd>${v}</div>`).join('')}</div>`; }
export function keysHtml(pad = false) {
  const list = pad ? PAD : KEYS();
  return `<div class="keys">${list.map(([k, v]) => `<div><kbd>${k}</kbd>${v}</div>`).join('')}</div>`;
}

// ---------------- タイトル ----------------
// 新しく始める時に前に選んだ名・筋書き・難易度（このブラウザに覚える。読めなくても動く）
// 名のある将と紛らわしい名（藤吉＝木下藤吉郎・小六＝蜂須賀小六など）は主人公に付けない（critic60 田野 19・BR）。その時はいつもの弥五郎に
const FAMOUS_LIKE = /^(藤吉|藤吉郎|日吉|日吉丸|秀吉|小六|信長|吉法師|三郎|家康|竹千代|元康|光秀|十兵衛|勝家|権六|利家|犬千代|又左|長秀|五郎左|一益|左近|秀次|官兵衛|半兵衛|勘兵衛|勝頼|信玄|謙信|幸村|信繁|源次郎)$/;
const shortName = (name) => { const n = Array.from(name.trim()).slice(0, 8).join(''); return FAMOUS_LIKE.test(n) ? '' : n; };
const PICK_KEY = 'sengoku-risshin-newpick-v1';
let titleBack = null;
function newPick(v) {
  if (v) { try { localStorage.setItem(PICK_KEY, JSON.stringify(v)); } catch (e) { /* 覚えられなくても始められる */ } return v; }
  try { const raw = JSON.parse(localStorage.getItem(PICK_KEY)); return raw && typeof raw === 'object' && !Array.isArray(raw) ? { name: typeof raw.name === 'string' ? shortName(raw.name) : '', scn: raw.scn, diff: raw.diff } : {}; } catch (e) { return {}; }
}
// ---------------- 題字（墨）とオープニング ----------------
// 墨の題字：刷毛の一払いの上に「戦国立身」、朱の落款。題の画面とオープニングで使う
const INK_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="inkBleed" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter></svg>';
const INK_STROKE = '<svg class="ink-brush" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true"><path d="M8 70 C 90 40, 200 30, 320 44 C 420 55, 520 48, 592 30 L 596 52 C 520 80, 420 92, 300 84 C 190 78, 90 92, 12 98 Z" fill="rgba(10,8,6,.82)"/><path d="M40 92 C 160 86, 300 96, 470 82" stroke="rgba(10,8,6,.5)" stroke-width="3" fill="none"/></svg>';
const INK_CSS = `<style>
  .ink-title { position: relative; display: inline-block; margin: 8px 0 4px; padding: 6px 28px 10px 18px; }
  .ink-title .ink-brush { position: absolute; left: -4%; top: 18%; width: 108%; height: 78%; z-index: 0; }
  .ink-title h1.title { position: relative; z-index: 1; margin: 0; filter: url(#inkBleed); color: var(--iro-washi,#f1e9d6); text-shadow: 0 2px 6px rgba(0,0,0,.6); }
  .ink-title h1.title span { color: var(--iro-washi,#f1e9d6); }
  .ink-title .seal { position: absolute; z-index: 2; right: -6px; bottom: 2px; width: 34px; height: 34px; display: grid; place-items: center; background: var(--iro-shu,#b23a26); color: var(--iro-washi-0,#fff4e6); font: 800 max(12px, calc(13px * var(--text-scale, 1)))/1.05 var(--display); font-style: normal; text-align: center; letter-spacing: 0; transform: rotate(4deg); box-shadow: inset 0 0 0 2px var(--iro-shu,#b23a26), inset 0 0 0 3px rgba(var(--iro-washi-0-c,255,244,230),.75); }
  @media (max-height: 500px) { .ink-title { padding: 2px 22px 6px 12px; } .ink-title h1.title { font-size: max(12px, calc(44px * var(--text-scale, 1))); } .ink-title .seal { width: 28px; height: 28px; font-size: max(12px, calc(12px * var(--text-scale, 1))); } }
  /* 始まりの物語：黒い間に、墨の題字 → 一言の語り → 年と場所と自分 */
  .op { position: fixed; inset: 0; z-index: 50; background: radial-gradient(ellipse at 50% 45%, var(--iro-sumi-2,#1d1812), var(--iro-sumi-0,#070605) 75%); color: var(--iro-washi,#ece4d2); display: grid; place-items: center; overflow: hidden; cursor: pointer; }
  .op .beat { position: absolute; inset: 0; display: grid; place-items: center; align-content: center; gap: 14px; padding: 60px 24px; text-align: center; opacity: 0; transition: opacity .9s ease; pointer-events: none; }
  .op .beat.on { opacity: 1; }
  .op .b1 .ink-title { transform: scale(1.1); }
  .op .b1 .ink-brush path:first-child { stroke-dasharray: 2000; animation: opBrush 1.1s ease-out both; }
  .op .b2 p { margin: 0; font-family: var(--display); font-size: max(12px, calc(clamp(22px, 3.6vw, 36px) * var(--text-scale, 1))); letter-spacing: .18em; line-height: 1.7; }
  .op .b3 small { font-size: max(12px, calc(15px * var(--text-scale, 1))); letter-spacing: .4em; color: var(--iro-kin,#c2a25a); }
  .op .b3 b { font-family: var(--display); font-weight: 800; font-size: max(12px, calc(clamp(30px, 5vw, 54px) * var(--text-scale, 1))); letter-spacing: .16em; }
  .op .b3 b span { display: block; font-size: max(12px, .42em); letter-spacing: .3em; color: var(--iro-washi-2,#d8cfb8); font-weight: 600; margin-bottom: 6px; }
  .op .b3 p { margin: 0; font-size: max(12px, calc(16px * var(--text-scale, 1))); letter-spacing: .12em; color: var(--iro-washi-2,#d8cfb8); }
  .op .op-skip { position: fixed; right: max(12px, env(safe-area-inset-right, 0px)); bottom: max(10px, env(safe-area-inset-bottom, 0px)); z-index: 3; min-height: 44px; min-width: 44px; padding: 0 16px; background: rgba(var(--iro-sumi-c,20,18,15),.88); color: var(--iro-washi,#ece4d2); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); font: 500 max(12px, calc(14px * var(--text-scale, 1))) var(--ui); letter-spacing: .1em; cursor: pointer; }
  .op .op-skip:hover { border-color: var(--kin); }
  .op .op-tap { position: absolute; bottom: max(14px, env(safe-area-inset-bottom, 0px)); left: 0; right: 0; text-align: center; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--iro-washi-4,#a89d86); letter-spacing: .2em; }
  @keyframes opBrush { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
  body.rm .op .beat { transition: none; } body.rm .op .ink-brush path { animation: none !important; }
  @media (prefers-reduced-motion: reduce) { .op .beat { transition: none; } .op .ink-brush path { animation: none !important; } }
  @media (max-height: 500px) { .op .beat { padding: 50px 20px; gap: 8px; } .op .b3 p { font-size: max(12px, calc(14px * var(--text-scale, 1))); } }
</style>`;
function inkTitle() { return `${INK_DEFS}<div class="ink-title">${INK_STROKE}<h1 class="title">戦国<span>立身</span></h1><i class="seal" aria-hidden="true">立<br>身</i></div>`; }
let titleKotoOnce = null;
let returnedFromBattle = false;
export function titleScreen(saved, onNew, onContinue, onSettings, onImport, onSlot, onChapter, onPractice, onRecords, onLadder, onJapan, onSamurai, onLord, reopen = '') {
  const readings = [0, 1, 2].map(readProgress);
  const slots = readings.map((r) => r.game);
  saved = slots[S.slot];
  const firstDeparture = !returnedFromBattle && readings.every(r => !r.game && !r.bad);
  // 12/25 ③の九：一押しで初陣へ出る釦だけの印。記録の depart_tap（metrics.js）と play_flow.mjs がこれで見分ける
  const departMark = firstDeparture ? ' data-first-depart' : '';
  const ARGS = arguments;
  // 保存ごとに筋書きが違うので、その保存の筋書きの戦の並びで「次は」を出す
  const scOf = (g) => SCENARIOS[g.scenario || 'okehazama'];
  const nextOf = (g) => { if (g.japan) return `天下の地図・${(g.japan.turn || 0) + 1}季目の続き`; const bs = lineOf(g); return g.battle >= bs.length ? `${scOf(g).name}を終えた` : `${scOf(g).name}・次は${bs[g.battle].name}`; };
  // 前の筋書きも、保存があれば続きからを先に出す。
  const freeSlot = readings.findIndex((r) => !r.game && !r.bad);
  // 天下の地図：本編の保存が足軽大将以上か、筋書きを終えていれば、その保存のまま進める（今の条件のまま。main.js japanMap）
  const mapOn = !!(onJapan && saved && (saved.rank >= 4 || saved.battle >= scOf(saved).battles.length));
  const monChip = (k) => { try { if (!['mori', 'shimazu', 'date', 'imagawa', 'chosokabe', 'hojo'].includes(k)) return ''; const c = document.createElement('canvas'); c.width = 64; c.height = 64; drawMon(c.getContext('2d'), k, 64, 64); return `<img src="${c.toDataURL()}" width="32" height="32" alt="" style="vertical-align:middle;margin-right:8px">`; } catch (e) { return ''; } };   // 家紋（H3）
  // K1552（kaito 12/26「スクロールしなくても全画面に出して、シンプルに文字が多すぎる」）：編の札は家紋・名・年だけを格子で一画面に。?try=1 の裏・?k1552=0 で前
  const K1552 = typeof globalThis.__k71off === 'function' ? !globalThis.__k71off('k1552') : (/[?&]try=1(&|$)/.test(location.search || '') && !/[?&]k1552=0(&|$)/.test(location.search || ''));   // 12/27：index.html の DEF で皆の既定（?k1552=0 で前）
  const bigMon = (k) => { try { const f = document.createElement('canvas'); f.width = 96; f.height = 150; drawMon(f.getContext('2d'), k, 96, 150); const c = document.createElement('canvas'); c.width = 96; c.height = 96; c.getContext('2d').drawImage(f, 0, 0); return `<img src="${c.toDataURL()}" alt="">`; } catch (e) { return ''; } };
  const scnCard = (k, on) => { const sc = SCENARIOS[k]; if (K1552) return `<div class="sc-card"><label><input type="radio" name="scn" value="${k}" ${on ? 'checked' : ''}>${bigMon(k)}<span><b>${esc(sc.name)}</b><small>${esc((String(sc.year).match(/\d{4}/) || [sc.year])[0])}</small></span></label></div>`; return `<div class="sc-card"><label><span><input type="radio" name="scn" value="${k}" ${on ? 'checked' : ''}> ${monChip(k)}${esc(sc.name)}　<small style="display:inline">${esc(sc.year)}</small></span><small>${esc(sc.blurb)}</small><small class="sc-path">全${sc.battles.length}戦<br>届く身分：<b>${esc((RANKS[sc.ceil[sc.ceil.length - 1]] || TEGARA_LADDER.find((t) => t.cap === sc.ceil[sc.ceil.length - 1]) || RANKS[RANKS.length - 1]).name)}</b>まで</small></label><details class="sc-battles"><summary>${esc(sc.name)}の戦の並びを見る</summary><ol>${sc.battles.map((b) => `<li>${esc(b.name)}</li>`).join('')}</ol></details></div>`; };
  // 新しく始める：名 → 筋書き を一枚ずつ選ぶ（難易度の選びは無し）（前に選んだ物を覚えておく）
  const pre = newPick();
  // 新しく始める時に選べる筋書き（いまは織田家編だけ。一つなら筋書きの歩は飛ばす）
  const scns = SCENARIO_PICK.filter((k) => scenarioReady(k) && houseShown(k));   // K741：アプリは織田・豊臣・徳川だけ
  const scn0 = scns.includes(pre.scn) ? pre.scn : scns[0];
  const diff0 = DIFFICULTY[pre.diff] ? pre.diff : 'normal';
  // K1229（kaito 12/20「保存の文字列を消し、タイトルは［最初から］［続きから］の二つだけ。自動で残す」）：?k1229=0 で前
  const K1229 = !/[?&]k1229=0/.test(location.search || '');
  const NG_HTML = `<style>
    .ng{max-width:760px;margin:0 auto}
    .ng-top{display:flex;align-items:center;gap:14px;margin-bottom:6px}
    .ng-dots{display:flex;gap:6px;list-style:none;margin:0;padding:0}
    .ng-dots li{width:32px;height:4px;background:var(--line)}
    .ng-dots li.on{background:var(--kin)}
    .ng h2{font-family:var(--display);font-size:max(12px, calc(30px * var(--text-scale, 1)));letter-spacing:.12em;margin:6px 0 6px;font-weight:700}
    .ng .field{max-width:420px}
    .ng .field input{min-height:48px;box-sizing:border-box}
    .ng .diffs label{max-width:none}
    .ng .sc-card{min-width:0;overflow-wrap:anywhere}
    .ng .sc-battles{margin-top:8px;font-size:max(15px, calc(15px * var(--text-scale, 1)));line-height:1.6}
    .ng .sc-battles summary{min-height:44px;box-sizing:border-box;padding:8px 12px;border:1px solid var(--line);cursor:pointer}
    .ng .sc-battles ol{margin:8px 0;padding-left:2.5em}
    .ng .sc-battles li{padding-block:4px}
    .ng-act{position:sticky;bottom:0;z-index:2;display:flex;gap:12px;align-items:center;margin-top:18px;padding:14px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(180deg,rgba(var(--iro-sumi-c,20,18,15),0),rgba(var(--iro-sumi-c,20,18,15),.94) 26%)}
    .ng-act .hintk{font-size:max(12px, calc(13px * var(--text-scale, 1)));color:var(--washi-dim);margin-left:auto}
    @media (max-height:500px){.ng h2{font-size:max(12px, calc(22px * var(--text-scale, 1)));margin:2px 0 4px}.ng .note{margin:2px 0}.ng-act{padding-top:8px;padding-bottom:calc(8px + env(safe-area-inset-bottom))}}
    .ng.k1552.scn-step{max-width:1000px}
    .ng.k1552.scn-step :is(.ng-top,.note){display:none}
    .ng.k1552 .scn-all{grid-template-columns:repeat(4,minmax(0,1fr))!important;max-width:none;margin:0}
    .ng.k1552 .scn-all label{position:relative;display:flex;flex-direction:row;align-items:center;gap:10px;box-sizing:border-box;width:100%;height:100%;min-height:68px;max-width:none;margin:0;padding:8px 10px;border:2px solid var(--line);background:none;cursor:pointer}
    .ng.k1552 .scn-all input{position:absolute;opacity:0;width:1px;height:1px}
    .ng.k1552 .scn-all img{width:44px;height:44px;flex:none}
    .ng.k1552 .scn-all span{display:block;min-width:0}
    .ng.k1552 .scn-all b{display:block;font-size:max(12px, calc(19px * var(--text-scale, 1)));line-height:1.25;color:var(--washi)}
    .ng.k1552 .scn-all small{display:block;margin:2px 0 0;font-size:max(12px, calc(12px * var(--text-scale, 1)));line-height:1.3;color:var(--washi-dim)}
    .ng.k1552 .scn-all label:has(input:checked){border-color:var(--kin);background:var(--iro-shu-5,#6e2418)}
    .ng.k1552 .scn-all label:has(input:checked) small{color:var(--washi)}
    .ng.k1552 .scn-all label:has(input:focus-visible){outline:3px solid var(--kin);outline-offset:2px}
    .ng.k1552 .scn-all :is(label,label *)::after{content:none!important}
    .ng.k1552 .ng-act .hintk{display:none}
    @media (max-height:520px){.ng.k1552.scn-step h2{margin:0 0 4px}.ng.k1552 .scn-all{gap:6px!important}.ng.k1552 .scn-all label{min-height:64px;padding:4px 10px}#screen .wrap:has(.ng.k1552.scn-step:not([hidden])){padding-top:0;padding-bottom:calc(62px + env(safe-area-inset-bottom))!important}}
    @media (min-height:700px){.ng.k1552 .scn-all{gap:12px!important}.ng.k1552 .scn-all label{min-height:112px;gap:10px;padding:12px 10px}.ng.k1552 .scn-all img{width:64px;height:64px}.ng.k1552 .scn-all b{font-size:max(12px, calc(21px * var(--text-scale, 1)))}.ng.k1552 .scn-all small{font-size:max(12px, calc(14px * var(--text-scale, 1)))}}
    @media (max-width:640px){.ng.k1552 .scn-all{grid-template-columns:repeat(3,minmax(0,1fr))!important}.ng.k1552 .scn-all label{flex-direction:column;text-align:center;gap:4px}}
    ${/[?&]k1886t=0(&|$)/.test(globalThis.location?.search || '') ? '' : `/* K1886：名の画面の説明・欄の名・釦を読める大きさに（携帯 15・パソコン 16） */
    #ng.ng .note,#ng.ng .field label{font-size:max(15px,calc(15px * var(--text-scale,1)))}
    @media (min-width:1100px) and (min-height:650px){#ng.ng .note,#ng.ng .field label,#screen .ng-act button.btn{font-size:max(16px,calc(16px * var(--text-scale,1)))}#screen #ng .ng-act button.btn{font-size:max(16px,calc(16px * var(--text-scale,1)))!important}#screen #ng.ng .scn-all small,#screen #ng #ng-count{font-size:max(16px,calc(16px * var(--text-scale,1)))!important}}`}
  </style>
  <div id="ng" class="ng${K1552 ? ' k1552' : ''}" hidden>
    <div class="ng-top" id="ng-top"><span class="eyebrow" id="ng-count" aria-live="polite">1 / 3</span><ol class="ng-dots" aria-hidden="true"><li class="on"></li><li></li><li></li></ol></div>
    <section class="ng-step" aria-labelledby="ng-h0"><h2 id="ng-h0" tabindex="-1">名を決める</h2><div class="field"><label for="nm">あなたの名前</label><input id="nm" value="${esc(pre.name || '弥五郎')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-describedby="nm-help"><small class="note" id="nm-help">8字まで。弥五郎（やごろう）は、そのままでも使えます。空でもこの名前になります。</small></div></section>
    <section class="ng-step" aria-labelledby="ng-h1" hidden><h2 id="ng-h1" tabindex="-1">${scns.length === 1 ? '本編を確かめる' : '筋書きを選ぶ'}</h2><p class="note">${scns.length === 1 ? '織田家編を史実の順で進みます' : '遊ぶ時代を選ぶ'}</p><div class="diffs scn scn-all" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px" role="radiogroup" aria-labelledby="ng-h1">${scns.map((k) => scnCard(k, k === scn0)).join('')}</div></section>
    <section class="ng-step" aria-labelledby="ng-h2" hidden><h2 id="ng-h2" tabindex="-1">難易度を選ぶ</h2><p class="note">迷ったら「普通」</p><div class="diffs" role="radiogroup" aria-labelledby="ng-h2">${Object.entries(DIFFICULTY).map(([k, d]) => `<label><span><input type="radio" name="diff" value="${k}" ${k === diff0 ? 'checked' : ''}> ${d.name}</span><small>${d.note}</small></label>`).join('')}</div></section>
    <p class="note">${K1229 ? '進みは自動で残します。' : readings[S.slot].bad ? `新しい物語を始めると、枠${S.slot + 1}の読めない記録を上書きします。ほかの枠は残ります。` : saved ? freeSlot >= 0 ? `進みは自動で保存します。題の画面の「保存記録」→「枠${freeSlot + 1}」で見られます。枠${S.slot + 1}の「${esc(saved.name)}」は残ります。` : `新しい物語を始めると、枠${S.slot + 1}の「${esc(saved.name)}」を上書きします。はじまりの札から題へ戻れば、前の記録は残ります。ほかの枠の記録は残ります。` : `進みは自動で保存します。題の画面の「保存記録」→「枠${S.slot + 1}」で見られます。`}</p><div class="ng-act"><button class="btn" id="ng-back">ひとつ前へ戻る</button><button class="btn primary" id="ng-next">決めて次へ進む</button>${isTouch ? '' : '<span class="hintk">エンターで次へ・エスケープで戻る</span>'}</div>
  </div>`;
  // K1292（kaito 12/21「ゲームの浪人・映画の首の最初の画面を参考に、シンプルかつ黒と白でかっこよく、インパクト」）：黒白の題。?k1292=0 で前
  document.documentElement.classList.toggle('k1292', !/[?&]k1292=0/.test(location.search));
  // F77 ?f77title=1：題の右の負の余白（-.32em）で箱が画面より広がる（英語 874×402・932×430 で12〜14px）。余白を0にし、先頭に同じ幅の字下げを入れて中央を保つ
  if (isEn() && /[?&]f77title=1(&|$)/.test(location.search || '') && !document.getElementById('f77title-css')) {
    const st = document.createElement('style'); st.id = 'f77title-css';
    st.textContent = 'html.k1292 #screen #tt-home div.tt-hero h1.tt-brush { margin-right: 0 !important; text-indent: .32em; }';
    document.head.appendChild(st);
  }
  const scr = show(`<div class="wrap title-simple">
    <div id="tt-home">
    ${readings[S.slot].bad ? `<p class="errbox">${K1229 ? '！ 記録を読めません。最初から始めてください。' : '！ この枠の記録を読めません。別の枠か、控えてある保存文字列から再開してください。'}</p>` : readings[S.slot].recovered ? '<p class="note">前の控えから記録を読み直しました。</p>' : ''}
    <div class="tt-hero">
      <svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="ttKasure" x="-4%" y="-8%" width="108%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.04 0.9" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.9 0.06" numOctaves="1" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.55" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></svg>
      <h1 class="title tt-brush" aria-label="戦国立身3D">戦国立身<small>3D</small></h1>
      <div class="title-act">${K1229 ? (saved ? '<button type="button" class="btn primary" id="b-cont">続きから</button><button type="button" class="btn" id="b-new">最初から</button>' : `<button type="button" class="btn primary" id="b-new"${departMark}>最初から</button>`) : saved ? '<button type="button" class="btn primary" id="b-cont">始める</button>' : `<button type="button" class="btn primary" id="b-new"${departMark}>始める</button>`}</div>
      <nav class="tt-secondary" aria-label="ほかの操作" hidden>
        ${saved && !K1229 ? '<button type="button" class="btn small" id="b-new">新しく始める</button>' : ''}
        ${offerFull() ? `<button type="button" class="btn small" id="full-purchase">${FULL_NAME}</button>` : ''}
        <button type="button" class="btn ${firstDeparture ? 'primary' : 'small'}" id="b-alt" aria-expanded="false" aria-controls="tt-alt">練習</button>
        <button type="button" class="btn small" id="b-data" aria-expanded="false" aria-controls="tt-data">保存記録</button>
        <button type="button" class="btn small" id="b-controls">操作</button>
      </nav>
    </div>
    <div id="new-confirm"></div>
    <section class="tt-panel" id="tt-alt" hidden aria-labelledby="tt-alt-h"><h3 class="tt-ph" id="tt-alt-h">練習・ほかの戦い</h3><p class="note">保存した本編は進みません。</p><div class="row"><button class="btn primary" id="b-dojo">操作を練習する（稲生）</button>${onSamurai ? '<button class="btn small" id="b-samurai">戦を選ぶ</button>' : ''}${onJapan ? `<button class="btn small" id="b-japan">${mapOn ? '天下の地図へ' : '日本地図を試す'}</button>` : ''}${location.hash === '#mvp' ? '<button class="btn small" id="b-rojotest">籠城の試し（開発用）</button>' : ''}</div></section>
    <section class="tt-panel" id="tt-data" hidden aria-labelledby="tt-data-h"><h3 class="tt-ph" id="tt-data-h">保存記録</h3><p class="note">空き枠を押してから、出陣の釦で始めます。<br>保存はこの閲覧画面だけに残ります。別の端末や閲覧画面へは保存文字列か保存文書で移します。<br>城下で自動保存します。保存文字列は城下で保存した時の控えです。進行・図鑑・実績・稽古の記録が入ります。端末の設定と戦の途中の状態は含みません。</p>
    <div class="field" style="max-width:none"><label id="lb-slot">保存の枠</label><div class="slots" role="group" aria-labelledby="lb-slot">${slots.map((g, i) => `<button class="slotcard ${i === S.slot ? 'on' : ''}" data-slot="${i}" aria-pressed="${i === S.slot}"><b>枠 ${i + 1}</b><small>${readings[i].bad ? '！ 読めない記録。保存文字列から再開してください' : g ? `${esc(g.name)}・${esc(RANKS[g.rank].name)}<br>${esc(nextOf(g))}<br>累計戦功 ${g.merit || 0}` : '空き'}</small>${g && (g.grades || []).some(Boolean) ? `<span class="sl-g" aria-label="戦ごとの評定">${lineOf(g).map((b, j) => (g.grades[j] ? `<i class="g-${esc(g.grades[j])}" title="${esc(b.name)}">${esc(g.grades[j])}</i>` : '')).join('')}</span>` : ''}</button>`).join('')}</div></div>
    ${slots.map((g, i) => g && (g.grades || []).some(Boolean) ? `<details><summary style="min-height:44px;padding:8px;box-sizing:border-box;cursor:pointer">枠${i + 1}・${esc(g.name)}の戦名と評定を見る</summary><ul>${lineOf(g).map((b, j) => g.grades[j] ? `<li>${esc(b.name)}：${esc(g.grades[j])}</li>` : '').join('')}</ul></details>` : '').join('')}
    <div class="title-foot">${saved ? '<button class="btn small" id="b-del">この枠の記録を消す</button>' : ''}<button class="btn small" id="b-export" ${saved ? '' : 'disabled aria-describedby="b-export-why"'}>保存文字列を書き出す</button>${saved ? '' : '<small class="note" id="b-export-why">保存がある時に書き出せます</small>'}<button class="btn small" id="b-import">保存文字列・保存文書から再開</button>${saved && saved.battle >= scOf(saved).battles.length ? '<button class="btn small" id="b-chapter">章を選んで遊ぶ</button>' : ''}</div>
    <div class="row">${onRecords ? '<button class="btn small" id="b-records">記録帳を開く</button>' : ''}</div>
    <div id="chapters"></div>
    <div id="io-box"></div>
    </section>
    </div>
    ${NG_HTML}
  </div>`, false, (e) => {
    // 三歩の札を開いている時：Enter で次へ、Esc で戻る
    if (!$('ng').hidden) {
      if (e.key === 'Escape') { e.preventDefault(); $('ng-back').click(); }
      else if (e.key === 'Enter' && !e.isComposing && !e.repeat && !(e.target instanceof HTMLButtonElement) && !e.target.closest?.('summary')) { e.preventDefault(); $('ng-next').click(); }
      return;
    }
    // 釦に焦点がある時の Enter は、その釦を押す（信長・侍大将の札の戦を選べるように）
    if (e.key === 'Enter' && !e.isComposing && !e.repeat && !e.target.closest?.('button, textarea, input, select, summary, [contenteditable]')) { e.preventDefault(); (saved ? $('b-cont') : $('b-new')).click(); }
  });
  manpaiTitle(scr, S.slot);
  k1431Title(scr); k1446Title(scr); k1479Title(scr);   // K1479：題の字は本物の字・背は 4K で描いた本物の戦場（?try=1・?k1479=0 で K1446）。K1446：送られた一枚を背に・［始める］［新しく始める］（?try=1・?k1446=0 で前）。K1431：開始画面を案A（大きな信長・燃える本能寺・金の筆の題字）に
  const nameField = $('nm');
  const limitName = () => { const name = Array.from(nameField.value).slice(0, 8).join(''); if (nameField.value !== name) nameField.value = name; };
  nameField.addEventListener('input', (e) => { if (!e.isComposing) limitName(); });
  nameField.addEventListener('compositionend', limitName);
  $('b-controls').onclick = () => {
    const opener = $('b-controls'), dialog = document.createElement('dialog');
    dialog.className = 'title-controls';
    dialog.setAttribute('aria-labelledby', 'title-controls-heading');
    dialog.innerHTML = `<h2 id="title-controls-heading">操作のしかた</h2><small>説明の続きは、この中を下へ送ると読めます</small><div class="controls-reading" tabindex="0">${controlsHtml(isTouch ? 'touch' : 'pc', () => isTouch ? touchKeysHtml() : `<p>前：${esc(K('forward'))}　後ろ：${esc(K('back'))}<br>左：${esc(K('left'))}　右：${esc(K('right'))}</p><p>${esc(K('run'))}を押しながら移動すると走ります。</p><p>マウスを動かして見回す。左ボタンで攻撃（やりでつく・刀で切る）。</p><p>弓・鉄砲も攻撃を一度押すと放ちます。</p>`)}<p class="note">稲生（いのう）は最初の実戦。移動から一つずつ覚えます。練習だけなら「練習・ほかの戦い」へ。</p><p class="note">鍵盤・手持ち操作器の割り当ては「設定」で確認できます。</p><details><summary>手持ち操作器の操作</summary>${controlsHtml('pad', () => keysHtml(true))}</details></div><button type="button" class="btn">操作を閉じて題へ戻る</button>`;
    scr.appendChild(dialog); bindControls(dialog);
    const reading = dialog.querySelector('.controls-reading');
    dialog.addEventListener('keydown', (e) => {
      e.stopPropagation();
      // 読む欄では空白・決定で続きを送り、閉じる釦を勝手に押さない。
      if (e.target === reading && (e.key === ' ' || e.key === 'Enter' || e.key === 'PageDown' || e.key === 'PageUp')) {
        e.preventDefault();
        if (!e.repeat) reading.scrollBy({ top: Math.max(44, reading.clientHeight - 32) * (e.shiftKey || e.key === 'PageUp' ? -1 : 1), behavior: 'instant' });
      }
    });
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('close', () => { dialog.remove(); opener.focus({ preventScroll: true }); }, { once: true });
    dialog.showModal();
    reading.focus({ preventScroll: true });
  };
  // 名を決める札の固定帯だけ、下に余白を取る。
  {
    const wrap = scr.querySelector('.wrap'), ta = scr.querySelector('.title-act'), na = scr.querySelector('.ng-act');
    if (wrap && ta && na) {
      // この題の画面が外れたら（別の画面へ移ったら）聞くのをやめる（聞きっぱなしで増えないように）
      const fit = () => {
        if (!document.body.contains(wrap)) { stopTitleResize(); return; }
        wrap.style.paddingBottom = $('ng').hidden ? '0px' : `${na.offsetHeight + 24}px`;
        scr.style.setProperty('--title-actions-height', `${ta.offsetHeight}px`);
      };
      fit();
      titleResize = fit;
      window.addEventListener('resize', fit, { passive: true });
      if (typeof ResizeObserver !== 'undefined') { titleBands = new ResizeObserver(fit); titleBands.observe(ta); titleBands.observe(na); }
    }
  }
  // 難易度の選びは無くした（kaito 2026-09-27）。いつも「普通」で始める
  // 名を決めたら戦の支度へ。筋書きは開戦前の札一枚にまとめる。
  const start = () => {
    const nm = shortName($('nm').value) || '弥五郎', scn = (document.querySelector('input[name=scn]:checked') || {}).value || scns[0] || 'oda';
    const go = () => onNew(nm, 'normal', scn);
    // 追加の章（豊臣編）はアプリで買った人だけ始められる（Web は全部無料）
    if (CHAPTERS[scn] && lockName(scn, SCENARIOS[scn].battles[0]?.id)) { showPaywall(go, () => $('b-new')?.focus({ preventScroll: true }), scn); return; }
    if (scn !== 'oda') { go(); return; }
    try { initAudio(); } catch (e) { /* 音が出せなくても進める */ }
    go();
  };
  // 保存コード（別のブラウザや端末へ進行を持ち運ぶ）
  $('b-export').onclick = () => {
    if (!saved) return;
    // 図鑑・実績・稽古場の最高も一緒に入れる（別の端末へ移せるように。852）
    let code;
    try { code = btoa(unescape(encodeURIComponent(JSON.stringify({ ...saved, _extra: exportExtra() })))); }
    catch (e) { notice('！ 保存文字列を作れませんでした。城下で保存してから、もう一度書き出してください'); return; }
    $('io-box').innerHTML = `<p class="note" id="io-desc">この文字列を控えておけば、「保存文字列・保存文書から再開」で続きから遊べます。</p><label for="io-text" class="note">保存文字列</label><textarea id="io-text" spellcheck="false" autocapitalize="off" readonly aria-describedby="io-desc" aria-label="保存文字列">${code}</textarea><div class="row" style="margin-top:8px"><button class="btn small" id="io-select">保存文字列を全部選ぶ</button><button class="btn small" id="io-copy">保存文字列を写す</button><button class="btn small" id="io-file-out">保存文書を持ち出す</button></div><p class="note">全部選ぶ釦を押し、端末の「写し取る」で写してください。保存文書は次の端末で「保存文書を選ぶ」から読み込めます。中の字を再開の欄へ貼り付けても使えます。</p>`;
    const t = $('io-text'); t.focus({ preventScroll: true }); t.select(); scrollIn(t);
    $('io-select').onclick = () => { t.focus({ preventScroll:true }); t.select(); scrollIn(t); notice('保存文字列を全部選びました。端末の「写し取る」で写してください'); };
    // 写せなかった時は、そう言う（985）
    const fail = () => { if (!t.isConnected) return; t.focus({ preventScroll: true }); t.select(); scrollIn(t); notice('自動で写せませんでした。選んである字を写してください'); };
    const copy = () => {
      try { if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(() => { if (t.isConnected) notice('保存文字列を写しました'); }).catch(fail); else fail(); } catch (e) { fail(); }
    };
    $('io-copy').onclick = copy;
    $('io-file-out').onclick = () => {
      let url;
      try {
        url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }));
        const link = document.createElement('a'); link.href = url; link.download = '戦国立身の記録.txt';
        document.body.appendChild(link); link.click(); link.remove();
        notice('保存文書を持ち出しました。別の端末では「保存文書を選ぶ」で読み込めます');
      } catch (e) { notice('保存文書を作れませんでした。「保存文字列を写す」で保存文字列を写してください'); }
      finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
    };
    copy();
  };
  $('b-import').onclick = () => {
    $('io-box').innerHTML = '<p class="note" id="io-desc">保存文字列を貼るか、持ち出した保存文書を選んでください。</p><label for="io-text" class="note">保存文字列</label><textarea id="io-text" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="io-desc"></textarea><div class="row" style="margin-top:8px"><button class="btn small" id="io-file-pick">保存文書を選ぶ</button><input type="file" id="io-file-in" accept=".txt,text/plain" hidden><button class="btn small primary" id="io-go">この保存で再開</button></div><div id="io-err" role="alert"></div>';
    if (!isTouch) $('io-text').focus({ preventScroll: true });
    scrollIn($('io-box'));
    $('io-file-pick').onclick = () => $('io-file-in').click();
    $('io-file-in').onchange = async (e) => {
      const file = e.target.files[0], field = $('io-text'), err = $('io-err');
      if (!file) return;
      try {
        if (file.size > 2 * 1024 * 1024) throw new Error('大きすぎる記録');
        const code = await file.text();
        if (!field.isConnected || e.target.files[0] !== file) return;
        field.value = code; field.removeAttribute('aria-invalid'); err.textContent = '';
        field.focus({ preventScroll: true }); scrollIn(field);
        notice('保存文書の字を欄へ入れました。「この保存で再開」で内容を確かめます');
      } catch (error) { if (err.isConnected) err.textContent = '！ 保存文書を読めませんでした。持ち出した保存文書を選び直してください。'; }
      e.target.value = '';
    };
    $('io-go').onclick = () => {
      $('io-text').removeAttribute('aria-invalid');
      $('io-err').textContent = '';
      let stage = 'code';
      try {
        if (!$('io-text').value.trim()) { $('io-text').setAttribute('aria-invalid', 'true'); $('io-err').textContent = '！ 保存文字列を貼り付けてください。'; $('io-text').focus({ preventScroll: true }); return; }
        if ($('io-text').value.length > 2 * 1024 * 1024) throw new Error('大きすぎる記録');
        const raw = JSON.parse(decodeURIComponent(escape(atob($('io-text').value.replace(/\s/g, '')))));
        const ex = raw && raw._extra; if (raw) delete raw._extra;
        stage = 'data';
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('記録の形が違います');
        if (raw.practice) {
          $('io-text').setAttribute('aria-invalid', 'true');
          $('io-err').innerHTML = '<p class="errbox">！ 稽古の記録から本編は再開できません。城下で保存した本編の文字列を選び直してください。</p>';
          scrollIn($('io-err')); $('io-text').focus({ preventScroll: true });
          return;
        }
        if (!validProgress(raw) || !validExtra(ex)) throw new Error('再開できない記録');
        const G = migrate(raw);
        if (!G || typeof G.name !== 'string' || !G.name.trim() || !Number.isInteger(G.rank) || !RANKS[G.rank] || !Number.isInteger(G.battle) || G.battle < 0 || !SCENARIOS[G.scenario || 'okehazama'] || G.battle > SCENARIOS[G.scenario || 'okehazama'].battles.length) throw new Error('bad');
        const go = () => {
          // 図鑑・実績は、いまの記録と合わせる（消さない）。稽古場は良い方
          try {
            const result = onImport(G);
            Promise.resolve(result).then((ok) => { if (ok !== false) mergeExtra(ex); }).catch(() => notice('！ 再開できませんでした。追加の記録は変えていません。題からもう一度お試しください'));
          } catch (e) { notice('！ 再開できませんでした。追加の記録は変えていません。題からもう一度お試しください'); }
        };
        // 989：いまの枠に記録がある時は、上書きを確かめる
        const nextBattle = scOf(G).battles[G.battle];
        const summary = `「${G.name}」・${rankLabel(G)}。次の戦：${nextBattle ? nextBattle.name : 'この章は終わっています'}。`;
        confirmBox($('io-err'), summary + '図鑑・実績は今の記録と合わせ、稽古は良い記録を残します。進行は選んだ枠だけに読み込みます。' + (saved ? `枠${S.slot + 1}の「${saved.name}」の記録を上書きします。` : 'この記録から再開します。'), saved ? '上書きして再開' : 'この記録で再開', go, { sub: saved ? '上書きした記録は戻せません。空いた枠を選ぶこともできます。' : '人物と次の戦を確かめてください。' });
      } catch (e) { $('io-text').setAttribute('aria-invalid', 'true'); $('io-err').innerHTML = stage === 'data' ? '<p class="errbox">！ この記録は再開できません。遊びで書き出した保存文字列を選び直してください。</p>' : '<p class="errbox">！ 保存文字列を読み取れませんでした。書き出した文字列を、はじめから終わりまで全部貼り付けてください。</p>'; scrollIn($('io-err')); $('io-text').focus({ preventScroll: true }); }
    };
  };
  // 三歩の札：step 0 名・1 筋書き・2 難易度。最後の「出陣する」で始める
  let step = 0;
  const begin = () => {
    newPick({ name: shortName($('nm').value || ''), scn: (document.querySelector('input[name=scn]:checked') || {}).value, diff: (document.querySelector('input[name=diff]:checked') || {}).value });
    // 空いた枠があれば、いまの保存を消さずにそちらで始める
    if (saved && freeSlot >= 0) { const prev = S.slot; S.slot = freeSlot; saveSettings(); notice(`枠${freeSlot + 1}で新しく始めます（前の保存は枠${prev + 1}に残っています）`); }
    start();
  };
  // 筋書きが一つだけなら、筋書きの歩は飛ばす（その一つが選ばれたまま）
  const ORDER = scns.length > 1 ? [0, 1] : [0];
  const ngShow = (k) => {
    step = k;
    const open = k >= 0;
    $('tt-home').hidden = open; $('ng').hidden = !open;
    // 左上の戻る：新しく始める歩の間だけ（一つ前の歩へ。初めの歩ならタイトルへ）
    if (open) topBack(() => $('ng-back').click(), k === 0 ? 'タイトルへ' : '戻る');
    // 初めの歩では、下の「戻る」は左上の「タイトルへ」と同じ事なので出さない（Esc は効く）
    if (open) $('ng-back').style.display = k === 0 ? 'none' : '';
    else { $('screen').querySelector(':scope > .topback')?.remove(); $('screen').classList.remove('has-back'); }
    titleResize?.();
    if (!open) { $('b-new').focus({ preventScroll: true }); return; }
    const n = ORDER[k], last = k === ORDER.length - 1;
    $('ng').classList.toggle('scn-step', n === 1);
    document.querySelectorAll('#ng .ng-step').forEach((el, i) => { el.hidden = i !== n; });
    document.querySelectorAll('#ng .ng-dots li').forEach((el, i) => { el.hidden = i >= ORDER.length; el.classList.toggle('on', i <= k); });
    // 歩が一つだけなら、数え（1 / 1）と点は出さない（数える意味が無いので）
    $('ng-top').hidden = ORDER.length === 1;
    $('ng-count').textContent = `${k + 1} / ${ORDER.length}・${n === 0 ? '名を決める' : '本編を確かめる'}`;
    // 「出陣」は物語の札の釦だけに使う。ここは始める合図だけ
    $('ng-next').textContent = last ? 'この名で始める' : '決めて次へ進む';
    $('screen').scrollTop = 0;
    // 焦点：名の欄（触る端末では文字盤で画面が隠れるので当てない）か、選んである札
    const touch = isTouch;
    const el = n === 0 ? (touch ? $('ng-h0') : $('nm')) : document.querySelector(`#ng .ng-step:nth-of-type(${n + 1}) input:checked`) || $(`ng-h${n}`);
    if (el) el.focus({ preventScroll: true });
  };
  $('ng-back').onclick = () => { sfx('ui'); ngShow(step - 1); };
  $('ng-next').onclick = () => {
    sfx('ui');
    if (ORDER[step] === 0 && !$('nm').value.trim()) $('nm').value = '弥五郎';
    if (step < ORDER.length - 1) ngShow(step + 1); else begin();
  };
  $('b-new').onclick = () => {
    if (K1892F || K1915) hajimariPrep(true, K1915);   // K1915：「新しく始める」には必ず動画を流すので、名と筋書きを選ぶ間に先に読む   // K1892：見て確かめる口だけ、名と筋書きを選ぶ間に先に読む
    if (firstDeparture) { $('b-new').disabled = true; initAudio(); onNew('弥五郎', 'normal', 'oda'); return; }
    if (readings[S.slot].bad) return confirmBox($('new-confirm'), `枠${S.slot + 1}の読めない記録を、新しい物語を始めた時に上書きします。元へ戻せません。`, '名を決めて進む', () => ngShow(0));
    if (!saved || freeSlot >= 0) return ngShow(0);
    // 保存データがあるときは上書きの確認をはさむ
    confirmBox($('new-confirm'), `枠${S.slot + 1}の保存記録（${saved.name}・${RANKS[saved.rank].name}）は、新しい物語を始めた時に上書きします。その前なら題へ戻れます。ほかの枠は残ります。`, '名を決めて進む', () => ngShow(0));
  };
  if (saved) $('b-cont').onclick = onContinue;
  // 別の遊び方・保存データ：押すと下に開く（一度に一つだけ）
  const panel = (bid, pid) => { $(bid).onclick = () => {
    sfx('ui');
    const open = $(pid).hidden;
    ['tt-alt', 'tt-data'].forEach((k) => { $(k).hidden = true; }); $('b-alt').setAttribute('aria-expanded', 'false'); $('b-data').setAttribute('aria-expanded', 'false');
    if (!open) return;
    $(pid).hidden = false; $(bid).setAttribute('aria-expanded', 'true'); scrollIn($(pid), 'start');
  }; };
  panel('b-alt', 'tt-alt'); panel('b-data', 'tt-data');
  // 保存の枠を選び直した時は、保存データを開いたまま戻す
  if (titleBack === 'b-data' && !K1229) { $('tt-data').hidden = false; $('b-data').setAttribute('aria-expanded', 'true'); }
  document.querySelectorAll('[data-slot]').forEach((b) => b.onclick = () => { sfx('ui'); titleBack = 'b-data'; onSlot(+b.dataset.slot); });
  const del = $('b-del');
  if (del) del.onclick = () => {
    confirmBox($('io-box'), `枠${S.slot + 1}の記録（${saved.name}・${RANKS[saved.rank].name}）を消します。`, '記録を消す', () => { titleBack = 'b-data'; onSlot(S.slot, true); });
  };
  const preB = $('b-pre');
  if (preB) preB.onclick = () => onChapter('pre');
  const ch = $('b-chapter');
  if (ch) ch.onclick = () => {
    $('chapters').innerHTML = `<p class="note">記録を残さずに、好きな戦をもう一度遊べます（いまの身分・装備・組のまま）。</p><div class="row">${BATTLES.map((b, i) => `<button class="btn small" data-ch="${i}">${esc(b.name)}${lockName(scenarioKey(), b.id) ? `・${lockName(scenarioKey(), b.id)}で遊べる` : ''}${saved.best && saved.best[i] ? `（最高 ${saved.best[i]}）` : ''}</button>`).join('')}</div>`;
    document.querySelectorAll('[data-ch]').forEach((b) => b.onclick = () => { const go = () => onChapter(+b.dataset.ch); if (lockName(scenarioKey(), BATTLES[+b.dataset.ch]?.id)) showPaywall(go, () => b.focus({ preventScroll: true })); else go(); });
  };
  // 964：設定・記録帳・出世の道から戻った時は、押して出た釦へ焦点を戻す
  const remember = (id, f) => () => { titleBack = id; f(); };
  const bSet = $('b-set'); if (bSet) bSet.onclick = remember('b-set', onSettings);
  bindFullPurchase();
  if ($('b-records')) $('b-records').onclick = remember('b-records', onRecords);
  if ($('b-words')) $('b-words').onclick = () => openGlossary();
  $('b-dojo').onclick = onPractice;
  // 開発用（#mvp の時だけ出る）：束16 籠城の日の画面の試し
  if ($('b-rojotest')) $('b-rojotest').onclick = () => { sfx('ui'); window.__game.testRojo(); };
  if (titleBack === 'b-records' && !K1229) { $('tt-data').hidden = false; $('b-data').setAttribute('aria-expanded', 'true'); }
  if (titleBack && $(titleBack)) { const id = titleBack; setTimeout(() => $(id)?.focus({ preventScroll: true }), 0); }
  titleBack = null;
  // 日本地図（武将になってから開く天下の地図。足軽大将より前は試し）
  if (onJapan) $('b-japan').onclick = () => { sfx('ui'); onJapan(); };

  // 触る端末では名の欄に焦点を当てない（文字盤が開いて画面が隠れる）
  if (reopen === 'data' && !K1229) { $('tt-data').hidden = false; $('b-data').setAttribute('aria-expanded', 'true'); }
  else if (!isTouch) (saved ? $('b-cont') : $('b-new')).focus({ preventScroll: true });
  $('screen').classList.add('withbg');
  mountIllust($('screen'));
  // 最初の操作で琴の音
  if (titleKotoOnce) document.removeEventListener('pointerdown', titleKotoOnce);   // 押さずに画面を行き来しても溜めない
  titleKotoOnce = () => { initAudio(); sfx('koto', 0.8); document.removeEventListener('pointerdown', titleKotoOnce); titleKotoOnce = null; };
  document.addEventListener('pointerdown', titleKotoOnce);
}

// ---------------- 設定 ----------------
const SET_CAT = {
  // K502（kaito 11/20「操作・見やすさ・戦の札とか意味わからない」）：分類の名をやさしい言葉に。要らない行は削った
  動かし方: ['st-sens', 'st-psens', 'st-tsens', 'st-tswap', 'st-tsize', 'st-talpha', 'st-inv', 'st-autocam', 'st-view', 'st-twalk', 'st-run', 'st-aim', 'st-vib'],
  見え方: ['st-fov', 'st-bright', 'st-shake', 'st-blood', 'st-rm', 'st-guide', 'st-metrics', 'st-ca', 'st-ui', 'st-sub', 'st-hints'],
  戦の画面: ['st-hudmode', 'st-hudMinimap', 'st-hudArmy', 'st-hudObjectives'],
  音: ['st-vol', 'st-vsfx', 'st-vamb', 'st-vmus', 'st-town', 'st-voice', 'st-vrate', 'st-vvoice'],
  重さ: ['st-cap', 'st-dist', 'st-light'],
};
const SET_DESC = {
  'st-dist': '短くすると軽くなります。遠くの山や兵はかすみます',
  'st-light': '戦が途中で止まる時に選びます。影や仕上げを省きます。兵の数は変わりません',
  'st-sens': '低くすると、手元の操作器でゆっくり見回せます',
  'st-psens': '低くすると、右の棒でゆっくり見回せます。指の感度とは別です',
  'st-tswap': '歩く場所を右へ、攻撃の丸を左へ移します。見回す場所も左になります',
  'st-inv': '上になぞると下を見るようになります。手元の操作器・指・右の棒に効きます',
  'st-vib': '端末や手持ちの操作器が対応している時だけ震えます',
  'st-float': '討った場所に戦功の数を出します。切っても得られる戦功は同じです',
  'st-hc': '戦の札の下地を濃くし、字を読みやすくします',
  'st-cross': '武器を向ける目安の形です。なしにしても狙いの補助は変わりません',
  'st-hudMinimap': '近くの地図を出します。切っても戦場の地図は開けます',
  'st-hudCompass': '向いている方角の帯を表示します',
  'st-hudArmy': '敵と味方の残りの人数を出します',
  'st-hudSquad': '預かった組の人数や様子を表示します',
  'st-hudBottom': '下の操作の早見表を表示します。指の端末では丸で操作します',
  'st-vol': '効果音・環境音・楽の音・戦いの声をまとめて変えます。零で音を消します',
  'st-shake': '打たれた時などの画面の揺れを変えます',
  'st-metrics': '作り手が直すための記録を、名前なしで送ります。どの戦で詰まったか、重さ（一こまの時間）、止まった戦と秒、誤りの文と場所です。名前・保存の中身・位置は送りません。切ると何も送りません',
  'st-blood': '血の見え方だけを変えます。受ける傷は変わりません',
  'st-sub': '台詞の字だけを変えます。全体の字の大きさとも重なります',
  'st-subbg': '台詞の下に暗い地を敷き、景色の上でも読みやすくします',
  'st-hudmode': '少なくすると戦場が広く見えます。行き先のピンと任務の一行は残ります',
  'st-fov': '広げると周りが見えますが、遠くの人は小さく見えます',
  'st-view': '自分の姿を見る視点と、自分の目で見る視点を選びます',
  'st-hints': '操作の手ほどきを出します。任務の台詞は残ります。見た説明は下の釦で出し直せます',
  'st-run': '釦では押すたびに走りと歩きを替えます。指では一度輪の外まで倒すと、輪へ戻しても指を放すまで走ります',
  'st-tsens': '低くすると、指でなぞった時にゆっくり見回せます',
  'st-tsize': '大きくすると、指で押す丸も広がります。小さくしても押せる広さは保ちます',
  'st-talpha': '薄くすると景色が見えます。押せる場所は変わりません',
  'st-rtime': '号令を選ぶ間だけ、戦の速さを変えます。ゆっくりでも止まらず、敵も動きます',
  'st-vsfx': '槍・刀・鉄砲と、合図や釦の音です。零にすると合図も聞こえなくなります',
  'st-vamb': '風・雨・遠くの戦の音です。近くの武器や合図は効果音で変えます',
  'st-vmus': '楽の音だけを変えます。合図の音は残ります',
  'st-vvoice': '台詞の声だけを変えます。全体の音量も重なります。零で声を消します',
  'st-vrate': '低くすると台詞をゆっくり読みます。人によって少し速さが違います',
  'st-hudObjectives': '右上の今やる事の一行です。切ると隠します',
  'st-twalk': '携帯で重い時は「札で選ぶ」にすると軽くなります',
  'st-guide': '任務の矢印・端の印・迷った時の台詞を消します。行き先が分かりにくくなります',
  'st-smooth': '手元の操作器の細かなぶれをならす', 'st-autocam': '歩いている間、視点を動かさなければ背後へ回る', 'st-aim': '突きが少し外れても、近くの敵に向き直って当てる',
  'st-rm': '揺れ・点滅・流れる文字を抑えます。端末で動きを減らしている時は、ここを切っても有効です', 'st-ca': '敵味方を色の明るさと形でも見分ける', 'st-fade': '戦いが無い間は、まわりの札を薄くする',
  'st-toast': '「大事なものだけ」では5点未満の通知を出さない', 'st-north': '小地図を回さず、北を上にしておく',
  'st-town': '城下だけの楽の音を入れます。戦の楽の音は上の音量で変えます。風や人の声は残ります', 'st-fps': '左下に一秒の絵の数と兵の数を出す',
  'st-voice': '鬨の声・掛け声・叫び・うめきの声を入れます', 'st-font': '本文の字の形を変えます。題字や戦の見出しはそのままです', 'st-ui': '戦の札・台詞・城下の文・釦をまとめて変えます。大きい字は行が増えます',
};
// あまり使わない項目は「細かな設定」に畳む（押すと出る）。指の端末ではゲームパッドの項目を出さない
const SET_ADV = new Set(['st-psens', 'st-smooth', 'st-rtime', 'st-vib', 'st-inv', 'st-float', 'st-toast', 'st-cross', 'st-north', 'st-fps', 'st-cap', 'st-dist', 'st-hc', 'st-fade', 'st-subbg', 'st-font', 'st-vrate', 'st-talpha',
  'st-hudCompass', 'st-hudSquad', 'st-hudBottom']);
let setAdv = false, setCat = '動かし方';
export function settingsHtml() {
  const row = (id, label, input, out = '') => {
    const cat = Object.keys(SET_CAT).find((c) => SET_CAT[c].includes(id)) || '動かし方';
    // 指の端末でも、つないだマウスと手持ちの操作器の感度を変えられる。   // 指の端末は「指でなぞる見回しの感度」だけ（マウスの感度と二つ並べない）
    return `<div class="s-row ${SET_ADV.has(id) ? 'adv' : ''}" data-cat="${cat}"><label for="${id}">${label}${SET_DESC[id] ? `<small id="${id}-desc">${SET_DESC[id]}</small>` : ''}</label>${SET_DESC[id] ? input.replace('id="' + id + '"', 'id="' + id + '" aria-describedby="' + id + '-desc"') : input}<output aria-live="off" id="${id}-o" for="${id}">${out}</output></div>`;
  };
  const chk = (id, key) => `<input type="checkbox" id="${id}" ${(key === 'reduceMotion' ? motionPreference() : S[key]) ? 'checked' : ''}>`;
  return `<div class="settings ${setAdv ? 'show-adv' : ''}"><div class="tabs st-tabs" role="tablist" aria-label="設定の分類">${Object.keys(SET_CAT).map((c, i) => `<button type="button" role="tab" id="st-tab-${i}" data-stcat="${c}" aria-controls="st-panel" class="${c === setCat ? 'on' : ''}" aria-selected="${c === setCat}" tabindex="${c === setCat ? 0 : -1}">${c}</button>`).join('')}</div>
    <div class="st-tools"><p id="st-feedback" role="status" aria-live="polite" aria-atomic="true">草・木の量は次の戦から、ほかはすぐ変わります</p><button type="button" class="btn small st-advbtn" id="st-adv" aria-pressed="${setAdv}">${setAdv ? '細かな設定を閉じる' : '細かな設定'}</button></div>
    <div id="st-panel" role="tabpanel" aria-labelledby="st-tab-${Object.keys(SET_CAT).indexOf(setCat)}" tabindex="0">
    ${row('st-sens', '視点の感度', `<input type="range" id="st-sens" min="0.3" max="2.5" step="0.05" value="${S.sens}">`, S.sens.toFixed(2))}
    ${row('st-psens', '操作の棒の感度', `<input type="range" id="st-psens" min="0.3" max="2.5" step="0.05" value="${S.padSens}">`, S.padSens.toFixed(2))}
    ${isTouch ? `${row('st-tsens', '指でなぞる見回しの感度', `<input type="range" id="st-tsens" min="0.4" max="2.5" step="0.05" value="${S.touchSens || 1}">`, (S.touchSens || 1).toFixed(2))}
    ${row('st-tswap', '左右の入れ替え（丸を左、歩く棒を右）', chk('st-tswap', 'touchSwap'))}
    ${row('st-tsize', '丸の大きさ', `<select id="st-tsize"><option value="s" ${S.touchSize === 's' ? 'selected' : ''}>小</option><option value="m" ${(S.touchSize || 'm') === 'm' ? 'selected' : ''}>中</option><option value="l" ${S.touchSize === 'l' ? 'selected' : ''}>大</option></select>`)}
    ${row('st-talpha', '丸の濃さ', `<input type="range" id="st-talpha" min="0.35" max="1" step="0.05" value="${S.touchAlpha || 1}">`, Math.round((S.touchAlpha || 1) * 100) + '%')}<div class="s-row" data-cat="操作"><span>丸の見本<br><small>携帯横の「突く」の押せる広さ。端末の広さで変わります</small></span><span id="st-touch-sample" aria-hidden="true" style="display:flex;align-items:center;justify-content:center;border-radius:50%;border:2px solid var(--kin);background:var(--sumi-2);color:var(--washi);box-sizing:border-box">突く</span></div>` : ''}
    ${row('st-inv', '上下の反転', chk('st-inv', 'invertY'))}
    ${row('st-view', '戦の視点', `<select id="st-view"><option value="third" ${S.view !== 'first' ? 'selected' : ''}>三人称（背中から見る）</option><option value="first" ${S.view === 'first' ? 'selected' : ''}>一人称（自分の目で見る）</option></select>`)}
    ${row('st-fov', '見える広さ', `<input type="range" id="st-fov" min="40" max="54" step="1" value="${Math.min(S.fov, 54)}">`, Math.min(S.fov, 54) + '°')}
    ${row('st-bright', '画面の明るさ', `<input type="range" id="st-bright" min="0.7" max="1.4" step="0.05" value="${S.brightness || 1}">`, Math.round((S.brightness || 1) * 100) + '%')}
    ${row('st-vol', '音量（全体）', `<input type="range" id="st-vol" min="0" max="1" step="0.05" value="${S.volume}">`, Math.round(S.volume * 100) + '%')}
    ${row('st-vsfx', '効果音', `<input type="range" id="st-vsfx" min="0" max="1" step="0.05" value="${S.volSfx}">`, Math.round(S.volSfx * 100) + '%')}
    ${row('st-vamb', '環境音', `<input type="range" id="st-vamb" min="0" max="1" step="0.05" value="${S.volAmb}">`, Math.round(S.volAmb * 100) + '%')}
    ${row('st-vmus', '楽の音', `<input type="range" id="st-vmus" min="0" max="1" step="0.05" value="${S.volMusic}">`, Math.round(S.volMusic * 100) + '%')}
    ${row('st-town', '城下の楽の音', chk('st-town', 'townMusic'))}
    ${row('st-twalk', '城下', `<select id="st-twalk"><option value="walk" ${S.townWalk !== 'cards' ? 'selected' : ''}>町を歩く</option><option value="cards" ${S.townWalk === 'cards' ? 'selected' : ''}>札で選ぶ（軽い）</option></select>`)}
    ${row('st-run', '走りを切替式に', chk('st-run', 'runToggle'), '')}
    ${row('st-aim', '突きの狙いを助ける', chk('st-aim', 'aimAssist'))}
    ${row('st-shake', '画面の揺れ', chk('st-shake', 'shake'))}
    ${row('st-hudmode', '戦の画面に出す物の量', `<select id="st-hudmode"><option value="min" ${S.hudMode === 'min' ? 'selected' : ''}>最小（戦場を広く）</option><option value="normal" ${(S.hudMode || 'normal') === 'normal' ? 'selected' : ''}>ふつう</option><option value="full" ${S.hudMode === 'full' ? 'selected' : ''}>全部</option></select>`)}
    ${row('st-blood', '血の見せ方', `<select id="st-blood"><option value="on" ${(S.blood || 'on') === 'on' ? 'selected' : ''}>あり</option><option value="low" ${S.blood === 'low' ? 'selected' : ''}>控えめ</option><option value="off" ${S.blood === 'off' ? 'selected' : ''}>なし</option></select>`)}
    ${row('st-rm', '動きを減らす', chk('st-rm', 'reduceMotion'))}
    ${row('st-guide', '手引きを減らす', chk('st-guide', 'reduceGuidance'))}
    ${row('st-metrics', '遊びの記録を送る', chk('st-metrics', 'sendMetrics'))}
    ${row('st-ca', '色覚に配慮した配色', chk('st-ca', 'colorAssist'))}
    ${row('st-ui', '字の大きさ', `<select id="st-ui"><option value="s" ${S.uiScale === 's' ? 'selected' : ''}>小</option><option value="m" ${S.uiScale === 'm' ? 'selected' : ''}>中</option><option value="l" ${S.uiScale === 'l' ? 'selected' : ''}>大</option></select>`)}
    ${row('st-vib', isTouch ? '振動' : '手持ち操作器の振動', chk('st-vib', 'vibrate'))}
    ${row('st-sub', '字幕の大きさ', `<select id="st-sub"><option value="s" ${S.subSize === 's' ? 'selected' : ''}>小</option><option value="m" ${S.subSize === 'm' ? 'selected' : ''}>中</option><option value="l" ${S.subSize === 'l' ? 'selected' : ''}>大</option></select>`)}
    ${row('st-hints', '手がかりを表示', chk('st-hints', 'hints'))}
    ${MEM_TIGHT ? '' : row('st-cap', '一秒に描く絵の数の上限', `<select id="st-cap"><option value="0" ${!S.fpsCap ? 'selected' : ''}>上限なし</option><option value="144" ${S.fpsCap === 144 ? 'selected' : ''}>144</option><option value="120" ${S.fpsCap === 120 ? 'selected' : ''}>120</option><option value="60" ${S.fpsCap === 60 ? 'selected' : ''}>60</option><option value="30" ${S.fpsCap === 30 ? 'selected' : ''}>30（省電力）</option></select>`)}
    ${row('st-dist', '見える遠さ', `<input type="range" id="st-dist" min="0.6" max="1.4" step="0.01" value="${S.drawDist}">`, Math.round(S.drawDist * 100) + '%')}
    ${row('st-light', '軽く遊ぶ（止まりにくくする）', `<select id="st-light">${['ふつう', '少し軽く', '軽く', 'いちばん軽く'].map((t, i) => `<option value="${i}" ${(S.heatFloor || 0) === i ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
    ${['hudMinimap:小さな地図', 'hudArmy:両軍の人数', 'hudObjectives:任務の一行'].map((x) => { const [k, l] = x.split(':'); return row('st-' + k, `${l}を出す`, `<input type="checkbox" id="st-${k}" ${S[k] ? 'checked' : ''}>`); }).join('')}
    ${row('st-voice', '戦いの声', `<select id="st-voice"><option value="off" ${S.battleVoice === 'off' ? 'selected' : ''}>切る</option><option value="all" ${S.battleVoice !== 'off' ? 'selected' : ''}>入れる</option></select>`)}
    ${row('st-vvoice', '戦いの声の音量', `<input type="range" id="st-vvoice" min="0" max="1" step="0.05" value="${S.volVoice}">`, Math.round(S.volVoice * 100) + '%')}
    <div class="s-row" data-cat="音"><div class="row" style="gap:8px"><button type="button" class="btn small" id="st-voice-test">戦いの声を聞く</button><button type="button" class="btn small" id="st-signal-test">合図を聞く</button><button type="button" class="btn small" id="st-weapon-test">槍の音を聞く</button></div></div>
    <div class="row st-reset-row"><button class="btn small" id="st-rehint">手ほどきと初回の説明をもう一度表示する</button><button class="btn small" id="st-reset">設定を初期値に戻す</button></div><div id="st-reset-cf"></div>
    ${isTouch ? '' : `<div id="kb-cf" class="kb-lbl"></div>
    <div class="eyebrow kb-lbl" style="margin-top:10px">釦割り当て（操作を選んでから、割り当てたい釦を押してください）</div>
    <div class="row kb-lbl"><button type="button" class="btn small" id="kb-arrows">矢印釦で移動する</button><button type="button" class="btn small" id="kb-reset">釦を初期に戻す</button></div>
    <div class="keybind">${Object.keys(BIND_DEFAULTS).filter((a) => a !== 'rally').map((a) => `<button data-bind="${a}"><span>${BIND_LABELS[a]}</span><b>${keyLabel(S.binds[a])}</b></button>`).join('')}</div>`}
    </div>
  </div>`;
}

function settingsFeedback(text) {
  const el = $('st-feedback'); if (!el) return;
  el.textContent = text; el.classList.toggle('errbox', text.startsWith('！'));
  el.setAttribute('role', text.startsWith('！') ? 'alert' : 'status');
}
export function bindSettings(onChange) {
  const touchSample = () => {
    const el = $('st-touch-sample'); if (!el) return;
    const size = Math.ceil(84 * ({ s:0.88, m:1, l:1.14 }[S.touchSize] || 1));
    el.style.width = el.style.height = size + 'px'; el.style.opacity = String(S.touchAlpha || 1);
  };
  touchSample();
  const feedback = settingsFeedback;
  if ($('st-voice-test')) $('st-voice-test').onclick = async (e) => {
    const button = e.currentTarget;
    await initAudio();
    if (!button.isConnected) return;
    sfx('toki', 0.6);
    feedback(S.battleVoice !== 'off' && S.volume > 0 && S.volVoice > 0 && S.volSfx > 0 ? '選んだ音量で戦いの声を試しています' : '声を入れ、全体・戦いの声・効果音の音量を上げてください');
  };
  for (const [id, sound] of [['st-signal-test', 'horagai'], ['st-weapon-test', 'thrust']]) if ($(id)) $(id).onclick = async (e) => { const button = e.currentTarget; await initAudio(); if (!button.isConnected) return; sfx(sound, 0.6); feedback(S.volume > 0 && S.volSfx > 0 ? '選んだ音量で試しています' : '全体と効果音の音量を上げてください'); };
  const adv = $('st-adv');
  if (adv) adv.onclick = () => { setAdv = !setAdv; const box = document.querySelector('.settings'); if (box) box.classList.toggle('show-adv', setAdv); adv.setAttribute('aria-pressed', String(setAdv)); adv.textContent = setAdv ? '細かな設定を閉じる' : '細かな設定'; sfx('ui'); };
  const bind = (id, key, conv, fmt) => {
    const el = $(id);
    if (!el) return;
    const valueText = () => fmt ? fmt(S[key]) : el.type === 'checkbox' ? ((key === 'reduceMotion' ? motionPreference() : S[key]) ? '入れる' : '切る') : el.selectedOptions[0]?.textContent || el.value;
    const sync = () => {
      if (el.type === 'checkbox') el.checked = key === 'reduceMotion' ? motionPreference() : !!S[key];
      if (fmt || el.type === 'checkbox') {
        const out = $(id + '-o');
        if (out) out.textContent = valueText();
      }
      if (fmt) el.setAttribute('aria-valuetext', valueText());
    };
    sync();
    const persist = () => {
      const stored = saveSettings(), feedback = $('st-feedback');
      const label = el.closest('.s-row')?.querySelector('label')?.firstChild.textContent || '設定';
      settingsFeedback(stored ? `${label}：${valueText()}。保存しました` : '！ 設定を保存できませんでした。今の画面では使えます。次に開くと元に戻ります');
    };
    let lastValue;
    const update = () => {
      const value = el.type === 'checkbox' ? el.checked : el.value;
      if (value === lastValue) return;
      lastValue = value;
      S[key] = conv(el);
      sync();
      onChange && onChange(key);
      if (key === 'touchSize' || key === 'touchAlpha') touchSample();
      const feedback = $('st-feedback');
      const label = el.closest('.s-row')?.querySelector('label')?.firstChild.textContent;
      if (el.type !== 'range') settingsFeedback(`${label}：${valueText()} に変えました`);
    };
    el.addEventListener('input', update);
    el.addEventListener('change', () => { update(); persist(); });
  };
  bind('st-sens', 'sens', (e) => +e.value, (v) => v.toFixed(2));
  bind('st-psens', 'padSens', (e) => +e.value, (v) => v.toFixed(2));
  bind('st-tsens', 'touchSens', (e) => +e.value, (v) => v.toFixed(2));
  bind('st-tswap', 'touchSwap', (e) => e.checked);
  bind('st-tsize', 'touchSize', (e) => e.value);
  bind('st-talpha', 'touchAlpha', (e) => +e.value, (v) => Math.round(v * 100) + '%');
  bind('st-rtime', 'radialTime', (e) => e.value);
  bind('st-smooth', 'smooth', (e) => e.checked);
  bind('st-view', 'view', (e) => e.value);
  bind('st-rm', 'reduceMotion', (e) => e.checked);
  bind('st-guide', 'reduceGuidance', (e) => e.checked);
  bind('st-metrics', 'sendMetrics', (e) => e.checked);
  bind('st-ca', 'colorAssist', (e) => e.checked);
  bind('st-ui', 'uiScale', (e) => e.value);
  bind('st-vib', 'vibrate', (e) => e.checked);
  bind('st-vsfx', 'volSfx', (e) => +e.value, (v) => Math.round(v * 100) + '%');
  bind('st-vamb', 'volAmb', (e) => +e.value, (v) => Math.round(v * 100) + '%');
  bind('st-vmus', 'volMusic', (e) => +e.value, (v) => Math.round(v * 100) + '%');
  bind('st-town', 'townMusic', (e) => e.checked);
  bind('st-twalk', 'townWalk', (e) => e.value);
  bind('st-subbg', 'subBg', (e) => e.checked);
  bind('st-hc', 'hudContrast', (e) => e.checked);
  bind('st-fade', 'hudAutoFade', (e) => e.checked);
  bind('st-float', 'floatMerit', (e) => e.checked);
  bind('st-cap', 'fpsCap', (e) => +e.value);
  bind('st-light', 'heatFloor', (e) => +e.value);
  bind('st-dist', 'drawDist', (e) => +e.value, (v) => Math.round(v * 100) + '%');
  bind('st-toast', 'toastLevel', (e) => e.value);
  bind('st-cross', 'crosshair', (e) => e.value);
  bind('st-blood', 'blood', (e) => e.value);
  bind('st-hudmode', 'hudMode', (e) => e.value);
  bind('st-north', 'mapNorth', (e) => e.checked);
  bind('st-font', 'fontBody', (e) => e.value);
  bind('st-voice', 'battleVoice', (e) => e.value);
  bind('st-vvoice', 'volVoice', (e) => +e.value, (v) => Math.round(v * 100) + '%');
  bind('st-vrate', 'voiceRate', (e) => +e.value, (v) => v.toFixed(2));
  for (const k of ['hudMinimap', 'hudCompass', 'hudArmy', 'hudSquad', 'hudBottom', 'hudObjectives']) bind('st-' + k, k, (e) => e.checked);
  // 分類のタブ
  const show = (cat) => {
    setCat = cat;
    stopBind();
    document.querySelectorAll('[data-bind]').forEach((b) => { b.classList.remove('wait'); b.querySelector('b').textContent = keyLabel(S.binds[b.dataset.bind]); });
    const panel = $('st-panel');
    if (panel) panel.scrollTop = 0;
    document.querySelectorAll('.settings .s-row').forEach((r) => { r.hidden = r.dataset.cat !== cat || r.dataset.pauseHidden === 'true'; });
    document.querySelectorAll('[data-stcat]').forEach((b) => { const on = b.dataset.stcat === cat; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) $('st-panel')?.setAttribute('aria-labelledby', b.id); });
    document.querySelectorAll('.settings .keybind, .settings .kb-lbl').forEach((r) => { r.hidden = cat !== '動かし方' || isTouch; });
  };
  document.querySelectorAll('[data-stcat]').forEach((b) => {
    b.onclick = () => show(b.dataset.stcat);
    // ←→ で隣の分類へ（タブの決まり）
    b.onkeydown = (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      const all = [...document.querySelectorAll('[data-stcat]')];
      const index = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (all.indexOf(b) + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length;
      const n = all[index];
      e.preventDefault(); e.stopPropagation(); show(n.dataset.stcat); n.focus({ preventScroll: true });
    };
  });
  show(setCat);
  bind('st-inv', 'invertY', (e) => e.checked);
  bind('st-fov', 'fov', (e) => +e.value, (v) => v + '°');
  bind('st-bright', 'brightness', (e) => +e.value, (v) => Math.round((v || 1) * 100) + '%');
  bind('st-vol', 'volume', (e) => +e.value, (v) => Math.round(v * 100) + '%');
  bind('st-run', 'runToggle', (e) => e.checked);
  bind('st-aim', 'aimAssist', (e) => e.checked);
  bind('st-shake', 'shake', (e) => e.checked);
  bind('st-sub', 'subSize', (e) => e.value);
  bind('st-hints', 'hints', (e) => e.checked);
  bind('st-fps', 'showFps', (e) => e.checked);
  const rh = $('st-rehint');
  if (rh) rh.onclick = () => { const stored = resetHints(); resetFirstHelp(); notice(stored ? '手ほどきと初回の説明を、もう一度はじめから出します' : '！ 手ほどきを出し直しますが、保存できませんでした。次に開くと戻ることがあります'); };
  const rs = $('st-reset');
  if (rs) rs.onclick = () => confirmBox($('st-reset-cf'), '音・画面・操作・釦割り当ての設定を、すべて初期値に戻します。', '初期値に戻す', () => {
    const stored = resetSettings(); onChange && onChange('all');
    const box = rs.closest('.settings');
    const holder = box.parentElement;
    box.outerHTML = settingsHtml();
    bindSettings(onChange);
    void holder;
    settingsFeedback(stored ? '設定を初期値に戻しました' : '！ 初期値に戻しましたが、保存できませんでした');
    $('st-reset')?.focus({ preventScroll: true });
    notice(stored ? '設定を初期値に戻しました' : '！ 初期値を保存できませんでした。今の間だけ使えます');
  });
  const refreshKeys = () => document.querySelectorAll('[data-bind]').forEach((x) => { x.querySelector('b').textContent = keyLabel(S.binds[x.dataset.bind]); });
  const ka = $('kb-arrows');
  if (ka) ka.onclick = () => confirmBox($('kb-cf'), '前後左右の移動を矢印釦に割り当て直します。', '矢印釦にする', () => { $('kb-cf').innerHTML = ''; for (const [act, code] of [['forward', 'ArrowUp'], ['back', 'ArrowDown'], ['left', 'ArrowLeft'], ['right', 'ArrowRight']]) { const other = Object.keys(S.binds).find((key) => key !== act && S.binds[key] === code); if (other) S.binds[other] = S.binds[act]; S.binds[act] = code; } const stored = saveSettings(); refreshKeys(); onChange && onChange('binds'); notice(stored ? '矢印釦で動けるようにしました。前に使っていた操作とは釦を入れ替えました' : '！ 矢印釦の設定を保存できませんでした。今の間だけ使えます'); ka.focus({ preventScroll: true }); }, { sub: 'いまの前後左右の釦の割り当ては消えます。' });
  const kr = $('kb-reset');
  if (kr) kr.onclick = () => confirmBox($('kb-cf'), '釦の割り当てを、すべて初めの形に戻します。', '初期に戻す', () => { $('kb-cf').innerHTML = ''; S.binds = { ...BIND_DEFAULTS }; const stored = saveSettings(); refreshKeys(); onChange && onChange('binds'); notice(stored ? '釦を初期に戻しました' : '！ 釦の初期値を保存できませんでした。今の間だけ使えます'); kr.focus({ preventScroll: true }); }, { sub: '自分で変えた割り当ては消えます。' });
  // キー割り当て
  // 割り当て中の聞き手は一つだけ。別の釦を押したら前のを外す（二つ残ると次の一押しが二つの操作に入る）
  if (bindHandler) { window.removeEventListener('keydown', bindHandler, true); bindHandler = null; }
  document.querySelectorAll('[data-bind]').forEach((b) => b.onclick = () => {
    if (bindHandler && b.classList.contains('wait')) { stopBind(); refreshKeys(); b.classList.remove('wait'); return; }
    if (bindHandler) { window.removeEventListener('keydown', bindHandler, true); bindHandler = null; }
    document.querySelectorAll('[data-bind]').forEach((x) => { x.classList.remove('wait'); x.querySelector('b').textContent = keyLabel(S.binds[x.dataset.bind]); });
    b.classList.add('wait'); b.querySelector('b').textContent = '釦を押す・もう一度押してやめる';
    const h = (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat || e.isComposing || e.code === 'Process' || !e.code) return;
      if (e.code !== 'Escape' && !validBind(e.code)) { notice(bindReserved(e.code) ? '説明に使う釦です。別の釦を押してください' : 'この釦は使えません。別の釦を押してください'); return; }
      // 入れ替え先も調べ、移動キーが馬の操作へ移るのを防ぐ。
      const act = b.dataset.bind;
      const other = Object.keys(S.binds).find((key) => key !== act && S.binds[key] === e.code);
      if (e.code !== 'Escape' && (!validBind(e.code, act) || (other && !validBind(S.binds[act], other)))) {
        notice('移動の釦は馬の操作に使えません。別の釦を押してください'); return;
      }
      window.removeEventListener('keydown', h, true); if (bindHandler === h) bindHandler = null;
      if (e.code !== 'Escape') {
        // 同じキーが別の操作に割り当てられていたら入れ替える
        for (const [k, v] of Object.entries(S.binds)) if (v === e.code && k !== act) { S.binds[k] = S.binds[act]; notice(`「${BIND_LABELS[k]}」と入れ替えました（${BIND_LABELS[k]}：${keyLabel(S.binds[k])}）`); }
        S.binds[act] = e.code;
        const stored = saveSettings();
        notice(stored ? `${BIND_LABELS[act]}：${keyLabel(S.binds[act])} に変えました` : '！ 釦の設定を保存できませんでした。今の間だけ使えます');
        onChange && onChange('binds');
      }
      document.querySelectorAll('[data-bind]').forEach((x) => { x.classList.remove('wait'); x.querySelector('b').textContent = keyLabel(S.binds[x.dataset.bind]); });
    };
    bindHandler = h;
    window.addEventListener('keydown', h, true);
  });
}
let bindHandler = null;
function stopBind() { if (bindHandler) { window.removeEventListener('keydown', bindHandler, true); bindHandler = null; } }

// 店の版（11/8）：iOS の包み（ios/・git の外）は window.__appVersion を入れていない（入れるのは JS が読むだけで、Swift 側に書く所が無い）。
//   そのため問い合わせに「第0.6版」しか出なかった。包みが入れればそれを、無ければこの中身が入る店の版（出す時に testflight で上げる）を書く。
export const STORE_VERSION = '1.6.9';
export const storeVersion = () => window.__appVersion || (window.__iosApp || window.__androidApp || isAppShell() ? `${STORE_VERSION}（中身の版）` : 'なし（Web）');
const isAppShell = () => { try { return location.protocol === 'app:' || !!window.webkit?.messageHandlers?.iap; } catch (e) { return false; } };
// アプリの見分け：__iosApp も包みが入れない事があるので、app: の頁・アプリの橋でも見る
const inApp = () => window.__iosApp || (isAppShell() && /iPhone|iPad|Macintosh/.test(navigator.userAgent)) ? 'iPhone のアプリ' : window.__androidApp ? 'Android のアプリ' : 'Web';
// iPhone の記憶の様子：弱い端末の見分け（device_tier.js）・記憶のきつい作り・落ちた回数・今の形と絵の数
function memoryText() {
  const t = window.__tier, r = window.__game?.renderer, n = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const parts = [`弱い端末 ${t?.weak ? `はい（${t.why}）` : 'いいえ'}`, `落ちた回数 ${n('risshin-crashcount') || 0}`];
  if (navigator.deviceMemory) parts.push(`端末の記憶 ${navigator.deviceMemory}GB`);
  if (performance.memory) parts.push(`JS ${Math.round(performance.memory.usedJSHeapSize / 1048576)}MB／上限 ${Math.round(performance.memory.jsHeapSizeLimit / 1048576)}MB`);
  if (r?.info) parts.push(`今 形${r.info.memory.geometries}・絵${r.info.memory.textures}`);
  return parts.join('・');
}
// 問い合わせのメール（kaito 10/31 夜）：版の番号と端末を本文に入れて、メールの画面を開く
export function contactMail() {
  const app = inApp();
  const body = `（ここに、起きた事や問い合わせを書いてください）\n\n――――\n版：${VERSION}・店の版 ${storeVersion()}・${app}\n端末：${navigator.userAgent}\n画面：${screen.width}×${screen.height}・${innerWidth}×${innerHeight}\n${crashNoteText()}\n記憶：${memoryText()}`;
  return `mailto:kaitoseto1129@gmail.com?subject=${encodeURIComponent('戦国立身3D 問い合わせ')}&body=${encodeURIComponent(body)}`;
}
export function settingsScreen(onChange, onClose) {
  const game = window.__game;
  const G = game?.battle || game?.inTown ? game.G : readProgress(S.slot).game;
  const closeSt = () => { window.speechSynthesis?.cancel(); stopBind(); const stored = saveSettings(); onClose(); if (!stored) notice('！ 設定を保存できませんでした。次に開くと元に戻ります'); };
  show(`<div class="wrap st-screen"><h2 class="st-h">設定</h2>
    ${G ? `<div class="field"><label for="st-player-name">名前</label><input id="st-player-name" maxlength="8" value="${esc(G.name)}" autocomplete="off" spellcheck="false"></div>` : ''}
    ${settingsHtml()}
    <div style="margin:8px 0"><div class="row" style="gap:8px">${game && !game.battle ? '<button type="button" class="btn" id="st-slots" style="min-height:44px">保存の枠を開く</button>' : ''}<a class="btn" id="st-mail" style="min-height:44px;display:inline-flex;align-items:center" href="${esc(contactMail())}">バグの報告・問い合わせのメールを書く</a>${fullPurchaseButton()}${offerNoAds() ? `<button type="button" class="btn" id="st-noads" style="min-height:44px;font-size:16px">広告を消す（${NOADS.price}）</button>` : ''}${canRestorePurchases() ? '<button type="button" class="btn" id="st-restore" style="min-height:44px;min-width:44px;font-size:16px">購入を復元する</button>' : ''}</div><p id="st-restore-msg" role="status" aria-live="polite"></p></div>
    <div class="title-act st-act" style="gap:8px;flex-wrap:wrap"><button class="btn primary" id="st-close">決めて戻る</button>${COMMUNITY_URL ? '<button type="button" class="btn" id="st-community" style="min-height:44px">感想・不具合を送る</button>' : ''}</div></div>`, false, (e) => { if (e.key === 'Escape') closeSt(); });
  bindSettings(onChange);
  // 12/19 F62：言語の切り替え（既定は切・?f62langui=1 で出る）。二つの釦（日本語／English・44px 以上）。戦の中は出さない（読み直しで戦が消えるため）。保存は setLang・読み直しは ?lang を付け替える
  if (!game?.battle && $('st-close') && /[?&]f62langui=1\b/.test(location.search)) {
    const row = document.createElement('div'); row.className = 'row st-lang'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', LANG === 'en' ? 'Language' : '言語'); row.style.cssText = 'gap:8px;margin:8px 0;flex-wrap:wrap';
    for (const [code, name] of [['ja', '日本語'], ['en', 'English']]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (code === LANG ? ' primary' : ''); b.style.minHeight = '44px'; b.lang = code; b.textContent = name; b.setAttribute('aria-pressed', code === LANG ? 'true' : 'false');
      b.onclick = () => { if (code === LANG) return; setLang(code); try { const u = new URL(location.href); u.searchParams.set('lang', code); location.href = u.toString(); } catch (e) { location.reload(); } };
      row.appendChild(b);
    }
    $('st-close').closest('.title-act')?.before(row);
  }
  // K254：パソコンの時だけ「携帯を刀にする」（QR を携帯で読むと、携帯の振りで斬る・突く・構える）
  if (!matchMedia('(pointer:coarse)').matches && !window.__iosApp && !window.__androidApp && location.protocol !== 'app:' && $('st-mail')) {
    const sw = document.createElement('button');
    sw.type = 'button'; sw.className = 'btn'; sw.id = 'st-sword'; sw.style.minHeight = '44px'; sw.textContent = '携帯を刀にする';
    sw.onclick = () => import('./phone_sword.js').then((m) => m.openSwordPair()).catch(() => notice('！ 携帯の刀を開けませんでした'));
    // K255：カメラで手と腕を読む（片手を振る＝斬る・両手で突く・片手を伸ばして止める＝撃つ／構え）
    const cam = document.createElement('button');
    cam.type = 'button'; cam.className = 'btn'; cam.id = 'st-handcam'; cam.style.minHeight = '44px'; cam.textContent = 'カメラの手で遊ぶ';
    cam.onclick = () => import('./hand_cam.js').then((m) => m.startHandCam((t) => notice(t))).catch(() => notice('！ カメラを開けませんでした'));
    $('st-mail').after(sw);
    sw.after(cam);
    // K316⑤：二人目の携帯をつなぐ（二人目は自分の組の兵一人を動かして共闘する。印は頭の上の青い▼）
    const co = document.createElement('button');
    co.type = 'button'; co.className = 'btn'; co.id = 'st-coop'; co.style.minHeight = '44px'; co.textContent = '二人目の携帯をつなぐ';
    co.onclick = () => import('./coop_phone.js').then((m) => m.openCoopPair()).catch(() => notice('！ 二人目の携帯を開けませんでした'));
    cam.after(co);
    // K310 段5：刀の柄に仕込んだ板（M5StickC Plus2）を Bluetooth でつなぐ（Web Bluetooth のある Chrome・Edge だけ）
    if (navigator.bluetooth) {
      const ble = document.createElement('button');
      ble.type = 'button'; ble.className = 'btn'; ble.id = 'st-blesword'; ble.style.minHeight = '44px'; ble.textContent = '刀の柄をつなぐ';
      ble.onclick = () => import('./ble_sword.js').then((m) => m.openBleSword((t) => notice(t))).catch(() => notice('！ 刀の柄をつなげませんでした'));
      cam.after(ble);
    }
  } else if (!window.__iosApp && !window.__androidApp && location.protocol !== 'app:' && $('st-mail')) {
    // K320：携帯の Web 版も前のカメラで手を読む（握って振る＝刀の技・前へ突く＝槍の突き）。アプリは手の型を入れる次の版
    const cam = document.createElement('button');
    cam.type = 'button'; cam.className = 'btn'; cam.id = 'st-handcam'; cam.style.minHeight = '44px'; cam.textContent = 'カメラの手で遊ぶ';
    cam.onclick = () => import('./hand_cam.js').then((m) => m.startHandCam((t) => notice(t))).catch(() => notice('！ カメラを開けませんでした'));
    $('st-mail').after(cam);
  }
  // K319：iOS アプリは Swift の Bluetooth の橋（blekatana）が有る版だけ「刀の柄をつなぐ」を出す（今の版には橋が無いので出ない）
  if ((window.__iosApp || window.__androidApp) && window.webkit?.messageHandlers?.blekatana && $('st-mail') && !$('st-blesword')) {
    const ble = document.createElement('button');
    ble.type = 'button'; ble.className = 'btn'; ble.id = 'st-blesword'; ble.style.minHeight = '44px'; ble.textContent = '刀の柄をつなぐ';
    ble.onclick = () => import('./ble_sword.js').then((m) => m.openBleSword((t) => notice(t))).catch(() => notice('！ 刀の柄をつなげませんでした'));
    $('st-mail').after(ble);
  }
  const playerName = $('st-player-name');
  if (playerName) playerName.onchange = () => {
    G.name = shortName(playerName.value) || '弥五郎';
    playerName.value = G.name;
    if (!G.practice) save(G);
  };
  bindFullPurchase();
  $('st-close').onclick = closeSt;
  if ($('st-slots')) $('st-slots').onclick = () => { window.speechSynthesis?.cancel(); stopBind(); saveSettings(); sfx('ui'); game.title('data'); };
  const noads = $('st-noads');
  if (noads) noads.onclick = async () => {
    if (noads.disabled) return;
    noads.disabled = true;
    const ok = await buyNoAds();
    if (ok) noads.remove(); else noads.disabled = false;
  };
  const restore = $('st-restore');
  if (restore) restore.onclick = async () => {
    if (restore.disabled) return;
    const message = $('st-restore-msg');
    restore.disabled = true;
    message.textContent = '購入を確かめています…';
    try {
      const full = await restorePurchases();
      message.textContent = full ? '復元しました' : '復元できる購入はありません';
      const purchase = $('full-purchase');
      if (full && purchase) { purchase.textContent = `${FULL_NAME}は購入済みです`; purchase.disabled = true; }
    } catch (e) { message.textContent = e.message; }
    finally { restore.disabled = false; }
  };
  if (COMMUNITY_URL) $('st-community').onclick = () => window.open(COMMUNITY_URL, '_blank', 'noopener,noreferrer');
  topBack(closeSt);
  document.querySelector('[data-stcat][aria-selected="true"]')?.focus({ preventScroll: true });
}

// ---------------- 物語の幕間 ----------------
// aim：この戦で上がり得る身分の一言（826）。onBack：城下へ戻る（996。Esc でも）
// 読み込みの間に読む、戦の一言の史実と見どころ（織田家編。無い戦は出さない）
const LORE = {
  inou: ['信長の弟・信勝が背いた。柴田と林の千七百に、信長は七百で向かう', '隊長に続いて林勢を押し返し、名塚砦で味方と向き直って柴田勢を押し返す'],
  okehazama: ['今川義元、二万五千で尾張へ。信長は二千で本陣を突く', '雨の中の行軍と、本陣の旗本との斬り合い'],
  moribe: ['義龍の死に乗じ、信長は美濃へ攻め入った', '雨の畦で組をそろえ、味方と槍の列を押す'],
  sunomata: ['木下藤吉郎が、長良川の西に一夜で砦を築いたと伝わる', '柵の内から、寄せる斎藤勢を突き落とす'],
  inabayama: ['三人衆の内応を受け、信長は井口を焼き、翌日鹿垣で城を囲んだ', '八月十五日、龍興は降り、舟で長島へ退いた。信長は井口を岐阜と改めた'],
  mitsukuri: ['上洛の道をふさぐ六角氏の城を、一日で落とした', '夜の山道を登り、木戸を破る'],
  kanegasaki: ['浅井長政が背き、信長は朝倉攻めから退いた', '殿（しんがり）として、追う朝倉勢を食い止める'],
  anegawa: ['織田・徳川と、浅井・朝倉が川を挟んで激突した', '浅瀬を渡っての大乱戦'],
  nodafukushima: ['三好三人衆の砦を囲むうち、本願寺が挙兵した', '十三日夜の銃撃を経て、十四日昼は堤を守る'],
  shiga: ['浅井・朝倉の大軍が、宇佐山城に迫った', '城を守り抜き、援軍を待つ'],
  hieizan: ['浅井・朝倉に味方した比叡山を、信長は焼き討ちにした', '坂を上り、堂塔の間を進む'],
  mikatagahara: ['武田信玄の大軍に、徳川家康が野戦を挑んで敗れた', '崩れる味方の中で生き延びる'],
  tonezaka: ['退く朝倉勢を、織田勢が刀根坂で追い討った', '峠道の追撃戦'],
  odani: ['秀吉は夜中に京極丸へ上り、長政と久政を分断した', '京極丸を守り、北の小丸へ攻め上る'],
  nagashima: ['一向一揆の輪中を、織田勢は幾度も攻めた', '水と砦の間の戦い'],
  shitaragahara: ['馬防柵と鉄砲で、武田の騎馬を迎え撃った', '柵の内から、押し寄せる赤備えを止める'],
  echizen: ['越前の一向一揆を、信長は大軍で平らげた', '木ノ芽峠の砦攻め'],
  iwamura: ['武田に奪われた岩村城を、織田信忠が取り戻した', '水晶山の夜襲を退ける'],
  tennoji: ['本願寺勢に囲まれた天王寺砦を、信長自ら救った', '寡兵で大軍の囲みを破る'],
  saika: ['小雑賀川の高い岸と鉄砲に阻まれた', '川を引き返し、東岸の列を保つ'],
  tedorigawa: ['手取川で、上杉勢が織田勢を追ったと伝わる', '夜の渡河と、背後から来る上杉勢'],
  shigisan: ['松永久秀が背き、信貴山城に籠もった', '山城の曲輪を攻め上る'],
  kizugawa: ['九鬼の大船が、毛利の水軍を木津川口で退けた','引き付けた大将船を大筒で崩す'],
  miki: ['三木城の兵糧攻めのさなか、毛利の後詰めと戦った', '西の道で味方と合流し、兵糧の荷を止める'],
  arioka: ['荒木村重が背き、有岡城に籠もった', '上ろう塚の木戸へ、滝川の先手に続く'],
  iga: ['伊賀の国衆を、織田勢は四方から攻めた', '山の砦と、忍びの待ち伏せ'],
  tottori: ['羽柴秀吉が、鳥取城を兵糧攻めで落とした', '城の出口をふさぎ、打って出る兵を止める'],
  takato: ['武田攻めで、仁科盛信の高遠城だけが最後まで戦った', '東の大手門へ寄せる組を守る'],
  tano: ['武田勝頼は天目山の麓、田野で最期を迎えた', '山道で追い詰める'],
  honnoji: ['明智光秀が背き、信長は本能寺に倒れた', '表門と本堂で上様を守り、二条御所へ退く'],
  okawachi: ['伊勢の北畠氏が、大河内城にこもった', '城を囲み、夜の攻め口で木戸へ寄せる'],
  echizen_ikko: ['府中を追われた一揆が、山林と大滝寺へ逃げ込んだ', '十六日の森と谷筋を狩り、門と堂を破って十七日の朝に奥の院へ進む'],
  // 豊臣編（t01〜t12）・徳川編（k01〜k16）は番号の三字で引く（loreOf）
  t01: ['本能寺の後、羽柴秀吉は中国から駆け戻り、山崎で明智光秀と向き合った。天王山と淀川の間の狭い道が戦場', '円明寺川のほとりで明智勢が押す。空いた右手へ池田恒興らが渡り、横腹を突く'],
  t02: ['柴田勝家と羽柴秀吉が近江で対した。佐久間盛政が大岩山の砦を落とすと、秀吉は大垣から急ぎ戻った', '大岩山の砦を守り、戻る秀吉の軍とともに余呉湖の周りで押し返す'],
  t03: ['織田信雄と徳川家康が、秀吉と尾張で対した。小牧山と楽田に両軍が砦を築き、にらみ合った', '砦と土塁をたどり、長久手で動く別働隊の道を押さえる'],
  t04: ['紀伊の根来寺は、鉄砲を持つ僧兵の寺だった。秀吉は大軍で紀州へ攻め入った', '寺の境内に寄せ、鉄砲の撃ち手を避けて堂を一つずつ落とす'],
  t05: ['秀吉は長宗我部元親を討つため、四国へ兵を渡した。阿波の一宮城はその備えの要', '山の城に寄せ、曲輪を登って本丸の門を目指す'],
  t06: ['島津が豊後へ攻め入り、仙石秀久らの先手が戸次川を渡って戦った。渡った先で島津の伏せ勢に挟まれた', '川を渡る危うさを知り、退き口を守って味方を逃がす'],
  t07: ['秀吉の九州攻めの初め。豊前の岩石城は、険しい岩山にこもる秋月方の城', '山道を登る組を守り、石を落とす守りを抜けて城門に届く'],
  t08: ['島津は日向の高城を救おうとして、根白坂の豊臣方の陣に夜討ちをかけた', '空堀と柵の陣に籠もって、寄せる島津勢を受け止める'],
  t09: ['小田原攻めの初め。伊豆の山中城は、北条の箱根越えの守りの要だった', '空堀の畝を渡り、障子堀の中で道に迷わず本丸へ進む'],
  t10: ['石田三成が、忍城を水攻めにした。沼に囲まれた城は、堤を築かれても落ちなかった', '沼の浮島の道をたどり、水に浮いた城へ寄せる'],
  t11: ['北条氏照の八王子城を、前田・上杉の軍が攻めた。城主は小田原にいて、城に残る兵は少なかった', '大手の谷から曳橋を渡り、尾根の曲輪を一つずつ落として本丸へ登る。搦手は上杉勢が衝く'],
  t12: ['秀吉は二十万を超える軍で小田原城を囲んだ。石垣山に一夜で城を見せたと伝わる', '長い囲みの中で、城の出口を抑える組を果たす'],
  k01: ['関ヶ原の前、鳥居元忠が千八百で伏見城にこもり、宇喜多秀家らの寄せ手四万に囲まれた', '城門と櫓を守り、一日でも長く敵を足止めする'],
  k02: ['家康に従う東軍が、木曽川の河田・米野で西軍と対した', '浅瀬を渡り、川向こうの敵を押す'],
  k03: ['織田秀信の岐阜城を、東軍の福島正則・池田輝政が攻めた', '山の城の道を登り、大手と搦手から城を押さえる'],
  k04: ['関ヶ原の前日、杭瀬川で島左近らが東軍の中村・有馬の隊を誘い出した', '刈田の兵を追って川を渡り、伏兵を食い止め、味方を連れて有馬の陣へ退く'],
  k05: ['徳川秀忠の三万八千が、真田昌幸の上田城を攻めたが、足止めされて関ヶ原に遅れた', '城下で挑む敵に乗らず、川と柵を使って受ける'],
  k06: ['天下分け目の戦。霧の中、東軍と西軍が関ヶ原で向き合った。小早川秀秋の動きが決め手になった', '両軍の陣の間に立ち、笹尾山と松尾山を見て動く'],
  k07: ['関ヶ原の後、石田三成の居城・佐和山城を東軍が囲んだ', '山の城に寄せ、曲輪を落として本丸の天守まで攻め上る'],
  k08: ['大坂冬の陣。木津川口で、蜂須賀至鎮らが豊臣方の砦を攻めた', '水際の砦に寄せ、舟と柵を押さえる'],
  k09: ['冬の陣。大坂城の北東、今福で佐竹義宣・上杉景勝の隊が豊臣方と戦った', '堤の道と柵をたどって前へ進む'],
  k10: ['冬の陣。鴫野の堤の三重の柵を上杉景勝の軍が破り、城から来た大野治長らの大軍に押し戻された', '堤の一本道で柵を破り、水原の鉄砲と槍で大軍を押し返す'],
  k11: ['冬の陣。真田信繁（幸村）が大坂城の南に出丸「真田丸」を築き、攻め寄せる前田・井伊らを撃ち返した', '堀と柵の前で、撃ち返す真田丸に近づく'],
  k12: ['夏の陣の初め。和泉の樫井で、浅野長晟の軍と豊臣方の先手が戦った', '街道と川の間で、突出する敵先手を受ける'],
  k13: ['夏の陣。後藤又兵衛らが道明寺で、伊達政宗らの東軍と戦った', '霧の中、小松山の高みを取り、道の出口を守る'],
  k14: ['夏の陣。八尾では藤堂高虎、若江では井伊直孝の軍が、長宗我部盛親・木村重成の隊と戦った', '堤と田の道で、横から来る敵を受ける'],
  k15: ['夏の陣の最後の戦い。真田信繁が家康の本陣へ突き進んだ。大坂城は火に包まれた', '天王寺口から家康の本陣まで、敵の厚い陣を突き抜ける'],
  k16: ['関ヶ原にも、大坂にも伝わらなかった、もう一つの戦', 'ここまでの戦いで学んだことを使って、最後の局面を乗り切る'],
};
// 支度の間は、その戦の絵を後ろでゆっくり流す（字は無し。kaito 10/23 稲生 37）。
//   戦ごとの写真（assets/slides/<id>-N.jpg）が無い戦は、その戦を3Dで撮った絵（assets/story/<id>.webp）を出す。四秒ごとに入れ替え、動きを減らす設定では切り替えだけ。
// 11/19 審査の見回り：稲生の写真（inou-1・inou-2.jpg）は出所とライセンスが確かめられないので外した（docs/CREDITS.md）。確かな写真が入るまで空にしておく。
const SLIDES = {};
function loadingSlides(bt) {
  const box = document.createElement('div');
  box.id = 'ld-slides'; box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:var(--sumi)';
  const slides = SLIDES[bt?.id] || [], urls = [];
  for (const k of slides) urls.push(Promise.resolve(new URL(`../assets/slides/${bt.id}-${k}.jpg`, import.meta.url).href));   // 公開の Web は版の下に絵がある
  // 12/22 遊んだ人の声 P3・P28（待つ間に戦場の紹介を・マリオカートのように）：流す絵の無い戦は、その戦の札の絵（3D で撮った戦場）と話の絵を、
  //   ゆっくり寄って横へ流れる動きで敷く。ほかの戦の絵は混ぜない（11/3 AP 1）。?ld1222=0 で前の墨の地
  const LD1222 = typeof location === 'undefined' || !/[?&]ld1222=0/.test(location.search);
  if (LD1222 && !urls.length && bt?.id) for (const d of ['thumbs', 'story']) urls.push(Promise.resolve(new URL(`../assets/${d}/${String(bt.id).replace(/_shisha$/, '')}.webp`, import.meta.url).href));
  // 11/8 critic60（BR・五4・山崎）：絵の無い戦は、ぼやけた兵の塊の3Dの絵を裏に敷かない（支度の絵は要らない）。墨の地のまま
  void illustKey;   // その戦を3Dで撮った一枚だけ（ほかの戦の絵を混ぜない。kaito 11/3 AP 1）
  const imgs = [0, 1].map(() => {
    const im = document.createElement('img'); im.alt = ''; im.decoding = 'async';
    im.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:${RM() ? 'none' : 'opacity 1.2s ease'}`;
    if (LD1222 && !RM()) im.animate?.([{ transform: 'scale(1.02) translate(-1.5%, 0)' }, { transform: 'scale(1.14) translate(1.5%, -1%)' }], { duration: 16000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    box.appendChild(im); return im;
  });
  const shade = document.createElement('div');
  shade.style.cssText = 'position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(var(--iro-sumi-c,20,18,15),.78) 0%,rgba(var(--iro-sumi-c,20,18,15),.6) 55%,rgba(var(--iro-sumi-c,20,18,15),.35) 100%)';
  box.appendChild(shade);
  let i = 0, front = 0, gone = false;
  const show = () => {
    if (gone || !urls.length) return;
    const im = imgs[front ^ 1], old = imgs[front];
    urls[i % urls.length].then((u) => {
      if (gone) return;
      im.onload = () => { if (gone) return; im.style.opacity = '1'; old.style.opacity = '0'; front ^= 1; };
      im.src = u;
    }).catch(() => {});
    i++;
  };
  show();
  const timer = setInterval(show, 4000);
  const root = $('loading');
  root.prepend(box);
  const inner = root.querySelector(':scope > div:not(#ld-slides)');
  if (inner) { inner.style.position = 'relative'; inner.style.zIndex = '1'; }
  return () => { gone = true; clearInterval(timer); box.remove(); };
}
// 読む札を開いた時だけ待つ。支度が先に済んでも、読み終えるまで勝手に閉じない。
let PORTRAIT_MOD = null;
// 試しの戦（保存しない戦）の出陣の札と結果の札に出す一行
const TRIAL_NOTE = '試しの戦：褒美と戦功は増えません';
const trialNoteHtml = () => !ATO ? '' : `<p class="st-trial" style="margin:6px auto;text-align:center;font-size:max(15px, calc(15px * var(--text-scale, 1)));line-height:1.5;color:var(--washi)">${bun(TRIAL_NOTE)}</p>`;
export function loadingStory(bt, story, tips, G, slidesOnly = false, trial = false) {
  const stopSlides = loadingSlides(bt);
  // 初陣も戦の絵を流し、年・場所・両軍は待つ間に読めるようにする。
  if (slidesOnly) {
    const context = document.createElement('div');
    context.id = 'ld-context';
    context.style.cssText = 'max-width:36em;margin:8px auto;font-size:15px;line-height:1.5;color:var(--washi)';
    // 戦の名は上の大きな字に、年と場所は下の一行（#tip）に出る。ここは両軍だけ（k365-cloud-48：同じ事を三度並べない）
    const tipSaid = !!$('tip').textContent.trim();
    context.innerHTML = bt.id === 'inou' ? '' : tipSaid ? (story.sides ? esc(story.sides) : '') : `<b>${esc(story.title)}　${esc(story.year)}</b>${story.sides ? `<br>${esc(story.sides)}` : ''}`;
    if (trial) context.insertAdjacentHTML('beforeend', trialNoteHtml());
    $('tip').before(context);
    return { wait: () => Promise.resolve(), dispose() { stopSlides(); context.remove(); } };
  }
  const L = loreOf(bt.id), el = document.createElement('section');
  let release = null, disposed = false, reading = false, finishing = false;
  el.id = 'ld-story';
  // K475（kaito 11/20 夕：物語の画面が字だけ）：札を金の縁と墨の下地で囲み、頭に戦の合戦図の絵を一枚（k365-cloud-48）
  el.style.cssText = 'max-width:36em;margin:8px auto;color:var(--washi);text-align:left;padding:10px 12px;border:1px solid rgba(var(--iro-kin-c,214,176,92),.7);border-radius:6px;background:linear-gradient(180deg,var(--iro-sumi-2,#1e1810),var(--iro-sumi-0,#0c0a08));box-shadow:0 0 0 3px rgba(var(--iro-sumi-0-c,12,10,8),.9),0 0 0 4px rgba(var(--iro-kin-c,214,176,92),.35),0 8px 24px rgba(0,0,0,.5)';
  const talks = scenarioKey() === 'oda' ? battleTalk(G, bt) : [];
  // 「史実：」「見どころ：」の説明は並べない（話だけ。11/8 critic60 八王子・五1・五4）
  // k365-cloud-44（K365 初めての三戦）：最初の三戦は話の一段目だけ。史料の注（二段目）と、任務の札と同じ事を言う心得は出さない（森部で約四百字→約百七十字）
  //   11/18 司令塔：4〜6戦目（墨俣・稲葉山・箕作）も同じく一段目と会話だけ（箕作の二段目は史料の注・墨俣の二段目は任務の札と同じ事）
  const firstThree = ['inou', 'okehazama', 'moribe', 'sunomata', 'inabayama', 'mitsukuri'].includes(bt.id);
  //   7戦目から：任務の話の段は残し、史料の注の段（公記・説・伝承・遊びの補い）だけを外す（13戦。話そのものは減らさない）
  const META_NOTE = /遊びの補い|公記|説がある|と記す|伝える|伝承|推定/;
  const paragraphs = firstThree ? (story.text || []).slice(0, 1) : (story.text || []).filter((p, i) => i === 0 || !META_NOTE.test(p));
  // K465（kaito 11/20：読み込みの札で何をすればいいか分からない・進みも無く下半分が空）：札の上に支度の進み（#loading の --ld-progress）を伸びる棒で出す
  el.innerHTML = `${illustHtml(illustKey(bt.id, story.title || bt.name), 'band')}<div class="ld-story-bar" aria-hidden="true"><b></b></div><span class="ld-story-sec" aria-hidden="true"></span><button type="button" class="btn" data-read-open aria-expanded="false" aria-controls="ld-story-body" style="width:100%;min-height:48px;font-size:16px">戦いの前の話を読む</button><div id="ld-story-body" hidden><div style="max-height:45dvh;overflow-y:auto;overscroll-behavior:contain;padding:8px" tabindex="0" aria-label="戦の背景と心得"><b>${esc(story.year)}${String(story.year || '').includes(story.title) ? '' : `　${esc(story.title)}`}</b>${paragraphs.map((t) => `<p style="font-size:max(15px,calc(16px * var(--text-scale,1)));line-height:1.6;color:var(--washi);text-align:left;margin:8px 0;padding:0">${esc(t)}</p>`).join('')}${firstThree || ['t10_oshi', 'kizugawa'].includes(bt.id) ? '' : `<p style="font-size:16px;line-height:1.6;color:var(--washi);text-align:left;margin:8px 0;padding:0;max-width:none">心得：${esc(tips)}</p>`}${talks.map((t) => `<p style="font-size:16px;line-height:1.6;color:var(--washi);text-align:left;margin:8px 0;padding:0;max-width:none">${esc(t.place)}<br>${t.lines.map(([who, line]) => `${esc(who)}「${esc(line)}」`).join('<br>')}</p>`).join('')}</div></div>`;
  if (trial) el.insertAdjacentHTML('afterbegin', trialNoteHtml());
  // K475（kaito 11/20 夕「物語の画面が字だけ・読んでいたら急に戦」・cloud-27 の案 docs/flow_compare_1120.md）：話を字の塊で出さず、
  //   その戦の一枚絵の下で一行ずつ出す（話し手の名と、撮ってあれば顔）。押すと次の行。最後の行まで読んで支度が済んだら『出陣する』（k365-cloud-48）
  const nvLines = [];
  if (!PORTRAIT_MOD) import('./busho_portrait.js').then((m) => { PORTRAIT_MOD = m; }).catch(() => {});   // 顔は撮ってある人だけ（起動を重くしないよう後から読む）
  // 12/12 F15（K516×K728・司令塔の許し）：英語の時は、話の段落を一文ずつに割る前に段落のまま訳す（英語の表 i18n_en_story_cards.js は段落で持つので、
  //   先に『。』で割ると一文ずつの字が表に無く日本語のまま出ていた・織田編 約 30 戦）。訳せた段落は英文の終わり（. ! ?）で割る。日本語の道は前と一字も同じ。
  for (const t of paragraphs) {
    const en = isEn() ? tr(String(t)) : null;
    if (en && en !== String(t) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(en)) { for (const x of en.split(/(?<=[.!?])\s+/)) if (x.trim()) nvLines.push({ who: '', x: x.trim() }); continue; }
    for (const x of String(t).split(/(?<=。)/)) if (x.trim()) nvLines.push({ who: '', x: x.trim() });
  }
  if (!(firstThree || ['t10_oshi', 'kizugawa'].includes(bt.id)) && tips) nvLines.push({ who: '心得', x: String(tips) });
  for (const sc of talks) for (const [who, line] of sc.lines) nvLines.push({ who, x: `「${line}」` });
  let nvI = 0, nvRead = nvLines.length <= 1;
  // 『出陣する』は一つだけ作る。最後の行まで読んだら支度の前でも出し（押せるのは支度の後）、札が1枚だけの戦（忍城）でも釦の無い札にしない（cloud-14 の K475 の札）
  const makeGo = () => {
    let go = el.querySelector('[data-go]');
    if (go) return go;
    go = document.createElement('button');
    go.type = 'button'; go.className = 'btn primary'; go.dataset.go = '';
    go.style.cssText = 'width:100%;min-height:48px;font-size:17px;flex:none';
    go.textContent = '出陣する';
    go.addEventListener('pointerdown', (e) => { if (e.button) return; auto = false; if (release) { const f = release; release = null; f(); } });
    go.onclick = () => { auto = false; if (release) { const f = release; release = null; f(); } };
    go.disabled = !el.classList.contains('ready');
    el.appendChild(go);
    return go;
  };
  // K1298：待つ間、帯の絵をゆっくり流し（空から撮ったように）、隅に場所の小さな地図。?k1298=0 で前
  if (!/[?&]k1298=0/.test(location.search)) {
    if (!document.getElementById('k1298-css')) document.head.insertAdjacentHTML('beforeend', `<style id="k1298-css">#ld-story figure.ill{position:relative;overflow:hidden}#ld-story figure.ill img{animation:k1298d 16s ease-in-out infinite alternate;transform-origin:50% 50%}@keyframes k1298d{from{transform:scale(1.04) translateX(-2.5%)}to{transform:scale(1.16) translateX(2.5%)}}body.rm #ld-story figure.ill img{animation:none}#ld-story .k1298-map{position:absolute;right:6px;bottom:6px;width:92px;height:92px;border:2px solid var(--iro-kin-2,#e8c77a);border-radius:4px;box-shadow:0 2px 8px #000c;z-index:2}#ld-story .k1298-pl{position:absolute;right:104px;bottom:8px;z-index:2;font-size:13px;color:var(--iro-washi-0,#fff);text-shadow:0 1px 3px #000,0 0 6px #000;max-width:55%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}</style>`);
    const fig = el.querySelector('figure.ill');
    if (fig) import('./k1274_map.js').then((m) => {
      if (!fig.isConnected) return;
      const cv = document.createElement('canvas'); cv.width = 184; cv.height = 184; cv.className = 'k1298-map'; cv.setAttribute('aria-hidden', 'true');
      if (!m.drawPlace(cv, bt)) return;
      fig.append(cv);
      if (bt.place) { const t = document.createElement('span'); t.className = 'k1298-pl'; t.textContent = String(bt.place); fig.append(t); }
    }).catch(() => {});
  }
  const nvBox = el.querySelector('#ld-story-body > div');
  const nvSkip = addSkip(el.querySelector('#ld-story-body'), () => { auto = false; toggle(false); });   // K1686：戦の前の話を飛ばす（支度が済み次第出陣）
  if (nvBox && nvLines.length) {
    // 見出しの年は西暦の『1582年』一つの書き方にそろえる（和暦と日付つきの戦と年だけの戦が混じっていた。cloud-14 の K475 の札）
    const yr = (/（(\d{4})）/.exec(String(story.year || '')) || [])[1];
    const yrs = String(story.year || ''), inYr = yrs.includes(story.title), place = inYr ? yrs.split(/[　 ]+/).slice(1).join('　') : story.title;
    const head = `<b>${yr ? `${yr}年${place ? `　${esc(place)}` : ''}` : `${esc(yrs)}${inYr ? '' : `　${esc(story.title)}`}`}</b>`;
    nvBox.innerHTML = `${head}<div class="ld-nv" role="button" tabindex="0" aria-label="押すと次の行" style="display:flex;gap:10px;align-items:flex-start;margin-top:8px;min-height:96px;cursor:pointer"><img class="ld-nv-pt" alt="" hidden style="width:56px;height:70px;object-fit:cover;object-position:50% 20%;border:1px solid var(--iro-sumi-5,#6a5a3a);background:var(--iro-sumi-3,#2a241c);flex:none"><div style="flex:1;min-width:0"><div class="ld-nv-who" style="color:var(--iro-kin-2,#e6c879);font-size:14px;letter-spacing:.08em;min-height:18px"></div><p class="ld-nv-tx" aria-live="polite" style="font-size:max(16px,calc(17px * var(--text-scale,1)));line-height:1.7;color:var(--washi);margin:4px 0 0;text-align:left;max-width:none;text-indent:0"></p></div></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><span class="ld-nv-n" style="font-size:12px;color:var(--iro-washi-3,#b9b09c)"></span><button type="button" class="btn" data-nv-next style="min-height:44px;padding:0 18px">次へ ▼</button></div>`;
    const who = nvBox.querySelector('.ld-nv-who'), tx = nvBox.querySelector('.ld-nv-tx'), pt = nvBox.querySelector('.ld-nv-pt'), nb = nvBox.querySelector('[data-nv-next]'), nn = nvBox.querySelector('.ld-nv-n');
    const showLine = () => {
      const L = nvLines[nvI];
      who.textContent = L.who; tx.textContent = L.x; nn.textContent = `${nvI + 1}／${nvLines.length}`;
      // K1279（kaito 12/21「物語説明の時に出てくる人が怖い」）：3D で撮った顔は出さず、名だけ。?k1279=0 で前
      const K1279 = !/[?&]k1279=0/.test(location.search);
      const face = !K1279 && L.who && L.who !== '心得' && PORTRAIT_MOD ? PORTRAIT_MOD.portraitCached(L.who) : null;
      pt.hidden = !face; if (face) pt.src = face;
      // 撮ってない人は、戦の前の会話（battle_talk.js）と同じく 3D で一枚撮って、撮れたら出す（撮れない人は名だけ）
      if (!K1279 && !face && L.who && L.who !== '心得' && PORTRAIT_MOD) { const at = nvI; PORTRAIT_MOD.portrait(L.who).then((url) => { if (url && at === nvI && pt.isConnected) { pt.src = url; pt.hidden = false; } }).catch(() => {}); }
      const last = nvI >= nvLines.length - 1;
      nb.hidden = last;
      if (last && nvSkip) nvSkip.hidden = true;   // K1686：最後の行は『出陣する』だけ
      if (last) { nvRead = true; nn.hidden = true; const go = makeGo(); go.hidden = false; /* 最後の行は数（6／6）を出さず『出陣する』だけ（844×390 で数が釦の上で半分切れた） */ if (!go.disabled) go.focus({ preventScroll: true }); }
      // K679（kaito 11/25「次6回おさせないといけないのは良くない」）：読み終わる頃に次の行へ勝手に進む。押せば早送り
      clearTimeout(nvAuto);
      if (!last) nvAuto = setTimeout(() => { if (nvBox.isConnected) nvNext(); }, Math.min(6500, 1800 + String(L.x || '').length * 120));
    };
    let nvAuto = 0;
    const nvNext = () => { if (nvI < nvLines.length - 1) { nvI++; showLine(); } };
    nb.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); nvNext(); });
    nvBox.querySelector('.ld-nv').addEventListener('pointerdown', (e) => { if (e.button) return; nvNext(); });
    nvBox.querySelector('.ld-nv').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nvNext(); } });
    showLine();
  }
  const toggle = (on) => {
    if (disposed || finishing && !reading) return;
    reading = on;
    el.classList.toggle('reading', on);
    el.querySelector('#ld-story-body').hidden = !on;
    const button = el.querySelector('[data-read-open]');
    button.setAttribute('aria-expanded', String(on));
    button.textContent = on ? '戦いの前の話を閉じる' : '戦いの前の話を読む';
    button.hidden = on && auto;   // K388：自動で開いた話に「閉じる」は出さない（進むのは「出陣」だけ）
    if (!on && finishing) button.disabled = true;
    if (!on && release) { const f = release; release = null; f(); }
    (on ? el.querySelector('[tabindex]') : button).focus({ preventScroll: true });
  };
  // 押した時に開く（離すのを待たない）。携帯の二度押し待ちもしない（kaito BU「戦いの前の話を読むの反応が鈍い」）
  const readButton = el.querySelector('[data-read-open]');
  let pressedAt = -1;
  readButton.style.touchAction = 'manipulation';
  // K357①（kaito 11/17「戦の前の話は開くを押さなくても自動で出す。ボタンのクリックは要らない」）：話は始めから開いて出す。
  //   押さずに読んでいる間は支度が済んでも話を読む間（話の字数に合わせて最大十二秒）だけ待ち、それ以上は止めない。押して閉じれば今までどおり
  let auto = paragraphs.length > 0 || talks.length > 0, autoAt = performance.now();
  readButton.addEventListener('pointerdown', (e) => { if (e.button) return; auto = false; pressedAt = performance.now(); toggle(!reading); });
  readButton.onclick = () => { if (performance.now() - pressedAt < 1500) return; auto = false; toggle(!reading); };
  // 閉じる釦は上の一つだけ（kaito 10/23 稲生 38）。
  $('tip').before(el);
  // 札の頭に年と場所が出るので、下の一行（#tip）に同じ見出しを二重に出さない（cloud-14 の K475 の札・関ヶ原）
  const tipEl = $('tip'), tipVis = tipEl.style.visibility; tipEl.style.visibility = 'hidden';
  mountIllust(el);
  if (auto) toggle(true);
  return {
    wait() {
      // 待つかどうかを決めた後の押下で、一瞬だけ話を開いて消さない。
      finishing = true;
      if (!reading) readButton.disabled = true;
      if (disposed || !reading) return Promise.resolve();
      // K465：支度が済んだら、札の中にすぐ『出陣する』を出す（読み終えた人はこれで進む。K388：話の後は出陣だけ）
      el.classList.add('ready');
      { const go = makeGo(); go.disabled = false; go.hidden = !nvRead; if (!go.hidden) go.focus({ preventScroll: true }); }
      // K388・K475（kaito 11/20「読んでいたら急に戦が始まる」）：支度の後に読む間だけ待って勝手に始めるのをやめ、話の後は札の中の『出陣する』を押して始める
      void autoAt;
      if (window.__autoDepart || /[?&](bot|norender)/.test(location.search)) return Promise.resolve();   // 道具（bot・写真・見張り）は押さずに進める
      return new Promise((resolve) => { release = resolve; });
    },
    dispose() { disposed = true; stopSlides(); el.remove(); tipEl.style.visibility = tipVis; if (release) { release(); release = null; } },
  };
}

// K1512（kaito 12/25「出陣前のこの画面真っ暗なの直して」・写真 docs/kaito_refs_all/k1512_shutsujin_kurai_1225.webp）：
//   出陣の下知の画面の後ろに、その戦の城か陣の絵（K1485・無ければ話の場面の写真）を敷く。字の乗る中ほどは濃く、端は薄く墨をかける
//   （絵が真っ白でも washi-dim の字が 4.5:1 を割らない濃さ）。上の帯は出さない。絵の無い戦・読めない時は今の地のまま。?try=1 の裏・?k1512=0 で前
const K1512_SUMI = 'linear-gradient(90deg, rgba(20,18,15,.55) 0, rgba(20,18,15,.82) calc(50% - 350px), rgba(20,18,15,.82) calc(50% + 350px), rgba(20,18,15,.55) 100%)';
async function shutsujinBg(st, key, id) {
  // 12/28：戦ごとの絵（合戦図・城・その戦の場面）と両軍の将（shutsujin_bg.js）。?k1228bg=0 で前
  const url = SBG && id ? await loadFirst(sbgPics(id, storyShot(key))) : storyShot(key), img = new Image();
  if (!url) return;
  img.onload = () => {
    const box = st.querySelector('.story.departure');
    if (!box || !box.isConnected) return;
    const bg = document.createElement('div');
    bg.className = 'k1512-bg';
    bg.setAttribute('aria-hidden', 'true');
    // #screen は固定の箱なので、z-index:-1 は地の色の上・字の下になる。送っても動かない
    bg.style.cssText = `position:fixed;inset:0;z-index:-1;pointer-events:none;background:${K1512_SUMI},url("${url}") center/cover no-repeat`;
    if (SBG && BYOBU[id]) bg.style.background = `${K1512_SUMI.replaceAll('.55', '.2')},url("${url}") center 30%/cover no-repeat`;   // 合戦図は両端をはっきり見せる
    box.prepend(bg);
    if (SBG && id) sbgFaces(id).then((f) => bg.isConnected && bg.append(...sbgFaceEls(f))).catch(() => {});
    const back = st.querySelector(':scope > .topback');
    if (back) back.style.backgroundColor = 'rgba(20,18,15,.82)';
  };
  img.src = url;
}

// 12/28 あいみ「スクロールしなくても見れるようにして」：話も下知の書状も開いたまま幅 30em の一列に積んでいたので、下が隠れた。
//   横長の画面は左に話・右に書状の二列。それでも入らない時だけ、字と間を同じ割で詰める（最小 12px）。文は削らない。?k1228fit=0 で前
const FIT1228 = !(typeof location !== 'undefined' && /[?&]k1228fit=0(&|$)/.test(location.search));
function fitDeparture(st, box) {
  const body = box.querySelector('.st-body'), monjo = body && body.querySelector('.monjo'), story = body && body.querySelector('.st-mission, .st-more');
  if (!body || !story) return;
  const cols = document.createElement('div'), L = document.createElement('div'), R = document.createElement('div');
  cols.className = 'fit-cols'; L.className = 'fit-l'; R.className = 'fit-r';
  story.before(cols);
  while (cols.nextSibling) L.append(cols.nextSibling);
  if (monjo) { const after = []; for (let n = monjo.nextSibling; n; n = n.nextSibling) after.push(n); R.append(monjo, ...after); }
  cols.append(L); if (R.childNodes.length) cols.append(R);
  const head = document.createElement('div'); head.className = 'fit-h';
  while (body.firstChild !== cols) head.append(body.firstChild);
  cols.before(head);
  box.classList.add('fit1228');
  const fit = () => {
    if (!body.isConnected) { removeEventListener('resize', fit); return; }
    box.classList.toggle('two', innerWidth >= 720 && innerWidth > innerHeight && R.childNodes.length > 0);
    const over = (k) => { box.style.setProperty('--fit', k); return body.scrollHeight > body.clientHeight + 1; };
    // 話の長い戦は左を広げて段の高さを揃え、字を一番大きく出せる割を選ぶ。小さい携帯でそれでも入らない時は、書状の決まり文句の二行だけ外す
    let best = 0, ratio = 1;
    for (const tight of [false, true]) {
      box.classList.toggle('tight', tight);
      for (const r of box.classList.contains('two') ? [1, 1.25, 1.55, 1.9, 2.4, 0.8] : [1]) {
        box.style.setProperty('--fl', `${r}fr`);
        if (!over(1)) { best = 1; ratio = r; break; }
        let lo = 0.4, hi = 1;
        if (over(lo)) continue;
        for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (over(m)) hi = m; else lo = m; }
        if (lo > best + 0.02) { best = lo; ratio = r; }
      }
      if (best) break;
    }
    box.style.setProperty('--fl', `${ratio}fr`); over(best || 0.4);
  };
  fit(); addEventListener('resize', fit);
  document.fonts?.ready?.then(fit);
  for (const d of body.querySelectorAll('details')) d.addEventListener('toggle', fit);
}

export function storyCard({ year, title, text, button = '次の場面へ進む', tips, aim, onBack, battleId, compact = false, boss, trial = false }, onNext) {
  compact = true;
  let done = false;
  const go = () => { if (done) return; done = true; sfx('ui'); onNext(); };
  const back = () => { if (done || !onBack) return; done = true; sfx('ui'); onBack(); };
  // 523：どこで・どの身分で戦うのかを添える（戦の名から場所を引く。G はゲームから借りる）
  const bt = BATTLES.find((b) => battleId ? b.id === battleId : b.name.startsWith(title) || title.startsWith(b.name));
  const G = window.__game && window.__game.G;
  const talks = scenarioKey() === 'oda' ? battleTalk(G, bt || BATTLES[G?.battle]) : [];
  // 戦ごとの合戦図屏風の一枚（城の戦で専用の絵がなければ城攻めの絵）
  const ik = shiroKey(bt && bt.id) || illustKey(bt && bt.id, title);   // K1485 その戦の城の絵を先に
  // K1512：後ろに敷く時は上の帯を出さない（同じ絵が二重に見え、携帯で下知の書状が下へ隠れた）
  const bgKey = bt && globalThis.__k71off && !globalThis.__k71off('k1512') ? (SHIRO.has(bt.id) ? `shiro:${bt.id}` : ik !== 'okawachi' && ik) : null;
  const band = bgKey ? null : ik;
  const who = G && G.lord ? `${esc(G.name)}　<b>${esc(G.lordTitle || '当主')}</b>・旗本 百人と、味方の全部の隊を率いる` : G && G.name ? `${esc(G.name)}　<b>${esc(rankLabel(G))}</b>${compact ? '' : RANKS[G.rank].squad ? `・組 ${SAIDAI}${kumiNin(G)}人を預かる` : bt && bt.id === 'moribe' ? '・組頭の見習い（五人を預かる）' : '・組はまだ無い'}` : '';
  // 背の低い画面（スマホ横）：本文は初めの一段だけ、続きは「もっと読む」に畳む。心得は一行、身分の行は小さく（一画面に収める）
  const short = innerHeight < 520;
  // 初めての戦の前は、操作の言い添えを出さない（操作は戦の中で一つずつ、やって覚える）
  const first = S.hints && !hintSeen('c_move');
  // 淀の野は主人公自身の旗で戦う。心得の原文にも存在しない上役を出さない。
  const ownCommand = G && G.lord || bt?.id === 'k16_secret';
  const order = tips ? monjoHtml({
    title: ownCommand ? '出陣の覚え' : '出陣の下知',
    body: ownCommand ? '諸勢を率い、この戦の務めを果たすべきこと。' : '出陣の儀、上役の下知に従い、この戦の務めを果たすべきこと。',
    plain: tips,
    date: `戦の時期：${String(year || '不明').replace(/（\d+）/g, '')}`,
    sender: ownCommand ? `${G?.name || '当主'}の覚え` : `${boss || bt && bt.boss || '上役'}より`,
    recipient: ownCommand ? '諸将・旗本中' : `${G && G.name || '足軽衆'}殿`,
  }) : '';
  // 背の低い画面では、進む釦を心得の札より上に置く（下へ送らずに押せるように）
  const ROW = `<div class="row st-actions" style="justify-content:center"><button class="btn primary launch" id="b-next" title="話を読み終え、戦の支度へ進む。">${esc(button === '出陣' ? '支度をして出陣する' : button)}</button></div>`;
  // 織田家編は画面の高さによらず要点をすぐ見せ、背景・心得・昇進の話は一つに畳む。
  const more = (compact || short ? text : text.slice(1)).map((t) => `<p>${esc(t)}</p>`).join('');
  const fold = compact || short;
  // 11/8 小牧 十三1：「上役の下知を待ち、列を離れるな」は何もしなくても果たせる目的だった。小牧は場所と行いを書く
  const mission = bt?.id === 't03_komaki' ? '楽田の本陣から二重堀の砦へ下り、柵越しの小競り合いを守る。軍議の後、夜に池田・森の中入りの列と三河へ出る。' : bt?.id === 't06_hetsugi' ? '戸次川を渡り、伊集院の先手を追う。島津の包囲を受けたら、浅瀬から退いて鏡城の陣へ生きて戻る。' : bt?.id === 't07_ganjaku' ? '蒲生・前田勢五千で秋月勢三千の岩石城を攻める。大手の坂を登り、打って出た敵を坂で退ける。二の丸の門を抜け、二の丸の曲輪の城兵を討ち払って、本丸の熊井越中守を討つ。門が閉まれば掛矢で破る。' : bt?.id === 'shigisan' ? '大手の木戸を掛矢で打つ。打って出た城兵を土橋で迎え撃ち、退く敵に続いて門の内へ入る。' : bt?.id === 'honnoji' && !G?.lord ? '表門と本堂で上様を守る。退く下知に従って御殿から二条御所へ向かい、京の使者に知らせを届ける。' : tips || (text || []).find((line) => line.startsWith('任務：')) || LORE[bt?.id]?.[1] || '';
  // k365-cloud-48：札の目的は二行ほどまで（志賀は三行・百字近くあった）。文の切れ目で六十字までを出し、先の段は戦の中の右上の一行が言う
  const missionShort = (() => { const parts = String(mission).split(/(?<=。)/).filter(Boolean); let out = ''; for (const x of parts) { if (out && (out + x).length > 60) break; out += x; } return out || mission; })();
  const missionHtml = mission ? `<p class="st-mission" style="font-size:max(15px, calc(16px * var(--text-scale, 1)));line-height:1.7"><b>この戦の目的：</b>${esc(missionShort)}</p>` : '';
  const detail = more + (compact ? `${order}${aim ? `<p>${esc(aim)}</p>` : ''}` : '');
  const body = fold ? `${detail ? `<details class="st-more"${K1396S() ? ' open' : ''} style="margin:8px auto;max-width:30em"><summary style="${K1396S() ? 'display:none;' : ''}min-height:44px;box-sizing:border-box;padding:10px 8px;cursor:pointer;text-align:center;color:var(--washi);font-size:max(15px, calc(15px * var(--text-scale, 1)));border:1px solid var(--line)">戦の背景と心得を読む</summary>${detail}</details>` : ''}` : text.map((t, i) => `<p style="animation-delay:${0.3 + i * 0.9}s">${esc(t)}</p>`).join('');
  const st = show(`<div class="story departure ${compact || RM() ? 'fast' : ''} ${band ? 'has-ill' : ''} ${short ? 'short' : ''}"><div class="st-body">
    ${illustHtml(band)}
    <div class="year">${esc(year)}${(!compact || /^\d{4}年?$/.test(String(year).trim())) && bt && bt.place && !String(year).includes(bt.place.slice(0, 2)) ? `　・　${esc(bt.place)}` : ''}</div>
    <h2>${esc(title)}</h2>
    ${who ? `<div class="st-who">${who}</div>` : ''}${trial ? trialNoteHtml() : ''}
    ${aim && !compact ? `<div class="st-who" style="margin-top:-18px"><b>${esc(aim)}</b></div>` : ''}
    ${missionHtml}${body}
    ${S.hints && !first ? `<details class="st-more"><summary>戦い方を見る</summary><p style="font-size:max(15px, calc(15px * var(--text-scale, 1)));line-height:1.6">自分の組か、近くの味方の列と肩を並べる。囲まれる前に、来た道から味方の後ろへ退く。矢玉は物陰で避ける。</p></details>` : ''}
    ${talks.length ? `<details class="st-more" style="margin:8px auto;width:100%;max-width:30em;min-width:0;box-sizing:border-box"><summary style="min-height:44px;box-sizing:border-box;padding:10px 8px;cursor:pointer;text-align:center;white-space:normal;overflow-wrap:anywhere;color:var(--washi);font-size:max(15px, calc(15px * var(--text-scale, 1)));border:1px solid var(--line)">組の者との会話を読む</summary>${battleTalkHtml(talks)}</details>` : ''}
    ${compact ? '' : order}
    ${''/* 鍵の案内（Enter・Esc の英字）は出さない（五1・11/6 共通の係）*/}
    ${compact || RM() ? '' : '<div class="st-skip">画面を押すと、残りの文をすぐ出します</div>'}
  </div>${ROW}</div>`, false, (e) => { if (e.target.closest?.('details')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } else if (e.key === 'Escape' && onBack) { e.preventDefault(); back(); } });
  // 左上の戻る：城下から来た時は城下へ、始めの戦ならタイトルへ
  topBack(onBack ? back : () => { if (done) return; done = true; window.__game && window.__game.title(); }, onBack ? '城下へ戻る' : 'タイトルへ');
  // 文が出るのを待たずに読めるように（ボタン以外を押すと全部出す）
  const box = st.querySelector('.story');
  box.addEventListener('click', (e) => { if (!e.target.closest('button')) box.classList.add('fast'); });
  // 折り畳みは押した欄をその場で開き、本文の先頭まで見せる。
  for (const fold of box.querySelectorAll('.st-more')) {
    fold.style.cssText = 'margin:8px auto;width:100%;max-width:30em;min-width:0;box-sizing:border-box';
    const summary = fold.querySelector(':scope > summary');
    if (!summary) continue;
    summary.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      fold.open = !fold.open;
      box.classList.add('fast');
      if (fold.open) summary.scrollIntoView({ block: 'nearest' });
    };
  }
  if (FIT1228) fitDeparture(st, box);
  mountIllust(st);
  if (bgKey) shutsujinBg(st, bgKey, bt && bt.id);
  mountMonjo(st);
  $('b-next').onclick = go;
  bindBattleTalk(st, talks, $('b-next'), true);
  $('b-next').focus({ preventScroll: true });
}

// 墨の帯の一枚（827）：「清洲へ戻る」など、場面の区切りを一瞬挟む。押すか Enter で飛ばせる
export function inkBand(big, small, next) {
  let done = false;
  const go = () => { if (done) return; done = true; next(); };
  const st = show(`<div class="story fast" style="display:flex;align-items:center;justify-content:center;min-height:100%"><div style="text-align:center;width:100%;padding:38px 0;background:linear-gradient(90deg, rgba(var(--iro-sumi-0-c,8,7,6),0), rgba(var(--iro-sumi-0-c,8,7,6),.92) 18%, rgba(var(--iro-sumi-0-c,8,7,6),.92) 82%, rgba(var(--iro-sumi-0-c,8,7,6),0))">
    <div class="year">${esc(small || '')}</div><h2 style="margin:6px 0 0">${esc(big)}</h2></div></div>`, false, (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); go(); } });
  st.querySelector('.story').addEventListener('click', go);
  setTimeout(go, RM() ? 700 : 1600);
}

// ---------------- 戦の後：分捕った馬を持ち帰るか ----------------
// p は戦のプレイヤー。敵の馬を分捕って、その馬がまだ手元（乗っている・そばで待っている）にあれば聞く。無ければそのまま next
// 分捕った馬がまだ手元にあれば、その馬の元の持ち主（無ければ null）
function spoilOf(G, p) {
  const team = p && p.u ? p.u.team : 0;
  let sp = null;
  if (p && p.spoilAwarded) {
    if (p.mounted && p.spoil && p.spoil.team !== team && p.horseHp > 0) sp = p.spoil;
    else for (const o of (p.rt && p.rt.army && p.rt.army.looseHorses) || []) if (o.kept && o.stats && o.stats.spoil && o.stats.spoil.team !== team) { sp = o.stats.spoil; break; }
  }
  return !sp || G.practice || G.lord ? null : { who: sp.who || '敵' };
}
// 801：分捕り馬は評価の中の一行で聞く（持ち帰るのが既定。置いていくも選べる）。keep(G, who, on)
export function spoilKeep(G, who, on) {
  if (on) {
    const h = { id: 'bundori', bond: 0, from: who };
    G._spoilPrev = G._spoilPrev || { horses: G.horses, bond: (G.horseBonds || {}).bundori, horse: G.horse };
    G.horses = [...new Set([...(G.horses || ['tsukikage']), 'bundori'])];
    G.horseBonds = { ...(G.horseBonds || {}), bundori: h };
    if (G.horse && G.horse.id === 'bundori') G.horse = h;
  } else if (G._spoilPrev) {
    const P = G._spoilPrev;
    G.horses = P.horses; G.horseBonds = { ...(G.horseBonds || {}) }; if (P.bond) G.horseBonds.bundori = P.bond; else delete G.horseBonds.bundori; G.horse = P.horse;
  }
}
export function spoilHorseInfo(G, p) { return spoilOf(G, p); }
export function spoilHorseScreen(G, p, next) {
  const sp0 = spoilOf(G, p);
  if (!sp0) { next(); return; }
  const sp = { who: sp0.who };
  const who = sp.who || '敵';
  const had = (G.horses || []).includes('bundori');
  const prev = had ? ((G.horse && G.horse.id === 'bundori' ? G.horse : (G.horseBonds || {}).bundori) || {}) : null;
  let fin = false;
  const done = (keep) => {
    if (fin) return;
    fin = true;
    sfx(keep ? 'neigh' : 'ui', 0.6);
    if (keep) {
      const h = { id: 'bundori', bond: 0, from: who };
      G.horses = [...new Set([...(G.horses || ['tsukikage']), 'bundori'])];
      G.horseBonds = { ...(G.horseBonds || {}), bundori: h };
      // いま分捕り馬に乗っているなら、新しい馬に替える
      if (G.horse && G.horse.id === 'bundori') G.horse = h;
    }
    next();
  };
  show(`<div class="wrap" style="max-width:640px">
    <div class="eyebrow">戦の後</div>
    <h2 style="font-family:var(--display);font-size:max(12px, calc(30px * var(--text-scale, 1)));letter-spacing:.1em;margin:8px 0">${esc(who)}の馬</h2>
    <p class="lead">戦で分捕った馬が、まだ手綱につながれている。持ち帰れば城下の馬屋に並び、乗り換えられる。</p>
    ${ladderStep(G) < 2 ? '<p class="note">馬屋で乗れるのは足軽大将から。それまでは馬屋で預かる。</p>' : ''}
    ${had ? `<p class="note">前に分捕った馬（${esc(prev.name || prev.from || '分捕り馬')}）と入れ替わる。</p>` : ''}
    <div class="row" style="margin-top:18px;gap:12px"><button class="btn" id="sp-leave">置いていく</button><div id="sp-confirm"></div><button class="btn primary" id="sp-keep">持ち帰る</button></div>
  </div>`, false, () => { /* Esc では取り消せない方を決めない（990） */ });
  $('sp-keep').onclick = () => had ? confirmBox($('sp-confirm'), `前の馬（${prev.name || prev.from || '分捕り馬'}）と入れ替えます。`, '入れ替えて持ち帰る', () => done(true), { sub:'前の馬と育てた絆は戻せません。' }) : done(true);
  $('sp-leave').onclick = () => confirmBox($('sp-confirm'), `${who}の馬を置いていきます。`, '馬を置いて進む', () => done(false));
  $('sp-keep').focus({ preventScroll: true });
}

// ---------------- 戦功評価 ----------------
// 四つの区分：武（自ら戦う）・任（任務）・将（組の指揮）・忠（下知を守る）。ref はその区分で「よく働いた」と言える目安
const CAT_INFO = {
  武: { long: '自ら戦う', ref: 50 },
  任: { long: '任務を果たす', ref: 55 },
  将: { long: '組を率いる', ref: 60 },
  忠: { long: '下知を守る', ref: 10 },
};
// 人間関係の鍵から名へ
const REL_NAME = { ...ODA_REL_NAME, okudaira: '奥平信昌', sakai: '酒井忠次', okubo: '大久保忠世', yashichi: '弥七', genpachi: '源八', osawa: '大沢勘兵衛', tokichiro: '木下藤吉郎', ieyasu: '徳川家康' };
const REL_KEYS = [['trust', '信頼'], ['like', '好感'], ['respect', '尊敬'], ['wary', '警戒']];
const sgn = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '±0');
// 区分ごとに「良かったこと」と「足りなかったこと」を一言ずつ
function catNotes(c, r, hadSquad) {
  const L = r.lines.filter((l) => (l.cat || '任') === c);
  const one = (lb) => L.find((l) => l.label === lb);
  const num = (d) => String(d || '').replace(/（.*$/, '');
  const st = r.stats || {};
  const good = [], lack = [], neutral = [];
  if (c === '武') {
    const bs = L.filter((l) => l.label === '敵武将撃破');
    if (bs.length) good.push(`敵将 ${bs.map((b) => b.detail).join('・')} を討ち取る`);
    const sm = one('敵侍撃破'), as = one('敵足軽撃破');
    if (sm) good.push(`侍を${num(sm.detail)}討つ`);
    if (as) good.push(`足軽を${num(as.detail)}討つ`);
    if ((st.parries || 0) >= 5) good.push(`受け流し ${st.parries}回`);
    if (as && /上限/.test(as.detail)) lack.push('足軽の討ち取りは上限に達した');
    else if (!bs.length && !sm && !as && !(st.kills > 0)) lack.push('討ち取りの記録なし');
    if (st.kills > 0) good.unshift(`自ら討ち取った数 ${Math.max(0, Math.floor(st.kills))}人`);
  } else if (c === '任') {
    if (one('任務達成')) good.push('任務を果たした');
    for (const l of L.filter((x) => x.label === '副任務達成')) good.push(`副任務：${l.detail}`);
    if (one('味方救援')) good.push('囲まれた味方を救った');
    if (one('伝令成功')) good.push('伝令を届けた');
    if (one('拠点制圧')) good.push('拠点を落とした');
    for (const l of L.filter((x) => x.sp)) good.push(l.label);
    if (one('任務失敗')) lack.push('任務を果たせなかった');

  } else if (c === '将') {
    if (!hadSquad) return { good, lack, neutral, locked: '組を預かると、ここに組の働きが記される' };
    const fl = one('側面攻撃成功'), sv = L.find((x) => /部下生存率/.test(x.label)), sk = one('部下の撃破');
    if (fl) good.push(`横槍 ${num(fl.detail)}`);
    if (sv && sv.pts > 0) good.push(`組の${String(sv.detail).replace(/人.*$/, '人')}が生き残る`);
    if (sk) good.push(`組で${num(sk.detail)}を討つ`);
    if (sv && sv.pts < 0) lack.push(`組の半ばより多くを失った（${num(sv.detail)}）`);
    else if (sv && sv.pts === 0) neutral.push(`組の生き残り ${num(sv.detail)}（加点・減点なし）`);
    if (!fl) lack.push('横槍の記録なし（敵の横へ回り込む）');
  } else {
    if (one('下知を守り通した')) good.push('下知を守り通した');
    for (const l of L.filter((x) => x.label === '命令違反')) lack.push(`下知に背く：${l.detail}`);
    const pu = L.filter((x) => x.label === '勝手な追撃').length;
    if (pu) lack.push(`勝手な追撃 ${pu}回`);
    if (!L.length) neutral.push('下知を守った加点・背いた減点の記録なし');
  }
  const gains = L.filter((l) => l.pts > 0).sort((a, b) => b.pts - a.pts);
  const losses = L.filter((l) => l.pts < 0).sort((a, b) => a.pts - b.pts);
  if (gains.length) good.splice(0, good.length, ...gains.map((l) => `${narrate(l)}（＋${l.pts}点）`));
  if (losses.length) {
    const hints = lack.filter((text) => /記録なし|上限/.test(text));
    lack.splice(0, lack.length, ...losses.map((l) => `${narrate(l)}（${l.pts}点）`), ...hints);
  }
  return { good, lack, neutral };
}
function catMark(c, sum) {
  if (sum.minus < 0 && sum.plus + sum.minus <= 0) return ['欠', 'ng'];
  const k = sum.plus / CAT_INFO[c].ref;
  return k >= 0.8 ? ['上', 'top'] : k >= 0.4 ? ['中', 'mid'] : k > 0 ? ['下', 'low'] : ['—', 'none'];
}
const EVAL_CSS = `<style>
  .ev2 .grade .gw { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .1em; font-family: inherit; margin-top: 2px; }
  .ev2 .ev-gtab { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
  .ev2 .ev-gtab span { border: 1px solid var(--line); padding: 2px 8px; font-size: max(13px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); display: inline-flex; gap: 6px; align-items: baseline; }
  .ev2 .ev-gtab span.on { border-color: var(--kin); color: var(--washi); }
  .ev2 .ev-gtab small { font-size: max(13px, calc(13px * var(--text-scale, 1))); } .ev2 .ev-gtab b { font-weight: 500; font-variant-numeric: tabular-nums; }
  .ev2 .ev-fail { border: 1px solid var(--iro-shu,#b85a44); border-left: 4px solid var(--iro-shu-2,#e38a74); background: rgba(var(--iro-shu-c,192,69,46),.08); padding: 12px 16px; margin: 12px 0; }
  .ev2 .ev-fail > b { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .3em; color: var(--iro-shu-2,#e38a74); }
  .ev2 .ev-fail p { margin: 6px 0 0; font-size: max(12px, calc(15px * var(--text-scale, 1))); } .ev2 .ev-fail p span { color: var(--washi-dim); margin-right: 6px; }
  .ev2 .ev-fail .adv { font-size: max(12px, calc(13.5px * var(--text-scale, 1))); color: var(--washi); }
  .ev2 .ev-purse { color: var(--kin); vertical-align: middle; margin-right: 6px; }
  .ev2 .ev-eiraku { display: block; font-size: max(13px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); margin-top: 2px; }
  .ev2 .ev-sq { list-style: none; margin: 8px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(15em, 1fr)); gap: 2px 14px; font-size: max(12px, calc(13px * var(--text-scale, 1))); }
  .ev2 .ev-sq li.dead { background: var(--iro-sumi-0,#0b0a08); color: var(--washi); padding: 0 6px; outline: 1px solid var(--washi-faint); outline-offset: -2px; }
  /* 戻る釦の余白も画面の高さに含め、下の帯を残して一覧だけを送る。 */
  #screen:has(> .eval.ev2) { height: 100dvh; box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden; }
  #screen > .eval.ev2 { flex: 1 1 0; width: 100%; min-height: 0; height: auto; }
  .eval.ev2 { max-width: 760px; padding-bottom: 0; box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; }
  .ev2 .ev-body { flex: 1 1 0; overflow-y: auto; overflow-x: hidden; min-height: 0; overscroll-behavior: contain; }
  .ev2 .ev-bigs { display: grid; gap: 8px; margin: 4px 0 14px; }
  .ev2 .ev-big { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 16px; padding: 12px 18px; border: 1px solid var(--kin); background: linear-gradient(100deg, rgba(var(--iro-kin-c,194,162,90),.18), rgba(var(--iro-kin-c,194,162,90),.02) 70%); opacity: 0; animation: evPop .55s cubic-bezier(.2,.9,.3,1.2) forwards; }
  .ev2 .ev-big small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .3em; color: var(--kin); }
  .ev2 .ev-big b { font-family: var(--display); font-size: max(12px, calc(30px * var(--text-scale, 1))); letter-spacing: .1em; }
  .ev2 .ev-big .p { font-family: var(--display); font-size: max(12px, calc(34px * var(--text-scale, 1))); color: var(--kin); font-variant-numeric: tabular-nums; }
  .ev2 .ev-big .sb { display: grid; place-items: center; width: 46px; height: 46px; border: 2px solid var(--shu); color: var(--shu); font-family: var(--display); font-weight: 800; font-size: max(12px, calc(24px * var(--text-scale, 1))); transform: rotate(-5deg); }
  .ev2 .evcs { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
  @media (max-width: 620px) { .ev2 .evcs { grid-template-columns: 1fr; } }
  .ev2 .evc { border: 1px solid var(--line); border-left-width: 3px; padding: 10px 14px 12px; background: rgba(0,0,0,.18); opacity: 0; animation: ln .4s ease-out forwards; }
  .ev2 .evc.top { border-left-color: var(--kin); }
  .ev2 .evc.mid { border-left-color: var(--washi-dim); }
  .ev2 .evc.low, .ev2 .evc.none { border-left-color: var(--washi-faint); }
  .ev2 .evc.ng { border-left-color: var(--shu); background: rgba(var(--iro-shu-c,192,69,46),.06); }
  .ev2 .evc-h { display: flex; align-items: baseline; gap: 8px; }
  .ev2 .evc-h .k { font-family: var(--display); font-size: max(12px, calc(26px * var(--text-scale, 1))); font-weight: 800; line-height: 1; }
  .ev2 .evc.top .evc-h .k { color: var(--kin); }
  .ev2 .evc.ng .evc-h .k { color: var(--shu-text); }
  .ev2 .evc-h small { font-size: max(13px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); letter-spacing: .1em; }
  .ev2 .evc-h .evmk { margin-left: auto; font-size: max(13px, calc(13px * var(--text-scale, 1))); letter-spacing: .1em; color: var(--washi-dim); border: 1px solid var(--line); padding: 1px 7px; }
  .ev2 .evc.top .evmk { color: var(--kin); border-color: var(--kin); }
  .ev2 .evc.ng .evmk { color: var(--shu-text); border-color: var(--shu); }
  .ev2 .evc-h .p { font-family: var(--display); font-size: max(12px, calc(22px * var(--text-scale, 1))); font-variant-numeric: tabular-nums; min-width: 2.6em; text-align: right; }
  .ev2 .evc.ng .evc-h .p { color: var(--shu-text); }
  .ev2 .evc-bar { display: block; height: 4px; background: var(--sumi-3); margin: 8px 0 8px; position: relative; overflow: hidden; }
  .ev2 .evc-bar b { position: absolute; inset: 0; right: auto; background: var(--kin); }
  .ev2 .evc-bar s { position: absolute; top: 0; bottom: 0; right: 0; background: var(--shu); }
  .ev2 .evc p { margin: 3px 0 0; font-size: max(12px, calc(13.5px * var(--text-scale, 1))); line-height: 1.55; display: grid; grid-template-columns: 3.4em 1fr; gap: 6px; }
  .ev2 .evc p em { font-style: normal; font-size: max(13px, calc(13px * var(--text-scale, 1))); letter-spacing: .1em; text-align: center; padding: 1px 0; align-self: start; margin-top: 2px; }
  .ev2 .evc p.g em { color: var(--kin); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.55); }
  .ev2 .evc p.l { color: var(--washi-dim); }
  .ev2 .evc p.l em { color: var(--iro-shu-2,#e38a74); border: 1px solid rgba(var(--iro-shu-c,192,69,46),.55); }
  .ev2 .evc p.lk { color: var(--washi-faint); grid-template-columns: 1fr; }
  .ev2 .ev-sum { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 10px 20px; border-top: 1px solid var(--line); padding-top: 12px; opacity: 0; animation: ln .4s ease-out forwards; }
  .ev2 .ev-sum .verdict { margin: 0; }
  .ev2 .ev-sum .t { text-align: right; }
  .ev2 .ev-sum .t small { display: block; font-size: max(13px, calc(13px * var(--text-scale, 1))); letter-spacing: .2em; color: var(--washi-dim); }
  .ev2 .ev-sum strong { font-family: var(--display); font-size: max(12px, calc(56px * var(--text-scale, 1))); line-height: 1; color: var(--kin); font-variant-numeric: tabular-nums; }
  .ev2 .ev-sum em { font-style: normal; font-size: max(13px, calc(13px * var(--text-scale, 1))); color: var(--washi-faint); display: block; }
  .ev2 .ev-rel { font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); margin: 2px 0 10px; }
  .ev2 .ev-rel b { color: var(--washi); font-weight: 500; margin-right: 6px; }
  .ev2 .ev-rel span { margin-right: 12px; white-space: nowrap; }
  .ev2 .ev-rel .up { color: var(--kin); } .ev2 .ev-rel .dn { color: var(--iro-shu-2,#e38a74); }
  .ev2 details.ev-detail { margin: 18px 0; border-top: 1px solid var(--line); }
  .ev2 details.ev-detail summary { cursor: pointer; padding: 12px 0; font-size: max(12px, calc(13.5px * var(--text-scale, 1))); color: var(--washi-dim); letter-spacing: .1em; }
  .ev2 details.ev-detail summary:focus-visible { outline: 2px solid var(--kin); outline-offset: 2px; }
  .ev2 .ledger .ln { font-size: max(12px, calc(14px * var(--text-scale, 1))); padding: 6px 0; animation: none; opacity: 1; }
  .ev2 .ledger .ln .p { font-size: max(12px, calc(16px * var(--text-scale, 1))); }
  .ev2 .ledger .ln.big { color: var(--kin); }
  #screen .ev2 .ev-actbar { flex: 0 0 auto; margin: 0; padding: 8px 0; box-sizing: border-box; background: var(--sumi); display: flex; gap: 8px; flex-wrap: wrap; align-items: center; opacity: 1; animation: none; }
  #screen .ev2 #ev-actions { gap: 8px; }
  #screen .ev2 #ev-actions > .btn { min-height: 44px; font-size: max(15px, calc(15px * var(--text-scale, 1))); }
  .ev2 .ev-scroll { min-height: 44px; font-size: max(16px, calc(16px * var(--text-scale, 1))); border-color: var(--kin); }
  .ev2 .ev-scroll span { font-size: 24px; line-height: 1; margin-right: 8px; }
  .ev2 .ev-scroll-body { display: inline-flex; align-items: center; margin-bottom: 8px; }
  .ev2 .ev-record-hint { font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
  .ev2 .ev-gnote { clear: both; margin: 4px 0 0; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); }
  .ev2 .ev-conds { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin-top: 12px; }
  .ev2 .ev-conds span { border: 1px solid var(--line); padding: 6px 10px; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); display: grid; grid-template-columns: auto 1fr; column-gap: 8px; }
  .ev2 .ev-conds span b { grid-column: 2; font-weight: 500; color: var(--washi); font-variant-numeric: tabular-nums; }
  .ev2 .ev-conds em { font-style: normal; grid-row: span 2; align-self: center; font-size: max(12px, calc(18px * var(--text-scale, 1))); }
  .ev2 .ev-conds .ok em { color: var(--kin); } .ev2 .ev-conds .ng { border-color: rgba(var(--iro-shu-c,192,69,46),.6); } .ev2 .ev-conds .ng em { color: var(--iro-shu-2,#e38a74); }
  .ev2 .ev-prog i { height: 10px; }
  .ev2 .ev-prog .ev-gain { color: var(--kin); font-weight: 500; }
  .ev2 .ev-actbar .skiphint { margin: 0 0 0 auto; font-size: max(12px, calc(12px * var(--text-scale, 1))); }
  .eval.fast .evc, .eval.fast .ev-big, .eval.fast .ev-sum, .eval.fast .ev-more-wrap, .eval.fast .ev-actbar { animation-delay: 0s !important; animation-duration: .01s !important; }
  @keyframes evPop { 0% { opacity: 0; transform: scale(1.06); } 100% { opacity: 1; transform: none; } }
  /* 絵巻：和紙に墨で書いた一枚。両端に軸、上に墨絵の山と旗。字は少なく */
  .ev2 .ek { position: relative; margin: 0 14px 14px; padding: 0; color: var(--iro-sumi-2,#1d1a16); background:
      radial-gradient(ellipse at 20% 30%, rgba(160,130,80,.10), transparent 60%), radial-gradient(ellipse at 80% 70%, rgba(150,120,70,.12), transparent 55%),
      repeating-linear-gradient(97deg, rgba(120,95,60,.05) 0 2px, transparent 2px 9px), #ece2cc;
    box-shadow: 0 10px 30px rgba(0,0,0,.55), inset 0 0 40px rgba(var(--iro-sumi-5-c,120,90,50),.25); animation: ekOpen .9s cubic-bezier(.3,.8,.3,1) both; }
  .ev2 .ek::before, .ev2 .ek::after { content: ''; position: absolute; top: -8px; bottom: -8px; width: 14px; background: linear-gradient(90deg, var(--iro-sumi-2,#2a1c12), var(--iro-kin-5,#5a3e26) 45%, var(--iro-sumi-2,#2a1c12)); border-radius: 3px; box-shadow: 0 0 0 1px var(--iro-sumi-0,#0e0906); }
  .ev2 .ek::before { left: -14px; } .ev2 .ek::after { right: -14px; }
  .ev2 .ek-sky { display: block; width: 100%; height: 64px; }
  .ev2 .ek-in { padding: 0 22px 16px; }
  .ev2 .ek-h { display: flex; align-items: center; gap: 14px; margin-top: -30px; position: relative; }
  .ev2 .ek-h h2 { margin: 0; font-family: var(--display); font-weight: 800; font-size: max(12px, calc(30px * var(--text-scale, 1))); letter-spacing: .16em; color: var(--iro-sumi,#14110d); }
  .ev2 .ek-h small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .3em; color: var(--iro-kin-5,#5a4a36); }
  .ev2 .ek-seal { flex: 0 0 auto; display: grid; place-items: center; width: 56px; height: 56px; background: var(--iro-shu,#b23a26); color: var(--iro-washi-0,#fff4e6); font-family: var(--display); font-weight: 800; font-size: max(12px, calc(22px * var(--text-scale, 1))); line-height: 1.05; text-align: center; transform: rotate(-4deg); box-shadow: inset 0 0 0 3px var(--iro-shu,#b23a26), inset 0 0 0 4px rgba(var(--iro-washi-0-c,255,244,230),.8); }
  .ev2 .ek-seal small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: 0; color: var(--iro-washi-0,#fff4e6); }
  .ev2 .ek-failure { margin: 8px 0; color: var(--iro-sumi-4,#3a2f22); font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; overflow-wrap: anywhere; }
  .ev2 .ek-cols { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0; margin-top: 12px; border-top: 2px solid var(--iro-sumi-2,#1d1a16); }
  .ev2 .ek-c small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); line-height: 1.5; color: var(--iro-kin-5,#5a4a36); }
  .ev2 .ek-c .ek-change { font-size: max(12px, calc(15px * var(--text-scale, 1))); font-weight: 600; }
  .ev2 .ev-ach-notices .zk-toasts { position: static; max-width: none; margin: 8px 0; }
  .ev2 .ev-ach-notices .zk-toasts:empty { margin: 0; }
  .ev2 .ev-ach-notices .zk-toast { width: auto; box-sizing: border-box; }
  .ev2 .ek-c { padding: 8px 14px 4px; border-left: 1px solid rgba(var(--iro-sumi-2-c,29,26,22),.35); min-width: 0; }
  .ev2 .ek-c:first-child { border-left: 0; padding-left: 2px; }
  .ev2 .ek-c.wide { grid-column: 1 / -1; border-left: 0; padding-left: 2px; }
  .ev2 .ek-c > b { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .1em; color: var(--iro-kin-5,#5a4a36); font-weight: 600; margin-bottom: 4px; }
  .ev2 .ek-c p { margin: 0; font-family: var(--display); font-size: max(12px, calc(17px * var(--text-scale, 1))); line-height: 1.45; color: var(--iro-sumi,#14110d); overflow-wrap: anywhere; }
  .ev2 .ek-c p.none { font-family: inherit; font-size: max(12px, calc(14px * var(--text-scale, 1))); color: var(--iro-kin-5,#5a4a36); }
  .ev2 .ek-c ul { list-style: none; margin: 0; padding: 0; font-size: max(12px, calc(14.5px * var(--text-scale, 1))); line-height: 1.55; color: var(--iro-sumi,#14110d); }
  .ev2 .ek-c ul li::before { content: '一、'; color: var(--iro-kin-5,#5a4a36); }
  .ev2 .ek-men { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 4px; }
  .ev2 .ek-men i { width: 9px; height: 13px; border-radius: 4px 4px 1px 1px; background: var(--iro-sumi-2,#1d1a16); }
  .ev2 .ek-men i.d { background: none; box-shadow: inset 0 0 0 1.5px var(--iro-shu-4,#8a3a26); position: relative; }
  .ev2 .ek-men i.d::after { content: ''; position: absolute; left: 50%; top: -1px; bottom: -1px; width: 1.5px; background: var(--iro-shu-4,#8a3a26); transform: rotate(35deg); }
  .ev2 .ek-foot { display: flex; align-items: baseline; justify-content: space-between; gap: 8px 18px; flex-wrap: wrap; margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(var(--iro-sumi-2-c,29,26,22),.35); }
  .ev2 .ek-nextmini { display: none; margin: 4px 0 0; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--iro-sumi-4,#3a2f22); gap: 10px; flex-wrap: wrap; }
  .ev2 .ek-nextmini b { font-family: var(--display); }
  .ev2 .ek-nextmini .pm { color: var(--iro-shu-4,#8a2f1e); font-weight: 600; }
  @media (max-height: 500px) { .ev2 .ek-nextmini { display: flex; } }
  .ev2 .ek-next { margin: 8px 0 0; font-size: max(12px, calc(14px * var(--text-scale, 1))); color: var(--iro-sumi-4,#3a2f22); display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
  .ev2 .ek-next small { font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .2em; color: var(--iro-washi-0,#fff4e6); background: var(--iro-sumi-2,#1d1a16); padding: 1px 6px; }
  .ev2 .ek-next b { font-family: var(--display); font-size: max(12px, calc(16px * var(--text-scale, 1))); color: var(--iro-sumi,#14110d); }
  .ev2 .ek-foot q { font-size: max(12px, calc(14px * var(--text-scale, 1))); color: var(--iro-sumi-4,#3a2f22); quotes: '「' '」'; }
  .ev2 .ek-foot q b { font-weight: 600; margin-right: 4px; }
  .ev2 .ek-foot .ek-t { white-space: nowrap; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--iro-kin-5,#5a4a36); letter-spacing: .1em; }
  .ev2 .ek-foot .ek-t strong { font-family: var(--display); font-size: max(12px, calc(34px * var(--text-scale, 1))); color: var(--iro-sumi,#14110d); margin: 0 4px; font-variant-numeric: tabular-nums; letter-spacing: 0; }
  .ev2 .ek-realm { margin: 6px 0 0; padding: 6px 8px; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--iro-sumi-4,#3a2f22); background: rgba(var(--iro-kin-c,194,162,90),.22); border-left: 3px solid var(--iro-kin-4,#8a6a2a); border-radius: 2px; }
  .ev2 .ek-realm b { font-weight: 600; }
  .ev2 details.ek-more { margin: 4px 0 0; }
  .ev2 details.ek-more > summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; font-size: max(12px, calc(14px * var(--text-scale, 1))); color: var(--washi-dim); letter-spacing: .1em; border-top: 1px solid var(--line); }
  .ev2 details.ek-more > summary:focus-visible { outline: 2px solid var(--kin); outline-offset: 2px; }
  @keyframes ekOpen { from { clip-path: inset(0 50% 0 50%); } to { clip-path: inset(-12px -20px -12px -20px); } }
  .eval.fast .ek { animation-duration: .01s !important; }
  body.rm .ev2 .ek { animation: none; }
  @media (prefers-reduced-motion: reduce) { .ev2 .ek { animation: none; } }
  /* 携帯の横向き：絵巻を低く。四つの欄は並べたまま、字を少し小さく */
  @media (max-height: 500px) {
    /* #screen.has-back が既に上へ 58px 空けている。ここでは .ev-body の中身だけ下げ、
       下の釦の帯の分の高さ（.eval の外枠）を削らない（削ると巻物の下の段が切れて隠れる） */
    .ev2 .ev-body { padding-top: 8px; padding-bottom: 28px; -webkit-mask-image: linear-gradient(180deg, #000 calc(100% - 30px), transparent); mask-image: linear-gradient(180deg, #000 calc(100% - 30px), transparent); }
    .ev2 .ek-sky { height: 40px; }
    .ev2 .ek-in { padding: 0 16px 10px; }
    .ev2 .ek-h { margin-top: -22px; gap: 10px; }
    .ev2 .ek-h h2 { font-size: max(12px, calc(22px * var(--text-scale, 1))); }
    .ev2 .ek-seal { width: 44px; height: 44px; font-size: max(12px, calc(17px * var(--text-scale, 1))); }
    .ev2 .ek-cols { margin-top: 8px; }
    .ev2 .ek-c { padding: 6px 10px 2px; }
    .ev2 .ek-c p { font-size: max(12px, calc(15px * var(--text-scale, 1))); } .ev2 .ek-c ul { font-size: max(12px, calc(13px * var(--text-scale, 1))); line-height: 1.45; }
    .ev2 .ek-foot { margin-top: 6px; padding-top: 4px; } .ev2 .ek-foot .ek-t strong { font-size: max(12px, calc(26px * var(--text-scale, 1))); }
    .ev2 .ek-foot q { font-size: max(12px, calc(13px * var(--text-scale, 1))); }
    .ev2 .ev-actbar { padding: 8px 16px 10px; } .ev2 .ev-actbar .skiphint { display: none; }
  }
  @media (orientation: landscape) and (max-height: 480px) {
    #screen .ev2 .ev-actbar { flex-wrap: nowrap; }
    #screen .ev2 #ev-actions { display: flex; flex: 1; flex-wrap: nowrap; gap: 8px; }
    #screen .ev2 #ev-actions > .btn { flex: 1; min-width: 0; min-height: 44px; font-size: max(15px, calc(15px * var(--text-scale, 1))); }
    #screen .ev2 #ev-retry-cf:empty { display: none; }
    #screen .ev2 #ev-retry-cf:not(:empty) { position: absolute; bottom: 100%; left: 0; right: 0; background: var(--sumi); }
    #screen .ev2 .ev-actbar { position: relative; }
  }
  @media (max-width: 560px) { .ev2 .ek-cols { grid-template-columns: 1fr 1fr; } .ev2 .ek-c:nth-child(odd) { border-left: 0; padding-left: 2px; } .ev2 .ek-c:nth-child(n+3) { border-top: 1px solid rgba(var(--iro-sumi-2-c,29,26,22),.35); } }
  html body #screen .eval.ev2 .ev-actbar { flex: none; position: relative; justify-content: center; flex-direction: column; max-height: none; overflow: visible; padding: 8px 0 max(8px, env(safe-area-inset-bottom, 0px)); }
  html body #screen .eval.ev2 #ev-actions { flex: none; width: min(100%, 360px); justify-content: center; }
  html body #screen .eval.ev2 #ev-actions > .btn { flex: 1; min-height: 56px; margin: 0; font-size: max(20px, calc(20px * var(--text-scale, 1))); }
  html body #screen .eval.ev2 #ev-actions > .btn.talk-pending { background: var(--iro-sumi-2,#242019); border-color: var(--iro-washi-3,#b9b09c); color: var(--iro-washi,#ece4d2); box-shadow: none; }
  html body #screen .eval.ev2 .ev-body::before { content: none; }
  html body #screen .eval.ev2 .ev-secondary { min-height: 44px; margin: 0; padding: 8px; font-size: 13px; border: 0; background: transparent; color: var(--iro-washi-2,#c9bfaa); text-decoration: underline; box-shadow: none; }
  html body #screen .eval.ev2 .ev-actbar .bt-talk { width: min(100%, 32em); margin: 0; }
  html body #screen .eval.ev2 #ev-other-actions { gap: 8px; margin: 8px 0; }
  html body #screen .eval.ev2 .ev-body > details { margin: 8px 0; padding: 0; border: 0; }
  html body #screen .eval.ev2 .ev-body > details > summary { box-sizing: border-box; min-height: 44px; padding: 10px 0; font-size: 15px; letter-spacing: 0; color: var(--iro-washi-2,#c9bfaa); border-top: 1px solid var(--line); cursor: pointer; }
</style>`;
// 絵巻の上の墨絵（遠い山と、並ぶ旗）。一度描いた物を使い回す
const EK_SKY = `<svg class="ek-sky" viewBox="0 0 600 64" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path d="M0 50 C 60 30, 110 34, 160 22 C 210 12, 250 30, 300 26 C 360 20, 400 8, 450 16 C 500 24, 540 18, 600 28 V64 H0 Z" fill="rgba(40,34,26,.16)"/>
  <path d="M0 58 C 80 44, 140 50, 220 40 C 300 30, 360 46, 440 38 C 510 32, 560 42, 600 40 V64 H0 Z" fill="rgba(40,34,26,.26)"/>
  ${Array.from({ length: 14 }, (_, i) => { const x = 330 + i * 19 + (i % 3) * 3, y = 46 - (i % 2) * 3; return `<path d="M${x} ${y} V${y - 22}" stroke="rgba(29,26,22,.55)" stroke-width="1.2"/><rect x="${x}" y="${y - 22}" width="6" height="12" fill="rgba(29,26,22,.45)"/>`; }).join('')}
  <circle cx="90" cy="18" r="11" fill="rgba(178,58,38,.55)"/>
</svg>`;
// 数を漢数字で（一〜九十九）
const kanNum = (n) => { n = Math.round(n); if (n <= 0 || n >= 100) return String(n); const K = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']; const t = Math.floor(n / 10), o = n % 10; return (t ? (t > 1 ? K[t] : '') + '十' : '') + K[o]; };
// 銭を「三貫二百文」のように
export const kanZeni = (kan) => { const m = Math.round((kan || 0) * 1000); const k = Math.floor(m / 1000), r = m % 1000; const h = Math.floor(r / 100), rest = r % 100; const mon = (h ? `${h > 1 ? kanNum(h) : ''}百` : '') + (rest ? kanNum(rest) : ''); return (k ? `${k < 100 ? kanNum(k) : k}貫` : '') + (mon ? `${mon}文` : k ? '' : '零'); };
// 戦功の項目を、行いを語る言葉にする（809。数字の名は小さく添える）
function narrate(l) {
  const n = parseInt(String(l.detail || '').match(/\d+/) || '0', 10);
  const T = {
    敵足軽撃破: () => `足軽を${kanNum(n)}人突き伏せた`, 敵侍撃破: () => `侍を${kanNum(n)}人討った`, 敵武将撃破: () => `${l.detail}を討ち取った`,
    首級獲得: () => `首を${kanNum(n)}つ挙げた`, 伝令成功: () => '伝令を届けた', 味方救援: () => '囲まれた味方を救った', 指示地点の確保: () => '示された場所を押さえた',
    拠点制圧: () => '拠点を取った', 敵旗奪取: () => '敵の旗を奪った', 副任務達成: () => l.detail || '副の務めを果たした', 任務達成: () => '任務を果たした', 任務失敗: () => '任務を果たせなかった',
    部下の撃破: () => `組の者が${kanNum(n)}人を討った`, 側面攻撃成功: () => `敵の横腹を${kanNum(n)}度突いた`, 部下生存率: () => `組の${l.detail}が生き残った`,
    '部下生存率50%未満': () => '組の半ばより多くを失った', 命令違反: () => `下知に背いた${l.detail ? `（${l.detail}）` : ''}`, 勝手な追撃: () => '下知なく追い討ちをかけた', 抜け駆けの功名: () => '下知に背いて駆け、大きな手柄を挙げた', 下知を守り通した: () => '下知を最後まで守り通した',
  };
  return T[l.label] ? T[l.label]() : l.label;
}
const GRADE_WORD = { 甲上: '上々', 甲: 'よし', 乙: 'まずまず', 丙: 'しくじり' };
// 読み上げは三秒ほど。飛ばしても支給済みの褒美と日誌は失わない。
export function ronkoScreen(G, r, onNext) {
  let done = false, received = false, timer;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    onNext();
  };
  const receive = () => {
    if (done) return;
    if (received) { finish(); return; }
    received = true;
    clearTimeout(timer);
    $('rk-deeds').hidden = true;
    $('rk-gifts').hidden = false;
    $('rk-next').textContent = '評定へ進む';
  };
  const screen = show(ronkoHtml(G, r), false, (e) => {
    if (e.key === 'Escape') { e.preventDefault(); finish(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); receive(); }
  });
  if ($('rk-room')) drawRankup($('rk-room'));   // 11/8：論功行賞の絵は外した（ronko.js）
  dressSkip($('rk-skip'), '場面を飛ばす');
  $('rk-skip').onclick = finish;
  $('rk-next').onclick = receive;
  $('rk-next').focus({ preventScroll: true });
  if (RM()) receive();
  else timer = setTimeout(() => { if (screen.querySelector('#rk-gifts')) receive(); }, 2800);
}

let evalCategoriesExplained = false;
// ---------------- 戦の後の結果の札（kaito 11/1 の手本 docs/kaito_result_ref_1101.webp） ----------------
// 大きな「合戦に勝利／敗北」・左に目標の星三つ・右に獲得報酬・下にボタン二つ・右の端に次の戦の絵。
// 右上の角（.rs-fb）は「感想を送る」の置き場として空けておく（H の係が使う）。
const RS_ICON = {
  coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="3"/><rect x="9.5" y="9.5" width="5" height="5" fill="currentColor"/></svg>',
  men: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="3" fill="currentColor"/><path d="M12 9v7M6 12l6-3 6 3M8 22l4-6 4 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2v20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M7 3h11v12H7z" fill="currentColor" opacity=".85"/></svg>',
  sword: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21C9 15 15 9 21 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M5 16l3 3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
};
const RS_STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L10 15l-5.3 2.8 1.1-5.9L1.5 7.8l5.9-.8z"/></svg>';
// 配下の生死（11/8）：名と生死だけを短く。討死は次に戻らず、代わりの新兵が配属される
function squadFateHtml(r) {
  const L = r.squadLines || [];
  if (!L.length) return '';
  // 11/10 戦間の流し：侍大将で30人の組だと名が三十並んだ。討死・深手・手負いを先に、無事な者は5人までにして残りは数だけ
  const word = (x) => (!x.alive ? '討死' : x.fate === 'heavy' ? '重傷' : x.fate === 'light' ? '軽傷' : '生存');
  const rank = (x) => (!x.alive ? 0 : x.fate === 'heavy' ? 1 : x.fate === 'light' ? 2 : 3);
  const hurt = L.filter((x) => rank(x) < 3).sort((a, b) => rank(a) - rank(b)), safe = L.filter((x) => rank(x) === 3);
  const showSafe = safe.slice(0, Math.max(0, 5 - hurt.length));
  const rest = safe.length - showSafe.length;
  const more = hurt.slice(8), dead = more.filter((x) => !x.alive).length, hurtMore = more.length - dead;
  const chips = [...hurt.slice(0, 8), ...showSafe].map((x) => `<li class="${x.alive ? '' : 'dead'}">${esc(x.name)}　${word(x)}</li>`).join('')
    + (dead ? `<li class="dead">ほか${dead}人　討死</li>` : '') + (hurtMore ? `<li>ほか${hurtMore}人　手負い</li>` : '') + (rest > 0 ? `<li>ほか${rest}人　生存</li>` : '');
  const nw = (r.recruits || []).length ? `<p class="rs-new">新規配属　${esc(r.recruits.join('、'))}</p>` : '';
  return `<div class="rs-fate" aria-label="配下の生死"><ul>${chips}</ul>${nw}</div>`;
}
// K729 当て込み③の中身（12/05 iMac 見た目の係・要件書 6-14「上官評価・次に起きること」）：結果の札に二行だけ足す。
//   上官の評価＝数の動き（前 → 後）と上官の一言。次に起きる事＝勝ちは次の戦の名、負けは次にやる一つ（負けの訳の札と同じ文）。?k729rs=0 で前
const K729RS = typeof location === 'undefined' || !/[?&]k729rs=0/.test(location.search);
// K1339（kaito 12/20）：評定・戦功・実績を一枚の「結果」に＝勝ち負け・討ち取った数・上がった位・もらった物だけを大きく。畳んだ細かい記録は出さない（?k1339=0 で前）
const K1339 = typeof location === 'undefined' || !/[?&]k1339=0/.test(location.search);
function rsAfterHtml(G, r, lost) {
  if (!K729RS) return '';
  const rows = [];
  if (!ZENI1 && r.superiorAfter != null && r.superiorBefore != null) {   // K2011（?zeni1=1）：上官の評価の数は出さない
    const d = r.superiorAfter - r.superiorBefore;
    rows.push(`<div class="rs-af rs-boss"><dt>上官の評価</dt><dd><b>${r.superiorBefore} → ${r.superiorAfter}</b>${d ? `<span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '＋' : '−'}${Math.abs(d)}</span>` : ''}${r.bossLine ? `<q>${bun(r.bossLine[1])}</q>` : ''}${!lost && r.superiorAfter < 50 ? '<small>50未満では昇進できない</small>' : ''}</dd></div>`);
  }
  const nb = !lost && r.battleIndex != null ? BATTLES[r.battleIndex + 1] : null;
  const tip = lost ? (r.downInfo?.tip || (!r.mainDone ? '味方の旗のそばで、任務の札を先に果たそう' : r.advice || '')) : '';
  const nextTxt = nb ? `<span>次の戦</span><b>${esc(nb.name)}</b>` : tip ? `<span>${esc(String(tip).split(/(?<=[。！？])/)[0])}</span>` : '';
  if (nextTxt) rows.push(`<div class="rs-af rs-nx"><dt>次に起きる事</dt><dd>${nextTxt}</dd></div>`);
  return rows.length ? `<dl class="rs-after">${rows.join('')}</dl>` : '';
}
const RS_GLASS = '<svg viewBox="0 0 24 24" style="fill:none;stroke:var(--iro-shu,#e8432a);stroke-width:2.4;stroke-linejoin:round"><path d="M5 3h14M5 21h14M7 3c0 7 10 11 10 18M17 3c0 7-10 11-10 18"/></svg>';
// K1916（12/31 aimi「ui全部今日中に」・b11）：携帯の勝ち負けの札は真ん中が空いているのに字が 12px だった。目標が六行以下の札だけ字を大きく。?k1916b=0 で前
const K1916B = typeof location === 'undefined' || !/[?&]k1916b=0(&|$)/.test(location.search);
const K1916CSS = `<style>@media (max-height:500px) and (min-width:700px){
html body #screen .eval.ev2 .rs-card.k1916b .rs-goals li,html body #screen .eval.ev2 .rs-card.k1916b .rs-goals li span,html body #screen .eval.ev2 .rs-card.k1916b .rs-rew li,html body #screen .eval.ev2 .rs-card.k1916b .rs-rew li span,html body #screen .eval.ev2 .rs-card.k1916b .rs-rew li b{font-size:15px!important}
html body #screen .eval.ev2 .rs-card.k1916b .rs-goals li{min-height:19px!important;line-height:1.2!important}
html body #screen .eval.ev2 .rs-card.k1916b #ev-actions>.btn{min-height:44px!important;height:44px!important}
}</style>`;
function resultCardHtml(G, r, lost, sq) {
  // 目標の三つ：戦の任務（主を先に）。足りない分は「討たれずに戦い抜いた」「組の半数を生かした」「評定「甲」を得た」で埋める
  const objs = r.objs || [];
  const goals = [...objs.filter((o) => o.kind === 'main'), ...objs.filter((o) => o.kind !== 'main')].map((o) => ({ t: o.text, on: !!o.done }));
  if (!objs.some((o) => o.kind === 'main')) goals.unshift({ t: '主の任務を果たした', on: !!r.mainDone });
  goals.push({ t: '討たれずに戦い抜いた', on: !r.downInfo });
  if (sq && sq.all) goals.push({ t: '組の半数を生かした', on: sq.alive * 2 >= sq.all });
  goals.push({ t: '評定「甲」を得た', on: /^甲/.test(r.grade || '') });
  const seen = new Set();
  // 戦の中で見せた目標を全て残す。野田・福島の六つ目の撤退も結果に載せる（星は従来どおり五つ）。
  let three = r.goals5 ? r.goals5.rows : goals.filter((g) => g.t && !seen.has(g.t) && seen.add(g.t)).slice(0, 3);
  // 11/10 戦間の流し：段の多い戦（野田・福島は十段）で目標が十行並び、結果の札が字で埋まった。五行を超える時は前の段を一行にまとめ、終わりの四段を残す
  // K1501（kaito 12/25「すぐに敗北するのはよくわからない」）：負けた時、始めの段で負けたのに「前の任務7件のうち0件」と先の段ばかり並んだ。
  //   果たした段は一行に束ね、続けて果たせなかった段（朱の砂時計の印）だけを出す。まだ来ていない先の段は出さない。?try=1 の時だけ（?k1501=0 で前）
  if (lost && r.goals5 && globalThis.__k71off?.('k1501') === false) {
    const at = three.findIndex((g) => !g.on), nD = three.filter((g) => g.on).length;
    if (at >= 0) three = [...(nD > 3 ? [{ t: `${nD}つの任務を果たした`, on: true }] : three.filter((g) => g.on)), { ...three[at], bad: true }];
  }
  if (K1756C4 && r.goals5) three = [...three.map((g) => (g.quiet ? { ...g, on: false, note: K1756W.quiet } : g)), ...lateRows(three, r.doneLog)];   // ②④：束ねず全部並べ、戦わずに済んだ段は星にしない
  if (!K1756C4 && three.length > 5) { const head = three.slice(0, three.length - 4), nDone = head.filter((g) => g.on).length; three = [{ t: MK1227A ? (nDone === head.length ? `前の${head.length}つの段も果たした` : `前の${head.length}つの段のうち${nDone}つを果たした`) : (globalThis.__k71off?.('k1444a23') ?? true) ? `はじめの${head.length}段のうち${nDone}段を果たした` : `前の任務${head.length}件のうち${nDone}件を果たした（下の行より前の分）`, on: nDone === head.length }, ...three.slice(-4)]; }
  const nOn = r.goals5 && !lost ? (K1756C4 ? ownStars(three, true) : r.goals5.stars) : three.filter((g) => g.on).length;
  const starRow = r.goals5 && !lost ? `<div class="rs-stars" role="img" aria-label="星 5つのうち ${nOn}つ">${[0, 1, 2, 3, 4].map((k) => `<i class="${k < nOn ? 'on' : ''}">${RS_STAR}</i>`).join('')}</div>` : '';
  // 獲得報酬：褒美の銭・戦功の点・組の兵・出世・家臣・品物
  const rows = [];
  if (K1339) rows.push({ ic: 'sword', k: '討ち取り', v: `${r.stats?.kills ?? 0}人`, kill: true });   // K1339：討ち取った数を褒美の列の頭に
  // K2011（?zeni1=1）：見える数は銭と位だけ。銭は問屋・ホームと同じ文の数（銭 24,600）で書き、評定の戦功の行は出さない
  rows.push(ZENI1 ? { ic: 'coin', k: '銭', v: Math.round((r.reward || 0) * 1000).toLocaleString() } : { ic: 'coin', k: '金', v: kanZeni(r.reward) });
  if (!ZENI1) rows.push({ ic: 'flag', k: '戦功', v: isEn() ? `${r.total || 0} pts` : `${r.total || 0}点` });   // 12/23 F75：英語は『0Dot』（照準の『点』の訳に引かれた）になっていた。日本語は同じ
  const after = r.rankAfter ?? G.rank, before = r.rankBefore ?? after;
  const men = kumiNinName(after, r.rankNameAfter || rankLabel(G)), menUp = men - kumiNinName(before, r.rankNameBefore || r.rankNameAfter || rankLabel(G));
  // 11/8 critic60（五1・木津）：「兵 15人」が何の数か分からなかった。自分が預かる組の人数と書く
  // 11/8 critic60 本能寺（常識）：主が討たれた戦では「組の兵」を褒美の列に出さない（誰が付いて来るのか分からない）
  if (men > 0 && !['honnoji'].includes(BATTLES[r.battleIndex]?.id)) rows.push({ ic: 'men', k: '預かる組', v: `${SAIDAI}${men}人${menUp > 0 ? `（＋${menUp}）` : ''}` });
  // 何から何になったか（kaito 11/2 P「足軽 → 足軽組頭」）
  if (r.promoted) { const n0 = r.rankNameBefore || RANKS[before]?.name || '', n1 = r.rankNameAfter || RANKS[after]?.name || ''; rows.push({ face: G.name || '自分', self: true, k: '出世', v: n0 === n1 && RANKS[after]?.squad ? `${n1}（${RANKS[after].squad}人の組頭）` : `${n0} → ${n1}` }); }   // 11/9 森部：名が同じ時は「足軽 → 足軽」にしない
  const hy = G.hyojoLog && G.hyojoLog.at === G.battle ? G.hyojoLog : null;
  if (hy && hy.k === 'hire') { const k = (G.kerai || [])[(G.kerai || []).length - 1]; if (k && k.name) rows.push({ face: k.name, k: '武将加入', v: k.name }); }
  const gear = hy && hy.k === 'gear' ? String(hy.msg || '').replace(/を賜った$/, '') : (r.granted || []).map((id) => ITEMS[id]?.name).filter(Boolean)[0];
  if (gear) rows.push({ ic: 'sword', k: '特別装備', v: gear });
  // 11/8 critic60 稲葉山（常識）：負けた時は褒美・兵の増え・品物を出さない（得た銭と戦功だけ）
  if (lost) rows.splice(0, rows.length, ...rows.filter((x) => x.ic === 'coin' || x.ic === 'flag' || x.kill));
  const rowHtml = rows.map((x) => `<li>${x.face ? `<canvas class="rs-face" width="64" height="64" data-rs-face="${esc(x.face)}"${x.self ? ' data-rs-self="1"' : ''} aria-hidden="true"></canvas>` : `<i class="rs-ic">${RS_ICON[x.ic]}</i>`}<span>${esc(x.k)}${x.face || x.ic === 'sword' ? '：' : '　'}<b>${esc(x.v)}</b></span></li>`).join('');
  // 11/8 critic60 佐和山（五1・常識）：負けの札に「敗北」だけで、何で負けたか分からなかった。大きな字の下に負けたわけを一行
  // 11/8 critic60（五6・長島ほか七戦）：画面は一枚だけ前に。勝ちの札の後ろへ次の戦の絵の札をはみ出させない
  const thumb = '';
  const foughtSec = Math.max(0, Math.round(r.takenSec ?? r.stats?.time ?? 0));
  // ③ 題と下の一行：戦の定義（落城の言葉・def の winWord）→ 結末の表。⑤ 試しの戦は増えない金・戦功の行を並べない。⑧ 二つの点に名を付ける
  const bid = BATTLES[r.battleIndex]?.id, ow = K1756C4 ? (r.midashi || OWARI[bid]) : null;
  const trial = K1756C4 && ATO && G.practice === true && !G.lord;
  let rowsOut = rowHtml, rewHead = lost ? '得た物' : '褒美';
  if (K1756C4) {
    if (trial) { rowsOut = rows.filter((x) => x.kill || x.ic === 'men').map((x) => `<li><i class="rs-ic">${RS_ICON[x.ic]}</i><span>${esc(x.k)}　<b>${esc(x.v)}</b></span></li>`).join(''); rewHead = '働き'; }
    else rowsOut = rowsOut.replace('<span>戦功　', `<span>${isEn() ? 'Grade merit' : '評定の戦功'}　`);
  }
  // K1886 甲9：携帯の横は、中の列の下の「上官の評価・次に起きる事」が釦の帯に隠れた（右の列は位の点の下が空く）→ 右の列へ。?k1886=0 で前
  const side = !/[?&]k1886=0(&|$)/.test(globalThis.location?.search || '') && !!globalThis.matchMedia?.('(orientation: landscape) and (max-height: 520px)').matches;
  let tg = resultRow(r.tegara, RANK_CEIL.slice((r.battleIndex ?? -1) + 1));
  if (K1756C4) tg = trial ? '' : tg.replace('<span class="sum">＝ ', `<span class="sum">${isEn() ? 'Rank merit ' : '位の点 '}＝ `);
  return `${K1916B && three.length <= 6 ? K1916CSS : ''}<div class="rs-wrap"><section class="rs-card${K1916B && three.length <= 6 ? ' k1916b' : ''}${K1756C4 ? ' k1756' : ''}${lost ? ' lost' : ''}${(globalThis.__k71off ? globalThis.__k71off('k1444a8') : true) ? '' : ' k1444a8'}" aria-label="${esc(r.battle || '')}の結果">
    <div class="rs-fb" id="rs-fb-slot"></div>
    <h2 class="rs-title">${lost ? '敗北' : ow ? esc(tr(ow[0])) : BATTLES[r.battleIndex]?.winWord ? BATTLES[r.battleIndex].winWord : BATTLES[r.battleIndex]?.id === 't03_komaki' ? '小牧の対陣、膠着' : BATTLES[r.battleIndex]?.id === 't12_odawara' ? '小田原城、開城' : DUTY.has(BATTLES[r.battleIndex]?.id) || outcomeLines(BATTLES[r.battleIndex]?.id, true) ? '務めを果たした' : '合戦に勝利'}</h2>${lost ? `<p class="rs-clear">${r.downInfo ? '' : whyIcon(r.failureReason)}${esc(r.downInfo ? 'あなたが討たれた' : String(r.failureReason || '任務を果たせなかった').split(/[。！？\n]/)[0])}</p>` : ow ? (ow[1] ? `<p class="rs-clear">${esc(tr(ow[1]))}</p>` : '') : `<p class="rs-clear">${BATTLES[r.battleIndex]?.winWord && BATTLES[r.battleIndex]?.victoryCaption ? BATTLES[r.battleIndex].victoryCaption : BATTLES[r.battleIndex]?.id === 't03_komaki' ? '二重堀を守り、三河への中入りへ' : BATTLES[r.battleIndex]?.id === 't12_odawara' ? '北条氏直が降伏' : BATTLES[r.battleIndex]?.id === 'k04_kuisegawa' ? '西軍の勝利　有馬の陣へ生還' : DUTY.has(BATTLES[r.battleIndex]?.id) ? '生きて戦を終えた' : '敵を退けた'}</p>`}${histRow(BATTLES[r.battleIndex]?.id, !lost)}${starRow}
    <p class="rs-clear">戦った時間　${Math.floor(foughtSec / 60)}分${String(foughtSec % 60).padStart(2, '0')}秒</p>${ATO && G.practice === true && !G.lord ? `\n    <p class="rs-clear rs-trial">${K1756C4 ? tr(K1756W.trial) : TRIAL_NOTE}</p>` : ''}
    <div class="${K1756C4 ? (three.length > 8 ? 'rs-3 many' : 'rs-3') : 'rs-cols'}">
      <ul class="rs-goals" aria-label="目標 ${three.length}つのうち ${nOn}つを果たした">${three.map((g) => `<li class="${g.on ? 'on' : ''}"><i class="rs-star" role="img" aria-label="${g.on ? '果たした' : g.bad ? 'ここで負けた' : 'まだ'}">${g.bad ? RS_GLASS : RS_STAR}</i><span>${rsGoalText(ninmuMap(g.t, scenarioKey() + ':' + BATTLES[r.battleIndex]?.id))}${g.note ? `<small>${esc(tr(g.note))}</small>` : ''}</span></li>`).join('')}</ul>
      ${K1756C4 ? '<div class="rs-mid">' : ''}<div class="rs-rew" style="${rewMonBg(r)}"><h3>${rewHead}</h3><ul>${rowsOut}</ul></div>
    ${K1756C4 ? `${side ? '' : rsAfterHtml(G, r, lost)}</div><div class="rs-rest">${tg}${side ? rsAfterHtml(G, r, lost) : ''}${squadFateHtml(r)}</div></div>` : `</div>
    ${tg}
    ${squadFateHtml(r)}
    ${rsAfterHtml(G, r, lost)}`}
    <div class="rs-btns" id="ev-actions"></div><div id="rs-retry-cf"></div>
  </section>${thumb}</div>`;
}
// 歴史で負ける戦：合戦結果と任務結果を分けて二行（battle_outcome.js・kaito 11/8）
function histRow(id, done) {
  let L = outcomeLines(id, done);
  // 12/28 K1756 O2（文句表のまとめ 2-1 野田・福島「浅瀬で討たれたのに、終わりの札は『本願寺の挙兵で織田軍が撤退』。起きていない事を言う」）：
  //   負けた札は戦の途中で終わっているので、史実の合戦結果の行を出さず任務結果の一行だけにする（字を削る方）。既定で入（kaito 12/29 K1794・?k1756o2=0 で前）
  if (L && !done && (typeof location === 'undefined' || !/[?&]k1756o2=0(&|$)/.test(location.search))) L = L.slice(1);
  return L ? `<p class="rs-clear rs-hist">${L.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : '';
}
// 顔の絵（墨の地に、髷・眉・目・肩の胴）。名から少しずつ変える
function drawRsFace(cv) {
  const g = cv.getContext('2d'); if (!g) return;
  const name = cv.dataset.rsFace || '';
  let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const W = cv.width, u = W / 64;
  const bg = g.createLinearGradient(0, 0, 0, W); bg.addColorStop(0, '#3a2f22'); bg.addColorStop(1, '#16110c');
  g.fillStyle = bg; g.fillRect(0, 0, W, W);
  // 胴（鎧の肩）
  g.fillStyle = '#231b14'; g.beginPath(); g.moveTo(4 * u, 64 * u); g.quadraticCurveTo(8 * u, 44 * u, 32 * u, 42 * u); g.quadraticCurveTo(56 * u, 44 * u, 60 * u, 64 * u); g.fill();
  g.strokeStyle = '#9a7c3e'; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(10 * u, 56 * u); g.quadraticCurveTo(32 * u, 48 * u, 54 * u, 56 * u); g.stroke();
  // 首と顔
  const skins = ['#c99a74', '#b9875f', '#d2a882', '#a97a55'];
  const sk = skins[h % skins.length];
  g.fillStyle = sk; g.fillRect(27 * u, 36 * u, 10 * u, 8 * u);
  const fg = g.createRadialGradient(29 * u, 24 * u, 2 * u, 32 * u, 28 * u, 15 * u); fg.addColorStop(0, sk); fg.addColorStop(1, '#6e4a30');
  g.fillStyle = fg; g.beginPath(); g.ellipse(32 * u, 28 * u, 11 * u, 13.5 * u, 0, 0, Math.PI * 2); g.fill();
  // 髪と髷
  g.fillStyle = '#15110d'; g.beginPath(); g.ellipse(32 * u, 18 * u, 11.5 * u, 6 * u, 0, Math.PI, 0); g.fill();
  g.fillRect(29 * u, 8 * u, 6 * u, 5 * u);
  g.fillRect(20.5 * u, 17 * u, 3 * u, 9 * u); g.fillRect(40.5 * u, 17 * u, 3 * u, 9 * u);
  // 眉・目・口
  g.strokeStyle = '#1a120c'; g.lineWidth = 1.8 * u; g.lineCap = 'round';
  const tilt = (h >> 3) % 3;
  g.beginPath(); g.moveTo(25 * u, (24 + tilt * 0.5) * u); g.lineTo(30 * u, 23 * u); g.moveTo(34 * u, 23 * u); g.lineTo(39 * u, (24 + tilt * 0.5) * u); g.stroke();
  g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(26 * u, 28 * u); g.lineTo(29.5 * u, 28 * u); g.moveTo(34.5 * u, 28 * u); g.lineTo(38 * u, 28 * u); g.stroke();
  g.strokeStyle = '#5a3424'; g.beginPath(); g.moveTo(29 * u, 36 * u); g.lineTo(35 * u, 36 * u); g.stroke();
  // 髭（名によって）
  if ((h >> 5) % 3 === 0) { g.strokeStyle = '#1f1711'; g.lineWidth = 1.6 * u; g.beginPath(); g.moveTo(28 * u, 34 * u); g.quadraticCurveTo(32 * u, 32.5 * u, 36 * u, 34 * u); g.stroke(); }
}
const RS_CSS = `<style>
  .ev2 .rs-wrap { position: relative; margin: 4px 0 12px; }
  /* 和紙の皺の肌（ambientCG Paper005・CC0。docs/CREDITS.md）を漆の札にごく薄く重ねる */
  .ev2 .rs-card::before { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0;
    background: url(${new URL('../assets/tex/washi_grain.jpg', import.meta.url).href}) center / 256px; opacity: .14; mix-blend-mode: overlay; }
  .ev2 .rs-card > * { position: relative; z-index: 1; }
  .ev2 .rs-wrap.has-next { padding-right: 64px; }
  .ev2 .rs-card { position: relative; z-index: 1; padding: 10px 14px 12px; border: 1px solid rgba(var(--iro-kin-c,214,178,98),.75); border-radius: 6px; background: radial-gradient(120% 90% at 50% 0%, rgba(var(--iro-kin-5-c,120,84,40),.35), transparent 60%), linear-gradient(180deg, var(--iro-sumi-2,#1d1610), var(--iro-sumi-0,#0f0b08)); box-shadow: inset 0 0 0 1px rgba(0,0,0,.6), inset 0 0 24px rgba(0,0,0,.7), 0 0 18px rgba(var(--iro-kin-c,194,162,90),.18); }
  .ev2 .rs-title { margin: 0 0 8px; text-align: center; font-family: var(--display); font-weight: 800; letter-spacing: .12em; font-size: clamp(30px, 7.2vh, 52px); line-height: 1.15; background: linear-gradient(180deg, var(--iro-kin-1,#fff1c4) 0%, var(--iro-kin-2,#e6bf62) 45%, var(--iro-kin-4,#a87a2c) 100%); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 2px 3px rgba(0,0,0,.8)); }
  .ev2 .rs-clear { margin: -4px 0 4px; text-align: center; font-family: var(--display); font-size: 17px; letter-spacing: .3em; color: var(--iro-washi,#f3e2b4); }
  .ev2 .rs-hist { font-size: 15px; letter-spacing: .12em; line-height: 1.5; }
  .ev2 .rs-hist span { display: block; }
  /* 11/18 k365-cloud-48：歴史で負ける戦（長久手ほか）は二行が増え、844×390 で三つのボタンが画面の下へ外れて押せなかった。低い画面では二行を一行に並べる */
  @media (max-height: 460px) { .ev2 .rs-hist span { display: inline; } .ev2 .rs-hist span + span::before { content: '／'; margin: 0 .4em; } html body #screen .eval.ev2 .rs-goals li { min-height: 26px; } html body #screen .eval.ev2 .rs-cols { grid-template-columns: 3fr 2fr; } }
  .ev2 .rs-stars { display: flex; justify-content: center; gap: 6px; margin: 0 0 8px; }
  .ev2 .rs-stars i { width: 34px; height: 34px; }
  .ev2 .rs-stars svg { width: 100%; height: 100%; fill: var(--iro-sumi-4,#3a3226); stroke: var(--iro-kin-4,#8a7340); stroke-width: .8; }
  .ev2 .rs-stars i.on svg { fill: var(--iro-kin-2,#e4b951); stroke: var(--iro-kin-1,#fff0b8); filter: drop-shadow(0 0 5px rgba(var(--iro-kin-2-c,228,185,81),.7)); }
  @media (max-height: 500px) { .ev2 .rs-clear { font-size: 14px; margin: -2px 0 2px; } .ev2 .rs-stars { margin-bottom: 4px; } .ev2 .rs-stars i { width: 24px; height: 24px; } }
  .ev2 .rs-card.lost .rs-title { background: linear-gradient(180deg, var(--iro-washi,#e8d6c6) 0%, var(--iro-kin,#b7a089) 55%, var(--iro-kin-4,#7a6656) 100%); -webkit-background-clip: text; background-clip: text; }
  .ev2 .rs-fate { margin: 8px 0 0; padding: 6px 12px; border: 1px solid rgba(var(--iro-kin-c,194,162,90),.4); border-radius: 4px; background: rgba(var(--iro-sumi-0-c,8,6,4),.55); }
  .ev2 .rs-fate ul { margin: 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: max(15px, calc(15px * var(--text-scale, 1))); color: var(--washi); }
  .ev2 .rs-fate li.dead { color: var(--iro-shu-2,#e38a74); }
  /* 11/18 クラウド（墨俣の後 874×402）：配下の生死の行が入ると、下の釦（城下へ・次の戦へ）が画面の下に二歩はみ出した。携帯の横では行と枠の間を詰める */
  /* K516 12/12：携帯の横（高さ500以下）で目標が6つ並ぶと下の釦に重なる。目標の欄を広げて字と間を詰める */
  @media (max-height: 500px) { .ev2 .rs-cols { grid-template-columns: 1.7fr 1fr; gap: 8px; } .ev2 .rs-goals { gap: 2px; padding: 4px 10px; } .ev2 .rs-goals li { min-height: 26px; gap: 8px; font-size: 13px; line-height: 1.2; } .ev2 .rs-star { width: 20px; height: 20px; } .ev2 .rs-rew { padding: 4px 10px; } .ev2 .rs-rew li { min-height: 26px; font-size: 13px; } }
  @media (max-height: 500px) { .ev2 .rs-fate { margin-top: 4px; padding: 2px 10px; } .ev2 .rs-wrap { margin: 2px 0 6px; } .ev2 .rs-card { padding-top: 6px; padding-bottom: 8px; } }
  .ev2 .rs-fate .rs-new { margin: 4px 0 0; font-size: max(15px, calc(15px * var(--text-scale, 1))); color: var(--iro-kin-2,#e6c879); }
  .ev2 .rs-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .ev2 .rs-goals, .ev2 .rs-rew { margin: 0; padding: 8px 12px; list-style: none; border: 1px solid rgba(var(--iro-kin-c,194,162,90),.4); border-radius: 4px; background: rgba(var(--iro-sumi-0-c,8,6,4),.55); }
  .ev2 .rs-goals { display: flex; flex-direction: column; justify-content: center; gap: 4px; }
  .ev2 .rs-goals li { display: flex; align-items: center; gap: 10px; min-height: 36px; font-size: max(14px, calc(15px * var(--text-scale, 1))); color: var(--washi-dim); }
  .ev2 .rs-goals li span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .ev2 .rs-goals li.on { color: var(--washi); }
  .ev2 .rs-star { flex: none; width: 26px; height: 26px; }
  .ev2 .rs-star svg { width: 100%; height: 100%; fill: none; stroke: var(--iro-sumi-5,#6b604f); stroke-width: 1.6; }
  .ev2 .rs-goals li.on .rs-star svg { fill: var(--iro-kin-2,#e4b951); stroke: var(--iro-kin-1,#fff0b8); stroke-width: .8; filter: drop-shadow(0 0 4px rgba(var(--iro-kin-2-c,228,185,81),.6)); }
  .ev2 .rs-rew h3 { margin: 0 0 4px; font-family: var(--display); font-size: max(15px, calc(16px * var(--text-scale, 1))); color: var(--iro-kin-2,#e6c879); letter-spacing: .1em; }
  .ev2 .rs-rew ul { margin: 0; padding: 0; list-style: none; }
  .ev2 .rs-rew li { display: flex; align-items: center; gap: 10px; min-height: 30px; font-size: max(14px, calc(15px * var(--text-scale, 1))); }
  .ev2 .rs-rew li b { font-weight: 700; color: var(--washi); }
  .ev2 .rs-ic { flex: none; width: 22px; height: 22px; color: var(--iro-kin-2,#e4b951); display: inline-flex; }
  .ev2 .rs-ic svg { width: 100%; height: 100%; }
  .ev2 .rs-face { flex: none; width: 34px; height: 34px; border: 1px solid rgba(var(--iro-kin-c,194,162,90),.7); border-radius: 3px; }
  .ev2 .rs-fb { position: absolute; top: 6px; right: 8px; z-index: 2; }
  .ev2 .rs-fb:empty { display: none; }
  html body #screen .eval.ev2 .rs-card #ev-actions { display: flex; flex-wrap: nowrap; justify-content: center; gap: 12px; width: auto; margin: 10px 0 0; }
  html body #screen .eval.ev2 .rs-card #ev-actions > .btn { flex: 0 1 240px; min-width: 0; min-height: 48px; margin: 0; font-size: max(16px, calc(17px * var(--text-scale, 1))); }
  html body #screen .eval.ev2 .rs-card #ev-actions > .rs-again { background: linear-gradient(180deg, var(--iro-sumi-3,#2a2520), var(--iro-sumi,#16120e)); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.55); color: var(--washi); }
  html body #screen .eval.ev2 .rs-card #ev-actions > .rs-next { background: linear-gradient(180deg, var(--iro-shu-4,#8e2a1d), var(--iro-shu-5,#5a160e)); border: 1px solid var(--iro-shu,#d0553a); color: var(--iro-washi-0,#fff3e2); }
  .ev2 .rs-thumb { position: absolute; z-index: 0; right: 0; top: 50%; transform: translateY(-50%); width: 120px; height: 58%; border: 1px solid rgba(var(--iro-kin-c,214,178,98),.8); border-radius: 6px 0 0 6px; overflow: hidden; background: var(--iro-sumi,#1a140e); cursor: pointer; box-shadow: 0 0 14px rgba(var(--iro-kin-c,194,162,90),.3); }
  .ev2 .rs-thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .9; }
  .ev2 .rs-thumb b { position: absolute; left: 0; right: 6px; bottom: 6px; text-align: right; font-family: var(--display); font-size: max(13px, calc(14px * var(--text-scale, 1))); color: var(--iro-washi-0,#fff3e2); text-shadow: 0 1px 3px #000, 0 0 6px #000; white-space: nowrap; overflow: hidden; }
  /* 結果はこの札だけ（kaito 11/2 P：詳しい記録・助言・手柄・史実・一言・戦果の札は出さない） */
  html body #screen .eval.ev2 .ev-body > :not(.rs-wrap), html body #screen .eval.ev2 .ev-actbar { display: none !important; }
  html body #screen .eval.ev2 .rs-card #ev-actions > .rs-home { background: linear-gradient(180deg, var(--iro-sumi-3,#2a2520), var(--iro-sumi,#16120e)); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.55); color: var(--washi); }
  html body #screen .eval.ev2 .rs-card .fb-note { margin: 6px 0 0 !important; }
  html body #screen .eval.ev2 .rs-card .fb-note a { min-height: 44px !important; font-size: 13px; }
  /* K1916（12/31）：パソコンの勝ち負けの札の［ホームへ戻る］［飛ばして次の戦へ］（15px）と感想の行（13px・釦との間 6px）。?k1916p=0 で前 */
  ${/[?&]k1916p=0(&|$)/.test(globalThis.location?.search || '') ? '' : '@media (min-width:1100px) and (min-height:600px) { html body #screen .eval.ev2 .rs-card #ev-actions > .btn.btn.btn { font-size: 18px !important; white-space: nowrap !important; letter-spacing: .02em !important; padding-left: 4px !important; padding-right: 4px !important; } html body #screen .eval.ev2 .rs-card .fb-note.fb-note { margin-top: 10px !important; } html body #screen .eval.ev2 .rs-card .fb-note.fb-note a { font-size: 18px; } }'}
  .ev2 details.rs-old > summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; color: var(--washi-dim); }
  @media (max-height: 460px) {
    .ev2 .rs-card { padding: 6px 12px 8px; }
    .ev2 .rs-title { font-size: 34px; margin-bottom: 4px; }
    .ev2 .rs-goals li { min-height: 30px; }
    .ev2 .rs-rew li { min-height: 26px; }
    .ev2 .rs-goals, .ev2 .rs-rew { padding: 4px 10px; }
    html body #screen .eval.ev2 .rs-card #ev-actions { margin-top: 6px; }
    html body #screen .eval.ev2 .rs-card #ev-actions > .btn { min-height: 44px; }
    html body #screen .eval.ev2 .rs-card #ev-actions.k729more::before { content: '▼'; position: absolute; left: 0; right: 0; bottom: 100%; height: 26px; line-height: 34px; text-align: center; font-size: 14px; color: var(--iro-kin-2,#e6c879); background: linear-gradient(transparent, var(--iro-sumi,#110d09)); pointer-events: none; }
    /* 12/04 K728 F24（織田編を「次の戦へ」で頭から通した・874×402）：行が多い結果の札（手取川＝合戦結果の行が二段）で、三つの釦が画面の下へ 8px はみ出した（844×390 は 20px）。
       携帯の横では釦の行を札の送りの下端に貼り付け、どの戦の後も「次の戦へ」が画面の内に全部見えるようにする（上の行は今まで通り送って読める） */
    html body #screen .eval.ev2 .rs-card #ev-actions { position: sticky; bottom: 0; z-index: 3; padding: 4px 0 2px; background: var(--iro-sumi,#110d09); box-shadow: 0 -16px 14px -2px var(--iro-sumi,#110d09); }   /* テスターB：下の行が釦の裏に切れる → 薄れて「下に続く」が分かる */
  }
  /* テスターA の A8：844×390 で下の行が釦の帯に隠れた。保存しました・感想は見出しの左右の角へ、星と行は詰める（?try=1・?k1444a8=0 で前） */
  @media (max-height: 460px) and (min-width: 700px) {
    html body #screen .eval.ev2 .rs-card.k1444a8 > .vf-saved { position: absolute; top: 4px; left: 10px; margin: 0; }
    html body #screen .eval.ev2 .rs-card.k1444a8 > .fb-note { position: absolute; top: 0; right: 6px; margin: 0 !important; max-width: 190px; }
    html body #screen .eval.ev2 .k1444a8 .rs-title { font-size: 24px; margin: 0; line-height: 1.1; }
    html body #screen .eval.ev2 .k1444a8 .rs-clear { margin: 0; line-height: 1.25; font-size: 13px; }
    html body #screen .eval.ev2 .k1444a8 .rs-stars { margin: 0; }
    html body #screen .eval.ev2 .k1444a8 .rs-stars i { width: 13px !important; height: 13px !important; }
    html body #screen .eval.ev2 .k1444a8 .rs-stars { min-height: 0; height: 13px; }
    html body #screen .eval.ev2 .k1444a8 .rs-goals { gap: 0; padding-block: 2px; }
    html body #screen .eval.ev2 .k1444a8 .rs-goals li span { line-height: 1.15; }
    html body #screen .eval.ev2 .k1444a8 .rs-rew { padding-block: 0; }
    html body #screen .eval.ev2 .k1444a8 .rs-rew h3 { margin: 0; font-size: 13px; line-height: 1.2; }
    html body #screen .eval.ev2 .k1444a8 .rs-rew li { min-height: 19px !important; line-height: 1.15; }
    html body #screen .eval.ev2 .k1444a8 .rs-ic { width: 17px; height: 17px; }
    html body #screen .eval.ev2 .k1444a8 .rs-rew li b { font-size: 13px; }
    html body #screen .eval.ev2 .rs-card.k1444a8 { padding-block: 2px 4px; }
    html body #screen .eval.ev2 .rs-card.k1444a8 #ev-actions { padding: 0; }
    html body #screen .eval.ev2 .k1444a8 .rs-after { margin-top: 3px; }
    html body #screen .eval.ev2 .k1444a8 .rs-goals li, html body #screen .eval.ev2 .k1444a8 .rs-rew li { min-height: 21px; font-size: 12px; }
    html body #screen .eval.ev2 .k1444a8 .rs-star { width: 16px; height: 16px; }
    html body #screen .eval.ev2 .k1444a8 .rs-face { width: 24px; height: 24px; }
    html body #screen .eval.ev2 .k1444a8 .rs-fate { margin-top: 3px; padding-block: 1px; }
    html body #screen .eval.ev2 .k1444a8 .rs-fate ul { font-size: 13px; }
    html body #screen .eval.ev2 .rs-card.k1444a8 #ev-actions { margin-top: 2px; }
  }
  @media (max-width: 560px) { .ev2 .rs-cols { grid-template-columns: 1fr; } .ev2 .rs-wrap.has-next { padding-right: 0; } .ev2 .rs-thumb { display: none; } }
  ${ATO ? `/* 携帯の横：「次に起きる事」は「…」で切らずに折る（開いて読む道が無かった） */
  @media (orientation: landscape) and (max-height: 520px) { html body #screen .ev2 .rs-after .rs-nx dd { display: block; white-space: normal; overflow: visible; text-overflow: clip; }
  @media (orientation: landscape) and (max-height: 520px) { html body #screen .ev2 .rs-after .rs-nx dd span + b { margin-left: 8px; } }   /* K1559 の写真で見つけた：折れる形にすると「次の戦」と戦の名がくっついた */
    html body #screen .ev2 .rs-card .rs-after { margin-bottom: 14px; } }   /* 釦の帯の上の影（16px）が、折った二行目に掛からないように */
  /* 英語の長い目標は二行で切れるので四行まで（札は縦に送れる） */
  html[lang="en"] body #screen .eval.ev2 .rs-goals li span { -webkit-line-clamp: 4; line-clamp: 4; }
  .ev2 .rs-clear.rs-trial { margin: 0 0 4px; font-size: 13px; letter-spacing: .05em; line-height: 1.4; }` : ''}
</style>${K1756CSS}`;

// K1465・④（テスターB 12/25「下の『新規配属』『上官の評価』が釦の裏に切れる」）：背の低い画面で釦の行の下にまだ読む物がある間だけ、釦の上に下向きの印を出す（?try=1 の裏・?k729more=0 で前）
function moreBelow(screen) {
  const bar = screen?.querySelector?.('#ev-actions'); if (!bar) return;
  let sc = bar.parentElement;
  while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
  if (!sc) return;
  const mark = () => { const last = screen.querySelector('.rs-card'); bar.classList.toggle('k729more', !!last && sc.scrollTop < sc.scrollHeight - sc.clientHeight - 4 && [...last.querySelectorAll('.rs-after, .rs-fate, .rs-cols')].some((e) => e.getBoundingClientRect().bottom > bar.getBoundingClientRect().top + 2)); };
  sc.addEventListener('scroll', mark, { passive: true });
  for (const t of [60, 500, 1500]) setTimeout(mark, t);
}

// K1848：終わりの札の任務の行も、右上の札と同じ折れ目（ninmu10.js の oreme）で折る。<wbr> と keep-all なので、枠が広い時は一行のまま
const rsGoalText = (t) => { const p = K1848 && !isEn() ? oreme(t, '', 11) : null; return p ? `<b class="k1848l">${p.map(esc).join('<wbr>')}</b>` : bun(t); };
export function evalScreen(G, r, actions) {
  // 勝鬨の札を評定へ持ち越さず、画面を一枚にする。
  document.getElementById('victory-card')?.remove();
  const lost = !r.mainDone || !!r.downInfo;
  // 1/02 ?shop_map=1（既定は切）：墨俣を勝った後に一度だけ「美濃を取りに行く」の札（docs/specs/shop_map_0102.md）
  if (!lost && /[?&]shop_map=1(&|$)/.test(location.search) && scenarioKey() === 'oda') import('./shop_map.js').then((m) => m.fudaAfterWin(BATTLES[r.battleIndex]?.id)).catch(() => {});
  const fullResult = offerFull() && !fullResultDismissed && scenarioKey() === 'oda' && BATTLES[r.battleIndex]?.id === FREE_END;
  const firstBattle = BATTLES[r.battleIndex]?.id === 'okehazama';
  const deedWord = (l) => l.pts < 0 ? '差し引き' : l.pts === 0 ? '加点なし' : l.big ? '大手柄' : '手柄';
  const previousSpoil = G._spoilPrev?.bond || G.horseBonds?.bundori || (G.horse?.id === 'bundori' ? G.horse : null);
  const spoilReplace = !!(r.spoilHorse && (G.horses || []).includes('bundori') && !G._spoilPrev);
  const gradeWord = r.grade === '丙' && r.mainDone ? '働き不足' : GRADE_WORD[r.grade];
  const mainOutcome = r.mainDone && BATTLES[r.battleIndex]?.id === 'kanegasaki' && !G.lord ? 'しんがりを果たした' : '任務を果たした';
  const categoryHelp = !evalCategoriesExplained;
  evalCategoriesExplained = true;
  // 戦の後の会話は結果の画面に挟まない（kaito 11/2 P：結果はボタン三つだけ。会話は戦の後の場面 talk_scene で済ませる）
  const talks = [];
  void battleTalk;
  const squadLine = r.lines.find((l) => /部下生存率/.test(l.label));
  const hadSquad = r.stats?.squad != null ? r.stats.squad > 0 : squadLine ? true : r.rankBefore >= 1;
  const t0 = 0.3;
  // 大事な物（敵将撃破・特別戦功）だけを大きく
  const bigs = r.lines.filter((l) => l.big);
  const bigHtml = bigs.map((l, i) => `<div class="ev-big" style="animation-delay:${t0 + i * 0.35}s"><span class="sb">${l.label === '敵武将撃破' ? '討' : '功'}</span><div><small>${l.label === '敵武将撃破' ? '敵 将 撃 破' : '特 別 戦 功'}</small><b>${esc(l.label === '敵武将撃破' ? l.detail : l.label)}</b></div><span class="p">${deedWord(l)} ${sgn(l.pts)}点</span></div>`).join('');
  const t1 = t0 + bigs.length * 0.35 + (bigs.length ? 0.3 : 0);
  // 四つの札
  const cats = r.cats || {};
  const cards = ['武', '任', '将', '忠'].map((c, i) => {
    const sum = cats[c] || { pts: 0, plus: 0, minus: 0 };
    const nt = catNotes(c, r, hadSquad);
    const [mk, cls] = nt.locked ? ['—', 'none'] : catMark(c, sum);
    const ref = CAT_INFO[c].ref;
    const w = Math.min(100, (sum.plus / ref) * 100), wm = Math.min(100, (-sum.minus / ref) * 100);
    const body = nt.locked ? `<p class="lk">${esc(nt.locked)}</p>`
      : (nt.good.slice(0, 1).map((g) => `<p class="g"><em>良し</em><span>${esc(g)}</span></p>`).join('') + nt.lack.slice(0, 1).map((g) => `<p class="l"><em>足りぬ</em><span>${esc(g)}</span></p>`).join('') + nt.neutral.map((g) => `<p class="lk">${esc(g)}</p>`).join('')) || '<p class="lk">この区分の加点・減点なし</p>';
    return `<div class="evc ${cls}" role="group" style="animation-delay:${t1 + i * 0.22}s" aria-label="${c}：${CAT_INFO[c].long}">
      <div class="evc-h"><span class="k">${c}</span><small>${CAT_INFO[c].long}</small><span class="evmk">${({ 上: '大手柄', 中: '手柄', 下: '小さな手柄', 欠: '差し引き', '—': '対象外・加点なし' })[mk]}</span><span class="p">${nt.locked ? '' : sgn(sum.pts)}</span></div>
      <i class="evc-bar"><b style="width:${w}%"></b>${wm ? `<s style="width:${wm}%"></s>` : ''}</i>${body}${nt.good.length > 1 || nt.lack.length > 1 ? `<details><summary style="min-height:44px;cursor:pointer">ほかの評価${Math.max(0, nt.good.length - 1) + Math.max(0, nt.lack.length - 1)}件を見る</summary>${nt.good.slice(1).map((g) => `<p class="g"><em>良し</em><span>${esc(g)}</span></p>`).join('')}${nt.lack.slice(1).map((g) => `<p class="l"><em>足りぬ</em><span>${esc(g)}</span></p>`).join('')}</details>` : ''}</div>`;
  }).join('');
  // 絵巻が開いたら、すぐ戦功を数え上げる（細かな札は「くわしく見る」の中）
  const delay = Math.max(0.9, t1 * 0.5);
  // 内訳（区分ごと。普段は畳んでおく）
  const ledger = ['武', '任', '将', '忠'].map((c) => {
    const ls = r.lines.filter((l) => (l.cat || '任') === c);
    if (!ls.length) return '';
    return `<div class="ev-cat"><i class="seal">${c}</i>${CAT_INFO[c].long}</div>` + ls.map((l) => `<div class="ln ${l.pts < 0 ? 'neg' : ''} ${l.big ? 'big' : ''} ${l.sp ? 'sp' : ''}"><span>${esc(narrate(l))}</span><span class="d">${esc(l.label)}${l.detail && narrate(l) !== l.detail ? `・${esc(l.detail)}` : ''}</span><span class="p">${deedWord(l)} ${sgn(l.pts)}点</span></div>`).join('');
  }).join('');
  const next = RANKS[G.rank + 1];
  const prevMerit = r.meritAfter - r.total;
  const progTarget = next ? next.min : r.meritAfter;
  // 526：昇進の四つの条件を、満たしたか一つずつ見せる
  const nx = RANKS[r.rankBefore + 1];
  const nViol = r.lines.filter((l) => l.label === '命令違反').length;
  const conds = !r.promoted && nx && r.reason ? [
    [r.meritAfter >= nx.min, '累計戦功', `${r.meritAfter} ／ ${nx.min}`],
    [r.superiorAfter >= 50, '上官の評価', `${r.superiorAfter} ／ 50`],
    [!!r.mainDone, '任務', r.mainDone ? '果たした' : '果たせず'],
    [nViol <= 2, '命令違反', `${nViol}回 ／ 2回まで`],
  ] : null;
  // 昇進の場面を先に見せた時（殿で遊ぶ時のほか）は、評価の中は一行だけにする
  const promoSeen = r.promoted && !G.lord;
  // この戦で上がれる身分の上限にいる時は、推挙の言葉ではなく「この戦ではここまで」と言う（807）
  const atCeil = r.mainDone && !r.promoted && !r.reason && nx;
  const bossName = (r.bossLine && r.bossLine[0]) || '上役';
  const recLine = atCeil ? `${bossName}「この戦で上がれるのはここまでじゃ。次の戦の働きを見ておる」` : r.recommend;
  // 昇進しなかった時の次の目当て（825）
  const aim = !r.promoted && nx && r.meritAfter < nx.min ? `「${nx.name}」の戦功条件まで あと ${nx.min - r.meritAfter}（任務・上官の評価も必要）` : '';
  const promo = lost ? '' : promoSeen
    ? `<div class="promo" style="animation-delay:${delay + 0.6}s"><div class="unl"><b>${esc((r.rankNameBefore || RANKS[r.rankBefore].name))} → ${esc((r.rankNameAfter || RANKS[r.rankAfter].name))}</b>　に取り立てられた${r.granted.length ? `（賜った物は城下の武具屋で着けている）` : ''}</div></div>`
    : r.promoted
    ? `<div class="promo" style="animation-delay:${delay + 0.6}s">
        <div class="lbl">昇　進</div>
        <div class="rk">${esc((r.rankNameBefore || RANKS[r.rankBefore].name))}<span class="arrow">→</span>${esc((r.rankNameAfter || RANKS[r.rankAfter].name))}</div>
        <div class="unl">できるようになった事：<b>${esc(r.unlock)}</b></div>
        ${r.granted.length ? `<div class="unl" style="margin-top:6px">殿から賜った物：${r.granted.map((id) => esc(ITEMS[id].name)).join('・')}（城下の武具屋で着けている）</div>` : ''}
        ${r.recommend ? `<div class="unl" style="margin-top:6px;color:var(--washi-dim)">${esc(r.recommend)}</div>` : ''}
      </div>`
    : `<div class="promo no" style="animation-delay:${delay + 0.6}s">
        <div class="lbl">${!r.mainDone ? '昇進はまだ。次の戦で任務を果たそう' : atCeil ? (/候補$/.test(nx.name) ? `${esc(nx.name.replace(/候補$/, ''))}に取り立てられる見込み（次の戦でも条件が必要）` : `${esc(nx.name)}の候補に名が挙がった`) : '昇進なし'}</div>
        <div class="unl" style="margin-top:8px">${!r.mainDone ? '任務を果たせなかった' : atCeil ? '次の戦でも任務・戦功・上官の評価の条件を満たす必要がある。昇進はまだ決まっていない' : esc(r.reason || 'この戦で上がれる身分の上限に達している')}</div>
        ${conds ? `<div class="ev-conds" aria-label="${esc(nx.name)}への条件">${conds.map(([ok, a, b]) => `<span class="${ok ? 'ok' : 'ng'}"><em>${ok ? '○' : '×'}</em>${a}<b>${esc(b)}</b></span>`).join('')}</div>` : ''}
        ${aim ? `<div class="unl" style="margin-top:6px">次の目当て：<b>${esc(aim)}</b></div>` : ''}
        ${recLine ? `<div class="unl" style="margin-top:6px;color:var(--washi-dim)">${esc(recLine)}</div>` : ''}
      </div>`;
  const st = r.stats || {};
  const mm = Math.floor((st.time || 0) / 60), ss = Math.floor((st.time || 0) % 60);
  // 組の生き残りは、戦功の「部下生存率」と同じ数（戦の終わりの数）で見せる。
  // 終わりの合図のあと引き上げるまでに討たれた者がいれば、それも書き添える（名簿からはその者が外れるため）
  const svLine = r.lines.find((l) => /部下生存率/.test(l.label));
  const svm = svLine && String(svLine.detail).match(/(\d+)\/(\d+)/);
  const svAlive = svm ? +svm[1] : st.squadAlive, svAll = svm ? +svm[2] : st.squad;
  const svAfter = svm && st.squadAlive != null && st.squadAlive < svAlive ? svAlive - st.squadAlive : 0;
  const svHtml = svAll ? `<span>組の生き残り<b>${svAlive}/${svAll}人</b></span>` : '';
  const best = r.best;
  const primary = actions.find((a) => a.primary);
  // 525：評定の目安（何割で何か・一つ上まであと何点か）
  let gNote = '';
  // 評定の目安：一文目で決まりを言い、数は小さな表に（983）
  const gTable = r.grade ? `<span class="ev-gtab">${GRADE_CUT.map(([g, k]) => `<span class="${g === r.grade ? 'on' : ''}">${g}<small>${GRADE_WORD[g]}</small><b>${Math.ceil(r.cap * k)}</b></span>`).join('')}</span>` : '';
  if (r.grade) {
    const cutTxt = GRADE_CUT.map(([g, k]) => `${g} ${Math.ceil(r.cap * k)}`).join('・');
    void cutTxt;
    if (!r.mainDone) gNote = '任務を果たせなかったので「丙」。任務を果たせば、戦功の多さで評定が上がる。';
    else {
      const i = GRADE_CUT.findIndex(([g]) => g === r.grade);
      const up = i < 0 ? GRADE_CUT[GRADE_CUT.length - 1] : GRADE_CUT[i - 1];
      gNote = up ? `任務を果たし、戦功の多さで評定が決まる。「${up[0]}（${GRADE_WORD[up[0]]}）」まで あと ${Math.max(1, Math.ceil(r.cap * up[1]) - r.total)}点。` : '任務を果たし、最上の評定を得た。';
    }
  }
  // 戦の結果は、討ち取り・手柄・家臣・知行の四つにそろえる。
  const ekFoes = [...new Set(r.lines.filter((l) => l.label === '敵武将撃破').map((l) => l.detail))];
  const ekAllDeeds = [...new Set([...bigs.filter((l) => l.label !== '敵武将撃破').map((l) => l.label), ...r.lines.filter((l) => !l.big && l.pts > 0 && !/部下生存率|部下の撃破/.test(l.label)).sort((a, b) => b.pts - a.pts).map(narrate)])];
  const ekDeeds = ekAllDeeds.slice(0, 3);
  const ekMen = svAll ? Array.from({ length: Math.min(svAll, 30) }, (_, i) => `<i class="${i < Math.round(svAlive * Math.min(svAll, 30) / svAll) ? '' : 'd'}"></i>`).join('') : '';
  const ekKerai = (r.keraiLines || []).map((x) => `${x.name}：${x.kills}人を討つ・${x.alive ? '無事' : '討死'}${x.growth ? `。手柄で育った（${x.growth}）` : ''}`);
  const land = r.landChange;
  const landDelta = land ? land.after - land.before : 0;
  const landHtml = land ? `<p>${land.before} → ${land.after}石</p><p class="ek-change">${landDelta > 0 ? `＋${landDelta}石 増えた` : landDelta < 0 ? `−${-landDelta}石 減った` : '増減なし'}</p>` : '<p class="none">この戦の知行の増減記録なし</p>';
  // 段2：城下で選んだ内政・家臣・外交が、この戦にどう効いたかを一行で（畳まずに見せる）
  const realmHot = (r.realmLines || []).find((l) => /討ち取った|寝返|加わらな|討死|出奔|援軍が加勢|仲が深まった|弱みが役に立った/.test(l));
  const ekRealm = realmHot ? `<p class="ek-realm"><b>城下の備え：</b>${esc(realmHot)}</p>` : '';
  const nextBattle = !lost && r.battleIndex != null ? BATTLES[r.battleIndex + 1] : null;
  const nextLore = nextBattle && LORE[nextBattle.id];
  // 背の低い画面（スマホ横）では、巻物の下まで送らなくても「次の戦」「昇進の見込み」が分かるよう、見出しのすぐ下に一行で出す
  const promoMini = lost ? '' : promoSeen || r.promoted ? `${esc((r.rankNameAfter || RANKS[r.rankAfter].name))}に取り立てられた`
    : atCeil ? `${esc((nx.name || '').replace(/候補$/, ''))}に取り立てられる見込み（次の戦でも条件が必要）`
    : '';
  const nextMini = (nextLore || promoMini) ? `<p class="ek-nextmini">${nextLore ? `<span>次の戦　<b>${esc(nextBattle.name)}</b></span>` : ''}${promoMini ? `<span class="pm">${promoMini}</span>` : ''}</p>` : '';
  // 見出しの下は理由と次の一言を一文ずつ。詳しい記録は下の内訳に残す。
  // 「！」など、かぎ括弧の中の印は文末に数えない。
  const oneSentence = (text) => (String(text).match(/^(?:「[^」\n]*」|『[^』\n]*』|[^。！？\n])+/u)?.[0] || '').trim() + '。';
  const failure = r.mainDone ? '戦功が次の評定の目安に届かなかった' : r.failureReason || '任務を果たせなかった';
  const nextTip = r.downInfo?.tip || (!r.mainDone ? '味方の旗のそばで、任務の札を先に果たそう' : r.advice || '任務と組の守りを大事にしよう');
  const rankNote = r.promoted ? 'この戦の後に昇進した' : G.rank >= (RANK_CEIL[r.battleIndex] ?? RANKS.length - 1) ? 'この戦で上がれる身分の上限に達した。戦功は累計に残る' : r.reason || '昇進には戦功・任務・上官の評価が必要';
  const emaki = `<section class="ek" aria-label="${esc(r.battle)}の戦功">${EK_SKY}<div class="ek-in">
    <div class="ek-h">${r.grade ? `<span class="ek-seal" role="img" aria-label="評定 ${r.grade}（${gradeWord}）">${r.grade}<small>${gradeWord}</small></span>` : ''}<div><small>戦功評価</small><h2>${esc(r.battle)}</h2></div></div>
    <p class="ek-failure"><b>${r.mainDone && !r.downInfo ? '勝ち' : '負け'}：${esc(oneSentence(r.outcomeReason || (r.downInfo ? 'あなたが討たれた' : r.mainDone ? mainOutcome : r.failureReason || '主の任務を果たせなかった')))}</b><br>次は：${esc(oneSentence(nextTip))}</p>
    ${r.tegara ? tegaraHtml(r.tegara) : `<p class="note">自分の手柄：倒した敵 ${r.stats?.kills ?? 0}人・指図 ${r.stats?.commands ?? 0}回</p>`}
    ${r.grade === '丙' ? `<p class="note">評定の理由：${esc(oneSentence(failure))}</p>` : `<p class="note">${esc(oneSentence(gNote || mainOutcome))}</p>`}
    ${nextMini}
    ${r.takenSec > 0 ? `<p class="note">かかった時間：${Math.floor(r.takenSec / 60)}分${String(r.takenSec % 60).padStart(2, '0')}秒</p>` : ''}
    <div class="ek-cols">
      <div class="ek-c"><b>討ち取った武将</b>${ekFoes.length ? `<p>${ekFoes.map(esc).join('<br>')}</p>` : '<p class="none">討ち取りなし</p>'}</div>
      <div class="ek-c"><b>手柄</b>${ekDeeds.length ? `<ul>${ekDeeds.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : '<p class="none">加点された手柄の記録なし</p>'}</div>
      <div class="ek-c"><b>家臣と組の働き</b>${ekKerai.length ? `<ul>${ekKerai.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : '<p class="none">家臣の働きの記録なし</p>'}${svAll ? `<small>組の生き残り ${svAlive}／${svAll}人</small>${svAfter ? `<table><caption>組の人数</caption><tbody><tr><th>戦の終わり</th><td>${svAlive}人</td></tr><tr><th>帰還時</th><td>${st.squadAlive}人</td></tr></tbody></table>` : ''}<span class="ek-men" aria-hidden="true">${ekMen}</span>` : ''}</div>
      <div class="ek-c"><b>知行の増減</b>${landHtml}</div>
    </div>
    <div class="ek-foot">${r.bossLine ? `<q><b>${esc(r.bossLine[0])}</b>${esc(r.bossLine[1])}</q>` : '<span></span>'}<span class="ek-t">戦功<strong id="ev-total">0</strong>褒美 ${esc(kanZeni(r.reward))}</span></div>
    ${ekRealm}
    ${nextLore ? `<p class="ek-next"><small>次の戦の心得</small>${esc(nextLore[1])}</p>` : ''}
  </div></section>`;
  const rel = (r.relChange || []).map((x) => `<p class="ev-rel"><b>${esc(REL_NAME[x.k] || x.k)}の覚え</b>${REL_KEYS.filter(([k]) => x.d[k]).map(([k, n]) => `<span class="${(k === 'wary' ? -x.d[k] : x.d[k]) > 0 ? 'up' : 'dn'}">${n} ${sgn(x.d[k])}（${x.after[k]}）</span>`).join('') || '<span>変わらず</span>'}</p>`).join('');
  const rsCard = resultCardHtml(G, r, lost, svAll ? { alive: svAlive, all: svAll } : null);
  const screen = show(`${EVAL_CSS}${RS_CSS}${K1339 ? '<style>.eval.k1339 details.ek-more{display:none}.eval.k1339 .rs-rew li:first-child b{font-size:1.5em}</style>' : ''}<div class="eval ev2${K1339 ? ' k1339' : ''}" data-no-glossary><div class="ev-body">
    ${rsCard}
    <details class="ek-more rs-old"><summary>くわしい記録</summary>
    ${emaki}
    </details>
    <div class="ev-ach-notices" aria-label="得た実績"></div>
    ${!r.mainDone && r.bossLine ? `<div class="ev-fail"><b>${r.taishoLost ? '殿を討たれた' : 'しくじり'}</b><p><span>${esc(r.bossLine[0])}</span>${isEn() ? '“' + esc(r.bossLine[1]) + '”' : '「' + esc(r.bossLine[1]) + '」'}</p></div>` : ''}
    <details class="ek-more"><summary>助言と昇進</summary>
    ${promo}
    ${(() => { const notes = ['武','任','将','忠'].map((c) => catNotes(c, r, hadSquad)); const good = notes.find((n) => n.good.length)?.good[0]; const lack = notes.find((n) => n.lack.length)?.lack[0]; return `<div class="histnote">${good ? `<p>良かったこと：${esc(good)}</p>` : ''}${lack ? `<p>次の課題：${esc(lack)}</p>` : ''}</div>`; })()}
    </details>
    ${r.spoilHorse ? `<div class="histnote" style="border-color:var(--kin)"><b>分捕った馬</b><br>${esc(r.spoilHorse.who)}の馬。${spoilReplace ? `持ち帰ると前の馬（${esc(previousSpoil?.name || previousSpoil?.from || '分捕り馬')}）と入れ替わる。持ち帰る釦で決めるまでは前の馬を残す` : '持ち帰って城下の馬屋に並べる'}${ladderStep(G) < 2 ? '（乗れるのは足軽大将から）' : ''}。<div class="row" style="margin:6px 0 0"><button class="btn small" id="ev-spoil" aria-pressed="${spoilReplace}">${spoilReplace ? '持ち帰る' : '置いていく'}</button></div><div id="ev-spoil-confirm"></div></div>` : ''}
    <details class="ek-more" id="ek-more"><summary>手柄・褒美・組の記録</summary>
    <p class="note">ほかの手柄 ${Math.max(0, ekAllDeeds.length - 3)}件と、評定の内訳を読めます。</p>
    ${(window.__game?.hud?.resultNotices || []).length ? `<div class="histnote"><b>戦で届いた大事な成果</b>${window.__game.hud.resultNotices.map((line) => `<p>${esc(line.text)}</p>`).join('')}</div>` : ''}
    ${gNote ? `<p class="ev-gnote">${esc(gNote)}${gTable}</p>` : ''}
    ${r.failureReason ? `<p class="note">理由：${esc(r.failureReason)}</p>` : ''}
    ${!lost ? `<p class="note">${esc(rankNote)}${r.total === 0 ? '。加点が減点を上回らず、戦功は零。' : ''}</p>` : r.total === 0 ? '<p class="note">加点が減点を上回らず、戦功は零。</p>' : ''}
    ${downHtml(r.downInfo)}
    ${bigs.length ? `<div class="ev-bigs">${bigHtml}</div>` : ''}
    <div class="evcs">${cards}</div>
    <div class="ev-sum" style="animation-delay:${delay}s"><div><div class="verdict">${esc(r.verdict)}</div>${r.bossLine ? `<p class="bossline"><b>${esc(r.bossLine[0])}</b>${isEn() ? '“' + esc(r.bossLine[1]) + '”' : '「' + esc(r.bossLine[1]) + '」'}</p>` : ''}</div>
      <div class="t"><small>合計戦功</small><strong>${r.total}</strong><em>${r.capped ? `上限${r.cap}に到達（計算上 ${r.raw}）` : `この戦の上限 ${r.cap}`}${r.prevTotal !== undefined ? `　前の戦より ${r.total - r.prevTotal >= 0 ? '+' : ''}${r.total - r.prevTotal}` : ''}</em></div></div>
    <div style="opacity:0;animation:ln .4s ease-out ${delay + 0.3}s forwards" class="ev-more-wrap">
      ${(r.realmLines || []).length ? `<p class="ev-rel"><b>知行と家中</b>${r.realmLines.map((l) => `<span>${esc(l)}</span>`).join('')}</p>` : ''}
      ${rel}
      <dl class="facts">
        <dt>褒美</dt><dd><style>.ev-pay summary{cursor:pointer;font-size:max(12px, calc(13px * var(--text-scale, 1)));color:var(--washi-dim);min-height:44px;display:flex;align-items:center}.ev-pay ul{list-style:none;margin:0 0 6px;padding:0;font-size:max(12px, calc(13px * var(--text-scale, 1)))}.ev-pay li{display:flex;justify-content:space-between;gap:16px;border-bottom:1px dashed var(--line);padding:3px 0}.ev-pay li small{color:var(--washi-dim);font-size:max(12px, calc(12px * var(--text-scale, 1)))}.ev-pay li b{font-weight:500;font-variant-numeric:tabular-nums}</style><span class="ev-purse" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5 Q12 8 16 5 L15 8 Q21 12 19 18 Q17 21 12 21 Q7 21 5 18 Q3 12 9 8 Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 8 H15" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="15" r="2.4" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="11.2" y="14.2" width="1.6" height="1.6" fill="currentColor"/></svg></span><b id="ev-kan">${zeni(0)}</b>（所持 ${zeni(G.kan)}）<small class="ev-eiraku">${esc(bossName)}より、永楽銭 ${kanZeni(r.reward)}を賜る</small>${(r.pay || []).length ? `<details class="ev-pay"><summary>褒美の内訳</summary><ul>${r.pay.map((l) => `<li><span>${esc(l.label)}${l.detail ? `<small>　${esc(l.detail)}</small>` : ''}</span><b>${l.kan < 0 ? '−' : '+'}${zeni(Math.abs(l.kan))}</b></li>`).join('')}</ul></details>` : ''}${r.tomoLeft ? `<br><small>給金が払えず、${esc(r.tomoLeft)}に暇を出した</small>` : ''}</dd>
        <dt>上官の評価</dt><dd>${r.superiorBefore} → ${r.superiorAfter}${!lost && r.superiorAfter < 50 ? '（50未満では昇進できない）' : ''}</dd>
        <dt>累計戦功</dt><dd>${prevMerit} → ${r.meritAfter}</dd>
        ${G.injured ? '<dt>負傷</dt><dd>重傷。城下へ戻れば癒える</dd>' : ''}
      </dl>
      ${next ? `<div class="ev-prog"><div class="lbl"><span>次の身分「${esc(next.name)}」まで</span><span><b class="ev-gain">今回 +${r.total}</b>　あと ${Math.max(0, next.min - r.meritAfter)}</span></div><i><s style="width:${Math.min(100, prevMerit / progTarget * 100)}%"></s><b id="ev-bar"></b></i></div>` : ''}
    </div>
    ${r.drillNote ? `<div class="histnote" style="border-color:var(--kin)"><b>稽古の成果</b><br>${esc(r.drillNote)}</div>` : ''}
    ${r.damageNote ? `<div class="histnote"><b>倒れた時の手掛かり</b><br>${esc(r.damageNote)}</div>` : ''}
    ${r.advice ? `<div class="histnote" style="border-color:var(--ai)"><b>次の戦への心得</b><br>${esc(r.advice)}</div>` : ''}
    ${r.squadReport ? `<div class="histnote" style="border-color:var(--moegi)"><b>組の働き</b><br>${esc(r.squadReport)}${(r.squadLines || []).length ? `<ul class="ev-sq">${r.squadLines.map((x) => `<li class="${x.alive ? '' : 'dead'}">${esc(x.name)}、${x.kills ? `${kanNum(x.kills)}人を討ち` : x.alive ? '槍を並べ' : '槍を合わせ'}、${x.alive ? (x.fate === 'heavy' ? '深手を負い、次は休む' : x.fate === 'light' ? '浅手で生き残る' : '生き残る') : '討死'}</li>`).join('')}</ul>` : ''}</div>` : ''}
    ${r.tomoReport ? `<div class="histnote" style="border-color:var(--moegi)"><b>供の働き</b><br>${esc(r.tomoReport)}</div>` : ''}
    ${(r.newMet || []).length ? `<div class="histnote"><b>新たに会った武将</b><div class="row" style="margin:6px 0 0">${r.newMet.slice(0, 8).map((n) => `<button class="btn small" data-zk="${esc(n)}" aria-label="${esc(n)}の図鑑の札を開く">${esc(n)}</button>`).join('')}</div></div>` : ''}
    ${r.newTitles && r.newTitles.length ? `<div class="titles">${r.newTitles.map((id) => `<div class="got"><b>称号「${esc(TITLES[id].name)}」</b><small>${esc(TITLES[id].note)}</small></div>`).join('')}</div>` : ''}
    <details class="ev-detail" id="ev-detail"><summary>戦功の内訳と戦いの記録を見る（${r.lines.length}項目）</summary>
      <div class="ev-more"><span>戦った時間<b>${mm}分${String(ss).padStart(2, '0')}秒</b></span><span>自ら討った敵<b>${st.kills ?? 0}人</b></span>${svHtml}<span>受けた傷<b>${Math.round(st.taken || 0)}</b></span><span>傷の内訳<b>鉄砲 ${Math.round(st.gunTaken || 0)}・矢 ${Math.round(st.arrowTaken || 0)}・槍 ${Math.round(st.spearTaken || 0)}・刀 ${Math.round(st.swordTaken || 0)}・騎馬 ${Math.round(st.horseTaken || 0)}${st.fireTaken ? `・火傷 ${Math.round(st.fireTaken)}` : ''}</b></span><span>受け流し<b>${st.parries || 0}回</b></span><span>防いだ攻撃<b>${st.blocks || 0}回</b></span><span>敵に防がれた<b>${st.guarded || 0}回</b></span><span>駆けた距離<b>${Math.round(st.dist || 0)}歩</b></span>${st.cavStops ? `<span>止めた騎馬<b>${st.cavStops}騎</b></span>` : ''}${best ? `<span>これまでの最高<b>${best}</b></span>` : ''}</div>
      <p class="note">区分ごとの一律の上限はありません。働きごとの上限があります。<br>武：足軽の討ち取りは40、侍は30、首級は20まで。武将は一人30。<br>任：主の任務は50、地点の確保は15。副任務と救援は各20。<br>将：組の討ち取りは20、横槍は50、生き残りは30まで。<br>忠：下知を守り通すと10。違反と追撃は差し引く。合計はこの戦の上限まで。</p><div class="ledger">${ledger || '<div class="ln"><span>記すべき働きなし</span><span></span><span class="p">0</span></div>'}</div>
    </details>
    </details>
    ${r.history ? `<details class="ek-more"><summary>史実と後日談</summary><p>${esc(r.history)}</p></details>` : ''}
    ${fbHtml('ev-fb')}
    <div id="ev-other-actions" class="row"></div><div id="ev-retry-cf"></div>
    ${fullResult ? `<details class="ek-more" id="full-result"><summary>${FULL_NAME}の案内</summary><p>続きは${FULL_NAME}で${pricePart(FULL_PID, PRICE)}</p>${fullPurchaseButton()}</details>` : ''}
    </div>
    ${talks.length ? `<div class="ev-actbar">${battleTalkHtml(talks, true)}</div>` : ''}
  </div>`, false, (e) => {
    if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement) && !(e.target.tagName === 'SUMMARY')) { e.preventDefault(); (document.querySelector('#ev-actions .primary') || document.querySelector('#ev-actions button'))?.click(); }
    else if (e.key === 'd' || e.key === 'D') { const d = $('ev-detail'); if (d) { d.open = !d.open; if (d.open && $('ek-more')) $('ek-more').open = true; } }
  });
  bindFullPurchase();
  // 戦が終わった直後の実績の札も、巻物に重ならない専用欄へ移す。
  const achNotices = document.querySelector('.zk-toasts');
  if (achNotices) screen.querySelector('.ev-ach-notices').appendChild(achNotices);
  const evs = $('ev-spoil');
  if (evs) {
    if (!spoilReplace) { spoilKeep(G, r.spoilHorse.who, true); save(G); }
    evs.onclick = (ev) => {
      ev.stopPropagation();
      const leave = evs.getAttribute('aria-pressed') !== 'true';
      const apply = () => {
        $('ev-spoil-confirm').innerHTML = '';
        spoilKeep(G, r.spoilHorse.who, !leave); save(G);
        evs.setAttribute('aria-pressed', String(leave)); evs.textContent = leave ? '持ち帰る' : '置いていく';
        evs.focus({ preventScroll:true }); sfx(leave ? 'ui' : 'neigh', 0.5);
      };
      if (leave) confirmBox($('ev-spoil-confirm'), `${r.spoilHorse.who}の馬を置いていきます。`, '馬を置く', apply, { sub:'次へ進むまでは持ち帰り直せます。' });
      else if (previousSpoil) confirmBox($('ev-spoil-confirm'), `前の馬（${previousSpoil.name || previousSpoil.from || '分捕り馬'}）と入れ替えます。`, '入れ替えて持ち帰る', apply, { sub:'次へ進むと、前の馬と育てた絆は戻せません。' });
      else apply();
    };
  }
  document.querySelectorAll('[data-zk]').forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); openZukan('card', b.dataset.zk); });
  fbBind(screen, 'ev-fb', 'eval');
  const box = $('ev-actions');
  let retryAdded = false;
  // ボタンは三つだけ：ホームへ・もう一度・次の戦へ（kaito 11/2 P）
  const btns = { home: null, again: null, next: null };
  for (const a of actions) {
    const retry = a.confirm || /再挑戦|やり直す|もう一度/.test(a.label);
    if (retry && btns.again) continue;
    const b = document.createElement('button');
    const main = a === primary && !retry;
    b.className = main ? 'btn primary rs-next' : retry ? 'btn rs-again' : 'btn rs-home';
    b.textContent = retry ? (a.label === 'もう一度挑む' ? a.label : 'もう一度') : a.label === '後日譚へ' ? '後日譚を読む' : a.label;
    b.onclick = (ev) => {
      ev.stopPropagation();
      if (retry) {
        const confirm = $('rs-retry-cf') || $('ev-retry-cf');
        confirmBox(confirm, '今の評定は消えて、この戦をもう一度始めからやり直します。', 'やり直す', () => { delete G._spoilPrev; hideScreen(); a.fn(); });
        confirm.scrollIntoView({ block: 'nearest' });
        return;
      }
      // 「次の戦へ」はホームを通らずに次の戦の一枚（出陣する）へ（kaito 11/1 A：次へ進むのに何度も押させない）
      if (main && !a.k1559 && /城下|ホームへ戻る/.test(a.label) && !G.practice && window.__game) window.__game.goNext = true;
      sfx('ui'); delete G._spoilPrev; hideScreen(); a.fn();
    };
    if (retry) btns.again = b; else if (a.home || btns.next) btns.home = btns.home || b; else btns.next = b;
    if (a.primary && retry) b.classList.add('primary');
    if (a.k1559) b.classList.add('k1559');   // K1559：［ホームへ戻る］（K1554 の戻ると同じ金の縁・字18px）
  }
  box.append(...[btns.home, btns.again, btns.next].filter(Boolean));
  if (typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k729more')) moreBelow(screen);
  // 右の端の次の戦の絵：押すと主のボタンと同じ
  const rsThumb = screen.querySelector('.rs-thumb');
  if (rsThumb) { const pb0 = btns.next; if (pb0) rsThumb.onclick = (ev) => { ev.stopPropagation(); pb0.click(); }; else rsThumb.hidden = true; }
  const rsImg = screen.querySelector('.rs-thumb img');
  if (rsImg) rsImg.onerror = () => { rsImg.remove(); };
  // 出世の顔は、戦の左下の顔（ゲームの中の自分の3Dの姿を撮った絵・kaito 11/1 L）を写す。撮れていない時だけ描いた顔
  const myFace = document.querySelector('#jk-vit canvas');
  screen.querySelectorAll('canvas[data-rs-face]').forEach((cv) => {
    if (cv.dataset.rsSelf && myFace && myFace.width) { try { const g = cv.getContext('2d'); g.drawImage(myFace, 0, 0, cv.width, cv.height); if (g.getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data[3] > 0) return; } catch (e) { /* 写せなければ描く */ } }
    drawRsFace(cv);
  });
  bindBattleTalk(screen, talks, box.querySelector('.primary') || box.querySelector('button'));
  // 合計戦功を数え上げる
  const tot = $('ev-total');
  const countUp = (dur) => {
    const t0c = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0c) / dur); tot.textContent = Math.round(r.total * (1 - (1 - k) ** 3)); if (k < 1 && tot.isConnected) requestAnimationFrame(step); };
    step();
  };
  // 大きな戦功が出る時だけ、太鼓を一つ
  const bigT = bigs.map((l, i) => setTimeout(() => sfx('taiko', 0.7), (t0 + i * 0.35) * 1000));
  const cuT = setTimeout(() => {
    countUp(900);
    const kan = $('ev-kan');
    // 十回ほどに分けて数え上げ、音もその回数だけ（637）
    if (kan) { let n = 0; const N = 10; const iv = setInterval(() => { n++; kan.textContent = zeni(Math.round(r.reward * Math.min(1, n / N) * 1000) / 1000); if (n >= N || !kan.isConnected) clearInterval(iv); else sfx('hover', 0.6); }, 70); }
  }, delay * 1000);
  const ev = screen.querySelector('.eval');
  const skip = () => { clearTimeout(cuT); bigT.forEach(clearTimeout); tot.textContent = r.total; const kan = $('ev-kan'); if (kan) kan.textContent = zeni(r.reward); ev.classList.add('fast'); const bar = $('ev-bar'); if (bar) bar.style.width = Math.min(100, r.meritAfter / progTarget * 100) + '%'; };
  ev.addEventListener('click', (e) => { if (!e.target.closest('summary, details')) skip(); });
  // 動きを減らす時は、数え上げも出てくる動きも飛ばして、すぐ全部を見せる
  if (RM()) skip();
  setTimeout(() => { const bar = $('ev-bar'); if (bar) bar.style.width = Math.min(100, r.meritAfter / progTarget * 100) + '%'; }, (delay + 0.4) * 1000);
  if (r.promoted && !promoSeen) { setTimeout(() => sfx('promote', 0.9), (delay + 0.6) * 1000); setTimeout(() => sfx('flute', 0.8), (delay + 1.8) * 1000); }
  // すぐ Tab で主のボタンへ行けるように
  const pb = box.querySelector('.primary'); if (pb && !talks.length) pb.focus({ preventScroll: true });
}

// ---------------- 昇進の場面 ----------------
// 上官の言葉（筋書き・戦・新しい身分で変わる）
const PROMO_WORDS = {
  nagashino: [
    { who: '長篠城主　奥平信昌', mon: 'okudaira', say: { 1: '{n}、五百でこの城を守り抜けたのは、その方らの槍のおかげじゃ。今日より五人を預ける。足軽として、背に印を負え' } },
    { who: '長篠城主　奥平信昌', mon: 'okudaira', say: { 1: '{n}、強右衛門をよう川まで送り届けた。あの男の走りに、城の命がかかっておる。今日より五人を預ける', 2: '{n}、強右衛門の道を守り抜いた働き、見事じゃ。組頭に取り立てる' } },
    { who: '徳川の宿老　酒井忠次', mon: 'katabami', say: { 2: '鳶ヶ巣山、その方の組が一番に柵を越えたと聞いた。足軽に取り立てる。十五人を、その方の旗の下に置け', 1: '夜の山でよう黙って待てた。足軽として、五人を預ける' } },
    { who: '侍大将　大久保忠世', mon: 'okubo', say: { 3: '{n}！　柵の内でよう踏みとどまった。足軽大将として二十人を預ける。弓も使いこなしてみせよ', 2: '柵をよう守った。一人前の足軽じゃ。十五人、死なせるでないぞ' } },
    { who: '侍大将　大久保忠世', mon: 'okubo', say: { 4: '諏訪原の門を破ったのは、その方の組じゃ。殿のお許しが出た。今日より侍大将。馬に乗り、組を率いよ', 3: '城攻めの働き、殿にも申し上げた。足軽大将として励め' } },
  ],
  okehazama: [
    { who: '組頭　源八', mon: 'oda', say: { 1: '{n}、よう生き残った。殿のお下知じゃ、今日からお主は足軽。五人預ける。死なせるなよ' } },
    { who: '足軽大将　大沢勘兵衛', mon: 'oda', say: { 2: '森部の横槍、しかと見た。足軽に取り立てる。十五人と弓を預ける' } },
    { who: '普請奉行　木下藤吉郎', mon: 'oda', say: { 4: '殿が墨俣の働きをいたくお喜びじゃ。今日からお主は侍大将。……わしも負けてはおれんのう', 3: '墨俣の働き、殿のお耳に入れておきましたぞ。足軽大将じゃ' } },
  ],
};
// 織田家編は戦の id で引く（戦を足したら、ここにも一つ足す。無ければ上役の名で決まりの言葉）
PROMO_WORDS.oda = {
  moribe: { who: '組頭　源八', mon: 'oda', say: { 1: '{n}、旗本へよう攻め入った。殿のお下知じゃ、今日から五人の組を預ける。皆を頼むぞ' } },
  sunomata: { who: '普請奉行　木下藤吉郎', mon: 'oda', say: { 2: '砦が建ったのは、そなたの組が守ってくれたからじゃ。殿に申し上げて、足軽に取り立ててもろうた。組の者を死なせるなよ', 1: '墨俣の働き、殿のお耳に入れておいた。足軽として励め' } },
  inabayama: { who: '木下藤吉郎', mon: 'oda', say: { 2: '{n}、町での働きと、七曲りでの付け入りは見事じゃ。囲みを続け、城も開いた。足軽に取り立てる' } },
  mitsukuri: { who: '木下藤吉郎', mon: 'oda', say: { 2: '箕作の夜攻め、見事じゃった。足軽として、十五人を預ける' } },
  nodafukushima: { who: '前田利家', mon: 'maeda', say: { 3: '{n}、十四日の堤で寄せを支えたのは、その方の組じゃ。足軽大将として二十人を預ける', 2: '堤の守り、ようやった。一人前の足軽じゃ' } },
  odani: { who: '羽柴秀吉', mon: 'oda', say: { 4: '{n}、京極丸を取ったのはそなたの組じゃ。殿のお許しが出た。今日より足軽大将。馬に乗れ' } },
  nagashima: { who: '柴田勝家', mon: 'oda', say: { 4: '柵の前でよう踏みとどまった。今日より足軽大将じゃ。組を率いよ' } },
  kanegasaki: { who: '木下藤吉郎', mon: 'oda', say: { 2: '{n}、あの退き口でわしの後ろを守り抜いた。一人前の足軽じゃ。十五人、死なせるでないぞ' } },
  anegawa: { who: '森可成', mon: 'oda', say: { 3: '{n}、川を渡っての押し合い、よう組を崩さなんだ。足軽大将として二十人を預ける。弓も使いこなしてみせよ', 2: '姉川の働き、見事。足軽に取り立てる' } },
  hieizan: { who: '明智光秀', mon: 'akechi', say: { 4: '{n}、本坂を押し通り、中堂の前を押さえた。殿のお許しが出た。今日より侍大将。馬に乗り、組を率いよ', 3: '山道でよう組をまとめた。足軽大将として励め' } },
  shitaragahara: { who: '鉄砲奉行　前田利家', mon: 'maeda', say: { 4: '{n}、柵の内でよう踏みとどまった。桶狭間の足軽が、いまや足軽大将か。殿もお喜びじゃ' } },
};
const MON_NAME = { ichimonji: '一文字', maru: '丸', igeta: '井桁', tokugawa: '三つ葉葵', oda: '木瓜' };
// 11/19 k365-cloud-48（戦の後の札を一段・信長の野望の物差し）：褒美の欄は字だけで右半分が空いていた。主家の紋を金で薄く染め、
//   主君から賜る札に見せる（絵は紋ごとに一度だけ描いて使い回す。字は増やさない）
const REW_MON = new Map();
// 12/28 クラウド 今福の持ち主（文句表 今福5「佐竹勢として戦ったのに勝ちの札の紋が三つ葉葵」）：結果の札の紋（褒美の地・上官の紋・組の旗）は
//   編の紋だけを見ていた。戦ごとの自分の家の紋（battle_mon.js の BATTLE_MON の mine。書いていない戦は編の紋のまま）を一か所で当てる。?mk1228sm=0 で前
function sideMonOf(r) {
  const scm = SCENARIOS[scenarioKey()]?.mon || 'oda';
  if (/[?&]mk1228sm=0\b/.test(location.search)) return scm;
  const m = BATTLE_MON[BATTLES[r?.battleIndex]?.id]?.[0];
  return m && hasMon(m) ? m : scm;
}
function rewMonBg(r) {
  try {
    const mon = sideMonOf(r);
    if (!REW_MON.has(mon)) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 160;
      const g = cv.getContext('2d'); drawMon(g, mon, 160, 160);
      const id = g.getImageData(0, 0, 160, 160), px = id.data;
      for (let i = 0; i < px.length; i += 4) { const l = (px[i] + px[i + 1] + px[i + 2]) / 3; px[i + 3] = l > 120 ? 0 : Math.min(110, (140 - l) * 0.6); px[i] = 214; px[i + 1] = 176; px[i + 2] = 92; }
      g.putImageData(id, 0, 0);
      REW_MON.set(mon, cv.toDataURL('image/png'));
    }
    return `background:url(${REW_MON.get(mon)}) right 10px center / auto 86% no-repeat, rgba(8,6,4,.55)`;
  } catch (e) { return ''; }
}
function promoWords(G, r) {
  const PW = PROMO_WORDS[scenarioKey()];
  const B = BATTLES[r.battleIndex];
  if (scenarioKey() === 'oda' && B?.id === 'honnoji') return { who: '残った家中の者', mon: 'oda', text: `${G.name}、生きて戻ったか。これからは${(r.rankNameAfter || RANKS[r.rankAfter].name)}として、残った者をまとめてくれ` };
  // 11/19 クラウド k365-cloud-42（K366：豊臣編の途中で大名になる）：大名に上がる時は、上官の決まり文句でなく秀吉が城と知行を与え、家中を持たせる場面にする。
  //   関白の任官（天正十三年七月）より前は羽柴秀吉、後は関白秀吉
  if ((r.rankNameAfter || '') === '大名') {
    const kampaku = (parseInt(B?.year, 10) || 0) >= 1586 || /^t0[5-9]|^t1/.test(B?.id || '');   // 豊臣編の year は「1585年」の字
    const at = B?.place ? B.place.replace(/^.*国\s*/, '') : (B?.name || '');   // 戦の場（無ければ戦の名。城下の名は戦の場でない）
    // 11/19 k365-cloud-42：徳川方の章（徳川編・大坂の陣など）は秀吉の亡き後（慶長三年没）。城と知行は家康が与える
    //   慶長八年（1603）の将軍宣下より前は内府、十年（1605）に将軍職を秀忠へ譲った後は大御所
    const SC = SCENARIOS[scenarioKey()] || {}, y = parseInt(B?.year, 10) || (String(B?.year || '').match(/1[56]\d\d/) ? +String(B.year).match(/1[56]\d\d/)[0] : 0);
    const lord = SC.faction === 'tokugawa' && y >= 1599 ? (y < 1603 ? '内府　徳川家康' : y < 1605 ? '将軍　徳川家康' : '大御所　徳川家康') : kampaku ? '関白　豊臣秀吉' : '羽柴秀吉';
    return { who: lord, mon: SC.mon,
      text: `${G.name}、${at ? at + 'での' : ''}働き、しかと見た。その方に城一つと知行を与え、今日より大名とする。家中の者を集め、己の旗を立てよ` };
  }
  const P = PW && !Array.isArray(PW) ? (B && PW[B.id]) : (PW || [])[r.battleIndex];
  const n = G.name;
  let t = P && (P.say[r.rankAfter] || Object.values(P.say)[0]);
  if (P && t) return { who: P.who, mon: P.mon, text: t.replace('{n}', n) };
  // K1977（?mibun=1）：決まり文句を位ごとの一言にし、呼び名（足軽は名だけ・侍大将から殿）を付けて見せる（mibun.js・docs/specs/mibun_shusse_shiryou_1230.md）
  const ml = MIBUN_ON ? promoLine(G, r.rankAfter, r.rankNameAfter || RANKS[r.rankAfter].name) : null;
  if (ml) return { who: (B && B.boss) || '上官', mon: sideMonOf(r), text: ml };
  return { who: (B && B.boss) || '上官', mon: sideMonOf(r), text: `${n}、よう働いた。今日より${(r.rankNameAfter || RANKS[r.rankAfter].name)}に取り立てる`, generic: true };
}
const PROMO_CSS = `<style>
  .pc-joy { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; margin: 10px 0 12px; }
  .pc-joy > div { display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto auto; column-gap: 10px; align-items: center; padding: 8px 16px 8px 12px; border: 1px solid var(--kin); background: linear-gradient(100deg, rgba(var(--iro-kin-c,194,162,90),.22), rgba(var(--iro-kin-c,194,162,90),.04)); animation: pcJoy .5s cubic-bezier(.2,.9,.3,1.2) both; }
  @keyframes pcJoy { from { opacity: 0; transform: scale(1.08); } to { opacity: 1; transform: none; } }
  .pc-joy svg { grid-row: span 2; width: 34px; height: 34px; fill: none; stroke: var(--kin); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .pc-joy small { font-size: max(13px, calc(13px * var(--text-scale, 1))); letter-spacing: .2em; color: var(--kin); }
  .pc-joy b { font-family: var(--display); font-size: max(12px, calc(20px * var(--text-scale, 1))); letter-spacing: .06em; }
  .promo-cine.still .pc-joy > div { animation: none; }
  @media (max-height: 500px) { .pc-joy { margin: 4px 0 6px; } .pc-joy b { font-size: max(12px, calc(16px * var(--text-scale, 1))); } .pc-road { display: none !important; } }
  #screen .promo-cine .pc-lbl { font-size: max(12px, calc(12px * var(--text-scale, 1))); }   /* 低い画面でも 12px を割らない（820） */
  .promo-cine .pc-band { display: grid; grid-template-columns: auto minmax(0, 460px); gap: 26px; align-items: end; justify-content: center; text-align: left; margin: 2px 0 6px; }
  @media (max-width: 720px) { .promo-cine .pc-band { grid-template-columns: 1fr; justify-items: center; } }
  .promo-cine .pc-flags { display: flex; align-items: flex-end; gap: 14px; }
  .promo-cine .pc-flag { position: relative; padding-left: 4px; border-left: 3px solid var(--iro-kin-5,#5a4630); height: 160px; display: flex; align-items: flex-start; transform-origin: bottom left; }
  .promo-cine .pc-flag canvas { width: 54px; height: 126px; box-shadow: 0 6px 18px rgba(0,0,0,.5); }
  .promo-cine .pc-flag.rise { animation: pcRise 1.1s cubic-bezier(.2,.8,.2,1) .5s both, pcSway 2.4s ease-in-out 1.7s 2 alternate; }
  .promo-cine .pc-squad { display: grid; grid-template-columns: repeat(10, 12px); gap: 5px 5px; align-content: end; }
  .promo-cine .pc-squad i { display: block; width: 10px; height: 24px; border-left: 2px solid var(--iro-kin-5,#5a4630); position: relative; }
  .promo-cine .pc-squad i b { position: absolute; left: 0; top: 0; width: 9px; height: 15px; background: var(--fl, var(--iro-washi,#ddd)); }
  .promo-cine .pc-squad i.old { opacity: .45; }
  .promo-cine .pc-squad i.nw { animation: pcRise .5s ease-out both; }
  .promo-cine .pc-flagcap { font-size: max(13px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); letter-spacing: .1em; margin-top: 8px; }
  .promo-cine .pc-flagcap b { color: var(--kin); font-weight: 500; }
  .promo-cine .pc-say { border-left: 2px solid var(--kin); padding: 6px 0 6px 16px; opacity: 0; animation: ln .6s ease-out .9s forwards; }
  .promo-cine .pc-say .who { display: flex; align-items: center; gap: 10px; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--kin); letter-spacing: .12em; margin-bottom: 6px; }
  .promo-cine .pc-say .who canvas { width: 30px; height: 30px; border-radius: 50%; box-shadow: 0 0 0 1px var(--line); }
  .promo-cine .pc-say p { margin: 0; font-family: var(--display); font-size: max(12px, calc(19px * var(--text-scale, 1))); line-height: 1.8; color: var(--washi); }
  .promo-cine { gap: 10px; padding-block: 22px; }
  .promo-cine .pc-ladder { margin-bottom: 6px; }
  .promo-cine .pc-ladder i:not(.done):not(.now) { box-shadow: inset 0 0 0 1px var(--iro-washi-5,#8a8170); }   /* 先の段も 3:1 以上の枠で（955） */
  .promo-cine .pc-look .preview3d { width: 200px; height: 220px; }
  .promo-cine .pc-look .preview3d.wide { width: 300px; height: 240px; }
  .promo-cine .card.eq { border-color: var(--washi-dim); background: rgba(var(--iro-washi-c,236,228,210),.05); }
  .promo-cine .card.eq small { color: var(--washi-dim); }
  .promo-cine .card.rk { border-color: var(--shu); background: rgba(var(--iro-shu-c,192,69,46),.1); }
  .promo-cine .card.rk small { color: var(--iro-shu-2,#e38a74); }
  .promo-cine .card .w { display: block; margin-top: 4px; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); letter-spacing: 0; }
  .promo-cine .pc-road { display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; margin: 2px 0 6px; }
  .promo-cine .pc-road span { display: flex; align-items: baseline; gap: 6px; padding: 2px 10px; border: 1px solid var(--line); color: var(--washi-dim); }
  .promo-cine .pc-road small { font-size: max(12px, calc(12px * var(--text-scale, 1))); }
  .promo-cine .pc-road b { font-family: var(--display); font-size: max(12px, calc(16px * var(--text-scale, 1))); color: var(--washi); font-variant-numeric: tabular-nums; }
  .promo-cine #pc-next { position: sticky; bottom: 14px; z-index: 2; box-shadow: 0 6px 20px rgba(0,0,0,.6); }
  .promo-cine:is(.shiga-promo,.mikata-promo) .pc-reading { display: contents; }
  /* 田野の携帯横画面では、説明と進む釦を同じ流れに置いて重なりを避ける。 */
  @media (max-height: 500px) {
    /* 志賀と三方ヶ原の昇進は説明だけを送り、進む釦を携帯横でも残す。 */
    html #screen:has(> :is(.shiga-promo,.mikata-promo)) { display: flex; flex-direction: column; height: 100dvh; overflow: hidden; }
    html #screen .promo-cine:is(.shiga-promo,.mikata-promo) { display: flex; flex-direction: column; flex: 1; min-height: 0; width: 100%; box-sizing: border-box; padding-block: 8px; gap: 8px; }
    html #screen :is(.shiga-promo,.mikata-promo) .pc-reading { display: grid; flex: 1; min-height: 0; width: 100%; overflow-y: auto; overscroll-behavior: contain; gap: 8px; align-content: start; padding-bottom: 8px; }
    html #screen :is(.shiga-promo,.mikata-promo) #pc-next { position: static; flex: none; transform: none; margin: 0; min-height: 48px; align-self: center; }
    html #screen :is(.shiga-promo,.mikata-promo) .skiphint { display: none; }
    #screen .promo-cine.tano-promo { padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px)); }
    #screen .promo-cine.tano-promo #pc-next { position: static; transform: none; margin: 8px 0 0; min-height: 48px; white-space: nowrap; }
  }
  .promo-cine .pc-road em { font-style: normal; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--shu-text, var(--iro-shu-2,#e38a74)); }
  .promo-cine .pc-road .now { border-color: var(--kin); background: rgba(var(--iro-kin-c,194,162,90),.1); }
  .promo-cine .pc-road .now b { color: var(--kin); }
  .promo-cine .pc-road .sum { border-style: dashed; }
  .promo-cine.still .pc-flag.rise, .promo-cine.still .pc-squad i.nw { animation: none; }
  @keyframes pcRise { from { transform: translateY(60px); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes pcSway { from { transform: rotate(-.6deg); } to { transform: rotate(.8deg); } }
</style>`;
export function promoScreen(Gbefore, G, r, onNext) {
  // 11/18 k365-cloud-48：大名に上がった札で旗の下に「組の旗」と出ていた。大名は家の旗
  const flagWord = (r.rankNameAfter === '大名') ? '家の旗' : r.rankNameAfter === '武将' ? '備の旗' : RANKS[r.rankAfter]?.squad > 0 ? '組の旗' : '旗印';   // 組を持たない足軽に「組の旗」と出さない
  let done0 = false;
  let fluteTimer, drumTimer;
  const done = () => { if (done0) return; done0 = true; clearTimeout(fluteTimer); clearTimeout(drumTimer); onNext(); };
  const unlocks = (r.unlock || '').split(' ／ ').flatMap((u) => u.split('・')).filter(Boolean);
  const sA = ladderStep(Gbefore), sB = ladderStep(G);
  if (sB >= 2 && sA < 2) unlocks.push('騎乗（馬上で戦う）', '馬屋');
  // 解放を「率いる兵」「できること」「装備」に分けて見せる
  const isEq = (u) => /兜|槍|刀|胴|陣羽織|具足/.test(u) && !/槍衾|陣形|号令/.test(u);
  const cards = [
    { k: 'rk', l: '率いる兵', t: (r.rankNameAfter === '大名') ? `城と家中（旗本 ${SAIDAI}${kumiNinName(r.rankAfter, r.rankNameAfter)}人）` : `${SAIDAI}${kumiNinName(r.rankAfter, r.rankNameAfter)}人の組` },   // 大名は組頭でなく一城の主（k365-cloud-27 の照らし）
    ...unlocks.filter((u) => !/の組$|を率いる|^小隊指揮/.test(u) && !isEq(u)).map((u) => ({ k: '', l: 'できること', t: u })),
    // 加増（毎戦の禄）と、連れて行ける供の数
    ...((RANKS[r.rankAfter].roku || 0) > (RANKS[r.rankBefore].roku || 0) ? [{ k: '', l: '加増', t: `禄 ${zeni(RANKS[r.rankBefore].roku)} → ${zeni(RANKS[r.rankAfter].roku)}／戦` }] : []),
    ...((RANKS[r.rankAfter].tomo || 0) > (RANKS[r.rankBefore].tomo || 0) ? [{ k: '', l: 'できること', t: `供を${RANKS[r.rankAfter].tomo}人まで連れて行ける` }] : []),
    ...r.granted.map((id) => ({ k: 'eq', l: '下賜の装備', t: ITEMS[id].name, id })),
    ...unlocks.filter((u) => isEq(u) && !r.granted.some((id) => ITEMS[id].name === u)).map((u) => ({ k: 'eq', l: '買える装備', t: u })),
  ].filter((c) => c.t && !(c.k === 'rk' && !RANKS[r.rankAfter].squad));
  // 528：どこで使えるか（行き先）を札に添える
  const WHERE = [[/^禄 /, '戦の後の褒美に入る'], [/^供を/, '城下の「問屋」で雇う'], [/合印/, '城下へ戻る前に定める'], [/弓|編成/, '城下の「組」で割合を選ぶ'], [/陣形|号令|小隊/, '戦で号令の輪を開く'], [/馬屋|騎乗/, '城下の「馬屋」'], [/打刀/, '城下の「問屋」で買える']];
  for (const c of cards) {
    if (c.k === 'rk') c.w = '城下の「組」で名簿を見る';
    else if (c.k === 'eq') c.w = c.id ? Object.values(G.equip || {}).includes(c.id) ? '下賜され、いま着けている' : '下賜され、所持している。城下の「武具屋」で着ける' : '城下の「問屋」で買える';
    else { const w = WHERE.find(([re]) => re.test(c.t)); if (w) c.w = w[1]; }
  }
  // 529：これまでの戦の歩み（今回の戦を光らせる）
  const road = BATTLES.map((b, i) => { const h = G.history[i]; return `<span class="${i === r.battleIndex ? 'now' : h ? 'done' : ''}"><small>${esc(b.name)}</small><b>${h ? h.total : '—'}</b>${h && h.grade ? `<em>${esc(h.grade)}</em>` : ''}</span>`; }).join('');
  const W = promoWords(G, r);
  const kakun = scenarioKey() === 'oda' ? odaPromoKakun(r.rankAfter) : '';
  // 旗：合印を定めていれば合印、まだなら家の紋
  const flagMon = G.aijirushi || sideMonOf(r);
  const nOld = kumiNinName(r.rankBefore, r.rankNameBefore), nNew = kumiNinName(r.rankAfter, r.rankNameAfter);
  const small = [];
  for (let i = 0; i < nNew; i++) small.push(`<i class="${i < nOld ? 'old' : 'nw'}" style="${i >= nOld ? `animation-delay:${1.6 + (i - nOld) * 0.06}s` : ''}"><b></b></i>`);
  const flagCap = G.aijirushi ? `<b>${esc(MON_NAME[G.aijirushi] || '')}</b>の合印を掲げる組　${nOld ? `${nOld}人 → ` : ''}<b>${SAIDAI}${nNew}人</b>` : nNew ? `<b>${SAIDAI}${nNew}人</b>を預かる。組の合印は、城下へ戻る前に定める` : '';
  const shigaPromo = BATTLES[r.battleIndex]?.id === 'shiga';
  const readingPromo = shigaPromo || BATTLES[r.battleIndex]?.id === 'mikatagahara';
  show(`${PROMO_CSS}<div class="promo-cine ${RM() ? 'still' : ''} ${BATTLES[r.battleIndex]?.id === 'tano' ? 'tano-promo' : BATTLES[r.battleIndex]?.id === 'mikatagahara' ? 'mikata-promo' : shigaPromo ? 'shiga-promo' : ''}">
    ${readingPromo ? '<div class="pc-reading">' : ''}
    <div class="pc-lbl">昇　進</div>
    <div class="pc-rank" data-no-glossary>${esc((r.rankNameBefore || RANKS[r.rankBefore].name))} → ${esc((r.rankNameAfter || RANKS[r.rankAfter].name))}${(r.rankNameAfter || RANKS[r.rankAfter].name) === (r.rankNameBefore || RANKS[r.rankBefore].name) && RANKS[r.rankAfter].squad ? `（${SAIDAI}${RANKS[r.rankAfter].squad}人の組頭）` : ''}</div>
    <div class="pc-look"><canvas class="preview3d" id="pc-look" role="img" aria-label="${esc(G.name)}の新しい装い"></canvas></div>
    ${rankupHtml(Gbefore, G, r, W, `<div><div class="pc-flag"><canvas id="pc-flag" width="64" height="150" role="img" aria-label="新しい役目を受けた${flagWord}"></canvas></div><div class="pc-flagcap">${flagWord}</div></div>`)}
    <details class="pc-more"><summary>人数・装備・出世の歩みを見る</summary>
    ${kakun ? `<p class="note" role="note">${esc(kakun)}</p>` : ''}
    ${rankupDetailsHtml(Gbefore, G, r)}
    <div class="pc-ladder" role="img" aria-label="出世の道　${KANSUJI[sB]}の段 ／ 六段">${LADDER.map((L, i) => `<i class="${i < sB ? 'done' : i === sB ? 'now' : ''}" style="--i:${i}" title="${esc(L.name)}"></i>`).join('')}</div>
    <div class="pc-ladder-lbl">出世の道　${KANSUJI[sB]}の段 ／ 六段</div>
    <div class="pc-road" aria-label="戦ごとの戦功">${road}<span class="sum"><small>累計戦功</small><b>${r.meritAfter - r.total} → ${r.meritAfter}</b></span></div>
    <div class="pc-band">
      <div><div class="pc-flags">${nNew ? `<div class="pc-squad" aria-label="組の旗 ${nNew}本">${small.join('')}</div>` : ''}</div>
        ${flagCap ? `<div class="pc-flagcap">${flagCap}</div>` : ''}</div>
      ${W.generic || (r.rankNameAfter || RANKS[r.rankAfter].name) === '大名' ? '' : `<div class="pc-say"><div class="who"><canvas id="pc-mon" width="44" height="44"></canvas>${esc(W.who)}</div><p>「${esc(W.text)}」</p></div>`}
    </div>
    <div class="pc-unl">${cards.map((c, i) => `<div class="card ${c.k}" style="animation-delay:${1.8 + i * 0.3}s"><small>${esc(c.l)}</small>${esc(c.t)}${c.w ? `<span class="w">${esc(c.w)}</span>` : ''}</div>`).join('')}</div>
    </details>
    ${readingPromo ? '</div>' : ''}
    <button class="btn primary" id="pc-next">戦功の評価を見る</button>
    <p class="skiphint">「戦功の評価を見る」を押して進みます。</p>
  </div>`, false, (e) => { if (e.target?.closest?.('summary, button')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(); } });
  // 戦の終わりの札はすぐ読めるよう、昇進の時だけ画面を覆う墨の帯を止める。
  $('wipe').classList.remove('go');
  // 主君の広間は一度だけ描く。立体の見本を二つ動かさない。
  drawRankup($('pc-audience'));
  // 新しい位の装いに着替えた姿（見本の立体は一つだけ）
  const pl = $('pc-look'); if (pl) new Preview(pl).showBest(G);   // 12/15 新しい位の本物の体と具足（preview.js bestLook）
  // 11/19 k365-cloud-48（褒美・出世の絵を一段）：人が暗い茶色の地に一人で立っていた。後ろに主家の紋の陣幕を張り、本陣で役目を受ける場にする
  //   （絵は一度だけキャンバスに描き、背景にする。字は描かない）
  try {
    const box = pl && pl.parentElement;
    if (box) {
      const cv = document.createElement('canvas'); cv.width = 960; cv.height = 240;
      const g = cv.getContext('2d');
      const cloth = g.createLinearGradient(0, 0, 0, 240); cloth.addColorStop(0, '#cfc3a2'); cloth.addColorStop(0.5, '#ddd2b4'); cloth.addColorStop(1, '#b9ad8c');
      g.fillStyle = cloth; g.fillRect(0, 18, 960, 204);
      g.fillStyle = '#2b2219'; g.fillRect(0, 0, 960, 18); g.fillRect(0, 222, 960, 18);   // 上下の黒い縁
      for (let x = 96; x <= 960; x += 192) { g.fillStyle = 'rgba(60,45,30,.45)'; g.fillRect(x - 1, 18, 3, 204); g.fillStyle = '#3a2c1e'; g.fillRect(x - 3, 0, 6, 240); }   // 縫い目と幕串
      const mc = document.createElement('canvas'); mc.width = 96; mc.height = 96;
      const mg = mc.getContext('2d'); drawMon(mg, W.mon, 96, 96);
      // 紋の地（明るい四角）を抜き、暗い線だけを幕に染めたように残す
      const id = mg.getImageData(0, 0, 96, 96), px = id.data;
      for (let i = 0; i < px.length; i += 4) { const l = (px[i] + px[i + 1] + px[i + 2]) / 3; px[i + 3] = l > 120 ? 0 : Math.min(255, (140 - l) * 3); px[i] = 34; px[i + 1] = 27; px[i + 2] = 20; }
      mg.putImageData(id, 0, 0);
      for (let x = 0; x <= 960; x += 192) g.drawImage(mc, x - 48, 72, 96, 96);   // 真ん中（480）は縫い目にして、紋を人の頭の後ろに重ねない
      box.style.background = `linear-gradient(180deg, rgba(20,16,12,.25), rgba(20,16,12,.55)), url(${cv.toDataURL('image/jpeg', 0.8)}) center / auto 100% repeat-x`;
      box.style.borderRadius = '4px'; box.style.width = 'min(100%, 640px)'; box.style.marginInline = 'auto'; box.style.justifySelf = 'center';
    }
  } catch (e) { /* 幕が描けなくても札は出る */ }
  // 旗と上官の紋
  const fc = $('pc-flag'); if (fc) drawMon(fc.getContext('2d'), flagMon, 64, 150);
  const mc = $('pc-mon'); if (mc) { const g = mc.getContext('2d'); g.save(); g.translate(0, -8); drawMon(g, W.mon, 44, 88); g.restore(); }
  // 小さな旗の地の色は、大きな旗の地の色に合わせる
  if (fc) { const px = fc.getContext('2d').getImageData(3, 140, 1, 1).data; document.querySelectorAll('.pc-squad i b').forEach((b) => { b.style.background = `rgb(${px[0]},${px[1]},${px[2]})`; }); }
  $('pc-next').onclick = done;
  // 左上：昇進の場面は一度きりの演出なので、閉じると戦功の評価へ進む
  topBack(done, '閉じる');
  $('pc-next').focus({ preventScroll: true });
  sfx('promote', 1);
  fluteTimer = setTimeout(() => sfx('flute', 0.9), 1200);
  drumTimer = setTimeout(() => sfx('taiko', 0.6), 600);
  // k365-cloud-44（K365 初めての三戦・kaito 11/1「戦の後のボタンが多すぎる」）：昇進は見せたまま、触らなければ七秒で戦功の評価へ進む。
  //   昇進→評価の二度押しを一度にする。触れた・鍵を押した・読む札の昇進（志賀・三方ヶ原）では自動で進めない
  if (!readingPromo) {
    const scr0 = $('screen'), autoT = setTimeout(() => { if (document.body.contains(scr0) && scr0.querySelector('.promo-cine')) done(); }, 7000);
    const stopAuto = () => clearTimeout(autoT);
    scr0.addEventListener('pointerdown', stopAuto, { once: true, capture: true });
    scr0.addEventListener('keydown', stopAuto, { once: true, capture: true });
  }
}

function downHtml(info) {
  return info ? `<div style="margin:16px 0;padding:12px;border:1px solid var(--line);font-size:max(15px, calc(15px * var(--text-scale, 1)));line-height:1.7"><b>${esc(info.wound)}</b><br>${esc(info.attack)}${info.detail ? `<br>${esc(info.detail)}` : ''}<br>次の備え：${esc(info.tip)}</div>` : '';
}

// ---------------- 討死（難易度「難」） ----------------
export function deathScreen(G, battleName, onTitle, downInfo, last = {}) {
  const hit = last.hit;
  const who = hit && (hit.name || { ashigaru: '敵の足軽', samurai: '敵の侍', busho: '敵の武将', bow: '敵の弓兵', gun: '敵の鉄砲兵', cavalry: '敵の騎馬' }[hit.type] || '敵');
  const how = hit ? hit.ranged ? hit.kind === 'arrow' || hit.type === 'bow' ? '矢を受けた' : '撃たれた' : hit.mounted ? '馬上から突かれた' : hit.back ? '背後から突かれた' : hit.side ? '横から突かれた' : '正面から打ち負けた' : '';
  const wounds = hit ? `${who}に${how}。${hit.exhausted ? '息が切れていた。' : ''}${hit.guardBroken ? '構えを崩されていた。' : ''}` : '最後に受けた傷の記録はない。';
  show(`<div class="story"><div>
    <div class="year">${esc(battleName)}</div>
    <h2>討たれた。命を落とした</h2>
    <p>${esc(G.name)}（${esc(rankLabel(G))}）、この地に果てる。<br>倒した敵 ${last.stats?.kills ?? 0}人・累計戦功 ${G.merit}</p>
    ${hit ? `<p>${esc(wounds)}</p>` : ''}
    <button class="btn primary" id="b-dead" style="position:sticky;bottom:12px;z-index:2">タイトルへ</button>
    ${downHtml(downInfo)}
  </div></div>`, false, (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); onTitle(); } });
  $('b-dead').onclick = onTitle;   // 左上にも同じ釦を置かない（W048）
  $('b-dead').focus({ preventScroll: true });
  sfx('horagai', 0.5);
}

// ---------------- 合印を定める ----------------
export function aijirushiScreen(G, onDone, to = '城下') {
  // 行き先（次の戦へ・装備変更から来た時も「城下へ」と書かない。11/10 戦間の流し）
  const kinds = [['ichimonji', '一文字', 'まっすぐな一本の線。遠くからでも見分けやすい'], ['maru', '丸', '円い印。組の和を表す'], ['igeta', '井桁', '井戸の枠の形。固い守りを表す']];
  // 530：押してすぐ決めず、選ぶ → 組の旗の並びで確かめる → 決める の二段にする
  let sel = null, done = false;
  const pick = (k) => {
    sel = k; sfx('ui');
    document.querySelectorAll('.aiji button').forEach((b) => { b.classList.toggle('on', b.dataset.k === sel); b.setAttribute('aria-pressed', b.dataset.k === sel); });
    const K = kinds.find(([x]) => x === k);
    $('aj-look').innerHTML = `<div class="aj-row">${Array.from({ length: Math.min(8, RANKS[G.rank].squad || 5) }, () => '<canvas width="30" height="60"></canvas>').join('')}</div><p><b>${esc(K[1])}</b>　${esc(K[2])}</p>`;
    $('aj-look').querySelectorAll('canvas').forEach((c) => drawMon(c.getContext('2d'), k, 30, 60));
    $('aj-choice').textContent = `「${K[1]}」の印に決めて、${to}へ進みます。`;
  };
  const decide = () => { if (!sel || done) return; done = true; G.aijirushi = sel; sfx('taiko', 0.6); onDone(); };
  show(`<style>
    .wrap.aj-screen { height: 100%; box-sizing: border-box; padding-block: 0; display: flex; flex-direction: column; }
    .aj-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding-block: 24px 8px; }
    .aj-actions { flex: 0 0 auto; background: var(--sumi); padding: 8px 0 calc(8px + env(safe-area-inset-bottom, 0px)); }
    .aj-actions .row { margin: 0; gap: 8px; justify-content: flex-end; }
    .aj-actions .btn { min-height: 48px; }
    #aj-choice { margin: 0 0 8px; font-size: max(15px, calc(15px * var(--text-scale, 1))); line-height: 1.6; }
    .aiji button.on { border-color: var(--kin); box-shadow: inset 0 0 0 1px var(--kin); background: rgba(var(--iro-kin-c,194,162,90),.08); }
    .aiji button { min-height: 44px; }
    #aj-look { min-height: 96px; margin: 4px 0 16px; }
    #aj-look .aj-row { display: flex; gap: 10px; align-items: flex-end; }
    #aj-look canvas { width: 30px; height: 60px; border-left: 2px solid var(--iro-kin-5,#5a4630); padding-left: 2px; }
    #aj-look p { margin: 8px 0 0; font-size: max(12px, calc(14px * var(--text-scale, 1))); color: var(--washi-dim); } #aj-look b { color: var(--kin); font-weight: 500; }
    /* k365-cloud-44（森部の後・874×402）：題と説明で三つの印の名が下に隠れ、送らないと見えなかった。横の携帯では題を詰め、
       下の決める釦と同じ事を言う一文（aj-choice）と操作の説明（note）は出さない */
    @media (max-height: 500px) {
      .aj-body { padding-block: 10px 4px; }
      .aj-screen h2 { font-size: max(12px, calc(22px * var(--text-scale, 1))) !important; margin: 2px 0 6px !important; }
      .aj-screen .lead { margin: 0; font-size: max(12px, calc(14px * var(--text-scale, 1))); line-height: 1.5; }
      .aj-screen .aiji { margin: 10px 0; }
      .aj-screen .aiji button { padding: 8px; gap: 4px; }
      .aj-screen .aiji canvas { width: 40px; height: 80px; }
      #aj-look { min-height: 0; margin: 0 0 4px; }
      .aj-screen .note, #aj-choice, #aj-look p { display: none; }   /* 11/21 k365-cloud-48：932×430 で印の説明の一行が下で半分切れた。印の名は釦にあるので短い画面では出さない */
    }
  </style><div class="wrap aj-screen"><div class="aj-body">
    <div class="eyebrow">組の合印</div>
    <h2 style="font-family:var(--display);font-size:max(12px, calc(34px * var(--text-scale, 1)));letter-spacing:.1em;margin:8px 0 12px">預かる組に、印を定める</h2>
    <p class="lead">組を預かった者は、配下の足軽の指物に組の合印を付ける。<br>戦場で、自分の後ろに並ぶ旗がこれになる。</p>
    <div class="aiji" role="group" aria-label="合印">${kinds.map(([k, n], i) => `<button data-k="${k}" aria-pressed="false" aria-label="${n}の合印を選ぶ"><canvas width="60" height="120" data-mon="${k}"></canvas>${i + 1}．${n}</button>`).join('')}</div>
    <div id="aj-look" aria-live="polite"><p>印を選ぶと、組の旗の並びがここに出ます。</p></div>
    <p class="note">${isTouch ? '印を押して選び、下の釦で決めます' : '数字釦 1〜3 で選び、決めの釦で決めます'}。一度決めた印は、この先ずっと組の旗になります。</p>
    </div><div class="aj-actions"><p id="aj-choice" aria-live="polite"></p><div class="row"><button class="btn primary" id="aj-ok">次へ（${esc(to)}へ）</button></div></div>
  </div>`, false, (e) => { const i = ['1', '2', '3'].indexOf(e.key); if (i >= 0) pick(kinds[i][0]); else if (e.key === 'Enter') { e.preventDefault(); decide(); } });
  document.querySelectorAll('canvas[data-mon]').forEach((c) => drawMon(c.getContext('2d'), c.dataset.mon, 60, 120));
  document.querySelectorAll('.aiji button').forEach((b) => b.onclick = () => pick(b.dataset.k));
  $('aj-ok').onclick = decide;
  // はじめに一文字の旗を見せる。ほかの印も選べ、次へを押すまでは確定しない。
  pick(kinds[0][0]);
  $('aj-ok').focus({ preventScroll: true });
}

// ---------------- 城下（拠点） ----------------
const TOWNS_O = {
  1: { place: '清洲 城下', when: '永禄三年　夏' },
  2: { place: '清洲 城下', when: '永禄四年　夏' },
};

// 宿で聞く噂（次の戦の手がかり）
const RUMORS_O = {
  1: ['美濃の斎藤勢は、先手を前に出して様子を見るのが常らしい', '林の陰から横を突かれると、どんな備えも崩れるものよ'],
  2: ['墨俣は川に面しておる。川沿いから回り込まれると厄介じゃ', '柵の内からなら、槍は届いても敵の刀は届かん'],
};

// 施設の小さな絵
const TAB_ICON = {
  boss: '<svg viewBox="0 0 24 24"><path d="M3 11 L12 4 L21 11"/><path d="M5 10 V20 H19 V10"/><path d="M10 20 V14 H14 V20"/></svg>',
  squad: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 20 C3 14, 13 14, 13 20"/><path d="M11 20 C11 14, 21 14, 21 20"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path d="M4 20 L18 6"/><path d="M18 6 L21 3 L20 7 Z"/><path d="M8 4 C 11 6, 11 10, 8 12"/></svg>',
  train: '<svg viewBox="0 0 24 24"><path d="M6 20 V8"/><path d="M4 8 H8"/><path d="M12 20 L18 4"/><circle cx="18" cy="16" r="3"/></svg>',
  inn: '<svg viewBox="0 0 24 24"><path d="M3 18 H21"/><path d="M5 18 V10 H19 V18"/><path d="M8 10 V7 H16 V10"/></svg>',
  people: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18"/><path d="M8 8 H16 M8 12 H16 M8 16 H13"/></svg>',
  journal: '<svg viewBox="0 0 24 24"><path d="M5 4 H17 L19 6 V20 H5 Z"/><path d="M8 9 H15 M8 13 H15"/></svg>',
  stable: '<svg viewBox="0 0 24 24"><path d="M4 14 C 6 8, 12 7, 15 9 L 19 6 L 18 11 L 16 12 L 16 19"/><path d="M7 14 V19 M12 13 V19"/></svg>',
  realm: REALM_ICON,
};

// 次の戦の作戦図（上官が見せる）
function missionDiagramO(town) {
  if (town === 1) return `<svg class="mdiag" viewBox="0 0 300 150" width="100%">
    <rect x="0" y="0" width="300" height="150" fill="rgba(111,138,78,.08)"/>
    <text x="10" y="16" fill="var(--iro-washi-3,#b9b09c)" font-size="12">北（斎藤勢）</text>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${100 + i * 12}" y="40" width="9" height="6" fill="var(--iro-shu,#c0452e)"/>`).join('')}<text x="98" y="34" fill="var(--iro-shu-2,#e36a52)" font-size="12">敵の先手</text>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${100 + i * 12}" y="100" width="9" height="6" fill="var(--iro-ai,#5b7aa6)"/>`).join('')}<text x="98" y="122" fill="var(--iro-ai-2,#8fb0e0)" font-size="12">前備</text>
    <circle cx="240" cy="70" r="16" fill="rgba(111,138,78,.35)"/><text x="228" y="98" fill="var(--iro-washi-3,#b9b09c)" font-size="12">林の端</text>
    <path d="M240 70 L175 45" stroke="var(--iro-kin,#c2a25a)" stroke-width="2" marker-end="url(#ar)"/><text x="190" y="72" fill="var(--iro-kin,#c2a25a)" font-size="12">横腹を突く</text>
    <defs><marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="var(--iro-kin,#c2a25a)"/></marker></defs>
  </svg>`;
  if (town === 2) return `<svg class="mdiag" viewBox="0 0 300 150" width="100%">
    <rect x="0" y="0" width="300" height="150" fill="rgba(111,138,78,.08)"/>
    <rect x="240" y="0" width="60" height="150" fill="rgba(70,95,105,.45)"/><text x="248" y="140" fill="var(--iro-ai-2,#8fb0c0)" font-size="12">長良川</text>
    <rect x="120" y="50" width="60" height="50" fill="none" stroke="var(--iro-kin,#c2a25a)" stroke-width="2"/><text x="128" y="80" fill="var(--iro-kin,#c2a25a)" font-size="12">墨俣の砦</text>
    <path d="M150 5 L150 45" stroke="var(--iro-shu-2,#e36a52)" stroke-width="2" marker-end="url(#ar2)"/><text x="156" y="20" fill="var(--iro-shu-2,#e36a52)" font-size="12">北から</text>
    <path d="M20 75 L115 75" stroke="var(--iro-shu-2,#e36a52)" stroke-width="2" marker-end="url(#ar2)"/><text x="24" y="68" fill="var(--iro-shu-2,#e36a52)" font-size="12">西から</text>
    <path d="M225 10 L185 50" stroke="var(--iro-shu-2,#e36a52)" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#ar2)"/><text x="196" y="16" fill="var(--iro-shu-2,#e36a52)" font-size="12">川沿い？</text>
    <defs><marker id="ar2" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="var(--iro-shu-2,#e36a52)"/></marker></defs>
  </svg>`;
  return '';
}

// 戦の道のり（尾張・美濃）
function campaignMapO(G) {
  const nodes = [
    { n: '清洲', x: 150, y: 150, home: true },
    { n: '桶狭間', x: 250, y: 215, b: 0 },
    { n: '森部', x: 95, y: 70, b: 1 },
    { n: '墨俣', x: 150, y: 45, b: 2 },
  ];
  const next = G.battle;
  return `<svg class="cmap" viewBox="0 0 320 250" width="100%">
    <path d="M10 110 C 80 100, 200 90, 310 110" stroke="rgba(236,228,210,.15)" stroke-dasharray="4 4" fill="none"/>
    <text x="16" y="100" fill="var(--iro-washi-5,#7d7566)" font-size="11">美濃</text><text x="16" y="130" fill="var(--iro-washi-5,#7d7566)" font-size="11">尾張</text>
    <path d="M60 10 C 90 60, 120 90, 110 250" stroke="var(--iro-ai,#4f6f86)" stroke-width="3" fill="none" opacity=".6"/><text x="118" y="236" fill="var(--iro-ai,#6f8aa0)" font-size="11">木曽川</text>
    <path d="M40 10 C 70 50, 90 80, 70 250" stroke="var(--iro-ai,#4f6f86)" stroke-width="2" fill="none" opacity=".45"/><text x="44" y="236" fill="var(--iro-ai,#6f8aa0)" font-size="11">長良川</text>
    ${nodes.filter((d) => !d.home).map((d) => `<line x1="150" y1="150" x2="${d.x}" y2="${d.y}" stroke="rgba(194,162,90,.25)" stroke-dasharray="3 3"/>`).join('')}
    ${nodes.map((d) => {
      const done = d.b !== undefined && d.b < next;
      const cur = d.b === next;
      return `<g><circle cx="${d.x}" cy="${d.y}" r="${d.home ? 7 : 9}" fill="${d.home ? '#ece4d2' : done ? '#c2a25a' : cur ? '#c0452e' : '#2c2821'}" stroke="var(--iro-sumi,#14120f)" stroke-width="2">${cur && !RM() ? '<animate attributeName="r" values="9;12;9" dur="1.6s" repeatCount="indefinite"/>' : ''}</circle>
      <text x="${d.x}" y="${d.y + 24}" fill="${cur ? '#f3e6c4' : '#b9b09c'}" font-size="12" text-anchor="middle">${d.n}${done ? '　済' : cur ? '　次' : ''}</text></g>`;
    }).join('')}
  </svg>`;
}

// 人物録
const PEOPLE_O = [
  { k: 'nobunaga', n: '織田信長', r: '尾張の大名', t: '桶狭間で今川義元を破り、名を天下に知られる。手柄を立てた者を身分に関わりなく取り立てる。' },
  { k: 'genpachi', n: '源八', r: '組頭', t: '桶狭間での最初の上官。口は悪いが面倒見がよい。「首は捨てよ」の下知を叩き込んだ男。' },
  { k: 'yashichi', n: '弥七', r: '同輩の足軽', t: '同じ組で槍を並べた同輩。気のいい男で、何かと話しかけてくる。' },
  { k: 'osawa', n: '大沢勘兵衛', r: '足軽大将', t: '森部で初めて組を預けてくれた上官。機を待てる者を重んじる。' },
  { k: 'tokichiro', n: '木下藤吉郎', r: '普請奉行', t: '草履取りから身を起こしたと噂される男。口が達者で、妙に人に好かれる。のちの羽柴秀吉。', min: 2 },
  { k: 'yoshimoto', n: '今川義元', r: '駿河・遠江・三河の大名', t: '「海道一の弓取り」と呼ばれた大大名。桶狭間で討たれた。' },
  { k: 'hibino', n: '日比野下野守', r: '斎藤方の武将', t: '森部の戦いで斎藤勢を率いて戦い、討ち死にした。', min: 1 },
];

const MISSIONS_O = {
  1: { title: '美濃・森部へ', text: '斎藤義龍が急死した。殿は美濃へ兵を出される。その方には五人を預け、先手の横を突く役を与える。' },
  2: { title: '墨俣の砦普請を守れ', text: '長良川の西、墨俣に砦を築く。普請を任されたのは木下藤吉郎という男じゃ。斎藤勢の邪魔が入る。組を率いて守り抜け。' },
};

function talksO(G, town, lastResult) {
  const n = G.name;
  const T = [];
  if (town === 1) {
    const headV = lastResult?.lines.some((l) => l.label === '命令違反' && l.detail.includes('首'));
    T.push({
      id: 'gen1', who: '組頭 源八', rel: 'genpachi', at: 'boss',
      lines: [
        headV ? `${n}、首は捨てよと言うたのを忘れたか。……まあよい、よう戦うた` : `${n}、桶狭間ではよう働いた。わしも鼻が高いわ`,
        '殿は手柄を立てた者を身分に関わりなく取り立てなさる。お主にも目をかけておられるぞ',
      ],
      choices: [
        { t: '源八殿のお引き立てのおかげにございます', fx: { like: 6 }, sup: 3, reply: 'はっは、口の上手い奴め。次も頼むぞ' },
        { t: '次は、もっと大きな手柄を立ててご覧に入れます', fx: { trust: 6 }, reply: 'その意気じゃ。じゃが命あっての物種ぞ' },
      ],
    });
    T.push({
      id: 'ya1', who: '同輩 弥七', rel: 'yashichi', at: 'inn',
      lines: [`おい${n}、聞いたか。お主、足軽に取り立てられるそうじゃな`, 'わしはまだ槍一本の足軽よ。……ちと羨ましいのう'],
      choices: [
        { t: '弥七、わしの組に来ぬか', fx: { like: 8, trust: 4 }, join: 'yashichi', reply: 'ほ、本当か！　お主の下なら喜んで槍を振るうわ（弥七が組に加わった）' },
        { t: '運がよかっただけだ', fx: { like: 4 }, reply: '運も実力のうちよ。次の戦でも死ぬなよ' },
      ],
    });
  } else if (town === 2) {
    T.push({
      id: 'osa1', who: '足軽大将 大沢勘兵衛', rel: 'osawa', at: 'boss',
      lines: [`${n}、森部の働き、しかと見た`, lastResult && lastResult.lines.some((l) => l.label === '命令違反')
        ? 'じゃが合図の前に動いたのはいかん。組頭は、待つことも仕事のうちじゃ'
        : lastResult && lastResult.lines.some((l) => l.label === '側面攻撃成功')
          ? '横槍を入れる機を待てる者は少ない。組頭として申し分ない'
          : '先手を崩したのは見事。次は横腹を突くことも覚えよ'],
      choices: [
        { t: '部下がよく動いてくれました', fx: { trust: 6, like: 4 }, sup: 3, reply: '手柄を部下に分けられる者は、よい大将になる' },
        { t: 'もっと大きな組を率いとうございます', fx: { trust: 3 }, reply: '焦るな。次の戦で結果を出せば、わしが推挙してやる' },
      ],
    });
    T.push({
      id: 'ya2', who: '弥七', rel: 'yashichi', at: 'inn',
      lines: ['近ごろ、木下藤吉郎という男の噂を聞くか？', '草履取りから成り上がったとかで、口が達者で妙に人に好かれるそうじゃ'],
      choices: [
        { t: '会ってみたいものだ', fx: { like: 3 }, reply: 'お主と気が合うかもしれんな。どっちも成り上がり者じゃ' },
        { t: '口先だけの男ではないか', fx: { trust: 3 }, reply: 'さあのう。じゃが殿はそういう者を好まれるからの' },
      ],
    });
  }
  return T;
}

// ---------------- 長篠編の城下 ----------------
// place・when：見出し。mood：その場の一言。fac：施設ごとの場の説明。next：城下での選択が次の戦にどう効くか
const TOWNS_N = {
    1: { place: '長篠城 本丸', when: '天正三年　五月十八日', mood: '囲みが解けた。焼け落ちた櫓の煙が、まだ川霧に混じっている',
    sky: 'linear-gradient(180deg, #3b2a22 0%, #5a3a2a 45%, #2a2019 100%)',
    fac: { boss: '本丸の城主の間。奥平様が、煤けた鎧のまま座っておられる', squad: '本丸の石垣の陰。預かる者たちが槍を磨いている', shop: '本丸の武具蔵。籠城で残った具足を分けてもらう', train: '本丸の広場。焼け跡を片付けながら槍を振る', inn: '炊き出しの小屋。久しぶりの粥の湯気が立つ', stable: '城の厩。籠城で痩せた馬が数頭残るのみ' },
    next: { spear: '夜の砦は狭い。柵の内での一突きが重くなる', vit: '夜の山越えは長い。走っても気力が尽きにくい', lead: '初めて預かる五人が、砦の兵に崩されにくくなる', drill: '五人の体と槍が鍛えられ、夜討ちで押し負けにくい', shop: '暗い砦の中では、兜と胴が不意の一撃を防ぐ', feast: '夜の山越えの前の腹ごしらえ。組の士気が高いまま砦へ着く', rest: '傷を抱えたまま夜の山は越えられない' } },
  2: { place: '設楽原 徳川の陣所', when: '天正三年　五月二十一日 朝', mood: '連吾川の西、三重の柵の内。朝霧の向こうに武田の旗が並ぶ',
    sky: 'linear-gradient(180deg, #27313a 0%, #45525a 50%, #1f2226 100%)',
    fac: { boss: '酒井様の陣幕の内。床几の前に絵図が広げてある', squad: '柵の裏の持ち場。組の者が杭を打ち直している', shop: '陣の具足方。出陣前の最後の手入れ', train: '柵の裏の空き地。騎馬を止める槍の構えを繰り返す', inn: '陣小屋。鉄砲衆が火縄を干している', stable: '陣の馬繋ぎ。使番の馬が行き来する' },
    next: { spear: '柵の前で足の止まった騎馬を突く一撃が重くなる', vit: '柵の切れ目へ駆けつける足が保つ', lead: '十五人の組が、騎馬の突っ込みに怯みにくい', drill: '十五人の練度が上がり、柵の守りが固くなる', shop: '鉄砲の流れ弾と騎馬の槍に、具足の防御が効く', feast: '長い待ちでも、組の士気が落ちにくい', rest: '傷を抱えたままでは、柵の内で踏みとどまれない' } },
  3: { place: '岡崎 城下', when: '天正三年　夏', mood: '長篠の勝ち戦に沸く町。市が立ち、鍛冶の槌の音が響く',
    sky: 'linear-gradient(180deg, #3a3a30 0%, #6a5f45 55%, #2a261e 100%)',
    fac: { boss: '岡崎城下、大久保様の屋敷。庭で若い侍が弓を引いている', squad: '長屋の前の路地。組の者が褒美の銭を数えている', shop: '鍛冶町の具足屋。長篠の褒美で賑わう', train: '城下の馬場。城攻めの梯子を掛ける稽古もできる', inn: '伝馬町の旅籠。旅の商人が遠江の噂を運んでくる', stable: '城下の馬喰町。遠江攻めに備えて馬が集まる' },
    next: { spear: '門の内の乱戦で押し負けにくくなる', vit: '堀を越えて門まで走る間、息が切れにくい', lead: '二十人の組の攻めが強まり、門で崩れにくい', drill: '弓も槍も練度が上がり、城からの打って出に耐える', shop: '城から降る矢玉に、具足が効く', feast: '城攻めの長丁場でも、組の士気が保つ', rest: '傷を抱えたまま城攻めには出られない' } },
};
// 見出しの絵（城と町の影）
function townArtN(town) {
  const hill = (d, c, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}"/>`;
  // 簡単な櫓・天守（x,y は石垣の下の中ほど、s は大きさ）
  const keep = (x, y, s, tiers = 2, c = '#15120e') => {
    let g = `<path d="M${x - 22 * s} ${y} L${x - 17 * s} ${y - 12 * s} L${x + 17 * s} ${y - 12 * s} L${x + 22 * s} ${y} Z" fill="${c}"/>`;
    let yy = y - 12 * s, w = 15 * s;
    for (let i = 0; i < tiers; i++) {
      g += `<rect x="${x - w * 0.8}" y="${yy - 9 * s}" width="${w * 1.6}" height="${9 * s}" fill="${c}"/>`;
      g += `<path d="M${x - w * 1.25} ${yy - 8 * s} L${x} ${yy - 16 * s} L${x + w * 1.25} ${yy - 8 * s} Z" fill="${c}"/>`;
      yy -= 11 * s; w *= 0.7;
    }
    return g;
  };
  const roofs = (x0, x1, y, c, seed = 1) => {
    let g = '', x = x0, k = seed;
    while (x < x1) { k = (k * 9301 + 49297) % 233280; const w = 14 + (k % 12), h = 5 + (k % 5); g += `<rect x="${x}" y="${y - h}" width="${w - 2}" height="${h + 8}" fill="${c}"/><path d="M${x - 3} ${y - h} L${x + w / 2 - 1} ${y - h - 6} L${x + w + 1} ${y - h} Z" fill="${c}"/>`; x += w + 1; }
    return g;
  };
  const flags = (xs, y, c, h = 16) => xs.map((x) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - h}" stroke="var(--iro-sumi,#15120e)" stroke-width="1"/><rect x="${x}" y="${y - h}" width="3.5" height="${h * 0.55}" fill="${c}"/>`).join('');
  const smoke = (x, y, h) => `<path d="M${x} ${y} C ${x - 10} ${y - h * 0.3}, ${x + 12} ${y - h * 0.55}, ${x - 4} ${y - h}" stroke="rgba(200,190,175,.28)" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  const svg = (inner) => `<svg viewBox="0 0 600 132" preserveAspectRatio="xMidYMax slice" width="100%" height="100%" style="position:absolute;inset:0" aria-hidden="true">${inner}</svg>`;
  // 左の見出しの字が読めるよう、左ほど暗くする
  const shade = '<defs><linearGradient id="thShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".55" stop-color="#000" stop-opacity="0"/></linearGradient></defs><rect width="600" height="132" fill="url(#thShade)"/>';
  if (town === 1) return svg(`
    ${hill('M0 88 C 80 74, 160 80, 240 76 C 330 70, 420 80, 600 72 V132 H0 Z', '#3a2a22', 0.8)}
    ${flags([60, 72, 84, 130, 142, 196], 80, '#8e2f1f', 11)}
    ${hill('M300 132 V96 C 330 86, 360 66, 392 60 L 520 58 C 540 66, 556 84, 580 132 Z', '#1d1813')}
    ${keep(450, 60, 1.4, 2)}
    <path d="M392 62 L 400 48 M404 61 L 412 47 M505 58 L 512 45 M518 58 L 523 48" stroke="var(--iro-sumi,#15120e)" stroke-width="2"/>
    ${smoke(404, 52, 50)}${smoke(512, 50, 44)}
    <path d="M0 120 C 120 110, 220 124, 320 116 C 420 108, 500 122, 600 114 V132 H0 Z" fill="var(--iro-sumi-4,#2c3a40)" opacity=".85"/>
    <path d="M0 127 C 150 119, 260 131, 600 123" stroke="rgba(200,215,220,.25)" stroke-width="1" fill="none"/>${shade}`);
  if (town === 2) return svg(`
    ${hill('M0 70 C 100 60, 200 66, 300 60 C 400 54, 500 64, 600 58 V132 H0 Z', '#3d474e', 0.75)}
    ${flags([250, 262, 274, 330, 342, 354, 420, 432, 444, 520, 532, 544, 556], 66, '#8e2f1f', 11)}
    <path d="M0 84 C 200 80, 400 86, 600 82 V88 C 400 92, 200 86, 0 90 Z" fill="var(--iro-ai,#5a7384)" opacity=".55"/>
    ${hill('M0 132 V96 C 150 92, 300 98, 600 94 V132 Z', '#232a2e')}
    ${[0, 1, 2].map((j) => Array.from({ length: 44 }, (_, i) => `<line x1="${170 + i * 10 + j * 4}" y1="${98 + j * 4}" x2="${170 + i * 10 + j * 4}" y2="${85 + j * 4}" stroke="var(--iro-sumi,#121211)" stroke-width="1.7"/>`).join('') + `<line x1="${168 + j * 4}" y1="${90 + j * 4}" x2="${604}" y2="${90 + j * 4}" stroke="var(--iro-sumi,#121211)" stroke-width="1.1"/>`).join('')}
    ${flags([260, 330, 390, 520], 110, '#ece4d2', 30)}
    <path d="M450 132 V110 Q 490 114, 530 110 Q 570 114, 604 110 V132 Z" fill="var(--iro-washi-3,#b8ae98)" opacity=".16"/>
    <path d="M446 108 Q 490 113, 530 108 Q 570 113, 604 108" stroke="rgba(20,18,15,.7)" stroke-width="1.5" fill="none"/>
    ${[470, 490, 510, 550, 570, 590].map((x) => `<line x1="${x}" y1="112" x2="${x}" y2="132" stroke="rgba(20,18,15,.35)" stroke-width="1"/>`).join('')}
    <circle cx="530" cy="121" r="6" fill="none" stroke="rgba(20,18,15,.55)" stroke-width="2"/>
    <rect x="0" y="0" width="600" height="132" fill="url(#mistN2)"/>
    <defs><linearGradient id="mistN2" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#9fb0ba" stop-opacity="0"/><stop offset=".6" stop-color="#9fb0ba" stop-opacity=".2"/><stop offset=".78" stop-color="#9fb0ba" stop-opacity="0"/></linearGradient></defs>${shade}`);
  if (town === 3) return svg(`
    ${hill('M0 80 C 120 68, 240 76, 360 70 C 460 64, 540 72, 600 68 V132 H0 Z', '#4a4434', 0.7)}
    ${hill('M420 132 V96 C 450 80, 470 64, 500 60 L 560 60 C 575 70, 590 90, 600 132 Z', '#1f1b15')}
    ${keep(530, 60, 1.25, 3)}
    ${roofs(180, 440, 108, '#1a1712', 3)}
    ${roofs(140, 470, 122, '#15120e', 7)}
    ${smoke(250, 98, 30)}${smoke(360, 98, 26)}
    ${flags([300, 410], 100, '#ece4d2', 18)}
    <path d="M0 128 C 180 122, 360 132, 600 126 V132 H0 Z" fill="var(--iro-sumi-4,#3c4a48)" opacity=".7"/>${shade}`);
  return '';
}
// 強右衛門を送り出す前の城下は、長篠城本丸の中身を使い回す（日付と気配だけ替える）
TOWNS_N[0.5] = { ...TOWNS_N[1], when: '天正三年　五月十四日 夕', mood: '囲まれて四日。兵糧蔵の焼け跡に、夕餉の煙も上がらない' };

const RUMORS_N = {
  0.5: ['川の瀬は夜なら渡れる。武田の見張りは松明で分かる', '強右衛門殿は足が速い。見つからねば、三日で岡崎に着く'],
  1: ['鳶ヶ巣山の砦は尾根に五つ並んでおるそうな。一つ落とせば、隣の砦からも見える', '夜の山では声を立てるな。松明も消して進むのが酒井様のやり方じゃ'],
  2: ['武田の騎馬は、柵の前でいったん足が止まる。そこが突きどころよ', '鉄砲は込め直しに間がかかる。その間を槍で埋めるのが足軽の役目'],
  3: ['諏訪原の城は、丸い馬出と三日月の堀で守られておるそうな', '門さえ破れば、城の中は狭い。組をまとめて押し込め'],
};
const MISSIONS_N = {
  0.5: { title: '鳥居強右衛門を岡崎へ送り出せ', text: '城の兵糧は尽きかけておる。強右衛門が囲みを抜け、岡崎の殿へ後詰を願いに走る。夜の川を下る道を、その方が守れ。見つかれば全てが終わる。' },
  1: { title: '鳶ヶ巣山の砦を夜討ちせよ', text: '酒井忠次様が別働隊を率い、夜の山を越えて鳶ヶ巣山の砦を背後から突く。城を抜けたその方にも五人を預ける。声を立てず、法螺の合図で一斉にかかれ。' },
  2: { title: '設楽原の馬防柵を守れ', text: '鳶ヶ巣山が落ち、武田は背を断たれた。勝頼は設楽原へ打って出てくる。その方の組は大久保忠世様の手に加わり、柵の内を守れ。' },
  3: { title: '遠江・諏訪原城を攻めよ', text: '殿は長篠の勢いのまま遠江へ攻め入られる。大井川を見下ろす諏訪原の城を落とせ。丸馬出から打って出る敵を受け止め、門を破れ。' },
};
const PEOPLE_N = [
  { k: 'ieyasu', n: '徳川家康', r: '三河・遠江の大名', mon: 'tokugawa', t: '武田に押され続けた三河の主。長篠の勝ちで、遠江を取り戻す足がかりを得る。' },
  { k: 'okudaira', n: '奥平信昌', r: '長篠城主', mon: 'okudaira', t: '武田から徳川へ寝返り、わずか五百で長篠城を守り抜いた若い城主。' },
  { k: 'sune', n: '鳥居強右衛門', r: '奥平家の足軽', mon: 'okudaira', t: '囲みを抜けて岡崎へ走り、援軍の報せを持ち帰ろうとして捕らえられた。「援軍は来る」と城へ叫んだと伝わる。', min: 1 },
  { k: 'yashichi', n: '弥七', r: '同輩の足軽', mon: 'tokugawa', t: '籠城で槍を並べた同輩。気のいい男で、何かと話しかけてくる。' },
  { k: 'sakai', n: '酒井忠次', r: '徳川の宿老', mon: 'katabami', t: '鳶ヶ巣山の夜討ちを進言し、自ら別働隊を率いた。', min: 1 },
  { k: 'okubo', n: '大久保忠世', r: '徳川の侍大将', mon: 'okubo', t: '設楽原で柵の内の一手を率いた。兵を叱るのも褒めるのも大きな声の男。', min: 2 },
  { k: 'katsuyori', n: '武田勝頼', r: '甲斐・信濃の大名', mon: 'takeda', t: '信玄の跡を継いだ武田の主。長篠で多くの宿将を失う。' },
  { k: 'yamagata', n: '山県昌景', r: '武田の宿将', mon: 'akazonae', t: '赤備えを率いた武田随一の猛将。設楽原で討ち死にした。', min: 3 },
];
const REL_N = [['okudaira', '奥平'], ['sakai', '酒井'], ['okubo', '大久保'], ['yashichi', '弥七']];
function missionDiagramN(town) {
  const ar = (id, c) => `<defs><marker id="${id}" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="${c}"/></marker></defs>`;
  if (town === 1) return `<svg class="mdiag" viewBox="0 0 300 150" width="100%">
    <rect width="300" height="150" fill="rgba(111,138,78,.08)"/>
    <path d="M10 60 C 80 40, 200 35, 290 55" stroke="rgba(236,228,210,.3)" stroke-width="10" fill="none"/><text x="12" y="30" fill="var(--iro-washi-3,#b9b09c)" font-size="11">尾根（鳶ヶ巣山）</text>
    ${[50, 100, 150, 200, 255].map((x, i) => `<rect x="${x}" y="${44 - (i === 4 ? 6 : 0)}" width="${i === 4 ? 16 : 11}" height="${i === 4 ? 16 : 11}" fill="none" stroke="var(--iro-shu-2,#e36a52)" stroke-width="2"/>`).join('')}
    <path d="M40 140 C 60 110, 80 90, 95 70" stroke="var(--iro-kin,#c2a25a)" stroke-width="2" stroke-dasharray="4 3" fill="none" marker-end="url(#an1)"/><text x="50" y="132" fill="var(--iro-kin,#c2a25a)" font-size="11">夜の山越え</text>
    <text x="210" y="90" fill="var(--iro-shu-2,#e36a52)" font-size="11">五つの砦を順に</text>${ar('an1', '#c2a25a')}
  </svg>`;
  if (town === 2) return `<svg class="mdiag" viewBox="0 0 300 150" width="100%">
    <rect width="300" height="150" fill="rgba(111,138,78,.08)"/>
    <path d="M190 0 C 185 50, 195 100, 188 150" stroke="var(--iro-ai,#4f6f86)" stroke-width="4" fill="none"/><text x="196" y="140" fill="var(--iro-ai-2,#8fb0c0)" font-size="11">連吾川</text>
    ${[120, 132, 144].map((x) => `<line x1="${x}" y1="10" x2="${x}" y2="140" stroke="var(--iro-kin,#c2a25a)" stroke-width="2" stroke-dasharray="10 4"/>`).join('')}<text x="60" y="20" fill="var(--iro-kin,#c2a25a)" font-size="11">三重の馬防柵</text>
    ${[35, 75, 115].map((y) => `<path d="M285 ${y} L205 ${y}" stroke="var(--iro-shu-2,#e36a52)" stroke-width="2" marker-end="url(#an2)"/>`).join('')}<text x="232" y="20" fill="var(--iro-shu-2,#e36a52)" font-size="11">武田の騎馬</text>${ar('an2', '#e36a52')}
  </svg>`;
  if (town === 3) return `<svg class="mdiag" viewBox="0 0 300 150" width="100%">
    <rect width="300" height="150" fill="rgba(111,138,78,.08)"/>
    <circle cx="210" cy="75" r="48" fill="rgba(236,228,210,.06)" stroke="var(--iro-shu-2,#e36a52)" stroke-width="2"/><text x="190" y="80" fill="var(--iro-shu-2,#e36a52)" font-size="11">本曲輪</text>
    <path d="M150 40 A 45 45 0 0 0 150 110" stroke="var(--iro-ai,#4f6f86)" stroke-width="4" fill="none"/><text x="100" y="30" fill="var(--iro-ai-2,#8fb0c0)" font-size="11">三日月堀</text>
    <circle cx="140" cy="75" r="10" fill="none" stroke="var(--iro-shu-2,#e36a52)" stroke-width="2"/><text x="112" y="100" fill="var(--iro-shu-2,#e36a52)" font-size="11">丸馬出</text>
    <path d="M30 75 L125 75" stroke="var(--iro-kin,#c2a25a)" stroke-width="2" marker-end="url(#an3)"/><text x="30" y="68" fill="var(--iro-kin,#c2a25a)" font-size="11">寄せ手</text>${ar('an3', '#c2a25a')}
  </svg>`;
  return '';
}
function campaignMapN(G) {
  const home = { n: '岡崎', x: 90, y: 185 };
  // 名の置き場（dx, dy, 寄せ）：近い三つの名が重ならないように
  // 印の番号は戦の id から引く（戦が増えても済・次がずれない）
  const bi = (id) => BATTLES.findIndex((x) => x.id === id);
  const nodes = [{ n: '長篠城', x: 205, y: 95, b: bi('nagashinojo'), lx: 16, ly: 22, a: 'start' }, { n: '豊川', x: 190, y: 138, b: bi('sune'), lx: 0, ly: 20, a: 'middle' }, { n: '鳶ヶ巣山', x: 238, y: 72, b: bi('tobinosu'), lx: 0, ly: -16, a: 'middle' }, { n: '設楽原', x: 172, y: 110, b: bi('shitaragahara'), lx: -14, ly: 20, a: 'end' }, { n: '諏訪原', x: 292, y: 205, b: bi('suwahara') }].filter((d) => d.b >= 0);
  const next = G.battle;
  return `<svg class="cmap" viewBox="0 0 320 250" width="100%">
    <path d="M250 0 C 240 80, 260 160, 250 250" stroke="rgba(236,228,210,.15)" stroke-dasharray="4 4" fill="none"/>
    <text x="16" y="30" fill="var(--iro-washi-5,#7d7566)" font-size="11">三河</text><text x="266" y="30" fill="var(--iro-washi-5,#7d7566)" font-size="11">遠江</text>
    <path d="M210 20 C 190 90, 150 150, 70 240" stroke="var(--iro-ai,#4f6f86)" stroke-width="3" fill="none" opacity=".6"/><text x="60" y="232" fill="var(--iro-ai,#6f8aa0)" font-size="11">豊川</text>
    <path d="M300 60 C 300 120, 296 180, 304 250" stroke="var(--iro-ai,#4f6f86)" stroke-width="3" fill="none" opacity=".45"/><text x="262" y="244" fill="var(--iro-ai,#6f8aa0)" font-size="11">大井川</text>
    ${nodes.map((d) => `<line x1="${home.x}" y1="${home.y}" x2="${d.x}" y2="${d.y}" stroke="rgba(194,162,90,.25)" stroke-dasharray="3 3"/>`).join('')}
    <circle cx="${home.x}" cy="${home.y}" r="7" fill="var(--iro-washi,#ece4d2)" stroke="var(--iro-sumi,#14120f)" stroke-width="2"/><text x="${home.x}" y="${home.y + 22}" fill="var(--iro-washi-3,#b9b09c)" font-size="12" text-anchor="middle">${home.n}</text>
    ${nodes.map((d) => {
      const done = d.b < next, cur = d.b === next;
      return `<g><circle cx="${d.x}" cy="${d.y}" r="9" fill="${done ? '#c2a25a' : cur ? '#c0452e' : '#2c2821'}" stroke="var(--iro-sumi,#14120f)" stroke-width="2">${cur && !RM() ? '<animate attributeName="r" values="9;12;9" dur="1.6s" repeatCount="indefinite"/>' : ''}</circle>
      <text x="${d.x + (d.lx || 0)}" y="${d.y + (d.ly ?? 24)}" fill="${cur ? '#f3e6c4' : '#b9b09c'}" font-size="12" text-anchor="${d.a || 'middle'}">${d.n}${done ? '　済' : cur ? '　次' : ''}</text></g>`;
    }).join('')}
  </svg>`;
}
function talksN(G, town, lastResult) {
  const n = G.name;
  const T = [];
  const viol = lastResult && lastResult.lines.some((l) => l.label === '命令違反');
  if (town === 1) {
    T.push({ id: 'oku1', who: '長篠城主 奥平信昌', rel: 'okudaira', at: 'boss',
      lines: [`${n}、よう持ちこたえてくれた。五百でこの城を守れたのは、皆の槍のおかげじゃ`, '強右衛門は……「援軍は来る」と叫んで果てた。あの男の声が、わしらを生かしたのだ'],
      choices: [
        { t: '強右衛門殿の分まで、槍を振るいます', fx: { like: 8, trust: 3, respect: 2 }, sup: 3, reply: 'うむ。その心を忘れるな。酒井様の手に、その方を推しておいた' },
        { t: '次は城の外で手柄を立てとうございます', fx: { trust: 4, respect: 4 }, reply: '頼もしい。鳶ヶ巣山へ、その方の組を出す' },
      ] });
    T.push({ id: 'yaN1', who: '同輩 弥七', rel: 'yashichi', at: 'inn',
      lines: [`おい${n}、お主、足軽に取り立てられるそうじゃな`, '籠城で飯も食えなんだが、わしはまだ生きとる。……お主と一緒なら、夜の山も怖くない'],
      choices: [
        { t: '弥七、わしの組に来ぬか', fx: { like: 8, trust: 4 }, join: 'yashichi', reply: 'ほ、本当か！　お主の下なら喜んで槍を振るうわ（弥七が組に加わった）' },
        { t: '腹ごしらえが先じゃ', fx: { like: 4 }, reply: 'ちがいない！　城の粥も、今日は旨かろう' },
      ] });
  } else if (town === 2) {
    T.push({ id: 'sak1', who: '酒井忠次', rel: 'sakai', at: 'boss',
      lines: [`${n}、鳶ヶ巣山の働き、見ておったぞ`, viol ? 'じゃが合図の前に声を立てたのはいかん。夜討ちは、黙って待てる者の勝ちじゃ' : '砦を背から落とされ、勝頼は退くか、前に出るかを迫られた。……奴は前に出る。設楽原じゃ'],
      choices: [
        { t: '組の者がよう動いてくれました', fx: { trust: 6, like: 4, respect: 3 }, sup: 3, reply: '手柄を部下に分けられる者は、よい大将になる。大久保の手へ行け' },
        { t: '設楽原でも槍を振るいとうございます', fx: { trust: 4, respect: 2 }, reply: 'よう言うた。大久保忠世の柵の内に、その方の組を置く' },
        ...(viol ? [{ t: '声を立てたのは、組の者にございます', fx: { wary: 8, like: -4 }, reply: '……組の者の咎は、組頭の咎じゃ。覚えておけ' }] : []),
      ] });
    T.push({ id: 'yaN2', who: '弥七', rel: 'yashichi', at: 'inn',
      lines: ['見たか、あの柵。川に沿って、どこまでも続いておる', '鉄砲も三千挺とか申す。……本当に騎馬が止まるのかのう'],
      choices: [
        { t: '止まるとも。止まった所を突くのがわしらの役目じゃ', fx: { trust: 4, like: 3 }, reply: 'そうか……そうじゃな。お主が言うと、そんな気がしてくる' },
        { t: '止まらなんだら、逃げるまでよ', fx: { like: 5 }, reply: 'はっは、正直な奴め！' },
      ] });
  } else if (town === 3) {
    T.push({ id: 'okb1', who: '侍大将 大久保忠世', rel: 'okubo', at: 'boss',
      lines: [`${n}！　設楽原では柵をよう守った`, viol ? 'じゃが下知なく柵を出たのは許さん。次に背けば、組を取り上げるぞ' : G.babaNige ? '武田は山県・内藤を失って退いた。今が遠江を取り戻す時じゃ' : '武田は山県・内藤・馬場を失った。今が遠江を取り戻す時じゃ'],
      choices: [
        { t: '殿のお役に立てるなら、どこへでも', fx: { like: 6, respect: 2 }, sup: 3, reply: 'よし。諏訪原の城攻め、その方の組を先手に加える' },
        { t: '城攻めは初めてにございます。心得を', fx: { trust: 6 }, reply: '堀と馬出に気をつけよ。門が破れるまでは、組を散らして矢玉を避けよ' },
        ...(viol ? [{ t: '柵の外に、討てる敵が見えたゆえ', fx: { wary: 10, trust: -4 }, reply: '言い訳は要らん！　次は下知を待て' }] : [{ t: '次は、わしの組が一番に門をくぐります', fx: { respect: 4, wary: 4 }, reply: '大きく出たな。……口にした以上は、やってみせよ' }]),
      ] });
    T.push({ id: 'yaN3', who: '弥七', rel: 'yashichi', at: 'inn',
      lines: ['岡崎の町は、長篠の話で持ちきりじゃ', '強右衛門の話を、子どもらが芝居にして遊んでおった'],
      choices: [
        { t: 'あの男のことは、忘れてはならぬ', fx: { like: 5, trust: 3 }, reply: 'ああ。……わしらも、ああいう死に方ができるかのう' },
        { t: 'わしらの話も、いずれ芝居になるわ', fx: { like: 6 }, reply: 'はっは、それなら派手に槍を振るわんとな！' },
      ] });
  }
  return T;
}
// 筋書きごとの城下の中身を引く（織田家編は oda_town.js。次に向かう戦の番号で引く）
setOdaDiagram(missionDiagramO);
const town_ = () => (scenarioKey() === 'oda' ? odaTown() : scenarioKey() === 'nagashino'
  ? { TOWNS: TOWNS_N, RUMORS: RUMORS_N, MISSIONS: MISSIONS_N, PEOPLE: PEOPLE_N, REL: REL_N, diagram: missionDiagramN, map: campaignMapN, talks: talksN, art: townArtN }
  : { TOWNS: TOWNS_O, RUMORS: RUMORS_O, MISSIONS: MISSIONS_O, PEOPLE: PEOPLE_O, REL: [['genpachi', '源八'], ['yashichi', '弥七'], ['osawa', '大沢'], ['tokichiro', '藤吉郎']], diagram: missionDiagramO, map: campaignMapO, talks: talksO, art: null });
// 城下での選択が次の戦にどう効くか（筋書きに一言が無い時の決まり文句）
const NEXT_DEF = { spear: '突きと薙ぎが重くなる', vit: '走っても気力が尽きにくい', lead: '組が崩れにくくなる', drill: '組の者が押し負けにくくなる', shop: '防御が上がり、受ける傷が減る', feast: '組の士気が高いまま戦を始められる', rest: '傷が血を止める。矢と骨の傷を手当て' };
const nextHint = (town, k) => ((town_().TOWNS[town] || {}).next || {})[k] || NEXT_DEF[k];

// ---------------- 組の者の負傷・練度・忠誠 ----------------
// 古い保存には無いので、無ければ作る
function soldierOf(r) {
  if (r.loyal == null) r.loyal = r.special === 'yashichi' ? 80 : Math.min(75, 55 + (r.battles || 0) * 5);
  if (r.wound == null) r.wound = 0;
  return r;
}
// 練度（戦場での強さの段。戦歴と稽古で上がり、3が上限。一段ごとに体力と攻撃 +8%）
const skillOf = (r) => Math.max(0, Math.min(3, (r.battles || 0) + (r.drill || 0)));
const WOUND = ['なし', '浅手', '深手'];
// 名から決まる数（開くたびに変わらないように）
const hashOf = (str) => { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
// 城下に着いた時：戦の傷と、組頭への忠誠を名簿に写す（一つの城下で一度だけ）
function rosterArrive(G, town, last) {
  const R = (G.roster || []).filter((r) => r.alive);
  // 出陣の時に下げた練度を戻す（城下にいる間は傷の重みを掛けない）
  for (const r of R) if (r.woundPen) { r.drill = (r.drill || 0) + r.woundPen; delete r.woundPen; }
  R.forEach(soldierOf);
  const notes = [];
  if (G.rosterAt === town) return notes;
  G.rosterAt = town;
  const st = last && last.stats;
  if (!st || !st.squad) return notes;
  const lost = 1 - st.squadAlive / st.squad;
  const viol = last.lines.filter((l) => l.label === '命令違反').length;
  for (const r of R) {
    if (!(r.battles > 0)) continue;   // 新しく加わった者は、まだ戦に出ていない
    const h = hashOf(r.id + ':' + town);
    const p = 0.12 + lost * 0.6;
    void h; r.wound = 0;   // 戦の後は組の傷も自動で癒える（宿は無い）
    let d = (last.mainDone ? 3 : -2) + (lost === 0 ? 3 : lost > 0.4 ? -6 : 0) + (last.promoted ? 3 : 0) - viol * 3;
    if (r.special === 'yashichi') d = Math.max(d, 1);
    r.loyal = Math.max(0, Math.min(100, r.loyal + d));
  }
  // 忠誠が尽きた者は組を去る
  for (const r of R) {
    if (r.loyal < 25 && r.special !== 'yashichi' && !r.nagaya) { G.roster = G.roster.filter((x) => x !== r); notes.push(`${r.name}が暇を願い出て、組を去った`); }
  }
  const w = R.filter((r) => r.wound && G.roster.includes(r));
  if (w.length) notes.push(`手負い：${w.map((r) => `${r.name}（${WOUND[r.wound]}）`).join('、')}`);
  return notes;
}
// 出陣の時：手当てしていない傷は、その戦の練度を下げる（戻すのは次の城下）
export function rosterDepart(G) {
  for (const r of (G.roster || []).filter((x) => x.alive)) {
    soldierOf(r);
    if (r.wound && !r.woundPen) { r.woundPen = r.wound; r.drill = (r.drill || 0) - r.wound; r.loyal = Math.max(0, r.loyal - 3); }
  }
}
const TOWN_CSS = `
  .base .th { position: relative; height: 150px; margin: -6px 0 10px; border: 1px solid var(--line); overflow: hidden; }
  .base .th .tt { position: absolute; left: 18px; right: 18px; bottom: 12px; text-shadow: 0 1px 4px #000, 0 0 12px rgba(0,0,0,.8); }
  .base .th .tt small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .3em; color: var(--washi-dim); }
  .base .th .tt b { display: block; font-family: var(--display); font-size: max(12px, calc(30px * var(--text-scale, 1))); letter-spacing: .14em; font-weight: 800; }
  .base .th .tt span { display: block; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--washi); opacity: .85; margin-top: 2px; }
  .base .fac { font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); margin: -6px 0 14px; padding-left: 12px; border-left: 2px solid var(--line); }
  .base .nx { display: block; margin-top: 4px; font-size: max(12px, calc(12.5px * var(--text-scale, 1))); color: var(--kin); }
  html[lang=en] .base .nx::before { content: 'Next battle · '; }
  html[lang=en] .base .tw-card .ef::before { content: 'Next battle · '; }
  html[lang=en] .ev2 .ek-c ul li::before { content: '· '; }
  .base .nx::before { content: '次の戦では　'; color: var(--washi-faint); font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .1em; }
  .base .prep { border: 1px solid var(--line); margin: 12px 0; }
  .base .prep h3 { margin: 0; padding: 8px 14px; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .25em; color: var(--washi-dim); font-weight: 500; border-bottom: 1px solid var(--line); }
  .base .prep div { display: grid; grid-template-columns: 6.5em 7.5em 1fr; gap: 10px; padding: 7px 14px; font-size: max(12px, calc(13px * var(--text-scale, 1))); border-bottom: 1px dashed var(--line); align-items: baseline; }
  .base .prep div:last-child { border-bottom: 0; }
  .base .prep span { color: var(--washi-dim); }
  .base .prep em { font-style: normal; font-variant-numeric: tabular-nums; }
  .base .prep .ok em { color: var(--kin); } .base .prep .todo em { color: var(--washi); } .base .prep .warn em { color: var(--iro-shu-2,#e38a74); }
  .base .prep small { font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-faint); }
  .base .choices button .fx { display: block; margin-top: 4px; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-faint); letter-spacing: .04em; }
  .base .choices button .fx i { font-style: normal; margin-right: 10px; }
  .base .choices button .fx .up { color: var(--kin); } .base .choices button .fx .dn { color: var(--iro-shu-2,#e38a74); }
  .base .roster .rr { grid-template-columns: minmax(8em, 1fr) 30px 58px 44px 52px 50px 108px; gap: 8px; align-items: center; }
  .base .roster .rr > span, .base .roster .rr > div { font-size: max(12px, calc(13px * var(--text-scale, 1))); }
  .base .roster .sk { letter-spacing: 2px; color: var(--kin); }
  .base .roster .sk i { font-style: normal; color: var(--iro-washi-4,#9a917f); }
  .base .roster .w1 { color: var(--iro-kin-2,#d9b36a); } .base .roster .w2 { color: var(--iro-shu-2,#e38a74); } .base .roster .w0 { color: var(--washi-faint); }
  .base .roster .ly { display: grid; grid-template-columns: 1fr 26px; gap: 6px; align-items: center; }
  .base .roster .ly i { display: block; height: 5px; background: var(--sumi-3); position: relative; }
  .base .roster .ly i b { position: absolute; inset: 0; right: auto; background: var(--moegi); }
  .base .roster .ly.low i b { background: var(--shu); }
  .base .roster .talkb { background: none; border: 1px solid var(--line); color: var(--washi); font-size: max(12px, calc(13px * var(--text-scale, 1))); padding: 6px 10px; min-height: 44px; min-width: 44px; cursor: pointer; margin-left: 6px; }
  .base .roster .talkb:disabled { opacity: .38; cursor: default; }
  .base .roster .talkb:hover:not(:disabled) { border-color: var(--washi-dim); color: var(--washi); }
  .base .rlegend { display: flex; flex-wrap: wrap; gap: 4px 18px; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-faint); margin: 10px 0 0; }
  .base .rlegend b { color: var(--washi-dim); font-weight: 500; margin-right: 4px; }
  .base .tw-prog { margin: 0 0 8px; }
  .base .tw-prog .lbl { display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; font-size: max(15px, calc(15px * var(--text-scale, 1))); color: var(--washi-dim); }
  .base .tw-prog .lbl > * { white-space: nowrap; }
  .base .tw-prog .lbl b { flex-shrink: 0; color: var(--kin); font-weight: 500; }
  .base .tw-prog i { display: block; height: 8px; background: var(--sumi-3); margin: 6px 0 4px; position: relative; box-shadow: 0 0 0 1px rgba(var(--iro-washi-c,236,228,210),.35); }
  .base .tw-prog i b { position: absolute; inset: 0; right: auto; background: var(--kin); }
  .base .tw-prog small { font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-faint); }
  .base .tw-warn { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--iro-shu-2,#e38a74); font-weight: 400; }
  .base details.tw-more summary { cursor: pointer; font-size: max(12px, calc(13.5px * var(--text-scale, 1))); color: var(--washi-dim); padding: 12px 0; min-height: 44px; box-sizing: border-box; border-bottom: 1px solid var(--line); }
  .base details.tw-more summary small { color: var(--washi-faint); font-size: max(12px, calc(12px * var(--text-scale, 1))); }
  .base .tw-day { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 6px; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); }
  .base .tw-day .koku { display: inline-flex; gap: 4px; }
  .base .tw-day .koku i { width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid var(--kin); }
  .base .tw-day .koku i.on { background: var(--kin); }
  .base .tw-day b { color: var(--washi); font-weight: 500; }
  .base .tw-day small { color: var(--washi-faint); font-size: max(12px, calc(12px * var(--text-scale, 1))); }
  .base .tabs .tdot.td2 { background: none; color: var(--kin); box-shadow: inset 0 0 0 1px var(--kin); }
  .base .tw-up { margin-left: 10px; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--kin); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.6); padding: 0 6px; }
  .base .tw-said { margin-top: 6px; color: var(--washi-dim); }
  .base .tw-said .fx { display: inline; margin-left: 10px; font-size: max(12px, calc(12px * var(--text-scale, 1))); }
  .base .tw-said .fx i { font-style: normal; margin-right: 8px; }
  .base .tw-said .fx .up { color: var(--kin); } .base .tw-said .fx .dn { color: var(--iro-shu-2,#e38a74); }
  .base .tw-left { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 8px 0; }
  .base .tw-left > span { width: 100%; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); }
  .base .th .tw-steps, .base .tw-steps { position: absolute; right: 12px; top: 10px; display: flex; gap: 0; margin: 0; padding: 0; list-style: none; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); }
  .base .tw-steps li { display: flex; align-items: center; gap: 4px; }
  .base .tw-steps li + li::before { content: ''; order: -2; width: 14px; height: 1px; background: var(--washi-faint); margin: 0 6px; }
  .base .tw-steps li::after { content: ''; order: -1; width: 8px; height: 8px; border-radius: 50%; border: 1.5px solid var(--washi-dim); }
  .base .tw-steps li.on { color: var(--washi); } .base .tw-steps li.on::after { background: var(--kin); border-color: var(--kin); }
  .base > main > .tw-steps { position: static; margin: 0 0 8px; }
  .base .tw-walk { min-height: 44px; margin: 0 0 12px; }
  .base .tw-new { display: inline-block; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--kin); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.6); padding: 0 4px; margin-right: 6px; line-height: 1.4; }
  .base .tw-stage { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--kin); letter-spacing: .08em; margin: 2px 0 4px; }
  .base .tw-dead { border: 1px solid var(--iro-sumi-0,#0b0a08); background: var(--iro-sumi-0,#0b0a08); color: var(--washi); padding: 4px 10px; font-size: max(12px, calc(13px * var(--text-scale, 1))); letter-spacing: .1em; margin: 6px 0 0; outline: 1px solid var(--washi-faint); outline-offset: -4px; }
  .base .tw-ledger { font-size: max(12px, calc(12.5px * var(--text-scale, 1))); color: var(--washi-dim); margin: 4px 0 0; font-variant-numeric: tabular-nums; }
  .base .tw-autosave { color: var(--washi-faint); }
  .base .btn.tw-sorton { box-shadow: inset 0 -3px 0 var(--kin); border-color: var(--kin); color: var(--washi); }
  .base .tw-realm { margin-top: 12px; padding-top: 8px; border-top: 1px solid var(--line); }
  .base .tw-realm small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .2em; color: var(--kin); margin-bottom: 6px; }
  .base .tw-legend { font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); margin: 4px 0 8px; }
  .base .tw-next { display: flex; align-items: center; gap: 12px; border: 1px solid var(--gold-line, var(--line)); border-left: 4px solid var(--shu); background: rgba(var(--iro-sumi-c,20,18,15),.6); padding: 8px 8px 8px 14px; margin: 0 0 10px; }
  .base .tw-next .m { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; }
  .base .tw-next .m small { font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .2em; color: var(--washi-dim); }
  .base .tw-next .m b { font-family: var(--display); font-size: max(12px, calc(20px * var(--text-scale, 1))); letter-spacing: .1em; }
  .base .tw-next .m span { flex-basis: 100%; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); }
  .base .tw-next .btn { min-height: 48px; flex: none; }
  .base .tw-next .btn.tw-map { min-height: 44px; }
  .base .tw-next .m span.lock { font-size: max(12px, calc(12px * var(--text-scale, 1))); }
  .base .tw-tabg { gap: 4px 0; align-items: flex-end; }
  .base .tw-tabg .grp { display: inline-flex; flex-wrap: wrap; align-items: center; padding-right: 10px; margin-right: 10px; border-right: 1px solid var(--line); }
  .base .tw-tabg .grp:last-child { border-right: 0; margin-right: 0; }
  .base .tw-tabg .gl { font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .1em; color: var(--washi-faint); margin-right: 4px; writing-mode: horizontal-tb; }
  .base .tw-recs { margin-top: 10px; }
  .base .tw-recs small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .15em; color: var(--washi-dim); margin-bottom: 4px; }
  .base .tw-recs small span { margin-left: 8px; padding: 0 6px; border: 1px solid var(--line); letter-spacing: .05em; color: var(--washi-dim); }
  .base .tw-recs .row, .base .tw-self { gap: 8px; flex-wrap: wrap; margin-top: 0; }
  .base .tw-mis { display: flex; align-items: center; gap: 12px; border: 1px solid var(--line); border-left: 3px solid var(--shu); padding: 8px 8px 8px 14px; margin: 0; }
  .base .tw-mis .m { flex: 1; font-size: max(12px, calc(16px * var(--text-scale, 1))); letter-spacing: .06em; }
  .base .tw-mis .m small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .2em; color: var(--washi-dim); }
  .base .tw-mis .btn { min-height: 48px; }
  .base details.tw-misd summary { border-bottom: 0; padding: 8px 0; }
  .base .tw-h { display: flex; align-items: baseline; gap: 12px; font-size: max(12px, calc(15px * var(--text-scale, 1))); letter-spacing: .16em; font-weight: 500; margin: 14px 0 8px; font-family: var(--display); }
  .base .tw-h small { font-family: var(--sans, inherit); font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .08em; color: var(--washi-dim); font-weight: 400; }
  .base .tw-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .base .tw-card { border: 1px solid var(--line); background: rgba(var(--iro-washi-c,236,228,210),.035); padding: 12px; display: flex; flex-direction: column; gap: 6px; min-height: 150px; box-sizing: border-box; }
  .base .tw-card .ic svg { width: 24px; height: 24px; stroke: var(--kin); fill: none; stroke-width: 1.6; }
  .base .tw-card b.t { font-family: var(--display); font-size: max(12px, calc(18px * var(--text-scale, 1))); letter-spacing: .06em; line-height: 1.35; }
  .base .tw-card .ef { margin: 0; font-size: max(12px, calc(13.5px * var(--text-scale, 1))); line-height: 1.5; color: var(--kin); }
  .base .tw-card .ef::before { content: '次の戦　'; color: var(--washi-dim); font-size: max(12px, calc(12px * var(--text-scale, 1))); }
  html[lang=en] .base .tw-card .ef::before { content: 'Next battle: '; }   /* 英語は札の前置きの字も英語に（1600・cloud-25 11/21） */
  html[lang=en] .base .nx::before { content: 'Next battle: '; }
  .base .tw-card .btn { margin-top: auto; min-height: 44px; width: 100%; }
  .base .tw-card.off { opacity: .55; }
  .base .tw-card.done { border-color: var(--kin); background: rgba(var(--iro-kin-c,194,162,90),.12); }
  .base .tw-card .res { margin-top: auto; display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 8px; }
  .base .tw-card .res b { font-family: var(--display); font-size: max(12px, calc(30px * var(--text-scale, 1))); line-height: 1.1; color: var(--kin); font-variant-numeric: tabular-nums; }
  .base .tw-card .res span { font-size: max(12px, calc(14px * var(--text-scale, 1))); }
  .base .tw-card .res small { flex-basis: 100%; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); }
  .base .tw-card.pop { animation: twpop .7s ease-out; }
  @keyframes twpop { 0% { transform: scale(.97); box-shadow: 0 0 0 0 rgba(var(--iro-kin-c,194,162,90),.7); } 60% { transform: scale(1.02); box-shadow: 0 0 0 10px rgba(var(--iro-kin-c,194,162,90),0); } 100% { transform: none; } }
  @media (prefers-reduced-motion: reduce) { .base .tw-card.pop { animation: none; } }
  .base .tw-ready { color: var(--kin); margin: 8px 0 0; }
  .base .tw-ev { position: relative; }
  .base .tw-ev .where { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); letter-spacing: .16em; color: var(--washi-dim); }
  .base .tw-gain { display: flex; flex-wrap: wrap; gap: 6px 10px; margin: 4px 0 6px; }
  .base .tw-gain span { display: inline-flex; align-items: baseline; gap: 6px; border: 1px solid var(--kin); background: rgba(var(--iro-kin-c,194,162,90),.12); padding: 2px 10px; font-size: max(12px, calc(13px * var(--text-scale, 1))); }
  .base .tw-gain b { font-family: var(--display); font-size: max(12px, calc(20px * var(--text-scale, 1))); color: var(--kin); }
  .base .tw-gain small { font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); }
  .base .tw-sup { margin: 10px 0; }
  .base .tw-sup .lbl { display: flex; justify-content: space-between; align-items: baseline; font-size: max(12px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); }
  .base .tw-sup .lbl b { font-size: max(12px, calc(18px * var(--text-scale, 1))); color: var(--washi); font-weight: 500; }
  .base .tw-sup .lbl b small { font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); margin-left: 4px; }
  .base .tw-sup i { display: block; position: relative; height: 8px; background: var(--sumi-3); margin: 6px 0 4px; box-shadow: 0 0 0 1px rgba(var(--iro-washi-c,236,228,210),.35); }
  .base .tw-sup i b { position: absolute; inset: 0; right: auto; background: var(--kin); }
  .base .tw-sup i b.lo { background: var(--iro-kin,#c98a5a); }
  .base .tw-sup i s { position: absolute; left: 50%; top: -3px; bottom: -3px; width: 2px; background: var(--washi); }
  .base .tw-sup > small { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); line-height: 1.6; color: var(--washi-dim); }
  .base .tw-sup > small em { font-style: normal; color: var(--iro-shu-1,#e9a58f); display: block; }
  .base .tw-free { display: block; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); font-weight: 400; text-align: right; }
  @media (max-height: 520px) {
    .base .tw-cards { gap: 8px; }
    .base .tw-card { min-height: 0; padding: 8px 10px; gap: 4px; }
    .base .tw-card .ic { display: none; }
    .base .tw-card b.t { font-size: max(12px, calc(15px * var(--text-scale, 1))); }
    .base .tw-card .ef { font-size: max(12px, calc(12.5px * var(--text-scale, 1))); }
    .base .tw-card .res b { font-size: max(12px, calc(24px * var(--text-scale, 1))); }
    .base .tw-h { margin: 10px 0 6px; }
    .base .tw-mis { padding: 4px 4px 4px 10px; }
    .base .tw-mis .m { font-size: max(12px, calc(15px * var(--text-scale, 1))); }
    #screen .base .th { height: 54px; }
    #screen .base .th .tt small { display: none; }
    #screen .base .th .tt { bottom: 8px; }
    .base .tw-mis { margin-top: 8px; }
    .base .tw-next { padding: 4px 4px 4px 10px; margin-bottom: 6px; }
    .base .tw-next .m b { font-size: max(12px, calc(17px * var(--text-scale, 1))); }
    .base .tw-next .m span { flex-basis: auto; }
  }
  @media (max-width: 560px) { .base .tw-cards { grid-template-columns: 1fr; } }
  @media (max-width: 900px) { .base .roster .rr { grid-template-columns: minmax(7em, 1fr) 28px 50px 40px 48px 44px 90px; gap: 6px; } }
`;
function townCssOnce() {
  if (!document.getElementById('town-card-css')) { const st = document.createElement('style'); st.id = 'town-card-css'; st.textContent = TOWN_CSS; document.head.appendChild(st); }
  return '';
}

// opts（城下を歩く時。main.js の townOpen）：{ tab 開く札, go 出陣の確かめから, onLeave 町へ戻る }
export function baseScreen(G, town0, lastResult, game, opts = {}) {
  const K1227 = !/[?&]k1227=0/.test(location.search || '');   // K1227（kaito 12/20「名を改める」を消す）：?k1227=0 で前
  // 稽古や買い物で描き直しても、一言は開いた時のままにする。
  const townTip = pickTip();
  // 長篠編は戦が増えても（強右衛門の脱出など）、城下の中身は「次に向かう戦」で引く
  const nextId = BATTLES[town0] && BATTLES[town0].id;
  let town = scenarioKey() === 'nagashino' ? ({ sune: 0.5, tobinosu: 1, shitaragahara: 2, suwahara: 3 }[nextId] ?? town0) : town0;
  const TW = town_();
  // K1916（12/31）：城下の番号が並びの外（戦を全部終えた後など）だと見出しに「undefined」と出た → 手前で一番近い城下を引く
  if (!TW.TOWNS[town]) { const ks = Object.keys(TW.TOWNS).map(Number).sort((a, b) => a - b); town = ks.filter((k) => k <= town).pop() ?? ks[0]; }
  const info = { ...TW.TOWNS[town] };
  // 長島・三木・鳥取：前の戦で動いた包囲の値（kakoi.js）を、城下の一言に小さく足す
  const kInfo = (G.kakoi || {})[(lastResult && lastResult.kakoiId) || nextId];
  if (kInfo) info.mood = `${info.mood || ''}　――　${kakoiGaugeText(kInfo)}・${kakoiStageWord(kInfo)}`;
  // 戦の傷と忠誠を名簿へ（古い保存には無い値もここで作る）
  const arriveNotes = rosterArrive(G, town, lastResult);
  healAfterBattle(G);
  for (const [k] of TW.REL) relOf(G, k);
  save(G);
  let tab = opts.tab || 'boss';
  let confirmGo = !!opts.go;
  const T = TW.talks(G, town, lastResult);
  // 施設は消さずに、組に分けて並べる：城下（始めの札）／準備／生活・成長／記録（kaito 9/30 UI 整理）
  // 城下の「稽古」は本編の槍・体力・統率・組の稽古（3D の稽古場＝腕試しとは別）
  const TAB_GROUPS = [
    ['', [['boss', '城下']]],
    ['準備', [...(scenarioKey() === 'oda' && !G.lord ? [['realm', '知行']] : []), ['squad', '組'], ['shop', '武具屋'], ['toiya', '問屋']]],
    ['生活・成長', [...(nagayaOn(G) ? [['nagaya', '長屋']] : []), ['train', '稽古'], ['stable', '馬屋']]],
    ['記録（この物語）', [['people', '人物録'], ['journal', '日誌']]],
  ].map(([g, L]) => [g, L.filter(([k]) => townTabOpen(G, k))]).filter(([, L]) => L.length);
  const tabs = TAB_GROUPS.flatMap(([, L]) => L);
  if (!tabs.some(([k]) => k === tab)) tab = 'boss';
  // 稽古は一刻を使わず、城下ごとに一つずつ一度だけ
  const trained = (k) => !!(G.trainedFor && G.trainedFor.battle === G.battle && G.trainedFor[k]);
  let rosterSort = 'battles';
  const trainedNow = {};   // この城下で稽古して伸ばした物（札に残す）
  const free = S.freeMoney === true && G.kan >= 99999;   // 開発用の試しだけ使い放題と表示する
  // ---- 入口の「今日やると良いこと」：やった事と、その場で見せる効き目 ----
  const res = {};          // 札の鍵 → { big, lbl, sub }（やった後に札へ出す）
  let pickKeys = null;     // 城下に入った時に決めた三つ（やっても入れ替えない）
  const pickT = {};        // その札の題
  let popKey = null;       // いま光らせる札
  const talkGain = {};     // 話の id → 上官の評価の前後
  const trainK = (k) => {
    const before = G.stats[k];
    G.stats[k]++; trainedNow[k] = (trainedNow[k] || 0) + 1; sfx('taiko', 0.5);
    // 次の戦の評価で「稽古が効いた」を出すために覚えておく（792）
    G.trainedFor = G.trainedFor && G.trainedFor.battle === G.battle ? G.trainedFor : { battle: G.battle }; G.trainedFor[k] = (G.trainedFor[k] || 0) + 1;
    (G.journal = G.journal || []).push({ t: `${TW.TOWNS[town].when}　稽古`, s: `${{ spear: '槍の稽古', vit: '走り込み', lead: '采配の稽古' }[k]}に励んだ。` });
    return before;
  };
  const drillAll = () => { let n = 0; for (const r of G.roster || []) if (r.alive && !r.wound) { r.drill = Math.min(2, (r.drill || 0) + 1); n++; } G.drilled = town; G.trainedFor = G.trainedFor && G.trainedFor.battle === G.battle ? G.trainedFor : { battle: G.battle }; G.trainedFor.drill = 1; sfx('taiko', 0.5); return n; };
  const feastDo = () => { if (!free) G.kan -= 5; spendLog(G, '振る舞い', 5); G.feast = true; for (const r of G.roster || []) if (r.alive) { soldierOf(r); r.loyal = Math.min(100, r.loyal + 6); } sfx('merit'); };
  const treatCostOf = () => Math.max(2, (G.roster || []).filter((r) => r.alive && r.wound).reduce((a, r) => a + r.wound, 0));
  const treatDo = () => { const L = (G.roster || []).filter((r) => r.alive && r.wound); const cost = treatCostOf(); if (G.kan < cost) return 0; G.kan -= cost; spendLog(G, '傷の手当て', cost); for (const r of L) { r.wound = 0; r.loyal = Math.min(100, r.loyal + 4); } sfx('ui'); return L.length; };
  const buyable = (id, it) => it.cost && !G.owned.includes(id) && it.cost <= G.kan && !(it.minRank && G.rank < it.minRank);
  // 買える物のうち、防御（槍なら威力）がいちばん上がる物
  const recItem = () => {
    let rec = null, recGain = 0;
    for (const [id, it] of Object.entries(ITEMS)) {
      if (!it.slot || it.slot === 'side' || it.slot === 'gun' || it.slot === 'bow' || !buyable(id, it)) continue;
      const cur = G.equip[it.slot] ? ITEMS[G.equip[it.slot]] : null;
      const gain = (it.def || 0) - (cur?.def || 0) + ((it.mult || 0) - (cur?.mult || 0)) * 0.5;
      if (gain > recGain) { recGain = gain; rec = id; }
    }
    return rec;
  };
  // 買うと何が変わるか（防御の % か、槍の威力の %）
  const gainOf = (id) => {
    const it = ITEMS[id];
    if (it.mult !== undefined) { const cur = G.equip[it.slot] ? ITEMS[G.equip[it.slot]] : null; const a = Math.round((cur?.mult || 1) * 100), b = Math.round(it.mult * 100); return { lbl: '槍の威力', a, b }; }
    const keep = G.equip[it.slot]; const a = Math.round(equipDef(G) * 100); G.equip[it.slot] = id; const b = Math.round(equipDef(G) * 100); G.equip[it.slot] = keep;
    return { lbl: '防御', a, b };
  };
  const PICK_IC = {
    rest: TAB_ICON.inn, treat: TAB_ICON.inn, feast: TAB_ICON.inn, drill: TAB_ICON.squad, spear: TAB_ICON.train, vit: TAB_ICON.train, lead: TAB_ICON.train, care: TAB_ICON.stable, talk: TAB_ICON.people,
  };
  // いま出せる「やると良いこと」を、効きの大きい順に
  const candidates = () => {
    const C = [];
    const R = (G.roster || []).filter((r) => r.alive);
    const can = townTabOpen(G, 'train');
    const bt = T.find((t) => t.at === 'boss' && !G.talked[t.id]);
    if (bt) C.push({ k: 'talk', id: bt.id, t: `${bt.who}に会う`, ef: bt.choices.some((c) => c.sup) ? '上官の評価が上がる（昇進に要る）' : '信頼が上がる', btn: '話を聞く' });
    if (!K1220KUMI && G.rank >= 1 && can && G.drilled !== town && R.some((r) => !r.wound)) C.push({ k: 'drill', t: '組の者を鍛える', ef: '組の強さ +8%（練度 +1）', btn: '鍛える' });
    // K725：具足を買うのは問屋だけ（城下の札から買う札を外した）
    if (can && !trained('spear')) C.push({ k: 'spear', t: '槍の稽古', ef: `突きの重さ +10%（槍術 ${G.stats.spear} → ${G.stats.spear + 1}）`, btn: '稽古する' });
    if (G.rank >= 1 && !G.feast && (free || G.kan >= 5)) C.push({ k: 'feast', t: '組に酒を振る舞う', ef: '始めの組の士気 +10', btn: free ? '振る舞う' : '5貫で振る舞う' });
    if (ladderStep(G) >= 2 && !trained('care') && ((G.horse || {}).bond || 0) < 5) C.push({ k: 'care', t: '馬の手入れ', ef: '馬の体力と息 +4%', btn: '手入れする' });
    const it = T.find((t) => t.at !== 'boss' && !G.talked[t.id]);
    if (it) C.push({ k: 'talk', id: it.id, t: `${it.who}の話を聞く`, ef: '好感が上がる', btn: '話を聞く' });
    if (can && !trained('vit')) C.push({ k: 'vit', t: '走り込み', ef: `息が長くなる（体力 ${G.stats.vit} → ${G.stats.vit + 1}）`, btn: '走る' });
    return C;
  };
  const pickNow = () => {
    const C = candidates();
    if (!pickKeys) { pickKeys = C.slice(0, 3).map((c) => c.k + ':' + (c.id || '')); C.slice(0, 3).forEach((c) => { pickT[c.k + ':' + (c.id || '')] = c.t; }); }
    return pickKeys.map((key) => {
      const [k, id] = key.split(':');
      return { key, k, id, c: C.find((c) => c.k === k && (c.id || '') === id), r: res[key] };
    });
  };
  const careDone = () => { G.trainedFor = G.trainedFor && G.trainedFor.battle === G.battle ? G.trainedFor : { battle: G.battle }; G.trainedFor.care = 1; };
  const doPick = (key) => {
    const [k, id] = key.split(':');
    let r = null;
    if (k === 'spear' || k === 'vit') { const b = trainK(k); r = k === 'spear' ? { big: '+10%', lbl: '突きの重さ', sub: `槍術 ${b} → ${G.stats.spear}` } : { big: '+10', lbl: '体力', sub: `気力も +12（体力 ${b} → ${G.stats.vit}）` }; }
    else if (k === 'drill') { const n = drillAll(); r = { big: '+8%', lbl: '組の強さ', sub: `${n}人の練度が一段上がった` }; }
    else if (k === 'treat') { const n = treatDo(); if (!n) return; r = { big: `${n}人`, lbl: '傷が癒えた', sub: '本来の力で出陣できる・忠誠 +4' }; }
    else if (k === 'feast') { feastDo(); r = { big: '+10', lbl: '始めの士気', sub: '組の者の忠誠 +6' }; }
    else if (k === 'care') { G.horse = G.horse || { id: 'tsukikage', bond: 0 }; const b = G.horse.bond || 0; G.horse.bond = Math.min(5, b + 1); careDone(); sfx('neigh', 0.4); r = { big: '+4%', lbl: '馬の体力と息', sub: `絆 ${b} → ${G.horse.bond}` }; }
    else if (k === 'buy') {
      const it = ITEMS[id]; if (!it || G.kan < it.cost) return;
      const g = gainOf(id);
      if (!free) G.kan -= it.cost; G.owned.push(id); spendLog(G, it.name, it.cost); G.equip[it.slot] = id; sfx('merit');
      r = { big: `+${g.b - g.a}%`, lbl: g.lbl, sub: `${g.a}% → ${g.b}%・着けると戦場の姿も変わる` };
    }
    else if (k === 'talk') { const el = document.getElementById('tw-ev-' + id); if (el) { scrollIn(el, 'start'); el.querySelector('button')?.focus({ preventScroll: true }); } return; }
    if (!r) return;
    res[key] = r; popKey = key; saved(); render();
  };
  // 城下での事はその場で保存する。知らせは出さず、出陣の前に一度だけ（780）
  // 買う・着ける・話すの後は、描き直しても見ていた所と押した釦（無ければ施設の札）に戻す（961）
  let keepNext = false;
  const saved = () => { save(G); keepNext = true; };
  let preview = null;

  // 城下 → 心得 → 出陣 の三つの点（いまは城下。797）
  const stepsHtml = '<ol class="tw-steps" aria-label="出陣までの流れ：いまは城下"><li class="on" aria-current="step">城下</li><li>心得</li><li>出陣</li></ol>';
  // 出陣の前のやり残し（無ければ、出陣は一度押すだけで出る。781）
  const leftoversOf = () => {
    const L = [];
    const cheap = Object.values(ITEMS).some((it) => it.cost && it.slot !== 'gun' && it.slot !== 'bow' && !G.owned.includes(Object.keys(ITEMS).find((k) => ITEMS[k] === it)) && it.cost <= G.kan && !(it.minRank && G.rank < it.minRank));
    if (cheap) L.push(['shop', free ? '今の銭で買える具足がある' : `${zeni(G.kan)}で買える具足がある`]);
    return L;
  };
  // 自分か組の者に傷が残る時は、出陣の前に確かめの札を挟む。
  const needAsk = () => false;
  // 出陣する：ここで一度だけ「保存しました」を出す
  const depart = () => { sfx('ui'); rosterDepart(G); save(G); notice('出陣する'); game.nextBattle(); };
  const render = () => {
    stopFirstHelp();
    const keep = keepNext; keepNext = false;
    const sy0 = $('screen') ? $('screen').scrollTop : 0;
    const actEl = document.activeElement;
    const aKey = keep && actEl && actEl.attributes ? [...actEl.attributes].find((a) => a.name.startsWith('data-') && a.name !== 'data-tab') : null;
    const aSel = aKey ? `[${aKey.name}="${CSS.escape(aKey.value)}"]` : null;
    const next = RANKS[G.rank + 1];
    const eqNames = ['weapon', 'hat', 'body', 'arm', 'thigh', 'shin', 'coat'].map((k) => G.equip[k]).filter(Boolean).map((id) => ITEMS[id].name).join('・');
    const aside = `<aside>
      <div class="eyebrow">${TW.art ? '' : `${esc(info.place)}　・　${esc(info.when)}　・　`}</div>
      <h2>${esc(G.name)}</h2>
      <div class="rank">${esc(rankLabel(G))}</div>
      <details class="tw-more aside-more"><summary>その他</summary>
      <div class="row tw-self" style="margin-top:10px;gap:8px"><button class="btn small" id="b-ladder-town">出世の道を見る</button><button class="btn small" id="b-set-town">設定</button><button class="btn small" id="b-title-town">タイトルへ</button></div>
      <div class="tw-recs" role="group" aria-labelledby="tw-recs-h"><small id="tw-recs-h">記録</small><small>全保存記録共通</small><div class="row"><button class="btn small" id="b-zukan-town">武将図鑑</button><button class="btn small" id="b-ach-town">実績</button></div><small>保存枠ごとの戦歴</small><div class="row"><button class="btn small" id="b-rec-town">戦の年表を見る</button></div></div>
      ${G.rank >= 4 || G.battle >= BATTLES.length ? `<div class="tw-realm" role="group" aria-label="天下の地図"><small>天下の地図</small><div class="row"><button class="btn small" data-jp="naisei">領地と内政</button><button class="btn small" data-jp="busho">家臣</button><button class="btn small" data-jp="shiro">城攻めと外交</button><button class="btn small" data-jp="tenka">天下の動き</button></div></div>` : ''}
      </details>
      ${(() => { try { const z = readZukanRaw(); return `<button class="btn small tw-busho" id="b-busho-rec" style="margin-top:8px">武将の記録<span style="display:block;white-space:nowrap;font-size:.9em">会った${Object.keys(z.met || {}).length}・討った${Object.keys(z.slain || {}).length}</span></button>`; } catch (e) { return ''; } })()}
      <div style="height:12px"></div>
      ${(() => {
        // k365-cloud-44（森部の後の城下 874×402）：身分の番号は「足軽」が二つ並び、足軽になった人に「次は『足軽』あと0」と出た。
        //   手柄の位を持つ保存は、ホーム（hub.js）と同じ手柄の位と点で言う
        // 11/19 cloud-06（K374 戦の外の通し 874×402）：新しく始めた直後はホームが「足軽まであと30点」、城下が「次は足軽 あと80（累計戦功）」と食い違った。
        //   ホーム（hub.js）は保存に手柄が無くても手柄の位で言うので、城下も常に同じ手柄の位と点で言う
        if (TEGARA_LADDER.length) {
          const pts = tegaraSeed(G), st = miseruStep(G, ladderStep(G)), { now, nx, need, enough } = tsugi(st, pts);
          if (!nx) return `<div class="stat"><span>手柄</span><b>${pts}</b></div>`;
          const w = Math.max(0, Math.min(100, (pts - now.pt) / (nx.pt - now.pt) * 100));
          return `<div class="tw-prog" role="progressbar" aria-label="次の位「${esc(nx.name)}」まで" aria-valuemin="${now.pt}" aria-valuemax="${nx.pt}" aria-valuenow="${Math.min(nx.pt, pts)}" aria-valuetext="手柄 ${pts}／${nx.pt}"><div class="lbl"><span>次は「${esc(nx.name)}」</span><b>${enough ? '戦功は足りた' : `あと ${need}`}</b></div><i><b style="width:${w}%"></b></i><small>手柄 ${pts}${enough ? '' : ` ／ ${nx.pt}`}</small></div>`;
        }
        if (!next) return `<div class="stat"><span>累計戦功</span><b>${G.merit}</b></div>`;
        // 戦功は足りても、戦ごとに上がれる身分の上限（RANK_CEIL）で止まる事がある。その時は「あと0」と言わず、上がれる戦の名で言う
        const ceilNow = RANK_CEIL[G.battle] ?? RANKS.length - 1;
        if (G.merit >= next.min && ceilNow < G.rank + 1) {
          const bi = RANK_CEIL.findIndex((c, idx) => idx >= G.battle && c >= G.rank + 1);
          const when = bi >= 0 && BATTLES[bi] ? `${BATTLES[bi].name.replace(/の戦い$/, '')}の後に取り立て` : 'この先の戦で取り立て';
          return `<div class="tw-prog" role="group" aria-label="次の身分「${esc(next.name)}」まで"><div class="lbl"><span>次は「${esc(next.name)}」</span><b>戦功は足りた</b></div><i><b style="width:100%"></b></i><small>${esc(when)}</small></div>`;
        }
        return `<div class="tw-prog" role="progressbar" aria-label="次の身分「${esc(next.name)}」まで" aria-valuemin="${RANKS[G.rank].min}" aria-valuemax="${next.min}" aria-valuenow="${Math.min(next.min, G.merit)}" aria-valuetext="累計戦功 ${G.merit}／${next.min}"><div class="lbl"><span>次は「${esc(next.name)}」</span><b>あと ${Math.max(0, next.min - G.merit)}</b></div><i><b style="width:${Math.min(100, Math.max(0, (G.merit - RANKS[G.rank].min) / (next.min - RANKS[G.rank].min)) * 100)}%"></b></i><small>累計戦功 ${G.merit} ／ ${next.min}</small></div>`;
      })()}
      <div class="tw-sup" role="group" aria-label="上官の評価 ${G.superior}。昇進には50が要る"><div class="lbl"><span>上官の評価</span><b>${G.superior}<small>／昇進に 50</small></b></div><i><b style="width:${G.superior}%" class="${G.superior < 50 ? 'lo' : ''}"></b><s></s></i><small>${G.superior < 50 ? `<em>あと ${50 - G.superior} で昇進できる。</em>` : ''}上げ方：任務 +10・手柄 +5・上役と話す +2</small></div>
      <div class="stat"><span>所持金</span><b>${free ? '使い放題<small class="tw-free">試しの間</small>' : zeni(G.kan)}</b></div>
      <details class="tw-more"><summary>細かな力　<small>槍${G.stats.spear}・体${G.stats.vit}・統${G.stats.lead}・防${Math.round(equipDef(G) * 100)}%</small></summary>
        <div class="stat"><span>槍術</span><b>${G.stats.spear}</b></div>
        <div class="stat"><span>体力</span><b>${G.stats.vit}</b></div>
        <div class="stat"><span>統率</span><b>${G.stats.lead}</b></div>
        <div class="stat"><span>具足の防御</span><b>${Math.round(equipDef(G) * 100)}%</b></div>
        <div class="stat"><span>組の人数</span><b>${SAIDAI}${kumiNin(G)}人</b></div>
      </details>
    </aside>`;
    let body = '';
    if (tab === 'boss') {
      const m = TW.MISSIONS[town] || { text: "" };   // 任務の無い町（野田・福島の前など）でも落ちない
      const cheap = Object.values(ITEMS).filter((it) => it.cost && it.slot !== 'gun' && it.slot !== 'bow' && !G.owned.includes(Object.keys(ITEMS).find((k) => ITEMS[k] === it)) && it.cost <= G.kan && !(it.minRank && G.rank < it.minRank));
      const leftovers = leftoversOf();
      // 次の戦への備え：城下での選択が、次の戦のどこに効くかをまとめて見せる
      const R0 = (G.roster || []).filter((r) => r.alive);
      const hurt = R0.filter((r) => r.wound).length;
      const prep = [
        ['具足', `防御 ${Math.round(equipDef(G) * 100)}%`, cheap.length ? 'todo' : 'ok', cheap.length ? `${nextHint(town, 'shop')}（${zeni(G.kan)}で買える物がある）` : nextHint(town, 'shop')],
        ...(G.rank >= 1 ? [['振る舞い', G.feast ? '済' : 'まだ', G.feast ? 'ok' : 'todo', nextHint(town, 'feast')]] : []),
        ['上官の評価', String(G.superior), G.superior < 50 ? 'warn' : 'ok', G.superior < 50 ? '50未満では昇進できない。上官と話して挽回を' : '昇進の条件を満たしている'],
      ];
      // 出陣の釦を上に置く（上官との話は下へ。狭い画面でも、開いてすぐ「出陣」に指が届くように）
      // 入口：次の任務と出陣を一行 → 今日やると良いこと三つ → 人との出来事。細かな表は畳む
      const P = pickNow();
      const cardHtml = ({ key, k, id, c, r }) => {
        if (r) return `<div class="tw-card done ${popKey === key ? 'pop' : ''}" role="group" aria-label="済んだ：${esc(r.lbl)} ${esc(r.big)}"><span class="ic" aria-hidden="true">${PICK_IC[k] || TAB_ICON.shop}</span><b class="t">${esc(pickT[key] || r.t || '')}</b><div class="res"><b>${esc(r.big)}</b><span>${esc(r.lbl)}</span><small>${esc(r.sub)}</small></div></div>`;
        if (!c) return `<div class="tw-card off"><span class="ic" aria-hidden="true">${PICK_IC[k] || TAB_ICON.shop}</span><b class="t">${esc(pickT[key] || '')}</b><p class="ef">済んだ</p></div>`;
        const ic = k === 'buy' ? TAB_ICON.shop : PICK_IC[k];
        return `<div class="tw-card"><span class="ic" aria-hidden="true">${ic}</span><b class="t">${esc(c.t)}</b><p class="ef">${esc(c.ef)}</p><button class="btn small ${k === 'rest' ? 'primary' : ''}" data-pick="${esc(key)}">${esc(c.btn)}</button></div>`;
      };
      const allDone = P.length && P.every((p) => p.r || !p.c);
      body = `
        <h2 class="tw-h">今日やると良いこと</h2>
        ${P.length ? `<div class="tw-cards">${P.map(cardHtml).join('')}</div>${allDone ? '<p class="note tw-ready">備えは整った。いつでも出陣できる。</p>' : ''}` : '<p class="note tw-ready">備えは整っている。いつでも出陣できる。</p>'}
        ${realmBossHtml(G)}
        ${m.text ? `<details class="tw-more tw-misd"><summary>任務の中身と図を見る</summary><p class="note">${esc(m.text)}</p>${TW.diagram(town)}</details>` : ""}
        ${confirmGo ? `<div class="confirm-row"><b>出陣の前に</b>
          <div class="note">身につけた物：${esc(eqNames)}${G.owned.includes('katana') ? '・打刀' : ''}</div>
          <div class="note">組：${R0.length}人（${[['spear', '槍'], ['bow', '弓']].map(([k, n]) => [n, R0.filter((r) => r.kind === k).length]).filter(([, c]) => c).map(([n, c]) => `${n} ${c}`).join('・') || 'なし'}／古参 ${R0.filter((r) => r.battles > 0).length}人${hurt ? `・手負い ${hurt}人` : ''}）　・　組の人数の上限 ${RANKS[G.rank].squad}人</div>
          ${(G.tomo || []).filter((t) => t.alive).length ? `<div class="note">供：${esc(G.tomo.filter((t) => t.alive).map((t) => `${t.name}（${tomoRoleName(t)}）`).join('、'))}</div>` : ''}
          ${leftovers.length ? `<div class="tw-left"><span>やり残し（押すとその施設へ）</span>${leftovers.map(([k, t]) => `<button class="btn small" data-goto="${k}">${esc(t)}　→ ${esc(tabs.find(([x]) => x === k)[1])}</button>`).join('')}</div>` : '<div class="note">やり残しはない。</div>'}
          <div class="row"><button class="btn primary launch" id="go2" title="いまの支度で、次の戦へ進む。">この支度で出陣する</button><button class="btn small" id="go-no">城下に残る</button></div></div>` : ''}
        ${T.length ? `<h2 class="tw-h">人との出来事<small>答えで仲と評価が変わる</small></h2>${talkHtml(T)}` : ''}
        <details class="tw-more"><summary>次の戦への備え（一覧）</summary><div class="prep">${prep.map(([a, b, c, d]) => `<div class="${c}"><span>${a}</span><em>${esc(b)}</em><small>${esc(d)}</small></div>`).join('')}</div></details>
        <details class="tw-more"><summary>戦の道のりと人間関係</summary>${TW.map(G)}${relHtml(G)}</details>`;
      popKey = null;
    } else if (tab === 'shop') {
      const slots = [['weapon', '槍'], ['hat', '兜・笠'], ['body', '胴'], ['arm', '籠手'], ['thigh', '佩楯'], ['shin', '脛当'], ['coat', '陣羽織']];
      const SLOT_ICON = { weapon: 'shop', hat: 'hat', body: 'body', arm: 'arm', thigh: 'body', shin: 'arm', coat: 'coat' };
      const IC = {
        shop: TAB_ICON.shop,
        hat: '<svg viewBox="0 0 24 24"><path d="M3 15 C 6 6, 18 6, 21 15 Z"/><path d="M2 15 H22"/></svg>',
        body: '<svg viewBox="0 0 24 24"><path d="M6 4 H18 L20 10 L18 20 H6 L4 10 Z"/><path d="M6 9 H18 M6 13 H18 M6 17 H18"/></svg>',
        arm: '<svg viewBox="0 0 24 24"><path d="M8 3 H16 V17 L12 21 L8 17 Z"/><path d="M8 8 H16 M8 12 H16"/></svg>',
        coat: '<svg viewBox="0 0 24 24"><path d="M7 3 L12 6 L17 3 L21 8 L18 10 V21 H6 V10 L3 8 Z"/></svg>',
      };
      body = `<canvas class="preview3d" id="pv" aria-hidden="true"></canvas>${K1916B ? '' : '<p class="note" style="text-align:center">戦場での姿（着け替えるとすぐ変わる）</p>'}<div class="row" style="justify-content:space-between"><p class="note">持っている具足を着け替える。<span class="nx">${esc(nextHint(town, 'shop'))}</span></p><div class="row">${townTabOpen(G, 'toiya') ? '<button class="btn small" data-goto="toiya">買うのは問屋で →</button>' : ''}<button class="btn small" id="auto-eq">一番よい物を着ける</button></div></div><div class="items">` + slots.map(([slot, label]) => {
        // K725：買うのは問屋だけ。武具屋は持ち物の着け替えだけ（kaito 11/27「被ってる」）
        const ids = Object.keys(ITEMS).filter((id) => ITEMS[id].slot === slot && G.owned.includes(id));
        if (!ids.length) return `<div class="item"><div class="n">${esc(label)}</div><div class="x note">この区分の持ち物はまだない</div><div class="a"></div></div>`;
        const cur = G.equip[slot] ? ITEMS[G.equip[slot]] : null;
        return ids.map((id) => {
          const it = ITEMS[id];
          const own = G.owned.includes(id);
          const eq = G.equip[slot] === id;
          const lock = it.minRank && G.rank < it.minRank;
          // いま着けている物との比較
          let cmp = '';
          if (!eq) {
            if (it.def !== undefined) { const d = Math.round(((it.def || 0) - (cur?.def || 0)) * 100); if (d) cmp = `<span class="cmp ${d < 0 ? 'neg' : ''}">防御 ${d > 0 ? '+' : ''}${d}%</span>`; }
            if (it.mult !== undefined && cur?.mult !== undefined) { const d = Math.round((it.mult - cur.mult) * 100); if (d) cmp = `<span class="cmp ${d < 0 ? 'neg' : ''}">威力 ${d > 0 ? '+' : ''}${d}%</span>`; }
          }
          let act;
          if (eq) act = '<span class="note">着用中</span>';
          else if (own) act = `<button class="btn small" data-eq="${id}">身につける</button>`;
          else act = '';
          return `<div class="item ${eq ? 'eq' : ''}"><div class="n"><span class="sic">${IC[SLOT_ICON[slot]]}</span>${esc(it.name)}<small>${esc(label)}</small>${cmp}</div><div class="x">${esc(tnote(it.note))}</div><div class="a">${act}</div></div>`;
        }).join('');
      }).join('') + (G.owned.includes('katana') ? `<div class="item"><div class="n">打刀<small>刀</small></div><div class="x">${esc(tnote(ITEMS.katana.note))}</div><div class="a">${G.mainArm === 'sword' ? '<button class="btn small" data-arm="spear">槍で戦う</button>' : '<button class="btn small" data-arm="sword">刀で戦う</button>'}</div></div>` : '') + `</div>` + specialShopHtml();
    } else if (tab === 'nagaya') {
      body = nagayaHtml(G);
    } else if (tab === 'realm') {
      // 知行：内政・家臣・外交（realm.js）
      body = realmHtml(G);
    } else if (tab === 'toiya') {
      // 問屋：供・飛び道具・馬・槍と具足（toiya.js）
      body = toiyaHtml(G);
    } else if (tab === 'train') {
      const tr = [
        { id: 'spear', n: '槍の稽古', x: '槍術 +1（突きと薙ぎの威力 +10%）' },
        { id: 'vit', n: '走り込み', x: '体力 +1（体力 +10・気力 +12）' },
        { id: 'lead', n: '采配の稽古', x: '統率 +1（組の攻撃力 +8%・士気 +3）', min: 1 },
        ...(K1220KUMI ? [] : [{ id: 'drill', n: '組の稽古', x: '組の全員の練度 +1（一段ごとに体力・攻撃 +8%。城下ごとに一度。手負いの者は加われない）', min: 1 }]),
      ];
      body = `<div class="items">` + tr.map((t) => {
        const lock = t.min && G.rank < t.min;
        if (t.id === 'drill') {
          const done = G.drilled === town;
          return `<div class="item"><div class="n">${t.n}<small>${(G.roster || []).filter((r) => r.alive && !r.wound).length}人</small></div><div class="x">${t.x}<span class="nx">${esc(nextHint(town, 'drill'))}</span></div><div class="a">${lock ? '<span class="note">足軽から</span>' : done ? '<span class="note">済み</span>' : '<button class="btn small" data-drill="1">鍛える</button>'}</div></div>`;
        }
        return `<div class="item ${trainedNow[t.id] ? 'eq' : ''}"><div class="n">${t.n}<small>現在 ${G.stats[t.id]}</small>${trainedNow[t.id] ? `<span class="tw-up">今日 +${trainedNow[t.id]}（${G.stats[t.id] - trainedNow[t.id]} → ${G.stats[t.id]}）</span>` : ''}</div><div class="x">${t.x}<span class="nx">${esc(nextHint(town, t.id))}</span></div><div class="a">${lock ? '<span class="note">足軽から</span>' : (trained(t.id) ? '<span class="note">済み</span>' : `<button class="btn small" data-train="${t.id}">稽古する</button>`)}</div></div>`;
      }).join('') + '</div>';
    } else if (tab === 'squad') {
      const R = (G.roster || []).filter((r) => r.alive).map(soldierOf);
      const fallen = (G.fallen || []);
      const key = { battles: (r) => r.battles, kills: (r) => r.kills, loyal: (r) => r.loyal, wound: (r) => r.wound }[rosterSort] || ((r) => r.battles);
      const sk = (r) => { const n = skillOf(r); return `<span class="sk" role="img" aria-label="練度 ${n}／3" title="練度 ${n}／3">${'●'.repeat(n)}<i>${'○'.repeat(3 - n)}</i></span>`; };
      const hurt = R.filter((r) => r.wound).length, low = R.filter((r) => r.loyal < 40).length;
      body = R.length ? `<p class="note">${esc(G.aijirushi ? '合印を掲げる' : '')}組の者たち（${R.length}人${hurt ? `・手負い ${hurt}人` : ''}）。生き残った者は古参となり、練度が上がる。</p>
        ${G.recruitsNote ? `<p class="note" style="color:var(--kin)">${esc(G.recruitsNote)}</p>` : ''}
        ${arriveNotes.length ? `<p class="note" style="color:var(--iro-shu-1,#e3a08c)">${arriveNotes.map(esc).join('<br>')}</p>` : ''}
        ${kumiHtml(G)}
        <div class="row" style="margin:10px 0 4px" role="group" aria-label="並べ替え">${[['battles', '戦歴'], ['kills', '討取'], ['wound', '負傷'], ['loyal', '忠誠']].map(([k, n]) => `<button class="btn small ${rosterSort === k ? 'tw-sorton' : ''}" data-sort="${k}" aria-pressed="${rosterSort === k}">${n}の順</button>`).join('')}</div>
        <div class="roster" role="table" aria-label="組の名簿"><div class="rr head" role="row">${['名', '役', '戦歴', '討取', '練度', '負傷', '忠誠'].map((h) => `<span role="columnheader">${h}</span>`).join('')}</div>
        ${[...R].sort((x, y) => key(y) - key(x)).map((r) => `<div class="rr" role="row" data-who="${esc(r.name)}"><div role="cell" class="${r.battles > 0 ? 'vet' : ''}">${esc(r.name)}<small style="color:var(--washi-faint);font-size: max(12px, calc(12px * var(--text-scale, 1)))">${r.special === 'yashichi' ? '（同輩）' : r.battles >= 2 ? '（古参）' : r.battles === 1 ? '（二度目）' : '（新参）'}</small><button class="talkb" data-spk="${esc(r.id)}" ${r.spoke === town ? 'disabled' : ''} title="声をかける（忠誠 +3・城下ごとに一度）" aria-label="${esc(r.name)}${r.spoke === town ? 'とはもう話した' : 'に声をかける'}">${r.spoke === town ? '話した' : '声をかける'}</button>${K1227 ? '' : `<button class="talkb" data-ren="${esc(r.id)}" title="名を改める" aria-label="${esc(r.name)}の名を改める">改名</button>`}</div>
          <span role="cell">${r.kind === 'bow' ? '弓' : '槍'}</span><span role="cell">${r.battles}戦</span><span role="cell">${r.kills}人</span><span role="cell">${sk(r)}</span><span role="cell" class="w${num0(r.wound)}">${WOUND[num0(r.wound)]}</span>
          <span role="cell" class="ly ${r.loyal < 40 ? 'low' : ''}" title="忠誠 ${num0(r.loyal)}"><i><b style="width:${num0(r.loyal)}%"></b></i><span>${num0(r.loyal)}</span></span></div>`).join('')}</div>
        <div class="rlegend"><span><b>練度</b>戦歴と稽古で上がる。一段ごとに体力・攻撃 +8%（3段まで）</span><span><b>負傷</b>手当てせずに出ると、その戦では練度が浅手 −1・深手 −2</span><span><b>忠誠</b>勝ち戦・組を死なせぬ采配・振る舞い・声かけで上がる。25を切ると組を去る${low ? `（いま40未満が${low}人）` : ''}</span></div>
        ${fallen.length ? `<p class="note" style="margin-top:14px">討たれた者：${esc(fallen.join('、'))}</p>` : ''}`
        : '<p class="note">まだ組を持っていない。足軽になれば、組を預かる。</p>';
    } else if (tab === 'journal') {
      const J = G.journal || [];
      const led = (l) => l ? `<p class="tw-ledger">褒美 +${zeni(l.pay)}${l.wage ? `・給金 −${zeni(-l.wage)}` : ''}${l.spent ? `・城下の買い物 −${zeni(-l.spent)}${l.items && l.items.length ? `（${esc(l.items.slice(0, 4).join('・'))}${l.items.length > 4 ? ' ほか' : ''}）` : ''}` : ''}</p>` : '';
      const spentNow = (G.spend || []).reduce((a, x) => a + x.kan, 0);
      body = (spentNow ? `<p class="note">この城下での買い物：−${zeni(spentNow)}（${esc(G.spend.map((x) => x.n).join('・'))}）</p>` : '') + (J.length ? `<div class="people">${[...J].reverse().map((j) => `<div class="p"><canvas class="pmon" width="44" height="44" data-m="${esc(j.m || G.aijirushi || 'oda')}"></canvas><b>${esc(j.t)}</b><p>${esc(j.s.replace(/討死：[^。]*。/, ''))}</p>${j.dead && j.dead.length ? `<p class="tw-dead">討死　${esc(j.dead.join('・'))}</p>` : ''}${led(j.ledger)}</div>`).join('')}</div>` : '<p class="note">まだ記すことはない。</p>');
    } else if (tab === 'people') {
      body = `<div class="people">${TW.PEOPLE.filter((p) => !p.min || town >= p.min || (p.k === 'tokichiro' && G.battle >= 3)).map((p) => {
        const r = G.rel[p.k];
        const mon = p.mon || { nobunaga: 'oda', genpachi: 'oda', yashichi: 'oda', osawa: 'oda', tokichiro: 'oda', yoshimoto: 'imagawa', hibino: 'saito' }[p.k];
        const log = (G.relLog || []).filter((l) => l.who === p.k).slice(-2);
        const st = r ? relStage(relOf(G, p.k)) : null;
        return `<div class="p"><canvas class="pmon" width="44" height="44" data-m="${mon}"></canvas><b>${esc(p.n)}</b><small>${esc(p.r)}</small>${st ? `<span class="tw-stage" aria-label="仲の段：${st[1]}">${'◆'.repeat(st[0])}${'◇'.repeat(3 - st[0])}　${st[1]}</span>` : ''}<p>${esc(p.t)}</p>${r ? `<p>信頼 ${r.trust} ・ 好感 ${r.like} ・ 尊敬 ${num0(relOf(G, p.k).respect)} ・ 警戒 ${num0(relOf(G, p.k).wary)}${relWord(relOf(G, p.k)) ? `　— ${relWord(relOf(G, p.k))}` : ''}</p>` : ''}${log.map((l) => `<p class="note">${esc(l.s)}</p>`).join('')}</div>`;
      }).join('')}</div>`;
    } else {
      // 馬屋：足軽大将から。馬を選ぶ・買う・手入れする・名を付ける
      const st = ladderStep(G);
      if (st < 2) {
        body = `<div class="stable-lock"><canvas class="preview3d" id="pv-st" aria-hidden="true"></canvas><div><div class="n" style="font-family:var(--display);font-size:max(12px, calc(22px * var(--text-scale, 1)));letter-spacing:.1em">馬屋は足軽大将から</div><p class="note">足軽大将になると、自分の馬を持ち、馬上で戦える。駆けて突けば重い一撃。${isTouch ? '移動の棒を大きく倒すと駆ける。' : `<kbd class="cap">${esc(K('run'))}</kbd> で駆ける。`}</p><p class="note">いまの累計戦功 ${G.merit} ／ 足軽大将まで ${Math.max(0, RANKS[4].min - G.merit)}</p><button class="btn small" id="st-ladder">出世の道で馬上の姿を見る</button></div></div>
          <p class="note" style="margin-top:12px">馬は先に買っておける（乗れるのは足軽大将から）。月影は足軽大将になると賜る。</p>${horseOff(G) ? `<p class="note">馬屋の主「暴れ馬の恩がある。${horseOff(G) >= 0.2 ? '二' : '一'}割引いておこう」</p>` : ''}
          <div class="items">${Object.entries(HORSES).filter(([, h]) => !h.spoil).map(([id, h]) => {
            const own = (G.horses || []).includes(id) && id !== 'tsukikage';
            const act = id === 'tsukikage' ? '<span class="note">足軽大将になると賜る</span>' : own ? '<span class="note">買ってある</span>' : G.kan < horsePrice(G, h) ? `<span class="note">${zeni(horsePrice(G, h))}（あと${zeni(horsePrice(G, h) - G.kan)}）</span>` : `<button class="btn small" data-horse="${id}" aria-label="${zeni(horsePrice(G, h))}で買う：${esc(h.name)}">${zeni(horsePrice(G, h))}で買う</button>`;
            const bar = (v) => `<i class="hb"><b style="width:${Math.round(Math.min(1, v / 1.4) * 100)}%"></b></i>`;
            return `<div class="item ${own ? 'eq' : ''}"><div class="n">${esc(h.name)}<small>${esc(h.grade || '')}・${esc(h.kind)}</small></div><div class="x">${esc(h.note)}<div class="hstats"><span>体力</span>${bar(h.hp)}<span>息</span>${bar(h.breath)}<span>速さ</span>${bar(h.speed)}</div></div><div class="a">${act}</div></div>`;
          }).join('')}</div>`;
      } else {
        const H = myHorse(G);
        G.horses = G.horses || ['tsukikage'];
        body = `<div class="stable"><div><canvas class="preview3d" id="pv-st" aria-hidden="true"></canvas><div class="st-name">${esc(H.name)}<small>${esc(H.kind)}・絆 ${'●'.repeat(H.bond)}${'○'.repeat(5 - H.bond)}</small></div>
          <div class="row" style="justify-content:center">${K1220KUMI ? '' : '<button class="btn small" id="st-rename">名を付ける</button>'}${H.bond >= 5 ? '<span class="note">絆はもう満ちている</span>' : trained('care') ? '<span class="note">済み</span>' : '<button class="btn small" id="st-care">手入れする</button>'}</div>
          <p class="note" style="text-align:center">手入れで絆が深まると、馬の体力と息が少しずつ伸びる（絆一つにつき4%）</p>${horseOff(G) ? `<p class="note" style="text-align:center">馬屋の主「暴れ馬の恩がある。${horseOff(G) >= 0.2 ? '二' : '一'}割引いておこう」</p>` : ''}</div>
          <div class="items">${Object.entries(HORSES).filter(([id, h]) => !h.spoil || G.horses.includes(id)).map(([id, h0]) => {
            const own = G.horses.includes(id), on = H.id === id;
            // 分捕り馬は、どこの誰の馬だったかと付けた名を添える
            const hb = (on ? G.horse : (G.horseBonds || {})[id]) || {};
            const h = h0.spoil ? { ...h0, name: hb.name || h0.name, note: `${hb.from ? `${hb.from}から分捕った馬。` : ''}${h0.note}` } : h0;
            const act = on ? '<span class="note">乗っている</span>' : own ? `<button class="btn small" data-ride="${id}">この馬に乗る</button>` : G.kan < horsePrice(G, h) ? `<span class="note">${horsePrice(G, h)}貫（あと${horsePrice(G, h) - G.kan}貫）</span>` : `<button class="btn small" data-horse="${id}">${horsePrice(G, h)}貫で買う</button>`;
            const bar = (v) => `<i class="hb"><b style="width:${Math.round(v / 1.4 * 100)}%"></b></i>`;
            return `<div class="item ${on ? 'eq' : ''}"><div class="n">${esc(h.name)}<small>${h.grade ? `${esc(h.grade)}・` : ''}${esc(h.kind)}</small></div><div class="x">${esc(h.note)}<div class="hstats"><span>体力</span>${bar(h.hp)}<span>息</span>${bar(h.breath)}<span>速さ</span>${bar(h.speed)}</div></div><div class="a">${act}</div></div>`;
          }).join('')}</div></div>`;
      }
    }
    const talkLeft = T.filter((t) => !G.talked[t.id]);
    const todo = {};
    const mark = (k, m, why) => { (todo[k] = todo[k] || []).push([m, why]); };
    if (talkLeft.length) mark('boss', '話', 'まだ話していない人がいる');
    if (townTabOpen(G, 'train') && (!trained('spear') || !trained('vit'))) mark('train', '稽', 'まだ稽古していない');
    // K725：武具屋では買えない（買える具足の印は問屋に出る）
    { const rl = realmLeft(G); if (rl.length) mark('realm', '知', `まだ選んでいない：${rl.map((t) => t.n).join('・')}`); }
    if (toiyaCheap(G)) mark('toiya', '買', `${zeni(G.kan)}で雇える供・買える物がある`);
    const hero = TW.art ? `<div class="th" style="background:${info.sky}">${TW.art(town === 0.5 ? 1 : town, tab)}<div class="tt"><small>${esc(info.when ?? '')}${info.gap ? `　・　${esc(info.gap)}` : ''}</small><b role="heading" aria-level="1">${esc(info.place)}</b><span>${esc(info.mood || '')}</span></div>${stepsHtml}</div>` : `<div class="townsky"></div>${stepsHtml}`;
    const fac = (info.fac || {})[tab];
    // 城下を歩いている時：開いた札の場所へ、町を歩いて行ける（town3d.js の guideTo が道しるべを出す）
    const walkName = { nagaya: '組の長屋', realm: '我が館', boss: '上官屋敷', squad: '組の長屋', shop: '武具屋', toiya: '問屋', train: '訓練場', inn: '宿', stable: '馬屋' }[tab];
    const walkTo = opts.onLeave && walkName && tab !== (opts.tab || 'boss') && game && game.battle && game.battle.def && game.battle.def.guideTo;
    const walkBtn = (walkTo ? `<button class="btn small tw-walk" id="tw-walk">町を歩いて${esc(walkName)}へ行く</button>` : '') + (opts.onLeave && game?.battle?.flags.goTo ? '<button class="btn small tw-walk" id="tw-stop-walk">道案内をやめる</button>' : '');
    const seen = G.tabSeen = G.tabSeen || {};
    if (G.toured) seen[tab] = 1;
    const visTabs = tabs;
    // 城下の上でいちばん目立つのは「次の戦・出陣する」（どの施設を開いていても同じ所に）
    const nb = BATTLES[G.battle], mis = TW.MISSIONS[town];
    // 国の地図は副（足軽大将から、または筋書きを終えた後。今の条件のまま）
    const mapOpen = G.rank >= 4 || G.battle >= BATTLES.length;
    // K1916（12/31）：最後の戦に勝つと G.battle が並びの外になり「次の戦」の名が空 → 名の行と出陣の釦を出さず、国の地図だけ残す（選ぶ所。?k1916b=0 で前）
    const over = K1916B && !nb; if (over) confirmGo = false;
    const nextBand = over ? (mapOpen ? '<div class="tw-next"><div class="m"></div><button class="btn small tw-map" id="tw-map">国の地図を見る</button></div>' : '') : `<div class="tw-next" role="group" aria-label="次の戦"><div class="m"><small>次の戦</small><b>${esc(nb ? nb.name : '')}</b>${mis ? `<span>任務：${esc(mis.title)}</span>` : ''}</div>${mapOpen ? '<button class="btn small tw-map" id="tw-map">国の地図を見る</button>' : ''}<button class="btn primary launch" id="go" title="傷と支度を確かめ、次の戦へ進む。">次の戦へ出陣する</button></div>`;
    if (G.toured) seen.legend = 1;
    show(`${townCssOnce()}<div class="base tod-2">${aside}<main>
      ${hero}
      ${nextBand}
      <div class="tabs tw-tabg" role="tablist" aria-label="城下の施設">${TAB_GROUPS.map(([gl, L]) => `<span class="grp">${gl ? `<span class="gl" aria-hidden="true">${esc(gl)}</span>` : ''}${L.map(([k, nme]) => `<button role="tab" id="tw-tab-${k}" aria-controls="tw-panel" data-tab="${k}" class="${tab === k ? 'on' : ''}" aria-selected="${tab === k}" tabindex="${tab === k ? 0 : -1}">${TAB_ICON[k] || ''}${nme}${(todo[k] || []).map(([m, why]) => `<span class="tdot ${m === '話' ? '' : 'td2'}" title="${why}" aria-label="${why}">${m}</span>`).join('')}</button>`).join('')}</span>`).join('')}</div>
      <div class="tw-content"><div id="tw-panel" role="tabpanel" aria-labelledby="tw-tab-${tab}">${fac ? `<p class="fac">${esc(fac)}</p>` : ''}${walkBtn}${info.kakun && info.kakun[tab] ? `<p class="note" role="note">${esc(info.kakun[tab])}</p>` : ''}${body}</div>
      <p role="note" style="margin:16px 0;font-size:max(12px, calc(15px * var(--text-scale, 1)));line-height:1.6;color:var(--washi)">戦の心得・豆知識：${esc(townTip)}</p>
      </div>
    </main></div>`, false, (e) => {
      // 城下の案内の間は、数字キーで施設を替えない（782）
      if (document.querySelector('.tour')) return;
      if (e.key === 'Escape' && opts.onLeave) { e.preventDefault(); opts.onLeave(); return; }
      const i = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].indexOf(e.key);
      if (i >= 0 && tabs[i]) { tab = tabs[i][0]; confirmGo = false; sfx('ui'); render(); }
    });
    const selectedTab = document.querySelector('.tw-tabg [aria-selected="true"]');
    const tabBar = selectedTab?.closest('.tw-tabg');
    if (tabBar && getComputedStyle(tabBar).overflowX === 'auto') {
      const br = tabBar.getBoundingClientRect(), tr = selectedTab.getBoundingClientRect();
      if (tr.right > br.right) tabBar.scrollLeft += tr.right - br.right;
    }
    document.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => {
        tab = b.dataset.tab; confirmGo = false; sfx('ui'); render(); document.querySelector(`[data-tab="${tab}"]`)?.focus({ preventScroll: true });
        // 背の低い画面（スマホ横）では、施設の札の並びを上に寄せて、中身がすぐ見えるように
        if (innerHeight < 520) scrollIn(document.querySelector('#screen .tabs'), 'start');
      };
      // ←→ で隣の施設へ（タブの決まり）
      b.onkeydown = (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const i = visTabs.findIndex(([k]) => k === b.dataset.tab);
        tab = visTabs[(i + (e.key === 'ArrowRight' ? 1 : visTabs.length - 1)) % visTabs.length][0]; confirmGo = false; sfx('ui'); render();
        document.querySelector(`[data-tab="${tab}"]`)?.focus({ preventScroll: true });
      };
    });
    const bl = $('b-ladder-town'); if (bl) bl.onclick = () => { sfx('ui'); game.ladder('town'); };
    // 919・995：城下から図鑑・設定・タイトルへ（城下の事はその場で保存してある）
    const bz = $('b-zukan-town'); if (bz) bz.onclick = () => { sfx('ui'); openZukan('busho'); };
    const bbr = $('b-busho-rec'); if (bbr) bbr.onclick = () => { sfx('ui'); openZukan('busho'); };
    const ba = $('b-ach-town'); if (ba) ba.onclick = () => { sfx('ui'); openZukan('ach'); };
    const br = $('b-rec-town'); if (br) br.onclick = () => { sfx('ui'); if (preview) { preview.dispose(); preview = null; } recordsScreen(() => { render(); const more = document.querySelector('.base .aside-more'); if (more) more.open = true; $('b-rec-town')?.focus({ preventScroll: true }); }, G); };
    const bs = $('b-set-town'); if (bs && game.k1336?.()) bs.remove(); else if (bs && game.openSettings) bs.onclick = () => { sfx('ui'); if (preview) { preview.dispose(); preview = null; } game.openSettings(() => game.base()); };
    const bt = $('b-title-town'); if (bt) bt.onclick = () => { sfx('ui'); save(G); if (preview) { preview.dispose(); preview = null; } document.querySelectorAll('.tour').forEach((e) => e.remove()); game.title(); };
    // 左上の戻る：施設（問屋・武具屋…）を開いていれば上官屋敷（城下の始めの札）へ、上官屋敷ならタイトルへ
    // 始めの札でも、ほかの画面と同じ左上からタイトルへ戻れる。
    if (opts.onLeave) topBack(() => { if (preview) { preview.dispose(); preview = null; } opts.onLeave(); }, opts.backLabel || '町へ戻る');
    else if (tab !== 'boss') topBack(() => { tab = 'boss'; confirmGo = false; render(); }, '城下へ戻る');
    else if (bt) topBack(() => bt.click(), 'タイトルへ');
    // 問屋の釦
    // 買ったあとも、見ていた所（送った位置）のままにする（上へ戻されると続けて買いにくい）
    // 押した品の釦（無ければ施設の札）へ焦点を戻す（961）
    toiyaBind(G, (msg, snd, sel) => { const sy = $('screen').scrollTop; sfx(snd || 'ui'); save(G); notice(msg); render(); $('screen').scrollTop = sy; (sel && document.querySelector(sel) || document.querySelector('[data-tab="toiya"]'))?.focus({ preventScroll: true }); }, confirmBox);
    if (tab === 'nagaya') nagayaBind(G, (msg) => { save(G); notice(msg); render(); });
    realmBind(G, (msg, snd) => { sfx(snd || 'ui'); save(G); notice(msg); render(); import('./zukan.js').then((m) => m.zukanProgress(G)).catch(() => {}); }, confirmBox);
    if (tab === 'realm' && S.hints) {
      const todo = realmTodo(G);
      watchFirstHelp([
        { id: 'domain', k: 'dom', selector: '.dm' },
        { id: 'retainer', k: 'kerai', selector: '.kr' },
        { id: 'diplomacy', k: 'dip', selector: '.dp' },
      ].filter((x) => todo.some((t) => t.k === x.k && t.can && !t.lock)).map((x) => ({ id: x.id, el: $('screen').querySelector(x.selector) })));
    }
    const stopWalk = $('tw-stop-walk'); if (stopWalk) stopWalk.onclick = () => { const b = game.battle; b.flags.goTo = null; b.unmark('mk-go'); b.objRemove('go'); stopWalk.remove(); };
    const twk = $('tw-walk'); if (twk) twk.onclick = () => { sfx('ui'); const b = game.battle, t = tab; if (preview) { preview.dispose(); preview = null; } opts.onLeave(); if (b && b.def.guideTo) b.def.guideTo(b, t); };
    // 天下の地図：内政・家臣・城攻めと外交・天下の動きの札を選んで入る
    const twm = $('tw-map'); if (twm) twm.onclick = () => { sfx('ui'); if (preview) { preview.dispose(); preview = null; } game.japanMap('town'); };
    document.querySelectorAll('[data-jp]').forEach((b) => b.onclick = () => { sfx('ui'); if (preview) { preview.dispose(); preview = null; } const k = b.dataset.jp; import('./japan.js').then((m) => { m.japanTab(k); game.japanMap('town'); }); });
    const flashPv = () => { const c = $('pv'); if (c) { c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } };
    // 刀を買ったら、武具屋で槍と持ち替える（戦は持ち替えた得物で始まる。tarapon 5周目）
    document.querySelectorAll('[data-arm]').forEach((b) => b.onclick = () => { G.mainArm = b.dataset.arm === 'sword' ? 'sword' : 'spear'; sfx(G.mainArm === 'sword' ? 'saya' : 'ui'); saved(); render(); flashPv(); });
    document.querySelectorAll('[data-eq]').forEach((b) => b.onclick = () => { const it = ITEMS[b.dataset.eq]; G.equip[it.slot] = b.dataset.eq; sfx('ui'); saved(); render(); flashPv(); });
    document.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => {
      const id = b.dataset.buy; const it = ITEMS[id];
      if (G.kan < it.cost) return;
      const buy = () => {
        G.kan -= it.cost; G.owned.push(id); spendLog(G, it.name, it.cost);
        if (it.slot !== 'side') G.equip[it.slot] = id;
        sfx('merit'); saved(); render(); flashPv();
        document.querySelector('[data-tab="shop"]')?.focus({ preventScroll: true });
      };
      // 所持金の半分を超える買い物は、一度確かめる（991）
      if (it.cost > G.kan / 2) {
        const item = b.closest('.item');
        let box = item.nextElementSibling && item.nextElementSibling.classList.contains('tw-cf') ? item.nextElementSibling : null;
        if (!box) { box = document.createElement('div'); box.className = 'tw-cf'; item.after(box); }
        confirmBox(box, `${it.name}を${zeni(it.cost)}で買います`, '買う', buy, { sub: `所持金の半分を超える買い物です（買うと残り ${zeni(G.kan - it.cost)}）。` });
        return;
      }
      buy();
    });
    document.querySelectorAll('[data-train]').forEach((b) => b.onclick = () => {
      const k = b.dataset.train; const before = G.stats[k];
      if (trained(k)) return;
      G.stats[k]++; trainedNow[k] = (trainedNow[k] || 0) + 1; sfx('taiko', 0.5);
      // 次の戦の評価で「稽古が効いた」を出すために覚えておく（792）
      G.trainedFor = G.trainedFor && G.trainedFor.battle === G.battle ? G.trainedFor : { battle: G.battle }; G.trainedFor[k] = (G.trainedFor[k] || 0) + 1;
      save(G);
      notice(`${{ spear: '槍術', vit: '体力', lead: '統率' }[k]} ${before} → ${G.stats[k]}`);
      (G.journal = G.journal || []).push({ t: `${TW.TOWNS[town].when}　稽古`, s: `${{ spear: '槍の稽古', vit: '走り込み', lead: '采配の稽古' }[k]}に励んだ。` });
      render();
    });
    const fe = $('feast');
    if (fe) fe.onclick = () => { if (G.kan < 5 || G.feast) return; let loyalGain = 0; G.kan -= 5; spendLog(G, '振る舞い', 5); G.feast = true; for (const r of G.roster || []) if (r.alive) { soldierOf(r); const before = r.loyal; r.loyal = Math.min(100, r.loyal + 6); loyalGain += r.loyal - before; } sfx('merit'); saved(); render(); notice(`振る舞いに${zeni(5)}。組の忠誠は合わせて${loyalGain}増えた`); };
    const trt = $('treat');
    if (trt) trt.onclick = () => {
      const L = (G.roster || []).filter((r) => r.alive && r.wound);
      const cost = Math.max(2, L.reduce((a, r) => a + r.wound, 0));
      if (G.kan < cost) return;
      G.kan -= cost; spendLog(G, '傷の手当て', cost); for (const r of L) { r.wound = 0; r.loyal = Math.min(100, r.loyal + 4); }
      sfx('ui'); notice(`${L.length}人の傷を手当てした`); saved(); render();
    };
    const ae = $('auto-eq');
    if (ae) ae.onclick = () => {
      for (const slot of ['weapon', 'hat', 'body', 'arm', 'thigh', 'shin', 'coat']) {
        let best = G.equip[slot], bv = best ? (ITEMS[best].def || 0) + (ITEMS[best].mult || 0) : -1;
        for (const id of G.owned) { const it = ITEMS[id]; if (it.slot !== slot) continue; const v = (it.def || 0) + (it.mult || 0); if (v > bv) { bv = v; best = id; } }
        if (best) G.equip[slot] = best;
      }
      sfx('ui'); saved(); render(); flashPv();
    };
    const oo = $('own-only');
    if (oo) oo.onclick = () => { G.shopOwned = !G.shopOwned; render(); };
    document.querySelectorAll('[data-sort]').forEach((b) => b.onclick = () => { rosterSort = b.dataset.sort; render(); });
    // 組の中身（槍・鉄砲・弓・騎馬の割り振り。kumi.js）
    kumiBind(G, $('screen'), saved);
    document.querySelectorAll('[data-ren]').forEach((b) => b.onclick = (ev) => {
      ev.stopPropagation();
      const r = (G.roster || []).find((x) => x.id === b.dataset.ren);
      if (!r) return;
      const row = b.closest('.rr > div');
      row.innerHTML = `<span class="note" id="ren-limit">六字まで</span><input id="ren-in" aria-describedby="ren-limit" maxlength="6" value="${esc(r.name)}" aria-label="新しい名" style="background:var(--sumi-2);color:var(--washi);border:1px solid var(--line);padding:8px 8px;min-height:44px;box-sizing:border-box;width:7em;font-size:max(16px, calc(16px * var(--text-scale, 1)))"><button class="talkb" id="ren-ok">この名に決める</button>`;
      const inp = $('ren-in'); inp.focus({ preventScroll: true }); inp.select();
      const ok = () => { const v = inp.value.trim().slice(0, 6); if (v) r.name = v; saved(); render(); };
      $('ren-ok').onclick = ok;
      inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); render(); } };
    });
    // 組の者に声をかける：その者の様子で返事が変わる
    document.querySelectorAll('[data-spk]').forEach((b) => b.onclick = (ev) => {
      ev.stopPropagation();
      const r = (G.roster || []).find((x) => x.id === b.dataset.spk);
      if (!r || r.spoke === town) return;
      soldierOf(r);
      const L = r.wound === 2 ? ['この傷では、次は槍が上がりませぬ……', '手当てさえ受けられれば、また戦えまする']
        : r.wound === 1 ? ['かすり傷にござる。次も出まする', '少し痛みますが、なんの']
          : r.loyal < 40 ? ['……組頭は、わしらのことを考えておいでか', '在所へ帰ろうかと、考えておりまする']
            : r.loyal >= 75 ? ['組頭の後ろなら、どこまでも付いて行きまする', '次の戦も、組頭の旗の下で']
              : ['次の戦でも、生きて帰りとうござる', '手柄を立てて、在所の母に楽をさせたい', '槍の稽古、欠かしておりませぬ', '組頭、腹が減りました'];
      r.spoke = town; r.loyal = Math.min(100, r.loyal + 3);
      notice(`${r.name}「${L[hashOf(r.id + town) * L.length | 0]}」　忠誠 +3`);
      sfx('ui'); saved(); render();
    });
    document.querySelectorAll('canvas.pmon').forEach((c) => { const g = c.getContext('2d'); g.save(); g.translate(0, -8); drawMon(g, c.dataset.m, 44, 88); g.restore(); });
    document.querySelectorAll('[data-drill]').forEach((b) => b.onclick = () => { for (const r of G.roster || []) if (r.alive && !r.wound) r.drill = Math.min(2, (r.drill || 0) + 1); G.drilled = town; G.trainedFor = G.trainedFor && G.trainedFor.battle === G.battle ? G.trainedFor : { battle: G.battle }; G.trainedFor.drill = 1; sfx('taiko', 0.5); saved(); render(); });
    // 武具屋の姿見
    const pv = $('pv');
    if (preview) { preview.dispose(); preview = null; }
    if (pv) { preview = new Preview(pv); preview.setLook(G);
      // K1916：姿見は小さく後ろ向きで回り、着けた物が見えなかった → 正面・大きく・指で回せる。骨の人が読めるまでは隠す（古い体を見せない）。?k1916k=0 で前
      if (preview.renderer && !/[?&]k1916k=0(&|$)/.test(location.search)) { const p = preview; p.grab(); if (!(p.bestReady() && p.faceFront(0.3))) { pv.style.visibility = 'hidden'; p.loadGeneral().catch(() => {}).then(() => { if (!p.alive || !pv.isConnected) return; p.setLook(G); p.faceFront(0.3); pv.style.visibility = ''; }); } }
    }
    if ($('sp-shop')) bindSpecialShop(() => { sfx('ui'); render(); }, G);
    // 馬屋
    const pvSt = $('pv-st');
    if (pvSt) { const pvs = new Preview(pvSt); pvs.setStep(G, Math.max(2, ladderStep(G))); }
    const stl = $('st-ladder'); if (stl) stl.onclick = () => { sfx('ui'); game.ladder('town'); };
    // 乗り換える前に、いまの馬の絆と名を覚えておく
    const stash = () => { const c = G.horse || { id: 'tsukikage', bond: 0 }; G.horseBonds = { ...(G.horseBonds || {}), [c.id]: c }; };
    document.querySelectorAll('[data-horse]').forEach((b) => b.onclick = () => {
      const id = b.dataset.horse, h = HORSES[id];
      if (G.kan < horsePrice(G, h)) { notice(`馬を買うには、あと${zeni(horsePrice(G, h) - G.kan)}必要です`); return; }
      if ((G.horses || []).includes(id)) return;
      stash();
      G.kan -= horsePrice(G, h); spendLog(G, h.name, horsePrice(G, h)); G.horses = [...(G.horses || ['tsukikage']), id];
      G.horse = { id, bond: 0 };
      sfx('neigh', 0.7); saved(); render(); notice(`${h.name}を買った。残り${zeni(G.kan)}`);
    });
    document.querySelectorAll('[data-ride]').forEach((b) => b.onclick = () => {
      const id = b.dataset.ride;
      stash();
      G.horse = G.horseBonds[id] || { id, bond: 0 };
      sfx('neigh', 0.5); saved(); render(); notice(`${myHorse(G).name}に乗り換えた`);
    });
    const care = $('st-care');
    if (care) care.onclick = () => { G.horse = G.horse || { id: 'tsukikage', bond: 0 }; if (trained('care') || G.horse.bond >= 5) return; const before = G.horse.bond || 0; G.horse.bond = Math.min(5, before + 1); careDone(); sfx('neigh', 0.4); saved(); render(); notice(`馬の絆 ${before} → ${G.horse.bond}`); };
    const ren = $('st-rename');
    if (ren) ren.onclick = () => {
      const H = myHorse(G);
      ren.outerHTML = `<input id="st-nm" maxlength="6" value="${esc(H.name)}" aria-label="馬の名" style="width:8em;min-height:44px;box-sizing:border-box;background:var(--sumi-2);color:var(--washi);border:1px solid var(--line);padding:8px;font-size:max(12px, calc(15px * var(--text-scale, 1)))"><button class="btn small primary" id="st-nm-ok">この名に決める</button>`;
      const inp = $('st-nm'); inp.focus({ preventScroll: true }); inp.select();
      const ok = () => { const v = inp.value.trim().slice(0, 6); if (v) { G.horse = { ...(G.horse || { id: 'tsukikage', bond: 0 }), name: v }; saved(); } render(); };
      $('st-nm-ok').onclick = ok; inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); render(); } };
    };
    // 問屋などでも同じ釦と処理を使う。手負いの確かめだけ城下の札へ戻す。
    const go = $('go');
    if (go) go.onclick = () => {
      // やり残しが無ければ、確かめの札を挟まずにすぐ出る
      if (!confirmGo && needAsk()) { tab = 'boss'; confirmGo = true; sfx('ui'); render(); const stay = $('go-no'); if (stay) { scrollIn(stay.closest('.confirm-row'), 'start'); stay.focus({ preventScroll: true }); } return; }
      depart();
    };
    const go2 = $('go2');
    if (go2) go2.onclick = depart;
    document.querySelectorAll('[data-goto]').forEach((b) => b.onclick = () => { tab = b.dataset.goto; confirmGo = false; sfx('ui'); render(); document.querySelector(`[data-tab="${tab}"]`)?.focus({ preventScroll: true }); });
    const goNo = $('go-no');
    if (goNo) goNo.onclick = () => { if (opts.go && opts.onLeave) { opts.onLeave(); return; } confirmGo = false; render(); };
    document.querySelectorAll('[data-pick]').forEach((b) => b.onclick = () => doPick(b.dataset.pick));
    document.querySelectorAll('[data-talk]').forEach((b) => b.onclick = () => {
      const t = T.find((x) => x.id === b.dataset.talk);
      const c = t.choices[+b.dataset.c];
      const R = relOf(G, t.rel);
      const sup0 = G.superior;
      for (const [k, v] of Object.entries(c.fx)) R[k] = Math.max(0, Math.min(100, (R[k] || 0) + v));
      if (c.sup) G.superior = Math.min(100, G.superior + c.sup);
      // 答えで何が上がったかを、話の札とその場の札に大きく出す
      const RN = Object.fromEntries(REL_KEYS);
      const list = [];
      if (c.sup) list.push(['上官の評価', `+${G.superior - sup0}`, `${sup0} → ${G.superior}${G.superior >= 50 && sup0 < 50 ? '　昇進できる' : ''}`]);
      for (const [k, v] of Object.entries(c.fx)) if (v) list.push([`${t.who.replace(/^.*\s/, '')}の${RN[k] || k}`, sgn(v), '']);
      if (c.kan) list.push(['銭', `+${zeni(c.kan)}`, '']);
      if (c.join) list.push(['組に加わる', '弥七', '']);
      talkGain[t.id] = { list };
      const pk = 'talk:' + t.id;
      if (pickKeys && pickKeys.includes(pk) && list[0]) { res[pk] = { t: t.who, big: list[0][1], lbl: list[0][0], sub: list[0][2] || list.slice(1).map((x) => x[0] + ' ' + x[1]).join('・') }; popKey = pk; }
      if (c.kan) G.kan = (G.kan || 0) + c.kan;
      if (c.join === 'yashichi' && !(G.roster || []).some((r) => r.special === 'yashichi')) {
        G.roster = G.roster || [];
        // 弥七は古参として組に加わる（新参の一人と入れ替え）
        const i = G.roster.findIndex((r) => r.kind === 'spear' && r.battles === 0 && !r.special);
        const y = { id: 'yashichi', name: '弥七', kind: 'spear', battles: 1, kills: 0, alive: true, special: 'yashichi' };
        if (i >= 0) G.roster[i] = y; else G.roster.push(y);
      }
      G.talked[t.id] = c.reply;
      (G.relLog = G.relLog || []).push({ who: t.rel, s: `${TW.TOWNS[town].when}：「${c.t}」と答えた` });
      sfx('ui'); saved(); render();
    });
    if (keep) {
      $('screen').scrollTop = sy0;
      const el = (aSel && document.querySelector(aSel)) || document.querySelector(`[data-tab="${tab}"]`);
      if (el) el.focus({ preventScroll: true });
    }
  };

  // 答えがどう効くか（上官の評価は昇進に要る。人間関係の値）
  const fxHtml = (c) => {
    const parts = [];
    if (c.sup) parts.push(`<i class="up">上官の評価 +${c.sup}</i>`);
    for (const [k, n] of REL_KEYS) { const v = c.fx[k]; if (v) parts.push(`<i class="${(k === 'wary' ? -v : v) > 0 ? 'up' : 'dn'}">${n} ${sgn(v)}</i>`); }
    if (c.kan) parts.push(`<i class="up">銭 +${zeni(c.kan)}</i>`);
    if (c.join) parts.push('<i class="up">組に加わる</i>');
    return parts.length ? `<span class="fx">${parts.join('')}</span>` : '';
  };
  const talkHtml = (list) => list.map((t) => {
    const done = G.talked[t.id];
    const gn = talkGain[t.id];
    const gain = gn && gn.list.length ? `<div class="tw-gain" role="status">${gn.list.map(([n, v, s]) => `<span><b>${esc(v)}</b>${esc(n)}${s ? `<small>${esc(s)}</small>` : ''}</span>`).join('')}</div>` : '';
    return `<div class="talk tw-ev ${done ? 'said' : ''}" id="tw-ev-${t.id}"><small class="where">${t.at === 'boss' ? '上役の屋敷で' : '町で'}</small>${gain}${t.lines.map((l) => `<div><span class="sp">${esc(t.who)}</span>　${esc(l)}</div>`).join('')}
      ${done ? `${(() => { const c = t.choices.find((x) => x.reply === done); return c ? `<div class="tw-said"><span class="sp">${esc(G.name)}</span>　「${esc(c.t)}」${fxHtml(c)}</div>` : ''; })()}<div style="margin-top:6px"><span class="sp">${esc(t.who)}</span>　${esc(done)}</div>` : `<div class="choices">${t.choices.map((c, i) => `<button data-talk="${t.id}" data-c="${i}">「${esc(c.t)}」${fxHtml(c)}</button>`).join('')}</div>`}
    </div>`;
  }).join('');

  render();
  document.querySelector('#screen .tw-content').scrollTop = 0;
  // 初めての城下では、施設を順に案内する
  if (!K1220UI && !G.toured && !opts.onLeave) {   // 12/20 kaito（UI-B）：城下の案内は出さない
    // 初めての案内は多すぎると渋滞するので二枚だけ（今日やると良いこと・出陣する）。ほかの施設は押せば分かる
    const steps = [
      ['boss', '城下', '今日やると良いことが三つ出る。押すと、次の戦で何が効くかがその場で分かる。人との出来事もここで。'],
      ['#go', '出陣する', '支度が済んだら、この釦で次の戦へ出陣する。'],
    ];
    let i = 0;
    document.querySelectorAll('.tour').forEach((e) => e.remove());   // 前の案内が残っていれば外す（二重にしない）
    const tour = document.createElement('div');
    tour.className = 'tour';
    document.body.appendChild(tour);
    const stepFn = () => {
      document.querySelectorAll('.tourhl').forEach((e) => e.classList.remove('tourhl'));
      if (i >= steps.length) { tour.remove(); removeEventListener('keydown', escAll, true); $('screen').style.paddingBottom = ''; G.toured = true; save(G); return; }
      const [k, t, d] = steps[i];
      const btn = k.startsWith('#') ? document.querySelector(k) : document.querySelector(`[data-tab="${k}"]`);
      if (btn) btn.classList.add('tourhl');
      tour.innerHTML = `<div class="box" role="dialog" aria-label="城下の案内"><b>城下の案内　${i + 1}/${steps.length}　${t}</b>${d}<div class="row" style="margin-top:8px"><button class="btn small" id="tour-skip">案内を閉じる</button><button class="btn primary small" id="tour-next">${i === steps.length - 1 ? '案内を終える' : '次へ'}</button></div></div>`;
      // 案内の札は、光らせた札のすぐ下に置く（本文を隠さない）
      const bx = tour.querySelector('.box');
      if (bx && innerHeight < 520) {
        // 背の低い画面（スマホ横）では、札を画面の下に固定して、光らせた施設と中身を隠さない（784）
        bx.style.left = 'auto'; bx.style.right = '8px'; bx.style.width = '250px'; bx.style.maxWidth = '34vw'; bx.style.top = 'auto'; bx.style.bottom = '8px'; bx.style.maxHeight = document.documentElement.lang === 'en' ? '62vh' : '40vh';   /* 英語は文が長く 40vh では『案内を閉じる・次へ』が札の下に切れた（844・874・cloud-25 11/21） */ bx.style.overflow = 'auto'; bx.style.fontSize = 'max(12px, calc(12px * var(--text-scale, 1)))'; bx.style.padding = '8px 10px'; bx.style.setProperty('--arrow', '-99px');
        $('screen').style.paddingBottom = '';
      } else if (btn && bx) {
        const r = btn.getBoundingClientRect();
        const w = Math.min(420, innerWidth - 32);
        const left = Math.max(16, Math.min(r.left, innerWidth - w - 16));
        const rowsBottom = Math.max(r.bottom, ...[...document.querySelectorAll('[data-tab]')].map((q) => q.getBoundingClientRect().bottom));   // 二段目の札も隠さない
        bx.style.left = left + 'px'; bx.style.top = (rowsBottom + 12) + 'px';
        { const bh = bx.getBoundingClientRect().height || 0; if (rowsBottom + 12 + bh > innerHeight - 8) bx.style.top = Math.max(8, innerHeight - 8 - bh) + 'px'; }   // 12/05 K516：大きい画面でも『案内を閉じる・次へ』が画面の下に切れないよう、札を画面の中へ寄せる（1600×900）
        bx.style.setProperty('--arrow', Math.max(12, r.left + r.width / 2 - left - 6) + 'px');
      } else if (bx) { bx.style.left = '50%'; bx.style.bottom = '12vh'; bx.style.transform = 'translateX(-50%)'; }
      $('tour-next').onclick = () => { i++; stepFn(); };
      $('tour-skip').onclick = () => { i = steps.length; stepFn(); };
      $('tour-next').focus({ preventScroll: true });
      // Tab は札の中の釦を回る。Esc は焦点がどこにあっても案内を閉じる（967）
      tour.onkeydown = (e) => {
        if (e.key !== 'Tab') return;
        const bs = [...tour.querySelectorAll('button')]; const k = bs.indexOf(document.activeElement);
        e.preventDefault(); bs[(k + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
      };
    };
    const escAll = (e) => { if (e.key !== 'Escape') return; if (!document.body.contains(tour)) { removeEventListener('keydown', escAll, true); return; } e.stopPropagation(); e.preventDefault(); i = steps.length; stepFn(); removeEventListener('keydown', escAll, true); };
    addEventListener('keydown', escAll, true);
    stepFn();
  }
}

// ---------------- 記録帳 ----------------
// 桶狭間編でしか取れない称号（ほかの筋書きでは「桶狭間編」と添えるか、並べない）
const TITLE_ONLY = { noHead: ['okehazama', 'oda'], perfect: ['okehazama', 'oda'], drill: ['okehazama', 'oda'], rescue: ['okehazama', 'oda'] };
// 843：どの戦で得られるか（筋書きの名より細かく）
const TITLE_WHERE = { noHead: '桶狭間', perfect: '墨俣', drill: '桶狭間の手ほどき', rescue: '桶狭間' };
const titlesFor = (k) => Object.entries(TITLES).filter(([id]) => !TITLE_ONLY[id] || TITLE_ONLY[id].includes(k));
export function recordsScreen(onBack, current = null) {
  const readings = [0, 1, 2].map(readProgress);
  const slots = readings.map((r) => r.game);
  if (current && !current.practice) slots[current.slot ?? S.slot] = current;
  const all = slots.filter(Boolean);
  const sum = (f) => all.reduce((a, g) => a + (f(g) || 0), 0);
  const titles = new Set(all.flatMap((g) => g.titles || []));
  let dojoBest = 0;
  dojoBest = readDojoBest();
  // 538：枠ごとに、その枠の筋書きの戦の名で評定を印の列にして並べる
  const slotRow = (g) => {
    const sc = { ...SCENARIOS[g.scenario || 'okehazama'], battles: lineOf(g) };
    return `<div class="rc-slot"><div class="rc-h"><b>枠${(g.slot || 0) + 1}：${esc(g.name)}</b><small>${esc(sc.name)}・${esc(rankLabel(g))}・累計戦功 ${g.merit || 0}</small></div>
      <details><summary style="min-height:44px;padding:8px;box-sizing:border-box;cursor:pointer">最高の評定を見る（年表は最後の結果）</summary><ul>${sc.battles.map((b, i) => g.grades?.[i] ? `<li>${esc(b.name)}：${esc(g.grades[i])}${g.best?.[i] != null ? `・最高戦功${g.best[i]}` : ''}</li>` : '').join('') || '<li>最高の評定の記録なし</li>'}</ul></details>${battleTimeline(g, sc.battles)}</div>`;
  };
  show(`<style>
    ${TIMELINE_STYLE}
    .rc-slot { border: 1px solid var(--line); padding: 10px 14px; margin: 10px 0; }
    .rc-h { display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; } .rc-h b { font-family: var(--display); font-size: max(12px, calc(17px * var(--text-scale, 1))); } .rc-h small { color: var(--washi-dim); font-size: max(13px, calc(13px * var(--text-scale, 1))); }
    .rc-gr { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
    .rc-gr span { display: grid; justify-items: center; min-width: 96px; padding: 4px 8px; border: 1px dashed var(--line); color: var(--washi-faint); }
    .rc-gr span.on { border-style: solid; color: var(--washi-dim); }
    .rc-gr small { font-size: max(13px, calc(13px * var(--text-scale, 1))); } .rc-gr em { font-style: normal; font-family: var(--display); font-size: max(12px, calc(20px * var(--text-scale, 1))); color: var(--washi-dim); }
    .rc-gr span.on em { color: var(--iro-shu-2,#e38a74); } .rc-gr em.top { color: var(--kin) !important; }
    .titles .only { display: block; font-size: max(13px, calc(13px * var(--text-scale, 1))); color: var(--washi-dim); }
    .records .rc-zk { background: none; border: 1px solid var(--line); color: inherit; font: inherit; cursor: pointer; min-height: 44px; display: grid; justify-items: start; text-align: left; padding: 6px 10px; }
    .records { padding-bottom: 48px; } .records #rec-back { margin-top: 18px; } .records #rec-clear { margin-bottom: 16px; }
    .records .rc-zk:hover, .records .rc-zk:focus-visible { border-color: var(--kin); }
  </style><div class="wrap"><div class="eyebrow">記録帳</div><h2 style="font-family:var(--display);font-size:max(12px, calc(32px * var(--text-scale, 1)));letter-spacing:.1em;margin:8px 0 6px">これまでの戦い</h2>
    <div class="records">
      <div><b>${sum((g) => g.merit)}</b><small>戦功</small></div>
      <div><b>${sum((g) => g.life && g.life.kills)}</b><small>討ち取り</small></div>
      <div><b>${sum((g) => g.life && g.life.parries)}</b><small>受け流し</small></div>
      <div><b>${sum((g) => (g.history || []).filter(Boolean).length)}</b><small>終えた戦</small></div>
      <div><b>${titles.size}/${Object.keys(TITLES).length}</b><small>称号</small></div>
      <div><b>${dojoBest}</b><small>稽古場の最高${(() => { try { const d = readDojoDetail(); return d ? `（第${d.wave}陣・${Math.floor(d.time / 60)}分${String(d.time % 60).padStart(2, '0')}秒・${d.date != null && Number.isFinite(new Date(d.date).getTime()) ? new Date(d.date).toLocaleDateString('ja-JP') : '記録なし'}）` : ''; } catch (e) { return ''; } })()}</small></div>
      ${(() => { try { const z = readZukanRaw(); const n = z.n || {}; return `<div><b>${n.battles || 0}</b><small>延べの戦</small></div><div><b>${n.kills || 0}</b><small>延べの討ち取り</small></div><button class="rc-zk" id="rec-zk"><b>${Object.keys(z.met || {}).length}</b><small>武将図鑑を開く</small></button><button class="rc-zk" id="rec-ach"><b>${Object.keys(z.ach || {}).length}</b><small>実績を開く</small></button>`; } catch (e) { return ''; } })()}
    </div>
    ${all.map(slotRow).join('') || '<p class="note">まだ記録がありません。戦を終えると、ここに戦ごとの評定が並びます。</p>'}
    <details><summary style="min-height:44px;padding:8px;box-sizing:border-box;cursor:pointer">段ごとの稽古の最高を見る（全保存記録共通）</summary>${(() => { try { const best = JSON.parse(localStorage.getItem('sengoku-risshin-dojo-trial') || '{}'); return `<ul>${LADDER.map((l, i) => `<li>${esc(l.name)}：${best[i] != null ? best[i] + '人' : '記録なし'}</li>`).join('')}</ul>`; } catch (e) { return '<p>段の記録を読めませんでした。</p>'; } })()}</details>
    <div class="eyebrow" style="margin-top:20px">称号</div>
    <div class="titles">${Object.entries(TITLES).map(([id, t]) => `<div class="${titles.has(id) ? 'got' : ''}"><b>${esc(t.name)}</b><small>${esc(t.note)}</small>${slots.map((g, i) => g?.titles?.includes(id) ? `<small>枠${i + 1}・${esc(g.name)}が得た</small>` : '').join('')}${TITLE_ONLY[id] ? `<small class="only">${esc(TITLE_WHERE[id] || TITLE_ONLY[id].map((k) => SCENARIOS[k].name).join('・'))}で得られる</small>` : ''}</div>`).join('')}</div>
    <div class="row" style="margin-top:18px"><button class="btn small" id="rec-clear">図鑑・実績・稽古場の記録を消す</button></div><div id="rec-cf"></div>
    <button class="btn primary" id="rec-back">戻る</button></div>`, false, (e) => { if (e.key === 'Escape') onBack(); });
  $('rec-back').onclick = onBack;
  topBack(onBack);
  // 854：図鑑・実績・稽古場の記録を消す（保存の枠とは別。確かめてから）
  $('rec-clear').onclick = () => confirmBox($('rec-cf'), '武将図鑑の会った武将・実績・稽古場の最高を消します。', '記録を消す', () => {
    try { ['sengoku-risshin-zukan', 'sengoku-risshin-dojo', 'sengoku-risshin-dojo-detail', 'sengoku-risshin-dojo-trial'].forEach((k) => localStorage.removeItem(k)); }
    catch (e) {
      $('rec-cf').innerHTML = '';
      $('rec-clear').focus({ preventScroll: true });
      notice('記録を消しきれませんでした。保存先を使えません。閲覧画面の保存設定を確かめて、もう一度お試しください');
      return;
    }
    notice('図鑑・実績・稽古場の記録を消しました。画面を読み直すと空から始まります');
    recordsScreen(onBack, current);
  }, { sub: '保存の枠の戦の記録は残ります。消した図鑑と実績は戻せません。' });
  const rz = $('rec-zk'); if (rz) rz.onclick = () => openZukan('busho');
  const ra = $('rec-ach'); if (ra) ra.onclick = () => openZukan('ach');
  $('rec-back').focus({ preventScroll: true });
}

// ---------------- 稽古場の結果 ----------------
// trial：出世の道から先の身分を試したとき（記録は残さない）
export function dojoResult(kills, wave, time, onAgain, onTitle, trial = null, onLadder = null, backLabel = 'タイトルへ') {
  let best = 0;
  try { best = +(localStorage.getItem('sengoku-risshin-dojo') || 0); } catch (e) { /* noop */ }
  let isBest = false, saveFailed = false;
  if (trial == null && kills > best) {
    try {
      localStorage.setItem('sengoku-risshin-dojo', String(kills));
      localStorage.setItem('sengoku-risshin-dojo-detail', JSON.stringify({ kills, wave, time: Math.round(time), date: Date.now() }));
      isBest = true;
    } catch (e) { saveFailed = true; }
  }
  // 出世の道の試しは、保存できた時だけ段ごとの最高更新を知らせる。
  let trialBest = 0, trialNew = false;
  if (trial != null) {
    try {
      const T = JSON.parse(localStorage.getItem('sengoku-risshin-dojo-trial') || '{}');
      trialBest = T[trial] || 0;
      if (kills > trialBest) {
        T[trial] = kills;
        localStorage.setItem('sengoku-risshin-dojo-trial', JSON.stringify(T));
        trialNew = true;
      }
    } catch (e) { saveFailed = true; }
  }
  show(`<div class="story"><div>
    <div class="year">稽古場　${trial != null ? `${esc(LADDER[trial].name)}の姿で試し（本編の戦功・身分は変わらない）` : '腕試し'}</div>
    <h2>討ち取り ${kills}人</h2>
    <p>第${wave}陣まで耐えた。　${Math.floor(time / 60)}分${String(Math.floor(time % 60)).padStart(2, '0')}秒${trial != null ? (trialNew ? `<br><b style="color:var(--kin)">${esc(LADDER[trial].name)}の段の最高を更新した</b>` : `<br>${esc(LADDER[trial].name)}の段の最高 ${trialBest} 人`) : isBest ? '<br><b style="color:var(--kin)">これまでの最高を更新した</b>' : `<br>これまでの最高 ${best} 人`}</p>
    ${saveFailed ? '<p role="status">稽古の成績は上に表示しました。最高の記録を保存しきれませんでした。閲覧画面の保存設定を確かめてください。</p>' : ''}
    <div class="row" style="justify-content:center"><button class="btn" id="dj-title">${backLabel}</button>${onLadder ? '<button class="btn" id="dj-ladder">出世の道へ</button>' : ''}<button class="btn primary" id="dj-again">もう一度稽古する</button></div>
  </div></div>`, false, (e) => { if (e.key === 'Enter') onAgain(); else if (e.key === 'Escape') { e.preventDefault(); onTitle(); } });
  $('dj-again').onclick = onAgain;
  $('dj-title').onclick = onTitle;
  topBack(onTitle, backLabel);
  if (onLadder) $('dj-ladder').onclick = onLadder;
  $('dj-again').focus({ preventScroll: true });
}

// ---------------- 出世の道 ----------------
// 雑兵から大名までの六段（kaito 11/6 BW）を、登っていく階段で見せる。段を選ぶと、その身分の姿（足軽大将からは馬上）と、できることが分かる
const KANSUJI = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
export function ladderScreen(G, onBack, onTry) {
  const cur = ladderStep({ ...G, trialStep: null });
  // 手柄の点を持つ保存は六段とも点で上がる（merit.js）。点を持たない保存は戦功で侍大将（四段目）まで
  const tg = G.tegara != null, have = tg ? tegaraSeed(G) : G.merit, word = tg ? '手柄' : '戦功';
  const PLAYABLE = tg ? LADDER.length - 1 : 3;
  let sel = Math.min(LADDER.length - 1, cur + (cur < PLAYABLE ? 1 : 0));
  let pv = null;
  const need = (i) => {
    if (tg) return TEGARA_LADDER[i] ? TEGARA_LADDER[i].pt : null;
    const r = LADDER[i].ranks[0];
    return r == null ? null : RANKS[r].min;
  };
  const stepState = (i) => (i < cur ? 'done' : i === cur ? 'now' : i === cur + 1 ? 'next' : 'far');
  const render = () => {
    const L = LADDER[sel];
    const st = stepState(sel);
    const n = need(sel);
    const cond = st === 'done' ? '到達済み' : st === 'now' ? 'いまの身分' : sel > PLAYABLE ? 'この先は姿だけ（稽古場で見られる）' : (() => {
      const r = LADDER[sel].ranks[0];
      const bi = tg ? -1 : RANK_CEIL.findIndex((c) => c >= r);   // 手柄の位は戦ごとの上限に縛られない
      const ceilNote = bi > 0 && BATTLES[bi] ? `「${BATTLES[bi].name.replace(/の戦い$/, '')}」の後から（戦ごとに上がれる身分に限りがある）` : '';
      // 戦功はもう足りているのに、戦ごとの上限で上がれない時は、先に「足りている」事と、いつ上がれるかを言う（「あと0」で止まらないように）
      if (n != null && have >= n && ceilNote) return `${word}の条件は満たした。任務と上官の評価も必要。上がれるのは${ceilNote}`;
      return `${word}の目安 ${n}（いま ${have}・あと ${Math.max(0, n - have)}）。任務と上官の評価も必要${ceilNote ? `。ただし上がれるのは${ceilNote}` : ''}`;
    })();
    // 537：届くまでの道のりを帯でも見せる
    const base0 = tg ? (TEGARA_LADDER[cur] || TEGARA_LADDER[0]).pt : RANKS[G.rank].min;
    const bar = (st === 'next' || st === 'far') && sel <= PLAYABLE && n != null ? `<div class="ld-bar" role="progressbar" aria-valuemin="${base0}" aria-valuemax="${Math.max(base0 + 1, n)}" aria-valuenow="${Math.max(base0, Math.min(n, have))}" aria-valuetext="${word} ${have}、目標 ${n}" aria-label="${esc(LN(L.name))}までの${word}"><i style="width:${Math.min(100, Math.max(0, (have - base0) / Math.max(1, n - base0)) * 100)}%"></i></div><p class="note" style="margin-top:4px">戦功の上限は戦ごとに違う。戦の中の戦功札で確かめられる。任務を果たし、組を死なせず、下知を守るほど多く入る。</p>` : '';
    $('ld-detail').innerHTML = `
      <div class="ld-name"><small>${KANSUJI[sel]}の段</small>${esc(LN(L.name))}</div>
      <div class="ld-cmd">率いる兵　<b>${esc(L.cmd)}</b></div>
      <div class="ld-cond st-${st}">${esc(cond)}</div>${bar}
      <div class="ld-cols">
        <div><h5>できること</h5>${L.can.map((c) => `<p>${esc(c)}</p>`).join('')}</div>
        <div><h5>姿</h5>${L.gear.map((c) => `<p>${esc(c)}</p>`).join('')}</div>
      </div>
      <div class="row"><button class="btn" id="ld-back">戻る</button><button class="btn primary" id="ld-try">${sel >= 2 ? '馬上の姿で' : 'この姿で'}稽古場へ</button></div>
      <p class="note">本編の戦功・身分は変わりません。稽古場では、この段の最高の討ち取り数を残します。${isTouch ? '段を押して選び、下の釦で出陣します。' : '左右の矢印釦で段を選び、下の釦で出陣します。'}</p>`;
    document.querySelectorAll('.ld-step').forEach((el) => { el.classList.toggle('sel', +el.dataset.i === sel); el.setAttribute('aria-pressed', +el.dataset.i === sel); });
    $('ld-try').onclick = () => { dispose(); onTry(sel); };
    $('ld-back').onclick = () => { dispose(); onBack(); };
    if (pv) pv.setStep(G, sel);
  };
  const dispose = () => { if (pv) { pv.dispose(); pv = null; } };
  show(`<style>
    .ladder .ld-bar { height: 8px; background: var(--sumi-3); max-width: 360px; margin: 8px 0 0; position: relative; }
    .ladder .ld-bar i { position: absolute; inset: 0; right: auto; background: var(--kin); }
    .ladder .ld-step .ld-left { color: var(--kin); }
    .ladder .ld-step { position: relative; }
    .ladder .ld-step .ld-lock { position: absolute; top: 6px; right: 6px; width: 18px; height: 18px; color: var(--kin); opacity: .85; }
    .ladder .ld-step.st-far { filter: saturate(.55); }
  </style><div class="wrap ladder">
    <div class="eyebrow">出世の道</div>
    <h2 class="ld-title">雑兵から、大名へ</h2>
    <p class="note">いまの身分：<b style="color:var(--kin)">${esc(rankLabel({ ...G, trialStep: null }))}</b>（${word} ${have}）。</p>
    <div class="ld-stair" role="group" aria-label="六の段">${LADDER.map((L, i) => `<button type="button" aria-label="${KANSUJI[i]}の段 ${esc(LN(L.name))}（${esc(L.cmd)}）・${{ done:'到達済み', now:'いまの身分', next:'次の身分', far:'この先の身分' }[stepState(i)]}" class="ld-step st-${stepState(i)} ${i > PLAYABLE ? 'beyond' : ''}" data-i="${i}" style="--i:${i}">
        <span class="k">${KANSUJI[i]}</span>${i > cur ? '<svg class="ld-lock" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>' : ''}<b>${esc(LN(L.name))}</b><small>${esc(L.cmd)}</small>${stepState(i) === 'now' ? '<em>いま</em>' : stepState(i) === 'next' ? '<em class="nx">次</em>' : ''}${stepState(i) === 'next' && i <= PLAYABLE && need(i) != null ? `<small class="ld-left">${have >= need(i) ? `${word}の条件は達成` : `${word} あと ${need(i) - have}`}</small>` : ''}
      </button>`).join('')}<div class="ld-line" aria-hidden="true"><i style="width:${(cur / (LADDER.length - 1)) * 100}%"></i></div></div>
    <div class="ld-body"><div class="ld-look"><canvas class="preview3d" id="ld-pv"></canvas></div><div id="ld-detail"></div></div>
  </div>`, false, (e) => {
    const stepFocus = () => { if (document.activeElement && document.activeElement.classList.contains('ld-step')) document.querySelector(`.ld-step[data-i="${sel}"]`)?.focus({ preventScroll: true }); };
    if (e.key === 'ArrowRight') { sel = Math.min(LADDER.length - 1, sel + 1); sfx('ui'); render(); stepFocus(); }
    else if (e.key === 'ArrowLeft') { sel = Math.max(0, sel - 1); sfx('ui'); render(); stepFocus(); }
    else if (e.key === 'Enter') { e.preventDefault(); dispose(); onTry(sel); }
    else if (e.key === 'Escape') { dispose(); onBack(); }
  });
  document.querySelectorAll('.ld-step').forEach((el) => { el.onclick = () => { sel = +el.dataset.i; sfx('ui'); render(); }; });
  topBack(() => { dispose(); onBack(); });
  pv = new Preview($('ld-pv'));
  pv.spin = 0.006;
  render();
}

// ---------------- 後日譚とエンディング ----------------
export function epilogueScreen(G, onDone) {
  const vetL = (G.roster || []).filter((r) => r.alive && r.battles >= 2).sort((a, b) => (b.battles - a.battles) || ((b.kills || 0) - (a.kills || 0)));
  const vets = vetL.length;
  // 539：自分の組の者の名を一人添える（いちばん長く付き従った者。弥七がいれば弥七）
  const y = vetL.find((r) => r.special === 'yashichi') || vetL[0];
  const vetName = y ? `中でも${y.name}は${KANSUJI[y.battles - 1] || y.battles}つの戦を共にし、${y.kills ? `${y.kills}人を討った。` : '一度も列を離れなかった。'}` : '';
  const lastB = BATTLES[BATTLES.length - 1] || {};
  const lines = scenarioKey() === 'oda' ? [
    lastB.id === 'honnoji' ? '天正十年六月二日、本能寺と二条御所は焼け落ち、信長と信忠は帰らなかった。' : lastB.id === 'shitaragahara' ? '天正三年五月、設楽原の柵の前で武田の騎馬は崩れ、宿将の多くが帰らなかった。' : `${lastB.name || '戦'}が終わった。`,
    lastB.id === 'honnoji' ? `燃える京を抜けた${G.name}は、知らせを使者に託し、${rankLabel(G)}として、ただ一つ残った合印の旗を背に、西の羽柴の陣へ向かった。` : `桶狭間の雨の中で槍を握った${G.name}は、${rankLabel(G)}として岐阜へ戻った。背には、自らの合印の旗が揺れていた。`,
    vets ? `組には、長く共に戦った古参が${vets}人、変わらず付き従っていた。${vetName}` : '組の顔ぶれは変わっても、合印の旗は変わらなかった。',
    (G.tomo || []).length ? `供の${G.tomo.map((t) => t.name).join('・')}も、主の後ろを離れなかった。` : '褒美の銭は、いつも組の者の酒と飯に消えた。',
    lastB.id === 'honnoji' ? '十一日後、中国から引き返した羽柴秀吉が、山崎で明智光秀を破る。' : '織田家の戦は、まだ続いていく。',
  ] : epilogueLines(scenarioKey(), G, rankLabel(G), vets ? `組には、長く共に戦った古参が${vets}人、変わらず付き従っていた。${vetName}` : '組の顔ぶれは変わっても、合印の旗は変わらなかった。', (G.tomo || []).length ? `供の${G.tomo.map((t) => t.name).join('・')}も、主の後ろを離れなかった。` : '褒美の銭は、いつも組の者の酒と飯に消えた。') || (scenarioKey() === 'nagashino' ? [
    '天正三年八月、諏訪原城は落ち、牧野城と名を改められた。',
    `${G.name}は${rankLabel(G)}として、その城の門をくぐった。背には、自らの合印の旗が揺れていた。`,
    vets ? `組には、長篠の籠城からの古参が${vets}人、変わらず付き従っていた。${vetName}` : '組の顔ぶれは変わっても、合印の旗は変わらなかった。',
    '長篠で宿将の多くを失った武田家は、ゆっくりと傾いていく。徳川家康は、奥三河と遠江を一つずつ取り戻していった。',
    (G.rel.okubo || {}).like >= 60 ? '大久保忠世は、「あの足軽上がりは、いずれ一軍を率いる」と周りに言ってはばからなかった。' : '鳥居強右衛門の名は、三河の者たちの間で長く語り継がれた。',
  ] : [
    `永禄十年、織田信長は稲葉山城を落とし、城下を岐阜と改めた。`,
    `${G.name}は${rankLabel(G)}として、その軍勢の中にいた。背には、自らの合印の旗が揺れていた。`,
    vets ? `組には、桶狭間の頃からの古参が${vets}人、変わらず付き従っていた。${vetName}` : '組の顔ぶれは変わっても、合印の旗は変わらなかった。',
    G.rel.tokichiro.like >= 60 ? '墨俣で出会った木下藤吉郎は、やがて羽柴秀吉と名を改め、天下へと駆け上がっていく。その傍らで――。' : '墨俣で出会った木下藤吉郎は、やがて羽柴秀吉と名を改めていく。',
  ]);   // 12/12 F11：編ごとの後日譚（epilogue_k1212.js）。無い編は今まで通り
  const st = show(`<div class="story has-ill ${RM() ? 'fast' : ''}"><div style="max-width:640px">
    ${illustHtml(`epilogue:${scenarioKey()}:${esc(G.aijirushi || '')}`, 'epi', '結びの一枚：戦の終わった秋、実った田と、合印の旗の立つ城')}
    <div class="year">後日譚</div>
    ${lines.flatMap((t) => t.match(/[^。]+。?|。/g) || [t]).map((t, i) => `<p style="animation-delay:${0.3 + i * 0.6}s">${esc(t)}</p>`).join('')}
    ${RM() ? '<style>.credits { height: auto !important; mask-image: none !important; -webkit-mask-image: none !important; } .credits .roll { position: static !important; animation: none !important; }</style>' : '<style>.credits.stop { height:auto !important; max-height:240px; overflow-y:auto; touch-action:pan-y; mask-image:none; -webkit-mask-image:none; } .credits.stop .roll { position:static !important; animation:none !important; transform:none !important; } .credits .roll b { display:block; margin-top:16px; }</style><button class="btn small" id="ep-stop" aria-pressed="false" style="margin-top:8px">字幕を止める</button>'}
    ${/[?&]f75hit=1(&|$)/.test(location.search) ? '<style>.credits .roll a { padding: 13px 15px; margin: 0 -15px; }</style>' : ''}
    <div class="credits"><div class="roll">
      <b>戦国立身　${VERSION}</b>企画：かいと
      <b>作り</b>くろーど（画面・使いやすさ・設計・制作）
      <b>道具</b>すりー・じぇいえす／うぇぶの音／ぐーぐるの書体（しっぽり明朝・禅角ごしっく）
      <b>甲冑の立体素材</b><a href="https://sketchfab.com/3d-models/armadura-samurai-do-maru-bmvb-b35366f45556412d98b70276e03853af">胴丸の甲冑</a>　作者：<a href="https://sketchfab.com/giravolt">じらぼると</a>（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">作者を示す利用許可・第4版</a>。形を減らし色を一部変更）
      <b>顔の立体素材</b><a href="https://github.com/mrdoob/three.js/tree/r160/examples/models/gltf/LeePerrySmith">りー・ぺりー・すみす／いんふぃにっと・りありてぃーず</a>（<a href="https://creativecommons.org/licenses/by/3.0/deed.ja">作者を示す利用許可・第3版</a>）
      <b>兜の立体素材</b><a href="https://sketchfab.com/3d-models/samurai-helmet-ed68431d6da048b5ba472c1de987e08f">武士の兜</a>　作者：<a href="https://sketchfab.com/wattinstitution">わっと館</a>（すこっとらんどの博物館の兜。<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">作者を示す利用許可・第4版</a>。形を減らし前立を除き色を変更）
      <b>威の糸の素材</b><a href="https://sketchfab.com/3d-models/samurai-armor-scan-2144079e664740b19997c83d07c3c0f8">大鎧の立体</a>　作者：<a href="https://sketchfab.com/adrianocanotto">あどりあーの・ばれんてぃーに</a>（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">作者を示す利用許可・第4版</a>。絵の一部を切り出し色を変更）。毛引と素懸の威の写真：めとろぽりたん美術館・くりーぶらんど美術館（権利を放棄した公開の写真）
      <b>面頬の立体素材</b><a href="https://sketchfab.com/3d-models/menpo-samurai-mask-5c96f417588146c3a101a6375bb30d51">武士の面頬</a>　作者：<a href="https://sketchfab.com/denis_cliofas">でにす・くりおふぁす</a>（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">作者を示す利用許可・第4版</a>。色を一部変更）
      <b>飾りの具足の立体素材</b><a href="https://sketchfab.com/3d-models/yoroi-c84d40493afa4dc8b9bf4ab10bab0a4c">鎧</a>　作者：<a href="https://sketchfab.com/kokutochi-sankokan">國學院大學栃木学園参考館</a>（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">作者を示す利用許可・第4版</a>。形を減らし床を除く）
      <b>人の骨と動き</b>すりー・じぇいえすの兵士の見本（みくさも）
      <b>録った人の動き</b><a href="http://mocap.cs.cmu.edu/">かーねぎー・めろん大学の動きの記録</a>／<a href="https://accad.osu.edu/research/motion-lab/mocap-system-and-data">おはいお州立大学えーきゃっどの開かれた動きの記録</a>（<a href="https://creativecommons.org/licenses/by/3.0/deed.ja">作者を示す利用許可・第3版</a>。骨へ付け替えて変更）
      <b>馬の立体素材</b><a href="https://sketchfab.com/3d-models/horse-a6f860e43e364619bccb174a1ac7d0c9">馬</a>　作者：<a href="https://sketchfab.com/henrysteve973">へんりーすてぃーぶ973</a>（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">作者を示す利用許可・第4版</a>。形と色を一部変更）
      <b>武器の立体素材</b><a href="https://sketchfab.com/3d-models/tanegasima-c0242870eaa245bbbaa12b9926673b72">種子島</a>　作者：<a href="https://sketchfab.com/stalkerlis180">すとーかーりす180</a>。<a href="https://sketchfab.com/3d-models/yari-b5a4864a97fa40799314a45bb54d1ece">槍</a>　作者：<a href="https://sketchfab.com/sublimehurdle_1542">さぶらいむはーどる1542</a>。<a href="https://sketchfab.com/3d-models/katana-japanese-sword-21110de810f84a4999dc3b3275c3ad41">日本刀</a>　作者：<a href="https://sketchfab.com/bermudavid">べるむ</a>（どれも<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">作者を示す利用許可・第4版</a>。形を減らし寸法と色を変更）
      <b>戦の声</b>VOICEVOX:玄野武宏／VOICEVOX:剣崎雌雄／VOICEVOX:雀松朱司／VOICEVOX:麒ヶ島宗麟
      <b>鬨の声とうめきの録音</b>ふりーさうんどのふろりあん・らいひぇると、くれいぐ・すみす、くぼだっぷ、あんふぁ、けんつぱぶりっくどめいん（いずれも権利を放棄した素材）
      <b>曲</b><a href="https://peritune.com/kengeki/">剣戟</a>・<a href="https://peritune.com/blog/2021/09/16/epicbattle_j/">えぴっくばとる じぇい</a>・<a href="https://peritune.com/blog/2020/08/13/amenoshita3/">あめのした 3</a>　作曲：<a href="https://peritune.com/">ぺりちゅーん</a>（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja">表示 4.0</a>・音の大きさと形式を変えて使用）。<a href="https://bgmer.net/music/223/">漢太鼓</a>　作曲：<a href="https://bgmer.net">びーじーえまー</a>。<a href="https://geko-musicroom.com/uchiiri-2/">打ち入り</a>　音楽：<a href="https://geko-musicroom.com">ゲコの音楽室</a>。<a href="https://matatavi-rcd.com/rock/sekigahara.html">関ケ原</a>　作曲：<a href="https://matatavi-rcd.com">マタタヴィレコード</a>。ほかは自作
      <b>史実の拠り所</b>『信長公記』ほか
      <b>遊んでくれた人</b>${esc(G.name)}
      <b>　</b>ここまで遊んでくださり、ありがとうございました。
    </div></div>
    <button class="btn primary" id="ep-next">最終評価へ</button>
    ${RM() ? '' : '<div class="st-skip">画面を押すと、残りの文をすぐ出します</div>'}
  </div></div>`, false, (e) => { if (e.key === 'Enter') onDone(); });
  const box = st.querySelector('.story');
  box.addEventListener('click', (e) => { if (!e.target.closest('button')) box.classList.add('fast'); });
  mountIllust(st);
  $('ep-next').onclick = onDone;
  topBack(onDone, '閉じる');
  // 974：流れる字幕はいつでも止められる。動きを減らす時は流さず全文を並べる
  const eps = $('ep-stop');
  if (eps) eps.onclick = () => { const c = st.querySelector('.credits'); const on = !c.classList.contains('stop'); c.classList.toggle('stop', on); eps.setAttribute('aria-pressed', on); eps.textContent = on ? '字幕を流す' : '字幕を止める'; };
  $('ep-next').focus({ preventScroll: true });
  sfx('koto', 0.8);
}

// 人間関係：信頼・好感・尊敬・警戒（警戒だけは高いほど悪い）
const REL_COLOR = { trust: 'var(--kin)', like: '#c86a54', respect: '#8fb0e0', wary: 'var(--washi-faint)' };
// 仲の段（795）：知り合い・信を得る・頼られる
function relStage(R) {
  const v = ((R.trust || 0) + (R.like || 0) + (R.respect || 0)) / 3 - (R.wary || 0) / 3;
  return v >= 60 ? [3, '頼られる'] : v >= 38 ? [2, '信を得る'] : [1, '知り合い'];
}
function relWord(R) {
  if (R.wary >= 50) return '目を付けられている';
  if (R.respect >= 60 && R.trust >= 55) return '一目置かれている';
  if (R.respect >= 55) return '腕を認められている';
  if (R.like >= 65) return '可愛がられている';
  if (R.trust < 40) return 'まだ信を置かれていない';
  return '';
}
const REL_CSS = `<style>
  .rel4 { display: grid; grid-template-columns: 64px repeat(4, 1fr); gap: 4px 10px; align-items: center; margin: 4px 0; font-size: max(12px, calc(12px * var(--text-scale, 1))); color: var(--washi-dim); }
  .rel4 > b { font-weight: 500; color: var(--washi); font-size: max(12px, calc(13px * var(--text-scale, 1))); }
  .rel4 .m { display: grid; grid-template-columns: 2.4em 1fr 22px; gap: 5px; align-items: center; }
  .rel4 .m i { display: block; height: 5px; background: var(--sumi-3); position: relative; }
  .rel4 .m i b { position: absolute; inset: 0; right: auto; }
  .rel4 .m span { font-variant-numeric: tabular-nums; text-align: right; }
  .rel4 .m.wary.hi span, .rel4 .m.wary.hi small { color: var(--iro-shu-2,#e38a74); }
  .rel4 small { font-size: max(12px, calc(12px * var(--text-scale, 1))); }
  @media (max-width: 900px) { .rel4 { grid-template-columns: 1fr 1fr; } .rel4 > b { grid-column: 1 / -1; margin-top: 6px; } }
</style>`;
function relHtml(G) {
  const who = town_().REL;
  return `${REL_CSS}<div style="margin-top:18px"><div class="eyebrow" style="margin-bottom:6px">人間関係</div>
    <p class="note" style="margin:0 0 6px">尊敬は戦の働きで上がる。警戒は下知破り・言い訳・大口で上がる（警戒だけは低いほどよい）。</p>
    ${who.map(([k, n]) => {
    const R = relOf(G, k);
    const w = relWord(R);
    return `<div class="rel4"><b>${n}${w ? `<small style="display:block;color:var(--washi-faint);font-weight:400">${w}</small>` : ''}</b>${REL_KEYS.map(([rk, rn]) => `<div class="m ${rk} ${rk === 'wary' && R[rk] >= 40 ? 'hi' : ''}"><small>${rn}</small><i><b style="width:${num0(R[rk])}%;background:${REL_COLOR[rk]}"></b></i><span>${num0(R[rk])}</span></div>`).join('')}</div>`;
  }).join('')}</div>`;
}

// ---------------- 最終評価 ----------------
const QUESTIONS = [
  '戦場の一兵士になった感覚があった',
  '合戦後の戦功評価が嬉しかった',
  '昇進が嬉しかった',
  '初めて部下を持った瞬間が面白かった',
  '部隊への指揮が分かりやすかった',
  '次の戦を遊びたくなった',
];

// 戦いぶりの型と、藤吉郎の言葉
function finalWords(G) {
  const L = G.life || {};
  const type = L.parries >= 15 ? ['受けの達人', '敵の攻めを受け流し、隙を突く戦い方'] : (G.titles || []).includes('flank2') ? ['横槍の将', '敵の横腹を見抜き、組ごと突き崩す戦い方']
    : (G.titles || []).includes('allAlive') ? ['兵を惜しむ将', '部下を死なせず、確かに勝つ戦い方'] : L.kills >= 45 ? ['一騎当千', '自ら槍を振るって道を拓く戦い方'] : ['実直な組頭', '下知を守り、務めを果たす戦い方'];
  if (scenarioKey() === 'nagashino') {
    const ok = G.rel.okubo || { like: 50 };
    const okLine = ok.like >= 60 ? '「柵の内で槍を立てておった小僧が、ここまで来たか」' : ok.like >= 45 ? '「次も、しかと務めよ」' : '「……下知は守れ。それだけじゃ」';
    return `<div class="histnote"><b>戦いぶり：${type[0]}</b><br>${type[1]}。</div><div class="histnote" style="border-color:var(--washi-faint)"><b>大久保忠世</b>${okLine}</div>`;
  }
  const tk = G.rel.tokichiro;
  const tkLine = tk.like >= 60 ? '「お主とはいずれ、もっと大きな戦をしたいものじゃ」' : tk.like >= 45 ? '「また墨俣のような働きを頼みますぞ」' : '「……まあ、よろしゅうに」';
  return `<div class="histnote"><b>戦いぶり：${type[0]}</b><br>${type[1]}。</div><div class="histnote" style="border-color:var(--washi-faint)"><b>木下藤吉郎</b>${tkLine}</div>`;
}

// 下の戦の名は、重ならない物だけ出す（戦が多い編は名が塗り潰れた）。全部の名は aria-label にある。?k1912g=0 で前
function chartNames(list, x, W) {
  const all = list.map((b, i) => [i, b.name.replace(/の戦い|の決戦/, '')]);
  if (/[?&]k1912g=0(&|$)/.test(location.search)) return all;
  let right = 0;
  return all.filter(([i, t]) => { const h = t.length * 6; if (x(i) - h < right + 8 || x(i) + h > W) return false; right = x(i) + h; return true; });
}
// 戦ごとの戦功を折れ線で（上限の目盛りは、その筋書きの戦の上限から決める）
function finalChart(G) {
  const vals = BATTLES.map((b, i) => (G.history[i] ? G.history[i].total : null));
  const W = 570, H = 170, padL = 48, padR = 56, padT = 26, padB = 30;
  const max = Math.ceil(Math.max(100, ...BATTLES.map((b) => b.cap || 0), ...vals.filter((v) => v != null)) / 50) * 50;
  const x = (i) => padL + i * ((W - padL - padR) / Math.max(1, BATTLES.length - 1)), y = (v) => H - padB - (v / max) * (H - padT - padB);
  const pts = vals.map((v, i) => (v === null ? null : [x(i), y(v)])).filter(Boolean);
  const ticks = [0, max / 2, max].map((v) => Math.round(v));
  return `<div style="overflow-x:auto"><svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block;margin:10px 0" role="img" aria-label="戦ごとの戦功：${BATTLES.map((b, i) => `${esc(b.name)} ${vals[i] ?? 'なし'}`).join('、')}">
    ${ticks.map((v) => `<line x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(236,228,210,.12)"/><text x="4" y="${y(v) + 4}" fill="var(--iro-washi-3,#b0a894)" font-size="12">${v}</text>`).join('')}
    ${BATTLES.map((b, i) => (b.cap ? `<line x1="${x(i) - 14}" x2="${x(i) + 14}" y1="${y(b.cap)}" y2="${y(b.cap)}" stroke="rgba(194,162,90,.85)" stroke-width="1.5" stroke-dasharray="3 2"/>` : '')).join('')}
    <polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="var(--iro-kin,#c2a25a)" stroke-width="2"/>
    ${vals.map((v, i) => (v === null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="var(--iro-kin,#c2a25a)"/><text x="${x(i)}" y="${y(v) + 18}" fill="var(--iro-washi,#ece4d2)" font-size="12" text-anchor="middle">${v}${(G.grades || [])[i] ? `・${esc(G.grades[i])}` : ''}</text>`)).join('')}
    ${chartNames(BATTLES, x, W).map(([i, t]) => `<text x="${x(i)}" y="${H - 8}" fill="var(--iro-washi-3,#b9b09c)" font-size="12" text-anchor="middle">${esc(t)}</text>`).join('')}
    <text x="${W - padR - 60}" y="${padT - 10}" fill="var(--iro-washi-3,#b0a894)" font-size="12">点線＝上限</text>
  </svg></div>`;
}
// 最終評価の結びの一文（筋書きごと）
function finalLead(G) {
  const n = kumiNin(G);
  const k = scenarioKey();
  if (k === 'nagashino') return `長篠城の塀の内で槍を握っていた名もなき足軽は、わずか三月の後、自らの合印を掲げた${n}人を率いて諏訪原の門をくぐった。`;
  if (k === 'okehazama') return `桶狭間で信長の軍旗を見上げていた足軽は、六年の後、自らの合印を掲げた${n}人を率いている。`;
  if (k === 'oda') { const L = BATTLES[BATTLES.length - 1] || {}; const y0 = 1560, y1 = +((String(L.year).match(/（(\d{4})）/) || [])[1] || 1575); return `桶狭間の雨の中で信長の軍旗を見上げていた足軽は、${y1 - y0}年の後、自らの合印を掲げた${n}人を率いて${String(L.name || '').replace(/の戦い$|攻め$|の決戦$|の変$/, '')}にいた。`; }
  return `名もなき足軽は、自らの合印を掲げた${n}人を率いるまでになった。`;
}

// 大きい所持金は万で区切って出す（表示だけ。保存の値は変えない）
function zeniBig(kan) {
  const k = Math.floor(Math.abs(kan || 0));
  if (k < 10000) return zeni(kan);
  const man = Math.floor(k / 10000), r = k % 10000;
  return (kan < 0 ? '−' : '') + man + '万' + (r ? r + '貫' : '');
}
export function finalScreen(G, onRestart, onJapan, onNext = null) {
  // onNext：織田家編の終わりから豊臣編（山崎）へ続ける（11/10 戦間の流し）。ある時はそれを一番目立たせる
  const rows = BATTLES.map((b, i) => {
    const h = G.history[i];
    const best = (G.best || [])[i];
    return `<div class="tl-row"><div class="b">${esc(b.name)}</div><div class="r">${h ? `戦後の身分：${esc(RANKS[h.rankAfter].name)}${h.promoted ? '（昇進）' : ''}` : '—'}${best && h && best > h.total ? `　・　最高 ${best}` : ''}</div><div class="m">${h ? h.total : '—'}</div></div>`;
  }).join('');
  const eq = ['weapon', 'hat', 'body', 'arm', 'thigh', 'shin'].map((k) => G.equip[k]).filter(Boolean).map((id) => ITEMS[id].name);
  if (G.owned.includes('katana')) eq.push('打刀');
  const hasHistory = (G.history || []).some((h) => h);
  const japanLabel = onJapan ? (scenarioKey() === 'oda' ? 'この先を遊ぶ（天下の地図へ）' : '日本地図へ（天下取りの続き）') : null;
  const nextBtns = `<div class="row">${onNext ? `<button class="btn primary" data-fin-next>${esc(onNext.label)}</button>` : ''}${japanLabel ? `<button class="btn${onNext ? '' : ' primary'}" data-fin-japan>${japanLabel}</button>` : ''}<button class="btn" data-fin-restart>最初から遊ぶ</button></div>`;
  const followers = (G.roster || []).filter((r) => r.alive && (r.battles > 0 || r.kills > 0));
  show(`<div class="wrap">
    <div class="eyebrow">${scenarioKey() === 'oda' ? '織田家編　これまでの道' : 'これまでの道'}</div>
    <h2 style="font-family:var(--display);font-size:max(12px, calc(clamp(32px,6vw,52px) * var(--text-scale, 1)));letter-spacing:.1em;margin:8px 0 6px">${esc(G.name)}、${esc(rankLabel(G))}となる</h2>
    <p class="lead">${esc(finalLead(G))}</p>
    ${nextBtns}
    ${scenarioKey() === 'oda' ? (hasHistory ? `<div class="eyebrow" style="margin-top:16px">歩んだ戦の道のり</div><div style="max-width:420px">${odaTown().map({ ...G, battle: BATTLES.length })}</div>` : '') : ''}
    ${hasHistory ? finalChart(G) : '<p class="note">まだ戦の記録がない。</p>'}
    <div class="timeline">${rows}<div class="tl-row"><div class="b">累計</div><div class="r">上官の評価 ${G.superior}　・　所持金 ${zeniBig(G.kan)}</div><div class="m">${G.merit}</div></div></div>
    <p class="note">身につけた物：${esc(eq.join('・'))}</p>
    <div class="eyebrow" style="margin-top:22px">称号（${titlesFor(scenarioKey()).filter(([id]) => G.titles.includes(id)).length}/${titlesFor(scenarioKey()).length}）</div>
    <div class="titles">${titlesFor(scenarioKey()).map(([id, t]) => `<div class="${G.titles.includes(id) ? 'got' : ''}"><b>${esc(t.name)}</b><small>${esc(t.note)}</small></div>`).join('')}</div>
    ${followers.length ? `<p class="note">最後まで付き従った者：${esc(followers.map((r) => `${r.name}（${r.battles}戦・${r.kills}人）`).join('、'))}</p>` : ''}
    ${finalWords(G)}
    <div class="histnote"><b>この先の道</b><br>足軽大将の先には、侍大将として数百人を率い、城主として城を築き、やがて大名として国を動かす道が続く。</div>
    ${relHtml(G)}
    <div style="height:30px"></div>
    <details class="q">
      <summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:500">感想を書く</summary>
      <div class="eyebrow" style="margin:10px 0 6px">遊んだ感想（1＝そう思わない 〜 5＝とてもそう思う）</div>
      ${QUESTIONS.map((q, i) => `<fieldset class="q" style="border:0;padding:0;margin:0 0 12px"><legend>${i + 1}. ${esc(q)}</legend><div class="scale">${[1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="q${i}" id="q${i}-${v}" value="${v}" ${G.feedback?.a?.[i] === v ? 'checked' : ''}>${v}</label>`).join('')}</div></fieldset>`).join('')}
      <div class="q"><label for="fb-note" style="display:block;margin-bottom:6px">気づいたこと・面白かった瞬間・分かりにくかった点</label><textarea id="fb-note">${esc(G.feedback?.note || '')}</textarea></div>
      <div class="row"><button class="btn" id="fb-copy">結果をまとめて写し取る</button></div>
      <pre class="copy" id="fb-out" hidden></pre>
    </details>
    ${nextBtns}
    <div id="rs-confirm"></div>
  </div>`);
  const collect = () => {
    const a = QUESTIONS.map((_, i) => { const r = document.querySelector(`input[name="q${i}"]:checked`); return r ? +r.value : null; });
    G.feedback = { a, note: $('fb-note').value };
    save(G);
    const lines = [`戦国立身 ${scenarioKey() === 'oda' ? '織田家編 ' : ''}結果 — ${G.name}（${rankLabel(G)}）`];
    BATTLES.forEach((b, i) => { const h = G.history[i]; lines.push(`${b.name}: 戦功 ${h ? h.total : '-'} / 戦後 ${h ? RANKS[h.rankAfter].name : '-'}`); });
    lines.push(`累計戦功 ${G.merit} / 上官評価 ${G.superior}`);
    QUESTIONS.forEach((q, i) => lines.push(`${i + 1}. ${q}: ${a[i] ?? '未回答'}`));
    if (G.feedback.note) lines.push('覚え書き: ' + G.feedback.note);
    return lines.join('\n');
  };
  document.querySelectorAll('input[type=radio], #fb-note').forEach((el) => el.addEventListener('change', collect));
  $('fb-copy').onclick = () => {
    const text = collect();
    const out = $('fb-out');
    out.hidden = false;
    out.textContent = text;
    const done = () => { notice('結果を写しました'); };
    const fail = () => { notice('自動で写せませんでした。下の結果の文を選んで写してください'); out.tabIndex = 0; out.focus({ preventScroll:true }); scrollIn(out); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(fail);
    else fail();
  };
  if (onNext) document.querySelectorAll('[data-fin-next]').forEach((el) => { el.onclick = () => { sfx('ui'); onNext.fn(); }; });
  if (onJapan) document.querySelectorAll('[data-fin-japan]').forEach((el) => { el.onclick = () => { sfx('ui'); onJapan(); }; });
  document.querySelectorAll('[data-fin-restart]').forEach((el) => {
    el.onclick = () => confirmBox($('rs-confirm'), 'この記録を消して、足軽から始め直します。', '記録を消して始め直す', onRestart);
  });
}

// K1490（kaito 12/25「操作説明のところもキーボードのイラストを入れたり、実さいに動かしているところを見せる」）：字の表の代わりに、鍵盤・指・操作器の絵と短い動き。絵の部品は開いた時だけ読む。?k1490=0 で前の字の表
const K1490 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1490') : true);
const controlsHtml = (kind, old) => (K1490 ? `<div data-k1490="${kind}" style="min-height:190px"></div>` : old());
function bindControls(root) {
  const boxes = [...root.querySelectorAll('[data-k1490]')];
  if (!boxes.length) return;
  import('./k1490_help.js').then((m) => boxes.forEach((b) => {
    const d = b.closest('details'), put = () => m.mountControls(b, b.dataset.k1490);
    if (!d || d.open) put(); else d.addEventListener('toggle', put, { once: true });   // 畳んである絵は開くまで作らない
  })).catch(() => boxes.forEach((b) => { b.innerHTML = b.dataset.k1490 === 'touch' ? touchKeysHtml() : keysHtml(b.dataset.k1490 === 'pad'); }));   // 読めない時は前の字の表
}
const MERIT_RULES = `<ul class="note" style="margin:0;padding-left:1.2em;line-height:1.9">
      <li>任務を果たすと +50。いちばん大きい。</li>
      <li>囲まれた味方を救うと +20、組で敵の横を突くと +25。</li>
      <li>組の八割が生き残ると +30。</li>
      <li>敵の足軽は一人 +2（11人目から +1、31人目からは 0）。侍は +5、武将は +30。</li>
      <li>下知に背くと −15、勝手に追い討ちすると −10。</li>
    </ul>`;
// 点は二つある：手柄（merit.js・位が上がる・ホームに出る）と戦功（その戦の出来・結果の札）。見出しで分ける
const tgr = (n, t) => `<span style="display:inline-flex;align-items:baseline;gap:8px"><b style="font-size:22px;color:var(--iro-kin-2,#f0d890)">+${n}</b>${t}</span>`;
const pointsHtml = () => (K1490 ? `<div class="eyebrow" style="margin:16px 0 8px">手柄（位が上がる点）</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px 26px;font-size:max(15px, calc(15px * var(--text-scale, 1)))">${tgr(1, '雑兵')}${tgr(3, '侍・武将')}${tgr(20, '任務か敵の大将')}</div>
    <details style="margin-top:8px"><summary class="note" style="cursor:pointer;min-height:44px;display:flex;align-items:center">戦功（その戦の出来の点）</summary>${MERIT_RULES}</details>`
  : `<div class="eyebrow" style="margin:16px 0 8px">戦功の仕組み</div>
    ${MERIT_RULES}`);

// K1513（kaito 12/25「閉じるボタンが二つあるのはおかしい」）：左上の「＜閉じる」だけを見せる。下の釦は隠して残す（H・Esc・操作器の B はこの釦を押して閉じる）。
// ぼかし（backdrop-filter）があると左上の固定の釦が一緒に流れて消えるので、この画面だけ切って下地を濃くする（style は画面と一緒に消える）?k1513=0 で前の二つ
const K1513 = () => !(globalThis.__k71off ? globalThis.__k71off('k1513') : true);
export function helpOverlay(on) {
  if (!on) { hideScreen(); return; }
  // K1916 乙（12/31）：パソコンの操作の一覧は字が小さく、任務の札と命の棒が上に残っていた。?k1916=0 で前
  const k1916 = /[?&]k1916=0(&|$)/.test(globalThis.location?.search || '') ? '' : '<style>body:has(#help-close) :is(#k1862-line,#jk-vit,#jk-map){visibility:hidden!important}</style>';
  show(`${k1916}${K1513() ? '<style>#screen.clear{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(var(--iro-sumi-0-c,10,9,7),.9)}</style>' : ''}<div class="wrap"><h1 class="eyebrow" style="font-size:inherit;font-weight:inherit;margin:0">操作説明</h1><div style="height:14px"></div>${controlsHtml(isTouch ? 'touch' : 'pc', () => (isTouch ? touchKeysHtml() : keysHtml()))}
    <div style="height:14px"></div><details><summary class="note" style="cursor:pointer;min-height:44px;display:flex;align-items:center">手持ち操作器の操作を見る</summary><div style="height:8px"></div>${controlsHtml('pad', () => keysHtml(true))}</details>
    <div style="height:22px"></div>
    <div class="eyebrow" style="margin-bottom:8px">戦い方のこつ</div>
    <p class="note">味方と肩を並べ、囲まれる前に下がる。弓・鉄砲も攻撃を一度押すと放つ。</p>
    <div class="eyebrow" style="margin:16px 0 8px">用語集</div>
    <p class="note">言葉の意味は、用語集で読めます。</p>
    <button class="btn" id="help-words">用語集を開く</button>
    ${pointsHtml()}
    <button class="btn" id="help-close"${K1513() ? ' style="display:none"' : ''}>閉じる${isTouch ? '' : '（H）'}</button></div>`, true, (e) => { if (e.key === 'Escape') $('help-close')?.click(); });
  topBack(() => $('help-close')?.click(), '閉じる');
  $('help-words').onclick = () => openGlossary();
  bindControls($('screen'));
}

// ---------------- 戦の中の設定（左の歯車の釦。kaito 11/2「戦の画面に設定のボタンが無い」） ----------------
// 戦を止めたまま、よく変える物だけを一枚に並べる。並びは kaito の頼んだ順。
const QUICK_SET = ['st-vol', 'st-vmus', 'st-vvoice', 'st-voice', 'st-vsfx', 'st-bright', 'st-shake', 'st-rm', 'st-tsize', 'st-tswap', 'st-ui'];
const QUICK_GEAR = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 20a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm0 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" fill="currentColor"/><path d="M29 6h6l1 7 5 2 6-4 4 4-4 6 2 5 7 1v6l-7 1-2 5 4 6-4 4-6-4-5 2-1 7h-6l-1-7-5-2-6 4-4-4 4-6-2-5-7-1v-6l7-1 2-5-4-6 4-4 6 4 5-2z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>';
// 一列に並べ、説明の小さな字は出さない（字を減らす）。戻る釦は上に置き、狭い携帯でも送らずに押せる。
const QUICK_CSS = `#pause .pm-quick { grid-template-columns: 1fr; gap: 10px; width: min(640px, 100%); background: rgba(var(--iro-sumi-0-c,14,12,10),.94); border: 1px solid rgba(var(--iro-kin-c,194,162,90),.6); padding: 12px 18px; text-align: left; }
#pause .pm-quick h3 { display: flex; align-items: center; gap: 8px; font-size: 22px; }
#pause .pm-quick h3 svg { width: 24px; height: 24px; color: var(--kin, var(--iro-kin,#c2a25a)); }
#pause .pm-quick .btns { grid-template-columns: repeat(2, minmax(0, 1fr)); }
#pause .pm-quick .btns .btn { min-height: 44px; margin: 0; text-align: center; }
#pause .pm-quick .settings .s-row { grid-template-columns: minmax(120px, 200px) 1fr 56px; gap: 12px; margin-bottom: 4px; text-align: left; }
#pause .pm-quick .settings .s-row label { color: var(--washi, var(--iro-washi,#ece4d2)); min-height: 44px; display: flex; align-items: center; }
#pause .pm-quick .settings .s-row label small { display: none; }
#pause .pm-quick .settings .s-row select, #pause .pm-quick .settings .s-row input[type=range] { width: 100%; min-height: 44px; }
#pause .pm-quick .settings .s-row input[type=checkbox] { justify-self: start; width: 44px; height: 44px; margin: 0; accent-color: var(--kin, var(--iro-kin,#c2a25a)); }`;
// K1336（kaito 12/20「設定とかカスタマイズとかいらない」）：戦の中も音の入/切の釦一つだけ（値は既定のまま・画質は高だけ）
function k1336Sound(box) {
  const g = window.__game;
  box.innerHTML = '<button class="btn" id="pm-snd" type="button" style="min-height:44px;min-width:220px;margin-top:8px"></button>';
  const b = box.querySelector('#pm-snd');
  const lab = () => { const on = g.soundOn(); b.textContent = on ? '音：入（押すと消す）' : '音：切（押すと鳴らす）'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
  lab(); b.onclick = () => { g.toggleSound(); lab(); if (g.soundOn()) sfx('ui'); };
  return b;
}
// 戦を抜ける確かめの一言：途中の保存がある時は「消える」と言わない（次の出陣で「途中から続ける」が出る）
const leaveSub = (b) => { const cp = !!(b && checkpointFor(b.G, b.def?.key || b.def?.id || String(b.index))); return leaveText(window.__game, cp, cp ? 'また出陣すると、途中から続けられます。城下までの記録は残ります。' : 'この戦の進み具合は消えます。城下までの記録は残ります。'); };
// K1891 丙14（aimi 12/30）：止めた札の［設定］から開く時は、音と字の大きさの四行だけ（kaito 12/20 の「設定はいらない」に合わせ、画質も細かな物も出さない）。既定は切（kaito 12/20「設定とかいらない」・長 12/31）。?k1891=1 で出る（入口ごと無くなる）
const K1891 = /[?&]k1891=1(&|$)/.test(globalThis.location?.search || ''), K1891_SET = ['st-vol', 'st-vmus', 'st-vsfx', 'st-ui'];
function battleSettings(el, o) {
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'pm-h'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<style>${QUICK_CSS}</style><div class="pmenu pm-quick"><h3 id="pm-h">${QUICK_GEAR}設定</h3>
    <div class="btns"><button class="btn primary" id="pm-resume">戦に戻る</button><button class="btn" id="pm-title">${o.town || o.home ? 'ホームへ戻る' : 'タイトルへ戻る'}</button></div>
    <div id="pm-confirm"></div><div id="pm-set"></div></div>`;
  const box = el.querySelector('#pm-set');
  if (!K1891 && window.__game?.k1336?.()) k1336Sound(box);   // K1336：音の入/切の一つだけ
  else {
  box.innerHTML = settingsHtml();
  const st = box.querySelector('.settings');
  st.classList.add('show-adv');
  st.querySelectorAll('.st-tabs, .st-tools, .keybind, .kb-lbl, #st-rehint, #st-reset').forEach((x) => { x.hidden = true; x.style.display = 'none'; });
  bindSettings(o.onSettings);
  const panel = st.querySelector('#st-panel');
  st.querySelectorAll('.s-row').forEach((r) => { r.dataset.pauseHidden = 'true'; r.hidden = true; });
  for (const id of K1891 ? K1891_SET : K1220UI ? [] : QUICK_SET) {   // 12/20 kaito（UI-B）：細かな設定は出さない（戻る釦だけ）
    const r = st.querySelector(`#${id}`)?.closest('.s-row');
    if (r) { r.dataset.pauseHidden = 'false'; r.hidden = false; panel.appendChild(r); }
  }
  // 試しの音の釦などの、行の外の物は出さない
  [...panel.children].forEach((c) => { if (!c.classList.contains('s-row')) c.hidden = true; });
  }
  const done = () => { window.speechSynthesis?.cancel(); saveSettings(); o.resume(); };
  el.querySelector('#pm-resume').onclick = done;
  el.querySelector('#pm-title').onclick = () => {
    const cb = el.querySelector('#pm-confirm');
    saveSettings();
    if (o.error) { returnedFromBattle = true; o.title2(); return; }
    confirmBox(cb, o.town || o.home ? 'ホームへ戻ります。' : 'タイトルへ戻ります。', o.town || o.home ? 'ホームへ戻る' : 'タイトルへ戻る', () => { returnedFromBattle = true; o.title2(); }, { sub: o.town ? townText(window.__game, '城下までの記録は残ります。') : leaveSub(o.battle) });
  };
  el.querySelector('#pm-resume').focus({ preventScroll: true });
  el.onkeydown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); return; }
    if (['Tab', 'Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.stopPropagation();
  };
}

// ---------------- 一時停止メニュー ----------------
export function pauseMenu(el, o) {
  if (o.settingsOnly) return battleSettings(el, o);
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'pm-h'); el.setAttribute('aria-modal', 'true');
  const k12 = K1312 && !o.town && !o.error && !!o.battle;
  // K1438：戦の札は［続ける］［ホームへ］の順（［設定］は 12/20 の K1220 で外れた）（やり直すは K648 で無くしたまま）。操作の一覧・不具合はその下
  const k14 = !o.error && k1438On(o.battle);
  const bSet = K1220UI ? '' : '<button class="btn" id="pm-settings" aria-expanded="false" aria-controls="pm-set">設定</button>';   // 12/20 kaito（UI-B）：設定は出さない
  const bRetry = o.town || o.error ? `<button class="btn" id="pm-retry">${o.town ? '町に入り直す' : 'やり直す'}</button>` : '';
  const bTitle = `<button class="btn" id="pm-title">${o.town || o.home ? (k14 ? 'ホームへ' : 'ホームへ戻る') : 'タイトルへ'}</button>`;
  const bHelp = '<button class="btn" id="pm-help">操作の一覧を見る</button>';
  el.innerHTML = `<style>${WAR_CSS}</style><div class="pmenu${k12 ? ' k1312' : ''}">
    <h3 id="pm-h">${esc(o.title || '一時停止')}${k12 && o.battle.def?.title ? `<small>${esc(o.battle.def.title)}</small>` : ''}</h3>
    ${o.town ? '' : warProgressHtml(o.battle)}
    <div class="btns">
      <button class="btn primary" id="pm-resume">${k14 ? '続ける' : '再開する'}</button>
      ${k14 ? bRetry + bTitle + bSet + bHelp : bSet + bHelp + bRetry + bTitle}
      <a class="btn" id="pm-bug" href="${esc(bugMailUrl())}" style="min-height:44px;display:inline-flex;align-items:center;justify-content:center">不具合を送る</a>
    </div><p id="pm-bug-msg" role="status" class="note" style="margin:0"></p>
    <div class="objs">${!o.error && (!!o.battle?.def.missionStyle || o.battle?.def.missionSingleLine && o.battle.def.missionHeading) ? esc(o.battle.def.missionHeading?.(o.battle) || "") : !o.error && !o.town && warProgressHtml(o.battle) ? '' : `<div class="eyebrow" style="margin-bottom:6px">現在の任務</div>${o.objectives.map((x) => `<div>${x.state === 'done' ? '済み' : x.state === 'fail' ? '失敗' : '進行中'} <b>${esc(x.text)}</b></div>`).join('') || 'いまは任務がありません'}
      ${o.lines && o.lines.length ? `<details style="margin-top:8px"><summary class="note" style="cursor:pointer;min-height:44px;display:flex;align-items:center">戦功の内訳（${o.lines.length}件）</summary>${o.lines.map((l) => `<div>${esc(l.label)}${l.detail ? `（${esc(l.detail)}）` : ''}　<b>${l.pts > 0 ? '+' : ''}${l.pts}</b></div>`).join('')}</details>` : ''}`}</div>
    <div style="grid-column:1/-1;display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start"><canvas id="pm-map" role="img" aria-label="戦場の地図（味方は青、敵は朱）" width="400" height="400" style="width:220px;height:220px;border:1px solid var(--line)"></canvas>
      ${o.error ? '<div class="objs" style="max-width:320px"><div class="eyebrow">不具合の記録</div><p class="note">不具合が起きていました。作り手に伝えるときは、この内容を写してください。</p><button class="btn small" id="pm-err">不具合の内容を写す</button></div>' : ''}</div>
    ${(window.__game?.hud?.warningLog || []).length ? `<details class="objs" style="grid-column:1/-1"><summary style="min-height:44px;cursor:pointer">大事な警告の記録を見る</summary>${window.__game.hud.warningLog.map((line) => `<p>${Math.floor(line.t / 60)}分${line.t % 60}秒　${esc(line.text)}</p>`).join('')}</details>` : ''}
    <div id="pm-confirm" style="grid-column:1/-1"></div>
    <div id="pm-set" style="grid-column:1/-1"></div>
    ${!simpleControls(o.hud?.rt) && ((o.hud?.log || []).length || (o.hud?.orderLog || []).length) ? `<details class="objs" style="grid-column:1/-1"><summary style="min-height:44px;cursor:pointer">止めたまま会話の記録を読む</summary><p>通常の会話は直近40件。下知と伝令は戦の終わりまで残ります。</p>${[...new Set([...(o.hud?.orderLog || []), ...(o.hud?.log || [])])].sort((a, b) => a.t - b.t).map((line) => `<p>${esc(line.speaker || '報せ')}：${esc(line.text)}</p>`).join('')}</details>` : ''}
    <details style="grid-column:1/-1"><summary class="note${(globalThis.__k71off ? !globalThis.__k71off('k1391') : true) ? ' k91' : ''}" style="cursor:pointer;min-height:44px;display:flex;align-items:center">感想を送る</summary>${fbHtml('pm-fb')}</details>
  </div>`;
  // K1394（kaito 12/23「下の部分まとめて、上に移動して、まとめられるものや要らなそうなものは削除していい」）：止めた画面の下に散っていた物を左の釦の列へまとめる。
  //   上の「合戦の進行」と同じ「現在の任務」の重ねは消す。戦功の内訳・感想を送る・不具合の内容を写すは釦の列の下へ。不具合の記録の説明文は消す。?k1394=0 で前
  if (!(globalThis.__k71off ? globalThis.__k71off('k1394') : /[?&]k1394=0/.test(location.search))) {
    const col = el.querySelector('.pmenu > .btns'), menu = el.querySelector('.pmenu');
    if (col && menu) {
      const msg = el.querySelector('#pm-bug-msg'); if (msg) col.after(msg);
      for (const d of [...menu.querySelectorAll('details')]) { const t = d.querySelector('summary')?.textContent || ''; if (/戦功の内訳|感想を送る/.test(t)) { d.style.gridColumn = ''; d.style.marginTop = '4px'; col.appendChild(d); } }
      const dup = menu.querySelector(':scope > .objs'); if (dup && !o.town && warProgressHtml(o.battle) && !dup.querySelector('details,button,canvas')) dup.remove();
      const mp = el.querySelector('#pm-map')?.parentElement; if (mp && mp.parentElement === menu) { mp.style.gridColumn = ''; mp.style.justifyContent = 'center'; col.appendChild(mp); }
      for (const box of [...menu.querySelectorAll('.objs')]) if (/不具合の記録/.test(box.querySelector('.eyebrow')?.textContent || '')) { const cp = box.querySelector('button'); if (cp) { cp.classList.remove('small'); cp.style.minHeight = '44px'; col.appendChild(cp); } box.remove(); }
    }
  }
  fbBind(el, 'pm-fb', 'pause');
  const bug = el.querySelector('#pm-bug');
  if (bug) bug.addEventListener('click', (e) => mailClick(e, bug.href, (t) => { el.querySelector('#pm-bug-msg').textContent = t; }));
  el.querySelector('#pm-resume').onclick = o.resume;
  // K1312：章の無い戦は、合戦の進行の右の空きへ戦場の地図を移す
  const slot = el.querySelector('.wp-mapslot'), pmMap = el.querySelector('#pm-map');
  if (slot && pmMap) { const row = pmMap.parentElement; slot.appendChild(pmMap); if (row && !row.querySelector('*')) row.remove(); }
  // K1488（kaito 12/25「右の地図がわかりにくい」）：自分・行き先・塊だけの地図（k1488_chizu.js）。?try=1 の裏・?k1488=0 で前
  let k1488 = !!(o.hud && o.battle && pmMap && k1488On());
  if (k1488) try { pauseMapLegend(pmMap); drawPauseMap(pmMap, o.battle, o.hud); } catch (e) { console.warn('k1488', e); k1488 = false; pmMap.width = pmMap.height = 400; }
  if (!k1488 && o.hud && o.battle) o.hud.drawMap(pmMap, o.battle, 170, false);
  // K1886 乙④（aimi 12/30 の試し遊び）：パソコン（指でない）では止めた札が一画面に入らず下の地図が切れ、任務が三度書かれていた。
  //   地図を左の釦の列の下へ移し、「現在：／次：」と下の一行を外す（任務は右の一覧の一度だけ）。?k1886=0 で前
  if (!/[?&]k1886=0(&|$)/.test(location.search) && !document.documentElement.classList.contains('touch')) {
    const col = el.querySelector('.pmenu.k1312 > .btns'), goals = el.querySelector('.wp-goals');
    const row = pmMap && col && pmMap.closest('.pmenu > *');
    if (row && row !== col) { row.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:6px;width:100%'; pmMap.style.maxWidth = '100%'; col.appendChild(row); }
    if (goals) for (const x of el.querySelectorAll('.wp-now, .wp-next, .pmenu > .objs:not(:has(button,details,canvas))')) x.remove();
  }
  const pe = el.querySelector('#pm-err');
  if (pe) pe.onclick = () => {
    // 写せなかった時は、欄に全文を出して選んで写せるようにする（986）
    const show2 = () => { if (!el.querySelector('#pm-err-text')) pe.insertAdjacentHTML('afterend', `<label for="pm-err-text" class="note" style="display:block;margin-top:6px">不具合の内容（全部選んで写してください）</label><textarea id="pm-err-text" readonly style="width:100%;min-height:90px">${esc(o.error)}</textarea>`); const t = el.querySelector('#pm-err-text'); t.focus(); t.select(); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(o.error).then(() => {
      // 文字や札を増やさず、押した場所の色で写せたことを返す。
      pe.style.background = 'var(--kin, #c2a25a)'; pe.style.color = '#14120f';
      pe.style.borderColor = 'var(--kin, #c2a25a)';
    }).catch(show2); else show2();
  };
  el.querySelector('#pm-help').onclick = o.help;
  const ps = el.querySelector('#pm-save');
  // 書けたら押した所の色と字で返す（札を増やさない）
  if (ps) ps.onclick = () => { if (o.saveHere()) { ps.textContent = '保存しました'; ps.disabled = true; ps.style.background = 'var(--kin, #c2a25a)'; ps.style.color = '#14120f'; } };
  if (el.querySelector('#pm-settings')) el.querySelector('#pm-settings').onclick = () => {
    const box = el.querySelector('#pm-set'), btn = el.querySelector('#pm-settings');
    if (box.innerHTML) { box.innerHTML = ''; btn.setAttribute('aria-expanded', 'false'); return; }
    if (window.__game?.k1336?.()) { k1336Sound(box).focus({ preventScroll: true }); btn.setAttribute('aria-expanded', 'true'); return; }   // K1336
    // 一時停止では、音量・字幕・HUD の三つだけを出す（916。全部の設定はタイトルの「設定」から）
    // 戦の途中でも変えたい物（画質・動きを減らす・見回しの感度）も出す（kaito 10/2）
    const keep = new Set(['st-psens', 'st-inv', 'st-vrate', 'st-fov', 'st-town', 'st-cap', 'st-tswap', 'st-tsize', 'st-talpha', 'st-vib', 'st-run', 'st-rm', 'st-sens', 'st-tsens', 'st-vol', 'st-vsfx', 'st-vamb', 'st-vmus', 'st-ui', 'st-sub', 'st-subbg', 'st-voice', 'st-hudmode', 'st-fade', 'st-hudMinimap', 'st-hudCompass', 'st-hudArmy', 'st-hudSquad', 'st-hudBottom', 'st-hudObjectives']);
    box.innerHTML = settingsHtml();
    box.querySelector('.settings')?.classList.add('show-adv');
    box.querySelector('#st-adv')?.setAttribute('hidden', '');
    box.querySelectorAll('.keybind, .kb-lbl, #st-rehint, #st-reset').forEach((x) => { x.hidden = true; x.style.display = 'none'; });
    box.querySelectorAll('.s-row').forEach((r) => { const id = r.querySelector('label')?.getAttribute('for'); r.dataset.pauseHidden = String(!keep.has(id)); r.hidden = !keep.has(id); });
    bindSettings(o.onSettings);
    box.insertAdjacentHTML('beforeend', '<p class="note">ほかの設定は、タイトルの「設定」から変えられます。</p>');
    btn.setAttribute('aria-expanded', 'true');
    box.querySelector('.s-row:not([hidden]) input, .s-row:not([hidden]) select')?.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  const box = el.querySelector('#pm-confirm');
  // 不具合の後は既存の釦一つで復帰。通常の確認も押した釦のすぐ下に置く。
  // K648（kaito 11/25）：戦の中の無料の『この戦をやり直す』は無くした。町に入り直すのと、不具合の後の復帰だけ残す
  const pmRetry = el.querySelector('#pm-retry');
  if (pmRetry) pmRetry.onclick = () => {
    if (o.error) { o.retry(); return; }
    el.querySelector('#pm-retry').after(box);
    confirmBox(box, o.town ? '町に入り直します。' : 'この戦を最初からやり直します。', o.town ? '町に入り直す' : 'やり直す', o.retry, { sub: o.town ? townText(window.__game, '城下までの記録は残ります。') : retryText(window.__game, 'この戦で得た戦功は消えます。城下までの記録は残ります。') });
  };
  el.querySelector('#pm-title').onclick = () => {
    const returnToTitle = () => { returnedFromBattle = true; o.title2(); };
    // 森部を終える意思はこの釦で受け取る。城下の記録を保って題へ戻る。
    if (o.error || o.battle?.def.missionStyle === 'ford') { returnToTitle(); return; }
    el.querySelector('#pm-title').after(box);
    confirmBox(box, o.home ? 'ホームへ戻ります。' : 'タイトルへ戻ります。', o.home ? 'ホームへ戻る' : 'タイトルへ戻る', returnToTitle, { sub: leaveSub(o.battle) });
  };
  el.querySelector('#pm-resume').focus({ preventScroll: true });
  // 戦の中のキー（Tab・Enter・Space）は戦の操作に取られるので、一時停止の札の中ではボタンの操作に戻す
  el.onkeydown = (e) => {
    if (e.key === 'Tab') {
      e.stopPropagation();
      // Tab は札の中を回る（966）
      const f = [...el.querySelectorAll('button, input, select, textarea, summary')].filter((x) => !x.disabled && x.offsetParent !== null);
      if (f.length) { const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
      return;
    }
    const b = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button, summary');
    if (b) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) b.click(); }
  };
}
