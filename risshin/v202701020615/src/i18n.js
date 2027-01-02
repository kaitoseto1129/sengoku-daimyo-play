// K516 英語版の土台（kaito 11/20「全部英語にもして、アメリカ向けにも」・クラウドか 11/21）。
//   日本語の字はそのまま書き、画面に出た字を英語の表で置き換える（呼ぶ所を一つずつ直さずに全部の画面に効く）。
//   ・言語：?lang=en / ?lang=ja ＞ 保存した選び（localStorage risshin_lang）＞ 端末の言語（AUTO が true の時だけ）。
//   ・日本語の時は何もしない（見張りも置かない・重さ0）。
//   ・英語の時は #screen・#hud・#pause などの字と aria-label・title・placeholder を、
//     字が変わった時だけ表で引く（同じ字は覚えて二度引かない）。表に無い字は日本語のまま残す（訳の係が EN に足す）。
//   ・AUTO は K576 の四つの関門（check・全64戦の描かずの通し・iPhone/iPad 実機の動画・落ち0）が揃うまで false。
//     揃うまでは ?lang=en か localStorage で選んだ人だけが英語になる。
import { EN_TOYOTOMI } from './i18n_en_toyotomi.js';
import { EN_JINCHU } from './i18n_en_jinchu.js';   // 陣中の場面（織田編・徳川編の陣）の訳（K516・山中城の持ち主 11/21）
import F77_NAMES from './i18n_en_f77_names.js';   // F77：戦の名の英語を一つに固定（下の lock）
import { EN_RANKUP } from './i18n_en_rankup.js';   // 昇進の場面・戦の後の身分の札の訳（K516・手取川の持ち主 11/21）
export const AUTO = false;
if (typeof window !== 'undefined' && typeof location !== 'undefined' && /[?&]trmiss=1/.test(location.search)) window.__trMissOn = true;
import { STORY_EN, STORY_PAT } from './i18n_story.js';
const KEY = 'risshin_lang';

function pick() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'ja') { try { localStorage.setItem(KEY, q); } catch (e) {} return q; }
  } catch (e) {}
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'ja') return s; } catch (e) {}
  let f62 = false; try { f62 = new URLSearchParams(location.search).get('f62auto') === '1'; } catch (e) {}   // 12/19 F62：既定は切。?f62auto=1 で端末の言語に合わせる試し（AUTO を true にする前の確かめ用）
  if (!AUTO && !f62) return 'ja';
  try {
    const langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'ja'];
    return String(langs[0] || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en';
  } catch (e) { return 'ja'; }
}

export const LANG = typeof location === 'undefined' ? 'ja' : pick();
// 12/24 F64（K516・?f62auto=1 か ?f62langui=1 の時だけ・既定切）：日本語の時も <html lang="ja"> を付ける（読み上げ・翻訳の自動判定・字の形の選びのため。英語の時は startI18n が en を付ける）
try { if (LANG === 'ja' && typeof document !== 'undefined' && /[?&](f62auto|f62langui)=1(&|$)/.test(location.search)) document.documentElement.lang = 'ja'; } catch (e) { /* 付かなくても遊びは止めない */ }
export const isEn = () => LANG === 'en';
// K1444（英語の通し読みの直し）：?try=1 を開いた端末の英語だけ。?k1444en=0 で前。日本語の画面は変わらない
export const K1444EN = LANG === 'en' && !!globalThis.__k71off && !globalThis.__k71off('k1444en');
if (K1444EN && typeof document !== 'undefined') document.documentElement.classList.add('k1444en');
export function setLang(l) { try { localStorage.setItem(KEY, l === 'en' ? 'en' : 'ja'); } catch (e) {} }

