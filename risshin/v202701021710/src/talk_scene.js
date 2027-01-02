// 戦の前と後の会話の場面。背景＝その戦を3Dで撮った絵（assets/story。kaito 11/3 AP 1）、右＝話す人の上半身（ゲームの3D）、下＝名札と台詞の枠。
// 押すと次の言葉。右上「とばす」。二度目からは短く（最初の一言だけ）。絵は一枚を使い回し、戦の読み込みと重ねない。
import { dressSkip } from './k1686_skip.js';   // K1686 飛ばす釦の共通の部品
import * as THREE from 'three';
import { storyShot } from './illust.js';
import { kaoOf, kaoWear } from './k1713_kao.js';
const TALK_NO_BG = new Set(['moribe', 'echizen', 'okawachi']);
const thumbURL = (id) => storyShot(String(id).replace(/_shisha$/, ''));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 戦ごとの会話：[前の話し手, [台詞...], 後の話し手, [台詞...]]。史実に合わせた遊びの中の会話
const G0 = '組頭 源八', T = '木下藤吉郎', H = '羽柴秀吉', N = '織田信長', S = '柴田勝家', A = '明智光秀';
export const TALKS = {
  // 初陣は会話で止めず、実戦のピン・敵の赤い▼・任務の一行へつなぐ。
  inou: [G0, [], G0, ['よう働いた。美作守は殿が自ら突き伏せられたぞ。', '討たれた者も同じ織田の家中じゃ。浮かれるな。']],
  okehazama: [G0, ['雨が降り出した。敵はおけはざま山で休んでおる。', '殿が前へ出られる。遅れるな。'], G0, ['義元公を討ち取ったぞ！', 'お主の槍も見ておった。手柄じゃ。']],
  moribe: [G0, ['斎藤勢が墨俣から森部へ出た。雨の楡俣川を渡って懸かるぞ。', '長井・日比野の旗本へ槍を入れよ。組を離すな。'], G0, ['長井も日比野も討たれた。お主も旗本へよく攻め入ったな。', '美濃はまだ遠い。だが一歩進んだ。']],
  sunomata: [T, ['一夜で砦を築く。人の手が足りぬ。', '敵が来る前に柵を立てよ。守り切れば手柄じゃ。'], T, ['砦は守り抜いたぞ。', 'お主、わしの下で働かぬか。']],
  inabayama: [T, ['町を焼いて城を裸にする。七曲りを登って木戸へ入るぞ。', '本丸の小屋に合図の火を上げるのは、わしらの手じゃ。'], T, ['稲葉山を落としたぞ。', '殿はここを岐阜と名づけられる。']],
  // 箕作（信長公記）：申の刻から攻めかかり、夜に入って落とす。始まりは昼なので「夜のうちに攻める」とは言わない（11/6 fixc0833）
  mitsukuri: [T, ['申の刻より箕作へかかる。昼で落ちねば夜も攻め続けるぞ。', '日が暮れたら松明を多く灯して攻め上れ。'], T, ['一夜で落ちたな。観音寺の城も逃げ出したぞ。', 'よう付いてきた。']],
  okawachi: ['丹羽長秀', ['大河内の城は固い。急がず囲め。', '兵糧を断つ。柵を守るのが務めじゃ。'], '丹羽長秀', ['北畠は降った。殿の二男が跡を継ぐ。', '長い囲みをよう耐えた。']],
  // 11/7 fixc0422（時代考証）：信長は天正より前は家臣の口で「殿様」、天正からは「上様」、殿は殿（しんがり）だけ（戦の中の呼び分けと揃える）
  kanegasaki: [T, ['浅井が背いた。殿様は先に朽木へ退かれる。', 'わしらが殿じゃ。若狭への道まで朝倉を止める。'], T, ['生きて戻ったか。それが何よりじゃ。', '殿様も無事に京へ着かれたぞ。']],
  // 11/6 fixc（kaito 三1）：札の「下知があるまで渡らず岸で受け止める」と逆の「川を渡れ」を言わない
  anegawa: ['森可成', ['姉川を挟んで浅井・朝倉と向き合う。西は徳川殿じゃ。', '渡って来る浅井を、この岸で受け止めよ。'], '森可成', ['勝ったぞ。川が血に染まった。', '手柄は確かに見た。']],
  nodafukushima: ['前田利家', ['三好の野田・福島の砦を囲む。', '堤の井楼に登り、塀の内へ撃ち込め。'], '前田利家', ['砦は落とせず、囲みを解いた。よう戻った。', '浅井・朝倉が京へ迫る。次は近江じゃ。']],
  shiga: ['森可成', ['殿様は摂津で三好と戦っておられる。浅井・朝倉を坂本で止め、京への道を守る。', 'お主はわしの手じゃ。坂本の町口で先手を受けよ。大軍が寄せたら退きの鉦に従い、宇佐山城の木戸を守れ。'], '武藤五郎右衛門', ['城は守った。……森殿は討死された。', 'お主は生き残った。それを忘れるな。']],
  hieizan: [A, ['山を囲み、僧兵の逃げ道を断つ。', '殿の命じゃ。ためらうな。'], A, ['山は焼かれた。', 'わしの胸にも重い。言うまいぞ。']],
  mikatagahara: ['平手汎秀', ['徳川殿の加勢に来た。武田の本隊と当たる。', '無理はするな。退き時を見よ。'], '佐久間信盛', ['……平手殿は討死された。戻らぬ者も多い。', '徳川殿も浜松へ戻られた。傷ついた者を助けよ。']],
  tonezaka: [S, ['朝倉が敗走する。追え。', '逃がすな。刀根坂で首を挙げよ。'], S, ['朝倉は崩れた。よう追った。', '次は小谷じゃ。']],
  odani: [H, ['小谷の城を攻める。お市の方様をお救いする。', '京極丸を落とせば本丸は目の前じゃ。'], H, ['小谷は落ちた。備前守殿は自害された。', 'お市の方様と姫君は、ご無事じゃ。']],
  // 七月の包囲から始まる構成に合わせ、九月の降伏を先に告げない。
  nagashima: [S, ['上様は三方から長島を囲まれる。川は九鬼の船が塞ぐ。', 'まず堤へ上がり、輪中と門徒の砦を見よ。堤伝いに砦と舟着場を押さえよ。'], S, ['大隅守殿も孫十郎殿も、斬り込みで討たれた。', '中江も屋長島も焼け落ち、二万が死んだ。忘れるでないぞ。']],
  // 11/6 fixc1721：総大将は一キロ西の茶臼山。柵の組頭へ下知するのは鉄砲奉行の前田利家（信長公記の五人の奉行の一人）。「騎馬の突撃」の通説は言わせない
  shitaragahara: ['前田利家', ['武田勢が連吾川の向こうに出た。柵からは出るな。', '鉄砲は寄せ手を引き付けてから放つ。槍は柵の口を守れ。'], '前田利家', ['武田の宿将が次々に討たれ、勝頼は退いた。', 'よう柵の口を守った。']],
  echizen: ['丹羽長秀', ['越前の一向一揆を討つ。木ノ芽峠を越えるぞ。', '風雨じゃ。足元と火縄の湿りに気を付けよ。'], '丹羽長秀', ['峠は開いた。一揆勢は府中へ落ちた。', 'よう付いてきた。']],
  echizen_ikko: ['滝川一益', ['府中は昨夜落ちた。一揆は山へ散った。', '上様の御下知じゃ。山へ逃げた者を狩り出せ。', '大滝寺の衆徒が門を閉じて籠っておる。', '竹束で矢玉を防ぎ、惣門から破れ。'], '滝川一益', ['寺は焼けた。奥の院の者も狩り出した。', '山にはまだ残りがおる。府中の衆と狩り続けよ。']],
  iwamura: ['織田信忠', ['岩村の城を囲む。山の上じゃ。', '水の手を断てば、城は落ちる。'], '織田信忠', ['城は降った。', '武田との戦はまだ続く。']],
  tennoji: ['明智光秀', ['原田殿は木津で討死。本願寺勢が砦へ来る。', '南の門を守れ。鉄砲の的になるな。'], '明智光秀', ['危ういところであった。殿が自ら駆けつけられた。', '生きて戻れたのは運じゃ。']],
  // 11/6 fixc1753：山手の先手を率いたのは堀秀政（信長公記巻十）。秀吉は同じ山手の別の手
  saika: ['堀秀政', ['雑賀の者は小雑賀川の岸に柵を結い、高い岸から鉄砲で待っておる。', '川底の杭を抜いて、中央の口から渡る。わしの先手に続け。'], '堀秀政', ['あの高岸は越えられなんだ。雑賀は誓紙を出したが、勝ち戦とは言えぬ。', '鉄砲の恐ろしさ、身にしみたろう。']],
  // 11/6 critic60：七尾落城の報せと、川を背に退く夜を開幕で言う。締めは負け戦（上杉が戦場を制し、勝家は兵を残して退く）。
  tedorigawa: [S, ['羽柴秀吉は先に無断で帰陣した。今宵はあの手を頼れぬ。', '七尾の城はもう落ちた。救う城が無うなった。', '上杉謙信が南へ来ておる。手取川を背にして退くぞ。', '殿の火で追手を止め、浅瀬を渡れ。'], S, ['手取川は謙信公に取られた。', '御幸塚と大聖寺に兵を残して、退く。', '生きて渡った。それが今宵の手柄じゃ。']],
  shigisan: ['織田信忠', ['松永久秀が信貴山城に籠もった。', '今宵、諸口から夜攻めじゃ。筒井の先手と尾根を登れ。'], '織田信忠', ['久秀は天主に火をかけて果てた。', '信貴山の城は落ちた。']],
  kizugawa: ['九鬼嘉隆', ['木津川口で毛利水軍を迎え撃つ。', '焙烙火矢に気をつけよ。大筒で返す。'], '九鬼嘉隆', ['大船が毛利の船団を退けた。', '川口の守りは、なお続くぞ。']],
  miki: [H, ['三木の城は兵糧攻めじゃ。', '飢えた城兵が打って出る。砦を守れ。'], H, ['三木の城は開いた。', '別所殿の命と引き換えに、城兵は助かる。']],
  // K364 ③：前の話の話し手が荒木村重本人になっていた（囲む側の滝川一益に）。後に官兵衛の救い出し（drama_req 18 へつなぐ）
  arioka: ['滝川一益', ['有岡の城を囲む。', '荒木村重が毛利に付いた。'], '織田信忠', ['有岡は落ちた。村重は逃げた。', '土牢から黒田官兵衛殿が助け出された。一年ぶりじゃ。', 'むごい仕置きになろう。']],
  iga: ['織田信雄', ['伊賀を攻める。山の中の砦じゃ。', '地の者は道を知っておる。気をつけよ。'], '織田信雄', ['伊賀は平らいだ。', 'よう戻った。']],
  tottori: [H, ['鳥取の城を囲む。付城と柵で道を断つ。', 'ひと月、ふた月と待つ戦じゃ。'], H, ['吉川式部少輔殿が腹を召され、城兵は救われた。', '飢えは何よりも辛い。']],
  takato: ['織田信忠', ['高遠の城を攻める。仁科五郎が籠もっておる。', '降れとの使いも追い返した。手強いぞ。'], '織田信忠', ['高遠は落ちた。仁科五郎、見事な最期であった。', '次は甲斐じゃ。武田四郎を追う。']],
  // 本能寺の変の終わり（kaito 11/1 ④）：京の外れの使者の家で、戦の中から開く。行の頭に話し手（'$me'＝主人公）
  honnoji_shisha: ['使者', [], '使者', [['使者', '……その血、本能寺の方か。中へ入られよ。'], ['$me', '上様は本能寺でご生害。中将様も二条の御所で腹を召された。'],
    ['使者', 'なんと……明智の謀反か。'], ['$me', 'この知らせを、急ぎ西へ。'], ['使者', '備中へ？'], ['$me', '秀吉様へ。'], ['使者', '承知した。備中高松の羽柴様の本陣へ走る。']]],   // 11/18 要件書47：使者「備中へ？」主人公「秀吉様へ。」
  // 豊臣編の頭（docs/chapter2_toyotomi.md ① 序）：使者が備中高松の本陣に着き、主人公も合流する。中国大返しから山崎へ
  //   11/10 docs/yamazaki_spec_1109.md：急報は戦の中の備中の本陣（t01_yamazaki/ogaeshi.js）で見せるので、前の話は出さない。後はまだ天下人の顔をしない
  t01_yamazaki: ['羽柴秀吉', [], '羽柴秀吉', ['日向は退けた。上様の仇は、これで討てる。', 'まだ山崎に勝っただけじゃ。柴田殿も北国におる。']],
  // 徳川編 8：木津川口の前に、大坂城の中の軍議（豊臣方の主な武将を一度に見せる。docs/generals_toyo_toku_1108.md の 8）
  //   史実：信繁・又兵衛は打って出る策を説いたが、大野治長らの籠城の策に決まった。城の外に砦を置いて囲みを遅らせる
  k08_osaka_kizu: ['豊臣秀頼', [['豊臣秀頼', '関東の大軍が城を囲み始めた。皆の存念を聞こう。'], ['大野治長', '城の外の砦で敵を止め、城に籠もって持ちこたえまする。'],
    ['真田信繁', '籠もるだけでは勝てませぬ。打って出て、宇治と瀬田で迎え撃つべし。'], ['後藤又兵衛', '真田殿に同じ。'],
    ['淀殿', 'この城は太閤様が築かれた城。外へ出ずとも落ちはせぬ。'], ['毛利勝永', 'ならば、外の砦を固く守るまで。'],
    ['長宗我部盛親', '城の南は、この盛親が持ちまする。'], ['木村重成', '今福の堤は、それがしが。'], ['大野治房', '兄上、砦が一つ落ちれば、囲みは一段狭まりますぞ。'],
    ['明石全登', '木津川口の砦には、一族の全延を置いてござる。'], ['豊臣秀頼', '籠城と決める。皆、頼むぞ。']], '蜂須賀至鎮', []],
  // 徳川編：真田丸（11）と樫井（12）の間の戦の無い場面（docs/chapter3_tokugawa.md「11と12の間」）。大砲・和議・堀を埋める・裸城・再戦の支度
  k11_sanadamaru: ['山崎長徳', ['篠山の真田の鉄砲が、仕寄りの邪魔をしておる。', '大御所様は、丸へ攻めかかるなと仰せじゃ。'], '本多正純', [
    '大御所様は、力攻めをやめると決められた。', '南蛮の大筒を、城の本丸へ向けて撃ち込む。', '一つの玉が天守の近くに落ち、淀殿の侍女が討たれたそうじゃ。', '城の内は震え上がっておる。和議の話が出るのも近い。']],
  k12_kashii: ['浅野長晟', [
    ['本多正純', '和議は成った。外の堀を埋める約束じゃ。'], ['本多正純', 'じゃが我らは、二の丸・三の丸の堀まで埋めた。真田の丸も崩した。'],
    ['浅野長晟', '大坂の城は、堀の無い裸の城になった。豊臣方は約束が違うと怒っておる。'], ['浅野長晟', '浪人どもが城に残り、また兵を集めておる。年が明けて、再び戦じゃ。'],
    ['浅野長晟', '我らは紀州から北へ上る。大野治房の先手が来る。安松に殿を残し、樫井の村で迎え撃て。']], '浅野長晟', ['塙団右衛門を討ったか。見事じゃ。', '国の一揆を鎮めてから、大坂へ上る。最後の戦が近い。']],
  tano: ['滝川一益', ['武田勝頼が天目山へ追い詰められた。', '田野で最後の戦じゃ。'], '滝川一益', ['勝頼公が自害された。', '武田は滅んだ。']],
  honnoji: [N, ['……是非に及ばず。', '敵は明智じゃ。逃げるな、ここで戦え。'], '森蘭丸', ['殿は、もう……。', '誰かこの知らせを、羽柴様へ。']],
};
// K1910（aimi 12/31「すぐに人が出てこないから直して」）：話し手の立体の姿は会話が開いてから読み込んで組んでいたので、台詞より数秒遅れて出ていた。
//   同じ姿をこの遊びの中で撮っておいた絵（assets/tachie・撮り方 tools/kaiwa_tachie.mjs）を、台詞と同時に出す。二つ目の描き場（WebGL）も作らないので軽い。
//   絵の無い人と、位が上がった本人の姿は、今まで通り立体で出す。?k1910=0 で前
const K1910 = typeof location === 'undefined' || !/[?&]k1910=0(&|$)/.test(location.search);
export const TACHIE = { '組頭 源八': 'genpachi', '木下藤吉郎': 'tokichiro', '羽柴秀吉': 'hideyoshi', '織田信長': 'nobunaga', '柴田勝家': 'katsuie', '明智光秀': 'mitsuhide', '丹羽長秀': 'nagahide', '森可成': 'yoshinari', '前田利家': 'toshiie',
  '武藤五郎右衛門': 'muto', '平手汎秀': 'hirate', '佐久間信盛': 'nobumori', '滝川一益': 'kazumasu', '織田信忠': 'nobutada', '堀秀政': 'hidemasa', '九鬼嘉隆': 'yoshitaka', '織田信雄': 'nobukatsu', '豊臣秀頼': 'hideyori',
  '山崎長徳': 'nagayoshi', '本多正純': 'masazumi', '浅野長晟': 'nagaakira', '森蘭丸': 'ranmaru' };
