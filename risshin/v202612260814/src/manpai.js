// 満杯の端末（廿九 ⑭・docs/status/jpjoy/manpai_shirase.md）：記録が書けない事を知らせ、「残る」と言う字を本当の字にする。?manpai=0 で前。
//   state.js の save/load/migrate は触らず、書けたかは外から読んで確かめる。試しに書くのは自分の鍵一つだけで、すぐ消す。
import { addEn } from './i18n.js';
import { S } from './settings.js';

const ON = !(typeof location !== 'undefined' && /[?&]manpai=0(&|$)/.test(location.search || ''));
const PROBE = 'risshin-manpai-probe';
const SAVE = 'sengoku-risshin-save-v1';   // state.js の保存の鍵（読むだけ）
const ONLINE = 'risshin_online_v1';       // online/house.js の鍵（読むだけ）

// 字は「満杯・端末の設定・原因が分からない」の三通り（cause() が見分ける）
const L = (full, off, unknown) => {
  const t = { full, off, unknown };
  addEn(Object.values(t));
  return (why = cause()) => t[why][0];
};
export const titleLine = L(['この端末は空き容量が無く、記録が残りません', 'No free space on this device. Progress won’t be saved.'],
  ['この端末の設定では記録を残せません', 'This device’s settings don’t allow saving.'], ['この端末では記録を残せません', 'This device can’t save your progress.']);
const newLine = L(['空き容量が無いので、進みは残りません。', 'No free space, so your progress won’t be saved.'],
  ['この端末の設定では、進みは残りません。', 'This device’s settings mean your progress won’t be saved.'], ['記録を残せないので、進みは残りません。', 'Saving isn’t possible, so your progress won’t be saved.']);
export const toyoLine = L(['空き容量が無く、この登用は記録に残りません。', 'No free space. These recruits are not saved.'],
  ['この端末の設定では、この登用は記録に残りません。', 'Because of this device’s settings, these recruits are not saved.'], ['この登用は記録に残りません。', 'These recruits are not saved.']);
export const cpLine = L(['途中の保存ができませんでした。空き容量を確かめてください', 'Couldn’t save partway. Check your free space.'],
  ['途中の保存ができませんでした。端末の設定を確かめてください', 'Couldn’t save partway. Check your device settings.'], ['途中の保存ができませんでした', 'Couldn’t save partway.']);
const leaveCp = L(['また出陣すると、途中から続けられます。ただし空き容量が無く、閉じると記録が消えることがあります。', 'March again to continue from partway. But there’s no free space, so your record may be lost when you close the game.'],
  ['また出陣すると、途中から続けられます。ただしこの端末の設定では、閉じると記録が消えることがあります。', 'March again to continue from partway. But with this device’s settings, your record may be lost when you close the game.'],
  ['また出陣すると、途中から続けられます。ただし閉じると記録が消えることがあります。', 'March again to continue from partway. But your record may be lost when you close the game.']);
const LEAVE_CP_ONLY = 'また出陣すると、途中から続けられます。ただし閉じると途中の分は消えます。城下までの記録は残ります。';
addEn([[LEAVE_CP_ONLY, 'March again to continue from partway. But that point is lost when you close the game. Your castle town record is kept.']]);
const leave = L(['この戦の進み具合は消えます。空き容量が無く、城下までの記録も保存できていません。', 'Progress in this battle is lost. No free space, so your castle town record isn’t saved either.'],
  ['この戦の進み具合は消えます。この端末の設定では、城下までの記録も保存できていません。', 'Progress in this battle is lost. Because of this device’s settings, your castle town record isn’t saved either.'],
  ['この戦の進み具合は消えます。城下までの記録も保存できていません。', 'Progress in this battle is lost. Your castle town record isn’t saved either.']);
