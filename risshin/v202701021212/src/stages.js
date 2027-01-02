// 戦ごとの段階（kaito 10/30）：ミッション1→2→…→最後。右上の札には「今の段階の目的の一行」と「何段階目か」だけを出す（hud_cards.js）。
// 段階は戦の今の流れ（F.step・rt.phase・b_depth の段）から読む。戦の中身（行き先のピン・敵の寄せ）は各戦がそのまま持つので、
// 段階が変わればピンも旗もその段の場所へ移る。点（手柄）は右上に出さない（戦の後の画面だけ。merit.js）。
// at：その段に入った印。数＝F.step がそれ以上 ／ 'ph:名'＝rt.phase ／ 'dp:名'＝b_depth の今の段の phase ／ 関数。一度入った段からは戻らない。
// 最後の段を果たす（tracker.main が true）とミッション達成（手柄 20 点）。
import { K1489 } from './k1489_task.js';
import * as IG from './b_inou_goals.js';
import { GOALS15 as OG15 } from './okehazama/goals.js';
import { ADV_MISSIONS } from './nagashima/adv_missions.js';
const K1211OKE = typeof location === 'undefined' || !/[?&]k1211oke=0(&|$)/.test(location.search);
const s = (n) => (rt) => (rt.flags.step ?? 0) >= n;
const ph = (...names) => (rt) => names.includes(rt.phase);
const dp = (...names) => (rt) => names.includes(rt.flags.dp?.cur?.s?.phase);
const f = (k) => (rt) => !!rt.flags[k];