// K1926（12/31・aimi「急にこの人の素材になるからおかしい」・長の頼み）：会話の姿と戦の中の姿を同じ人に揃える。根は二つ。
//   ①会話の絵は初めの話し手の一枚だけで、話し手が替わっても名札しか替わらなかった（大坂の軍議 10 人・樫井 2 人）→ 行ごとにその人の絵へ替える
//   ②会話の立体は「戦の年」と「家」を持たずに組んでいたので、年で替わる具足（利家の鉄・信長の南蛮胴）と家の型を借りる具足が戦と違った → 戦と同じ年・家・色で組む
//   秀吉と藤吉郎は年で替えると別の姿（1569 までは足軽・1570 からは瓢箪）になるので、今の決めのまま据え置き。?k1926tk=1 で戦と同じ姿。?k1926=0 で全部前
const Q1926 = typeof location === 'undefined' ? '' : location.search;
const K1926 = !/[?&]k1926=0(&|$)/.test(Q1926), K1926TK = K1926 && /[?&]k1926tk=1(&|$)/.test(Q1926);
if (K1926) Object.assign(TACHIE, { '大野治長': 'harunaga', '真田信繁': 'nobushige', '後藤又兵衛': 'matabei', '毛利勝永': 'katsunaga', '長宗我部盛親': 'morichika', '木村重成': 'shigenari', '大野治房': 'harufusa', '明石全登': 'akashi' });
const TAIKO = /^(木下藤吉郎|羽柴秀吉|豊臣秀吉)$/;
const NASHI = '淀殿';   // 今ある形で寄りに耐える姿の無い人は名札だけ（小袖の女の体は寄るとシャツのような襟に見えた）
const tachieURL = (who) => K1910 && TACHIE[who] ? new URL(`../assets/tachie/${TACHIE[who]}.webp`, import.meta.url).href : null;
// 出陣の札が開いた時に呼ぶ：話し手の絵と背の絵を先に読んでおく（一人 100KB 足らず・同じ戦は一度だけ）
const warmed = new Map();
const hanashite = (t, when) => { const w = when === 'b' ? t[0] : t[2]; return [...new Set((when === 'b' ? t[1] : t[3]).map((x) => Array.isArray(x) ? x[0] : w))]; };
// K1926 続き（長 12/31）：人の多い会話（大坂の軍議 9 枚・約 0.9MB）は、出陣の札では初めの二人だけ読み、残りは会話が開いて一枚目が出てから順に一枚ずつ。?k1926yomi=0 で前（全員まとめて）
const YOMI2 = K1926 && !/[?&]k1926yomi=0(&|$)/.test(Q1926);
async function atoYomi(us, owari) {
  for (const u of us) { if (owari()) return; if (warmed.has(u)) { await warmed.get(u).decode?.().catch(() => {}); continue; } const m = new Image(); m.src = u; await m.decode?.().catch(() => {}); }
}
export function warmTalk(id, when = 'b') {
  const t = TALKS[id]; if (!t || typeof document === 'undefined' || quiet()) return;
  for (const u of [...(K1926 ? hanashite(t, when).slice(0, YOMI2 ? 2 : 99) : [when === 'b' ? t[0] : t[2]]).map(tachieURL), KAIWA ? jinURL(id) : null]) if (u && !warmed.has(u)) { const m = new Image(); m.src = u; m.decode?.().catch(() => {}); warmed.set(u, m); }
}
const CSS = `<style>
.tk{position:fixed;inset:0;z-index:9000;background:#000;color:var(--iro-washi,#ece4d2);font-family:inherit;overflow:hidden;touch-action:manipulation;cursor:pointer}
.tk .bg{position:absolute;inset:0;background-size:cover;background-position:center;filter:brightness(.78) saturate(.95)}
.tk .vg{position:absolute;inset:0;background:radial-gradient(ellipse at 40% 45%,transparent 35%,#000a 100%),linear-gradient(#0000 55%,#000c)}
.tk .bg:has(+ .vg.lt){filter:none}.tk .vg.lt{background:linear-gradient(#0000 62%,#0007)}
.tk .who{position:absolute;right:3%;bottom:0;height:92%;aspect-ratio:230/330;opacity:0;transform:translateX(18px);transition:opacity .35s,transform .35s}
.tk .who.on{opacity:1;transform:none}
.tk .who canvas,.tk .who img{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 4px 12px #000a) brightness(.88) contrast(1.06) saturate(.85)}
.tk .who img{left:-90%;top:-8.7%;width:auto;max-width:none;height:108.7%}.tk .who.im canvas{visibility:hidden}.tk .who.on.im{transition:none}
.tk .who.w canvas{left:-90%;top:-8.7%;width:calc(190% + 3vw);height:108.7%}
.tk .who canvas{opacity:0;transition:opacity .3s}.tk .who.d3 canvas{opacity:1}
.tk .rk{position:absolute;right:6%;top:max(70px,18%);background:var(--iro-shu-5,#7a1b16);color:var(--iro-washi,#ece4d2);border:1px solid var(--iro-kin,#c2a25a);padding:6px 18px;font-size:max(16px,calc(18px * var(--text-scale,1)));letter-spacing:.15em}
.tk .box{position:absolute;left:4%;right:4%;bottom:5%;min-height:22%;background:rgba(var(--iro-sumi-c,20,18,15),0.902);border:1px solid var(--iro-kin,#c2a25a);border-radius:6px;padding:14px 20px 12px;box-sizing:border-box}
.tk .nm{position:absolute;left:18px;top:-17px;background:var(--iro-shu-5,#7a1b16);color:var(--iro-washi,#ece4d2);border:1px solid var(--iro-kin,#c2a25a);padding:4px 16px;font-size:max(15px,calc(16px * var(--text-scale,1)));letter-spacing:.1em}
.tk .tx{margin:6px 0 0;font-size:max(16px,calc(18px * var(--text-scale,1)));line-height:1.65;padding-right:24%;min-height:3.3em}
.tk .nx{position:absolute;right:18px;bottom:8px;width:48px;height:48px;padding:0;box-sizing:border-box;border:1px solid var(--iro-kin,#c2a25a);border-radius:50%;background:var(--iro-sumi,#14120f);color:var(--iro-washi,#ece4d2);font:24px/1 var(--iro-ji,) sans-serif;cursor:pointer;touch-action:manipulation}
.tk .nx:focus-visible{outline:3px solid var(--iro-washi,#ece4d2);outline-offset:3px}
.tk .bk{position:absolute;left:12px;top:12px;min-height:44px;min-width:76px;background:rgba(var(--iro-sumi-c,20,18,15),0.8);color:var(--iro-washi,#ece4d2);border:1px solid var(--iro-kin,#c2a25a);border-radius:4px;font-size:max(15px,calc(15px * var(--text-scale,1)));cursor:pointer}
.tk .sk{position:absolute;right:12px;top:12px;min-height:44px;min-width:76px;background:rgba(var(--iro-sumi-c,20,18,15),0.8);color:var(--iro-washi,#ece4d2);border:1px solid var(--iro-kin,#c2a25a);border-radius:4px;font-size:max(15px,calc(15px * var(--text-scale,1)));cursor:pointer}
@media (prefers-reduced-motion:reduce){.tk .who{transition:none}}
</style>`;
// K1816（あいみ 12/29「こんな感じで話してるふうにしてほしい」手本 docs/kaito_refs_all/aimi_1229/2_kaiwa_tehon.webp）：
//   陣幕の内に諸将が居並ぶ絵の前に話し手が立ち、下は画面の端から端までの明るい和紙の帯・名札は話し手の足もと・台詞は墨の字・送りは金の山形。
//   背の絵は、この遊びの3Dで組んだ陣（props.js jinCamp）と武将の体を撮った物（assets/kaiwa・織田／豊臣／徳川の三枚）。戦ごとに違う絵だったのを家ごとに一つに揃える。?k1229kaiwa=0 で前
const KAIWA = typeof location === 'undefined' || !/[?&]k1229kaiwa=0(&|$)/.test(location.search);
const JIN = { t01_yamazaki: 'toyo', k08_osaka_kizu: 'toyo', k11_sanadamaru: 'toku', k12_kashii: 'toku' };
const jinURL = (id) => id === 'honnoji' ? null : new URL(`../assets/kaiwa/${JIN[id] || 'oda'}.webp`, import.meta.url).href;   // 本能寺の前後は寺の内なので陣にしない
const enc = (t) => `url("data:image/svg+xml,${encodeURIComponent(t)}")`;
const SHIPPO = enc('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" fill="none" stroke="var(--iro-kin-4,#8d7f5e)" stroke-width="1.6"><circle cx="32" cy="32" r="32"/><circle cx="0" cy="0" r="32"/><circle cx="64" cy="0" r="32"/><circle cx="0" cy="64" r="32"/><circle cx="64" cy="64" r="32"/></svg>');
const petal = (x, y, k, a) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(${a})">${[0, 72, 144, 216, 288].map((d) => `<path transform="rotate(${d})" d="M0 0C-13-9-12-25-4-29L0-24L4-29C12-25 13-9 0 0Z"/>`).join('')}<circle r="3.4" fill="var(--iro-kin-4,#8f8052)"/></g>`;
const HANA = enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200"><path d="M0 196C40 150 70 120 150 150M20 176C30 120 50 80 70 40M60 128C96 104 120 98 150 96" fill="none" stroke="var(--iro-washi-5,#9b8d66)" stroke-width="3"/><g fill="var(--iro-washi-2,#cdbf94)" stroke="var(--iro-washi-4,#a89a70)" stroke-width="1">${petal(66, 44, 1.05, 8)}${petal(34, 98, 1.25, 30)}${petal(104, 96, 1, 50)}${petal(154, 100, .8, 12)}${petal(70, 150, 1.35, 20)}${petal(138, 152, 1.1, 44)}${petal(18, 160, 1.1, 60)}</g></svg>`);
const CSS2 = `<style>
.tk.k18 .bg{filter:blur(1.6px) brightness(.96);inset:-4px;background-position:center top}.tk.k18 .vg{background:linear-gradient(#0002,#0000 30%)}
.tk.k18{--bh:clamp(118px,29vh,300px)}
.tk.k18 .who{right:auto;left:clamp(40px,14%,300px);height:auto;top:4%;bottom:calc(var(--bh) - 14%)}
.tk.k18.k1916 .who img,.tk.k18.k1916 .who.w canvas{top:0}
.tk.k18 .who canvas,.tk.k18 .who img{filter:drop-shadow(0 6px 14px #0007) brightness(1.06) contrast(1.02)}
.tk.k18 .box{left:0;right:0;bottom:0;height:var(--bh);min-height:0;padding:0;border:0;border-radius:0;background:linear-gradient(rgba(var(--iro-washi-c,233,230,214),0.961),var(--iro-washi-0,#f3f1e4) 45%,var(--iro-washi,#efecdb));border-top:2px solid var(--iro-kin,#b9a978);color:var(--iro-sumi-2,#1d1a16);box-shadow:0 -8px 26px #0005}
.tk.k18 .box::before{content:'';position:absolute;inset:0;background:${SHIPPO} center top/clamp(44px,8vh,72px);opacity:.3;-webkit-mask:linear-gradient(#000,transparent 72%);mask:linear-gradient(#000,transparent 72%)}
.tk.k18 .hn{position:absolute;bottom:0;width:min(26vh,20vw);aspect-ratio:240/200;background:${HANA} center bottom/contain no-repeat;opacity:.75;pointer-events:none}.tk.k18 .hn.l{left:0}.tk.k18 .hn.r{right:0;transform:scaleX(-1)}
.tk.k18 .nm{left:clamp(56px,19%,400px);top:0;transform:translateY(-54%);min-width:clamp(150px,17vw,280px);box-sizing:border-box;text-align:center;background:linear-gradient(var(--iro-kin-5,#4d4333),var(--iro-sumi-3,#372f23));color:var(--iro-kin-1,#f6dfa0);border:1px solid var(--iro-kin,#c9ad6b);border-radius:12px;padding:6px 26px;font-size:max(17px,calc(clamp(17px,2.9vh,27px) * var(--text-scale,1)));box-shadow:0 3px 10px #0006;white-space:nowrap}
.tk.k18 .tx{position:absolute;left:clamp(56px,19%,400px);right:calc(232px + env(safe-area-inset-right,0px));top:clamp(26px,5.2vh,50px);margin:0;padding:0;min-height:0;font-size:max(17px,calc(clamp(17px,3.1vh,30px) * var(--text-scale,1)));line-height:1.62;color:var(--iro-sumi-2,#1d1a16);text-shadow:none}
.tk.k18 .nx{border:0;background:none;color:transparent;font-size:0;right:calc(172px + env(safe-area-inset-right,0px));bottom:14px}.tk.k18 .nx.nx{right:calc(172px + env(safe-area-inset-right,0px))}
.tk.k18 .nx::before,.tk.k18 .nx::after{content:'';position:absolute;left:12px;width:18px;height:18px;border:solid var(--iro-kin-4,#b0872c);border-width:0 6px 6px 0;transform:rotate(45deg) skew(-8deg,-8deg)}.tk.k18 .nx::before{top:2px}.tk.k18 .nx::after{top:16px}
.tk.k18 .nx{animation:k18nx 1.3s ease-in-out infinite}@keyframes k18nx{50%{transform:translateY(5px)}}
.tk.k18 .who.say canvas,.tk.k18 .who.say img{animation:k18say .5s ease-in-out}@keyframes k18say{40%{transform:translateY(-1.1%) rotate(.35deg)}}
${/[?&]k1916p=0(&|$)/.test(globalThis.location?.search || '') ? '' : '@media (min-width:1100px) and (min-height:600px){.tk.k18 .tx{font-size:max(26px,calc(clamp(17px,3.1vh,30px) * var(--text-scale,1)))}.tk.k18 .bk.bk{font-size:max(18px,calc(18px * var(--text-scale,1)));min-width:96px}}'}
@media (orientation:portrait){.tk.k18{--bh:30vh}.tk.k18 .who{left:2%;top:18%}.tk.k18 .nm{left:20px}.tk.k18 .tx{left:22px;right:22px}.tk.k18 .hn{width:26vw}.tk.k18 .bg{background-position:62% top}}
@media (prefers-reduced-motion:reduce){.tk.k18 .nx,.tk.k18 .who.say canvas,.tk.k18 .who.say img{animation:none}}
</style>`;
const TALK1228 = typeof location === 'undefined' || !/[?&]k1228talk=0(&|$)/.test(location.search);
const KUMI1228 = typeof location === 'undefined' || !/[?&]k1228kumi=0(&|$)/.test(location.search);
const quiet = () => typeof window === 'undefined' || window.__autoplay || window.__norender === true || /[?&](autoplay|norender|bot)/.test(location.search);
// 上半身の 3D：ゲームの甲冑の人物（preview.js・units_data の GENERALS）を胸から上に寄せて撮る。描けない時は上半身を出さない（描き絵は出さない）
const PLAIN = { armor: 0x2a2622, lace: 0x4a3a2a, hat: 'kabuto', sode: true, pole: false, flag: null, weapon: null, skin: 0xb88e6a, saya: true, menpo: 0, horo: 0, haori: 0, noHaori: true, tier: 3, mon: 'oda' };
const KUMI = { ...PLAIN, armor: 0x23201c, lace: 0x3a3026, hat: 'jingasa', sode: false, tier: 1 };
function frame(pv) {
  pv.spin = 0;
  let h = pv.hu && pv.hu.human ? 1.42 : 1.6;
  // youken I1（kaito 12/03「寄ると具足が崩れて見える・兜が顔にめり込む」）：当世具足の体（K705）は首が前へ出て頭が 1.4m ほど。
  //   決め打ちの高さから見下ろすと兜の鉢と吹返しだけが写った。頭の骨の高さに目を合わせ、少し引いて胸から上を入れる
  const hb = pv.hu && pv.hu.human && pv.hu.human.bones && pv.hu.human.bones.Head;
  let d = 2.25, x = 0, z = 0;
  if (hb && (pv.hu.human.k705 || (K1561 || K1910) && pv.hu.human.k697)) { pv.scene.updateMatrixWorld(true); const e = hb.matrixWorld.elements, y = e[13]; if (y > 1 && y < 1.8) { h = y - 0.02; d = 2.9; x = e[12]; z = e[14]; } }
  pv.camera.fov = 26; pv.camera.aspect = 230 / 330;
  // K1565：母衣と高い前立が立ち絵の枠の縁で真っ直ぐ切れていた。人の大きさと場所は同じまま、描く枠だけを画面の上と右の端まで・左へ広げる
  const cv = pv.canvas, box = cv.parentElement;
  const wide = K1565 || !!box && box.classList.contains('w');   // K1711：秀吉の馬藺の後立も同じ描く枠で切れないように
  if (wide && box && box.clientWidth && cv.clientWidth) pv.camera.setViewOffset(box.clientWidth, box.clientHeight, cv.offsetLeft, cv.offsetTop, cv.clientWidth, cv.clientHeight);
  pv.camera.updateProjectionMatrix();
  // K1565：背の旗の布は枠の上に出て見えず、黒い竿だけが兜の後ろに立って見えた。会話の間は背の旗を出さない
  if (wide && pv.hu && pv.hu.flag) pv.hu.flag.visible = false;
  if (!K1565 && wide) for (const l of pv.scene.children) if (l.isDirectionalLight && l.castShadow) l.shadow.normalBias = 0.05;   // K1711：顔の寄りで、鼻筋と頬に影の縞（木目のような筋）が出ないように。描く枠はこの会話だけの物
  pv.camera.position.set(x, h - 0.02, z + d); pv.camera.lookAt(x, h - 0.24, z);
  // 12/22 K1329（遊んだ人の doc・越前一向「物語の説明で出てくる人が怖く見える」）：撮影の部屋の光は左上の高い所からだけで、兜の眉庇の影が顔を覆い、
  //   暗い顔に目の照りだけが光って見えた（滝川一益）。会話の上半身だけ、カメラの少し下・前から顔へ柔らかい温かい光を足す（具足の形と色はそのまま）。?k1329=0 で前
  if (K1329 && !pv._k1329) {
    const L = pv._k1329 = new THREE.DirectionalLight(0xffcfa0, 0.6);
    pv.scene.add(L); pv.scene.add(L.target);
  }
  if (pv._k1329) { pv._k1329.position.set(x + 0.3, h - 0.05, z + d); pv._k1329.target.position.set(x, h - 0.1, z); }
}
// K1916（12/31）：兜の前立・脇立と背の母衣が、撮った絵の上と右の縁で切れていた（21 人のうち 7 人）。見えている形の上と右の端を測り、
//   はみ出す人だけ描く枠の中で下と左へ寄せる（大きさは変えない）。?k1916=0 で前
async function fit(pv) {
  const v = pv.camera.view;
  if (!v?.enabled || /[?&]k1916=0(&|$)/.test(location.search)) return;
  const p = new (await import('three')).Vector3();
  pv.scene.updateMatrixWorld(true); pv.camera.updateMatrixWorld(true);
  let top = -1, right = -1;
  pv.scene.traverseVisible((o) => {
    if (!o.isMesh || !o.castShadow || o.isInstancedMesh) return;
    const n = o.geometry.attributes.position?.count || 0;
    for (let i = 0; i < n; i++) { o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld).project(pv.camera); if (p.z < 1) { if (p.y > top) top = p.y; if (p.x > right) right = p.x; } }
  });
  const dy = Math.min(0.25, Math.max(0, top - 0.96) / 2) * v.height, dx = Math.min(0.25, Math.max(0, right - 0.96) / 2) * v.width;
  if (dx || dy) pv.camera.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX + dx, v.offsetY - dy, v.width, v.height);
}
// 12/26 K1561：名のある武将の表（GENERALS）に無い話し手（組頭 源八・使者）は、兵の種類（u.type）を渡していなかったので新しい体（K697・K705）に入らず、
//   古い部品の人形に具足のスキャンの切れ端を重ねた姿（穴・裂け・目の照り）で立っていた。戦の中の源八（b_inou.js の samurai）と同じ種類を渡し、戦と同じ当世具足の体で立たせる。
//   頭の骨の高さに合わせる撮り方も同じ体に。?try=1 の裏・?k1561=0 で前
const K1561 = !(globalThis.__k71off ? globalThis.__k71off('k1561') : true);
const K1565 = typeof location !== 'undefined' && /[?&]k1565=1(&|$)/.test(location.search) || !(globalThis.__k71off ? globalThis.__k71off('k1565') : true);   /* 1/02：この直しだけを ?k1565=1 で見られるように（既定は切のまま・?try=1 でも入） */   // 12/26：立ち絵の枠の切れ・黒い竿（frame）。口髭は k718_face.js。?k1565=0 で前
// K1711（あいみ 12/27）：秀吉（tools/k1711_hideyoshi.py の形）の時は、上の K1565 の広い描く枠を使う（後立の先が真っ直ぐ切れない・背の黒い竿を出さない）。?k1711=0 で前
const K1711 = typeof location === 'undefined' || !/[?&]k1711=0(&|$)/.test(location.search);
const wideOf = (who) => K1565 || K1711 && /^(羽柴|豊臣)秀吉$/.test(who) || !!kaoOf(who);   // K1713：頭を替える武将も、具足の着替えを待ってから見せる
const K1329 = typeof location === 'undefined' || !/[?&]k1329=0\b/.test(location.search);
// 1/02 kaito2 フル乙（やることリスト「会話の立ち絵 ranmaru.webp の具足が切れ端だらけ」・docs/specs/k0102_ranmaru_tachie.md）：森蘭丸は戦（本能寺）では小袖・肩衣・袴・若衆の髷の形（K697R・Blender）なのに、
//   会話だけ名のある武将の共通の具足（スキャンの切れ端が肩と兜の周りに浮く）で立っていた。会話も戦と同じ形・同じ装束の決め（b_honnoji.js の蘭丸の look）で立たせる。?k0102rt=0 で前
const K0102RT = typeof location === 'undefined' || !/[?&]k0102rt=0(&|$)/.test(location.search);
const RAN_LOOK = { kosode: 1, honnoCloth: true, kosodeCol: 0x5a3a2e, obi: 0x6a2a24, flag: null, horse: false, weapon: null, pole: false, hat: 'none' };
async function put3d(pv, who, G, id) {
  const { GENERALS, buildModel, poseArms } = await import('./units.js');
  let yoso = null;
  if (K1926 && !G && id) {
    const [{ SCENARIOS }, { uniformArmor }] = await Promise.all([import('./state.js'), import('./armor_uniform.js')]);
    const by = Object.values(SCENARIOS).flatMap((s) => s.battles || []).find((b) => b.id === id)?.year, y = +(/\d{4}/.exec(String(by || ''))?.[0] || 0);
    const kage = TAIKO.test(who) && !K1926TK;
    globalThis.__battleYear = kage ? undefined : y || undefined;   // playTalk の終わりで元へ
    globalThis.__kaiwa = 1;   // 会話だけに着せる顔（busho3d.js KAO_KAIWA＝信長・柴田・光秀・丹羽）は、戦の年を渡しても着せる
    if (!kage) yoso = { u: { name: who, type: 'busho', group: { faction: { toyo: 'toyotomi', toku: 'tokugawa' }[JIN[id]] || 'oda' } }, uni: uniformArmor };
  }
  if (G) pv.showBest(G, () => { pv.holder.rotation.y = -0.35; });   // 12/15 本人は位の本物の体で
  else if (K0102RT && who === '森蘭丸') {
    pv.holder.clear(); pv.horse = null;
    try { await (await import('./k697_body.js')).loadK697R(); } catch (e) { /* 読めなければ下の体のまま立つ */ }
    const u = { type: 'samurai', id: 7, team: 0, name: who }, m = buildModel(u, RAN_LOOK);
    u.hand.rotation.x = -0.5; poseArms(u);
    pv.holder.add(m); pv.humanize(u, m);
    pv.holder.rotation.y = 0; u.heading = 0.22; m.rotation.y = 0.22;
  }
  else if (GENERALS[who]) pv.setGeneral(who, 0.22, yoso);   // youken I1：顔が横を向いて兜の吹返しと面頬だけが写らないよう、正面寄りに
  else {
    pv.holder.clear(); pv.horse = null;
    // 12/28 あいみ「Google から組頭の画像を参考にして取り入れて」：手本＝足軽頭の黒漆の陣笠と桶側胴（docs/CREDITS.md K1790）。袖・錣兜の侍でなく、陣笠と桶側胴の足軽具足の体（K697）で立たせる。?k1228kumi=0 で前
    const kumi = KUMI1228 && /組頭/.test(who), u = kumi ? { type: 'ashigaru', id: 7, team: 0 } : K1561 ? { type: 'samurai', id: 7 } : {}, m = buildModel(u, /組頭/.test(who) ? kumi ? { ...KUMI, tier: 0, armor: 0x17151a, lace: 0x232c44 } : KUMI : PLAIN);
    u.hand.rotation.x = -0.5; poseArms(u);
    pv.holder.add(m); pv.humanize(u, m);
    if (pv.hu && K1561 && pv.hu.human.k697) { pv.holder.rotation.y = 0; u.heading = 0.22; m.rotation.y = 0.22; }   // 名のある武将（setGeneral）と同じ正面寄り
    else if (pv.hu) { pv.holder.rotation.y = 0; m.rotation.y = 0.55; }   // 12/31：読む間に撮影の台が回った分を戻す（起動して最初の会話だけ、源八が真横を向いていた）
    else pv.holder.rotation.y = -0.45;
  }
  // K1911（12/31）：名のある武将だけ、見本の部屋が露出を下げて照り返しを切り、暗い分を顔の足し明かりで埋めて陰影が平たかった
  //   （顔の明暗の差 0.47、源八は 1.26）。会話の絵は源八と同じ光にして足し明かりを切る。?k1911kage=0 で前
  pv.kaoKf = null;
  if (!G && pv.hu?.human?.k705 && !/[?&]k1911kage=0(&|$)/.test(location.search)) {
    pv.scene.environment = pv.envRT ? pv.envRT.texture : null;
    pv.kaoKf = (await import('./busho3d.js')).B3_KAO_FILL;
  }
  frame(pv);
  if (K1561 || !G && wideOf(who)) await ownReady(pv, !G && wideOf(who) ? 12000 : 3000);   // K1711：秀吉は形が読めるまで待つ（読みが遅いと共通の破れた具足が先に映った）
  if (!G) await kaoWear(pv, who);   // K1713：武将ごとの顔
  if (!G) await fit(pv);
}
// K1561：武将ごとの具足（busho3d.js B3.own）は着せた後に裏で読まれ、それまでの数秒は共通の仮の具足（黒いまだら）が寄りで映った。
//   着替え（k705_bushou.js の onBeforeRender）が済んでから上半身を見せる。読めない時も三秒で見せる
async function ownReady(pv, ms = 3000) {
  const a = pv.hu && pv.hu.human && pv.hu.human.parts.k705b3, key = a && a.userData.b3own;
  if (!key) return;
  const { B3, b3OwnWait } = await import('./busho3d.js'), t0 = performance.now();
  await b3OwnWait([key], ms);
  const own = B3.own.get(key);
  while (own && own.lod && a.material !== own.mat && pv.alive && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 40));
}
const seen = (k) => { try { return localStorage.getItem('tk_' + k) === '1'; } catch { return false; } };
const mark = (k) => { try { localStorage.setItem('tk_' + k, '1'); } catch { /* 保存できなくても進む */ } };

