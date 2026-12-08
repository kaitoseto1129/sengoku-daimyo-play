// 12/08 kaito「戦場を広くするのは、全ての合戦場で共通でできるんじゃない？」（K824 の共通化）
//   広げる倍（WIDE）を一か所で持つ。戦ごとの持ち場の座標・広さ（groundHalf・moveLim）・寄りの半径はこの倍で掛ける。
//   布陣表（fujin_layout.js の FUJIN）は WIDE_IDS に入れた戦の分を共通で掛ける。戦のファイルの手書きの座標は
//   各戦で wideXZ(id) を通す（関ヶ原が手本。b_k06_sekigahara.js）。入れたら bot で流し、近づいて撮ってから WIDE_IDS に足す。
//   ?k824=0 で全部前の広さ。?k824=<id> でその戦だけ前の広さ。
const Q = typeof location !== 'undefined' ? location.search : '';
const OFF = /[?&]k824=0\b/.test(Q);
const OFF_ID = (/[?&]k824=([a-z0-9_]+)/.exec(Q) || [])[1];
export const WIDE_K = 1.6;
// 広げ終えた戦（座標を全部 wideXZ に通し、bot と撮りで確かめた物だけ）
export const WIDE_IDS = new Set(['k06_sekigahara']);
export function wideOf(id) { return OFF || id === OFF_ID || !WIDE_IDS.has(id) ? 1 : WIDE_K; }
export function wideXZ(id) { const k = wideOf(id); return (x, z) => ({ x: x * k, z: z * k }); }
