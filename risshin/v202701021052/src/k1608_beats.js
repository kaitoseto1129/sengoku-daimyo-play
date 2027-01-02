// K1608（kaito 11/14 K306「漫画くらい濃く」・12/23「全戦で場面を足す」・表 docs/k306_scenes_61.md）：織田の薄い戦に、今ある任務の段の中へ場面を足す。
//   既定で（?k1608=0 で前）scene_beats.js の sceneBeats が def.beats の後ろに足す。任務の段（印）は増やさない・字の札は出さない。
//   型は volley（遠くの一斉の音と煙）・rout（討つ段の後だけ）・say（台詞）。小勢を出す skirmish は使わない（逃げた者を消す所が映る兵に触れうる）。紙 docs/specs/k1608_oda_1227.md
import { aheadOf, inStage } from './scene_beats.js';
import { battleDialogueMuted, battleSpeechAllowed } from './speech_clean.js';
import { showSub } from './sound_k782.js';
export const K1608 = () => typeof location === 'undefined' || !/[?&]k1608=0(&|$)/.test(location.search);   // 12/30 既定入り（kaito 12/23「全戦で場面を足す」）。?k1608=0 で前
import { isEn, addEn } from './i18n.js';
// K516：英語の時だけ、場面の台詞の表を読む（日本語の時は読まない）
if (isEn() && K1608()) import('./i18n_k1608.js').then((m) => addEn(m.default)).catch(() => {});

