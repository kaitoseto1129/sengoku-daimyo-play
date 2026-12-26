// K516 英語：設定（extras_screen.js）の中の画面・購入の確かめの一行・二人で出陣の札に残っていた字（12/04 クラウド F06）。
//   [日本語, 英語] の並びと形だけの表。i18n.js が addEn に渡す。日本語の画面は変えない。
export default [
  // 設定の口
  ['画面と音', 'Display & sound'], ['今日のお題', 'Today’s tasks'], ['武具の図鑑', 'Gear guide'], ['遊び方', 'How to play'], ['クレジット', 'Credits'], ['規約・プライバシー', 'Terms & privacy'], ['問い合わせ', 'Contact'],
  // 今日のお題
  [/^開いた日：(\d+)日（あと(\d+)日で褒美）$/, (m) => `Days opened: ${m[1]} (${m[2]} more for a reward)`], [/^開いた日：(\d+)日$/, (m) => `Days opened: ${m[1]}`],
  [/^(\d+)日$/, (m) => `${m[1]} days`], [/^褒美の飾り (.+)$/, (m) => `Reward marks: ${m[1].replace(/日/g, '').split('・').join(', ')} days`],
  ['十人討つ', 'Beat 10 foes'], ['二十五人討つ', 'Beat 25 foes'], ['戦に勝つ', 'Win a battle'], ['十五分以内に勝つ', 'Win within 15 minutes'], ['鉄砲で十人', 'Beat 10 with a gun'], ['槍で十五人', 'Beat 15 with a spear'],
  ['評定で甲を取る', 'Get the top grade'], ['稲生で勝つ', 'Win at Ino'], ['桶狭間で勝つ', 'Win at Okehazama'], ['二つの戦に勝つ', 'Win two battles'],
  ['友を誘う', 'Invite a friend'], ['自分の紋の番号：', 'Your crest number: '], ['番号を送る', 'Send number'], ['友の紋の番号', 'Friend’s crest number'], ['友の番号（六桁）', 'Friend’s number (6 digits)'],
  ['友の番号を入れて日輪をもらう', 'Enter it to get the Sun crest'], ['友の番号を入れた。前立の日輪をもらった', 'Friend’s number entered. You got the Sun crest.'], ['写した', 'Copied'],
  ['番号が違う。六桁を確かめて', 'Wrong number. Check the 6 digits.'], ['自分の番号は入れられない', 'You cannot enter your own number.'], ['この端末では入れ済み', 'Already entered on this device.'],
  // 武具の図鑑の部位
  ['得物', 'Weapon'], ['頭', 'Head'], ['腕', 'Arms'], ['腿', 'Thighs'], ['脛', 'Shins'],
  // 実績
  ['横槍', 'Flank attack'], ['足軽へ', 'To Ashigaru'], ['侍大将へ', 'To Samurai General'], ['金ヶ崎の殿', 'Kanegasaki rear guard'], ['竹束の陰', 'Behind the bamboo shields'], ['ほかの筋書き・天下の地図の実績', 'Achievements from other stories and the realm map'],
  // 遊び方
  [/^(\d)．出陣で戦を選ぶ$/, (m) => `${m[1]}. Pick a battle from Sortie`], [/^(\d)．左で歩く・右で見る$/, (m) => `${m[1]}. Left to walk, right to look`], [/^(\d)．ピンへ向かう$/, (m) => `${m[1]}. Head for the pin`],
  [/^(\d)．赤い縁の旗が敵$/, (m) => `${m[1]}. Red-edged flags are foes`], [/^(\d)．手柄で位が上がる$/, (m) => `${m[1]}. Feats raise your rank`], [/^(\d)．武具を買って次へ$/, (m) => `${m[1]}. Buy gear and go on`],
  // クレジット
  ['作：kaito', 'Made by kaito'], ['標高：国土地理院 地理院タイル', 'Elevation: GSI Tiles, Geospatial Information Authority of Japan'], ['3Dの頭：Lee Perry-Smith（CC BY 3.0）', '3D head: Lee Perry-Smith (CC BY 3.0)'],
  ['胴丸のスキャン：Giravolt（CC BY 4.0）', 'Do-maru armor scan: Giravolt (CC BY 4.0)'], ['人の動き：three.js の見本（Mixamo）', 'Motion: three.js examples (Mixamo)'],
  ['そのほかの写真・素材の出所も、作り手の控えにまとめてあります。', 'Sources of other photos and assets are kept in the maker’s notes.'],
  // 規約・プライバシー
  ['プライバシー', 'Privacy'], ['広告', 'Ads'], ['買い物', 'Purchases'], ['利用', 'Use'], ['メールを書く', 'Write an email'],
  [/^名前・メール・位置など、あなたを特定する情報は集めません。進みの記録は、この端末（と、使う設定なら iCloud）にだけ置きます。不具合を直すため、名前の無い遊びの記録（どの戦を遊んだか・重さ・誤り）を Google アナリティクスと GoatCounter（数えるだけの集計）へ送ります。設定の「遊びの記録を送る」を切ると送りません。くわしくは (\S+)$/,
    (m) => `We do not collect anything that identifies you, such as your name, email or location. Your progress stays on this device (and in iCloud if you use it). To fix problems, we send nameless play records (which battles you played, speed, errors) to Google Analytics and GoatCounter (a simple counter). Turn off "Send play records" in Settings to stop this. Details: ${m[1]}`],
  ['アプリでは、戦に勝った後にだけ広告が出ます（戦の中・負けた後・題の画面には出ません）。広告の会社は、端末の広告用の番号を使う事があります。使わせるかは、初めに出る問いと端末の設定で選べます。前に『広告を消す』を買った人には出ません。',
    'In the app, ads show only after you win a battle (never during a battle, after a loss, or on the title screen). The ad company may use your device’s advertising ID. You choose whether to allow it in the first prompt and in your device settings. If you bought "Remove ads" before, you see no ads.'],
  [/^支払いは ?(App Store|Google Play) ?で行い、カードの番号などはこのゲームに届きません。買った品は、端末を替えても「購入を復元する」で戻せます。定期購読は売っていません。前に買った『広告を消す』の自動の更新は、端末の設定の「サブスクリプション」で止められます。利用の約束は Apple の標準の利用規約（(\S+?)）に従います。$/,
    (m) => `You pay through the ${m[1]}; card numbers never reach this game. Items you bought come back on a new device with "Restore purchases". We sell no subscriptions. If you bought "Remove ads" before, stop its renewal under Subscriptions in your device settings. Use follows Apple’s standard license agreement (${m[2]}).`],
  ['個人で楽しむために使えます。史実をもとにした物語で、描き方には創作が混じります。', 'For personal enjoyment. The story is based on history, with some fiction in how it is told.'],
  // 問い合わせ
  ['不具合・ひとこと（240字まで）。名前や連絡先は書かないでください', 'A problem or a short note (up to 240 characters). Please do not write your name or contact details.'], ['不具合・ひとこと', 'Problem or note'],
  [/^あと(\d+)字$/, (m) => `${m[1]} left`], ['作り手へ送る', 'Send to the maker'], ['返事がほしい：メールで送る', 'Want a reply? Send by email'], ['メールで送る', 'Send by email'],
  ['遊びの記録を送らない設定のため、ここからは送れません。メールで送ってください', 'Play records are off, so you cannot send from here. Please send by email.'], ['書いてから送ってください', 'Write something first.'], ['送りました', 'Sent'],
  ['ありがとうございます。作り手へ届きました（返事は出せません）', 'Thank you. It reached the maker (we cannot reply).'], ['送れませんでした。メールで送ってください', 'Could not send. Please send by email.'],
  // 問屋（tonya_ui.js）の槍刀・弓鉄砲・兵の欄
  [/^いまの小判 ([\d,]+)$/, (m) => `Koban now: ${m[1]}`], ['大身', 'Omi (great spear)'], ['十文字', 'Jumonji (cross spear)'], ['腰の打刀。速く斬れ、受け流しやすい', 'The sword at your hip. Fast cuts, easy to parry with.'],
  ['遠くの敵を射る。山なりにも飛び、矢は二十四本', 'Shoots distant foes. Can arc over cover. 24 arrows.'], ['並筒', 'Standard gun'], ['短筒', 'Short gun'], ['士筒', 'Long gun'],
  [/^(命中|軽さ|装填|取り回し) (\d)／(\d)$/, (m) => `${{ 命中: 'Accuracy', 軽さ: 'Lightness', 装填: 'Reload', 取り回し: 'Handling' }[m[1]]} ${m[2]}/${m[3]}`],
  [/^([\d.]+)kg・威力は同じ$/, (m) => `${m[1]} kg · same power`],
  ['六匁玉の並の火縄銃。狙い・込め・重さの釣り合いが良い', 'A standard matchlock. Good balance of aim, reload and weight.'], ['筒の短い軽い鉄砲。すぐ構えられ込めも早いが、遠くでは散る', 'A short, light gun. Quick to aim and reload, but scatters at range.'],
  ['筒の長い重い鉄砲。遠くまでよく当たるが、込めと構えに手間がかかる', 'A long, heavy gun. Hits well at range, but slow to reload and aim.'], ['足軽大将から', 'From Ashigaru captain rank'],
  ['足軽に上がると直属兵を持てます', 'Reach Ashigaru rank to keep your own troops.'], ['槍足軽', 'Spear foot soldiers'], ['弓足軽', 'Bow foot soldiers'], ['騎馬兵', 'Horsemen'],
  [/^(\d+)人 銭([\d,]+)$/, (m) => `${m[1]} ${m[1] === '1' ? 'man' : 'men'} · ${m[2]} coins`],
  // 戦の後の札（桶狭間の勝ちの後の台詞と評定）
  ['「義元公を討ち取ったぞ！」', '"Lord Yoshimoto is slain!"'], ['「お主の槍も見ておった。手柄じゃ。」', '"I saw your spear at work. Well done."'], ['「今日からお主は足軽じゃ。」', '"From today you are an ashigaru."'], ['「ははっ。」', '"Yes, my lord."'],
  ['戦場での働き', 'Your work on the field'], ['皆が見ておった', 'Everyone was watching'],
  ['北↑', 'N↑'], ['岡崎城', 'Okazaki Castle'], ['駿河へ', 'To Suruga'],   // 勝ちの後の振り返りの地図（桶狭間）
  // 見た目の品の購入の確かめ（cosmetics.js）：『品の名（300円）』と説明の一行
  // 12/24 F64（?f61usd=1 の時だけ）：Web のドル建ての試し。i18n_en_purchase.js の表（円→ドル）と同じ値。旗が無ければ今までどおり ¥
  [/^(.+)（(\d+)円）$/, (m, tr) => `${tr(m[1])} (${(typeof location !== 'undefined' && /[?&]f61usd=1/.test(location.search) && { 800: '$4.99', 300: '$1.99' }[m[2]]) || '¥' + m[2]})`],
  ['胴も兜も朱の漆。遠くからも目立つ。', 'Vermilion lacquer on body and helmet. Stands out from afar.'], ['胴も兜も朱の漆。遠くからも目立つ', 'Body and helmet in red lacquer. Stands out from afar.'],
  ['金の胴に紺の糸。大将らしい輝き。', 'A gold body with navy lacing. Shines like a commander.'], ['金の胴に紺の糸。大将らしい輝き', 'Gold body with navy lacing. Shines like a commander.'],
  ['黒い漆に紺の糸。落ち着いた渋い色。', 'Black lacquer with navy lacing. A calm, sober look.'], ['黒い漆に紺の糸。落ち着いた渋い色', 'Black lacquer with navy lacing. Calm and subdued.'],
  ['兜の前に金の三日月。', 'A gold crescent moon on the helmet.'], ['兜の前に金の三日月', 'A gold crescent moon on the helmet'],
  ['兜の前に高い金の天衝。', 'Tall gold horns (tentsuki) on the helmet.'], ['兜の前に高い金の天衝', 'Tall gold horns on the helmet front'],
  ['兜の前に朱の日輪。', 'A vermilion sun disc on the helmet.'], ['兜の前に朱の日輪', 'A red sun disc on the helmet front'],
  ['背の旗を朱に。', 'Makes your back flag vermilion.'], ['背の旗を朱に', 'Make your back banner red'],
  ['背の旗を白に。', 'Makes your back flag white.'], ['背の旗を白に', 'Makes your back flag white'],
  ['灰色に白の混じる毛の馬。', 'A gray horse flecked with white.'], ['灰色に白の混じる毛の馬', 'A gray horse flecked with white'],
  ['黒くつやのある毛の馬。', 'A glossy black horse.'], ['黒くつやのある毛の馬', 'A glossy black horse'],
  ['鮮やかな緋の羅紗の陣羽織。', 'A bright scarlet wool surcoat.'], ['鮮やかな緋の羅紗の陣羽織', 'A bright scarlet wool surcoat'],
  ['深い紺の羅紗の陣羽織。', 'A deep navy wool surcoat.'], ['深い紺の羅紗の陣羽織', 'A deep navy wool surcoat'],
  // 購入の確かめ・二人で出陣
  [/^支払いは ?(.+?) ?で行います。(.*)$/, (m, tr) => `You pay ${/Stripe/.test(m[1]) ? 'by card (Stripe)' : 'through ' + m[1]}. ${m[2] ? tr(m[2]) : ''}`.trim()],
  ['支払いの画面は別の窓で開きます。買った後は取り消せません。', 'The payment page opens in another window. Purchases cannot be undone after buying.'],
  [/^Play "(.+)" together$/, (m, tr) => `Play "${tr(m[1])}" together`],
];