export const STAGES = {
  // 稲生（kaito 11/1 B 節）：練習 → 先手を崩す → 二の備を退ける → 林美作守を討つ。三つ目の欄は右上の「目標」の札に並べる目標（[字, 済んだか]）
  inou: [
    // 11/10 docs/ino_spec_1109.md：名を呼ばれない足軽。段は右上の一行と同じ字（b_inou_goals.js の INO_GOALS）
    ...IG.INO_STEPS.map((k, i) => [IG.INO_GOALS[k], i ? (rt) => IG.inouStep(rt) >= i : null]),
  ],
  // kaito 11/2 T：義元を探せ → 本陣に迫れ → 義元を討て の三段（幕と大きな旗印は本陣の一か所だけ）
  // 11/3：段の名は場所と行いで言う（AQ1・AR1）。中島砦の先の谷 → 桶狭間山の坂道 → 今川本陣の幕
  // 任務一覧と同じ十段。雨待ち・旗本突破・帰還を別の段として記録し、討取りだけで最終段にしない。
  okehazama: [
    [K1211OKE ? '雨の谷を下り、義元の本陣へ' : '組に合流し、谷の出口へ'],
    [OG15.zenei, (rt) => !!rt.flags.o15?.zeneiT],
    // kaito_play_1211 七：待つだけの段を外す（goals5.js と同じ・?k1211oke=0 で前）
    ...(K1211OKE ? [] : [['谷の出口で下知を待つ', (rt) => !!rt.flags.o15?.zeneiDone]]),
    ['松井の備えを破る', ph('assault')],
    [OG15.nida, (rt) => !!rt.flags.o15?.nidaT],
    [OG15.ii, (rt) => !!rt.flags.o15?.iiT],
    [OG15.saka, (rt) => !!rt.flags.o15?.sakaT],
    ['義元の旗本を破る', f('entered')],
    ['幕の口から今川義元を討つ', f('guardOpened')],
    ['首を持ち、組の旗へ退く', f('victory')],
  ],
  moribe: [['楡俣川の浅瀬を渡り、北岸へ'], ['北岸の畦で斎藤の先手を押し返す', ph('contact', 'hold')], ['長井・日比野の旗本の侍を討つ', ph('press')]],
  // 11/3 AR：場所と行いで書く（一の手は北の口・二の手は西の林の口・三の手は北と西と川の舟。docs/battle_refs/sunomata.md）
  sunomata: [['北の柵の口へ行き、人足を守る'], ['北の柵の口で先手を止める', ph('w1')], ['西の柵で二の手を止める', ph('w2')], ['北と西の柵を守り、寄せ大将を討つ', ph('w3')]],
  // 11/4 BG：場所と行いで書く。③は付け入り（逃げる城兵に続いて七曲りを登る。docs/battle_refs/inabayama.md）
  inabayama: [['井口の町で、印の家に火を放つ'], ['麓の鹿垣で、打って出た斎藤勢を退ける', s(2)], ['逃げる城兵に続き、七曲りを登って大手の木戸へ', s(3)], ['本丸の守りを退け、小屋に合図の火を放つ', s(4)]],
  // 11/4 夜：信長公記の順（申の刻に攻めかかる→日暮れに松明→木戸→打って出た兵に付け入る→夜半に本丸）。docs/battle_refs/mitsukuri.md
  // 11/5 遊んで直す（九1・十1）：右上の①〜⑤（b_mitsukuri.js の MK_GOALS）と同じ字・同じ順の五段にそろえた。
  mitsukuri: [['申の刻、柵の口から三の郭へ攻め上る'], ['日暮れ、三の郭の松明に火を移す', s(2.5)], ['二の丸の木戸へ詰め、掛矢で打つ', s(2.8)],
    ['打って出た城兵を討ち、木戸から二の丸へ入る', (rt) => !!rt.flags.sally || !!rt.flags.gatePass], ['夜半、本丸の城兵を退け、旗を立てる', s(4)]],
  // 11/6 fixc1230（kaito 九1・十1）：右上の①〜⑤（b_okawachi.js の goals5）と同じ字・同じ順。前は四段の別の字で、戦の一行の番号と「①1」「④6」に重なった
  // 12/08 クラウド長 K823（大河内の15分設計の十任務の順）：夜討ちの前に阿坂城・鹿垣の普請・物見・兵糧の荷、封鎖の後に多芸（b_okawachi.js の OK15ORD・?ok15ord=0 で前）
  okawachi: [...(typeof location === 'undefined' || !/[?&]ok15ord=0(&|$)/.test(location.search) ? [
    ['阿坂への道で、逃げ下る城兵を止めよ'], ['南の鹿垣を結い終えよ', (rt) => !!rt.flags.k15Shishi],
    ['坂の角の物見の場で、北畠の物見を払え', (rt) => !!rt.flags.k15Kakoi], ['城へ運ぶ兵糧の荷置き場を焼け', (rt) => !!rt.flags.k15Hyoro]] : []),
    ['搦手の坂下の竹束に付け', (rt) => (rt.flags.day ?? 0) >= 12], ['竹束と搦手の木戸へ寄せよ', (rt) => !!rt.flags.coverReached],
    ['坂の旗で、打って出た城兵を止めよ', (rt) => (rt.flags.step ?? 0) >= 2 && !!rt.flags.gateReached],
    ['追っ手を防ぎ、南の陣へ退け', (rt) => (rt.flags.step ?? 0) >= 3 && !!rt.flags.pushHeld],
    ['南の鹿垣で囲みを保ち、兵糧を断つ', (rt) => (rt.flags.step ?? 0) >= 4 && !!rt.flags.campReached],
    // 12/08 クラウド（K823・大河内の15分設計 M9）：和睦の使者を守る段（b_okawachi.js の OK15M9・?ok15m9=0 で前）
    ...(typeof location === 'undefined' || !/[?&]ok15ord=0(&|$)/.test(location.search) ? [['西の道で、多芸から城へ運ぶ米を止めよ', (rt) => !!rt.flags.k15Tage]] : []),
    ...(typeof location === 'undefined' || !/[?&]ok15m9=0(&|$)/.test(location.search) ? [['和睦の使者を守り、南の陣へ送れ', (rt) => !!rt.flags.k15Waboku]] : [])],
  kanegasaki: [['金ヶ崎の麓の一の備で朝倉の先手を止める'], ['笙の川の橋で騎馬の追手を受ける', s(3)], ['南の狭路で後続を止め、若狭への道へ退く', s(5)]],
  // 11/4：場所と行いを書く（AR1）。「浅井を…討つ」は goal_count が後ろの浅井長政へ端の矢印を出すので、しんがりの組を崩す形に
  // 11/5（check60 X1）：本人がその場所でその隊と槍を合わせた時だけ進む（b_anegawa.js の aneAdvance・ANE_MISSIONS と同じ字）
  // 11/8 夜（15分の構成・docs/oda15_plan_1108.md）：b_anegawa.js の missions と同じ九つ・同じ字。進みは def.missionOf
  // 物差し 12/12 問1：b_anegawa.js の ANE_ROW_TEXT と同じ六つ（?ane9=1 で前の九つ）
  anegawa: (typeof location !== 'undefined' && /[?&]ane9=1(&|$)/.test(location.search) ? ['南岸の物見の高みから、浅井の陣立てを見よ', '瀬を渡って来た浅井の物見を、岸で追い返せ', '渡って来る浅井勢を森の備で迎え撃て', '段を破る磯野員昌の隊を食い止めよ', '浅井勢を信長本陣の前で押し返せ',
    '姉川の浅い瀬を北へ渡れ', '北岸の浅井の殿へ斬り込め', '野村の浅井本陣へ追い討て', '信長の首を狙う遠藤直経を止めよ'] : ['南岸で浅井の陣立てを見て、物見を追い返せ', '渡って来る浅井勢を森の備で迎え撃て', '磯野員昌の隊を、信長本陣の前で押し返せ', '姉川の浅い瀬を北へ渡れ', '北岸の浅井の殿を破り、野村の本陣へ追い討て', '信長の首を狙う遠藤直経を止めよ']).map((t, k) => k ? [t, (rt) => (rt.def.missionOf?.(rt) ?? 0) >= k] : [t]),
  // 11/6 作り直し（kaito BS・十1・三1）：戦の中の一行（b_nodafukushima.js の NODA_STAGE_TEXT）と同じ字の六つ。結果の画面でも言い替えない
  nodafukushima: ['堤の東の端から葦の水路へ下り、野田・福島の砦を見よ', '葦に潜んで撃つ三好の鉄砲を、水路の岸から追い払え', '堤の上で、前田利家の下知を受けよ', '堤の西の井楼へ、内の梯子で登れ', '井楼の上から、福島砦の塀の内へ鉄砲を三度撃ち込め',
    '浅瀬の岸で、打って出た岩成友通の槍を防げ', '竹束の列で、根来・雑賀の鉄砲衆を野田砦の槍から守れ', '春日井堤で、本願寺の門徒を防げ', '信長の本陣へ退き、陣の口を守れ', '江口の渡しへ退け']
    .map((t, k) => k ? [t, (rt) => (rt.def.missionOf?.(rt) ?? 0) >= k] : [t]),   // 11/8 夜：15分の構成（b_nodafukushima.js の missions と同じ十）
  shiga: [['坂本の町口で大軍を迎え撃つ'], ['森可成が討死。宇佐山城へ退く', s(2)], ['囲む大軍を、塀と門から押し返す', s(3)]],
  // 物差し 12/12 問1：b_hiei_mtn.js の HIEI_ROWS と同じ六つ（進みは flags.hrow・一度進んだら戻らない。?hiei13=1 で前の三つ）
  hieizan: typeof location !== 'undefined' && /[?&]hiei13=1(&|$)/.test(location.search) ? [['燃える坂本から、本坂を登る'], ['文殊楼の門を抜ける', s(3)], ['根本中堂の前の僧兵を退ける', (rt) => (rt.flags.step ?? 0) >= 4 || !!rt.flags.deep]]
    : ['坂本から日吉社の鳥居へ進み、僧兵を退ける', '本坂を登り、石段の下の僧兵を退ける', '文殊楼の門を破り、根本中堂の前の僧兵を退ける', '西塔・横川の堂の前の僧兵を退ける', typeof location !== 'undefined' && !/[?&]k0102hk=0(&|$)/.test(location.search) ? '横川の鐘の綱を切り、早鐘を止めよ' : '山の谷々に残る僧兵を退ける', '横川から谷の道へ逃げる僧兵を止める']
      .map((t, k) => k ? [t, (rt) => (rt.def.hieiRow?.(rt) ?? rt.flags.hrow ?? 0) >= k] : [t]),
  // 11/6 fix61（九1・十1）：b_mikatagahara.js の missions と同じ五つ・同じ字。進みは def.missionOf（一度進んだら戻らない）
  mikatagahara: [['平手の持ち場で、北から来る武田の馬を迎えよ'], ...[1, 2, 3, 4].map((k) => [['持ち場で武田の寄せを防げ', '右の森の際で赤備えを受けよ', '南の坂で追手を防げ', '浜松城の口へ退け'][k - 1], (rt) => (rt.def.missionOf?.(rt) ?? 0) >= k])],
  // 11/6 fix3_tonezaka：「崩す」をやめ（三1）、一乗谷の奥の道を⑤に足す（右上の番号を段とそろえる。b_tonezaka.js の TONE_LINE と同じ字）
  // 12/08 15分設計（?tone15old=1 で前）：峠を越えて追い、坂で隊列を整えて締める
  tonezaka: !/[?&]tone15old=1\b/.test(globalThis.location?.search || '') ? [['刀根坂の麓で柴田勢の先頭へ進め'], ['坂の下で河合吉統の殿を突き破れ', s(1)], ['坂の中ほどで山崎吉家の殿を破れ', s(2)], ['刀根坂を越え、逃げる敵を追え', s(3)], ['追撃を止め、刀根坂で列を整えよ', s(7)]] :
    [['坂の下で河合吉統の殿を突き破れ'], ['坂の中ほどで山崎吉家・斎藤龍興の手を突き破れ', s(2)], ['峠口で詫美越後守の殿を追い払え', s(3)], ['一乗谷の城下の道から朝倉の兵を追い払え', s(4)], ['一乗谷の奥の道で朝倉の攻めを防げ', s(6)]],
  odani: [['清水谷を登る'], ['京極丸を奪い、父子を分ける', s(2)], ['小丸の久政を攻める', f('komaAttack')], ['本丸の最後の抵抗を破る', f('honAttack')]],
  // 長島の新しい進行と、右上・結果の目標を同じ八段階にそろえる。
  nagashima: ADV_MISSIONS.map((text, i) => i ? [text, (rt) => (rt.def.missionOf?.(rt) ?? 0) >= i] : [text]),
  shitaragahara: [['大宮前と柳田前の柵で武田の寄せを止める'], ['退き口で馬場信春の殿を討ち破る', ph('pursuit')]],
  echizen: [['観音丸城の木戸を破る'], ['観音丸の郭の守兵を討つ', (rt) => rt.def.missionOf?.(rt) >= 3]],
  // 11/5 check60：信長公記巻八の順（十五日の風雨の昼 → 同夜の府中の夜襲 → 十六日からの山狩り）。大滝寺は言い伝えによる補い。
  //   b_echizen_ikko.js の missions と同じ字（山狩り → 惣門 → 外堂 → 山門 → 本堂 → 奥の院）
  echizen_ikko: [['雨の森と谷筋で、潜む一揆の残党を狩る'], ['十六日の昼、竹束に続き惣門を掛矢で破る', (rt) => rt.def.missionOf?.(rt) >= 1], ['雨の中、惣門の先の外堂を味方と押さえる', (rt) => rt.def.missionOf?.(rt) >= 2], ['その夜、石段の上の山門を掛矢で破る', (rt) => rt.def.missionOf?.(rt) >= 3], ['十七日の朝、本堂を味方と押さえる', (rt) => rt.def.missionOf?.(rt) >= 4], ['奥の院の森で、逃げた一揆を味方と狩り出す', (rt) => rt.def.missionOf?.(rt) >= 5]],
  // 11/7：右上の一行（def.missions）と同じ四つ・同じ番号に（十1）。進みは def.missionOf（一度進んだら戻らない）
  iwamura: [['水晶山の囲みを見回り、岩村城を望む'], ...[1, 2, 3, 4, 5, 6].map((k) => [['麓の兵糧入れを止め、打って出た城方を押し返す', '柵の南と北の篝火を焚け', '柵の口で武田の夜討ちを防げ', '山道を退く武田勢を城の麓まで追え', '城の麓の搦手道の登り口を固めよ', '白旗の使者を、柵の内の信忠様の本陣へ送り届けよ'][k - 1], (rt) => (rt.def.missionOf?.(rt) ?? 0) >= k])],
  // 11/4 p100：場所と行いで書く（AR1・docs/battle_refs/tennoji.md）。籠城 → 後詰の突入 → 合流 → 打って出る → 追撃
  tennoji: [['信長の後詰と、住吉口から天王寺砦へ攻め寄せる'], ['信長に続き、南の門の前の囲みを破る', ph('break')], ['南の門の内で、明智光秀の兵と合流する', ph('fort', 'regroup')], ['南の門を出て、砦の東から北の囲みを討つ', ph('sortie')], ['退く門徒を、大坂の城戸口まで追う', ph('chase')]],
  // 11/6 fixc1753：b_saika.js の SAIKA_LINE と同じ字の①〜⑤（「待て」をやめ、使者を送る⑤まで）
  saika: [['川べりの小旗で、杭を外す組を守れ'], ['中央の口から川を渡り、高岸の下へ付け', s(2)], ['東岸へ退き、竹束の陰で列を組め', s(3)], ['川上・川下の寄せを払い、堤の鉄砲陣を取れ', s(5)], ['雑賀の使者を、佐久間信盛の陣まで送れ', s(6)]],
  // 11/4：場所と行いで書く（AR1。「待つ」だけの段にしない）
  // b_tedorigawa.js の TEDO_GOALS と同じ①〜⑤。南岸の防戦と、最後の退き口を分ける。
  tedorigawa: [['水島の柴田勝家の旗へ集まれ'], ['北岸の篝火で謙信の追手を止めよ', s(2)], ['二本の旗の間の浅瀬を渡れ', s(3)], ['南岸の篝火で渡る味方を守れ', s(4)], ['南の退き口の旗まで退け', f('paceFurikiru')]],
  // 11/3 p100：場所と行いで書く。大手の木戸を打つ → 打って出た兵を土橋で迎え撃つ → 退く兵に続いて門内へ（付け入り・山中城の型）
  // 11/6 fixc1429：右上の①〜⑤は始めから全部並べ、段の中で言い替えない（九1・十1）。b_shigisan.js の SG_GOALS と同じ字。
  shigisan: [['尾根道の伏兵を討ち、大手の木戸へ登る'], ['大手の木戸を掛矢で打つ', s(2)], ['土橋で、打って出た松永勢を討つ', s(3.2)], ['北尾根の下の曲輪を取り、松永屋敷への道を断つ', s(3.5)], ['本丸の南口へ攻め入り、館の前を固める', s(4)]],
  // 11/4 p100：場所と行いで書く（docs/battle_refs/kizugawa.md）。西の大筒 → 甲板の火 → 南と西の乗り口 → 寄せた大将船 → 木津浦へ退かせる（信長公記）
  kizugawa: [['西の船べりの大筒で寄る小早を撃つ'], ['水桶を取り、甲板の焙烙の火を消す', s(2)], ['南と西の乗り口で、乗り移る毛利勢を討つ', s(3)], ['引き付けた毛利の大将船を、西の大筒で撃つ', s(4)], ['甲板の毛利勢を討ち、大筒で兵糧船を止める', s(5)]],
  miki: [
    ['大村道で、荷駄の護衛を討つ'],
    ['平田の木戸で、別所勢を止める', (rt) => rt.def.missionOf?.(rt) >= 1],
    ['大村坂の下で、別所の物見を討つ', s(2)],
    ['大村坂で、別所三太夫の隊を討つ', (rt) => !!rt.flags.omuraGo],
    ['大村坂で、別所甚太夫を自分で討つ', (rt) => !!rt.flags.omuraGo && rt.def.missionOf?.(rt) >= 4],
    ['平田の付城へ戻り、木戸を守れ', s(3)],
    ['平田の蔵で、運び入れた俵を確かめよ', s(4)],
    ['平田の蔵で、城へ退く別所勢を見送れ', f('mkYoin')],
  ],
  // 有岡（11/6）：右上の①〜⑤と同じ時の順（上臈塚の木戸 → 木戸の内 → 侍町の辻 → 辻の守り → 官兵衛）
  arioka: [['上臈塚の木戸へ寄る'], ['木戸の内の番兵を押し出す', s(1)], ['侍町の辻を取る', f('dpA')], ['辻で寄せ返す荒木勢を防ぐ', f('dpC')], ['牢を出た官兵衛を迎える', (rt) => !!rt.flags.ending && rt.tracker?.main === true]],
  iga: [['麓の陣で火消しの組を守り、夜討ちを防げ'], ['陣の口で、林から出る伊賀衆を防げ', s(1.5)], ['南の土橋へ登り、木戸を破る組を守れ', s(2)], ['麓の陣へ退き、夜討ちを防げ', s(2.5)], ['空の主郭と北の曲輪を調べよ', s(3.5)]],
  // 11/8 15分の構成（docs/oda15_plan_1108.md 29・prototype/src/tottori/）
  tottori: [['本陣で秀吉の下知を聞き、城と千代川を見る'], ['千代川の岸で兵糧舟二艘を焼く', (rt) => s(1)(rt) || rt.flags.k15stage === 'bank'], ['川上で俵の列と城の助けを止める', (rt) => rt.flags.k15stage === 'nida' || !!rt.flags.nidaDone], ['柵の口で、打って出た城兵を止める', s(1.5)],   // 01/02 ME0102-a：岸へ移った時・川上から柵の口へ退く時に、右上の札が一つ前のまま 45 秒ずつ残っていた（step が戦いの始まりで初めて進むため）
    ['柵を見回り、夜の寄せを止める', (rt) => rt.flags.k15stage === 'hunger' || !!rt.flags.hungerDone], ['開城の使いを城の木戸まで守る', s(3)]],
  takato: [['物見の土手から高遠城を見る'], ['退く城兵に続き、大手門から三の丸へ入る', (rt) => !!rt.flags.kakoiDone], ['二の丸の土橋を渡り、二の丸の門を破る', f('sanFell')], ['本丸門を破り、本丸の旗を守る', f('niFell')]],
  // 田野本体で実際に進む五段と同じ文・同じ順。未接続の追加場面を目標に混ぜない。
  // 12/26 02:40 UTC クラウド 田野の持ち主（K1497 易しい段を続けない）：一の段（合流）が act bot で三秒で〔済〕になっていた。合流の先の物見を払うまでを一の段にする（?k1226s1=0 で前）
  tano: [['田野へ続く谷道で滝川の先手に合流せよ'], ['谷道の殿と四郎作の下手で武田の侍を退けよ', (rt) => dp('valley', 'oi')(rt) && (rt.flags.dp?.cur?.s?.label !== '武田の物見' || /[?&]k1226s1=0(&|$)/.test(globalThis.location?.search || ''))], ['四郎作の崖道で小宮山友晴の衆を破れ', dp('narrow', 'saka')], ['鳥居畑の柵の口へ攻め込め', dp('fence')], ['土屋昌恒の衆を退け、勝頼の最期を見届けよ', dp('tano')]],
  // 右上の目標は段四つ＋討つ数一つ（goals5.js は五つまで。六段だと始めの表門・本堂が落ちて、門で戦う時に「御殿」が今の目標に出ていた）
  // 岩石城（山中城の型）：大手の坂 → 門から打って出た城兵を迎え撃つ → 退く城兵を追って門の内へ（付け入り）→ 本丸の熊井越中守
  t07_ganjaku: [['大手の坂を登り、二の丸の門の前へ出る'], ['門から打って出た秋月勢を坂で迎え撃つ', (rt) => (rt.flags.stage || 0) >= 2], ['退く秋月勢を追い、二の丸の門を抜けて城内へ入る', (rt) => (rt.flags.stage || 0) >= 3], ['本丸へ攻め入り、熊井越中守を討つ', (rt) => (rt.flags.stage || 0) >= 4]],
  honnoji: [['夜明け前の境内を見回る'], ['表門で明智勢を押し返す', (rt) => !!rt.flags.shizukaDone], ['表庭で森蘭丸と踏み止まる', (rt) => rt.flags.k15stage === 'omote' || !!rt.flags.omoteDone], ['本堂から御殿の奥へ上様を守る', ph('hondo', 'kyoto', 'move', 'goten')], ['御殿の広間で、上様と並んで戦う', (rt) => rt.flags.k15stage === 'saigo' || !!rt.flags.saigoDone], ['裏門を出て、西の通りを落ちる', (rt) => !rt.G.lord && (rt.flags.k15stage === 'uradori' || !!rt.flags.uradoriDone)], ['二条御所の西の門を守る', (rt) => !rt.G.lord && ph('nijo', 'defend')(rt)], ['北の木戸を抜け、使者の家へ走る', (rt) => !rt.G.lord && ph('escape', 'shisha')(rt)]],
};

