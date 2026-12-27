// K583 F61（12/24）?f61enui=1（既定は切）：英語の題の「How to play」に日本語が混じる穴（キーボードの操作の二行・走る説明）。
//   screens.js の操作のしかた（title-controls）が「前：${キー}　後ろ：${キー}」「${キー}を押しながら移動すると走ります。」とキー名を字の中に入れて組むので、
//   字を丸ごと引く表では引けない。形（正規表現）で訳す。英語の時だけ i18n.js が読む。日本語の画面は変えない。
// 12/24 F61（司令塔の頼み・?f61enui の中・英語の時だけ・日本語の画は一画素も変えない＝selector は全部 html[lang=en] の下）：
//   ①地図の右下「Castles & affairs」「View」の字が釦の上に寄る（釦は display:flex で align-items が既定の stretch のため）→真ん中へ。
//   ③戦選び（一覧）の札の上の場所の名（.pk-pl）が「Noda and Fukushima, …」と省略で切れる→折り返す。
//   ②記録の図鑑の札（#zk.zk729 .zk-g small）の長い戦名が「Battle of O…」と省略で切れる→折り返して全部見せる（省略しない）。
if (typeof document !== 'undefined' && !document.getElementById('f61enui-css')) {
  const st = document.createElement('style'); st.id = 'f61enui-css';
  st.textContent = `
html[lang=en] .jp.j3 .jp-tools .btn, html[lang=en] .jp.j3 .jp-tools .jp-sidebtn, html[lang=en] #jp-sidebtn, html[lang=en] #jp-toolstgl { align-items: center; justify-content: center; }
html[lang=en] #zk.zk729 .zk-g small { white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; line-height: 1.2; }
html[lang=en] #zk.zk729 .zk-grid2 > li { display: flex; }
html[lang=en] #zk.zk729 .zk-grid2 > li > .zk-g { flex: 1 1 auto; }
html[lang=en] .pk-c .pk-pl { white-space: normal; overflow: visible; text-overflow: clip; text-align: right; line-height: 1.15; overflow-wrap: anywhere; }`;
  document.head.appendChild(st);
}
export default [
  [/^前：(.+?)[　 ]+後ろ：(.+)$/, (m) => `Forward: ${m[1]}   Back: ${m[2]}`],
  [/^左：(.+?)[　 ]+右：(.+)$/, (m) => `Left: ${m[1]}   Right: ${m[2]}`],
  [/^(.+?)を押しながら移動すると走ります。$/, (m) => `Hold ${m[1]} while moving to run.`],
  // 出世の札（promoScreen）の役名の下「（15人の組頭）」が日本語のまま残る
  [/^（(\d+)人の組頭）$/, (m) => `(Squad leader of ${m[1]})`],
];