// scene_beats.js と互いに読み合うので、表は初めて要る時に作る（読み込みの順で inStage がまだ無い時に作らない）
let T = null;
// 段の番号（missionOf）の無い戦：戦の旗（flags）が成り立ってから sec 秒の時（key ごとに初めて成り立った時刻を持つ）
const after = (key, cond, sec) => (rt) => { if (!cond(rt)) return false; const W = rt.flags._k1608t || (rt.flags._k1608t = {}); if (W[key] == null) W[key] = rt.t; return rt.t - W[key] >= sec; };
const stp = (rt) => rt.flags.step ?? 0;
// 12/30：段の番号 rt.flags.step が n 以上になってから sec 秒／旗 k が立ってから sec 秒（k が空なら戦の始めから）
const st = (n, sec) => after('s' + n, (rt) => stp(rt) >= n, sec);
const fl = (k, sec) => after('f' + k, (rt) => !k || !!rt.flags[k], sec);
export function k1608Beats(id) { if (!T) T = table(); return (T[id] || []).map((b) => (b.k1608 ? b : Object.assign(b, { k1608: true }))); }
// 12/27 F73：表の行の台詞は、字幕の無い戦と同じ字幕の箱（sound_k782 の showSub）へ出す。
//   台詞の札のある戦（def.battleDialogue など・佐和山・関ヶ原・田野・小谷 ほか）では rt.say が hud.say の待ち列へ積み、
//   横画面（compact-battle）は読む札が任務の一枚だけ（hud_notices の limit=1）なので room(70) が通らず、列が七つで詰まって一行も出なかった。
//   遠い将の声は relaySpeech が使番へ回して消えていた（佐和山の小早川）。表の台詞はその場の見せ場なので、声と字幕を直に出す。
export function k1608Say(rt, who, text) {
  if (battleDialogueMuted(rt)) return rt.say(who, text, 3);
  if (!who || !text || rt.over || !battleSpeechAllowed(rt, who, text, undefined, true)) return;
  rt.warSpeech?.line?.(who, text);
  showSub(rt, who, text);
}
const table = () => ({
  // 金ヶ崎の退き口：足りない型＝物見・陣の取り合い・崩れ。missionOf：0＝持ち場へ・1＝着いた・2＝守る・4＝退く途中
  kanegasaki: [
    { kind: 'volley', when: inStage(0, 6), at: (rt) => aheadOf(rt, 75, 20),   // 物見：峠の方から朝倉の鉄砲が一つ鳴る
      say: [['物見', '木ノ芽峠より朝倉の先手、旗が見えまする！', 0.6], ['木下藤吉郎', '数を数えよ。偽の旗に騙されるでないぞ', 3.6]] },
    { kind: 'volley', when: inStage(2, 18), at: (rt) => aheadOf(rt, 55, -15),   // 陣の取り合い：林から朝倉の鉄砲が柵を探る
      say: [['組頭', '左の林から撃ってくる！柵の陰へ寄れ', 0.5]] },
    { kind: 'rout', r: 40, chase: false, when: inStage(4, 10),   // 崩れ：退く途中、追手が鉄砲に怯んで足を止める（追わない）
      say: [['足軽', '追手が怯んだ！今のうちに退け', 0.3], ['明智光秀', '振り返るな。殿は我らが持つ', 3.2]] },
  ],
  // 姉川：足りない型＝前夜・支度・崩れ・退き口・戻り。missionOf（ANE_ROWS の行）：0＝南岸の物見・1＝森可成の備・2＝磯野を押し返す・3＝瀬を渡る・4＝北岸を追い討つ・5＝遠藤直経
  anegawa: [
    { kind: 'volley', when: inStage(0, 5), at: (rt) => aheadOf(rt, 80, -25),   // 支度：夜明けに北岸で浅井の物見が一つ撃つ（物見同士の小競り合いで戦端が開く）
      say: [['組頭', '夜が明けるぞ。槍の穂先を揃えよ', 0.4], ['足軽', '川向こうに浅井の旗……いつの間に', 3.4]] },
    { kind: 'rout', r: 30, chase: true, when: (rt) => { const S = rt.flags._beats; return !!S && (S.m === 3 || S.m === 4) && rt.t - S.mT >= 2; },   // 崩れ：磯野を押し返した後（瀬を渡る段は数秒で過ぎるので、渡る段か北岸の段に入って二秒）、近くの浅井勢が崩れ、味方が背へ掛かる（30m の内だけ・北岸の殿の段を早く済ませない）
      say: [['組頭', '浅井の備が崩れた！瀬を渡って追え', 0.3]] },
  ],
  // 刀根坂：足りない型＝前夜・支度・物見・陣の取り合い・崩れ。missionOf：0＝寄る・待つ・1＝目の前の敵・2＝進む・3＝着いた
  tonezaka: [
    { kind: 'volley', when: inStage(0, 4), at: (rt) => aheadOf(rt, 90, 0), sound: 'arrowRain',   // 前夜：嵐の夜、大嶽が落ちた知らせ（雨で鉄砲は撃てず、遠くで弓の音だけ）
      say: [['組頭', '大嶽が落ちた。朝倉は陣を払うぞ、遅れるな', 0.4], ['足軽', 'この雨では火縄が湿る……槍で行くしかねえ', 3.6]] },
    { kind: 'volley', when: inStage(2, 10), at: (rt) => aheadOf(rt, 60, 15), sound: 'arrowRain',   // 物見・陣の取り合い：坂の上の朝倉の殿が矢を射かける
      say: [['物見', '刀根坂の上に朝倉の殿！坂を取られる前に駆け上がれ', 0.5]] },
    { kind: 'rout', r: 40, chase: true, when: inStage(2, 40),   // 崩れ：進む段に入って四十秒、坂の途中に残った朝倉勢が崩れ、味方が追う（着いた段は遊び手が来ない事があるので進む段に）
      say: [['組頭', '朝倉が崩れた！逃がすな、追え', 0.3]] },
  ],
  // 雑賀：足りない型＝前夜・支度・物見・小競り合い・本戦・崩れ・追い討ち（崩れ・追い討ちは和議の筋なので入れない）。missionOf：0＝杭を外す組を守る・1＝渡り口・2＝竹束で列・3＝堤の鉄砲陣・4＝使者を送る
  saika: [
    { kind: 'volley', when: inStage(0, 10), at: (rt) => aheadOf(rt, 85, 20),   // 物見：対岸の高岸から雑賀の鉄砲が一つ鳴る
      say: [['物見', '対岸の高岸に八咫烏の旗！雑賀の鉄砲衆にござる', 0.5], ['組頭', '川底に杭と壺が沈めてある。足もとを見よ', 3.8]] },
    { kind: 'volley', when: inStage(2, 15), at: (rt) => aheadOf(rt, 50, -10),   // 本戦：竹束の列に雑賀の撃ち手が玉込めと撃ち手を替わって撃ち続ける
      say: [['組頭', '撃ち手と玉込めを分けておる。間の切れ目に竹束を進めよ', 0.4]] },
    { kind: 'volley', when: inStage(4, 30), at: (rt) => aheadOf(rt, 85, 12), say: [['足軽', '雑賀の鉄砲は退いても撃ってくる。気を抜くな', 0.4]] },
  ],
  // 稲葉山：足りない型＝物見・小競り合い・本戦・追い討ち。missionOf：0＝寄る・1＝城下の火・2＝大手・3＝搦手（裏道）・4＝本丸・5＝終わり
  inabayama: [
    { kind: 'volley', when: (rt) => { const S = rt.flags._beats; return !!S && S.m <= 1 && S.m >= 0 && rt.t - S.mT >= 2; }, at: (rt) => aheadOf(rt, 90, 20),   // 物見：山の上の城から鉄砲が一つ、下を窺う（寄る段は短いので、寄る段か城下の火の段に入って二秒）
      say: [['物見', '金華山の上に斎藤の旗。城の兵が下を窺っておりまする', 0.5]] },
    { kind: 'volley', when: inStage(2, 25), at: (rt) => aheadOf(rt, 45, -12),   // 本戦：大手の上から鉄砲の一斉
      say: [['組頭', '大手の上から撃ってくる！楯を前へ、間を詰めよ', 0.4]] },
  ],
  // 設楽原：足りない型＝前夜・支度・崩れ・追い討ち。missionOf：0＝始め・1＝柵の内・2＝柵が破られる・3＝押し返す・4＝退き口・5＝その後
  shitaragahara: [
    { kind: 'volley', when: inStage(1, 6), at: (rt) => aheadOf(rt, 70, 0),   // 支度：柵の内で鉄砲衆が試し撃ち
      say: [['組頭', '柵の内で玉を込めよ。撃ち手を替えて切らすでないぞ', 0.4], ['足軽', '向こうの丘に武田菱……来るぞ', 3.6]] },
    { kind: 'rout', r: 40, chase: true, when: inStage(5, 10),   // 崩れ・追い討ち：退き口の殿が破れた後、近くの武田勢が崩れ、味方が追う
      say: [['組頭', '武田が崩れた！追い討てい！', 0.3]] },
  ],
  // 信貴山：足りない型＝前夜・支度・物見・崩れ・追い討ち・退き口・戻り（今ある beats は鉄砲の一斉と北尾根の崩れ）。missionOf：0＝寄る・1＝門・2＝二の門・3＝城の内・4＝本丸と天主
  shigisan: [
    { kind: 'volley', when: inStage(0, 10), at: (rt) => aheadOf(rt, 95, -20),   // 前夜：山の上の篝火から鉄砲が一つ
      say: [['組頭', '信貴山の上に松永の篝火……夜攻めになるぞ', 0.4], ['足軽', '大仏殿を焼いた松永じゃ。何をしてくるか分からん', 3.6]] },
    { kind: 'volley', when: inStage(2, 10), at: (rt) => aheadOf(rt, 50, 15),   // 物見：北の尾根の曲輪から鉄砲
      say: [['物見', '北の尾根から鉄砲！曲輪に兵が詰めておりまする', 0.4]] },
    { kind: 'say', when: inStage(4, 12), say: [['足軽', '天守にまだ松永の旗じゃ。弾正は降る気が無いぞ', 0.4]] },
  ],
  // 有岡：足りない型＝前夜・支度・物見・小競り合い・本戦・崩れ・追い討ち・退き口・戻り（今ある beats あり）。missionOf：0＝寄る・1＝惣構え・2＝岸の砦・3＝上臈塚・4＝終わり
  arioka: [
    { kind: 'volley', when: inStage(0, 8), at: (rt) => aheadOf(rt, 85, 15),   // 物見：惣構えの櫓から荒木の鉄砲
      say: [['物見', '有岡の惣構えに荒木の鉄砲衆、櫓に詰めておりまする', 0.5]] },
    { kind: 'volley', when: inStage(1, 20), at: (rt) => aheadOf(rt, 55, -15),   // 本戦：一年籠った城から最後の一斉
      say: [['組頭', '一年も籠った城じゃ。内は飢えておる、押せば崩れるぞ', 0.4]] },
    { kind: 'say', when: inStage(3, 10), say: [['足軽', '村重はとうに城を抜けたという噂じゃ', 0.4]] },
  ],
  // 田野：足りない型＝前夜・支度・物見・崩れ・追い討ち。missionOf：0＝滝川の先手に合流・1＝谷道の殿・2＝四郎作の崖道・3＝鳥居畑・4＝土屋昌恒と最期
  tano: [
    { kind: 'volley', when: inStage(0, 5), at: (rt) => aheadOf(rt, 90, 10), sound: 'arrowRain',   // 前夜・支度：追われる武田の様子を聞く
      say: [['組頭', '新府は焼け、小山田にも見捨てられた……武田はもう追われる者じゃ', 0.4]] },
    { kind: 'volley', when: inStage(1, 12), at: (rt) => aheadOf(rt, 55, -10), sound: 'arrowRain',   // 物見：谷の上から武田の弓
      say: [['物見', '谷の上に武田の弓！崖の縁に寄るな', 0.4]] },
    { kind: 'say', when: inStage(2, 60),   // 追い討ちの前触れ（兵は動かさない）。崖道の段に入って六十秒（鳥居畑の段は遊び手が来ない事がある）
      say: [['足軽', '勝頼の御台所もおられると聞く……天目山へ逃げる気じゃ', 0.3]] },
  ],
  // 越前・大滝寺の山狩り：足りない型＝物見・陣の取り合い・小競り合い・崩れ・追い討ち・退き口・戻り。missionOf：0＝山狩り・1＝惣門・2＝外堂・3＝山門・4＝本堂・5＝奥の院
  echizen_ikko: [
    { kind: 'volley', when: inStage(0, 8), at: (rt) => aheadOf(rt, 85, 15),   // 物見：谷の上の寺から一揆の鉄砲
      say: [['物見', '谷の上の寺に一揆の篝火。鐘を鳴らして人を集めておりまする', 0.5]] },
    { kind: 'volley', when: inStage(2, 10), at: (rt) => aheadOf(rt, 50, -12),   // 陣の取り合い：外堂の陰から門徒が撃つ
      say: [['組頭', '外堂の陰から門徒が撃ってくる。竹束を前へ出せ', 0.4]] },
  ],
  // 岩村：足りない型＝物見（今ある beats あり）。寄る段か次の段に入って五秒
  iwamura: [
    { kind: 'volley', when: (rt) => { const S = rt.flags._beats; return !!S && S.m >= 0 && S.m <= 1 && rt.t - S.mT >= 5; }, at: (rt) => aheadOf(rt, 95, 0),   // 物見：霧の山城から鉄砲が一つ
      say: [['物見', '霧の向こうに岩村の段々の石垣……城は高うござる', 0.5]] },
  ],
  // 手取川：足りない型＝物見。missionOf：0＝柴田の陣・1〜4＝川を渡る・退く
  tedorigawa: [
    { kind: 'volley', when: (rt) => { const S = rt.flags._beats; return !!S && S.m >= 0 && S.m <= 1 && rt.t - S.mT >= 3; }, at: (rt) => aheadOf(rt, 90, -15), sound: 'arrowRain',   // 物見：雨の夜、川向こうから上杉の弓（火縄は湿る）。柴田の陣の段は短いので、段 0 か 1 に入って三秒
      say: [['物見', '雨の向こうに上杉の旗……川の水が増えておりまする', 0.5]] },
  ],
  // 箕作：足りない型＝物見・小競り合い・追い討ち。段の番号は無く flags.step（0＝柵の口・2.5＝松明・2.8＝二の丸の木戸・4＝本丸）
  mitsukuri: [
    { kind: 'volley', when: after('mi0', (rt) => stp(rt) < 1, 6), at: (rt) => aheadOf(rt, 85, 15),   // 物見：三の郭から六角の鉄砲
      say: [['物見', '箕作の三の郭に六角の鉄砲衆。日のあるうちは近寄れませぬ', 0.5]] },
    { kind: 'volley', when: after('mi1', (rt) => stp(rt) >= 2 || rt.t > 200, 10), at: (rt) => aheadOf(rt, 60, -10), sound: 'arrowRain',   // 小競り合い：日暮れの郭から矢（遊び手は 2 の段で長く留まるので 2 に入って十秒）
      say: [['組頭', '松明を移せ。夜攻めじゃ、声を立てるな', 0.4]] },
    { kind: 'say', when: after('mi2', (rt) => stp(rt) >= 2 || rt.t > 300, 120),   // 追い討ちの前触れ（台詞だけ・2 の段に入って二分）
      say: [['足軽', '箕作が落ちれば、観音寺城の六角も逃げ出すぞ', 0.3]] },
  ],
  // 比叡山：足りない型＝前夜・支度・物見・本戦・崩れ・追い討ち。段の番号は無く flags.hrow（0＝坂本・1＝本坂・2＝文殊楼と根本中堂・3〜5＝その先）
  hieizan: [
    { kind: 'volley', when: after('hi0', (rt) => (rt.flags.hrow || 0) === 0, 5), at: (rt) => aheadOf(rt, 90, 0),   // 前夜：坂本の町が燃え、山の上で鉄砲が一つ
      say: [['組頭', '坂本の町に火が……山の上まで焼くおつもりか', 0.4]] },
    { kind: 'volley', when: after('hi1', (rt) => (rt.flags.hrow || 0) >= 2, 15), at: (rt) => aheadOf(rt, 55, 12),   // 物見・本戦：根本中堂の前に僧兵が集まる
      say: [['物見', '根本中堂の前に僧兵が集まっておりまする！', 0.4]] },
  ],
  // 高遠：足りない型＝前夜・支度・小競り合い・崩れ・追い討ち。段の番号は無く flags（kakoiDone＝囲み済み・sanFell＝三の丸落ち・niFell＝二の丸落ち）
  takato: [
    { kind: 'volley', when: after('ta0', (rt) => !rt.flags.kakoiDone, 5), at: (rt) => aheadOf(rt, 95, 10),   // 前夜：城から鉄砲が一つ
      say: [['物見', '高遠の城に仁科五郎の旗。降れという使いを追い返したそうな', 0.5]] },
    { kind: 'volley', when: after('ta1', (rt) => !rt.flags.sanFell, 60), at: (rt) => aheadOf(rt, 55, -12),   // 小競り合い（三の丸を攻める間・始めから六十秒・三の丸が落ちる前）：三の丸の塀の上から鉄砲
      say: [['組頭', '三の丸の塀の上から撃ってくる！楯を上げよ', 0.4]] },
    { kind: 'rout', r: 35, chase: true, when: after('ta2', (rt) => !!rt.flags.sanFell, 5),   // 崩れ・追い討ち：三の丸が落ちた後、近くの城兵が崩れ、味方が追う
      say: [['組頭', '三の丸の兵が崩れた！二の丸へ追え', 0.3]] },
    { kind: 'say', when: after('ta3', (rt) => !!rt.flags.niFell, 10),   // 本丸の前の一言（台詞だけ）
      say: [['足軽', '仁科様は最後まで城を出ぬ気じゃ……', 0.3]] },
  ],
  // 越前・木ノ芽峠：足りない型＝前夜・支度・物見ほか。missionOf：0＝始め・1〜＝木戸と郭
  echizen: [
    { kind: 'volley', when: (rt) => { const S = rt.flags._beats; return !!S && S.m >= 0 && S.m <= 1 && rt.t - S.mT >= 4; }, at: (rt) => aheadOf(rt, 90, 0),   // 物見：峠の観音丸城から一揆の鉄砲
      say: [['物見', '峠の上の観音丸に一揆の旗。木戸を固めておりまする', 0.5]] },
  ],
  // ── 12/27 クラウド F73：豊臣・徳川（段・兵は増やさない。表の数え直しで 8 任務に届かない三戦。紙 docs/status/f73_d15_1219.md 八十五）
  // 道明寺：本の種 jousai_ge「霧の中で物見の鉄砲を撃ち、音で敵の位置を知る始まり」。①の前の霧の待ち（begin の前）に小松山の腹から三度
  k13_domyoji: [
    { kind: 'volley', when: (rt) => !rt.flags.begun && !rt.flags.ending && rt.t >= 6, at: (rt) => aheadOf(rt, 70, -8) },
    { kind: 'volley', when: (rt) => !rt.flags.begun && !rt.flags.ending && rt.t >= 10, at: (rt) => aheadOf(rt, 75, 6) },
    { kind: 'volley', when: (rt) => !rt.flags.begun && !rt.flags.ending && rt.t >= 12.8, at: (rt) => aheadOf(rt, 70, 0),
      say: [['水野勝成', '霧で姿は見えぬが、鉄砲の音と煙は小松山の腹からじゃ。あそこに後藤の敵勢がおる', 1.7]] },
  ],
  // 佐和山：足りない型＝支度・小競り合い。①の始まりに小早川の鉄砲衆が大手の櫓へ放ち、櫓の石田が撃ち返す
  k07_sawayama: [
    { kind: 'volley', when: (rt) => rt.flags.begun && !rt.flags.ending && rt.t - (rt.flags.t0 || 0) >= 2.5, at: (rt) => aheadOf(rt, 14, 8),
      say: [['小早川秀秋', '大手の櫓へ放て！　竹束を前へ出せ', 0.2]] },
    { kind: 'volley', when: (rt) => rt.flags.begun && !rt.flags.ending && rt.t - (rt.flags.t0 || 0) >= 6, at: (rt) => aheadOf(rt, 55, 0),
      say: [['石田正澄', '金吾が来たか。寝返り者に城門を越させるな、放て！', 0.4]] },
  ],
  // 太田城：足りない型＝物見。①（toyo15 の段 1）の六秒に、城の塀の上の雑賀の物見が築堤の場を見つけて合図の鉄砲を撃つ（続く打って出の訳）
  t04b_ota: [
    { kind: 'volley', when: (rt) => rt.flags.step === 1 && rt.t - (rt.flags.stepT || 0) >= 6, at: (rt) => aheadOf(rt, 45, 0),
      say: [['羽柴秀長', '塀の上に雑賀の物見じゃ。合図の鉄砲を撃ちおった。城門から打って出て来るぞ', 0.6]] },
    { kind: 'say', when: st(3, 8), say: [['足軽', '堤の内は海のようじゃ。城が浮いて見える', 0.4]] },
    { kind: 'volley', when: st(4, 12), at: (rt) => aheadOf(rt, 70, 14), say: [['組頭', '舟から撃ってくる。堤の上で身を低くせよ', 0.4]] },
  ],
  // ── 12/30 b11：表（docs/k306_scenes_61.md）の残り 33 場面。型は volley（遠い一斉の音）と say（台詞）だけ＝兵・任務の段・札は増えない
  t04a_sengokubori: [
    { kind: 'volley', when: st(1, 8), at: (rt) => aheadOf(rt, 80, 10), say: [['組頭', '根来の鉄砲は狙いが良い。竹束から頭を出すな', 0.4]] },
    { kind: 'volley', when: st(3, 6), at: (rt) => aheadOf(rt, 60, -12), say: [['組頭', '土橋は狙い撃ちにされる。止まらず渡れ', 0.4]] },
    { kind: 'say', when: st(5, 10), say: [['足軽', 'この砦には煙硝がどっさりあると聞くぞ。火の手に気をつけろ', 0.4]] },
  ],
  t05_ichinomiya: [
    { kind: 'volley', when: st(1, 6), at: (rt) => aheadOf(rt, 85, -10), say: [['物見', '麓の砦から長宗我部の鉄砲。こちらを見ておりまする', 0.4]] },
    { kind: 'say', when: st(4, 10), say: [['組頭', '水の手を断てば城は渇く。金掘り衆を討たせるな', 0.4]] },
  ],
  t06_hetsugi: [
    { kind: 'say', when: st(1, 5), say: [['足軽', '川の水が身を切るようじゃ。渡れば後ろは川じゃぞ', 0.4]] },
    { kind: 'volley', when: st(2, 30), at: (rt) => aheadOf(rt, 75, -18), say: [['組頭', '林の陰に伏せ勢があるやもしれぬ。深追いするな', 0.4]] },
    { kind: 'volley', when: st(3, 8), at: (rt) => aheadOf(rt, 55, 20), say: [['足軽', '脇からも鉄砲じゃ！囲まれるぞ', 0.4]] },
  ],
  t07_ganjaku: [
    { kind: 'volley', when: fl('', 8), at: (rt) => aheadOf(rt, 80, 8), say: [['物見', '岩の上から秋月の鉄砲。石も落ちて参りまする', 0.4]] },
    { kind: 'say', when: fl('kidoFell', 6), say: [['組頭', '木戸は破れた。蒲生の旗に後れを取るな', 0.4]] },
    { kind: 'say', when: fl('dusk', 8), say: [['足軽', '一日でここまで攻め上るとは。秋月も肝を冷やしておろう', 0.4]] },
    { kind: 'volley', when: fl('ya2Done', 5), at: (rt) => aheadOf(rt, 60, -10), say: [['組頭', 'まだ撃ってくる者がおる。小屋の陰を使え', 0.4]] },
  ],
  t09_yamanaka: [
    { kind: 'say', when: st(2, 4), say: [['組頭', '畝の上は滑るぞ。落ちれば堀の底じゃ', 0.4]] },
    { kind: 'volley', when: st(3, 8), at: (rt) => aheadOf(rt, 65, 10), say: [['物見', '馬出しの上に北条の鉄砲。並んで待っておりまする', 0.4]] },
    { kind: 'say', when: fl('honOn', 6), say: [['足軽', '中村様の手が本丸へ取り付いたぞ。遅れるな', 0.4]] },
  ],
  t11_hachioji: [
    { kind: 'volley', when: fl('begun', 6), at: (rt) => aheadOf(rt, 75, -6), say: [['足軽', '霧の奥で鉄砲が鳴った。もう見つかったか', 0.4]] },
    { kind: 'say', when: fl('sallyDone', 5), say: [['組頭', '前田と上杉の二手で攻めておる。遅れを取るな', 0.4]] },
    { kind: 'say', when: fl('yaguraFire', 4), say: [['足軽', '櫓が燃えておる。煙で先が見えぬ', 0.4]] },
    { kind: 'volley', when: fl('sun', 8), at: (rt) => aheadOf(rt, 70, 10), say: [['物見', '霧が晴れて参りました。本丸の上に城方の鉄砲', 0.4]] },
  ],
  k04_kuisegawa: [
    { kind: 'say', when: st(1, 3), say: [['足軽', '目の前で稲を刈るとは、なめた真似を', 0.4]] },
    { kind: 'volley', when: st(3, 8), at: (rt) => aheadOf(rt, 60, -14), say: [['組頭', '葦の向こうから鉄砲じゃ。身を低くせよ', 0.4]] },
    { kind: 'say', when: st(4, 12), say: [['足軽', '日が傾いた。西軍は勝ち鬨を上げておろうな', 0.4]] },
  ],
  k08_osaka_kizu: [
    { kind: 'volley', when: st(1, 6), at: (rt) => aheadOf(rt, 85, 0), say: [['物見', '砦の鉄砲がこちらへ向きました。舟から降りたら走れ', 0.4]] },
    { kind: 'say', when: st(3, 8), say: [['組頭', '蜂須賀の旗が塀を越えた。後に続け', 0.4]] },
    { kind: 'volley', when: st(5, 20), at: (rt) => aheadOf(rt, 90, 18), say: [['足軽', '大坂の城の方で鉄砲の音じゃ。加勢が出るかもしれぬ', 0.4]] },
  ],
  k14_yao_wakae: [
    { kind: 'say', when: st(2, 6), say: [['組頭', '深田じゃ。足を取られるな、畔を行け', 0.4]] },
    { kind: 'volley', when: st(4, 8), at: (rt) => aheadOf(rt, 80, -20), say: [['物見', '若江の堤で井伊の赤備えが撃ち合うておりまする', 0.4]] },
  ],
  k16_secret: [
    { kind: 'volley', when: st(2, 8), at: (rt) => aheadOf(rt, 75, 12), say: [['組頭', '徳川の備が次々に寄せて来る。槍を揃えよ', 0.4]] },
  ],
});