const town = L(['空き容量が無く、城下までの記録は保存できていません。', 'No free space, so your castle town record isn’t saved.'],
  ['この端末の設定では、城下までの記録は保存できていません。', 'Because of this device’s settings, your castle town record isn’t saved.'],
  ['城下までの記録は保存できていません。', 'Your castle town record isn’t saved.']);
const retry = L(['この戦で得た戦功は消えます。空き容量が無く、城下までの記録も保存できていません。', 'Merit earned in this battle will be lost. No free space, so your castle town record isn’t saved either.'],
  ['この戦で得た戦功は消えます。この端末の設定では、城下までの記録も保存できていません。', 'Merit earned in this battle will be lost. Because of this device’s settings, your castle town record isn’t saved either.'],
  ['この戦で得た戦功は消えます。城下までの記録も保存できていません。', 'Merit earned in this battle will be lost. Your castle town record isn’t saved either.']);
const STAGE = { full: ['空き容量が無く、', 'No free space, so your castle town record isn’t saved.'], off: ['この端末の設定では、', 'Because of this device’s settings, your castle town record isn’t saved.'], unknown: ['', 'Your castle town record isn’t saved.'] };
addEn(Object.values(STAGE).map(([ja, en]) => [new RegExp(`^！ (.+)の途中で止まりました。${ja}城下の記録は保存できていません。もう一度お試しください。$`), (m, t) => `! ${t(m[1])} stopped partway. ${en} Please try again.`]));
const wear = L(['空き容量が無く、着られませんでした', 'No free space, so it wasn’t put on.'],
  ['この端末の設定では記録を残せず、着られません', 'This device’s settings don’t allow saving, so it wasn’t put on.'], ['記録を残せず、着られませんでした', 'Couldn’t save, so it wasn’t put on.']);
const unwear = L(['空き容量が無く、外せませんでした', 'No free space, so it wasn’t taken off.'],
  ['この端末の設定では記録を残せず、外せません', 'This device’s settings don’t allow saving, so it wasn’t taken off.'], ['記録を残せず、外せませんでした', 'Couldn’t save, so it wasn’t taken off.']);
const gift = L(['空き容量が無く、受け取れませんでした', 'No free space, so the reward wasn’t received.'],
  ['この端末の設定では記録を残せず、受け取れません', 'This device’s settings don’t allow saving, so the reward wasn’t received.'], ['記録を残せず、受け取れませんでした', 'Couldn’t save, so the reward wasn’t received.']);
const lostZukan = L(['空き容量が無く、図鑑と実績は残りません', 'No free space. Encyclopedia and achievements won’t be saved.'],
  ['この端末の設定では、図鑑と実績は残りません', 'This device’s settings don’t allow saving the encyclopedia or achievements.'], ['図鑑と実績を残せません', 'Encyclopedia and achievements can’t be saved.']);
const lostMarks = L(['空き容量が無く、勝った戦の印は残りません', 'No free space. Victory marks won’t be saved.'],
  ['この端末の設定では、勝った戦の印は残りません', 'This device’s settings don’t allow saving victory marks.'], ['勝った戦の印を残せません', 'Victory marks can’t be saved.']);
const trade = L(['空き容量が無く、交換できませんでした', 'No free space, so the exchange wasn’t made.'],
  ['この端末の設定では記録を残せず、交換できません', 'This device’s settings don’t allow saving, so the exchange wasn’t made.'], ['記録を残せず、交換できませんでした', 'Couldn’t save, so the exchange wasn’t made.']);
// 諸大名戦の報い（online/match_link.js）：預かって、書けるようになったら付ける
const npcHeld = L(['空き容量が無く、報いを残せません。閉じずに空けば受け取れます', 'Storage full: rewards not saved yet. Free space, keep the game open.'],
  ['この端末の設定では、この戦の報いは残っていません。', 'This device’s settings stop these rewards from being saved.'], ['この戦の報いは、まだ残っていません。', 'Rewards from this battle aren’t saved yet.']);
