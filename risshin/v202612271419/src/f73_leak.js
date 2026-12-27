// 12/23 F73（K564 続けて遊ぶと一戦ごとに JS が増える・?f73leak=1 の時だけ・既定は切）：
//   ?f44leak・?f51leak・?f84leak ほかを入れても、負け・途中で題へ戻す戦の続けで、題へ戻した後の JS が一戦 約 10MB ずつ増えた（描かず・iPhone の UA・?popw=0）。
//   二戦目と五戦目の写しの差で、新しく増えた絵と形の中身（ArrayBuffer）を持ち主で束ねると、一番は props.js の高井楼の形の控え LOOKOUT_GEO（三戦で 10.4MB・80 個）。
//   控えの鍵に高さ H が入り、戦ごとに違う高さの櫓を組むので、控えが戦ごとに増え続けた（前の戦の櫓はもう描かない）。
//   戦を出る時に控えを空にする（形は乱数を使わず引数だけで決まるので、次の戦で同じ鍵が要れば同じ形を組み直す＝絵も答えも同じ）
export const F73LEAK = typeof location !== 'undefined' && !/[?&]f73leak=0(&|$)/.test(location.search);
const HANDS = [];
export function onF73Exit(fn) { HANDS.push(fn); }
export function runF73Exit() { for (const fn of HANDS) { try { fn(); } catch (e) { /* 一つ落ちても残りを放す */ } } }
// 12/24 F73（携帯の描く続けで、題へ戻した後も終わった戦が一つ丸ごと残った・F51 の四つを直した後に残った一つ）：
//   持ち主は読み込みの記録 window.__loadTimes.programs（main.js が prepareBattlePrograms の答えをそのまま置く）。その soon（後回しの見本を出す閉包）が
//   battle_programs.js の戦の中の見本の列と戦（battle）を閉じ込め、次の戦の読み込みで __loadTimes が替わるまで前の戦を掴んだ（積み上がりはしないが、
//   次の戦の読み込みの山に前の戦が丸ごと乗る）。soon は読み込みの間に一度使うだけ・later は使う時に main.js が空にするので、戦を出る時に両方を空にする（数の記録は残す）
onF73Exit(() => { const P = typeof window !== 'undefined' && window.__loadTimes && window.__loadTimes.programs; if (P && typeof P === 'object') { P.soon = null; P.later = null; } });