// 字そのままの表（前後の空白を除いた字で引く）。足す時は一行ずつ。英語はやさしく短く。
const EN = new Map([
  // 題・はじめ
  ['戦国立身', 'Sengoku Risshin '], ['戦国立身3D', 'Sengoku Risshin 3D'],
  ['鉄砲　構えている…', 'Gun: aiming…'], ['火蓋を切る…', 'Opening the pan…'], ['火縄や火薬が湿っている。雨を避けて扱う', 'Match or powder is damp. Keep it out of the rain'],
  ['弾がない。倒れた鉄砲足軽から拾う', 'No ammo. Take some from a fallen gunner'], ['矢が尽きた。槍に持ち替える', 'Out of arrows. Switch to the spear'],
  ['弓　矢を番える', 'Bow: nocking'], ['弓　引き絞る', 'Bow: drawing'], ['弓　射る', 'Bow: loose'], ['弓　攻撃を一度押すと射る', 'Bow: press attack once to shoot'],
  ['敵の本陣へ攻め寄せる', 'Push on to the enemy HQ'],
  ['次の場所へ移る', 'Move to the next position'], ['そこへ移る', 'Move there'],   // K516 K667 の移しのボタン（小牧・忍城・小田原・山崎の既定の字）
  ['始める', 'Start'], ['最初から', 'New game'], ['続きから', 'Continue'], ['新しく始める', 'New game'], ['完全版', 'Full version'],
  ['章を選んで遊ぶ', 'Choose a chapter'], ['戦を選ぶ', 'Choose a battle'], ['記録帳を開く', 'Open records'],
  ['この枠の記録を消す', 'Delete this save'], ['保存の枠', 'Save slots'], ['保存記録', 'Save data'],
  ['天下の地図へ', 'To the map of Japan'], ['日本地図を試す', 'Try the map of Japan'], ['本編を確かめる', 'Check the story'],
  ['筋書きを選ぶ', 'Choose a story'], ['遊ぶ時代を選ぶ', 'Choose an era'], ['織田家編を史実の順で進みます', 'Play the Oda story in historical order'],
  ['あなたの名前', 'Your name'], ['名を決める', 'Set name'], ['決めて次へ進む', 'Decide and go on'], ['ひとつ前へ戻る', 'Go back'],
  ['8字まで。弥五郎（やごろう）は、そのままでも使えます。空でもこの名前になります。', 'Up to 8 letters. You can keep "Yagoro". If empty, this name is used.'],
  ['弥五郎', 'Yagoro'],
  ['難易度を選ぶ', 'Choose difficulty'], ['迷ったら「普通」', 'If unsure, pick "Normal"'],
  ['練習', 'Practice'], ['練習・ほかの戦い', 'Practice and other battles'], ['操作を練習する（稲生）', 'Practice controls (Ino)'],
  ['稲生（いのう）は最初の実戦。移動から一つずつ覚えます。練習だけなら「練習・ほかの戦い」へ。', 'Ino is your first real battle. You learn step by step, starting with moving. For practice only, go to "Practice and other battles".'],
  ['空き枠を押してから、出陣の釦で始めます。', 'Tap an empty slot, then press the sortie button.'],
  ['保存した本編は進みません。', 'Your saved story does not advance.'],
  ['設定', 'Settings'], ['操作', 'Controls'], ['操作のしかた', 'How to play'], ['操作を閉じて題へ戻る', 'Close and return to title'],
  ['手持ち操作器の操作', 'Gamepad controls'],
  ['弓・鉄砲も攻撃を一度押すと放ちます。', 'Bows and guns fire with one press of attack.'],
  ['マウスを動かして見回す。左ボタンで攻撃（やりでつく・刀で切る）。', 'Move the mouse to look. Left button to attack (thrust a spear, slash a sword).'],
  ['鍵盤・手持ち操作器の割り当ては「設定」で確認できます。', 'See key and gamepad bindings in "Settings".'],
  ['説明の続きは、この中を下へ送ると読めます', 'Scroll down to read more'],
  ['エンターで次へ・エスケープで戻る', 'Enter: next / Esc: back'],
  ['戻る', 'Back'], ['やめる', 'Cancel'], ['元に戻せません。', 'This cannot be undone.'], ['タイトルへ', 'To title'],
  // 戦の中の共通の字（持ち替えの釦・止める・戦功・勝ち負けの札。鴫野の英語の通しで残った字・クラウド 11/21）
  ['やり', 'Spear'], ['刀', 'Sword'], ['弓', 'Bow'], ['鉄砲', 'Gun'], ['保存', 'Save'], ['止める', 'Stop'], ['カメラを止める', 'Stop camera'],
  // 始まりの幕の名高い人の一行（battle_welcome.js PEOPLE）と両軍の間の『対』（hud_opening.js。?lang=en の流しで残っていた。クラウド 鳶ヶ巣の持ち主 11/21）
  ['対', 'vs'], ['織田家の大将。', 'Lord of the Oda clan.'], ['尾張の織田家の当主。', 'Head of the Oda clan of Owari.'],
  ['尾張を治め、美濃を攻める織田家の大将。', 'Oda lord who rules Owari and attacks Mino.'], ['京に上り、畿内を従える織田家の大将。', 'Oda lord who entered Kyoto and rules the capital region.'],
  ['信長に仕える織田家の武将。', 'An Oda general serving Nobunaga.'], ['信長亡き後の天下を争う羽柴家の大将。', 'Hashiba lord fighting for the realm after Nobunaga.'],
  ['天下をまとめた関白。', 'The Regent who united the realm.'], ['天下をまとめた太閤。', 'The retired Regent who united the realm.'],
  ['徳川家の大将。', 'Lord of the Tokugawa clan.'], ['三河の松平家の当主。', 'Head of the Matsudaira clan of Mikawa.'],
  ['三河・遠江を治める徳川家の大将。', 'Tokugawa lord who rules Mikawa and Totomi.'], ['関東を治める徳川家の大将。', 'Tokugawa lord who rules the Kanto.'],
  ['江戸に幕府を開いた将軍。', 'The Shogun who opened the Edo shogunate.'], ['将軍職を譲った大御所。', 'The retired Shogun.'],
  ['甲斐の武田家の大将。', 'Lord of the Takeda clan of Kai.'], ['越後の上杉家の大将。', 'Lord of the Uesugi clan of Echigo.'],
  ['戦功', 'Merit'], ['戦の最中', 'In battle'], ['戦の終わり', 'Battle over'], ['合戦に勝利', 'Victory'], ['務めを果たした', 'Duty done'], ['生きて戦を終えた', 'Survived the battle'], ['勝利', 'Victory'], ['敗北', 'Defeat'], ['敵を退けた', 'Enemy driven off'],
  // 負けた時の札（battle_retry.js・全戦共通。sune の ?lang=en の流しで釦が日本語のまま残った・クラウド sune 11/21）
  ['直前から再開', 'Retry from just before'], ['戦の最初から', 'Restart the battle'], ['結果を見る', 'See the result'],
  ['援護を強くする', 'Get more support'], ['このまま戦う', 'Keep fighting'], ['この局面を易しくする', 'Make this part easier'],
  ['討死', 'killed'], ['負傷', 'Wounded'], ['戦に負けた', 'Battle lost'], ['前回まで', 'Before'], ['現在', 'Now'],
  // 保存
  ['保存文字列', 'Save code'], ['保存文字列を全部選ぶ', 'Select all of the save code'], ['保存文字列を写す', 'Copy save code'],
  ['保存文字列を書き出す', 'Export save code'], ['保存文字列・保存文書から再開', 'Resume from a save code or file'],
  ['保存文書を持ち出す', 'Export save file'], ['保存文書を選ぶ', 'Choose save file'], ['この保存で再開', 'Resume from this save'],
  ['保存がある時に書き出せます', 'You can export when you have a save'],
  ['保存文字列を写しました', 'Save code copied'], ['前の控えから記録を読み直しました。', 'Loaded your record from the last backup.'],
  ['保存文字列を貼るか、持ち出した保存文書を選んでください。', 'Paste a save code, or choose an exported save file.'],
  ['この文字列を控えておけば、「保存文字列・保存文書から再開」で続きから遊べます。', 'Keep this code. Use "Resume from a save code or file" to continue later.'],
  ['！ この枠の記録を読めません。別の枠か、控えてある保存文字列から再開してください。', '! This save cannot be read. Use another slot or a save code you kept.'],
  ['保存はこの閲覧画面だけに残ります。別の端末や閲覧画面へは保存文字列か保存文書で移します。', 'Saves stay in this browser only. To move to another device, use a save code or save file.'],
  // 設定
  ['あり', 'On'], ['なし', 'Off'], ['入れる', 'On'], ['切る', 'Off'], ['すべて', 'All'], ['全部', 'All'],
  ['大', 'Large'], ['中', 'Medium'], ['小', 'Small'], ['ふつう', 'Normal'], ['普通', 'Normal'], ['控えめ', 'Low'],
  ['上限なし', 'No limit'], ['30（省電力）', '30 (power saving)'],
  ['三人称（背中から見る）', 'Third person (behind)'], ['一人称（自分の目で見る）', 'First person (your eyes)'],
  ['明朝（雰囲気）', 'Serif (mood)'], ['ごしっく（読みやすい）', 'Sans (easy to read)'],
  ['十字', 'Cross'], ['丸の見本', 'Circle sample'],
  ['大事なものだけ', 'Important only'], ['そのまま流れる', 'Normal speed'], ['時がゆっくり流れる', 'Slow motion'],
  ['最小（戦場を広く）', 'Minimum (wide view)'], ['札で選ぶ（軽い）', 'Choose by card (light)'], ['町を歩く', 'Walk the town'],
  ['合図を聞く', 'Hear signals'], ['戦いの声を聞く', 'Hear battle voices'], ['槍の音を聞く', 'Hear spear sounds'],
  ['矢印釦で移動する', 'Move with arrow keys'], ['突く', 'Thrust'],
  ['設定を初期値に戻す', 'Reset settings'], ['釦を初期に戻す', 'Reset buttons'],
  ['手ほどきと初回の説明をもう一度表示する', 'Show the tutorial and first-time tips again'],
  ['変えた設定はこの閲覧画面に保存されます。画質の草・木の量は次の戦から変わります。', 'Settings are saved in this browser. Grass and tree amount change from the next battle.'],
  ['草・木の量は次の戦から、ほかはすぐ変わります', 'Grass and trees change from the next battle. Others change now.'],
  // 戦の中
  ['現在の任務', 'Mission'], ['直前の台詞', 'Recent lines'], ['部隊', 'Units'], ['出陣する', 'March out'],
  ['次の場面へ進む', 'Next scene'], ['まもなく始まります', 'Starting soon'], ['討', 'KO'],
  ['立体の表示を始められませんでした', 'Could not start 3D display'],
  // 砦・城攻めの始めの軍議（gungi.js・全戦共通。越前を信長で出陣の ?lang=en の通しで日本語のまま残った。クラウド kinome の持ち主 11/21）
  ['軍議', 'War council'], ['味方の部隊', 'Our units'], ['敵（物見の分だけ）', 'Enemy (scouted only)'], ['まだわからない', 'Not known yet'],
  ['？（物見でわからない）', '? (not scouted)'], ['この手配りで攻め始める', 'Attack with this plan'], ['城郭情報', 'Castle info'], ['配置', 'Position'],
  ['指か手元の操作器で城を回して見る／部隊を選び、道筋を押す', 'Turn the castle with touch or a controller / pick a unit, then tap a route'],
]);

// 豊臣編の台詞の訳（i18n_en_toyotomi.js・K516）。上の表に同じ字があればそちらを優先。
for (const [k, v] of EN_TOYOTOMI) if (!EN.has(k)) EN.set(k, v);
for (const [k, v] of EN_JINCHU) if (!EN.has(k)) EN.set(k, v);
// 戦ごとの表を足す（英語の時だけ戦の紙が読んで渡す。例 i18n_sanadamaru.js）。
//   数を含む字は [正規表現, (m) => 英語] の組で渡すと形の表（PAT）へ足す。
const LOCK = new Set();   // F77（12/19）：訳を固定した日本語（戦の名）。後から読む表で上書きされない
// K1916：日本語の画面の「Cost」は「コスト」（kaito の要件書の字・日本語の画面に英語を混ぜない）。英語の時は元の字のまま（英訳の型もそのまま当たる）。?k1916u7=0 で前
export const costWord = () => (isEn() || /[?&]k1916u7=0(&|$)/.test(globalThis.location?.search || '') ? 'Cost' : 'コスト');
export function addEn(pairs) { for (const [j, e] of pairs || []) { if (j instanceof RegExp && typeof e === 'function') PAT.unshift([j, e]); else if (j && e && !LOCK.has(j)) EN.set(j, e); } memo.clear(); if (started && typeof document !== 'undefined') { done = new WeakMap(); f75ReleaseAll(); F75SKIP = true; walk(document.body); F75SKIP = false; } }   // 戦の表を後から読んだ時、先に出た札（任務の段の一覧）も訳し直す（今福 11/21：「1　堤を西へ進み、砦の前へ」が残った）
import K1323FMT from './en_k1323_fmt.js';   // 12/23 F64：読み込みの動画の決まった形の字（日付・軍勢・兵の字）の訳
import ODA from './en_oda.js';   // K516 織田編の戦の札の訳（cloud-39・[日本語, 英語] の並びだけの表。下の memo の後で addEn に渡す）

