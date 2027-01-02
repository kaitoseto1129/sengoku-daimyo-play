// K836 待合（kaito 12/18「オンライン対戦は、こんな感じがいい」・手本 docs/kaito_refs_all/online_lobby_1218.png）。
//   ?lobby の旗がある時だけ読む（main.js）。今の二人で遊ぶ仕組み（net_coop.js・net_transport.js）をそのまま使い、その前に待合を足しただけ。
//   形：左上［戻る］と部屋の番号（4文字・押すと共有）／四つの席の札が横に並ぶ（番号・名前・武器の絵・待機中か準備完了・主の冠）／
//       空いた席は大きな［＋］（押すと招く札：番号・共有・QR）／左下［強さを揃える］の切り替え／右下の大きな緑［準備完了］／右上に戦の名と人の数の絵。
//   運び：部屋の番号 ABCD → 運び屋の部屋 'lb-ABCD'（rtc は PeerJS の名 risshin-room-lb-ABCD。主に皆が集まる星の形）。
//   準備完了が二人以上そろう → 主が {t:'go'} を送り、皆が同じ戦を同じ部屋の Co-op（window.__coop）で始める。開戦の札は待合で揃えたので自分で押す。
//   紹介の褒美（App Store 3.1.1・3.2.2：買わずにもらえる・共有するだけでは渡さない・回数に上限）：実際に一緒に出陣した時だけ、
//     招いた人（主）は新しい友達ごとに一枚（五人まで）、招かれた人は初めての一度だけ一枚、「SR 以上の選択券」（登用の券・toyo_rules の sSelect）。
import { K1495, HAN } from './k1495_iro.js';
import { isEn } from './i18n.js';
import { myId, cleanName, dispName } from './net_invite.js';
import './online/k1916_ol.js';
import { openTransport } from './net_transport.js';
import { borrowableRank } from './net_rank.js';
import { BATTLES } from './state.js';
import { dressSelects } from './k1408_select.js';   // K1408：戦・人数の選び窓を黒漆に金の縁に

const T = (ja, en) => (isEn() ? en : ja);
// K1226a（kaito 12/26「友達とプレイを押しても戦を変えられない」）の根：戦の選び（K1374・K1375）は ?try=1 の端末だけに出ていて、皆には選ぶ所が無かった。
//   k1374 の旗を読むのはこの画面だけなので、ここで皆の既定へ出す（下の K1374 の行より先に走る）。?k1226a=0 で前（?try=1 の端末だけ）・?k1374=0 で選び無し
if (typeof location !== 'undefined' && typeof globalThis.__k71off === 'function' && !globalThis.__k71off.k1226a && !/[?&]k1226a=0(&|$)/.test(location.search)) {
  const off0 = globalThis.__k71off; globalThis.__k71off = (k) => (k === 'k1374' ? /[?&]k1374=0(&|$)/.test(location.search) : off0(k)); globalThis.__k71off.k1226a = true;
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 紛れる字（0/O・1/I）は外す
export const SEATS = 4;
const BEAT_MS = 1500, DROP_MS = 6000;
// K1313（kaito 12/22「招待画面が何を表しているかわからない。槍だけじゃなくて弥五郎自身を出して、何人でプレイするか選択肢を出して」）：
//   席の札に本人の姿（自分の席は回る3D・ほかの席はその写し）と役（主＝弥五郎・客＝森可成 などの武将）、上に「友と一緒に出陣する部屋」の一行、
//   主は［2人・3人・4人］で席の数を選ぶ（客には主の選びが見える）。空いた席は［＋ 友を招く］。?k1313=0 で前
const K1313 = typeof location === 'undefined' || !/[?&]k1313=0/.test(location.search);
// 招かれた人の武将（主は自分の名前）。net_coop.js の COOP_GENERALS と同じ並び
const GENERALS = ['森可成', '河尻秀隆', '池田恒興', '丹羽長秀'];
// K1287（kaito 12/21「森可成でなく弥五郎二人にして」）：戦の中は弥五郎に直っていたが、待合の客の席の役が「森可成 として」のままだった。?k1287=0 で前
const K1287LB = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1287') : /[?&]k1287=0(&|$)/.test(location.search));

export function newCode(rand = Math.random) { let s = ''; for (let i = 0; i < 4; i++) s += ABC[Math.floor(rand() * ABC.length) % ABC.length]; return s; }
export const cleanCode = (s) => String(s || '').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/I/g, '1').split('').filter((c) => ABC.includes(c)).join('').slice(0, 4);
const WEB_URL = 'https://kaitoseto1129.github.io/sengoku-daimyo-play/risshin/';
export function lobbyUrl(code, bid) {
  let base = WEB_URL;
  try { if (/^https?:$/.test(location.protocol) && (/github\.io$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) base = location.origin + location.pathname; } catch (e) { /* 決まった URL */ }
  return `${base}?lobby=${code}&battle=${encodeURIComponent(bid || '')}`;
}

// ---- 紹介の褒美 ----
const REF_BY = 'risshin.referBy', REF_LIST = 'risshin.referred', REF_PEND = 'risshin.referPend', REF_MAX = 5;
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 覚えられない端末 */ } };
// 一緒に出陣した時に呼ぶ。返す：もらった券の数
export function referReward({ host, hostId, others }) {
  let n = 0;
  if (host) {
    const list = lsGet(REF_LIST, []);
    for (const o of others) if (o && !list.includes(o) && list.length < REF_MAX) { list.push(o); n++; }
    if (n) lsSet(REF_LIST, list);
  } else if (hostId && !lsGet(REF_BY, '')) { lsSet(REF_BY, hostId); n = 1; }
  if (n) { lsSet(REF_PEND, (lsGet(REF_PEND, 0) | 0) + n); drainRefer(); }
  return n;
}
// 預かりの券を登用の帳（オンラインの保存）へ入れる。保存がまだ無い人は、預かったまま（house.js の loadOnline が後で入れる）
export async function drainRefer() {
  const n = lsGet(REF_PEND, 0) | 0; if (!n) return 0;
  try {
    const H = await import('./online/house.js'); const o = H.loadOnline(); if (!o) return 0;
    o.toyo = { ...(o.toyo || {}) }; o.toyo.tickets = { sSelect: 0, ssRandom: 0, ssSelect: 0, pickup: 0, ...(o.toyo.tickets || {}) };
    o.toyo.tickets.sSelect += n; lsSet(REF_PEND, 0); H.saveOnline(o); return n;
  } catch (e) { return 0; }
}

