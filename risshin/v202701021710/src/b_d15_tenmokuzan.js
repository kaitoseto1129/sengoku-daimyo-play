// 武田編 十五戦目「天目山（田野）の戦い」（天正十年〔1582〕三月十一日）。軽い型（light_battle.js）（K563・docs/chapter_takeda.md・クラウド k365-cloud-10）
//   史実：新府城を焼いて逃れた勝頼は、小山田信茂にも背かれ、天目山を目指して田野の里に至った。滝川一益の兵に追い付かれ、
//   土屋昌恒は狭い道で片手で藤の蔓をつかみ、一人で多くの敵を斬った（片手千人斬りの伝え）。勝頼・信勝は自刃し、武田は滅んだ
//   （『信長公記』『甲陽軍鑑』・甲州市の景徳院の案内）。主人公は土屋昌恒の手の足軽。勝頼の最期の間を稼ぐ（負ける側の物語・K509）。
// 11/21 cloud-10：act bot で四分より短く討ち取り2〜6だったので、41 の前半と同じく敵の組の足軽を一・六倍・侍を一人ずつ足し、味方の刃を〇・二五・守りの段を十五秒延ばした（K467）

import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { isEn, addEn } from './i18n.js';
import { nobori } from './props.js';
import { stopMusic } from './audio.js';
import { tanoField, TANO_WORLD } from './b_tano.js';   // K651：織田家編の田野の戦場をそのまま使う（素材は写さない）
import { waboku } from './k1225_waboku.js';
if (isEn()) import('./i18n_en_takeda.js').then((m) => addEn(m.default)).catch(() => {});   // K516 英語の時だけ武田編の字の表を読む

const TAKEDA = { flag: 'takeda', armor: 0x502b24 };
const ODA = { flag: 'oda', armor: 0x2a2622 };
// K651（11/29 クラウド 田野の持ち主）：前の手書きの丘と道をやめ、織田家編の田野（b_tano.js）の谷・日川・平屋敷をそのまま使う（tanoField）。
//   田野の谷は西（初鹿野）から東（田野の平屋敷）へ上る。滝川の追手は西から来るので、段の場所は道の上に西から並べ直した
//   （狭い道＝崖道の中・四郎作＝崖道の西の口・道の口＝崖道の外の谷・鳥居畑＝柵の前の畑・田野の里＝平屋敷の内）。布陣図 docs/fujin/tano.md・旅 docs/journey/tano.md
const SPAWN = { x: 74, z: -3 };     // 崖道の東の出口（平屋敷から出た所）
const MICHI = { x: 40, z: 0 };      // 狭い道（崖と日川の間・崖道の中）
const SHIROSAKU = { x: 2, z: -1 };  // 四郎作（崖道の下手・西の谷。小宮山友晴が討死した所）
const KATAGE = { x: 24, z: 1 };     // 片手千人斬りの道の口（崖道の西の口・一人ずつしか通れぬ細い所）
const TORII = { x: 94, z: -1 };     // 鳥居畑（平屋敷の柵の口の前の畑。勝頼が自ら打って出たと伝える・景徳院の案内）
const TANO = { x: 120, z: 3 };      // 田野の里（平屋敷の内・勝頼の最期の陣）
// 追手の出どころ：段の場所から西（滝川の来る方）へ d 歩・道の脇へ s 歩（谷が狭いので脇は五歩まで。崖の上に置くと味方が切岸へ追って止まった 11/29）
const west = (P, d, s = 0) => ({ x: P.x - d, z: P.z + s });