const DIR_EN = { 北: 'north', 南: 'south', 東: 'east', 西: 'west', 北東: 'northeast', 北西: 'northwest', 南東: 'southeast', 南西: 'southwest', 大手: 'main gate', 搦手: 'rear gate', 中: 'center', 本陣: 'HQ' };
// 字の中の決まった形（数を含む物）。
const PAT = [
  // 落城の大きな字『〇〇城　開城／落城／陥落／炎上』（castle_fall_data.js の word・全戦共通。11/28 信貴山の持ち主：en_left_probe FORCE_WIN で日本語のまま残った）
  [/^(.+?)[　 ](開城|落城|陥落|炎上)$/, (m, t) => {
    const N = { '中江・屋長島': 'Nakae and Yanagashima', 木津川口砦: 'Kizugawaguchi Fort', 箱根の砦: 'Hakone forts' };
    const e = N[m[1]] || t(m[1]); if (JA.test(e)) return undefined;
    return `${e} ${{ 開城: 'surrenders', 落城: 'falls', 陥落: 'falls', 炎上: 'burns' }[m[2]]}`;
  }],
  // 備の札『〇〇の手 麓の西』『〇〇の後詰』『〇〇の後備え 西』（布陣の block 名。K516 織田8戦 Sanae 11/24）
  [/^(.+?)の(手|後詰|後備え|備)(?: (.+))?$/, (m) => {
    const B = { 丹羽長秀: 'Niwa Nagahide', 滝川: 'Takigawa', 前田: 'Maeda', 金森: 'Kanamori', 府中三人衆: 'Fuchu Triumvirate', 猿荻甚太郎: 'Saruogi Jintaro', 佐久間: 'Sakuma', 羽柴: 'Hashiba', '安藤・金森': 'Ando & Kanamori', 筒井: 'Tsutsui', 明智: 'Akechi', 不破光治: 'Fuwa Mitsuharu', 団忠正: 'Dan Tadamasa', 織田信雄: 'Oda Nobukatsu', 信長の馬廻: "Nobunaga’s horse guards" };
    const R = { 手: 'unit', 後詰: 'reserve', 後備え: 'rear guard', 備: 'unit' };
    const P = { 麓の西: 'west of the foothills', 川上の寄り: 'upstream side', 後陣の北: 'north of the rear camp', 西: 'west', 東: 'east', 北: 'north', 南: 'south' };
    const b = B[m[1]]; if (!b) return undefined;
    const pl = m[3] ? (P[m[3]] || undefined) : ''; if (pl === undefined) return undefined;
    return `${b} ${R[m[2]]}${pl ? ' (' + pl + ')' : ''}`;
  }],
  [/^信長の馬廻の後ろ ([東西南北])$/, (m) => `Behind Nobunaga’s horse guards (${{ 東: 'east', 西: 'west', 南: 'south', 北: 'north' }[m[1]]})`],
  // 備の名札『<備の名> <持ち場の語> <番号> <一二三>』（全戦の名札。K516 クラウド Sanae 11/24）
  [/^([^\s　]+(?: [^\s　]+)*?) ([一二三四五六七八九十])$/, (m, t) => {
    const N = '一二三四五六七八九十'.indexOf(m[2]) + 1, w = m[1].split(' ');
    if (w.length < 2 && !/[0-9a-z]/.test(m[1])) { const e = t(m[1]); return JA.test(e) ? undefined : `${e} ${N}`; }
    const o = w.map((x) => /^[0-9a-zA-Z]+$/.test(x) ? x : (x.endsWith('寄り') && DIR_EN[x.slice(0, -2)] ? `${DIR_EN[x.slice(0, -2)]} side` : t(x)));
    return o.some((x) => JA.test(x)) ? undefined : `${o.join(' ')} ${N}`;
  }],
  // 備の札の末の数『〇〇の手 三』『〇〇の後備え 西 二』（布陣の block 名。末の一〜六を数字に・前は引き直す。K516 織田8戦 Sanae 11/24）
  [/^(.+) ([一二三四五六])$/, (m, t) => { const e = t(m[1]); return JA.test(e) ? undefined : `${e} ${'一二三四五六'.indexOf(m[2]) + 1}`; }],
  // 戦の後の幕『春日山へ戻る』（main.js toTown・町の名が変わる。?lang=en の上杉編の章の通しで残った。11/21 クラウド34）
  // K835：討たずに締まった「討つ」の札（battle.js toruLabel）。元の札の訳の頭の動詞を替える
  [/^(.+)を退けた$/, (m, t) => { for (const v of ['を討つ', 'を討て', 'を討ち取れ']) { const e = t(m[1] + v); if (!JA.test(e)) return e.replace(/^(Defeat|Kill|Cut down|Strike down|Slay|Take down)\b/, 'Drove back'); } return undefined; }],
  [/^(.+?)へ戻る$/, (m, t) => { const e = t(m[1]); return JA.test(e) ? undefined : `Return to ${e}`; }],
  // 使番の味方の様子の知らせ（ally_orders.js『〇〇殿の手、左手にて攻めかかっておる』・名と向きが変わる。11/21 クラウド34・佐和山の英語の通しの500秒に残った）
  [/^(.+?)殿の手、(前方|右前|右手|右後ろ|後方|左後ろ|左手|左前|すぐそば|[南北]?[東西]?)にて(攻めかかっておる|崩れて引き退く|陣を移す|引き退く)$/, (m, t) => {
    const n = t(m[1]); if (JA.test(n)) return undefined;
    const w = { 前方: 'ahead', 右前: 'ahead on the right', 右手: 'on the right', 右後ろ: 'behind on the right', 後方: 'behind', 左後ろ: 'behind on the left', 左手: 'on the left', 左前: 'ahead on the left', すぐそば: 'close by', 北: 'to the north', 南: 'to the south', 東: 'to the east', 西: 'to the west', 南東: 'to the southeast', 南西: 'to the southwest', 北東: 'to the northeast', 北西: 'to the northwest' }[m[2]];
    const a = { 攻めかかっておる: 'are attacking', 崩れて引き退く: 'are breaking and falling back', 陣を移す: 'are moving camp', 引き退く: 'are falling back' }[m[3]];
    return w && a ? `Lord ${n.replace(/^Lord /, '')}’s men ${a} ${w}` : undefined;
  }],
  [/^枠 (\d+)$/, (m) => `Slot ${m[1]}`],
  [/^全(\d+)戦$/, (m) => `${m[1]} battles`],
  // 軍議の部隊札（gungi.js『兵力 64　士気 意気盛ん　／　道筋［　／　配置：〇〇］』）・敵の数・道筋の見出し（クラウド kinome の持ち主 11/21）
  [/^兵力 (\d+)　士気 (意気盛ん|平常|動揺|崩れかけ)　／　(.+?)(?:　／　配置：(.+))?$/, (m, t) => { const r = m[3] === '（道筋未定）' ? 'no route yet' : t(m[3]); const d = m[4] ? t(m[4]) : ''; if (JA.test(r) || JA.test(d)) return undefined; return `${m[1]} men · ${{ 意気盛ん: 'High spirits', 平常: 'Steady', 動揺: 'Shaken', 崩れかけ: 'Breaking' }[m[2]]} / ${r}${m[4] ? ` / Position: ${d}` : ''}`; }],
  [/^✓ (.+)$/, (m, t) => { const e = t(m[1]); return JA.test(e) ? undefined : `✓ ${e}`; }],
  [/^およそ (\d+|？) 人$/, (m) => `About ${m[1] === '？' ? '?' : m[1]} men`],
  [/^(.+)の道筋$/, (m, t) => { const e = t(m[1]); return JA.test(e) ? undefined : `Route for ${e}`; }],
  // 目標の行の番号つき（戦の中の一覧『6　林勢を迎え撃て』）：番号の後ろを表で引く（11/21 クラウド44）
  [/^(\d+)　(.+)$/, (m) => {
    // 表に『⑧義元の旗本を破る』のように丸数字つきで入っている行も引く（11/21 クラウド44・桶狭間 310秒の『8　義元の旗本を破る』）
    const n = +m[1], c = n >= 1 && n <= 20 ? String.fromCharCode(0x2460 + n - 1) : '';
    let r = EN.get(m[2].trim());
    if (r === undefined && c) { r = EN.get(c + m[2].trim()); if (r !== undefined) r = r.replace(/^[\u2460-\u2473]\s*/, ''); }
    return r === undefined ? undefined : `${m[1]}  ${r}`;
  }],
  [/^(\d+)m$/, (m) => `${m[1]}m`],
  // 任務の一覧の行『1　〜』（battle-goal-list）：数と字の間は全角の空白。字の方を表で引く（k17 静かな城下で日本語が残っていた。クラウド14）
  [/^(\d+)　(.+)$/, (m, tr) => { const r = tr(m[2]); return r === m[2] ? undefined : `${m[1]}. ${r}`; }],
  // 英語の時の任務の一覧『1 〜』（hud_goals.js goalNo は半角の空白）：戦の英語の表が後から届いた時、先に出た行を訳し直す（K516 12/01 箕作「1 三の郭へ攻め上る」）
  [/^(\d{1,2}) ([぀-ヿ㐀-鿿].*)$/, (m, tr) => { const r = tr(m[2]); return r === m[2] ? undefined : `${m[1]} ${r}`; }],
  // 上の両軍の棒の頭の自分の組の数（hud_army.js sqTxt・信長で出陣の殿の組 100/100 が日本語で残っていた。クラウド 鳶ヶ巣の持ち主 11/21）
  [/^組(\d+)\/(\d+)$/, (m) => `Squad ${m[1]}/${m[2]}`], [/^自分の組 生き残り(\d+)人（(\d+)人のうち）$/, (m) => `Your squad: ${m[1]} of ${m[2]} alive`],
  [/^(.+) (残り|仮の兵数)([\d,]+)人?$/, (m, tr) => `${tr(m[1])} ${m[2] === '残り' ? 'left' : 'est.'} ${m[3]}`],
  [/^味方 ([\d,]+)人$/, (m) => `Allies ${m[1]}`], [/^敵 ([\d,]+)人$/, (m) => `Enemy ${m[1]}`],
  // 鉄砲・弓の札（player_ranged.js・全戦共通。?lang=en の通しで鳶ヶ巣の始め0秒に日本語で残っていた。クラウド 鳶ヶ巣の持ち主 11/21）
  [/^(左押し|攻撃の釦)を押し続けて狙い、離して撃つ$/, (m) => `Hold ${m[1] === '左押し' ? 'left click' : 'the attack button'} to aim, release to fire`],
  [/^鉄砲　(左押し|攻撃の釦)を離して撃つ$/, (m) => `Gun: release ${m[1] === '左押し' ? 'left click' : 'the attack button'} to fire`],
  [/^弾込め中　(筒を立てる|火薬を注ぐ|弾を入れる|込め矢で固める|口薬を盛る|火縄を合わせる)　(?:(馬を緩めて込める|体勢を戻して込める|歩みを緩めて込める)|あと(\d+)秒)$/, (m) => `Reloading: ${{ 筒を立てる: 'raise the barrel', 火薬を注ぐ: 'pour powder', 弾を入れる: 'load the ball', 込め矢で固める: 'ram it down', 口薬を盛る: 'prime the pan', 火縄を合わせる: 'set the match' }[m[1]]} — ${m[3] ? `${m[3]}s left` : { 馬を緩めて込める: 'slow the horse to reload', 体勢を戻して込める: 'steady yourself to reload', 歩みを緩めて込める: 'slow down to reload' }[m[2]]}`],
  // 読み上げ用（.spoken）は「あと〇秒」を外した形で残っていた（長篠城の信長で出陣 ?lang=en 通し 40秒・クラウド 長篠城の持ち主 11/21）
  [/^弾込め中　(筒を立てる|火薬を注ぐ|弾を入れる|込め矢で固める|口薬を盛る|火縄を合わせる)$/, (m) => `Reloading: ${{ 筒を立てる: 'raise the barrel', 火薬を注ぐ: 'pour powder', 弾を入れる: 'load the ball', 込め矢で固める: 'ram it down', 口薬を盛る: 'prime the pan', 火縄を合わせる: 'set the match' }[m[1]]}`],
  [/^(.+)（弾 (\d+)）$/, (m, t) => { const e = t(m[1]); return /[぀-ヿ㐀-鿿]/.test(e) ? undefined : `${e} (${m[2]} rounds)`; }],
  // 段の無い戦の主の任務の一行（goals5.js mainText の字が無い時の決まり文句・鳶ヶ巣の ?lang=en 通し 240秒で残った）
  [/^(.+)で敵の本陣へ攻め寄せる$/, (m, t) => { const e = t(m[1]); return /[぀-ヿ㐀-鿿]/.test(e) ? 'Push on to the enemy HQ' : `Push on to the enemy HQ at ${e}`; }],
  // 名のある将を討った大きな筆の字（victory_moment「〇〇 討ち取ったり」）。名が表に無い時は残す
  [/^(.+?)[、　 ]*討ち取ったり[！!]?$/, (m) => { const e = EN.get(m[1].trim()); return e === undefined ? undefined : `${e} is slain!`; }],
  // 名のある将の死の知らせ（battle.js「〇〇 討ち死に」・army_formation「〇〇 討死」・各戦の「〇〇、討死」）。名が表に無い時は残す（クラウド 長久手の持ち主 11/21）
  [/^(.+?)[ 　、]+(?:お)?討ち?死に?$/, (m) => { const n = m[1].trim(), e = n === '総大将' ? 'The commander' : EN.get(n); return e === undefined ? undefined : `${e} has fallen`; }],
  // 組の崩れの知らせ『〇〇、崩れたぞ』（三木の英語の長い通し 380秒『平田の付城の守り、崩れたぞ』・11/29 kaito2 毎時）。名が表に無い時は残す
  [/^(.+?)、崩れたぞ[！!]?$/, (m) => { const e = EN.get(m[1].trim()); return e === undefined ? undefined : `${e} is breaking!`; }],
  // 二行の字（battle_retry.js retryText『負けた訳\n次にする事』）は一行ずつ引く（本能寺の英語の長い通し 850秒の攻め止めの札・11/29 kaito2 毎時）
  [/^([^\n]+)\n([\s\S]+)$/, (m, t) => { const a = t(m[1]), b = t(m[2]); return JA.test(a) || JA.test(b) ? undefined : `${a}\n${b}`; }],
  // 全戦共通の目標（goals5.js の killGoal・hurtGoal・bossGoal）。描かずの英語の通しで諏訪原の結果の札に日本語のまま残った（クラウド suwahara の持ち主 11/21）
  [/^敵を([一二三四五六七八九十]+|\d+)人討つ$/, (m) => { const K = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }; const v = /\d/.test(m[1]) ? +m[1] : m[1].split('十').length > 1 ? (K[m[1].split('十')[0]] || 1) * 10 + (K[m[1].split('十')[1]] || 0) : K[m[1]]; return `Defeat ${v} enemies`; }],
  [/^深手を負わずに勝つ$/, () => 'Win without a serious wound'],
  // 門を打つ下知（gate_guide.js『〇〇を打て（… 長押し）』・全戦共通）。諏訪原の英語の通しで『一の門を打て』が残った
  [/^(.+?)を打て(?:（(?:「打つ」|(.+?) )長押し）)?$/, (m) => { const e = EN.get(m[1].trim()); return e === undefined ? undefined : `Strike: ${e}` + (m[0].includes('長押し') ? ` (hold ${m[2] || 'Strike'})` : ''); }],
  [/^(.+)を討ち取る$/, (m) => { const e = EN.get(m[1].trim()); return e === undefined ? undefined : `Defeat ${/^(Enemy|Allied|Friendly|Rival) /.test(e) ? 'the ' + e[0].toLowerCase() + e.slice(1) : e}`; }],   // 12/18 F57：「Defeat Enemy general」→「Defeat the enemy general」
  [/^勝つには：(.+)$/, (m) => { const e = EN.get(m[1].trim()); return e === undefined ? undefined : `To win: ${e}`; }],
  // 丸数字の行も「迎え撃て」を元の「押し返せ」で引き直す（根白坂の続きの段『⑦夜討ちに来る島津の組を迎え撃て』が ?lang=en で残った。クラウド t08 持ち主 11/28）
  [/^([①-⑳])(.+)$/, (m) => { const e = enGet(m[2].trim()); return e === undefined ? undefined : `${m[1]} ${e}`; }],
  // 任務の札の頭の段の番号（「1　篠山の頂まで登れ」）：番号の後ろを表で引く（クラウド kaito2 11/21）
  [/^(\d+)[　 ]+(.+)$/, (m) => { const e = enGet(m[2].trim()); return e === undefined ? undefined : `${m[1]}  ${e}`; }],
];

