// ======================================================================
// 関ヶ原　関ヶ原の戦い（慶長五年九月十五日）
// 美濃の関ヶ原。西の山すそに西軍（石田・宇喜多・小西・大谷）、東の野に東軍。南の松尾山に小早川秀秋。
// 足軽は東軍・藤堂高虎の手。朝霧の中で大谷方（平塚為広・戸田勝成）と押し合い、
// 小早川の寝返りで大谷勢が崩れると西軍は総崩れ。最後に島津が敵中を突っ切って退く（島津の退き口）
// 向き：西が -x、北が -z。松尾山は南西（-x, +z）
// ======================================================================
import { UX } from './unit_x.js';
import { inFrameSpot } from './spawn_sight.js';
import { torchColumn } from './taimatsu_retsu.js';
// 12/26 クラウドし（kaito 12/25 全アカウントの一番の禁止「映っている兵が消える」）：大谷吉継の自刃で、輿の陣の吉継を画面に映ったまま外していた（act bot 二本とも 670・698秒）
//   →映っている間は輿の陣に座らせたまま（討たれず・斬り掛からず）、画面の枠の外か霧の奥になった時に外す。?k1226og=0 で前
const K1226OG_OFF = typeof location !== 'undefined' && /[?&]k1226og=0\b/.test(location.search);
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nobori as noboriRaw, jinmaku, tawara, palisade, kagaribiBatch, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { flagTexture } from './textures.js';
import { RANKS } from './state.js';
import { sfx, enemyRush } from './audio.js';
import { moraleWord } from './hud.js';
import { gauss, enemyGroup, allyGroup, nm, centerOf, unitPos } from './bhelp.js';
import { KIT } from './b_nagashinojo.js';
import { camp } from './b_mid.js';
import { depthStart, depthTick, rest, fight, hold as holdBase, depthBot } from './b_depth.js';
// 12/19 20:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1939・487秒〔任務失敗〕「持ち場の務めを果たせず」命100・討25）：段A の持ち場の段で、段の寄せ（大谷の本陣の新手・立て直した戸田の隊）が
//   本人へ向かって来て、本人は大谷の陣の前 (-90,60) で百秒その組と渡り合っていたのに、持ち場（戸田の横・七十m 先）に居なかった事だけで負けた。
//   斬り合いの段（b_depth の K1212DPN）と同じく、持ち場の段も段の寄せの生きた兵の二十五m 内に（動くか刃を振って）居た秒を数え、守る刻の四割五分に届けば務めを果たしたと見る
//   （本人が何もしない時は今まで通り負け・数と強さは同じ）。?k1219hf=0 で前
const K1219CM = typeof location === 'undefined' || !/[?&]k1219cm=0(&|$)/.test(location.search);
const K1219HM = typeof location === 'undefined' || !/[?&]k1219hm=0(&|$)/.test(location.search);   // 持ち場の押し寄せに move の寄せの組も取る
const K1220HX = typeof location === 'undefined' || !/[?&]k1220hx=0(&|$)/.test(location.search);   // 持ち場の段：旗の百二十m 内で大谷方と斬り結ぶ秒も守る秒に・寄せを波のまとめで待たせない
// 12/23 クラウド 関ヶ原の持ち主（K1270 本物の兵の上限 150 の後・act bot 携帯 0124・0138＝任務失敗 討0・討3）：上限は出た順に埋まり、始めに立つ藤堂・京極・二陣・寺沢の手（味方 114）が先に枠を取って、
//   平塚・戸田は 22・20 人、段A の寄せは 北へ回る 3・南へ回る 6・三度目 10 人に削られ、本人の前に斬り合う敵が来なかった。上限のある時だけ、旗から離れた味方の三つの手の足軽を六割に（藤堂の手は八割）、
//   削った分は隊の後ろに軽い大軍で立てる（capFill・見える厚さは同じ）。空いた枠を大谷方の寄せに回す。?k1223cap=0 で前
const K1223CAP = typeof location === 'undefined' || !/[?&]k1223cap=0(&|$)/.test(location.search);
const K1220TB = typeof location === 'undefined' || !/[?&]k1220tb=0(&|$)/.test(location.search);   // 持ち場の段：西へ出た藤堂の手を旗の脇の hold に戻す
const K1220IV = typeof location === 'undefined' || !/[?&]k1220iv=0(&|$)/.test(location.search);   // 霧の段：討てる者の尽きた組の将は退き先へ下がり印を外す
const K1220HW = typeof location === 'undefined' || !/[?&]k1220hw=0(&|$)/.test(location.search);   // 押し寄せに取った組は途中の斬り合いに留まらず本人の前まで歩く
const K1219HP = typeof location === 'undefined' || !/[?&]k1219hp=0(&|$)/.test(location.search);   // 持ち場に寄せが来ない時は一番近い寄せの組を本人へ
const K1219UK = typeof location === 'undefined' || !/[?&]k1219uk=0(&|$)/.test(location.search);   // 宇喜多の崩れの後、残る宇喜多方の組も散る
// 12/23 10:20 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1005・崩れの段 816〜936秒 本人の二十五m 内の敵は退く大谷吉勝ひとり・討0・本人は大谷の陣の跡 (-97,57) に百秒立って伊勢街道の印へ行かず、島津の段は百二十秒の打ち切りで始まった）：
//   崩れて退く討てない馬上の将（大谷吉勝 invuln）が陣の跡で動けず百九十秒そこに立ち、本人の的になっていた。崩れ〜島津の段で、退く討てない名のある敵が六秒で一m も動かなければ
//   的から外し（noTarget）、カメラに写らない時に消す（数と刃は同じ・?k1223ys=0 で前）
const K1223PN = typeof location === 'undefined' || !/[?&]k1223pn=0(&|$)/.test(location.search);   // 島津の段の始め：島津が見えるまで伊勢街道の行き先を残す
const K1223K6 = typeof location === 'undefined' || !/[?&]k1223k6=0(&|$)/.test(location.search);   // 島津の段：本人が六人討つまで殿を崩さない
const K1223TK = typeof location === 'undefined' || !/[?&]k1223tk=0(&|$)/.test(location.search);   // 島津の段：殿の最後の十二人は本人の六人討ちまで味方の刃で倒れない
const K1224AKF = typeof location === 'undefined' || !/[?&]k1224akf=0(&|$)/.test(location.search);   // 明石の手が将一人になったら西へ退く
const K1224FQ = typeof location === 'undefined' || !/[?&]k1224fq=0(&|$)/.test(location.search);    // 福島の手が将一人になったら東の後ろへ退いて野から外す
const K1224FL = typeof location === 'undefined' || !/[?&]k1224fl=0(&|$)/.test(location.search);    // 福島の手が一度も揃わぬまま将一人で三十秒立つ時も退く
const K1225FS = typeof location === 'undefined' || !/[?&]k1225fs=0(&|$)/.test(location.search);    // 開戦の段でも、福島の手が一度も揃わぬまま将一人で六十秒立てば退く
const K1225AL = typeof location === 'undefined' || !/[?&]k1225al=0(&|$)/.test(location.search);   // 明石の手が将一人になったら開戦の段でも西へ退く
const K1225AH = typeof location === 'undefined' || !/[?&]k1225ah=0(&|$)/.test(location.search);   // 明石全登の手の的は北の野の持ち場から五十五m 内だけ・離れたら持ち場へ戻る
const AK_HOME = { x: -24, z: -12 };
// 12/25 05:30 UTC クラウド 関ヶ原の持ち主（04:20 の [未]「明石全登が開戦の段 180秒に陣の跡 (-93,62) で詰まる・明石を西へ動かす元は seek の外」）：
//   足跡 0508（三秒ごと）＝明石の手の足し九人は 118秒に西の端 (-210,85) に出され（spawn_hide の足しの出所）、的の無い間は大将の頭（ai.js）が持ち場を
//   その所に置き直して（loose の A.home）近い敵へ寄せ、大谷の陣の柵の前を通って詰まっていた（397秒にも同じ）。明石の手は筋書きの seek（四秒ごと・
//   持ち場から五十五m）だけで動かし、大将の頭は使わない（g.noAI）。的が無ければ持ち場 (-24,-12) へ戻る（数と刃は同じ）。?k1225an=0 で前
//   同じ足跡 0521（直し入り）：本人の一撃で手傷を負った馬上の明石は、打った者から離れ隊の後ろ（西）へ三十m 退く決まり（army_combat generalWounded）で
//   (-77,45)→(-113,61) の大谷の陣の柵の内へ入り、そこから出られず立ち、足しもまた西の端から出された。明石の手傷の退きは持ち場の向きへ（三十m・持ち場を越えない）
const K1225AN = typeof location === 'undefined' || !/[?&]k1225an=0(&|$)/.test(location.search);
// 12/25 07:20 UTC クラウド 関ヶ原の持ち主（06:00 の残り：0524-2 島津の段 本人が大谷の陣の跡 (-97,62) で突き続け持ち場へ戻れず・0530-3 寝返りの段「前へ進めない (-96,56)」）：
//   根＝大谷の本陣（camp (-104,62)・十六m×十二m の幕）は南に六m の口だけで、東から来る本人・兵は東の布 (x=-96) に当たって内の的へ届かず詰まった。
//   東と北にも六m の口を開ける（幕の絵と数は同じ・?k1225og=0 で前）
const K1225OG = typeof location === 'undefined' || !/[?&]k1225og=0(&|$)/.test(location.search);
// 12/25 07:55 UTC クラウド 関ヶ原の持ち主（act bot 0748-1 の 905・925秒「徳川家康の本陣 ord=attack n=1 at(-92,70) 着いて待つ」）：桃配山の家康が、敵の待つ組を攻めに出す共通の頭で旗本も連れず一騎で二百四十m 西の大谷の陣の跡まで駆けていた（大谷吉継を輿の陣に留めた 11/10 と同じ根）。家康は桃配山の本陣から動かさない。?k1225ie=0 で前
const K1225IE = typeof location === 'undefined' || !/[?&]k1225ie=0(&|$)/.test(location.search);
const K1225KI = typeof location === 'undefined' || !/[?&]k1225ki=0(&|$)/.test(location.search);   // 大谷の本陣の幕の内の木立を除き、北西の裏へ八本
const K1225AG = typeof location === 'undefined' || !/[?&]k1225ag=0(&|$)/.test(location.search);   // 寝返りの段：大谷勢が味方に討ち尽くされても、本人が二人討つまで（百八十秒まで）崩れへ進めない
const K1225NM = typeof location === 'undefined' || !/[?&]k1225nm=0(&|$)/.test(location.search);   // 寝返りの段：行き先に着いたまま move で詰まった大谷の組も四十四m まで崩す
const K1225TT = typeof location === 'undefined' || !/[?&]k1225tt=0(&|$)/.test(location.search);   // 豊久の殿は退き口の道すじから三十m より外へ本人を追わない（大谷の陣の跡の柵へ引き込まない）
const K1225YS = typeof location === 'undefined' || !/[?&]k1225ys=0(&|$)/.test(location.search);   // 退く討てない名のある敵：揺れて一m の見張りをすり抜ける時も、十秒で四m 進まなければ的から外す
const K1224AS = typeof location === 'undefined' || !/[?&]k1224as=0(&|$)/.test(location.search);   // 福島・明石の手：的へ寄れず八秒一m も動かない時は、その的の隊を外して近い敵へ替える
const K1224FD = typeof location === 'undefined' || !/[?&]k1224fd=0(&|$)/.test(location.search);   // 福島・明石の手：四十五m より遠く離れた的は捨てて近い敵へ替える
const K1223SR = typeof location === 'undefined' || !/[?&]k1223sr=0(&|$)/.test(location.search);   // 島津の段の始めに殿の枠を空ける
// 12/23 20:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 2023：島津の段 707秒に組んだ義弘の隊と豊久の殿が、本人の三十三m 先 (-30,14) に組まれて共通の隠しで
//   西の端の群れ (-107,38) へ移され、本人は殿を追って百m 西へ四十五秒敵0 で歩き、殿は道の持ち場へ着かないまま崩れ（島津の段 討2）、捨て奸の持ち場 (18,62) が百十m 先になって
//   着く前に戦が終わった）：義弘の隊と殿は、前へ駆け出した島津の陣（表の軽い描き）から抜け出る形（_swapIn）で道の頭に組み、殿は義弘の後ろから道を下って持ち場へ（数・刃・強さは同じ）。?k1223sw=0 で前
const K1223SW = typeof location === 'undefined' || !/[?&]k1223sw=0(&|$)/.test(location.search);
const K1223YS = typeof location === 'undefined' || !/[?&]k1223ys=0(&|$)/.test(location.search);
const K1224CW = typeof location === 'undefined' || !/[?&]k1224cw=0(&|$)/.test(location.search);   // 押し返しの段：陣の跡の外れ（四十四m まで）で move のまま詰まった段A の波の組も崩す
const K1225CW = typeof location === 'undefined' || !/[?&]k1225cw=0(&|$)/.test(location.search);   // 押し返しの段：attack のまま陣の跡の外れ（四十四m まで）で詰まった段A の波の組・大谷の新手も崩す
const K1225TY = typeof location === 'undefined' || !/[?&]k1225ty=0(&|$)/.test(location.search);   // 島津の段：三歩半の内に立つ本人を、的の無い豊久の殿の者が的にする
// 12/26 11:15 UTC クラウド 関ヶ原の持ち主（09:15 の [未]「島津の段で本人の討が少ない」・act bot 携帯 描かず 1104×2 の足跡）：殿の兵は本人の三〜六m 先で藤堂・井伊の手と
//   斬り合いながら西へ流れ、本人が歩いて追う（速さ 2.7）間は上の三歩半の手（立ち止まった本人だけ）が掛からず、百〜百五十秒 本人の当たり0・受け0・段の討0〜4だった。
//   本人の七m 内の殿の兵は、本人を的にしている者が三人に満たない間は本人へ向き直る（歩いていても・数・刃・強さは同じ）。?k1226tn=0 で前
const K1226TN = typeof location === 'undefined' || !/[?&]k1226tn=0(&|$)/.test(location.search);
const K1225AP = typeof location === 'undefined' || !/[?&]k1225ap=0(&|$)/.test(location.search);   // 明石全登の手は持ち場から五十五m より外の本人も的にしない
const K1225KT = typeof location === 'undefined' || !/[?&]k1225kt=0(&|$)/.test(location.search);   // 間近の将の払い：本人へ向け直した将は一秒半だけ的を保つ（退く隊の三歩の間合いで消さない）
// 12/27 10:45 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描く 1025：島津の段で豊久を味方が討った＝名のある将 味方 島津豊久 40m 待61・本人の手柄にならず。K189「名のある将のとどめは主人公」）：
//   殿の最後の斬り込みで豊久の不死を外した後、本人が九十m 内に居る間は味方の刃で一割半より下へ削らない（army_combat の heroFinishCap・待つ秒を段の終わりまで）。段の締めは今まで通り台本（追い手の槍）で討つので止まらない。?k1227ty=0 で前
// 12/27 13:30 UTC クラウド 関ヶ原（足軽編）の持ち主（K189「名のある将のとどめは主人公」・act bot 携帯 1312：寝返りの段で戸田勝成を味方が討った＝本人四十八m・待五十四秒。四十m を越えると待つのは四十五秒だけ）：
//   寝返りで平塚為広・戸田勝成の不死を外す時、待つ間合い九十m・待つ秒百二十（段は百八十秒の打ち切りがあるので止まらない・数と刃は同じ）。?k1227td=0 で前
const K1227TD = typeof location === 'undefined' || !/[?&]k1227td=0(&|$)/.test(location.search);
const K1227TY = typeof location === 'undefined' || !/[?&]k1227ty=0(&|$)/.test(location.search);
// 12/25 22:20 UTC クラウド 関ヶ原の持ち主（act bot 携帯 2213・713〜809秒 島津の段「寺沢広高の手 n=5 hold・藤堂高虎の手 n=2 hold 持ち場で待つ・敵を前に二十秒止まった」）：
//   段3から後の寄せ（一〜六人の備を大きい備の横へ）は持ち場の掛かる間合いを八m にし、二秒ごとに六m より遠い的を放していた。島津の段は目の前の道を島津が抜けても
//   槍を向けずに立った。島津の段だけ寄せの掛かる間合いを二十m（K1212TDG と同じ）にし、二十m 内の島津方の的は放さない（数・刃・持ち場は同じ）。?k1225sj=0 で前
const K1225SJ = typeof location === 'undefined' || !/[?&]k1225sj=0(&|$)/.test(location.search);
// 12/26 02:30 UTC クラウド 関ヶ原（足軽編 sekigahara）の持ち主（act bot 携帯 描かず 0211 の足跡・五秒ごと）：黒田の備の持ち場（-40,-56）に本人が二百六十秒に着いてから段の終わり（三百五秒）まで、
//   本人の二十五m 内の敵0・討0（四十五秒立つだけ）。島左近の手は黒田の手と藤堂の組にぶつかって本人へ来なかった。戸田の横の K1225TH と同じく、島左近の手は本人を狙って来る（数・刃・出所は同じ）。?k1226sk=0 で前
const K1226SK = typeof location === 'undefined' || !/[?&]k1226sk=0(&|$)/.test(location.search);
const K1225TH = typeof location === 'undefined' || !/[?&]k1225th=0(&|$)/.test(location.search);   // 戸田の横の段：一の波・二の波は本人を狙って来る（百二十m 先から着くのが段の終わり際で、斬り合う相手がいなかった）
const K1224SL = typeof location === 'undefined' || !/[?&]k1224sl=0(&|$)/.test(location.search);   // 島津の段が遅く始まった時：殿の打ち切りの下限六十秒・捨て奸の段の上限を刻限までに
const K1224TD = typeof location === 'undefined' || !/[?&]k1224td=0(&|$)/.test(location.search);   // 島津の段の締め：豊久が本人へ馬を向けて一騎打ち（討てば本人の手柄・四十秒で今まで通り）
// 1/02 08:45 UTC クラウド 関ヶ原（足軽編）の一時間の持ち主 K0102TD（act bot 携帯 描かず 0831-3：島津の段 981秒に豊久が「参れ！」と名乗った同じ秒に一騎打ちが締まり、本人三十五m・本人の傷0%のまま豊久が台本で討たれた＝名のある将 他1）：
//   一騎打ちを始めるのは本人が四十m 内、続けるのは二十四m 内で、二十四〜四十m で始まると次のコマで締まっていた。始めの八秒は四十四m 内なら続ける（豊久が馬で本人へ寄る間）。長さ・刃・数は同じ。?k0102td=0 で前
// 1/02 10:20 UTC クラウド 関ヶ原（足軽編）の一時間の持ち主 K0102TL（act bot 携帯 描かず 1005-2：島津の段が 1025秒に始まり、豊久が 1106秒に本人十二m で名乗ったのに、
//   一騎打ちは十秒で締まって追い手の槍（K708 で味方の本物の刃）が豊久を討った＝名のある将 味方 島津豊久 13m・本人の手柄にならず。K189）：
//   一騎打ちの長さは K1224TC の『975秒までに締める・十秒より短くしない』で、段が遅く始まると十秒だけだった（千八十秒の刻限は今は無く、1161秒の回も達成）。短くしない下限を三十秒に（数・刃・出し入れは同じ）。?k0102tl=0 で前
const K0102OY = typeof location === 'undefined' || !/[?&]k0102oy=0(&|$)/.test(location.search);   // 輿の吉継の刃は本人へ一割半
const K0102EN = typeof location === 'undefined' || !/[?&]k0102en=0(&|$)/.test(location.search);   // 一騎打ちの刻が来ても本人が十二m 内で斬り合っていれば三十秒まで延ばす
const K0102TL = typeof location === 'undefined' || !/[?&]k0102tl=0(&|$)/.test(location.search);
// 豊久の一騎打ちを続けるか（刻の内は四十四／二十四m 内・刻の後は K0102EN で十二m 内なら三十秒まで）。毎コマ呼ぶので中で物を作らない
function tyDuelOn(F, tyU, PU4, t) {
  const dl = t - F.tyDuel, dd = Math.hypot(tyU.pos.x - PU4.pos.x, tyU.pos.z - PU4.pos.z);
  const lim = K1224TC ? Math.min(40, Math.max(K0102TL ? 30 : 10, 975 - F.tyDuel)) : 40;
  if (dl < lim) return dd < (K0102TW || (K0102TD && dl < 8) ? 44 : 24);
  if (K0102EN && tyU.alive && dl < lim + 30 && dd < (K0102TW ? 24 : 12)) return true;
  // K0102SN：刻いっぱいまで本人が二十四m 内で斬り結んでも討ち切れない時は、豊久は深手（命を一割半まで・味方の刃の下限と同じ・血止め・味方の刃と失血では倒れない takeNonPlayer）で二十秒だけ本人を待つ。一度だけ・物は作らない
  if (K0102SN && tyU.alive && dl < lim + 50 && dd < 24) { if (!F.tySn) { F.tySn = true; if (tyU.hp > tyU.maxHp * 0.15) tyU.hp = tyU.maxHp * 0.15; if (tyU.wounds) tyU.wounds.bleed = 0; tyU.heroWaitT = null; tyU.takeNonPlayer = 0.15; } return true; }
  return false;
}
// 1/02 16:30 UTC クラウド 関ヶ原（足軽編）の一時間の持ち主 K0102SN（act bot 携帯 描かず 1410-3・1607-2：一騎打ちが七十秒の刻いっぱいで締まり、本人三m・二十五m のまま
//   豊久は台本で倒れた＝名のある将 他・味方（失血の道）。K189）：刻の後も本人が二十四m 内なら、豊久は深手で二十秒だけ待つ（本人の一太刀で討てる）。離れれば今まで通り。?k0102sn=0 で前
const K0102SN = typeof location === 'undefined' || !/[?&]k0102sn=0(&|$)/.test(location.search);
// 1/02 13:25 UTC クラウド 関ヶ原（足軽編）の一時間の持ち主 K0102TW（act bot 携帯 描かず 1316：名のある将 味方 島津豊久 24m・失血の道 units.js:3063＝
//   一騎打ちの続けが刻の内でも八秒の後は二十四m 内・刻の後は十二m 内で、本人が打たれて下がる・息を継ぐ間に一歩越えると締まり、台本の倒しが K708 で味方の刃へ回った。K189）：
//   始めの四十m に合わせ、刻の内は四十四m 内・刻の後（最長三十秒）は二十四m 内なら続ける（刻の長さ・数・刃・出し入れは同じ）。?k0102tw=0 で前
// 1/02 14:30 UTC クラウド 関ヶ原（足軽編）の一時間の持ち主 K0102YW（act bot 携帯 描かず 1327-2：殿を崩す刻が来た時に本人が豊久の七十二m で、一騎打ちが始まらず
//   豊久は追い手の槍（台本）で討たれた＝名のある将 他 島津豊久 72m・本人の手柄にならず。K189）：刻が来て本人が四十〜百十m なら、二十五秒まで（九百四十五秒まで）
//   殿を本人へ寄せて待ち、四十m に入れば名乗って一騎打ち（一騎打ちの刻・数・刃は同じ・待っても始まらねば今まで通り台本で崩す）。?k0102yw=0 で前
const K0102YW = typeof location === 'undefined' || !/[?&]k0102yw=0(&|$)/.test(location.search);
// 毎コマ呼ぶので中で物を作らない
function tyWait(F, tyU, PU4, t) {
  if (!tyU || !PU4 || !PU4.alive || PU4.downed || t >= 945) return false;
  const dd = Math.hypot(tyU.pos.x - PU4.pos.x, tyU.pos.z - PU4.pos.z);
  if (dd < 40 || dd > 110) return false;
  if (F.tyWaitT == null) F.tyWaitT = t;
  return t - F.tyWaitT < 25;
}
const K0102TW = typeof location === 'undefined' || !/[?&]k0102tw=0(&|$)/.test(location.search);
const K0102DB = typeof location === 'undefined' || !/[?&]k0102db=0(&|$)/.test(location.search);   // 試しの遊び手：一騎打ちの間は退かず敵将へ向き合う（botBrain）
const K0102TD = typeof location === 'undefined' || !/[?&]k0102td=0(&|$)/.test(location.search);
const K1224TC = typeof location === 'undefined' || !/[?&]k1224tc=0(&|$)/.test(location.search);   // 島津の段：殿の打ち切りと一騎打ちを、捨て奸の段（九十秒）が刻限の千八十秒に収まる所までに
const K1224SF = typeof location === 'undefined' || !/[?&]k1224sf=0(&|$)/.test(location.search);   // 捨て奸の段の寄せを島津方（faction shimazu）で組む＝大谷方の見張りに崩されない
const K1224NR = typeof location === 'undefined' || !/[?&]k1224nr=0(&|$)/.test(location.search);   // 段A の寄せは出てから四十秒崩れない（歩いて来る間に崩れて本人のそばへ来ない件）
const K1224FB = typeof location === 'undefined' || !/[?&]k1224fb=0(&|$)/.test(location.search);   // 段の寄せの出所を本人から百二十m 内へ寄せる
// 12/24 09:55 UTC クラウド 関ヶ原（足軽編 sekigahara）の持ち主（act bot 携帯 描かず 0948 の足跡・三秒ごと：押し合いの段 49〜626秒で討7・本人の二十五m 内の敵0 が 263〜284・354〜402・464〜529・575〜634秒）：
//   黒田の備（北へ百m 余り）・戸田の横（南へ百三十m）の持ち場は、寄せの刻を段の始めから数えていたので、本人が四十〜六十五秒歩いて着く前に寄せが京極・黒田の手と斬り合って崩れ、
//   着いた時は敵が残っていなかった。この二つの持ち場は寄せの刻を本人が場（持ち場から四十八m）に着いてから数える（着かなくても四十秒で数え始める・b_depth の fromArrival。数と刃は同じ）。
//   戸田の横は着く前の歩きの分を刻限に先に足しておく（八十八→百十八秒）。?k1224fa=0 で前
// 12/26 05:40 UTC クラウド 関ヶ原（足軽編 sekigahara）の持ち主（03:26 の [未]「黒田の備で本人の二十五m 内の敵0〜1・討0」）：持ち場の寄せは本人が着いてから数え（K1224FA）、
//   出所 (-72,-76) が本人の六十m 内になるので K712 で百二十m 先へ移され、着くのが段の終わり際か置けずに出なかった。島左近の先手（侍一・足軽六）を段の始め三秒に
//   出所（本人から百四十m・見えない所）に立て、本人を狙って南へ来させ、北へ歩く本人と道で出会わせる（b_depth の w.raw）。着いてからの島左近の手・鉄砲は同じ。?k1226ka=0 で前
const K1226KA = typeof location === 'undefined' || !/[?&]k1226ka=0(&|$)/.test(location.search);
const K1224FA = typeof location === 'undefined' || !/[?&]k1224fa=0(&|$)/.test(location.search);
// 12/26 07:40 UTC クラウド 関ヶ原（足軽編 sekigahara）の持ち主（07:10 の済?「黒田の備に着いた後、本人の二十五m 内の敵 0〜6・討 6〜33 とばらつく」）：
//   着いてから数える島左近の手は出所が本人の六十m 内になり百二十m 先へ移されて着くのが遅れ、本人を狙わせる試し（K1226KB）は十八人が一度に本人へ寄って逃げた。
//   黒田の手と島左近の手を段の始めから立てて（w.raw）持ち場で斬り合わせ、本人が四十〜六十秒歩いて着いた時に戦が目の前にある形にする（島左近の手は本人を狙わず黒田の手へ・数・刃・出所は同じ）。?k1226kc=0 で前
const K1226KC = typeof location === 'undefined' || !/[?&]k1226kc=0(&|$)/.test(location.search);
// 12/26 08:40 UTC クラウド 関ヶ原の持ち主（08:20 の [未]「K1226KC の段の始めの手が遠くへ移され、黒田の備に着いた後 三十秒 敵0」）K1226KB：
//   根＝段の寄せの foeBorn（K1219FK）が旗のある寄せも西軍の後詰の群れ（西の端）へ寄せ、本人から百二十m の西 (-135,70) あたりに組んでいた＝北の持ち場まで百六十m 歩く。
//   段の始めの島左近の手（bornAt）だけは出所 (-72,-76)（本人から百m 外の時）にそのまま組み、黒田の手と持ち場で斬り合わせる（数・刃・崩れ止めは同じ）。?k1226kb=0 で前
const K1226KB = typeof location === 'undefined' || !/[?&]k1226kb=0(&|$)/.test(location.search);
const K1226KZ = typeof location === 'undefined' || !/[?&]k1226kz=0(&|$)/.test(location.search);   // 崩れの段：伊勢街道で逃げ込む宇喜多の兵を討ってから島津が動く
const K1226KZ2 = typeof location === 'undefined' || !/[?&]k1226kz2=0(&|$)/.test(location.search);   // 崩れの段：本人が一人も討たない間は、五十秒がたっても組が尽きても島津は動かない
const K1228KE = typeof location === 'undefined' || !/[?&]k1228ke=0(&|$)/.test(location.search);   // 崩れの段：逃げ込む組の五十秒は、組が本人の二十m 内へ来てから数える
// 12/28 13:40 UTC クラウド 関ヶ原の持ち主（足跡 _seki_kz2.mjs：K1228KW で歩かせた組が百十m から七十一m まで来て、道の脇の藤堂・京極の兵と斬り合って九十秒止まり、本人の討0 のまま段が進んだ）。?k1228kn=0 で前
const K1228KN = typeof location === 'undefined' || !/[?&]k1228kn=0(&|$)/.test(location.search);
// 12/28 14:45 UTC クラウド 関ヶ原の持ち主（足跡 _seki_kz2/kz3.mjs 五本のうち三本：KN で歩かせた組の兵が、道の脇の藤堂・京極の兵に狙われて斬り返し（u.target＝team 0）、六十八m 先で止まった。本人は道で百〜百三十秒ひとりで討0）：
//   歩かせている間は組の兵に noTarget を立て、味方からも狙わせない（本人の二十五m 内へ来たら・段が替わったら外す）。?k1228kt=0 で前
const K1228RS = typeof location === 'undefined' || !/[?&]k1228rs=0(&|$)/.test(location.search);
const K0102KP = typeof location === 'undefined' || !/[?&]k0102kp=0(&|$)/.test(location.search);   // 崩れの段：逃げ込む組を味方の刃が三人まで削らない守りを、段の始めからの討でなく『その組が来てから本人が討ったか』で見る
const K0102KC = typeof location === 'undefined' || !/[?&]k0102kc=0(&|$)/.test(location.search);   // 崩れの段：五十秒は組の二人以上が本人の二十m 内に居る間だけ数える（最初に来てから九十秒まで）
const K1228KT = typeof location === 'undefined' || !/[?&]k1228kt=0(&|$)/.test(location.search);
// 12/31 クラウド 関ヶ原 K1227TO（K1227HW の残り・紙 docs/specs/k1227to_tomari_1231.md）：崩れの段の逃げ込む組が来ない・討てない訳は四つ。
//   ①K1228KT で歩かせた兵（noTarget）が、道の脇の味方の横・本人の六十m 内で行き先を失って立つ（根は army_think.js の noEngage の枝で直した）。
//   ②本人の命が一度六割を切ると的を外し、命が戻っても付け直さず、出た時の本人の居所で止まる → 行き先は一秒ごとに今の本人の所・命が戻れば的を付け直す。
//   ③味方に削られて背を向けた者・降った者・深手の者だけが残っても「組が居る」に数え、次の組が来ない → 戦える者が尽きたら次の組を出す（本人の討が〇の間・四度まで）。
//   ④着いた組が、本人の討〇のまま味方に五秒で討ち尽くされる。kzHook の「味方の刃では三割まで」は、12/29 の「名の無い兵は一撃」（army_combat.js IK1227）が後から掛かって効かなくなっていた → 本人がこの段で一人目を討つまで、残り三人には味方の刃が通らない（kzHook）。一人目の後は一撃のまま。
//   残った者は消さず今まで通り逃げる・倒れる。一組だけで来るので波の待ち（wave_gather.js の二十四秒）もしない。刃は同じ。?k1227to=0 で前
const K1227TO = typeof location === 'undefined' || !/[?&]k1227to=0(&|$)/.test(location.search);
const kzSpent = (g) => { let n = 0; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.surrender) n++; return n === 0; };
// 1/02 07:30 UTC クラウド 関ヶ原（足軽編）の持ち主 K0102KN（足跡 _seki_kz8.mjs 三本・今の main：逃げ込む組は着いて十五〜六十秒で味方の刃に五〜七人討たれて崩れ（routed＝gone）、
//   崩れの段が本人の討 2・2・1 で閉じた＝K1497）：本人がこの組から四人討つまで、組は崩れず（noRout）、味方の刃は「本人の残りの数」より多く立っている間だけ通る。
//   段の終わり（島津の段へ）で崩れを戻す。刻（K0102KC の九十秒）・数・刃・出し入れは同じ。?k0102kn=0 で前
const K0102KN = typeof location === 'undefined' || !/[?&]k0102kn=0(&|$)/.test(location.search);
function kzDrive(rt, F) {
  const g = F.kzG;
  if (K0102KN && g && g._knNR && (F.step !== 3 || F.ending || rt.stats.kills - F.kzK >= 4)) { g.noRout = false; g._knNR = false; }
  if (F.step !== 3 || F.ending || !g || g.routed) return;
  if (K0102KN && !g._knNR && !g.noRout && rt.stats.kills - F.kzK < 4) { g.noRout = true; g._knNR = true; }
  g.k781solo = true;
  if (rt.t < (F._kzToT || 0)) return;
  F._kzToT = rt.t + 1;
  const u = rt.player.u;
  if (!u.alive || g.order !== 'attack' || !g.count) return;
  g.anchor = { x: u.pos.x, z: u.pos.z };
  if (!g.focus && !g._staRest && u.hp >= u.maxHp * 0.6) { g.focus = u; g.focusMeFirst = true; }
  // 二度目からの組（本人の討が〇の時だけ出る）は、途中の味方に討ち尽くされて本人まで届かなかった → 本人の二十五m 内まで K1228KN／KT の歩き（斬り合わない・狙われない）で来る。外すのは下の K1228KW の所
  if (!(F.kzN > 0) || !K1228KN || !K1228KT || !K1228KW) return;
  const c = g.center();
  if (!g._kzW) { g._kzW = true; if (Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > 25) { g._kwN = true; g.noEngage = true; } }
  if (g._kwN) for (const o of g.units) if (o.alive && !o.noTarget) { o.noTarget = true; o._kwNT = true; o.target = null; }
}
const kwFree = (g) => { g.noEngage = false; g._kwN = false; for (const u of g.units || []) if (u._kwNT) { u.noTarget = false; u._kwNT = false; } };
const K1228KW = typeof location === 'undefined' || !/[?&]k1228kw=0(&|$)/.test(location.search);   // 崩れの段：逃げ込む組が本人の六十m より遠くで十秒動かない時は、本人へ歩かせる（湧かせない・数と刃は同じ）
const K1226ES = typeof location === 'undefined' || !/[?&]k1226es=0(&|$)/.test(location.search);   // 本人の脇に付く味方は、歩く向き（止まっている時は行き先の印の向き）の横・少し後ろに寄せる（前に立って道を塞がない）
const K1226SB = typeof location === 'undefined' || !/[?&]k1226sb=0(&|$)/.test(location.search);   // 本人の脇で構えた味方の備が、本人の進む向きの前（七m 内）に立っていたら横へ付け直す
const K1226ST = typeof location === 'undefined' || !/[?&]k1226st=0(&|$)/.test(location.search);   // 行軍（k712March）の途中で六秒動かない敵の組は行軍を解いて attack に戻す
const K1226MD = typeof location === 'undefined' || !/[?&]k1226md=0(&|$)/.test(location.search);   // 敵の組が move・行き先無しのまま詰まったら attack に戻す（遠い兵の重なりを解く farSeparateIdleAttack に掛ける）
const K1224CA = typeof location === 'undefined' || !/[?&]k1224ca=0(&|$)/.test(location.search);
const K1219HF = typeof location === 'undefined' || !/[?&]k1219hf=0(&|$)/.test(location.search);
// 12/20 04:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0416・0420・0420-2・0433 の足跡：持ち場の寄せは旗の九十〜百三十m 西で藤堂の手と斬り結び、本人もそこへ出て
//   寄せの組と斬り合ったのに、持ち場の輪（r＋30m）の外なので守る秒に数えられず、段の終わりに「押し下げられた」〔失〕と出て手柄も出なかった）：
//   段の寄せの生きた兵の二十五m 内で動くか刃を振って居た秒（_hf）が k1219hf の「した」と同じだけあれば、守ったと数える（段は同じに進み、札が〔済〕になるだけ）。?k1220he=0 で前
const K1220HE = typeof location === 'undefined' || !/[?&]k1220he=0(&|$)/.test(location.search);
const hfOk = (C, o) => (C._hf || 0) >= Math.max(15, (o.dur || 90) * 0.45);
const hold = (o) => {
  if (!K1219HF) return holdBase(o);
  const b = holdBase(o), end0 = b.end;
  return { ...b, didMission: (rt, C) => hfOk(C, o),
    end: K1220HE && !o.realHold ? (rt, C, m, ...r) => { if (hfOk(C, o)) C.inT = Math.max(C.inT || 0, (o.dur || 90) * 0.45); return end0(rt, C, m, ...r); } : end0 };
};
import { mobHelp } from './mob_help.js';
import { encircleWarn } from './encircle_signal.js';   // P3 包囲の合図（K406）
import { timeslipField, fitGroundSpear } from './timeslip_field.js';
const K1212SP = !/[?&]k1212sp=0\b/.test(globalThis.location?.search || '');   // 12/12 落ちた槍・矢・泥を描く地面に据える（?k1212sp=0 で前）
import { isEn, addEn } from './i18n.js';
import { realCapOf, MEM_BUDGET, REALCAP_Q } from './device_tier.js';
import { column as smokeColumn, columnTick as smokeTick } from './hojo_noroshi.js';   // 笹尾山の狼煙（K494・12/05）
import { prewarmRunner } from './denrei.js';   // 12/13 使番の作り置き
import { fujinFor } from './fujin_place.js';   // 12/19 大谷の新手の出所（布陣の表の陣を戦場の端の内へ寄せた所）
// 11/21 16:40 クラウド 持ち主（K564・記憶4GB の iPhone＝本物の兵の予算 205）：新手の上限（220・260・200）は記憶の予算に比べて縮める（PC・8GB は今まで通り）
const capK = (rt) => realCapOf(rt.def) / 250;
const K1212_ALLY = !(typeof location !== 'undefined' && /[?&]k1212ally=0/.test(location.search));
// 11/28 21:40 UTC クラウド 関ヶ原の持ち主（K564）：一コマずつの数えで越えの残り22コマ（50秒 大谷吉勝の隊・170秒 南へ回る・190秒 三度目）。
//   出る途中の兵（army.pendingSpawn＝何コマかに分けて出す残り）を数えずに枠を見ていた → 生きた本物＋出る途中で残りの枠を見る
const realRoom = (rt) => {
  let n = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) n++;
  return Math.round(250 * capK(rt)) - 5 - n;
};
// 足軽・鉄砲だけを残りの枠に合わせて削る（侍・将は削らない・一組に四人は残す）
const fitRoom = (rt, l) => {
  let over = l.reduce((a, q) => a + (q.n || 0), 0) - realRoom(rt);
  if (over <= 0) return l;
  return l.map((q) => { if (over <= 0 || (q.type !== 'ashigaru' && q.type !== 'gun')) return q; const cut = Math.min(over, Math.max(0, q.n - 4)); over -= cut; return { ...q, n: q.n - cut }; });
};
// K516 英語の時だけ関ヶ原の字の表を読む（日本語の時は読まない）
if (isEn()) import('./i18n_sekigahara.js').then((m) => addEn(m.default)).catch(() => {});

// 11/18 クラウドせ（renraku 314）：前は五点で松尾山の裾（z=100〜180・高さ12〜24m）を登り水が地面に埋まり、
//   ほかの所も幅 2.6 が地面の升目（約4.2m）より細く、溝が埋もれて水は 5〜17cm しか張らなかった。
//   点を増やして南は松尾山の西の低い谷へ寄せ、幅 4・深さ 1.0 で共通の溝切り（world.js）が効くようにした。
const FUJI = [[-66, -180], [-60, -130], [-60, -80], [-63, -30], [-68, 20], [-70, 60], [-78, 95], [-90, 125], [-100, 155], [-106, 180]];   // 藤古川
// 11/19 01:35 クラウド：新手は本人の東二十歩に出すが、そこが画面に入っている時（カメラを横や後ろへ回した時）は、
//   東の半分（北東〜南東）でカメラに写らない所を選んで出す（目の前に十一人が急に湧かないように・K153）
const _fr = new THREE.Frustum(), _fm = new THREE.Matrix4(), _fv = new THREE.Vector3();
function freshAt(rt, P) {
  const clamp = (x, z) => ({ x: Math.max(-40, Math.min(60, x)), z: Math.max(20, Math.min(100, z)) });
  const cam = rt.camera, base = clamp(P.x + 20, P.z + (P.z > 60 ? -6 : 6));
  if (!cam || !cam.projectionMatrix) return base;
  cam.updateMatrixWorld(); _fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_fm);
  const seen = (p) => { const y = rt.world && rt.world.heightAt ? rt.world.heightAt(p.x, p.z) : 0; for (const h of [0.2, 1.7, 3.2]) { _fv.set(p.x, y + h, p.z); if (_fr.containsPoint(_fv)) return true; } return false; };
  if (!seen(base)) return base;
  for (const a of [0.6, -0.6, 1.1, -1.1, 1.5, -1.5]) for (const r of [20, 26]) {
    const p = clamp(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r);
    if (Math.hypot(p.x - P.x, p.z - P.z) > 12 && !seen(p)) return p;
  }
  return base;
}
const TODO = { x: 18, z: 50 };          // 藤堂高虎の手（はじめの持ち場）
const FRONT = { x: -16, z: 52 };        // 霧の中で押し出す先
const MATSUO = { x: -40, z: 136 };      // 松尾山
const SHIMA_PATH = [{ x: -70, z: -24 }, { x: -24, z: 22 }, { x: 18, z: 62 }, { x: 70, z: 96 }, { x: 170, z: 120 }];   // 島津の退き口（伊勢街道へ）
const FOG_T0 = 30, FOG_T1 = 105;        // 霧の晴れはじめと晴れきり（秒）

// 西軍の家ごとの見た目（大谷方の旗は、豊臣の五七桐で代える）
const OTANI = { armor: 0x2c2a2a, lace: 0x6a5a3a, flag: 'otani' };
const SHIMAZU = { armor: 0x1e1c1c, lace: 0x3a3a3a, flag: 'shimazu' };
const KOBA = { armor: 0x2a2622, lace: 0x5a3a2a, flag: 'kobayakawa' };
const TODO_LK = { flag: 'todo' };
const II = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'ii' };
const UKITA = { armor: 0x2a2424, lace: 0x5a3a3a, flag: 'ukita' };
const ISHIDA = { armor: 0x262424, lace: 0x4a4a3a, flag: 'ishida' };
// 12/12 kaito E1・E2（sekigahara_kaito_1212.md）：武将の攻めの間を五分の一に・福島は槍を振り回す。?k1212e=0 で前
const K1212E = typeof location === 'undefined' || !/[?&]k1212e=0(&|$)/.test(location.search);
// 12/12 17時 クラウド 関ヶ原の持ち主（物差し⑥・本物らしさ）：「黒田勢を助けろ」の持ち場（黒田の備）に黒田の兵が一人も居らず、本人と藤堂の組だけが島左近の手と斬り合っていた。
//   持ち場に黒田長政の手（侍一・足軽六・黒田の旗）を本物の兵で立て、島左近の手を受けさせる（一コマ二人ずつ組む・敵の数と強さは同じ）。?k1212kg=0 で前
const K1212KG = typeof location === 'undefined' || !/[?&]k1212kg=0(&|$)/.test(location.search);
// 12/12 18:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1837 三本の POSLOG・前の回の 1741 は「戸田の横へ百四十六m を八十八秒で着けず」の負け）：
//   黒田の備の段で残った島左近の手・石田の鉄砲と、段A の波の『大谷の新手』が、黒田の備と戸田の横の間（-57〜-19, -27〜10）で本人に絡み、
//   戸田の横の段の七十七秒を持ち場の六十m 外で斬り合って過ごした（三本とも、着く前の討ち取りで段を済ませていた）。
//   戸田の横の段の始めに、左近の手・石田の鉄砲は笹尾山へ退かせ（黒田の鉄砲が左近を撃ち、左近の手が退いたと伝わる）、
//   持ち場から四十五m より遠い『大谷の新手』は戸田の隊の押しに加わって持ち場の西へ寄る（数と刃は同じ・まとまって押し寄せる）。
//   道中で討てなくなった分、駆けて来る道のりを刻限に足す（八十八秒＋三十秒まで）。?k1212td=0 で前
const K1212TD = typeof location === 'undefined' || !/[?&]k1212td=0(&|$)/.test(location.search);
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
const gone = (g) => !g || g.count === 0 || g.routed;
// 11/29 04:40 UTC クラウド 関ヶ原の一時間の持ち主（act bot 携帯 0408-2・477秒 寝返りの段「印『平塚為広の隊』に着いて六秒なにも起きない」★★）：
//   印は隊の全員の真ん中に立ち、追いかけて散った者・退く者まで数えると、兵の居ない空き地に立った。逃げていない者の真ん中に一番近い兵の足元に立てる
// 12/05 06:50 UTC クラウド 関ヶ原の一時間の持ち主（act bot --mobile 0622・85〜102秒 霧の段「平塚為広の隊 180秒で最も近づけたのは19〜22m」・ピンへ歩けた 13/84）：
//   真ん中の兵の足元は槍を揃えた備の芯で、本人は前の列と斬り合ったまま芯へは入れず、ピンが十九歩先に立ち続けた。
//   rt を渡した印は、備の芯（真ん中から平均の隔たり・六歩以上の内＝追って散った者は外す）の兵のうち、本人に一番近い者（＝本人の向かう前の列）の足元に立てる。
//   一コマごとに跳ねないよう、前に立てた兵より三歩以上近い者が出た時だけ替える
const PV = typeof location === 'undefined' || !/[?&]k1219pv=0(&|$)/.test(location.search);
const pinOf = (g, rt) => {
  let cur = null;
  return () => {
    if (gone(g)) return null;
    let sx = 0, sz = 0, n = 0;
    for (const u of g.units) if (u.alive && !u.fleeing) { sx += u.pos.x; sz += u.pos.z; n++; }
    if (!n) return null;
    sx /= n; sz /= n;
    let b = null, bd = 1e9, md = 0;
    for (const u of g.units) if (u.alive && !u.fleeing) { const d = Math.hypot(u.pos.x - sx, u.pos.z - sz); md += d; if (d < bd) { bd = d; b = u; } }
    const P = rt && rt.player && rt.player.u;
    if (P && P.alive) {
      const R = Math.max(6, md / n);
      const dp = (u) => Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      let f = null, fd = 1e9;
      // 12/19 05:45 UTC クラウド 関ヶ原の持ち主（act bot 131秒「平塚為広の隊・崩れかけの印に着いて六秒なにも起きない」★★）：備が減ると芯で本人に一番近いのが
      //   討てない馬上の将（invuln・nearestEnemy の的にならない）になり、印がその足元に立って着いても誰とも斬り合わなかった。討てる者がいる間は討てる者に立てる。?k1219pv=0 で前
      const hit = (u) => !PV || !((u.invuln && !u.allyOk) || u.noTarget);
      for (let pass = 0; pass < 2 && !f; pass++) for (const u of g.units) if (u.alive && !u.fleeing && (pass || hit(u)) && Math.hypot(u.pos.x - sx, u.pos.z - sz) <= R) { const d = dp(u); if (d < fd) { fd = d; f = u; } }
      if (f) {
        if (cur && cur.alive && !cur.fleeing && hit(cur) && cur.group === g && Math.hypot(cur.pos.x - sx, cur.pos.z - sz) <= R && dp(cur) < fd + 3) f = cur;
        cur = f; b = f;
      }
    }
    return { x: b.pos.x, z: b.pos.z };
  };
};
// 12/25 22:40 UTC クラウド 関ヶ原の持ち主（全アカウントの一番の禁止「映っている兵が近づくと消える」）：共通の despawn の守り（K153・画面の中のカメラ九十m 内は逃がしてから外す）は
//   敵だけで、味方（抜け駆けの井伊・松平の手・一騎の福島正則・撃たれて下がる井伊の赤備え・道の始めの行軍の列・島津の退き口）は画面の中でもその場で消えていた。
//   味方と、直に alive を落としていた島津の隊は、画面の外かカメラから九十m 外になるまで一秒ごとに待ってから外す（?k1225vh=0 で前）
const K1225VH = typeof location === 'undefined' || !/[?&]k1225vh=0(&|$)/.test(location.search);
// 12/26 21:50 UTC クラウド 関ヶ原の持ち主（2100-1・押し返しの段 338〜374秒 息 0〜16 のまま、黒田の備の後の立て直しを挟んで九十五m 先の戸田の横へ渡り倒れた）：
//   立て直しの段は命を八割五分まで戻すが息を戻さなかった。段の重ねの立て直し（rest）に入った時、一度だけ息を満たす（紙 docs/specs/sekigahara_reststa_1226.md・?k1226rs=0 で前）
const K1226RS = typeof location === 'undefined' || !/[?&]k1226rs=0(&|$)/.test(location.search);
// 12/26 22:40 UTC クラウド 関ヶ原の持ち主（act bot 2228-1・603秒 寝返りの段「平塚為広の隊の印に着いて六秒なにも起きない」★★）：寝返りの前は将が討てず、
//   隊に討てる者が尽きると将一人の足元で本人が待つだけだった。寝返りの前でも、隊に討てる者が無く本人が将の十四m 内に来たら、その将を討てるようにして名乗らせる
//   （平塚為広・戸田勝成はこの日討ち死に・紙 docs/specs/sekigahara_hirapin_1226.md・?k1226hp=0 で前）
const K1226HP = typeof location === 'undefined' || !/[?&]k1226hp=0(&|$)/.test(location.search);
const K1226DT = typeof location === 'undefined' || !/[?&]k1226dt=0(&|$)/.test(location.search);
const goneHidden = (rt, us, hard) => {
  const left = [], dead = new Set();
  for (const u of us) {
    if (!u || !u.alive || u.gone) continue;
    if (K1225VH && !u.offscreen && (u.camD ?? 999) < 90) { left.push(u); continue; }
    if (hard) { u.alive = false; if (u.mesh) u.mesh.visible = false; dead.add(u); } else { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
  }
  // 12/26 16:45 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1629-3 の 1007秒 島津の段 ★★「死んだ相手を3秒以上狙い続けている」10回＝味方の足軽・鉄砲が、
  //   戦場の外で直に alive を落とした義弘の隊の鉄砲を狙ったまま立った）：落とした者を狙う兵の狙いを外す（数・刃は同じ・兵を消す所は触らない・?k1226dt=0 で前）
  if (K1226DT && dead.size) for (const v of rt.army.units) { if (v.target && dead.has(v.target)) { v.target = null; v.atk = null; v.aiT = 0; } if (v.watch && dead.has(v.watch)) v.watch = null; }
  if (left.length) rt.after(1, () => goneHidden(rt, left, hard));
};
// 11/19 03:05 クラウド 持ち主：西の山へ退く大谷方は (-112,z)・(-96,z) に着いた所で消していたが、本人が西へ追っていると六十歩ほどでカメラに写って消えた（K153）。
//   着いた時に本人が九十歩の内なら、さらに西へ二十五歩ずつ退かせ（x=-150 まで）、離れてから消す
const offStage = (rt, gg) => {
  const P = rt.player.u.pos, c = gg.center();
  if (c && gg.dest && gg.dest.x > -150 && Math.hypot(c.x - P.x, c.z - P.z) < 90) {
    gg.order = 'move'; gg.dest = { x: Math.max(-150, gg.dest.x - 25), z: gg.dest.z }; gg.onArrive = (g2) => offStage(rt, g2); return;
  }
  for (const u of gg.units) if (u.alive) rt.army.despawn(u);
};
// 11/28 クラウド 持ち主（act bot --mobile --q=mem=4 1157-3・421秒 寝返りの段）：段を済ませて西へ退く大谷勢十五人（遠景の軽い兵十四人）が陣の跡（-95,58）で一点に重なり止まった。
//   退く組が六秒ごとに一m も進まなければ、二十五秒を待たずにその場で崩れて散らす（数と刃は同じ）
const K1212FR = typeof location === 'undefined' || !/[?&]k1212fr=0(&|$)/.test(location.search);
const K1212SF = typeof location === 'undefined' || !/[?&]k1212sf=0(&|$)/.test(location.search);
const stuckFlee = (rt, g) => {
  let p = g.center();
  const tick = () => {
    if (!g.count || g.routed || g.order !== 'move') return;
    const q = g.center();
    // 12/12 15:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1530・281秒「押し返す大谷勢 11人 号令 move・行き先6m・(-93,56) で一点に重なる」★★）：陣の跡の柵の手前で、
    //   行き先の六m 手前に着いたまま兵がずれ合い、真ん中が一m 余り揺れて上の止まりの見張りを抜けていた。行き先の八m 内で二度（六秒ごと）続けて見たら着いたと見て崩して散らす（数と刃は同じ・?k1212sf=0 で前）
    const near = K1212SF && g.dest && q && Math.hypot(q.x - g.dest.x, q.z - g.dest.z) < 8;
    g._sfNear = near ? (g._sfNear || 0) + 1 : 0;
    if (p && q && Math.hypot(q.x - p.x, q.z - p.z) < 1 || g._sfNear >= 2) { g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g); return; }
    p = q; rt.after(6, tick);
  };
  rt.after(6, tick);
};
// 西軍の鉄砲は、当たれば痛いが一発では倒れない強さに（霧の中で一人の足軽が撃ち抜かれて終わらないように）
// 12/12 クラウド 関ヶ原の持ち主（act bot 携帯 9本に4本「崩れた部隊が、また戦っている」253〜268秒 北へ回る大谷勢・大谷の本陣の新手）：
//   筋書きで組を崩す時、兵の相手・振りかけの一撃を残したままで、背を向けるまでの間に斬り合いが続いて見えた。崩す時に相手を外して背を向ける支度に入れる（数と刃は同じ）
const calm = (g) => { if (!g || !g.units) return; for (const u of g.units) if (u.alive && !u.isPlayer && !u.lastStand && !u.fleeing) { u.target = null; u.atk = null; u.swing = null; if (u.routIn === undefined) u.routIn = 0.2 + Math.random() * 0.5; } };
const soften = (g) => { for (const u of g.units) if (u.type === 'gun' && !u._soft) { u.dmg *= 0.4; u._soft = true; } return g; };
// 12/12 クラウド 関ヶ原の持ち主（重さ・_f19 の上位）：抜け駆け（12.1秒 104ms）・大谷の新手（87.2秒 85ms）・小早川（498.9秒 58ms）・脇坂（526.9秒 46ms）・島津の二隊（600.2秒 155ms）を一コマで組んでいた→一コマ二人ずつ（queueSpawn）。?k1212sq=0 で前
const K1212RE = typeof location === 'undefined' || !/[?&]k1212re=0(&|$)/.test(location.search);
const K1212SQ = typeof location === 'undefined' || !/[?&]k1212sq=0(&|$)/.test(location.search);
// 12/19 kaito2 毎時二（K491 の照らし直し・描かずの通し）：抜け駆けの鉄砲の三人が「引き付けて撃つ」決まり（army_ranged.js gunHold）で見出しの七秒前に (5,18) から自分で撃ち始め、
//   込め直しでその場に残って、直政・忠吉が陣へ戻った後も六十秒立っていた。殿の供回り（lord_retinue.js）も開戦の後にこの組へ侍を四〜六人足し、二人は地図の端 (202,19) から歩いて来て、
//   組が陣で消えるのが 110秒まで遅れていた。→ 撃つのは見出しの時だけ（それまで飛び道具を止めて騎馬に付いて走る）・撃ったら込めを止めて一緒に戻る・供回りは足さない。?k1219nk=0 で前
const K1219NK = typeof location === 'undefined' || !/[?&]k1219nk=0(&|$)/.test(location.search);
// 12/12 11時 クラウド 関ヶ原の持ち主（重さ・600秒 島津の段の始め 100ms＝馬上の将 義弘・豊久の組み 59＋28ms）：段の途中で自分の手で出す名のある将を def.namedLater に並べ、支度で温めて取り置く（army_reserve.js warmNamedLater・姿の鍵は出る時の dress と同じ）。?k1212nl=0 で前
// 12/12 11時 クラウド 関ヶ原の持ち主（10:10 の [未] ③ 物差し⑥写真の目・420秒「白い矢が地面に何十本も立つ」）：関ヶ原は鉄砲と長柄の戦で、地に刺さった矢（timeslip_field の飾り）が本人の周りに林のように立って白い羽根が目に付いた。
//   刺さった矢の多さを三分の一に（倒れた槍・笠・旗・泥は同じ）。?k1212ar=0 で前
const K1212AR = typeof location === 'undefined' || !/[?&]k1212ar=0(&|$)/.test(location.search);
// 12/13 クラウド 関ヶ原の持ち主（重さ）：使番の作り置きをもう一騎・藤堂の新手（段の援け）を一コマ二人ずつ。?k1213sr=0 で前
const K1213SR = typeof location === 'undefined' || !/[?&]k1213sr=0(&|$)/.test(location.search);
// RS0102-21（1/02 クラウド 立身の係・docs/specs/rs0102_21_kobaya.md）：山を下りた小早川・脇坂の先手が、六割が持ち場へ着くまで攻めの号令へ替わらず、先に着いた者が止まっていた。
//   先の五人が十m の内へ着いたら大谷勢へ掛からせる（army_groups.js groupArrived の口）。?k0102kb=0 で前
const K0102KB = typeof location === 'undefined' || !/[?&]k0102kb=0(&|$)/.test(location.search);
const SAKITE = K0102KB ? { arriveCount: 5, arriveRadius: 10 } : {};
// RS0102-03（1/02 クラウド 立身の係・docs/specs/rs0102_03_taimatsu.md）：進軍の序の霧の奥に、南宮山の脇を通って関ヶ原へ入る西軍の後ろの松明の列。?k0102tm=0 で前
const K0102TM = typeof location === 'undefined' || !/[?&]k0102tm=0(&|$)/.test(location.search);
const TAIMATSU = [[150, 196], [118, 172], [88, 136], [58, 116], [26, 106], [-10, 112]];
// RS0102-02（1/02 クラウド 立身の係・docs/specs/rs0102_02_okudaira.md）：小早川の先手に、家康の付けた目付 奥平貞治の姿を一人（名の無い侍三人のうち一人を替えるだけ＝兵の数は同じ）。
//   押し返す大谷勢を支えて討ち死にしたと伝わる。討たれるのは本当に斬られた時だけで、その時に伝令が一言。?k0102od=0 で前
const K0102OD = typeof location === 'undefined' || !/[?&]k0102od=0(&|$)/.test(location.search);
const OKUDAIRA = { ...KOBA, flag: 'tokugawa', name: '奥平貞治', hat: 'kabuto_m' };
const K1212NL = typeof location === 'undefined' || !/[?&]k1212nl=0(&|$)/.test(location.search);
// 12/12 13時 クラウド 関ヶ原の持ち主（重さ・_f19_hikkakari SEED=1 の一番の山＝54.6秒 135ms：開戦六秒の福島正則の手と明石全登の手 計二十人を一コマで組む）：
//   将だけその場で作り、残りは一コマ二人ずつ（queue 'rest'・数と並びは同じ）（?k1212fk=0 で前）
const K1213II = typeof location === 'undefined' || !/[?&]k1213ii=0(&|$)/.test(location.search);
const K1212FK = typeof location === 'undefined' || !/[?&]k1212fk=0(&|$)/.test(location.search);
const K1212FO = typeof location === 'undefined' || !/[?&]k1212fo=0(&|$)/.test(location.search);   // 12/12 23時 福島・明石の手が遠景でも敵へ寄る
const lerp = (a, b, t) => a + (b - a) * t;
const K2OFF = typeof location !== 'undefined' && /[?&]k1212k2=0(&|$)/.test(location.search);
const K4OFF = typeof location !== 'undefined' && /[?&]k1212k4=0(&|$)/.test(location.search);
const K1212KYO_OFF = typeof location !== 'undefined' && /[?&]k1212kyo=0(&|$)/.test(location.search);
const K1OFF = typeof location !== 'undefined' && /[?&]k1212k1=0(&|$)/.test(location.search);
// 点 p と線分 a-b の平地の隔たり（島津の退く道すじに本人が立ったかを見る）
// 12/25 04:10 UTC クラウド 関ヶ原の持ち主：島津の退き口の道すじ（SHIMA_PATH）の上で p に一番近い点と、その隔たり
const pathNear = (p) => { let bx = SHIMA_PATH[0].x, bz = SHIMA_PATH[0].z, bd = 1e9; for (let i = 0; i + 1 < SHIMA_PATH.length; i++) { const a = SHIMA_PATH[i], b = SHIMA_PATH[i + 1], vx = b.x - a.x, vz = b.z - a.z, L = vx * vx + vz * vz, t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.z - a.z) * vz) / L)) : 0, x = a.x + vx * t, z = a.z + vz * t, d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; bx = x; bz = z; } } return { x: bx, z: bz, d: bd }; };
// 道すじから lim m より外の点は、道すじから lim m の所まで寄せる
const pathClamp = (p, lim) => { const n = pathNear(p); if (n.d <= lim) return { x: p.x, z: p.z }; const k = lim / n.d; return { x: n.x + (p.x - n.x) * k, z: n.z + (p.z - n.z) * k }; };
const segD = (p, a, b) => { const vx = b.x - a.x, vz = b.z - a.z, L = vx * vx + vz * vz; const t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.z - a.z) * vz) / L)) : 0; return Math.hypot(p.x - a.x - vx * t, p.z - a.z - vz * t); };
// 11/18 クラウド 持ち主：act bot の段ごとの討ち取りが 霧0・押し合い17・寝返り0・崩れ0・島津0（09:25）。寝返りの段と島津の段は、
//   本人の前の大谷方・島津の殿が旗の下に留まり、本人のそばで斬り合う相手が居なかった。本人の西（敵の側）から、本人へ斬りかかる小さな組を出す
//   （寝返りの段＝小早川に横を突かれ逃げ場を失って藤堂の手へなだれ込む大谷の兵／島津の段＝東軍の中を突っ切る島津の先駆け。どちらも史実の動き）
// 布陣の表の、その側の陣（本人から 90m 外・near に一番近い行）を戦場の端の十二m 内へ寄せた所（大谷の新手・なだれ込む波の出所）
function innerCamp(rt, team, P, near) {
  let T = null; try { T = fujinFor(rt); } catch (e) { T = null; }
  const lim = (rt.def.moveLim || 260) - 12;
  let o = null, bd = Infinity;
  for (const r of (T && T.rows) || []) {
    if ((r.side || 0) !== team || !Number.isFinite(r.x) || !Number.isFinite(r.z) || Math.hypot(r.x - P.x, r.z - P.z) < 90) continue;
    const q = { x: Math.max(-lim, Math.min(lim, r.x)), z: Math.max(-lim, Math.min(lim, r.z)) };
    if (rt.world && rt.world.walkable && rt.world.walkable(q.x, q.z) === false) continue;
    const d = Math.hypot(q.x - near.x, q.z - near.z);
    if (d < bd) { bd = d; o = q; }
  }
  // 12/19 07:00 UTC：この戦は布陣の表の行が無い（fujinFor の rows が空）ので、上は何も返さなかった。共通の隠しが使うその側の後詰の群れ（spawn_hide.js の edgeSpot・rt._edgeHost）を
  //   端の十二m 内へ寄せた所を出所にする（群れの所は隠しと同じ・本人から 90m 外の時だけ）
  const H = !o && rt._edgeHost && rt._edgeHost[team];
  if (H && Number.isFinite(H.x) && Math.hypot(H.x - P.x, H.z - P.z) >= 90) o = { x: Math.max(-lim, Math.min(lim, H.x)), z: Math.max(-lim, Math.min(lim, H.z)) };
  return o;
}
// 12/19 05:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0533・716秒 寝返りの段「兵が一息で飛んだ」逃げ場を失った大谷の兵 (-279,105)→(-260,105) ★★8回）：
//   本人のそばに組んだ波を、共通の隠し（campSpot）が布陣の表の西軍の陣（戦場の端 moveLim 260 の外）へ移し、端で引き戻されて飛んでいた。
//   大谷の新手（enemyFresh）と同じく、波も表の陣を端の十二m 内へ寄せた所に組み（popOk・共通の隠しに掛けない）、本人を的に駆けて来る（数・強さ・刃は同じ）。?k1219ra=0 で前
const K1219FK = typeof location === 'undefined' || !/[?&]k1219fk=0(&|$)/.test(location.search);   // 味方の新手・段A の援けを端の内の陣から出す
const K1219RA = typeof location === 'undefined' || !/[?&]k1219ra=0(&|$)/.test(location.search);
const K1219AO = typeof location === 'undefined' || !/[?&]k1219ao=0(&|$)/.test(location.search);   // 置き去りの藤堂の新手の残りを本人のそばへ寄せる
const K1219MV = typeof location === 'undefined' || !/[?&]k1219mv=0(&|$)/.test(location.search);   // 本人の九m 内で寄る途中に詰まった残りの者はその場で脇の持ち場に
const K1219AK = typeof location === 'undefined' || !/[?&]k1219ak=0(&|$)/.test(location.search);   // 明石全登の手は本人が十二m 内なら本人を的に
// 12/19 11:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1050・1059・1135 の三本で「戸田の横へ回り、大谷方を押し返せ」〔失〕）：黒田の備から戸田の横（-24,84）へ
//   百四十m 駆ける間に、大谷の新手（四秒ごとに本人へ向け直す）と寄せの呼び（eLull）が本人の西から斬り掛かり、本人は西の (-76,22) へ引き込まれて
//   持ち場に二十五秒いられなかった（行く道の上で足止め）。持ち場の段で本人が持ち場から五十m より遠い間は、新手を出さず、向け直しと寄せの呼びの的を持ち場にする
//   （敵は持ち場で待ち受け、着いた本人と斬り合う。数・強さ・刃は同じ）。?k1219ta=0 で前
// 12/19 12:50 UTC クラウド 関ヶ原の持ち主：義弘の隊の横への膨らみを道すじから十六m までに・豊久の殿の落ちない為の打ち切りを、捨て奸の段が戦の十八分に収まる所（960秒）までに早める
const K1219YL = typeof location === 'undefined' || !/[?&]k1219yl=0(&|$)/.test(location.search);
// 12/19 16:50 UTC クラウド 関ヶ原の持ち主：義弘の隊を共通の押し寄せ（lull_push）に取られたら道すじへ戻す。?k1219yp=0 で前
const K1219YP = typeof location === 'undefined' || !/[?&]k1219yp=0(&|$)/.test(location.search);
const K1219TA = typeof location === 'undefined' || !/[?&]k1219ta=0(&|$)/.test(location.search);
const K1219SR = typeof location === 'undefined' || !/[?&]k1219sr=0(&|$)/.test(location.search);   // 島津の波は義弘の隊の中から抜け出る
// 12/19 23:10 UTC クラウド 関ヶ原の持ち主：豊久の殿が共通の押し寄せ（lull_push の focus＝本人）で三十人余り本人一人を追う時は、本人だけを的にせず前の敵と斬り結ぶ。?k1219tf=0 で前
const K1219TF = typeof location === 'undefined' || !/[?&]k1219tf=0(&|$)/.test(location.search);
const K1224YN = typeof location === 'undefined' || !/[?&]k1224yn=0(&|$)/.test(location.search);   // 義弘の十m 内に寄ると旗本が斬りかかる（印に着いて何も起きない件）
const K1227MW = typeof location === 'undefined' || !/[?&]k1227mw=0(&|$)/.test(location.search);   // 寝返りの段：大谷勢が討ち尽くされても、逃げ込む大谷の兵の二組目（五十二秒）が出て、生きた組が尽きるまで崩れへ進めない（K1497）
const K1227HJ = typeof location === 'undefined' || !/[?&]k1227hj=0(&|$)/.test(location.search);
// 12/27 21:50 UTC クラウド 関ヶ原（足軽編）の持ち主 K1227TG（21:02 の [未]・2056-2 で戸田勝成を味方が討った＝本人百九十六m）：寝返りの段で平塚・戸田・二陣の将が弱って
//   とどめ待ち（heroFinishCap の heroWaitT）に入ったら、段の印をその将の組へ移して本人を呼ぶ（字は足さない・印だけ）。待つ間合いは二百六十m に広げ、待つ秒は百二十のまま（段は止まらない）。?k1227tg=0 で前
const K1227TG = typeof location === 'undefined' || !/[?&]k1227tg=0(&|$)/.test(location.search);   // 芯が無い時は大谷の本陣の幕の裏から
// 12/27 16:50 UTC クラウド 関ヶ原の持ち主 K1227KL：act bot 携帯 1624 で崩れの段が八百四十七秒に始まり、伊勢街道の逃げ込む組（宇喜多の兵）の先出しと着いた時の十人の組が
//   「戦の八百秒より前だけ」の縛りで出ず、討0 では島津が動かない縛り（K1226KZ2）とぶつかって段が二百四十秒（1630 は六百六十四秒に始まり八十九秒）・戦が千二百二十五秒で切り上げ。
//   討つまで進まないのだから組は八百秒の後も同じに出す（数・刃・出し方は八百秒より前と同じ）。?k1227kl=0 で前
const K1227KL = typeof location === 'undefined' || !/[?&]k1227kl=0(&|$)/.test(location.search);
const K1227RO = typeof location === 'undefined' || !/[?&]k1227ro=0(&|$)/.test(location.search);   // 逃げ込む大谷の兵は本人の二十〜七十m の大谷方の組の芯から
// 12/26 16:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 1645 の★★二つ・K175「印に着いても六秒なにも起きない」）K1226HM：
//   ①寝返りの段の始めに平塚の隊の印を立て直す時、霧の段で討てる者が尽きて下げた組（討てない将一人）にも立て直し、本人は将の横で何も起きなかった。
//     討てる者が三人を切った組には印を立て直さない（残りの組の印へ。数と強さは同じ）
//   ②義弘の十m 内で旗本の二人を向き直らせる時、殿・先駆けが尽きていると移す先が無く台詞だけだった。移す先が無ければ空の『義弘の旗本』の組を
//     その場に立て、二人をそこへ移して本人に斬りかからせる（湧かせない・数と刃は同じ）。?k1226hm=0 で前
// 12/26 18:20 UTC クラウド 関ヶ原の持ち主（K1226HM の続き）K1226OH：寝返りの段で印の無い回は大谷の旗本へ印。?k1226oh=0 で前
const K1226OH = typeof location === 'undefined' || !/[?&]k1226oh=0(&|$)/.test(location.search);
// 12/27 01:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0125・503秒 倒れ／0130 も同じ足跡）K1227JN：戸田の横の段の終わりに退く戸田方を追って、
//   試しの遊び手が藤川台の大谷の陣の口（-77〜-92, 62〜86）まで入り、次の持ち場『大谷勢の前進』（藤堂の旗 七十m 東）へ戻らず、陣の旗本と『前へ出る大谷勢』の真ん中で囲まれた。
//   合戦の段の持ち場と立て直しの間、遊び手が大谷の陣の四十二m 内にいて持ち場の印から四十m より遠い時は、印の方へ走って戻す（試しの遊び手だけ・人の遊びと敵は同じ・紙 docs/specs/sekigahara_jinguchi_1227.md）。?k1227jn=0 で前
const K1227JN = typeof location === 'undefined' || !/[?&]k1227jn=0(&|$)/.test(location.search);
const K1226HM = typeof location === 'undefined' || !/[?&]k1226hm=0(&|$)/.test(location.search);
const killable = (g) => (g && g.units ? g.units.filter((u) => u.alive && !u.fleeing && !u.invuln && !u.gone).length : 0);
// K1226KZ：足跡 1205×2＝組は着く前に藤堂の手に討たれ（十人→七人→尽きる）、本人の討1 のまま段が進んだ。本人がこの組で四人討つまで、味方の刃では命の三割より下へ削らない
const K1756KZ2N = typeof location === 'undefined' || !/[?&]k1756kz2n=0(&|$)/.test(location.search);
function kzHook(rt, F) {
  if (F._kzHook) return;
  F._kzHook = true;
  const H = rt.army.hooks, prev = H.rescueDamage;
  H.rescueDamage = (u, a, src) => {
    a = prev ? prev(u, a, src) : a;
    if (!(a > 0) || !F.kzG || u.group !== F.kzG || F.step !== 3 || !src || src.isPlayer || src.team === u.team || rt.stats.kills - F.kzK >= 4) return a;
    // K1227TO ④：一人目を本人が討つまで、立っている者が三人になったら味方の刃は通らない（〇なら一撃の決まりも掛からない）。四人より多い間は今まで通り一撃で倒れる
    //   （十人とも残すと、本人の回りに八人が残って遊び手が斬り込めず逃げ回り、三百秒 討〇だった）
    // 1/02 07:55 UTC クラウド 関ヶ原の持ち主 K0102KP（足跡 kz7 三本目：段の頭で本人が落ち武者を一人討ち k3＝1 のまま、来た組八人が本人の十三〜二十m で味方に十四秒で四人へ削られ
    //   士気 -6 で崩れ、本人の討0 で百五十秒の打ち切りへ）：守りは『この組が来てから本人が討ったか』で見る（組ごとに初めて刃を受けた時の討を覚える）。?k0102kp=0 で前
    const kp0 = K0102KP ? (u.group._kpK0 ??= rt.stats.kills) : F.k3;
    if (K1227TO && rt.stats.kills <= kp0) { let n = 0; for (const o of u.group.units) if (o.alive && !o.gone && !o.fleeing && !o.surrender) n++; return n > 3 ? a : 0; }
    if (K0102KN) { const need = 4 - (rt.stats.kills - F.kzK); let n = 0; for (const o of u.group.units) if (o.alive && !o.gone && !o.fleeing && !o.surrender) n++; return n > need ? a : 0; }
    if (K1227TO) return a;   // 一人目の後は一撃のまま（共通の止め K0101YK で三割に留めると、四人討つまで倒れない兵が残る）
    return Math.min(a, Math.max(0, u.hp - u.maxHp * 0.3));
  };
}
function rushAt(rt, name, off, lk, list, at) {
  const P = rt.player && rt.player.u;
  if (!P || !P.alive || rt.flags.ending) return null;
  let from = { x: P.pos.x + off.x, z: P.pos.z + off.z };
  if (at) { from = { x: at.x, z: at.z }; off = { x: at.x - P.pos.x, z: at.z - P.pos.z }; }   // K1226KZ：出所を名指し（映らない所）
  const cp = !at && K1219RA && lk.flag !== 'shimazu' ? innerCamp(rt, 1, P.pos, from) : null;   // 島津の退き口の波は道の上（本人の前後）から出す＝今まで通り
  if (cp) from = cp;
  // 12/19 20:55 UTC クラウド 関ヶ原の持ち主（act bot 携帯 2036-2 の足跡・二秒ごと）：島津の段の『島津の先駆け』は本人の前（道の上）に組まれ、見える所なので
  //   共通の隠し（spawn_hide）が西の端の群れへ移し、百七十六m 先から五十秒かけて歩いて来た（着いた時は段の半ば・二の組は二百三十m 先で出て段の終わりに崩れた）。
  //   先駆けは義弘の隊（道を東へ抜ける本物の兵と旗の列）の中から抜け出て本人の組へ斬り込む（その場で湧かせない・端からも歩かせない）。義弘の隊の芯が本人から
  //   二十m より遠い時だけ、その芯から組む（popOk）。数・強さ・刃は同じ。?k1219sr=0 で前
  let sr = null;
  if (K1219SR && lk.flag === 'shimazu') {
    const Y = rt.flags.yoshi, ys = Y && Y.count && (Y.units || []).filter((u) => u.alive && !u.gone);
    if (ys && ys.length) {
      const c = { x: ys.reduce((a, u) => a + u.pos.x, 0) / ys.length, z: ys.reduce((a, u) => a + u.pos.z, 0) / ys.length };
      if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 20) sr = c;
    }
  }
  // 12/27 04:20 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0347 の足跡・寝返りの段 675〜855秒）：本人が大谷の陣 (-110,62) へ入った後、逃げ込む大谷の兵（各八〜十人）は
  //   innerCamp で遠くの陣の端へ移され本人から 64〜103m に組まれ、百八十秒のうちに着かず山場が「空き（討1）」になった。島津の先駆け（K1219SR）と同じく、
  //   本人から二十〜七十m に居る大谷方の本物の兵の組（旗本・平塚・戸田・大谷の新手）の芯から抜け出させる（湧かせない・数と刃は同じ）。無ければ今まで通り。?k1227ro=0 で前
  if (!sr && cp && K1227RO) {
    let bd = Infinity, bc = null;
    for (const h of rt.army.groups) {
      if (!h || h._rushOtani || h.faction !== 'otani' || h.team === P.team || h.routed || !(h.count >= 3)) continue;
      const us = (h.units || []).filter((u) => u.alive && !u.gone);
      if (us.length < 3) continue;
      const c = { x: us.reduce((a, u) => a + u.pos.x, 0) / us.length, z: us.reduce((a, u) => a + u.pos.z, 0) / us.length };
      const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
      if (d > 20 && d < 70 && d < bd) { bd = d; bc = c; }
    }
    if (bc) { sr = bc; from = bc; off = { x: bc.x - P.pos.x, z: bc.z - P.pos.z }; }
    // 12/27 13:40 UTC クラウド 関ヶ原の持ち主（08:05 の残り K1227HJ）：大谷方の組が皆尽きた後は芯が無く、innerCamp の遠い端（本人から百十〜百三十m）に組まれて
    //   着くまで三十秒ほど掛かった。大谷吉継の本陣（藤川台 (-104,62)・幕の西の裏）から逃げ出させる（幕の陰で映らない・湧かせる数と刃は同じ）。本人から二十〜百m の時だけ。?k1227hj=0 で前
    if (!bc && K1227HJ) {
      const hq = { x: -114, z: 62 }, d = Math.hypot(hq.x - P.pos.x, hq.z - P.pos.z);
      if (d > 20 && d < 100 && d < Math.hypot(cp.x - P.pos.x, cp.z - P.pos.z) && !(rt.world && rt.world.walkable && rt.world.walkable(hq.x, hq.z) === false)) { sr = hq; }
    }
  }
  if (sr) { from = sr; off = { x: sr.x - P.pos.x, z: sr.z - P.pos.z }; }
  const g = enemyGroup(rt, { faction: lk.flag === 'shimazu' ? 'shimazu' : 'otani', name, anchor: from, facing: cp && !sr ? Math.atan2(P.pos.x - cp.x, P.pos.z - cp.z) : Math.atan2(-off.x, -off.z), aggro: 16, width: 8, speed: 3.4, dmgMult: 0.6 }, dress(list, lk));
  if (cp || sr || at) g.popOk = true;
  g.order = 'attack'; g.seekRange = 45; g.anchor = { x: P.pos.x, z: P.pos.z };
  // 11/18 16:50 クラウド 持ち主：的を付けないと組は周りの藤堂の兵とぶつかって本人まで来なかった（寝返り・崩れ・島津の段の討ち取りが毎回0）。
  //   本人を的にする。本人の命が六割を切ったら的を外す（update。根白坂・樫井の huntPlayer と同じ放し方）
  g.focus = P;
  // 11/18 17:40 クラウド 持ち主：組は本人の9〜17m まで来ても、三歩半の内の藤堂の兵に先に応戦して本人の五m 内に入らなかった（描かずの見張り）。
  //   本人が十歩の内なら、手前の兵より本人へ打ち込む（田野・道明寺の focusMeFirst と同じ。数・傷の重さは同じ・命六割で放すのも同じ）
  g.focusMeFirst = true; g.focusMeRange = 10;
  // 11/18 クラウド 持ち主：組が一つの塊で着くと、本人の四歩半の内に三人が一度に入り、act bot は退いて構えるだけ（寝返りの段の討ち取り 0/0/0）。
  //   逃げ場を失ってなだれ込む兵は列が伸びて二人ずつ着く形にする（後ろの者ほど四歩半ずつ遠くから。数・傷の重さは同じ）
  const ol = Math.hypot(off.x, off.z) || 1;
  const L3 = (rt.def.moveLim || 260) - 3;
  g.units.forEach((u, i) => { const k = at ? (i % 3) * 1.5 : Math.floor(i / 2) * 4.5; u.pos.x += off.x / ol * k; u.pos.z += off.z / ol * k; if (cp) { u.pos.x = Math.max(-L3, Math.min(L3, u.pos.x)); u.pos.z = Math.max(-L3, Math.min(L3, u.pos.z)); } });
  soften(g);
  g._rushOtani = lk.flag !== 'shimazu'; g._bornT = rt.t; g._bornD = Math.round(Math.hypot(from.x - P.pos.x, from.z - P.pos.z));
  (rt.flags.rush || (rt.flags.rush = [])).push(g);
  return g;
}
// 四方輿：四方に柱を立て、簾を巻き上げた屋形の輿。二本の長柄。地に下ろした形（徳川編の関ヶ原と同じ作り）
let KOSHI_MAT = null;
function koshi(world, x, z, rot) {
  const M = KOSHI_MAT || (KOSHI_MAT = { wood: new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.8 }), lac: new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: 0.45 }), su: new THREE.MeshStandardMaterial({ color: 0x8a7a52, roughness: 0.95 }) });
  const g = new THREE.Group();
  // 11/22 重さ（K493）：板と柱の十五個を一つずつ描いていた→材質ごとに一つの形へ焼いて三回に（形と色は同じ）
  const parts = new Map();
  const box = (w, h, d, px, py, pz, m) => { const geo = new THREE.BoxGeometry(w, h, d).translate(px, py, pz); (parts.get(m) || parts.set(m, []).get(m)).push(geo); };
  box(1.2, 0.1, 1.4, 0, 0.08, 0, M.lac);
  for (const sx of [-0.56, 0.56]) for (const sz of [-0.66, 0.66]) box(0.07, 1.6, 0.07, sx, 0.9, sz, M.lac);
  box(1.45, 0.1, 1.7, 0, 1.72, 0, M.lac); box(1.1, 0.1, 1.35, 0, 1.82, 0, M.lac);
  for (const sz of [-0.66, 0.66]) box(1.1, 0.12, 0.12, 0, 1.6, sz, M.su);
  box(1.1, 0.2, 0.05, 0, 0.28, -0.68, M.wood); box(0.05, 0.2, 1.3, -0.58, 0.28, 0, M.wood); box(0.05, 0.2, 1.3, 0.58, 0.28, 0, M.wood);
  for (const sx of [-0.68, 0.68]) box(0.08, 0.08, 4.6, sx, 0.2, 0, M.wood);
  for (const [m, list] of parts) { g.add(new THREE.Mesh(mergeGeometries(list), m)); list.forEach((q) => q.dispose()); }
  g.position.set(x, world.heightAt(x, z), z); g.rotation.y = rot;
  return g;
}
const MIST = { r: 0.8, g: 0.82, b: 0.81 };   // 朝霧の色

// 11/29 クラウド 関ヶ原の一時間の持ち主（K564・iPhone 高 426秒の描く回数 328・幟の束だけで 32）：幟を 5・5.6・6・6.2・7 の高さで作り、
//   幟の束（props.js noboriBatch）が家×高さ×布三形に割れていた。形は一つの高さ（5・備の幟と同じ）で作り、元の高さは組の縦の伸び縮みで写す（見た目は今まで通り。真田丸・高遠と同じ手）
const SEKI_NB_H = 5;
// 11/29 08:50 クラウド 関ヶ原の一時間の持ち主（K564 の続き）：幟の束はさらに家×布の三形（はためきの違い）で割れ、十一家で三十三の束になり得た。
//   この戦の陣の幟は家ごとに一つの布の形に揃える（家と家の間では形が違う・一本ごとの丈と幅と傾きの揺れは今まで通り）
const SEKI_NB_CLOTH = new Map();
function nobori(world, x, z, kind, h = 5) {
  const g = noboriRaw(world, x, z, kind, SEKI_NB_H); if (h !== SEKI_NB_H) g.scale.y *= h / SEKI_NB_H;
  const fl = g.children[0];
  if (fl && fl.geometry) { const c = SEKI_NB_CLOTH.get(kind); if (!c) SEKI_NB_CLOTH.set(kind, fl.geometry); else fl.geometry = c; }
  return g;
}
// 軽い大軍の合戦（world.addClash）を置く。音と硝煙は戦の側のもの。A・B に team と faction を渡すと、プレイヤーが寄った所は本物の兵に替わる
// 待ちの間の大軍どうし（clash）を黙らせる・戻す（K491：開戦の前に鉄砲・矢・打ち合いの音を鳴らさない）
function hush(c, q) {
  if (!c || !c.o) return;
  for (const S of [c.o.A, c.o.B]) {
    if (!S) continue;
    if (q) { S._g = S.guns; S._b = S.bows; S.guns = false; S.bows = false; } else if ('_g' in S) { S.guns = S._g; S.bows = S._b; }
  }
  c.o.soundDelay = q ? 1e6 : undefined; c.o.shoutDelay = q ? 1e6 : undefined;
  if (c.fx) { c.fx.snd = q ? 1e6 : 1; c.fx.shout = q ? 1e6 : 3; c.fx.gun = q ? 1e6 : 5; c.fx.bow = q ? 1e6 : 7; }
}

export function clash(rt, o) {
  return rt.world.addClash({ rt, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz), ...o });
}

// 一斉射：味方の鉄砲組（guns。isGun の組）を込めたまま待たせ、敵の隊（foe）が r まで寄ったら「放て」で一度に撃たせる。
// 撃った時に敵の気（morale）を hit だけ落とし、崩れやすくする。clash を渡すとその軽い大軍も撃つ。update で毎コマ volleyTick を呼ぶ
export function volleyTick(rt, dt, V) {
  if (!V || V.st === 2) return;
  const guns = V.guns().filter((g) => g && g.count && !g.routed);
  const foe = V.foe();
  if (!guns.length || !foe || !foe.count || foe.routed) { for (const g of guns) g.holdFire = false; if (V.st === 1) V.st = 2; return; }
  if (!V.st) { V.st = 1; V.t = 0; for (const g of guns) g.holdFire = true; if (V.wait) rt.say(V.who, V.wait, 2.5); }
  V.t += dt;
  const a = guns[0].center();
  let d = Infinity;
  for (const u of foe.units) if (u.alive) d = Math.min(d, Math.hypot(u.pos.x - a.x, u.pos.z - a.z));
  if (d > (V.r || 30) && V.t < (V.max || 50)) return;
  V.st = 2;
  for (const g of guns) g.holdFire = false;
  rt.say(V.who, V.line || '引きつけた……放てぇっ！', 2);
  rt.banner('一斉射', V.sub || '敵の前が崩れる');
  rt.army.play('volley', a, 1.5);
  if (V.clash) V.clash.volley(V.side || 'A');
  foe.morale = Math.max(0, foe.morale - (V.hit || 30));
  if (V.then) rt.after(1.5, () => V.then(rt));
}

const sekigahara = {
  resumeSteps: [[1, 'open'], [2, 'turn'], [3, 'collapse']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  // 敵の打ち込みの重さ（bot が楽に勝ちすぎたので締める。player.js の takeDamage）
  foeHit: 1.0,   // 11/10：突っ込む遊び手が大谷勢の押し返しで毎回倒れたので 1.1 → 1.0（西軍の強さは数と押し返しで見せる）
  // 11/10 夜：大谷勢の騎馬（bhelp.js の horseList が敵の組に足す）の一太刀が重く、歴史好きの遊び手も段A で三太刀で倒れた。騎馬の上限の傷も一緒に軽くする
  playerTaken: 0.6,
  mainGoalOpen: true,   // 12/05 クラウド 持ち主：崩れの段で勝ちの印を立てても、島津の退き口の任務が残る間は右上の目標の札を外さない（goals5.js）
  heroAssist: true,   // 11/18 21:30 クラウド持ち主：押し合いの段は藤堂の兵と肩を並べて槍を入れる。本人が命の四分の一を削った兵は、味方がとどめでも本人の手柄（battle.js onKill・今福と同じ。突き53で討ち取り10＝一人に五太刀だった）
  spawn: { x: TODO.x + 4, z: TODO.z + 3, heading: -Math.PI / 2 },
  shingun: { weather: { time: 'morning', mist: 75, keep: true } },   // 12/08 kaito 進軍の序：前夜の雨の後、霧の夜明けを隊列で陣へ進む（march_prologue.js）
  farSeparateIdleAttack: true,   // 12/04 クラウドか：遠くの押し合いで止まった攻める組（押し返す大谷勢など）が一点に重ならないよう間を空ける（army_move.js）
  compactDestinationArea: true,   // 12/05 15:45 UTC クラウド 関ヶ原の持ち主：描いた 874×402 の300秒（押し返しの段）で、持ち場の白い輪が本人の足元から画面の横いっぱいを太く横切った。画面の三分の一を超える輪は描かず旗の足元の小さな枠にする（到着の判定は同じ・天王寺・田野・野田福島と同じ）
  moveLim: 260,   // 11/15 K338：天王寺の出来へ。兵の歩ける枠を 176→260（道は ±178 まで延びていた。地面は 300）
  // K338：伝令の騎馬が東軍の陣（藤堂の手・押し出す先・後ろの道）を巡る（天王寺と同じ courierPath）
  courierPath: [[TODO.x + 10, TODO.z + 14], [TODO.x + 30, TODO.z - 4], [FRONT.x + 14, FRONT.z + 20], [FRONT.x - 6, FRONT.z + 34], [TODO.x + 10, TODO.z + 14]],
  courierN: 3,
  // 11/18 クラウド 持ち主：描かずの通しで、命は満ちたまま息が切れて退く（playbot survive の tired）が続き、退く足で持ち場から40〜100m 離れていた
  //   （戸田の横・大谷勢の前進の〔失〕と、霧の中で藤堂の旗を離れた〔失〕）。守る段と霧の間は、持ち場の外へ遠ざかる退きの一歩を取らない
  //   （近づく一歩・内の一歩は今のまま。命が三割半を切ったら縛らない。人も旗の下で息を整える）
  // 11/21 10:30 クラウド 持ち主：act bot（0829・0832）で任務達成（722・726秒）の後に空馬へ四〜六回手綱を掛けて「馬に乗れなかった★★」。
  //   締めの間は馬を取りに行かない（有岡と同じ）
  // 11/21 14:40 クラウド 持ち主（K582 携帯の関所）：act --mobile 1426・1438 で島津の退き口の段（step 4）に島津の将の空馬へ五〜六回手綱を掛け、
  //   斬りかかる島津の中で一・五秒の手綱取りが続かず「乗れなかった★★」・馬を追って道から八十m 外れた。足軽は退き口を受ける持ち場を離れない
  botMountAllowed: (b) => !b.flags.ending && !b.over && b.flags.step !== 4,
  // 11/28 14:40 UTC クラウド sekigahara 持ち主（K582）：act bot 携帯 1241 で、捨て奸の段（C）に入った二秒後（719秒・命100）に
  //   訳の出ない『主の任務を果たせなかった』で終わった。豊久の殿を崩した所で勝ちの印を null にして段C を待つ間に、どこかが締めを呼ぶと
  //   battle.js は勝ちと見ない。殿は崩してあるので、倒れ・味方の大将・訳のある負け以外の締めは勝ちとして受け、呼んだ元を記録に残す
  onFinish(rt, info) {
    const F = rt.flags;
    if (!F.dpC || F.ending || rt.tracker.main !== null || info.down || info.taisho === 'a' || info.failureReason) return;
    try { console.warn('関ヶ原：捨て奸の段の間に締め', JSON.stringify(info), (new Error().stack || '').split('\n').slice(2, 6).join(' / ')); } catch (e) { /* 記録だけ */ }
    F.stemaStrayEnd = Math.round(rt.t);
    rt.tracker.main = true;
  },
  // 12/05 クラウド 関ヶ原の持ち主：手を離した本人（player.js autoLead）は画面のピンへ歩くが、霧の間はそれが高虎でなく、
  //   進軍の道の始め (85,91) から西へ (-11,85) まで歩いて高虎の四十m 外に立った（描かずの通し・立つだけ）。霧の間は高虎の脇へ歩く
  autoLeadTarget(rt) {
    const F = rt.flags, t = F.todoU;
    if (!t || !t.alive || F.strayed || (F.step || 0) > 1 || !(F.fog > 0.25)) return null;
    return { x: t.pos.x + 3, z: t.pos.z + 3, r: 4 };
  },
  botRetreatStepAllowed(b, step) {
    const u = b.player && b.player.u; if (!u || u.hp < u.maxHp * 0.35) return true;
    const F = b.flags, c = F.dp && F.dp.cur;
    let at = null, lim = 0;
    if (c && c.s.kind === 'hold' && c.at) { at = c.at; lim = (c.botRadius || 14) + 24; }
    else if (F.step >= 1 && F.fog > 0.25 && !F.strayed && F.todoU) { at = F.todoU.pos; lim = 18; }
    if (!at) return true;
    const ds = Math.hypot(step.x - at.x, step.z - at.z);
    return ds <= lim || ds < Math.hypot(u.pos.x - at.x, u.pos.z - at.z);
  },
  world: {
    seed: 160,
    groundHalf: 300, moveLim: 260,   // K338：本当の広さへ（天王寺と同じ枠）
    overheadViewFar: 900,   // K338：真上の布陣で地面の端が欠けない
    drawLow: true,   // K338：携帯の重さ（天王寺と同じ）
    soloPools: 44,   // 11/29 K564【難】クラウドせ：崩れの刻に一人だけの形の入れ物が三十二で満ち、体の束が割れていた（units.js の soloDraw）
    noboriSam: true, noboriBand: 2, blockForm: true,   // K338：備ごとの幟の林と厚い四角の備（天王寺と同じ）
    time: 'day',
    mood: 'morning',   // 朝霧の中で始まった戦（朝の光）
    muddy: 0.45,   // 夜来の雨で足もとがぬかるむ
    paths: [[[178, 4], [90, 8], [30, 16], [-20, 14], [-70, 6], [-178, -4]], [[-20, 14], [-60, -60], [-100, -150]], [[20, 20], [60, 78], [110, 104], [178, 122]]],
    height(x, z) {
      let h = 0.6 * Math.sin(x * 0.03) * Math.cos(z * 0.03) + 0.4 * Math.sin(z * 0.05 + x * 0.03);
      // 松尾山（南西）・天満山・笹尾山（西）・南宮山（南東）・桃配山（東）
      h += 32 * gauss(x, z, MATSUO.x, MATSUO.z + 8, 2200) + 14 * gauss(x, z, -122, 8, 1400) + 18 * gauss(x, z, -122, -122, 1300);
      h += 30 * gauss(x, z, 160, 160, 3000) + 9 * gauss(x, z, 150, -6, 900);
      // まわりの山並み（盆地）
      h += Math.max(0, Math.abs(z) - 150) * 0.35 + Math.max(0, -x - 150) * 0.3;
      return h;
    },
    tint(x, z, h, c) {
      // 雨上がりの田は湿って黒ずむ
      if (Math.abs(x) < 70 && Math.abs(z) < 110) c.setRGB(c.r * 0.9, c.g * 0.92, c.b * 0.86);
      if (h > 8) c.setRGB(c.r * 0.85, c.g * 0.95, c.b * 0.85);
    },
    clear: (x, z) => Math.abs(x) < 80 && Math.abs(z) < 100,
    fieldStage: 'ripe',   // 稲の育ちと水の有無を合わせる（細かな収穫時期は推定）
    paddy(x, z) {
      if (x < -50 || x > 90 || z < -90 || z > 96) return 0;
      if (Math.abs(z - 14) < 6) return 0;
      if ((Math.floor(x / 13) + Math.floor(z / 11)) % 3 === 1) return 0;
      const ex = Math.min(((x % 13) + 13) % 13, 13 - ((x % 13) + 13) % 13), ez = Math.min(((z % 11) + 11) % 11, 11 - ((z % 11) + 11) % 11);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.8;
    },
    streams: [{ pts: FUJI, w: 4, depth: 1.0 }],
    trees: 360,
    treeVariants: 2,   // K564【難】11/30 クラウドせ：寝返りの段 iPhone 高の重い向きで木の束（幹・葉・芯・遠くの絵×替え）が四十ほど描かれ 343 回で線280越え。手取川と同じく替えを二つずつに
    tufts: 4000,
    treeDensity: (x, z) => (Math.abs(x) > 90 || Math.abs(z) > 110 ? 1 : 0.2),
    // 12/25 10:40 UTC クラウド 関ヶ原の持ち主（07:52 の [未]・枝 sekigahara-ki-1225 は木を西へ移して budget gate ✕）：大谷の本陣（-104,62）の幕の内に木立（-100,60）の木が六〜七本立ち布を突き抜けていた。
    //   元の輪は木無しで残し（見通しは同じ）、本陣の北西の裏（-118,76・半径五m）に八本だけ置く（十八本→八本で木は減る）。?k1225ki=0 で前
    groves: K1225KI ? [{ x: MATSUO.x, z: MATSUO.z, r: 22, n: 40 }, { x: -100, z: 60, r: 12, n: 0 }, { x: 60, z: -60, r: 12, n: 16 }, { x: -118, z: 76, r: 5, n: 8 }]
      : [{ x: MATSUO.x, z: MATSUO.z, r: 22, n: 40 }, { x: -100, z: 60, r: 12, n: 18 }, { x: 60, z: -60, r: 12, n: 16 }],
  },
  // 11/21 cloud-19（kaito_now③ 天王寺の出来に・120秒の画で足もとが刈った芝のように整っていた）：身の回りの当時の場（timeslip_field.js）。
  //   慶長五年九月十五日は今の十月下旬・前夜の雨で畠はぬかるむ。藤堂の持ち場と押し出す先ほど踏み荒らし、倒れた槍・旗が多い。川面には置かない（streams）
  namedLater: K1212NL ? [
    { type: 'busho', faction: 'shimazu', o: { ...SHIMAZU, name: '島津義弘', invuln: true, horse: true, hat: 'kabuto_w', haori: 0x2a2626 } },
    { type: 'busho', faction: 'shimazu', o: { ...SHIMAZU, name: '島津豊久', horse: true, invuln: true, hat: 'kabuto_m', haori: 0x3a2a22 } },
    { type: 'busho', faction: 'otani', o: { ...OTANI, name: '木下頼継', horse: true, invuln: true, hat: 'kabuto_m', haori: 0x3a2a22 } },
    { type: 'busho', faction: 'otani', o: { ...OTANI, name: '大谷吉勝', horse: true, invuln: true, hat: 'kabuto_m', haori: 0x3a2a22 } },
    { type: 'samurai', team: 0, faction: 'tokugawa', o: { ...KOBA, name: '平岡頼勝', horse: true, hat: 'kabuto_m', haori: 0x4a2a1c } },   // 498秒 小早川の兵の頭
    ...(K0102OD ? [{ type: 'samurai', team: 0, faction: 'tokugawa', o: { ...OKUDAIRA } }] : []),   // 同じ組の目付（RS0102-02）
    { type: 'samurai', team: 0, faction: 'tokugawa', o: { flag: 'wakisaka', name: '脇坂安治', horse: true, hat: 'kabuto_m' } },   // 526秒 脇坂・朽木の兵の頭（42ms）
    // 12/12 13時（K1212FK）：開戦六秒の福島正則・明石全登（一人 33〜37ms）。姿は setup の後の allyGroup・enemyGroup の dress と同じ
    ...(K1212FK ? [
      { type: 'busho', team: 0, faction: 'tokugawa', o: { flag: 'fukushima', name: '福島正則', invuln: true, hat: 'kabuto_m', haori: 0x2a2a2a } },
      { type: 'busho', faction: 'ukita', o: { ...UKITA, name: '明石全登', invuln: true, hat: 'kabuto_m', haori: 0x3a2a2a } },
    ] : []),
    // 12/13 02 UTC クラウドわ（重さ・_f19 SEED=1 の一番の山＝12.1〜12.2秒 抜け駆けの井伊直政 34ms・松平忠吉 32ms を出るコマで組む）：姿は nuke の dress(II) と同じ。?k1213ii=0 で前
    ...(K1213II ? [
      { type: 'busho', team: 0, faction: 'ii', o: { ...II, name: '井伊直政', invuln: true, horse: true, hat: 'kabuto', haori: 0 } },
      { type: 'samurai', team: 0, faction: 'ii', o: { ...II, name: '松平忠吉', invuln: true, horse: true, hat: 'kabuto_m' } },
    ] : []),
  ] : undefined,
  namedKeepMax: (K1212FK ? 8 : 6) + (K1213II ? 2 : 0) + (K0102OD ? 1 : 0),   // 上の六人（K1212FK で八人）を取り置く（一人 1MB ほど）
  timeslip: { ...(K1212SP ? { drawGround: true, laySpear: fitGroundSpear } : {}), wet: 0.55, dust: 0.2, trample: 0.4, debris: 1.2, arrows: K1212AR ? 0.2 : 0.6, grass: 0x8c9658, grassTints: [0xffffff, 0xe0dcb0, 0xc0b888], grassH: 0.75, fights: [[TODO.x, TODO.z, 30], [FRONT.x, FRONT.z, 34]] },

  setup(rt) {
    const W = rt.world;
    timeslipField(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗（def.timeslip）
    const F = rt.flags;
    F.step = 0;
    F.fog = 1;
    rt.army.heroAssistAll = true;   // 名無しの兵への本人の傷も数える（army_combat.js・def.heroAssist）
    // ---- 東軍：藤堂高虎の手（自分の持ち場）と、京極高知の手 ----
    // 11/19 クラウドさ（kaito_now 3「関ヶ原を天王寺の出来に・主人公が一人にならない」）：携帯で始まりの本人の60m内の本物が52人（天王寺179）。本人の周りの五つの手は 0.65×0.8 に削らず定義の数で立てる（fullStrength）
    // 11/22 クラウド 関ヶ原の一時間の持ち主（K564 落ちない・記憶4GB の見なし ?mem=4・予算205）：始めの二十〜四十秒に本物の兵が 242〜246（今の main の描かずの数え）。
    //   越えの元は前線の六つの手（藤堂・二陣・京極・寺沢・平塚・戸田）で、戻せる隊も無い（noFake）。記憶の少ない端末でだけ、この六つの足軽を予算の割合（4GB は 0.82）に詰める。名のある将・侍・鉄砲・弓は同じ。8GB 以上は今まで通り
    const memN0 = (n) => (MEM_BUDGET.real ? Math.max(1, Math.round(n * capK(rt))) : n);
    let capCut = 0;   // K1223CAP：上限のある時に削った味方の足軽（今の隊の分）
    const memN = (n, k) => { const m = memN0(n); if (!k || !K1223CAP || !REALCAP_Q) return m; const r = Math.max(4, Math.round(m * k)); capCut += m - r; return r; };
    const capBack = (g, last) => { if (!last) return; /* 12/23 04 UTC：四つの手ごとに軽い大軍を立てると幟と束が四組ふえ三角が +22%（gate ✕）。削った分は一組にまとめて二陣の後ろへ */ if (capCut >= 12 && g) { try { rt.army.capFill(g, capCut); } catch (e) { /* 見せの兵が立たなくても戦は止めない */ } } capCut = 0; };
    const todo = allyGroup(rt, { faction: 'tokugawa', fullStrength: true, name: '藤堂高虎の手', anchor: { ...TODO }, facing: -Math.PI / 2, width: 14, aggro: 7, noRout: true, formation: 'yari', order: 'hold' },
      dress([{ type: 'samurai', n: 1, o: { name: '藤堂高虎', invuln: true, horse: true, hat: 'kabuto_t', haori: 0x3a2a1a } }, { type: 'ashigaru', n: memN(22, 0.8) }, { type: 'gun', n: 4 }], TODO_LK));
    capBack(todo);
    todo.defMult = 1.3; todo.dmgMult = 0.8;
    F.todo = todo; F.todoU = todo.units[0];
    F.kyo = allyGroup(rt, { faction: 'tokugawa', fullStrength: true, name: '京極高知の手', anchor: { x: 18, z: 78 }, facing: -Math.PI / 2, width: 12, aggro: 7, noRout: true, formation: 'yari', order: 'hold' },
      dress([{ type: 'samurai', n: 1, o: { name: '京極高知', hat: 'kabuto_m', haori: 0x2a2a3a } }, { type: 'ashigaru', n: memN(18, 0.6) }], { flag: 'kyogoku' }));
    capBack(F.kyo);
    F.kyo.defMult = 1.3; F.kyo.dmgMult = 0.8;
    F.todo2 = allyGroup(rt, { faction: 'tokugawa', fullStrength: true, name: '藤堂の二陣', anchor: { x: 30, z: 38 }, facing: -Math.PI / 2, width: 12, aggro: 7, noRout: true, formation: 'yari', order: 'hold' },
      dress([{ type: 'samurai', n: 2, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: memN(18, 0.6) }, { type: 'bow', n: 3 }], TODO_LK));
    capBack(F.todo2);
    F.tera = allyGroup(rt, { faction: 'tokugawa', fullStrength: true, name: '寺沢広高の手', anchor: { x: 28, z: 94 }, facing: -Math.PI / 2, width: 12, aggro: 7, noRout: true, formation: 'yari', order: 'hold' },
      [{ type: 'samurai', n: 1, o: { name: '寺沢広高', hat: 'kabuto_m', haori: 0x3a2a2a } }, { type: 'ashigaru', n: memN(16, 0.6) }, { type: 'gun', n: 3 }]);
    capBack(F.tera); capBack(F.todo2, true);
    for (const g of [F.todo2, F.tera]) { g.defMult = 1.3; g.dmgMult = 0.8; }
    // 藤堂の鉄砲組：霧の中、平塚の隊が寄せきった所で一斉に放つ（open の後の volleyTick）
    F.gunG = allyGroup(rt, { faction: 'tokugawa', fullStrength: true, name: '藤堂の鉄砲組', anchor: { x: TODO.x + 2, z: TODO.z - 10 }, facing: -Math.PI / 2, width: 10, aggro: 30, noRout: true, formation: 'line', order: 'hold' },
      dress([{ type: 'samurai', n: 1, o: { hat: 'kabuto_m' } }, { type: 'gun', n: 8 }], TODO_LK));
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: TODO.x + 4, z: TODO.z + 6 }, -Math.PI / 2, [{ kind: 'spear', n }]);

    // ---- 西軍：大谷方の平塚為広・戸田勝成（霧の向こう、藤古川の手前） ----
    F.hira = enemyGroup(rt, { faction: 'otani', name: '平塚為広の隊', anchor: { x: -44, z: 46 }, facing: Math.PI / 2, fleeDir: { x: -1, z: -0.2 }, aggro: 9, width: 16, noRout: true, dmgMult: 0.62 },
      dress([{ type: 'busho', n: 1, o: { name: '平塚為広', horse: true, invuln: true, hat: 'kabuto_w', haori: 0x4a3a2a } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: memN(24) }, { type: 'gun', n: 5 }], OTANI));
    soften(F.hira);
    F.toda = enemyGroup(rt, { faction: 'otani', name: '戸田勝成の隊', anchor: { x: -46, z: 80 }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0.1 }, aggro: 9, width: 14, noRout: true, dmgMult: 0.62 },
      dress([{ type: 'busho', n: 1, o: { name: '戸田勝成', horse: true, invuln: true, hat: 'kabuto_m', haori: 0x3a3a2a } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: memN(20) }, { type: 'bow', n: 4 }], OTANI));

    soften(F.toda);
    // 大谷方の平塚の隊の後ろに、同じ旗の控え
    KIT.backOf(rt, F.hira, { flag: 'otani', armor: OTANI.armor, kind: 'spear', w: 18, depth: 10, count: 130, seed: 153 });
    // 11/19 写真の悪い所③「押し合いの奥の野が薄い」：戸田の隊の後ろにも同じ旗の控え（本物の兵を軽く描く束・崩れれば一緒に崩れる）
    KIT.backOf(rt, F.toda, { flag: 'otani', armor: OTANI.armor, kind: 'mixed', w: 16, depth: 10, count: 110, seed: 157 });
    // ---- 陣と旗 ----
    // 本陣：大谷吉継（藤川台）と家康（桃配山）。陣幕の内に床几の大将と諸将、後ろに馬印と旗本
    // 見に行けば大将と旗本がいる（camp：大将・旗本・控え・使番）
    F.otaniH = camp(rt, { x: -104, z: 62, facing: Math.PI / 2, team: 1, faction: 'otani', mon: 'otani', armor: OTANI.armor, noUma: true,
      general: { name: '大谷吉継' }, guard: 15, reserve: 160, runTo: { x: -60, z: 60 }, ...(K1225OG ? { gapEast: 6, gapNorth: 6 } : {}) });
    // 病の大谷吉継は馬でなく四方輿（kaito 11/6）。陣の内に輿を下ろし、吉継はその床に座る
    { const og = F.otaniH && F.otaniH.general; if (og) { F.koshi = koshi(W, og.pos.x, og.pos.z, og.heading || 0); rt.scene.add(F.koshi); }
      // 11/10：敵の待つ組を攻めに出す共通の頭（ai.js）で、吉継が馬に乗って野へ出ていた。輿の陣から動かさない
      if (og && og.group) { og.group.noAI = true; og.group.stay = true; og.group.aggro = 0; F.otaniHome = { x: og.pos.x, z: og.pos.z };
        // 1/02 10:35 UTC クラウド 関ヶ原（足軽編）の持ち主 K0102OY（act bot 携帯 描かず 1013-1：寝返りの段 692秒、本人が輿の陣 (-104,59) へ入り、床几の吉継の横薙ぎ一太刀で命百→五十二、十二秒後に倒れた）：
        //   病で目の見えない吉継は輿の上から下知した（K494）。輿の吉継一人の刃を一割半に（組の倍でなく吉継の u.dmg だけ＝本陣へ足される兵・旗本の刃は同じ・討てる討てないも同じ）。?k0102oy=0 で前
        if (K0102OY && og.dmg > 0) og.dmg *= 0.15; } }
    const ieH = camp(rt, { x: 150, z: -6, facing: -Math.PI / 2, team: 0, faction: 'tokugawa', mon: 'tokugawa', armor: 0x24221f,
      general: { name: '徳川家康', hat: 'kabuto_m', haori: 0x2a2a3a }, guard: 15, reserve: 200, runTo: { x: 60, z: 20 } });
    // 11/21 17:00 クラウド 持ち主（K564・記憶4GB）：始めの五十秒に本物の兵が 241〜253（予算205）。百五十m 先の桃配山の旗本十五人は、記憶の少ない端末でだけ戻せる隊にする（近づけばまた本物）
    if (MEM_BUDGET.real && ieH && ieH.guard) KIT.markRecyclable(ieH.guard);
    F.ieGuard = ieH ? [ieH.guard, ieH.general && ieH.general.group].filter(Boolean) : [];
    if (K1225IE && ieH && ieH.general && ieH.general.group) { const ig = ieH.general.group; ig.noAI = true; ig.stay = true; ig.aggro = 0; }
    // 11/21 17:40 クラウド 持ち主（K564・記憶4GB の続き）：始めの二十〜四十秒の 247〜253 のうち、百十〜百六十m 先の藤川台の大谷の旗本十五人も同じく戻せる隊に（近づけば本物・自刃の後の崩れは数の残りで）
    if (MEM_BUDGET.real && F.otaniH && F.otaniH.guard) KIT.markRecyclable(F.otaniH.guard);
    for (const [x, z, k] of [[-96, 50, 'toyotomi'], [-112, 50, 'toyotomi'], [-122, -116, 'ishida'], [-116, -126, 'ishida'], [-86, -58, 'shimazu'], [-116, 4, 'ukita']]) rt.scene.add(nobori(W, x, z, k, 6));
    for (const [x, z, k] of [[140, -16, 'onri'], [160, -16, 'tokugawa'], [8, 44, 'todo'], [8, 58, 'todo'], [8, 72, 'kyogoku'], [8, 86, 'kyogoku']]) rt.scene.add(nobori(W, x, z, k, x > 100 ? 7 : 5));
    for (const [x, z] of [[-46, 126], [-34, 130], [-40, 144]]) rt.scene.add(nobori(W, x, z, 'kobayakawa', 6));
    // 松尾山の麓に一列：脇坂・朽木・小川・赤座（はじめは西軍の備として並ぶ。寝返りで脇坂の兵がここから出る）
    for (const [x, z] of [[-14, 124], [-4, 130], [6, 134]]) rt.scene.add(nobori(W, x, z, 'wakisaka', 5));
    // 霧の奥の西軍：藤古川の向こうに旗の列を三重に、その間に陣幕。霧が濃いほど奥の列が薄れて層に見える
    [[-58, 26, 'otani'], [-74, 31, 'otani'], [-90, 26, 'toyotomi']].forEach(([x0, z0, k], r) => {
      for (let z = z0; z <= 96; z += 10 + r * 2) rt.scene.add(nobori(W, x0 + Math.sin(z * 0.7) * 1.5, z, (z / 10 | 0) % 3 === 2 && r ? 'ukita' : k, 5 + r * 0.6));
    });
    // 12/19 11:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1139・425〜509秒 本人が大谷の陣幕（-82,36・十m×六m）の内 (-86,38) で百秒動けず、「戸田の横」〔失〕・戦も失敗）：
    //   斬り合う場の真ん中の幕が南に四m の口だけで、追って入った本人が出られなかった。口を南六m・北六m の二つにする（幕の数と絵は同じ・?k1219jm=0 で前）
    const JM = !/[?&]k1219jm=0\b/.test(location.search);
    for (const [x, z, k] of [[-82, 36, 'otani'], [-84, 88, 'toyotomi']]) rt.scene.add(jinmaku(W, x, z, 10, 6, JM ? 6 : 4, { mon: k, gapNorth: JM ? 6 : 0 }));
    // 笹尾山の斜面：石田の本陣の前に二重の柵と篝火
    const sb = makeSimpleBatch();
    for (const x0 of [-100, -108]) {
      for (let z = -146; z < -78; z += 6) {
        if ((z + 146) % 24 === 18) continue;   // 出入りの口
        const xa = x0 + Math.sin(z * 0.11) * 1.5, xb = x0 + Math.sin((z + 6) * 0.11) * 1.5;
        palisade(W, [xa, z, xb, z + 6], { h: 2.2, batch: sb });
      }
    }
    finalizeSimpleBatch(rt, sb);
    const fires = [[-97, -140], [-97, -122], [-97, -104], [-97, -86], [-111, -131], [-111, -95]];
    rt.scene.add(kagaribiBatch(W, fires));
    for (const [x, z] of fires) W.addFire(x, z, { torch: true, h: 1.3, lightRadius: 12, lightColor: 0xff8a3a, lightStrength: 1.2, lightDecay: 0 });
    if (K0102TM) F.taimatsu = torchColumn(rt, { path: TAIMATSU, n: 52, gap: 4.6 });
    if (K0102TM) rt.after(7, () => { if (rt._prologue && !rt._prologue.done && !rt.over) rt.say('使番', '南の山すその火は、西軍の後ろの手にござる。まだ陣へ入りきっておりませぬ', 4); }, true, true);
    rt.scene.add(tawara(W, 40, 60, 0.4, 5));
    // 遠景の村（関ヶ原の宿のはずれ）
    KIT.farVillage(rt, 40, -142, { rot: 0, n: 6, fields: 8, seed: 31, autumn: true });

    // ---- 大軍（軽い作り） ----
    const DA = (x, z, w, d, count, facing, armor, flag, seed, kind) => ({ m: KIT.farHost(rt, x, z, w, d, count, facing, armor, flag, seed, kind), x0: x, z0: z });
    const TK = 0x24221f, WS = 0x2c2a2a;
    // 11/19 布陣図：福島正則は家紋の沢瀉（前は無地の丸）、細川忠興は九曜（前は黒田の旗で代用）
    // 東軍：福島・井伊の赤備え・黒田・細川、藤堂の後ろ、家康の本隊（旗本の騎馬）、南宮山の押さえ
    [[-14, -8, 'mizuno', TK, 'gun'], [4, -40, 'ii', 0x8e1f16, 'cavalry'], [-30, -100, 'kuroda', TK, 'spear'], [0, -76, 'kuyo', TK, 'gun'], [66, 44, 'todo', TK, 'spear'], [50, 16, 'tokugawa', TK, 'gun'], [70, -30, 'tokugawa', TK, 'spear'], [132, 16, 'tokugawa', TK, 'spear'], [150, -30, 'tokugawa', TK, 'cavalry']]
      .forEach(([x, z, f, c, kind], i) => DA(x, z, 26, kind === 'gun' ? 6 : 14, kind === 'cavalry' ? 130 : 200, -Math.PI / 2, c, f, 101 + i, kind));
    // 西軍：笹尾山の石田の本陣、島津、小西の鉄砲、天満山の宇喜多、大谷の本隊
    // 11/19 布陣図：兵の数を史実の比に寄せる（前はどの隊も240で、一万七千の宇喜多と千五百の島津が同じ大きさ）。合わせて約1,240（前 1,200）
    F.west = [[-118, -110, 'ishida', 30, 'honjin', 280], [-88, -60, 'shimazu', 16, 'mixed', 120], [-96, -26, 'konishi', 26, 'gun', 200], [-112, 10, 'ukita', 46, 'spear', 440], [-80, 72, 'otani', 24, 'spear', 200]]
      .map(([x, z, f, w, kind, cnt], i) => DA(x, z, w, kind === 'gun' ? 6 : (kind === 'honjin' ? 24 : (kind === 'spear' && cnt > 300 ? 18 : 14)), cnt, Math.PI / 2, f === 'shimazu' ? SHIMAZU.armor : WS, f, 121 + i, kind));
    F.west[0].m.army.lord = '石田三成';   // 笹尾山へ寄れば旗本が迎え撃つ（b_nagashinojo.js の wake）
    // 南宮山の毛利（動かない）
    DA(152, 150, 36, 16, 260, -Math.PI * 0.75, WS, 'mori', 131, 'spear');
    // 11/19 布陣図：南宮山の東の麓（栗原）に長宗我部盛親。東軍の押さえ（浅野幸長・池田輝政）は西でなく南宮山へ向く（前は徳川の旗一塊で西向き）
    DA(186, 168, 22, 12, 120, -Math.PI * 0.75, WS, 'chosokabe', 132, 'spear');
    DA(94, 112, 22, 12, 110, Math.atan2(58, 38), TK, 'asano', 133, 'spear');
    DA(110, 124, 22, 12, 110, Math.atan2(42, 26), TK, 'tokugawa', 134, 'mixed');
    // 松尾山の小早川。寝返ると山を下って大谷の横へ駆ける（山の上の本隊・中腹の先手・麓の先駆け）
    F.koba = [DA(MATSUO.x, MATSUO.z, 30, 16, 300, -Math.PI * 0.93, KOBA.armor, 'kobayakawa', 141, 'mixed'), DA(-60, 118, 24, 12, 200, -Math.PI * 0.85, KOBA.armor, 'kobayakawa', 142, 'spear'), DA(-58, 96, 22, 12, 160, -Math.PI * 0.62, KOBA.armor, 'kobayakawa', 143, 'cavalry')];
    F.koba[1].m.visible = false; F.koba[2].m.visible = false;
    // ---- 大軍どうしの合戦（軽い作り・world.addClash）：北の野で福島・井伊と宇喜多、その奥で黒田と石田が組み合う ----
    // 南の端は、藤堂と平塚の本物の押し合いにつながる（link）
    const east = (flag, armor, count, x = {}) => ({ flag, armor, count, team: 0, faction: 'tokugawa', ...x });
    const west = (flag, armor, count, x = {}) => ({ flag, armor, count, team: 1, faction: flag, ...x });
    F.clash = [
      clash(rt, { x: -26, z: -22, facing: -Math.PI / 2, w: 88, gap0: 36, seed: 171, noRout: true, surge: { k: 'B', every: 50, count: 180, flank: 0.30 }, A: east('mizuno', TK, 760, { guns: true }), B: west('ukita', WS, 1000, { bows: true }),
        link: () => (F.step >= 1 && F.step < 3 && !gone(F.hira) && F.todo2.count ? { x: (F.todo2.center().x + F.hira.center().x) / 2, z: 30 } : null) }),
      clash(rt, { x: -72, z: -98, facing: -Math.PI / 2, w: 60, gap0: 30, seed: 172, noRout: true, surge: { k: 'B', every: 55, count: 150, flank: 0.30 }, A: east('kuroda', TK, 520, { guns: true }), B: west('ishida', WS, 680, { guns: true }) }),   // 正面いっぱい：北の端（-128）から南の藤堂の押し合い（22）まで切れ目なく
    ];

    rt.world.setTime('day');
    rt.setPhase('fog');
    rt.obj('main', '藤堂高虎の手に加わり、大谷吉継の隊に備えよ', 'main');
    rt.obj('stay', '霧が晴れるまで、藤堂の旗を離れるな', 'order');
    rt.say('藤堂高虎', `${nm(rt)}、霧の向こうは大谷勢じゃ。槍をそろえよ`, 4.5);
    rt.say('藤堂高虎', '霧では敵味方も見えぬ。旗から離れるな', 4.5);
    rt.say('藤堂の侍', '南の山が松尾山じゃ。小早川秀秋の一万五千が、まだどちらにもつかずに見下ろしておる', 5);
    // 11/21 クラウド 持ち主（K491「始めからもう戦が始まっている」）：開戦の前から北の野の大軍どうし（clash）が待ちの間も鉄砲・矢・打ち合いの音・鬨を鳴らしていた。
    //   開戦までは黙らせ、史実の順に：井伊直政・松平忠吉の少人数（赤備え）が本人の脇を抜けて霧へ駆け、宇喜多勢へ鉄砲を撃ち、元の陣へ戻る→福島が怒る→開戦
    for (const c of F.clash) hush(c, true);
    // 11/29 kaito2 毎時二（K491 の残り）：音は黙っても、霧の待ちの八秒目から藤堂の鉄砲組・藤堂の二陣と平塚・戸田の鉄砲と弓が六十m 越しに撃ち合い、
    //   抜け駆け（41秒）の前に敵が十人ほど倒れて「敵 84,000→83,010」と減っていた（描かずの通し）。八秒目に共通の頭（ai.js）が待ちの組を attack に起こし、
    //   平塚・戸田の兵が霧の中を六十m 駆けて藤堂の手と斬り合っていた。開戦まで本物の兵の組を持ち場に留め（stay）飛び道具を止め、開戦で戻す
    F.quiet = [];
    for (const g of rt.army.groups || []) { F.quiet.push([g, g.fire, g.stay]); g.fire = false; g.stay = true; }
    // 12/13 クラウド 関ヶ原の持ち主（重さ・_f19 描かず SEED=1 の 0〜648秒で残った一番の組み＝509秒 使番の騎馬一騎を一コマで 35ms＝支度の作り置きが出払った後の二騎目）：
    //   知らせの使番（denrei.js の news は家 'oda' で出る）を支度でもう二騎作り置く（prewarmRunner・岩石城・天王寺と同じ。数・出る時・姿は同じ）。?k1213sr=0 で前
    if (K1213SR) try { prewarmRunner(rt, 0, 'oda', 2); } catch (e) { /* 出る時に作る */ }
    rt.after(3, () => this.nuke(rt));
  },

  // 井伊・松平の抜け駆け（本物の兵の少人数。撃ったら陣へ戻って消える。戻ってから開戦）
  nuke(rt) {
    const F = rt.flags;
    if (F.step >= 1 || F.ending) return;
    const g = allyGroup(rt, { faction: 'ii', name: '井伊・松平の抜け駆け', anchor: { x: 44, z: 30 }, facing: Math.PI, width: 6, aggro: 0, noRout: true, speed: 4.6, ...(K1212SQ ? { queue: (gg) => { for (const u of gg.units) { u.invuln = true; u.noTarget = true; } } } : {}) },
      dress([{ type: 'busho', n: 1, o: { name: '井伊直政', invuln: true, horse: true, hat: 'kabuto', haori: 0 } }, { type: 'samurai', n: 1, o: { name: '松平忠吉', invuln: true, horse: true, hat: 'kabuto_m' } }, { type: 'cavalry', n: 3 }, { type: 'gun', n: 5 }], II));
    F.nuke = g;
    g.seekRange = 0; g.holdFire = true;
    if (K1219NK) { g.noRetinue = true; g.fire = false; g.arriveNoncombat = true; }   // arriveNoncombat：狙われない組（noTarget）も着いたと数える（前は着きを数えられず、撃つのも消えるのも待ちの秒数だのみ）
    for (const u of g.units) { u.invuln = true; u.noTarget = true; }
    g.order = 'path'; g.path = [[24, 30], [-2, 14], [-20, 2]]; g.pathIdx = 0; g.march = false;
    rt.say('藤堂の侍', '赤備えじゃ……井伊直政殿と松平忠吉殿が、わずかな手勢で霧の中へ駆けてゆく', 4);
    let shot = false;
    const fire = () => {
      if (shot || F.step >= 1 || F.ending) return;
      shot = true;
      const c = g.center ? g.center() : { x: -20, z: 2 };
      sfx('volley', 0.8);
      rt.army.play('volley', { x: c.x - 4, z: c.z }, 1.5);
      if (K1219NK) {
        // 鉄砲の三人は見出しと同じ時に本当に放つ（一番近い敵へ向いて 0.3秒ずつずらす。放てない時は共通の頭に任せる）
        g.fire = true; g.holdFire = false;
        let k = 0;
        for (const u of g.units) {
          if (!u.alive || u.type !== 'gun') continue;
          u.reload = null; u.cd = 0;
          rt.after(0.3 * k++, () => {
            if (F.ending || !u.alive || u.gone || !g.fire) return;
            const e = rt.army.nearestEnemy({ pos: u.pos, team: u.team }, 100, (o) => !o.fleeing && !o.isStruct && !o.noTarget && !o.isPlayer);
            if (!e) return;
            u.heading = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
            try { rt.army.fireGun(u, e); } catch (err) { /* 共通の頭が撃つ */ }
          });
        }
      }
      rt.banner('抜け駆け', '井伊直政・松平忠吉、宇喜多勢へ撃ちかける');
      rt.say('足軽', '北で鉄砲の音じゃ！　先陣の福島様より先に撃ったぞ！', 3);
      rt.after(5, () => { if (!F.ending) rt.say('藤堂の侍', '笹尾山でも撃ち返した。石田の先手、荻野鹿之助の一番鉄砲じゃ', 3.5); });   // 12/12 JPjoy：関原軍記大成
      // 撃ったら元の陣（北の井伊の陣）へ戻る。着いたら陣の大軍に紛れて消える
      rt.after(2.5, () => {
        if (F.ending) return;
        if (K1219NK) { g.fire = false; g.holdFire = true; for (const u of g.units) if (u.alive) { u.reload = null; u.target = null; u.atk = null; } }
        g.order = 'move'; g.dest = { x: 6, z: -34 }; g.path = null; g.speed = 4.6;
        g.onArrive = (gg) => goneHidden(rt, [...gg.units]);
        if (K1219NK) rt.after(40, () => goneHidden(rt, [...g.units]));
        rt.after(3, () => { if (F.step < 1 && !F.ending) rt.say('伝令', '福島正則殿、先陣を抜かれたと怒り、宇喜多勢へまっしぐらにかかられました！', 3.5); });
        rt.after(8, () => this.open(rt));
      });
    };
    g.onArrive = fire;
    rt.after(26, fire);   // 道で詰まっても撃つ
    rt.after(45, () => this.open(rt));
  },

  // 開戦：北で井伊・松平の抜け駆け。藤堂の手も押し出す
  open(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    F.step = 1; F.stepT = rt.t; F.k1 = rt.stats.kills;
    rt.setPhase('fight');
    sfx('volley', 0.8);
    rt.army.play('gun', { x: -10, z: -30 }, 1.5);
    for (const c of F.clash) hush(c, false);
    for (const [g, f, st] of F.quiet || []) { g.fire = f; g.stay = st; }
    F.quiet = null;
    rt.banner('開戦', '福島正則、宇喜多勢へかかる');
    rt.say('足軽', '福島勢が押し出した！　始まったぞ！', 3);
    rt.after(6, () => {
      sfx('taiko', 1);
      rt.say('藤堂高虎', '我らも出る。前へ！　槍を揃えて、霧の中を押せ！', 3.5);
      // 北の野の大軍どうしも寄せ合って組み合う。井伊の赤備えの騎馬は宇喜多の北の端へ
      for (const c of F.clash) c.go();
      // 12/12 kaito E2・E3：北の野の縁で、福島正則（槍を振り回す）と宇喜多の先手・明石全登が本物の兵で組み合う（各十人ほど。大軍は軽い作りのまま）
      if (K1212E && !F.fuku) {
        const fk = allyGroup(rt, { faction: 'tokugawa', name: '福島正則の手', anchor: { x: -6, z: -10 }, facing: -Math.PI / 2, width: 10, aggro: 30, noRout: true, speed: 2.6 , ...(K1212FK ? { queue: 'rest' } : {}) },
          dress([{ type: 'busho', n: 1, o: { name: '福島正則', invuln: true, hat: 'kabuto_m', haori: 0x2a2a2a } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 6 }], { flag: 'fukushima' }));
        const mkAk = () => enemyGroup(rt, { faction: 'ukita', name: '明石全登の手', anchor: { x: -24, z: -12 }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, aggro: 30, width: 10, noRout: true, dmgMult: 0.62, speed: 2.4 , ...(K1212FK ? { queue: 'rest' } : {}) },
          dress([{ type: 'busho', n: 1, o: { name: '明石全登', invuln: true, hat: 'kabuto_m', haori: 0x3a2a2a } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 6 }], UKITA));
        const arm = (g) => { g.order = 'attack'; g.seekRange = 30; };
        arm(fk); F.fuku = fk;
        const ak = mkAk(); arm(ak); F.akashi = ak;
        if (K1225AN && K1225AH) ak.noAI = true;
        if (K1225AN && K1225AH) {
          const woundHome = () => {
            if (rt.over || !ak.count || ak.routed) return;
            const u = ak.units.find((x) => x.alive && x.type === 'busho' && x.woundOut);
            if (u && u._akWO !== u.woundOut && u.woundOut.to && !u.woundOut.stay) {
              const dx = AK_HOME.x - u.pos.x, dz = AK_HOME.z - u.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(30, d);
              u.woundOut.to = { x: u.pos.x + dx / d * k, z: u.pos.z + dz / d * k }; u._akWO = u.woundOut;
            }
            rt.after(1, woundHome);
          };
          rt.after(1, woundHome);
        }
        // 12/12 23時 クラウド 関ヶ原の持ち主（k302_stuck の写し：福島正則の手 六人が持ち場 (-6,-10) に 460〜674秒 立ち続け、二十〜三十m 先の木下頼継の隊・
        //   島津豊久の殿へ寄らない）：本人から六十m 外の兵は遠景扱い（farSim）で、攻めの隊でも的（g.focus）が無いと持ち場の並びに立つだけ。
        //   四秒ごとに、誰も斬り合っていない時は四十m 内の一番近い敵を的にして、遠景でも持ち場ごと寄せる（数・強さは同じ・?k1212fo=0 で前）
        if (K1212FO) {
          const seek = (g) => {
            if (!g.count || g.routed || rt.over) return;
            // 12/24 01:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 0122「行き先があるのに20秒動かない兵：敵の明石全登」・足跡 0127：明石の手は 618秒に将一人だけになり、
            //   大谷の陣の前 (-92,70) で馬上のまま 766秒の崩れまで百五十秒立ち尽くした＝討てない将が一騎だけ野に立つ）：手の者が皆討たれたら、明石は西の宇喜多の陣へ退く（史実でも落ち延びた）。?k1224akf=0 で前
            //   （手は少しずつ組まれ、開戦の段では足し手も来るので、押し返しの段から・一度でも手の者が居た後、十二秒続けて将一人の時だけ）
            if (K1224AKF && g === F.akashi && g.units.some((u) => u.alive && u.type !== 'busho')) F._akSeen = rt.t;
            else if (K1224AKF && g === F.akashi && F._akSeen && rt.t - F._akSeen > 12 && (F.step || 0) >= (K1225AL ? 1 : 2)) {
              // 12/25 05:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 0530・550秒〔失〕「持ち場の務めを果たせず」・足跡三秒ごと：開戦の段 417〜550秒、
              //   手の者の尽きた討てない明石全登が一騎で本人に十二m 内から打ちかかり続け（受けた傷 武将 193）、本人は (-78,36) で避けるだけで藤堂の旗へ戻れなかった）：
              //   開戦の段（step 1）でも、手の者が居た後に十二秒続けて将一人なら退く（?k1225al=0 で前＝押し返しの段からだけ）
              //   大谷の陣の前から真西は山で塞がり、その場で百秒うろついた（足跡 0141）→ 開戦の野から抜けられた天満山の南西 (-250,-50) の向きへ退く
              const c = g.center(), dx = -250 - c.x, dz = -50 - c.z, dl = Math.hypot(dx, dz) || 1;
              g.focus = null; g.fleeDir = { x: dx / dl, z: dz / dl }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g);
              return;
            }
            // 12/24 20:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 2037 三本とも「福島正則の手 n=1 attack 着いて待つ」(-22,14)・(-35,-62)・(1,53) で二十〜四十秒）：
            //   手の者が皆討たれ、討てない福島正則が一騎だけ野に立ち尽くした→ 十二秒続けて将一人なら、東の後ろ（福島の本隊の側）へ退いて野から外す（味方なので崩れにはしない・?k1224fq=0 で前）
            //   12/24 23:50 UTC クラウド 関ヶ原の持ち主（act bot 2057 の一本 296秒 (-23,12)：手の者が一度も揃わぬまま将一人で立つ筋は _fkSeen が付かず退かなかった）
            //   → 押し返しの段から、将一人が三十秒続いたら同じく退く（?k1224fl=0 で前）
            const fkLone = K1224FQ && g === F.fuku && !g.units.some((u) => u.alive && u.type !== 'busho');
            if (K1224FL && g === F.fuku) F._fkLone = fkLone ? (F._fkLone || rt.t) : 0;
            //   12/25 13:25 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 1312-2：福島正則の手 n=1 attack「着いて待つ」(-22,-3) が 151〜391秒、開戦の段のまま二百四十秒立ち尽くした＝
            //   手の者は queue で本人の遠くでは並ばず、一度も揃わないまま開戦の段が続いた）→ 開戦の段（step 1）でも将一人が六十秒続いたら同じく退く（?k1225fs=0 で前・外すのは画面の外だけ＝despawn の決まりのまま）
            const fkLong = K1224FL && fkLone && !F._fkSeen && F._fkLone && ((rt.t - F._fkLone > 30 && (F.step || 0) >= 2) || (K1225FS && rt.t - F._fkLone > 60 && (F.step || 0) >= 1));
            if (K1224FQ && g === F.fuku && !fkLone) F._fkSeen = rt.t;
            else if (K1224FQ && g === F.fuku && ((F._fkSeen && rt.t - F._fkSeen > 12) || fkLong) && !g._fq) {
              const c = g.center();
              g._fq = true; g.focus = null; g.order = 'move'; g.dest = { x: c.x + 60, z: c.z }; g.speed = 2.4;
              g.onArrive = (gg) => goneHidden(rt, [...gg.units]);
              rt.after(30, () => goneHidden(rt, [...g.units]));
              return;
            }
            if (g._fq) return;
            // 12/24 04:10 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 0351・195秒「行き先があるのに20秒動かない兵：敵の明石全登」attack・行き先(-196,85)・隊速0 at(-95,62)）：
            //   一度つかんだ的が百m 先の西の山の裏へ去っても的のまま追い、山に塞がれて立ち尽くした→ 的が四十五m より遠い時は捨てて、近い敵を選び直す（数と刃は同じ・?k1224fd=0 で前）
            if (K1224FD && g.focus && g.focus.pos) { const c0 = g.center(); if (Math.hypot(g.focus.pos.x - c0.x, g.focus.pos.z - c0.z) > 45 || (K1225AH && g === F.akashi && !g.focus.isPlayer && Math.hypot(g.focus.pos.x - AK_HOME.x, g.focus.pos.z - AK_HOME.z) > 55)) g.focus = null; }
            // 12/24 20:15 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 1951-3・212秒「行き先があるのに20秒動かない兵：敵の明石全登」attack・的＝藤堂の二陣 45m・行き先(-131,57)・速0.25 at(-95,61)）：
            //   的が四十五m の際で捨てられず、大谷の陣の跡の柵に塞がれて立ち尽くした→ 斬り合っていないのに四秒ごとの見回り二度（八秒）で一m も動かない時は、その的の隊を外して近い敵を選び直す（数と刃は同じ・?k1224as=0 で前）
            let skip = null;
            if (K1224AS) {
              const c1 = g.center(), m = g._asP, idle = !g.units.some((u) => u.alive && (u.target || u.atk));
              g._asN = idle && g.focus && m && c1 && Math.hypot(c1.x - m.x, c1.z - m.z) < 1 ? (g._asN || 0) + 1 : 0;
              g._asP = c1 ? { x: c1.x, z: c1.z } : null;
              if (g._asN >= 2) { skip = g.focus.group || null; g.focus = null; g._asN = 0; }
            }
            if (g.order === 'attack' && !(g.focus && g.focus.alive && !g.focus.fleeing) && !g.units.some((u) => u.alive && (u.target || u.atk))) {
              // 12/19 19:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1845・713秒「すぐそばの敵が6秒以上なにもしない」明石全登 attack 的外・持ち場から110m）：
              //   本人は的の候補から外していたので、明石の手が本人のそばまで寄っても誰も打ち込まなかった。本人が十二m 内なら本人を的に（数・強さは同じ・?k1219ak=0 で前）
              const c = g.center(), P = rt.player?.u, akTie = K1225AH && g === F.akashi;
              // 12/25 20:05 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1952-1・477秒 開戦の段で倒れた・最後の傷は明石全登の手の侍 139・本人は (-78,34)＝持ち場から七十一m）：
              //   本人を的にする時だけ持ち場の縛り（五十五m）が外れ、退く本人を大谷の陣の前まで追って斬り続けた。本人も持ち場から五十五m 内の時だけ的にする（?k1225ap=0 で前）
              const e = K1219AK && P && P.alive && P.team !== g.team && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) <= 12 && !(K1225AP && akTie && Math.hypot(P.pos.x - AK_HOME.x, P.pos.z - AK_HOME.z) > 55) ? P
                : rt.army.nearestEnemy({ pos: c, team: g.team }, 40, (o) => !o.fleeing && !o.isStruct && !o.noTarget && !o.isPlayer && !(skip && o.group === skip) && !(akTie && Math.hypot(o.pos.x - AK_HOME.x, o.pos.z - AK_HOME.z) > 55));
              if (e) g.focus = e;
              // 12/25 04:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 0348-2・192秒「行き先があるのに20秒動かない兵：敵の明石全登」attack・行き先(-128,61)・詰1 at(-95,62)＝
              //   0351・1951-3 と同じ所で四度目）：根＝明石の手は近い敵を次々に的にして北の野の持ち場 (-24,-12) から百m 西の大谷の陣の柵まで流れ、柵の前で詰まっていた。
              //   明石の的は持ち場から五十五m 内の敵だけにし、的が無く持ち場から五十五m より離れていたら持ち場へ戻る（宇喜多の先手は北の野で福島と組み合った・数と刃は同じ）。?k1225ah=0 で前
              else if (akTie && Math.hypot(c.x - AK_HOME.x, c.z - AK_HOME.z) > 55) { g.focus = null; g.anchor = { x: AK_HOME.x, z: AK_HOME.z }; }
            }
            rt.after(4, () => seek(g));
          };
          rt.after(4, () => seek(fk)); rt.after(5, () => seek(ak));
        }
      }
      F.clash[0].cavalry('A', { from: -1, flag: 'ii', armor: II.armor, count: 80, delay: 22 });
      rt.obj('main', '霧の中、平塚・戸田の隊を押しとどめよ', 'main');
      const go = (g, x, z) => { g.order = 'move'; g.dest = { x, z }; g.speed = 2.0; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; gg.aggro = 10; }; };
      go(F.todo, FRONT.x, FRONT.z); go(F.kyo, FRONT.x - 2, FRONT.z + 28); go(F.todo2, FRONT.x + 6, FRONT.z - 16); go(F.tera, FRONT.x + 4, FRONT.z + 44);
      // 11/21 クラウド 持ち主（K457「後ろで待つだけの塊を無くす」）：act bot で京極・寺沢の手が持ち場に着いた後、二十五m 内の敵を前に二十秒立つ（三本で 2・2・12回）。
      //   着いたら二十四m 内の敵へは自分から寄って斬り合う（数は同じ）
      for (const g of [F.kyo, F.tera]) { const oa = g.onArrive; g.onArrive = (gg) => { oa(gg); gg.aggro = 24; }; }
      // 11/28 20:00 UTC クラウド sekigahara 持ち主（act bot --mobile 1950-3・73秒「京極高知が move のまま行き先 (-18,83) へ20秒動かない・隊速0」★）：
      //   十二秒で二m も進まない手は、行軍をやめて持ち場へ寄せ（attack・持ち場の三十m 内の敵と斬り合う）で向かわせる（数は同じ）
      // 11/28 22:30 UTC クラウド 持ち主：十二秒の一度だけの見張りでは、初めに二m 余り動いた後で止まる回（73秒・京極高知）を拾えなかった。
      //   行軍の間は八秒ごとに見て、八秒で二m も進まなければ寄せに替える（六十秒まで）
      for (const g of [F.kyo, F.tera]) {
        let c0 = g.center(), k = 0;
        const watch = () => {
          if (!g.count || g.order !== 'move' || !g.dest) return;
          const c = g.center();
          if (Math.hypot(c.x - c0.x, c.z - c0.z) < 2) { const d = g.dest, oa = g.onArrive; g.order = 'attack'; g.anchor = { x: d.x, z: d.z }; g.seekRange = 30; g.dest = null; g.onArrive = null; rt.after(20, () => { if (g.count && g.order === 'attack' && oa) oa(g); }); return; }
          c0 = c; if (++k < 8) rt.after(8, watch);
        };
        rt.after(8, watch);
      }
      go(F.gunG, FRONT.x + 4, FRONT.z - 6);
      F.vol = { guns: () => [F.gunG], foe: () => F.hira, r: 26, max: 70, clash: F.clash[0], side: 'A', hit: 35, who: '藤堂高虎',
        wait: '鉄砲組、まだ撃つな。霧の中から槍が見えるまで引きつけよ', line: '見えた！　鉄砲組、放てぇっ！', sub: '平塚の隊の前が崩れる',
        then: (rt) => {
          rt.say('藤堂高虎', '平塚の前が乱れた！　今じゃ、槍を入れよ！', 3);
          // 11/21 04:00 クラウド 持ち主（K492「敵がいても攻めてこない」・K467「一気に大勢で来る」）：平塚・戸田の隊は霧の中で持ち場に立ち、
          //   近づいた者にだけ槍を入れた（描かずの数え 本人の四十m 内の敵 33秒 10〜21人）。鉄砲を浴びた平塚は退かずに押し返してきた（藤堂・京極を
          //   何度も押し戻したと伝わる）。八秒後に二つの隊が藤堂の列へ走り込み、目の前の者と斬り合う（mass_charge.js と同じ形。兵は足さない）
          rt.after(8, () => {
            if (F.step !== 1) return;
            let n = 0;
            for (const [g, dz] of [[F.hira, -6], [F.toda, 22]]) {
              if (gone(g) || g.routed) continue;
              g.order = 'hold'; g.dest = null; g.onArrive = null; g.focus = null;
              g.anchor = { x: FRONT.x - 4, z: FRONT.z + dz }; g.aggro = 8; g.seekRange = 12; g.allOutRun = true; g.morale = Math.max(g.morale || 0, 90);
              n++;
            }
            if (n) { try { enemyRush(0.8); } catch (e) { console.error(e); } rt.say('足軽', '大谷の槍が来るぞ！　踏みとどまれ！', 2.5); }
          });
        } };
      for (const [g, x, z] of [[F.hira, -26, 50], [F.toda, -28, 80]]) {
        g.order = 'move'; g.dest = { x, z }; g.speed = 2.4;
        // 大谷勢は備を崩さず押し合う（近づいた者にだけ槍を入れる）
        g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; gg.aggro = 11; gg.formation = 'yari'; };
      }
      rt.marker('hira', pinOf(F.hira, rt), () => `平塚為広の隊・${moraleWord(F.hira.morale)}`, { red: true, group: F.hira });
    });
    rt.after(26, () => { if (F.step === 1) rt.say('足軽', '霧の中から大谷の旗が！　近いぞ！', 2.5); });
    // 11/18 16:40 クラウド 持ち主：act bot の討ち取りが毎回 6/3/8 で「退屈」。霧の押し合いの段（fight）も 0〜6＝平塚・戸田の備は槍を揃えて旗の下に留まり、
    //   本人のそばで斬り合う相手がいなかった（一本目は組を出しても周りの藤堂の兵とぶつかり、fight の討ち取り1）。霧の中で備から抜けて本人へ突きかかる平塚・戸田の槍の者を二度だけ出す（平塚為広は藤堂・京極と幾度も槍を合わせたと伝わる）。
    //   列で二人ずつ着く・傷の重さは寝返りの段と同じ。霧が晴れて押し返しの段に入ったら、残りは西の大谷の陣へ退いて消える
    const fogRush = (name, off, n, line) => { if (F.step !== 1 || F.dpA || F.ending) return; const g = rushAt(rt, name, off, OTANI, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n }]); if (g) { g._fog = true; if (line) rt.say('足軽', line, 3); } };
    rt.after(34, () => fogRush('霧から抜けた平塚の槍の者', { x: -18, z: 4 }, 5, '霧の中から平塚の槍が抜けてくる！　構えよ！'));
    rt.after(76, () => fogRush('突きかかる戸田の手の者', { x: -18, z: -6 }, 5, '戸田の手の者が、こっちへ突きかかってくる！'));
    // 勝ち筋：南の松尾山（小早川）が動けば、大谷勢の横腹が空く
    rt.after(44, () => { if (F.step === 1) rt.say('藤堂高虎', '崩れずに持ちこたえよ。南の松尾山が動けば、大谷の横腹が空く', 4); });
  },

  // 大谷の本陣から出る次の隊（木下頼継・大谷吉勝）
  //   二つの隊は一度にまとめて出る（ぽつぽつ出さず、一つの大きな波に）。後ろに大谷の控えが続く
  reinforce(rt) {
    const F = rt.flags;
    F.extra = F.extra || [];
    // 12/12 クラウド 関ヶ原の持ち主（重さ）：二つの隊（馬の将二人・三十人）を一コマで組み 85ms→吉勝の隊は五分の一秒後に（一つの波のまま）。?k1212sq=0 で前
    if (K1212SQ) { this.reinforceOne(rt, '木下頼継', 60); rt.after(0.2, () => { if (!F.ending) this.reinforceOne(rt, '大谷吉勝', 72); }); }
    else for (const [name, z] of [['木下頼継', 60], ['大谷吉勝', 72]]) this.reinforceOne(rt, name, z);
    KIT.backOf(rt, F.extra[0], { flag: 'otani', armor: OTANI.armor, kind: 'spear', w: 18, depth: 10, count: 110, seed: 156 });
    sfx('taiko', 0.8);
    rt.say('足軽', '大谷の陣から新手じゃ！　木下と大谷吉勝の旗が一度に来るぞ！', 3);
  },
  reinforceOne(rt, name, z) {
    const F = rt.flags;
    const g = enemyGroup(rt, { faction: 'otani', name: `${name}の隊`, anchor: { x: -74, z }, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, aggro: 12, width: 14, noRout: true, dmgMult: 0.62, speed: 2.6, ...(K1212SQ ? { queue: 'rest', onFull: soften } : {}) },
      dress(fitRoom(rt, [{ type: 'busho', n: 1, o: { name, horse: true, invuln: true, hat: 'kabuto_m', haori: 0x3a2a22 } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: MEM_BUDGET.real ? Math.max(4, Math.round(12 * capK(rt))) : 12 }, { type: 'gun', n: 3 }]), OTANI));
    // 11/22 14:50 クラウド 持ち主（K564）：mem=4 の数えで60秒に 221（予算205）。木下・大谷吉勝の新手は前線の六つの手と同じく、記憶の少ない端末でだけ足軽を予算の割合に（将・侍・鉄砲は同じ。8GB と PC は今まで通り）
    g.order = 'move'; g.dest = { x: -30, z: z - 8 };
    g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x: -30, z: z - 8 }; gg.aggro = 11; gg.formation = 'yari'; };
    soften(g);
    F.extra.push(g);
  },

  // 小早川の寝返り： 松尾山を下って大谷の横へ
  turn(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    F.step = 2; F.stepT = rt.t; F.k2 = rt.stats.kills;
    rt.setPhase('turn');
    // 押し返しの段で西へ退いて立て直した大谷方は、元の押し合いの場へ戻って小早川の動きを待つ（遠くで固まって、遊び手が一人で斬り込む形にしない）
    for (const g of [F.hira, F.toda, ...(F.extra || [])]) {
      if (gone(g) || !g.front) continue;
      // 11/19 01:03 クラウド 持ち主：四つの隊が一度に前へ戻ると、act bot が寝返りの段の始め（530秒）に本人の五歩内に敵十一人・味方0で倒れた。
      //   二陣の木下頼継・大谷吉勝の隊は大谷の陣の柵の前に残る（寝返った小早川へ向き直ったと伝わる。数は同じ・本人が行けば斬り結ぶ）
      if ((F.extra || []).includes(g)) { g.noAI = false; g.order = 'hold'; g.anchor = g.center(); g.aggro = 10; g.formation = 'yari'; g.onArrive = null; continue; }
      const to = g.front;
      g.order = 'move'; g.dest = { ...to }; g.speed = 2.4; g.noAI = false;
      g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...to }; gg.aggro = 11; gg.formation = 'yari'; gg.facing = Math.PI / 2; };
    }
    // 段A で外した平塚の隊のピンを、前へ戻った所で立て直す
    // K1226HM（17:20）：平塚の組が討てない将だけの時は、寝返りの段の行き先の印を、討てる者の残る戸田・二陣の組へ立てる（印の無い段を作らない）
    if (K1226HM) {
      let tg = [F.hira, F.toda, ...(F.extra || [])].find((g) => !gone(g) && !g._ivBack && killable(g) >= 3);
      // K1226OH（18:20）：大谷方に討てる者三人の組が無い回（1714 の 2/3）は、藤川台の大谷吉継の旗本へ印を立てる（陣の口十八歩の内なら斬り結ぶ・湧かせない）
      if (!tg && K1226OH) { const gd = F.otaniH && F.otaniH.guard; if (gd && gd.count && !gd.routed && killable(gd) >= 3) { tg = gd; } }
      if (tg && !(rt.markers || []).some((m) => m.id === 'hira')) rt.marker('hira', pinOf(tg, rt), () => `${tg.name}・${moraleWord(tg.morale)}`, { red: true, group: tg });
    } else if (!gone(F.hira) && !(rt.markers || []).some((m) => m.id === 'hira')) rt.marker('hira', pinOf(F.hira, rt), () => `平塚為広の隊・${moraleWord(F.hira.morale)}`, { red: true, group: F.hira });
    // 寝返りは字幕だけで決めない（kaito 11/9）：鉄砲の音 → 山の旗が下り始める → どちらへ来るか分からない → 大谷の陣へ → 寝返りと分かる、を一分ほどかけて見せる
    // 問鉄砲は断定しない（家康の陣の方から鉄砲の音がして、周りが「催促か」と言うだけ）
    sfx('volley', 0.45);
    rt.army.play('gun', { x: 60, z: 70 }, 1.2);
    rt.say('足軽', '東で鉄砲の音……家康様の陣の方から、松尾山へ撃ちかけたか？', 4);
    rt.after(5, () => rt.say('藤堂の侍', '催促の鉄砲か……？　それとも、ただの空鉄砲か', 4));
    rt.after(15, () => {
      // 山の上の本隊がゆっくり動き出す（まだ駆けない）
      F.koba[0].m.advance(14, 22);
      sfx('horagai', 0.7);
      rt.banner('松尾山の動き', '小早川の旗が、山を下り始める');
      rt.say('足軽', '松尾山の旗が動いた……！　こっちへ下りてくるのか！？', 4);
      rt.say('藤堂高虎', '槍を南へも向けよ！　小早川がどちらへ付くか、まだ分からぬ', 4);
    });
    // 12/15 JPjoy：関原軍記大成（大久保猪之助が平岡石見の草摺を摑む・山上郷右衛門が長政に問う。docs/books/sekigahara_ireta.md）
    rt.after(22, () => { if (F.step === 2 && !F.flipT && !F.ending) rt.say('伝令', '黒田の大久保猪之助、松尾山の陣で平岡石見の草摺を摑み「約定はいかに」と脇差に手を掛けたとか！', 4); });
    rt.after(28, () => { if (F.step === 2 && !F.flipT && !F.ending) rt.say('藤堂の侍', '内府様の使番が黒田殿へ「金吾の裏切り、相違ないか」と叫んだ。黒田殿は「違えば金吾を討つまで」と返したそうな', 4.5); });
    rt.after(34, () => {
      F.koba[1].m.visible = true; F.koba[1].m.advance(16, 18);
      rt.say('藤堂の侍', '中腹まで下りてきた。……一万五千じゃ。こちらへ来れば、藤堂の手は持たぬ', 4);
    });
    rt.after(41, () => rt.say('足軽', 'どっちへ向かう……？　旗の先が、まだ見えぬ', 3.5));
    rt.after(48, () => {
      F.koba[2].m.visible = true; F.koba[2].m.advance(12, 10);
      rt.say('伝令', '小早川勢、大谷の陣へ向かっております！', 3.5);
    });
    // 11/20 P3（K406）：寝返り（62秒）の九秒前から、松尾山の遠い太鼓が鳴り出して間を詰め、法螺貝（62秒）へつなぐ。山の旗は大軍の見える間だけ
    rt.after(53, () => { if (F.step === 2) encircleWarn(rt, { from: [{ x: MATSUO.x - 16, z: MATSUO.z - 14 }, { x: MATSUO.x + 6, z: MATSUO.z - 18 }], flag: 'kobayakawa', lead: 9, with: () => !!F.koba?.[0]?.m?.visible }); });
    rt.after(62, () => {
      F.flipT = rt.t;
      sfx('horagai', 1);
      rt.army.play('eshout', { x: MATSUO.x, z: MATSUO.z - 20 }, 2.5);
      rt.banner('小早川秀秋、寝返る', '松尾山を下り、大谷勢の横腹へ');
      for (const c of F.clash) c.shake('B', 15);
      // ここで初めて、山の旗が一斉に駆け下る
      F.koba[0].m.advance(26, 12, { charge: true });
      rt.after(2, () => F.koba[1].m.advance(18, 9, { charge: true }));
      rt.after(4, () => F.koba[2].m.advance(16, 7, { charge: true }));
      rt.say('足軽', '大谷の陣へ突っ込んだ……！　小早川が、西軍を裏切ったぞ！', 4);
      rt.say('藤堂高虎', '今じゃ！　大谷勢は横を突かれる。押せ、押し崩せ！', 3.5);
      // 大谷勢は向き直って、小早川の先手を一度押し返す（大谷吉継の備はよく戦ったと伝わる）
      rt.after(8, () => { if (F.step === 2) rt.say('伝令', '天満山の宇喜多秀家殿、「金吾め、許さぬ」と怒り、小早川へ向き直っておられるとか！', 4); });   // 12/05 20:40 UTC クラウド 持ち主（K494 名場面：寝返りに秀家が激怒・通説）
      rt.after(14, () => { if (F.kobaG && F.kobaG.count) { F.kobaG.morale = Math.max(20, F.kobaG.morale - 25); rt.say('足軽', '大谷勢が向き直って、小早川の先手を押し返したぞ……！', 3.5); rt.say('藤堂高虎', '大谷刑部、さすがじゃ。……だが横を突かれては持たぬ。押せ！', 3.5); } });
      rt.obj('main', K1212E ? '小早川とともに、大谷吉継の隊を攻めよ' : '小早川の寝返りに合わせ、大谷吉継の隊を破れ', 'main');
      rt.after(18, () => { if (F.step === 2 && rushAt(rt, '逃げ場を失った大谷の兵', { x: -20, z: 6 }, OTANI, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }])) rt.say('足軽', '小早川に横を突かれた大谷の兵が、こっちへなだれ込んでくる！', 3.5); });
      rt.after(52, () => { if (F.step === 2) rushAt(rt, '囲みを破ろうとする大谷の兵', { x: -18, z: -8 }, OTANI, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }]); });
      // 12/05 17:00 UTC クラウド 関ヶ原の持ち主：act bot --mobile（1645・741秒 達成）で寝返りの段（418〜578秒）の本人の討ち取りが三人だけ＝
      //   五十二秒の組を討つと、崩れまでの百秒ほど本人の前に敵が来なかった。脇坂の離反（九十秒）で南から追われた大谷の兵が本人の組へ逃げ込む。
      //   前の組が四人以上残る間は五秒ずつ待つ（六歩内に敵が二十人を超えないように・11/19 の島津の二の組と同じ）
      const rush3 = () => { if (F.step !== 2) return; if ((F.rush || []).some((g) => g.name === '囲みを破ろうとする大谷の兵' && g.count >= 4 && !g.routed)) { rt.after(5, rush3); return; }
        if (rushAt(rt, '脇坂に追われた大谷の兵', { x: -14, z: 12 }, OTANI, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }])) rt.say('足軽', '脇坂に追われた大谷の兵が、こっちへ逃げ込んでくる！', 3); };
      rt.after(96, rush3);
      const k = allyGroup(rt, { faction: 'tokugawa', name: '小早川秀秋の兵', anchor: { x: -30, z: 112 }, facing: 0, width: 16, aggro: 12, noRout: true, speed: 3.2, ...(K1212SQ ? { queue: 'rest' } : {}) },
        dress([{ type: 'samurai', n: 1, o: { name: '平岡頼勝', horse: true, hat: 'kabuto_m', haori: 0x4a2a1c } }, ...(K0102OD ? [{ type: 'samurai', n: 1, o: OKUDAIRA }] : []), { type: 'samurai', n: K0102OD ? 2 : 3 }, { type: 'ashigaru', n: 20 }, { type: 'gun', n: 4 }], KOBA));
      k.order = 'move'; k.dest = { x: -40, z: 86 }; Object.assign(k, SAKITE);
      k.onArrive = (gg) => { gg.order = 'attack'; gg.seekRange = 60; if (K0102KB) gg.arriveCount = gg.arriveRadius = undefined; };
      F.kobaG = k;
      if (K0102OD) {
        const mk = k.units.find((u) => u.name === '奥平貞治');
        const look = () => { if (F.ending || F.step > 3) return; if (!mk.alive) { rt.say('伝令', '目付の奥平貞治殿、小早川の先手を支えて討ち死に！', 3.5); return; } rt.after(2, look); };
        if (mk) { F.okudaira = mk; rt.after(2, look); }
      }
      KIT.backOf(rt, k, { flag: 'kobayakawa', armor: KOBA.armor, kind: 'spear', w: 18, depth: 12, count: 130, seed: 151 });
      // 大谷勢の将は、ここから討たれうる（平塚・戸田はこの日討ち死にした）
      // 名乗りは一人ずつ間をあけて（寝返りの大見出しと重ならないように）
      [F.hira, F.toda, ...(F.extra || [])].forEach((g, k) => {
        for (const u of g.units) if (u.type === 'busho') { u.invuln = false; if (K1227TD) { u.heroReach = K1227TG ? 260 : 90; u.heroWaitS = 120; } u.announced = true; rt.after(8 + k * 9, () => { if (u.alive) u.announced = false; }); }
        if (g.count) g.morale -= 18;
      });
    });
    // 麓の四家は一斉でなく、十秒ほどおきに一家ずつ離反する（kaito 11/9：連鎖で見せる）
    rt.after(90, () => {
      F.w4n = 1;
      rt.banner('脇坂安治、東軍へ', '松尾山の麓の脇坂の手も、大谷勢へ向き直る');
      // 四家の兵も実際に駆け込んでくる（大谷勢が小勢に崩されたように見えないように、数で押し包む）
      const w4 = allyGroup(rt, { faction: 'tokugawa', name: '脇坂・朽木の兵', anchor: { x: -8, z: 128 }, facing: -Math.PI * 0.8, width: 16, aggro: 12, noRout: true, speed: 3.4, ...(K1212SQ ? { queue: 'rest' } : {}) },
        dress([{ type: 'samurai', n: 1, o: { name: '脇坂安治', horse: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 22 }], { flag: 'wakisaka' }));
      w4.order = 'move'; w4.dest = { x: -34, z: 70 }; Object.assign(w4, SAKITE);
      w4.onArrive = (gg) => { gg.order = 'attack'; gg.seekRange = 60; if (K0102KB) gg.arriveCount = gg.arriveRadius = undefined; };
      F.w4 = w4;
      // 11/19：麓の四家は合わせて四千余り。二十余人だけで駆け込まないように、後ろに脇坂の旗の控え（本物の兵を軽く描く束）
      KIT.backOf(rt, w4, { flag: 'wakisaka', armor: KOBA.armor, kind: 'spear', w: 18, depth: 10, count: 120, seed: 158 });
      rt.after(3, () => rt.say('足軽', '南に脇坂の旗！　脇坂も西軍を裏切ったか！', 3.5));
      for (const g of [F.hira, F.toda, ...(F.extra || [])]) if (g.count) g.morale -= 6;
      for (const g of [F.todo, F.kyo, F.todo2, F.tera]) { g.order = 'attack'; g.seekRange = 50; g.formation = 'line'; }
    });
    [['伝令', '朽木元綱殿の手も、大谷勢へ向かいまする！'], ['伝令', '小川祐忠殿も寝返り！　大谷の陣の南が空きました！'], ['足軽', '赤座の旗までこちらに付いた……大谷勢が囲まれていく！']].forEach((s, i) => rt.after(102 + i * 11, () => {
      if (F.step !== 2) return;
      F.w4n = 2 + i;
      rt.say(s[0], s[1], 3.5);
      for (const g of [F.hira, F.toda, ...(F.extra || [])]) if (g.count) { g.morale -= 5; if (i === 2) g.noRout = false; }
    }));
    // 12/05 13:40 UTC クラウド 関ヶ原の持ち主（K494 名場面）：平塚為広は寝返った兵の首を取り、辞世を添えて大谷吉継へ送って討ち死にした。
    //   吉継は返しの一首を詠んで自害したと伝わる（『関ヶ原軍記大成』ほか通説）。四家の離反の知らせ（102・113・124秒）の間に挟む（act bot 1324 は崩れが寝返りの段の124秒に来た）
    // 12/12 JPjoy：関原軍記大成（戸田が槍を落とし、日頃憎んだ中間の差し出す槍を抜身の太刀と取り替える。docs/books/sekigahara_ireta.md）
    rt.after(97, () => { if (F.step === 2 && F.toda.count) rt.say('戸田勝成', '槍を落とした……。おぬし、拾うてくれたか。日頃すまなんだ、この太刀を取れ！', 4); });
    rt.after(107, () => { if (F.step === 2) rt.say('伝令', '平塚為広殿、討ち取った首に一首を添えて刑部殿へ送り、討ち死に！　「名のために捨つる命は惜しからじ」と', 4.5); });
    rt.after(118, () => { if (F.step === 2) rt.say('藤堂の侍', '刑部殿は「契りあらば六つの衢に待てしばし」と返したそうな……。大谷勢も、もう持たぬ', 4); });
  },

  // 西軍、総崩れ。そして島津の退き口
  collapse(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t; F.k3 = rt.stats.kills;
    rt.setPhase('collapse');
    // 大谷勢が崩れた後の味方の手・寝返った兵は任務に数えない：遠くの者から外して、西軍の本隊へ踏み込んだ時に近くの軽い兵を本物に替える枠へ回す
    KIT.markRecyclable(F.kyo, F.todo2, F.tera, F.kobaG, F.w4);
    rt.unmark('hira');
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; }, '大谷勢を崩した');
    if (!F.strayed) rt.objDone('stay');
    rt.objRemove('stay');
    // 次の目標を先に置く（右の目標が全部済むと、島津の退き口の前に勝ちで締まってしまう。battle.js の goalsDoneTick）
    // 12/12 クラウド 関ヶ原の持ち主（K835 の7・17「〜に備えよ・待つだけの任務」「何もしていないのに勝手に進む」）：崩れの二十七秒は立って待つだけで島津の段へ進んでいた。
    //   本人が伊勢街道の道すじ（島津が抜ける道・豊久の殿の出る所から四十m 先）へ出て塞いだら島津が動く（十秒は崩れの知らせを見せる・百二十秒は落ちない為の打ち切り）。?k1212sk=0 で前
    const skOld = typeof location !== 'undefined' && /[?&]k1212sk=0/.test(location.search);
    F.skBlock = skOld ? null : { x: 2, z: 40 };
    rt.obj('toyo', skOld ? '西軍の崩れの中、まだ動かぬ島津の陣に備えよ' : '伊勢街道へ出て、島津の退く道を塞げ', 'main');
    if (F.skBlock) { rt.marker('skBlock', F.skBlock, '伊勢街道', { h: 3 }); const mk = rt.markers.pop(); rt.markers.unshift(mk); }   // 行き先の印を並びの頭へ（印の並びの先頭を行き先と見る道具・bot も同じ）
    sfx('horagai', 0.9);
    // 最後の将が討たれた大見出しと重ならないよう、少し間をおいて知らせる
    rt.after(2.5, () => {
      rt.banner('大谷吉継、自刃', '西軍、総崩れ');
      const og = F.otaniH && F.otaniH.general;
      const ogG = og && og.group;   // 11/18 21:50 クラウド持ち主：自刃の後も本陣の旗本十三人が hold のまま残り、島津の段で本人がそこで囲まれた（act bot の足跡 780秒）。旗本は崩れて西の山へ散る
      if (og && og.alive) { if (!K1226OG_OFF && inFrameSpot(rt, og.pos.x, og.pos.z, 1.5)) { F.otaniGo = og; og.invuln = true; og.target = null; og.atk = null; } else rt.army.despawn(og); }
      for (const gq of [ogG, F.otaniH && F.otaniH.guard]) if (gq && gq.count && !gq.routed) { gq.noAI = false; gq.stay = false; gq.campGuard = false; gq.fleeDir = { x: -1, z: 0 }; gq.noRout = false; gq.morale = 0; gq.routed = true; gq.order = 'flee'; calm(gq); }   // 本陣と旗本（act bot 869秒 旗本十人が attack のまま本人へ）
      rt.say('伝令', '大谷刑部殿、自害！　大谷勢、崩れました！', 4);
    });
    // 崩れは南から北へ、一つずつ届く（大谷 → 小西 → 宇喜多 → 石田）。秀家・三成は討たせず、落ちていく
    rt.after(8, () => rt.say('伝令', '小西行長の陣、崩れました！　北天満山の旗が西へ散っていきまする！', 4));
    rt.after(14, () => { rt.banner('宇喜多秀家、退く', '天満山の旗が、伊吹山の方へ落ちていく'); rt.say('足軽', '宇喜多の大軍が……崩れていく。あれほど強かったのに', 3.5); });
    rt.after(17, () => rt.say('伝令', '宇喜多の家老、明石掃部殿が「ここは退かれよ」と秀家殿の馬の口を取り、伊吹へ落としておりまする！', 4));   // 12/12 JPjoy：大乱関ヶ原（明石全登が秀家を退かせる）
    rt.after(21, () => rt.say('伝令', '笹尾山の石田三成、島左近が踏みとどまる間に、伊吹山へ落ちていきまする！', 4));
    // 12/15 JPjoy：関原軍記大成（湯浅五助は首を埋めて斬り込み藤堂仁右衛門に討たれる・木下山城守を橋本久八郎が引き戻す）
    rt.after(26, () => { if (F.step === 3 && !F.ending) rt.say('藤堂の侍', '刑部殿の近習、湯浅五助が斬り込んできたのを、我が藤堂仁右衛門が討ち取った！', 4); });
    rt.after(31, () => { if (F.step === 3 && !F.ending) rt.say('伝令', '木下山城守殿、討死と馬を返すところを、乳母子の橋本久八郎が手綱を奪い「秀頼公の御大事は」と引き戻した由！', 4.5); });
    rt.after(11, () => { if (F.step === 3 && !F.ending) rt.say('島津の使番', '小西殿へ「横から鑓を入れよう」と申したが、断られ申した。我ら島津は、陣を動かさぬ', 4); });   // 12/15 JPjoy：関原軍記大成（小西が島津の横鑓の誘いを断る）
    F.westT = rt.t;
    // 北の野の西軍も、南の端（大谷の崩れた方）から次々に崩れる
    F.clash.forEach((c, i) => rt.after(6 + i * 10, () => c.rout('B', { from: 1, hideAfter: 50 })));   // 11/19：北の野の宇喜多の大軍は宇喜多の知らせ（14秒）の少し前から、石田の前はその後
    // 西軍の備が次々に崩れて西の山へ散る。石田の本陣はしばらく踏みとどまってから退く。島津はまだ動かない
    F.west.forEach((a, i) => {
      if (i === 1) return;
      if (i === 0) { rt.after(14, () => a.m.retreat(40, 26)); rt.after(34, () => a.m.rout({ hideAfter: 40 })); return; }
      // 11/19：前は並びの順（小西7・宇喜多10・大谷13秒）で、大谷の遠い大軍が最後に崩れていた。伝令の言う順（大谷 → 小西8秒 → 宇喜多14秒）にそろえる
      rt.after({ 4: 1, 2: 7, 3: 13 }[i] ?? 1 + i * 3, () => a.m.rout({ hideAfter: 50 }));
    });
    // 11/18 クラウド 持ち主：寝返りの段で本人へ斬りかかった大谷の兵の残りが、崩れの後も大谷の陣の跡(-94,67)で一点に重なって止まった（act bot 784秒）。
    //   大谷勢が崩れたら、残りは西の山へ退いて消える（25秒で着かなければ崩れて散る。段の組と同じ形）
    for (const g of F.rush || []) {
      if (!g.count || g.routed || !g._rushOtani) continue;
      const c = g.center();
      g.focus = null;
      g.order = 'move'; g.dest = { x: -112, z: Math.max(20, Math.min(100, c.z)) }; g.aggro = 2; g.speed = 3; g.formation = null;
      g.onArrive = (gg) => offStage(rt, gg);
      const flee = () => { if (g.count && !g.routed && g.order === 'move') { g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g); } };
      rt.after(25, flee);
      // 11/28 クラウド 持ち主：崩れの段（572秒）で退く大谷の新手五人が (-64,29) で一点に重なり止まった（act bot --mobile 1132・★★・遠景の軽い兵四人）。
      //   六秒で一m も進まない組は、二十五秒を待たずにその場で崩れて散らす（数と刃は同じ）
      const at0 = { x: c.x, z: c.z };
      rt.after(6, () => { if (!g.count || g.routed || g.order !== 'move') return; const q = g.center(); if (Math.hypot(q.x - at0.x, q.z - at0.z) < 1) flee(); else { at0.x = q.x; at0.z = q.z; rt.after(6, () => { if (!g.count || g.routed || g.order !== 'move') return; const r = g.center(); if (Math.hypot(r.x - at0.x, r.z - at0.z) < 1) flee(); }); } });
    }
    // 11/18 21:45 クラウド持ち主（act bot の足跡）：大谷が崩れた後も、平塚・戸田・木下・大谷吉勝の隊の残り（六、七人ずつ）が本人の二十五m 内で
    //   attack のまま島津の段の終わり（856秒）まで残り、本人のまわりの敵が八十〜百人に膨らんで bot が避け続けた。平塚為広・戸田勝成はこの崩れで討ち死にしている。
    //   大谷自刃の知らせの後、残りは崩れて西の山へ散る（共通の崩れの形・数は消さない）
    rt.after(4, () => {
      // 11/28 12:40 クラウド 持ち主：島津の段（605秒）に、段A の波で出た『大谷の新手』（b_depth の組・F.rush に入らない）が attack のまま本人のそばで六秒立ち尽くした（act bot 携帯 1231・★）。
      //   この時に残る大谷方（faction otani）の敵の組は全部、同じ形で西の山へ崩れて散る（数と刃は同じ）
      const pt = rt.player && rt.player.u ? rt.player.u.team : 0;
      const ot = rt.army.groups.filter((q) => q.team !== pt && q.faction === 'otani' && q.count && !q.routed && !q.campGuard);
      for (const g of new Set([F.hira, F.toda, ...(F.extra || []), ...ot])) {
        if (!g || gone(g) || g.routed) continue;
        g.focus = null; g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g);
      }
    });
    // 12/19 21:10 UTC クラウド 関ヶ原の持ち主（act bot 携帯 2055-2・1035秒 島津の段で倒れた・最後の傷は『明石全登の手』の将と侍 46・45）：
    //   霧の段から北の野の縁で福島の手と組み合う明石全登の手（宇喜多・崩れない組）が、宇喜多の大軍が崩れた後も島津の段の終わりまで残り、豊久の殿と一緒に本人を囲んだ。
    //   宇喜多の崩れ（伝令の順で十三秒）の後、残る宇喜多方の敵の組も同じ形で西の山へ崩れて散る（数と刃は同じ）。?k1219uk=0 で前
    if (K1219UK) rt.after(14, () => {
      const pt = rt.player && rt.player.u ? rt.player.u.team : 0;
      for (const g of rt.army.groups) {
        if (g.team === pt || g.faction !== 'ukita' || !g.count || g.routed || g.campGuard) continue;
        g.focus = null; g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g);
      }
    });
    for (const q of F.koba) if (q.m.visible) rt.after(6, () => q.m.halt());
    for (const g of [F.todo, F.kyo, F.todo2, F.tera]) if (g && g.count) { g.order = 'hold'; g.anchor = g.center(); g.aggro = 12; g.formation = 'yari'; g.facing = -Math.PI / 2; }
    // 寝返った小早川・脇坂の兵は、崩れた大谷の陣へ追い込む（史実。散った所で待たせると、山すそに数人が突っ立って見えた）
    [F.kobaG, F.w4].forEach((g, i) => {
      if (!g || !g.count) return;
      const to = { x: -86, z: 66 + i * 10 };
      g.order = 'move'; g.dest = { ...to }; g.speed = 3.2; g.aggro = 12;
      g.onArrive = (gg) => { gg.order = 'attack'; gg.seekRange = 40; gg.anchor = { ...to }; };
    });
    // 戦を長くしすぎないよう、B（西軍の崩れの中の段）は省き、そのまま島津の退き口へ（skB は残しておく）
    if (!F.skBlock) rt.after(27, () => this.shimazu(rt));
    else rt.after(120, () => { if (!(K1226KZ && K1226KZ2) || rt.stats.kills - F.k3 >= (K1756KZ2N ? 2 : 1)) this.shimazu(rt); });   // 落ちない為の打ち切り（本人が道へ出れば update で先に進む）。K1226KZ2：この段で討0の間は打ち切らない
  },

  allyFresh(rt) {
    const F = rt.flags;
    // 11/19 04:35 クラウド 持ち主：act bot（足跡 610〜776秒）で島津の段の本人の八歩内に味方0（寄0）・六歩内に敵二〜二十六人＝「孤立」と見て避け続け、
    //   島津の段の討ち取り0（815秒「退屈」）。新手は寝返り・崩れの段で七組を使い切り、島津の段（島津勢八十人が加わり本物の兵が二百二十を超える）では出なかった。
    //   島津の段は別に三組まで・本物の兵の上限を二百六十に（藤堂・京極の手も島津の退き口を追った。前線の兵と斬り合いは減らさない）
    const sh = F.step >= 4;
    // 11/21 03:50 クラウド 持ち主（kaito_now ③「主人公が一人にならない」・K495）：描かずの数え（三十秒ごと）で、藤堂・京極・寺沢の手が
    //   一〜四人まで削られても、二陣・寺沢・京極のどれかが三人残る間は新手が出ず、本人の四十m 内が 味方12〜19・敵50〜58（363〜423秒）、
    //   島津の段も 味方10〜20・敵30〜50（573〜663秒）だった。四十m 内の味方が敵の半分より少ない（か十五人より少ない）時も新手を出す。
    //   回数は 七→十（島津の段は十三）。本物の兵の上限は同じ（220・島津の段 260）
    const P0 = rt.player && rt.player.u.alive ? rt.player.u.pos : null;
    // 11/21 10:00 クラウド 持ち主（K492・kaito_now ③）：描かずの数え（十秒ごと・携帯の見なし）で、310秒から後の本人の四十m 内が 味方16〜34・敵30〜58、
    //   本物の兵は全部で 110〜190（上限220の内）＝味方が敵の半分を少し超えるだけで新手が出ず、本人のまわりが薄かった。
    //   味方が二十五人より少ないか敵の四分の三より少ない時も新手を出す。回数 十→十六（島津の段は十九）。上限220・260は同じ
    if (F.freshT > rt.t - 12 || !P0) return;
    // 12/12 14:50 UTC クラウド 関ヶ原の一時間の持ち主（天王寺の関所 tennoji_gate 点61・✕）：百m 内の見える味方が 81（天王寺 263）。
    //   描かずの組の表（_seki_probe）で京極の手が百十秒に討ち尽くされ、本物の兵が 250→175 と空いたまま、四十m 内の味方は二十五を越えて新手が出なかった。
    //   本物の兵に三十の空きがあり、百m 内の味方が百四十を切る間も新手を出す（寝返りの段まで・十二秒に一組・別の数で六組まで・本人の後ろに控えの列で立ち、六m 内の敵にだけ掛かる。今までの新手の十六・十九組と十八秒の間は島津の段のために残す。上限220・260 は同じ。?k1212ally=0 で前）
    let a40 = 0, e40 = 0, live = 0, a100 = 0;
    const my = rt.player.u.team;
    for (const u of rt.army.units) {
      if (!u.alive || u.isStruct) continue; live++;
      if (u.fleeing) continue;
      const d = Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z);
      if (d < 100 && u.team === my && !u.isPlayer) a100++;
      if (d >= 40) continue;
      if (u.team === my) a40++; else e40++;
    }
    const old = (F.freshN || 0) < (sh ? 16 + 3 : 16) && F.freshT <= rt.t - 18;
    const roomy = K1212_ALLY && F.step <= 2 && (F.roomN || 0) < 6 && live < realCapOf(rt.def) - 30 && a100 < 140;
    const thin = old && (a40 < 25 || a40 * 4 < e40 * 3);
    if (!thin && !roomy && (!old || [F.todo2, F.tera, F.kyo].some((x) => x && x.count >= 3 && !x.routed))) return;
    if (live > (sh ? 260 : 220)) return;   // 味方の新手は記憶の予算で縮めない（mem=4 で縮めた回に寝返りの段で倒れた）
    F.freshT = rt.t;
    const rear = !thin && roomy;
    if (rear) F.roomN = (F.roomN || 0) + 1; else F.freshN = (F.freshN || 0) + 1;
    const P = rt.player.u.pos, kyo = (F.freshN + (F.roomN || 0)) % 2 === 0;
    const at0 = freshAt(rt, P), at = rear ? { x: at0.x + 16, z: at0.z } : at0;   // 12/12：空きを埋める組は本人の後ろ（東）に控えの列で立つ   // 00:58 本人の東二十歩（三十四歩では追いつかず十四〜十八歩後ろを歩いた）
    // 12/19 06:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0621・77秒 ★★24回「兵が戦場の外に出た」「一息で飛んだ」藤堂の新手 (281,-16)→(260,-16)）：
    //   大谷の新手（k1219fa）と同じ根。共通の隠し（campSpot）が新手を布陣の表の東軍の陣（戦場の端 260 の外）へ移し、端で引き戻されて飛んでいた。
    //   表の陣を端の十二m 内へ寄せた所（innerCamp）に組み、共通の隠しには掛けず（popOk）、持ち場（at）へ駆けて着いたら元の構えに戻す（数・強さは同じ）。?k1219fk=0 で前
    const o = K1219FK ? (innerCamp(rt, 0, P, at) || at) : at;
    const g = allyGroup(rt, { faction: 'tokugawa', name: kyo ? '京極の新手' : '藤堂の新手', anchor: o, facing: -Math.PI / 2, width: 10, aggro: 9, noRout: true, formation: 'yari', order: 'hold' },
      kyo ? dress([{ type: 'samurai', n: 2, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 9 }], { flag: 'kyogoku' }) : dress([{ type: 'samurai', n: 2, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 9 }], TODO_LK));
    g.defMult = 1.3; g.dmgMult = 0.8;
    if (o !== at) {
      const sp = g.speed; g.popOk = true; g.order = 'move'; g.dest = { x: at.x, z: at.z }; g.anchor = { x: at.x, z: at.z }; if (sp >= 1.6 && sp < 3.4) g.speed = 3.4;
      g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x: at.x, z: at.z }; gg.speed = sp; };
    }
    // 12/12：控えの列は本人の討ち取りを奪わない（act bot 445秒で本人の討3・戸田の横の刻限で K780 の負け）。六m 内に来た敵にだけ掛かり、todo2 の寄せの付け替えにも入れない
    if (rear) { g.aggro = 6; g.k1212rear = true; if (F.roomN === 1) rt.say('藤堂高虎', '後ろの備、列を詰めよ！', 3); return; }
    F.todo2 = g; F.nearT = -9;
    if (F.step >= 3) KIT.markRecyclable(g);
    rt.say(kyo ? '京極高知' : '藤堂高虎', kyo ? '後ろの備を前へ出せ！　藤堂の手を独りにするな！' : '二の備、前へ！　あの者の脇を固めよ！', 3);
  },

  // 11/21 10:10 クラウド 持ち主（K492「見渡すと敵が少なく見える・攻めてこない」）：味方の新手を厚くした後の描かずの数え（十秒ごと・携帯の見なし）で、
  //   霧の段の終わり〜寝返りの段（330〜460秒）の敵が全部で 52〜77人・本人の八十m 内 43〜76、本物の兵は全部で 115〜160（上限220の内）だった。
  //   大谷吉継の兵は寝返りの前まで押し返しを繰り返したと伝わる。八十m 内の敵が六十人を切り、本物の兵が二百より少ない間は、
  //   本人の西の見えない所（五十〜七十m）から大谷の新手（侍一・足軽十）を味方の線へ打ち込ませる（本人を的にはしない・二十秒に一組・八組まで・崩れの後は出さない）
  enemyFresh(rt) {
    // 11/22 13:45：二十m の外に出しても、本人へ歩く道が陣の控え（遠景の大軍 -100,63・幅二十余m）の中を通り、71秒に新手十一人が影の兵に埋もれた（act bot 1332-2）→三十m に
    const inCamp = (p) => Math.hypot(p.x + 102, p.z - 61) < 30;
    const F = rt.flags, pu = rt.player && rt.player.u;
    if (!pu || !pu.alive || F.ending) return;
    // 12/19 11:50（K1219TA）：持ち場の段で本人が持ち場へ駆けている間は、的を持ち場にする
    const hC = K1219TA && F.dp?.cur?.s?.kind === 'hold' ? F.dp.cur.at : null;
    const goHold = hC && Math.hypot(pu.pos.x - hC.x, pu.pos.z - hC.z) > 50;
    const tgt = goHold ? hC : pu.pos;
    // 11/22 クラウド 持ち主：寝返りの段（506秒）で大谷の新手の七人が出た時の本人の居所へ向かったまま、(-80,68) で一点に重なり止まった（act bot 携帯 3本に一本・行き先59m）。
    //   四秒ごとに、本人から三十m より離れた新手は今の本人へ向け直し、六秒で一m も進まない組は一人ずつ横にずらした所へ歩かせて重なりを解く（数と刃は同じ）
    if (!(F.eFreshAim > rt.t - 4)) {
      F.eFreshAim = rt.t;
      for (const g of F.rush || []) {
        if (!g._fresh || !g.count || g.routed || g.order !== 'attack') continue;
        const c = g.center(), d = Math.hypot(c.x - tgt.x, c.z - tgt.z);
        if (d > 30) g.anchor = { x: tgt.x, z: tgt.z };
        const m = g._fmv;
        if (m && rt.t - m.t >= 6) {
          if (d > 12 && Math.hypot(c.x - m.x, c.z - m.z) < 1) {
            // 11/28 14:55 UTC クラウド sekigahara 持ち主（act bot 携帯 1442・527秒 寝返りの段・★★）：横にずらしても大谷の新手七人が行き先74m のまま一点に重なり止まった。
            //   ずらした後も二度続けて動かない組は、その場で崩れて西の山へ散らす（数と刃は同じ）
            g._fstuck = (g._fstuck || 0) + 1;
            if (g._fstuck >= 2) { g.focus = null; g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g); g._fmv = null; continue; }
            let k = 0;
            for (const u of g.units) if (u.alive) { u.moveTo = { x: pu.pos.x + (k % 5 - 2) * 2.2, z: pu.pos.z + ((k / 5 | 0) - 1) * 2.2 }; k++; }
          } else g._fstuck = 0;
          g._fmv = { x: c.x, z: c.z, t: rt.t };
        } else if (!m) g._fmv = { x: c.x, z: c.z, t: rt.t };
      }
    }
    // 11/28 19:50 UTC クラウド sekigahara 持ち主（act bot --mobile 1934・226秒 段A「藤堂の旗に着いて六秒なにも起きない」★★）：持ち場の刻の終わり、
    //   残りの寄せが七十m 先を歩くか遠くで構え、本人の十五m 内に敵が四秒いなかった。二秒ごとに、本人の十五m 内に立つ敵が居ない時が四秒続いたら、
    //   七十m 内で一番近い寄せる組（退き先・陣の守りの組は除く）を本人へ向けて駆けさせる（数と刃は同じ）
    if (goHold) F.eLull0 = rt.t;   // 持ち場へ駆ける間は寄せを呼ばない
    if (!(F.eLullT > rt.t - 2)) {
      F.eLullT = rt.t;
      const P = pu.pos;
      let near = false, best = null, bd = 70;
      for (const u of rt.army.units) if (u.alive && !u.isStruct && u.team !== pu.team && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 15) { near = true; break; }
      if (near) F.eLull0 = rt.t;
      else if (rt.t - (F.eLull0 ?? rt.t) >= 4) {
        for (const g of rt.army.groups) {
          if (g.team === pu.team || g.count < 3 || g.routed || g.campGuard || g._skTo || g.order === 'flee' || g.noAI) continue;
          const c = g.center(), d = Math.hypot(c.x - P.x, c.z - P.z);
          if (d < bd && !inCamp(c)) { bd = d; best = g; }
        }
        // 11/29 04:00 UTC クラウド 関ヶ原の一時間の持ち主（act bot 携帯 mem=4 0347-3・232秒 段A の持ち場の刻の終わり「藤堂の旗に着いて六秒なにも起きない」★★）：
        //   波を出し切った後の残りが一〜二人の組ばかりで、三人より少ない組を数えず誰も寄せて来なかった。三人以上の組が無い時は、四十五m 内の一人以上の組を寄せる（数と刃は同じ）
        if (!best) {
          bd = 45;
          for (const g of rt.army.groups) {
            if (g.team === pu.team || !g.count || g.routed || g.campGuard || g._skTo || g.order === 'flee' || g.noAI) continue;
            const c = g.center(), d = Math.hypot(c.x - P.x, c.z - P.z);
            if (d < bd && !inCamp(c)) { bd = d; best = g; }
          }
        }
        if (best) { best.order = 'attack'; best.seekRange = Math.max(best.seekRange || 0, 45); best.anchor = { x: P.x, z: P.z }; best.focus = null; F.eLull0 = rt.t; }
      }
    }
    if ((F.eFreshN || 0) >= 8 || F.eFreshT > rt.t - 20 || goHold) return;
    let e80 = 0, live = 0;
    for (const u of rt.army.units) {
      if (!u.alive || u.isStruct) continue; live++;
      if (u.team !== pu.team && !u.fleeing && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 80) e80++;
    }
    if (e80 >= 60 || live >= Math.round(200 * capK(rt))) return;
    const P = pu.pos, clamp = (x, z) => ({ x: Math.max(-105, Math.min(40, x)), z: Math.max(20, Math.min(110, z)) });
    const cam = rt.camera;
    let at = null;
    if (cam && cam.projectionMatrix) {
      cam.updateMatrixWorld(); _fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_fm);
      const seen = (p) => { const y = rt.world && rt.world.heightAt ? rt.world.heightAt(p.x, p.z) : 0; for (const h of [0.2, 1.7, 3.2]) { _fv.set(p.x, y + h, p.z); if (_fr.containsPoint(_fv)) return true; } return false; };
      for (const r of [55, 70]) for (const a of [0, 0.5, -0.5, 0.9, -0.9, 1.3, -1.3]) {
        const p = clamp(P.x - Math.cos(a) * r, P.z + Math.sin(a) * r);
        if (Math.hypot(p.x - P.x, p.z - P.z) > 40 && !seen(p) && !inCamp(p)) { at = p; break; }
      }
    }
    if (!at) at = clamp(P.x - 70, P.z);
    // 11/22 13:40 クラウド 持ち主：寝返りの段（436秒）で大谷の新手九人が (-97,60) で一点に重なり止まった（act bot 携帯 1324-3・★★）＝
    //   西の端へ寄せた出口が大谷の陣（-104,62 の幕と柵）と木立（-100,60）の内に落ち、遠い軽い兵が幕に阻まれて出られなかった。陣の二十m（13:45 から三十m）内には出さない
    if (inCamp(at) || Math.hypot(at.x - P.x, at.z - P.z) < 40) { F.eFreshT = rt.t - 15; return; }
    F.eFreshT = rt.t; F.eFreshN = (F.eFreshN || 0) + 1;
    // 12/19 クラウド 関ヶ原の持ち主（act bot 携帯 0321・0359 ★★「兵が戦場の外に出た」「一息で飛んだ」大谷の新手 (-293,56)→(-260) 78回）：
    //   共通の隠し（spawn_hide.js の campSpot）が新手を布陣の表の大谷の陣（-293・戦場の端 moveLim 260 の外）へ移し、さらに持ち場（本人）から陣までのずれを掛けていた。
    //   この戦の中で、表の陣（本人から 90m 外・出口に一番近い西軍の行）を端の十二m 内へ寄せた所に組み、共通の隠しには掛けず（popOk）、
    //   持ち場は出口（at）のまま立てて四秒ごとの向け直し（上の eFreshAim）で本人へ寄せる（数・強さ・刃は同じ）。?k1219fa=0 で前
    const FA = !/[?&]k1219fa=0\b/.test(location.search);
    const o = FA ? (innerCamp(rt, 1, P, at) || at) : at;   // 12/19 07:00：表の行が無い戦なので innerCamp（後詰の群れを端の内へ）に寄せた
    const g = enemyGroup(rt, { faction: 'otani', name: '大谷の新手', anchor: o, facing: Math.atan2(P.x - o.x, P.z - o.z), aggro: 16, width: 8, speed: 3.2, dmgMult: 0.6 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }], OTANI));
    g.order = 'attack'; g.seekRange = 45;
    if (FA) { g.anchor = { x: at.x, z: at.z }; if (o !== at) g.popOk = true; } else g.anchor = { x: P.x, z: P.z };
    soften(g);
    g._rushOtani = true; g._fresh = true;
    (F.rush || (F.rush = [])).push(g);
  },

  mateNear(rt) {
    const F = rt.flags;
    if (!(F.nearT > rt.t - 2) && rt.player && rt.player.u.alive) {
      F.nearT = rt.t;
      const P = rt.player.u.pos, g = [F.todo2, F.tera, F.kyo].find((x) => x && x.count >= 3 && !x.routed);   // 二陣が討たれていれば寺沢・京極の手
      // 12/26 15:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1350-3・1432-3・1443-2 の崩れの段 ★★「前へ進めない (-92,68)・行き先 (2,40)」三本とも同じ所）：
      //   足跡 1443-2・1452×2（POSLOG_X で本人の三m 内の兵）＝段の始めに本人の真東一〜三m に味方（京極の新手・藤堂の新手）が立ち、東の伊勢街道へ出る本人が速さ0.3 で十二秒押し続けた。
      //   本人の脇へ寄せる備・残りの者の行き先が本人の東（x+2〜3）で、東へ出る本人の真ん前になる。歩いている時は歩みの向き、止まっている時は一番目の行き先の印の向きを取り、
      //   その横四m・二m 後ろへ寄せる（向きが取れない時は今まで通り東・数と刃は同じ・?k1226es=0 で前）
      let fw = null;
      if (K1226ES) {
        const lp = F._esP, dx = lp ? P.x - lp.x : 0, dz = lp ? P.z - lp.z : 0, d = Math.hypot(dx, dz);
        F._esP = { x: P.x, z: P.z };
        if (d > 2) fw = { x: dx / d, z: dz / d };
        else { const m = (rt.markers || []).find((q) => q.pos && q.pos()), mp = m && m.pos(), md = mp ? Math.hypot(mp.x - P.x, mp.z - P.z) : 0; if (md > 6) fw = { x: (mp.x - P.x) / md, z: (mp.z - P.z) / md }; }
      }
      const side = (k, w) => (fw ? { x: P.x - fw.x * 2 - fw.z * w * k, z: P.z - fw.z * 2 + fw.x * w * k } : null);
      if (g) {
        const c = g.center(), to = side(1, 4) || { x: P.x + 3, z: P.z };
        // 12/26 20:05 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1940-1・757秒 崩れの段 ★★「前へ進めない (-92,68)・行き先 (2,40)」・K1226ES の後もまだ出る）：
        //   脇の備は着いた時の持ち場で hold のまま、九m 内なら付け直さない。寝返りの段は印が西（大谷の陣）で、その時の「横・二m 後ろ」が本人の東になり、
        //   崩れの段で印が東の伊勢街道へ替わると、本人の真ん前に備が構えたまま残った。構えた備の芯が本人の進む向きの前（七m 内・前へ三m より先）なら付け直す（?k1226sb=0 で前）
        const vx = c.x - P.x, vz = c.z - P.z, ahead = K1226SB && fw && g.order === 'hold' && Math.hypot(vx, vz) < 7 && vx * fw.x + vz * fw.z > 1.5 && !(g._sbT > rt.t - 4);
        if (ahead) g._sbT = rt.t;
        if (Math.hypot(c.x - P.x, c.z - P.z) > 9 || ahead) {
          g.order = 'move'; g.dest = to; g.speed = g.name.endsWith('の新手') ? 4.2 : 3.4;   // 新手は駆け足で本人に追いつく
          // 12/05 10:55 UTC クラウド 関ヶ原の持ち主（act bot --mobile 1041-2・201秒「寺沢広高の手 n=5 hold 持ち場で待つ」(-6,59)）：本人の脇に付いた備は
          //   掛かる間合いが九m で、二十五m 内に敵がいても二十秒立った→十六m 内の敵には出る（本人の脇から離れすぎない間合い。数・強さは同じ）
          g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...to }; gg.aggro = 16; gg.formation = 'yari'; gg.facing = -Math.PI / 2; };
        }
      }
      // 11/28 17:45 クラウド 持ち主（K582・K457）：act bot 三本（携帯・携帯 mem=4・パソコン）で、討たれて一〜二人になった京極・寺沢の手が
      //   持ち場の跡（-40,61）・（-11,72）に attack のまま行き先無しで二十秒立つ（各本 1〜7回・476〜698秒）。三人を切った残りの者は
      //   本人のそばの味方へ寄って並ぶ（崩れた備の者が近くの味方に加わった。数と刃は同じ）
      let k = 0;
      // 12/19 11:10 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1050「敵を前に20秒止まった」366〜406秒 藤堂の新手 n=1 attack 行き先無し (-57,64)）：
      //   段A の援け（b_depth の ctx.aid）は八人を切ると新しい組が立ち、前の組の残りの一人が持ち場の跡に置き去りになっていた。
      //   今の援けでない「藤堂の新手」の残り（三人を切った者）も、京極・寺沢の残りと同じく本人のそばの味方へ寄って並ぶ（数と刃は同じ）。?k1219ao=0 で前
      const orph = K1219AO ? rt.army.groups.filter((x) => x.name === '藤堂の新手' && x.team === rt.player.u.team && x !== F.dp?.ctx?.aidG) : [];
      for (const r of [F.todo2, F.tera, F.kyo, ...orph]) {
        if (!r || r === g || r.routed || !(r.count > 0 && r.count < 3)) continue;
        const kk = k++ % 2 ? -1 : 1, c = r.center(), to = side(kk, 3) || { x: P.x + 2, z: P.z + kk * 3 };
        // 12/05 04:50 UTC クラウド 関ヶ原の持ち主（act bot --mobile 0426・521秒 寝返りの段「寺沢広高の手 n=1 attack 行き先無し」）：
        //   本人の九m 内にもう居る残りの者が attack・的無しのまま立つ時は、その場で本人の脇の持ち場（hold）に付ける
        if (Math.hypot(c.x - P.x, c.z - P.z) <= 9) {
          // 12/19 18:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1835・638秒「行き先があるのに20秒動かない」藤堂の新手の弓 move 行き先(-14,56) 五m 手前 詰1）：
          //   本人の脇へ寄る途中、本人と味方の塊に詰まって着けない残りの者も、九m 内ならその場で脇の持ち場（hold）に付ける。?k1219mv=0 で前
          if (K1219MV && r.order === 'move') { r.order = 'hold'; r.anchor = { ...to }; r.aggro = 9; r.focus = null; r.facing = -Math.PI / 2; r.onArrive = null; continue; }
          if (r.order === 'attack' && !r.units.some((u) => u.alive && u.target && u.target.alive)) { r.order = 'hold'; r.anchor = { ...to }; r.aggro = 9; r.focus = null; r.facing = -Math.PI / 2; }
          continue;
        }
        r.order = 'move'; r.dest = to; r.speed = 3.4; r.focus = null;
        r.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...to }; gg.aggro = 9; gg.facing = -Math.PI / 2; };
      }
    }
  },

  // 段を重ねる（b_depth.js）：A 大谷勢の押し返し（霧が晴れた後、寝返りの前）→ B 西軍の崩れの中で（島津の前）→ C 捨て奸（豊久の殿の後）
  deep(rt, which, then) {
    const F = rt.flags;
    if (F['dp' + which]) return;
    F['dp' + which] = true;
    if (rt.G.lord) { then(); return; }
    F.dpOn = true;
    depthStart(rt, skCtx(rt, which), which === 'A' ? skA() : which === 'B' ? skB() : skC(rt), () => { F.dpOn = false; then(); });
  },
  shimazu(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.stepT = rt.t; F.k4 = rt.stats.kills;
    if (F.kzG && F.kzG._knNR) { F.kzG.noRout = false; F.kzG._knNR = false; }   // K0102KN：段の終わりで崩れを戻す
    // 12/23 21 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 2042 の足跡・四秒ごと）：段に入った 706〜737秒、印が一つも出ていなかった
    //   （義弘・豊久の殿の印は敵の居所を見つけるまで隠れる＝intelMarker）。行き先の無い本人は西の大谷の陣の跡 (-97,60) へ敵を探して歩き、
    //   豊久の殿もそれを追って道を外れ、捨て奸の段の持ち場 (18,62) へ戻れず〔失〕の回があった（2037）。島津の印が見えるか四十五秒までは
    //   伊勢街道の行き先（2,40）を残す（島津はこの道を抜ける・数と刃は同じ）。?k1223pn=0 で前
    if (F.skBlock) { if (!K1223PN) rt.unmark('skBlock'); else F.skKeep = true; F.skBlock = null; }
    rt.setPhase('shimazu');
    sfx('taiko', 1);
    rt.army.play('eshout', { x: -70, z: -24 }, 2.5);
    rt.banner('島津の退き口', '島津義弘、敵中を突っ切って退く');
    // 遠くの島津の備も、前へ（東へ）一斉に駆け出す
    F.west[1].m.advance(70, 22, { charge: true });
    rt.after(30, () => F.west[1].m.rout({ hideAfter: 30 }));
    rt.say('足軽', '島津じゃ！　島津が逃げずに、こっちへ突っ込んでくる！', 3.5);
    rt.say('藤堂高虎', '前へ抜ける気か！　道に残る鉄砲に気をつけよ。命がけで撃つぞ', 5);
    rt.after(9, () => { if (F.step === 4 && !F.ending) rt.say('島津の老臣', '薩州の太守、義弘入道、最期の合戦ぞ！', 3.5); });   // 12/12 JPjoy：関原軍記大成（長寿院盛淳が義弘の名乗りで身代わり）
    rt.after(15, () => { if (F.step === 4 && !F.ending) rt.say('藤堂の侍', 'あれは義弘ではない、身代わりの家老じゃ！　本物は旗本千ほどを一つにまとめ、敵の真ん中を抜けていく', 4); });
    // 12/23 15 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 1435・1441 の足跡：島津の段 702秒に『島津豊久の殿』が一人（将だけ）・段の討1）：
    //   本物の兵の上限（携帯 150）が埋まったまま段に入り、殿の三十三人と義弘の隊の名の無い者が上限で削られて出なかった。段の始めに、殿・義弘の隊・先駆けの分（六十四）だけ
    //   本人から遠い名の無い兵を戻して枠を空ける（数・刃・並びは同じ）。?k1223sr=0 で前
    if (K1223SR && REALCAP_Q) {
      let alive = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) alive++;
      const over = alive + 64 - realCapOf(rt.def);
      if (over > 0) { try { KIT.freeRoom(rt, over); } catch (e) { /* 空かなくても段は進める */ } }
    }
    // 義弘の本隊：道すじに沿って、東軍の中を南東へ抜ける
    const g = enemyGroup(rt, { faction: 'shimazu', name: '島津義弘の隊', anchor: { ...SHIMA_PATH[0] }, facing: Math.PI * 0.75, aggro: 4, width: 8, noRout: true, speed: 3.6, dmgMult: 0.8, ...(K1212SQ ? { queue: 'rest', onFull: soften } : {}) },
      dress([{ type: 'busho', n: 1, o: { name: '島津義弘', invuln: true, horse: true, hat: 'kabuto_w', haori: 0x2a2626 } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 5 }], SHIMAZU));
    g.dmgMult = 0.5;   // 義弘の隊は戦うより抜けることを急ぐ
    if (K1223SW) g._swapIn = true;
    g.order = 'path'; g.path = SHIMA_PATH.slice(1).map((q) => [q.x, q.z]); g.pathIdx = 0; g.march = false;
    // 11/18 23:00 クラウド 持ち主：足跡で義弘の隊が共通の頭に attack へ替えられ、673〜835秒 本人のまわり（50,55）に十五〜十九人で居座って抜けず、
    //   「島津義弘、戦場を脱す」が出ないまま act bot が避け続けた（島津の段の討ち取り0）。義弘は敵中を突っ切って伊勢路へ抜けた。道すじから外さない
    g.noAI = true;
    soften(g);
    F.yoshi = g; F.yoshiU = g.units[0];
    F.yoshiKeep = { path: g.path, aggro: g.aggro, seekRange: g.seekRange };
    // 11/19：義弘の退き口は千五百ほどで敵中を抜けた。二十八人だけで抜けないように、後ろに島津の旗の列（本物の兵を軽く描く束・崩れず道について歩く）
    KIT.backOf(rt, g, { flag: 'shimazu', armor: SHIMAZU.armor, kind: 'mixed', w: 10, depth: 14, count: 90, gap: 4, seed: 159 });
    rt.marker('yoshi', unitPos(F.yoshiU), '島津義弘', { red: true });
    // 島津豊久の殿：義弘が抜けたあとの道に残り、追う者を食い止める（捨て奸）
    const R = enemyGroup(rt, { faction: 'shimazu', name: '島津豊久の殿', anchor: K1223SW ? { x: -80, z: -36 } : { x: -30, z: 14 }, facing: Math.PI * 0.75, fleeDir: { x: 1, z: 0.5 }, aggro: 10, width: 10, noRout: true, speed: 3.4, dmgMult: 0.65, ...(K1212SQ ? { queue: 'rest', onFull: soften } : {}) },
      dress([{ type: 'busho', n: 1, o: { name: '島津豊久', horse: true, invuln: true, hat: 'kabuto_m', haori: 0x3a2a22 } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 20 }, { type: 'gun', n: 8 }], SHIMAZU));
    // 豊久は捨て奸の間しばらく討たれない（殿が一瞬で崩れないように）
    rt.after(40, () => { for (const u of R.units) if (u.type === 'busho') { u.invuln = false; u.announced = false; } });
    R.order = 'path'; R.path = K1223SW ? [[-70, -24], [-24, 22], [-10, 30], [16, 58]] : [[-10, 30], [16, 58]]; R.pathIdx = 0; R.march = false;
    if (K1223SW) R._swapIn = true;
    R.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x: 16, z: 58 }; gg.facing = -Math.PI * 0.6; gg.aggro = 16; };
    soften(R);
    F.toyo = R;
    // 12/23 23:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 2225：殿が本人の六人討ちの前に藤堂の手に討ち尽くされ、島津の段 討2＝★「島津の段の討ちがばらつく」）：
    //   殿が十二人を切ったら、本人がこの段で六人討つまで、味方の刃では命の三割より下へ削らない（斬り合いは続く・本人の一太刀は今まで通り・崩れた後と打ち切り後は今まで通り）。?k1223tk=0 で前
    if (K1223TK && !F._tkHook) {
      F._tkHook = true;
      const H = rt.army.hooks, prev = H.rescueDamage;
      H.rescueDamage = (u, a, src) => {
        a = prev ? prev(u, a, src) : a;
        const T = F.toyo;
        if (!(a > 0) || !T || u.group !== T || F.step !== 4 || F.toyoEnd || T.routed || !src || src.isPlayer || src.team === u.team) return a;
        if (F.tyDuel && u.type === 'busho') return Math.min(a, Math.max(0, u.hp - u.maxHp * 0.3));   // 一騎打ちの間、豊久は味方の刃で討たれない（本人の手柄に残す）
        if (T.count > 12 || rt.stats.kills - (F.k4 || 0) >= 6) return a;
        return Math.min(a, Math.max(0, u.hp - u.maxHp * 0.3));
      };
    }
    KIT.backOf(rt, R, { flag: 'shimazu', armor: SHIMAZU.armor, kind: 'gun', w: 14, depth: 6, count: 70, seed: 154 });
    rt.obj('toyo', '豊久の殿を崩し、退く島津勢を追う', 'main');
    // 島津は東軍の中を突っ切って退いた（藤堂・福島の手の前も抜けた）。先駆けの者が本人の組へ斬り込んでくる
    rt.after(12, () => { if (F.step === 4 && rushAt(rt, '島津の先駆け', { x: -18, z: -14 }, SHIMAZU, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 8 }])) rt.say('足軽', '島津の先駆けが、こっちへ斬り込んでくる！　止めよ！', 3.5); });
    //   11/19 04:50：二の組は先駆けが四人を切ってから（先駆け十二・二の組八・豊久の殿の斬り込みが重なり、六歩内に敵二十人超で bot が動けなかった）
    const rush2 = () => { if (!(F.step === 4 && F.toyo && F.toyo.count)) return; if ((F.rush || []).some((g) => !g._rushOtani && g.name === '島津の先駆け' && g.count >= 4 && !g.routed)) { rt.after(5, rush2); return; } rushAt(rt, '道を切り開く島津の者', { x: -16, z: -12 }, SHIMAZU, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }]); };
    rt.after(70, rush2);
    rt.after(35, () => { if (F.step === 4 && !F.ending) rt.say('伝令', '福島の若殿正之殿が島津を追おうとされ、家臣の梶田五郎左衛門が馬の口を取って止めました！', 4); });   // 12/15 JPjoy：関原軍記大成
    // 12/12 06:45 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0625・637秒「藤堂高虎の手 n=3 hold 持ち場で待つ・敵を前に二十秒止まった」）：崩れの段で持ち場に付けた
    //   藤堂の手（掛かる間合い十二m）は、目の前の道を島津が抜けても槍を向けずに立っていた→島津の段は二十m 内の敵へ出る（持ち場・数・強さは同じ）。?k1212tdg=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1212tdg=0/.test(location.search))) for (const q of [F.todo, F.kyo, F.todo2, F.tera]) if (q && q.count && !q.routed && q.order === 'hold') q.aggro = Math.max(q.aggro || 0, 20);
    rt.marker('toyo', pinOf(R, rt), () => `島津豊久の殿・${moraleWord(R.morale)}`, { red: true, group: R });
    // 井伊直政が追う
    rt.after(26, () => {
      if (F.ending) return;
      const ii = allyGroup(rt, { faction: 'ii', name: '井伊直政の赤備え', anchor: { x: 22, z: -18 }, facing: Math.PI, width: 8, aggro: 12, noRout: true, speed: 4 },
        dress([{ type: 'busho', n: 1, o: { name: '井伊直政', invuln: true, horse: true, hat: 'kabuto', haori: 0 } }, { type: 'cavalry', n: 6 }, { type: 'samurai', n: 4 }], II));
      ii.order = 'move'; ii.dest = { x: 10, z: 50 };
      ii.onArrive = (gg) => { gg.order = 'attack'; gg.seekRange = 50; };
      F.ii = ii;
      // 赤備えの騎馬が土煙を上げて続く
      KIT.backOf(rt, ii, { flag: 'ii', armor: II.armor, kind: 'cavalry', w: 18, depth: 14, count: 90, gap: 3, seed: 155 });
      rt.say('伝令', '井伊直政殿の赤備えが、島津を追って駆けてまいります！', 3.5);
      rt.after(20, () => { if (!F.ending) rt.say('島津義弘', '前に来るは大将ぞ。撃ち落とせ！', 2); });   // 12/12 JPjoy：関原軍記大成（義弘の下知・柏田源太の鉄砲）
      rt.after(22, () => {
        if (F.ending) return;
        rt.banner('井伊直政、鉄砲に撃たれる', '島津の捨て奸に、馬上で傷を負う'); rt.say('足軽', '赤備えの大将が撃たれた！', 2.5);
        // 撃たれた直政は家来に囲まれて陣へ下がる（史実。敵の前で突っ立たせない）
        rt.after(4, () => {
          if (F.ending || !ii.count) return;
          rt.say('井伊の侍', '殿を陣へお下げせよ！　赤備え、殿を囲め！', 3);
          ii.order = 'move'; ii.dest = { x: 128, z: -6 }; ii.speed = 3.4;   // 11/19 03:00 持ち主：(70,6) は本人から六、七十歩でカメラに写り、着いた所で消えた（K153）。桃配山の内府の陣の方（東の端）まで下げてから消す
          ii.aggro = 3; ii.seekRange = 0;
          // 11/19：本隊を陣で消すと、後ろの赤備えの控え（backOf）が「崩れ」て逃げ散っていた（backTick は数0を崩れと見る）。控えは崩さずに一緒に下げて消す
          ii.onArrive = (gg) => { for (const q of F.backs || []) if (q.g === gg && !q.gone) { q.gone = true; q.b.visible = false; } goneHidden(rt, [...gg.units]); };
        });
      });
    });
  },

  finishWin(rt, how) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.unmark('toyo'); rt.unmark('yoshi');
    rt.banner('関ヶ原の戦、終わる', how);
    rt.say('藤堂高虎', `${nm(rt)}、生き延びたな。天下の分かれ目に立ったこと、忘れるでないぞ`, 4.5);
    rt.say('伝令', '島津義弘、伊勢路へ抜けた由。討ち取った首は、数え切れませぬ', 3.5);
    sfx('horagai', 0.8);
    rt.player.u.invuln = true;   // 戦が終わったあとの流れ弾で重傷にならないように
    // 東軍の勝鬨：西軍の旗の消えた野で、組ごとに旗の下へ寄って三度。桃配山の家康の陣からも
    for (const [t, v] of [[3, 0.55], [5.8, 0.8], [8.6, 1]]) rt.after(t, () => { if (rt.ended) return; try { rt.army.celebrate(0); } catch (e) { /* なし */ } sfx('sig_eiei', v); });
    rt.after(6, () => rt.say('伝令', '桃配山の内府様の陣から、勝鬨の声が上がっておりまする！', 3.5));
    rt.after(10, () => rt.say('藤堂の侍', '朝に始まって昼過ぎには片が付いた……これほどの大戦、聞いたこともない', 3.6));   // K355：大乱関ヶ原6巻の聞き書き「前代未聞」
    rt.finish({}, 14);
  },

  update(rt, dt) {
    const F = rt.flags;
    const p = rt.player.u.pos;
    if (F.taimatsu) { F.taimatsu.consume(); if (F.taimatsu.gone) F.taimatsu = null; }
    if (K1226HP && F.step === 2 && !F.flipT && rt.player && rt.player.u.alive && !(F._hpT > rt.t)) {
      F._hpT = rt.t + 1;
      for (const g of [F.hira, F.toda]) {
        if (!g || gone(g) || g._hpFree) continue;
        if (g.units.some((u) => u.alive && !u.fleeing && !u.invuln && u.type !== 'busho')) continue;
        const b = g.units.find((u) => u.alive && u.type === 'busho');
        if (!b || Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 14) continue;
        g._hpFree = true; b.invuln = false; b.noTarget = false; b.announced = true;
        rt.after(8, () => { if (b.alive) b.announced = false; });
        rt.say(b.name || '大谷方の将', g === F.hira ? '平塚因幡守為広なり！　手の者は尽きたが、この首、ただでは渡さぬ！' : '戸田武蔵守勝成じゃ！　来い、相手になってやる！', 3.5);
      }
    }
    if (K1226RS && F.dpOn) {
      const C = F.dp && F.dp.cur, pl = rt.player;
      if (C && C !== F._rsC && C.s && C.s.kind === 'rest') { F._rsC = C; if (pl && pl.u.alive && pl.maxSta) { pl.sta = pl.maxSta; pl.winded = false; } }
    }
    if (F.otaniGo) { const o = F.otaniGo; if (!o.alive || o.gone) F.otaniGo = null; else { o.target = null; if (!inFrameSpot(rt, o.pos.x, o.pos.z, 1.5)) { rt.army.despawn(o); F.otaniGo = null; } } }   // K1226OG：自刃した吉継は映らなくなった時に外す
    // 12/12 E1：名のある武将（敵味方・本人を除く）は攻めの間を五分の一に。一秒に一度だけ見る（毎コマ回さない）
    if (K1212E && !(F._e1T > rt.t)) {
      F._e1T = rt.t + 1;
      for (const g of rt.army.groups) { if (!g.count) continue; for (const u of g.units) if (u.alive && u.name && !u.isPlayer && (u.type === 'busho' || u.isTaisho) && !u.cdMul) { u.cdMul = 0.2; if (u.name === '福島正則') u.forceKind = 'sweep'; } }
    }
    // 12/12 クラウド（K835 の7・17）：崩れの段で本人が伊勢街道の道すじへ出たら（十秒の後）島津が動く
    // 12/26 11:55 UTC クラウド 関ヶ原（足軽編 sekigahara）の持ち主（act bot 携帯 1139×3：崩れの段 20〜81秒 三本とも本人の討0＝歩くだけで段が進む・K1497）：
    //   伊勢街道に着いたら、崩れて道へ逃げ込む宇喜多の兵（侍一・足軽九・本人を的に）が来る。本人がこの組から四人討つか、組が尽きるか、五十秒で島津が動く
    //   （戦の八百秒より後に着いた時は今まで通りすぐ。数の上限・出し入れは共通の rushAt のまま）。?k1226kz=0 で前
    if (K1227TO && F.kzG) kzDrive(rt, F);
    const atRoad = F.skBlock && F.step === 3 && !F.ending && rt.t - F.stepT > 10 && (Math.hypot(p.x - F.skBlock.x, p.z - F.skBlock.z) < 16 || segD(p, SHIMA_PATH[1], SHIMA_PATH[2]) < 9);
    // 12/26 12:50 UTC クラウド 関ヶ原の持ち主（足跡 1215×3：着いてから出す組は芯が本人の三十〜五十m で二十五秒留まり、島津の段の始めで崩れて去る＝崩れの段の討0 のまま）：
    //   本人が伊勢街道の七十五m 内へ近づいたら、映らない道の上（島津の道すじ）に先に組ませ、本人へ向かわせる（着く頃にぶつかる）。映る所しか無い時は今まで通り着いてから出す
    if (K1226KZ && F.skBlock && F.step === 3 && !F.ending && !F.kzT && !F.kzG && !F.kzTry && rt.t - F.stepT > 10 && (K1227KL || rt.t < 800) && Math.hypot(p.x - F.skBlock.x, p.z - F.skBlock.z) < 75) {
      let at = null;
      for (let i = 0; i <= 10 && !at; i++) { const k = i / 10, q = { x: SHIMA_PATH[1].x + (SHIMA_PATH[2].x - SHIMA_PATH[1].x) * k, z: SHIMA_PATH[1].z + (SHIMA_PATH[2].z - SHIMA_PATH[1].z) * k }; if (Math.hypot(q.x - p.x, q.z - p.z) > 22 && (!rt.world || !rt.world.walkable || rt.world.walkable(q.x, q.z) !== false) && !inFrameSpot(rt, q.x, q.z, 1.5)) at = q; }
      if (at) {
        F.kzTry = true; F.kzK = rt.stats.kills;
        F.kzG = rushAt(rt, '落ちていく宇喜多の兵', { x: -16, z: 10 }, UKITA, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }], at);
        if (F.kzG) { F.kzG.anchor = { x: at.x, z: at.z }; rt.say('足軽', '崩れた宇喜多の兵が、伊勢街道へ逃げ込んでくる！　一人も通すな！', 3.5); kzHook(rt, F); }
      }
    }
    if (K1226KZ && atRoad && !F.kzT) {
      F.kzT = rt.t; if (!F.kzG) F.kzK = rt.stats.kills;
      //   端の陣から出すと百m 余り歩いて五十秒に間に合わず討0 のままだった（1149・1150×2）。本人の三十六m 先の、映らず歩ける所（西・北を先に）から出す
      let kzAt = null;
      for (const r of [36, 44, 30]) { for (let i = 0; i < 12 && !kzAt; i++) { const an = Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6), q = { x: p.x + Math.cos(an) * r, z: p.z + Math.sin(an) * r }; if ((!rt.world || !rt.world.walkable || rt.world.walkable(q.x, q.z) !== false) && !inFrameSpot(rt, q.x, q.z, 1.5)) kzAt = q; } if (kzAt) break; }
      if (!F.kzG) F.kzG = (K1227KL || rt.t < 800) && kzAt ? rushAt(rt, '落ちていく宇喜多の兵', { x: -16, z: 10 }, UKITA, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }], kzAt) : null;
      if (F.kzG && !F._kzHook) rt.say('足軽', '崩れた宇喜多の兵が、この道へ逃げ込んでくる！　一人も通すな！', 3.5);
      if (F.kzG) kzHook(rt, F);
    }
    // 12/26 17:00 UTC クラウド 関ヶ原（act bot 携帯 1654：崩れの段の討0 のまま五十秒の刻で進んだ。立ったままの写しは百二十秒の打ち切りで進んだ）：
    //   この段で本人の討が0の間は島津は動かない。道に着いた後で組が尽きたら次の組（二度まで）。三百秒たっても討たなければ負け（組を出せず道に着いた時は進む）。
    //   百二十秒を過ぎてから討った時はその場で島津が動く。?k1226kz2=0 で前
    let kzHold = false;
    if (K1226KZ && K1226KZ2 && F.skBlock && F.step === 3 && !F.ending && !rt.over) {
      // 12/31 b10（K1756-119・K1497）：討1 では進まない。本人がこの段で二人討つまで島津は動かない（敵の数と強さは同じ）。?k1756kz2n=0 で前
      // 組が味方の備に詰まる回があるので、百五十秒を過ぎたら一人でよい（討0でしか負けないのは前と同じ）
      const late = rt.t - F.stepT, none = rt.stats.kills - F.k3 < (K1756KZ2N && late <= 150 ? 2 : 1);
      if (!none) { if (late > 120 && !F.kzT) { this.shimazu(rt); return; } }
      else {
        kzHold = true;
        // 12/28 16:05 UTC クラウド 関ヶ原の持ち主 K1228RS（act bot 携帯 1543 の一本：崩れの段 三百秒 討0 の負け。本人は道の曲がり (18,62) の十〜十三m 脇 (15〜32, 42〜60) を往き来して
        //   『道に着いた』（印の十六m 内か道すじの九m 内）にならず、先に出た組が尽きても次の組が来なかった）：先の組を出した後は、道に着いていなくても六十秒を過ぎたら次の組を本人へ出す（二度まで・数と刃は同じ）。?k1228rs=0 で前
        if ((F.kzT || (K1228RS && F.kzTry && rt.t - F.stepT > 60)) && !(F.kzG && !gone(F.kzG) && !(K1227TO && F.kzG.count && kzSpent(F.kzG))) && (F.kzN || 0) < (K1227TO ? 4 : 2)) {
          let q = null;
          for (const r of [28, 36, 20]) { for (let i = 0; i < 12 && !q; i++) { const an = Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6), c = { x: p.x + Math.cos(an) * r, z: p.z + Math.sin(an) * r }; if ((!rt.world || !rt.world.walkable || rt.world.walkable(c.x, c.z) !== false) && !inFrameSpot(rt, c.x, c.z, 1.5)) q = c; } if (q) break; }
          if (q) {
            F.kzN = (F.kzN || 0) + 1;
            F.kzG = rushAt(rt, '落ちていく宇喜多の兵', { x: -16, z: 10 }, UKITA, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], q);
            if (F.kzG) { kzHook(rt, F); rt.say('足軽', 'また来たぞ！　おぬしが止めねば抜かれる！', 3); }
          }
        }
        if (late > 150 && !F.kzWarn) { F.kzWarn = true; rt.say('藤堂高虎', '何をしておる！　槍を振るえ、逃げる敵を討て！', 3.5); }
        if (late > 300) {
          const text = rt.stats.kills > F.k3 ? '持ち場で敵を討ち切れず、島津の退く道を空けた' : '持ち場で一人も討たず、島津の退く道を空けた';
          try { rt.objFail('toyo'); } catch (e) { /* 札が無ければそのまま */ }
          rt.banner(text, ''); rt.tracker.main = false; F.ending = true;
          rt.finish({ failureReason: text, timeUp: true, scriptedEnd: true }, 4);
          return;
        }
      }
    }
    // 12/28 10:30 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1022×2：崩れの段 討1 と討1・足跡 _seki_kz.mjs：逃げ込む組は共通の出所 K1228（bhelp enemyGroupK・kaito 12/27「急に目の前にスポーン禁止。遠くから進軍」）で
    //   本人から百m 余り先 (26,-67) に組まれ、着くまで四十五秒＝本人は道で三十五秒ひとりで立ち、組が来た途端に五十秒の刻が尽きて討2〜3 で島津へ進んだ＝K1497）：
    //   五十秒は「組の誰かが本人の二十m 内へ来た時」から数える（来なければ道に着いてから百秒で今まで通り進む）。?k1228ke=0 で前
    // 12/28 12:40 UTC クラウド 関ヶ原の持ち主（11:58 の [未] の続き・足跡 _seki_kz.mjs：逃げ込む組が本人の百二十七m 後ろで hold のまま九十秒立ち尽くし、本人の討0 で百三十秒余り＝回ごとの揺れの芯）：
    //   崩れの段の逃げ込む組（kzG）だけ、芯が本人の六十m より遠く、十秒で三m も動かない時は、持ち場を本人の所へ書き換えて attack で歩かせる（湧かせない・数と刃は同じ）。?k1228kw=0 で前
    if (K1228KW && F.kzG && F.step === 3 && !F.ending && !gone(F.kzG) && F.kzG.count) {
      const g = F.kzG, c = g.center();
      if (!g._kwT) { g._kwT = rt.t; g._kwP = { x: c.x, z: c.z }; }
      else if (rt.t - g._kwT >= 10) {
        const dNow = Math.hypot(c.x - p.x, c.z - p.z), dWas = Math.hypot(g._kwP.x - p.x, g._kwP.z - p.z);
        //   K1228KT：六十m 内でも、三十m より遠くで十秒に三m も本人へ寄らない時（道の脇の味方と斬り合って止まる）は同じく歩かせ直す
        if (K1228KT ? dNow > 30 && dWas - dNow < 3 && (dNow > 60 || g._kwN || (g.units || []).some((u) => u.alive && u.target && !u.target.isPlayer)) : dNow > 60 && Math.hypot(c.x - g._kwP.x, c.z - g._kwP.z) < 3) {
          g.order = 'attack'; g.dest = null; g.onArrive = null; g.stay = false; g.fixed = false; g._k712Walk = null;
          g.anchor = { x: p.x, z: p.z }; g.seekRange = Math.max(g.seekRange || 0, 45);
          if (rt.player.u.hp > rt.player.u.maxHp * 0.6) g.focus = rt.player.u;
          F.kzW = (F.kzW || 0) + 1;
          if (K1228KN) { g.noEngage = true; g._kwN = true; for (const u of g.units) if (u.alive) { if (u.target && !u.target.isPlayer) { u.target = null; u.moveTo = null; } if (K1228KT && !u.noTarget) { u.noTarget = true; u._kwNT = true; } } }
        }
        g._kwT = rt.t; g._kwP = { x: c.x, z: c.z };
      }
      // K1228KN：歩かせた組は、本人の二十五m 内へ来るまで道の脇の味方と斬り合わない（来たら外す）
      if (g._kwN && Math.hypot(c.x - p.x, c.z - p.z) < 25) kwFree(g);
    }
    if (F.kzG && F.kzG._kwN && (F.step !== 3 || F.ending)) kwFree(F.kzG);
    if (K1228KE && F.kzG && F.kzT && !F.kzE && F.step === 3 && (F.kzG.units || []).some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20)) F.kzE = rt.t;
    // 1/02 クラウド 関ヶ原の持ち主（足跡 kz5 三本・二秒ごと：逃げ込む組の一人だけが先に本人の二十m へ来て五十秒の刻が始まり、組の芯は四十〜七十m に残ったまま刻が切れて
    //   崩れの段の討1・0＋2）：刻は組の二人以上が本人の二十m 内に居る間だけ数える（最初に来てから九十秒で打ち切り・湧かせない・数と刃は同じ）。?k0102kc=0 で前
    if (K0102KC && F.kzE && F.step === 3 && !F.ending && F.kzG && !gone(F.kzG)) { let nb = 0; for (const u of F.kzG.units || []) if (u.alive && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20 && ++nb >= 2) break; if (nb >= 2) F.kzC = (F.kzC || 0) + (dt || 0); }
    const kzLeft = K1228KE ? (F.kzE ? (K0102KC ? (F.kzC || 0) < 50 && rt.t - F.kzE < 90 : rt.t - F.kzE < 50) : rt.t - F.kzT < 100) : rt.t - F.kzT < 50;
    if (F.skBlock && F.step === 3 && !F.ending && !kzHold && (K1226KZ && F.kzT ? !(F.kzG && !gone(F.kzG) && rt.stats.kills - F.kzK < 4 && kzLeft) : atRoad)) {
      rt.say('藤堂高虎', '島津が来るぞ！　この道を通すな', 3);
      this.shimazu(rt);
    }
    // 11/21 05:40 クラウド 持ち主（K493・K564 重さ）：描かずの数え（十秒ごと）で生きた本物の兵が段1 の間 262・253・252・268（70〜190秒・上限 250）。
    //   道の始めの行軍の列（飾りの味方十八人・march_open.js）が戦の終わりまで陣の後ろに立ち続けていた。段1からは、列の誰もが本人の七十m の外なら外す（k06 関ヶ原・真田丸と同じ手）
    // 11/21 16:40 クラウド 持ち主（K564 落ちない）：携帯の見なし・記憶4GB（?mem=4・予算205）の描かずの数えで、段1 の 80〜260秒に本物の兵が 206〜259。
    //   予算を越えた間だけ、逃げて五十m より遠い名の無い兵と、カメラに写らず二十五m より遠い行軍の列の者を外し、残りは戻せる隊を遠くの姿へ（前線の斬り合いは触らない）
    // 11/28 18:55 UTC クラウド sekigahara 持ち主（K564）：mem_budget 240 --mobile（記憶の分からない iPhone）で本物の兵の山 272（190秒・段A・上限250）。
    //   この間引きが MEM_BUDGET.real のある時だけで、百七十m 先の桃配山の旗本・本陣の二十七人が残っていた。予算が無くても上限（250）で回す（天王寺・岡山と同じ）
    // 11/28 20:50 UTC クラウド 関ヶ原の持ち主（K564）：一コマずつの数え（_k06_capsrc 240 --mobile）で上限越え 191/4798コマ・山 267（144秒・段A の新手）・続けて最長40コマ＝この数えの二秒の間。数えを半秒ごとに
    if ((F._budT = (F._budT || 0) - dt) <= 0) {
      F._budT = 0.5;
      let over = -realCapOf(rt.def);
      for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) over++;
      if (over > 0) {
        const cam = rt.camera; let seen = () => false;
        if (cam && cam.projectionMatrix) { cam.updateMatrixWorld(); _fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_fm); seen = (u) => { _fv.set(u.pos.x, (u.pos.y || 0) + 1, u.pos.z); return _fr.containsPoint(_fv); }; }
        const d = (u) => Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
        const run = rt.army.units.filter((u) => u.alive && !u.gone && u.fleeing && !u.name && !u.isPlayer && !u.isSub && d(u) > 50);
        const col = F.marchG ? (F.marchG.units || []).filter((u) => u.alive && !u.gone && !u.name && d(u) > 25 && !seen(u)) : [];
        // 11/22 K564：戻せる隊は noFake で戻す先が無い。桃配山の旗本と本陣の兵（名の無い者・家康は残す）は本人から百五十m 超・カメラの外なら外す（筋書きで本人は桃配山へ行かない）
        const gu = (F.ieGuard || []).flatMap((g) => (g.units || []).filter((u) => u.alive && !u.gone && !u.name && !u.isPlayer && d(u) > 150 && (!seen(u) || d(u) > 165))).sort((a, b) => d(b) - d(a));
        // 11/28 18:58 UTC クラウド sekigahara 持ち主（K564）：本人が東を向くと桃配山の旗本がカメラに入り、外せずに山 265 のまま。百六十五m より遠い者（携帯の画面で四 px ほど）は写っていても遠い順に外す
        for (const u of [...run.sort((a, b) => d(b) - d(a)), ...col.sort((a, b) => d(b) - d(a)), ...gu]) { if (over <= 0) break; try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }
        // 11/28 20:55 UTC クラウド 関ヶ原の持ち主（K564）：山 267 の時、本人から七十m 外で斬り合わない名の無い兵が七十八人（c100-x 48・d>-x 30）残っていた。
        //   本人とカメラから百m 外で、組の誰も斬り合っていない組の名の無い兵を遠い順に外す（将・旗持ち・馬・将の供・keepReal は残す。一組六人は残す＝筋書きの組は消えない。k06 の shedFar と同じ手）
        if (over > 0) {
          const cp = cam && cam.position, cand = [];
          for (const h of rt.army.groups) {
            if (h.isPlayerSquad || !h.units) continue;
            const hs = h.units.filter((u) => u.alive && !u.gone);
            if (hs.length <= 6 || hs.some((u) => u.atk || (u.target && u.target.alive))) continue;
            let left = hs.length;
            for (const u of hs) {
              if (left <= 6) break;
              if (u.name || u.isPlayer || u.isSub || u.invuln || u.mounted || u.stdHeld || u.isStandard || u.keepReal || u.type === 'busho' || u.officerGuard?.alive) continue;
              if (d(u) < 100 || (cp && Math.hypot(u.pos.x - cp.x, u.pos.z - cp.z) < 100)) continue;
              cand.push(u); left--;
            }
          }
          for (const u of cand.sort((a, b) => d(b) - d(a))) { if (over <= 0) break; try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ } }
        }
        if (over > 0) KIT.freeRoom(rt, over);
      }
    }
    if (K1223YS && (F.step || 0) >= 3 && !F.ending && (F._ysT = (F._ysT || 0) - dt) <= 0) {
      F._ysT = 2;
      const cam = rt.camera; let seen = () => false;
      if (cam && cam.projectionMatrix) { cam.updateMatrixWorld(); _fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_fm); seen = (u) => { _fv.set(u.pos.x, (u.pos.y || 0) + 1, u.pos.z); return _fr.containsPoint(_fv); }; }
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.isPlayer || u.team === rt.player.u.team || !u.name || !u.invuln || !(u.fleeing || u.group?.routed)) continue;
        const o = UX(u)._ysAt;
        if (!o) { UX(u)._ysAt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        // 12/25 04:15 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 0401-1 足跡：崩れの段 691〜813秒、退く『明石全登の手』（討てない将）が陣の跡 (-97,60) で
        //   毎秒半m ほど揺れ続けて二秒ごとの一m の見張りを毎度すり抜け、本人も百二十秒そこを離れず島津の段は打ち切りで始まり〔失〕）：揺れでなく、十秒で四m 進まない時も外す。?k1225ys=0 で前
        if (Math.hypot(u.pos.x - o.x, u.pos.z - o.z) >= (K1225YS ? 4 : 1)) { o.x = u.pos.x; o.z = u.pos.z; o.t = rt.t; continue; }
        if (rt.t - o.t < (K1225YS ? 10 : 6)) continue;
        u.noTarget = true;
        if (!seen(u)) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
      }
    }
    const mg = F.marchG;
    if (mg && !F._mgOff && (F.step || 0) >= 1 && rt.player.u.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
      F._mgT = 1;
      const us = (mg.units || []).filter((u) => u.alive && !u.gone);
      if (!us.length) F._mgOff = true;
      else if (!us.some((u) => Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 70)) { goneHidden(rt, us); F._mgOff = true; }
      // 列は着いた所（陣の後ろ）が本人の斬り合いの五〜三十m 内で、敵が五十人寄っても槍を構えて立つだけだった（noAI・aggro 0）。
      //   着いた後に敵が十五m 内へ来たら、ふつうの味方の備として戦わせる（立ち尽くす人形を消し、討たれた分だけ数も減る）
      else if (mg._marchDone && !F._mgWake) {
        const c = mg.center?.();
        if (c && rt.army.units.some((u) => u.alive && u.team !== mg.team && !u.isStruct && !u.fleeing && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 15)) {
          F._mgWake = true;
          mg.noAI = false; mg.fixed = false; mg.aggro = 9; delete mg.seekRange; mg.noRing = false; mg.arriveNoncombat = false; mg.order = 'hold'; mg.formation = 'yari';
          for (const u of us) { u.noTarget = false; u.aiT = 0; }
        }
      }
    }
    // 12/05 03:45 UTC クラウド 関ヶ原の持ち主：描かずの足跡で、崩れ〜島津の段（600〜720秒）に藤堂高虎の手が高虎と供一人だけになり、
    //   逃げる戸田の鉄砲を追って本人から九十m 西の大谷の陣の跡（-88,90）まで、大将が一人で深入りしていた（bot の「敵を前に止まった」の元）。
    //   手が三人以下の間は、高虎を一番近い藤堂の二陣・京極・寺沢の手（四人以上）の横へ寄せて一緒に動く（数・強さは同じ）
    if ((F.step || 0) >= 2 && !F.ending && F.todo && (F._tdT = (F._tdT || 0) - dt) <= 0) {
      F._tdT = 1;
      const tu = (F.todo.units || []).filter((u) => u.alive && !u.gone);
      const lead = tu.find((u) => u.name === '藤堂高虎');
      // 12/05 11:05 UTC クラウド 関ヶ原の持ち主（act bot --mobile 1056・627〜647秒 島津の段「藤堂高虎の手 n=5 attack 着いて待つ」(14,61)）：五人の手も的無しで立った→六人まで同じく寄せる
      if (lead && tu.length <= 6) {
        let best = null, bd = 1e9;
        for (const g of [F.todo2, F.kyo, F.tera]) {
          if (!g || g.routed || (g.units || []).filter((u) => u.alive && !u.gone).length < 4) continue;
          const c = g.center(), dd = Math.hypot(c.x - lead.pos.x, c.z - lead.pos.z);
          if (dd < bd) { bd = dd; best = c; }
        }
        // 12/05 07:50 UTC クラウド 関ヶ原の持ち主（act bot --mobile 0722・612秒「藤堂高虎の手 n=1 着いて待つ」(-6,56)）：二十二m 内に備がいる時は寄せず、attack・的無しのまま立った→的が無ければ同じく持ち場に付ける
        const idle = !tu.some((u) => u.target && u.target.alive);
        if (best && (bd > 22 || (idle && F.todo.order === 'attack'))) { F.todo.order = 'hold'; F.todo.anchor = { x: best.x + 5, z: best.z }; F.todo.aggro = K1225SJ && F.step === 4 ? 20 : 8; delete F.todo.seekRange; for (const u of tu) if (u.target && Math.hypot(u.target.pos.x - best.x, u.target.pos.z - best.z) > 30) { u.target = null; u.aiT = 0; } }
      }
    }
    // 12/05 04:30 UTC クラウド 関ヶ原の持ち主：act bot --mobile（0421）の崩れ〜島津の段（582・587秒）に、討ち減らされて一人だけ残った
    //   『京極の新手』『藤堂の新手』が大谷の陣の跡（-61,64）で attack のまま的も無く「着いて待つ」で立ち尽くした。
    //   段3から後は二秒ごとに、二人以下に減った味方の新手を一番近い四人以上の味方の備の横へ寄せて一緒に動く（数・強さは同じ。高虎の寄せと同じ形）
    // 12/05 09:05 UTC：寝返りの段（段2）から回す。段2 は下の「三〜六人の新手」の寄せだけ（act bot 0856-2・526秒 京極の新手 n=6 move 行き先無し）
    // 12/05 09:40 UTC：本戦の段（段1）から回す。段1 は新手でない一〜四人の備の寄せだけ（act bot 0923・411〜486秒 寺沢広高の手 n=3 attack・的無しで「着いて待つ」、0923-2・567秒 n=2 move 行き先無し）
    if ((F.step || 0) >= 1 && !F.ending && (F._frJoinT = (F._frJoinT || 0) - dt) <= 0) {
      F._frJoinT = 2;
      const s3 = F.step >= 3, s1 = F.step === 1;
      // 12/05 05:00 UTC クラウド 関ヶ原の持ち主（act bot --mobile 0448・653〜713秒「小早川秀秋の兵 attack 行き先無し」(-86,66)×2）：
      //   崩れた大谷の陣へ追い込んだ小早川・脇坂の兵は、大谷方が散った後も attack のまま的も無く陣の跡に立っていた。
      //   的の無い間は陣の跡を押さえる持ち場（hold・西の伊吹山の方を向く）に付け、近づく敵には今の aggro で掛かる（数・強さは同じ）
      for (const g of s3 ? [F.kobaG, F.w4] : []) {
        if (!g || g.routed || !g.count || g.order !== 'attack' || !g.anchor) continue;
        if (g.units.some((u) => u.alive && u.target && u.target.alive)) continue;
        g.order = 'hold'; g.anchor = { ...g.anchor }; g.focus = null; g.facing = -Math.PI / 2; delete g.seekRange;
      }
      const pt = rt.player && rt.player.u ? rt.player.u.team : 0;
      const big = rt.army.groups.filter((g) => g.team === pt && !g.routed && g.count >= 4);
      const sj4 = K1225SJ && F.step === 4;
      const keepSj = (u) => sj4 && u.target && u.target.alive && !u.target.fleeing && u.target.team !== pt && u.target.group && u.target.group.faction === 'shimazu' && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 20;
      for (const g of rt.army.groups) {
        // 12/05 09:00 UTC：新手でない備は四人まで（act bot 0845・592〜617秒 寺沢広高の手 n=3〜4 が attack・的無しで「着いて待つ」）
        const isNew = /の新手$/.test(g.name || ''), newSmall = isNew && g.count <= 2;
        if (g.team !== pt || g.routed || !g.count || g.count > (isNew ? 6 : 4) || (s1 && isNew)) continue;
        // 12/05 10:45 UTC クラウド 関ヶ原の持ち主（act bot --mobile 1029・551〜582秒「寺沢広高の手 n=1 move 行き先無し」「京極高知の手 n=1 move 行き先無し」「京極の新手 n=1 attack 行き先無し」）：
        //   一・二人に討ち減らされた備は、近い備の号令を写しても行き先の無い move のまま立ち、新手は寝返りの段では寄せの外だった。
        //   一・二人の残りは、筋書きで動かす組・本人の組・高虎の手・井伊を除き、六秒一m も動かない時に一番近い四人以上の味方の備へ加わる（人数・強さは同じ。崩れた備の生き残りが隣の備に付く形）
        if (g.count <= 2 && !(g.noAI || g.keepMoveOrder || g.fixed || g.stay || g.campGuard || g === F.ii || g === F.todo || g.isPlayerSquad || g.units.some((u) => u.isPlayer || u.invuln || (rt.squad && rt.squad.includes(u))))) {
          const c1 = g.center(), m = g._smJ;
          if (!m || Math.hypot(c1.x - m.x, c1.z - m.z) >= 1) { g._smJ = { x: c1.x, z: c1.z, t: rt.t }; continue; }
          if (rt.t - m.t < 6) continue;
          g._smJ = { x: c1.x, z: c1.z, t: rt.t };
          if (g.units.some((u) => u.alive && u.target && u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6)) continue;
          let h = null, hd = 1e9;
          for (const q of big) { if (q === g || q.noAI || q.isPlayerSquad || q.count < 4) continue; const c = q.center(), dd = Math.hypot(c.x - c1.x, c.z - c1.z); if (dd < hd) { hd = dd; h = q; } }
          if (!h) continue;
          const take = g.units.filter((u) => u.alive && !u.gone && !u.fleeing);
          for (const u of take) {
            g.units.splice(g.units.indexOf(u), 1);
            u.group = h; u.slot = h.units.length; h.units.push(u);
            u.target = null; u.atk = null; u.moveTo = null; u.aiT = 0;
          }
          for (let i = 0; i < g.units.length; i++) g.units[i].slot = i;
          g.initial = Math.max(0, (g.initial || 0) - take.length); h.initial = (h.initial || 0) + take.length;
          continue;
        }
        // 12/05 08:40 UTC クラウド 関ヶ原の持ち主（act bot --mobile 0829・567〜572秒「寺沢広高の手 n=2 敵が遠く歩けず」「藤堂の二陣 n=1 敵が遠く歩けず」）：
        //   新手でない備も、崩れの段で一・二人に討ち減らされると、行き先を持ったまま六秒一m も動かず立ち尽くした。
        //   新手でない備は、筋書きで動かす組（noAI・keepMoveOrder・fixed・stay）と本人の組を除き、六秒一m も動かない時だけ同じく近い備へ寄せる（数・強さは同じ）
        if (!newSmall) {
          if (g.noAI || g.keepMoveOrder || g.fixed || g.stay || g.campGuard || g === F.ii || g === F.todo || g.units.some((u) => u.isPlayer || (rt.squad && rt.squad.includes(u)))) continue;
          const c1 = g.center(), m = g._smJ;
          if (!m || Math.hypot(c1.x - m.x, c1.z - m.z) >= 1) { g._smJ = { x: c1.x, z: c1.z, t: rt.t }; continue; }
          if (rt.t - m.t < 6) continue;
          g._smJ = { x: c1.x, z: c1.z, t: rt.t };
          if (g.units.some((u) => u.alive && u.target && u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6)) continue;
          //   持ち場（hold）へ付けると、敵の二十五m 内で「持ち場で待つ」のまま立った（act bot 0834-3・541〜577秒）。一番近い備の号令・持ち場・狙いを写して一緒に動く
          let h = null, hd = 1e9;
          for (const q of big) { if (q === g || q.noAI) continue; const c = q.center(), dd = Math.hypot(c.x - c1.x, c.z - c1.z); if (dd < hd) { hd = dd; h = q; } }
          if (!h) continue;
          const hc = h.center();
          g.order = h.order === 'hold' || h.order === 'yari' ? 'attack' : h.order; g.anchor = { x: hc.x + 3, z: hc.z + 2 }; g.focus = h.focus || null; g.dest = h.dest ? { ...h.dest } : null; g.aggro = Math.max(g.aggro || 0, h.aggro || 8, 12); g.seekRange = Math.max(h.seekRange || 0, 60); g.formation = null;
          for (const u of g.units) if (u.alive && !(u.target && u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6)) { u.target = null; u.moveTo = null; u.aiT = 0; }
          continue;
        }
        if (g.units.some((u) => u.alive && u.target && u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6)) continue;
        const c0 = g.center(); let best = null, bd = 1e9;
        for (const h of big) { if (h === g) continue; const c = h.center(), dd = Math.hypot(c.x - c0.x, c.z - c0.z); if (dd < bd) { bd = dd; best = c; } }
        // 12/05 08:05 UTC（act bot 0728・602/617秒「京極の新手 n=1 着いて待つ」）：八m 内に備がいる時も attack・的無しで立った→その場の持ち場に付ける
        // 12/12 06:00 UTC クラウド 関ヶ原の持ち主（act bot --mobile 0542・713秒 島津の段「京極の新手 6人が (-97,58) で一点に重なる・attack・行き先無・散らし 無」★★）：
        //   八m 内に備がいる時は、遠く（六m より先）の的を持ったままの兵が一人でもいると attack のまま残り、考えを間引いた兵は歩かず重なった。
        //   六m 内で斬り結ぶ者がいなければ遠くの的を放して持ち場に付ける（持ち場の重なりは共通の散らしが解く・数と強さは同じ）。?k1212kyo=0 で前
        if (!best || bd < 8) {
          const busy = K1212KYO_OFF ? g.units.some((u) => u.alive && u.target && u.target.alive) : false;
          if (best && g.order === 'attack' && !busy) { g.order = 'hold'; g.anchor = { x: c0.x, z: c0.z }; g.aggro = sj4 ? 20 : 8; g.focus = null; if (!K1212KYO_OFF) for (const u of g.units) if (u.target && !keepSj(u)) { u.target = null; u.aiT = 0; } }
          continue;
        }
        g.order = 'hold'; g.anchor = { x: best.x + 4, z: best.z + 3 }; g.aggro = sj4 ? 20 : 8; g.focus = null;
        for (const u of g.units) if (u.target && !(u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6) && !keepSj(u)) { u.target = null; u.aiT = 0; }
      }
    }
    // 11/18 クラウド持ち主（act bot 860秒 達成・本人の討ち取り12／味方96「斬り合う相手が少なくて退屈」）：
    //   本人から二十五歩より遠い味方の隊は刃を半分に（遠くで先に討ち切らず、本人の行く先に斬り合う相手を残す。木津川口と同じ）。
    //   本人のそばの隊・本人の組・敵の数と強さは同じ。島津の退き口（段4〜）と、本人の命が半分を切った間は元の刃に戻す（act bot 749秒に豊久の殿で倒れた）
    if ((F.farT = (F.farT || 0) - dt) <= 0) {
      F.farT = 1;
      for (const g of F.rush || []) if (g.focus && (!rt.player.u.alive || rt.player.u.hp < rt.player.u.maxHp * 0.6 || g.routed)) { g.focus = null; g._staRest = false; for (const u of g.units) if (u.target === rt.player.u) { u.target = null; u.aiT = 0; } }
      // 11/18 19:40 クラウド 持ち主：描かずの足跡で、押し合い〜島津の段の本人の気力が 1〜30 のまま（六m 内に敵2〜21人・突き0）。
      //   本人を的にした組が、息を整えに味方の後ろへ下がる本人をどこまでも追い、気力が戻らなかった。気力が二割を切った間は的を外して
      //   そばの藤堂の兵と斬り合わせ、五割半まで戻ったら、また本人を的にする（数・傷の重さは同じ。命六割で放すのも同じ）
      const PL = rt.player, winded = PL.sta < PL.maxSta * 0.22, fresh = PL.sta > PL.maxSta * 0.55;
      for (const g of F.rush || []) {
        if (g.focus && winded) { g.focus = null; g.focusMeFirst = false; g._staRest = true; for (const u of g.units) if (u.target === PL.u) { u.target = null; u.aiT = 0; } }
        else if (g._staRest && fresh && !g.routed && g.count && PL.u.alive && PL.u.hp >= PL.u.maxHp * 0.6) { g._staRest = false; g.focus = PL.u; g.focusMeFirst = true; }
      }
      const me = rt.player.u.team, pu = rt.player.u, half = !F.ending && (F.step || 0) < 4 && pu.hp > pu.maxHp * 0.5;
      for (const g of rt.army.groups) {
        if (g.team !== me || g.isPlayerSquad || g.routed || !g.count) continue;
        if (g._skDm === undefined) g._skDm = g.dmgMult ?? 1;
        const c = g.center();
        g.dmgMult = half && c && Math.hypot(c.x - p.x, c.z - p.z) > 25 ? g._skDm * 0.5 : g._skDm;
      }
    }
    // 朝霧：はじめは一町先も見えず、しだいに晴れる（world の霧の距離を上から書きかえる）
    // 霧は時とともに晴れる。隊を倒した速さで天気を早送りしない。
    const ft = rt.t;
    F.fog = ft < FOG_T0 ? 1 : Math.max(0, 1 - (ft - FOG_T0) / (FOG_T1 - FOG_T0));
    if (F.fog > 0) {
      const f = rt.scene.fog, k = F.fog;
      // 手前は乳白に沈め、奥の旗の列（80〜110m）は濃さの違う影として層で透かす
      f.near = Math.min(f.near, lerp(40, 0, k));
      f.far = Math.min(f.far, lerp(230, 112, k));
      if (!F.fogCol) F.fogCol = f.color.clone();
      if (rt.world.dayClock) F.fogCol.copy(rt.world.look.fog);
      f.color.copy(F.fogCol).lerp(MIST, k);
      // 空と遠くの山も霧に沈める（霧の上に青空が抜けて見えないように）
      const W = rt.world, U = W.skyMat && W.skyMat.uniforms;
      if (U && U.top && U.bottom) {
        if (!F.skyCol) F.skyCol = { top: U.top.value.clone(), bottom: U.bottom.value.clone() };
        if (W.dayClock) { F.skyCol.top.copy(W.look.top); F.skyCol.bottom.copy(W.look.fog); }
        U.top.value.copy(F.skyCol.top).lerp(MIST, k * 0.9);
        U.bottom.value.copy(F.skyCol.bottom).lerp(MIST, k);
      }
      if (W.mountU) { W.mountU.mist.value = Math.max(W.mountU.mist.value, k); W.mountU.hazeCol.value.copy(f.color); }
      for (const m of (W.mountains && W.mountains.children) || []) if (m.material.uniforms && m.material.uniforms.haze) m.material.uniforms.haze.value = Math.max(m.material.uniforms.haze.value, k);
    } else if (F.fogCol && !F.fogClear) {
      F.fogClear = true;
      rt.scene.fog.color.copy(F.fogCol);
      const U = rt.world.skyMat && rt.world.skyMat.uniforms;
      if (U && F.skyCol) { U.top.value.copy(F.skyCol.top); U.bottom.value.copy(F.skyCol.bottom); }
      rt.banner('霧が晴れた', '関ヶ原の全体が見える');
      if (!F.strayed) rt.objDone('stay');
      rt.say('足軽', '霧が晴れた……！　見ろ、山という山に旗が並んでおる', 3.5);
    }
    KIT.backTick(rt);
    // 12/05 クラウド 関ヶ原の持ち主（⑥の写真 330・600秒 874×402）：霧の中の新手・大谷の押し返し・寝返りの段で討ち尽くされた小さな組の隊旗が、
    //   本人の二十五m 内に十二〜十三枚、地に伏せた黒い長い板（家紋つき・三〜五m）のまま戦の終わりまで残った（battle.js は百五十m より遠い物だけ下ろす）。
    //   拾う者のいない組の倒れた隊旗は、倒れて三十秒で場から下ろす（生きた者のいる組の旗は今まで通り拾い直す）
    F._stdT = (F._stdT || 0) - dt;
    if (F._stdT <= 0) {
      F._stdT = 2;
      for (const g of rt.army.groups) {
        if (!g.stds || !g.stds.length || g.hasLive?.()) continue;
        for (let i = g.stds.length - 1; i >= 0; i--) { const s = g.stds[i], d = s.userData.std; if (d && d.down && d.downT > 30) { s.parent?.remove(s); g.stds.splice(i, 1); } }
      }
    }
    if (F.ending) return;
    // 霧の間、藤堂の旗から離れたか
    // 12/05 クラウド 関ヶ原の持ち主：始めの進軍（march_open.js の自動の道）で本人は高虎から七十七m 後ろに出る。立つだけ・歩きの遅い本人は
    //   開戦（52秒）にまだ高虎の三十四〜四十m 外にいて、開戦四秒で「霧の中で持ち場を離れた」の叱りと任務の失敗が必ず出ていた（描かずの通し）。
    //   一度でも旗の二十四m 内へ着いてから離れた時だけ数える（着く前は離れたのでなく、まだ来ていない）
    if (!F.metTodo && Math.hypot(p.x - F.todoU.pos.x, p.z - F.todoU.pos.z) <= 24) F.metTodo = true;
    if (F.step >= 1 && F.fog > 0.25 && !F.strayed && F.metTodo) {
      const d = Math.hypot(p.x - F.todoU.pos.x, p.z - F.todoU.pos.z);
      F.strayT = d > 24 ? (F.strayT || 0) + dt : 0;
      if (F.strayT > 4) {
        F.strayed = true;
        rt.violation('霧の中で持ち場を離れた', ['藤堂高虎', '戻れ！　霧の中ではぐれるなと申したはずじゃ！']);
        rt.objFail('stay');
      }
    }
    volleyTick(rt, dt, F.vol);
    // 霧が晴れてから寝返りまで：北の野の戦況が使番で次々に届く。西軍が強く、東軍は押し切れない（kaito 11/9 の前半の不安）
    if (F.step === 1 && F.fog <= 0) {
      const BARK = [[20, '伝令', '福島正則殿、宇喜多勢と押し合うも、宇喜多勢、崩れませぬ！'], [55, '伝令', '笹尾山の石田勢、なお健在！　島左近が黒田・田中の手を押し返しております！'],
        [35, '伝令', '黒田の手の先頭に白い指物の者が一人！　内府様が「何者ぞ」と問われ、黒田の白石荘兵衛と聞いて「比類なし」と仰せられました！'],   // 12/12 JPjoy：関原軍記大成（docs/books/sekigahara_ireta.md）
        [45, '藤堂の侍', '黒田甲斐守殿は、強者十五人に「首を取っても手柄にせぬ。わしから離れるな」と言い渡したそうな。狙いは石田一人よ'],   // 12/12 JPjoy：関原軍記大成 黒田の十五人
        [65, '伝令', '黒田の後藤又兵衛殿、石田の大橋掃部と十文字槍で突き合い、首を取りました！'],   // 12/12 JPjoy：関原軍記大成
        [75, '伝令', '黒田の鉄砲衆が横の丘から撃ちかけ、島左近、倒れました！　石田の前が揺れております！'],   // 11/21 クラウド 持ち主（K494 名場面：島左近が黒田の鉄砲に倒れる。docs/events/sekigahara.md）
        [95, '藤堂の侍', '南宮山の毛利勢は、なお動かず。……あの大軍が下りてくれば、こちらが挟まれる'], [115, '藤堂高虎', '脇坂・朽木・小川・赤座とは、とうに話がついておる。……なのに、まだ一人も動かぬ'],
        [125, '足軽', '笹尾山に狼煙が上がった！　石田が南宮山と松尾山へ「かかれ」と合図しておるぞ'],   // 12/05 20:40 UTC クラウド 持ち主（K494 名場面：三成の狼煙に毛利・小早川が応じない・通説）
        [135, '足軽', '小早川は何をしておる。山の上から見ておるだけじゃ'],
        [145, '藤堂高虎', 'うろたえるな。約束の者が動かずとも、今日は皆、死番と心得よ'],   // 12/11 JPjoy：大乱関ヶ原（docs/books/sekigahara_manga_1211.md）藤堂が静観する四家を見て兵を締める
        [150, '藤堂の侍', '黒田の足軽頭の菅六之助は、朝鮮で毒矢を顔に受けた傷が今も膿む。名を出せば子が泣き止むというが、殿はその飲み残しの盃を平気で呑まれるそうな'],   // 12/12 JPjoy：関原軍記大成 菅六之助
        [155, '足軽', '霧で敵も味方も分からぬ……足もとが田でなく畠なのが救いじゃ'],   // K355（11/17 クラウド k365-26）：大乱関ヶ原6巻（藤堂が付けた寝返りの約束が静まる・関ヶ原は畠）を自分の言葉で
        [175, '伝令', '宇喜多勢、福島殿の手を押し戻しました！　福島殿の旗が下がっております！'], [195, '伝令', '南宮山の毛利宰相殿は「兵に弁当を使わせておる」とて、なお下りませぬ！　前の吉川広家殿が道を塞いでおるとか'],   // 同（K494 名場面：宰相殿の空弁当・通説）
        [215, '藤堂高虎', '……動かぬな、松尾山は。このままでは、西軍に押し切られるぞ'],
        [228, '伝令', '内府様、指を噛んで「小倅めに謀られたか」と口惜しがっておられまする！'],   // 12/12 JPjoy：関原軍記大成（軍記も一説として記す）
        [238, '伝令', '大谷刑部殿、輿の上から下知し、我らの前を三度押し返しております！'],   // K494 名場面：病の大谷吉継が輿の上から指図する
        [262, '伝令', '桃配山からは戦が見えぬとて、内府様、南蛮胴を着けて陣を前へ進められまする！'], [312, '伝令', '大谷勢、動かず崩れず！　石田勢も、なお健在！']];   // 12/11 JPjoy：大乱関ヶ原＝桃配山は戦場から三キロで見えず、家康は南蛮胴で前へ出る（陣場野へ陣を移す・通説）
      const at = rt.t - FOG_T1;
      // 12/05 20:55 UTC クラウド 関ヶ原の持ち主（K494 名場面・字に頼らず絵で）：石田の狼煙の台詞（125秒）の少し前から、笹尾山の石田の陣に黒い煙の柱が上がり、八十秒ほどで薄れる（北条の狼煙の柱を使い回し・十枚の板・材質一つ）
      if (at >= 121 && !F.noro) { try { F.noro = smokeColumn(rt, -114, -100, rt.world.heightAt(-114, -100) + 2, 55, 3); F.noroT = 0; } catch (e) { F.noro = { dead: true }; } }
      F.barkI = F.barkI || 0;
      while (F.barkI < BARK.length && at >= BARK[F.barkI][0]) { const b = BARK[F.barkI++]; rt.say(b[1], b[2], 4); }
    }
    if (F.noro && !F.noro.dead) {   // 笹尾山の狼煙：十秒で立ち、六十秒保ち、二十秒で薄れて消す
      F.noroT += dt; const k = F.noroT;
      F.noro.a = k < 10 ? k / 10 : (k < 70 ? 1 : Math.max(0, 1 - (k - 70) / 20));
      smokeTick(F.noro, dt, rt.camera && rt.camera.position);
      if (k > 92) { for (const q of F.noro.list) { rt.scene.remove(q.s); } F.noro.mat.dispose(); F.noro = { dead: true }; }
    }
    // 12/19 k1219hf：持ち場の段で、段の寄せの生きた兵の二十五m 内に動くか刃を振って居た秒（上の hold の didMission が見る）
    if (K1219HF && F.dp?.cur?.s?.kind === 'hold' && F.dp.cur.groups?.length) {
      const C = F.dp.cur, ip = rt._idleP;
      if (!ip || rt.t - ip.t < 20 || rt.player.u.swing) {
        let hit = false;
        for (const g of C.groups) { if (!g || !g.count || g.routed) continue; for (const u of g.units) if (u.alive && !u.gone && Math.abs(u.pos.x - p.x) < 25 && Math.abs(u.pos.z - p.z) < 25 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25) { hit = true; break; } if (hit) break; }
        // 12/20 05:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0433-2・391秒〔任務失敗〕討1）：段A で本人は旗の七十m 西 (-85,60) へ出て大谷方と斬り結んでいたが、相手が前の段の残りの組で
        //   段の寄せの組でなく、守る秒に数えられず負けた。旗の百二十m 内で、崩れていない大谷方の兵（段の寄せに限らず）の二十五m 内に動くか刃を振って居た秒も数える。?k1220hx=0 で前
        if (!hit && K1220HX && C.at && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 120) {
          const pt = rt.player.u.team;
          for (const g of rt.army.groups) { if (!g.count || g.routed || g.team === pt || g.peaceful) continue; const c = g.center && g.center(); if (!c || Math.hypot(c.x - p.x, c.z - p.z) > 60) continue; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25) { hit = true; break; } if (hit) break; }
        }
        if (hit) C._hf = (C._hf || 0) + dt;
      }
      // 12/20 05:00 UTC クラウド 関ヶ原の持ち主（足跡 px_front.js＝持ち場の寄せは K712 で旗の二百十m 西に立ち、K781 のまとめで出所に二十四秒まで hold のまま待ってから歩き出し、
      //   本人は旗の下で敵0 のまま五十〜百三十秒立った）：この戦の持ち場の段の寄せは波のまとめで待たせない（k781solo・数・強さ・出所は同じ）。?k1220hx=0 で前
      if (K1220HX) for (const g of C.groups) if (g && !g.k781solo) g.k781solo = true;
      // 12/20 05:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0523 の足跡 px_front.js＝段A の寄せは旗の百八十〜二百十m 西に立ち、
      //   前へ出た藤堂の二の備 (-80,60)・藤堂の新手 (-87,67) と旗の九十〜百三十m 西でぶつかって止まり、旗 (-12,52) へ一度も来なかった）：
      //   持ち場の段の間、藤堂の手（二陣・新手・京極・寺沢）が旗から三十五m より西へ出ていて、すぐそばに斬り結ぶ敵が無ければ、旗の脇（十二m 内）の hold に戻す
      //   （味方は旗の脇で受け、寄せは旗で本人と藤堂の手にぶつかる）。数・強さ・刃は同じ。二秒に一度。?k1220tb=0 で前
      if (K1220TB && C.at && !(F._tbT > rt.t - 2)) {
        F._tbT = rt.t;
        const at = C.at, pt = rt.player.u.team;
        const mine = [F.todo2, F.kyo, F.tera, ...rt.army.groups.filter((x) => x.team === pt && (x.name === '藤堂の新手' || x.name === '京極の新手'))];
        let k = 0;
        for (const g of new Set(mine)) {
          if (!g || !g.count || g.routed || g.k1212rear) continue;
          const c = g.center && g.center(); if (!c || c.x > at.x - 35) continue;
          if (g.units.some((u) => u.alive && u.target && u.target.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4)) continue;
          const to = { x: at.x - 6 + (k % 2) * 4, z: at.z + (k++ % 3 - 1) * 9 };
          g.order = 'move'; g.dest = to; g.noAI = false; g.focus = null; g.speed = Math.max(g.speed || 0, 3.4);
          for (const u of g.units) if (u.alive) u.target = null;
          g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...to }; gg.aggro = 12; gg.formation = 'yari'; gg.facing = -Math.PI / 2; };
        }
      }
      // 12/19 21:05 UTC クラウド 関ヶ原の持ち主（act bot 携帯 2036・391秒〔任務失敗〕「持ち場の務めを果たせず」命100・討2）：段A の持ち場（藤堂の旗）で、本人は旗の下に
      //   百三十秒立ったのに段の寄せが一人も二十五m 内に来なかった。足跡（三秒ごと）では寄せは西の端の群れ (-224,87) から出て百五十m 余り歩き、旗の七十〜百m 西
      //   (-100,65) で藤堂・京極の兵と斬り合って崩れ、旗まで届かない（三本とも同じ）。本人が持ち場の輪（r＋30m）に居て、段の寄せが二十五m 内に居ない秒が十二秒を越えたら、
      //   斬り掛かっている寄せの組（attack・三人以上・崩れていない）の一番近い一つが本人を的にして旗へ押し寄せる（rushAt と同じ的・命六割で放す）。数・強さ・刃は同じ。?k1219hp=0 で前
      if (K1219HP) {
        const P = rt.player.u, at = C.at;
        const inRing = P.alive && at && Math.hypot(p.x - at.x, p.z - at.z) < (C.botRadius || 14) + 30;
        let near = false;
        for (const g of C.groups) { if (!g || !g.count || g.routed) continue; for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25) { near = true; break; } if (near) break; }
        C._hpLone = inRing && !near ? (C._hpLone || 0) + dt : 0;
        const weak = !P.alive || P.hp < P.maxHp * 0.6;
        for (const g of C.groups) if (g && g._hpPull && (weak || g.routed || !g.count)) { g._hpPull = false; if (g.focus === P) { g.focus = null; g.focusMeFirst = false; } }
        if (C._hpLone > 12 && !weak && !C.groups.some((g) => g && g._hpPull && g.count && !g.routed)) {
          let best = null, bd = Infinity;
          for (const g of C.groups) {
            // 12/19 23:40 UTC クラウド 関ヶ原の持ち主（act bot 携帯 2300・2322 の足跡＝段の寄せの組は五つとも move のまま旗の八十〜百m 西で藤堂の手に止められ、_hpLone が九十を越えても一つも取られなかった）：
            //   move の組も取る（取った組は attack に替えて本人へ）。?k1219hm=0 で前
            if (!g || g.routed || (g.order !== 'attack' && !(K1219HM && g.order === 'move')) || g._hideWalk || (g.count || 0) < 3) continue;
            const c = g.center && g.center(); if (!c) continue;
            const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; best = g; }
          }
          if (best && best.order === 'move') { best.order = 'attack'; best.dest = null; best.onArrive = null; }
          if (best) { best._hpPull = true; best.focus = P; best.focusMeFirst = true; best.focusMeRange = 10; best.seekRange = Math.max(best.seekRange || 0, bd + 20); C._hpLone = 0; }
        }
        // 12/20 02:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0153 の二本の足跡・三秒ごと＝押し寄せに取った組〔attack・的＝本人〕が旗の六十九〜百十八m 西で藤堂・京極の手と
        //   斬り結んだまま留まり、段A〔125〜377秒〕の本人の討ち取りが 0〜5）：取った組が本人から二十二m より遠い間は、途中の斬り合いを解いて本人の前へ歩かせ（move・noAI・寄りの間合い三m）、
        //   二十二m 内に着いたら攻めに戻す。数・強さ・刃は同じ。?k1220hw=0 で前
        if (K1220HW) for (const g of C.groups) {
          if (!g || !g._hpPull || !g.count || g.routed) continue;
          const c = g.center && g.center(); if (!c) continue;
          const d = Math.hypot(c.x - p.x, c.z - p.z);
          if (d > 22 && P.alive) {
            if (!g._hwWalk) { g._hwWalk = { aggro: g.aggro }; for (const u of g.units) if (u.alive && u.type !== 'busho') { u.target = null; u.watch = null; } }
            g.order = 'move'; g.noAI = true; g.aggro = 3; g.dest = { x: p.x, z: p.z }; g.onArrive = null;
          } else if (g._hwWalk) {
            g.order = 'attack'; g.noAI = false; g.aggro = g._hwWalk.aggro; g.dest = null; g._hwWalk = null; g.focus = P;
          }
        }
      }
    }
    depthTick(rt, dt);
    // 11/18 20:40 クラウド 持ち主：act bot が「避」（survive）の間は b_depth の depthBot が回らず、flags.dpBack が気力・命が満ちても解けず、
    //   押し合いの段で 236〜449秒ずっと退いたまま突き0（連絡帳 2424）。解く決まり（気力五割五分・手当て不要）は b_depth と同じで、ここでも毎コマ見る（bot の印だけ・遊ぶ人には効かない）
    if (F.dpBack) {
      const pl = rt.player, pu = pl && pl.u;
      if (pu && pl.sta > pl.maxSta * 0.55 && !(pu.hp < pu.maxHp * 0.5 && pl.treatmentLeft > 0 && !pl.bandaged)) F.dpBack = false;
    }
    // 11/18 クラウド：押し返しの段の波（北・南へ回る大谷勢・三度目）に囲まれて act bot が三回に一度倒れた（騎馬の一太刀48）。
    //   傷の重さ（K360⑦）は変えず、三人以上に囲まれたら近くの藤堂・京極の組を二つ駆け寄らせて囲みを解く（越前・金ヶ崎と同じ mob_help.js）
    if (F.step >= 1 && F.step <= 4) mobHelp(rt, 'skMob');   // 11/18 22:30 島津の段にも（足跡 602〜710秒、島津の殿・先駆けの四十人に一人で囲まれて避け続けた）
    // 11/18 クラウド 持ち主：段A の間、霧の中で出た大谷方の将（平塚・戸田・木下・大谷吉勝・討てない馬上の将）が名乗って本人に挑み（army_think の一騎打ち）、
    //   逃げる本人を東の奥（x=+96）まで馬で追い続けた。act bot は段A の大半を追われて走り、守る段が〔失〕・討ち取り0（描かずの通し 350〜436秒）。
    //   退いて備を立て直す隊の将は、持ち場から22歩より出たら追うのをやめて旗の下へ戻る（近くの本人へ打ち掛かるのは今のまま）
    // 12/20 05:10 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0452-3・0501 の足跡＝霧の段 92〜240秒 討0〜1・★「平塚為広の隊・崩れかけの印に着いて六秒なにも起きない」）：
    //   平塚・戸田の隊の討てる者が尽きかけると、討てない馬上の将だけが本人の十歩内に残って打ち掛かり続け、印もその将の足元に立ち、本人は百秒余り誰も討てずに命を削られた
    //   （霧の段は本人が二人討つまで待つ）。霧の段（段A の前）の間、組に討てる者が三人を切ったら、将は組の退き先（大谷の陣の前）へ下がり、その組の印を外す
    //   （残りの組〔戸田・木下・大谷吉勝〕の印へ移る・数と強さは同じ）。?k1220iv=0 で前
    if (K1220IV && F.step === 1 && !F.dpA && rt.player && ((F.ivT = (F.ivT || 0) - dt) <= 0)) {
      F.ivT = 1;
      for (const g of [F.hira, F.toda, ...(F.extra || [])]) {
        if (!g || gone(g) || g._ivBack) continue;
        let ok = 0;
        for (const u of g.units) if (u.alive && !u.fleeing && !u.invuln) ok++;
        if (ok >= 3) continue;
        g._ivBack = true;
        const to = { x: -96, z: g.anchor ? g.anchor.z : 50 };
        g.order = 'move'; g.dest = { ...to }; g.speed = 2.8; g.aggro = 3; g.noAI = true; g.focus = null;
        for (const u of g.units) if (u.alive) { u.target = null; u.watch = null; if (rt.army._challenger === u) rt.army._challenger = null; }
        g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...to }; gg.aggro = 6; gg.formation = 'yari'; gg.facing = Math.PI / 2; };
        if (g === F.hira) rt.unmark('hira');
      }
    }
    if (F.dpOn && F.step === 1 && rt.player) {
      const PP = rt.player.u;
      for (const g of [F.hira, F.toda, ...(F.extra || [])]) {
        if (!g || gone(g)) continue;
        for (const u of g.units) {
          if (!u.alive || u.type !== 'busho' || u.target !== PP) continue;
          const a = g.anchor;
          if (Math.hypot(u.pos.x - a.x, u.pos.z - a.z) < 22) continue;
          // 11/22 クラウド 持ち主（K492 の残り・act bot 129秒「戸田勝成が本人のそばで六秒何もしない」）：下の二秒ごとの寄せ（十歩内は本人を狙う）と
          //   ここ（持ち場から22歩の外は旗へ戻す）が毎コマ引き合い、将が本人の目の前で戻りかけては止まっていた。本人の十歩内なら戻さずそのまま斬り合う
          if (Math.hypot(u.pos.x - PP.pos.x, u.pos.z - PP.pos.z) < 10 && Math.hypot(u.pos.x - a.x, u.pos.z - a.z) < 40) continue;   // 馬で東の奥まで追う元の不具合は40歩で止める
          u.target = null; u.watch = null; u.moveTo = { x: a.x, z: a.z }; u.aiT = 4;
          if (rt.army._challenger === u) rt.army._challenger = null;
        }
      }
    }
    // 11/10：済んだ段の寄せ（b_depth.js の routAll で気が 0）が、頭の侍が生きているため崩れず、東の後ろまで遊び手を追って討っていた。
    //   気の挫けた西軍の組は、大谷の陣（西）へ退かせる
    if ((F.sweepT = (F.sweepT || 0) - dt) <= 0) {
      F.sweepT = 2;
      // 11/19 05:45 クラウド 持ち主：足跡（2秒ごと）で、大谷の陣の前へ退くはずの平塚・戸田の隊の者が 105〜250秒も本人の二十五歩内に十〜三十人残り、
      //   act bot はその者らを迫る敵と見て「避」で走り続け、気力が百→一割に落ちて押し返しの段の討ち取りが0〜2（三十秒後の一度きりの寄せ直しでは足りない）。
      //   寝返りの段まで、本人の三十歩内で退き先から三十歩より遠い者は、二秒ごとに的を外して退き先へ歩かせる（数は同じ・寝返りの段で前へ戻る）
      if (F.step === 1) {
        const P0 = rt.player.u.pos;
        for (const g of [F.hira, F.toda, ...(F.extra || [])]) {
          if (gone(g) || !g._skTo) continue;
          const to = g._skTo;
          for (const u of g.units) {
            // 11/21 クラウド 持ち主（K492「敵がいても攻めてこない」）：act bot 134秒、本人のすぐそばの戸田の者が退き先へ歩くだけで六秒何もしなかった。
            //   本人の十歩内の者は退かせず、そのまま本人に斬りかかる（十〜三十歩の者だけ退かせる）
            //   将（戸田勝成・馬上）も持ち場の近くで本人の三、四歩に立ったままだった（act bot 131秒）ので、退き先の遠近に関わらず十歩内なら狙わせる
            const dP = Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z);
            if (!u.alive || dP > 30) continue;
            if (dP < 10) { if (!u.target && rt.player.u.alive && !u.fleeing) { u.moveTo = null; u.target = rt.player.u; u.aiT = 0; } continue; }
            if (Math.hypot(u.pos.x - to.x, u.pos.z - to.z) <= 30) continue;
            u.target = null; u.watch = null; u.moveTo = { x: to.x, z: to.z + (u.slot || 0) % 7 - 3 }; u.aiT = 2;
          }
        }
      }
      const og = F.otaniH && F.otaniH.general;
      if (og && og.alive && og.group) {
        const gg = og.group;
        if (gg.order !== 'hold') { gg.order = 'hold'; gg.anchor = { ...F.otaniHome }; }
        if (og.mounted && rt.army.setMounted) rt.army.setMounted(og, false);
      }
      // 11/22 06:40 クラウド 持ち主：act bot（携帯）三本に一本が押し返しの段で倒れた（196秒）。本人が西の (-67,65) まで深入りして退く所を、
      //   大谷の旗本（輿の陣の口の前の十五人）が陣から四十歩も出て追い、侍・足軽の刃で命八十七→五を八秒（0624・05:05 の 402秒も同じ旗本）。
      //   旗本は大将の輿を守る者で、陣を空けて退く者を追い回さない。寝返りの段まで、陣の口から十八歩より外の本人は狙わず、陣の口へ戻る（数・刃は同じ）
      const gd = F.otaniH && F.otaniH.guard;
      if (F.step >= 1 && F.step <= 2 && gd && gd.count && !gd.routed) {
        const home = F.otaniGuardHome || (F.otaniGuardHome = { ...gd.anchor }), PU = rt.player.u;
        const far = Math.hypot(PU.pos.x - home.x, PU.pos.z - home.z) > 18;
        for (const u of gd.units) {
          if (!u.alive) continue;
          if (far && u.target === PU) { u.target = null; u.aiT = 0; }
          if (Math.hypot(u.pos.x - home.x, u.pos.z - home.z) > 14 && (far || !u.target)) { u.target = null; u.watch = null; u.moveTo = { x: home.x, z: home.z }; u.aiT = 3; }
        }
        if (gd.order !== 'hold') { gd.order = 'hold'; gd.anchor = { ...home }; }
      }
      // 段で出た組を覚えておき、その段が済んで次の段へ移ったら（今の段の組でなくなったら）退かせる
      const cur = (F.dp && F.dp.on && F.dp.cur && F.dp.cur.groups) || [];
      const seen = F.dpSeen || (F.dpSeen = new Set());
      for (const g of cur) seen.add(g);
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || !g.count || g._skBack || !seen.has(g) || cur.includes(g)) continue;
        g._skBack = true;
        const c = g.center(), z = Math.max(20, Math.min(100, c.z));
        g.order = 'move'; g.dest = { x: -96, z }; g.aggro = 2; g.speed = 3; g.formation = null;
        g.onArrive = (gg) => offStage(rt, gg);
        stuckFlee(rt, g);
        // 11/18 クラウド：act bot 435秒、退く南へ回る大谷勢の足軽が柵の手前で行き先(-94,26)へ20秒動かなかった。25秒で着かない組は崩れて西の山へ散る（共通の崩れの形）
        rt.after(25, () => { if (g.count && !g.routed && g.order === 'move') { g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g); } });
      }
    }
    // 11/18 22:40 クラウド 持ち主：霧が晴れた後の押し合い（段A・約三百三十秒）で act bot の討ち取り0〜1が三本中二本。足跡では本人が藤堂の旗から
    //   二、三十歩離れた所（戸田の横・大谷の陣の前）で味方が居らず「避」のまま息切れ（気力一割）して逃げ回っていた。寝返り・島津の段と同じく、
    //   藤堂の二陣が本人のそばへ寄って並ぶ（数は同じ）
    if (F.step === 1 && F.fog <= 0 && !F.ending) this.mateNear(rt);
    // 11/19 00:45 クラウド 持ち主：討ち取りの揺れ（3〜19）の訳＝足跡（3秒ごと）で藤堂の二陣・寺沢・京極の手（八〜十人ずつ）が霧の段の 160秒までに
    //   討ち尽くされ、その後は本人の八歩内に味方が0〜1人＝bot が「孤立」と見て島津の段まで避け続けた。藤堂は二千五百・京極は三千の大軍で
    //   新手を次々に入れたと伝わる。そばへ寄る組が三人を切ったら、東の後ろから藤堂・京極の新手（侍二・足軽九）を出して本人のそばへ寄せる
    //   （本物の兵の数が二百二十を超える間は出さない・七組まで）
    if (F.step >= 1 && F.step <= 4 && !F.ending) this.allyFresh(rt);
    if (F.step >= 1 && F.step <= 2 && F.fog <= 0 && !F.ending) this.enemyFresh(rt);
    // 11/28 14:45 UTC クラウド sekigahara 持ち主（act bot 携帯 1436・652秒 島津の段・★★）：大谷自刃の四秒後に崩した後も、
    //   『大谷の新手』の組が attack のまま本人のそばで六秒立ち尽くした（崩れた組が共通の頭で立ち直ったか、後から出た組）。
    //   島津の段の間は三秒ごとに、残る大谷方（faction otani）の敵の組を同じ形で西の山へ崩して散らす（数と刃は同じ）
    if (F.step >= 4 && !F.ending && !(F.otaniSweepT > rt.t - 3)) {
      F.otaniSweepT = rt.t;
      const pt = rt.player && rt.player.u ? rt.player.u.team : 0;
      for (const g of rt.army.groups) {
        if (g.team === pt || g.faction !== 'otani' || !g.count || g.campGuard || (g.routed && g.order === 'flee')) continue;
        g.focus = null; g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g);
      }
    }
    // 11/28 22:45 UTC クラウド sekigahara 持ち主（act bot --mobile 2224-2・587秒 寝返りの段「大谷の新手（attack）の足軽が本人のそばで六秒何もしない」★）：
    //   寝返り〜崩れの段（step 2・3）は半秒ごとに、本人の三m 半の内で相手の無い大谷方の兵（attack の組・退いていない）に本人を的にさせる（数と刃は同じ）
    if ((F.step === 2 || F.step === 3) && !F.ending && (F.nearPokeT = (F.nearPokeT || 0) - dt) <= 0) {
      F.nearPokeT = 0.5;
      const pu = rt.player && rt.player.u;
      if (pu && pu.alive && !pu.noTarget) for (const g of rt.army.groups) {
        // 12/05 18:45 UTC クラウド 関ヶ原の一時間の持ち主（act bot --mobile 1836・465秒 寝返りの段「印『平塚為広の隊』に着いても六秒なにも起きない」★★）：
        //   前へ戻った平塚・戸田の隊は hold（槍を揃えて東向き）で、この寄せが attack の組だけだったため、ピンに着いた本人の前で列が立つだけだった。
        //   寝返りの段の hold の平塚・戸田・二陣も、本人の八m 内で相手の無い兵を半秒に二人まで本人へ向ける（数と刃は同じ・一度に囲まない）
        const holdLine = g.order === 'hold' && F.step === 2 && (g === F.hira || g === F.toda || (F.extra || []).includes(g));
        if (g.team === pu.team || g.faction !== 'otani' || (g.order !== 'attack' && !holdLine) || g.routed || !g.count) continue;
        const R = holdLine ? 8 : 3.5;
        let k = holdLine ? 2 : 99;
        for (const u of g.units) {
          if (k <= 0) break;
          if (!u.alive || u.fleeing || (u.target && u.target.alive)) continue;
          if (Math.abs(u.pos.x - pu.pos.x) < R && Math.abs(u.pos.z - pu.pos.z) < R && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < R) { u.target = pu; u.aiT = 0; k--; }
        }
      }
    }
    // 11/22 00:05 クラウド 持ち主：西へ退く平塚・戸田の将（馬上）が、四歩の内の本人に六秒以上手を出さず通り過ぎた（act bot 携帯 126・140秒）。
    //   退く将も、間近に寄った敵には馬上から槍を払う（隊の号令は退きのまま）
    // 11/22 05:45 クラウド 持ち主：この寄せは下の「段の間（dpOn）は戻る」より後ろに置かれ、段A（押し返し・130〜170秒）の間は一度も回っていなかった（足跡：戸田勝成が本人の2.4〜3.5m で的0・aggro 3 のまま30秒）。段の戻りより前へ移す
    // 11/28 クラウド 持ち主（act bot --mobile 1141-2・394秒 寝返りの段「平塚為広（move）が本人のそばで六秒何もしない」）：間近の将の払いを寝返りの段（step 2）にも掛ける
    if ((F.step === 1 || F.step === 2) && (F.skRetT = (F.skRetT || 0) - dt) <= 0) {
      F.skRetT = 0.5;
      const pu = rt.player.u;
      if (pu.alive && !pu.noTarget) for (const g of [F.hira, F.toda, ...(F.extra || [])]) {
        // 11/22 07:00 クラウド 持ち主：大谷の陣から進み出る木下頼継・大谷吉勝の隊（まだ退き先 _skTo の無い move）の将も、本人のそばで六秒止まった（act bot 149秒・0651）。進む隊の将も同じく間近を払う
        // 11/28 19:40 UTC クラウド sekigahara 持ち主（act bot --mobile 1926・324秒「大谷吉勝（号令 attack）が本人のそばで六秒何もしない」）：attack の隊の将も同じく間近を払う
        if (!g || (g.order !== 'move' && g.order !== 'attack') || gone(g)) continue;
        // 11/22 クラウド 持ち主（K492 の残り・act bot 129・131秒「戸田勝成・平塚為広が本人のそばで六秒何もしない」）：退く隊は aggro 3 で、
        //   共通の頭（army_think の号令 move）が三歩より遠い的を捨てていた（下の二秒ごとの「十歩内は本人を狙う」が効かない）。
        //   本人が隊の誰かの十歩内に居る間だけ、その隊の構える間合いを十歩にする（離れたら三歩へ戻す。退きの号令・数は同じ）
        // 11/22 05:55 クラウド 持ち主：段A でこの寄せが回るようにしたら、隊ごと（aggro 10）本人へ向き直り、追った本人が西の大谷の陣の前（-74,74）まで
        //   引き込まれて倒れた（act bot 3本に一本・350秒・戸田の侍）。隊の間合いは三歩のまま、間近の将だけが払う
        // 11/22 08:40 クラウド 持ち主（act bot mem=4 133秒「平塚為広が本人のそばで六秒何もしない」）：将が遠くの的（生きた味方）を持ったままだと払わなかった。
        //   的が本人でなく三歩半より遠い時も、四歩内の本人へ向け直す
        // 12/25 21:20 UTC クラウド 関ヶ原の持ち主（act bot 携帯 2006-2・160秒「平塚為広（move・行82m）が本人のそばで六秒何もしない」）：退く隊の号令 move は
        //   共通の頭の構える間合いが三歩（aggro 3）で、三〜四歩の本人へ向け直しても次の考えで的が消えていた。向け直した将と、本人を的にした四歩内の将は
        //   一秒半だけ的を保つ（keepTgtUntil・数・刃は同じ・?k1225kt=0 で前）
        for (const u of g.units) if (u.alive && u.type === 'busho' && !u.fleeing && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 4) {
          if (!(u.target && u.target.alive && (u.target === pu || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3.5))) { u.target = pu; u.watch = null; }
          if (K1225KT && u.target === pu && rt.army) u.keepTgtUntil = rt.army.time + 1.5;
        }
      }
    }
    // 12/25 20:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1948-3・914秒 島津の段 ★「島津豊久の殿の侍（attack・的外・行26m）が本人のそばで六秒何もしない」）：
    //   殿の者は持ち場の並びへ歩くまま、三歩半の内に立つ本人を的にしなかった。島津の段も、本人が立って（足の速さ一・五まで）三歩半の内に居る間は、
    //   的の無い・的が四歩より遠い殿の者は本人を的にする（数・刃の重さは同じ・?k1225ty=0 で前）
    if (K1225TY && F.step === 4 && F.toyo && !gone(F.toyo) && (F.tyNearT = (F.tyNearT || 0) - dt) <= 0) {
      F.tyNearT = 0.5;
      const pu = rt.player.u, pv = rt.player.vel || pu.vel;
      if (K1226TN && pu.alive && !pu.noTarget) {
        let onMe = 0;
        for (const u of F.toyo.units) if (u.alive && !u.fleeing && u.target === pu) onMe++;
        for (const u of F.toyo.units) {
          if (onMe >= 3) break;
          if (!u.alive || u.fleeing || u.target === pu || u.type === 'busho' || Math.abs(u.pos.x - pu.pos.x) > 7 || Math.abs(u.pos.z - pu.pos.z) > 7 || Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 7) continue;
          u.target = pu; u.watch = null; u.aiT = 0; onMe++;
        }
      } else if (pu.alive && !pu.noTarget && !(pv && Math.hypot(pv.x, pv.z) > 1.5)) {
        for (const u of F.toyo.units) if (u.alive && !u.fleeing && Math.abs(u.pos.x - pu.pos.x) < 3.5 && Math.abs(u.pos.z - pu.pos.z) < 3.5 && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 3.5
          && !(u.target && u.target.alive && (u.target === pu || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4))) { u.target = pu; u.watch = null; u.aiT = 0; }
      }
    }
    // 12/05 19:05 UTC クラウド 関ヶ原の一時間の持ち主（act bot パソコン 1900・216秒 押し返しの段「押し返す大谷勢十六人が大谷の陣の跡 (-95,57) で一点に重なり止まる・attack・行き先34m」★★）：
    //   段A の波の組が陣の柵の内で詰まると、寝返りの段の見張り（陣の跡で動かない組を崩す）の外だった。押し合いの段も三秒ごとに見て、本人から十二m 外で
    //   陣の跡（三十m 内）の大谷方の attack の組が一m も動かないのが二度続いたら、その場で崩れて西の山へ散らす（数と刃は同じ・遠景の軽い兵）
    // 12/12 15:58 UTC クラウド 関ヶ原の持ち主（act bot 携帯 POSLOG 1549：押し返しの段 93〜525秒、本人の二十五m 内に敵 6〜36人いて討ち取り三人・「退屈」）：
    //   段A の持ち場（藤堂の旗→黒田の備→戸田の横）は百十〜百四十m 離れ、本人が駆けて着いても味方の備は歩いて遅れ、本人は独りで息が切れて斬り結べなかった。
    //   持ち場から二十m より遠い味方の備は駆け足（4.2）で持ち場へ寄り、着いたら元の足に戻す（数・強さ・持ち場は同じ・?k1212fr=0 で前）
    if (K1212FR && F.step === 1 && !F.ending && !(F.frRunT > rt.t - 1)) {
      F.frRunT = rt.t;
      const C = F.dp && F.dp.cur, at = C && C.s && C.s.kind === 'hold' && C.at;
      for (const g of [F.todo, F.kyo, F.todo2, F.tera, F.kobaG, F.w4]) {
        if (!g || !g.count || g.routed) continue;
        const c = at && g.center(), far = c && Math.hypot(c.x - at.x, c.z - at.z) > 20;
        if (far && !g._frSp) { g._frSp = { v: g.speed }; g.speed = Math.max(g.speed || 0, 4.2); }
        else if (!far && g._frSp) { g.speed = g._frSp.v; g._frSp = null; }
      }
    }
    // 12/26 13:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1341-3・191秒 ★★「押し返す大谷勢 7人 号令 move・行き先無・(-74,39) で一点に重なる・qualityAbstract7」）：
    //   号令が move のまま行き先に着いた（要が行き先の二m 内・着いた時の手 onArrive の無い）敵の組は、遠い兵の重なりを解く手（army_move.js farSeparateIdleAttack＝attack の組だけ）にも共通の頭にも掛からず、二十秒一点に立っていた。
    //   二秒ごとに見て、着いたままの move の敵の組（筋書きで動かす noAI・陣の守り・逃げる組は除く）は attack に戻す（数・刃・強さは同じ・?k1226md=0 で前）
    if (K1226MD && !(F.mdT > rt.t - 2)) {
      F.mdT = rt.t;
      const pt = rt.player.u.team;
      for (const g of rt.army.groups) {
        if (g.team === pt || g.order !== 'move' || g.dest && g.anchor && Math.hypot(g.dest.x - g.anchor.x, g.dest.z - g.anchor.z) > 2 || g.path || g.onArrive || g.noAI || g.routed || g.fixed || g.campGuard || !g.count) continue;
        g.order = 'attack';
      }
      // 12/26 19:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1928-2・587秒 ★★「前へ出る大谷勢 8人 号令 move・行き先無・(-68,36) で一点に重なる・qualityAbstract7」）：
      //   百二十m 先から持ち場へ歩かせる行軍（bhelp.js k712March）は onArrive を持つので上の手に掛からず、遠い軽い兵（qualityAbstract）は move の間は重なりを解く手
      //   （farSeparateIdleAttack＝attack の組だけ）にも掛からない。行軍の途中で要が三秒ごとに二度続けて一m も動かない敵の組は、行軍を解いて元の号令に戻し、持ち場を行き先に置く
      //   （数・刃・強さ・出所は同じ。兵を消さない・映る所に出さない・?k1226st=0 で前）
      if (K1226ST && !(F.stT > rt.t - 3)) {
        F.stT = rt.t;
        for (const g of rt.army.groups) {
          if (g.team === pt || g.order !== 'move' || !g._k712Walk || g.noAI || g.routed || g.fixed || g.campGuard || !g.count) { if (g._stP) g._stP = null; continue; }
          const c = g.center(), m = g._stP;
          g._stN = m && c && Math.hypot(c.x - m.x, c.z - m.z) < 1 ? (g._stN || 0) + 1 : 0;
          g._stP = c ? { x: c.x, z: c.z } : null;
          if (g._stN < 2) continue;
          const d = g.dest;
          g._k712Walk = false; g.onArrive = null; g.order = g._k712Ord || 'attack'; g.dest = null; if (d) g.anchor = { x: d.x, z: d.z };
          g._stN = 0; g._stP = null;
        }
      }
    }
    if (F.step === 1 && !F.ending && !(F.campStT > rt.t - 3)) {
      F.campStT = rt.t;
      const pu = rt.player.u;
      for (const g of rt.army.groups) {
        // 12/19 20:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1948-2・231秒 ★★「北へ回る大谷勢 21人 号令 move・行き先1m・(-113,61) で一点に重なる」）：
        //   陣の跡の内で行き先に着いたまま move の号令で詰まった組も同じ見張りに掛ける（?k1219cm=0 で前）
        if (g.team === pu.team || g.faction !== 'otani' || (g.order !== 'attack' && !(K1219CM && g.order === 'move')) || g.routed || !g.count || g === F.hira || g === F.toda || g.campGuard) continue;
        const c = g.center();
        const m = g._cpMv, still = m && c && Math.hypot(c.x - m.x, c.z - m.z) < 1;
        // 12/24 19:55 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1453-2・241秒 ★★「押し返す大谷勢 9人 号令 move・行き先1m・(-78,85) で一点に重なる」・陣の跡の中心から三十四m）：
        //   行き先に着いたまま move で詰まった段A の波の組（F.dp.cur.groups）だけ四十四m まで見る。陣で待つ布陣の組は三十m のまま（戦の頭の兵を散らさない・?k1224cw=0 で前）
        // 12/25 19:55 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1936-3・567秒 押し返しの段 ★★「大谷の新手 8人 号令 attack・行き先無・(-80,86) で一点に重なる」・陣の跡の中心から三十三m）：
        //   attack のまま詰まった段A の波の組と『大谷の新手』も四十四m まで見る（布陣の組は三十m のまま・?k1225cw=0 で前）
        const wide = K1224CW && (g.order === 'move' || (K1225CW && g.order === 'attack')) && (F.dp?.cur?.groups?.includes(g) || (K1225CW && g.name === '大谷の新手'));
        const camp = c && Math.hypot(c.x + 102, c.z - 61) < (wide ? 44 : 30) && Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > 12;
        g._cpSt = still && camp ? (g._cpSt || 0) + 1 : 0;
        if (g._cpSt >= 2) { g.focus = null; g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g); }
        g._cpMv = c ? { x: c.x, z: c.z } : null;
      }
    }
    if (F.dpOn || F.ending) return;
    if (F.step === 1) {
      rt.objProgress('main', `平塚の隊 ${F.hira.count}人・戸田の隊 ${F.toda.count}人`);
      // 霧が晴れて押し合いが続いたころ、あるいは平塚が弱ったら小早川が動く
      // 大谷勢は粘る：崩れかけたら、大谷の本陣から次の隊が出てくる（小早川が動くまで）
      const weak = [F.hira, F.toda, ...(F.extra || [])].filter((g) => !gone(g)).reduce((a, g) => a + g.count, 0);
      // 12/12 08:50 UTC クラウド 関ヶ原の持ち主（K281「90秒に本人から六十m 内の敵 四十人以上」・描かずの数え 90秒 25人）：木下・大谷吉勝の新手は
      //   先手が二十六人を割るまで出ず、霧の押し合いの初めは平塚・戸田の六十人だけだった。開戦の三十秒後には先手の強さに構わず一度に出す（数・強さは同じ）。?k1212re=0 で前
      const early = K1212RE && !(F.extra || []).length && rt.t - (F.stepT || rt.t) > 30;
      if ((weak < 26 || early) && (F.extra || []).length < 2 && !(F.reinT > rt.t - 25)) { F.reinT = rt.t; this.reinforce(rt); }
      if ((F.extra || []).length >= 2 && [F.hira, F.toda, ...F.extra].every(gone)) {
        if (!F.fogFast) { F.fogFast = true; rt.say('藤堂高虎', '大谷の先手は崩れた。霧が晴れるまで、旗の下で備を直せ', 3.5); }
      }
      // 12/12 05:45 UTC クラウド 関ヶ原の持ち主（kaito 12/06「何もしなくても段が進む、は不可」）：霧の段（平塚・戸田の隊を押しとどめよ）は霧が晴れて十四秒で、
      //   本人が一人も討たなくても押し返しの段へ進んでいた。本人がこの段で二人討つまでは待つ（霧が晴れて二分十五秒は落ちない為の打ち切り）。?k1212k1=0 で前
      if (F.fog <= 0 && rt.t > FOG_T1 + 14 && (K1OFF || rt.stats.kills - (F.k1 || 0) >= 2 || rt.t > FOG_T1 + 135) && !F.dpA) {
        // 11/18 クラウド：押し返しの段の波が、まだ前に残る平塚・戸田・木下・大谷吉勝の隊と重なり、act bot が 224秒に騎馬と侍に囲まれて倒れた。
        //   残る隊は消さず（数は同じ）、大谷の陣の前（西）へ一度退いて備を立て直させ、押し返しの波として来る形にする（大谷勢は押しては退いたと伝わる）
        for (const g of [F.hira, F.toda, ...(F.extra || [])]) {
          if (gone(g)) continue;
          // 11/18 クラウド（二度目）：x=-62 では段A の「戸田の横」（-24,84）の近くに残り、act bot が 383〜402秒に大谷吉勝・木下頼継の隊に討たれた（受けた傷の半分）。
          //   大谷の陣の柵の前（x=-84）まで退かせ、構える間合いを狭くする（数は同じ。寝返りの段で前へ戻る）
          const to = { x: -96, z: g.anchor.z };   // 11/19 07:50：x=-84 では押し返しの波の後ろの大谷の控え（-78,60 の束）の中に十〜十五人が埋もれた（act bot 186秒）。束の後ろへ
          g.front = { ...g.anchor };   // 寝返りの段の始めに、元の押し合いの場へ戻す（turn）
          g._skTo = to;
          // 11/18 22:50 クラウド 持ち主：足跡では退くはずの平塚・戸田が 130〜300秒「move」のまま本人の二十五歩内に十数人ずつ残り（共通の頭が attack に替えた時も）、
          //   段A の波と重なって本人のまわりの敵が七十〜百人になり、act bot が避け続けた。退く間は共通の頭から外し（noAI）、斬り結ばずに下がる（寝返りの段で戻す）
          // 11/21 23:55 クラウド 持ち主：aggro 0 では退く平塚・戸田の将と兵が、すぐそばの本人に六秒以上手を出さなかった（act bot 携帯 3本に二本・140秒）。三歩の内の相手にだけは応じる
          g.order = 'move'; g.dest = { ...to }; g.speed = 2.8; g.aggro = 3; g.noAI = true; g.focus = null;
          for (const u of g.units) if (u.alive && u.type !== 'busho') { u.target = null; u.watch = null; }
          g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { ...to }; gg.aggro = 6; gg.formation = 'yari'; gg.facing = Math.PI / 2; };
          rt.after(30, () => { if (!gone(g) && g.order === 'move' && F.step === 1) { for (const u of g.units) if (u.alive && Math.hypot(u.pos.x - to.x, u.pos.z - to.z) > 30) u.moveTo = { x: to.x, z: to.z + (u.slot || 0) % 7 - 3 }; } });
        }
        // 11/18 16:40 クラウド：霧の中で本人へ突きかかった平塚・戸田の槍の者の残りは、押し返しの波と重ならないよう西の大谷の陣へ退いて消える
        for (const g of F.rush || []) {
          if (!g._fog || !g.count || g.routed) continue;
          const c = g.center();
          g.focus = null;
          g.order = 'move'; g.dest = { x: -112, z: Math.max(20, Math.min(100, c.z)) }; g.aggro = 2; g.speed = 3; g.formation = null;
          g.onArrive = (gg) => offStage(rt, gg);
          stuckFlee(rt, g);
          rt.after(25, () => { if (g.count && !g.routed && g.order === 'move') { g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g); } });
        }
        // 11/18 クラウド：霧は105秒で晴れるのに、右上の一行が寝返り（約560秒）まで「霧の中、平塚・戸田の隊を押しとどめよ」のままだった。晴れたら言い替える
        rt.obj('main', '藤堂の手と並び、大谷勢の押し返しを凌げ', 'main');
        // 11/18 クラウド：退いた平塚の隊にピンが残り、段A の持ち場のピンと二つ並んだ（act bot「256秒 平塚為広の隊へ歩けず・最も近くて28m」）。退く間は外す（寝返りの段で戻す）
        rt.unmark('hira');
        this.deep(rt, 'A', () => this.turn(rt));
      }
    }
    if (F.step === 2) {
      const all = [F.hira, F.toda, ...(F.extra || [])];
      rt.objProgress('main', `大谷勢 ${all.reduce((a, g) => a + (gone(g) ? 0 : g.count), 0)}人`);
      // 12/27 13:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1336-2 の足跡：寝返りの段に入った時に平塚・戸田・二陣・旗本の討てる組が無く、印の無いまま本人は東の (155,41) へ歩き、
      //   逃げ込む大谷の兵は本人から二百二十八・二百八十七m に組まれ、段の百七十秒を討0 で過ごした＝K1497・K175）K1227HJ：段の印が無いか、印の組が尽きた時は、
      //   この段の逃げ込む大谷の兵の生きた組（三人以上・本人に一番近い）へ印を立て直す（湧かせない・数と刃は同じ・一秒に一度）。?k1227hj=0 で前
      if (K1227HJ && !(F.hjT > rt.t - 1)) {
        F.hjT = rt.t;
        const mk = (rt.markers || []).find((m) => m.id === 'hira');
        const tgOn = K1227TG && F.tgU && F.tgU.alive && !F.tgU.gone && !F.tgU.fleeing;
        if (!tgOn && (!mk || (mk.group && (gone(mk.group) || killable(mk.group) < 2)))) {
          const pu = rt.player.u;
          let rg = null, bd = Infinity;
          for (const g of F.rush || []) {
            if (!g._rushOtani || g._fog || !(g._bornT >= F.stepT) || g.routed || killable(g) < 3) continue;
            const c = g.center(), d = Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z);
            if (d < bd) { bd = d; rg = g; }
          }
          if (rg) rt.marker('hira', pinOf(rg, rt), () => `${rg.name}・${moraleWord(rg.morale)}`, { red: true, group: rg });
        }
      }
      // K1227TG：とどめ待ちに入った大谷方の将（本人から二十五m より遠い）へ段の印を移す（一秒に一度・一番近い将）
      if (K1227TG && rt.player && !(F.tgT > rt.t - 1)) {
        F.tgT = rt.t;
        const pu = rt.player.u;
        if (F.tgU && !(F.tgU.alive && !F.tgU.gone && !F.tgU.fleeing)) F.tgU = null;
        if (!F.tgU && pu) {
          let bu = null, bd = Infinity;
          for (const g of all) {
            if (!g || !g.units) continue;
            for (const u of g.units) {
              if (!u.alive || u.gone || u.fleeing || u.invuln || u.type !== 'busho' || u.heroWaitT == null) continue;
              const d = Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z);
              if (d > 25 && d < bd) { bd = d; bu = u; F.tgG = g; }
            }
          }
          if (bu) {
            F.tgU = bu;
            const mk = (rt.markers || []).find((m) => m.id === 'hira');
            const tg = F.tgG;
            if (!mk || mk.group !== tg) { rt.unmark('hira'); rt.marker('hira', pinOf(tg, rt), () => `${tg.name}・${moraleWord(tg.morale)}`, { red: true, group: tg }); }
          }
        }
      }
      // 12/25 10:55 UTC クラウド 関ヶ原の持ち主（act bot 1030 の三本：寝返りの段が八十〜百二十四秒で崩れへ進み、本人の討ちは一〜二人。小早川・藤堂の手が平塚・戸田を先に討ち尽くし、
      //   任務「小早川とともに、大谷吉継の隊を攻めよ」が出て十八秒で済んでいた＝kaito 12/06・K1497「流れで段が進む・易しすぎる」）。大谷勢が皆討たれても、本人がこの段で二人討つまでは
      //   逃げ込む大谷の兵（rushAt・八十・百十四・百五十八秒）を待たせ、百八十秒で打ち切る（刻の崩れの決まりと同じ）。?k1225ag=0 で前
      // 12/27 07:40 UTC クラウド 関ヶ原の持ち主（act bot 0439・0442・0445：寝返りの段が 37・36・71秒・本人の討ち 4・2・2＝押し合いの段で平塚・戸田が尽き、
      //   十八秒の組を二人討った所で崩れへ進み、五十二秒の組まで段が持たなかった＝K1497 易しすぎ。0746 の足跡では寝返り〈段の六十二秒〉の前に崩れへ進んでいた）。大谷勢が皆討たれても、寝返り（flipT）から五十六秒を過ぎて逃げ込む大谷の兵の
      //   生きた組（三人以上・崩れていない）が尽きるまでは待つ（百八十秒の打ち切りは同じ・湧かせる数と刃は同じ）。?k1227mw=0 で前
      const mwWait = K1227MW && rt.t - F.stepT <= 180 && (!F.flipT || rt.t - F.flipT < 56 || (F.rush || []).some((g) => g._rushOtani && !g._fog && g._bornT >= F.stepT && g.count >= 3 && !g.routed));
      if (all.every(gone) && !mwWait && (!K1225AG || rt.stats.kills - (F.k2 || 0) >= 2 || rt.t - F.stepT > 180)) this.collapse(rt);
      else if (all.every(gone)) { /* 逃げ込む兵を待つ */ }
      // 12/12 クラウド 関ヶ原の持ち主（kaito 12/06「何もしなくても段が進む・少し戦っただけで流れで終わる、は不可」）：寝返りの段は百六十秒で本人の働き無しに崩れへ進んでいた。
      //   本人がこの段で二人討つまでは刻で崩さない（三百秒は落ちない為の打ち切り。大谷勢が皆討たれれば今まで通り崩れる）。?k1212k2=0 で前
      else if (rt.t - F.stepT > 160 && (K2OFF || rt.stats.kills - (F.k2 || 0) >= 2 || rt.t - F.stepT > 300)) this.collapse(rt);   // 頭（将）が生きている組は崩れない（army_groups.js の headUp）。山が動いてから三分で大谷勢は総崩れ（11/8：段2のまま15分を超えた）
      else if (rt.t - F.stepT > 130 && (K2OFF || rt.stats.kills - (F.k2 || 0) >= 2 || rt.t - F.stepT > 270)) { for (const g of all) { g.noRout = false; g.morale = 0; } }
      // 11/18 クラウド 持ち主：寝返りの段（160秒）で act bot の討ち取り0〜1。藤堂の手は後ろの旗の下に留まり、ピンの大谷方の前に出た本人の八歩内に味方が居らず、
      //   囲まれる前に退き続けた（命は満ちたまま）。藤堂の二陣が本人のそばへ寄って並ぶ（藤堂・京極の手はこの間も大谷勢と押し合っていたと伝わる。数は同じ）
      this.mateNear(rt);
      // 11/28 18:40 UTC クラウド sekigahara 持ち主（act bot 携帯 1828-2・552秒 寝返りの段・★★）：柵の前に残した木下頼継の隊六人（遠景の軽い兵）が
      //   陣の跡（-97,57）で attack・的無しのまま一点に重なり止まった。六秒ごとに見て、本人が十二m より遠く、組が二m 内に固まって一m も動かないのが
      //   二度続いたら、その場で崩れて西の山へ散らす（数と刃は同じ・崩れの段の三十秒ほど前）
      // 11/28 20:05 UTC クラウド sekigahara 持ち主（act bot --mobile 1957・541秒 寝返りの段「大谷吉勝の隊八人が (-78,57) で一点に重なり止まる」★★）：六秒ごと二度では遅い。三秒ごとに見て、一度目は一人ずつ横へ散らし、二度目で崩す
      if (!(F.exStackT > rt.t - 3)) {
        F.exStackT = rt.t;
        const pu = rt.player.u;
        // 12/05 19:00 UTC クラウド 関ヶ原の一時間の持ち主（act bot --mobile 1842・476秒 寝返りの段「大谷の新手七人が (-61,79) で一点に重なり止まる・attack・行き先無」★★）：
        //   段A の波で出た『大谷の新手』（F.extra に入らない組）は、この見張りの外だった。同じ名の大谷方の組も同じく、三秒ごとに見て散らし・二度目で崩す
        const exs = [...(F.extra || []), ...rt.army.groups.filter((h) => h.name === '大谷の新手' && h.faction === 'otani' && h.team !== pu.team && !(F.extra || []).includes(h))];
        for (const g of exs) {
          if (gone(g) || g.order === 'flee') continue;
          const c = g.center();
          let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
          for (const u of g.units) if (u.alive) { n++; x0 = Math.min(x0, u.pos.x); x1 = Math.max(x1, u.pos.x); z0 = Math.min(z0, u.pos.z); z1 = Math.max(z1, u.pos.z); }
          const m = g._exMv, still = m && c && Math.hypot(c.x - m.x, c.z - m.z) < 1;
          const stack = n >= 3 && Math.hypot(x1 - x0, z1 - z0) < 2 && c && Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > 12;
          // 11/28 19:03 UTC：act bot 携帯 1855・534秒 木下頼継の侍が陣の跡（-97,60）で attack・的ありのまま二十秒動かない★★（3回）。固まっていなくても、attack で陣の跡（三十m 内）から動かない組も同じく崩す
          // 12/25 11:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1046-3・577秒 寝返りの段 ★★「大谷の新手 八人 号令 move・行き先1m・(-80,86) で一点に重なる」・陣の跡から三十三m）：
          //   move のまま動かず詰まった組（行き先に着いた・遠いのどちらも）も、段A の見張り（k1224cw）と同じく四十四m まで同じ形で崩す（?k1225nm=0 で前）
          const mvStk = K1225NM && c && g.order === 'move';   // 1052-3：行き先四十六m のまま (-76,84) で三秒に一m も動かない組も同じ（動かないのは still で見る）
          const camp = c && (g.order === 'attack' || mvStk) && Math.hypot(c.x + 102, c.z - 61) < (mvStk ? 44 : 30) && Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > 12;
          g._exSt = still && (stack || camp) ? (g._exSt || 0) + 1 : 0;
          if (g._exSt >= 2) { g.focus = null; g.fleeDir = { x: -1, z: 0 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g); }
          else if (g._exSt === 1 && stack) { let k = 0; for (const u of g.units) if (u.alive) { u.moveTo = { x: c.x + (k % 4 - 1.5) * 2.4, z: c.z + ((k / 4 | 0) - 0.5) * 2.4 }; k++; } }
          g._exMv = c ? { x: c.x, z: c.z } : null;
        }
      }
      // 寝返りの前：大谷勢も、小早川がどちらへ付くか分からぬ間は押し合いを続ける
      if (!F.flipT && rt.t - F.stepT > 30 && !F.lookSaid) { F.lookSaid = true; rt.say('足軽', 'みな手を止めて、山を見ておる……', 3); }
    }
    // 11/18 22:30 クラウド 持ち主：act bot 774〜869秒の島津の段（約二百三十秒）で討ち取り0〜4。足跡（5秒ごと）では 602〜710秒ずっと「避」で、
    //   本人のそばに味方が居らず（藤堂の手は後ろの旗の下）、豊久の殿・先駆け・義弘の隊の四十人の中へ一人で入って息切れのまま逃げ回っていた。
    //   寝返りの段と同じく、藤堂の二陣（討たれていれば寺沢・京極の手）が本人のそばへ寄って並ぶ（藤堂の手も島津の退き口を追ったと伝わる。数は同じ）
    if (F.step === 4 && F.toyo && !gone(F.toyo)) this.mateNear(rt);
    // 11/28 06:40 クラウド 持ち主：act bot（携帯）六本に一本、寝返りの段（517秒）で命56の本人が『逃げ場を失った大谷の兵』の足軽に背・囲みから
    //   二度続けて突かれ（24・24）倒れた。命が三割半を切った間は、近くで刃を受けた後の一・二秒は足軽の続けての突きを待たせる（数と刃の重さは同じ・侍と鉄砲は今まで通り）
    {
      const pu = rt.player.u, lh = rt.player.lastHit;
      if (pu.alive && pu.hp < pu.maxHp * 0.35 && lh && !lh.ranged && rt.t - lh.t < 1.2) {
        for (const g of rt.army.groups) {
          if (g.team === pu.team || !g.count) continue;
          for (const u of g.units) if (u.alive && u.type === 'ashigaru' && u.atk && u.atk.target === pu && !u.atk.ranged) { u.atk = null; u.cd = Math.max(u.cd || 0, 1.2 - (rt.t - lh.t)); }
        }
      }
    }
    // 11/29 03:55 UTC クラウド 関ヶ原の一時間の持ち主（K582・act bot 携帯 0343・106秒 霧の押し合いの段で倒れた★★）：命三割を切って退く本人を、
    //   平塚為広の隊の侍が一・四〜一・七歩の後ろから付いて斬り続けた（三十の傷を四度）。島津の段と同じく、島津の段より前も、手負いの本人が背を向けて
    //   走る（足の速さ一・五より上）間は、敵の者は一・二歩より離れた本人を一・二秒追わない（立って斬り結べば今まで通り応じる・数と刃の重さは同じ）
    if ((F.step || 0) < 4 && !F.ending && (F.fgLowT = (F.fgLowT || 0) - dt) <= 0) {
      F.fgLowT = 0.5;
      const pu = rt.player.u, pv = rt.player.vel || pu.vel;
      if (pu.alive && pu.hp < pu.maxHp * 0.35 && pv && Math.hypot(pv.x, pv.z) > 1.5) {
        for (const g of rt.army.groups) {
          if (g.team === pu.team || !g.count) continue;
          // 12/05 11:00 UTC クラウド 関ヶ原の持ち主（act bot --mobile 1051・533秒「すぐそばの敵が6秒何もしない」逃げ場を失った大谷の兵の鉄砲・脇差・三m）：
          //   本人を放した者は的も無く一・二秒ごとに立ち直していた→本人でない八m 内の味方の兵を的にして斬り合う（本人を追わないのは同じ・数と刃の重さは同じ）
          for (const u of g.units) if (u.alive && u.target === pu && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 1.2) {
            u.target = rt.army.nearestEnemy(u, 8, (o) => o !== pu && !o.isPlayer && !o.fleeing && !o.noTarget && !o.downed) || null; u.aiT = 1.2; if (u.atk && u.atk.target === pu) u.atk = null;
          }
        }
      }
    }
    // 11/21 23:40 クラウド 持ち主：act bot（携帯）三本に一本が島津の段で倒れる（633秒・727秒）。命が百から十五まで四十七秒、
    //   退く本人を豊久の殿の足軽が三・五歩の後ろからどこまでも追って突き続けた。捨て奸は道に残って追手を止める者で、退く手負いを追い回さない。
    //   本人の命が三割半を切った間は、島津の者は三歩の内の相手とだけ斬り結び（道に留まる）、命が五割に戻ったら元に戻す（数・刃の重さは同じ）
    if (F.step === 4 && (F.skLowT = (F.skLowT || 0) - dt) <= 0) {
      F.skLowT = 0.5;
      const pu = rt.player.u, low = pu.alive && pu.hp < pu.maxHp * 0.35, back = !pu.alive || pu.hp >= pu.maxHp * 0.5;
      // 11/22 10:10 クラウド 持ち主：act bot（携帯）六本に二本、島津の段で倒れた（615・710秒）。最後の傷は退き口の段（skC）の波の『斬りかかる島津の者』『槍を取った捨て奸』で、
      //   この波の組は F.rush に入らず、上の縛り（手負いの間は三歩の内だけ）が掛かっていなかった。名に島津・捨て奸のある敵の組も同じ縛りに入れる（数・刃の重さは同じ）
      // 11/28 06:40 クラウド 持ち主：act bot（携帯）六本に一本、命64から名の無い島津の組（遠い大軍が寄って本物に替わった者）の侍に囲まれて倒れた（665秒・0502）。
      //   名の無い組も faction が島津なら同じ縛りに入れる（数・刃の重さは同じ）
      const skW = rt.army.groups.filter((q) => q.team !== pu.team && !q._rushOtani && (q.faction === 'shimazu' || /島津|捨て奸/.test(q.name || '')));
      for (const g of new Set([F.toyo, ...(F.rush || []).filter((q) => !q._rushOtani), ...skW])) {
        if (!g || !g.count) continue;
        if (low) {
          if (!g._skHold) g._skHold = { aggro: g.aggro, seek: g.seekRange, ne: g.noEngage };
          g.aggro = 3; g.seekRange = 3; g.noEngage = true; g.focus = null;
          // 11/22 12:40 クラウド 持ち主：act bot（携帯）三本に一本、退く命三割の本人を『道を切り開く島津の者』の足軽が三〜四歩から槍で四度突いて倒した（744秒・1224-3）。
          //   的は外しても振りかけの突き（u.atk）が残り、すぐ的を取り直していた。手負いの間は二・二歩より遠い本人への突きも止め、0.8秒は的を取り直さない（数・刃の重さは同じ）
          for (const u of g.units) if (u.alive && u.target === pu && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 2.2) { u.target = null; u.aiT = 0.8; if (u.atk && u.atk.target === pu) u.atk = null; }
          // 11/22 14:00 クラウド 持ち主：act bot（携帯 mem=4）三本に一本、命三割の本人が退くのを島津の侍三人が一・五〜一・九歩の後ろから付いて斬り続け倒した（633秒・1351）。
          //   手負いの本人が背を向けて走る（足の速さ一・五より上）間は、島津の者は一・二歩より離れた本人を一・二秒追わない（立って斬り結べば今まで通り応じる・数と刃の重さは同じ）
          const pv = rt.player.vel || pu.vel;
          if (pv && Math.hypot(pv.x, pv.z) > 1.5) for (const u of g.units) if (u.alive && u.target === pu && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 1.2) { u.target = null; u.aiT = 1.2; if (u.atk && u.atk.target === pu) u.atk = null; }
          // 11/22 06:55 クラウド 持ち主：act bot（携帯）三本に一本、命十八の本人を豊久（馬上の将）が二・七歩から追って二度斬り倒した（665秒・0644）。
          //   馬の槍は二・二歩より届くので上の縛りが効かなかった。手負いの間、馬上の将は二歩より離れた本人へ一秒は向かない（本人が寄って斬り結べば応じる）
          for (const u of g.units) if (u.alive && u.type === 'busho' && u.target === pu && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 2.0) { u.target = null; u.aiT = 1; if (u.atk && u.atk.target === pu) u.atk = null; }
          // 11/22 01:40 クラウド 持ち主：act bot 三本に一本、命二割四分の本人を殿の鉄砲が0.8歩の内から撃って倒した（609秒）。
          //   手負いの間は、殿の鉄砲は本人へ構えない（込めた玉は道を塞ぐ追手のため。斬り結びは上の三歩のまま）
          for (const u of g.units) if (u.alive && u.type === 'gun' && u.atk && u.atk.ranged && u.atk.target === pu) { u.atk = null; u.cd = Math.max(u.cd || 0, 1.5); }
        } else if (back && g._skHold) {
          const h = g._skHold; g._skHold = null;
          g.aggro = h.aggro; g.seekRange = h.seek; g.noEngage = h.ne;
        }
      }
    }
    // 12/05 10:05 UTC クラウド 関ヶ原の一時間の持ち主（act bot 携帯 0928・595秒）：島津の段に入って十一秒、命87の本人が豊久の殿に囲まれ、
    //   十八m 先の殿の鉄砲（28）と囲む足軽・侍の刃を一秒の内に受けて倒れた。味方の者が本人と二・五歩の内で斬り結ぶ間は、島津の鉄砲は
    //   味方に当たる斬り合いの中へ撃ち込まない（四分の一秒ごと・込めは一秒待つ。斬り合いが解ければ今まで通り撃つ・数と刃の重さは同じ）
    if (F.step === 4 && (F.skGunT = (F.skGunT || 0) - dt) <= 0) {
      F.skGunT = 0.25;
      const pu = rt.player.u;
      if (pu.alive) {
        const sk = rt.army.groups.filter((q) => q.team !== pu.team && q.count && (q.faction === 'shimazu' || /島津|捨て奸/.test(q.name || '')));
        const melee = sk.some((q) => q.units.some((u) => u.alive && u.type !== 'gun' && Math.abs(u.pos.x - pu.pos.x) < 2.5 && Math.abs(u.pos.z - pu.pos.z) < 2.5 && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 2.5));
        if (melee) for (const q of sk) for (const u of q.units) if (u.alive && u.type === 'gun' && u.atk && u.atk.ranged && u.atk.target === pu) { u.atk = null; u.cd = Math.max(u.cd || 0, 1); }
      }
    }
    if (F.step === 4) {
      const R = F.toyo;
      if (F.skKeep && (rt.t - F.stepT > 45 || (rt.markers || []).some((m) => (m.id === 'toyo' || m.id === 'yoshi') && m.pos && m.pos()))) { F.skKeep = false; rt.unmark('skBlock'); }
      rt.objProgress('toyo', `豊久の殿 ${R.count}人`);
      // 12/19 23:10 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 2255 の足跡・二秒ごと）：段に入って十七秒で共通の押し寄せ（lull_push）が豊久の殿を
      //   本人への attack（focus＝本人・六十m 内の全員が本人を的）に替え、殿の三十一人が二十五m 内で本人一人を追った。bot は「避」で気力が百→四まで
      //   八十秒逃げ続け、島津の段の討ち取りが 0〜5 だった。捨て奸は道に踏みとどまって追手の列と斬り結ぶ者で、三十人で一人を追い回さない→
      //   殿の focus が本人なら外し、本人のいる辺りへ押し出して前の敵（本人と藤堂の手）と斬り結ぶ（本人へ寄る数は共通の寄せの枠のまま・数と刃は同じ）
      if (K1219TF && R.count && !R.routed && R.focus === rt.player.u && !F.toyoLast) {
        const P = rt.player.u.pos;
        R.focus = null; R.order = 'attack'; R.anchor = K1225TT ? pathClamp(P, 30) : { x: P.x, z: P.z }; R.seekRange = Math.min(R.seekRange || 40, 40); R.aggro = Math.min(R.aggro || 18, 18);
        F.toyoFocusN = (F.toyoFocusN || 0) + 1;
      }
      // 12/25 04:10 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 0355-3・1065秒〔失〕・足跡三秒ごと：島津の段 811秒、豊久の殿が本人を追って (-59,-9) から
      //   西の大谷の陣の跡 (-105,55) まで流れ、本人も引き込まれて柵の内 (-97,67) に五十秒詰まり、段の討ち 1・捨て奸の段の持ち場 (18,62) へ戻れず〔失〕）：
      //   殿は退き口の道すじに踏みとどまって追手と斬り結ぶ者。三秒ごとに、殿の真ん中か寄せ先が道すじから三十m より外なら、本人を追うのをやめ道すじの三十m 内へ戻す
      //   （数・刃・寄りの強さは同じ）。?k1225tt=0 で前
      if (K1225TT && R.count && !R.routed && !(F.ttT > rt.t - 3)) {
        F.ttT = rt.t;
        const rc = R.center ? R.center() : R.anchor, an = R.anchor;
        if ((rc && pathNear(rc).d > 30) || (an && pathNear(an).d > 30)) {
          if (R.focus && R.focus.isPlayer) R.focus = null;
          R.anchor = pathClamp(rc || an, 22); if (R.order !== 'flee') R.order = 'attack';
          for (const u of R.units) if (u.alive && u.moveTo && pathNear(u.moveTo).d > 30) u.moveTo = null;
          F.ttN = (F.ttN || 0) + 1;
        }
        // 道すじから四十m より外の本人は、殿の兵一人ずつも追わない（道すじへ戻れば、また斬り結ぶ）
        const PU = rt.player.u;
        if (PU && PU.alive && pathNear(PU.pos).d > 40) for (const u of R.units) if (u.alive && u.target === PU && pathNear(u.pos).d > 25) { u.target = null; u.moveTo = null; u.aiT = 0; }
      }
      if (R.count > (F.toyoPeak || 0)) F.toyoPeak = R.count;
      const Y = F.yoshiU;
      // 11/19 02:58 クラウド 持ち主：足跡（act bot 六本）で義弘は段の終わりまでに x=150 へ届かず（本人から七十〜百三十歩）、「戦場を脱す」が一度も出なかった。
      //   道すじの半ば（藤堂の陣の前）を越えて本人から八十歩離れたら抜けたと知らせる（隊は道すじを歩き続け、x=150 の先で消す。目の前で消さない・K153）
      // 12/19 16:50 UTC クラウド 関ヶ原の持ち主（act bot 1456 の足跡：段の始め 816秒に共通の lull_push.js が『島津義弘の隊』を path→attack に替え、
      //   隊ごと本人に寄って六歩内の敵が三十を超え bot が「避」で討てなかった）：義弘は戦うより抜けるのを急いだ。共通の部品は変えず、この戦で
      //   義弘の隊が本人への attack に替えられたら、道すじ・号令・寄りの強さを元へ戻す（数・刃・速さは同じ。捨て奸は道に残る者が斬り結ぶ）
      if (K1219YP && F.yoshi && F.yoshiKeep && !F.yoshiOut && F.yoshi.order === 'attack') {
        const Yg = F.yoshi, K = F.yoshiKeep;
        Yg.order = 'path'; Yg.path = K.path; Yg.noAI = true; Yg.focus = null; Yg.march = false; Yg.stay = false;
        Yg.aggro = K.aggro; Yg.seekRange = K.seekRange;
        if (!(Yg.pathIdx >= 0) || Yg.pathIdx >= K.path.length) Yg.pathIdx = Math.min(Math.max(0, Yg.pathIdx | 0), K.path.length - 1);
        F.yoshiBackN = (F.yoshiBackN || 0) + 1;
      }
      const P0 = rt.player.u.pos;
      if (Y && Y.alive && !F.yoshiOut && (Y.pos.x > 150 || (F.yoshi.pathIdx >= 2 && Math.hypot(Y.pos.x - P0.x, Y.pos.z - P0.z) > 80))) {
        F.yoshiOut = true;
        rt.unmark('yoshi');
        rt.banner('島津義弘、戦場を脱す', '敵中を突っ切り、伊勢街道へ');
      }
      if (F.yoshiOut && !F.yoshiHid && Y && Y.pos.x > 150) {
        F.yoshiHid = true;
        goneHidden(rt, [...F.yoshi.units], true);
      }
      // 11/18 19:45 クラウド 持ち主：義弘の隊（号令 path）の侍・足軽が本人のそばを素通りし、六秒何もしない（act bot 655秒）。
      //   義弘の隊の aggro を上げると隊ごと本人に群れて倒れた（4-16）ので、本人の五歩の内を抜ける者だけを一人ずつ捨て奸として道に残し、
      //   島津の先駆けの組（無ければ豊久の殿）に移して本人と斬り結ばせる（島津の退き口の捨て奸は、隊から数人ずつ残って追手を止めた）。この段で四人まで
      // 11/19 01:50 クラウド 持ち主：島津の段の討ち取りが 0〜4（act bot 三本）。六人まで・六歩半の内に広げる（一人ずつ・一秒あけは同じ）
      // 11/19 02:40 クラウド 持ち主：足跡（act bot 750秒）で義弘の隊が本人の真横を抜け、本人の六歩内に敵二十七人＝bot が「避」のまま捨て奸と斬り結べなかった。
      //   義弘の隊は道の前に本人が立っていたら、隊ごと横へ膨らんで避けて抜ける（斬り結ぶのは道に残る捨て奸だけ。島津は戦うより抜けるのを急いだ）
      const Yg = F.yoshi, yp = Yg && !F.yoshiOut && Yg.path && Yg.path[Yg.pathIdx];
      if (yp && rt.player.u.alive) {
        const a = Yg.anchor, P = rt.player.u.pos, dx = yp[0] - a.x, dz = yp[1] - a.z, dl = Math.hypot(dx, dz) || 1;
        const fx = dx / dl, fz = dz / dl, rx = P.x - a.x, rz = P.z - a.z, along = rx * fx + rz * fz, lat = rx * -fz + rz * fx;
        // 11/19 04:50 クラウド 持ち主：足跡（act bot 727〜782秒）で義弘の隊が本人の真上を抜け、六歩内に敵十六〜二十九人（隊の幅八・横十歩では避け切れない）＝
        //   bot が「囲まれた」と見て動けず島津の段の討ち取り0。避ける幅を横十四歩・前二十二歩に広げ、毎秒六歩で膨らむ（島津は戦うより抜けるのを急いだ）
        // 12/19 12:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1145-3・1027秒 島津の段で倒れた・傷の一番は『島津義弘の隊』111・本人は道から百m 西の (-97,63)）：
        //   本人が義弘の隊の前に居続けると、横への膨らみ（毎秒六m・前へ進む三・六m より速い）が止まらず、隊ごと道を外れて野の西へ流れ、
        //   追う本人も大谷の陣の跡まで引き込まれて囲まれていた。膨らみは道すじの線から十六m までにする（数・刃・速さは同じ）。?k1219yl=0 で前
        if (along > -14 && along < 22 && Math.abs(lat) < 14) {
          const s = (lat >= 0 ? -1 : 1) * 6 * dt, nx = a.x + -fz * s, nz = a.z + fx * s;
          const pv = Yg.pathIdx > 0 ? Yg.path[Yg.pathIdx - 1] : [SHIMA_PATH[0].x, SHIMA_PATH[0].z], lx = yp[0] - pv[0], lz = yp[1] - pv[1], ll = Math.hypot(lx, lz) || 1;
          if (!K1219YL || Math.abs(((nx - pv[0]) * lz - (nz - pv[1]) * lx) / ll) <= 16) { a.x = nx; a.z = nz; }
        }
      }
      // 11/28 20:00 UTC クラウド sekigahara 持ち主（act bot --mobile 1934-2・692秒「島津義弘の隊の侍が (-25,17) で行き先 (18,49) へ20秒動かない」★）：
      //   隊は道を進むのに、一人だけ詰まって残った。三秒ごとに、隊の真ん中から十二m より遅れて六秒で一m も進まない者は道に残る捨て奸（豊久の殿）へ移す（数は同じ）
      if (!F.yoshiOut && F.yoshi && R && R.count && !R.routed && !(F.yStuckT > rt.t - 3)) {
        F.yStuckT = rt.t;
        const c = F.yoshi.center ? F.yoshi.center() : F.yoshi.anchor;
        for (const q of F.yoshi.units.slice()) {
          if (!q.alive || q.type === 'busho' || q.mounted) continue;
          const m = q._ysk;
          if (m && rt.t - m.t >= 6) {
            if (Math.hypot(q.pos.x - m.x, q.pos.z - m.z) < 1 && Math.hypot(q.pos.x - c.x, q.pos.z - c.z) > 12) {
              F.yoshi.units = F.yoshi.units.filter((x) => x !== q); q.group = R; q.slot = R.units.length; R.units.push(q); R.initial = Math.max(R.initial || 0, R.units.length);
              q.moveTo = null; q.aiT = 0; q._ysk = null; continue;
            }
            q._ysk = { x: q.pos.x, z: q.pos.z, t: rt.t };
          } else if (!m) q._ysk = { x: q.pos.x, z: q.pos.z, t: rt.t };
        }
      }
      if (!F.yoshiOut && F.yoshi && (F.stemaT = (F.stemaT || 0) - dt) <= 0 && (F.stemaN || 0) < 6 && rt.player.u.alive) {
        F.stemaT = 1;
        const P = rt.player.u, to = (F.rush || []).find((g) => !g._rushOtani && g.count && !g.routed) || (R.count && !R.routed ? R : null);
        // 11/19 02:30 クラウド 持ち主：本人が義弘の道から外れると六歩半の内を抜ける者が居らず、島津の段の討ち取りが0の回があった。
        //   段に入って二十秒、前の捨て奸から十五秒たっても次が出ない時は、本人に一番近い島津の者（二十四歩の内）を一人、道から外して寄せる
        const far = rt.t - F.stepT > 20 && rt.t - (F.stemaLast || 0) > 15;
        let u = null, best = far ? 24 : 6.5;
        if (to) for (const q of F.yoshi.units) {
          if (!q.alive || q.type === 'busho' || q.mounted) continue;
          const d = Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z);
          if (d < best) { best = d; u = q; }
        }
        if (u) {
          F.stemaN = (F.stemaN || 0) + 1; F.stemaLast = rt.t;
          F.yoshi.units = F.yoshi.units.filter((q) => q !== u); u.group = to; u.slot = to.units.length; to.units.push(u); to.initial = Math.max(to.initial || 0, to.units.length);
          u.target = P; u.moveTo = null; u.aiT = 0;
          if (F.stemaN === 1) rt.say('足軽', '島津の者が一人、道に残って斬りかかってくる！　捨て奸じゃ！', 3.5);
        }
      }
      // 12/24 08:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 0826・947秒「印『島津義弘』に着いても台詞も敵も何も起きない」★★・K175）：
      //   捨て奸の移しは六人で尽き、殿が崩れた後（捨て奸の段 C）は移す先も無く、義弘の印（討てない将）に寄っても隊は横へ避けるだけだった。
      //   本人が義弘の十m 内へ寄ったら、十四秒に一度、義弘が下知して旗本の徒歩の二人が向き直って本人へ斬りかかる（移す先は殿・先駆け・十分以内の島津の組。無ければ台詞だけ・数と刃は同じ）。?k1224yn=0 で前
      if (K1224YN && !F.yoshiOut && Y && Y.alive && rt.player.u.alive && !(F.yNearT > rt.t - 14) && Math.hypot(Y.pos.x - P0.x, Y.pos.z - P0.z) < 10) {
        F.yNearT = rt.t; F.yNearN = (F.yNearN || 0) + 1;
        const P = rt.player.u;
        let to = (F.rush || []).find((g) => !g._rushOtani && g.count && !g.routed) || (R.count && !R.routed ? R : null);
        if (!to) { let bd = 1e9; for (const g of rt.army.groups) { if (g === F.yoshi || g.team === P.team || g.faction !== 'shimazu' || !g.count || g.routed) continue; const c = g.center ? g.center() : g.anchor; const d = c ? Math.hypot(c.x - P0.x, c.z - P0.z) : 1e9; if (d < bd && d < 100) { bd = d; to = g; } } }
        if (!to && K1226HM) {
          if (F.yHata && rt.army.groups.includes(F.yHata) && !F.yHata.routed) to = F.yHata;
          else {
            to = F.yHata = rt.army.addGroup({ team: 1, faction: 'shimazu', name: '義弘の旗本', order: 'attack', aggro: 16, seekRange: 45, width: 6, speed: 3.4, dmgMult: 0.6, anchor: { x: P0.x, z: P0.z } });
            to.focus = P; to.focusMeFirst = true; to.focusMeRange = 10; to.popOk = true; to._rushOtani = false;
            (F.rush || (F.rush = [])).push(to);
          }
          to.anchor = { x: P0.x, z: P0.z };
        }
        const lines = ['寄せるな！　大将の前ぞ、斬り払え！', '追う者は討ち捨てよ。前へ、前へ抜けよ！', '島津の鑓、この者に馳走せい！'];
        rt.say('島津義弘', lines[(F.yNearN - 1) % lines.length], 3);
        if (to) {
          const cand = F.yoshi.units.filter((q) => q.alive && q.type !== 'busho' && !q.mounted).sort((a, b) => Math.hypot(a.pos.x - P0.x, a.pos.z - P0.z) - Math.hypot(b.pos.x - P0.x, b.pos.z - P0.z)).slice(0, 2);
          for (const u of cand) {
            F.yoshi.units = F.yoshi.units.filter((q) => q !== u); u.group = to; u.slot = to.units.length; to.units.push(u); to.initial = Math.max(to.initial || 0, to.units.length);
            u.target = P; u.moveTo = null; u.aiT = 0;
          }
        }
      }
      if (gone(R)) {
        rt.objDone('toyo'); rt.unmark('toyo');
        rt.award((t) => { t.special = { label: '退き口の追い討ち', pts: 25 }; }, '島津の殿を崩した');
        // 捨て奸の段（C）が済むまで、右の目標が全部済んだ時の自動の勝ち（battle.js の goalsDoneTick）を止めておく
        rt.tracker.main = null;
        this.deep(rt, 'C', () => { rt.tracker.main = true; this.finishWin(rt, '島津の殿を崩した。西軍は散った'); });
      } else if (rt.t - F.stepT > 80 && !F.toyoLast) {
        // 11/10：刻限で〔失〕にしない。殿の残りは最後に向き直って斬り込んでくる（豊久はこの日、殿で討ち死にした）
        F.toyoLast = true;
        for (const u of R.units) if (u.type === 'busho') { u.invuln = false; if (K1227TY) { u.heroReach = 90; u.heroWaitS = 9999; } }
        R.order = 'attack'; R.seekRange = 80; R.aggro = 40; R.anchor = K1225TT ? pathClamp(rt.player.u.pos, 30) : { x: rt.player.u.pos.x, z: rt.player.u.pos.z }; R.morale = Math.min(R.morale, 40);
        // 12/05 11:40 UTC クラウド 関ヶ原の持ち主（描かずの足跡 560〜767秒）：殿は捨て奸の移しで34→51人に膨らみ、本人一人の斬り合いでは140秒で32人までしか減らず、
        //   毎回刻限の台本の崩れで終わっていた（崩した手応えが無い）。最後の斬り込みからは藤堂の手と二陣も殿へ掛かり、両軍の塊で押し包む（数と刃の重さは同じ）
        for (const g of [F.todo, F.todo2]) if (g && g.count) { g.order = 'attack'; g.seekRange = 80; const rc = R.center ? R.center() : R.anchor; g.anchor = { x: rc.x, z: rc.z }; }
        sfx('taiko', 0.9);
        rt.say('島津豊久', '中務少輔豊久、ここにあり！　一人も通さぬ！', 4);
        rt.say('藤堂高虎', '殿が最後の斬り込みじゃ！　受け止めて崩せ！', 3.5);
      // 12/12 05:40 UTC クラウド 関ヶ原の持ち主（kaito 12/06「何もしなくても段が進む、は不可」）：豊久の殿は百四十秒の刻、または藤堂の手の斬り合いで三割半減ると、
      //   本人の働き無しに崩れて捨て奸の段へ進んでいた。本人がこの段で二人討つまでは崩さない（三百秒は落ちない為の打ち切り・殿が皆討たれれば今まで通り）。?k1212k4=0 で前
      // 12/19 12:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1228-2：島津の段 762→1034秒・捨て奸の段の途中の1080秒で戦の刻限〔失〕）：打ち切りの三百秒を、捨て奸の段が収まる 960秒 まで（百四十秒より早めない）。?k1219yl=0 で前
      // 12/23 20:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 2032：島津の段 705→832秒の127秒で討4・殿は本人二人討ちと三割半減りで崩れた＝★「島津の段の討ちの薄さ」）：
      //   殿を崩すのは本人がこの段で六人討ってから（刻の打ち切り 960秒まで・殿が皆討たれれば今まで通り）。?k1223k6=0 で前
      } else if (F.toyoLast && !F.toyoEnd && (F.tyDuel || K4OFF || rt.stats.kills - (F.k4 || 0) >= (K1223K6 ? 6 : 2) || rt.t - F.stepT > (K1219YL ? Math.min(300, Math.max(K1224TC ? (K1224SL && F.stepT > 900 ? 60 : 90) : 140, (K1224TC ? 930 : 960) - F.stepT)) : 300)) && (rt.t - F.stepT > (K1224TC ? Math.min(140, Math.max(K1224SL && F.stepT > 900 ? 60 : 90, 930 - F.stepT)) : 140) || R.count <= (F.toyoPeak || 0) * 0.65)) {
        // 12/24 04:50 UTC クラウド 関ヶ原の持ち主（act bot 三連 0417・0420・0423 の三本とも手柄 名0・「もっと強い奴と斬り合いたい」）：
        //   殿を崩す時、豊久は追い手の槍で台本のまま討たれていた（討った者 null）＝本人が名のある将を討てる所が無かった。
        //   本人が豊久の四十m 内にいれば、豊久が本人へ馬を向けて名乗り、一騎打ち（army_duel の見せ方・殿の兵は輪になる）。本人が討てば本人の手柄。
        //   四十秒・本人が倒れる・二十四m 離れる時は今まで通り追い手の槍で討たれて殿が崩れる（その間、味方の刃では豊久を三割より下へ削らない）。?k1224td=0 で前
        // 12/24 14:20 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 1359：島津の段 698秒→殿の打ち切り 960秒＋一騎打ち四十秒＝1000秒で殿が崩れ、
        //   捨て奸の段（九十秒）が 1005秒に始まって 1080秒の刻限で〔失〕）：打ち切りを 930秒に（段が遅く始まった時は百四十秒でなく九十秒まで早める・1406 は段 855秒→996秒で同じ〔失〕）、一騎打ちは 975秒までに締める（十秒より短くしない）＝捨て奸の段が刻限の内に収まる。?k1224tc=0 で前
        const tyU = R.units.find((u) => u.type === 'busho' && u.alive), PU4 = rt.player.u;
        const tyNear = tyU && PU4 && PU4.alive && !PU4.downed && Math.hypot(tyU.pos.x - PU4.pos.x, tyU.pos.z - PU4.pos.z) < 40;
        if (K1224TD && !F.tyDuel && tyNear && !rt.army.duel) {
          F.tyDuel = rt.t;
          tyU.invuln = false; tyU.noTarget = false; tyU.duelOpponent = true; tyU.announced = true;
          if (K0102SN) { tyU.takeNonPlayer = 0.15; tyU.heroWaitT = null; if (tyU.wounds) tyU.wounds.bleed = 0; }   // K0102SN：一騎打ちの間、味方の刃と失血（前の段の古い待ち heroWaitT）で豊久が倒れない（1619-1・1628-3 豊久 味方6m・7m＝失血の道）
          R.noRout = true; R.focus = PU4; R.order = 'attack'; R.seekRange = 60; R.aggro = 40;
          rt.say('島津豊久', '我こそは島津中務少輔豊久！　そこの足軽、相手にとって不足なし。参れ！', 4);
        // 1/02 11:00 UTC クラウド 関ヶ原（足軽編）の持ち主 K0102EN（act bot 携帯 描かず 1022-3：一騎打ちが四十秒の刻いっぱいで締まり、豊久の命 43%・本人五m で斬り合う最中に
        //   台本の倒しが入って味方が討った＝本人の手柄にならず。K189）：刻が来ても本人が豊久の十二m 内で斬り合っていれば、あと三十秒まで続ける（数・刃・出し入れは同じ）。?k0102en=0 で前
        } else if (F.tyDuel && tyU && PU4 && PU4.alive && tyDuelOn(F, tyU, PU4, rt.t)) {
          if (R.focus !== PU4) R.focus = PU4;   // 一騎打ちの間は何もしない（共通の寄せが focus を外したら戻す）
        } else if (K0102YW && !F.tyDuel && !rt.army.duel && tyWait(F, tyU, PU4, rt.t)) {
          if (R.focus !== PU4) { R.focus = PU4; R.order = 'attack'; R.seekRange = 120; }   // 殿が本人へ寄り、四十m に入れば上の枝で名乗る
        } else {
        if (tyU) tyU.duelOpponent = false;
        if (rt.army.duel && rt.army.duel.foe === tyU) rt.army.duelEnd(false, '');
        // 12/05 11:40 UTC：刻限を待たず、殿が一番多かった時の三割半を討たれたら崩れる（本人と藤堂の手の斬り合いで崩す）
        // それでも残れば、追いついた井伊の赤備えと押し包んで崩す（戦は止めない）
        F.toyoEnd = true;
        R.noRout = false; R.morale = 0;
        // 井伊の赤備えは撃たれた直政を囲んで下がった後（上の rt.after）。藤堂の手が押し包む
        for (const g of [F.todo, F.todo2]) if (g && g.count) { g.order = 'attack'; g.seekRange = 80; }
        // 豊久はこの日、殿で討ち死にした（頭が生きている組は崩れないので、追い手の槍で討たれたことにする）
        const ty = R.units.find((u) => u.type === 'busho' && u.alive);
        if (ty) { ty.invuln = false; ty.takeNonPlayer = null; ty.hp = 0; rt.army.kill(ty, null); }   // K0102SN の守りは台本の倒しの前に外す
        // 倒れて手当ての間の頭が残っても、殿の残りはここで崩れて南東へ散る
        R.routed = true; R.order = 'flee'; calm(R);
        }
      }
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
    KIT.carrion(rt, v);
    if (v.type === 'busho' && v.team === 1) {
      // 自分で討った時は「討ち取ったり」の大見出しが出るので、重ねない
      if (!(k && k.isPlayer)) rt.banner(`${v.name}、討死`, v.name === '島津豊久' ? '島津の殿、崩れる' : '大谷勢の将');
      if (v.group) v.group.morale -= 30;
      if (v.group === F.toyo) { F.toyo.noRout = false; }
    }
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (g === F.hira) rt.say('足軽', '平塚の隊が崩れたぞ！', 2.5);
    if (g === F.hira) rt.after(3, () => { if (!F.ending) rt.say('平塚為広', 'いざ来れ！　……この十文字槍、汝が重宝にせよ', 3.5); });   // 12/12 JPjoy：関原軍記大成（樫井庄兵衛に首を授ける）
    if (g === F.toda) rt.say('足軽', '戸田の隊も崩れた！', 2.5);
    if (g === F.toda) rt.after(3, () => { if (!F.ending) rt.say('伝令', '戸田重政殿、津田長門守と馬を下りて尋常に勝負し、突き倒されました！', 3.5); });   // 12/15 JPjoy：関原軍記大成
  },
};

// 両軍の総勢（戦国大名に合わせ、東軍 七万八千、西軍 八万四千）。小早川と四家が寝返ると、西軍から二万が抜ける
sekigahara.holdUnstack = true;   // 11/18 ト四（関ヶ原 act bot 221秒 家康の本陣 (142,-1) で旗本17人が hold のまま32組重なる）：共通の渦の散らしを使う

sekigahara.force = (rt) => {
  const F = rt.flags;
  const turned = F.flipT ? 15600 + (F.w4n || 0) * 1050 : 0;
  const b = Math.max(1500, 84000 - (F.ek || 0) * 90 - turned - (F.step >= 3 ? 30000 : 0));
  return { a: 78000 - (F.ak || 0) * 45, a0: 78000, b, b0: 84000 };
};
sekigahara.canSkip = (rt) => (rt.phase === 'fog' && rt.t > 3 ? '開戦まで待つ' : '');
sekigahara.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
sekigahara.sides = { a: { name: '東軍', mon: 'tokugawa' }, b: { name: '西軍', mon: 'ishida' } };
sekigahara.date = (rt) => {
  const F = rt.flags;
  const w = F.fog > 0.6 ? '朝霧' : F.fog > 0 ? '霧が晴れていく' : '晴';
  const time = rt.world.dayClock ? rt.world.dayClock.label : (rt.t < 120 ? '朝' : '昼');
  return `慶長五年九月十五日　秋・${w}・${time}`;
};
sekigahara.history = '慶長五年九月十五日、徳川家康の東軍と、石田三成らの西軍が美濃の関ヶ原で戦った。朝は深い霧で、霧が晴れかけたころ、井伊直政・松平忠吉の抜け駆けで戦が始まったと伝わる。大谷吉継の隊は藤堂高虎・京極高知らとよく戦ったが、松尾山の小早川秀秋が東軍に寝返って大谷勢の横を突き、脇坂・朽木・小川・赤座の四家も続いた。大谷吉継は自害し、西軍は崩れた。島津義弘は敵中を突破して退き（島津の退き口）、甥の島津豊久はその殿で討ち死にした。追った井伊直政は鉄砲で傷を負った。家康が松尾山へ撃ちかけたという「問鉄砲」の話は、後の書物に出るもので確かではない。';

// 素直な遊び手：霧の間は藤堂の旗のそばで戦い、寝返りのあとは大谷勢へ、最後は島津の殿へ
sekigahara.botBrain = (b, inp, { goTo }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW');
  if (!u.alive || F.ending) return;
  // 段（b_depth.js）が動いている間は、そちらの的へ向かう
  if (F.dp && F.dp.on) { depthBot(b, inp, goTo); return; }
  // 1/02 16:40 UTC クラウド 関ヶ原（足軽編）の一時間の持ち主 K0102DB（checklist K0102YW-b・1410-3 豊久 他3m：一騎打ちが七十秒いっぱいで締まり台本で討った）：
  //   この頭は命が六割を切ると息を継ぎに (40,26) へ歩き、名乗った豊久は本人へ focus で三m 後ろを付いて来るだけ＝誰も打たない睨み合いになった。
  //   一騎打ちの間は、命が二割半を切るまで退かず豊久へ向き合う（人の遊び手と同じ。試しの遊び手だけ・戦の中身は同じ）。?k0102db=0 で前
  const dF = K0102DB && b.army.duel && b.army.duel.foe;
  if (dF && dF.alive && u.hp > u.maxHp * 0.25) {
    b.botRest = false;
    const d = Math.hypot(dF.pos.x - u.pos.x, dF.pos.z - u.pos.z);
    p.yaw = Math.atan2(dF.pos.x - u.pos.x, dF.pos.z - u.pos.z);
    if (d > 2.6) inp.k.add('KeyW');
    if (d < 3.4 && Math.random() < 0.5) inp.leftPressed = true;
    inp.guardHold = !!(dF.atk && dF.atk.target === u) && Math.random() < 0.85;
    return;
  }
  if (u.hp < u.maxHp * 0.6) b.botRest = true;
  if (b.botRest && u.hp > u.maxHp * 0.85) b.botRest = false;
  const lead = F.todoU.pos;
  if (b.botRest) { inp.guardHold = false; if (F.step >= 3) goTo(p, inp, 40, 26, 2); else goTo(p, inp, lead.x + 14, lead.z, 2); return; }
  const range = F.step >= 2 ? 12 : 7;
  // 島津が抜ける間は、義弘の本隊には自分からかからず、殿（豊久）を狙う
  // 大谷勢が崩れるまでは、藤堂の旗の近くの敵だけを相手にする（北の宇喜多の合戦へ迷い込まない）
  const leash = F.fog > 0.25 ? 20 : F.step < 3 ? 32 : Infinity;
  // K1227HJ（13:55）：寝返りの段で印が逃げ込む大谷の兵の組に立った時は、その組の者は藤堂の旗から遠くても相手にし、印へ歩く（試しの遊び手だけ・1343 の足跡で高虎の脇 (-15,56) に立ったまま百m 先の印へ行かなかった）
  const hjM = K1227HJ && F.step === 2 ? (b.markers || []).find((m) => m.id === 'hira' && m.group && m.group._rushOtani) : null;
  const e = b.army.nearestEnemy(u, range, (o) => !o.fleeing && !o.invuln && (Math.hypot(o.pos.x - lead.x, o.pos.z - lead.z) < leash || (hjM && o.group === hjM.group)) && (o.group !== F.yoshi || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 3));
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 2.6) inp.k.add('KeyW');
    if (d < 3.2 && Math.random() < 0.5) inp.leftPressed = true;
    inp.guardHold = (b.army.threats || []).length > 0 && Math.random() < 0.85;
    return;
  }
  inp.guardHold = false;
  if (F.step === 4 && F.toyo && F.toyo.count) { const c = F.toyo.center(); goTo(p, inp, c.x, c.z, 2); return; }
  if (F.step === 2 && F.fog <= 0) { const t = [F.hira, F.toda, ...(F.extra || [])].find((g) => !gone(g)); if (t) { const c = t.center(); goTo(p, inp, c.x, c.z, 2); return; } }
  if (hjM) { const q = hjM.pos(); if (q) { goTo(p, inp, q.x, q.z, 2); return; } }
  // 12/12 06:55 UTC クラウド 関ヶ原の持ち主（act bot 携帯 三本に二本、崩れの段で伊勢街道の印へ行かず百二十秒の打ち切りで島津の段へ）：この頭は崩れの段も
  //   藤堂高虎の脇へ歩いていた（足跡 0641：高虎の持ち場の大谷の陣の跡 (-80,73) で小早川の手の人垣に止まる）。崩れの段は任務の印（伊勢街道）へ歩く。bot だけ
  if (F.step === 3 && F.skBlock) { goTo(p, inp, F.skBlock.x, F.skBlock.z, 3); return; }
  goTo(p, inp, lead.x + (F.step >= 2 ? 3 : 5), lead.z + 2, 3);
};

// ---------------- 一つの戦を濃くする段（b_depth.js） ----------------
// 大谷勢は寡兵でも粘り強く、藤堂・京極の手を何度も押し返したと伝わる。霧が晴れると、天満山の鉄砲も並んで撃ちかける
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n }), uC = (n) => ({ type: 'cavalry', n });
const gunLine = (name, from, n, o = {}) => ({ name, from, list: [uS(1), uG(n)], formation: 'line', seek: 70, mass: 90, kind: 'gun', ...o });
// 12/24 00:40 UTC クラウド 関ヶ原の持ち主（00:15 の★①・足跡 m0崩flee）：捨て奸の段（C）の寄せは skCtx の faction 'otani' で組まれ、
//   島津の段から続く「残る大谷方を三秒ごとに西の山へ崩す」見張りに組まれた三秒内に崩されていた。島津の者は島津方（faction shimazu）で組む（数と刃は同じ）。?k1224sf=0 で前
const shima = (list) => ({ flag: 'shimazu', ...(K1224SF ? { faction: 'shimazu' } : {}), armor: SHIMAZU.armor, list: dress(list, SHIMAZU) });
function skCtx(rt, which) {
  const F = rt.flags;
  // 11/18 クラウド：act bot 4回で3回、段A の押し返し（200〜231秒）で倒れた（足軽・侍の傷・息切れで囲まれる）。傷の重さ（K360⑦）は変えず、
  //   藤堂の手は二千五百の大軍（大谷の手の数倍）だったので、段A は藤堂の新手の組が本人のそばに加わる（後ろの作り物の控えは付けない・kaito AA）
  const aid = which === 'A' ? { aid: { name: '藤堂の新手', faction: 'tokugawa', flag: 'todo', list: [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 8 }] }, aidBacking: false, ...(K1213SR ? { aidQueue: 'rest' } : {}),
    // 12/19 06:55 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0621・77秒 ★★24回「戦場の外」「一息で飛んだ」藤堂の新手 (281,-16)→(260,-16)）：
    //   段A の援けも、東軍の陣を端の十二m 内へ寄せた所（innerCamp）に組み、本人の脇へ歩かせる（b_depth の ctx.aidBorn・数と強さは同じ）。?k1219fk=0 で前
    ...(K1219FK ? { aidBorn: (rt2, want) => innerCamp(rt2, 0, rt2.player.u.pos, want) } : {}) } : {};
  // 12/19 07:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 0627・105秒 ★★27回 大谷の新手 (-282,111)→(-260,111)）：段の寄せ（大谷方）も西軍の陣を端の十二m 内へ寄せた所から出す。
  //   島津の退き口の寄せは道の上のまま（rushAt と同じ）。?k1219fk=0 で前
  // 12/24 00:50 UTC クラウド 関ヶ原の持ち主（00:15 の★②・足跡 132〜212秒）：段A の寄せは西の端の群れ (-224,87) から出て二百m 歩き、持ち場 (-12,52) に着く前に持ち場の刻（68秒）が尽きて崩れていた。
  //   出所が本人から百二十m より遠い時は、出所から本人への線の上で本人から百二十m の所へ寄せる（九十m より内へは寄せない・歩ける所だけ・数と刃は同じ）。?k1224fb=0 で前
  const near120 = (rt2, o) => {
    const P = rt2.player.u.pos; if (!K1224FB || !o) return o;
    const d = Math.hypot(o.x - P.x, o.z - P.z); if (d <= 120) return o;
    const q = { x: P.x + (o.x - P.x) * 120 / d, z: P.z + (o.z - P.z) * 120 / d };
    return rt2.world && rt2.world.walkable && rt2.world.walkable(q.x, q.z) === false ? o : q;
  };
  // 12/24 06:05 UTC クラウド 関ヶ原の持ち主（04:40 の [未]①「押し合いの段の討ちが回で 3〜19 とばらつく」）：描かずの足跡（二秒ごと・段A の寄せの組の数・気・本人との間・十四m 内の相手）で、
  //   段A の寄せは百m 余り先から歩いて来る間に、まだ誰とも斬り合わないまま気が 90→0 に落ちて崩れていた（天満山の鉄砲衆 169秒 d91・北へ回る 180秒 d88・南へ回る 202秒 d100・三度目 202秒 m20）。
  //   本人のそばまで来たのは崩れ止め（noRout 30）を持つ『押し返す大谷勢』だけ＝本人の二十五m 内の敵が七十秒余り 0〜1。段A の寄せは、出てから四十秒は崩れない（数と刃は同じ）。?k1224nr=0 で前
  const nr = (sp) => { if (K1224NR && which === 'A' && sp && !sp.noRout) sp.noRout = 40; return sp; };
  //   同じ足跡で、寄せの出所（西の端の群れを本人から百二十m に寄せた所 (-138,74)）から持ち場への道が大谷の陣（輿・陣幕・柵 (-104,62)）の真ん中を通り、
  //   組が陣の中 (-100〜-110, 63〜72) で詰まって並びが乱れ（並びの乱れで気が落ちる army_morale）、斬り合う前に崩れていた。段A の大谷方の寄せは、陣の北か南の
  //   開けた所（持ち場の本人から百二十五m より先＝kaito「新しい波は120mより遠くから」・歩ける所だけ）から出す（出所の近い方・数と刃は同じ）。?k1224nr=0 で前
  const aroundCamp = (rt2, f, sp) => {
    if (!K1224NR || which !== 'A' || !sp || sp.flag || !f) return null;
    const W = rt2.world, ok = (q) => !(W && W.walkable && W.walkable(q.x, q.z) === false);
    const cs = [{ x: -138, z: 10 }, { x: -136, z: 112 }].filter(ok).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z));
    return cs[0] || null;
  };
  const foe = K1219FK ? { foeBorn: (rt2, f, sp) => (K1226KB && sp && sp.bornAt && sp.from && Math.hypot(sp.from.x - rt2.player.u.pos.x, sp.from.z - rt2.player.u.pos.z) >= 100 ? { x: sp.from.x, z: sp.from.z } : nr(sp) && sp.flag === 'shimazu' ? null : aroundCamp(rt2, f, sp) || near120(rt2, innerCamp(rt2, 1, rt2.player.u.pos, f))) } : {};
  // 11/18 クラウド：act bot が押し返しの段の 210秒で、南へ回る大谷勢と三度目の押し返しに同時に囲まれて倒れた（前にも230秒で一回）。兵の数は減らさず、一太刀を少し軽く・三度目を8秒遅らせて重ならないように
  // 11/18 クラウド：K360⑦ の後、段A の波の間で命が一〜二割のまま戻らず倒れた（act bot 306秒）。立て直しの段で八割五分まで息を整える（賤ヶ岳・越前と同じ。傷の重さは同じ）
  // 11/18 クラウド 持ち主：戸田の横の〔失〕6/12。深手で退く先を「敵から十四歩離れた一番近い味方」で探すと、敵が持ち場に群れる時は
  //   遠い寺沢・脇坂の手まで下がり、持ち場48m の内に31.5秒いられなかった。守る段の退き先は持ち場から（輪＋26歩）の内の味方だけにする
  // 11/22 10:50 クラウド 持ち主（K564・記憶4GB の見なし ?mem=4・予算205）：段A の波（押し返す大谷勢・北へ回る・南へ回る）が出た 130・170秒に本物が 210・218 と予算を越えた。
  //   記憶の少ない端末だけ、残りの枠（予算−5）に収まるよう足軽・鉄砲の数を削る（侍は削らない・一組に足軽四人は残す。8GB・PC は今まで通り）
  // 11/28 21:00 UTC クラウド 関ヶ原の持ち主（K564）：上限250の端末でも、南へ回る大谷勢（170秒）・三度目の押し返し（190秒）が出る一瞬に山 266。上限の端末にも同じ削りを掛ける
  const fit = (l) => fitRoom(rt, l);
  return { ...aid, ...foe, faction: 'otani', flag: 'otani', armor: OTANI.armor, dmg: 0.56, restHp: 0.85, mass: 280, look: (l) => dress(fit(l), OTANI),
    ...(K1227JN && which === 'A' ? { botSteer: (b, inp) => {
      const c = b.flags.dp && b.flags.dp.cur, u = b.player.u, p = b.player, hd = F.otaniHome || { x: -104, z: 62 };
      if (F.step !== 1 || !c || (c.s.kind !== 'hold' && c.s.kind !== 'rest') || !u.alive) return;
      const at = c.s.kind === 'hold' && c.at ? c.at : { x: FRONT.x + 4, z: FRONT.z };
      if (Math.hypot(u.pos.x - hd.x, u.pos.z - hd.z) > 42 || Math.hypot(u.pos.x - at.x, u.pos.z - at.z) <= 40) return;
      p.yaw = Math.atan2(at.x - u.pos.x, at.z - u.pos.z);
      inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false;
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.15;
    } } : {}),
    botBackAllowed: (b, x, z) => { const c = b.flags.dp && b.flags.dp.cur; return !c || c.s.kind !== 'hold' || !c.at || Math.hypot(x - c.at.x, z - c.at.z) < (c.botRadius || 14) + 26; },
    friends: () => [F.todo, F.kyo, F.todo2, F.tera, F.kobaG, F.w4].filter((g) => g && g.count && !g.routed) };
}
// A 霧が晴れた後：大谷勢の押し返し → 京極の手を助けるか → 天満山の鉄砲
function skA() {
  // 11/19 07:40 クラウド 持ち主：act bot 782秒（十三分）で押し返しの段（119〜419秒）の討ち取り3・「退屈」。波の数と大きさは同じまま、
  //   三つの持ち場の刻を 90/70/70 → 68/55/55 秒、刻限を 130/120/105 → 96/88/80 秒に詰め、波の間を縮めて寄せを続けて来させる
  //   （持ち場は敵が残る限り刻限まで続き、毎回刻限で終わっていた。戦の長さを 4〜7 分の決まりへ寄せる）
  const at = { x: FRONT.x + 4, z: FRONT.z };
  return [
    rest({ dur: 7, heal: 0.3, say: [['藤堂高虎', '霧が晴れた。……大谷の備が、まるで崩れておらぬ'], ['足軽', '大谷刑部は病で目も見えぬと聞いたが……']] }),
    hold({ at, dur: 68, r: 15, title: '大谷勢の押し返し', sub: '寡兵の大谷勢が、藤堂の手を押し返しに来る', label: '藤堂の旗', obj: '藤堂の旗の前で、押し返しに来る大谷勢を受けよ',
      say: [['藤堂高虎', '押し返されるな！　一度下がれば、二度と前へは出られぬぞ！']],
      waves: [
        { t: 4, say: ['足軽', '大谷の旗が、一斉に押し出してきた！'], foes: () => [{ name: '押し返す大谷勢', from: { x: -60, z: 52 }, list: [uS(3), uA(14)], mass: 380, noRout: 30 }] },
        { t: 16, say: ['藤堂高虎', '天満山の麓に鉄砲衆が並んだ！　伏せよ！'], foes: () => [gunLine('天満山の鉄砲衆', { x: -54, z: 24 }, 9)] },
        { t: 30, say: ['足軽', '北の畦から回り込んでくる！'], foes: () => [{ name: '北へ回る大谷勢', from: { x: -40, z: 14 }, off: { x: 0, z: -12 }, list: [uS(2), uA(11)], mass: 280 }] },
        { t: 44, say: ['足軽', '南からもじゃ！　京極の手の間を割ってくる！'], foes: () => [{ name: '南へ回る大谷勢', from: { x: -44, z: 96 }, off: { x: 0, z: 12 }, list: [uS(2), uA(11)], mass: 280 }] },
        { t: 60, say: ['藤堂高虎', '三度目の押し返しじゃ！　凌げ！'], foes: () => [{ name: '大谷の三度目の押し返し', from: { x: -64, z: 60 }, list: [uS(3), uA(13), uG(2)], mass: 360 }] },
      ],
      reward: '大谷勢の押し返しを三度凌いだ', noRefill: true, limit: 96, lost: ['藤堂高虎', '押し下げられた……！　旗を立て直せ！'] }),
    // 12/12 kaito E4：朝のうち、笹尾山の前で島左近の手が黒田長政の備を押し返した（黒田の鉄砲が左近を撃ったと伝わる）。藤堂の組も北へ回って黒田勢を助ける
    ...(K1212E ? [rest({ dur: 6, heal: 0.3, say: [['伝令', '島左近の手が、黒田長政殿の備を押し返しておりまする！'], ['藤堂高虎', '組を連れて北へ走れ。黒田勢を助けよ']] }),
      hold({ at: { x: -40, z: -56 }, dur: 50, r: 18, ...(K1224FA ? { fromArrival: true } : {}), title: '黒田勢を助けろ', sub: '島左近の手が、黒田の備へ斬り込んでくる', label: '黒田の備', obj: '北へ回り、黒田勢を助けよ',
        waves: [
          ...(K1212KG ? [{ t: 1, ...(K1226KC ? { raw: true } : {}), foes: () => [], if: (rt) => {
            const F = rt.flags;
            if (!F.kuroG) F.kuroG = allyGroup(rt, { faction: 'tokugawa', flag: 'kuroda', name: '黒田長政の手', fixed: true, fullStrength: true, anchor: { x: -34, z: -94 }, facing: -Math.PI / 2, width: 10, aggro: 10, noRout: true, formation: 'yari', order: 'hold', dmgMult: 0.7, queue: 'rest' },
              [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }]);
            // 北の黒田の本隊（布陣図 (-30,-100)）の前から持ち場へ歩いて来る（本人の前で急に現れない）
            if (F.kuroG) F.kuroG.anchor = { x: -46, z: -62 };
            return false;
          } }] : []),
          ...(K1226KA ? [{ t: 3, raw: true, say: ['足軽', '北の畦から島左近の先手じゃ！　こちらへ駆けてくるぞ！'], foes: () => [{ name: '島左近の先手', from: { x: -72, z: -76 }, flag: 'ishida', armor: ISHIDA.armor, list: dress([uS(1), uA(6)], ISHIDA), mass: 260, hunt: true }] }] : []),
          // K1226KC：段の始めの手は本人が着くまで黒田の手と斬り合って崩れずに残る（七十五秒）。着いてからの手（二の手）は今まで通り本人を狙って来る（act bot 0754 の足跡：始めの手だけでは着く前に崩れ、着いた後の敵0・四十秒立つだけ）
          ...(K1226KC ? [{ t: 3, raw: true, say: ['足軽', '島左近の旗じゃ！　黒田の備の横を突いてくる！'], foes: () => [{ name: '島左近の手', from: { x: -72, z: -76 }, off: { x: -6, z: -6 }, flag: 'ishida', armor: ISHIDA.armor, list: dress([uS(1), uA(10)], ISHIDA), mass: 300, noRout: 75, bornAt: true }] }] : []),
          { t: 3, say: ['足軽', K1226KC ? '島左近の二の手じゃ！　こちらへ向かってくる！' : '島左近の旗じゃ！　黒田の備の横を突いてくる！'], foes: () => [{ name: K1226KC ? '島左近の二の手' : '島左近の手', from: { x: -72, z: -76 }, flag: 'ishida', armor: ISHIDA.armor, list: dress([uS(1), uA(10)], ISHIDA), mass: 300, ...(K1226SK ? { hunt: true } : {}) }] },
          { t: 24, say: ['足軽', '石田の鉄砲が並んだ！　伏せよ！'], foes: () => [gunLine('石田の鉄砲', { x: -76, z: -62 }, 6, { flag: 'ishida', armor: ISHIDA.armor, list: dress([uS(1), uG(6)], ISHIDA) })] },
        ],
        reward: '黒田勢を助けた', noRefill: true, limit: 110 })] : []),
    rest({ dur: 7, bark: '立て直し：藤堂の旗の下に組を集める', say: [['伝令', '京極高知殿の手が、戸田勝成の隊に押されておりまする！']] }),
    // 11/11：選ぶ札はやめる（Simple・kaito 10/23）。spec_1109 の「右翼を救援せよ」として、藤堂高虎の下知で京極の手を助けに南へ回る一本の任務にする
    // 11/10：斬り合いの数で決めると、刻限で〔失〕になりがちだった。戸田の横の持ち場を京極の手と支える段にする（行った者は果たせる）
    hold({ at: { x: -24, z: 84 }, dur: 55, r: 18, ...(K1224FA ? { fromArrival: true } : {}), title: '戸田の横', sub: '京極の手を押す戸田勝成の隊の横腹', label: '戸田の横', obj: '戸田の横へ回り、大谷方を押し返せ',
      say: [['藤堂高虎', '組を連れて南へ回れ。戸田の横を突き、京極の手を助けよ']],
      waves: [
        ...(K1212TD ? [{ t: 0.5, foes: () => [], if: (rt) => {
          const pt = rt.player.u.team;
          let sakon = 0;
          // 黒田の備から百四十m 駆けて来る間を刻限に足す（持ち場から五十m より遠い分を秒 3m で・三十秒まで）
          const Cd = rt.flags.dp?.cur, pp = rt.player.u.pos;
          if (Cd?.s && Cd.s.limit === 88) Cd.s.limit = 88 + Math.min(30, Math.max(0, (Math.hypot(pp.x + 24, pp.z - 84) - 50) / 3));
          for (const g of rt.army.groups) {
            if (!g.count || g.routed || g.team === pt) continue;
            if (g.name === '島左近の手' || g.name === '島左近の先手' || g.name === '石田の鉄砲') { g.focus = null; g.fleeDir = { x: -0.6, z: -0.8 }; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; calm(g); sakon++; continue; }
            if (g.name !== '大谷の新手') continue;
            const c = g.center();
            if (!c || Math.hypot(c.x + 24, c.z - 84) < 45) continue;
            g.order = 'attack'; g.focus = null; g.dest = null; g.path = null; g.seekRange = Math.max(g.seekRange || 0, 30);
            g.anchor = { x: -46 + (Math.random() - 0.5) * 10, z: 80 + (Math.random() - 0.5) * 14 };
          }
          if (sakon) rt.say('足軽', '島左近が撃たれたぞ！　左近の手が山へ退いていく！', 3.5);
          return false;
        } }] : []),
        { t: 3, say: ['足軽', '戸田の隊の横腹じゃ！　槍を入れよ！'], foes: () => [{ name: '京極の手を押す大谷方', from: { x: -50, z: 92 }, list: [uS(2), uA(9)], mass: 300, ...(K1225TH ? { hunt: true } : {}) }, gunLine('戸田の鉄砲', { x: -52, z: 76 }, 5)] },
        { t: 24, say: ['足軽', '大谷の本陣から、また新手じゃ！'], foes: () => [{ name: '大谷の本陣の新手', from: { x: -74, z: 88 }, list: [uS(1), uA(8)], mass: 300, ...(K1225TH ? { hunt: true } : {}) }] },
        // 11/19 05:40 クラウド 持ち主：足跡（2秒ごと）で一の波・二の波が 308〜350秒に崩れて逃げ、本人の二十五歩内の敵が逃げる三〜八人だけ＝
        //   持ちこたえる刻の後半三十秒、斬り合う相手が居なかった。戸田勝成はこの日、京極・藤堂の手と何度も押し合って討ち死にした。
        //   戸田の隊が立て直してもう一度押す（数は二の波と同じ・七十八秒で他の組と一緒に退く）
        { t: 40, say: ['足軽', '戸田の隊が立て直して、また押してくるぞ！'], foes: () => [{ name: '立て直した戸田の隊', from: { x: -54, z: 90 }, list: [uS(1), uA(8)], mass: 300 }] },
        // 11/18 クラウド：act bot 7回とも、頭の侍が生きている組（鉄砲の列など）が崩れず、刻限120秒で〔失〕になった。
        //   持ちこたえる刻（70秒）の後は、残った戸田方を大谷の陣へ退かせる（京極・藤堂に押し返されて戸田の隊が退いたと伝わる）
        { t: 62, foes: () => [], if: (rt) => {
          const left = rt.army.groups.filter((g) => g.count && !g.routed && g.team !== rt.player.u.team && ['京極の手を押す大谷方', '戸田の鉄砲', '大谷の本陣の新手', '立て直した戸田の隊'].includes(g.name));
          for (const g of left) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }   // 退きの号令で頭が立っていても崩れる（army_morale.js headUp）。崩れの形は共通のまま
          if (left.length) rt.say('足軽', '戸田の隊が退いていく！　京極の手が持ち直したぞ！', 3.5);
          return false;
        } },
      ],
      reward: '京極の手を助けた', noRefill: true, limit: K1224FA ? 118 : 88 }),
    // 寝返りの前の一番の不安（kaito 11/9：9:30〜10:30 任務「大谷隊の前進を止めろ」）。大谷勢が総がかりで前へ出る。山はまだ動かない
    rest({ dur: 8, heal: 0.4, say: [['伝令', '大谷勢、総がかりで藤川を越えてまいります！'], ['藤堂の侍', '……このままでは、西軍が勝つのではないか']] }),
    hold({ at, dur: 55, r: 20, title: '大谷勢の前進', sub: '大谷刑部の備が、総がかりで押し出してくる', label: '藤堂の旗', obj: '藤堂の旗の前で、大谷勢の前進を止めよ',
      say: [['藤堂高虎', 'ここで退けば、内府様の陣まで押し込まれる！　一歩も引くな！']],
      waves: [
        { t: 3, say: ['足軽', '大谷の旗が、また前へ出てきた！'], foes: () => [{ name: '前へ出る大谷勢', from: { x: -62, z: 56 }, list: [uS(2), uA(10)], mass: 360, noRout: 25 }] },
        { t: 24, say: ['足軽', '松尾山は……まだ動かぬのか！'], foes: () => [{ name: '大谷の新手', from: { x: -58, z: 74 }, off: { x: 0, z: 8 }, list: [uS(1), uA(9), uG(2)], mass: 300 }] },
      ],
      reward: '大谷勢の前進を止めた', noRefill: true, limit: 80, lost: ['藤堂高虎', '押し込まれた……！　旗の下へ戻れ！'] }),
  ];
}
// B 西軍の崩れ：宇喜多の敗兵を追うか、大谷の陣の跡か
function skB() {
  return [
    rest({ dur: 8, heal: 0.3, say: [['足軽', '勝った……のか'], ['藤堂高虎', 'まだじゃ。崩れた者は、死にものぐるいで斬りかかってくる']] }),
    // 11/18 クラウド：選ぶ札（北の宇喜多か西の大谷か）をやめる（Simple・kaito 10/23「選ぶ画面は足さない」）。藤堂の手の相手は大谷方なので、大谷の陣の跡の一本にする
    fight({ at: { x: -70, z: 70 }, title: '大谷の陣の跡', sub: '大谷刑部の首を隠す者たちが、最後の槍を構える', obj: '大谷の陣の跡で、最後の大谷勢を崩せ',
      say: [['藤堂高虎', '大谷の陣じゃ。……刑部の首を探せ'], ['足軽', 'あそこじゃ！　土を掘っておる者がおる！']],
      foes: () => [{ name: '大谷の最後の者', from: { x: -90, z: 66 }, list: [uS(4), uA(8)], mass: 160, noRout: 25 }],
      later: [{ t: 36, title: '鉄砲', sub: '陣の跡の鉄砲', say: ['足軽', '陣の柵の陰から撃ってくる！'], foes: () => [gunLine('大谷の最後の鉄砲', { x: -92, z: 80 }, 7)] }],
      max: 140, reward: (t) => { t.special = { label: '大谷の陣の跡を掃った', pts: 20 }; }, rewardLabel: '大谷の陣の跡を掃った',
      onEnd: (rt) => rt.say('藤堂高虎', '……刑部の首は、見つからぬか。湯浅五助が埋めたとも聞く。それでよい', 4) }),
  ];
}
// C 豊久の殿の後：捨て奸 → 伊勢街道まで追うか、止まるか
// 12/24 19:55 UTC クラウド 関ヶ原の持ち主（act bot 携帯 1507-2・押し返しの段が 767秒まで延び、島津の段 949〜1039秒・捨て奸の段 1044秒に始まり 1080秒の刻限で〔失〕）：
//   島津の段が九百秒より後に始まった時は殿の打ち切りの下限を九十→六十秒。捨て奸の段の上限（九十秒）は刻限の千七十六秒までに縮める（四十秒より短くしない・寄せと強さは同じ）。?k1224sl=0 で前
function skC(rt) {
  const scLim = K1224SL && rt ? Math.max(40, Math.min(90, Math.floor(1076 - 5 - rt.t))) : 90;
  return [
    // 11/10：選ぶ札をやめ（Simple）、寝返りの後を短くする（kaito 11/9：寝返りは15分中の10〜11分）。退き口の道で捨て奸を受け、二の捨て奸まで
    rest({ dur: 5, heal: 0.3, say: [['足軽', '島津の者が、道に座り込んで鉄砲を構えておる……'], ['藤堂高虎', '捨て奸じゃ。死ぬ気で撃ってくる。道を塞げ、追うのは井伊殿に任せよ']] }),
    // 12/24 15:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず 1530 三本・POSLOG）：捨て奸の段は本人が七十m 西（-45,23）・（-47,5）で始まり、退き口へ着くまで三十〜四十秒。
    //   寄せの刻は段の始めから数えていたので、一の波（斬りかかる島津の者・捨て奸の鉄砲）は本人の着く前に味方の追手と当たって本人の二十五m に来ず、
    //   三の波（槍を取った捨て奸）が着いた時には持ちこたえる刻（45秒）を過ぎて気が三割に落とされ、五秒で崩れて段が済んだ（この段の討ち 1〜2）。
    //   寄せの刻は本人が退き口に着いてから数え（四十秒で着かなくても数え始める）、持ちこたえる刻も着く間の分（三十秒）だけ延ばす（波の数と刃・上限の九十秒は同じ）。?k1224ca=0 で前
    //   12/24 19:25 UTC クラウド 関ヶ原の持ち主：延ばした刻の四割五分を持ち場の内で求めると、段が975秒に始まった回（1606-3）に上限で〔失〕。
    //   勝ちに要る持ち場の内の秒は前の 45秒の四割五分のまま（共通の b_depth.js は触らず、この段の終わりの判定の前に数えを寄せる。重さの帳で b_depth を戦と読み違えるため）
    winIn45(hold({ at: { x: 18, z: 62 }, dur: K1224CA ? 75 : 45, r: 12, ...(K1224CA ? { fromArrival: true } : {}), title: '捨て奸', sub: '道に座り込んだ島津の者が、死ぬ気で撃ちかける', label: '島津の退き口', obj: '退き口の道で、捨て奸を受けよ',
      waves: [
        { t: 3, foes: () => [{ name: '斬りかかる島津の者', from: { x: 50, z: 84 }, ...shima([uS(2), uA(7)]), mass: 120 }, gunLine('捨て奸の鉄砲', { x: 44, z: 90 }, 6, shima([uS(1), uG(6)]))] },
        { t: 22, say: ['足軽', 'その先の道にも、また座り込んでおる！'], foes: () => [gunLine('二の捨て奸', { x: 56, z: 96 }, 6, shima([uS(1), uG(6)]))] },
        // 11/18 クラウド：act bot が終わりに「斬り合う相手が少なくて退屈」（14分で討ち取り15人に届かず）。捨て奸は撃ち終えると槍を取って斬り込んだと伝わる。
        //   二の捨て奸の後ろに座っていた者が立って斬り込む小さな組を一つ足す（鉄砲の数・段の長さは同じ）
        { t: 30, say: ['足軽', '撃ち終えた者が、槍を取って斬り込んでくる！'], foes: () => [{ name: '槍を取った捨て奸', from: { x: 52, z: 92 }, ...shima([uS(2), uA(6)]), mass: 120 }] },
      ],
      reward: '島津の捨て奸を受けきった', noRefill: true, limit: scLim })),
  ];
}
// 延ばした刻（75秒）の捨て奸の段も、勝ちに要る持ち場の内の秒は前の 45秒の四割五分（20.25秒）。?k1224ca=0 では何もしない
function winIn45(h) {
  if (!K1224CA) return h;
  const end0 = h.end;
  h.end = function (rt, C, m) { if ((C.inT || 0) >= 45 * 0.45) C.inT = Math.max(C.inT, 75 * 0.45); return end0.call(this, rt, C, m); };
  return h;
}

// 12/25 22:50 UTC クラウド 関ヶ原の持ち主（act bot 携帯 2223・552秒 寝返りの段 ★★「印『平塚為広の隊』に着いて六秒なにも起きない」・本人の二十m 内に討てる敵が居なかった）：
//   根を次の回で切り分けるため、着いた時と六秒後の様子を bot の記録へ（印の隊の生き残り・討てない者・逃げる者・号令・一番近い者の間合い）。遊びは変えない
sekigahara.arriveNote = (b) => {
  const F = b.flags || {}, u = b.player && b.player.u;
  if (!u) return '';
  return [['平塚', F.hira], ['戸田', F.toda]].map(([n, g]) => {
    if (!g) return n + '無';
    let al = 0, inv = 0, fl = 0, bd = 1e9, bk = '';
    for (const x of g.units) { if (!x.alive || x.gone) continue; al++; if (x.invuln) inv++; if (x.fleeing) fl++; const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z); if (d < bd) { bd = d; bk = x.type + (x.invuln ? '不' : '') + (x.noTarget ? '狙外' : '') + (x.fleeing ? '逃' : '') + (x.target === u ? '的我' : ''); } }
    return `${n}:${g.order}${g.routed ? '崩' : ''} 生${al} 不${inv} 逃${fl} 近${bd < 1e8 ? Math.round(bd) : '-'}${bk}`;
  }).join(' ') + ` 段${F.step}`;
};

export { sekigahara };