// ---- 絵 ----
const SVG = (inner, w = 48, h = 48, vb = '0 0 48 48') => `<svg viewBox="${vb}" width="${w}" height="${h}" aria-hidden="true">${inner}</svg>`;
const ART = {
  back: SVG('<path d="M30 8 L12 24 L30 40" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', 26, 26),
  share: SVG('<circle cx="36" cy="10" r="6" fill="currentColor"/><circle cx="12" cy="24" r="6" fill="currentColor"/><circle cx="36" cy="38" r="6" fill="currentColor"/><path d="M36 10 L12 24 L36 38" fill="none" stroke="currentColor" stroke-width="4"/>', 22, 22),
  plus: SVG('<path d="M24 6 V42 M6 24 H42" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>', 64, 64),
  crown: SVG('<path d="M4 38 L8 12 L18 24 L24 6 L30 24 L40 12 L44 38 Z" fill="var(--iro-kin-2,#f0c64a)" stroke="var(--iro-kin-5,#6b4b10)" stroke-width="2"/>', 26, 26),
  wait: SVG('<path d="M12 4 H36 M12 44 H36 M14 4 C14 18 34 18 34 24 C34 30 14 30 14 44 M34 4 C34 18 14 18 14 24 C14 30 34 30 34 44" fill="none" stroke="currentColor" stroke-width="4"/>', 20, 20),
  check: K1495 ? HAN.replace('<svg', '<svg width="24" height="24"') : SVG('<path d="M8 26 L20 38 L42 10" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>', 22, 22),
  person: (on) => SVG(`<circle cx="24" cy="14" r="9" fill="${on ? '#f1e9d8' : 'none'}" stroke="var(--iro-washi,#f1e9d8)" stroke-width="3"/><path d="M8 44 C8 30 40 30 40 44 Z" fill="${on ? '#f1e9d8' : 'none'}" stroke="var(--iro-washi,#f1e9d8)" stroke-width="3"/>`, 18, 18),
  ticket: SVG('<path d="M4 12 H44 V20 A4 4 0 0 0 44 28 V36 H4 V28 A4 4 0 0 0 4 20 Z" fill="var(--iro-kin-2,#e8c43a)" stroke="var(--iro-kin-5,#6b4b10)" stroke-width="2"/><path d="M16 14 V34" stroke="var(--iro-kin-5,#6b4b10)" stroke-width="2" stroke-dasharray="3 3"/>', 26, 26),
  even: SVG('<path d="M24 6 V40 M10 40 H38 M6 16 H42" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M6 16 L2 28 H14 Z M42 16 L38 28 H46 Z" fill="currentColor"/>', 26, 26),
  qr: SVG('<rect x="4" y="4" width="16" height="16" fill="none" stroke="currentColor" stroke-width="4"/><rect x="28" y="4" width="16" height="16" fill="none" stroke="currentColor" stroke-width="4"/><rect x="4" y="28" width="16" height="16" fill="none" stroke="currentColor" stroke-width="4"/><rect x="30" y="30" width="6" height="6" fill="currentColor"/><rect x="38" y="38" width="6" height="6" fill="currentColor"/>', 22, 22),
  // 武器（G.equip.weapon の頭の字で選ぶ）
  spear: SVG('<path d="M10 92 L56 8" stroke="var(--iro-kin,#c9a46a)" stroke-width="5" stroke-linecap="round"/><path d="M56 8 L64 2 L60 14 Z" fill="var(--iro-washi,#dfe6ee)" stroke="var(--iro-washi-4,#8a96a4)" stroke-width="1.5"/>', 72, 96, '0 0 72 96'),
  katana: SVG('<path d="M14 86 C30 60 46 34 62 6" stroke="var(--iro-washi,#dfe6ee)" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M8 94 L20 76" stroke="var(--iro-sumi-3,#3a2a1a)" stroke-width="7" stroke-linecap="round"/><path d="M12 78 L24 86" stroke="var(--iro-kin,#c9a46a)" stroke-width="4"/>', 72, 96, '0 0 72 96'),
  bow: SVG('<path d="M20 6 C64 30 64 66 20 90" stroke="var(--iro-kin-5,#7a4a22)" stroke-width="5" fill="none"/><path d="M20 6 L20 90" stroke="var(--iro-washi,#e8e0cc)" stroke-width="1.5"/><path d="M8 48 L60 48" stroke="var(--iro-kin,#c9a46a)" stroke-width="3"/><path d="M60 48 L52 43 L52 53 Z" fill="var(--iro-washi,#dfe6ee)"/>', 72, 96, '0 0 72 96'),
  gun: SVG('<path d="M6 70 L60 22" stroke="var(--iro-sumi-4,#3a3a3a)" stroke-width="5" stroke-linecap="round"/><path d="M6 70 L22 74 L30 62 L20 58 Z" fill="var(--iro-kin-5,#7a4a22)"/>', 72, 96, '0 0 72 96'),
};
const weaponOf = (w) => (/^(katana|tachi|uchi|sword)/.test(w || '') ? 'katana' : /^(yumi|bow)/.test(w || '') ? 'bow' : /^(teppo|gun|tanegashima)/.test(w || '') ? 'gun' : 'spear');

