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
export const WIDE_IDS = new Set(['k06_sekigahara', 'i02_azukizaka1', 'i04_azukizaka2', 'i06_fukaya', 'i14_satta', 'i01_hanakura', 'i03_tahara', 'i05_anjo', 'i07_terabe', 'i08_otaka', 'i09_marune', 'i11_kariya', 'i12_ushikubo', 'i13_hikuma', 'i15_kakegawa']);
// 豊臣編・徳川編（クラウド K834 係）：一戦ずつ bot で確かめて足す（別の行にして、ほかの編の行とぶつからないように）
for (const id of ['t01_yamazaki', 't02_shizugatake', 'k12_kashii', 'k13_domyoji', 'k09_imafuku', 'k10_shigino']) WIDE_IDS.add(id);
export function wideOf(id) { return OFF || id === OFF_ID || !WIDE_IDS.has(id) ? 1 : WIDE_K; }
export function wideXZ(id) { const k = wideOf(id); return (x, z) => ({ x: x * k, z: z * k }); }
// 軽い型の戦（light_battle の cfg）の座標（x と z を持つ物）を全部 k 倍に広げる。関数と land はそのまま（land は各戦で通す）。
//   12/08 クラウドせ：i02・i04 で各戦に書いていた wd を共通に（K834）
export function wideCfg(k, o) {
  if (k === 1) return o;
  const wd = (v) => Array.isArray(v) ? v.map(wd)
    : (v && typeof v === 'object' && typeof v.x === 'number' && typeof v.z === 'number') ? { ...v, x: v.x * k, z: v.z * k }
    : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([n, w]) => [n, (typeof w === 'function' || n === 'land') ? w : wd(w)]))
    : v;
  return { ...wd(o), land: o.land };
}