const npcNoBox = L(['空き容量が無く、この戦の報いは残りません。', 'No free space, so rewards from this battle won’t be saved.'],
  ['この端末の設定では、この戦の報いは残りません。', 'Because of this device’s settings, rewards from this battle won’t be saved.'], ['この戦の報いは残りません。', 'Rewards from this battle won’t be saved.']);
export const heldLine = () => (ON ? npcHeld() : '');
export const noBoxLine = () => (ON ? npcNoBox() : '');
export const tradeLine = () => (ON ? trade() : '');
export const wearLine = () => (ON ? wear() : '');
export const unwearLine = () => (ON ? unwear() : '');
export const giftLine = () => (ON ? gift() : '');

// 読めない・使えない（私的な窓など）時も投げない
const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
// あと n 字が書けるか（書いて・読み戻して・消す）。日本語の字で試す（保存の中身と同じ幅で数えさせる）
export function room(n) {
  let ok = false;
  try { localStorage.setItem(PROBE, '字'.repeat(n)); ok = localStorage.getItem(PROBE)?.length === n; } catch (e) { ok = false; }
  try { localStorage.removeItem(PROBE); } catch (e) { /* 消せなくてもよい */ }
  return ok;
}
// 書けない訳：'full'＝満杯／'off'＝端末の設定（読めない・何も持てない）／'unknown'。書けなかった後に呼ぶ
export function cause() {
  try { localStorage.getItem(PROBE); } catch (e) { return 'off'; }
  try {
    localStorage.setItem(PROBE, '字');
    try { localStorage.removeItem(PROBE); } catch (e) { /* 消せなくてもよい */ }
    return 'full';   // 小さい字は入る端末
  } catch (e) {
    try {
      if (localStorage.length === 0) return 'off';   // 古い iOS の私的な窓（容量0でも QuotaExceededError）など
      if (e?.name === 'QuotaExceededError' || e?.name === 'NS_ERROR_DOM_QUOTA_REACHED') return 'full';
      return e?.name === 'SecurityError' ? 'off' : 'unknown';
    } catch (e2) { return 'unknown'; }
  }
}
const slotKey = (slot) => SAVE + (slot ? `-s${slot}` : '');

// この枠の「次の保存」が通りそうか。save は先に今の記録を -bak へ写すので、その増える分に、一戦分の伸び（記録が無ければ初めの一つ分）を足して試す
export function canSaveNext(slot) {
  if (!ON) return true;
  const cur = get(slotKey(slot))?.length || 0, bak = get(slotKey(slot) + '-bak')?.length || 0;
  return room(cur ? Math.max(0, cur - bak) + 512 : 1024);
}
// この記録（text）は残るか：もう書けていれば true。まだなら、save が要る分だけ空きがあるか
export function recordKept(slot, text) {
  if (!ON) return true;
  const cur = get(slotKey(slot));
  if (cur === text) return true;
  if (cur == null) return room(text.length);
  const bak = get(slotKey(slot) + '-bak');
  const d1 = cur.length - (bak?.length || 0), d2 = text.length - cur.length;
  return room(Math.max(0, d1, d1 + d2));
}
// 戦を抜ける・やり直す時に「城下まで残る」と言えるか。from：'town'＝今の G／それ以外＝戦の始めの記録
export function castleKept(game, from) {
  if (!ON) return true;
  try {
    if (!game?.G || game.trialReturn) return true;
    const b = game.battle;
    const town = from === 'town' || !!b?.def?.town;
    const text = town ? JSON.stringify(game.G) : (b?.def?.mapCastle && game.mapSnap) || game.snapshot;
    if (!text) return true;
    const g = town ? game.G : JSON.parse(text);
    if (g.practice) return true;   // 練習は本の記録を書き換えない
    return recordKept(g.slot || 0, text);
  } catch (e) { return true; }
}
export function leaveText(game, hasCp, normal) {
  const kept = castleKept(game);
  if (hasCp) return !kept ? leaveCp() : cpLost ? LEAVE_CP_ONLY : normal;
  return kept ? normal : leave();
}
export const townText = (game, normal) => (castleKept(game, 'town') ? normal : town());
export const retryText = (game, normal) => (castleKept(game) ? normal : retry());
export const stageText = (game, name, normal) => (castleKept(game, 'town') ? normal : `！ ${name}の途中で止まりました。${STAGE[cause()][0]}城下の記録は保存できていません。もう一度お試しください。`);

