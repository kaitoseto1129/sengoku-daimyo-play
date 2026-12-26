// K516（12/05 F42）：結果の札の編の替わり目の釦（「徳川編へ」「史実の終わりへ」「数年後へ」）と終幕の入口の釦が、?lang=en でも日本語のまま残っていた字の訳。
//   英語の時だけ i18n.js が読む。数えた道具：k728_next_chain.mjs（LANG_Q=en）
import { tr } from './i18n.js';
export default [
  ['音の入り切り', 'Sound on/off'], ['進軍を飛ばす', 'Skip the march'],   // 12/09：戦の中の aria-label（k516_map_probe の討死で残っていた二つ）
  ['豊臣編へ', 'To the Toyotomi chapter'], ['徳川編へ', 'To the Tokugawa chapter'],
  // 操作説明（遊び方）
  ['操作説明', 'Controls'], ['移動', 'Move'], ['手元で動かす', 'Move with your thumb'], ['視点（画面を押して開始）', 'Camera (press the screen to start)'],
  ['左押し', 'Press left'], ['突く（押すだけ）', 'Thrust (just press)'], ['手持ち操作器の操作を見る', 'See gamepad controls'],
  ['左の棒', 'Left stick'], ['右の棒', 'Right stick'], ['右の引き金・右肩', 'Right trigger / right bumper'], ['左の棒を押し込む', 'Press in the left stick'], ['三本線の釦', 'Menu button (three lines)'],
  ['戦い方のこつ', 'Battle tips'], ['味方と肩を並べ、囲まれる前に下がる。弓・鉄砲も攻撃を一度押すと放つ。', 'Fight shoulder to shoulder with your allies and fall back before you are surrounded. Bows and matchlocks fire with a single press of attack.'],
  ['用語集', 'Glossary'], ['言葉の意味は、用語集で読めます。', 'You can read what the words mean in the glossary.'], ['用語集を開く', 'Open the glossary'],
  ['手柄（位が上がる点）', 'Deeds (points that raise your rank)'], ['侍・武将', 'Samurai / general'], ['任務か敵の大将', 'Mission or enemy commander'], ['戦功（その戦の出来の点）', 'Merit (score for that battle)'],   // K1490
  ['戦功の仕組み', 'How merit works'], ['任務を果たすと +50。いちばん大きい。', 'Completing the mission gives +50, the biggest reward.'],
  ['囲まれた味方を救うと +20、組で敵の横を突くと +25。', 'Saving surrounded allies gives +20; hitting the enemy flank with your squad gives +25.'],
  ['組の八割が生き残ると +30。', 'If 80% of your squad survives: +30.'],
  ['敵の足軽は一人 +2（11人目から +1、31人目からは 0）。侍は +5、武将は +30。', 'Each enemy ashigaru gives +2 (+1 from the 11th, 0 from the 31st). Samurai give +5; generals give +30.'],
  ['下知に背くと −15、勝手に追い討ちすると −10。', 'Disobeying orders costs −15; pursuing the enemy on your own costs −10.'],
  // 用語集
  ['一覧の言葉を押すと、意味が読めます。', 'Tap a word in the list to read its meaning.'], ['言葉や読みで探す', 'Search by word or reading'], ['見つかりません。短い言葉で探してください。', 'Nothing found. Try a shorter word.'],
  ['采配（さいはい）', 'Saihai (command)'], ['兵に指示を出し、動かすこと。', 'Giving orders to the troops and moving them.'],
  ['陣形（じんけい）', 'Jinkei (formation)'], ['兵の並び方。攻め方や守り方が変わる。', 'How the troops are lined up. It changes how you attack and defend.'],
  ['足軽（あしがる）', 'Ashigaru (foot soldier)'], ['槍や弓、鉄砲を持ち、歩いて集団で戦う兵。', 'Soldiers who fight on foot in groups with spears, bows or matchlocks.'],
  ['組頭（くみがしら）', 'Kumigashira (squad leader)'], ['足軽の小さな集まりである「組」を率いる人。', 'The person who leads a "kumi", a small group of ashigaru.'],
  ['足軽大将（あしがるたいしょう）', 'Ashigaru taisho (ashigaru captain)'], ['いくつもの足軽の組をまとめ、戦いを指揮する人。', 'The person who commands several ashigaru squads in battle.'],
  ['侍大将（さむらいたいしょう）', 'Samurai taisho (samurai commander)'], ['侍や足軽を率いる、部隊の大将。', 'The commander of a unit, leading samurai and ashigaru.'],
  ['下知（げち）', 'Gechi (order)'], ['上の立場の人が出す命令。', 'An order given by someone of higher rank.'],
  ['殿（しんがり）', 'Shingari (rear guard)'], ['退く味方のいちばん後ろを守る部隊。人の名に付く「殿」は敬う呼び方。', 'The unit that guards the very rear of a retreating army. "Dono" after a name is a respectful title.'],
  ['殿軍（でんぐん）', 'Dengun (rear-guard army)'], ['退く味方の後ろを守り、敵を食い止める部隊。', 'A unit that protects the rear of a retreating army and holds the enemy back.'],
  ['備（そなえ）', 'Sonae (battle unit)'], ['槍や鉄砲などの兵をまとめた、ひとまとまりの部隊。', 'A unit that groups soldiers with spears, matchlocks and the like.'],
  ['備え（そなえ）', 'Sonae (battle unit)'], ['槍や鉄砲などの兵をまとめた部隊。「備えを固める」は守りを整えること。', 'A unit grouping soldiers with spears, matchlocks and the like. "Strengthening the sonae" means getting your defense ready.'],
  ['赤備え（あかぞなえ）', 'Akazonae (red-armored unit)'], ['赤い甲冑や旗でそろえた部隊。', 'A unit outfitted in red armor and banners.'],
  ['曲輪（くるわ）', 'Kuruwa (castle enclosure)'], ['土の壁や石垣、堀で囲んだ、城の中の区画。', 'A section of a castle enclosed by earthen walls, stone walls or moats.'],
  ['虎口（こぐち）', 'Koguchi (castle gate)'], ['城や砦の出入り口。敵を通しにくくする工夫がある。', 'The entrance of a castle or fort, built to make it hard for enemies to pass.'],
  ['知行（ちぎょう）', 'Chigyo (fief)'], ['働きへの褒美として、領地やそこからの収入を与えられること。', 'Being granted land, or the income from it, as a reward for your service.'],
  ['与力（よりき）', 'Yoriki (attached retainer)'], ['大将を助けるため、その指揮の下に付けられた武士。', 'A warrior placed under a commander’s orders to assist him.'],
  ['朱印状（しゅいんじょう）', 'Shuinjo (red-seal letter)'], ['赤い印を押した文書。領地や許しを正式に伝える。', 'A document stamped with a red seal. It formally conveys land or permission.'],
  ['合印（あいじるし）', 'Aijirushi (identification mark)'], ['味方を見分けるため、旗や身につける物に付ける印。', 'A mark put on banners or worn items so allies can recognize each other.'],
  ['指物（さしもの）', 'Sashimono (back banner)'], ['誰の兵かを示すため、背中に差す小さな旗などの印。', 'A small banner or mark worn on the back to show whose soldier you are.'],
  ['幟（のぼり）', 'Nobori (banner)'], ['部隊の目印として立てる、縦に長い旗。', 'A tall, narrow banner raised as the mark of a unit.'],
  ['首級（しゅきゅう）', 'Shukyu (severed head)'], ['討ち取った敵の首。戦での手柄を示す証とされた。', 'The head of a slain enemy. It was taken as proof of valor in battle.'],
  ['槍衾（やりぶすま）', 'Yarifusuma (spear wall)'], ['槍をすき間なく並べ、敵の突進を止める構え。', 'A stance with spears lined up without gaps to stop an enemy charge.'],
  ['先手（さきて）', 'Sakite (vanguard)'], ['軍の先頭に立ち、先に敵と戦う部隊。', 'The unit at the head of the army that fights the enemy first.'],
  ['普請（ふしん）', 'Fushin (construction)'], ['城や砦、堀などを作ったり直したりする工事。', 'Work to build or repair castles, forts, moats and the like.'],
  ['兵糧（ひょうろう）', 'Hyoro (provisions)'], ['戦や行軍に備えて用意する、兵の食べ物。', 'Food prepared for soldiers for battle or a march.'],
  ['戦功（せんこう）', 'Senko (merit)'], ['戦であげた手柄。任務を果たすことや味方を助けることも含む。', 'Credit earned in battle. It includes completing missions and helping allies.'],
  ['石高（こくだか）', 'Kokudaka (rice yield)'], ['領地の豊かさを、取れる米の量に置き換えて表した数。', 'A number that expresses the wealth of a domain as the amount of rice it yields.'],
  ['貫（かん）', 'Kan (unit of coins)'], ['銭を数える単位。この遊びでは、買い物や褒美の金額に使う。', 'A unit for counting coins. In this game it is used for prices and reward amounts.'],
  ['閉じる（H）', 'Close (H)'], [/^書状 (\d+)（特別な封）$/, (m) => `Letter ${m[1]} (special seal)`],
  // 操作説明（指の操作・iPhone の遊び方）
  ['画面左下をなぞる', 'Drag on the lower left'], ['画面右下をなぞる', 'Drag on the lower right'], ['触れた所に輪が出ます。上へ動かすと前へ歩く', 'A ring appears where you touch. Move up to walk forward'],
  ['画面右側をなぞる', 'Drag on the right side'], ['画面左側をなぞる', 'Drag on the left side'], ['見る向きを変える', 'Change the direction you look'],
  ['輪の外へ動かす', 'Move outside the ring'], ['指を大きく動かすと走る', 'Move your finger far to run'], ['一度輪の外へ動かすと、指を放すまで走る', 'Move outside the ring once to keep running until you lift your finger'],
  ['右下の「つく」', 'Lower right "Thrust"'], ['左下の「つく」', 'Lower left "Thrust"'], ['やりで攻撃する', 'Attack with the spear'],
  ['左上の「視点」', 'Upper left "View"'], ['自分の目で見る・後ろから見るを切り替える', 'Switch between first-person and behind-the-back views'],
  ['左上の「止める」', 'Upper left "Stop"'], ['戦いを止める', 'Stop the battle'],
  ['左上の釦', 'Upper-left buttons'], ['止める・地図・視点（近い・普通・遠い・一人称）', 'Stop, map, view (near, normal, far, first person)'],
  // 設定の説明
  ['低くすると、指でなぞった時にゆっくり見回せます', 'Lower it to look around more slowly when you drag with your finger'],
  ['歩く場所を右へ、攻撃の丸を左へ移します。見回す場所も左になります', 'Moves the walking area to the right and the attack circles to the left. The area for looking around moves to the left too'],
  ['大きくすると、指で押す丸も広がります。小さくしても押せる広さは保ちます', 'Making it bigger also enlarges the circles you press. Even when small, they stay big enough to press'],
  // 城下：組・日誌
  ['まだ組を持っていない。足軽になれば、組を預かる。', 'You have no squad yet. Once you become an ashigaru, you will be put in charge of one.'], ['まだ記すことはない。', 'Nothing to record yet.'],
  // 馬屋・問屋
  ['乗っている', 'Riding'], ['名を付ける', 'Name it'], ['賜り物', 'Gift'], ['速さ', 'Speed'],
  ['並の馬「月影」', 'Average horse "Tsukikage"'], ['駿馬「岩根」', 'Swift horse "Iwane"'], ['駿馬「疾風」', 'Swift horse "Hayate"'], ['月影', 'Tsukikage'], ['岩根', 'Iwane'], ['疾風', 'Gale'],
  ['並の馬・栗毛', 'Average horse · chestnut'], ['駄馬・栗毛', 'Pack horse · chestnut'], ['駿馬・鹿毛', 'Swift horse · bay'], ['駿馬・黒鹿毛', 'Swift horse · dark bay'], ['駄馬', 'Packhorse'],
  [/^(栗毛|鹿毛|黒鹿毛)・絆 (.+)$/, (m) => `${{ 栗毛: 'Chestnut', 鹿毛: 'Bay', 黒鹿毛: 'Dark bay' }[m[1]]} · bond ${m[2]}`],
  [/^(並の馬「月影」|駄馬|駿馬「岩根」|駿馬「疾風」)を (\d+)(貫|文)で買う$/, (m) => `Buy ${{ '並の馬「月影」': 'the average horse "Tsukikage"', 駄馬: 'the pack horse', '駿馬「岩根」': 'the swift horse "Iwane"', '駿馬「疾風」': 'the swift horse "Hayate"' }[m[1]]} for ${m[2]} ${m[3] === '貫' ? 'kan' : 'mon'}`],
  [/^兵糧と酒を (\d+)貫で配る$/, (m) => `Hand out provisions and sake for ${m[1]} kan`],
  [/^戦で：並の馬に比べ 速さ(\d+)%・体力(\d+)%・息(\d+)%（馬屋で乗り換え）$/, (m) => `In battle: compared with an average horse, speed ${m[1]}%, health ${m[2]}%, breath ${m[3]}% (switch at the stable)`],
  ['手入れで絆が深まると、馬の体力と息が少しずつ伸びる（絆一つにつき4%）', 'As care deepens the bond, the horse’s health and breath grow little by little (4% per bond level)'],
  ['栗毛。癖のない馬。はじめて乗るならこれ', 'Chestnut. A steady horse with no quirks. The one to ride your first time.'], ['癖のない馬。はじめて乗るならこれ', 'An even-tempered horse. The one to ride first.'],
  ['栗毛。荷駄を引いていた小柄な馬。遅く打たれ弱いが、安い', 'Chestnut. A small horse that used to pull cargo. Slow and fragile, but cheap.'], ['荷駄を引いていた小柄な馬。遅く打たれ弱いが、安い', 'A small horse that hauled baggage. Slow and fragile, but cheap.'],
  ['鹿毛。息が長く、少し速い。打たれ弱い', 'Bay. Great stamina and a bit faster. Fragile.'], ['息が長く、少し速い。打たれ弱い', 'Great stamina and a bit faster. Fragile.'],
  ['黒鹿毛。打たれ強く、槍衾にも怯みにくい。息は短い', 'Dark bay. Sturdy and hard to rattle even by a spear wall. Short of breath.'], ['打たれ強く、槍衾にも怯みにくい。息は短い', 'Sturdy and hard to rattle even by a spear wall. Short of breath.'],
  ['月影で馬上から戦う', 'Fight on horseback with Tsukikage'],
  ['戦で：刀と槍で主を守る供 ＋1人', 'In battle: +1 attendant who protects you with sword and spear'], ['戦で：槍で後ろから戦う供 ＋1人', 'In battle: +1 attendant who fights from behind with a spear'],
  ['戦で：鉄砲で後ろから援護する供 ＋1人', 'In battle: +1 attendant who covers you from behind with a matchlock'],
  ['戦で：守り 25%・気力の減り +3割', 'In battle: defense 25%; stamina drain +30%'], ['戦で：突きの間 15%短い・威力 −5%', 'In battle: thrust interval 15% shorter; power −5%'], ['戦で：組の士気 +5', 'In battle: squad morale +5'],
  ['主の替えの槍を担いで付き従い、槍で戦う。安く雇える', 'Follows you carrying your spare spear and fights with a spear. Cheap to hire.'],
  ['腕の立つ侍の若者。刀と槍で主を守り、斬り合いに強い', 'A skilled young samurai. Guards you with sword and spear and excels in melee.'],
  ['自前の火縄銃で、主の後ろから敵を撃つ。込め直しは遅い', 'Shoots enemies from behind you with his own matchlock. Slow to reload.'],
  // 出世の道（ladderScreen）
  ['この姿で稽古場へ', 'To the training ground in this form'], ['馬上の姿で稽古場へ', 'Go to the training ground on horseback'],
  ['別働隊と伏兵', 'Detached units and ambushes'], ['前立の兜', 'Crested helmet'], ['立派な当世具足', 'Fine modern armor (tosei gusoku)'], ['采配', 'Saihai (command)'],
  ['戦功の条件は達成', 'Merit requirement met'], [/^戦功 あと (\d+)$/, (m) => `${m[1]} more merit`], [/^（戦功 (\d+)）。$/, (m) => `(Merit ${m[1]}).`],
  [/^戦功の条件は満たした。任務と上官の評価も必要。上がれるのは「(.+)」の後から（戦ごとに上がれる身分に限りがある）$/, (m) => `The merit requirement is met. You also need mission success and your superior’s approval. You can be promoted only after "${tr(m[1])}" (the rank you can reach is limited at each battle).`],
  [/^戦功の目安 (\d+)（いま (\d+)・あと (\d+)）。任務と上官の評価も必要(?:。ただし上がれるのは「(.+)」の後から（戦ごとに上がれる身分に限りがある）)?$/, (m) => `Merit target ${m[1]} (now ${m[2]}, ${m[3]} to go). You also need mission success and your superior’s approval.${m[4] ? ` You can be promoted only after "${tr(m[4])}" (the rank you can reach is limited at each battle).` : ''}`],
  ['本編の戦功・身分は変わりません。稽古場では、この段の最高の討ち取り数を残します。段を押して選び、下の釦で出陣します。', 'Your merit and rank in the main story do not change. At the training ground, your best kill count for this rank is recorded. Tap a rank to choose it, then head out with the button below.'],
  // 討死の札（deathScreen）と戦の後の「倒れた」札（downInfo）。文は部品の組み合わせで出るので、部品ごとに置き換える
  ['討たれた。命を落とした', 'You have fallen in battle.'], ['討たれた。深手で戦を続けられない', 'You were struck down. Your wounds are too deep to keep fighting.'],
  [/^(.+)（(.+)）、この地に果てる。$/, (m) => `${m[1]} (${tr(m[2])}) falls on this ground.`],
  [/^倒した敵 (\d+)人・累計戦功 (\d+)$/, (m) => `Enemies defeated: ${m[1]} · Total merit: ${m[2]}`],
  ['最後に受けた傷の記録はない。', 'No record of your last wound.'], ['最後の攻撃は分からない', 'The last attack is unknown'],
  [/^次の備え：(.+)$/, (m) => `Next time: ${({ '燃える場所から離れよう': 'get away from burning places', '矢玉は物陰でよける': 'take cover from arrows and bullets', '騎馬は味方の槍の列で受ける': 'meet cavalry at your allies’ spear line', '囲まれる前に味方の列へ戻る': 'return to your allies’ line before you are surrounded' })[m[1]] || m[1]}`],
  [/^(敵の足軽|敵の侍|敵の武将|敵の弓兵|敵の鉄砲兵|敵の騎馬兵|敵の騎馬|敵|.+?)に(矢を射込まれた|鉄砲で撃たれた|矢玉を受けた|馬上から突かれた|背後から突かれた|横から突かれた|正面から打ち負けた|矢を受けた|撃たれた)(。)?(息が切れていた。)?(構えを崩されていた。)?$/, (m) => {
    const who = { '敵の足軽': 'An enemy ashigaru', '敵の侍': 'An enemy samurai', '敵の武将': 'An enemy general', '敵の弓兵': 'An enemy archer', '敵の鉄砲兵': 'An enemy matchlock soldier', '敵の騎馬兵': 'An enemy cavalryman', '敵の騎馬': 'An enemy cavalryman', '敵': 'The enemy' }[m[1]] || tr(m[1]);
    const how = { '矢を射込まれた': 'shot you with an arrow', '鉄砲で撃たれた': 'shot you with a matchlock', '矢玉を受けた': 'hit you with shot', '馬上から突かれた': 'thrust at you from horseback', '背後から突かれた': 'thrust at you from behind', '横から突かれた': 'thrust at you from the side', '正面から打ち負けた': 'overpowered you head-on', '矢を受けた': 'shot you with an arrow', '撃たれた': 'shot you' }[m[2]];
    return `${who} ${how}.${m[4] ? ' You were out of breath.' : ''}${m[5] ? ' Your guard had been broken.' : ''}`; }],
  ['高い所から落ちて傷を負った。', 'You fell from a height and were wounded.'], ['広間の火で傷を負った。控えの間へ退け。', 'Fire in the hall wounded you. Retreat to the side room.'],
  [/^(正面|後ろ|横)から(鉄砲|矢|刀|槍|打ち込み)を受けた。(.*)$/, (m) => {
    const dir = { '正面': 'the front', '後ろ': 'behind', '横': 'the side' }[m[1]];
    const head = { '鉄砲': `Hit by a matchlock shot from ${dir}.`, '矢': `Hit by an arrow from ${dir}.`, '刀': `Cut by a sword from ${dir}.`, '槍': `Thrust by a spear from ${dir}.`, '打ち込み': `Struck from ${dir}.` }[m[2]].replace('from behind', 'from behind').replace('from the front', 'from the front');
    let rest = m[3];
    const pairs = [[/^駆け込む騎馬の一撃。/, 'A charging cavalryman’s blow. '], [/^馬上の敵の一撃。/, 'A blow from a mounted enemy. '], [/^助走は約([\d.]+)秒。/, (x) => `He had a run-up of about ${x[1]} seconds. `],
      [/^十二歩以内に味方の槍の列はいなかった。/, 'No allied spear line was within twelve paces. '], [/^味方の槍の列まで約(\d+)歩。/, (x) => `The allied spear line was about ${x[1]} paces away. `],
      [/^列より敵側へ出ていた。/, 'You had gone ahead of the line toward the enemy. '], [/^列のそばでも、敵へ向いて受ける必要がある。/, 'Even beside the line, you must face the enemy to take the blow. '],
      [/^構えで受けたが、傷が重なった。/, 'You blocked, but the wounds piled up. '], [/^気力が足りず、構えで受けられなかった。/, 'You had no stamina left to guard. '], [/^敵に囲まれていた。/, 'You were surrounded. '], [/^馬で味方の列より約(\d+)歩先へ出ていた。列へ戻り、肩を並べて進もう。/, (x) => `You were on horseback about ${x[1]} paces ahead of the allied line. Return to the line and advance shoulder to shoulder. `]];
    let out = head + ' '; for (let g = 0; g < 12 && rest; g++) { let hit = false; for (const [re, to] of pairs) { const x = rest.match(re); if (x) { out += typeof to === 'function' ? to(x) : to; rest = rest.slice(x[0].length); hit = true; break; } } if (!hit) { out += rest; break; } } return out.trim(); }],
  [/^馬で味方の列より約(\d+)歩先へ出ていた。列へ戻り、肩を並べて進もう。$/, (m) => `You were on horseback about ${m[1]} paces ahead of the allied line. Return to the line and advance shoulder to shoulder.`],
  // 備の札『〇〇の寄せ手の後備え 二』（道明寺ほか・寄せ手の名札。数の「一二三」は元の式が拾えなかった）
  [/^(.+?)の寄せ手の(後備え|後詰|備|手)(?: ([一二三四五六七八九十]))?$/, (m) => { const n = tr(m[1]); if (/[぀-ヿ一-鿿]/.test(n)) return undefined; const R = { 後備え: 'rear guard', 後詰: 'reserve', 備: 'unit', 手: 'unit' }[m[2]]; return `${n}’s attackers' ${R}${m[3] ? ' ' + ('一二三四五六七八九十'.indexOf(m[3]) + 1) : ''}`; }],
  ['松平忠輝', 'Matsudaira Tadateru'], ['……西の空が赤い。大坂のお城が、燃えておる', '...The western sky is red. Osaka Castle is burning.'],
  ['！支払いを開けませんでした。もう一度押してください', '! Could not open the payment page. Please press again.'], ['支払いを開けませんでした。もう一度押してください', 'Could not open the payment page. Please press again.'],
  // K583 Web の支払い（Stripe）の札
  ['別の窓で支払いを済ませてください。済むと、ここが開きます', 'Finish paying in the other window. This opens when you are done.'], ['支払いの画面を別の窓で開いています…', 'Opening the payment page in another window...'], ['支払いの画面を開く', 'Open the payment page'],
  ['完全版が開きました', 'The full version is unlocked'], ['買った品が開きました', 'Your purchase is unlocked'], ['購入を確かめられませんでした', 'We could not confirm the purchase'], ['遊びにもどる', 'Back to the game'],
  ['この端末に保存できませんでした', 'This device could not save your purchase'], ['この鍵を控えて、「買った鍵を入れる」に貼ってください。', 'Write down this key, then paste it into "Enter your purchase key".'],
  ['この端末に保存できず、閉じると消えます。この鍵を控えて、次は「買った鍵を入れる」に貼ってください。', 'This device could not save it, so it will be lost when you close. Write down this key and paste it into "Enter your purchase key" next time.'],
  ['ほかの端末やほかの場では、この鍵を「買った鍵を入れる」に貼ってください。', 'On other devices or sites, paste this key into "Enter your purchase key".'], ['少し後で、この鍵を「買った鍵を入れる」に貼ってください。', 'A little later, paste this key into "Enter your purchase key".'],
  ['買った鍵（cs_ で始まる字）は、払い終えた時の画面に出ます。鍵を写し取って、ここに貼ってください。', 'Your purchase key (it starts with cs_) is shown on the screen after you pay. Copy it and paste it here.'],
  [/^支払いはカード（Stripe）で行います。(支払いの画面は別の窓で開きます。)?(買った後は取り消せません。)?$/, (m) => `You pay by card (Stripe). ${m[1] ? 'The payment page opens in a separate window. ' : ''}${m[2] ? 'Purchases cannot be undone after buying.' : ''}`.trim()],
  // 長篠城などの「兵力の差」の札（bhelp.js strengthBanner・数は漢数字）
  ['兵力の差', 'Difference in strength'],
  [/^味方 (.+)、敵 (.+)$/, (m) => { const D = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }; const four = (t) => { let n = 0, cur = 0; for (const ch of t) { if (D[ch]) cur = D[ch]; else if (ch === '千') { n += (cur || 1) * 1000; cur = 0; } else if (ch === '百') { n += (cur || 1) * 100; cur = 0; } else if (ch === '十') { n += (cur || 1) * 10; cur = 0; } else return NaN; } return n + cur; }; const kn = (t) => { const i = t.indexOf('万'); const hi = i >= 0 ? (four(t.slice(0, i)) || 1) * 10000 : 0; const lo = four(i >= 0 ? t.slice(i + 1) : t) || 0; return hi + lo; }; const a = kn(m[1]), e = kn(m[2]); return a && e ? `Allies ${a.toLocaleString('en-US')}, enemy ${e.toLocaleString('en-US')}` : undefined; }],
  // 木の芽峠（kinome）の開戦の札と任務（戦ごとの辞書が戦の名前で読まれず残った）
  ['風雨の木の芽峠', 'Kinome Pass in the storm'], ['門の外の小勢を、味方と打ち破る', 'Beat the small band outside the gate with your allies'],
  ['史実の終わりへ', 'To the end of history'], ['数年後へ', 'Years later'], ['淀の野へ進む', 'On to the Yodo plain'],
];
