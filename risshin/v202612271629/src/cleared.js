// 勝った戦の印（kaito 11/2 P「攻略済みの印」「無料の戦は前の戦に勝てば必ず開く」）。
// 本陣から選んだ試しの戦（保存の G に記録を残さない）で勝っても覚えるよう、保存（state.js）と別の鍵に戦の id を持つ。
const KEY = 'risshin_cleared';
export let markLost = false;   // 書けなかった印がある（戦を選ぶ画面で一行・manpai.js）

export function clearedIds() {
  try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
// 戦に勝った時に呼ぶ（main.js の戦の終わり）
export function markCleared(id) {
  if (!id) return;
  const a = clearedIds();
  if (a.includes(id)) return;
  a.push(id);
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { markLost = true; /* 書けなくても遊びは止めない */ }
}
// 12/10 試し遊びの人（稲葉山で詰まった）：勝てなくても次の戦へ進んだ戦の印。勝った印（攻略済み）とは別の鍵に持ち、次の戦の解禁にだけ数える。?k1210pass=0 で前
const PKEY = 'risshin_passed';
export const PASS_ON = !(typeof location !== 'undefined' && /[?&]k1210pass=0\b/.test(location.search));
export function passedIds() {
  if (!PASS_ON) return [];
  try { const a = JSON.parse(localStorage.getItem(PKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
export function markPassed(id) {
  if (!id) return;
  const a = passedIds();
  if (a.includes(id)) return;
  a.push(id);
  try { localStorage.setItem(PKEY, JSON.stringify(a)); } catch (e) { markLost = true; /* 書けなくても遊びは止めない */ }
}