const CSS = `#lobby{position:fixed;inset:0;z-index:9990;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:radial-gradient(ellipse at 50% 30%,var(--iro-sumi-3,#2b2a26),var(--iro-sumi,#121110) 75%);color:var(--iro-washi,#f1e9d8);font:16px/1.3 var(--iro-ji,) system-ui,-apple-system,"Hiragino Sans",sans-serif;user-select:none;-webkit-user-select:none}
#lobby button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
#lobby .top,#lobby .bot{display:flex;align-items:center;gap:8px}
#lobby .sp{flex:1}
#lobby .bk{min-width:48px;min-height:48px;border-radius:24px;border:1px solid var(--iro-kin-4,#8a7444);background:var(--iro-sumi-3,#2a241b);display:flex;align-items:center;justify-content:center;padding:0}
#lobby .code{min-height:48px;padding:0 14px;border-radius:24px;border:1px solid var(--iro-kin,#b8963e);background:var(--iro-sumi-2,#1d1a15);display:flex;align-items:center;gap:10px;font-weight:800;font-size:22px;letter-spacing:.18em}
#lobby .mode{min-height:44px;padding:0 12px;border-radius:22px;background:var(--iro-sumi-2,#1d1a15);border:1px solid var(--iro-kin-5,#5a4a2e);display:flex;align-items:center;gap:8px;font-size:15px;max-width:46vw;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#lobby .mode i{display:flex;gap:1px}
#lobby .mode.pk{position:relative;padding:0 10px 0 4px;border-color:var(--iro-kin,#b8963e);cursor:pointer}#lobby .mode.pk select{appearance:none;-webkit-appearance:none;background:transparent;border:0;color:inherit;font:inherit;font-size:16px;min-height:44px;padding:0 26px 0 10px;max-width:38vw;cursor:pointer;text-overflow:ellipsis}#lobby .mode.pk select option{background:var(--iro-sumi-2,#1d1a15);color:var(--iro-washi,#f1e9d8)}#lobby .mode.pk .dn{position:absolute;left:auto;margin-left:-30px;pointer-events:none;color:var(--iro-kin-2,#e8c77a);font-size:14px}#lobby .mode.pk{border:2px solid var(--iro-kin-2,#d9b45a);background:linear-gradient(var(--iro-sumi-3,#3a2c14),var(--iro-sumi-2,#1d160b));box-shadow:0 0 10px rgba(var(--iro-kin-2-c,217,180,90),0.333)}#lobby .mode.pk .dn{position:static;margin-left:-22px;font-size:16px;color:var(--iro-kin-2,#f3d68a)}#lobby .mode.pk select{font-weight:700;color:var(--iro-washi-0,#fff3d0)}
#lobby .seats{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;min-height:0}
#lobby .seat{position:relative;border-radius:10px;border:1px solid var(--iro-kin-5,#5a4a2e);background:linear-gradient(var(--iro-sumi-3,#2a251d),var(--iro-sumi-2,#1a1713));display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:8px 6px;min-height:0;overflow:hidden}
#lobby .seat.me{border:2px solid var(--iro-kin-2,#e8c43a);box-shadow:0 0 14px rgba(var(--iro-kin-2-c,232,196,58),0.333)}
#lobby .seat .no{position:absolute;left:8px;top:6px;font-weight:800;font-size:18px;color:var(--iro-kin-2,#e8c43a)}
#lobby .seat .cr{position:absolute;right:6px;top:4px}
#lobby .seat .nm{font-weight:700;font-size:15px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:18px}
#lobby .seat .wp{flex:1;display:flex;align-items:center;justify-content:center;min-height:0}
#lobby .seat .wp svg{max-height:100%}
#lobby .seat .fig{flex:1;width:100%;min-height:0;display:flex;align-items:flex-end;justify-content:center;position:relative}
#lobby .seat .fig canvas,#lobby .seat .fig img{width:100%;height:100%;object-fit:contain;display:block}
#lobby .seat .fig .wpb{position:absolute;right:4px;bottom:4px;width:34px;height:44px;opacity:.85}
#lobby .seat .fig .wpb svg{width:100%;height:100%}
#lobby .seat .role{font-size:13px;color:var(--iro-kin-2,#d9c48c);margin-top:2px}
#lobby .seat.empty .ad{font-size:16px;font-weight:700}
#lobby .seat.empty small{font-size:13px;color:var(--iro-washi-3,#bfae86)}
#lobby .head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:15px;color:var(--iro-washi,#f1e6cc)}
#lobby .head b{font-size:17px;color:var(--iro-washi,#f3e2b4)}
#lobby .cnt{display:flex;gap:6px;margin-left:auto;align-items:center}
#lobby .cnt span{font-size:14px;color:var(--iro-washi-2,#cfc4ad)}
#lobby .cnt .pk2{position:relative;display:flex;align-items:center}#lobby .cnt .pk2 select{appearance:none;-webkit-appearance:none;min-height:44px;min-width:92px;padding:0 30px 0 16px;border-radius:22px;border:1px solid var(--iro-kin-2,#e8c43a);background:var(--iro-kin-2,#e8c43a);color:var(--iro-sumi,#1a1510);font:800 17px var(--iro-ji,) system-ui,sans-serif;cursor:pointer}#lobby .cnt .pk2 select option{background:var(--iro-sumi-2,#1d1a15);color:var(--iro-washi,#f1e9d8)}#lobby .cnt .pk2 b{position:absolute;right:12px;pointer-events:none;color:var(--iro-sumi,#1a1510);font-size:13px}#lobby .cnt .capt{min-width:64px;min-height:44px;display:flex;align-items:center;justify-content:center;border-radius:22px;background:var(--iro-kin-2,#e8c43a);color:var(--iro-sumi,#1a1510);font-weight:800}
#lobby .cnt button{min-width:64px;min-height:44px;border-radius:22px;border:1px solid var(--iro-kin-4,#8a7444);background:var(--iro-sumi-3,#2a241b);font-weight:800;font-size:16px}
#lobby .cnt button[aria-pressed="true"]{background:var(--iro-kin-2,#e8c43a);color:var(--iro-sumi,#1a1510);border-color:var(--iro-kin-2,#e8c43a)}
#lobby .cnt button:disabled{opacity:.5;cursor:default}
#lobby .cnt button[aria-pressed="true"]:disabled{opacity:1}
#lobby .seat .st{display:flex;align-items:center;gap:6px;min-height:30px;padding:0 12px;border-radius:15px;background:var(--iro-sumi-4,#3a3328);font-size:14px}
#lobby .seat .st.ok{background:var(--iro-moegi,#2f7d3a);color:var(--iro-washi-0,#fff)}
#lobby .seat.empty{border-style:dashed;border-color:var(--iro-kin-4,#8a7444);background:rgba(var(--iro-sumi-3-c,40,34,26),.55);justify-content:center;gap:6px;color:var(--iro-washi,#e8d9b0);width:100%}
#lobby .seat.empty .tk{position:absolute;right:6px;top:6px;display:flex;align-items:center;gap:2px;font-weight:800;color:var(--iro-kin-2,#e8c43a);font-size:14px}
#lobby .ev{min-height:48px;padding:0 14px;border-radius:24px;border:1px solid var(--iro-kin-4,#8a7444);background:var(--iro-sumi-3,#2a241b);display:flex;align-items:center;gap:8px}
#lobby .ev .sw{width:44px;height:26px;border-radius:13px;background:var(--iro-sumi-5,#555);position:relative;transition:background .2s}
#lobby .ev .sw::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:10px;background:var(--iro-washi-0,#fff);transition:left .2s}
#lobby .ev[aria-pressed="true"] .sw{background:var(--iro-moegi,#2f9d44)}
#lobby .ev[aria-pressed="true"] .sw::after{left:21px}
#lobby .ev:disabled{opacity:.75;cursor:default}
#lobby .rd{min-width:220px;min-height:56px;border-radius:12px;border:0;background:var(--iro-moegi,#2fa046);color:var(--iro-washi-0,#fff);font-weight:800;font-size:20px;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 4px 0 var(--iro-moegi-5,#1d6a2c)}
#lobby .rd[aria-pressed="true"]{background:var(--iro-moegi-5,#1f5f2c);box-shadow:inset 0 2px 0 var(--iro-moegi-6,#0d3a17)}
#lobby .msg{min-height:20px;font-size:14px;color:var(--iro-kin-2,#ffcf8a);text-align:center}
#lobby .go{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);font-size:84px;font-weight:900;color:var(--iro-washi-0,#fff)}
#lobby-inv{position:fixed;inset:0;z-index:9995;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)}
#lobby-inv .bx{display:flex;gap:16px;align-items:center;padding:16px;border-radius:12px;background:var(--iro-sumi-2,#1b1813);border:1px solid var(--iro-kin,#b8963e);color:var(--iro-washi,#f1e9d8);max-width:calc(100vw - 24px);box-sizing:border-box}
#lobby-inv .q{background:var(--iro-washi-0,#fff);padding:8px;border-radius:6px;line-height:0}
#lobby-inv .q svg{width:min(42vh,180px);height:auto}
#lobby-inv .cl{display:flex;flex-direction:column;gap:10px;align-items:stretch}
#lobby-inv .bx:has(.how){flex-wrap:wrap}#lobby-inv .how{flex-basis:100%;margin:0;padding-left:22px;font:500 14px/1.6 var(--iro-ji,) system-ui,sans-serif;color:var(--iro-washi,#e8dcc0)}
#lobby-inv .big{font-size:34px;font-weight:900;letter-spacing:.2em;text-align:center}
#lobby-inv button{min-height:48px;border-radius:10px;border:1px solid var(--iro-kin,#b8963e);background:var(--iro-sumi-3,#2a241b);color:var(--iro-washi,#f1e9d8);font:700 16px var(--iro-ji,) system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 16px;cursor:pointer}
#lobby-inv button.ln{background:var(--iro-moegi-2,#06c755);border-color:var(--iro-moegi-2,#06c755);color:var(--iro-washi-0,#fff)}
#lobby-inv.k73 .bx{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px 22px;align-items:center;width:min(660px,calc(100vw - 24px));position:relative;padding:20px 24px 18px}
#lobby-inv.k73 .bx:not(:has(.q)) .cl{grid-column:1/-1}
#lobby-inv.k73 .cl{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}
#lobby-inv.k73 .big{grid-column:1/-1;font-size:46px;line-height:1.1;padding:2px 56px 4px}
#lobby-inv.k73 .cl button{min-height:56px;font-size:18px}
#lobby-inv.k73 [data-k=join]{grid-column:1/-1}
#lobby-inv.k73 [data-k=x]{position:absolute;top:12px;right:12px;width:48px;min-height:48px;padding:0;border-radius:50%}
#lobby-inv.k73 .how{grid-column:1/-1;font-size:15px;border-top:1px solid rgba(var(--iro-kin-c,184,150,62),0.333);padding-top:10px;margin:0;padding-left:24px}
@media (max-height:430px){#lobby-inv.k73 .bx{padding:14px 20px 12px;gap:10px 18px}#lobby-inv.k73 .big{font-size:38px}#lobby-inv.k73 .cl button{min-height:50px}#lobby-inv.k73 .q svg{width:min(34vh,150px)}#lobby-inv.k73 .how{font-size:14px;line-height:1.5}}
#lobby-join .cd{display:flex;gap:8px;justify-content:center;margin:0 0 12px}
#lobby-join .cd input{width:52px;height:60px;text-align:center;font:800 30px var(--iro-ji,) system-ui,sans-serif;text-transform:uppercase;background:var(--iro-sumi-2,#1d1a15);color:var(--iro-washi,#f1e9d8);border:2px solid var(--iro-kin-4,#8a7444);border-radius:8px;padding:0}
@media (max-height:360px){#lobby .rd{min-height:48px}#lobby .seat .nm{margin-top:14px}}`;