// 倒す数（kaito 11/2 O）：段（四つ目の欄）や目標（三つ目の欄）に (rt) => [倒した数, 倒す数] を持たせると、札の今の目標に「（12／30）」と出す。
//   数は段が進む判定と同じ物から数える（判定の数に届けば段が進む）。数でない段（行き着く・守る）は持たせない。
//   各戦の数は KILLS[戦][段の番号]（下か戦のファイルで足す）。無い段で b_depth の激突（fight）が進んでいれば、その寄せの数を出す。
export const KILLS = {};
export const liveIn = (list) => (list || []).reduce((n, g) => n + (g ? g.units.reduce((m, u) => m + (u.alive && !u.gone ? 1 : 0), 0) : 0), 0);
// 組 list が「残り keep 人以下」で崩れる時の [倒した数, 倒す数]。total は始めの人数（無ければ今の units の数）
export function downTo(list, keep, total) {
  const gs = (list || []).filter(Boolean);
  if (!gs.length) return null;
  const n0 = total ?? gs.reduce((n, g) => n + g.units.length, 0);
  const need = Math.max(1, n0 - Math.floor(keep));
  return [Math.max(0, Math.min(need, n0 - liveIn(gs))), need];
}
// 始め n0 人のうち、残り left 人が keep 人以下になれば進む段の [倒した数, 倒す数]（left は戦の判定と同じ数え方で渡す）
export function cut(n0, left, keep = 0) {
  if (!(n0 > 0)) return null;
  const need = Math.max(1, Math.round(n0) - Math.floor(keep));
  return [Math.max(0, Math.min(need, Math.round(n0) - left)), need];
}
// 組 list の全部が崩れる時の [倒した数, 倒す数]。戦の判定と同じ物差しで数える：
//   live＝まだ戦う兵（戦の判定の「立っている者」と同じにする）／ off＝その組を崩れたとみなす（退いた・二人以下など。崩れた組は全員を倒した数に入れる）
export const standing = (u) => u.alive && !u.dying && !u.gone && !u.fleeing && !u.woundOut && !u.evacuatedWound && !u.noTarget;
export function broke(list, live = standing, off = null) {
  const gs = (list || []).filter(Boolean);
  if (!gs.length) return null;
  let down = 0, n = 0;
  for (const g of gs) {
    const out = g.routed || g.count === 0 || !g.units.some(live) || !!off?.(g);
    for (const u of g.units) { n++; if (out || !live(u)) down++; }
  }
  return [down, n];
}
// b_depth の激突：二人以下・逃げた組は崩れたとみなす（b_depth.js の spent と同じ）
const dpGone = (g) => !g || g.count <= 2 || g.routed || g.units.every((u) => !u.alive || u.fleeing);
function dpCount(rt) {
  const C = rt.flags.dp?.on && rt.flags.dp.cur;
  if (K1489 && (C?.k89 || rt.retryOpen && rt.flags?.k1501End)) return null;   // K1489：段の数は本人の働きだけ（右上の帯が出す）
  // まだ来る寄せ（later）が残る間は出さない（来る数は寄せを出す時まで決まらない。数が揃っても段が進まない札にしない）
  if (!C || !C.s?.killAll || !C.groups?.length || C.later?.length) return null;
  let down = 0, left = 0;
  for (const g of C.groups) {
    if (dpGone(g)) { down += g.units.length; continue; }
    for (const u of g.units) if (u.alive && !u.dying && !u.evacuatedWound) left++; else down++;
  }
  return [down, down + left];
}
// 11/13 K186 kaito 11/9「分母（何人中）が増えない・決めたら変えない」：最初に見せた分母は同じ札の間は変えない。
//   新手で倒す数が増えた時は討った割合を分母に掛けて見せる（満ちた時に d／d）。見せる数は戻さない
const denMemo = new WeakMap();
function countOf(fn, rt, key) {
  let c = null;
  try { c = fn?.(rt); } catch (e) { c = null; }
  if (!(c && c[1] > 0 && Number.isFinite(c[0]))) return null;
  const r0 = Math.max(0, Math.min(c[1], Math.round(c[0]))), r1 = Math.round(c[1]);
  if (key == null || !rt || typeof rt !== 'object') return [r0, r1];
  let m = denMemo.get(rt);
  if (!m) denMemo.set(rt, (m = new Map()));
  // 11/14 K186 クラウドか：同じ段の中で任務の一行（倒す相手）が替わったら新しい札として分母を決め直す。
  //   設楽原は段0の間に真田・山県・柳田前と相手が替わるのに最初の31で固め、6分「29／31」のまま止まって見えた（act bot）
  const tag = (rt.objectives || []).filter((o) => o.kind === 'main' && !o.state).map((o) => o.text).join('|');
  let M = m.get(key);
  if (M && M.tag !== tag) M = null;
  if (!M) m.set(key, (M = { d: r1, k: 0, tag }));
  const k = r0 >= r1 ? M.d : Math.min(M.d - 1, Math.floor(r0 * M.d / r1));
  M.k = Math.max(M.k, k);
  return [M.k, M.d];
}

