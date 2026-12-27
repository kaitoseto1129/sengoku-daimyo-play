// 12/12 クラウド F17（1.11 旗と竿）：背の布（u.flag）を描いた体（束の上半身・軽い形の胴）に付ける直しの入切。
//   crowd_vat.js（束）と units_look.js（軽い形）が見る。?sh17tw=1 で入れる（既定は切）。道具は SH17.on を替えて同じコマの前後を撮る
export const SH17 = { on: typeof location !== 'undefined' && /[?&]sh17tw=1/.test(location.search) };
