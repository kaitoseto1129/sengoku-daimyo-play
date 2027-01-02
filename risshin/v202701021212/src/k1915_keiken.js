// K1915（aimi 12/31「既存でアカウントがあるのに、新規じゃないのに出陣しようとしたら、チュートリアルみたいになる」）：
//   教える物（題の後の手ほどき・出陣の心得・戦の始めの操作の絵）を出してよい人か＝「この端末でまだ一度も戦をしていない人」だけ、を一か所で決める。
//   根：手ほどきは今の筋書きの記録だけ、操作の絵は何も見ずに毎戦出していた。どの枠・どの編でも一戦の記録があるか、手ほどきを済ませた（とばした）人には出さない。
//   覚えは端末に一つ（新しい筋書きを始めて枠を上書きしても残る）。読むだけで、保存の形は変えない。?k1915=0 で前
import { readProgress } from './save_guard.js';
export const K1915 = typeof location !== 'undefined' && !/[?&]k19(17|15)=0(&|$)/.test(location.search);   // 既定は入り（K1917。?k1917=0 か ?k1915=0 で前）
const KEY = 'risshin-keiken';
let yes = false;
export function keikenOboeru() { yes = true; try { if (localStorage.getItem(KEY) !== '1') localStorage.setItem(KEY, '1'); } catch (e) { /* 覚えられない端末でも、この頁の間は出さない */ } }
export function keiken() {
  if (!K1915) return false;
  if (yes) return true;
  try {
    if (localStorage.getItem(KEY) === '1' || localStorage.getItem('risshin_tut_k1351') === '1') return (yes = true);
    for (let i = 0; i < 3; i++) { const G = readProgress(i).game; if (G && (G.battle > 0 || G.history?.some(Boolean))) { keikenOboeru(); return true; } }
  } catch (e) { /* 読めない時は初めての人として扱う */ }
  return false;
}