// 登用の結果が端末に書けたか（書けた後に中身が少し変わっても、増える分の空きがあれば残ると見る）
export function toyoKept(st) {
  if (!ON) return true;
  try {
    const now = JSON.stringify(st);
    const was = JSON.stringify(JSON.parse(get(ONLINE) || 'null')?.toyo) || '';
    return was === now || room(Math.max(0, now.length - was.length));
  } catch (e) { return false; }
}

// ---- 褒美（廿九⑭ の続き）：書けなければ渡さない（G・箱と受け取りの印を元に戻して false） ----
// 物はその場で戻す（画面が中の物を握っているので、物を替えずに中身を合わせる）
function into(a, b) {
  for (const k of Object.keys(a)) if (!(k in b)) delete a[k];
  for (const [k, v] of Object.entries(b)) {
    if (a[k] && v && typeof a[k] === 'object' && typeof v === 'object' && Array.isArray(a[k]) === Array.isArray(v)) {
      into(a[k], v);
      if (Array.isArray(v)) a[k].length = v.length;
    } else a[k] = v;
  }
}
// G への褒美。keys＝受け取りの印の鍵・mark＝印を書く（書けたか）・give＝G に足す（false なら失敗）・save＝state.js の save
export function grant(G, keys, mark, give, save) {
  if (!ON || G.practice) { mark(); give(); save(G); return true; }   // 練習は保存しないのが前から
  const marks = keys.map(get), was = JSON.stringify(G);
  if (mark() && give() !== false) {
    save(G);
    if (get(slotKey(G.slot ?? S.slot)) === JSON.stringify(G)) return true;
  }
  into(G, JSON.parse(was));
  putBack(keys, marks);
  return false;
}
function putBack(keys, was) {
  keys.forEach((k, i) => {
    if (get(k) === was[i]) return;
    try { if (was[i] == null) localStorage.removeItem(k); else localStorage.setItem(k, was[i]); } catch (e) { /* 戻せなくても渡していない */ }
  });
}
// 別の鍵に書く品（紹介の番号の前立・交換所の見た目の品）。write() が false（書けなかった）なら keys を元に戻して false、それ以外は write の返り値
export function keepKeys(keys, write) {
  if (!ON) { const r = write(); return r === false ? true : r; }
  const was = keys.map(get), r = write();
  if (r === false) putBack(keys, was);
  return r;
}
// オンラインの箱の褒美。claim が箱に足し、write（saveOnline）が false なら箱を戻して false を返す。refresh＝今の箱に合わせる（house.js にある時）
export function boxClaim(box, claim, write, refresh) {
  if (ON) refresh?.(box);
  const was = ON ? JSON.stringify(box) : '';
  const r = claim();
  if (!r) return r;
  let ok;
  try { ok = write?.(box); } catch (e) { /* 持てなくても画面は進む */ }
  if (ok !== false || !ON) return r;
  into(box, JSON.parse(was));
  try { window.dispatchEvent(new CustomEvent('risshin-online-saved', { detail: box })); } catch (e) { /* 画面の無い試し */ }   // ホームの小判の字も戻す
  return false;
}
// 図鑑・攻略の印が残らない事の一行。起動の間に一度だけ（残る時は ''）。failed＝書きが落ちた
const told = new Set();
export function lostLine(kind, failed) {
  if (!ON || told.has(kind) || !(failed || !room(64))) return '';
  told.add(kind);
  return (kind === 'zukan' ? lostZukan : lostMarks)();
}