// when：'b'（戦の前）か 'a'（戦の後）。終わったら done()。会話が無い戦は、すぐ done()
// o.G と o.rank：戦の後に取り立てられた時。話す人が新しい位を告げ、最後にホームの札と同じ主人公の姿（新しい具足）と位を見せる
export function playTalk(id, when, done, o = {}) {
  // 稲生の相手は戦場の赤い▼と任務一行で示し、開戦前の会話で足止めしない。
  if (id === 'inou' && when === 'b') return done();
  const t = TALKS[id];
  if (!t || typeof document === 'undefined' || quiet()) return done();
  const who = o.who || (when === 'b' ? t[0] : t[2]);   // o.who：絵を撮る道具（kaiwa_tachie.mjs）が一人を名指しする
  let lines = o.who ? ['……'] : when === 'b' ? t[1] : t[3];
  if (!lines.length && !o.rank) return done();
  const key = id + '_' + when;
  if (seen(key) && !o.full) lines = lines.slice(0, 1);
  // 行が [話し手, 台詞] の時は、その行だけ話し手を替える（'$me'＝主人公の名）
  const steps = lines.map((x) => Array.isArray(x) ? { who: x[0] === '$me' ? (o.me || '') : x[0], x: x[1] } : { who, x });
  if (o.rank && o.G) {
    if (!lines.some((x) => /今日から/.test(x))) steps.push({ who, x: `今日からお主は${o.rank}じゃ。` });
    steps.push({ who: o.G.name || '', x: 'ははっ。', me: true });
  }
  const el = document.createElement('div');
  const jin = KAIWA ? jinURL(id) : null;
  el.className = (KAIWA ? 'tk k18' : 'tk') + (/[?&]k1916=0(&|$)/.test(location.search) ? '' : ' k1916');   // K1916：前立の先が画面の上で切れない el.setAttribute('role', 'dialog'); el.tabIndex = -1;
  // 11/8 critic60 三方ヶ原（常識）：戦の絵が敵の大軍の真ん中の時は、会話の背に使わない（味方の陣で話すはず）。暗い幕の地にする
  // 越前は前後とも暗い幕の地。差し替えの絵でも影絵の人馬を戻さない。
  // 大河内は所属不明の黒丸の旗が写る古い写真を、前後の会話とも出さない。
  // 12/28 あいみ「背景が暗い」：三戦だけ絵を外して真っ暗な幕にしていた。森部はその戦の雨の川の絵、越前と大河内はその戦の城の絵（assets/shiro）を敷く。?k1228talk=0 で前
  const noBg = !TALK1228 && TALK_NO_BG.has(id) && (id === 'echizen' || id === 'okawachi' || !o.thumb);
  const castle = TALK1228 && (id === 'echizen' || id === 'okawachi') ? new URL(`../assets/shiro/${id}.webp`, import.meta.url).href : null;
  el.innerHTML = `${CSS}${KAIWA ? CSS2 : ''}<div class="bg" style="${jin ? `background-image:url('${jin}')` : noBg ? 'background:linear-gradient(var(--iro-sumi-3,#2a2219),var(--iro-sumi,#14100c))' : `background-image:url('${castle || thumbURL(o.thumb || id)}')${id === 'mikatagahara' ? ';filter:brightness(.5) saturate(.8)' : ''}`}"></div><div class="vg${TALK1228 ? ' lt' : ''}"></div>
    <div class="who${wideOf(who) ? ' w' : ''}"><canvas aria-hidden="true"></canvas></div><div class="rk" hidden>${o.from ? `${esc(o.from)} → ` : ''}${esc(o.rank || '')}</div>
    <div class="box">${KAIWA ? '<i class="hn l"></i><i class="hn r"></i>' : ''}<div class="nm">${esc(who)}</div><p class="tx" aria-live="polite"></p><button type="button" class="nx" aria-label="▼">▼</button></div>
    <button type="button" class="sk">飛ばす</button>${o.back ? '<button type="button" class="bk">戻る</button>' : ''}`;
  document.body.appendChild(el);
  dressSkip(el.querySelector('.sk'));
  const tx = el.querySelector('.tx'), pic = el.querySelector('.who'), nm = el.querySelector('.nm'), cv = el.querySelector('canvas'), rk = el.querySelector('.rk');
  let i = 0, over = false, pv = null, meOn = false, cur = K1926 && steps[0]?.who || who;
  const year0 = globalThis.__battleYear;
  const still = o.flat ? null : tachieURL(cur), promo = !!(o.rank && o.G);
  let img = null;
  if (still) {   // K1910：撮っておいた姿を台詞と同時に。読めない時だけ立体へ
    img = document.createElement('img'); img.alt = ''; img.src = still; pic.appendChild(img); pic.classList.add('im', 'on');
    img.onerror = () => { img.remove(); img = null; pic.classList.remove('im'); if (!promo) load3d(); };
    if (YOMI2) atoYomi([...new Set(steps.map((st) => tachieURL(st.who)).filter(Boolean))], () => over);
  } else requestAnimationFrame(() => pic.classList.add('on'));
  // 絵は一枚の描き場を使い回す。閉じたら捨てる（戦の描画と重ねない）
  // o.flat：戦の途中で開く時は、二つ目の描き場（WebGL）を作らず、上半身を出さない（携帯の記憶を増やさない）
  const load3d = () => (o.flat ? Promise.reject(new Error('flat')) : import('./preview.js')).then(async ({ Preview }) => {
    if (over || !cv.isConnected) return;
    pv = new Preview(cv);
    if (!pv.renderer) { pv = null; return; }
    // 初回の会話でも、戦場と同じ人と甲冑を読み終えてから顔を出す。
    await pv.loadGeneral();
    if (over || !cv.isConnected) return;
    if (!img && !meOn) await put3d(pv, cur, null, id);
    if (over) return;
    if (meOn || img) await put3d(pv, '', o.G);
    pic.classList.add('d3');
  }).catch(() => { pv = null; });
  if (!img || promo) load3d();   // 絵のある会話は立体の描き場を作らない（位が上がった時だけ、本人の姿を裏で支度）
  // K745 12/05 kaito「会話の途中でももとの画面に戻れるように」：o.back があれば左上の［戻る］で会話を閉じ、戦に出ず前の画面へ（読んだ印は付けない）
  const quit = () => { if (over) return; over = true; globalThis.__battleYear = year0; globalThis.__kaiwa = 0; clearTimeout(autoT); document.removeEventListener('keydown', onKey, true); el.remove(); if (pv) { try { pv.dispose(); } catch { /* 捨てられなくてもよい */ } pv = null; } o.back(); };
  // K1230（kaito 12/20「ホームから3回以内で戦へ」）：戦の前の会話は押さなくても一行ずつ読む間をおいて進み、終われば戦へ（［飛ばす］と送りは今まで通り。
  //   自分で送り始めた人は、その後は自分の速さで）。戦の後・昇進・戦の途中の会話は変えない。?k1230=0 で前
  const autoRun = when === 'b' && !o.flat && !o.rank && !(globalThis.__k71off ? globalThis.__k71off('k1230') : /[?&]k1230=0/.test(location.search));
  let autoT = 0, manual = false;
  const end = () => { if (over) return; over = true; globalThis.__battleYear = year0; globalThis.__kaiwa = 0; clearTimeout(autoT); mark(key); document.removeEventListener('keydown', onKey, true); el.remove(); if (pv) { try { pv.dispose(); } catch { /* 捨てられなくてもよい */ } pv = null; } done(); };
  // 11/21 クラウド11（織田編の章の通し）：呼ぶ側が会話を閉じられるように（o.ctl.end）。本能寺の使者の会話は三十秒で戦を進める時に札も閉じる
  if (o.ctl) o.ctl.end = end;
  const show = () => {
    const st = steps[i];
    nm.textContent = st.who; nm.hidden = !st.who;
    tx.textContent = KAIWA ? st.x : '「' + st.x + '」';
    if (KAIWA) { pic.classList.remove('say'); void pic.offsetWidth; pic.classList.add('say'); }   // 一言ごとに小さく身を動かす
    if (K1926 && !o.flat && !st.me && st.who && st.who !== cur) {   // K1926：話し手が替わったら、姿もその人へ（前の人の姿のまま名札だけ替えない）
      cur = st.who; const w = cur, u = tachieURL(w);
      if (img && u) { const m = document.createElement('img'); m.alt = ''; m.src = u; m.onerror = () => { if (cur === w) pic.classList.remove('on'); }; m.decode().then(() => { if (over || cur !== w || !img) return; img.replaceWith(m); img = m; pic.classList.add('im', 'on'); }, () => {}); }
      else if (pv && !img && w !== NASHI) { pic.classList.remove('d3'); put3d(pv, w, null, id).then(() => { if (!over && cur === w) pic.classList.add('on', 'd3'); }).catch(() => {}); }
      else pic.classList.remove('on');   // 絵の無い人は名札だけ（別の人の姿を残さない）
    }
    if (st.me && !meOn) {
      meOn = true; rk.hidden = false;
      if (img) { img.remove(); img = null; pic.classList.remove('im'); }
      if (K1910) { pic.classList.add('w'); if (pv && pic.classList.contains('d3')) requestAnimationFrame(() => { if (pv) { pv.renderer?.setSize(cv.clientWidth, cv.clientHeight, false); frame(pv); } }); }   // 本人の頭と竿が枠の上で切れない広い枠で
      pic.classList.remove('on'); requestAnimationFrame(() => pic.classList.add('on'));
      if (pv && pic.classList.contains('d3')) put3d(pv, '', o.G).catch(() => {});
    }
    if (autoRun && !manual) { clearTimeout(autoT); autoT = setTimeout(() => { if (el.isConnected) next(false); }, 1800 + st.x.length * 110); }
  };
  const next = (byHand = true) => { if (over) return; if (byHand) { manual = true; clearTimeout(autoT); } if (++i >= steps.length) end(); else show(); };
  function onKey(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      // 既存の二つの操作は標準の押し方に任せ、会話が二行進むのを防ぐ。
      if (e.target === el.querySelector('.nx') || e.target === el.querySelector('.sk') || e.target === el.querySelector('.bk')) return;
      e.preventDefault(); e.stopPropagation(); if (!e.repeat) next();
    }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); }
  }
  document.addEventListener('keydown', onKey, true);
  el.onclick = () => next();
  el.querySelector('.nx').onclick = (e) => { e.stopPropagation(); next(); };
  el.querySelector('.sk').onclick = (e) => { e.stopPropagation(); end(); };
  if (o.back) el.querySelector('.bk').onclick = (e) => { e.stopPropagation(); quit(); };
  show();
}