// 段の無い戦（右上が任務の一行だけ）の倒す数：KILLS[戦] が関数ならそれ、無ければ b_depth の激突
export function killNow(rt) {
  const k = rt && !rt.over && !rt.def?.town && !rt.def?.dojo ? KILLS[rt.def?.key] : false;
  if (k === false) return null;
  return (typeof k === 'function' ? countOf(k, rt, 'kill') : null) || dpCount(rt);
}

// 織田家編の倒す数（段の番号 → 数）。戦ごとの「崩れた」の物差し（各戦の gone・spent）に合わせた兵の数え方で数える
const cnt = (u) => u.alive && !u.dying && !u.evacuatedWound;                         // 組の count と同じ（皆倒れるか退けば崩れた）
const fit = (u) => u.alive && !u.fleeing && !u.woundOut;                              // 逃げた・深手の者は数えない
const fitT = (u) => fit(u) && !u.gone && !u.noTarget;
Object.assign(KILLS, {
  sunomata: {
    1: (rt) => broke([rt.flags.W1, rt.flags.W1b], (u) => fitT(u) && !u.dying),
    2: (rt) => broke([rt.flags.W2], (u) => fitT(u) && !u.dying),
    3: false,
  },
  inabayama: { 1: (rt) => (rt.flags.step === 2 ? broke([rt.flags.ote, rt.flags.ote2], cnt) : null) },
  anegawa: { 0: false, 1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false, 8: false },   // 11/5：段は倒した数で進めない（X1）。数は出さない
  nodafukushima: { 5: (rt) => (rt.flags.step === 2 && rt.flags.sally ? broke([rt.flags.sally], cnt) : null) },
  hieizan: { 1: (rt) => { const F = rt.flags; return F.step === 3 && !F.deep ? broke([F.gosei, F.gosei2], (u) => fitT(u) && !u.invuln) : null; } },
  tonezaka: {
    0: (rt) => (rt.flags.step === 1 ? broke([rt.flags.r1, rt.flags.r1b], (u) => fitT(u) && !u.dying && !u.evacuatedWound) : null),
    1: (rt) => (rt.flags.step === 2 ? broke([rt.flags.r2, rt.flags.r3, rt.flags.r2c, rt.flags.r3c], (u) => fitT(u) && !u.dying && !u.evacuatedWound) : null),
  },
  tennoji: { 3: (rt) => (rt.flags.step === 3 ? broke(rt.flags.last, fit) : null) },
  // 田野は b_tano.js の段（谷道・崖道・柵の口は今の段の守兵、屋敷の奥は守兵の全部）が皆崩れて進む
  tano: (rt) => {
    const F = rt.flags, C = F.dp?.on && F.dp.cur, ph = C?.s?.phase, live = (u) => fit(u) && !u.gone && !u.dying && !u.noTarget && !u.isStruct && !u.group?.civ;
    if (ph === 'valley' || ph === 'narrow' || ph === 'saka' || ph === 'fence' || ph === 'oi') return broke(C.groups, live);   // saka＝鳥居畑の坂（11/18 クラウド k365-26）
    // 屋敷の守兵だけで数を満たさず、本体の⑤と同じく三人の最期まで待つ。
    // 終幕では dp.on が下りるため、その間も見届けの進み具合を保つ。
    if (ph !== 'tano' && !F.lastView) return null;
    const count = broke(F.defenders, live), principals = F.principals?.units.length || 0;
    if (!count) return null;
    return [count[0] + (F.principalsDead ? principals : 0), count[1] + principals];
  },
});

