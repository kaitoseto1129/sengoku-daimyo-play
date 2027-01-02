// K2011（kaito 1/1 夜「銭だけにしてもらったでしょ。戦をプレイして、お金の辻褄を合わせて。コンティニューを銭で払う。問屋の武具の金額、銭のそもそもの購入、ここを見直して」）
//   銭の辻褄の一か所（?zeni1=1 の時だけ。旗が無ければ何も変えない）。紙 docs/specs/zeni_keizai_0101.md
//   ① やり直しの値（倒れた時の札・battle_retry.js が読む）② 問屋の値（ここで品の表の値を一度だけ書き換える＝問屋・城下の店・おすすめが皆 同じ値を読む）
//   ③ 銭を現金で買う品の表（App Store Connect の設定が済むまで画面には出さない。紙と同じ数をここに置くだけ）
//   保存（state.js の save・load・migrate）には触らない。値は貫（一貫＝千文）。画面は文の数（銭 1,500）
import { ITEMS, HORSES } from './state.js';
import { GUN_KINDS } from './gun_kinds.js';
import { CHOKU_KINDS } from './choku.js';

export const ZENI1 = typeof location !== 'undefined' && /[?&]zeni1=1(&|$)/.test(location.search || '');

// ② 問屋の値（貫）。物差し＝並の遊び手（一戦 約 17 貫・紙の 2 章）が 2〜4 戦で良い武具を一つ（馬は 4〜5 戦）。小物は一戦で買える。前の値は紙の 4 章の表
export const PRICE_ITEM = { suneate: 8, haidate: 10, kote: 14, yumi: 16, spear5: 18, spear1: 24, katana: 24, hat2: 30, body1: 40, spear3: 40, haori: 45, spear2: 50, spear4: 60, hat3: 60, teppo: 60, body2: 65 };
export const PRICE_HORSE = { daba: 20, hayate: 75, iwane: 80 };
export const PRICE_GUN = { tan: 50, shi: 85 };
// 兵の補充（文・一人）。前は槍 50＝組 30 人を全部失っても 1.5 貫で、兵を失っても痛くなかった（穴の紙 5）。三倍にして、十人で一回目のやり直しと同じほど
export const PRICE_CHOKU = { spear: 150, bow: 200, gun: 300, cavalry: 700 };
if (ZENI1) {
  for (const [id, c] of Object.entries(PRICE_ITEM)) if (ITEMS[id] && ITEMS[id].cost) ITEMS[id].cost = c;
  for (const [id, c] of Object.entries(PRICE_HORSE)) if (HORSES[id] && HORSES[id].cost) HORSES[id].cost = c;
  for (const [id, c] of Object.entries(PRICE_GUN)) if (GUN_KINDS[id] && GUN_KINDS[id].cost) GUN_KINDS[id].cost = c;
  for (const [id, c] of Object.entries(PRICE_CHOKU)) if (CHOKU_KINDS[id]) { CHOKU_KINDS[id].one = c; CHOKU_KINDS[id].packCost = c * CHOKU_KINDS[id].pack; }
}

// ① やり直しの値（文）。一回目＝その位の並の一戦の稼ぎの一〜二割。同じ戦で倒れるたびに倍、三回目から先は同じ（四倍で止める）。戦が替わると一回目へ戻る
//   位は RANKS の番号（雑兵 0・足軽 1〜2・足軽大将 3・侍大将 4〜）
export const CONT_BASE = [2000, 2500, 3000, 3500, 4000];
export const CONT_STEP = [1, 2, 4];
export function continuePrice(G, n) {
  const base = CONT_BASE[Math.max(0, Math.min(CONT_BASE.length - 1, G?.rank || 0))];
  return base * CONT_STEP[Math.max(0, Math.min(CONT_STEP.length - 1, n || 0))];
}
export const zeniHave = (G) => Math.round((G?.kan || 0) * 1000);

// ③ 銭を現金で買う品（消耗型）。品の ID・値・名は紙の 6 章と同じ。App Store Connect に品が出来るまで、どの画面もこれを読まない
export const ZENI_PACKS = [
  { id: 'jp.kaito.sengokurisshin.zeni_160', yen: 160, kan: 20, name: '銭 二十貫' },
  { id: 'jp.kaito.sengokurisshin.zeni_480', yen: 480, kan: 70, name: '銭 七十貫' },
  { id: 'jp.kaito.sengokurisshin.zeni_980', yen: 980, kan: 160, name: '銭 百六十貫' },
];