for (const [k, v] of STORY_EN) if (!EN.has(k)) EN.set(k, v);   // K516：物語の札・戦の名・場所（i18n_story.js）
PAT.push(...STORY_PAT);
// K516 戦の中の隊の札（battle_cards.js）の名前：『〇〇の備 5 三』『〇〇の後ろ 一』『織田の後詰 西 三』（備の名＋番号の並び・クラウド Sanae 11/24：織田編8戦の ?lang=en の通しで残った）
{
  const KJ = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }, DIR = { 東: 'East', 西: 'West', 南: 'South', 北: 'North' };
  const WHO = (x, t) => { const e = t(x); if (!/[぀-ヿ㐀-鿿]/.test(e)) return e; const n = x.replace(/[ 　]/g, ''); const c = clanEn(n); if (c !== undefined && !/[぀-ヿ㐀-鿿]/.test(c)) return c; const w = { 信長: 'Nobunaga', 秀吉: 'Hideyoshi', 家康: 'Ieyasu' }[n]; return w; };
  PAT.push(
    [/^(.+?)(?:[ 　]+(\d+))?[ 　]+([一二三四五六七八九十]+)$/, (m, t) => { const b = t(m[1]); if (/[぀-ヿ㐀-鿿]/.test(b)) return undefined; const k = m[3].length === 1 ? KJ[m[3]] : m[3] === '十一' ? 11 : m[3] === '十二' ? 12 : undefined; return k === undefined ? undefined : `${b}${m[2] ? ' ' + m[2] : ''} #${k}`; }],
    [/^(.+?)[ 　]+([東西南北])(の端)?[ 　]*$/, (m, t) => { const b = t(m[1]); return /[぀-ヿ㐀-鿿]/.test(b) ? undefined : `${b} ${DIR[m[2]]}${m[3] ? ' edge' : ''}`; }],
    [/^(.+?)の(脇備え|脇備|後備え|後備|陣)$/, (m, t) => { const x = WHO(m[1], t); return x === undefined ? undefined : `${x}’s ${m[2] === '陣' ? 'camp' : m[2][0] === '後' ? 'rear guard' : 'flank unit'}`; }],
    [/^(.+?)の([東西南北])の陣$/, (m, t) => { const x = WHO(m[1], t); return x === undefined ? undefined : `${x}’s ${DIR[m[2]].toLowerCase()} camp`; }],
    [/^(.+?)の(本隊|馬廻り|馬廻|旗本)$/, (m, t) => { const x = WHO(m[1], t); return x === undefined ? undefined : `${x}’s ${{ 本隊: 'main force', 馬廻り: 'horse guard', 馬廻: 'horse guard', 旗本: 'guard' }[m[2]]}`; }],
    [/^(.+?)の(後ろの備|後ろ|徒|備|後詰)$/, (m, t) => { const x = WHO(m[1], t); return x === undefined ? undefined : `${x}’s ${{ 後ろの備: 'rear unit', 後ろ: 'rear', 徒: 'foot', 備: 'unit', 後詰: 'reinforcements' }[m[2]]}`; }],
    [/^(.+?)の(東|西|南|北)の山裾の備$/, (m, t) => { const x = WHO(m[1], t); return x === undefined ? undefined : `${x}’s ${DIR[m[2]].toLowerCase()} foothill unit`; }],
  );
}

