// K782（kaito 12/06 音の要件書 docs/kaito_sound_1206.md・K750/K749 の広げ）：
//   ①話者の役割（8章）：大将・侍大将・組頭・使番・足軽で、言う事と声の出どころ・高さを分ける
//   ②字幕は大事な台詞だけ（30章）：話者名・所属・台詞（例：使番・織田方「左翼、崩れました！」）。兵の力み・ざわめき・遠い声は出さない
//   ③戦ごとの音の型（37・38章）：稲生・森部・墨俣・金ヶ崎・野田福島・宇佐山（志賀）・比叡山・刀根坂・本能寺
//   ④曲を止める場面（27章）：本能寺の最期・比叡山の戦後・大将の討死（曲を切っていても戦況は音と声で分かる）
// 兵や形は足さない。音は今ある sfx の名だけ（外の素材は足していない）。?k782=0 で前の鳴り方・出し方へ戻る。
import { shimeOver } from './shime_1231.js';
import { sfx, withPan, musicDip, stopMusic } from './audio.js';
import { isEn, tr } from './i18n.js';
import { shownText } from './person_label.js';
import { KASANARI } from './settings.js';

const ON = typeof location === 'undefined' || !/[?&]k782=0(&|$)/.test(location.search);
export const k782On = () => ON;
// 確かめの記録（k782_probe.js が読む。遊びでは使わない）
export const k782Stat = { subs: [], roles: {}, prof: {}, hush: [], log: [] };   // log：[戦の秒, 語数, 出す秒, 前の字幕を切り上げた残り秒]（12/23 F75・k516_subtitle_collide.mjs が読む）

// ---------------- ① 話者の役割（8章） ----------------
// 名の札（話し手）と言葉から役を決める。大将＝全体の大事な下知／侍大将＝部隊の戦術／組頭＝まわりの即時の行動／使番＝遠くの戦況／足軽＝気持ち・発見
const TAISHO_T = /全軍|本陣を移|追撃は無用|まだ動くな|ここで敵を受け|退き口を守|皆の者|者ども|天下|是非に及ばず/;
const SAMURAI_T = /左翼を|右翼を|鉄砲を二|槍衾を作|後詰を|押し込め|備を|一番備|二番備|先手を/;
const KUMI_T = /槍を揃え|間を詰め|列を崩すな|一人で出るな|右を守れ|左を守れ|旗から離れるな|構えよ|穂先|腰を落とせ|かかれ|押せ/;
export function roleOf(sp, text) {
  const s = String(sp || ''), t = String(text || '');
  if (/使番|伝令|母衣/.test(s)) return '使番';
  if (/組頭|小頭|足軽頭|鉄砲頭|弓頭/.test(s)) return '組頭';
  if (/足軽|^兵|若い|雑兵/.test(s)) return '足軽';
  if (TAISHO_T.test(t)) return '大将';
  if (SAMURAI_T.test(t)) return '侍大将';
  if (!s) return KUMI_T.test(t) ? '組頭' : '足軽';
  return '武将';
}
// 声の束（名の無い兵の声）の役：voice_tags の札から。高さと出どころを役で分ける（同じ録音でも一人の組頭が全部を言わない）
//   TSUKAIBAN＝自分の後ろ十四m から駆け込む・少し高く速く／KUMIGASHIRA＝一番近い味方の兵から・低く強く／
//   ASHIGARU_YOUNG＝高く／ASHIGARU＝近くの味方の兵から・揺らす
export function barkVoice(rt, tag) {
  const P = rt.player?.u, role = tag?.speaker || 'ASHIGARU';
  k782Stat.roles[role] = (k782Stat.roles[role] || 0) + 1;
  if (!ON || !P) return null;
  if (role === 'TSUKAIBAN') { const y = rt.player.yaw || 0; return { pos: { x: P.pos.x - Math.sin(y) * 14, y: P.pos.y, z: P.pos.z - Math.cos(y) * 14 }, rate: 1.04 }; }
  const rate = role === 'KUMIGASHIRA' ? 0.92 : role === 'ASHIGARU_YOUNG' ? 1.1 : role === 'SAMURAI' ? 0.95 : 0.98 + Math.random() * 0.08;
  let best = null, bd = role === 'KUMIGASHIRA' ? 20 : 14;
  rt.army?.forNear?.(P.pos.x, P.pos.z, bd, (u) => {
    if (!u.alive || u.isPlayer || u.team !== P.team || u.civ || u.isStruct) return;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d < bd && d > 1.2) { bd = d; best = u; }
  });
  return { pos: best ? best.pos : P.pos, rate };
}