function loadScript(rel) {
  return new Promise((ok, ng) => {
    if (rel.includes('qrcode') && window.qrcode) return ok();
    const s = document.createElement('script'); s.src = new URL(rel, import.meta.url).href; s.onload = ok; s.onerror = () => ng(new Error(rel)); document.head.appendChild(s);
  });
}
// 押した手の中で呼ぶ（iPhone の共有は押した直後でないと開かない）。端末の共有が無い時は写す
function shareLink(code, battle) {
  const url = lobbyUrl(code, battle?.id), text = T(`戦国立身3D「${battle?.name || ''}」で一緒に出陣しよう。部屋 ${code}`, `Join me in Sengoku Risshin 3D "${battle?.name || ''}". Room ${code}`);
  const copy = async () => { try { await navigator.clipboard.writeText(`${text}\n${url}`); return 'copied'; } catch (e) { return ''; } };
  try { if (navigator.share) return navigator.share({ title: T('戦国立身3D', 'Sengoku Risshin 3D'), text, url }).then(() => 'shared', (e) => (e && e.name === 'AbortError' ? '' : copy())); } catch (e) { /* 共有が無い */ }
  return copy();
}
// K1532（kaito 12/25 急ぎ「友達とプレイ」）：招く画面の崩れ直し（招く札の寄りを皆の版も二列に・低い画面の席の姿を大きく・番号を入れる札に字）。?k1532=0 で前
const K1532 = typeof location === 'undefined' || !/[?&]k1532=0(&|$)/.test(location.search);
const CSS1532 = `@media (max-height:500px){#lobby .seat:not(.empty){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:1fr auto auto auto 1fr;align-items:center;justify-items:center;column-gap:4px}#lobby .seat:not(.empty) .nm{grid-column:1;grid-row:2;margin:0}#lobby .seat:not(.empty) .role{grid-column:1;grid-row:3}#lobby .seat:not(.empty) .st{grid-column:1;grid-row:4;margin-top:8px}#lobby .seat:not(.empty) .fig{grid-column:2;grid-row:1/-1;height:100%;align-self:stretch}}
#lobby-inv:has(#lobby-join){background:rgba(0,0,0,.86)}#lobby-join .ttl{margin:0 0 12px;text-align:center;font:800 18px var(--iro-ji,) system-ui,sans-serif}#lobby-join button{flex-direction:column;gap:2px;min-width:76px;min-height:60px;padding:4px 12px;font-size:14px}`;
const addCss = () => { if (document.getElementById('lobby-css')) return; const s = document.createElement('style'); s.id = 'lobby-css'; s.textContent = K1532 ? CSS + CSS1532 : CSS; document.head.appendChild(s); };
const lineUrl = (code, battle) => 'https://line.me/R/share?text=' + encodeURIComponent(`${T('戦国立身3Dで一緒に出陣しよう', 'Play Sengoku Risshin 3D with me')} ${lobbyUrl(code, battle?.id)}`);
// K1286（kaito 12/21「ラインで招待しようとしたが、ラインのホームページにつながり、友達にコードを送る画面にならない」）：
//   line.me/R/share は LINE の頁を開くだけの時があった。LINE の「送る相手を選ぶ」画面を直に開く（line://msg/text/）。アプリが開かない時は
//   同じ画面の https の入口（line.me/R/msg/text/?）へ。字には部屋の番号を必ず入れる。?k1286=0 で前
// K1285（kaito 12/21「友達招待しようとしたらコードを入れるところがない。どうやってコードを使って招待するのか簡単な説明を」）：招く札に［友達の番号で入る］と三行の手順。?k1285=0 で前
const K1285 = typeof location === 'undefined' || !/[?&]k1285=0(&|$)/.test(location.search);
// K1374（kaito 12/23「右上の桶狭間の戦いとかをプルダウンして選べるようにしたい」）・K1375（「人数もプルダウンで選べるように」）：部屋の主は右上の戦の名を押すと一覧が開き、戦を選び直せる（皆の札にも映る）。?k1374=0 で前
const K1374 = typeof location === 'undefined' || !(globalThis.__k71off ? globalThis.__k71off('k1374') : /[?&]k1374=0(&|$)/.test(location.search));
const K1226A = typeof location === 'undefined' || !/[?&]k1226a=0(&|$)/.test(location.search);
const K1286 = typeof location === 'undefined' || !/[?&]k1286=0(&|$)/.test(location.search);
function openLine(code, battle) {
  const text = `${T('戦国立身3Dで一緒に出陣しよう。部屋の番号', 'Play Sengoku Risshin 3D with me. Room code')} ${code}\n${lobbyUrl(code, battle?.id)}`;
  const enc = encodeURIComponent(text);
  let left = false; const onHide = () => { left = true; };
  document.addEventListener('visibilitychange', onHide, { once: true });
  try { location.href = 'line://msg/text/' + enc; } catch (e) { /* 開けない */ }
  setTimeout(() => { document.removeEventListener('visibilitychange', onHide); if (!left && !document.hidden) { try { location.href = 'https://line.me/R/msg/text/?' + enc; } catch (e) { /* 開けない */ } } }, 1200);
}
let lastO = null;   // K1285：招く札から「番号で入る」へ移る時に、同じ待合の作りで入り直す