const JA = /[぀-ヿ㐀-鿿]/;
// 任務の札の「押し返す・押し戻す」は押されていない間「迎え撃つ」に替わる（speech_clean.js pressWords）。表には元の字しか無いので、
//   元の字で引き直して頭の動詞を Meet に（賤ヶ岳 ?lang=en の通しで「11　大岩山の北で佐久間の備を迎え撃つ」が日本語で残った。クラウド 賤ヶ岳の持ち主 11/21）
function enGet(k) {
  const e = EN.get(k); if (e !== undefined || !/迎え撃[つて]/.test(k)) return e;
  for (const v of ['押し返', '押し戻']) { const o = EN.get(k.replace(/迎え撃([つて])/, (m, a) => v + (a === 'て' ? 'せ' : 'す'))); if (o !== undefined) return o.replace(/^(Push|Drive|Force|Throw) (?:them |him |the enemy )?back\b ?/i, 'Meet ').replace(/^Meet $/, 'Meet them'); }
  return undefined;
}
const memo = new Map();
// 12/25 N-5：i18n_online.js の広い形『名 数』→『名 ×数』（券などの枚数）は何にでも当たるので、決まった日本語と数を読む狭い形（『枠 (\d+)』など）が
//   当たる時はそちらを使う（表を読む順に依らない）
const WIDE = '^(.+) (\\d+)$';
function narrowNum(s) {
  for (const [re, fn] of PAT) {
    if (!re.source.includes('\\d') || !JA.test(re.source)) continue;
    const m = s.match(re); if (!m) continue; const o = fn(m, tr); if (o !== undefined && !JA.test(o)) return o;
  }
  return undefined;
}
addEn(ODA);
addEn(K1323FMT);
addEn([['丹羽の後備え', 'Niwa rear reserve'], ['滝川の後備え', 'Takigawa rear reserve'], ['羽柴の備', 'Hashiba division'], ['羽柴の囲み', 'Hashiba siege line'], ['備', 'division'], ['平野の西', 'west of the plain'], ['大手の寄せ手の後ろ', 'behind the main-gate attackers'], ['大手の寄せ手の脇', 'beside the main-gate attackers']]);   // 備の名札の元の名（K516 Sanae 11/24）
addEn([[/^(.+) 手負いで退く$/, (m, tr) => `${tr(m[1])} is wounded and falls back`], ['伏せた手で横から崩された織田信秀の弟・信光の殿を退ける', 'Drive off Oda Nobumitsu’s rear guard, broken from the side']]);   // K1225SZ
addEn([['日が暮れた', 'Night has fallen.'], ['夜の戦になる', 'The fight goes on into the night'], ['日が傾く', 'The sun sinks'], ['まもなく夜になる', 'Night is near']]);   // 12/20 戦の途中の夜の知らせ（battle.js nightNotice）
addEn(EN_RANKUP.filter(([k]) => k instanceof RegExp || !EN.has(k)));   // 昇進の場面（形の札も）。上の表に同じ字があればそちらが先
// K516 関所（徳川編 k13・k16・k17・x15）：長押しの札・作業の進み・出世の札の残り（クラウド02 11/21）
addEn([
  [/^長押しで(.+)$/, (m, tr) => `Hold to ${tr(m[1])}`], ['作業の進み具合', 'Work progress'],
  [/^息が長くなる（体力 (\d+) → (\d+)）$/, (m) => `Longer breath (Stamina ${m[1]} → ${m[2]})`],
  ['新しい役目を受けた組の旗', 'Squad banner with a new role'], [/^組の旗 (\d+)本$/, (m) => `Squad flags: ${m[1]}`],
  ['を預かる。組の合印は、城下へ戻る前に定める', ' in your care. Choose the squad mark before returning to town'], [/^(\d+)人の組$/, (m) => `Squad of ${m[1]}`],
  ['合印の旗', 'Squad banner'], ['弓隊の編入', 'Add an archer squad'], ['陣形', 'Formation'], ['馬屋（次の段階）', 'Stable (next stage)'], ['前立付き兜', 'Crested helmet'],
  [/^禄 (\d+)貫 → (\d+)貫／戦$/, (m) => `Stipend ${m[1]} kan → ${m[2]} kan per battle`], [/^供を(\d+)人まで連れて行ける$/, (m) => `Can bring up to ${m[1]} attendants`],
]);
// K516 開戦の札（hud_opening.js）の全戦共通の字（11/21 cloud-06：?lang=en の通しで賤ヶ岳・小牧・長久手に残った）
//   両軍の名と人数「羽柴軍　50,000人」「徳川・織田信雄勢　30,000人」と、日付の後ろの言葉「朝・初夏」。家の名は表に無ければ下の小さな表で引く
const CLAN_EN = { 羽柴: 'Hashiba', 柴田: 'Shibata', 徳川: 'Tokugawa', 織田: 'Oda', 織田信雄: 'Oda Nobukatsu', 明智: 'Akechi', 豊臣: 'Toyotomi', 武田: 'Takeda', 上杉: 'Uesugi', 長尾: 'Nagao',
  北条: 'Hojo', 毛利: 'Mori', 島津: 'Shimazu', 今川: 'Imagawa', 浅井: 'Azai', 朝倉: 'Asakura', 長宗我部: 'Chosokabe', 大坂: 'Osaka', 斎藤: 'Saito', 三好: 'Miyoshi', 本願寺: 'Hongan-ji',
  石田: 'Ishida', 真田: 'Sanada', 伊達: 'Date', 最上: 'Mogami', 佐久間: 'Sakuma', 前田: 'Maeda', 池田: 'Ikeda', 森: 'Mori', 堀: 'Hori', 榊原: 'Sakakibara', 井伊: 'Ii', 東軍: 'Eastern', 西軍: 'Western' };
