// K583 F61（12/23）：英語の城下「次の戦」の帯の任務の一行（「任務：稲生の戦いへ」）が日本語のまま残る穴。
//   戦ごとの任務文が無い戦は、oda_town.js が「${戦の名}へ」を題にする。その題を「to the Battle of Ino」の形に訳す。
//   英語の時だけ i18n.js が読む。日本語の画面は変えない。戦の名の英語は i18n の戦の名の表から引く（無ければ訳さず戻す）。
import { BATTLES } from './state.js';
const JA = /[぀-ヿ一-鿿]/;
// 戦の表は後から増える（稲生などは起動の後で足される）ので、呼ばれた時に毎回引く
const isBattleName = (n) => BATTLES.some((b) => b.name === n);
export default [
  [/^(.+)へ$/, (m, tr) => {
    if (!isBattleName(m[1])) return undefined;   // 戦の名の題だけ（ほかの「…へ」の字は触らない）
    const e = tr(m[1]); if (!e || JA.test(e)) return undefined;
    return /^(Battle|Siege|Defense|Defence|Assault|Attack)\b/.test(e) ? `to the ${e}` : `to ${e}`;
  }],
];