// 招く札：大きな番号・QR・共有・LINE
// 12/18：ホームの［友達と出陣］から作った部屋は、すぐ招く札を出す（main.js）
export function showInvite(L) { if (L && L.host && !L.closed) (Y25 ? pickSheet : inviteSheet)(L.code, { id: L.bid, name: L.bname }); }
// Y25（K1860・aimi 12/30「番号・QR・戦選び・LINE・入る・説明三行が一枚に詰まっている」）：先に［呼ぶ］［入る］の二つを大きく出し、選んだ方だけ見せる。
//   呼ぶ方の説明は一行。待合の空き席から開く時（友を招く）は呼ぶ方をそのまま出す。?y25=0 で前
const Y25 = typeof location === 'undefined' || !/[?&]y25=0(&|$)/.test(location.search);
// K1886 乙14：呼ぶ・入るの小窓は Esc でも閉じる（外を押すのと同じ。?k1886=0 で前）
if (typeof window !== 'undefined' && window.addEventListener && !/[?&]k1886=0/.test(globalThis.location?.search || '')) window.addEventListener('keydown', (e) => {
  const el = e.key === 'Escape' && document.getElementById('lobby-inv'); if (!el) return;
  e.preventDefault(); e.stopImmediatePropagation(); const x = el.querySelector('[data-k=x]'); if (x) x.click(); else el.remove();
}, true);
const CSS25 = '#lobby-inv .y25 button.big2 svg{width:44px;height:44px}#lobby-inv .y25{position:relative;flex-direction:row;gap:16px;padding:68px 20px 20px}#lobby-inv .y25 button.big2{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:min(220px,36vw);min-height:132px;font-size:24px}#lobby-inv .y25 [data-k=x]{position:absolute;top:10px;right:10px;width:48px;min-height:48px;padding:0;border-radius:50%}#lobby-inv p.how,#lobby-inv.k73 p.how{padding-left:0;text-align:center}@media (max-width:500px){#lobby-inv.k73 .bx{grid-template-columns:minmax(0,1fr);justify-items:center;padding-top:68px}#lobby-inv.k73 .cl{grid-column:1/-1;width:100%}}';
function joinFrom(battle) {
  const o = lastO; cur?.close();
  const open = () => openLobby({ ...o, code: '' });
  joinScreen({ onJoin: (c) => { if (o) openLobby({ ...o, code: c }); }, onCreate: () => { if (o) { const L = open(); inviteSheet(L.code, { id: L.bid, name: L.bname }, true); } }, back: () => { if (o) showInvite(open()); } });
}
function pickSheet(code, battle) {
  document.getElementById('lobby-inv')?.remove(); addCss();
  const el = document.createElement('div'); el.id = 'lobby-inv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<style>${CSS25}</style><div class="bx y25"><button type="button" class="big2" data-k="call">${ART.share}${T('呼ぶ', 'Invite')}</button><button type="button" class="big2" data-k="join">${ART.plus}${T('入る', 'Join')}</button><button type="button" data-k="x" aria-label="${T('閉じる', 'Close')}">${ART.back}</button></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el) el.remove(); });
  el.querySelector('[data-k=x]').onclick = () => el.remove();
  el.querySelector('[data-k=call]').onclick = () => inviteSheet(code, battle, true);
  el.querySelector('[data-k=join]').onclick = () => { el.remove(); joinFrom(battle); };
  return el;
}
function inviteSheet(code, battle, fromPick = false) {
  document.getElementById('lobby-inv')?.remove();
  const el = document.createElement('div'); el.id = 'lobby-inv';
  // K1373（kaito 12/23「左に偏りすぎてるから見やすいように、押しやすい配置にして、うまく余白を使って欲しい」）：番号を上の真ん中に大きく、釦は横いっぱいの二列、閉じるは右上の丸。?k1373=0 で前
  if (K1532 ? !/[?&]k1373=0/.test(location.search) : !(globalThis.__k71off ? globalThis.__k71off('k1373') : /[?&]k1373=0/.test(location.search))) el.className = 'k73'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="bx"><div class="q" aria-label="QR"></div><div class="cl">
    <div class="big" aria-label="${T('部屋の番号', 'Room code')}">${code}</div>
    ${K1226A && K1374 && window.__lobby?.host ? `<select data-k="ibt" aria-label="${T('戦を選ぶ', 'Choose the battle')}" style="min-height:48px;border-radius:10px;border:1px solid #b8963e;background:#2a241b;color:#f1e9d8;font:700 15px system-ui,sans-serif;padding:0 8px">${BATTLES.filter((b) => b && b.name).map((b) => `<option value="${esc(b.id)}"${b.id === battle?.id ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}</select>` : ''}
    <button type="button" data-k="share">${ART.share}${T('送る', 'Share')}</button>
    <button type="button" class="ln" data-k="line">LINE</button>
    ${K1285 && !Y25 ? `<button type="button" data-k="join">${T('友達の番号で入る', 'Join with a code')}</button>` : ''}
    <button type="button" data-k="x" aria-label="${T('閉じる', 'Close')}">${ART.back}</button></div>
    ${Y25 ? `<p class="how">${T('「送る」か「LINE」で番号を送る。友達は［入る］に入れる', 'Send the code. Your friend taps Join and types it.')}</p>` : K1285 ? `<ol class="how"><li>${T('「送る」か「LINE」で、友達に上の4文字の番号を送る', 'Send the 4-letter code to a friend with Share or LINE')}</li><li>${T('友達は ホーム →［友達とプレイ］→［友達の番号で入る］で、その4文字を入れる', 'Your friend opens Home → Play with friends → Join with a code, and types it')}</li><li>${T('二人そろったら［準備完了］を押す', 'When both are in, press Ready')}</li></ol>` : ''}</div>`;
  if (Y25) el.insertAdjacentHTML('afterbegin', `<style>${CSS25}</style>`);
  document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el) el.remove(); });
  el.querySelector('[data-k=x]').onclick = () => { el.remove(); if (Y25 && fromPick) pickSheet(code, battle); };
  el.querySelector('[data-k=share]').onclick = () => shareLink(code, battle);
  el.querySelector('[data-k=line]').onclick = () => { if (K1286) { openLine(code, battle); return; } try { window.open(lineUrl(code, battle), '_blank', 'noopener'); } catch (e) { /* 開けない */ } };
  // K1226a：招く札の中で戦を選び直せる（待合の戦の選びを動かす・番号の札と QR も新しい戦へ）。?k1226a=0 で前
  const ib = el.querySelector('select[data-k=ibt]');
  if (ib) ib.onchange = () => { const bt = document.querySelector('#lobby select[data-k=bt]'); if (bt) { bt.value = ib.value; bt.dispatchEvent(new Event('change', { bubbles: true })); } const b = BATTLES.find((x) => x && x.id === ib.value); if (b) battle = { id: b.id, name: b.name }; try { const q = window.qrcode(0, 'M'); q.addData(lobbyUrl(code, battle?.id)); q.make(); const box = el.querySelector('.q'); if (box) box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { /* QR 未読 */ } };
  const jb = el.querySelector('[data-k=join]');
  if (jb) jb.onclick = () => {
    el.remove(); const o = lastO; cur?.close();
    joinScreen({ onJoin: (c) => { if (o) openLobby({ ...o, code: c }); }, onCreate: () => { if (o) { const L = openLobby({ ...o, code: '' }); showInvite(L); } }, back: () => { if (o) { const L = openLobby({ ...o, code: '' }); showInvite(L); } } });
  };
  loadScript('./vendor/qrcode.js').then(() => { const q = window.qrcode(0, 'M'); q.addData(lobbyUrl(code, battle?.id)); q.make(); const box = el.querySelector('.q'); if (box) box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }).catch(() => el.querySelector('.q')?.remove());
  return el;
}

