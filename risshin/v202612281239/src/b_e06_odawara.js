// 伊達家編「小田原の陣（参陣と白装束）」（天正十八年〔1590〕五月・相模国 小田原）。軽い型（light_battle.js）を戦なしの「場面」に使う。紙は docs/house_date.md ①②④・docs/fujin/e06_odawara.md
//   史実：政宗は秀吉の小田原参陣の催促に遅れ、白装束（死に装束）で参陣して許された逸話（『伊達治家記録』B・『貞山公治家記録』B。白装束は逸話）。字は出さない
//   馬印は進めず（勢いは使わない）、静かに歩いて秀吉の前へ。豊臣編 t12_odawara の城下・陣の絵（豊臣の旗・北条の幟）を使い回す考え。敵はいない・斬り合いは無い
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { k1444s } from './k1444s.js';
import { lightBattle, uS, uA, busho } from './light_battle.js';
import { odawaraField, ODAWARA_WORLD, ODAWARA_AT, ODAWARA_ARMY, ODAWARA_DEPTH, odawaraSide, t12_odawara } from './b_t12_odawara.js';   // K651：豊臣編の小田原の戦場をそのまま使う（素材は写さない）
import { BATTLE_ASSETS } from './asset_manifest.js';
import { allyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';
import { inFrameSpot } from './spawn_sight.js';   // 12/26 クラウドし：諸家の陣を下げるのは画面に映っていない時だけ
// 11/25 K651（kaito「立場を入れ替えるだけでできる戦は全部の家でそうする」）：前の別の戦場（手書きの丘と道）をやめ、
//   豊臣編 t12 の小田原（総構えの土塁と堀・城下・早川・石垣山の林・囲みの陣の帯・海）を odawaraField で建てる。
//   政宗は箱根の底倉に留め置かれた後、石垣山の秀吉の陣へ召された（『伊達治家記録』）＝西の囲みの陣から早川を渡り、石垣山へ登る。
//   石垣山の城はまだ林の中（城が姿を見せるのは六月二十六日）。行き先は小田原の物差し（ODAWARA_AT）で置く

const SHIRO = { flag: 'date', armor: 0xe6e2d6 };      // 白装束（死に装束）
const TOYO = { flag: 'toyotomi', armor: 0x2a2620 };
const AT = ODAWARA_AT;
const SPAWN = AT.fw(-205, -36);   // 12/09 クラウドか K834：西の野は広げた戦場の写し（AT.fw）で置く                       // 西の箱根の山あい（K652②：底倉へ下る山道の上から始める）
const SHUKU = AT.fw(-150, -40);                       // 底倉の湯の宿所（留め置かれた所）
const MON = AT.fw(-82, -12);                          // 総構えの西の囲みの陣（豊臣の陣幕）の入口
const TEA = { x: AT.ishi.x - 16, z: AT.ishi.z - 48 };    // 早川を渡った石垣山の登り口
const HIDE = { x: AT.ishi.x, z: AT.ishi.z - 12 };        // 石垣山の秀吉の陣
const SOKO = AT.fw(-128, -30);                         // 底倉の宿所の前（詰問の使いが待つ・K652②）
const RIKYU = AT.fw(-96, 30);                          // 陣の茶屋（千利休・K652②）
const MIOROSHI = { x: AT.ishi.x + 18, z: AT.ishi.z - 22 }; // 石垣山の端（小田原城を見下ろす・K652②）
const JINRETSU = { x: AT.ishi.x + 30, z: AT.ishi.z - 6 };   // 石垣山の東の肩（囲みの陣の帯を見渡す・K652②）
const SEZE = AT.fw(-112, 12);                          // 早川の瀬の岸（身を清める・K652②）
const KAERI = { x: TEA.x - 6, z: TEA.z - 8 };             // 石垣山の登り口で待つ家臣（K652②）
const CHASEKI = { x: AT.ishi.x - 6, z: AT.ishi.z - 22 };   // 12/08 K823：翌日の茶の席（石垣山の秀吉の陣の内・登り道の脇）
// 12/23 クラウドし（K718③ 小田原は白装束）：政宗が黒い具足（K705 の武将の体）のまま馬で歩いていた→本能寺の信長と同じ白の小袖の姿（kosode・今ある着物の体）で徒歩に。?e06shiro=0 で前
const E06SHIRO = !(typeof location !== 'undefined' && /[?&]e06shiro=0\b/.test(location.search));
// 12/23 23 UTC クラウドし（別の回）：袴が茶色（白の小袖の人は袴を四色の暗い色にする決め）のままだった→袴も白に（hakCol・units.js／humans_runtime.js zaTint）。?e06hak=0 で前
const E06HAK = E06SHIRO && !(typeof location !== 'undefined' && /[?&]e06hak=0\b/.test(location.search));
const E06OLD = typeof location !== 'undefined' && /[?&]e06k780=1\b/.test(location.search);
// 場面の段で味方の組を歩かせる（0＝政宗 1＝景綱の供 2＝秀吉の陣）。fixed を外し、行き先に着いたらそこに留まる
const walkTo = (rt, i, p) => { const g = rt.flags.allies?.[i]; if (!g || !g.count) return; g.fixed = false; g.noAI = false; g.stay = false; g.anchor = { x: p.x, z: p.z }; g.order = 'move'; g.dest = { x: p.x, z: p.z }; };

export const e06_odawara = lightBattle({
  calm: true,   // K711③：敵のいない場面（大きな地図に敵の駒が無くてよい・関所の「敵の駒0」から外す）
  id: 'e06_odawara',
  date: k1444s() ? '天正十八年（1590）六月　夏・薄曇り　相模国 小田原' : '天正十八年（1590）五月　晩春・薄曇り　相模国 小田原',
  intro: '政宗は秀吉の呼び出しに遅れた。小田原の陣へ、白装束で参る。戦ではない。静かに歩いて、秀吉の前へ。',
  history: k1444s() ? '天正十八年（1590）六月、秀吉の小田原攻めに、政宗は遅れて参陣した。白装束で現れ、許されたと伝わる（逸話）。若い政宗が、一代の賭けに出た日である。' : '天正十八年（1590）五月、秀吉の小田原攻めに、政宗は遅れて参陣した。白装束で現れ、許されたと伝わる（逸話）。若い政宗が、一代の賭けに出た日である。',
  sides: { a: { name: '伊達政宗の一行', mon: 'date', faction: 'date' }, b: { name: '豊臣秀吉の陣', mon: 'toyotomi', faction: 'toyotomi' } },
  force: { a: 30, b: 100 },
  allyLook: SHIRO, foeLook: TOYO,
  playerTaken: 0.6,
  friendsSend: 0,
  minutes: 15,   // 12/08 K823 クラウド：十分の時限で、着いて歩く act bot が最後の段の前に失敗した（設計は十五分）
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.atan2(MON.x - SPAWN.x, MON.z - SPAWN.z) },   // 囲みの陣を向く
  world: { seed: 1590 },   // 下で豊臣編の小田原の world に置き換える（K651）
  allies: [
    { name: '白装束の政宗', at: { x: SPAWN.x + 6, z: SPAWN.z - 6 }, fixed: true, list: [busho('伊達政宗', E06SHIRO ? { kosode: 1, honnoCloth: true, kosodeCol: 0xebe5d6, ...(E06HAK ? { hakCol: 0xe4dfd3 } : {}), obi: 0xf2eee4, flag: null, horse: false, hat: 'none', keep: true } : {}), uS(2)] },
    { name: '片倉景綱の供', at: { x: SPAWN.x - 6, z: SPAWN.z + 8 }, list: [busho('片倉景綱'), uS(1), uA(6)] },
    { name: '豊臣の陣', at: { x: HIDE.x - 8, z: HIDE.z }, fixed: true, flag: 'toyotomi', list: [busho('豊臣秀吉'), uS(6), uA(16)] },
  ],
  steps: [
    // K652②（11/25 Sanae・二度目）：十分前後に。伊達は小田原で戦っていない（史実）ので斬り合いは足さず、拝謁までの物語を本人が歩いて見る。
    //   流れ（『伊達治家記録』B・『貞山公治家記録』B・杖と太刀は逸話）：五月九日 黒川を発ち、越後・信濃・甲斐を回って遅れて着く→箱根の底倉に留め置かれる
    //   →六月七日 前田利家・浅野長政らの詰問→千利休に茶を習いたいと願う→髷を水引で結い白装束→六月九日 石垣山で拝謁（秀吉が杖で首を叩き「もう少し遅ければ」）
    //   →秀吉が太刀を預けて背を向け、小田原を見せる→許されて家臣のもとへ戻る。字の札は足さず、台詞（声）と人の動き（秀吉が歩み寄る・連れて歩く）で見せる
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('白装束の参陣', '遅れて着いた政宗は、白装束で秀吉の前へ向かう')), dur: 18, heal: 0, say: [
      ['片倉景綱', '殿、白の装束にございます。……誰も斬り合いませぬ。ただ歩くのみ', 3.6],
      ['伊達政宗', '遅れた者の賭けじゃ。馬印は進めぬ。静かに参る', 3.4],
      ['伊達の供', '黒川を発って一月。越後から信濃、甲斐を回り、ようやく箱根を越えましたな', 3.6],
      ['片倉景綱', '底倉の湯の宿に留め置け、との達しにござる。殿下はまだ会わぬと', 3.6],
      ['伊達政宗', '会わぬのではない。わしを量っておるのよ', 3.2]] },
    { kind: 'move', at: SHUKU, label: '底倉の宿所', obj: '箱根の山道を下り、底倉の宿所に入る', r: 12, max: 120,
      say: [['伊達の供', '湯の匂いがしまする。あれが底倉の宿', 3.0]] },
    { kind: 'rest', dur: 44, heal: 0, say: [
      ['伊達政宗', '小十郎。黒川で、成実は戦えと言った。お主は行けと言った', 3.6],
      ['片倉景綱', '殿下の兵は、夏の蝿のようなもの。払っても払っても湧いて参ります', 3.6],
      ['片倉景綱', '奥州だけで戦えば、伊達の家が消えまする', 3.2],
      ['伊達政宗', 'だから来た。……来るのが遅れたのは、わしの迷いじゃ', 3.4],
      ['伊達の供', '殿、湯をお使いくだされ。明日は詰問の使いが来ると', 3.2],
      ['伊達政宗', '湯どころではない。が、入ろう。慌てた顔は見せられぬ', 3.4],
      ['片倉景綱', '国では、皆が殿の帰りを待っております', 3.2],
      ['伊達政宗', '首を持って帰れるかどうか。それだけじゃな', 3.2]] },
    { kind: 'move', at: SOKO, label: '詰問の使い', obj: '底倉の宿所を出て、詰問の使いの前へ進む', r: 10, max: 90,
      say: [['前田利家', '伊達殿。なぜ遅れて参られた。殿下はお怒りじゃ', 3.4], ['伊達政宗', '奥州の仕置きに手間取りました。言い訳は致しませぬ', 3.4], ['浅野長政', '……その答え、殿下に伝えよう', 3.2]] },
    { kind: 'rest', dur: 40, heal: 0, say: [
      ['前田利家', '会津の蘆名を攻め取ったは、惣無事の掟に背く。それも承知か', 3.6],
      ['伊達政宗', '蘆名が先に手を出したゆえ。されど、殿下の裁きには従いまする', 3.6],
      ['浅野長政', '北条とよしみを通じていたとの噂もある', 3.2],
      ['伊達政宗', '噂は噂。この身ひとつで参った事が答えにござる', 3.4],
      ['前田利家', '……腹を括った顔じゃな。悪いようにはせぬ。待たれよ', 3.4],
      ['浅野長政', '殿下は、言い訳をする者を嫌われる。そこは、よう心得ておられる', 3.6],
      ['伊達の供', '殿、背中が冷えまする。首が飛ぶかと', 3.0],
      ['片倉景綱', '黙れ。殿が平らかなうちは、我らも平らかでおれ', 3.4]] },
    { kind: 'move', at: RIKYU, label: '陣の茶屋', obj: '陣の茶屋へ寄り、千利休に茶の作法を習う', r: 10, max: 90,
      say: [['伊達政宗', '待つ間に、利休殿の茶を習いとうござる', 3.2], ['千利休', '死を前にして茶を習いたいと。面白いお方じゃ', 3.4], ['片倉景綱', '殿の度胸は、茶の席でも変わりませぬな', 3.2]] },
    { kind: 'rest', dur: 34, heal: 0, say: [
      ['千利休', '茶は、急がぬ事。湯の沸く音を聞きなされ', 3.4],
      ['伊達政宗', '……松の風のような音じゃ', 3.0],
      ['千利休', 'それでよい。明日の首の心配は、この一服の外に置きなされ', 3.6],
      ['伊達政宗', '奥州の田舎者にも、この茶は分かりまする', 3.2],
      ['千利休', '殿下も、茶を習いたいと言う者を嫌いはせぬ。……この事は、それとなくお伝えしておこう', 3.8],
      ['片倉景綱', '（殿……これで道が一つ開けた）', 3.0]] },
    { kind: 'move', at: SEZE, label: '早川の瀬', obj: '早川の瀬へ下り、身を清める', r: 10, max: 90,
      say: [['伊達政宗', '明日は殿下の前へ出る。水を浴びて、身を清める', 3.4], ['片倉景綱', '供の者、白の装束を出せ', 3.0]] },
    { kind: 'rest', dur: 39, heal: 0, say: [
      ['伊達の供', '殿、髷はいかように', 2.8],
      ['伊達政宗', '短く切って、水引で結え。死にに行く者の髪じゃ', 3.4],
      ['伊達の供', '……はっ', 2.0],
      ['片倉景綱', '白の小袖、白の袴。これで殿の覚悟は、口で言わずとも伝わりまする', 3.6],
      ['伊達政宗', '派手にやれ、小十郎。どうせ死ぬなら、目に残る死に方をする', 3.4],
      ['片倉景綱', '……殿らしい。ならば我らも、胸を張って後ろを歩きまする', 3.4],
      ['伊達の供', '白の装束、整いました', 2.6],
      ['伊達の供', '（殿は笑っておられる……）', 2.6]] },
    { kind: 'move', at: MON, label: '陣の入口', obj: '白装束のまま、陣の入口まで歩く', r: 12, max: 90,
      say: [['豊臣の番士', '刀と槍は預かる。ここから先は、丸腰で参られよ', 3.4], ['伊達政宗', '預けよ。今日は刀を抜きに来たのではない', 3], ['豊臣の足軽', '白の装束……あれが奥州の伊達か', 3.2], ['徳川の兵', '見よ、あの数の陣幕を。全国の大名が集うておる。奥州の伊達も、その一つよ', 3.6]] },
    { kind: 'move', at: TEA, label: '石垣山の道', obj: '石垣山の道を、静かに登る', r: 12, max: 90,
      say: [['豊臣の侍', '遅れて来て、死に装束とは。肝が据わっておる', 3.2]] },
    { kind: 'rest', dur: 50, heal: 0, say: [
      ['豊臣の侍', '伊達殿、ここで待たれよ。殿下はまだお呼びにならぬ', 3.4],
      ['伊達の供', '殿、もう半時も立ったまま。足が震えまする', 3.2],
      ['伊達政宗', '震えるなら、震えておれ。顔だけは上げよ', 3.2],
      ['片倉景綱', '待たせるのも裁きのうちじゃ。動くな', 3.2],
      ['豊臣の足軽', '見ろ、あの白い装束。首を差し出しに来たのよ', 3.2],
      ['伊達の供', '（殿の首が……もし、ここで）', 2.8],
      ['伊達政宗', '小十郎。もしわしが戻らねば、国の者に伝えよ。伊達は逃げなんだと', 3.6],
      ['片倉景綱', '縁起でもない。殿は戻られます。必ず', 3.2],
      ['伊達の供', '日が傾いて参りました……', 2.6],
      ['片倉景綱', '（殿下は、殿がどこまで耐えるかを見ておられる）', 3.4],
      ['豊臣の侍', '伊達殿、お召しじゃ。前へ', 3.0]] },
    { kind: 'move', at: HIDE, label: '秀吉の陣', obj: '秀吉の前まで歩いて、膝をつく', r: 10, max: 90,
      say: [['片倉景綱', '殿、秀吉公の前でございます', 3.2]] },
    { kind: 'rest', dur: 33, heal: 0, fn: (rt) => { const p = rt.player.u.pos; walkTo(rt, 2, { x: p.x + 2.5, z: p.z + 1.5 }); },
      say: [
        ['豊臣秀吉', '……伊達か。顔を上げい', 3.0],
        ['伊達政宗', '伊達政宗、遅ればせながら参上つかまつりました', 3.4],
        ['豊臣秀吉', 'その首。もう少し遅く来ておれば、ここが危なかったのう', 3.8],
        ['伊達政宗', '……覚悟の上にござる', 2.8],
        ['豊臣秀吉', 'わはは。白い装束で来るとは、芝居の分かる若者じゃ', 3.4],
      ['豊臣秀吉', 'まあよい。来たのじゃ。それで足りる', 3.0],
        ['片倉景綱', '（首が……つながった）', 2.6]] },
    { kind: 'move', at: MIOROSHI, label: '石垣山の端', obj: '秀吉に連れられ、石垣山の端から小田原の城を見下ろす', r: 10, max: 90,
      say: [['豊臣秀吉', '見よ、伊達。あれが北条の小田原じゃ。もう逃げ道は無い', 3.4], ['伊達政宗', '……これほどの囲みは、奥州では見た事がございませぬ', 3.4]] },
    { kind: 'rest', dur: 30, heal: 0, fn: (rt) => walkTo(rt, 2, { x: MIOROSHI.x + 3, z: MIOROSHI.z + 4 }),
      say: [
        ['豊臣秀吉', '伊達、わしの太刀を持っておれ', 3.0],
        ['伊達の供', '（殿下が……背を向けられた。殿の手に太刀が）', 3.2],
        ['豊臣秀吉', 'あそこに城を建てる。北条は一夜で山に城が湧いたと思うじゃろう', 3.6],
        ['伊達政宗', '……これを見せられては、誰も殿下に刃は向けられませぬ', 3.4],
        ['豊臣秀吉', 'そうじゃ。分かればよい。太刀を返せ', 3.0]] },
    { kind: 'move', at: JINRETSU, label: '囲みの陣', obj: '秀吉の後ろについて、山の上から囲みの陣を見て回る', r: 10, max: 90,
      say: [['豊臣秀吉', 'ついて参れ。囲みの陣を見せてやる', 3.0]] },
    { kind: 'rest', dur: 30, heal: 0, fn: (rt) => walkTo(rt, 2, { x: JINRETSU.x + 3, z: JINRETSU.z + 3 }),
      say: [
        ['豊臣秀吉', '海には船、陸には二十万。北条は百日籠もっても、もう出られぬ', 3.6],
        ['伊達政宗', '……奥州の戦とは、桁が違いまする', 3.0],
        ['豊臣秀吉', '戦は、始める前に勝っておくものじゃ。覚えておけ', 3.4],
        ['伊達政宗', '肝に銘じまする', 2.6],
        ['片倉景綱', '（殿の目が……何かを見ておられる）', 3.0],
        ['豊臣秀吉', '今日はもうよい。明日、茶を飲みに参れ', 3.2]] },
    // 翌日（六月十日）、秀吉の茶の席に招かれた（『伊達治家記録』B）。利休が茶を点てる
    // 12/08 K823 クラウド：翌日の茶の席は石垣山の秀吉の陣の内（登り道の脇）に置く。前は山の下の早川の岸の茶屋（RIKYU）へ戻らせたが、
    //   石垣山の西の斜面（-77,62 あたり）で足が止まり、act bot が四分着けず任務失敗になった。?e06k780=1 で前
    { kind: 'move', at: E06OLD ? RIKYU : CHASEKI, label: '茶の席', obj: E06OLD ? '翌日、秀吉に招かれた茶の席へ下る' : '翌日、秀吉に招かれた陣の茶の席へ参る', r: 10, max: 120,
      say: [['豊臣の侍', '伊達殿、殿下が茶の席にお招きじゃ', 3.0]] },
    { kind: 'rest', dur: 32, heal: 0, fn: (rt) => { const C = E06OLD ? RIKYU : CHASEKI; walkTo(rt, 2, { x: C.x + 3, z: C.z + 3 }); },
      say: [
        ['千利休', '昨日の白い装束の方。よう参られた', 3.0],
        ['豊臣秀吉', '伊達は利休に茶を習いたいと言うたそうな。ならば一服やれ', 3.4],
        ['伊達政宗', '……ありがたく頂戴いたしまする', 3.0],
        ['豊臣秀吉', '奥州の仕置きは、これより、わしがする。そちは会津を返せ', 3.6],
        ['伊達政宗', '仰せのままに。伊達は、米沢へ戻りまする', 3.2],
        ['千利休', '（よい飲みぶりじゃ）', 2.4],
        ['豊臣秀吉', '若いのう。十年遅く生まれておれば、天下を狙うた顔じゃ', 3.6]] },
    { kind: 'move', at: KAERI, label: '家臣の待つ所', obj: '茶の席を辞し、待つ家臣のもとへ戻る', r: 12, max: 90,
      say: [['片倉景綱', '殿！　ご無事で', 2.8]] },
    { kind: 'rest', dur: 29, heal: 0, say: [
      ['伊達政宗', '許された。会津は取り上げじゃが、首はつながった', 3.4],
      ['伊達の供', '……ようございました。ようございました', 3.0],
      ['片倉景綱', '国の者が、どれほど喜ぶか', 3.0],
      ['伊達政宗', '泣くな。生き残った者が、次の手を打つのじゃ', 3.4],
      ['片倉景綱', 'はっ。……殿、米沢へ帰りましょう', 3.0],
      ['伊達政宗', 'うむ。奥州の空が見たい', 3.0]] },
  ],
  win: {
    banner: '参陣、許される', sub: '遅れた政宗は、白装束のまま秀吉の前に立った', award: '白装束で秀吉の陣へ参った',
    say: [['豊臣秀吉', '遅かったな。……面白い。許そう', 3.4],
      ['伊達政宗', 'ありがたく。伊達は、これより太閤殿下に従いまする', 3.4]],
  },
});
e06_odawara.camPull = 1.6;
// K651：豊臣編の小田原の地面（国土地理院の標高）・海・早川・総構えの堀をそのまま使う（getter も写すため descriptor ごと）。参陣は昼なので時刻だけ昼に
e06_odawara.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(ODAWARA_WORLD));
e06_odawara.world.time = 'day';
BATTLE_ASSETS.e06_odawara = BATTLE_ASSETS.t12_odawara;
e06_odawara.depth = ODAWARA_DEPTH(false, true);   // K661：豊臣編の陣立ての表の豊臣の側だけ
e06_odawara.realCap = t12_odawara.realCap;
e06_odawara.holdUnstack = true;
// 12/08 K823 クラウド：共通の見張り k780_guard（段の間に手を触れず・討たず・印のそばにもいない本人を負けにする）は、この戦の台詞の休みの段
//   （底倉の宿の四十四秒など・本人は立って聞くだけ）を「何もしなかった」と数え、着いた本人を七十秒で負けにしていた（act bot も人も同じ）。
//   行き先へ歩く段は b_depth の K780（着かなければ時切れで負け）がそのまま見るので、本人がしないと進まない決まりは変わらない。?e06k780=1 で前
if (!E06OLD) e06_odawara.k780off = true;
e06_odawara.lateUpdate = t12_odawara.lateUpdate;   // 小田原の標高（dem_odawara）を同じく読む
// 12/23 クラウドし（K718③ ⑤白装束の政宗に続く）：白装束の政宗の組（allies[0]）は始めの所に据えたままで、本人が底倉から石垣山まで歩いても百m 後ろに残っていた
//   →一秒ごとに本人の二m 半そばへ歩かせ、本人と並んで陣の中を歩く（六十m より離れたらそばへ置き直す）。?e06shiro=0 で前
if (E06SHIRO) { const l0 = e06_odawara.lateUpdate; e06_odawara.lateUpdate = function (rt, dt) {
  l0.call(this, rt, dt);
  const F = rt.flags; F.e06mw = (F.e06mw || 0) - (dt || 0); if (F.e06mw > 0) return; F.e06mw = 1;
  const g = F.allies?.[0], m = g?.units?.find((u) => u.alive), p = rt.player?.u?.pos; if (!m || !p) return;
  m.noWpn = true;   // 刀は預けた白の装束（手に得物を持たない・本能寺の前夜と同じ印）
  const dx = m.pos.x - p.x, dz = m.pos.z - p.z, d = Math.hypot(dx, dz);
  const q = d > 0.1 ? { x: p.x + dx / d * 2.5, z: p.z + dz / d * 2.5 } : { x: p.x + 2.5, z: p.z };   // 本人の歩いた跡の上（川へ入らない）
  if (d > 60) { m.pos.x = q.x; m.pos.z = q.z; }
  if (d > 3.5) walkTo(rt, 0, q);
}; }
// 12/24 07 UTC クラウドし（K718 e06 流れ⑦「他家の兵がこちらを見る」・見せ場「全国の軍勢の中の一つにすぎない」）：台詞だけで、陣の見張りや豊臣の備の兵は
//   白装束の一行が目の前を通っても持ち場の向きのまま立っていた→本人の二十四m 内で持ち場に立つ他家の兵（伊達の一行と秀吉の陣の組の外・戦っていない・歩いていない者）は、
//   一人ずつ少し遅れて体ごと本人の方へ向き直り、通り過ぎるまで目で追う（離れたら持ち場の向きへ戻る）。?e06miru=0 で前
const E06MIRU = !(typeof location !== 'undefined' && /[?&]e06miru=0\b/.test(location.search));
const MIRU = new WeakMap();   // 兵 → { h: 向き, d: 向くまでの待ち }（兵に字を足さない）
if (E06MIRU) { const l1 = e06_odawara.lateUpdate; e06_odawara.lateUpdate = function (rt, dt) {
  l1.call(this, rt, dt);
  const F = rt.flags, P = rt.player?.u; if (!P || !rt.army) return;
  F.e06miT = (F.e06miT || 0) - (dt || 0);
  if (F.e06miT <= 0) {   // 半秒ごとに、本人の回りの見る者を選び直す（毎コマ全員は回さない）
    F.e06miT = 0.5;
    tashaTick(rt);
    const own = new Set((F.allies || []).slice(0, 3).map((g) => g));
    const prev = F.e06mi || [], next = [];
    for (const u of rt.army.units) {
      if (!u.alive || u.isPlayer || u.team !== P.team || !u.group || own.has(u.group)) continue;
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      if (d < 24 && !u.target && !u.atk && !u.fleeing && !(u.moving > 0.15) && (u.id % 5) !== 0) next.push(u);   // 五人に一人は前を向いたまま
    }
    for (const u of prev) if (!next.includes(u)) MIRU.delete(u);
    for (const u of next) if (!MIRU.has(u)) MIRU.set(u, { h: u.heading, d: 0.2 + (u.id % 7) * 0.18 });   // 一人ずつ少し遅れて向く
    F.e06mi = next;
  }
  const L = F.e06mi; if (!L) return;
  for (const u of L) {
    const m = MIRU.get(u); if (!m) continue;
    if (!u.alive || u.target || u.atk) { MIRU.delete(u); continue; }
    if (m.d > 0) { m.d -= dt; m.h = u.heading; continue; }
    const want = Math.atan2(P.pos.x - u.pos.x, P.pos.z - u.pos.z);
    let df = want - m.h; df = Math.atan2(Math.sin(df), Math.cos(df));
    m.h += Math.sign(df) * Math.min(Math.abs(df), 2.2 * dt);
    u.heading = m.h;
  }
}; }
// 同じ回（流れ⑥豊臣陣を歩く・⑦他家の兵がこちらを見る）：陣の入口から石垣山の登り口までの道に、本人が通る所の兵は一人もいなかった
//   （八十m 内は囲みの陣の見張り五人だけ。秀吉の陣も、本物の兵の上限 150〔K1270〕で番の兵が削られ秀吉一人）→道の両脇に全国から集まった家々
//   （前田・上杉・浅野・堀・宇喜多・黒田・徳川・豊臣）の手を六人ずつ道へ向けて立たせ、秀吉の陣の前にも番の兵を二組（討てない・動かない飾りの番・campGuard）。
//   上限を越えて出す（capKeep）ので、本人の七十m 内に来た組だけ一コマ二人ずつ立て、百十m 離れたら下げる（同時に立つのは三〜四組・二十人ほど）
const TASHA = [['maeda', 0x3a2a22], ['uesugi', 0x2a2a30], ['asano', 0x40302a], ['hori', 0x2e2a26], ['ukita', 0x3a2622], ['kuroda', 0x262a2e], ['tokugawa', 0x2a2a26], ['toyotomi', 0x2a2620]];
function tasanoJin(rt) {
  const W = rt.world, spots = [];
  const plan = (x, z, face, lk, list, name) => {
    for (let k = 0; k < 4 && (W.waterDepthAt?.(x, z) || 0) > 0.15; k++) { x -= Math.sin(face) * 4; z -= Math.cos(face) * 4; }   // 川の中に立たせない（道から外へずらす）
    if ((W.waterDepthAt?.(x, z) || 0) > 0.15) return;
    spots.push({ x, z, face, lk, list, name, g: null });
  };
  const ax = MON.x, az = MON.z, bx = TEA.x, bz = TEA.z, L = Math.hypot(bx - ax, bz - az) || 1, fx = (bx - ax) / L, fz = (bz - az) / L;
  for (let i = 0; i < 8; i++) {
    const t = 0.12 + i * 0.1, side = i % 2 ? 1 : -1, off = 8 + (i % 3);
    const x = ax + fx * L * t + fz * side * off, z = az + fz * L * t - fx * side * off;
    const [flag, armor] = TASHA[i];
    plan(x, z, Math.atan2(-fz * side, fx * side), { flag, armor }, [uS(1), uA(5)], '諸家の陣');
  }
  for (const side of [-1, 1]) plan(HIDE.x - 8 + side * 7, HIDE.z + 6, Math.PI, TOYO, [uS(2), uA(4)], '秀吉の陣の番');
  rt.flags.tasha = spots;
}
const E06TSMIRU_OFF = typeof location !== 'undefined' && /[?&]e06tsmiru=0\b/.test(location.search);
function tashaTick(rt) {
  const P = rt.player?.u?.pos, S = rt.flags.tasha; if (!P || !S) return;
  for (const s of S) {
    const d = Math.hypot(s.x - P.x, s.z - P.z);
    if (!s.g && d < 70) {
      const n = s.list.reduce((t, q) => t + q.n, 0);
      s.g = allyGroup(rt, { name: s.name, faction: 'toyotomi', flag: s.lk.flag, anchor: { x: s.x, z: s.z }, facing: s.face, width: 3, fullStrength: true, aggro: 0, fixed: true, noAI: true, noRout: true, order: 'hold', capKeep: n,
        queue: (g) => { for (const u of g.units) u.invuln = true; } }, dress(s.list, s.lk));
      s.g.campGuard = true;
    } else if (s.g && d > 110 && (E06TSMIRU_OFF || !inFrameSpot(rt, s.x, s.z, 6))) {
      // 12/26 クラウドし（kaito 12/25 全アカウントの一番の禁止「映っている兵が消える」）：前は百十m 離れたら画面に映っていても下げていた
      //   →画面の枠の外か霧の奥の時だけ下げる（映っている間は立たせたまま。動かない飾りの番なので本物の数は二十人ほどのまま）。?e06tsmiru=0 で前
      for (const u of s.g.units) if (u.alive && !u.gone) rt.army.despawn(u);
      s.g = null;
    }
  }
}
// 12/25 23 UTC クラウドし（K718 e06 流れ④「武器を預ける」）：陣の入口では番士の「刀と槍は預かる」の台詞だけで、景綱の供の足軽は槍を担ぎ、
//   本人も刀を持ったまま秀吉の陣まで歩いていた→陣の入口の脇に槍立てと刀掛けを置き、本人が入口の十m 内に着いたら、供の者と本人が
//   一人ずつ（〇・五秒おき）得物を手から下ろし、その数だけ槍立てに槍・刀掛けに刀が並ぶ。以後は丸腰のまま歩く（本能寺の前夜と同じ noWpn）。
//   兵は足さず外さず、形は槍立て一つ・刀掛け一つ（頂点の色・描く数を増やすだけ）。?e06azuke=0 で前
const E06AZUKE = !(typeof location !== 'undefined' && /[?&]e06azuke=0\b/.test(location.search));
const AZ_N = 12, AZ_K = 14;
let azGeo = null, azMat = null;
function azukeBuild(rt) {
  const W = rt.world, ax = MON.x, az = MON.z, L = Math.hypot(TEA.x - ax, TEA.z - az) || 1, fx = (TEA.x - ax) / L, fz = (TEA.z - az) / L;
  let x = 0, z = 0, side = 1;
  for (const sd of [1, -1]) { x = ax + fz * sd * 3.2 - fx * 6; z = az - fx * sd * 3.2 - fz * 6; if ((W.waterDepthAt?.(x, z) || 0) < 0.1) { side = sd; break; } }
  if (!azGeo) {
    const col = new THREE.Color(), mk = (list) => { const g = mergeGeometries(list, false); for (const q of list) q.dispose(); return g; };
    const add = (arr, g, px, py, pz, hex, rz = 0) => {
      if (rz) g.rotateZ(rz); g.translate(px, py, pz); if (g.index) g = g.toNonIndexed();
      const c = new Float32Array(g.attributes.position.count * 3); col.setHex(hex);
      for (let i = 0; i < c.length; i += 3) { c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); arr.push(g);
    };
    const fr = [], sp = [], ka = [];
    // 槍立て（局所の z に沿う）と、その脇の低い刀掛け（局所の x の先）
    for (const s of [-1.9, 1.9]) add(fr, new THREE.BoxGeometry(0.12, 1.5, 0.12), 0, 0.75, s, 0x3a2c20);
    for (const y of [0.35, 1.25]) add(fr, new THREE.BoxGeometry(0.1, 0.09, 4.0), 0, y, 0, 0x4a3828);
    for (const s of [-0.7, 0.7]) add(fr, new THREE.BoxGeometry(0.5, 0.55, 0.08), 1.4, 0.28, s, 0x221c16);
    add(fr, new THREE.BoxGeometry(0.5, 0.06, 1.6), 1.4, 0.58, 0, 0x2e2620);
    for (let q = 0; q < AZ_N; q++) {
      const zz = -1.65 + q * 0.3, lean = q % 2 ? 0.05 : 0;
      add(sp, new THREE.CylinderGeometry(0.03, 0.034, 3.6, 5), lean, 1.8, zz, q % 3 ? 0x5a4630 : 0x2c2218);
      add(sp, new THREE.ConeGeometry(0.045, 0.34, 4), lean, 3.77, zz, 0x9a9a98);
    }
    for (let q = 0; q < AZ_K; q++) add(ka, new THREE.BoxGeometry(0.05, 0.04, 0.72), 1.22 + (q % 7) * 0.05, 0.63 + (q % 7) * 0.04, q < 7 ? -0.38 : 0.38, q % 2 ? 0x1a1614 : 0x2a1e1a);
    azGeo = { fr: mk(fr), sp: mk(sp), ka: mk(ka) };
    azMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  }
  const grp = new THREE.Group(), meshes = {};
  for (const k of ['fr', 'sp', 'ka']) { const m = new THREE.Mesh(k === 'fr' ? azGeo.fr : azGeo[k].clone(), azMat); m.castShadow = true; m.receiveShadow = true; grp.add(m); meshes[k] = m; }
  meshes.sp.geometry.setDrawRange(0, 0); meshes.ka.geometry.setDrawRange(0, 0);
  grp.position.set(x, W.heightAt(x, z), z); grp.rotation.y = Math.atan2(fx, fz) + (side > 0 ? 0 : Math.PI);
  rt.scene.add(grp);
  rt.flags.azuke = { grp, sp: meshes.sp, ka: meshes.ka, spV: azGeo.sp.attributes.position.count / AZ_N, kaV: azGeo.ka.attributes.position.count / AZ_K, nS: 0, nK: 0, on: false, t: 0, list: null };
}
function azukeTick(rt, dt) {
  const A = rt.flags.azuke, P = rt.player?.u; if (!A || !P || A.done) return;
  if (!A.on) {
    if (Math.hypot(P.pos.x - MON.x, P.pos.z - MON.z) > 10) return;
    A.on = true; A.t = 0.4;
    const G = [...(rt.flags.allies?.[1]?.units || []), ...(rt.flags.allies?.[0]?.units || [])];
    A.list = [P, ...G.filter((u) => u.alive && !u.gone)];
  }
  A.t -= dt; if (A.t > 0) return; A.t = 0.5;
  const u = A.list.shift(); if (!u) { A.done = true; return; }
  const k = u.wpnKind || u.lookWeapon;
  if (!u.alive || u.noWpn) return;   // 政宗（白装束）は初めから丸腰
  u.noWpn = true; if (u.wpnKind && u.wpnKind !== 'none') u.wpnKind = 'none'; if (u.wpn) u.wpn.visible = false;
  if (k === 'spear' && A.nS < AZ_N) { A.nS++; A.sp.geometry.setDrawRange(0, A.spV * A.nS); }
  else if (A.nK < AZ_K) { A.nK++; A.ka.geometry.setDrawRange(0, A.kaV * A.nK); }
}
if (E06AZUKE) { const l2 = e06_odawara.lateUpdate; e06_odawara.lateUpdate = function (rt, dt) { l2.call(this, rt, dt); azukeTick(rt, dt || 0); }; }
// 戦場を建てる（豊臣編の小田原と同じ所・北条編 h10 と同じ odawaraField）→ 軽い型の setup（伊達の一行・段）
{ const s0 = e06_odawara.setup; e06_odawara.setup = function* (rt) {
  yield* odawaraField(rt);   // 陣幕・総構え・城下・石垣山・船・囲みの陣
  // K661（kaito「兵の布陣とか仕組みを全部コピーしないと」）：豊臣の陣の兵の置き方は豊臣編と同じ（側は入れ替えない＝伊達は豊臣方 team 0）。
  //   囲みの陣の見張り・井伊と松平の手・家康の旗本と、陣立ての表の豊臣の備（本人が近づくと本物の兵）。北条の兵は置かない（戦わない拝謁の物語のまま）
  odawaraSide(false);
  ODAWARA_ARMY.toyo(rt); ODAWARA_ARMY.watch(rt); ODAWARA_ARMY.ieyasu(rt); ODAWARA_ARMY.hold(rt);
  yield;
  // 参陣は昼：豊臣編の支度が雨夜のために隠す山並みを戻す（豊臣編も昼の段で戻す）
  if (rt.world.mountains) rt.world.mountains.visible = true;
  rt.world.setRainTarget?.(0); rt.world.rainLevel = 0;
  s0.call(this, rt);
  if (E06MIRU) tasanoJin(rt);
  if (E06AZUKE) azukeBuild(rt);
}; }
export default e06_odawara;