const clanEn = (n) => EN.get(n) ?? CLAN_EN[n];
const TIME_EN = { 朝: 'Morning', 早朝: 'Early morning', 昼: 'Midday', 夕: 'Evening', 夕方: 'Evening', 夕暮れ: 'Dusk', 夜: 'Night', 深夜: 'Late night', 夜明け: 'Dawn', 明け方: 'Dawn', 夜明け前: 'Before dawn',
  晴れ: 'Clear', 雨: 'Rain', 雪: 'Snow', 霧: 'Fog', 曇り: 'Cloudy', 春: 'Spring', 夏: 'Summer', 秋: 'Autumn', 冬: 'Winter', 初夏: 'Early summer', 晩夏: 'Late summer', 初秋: 'Early autumn',
  晩秋: 'Late autumn', 初冬: 'Early winter', 真冬: 'Midwinter', 早春: 'Early spring', 晩春: 'Late spring', 梅雨: 'Rainy season', 冬の初め: 'Early winter', 夏の終わり: 'Late summer' };
addEn([
  [/^(.+?)(軍|勢|方)(?:[　 ]+(約)?([0-9,０-９]+)人)?$/, (m) => {
    const parts = m[1].split('・').map((n) => clanEn(n.trim()));
    if (parts.some((x) => x === undefined || JA.test(x))) return undefined;
    const n = m[4] ? m[4].replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xFEE0)) : '';
    return `${parts.join(' & ')} ${m[2] === '方' ? 'side' : 'forces'}${n ? `　${m[3] ? 'about ' : ''}${n} men` : ''}`;
  }],
  [/^[^\s　]+(?:・[^\s　]+)+$|^(?:朝|早朝|昼|夕|夕方|夕暮れ|夜|深夜|夜明け|明け方|夜明け前|晴れ|雨|雪|霧|曇り|春|夏|秋|冬|初夏|晩夏|初秋|晩秋|初冬|真冬|早春|晩春|梅雨)$/, (m) => {
    const w = m[0].split('・').map((x) => TIME_EN[x]);
    return w.some((x) => x === undefined) ? undefined : w.join(', ');
  }],
]);
// 12/24 F83（K516）：英語の数の書き方。『1 men』→『1 man』など単数に、『0men』『Kills:0』のくっつきに間を入れる（訳の表・規則の全部の出口で一度だけ）。数が 1 の時だけ・小数・桁（11・1,000・1/3）は触らない
const SING = { men: 'man', soldiers: 'soldier', enemies: 'enemy', allies: 'ally', squads: 'squad', units: 'unit', guns: 'gun', gunners: 'gunner', archers: 'archer', horsemen: 'horseman', spearmen: 'spearman', days: 'day', battles: 'battle', rounds: 'round', pts: 'pt', stages: 'stage', ships: 'ship', members: 'member', years: 'year', seasons: 'season', times: 'time', castles: 'castle', forts: 'fort', targets: 'target', flags: 'flag' };
const ONE_RE = new RegExp('(?<![\\d.,/\\u2212-])1 (' + Object.keys(SING).join('|') + ')\\b(?![/\\d])', 'g');
export function numFix(t) {
  if (typeof t !== 'string') return t;
  if (!/\d/.test(t)) return t.replace(/\b(Promotion|Reward|Rewards|Result|Next|Note|Cost|Effect|Requires):(?=[A-Z])/g, '$1: ');
  return t.replace(/(\d)(men|soldiers|koku|kan|pts|days|battles)\b/g, '$1 $2')
    .replace(ONE_RE, (m, w) => '1 ' + SING[w])
    .replace(/\b1 (man|soldier|enemy|ally|squad|unit|gunner|archer|horseman|spearman|member) (are|were|have|fall|hold|join|stay|go|come|remain|reach|break|attack|guard|march|wait|stand|face|push|rush|charge|retreat|cross|burn|do)\b/g, (m, n, v) => `1 ${n} ${({ are: 'is', were: 'was', have: 'has' })[v] || v + (/(ch|sh|s|x|z|o)$/.test(v) ? 'es' : 's')}`)
    .replace(/\b(Kills|Gold|Merit|Troops|Morale|Wounded|Score|Rank|Allies|Enemy|Squad|Men):(?=\d)/g, '$1: ').replace(/\b(Promotion|Reward|Rewards|Result|Next|Note|Cost|Effect|Requires):(?=[A-Z])/g, '$1: ');
}
// 12/24 F62：英語の表は ' と ’、" と “”、... と … が混ざっている（直 1443／曲がり 5943、直の二重引用符 588／曲がり 147、... 1035／… 38）。?f62typo=1 の時だけ訳の出口で曲がった形に揃える
const TYPO_ON = typeof location !== 'undefined' && /[?&]f62typo=1/.test(location.search);
const smartTypo = (v) => v.replace(/\.\.\./g, '…').replace(/(^|[\s(\[“—])'(?=[A-Za-z0-9])/g, '$1‘').replace(/'/g, '’').replace(/"([^"]*)"/g, '“$1”').replace(/"/g, '”');
export function tr(s) {
  if (LANG !== 'en' || typeof s !== 'string' || !s || !JA.test(s)) return s;
  const hit = memo.get(s); if (hit !== undefined) return hit;
  const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], core = s.trim().replace(/\u200b/g, '');   // 折り目の幅0の空白は外して引く
  let out = enGet(core);
  // 形の表（PAT）は全戦で一つ。戦ごとの広い形（設楽原の『(.+)の木戸』など）が、ほかの戦の字を先に取って日本語まじり（『中山 gate』）に
  //   していた。日本語の残らない答えが出るまで次の形を見て、無ければ最初の答え（クラウド 鳶ヶ巣の持ち主 11/21）
  if (out === undefined) { let part; for (const [re, fn] of PAT) { const m = core.match(re); if (!m) continue; const o = fn(m, tr); if (o === undefined) continue; if (!JA.test(o)) { out = re.source === WIDE ? narrowNum(core) ?? o : o; break; } if (part === undefined) part = o; } if (out === undefined) out = part; }
  out = out === undefined ? s : numFix(lead + out + tail);
  if (TYPO_ON && out !== s) out = smartTypo(out);   // 12/24 F62：?f62typo=1（既定は切）英語の引用符・アポストロフィ・省略記号の揃え
  if (out !== s && /\d[／：]\d/.test(out)) out = out.replace(/(\d)／(\d)/g, '$1/$2');
  if (out !== s && /\) \(/.test(out)) out = out.replace(/\b([A-Z][a-z]+ \d+) \((\d{4})\) \(\1\)/g, '$1 ($2)');   // 12/24 F75：年号が二重（「Eiroku 13 (1570) (Eiroku 13)」。毛利 m13_fube の始めの札）を一つに
  if (out !== s && /[A-Za-z][\u3000]|[\u3000][A-Za-z]/.test(out)) out = out.replace(/[\u3000]+/g, ' ');   // 12/23 F75：英語の文の中の全角の空白   // 12/23 F75：英語の中の全角の斜線（0／610）を半角に
  if (out === s && typeof window !== 'undefined' && window.__trMissOn) (window.__trMiss || (window.__trMiss = new Set())).add(s);   // 12/23 F75：英語で日本語のまま出た字（?trmiss=1 の流しで数える・k516_miss.mjs）
  if (memo.size > 4000) memo.clear();
  memo.set(s, out);
  return out;
}