// ---------------- ② 字幕（30章） ----------------
// 出す：使番の報告・大将と侍大将の下知・任務と戦況の変わり目（崩れ・援軍・討死・退却・門の破れ）
// 出さない：力みの短い声・兵のざわめき・遠い声・甲冑や足音
const IMPORTANT_T = /任務|下知|退け|退却|引け|進め|かかれ|掛かれ|守れ|援軍|新手|後詰|崩れ|討死|討たれ|討ち取|囲ま|城門|門が|本陣|敵勢|伏兵|攻めよ|待て|放て|渡れ|火を/;
export function subtitleWorthy(sp, text) {
  const t = String(text || '').replace(/[「」]/g, '');
  if (t.replace(/[！？。、…ッっー\s]/g, '').length < 4) return false;   // 力み（「ッ！」「ハッ！」）は出さない
  const role = roleOf(sp, t);
  if (role === '使番' || role === '大将' || role === '侍大将') return true;
  if (role === '足軽') return false;
  return IMPORTANT_T.test(t);
}
function factionOf(rt, sp, role) {
  const S = rt.def?.sides; if (!S) return '';
  let team = rt.player?.u?.team ?? 0;
  if (role !== '使番' && sp) {
    if ((rt.def.foeNames || []).some((n) => sp.includes(n))) team = 1 - team;
    else for (const u of rt.army?.units || []) if (u.name && (u.name === sp || u.name.endsWith(sp))) { team = u.team; break; }
  }
  // おかしい所 132・158・171・232・336・447・562・601・622・715（12/16 Kaito）：字幕の話し手に「・織田方」「・織田・徳川方」と味方の所属まで付き長かった。
  //   「今川の兵」にも織田方が付いた（敵の家の名を見ていなかった）→ 敵の家の名を含む話し手は敵方に数え、所属は敵の時だけ付ける（?k_sidefoe=0 で前）
  if (K_SIDEFOE) {
    const me = rt.player?.u?.team ?? 0;
    // 「組頭」「足軽」などの名の無い役は、敵の組頭（名の終わりが同じ）に当たって敵方にされていた（雑賀 32秒「組頭・雑賀衆『杭に縄を掛けよ』」）。「敵の」が付く時だけ敵
    if (sp && /^(組頭|足軽|使番|侍大将|物頭|見張り|兵|旗本|小姓|組の者)$/.test(sp.trim())) team = me;
    if (sp && /^敵の/.test(sp.trim())) team = 1 - me;
    if (role !== '使番' && sp && team === me) {
      const fs = sideLabel(String((me === 0 ? S.b : S.a)?.name || '')).replace(/方$/, '');
      if (fs && fs.length >= 2 && fs.split('・').some((h) => h.length >= 2 && sp.includes(h))) team = 1 - me;
    }
    if (team === me) return '';
  }
  const side = team === 0 ? S.a : S.b, n = String(side?.name || '').replace(/[（(][^）)]*[）)]/g, '').trim();
  // 「織田軍（明智の手）」→ 織田方・「織田・徳川の軍」→ 織田・徳川方
  if (!K969) return !n ? '' : /方$/.test(n) ? n : n.replace(/(の)?軍(勢)?$/, '').replace(/の$/, '') + '方';
  return sideLabel(n);
}
// おかしい所 969（12/09 クラウドか）：sides の名に将の名や人数が付くと「豊臣方 宮部継潤方」「織田軍 約三万方」、
//   「〜勢」「水軍」「東軍」は「羽柴勢方」「毛利水方」「東方」になっていた。所属は家の名＋方（衆はそのまま）だけにする。?k969=0 で前
const K_SIDEFOE = typeof location === 'undefined' || !/[?&]k_sidefoe=0(&|$)/.test(location.search);
const K969 = typeof location === 'undefined' || !/[?&]k969=0(&|$)/.test(location.search);
export function sideLabel(name) {
  let n = String(name || '').replace(/[（(][^）)]*[）)]/g, '').trim().split(/[\s　]+/)[0] || '';
  if (!n) return '';
  const tz = n.match(/[東西]軍/); if (tz) return tz[0];             // 東軍・追う東軍・東軍の軍 → 東軍
  if (/方$/.test(n)) return n;                                    // 徳川・織田方・福谷城の今川方・臼井城の城方
  const hou = n.split('・').find((s) => /.方$/.test(s));
  if (hou && !/の/.test(hou)) return hou;                        // 徳川方・奥平勢 → 徳川方
  if (/衆$/.test(n)) return n.split('の').pop();                  // 雑賀衆・比自山の伊賀衆 → 伊賀衆
  const core = n.replace(/の?(水軍|軍勢|軍|勢)$/, '');
  if (core.length < 2) return n;                                  // 東軍・西軍はそのまま
  const parts = core.split(/[のと]/);                             // 酒井忠次の別働隊・長尾景虎と関東の諸将・織田の殿 → 家の名
  let head = parts[0].replace(/ら$/, '');                          // 佐竹・蘆名らの連合 → 佐竹・蘆名
  if (parts.length > 1) head = head.replace(/・[^・]$/, '');       // 越前一向一揆・木の芽峠 → 越前一向一揆
  if (head.length < 2 || head === '自分') return '';
  return /[方手]$/.test(head) ? head : head + '方';                // 上杉方の白石城兵 → 上杉方・寄せ手
}
const F75SUB = typeof location !== 'undefined' && /[?&]f75sub=1/.test(location.search);
// 12/30 K1756-82（文句表 森部 t22「使番の台詞でかぎかっこが二重になって崩れる」）：字幕は「話者「台詞」」と外を「」で包む。
//   台詞の中に下知の引用「…」がある時（使番「源八殿の下知じゃ。「渡れ」」）、前は終わりの」だけを外して「の数が合わずに崩れていた。
//   外の一対だけを外し、中の「」は『』に替える（全戦の字幕が通る一か所。?k1756kagi=0 で前）
const K1756KAGI = typeof location === 'undefined' || !/[?&]k1756kagi=0(&|$)/.test(location.search);
export function subQuote(line) {
  if (!K1756KAGI) return line.replace(/^「|」$/g, '');
  const s = /^「[^「」]*」$/.test(line) ? line.slice(1, -1) : line;
  return s.replace(/「/g, '『').replace(/」/g, '』');
}
// 12/27 F75（?f75sub667=1・既定切・英語・幅 874 以下）：箱が右上の任務の札（#h-prog）に被らないようにする（f75sub667Place）
const F75SUB667 = typeof location !== 'undefined' && /[?&]f75sub667=1/.test(location.search);
let el = null, hideTimer = 0, shownAt = -99, shownPri = 0, shownUntil = -99, shownMin = -99, holdTimer = 0;
const lastSaid = new Map();
function box() {
  if (el && el.isConnected) return el;
  if (typeof document === 'undefined') return null;
  el = document.createElement('div');
  el.id = 'k782sub'; el.setAttribute('aria-live', 'polite');
  // 画面の下の端の一行だけ（戦場の三分の二は空ける）。字 16px・下地との対比 4.5:1 以上・押せない
  Object.assign(el.style, { position: 'fixed', left: '50%', bottom: 'calc(max(13vh, 68px) + env(safe-area-inset-bottom, 0px))', transform: 'translateX(-50%)', maxWidth: 'min(86vw, 640px)',
    padding: '5px 14px', background: 'rgba(12,10,8,.74)', color: '#f5efe2', font: '600 16px/1.45 "Hiragino Mincho ProN", "Yu Mincho", serif', borderRadius: '6px',
    pointerEvents: 'none', zIndex: 40, opacity: '0', transition: 'opacity .25s', textAlign: 'center', whiteSpace: 'normal' });
  // 12/25 F75（?f75sub=1・英語だけ）：left:50% の fixed は幅が画面の半分までに縮む（667 で 334px・874 で 437px）ので、max-width の 86vw に届かず英文が三行になる。幅は中身の分まで・最大は画面の 72%（右下の釦に被らない上限）
  if (F75SUB && isEn()) Object.assign(el.style, { width: 'max-content', maxWidth: 'min(72vw, 600px)' });   // 置き場は showSub が釦・札の上へ上げる（f75subLift）
  // ?try=1（テスター B26・三方ヶ原）：横の指の画面で、伝令の長い台詞の箱が右下の「刀へ」の釦に重なった。箱を少し左へ寄せ、幅を釦の手前までにする。?k1435sub=0 で前。英語の広げた字幕（?f75sub=1）は釦の上へ上げるので、そちらが効く時は寄せない
  if (!(F75SUB && isEn()) && typeof location !== 'undefined' && /[?&]try=1/.test(location.search) && !/[?&]k1435sub=0/.test(location.search) && window.matchMedia?.('(pointer: coarse) and (orientation: landscape)').matches)
    Object.assign(el.style, { left: 'calc(47% - env(safe-area-inset-right, 0px) / 2)', boxSizing: 'border-box', width: 'max-content', maxWidth: 'calc(52vw - env(safe-area-inset-right, 0px))' });
  document.body.appendChild(el);
  return el;
}
// 12/25 F75（?f75sub=1・英語だけ）：広げた字幕が武器の釦の列（#wpn-icons）・命の札に被さらないよう、箱を釦の列の上へ置く（押せる所を隠さない）。
//   釦の列が出ていない間は、出た時の高さ（下から約 162px）の上に置く＝出入りで字幕が跳ねない
function f75subLift(b) {
  if (!(F75SUB && isEn()) || typeof document === 'undefined') return;
  const w = document.getElementById('wpn-icons'), q = w && w.getBoundingClientRect();
  const topOff = q && q.height > 0 ? innerHeight - q.top : 162;
  b.style.bottom = `calc(${Math.round(topOff + 8)}px + env(safe-area-inset-bottom, 0px))`;
}
// 12/25 kasanari：字幕（画面の半分の幅・丸より手前）が右下の持ち替えの丸に乗った。丸に掛かる時だけ、左右の丸と待ちの輪の間へ寄せる（狭すぎる時は丸の上へ）。
//   測るのは字幕を出した時だけ（毎コマではない）。?kasanari=0 で前
const K1916H = !/[?&]k1916h=0(&|$)/.test(globalThis.location?.search || '');
function subDodge(b) {
  if (!KASANARI || typeof document === 'undefined') return;
  const s = b.style, o = b._ks0 || (b._ks0 = { width: s.width, maxWidth: s.maxWidth, bottom: s.bottom });
  if (b._ks) { b._ks = false; s.boxSizing = ''; s.left = '50%'; s.width = o.width; s.maxWidth = o.maxWidth; if (!(F75SUB && isEn())) s.bottom = o.bottom; }
  const r = b.getBoundingClientRect(), tbs = document.querySelectorAll('#tc:not([hidden]) button.tb:not([hidden])');
  if (!r.width) return;
  const hit = (q) => q.width > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
  const boxes = [...tbs].map((e) => e.getBoundingClientRect());
  // K1916：真ん中の長押しの丸（働きの釦）に乗る時は、その上へ上げる。?k1916h=0 で前
  if (K1916H && !boxes.some(hit)) for (const e of document.querySelectorAll('#prompt button[data-work]')) { const q = e.getBoundingClientRect(); if (hit(q)) { b._ks = true; s.bottom = `${Math.round(innerHeight - q.top + 8)}px`; return; } }
  if (!boxes.some(hit)) return;
  const st = document.querySelector('#tc .stick.idle:not([hidden])');
  if (st) boxes.push(st.getBoundingClientRect());
  let l = 8, rt = innerWidth - 8, top = innerHeight;
  for (const q of boxes) {
    if (!(q.width > 0 && q.top < r.bottom && q.bottom > r.top)) continue;
    top = Math.min(top, q.top);
    if (q.left + q.right < innerWidth) l = Math.max(l, q.right + 8); else rt = Math.min(rt, q.left - 8);
  }
  b._ks = true;
  if (rt - l < 220) { s.bottom = `${Math.round(innerHeight - top + 8)}px`; return; }
  const w = Math.min(Math.ceil(r.width), Math.floor(rt - l));
  s.boxSizing = 'border-box'; s.width = w + 'px'; s.maxWidth = w + 'px';
  s.left = Math.round(Math.max(l + w / 2, Math.min(rt - w / 2, innerWidth / 2))) + 'px';
}
// 12/27 F75（?f75sub667=1・既定切・英語・幅 874 以下）：丸へ寄せた後の箱が任務の札に被る時だけ動かす。①札の左の空きが 300px 以上なら、箱をそこへ収める（左に寄せ・幅を札の手前まで）
//   ②狭ければ、箱の上の端を札の下の端より下へ置く（命の札・人数の上までで止める）。長い引用は 3 行まで許す。出す前の位置へ戻すのは f75sub667Reset
function f75sub667Reset(b) {
  if (!b._f67) return;
  b._f67 = false; const s = b.style; s.left = '50%'; s.width = 'max-content'; s.maxWidth = 'min(72vw, 600px)'; s.boxSizing = '';
}
function f75sub667Place(b) {
  if (!F75SUB667 || !(F75SUB && isEn()) || typeof document === 'undefined' || innerWidth > 874) return;
  const c = document.getElementById('h-prog'), q = c && c.getBoundingClientRect(), r = b.getBoundingClientRect();
  if (!q || q.width < 6 || q.height < 6 || !(q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top)) return;
  const s = b.style, room = Math.floor(q.left - 16);
  b._f67 = true;
  if (room >= 300) {
    s.boxSizing = 'border-box'; s.width = Math.min(Math.ceil(r.width), room) + 'px'; s.maxWidth = room + 'px'; s.left = Math.round(8 + Math.min(Math.ceil(r.width), room) / 2) + 'px';
    return;
  }
  const r2 = b.getBoundingClientRect();
  s.bottom = Math.max(70, Math.round(innerHeight - (q.bottom + 6) - r2.height)) + 'px';
}
export function hideSub() { if (el) el.style.opacity = '0'; clearTimeout(hideTimer); clearTimeout(holdTimer); }
export function showSub(rt, sp, text, held, force) {
  if (!ON || !rt || rt.over && !shimeOver(rt, sp, text) || rt.def?.town || rt.def?.dojo) return false;
  text = String(text || '').trim(); if (!text || (!force && !subtitleWorthy(sp, text))) return false;   // force＝?f91sub の名場面の台詞（f91_sub.js）
  const now = rt.t || 0, role = roleOf(sp, text), pri = role === '使番' || role === '大将' ? 2 : 1;
  // 同じ文は八秒に一度・前の字幕が出て一秒半の内は、より大事な物だけ差し替える（画面の知らせは一つ）
  if ((lastSaid.get(text) ?? -99) + 8 > now) return false;
  if (!force && now - shownAt < 1.5 && pri <= shownPri) return false;   // force＝?f91sub の名場面の台詞は前の字幕の直後でも差し替えて出す
  // 12/23 F75（?f75sub=1）：前の字幕が「語数÷3 秒」読まれる前に、大事でない次が来たら、最大 2 秒だけ待たせる（待つ間に新しい物が来たらそれに替える）
  if (F75SUB && isEn() && !held && pri < 2 && now < shownMin) { clearTimeout(holdTimer); holdTimer = setTimeout(() => { holdTimer = 0; showSub(rt, sp, text, true); }, Math.min(2, shownMin - now) * 1000); return true; }
  const b = box(); if (!b) return false;
  lastSaid.set(text, now); shownAt = now; shownPri = pri;
  let who = (shownText(sp || '') || '').replace(/（[ぁ-ゖー]+）/g, ''), fac = factionOf(rt, sp, role), line = shownText(text);
  if (isEn()) { who = tr(who); fac = tr(fac); line = tr(line); if (/[぀-ヿ一-鿿]/.test(who + fac + line)) return false; }   // 英語の画面に日本語を混ぜない
  const head = [who, fac].filter(Boolean).join(isEn() ? ', ' : '・');
  b.textContent = head ? (isEn() ? (/[?&]f62typo=1/.test(location.search) ? `${head}: “${line}”` : `${head}: "${line}"`) : `${head}「${subQuote(line)}」`) : line;
  f75sub667Reset(b);
  f75subLift(b);
  subDodge(b);
  f75sub667Place(b);
  b.style.opacity = '1';
  clearTimeout(hideTimer);
  // 12/23 F75（?f75sub=1・既定は前のまま）：英語は一秒 3 語ほどで読めるよう、語数で長く出す（日本語は今のまま）。字が多い所は最大 9 秒
  const dur = isEn() && F75SUB ? Math.min(9, Math.max(2.4, 1 + (head + ' ' + line).split(/\s+/).length / 2.8)) : Math.min(4.5, Math.max(2.2, 1 + line.length * 0.11));
  if (k782Stat.log.length < 600) k782Stat.log.push([Math.round(now * 10) / 10, (head + ' ' + line).split(/\s+/).length, Math.round(dur * 10) / 10, Math.max(0, Math.round((shownUntil - now) * 10) / 10)]); shownUntil = now + dur; shownMin = now + Math.min(dur, (head + ' ' + line).split(/\s+/).length / 3);
  hideTimer = setTimeout(hideSub, dur * 1000);
  if (k782Stat.subs.length < 120) k782Stat.subs.push([Math.round(now), role, b.textContent]);
  return true;
}