const memo = new WeakMap(), doneMemo = new WeakMap();
// 段階は戻らない覚え（memo）で写しの外なので、やり直しで戻した戦では写しを取った時の段へ合わせ直す（battle_retry.js）
export const stageMark = (rt) => memo.get(rt);
export function stageRewind(rt, i) { if (i === undefined) memo.delete(rt); else memo.set(rt, i); }
// 今の段階 { i, n, line }。段階の無い戦は null
export function stageNow(rt) {
  // 12/12 稲生の友達の声（inou/k1212.js）：戦が自分の段の表（def.stagesOverride）を持つ時はそれを使う
  const list = rt && !rt.def?.town && !rt.def?.dojo && (rt.def?.stagesOverride || STAGES[rt.def?.key]);
  if (!list) return null;
  let i = memo.get(rt) ?? 0;
  if (rt.over && rt.tracker?.main === true) i = list.length - 1;
  else for (let k = list.length - 1; k > i; k--) { const at = list[k][1]; let ok = false; try { ok = !!at?.(rt); } catch (e) { ok = false; } if (ok) { i = k; break; } }
  memo.set(rt, i);
  // 目標の札（hud_goals.js）：段の三つ目の欄。無い段は段の一行を一つの目標にする。一度済んだ目標は戻さない
  let seen = doneMemo.get(rt);
  if (!seen) doneMemo.set(rt, (seen = new Set()));
  const goals = (list[i][2] || [[list[i][0], (q) => q.over && q.tracker?.main === true]]).map(([text, at, cnt], j) => {
    const k = i + ':' + j;
    if (!seen.has(k)) { let ok = false; try { ok = !!at?.(rt); } catch (e) { ok = false; } if (ok) seen.add(k); }
    return { text, done: seen.has(k), count: cnt && !seen.has(k) && !rt.over ? countOf(cnt, rt, 'g' + k) : null };
  });
  // 段の倒す数は、まだ済んでいない最後の目標（段の締め）に付ける
  const K = KILLS[rt.def.key];
  const own = list[i][3] ?? (typeof K === 'function' ? K : K?.[i]);   // false＝数を出さない段。関数の KILLS は段を問わず呼ぶ（null なら b_depth の激突を見る）
  const count = rt.over || own === false ? null : (own ? countOf(own, rt, 's' + i) : null) || dpCount(rt);
  if (count) { const g = [...goals].reverse().find((q) => !q.done && !q.count); if (g) g.count = count; }
  // 数が満ちた目標は ✓ にする（行き着く・合図を待つ間も「崩した」と分かる）。寄せが増えて数が戻れば外す
  for (const g of goals) if (g.count && g.count[0] >= g.count[1]) { g.done = true; g.count = null; }
  return { i, n: list.length, line: list[i][0], goals, count };
}