export const d15_tenmokuzan = lightBattle({
  id: 'd15_tenmokuzan',
  date: '天正十年（1582）三月十一日　曇り　甲斐国 田野',
  intro: '小山田にも背かれ、御屋形様の供は四十余り。滝川一益の兵が追って来る。土屋昌恒と共に、狭い道で追手を止めよ。',
  history: '天正十年（1582）三月、新府城を焼いて逃れた武田勝頼は、小山田信茂にも背かれ、天目山を目指して田野の里に至った。滝川一益の兵に追い付かれ、土屋昌恒は狭い道で多くの敵を斬った。勝頼と子の信勝は自刃し、武田は滅んだ。',
  sides: { a: { name: '土屋昌恒の手', mon: 'takeda', faction: 'takeda' }, b: { name: '滝川一益の追手', mon: 'oda', faction: 'oda' } },
  force: { a: 40, b: 4000, la: 0.6, lb: 0.15 },   // K652：史実は四十余りが討死して敵の損害は小さい（負ける側）
  allyLook: TAKEDA, foeLook: ODA,
  minutes: 12,   // K658：段を足して人の速さで十二〜十五分
  playerTaken: 0.45,   // 11/21 cloud-10（章の通し二回目：組の無い足軽の本人が囲まれ50〜131秒で倒れた）。敵は変えず、本人の受ける傷の割合だけ 0.6→0.45
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  // 12/07 クラウドを：K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）は、道で当たる土屋・小宮山と滝川の手を先に。
  //   勝頼・信勝の旗本は動かず二線に立つだけ（布陣図 docs/fujin/d15_tenmokuzan.md。?k781sayu=0 で前）
  sayu: {
    first: /土屋|小宮山|滝川/,
    still: (name) => /勝頼|信勝/.test(name),
  },
  world: { seed: 15820311 },   // 下で織田家編の田野の world に置き換える（K651）
  // 11/21 cloud-41（章の通し）：通しの足軽が囲まれて十数秒で倒れる回が残った（受けの段・数十の槍）。敵は変えず、味方の刃を 0.25→0.45 に上げて味方が囲みを削る（本人の討ち取りは減ってもよい）
  allies: [
    { name: '土屋昌恒の手', at: { x: SPAWN.x - 6, z: SPAWN.z + 3 }, dmg: 0.45, list: [busho('土屋昌恒'), uS(3), uA(8)] },
    { name: '勝頼の旗本', at: { x: 134, z: -4 }, stay: true, dmg: 0.45, list: [busho('武田勝頼'), busho('武田信勝'), uS(4)] },
    // 11/21 cloud-41（章の通し）：通しの本人が道の口で滝川勢に囲まれ107秒で倒れた回がある。敵は変えず、天目山で最後まで従った小宮山友晴の手を本人の脇に（『甲陽軍鑑』）
    { name: '小宮山友晴の手', at: { x: SPAWN.x + 4, z: SPAWN.z + 5 }, dmg: 0.45, list: [busho('小宮山友晴', { mustLive: false, invuln: false }), uS(2), uA(10)] },
  ],
  steps: [
    // 12/05 04:05 UTC クラウド 田野の持ち主（K582 一戦の長さ：描かずの通し〔act の脳〕で田野の里の段が513秒に始まり660秒を越えた＝七段の上限 70〜150秒）
    //   → 戦う段の上限を詰め、刻が来たら残りは退いて済み（timeoutWin・鳥居峠と同じ。本人の落ち度でない〔失〕を出さない）。寄せの順・数・台詞は同じ、寄せの間だけ詰めた
    //   後 描かずの通し（act の脳）：勝ち 7分57秒 → 受けの段 45秒・戦う段の上限 50〜62秒へもう一度詰めた
    //   12/05 19:45 UTC クラウド 田野の持ち主：その後も描かずの通しで 475・491秒（七分を一分越え）→ 受けの段の上限 60→52・戦う段の上限 42〜52秒・九段目の前の休み 13→10秒（寄せの順・数・台詞は同じ）
    { kind: 'rest', dur: 14, heal: 0, say: [
      ['武田勝頼', '小山田までも背いたか……。ここまでじゃ', 3],
      ['物見', '岩殿山への道は、小山田の兵が塞いだ！　行く先がござらぬ', 3.2],
      ['武田の侍', '新府の城に火を放って八日。供は日ごとに減った……', 3],   // K494 名場面：新府城を焼いて落ちる（『信長公記』巻十五）
      ['土屋昌恒', '御屋形様が御心を定められるまで、一人も通さぬ', 3.4]] },
    { kind: 'hold', at: MICHI, label: '狭い道', obj: '崖と谷川の間の狭い道で、追手を止める', r: 14, dur: 45, limit: 52,
      title: '狭い道', sub: '滝川一益の兵が追って来る',
      say: [['土屋昌恒', '道は一人しか通れぬ。ここなら千人でも止められる', 3.2]],
      waves: [
        { t: 6, say: ['滝川の侍', '武田の残りじゃ！　逃がすな！'], foes: [{ name: '追手の先駆け', from: west(MICHI, 30), list: [{ type: 'samurai', n: 1, o: { name: '滝川の組頭 篠岡' } }, uS(5), uA(32)] }] },
        { t: 16, say: ['物見', '崖の上に鉄砲！'], foes: [{ name: '崖の上の鉄砲', from: west(MICHI, 30, -3), list: [uG(7)] }] },
        { t: 28, say: ['滝川の侍', '数で押し通せ！'], foes: [{ name: '追手の二の手', from: west(MICHI, 34, 2), list: [{ type: 'samurai', n: 1, o: { name: '滝川の組頭 稲田' } }, uS(2), uA(20)] }] }],
      reward: '狭い道で追手を止めた' },
    // 11/21 cloud-41（章の通し）：通しの本人が狭い道の受けで深手を負い、道の口の段の頭で倒れた回がある。段の間に手当ての一息（敵は変えず）
    { kind: 'rest', dur: 8, heal: 0.5, say: [['土屋昌恒', '追手は止めた。傷を縛れ。崖の下で小宮山が持ちこたえておる', 3]] },
    // K658（11/25 クラウドか）：小宮山友晴は勝頼の勘気を受けて退けられていたが、最期と聞いて駆け戻り、四郎作の崖道で討死した（『甲陽軍鑑』・『信長公記』巻十五）
    { kind: 'fight', at: SHIROSAKU, limit: 42, timeoutWin: true, obj: '四郎作の崖道で、小宮山友晴と共に滝川の先手を斬る', title: '四郎作の崖道', sub: '勘気を受けた小宮山友晴が、最期の供に駆け戻った',
      say: [['小宮山友晴', '勘気を受けた身なれど、御最期の供はこの小宮山が仕る', 3.4], ['土屋昌恒', '戻って来たか、内膳。ならば共に斬ろう', 3]],
      foes: [
        { name: '崖道の滝川の先手', from: west(SHIROSAKU, 20, -1), list: [{ type: 'samurai', n: 1, o: { name: '滝川の組頭 篠田' } }, uS(3), uA(20)] },
        { name: '崖の上の弓', from: west(SHIROSAKU, 16, -4), list: [uB(6)] }],
      later: [{ t: 14, say: ['小宮山友晴', 'お屋形様へ伝えよ。小宮山、ここで果てたと', 3.2], foes: [{ name: '崖道の二の手', from: west(SHIROSAKU, 28, 1), list: [uS(2), uA(16)] }] }],
      reward: '小宮山と共に崖道を守った' },
    { kind: 'rest', dur: 8, heal: 0.4, say: [['使番', '小宮山殿、討死！　道の口へ滝川の本手が寄せる！', 3]] },
    { kind: 'fight', at: KATAGE, limit: 52, timeoutWin: true, obj: '道の口へ出て、押し寄せる滝川勢を斬る', title: '片手千人斬り', sub: '土屋昌恒が藤の蔓をつかみ、片手で斬る',
      say: [['土屋昌恒', '来い！　この土屋が相手じゃ！', 2.8], ['滝川の侍', '化け物か……！', 2.4]],
      foes: [
        { name: '滝川勢', from: west(KATAGE, 14), list: [uS(1), uA(3)] }],
      // K652⑥（11/29 クラウド 田野の持ち主）：片手千人斬り＝細い崖道の口へ、滝川勢が数人ずつ間を置いて次々に来る（前は二十九人と三十人が一度に出て囲まれた）。
      //   本人は土屋昌恒の横で道の口に立ち、来る順に斬る。敵の数は前とほぼ同じ（八十余）。字・ボタンは足さない（台詞と名は前の物のまま）
      later: [
        ...[4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52].map((t, k) => ({ t, ...(k === 3 ? { say: ['滝川の侍', 'まだ斬られに来るか……いや、押せ！'] } : {}),
          foes: [{ name: k % 2 ? '滝川の新手' : '滝川勢', from: west(KATAGE, 16 + (k % 3) * 4, (k % 3) - 1), list: k % 3 === 2 ? [uS(1), uA(4)] : [uS(1), uA(5)] }] })),
        { t: 55, foes: [{ name: '道の口の新手', from: west(KATAGE, 24, 0), list: [{ type: 'samurai', n: 1, o: { name: '滝川の組頭 日比野' } }, uS(2), uA(4)] }] }],
      reward: '道の口で滝川勢を斬った' },
    { kind: 'rest', dur: 8, heal: 0.4, say: [['組頭', '道の口も破られる。鳥居畑の柵まで退け！', 2.8]] },
    // K306・K355（12/04 cloud-26・全戦を漫画くらい濃く）：退き口の段。前は「退け」の台詞の後、すぐ鳥居畑だった。崖道の東の出口で、追いすがる滝川の手を払いながら平屋敷へ退く
    //   （『信長公記』巻十五：滝川勢が田野の屋敷へ追い詰めた。センゴク・信長の忍び 22 巻の田野の追い詰めの流れ・docs/books/nobunaga_shinobi_22.md）。片手千人斬り（F.step 2）より後に置く
    { kind: 'fight', at: { x: 66, z: -1 }, limit: 42, timeoutWin: true, obj: '崖道の東の出口で、追いすがる滝川の手を払いながら退く', title: '退き口', sub: '供は日ごとに減り、追手は止まらぬ',
      say: [['土屋昌恒', '振り向いて斬れ。一人斬ったら一歩退け', 3], ['滝川の侍', '逃がすな、屋敷へ追い込め！', 2.6]],
      foes: [{ name: '追いすがる滝川の手', from: west({ x: 66, z: -1 }, 22, 1), list: [{ type: 'samurai', n: 1, o: { name: '滝川の組頭 浅井' } }, uS(2), uA(14)] }],
      later: [{ t: 18, say: ['組頭', '崖の上からも回って来る！'], foes: [{ name: '崖を回った滝川の手', from: west({ x: 66, z: -1 }, 18, -4), list: [uS(1), uA(10)] }] }],
      reward: '追手を払って平屋敷へ退いた' },
    // K658（11/25 クラウドか）：鳥居畑は平屋敷の柵の前の畑で、最も激しく斬り合った所。勝頼も自ら打って出たと伝える（甲州市 景徳院の案内・『甲陽軍鑑』）
    { kind: 'fight', at: TORII, limit: 47, timeoutWin: true, obj: '鳥居畑の柵の前で、打って出る御屋形様と共に滝川勢を押し返す', title: '鳥居畑', sub: '武田勝頼が自ら太刀を取って柵から打って出る',
      say: [['武田勝頼', '父の家を、ただで渡すものか。続け！', 3], ['安倍宗貞', '御屋形様の前に出よ！　安倍が先じゃ', 3]],
      foes: [
        { name: '鳥居畑の滝川勢', from: west(TORII, 26, 1), list: [{ type: 'samurai', n: 1, o: { name: '滝川の組頭 岡田' } }, uS(4), uA(24)] },
        { name: '畑の脇の鉄砲', from: west(TORII, 22, -5), list: [uG(6)] }],
      later: [{ t: 16, say: ['滝川の侍', 'あれが勝頼じゃ！　囲め！'], foes: [{ name: '鳥居畑の新手', from: west(TORII, 30, 4), list: [uS(3), uA(18)] }] }],
      reward: '鳥居畑で滝川勢を押し返した' },
    // K658：信勝は田野で、家の重宝の楯無の鎧を着けて元服したと伝える（『甲陽軍鑑』）。最期の間の一息
    { kind: 'rest', dur: 10, heal: 0.3, say: [
      ['武田勝頼', '太郎、楯無を着けよ。今日がそなたの元服じゃ', 3.2],
      ['武田信勝', '……はい。武田の名に恥じぬよう', 2.8],
      ['北条夫人', '黒髪の乱れたる世ぞ果てしなき　思いに消ゆる露の玉の緒', 3.6],   // K494 名場面：北条夫人（十九）の辞世（『甲乱記』）
      ['土屋昌恒', '最期の間は、我らが稼ぐ', 2.6]] },
    // K306・K355（12/04 cloud-26）：楯無を着けた信勝が、父と共に最後に斬り込む（『甲陽軍鑑』に信勝の元服と討死・信長を殺した男 431年目の真実 5 巻の田野の流れ・docs/books/nobukoro_431_05.md）
    { kind: 'fight', at: { x: 106, z: 1 }, limit: 40, timeoutWin: true, obj: '楯無を着けた若殿 信勝の斬り込みに続き、柵を越えた滝川の手を崩す', title: '若殿の斬り込み', sub: '十六の若殿が、父と共に最後の斬り込みに出る',
      say: [['武田信勝', '父上と並んで戦える。これに勝る誉れは無い', 3.2], ['土屋昌恒', '若殿を一人で行かせるな。続け！', 2.8]],
      foes: [{ name: '柵を越えた滝川の手', from: west({ x: 106, z: 1 }, 20, 2), list: [{ type: 'samurai', n: 1, o: { name: '滝川の侍大将' } }, uS(3), uA(16)] }],
      later: [{ t: 18, say: ['滝川の侍', 'あれは勝頼の子じゃ！　討ち取れ！'], foes: [{ name: '若殿を狙う滝川の手', from: west({ x: 106, z: 1 }, 26, -3), list: [uS(2), uA(12)] }] }],
      reward: '若殿と共に滝川の手を崩した' },
    { kind: 'hold', at: TANO, label: '田野の里', obj: '田野の里で、御屋形様の最期の間を守る', r: 14, dur: 42, limit: 52,
      title: '田野', sub: '御屋形様が御心を定められた',
      say: [['土屋昌恒', '……御屋形様。土屋も、すぐに参ります', 3.2]],
      waves: [{ t: 6, say: ['滝川一益', '勝頼の首を取れ！'], foes: [{ name: '滝川一益の手', from: west(TANO, 40, -3), list: [{ type: 'samurai', n: 1, o: { name: '滝川の組頭 津田' } }, uS(6), uA(32)] }] },
        { t: 15, say: ['組頭', '里の裏の山からも来る！'], foes: [{ name: '里の裏の手', from: west(TANO, 30, -6), list: [uS(2), uA(16)] }] },
        { t: 26, say: ['滝川の侍', '武田の最後の者どもじゃ！　残らず討て！'], foes: [{ name: '田野の三の手', from: west(TANO, 36, 2), list: [{ type: 'samurai', n: 1, o: { name: '滝川の組頭 滝川益重' } }, uS(2), uA(20)] }] }],
      reward: '御屋形様の最期を守った' },
  ],
  // K722③（11/27 クラウドし）：要件書の見せ場「同じ武田の赤い旗が一本しか残っていない」「最後：勝鬨なし。風の音。倒れた旗」を絵と音に。
  //   田野の里の勝頼の旗本の後ろに武田菱の幟を一本だけ立て、勝ちの後に曲を止めて（風の音だけが残る）、締めの台詞「赤い旗が一本、倒れた」に合わせて地へ倒す。
  //   字は足さない。幟は当たりを持たない一本（形・材質は共用）。織田編 田野（b_tano.js lastNobori）と同じ倒し方
  setup(rt) {
    // K651：田野の戦場の屋敷の庭の武田の幟（tanoField が立てる一本・凍らせない）を倒す。無い時だけ立てる
    let n = rt.flags.lastNobori;
    if (!n) { n = nobori(rt.world, 140, 8, 'takeda', 6); n.userData.noFreeze = true; rt.scene.add(n); }
    rt.flags.d15Hata = n;
    // 11/29 09:55 クラウド 田野の持ち主（act bot --mobile 391秒★★「滝川の新手5人が (30,-27) の一点に重なる」）：崖道（x 20〜60）の外の谷の南北の坂は
    //   緩くて登れ、敵味方が斜面の上の相手を追って坂に溜まった。この戦だけ、平屋敷より西の谷で道から南北へ二十四歩より外の坂（勾配〇・三より急）は通さない。崖道の中（x 16〜64）は元の切岸の判定のまま（坂の上へは東西の口からしか上がれないので、口の坂を止めれば足りる）
    const W = rt.world;
    if (W) (W.noClimb || (W.noClimb = [])).push((x, z) => x > -70 && x < 90 && (x < 16 || x > 64) && Math.abs(z) > 24 && !W.onRoad(x, z) && W.slopeTan(x, z) > 0.3);
  },
  update(rt) {
    const F = rt.flags, n = F.d15Hata;
    // 11/29 09:50 クラウド 田野の持ち主（act bot 526秒★★「田野の三の手 17人が (41,-33) の一点に重なる」）：小宮山の手の一人が四郎作の段の後も
    //   南の斜面 (11,-32) に取り残され、田野の里へ寄せる滝川の新手がそれを追って斜面の裾に溜まり、段へ着かなかった（描かずの足跡 473〜534秒）。
    //   平屋敷より西（x 九十まで）の谷道から南北へ二十二歩より外の斜面に残り、本人から五十m・目から遠く（画面の外か八十m 先）の名の無い兵だけを二秒に一度外す（数の多い前線の兵は谷の内なので減らない）
    if (!(F.d15SlopeAt > rt.t)) {
      F.d15SlopeAt = rt.t + 2;
      const P = rt.player?.u?.pos, A = rt.army;
      if (P && A?.despawn) for (const u of A.units.slice()) {
        if (!u.alive || u.gone || u.isPlayer || u.name || u.invuln || u.isStruct || u.civ || u.group?.noAI) continue;
        if (Math.abs(u.pos.z) < 22 || u.pos.x > 90 || !(u.camD > 45) || (!u.offscreen && u.camD < 80) || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 50) continue;
        A.despawn(u);
      }
    }
    // 11/29 10:45 クラウド 田野の持ち主（K652⑥・act bot --mobile 1035：片手千人斬りの段で本人の討ち取り0・味方が十二人を斬った）：見せ場は本人の手で斬らせる。
    //   道の口の段（三つ目の段＝F.step 2）の間だけ、本人の側の組の刃を〇・一二倍に落とす（土屋・小宮山の手は受けて持ちこたえ、本人が来る順に斬る）。段が済めば元へ戻す。敵の数・字は変えない
    const kata = F.step === 2 && !F.ending;
    if (kata !== !!F.d15Kata) {
      F.d15Kata = kata;
      for (const g of rt.army?.groups || []) {
        if (g.team !== rt.player?.u?.team || g.isPlayerSquad) continue;
        if (kata) { if (g._d15Dmg == null) { g._d15Dmg = g.dmgMult ?? 1; g.dmgMult = g._d15Dmg * 0.12; } } else if (g._d15Dmg != null) { g.dmgMult = g._d15Dmg; g._d15Dmg = null; }
      }
    }
    if (!F.ending || !n || n.userData.fallen) return;
    n.userData.fallen = true;
    rt.after(1, () => { try { stopMusic(4); } catch (e) { /* 音の無い時も続ける */ } });
    const z0 = n.rotation.z;
    for (let k = 1; k <= 14; k++) rt.after(15.4 + k * 0.1, () => { n.rotation.z = z0 + 1.42 * (k / 14) ** 2; });   // K494：締めに勝頼の辞世（4秒）を足したので、旗の倒れを4秒遅らせて「一本、倒れた」の台詞に合わせる
  },
  win: {
    banner: '天目山 武田、滅ぶ', sub: '勝頼・信勝は田野で自刃した', award: '御屋形様の最期を守った',
    say: [['武田の侍', '御屋形様、御自害……', 2.8],
      ['武田の侍', '御屋形様の御辞世……朧なる月もほのかに雲かすみ　晴れて行くへの西の山の端', 4],   // K494 名場面：勝頼の辞世（『甲乱記』）
      ['土屋昌恒', '武田は滅んでも、甲斐の者の戦いぶりは語り継がれよう', 3.6],
      ['物見', '……勝鬨は上がらぬ。風の音ばかりじゃ', 3.2],
      ['武田の侍', '武田の赤い旗が、一本、倒れた……', 3.2]],
  },
});
// K651：織田家編の田野の world（標高・日川・道・林・色）を getter ごと写す（素材は写さない）
// 12/19 クラウド F11（重さ d15 の一番長いコマ・描かず iPhone 見なし 400 秒）：田野の里の三の手の「滝川の組頭 滝川益重」（名のある侍・馬・kacchu_required の具足）を
//   出る一コマで組んでいた（349.4 秒 A.addUnit 33ms＝その流しの一番長い一歩）。共通の作り置き（def.namedLater・army_reserve.js warmNamedLater）に出る時と同じ指定を書く。
//   姿の鍵が一つでも違えば作り置きは使わず今まで通り組む＝出る形は同じ。数・並び・強さ・出る刻は変えない。?f11d15nl=1 で入（既定は切）
if (typeof location !== 'undefined' && /[?&]f11d15nl=1(&|$)/.test(location.search)) {
  d15_tenmokuzan.namedLater = [{ type: 'samurai', team: 1, o: { name: '滝川の組頭 滝川益重' } }];
}
d15_tenmokuzan.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(TANO_WORLD));
// 崩れた滝川勢（team 1）は西の初鹿野へ・谷の外の山へ逃げ切った所で外す（元の戦の fleeOut は武田＝team 1 が東へ逃げる形。11/29 act bot で
//   道の口の新手の崩れかけが日川の北の山へ逃げて行けず、片手千人斬りの段が四百二十秒に延びた）。武田（本人の側）は元と同じく東の奥へ
d15_tenmokuzan.world.fleeOut = (x, z, team) => (team === 1 ? x < -150 || z > 30 || z < -34 : x > 175);
// 戦場を建てる（織田家編の田野と同じ谷・屋敷。柵と物見の井楼は武田＝本人の側）→ 軽い型の setup（武田の組・段）
{ const s0 = d15_tenmokuzan.setup; d15_tenmokuzan.setup = function* (rt) { yield* tanoField(rt, 0); const r = s0.call(this, rt); if (r && typeof r.next === 'function') yield* r; }; }
d15_tenmokuzan.quietWin = true;   // K722③「最後：勝鬨なし。風の音」＝共通の勝ち鬨と勝ちの曲を出さない（K717③ の quietWin・?k717q=0 で前）
// K1325（12/25）：勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(d15_tenmokuzan, { card: ['天目山 武田、滅ぶ', '勝頼・信勝は田野で自刃した'] });
export default d15_tenmokuzan;