// ---------------- ③ 戦ごとの音の型（37・38章）・④ 曲を止める（27章） ----------------
// 段：0 CALM 1 ALERT 2 APPROACH 3 CHARGE 4 CONTACT 5 HEAVY 6 COLLAPSE 7 ROUT 8 AFTERMATH（sound_front の STATES と同じ）
const CALMISH = (s) => s <= 1, MOVING = (s) => s >= 2 && s <= 3, FIGHT = (s) => s >= 4 && s <= 5, BROKEN = (s) => s === 6 || s === 7;
// loops：[いつ鳴らすか(段, 側), 間の秒[最小, 最大], 音の名, 大きさ, 向き('rand'|'left'|'right'|'rear'|'front')]
const PROFILES = {
  // 稲生：大軍の群れより人の近さ（遠い音を下げる）。柴田隊が寄せる時に重い足音と槍の柄
  inou: { farK: 0.55, loops: [[(s) => MOVING(s), [4, 7], 'tramp', 0.45, 'front'], [(s) => MOVING(s) || FIGHT(s), [3, 6], 'shaftContact', 0.35, 'front'], [(s) => FIGHT(s), [5, 9], 'soldierBreath', 0.4, 'rand']] },
  // 森部：川・湿地・泥・浅瀬を渡る水音。雨なら泥が増える
  moribe: { loops: [[(s) => s >= 2 && s <= 7, [5, 9], 'wade', 0.4, 'rand'], [(s) => s >= 2 && s <= 7, [4, 8], 'stepMud', 0.35, 'rand'], [(s) => CALMISH(s), [7, 12], 'wade', 0.2, 'front']] },
  // 墨俣：木材・槌・杭・人足。敵が寄ると築城の音が止まり、柵を叩く音に替わる
  sunomata: { loops: [[(s) => CALMISH(s), [2.2, 4.5], 'gateMallet', 0.35, 'rand'], [(s) => CALMISH(s), [5, 9], 'wood', 0.3, 'rand'], [(s) => FIGHT(s) || s === 3, [6, 10], 'gateBash', 0.4, 'front']] },
  // 金ヶ崎の退き口：荒い息・走る甲冑・追撃の騎馬が後ろから・殿の戦いが後ろで続く
  kanegasaki: { farK: 0.8, loops: [[(s) => s >= 2 && s <= 7, [8, 13], 'hooves', 0.45, 'rear'], [(s) => s >= 3 && s <= 7, [5, 8], 'farClash', 0.4, 'rear'], [(s) => s >= 2 && s <= 7, [5, 8], 'soldierBreath', 0.45, 'rand'], [(s) => s >= 2 && s <= 7, [6, 10], 'kozane', 0.35, 'rand']] },
  // 野田・福島：泥・川・砦・鉄砲。遠くの本願寺の鉄砲。崩れ・退きでは江口の渡しの水音が強く
  nodafukushima: { loops: [[(s) => FIGHT(s), [12, 20], 'far', 0.5, 'right'], [(s) => s >= 2, [6, 10], 'stepMud', 0.3, 'rand'], [(s) => BROKEN(s), [3, 5], 'wade', 0.6, 'rear']] },
  // 宇佐山（志賀）：山道・息切れ・浅井朝倉が三方から寄せる足音（左右からも）
  shiga: { farK: 1.15, loops: [[(s) => MOVING(s) || FIGHT(s), [7, 11], 'tramp', 0.45, 'left'], [(s) => MOVING(s) || FIGHT(s), [7, 11], 'tramp', 0.45, 'right'], [(s) => s >= 2 && s <= 7, [6, 10], 'soldierBreath', 0.4, 'rand']] },
  // 比叡山：鐘・読経・火・木造・山風。ふつうの勝ち鬨は抑え、戦後は火と風だけ（曲も止める）
  hieizan: { noFoeToki: true, hushAftermath: true, loops: [[(s) => CALMISH(s) || MOVING(s), [18, 28], 'bell', 0.4, 'front'], [(s) => CALMISH(s), [22, 34], 'dokyo', 0.4, 'front'], [(s) => s >= 4, [9, 15], 'fireSpread', 0.35, 'rand'], [(s) => s === 8, [8, 14], 'fireSpread', 0.3, 'rand']] },
  // 刀根坂：逃げる朝倉を追う山道・息切れ・殿の槍。敵が遠ざかると声が薄くなる
  tonezaka: { loops: [[(s) => s >= 2 && s <= 7, [5, 8], 'soldierBreath', 0.45, 'rand'], [(s) => s >= 3, [7, 11], 'stepRock', 0.4, 'front'], [(s) => s === 7, [4, 7], 'shaftContact', 0.35, 'front']] },
  // 本能寺：木床・障子・火・近い鉄砲・縁側を走る足音。大軍の群れは室内に入れない（audio の室内の型）。信長の最期は曲を止める
  honnoji: { hushEnd: true, loops: [[(s) => s >= 2 && s <= 7, [3, 5], 'stepWood', 0.45, 'rand'], [(s) => FIGHT(s), [9, 14], 'fireSpread', 0.35, 'rand'], [(s) => s >= 2 && s <= 7, [10, 16], 'doorSlam', 0.3, 'rand']] },
};
const PAN = { left: -0.75, right: 0.75, rear: 0, front: 0 };
export function k782Profile(rt) {
  const id = [rt.def?.id, rt.def?.key, rt.battleId].find((k) => k && PROFILES[k]);
  const P = ON && id ? PROFILES[id] : null;
  const stat = k782Stat.prof = { id: id || '', n: {}, hush: 0 };
  hideSub(); lastSaid.clear(); shownAt = -99;
  if (!P) return { farK: 1, noFoeToki: false, tick() {}, id: '' };
  const due = P.loops.map((l) => l[1][0] * Math.random());
  let hushed = false;
  return {
    id, farK: P.farK || 1, noFoeToki: !!P.noFoeToki,
    tick(dt, st, audible) {
      // 27章：本能寺の終わり（勝ち負けどちらも）・比叡山の戦後は曲を止める
      if (!hushed && ((P.hushEnd && rt.over) || (P.hushAftermath && (st === 8 || rt.aftermath)))) { hushed = true; stopMusic(3); stat.hush++; k782Stat.hush.push([Math.round(rt.t || 0), id]); }
      if (!audible || rt.over || (rt.prelude && rt.prelude !== 'done')) return;
      for (let i = 0; i < P.loops.length; i++) {
        const [when, [a, b], name, vol, dir] = P.loops[i];
        due[i] -= dt; if (due[i] > 0) continue;
        due[i] = a + Math.random() * (b - a);
        if (!when(st)) continue;
        // 後ろの音は少しこもらせた代わりに小さく（両の口で同じ大きさ＝前後の区別は HRTF の無い所では声で補う）
        const pan = dir === 'rand' ? (Math.random() * 2 - 1) * 0.8 : PAN[dir];
        withPan(pan, () => sfx(name, vol * (dir === 'rear' ? 0.8 : 1)));
        stat.n[name] = (stat.n[name] || 0) + 1;
      }
    },
  };
}
// 27章：大将の討死・大きな負けでは曲を止める（今の 0.12 の下げに加えて、十二秒は戻さない）
export function hushMusic(rt, why, sec = 12) { if (!ON) return; musicDip(0.02, sec); k782Stat.hush.push([Math.round(rt?.t || 0), why]); }
