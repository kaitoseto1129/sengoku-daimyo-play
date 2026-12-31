// K1534 案①（kaito 12/29「遊んだ戦に出た武将を無料の登用で2倍出やすく」「そうしようか」）：その日に終えた一人用の戦の縁の将。
//   将の「主な合戦」（bushou_history.js の battles）に戦の名がある者。一人も居ない戦は、その編の家の将。格の率と有料の登用には触らない。?k1534=0 で前
import { BUSHOU_HISTORY } from './bushou_history.js';
import { BUSHOU_ONLINE } from './bushou_online.js';
export const K1534 = typeof location === 'undefined' || !/[?&]k1534=0(&|$)/.test(location.search);
const KEY = 'risshin_en_ikusa', day = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const core = (s) => String(s).replace(/（.*$/, '').replace(/^第[一二三四五]次/, '').replace(/(の戦い|の戦|の合戦|合戦|夜戦|の変|城の戦い|城攻め|攻め|の陣|城|築城防衛|の退き口|の役|焼き討ち|の乱)+$/, '').replace(/の$/, '');
// 戦の名（「長篠・設楽原の戦い」は両方の名で引く）と家 → 将の id。名は丸ごと同じ時だけ当てる（長浜の戦いに近江の長浜の将が当たるような半端な当たりを避ける）
export function enOf(name, house = '') {
  const ks = new Set(String(name).split(/[・、]/).map(core).filter((k) => k.length >= 2));
  const out = Object.entries(BUSHOU_HISTORY).filter(([, h]) => (h.battles || []).some((b) => String(b).split(/[・、]/).some((x) => ks.has(core(x))))).map(([id]) => id);
  return out.length ? out : BUSHOU_ONLINE.filter((b) => b.house === house).map((b) => b.id);
}
// 戦を終えた時（main.js）に名と家を控える。日が替われば消える
export function noteIkusa(name, house) {
  if (!K1534) return;
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'), l = o && o.d === day() ? o.l : []; if (!l.some((x) => x[0] === name)) l.push([name, house]); localStorage.setItem(KEY, JSON.stringify({ d: day(), l: l.slice(-12) })); } catch (e) { /* 控えられなくても登用は今まで通り */ }
}
export function enToday() {
  if (!K1534) return null;
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!o || o.d !== day() || !o.l.length) return null; const s = new Set(); for (const [n, h] of o.l) for (const id of enOf(n, h)) s.add(id); return s.size ? s : null; } catch (e) { return null; }
}
