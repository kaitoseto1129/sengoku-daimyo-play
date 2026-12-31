// 届いた便りの検め（12/25・docs/status/test_1225/mamori_5.md）。net_coop.js と net_duel.js の受け口だけが使う。three を読まない（node で試せる）。
//   毎秒10回以上通る道なので、届いた物をその場で直し、新しい物は作らない。合わない欄は直すか空にし、使えない便りは false を返す。
export const SLOTS = 8, TEXT_MAX = 400, NAME_MAX = 24, ID_MAX = 80, KEY_MAX = 200;
const MARGIN = 100, HALF_DEFAULT = 1100;   // 地図の外へ許す幅（m）と、広さの分からない時の半分の幅（一番大きい地図の groundHalf）
const fin = Number.isFinite;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const isSlot = (v) => Number.isInteger(v) && v >= 0 && v < SLOTS;

// 字：札の印（< > "）は全角にして字のまま出す。改行と字下げの外の制御の字は落とす。今の戦の台詞はどれも持たないので、見た目は変わらない
const BAD = /[<>"\u0000-\u0008\u000b-\u001f\u007f]/, BADS = new RegExp(BAD.source, 'g');
const WIDE = { '<': '＜', '>': '＞', '"': '”' };
export function text(s, max = TEXT_MAX) {
  if (typeof s !== 'string') return '';
  if (s.length > max) s = s.slice(0, max);
  return BAD.test(s) ? s.replace(BADS, (c) => WIDE[c] || '') : s;
}
export const name = (s) => text(s, NAME_MAX);

// 座標 o.x・o.z：有限の数でなければ false。地図の外は縁へ寄せる（fieldNorth の戦は北へ地面の外まで戦場が続く）
const half = (w) => (w && w.half > 0 ? w.half : HALF_DEFAULT);
export const limX = (v, w) => clamp(v, -half(w) - MARGIN, half(w) + MARGIN);
export const limZ = (v, w) => { const h = half(w), n = w?.def?.fieldNorth; return clamp(v, (n < -h ? n : -h) - MARGIN, h + MARGIN); };
export function pos(o, w) {
  if (!o || !fin(o.x) || !fin(o.z)) return false;
  o.x = limX(o.x, w); o.z = limZ(o.z, w);
  return true;
}
// 組の並び（三人まで・[x, z]）。崩れた物だけ抜く
function squad(o, w) {
  const a = o.sq;
  if (a === undefined) return;
  if (!Array.isArray(a)) { o.sq = undefined; return; }
  let n = 0;
  for (let i = 0; i < a.length && n < 3; i++) { const s = a[i]; if (Array.isArray(s) && fin(s[0]) && fin(s[1])) { s[0] = limX(s[0], w); s[1] = limZ(s[1], w); a[n++] = s; } }
  a.length = n;
}
// 武将一人分（me と snap.pls）
export function man(p, w) {
  if (!pos(p, w)) return false;
  if (!fin(p.yaw)) p.yaw = null;
  p.name = name(p.name);
  squad(p, w);
  return true;
}
export function me(m, w) {
  if (!man(m, w)) return false;
  m.k = Number.isInteger(m.k) && m.k > 0 ? Math.min(m.k, 1e5) : 0;
  return true;
}
// 客の討ち（gk）が本人の手か（組の手は段の「手を下した」に数えない）
export const hand = (m) => m.h === 1;
// 主が呼んでよい関数（net_coop.js の主の側が包む八つ）。req＝先頭から幾つが無いと意味の無い引数か
const EV = { obj: 2, objDone: 1, objFail: 1, objProgress: 1, say: 2, banner: 1, bark: 1, finish: 0 };
export const EV_NAMES = Object.keys(EV);
const ARGS = { obj: 4, objDone: 1, objFail: 1, objProgress: 2, say: 3, banner: 2, bark: 2, finish: 2 };
const KINDS = new Set(['main', 'side', 'order', 'guide', 'note']);   // 任務の種類（札の class に入る）
export function ev(m) {
  const f = m.f, a = m.a;
  if (typeof f !== 'string' || !Object.hasOwn(EV, f) || !Array.isArray(a)) return false;
  if (a.length > ARGS[f]) a.length = ARGS[f];
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (typeof v === 'string') a[i] = text(v, i === 0 && f.startsWith('obj') ? ID_MAX : TEXT_MAX);
    else if (typeof v === 'number') { if (!fin(v)) a[i] = undefined; }
    else if (v != null && typeof v !== 'boolean') return false;   // 主は字・数・真偽だけを送る
  }
  // 要る引数：任務の名は字か数、言葉は字
  for (let i = 0; i < EV[f]; i++) { const t = typeof a[i]; if (!(t === 'string' || (t === 'number' && f.startsWith('obj') && i === 0) || (f === 'say' && i === 0))) return false; }
  if (f === 'obj' && a[2] != null && !KINDS.has(a[2])) a[2] = undefined;
  if (f === 'finish' && a[0] != null) a[0] = undefined;
  const d = f === 'say' ? 2 : f === 'finish' ? 1 : -1;   // 秒
  if (d >= 0 && typeof a[d] === 'number') a[d] = clamp(a[d], 0, 60);
  return true;
}
// 技の名（刀の振り・当たりの形）。小文字の短い字だけ。物の元からある名（constructor など）は通さない
export const kind = (k) => (typeof k === 'string' && /^[a-z]{1,16}$/.test(k) && !(k in Object.prototype) ? k : 'kesa');