// 画面の字を英語へ（英語の時だけ見張る）。
let done = new WeakMap();   // 文字の節 → 最後に書いた英語（自分の書き換えで二度走らない）
const ATTR = ['aria-label', 'title', 'placeholder', 'alt'];   // 12/04 F06（K516）：絵の alt（戦選びの家紋の家の名）も読み上げに出るので訳す
// 12/23 F62：英語に直した（または字が無い）画面の和の約物（／？！：（）、「」・〜…）を英語の約物に。日本語の字が残る節は触らない
const WA = /[\u3001\u3002\u300c\u300d\u300e\u300f\u30fb\u301c\uff01-\uff5e]/;
const WA_MAP = { '\u3001': ', ', '\u3002': '. ', '\u300c': '\u201c', '\u300d': '\u201d', '\u300e': '\u2018', '\u300f': '\u2019', '\u30fb': '\u00b7', '\u301c': '\u2013', '\uff5e': '\u2013' };
// 12/24 F62：字と下地の対比 4.5:1 に足りなかった所（地図の『攻』の札 4.22）を一段濃くする。日英とも・既定は切（?f62con=1 の時だけ）
try { if (typeof document !== 'undefined' && /[?&]f62con=1/.test(location.search)) { const cs = document.createElement('style'); cs.id = 'f62con'; cs.textContent = '.j3-tag.atk { background: #b83a22 !important; }'; (document.head || document.documentElement).appendChild(cs); } } catch (e) { /* 対比の旗 */ }
const PUNCT_ON = typeof location !== 'undefined' && /[?&]f62(?:punct|typo)=1/.test(location.search);   // 画面の字を替えるので既定は切（?f62punct=1 の時だけ）
const JA_NOPUNCT = /[\u3040-\u30fa\u30fc-\u30ff\u4e00-\u9fff]/;   // 12/25 F75：『・』（30fb）だけが残る英文（『・Lead one hundred …』）も約物を英語に
const asciiPunct = (v) => (!PUNCT_ON || !WA.test(v) || JA_NOPUNCT.test(v) ? v : v.replace(/[\u3001\u3002\u300c\u300d\u300e\u300f\u30fb\u301c\uff01-\uff5e]/g, (c) => WA_MAP[c] || (c >= '\uff01' && c <= '\uff5d' ? String.fromCharCode(c.charCodeAt(0) - 0xfee0) : c)));
// 12/27 F75（?f75en=1・既定切）：戦の表（i18n_<戦>.js）は戦のコードから『読み込み始めて、着いたら addEn』と遅れて入る（82 戦）。着く前の約 0.2 秒に描かれた札は日本語のまま一瞬出る
//   （墨俣『川岸から砦へ運ぶ人を守る』・英語の流し 6 回中 3 回・描いて 0.17〜0.21 秒後に表が着く）。皆が通るこの一か所で、訳が付かず日本語が残る字を、表が着く（addEn が訳し直す）か 1.2 秒たつまで隠す
var F75EN = typeof location !== 'undefined' && /[?&]f75en=1(&|$)/.test(location.search);
var F75HID = new Map(), F75SKIP = false, F75DONE = new WeakSet();   // F75DONE：隠すのは一つの要素に一度だけ（毎コマ字が替わる札が『隠す→戻る』をくり返してちらつくのを防ぐ）
function f75Release(el) { try { clearTimeout(F75HID.get(el)); F75HID.delete(el); el.removeAttribute('data-f75en'); } catch (e) { /* 外れていてもよい */ } }
function f75ReleaseAll() { if (!F75HID) return; for (const el of [...F75HID.keys()]) f75Release(el); }
function f75Hold(n) {
  const p = n.parentElement; if (!p || F75HID.has(p) || F75DONE.has(p) || p.closest('#f75en-skip')) return;
  F75DONE.add(p);
  if (!document.getElementById('f75en-css')) { const st = document.createElement('style'); st.id = 'f75en-css'; st.textContent = '[data-f75en]{visibility:hidden !important}'; (document.head || document.documentElement).appendChild(st); }
  p.setAttribute('data-f75en', '1'); F75HID.set(p, setTimeout(() => f75Release(p), 1200));
}
function fixText(n) {
  const v = n.nodeValue; if (done.get(n) === v) return;
  let t = tr(v); t = asciiPunct(t); done.set(n, t); if (t !== v) n.nodeValue = t;
  if (F75EN && !F75SKIP && LANG === 'en' && JA.test(t)) f75Hold(n);
}
function fixAttr(el) {
  for (const a of ATTR) { const v = el.getAttribute && el.getAttribute(a); if (v && JA.test(v)) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } }
}
function walk(root) {
  if (root.nodeType === 3) { fixText(root); return; }
  if (root.nodeType !== 1) return;
  const tag = root.tagName; if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') return;
  fixAttr(root);
  const it = document.createTreeWalker(root, 5 /* 要素と字 */);
  for (let n = it.nextNode(); n; n = it.nextNode()) {
    if (n.nodeType === 3) { const p = n.parentNode; if (p && (p.tagName === 'SCRIPT' || p.tagName === 'STYLE' || p.tagName === 'TEXTAREA')) continue; fixText(n); }
    else fixAttr(n);
  }
}