// ---- 待合 ----
//   o：{ battle:{id,name,index}, code?（入る時）, host（作る時 true）, G, start(i, coop), back(), kind? }
let cur = null;
// K1313：席の姿。自分の席は回る3D（ホームと同じ Preview を一つだけ）、ほかの席はその写し（描き場を増やさない）
let figPv = null, figUrl = '', figG = null;
function figs(el) {
  const meF = el.querySelector('.fig[data-fig="me"]');
  for (const f of el.querySelectorAll('.fig[data-fig="other"]')) if (figUrl && !f.querySelector('img')) f.insertAdjacentHTML('afterbegin', `<img src="${figUrl}" alt="">`);
  if (!meF) return;
  const cv = document.createElement('canvas'); meF.prepend(cv);
  import('./preview.js').then(async ({ Preview }) => {
    if (!cv.isConnected) return;
    try { figPv?.dispose(); } catch (e) { /* 片付け済み */ }
    const p = figPv = new Preview(cv); if (!p.renderer) { figPv = null; return; }
    const G = figG || {}; p.grab();
    await p.loadGeneral().catch(() => {}); if (p !== figPv || !cv.isConnected) return;
    p.setLook(G, { rankDress: true }); p.faceFront();
    // ほかの席の写し：一度描いて絵にする
    setTimeout(() => { if (p !== figPv || !cv.isConnected) return; try { p.renderer.render(p.scene, p.camera); figUrl = cv.toDataURL('image/png'); for (const f of document.querySelectorAll('#lobby .fig[data-fig="other"]')) if (!f.querySelector('img')) f.insertAdjacentHTML('afterbegin', `<img src="${figUrl}" alt="">`); } catch (e) { /* 写せない */ } }, 400);
  }).catch(() => {});
}
export function openLobby(o) {
  figG = o.G || null;
  lastO = o;
  cur?.close();
  const host = !o.code;
  const code = host ? newCode() : cleanCode(o.code);
  const kind = o.kind || window.__lobbyKind || (/[?&]net=bc\b/.test(location.search) ? 'bc' : 'rtc');
  const me = myId();
  const meName = (!(globalThis.__k71off && globalThis.__k71off('k1376')) && dispName()) || me;   // K1376：席に出す名は設定の名（無ければ ID）
  const weapon = weaponOf(o.G?.equip?.weapon);
  const L = { code, host, kind, me, seats: [], cap: K1313 ? 2 : SEATS, even: false, ready: false, started: false, closed: false, bid: o.battle?.id, bname: o.battle?.name || '', hostRank: o.G?.rank | 0 };
  const tp = openTransport(kind, 'lb-' + code, { host });
  L.tp = tp;
  addCss();
  const el = document.createElement('div'); el.id = 'lobby'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  document.body.appendChild(el); L.el = el;
  const msg = (t) => { const m = el.querySelector('.msg'); if (m) m.textContent = t || ''; };
  // 主の帳：席は入った順。0 は主
  const seen = new Map();   // 客の id → 最後の脈の時刻
  if (host) L.seats = [{ id: tp.id, name: meName, wp: weapon, ready: false, host: true }];
  const broadcast = () => { if (host) tp.send({ t: 'seats', seats: L.seats, even: L.even, bid: L.bid, bname: L.bname, cap: L.cap }); };
  const mine = () => L.seats.findIndex((s) => s.id === tp.id);
  let drawn = '';
  const render = () => {
    if (L.closed || L.started) return;
    const key = JSON.stringify([L.seats, L.even, L.bname, mine(), L.cap]);   // 変わった時だけ描き直す（押している最中に札が替わって押し損ねないように）
    if (key === drawn) return; drawn = key;
    const n = L.seats.length, my = mine(), meS = L.seats[my];
    const NS = Math.max(L.cap, n);
    const people = Array.from({ length: NS }, (_, i) => ART.person(i < n)).join('');
    const seats = Array.from({ length: NS }, (_, i) => {
      const s = L.seats[i];
      if (!s) return `<button type="button" class="seat empty" data-k="inv" aria-label="${T('友達を招く', 'Invite a friend')}">${ART.plus}${K1313 ? `<span class="ad">${T('友を招く', 'Invite')}</span><small>${T('番号・LINE・QR で送る', 'Code, link or QR')}</small>` : ''}<span class="tk">${ART.ticket}+1</span></button>`;
      return `<div class="seat${i === my ? ' me' : ''}"><span class="no">${i + 1}</span>${s.host ? `<span class="cr" aria-label="${T('主', 'Host')}">${ART.crown}</span>` : ''}
        <span class="nm">${esc(s.name)}</span>${K1313 ? `<span class="role">${i === 0 ? T('主・弥五郎', 'Host: Yagoro') : K1287LB ? T('客・弥五郎', 'Guest: Yagoro') : T(`${GENERALS[(i - 1) % GENERALS.length]} として`, `as ${GENERALS[(i - 1) % GENERALS.length]}`)}</span><span class="fig" data-fig="${i === my ? 'me' : 'other'}"><span class="wpb">${ART[s.wp] || ART.spear}</span></span>` : `<span class="wp">${ART[s.wp] || ART.spear}</span>`}
        <span class="st${s.ready ? ' ok' : ''}">${s.ready ? ART.check + T('準備完了', 'Ready') : ART.wait + T('待機中', 'Waiting')}</span></div>`;
    }).join('');
    el.innerHTML = `<div class="top"><button type="button" class="bk" data-k="back" aria-label="${T('戻る', 'Back')}">${ART.back}</button>
      <button type="button" class="code" data-k="code" aria-label="${T('部屋の番号・押すと送る', 'Room code, tap to share')}">${code}${ART.share}</button>
      <span class="sp"></span><span class="mode${K1374 && host ? ' pk' : ''}">${K1374 && host ? `<select data-k="bt" aria-label="${T('戦を選ぶ', 'Choose the battle')}">${BATTLES.filter((b) => b && b.name).map((b) => `<option value="${esc(b.id)}"${b.id === L.bid ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}</select><b class="dn" aria-hidden="true">▾</b>` : `<span>${esc(L.bname)}</span>`}<i aria-label="${n}/${SEATS}">${people}</i></span></div>
      ${K1313 ? `<div class="head"><b>${T('友と一緒に出陣する部屋', 'Play together with friends')}</b><span>${T('皆が［準備完了］を押すと始まる', 'Starts when everyone is ready')}</span>
        <span class="cnt" role="group" aria-label="${T('何人で遊ぶ', 'Players')}"><span>${T('何人で', 'Players')}</span>${K1374 ? (host ? `<span class="pk2"><select data-k="capsel" aria-label="${T('何人で遊ぶ', 'Players')}">${[2, 3, 4].map((c) => `<option value="${c}"${L.cap === c ? ' selected' : ''}${c >= n ? '' : ' disabled'}>${c}${T('人', ' players')}</option>`).join('')}</select><b aria-hidden="true">▾</b></span>` : `<b class="capt">${L.cap}${T('人', '')}</b>`) : [2, 3, 4].map((c) => `<button type="button" data-k="cap" data-c="${c}" aria-pressed="${L.cap === c}" ${host && c >= n ? '' : 'disabled'}>${c}${T('人', '')}</button>`).join('')}</span></div>` : ''}
      <div class="seats" style="${K1313 ? `grid-template-columns:repeat(${NS},1fr)` : ''}">${seats}</div>
      <div class="msg" aria-live="polite"></div>
      <div class="bot"><button type="button" class="ev" data-k="even" aria-pressed="${L.even}" ${host ? '' : 'disabled'} aria-label="${T('強さを揃える', 'Even strength')}">${ART.even}<span>${T('強さを揃える', 'Even')}</span><span class="sw"></span></button>
      <span class="sp"></span><button type="button" class="rd" data-k="ready" aria-pressed="${!!meS?.ready}" ${meS ? '' : 'disabled'}>${meS?.ready ? ART.check : ''}${T('準備完了', 'Ready')}</button></div>`;
    if (K1313) figs(el);
    dressSelects(el);
    if (!meS) msg(L.full ? T('この部屋は満員です。', 'This room is full.') : T('つないでいます…', 'Connecting...'));   // 満員の知らせの後に席の便りで描き直しても、満員のまま見せる
    else if (n < 2) msg('');
  };
  el.addEventListener('change', (e) => { const cs = e.target.closest?.('select[data-k=capsel]'); if (cs && host) { const c = +cs.value; if (c >= L.seats.length) { L.cap = c; broadcast(); } render(); return; } const sel = e.target.closest?.('select[data-k=bt]'); if (!sel || !host) return; const b = BATTLES.find((x) => x && x.id === sel.value); if (!b) return; L.bid = b.id; L.bname = b.name; broadcast(); render(); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b || L.started) return;
    const k = b.dataset.k;
    if (k === 'back') { L.close(); o.back?.(); }
    else if (k === 'code') shareLink(code, o.battle);
    else if (k === 'inv') inviteSheet(code, o.battle);
    else if (k === 'cap' && host) { const c = +b.dataset.c; if (c >= L.seats.length) { L.cap = c; broadcast(); render(); } }
    else if (k === 'even' && host) { L.even = !L.even; broadcast(); render(); }
    else if (k === 'ready') {
      const i = mine(); if (i < 0) return;
      L.ready = !L.seats[i].ready;
      if (host) { L.seats[i].ready = L.ready; broadcast(); render(); tryGo(); }
      else { L.seats[i].ready = L.ready; render(); tp.send({ t: 'rdy', v: L.ready }); }
    }
  });
  // 主：皆が準備完了（二人以上）なら出陣を告げる
  const tryGo = () => {
    if (!host || L.started || L.seats.length < 2 || !L.seats.every((s) => s.ready)) return;
    const room = 'lb' + code + Math.random().toString(36).slice(2, 8) + '-' + L.seats.length;   // 尻の数＝人数（net_coop.js が皆の読み込みを待つ数）
    const go = { t: 'go', room, bid: L.bid, even: L.even, rank: L.hostRank, hostId: me, names: L.seats.map((s) => s.name), gens: L.seats.map((s, i) => (i === 0 ? '' : GENERALS[(i - 1) % GENERALS.length])) };
    tp.send(go); setTimeout(() => tp.send(go), 300);   // 二度送る（取りこぼし）
    launch(go, 0);
  };
  const launch = (go, seat) => {
    if (L.started) return; L.started = true;
    const ov = document.createElement('div'); ov.className = 'go'; ov.textContent = '3'; el.appendChild(ov);
    let n = 3; const tick = setInterval(() => { n--; if (n > 0) ov.textContent = String(n); else { clearInterval(tick); begin(); } }, 600);
    const begin = () => {
      const others = go.names.filter((x, i) => i !== seat);
      L.reward = referReward({ host: seat === 0, hostId: go.hostId, others });
      const coop = { role: seat === 0 ? 'host' : 'guest', room: go.room, kind, general: seat === 0 ? (o.G?.name || me) : go.gens[seat] || '', lobby: code };
      // 強さを揃える：主の身分は戦の間だけ借りる（本人の記録は書き換えない。net_rank.js）
      const rank = go.even && seat !== 0 ? borrowableRank(go.rank) : null;
      if (rank != null) coop.rank = rank;
      L.close(); window.__lobbyGo = { code, seat, room: go.room, reward: L.reward, at: Date.now() };
      const i = o.indexOf ? o.indexOf(go.bid) : o.battle?.index;
      o.start(i, coop);
    };
  };
  // 客の覚える主の id（net_session.js と同じ決め方）。bc は自分を host と書いた席の知らせから覚える
  let hostId = tp.hostId || null;
  // 届いた席の並びは、四つまで・形の合う物だけ
  const cleanSeats = (a) => (Array.isArray(a) ? a.filter((s) => s && typeof s.id === 'string').slice(0, SEATS).map((s) => ({ id: s.id, name: typeof s.name === 'string' ? s.name.slice(0, 40) : '?', wp: Object.prototype.hasOwnProperty.call(ART, s.wp) ? s.wp : 'spear', ready: !!s.ready, host: !!s.host })) : null);
  tp.onMessage((m) => {
    if (L.closed) return;
    if (host) {
      if (m.t === 'hi') {
        const known = L.seats.find((s) => s.id === m.from);
        seen.set(m.from, performance.now());
        if (!known) {
          if (L.seats.length >= L.cap || L.started) { tp.send({ t: 'full' }, m.from); return; }
          L.seats.push({ id: m.from, name: cleanName(m.name) || '?', wp: ART[m.wp] ? m.wp : 'spear', ready: false, host: false });
          broadcast(); render();
        } else if (known.ready !== !!m.rdy) { known.ready = !!m.rdy; broadcast(); render(); tryGo(); }
      } else if (m.t === 'rdy') {
        const s = L.seats.find((x) => x.id === m.from); if (s) { s.ready = !!m.v; seen.set(m.from, performance.now()); broadcast(); render(); tryGo(); }
      } else if (m.t === 'bye') { L.seats = L.seats.filter((s) => s.id !== m.from); broadcast(); render(); }
      return;
    }
    if (hostId && (m.t === 'seats' || m.t === 'go' || m.t === 'full') && m.from !== hostId) return;
    if (m.t === 'seats') {
      const seats = cleanSeats(m.seats); if (!seats) return;
      if (!hostId) { if (!seats.some((s) => s.host && s.id === m.from)) return; hostId = m.from; }
      L.seats = seats; L.even = !!m.even; if (Number.isInteger(m.cap)) L.cap = Math.max(2, Math.min(SEATS, m.cap)); L.bid = m.bid || L.bid; L.bname = m.bname || L.bname;
      const i = mine(); if (i >= 0) L.ready = !!L.seats[i].ready;
      L.lastSeats = performance.now(); render();
    } else if (m.t === 'go' && hostId) { const i = (m.names || []).length ? L.seats.findIndex((s) => s.id === tp.id) : -1; if (i > 0) launch(m, i); }
    else if (m.t === 'full') { L.full = true; msg(T('この部屋は満員です。', 'This room is full.')); }
  });
  // 脈：客は一秒半ごとに「居る」を送る（主の帳に席を取る・取り直す）。主は六秒来ない客を外す
  L.beat = setInterval(() => {
    if (L.closed || L.started) return;
    if (host) {
      const now = performance.now(), before = L.seats.length;
      L.seats = L.seats.filter((s) => s.host || now - (seen.get(s.id) || now) < DROP_MS);
      if (L.seats.length !== before) render();
      broadcast();
    } else {
      tp.send({ t: 'hi', name: meName, wp: weapon, rdy: L.ready });
      if (L.lastSeats && performance.now() - L.lastSeats > DROP_MS) { L.seats = []; L.lastSeats = 0; hostId = tp.hostId || null; render(); }
    }
  }, BEAT_MS);
  L.close = () => {
    if (L.closed) return; L.closed = true; clearInterval(L.beat); try { figPv?.dispose(); } catch (e) { /* 片付け済み */ } figPv = null;
    if (!host && !L.started) { try { tp.send({ t: 'bye' }); } catch (e) { /* 切れた */ } }
    setTimeout(() => { try { tp.close(); } catch (e) { /* 片付け */ } }, L.started ? 1500 : 200);
    el.remove(); document.getElementById('lobby-inv')?.remove();
    if (cur === L) cur = null;
  };
  if (!host) tp.send({ t: 'hi', name: meName, wp: weapon, rdy: false });
  render();
  cur = L; window.__lobby = L;
  return L;
}

// 番号で入る札（ホームから）：四つの枠に番号を入れて［→］。［＋］で自分の部屋を作る
export function joinScreen({ onJoin, onCreate, back }) {
  document.getElementById('lobby-join')?.remove();
  addCss();
  const el = document.createElement('div'); el.id = 'lobby-inv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="bx" id="lobby-join" style="flex-direction:column">${K1532 ? `<p class="ttl">${T('友達の番号（4文字）を入れる', "Enter your friend's 4-letter code")}</p>` : ''}<div class="cd">${[0, 1, 2, 3].map((i) => `<input data-i="${i}" maxlength="1" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${T('部屋の番号', 'Room code')} ${i + 1}">`).join('')}</div>
    <div style="display:flex;gap:8px"><button type="button" data-k="x" aria-label="${T('戻る', 'Back')}">${ART.back}${K1532 ? T('戻る', 'Back') : ''}</button><button type="button" data-k="new" aria-label="${T('部屋を作る', 'Make a room')}">${SVG('<path d="M24 6 V42 M6 24 H42" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>', 22, 22)}${K1532 ? T('部屋を作る', 'Make a room') : ''}</button><button type="button" data-k="go" style="background:var(--iro-moegi,#2fa046);border-color:var(--iro-moegi,#2fa046);color:var(--iro-washi-0,#fff);flex:1" aria-label="${T('入る', 'Join')}">${SVG('<path d="M6 24 H38 M26 10 L40 24 L26 38" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', 26, 26)}${K1532 ? T('入る', 'Join') : ''}</button></div></div>`;
  document.body.appendChild(el);
  const ins = [...el.querySelectorAll('input')];
  ins.forEach((inp, i) => {
    inp.addEventListener('input', () => { const v = cleanCode(inp.value); if (v.length > 1) { v.split('').forEach((c, j) => { if (ins[i + j]) ins[i + j].value = c; }); } else inp.value = v; const nx = ins.find((x) => !x.value); (nx || ins[3]).focus(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !inp.value && i > 0) ins[i - 1].focus(); if (e.key === 'Enter') go(); });
  });
  const go = () => { const c = cleanCode(ins.map((x) => x.value).join('')); if (c.length !== 4) { (ins.find((x) => !x.value) || ins[0]).focus(); return; } el.remove(); onJoin(c); };
  el.querySelector('[data-k=go]').onclick = go;
  el.querySelector('[data-k=new]').onclick = () => { el.remove(); onCreate(); };
  el.querySelector('[data-k=x]').onclick = () => { el.remove(); back?.(); };
  ins[0].focus();
  return el;
}