// snap の隊の一行 [名, x, z, 向き, 陣形, 命令, 人数, 士気, 崩れ]
export function row(r, w) {
  if (!Array.isArray(r) || typeof r[0] !== 'string' || r[0].length > KEY_MAX || !fin(r[1]) || !fin(r[2])) return false;
  if (!Number.isInteger(r[6]) || r[6] < 0 || r[6] > 5000) return false;
  r[1] = limX(r[1], w); r[2] = limZ(r[2], w);
  r[7] = fin(r[7]) ? clamp(r[7], -1000, 1000) : null;
  return true;
}
export function snap(m, w) {
  if (!Number.isSafeInteger(m.k) || m.k < 0) return false;
  if (!Array.isArray(m.g)) m.g = []; else if (m.g.length > 4000) m.g.length = 4000;
  if (!Array.isArray(m.pls)) m.pls = []; else if (m.pls.length > 16) m.pls.length = 16;
  if (m.step != null && typeof m.step !== 'string' && !fin(m.step)) m.step = null;
  if (m.hs !== undefined) m.hs = squadRows(m.hs, w);
  if (m.ob !== undefined) m.ob = objRows(m.ob);
  const c = m.fc;
  if (c != null && !(Array.isArray(c) && c.length === 5 && c.every((v) => fin(v) && Math.abs(v) <= 1e7))) m.fc = null;
  return true;
}
// 右上の札の並び（snap.ob）：[名, 字, 種類, 済, 進み]。32 行まで。崩れた行は抜く
function objRows(a) {
  if (!Array.isArray(a)) return null;
  const out = [];
  for (let i = 0; i < a.length && out.length < 32; i++) {
    const r = a[i];
    if (!Array.isArray(r) || !(typeof r[0] === 'string' || fin(r[0])) || typeof r[1] !== 'string') continue;
    out.push([typeof r[0] === 'string' ? text(r[0], ID_MAX) : r[0], text(r[1]), KINDS.has(r[2]) ? r[2] : 'main', r[3] === 'done' || r[3] === 'fail' ? r[3] : '', text(r[4])]);
  }
  return out;
}
// 主の組（snap.hs）：[隊の名, 家, [[兵の番号, 型, x, z, 向き], ...]]。隊は四つ・兵は合わせて四十人まで。崩れた物は抜く
const SQUAD_TYPES = new Set(['ashigaru', 'bow', 'gun', 'cavalry', 'samurai']);
function squadRows(a, w) {
  if (!Array.isArray(a)) return null;
  let left = 40;
  const out = [];
  for (let i = 0; i < a.length && out.length < 4; i++) {
    const r = a[i];
    if (!Array.isArray(r) || typeof r[0] !== 'string' || r[0].length > KEY_MAX || !Array.isArray(r[2])) continue;
    const men = [];
    for (let j = 0; j < r[2].length && left > 0; j++) {
      const u = r[2][j];
      if (!Array.isArray(u) || !Number.isSafeInteger(u[0]) || !SQUAD_TYPES.has(u[1]) || !fin(u[2]) || !fin(u[3])) continue;
      men.push([u[0], u[1], limX(u[2], w), limZ(u[3], w), fin(u[4]) ? u[4] : 0]); left--;
    }
    out.push([r[0], typeof r[1] === 'string' && /^[a-z0-9_]{1,24}$/.test(r[1]) && !(r[1] in Object.prototype) ? r[1] : 'oda', men]);
  }
  return out;
}
// 主の決めた当たり（野戦）
export function pres(m) {
  if (!isSlot(m.a) || !isSlot(m.d) || (m.res !== 'hit' && m.res !== 'block') || !fin(m.dmg) || !fin(m.n) || !Array.isArray(m.hp) || m.hp.length > 16) return false;
  for (const p of m.hp) if (!Array.isArray(p) || !isSlot(p[0]) || !fin(p[1]) || p[1] < 0 || p[1] > 100) return false;
  m.dmg = clamp(m.dmg, 0, 100); m.k = kind(m.k);
  return true;
}
// 名の並び（取られた武将）
export function names(a) {
  if (!Array.isArray(a)) return false;
  if (a.length > 16) a.length = 16;
  for (let i = 0; i < a.length; i++) a[i] = name(a[i]);
  return true;
}
// 終わりの札
export function end(m) {
  const a = Array.isArray(m.players) ? m.players : [];
  m.players = a.slice(0, 16).filter((p) => p && isSlot(p.slot));
  for (const p of m.players) { p.name = name(p.name); p.kills = fin(p.kills) && p.kills > 0 ? Math.min(Math.floor(p.kills), 1e5) : 0; }
  m.why = text(m.why, 80);
  m.win = !!m.win;
  return true;
}
// 行き先の印の一つ [名, x, z, 札の字, 赤]
export function pin(p, w) {
  if (!Array.isArray(p) || !(typeof p[0] === 'string' || fin(p[0])) || !fin(p[1]) || !fin(p[2])) return false;
  if (typeof p[0] === 'string') p[0] = text(p[0], ID_MAX);
  p[1] = limX(p[1], w); p[2] = limZ(p[2], w);
  p[3] = text(p[3], 80);
  return !!p[3];
}