var started = false;   // var：上の addEn（読み込みの最中にも呼ぶ）が先に見るので
export function startI18n() {
  if (started || LANG !== 'en' || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  started = true;
  try { document.documentElement.lang = 'en'; } catch (e) {}
  try { document.documentElement.classList.add('f64map'); } catch (e) {}   // 12/26 F75：英語は地図の知らせの札・時代の話の札の置き直し（index.html の html.f64map）を既定で入（日本語は ?f64map=1 の時だけ・screens.js）
  try { { const ts = document.createElement('style'); ts.id = 'en-title-fit'; ts.textContent = 'html[lang="en"] h1.title { font-size: max(12px, calc(clamp(52px, 9.4vw, 98px) * var(--text-scale, 1))); } html[lang="en"] #screen #tt-home div.tt-hero h1.tt-brush, html[lang="en"].k1292 #screen #tt-home div.tt-hero h1.tt-brush { font-size: calc(clamp(44px, min(20dvh, 11vw), 136px) * var(--text-scale, 1)); margin-right: 0; padding-left: .32em; }'; document.head.appendChild(ts); } } catch (e) { /* 12/23 F62：英語の題の字は長く、携帯の横で右へはみ出すので少し小さく（12/26 F75：英語は既定で入） */ }
  try { const qs = document.createElement('style'); qs.id = 'en-quotes'; qs.textContent = 'html[lang="en"] q, html[lang="en"] .ev2 .ek-foot q, html[lang="en"] #screen .ev2 .rs-after dd q { quotes: "\\201C" "\\201D"; }'; document.head.appendChild(qs); } catch (e) { /* 12/23 F62：英語の時は引用の囲みを日本語の「」でなく “ ” に */ }
  const go = () => {
    walk(document.body);
    new MutationObserver((list) => {
      for (const r of list) {
        if (r.type === 'characterData') fixText(r.target);
        else if (r.type === 'attributes') fixAttr(r.target);
        else for (const n of r.addedNodes) walk(n);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    // 題の字（document.title）
    const fixTitle = () => { const t = tr(document.title); if (t !== document.title) document.title = t; };
    fixTitle();
    const head = document.querySelector('title');
    if (head) new MutationObserver(fixTitle).observe(head, { childList: true, characterData: true, subtree: true });
  };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
}
// K516 画面の字（ホーム・日本地図・題・戦の選び）の表は英語の時だけ読む（クラウド k365-cloud-30）
if (typeof location !== 'undefined' && /[?&]f77name=1(&|$)/.test(location.search || '')) { for (const [j, e] of F77_NAMES) { EN.set(j, e); LOCK.add(j); } memo.clear(); }   // F77（12/19）：戦の名の英語を一つに揃えて固定（?f77name=1 の時だけ・既定切・英語の時だけ効く・日本語は tr を通らない）
if (LANG === 'en') import('./i18n_screens.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
if (LANG === 'en') import('./i18n_shop.js').then((m) => addEn(m.default)).catch(() => {});   // K516：城下町（武具屋・問屋の札）の取り残しの英訳
// K516 オンラインの画面（ホーム・編成・登用・交換所）の表も英語の時だけ読む（クラウド k365-cloud-15）
if (LANG === 'en') import('./i18n_online.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
// K516 戦の中の共通の画面（命の棒・人数・右上の任務の一行）の表（クラウド k365-cloud-15）
if (LANG === 'en') import('./i18n_hud.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
// K1444 訓練場・初陣の案内・新しい戦の台詞（12/25 英語の通し読み）
if (K1444EN) import('./i18n_en_aimi_1225.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
// K516 戦の外の画面（評定・論功行賞・出世・合印・城下・武具屋・稽古・記録帳・出世の道・設定の説明）の表も英語の時だけ読む（クラウド29）
if (LANG === 'en') import('./i18n_menus.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
// K516 豊臣編の戦の前の札に残った字（クラウド k365-cloud-30）
if (LANG === 'en') import('./i18n_toyo_cards.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
// K516 武田編・上杉編の戦の名・場所・町・章の説明も英語の時だけ読む（クラウド46）
// K516 購入の札・記録の画面の字も英語の時だけ読む（クラウド46 11/27）
// K516 12/12 の稲生の新しい流れ（inou/k1212.js）と城下の案内の二枚目（12/12 F11）
if (LANG === 'en') import('./i18n_en_castles_f11.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // 日本地図の城の名・この季節の動き（12/12 F11）
if (LANG === 'en') import('./i18n_en_k1212_f11.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
if (LANG === 'en') import('./i18n_en_purchase.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
if (LANG === 'en') import('./i18n_en_clans_screens.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
// K516 織田編・豊臣編の出陣の札（main.js STORY_BY の年・題・話・釦）も英語の時だけ読む（クラウド 八尾若江の持ち主 11/21）
if (LANG === 'en') import('./i18n_en_story_cards.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
// K646 オンラインに足した斎藤・真田・諸家の名の英語（クラウド Sanae）
if (LANG === 'en') import('./i18n_k646_names.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
// K650 オンライン武将492人の通しで英語の名が無かった131人（クラウド Sanae 11/24）
if (LANG === 'en') import('./i18n_busho_names_1124.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
if (LANG === 'en') import('./i18n_busho_names_1127.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
if (LANG === 'en') import('./i18n_realm.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516：知行の画面（realm・内政・家臣・外交）。作ってあったが読まれていなかった（11/27）
if (LANG === 'en') import('./i18n_en_realm_rest.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
if (LANG === 'en') import('./i18n_en_clans_rest_1127.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});
if (LANG === 'en') import('./i18n_en_houses_1202.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/02 kaito2 毎時：家の編の六つの関所で残った字
if (LANG === 'en') import('./i18n_en_f15_1204.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/04 F15：題（家選び・難易度）・武将図鑑・城下の場面・知行の残り
if (LANG === 'en' && typeof location !== 'undefined' && /[?&]f61enui=1/.test(location.search)) import('./i18n_en_f61_ui.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K583 F61 12/24 ?f61enui=1（既定切）：英語の「How to play」の操作の二行の日本語
if (LANG === 'en') import('./i18n_en_f61_mission.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K583 F61 12/23：城下の次の戦の帯「任務：○○へ」の戦の名
if (LANG === 'en') import('./i18n_en_f15_1212.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516×K728 12/12 F15：織田編の出陣の支度・城下の組の者の名
if (LANG === 'en') import('./i18n_en_k1843.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K1843 大名の城攻め
if (LANG === 'en') import('./i18n_en_f83_1223.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 F83 12/23：戦を選ぶ地図の釦と切った所の名
if (LANG === 'en') import('./i18n_en_f83_miss.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 F83 12/24：評定の札の戦功の内訳と金ヶ崎・森部の字
if (LANG === 'en') import('./i18n_en_f64_story.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 F83 12/24：評定の札の戦功の内訳と金ヶ崎・森部の字
if (LANG === 'en') import('./i18n_en_f42_1205.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/05 F42：編の替わり目の釦
if (LANG === 'en') import('./i18n_en_tokugawa.js').then((m) => addEn(m.default)).catch(() => {});
if (LANG === 'en') import('./i18n_f40_battle.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/04 Fable F40：徳川・武田・上杉・伊達編の戦の中で訳の無かった字（任務の札・組の名・台詞）
if (LANG === 'en') import('./i18n_en_f75_nine.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/23 F75：九つの家の戦の中の台詞・任務・札の訳（約 1,300 本）
if (LANG === 'en') import('./i18n_en_f75_senki_text.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/23 F75：読み込みの戦の動画の名・経過の文（611 本）
if (LANG === 'en') import('./i18n_en_f75_senki.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/23 F75：読み込みの戦の動画（k1323）の日付・人数
if (LANG === 'en') import('./i18n_en_f75_lines.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/23 F75：battle.js・kakare.js・yari_mae.js の台詞・手引きの字（約 380 本）
if (LANG === 'en') import('./i18n_en_f75_walk.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 F75 12/23：各戦の定義の字（k516_def_walk.mjs で数えた日本語の残り）
if (LANG === 'en') import('./i18n_en_f75_1225.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 F75 12/23：各戦の定義の字（k516_def_walk.mjs で数えた日本語の残り）
if (LANG === 'en') import('./i18n_en_k1471.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K472 12/25：言い替えた指図の英訳
if (LANG === 'en') import('./i18n_en_senki.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // 12/23 F62：戦の紹介の動画（k1314_load.js）の地名・人名・部隊名
if (LANG === 'en') import('./i18n_en_f62_miss.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/24 F62：F60 の抜けの表（関ヶ原ほか）
if (LANG === 'en') import('./i18n_en_watch_1211.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/11 見張り：12/05 以後に入った字（途中保存の釦・森部と関ヶ原の目標・伏見の門）
if (LANG === 'en') import('./i18n_en_k06_1212.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/12 F08：関ヶ原 k06 の任務の札
if (LANG === 'en') import('./i18n_en_story_tips_1211.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/11 見張り：戦の前の札の「Goal of this battle」（織田 30 戦・徳川 4 戦）
if (LANG === 'en') import('./i18n_en_hon65_1223.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) { walk(document.body); try { const t = tr(document.title); if (t !== document.title) document.title = t; } catch (e) {} } }).catch(() => {});   // K516 12/23：本編65戦の戦の中の字（任務の札・台詞・ピンと隊の名・結果の札）・城下と題と設定と購入の札・図鑑の人の残り
if (LANG === 'en') import('./i18n_en_f77_1219.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/11 見張り：戦の前の札の「Goal of this battle」（織田 30 戦・徳川 4 戦）
if (LANG === 'en') import('./i18n_en_f76_1224.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // 12/24 F76（F75 の代わり）：戦ごとの残りの字
if (LANG === 'en') import('./i18n_en_f62_k516b.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/24 F62：戦ごとの字（F60 の 11〜20 位の戦）
if (LANG === 'en') import('./i18n_en_f62_k516c.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/24 F62：persona=act で通した今川・北条の戦の字
if (LANG === 'en') import('./i18n_en_gamen.js').then((m) => { addEn(m.default); done = new WeakMap(); if (typeof document !== 'undefined' && document.body) walk(document.body); }).catch(() => {});   // K516 12/25：英語の画面の見回りの抜け（一時停止の任務・軍議の道筋の見出し）
startI18n();
