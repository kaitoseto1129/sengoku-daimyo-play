// K1856（aimi 12/30「兜が出来ていく案」）：登城するたびに兜の部品が一つ付き、七回で一つの兜が仕上がる（一月に四つ・三月で十二）。
//   登城の回数（online/tojo.js の book）から数えるだけで、褒美の表・数え方は前のまま（一日休んでも消えない）。
//   出来た兜は棚に並び、大名になったら兜を作る画面（kabuto_ui.js）で一押しでかぶれる。それまでの位の姿は変えない（足軽から成り上がる）。
//   売り物の前立・漆は使わない。絵 assets/tojo_kabuto/<番>.webp＝ゲームの中の兜そのものを七段で撮った横並び（道具 tools/k1856_tojo_kabuto.cjs）。?k1856=0 で前
export const K1856 = typeof location === 'undefined' || !/[?&]k1856=0(&|$)/.test(location.search);
export const KUMI = [
  { bowl: 'suji', crest: 'kuwa_wide', lac: 'kuro', lace: 'aka' },
  { bowl: 'hoshi', crest: 'tsuki_hi', lac: 'kon', lace: 'shiro' },
  { bowl: 'zunari', crest: 'shida', lac: 'kuro', lace: 'murasaki' },
  { bowl: 'suji', crest: 'shikami', lac: 'tame', lace: 'kon', fuki: 'oo' },
  { bowl: 'momo', crest: 'mukade', lac: 'kon', lace: 'aka' },
  { bowl: 'suji', crest: 'ai', lac: 'kuro', lace: 'kon' },
  { bowl: 'hoshi', crest: 'kuwa_ken', lac: 'sei', lace: 'aka', fuki: 'oo' },
  { bowl: 'zunari', crest: 'shika', lac: 'kuro', lace: 'cha' },
  { bowl: 'suji', crest: 'mika_naga', lac: 'kon', lace: 'moegi' },
  { bowl: 'toppai', crest: 'chou', lac: 'tame', lace: 'shiro' },
  { bowl: 'hoshi', crest: 'kuwa_sun', lac: 'kuro', lace: 'moegi', fuki: 'oo' },
  { bowl: 'zunari', crest: 'kurikara', lac: 'sei', lace: 'murasaki' },
];
export const DAN = 7, TSUKI = 4;   // 一つの兜の段・一月の数（登城の印は七つ四段なので、印の一段が一つの兜）
// 今月の n 回目（1〜28）に付くのは、どの兜の何段目か。month は 1〜12
export const kumiOf = (month, n) => { const k = Math.max(0, Math.min(DAN * TSUKI, n) - 1); return { id: ((month - 1) % 3) * TSUKI + Math.floor(k / DAN), dan: n > 0 ? (k % DAN) + 1 : 0 }; };
export const monthIds = (month) => Array.from({ length: TSUKI }, (_, i) => ((month - 1) % 3) * TSUKI + i);
// 受け取りの済んだ回数 n までに仕上がった兜を箱（save.kabuto＝{ 番: 1 }）へ。回数から数え直すので、前に書けなかった分も次に入る。仕上がった物は消さない
export function keepKabuto(save, month, n) {
  const own = save.kabuto = save.kabuto || {}; let add = null;
  monthIds(month).forEach((id, i) => { if (n >= (i + 1) * DAN && !own[id]) { own[id] = 1; add = id; } });
  return add;
}
export const ownKumi = (save) => Object.keys(save?.kabuto || {}).map(Number).filter((i) => KUMI[i]).sort((a, b) => a - b);
export const picUrl = (id) => new URL(`../assets/tojo_kabuto/${id}.webp`, import.meta.url).href;
// 段の絵（横に七つ並んだ一枚から一つ）。大きさは置く側の枠いっぱい
export const kumiPic = (id, dan, cls = '') => `<i class="${cls}" aria-hidden="true" style="background:url('${picUrl(id)}') ${((Math.max(1, dan) - 1) / (DAN - 1) * 100).toFixed(3)}% 50%/${DAN * 100}% 100% no-repeat"></i>`;
