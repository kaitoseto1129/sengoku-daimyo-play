// K516 英語：購入の札（完全版・章・全部入り・鍵の入力・買う前の確認）と記録の画面の字（クラウド46・11/27）
// 英語の時だけ i18n.js の末尾から読む。値段は円のまま（¥800）で、店から届いた値段の字もそのまま通す。
// 12/24 F61 ?f61usd=1（既定は切・司令塔の頼み）：アメリカ向けの Web 版をドル建てにすると kaito が決めた時に使う用意。英語の画面の「N円」の字だけを下の表のドルに替える。
//   【請求は触らない】Stripe の請求は円のまま。Worker 側のドルの価格 ID（platform.js の STRIPE_USD）が入るまで、旗は入れない（入れると札と請求が食い違う）。
//   値は「仮」＝kaito の決め待ち。アプリ（StoreKit）の値段は店の字がそのまま出るので、この表には関係しない。
const USD_ON = typeof location !== 'undefined' && /[?&]f61usd=1/.test(location.search);
const USD = { '1,500': '$9.99', '800': '$4.99', '2,800': '$17.99', '3,100': '$21.99', '300': '$1.99' };   // 仮
const usd = (n) => (USD_ON && USD[n] ? USD[n] : null);
const yen = (s) => String(s).replace(/月(\d[\d,]*)円/g, (m, n) => (usd(n) ? usd(n) + '/month' : '¥' + n + '/month')).replace(/(\d[\d,]*)円/g, (m, n) => usd(n) || '¥' + n);
const F75PAY = typeof location !== 'undefined' && /[?&]f75pay=1/.test(location.search);   // 12/23 F75/F77：K576 のため、買う札の英語の変更は ?f75pay=1 の後ろ（既定は前の書き方）
const CH = { '第二章 豊臣編': 'Chapter 2: Toyotomi', '第三章 徳川編': 'Chapter 3: Tokugawa' };
// 12/24 F64（?f75pay=1 の買う釦・?f61usd=1 の時だけ）：釦の（¥800）が札の中の $4.99 と食い違わないよう、円の値だけ同じ表のドルに替える（店の字 $ ・€ はそのまま）
const usdPrice = (s) => { const k = /^¥\s?(\d[\d,]*)$/.exec(s); return k && usd(k[1]) ? usd(k[1]) : s; };
const price = (p, pre = '') => (p ? `${pre}${yen(p)}` : '');
export default [
  // 完全版・章の札
  // 天下布武期と天正期（?tenka1=1）
  [/^天下布武期の(\d+)戦は、ずっと無料で遊べます。天正期を買うと、残りの(\d+)戦がすべて開きます。$/, (m) => `The ${m[1]} battles of the Tenka Fubu Period are free to play forever. The Tensho Period unlocks the remaining ${m[2]}.`],
  ['完全版の購入', 'Buy the full version'],
  [/^(第二章 豊臣編|第三章 徳川編)の購入$/, (m) => `Buy ${CH[m[1]]}`],
  [/^最初の(\d+)戦は、ずっと無料で遊べます。完全版を買うと、残りの(\d+)戦がすべて開きます。$/, (m) => `The first ${m[1]} battles are free to play forever. The full version unlocks the remaining ${m[2]}.`],
  [/^一度買えば、ずっと遊べます（買い切り(?:・(.+))?）。$/, (m) => `Buy once and play forever${m[1] ? ` (one-time purchase, ${yen(m[1])})` : ' (one-time purchase)'}.`],
  [/^買うと(\d+)戦が開きます(?:（(.+)）)?。一度買えば、ずっと遊べます（買い切り(?:・(.+))?）。$/, (m, tr) => `Buying unlocks ${m[1]} battles${m[2] ? ` (${tr(m[2])})` : ''}. Buy once and play forever${m[3] ? ` (one-time purchase, ${yen(m[3])})` : ' (one-time purchase)'}.`],
  ['本能寺の後、秀吉に付いて天下統一まで戦う。山崎から小田原まで。侍大将から部将・城主・大名へ。', 'After Honnoji, fight at Hideyoshi’s side until the unification of Japan, from Yamazaki to Odawara. Rise from samurai commander to general, castle lord and daimyo.'],
  ['豊臣の世が崩れ、徳川に付いて関ヶ原から大坂の陣まで戦う。伏見城から天王寺・岡山まで。', 'As the Toyotomi order crumbles, fight for the Tokugawa from Sekigahara to the Siege of Osaka, from Fushimi Castle to Tennoji and Okayama.'],
  ['購入の準備中です。今はすべての戦を遊べます。', 'Purchases are being prepared. You can play every battle for now.'],
  [/^支払いは ?(App Store|Google Play) ?で行います。(.*)$/, (m, tr) => `Payment is made through the ${m[1]}. ${m[2] ? tr(m[2]) : ''}`.trim()],
  ['買った後は取り消せません。', 'Purchases cannot be undone after buying.'],
  ['払った月の分は、途中で解約しても戻りません。', 'The month you paid for is not refunded, even if you cancel partway.'],
  ['全部入り：完全版・豊臣編・徳川編と見た目の品10点が開きます（『広告を消す』は入りません）', 'Oda, Toyotomi & Tokugawa set: unlocks the full version, the Toyotomi and Tokugawa chapters and 10 cosmetic items.'],
  // K673⑥ 12/05 クラウド：『全部入り』は家の編8家ともしも編を含まず誤解を招く→中身の分かる名に
  ['織田・豊臣・徳川セット：完全版（織田家編）・豊臣編・徳川編と見た目の品10点が開きます', 'Oda, Toyotomi & Tokugawa set: unlocks the full version (Oda), the Toyotomi and Tokugawa chapters and 10 cosmetic items.'],
  ['織田・豊臣・徳川セット：豊臣編・徳川編が開きます（織田家編は無料）', 'Oda, Toyotomi & Tokugawa set: unlocks the Toyotomi and Tokugawa chapters (the Oda chapter is free).'],
  ['織田・豊臣・徳川セット：完全版（織田家編の残り）・豊臣編・徳川編が開きます', 'Oda, Toyotomi & Tokugawa set: unlocks the rest of the Oda chapter, the Toyotomi and Tokugawa chapters.'],
  [/^織田・豊臣・徳川セットで買う(?:（(.+?)(?:・別々だと(.+))?）)?$/, (m) => `Buy the Oda, Toyotomi & Tokugawa set${m[1] ? ` (${yen(m[1])}${m[2] ? `, ${yen(m[2])} if bought separately` : ''})` : ''}`],
  [/^(第二章 豊臣編|第三章 徳川編)を買う(?:（(.+)）)?$/, (m) => `Buy ${CH[m[1]]}${m[2] ? ` (${yen(m[2])})` : ''}`],
  [/^完全版を買う(?:（(.+)）)?$/, (m) => `Buy the full version${m[1] ? ` (${yen(m[1])})` : ''}`],
  [/^全部入りで買う(?:（(.+?)(?:・別々だと(.+))?）)?$/, (m) => `Buy the Oda, Toyotomi & Tokugawa set${m[1] ? ` (${yen(m[1])}${m[2] ? `, ${yen(m[2])} if bought separately` : ''})` : ''}`],
  ['購入を復元する', (F75PAY ? 'Restore Purchases' : 'Restore purchases')],   // App Store の決まり（アプリ内課金の復元の釦）の書き方に合わせて頭文字を大文字に
  ['買った鍵を入れる', 'Enter your purchase key'],
  ['買った鍵は、購入先からの便りに書いてあります。鍵を写し取って、ここに貼ってください。', 'Your key is written in the message from the store. Copy it and paste it here.'],
  ['買い終えると、購入先からの便りに鍵が届きます。鍵を写し取って、ここに貼ってください。', 'When your purchase is complete, the key arrives in a message from the store. Copy it and paste it here.'],
  ['買った鍵', 'Purchase key'],
  ['鍵を確かめる', 'Check key'],
  ['買わずに戻る', 'Go back without buying'],
  // 知らせ
  ['購入の画面を開いています…', 'Opening the purchase screen…'],
  ['購入を確かめています…', 'Checking your purchase…'],
  ['鍵を確かめています…', 'Checking the key…'],
  ['購入を確かめられませんでした。少し後でもう一度', 'Could not confirm the purchase. Please try again in a moment.'],
  ['通信できません。つながる所でもう一度押してください', 'No connection. Please try again where you are connected.'],   // 12/19 F61 K583：武具屋の通信切れの字（英語が日本語のまま残っていた）
  ['保護者の承認を待っています。承認されると、ここが開きます', 'Waiting for approval from a parent or guardian. This will unlock once it is approved.'],
  ['購入の画面が開きませんでした。もう一度押してください', 'The purchase screen did not open. Please tap again.'],
  ['購入の画面を開けませんでした', 'Could not open the purchase screen.'],
  ['買えませんでした。少し後でもう一度', 'The purchase did not go through. Please try again in a moment.'],
  ['復元できる購入はありません', 'No purchases to restore.'],
  ['復元しました', 'Restored.'],
  ['復元できませんでした。少し後でもう一度', 'Could not restore. Please try again in a moment.'],
  ['この端末では復元できません', 'Restoring is not available on this device.'],
  ['時間がかかっています。少し後でもう一度', 'This is taking a while. Please try again in a moment.'],
  ['鍵が違います。便りの鍵をそのまま貼ってください', 'That key is not right. Paste the key from the message exactly as it is.'],
  ['つながりません。少し後でもう一度', 'Cannot connect. Please try again in a moment.'],
  ['返事がありません', 'No reply.'],
  ['開けません', 'Could not open.'],
  // 広告を消す（定期購読）・見た目の品の確認札
  [/^広告を消す（(.+)）$/, (m) => `Remove ads (${yen(m[1])})`],
  [/^(月?\d[\d,]*円)で広告を消す$/, (m) => `Remove ads for ${yen(m[1])}`],
  ['勝った後の広告が出なくなります。戦の中には、もとから広告は出ません。', 'Ads after a victory stop appearing. There are never ads during a battle.'],
  ['1か月ごとに自動で更新します。止める時は、端末の設定の「サブスクリプション」から解約できます。', (F75PAY ? 'Renews automatically every month until you cancel. Cancel at least 24 hours before the renewal date in your device’s subscription settings (iPhone: Settings > your name > Subscriptions).' : 'Renews automatically every month. To stop, cancel under “Subscriptions” in your device settings.')],
  [/^(\d[\d,]*円)で買う$/, (m) => `Buy for ${yen(m[1])}`],
  // 12/13 F17（K583）：アプリの店の値段（__iapState の d）は国の店の書き方のまま来る（米国の店なら $1.99・欧州なら 1,99 € など）。円以外の値段の『〜で買う』が日本語のまま残っていた
  [/^((?:[¥$€£₩]|US\$|A\$|C\$)\s?\d[\d.,]*|\d[\d.,]*\s?(?:€|£|kr|zł))で買う$/, (m) => `Buy for ${m[1]}`],
  [/^(.+?)（((?:[¥$€£₩]|US\$|A\$|C\$)\s?\d[\d.,]*|\d[\d.,]*\s?(?:€|£|kr|zł))）$/, (m, tr) => { const a = tr(m[1]); return a === m[1] ? undefined : `${a} (${m[2]})`; }],   // 見た目の品の確かめの札の題『朱漆の具足（赤備え）（$1.99）』
  // 12/19 F64（K583）：英語の時の値段の書き方の残り（CHF 1.90・R$ 59,90・MX$199.00 など通貨の符号が三字までの国と、広告を消すの『月』が残る）
  [/^((?:[A-Z]{2,3}\$?|[A-Z]\$)\s?\d[\d.,]*|\d[\d.,]*\s?[A-Z]{3})で買う$/, (m) => `Buy for ${m[1]}`],
  [/^広告を消す（月(.+)）$/, (m) => `Remove ads (${m[1]}/month)`],
  [/^(月?)((?:[A-Z]{2,3}\$?|[A-Z]\$)\s?\d[\d.,]*)で広告を消す$/, (m) => `Remove ads for ${m[2]}${m[1] ? '/month' : ''}`],
  [/^(月?)((?:[¥$€£₩]|US\$|A\$|C\$)\s?\d[\d.,]*)で広告を消す$/, (m) => `Remove ads for ${m[2]}${m[1] ? '/month' : ''}`],
  ['見た目だけで、強さは変わりません。買うと、城下と戦でいつでも着られます。', 'Looks only; strength does not change. Once bought, you can wear it in town and in battle any time.'],
  [/^利用規約：(https?:\/\/\S+)$/, (m) => `Terms of Use: ${m[1]}`],
  [/^プライバシー：(https?:\/\/\S+)$/, (m) => `Privacy Policy: ${m[1]}`],
  ['自動で写せませんでした。選んである字を写してください', 'Could not copy automatically. Please copy the selected text.'],
  ['自動で写せませんでした。下の結果の文を選んで写してください', 'Could not copy automatically. Please select and copy the result text below.'],
  // 記録の画面
  [/^枠(\d)：(.+)$/, (m) => `Slot ${m[1]}: ${m[2]}`],
  ['最高の評定を見る（年表は最後の結果）', 'View best review (the timeline shows the last result)'],
  ['最高の評定の記録なし', 'No best review recorded'],
  // 12/12 F11 K583：英語の時に残っていた二つ（武具屋と確かめの札の値段が届く前の『買う』・鍵の札の誤りの字の頭の『！』で表が引けなかった）
  ['買う', 'Buy'],
  [/^！(.+)$/, (m, tr) => `! ${tr(m[1])}`],
  ['まだ戦の記録がありません。戦を終えると年表に残ります。', 'No battle records yet. Finished battles appear in the timeline.'],
  // 12/23 F75（?f75pay=1）：購読の開示と返金の一文（App Store の決まり）
  [/^お支払いは、購入を決めた時に(Apple ID|Google アカウント)へ請求されます。$/, (m) => `Payment is charged to your ${m[1] === 'Apple ID' ? 'Apple ID' : 'Google account'} when you confirm the purchase.`],
  ['1か月ごとに自動で更新します。止めない限り続きます。', 'Renews automatically every month until you cancel.'],
  ['止める時は、更新の24時間前までに、「設定 > 自分の名前 > サブスクリプション」から止めてください。', 'To stop, cancel at least 24 hours before the renewal date in Settings > your name > Subscriptions.'],
  ['止める時は、更新の24時間前までに、端末の設定の「定期購入」から止めてください。', 'To stop, cancel at least 24 hours before the renewal date under Subscriptions in Google Play.'],
  [/^返金は(App Store|Google Play)の決まりに従います。$/, (m) => `Refunds are handled by the ${m[1]}.`],
  // 12/24 F64（K583・?f75pay=1 の中だけ・既定は前のまま）：店の値の字（$9.99・¥1,500）で届くと、上の「見た目の品の題（値）」の形が先に取って『Buy Full version ($9.99)』（頭文字大文字・the なし）になり、円の形・Web の『Buy the full version (¥1,500)』と揺れた。値の字の形でも、値の無い形でも同じ『Buy the full version』に揃える（この三つは表の後ろ＝先に当たる）
  // 12/24 F64（?f64rest=1 の時だけ出る字）：章の札で復元して、ほかの購入だけ戻った時
  ['ほかの購入は戻しました。この品は見つかりませんでした', 'Your other purchases were restored. This item was not found.'],
  ...(F75PAY ? [
    // 12/24 F64（K583・?f75pay=1）：Web の買う札（Stripe）の一段『支払いはカード（Stripe）で行います。…返金はカード（Stripe）の決まりに従います。』が、前半だけ英語で後半が日本語で残っていた
    [/^支払いはカード（Stripe）で行います。(支払いの画面は別の窓で開きます。)?返金はカード（Stripe）の決まりに従います。$/, (m) => `You pay by card (Stripe). ${m[1] ? 'The payment page opens in a separate window. ' : ''}Refunds are handled by Stripe.`],
    [/^完全版を買う（((?:[¥$€£₩]|US\$|A\$|C\$)\s?\d[\d.,]*|\d[\d.,]*\s?(?:€|£|kr|zł))）$/, (m) => `Buy the full version (${usdPrice(m[1])})`],
    [/^(第二章 豊臣編|第三章 徳川編)を買う（((?:[¥$€£₩]|US\$|A\$|C\$)\s?\d[\d.,]*|\d[\d.,]*\s?(?:€|£|kr|zł))）$/, (m) => `Buy ${CH[m[1]]} (${usdPrice(m[2])})`],
    ['完全版を買う', 'Buy the full version'],
  ] : []),
  ['織田・豊臣・徳川セット：天正期・豊臣編・徳川編が開きます', 'Oda, Toyotomi & Tokugawa set: unlocks the Tensho Period, the Toyotomi and Tokugawa chapters.'],
  // 本編の品の呼び名が「天正期」の字（?tenka1=1）も、前の「完全版」の行で訳して名だけ替える
  [/^([^]*?)天正期([^]*)$/, (m, tr) => tr(`${m[1]}完全版${m[2]}`).replace(/full version/gi, 'Tensho Period')],
  // 1.16：本編の呼び名が「織田編」になった字は、前の「完全版」の行で訳す
  [/^([^]*?)織田編([^家][^]*|)$/, (m, tr) => tr(`${m[1]}完全版${m[2]}`)],
];
