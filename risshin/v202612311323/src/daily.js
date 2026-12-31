// 毎日の楽しみ：日替わりのお題三つ（果たすと銭）と、開いた日の合計の褒美（武具・K318 休んでも減らない）
// 記録は state.js とは別の鍵（localStorage）。読めない・書けない時はその場だけで動く
import { addKan } from './state.js';
import { safeSave as save } from './save_guard.js';   // 前と同じく、確かめを通った控え（-ok）も残す
import { grant, keepKeys } from './manpai.js';   // 廿九⑭ 書けなければ渡さない（?manpai=0 で前）
import { giftLook, giftStored, LOOK_KEYS } from './cosmetics.js';
import { reduceMotion } from './settings.js';
const KEY = 'risshin.daily';
const day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const dayDiff = (a, b) => Math.round((Date.UTC(Math.floor(b / 10000), Math.floor(b / 100) % 100 - 1, b % 100) - Date.UTC(Math.floor(a / 10000), Math.floor(a / 100) % 100 - 1, a % 100)) / 864e5);
// お題の型。test(c) の c＝{kills, time(秒), id(戦の id), win, by(その戦で本人が得物ごとに討った数 {spear,gun,bow,sword}), grade}
// K503（12/23 kaito2 毎時）：果たせないお題を直した。①「六分以内に勝つ」＝一戦は 12〜18 分（k780_jikan.js）なので誰も果たせない→十五分以内に（id は前のまま＝今日の控えを壊さない）
//   ②「鉄砲で十人」＝持ち武器（G.equip.weapon）は槍の品しか無く、いつも槍と数えていた→戦の中で持ち替えた得物ごとの討ち取り（battle.js の stats.by）で数える
const by = (c, w) => (c.by && c.by[w]) || 0;
export const POOL = [
  { id: 'k10', name: '十人討つ', test: (c) => c.kills >= 10, kan: 3 },
  { id: 'k25', name: '二十五人討つ', test: (c) => c.kills >= 25, kan: 5 },
  { id: 'win', name: '戦に勝つ', test: (c) => c.win, kan: 3 },
  { id: 'fast6', name: '十五分以内に勝つ', test: (c) => c.win && c.time <= 900, kan: 6 },
  { id: 'gun10', name: '鉄砲で十人', test: (c) => by(c, 'gun') >= 10, kan: 6 },
  { id: 'spear15', name: '槍で十五人', test: (c) => by(c, 'spear') >= 15, kan: 5 },
  { id: 'kou', name: '評定で甲を取る', test: (c) => c.win && /甲/.test(c.grade || ''), kan: 8 },
  { id: 'inou', name: '稲生で勝つ', test: (c) => c.win && c.id === 'inou', kan: 4 },
  { id: 'okehazama', name: '桶狭間で勝つ', test: (c) => c.win && c.id === 'okehazama', kan: 5 },
  { id: 'two', name: '二つの戦に勝つ', count: true, test: (c) => c.win, need: 2, kan: 6 },
];
// 開いた日の合計の褒美（K318 の決め2：見た目の飾りだけ。強さは渡さない）。look＝cosmetics.js の品・col＝画面の札の色
export const STREAK = [
  { d: 3, look: 'hata_shiro', col: '#e8e4da', kan: 3 },
  { d: 7, look: 'mika', col: '#d9b44a', kan: 8 },
  { d: 14, look: 'kon', col: '#2e3c6e', kan: 15 },
  { d: 21, look: 'aoge', col: '#3a3330', kan: 20 },
  { d: 30, look: 'hata_shu', col: '#b8342a', kan: 30 },
];
// K503（12/23 kaito2 毎時）：三十日の先も続ける。三十日ごと（60・90…）に銭三十貫（飾りは季節の品が出来たら STREAK に足す）。休んでも減らないのは同じ
const MORE = 30, MORE_KAN = 30;
const lastD = STREAK[STREAK.length - 1].d;
const giftAt = (n) => STREAK.find((x) => x.d === n) || (n > lastD && n % MORE === 0 ? { d: n, col: '#d9b44a', kan: MORE_KAN } : null);
const pick3 = (seed) => {
  const a = POOL.map((_, i) => i); let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, 3).map((i) => POOL[i].id);
};
// 12/25 I-1：控えが null・数字・字・配列なら空として扱う
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
function read() { try { return obj(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return {}; } }
function write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
// 今日の状態（日が変われば作り直す）
export function dailyState() {
  const s = read(), t = day();
  if (s.day !== t) {
    s.streak = s.last && dayDiff(s.last, t) === 1 ? (s.streak || 0) : (s.last === t ? s.streak : 0);
    s.day = t; s.ids = pick3(t); s.done = {}; s.prog = {}; s.paid = false;
  } else {
    // 12/25 I-1：今日の控えの欠けた欄だけ直す。済の印が無い時は払った後か分からないので、今日の三つは済とする（銭を二度出さない）
    if (!Array.isArray(s.ids)) s.ids = pick3(t);
    if (s.done !== obj(s.done)) s.done = Object.fromEntries(s.ids.map((id) => [id, true]));
    s.prog = obj(s.prog);
  }
  return s;
}
// ホームを開いた時に呼ぶ。続けた日数を数え、褒美が出れば返す（保存もここで）。書けずに渡せなければ lost
export function dailyOpen(G) {
  const s = dailyState(), t = day();
  let gift = null;
  if (s.last !== t) {
    s.streak = (s.last && dayDiff(s.last, t) === 1) ? (s.streak || 0) + 1 : 1;
    s.last = t; s.best = Math.max(s.best || 0, s.streak);
    // K318（docs/specs/daily_login_1115.md の決め1）：褒美は「開いた日の合計」で出す。休んでも減らない（連続を罰しない）
    s.total = (s.total || Math.max(0, (s.streak || 1) - 1)) + 1;
    const r = giftAt(s.total);
    if (r && G) {
      const give = () => {
        if (r.look) giftLook(r.look);
        if (r.kan) addKan(G, r.kan);
        return !r.look || giftStored(r.look);
      };
      if (grant(G, [KEY, ...LOOK_KEYS], () => write(s), give, save)) gift = { ...r };
      else return { streak: s.streak || 1, total: s.total || 1, gift: null, lost: true };
      return { streak: s.streak || 1, total: s.total || 1, gift };
    }
  }
  write(s);
  return { streak: s.streak || 1, total: s.total || 1, gift };
}
// 戦の終わりに呼ぶ。果たしたお題の銭を G に足して保存し、果たした札を返す（書けなければ渡さず []）
export function dailyNote(c, G) {
  const s = dailyState(), got = [];
  for (const id of s.ids) {
    const q = POOL.find((p) => p.id === id);
    if (!q || s.done[id] || !q.test(c)) continue;
    if (q.need) { s.prog[id] = (s.prog[id] || 0) + 1; if (s.prog[id] < q.need) continue; }
    s.done[id] = true; got.push(q);
  }
  if (!got.length || !G) { write(s); return got; }
  return grant(G, [KEY], () => write(s), () => { for (const q of got) addKan(G, q.kan); }, save) ? got : [];
}
export function dailyView() {
  const s = dailyState();
  const total = s.total || 0;
  return { streak: s.streak || 0, total, items: s.ids.map((id) => POOL.find((p) => p.id === id)).filter(Boolean).map((q) => { const id = q.id; return { name: q.name, kan: q.kan, done: !!s.done[id], prog: q.need ? `${s.prog[id] || 0}/${q.need}` : '' }; }), next: STREAK.find((x) => x.d > total) || giftAt((Math.floor(total / MORE) + 1) * MORE) };
}
// K318 の決め3：褒美をもらった時、その飾りの色の旗が一枚、画面の上に浮かんで消える（字は出さない）
export function giftFloat(col) {
  try {
    const el = document.createElement('div');
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', '褒美の飾り');
    el.style.cssText = `position:fixed;left:50%;top:18%;width:34px;height:46px;margin-left:-17px;z-index:60;pointer-events:none;background:${col};border:2px solid var(--iro-kin-2,#e6c77a);box-shadow:0 2px 10px rgba(0,0,0,.5);opacity:0;transition:opacity .5s,transform 2.2s ease-out`;
    document.body.appendChild(el);
    const still = reduceMotion();
    requestAnimationFrame(() => { el.style.opacity = '1'; if (!still) el.style.transform = 'translateY(-24px)'; });
    setTimeout(() => { el.style.opacity = '0'; }, 2200);
    setTimeout(() => el.remove(), 2800);
  } catch (e) { /* 出せなくても褒美は入っている */ }
}
// K318 紹介の紋（docs/specs/daily_login_1115.md）：端末ごとの六桁の紋の番号（英字は出さない）。友の番号を入れた側に飾り（前立：日輪）を一度だけ。
// 紹介した側へは受け渡し所の /ref（refbox.js・12/04 kaito2 毎時二）で渡す（下の refCheck）。番号の終いの一桁は確かめの数（打ち違いを弾く）
const REF_KEY = 'risshin_ref';
const refRead = () => { try { return obj(JSON.parse(localStorage.getItem(REF_KEY) || 'null')); } catch (e) { return {}; } };
const refWrite = (o) => { try { localStorage.setItem(REF_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } };
// 印（used・paid）と前立の日輪を一緒に書く。どちらか書けなければ両方元に戻して false
const refGive = (o) => keepKeys([REF_KEY, ...LOOK_KEYS], () => (refWrite(o) ? (giftLook('nichi'), giftStored('nichi')) : false));
const sum = (s) => [...s].reduce((a, c, i) => a + (+c) * (i % 2 ? 3 : 7), 0) % 10;
export const refValid = (s) => typeof s === 'string' && /^\d{6}$/.test(s) && sum(s.slice(0, 5)) === +s[5];
export function myRefCode() {
  const o = refRead();
  if (!refValid(o.me || '')) { const b = String(Math.floor(10000 + Math.random() * 90000)); o.me = b + sum(b); refWrite(o); }
  return o.me;
}
export const refUsed = () => !!refRead().used;
// 返す：'ok'（飾りを渡した）・'bad'（番号が違う）・'self'（自分の番号）・'used'（この端末では入れ済み）・'full'（書けないので渡していない）
export function useRefCode(code) {
  const s = String(code || '').replace(/[^\d０-９]/g, '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const o = refRead();
  if (o.used) return 'used';
  if (!refValid(s)) return 'bad';
  if (s === myRefCode()) return 'self';
  o.used = s;
  if (!refGive(o)) return 'full';   // 受け渡し所へ送る（番号を数えさせる）のは、端末に書けた後
  refNet('POST', s);   // K318（kaito2 毎時二 12/04）：紹介した側にも渡すため受け渡し所へ一言（送れなくても入れた側の飾りは入っている）
  return 'ok';
}
// K318 紹介した側への受け口（server/online/src/refbox.js の /ref）。自分の番号を誰かが入れていたら、同じ飾り（前立の日輪）を一度だけ。
//   受け渡し所の在り処が無い・届かない時は何もしない（遊びは変わらない）。一度の遊びで一回だけ聞く。
let refAsked = false;
function refNet(method, code) {
  return import('./online/net_match.js').then(({ serverUrl, myUid }) => {
    const ws = serverUrl();
    if (!ws || typeof fetch !== 'function') return null;
    const url = ws.replace(/^ws/, 'http') + '/ref';
    if (method === 'POST') return fetch(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: myUid(), code }), keepalive: true }).then(() => null);
    return fetch(url + '?code=' + code).then((r) => (r.ok ? r.json() : null));
  }).catch(() => null);
}
// 返す Promise：true＝今もらった（呼んだ画面が日輪を見せ直す）・'full'＝書けないので渡していない（次に開いた時にもう一度聞く）
export function refCheck() {
  const o = refRead();
  if (refAsked || o.paid || !refValid(o.me || '')) return Promise.resolve(false);
  refAsked = true;
  return refNet('GET', o.me).then((r) => {
    if (!r || !(r.n >= 1)) return false;
    const p = refRead(); if (p.paid) return false;
    p.paid = 1;
    if (!refGive(p)) { refAsked = false; return 'full'; }
    giftFloat('#c8392b');   // 朱の日輪の色の旗が浮かぶ（字は出さない）
    return true;
  }).catch(() => false);
}
export const refPaid = () => !!refRead().paid;
