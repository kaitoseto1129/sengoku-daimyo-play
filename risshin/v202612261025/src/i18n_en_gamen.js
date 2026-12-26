// K516 英語の画面の見回り（docs/status/jpjoy/en_gamen.md・12/25 JPjoy）の訳の抜け。字そのままで引く表（形より先に引かれる）。
import { ATO } from './settings.js';

// 12/26 戦の後の画面の直し（docs/status/jpjoy/ato_gamen_2.md・?ato=0 で前）：止まった札・試しの戦の一行・年と場所の区切り
const ATO_EN = [
  [/^前回、(?:「(.+)」の|戦の)途中で止まりました。$/, (m, t) => (m[1] ? `Last time, the game stopped during "${t(m[1])}".` : 'Last time, the game stopped during a battle.')],
  ['作り手に知らせると、直す助けになります。', 'Telling the maker helps us fix it.'],
  ['知らせる', 'Send report'], ['知らせない', 'Do not send'],
  [/^メールが開かない時は、宛先 (\S+) へお送りください$/, (m) => `If no mail window opens, send it to ${m[1]}`],
  [/^宛先 (\S+) を写しました$/, (m) => `Address ${m[1]} copied`],
  [/^前回は(?:「(.+)」の)?途中で止まってしまいました。(軽く遊べる設定にしますか？|いちばん軽い設定で遊んでいます。もう一度、戦を選んで「出陣する」を押してください。)$/, (m, t) => `Last time, the game stopped ${m[1] ? `during "${t(m[1])}"` : 'partway'}. ${m[2].startsWith('軽く') ? 'Switch to lighter settings?' : 'You are on the lightest settings. Choose the battle again and press "March".'}`],
  ['影や仕上げを省いて、止まりにくくします。兵の数は変わりません。あとで設定から戻せます。', 'Fewer shadows and effects, so it stops less often. Troop numbers stay the same. You can change it back in Settings.'],
  ['軽くして遊ぶ', 'Play lighter'], ['今のまま遊ぶ', 'Keep as is'],
  ['軽くしました。設定の「軽く遊ぶ」で戻せます', 'Lighter now. You can change it back in Settings'],
  ['このまま遊びます。設定の「軽く遊ぶ」でいつでも軽くできます', 'Keeping it as is. You can make it lighter in Settings anytime'],
  ['試しの戦：褒美と戦功は増えません', 'Trial battle: you gain no reward or merit'],
  // 出陣の札の年と場所『1561年　・　武蔵の生野山』が『1561　, Ikunoyama』になっていた（区切りの前の空きが残り、中黒がコンマになる）
  [/^((?:\d{4}|天文|弘治|永禄|元亀|天正|文禄|慶長|元和)[^　・]*)[　 ]*・[　 ]*(.+)$/, (m, t) => `${t(m[1].trim())} · ${t(m[2].trim())}`],
];

const BASE = [
  // 一時停止の金ヶ崎の三つ目の任務（戦の表の形『〜へ退く』が一文を半分だけ訳していた）
  ['南の狭路で後続を止め、若狭への道へ退く', 'Stop the pursuers on the narrow southern path, then fall back along the road to Wakasa'],
  // 軍議の道筋の見出し（箕作城。部隊の名が『〜の攻め口』で『Attack route: route』になっていた）
  ['木下藤吉郎の攻め口の道筋', 'Route for Kinoshita Tokichiro'],
];

export default ATO ? [...BASE, ...ATO_EN] : BASE;