// 途中保存（IndexedDB）が本当に書けたか。battle_checkpoint.js の書き込みより後に読むので、書けた物が見える。
//   返事が無い時は「書けなかった」と言い切らない（2 秒で true）
let cpLost = false;
export function checkpointStored(cp) {
  if (!ON || !cp) return null;
  return new Promise((res) => {
    let done = false, t = 0;
    const end = (ok) => { if (done) return; done = true; clearTimeout(t); cpLost = !ok; res(ok); };
    t = setTimeout(() => end(true), 2000);
    try {
      const q = indexedDB.open('risshin-cp', 1);
      q.onupgradeneeded = () => { try { q.result.createObjectStore('cp'); } catch (e) { /* ある */ } };
      q.onerror = () => end(false);
      q.onsuccess = () => {
        const d = q.result;
        try {
          const r = d.transaction('cp', 'readonly').objectStore('cp').get('risshin-battle-cp');
          r.onsuccess = () => { d.close(); end((r.result?.at || 0) >= cp.at); };
          r.onerror = () => { d.close(); end(false); };
        } catch (e) { d.close(); end(false); }
      };
    } catch (e) { end(false); }
  });
}

// 題の一行。題を出すたびに試し、その時書けない端末でだけ出す（起動では書けて、遊んで満杯になった端末でも）。
//   押して消したら、その起動の間は出さない。返り値＝この枠に今書けるか
let closed = false;
export function manpaiTitle(scr, slot) {
  if (!ON) return true;
  const ok = canSaveNext(slot);
  const home = scr?.querySelector('#tt-home');
  if (ok || !home || typeof MutationObserver === 'undefined') return ok;   // 画面の無い試し（node）では何も置かない
  const note = scr.querySelector('#ng .note + .ng-act')?.previousElementSibling;   // 最後の歩の「進みは自動で残します」
  if (note) note.textContent = newLine();
  if (closed) return ok;
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'tt-manpai'; b.className = 'errbox'; b.textContent = titleLine();
  b.style.cssText = 'position:fixed;z-index:5;width:max-content;max-width:calc(100vw - 24px);min-height:44px;box-sizing:border-box;margin:0;background:#1f1412;color:#f8f3e6;font:inherit;font-size:max(14px,calc(14px * var(--text-scale,1)));line-height:1.4;cursor:pointer';
  b.onclick = (e) => { e.stopPropagation(); closed = true; b.remove(); };
  home.prepend(b);
  // 題の字と釦の間の空き（始める釦の群れのすぐ上）に置く。題の形（前の題・新しい題）で釦の場所が違うので、置かれた所を測る
  // 釦が画面の下にはみ出る時（読めない記録の札で押し下がる）は画面の下の端に置き、送ったら付いて動く
  const place = () => {
    if (!b.isConnected) { removeEventListener('resize', place); removeEventListener('scroll', place, true); return; }
    const a = home.querySelector('.title-act')?.getBoundingClientRect();
    if (!a?.width) return;
    const w = b.offsetWidth, h = b.offsetHeight, left = Math.max(12, Math.min(innerWidth - w - 12, a.left + a.width / 2 - w / 2));
    b.style.left = `${Math.round(left)}px`;
    b.style.top = `${Math.round(Math.min(innerHeight - h - 6, a.top - h - 8))}px`;
    b.style.visibility = a.top - h - 8 < 0 ? 'hidden' : '';   // 上へ送り切った時は、ほかの物の上に残さない
  };
  // 確かめ札（上書き・読めない記録）が出ている間は引っ込める
  const cf = home.querySelector('#new-confirm');
  if (cf) new MutationObserver(() => { b.style.display = cf.firstChild ? 'none' : ''; place(); }).observe(cf, { childList: true });
  addEventListener('resize', place);
  addEventListener('scroll', place, true);
  requestAnimationFrame(() => { place(); setTimeout(place, 400); });
  return ok;
}
